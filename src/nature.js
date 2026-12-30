// Wuyi garden. All dimensions are in the shared courtyard frame.
(function(F,T){
  'use strict';
  const loader=new T.TextureLoader(), cache={};
  function tex(i){
    if(!cache[i]){
      const m=loader.load('assets/textures/T'+String(i).padStart(2,'0')+'.png');
      if(i!==6)m.encoding=T.sRGBEncoding;
      if([4,6,7,11].includes(i))m.wrapS=m.wrapT=T.RepeatWrapping;
      cache[i]=m;
    }
    return cache[i];
  }
  F.fabric=tex;
  F.gardenDetails=function(env){
    const {island,onsen,waterMat,steamMat,clouds,seaBaseMat,seaRippleMat,foamMat,sunPathMat,scene}=env;
    const group=new T.Group();group.name='M04C_Undergrowth';island.add(group);
    const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seed=771;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const pi=Math.PI, sin=Math.sin, cos=Math.cos;
    function mesh(parent,geometry,material,x,y,z){
      const obj=new T.Mesh(geometry,material);
      obj.position.set(x,y,z);obj.userData.noRaycast=true;parent.add(obj);return obj;
    }
    function decal(parent,map,w,h,x,y,z,opacity){
      const o=mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
        map,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
      }),x,y,z);
      o.rotation.x=-pi/2;return o;
    }
    // Folded leaflets and curved rachises share one vertex-coloured mesh.
    const pts=[],colors=[];
    function tri(a,b,c,col){
      pts.push(...a,...b,...c);
      for(const light of [.64,1,.91])colors.push(col.r*light,col.g*light,col.b*light);
    }
    function leaf(p,theta,length,rise,width,color){
      const x=cos(theta),z=sin(theta),d=length*.44;
      const mid=[p[0]+x*d,p[1]+rise*.6+length*.16,p[2]+z*d];
      const tip=[p[0]+x*length,p[1]+rise,p[2]+z*length];
      for(const sign of [-1,1]){
        const edge=[mid[0]+sign*z*width,mid[1]-width*.38,mid[2]-sign*x*width];
        tri(p,edge,mid,color);tri(mid,edge,tip,color);
      }
    }
    const greens=[0x729e43,0x507b38,0xb1c969,0x487352,0x9ab959].map(c=>new T.Color(c).convertSRGBToLinear());
    const sites=[[-7.3,1.2],[-6.7,1.55],[-5.89,1.24],[-4.7,3.5],[-4.4,3.95],
      [-2.2,5.65],[1.42,5.16],[1.76,5.41],[4.68,3.46],[6.8,1.1],[7.24,.62],
      [7.35,-2.1],[6.81,-3.36],[5.67,-4.08],[4.1,-4.21],[3.1,-3.72],[2.08,-2.24],[1.82,-1.86]];
    const moss=new T.MeshStandardMaterial({map:tex(4),alphaTest:.29,roughness:1});
    const turf=new T.MeshBasicMaterial({map:tex(9),transparent:true,depthWrite:false,opacity:.34,color:0x304927});
    const flat=new T.PlaneGeometry(1,1),patch=new T.Mesh(new T.SphereGeometry(1,16,8),moss);
    sites.forEach(([x,z],k)=>{
      const size=.56+random()*.41;
      const cushion=patch.clone();cushion.position.set(x,.027,z);cushion.scale.set(.58*size,.115*size,.47*size);
      cushion.rotation.y=k;cushion.receiveShadow=true;group.add(cushion);
      if(k%3===0){
        const shade=mesh(group,flat,turf,x,.026,z);shade.scale.set(1.35,.96,1);shade.rotation.set(-pi/2,0,k);
      }
      for(let j=0;j<7;j++){
        const a=2.4*j+k,L=size*(.38+random()*.34),H=.25+random()*.32;
        const at=t=>[x+L*t*cos(a),.06+H*sin(t*2.22),z+L*t*sin(a)];
        const col=greens[(k+j)%5];
        if(k%2){leaf(at(0),a,L,H*.9,.068,col);continue;}
        for(let m=1;m<=8;m++){
          const t=m/8,p=at(t),prev=at(t-.125);
          const edge=[p[0]+.009*sin(a),p[1],p[2]-.009*cos(a)];
          tri(prev,p,edge,col);
          for(const s of [-1,1])leaf(p,a+s*1.02,L*(.29-.19*t),.035,.022*(1.2-t*.62),col);
        }
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    const ferns=mesh(group,geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.91}),0,0,0);
    ferns.receiveShadow=true;
    const butterflies=[];
    for(const [x,z] of [[-5,1.7],[5.8,2.7]]){
      const pivot=new T.Group();group.add(pivot);
      const shape=new T.Shape();shape.moveTo(0,0);shape.bezierCurveTo(.15,.2,.24,.05,.106,-.02);
      shape.bezierCurveTo(.16,-.14,.03,-.14,0,0);
      const g=new T.ShapeGeometry(shape),mat=new T.MeshStandardMaterial({color:x<0?0xffd374:0xfff5d9,side:T.DoubleSide});
      const wings=[-1,1].map(s=>{let w=mesh(pivot,g,mat,0,0,0);w.scale.x=s;return w});
      butterflies.push({pivot,wings,x,z});
    }
    // Water normal field, caustics, steam and individual wakes.
    const normal=tex(6);normal.repeat.set(2.3,2.3);
    waterMat.normalMap=normal;waterMat.normalScale.set(.34,.32);waterMat.shininess=64;
    waterMat.depthWrite=false;waterMat.needsUpdate=true;
    const caustic=mesh(onsen,new T.CircleGeometry(1.78,48),new T.MeshBasicMaterial({
      transparent:true,depthWrite:false,map:tex(7),opacity:.55,blending:T.AdditiveBlending
    }),0,.314,0);
    caustic.rotation.x=-pi/2;caustic.renderOrder=2;
    const poolLight=decal(onsen,tex(13),1.24,2.69,-.52,.315,0,.12);
    poolLight.renderOrder=3;
    const wakes=[0,1,2].map(()=>{
      const wake=decal(onsen,tex(12),1,1,0,.319,0,.55);wake.renderOrder=4;wake.visible=false;return wake;
    });
    steamMat.map=tex(14);steamMat.needsUpdate=true;
    seaBaseMat.normalMap=normal;seaBaseMat.needsUpdate=true;
    seaRippleMat.map=tex(7);foamMat.map=tex(12);sunPathMat.map=tex(13);
    clouds.forEach(({group:g})=>{
      const cloud=new T.Sprite(new T.SpriteMaterial({map:tex(8),opacity:.76,transparent:true,depthWrite:false,fog:false}));
      cloud.scale.set(10,4.4,1);g.children.forEach(o=>o.visible=false);g.add(cloud);
    });
    const edge=new T.DirectionalLight(0xffd4a0,.38);edge.position.set(-6,7,-9);scene.add(edge);
    return function(t,bathers,dusk,sun){
      if(reduced)t=0;
      edge.intensity=.18*sun+.26*dusk;
      normal.offset.set(.017*t%1,.025*t%1);
      caustic.rotation.z=.05*sin(.6*t);caustic.material.opacity=.42+.11*sin(1.8*t);
      poolLight.material.opacity=.12+.61*dusk;
      wakes.forEach(w=>w.visible=false);
      bathers.forEach(b=>{
        const phase=t*.77+b.slot*2.13,breath=Math.pow(Math.max(0,cos(phase)),6);
        b.root.rotation.y=.35-b.root.position.x*.36+.16*sin(phase);
        b.root.rotation.x=.095*breath;
        b.root.position.y-=.051*breath;
        const w=wakes[b.slot],r=(t*.42+b.slot/3)%1;
        w.visible=true;w.position.x=b.root.position.x;w.position.z=b.root.position.z;
        w.scale.set(1.01+r*.65,.86+r*.56,1);w.material.opacity=.65*(1-r);
      });
      butterflies.forEach(({pivot,wings,x,z},i)=>{
        const p=t*.67+i*4;
        pivot.position.set(x+.45*cos(p),.76+.21*sin(2*p),z+.38*sin(p));pivot.rotation.y=-p;
        wings.forEach((w,k)=>w.rotation.y=(k?1:-1)*(.72+.57*sin(18*t)));
      });
    };
  };
})(window.FSI,THREE);
