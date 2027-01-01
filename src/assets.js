/* 《森林温泉旅馆 · 夏日海岛篇》道具与动物资产模块 (Three.js r128) */
(function (global) {
  'use strict';

  var THREE = global.THREE;
  var FSI = global.FSI = global.FSI || {};
  var P = (FSI.CONFIG && FSI.CONFIG.palette) || {};

  // ---------------------------------------------------------------------------
  // 基础工具：哑光黏土材质 / 几何 / 组合
  // ---------------------------------------------------------------------------
  var matCache = {};
  function mat(color, roughness, opts) {
    if (color && color.isMaterial) return color;
    var r = roughness === undefined ? 0.86 : roughness;
    var key = color + '|' + r + '|' + (opts ? JSON.stringify(opts) : '');
    if (!matCache[key]) {
      var p = { color: color, roughness: r, metalness: 0 };
      if (opts) for (var k in opts) if (Object.prototype.hasOwnProperty.call(opts, k)) p[k] = opts[k];
      matCache[key] = new THREE.MeshStandardMaterial(p);
    }
    return matCache[key];
  }
  function clay(color) { return mat(color, 0.86); }
  function glass(color) { return mat(color, 0.78, { transparent: true, opacity: 0.55 }); }
  function foam(color) { return mat(color, 0.88, { transparent: true, opacity: 0.68 }); }

  function add(parent, geo, material, x, y, z, rx, ry, rz) {
    var m = new THREE.Mesh(geo, mat(material));
    m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function group(parent, x, y, z) {
    var g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(g);
    return g;
  }
  function ellipGeo(rx, ry, rz, ws, hs) {
    var g = new THREE.SphereGeometry(1, ws || 14, hs || 10);
    g.scale(rx, ry, rz);
    return g;
  }
  function ellip(parent, color, rx, ry, rz, x, y, z, rxr, ryr, rzr) {
    return add(parent, ellipGeo(rx, ry, rz), color, x, y, z, rxr, ryr, rzr);
  }
  function cylGeo(rt, rb, h, seg, open) {
    return new THREE.CylinderGeometry(rt, rb, h, seg || 16, 1, !!open);
  }
  function torusGeo(R, r, rs, ts, arc) {
    return new THREE.TorusGeometry(R, r, rs || 7, ts || 20, arc === undefined ? Math.PI * 2 : arc);
  }
  function coneGeo(r, h, seg) {
    return new THREE.ConeGeometry(r, h, seg || 10);
  }
  function latheGeo(pts, seg) {
    var v = [];
    for (var i = 0; i < pts.length; i++) v.push(new THREE.Vector2(pts[i][0], pts[i][1]));
    return new THREE.LatheGeometry(v, seg || 20);
  }
  function roundedRectShape(w, h, r) {
    r = Math.max(0.001, Math.min(r, w * 0.45, h * 0.45));
    var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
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
  function roundedBoxGeo(w, h, d, r) {
    r = Math.min(r === undefined ? 0.02 : r, w * 0.42, h * 0.42, d * 0.42);
    var shape = roundedRectShape(Math.max(0.002, w - 2 * r), Math.max(0.002, d - 2 * r), r * 0.55);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.002, h - 2 * r), bevelEnabled: true,
      bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 4
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, r - h / 2, 0);
    return geo;
  }
  function roundedPolyShape(points, r) {
    var s = new THREE.Shape(), n = points.length;
    for (var i = 0; i < n; i++) {
      var prev = points[(i - 1 + n) % n], cur = points[i], next = points[(i + 1) % n];
      var v1 = [prev[0] - cur[0], prev[1] - cur[1]], v2 = [next[0] - cur[0], next[1] - cur[1]];
      var l1 = Math.sqrt(v1[0] * v1[0] + v1[1] * v1[1]) || 1;
      var l2 = Math.sqrt(v2[0] * v2[0] + v2[1] * v2[1]) || 1;
      var t = Math.min(r / l1, r / l2, 0.4);
      var p1 = [cur[0] + v1[0] * t, cur[1] + v1[1] * t];
      var p2 = [cur[0] + v2[0] * t, cur[1] + v2[1] * t];
      if (i === 0) s.moveTo(p1[0], p1[1]); else s.lineTo(p1[0], p1[1]);
      s.quadraticCurveTo(cur[0], cur[1], p2[0], p2[1]);
    }
    s.closePath();
    return s;
  }
  // 水平三角厚片（底面 y=0）
  function triSlabGeo(w, d, h, r) {
    var shape = roundedPolyShape([[-w / 2, -d / 2], [w / 2, -d / 2], [0, d / 2]], r || 0.04);
    var b = Math.min(0.012, h * 0.3);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.002, h - 2 * b), bevelEnabled: true,
      bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, b, 0);
    return geo;
  }
  // 直立三角厚片（底面 y=0，厚度沿 z 居中）
  function uprightTriGeo(w, h, thick, r) {
    var shape = roundedPolyShape([[-w / 2, 0], [w / 2, 0], [0, h]], r || 0.045);
    var b = Math.min(0.03, thick * 0.28);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.002, thick - 2 * b), bevelEnabled: true,
      bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5
    });
    geo.translate(0, b, -(thick / 2 - b));
    return geo;
  }

  // ---------------------------------------------------------------------------
  // 道具通用部件
  // ---------------------------------------------------------------------------
  var C = {
    bread: 0xE8C287, breadCrust: 0xD19E5E, lettuce: 0x86C46A, tomato: 0xE8695A,
    ham: 0xECA08E, cheese: 0xF7C85B, pepperoni: 0xD85C4A, nori: 0x364D3C,
    rice: 0xF8F5EC, cream: 0xFBF6EB, milk: 0xF8F6EE, soy: 0xEFE2C2,
    orange: 0xFFA93B, lemon: 0xFFD35C, watermelon: 0xF46E6E,
    teaGreen: 0x8DBE72, teaBlack: 0xA95C3C, matcha: 0x88C478,
    deepGreen: 0x5C9A55,
    straw: P.towelBlue || 0x8FD3E8, copper: 0xC4825C, foam: 0xFFFCF4,
    iron: 0xB8C2C0, cork: 0xD9A96E, skinPink: 0xF3A9A0, dark: 0x3A302B
  };
  var DOUBLE = { side: THREE.DoubleSide };

  function makePlate(r, color) {
    var g = group(null);
    add(g, latheGeo([
      [0, 0], [r * 0.62, 0], [r * 0.88, 0.012], [r, 0.042],
      [r * 0.94, 0.052], [r * 0.72, 0.026], [0, 0.024]
    ], 20), mat(color || P.lightWood || 0xE8C79B, 0.85, DOUBLE));
    return g;
  }
  function makeBowl(rTop, h, color, stripe) {
    var g = group(null), rBot = rTop * 0.62;
    add(g, latheGeo([
      [0, 0], [rBot * 0.85, 0], [rBot, 0.018], [rTop * 0.94, h * 0.72],
      [rTop, h], [rTop * 0.93, h + 0.012], [rTop * 0.87, h - 0.015],
      [rBot * 0.78, 0.04], [0, 0.038]
    ], 20), mat(color, 0.86, DOUBLE));
    if (stripe) add(g, torusGeo(rTop * 0.96, 0.011, 6, 20), stripe, 0, h * 0.82, 0, Math.PI / 2, 0, 0);
    return g;
  }
  function makeGlass(rTop, rBot, h, liquidColor, liquidH) {
    var g = group(null);
    add(g, cylGeo(rTop, rBot, h, 18, true), glass(C.foam), 0, h / 2, 0);
    add(g, cylGeo(rBot, rBot, 0.018, 18), glass(C.foam), 0, 0.009, 0);
    add(g, torusGeo(rTop, 0.011, 6, 20), glass(C.foam), 0, h, 0, Math.PI / 2, 0, 0);
    if (liquidColor && liquidH) {
      var lh = Math.min(liquidH, h - 0.04);
      add(g, cylGeo(rTop * 0.86, rBot * 0.86, lh, 16), clay(liquidColor), 0, 0.02 + lh / 2, 0);
      add(g, ellipGeo(rTop * 0.86, 0.008, rTop * 0.86), mat(liquidColor, 0.72), 0, 0.02 + lh, 0);
    }
    return g;
  }
  function makeStraw(color, height, tilt, stripeColor) {
    var g = group(null), n = 5, seg = height / n;
    for (var i = 0; i < n; i++) {
      add(g, cylGeo(0.011, 0.011, seg + 0.002, 8), i % 2 ? (stripeColor || C.cream) : color,
        0, seg * (i + 0.5), 0);
    }
    g.rotation.z = tilt || 0;
    return g;
  }
  function makeCitrusWheel(color, rind, r) {
    var g = group(null);
    add(g, cylGeo(r, r, 0.018, 16), clay(color), 0, 0, 0, Math.PI / 2, 0, 0);
    add(g, torusGeo(r - 0.008, 0.012, 6, 18), clay(rind), 0, 0, 0, 0, 0, 0);
    for (var i = 0; i < 4; i++) {
      add(g, roundedBoxGeo(r * 1.55, 0.006, 0.008, 0.002), C.cream, 0, 0, 0.011, 0, 0, i * Math.PI / 4);
    }
    return g;
  }
  function makeIceCubes(parent, count, y, spread, r) {
    var s = r || 0.055;
    for (var i = 0; i < count; i++) {
      var a = i * 2.399, d = spread * (0.35 + 0.65 * ((i % 3) / 2));
      add(parent, roundedBoxGeo(s, s, s, s * 0.22), foam(C.foam),
        Math.cos(a) * d, y + (i % 2) * 0.02, Math.sin(a) * d,
        0.25 * i, 0.4 * i, 0.18 * i);
    }
  }
  function makeBubbles(parent, count, cx, cy, cz) {
    for (var i = 0; i < count; i++) {
      var r = 0.026 + (i % 3) * 0.012;
      add(parent, ellipGeo(r, r, r, 10, 8), foam(C.foam),
        cx + Math.cos(i * 2.1) * 0.11, cy + i * 0.055, cz + Math.sin(i * 2.1) * 0.08);
    }
  }
  function makeSteam(parent, cx, cy, cz) {
    for (var i = 0; i < 3; i++) {
      var x = cx + (i - 1) * 0.08, h = 0.11 + (i % 2) * 0.04;
      var wisp = group(parent, x, cy, cz + (i - 1) * 0.02);
      add(wisp, ellipGeo(0.016, h * 0.5, 0.016, 8, 7), foam(C.foam), 0.01, h * 0.35, 0, 0, 0, -0.22);
      add(wisp, ellipGeo(0.013, h * 0.4, 0.013, 8, 7), foam(C.foam), -0.015, h * 0.85, 0, 0, 0, 0.26);
    }
  }

  // ---------------------------------------------------------------------------
  // 20 件道具构建器（底部中心 y=0，最大尺寸约 0.42~0.68）
  // ---------------------------------------------------------------------------
  var ITEM_BUILDERS = {};

  ITEM_BUILDERS.taro = function () {
    var g = makePlate(0.247, mat(0x32685e, .34));
    add(g,torusGeo(.237,.005,6,32),0xf1d49b,0,.051,0,Math.PI/2);
    ellip(g,0x628149,.174,.009,.144,0,.038,0,0,.42,0);
    for (var i = -1; i <= 1; i++) {
      var dumpling = group(g, i * 0.123, 0.096, i ? -0.028 : 0.045);
      dumpling.rotation.y = i * 0.32;
      ellip(dumpling, 0xffe5bd, 0.072, 0.066, 0.121, 0, 0, 0);
      for (var j = -2; j <= 2; j++) {
        ellip(dumpling, 0xfff2d9, 0.019, 0.026, 0.028, 0, 0.058 - j*j*0.004, j*0.041, 0, 0.38, 0);
      }
    }
    return g;
  };
  ITEM_BUILDERS.wonton = function () {
    var g = makeBowl(0.232, 0.21, mat(0xfff4df,.33), 0x33578b);
    add(g,torusGeo(.227,.006,6,28),0x33578b,0,.218,0,Math.PI/2);
    var spoon=group(g,-.097,.222,.05);
    spoon.rotation.z=.8;
    add(spoon,roundedBoxGeo(.039,.248,.024,.01),0xfdf6e4,0,.103,0);
    ellip(spoon,0xfff7de,.049,.075,.031,0,-.036,0);
    add(g, cylGeo(0.20, 0.18, 0.012, 24), mat(0xe9ae57,.2), 0, 0.191, 0);
    for (var i = 0; i < 4; i++) {
      var a = i * Math.PI / 2;
      var parcel = group(g, Math.cos(a)*0.114, 0.206, Math.sin(a)*0.114);
      parcel.rotation.y = a;
      ellip(parcel, 0xffe3aa, 0.068, 0.05, 0.061, 0, 0, 0);
      add(parcel, torusGeo(0.055, 0.018, 6, 14, 4.2), 0xfff0c7, 0, 0.033, 0, 1.2, a, 0);
      ellip(parcel, 0x49823a, 0.026, 0.009, 0.012, 0.048, 0.048, 0.03);
    }
    return g;
  };
  ITEM_BUILDERS.wuyang = function () {
    var g = makePlate(0.211, mat(0x50877c,.29));
    add(g,torusGeo(.203,.005,7,28),0xf7cd7b,0,.05,0,Math.PI/2);
    var cup = makeBowl(0.177, 0.218, mat(0xa6d8c7,.28), 0xfff6ce);
    cup.position.y = 0.035;
    g.add(cup);
    add(g, cylGeo(0.15, 0.14, 0.01, 24), mat(0x98b93f,.21), 0, 0.237, 0);
    for (var i = -1; i <= 1; i++) ellip(g, 0x4b7e39, 0.016, 0.007, 0.051, i*0.05, 0.246, 0, 0, i*0.61, 0);
    return g;
  };

  ITEM_BUILDERS.sandwich = function () {
    var g = group(null), y = 0;
    var layers = [
      { c: C.breadCrust, h: 0.055, w: 0.52, d: 0.34 },
      { c: C.lettuce, h: 0.028, w: 0.55, d: 0.36 },
      { c: C.tomato, h: 0.024, w: 0.50, d: 0.32 },
      { c: C.ham, h: 0.026, w: 0.51, d: 0.33 },
      { c: C.bread, h: 0.058, w: 0.52, d: 0.34 }
    ];
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      add(g, triSlabGeo(L.w, L.d, L.h, 0.045), L.c, 0, y, 0);
      y += L.h;
    }
    // 生菜褶边露出
    for (var j = -1; j <= 1; j++) {
      ellip(g, C.lettuce, 0.042, 0.018, 0.036, j * 0.15, 0.075, 0.155);
    }
    for (var k = 0; k < 3; k++) ellip(g, C.bread, 0.012, 0.006, 0.012, -0.08 + k * 0.08, y + 0.002, -0.06);
    return g;
  };

  ITEM_BUILDERS.steamedbun = function () {
    var g = group(null);
    var geo = new THREE.SphereGeometry(1, 20, 14);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (y < -0.55) y = -0.55 + (y + 0.55) * 0.18; // 平底
      pos.setXYZ(i, x * 0.23, y * 0.215 + 0.135, z * 0.23);
    }
    geo.computeVertexNormals();
    add(g, geo, C.rice, 0, 0, 0);
    // 顶部褶皱
    for (var k = 0; k < 8; k++) {
      var a = (k / 8) * Math.PI * 2;
      var pleat = ellip(g, 0xEDE1C8, 0.016, 0.048, 0.012,
        Math.cos(a) * 0.085, 0.325, Math.sin(a) * 0.085,
        0, -a, 0);
      pleat.rotation.y = -a;
      pleat.rotation.z = 0.35;
    }
    ellip(g, C.rice, 0.048, 0.026, 0.048, 0, 0.355, 0);
    return g;
  };

  ITEM_BUILDERS.orangejuice = function () {
    var g = group(null);
    var glassG = makeGlass(0.125, 0.105, 0.44, C.orange, 0.34);
    g.add(glassG);
    makeIceCubes(g, 3, 0.32, 0.06, 0.048);
    var straw = makeStraw(P.coral || 0xFF8B6B, 0.24, 0.24, C.cream);
    straw.position.set(0.045, 0.30, -0.02);
    g.add(straw);
    var wheel = makeCitrusWheel(C.lemon, 0xE8A93B, 0.072);
    wheel.position.set(0.11, 0.43, 0.055);
    wheel.rotation.set(0.25, -0.35, 0.15);
    g.add(wheel);
    return g;
  };

  ITEM_BUILDERS.milk = function () {
    var g = group(null);
    add(g, latheGeo([
      [0, 0], [0.10, 0], [0.115, 0.02], [0.115, 0.28],
      [0.095, 0.33], [0.055, 0.38], [0.055, 0.45],
      [0.062, 0.465], [0.048, 0.465], [0.046, 0.38],
      [0.088, 0.32], [0.102, 0.27], [0.102, 0.03], [0, 0.03]
    ], 18), glass(C.foam));
    add(g, cylGeo(0.099, 0.099, 0.29, 16), clay(C.milk), 0, 0.175, 0);
    add(g, ellipGeo(0.099, 0.008, 0.099), mat(C.milk, 0.78), 0, 0.32, 0);
    add(g, torusGeo(0.058, 0.014, 6, 18), clay(C.straw), 0, 0.405, 0, Math.PI / 2, 0, 0);
    add(g, cylGeo(0.062, 0.062, 0.038, 14), clay(C.straw), 0, 0.478, 0);
    return g;
  };

  ITEM_BUILDERS.soymilk = function () {
    var g = group(null);
    g.add(makePlate(0.175, P.whitewash || C.cream));
    var cup = makeBowl(0.135, 0.30, C.soy, null);
    cup.position.y = 0.025;
    g.add(cup);
    add(g, cylGeo(0.116, 0.095, 0.012, 16), clay(C.cream), 0, 0.29, 0);
    add(g, torusGeo(0.095, 0.016, 6, 16), clay(C.straw), 0.145, 0.18, 0, 0, 0, 0);
    // 豆香点缀
    for (var i = 0; i < 4; i++) {
      var a = i * 1.65;
      ellip(g, 0xD9B87C, 0.014, 0.008, 0.011, Math.cos(a) * 0.05, 0.298, Math.sin(a) * 0.05, 0, a, 0);
    }
    return g;
  };

  ITEM_BUILDERS.towel = function () {
    var g = group(null);
    add(g, roundedBoxGeo(0.44, 0.085, 0.34, 0.032), clay(P.towelBlue || C.straw), 0, 0.045, 0);
    add(g, roundedBoxGeo(0.42, 0.075, 0.32, 0.028), clay(0xA8DFEE), 0.01, 0.125, 0.005);
    add(g, roundedBoxGeo(0.43, 0.014, 0.05, 0.006), clay(C.cream), 0.01, 0.16, 0.10);
    // 卷起的上层毛巾
    var roll = group(g, -0.02, 0.265, -0.01);
    add(roll, cylGeo(0.105, 0.105, 0.34, 24), clay(0x68adad), 0, 0, 0, 0, 0, Math.PI / 2);
    for(var j=0;j<3;j++) add(g,roundedBoxGeo(.415,.008,.006,.002),0xfff4d8,0,.061+j*.029,.17);
    for (var s = -1; s <= 1; s += 2) {
      add(roll, torusGeo(0.068, 0.011, 6, 18), clay(C.cream), s * 0.172, 0, 0, 0, Math.PI/2);
      add(roll, torusGeo(0.036, 0.010, 6, 14), clay(0xA8DFEE), s * 0.174, 0, 0, 0, Math.PI/2);
    }
    add(roll, roundedBoxGeo(0.035, 0.215, 0.025, 0.008), clay(C.cream), 0.05, 0, 0);
    return g;
  };

  ITEM_BUILDERS.bathbucket = function () {
    var g = group(null);
    add(g,latheGeo([[0,0],[.16,0],[.19,.24],[.168,.24],[.141,.024],[0,.024]],24),mat(0xb87d42,.69,DOUBLE),0,0,0);
    for(var j=0;j<12;j++){
      var a=j*Math.PI/6;
      add(g,cylGeo(.004,.004,.23,5),0x7c4b29,Math.sin(a)*.175,.12,Math.cos(a)*.175,.124,a,0).rotation.order='YXZ';
    }
    add(g, torusGeo(0.185, 0.016, 6, 20), clay(P.lightWood || 0xE8C79B), 0, 0.24, 0, Math.PI / 2, 0, 0);
    add(g, torusGeo(0.173, 0.011, 6, 20), clay(C.iron), 0, 0.075, 0, Math.PI / 2, 0, 0);
    add(g, torusGeo(0.186, 0.011, 6, 20), clay(C.iron), 0, 0.20, 0, Math.PI / 2, 0, 0);
    add(g, cylGeo(0.149, 0.149, 0.012, 20), mat(0x6faba1,.3), 0, 0.16, 0);
    // 木刷斜靠桶沿
    var brush = group(g, 0.07, 0.22, -0.02, 0.15, 0.3, -0.38);
    add(brush, cylGeo(0.015, 0.016, 0.28, 10), clay(P.lightWood || 0xE8C79B), 0, 0.11, 0);
    add(brush, roundedBoxGeo(0.09, 0.05, 0.07, 0.018), clay(C.cork), 0, -0.03, 0);
    add(brush, roundedBoxGeo(0.08, 0.025, 0.06, 0.008), clay(0xE6C99B), 0, -0.065, 0);
    // 浅色海绵露出
    add(g, roundedBoxGeo(0.11, 0.09, 0.09, 0.028), clay(0xF7DA7B), -0.075, 0.255, 0.045, 0, 0.3, 0.2);
    return g;
  };

  ITEM_BUILDERS.sponge = function () {
    var g = group(null);
    add(g, roundedBoxGeo(0.44, 0.24, 0.32, 0.075), clay(0xF7DA7B), 0, 0.12, 0, 0, 0.12, 0);
    for (var i = 0; i < 6; i++) {
      var x = -0.14 + (i % 3) * 0.14, z = (i < 3 ? -0.07 : 0.08);
      ellip(g, 0xE7C05D, 0.018, 0.009, 0.018, x, 0.242, z);
    }
    add(g, roundedBoxGeo(0.30, 0.018, 0.06, 0.008), clay(P.towelBlue || C.straw), 0, 0.12, 0.155);
    makeBubbles(g, 5, 0.06, 0.31, 0.02);
    return g;
  };

  ITEM_BUILDERS.pizza = function () {
    var g = group(null);
    g.add(makePlate(0.26, P.lightWood || 0xE8C79B));
    add(g, triSlabGeo(0.48, 0.36, 0.035, 0.03), clay(C.breadCrust), 0, 0.045, 0);
    add(g, triSlabGeo(0.44, 0.33, 0.024, 0.025), clay(C.cheese), 0, 0.078, 0);
    // 厚饼边（三角底边处）
    add(g, roundedBoxGeo(0.47, 0.055, 0.06, 0.026), clay(C.bread), 0, 0.083, 0.155);
    for (var i = 0; i < 3; i++) {
      var z = 0.09 - i * 0.085, r = 0.045 - i * 0.006;
      add(g, cylGeo(r, r, 0.016, 14), clay(C.pepperoni), (i - 1) * 0.085, 0.104, z);
    }
    ellip(g, C.lettuce, 0.035, 0.008, 0.022, -0.11, 0.105, 0.02, 0, 0.5, 0);
    ellip(g, C.lettuce, 0.032, 0.008, 0.020, 0.12, 0.105, -0.02, 0, -0.6, 0);
    return g;
  };

  ITEM_BUILDERS.noodles = function () {
    var g = group(null);
    g.add(makeBowl(0.22, 0.19, P.darkWood || 0x9C6B44, P.lightWood || 0xE8C79B));
    add(g, cylGeo(0.185, 0.16, 0.02, 16), clay(0xD8B77A), 0, 0.175, 0);
    for (var i = 0; i < 5; i++) {
      var a = i * 1.25;
      add(g, torusGeo(0.055 + (i % 2) * 0.02, 0.018, 6, 14, Math.PI * 1.6),
        clay(0xF0D89E),
        Math.cos(a) * 0.055, 0.20 + (i % 2) * 0.022, Math.sin(a) * 0.05,
        Math.PI / 2 + 0.2, a, 0);
    }
    ellip(g, C.lettuce, 0.032, 0.008, 0.024, -0.07, 0.232, 0.03);
    add(g, cylGeo(0.03, 0.03, 0.012, 12), clay(0xF1B9C0), 0.075, 0.225, 0.035, 0.35, 0, 0.2);
    var sticks = group(g, 0, 0.25, -0.02, 0, 0.18, 0.12);
    for (var s = -1; s <= 1; s += 2) {
      add(sticks, cylGeo(0.007, 0.009, 0.44, 8), clay(P.lightWood || 0xE8C79B),
        s * 0.018, 0.02, s * 0.012, Math.PI / 2 - 0.42, 0, 0);
    }
    return g;
  };

  ITEM_BUILDERS.rice = function () {
    var g = group(null);
    g.add(makeBowl(0.205, 0.17, P.whitewash || C.cream, C.straw));
    add(g, ellipGeo(0.185, 0.115, 0.185, 16, 10), clay(C.rice), 0, 0.18, 0);
    for (var i = 0; i < 7; i++) {
      var a = i * 0.9;
      ellip(g, C.rice, 0.035, 0.018, 0.022, Math.cos(a) * 0.10, 0.255, Math.sin(a) * 0.10, 0, a, 0);
    }
    ellip(g, C.tomato, 0.026, 0.018, 0.026, 0, 0.292, 0);
    return g;
  };

  ITEM_BUILDERS.warmsoup = function () {
    var g = group(null);
    g.add(makeBowl(0.215, 0.18, C.copper, P.lightWood || 0xE8C79B));
    add(g, cylGeo(0.188, 0.17, 0.015, 18), clay(0xD89B5B), 0, 0.16, 0);
    ellip(g, C.tomato, 0.032, 0.012, 0.028, -0.07, 0.17, 0.04, 0, 0.4, 0);
    ellip(g, C.lettuce, 0.035, 0.010, 0.020, 0.065, 0.17, -0.04, 0, -0.7, 0);
    ellip(g, 0xF2D28B, 0.024, 0.012, 0.022, 0.02, 0.17, 0.085);
    makeSteam(g, 0, 0.22, 0);
    return g;
  };

  ITEM_BUILDERS.greentea = function () {
    var g = group(null);
    g.add(makePlate(0.20, P.lightWood || 0xE8C79B));
    var cup = makeBowl(0.135, 0.31, 0xEDE7D5, C.teaGreen);
    cup.position.y = 0.03;
    g.add(cup);
    add(g, cylGeo(0.118, 0.105, 0.012, 16), clay(C.teaGreen), 0, 0.31, 0);
    ellip(g, C.lettuce, 0.032, 0.008, 0.018, 0.045, 0.318, -0.03, 0, 0.6, 0);
    return g;
  };

  ITEM_BUILDERS.blacktea = function () {
    var g = group(null);
    g.add(makePlate(0.20, P.whitewash || C.cream));
    var cup = makeBowl(0.13, 0.26, P.whitewash || C.cream, C.copper);
    cup.position.y = 0.03;
    g.add(cup);
    add(g, cylGeo(0.112, 0.098, 0.012, 16), clay(C.teaBlack), 0, 0.265, 0);
    add(g, torusGeo(0.055, 0.014, 6, 16, Math.PI * 1.55), clay(P.whitewash || C.cream),
      0.145, 0.17, 0, 0, 0, -Math.PI * 0.78);
    var lemon = makeCitrusWheel(C.lemon, 0xE8A93B, 0.048);
    lemon.position.set(-0.11, 0.07, 0.11);
    lemon.rotation.set(-0.4, 0.3, 0.1);
    g.add(lemon);
    return g;
  };

  ITEM_BUILDERS.lemonade = function () {
    var g = group(null);
    g.add(makeGlass(0.11, 0.095, 0.47, C.lemon, 0.36));
    makeIceCubes(g, 3, 0.34, 0.05, 0.045);
    var straw = makeStraw(P.seafoam || C.straw, 0.24, -0.22, C.cream);
    straw.position.set(-0.04, 0.30, 0.01);
    g.add(straw);
    var wheel = makeCitrusWheel(C.lemon, 0xE8A93B, 0.082);
    wheel.position.set(-0.09, 0.455, 0.04);
    wheel.rotation.set(0.18, 0.35, -0.12);
    g.add(wheel);
    return g;
  };

  ITEM_BUILDERS.watermelon = function () {
    var g = group(null);
    g.add(makeGlass(0.115, 0.10, 0.44, C.watermelon, 0.34));
    makeIceCubes(g, 2, 0.31, 0.045, 0.045);
    var straw = makeStraw(C.lettuce, 0.22, 0.18, C.cream);
    straw.position.set(0.04, 0.29, -0.01);
    g.add(straw);
    // 杯沿西瓜块
    var wedge = group(g, -0.075, 0.43, 0.05, 0.1, -0.3, -0.25);
    add(wedge, triSlabGeo(0.17, 0.11, 0.045, 0.02), C.watermelon, 0, 0, 0);
    add(wedge, roundedBoxGeo(0.17, 0.048, 0.035, 0.014), C.deepGreen || C.lettuce, 0, 0.02, -0.055);
    ellip(wedge, C.dark, 0.008, 0.006, 0.008, -0.03, 0.048, 0.0);
    ellip(wedge, C.dark, 0.008, 0.006, 0.008, 0.03, 0.048, 0.012);
    return g;
  };

  ITEM_BUILDERS.riceball = function () {
    var g = group(null);
    add(g, uprightTriGeo(0.42, 0.38, 0.22, 0.055), C.rice, 0, 0, 0);
    add(g, roundedBoxGeo(0.145, 0.15, 0.235, 0.025), C.nori, 0, 0.085, 0);
    for (var i = 0; i < 5; i++) {
      var a = i * 1.3;
      ellip(g, 0xD9C7A3, 0.008, 0.005, 0.008, Math.cos(a) * 0.11, 0.23 + (i % 2) * 0.05, 0.108);
    }
    return g;
  };

  ITEM_BUILDERS.dango = function () {
    var g = group(null);
    add(g, cylGeo(0.009, 0.011, 0.60, 8), P.lightWood || 0xE8C79B, 0, 0.30, 0);
    add(g, coneGeo(0.014, 0.045), P.lightWood || 0xE8C79B, 0, 0.615, 0);
    var colors = [0xF3B6C6, C.cream, 0x9CCB85];
    for (var i = 0; i < 3; i++) {
      ellip(g, colors[i], 0.082, 0.072, 0.082, 0, 0.16 + i * 0.145, 0);
    }
    ellip(g, C.lettuce, 0.05, 0.012, 0.025, 0.055, 0.055, 0.02, 0, 0.3, -0.25);
    return g;
  };

  ITEM_BUILDERS.icedmatcha = function () {
    var g = group(null);
    add(g, cylGeo(0.12, 0.102, 0.46, 18, true), glass(C.foam), 0, 0.23, 0);
    add(g, cylGeo(0.102, 0.102, 0.018, 18), glass(C.foam), 0, 0.009, 0);
    add(g, torusGeo(0.12, 0.011, 6, 20), glass(C.foam), 0, 0.46, 0, Math.PI / 2, 0, 0);
    add(g, cylGeo(0.098, 0.086, 0.19, 16), clay(0xDCEDC8), 0, 0.115, 0);
    add(g, cylGeo(0.102, 0.098, 0.20, 16), clay(C.matcha), 0, 0.31, 0);
    makeIceCubes(g, 3, 0.37, 0.05, 0.045);
    ellip(g, C.foam, 0.095, 0.014, 0.095, 0, 0.415, 0);
    var straw = makeStraw(C.deepGreen || C.lettuce, 0.22, -0.18, C.cream);
    straw.position.set(-0.04, 0.32, 0.01);
    g.add(straw);
    return g;
  };

  ITEM_BUILDERS.bathbrush = function () {
    var g = group(null);
    var head = group(g, -0.08, 0.063, 0.01, 0, -0.25, 0.08);
    add(head, ellipGeo(0.17, 0.038, 0.12, 16, 10), clay(P.honeyWood || C.cork), 0, 0.015, 0);
    for (var i = 0; i < 5; i++) {
      for (var j = 0; j < 3; j++) {
        var x = -0.10 + i * 0.05, z = -0.06 + j * 0.06;
        if ((x / 0.16) * (x / 0.16) + (z / 0.11) * (z / 0.11) > 1) continue;
        add(head, cylGeo(0.011, 0.013, 0.055, 6), clay(0xE7C99B), x, -0.035, z);
      }
    }
    var handle = group(g, 0.04, 0.12, -0.01, 0, -0.25, -0.55);
    add(handle, cylGeo(0.022, 0.026, 0.42, 12), clay(P.lightWood || 0xE8C79B), 0, 0.21, 0);
    add(handle, torusGeo(0.026, 0.008, 6, 12), clay(C.cork), 0, 0.43, 0, Math.PI / 2, 0, 0);
    return g;
  };

  // Regional servings share a small celadon service, with distinct silhouettes.
  function china(){
    const g=makePlate(.246,0xb4dbcb);
    add(g,torusGeo(.237,.006,6,28),0x387e76,0,.049,0,Math.PI/2);
    return g;
  }
  function morsel(g,c,x,y,z,w,h,d,turn=0){
    return add(g,roundedBoxGeo(w,h,d,Math.min(.015,h*.28)),c,x,y,z,0,turn,0);
  }
  for(const id of ['longding','longjing','shijian'])ITEM_BUILDERS[id]=()=>{
    const jade=id==='longjing',g=makePlate(.215,jade?0x698fac:0x90bba5);
    const cup=makeBowl(.16,.205,jade?0xfff9e9:0x82c6b3,jade?0x2664a4:0xffdc85);
    cup.position.y=.034;g.add(cup);
    add(g,cylGeo(.139,.139,.01,24),0xb7cb55,0,.225,0);
    for(let i=-1;i<=1;i++)ellip(g,0x528b30,jade?.018:.011,.006,.058,.048*i,.233,0,0,i*.55);
    return g;
  };
  ITEM_BUILDERS.riverfish=()=>{
    const g=china();
    ellip(g,0x6a9998,.172,.075,.091,.026,.104,0);
    for(const a of [-1,1])ellip(g,0x497177,.058,.019,.034,-.159,.09,a*.036,0,a*.59);
    ellip(g,0x1d3331,.015,.015,.015,.14,.141,.05);
    for(let i=-1;i<=1;i++)morsel(g,0x93b744,i*.05,.174,0,.013,.01,.102,.53);
    return g;
  };
  ITEM_BUILDERS.layercake=()=>{
    const g=china();
    for(let j=0;j<7;j++)morsel(g,j%2?0xb16a23:0xf1be63,0,.038+j*.021,0,.254,.022,.225,.12);
    for(let i=0;i<12;i++)ellip(g,0xffefb8,.007,.004,.013,(i%4-1.5)*.05,.177,(Math.floor(i/4)-1)*.06,0,i);
    return g;
  };
  ITEM_BUILDERS.peach=()=>{
    const g=china();
    for(const s of [-1,1])ellip(g,s<0?0xffb293:0xf68e83,.114,.142,.131,.05*s,.168,0,0,0,s*.19);
    ellip(g,0x639737,.097,.018,.043,.073,.321,.003,0,.12,.36);
    return g;
  };
  ITEM_BUILDERS.tarohead=()=>{
    const g=china();
    add(g,cylGeo(.114,.081,.205,18),0x866044,0,.132,0);
    for(let i=0;i<5;i++)add(g,torusGeo(.09+.006*i,.007,5,18),0xb88a60,0,.077+i*.036,0,Math.PI/2);
    add(g,cylGeo(.108,.106,.01,20),0xf2e3db,0,.239,0);
    for(let i=0;i<10;i++)ellip(g,0x9e738b,.007,.004,.009,Math.cos(i*2.4)*.009*i,.245,Math.sin(i*2.4)*.009*i);
    return g;
  };
  ITEM_BUILDERS.ciwu=()=>{
    const g=ITEM_BUILDERS.noodles();
    for(let i=0;i<7;i++)morsel(g,0x589135,Math.sin(i*3)*.13,.269,Math.cos(i*4)*.078,.019,.014,.045,i);
    return g;
  };
  ITEM_BUILDERS.tuanyuan=()=>{
    const g=china();
    add(g,cylGeo(.175,.18,.074,32),0xc47b31,0,.091,0);
    for(let i=0;i<25;i++)ellip(g,0xffdc87,.011,.003,.005,.026*Math.sqrt(i)*Math.cos(i*2.4),.13,.026*Math.sqrt(i)*Math.sin(i*2.4));
    return g;
  };
  ITEM_BUILDERS.seafood=()=>{
    const g=ITEM_BUILDERS.noodles();
    for(let i=0;i<6;i++)ellip(g,i%2?0xf17645:0xffae75,.032,.028,.026,.081*Math.cos(i*.59),.26+.053*Math.sin(i*.59),.06);
    return g;
  };
  ITEM_BUILDERS.hairtail=()=>{
    const g=china();
    for(let i=-1;i<=1;i++){
      morsel(g,0xe0c48f,i*.106,.073,0,.095,.086,.203,.09);
      morsel(g,0x93aaba,i*.106,.12,0,.093,.014,.202,.09);
      for(const z of [-.05,.01,.065])morsel(g,0xfff3d0,i*.106,.13,z,.077,.005,.008,.26);
    }
    return g;
  };
  ITEM_BUILDERS.crab=()=>{
    const g=china();
    for(const s of [-1,1]){
      for(let i=0;i<4;i++)ellip(g,0xbc4921,.084,.013,.014,s*.131,.074,i*.042-.069,0,s*(1-i)*.21);
      ellip(g,0xf2752d,.044,.041,.063,s*.127,.13,.099,0,s*.6);
    }
    ellip(g,0xe85923,.135,.067,.107,0,.117,0);
    for(const s of [-1,1])ellip(g,0x45271a,.012,.012,.012,.054*s,.14,.092);
    return g;
  };
  for(const id of ['qingtuan','hickory','chestnut','tangyuan'])ITEM_BUILDERS[id]=()=>{
    const soup=id==='tangyuan',nuts=id==='hickory'||id==='chestnut';
    const g=soup?makeBowl(.212,.161,0x49748b,0xf9db86):id==='chestnut'?makeBowl(.18,.14,0xc49455,0x7a492c):china();
    if(soup)add(g,cylGeo(.18,.16,.01,24),0xf5c884,0,.15,0);
    const r=nuts?.047:soup?.055:.084,n=nuts?7:3;
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,x=.106*Math.cos(a),z=.106*Math.sin(a);
      const y=soup?.174:id==='chestnut'?.15:.028+r;
      ellip(g,soup?0xfff9e9:id==='qingtuan'?0x719442:id==='hickory'?0x9a5523:0x703715,r,r,r,x,y,z);
      if(nuts)ellip(g,0xe1b276,.005,.006,.032,x,y+r,z,0,a);
    }
    return g;
  };
  ITEM_BUILDERS.shoots=()=>{
    const g=china();
    for(let i=0;i<8;i++)morsel(g,i%2?0xd69b43:0xba7227,(i%4-1.5)*.064,i<4?.056:.107,0,.046,.051,.236,i<4?.1:-.32);
    return g;
  };
  ITEM_BUILDERS.dingsheng=()=>{
    const g=china();
    for(const s of [-1,1])add(g,cylGeo(s>0?.19:.095,s>0?.095:.19,.104,4),s>0?0xffa1a2:0xe87d8c,0,.133+s*.052,0,0,.785);
    ellip(g,0xac2635,.027,.004,.027,0,.24,0);return g;
  };
  ITEM_BUILDERS.congbao=()=>{
    const g=china();
    for(const s of [-1,1]){
      morsel(g,0x76a84c,0,.063,s*.066,.385,.04,.087);
      morsel(g,0xe4a849,0,.073,s*.066,.314,.093,.113);
      for(let i=-1;i<=1;i++)morsel(g,0xaf6023,i*.058,.12,s*.066,.012,.006,.094,.25);
    }return g;
  };
  ITEM_BUILDERS.osmanthus=()=>{
    const g=china();
    for(const s of [-1,1]){
      morsel(g,0xfff2cd,.076*s,.097,0,.139,.14,.217);
      for(let j=0;j<8;j++)ellip(g,0xffa00c,.012,.009,.012,.076*s+.042*Math.cos(j*4),.17,(j-3.5)*.023);
    }return g;
  };
  ITEM_BUILDERS.melonjuice=ITEM_BUILDERS.watermelon;
  function buildItem(id) {
    var fn = ITEM_BUILDERS[id];
    var g = fn ? fn() : (function () {
      var x = group(null);
      add(x, roundedBoxGeo(0.45, 0.45, 0.45, 0.08), clay(P.skyBlue || C.straw), 0, 0.225, 0);
      return x;
    })();
    // Plating and hand-finished edges share the item prototype and pick target.
    function ring(radius,y,tint,thickness) {
      add(g,torusGeo(radius,thickness||.004,6,28),mat(tint,.32),0,y,0,Math.PI/2);
    }
    if (id==='wuyang' || id==='wonton') {
      const tea=id==='wuyang';
      ring(tea ? .176:.228,tea ? .251:.209,tea?0xf4ce84:0x476288);
      for(let i=0;i<6;i++){
        const a=i*2.4,r=tea ? .109:.14;
        ellip(g,tea?0xe3ee99:0x5f9135,.012,.005,.006,Math.cos(a)*r,tea ? .244:.201,Math.sin(a)*r,0,a,0);
      }
    }
    if (id==='taro'){
      for(let i=0;i<6;i++){
        const a=i*1.047;
        ellip(g,0x568340,.016,.007,.009,.194*Math.cos(a),.049,.161*Math.sin(a),0,a,0);
      }
    }
    if(id==='milk'){
      add(g,cylGeo(.118,.118,.103,24),0x438f92,0,.174,0);
      ellip(g,0xfff3ce,.046,.039,.008,0,.174,.119);
      ring(.119,.224,0xf7dca2);ring(.119,.124,0xf7dca2);
    }
    if(id==='soymilk')ring(.135,.325,0xa36442);
    if(id==='orangejuice')ring(.126,.437,0xfff1d2);
    if(id==='steamedbun') {
      ring(.224,.047,0xb3753a,.013);ring(.224,.017,0xd8ab67,.014);
    }
    if(id==='sandwich'){
      for(let j=0;j<6;j++)ellip(g,0xc98a48,.007,.004,.016,(j%3-1)*.065,.194,Math.floor(j/3)*.064-.04,0,j,0);
    }
    if(id==='sponge'){
      for(let j=0;j<5;j++)ellip(g,0xe1b153,.011,.014,.005,(j-2)*.068,.07,.159-(j-2)*.008);
    }
    if(FSI.fabric && (id==='towel'||id==='bathbucket'||id==='steamedbun')){
      const cloth=g.children[0];
      cloth.material=cloth.material.clone();cloth.material.bumpMap=FSI.fabric(11);
      cloth.material.bumpScale=id==='towel' ? .003:.001;
    }
    g.userData.itemId = id;
    g.userData.pick = { type: 'item', itemId: id };
    return g;
  }

  // ---------------------------------------------------------------------------
  // 动物通用部件：脸 / 耳朵 / 草帽 / 围巾 / 尾巴
  // ---------------------------------------------------------------------------
  var A = {
    tanukiFur: 0xB58763, tanukiDark: 0x5C4639, tanukiBelly: 0xF2E5CE,
    bunnyFur: 0xF7F1E3, bunnyPink: 0xF2B6BD,
    hedgehogFur: 0xC9A27E, spikeA: 0x8B6244, spikeB: 0xA97955,
    foxFur: 0xE58050, foxDark: 0x9C5238, foxCream: 0xFBF3E8,
    deerFur: 0xD8A678, deerAntler: 0x9C6B44,
    squirrelFur: 0xC57D4E, squirrelLight: 0xE7B98C,
    duckWhite: 0xF9F6EE, gullGray: 0xA9B6BE, beak: 0xF2A24B,
    eye: 0x2F2724, blush: 0xF2A6A0, strawHat: 0xE8C78A
  };

  function makeFace(head, R, opts) {
    opts = opts || {};
    var eyeX = R * (opts.eyeSpread || 0.38), eyeY = R * (opts.eyeY === undefined ? 0.09 : opts.eyeY);
    var eyeZ = R * (opts.eyeZ || 0.84), eyeR = R * (opts.eyeR || 0.155);
    for (var s = -1; s <= 1; s += 2) {
      if (opts.mask) {
        ellip(head, opts.mask, eyeR * 1.9, eyeR * 1.45, eyeR * 0.55,
          s * eyeX, eyeY - R * 0.02, eyeZ - eyeR * 0.35, 0, 0, s * 0.12);
      }
      ellip(head, A.eye, eyeR, eyeR * 1.08, eyeR * 0.8, s * eyeX, eyeY, eyeZ);
      ellip(head, 0xFFFDF8, eyeR * 0.34, eyeR * 0.36, eyeR * 0.25,
        s * eyeX + eyeR * 0.28, eyeY + eyeR * 0.34, eyeZ + eyeR * 0.58);
      ellip(head, A.blush, R * 0.15, R * 0.095, R * 0.05,
        s * R * (opts.blushX || 0.60), -R * 0.16, R * 0.70, 0, 0, s * 0.1);
    }
    if (opts.nose !== false) {
      ellip(head, opts.noseColor || A.eye, R * 0.12, R * 0.085, R * 0.09, 0, -R * 0.09, R * 0.95);
    }
    var smile = add(head, torusGeo(R * 0.16, R * 0.036, 6, 12, Math.PI),
      A.eye, 0, -R * 0.20, R * 0.92, 0, 0, Math.PI);
    smile.scale.z = 0.6;
  }

  function makeRoundEars(head, R, fur, inner, yFactor, xFactor) {
    var ears = [];
    for (var s = -1; s <= 1; s += 2) {
      var pivot = group(head, s * R * (xFactor || 0.74), R * (yFactor || 0.72), -R * 0.02);
      ellip(pivot, fur, R * 0.30, R * 0.34, R * 0.20, 0, 0, 0, 0, 0, -s * 0.15);
      ellip(pivot, inner, R * 0.18, R * 0.21, R * 0.10, 0, -R * 0.01, R * 0.13, 0, 0, -s * 0.15);
      ears.push(pivot);
    }
    return ears;
  }

  function makeStrawHat(head, R, tilt) {
    var h = group(head, 0, R * 0.82, -R * 0.04, tilt ? tilt[0] : -0.08, 0, tilt ? tilt[1] : 0.10);
    var k = R / 0.24;
    h.scale.set(k, k, k);
    add(h, cylGeo(0.34, 0.36, 0.036, 20), FSI.fabric ? new THREE.MeshStandardMaterial({map:FSI.fabric(11)}) : A.strawHat, 0, 0, 0);
    add(h, torusGeo(0.35, 0.015, 6, 22), P.honeyWood || 0xD9A96E, 0, 0, 0, Math.PI / 2, 0, 0);
    add(h, cylGeo(0.17, 0.20, 0.13, 18), A.strawHat, 0, 0.075, 0);
    ellip(h, A.strawHat, 0.17, 0.055, 0.17, 0, 0.14, 0);
    add(h, torusGeo(0.192, 0.017, 6, 20), P.towelBlue || C.straw, 0, 0.032, 0, Math.PI / 2, 0, 0);
    return h;
  }

  function makeScarf(body, bodyRx, bodyRz, neckY, color) {
    var g = group(body, 0, neckY, bodyRz * 0.12);
    add(g, torusGeo(bodyRx * 0.72, 0.036, 6, 18), color || P.towelBlue || C.straw, 0, 0, 0, Math.PI / 2, 0, 0);
    for (var s = -1; s <= 1; s += 2) {
      add(g, roundedBoxGeo(0.088, 0.25, 0.042, 0.018), color || P.towelBlue || C.straw,
        s * bodyRx * 0.42, -0.125, bodyRz * 0.58, 0, 0, s * 0.09);
      add(g, roundedBoxGeo(0.09, 0.025, 0.046, 0.008), C.cream,
        s * bodyRx * 0.45, -0.225, bodyRz * 0.60, 0, 0, s * 0.09);
    }
    return g;
  }

  function makeFluffyTail(parent, x, y, z, color, tipColor, scale) {
    var pivot = group(parent, x, y, z);
    var s = scale || 1;
    ellip(pivot, color, 0.11 * s, 0.11 * s, 0.16 * s, 0, 0.01 * s, -0.13 * s);
    ellip(pivot, tipColor || color, 0.125 * s, 0.125 * s, 0.14 * s, 0, 0.04 * s, -0.27 * s);
    ellip(pivot, color, 0.085 * s, 0.09 * s, 0.11 * s, 0, 0.08 * s, -0.38 * s);
    return pivot;
  }

  // 通用坐姿小动物骨架，返回引用以便动画驱动
  function createCritterBase(cfg) {
    var root = group(null), body = group(root, 0, 0, 0);
    var bx = cfg.bodyR[0], by = cfg.bodyR[1], bz = cfg.bodyR[2];
    var cy = cfg.bodyY, hy = cfg.headY, hz = cfg.headZ || 0.04, hr = cfg.headR;

    ellip(body, cfg.fur, bx, by, bz, 0, cy, 0);
    ellip(body, cfg.belly, bx * 0.72, by * 0.74, bz * 0.42, 0, cy - by * 0.10, bz * 0.62);

    var head = group(body, 0, hy, hz);
    ellip(head, cfg.fur, hr, hr * 0.94, hr * 0.95, 0, 0, 0);
    makeFace(head, hr, cfg.face || {});

    // 手臂/腿（枢轴便于摆动）
    var armL = group(body, -bx * 0.88, cy + by * 0.24, bz * 0.24);
    var armR = group(body, bx * 0.88, cy + by * 0.24, bz * 0.24);
    var armRxy = cfg.armR || [0.082, 0.13, 0.082];
    ellip(armL, cfg.fur, armRxy[0], armRxy[1], armRxy[2], -0.01, -armRxy[1] * 0.78, 0.015, 0, 0, -0.12);
    ellip(armR, cfg.fur, armRxy[0], armRxy[1], armRxy[2], 0.01, -armRxy[1] * 0.78, 0.015, 0, 0, 0.12);

    var legL = group(root, -bx * 0.54, 0.18, bz * 0.32);
    var legR = group(root, bx * 0.54, 0.18, bz * 0.32);
    var footR = cfg.footR || [0.095, 0.07, 0.115];
    ellip(legL, cfg.paw || cfg.fur, footR[0], footR[1], footR[2], 0, -0.11, 0.045);
    ellip(legR, cfg.paw || cfg.fur, footR[0], footR[1], footR[2], 0, -0.11, 0.045);

    return {
      group: root, body: body, head: head, armL: armL, armR: armR,
      legL: legL, legR: legR, earL: null, earR: null, tail: null,
      base: {
        armL: armL.rotation.z, armR: armR.rotation.z,
        earL: 0, earR: 0, tailY: 0, tailZ: 0
      },
      dims: { bx: bx, by: by, bz: bz, cy: cy, hr: hr, hy: hy }
    };
  }

  // ---------------------------------------------------------------------------
  // 8 种动物
  // ---------------------------------------------------------------------------
  var ANIMAL_BUILDERS = {};

  ANIMAL_BUILDERS.tanuki = function () {
    var r = createCritterBase({
      fur: A.tanukiFur, belly: A.tanukiBelly, paw: A.tanukiDark,
      bodyR: [0.30, 0.33, 0.26], bodyY: 0.46, headR: 0.245, headY: 0.92,
      face: { mask: A.tanukiDark, eyeSpread: 0.38, eyeY: 0.06 }
    });
    var ears = makeRoundEars(r.head, r.dims.hr, A.tanukiDark, A.tanukiBelly, 0.78, 0.76);
    r.earL = ears[0]; r.earR = ears[1];
    r.base.earL = r.earL.rotation.z; r.base.earR = r.earR.rotation.z;
    makeStrawHat(r.head, r.dims.hr, [-0.10, 0.11]);
    makeScarf(r.body, r.dims.bx, r.dims.bz, r.dims.cy + r.dims.by * 0.72);
    var tail = makeFluffyTail(r.body, 0, r.dims.cy - 0.08, -r.dims.bz * 0.85, A.tanukiFur, A.tanukiBelly, 1.05);
    for (var i = 0; i < 2; i++) {
      add(tail, cylGeo(0.115 - i * 0.015, 0.115 - i * 0.015, 0.05, 14),
        A.tanukiDark, 0, 0.045, -0.15 - i * 0.14, Math.PI / 2, 0, 0);
    }
    r.tail = tail;
    return { ref: r, height: 1.34 };
  };

  ANIMAL_BUILDERS.bunny = function () {
    var r = createCritterBase({
      fur: A.bunnyFur, belly: 0xFFFBF2, paw: A.bunnyFur,
      bodyR: [0.26, 0.31, 0.24], bodyY: 0.44, headR: 0.225, headY: 0.88,
      face: { eyeSpread: 0.40, eyeY: 0.06, blushX: 0.62 }
    });
    // 长耳朵
    for (var s = -1; s <= 1; s += 2) {
      var pivot = group(r.head, s * 0.095, r.dims.hr * 0.80, -0.02, -0.08, 0, -s * 0.13);
      ellip(pivot, A.bunnyFur, 0.062, 0.21, 0.048, 0, 0.18, 0);
      ellip(pivot, A.bunnyPink, 0.035, 0.155, 0.025, 0, 0.18, 0.032);
      if (s < 0) r.earL = pivot; else r.earR = pivot;
    }
    r.base.earL = r.earL.rotation.z; r.base.earR = r.earR.rotation.z;
    r.droop = 1.05;
    makeStrawHat(r.head, r.dims.hr * 0.95, [-0.16, -0.06]);
    makeScarf(r.body, r.dims.bx, r.dims.bz, r.dims.cy + r.dims.by * 0.70);
    r.tail = makeFluffyTail(r.body, 0, r.dims.cy - 0.10, -r.dims.bz * 0.85, A.bunnyFur, null, 0.42);
    return { ref: r, height: 1.44 };
  };

  ANIMAL_BUILDERS.hedgehog = function () {
    var root = group(null), body = group(root, 0, 0, 0);
    ellip(body, A.hedgehogFur, 0.27, 0.245, 0.27, 0, 0.27, 0);
    ellip(body, A.tanukiBelly, 0.19, 0.17, 0.10, 0, 0.23, 0.19);
    var head = group(body, 0, 0.33, 0.17);
    ellip(head, A.tanukiBelly, 0.175, 0.155, 0.16, 0, 0, 0);
    ellip(head, A.tanukiBelly, 0.09, 0.075, 0.10, 0, -0.045, 0.135);
    ellip(head, A.eye, 0.025, 0.02, 0.022, 0, -0.025, 0.225);
    makeFace(head, 0.175, { eyeSpread: 0.44, eyeY: 0.12, eyeR: 0.14, nose: false, blushX: 0.62 });
    // 背部刺锥
    for (var i = 0; i < 30; i++) {
      var row = Math.floor(i / 10), col = i % 10;
      var phi = -Math.PI * (0.15 + 0.35 * row) + (col % 2) * 0.12;
      var theta = (col / 9 - 0.5) * Math.PI * 1.35;
      var dir = new THREE.Vector3(
        Math.cos(theta) * Math.cos(phi), Math.max(0.08, Math.sin(theta) * 0.75 + 0.35),
        Math.sin(phi) * Math.cos(theta) * 0.7 - 0.35
      );
      dir.normalize();
      var h = 0.13 + (i % 4) * 0.022;
      var spike = add(body, new THREE.ConeGeometry(0.036, h, 7), i % 2 ? A.spikeA : A.spikeB,
        dir.x * 0.235, 0.27 + dir.y * 0.215, dir.z * 0.235 - 0.015);
      spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    }
    var ears = makeRoundEars(head, 0.175, A.hedgehogFur, A.bunnyPink, 0.72, 0.78);
    var armL = group(body, -0.22, 0.23, 0.09), armR = group(body, 0.22, 0.23, 0.09);
    ellip(armL, A.hedgehogFur, 0.055, 0.085, 0.06, 0, -0.075, 0);
    ellip(armR, A.hedgehogFur, 0.055, 0.085, 0.06, 0, -0.075, 0);
    var legL = group(root, -0.12, 0.11, 0.11), legR = group(root, 0.12, 0.11, 0.11);
    ellip(legL, A.hedgehogFur, 0.06, 0.045, 0.08, 0, -0.065, 0.03);
    ellip(legR, A.hedgehogFur, 0.06, 0.045, 0.08, 0, -0.065, 0.03);
    return {
      height: 0.64,
      ref: {
        group: root, body: body, head: head, armL: armL, armR: armR,
        legL: legL, legR: legR, earL: ears[0], earR: ears[1], tail: null,
        base: { armL: 0, armR: 0, earL: ears[0].rotation.z, earR: ears[1].rotation.z, tailY: 0, tailZ: 0 },
        dims: { bx: 0.27, by: 0.245, bz: 0.27, cy: 0.27, hr: 0.175, hy: 0.33 }
      }
    };
  };

  ANIMAL_BUILDERS.fox = function () {
    var r = createCritterBase({
      fur: A.foxFur, belly: A.foxCream, paw: A.foxDark,
      bodyR: [0.27, 0.30, 0.24], bodyY: 0.44, headR: 0.225, headY: 0.87,
      face: { eyeSpread: 0.38, eyeY: 0.08, blushX: 0.62 }
    });
    // 尖耳
    for (var s = -1; s <= 1; s += 2) {
      var pivot = group(r.head, s * 0.135, 0.16, -0.02, -0.10, 0, -s * 0.22);
      var ear = add(pivot, new THREE.ConeGeometry(0.075, 0.20, 4), A.foxFur, 0, 0.09, 0);
      ear.rotation.y = Math.PI / 4;
      var inner = add(pivot, new THREE.ConeGeometry(0.045, 0.13, 4), A.foxCream, 0, 0.07, 0.022);
      inner.rotation.y = Math.PI / 4;
      add(pivot, new THREE.ConeGeometry(0.030, 0.06, 4), A.foxDark, 0, 0.17, 0).rotation.y = Math.PI / 4;
      if (s < 0) r.earL = pivot; else r.earR = pivot;
    }
    r.base.earL = r.earL.rotation.z; r.base.earR = r.earR.rotation.z;
    // 白脸颊与浅蓝毛巾
    ellip(r.head, A.foxCream, 0.095, 0.065, 0.06, -0.13, -0.075, 0.14);
    ellip(r.head, A.foxCream, 0.095, 0.065, 0.06, 0.13, -0.075, 0.14);
    makeScarf(r.body, r.dims.bx, r.dims.bz, r.dims.cy + r.dims.by * 0.68);
    var tail = makeFluffyTail(r.body, 0, r.dims.cy - 0.06, -r.dims.bz * 0.85, A.foxFur, A.foxCream, 1.18);
    r.tail = tail;
    return { ref: r, height: 1.20 };
  };

  ANIMAL_BUILDERS.deer = function () {
    var r = createCritterBase({
      fur: A.deerFur, belly: A.foxCream, paw: A.deerAntler,
      bodyR: [0.26, 0.31, 0.23], bodyY: 0.50, headR: 0.205, headY: 0.96,
      face: { eyeSpread: 0.40, eyeY: 0.10, blushX: 0.60 }
    });
    // 小鹿角
    for (var s = -1; s <= 1; s += 2) {
      var a = group(r.head, s * 0.10, 0.19, -0.03, 0, 0, -s * 0.18);
      add(a, cylGeo(0.015, 0.022, 0.19, 8), A.deerAntler, 0, 0.09, 0);
      add(a, cylGeo(0.010, 0.015, 0.10, 8), A.deerAntler, s * 0.045, 0.14, 0, 0, 0, -s * 0.65);
      add(a, cylGeo(0.009, 0.013, 0.08, 8), A.deerAntler, -s * 0.035, 0.07, 0.015, 0, 0, s * 0.55);
      if (s < 0) r.earL = a; else r.earR = a;
    }
    r.base.earL = r.earL.rotation.z; r.base.earR = r.earR.rotation.z;
    // 叶状耳
    ellip(r.head, A.deerFur, 0.10, 0.045, 0.035, -0.20, 0.09, -0.02, 0, 0, 0.35);
    ellip(r.head, A.deerFur, 0.10, 0.045, 0.035, 0.20, 0.09, -0.02, 0, 0, -0.35);
    // 背部白点
    for (var i = 0; i < 8; i++) {
      var side = i % 2 ? 1 : -1, row = Math.floor(i / 2);
      ellip(r.body, A.foxCream, 0.024, 0.016, 0.018,
        side * (0.10 + (row % 2) * 0.06), r.dims.cy + 0.08 - row * 0.075, -0.16 - (row % 2) * 0.03);
    }
    r.tail = makeFluffyTail(r.body, 0, r.dims.cy - 0.04, -r.dims.bz * 0.85, A.deerFur, A.foxCream, 0.55);
    return { ref: r, height: 1.34 };
  };

  // The three courtyard visitors share the same pivot convention as seated guests.
  // Shared mipmapped nap, projected in model space so it follows each moving part.
  let nap;
  function flock(m){
    if(m.userData.flocked)return m;
    if(!nap){
      const n=256,data=new Uint8Array(n*n*4);
      let seed=483;
      for(let i=0;i<data.length;i+=4){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        data[i]=seed>>>24;data[i+1]=(seed>>>16)&255;data[i+2]=(seed>>>8)&255;data[i+3]=255;
      }
      nap=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
      nap.wrapS=nap.wrapT=THREE.RepeatWrapping;
      nap.magFilter=THREE.LinearFilter;nap.minFilter=THREE.LinearMipmapLinearFilter;
      nap.generateMipmaps=true;nap.needsUpdate=true;
    }
    m.userData.flocked=true;m.roughness=.94;
    m.customProgramCacheKey=()=>'wuyiFlock18';
    m.onBeforeCompile=shader=>{
      shader.uniforms.pileMap={value:nap};
      const vs='varying vec3 pilePos, pileNormal;\n';
      shader.vertexShader=vs+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\npilePos=position; pileNormal=normal;');
      shader.fragmentShader=vs+'uniform sampler2D pileMap;\n'+shader.fragmentShader
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          vec3 pw=pow(abs(pileNormal),vec3(4.0));
          pw/=max(0.0001,dot(pw,vec3(1.0)));
          vec3 pp=pilePos*vec3(.49,.24,.49);
          vec3 nap=(texture2D(pileMap,pp.zy).rgb*pw.x+
                    texture2D(pileMap,pp.xz).rgb*pw.y+
                    texture2D(pileMap,pp.xy).rgb*pw.z)-.5;
          normal=normalize(normal+.19*nap);
          diffuseColor.rgb*=1.0+.36*nap.r;`)
        .replace('gl_FragColor = vec4( outgoingLight',`
          float edge=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),2.5);
          outgoingLight+=edge*(.18+.11*nap.b)*(sqrt(diffuseColor.rgb)+.09);
          gl_FragColor = vec4( outgoingLight`);
    };
    return m;
  }
  FSI.coatVisitor=function(root,species){
    root.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material;
      if(m.name==='Glass')m.roughness=.115;
      if(species!=='treefrog'&&m.name==='Velvet')flock(m);
    });
  };
  function plush(parent,hex,x,y,z,w,h,d,shape,tilt){
    const geo=new THREE.SphereGeometry(1,26,18),p=geo.attributes.position,tint=[];
    const base=new THREE.Color(hex).convertSRGBToLinear();
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),q=p.getZ(i);
      const point=shape?shape(u,v,q):[u,v,q];
      p.setXYZ(i,point[0]*w,point[1]*h,point[2]*d);
      const k=.9+.1*v+.044*Math.cos(23*u+13*v-17*q);
      tint.push(base.r*k,base.g*k,base.b*k);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));geo.computeVertexNormals();
    const hard=[0xc35810,0xff9418].includes(hex);
    const finish=hard?mat(0xffffff,.43,{vertexColors:true}):flock(mat(0xffffff,.935,{vertexColors:true}));
    return add(parent,geo,finish,x,y,z,tilt||0);
  }
  function beadEyes(head,r){
    for(const s of [-1,1]){
      const x=s*r*.47;
      ellip(head,mat(0x100907,.24),r*.126,r*.138,r*.116,x,0,r*.798);
      ellip(head,0xfff9e9,r*.034,r*.036,r*.023,x-.005,.006,r*.902);
      ellip(head,0xe58c72,r*.122,r*.059,r*.046,s*r*.63,-r*.187,r*.69,0,s*.5,0);
    }
  }
  function courtyardAnimal(type){
    const squirrel=type==='squirrel',duck=type==='duck',gull=type==='seagull';
    const root=group(null),body=group(root),cream=0xffebcb,coat=squirrel?0xad5931:duck?0xfff3d9:0xf9f8f0;
    const r=squirrel?.167:duck?.155:.144,hy=squirrel?.513:duck?.419:.524;
    const head=group(body,0,hy,squirrel?.06:.095);
    plush(body,coat,0,squirrel?.266:gull?.292:.219,0,.177,squirrel?.209:.158,squirrel?.155:.236,
      (x,y,z)=>squirrel?[x*(1-.14*y),y,z]:[x*(1+.14*z),y+.51*Math.pow(Math.min(0,z),4),z*(1-.18*z)]);
    plush(head,coat,0,0,0,r,.94*r,.93*r,(x,y,z)=>[x*(1-.09*y),y,z]);
    beadEyes(head,r);
    const arms=[],legs=[],ears=[];
    for(const s of [-1,1]){
      const arm=group(body,s*.143,squirrel?.34:gull?.318:.23,.026);
      const leg=group(root,s*.08,gull?.18:.076,.045);
      arms.push(arm);legs.push(leg);
      if(squirrel){
        const ear=group(head,s*.109,.111,-.023);
        ears.push(ear);
        plush(ear,0x844022,0,.022,0,.039,.061,.032,(x,y,z)=>[x*(1-.33*y),y,z]);
        ellip(ear,0xce744c,0.022,.038,.011,0,.025,.026);
        plush(body,coat,s*.118,.148,-.014,.078,.106,.114);
        plush(leg,0x8e4523,0,-.031,.022,.064,.047,.098);
        plush(arm,coat,-s*.033,-.03,.099,.047,.054,.102,null,.27).rotation.y=-s*.43;
        plush(arm,0xedb378,-s*.077,-.051,.164,.036,.036,.046);
        plush(head,cream,s*.037,-.049,.135,.049,.04,.029);
      }else{
        const wing=gull?0x8298a9:0xf7dca0;
        plush(arm,wing,s*.031,-.007,-.048,.054,.092,.175,(x,y,z)=>[x,y*(1+.44*z),z],.24);
        for(let j=0;j<3;j++)plush(arm,gull?(j===2?0x39475a:0xb2c4cc):0xffedbf,s*.064,j*.024-.036,-.055-j*.021,.017,.019,.084,null,.33);
        add(leg,cylGeo(.019,.022,gull?.18:.075,10),0xc7580d,0,gull?-.073:-.019,0);
        plush(leg,0xe88113,0,gull?-.158:-.051,.045,.064,.026,.089,(x,y,z)=>[x*(1+.34*z),y,z]);
      }
    }
    let tail=null;
    if(squirrel){
      plush(body,cream,0,.239,.097,.121,.15,.08);
      plush(head,0x37201b,0,-.028,.167,.021,.014,.013);
      const nut=group(body,0,.305,.199);
      plush(nut,0x995022,0,-.012,0,.059,.068,.056,(x,y,z)=>[x*(1+.29*y),y,z]);
      plush(nut,0x55280e,0,.03,0,.069,.031,.064);
      add(nut,cylGeo(.006,.011,.036),0x33190b,0,.068,0,0,0,-.32);
      tail=group(body,0,.155,-.091);
      const path=new THREE.CatmullRomCurve3([[0,0,0],[.086,.036,-.179],[.187,.193,-.256],[.246,.363,-.211],[.239,.467,-.104],[.174,.475,-.05]].map(v=>new THREE.Vector3(...v)));
      const geo=new THREE.TubeGeometry(path,32,1,20,false),p=geo.attributes.position,colors=[];
      for(let j=0;j<=32;j++){
        const t=j/32,c=path.getPointAt(t),radius=.001+.144*Math.pow(Math.sin(Math.PI*t),.59);
        const color=new THREE.Color(0x8c3a18).lerp(new THREE.Color(0xf5c280),THREE.MathUtils.smoothstep(t,.55,.92)).convertSRGBToLinear();
        for(let k=0;k<=20;k++){
          const i=j*21+k,v=new THREE.Vector3().fromBufferAttribute(p,i).sub(c).multiplyScalar(radius*(1+.035*Math.cos(k*Math.PI*.8+t*4))).add(c);
          p.setXYZ(i,v.x,v.y,v.z);colors.push(...color.toArray());
        }
      }
      geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
      add(tail,geo,mat(0xffffff,.92,{vertexColors:true}));
    }else{
      const tip=duck?.064:.098;
      plush(head,0xc35810,0,-.062,r*.944,.056,.014,tip,null,.08);
      plush(head,0xff9418,0,-.045,r*.95,duck?.067:.044,.023,tip,(x,y,z)=>[x*(1+(duck?.26:-.55)*z),y+.14*z*z,z],.1);
      for(const s of [-1,1])ellip(head,0x78360e,.004,.003,.006,s*.023,-.026,r*1.045);
      if(duck)for(const s of [-1,1])plush(head,0xffdf98,.021*s,.136,-.018,.022,.04,.031,null,-.58);
    }
    return {height:squirrel?.708:gull?.66:.583,ref:{group:root,body,head,armL:arms[0],armR:arms[1],legL:legs[0],legR:legs[1],earL:ears[0],earR:ears[1],tail,
      base:{armL:0,armR:0,earL:0,earR:0,tailY:0,tailZ:0},dims:{bx:.18,by:.16,bz:.21,cy:.22,hr:r,hy}}};
  }
  for(const id of ['squirrel','duck','seagull'])ANIMAL_BUILDERS[id]=()=>courtyardAnimal(id);

  // ---------------------------------------------------------------------------
  // 姿势动画：平滑插值，仅驱动内部关节，不改变 group 静态位置
  // ---------------------------------------------------------------------------
  var POSES = ['idle', 'order', 'happy', 'wave', 'sad', 'pet', 'walk'];
  var CUR_KEYS = ['bob', 'sway', 'headTilt', 'headPitch', 'armL', 'armR',
    'legL', 'legR', 'armSwing', 'earDroop', 'tailWag', 'bodyPitch', 'breathe'];

  function damp(cur, target, lambda, dt) {
    return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
  }

  function buildAnimal(species) {
    var built = ANIMAL_BUILDERS[species] ? ANIMAL_BUILDERS[species]() : ANIMAL_BUILDERS.tanuki();
    var r = built.ref, root = r.group;
    root.userData.pick = { type: 'animal', species: species };
    root.userData.species = species;

    var pose = 'idle', timeAcc = 0;
    var cur = {}, target = {};
    for (var i = 0; i < CUR_KEYS.length; i++) { cur[CUR_KEYS[i]] = 0; target[CUR_KEYS[i]] = 0; }

    function computeTarget(t) {
      var o = target;
      for (var k in o) o[k] = 0;
      o.breathe = 0.014 * Math.sin(t * 2.1);
      o.sway = 0.035 * Math.sin(t * 1.25);
      o.headTilt = 0.045 * Math.sin(t * 1.5);
      o.tailWag = 0.10 * Math.sin(t * 2.2);
      if (pose === 'order') {
        o.armR = 0.85 + 0.12 * Math.sin(t * 4.0);
        o.headTilt = 0.20 + 0.05 * Math.sin(t * 2.2);
        o.headPitch = -0.06;
        o.bob = 0.012 * Math.sin(t * 2.6);
      } else if (pose === 'happy') {
        o.bob = Math.abs(Math.sin(t * 5.0)) * 0.10;
        o.armL = 1.05 + 0.16 * Math.sin(t * 6.0);
        o.armR = 1.05 - 0.16 * Math.sin(t * 6.0);
        o.sway = 0.11 * Math.sin(t * 3.2);
        o.headTilt = 0.10 * Math.sin(t * 4.0);
        o.tailWag = 0.38 * Math.sin(t * 8.0);
        o.breathe = 0.02 * Math.sin(t * 5.0);
      } else if (pose === 'wave') {
        o.armR = 1.30 + 0.35 * Math.sin(t * 7.0);
        o.headTilt = -0.11 + 0.04 * Math.sin(t * 3.0);
        o.bob = 0.010 * Math.sin(t * 2.2);
        o.tailWag = 0.18 * Math.sin(t * 4.0);
      } else if (pose === 'sad') {
        o.headPitch = 0.32;
        o.headTilt = 0.04 * Math.sin(t * 1.1);
        o.earDroop = 1;
        o.armL = -0.14;
        o.armR = -0.14;
        o.bob = -0.018 + 0.005 * Math.sin(t * 1.4);
        o.sway = 0;
        o.tailWag = 0;
        o.breathe = 0.006 * Math.sin(t * 1.4);
      } else if (pose === 'pet') {
        o.bob = Math.abs(Math.sin(t * 4.5)) * 0.04;
        o.sway = 0.17 * Math.sin(t * 6.0);
        o.headTilt = 0.13 * Math.sin(t * 5.0);
        o.armL = 0.38;
        o.armR = 0.38;
        o.tailWag = 0.55 * Math.sin(t * 9.0);
        o.breathe = 0.024 * Math.abs(Math.sin(t * 4.5));
      } else if (pose === 'walk') {
        o.legL = 0.42 * Math.sin(t * 6.0);
        o.legR = -0.42 * Math.sin(t * 6.0);
        o.armSwing = 0.30 * Math.sin(t * 6.0);
        o.bob = Math.abs(Math.sin(t * 6.0)) * 0.028;
        o.sway = 0.055 * Math.sin(t * 6.0);
        o.bodyPitch = 0.05;
        o.tailWag = 0.16 * Math.sin(t * 6.0);
      }
      return o;
    }

    function update(dt, time) {
      var step = Math.max(0, Math.min(0.05, (dt === undefined || dt === null) ? 0.016 : dt));
      timeAcc = (typeof time === 'number') ? time : timeAcc + step;
      computeTarget(timeAcc);
      for (var i = 0; i < CUR_KEYS.length; i++) {
        var k = CUR_KEYS[i];
        cur[k] = damp(cur[k], target[k], 9, step);
      }
      r.body.position.y = cur.bob;
      r.body.rotation.y = cur.sway;
      r.body.rotation.x = cur.bodyPitch;
      r.body.scale.set(1 - cur.breathe * 0.45, 1 + cur.breathe, 1 - cur.breathe * 0.45);
      r.head.rotation.z = cur.headTilt;
      r.head.rotation.x = cur.headPitch;
      r.armL.rotation.z = r.base.armL - cur.armL;
      r.armR.rotation.z = r.base.armR + cur.armR;
      r.armL.rotation.x = cur.armSwing;
      r.armR.rotation.x = -cur.armSwing;
      r.legL.rotation.x = cur.legL;
      r.legR.rotation.x = cur.legR;
      var droop = r.droop || 0.72;
      if (r.earL) {
        r.earL.rotation.z = r.base.earL - cur.earDroop * droop;
        r.earL.rotation.x = cur.earDroop * 0.22;
      }
      if (r.earR) {
        r.earR.rotation.z = r.base.earR + cur.earDroop * droop;
        r.earR.rotation.x = cur.earDroop * 0.22;
      }
      if (r.tail) r.tail.rotation.y = r.base.tailY + cur.tailWag;
    }

    return {
      group: root,
      setPose: function (name) { pose = POSES.indexOf(name) >= 0 ? name : 'idle'; },
      update: update,
      species: species,
      height: built.height
    };
  }

  // ---------------------------------------------------------------------------
  // 接口挂载
  // ---------------------------------------------------------------------------
  var ITEM_IDS = Object.keys(ITEM_BUILDERS);
  var ANIMAL_IDS = ['tanuki', 'bunny', 'hedgehog', 'fox', 'deer', 'squirrel', 'duck', 'seagull'];

  FSI.Assets = {
    buildItem: buildItem,
    buildAnimal: buildAnimal,
    ITEM_IDS: ITEM_IDS,
    ANIMAL_IDS: ANIMAL_IDS
  };
})(typeof window !== 'undefined' ? window : globalThis);
