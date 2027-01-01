// One wood mesh and one folded foliage mesh per active garden. Rebuild only on travel.
(function(F,T){
  'use strict';
  const V=T.Vector3,pi=Math.PI,cos=Math.cos,sin=Math.sin;
  F.plantGarden=function(island,id){
    let seed=6501+id*73;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const choose=list=>list[Math.floor(rnd()*list.length)];
    const group=new T.Group();group.name='Seasonal_Grove';island.add(group);
    const wood={p:[],c:[],i:[]},green={p:[],c:[],i:[]},pigments=new Map();
    function vertex(g,p,col,k){
      if(!pigments.has(col))pigments.set(col,new T.Color(col).convertSRGBToLinear());
      const c=pigments.get(col);g.c.push(c.r*k,c.g*k,c.b*k);g.p.push(p.x,p.y,p.z);return g.p.length/3-1;
    }
    function shoot(a,angle,rise,len){
      return new V(a.x+len*cos(angle),a.y+rise,a.z+len*sin(angle));
    }
    function limb(a,b,r,s,col=0x74482d){
      const d=b.clone().sub(a).normalize(),u=new V(0,0,1).cross(d).normalize(),v=d.clone().cross(u);
      const n=r>.04?8:4,start=wood.p.length/3;
      for(let i=0;i<n;i++){
        const t=i*2*pi/n,w=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t));
        vertex(wood,a.clone().addScaledVector(w,r),col,.72+.18*cos(t));
        vertex(wood,b.clone().addScaledVector(w,s),col,1+.18*cos(t));
        const j=start+i*2,l=start+((i+1)%n)*2;wood.i.push(j,l,j+1,j+1,l,l+1);
      }
    }
    // Fold along a raised midrib, then taper toward a weighted tip.
    function blade(a,t,l,w,h,col,fold=.13){
      const mid=shoot(a,t,h*.58+l*fold,l*.47),tip=shoot(a,t,h,l);
      const b=vertex(green,a,col,.56),m=vertex(green,mid,col,1.08),e=vertex(green,tip,col,1.14);
      for(let j of [-1,1]){
        const k=vertex(green,shoot(mid,t+j*pi/2,-w*.43,w),col,j<0?.81:.97);
        green.i.push(b,k,m,m,k,e);
      }
    }
    function bloom(p,r,col,n=5){
      const a=rnd()*pi;
      for(let i=0;i<n;i++){
        const t=a+i*2*pi/n;
        const b=vertex(green,p,0xffbb3d,.88),m=vertex(green,shoot(p,t,r*.26,r*.97),col,1.12);
        const j=vertex(green,shoot(p,t-.53,r*.4,r*.72),col,.94);
        const k=vertex(green,shoot(p,t+.53,r*.45,r*.72),col,1.05);
        green.i.push(b,j,m,b,m,k);
      }
    }
    const winter=id===5,autumn=id===4,spring=id===1,coast=id===3;
    const foliage=[[0x386946,0x538340,0x739c48,0xa1b957],[0x83ae43,0xb1cd5c,0x67903d],[0x245639,0x377b4a,0x509959,0x95b756],
      [0x26594c,0x34705a,0x6a9a71],[0xb62d14,0xec6821,0xd64418,0xff9e26],[0x476953,0x70886d,0x41644e],[0x507331,0x8ebf52,0x5d9453]][id];
    const bark=winter?0x534441:0x79472c;
    // Keep the two merged draw calls. Triangle ranges preserve each tree's identity.
    const trees=group.userData.trees=[];
    function tree(x,z,size,kind){
      const start=[wood.i.length/3,green.i.length/3];
      let p=new V(x,-.075,z),nodes=[p],bend=rnd()*pi*2;
      for(let j=0;j<6;j++){
        const q=shoot(p,bend+j*.88,.48*size,(.1+rnd()*.14)*size);
        limb(p,q,(.195-.027*j)*size,(.17-.027*j)*size,bark);nodes.push(q);p=q;
      }
      for(let j=0;j<15;j++){
        const a=j*2.4+bend,H=2+Math.floor(j/4),b=nodes[H],r=(1.41-j*.049)*size;
        const fork=shoot(b,a,(.31+rnd()*.35)*size,.55*r);
        limb(b,fork,.077*size,.036*size,bark);
        for(let k=-1;k<=1;k++){
          const t=a+k*.85,end=shoot(fork,t,(.21+rnd()*.48)*size,r*.5);
          limb(fork,end,.04*size,.018*size,bark);
          if(winter)limb(fork.clone().add(new V(0,.044,0)),end.clone().add(new V(0,.03,0)),.032,.013,0xf0f6f9);
          for(let h=-1;h<=1;h++){
            const u=t+h*1.23,tip=shoot(end,u,size*(.08+rnd()*.35),size*.34);
            limb(end,tip,.017*size,.003,bark);
            if(winter&&kind!=='pine'){
              const bud=shoot(tip,u+.9,.12,.1);limb(tip,bud,.009,.002,bark);
              if(kind==='plum'&&rnd()<.45)bloom(bud,.077,choose([0xea6380,0xffd5d2,0xf59390]));
              continue;
            }
            if(kind==='willow'){
              let v=tip;
              const drop=Math.min(tip.y-.22,(.58+rnd()*1.29)*size);
              for(let n=1;n<=9;n++){
                const w=shoot(v,u,-drop/9,.065*(1-n/10));
                limb(v,w,.009,.006,0x788139);
                blade(w,u+(n%2?1:-1)*1.17,.12,.024,-.17,choose([0x659534,0x96ba3b,0xb4ce57]));
                v=w;
              }
              continue;
            }
            const pine=kind==='pine',cassia=kind==='cassia';
            for(let l=0;l<(pine?16:autumn?6:10);l++){
              const angle=u+l*2.4,p=end.clone().lerp(tip,.25+.75*rnd());
              const base=shoot(p,angle,rnd()*.14,.12*rnd());
              const color=kind==="maple"?choose([0xe6a22a,0xffce43,0xefaf21]):cassia?choose([0x425d22,0x617c31,0x939e39]):choose(foliage);
              const len=(.16+rnd()*.25)*size;
              if(autumn&&!cassia){
                for(let n=-1;n<=1;n++)blade(base,angle+n*.57,len*(n?.69:1),.046,.04-rnd()*.08,color);
              }else blade(base,angle,len,pine?.029:.086,(rnd()-.41)*.26,color);
              if(winter&&l%3===0)blade(base.clone().add(new V(0,.068,0)),angle,len,.094,.01,0xe8f3ff);
              if((spring||id===6)&&l%3===0)bloom(base,.107,choose([0xffb6b5,0xffd8d0,0xfff4d9]));
              if(cassia&&l%3===0)bloom(base,.084,0xffbf22,4);
            }
          }
        }
      }
      const key=kind==='broad'?(autumn?'red':spring?'blossom':'green'):kind;
      const labels={
        willow:['垂柳依水','垂柳 · Weeping willow'],
        peach:['桃花初绽','桃花 · Peach blossom'],
        cassia:['金桂飘香','桂花 · Sweet osmanthus'],
        red:['红枫似火','枫叶 · Red maple leaves'],
        maple:['金秋枫叶','枫叶 · Golden maple leaves'],
        plum:['雪中梅花','梅花 · Plum blossom'],
        pine:[winter?'松枝覆雪':'海岸青松','松树 · Pine'],
        blossom:['粉花满枝','Spring blossoms'],green:['山林绿荫','Woodland canopy']
      };
      trees.push({label:labels[key],start,end:[wood.i.length/3,green.i.length/3],
        crown:new T.Sphere(new V(x,size*2.44,z),1.12*size)});
    }
    if(id===6){
      tree(-6.66,2.74,1.09,'willow');
      tree(6.85,2.36,.84,'peach');
    }else{
    tree(id===2?-5.51:-7.52,id===2?-1.34:autumn?2.54:.34,autumn?1.27:id===2?.64:1.04,winter?'plum':coast?'pine':'broad');
    tree(autumn?7.44:1.75,autumn?-.88:-4.95,.94,autumn?'cassia':winter||coast?'pine':'broad');
    }
    if(winter||autumn)tree(autumn?1.75:6.19,-4.95,.86,winter?'plum':'maple');
    // The remaining plants share the same geometry buffers as the trees.
    const bedsByFace=group.userData.plants=[];
    let start=trees[trees.length-1].end;
    function mark(zh,en){
      const end=[wood.i.length/3,green.i.length/3];
      bedsByFace.push({label:[zh,en],start,end});start=end;
    }
    // Bamboo with individual nodes, branch whorls and narrow, pendulous leaves.
    for(let i=0;i<7;i++){
      let a=new V(-2.04+i*.37,0,-6.72+rnd()*.76),s=rnd()*6.28,step=.36+rnd()*.19;
      for(let j=0;j<9;j++){
        const b=shoot(a,s,step,.023+j*.012);
        limb(a,b,.056-j*.004,.053-j*.004,0x719049);
        limb(a,shoot(a,s,.043,0),.063-j*.004,.064-j*.004,0xa1ae67);
        if(j>2){
          const t=i+j*2.4,tip=shoot(b,t,.27,.68);limb(b,tip,.018,.004,0x65834b);
          for(let l=0;l<13;l++)blade(b.clone().lerp(tip,rnd()),t+(rnd()-.5)*2,.34+rnd()*.32,.044,-rnd()*.31,choose([0x467337,0x749342,0x99b15b]));
        }a=b;
      }
    }
    mark('竹林','Bamboo grove');
    const beds=[[-7.2,2.4],[-6.3,3.93],[-4.7,4.12],[-2.55,5.24],[-1.85,6.28],[1.66,5.74],
      [3.28,5.36],[5.76,3.44],[6.67,2.06],[7.46,.73],[7.31,-2.11],[-3.31,-1.63]];
    for(const [x,z] of beds){
      if(x<0&&z>3.9&&id!==3)continue;
      for(let j=0;j<9;j++){
        const p=shoot(new V(x,.019,z),rnd()*pi*2,0,rnd()*.62);
        for(let k=0;k<11;k++){
          const t=rnd()*pi*2;
          blade(p,t,.1+rnd()*.36,.018+rnd()*.032,.09+rnd()*.3,winter&&k%3===0?0xe2f1fa:choose([0x527b38,0x90ac47,0x7a9844]),.32);
        }
        mark(winter?'雪中青草':'庭院青草','Garden grass');
        if(winter||j%2)continue;
        const head=shoot(p,j,.38+rnd()*.24,.107);limb(p,head,.013,.008,0x709038);
        if(id===2||id===0){
          const color=choose([0x839bdc,0xb3bce9,0xe2dfef,0x8dbbd4]);
          for(let b=0;b<16;b++){
            const d=Math.sqrt(b/16);
            bloom(clusterPoint(head,b,d),.066,color,4);
          }
        }else bloom(head,.103,autumn?0xffb737:spring?0xffdb32:0xfff3d8,spring?4:6);
        if(id===2||id===0)mark('绣球花','Hydrangeas');
        else mark('庭院小花','Garden flowers');
      }
    }
    function clusterPoint(head,b,d){return shoot(head,b*2.4,.14*Math.sqrt(1-d*d),d*.157)}
    if(spring){
      for(let i=0;i<4;i++)for(let j=0;j<128;j++){
        const a=rnd()*pi*2,r=Math.sqrt(rnd())*.97;
        const p=new V(-4.48+.11*i+(2.54-i*.16)*r*cos(a),.18+.235*i,6.87-i*.81+.63*r*sin(a)+.16*cos(a*2)*r);
        const q=shoot(p,a,.18+rnd()*.14,.035);limb(p,q,.008,.005,0x81a13a);
        bloom(q,.165,choose([0xffe000,0xffed40,0xffc400]),4);
      }
    }
    if(spring)mark('油菜花','Rapeseed blossoms');
    // A curved stem supports two overlapping ray whorls and a spiralled seed head.
    const landings=[];
    function sunflower(x,z,h,azimuth,lift){
      const base=new V(x,.016,z),axis=new V(sin(azimuth),lift,cos(azimuth)).normalize();
      const side=new V(cos(azimuth),0,-sin(azimuth)),up=axis.clone().cross(side);
      const centre=new V(x+.1*h,h,z+.09),radius=.157*Math.sqrt(h);
      let prev=base;
      for(let i=1;i<=7;i++){
        const t=i/7,p=base.clone().lerp(centre,t).addScaledVector(axis,-.09*sin(pi*t));
        limb(prev,p,.021,.017,0x528135);prev=p;
        if(i===2||i===4||i===5){
          const a=i*2.37+azimuth,petiole=shoot(p,a,.087,.09);
          limb(p,petiole,.012,.009,0x618338);
          const leafTip=shoot(petiole,a,-.081,.34),spine=shoot(petiole,a,.048,.14);
          limb(petiole,spine,.008,.005,0xb2c266);
          for(let sign of [-1,1]){
            const edge=shoot(spine,a+sign*pi/2,-.05,.127);
            const root=vertex(green,petiole,0x688534,.8),mid=vertex(green,spine,0x9dbd4d,1);
            const outer=vertex(green,edge,0x5e8937,1),tip=vertex(green,leafTip,0x436733,1);
            const lobe=vertex(green,shoot(petiole,a+sign*1.53,-.013,.087),0x537b35,.94);
            green.i.push(root,lobe,mid,lobe,outer,mid,mid,outer,tip);
          }
        }
      }
      const at=(a,r,d)=>centre.clone().addScaledVector(side,radius*r*cos(a)).addScaledVector(up,radius*r*sin(a)).addScaledVector(axis,d*radius);
      for(let j=0;j<32;j++){
        const a=j*pi/8+(j>=16?.17:0),back=j<16,len=(back?1.88:1.64)+rnd()*.22;
        const c=back?0xe88b16:choose([0xffdd39,0xffc41d,0xffe15d]);
        const root=vertex(green,at(a,.72,-.05),0xe7890b,.9);
        const mid=vertex(green,at(a,1.37,back?-.04:.15),c,1.14);
        const tip=vertex(green,at(a+.035,len,back?-.35:.04),c,1.09);
        for(let s of [-1,1]){
          const edge=vertex(green,at(a+s*.164,1.36,back?-.17:.03),c,.94);
          const end=vertex(green,at(a+s*.097,len-.16,back?-.26:.07),c,1.12);
          green.i.push(root,mid,edge,mid,edge,end,mid,end,tip);
        }
      }
      const core=vertex(green,at(0,0,.31),0x4b2916,1);
      for(let j=0;j<24;j++){
        const a=j*pi/12;
        green.i.push(core,vertex(green,at(a,.96,.02),0x985119,1),vertex(green,at(a+pi/12,.96,.02),0x985119,1));
      }
      for(let j=1;j<=76;j++){
        const a=j*2.39996,r=.91*Math.sqrt(j/76),p=at(a,r,.34-.29*r);
        limb(p,p.clone().addScaledVector(axis,.009),.012,.007,choose([0x5d3216,0xb86318,0xe2a13b]));
      }
      landings.push({point:at(0,0,.6),axis,side});
    }
    if([0,2,3].includes(id)){
      sunflower(-6.26,3.66,1.22,.72,.31);
      sunflower(5.73,3.37,1.06,-.19,.52);
      sunflower(-6.82,3.23,.89,.21,-.07);
      sunflower(6.23,3.1,.76,.66,.07);
    }
    if(!landings.length&&!winter){
      for(const x of [-6.3,5.76]){
        const point=new V(x,spring&&x<0?1.32:.67,x<0?4.12:3.44);
        limb(new V(x,0,point.z),point,.012,.006,0x64823c);
        bloom(point,.124,spring?0xffd317:0xffc97f);
        point.y+=.078;landings.push({point,axis:new V(0,1,0),side:new V(1,0,0)});
      }
    }
    mark('庭院小花','Garden flowers');
    island.userData.landings=landings;
    for(const [g,name] of [[wood,'Branchwork'],[green,'Leaves_and_flowers']]){
      const geo=new T.BufferGeometry();
      for(const [key,values] of [['position',g.p],['color',g.c]])geo.setAttribute(key,new T.Float32BufferAttribute(values,3));
      geo.setIndex(g.i);geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.89}));
      mesh.name=name;mesh.userData.noRaycast=true;mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);
    }
    return group;
  };
})(window.FSI,THREE);
