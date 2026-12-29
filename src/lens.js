(function(FSI,T){
  'use strict';
  // Camera presets share the live court, lighting, picking camera and guest anchors.
  FSI.lens = function(renderer,scene,camera,court,home){
    const V=T.Vector3, homeEye=camera.position.clone(), aim=home.clone();
    const local=(x,y,z)=>court.localToWorld(new V(x,y,z));
    const frames=[
      [homeEye,home,34],
      [local(1.38,4.25,10.7),local(0,.78,.83),31],
      [local(7.05,3.85,5.45),local(4.7,.66,-1.5),29]
    ];
    let mode=0, target=null, pass, screen, shader;
    const reduced=window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const controls=document.getElementById && document.getElementById('wuyi-lens');
    function select(index){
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
          'float w=smoothstep(-1.,0.,distanceAt(p)-d);col+=texture2D(photo,p).rgb*w;count+=w;}}',
          'vec2 q=v-.5;gl_FragColor=vec4(col/count*(1.01-.19*dot(q,q)),1.);}'
        ].join('\n')
      });
      pass.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
    }
    let depth=renderer.capabilities.isWebGL2;
    function render(dt){
      const frame=frames[mode], k=reduced?1:1-Math.exp(-dt*7);
      const fov=mode===0?frame[2]:Math.max(frame[2],2*Math.atan((mode===1?3.65:3.13)/(camera.aspect*frame[0].distanceTo(frame[1])))*180/Math.PI);
      camera.position.lerp(frame[0],k);aim.lerp(frame[1],k);
      camera.fov+=(fov-camera.fov)*k;
      camera.lookAt(aim);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      if(!depth || mode===0){renderer.render(scene,camera);return;}
      try {
        if(!target)prepare();
        renderer.getDrawingBufferSize(size);
        const ratio=Math.min(1,1600/Math.max(size.x,size.y));
        target.setSize(Math.max(1,Math.round(size.x*ratio)),Math.max(1,Math.round(size.y*ratio)));
        shader.uniforms.radius.value.set(.007/camera.aspect,.007);
        shader.uniforms.focus.value=camera.position.distanceTo(aim);
        shader.uniforms.width.value=mode===1?1.96:2.25;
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
