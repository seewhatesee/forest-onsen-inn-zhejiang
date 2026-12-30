// A hand-shaped relief for the travel menu. Coordinates and elevations are illustrative.
(function(F,T){
  'use strict';
  const places=[
    ['武义','主店','温泉山居','石径穿过院子，竹影落在泉水里。',119.82,28.90,'#c57c47'],
    ['开化','春','台回山花田','沿着山坡找一找，油菜花开成了几层？',118.26,29.16,'#edbd30'],
    ['奉化','夏','千丈岩飞瀑','水从岩壁落下，潭边飘起细细的水雾。',121.23,29.69,'#349b9b'],
    ['舟山','夏','沈家门渔港','木栈桥边，渔船随着水面轻轻摇晃。',122.30,29.95,'#417caa'],
    ['临安','秋','指南村秋色','枫叶转红，庭院里的金桂开了。',119.60,30.36,'#c45230'],
    ['杭州','冬','断桥残雪','桥面一半留雪，一半露出湿润的石色。',120.15,30.26,'#88afd0']
  ];
  // Generalised coastline, Hangzhou Bay and the Zhoushan archipelago.
  const shore=[[118.03,29.19],[118.19,29.42],[118.44,29.48],[118.50,29.64],[118.86,29.95],[118.85,30.15],[118.99,30.35],[119.3,30.30],[119.41,30.51],[119.24,30.61],[119.52,30.9],[119.68,31.16],[119.98,30.96],[120.31,30.93],[120.52,31.03],[120.73,30.97],[120.92,31.02],[121.0,30.82],[121.27,30.70],[121.14,30.57],[120.84,30.43],[120.46,30.37],[120.27,30.22],[120.61,30.12],[120.83,30.14],[121.14,30.31],[121.46,30.37],[121.57,30.18],[121.73,29.98],[122.01,29.9],[121.88,29.72],[121.50,29.55],[121.80,29.57],[121.98,29.45],[121.93,29.22],[121.69,29.13],[121.59,29.27],[121.48,29.12],[121.78,28.86],[121.51,28.70],[121.61,28.52],[121.59,28.26],[121.37,28.36],[121.14,28.34],[121.21,28.18],[120.85,27.99],[120.84,27.82],[120.6,27.57],[120.66,27.36],[120.40,27.14],[120.2,27.31],[119.98,27.32],[119.78,27.30],[119.64,27.57],[119.35,27.72],[119.12,27.62],[118.87,27.83],[118.72,28.15],[118.42,28.29],[118.45,28.52],[118.19,28.71],[118.14,28.97]];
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
            const pigment=tint.multiplyScalar(.75+.31*n.y-.23*n.x+.16*n.z).getStyle();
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
    stage.prepend(renderer.domElement);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    const scene=new T.Scene(),cam=new T.OrthographicCamera(-3,3,3,-3,.1,60);
    const project=([lon,lat])=>[(lon-120.2)*.89,lat-29.15];
    const outline=shore.map(project), shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
    function part(geo,color,x,y,z){
      const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.86,side:T.DoubleSide}));
      obj.position.set(x,y,z);scene.add(obj);return obj;
    }
    const base=part(new T.ExtrudeGeometry(shape,{depth:.14,bevelSize:.016,bevelThickness:.018,bevelSegments:2}),0xb28d5a,0,-.17,0);
    base.rotation.x=-Math.PI/2;
    const green=part(new T.ShapeGeometry(shape),0xa5b875,0,0,0);green.rotation.x=-Math.PI/2;
    const inside=(x,y)=>{
      let yes=false;
      for(let i=0,j=outline.length-1;i<outline.length;j=i++){
        const [a,b]=outline[i],[c,d]=outline[j];
        if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes;
      }
      return yes;
    };
    function height(x,y){
      const hill=(a,b,w,h)=>Math.exp(-(((x-a)/w)**2+((y-b)/h)**2));
      const range=.5*hill(-.55,-1.22,1.12,.75)+.32*hill(-1.38,.52,.7,.83)+.32*hill(.73,-.34,.49,.94)+.31*hill(-.68,1.08,.5,.4);
      return .014+range*(.76+.16*Math.cos(16*(x-y)+Math.sin(y*7))+.09*Math.sin(27*x+6*y)+.055*Math.sin(53*y));
    }
    const grid=new T.PlaneGeometry(4.4,4.4,136,136),p=grid.attributes.position,colors=[],ids=[],valid=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=height(x,y);
      valid.push(inside(x,y));p.setZ(i,z);
      const c=new T.Color(0xc2d588).lerp(new T.Color(0x377a58),Math.min(1,z*3.6));
      c.lerp(new T.Color(0x95b787),Math.max(0,(z-.34)*4));colors.push(c.r,c.g,c.b);
    }
    const indices=grid.index.array;
    for(let i=0;i<indices.length;i+=3){
      const tri=indices.slice(i,i+3);if(tri.every(k=>valid[k]))ids.push(...tri);
    }
    grid.setIndex(ids);grid.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    grid.computeVertexNormals();
    const land=part(grid,0xffffff,0,0,0);land.material.vertexColors=true;land.rotation.x=-Math.PI/2;
    [[122.10,30.03,.26,.097],[122.32,29.97,.083,.065],[122.19,30.28,.076,.09],[122.41,30.50,.045,.05],[122.54,30.71,.03,.025],[121.16,27.84,.057,.028],[121.2,27.48,.023,.027]].forEach(([a,b,w,h])=>{
      const [x,y]=project([a,b]);part(new T.SphereGeometry(1,12,8),0x87aa67,x,-.02,-y).scale.set(w,.078,h);
    });
    const markers=places.map(([, , , ,a,b,color])=>{
      const [x,y]=project([a,b]),z=height(x,y);
      part(new T.CylinderGeometry(.011,.014,.16,8),0xffebac,x,z+.08,-y);
      return part(new T.SphereGeometry(.048,16,10),color,x,z+.16,-y);
    });
    scene.add(new T.HemisphereLight(0xfff9e9,0x89b6ad,1.08));
    const sun=new T.DirectionalLight(0xffedbf,1.23);sun.position.set(-4,5,3);scene.add(sun);
    return tilt=>{
      const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
      renderer.setSize(w,h,false);
      const scale=Math.min(w/5.32,h/4.65);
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
  F.openAtlas=function(world,pause){
    const $=id=>document.getElementById(id),dialog=$('journey'),stage=$('terrain'),entry=$('atlas-open');
    let active=0,chosen=0,draw;
    const preview=!world;
    if(preview)$('arrive').hidden=true;
    function select(i){
      chosen=i;
      pins.forEach((pin,j)=>pin.setAttribute('aria-pressed',String(i===j)));
      const [city,season,title,story]=places[i];
      $('destination').textContent=season+' · '+city+' · '+title;
      $('description').textContent=story;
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
      }
    }
    $('arrive').onclick=()=>{travel();dialog.close()};
    const stop=new URLSearchParams(window.location && window.location.search || '').get('stop');
    const start=['wuyi','kaihua','fenghua','zhoushan','linan','hangzhou'].indexOf(stop);
    if(preview)entry.onclick();
    if(start>0){
      select(start);
      if(!preview)travel();
    }
  };
})(window.FSI,THREE);
