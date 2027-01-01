/* 《森林温泉旅馆 · 夏日海岛篇》世界场景模块
 * Three.js r128 / 全局 THREE / 无外部资源
 * FSI.World.create(container) -> world
 */
(function (global) {
  'use strict';

  var FSI = global.FSI = global.FSI || {};
  var CONFIG = FSI.CONFIG || {};
  var LIGHTING = FSI.LIGHTING || {};
  var L = CONFIG.layout || {};
  var P = CONFIG.palette || {};

  var C = {
    whitewash: P.whitewash || 0xF7F1E3,
    honeyWood: P.honeyWood || 0xD9A96E,
    lightWood: P.lightWood || 0xE8C79B,
    darkWood: P.darkWood || 0x9C6B44,
    seafoam: P.seafoam || 0x47C9C6,
    seaDeep: P.seaDeep || 0x249FB8,
    leafGreen: P.leafGreen || 0x86C46A,
    deepGreen: P.deepGreen || 0x5C9A55,
    lemon: P.lemon || 0xFFD35C,
    coral: P.coral || 0xFF8B6B,
    stone: P.stone || 0xB8C2C0,
    roofBlue: P.roofBlue || 0x7FA8BA,
    towelBlue: P.towelBlue || 0x8FD3E8,
    relief: 0x8B5E3C,
    moss: 0x76AE57,
    grass: 0x94C968,
    rock: 0x9E9484,
    rope: 0xDEC296,
    bamboo: 0xA7C46B,
    cream: 0xFFFBF2
  };

  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  var rng = makeRng(20260718);

  function mat(color, opts) {
    opts = opts || {};
    var m = new THREE.MeshStandardMaterial({
      color: color,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.86,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.0,
      flatShading: opts.flatShading !== undefined ? opts.flatShading : false,
      transparent: !!opts.transparent,
      opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
      side: opts.side || THREE.FrontSide
    });
    if (opts.emissive !== undefined) {
      m.emissive = new THREE.Color(opts.emissive);
      m.emissiveIntensity = opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 1;
    }
    return m;
  }

  function mesh(geo, material, shadow) {
    var o = new THREE.Mesh(geo, material);
    o.castShadow = shadow !== false;
    o.receiveShadow = shadow !== false;
    return o;
  }

  function box(w, h, d, color, opts) {
    return mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  }

  function cyl(rt, rb, h, seg, color, opts) {
    return mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat(color, opts));
  }

  function sph(r, color, opts) {
    return mesh(new THREE.IcosahedronGeometry(r, opts && opts.detail !== undefined ? opts.detail : 1),
      mat(color, opts));
  }

  function add(parent, obj, x, y, z, rx, ry, rz) {
    if (x !== undefined) obj.position.set(x, y, z);
    if (rx !== undefined) obj.rotation.set(rx || 0, ry || 0, rz || 0);
    parent.add(obj);
    return obj;
  }

  function noRaycast(obj) {
    obj.traverse(function (o) { o.userData.noRaycast = true; });
    return obj;
  }

  function setPick(root, pick) {
    root.userData.pick = pick;
    root.traverse(function (o) {
      o.userData.pick = pick;
    });
    return root;
  }

  function makeCanvas(w, h, draw) {
    var cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');
    if (ctx) draw(ctx, w, h);
    return cv;
  }

  function canvasTexture(cv, repeatX, repeatY) {
    var tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    return tex;
  }

  function roundedRectShape(w, h, r) {
    var s = new THREE.Shape();
    var x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function extrude(shape, depth, color, bevel) {
    var g = new THREE.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: bevel !== false,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
      curveSegments: 8
    });
    return mesh(g, mat(color, { roughness: 0.9 }));
  }

  // 批量实例化静态小物件，显著降低 draw calls
  var _instDummy = new THREE.Object3D();
  function instanced(parent, geo, material, specs, opts) {
    opts = opts || {};
    var im = new THREE.InstancedMesh(geo, material, specs.length);
    im.castShadow = !!opts.castShadow;
    im.receiveShadow = !!opts.receiveShadow;
    im.userData.noRaycast = true;
    for (var i = 0; i < specs.length; i++) {
      var s = specs[i];
      // spec: [x, y, z, sx, sy, sz, rx, ry, rz, color?]
      _instDummy.position.set(s[0], s[1], s[2]);
      _instDummy.scale.set(s[3] === undefined ? 1 : s[3], s[4] === undefined ? 1 : s[4], s[5] === undefined ? (s[3] === undefined ? 1 : s[3]) : s[5]);
      _instDummy.rotation.set(s[6] || 0, s[7] || 0, s[8] || 0);
      _instDummy.updateMatrix();
      im.setMatrixAt(i, _instDummy.matrix);
      if (s[9] !== undefined && im.setColorAt) im.setColorAt(i, new THREE.Color(s[9]));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    parent.add(im);
    return im;
  }

  // 圆润树冠 / 低面数平滑球
  var softBlobGeo = new THREE.IcosahedronGeometry(1, 1);
  var softSphereGeo = new THREE.SphereGeometry(1, 12, 9);
  function blob(r, color, opts) {
    opts = opts || {};
    var o = new THREE.Mesh(opts.sphere ? softSphereGeo : softBlobGeo, mat(color, {
      roughness: opts.roughness !== undefined ? opts.roughness : 0.9,
      flatShading: false
    }));
    o.scale.setScalar(r);
    o.castShadow = opts.shadow !== false;
    o.receiveShadow = opts.shadow !== false;
    return o;
  }

  function triangleOutline(size) {
    var s = new THREE.Shape();
    s.moveTo(0, size);
    s.quadraticCurveTo(size * 0.12, size * 1.02, size * 0.24, size * 0.82);
    s.lineTo(size * 0.94, -size * 0.52);
    s.quadraticCurveTo(size * 1.0, -size * 0.72, size * 0.78, -size * 0.74);
    s.lineTo(-size * 0.78, -size * 0.74);
    s.quadraticCurveTo(-size * 1.0, -size * 0.72, -size * 0.94, -size * 0.52);
    s.lineTo(-size * 0.24, size * 0.82);
    s.quadraticCurveTo(-size * 0.12, size * 1.02, 0, size);
    var hole = new THREE.Path();
    var k = 0.66;
    hole.moveTo(0, size * k);
    hole.lineTo(size * 0.62 * k, -size * 0.5 * k);
    hole.lineTo(-size * 0.62 * k, -size * 0.5 * k);
    hole.closePath();
    s.holes.push(hole);
    return s;
  }

  function cupOutline(w, h) {
    var s = new THREE.Shape();
    s.moveTo(-w / 2, h / 2);
    s.lineTo(w / 2, h / 2);
    s.lineTo(w * 0.36, -h / 2);
    s.quadraticCurveTo(0, -h / 2 - 0.04, -w * 0.36, -h / 2);
    s.closePath();
    var k = 0.72;
    var hole = new THREE.Path();
    hole.moveTo(-w / 2 * k, h / 2 * k);
    hole.lineTo(w / 2 * k, h / 2 * k);
    hole.lineTo(w * 0.36 * k, -h / 2 * k);
    hole.lineTo(-w * 0.36 * k, -h / 2 * k);
    hole.closePath();
    s.holes.push(hole);
    return s;
  }

  function bucketOutline(w, h) {
    var s = new THREE.Shape();
    s.moveTo(-w / 2, h / 2);
    s.lineTo(w / 2, h / 2);
    s.lineTo(w * 0.37, -h / 2);
    s.lineTo(-w * 0.37, -h / 2);
    s.closePath();
    var k = 0.7;
    var hole = new THREE.Path();
    hole.moveTo(-w / 2 * k, h / 2 * k);
    hole.lineTo(w / 2 * k, h / 2 * k);
    hole.lineTo(w * 0.37 * k, -h / 2 * k);
    hole.lineTo(-w * 0.37 * k, -h / 2 * k);
    hole.closePath();
    s.holes.push(hole);
    return s;
  }

  // 小巧圆角雕刻图标木牌（无文字）：饭团三角 / 杯子 / 叠毛巾 / 木桶
  function makeCategoryPlaque(kind) {
    var g = new THREE.Group();
    add(g, extrude(roundedRectShape(0.50, 0.32, 0.09), 0.035, 0xC2915D), 0, 0, -0.02);
    add(g, extrude(roundedRectShape(0.45, 0.28, 0.075), 0.04, 0xF1D5AB), 0, 0, 0.012);
    var relief = new THREE.Group();
    var d = 0.018;
    if (kind === 'food') {
      add(relief, extrude(triangleOutline(0.115), d, C.relief), 0, 0.015, 0.055);
      add(relief, box(0.052, 0.04, 0.015, C.relief), 0, -0.06, 0.06);
    } else if (kind === 'drink') {
      add(relief, extrude(cupOutline(0.16, 0.17), d, C.relief), 0, -0.015, 0.055);
      add(relief, box(0.014, 0.09, 0.015, C.relief), 0.04, 0.095, 0.06, 0, 0, -0.28);
    } else if (kind === 'towel') {
      add(relief, extrude(roundedRectShape(0.20, 0.075, 0.02), d, C.relief), 0, -0.045, 0.055);
      add(relief, extrude(roundedRectShape(0.19, 0.072, 0.02), d, C.relief), 0.01, 0.04, 0.055);
      add(relief, box(0.16, 0.012, 0.012, 0xF1D5AB), 0.01, 0.0, 0.08);
    } else {
      add(relief, extrude(bucketOutline(0.18, 0.15), d, C.relief), 0, -0.035, 0.055);
      add(relief, box(0.012, 0.12, 0.012, C.relief), -0.038, -0.035, 0.075);
      add(relief, box(0.012, 0.12, 0.012, C.relief), 0.038, -0.035, 0.075);
      var handle = mesh(new THREE.TorusGeometry(0.082, 0.009, 5, 10, Math.PI), mat(C.relief));
      add(relief, handle, 0, 0.045, 0.055, 0, 0, 0);
    }
    g.add(relief);
    return noRaycast(g);
  }

  // 暖帘贝壳图案（程序化 canvas）
  function makeNorenTexture() {
    return canvasTexture(makeCanvas(256, 320, function (ctx, w, h) {
      ctx.fillStyle = '#8DCDE2';
      ctx.fillRect(0, 0, w, h);
      var grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(255,255,255,0.22)');
      grad.addColorStop(1, 'rgba(60,140,175,0.16)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // 贝壳纹
      ctx.save();
      ctx.translate(w / 2, h * 0.54);
      ctx.fillStyle = '#F8FBFA';
      ctx.beginPath();
      ctx.moveTo(0, 62);
      ctx.quadraticCurveTo(-78, 36, -70, -22);
      ctx.quadraticCurveTo(-30, -62, 0, -60);
      ctx.quadraticCurveTo(30, -62, 70, -22);
      ctx.quadraticCurveTo(78, 36, 0, 62);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8DCDE2';
      ctx.lineWidth = 4;
      for (var i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 58);
        ctx.quadraticCurveTo(i * 18, 0, i * 20, -40 + Math.abs(i) * 5);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);
    }));
  }

  // 水面波纹（更清晰可见）
  function makeRippleTexture() {
    return canvasTexture(makeCanvas(512, 512, function (ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      var r = makeRng(9182);
      for (var i = 0; i < 135; i++) {
        var x = r() * w, y = r() * h;
        var len = 14 + r() * 32;
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.22 + r() * 0.38).toFixed(2) + ')';
        ctx.lineWidth = 2 + r() * 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + len * 0.5, y - 6 - r() * 8, x + len, y);
        ctx.stroke();
      }
    }), 6, 6);
  }

  // 白色浪花环（环绕整座海岛）
  function makeFoamTexture() {
    return canvasTexture(makeCanvas(512, 512, function (ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      var cx = w / 2, cy = h / 2;
      var r = makeRng(4471);
      for (var layer = 0; layer < 3; layer++) {
        ctx.beginPath();
        var base = 180 + layer * 10;
        for (var i = 0; i <= 200; i++) {
          var a = i / 200 * Math.PI * 2;
          var rr = base + Math.sin(a * 7 + layer) * 3.5 + Math.cos(a * 13 - layer * 2) * 2.5 + (r() - 0.5) * 1.5;
          var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.78 - layer * 0.18).toFixed(2) + ')';
        ctx.lineWidth = 8 - layer * 2;
        ctx.stroke();
      }
      for (var j = 0; j < 110; j++) {
        var a2 = r() * Math.PI * 2;
        var rr2 = 176 + r() * 34;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.28 + r() * 0.42).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a2) * rr2, cy + Math.sin(a2) * rr2, 1.5 + r() * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }));
  }

  // 黄昏落日水面波光光路
  function makeSunPathTexture() {
    return canvasTexture(makeCanvas(256, 512, function (ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      var r = makeRng(7321);
      for (var i = 0; i < 210; i++) {
        var y = r() * h;
        var spread = 0.14 + (1 - y / h) * 0.36;
        var x = w * (0.5 + (r() - 0.5) * spread * 2);
        var len = 8 + r() * 42 * (0.4 + y / h);
        ctx.fillStyle = 'rgba(255,226,150,' + (0.45 + r() * 0.52).toFixed(2) + ')';
        ctx.beginPath();
        ctx.ellipse(x, y, len * 0.5, 1.5 + r() * 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      var grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(255,206,130,0.30)');
      grad.addColorStop(0.6, 'rgba(255,180,110,0.12)');
      grad.addColorStop(1, 'rgba(255,180,110,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }));
  }

  // 等待提示：云朵 / 贝壳图标（无数字无沙漏）
  function makeWaitIconTexture(kind) {
    return canvasTexture(makeCanvas(128, 96, function (ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = '#8BB4C9';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      if (kind === 'cloud') {
        ctx.fillStyle = '#F4FBFF';
        ctx.beginPath();
        ctx.moveTo(28, 68);
        ctx.arc(38, 56, 15, Math.PI * 0.7, Math.PI * 1.65);
        ctx.arc(62, 44, 20, Math.PI * 1.05, Math.PI * 1.95);
        ctx.arc(88, 56, 15, Math.PI * 1.35, Math.PI * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFF0E0';
        ctx.beginPath();
        ctx.moveTo(64, 76);
        ctx.quadraticCurveTo(16, 66, 20, 30);
        ctx.quadraticCurveTo(40, 16, 64, 22);
        ctx.quadraticCurveTo(88, 16, 108, 30);
        ctx.quadraticCurveTo(112, 66, 64, 76);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#E7B491';
        ctx.lineWidth = 2.6;
        for (var i = -3; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(64, 74);
          ctx.quadraticCurveTo(64 + i * 9, 44, 64 + i * 13, 27);
          ctx.stroke();
        }
      }
    }));
  }

  // 柔和光斑（蒸汽 / 萤火虫）
  function makeGlowTexture() {
    return canvasTexture(makeCanvas(128, 128, function (ctx, w, h) {
      var g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.65)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }));
  }

  function create(container) {
    var host = container || document.body;
    var scene = new THREE.Scene();
    var camCfg = CONFIG.camera || {};
    var camera = new THREE.PerspectiveCamera(
      camCfg.fov || 33, 1, camCfg.near || 0.1, camCfg.far || 120
    );
    camera.position.set.apply(camera.position, camCfg.position || [13.5, 10.5, 16.5]);
    var camTarget = new THREE.Vector3().fromArray(camCfg.target || [0, 1.5, 0]);
    camera.lookAt(camTarget);
    camera.updateMatrixWorld(true);

    var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    host.appendChild(renderer.domElement);

    function resize() {
      var w = host.clientWidth || global.innerWidth || 960;
      var h = host.clientHeight || global.innerHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = w + 'px';
      renderer.domElement.style.height = h + 'px';
    }
    resize();

    // ---------- 天空（屏幕空间渐变，确保大片天空入画） ----------
    var skyCanvas = makeCanvas(64, 256, function (ctx, w, h) {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#4FB8E8');
      g.addColorStop(0.24, '#87D4F0');
      g.addColorStop(0.34, '#C8EEF8');
      g.addColorStop(1, '#C8EEF8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    var skyTexture = canvasTexture(skyCanvas);
    scene.background = skyTexture;

    function redrawSky(topColor, bottomColor) {
      var ctx = skyCanvas.getContext('2d');
      if (!ctx) return;
      var g = ctx.createLinearGradient(0, 0, 0, skyCanvas.height);
      g.addColorStop(0, '#' + topColor.getHexString());
      g.addColorStop(0.18, '#' + topColor.clone().lerp(bottomColor, 0.38).getHexString());
      g.addColorStop(0.34, '#' + bottomColor.getHexString());
      g.addColorStop(1, '#' + bottomColor.getHexString());
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, skyCanvas.width, skyCanvas.height);
      skyTexture.needsUpdate = true;
    }

    // 将屏幕 NDC 点投射到固定距离的世界坐标（保证云与落日入画）
    function skyPoint(ndcX, ndcY, dist) {
      var v = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
      return v.sub(camera.position).normalize().multiplyScalar(dist).add(camera.position);
    }

    // 云朵（蓬松洁白、轻量化，不遮挡落日）
    var clouds = [];
    var cloudMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, fog: false, transparent: true, opacity: 0.92 });
    var cloudSpecs = [
      [-0.72, 0.78, 30, 0.62], [-0.22, 0.86, 32, 0.72], [0.24, 0.84, 32, 0.60],
      [0.86, 0.76, 30, 0.52], [-0.88, 0.68, 30, 0.48], [0.72, 0.88, 32, 0.42]
    ];
    for (var ci = 0; ci < cloudSpecs.length; ci++) {
      var cs = cloudSpecs[ci];
      var cg = new THREE.Group();
      for (var k = 0; k < 5; k++) {
        var puff = new THREE.Mesh(softSphereGeo, cloudMat);
        puff.scale.set(1.65 + (k % 3) * 0.45, 0.62 + (k % 2) * 0.18, 0.95);
        puff.position.set((k - 2) * 1.35, (k % 2) * 0.32, (k % 3 - 1) * 0.4);
        cg.add(puff);
      }
      cg.scale.setScalar(cs[3]);
      var cp = skyPoint(cs[0], cs[1], cs[2]);
      add(scene, noRaycast(cg), cp.x, cp.y, cp.z);
      clouds.push({ group: cg, baseX: cp.x, phase: ci * 1.3 });
    }

    // 黄昏落日 / 夜月圆盘（位于画面右上方海面之上，低角度可见）
    var sunPos = skyPoint(0.42, 0.64, 44);
    var sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.05, 32),
      new THREE.MeshBasicMaterial({ color: 0xFF9E3D, transparent: true, opacity: 0, fog: false, depthWrite: false })
    );
    add(scene, noRaycast(sunDisc), sunPos.x, sunPos.y, sunPos.z);
    sunDisc.lookAt(camera.position);
    var sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeGlowTexture(), color: 0xFFAE5A, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }));
    sunGlow.scale.setScalar(7.5);
    add(scene, noRaycast(sunGlow), sunPos.x, sunPos.y, sunPos.z + 0.3);

    // ---------- 光照 ----------
    var hemi = new THREE.HemisphereLight(0xDFF4FF, 0xC6C49A, 0.92);
    scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xFFE9C2, 1.42);
    sun.position.set(11, 14, 9);
    sun.castShadow = true;
    // Higher precision for the small crafted props on larger screens; keep the mobile budget.
    var shadowSize = Math.min((global.innerWidth || 960) < 700 ? 1024 : 2048,
      renderer.capabilities.maxTextureSize || 1024);
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.camera.left = -13;
    sun.shadow.camera.right = 13;
    sun.shadow.camera.top = 13;
    sun.shadow.camera.bottom = -13;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 55;
    sun.shadow.bias = -0.0002;
    sun.shadow.normalBias = 0.018;
    scene.add(sun);
    scene.add(sun.target);
    var ambient = new THREE.AmbientLight(0xFFFFFF, 0.36);
    scene.add(ambient);

    scene.fog = new THREE.Fog(0xCDECF5, 34, 78);

    // ---------- 海面（圆润微缩海盘 + 清晰波纹 + 白色浪花环） ----------
    var seaRadius = 28;
    var seaGeo = new THREE.CircleGeometry(seaRadius, 72, 0, Math.PI * 2);
    // 边缘轻微下弯，形成概念图的弧线海平线
    var seaPos = seaGeo.attributes.position;
    for (var spi = 0; spi < seaPos.count; spi++) {
      var sx = seaPos.getX(spi), sy = seaPos.getY(spi);
      var sd = Math.sqrt(sx * sx + sy * sy) / seaRadius;
      if (sd > 0.55) seaPos.setZ(spi, -Math.pow((sd - 0.55) / 0.45, 2) * 1.6);
    }
    seaGeo.computeVertexNormals();
    var seaBaseMat = new THREE.MeshPhongMaterial({
      color: 0x35BDCB, specular: 0x8CD4DE, shininess: 34,
      transparent: true, opacity: 0.97
    });
    var seaBase = new THREE.Mesh(seaGeo, seaBaseMat);
    seaBase.rotation.x = -Math.PI / 2;
    seaBase.position.y = -0.62;
    seaBase.receiveShadow = true;
    scene.add(noRaycast(seaBase));

    var rippleTex = makeRippleTexture();
    var seaRippleMat = new THREE.MeshBasicMaterial({
      map: rippleTex, transparent: true, opacity: 0.56, depthWrite: false
    });
    var seaRipple = new THREE.Mesh(seaGeo, seaRippleMat);
    seaRipple.rotation.x = -Math.PI / 2;
    seaRipple.position.y = -0.58;
    scene.add(noRaycast(seaRipple));

    var foamMat = new THREE.MeshBasicMaterial({
      map: makeFoamTexture(), transparent: true, opacity: 0.92, depthWrite: false
    });
    var foamRing = new THREE.Mesh(new THREE.PlaneGeometry(25.0, 25.0), foamMat);
    foamRing.rotation.x = -Math.PI / 2;
    foamRing.position.y = -0.55;
    scene.add(noRaycast(foamRing));

    // 黄昏水面波光光路（落日方向）
    var sunPathMat = new THREE.MeshBasicMaterial({
      map: makeSunPathTexture(), transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    var sunPathBase = 0;
    var pathPt = skyPoint(0.62, 0.16, 33);
    var sunPath = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 11), sunPathMat);
    sunPath.rotation.x = -Math.PI / 2;
    sunPath.position.set(pathPt.x, -0.52, pathPt.z);
    sunPath.rotation.z = Math.atan2(camera.position.x - sunPos.x, camera.position.z - sunPos.z);
    scene.add(noRaycast(sunPath));

    // 海面波光点（单次实例化绘制）
    var sparkleSpecs = [];
    for (var si = 0; si < 46; si++) {
      var sa = rng() * Math.PI * 2, sr = 10.5 + rng() * 13;
      sparkleSpecs.push([Math.cos(sa) * sr, -0.53, Math.sin(sa) * sr, 0.10 + rng() * 0.15, 0.10 + rng() * 0.15, 1, -Math.PI / 2, 0, 0, 0xFFFFFF]);
    }
    var sparkleGeo = new THREE.CircleGeometry(1, 8);
    var sparkleMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.55, depthWrite: false });
    var sparkleMesh = instanced(scene, sparkleGeo, sparkleMat, sparkleSpecs, { castShadow: false });

    // ---------- 海岛地形 ----------
    var island = new THREE.Group();
    island.rotation.y = L.courtRotY || 0.30;
    scene.add(island);

    // 廉价柔和接触阴影（圆形 AO 贴片，单次实例化绘制）
    var aoTex = canvasTexture(makeCanvas(128, 128, function (ctx, w, h) {
      var g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(48,44,35,0.76)');
      g.addColorStop(0.45, 'rgba(48,44,35,0.38)');
      g.addColorStop(1, 'rgba(48,44,35,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }));
    var aoSpecs = [];
    function addAO(x, z, rx, rz, y) {
      aoSpecs.push([x, y === undefined ? 0.045 : y, z, rx, rz, 1, -Math.PI / 2, 0, 0]);
    }
    var aoMesh = null;

    function wobblyDisc(radius, seed, segments) {
      var shape = new THREE.Shape();
      var n = segments || 48;
      for (var i = 0; i <= n; i++) {
        var a = i / n * Math.PI * 2;
        var r = radius * (1 + 0.032 * Math.sin(a * 3 + seed) + 0.022 * Math.cos(a * 5 - seed * 1.7) + 0.012 * Math.sin(a * 8 + seed));
        var x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
      }
      shape.closePath();
      return shape;
    }

    var islandRadius = L.islandRadius || 9.6;
    var originalGroundStart = island.children.length;
    var cliffGeo = new THREE.CylinderGeometry(islandRadius - 0.22, islandRadius - 2.1, 2.5, 44, 4);
    var cp = cliffGeo.attributes.position;
    for (var vi = 0; vi < cp.count; vi++) {
      var vx = cp.getX(vi), vy = cp.getY(vi), vz = cp.getZ(vi);
      var ang = Math.atan2(vz, vx);
      var jitter = 1 + 0.035 * Math.sin(ang * 7 + vy * 2) + 0.02 * Math.cos(ang * 11 - vy);
      cp.setX(vi, vx * jitter);
      cp.setZ(vi, vz * jitter);
    }
    cliffGeo.computeVertexNormals();
    add(island, mesh(cliffGeo, mat(C.rock, { flatShading: false, roughness: 0.96 })), 0, -1.55, 0);

    var grassGeo = new THREE.ExtrudeGeometry(wobblyDisc(islandRadius - 0.05, 1.2, 52), {
      depth: 0.32, bevelEnabled: true, bevelThickness: 0.10, bevelSize: 0.14, bevelSegments: 2, curveSegments: 2
    });
    grassGeo.rotateX(-Math.PI / 2);
    add(island, mesh(grassGeo, mat(C.grass, { roughness: 0.95 })), 0, -0.34, 0);

    var lawnGeo = new THREE.ExtrudeGeometry(wobblyDisc(islandRadius - 0.55, 3.4, 48), {
      depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.06, bevelSegments: 1, curveSegments: 2
    });
    lawnGeo.rotateX(-Math.PI / 2);
    add(island, mesh(lawnGeo, mat(0x9FD270, { roughness: 0.96 })), 0, -0.02, 0);

    // 岛边礁石（实例化）
    var edgeRockSpecs = [], edgeMossSpecs = [];
    for (var ri = 0; ri < 22; ri++) {
      var ra = ri / 22 * Math.PI * 2 + rng() * 0.2;
      var rr = islandRadius - 0.6 + rng() * 0.5;
      var rs = 0.35 + rng() * 0.45;
      var ry = -0.35 + rng() * 0.2;
      edgeRockSpecs.push([Math.cos(ra) * rr, ry, Math.sin(ra) * rr, rs * 1.1, rs * (0.55 + rng() * 0.4), rs * 0.9,
        rng() * 0.5, rng() * 3, rng() * 0.4, ri % 3 === 0 ? 0x8E8A80 : C.stone]);
      if (ri % 3 === 0) edgeMossSpecs.push([Math.cos(ra) * rr, ry + rs * 0.42, Math.sin(ra) * rr, rs * 0.65, rs * 0.14, rs * 0.55, 0, rng() * 3, 0, C.moss]);
      addAO(Math.cos(ra) * rr, Math.sin(ra) * rr, rs * 1.2, rs * 0.9, -0.02);
    }
    var edgeRockMesh = instanced(island, softBlobGeo, mat(0xFFFFFF, { roughness: 0.95 }), edgeRockSpecs);
    instanced(island, softBlobGeo, mat(0xFFFFFF, { roughness: 0.95 }), edgeMossSpecs);

    // 沙土地面（柜台与庭院区域）
    var courtyard = new THREE.Mesh(new THREE.CircleGeometry(3.9, 36), mat(0xE6CFA4, { roughness: 0.98 }));
    courtyard.rotation.x = -Math.PI / 2;
    courtyard.position.set(0, 0.035, 1.7);
    courtyard.receiveShadow = true;
    courtyard.scale.set(1.15, 0.72, 1);
    island.add(courtyard);
    var originalGround = island.children.slice(originalGroundStart);

    // 青苔踏石（前景密集、实例化）
    var stepPositions = [
      [0.4, 7.4], [1.35, 6.45], [2.15, 5.45], [2.95, 4.45], [3.75, 3.45], [4.45, 2.55],
      [-1.6, 6.2], [-2.5, 5.2]
    ];
    var stepSpecs = [], stepMossSpecs = [];
    for (var sti = 0; sti < stepPositions.length; sti++) {
      var sp2 = stepPositions[sti];
      var sr = 0.48 + rng() * 0.18;
      var syaw = rng() * 3;
      stepSpecs.push([sp2[0], 0.08, sp2[1], sr * 1.18, 1, sr * 0.82, 0, syaw, 0, sti % 3 === 0 ? 0x97A49C : 0xA8B3AB]);
      if (sti % 2 === 0) stepMossSpecs.push([sp2[0] + sr * 0.3, 0.145, sp2[1] - sr * 0.2, sr * 0.35, 0.10, sr * 0.28, 0, syaw, 0, C.moss]);
      addAO(sp2[0], sp2[1], sr * 1.25, sr * 0.9, 0.042);
    }
    var stepMesh = instanced(island, new THREE.CylinderGeometry(1, 1.05, 0.12, 10), mat(0xFFFFFF, { roughness: 0.96 }), stepSpecs);
    var stepMoss = instanced(island, softBlobGeo, mat(0xFFFFFF, { roughness: 0.96 }), stepMossSpecs);

    // ---------- 植被助手（实例化批量生成） ----------
    var grassBladeSpecs = [], stemSpecs = [], bloomSpecs = [];
    var sunStemSpecs = [], sunLeafSpecs = [], sunDiskSpecs = [], sunPetalSpecs = [];
    var hydBushSpecs = [], hydBloomSpecs = [];

    function makeGrassTuft(x, z, scale) {
      var s = scale || 1;
      for (var i = 0; i < 4; i++) {
        grassBladeSpecs.push([x + (i - 1.5) * 0.08 * s, 0.02 + 0.14 * s, z + (rng() - 0.5) * 0.1 * s,
          s, s * (0.9 + rng() * 0.4), s, 0, 0, (i - 1.5) * 0.18, i % 2 ? 0x79B45A : 0x9AD073]);
      }
    }

    function makeFlowerCluster(x, z, color, count) {
      var n = count || 6;
      for (var i = 0; i < n; i++) {
        var fx = x + (rng() - 0.5) * 0.68, fz = z + (rng() - 0.5) * 0.68;
        stemSpecs.push([fx, 0.13, fz, 1, 1, 1, 0, 0, 0, 0x6FAF55]);
        var col = color === undefined ? [0xFFD35C, 0xFFFFFF, 0xFFB3C6, 0xFF9B6B][i % 4] : color;
        bloomSpecs.push([fx, 0.25 + rng() * 0.05, fz, 0.075, 0.075, 0.075, 0, 0, 0, col]);
      }
    }

    function makeSunflower(x, y, z, scale) {
      var s = scale || 1;
      sunStemSpecs.push([x, y + 0.42 * s, z, s, s, s, 0, 0, 0, 0x6DAF52]);
      sunLeafSpecs.push([x + 0.16 * s, y + 0.42 * s, z, 0.22 * s, 0.04 * s, 0.11 * s, 0, 0, -0.35, 0x74B658]);
      sunLeafSpecs.push([x - 0.14 * s, y + 0.28 * s, z + 0.05 * s, 0.19 * s, 0.035 * s, 0.10 * s, 0, 0, 0.35, 0x74B658]);
      sunDiskSpecs.push([x, y + 0.88 * s, z + 0.03 * s, 0.16 * s, 0.06 * s, 0.16 * s, Math.PI / 2, 0, 0, 0x7C4D2B]);
      for (var i = 0; i < 9; i++) {
        var a = i / 9 * Math.PI * 2;
        sunPetalSpecs.push([x + Math.cos(a) * 0.20 * s, y + (0.88 + Math.sin(a) * 0.20) * s, z + 0.03 * s,
          0.055 * s, 0.125 * s, 0.028 * s, 0, 0, a - Math.PI / 2, i % 2 ? 0xFFD35C : 0xFFE07A]);
      }
    }

    function makeHydrangea(x, z, scale) {
      var s = scale || 1;
      hydBushSpecs.push([x, 0.02 + 0.28 * s, z, 0.52 * s, 0.30 * s, 0.46 * s, 0, 0, 0, 0x64A952]);
      var blues = [0x6B96DB, 0x7FA9E8, 0x5E85CE, 0x9BB8E8];
      for (var i = 0; i < 13; i++) {
        var a = i / 13 * Math.PI * 2 + rng() * 0.4;
        var rad = (0.14 + rng() * 0.34) * s;
        var br = (0.12 + rng() * 0.05) * s;
        hydBloomSpecs.push([x + Math.cos(a) * rad, 0.02 + (0.42 + rng() * 0.24) * s, z + Math.sin(a) * rad,
          br, br * 0.85, br, 0, 0, 0, blues[i % blues.length]]);
      }
    }

    function flushVegetation() {
      var whiteMat = mat(0xFFFFFF, { roughness: 0.92 });
      instanced(island, new THREE.ConeGeometry(0.06, 0.32, 5), whiteMat, grassBladeSpecs);
      instanced(island, new THREE.CylinderGeometry(0.015, 0.02, 0.22, 5), whiteMat, stemSpecs);
      instanced(island, softBlobGeo, whiteMat, bloomSpecs);
      instanced(island, new THREE.CylinderGeometry(0.025, 0.03, 0.85, 6), whiteMat, sunStemSpecs);
      instanced(island, softBlobGeo, whiteMat, sunLeafSpecs);
      instanced(island, new THREE.CylinderGeometry(1, 1, 1, 12), whiteMat, sunDiskSpecs);
      instanced(island, softBlobGeo, whiteMat, sunPetalSpecs);
      instanced(island, softBlobGeo, whiteMat, hydBushSpecs);
      instanced(island, softBlobGeo, whiteMat, hydBloomSpecs);
    }

    var swayGroups = [];

    function makePine(x, z, scale) {
      var g = new THREE.Group();
      var trunk = cyl(0.16, 0.28, 1.9, 9, 0x9C6B44);
      add(g, trunk, 0, 0.95, 0, 0, 0, 0.09);
      var branch = cyl(0.09, 0.15, 1.0, 7, 0x9C6B44);
      add(g, branch, 0.42, 1.7, 0.1, 0, 0, -0.85);
      var tiers = [
        [-0.55, 1.9, 0.05, 0.86], [0.65, 2.15, -0.1, 0.78],
        [-0.15, 2.65, 0.1, 0.96], [0.35, 3.05, -0.05, 0.74]
      ];
      for (var i = 0; i < tiers.length; i++) {
        var t = tiers[i];
        var pad = blob(t[3], i % 2 ? C.deepGreen : 0x6FA95A, { sphere: true });
        pad.scale.set(t[3] * 1.30, t[3] * 0.64, t[3] * 1.12);
        add(g, pad, t[0], t[1], t[2], 0, rng() * 3, 0);
      }
      g.scale.setScalar(scale || 1);
      addAO(x, z, 1.3 * (scale || 1), 1.1 * (scale || 1));
      var root = add(island, g, x, 0.02, z);
      swayGroups.push({ group: root, phase: rng() * 6.28, amp: 0.014 });
      return root;
    }

    function makeMaple(x, z, scale) {
      var g = new THREE.Group();
      var trunk = cyl(0.22, 0.36, 2.2, 10, 0x9E6D48);
      add(g, trunk, 0, 1.1, 0, 0, 0, 0.05);
      add(g, cyl(0.11, 0.18, 1.1, 7, 0x9E6D48), 0.45, 2.15, 0.1, 0, 0, -0.65);
      add(g, cyl(0.10, 0.16, 1.0, 7, 0x9E6D48), -0.4, 2.05, -0.15, 0, 0, 0.7);
      var blobs = [
        [0, 3.15, 0, 1.15, 0x9ED46E], [0.95, 2.6, 0.25, 0.85, 0x8AC862],
        [-0.9, 2.55, -0.1, 0.9, 0x86C46A], [0.25, 3.85, -0.2, 0.8, 0xA6D976],
        [-0.4, 3.5, 0.55, 0.75, 0x82C05E], [0.55, 3.35, 0.6, 0.7, 0x9DD26D]
      ];
      for (var i = 0; i < blobs.length; i++) {
        var b = blobs[i];
        var s = blob(b[3], b[4], { sphere: true });
        s.scale.set(b[3] * 1.12, b[3] * 0.92, b[3] * 1.06);
        add(g, s, b[0], b[1], b[2]);
      }
      g.scale.setScalar(scale || 1);
      addAO(x, z, 1.5 * (scale || 1), 1.2 * (scale || 1));
      var root = add(island, g, x, 0.02, z);
      swayGroups.push({ group: root, phase: rng() * 6.28, amp: 0.012 });
      return root;
    }

    // 竹篱（全部实例化，大幅减少 draw calls）
    var fencePoleSpecs = [], fenceCapSpecs = [], fenceRailSpecs = [];
    function makeBambooFence(points, height) {
      var h = height || 1.0;
      var nodes = [];
      for (var i = 0; i < points.length - 1; i++) {
        var a = points[i], b = points[i + 1];
        var dx = b[0] - a[0], dz = b[1] - a[1];
        var dist = Math.sqrt(dx * dx + dz * dz);
        var steps = Math.max(1, Math.round(dist / 0.38));
        for (var s = 0; s < steps; s++) {
          nodes.push([a[0] + dx * s / steps, a[1] + dz * s / steps]);
        }
      }
      nodes.push(points[points.length - 1]);
      for (var n = 0; n < nodes.length; n++) {
        var ph = h + (rng() - 0.5) * 0.16;
        fencePoleSpecs.push([nodes[n][0], ph / 2, nodes[n][1], 0.9, ph, 0.9,
          (rng() - 0.5) * 0.06, rng() * 3, (rng() - 0.5) * 0.06, n % 3 === 0 ? 0xB8CC7A : C.bamboo]);
        fenceCapSpecs.push([nodes[n][0], ph - 0.015, nodes[n][1], 1, 1, 1, 0, 0, 0, 0x8EB05C]);
      }
      for (var r = 0; r < 2; r++) {
        var ry = r === 0 ? 0.35 : 0.76;
        for (var j = 0; j < nodes.length - 1; j++) {
          var p0 = nodes[j], p1 = nodes[j + 1];
          var vx = p1[0] - p0[0], vz = p1[1] - p0[1];
          var len = Math.sqrt(vx * vx + vz * vz);
          fenceRailSpecs.push([(p0[0] + p1[0]) / 2, ry, (p0[1] + p1[1]) / 2, 1, len, 1,
            0, -Math.atan2(vz, vx), Math.PI / 2, 0x94B962]);
        }
      }
    }
    // Short fibres run along each culm. Rings and bindings share instanced geometry.
    const culm=canvasTexture(makeCanvas(128,256,(ctx,w,h)=>{
      ctx.fillStyle='#bbb36d';ctx.fillRect(0,0,w,h);
      for(let i=0;i<620;i++){
        const x=i*53%128,y=i*347%256;
        ctx.fillStyle=i%3?'rgba(68,77,25,.18)':'rgba(248,225,139,.36)';
        ctx.fillRect(x,y,.45+i%3*.22,12+i%49);
      }
      for(const y of [45,173]){
        ctx.fillStyle='#827639';ctx.fillRect(0,y,w,3);
        ctx.fillStyle='#d6c77b';ctx.fillRect(0,y+3,w,3);
      }
    }),1,1);
    const reed=mat(0xffffff,{roughness:.67});reed.map=culm;reed.bumpMap=culm;reed.bumpScale=.009;
    function flushFences() {
      const knot=[],twin=[],shadow={castShadow:true,receiveShadow:true};
      for(const [x,y,z] of fencePoleSpecs){
        knot.push([x,y*1.96,z,1,1,1],[x,y*.96,z,1,1,1]);
        for(const h of [.35,.76])for(const s of [-1,1]){
          twin.push([x,h+s*.013,z,1,.89,1,Math.PI/2+.34*s,0,.28*s]);
        }
      }
      const poles=instanced(island,new THREE.CylinderGeometry(.052,.06,1,10),reed,fencePoleSpecs,shadow);
      poles.name='Hand_tied_Bamboo';
      instanced(island,new THREE.CylinderGeometry(.057,.059,.024,10),mat(0x92824b),knot,shadow);
      instanced(island,new THREE.TorusGeometry(.065,.012,5,12),mat(0x432414),twin,shadow);
      instanced(island,new THREE.CylinderGeometry(.037,.037,1,9),reed,fenceRailSpecs,shadow);
    }
    // ---------- 日式旅馆 ----------
    var innCfg = L.inn || { x: -5.2, z: -3.5 };
    var inn = new THREE.Group();
    add(island, inn, innCfg.x, 0, innCfg.z, 0, -0.06, 0);

    // 石基与木廊
    add(inn, box(5.1, 0.30, 2.95, 0xA9B0AC, { flatShading: true }), 0, 0.15, -0.35);
    add(inn, box(4.8, 0.14, 1.25, C.lightWood), 0, 0.42, 1.38);
    for (var pl = 0; pl < 6; pl++) {
      add(inn, box(4.78, 0.015, 0.02, C.honeyWood), 0, 0.495, 0.82 + pl * 0.21);
    }
    // 廊柱与栏杆
    var verandaPosts = [-2.3, -0.65, 1.0, 2.3];
    for (var vp = 0; vp < verandaPosts.length; vp++) {
      add(inn, box(0.13, 2.45, 0.13, C.honeyWood), verandaPosts[vp], 1.68, 1.94);
    }
    add(inn, box(0.09, 0.09, 1.25, C.honeyWood), 2.3, 1.18, 1.35, 0, 0, 0);
    // 右段栏杆
    add(inn, box(1.42, 0.075, 0.075, C.honeyWood), 1.62, 1.02, 1.96);
    add(inn, box(1.42, 0.075, 0.075, C.honeyWood), 1.62, 0.72, 1.96);
    for (var bl = 0; bl < 5; bl++) {
      add(inn, box(0.055, 0.56, 0.055, C.lightWood), 1.0 + bl * 0.31, 0.8, 1.96);
    }
    // 台阶
    for (var st = 0; st < 3; st++) {
      add(inn, box(1.35, 0.14, 0.34, 0xB6BDBA, { flatShading: true }), -1.05, 0.34 - st * 0.12, 2.12 + st * 0.31);
    }

    // 白墙主体
    add(inn, box(4.6, 2.48, 2.6, C.whitewash), 0, 1.72, -0.35);
    var corners = [[-2.3, -1.65], [2.3, -1.65], [-2.3, 0.95], [2.3, 0.95]];
    for (var cc = 0; cc < corners.length; cc++) {
      add(inn, box(0.15, 2.55, 0.15, C.honeyWood), corners[cc][0], 1.72, corners[cc][1]);
    }
    add(inn, box(4.78, 0.15, 0.16, C.honeyWood), 0, 2.92, 0.97);
    add(inn, box(4.78, 0.10, 0.14, C.honeyWood), 0, 0.62, 0.97);
    add(inn, box(0.12, 2.5, 2.72, C.honeyWood), -2.32, 1.72, -0.35);
    add(inn, box(0.12, 2.5, 2.72, C.honeyWood), 2.32, 1.72, -0.35);

    // 门洞与暖色室内
    add(inn, box(1.62, 2.0, 0.08, 0x8C5A38), -0.32, 1.62, 0.95);
    add(inn, box(1.46, 1.86, 0.04, 0xFFD79C, { emissive: 0xE8A85D, emissiveIntensity: 0.45 }), -0.32, 1.6, 1.0);
    add(inn, box(1.6, 0.1, 0.12, C.darkWood), -0.32, 2.6, 1.01);
    add(inn, box(0.10, 2.05, 0.12, C.honeyWood), -1.12, 1.62, 1.01);
    add(inn, box(0.10, 2.05, 0.12, C.honeyWood), 0.48, 1.62, 1.01);

    // 障子格门
    function makeShoji(x) {
      var g = new THREE.Group();
      add(g, box(0.96, 1.92, 0.06, 0xF6EBD6), 0, 0, 0);
      for (var i = 0; i <= 3; i++) add(g, box(0.035, 1.92, 0.08, C.honeyWood), -0.48 + i * 0.32, 0, 0.02);
      for (var j = 0; j <= 5; j++) add(g, box(0.96, 0.032, 0.08, C.honeyWood), 0, -0.96 + j * 0.384, 0.02);
      return add(inn, g, x, 1.62, 0.99);
    }
    makeShoji(-1.72);
    makeShoji(1.38);

    // 侧窗
    var sideWin = new THREE.Group();
    add(sideWin, box(0.08, 0.9, 0.86, 0xF6EBD6), 0, 0, 0);
    add(sideWin, box(0.09, 0.94, 0.06, C.honeyWood), 0, 0, -0.43);
    add(sideWin, box(0.09, 0.94, 0.06, C.honeyWood), 0, 0, 0.43);
    add(sideWin, box(0.09, 0.06, 0.9, C.honeyWood), 0, 0.45, 0);
    add(sideWin, box(0.09, 0.06, 0.9, C.honeyWood), 0, -0.45, 0);
    add(sideWin, box(0.09, 0.86, 0.035, C.honeyWood), 0, 0, 0);
    add(sideWin, box(0.09, 0.035, 0.86, C.honeyWood), 0, 0, 0);
    add(inn, sideWin, -2.38, 1.65, -0.35);
    // 右侧山墙也开小格窗与木梁，避免镜头下出现大片空白山墙
    var rightWin = sideWin.clone();
    rightWin.rotation.y = Math.PI;
    add(inn, rightWin, 2.38, 1.65, -0.35);
    add(inn, box(0.06, 2.40, 0.10, C.honeyWood), 2.36, 1.72, -0.35);
    add(inn, box(0.06, 0.10, 2.62, C.honeyWood), 2.36, 1.72, -0.35);

    // 灰蓝瓦顶（带薄苔）
    var roof = new THREE.Group();
    add(inn, roof, 0, 0, 0);
    var slopeAngle = 0.60;
    add(roof, box(5.9, 0.14, 2.52, C.roofBlue, { flatShading: true }), 0, 3.68, 0.6, slopeAngle, 0, 0);
    add(roof, box(5.9, 0.14, 2.52, 0x729BAE, { flatShading: true }), 0, 3.68, -1.3, -slopeAngle, 0, 0);
    // 瓦垄（实例化）
    var tileSpecs = [], tileCapSpecs = [];
    for (var tx = -2.8; tx <= 2.81; tx += 0.36) {
      tileSpecs.push([tx, 3.74, 0.6, 1, 1, 1, Math.PI / 2 + slopeAngle, 0, 0, 0x62899C]);
      tileSpecs.push([tx, 3.74, -1.3, 1, 1, 1, Math.PI / 2 - slopeAngle, 0, 0, 0x62899C]);
      tileCapSpecs.push([tx, 2.94, 1.78, 1, 1, 1, Math.PI / 2, 0, 0, 0x5B8092]);
    }
    var roofTileMesh = instanced(roof, new THREE.CylinderGeometry(0.052, 0.052, 2.5, 6), mat(0xFFFFFF, { roughness: 0.85 }), tileSpecs);
    var roofCapMesh = instanced(roof, new THREE.CylinderGeometry(0.06, 0.06, 0.11, 6), mat(0xFFFFFF, { roughness: 0.85 }), tileCapSpecs);
    // 屋脊
    add(roof, cyl(0.15, 0.15, 6.05, 10, 0x638CA0), 0, 4.41, -0.35, 0, 0, Math.PI / 2);
    add(roof, cyl(0.21, 0.16, 0.25, 8, 0x5B8092), -3.02, 4.48, -0.35, 0, 0, 0.2);
    add(roof, cyl(0.21, 0.16, 0.25, 8, 0x5B8092), 3.02, 4.48, -0.35, 0, 0, -0.2);
    // 山墙三角
    var gableShape = new THREE.Shape();
    gableShape.moveTo(-1.92, 0);
    gableShape.lineTo(1.92, 0);
    gableShape.lineTo(0, 1.42);
    gableShape.closePath();
    var gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.14, bevelEnabled: false });
    for (var gs = -1; gs <= 1; gs += 2) {
      var gm = mesh(gableGeo, mat(C.whitewash));
      gm.rotation.y = -Math.PI / 2;
      add(roof, gm, gs * 2.32, 2.94, -0.35);
    }
    // 薄苔（圆润贴片）
    var mossCoords = [[-2.1, 4.06, 0.72], [-0.5, 4.12, 0.65], [1.5, 3.98, 0.78], [-1.4, 3.38, 1.42], [2.0, 3.25, 1.5], [0.6, 3.42, -1.35]];
    for (var mi = 0; mi < mossCoords.length; mi++) {
      var mo = blob(0.24 + rng() * 0.08, C.moss, { sphere: true });
      mo.scale.set(0.38, 0.04, 0.20);
      add(roof, mo, mossCoords[mi][0], mossCoords[mi][1], mossCoords[mi][2], slopeAngle * (mossCoords[mi][2] > 0 ? 1 : -1), rng() * 3, 0);
    }

    // 旅馆门楣暖帘（浅蓝贝壳纹，三片）
    var norenTex = makeNorenTexture();
    var norenMat = new THREE.MeshStandardMaterial({ map: norenTex, roughness: 0.9, side: THREE.DoubleSide });
    var norenPanels = [];
    var norenRod = cyl(0.035, 0.035, 2.18, 8, C.darkWood);
    add(inn, norenRod, -0.32, 2.55, 1.16, 0, 0, Math.PI / 2);
    for (var np = 0; np < 3; np++) {
      var panelPivot = new THREE.Group();
      var panel = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.76, 4, 4), norenMat);
      panel.position.y = -0.38;
      panelPivot.add(panel);
      add(inn, panelPivot, -0.98 + np * 0.66, 2.52, 1.17);
      norenPanels.push({ pivot: panelPivot, phase: np * 1.5 });
    }
    addAO(innCfg.x, innCfg.z + 0.4, 3.4, 2.4, 0.046);

    // 玻璃风铃
    var chimePivot = new THREE.Group();
    add(inn, chimePivot, -1.98, 2.72, 1.72);
    add(chimePivot, cyl(0.006, 0.006, 0.28, 5, 0xB9CDD2), 0, -0.14, 0);
    var glassBell = new THREE.Mesh(
      new THREE.SphereGeometry(0.135, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshPhongMaterial({ color: 0xA8E4F0, transparent: true, opacity: 0.72, shininess: 100, side: THREE.DoubleSide })
    );
    add(chimePivot, glassBell, 0, -0.32, 0);
    add(chimePivot, cyl(0.012, 0.012, 0.16, 6, 0xE3F4F7, { transparent: true, opacity: 0.8 }), 0, -0.43, 0);
    add(chimePivot, box(0.09, 0.24, 0.008, 0xC4E2EC), 0, -0.6, 0);

    // 纸灯笼 + 点光
    var lanternMeshes = [];
    var lanternLights = [];
    var lanternHalos = [];
    var lanternGlowTex = makeGlowTexture();
    function makePaperLantern(parent, x, y, z, scale, lightWeight) {
      var g = new THREE.Group();
      add(g, cyl(0.008, 0.008, 0.32, 5, C.darkWood), 0, 0.24, 0);
      add(g, cyl(0.10, 0.10, 0.04, 10, C.darkWood), 0, 0.16, 0);
      var bodyMat = mat(0xFFE3AE, { emissive: 0xFFB35C, emissiveIntensity: 0, roughness: 0.8 });
      var body = mesh(new THREE.SphereGeometry(0.18, 12, 10), bodyMat);
      body.scale.set(1, 1.22, 1);
      add(g, body, 0, 0, 0);
      add(g, cyl(0.10, 0.10, 0.04, 10, C.darkWood), 0, -0.19, 0);
      g.scale.setScalar(scale || 1);
      add(parent, g, x, y, z);
      var pl = new THREE.PointLight(0xFFB766, 0, 5.5, 2);
      pl.position.set(x, y, z);
      parent.add(pl);
      var halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: lanternGlowTex, color: 0xFFB65A, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      halo.scale.setScalar(1.45 * (scale || 1));
      add(g, noRaycast(halo), 0, 0, 0);
      lanternHalos.push(halo);
      lanternMeshes.push(bodyMat);
      lanternLights.push({ light: pl, weight: lightWeight || 1 });
      return g;
    }
    makePaperLantern(inn, -2.14, 2.28, 1.78, 1.0, 1.0);
    makePaperLantern(inn, 2.14, 2.28, 1.78, 1.0, 0.9);

    // 石灯笼（左前）
    var sl = L.stoneLantern || { x: -4.5, z: 2.4 };
    var stoneLantern = new THREE.Group();
    add(island, stoneLantern, sl.x, 0, sl.z);
    add(stoneLantern, box(0.56, 0.16, 0.56, 0x99A6A2, { flatShading: true }), 0, 0.08, 0);
    add(stoneLantern, cyl(0.13, 0.16, 0.92, 8, 0xA8B4B0, { flatShading: true }), 0, 0.62, 0);
    add(stoneLantern, box(0.48, 0.12, 0.48, 0x99A6A2, { flatShading: true }), 0, 1.14, 0);
    var stoneGlow = mat(0xFFE6B0, { emissive: 0xFFB35C, emissiveIntensity: 0 });
    add(stoneLantern, box(0.30, 0.36, 0.30, stoneGlow), 0, 1.38, 0);
    for (var sc = -1; sc <= 1; sc += 2) {
      add(stoneLantern, box(0.06, 0.38, 0.06, 0x8C9B97), sc * 0.18, 1.38, 0.18);
      add(stoneLantern, box(0.06, 0.38, 0.06, 0x8C9B97), sc * 0.18, 1.38, -0.18);
    }
    var stoneCap = mesh(new THREE.ConeGeometry(0.44, 0.34, 4), mat(0x94A39E, { flatShading: true }));
    add(stoneLantern, stoneCap, 0, 1.72, 0, 0, Math.PI / 4, 0);
    add(stoneLantern, sph(0.075, 0x8E9D98, { detail: 0 }), 0, 1.94, 0);
    lanternMeshes.push(stoneGlow);
    var stoneHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: lanternGlowTex, color: 0xFFB65A, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    stoneHalo.scale.setScalar(1.5);
    add(stoneLantern, noRaycast(stoneHalo), 0, 1.38, 0);
    lanternHalos.push(stoneHalo);
    var stoneLight = new THREE.PointLight(0xFFB766, 0, 5.5, 2);
    add(stoneLantern, stoneLight, 0, 1.4, 0);
    lanternLights.push({ light: stoneLight, weight: 1.1 });

    // 旅馆周围植物（向日葵、小白花密度提升）
    makeSunflower(-7.25, 0.02, -1.55, 1.05);
    makeSunflower(-6.95, 0.02, -1.15, 0.82);
    makeSunflower(-3.15, 0.02, -1.55, 0.98);
    makeSunflower(-3.55, 0.02, -1.85, 0.80);
    makeSunflower(-6.35, 0.02, 3.25, 0.90);
    makeSunflower(-5.95, 0.02, 3.55, 0.72);
    makeSunflower(-2.65, 0.02, 4.95, 0.85);
    makeSunflower(3.25, 0.02, 4.15, 0.78);
    makeSunflower(5.45, 0.02, 3.15, 0.82);
    makeFlowerCluster(-7.0, 0.35, 0xFFD35C, 8);
    makeFlowerCluster(-5.8, 3.5, 0xFFFFFF, 8);
    makeFlowerCluster(-3.8, 4.2, 0xFFB7C8, 8);
    makeFlowerCluster(-2.2, 4.6, 0xFFD35C, 8);
    makeFlowerCluster(0.5, 4.8, 0xFFB7C8, 8);
    makeFlowerCluster(2.6, 4.5, 0x8DCDE2, 8);
    makeFlowerCluster(-1.2, 6.2, 0xFFFFFF, 9);
    makeFlowerCluster(1.9, 6.0, 0xFFD35C, 8);
    makeFlowerCluster(3.9, 5.0, 0xFFFFFF, 8);
    makeFlowerCluster(-4.7, 5.2, 0xFFFFFF, 8);
    makeFlowerCluster(6.4, 2.6, 0xFFFFFF, 7);
    makeFlowerCluster(-7.4, 1.6, 0xFFB7C8, 7);

    // 竹篱围合
    makeBambooFence([[-7.04, 0.72], [-6.88, 1.66], [-6.58, 2.48], [-6.01, 2.96]], 0.95);
    makeBambooFence([[-2.4, -3.3], [0.4, -3.7], [2.26, -4.08], [3.82, -4.53]], 1.05);
    makeBambooFence([[3.4, 2.1], [4.7, 2.7], [6.2, 2.4], [7.1, 1.5]], 0.92);

    // 树木与花丛
    makePine(-7.6, 0.5, 1.0);
    makeMaple(2.5, -3.9, 1.05);
    makePine(-1.48, -6.25, 0.95);
    makeHydrangea(-1.9, -2.0, 0.95);
    makeHydrangea(1.9, -1.9, 0.85);
    makeHydrangea(3.8, -2.9, 0.9);
    makeHydrangea(6.1, 1.9, 0.95);
    makeHydrangea(-7.0, 2.9, 0.8);
    makeHydrangea(5.9, -0.3, 0.75);
    makeHydrangea(-3.2, -2.2, 0.85);
    makeHydrangea(6.9, 1.1, 0.78);
    var grassSpots = [[-6.4, 3.9], [-5.2, 4.3], [-3.2, 4.7], [-0.8, 5.4], [1.4, 5.8], [3.5, 4.6],
      [5.2, 3.6], [6.8, 2.1], [-8.0, 1.5], [-6.9, -0.7], [-2.2, -3.0], [0.2, -3.1],
      [4.2, -3.5], [6.8, -0.9], [3.0, 5.4], [0.8, 6.6], [-4.2, 5.7], [2.7, 6.2],
      [-1.6, 6.9], [5.8, 4.4], [7.2, 0.1], [-7.5, -1.2], [0.7, -2.5], [4.8, -4.0]];
    for (var gi = 0; gi < grassSpots.length; gi++) {
      makeGrassTuft(grassSpots[gi][0], grassSpots[gi][1], 0.85 + rng() * 0.6);
    }
    flushFences();
    if (!FSI.plantGarden) flushVegetation();

    // ---------- 露天温泉 ----------
    var onsenCfg = L.onsen || { x: 4.7, z: -1.5, radius: 2.1 };
    var onsen = new THREE.Group();
    add(island, onsen, onsenCfg.x, 0, onsenCfg.z);
    var waterMat = new THREE.MeshPhongMaterial({
      color: 0x4BCFC8, specular: 0xD2FFFF, shininess: 95,
      transparent: true, opacity: 0.90
    });
    var onsenWater = new THREE.Mesh(new THREE.CircleGeometry(onsenCfg.radius - 0.26, 40), waterMat);
    onsenWater.rotation.x = -Math.PI / 2;
    onsenWater.position.y = 0.30;
    onsenWater.receiveShadow = true;
    onsen.add(onsenWater);

    var onsenRipple = new THREE.Mesh(
      new THREE.CircleGeometry(onsenCfg.radius - 0.3, 36),
      new THREE.MeshBasicMaterial({ map: makeRippleTexture(), transparent: true, opacity: 0.30, depthWrite: false })
    );
    onsenRipple.rotation.x = -Math.PI / 2;
    onsenRipple.position.y = 0.315;
    onsen.add(noRaycast(onsenRipple));

    var rockSpecs = [], rockMossSpecs = [];
    for (var ori = 0; ori < 22; ori++) {
      var oa = ori / 22 * Math.PI * 2;
      var orad = onsenCfg.radius + (rng() - 0.5) * 0.22;
      var rs = 0.34 + rng() * 0.24;
      var ry = 0.18 + rng() * 0.12;
      rockSpecs.push([Math.cos(oa) * orad, ry, Math.sin(oa) * orad,
        rs * 1.15, rs * (0.68 + rng() * 0.35), rs * 0.95, rng() * 0.4, rng() * 3, 0,
        ori % 3 === 0 ? 0x76827E : 0x8B9690]);
      if (ori % 2 === 0) {
        rockMossSpecs.push([Math.cos(oa) * orad, ry + rs * 0.42, Math.sin(oa) * orad,
          rs * 0.72, rs * 0.16, rs * 0.6, 0, rng() * 3, 0, C.moss]);
      }
    }
    var rockWhite = mat(0xFFFFFF, { roughness: 0.94 });
    var onsenRockMesh = instanced(onsen, softBlobGeo, rockWhite, rockSpecs);
    var rimMoss = instanced(onsen, softBlobGeo, rockWhite, rockMossSpecs);
    addAO(onsenCfg.x, onsenCfg.z, 2.6, 2.5, 0.042);

    // 竹出水口与粗细适中的水柱
    var spout = new THREE.Group();
    add(onsen, spout, -1.55, 0, -1.35);
    spout.name='Spring_Bamboo_Spout';
    const brass=mat(0x835123,{metalness:.35,roughness:.46}),hemp=mat(0x462516);
    function collar(y,r,h,m){
      add(spout,mesh(new THREE.CylinderGeometry(r,r,h,20),m),0,y,0);
    }
    collar(.796,.132,1.59,reed);
    for(const y of [.64,1.06,1.54])collar(y,.145,.034,brass);
    for(let j=0;j<5;j++)collar(1.23+j*.029,.146,.022,hemp);
    const nozzle=new THREE.Group();add(spout,nozzle,0,1.398,0,0,-.155,-Math.PI/2-.138);
    add(nozzle,mesh(new THREE.CylinderGeometry(.118,.12,.83,24,1,true),reed),0,.304,0);
    add(nozzle,mesh(new THREE.CylinderGeometry(.091,.092,.23,24,1,true),new THREE.MeshStandardMaterial({side:THREE.BackSide,color:0x251307})),0,.608,0);
    add(nozzle,mesh(new THREE.CircleGeometry(.092,24),hemp),0,.5,0,-Math.PI/2,0,0);
    add(nozzle,mesh(new THREE.RingGeometry(.09,.119,24),mat(0xe2c68a)),0,.721,0,-Math.PI/2,0,0);
    for(const y of [.22,.26,.63])add(nozzle,mesh(new THREE.CylinderGeometry(.126,.126,.025,24),y>.6?brass:hemp),0,y,0);
    // Local origin is the bamboo foot. Offset the ripples to the end of the falling arc.
    const jetCurve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(.694,1.265,.108),new THREE.Vector3(1.014,1.203,.156),new THREE.Vector3(1.152,.309,.186));
    const jet=new THREE.MeshPhongMaterial({color:0x89e6ed,transparent:true,opacity:.64,shininess:105,depthWrite:false});
    add(spout,mesh(new THREE.TubeGeometry(jetCurve,26,.051,12,false),jet,false),0,0,0);
    const movingWater=instanced(spout,new THREE.SphereGeometry(1,8,5),new THREE.MeshBasicMaterial({color:0xe4ffff,transparent:true,opacity:.8,depthWrite:false}),Array.from({length:26},()=>[0,0,0,.01]));
    const stopMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function pour(time){
      for(let i=0;i<26;i++){
        const q=(i*.618034+time*(i<9?1.3:2.2))%1;
        if(i<9){
          jetCurve.getPoint(q,_instDummy.position);
          _instDummy.position.z+=.043;
          _instDummy.scale.set(.012,.024+.042*q,.014);
        }else{
          const r=.04+.19*q;
          _instDummy.position.set(1.152+r*Math.cos(i*2.4),.324+q*(1-q)*(.31+i%4*.087),.186+r*Math.sin(i*2.4));
          _instDummy.scale.setScalar(.009+.013*(1-q));
        }
        _instDummy.rotation.set(0,0,0);_instDummy.updateMatrix();movingWater.setMatrixAt(i,_instDummy.matrix);
      }
      movingWater.instanceMatrix.needsUpdate=true;
    }
    var oldPropsStart = onsen.children.length;
    // 温泉旁木桶与木勺
    add(onsen, cyl(0.22, 0.19, 0.26, 10, C.honeyWood), 1.95, 0.15, 1.25);
    add(onsen, cyl(0.19, 0.19, 0.02, 10, 0xB78550), 1.95, 0.28, 1.25);
    add(onsen, cyl(0.02, 0.02, 0.5, 6, C.lightWood), 2.2, 0.28, 1.35, 0, 0, -0.5);

    var oldProps = onsen.children.slice(oldPropsStart);
    // 温泉小木灯笼（黄昏点亮）
    var onsenLantern = new THREE.Group();
    add(onsen, onsenLantern, 2.05, 0, -0.95);
    add(onsenLantern, box(0.09, 0.75, 0.09, C.honeyWood), 0, 0.38, 0);
    var smallGlow = mat(0xFFE3AE, { emissive: 0xFFB35C, emissiveIntensity: 0 });
    add(onsenLantern, box(0.24, 0.28, 0.24, smallGlow), 0, 0.9, 0);
    add(onsenLantern, mesh(new THREE.ConeGeometry(0.24, 0.18, 4), mat(C.darkWood, { flatShading: true })), 0, 1.13, 0, 0, Math.PI / 4, 0);
    for(const side of [-1,1]){
      for(const edge of [-1,1])add(onsenLantern,box(.028,.301,.028,0x422411),.122*side,.9,.122*edge);
      add(onsenLantern,box(.313,.036,.313,0x4b2d19),0,.9+side*.146,0);
    }
    lanternMeshes.push(smallGlow);
    var onsenHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: lanternGlowTex, color: 0xFFB65A, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    onsenHalo.scale.setScalar(1.2);
    add(onsenLantern, noRaycast(onsenHalo), 0, 0.9, 0);
    lanternHalos.push(onsenHalo);
    var onsenLight = new THREE.PointLight(0xFFB766, 0, 4.5, 2);
    add(onsenLantern, onsenLight, 0, 0.9, 0);
    lanternLights.push({ light: onsenLight, weight: 0.7 });

    // Warm lattice lights. Decals give a small falloff without extra point lights.
    const basalt=mat(0x494b41),timber=mat(0x402110),paper=mat(0xffdfa7,{emissive:0xff922e,emissiveIntensity:0});
    lanternMeshes.push(paper);
    const lattice=[],feet=[],shades=[],roofs=[];
    for(const [x,z] of [[1.56,6.44],[-2.13,4.36],[3.86,3.32],[-3.1,-.64]]){
      feet.push([x,.078,z,.48,.156,.48],[x,.172,z,.407,.05,.407]);
      shades.push([x,.36,z,.289,.334,.289]);
      roofs.push([x,.594,z,1,1,1,0,Math.PI/4,0]);
      for(const sign of [-1,1]){
        for(const corner of [-1,1])lattice.push([x+.153*sign,.36,z+.153*corner,.036,.35,.036]);
        lattice.push([x,.36,z+sign*.15,.017,.33,.018],[x+sign*.15,.36,z,.018,.33,.017]);
      }
      for(const y of [.253,.454,.53])lattice.push([x,y,z,.346,.023,.346]);
      const pool=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.8),new THREE.MeshBasicMaterial({map:lanternGlowTex,color:0xffab39,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
      add(island,noRaycast(pool),x,.043,z,-Math.PI/2,0,0);lanternHalos.push(pool);
    }
    const unit=new THREE.BoxGeometry(1,1,1);
    for(const [spec,m,g] of [[feet,basalt,unit],[lattice,timber,unit],[shades,paper,unit],[roofs,basalt,new THREE.CylinderGeometry(.085,.347,.127,4)]]){
      instanced(island,g,m,spec,{castShadow:true,receiveShadow:true}).name='Courtyard_Lanterns';
    }
    // 轻薄可见的温泉蒸汽（单次 Points 绘制）
    var glowTex = makeGlowTexture();
    var steamPuffs = [];
    var steamCount = 18;
    var steamPositions = new Float32Array(steamCount * 3);
    for (var psi = 0; psi < steamCount; psi++) {
      steamPuffs.push({
        ox: (rng() - 0.5) * 2.1,
        oz: (rng() - 0.5) * 2.1,
        phase: rng(),
        speed: 0.11 + rng() * 0.08
      });
    }
    var steamGeo = new THREE.BufferGeometry();
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
    var steamMat = new THREE.PointsMaterial({
      map: glowTex, color: 0xFFFFFF, size: 1.1, transparent: true, opacity: 0.26,
      depthWrite: false, sizeAttenuation: true
    });
    var steamPoints = new THREE.Points(steamGeo, steamMat);
    steamPoints.userData.noRaycast = true;
    onsen.add(steamPoints);

    // ---------- 木栈道小码头 ----------
    var pierCfg = L.pier || { x: 7.8, z: -3.9 };
    var pier = new THREE.Group();
    add(island, pier, pierCfg.x, 0, pierCfg.z);
    var pierDir = new THREE.Vector2(0.93, -0.37).normalize();
    var pierSide = new THREE.Vector2(-pierDir.y, pierDir.x);
    var pierStart = -2.3, pierLen = 5.0, plankCount = 20;
    var pierPosts = [], plankSpecs = [], postSpecs = [];
    var pierYaw = Math.atan2(pierDir.y, pierDir.x);
    for (var pc = 0; pc < plankCount; pc++) {
      var dist = pierStart + (pc + 0.5) / plankCount * pierLen;
      plankSpecs.push([pierDir.x * dist, 0.46, pierDir.y * dist, 0.24, 1, 1.42,
        0, pierYaw, 0, pc % 3 === 0 ? 0xD7A870 : C.lightWood]);
    }
    for (var pp = 0; pp < 5; pp++) {
      var pd = pierStart + 0.4 + pp * (pierLen - 0.7) / 4;
      for (var side = -1; side <= 1; side += 2) {
        var px = pierDir.x * pd + pierSide.x * side * 0.72;
        var pz = pierDir.y * pd + pierSide.y * side * 0.72;
        postSpecs.push([px, 0.05, pz, 1, 1, 1, 0, 0, 0, C.darkWood]);
        pierPosts.push(new THREE.Vector3(px, 0.66, pz));
      }
    }
    instanced(pier, new THREE.BoxGeometry(1, 0.09, 1), mat(0xFFFFFF, { roughness: 0.9 }), plankSpecs, { castShadow: true });
    instanced(pier, new THREE.CylinderGeometry(0.085, 0.10, 1.5, 7), mat(0xFFFFFF, { roughness: 0.9 }), postSpecs);
    // 绳索栏杆
    for (var side2 = -1; side2 <= 1; side2 += 2) {
      var ropePoints = [];
      for (var rp = 0; rp < 5; rp++) {
        var rd = pierStart + 0.4 + rp * (pierLen - 0.7) / 4;
        ropePoints.push(new THREE.Vector3(
          pierDir.x * rd + pierSide.x * side2 * 0.72, 0.66,
          pierDir.y * rd + pierSide.y * side2 * 0.72
        ));
      }
      for (var seg = 0; seg < ropePoints.length - 1; seg++) {
        var a = ropePoints[seg], b = ropePoints[seg + 1];
        var mid = a.clone().lerp(b, 0.5);
        mid.y -= 0.11;
        var curve = new THREE.CatmullRomCurve3([a, mid, b]);
        var rope = mesh(new THREE.TubeGeometry(curve, 8, 0.022, 5, false), mat(C.rope));
        pier.add(rope);
      }
    }
    // 木桩海鸥
    var perched = new THREE.Group();
    add(pier, perched, pierDir.x * (pierStart + pierLen - 0.3) + pierSide.x * 0.72, 0.8,
      pierDir.y * (pierStart + pierLen - 0.3) + pierSide.y * 0.72);
    add(perched, sph(0.16, 0xFFFFFF, { detail: 1 }), 0, 0.16, 0);
    add(perched, sph(0.10, 0xFFFFFF, { detail: 1 }), 0.03, 0.38, 0.06);
    var beak = mesh(new THREE.ConeGeometry(0.035, 0.12, 5), mat(0xF0A24B));
    add(perched, beak, 0.03, 0.37, 0.19, Math.PI / 2, 0, 0);
    add(perched, sph(0.015, 0x333333, { detail: 0 }), 0.09, 0.41, 0.11);
    add(perched, sph(0.11, 0xD8E3E8, { detail: 0 }), -0.12, 0.17, -0.02);

    // 远处白帆船（右上方海面，完整入画）
    var boat = new THREE.Group();
    var boatPt = skyPoint(0.82, 0.25, 37);
    add(scene, boat, boatPt.x, -0.48, boatPt.z, 0, 0.5, 0);
    boat.scale.setScalar(1.45);
    var hull = blob(0.42, 0xE8D5B8, { sphere: true });
    hull.scale.set(0.95, 0.24, 0.34);
    add(boat, hull, 0, 0.08, 0);
    add(boat, box(1.1, 0.08, 0.36, 0xFFFCF4), 0, 0.19, 0);
    add(boat, cyl(0.025, 0.03, 1.75, 6, C.darkWood), 0, 0.96, 0);
    var sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.quadraticCurveTo(-0.05, 0.85, 0, 1.62);
    sailShape.quadraticCurveTo(0.62, 0.95, 0.88, 0.10);
    sailShape.closePath();
    var sailMat = new THREE.MeshStandardMaterial({ color: 0xFFFDF6, emissive: 0xFFF3DC, emissiveIntensity: 0.28, roughness: 0.9, side: THREE.DoubleSide });
    var sail = mesh(new THREE.ExtrudeGeometry(sailShape, { depth: 0.025, bevelEnabled: false }), sailMat);
    add(boat, sail, 0.04, 0.22, 0);
    var jibShape = new THREE.Shape();
    jibShape.moveTo(0, 0);
    jibShape.lineTo(0, 1.18);
    jibShape.lineTo(-0.48, 0.08);
    jibShape.closePath();
    add(boat, mesh(new THREE.ExtrudeGeometry(jibShape, { depth: 0.02, bevelEnabled: false }), sailMat), -0.03, 0.20, 0);
    noRaycast(boat);

    // 空中海鸥（固定镜头下保证入画）
    var flyingGulls = [];
    var gullNdc = [[0.42, 0.70, 30], [0.64, 0.58, 32], [0.74, 0.74, 36]];
    for (var fg = 0; fg < gullNdc.length; fg++) {
      var gull = new THREE.Group();
      add(gull, blob(0.13, 0xFFFFFF, { sphere: true }), 0, 0, 0);
      var lw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.16), mat(0xFFFFFF));
      var rw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.16), mat(0xFFFFFF));
      add(gull, lw, -0.24, 0.02, 0, 0, 0, 0.18);
      add(gull, rw, 0.24, 0.02, 0, 0, 0, -0.18);
      var gp = skyPoint(gullNdc[fg][0], gullNdc[fg][1], gullNdc[fg][2]);
      gull.scale.setScalar(1.5);
      add(scene, noRaycast(gull), gp.x, gp.y, gp.z);
      flyingGulls.push({ group: gull, left: lw, right: rw, phase: fg * 2.1, cx: gp.x, cz: gp.z, baseY: gp.y });
    }

    // ---------- 开放式柜台（绝对无顶棚，居中紧凑） ----------
    var c = L.counter || { x: 0, z: 1.0, width: 5.8, depth: 1.0, height: 1.05 };
    var counter = new THREE.Group();
    add(island, counter, c.x, 0, c.z);
    addAO(c.x, c.z, c.width * 0.58, 1.1);

    var topThick = 0.12;
    add(counter, box(c.width, topThick, c.depth, C.lightWood), 0, c.height - topThick / 2, 0);
    add(counter, box(c.width + 0.06, 0.035, c.depth + 0.06, C.honeyWood), 0, c.height - topThick - 0.01, 0);
    // 竖向木条前板（实例化）
    var slatCount = 22, slatW = (c.width - 0.2) / slatCount, slatSpecs = [];
    for (var sl = 0; sl < slatCount; sl++) {
      slatSpecs.push([-(c.width - 0.2) / 2 + (sl + 0.5) * slatW, 0.52, c.depth / 2 - 0.035,
        slatW * 0.86, 0.82, 0.055, 0, 0, 0, sl % 4 === 0 ? 0xE3BA85 : C.honeyWood]);
    }
    var counterSlatMesh = instanced(counter, new THREE.BoxGeometry(1, 1, 1), mat(0xFFFFFF, { roughness: 0.9 }), slatSpecs);
    add(counter, box(c.width, 0.09, c.depth - 0.12, C.honeyWood), 0, 0.11, 0);
    add(counter, box(c.width, 0.07, 0.07, C.darkWood), 0, c.height - topThick - 0.05, c.depth / 2 - 0.02);
    add(counter, box(c.width, 0.07, 0.07, C.darkWood), 0, c.height - topThick - 0.05, -c.depth / 2 + 0.02);
    for (var es = -1; es <= 1; es += 2) {
      add(counter, box(0.08, 0.86, c.depth - 0.1, C.lightWood), es * (c.width / 2 - 0.04), 0.52, 0);
    }
    // 柜台正面贝壳雕花（无文字）
    var shellBadge = new THREE.Group();
    add(shellBadge, extrude(roundedRectShape(0.46, 0.36, 0.12), 0.03, C.lightWood), 0, 0, 0);
    for (var sr = -2; sr <= 2; sr++) {
      add(shellBadge, box(0.024, 0.22, 0.02, C.relief), sr * 0.065, 0.01, 0.04, 0, 0, sr * 0.22);
    }
    add(counter, noRaycast(shellBadge), 0, 0.50, c.depth / 2 + 0.01);

    // 圆形浅木托盘 + 编织草垫
    var trayCfg = L.tray || { x: 0, y: 1.08, z: 0.95 };
    var tray = new THREE.Group();
    add(island, tray, trayCfg.x, trayCfg.y, trayCfg.z);
    add(tray, cyl(0.62, 0.62, 0.018, 24, 0xDEC292), 0, 0.01, 0);
    add(tray, cyl(0.54, 0.51, 0.05, 28, C.lightWood), 0, 0.035, 0);
    add(tray, mesh(new THREE.TorusGeometry(0.52, 0.036, 7, 28), mat(C.honeyWood)), 0, 0.06, 0, Math.PI / 2, 0, 0);
    var trayItemsGroup = new THREE.Group();
    tray.add(trayItemsGroup);

    // 柜台左端饭团竹篮装饰（不参与交互）
    var basket = new THREE.Group();
    add(counter, noRaycast(basket), -2.35, c.height + 0.01, 0.08);
    add(basket, cyl(0.36, 0.27, 0.24, 14, 0xC9975F), 0, 0.12, 0);
    add(basket, mesh(new THREE.TorusGeometry(0.35, 0.026, 6, 16), mat(0xB58450)), 0, 0.24, 0, Math.PI / 2, 0, 0);
    for (var on = 0; on < 5; on++) {
      var oa2 = on / 5 * Math.PI * 2;
      var rice = blob(0.10, 0xFBF7EA, { sphere: true });
      rice.scale.set(0.09, 0.115, 0.075);
      add(basket, rice, Math.cos(oa2) * 0.17, 0.26, Math.sin(oa2) * 0.14);
      add(basket, box(0.08, 0.06, 0.05, 0x476C4A), Math.cos(oa2) * 0.17, 0.21, Math.sin(oa2) * 0.14 + 0.055);
    }
    add(counter, noRaycast(cyl(0.12, 0.10, 0.16, 10, C.honeyWood)), 2.35, c.height + 0.08, 0.05);

    // ---------- 一体式四格木橱柜（概念 01/02 基准） ----------
    var categories = CONFIG.categories || [
      { id: 'food', x: -1.95, icon: 'triangle' },
      { id: 'drink', x: -0.65, icon: 'cup' },
      { id: 'towel', x: 0.65, icon: 'towel' },
      { id: 'bath', x: 1.95, icon: 'bucket' }
    ];
    var shelfStandX = L.shelfStandX || [-1.95, -0.65, 0.65, 1.95];
    var shelfStandZ = L.shelfStandZ !== undefined ? L.shelfStandZ : -0.35;
    var shelfFrames = {};
    var shelfItemGroups = {};
    var shelfItemEntries = [];
    var standDeckY = 1.18; // 格内底板顶面
    var cabinetW = 5.36, cabinetD = 0.72, cellW = cabinetW / 4;
    var cabinet = new THREE.Group();
    add(island, cabinet, 0, 0, shelfStandZ);
    addAO(0, shelfStandZ, cabinetW * 0.55, 0.9);

    // 一次性下部柜体与顶板（浅蜜木框架）
    add(cabinet, noRaycast(box(cabinetW, standDeckY - 0.06, cabinetD, C.honeyWood)), 0, (standDeckY - 0.06) / 2, 0);
    add(cabinet, noRaycast(box(cabinetW + 0.12, 0.10, cabinetD + 0.10, C.lightWood)), 0, 2.22, 0.02);
    add(cabinet, noRaycast(box(cabinetW + 0.06, 0.06, cabinetD + 0.04, C.honeyWood)), 0, 2.30, 0.02);
    // 顶部一排贝壳纹短暖帘
    var shelfNorenMat = new THREE.MeshStandardMaterial({ map: norenTex, roughness: 0.9, side: THREE.DoubleSide });
    var shelfNorenRod = cyl(0.032, 0.032, cabinetW + 0.2, 8, C.darkWood);
    add(cabinet, noRaycast(shelfNorenRod), 0, 3.02, 0.28, 0, 0, Math.PI / 2);
    for (var sn = 0; sn < 4; sn++) {
      var snPivot = new THREE.Group();
      var snPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.48, 3, 3), shelfNorenMat);
      snPanel.position.y = -0.24;
      snPivot.add(snPanel);
      add(cabinet, noRaycast(snPivot), -2.01 + sn * 1.34, 3.00, 0.28);
      norenPanels.push({ pivot: snPivot, phase: sn * 1.1 + 0.4 });
    }

    for (var catIdx = 0; catIdx < categories.length; catIdx++) {
      var cat = categories[catIdx];
      var cx = shelfStandX[catIdx] !== undefined ? shelfStandX[catIdx] : cat.x;
      var comp = new THREE.Group();
      add(cabinet, comp, cx, 0, 0);
      // 深色背板让商品轮廓清晰，格底板与两侧立柱
      add(comp, box(cellW - 0.04, 1.04, 0.06, 0x8E6442), 0, 1.68, -cabinetD / 2 + 0.04);
      add(comp, box(cellW - 0.02, 0.07, cabinetD - 0.06, C.lightWood), 0, standDeckY - 0.035, 0);
      add(comp, box(cellW - 0.02, 0.045, 0.05, C.honeyWood), 0, standDeckY + 0.01, cabinetD / 2 - 0.03);
      for (var sidePost = -1; sidePost <= 1; sidePost += 2) {
        add(comp, box(0.085, 1.08, cabinetD, C.lightWood), sidePost * (cellW / 2 - 0.042), 1.68, 0);
      }
      // 小巧圆角雕刻图标木牌（位于格子上沿，不遮挡商品）
      add(comp, makeCategoryPlaque(cat.icon), 0, 2.48, 0.24, 0, 0.10, 0);
      setPick(comp, { type: 'shelf', category: cat.id });
      shelfFrames[cat.id] = comp;

      var itemGroup = new THREE.Group();
      add(island, itemGroup, cx, 0, shelfStandZ);
      shelfItemGroups[cat.id] = itemGroup;
    }

    // ---------- 圆木凳与气泡 ----------
    var seats = L.guestSeats || [{ x: -1.15, z: 2.08, rotY: 0.10 }, { x: 1.15, z: 2.08, rotY: -0.10 }];
    var stools = [];
    var guestSlots = [null, null];
    var wandererSlots = [];
    var wandererControllers = [];
    var interactables = [];

    var cloudIconTex = makeWaitIconTexture('cloud');
    var shellIconTex = makeWaitIconTexture('shell');
    var bubbleBorderGeo = extrude(roundedRectShape(0.72, 0.52, 0.18), 0.02, 0xEAD7BC).geometry;
    var bubbleFaceGeo = extrude(roundedRectShape(0.67, 0.47, 0.16), 0.025, 0xFFFDF8).geometry;
    var bubbleTailShape = new THREE.Shape();
    bubbleTailShape.moveTo(-0.10, -0.21);
    bubbleTailShape.lineTo(0.06, -0.21);
    bubbleTailShape.lineTo(-0.12, -0.33);
    bubbleTailShape.closePath();
    var bubbleTailGeo = extrude(bubbleTailShape, 0.018, 0xFFFDF8).geometry;
    var bubbleBorderMat = mat(0xEAD7BC, { roughness: 0.9 });
    var bubbleFaceMat = mat(0xFFFDF8, { roughness: 0.9 });

    function makeBubble() {
      var g = new THREE.Group();
      var border = new THREE.Mesh(bubbleBorderGeo, bubbleBorderMat);
      var face = new THREE.Mesh(bubbleFaceGeo, bubbleFaceMat);
      add(g, border, 0, 0, -0.005);
      add(g, face, 0, 0, 0.018);
      add(g, new THREE.Mesh(bubbleTailGeo, bubbleFaceMat), 0, 0, 0.02);
      var cloudMat2 = new THREE.MeshBasicMaterial({ map: cloudIconTex, transparent: true, opacity: 0.95, depthWrite: false });
      var shellMat2 = new THREE.MeshBasicMaterial({ map: shellIconTex, transparent: true, opacity: 0, depthWrite: false });
      var cloudIcon = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.22), cloudMat2);
      var shellIcon = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.22), shellMat2);
      add(g, cloudIcon, 0, 0.01, 0.06);
      add(g, shellIcon, 0, 0.01, 0.065);
      g.rotation.y = 0.38;
      g.scale.setScalar(0.52);
      g.userData.cloudMat = cloudMat2;
      g.userData.shellMat = shellMat2;
      return noRaycast(g);
    }

    for (var gi = 0; gi < 2; gi++) {
      var seat = seats[gi];
      var stool = new THREE.Group();
      add(island, stool, seat.x, 0, seat.z, 0, seat.rotY || 0, 0);
      addAO(seat.x, seat.z, 0.55, 0.5);
      add(stool, cyl(0.36, 0.36, 0.10, 16, C.lightWood), 0, 0.52, 0);
      add(stool, mesh(new THREE.TorusGeometry(0.35, 0.022, 6, 18), mat(C.honeyWood)), 0, 0.52, 0, Math.PI / 2, 0, 0);
      for (var lg = 0; lg < 4; lg++) {
        var la = lg / 4 * Math.PI * 2 + Math.PI / 4;
        add(stool, cyl(0.045, 0.055, 0.50, 6, C.honeyWood), Math.cos(la) * 0.23, 0.25, Math.sin(la) * 0.23, 0, 0, 0);
      }
      var bubble = makeBubble();
      bubble.position.set(gi === 0 ? -0.20 : 0.20, 2.36, 0.05);
      bubble.visible = false;
      stool.add(bubble);
      setPick(stool, { type: 'seat', index: gi });
      stools.push(stool);
      guestSlots[gi] = { seat: seat, stool: stool, controller: null, group: null, bubble: bubble, patience: 1 };
    }

    // 浙江风物 P0：已确认的实体微缩基础色贴图。
    // 仅绑定静态模型；保留几何、拾取、座位与时段状态。图片未加载时继续使用原色。
    var zhejiangMaterialTargets = { T01: [], T02: [], T03: [], T15: [], T16: [] };
    function collectMaterialTargets(root, colors, id) {
      root.traverse(function (o) {
        if (!o.isMesh || o.isInstancedMesh || !o.material || !o.material.isMeshStandardMaterial ||
            !o.material.color || o.material.map || !o.geometry.attributes.uv) return;
        if (colors.indexOf(o.material.color.getHex()) !== -1) zhejiangMaterialTargets[id].push(o);
      });
    }
    function loadZhejiangMaterial(id, filename, roughness) {
      new THREE.TextureLoader().load('assets/textures/' + filename, function (tex) {
        tex.encoding = THREE.sRGBEncoding;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        zhejiangMaterialTargets[id].forEach(function (o) {
          if (!o.geometry.attributes.uv) return;
          // Clone so a stone mesh never changes the shared moss material.
          var m = o.material.clone();
          m.color.setHex(0xFFFFFF);
          m.map = tex;
          m.roughness = roughness;
          m.metalness = 0;
          m.needsUpdate = true;
          o.material = m;
          if (o.isInstancedMesh && o.instanceColor) {
            // Original saturated palette would multiply and darken the new albedo.
            for (var i = 0; i < o.count; i++) {
              var tint = id === 'T03' ? 1 : 0.94 + (i % 5) * 0.015;
              o.setColorAt(i, new THREE.Color().setRGB(tint, tint, tint));
            }
            o.instanceColor.needsUpdate = true;
          }
        });
      }, undefined, function () {
        console.warn('浙江材质未加载，保留原始材质:', filename);
      });
    }
    var furnitureWoodColors = [C.lightWood, C.honeyWood, C.darkWood, 0x8E6442];
    [counter, cabinet, tray].concat(stools).forEach(function (root) {
      collectMaterialTargets(root, furnitureWoodColors, 'T01');
    });
    zhejiangMaterialTargets.T01.push(counterSlatMesh);
    collectMaterialTargets(inn, [C.lightWood], 'T01');
    collectMaterialTargets(inn, [C.honeyWood, C.darkWood, 0x8C5A38], 'T02');
    collectMaterialTargets(roof, [C.roofBlue, 0x729BAE, 0x638CA0, 0x5B8092], 'T03');
    zhejiangMaterialTargets.T03.push(roofTileMesh, roofCapMesh);
    collectMaterialTargets(inn, [C.whitewash], 'T15');
    collectMaterialTargets(inn, [0xA9B0AC, 0xB6BDBA], 'T16');
    collectMaterialTargets(stoneLantern, [0x99A6A2, 0xA8B4B0, 0x8C9B97, 0x94A39E, 0x8E9D98], 'T16');
    zhejiangMaterialTargets.T16.push(edgeRockMesh, stepMesh, onsenRockMesh);
    loadZhejiangMaterial('T01', 'T01_light_honey_wood_v1.png', 0.67);
    loadZhejiangMaterial('T02', 'T02_dark_wood_beam_v1.1.png', 0.84);
    loadZhejiangMaterial('T03', 'T03_blue_gray_roof_tile_v1.png', 0.81);
    loadZhejiangMaterial('T15', 'T15_rammed_earth_wall_v1.png', 0.97);
    loadZhejiangMaterial('T16', 'T16_mountain_stream_stone_v1.png', 0.86);

    // ---------- 资产防御性构建 ----------
    function buildAnimalSafe(species) {
      var A = FSI && FSI.Assets;
      if (!CONFIG.zhujiGuests.includes(species) && species !== 'treefrog' && A && typeof A.buildAnimal === 'function') {
        try {
          var ctrl = A.buildAnimal(species);
          if (ctrl && ctrl.group && ctrl.group.isObject3D) {
            markDynamicGeometries(ctrl.group);
            return ctrl;
          }
        } catch (e) {}
      }
      // 兜底小动物
      var g = new THREE.Group();
      var col = species === 'egret' ? 0xfffaef : species === 'kingfisher' ? 0x15778f : species === 'treefrog' ? 0x84B851 : species === 'bunny' ? 0xF7F3EB : species === 'fox' ? 0xE8915A :
        species === 'deer' ? 0xCFA073 : species === 'duck' ? 0xFFF7D8 :
        species === 'seagull' ? 0xFFFFFF : 0xA87A52;
      add(g, sph(0.32, col, { detail: 1 }), 0, 0.38, 0);
      add(g, sph(0.25, col, { detail: 1 }), 0, 0.82, 0.06);
      add(g, sph(0.035, 0x2B2622, { detail: 0 }), -0.09, 0.86, 0.27);
      add(g, sph(0.035, 0x2B2622, { detail: 0 }), 0.09, 0.86, 0.27);
      if(CONFIG.zhujiGuests.includes(species)){
        add(g,cyl(.005,.068,.266,12,0x292429),0,.794,.385,Math.PI/2,0,0);
        add(g,sph(.212,species==='kingfisher'?0xf09332:0xfffaf1),0,.367,.157);
        for(const d of [-1,1])add(g,sph(.068,species==='kingfisher'?0xda712a:0xf0b731),d*.124,.08,.143);
      }
      if (species === 'bunny') {
        add(g, cyl(0.055, 0.065, 0.36, 7, col), -0.11, 1.18, 0.02, 0, 0, 0.12);
        add(g, cyl(0.055, 0.065, 0.36, 7, col), 0.11, 1.18, 0.02, 0, 0, -0.12);
      }
      g.traverse(function (o) { if (o.geometry) o.geometry.userData._sceneOwned = true; });
      return { group: g, species: species, update: null, setPose: null };
    }

    // 道具原型缓存：克隆共享几何与材质，避免反复构建导致几何累积
    var itemPrototypes = {};
    function buildItemSafe(id) {
      if (itemPrototypes[id]) return itemPrototypes[id].clone(true);
      var built = buildItemRaw(id);
      itemPrototypes[id] = built;
      return built.clone(true);
    }

    function buildItemRaw(id) {
      var A = FSI && FSI.Assets;
      if (A && typeof A.buildItem === 'function') {
        try {
          var obj = A.buildItem(id);
          if (obj && obj.isObject3D) return obj;
        } catch (e) {}
      }
      // 兜底占位物
      var itemDef = null;
      var allItems = (CONFIG.items || []).concat(CONFIG.extensionItems || []);
      for (var i = 0; i < allItems.length; i++) if (allItems[i].id === id) itemDef = allItems[i];
      var col = itemDef ? itemDef.color : 0xE8C79B;
      var g = new THREE.Group();
      if (itemDef && (itemDef.category === 'drink')) {
        add(g, cyl(0.14, 0.11, 0.36, 10, col), 0, 0.18, 0);
        add(g, cyl(0.02, 0.02, 0.18, 5, 0xFFFFFF), 0.07, 0.42, 0, 0, 0, -0.2);
      } else if (itemDef && itemDef.category === 'towel') {
        add(g, box(0.42, 0.12, 0.30, col), 0, 0.06, 0);
        add(g, box(0.40, 0.11, 0.28, col), 0, 0.17, 0);
      } else {
        add(g, cyl(0.18, 0.20, 0.28, 10, col), 0, 0.14, 0);
      }
      return g;
    }

    // FSI.Assets 每次构建动物都会创建全新几何（材质走共享 matCache），标记后统一释放
    function markDynamicGeometries(root) {
      root.traverse(function (o) {
        if (o.geometry) o.geometry.userData._sceneOwned = true;
        if (o.material && o.material.userData && o.material.userData._sceneOwned) {
          o.material.userData._marked = true;
        }
      });
    }

    function disposeOwned(root) {
      root.traverse(function (o) {
        if (o.geometry && o.geometry.userData && o.geometry.userData._sceneOwned) {
          o.geometry.dispose();
        }
        if (o.material && o.material.userData && o.material.userData._sceneOwned) {
          o.material.dispose();
        }
      });
    }

    function clearGroup(group) {
      for (var h = highlights.length - 1; h >= 0; h--) {
        if (group.getObjectById(highlights[h].entry.group.id)) {
          endHighlight(highlights[h]);
          highlights.splice(h, 1);
        }
      }
      while (group.children.length) {
        var child = group.children[0];
        group.remove(child);
        disposeOwned(child);
      }
    }

    // ---------- 接口实现 ----------
    var shelfItems = {};
    var trayItems = [];
    var highlights = [];
    var pendingHighlight = null;
    var elapsed = 0;

    function refreshInteractables() {
      interactables.length = 0;
      for (var k in shelfFrames) if (shelfFrames.hasOwnProperty(k)) interactables.push(shelfFrames[k]);
      for (var i = 0; i < shelfItemEntries.length; i++) interactables.push(shelfItemEntries[i].group);
      for (var j = 0; j < trayItems.length; j++) interactables.push(trayItems[j].group);
      for (var g = 0; g < guestSlots.length; g++) {
        interactables.push(stools[g]);
        if (guestSlots[g] && guestSlots[g].group) interactables.push(guestSlots[g].group);
      }
      for (var w = 0; w < wandererSlots.length; w++) interactables.push(wandererSlots[w].group);
    }

    function setShelfItems(itemIdsByCategory) {
      shelfItemEntries = [];
      var data = itemIdsByCategory || {};
      for (var ci = 0; ci < categories.length; ci++) {
        var catId = categories[ci].id;
        var container = shelfItemGroups[catId];
        if (!container) continue;
        clearGroup(container);
        shelfItems[catId] = [];
        var ids = data[catId] || [];
        if (!Array.isArray(ids)) ids = [ids];
        ids = ids.slice(0, 4);
        var n = ids.length;
        if (n > 2) {
          var divider = noRaycast(box(1.18, 0.037, 0.54, C.honeyWood));
          divider.geometry.userData._sceneOwned = true;
          add(container, divider, 0, 1.66, 0.066);
        }
        for (var i = 0; i < n; i++) {
          var id = typeof ids[i] === 'string' ? ids[i] : (ids[i] && ids[i].id) || '';
          var item = buildItemSafe(id);
          // 格内成组饱满陈列，体积够大、热区清晰、无立柱遮挡
          var stacked = n > 2;
          var size = new THREE.Box3().setFromObject(item).getSize(new THREE.Vector3());
          var scale = Math.min(n === 1 ? 1.85 : 1.45, (n === 1 ? 1.03 : 0.54) / size.x,
            (stacked ? 0.415 : 0.86) / size.y, 0.56 / size.z);
          var ox = n === 1 || (i === 2 && n === 3) ? 0 : (i % 2 ? 0.30 : -0.30);
          var holder = new THREE.Group();
          holder.add(item);
          holder.position.set(ox, i >= 2 ? 1.685 : standDeckY + 0.01, 0.12);
          holder.scale.setScalar(scale);
          setPick(holder, { type: 'item', id: id, category: catId });
          container.add(holder);
          var entry = { id: id, category: catId, group: holder, baseScale: scale };
          shelfItemEntries.push(entry);
          shelfItems[catId].push(entry);
        }
      }
      refreshInteractables();
      if (pendingHighlight) {
        var ph = pendingHighlight;
        pendingHighlight = null;
        highlightItem(ph.id, ph.duration);
      }
    }

    function setTrayItems(ids) {
      clearGroup(trayItemsGroup);
      trayItems = [];
      var list = Array.isArray(ids) ? ids.slice(0, 4) : (ids ? [ids] : []);
      for (var i = 0; i < list.length; i++) {
        var id = typeof list[i] === 'string' ? list[i] : (list[i] && list[i].id) || '';
        var item = buildItemSafe(id);
        var holder = new THREE.Group();
        holder.add(item);
        // Fit the full footprint, including handles and rolled towels, inside the rim.
        const cells=[null,[[0,0]],[[-.221,.018],[.221,-.018]],
          [[-.185,.115],[.185,.115],[0,-.215]],
          [[-.169,-.169],[.169,-.169],[-.169,.169],[.169,.169]]];
        const pos=cells[list.length][i];
        const bounds=new THREE.Box3().setFromObject(item);
        const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
        item.position.x-=center.x;item.position.z-=center.z;item.position.y-=bounds.min.y;
        const maxWidth=[0,.635,.385,.29,.293][list.length];
        var scale=Math.min(1.3,maxWidth/Math.max(size.x,size.z,.001));
        holder.position.set(pos[0],.061,pos[1]);
        holder.scale.setScalar(scale);
        setPick(holder, { type: 'trayItem', id: id, slot: i });
        trayItemsGroup.add(holder);
        trayItems.push({ id: id, group: holder, baseScale: scale, onTray:true });
      }
      refreshInteractables();
    }

    function beginHighlight(entry, duration) {
      var saved = [];
      entry.group.traverse(function (o) {
        if (o.isMesh && o.material) {
          var orig = o.material;
          var glow = orig.clone();
          if (glow.emissive) {
            glow.emissive = new THREE.Color(0xFFD86B);
            glow.emissiveIntensity = 0.55;
          }
          o.material = glow;
          saved.push({ mesh: o, orig: orig, glow: glow });
        }
      });
      highlights.push({ entry: entry, saved: saved, t: 0, duration: duration });
    }

    function endHighlight(h) {
      for (var i = 0; i < h.saved.length; i++) {
        var s = h.saved[i];
        s.mesh.material = s.orig;
        if (s.glow.dispose) s.glow.dispose();
      }
      h.entry.group.scale.setScalar(h.entry.baseScale);
      h.entry.group.position.y = h.entry.baseY;
    }

    function highlightItem(id, duration) {
      var dur = duration || 1.5;
      var found = false;
      var all = shelfItemEntries.concat(trayItems);
      for (var i = 0; i < all.length; i++) {
        if (all[i].id === id) {
          found = true;
          var active = false;
          for (var h = 0; h < highlights.length; h++) if (highlights[h].entry === all[i]) active = true;
          if (!active) {
            all[i].baseY = all[i].group.position.y;
            beginHighlight(all[i], dur);
          }
        }
      }
      if (!found) pendingHighlight = { id: id, duration: dur };
    }

    // 轻微上抬草帽帽檐，确保俯视角下眼睛与笑脸清晰可见
    function liftHat(root) {
      root.traverse(function (o) {
        if (!o.isMesh || !o.geometry || o.geometry.type !== 'CylinderGeometry') return;
        var p = o.geometry.parameters || {};
        if (p.radiusTop > 0.30 && p.radiusTop < 0.40 && p.height < 0.06 && o.parent) {
          o.parent.rotation.x -= 0.24;
          o.parent.scale.multiplyScalar(0.94);
        }
      });
    }

    // Keep the existing click targets and controller identity during asynchronous swaps.
    var visitorModels = Object.create(null);
    function visitorModel(species) {
      if (!visitorModels[species]) {
        visitorModels[species] = new Promise(function (resolve, reject) {
          new THREE.GLTFLoader().load('assets/models/M03/' + species + '.glb', function (asset) {
            asset.scene.traverse(function (o) {
              if (o.isMesh) o.castShadow = o.receiveShadow = true;
            });
            if(FSI.coatVisitor)FSI.coatVisitor(asset.scene,species);
            resolve(asset.scene);
          }, undefined, reject);
        }).catch(function (error) {
          delete visitorModels[species];
          console.warn('Visitor unavailable', species, error);
          return null;
        });
      }
      return visitorModels[species];
    }

    var bathers = [];
    var poolSpots = [[-0.98, -0.13], [0.03, -0.83], [0.86, 0.23]];
    function setBathGuests(history) {
      var ids = history.slice(-3);
      // Reuse remaining guests and their positions, even on consecutive same-species visits.
      var keep = Math.min(ids.length, bathers.length);
      while (keep && !bathers.slice(-keep).every(function (b, i) { return b.species === ids[i]; })) keep--;
      bathers.splice(0, bathers.length - keep).forEach(function (b) {
        onsen.remove(b.root);
        disposeOwned(b.root);
      });
      ids.slice(keep).forEach(function (species) {
        var slot = poolSpots.findIndex(function (_, i) {
          return !bathers.some(function (b) { return b.slot === i; });
        });
        var point = poolSpots[slot];
        var root = new THREE.Group();
        root.name = 'Bath_' + species;
        root.position.set(point[0], 0.30, point[1]);
        root.rotation.y = 0.35 - point[0] * 0.36;
        onsen.add(root);
        var entry = {species: species, root: root, slot: slot, age: 0};
        bathers.push(entry);
        function place(template) {
          if (root.parent !== onsen) return;
          var animal = template ? template.clone(true) : buildAnimalSafe(species).group;
          var bounds = new THREE.Box3().setFromObject(animal);
          var dim = bounds.getSize(new THREE.Vector3());
          var scale = Math.min(0.96 / dim.x, 1.15 / dim.y, 1.16 / dim.z);
          animal.scale.multiplyScalar(scale);
          animal.position.y -= (bounds.min.y + dim.y * 0.36) * scale;
          root.add(noRaycast(animal));
        }
        if (THREE.GLTFLoader && CONFIG.animals.concat(CONFIG.zhujiGuests).indexOf(species) !== -1) visitorModel(species).then(place);
        else place(null);
      });
    }

    // A shared woven sun hat sits between the ears and stays out of the pool.
    var strawCap;
    function addWovenHat(model,species) {
      if(!FSI.fabric || !['fox','tanuki'].includes(species))return;
      if(!strawCap){
        strawCap=new THREE.Group();
        strawCap.name='T11_WovenHat';
        const weave=new THREE.MeshStandardMaterial({map:FSI.fabric(11),roughness:.89});
        const band=new THREE.MeshStandardMaterial({color:0x286258});
        add(strawCap,new THREE.Mesh(new THREE.CylinderGeometry(.19,.23,.032,28),weave),0,0,0);
        add(strawCap,new THREE.Mesh(new THREE.CylinderGeometry(.109,.144,.123,24),weave),0,.068,0);
        add(strawCap,new THREE.Mesh(new THREE.CylinderGeometry(.141,.15,.033,24),band),0,.035,0);
      }
      const hat=strawCap.clone();
      hat.position.set(0,1.077,.055);hat.rotation.z=species==='fox'?-.11:.11;
      model.add(hat);
    }
    function setGuest(index, species) {
      if (index !== 0 && index !== 1) return null;
      removeGuest(index);
      var slot = guestSlots[index];
      var ctrl = buildAnimalSafe(species);
      var g = ctrl.group;
      g.position.set(0, 0.55, 0);
      var targetH = 1.45;
      var animalH = ctrl.height || 0.95;
      var guestScale = targetH / animalH;
      g.scale.setScalar(guestScale);
      g.rotation.y = slot.seat.rotY || 0;
      liftHat(g);
      setPick(g, { type: 'guest', index: index, species: species });
      slot.stool.add(g);
      slot.controller = ctrl;
      slot.group = g;
      if (THREE.GLTFLoader && /^(tanuki|deer|hedgehog|fox|bunny|treefrog|egret|kingfisher)$/.test(species)) {
        var pose = 'idle', previousPose = ctrl.setPose;
        ctrl.setPose = function (name) {
          pose = name;
          if (previousPose) previousPose.call(ctrl, name);
        };
        visitorModel(species).then(function (template) {
          if (!template || slot.group !== g) return;
          var model = template.clone(true);
          clearGroup(g);
          addWovenHat(model,species);
          g.add(model);
          g.scale.setScalar(1);
          g.rotation.set(0, 0, 0);
          var y = species === 'hedgehog' ? 0.59207 : 0.576;
          g.position.set(0, y, 0);
          setPick(g, { type: 'guest', index: index, species: species });
          previousPose = null;
          ctrl.update = function (dt, t) {
            var phase = t * 2.6 + index;
            model.scale.y = 1 + Math.sin(phase) * 0.012;
            model.rotation.z = pose === 'wave' ? 0.12 * Math.sin(t * 9) : 0;
            model.rotation.x = pose === 'sad' ? 0.14 : pose === 'order' || pose === 'pet' ? 0.05 * Math.sin(t * 6) : 0;
            model.position.y = pose === 'happy' ? Math.abs(Math.sin(t * 8)) * 0.12 : 0;
          };
        });
      }
      if (slot.bubble) slot.bubble.visible = true;
      refreshInteractables();
      return { controller: ctrl, group: g };
    }

    function removeGuest(index) {
      if (index !== 0 && index !== 1) return;
      var slot = guestSlots[index];
      if (!slot || !slot.group) return;
      var group = slot.group;
      for (var h = highlights.length - 1; h >= 0; h--) {
        if (group.getObjectById(highlights[h].entry.group.id)) {
          endHighlight(highlights[h]);
          highlights.splice(h, 1);
        }
      }
      slot.stool.remove(group);
      disposeOwned(group);
      slot.controller = null;
      slot.group = null;
      if (slot.bubble) slot.bubble.visible = false;
      refreshInteractables();
    }

    function getGuest(index) {
      if (index !== 0 && index !== 1) return null;
      return guestSlots[index] ? guestSlots[index].controller : null;
    }

    function seatWorldPosition(index) {
      if (index !== 0 && index !== 1) return new THREE.Vector3();
      var s = seats[index];
      island.updateMatrixWorld(true);
      return island.localToWorld(new THREE.Vector3(s.x, 2.35, s.z));
    }

    var wandererSpots = [
      [-4.5, 3.1, 0.8], [4.66, 3.51, -0.23], [7.79, 2.38, -0.66],
      [-6.3, 1.4, 0.9], [3.4, -2.7, 0.3], [5.4, 3.7, -1.0]
    ];

    function setWanderers(list) {
      for (var i = 0; i < wandererSlots.length; i++) {
        island.remove(wandererSlots[i].group);
        disposeOwned(wandererSlots[i].group);
      }
      wandererSlots = [];
      wandererControllers.length = 0;
      var arr = Array.isArray(list) ? list : [];
      for (var j = 0; j < arr.length && j < wandererSpots.length; j++) {
        var entry = arr[j];
        var species = typeof entry === 'string' ? entry : (entry && entry.species) || 'duck';
        var ctrl = buildAnimalSafe(species);
        var spot = wandererSpots[j];
        ctrl.group.position.set(spot[0], 0.016, spot[1]);
        ctrl.group.rotation.y = spot[2];
        liftHat(ctrl.group);
        ctrl.group.scale.setScalar(species === 'seagull' ? 1.25 : 1.16);
        setPick(ctrl.group, { type: 'wanderer', species: species });
        island.add(ctrl.group);
        wandererSlots.push({ group: ctrl.group, controller: ctrl, baseY: 0.016 });
        wandererControllers.push(ctrl);
      }
      refreshInteractables();
    }

    // ---------- 光照时段插值 ----------
    var current = {
      skyTop: new THREE.Color(0x4FB8E8),
      skyBottom: new THREE.Color(0xC8EEF8),
      fogColor: new THREE.Color(0xCDECF5),
      fogNear: 34, fogFar: 78,
      hemiSky: new THREE.Color(0xDFF4FF),
      hemiGround: new THREE.Color(0xC6C49A),
      hemiIntensity: 0.92,
      sunColor: new THREE.Color(0xFFE9C2),
      sunIntensity: 1.42,
      sunPosition: new THREE.Vector3(11, 14, 9),
      ambientIntensity: 0.36,
      seaColor: new THREE.Color(0x35BDCB),
      lanternIntensity: 0,
      fireflies: 0,
      exposure: 1.06
    };
    var transition = null;

    function cloneState(s) {
      return {
        skyTop: s.skyTop.clone(), skyBottom: s.skyBottom.clone(),
        fogColor: s.fogColor.clone(), fogNear: s.fogNear, fogFar: s.fogFar,
        hemiSky: s.hemiSky.clone(), hemiGround: s.hemiGround.clone(),
        hemiIntensity: s.hemiIntensity,
        sunColor: s.sunColor.clone(), sunIntensity: s.sunIntensity,
        sunPosition: s.sunPosition.clone(),
        ambientIntensity: s.ambientIntensity,
        seaColor: s.seaColor.clone(),
        lanternIntensity: s.lanternIntensity,
        fireflies: s.fireflies,
        exposure: s.exposure
      };
    }

    function presetToState(p) {
      return {
        skyTop: new THREE.Color(p.skyTop), skyBottom: new THREE.Color(p.skyBottom),
        fogColor: new THREE.Color(p.fogColor), fogNear: p.fogNear, fogFar: p.fogFar,
        hemiSky: new THREE.Color(p.hemiSky), hemiGround: new THREE.Color(p.hemiGround),
        hemiIntensity: p.hemiIntensity,
        sunColor: new THREE.Color(p.sunColor), sunIntensity: p.sunIntensity,
        sunPosition: new THREE.Vector3().fromArray(p.sunPosition),
        ambientIntensity: p.ambientIntensity,
        seaColor: new THREE.Color(p.seaColor),
        lanternIntensity: p.lanternIntensity,
        fireflies: p.fireflies ? 1 : 0,
        exposure: p.exposure
      };
    }

    function lerpState(a, b, t) {
      var out = {};
      var colors = ['skyTop', 'skyBottom', 'fogColor', 'hemiSky', 'hemiGround', 'sunColor', 'seaColor'];
      for (var i = 0; i < colors.length; i++) out[colors[i]] = a[colors[i]].clone().lerp(b[colors[i]], t);
      var nums = ['fogNear', 'fogFar', 'hemiIntensity', 'sunIntensity', 'ambientIntensity',
        'lanternIntensity', 'fireflies', 'exposure'];
      for (var j = 0; j < nums.length; j++) out[nums[j]] = a[nums[j]] + (b[nums[j]] - a[nums[j]]) * t;
      out.sunPosition = a.sunPosition.clone().lerp(b.sunPosition, t);
      return out;
    }

    function applyState(s) {
      current = cloneState(s);
      var duskMix = Math.max(0, Math.min(1, (current.lanternIntensity - 0.3) / 1.4));
      var nightMix = Math.max(0, Math.min(1, (current.lanternIntensity - 1.9) / 0.45));
      redrawSky(current.skyTop, current.skyBottom);
      scene.fog.color.copy(current.fogColor);
      scene.fog.near = current.fogNear;
      scene.fog.far = current.fogFar;
      hemi.color.copy(current.hemiSky);
      hemi.groundColor.copy(current.hemiGround);
      hemi.intensity = current.hemiIntensity;
      sun.color.copy(current.sunColor);
      sun.intensity = current.sunIntensity;
      sun.position.copy(current.sunPosition);
      ambient.intensity = current.ambientIntensity;
      seaBaseMat.color.copy(current.seaColor);
      renderer.toneMappingExposure = current.exposure;
      for (var i = 0; i < lanternLights.length; i++) {
        lanternLights[i].light.intensity = current.lanternIntensity * lanternLights[i].weight;
      }
      for (var j = 0; j < lanternMeshes.length; j++) {
        lanternMeshes[j].emissiveIntensity = current.lanternIntensity * 1.15;
      }
      for (var lh = 0; lh < lanternHalos.length; lh++) {
        lanternHalos[lh].material.opacity = duskMix * 0.48;
      }
      if (fireflyGroup) fireflyGroup.visible = current.fireflies > 0.01;
      // 落日 / 月盘：黄昏高亮珊瑚金，夜晚淡蓝小月
      sunDisc.material.opacity = duskMix * 0.96;
      sunDisc.material.color.setHex(0xFF9E3D).lerp(new THREE.Color(0xDCE6FF), nightMix);
      sunDisc.scale.setScalar(1 - nightMix * 0.42);
      sunGlow.material.opacity = duskMix * 0.45 * (1 - nightMix * 0.85);
      sunPathBase = duskMix * 0.95 * (1 - nightMix * 0.78);
      sunPathMat.opacity = sunPathBase;
      steamMat.opacity = 0.22 + duskMix * 0.07;
      steamMat.color.setHex(0xFFFFFF).lerp(new THREE.Color(0xFFE0B8), duskMix * 0.5);
      sparkleMat.opacity = 0.19 + current.sunIntensity * 0.12 + duskMix * 0.16;
      seaRippleMat.opacity = 0.22 + current.sunIntensity * 0.10;
      fireflyMat.opacity = current.fireflies * 0.68;
      cloudMat.color.copy(current.skyBottom).lerp(new THREE.Color(0xFFFFFF), 0.50);
    }

    function setTimeOfDay(key) {
      var p = LIGHTING[key];
      if (!p) return;
      transition = {
        from: cloneState(current),
        to: presetToState(p),
        elapsed: 0,
        duration: 1.2
      };
    }

    // ---------- 萤火虫与花瓣（单次绘制） ----------
    var fireflyGroup = new THREE.Group();
    scene.add(fireflyGroup);
    var fireflies = [];
    var fireflyCount = 22;
    var fireflyPositions = new Float32Array(fireflyCount * 3);
    for (var ffi = 0; ffi < fireflyCount; ffi++) {
      var fa = rng() * Math.PI * 2, fr = 1.8 + rng() * 6.2;
      fireflies.push({ base: new THREE.Vector3(Math.cos(fa) * fr, 0.45 + rng() * 1.7, Math.sin(fa) * fr + 0.5), phase: rng() * 6.28 });
    }
    var fireflyGeo = new THREE.BufferGeometry();
    fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3));
    var fireflyMat = new THREE.PointsMaterial({
      map: glowTex, color: 0xFFE884, size: 0.28, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    var fireflyPoints = new THREE.Points(fireflyGeo, fireflyMat);
    fireflyPoints.userData.noRaycast = true;
    fireflyGroup.add(fireflyPoints);
    fireflyGroup.visible = false;

    var petalGroup = new THREE.Group();
    scene.add(petalGroup);
    var petals = [];
    var petalColors = [0xFFD5DF, 0xFFF3E6, 0xFFE9A8];
    for (var pi = 0; pi < 16; pi++) {
      petals.push({ x: (rng() - 0.5) * 14, y: 1.0 + rng() * 3.0, z: (rng() - 0.5) * 12,
        phase: rng() * 6.28, speed: 0.22 + rng() * 0.25, color: petalColors[pi % petalColors.length] });
    }
    var petalMesh = instanced(petalGroup, new THREE.CircleGeometry(0.065, 6),
      new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
      petals.map(function (p) { return [p.x, p.y, p.z, 1, 1, 1, 0, 0, 0, p.color]; }));

    applyState(presetToState(LIGHTING.afternoon || {
      skyTop: 0x35A9E2, skyBottom: 0xB9E8F6, fogColor: 0xB4E2F0, fogNear: 46, fogFar: 105,
      hemiSky: 0xD8EEFF, hemiGround: 0xA3AE80, hemiIntensity: 0.74,
      sunColor: 0xFFE2AE, sunIntensity: 1.52, sunPosition: [10, 14, 10],
      ambientIntensity: 0.16, seaColor: 0x22BAC9, lanternIntensity: 0.0,
      fireflies: false, exposure: 1.28
    }));

    // ---------- 射线拾取 ----------
    var raycaster = new THREE.Raycaster();
    var ndc = new THREE.Vector2();

    function visibleChain(obj) {
      var o = obj;
      while (o) {
        if (!o.visible) return false;
        o = o.parent;
      }
      return true;
    }

    function findPick(obj) {
      var o = obj;
      while (o) {
        if (o.userData && o.userData.noRaycast) return null;
        if (o.userData && o.userData.pick) return o.userData.pick;
        o = o.parent;
      }
      return null;
    }

    function raycast(clientX, clientY) {
      var rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      // 只检测可交互对象，避免递归遍历全场景装饰
      var hits = raycaster.intersectObjects(interactables, true);
      for (var i = 0; i < hits.length; i++) {
        var obj = hits[i].object;
        if (!visibleChain(obj)) continue;
        var pick = findPick(obj);
        if (pick) return Object.assign({}, pick);
      }
      if(seasons&&seasons.identify){
        if(!island.userData.stop && raycaster.intersectObject(onsenWater).length)
          return {type:'landmark',zh:'武义温泉·金华',en:'Wuyi Hot Springs'};
        return seasons.identify(raycaster);
      }
      return null;
    }

    // ---------- 每帧更新 ----------
    function update(dt, time) {
      var step = Math.min(Math.max(dt || 0, 0), 0.05);
      elapsed += step;
      var t = typeof time === 'number' && isFinite(time) ? time : elapsed;

      if (transition) {
        transition.elapsed += step;
        var p = Math.min(1, transition.elapsed / transition.duration);
        var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        applyState(lerpState(transition.from, transition.to, e));
        if (p >= 1) transition = null;
      }

      // 海面与浪花
      rippleTex.offset.x = (t * 0.014) % 1;
      rippleTex.offset.y = (t * 0.009) % 1;
      onsenRipple.material.map.offset.x = (-t * 0.02) % 1;
      foamRing.scale.setScalar(1 + Math.sin(t * 1.1) * 0.008);
      foamMat.opacity = 0.84 + Math.sin(t * 1.4) * 0.08;
      sunPathMat.opacity = sunPathBase * (0.92 + 0.08 * Math.sin(t * 1.6));

      // 云、帆船、海鸥
      for (var cl = 0; cl < clouds.length; cl++) {
        clouds[cl].group.position.x = clouds[cl].baseX + Math.sin(t * 0.06 + clouds[cl].phase) * 1.2;
      }
      boat.position.y = -0.48 + Math.sin(t * 1.3) * 0.06;
      boat.rotation.z = Math.sin(t * 0.9) * 0.035;
      for (var fg2 = 0; fg2 < flyingGulls.length; fg2++) {
        var gull = flyingGulls[fg2];
        gull.group.position.x = gull.cx + Math.sin(t * 0.22 + gull.phase) * 1.6;
        gull.group.position.z = gull.cz + Math.cos(t * 0.18 + gull.phase) * 1.0;
        gull.group.position.y = gull.baseY + Math.sin(t * 0.35 + gull.phase) * 0.35;
        var flap = Math.sin(t * 4.2 + gull.phase) * 0.35;
        gull.left.rotation.z = flap;
        gull.right.rotation.z = -flap;
      }

      bathers.forEach(function (b) {
        b.age += step;
        b.root.position.y = 0.30 + 0.018 * Math.sin(t * 2 + b.slot * 2) - 0.32 * Math.exp(-6 * b.age);
        b.root.rotation.z = 0.026 * Math.sin(t * 1.2 + b.slot);
      });
      pour(stopMotion?0:t);
      springWaves.forEach(function(w,i){
        var a = ((stopMotion?0:t) * .56 + i / 3) % 1;
        w.scale.setScalar(.085 + .38 * a);
        w.material.opacity = .55 * (1-a);
      });
      // 温泉薄汽（轻薄可见）
      for (var ps = 0; ps < steamPuffs.length; ps++) {
        var puff = steamPuffs[ps];
        var cyc = (t * puff.speed + puff.phase) % 1;
        steamPositions[ps * 3] = puff.ox + Math.sin(t * 0.7 + puff.phase * 6.28) * 0.18;
        steamPositions[ps * 3 + 1] = 0.42 + cyc * 1.9;
        steamPositions[ps * 3 + 2] = puff.oz + Math.cos(t * 0.6 + puff.phase * 6.28) * 0.15;
      }
      steamGeo.attributes.position.needsUpdate = true;

      // 风铃、暖帘、树
      chimePivot.rotation.z = Math.sin(t * 1.7) * 0.11;
      chimePivot.rotation.x = Math.cos(t * 1.3) * 0.05;
      for (var np2 = 0; np2 < norenPanels.length; np2++) {
        norenPanels[np2].pivot.rotation.x = Math.sin(t * 1.5 + norenPanels[np2].phase) * 0.06;
      }
      for (var sw = 0; sw < swayGroups.length; sw++) {
        swayGroups[sw].group.rotation.z = Math.sin(t * 0.8 + swayGroups[sw].phase) * swayGroups[sw].amp;
      }

      // 萤火虫（细小柔和）与花瓣
      if (fireflyGroup.visible) {
        for (var ff = 0; ff < fireflies.length; ff++) {
          var fl = fireflies[ff];
          fireflyPositions[ff * 3] = fl.base.x + Math.sin(t * 0.6 + fl.phase) * 0.35;
          fireflyPositions[ff * 3 + 1] = fl.base.y + Math.sin(t * 1.1 + fl.phase * 1.7) * 0.22;
          fireflyPositions[ff * 3 + 2] = fl.base.z + Math.cos(t * 0.5 + fl.phase) * 0.3;
        }
        fireflyGeo.attributes.position.needsUpdate = true;
      }
      for (var pt = 0; pt < petals.length; pt++) {
        var pe2 = petals[pt];
        pe2.y -= step * pe2.speed;
        pe2.x += Math.sin(t * 0.9 + pe2.phase) * step * 0.25;
        pe2.z += Math.cos(t * 0.7 + pe2.phase) * step * 0.18;
        if (pe2.y < 0.15) pe2.y = 3.6 + (pt % 4) * 0.3;
        _instDummy.position.set(pe2.x, pe2.y, pe2.z);
        _instDummy.rotation.set(t * 1.2 + pe2.phase, t * 0.8, t * 0.6);
        _instDummy.scale.set(1, 1, 1);
        _instDummy.updateMatrix();
        petalMesh.setMatrixAt(pt, _instDummy.matrix);
      }
      petalMesh.instanceMatrix.needsUpdate = true;

      // 客人动画与头顶云朵→贝壳缓慢过渡
      var seatRatios = null;
      try {
        if (FSI && FSI.game && typeof FSI.game.getState === 'function') {
          var gs = FSI.game.getState();
          if (gs && Array.isArray(gs.seats)) seatRatios = gs.seats;
        }
      } catch (e3) {}
      for (var g = 0; g < guestSlots.length; g++) {
        var slot = guestSlots[g];
        var ctrl = slot.controller;
        if (ctrl && typeof ctrl.update === 'function') {
          try { ctrl.update(step, t); } catch (e) {}
        } else if (slot.group) {
          slot.group.position.y = 0.55 + Math.sin(t * 2.0 + g) * 0.015;
        }
        var wantRatio = 1;
        if (seatRatios && seatRatios[g] && typeof seatRatios[g].patienceRatio === 'number') {
          wantRatio = Math.max(0, Math.min(1, seatRatios[g].patienceRatio));
        }
        slot.patience += (wantRatio - slot.patience) * Math.min(1, step * 1.6);
        if (slot.bubble) {
          slot.bubble.position.y = 2.36 + Math.sin(t * 1.8 + g * 2) * 0.035;
          // 云朵（耐心充足）→ 贝壳（耐心偏低）平滑淡入淡出，无数字与沙漏
          var shellMix = Math.max(0, Math.min(1, (0.72 - slot.patience) / 0.52));
          slot.bubble.userData.cloudMat.opacity = (1 - shellMix) * 0.95;
          slot.bubble.userData.shellMat.opacity = shellMix * 0.95;
        }
      }

      // 漫步动物
      for (var w = 0; w < wandererSlots.length; w++) {
        var ws = wandererSlots[w];
        if (ws.controller && typeof ws.controller.update === 'function') {
          try { ws.controller.update(step, t); } catch (e2) {}
        }
        ws.group.position.y = ws.baseY;
      }

      // 高亮弹跳
      for (var h = highlights.length - 1; h >= 0; h--) {
        var hl = highlights[h];
        hl.t += step;
        var frac = Math.min(1, hl.t / hl.duration);
        var pulse = Math.sin(frac * Math.PI);
        var bounce = Math.abs(Math.sin(frac * Math.PI * 3)) * pulse;
        hl.entry.group.scale.setScalar(hl.entry.baseScale * (1 + (hl.entry.onTray ? .035 : .22) * bounce));
        hl.entry.group.position.y = hl.entry.baseY + bounce * 0.12;
        if (hl.t >= hl.duration) {
          endHighlight(hl);
          highlights.splice(h, 1);
        }
      }

      if (seasons) seasons.update(t,current.sunIntensity,sunPathBase);
      if (animateGarden) animateGarden(t,bathers,sunPathBase,current.sunIntensity);
      if (lens) lens.render(step); else renderer.render(scene, camera);
    }

    // 装饰性小物件与半透明粒子不参与阴影，显著降低绘制开销
    scene.traverse(function (o) {
      if (!o.isMesh) return;
      if (!o.geometry.boundingSphere && o.geometry.computeBoundingSphere) o.geometry.computeBoundingSphere();
      var tiny = o.geometry.boundingSphere && o.geometry.boundingSphere.radius < 0.16;
      if (o.userData.noRaycast || tiny) {
        o.castShadow = false;
        o.receiveShadow = false;
      }
      if (o.material && o.material.transparent) o.castShadow = false;
    });

    // Interaction flags must not disable shadows on the visible P0 architecture/furniture.
    Object.keys(zhejiangMaterialTargets).forEach(function (id) {
      zhejiangMaterialTargets[id].forEach(function (o) {
        if (o.isMesh && o.material && !o.material.transparent) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
    });
    // M01 is authored Y-up, with the entrance toward +Z and the origin at ground level.
    const mineral=new THREE.TextureLoader().load('assets/textures/T16_mountain_stream_stone_v1.png');
    mineral.wrapS=mineral.wrapT=THREE.RepeatWrapping;mineral.repeat.set(2.3,2.3);
    const flecks=canvasTexture(makeCanvas(256,256,(ctx)=>{
      let seed=171;
      const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      ctx.fillStyle='#ededeb';ctx.fillRect(0,0,256,256);
      for(let n=0;n<10800;n++){
        ctx.fillStyle=n%3?'#312b222d':'#ffffffaa';
        ctx.fillRect(rnd()*256,rnd()*256,.4+rnd()*2,.5+rnd()*1.3);
      }
      for(let k=0;k<18;k++){
        let x=rnd()*256,y=rnd()*256;
        ctx.beginPath();ctx.moveTo(x,y);
        for(let j=0;j<14;j++)ctx.lineTo(x+=rnd()*3,y+=rnd()*4-1.3);
        ctx.strokeStyle='#5c483232';ctx.lineWidth=.7;ctx.stroke();
      }
    }),1.54,1.54);
    basalt.map=flecks;basalt.bumpMap=mineral;basalt.bumpScale=.043;
    // Keep the procedural building visible until the entire GLB has decoded.
    if (THREE.GLTFLoader) {
      new THREE.GLTFLoader().load('assets/models/M01_Wuyi_V1.0.glb', function (asset) {
        var house = asset.scene;
        var silk = null, count = 0;
        house.traverse(function (part) {
          if (!part.isMesh) return;
          count++;
          part.userData.noRaycast = true;
          part.castShadow = part.receiveShadow = true;
          if(part.material.name==='T16 Streamstone' && part.geometry.attributes.uv){
            const stone=part.material;stone.bumpMap=flecks;stone.bumpScale=.018;stone.roughness=.91;stone.needsUpdate=true;
          }
          if (part.material.name === 'Silk') {
            silk = part.material;
            part.castShadow = false;
          }
        });
        if (!count || !silk) return;
        house.name = 'M01_Wuyi';
        house.position.y = 0.07;
        inn.children.forEach(function (child) { child.visible = false; });
        inn.add(house);
        chimePivot.visible = true;
        chimePivot.position.set(-1.58, 2.81, 2.12);
        for (var li = 0; li < 2; li++) {
          var side = li ? 1 : -1;
          var lamp = lanternLights[li].light;
          lamp.position.set(side * 2.145, 2.34, 2.30);
          lamp.visible = true;
          var glow = lanternHalos[li];
          inn.add(glow);
          glow.position.copy(lamp.position);
        }
        silk.emissiveIntensity = current.lanternIntensity * 1.15;
        lanternMeshes.push(silk);
        inn.userData.model = house.name;
        if(seasons)seasons.apply();
      }, undefined, function (error) {
        console.warn('M01 加载失败，继续使用原旅馆', error);
      });
    }

    aoMesh = instanced(island, new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: 0.68, depthWrite: false }), aoSpecs);
    aoMesh.castShadow = false;
    aoMesh.receiveShadow = false;
    aoMesh.renderOrder = 1;

    var lens = FSI.lens ? FSI.lens(renderer,scene,camera,island,camTarget) : null;
    var seasons = FSI.seasons && FSI.seasons(island);
    var springWaves = [];
    var animateGarden = FSI.gardenDetails && FSI.gardenDetails({
      island, onsen, waterMat, steamMat, clouds, seaBaseMat, seaRippleMat, foamMat, sunPathMat, scene
    });
    if (FSI.fabric) {
      norenMat.map = shelfNorenMat.map = FSI.fabric(5);
      // A small woven folding screen on the courtyard side of the pool.
      for (let j=0;j<3;j++) {
        const panel=new THREE.Mesh(new THREE.PlaneGeometry(.72,.85),
          new THREE.MeshStandardMaterial({map:FSI.fabric(5),side:THREE.DoubleSide}));
        add(island,noRaycast(panel),4.4+j*.74,1.03,-4.52);
      }
      add(island,noRaycast(box(2.62,.06,.06,C.darkWood)),5.14,1.49,-4.52);
      for(let side of [-1,1]) add(island,noRaycast(cyl(.044,.05,1.6,8,C.darkWood)),5.14+side*1.18,.8,-4.52);
    }
    function gardenReady(asset) {
      var garden = asset.scene;
      var parts = ['Court_Flagstones','Spring_Rim','Spring_Bed','Garden_Branches','Garden_Leaves']
        .map(function (name) { return garden.getObjectByName(name); });
      if (!parts.every(function (part) { return part && part.isMesh; })) return;
      parts.forEach(function (part) { part.castShadow = part.receiveShadow = true; });
      parts[4].material.side = THREE.DoubleSide;
      parts.slice(0,3).forEach(function(part,i){
        const m=part.material;
        m.map=flecks;m.bumpMap=mineral;m.bumpScale=i===1?.072:.045;m.roughness=i===1?.48:.88;
        if(i===1){
          const p=part.geometry.attributes.position,c=part.geometry.attributes.color;
          for(let j=0;j<p.count;j++){
            const h=p.getY(j)+.02*Math.sin(13*p.getX(j)+5*p.getZ(j));
            const damp=THREE.MathUtils.smoothstep(h,.31,.43);
            for(let k=0;k<3;k++)c.array[j*c.itemSize+k]*=.48+.52*damp+.062*k*(1-damp);
          }
          c.needsUpdate=true;
          m.onBeforeCompile=shader=>{
            shader.vertexShader='varying float wetEdge;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwetEdge=smoothstep(.31,.43,position.y);');
            shader.fragmentShader='varying float wetEdge;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.22,.83,wetEdge);');
          };
        }
        m.needsUpdate=true;
      });
      island.add(noRaycast(garden));
      if(seasons) seasons.apply();
      [stepMesh,stepMoss,onsenRockMesh,rimMoss].concat(oldProps).forEach(function(o){o.visible=false;});
      swayGroups.forEach(function (tree) { tree.group.visible = false; });
      waterMat.color.setHex(0x45b6ac);waterMat.opacity = 0.55;
      onsenWater.scale.setScalar(1.052);
      onsenRipple.material.opacity = 0.19;
      for (var k=0;k<3;k++) {
        var wave = new THREE.Mesh(new THREE.RingGeometry(0.93,1,48),
          new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xe5fff9}));
        add(onsen,noRaycast(wave),-.398,.327,-1.164,-Math.PI/2,0,0);
        springWaves.push(wave);
      }
      var tools = buildItemSafe('bathbucket');
      tools.scale.setScalar(1.32);
      add(onsen,noRaycast(tools),1.89,.025,1.92);
      var cloth = buildItemSafe('towel');
      add(onsen,noRaycast(cloth),1.36,.033,2.3);
    }
    if (THREE.GLTFLoader) new THREE.GLTFLoader().load('assets/models/Wuyi_Garden_V1.glb',
      gardenReady, undefined, function(e){console.warn('Original garden retained',e);});

    // M04-A is authored in court coordinates. Preserve the original surface until ready.
    function mountWuyiBase(asset) {
      var base = asset.scene;
      var earth = base.getObjectByName('M04A_Earth');
      var rock = base.getObjectByName('M04A_Bedrock');
      var rim = base.getObjectByName('M04A_Walnut');
      if (![earth, rock, rim].every(function (o) {
        return o && o.isMesh && o.geometry.attributes.color;
      })) return;

      base.name = 'M04A_Wuyi';
      // Fine mineral grain across the cliff and exposed chips.
      new THREE.TextureLoader().load('assets/textures/T16_mountain_stream_stone_v1.png', function (tex) {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        [rock, base.getObjectByName('M04A_Gravel')].forEach(function (part) {
          if (!part || !part.geometry.attributes.uv) return;
          part.material.bumpMap = tex;
          part.material.bumpScale = 0.065;
          part.material.needsUpdate = true;
        });
      });
      base.traverse(function (part) {
        if (part.isMesh) part.castShadow = part.receiveShadow = true;
      });

      // A fine, non-directional grain keeps the clay readable at counter distance.
      var grain = makeCanvas(256, 256, function (ctx) {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, 256, 256);
        var seed = 143;
        for (var k = 0; k < 16384; k++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          ctx.fillStyle = k % 2 ? '#727272' : '#939393';
          ctx.fillRect(seed >>> 24, (seed >>> 16) & 255, 2, 2);
        }
      });
      var uv = [], pos = earth.geometry.attributes.position;
      for (var j = 0; j < pos.count; j++) uv.push(pos.getX(j) / 3, pos.getZ(j) / 3);
      earth.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      var relief = new THREE.CanvasTexture(grain);
      relief.wrapS = relief.wrapT = THREE.RepeatWrapping;
      earth.material.bumpMap = relief;
      earth.material.bumpScale = 0.025;
      earth.material.needsUpdate = true;

      var table = new THREE.Mesh(new THREE.PlaneGeometry(240, 240),
        new THREE.MeshStandardMaterial({color: 0x839993, roughness: 1}));
      table.rotation.x = -Math.PI / 2;
      table.position.y = -1.925;
      table.receiveShadow = true;
      // Follow the rounded wooden footprint even when shadow maps are disabled.
      var contact = makeCanvas(512, 512, function (ctx) {
        ctx.fillStyle = 'rgba(34,23,16,0.055)';
        for (var ring = 1; ring <= 18; ring++) {
          ctx.beginPath();
          var scale = 256 * (1.024 + 0.155 * Math.pow(ring / 18, 2)) / 1.2;
          for (var i = 0; i < 160; i++) {
            var a = i * Math.PI / 80, x = Math.cos(a), y = Math.sin(a);
            var r = scale / Math.pow(Math.pow(Math.abs(x), 3.6) + Math.pow(Math.abs(y), 3.6), 1 / 3.6);
            ctx.lineTo(256 + x * r, 256 + y * r);
          }
          ctx.closePath();
          ctx.fill();
        }
      });
      var shadow = new THREE.Mesh(new THREE.PlaneGeometry(9.35 * 2.4, 8.52 * 2.4),
        new THREE.MeshBasicMaterial({map: canvasTexture(contact), transparent: true, depthWrite: false}));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = -1.919;
      base.add(table, shadow);
      island.add(noRaycast(base));
      if(seasons) seasons.apply();
      originalGround.concat([seaBase, seaRipple, foamRing, sunPath, sparkleMesh, boat, pier])
        .forEach(function (o) { o.visible = false; });
    }
    if (THREE.GLTFLoader) {
      new THREE.GLTFLoader().load('assets/models/M04-A_Wuyi_V1.1.glb', mountWuyiBase,
        undefined, function (e) { console.warn('Using original ground', e); });
    }

    if (THREE.GLTFLoader) {
      var oldSeats = stools.map(function (stool, i) {
        return stool.children.filter(function (child) { return child !== guestSlots[i].bubble; });
      });
      new THREE.GLTFLoader().load('assets/models/M02_Wuyi.glb', function (asset) {
        var furniture = asset.scene, seatParts = [[], []];
        furniture.traverse(function (o) {
          if (!o.isMesh) return;
          o.castShadow = o.receiveShadow = true;
          if (/^StoolLeft/.test(o.name)) seatParts[0].push(o);
          if (/^StoolRight/.test(o.name)) seatParts[1].push(o);
        });
        if (!seatParts[0].length || !seatParts[1].length) return;
        if (FSI.fabric) {
          furniture.traverse(function(o){if(o.isMesh && o.material.name==='Lacquer') o.visible=false;});
          shelfStandX.forEach(function(x,i){
            const icon=new THREE.PlaneGeometry(.43,.35);
            const uv=icon.attributes.uv;
            for(let j=0;j<uv.count;j++)uv.setX(j,(uv.getX(j)+i)/4);
            const sign=new THREE.Mesh(icon,new THREE.MeshStandardMaterial({map:FSI.fabric(10),transparent:true,depthWrite:false}));
            add(island,noRaycast(sign),x,2.516,-.018);
          });
        }
        island.add(furniture);
        island.updateWorldMatrix(true, true);
        seatParts.forEach(function (parts, i) {
          oldSeats[i].forEach(function (part) { part.visible = false; });
          parts.forEach(function (part) {
            stools[i].attach(part);
            setPick(part, {type: 'seat', index: i});
          });
        });
        counter.children.forEach(function (child) { child.visible = child === basket; });
        cabinet.visible = false;
        // Preserve item groups. Only the four category targets move onto the new shelf.
        var proxy = new THREE.MeshBasicMaterial({visible: false});
        categories.forEach(function (cat, i) {
          var frame = new THREE.Group();
          add(island, frame, shelfStandX[i], 0, shelfStandZ);
          add(frame, new THREE.Mesh(new THREE.BoxGeometry(1.29, 1.05, 0.06), proxy), 0, 1.68, -0.32);
          add(frame, new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.52, 0.1), proxy), 0, 2.53, 0.3);
          shelfFrames[cat.id] = setPick(frame, {type: 'shelf', category: cat.id});
        });
        refreshInteractables();
      }, undefined, function (e) { console.warn('Using original furniture', e); });
    }
    refreshInteractables();
    renderer.render(scene, camera);
    global.FSI._world = {
      scene: scene, camera: camera, renderer: renderer, interactables: interactables,
      update: update, setTimeOfDay: setTimeOfDay, raycast: raycast,
      setGuest: setGuest, removeGuest: removeGuest, setShelfItems: setShelfItems,
      setTrayItems: setTrayItems, setWanderers: setWanderers, highlightItem: highlightItem
    };

    return {
      scene: scene,
      lens: lens,
      visit: seasons && seasons.visit,
      hideLegacyGulls: function () { flyingGulls.forEach(function (v) { v.group.visible = false; }); },
      camera: camera,
      renderer: renderer,
      setTimeOfDay: setTimeOfDay,
      update: update,
      setShelfItems: setShelfItems,
      highlightItem: highlightItem,
      setTrayItems: setTrayItems,
      setBathGuests: setBathGuests,
      setGuest: setGuest,
      removeGuest: removeGuest,
      getGuest: getGuest,
      setWanderers: setWanderers,
      getWanderer: function (index) { return wandererControllers[index] || null; },
      wanderers: wandererControllers,
      seatWorldPosition: seatWorldPosition,
      raycast: raycast,
      resize: resize,
      // 兼容 config.js 末行契约的附加字段
      interactables: interactables,
      seatTransform: function (index) {
        var s = seats[index] || seats[0];
        island.updateMatrixWorld(true);
        return {
          position: island.localToWorld(new THREE.Vector3(s.x, 0.56, s.z)),
          rotation: new THREE.Euler(0, (s.rotY || 0) + island.rotation.y, 0)
        };
      },
      shelfTransform: function (category) {
        var sx = shelfStandX[0] || 0;
        for (var i = 0; i < categories.length; i++) {
          if (categories[i].id === category) {
            sx = shelfStandX[i] !== undefined ? shelfStandX[i] : categories[i].x;
            break;
          }
        }
        island.updateMatrixWorld(true);
        return {
          position: island.localToWorld(new THREE.Vector3(sx, standDeckY + 0.02, shelfStandZ)),
          rotation: new THREE.Euler(0, island.rotation.y, 0)
        };
      },
      trayAnchor: function () {
        island.updateMatrixWorld(true);
        return {
          position: island.localToWorld(new THREE.Vector3(trayCfg.x, trayCfg.y + 0.06, trayCfg.z)),
          rotation: new THREE.Euler(0, island.rotation.y, 0)
        };
      }
    };
  }

  FSI.World = { create: create };
})(window);
