// The water is in courtyard coordinates, so it follows the footprint in every lens.
(function(F,T){
  'use strict';
  F.harbor=function(g,box,oval){
    const uniforms={
      clock:{value:0},day:{value:1},dusk:{value:0},
      ripples:{value:F.fabric(6)},lightMap:{value:F.fabric(7)}
    };
    const sea=new T.Mesh(new T.PlaneGeometry(170,170),new T.ShaderMaterial({
      uniforms,
      vertexShader:`
        varying vec2 p;
        varying float distanceToEye;
        void main(){
          p=vec2(position.x,-position.y);
          vec4 mv=modelViewMatrix*vec4(position,1.);
          distanceToEye=-mv.z;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying vec2 p;
        varying float distanceToEye;
        uniform sampler2D ripples,lightMap;
        uniform float clock,day,dusk;
        void main(){
          vec2 a=texture2D(ripples,p*.073+clock*vec2(.012,.023)).rg-.5;
          vec2 b=texture2D(ripples,p.yx*.112-clock*vec2(.023,.008)).gr-.5;
          float chop=a.y+.44*b.x;
          vec2 uv=abs(p/vec2(9.35,8.52));
          vec2 u=pow(uv,vec2(3.6));
          float shore=(pow(u.x+u.y,1./3.6)-.975)*9.;
          float r=shore+.14*sin(p.x*3.2+p.y*2.4)+.13*chop;
          float shallows=1.-smoothstep(.0,5.,r);
          vec3 water=mix(vec3(.025,.285,.49),vec3(.123,.76,.684),shallows);
          water+=vec3(.12,.15,.13)*chop;
          float sun=exp(-.043*pow(abs(p.x-.39*p.y+1.),2.));
          float glint=texture2D(lightMap,p*vec2(.073,.18)+.05*b+vec2(.004,.026)*clock).a;
          float foam=1.-smoothstep(.04,.27,abs(r-.28-.18*sin(1.35*clock+p.y)));
          foam+=.53*(1.-smoothstep(.025,.145,abs(r-.99-.22*sin(1.4*clock+p.x*.83))));
          water=mix(water,vec3(.85,1.,.96),clamp(foam*(.75+chop),0.,1.));
          water+=glint*vec3(.92,1.,1.)*(.58+.98*sun);
          water*=mix(vec3(.17,.24,.43),vec3(1.),day);
          water+=dusk*sun*vec3(1.,.46,.09)*(.12+glint);
          vec3 horizon=mix(vec3(.12,.2,.34),vec3(.64,.86,.92),day);
          gl_FragColor=vec4(mix(water,horizon,smoothstep(39.,82.,distanceToEye)),1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`
    }));
    sea.name='East_China_Sea';sea.rotation.x=-Math.PI/2;sea.position.y=-.67;g.add(sea);
    for(const [x,z,w,h] of [[-17,-11,3,.92],[-15,-15,4.2,1.26],[1,-24,4.5,1.61],[3,-22,3.1,.81],[-22,-6,2.6,.65]]){
      for(let j=-2;j<=2;j++){
        const r=1-Math.abs(j)*.29;
        oval(g,0x537773,x+j*w*.38,-.81,z+Math.sin(j),w*.48,h*r,1.5*r);
        oval(g,0x618755,x+j*w*.38,-.59,z+Math.sin(j),w*.42,h*.91*r,1.32*r);
      }
    }
    const pier=new T.Group();pier.name='Shenjiamen_Pier';g.add(pier);
    for(let i=0;i<19;i++)box(pier,i%2?0xb07849:0xce9761,7.58+i*.245,.185,-2.64,.232,.12,1.16);
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){
        const x=7.64+i*1.085,z=-2.64+side*.56;
        box(pier,0x734327,x,-.18,z,.128,1.63,.128);
        box(pier,0xf4ddaf,x,.55,z,.14,.09,.14);
        if(i<4){
          const curve=new T.QuadraticBezierCurve3(new T.Vector3(x,.5,z),new T.Vector3(x+.54,.22,z),new T.Vector3(x+1.085,.5,z));
          pier.add(new T.Mesh(new T.TubeGeometry(curve,10,.019,5,false),new T.MeshStandardMaterial({color:0xead3ab})));
        }
      }
    }
    return (t,light,dusk)=>{
      uniforms.clock.value=t;uniforms.day.value=Math.min(1,light*.65);uniforms.dusk.value=dusk;
    };
  };
})(window.FSI,THREE);
