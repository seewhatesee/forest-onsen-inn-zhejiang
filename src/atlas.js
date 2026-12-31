// Sampled elevation. Vertical scale exaggerated and travel stops approximate.
(function(F,T){
  'use strict';
  const places=[
    ['武义','主店','温泉山居','溪上小廊桥取意熟溪桥，檐下木构借鉴延福寺。',119.82,28.90,'#c57c47'],
    ['开化','春','台回山花田','沿着山坡找一找，油菜花开成了几层？',118.26,29.16,'#edbd30'],
    ['奉化','夏','千丈岩瀑布','水从岩壁落下，潭边飘起细细的水雾。',121.23,29.69,'#349b9b'],
    ['舟山','夏','沈家门渔港','木栈桥边，渔船随着水面轻轻摇晃。',122.30,29.95,'#417caa'],
    ['临安','秋','指南村秋色','枫叶转红，庭院里的金桂开了。',119.60,30.36,'#c45230'],
    ['杭州','冬','断桥残雪','桥面一半留雪，一半露出湿润的石色。',120.15,30.26,'#88afd0']
  ];
  // Project the same mesh onto canvas when a second GPU context is unavailable.
  function paperRenderer(){
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    let ratio=1;
    return {domElement:canvas,setPixelRatio(v){ratio=v},
      setSize(w,h){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)},
      render(scene,cam){
        cam.updateMatrixWorld();scene.updateMatrixWorld();
        const w=canvas.width/2,h=canvas.height/2,faces=[];
        scene.traverse(m=>{
          if(!m.isMesh)return;
          const {position:p,color:colors}=m.geometry.attributes;
          const v=[],ids=m.geometry.index?.array;
          for(let i=0;i<p.count;i++){
            const point=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
            const q=point.clone().project(cam);v.push([w*(1+q.x),h*(1-q.y),q.z,point]);
          }
          const end=ids?ids.length:p.count;
          for(let i=0;i<end;i+=3){
            const j=ids?ids[i]:i,a=v[j],b=v[ids?ids[i+1]:i+1],c=v[ids?ids[i+2]:i+2];
            if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0)continue;
            const n=new T.Triangle(a[3],b[3],c[3]).getNormal(new T.Vector3());
            const tint=colors?new T.Color().fromBufferAttribute(colors,j):m.material.color.clone();
            const pigment=tint.multiplyScalar(.68+.29*n.y-.16*n.x+.11*n.z).convertLinearToSRGB().getStyle();
            const layer=m.geometry.type==="ExtrudeGeometry"?4:m.geometry.type==="ShapeGeometry"?2:0;
            faces.push([a,b,c,pigment,layer+a[2]+b[2]+c[2]]);
          }
        });
        ctx.clearRect(0,0,2*w,2*h);ctx.lineWidth=.72;
        faces.sort((a,b)=>b[4]-a[4]);
        for(const [a,b,c,col] of faces){
          ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();
          ctx.fillStyle=ctx.strokeStyle=col;ctx.fill();ctx.stroke();
        }
      }};
  }
  function relief(stage,pins,preview){
    let renderer;
    try{renderer=preview?paperRenderer():new T.WebGLRenderer({alpha:true,antialias:true})}
    catch(e){renderer=paperRenderer()}
    renderer.outputEncoding=T.sRGBEncoding;
    stage.prepend(renderer.domElement);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    const scene=new T.Scene(),cam=new T.OrthographicCamera(-3,3,3,-3,.1,60);
    const project=([lon,lat])=>[(lon-120.2)*.89,lat-29.15];
    function part(geo,color,x,y,z){
      const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness:.86,side:T.DoubleSide}));
      obj.position.set(x,y,z);scene.add(obj);return obj;
    }
    const dem=F.relief,cols=231,rows=209;
    const locate=(a,b)=>Math.round((a-117.7)*40)+cols*Math.round((31.75-b)*40);
    // Smooth elevation within the land mask. Never average a narrow island with open sea.
    const levels=new Float32Array(dem.length);
    for(let i=0;i<dem.length;i++){
      if(!dem.charCodeAt(i))continue;
      let sum=0,total=0;
      for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
        const v=dem.charCodeAt(i+y*cols+x);
        if(!v)continue;
        const weight=(3-Math.abs(y))*(3-Math.abs(x));
        sum+=v*weight;total+=weight;
      }
      levels[i]=.23*dem.charCodeAt(i)+.77*sum/total;
    }
    function height(i){return .008+Math.pow((levels[i]||0)/240,1.9)*.265}
    const points=[],colors=[],ids=[],walls=[],edge=new Map();
    const color=new T.Color(),palette=[0xe9dfb2,0xc8d8a7,0x95bb92,0x639b83,0x48796a,0x809975,0xd7c391].map(c=>new T.Color(c).convertSRGBToLinear());
    function tri(a,b,c){
      if(![a,b,c].every(i=>dem.charCodeAt(i)))return;
      ids.push(a,b,c);
      for(const [j,k] of [[a,b],[b,c],[c,a]]){
        const key=Math.min(j,k)*50000+Math.max(j,k);
        if(!edge.delete(key))edge.set(key,[j,k]);
      }
    }
    for(let i=0;i<dem.length;i++){
      const u=i%cols,v=Math.floor(i/cols),[x,y]=project([117.7+u/40,31.75-v/40]);
      points.push(x,y,height(i));
      const level=Math.min(5.99,levels[i]/36),j=Math.floor(level);
      color.copy(palette[j]).lerp(palette[j+1],level-j);
      colors.push(color.r,color.g,color.b);
      if(u&&v){tri(i-cols-1,i-1,i-cols);tri(i-1,i,i-cols)}
    }
    // Round the perimeter along connected shore segments, keeping shared vertices watertight.
    const around=new Map();
    for(const [a,b] of edge.values()){
      if(!around.has(a))around.set(a,[]);
      if(!around.has(b))around.set(b,[]);
      around.get(a).push(b);around.get(b).push(a);
    }
    for(let pass=0;pass<3;pass++){
      const prev=points.slice();
      for(const [a,n] of around){
        if(n.length!==2)continue;
        for(let k=0;k<3;k++)points[a*3+k]=.64*prev[a*3+k]+.18*(prev[n[0]*3+k]+prev[n[1]*3+k]);
      }
    }
    const sides=[];
    for(const [a,b] of edge.values()){
      const A=points.slice(3*a,3*a+3),B=points.slice(3*b,3*b+3);
      const C=[A[0],A[1],-.026],D=[B[0],B[1],-.026];
      walls.push(...A,...C,...B,...C,...D,...B);
      const top=[.56,.48,.32],base=[.16,.24,.19];
      sides.push(...top,...base,...top,...base,...base,...top);
    }
    function mesh(coords,shade){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      if(!shade)geo.setIndex(ids);
      geo.setAttribute('color',new T.Float32BufferAttribute(shade?sides:colors,3))
      geo.computeVertexNormals();
      const m=part(geo,0xffffff,0,0,0);m.material.vertexColors=true;m.rotation.x=-Math.PI/2;
    }
    mesh(points);mesh(walls,true);
    const markers=places.map(([, , , ,a,b,color])=>{
      const [x,y]=project([a,b]),z=height(locate(a,b));
      part(new T.CylinderGeometry(.008,.010,.11,8),0xffebac,x,z+.055,-y);
      part(new T.CylinderGeometry(.058,.058,.012,24),0xf6de99,x,z+.101,-y);
      return part(new T.SphereGeometry(.041,20,14),color,x,z+.132,-y);
    });
    scene.add(new T.HemisphereLight(0xfffdfa,0xc1d6df,.84));
    const sun=new T.DirectionalLight(0xffefdb,.48);sun.position.set(-4,5,3);scene.add(sun);
    return tilt=>{
      const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
      renderer.setSize(w,h,false);
      const scale=Math.min(w/5.54,h/4.96);
      cam.left=-(cam.right=w/scale/2);cam.bottom=-(cam.top=h/scale/2);
      cam.position.set(0,10,tilt/10);cam.lookAt(0,0,0);cam.updateProjectionMatrix();renderer.render(scene,cam);
      const occupied=[];
      markers.forEach((m,i)=>{
        const pos=m.position.clone().project(cam),pin=pins[i],half=pin.offsetWidth/2;
        const px=w*(pos.x+1)/2,py=h*(1-pos.y)/2;
        const idealX=px+(i===4?-29:i===5?29:0),idealY=py+(i===2||i===5?24:-22);
        let x=px,y=py,best=Infinity;
        // Place the closest non-overlapping label; keep its anchor on the actual pin.
        for(let a=half+1;a<=w-half;a+=4)for(let b=17;b<=h-16;b+=4){
          const score=(a-idealX)**2+(b-idealY)**2;
          if(score>=best || occupied.some(([u,v,l])=>Math.abs(u-a)<l+half+4&&Math.abs(v-b)<34))continue;
          x=a;y=b;best=score;
        }
        const line=pin.leader;
        line.style.left=px+'px';line.style.top=py+'px';
        line.style.width=Math.hypot(x-px,y-py)+'px';
        line.style.transform='rotate('+Math.atan2(y-py,x-px)+'rad)';
        pin.style.left=x+'px';pin.style.top=y+'px';occupied.push([x,y,half]);
      });
    };
  }
  F.openAtlas=function(world,pause,onVisit,getDay){
    const $=id=>document.getElementById(id),dialog=$('journey'),stage=$('terrain'),entry=$('atlas-open');
    let active=0,chosen=0,draw;
    const preview=!world;
    if(preview)$('arrive').hidden=true;
    function select(i){
      chosen=i;
      pins.forEach((pin,j)=>pin.setAttribute('aria-pressed',String(i===j)));
      const [city,season,title,story]=places[i];
      $('destination').textContent=season+' · '+city+' · '+title;
      const tastes=F.menuAt?F.menuAt(i,getDay?getDay():1).filter(d=>d.city||d.season).map(d=>d.zh):[];
      $('description').textContent=story+(tastes.length?' 今日特色 '+tastes.join('、')+'。':'');
      $('arrive').textContent=i===active?'返回小店':'前往'+city;
    }
    const pins=places.map(([city,season,,,,color],i)=>{
      const pin=document.createElement('button');pin.className='pin';pin.style.setProperty('--season',color);
      pin.textContent=season+' · '+city;pin.onclick=()=>select(i);
      pin.leader=document.createElement('i');pin.leader.className='leader';
      stage.appendChild(pin.leader);stage.appendChild(pin);return pin;
    });
    function resize(){if(dialog.open&&draw)draw(+$('angle').value)}
    entry.onclick=()=>{
      dialog.showModal();pause(true);select(active);
      if(!draw){
        try{draw=relief(stage,pins,preview)}catch(e){stage.classList.add('no-gl');console.warn('Map fallback',e)}
      }
      resize();
    };

    $('angle').oninput=resize;window.addEventListener('resize',resize);
    dialog.onclose=()=>pause(false);
    $('leave-map').onclick=()=>dialog.close();
    function travel(){
      if(chosen!==active){
        world.visit(chosen);
        active=chosen;
        F.CONFIG.shop.locality=places[active][0];
        entry.textContent='浙地四时 · '+places[active][0];
        world.lens.select(0);
        if(document.querySelector)document.querySelector('.fsi-scenery[aria-expanded="true"]')?.click();
      }
      if(onVisit)onVisit(active);
    }
    $('arrive').onclick=()=>{travel();dialog.close()};
    const stop=new URLSearchParams(window.location && window.location.search || '').get('stop');
    const start=['wuyi','kaihua','fenghua','zhoushan','linan','hangzhou'].indexOf(stop);
    if(preview)entry.onclick();
    if(start>0){
      select(start);
      if(!preview)travel();
    }else if(!preview&&onVisit)onVisit(0);
  };
})(window.FSI,THREE);
