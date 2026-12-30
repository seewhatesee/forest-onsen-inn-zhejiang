// Reversible seasonal scenery. The live shop, two seats and pool remain mounted.
(function(F,T){
  'use strict';
  F.seasons=function(island){
    const root=new T.Group();root.name='Zhejiang_Stops';island.add(root);
    const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,14,9);
    const places=[],mats=new Map(),dummy=new T.Object3D();
    const pi=Math.PI,sin=Math.sin,cos=Math.cos;
    const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seed=210,index=0;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function material(c){
      if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.76}));
      return mats.get(c);
    }
    function solid(g,geo,c,x,y,z,w,h,d){
      const o=new T.Mesh(geo,typeof c==='number'?material(c):c);
      o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;g.add(o);return o;
    }
    const box=(g,...args)=>solid(g,cube,...args), oval=(g,...args)=>solid(g,ball,...args);
    function batch(parent,geo,count,make){
      const items=new T.InstancedMesh(geo,material(0xffffff),count);
      for(let i=0;i<count;i++){
        const [x,y,z,w,h,d,c,a=0]=make(i);
        dummy.position.set(x,y,z);dummy.rotation.set(0,a*.3,a);dummy.scale.set(w,h,d);
        dummy.updateMatrix();items.setMatrixAt(i,dummy.matrix);
        items.setColorAt(i,new T.Color(c).convertSRGBToLinear());
      }
      parent.add(items);return items;
    }
    function tree(g,x,z,winter){
      box(g,0x65442c,x,1.05,z,.21,2.1,.21).rotation.z=.11;
      for(const side of [-1,1]){
        box(g,0x765135,x+side*.34,1.65,z,.11,1.37,.1).rotation.z=-side*.63;
      }
      if(winter){
        for(const s of [-1,1])box(g,0xf4faf8,x+s*.46,1.97,z,.095,.95,.132).rotation.z=-s*.63;
        return;
      }
      batch(g,ball,64,()=>{
        const a=rand()*6.28,l=rand(),h=rand()*.85;
        return [x+l*cos(a),2.2+h-.53*l,z+.8*l*sin(a),.39,.29,.37,
          x<0?[0xf7ba37,0xe47629,0xb94219][Math.floor(rand()*3)]:[0x6c872c,0x83913c,0x465f33][Math.floor(rand()*3)]];
      });
      if(x>0)batch(g,ball,150,()=>{
        const a=rand()*6.28,l=1.18*rand()**.35;
        return [x+l*cos(a),3.21-.67*l+rand()*.16,z+.83*l*sin(a),.052,.047,.051,0xffb728];
      });
    }
    function pond(g,x,z,w,d){
      const m=new T.MeshPhongMaterial({color:0x388e96,normalMap:F.fabric(6),normalScale:new T.Vector2(.42,.4),shininess:70});
      oval(g,m,x,.032,z,w,.105,d).castShadow=false;
    }
    function build(id){
      const g=new T.Group();g.name='Stop_'+id;g.position.set(4.27,0,-5.94);
      const movements=[];
      if(id===1){
        // Small banks of rapeseed flowers with visible risers.
        for(let i=0;i<4;i++){
          const h=.27+i*.33,w=2.64-i*.22;
          oval(g,0x81983e,-.17*i,.01,-i*.49+.69,w,h,.84);
          batch(g,ball,130,()=>{
            const a=rand()*6.28,r=Math.sqrt(rand())*.96;
            return [-.17*i+w*r*cos(a),.12+h*Math.sqrt(1-r*r)+rand()*.13,-i*.49+.69+.81*r*sin(a),.077,.092,.074,rand()>.4?0xffdb37:0xf5ae22];
          });
        }
      }else if(id===2){
        pond(g,0,.64,2.05,1.04);
        for(let i=0;i<12;i++){
          const x=(i%6-2.5)*.7,h=1.36+rand()*1.61+1.4*(i<6?1:0);
          oval(g,i%2?0x586a61:0x6a746d,x,h*.41,-.78+Math.floor(i/6)*.41,.76,h*.59,.74);
          oval(g,0x6b9042,x,h-.07,-.78+Math.floor(i/6)*.41,.6,.2,.54);
        }
        for(let i=0;i<10;i++){
          const x=(i-4.5)*.097;
          const path=new T.CatmullRomCurve3([new T.Vector3(x,3.86,-.39),new T.Vector3(x,3.55,.56),
            new T.Vector3(x,2.13,.71),new T.Vector3(x*1.42,.18,.92)]);
          const stream=solid(g,new T.TubeGeometry(path,16,.065,6,false),new T.MeshPhongMaterial({color:i%3?0xc1f2f5:0x7cdadf,transparent:true,opacity:.79}),0,0,0,1,1,1);
          stream.castShadow=false;
          movements.push(t=>stream.material.opacity=.65+.23*sin(5*t+i));
        }
        const mist=batch(g,ball,48,()=>[rand()*1.74-.87,.15+rand()*.31,.92+rand()*.45,.09,.12,.09,0xe2ffff]);
        movements.push(t=>mist.scale.y=1+.27*sin(t*6));
      }else if(id===3){
        pond(g,0,.12,2.84,1.51);
        for(let i=0;i<12;i++)box(g,i%2?0xb08154:0xd6a369,-1.88+i*.28,.24,1.05,.266,.15,.86);
        for(let i=0;i<4;i++)box(g,0x815332,-1.86+i*1.02,.41,1.45,.114,.82,.12);
        for(const s of [-1,1]){
          const boat=new T.Group();boat.position.set(s*.99,.24,-.22);g.add(boat);
          oval(boat,0x713e2d,0,0,0,.93,.25,.37);
          oval(boat,s>0?0x256477:0xae4327,0,.124,0,.91,.171,.36);
          box(boat,0xffeac0,-.17,.42,0,.72,.51,.49);
          box(boat,0x254956,-.17,.53,.252,.58,.16,.012);
          box(boat,0x345158,-.17,.71,0,.89,.092,.65);
          box(boat,0x633d26,.28,.96,0,.045,1.64,.05);
          box(boat,0xe55938,.49,1.64,0,.4,.22,.022);
          movements.push(t=>{boat.rotation.z=.055*sin(t*1.9+s);boat.position.y=.25+.035*sin(t*2+s)});
        }
      }else if(id===4){
        tree(g,-1.11,.03,false);tree(g,1.14,-.37,false);
        const drift=batch(g,cube,57,()=>[rand()*4-2,rand()*2.35+.44,rand()*1.8-.8,.048,.012,.048,0xffc532,rand()*pi]);
        movements.push(t=>{drift.position.y=-.19+.17*cos(t);drift.rotation.y=.14*sin(t)});
      }else if(id===5){
        pond(g,0,.18,2.92,1.57);tree(g,-1.82,-.67,true);
        const stone=0x737d80,snow=0xf4faff;
        for(let i=-9;i<=9;i++){
          const x=i*.244,h=1.13-.19*x*x,a=-Math.atan(.38*x);
          box(g,stone,x,h,.26,.282,.256,.94).rotation.z=a;
          if(i<1||i>6)box(g,snow,x,h+.132,.26,.28,.071,.95).rotation.z=a;
          if(i%2===0)for(const s of [-1,1]){
            box(g,stone,x,h+.306,.26+s*.43,.09,.56,.09);
            box(g,snow,x,h+.61,.26+s*.43,.144,.072,.14);
          }
          if(Math.abs(i)>5)box(g,stone,x,h*.48,.26,.257,h,.92);
        }
        const snowflakes=batch(g,ball,135,()=>[rand()*14-9,rand()*5+.8,rand()*11-3,.026,.025,.026,0xf4fbff]);
        movements.push(t=>{snowflakes.position.y=-.43+.41*cos(t*.9);snowflakes.position.x=.25*sin(t*.67)});
      }
      g.traverse(o=>o.userData.noRaycast=true);root.add(g);
      return {g,movements};
    }
    function apply(){
      const leaves=island.getObjectByName('Garden_Leaves'),earth=island.getObjectByName('M04A_Earth');
      for(const [obj,palette] of [[leaves,[0xffffff,0xe2ffb7,0xbbead2,0xc5eee4,0xffb449,0xe0f3ff]],
        [earth,[0xffffff,0xfff5bd,0xdbf6eb,0xfff2d2,0xffdea5,0xe8f4ff]]]){
        if(!obj)continue;
        if(!obj.userData.natural)obj.userData.natural=obj.material.color.clone();
        obj.material.color.copy(obj.userData.natural).multiply(new T.Color(palette[index]));
        if(index===5)obj.material.color.multiplyScalar(1.43);
      }
    }
    function visit(id){
      if(index)places[index].g.visible=false;
      index=id;
      if(id){if(!places[id])places[id]=build(id);places[id].g.visible=true;}
      apply();
    }
    return {visit,apply,update(t){if(index&&!reduced)places[index].movements.forEach(move=>move(t))}};
  };
})(window.FSI,THREE);
