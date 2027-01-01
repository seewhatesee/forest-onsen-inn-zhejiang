(function(FSI,T){
  'use strict';
  // Camera presets share the live court, lighting, picking camera and guest anchors.
  FSI.lens = function(renderer,scene,camera,court,home){
    const V=T.Vector3, aim=home.clone();
    // Aim through the optical centre of the whole diorama, including the walnut foot.
    const overview=home.clone().add(new V(-.64,-1.65,.55));
    const homeEye=camera.position.clone().sub(home).setLength(36).add(overview);
    const local=(x,y,z)=>court.localToWorld(new V(x,y,z));
    const frames=[
      [homeEye,overview,22.35],
      [local(1.38,4.25,10.7),local(0,.78,.83),31],
      [local(7.05,3.85,5.45),local(4.7,.66,-1.5),29]
    ];
    let mode=0, target=null, pass, screen, shader;
    const reduced=window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const controls=document.getElementById && document.getElementById('wuyi-lens');
    const photo=document.getElementById && document.getElementById('landscape');
    const lookouts=[[-5,.91,5.6],[-4.48,.68,5.52],[-7.38,1.9,.76],[10.35,.32,-1.46],[-6.41,1.4,3.86],[-4.45,.68,5.83],[-4.35,.68,5.42]];
    // Button labels describe the next view. All details stay in the live game.
    const details=[null,[3.59,.93,-2.62],[4.06,.52,2.96],[-5.1,.39,-.78]];
    const names=['风物特写','竹筒出水','竹篱地灯','门前石阶'];
    let detail=0,next=0;
    let yaw=0,pitch=.42,zoom=0,drag=null,previous=0;
    const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
    function postcard(){
      const stop=court.userData.stop||0;
      const centre=overview.clone().lerp(local(...(details[detail]||lookouts[stop])),zoom);
      const distance=(stop===3?40:36)*(1-(detail?.835:.74)*zoom);
      const direction=new V(Math.sin(.35+yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(.35+yaw)*Math.cos(pitch)).applyQuaternion(court.quaternion);
      return [centre.clone().addScaledVector(direction,distance),centre,22.35];
    }
    if(photo){
      const pad=photo.querySelector('.pan'),buttons=photo.querySelectorAll('button');
      const magnify=n=>{zoom=clamp(n,0,1);buttons[0].disabled=zoom===0;buttons[1].disabled=zoom===1};
      pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch,e.pointerId]};
      pad.onpointermove=e=>{
        if(!drag||e.pointerId!==drag[4])return;
        if(Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>7)drag[5]=true;
        yaw=clamp(drag[2]-(e.clientX-drag[0])*.004,-.99,.86);
        pitch=clamp(drag[3]+(e.clientY-drag[1])*.003,.26,1.12);
      };
      pad.onpointerup=e=>{
        if(drag&&drag[4]===e.pointerId&&!drag[5]&&FSI.inspectScenery)
          FSI.inspectScenery(e.clientX,e.clientY);
        drag=null;
      };
      pad.onlostpointercapture=()=>drag=null;
      pad.onwheel=e=>{e.preventDefault();magnify(zoom-.001*e.deltaY)};
      buttons[0].onclick=()=>magnify(zoom-.25);
      buttons[1].onclick=()=>magnify(zoom+.25);
      buttons[2].onclick=()=>{
        detail=next;
        if(detail===0&&FSI.collectSeason)FSI.collectSeason(court.userData.stop||0);
        next=(next+1)%details.length;buttons[2].textContent=names[next];
        yaw=[0,.31,-.1,-.52][detail];pitch=[.39,.36,.36,.52][detail];magnify(1);
      };
      buttons[3].onclick=()=>{select(previous);controls.children[3].focus()};
      window.addEventListener('keydown',e=>{
        if(mode!==3)return;
        if(e.key==='Escape')buttons[3].click();
        if(e.key==='ArrowRight'||e.key==='ArrowLeft')yaw=clamp(yaw+(e.key==='ArrowRight'?.1:-.1),-.99,.86);
      });
    }
    function select(index){
      if(photo){
        if(index===3&&mode!==3){
          detail=next=0;photo.querySelectorAll('button')[2].textContent=names[0];
          previous=mode;yaw=0;pitch=.42;zoom=0;
          photo.querySelectorAll('button')[0].disabled=true;
          photo.querySelectorAll('button')[1].disabled=false;
        }
        photo.hidden=index!==3;
        document.body.classList.toggle('photograph',index===3);
        if(index===3)photo.querySelector('.pan').focus();
      }
      if(index===1&&mode!==3&&document.querySelector)document.querySelector('.fsi-scenery[aria-expanded="false"]')?.click();
      mode=index;
      if(!controls)return;
      Array.from(controls.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
      document.body.classList.toggle('spring-view',index===2);
    }
    if(controls)Array.from(controls.children).forEach((el,i)=>el.onclick=()=>select(i));
    const size=new T.Vector2();
    function prepare(){
      target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
      target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
      target.texture.encoding=T.sRGBEncoding;
      screen=new T.OrthographicCamera(-1,1,1,-1,0,2);
      pass=new T.Scene();
      shader=new T.ShaderMaterial({
        uniforms:{photo:{value:target.texture},zmap:{value:target.depthTexture},radius:{value:new T.Vector2()},focus:{value:10},planes:{value:new T.Vector2(camera.near,camera.far)},width:{value:1}},
        depthTest:false,depthWrite:false,toneMapped:false,
        vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:[
          'varying vec2 v;uniform sampler2D photo,zmap;uniform vec2 planes,radius;uniform float focus,width;',
          'float distanceAt(vec2 p){float z=texture2D(zmap,p).x;return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));}',
          'void main(){float d=distanceAt(v);float blur=smoothstep(width,width+3.2,abs(d-focus));',
          'vec3 col=texture2D(photo,v).rgb;float count=1.;',
          'if(blur>.02){for(int i=0;i<12;i++){float a=float(i)*2.39996;vec2 p=v+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/12.)*radius*blur;',
          'float w=smoothstep(-.65,0.,distanceAt(p)-d);col+=texture2D(photo,p).rgb*w;count+=w;}}',
          'vec2 q=v-.5;vec3 c=col/count;float l=dot(c,vec3(.2126,.7152,.0722));',
          'c=mix(vec3(l),c,1.055);c+=vec3(.017,.004,-.013)*smoothstep(.45,1.,l);',
          'c+=vec3(-.009,.001,.014)*(1.-smoothstep(.05,.48,l));',
          'gl_FragColor=vec4(c*(1.015-.27*dot(q,q)),1.);}'
        ].join('\n')
      });
      pass.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
    }
    let depth=renderer.capabilities.isWebGL2;
    // Half-height at the focus plane. Interpolating this instead of the field
    // angle avoids a zoom-out in the middle of the dolly to the counter.
    function halfHeight(frame){
      const height=Math.tan(frame[2]*Math.PI/360)*frame[0].distanceTo(frame[1]);
      if(mode===3)return Math.max(height,(court.userData.harbor?14.3:11.65)*(1-(detail?.86:.76)*zoom)/camera.aspect);
      if(mode===0 && court.userData.harbor)return Math.max(height*1.22,14.2/camera.aspect);
      return Math.max(height,[11.45,3.65,3.13][mode]/camera.aspect);
    }
    let extent=halfHeight(frames[0]),aspect=camera.aspect;
    function compose(k){
      const frame=mode===3?postcard():frames[mode];
      camera.position.lerp(frame[0],k);aim.lerp(frame[1],k);
      extent+=(halfHeight(frame)-extent)*k;
      camera.fov=2*Math.atan(extent/camera.position.distanceTo(aim))*180/Math.PI;
      camera.lookAt(aim);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    }
    compose(1);
    function render(dt){
      compose(reduced||aspect!==camera.aspect?1:1-Math.exp(-dt*7));
      aspect=camera.aspect;
      // Use the antialiased canvas directly for the wide view. No scaled blur pass.
      if(!depth || mode===0 || (mode===3&&zoom===0)){renderer.render(scene,camera);return;}
      try {
        if(!target)prepare();
        renderer.getDrawingBufferSize(size);
        const ratio=Math.min(1,1600/Math.max(size.x,size.y));
        target.setSize(Math.max(1,Math.round(size.x*ratio)),Math.max(1,Math.round(size.y*ratio)));
        const aperture=mode===3?.011*zoom:mode===1?.008:.009;
        shader.uniforms.radius.value.set(aperture/camera.aspect,aperture);
        shader.uniforms.focus.value=camera.position.distanceTo(aim);
        shader.uniforms.width.value=mode===3?1.22:mode===1?1.9:1.68;
        renderer.setRenderTarget(target);renderer.render(scene,camera);
        renderer.setRenderTarget(null);renderer.render(pass,screen);
      }catch(e){
        renderer.setRenderTarget(null);depth=false;
        if(target)target.dispose();
        renderer.render(scene,camera);
      }
    }
    return {render,select,mode:()=>mode};
  };
})(window.FSI,THREE);
