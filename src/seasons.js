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
    function pond(g,x,z,w,d){
      const m=new T.MeshPhongMaterial({color:0x0a504c,normalMap:F.fabric(6),normalScale:new T.Vector2(.42,.4),shininess:70});
      oval(g,m,x,.032,z,w,.105,d).castShadow=false;
    }
    // Seasonal landmarks use courtyard coordinates. Keep the central path clear.
    function landscape(parent,id,move){
      const V=T.Vector3;
      function grid(name,n,m,point,mat){
        const geo=new T.PlaneGeometry(1,1,n,m),pos=geo.attributes.position,colors=[];
        for(let i=0;i<pos.count;i++){
          const [x,y,z,tint]=point(i%(n+1)/n,Math.floor(i/(n+1))/m);
          pos.setXYZ(i,x,y,z);
          if(tint!==undefined)colors.push(...new T.Color(tint).convertSRGBToLinear().toArray());
        }
        if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        geo.computeVertexNormals();
        const o=new T.Mesh(geo,mat||new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
        o.name=name;o.receiveShadow=true;parent.add(o);return o;
      }
      if(id!==3){
        for(let j=0;j<3;j++){
          const tint=[[0x326355,0x648b56],[0x567e74,0x93a87b],[0x91ada4,0xb9c9b6]][j];
          grid('Ridge_'+j,100,18,(u,v)=>{
            const a=(u-.5)*3.66,r=12.7+j*4.3+(v-.5)*5.2;
            const wave=sin(11*a+j*8+v)+.49*cos(a*23-j+v*3)+.22*sin(55*a+v*7);
            const h=(3.04+.81*j+wave*.68+Math.abs(a)*1.12)*(id===5?.69:1)*Math.min(1,u*6,(1-u)*6);
            const c=new T.Color(tint[0]).lerp(new T.Color(tint[1]),rand()*.51+.39*v).lerp(new T.Color(0xc1d4cf),.17+.17*j+.23*Math.abs(v-.5));
            return [sin(a)*r,-1.94+Math.pow(sin(pi*v),1.3)*h,-cos(a)*r,(id===5&&h>5.4&&v>.4&&v<.61)?0xe4eff1:c.getHex()];
          });
        }
      }
      const water=new T.MeshPhongMaterial({color:id===5?0x244a66:0x116659,shininess:88,normalMap:F.fabric(6).clone(),normalScale:new T.Vector2(.24,.27),side:T.DoubleSide});
      water.normalMap.wrapS=water.normalMap.wrapT=T.RepeatWrapping;water.normalMap.needsUpdate=true;
      move.push(t=>water.normalMap.offset.set(.018*t,.009*t));
      function ribbon(line,width,name){
        const coords=new T.CatmullRomCurve3(line.map(([x,z])=>new V(x,.095,z)));
        function at(u,v){
          const p=coords.getPoint(u),d=coords.getTangent(u),w=(v-.5)*width*(1+.13*sin(14*u));
          return [p.x-d.z*w,.096+.007*cos(43*u+v*4),p.z+d.x*w]
        }
        grid(name,54,6,at,water);
        const foam=batch(parent,ball,36,()=>[0,0,0,.01,.01,.01,0xb6eee3]);
        move.push(t=>{
          for(let i=0;i<36;i++){
            const u=(i*.618+t*.07)%1,v=.5+.39*sin(i*4.1);
            dummy.position.set(...at(u,v));dummy.position.y+=.01;
            dummy.rotation.set(0,0,0);dummy.scale.set(.04,.006,.016);
            dummy.updateMatrix();foam.setMatrixAt(i,dummy.matrix);
          }
          foam.instanceMatrix.needsUpdate=true;
        });
        batch(parent,ball,116,i=>{
          const [x,y,z]=at(i/116,(i%2)+(rand()-.5)*.23);
          const r=.057+rand()**2*.23;
          return [x,.07,z,r,r*.78,r*.87,i%5?0x7a7964:0x85a353,rand()*.5];
        }).receiveShadow=true;
      }
      if(id===6){
        ribbon([[-8,-1],[-7.4,3],[-4.35,5.42],[-1.5,6.4],[3,6.45],[6.7,4]],1.88,'Huansha');
        const boat=new T.Group();parent.add(boat);boat.name='Wupeng';
        boat.rotation.y=-.35;
        move.push(t=>boat.position.set(-4.35,.21+sin(t*1.6)*.018,5.42));
        oval(boat,0x472815,0,.07,0,1.37,.21,.43);
        for(const s of [-1,1]){
          box(boat,0x995c2c,0,.205,s*.348,2.1,.1,.065);
          box(boat,0x673914,s*1.11,.215,0,.48,.12,.49).rotation.z=s*.28;
        }
        for(let j=0;j<12;j++){
          const a=(j+.5)*pi/12;
          box(boat,0x202328,-.08,.29+.43*sin(a),.408*cos(a),1.34,.123,.039).rotation.x=-a;
        }
        for(let j=-2;j<=2;j++){
          const rib=solid(boat,new T.TorusGeometry(.423,.018,6,18,pi),0x986339,j*.323-.08,.29,0,1,1,1);rib.rotation.y=pi/2;
        }
        box(boat,0xbe8c4b,.58,.37,.42,1.4,.055,.058).rotation.z=-.31;
        const glow=new T.MeshStandardMaterial({color:0xffcf86,emissive:0xe58526,emissiveIntensity:.66});
        for(const side of [-1,1]){
          const x=side*.68-.08;
          box(boat,0x602e17,x,.336,.335,.036,.51,.046);
          oval(boat,glow,x,.403,.395,.073,.092,.072);
          for(const y of [.31,.49])box(boat,0x56321b,x,y,.395,.112,.028,.107);
          box(boat,0xd0a261,0,.206,side*.359,2.1,.018,.016);
        }
        for(let n=0;n<10;n++)box(boat,n%2?0x95582d:0xad7042,n*.196-.89,.166,0,.188,.038,.648);
        const stone=new T.MeshStandardMaterial({map:new T.TextureLoader().load("assets/textures/T16_mountain_stream_stone_v1.png"),color:0xe1d4bb,roughness:.95});
        for(let j=0;j<4;j++)box(parent,stone,-3.26,.04+j*.084,4.96-j*.3,1.54,.155,.36).name='Landing';
      }
      if(id===0){
        ribbon([[-8.34,-2],[-8.02,1.7],[-7.35,4.3],[-5.4,5.53],[-3.8,6.14],[-2.27,7.84]],1.03,'Wuyi_Brook');
        const bridge=new T.Group();parent.add(bridge);bridge.position.set(-5.1,0,5.65);bridge.rotation.y=1.24;
        // Shuxi covered walkway, with a miniature study of Yanfu-style timber brackets.
        bridge.name='Shuxi_Covered_Bridge';
        const parts=[],wood=0x884328,beam=0x573123,trim=0xd99853,tile=0x3a4750;
        function part(c,x,y,z,w,h,d,rx=0,rz=0){parts.push([c,x,y,z,w,h,d,rx,rz]);}
        for(const s of [-1,1]){
          part(beam,0,1.46,s*.447,2.83,.085,.091);
          part(trim,0,1.395,s*.447,2.75,.024,.071);
          for(const x of [-1.16,-.39,.39,1.16]){
            const foot=.55-.27*x*x;
            part(wood,x,(foot+1.46)/2,s*.44,.074,1.46-foot,.074);
            part(beam,x,foot+.089,s*.44,.101,.18,.101);
            part(trim,x,1.23,s*.44,.12,.079,.112);
            for(const u of [-1,1]){
              part(wood,x+u*.096,1.31,s*.44,.24,.054,.07,0,u*.54);
              part(trim,x+u*.173,1.367,s*.44,.085,.048,.094);
            }
            part(wood,x,1.36,s*.496,.084,.066,.247);
            if(s===1)part(beam,x,1.495,0,.08,.07,1.32);
          }
          for(let j=-1;j<=1;j++){
            const x=j*.777;
            part(wood,x,.793-.245*x*x,s*.44,.89,.048,.056,0,-.455*x);
            for(let k=-1;k<=1;k++){
              const a=x+k*.19;
              part(beam,a,.70-.248*a*a,s*.44,.027,.19,.028);
            }
          }
          part(tile,0,1.664,s*.355,2.99,.064,.836,s*.45);
          part(beam,0,1.451,s*.718,3.02,.064,.07);
          for(let k=-16;k<=16;k++)part(k%3?0x52616a:0x627079,k*.091,1.71,s*.36,.041,.038,.846,s*.45);
          part(tile,s*1.42,1.921,0,.28,.084,.127,0,s*.28);
          for(const u of [-1,1])part(trim,u*1.498,1.634,s*.356,.035,.042,.825,s*.45);
        }
        part(tile,0,1.897,0,2.7,.096,.128);
        const frame=new T.InstancedMesh(cube,material(0xffffff),parts.length);
        parts.forEach(([c,x,y,z,w,h,d,a,b],i)=>{
          dummy.position.set(x,y,z);dummy.rotation.set(a,0,b);dummy.scale.set(w,h,d);dummy.updateMatrix();
          frame.setMatrixAt(i,dummy.matrix);frame.setColorAt(i,new T.Color(c).convertSRGBToLinear());
        });
        frame.castShadow=frame.receiveShadow=true;frame.frustumCulled=false;
        bridge.add(frame);
        const masonry=new T.MeshStandardMaterial({color:0x433e33,roughness:.88});
        const grain=new T.TextureLoader().load('assets/textures/T16_mountain_stream_stone_v1.png');
        masonry.bumpMap=grain;masonry.bumpScale=.023;
        for(const side of [-1,1]){
          box(bridge,masonry,side*1.03,.067,0,.41,.22,1.1);
          box(bridge,masonry,side*1.27,.035,0,.29,.124,1.13);
          box(bridge,masonry,side*.85,.118,0,.23,.196,1.03);
        }
        for(let j=-5;j<=5;j++){
          const x=j*.216,y=.47-.27*x*x;
          box(bridge,masonry,x,y,0,.237,.174,1.02).rotation.z=-.5*x;
          for(const side of [-1,1])box(bridge,masonry,x,y+.105,side*.48,.243,.11,.115).rotation.z=-.5*x;
        }
      }
      if(id===1){
        for(let j=0;j<4;j++){
          const h=.18+j*.235;
          grid('Kaihua_Terrace_'+j,32,12,(u,v)=>{
            const a=u*2*pi,r=Math.min(1,v*1.35);
            return [-4.48+.11*j+(2.54-j*.16)*r*cos(a),v>.75?h-(h+.05)*(v-.75)*4:h,6.87-j*.81+.63*r*sin(a)+.16*cos(a*2),v>.75?0x956738:rand()<.5?0x789d33:0xa7b635];
          }).castShadow=true;
        }
      }
      if(id===2){
        ribbon([[-7.41,1.45],[-7.27,4.45],[-5.1,5.76],[-3.7,7.34]],1.24,'Fenghua_Rill');
      }
      if(id===4||id===5){
        const lake=id===5,x=lake?-4.45:-4.65,z=lake?5.92:5.96,w=lake?3.33:2.62,d=lake?1.67:1.34;
        grid(lake?'West_Lake':'Zhinan_Pond',64,12,(u,v)=>[x+w*v*cos(2*pi*u),.091,z+d*v*sin(2*pi*u)],water);
        batch(parent,ball,76,i=>{
          const a=i/76*2*pi,r=.12+rand()*.18;
          return [x+w*cos(a),.087,z+d*sin(a),r,.09+rand()*.084,r*.8,lake?0xdce6e4:0x827451];
        });
        if(lake){
          const skiff=new T.Group();skiff.name="Lake_Boat";parent.add(skiff);skiff.position.set(-4.29,.14,6.88);
          oval(skiff,0x743e22,0,0,0,.59,.112,.18);
          box(skiff,0xb88548,0,.185,0,.43,.26,.29);
          oval(skiff,0x415058,0,.32,0,.34,.075,.24);
          move.push(t=>skiff.position.x=-4.29+.72*sin(.29*t));
        }else{
          const leaves=batch(parent,cube,62,()=>{const a=rand()*pi*2,r=Math.sqrt(rand())*.91;return [x+w*r*cos(a),.113,z+d*r*sin(a),.108,.012,.065,rand()<.6?0xffb322:0xc74318,rand()*.3]});
          move.push(t=>leaves.position.x=.08*sin(t*.48));
        }
      }
      if(id===3){
        batch(parent,ball,62,i=>{
          const u=i/62*1.56-.78,x=8.93*sin(u)*1.23,z=8.12*cos(u*.88)+rand()*.79,r=.15+rand()*.52;
          return [x,-.63,z,r,r*1.28,r*.89,i%2?0x4a5052:0x655d4f,rand()*.61];
        });
        for(let j=0;j<8;j++){
          const float=oval(parent,j%2?0xe55332:0xffe5b0,9.5+j*.46,-.64,2.05+.32*sin(j*.47),.115,.16,.115);
          move.push(t=>float.position.y=-.63+.066*sin(2*t+j));
        }
      }
    }
    function build(id){
      const g=new T.Group();g.name='Landmark_'+id;g.position.set(4.27,0,-5.94);
      const movements=[];
      const ground=new T.Group();
      landscape(ground,id,movements);
      if(id===2){
        g.position.set(-7.56,0,.76);g.scale.set(.78,1,.89);g.rotation.y=1.02;

        pond(g,0,.64,2.05,1.04);g.children[0].name='Plunge_Pool';
        // Jointed cliff faces. One faceted mesh for each column and its moss cap.
        for(let i=0;i<9;i++){
          const x=(i-4)*.49,h=Math.abs(i-4)<2?3.86:2.62+rand()*1.83;
          const points=[],pigment=[],indices=[],n=9;
          for(let k=0;k<=12;k++){
            const y=k<11?h*k/10:h+.068*(k-10);
            for(let j=0;j<n;j++){
              const a=j*2*pi/n,r=(k===12?0:.96+.15*cos(a*3+i)+.065*sin(k*3+i)+.09*rand());
              points.push(x+.47*r*cos(a)+.15*sin(y+i),y-.055+rand()*.07,-.61+.84*r*sin(a)+.23*cos(i));
              const c=new T.Color(k>=10||k>6&&rand()<.14?0x748e41:k%3===0?0x425552:0x59665f).convertSRGBToLinear().multiplyScalar(.69+rand()*.67);
              pigment.push(c.r,c.g,c.b);
              if(k){const a=k*n+j,b=k*n+(j+1)%n;indices.push(a-n,a,b,b,b-n,a-n)}
            }
          }
          const geo=new T.BufferGeometry();
          geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('color',new T.Float32BufferAttribute(pigment,3));geo.setIndex(indices);geo.computeVertexNormals();
          solid(g,geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}),0,0,0,1,1,1).name='Cliff';
        }
        for(let i=0;i<10;i++){
          const x=(i-4.5)*.097;
          const path=new T.CatmullRomCurve3([new T.Vector3(x,3.86,-.39),new T.Vector3(x,3.55,.56),
            new T.Vector3(x,2.13,.71),new T.Vector3(x*1.42,.18,.92)]);
          const stream=solid(g,new T.TubeGeometry(path,16,.065,6,false),new T.MeshPhongMaterial({color:i%3?0xc1f2f5:0x7cdadf,transparent:true,opacity:.79}),0,0,0,1,1,1);
          stream.name='Falls';stream.castShadow=false;
          movements.push(t=>stream.material.opacity=.65+.23*sin(5*t+i));
        }
        const droplets=batch(g,ball,62,()=>[(rand()-.5)*1.14,0,.69,.017,.114,.021,0xe6ffff]);
        movements.push(t=>{
          for(let i=0;i<62;i++){
            const f=(i*.618+t*.83)%1;
            dummy.position.set(.52*sin(i*28)*(1+f*.34),3.51-3.28*f*f,.64+.37*f);
            dummy.rotation.set(0,0,0);dummy.scale.set(.016,.035+f*.092,.02);
            dummy.updateMatrix();droplets.setMatrixAt(i,dummy.matrix);
          }
          droplets.instanceMatrix.needsUpdate=true;
        });
        const mist=batch(g,ball,48,()=>[rand()*1.74-.87,.15+rand()*.31,.92+rand()*.45,.09,.12,.09,0xe2ffff]);
        movements.push(t=>mist.scale.y=1+.27*sin(t*6));
      }else if(id===3){
        g.position.set(0,0,0);
        movements.push(F.harbor(g,box,oval));
        for(const s of [-1,1]){
          const boat=new T.Group();boat.position.set(s>0?10.98:-11.15,-.63,s>0?-1.05:1.4);
          boat.name='FishingBoat';boat.rotation.y=s>0?.13:-.6;boat.scale.setScalar(1.22);g.add(boat);
          oval(boat,0x713e2d,0,0,0,.93,.25,.37);
          oval(boat,s>0?0x256477:0xae4327,0,.124,0,.91,.171,.36);
          box(boat,0xffeac0,-.17,.42,0,.72,.51,.49);
          box(boat,0x254956,-.17,.53,.252,.58,.16,.012);
          box(boat,0x345158,-.17,.71,0,.89,.092,.65);
          box(boat,0x633d26,.28,.96,0,.045,1.64,.05);
          box(boat,0xe55938,.49,1.64,0,.4,.22,.022);
          movements.push(t=>{boat.rotation.z=.055*sin(t*1.9+s);boat.position.y=-.63+.035*sin(t*2+s)});
        }
      }else if(id===4){

        g.position.set(-6.62,0,3.45);
        const drift=batch(g,cube,57,()=>[rand()*4-2,rand()*2.35+.44,rand()*1.8-.8,.048,.012,.048,0xffc532,rand()*pi]);
        movements.push(t=>{drift.position.y=-.19+.17*cos(t);drift.rotation.y=.14*sin(t)});
      }else if(id===5){
        g.position.set(-4.45,0,5.82);g.scale.set(1.35,.87,1);g.rotation.y=-.19;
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
      const frame=id===3?g:new T.Group();frame.name='Stop_'+id;if(frame!==g)frame.add(g);frame.add(ground);frame.traverse(o=>o.userData.noRaycast=true);root.add(frame);
      return {g:frame,movements};
    }
    let grove;
    function plant(){
      if(grove){
        island.remove(grove);
        grove.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});
      }
      grove=F.plantGarden(island,index);
    }
    places[0]=build(0);plant();
    function apply(){
      for(const name of ['Garden_Leaves','Garden_Branches']){
        const part=island.getObjectByName(name);
        if(part)part.visible=false;
      }
      const roof=island.getObjectByName('M01_Wuyi');
      if(roof)roof.traverse(o=>{
        if(!o.isMesh||!o.material.name.startsWith('T03 Slate'))return;
        const m=o.material;
        if(!m.userData.tile)m.userData.tile=m.color.clone();
        m.color.copy(m.userData.tile);
        if(index===5)m.color.lerp(new T.Color(0xb5cddd).convertSRGBToLinear(),m.name.endsWith('1.0')?.15:.48);
      });
      const details=island.getObjectByName('M04C_Undergrowth');
      if(details)details.visible=index!==5;
      const leaves=island.getObjectByName('Garden_Leaves'),earth=island.getObjectByName('M04A_Earth');
      for(const [obj,palette] of [[leaves,[0xffffff,0xe2ffb7,0xbbead2,0xc5eee4,0xffb449,0xe0f3ff,0xd9f4b4]],
        [earth,[0xffffff,0xfff5bd,0xdbf6eb,0xfff2d2,0xffdea5,0xe8f4ff,0xfff8dd]]]){
        if(!obj)continue;
        if(!obj.userData.natural)obj.userData.natural=obj.material.color.clone();
        obj.material.color.copy(obj.userData.natural).multiply(new T.Color(palette[index]));
        if(obj===earth){
          const attr=obj.geometry.attributes.color;
          if(!attr)continue;
          if(!obj.userData.summer)obj.userData.summer=attr.array.slice();
          attr.array.set(obj.userData.summer);
          if(index===5){
            const pos=obj.geometry.attributes.position;
            for(let k=0;k<pos.count;k++){
              const x=pos.getX(k),z=pos.getZ(k);
              const a=Math.min(.86,Math.max(0,(Math.hypot(x,z)-2.6)*.24+.14*sin(x*4+cos(z*7))+.08*cos(z*6)));
              const offset=k*attr.itemSize,full=attr.normalized?(attr.array.BYTES_PER_ELEMENT===2?65535:255):1;
              for(let c=0;c<3;c++)attr.array[offset+c]=attr.array[offset+c]*(1-a)+a*full*[.68,.81,.92][c];
            }
          }
          attr.needsUpdate=true;
        }
      }
    }
    function visit(id){
      places[index].g.visible=false;
      index=id;
      island.userData.harbor=id===3;
      plant();
      island.userData.stop=id;if(!places[id])places[id]=build(id);places[id].g.visible=true;
      apply();
    }
    function identify(ray){
      const stop=places[index].g;
      // Only cast against this stop. Snow and drifting leaves are not landmarks.
      const hit=ray.intersectObjects(stop.children.filter(x=>x.visible),true).find(h=>
        !h.object.isInstancedMesh || h.object.parent.name==='Shuxi_Covered_Bridge');
      const under=name=>{for(let o=hit.object;o;o=o.parent)if(o.name===name)return true;return false};
      const feature=(zh,en,stamp)=>({type:'landmark',zh,en,stamp});
      // Background ridges should never borrow the active landmark's name.
      const backdrop=hit&&hit.object.name.startsWith('Ridge_');
      const house=island.getObjectByName('M01_Wuyi');
      const wall=house&&ray.intersectObject(house,true)[0];
      const limit=Math.min(wall?wall.distance:Infinity,hit&&!backdrop?hit.distance:Infinity);
      const trees=grove.userData.trees||[];
      const treeLabel=t=>feature(t.label[0]+'·'+['武义','开化','奉化','舟山','临安','杭州','诸暨'][index],t.label[1]);
      if(trees.length){
        const leaf=ray.intersectObjects(grove.children,false)[0];
        if(leaf&&leaf.distance<limit){
          const k=grove.children.indexOf(leaf.object);
          const owns=t=>leaf.faceIndex>=t.start[k]&&leaf.faceIndex<t.end[k];
          const t=trees.find(owns)||(grove.userData.plants||[]).find(owns);
          if(t)return treeLabel(t);
        }
        // Small gaps between leaves still belong to the canopy on touch screens.
        if(!leaf){
          let best=null,near=limit;
          for(const t of trees){
            const pt=ray.ray.intersectSphere(t.crown.clone().applyMatrix4(grove.matrixWorld),new T.Vector3());
            if(pt&&ray.ray.origin.distanceTo(pt)<near){near=ray.ray.origin.distanceTo(pt);best=t;}
          }
          if(best)return treeLabel(best);
        }
      }
      if(!hit||backdrop||hit.distance>limit)return null;
      if(index===6){
        if(under('Wupeng'))return feature('乌篷船·诸暨','Wūpéngchuán');
        if(under('Landing'))return feature('河埠头·诸暨','Riverside steps');
        return feature('浣纱江·诸暨','Huansha River');
      }
      if(index===0){
        if(under('Shuxi_Covered_Bridge'))return feature('熟溪廊桥·武义','Shuxi Bridge · 檐下木构取意延福寺','wuyi_shuxi');
        return feature('山溪·武义','Mountain brook');
      }
      if(index===1)return feature('台回山油菜花梯田·开化','Taihui Mountain · Kaihua');
      if(index===2){
        if(under('Fenghua_Rill'))return feature('山涧·奉化','Mountain stream');
        if(under('Cliff'))return feature('千丈岩峭壁·奉化','Qianzhangyan Cliff');
        if(under('Plunge_Pool'))return feature('瀑下清潭·奉化','Plunge pool');
        return under('Falls')?feature('千丈岩瀑布·奉化','Qianzhangyan Falls · Fenghua'):null;
      }
      if(index===3&&under('East_China_Sea')){
        const p=stop.worldToLocal(hit.point.clone());
        if(Math.pow(Math.abs(p.x)/9.35,3.6)+Math.pow(Math.abs(p.z)/8.52,3.6)<1)return null;
        return feature('东海·舟山','East China Sea');
      }
      if(index===3){
        if(under('FishingBoat'))return feature('沈家门渔船·舟山','Fishing boat');
        if(under('Shenjiamen_Pier'))return feature('沈家门渔港·舟山','Shenjiamen Harbour');
        return feature('海岛礁岸·舟山','Rocky coast');
      }
      if(index===4)return under('Zhinan_Pond')?feature('指南村山塘·临安','Zhinan Village · Lin’an'):null;
      if(under('Lake_Boat'))return feature('西湖小舟·杭州','West Lake boat');
      return under('Landmark_5')?feature('断桥残雪·杭州','Broken Bridge · Hangzhou'):feature('西湖·杭州','West Lake · Hangzhou');
    }
    return {visit,apply,identify,update(t,light,dusk){places[index].movements.forEach(move=>move(reduced?0:t,light,dusk))}};
  };
})(window.FSI,THREE);
