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
    const sites=[[-7.3,1.2],[-6.7,1.55],[-5.89,1.24],[-5.74,2.48],[-5.56,3.26],
      [-2.2,5.65],[1.42,5.16],[1.76,5.41],[6.36,4.09],[6.8,1.1],[7.24,.62],
      [7.35,-2.1],[6.81,-3.36],[5.67,-4.08],[4.1,-4.21],[3.1,-3.72],[2.08,-2.24],[1.82,-1.86]];
    const moss=new T.MeshStandardMaterial({map:tex(4),alphaTest:.29,roughness:1});
    const turf=new T.MeshBasicMaterial({map:tex(9),transparent:true,depthWrite:false,opacity:.34,color:0x304927});
    const flat=new T.PlaneGeometry(1,1),patch=new T.Mesh(new T.SphereGeometry(1,16,8),moss);
    sites.forEach(([x,z],k)=>{
      const size=.56+random()*.41;
      const cushion=patch.clone();cushion.position.set(x,-.012,z);cushion.scale.set(.58*size,.115*size,.47*size);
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
    // Local +Z points toward the head. Mirrored forewings lead the hindwings in flight.
    const butterflies=[],V=T.Vector3;
    const ink=new T.MeshStandardMaterial({color:0x38272a,roughness:.8});
    const antenna=new T.TubeGeometry(new T.QuadraticBezierCurve3(
      new V(0,.008,.052),new V(.014,.078,.092),new V(.061,.054,.128)),8,.0038,4,false);
    const bead=new T.SphereGeometry(1,10,7);
    function wingGeometry(hind,blue){
      const pos=[],color=[],ids=[];
      function point(x,y,z,tint){
        pos.push(x,y,z);const c=new T.Color(tint).convertSRGBToLinear();color.push(c.r,c.g,c.b);
        return pos.length/3-1;
      }
      const base=hind?-.022:.012,interior=blue?(hind?0x49a8bf:0x99e5df):(hind?0xe98019:0xffc333);
      const outline=hind?[[.042,.011],[.147,.011],[.204,-.041],[.192,-.095],[.15,-.138],[.075,-.136],[.023,-.071]]:
        [[.04,.0],[.18,-.007],[.253,.06],[.291,.146],[.263,.182],[.156,.156],[.04,.077]];
      function fan(points,height,col){
        const m=point(.014,height,base,col);
        for(let i=0;i<points.length-1;i++){
          const [x,z]=points[i],[u,v]=points[i+1];
          ids.push(m,point(x,height,z,col),point(u,height,v,col));
        }
      }
      fan(outline,0,0x28242f);
      for(const sign of [-1,1]){
        for(let j=0;j<outline.length-1;j++){
          const [x,z]=outline[j],[u,v]=outline[j+1],factor=j===3?.69:.83;
          const p=(f,r)=>[(x*(1-f)+u*f)*r,base+(z*(1-f)+v*f-base)*r];
          fan([p(.07,factor),p(.52,factor+.042),p(.94,factor)],sign*.0015,interior);
          if(j>0&&j<5){
            const [sx,sz]=p(.5,.94),o=point(sx,sign*.003,sz,0xfff4d2);
            for(let n=0;n<7;n++){
              const dot=k=>point(sx+.009*cos(k*2*pi/7),sign*.003,sz+.009*sin(k*2*pi/7),0xfff4d2);
              ids.push(o,dot(n),dot(n+1));
            }
          }
        }
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(color,3));
      geometry.setIndex(ids);geometry.computeVertexNormals();return geometry;
    }
    const wingMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74});
    for(let i=0;i<2;i++){
      const pivot=new T.Group(),wings=[];pivot.name='Butterfly_'+i;group.add(pivot);
      mesh(pivot,bead,ink,0,0,0).scale.set(.019,.019,.104);
      mesh(pivot,bead,ink,0,.009,.073).scale.setScalar(.026);
      for(const side of [-1,1])mesh(pivot,antenna,ink,0,0,0).scale.x=side;
      for(const hind of [true,false]){
        const geometry=wingGeometry(hind,i===1);
        for(const side of [-1,1]){
          const part=mesh(pivot,geometry,wingMat,0,hind?-.004:.004,0);
          part.scale.x=side;wings.push({part,side,hind});
        }
      }
      butterflies.push({pivot,wings,pose:new T.Quaternion(),flight:new T.Quaternion()});
    }
    const upAxis=new V(0,1,0),rotation=new T.Euler(),offset=new V();
    function flutter(t){
      butterflies.forEach(({pivot,wings,pose,flight},i)=>{
        const flower=island.userData.landings?.[i];
        pivot.visible=!!flower;if(!flower)return;
        const age=reduced?0:(t+i*4.64)%(10.7+i*1.29);
        const f=Math.max(0,(age-3)/(7.7+i*1.29)),a=2*pi*f;
        const airborne=sin(a*.5)**2,flap=Math.min(1,airborne*12);
        const s=i?-1:1;
        offset.set(s*(1.15*sin(a)+.53*sin(2*a)),.91+.18*sin(3*a+i),.79*cos(a)-.45);
        pivot.position.copy(flower.point).addScaledVector(offset,airborne);
        pose.setFromUnitVectors(upAxis,flower.axis);
        flight.setFromEuler(rotation.set(-.15,s*1.4*cos(a),.26*sin(a),'YXZ'));
        pivot.quaternion.copy(pose).slerp(flight,flap);
        for(const {part,side,hind} of wings){
          const beat=.49+.81*sin(t*(i?30:34)-(hind?.36:0));
          part.rotation.z=side*((1-flap)*(1.07+.19*sin(2*t+i))+flap*beat);
        }
      });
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
      flutter(t);
    };
  };
})(window.FSI,THREE);
