(function (FSI) {
  'use strict';
  // Wuyi year-round game roster. Weights are design choices, not population estimates.
  const list = [
    ['B01_Bulbul','白头鹎','Light-vented Bulbul','Pycnonotus sinensis','看眼睛后面，宽宽的白纹一直延伸到后脑。','Look for the white stripe behind my eyes.'],
    ['B02_TreeSparrow','麻雀','Eurasian Tree Sparrow','Passer montanus','我的头顶是栗色的，两边的白脸颊上各有一块黑斑。','I have a brown cap and a black spot on each cheek.'],
    ['B03_ChineseBlackbird','乌鸫','Chinese Blackbird','Turdus mandarinus','这是一只成年雄鸟。看看它橙黄色的喙和眼睛周围的细圈。','I have a bright orange-yellow bill and a thin ring around my eyes.']
  ];
  FSI.Birds = function (world, pause, blocked) {
    if (!world || !THREE.GLTFLoader) return null;
    const key='fsi.wuyi.birds.v1', counts={}, birds=[], loader=new THREE.GLTFLoader();
    let saved=true, active=null, elapsed=0, turn=0, current=null, view=null, frameId, drag=null;
    try {
      const old=JSON.parse(localStorage.getItem(key)||'{}');
      list.forEach(([id])=>{if(old && Number.isSafeInteger(old[id]) && old[id]>0) counts[id]=old[id];});
    } catch(e){ saved=false; }
    function element(tag,id){
      const el=document.createElement(tag); el.id=id; document.body.appendChild(el); return el;
    }
    const book=element('button','bird-book'), hit=element('button','bird-target'), guide=element('dialog','bird-guide');
    hit.hidden=true; hit.className='bird-hit'; guide.setAttribute('aria-label','武义飞鸟图鉴');
    function total(){return list.filter(([id])=>counts[id]).length;}
    function label(){book.textContent='飞鸟图鉴 '+total()+'/3';}
    label();
    function stopView(){
      cancelAnimationFrame(frameId);drag=null;
      if(view && view.model){view.scene.remove(view.model);view.model=null;}
    }
    function open(title){
      stopView();
      if(!guide.open){pause(true);guide.showModal();}
      else FSI.Audio.stopSpeech();
      guide.innerHTML='<header><b>'+title+'</b><button aria-label="关闭并返回游戏">×</button></header>';
      const x=guide.querySelector('button');x.onclick=()=>guide.close();x.focus();guide.scrollTop=0;
    }
    guide.onclose=()=>{stopView();FSI.Audio.stopSpeech();pause(false);};
    function album(){
      open('武义 · 飞鸟图鉴　'+total()+'/3');
      const panel=document.createElement('article');guide.appendChild(panel);
      panel.innerHTML='<h2>武义的鸟朋友</h2><p>点一下天空中飞过的小鸟，就能收录它。</p>';
      list.forEach((a,i)=>{
        const button=document.createElement('button'), n=counts[a[0]]||0;
        button.className='bird-entry';button.disabled=!n;
        button.textContent=n?a[1]+' · 武义　观察 '+n+' 次':'B0'+(i+1)+'　尚未观察';
        button.onclick=()=>observe(i,false);panel.appendChild(button);
      });
      if(!saved)panel.insertAdjacentHTML('beforeend','<p>浏览器未能保存记录，本次仍可观察。</p>');
    }
    book.onclick=()=>{if(!blocked())album();};
    function showModel(i,stage){
      if(!birds[i]){stage.textContent="模型加载中或暂不可用";return;}
      if(!view){
        const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
        renderer.setPixelRatio(Math.min(1.6,window.devicePixelRatio||1));renderer.outputEncoding=THREE.sRGBEncoding;
        renderer.toneMapping=THREE.ACESFilmicToneMapping;
        const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(24,1,.05,30);
        scene.add(new THREE.HemisphereLight(0xfff9e7,0xb3c6ba,.74));
        [[-3,4,4,0xffdfb0,1.24],[3,2,2,0xcde7ff,.53],[1,3,-4,0xffdc94,1.8]].forEach(([x,y,z,c,p])=>{
          const light=new THREE.DirectionalLight(c,p);light.position.set(x,y,z);scene.add(light);
        });
        view={renderer,camera,scene};
      }
      const {renderer,camera,scene}=view;
      const model=view.model=birds[i].original.clone(true);
      scene.add(model);stage.appendChild(renderer.domElement);
      const mixer=new THREE.AnimationMixer(model);mixer.clipAction(birds[i].clip).play();mixer.setTime(0);
      let yaw=-.92, distance=3.75,w=0,h=0,dirty=true;
      stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=e.clientX;};
      stage.onpointermove=e=>{if(drag!==null){yaw+=(e.clientX-drag)*.013;drag=e.clientX;dirty=true;}};
      stage.onlostpointercapture=()=>{drag=null;};
      stage.onclick=e=>{if(e.detail===2){distance=distance>3?2.1:3.75;dirty=true;}};
      function draw(){
        if(!guide.open || view.model!==model)return;
        if(w!==stage.clientWidth || h!==stage.clientHeight){
          w=stage.clientWidth;h=stage.clientHeight;renderer.setSize(w,h,false);
          camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();dirty=true;
        }
        if(dirty){
          const z=distance>3 ? 0 : .18,y=distance>3 ? .44 : .63;
          camera.position.set(Math.sin(yaw)*distance,y+.43,Math.cos(yaw)*distance+z);
          camera.lookAt(0,y,z);renderer.render(scene,camera);dirty=false;
        }
        frameId=requestAnimationFrame(draw);
      }
      draw();
    }
    function observe(i,record){
      const [id,zh,en,latin,cn,line]=list[i];
      if(record){
        counts[id]=(counts[id]||0)+1;
        try{localStorage.setItem(key,JSON.stringify(counts));saved=true;}catch(e){saved=false;}
        label();
      }
      open((record && counts[id]===1?'首次收录':'飞鸟观察')+'　·　'+counts[id]+' 次'+(saved?'':'（未保存）'));
      guide.insertAdjacentHTML('beforeend','<div id="bird-stage"><span>拖动旋转 · 双击切换特写</span></div><article><h2>'+zh+' · 武义</h2><small>'+en+'　<i>'+latin+'</i></small><p>'+cn+'</p><p lang="en">'+line+'</p><footer><button>查看图鉴</button><button>听英文</button><button>回到旅馆</button></footer></article>');
      const [back,speak,close]=guide.querySelectorAll('footer button');
      back.onclick=album;close.onclick=()=>guide.close();
      if(FSI.Audio.isMuted() || !FSI.Audio.isSpeechAvailable()){
        speak.textContent=FSI.Audio.isMuted()?'已静音':'朗读不可用';speak.disabled=true;
      }else speak.onclick=()=>FSI.Audio.speak(en+'. '+line,{rate:.82});
      const stage=guide.querySelector('#bird-stage');
      try{showModel(i,stage);}catch(e){stage.textContent='当前设备无法显示特写';console.warn(e);}
    }
    hit.onclick=()=>{if(current!==null&&!blocked()&&!guide.open)observe(current,true);};
    const order=[0,1,2,0,1,0,1,0,1,2,0,1,0,1,0,1,2,0,1,2];
    function next(){
      if(active)active.visible=false;
      for(let j=0;j<order.length;j++){
        const i=order[turn++%order.length];
        if(birds[i]){
          current=i;active=birds[i].model;active.visible=true;
          hit.setAttribute('aria-label','观察飞鸟 '+list[i][1]);elapsed=0;return;
        }
      }
    }
    list.forEach(([id],i)=>loader.load('assets/models/'+id+'.glb',g=>{
      if(!g.animations.length)return;
      const model=g.scene.clone(true),mixer=new THREE.AnimationMixer(model);
      mixer.clipAction(g.animations[0]).play();model.visible=false;
      model.traverse(o=>{o.userData.noRaycast=true;if(o.isMesh)o.frustumCulled=false;});
      world.scene.add(model);birds[i]={model,mixer,original:g.scene,clip:g.animations[0]};
      if(world.hideLegacyGulls)world.hideLegacyGulls();
    },undefined,()=>console.warn('未加载飞鸟',id)));
    const point=new THREE.Vector3(),dir=new THREE.Vector3();
    return function update(dt){
      if(guide.open||blocked()||(world.lens && world.lens.mode()!==0)){
        hit.hidden=true;if(active)active.visible=false;return;
      }
      if(!active||elapsed>13)next();
      if(!active)return;
      active.visible=true;elapsed+=dt;
      const u=elapsed/13,right=turn%2===1;
      const cam=world.camera,w=window.innerWidth,h=window.innerHeight;
      const x=(right?u:1-u)*1.14-.07;
      const y=Math.min(.38,Math.max(.17,128/h))+.045*Math.sin(2*Math.PI*u);
      const depth=13,unit=2*depth*Math.tan(cam.fov*Math.PI/360)/h;
      point.set(x*2-1,1-2*y,0);
      point.unproject(cam).sub(cam.position);
      dir.set(0,0,-1).applyQuaternion(cam.quaternion);
      active.position.copy(point.multiplyScalar(depth/point.dot(dir))).add(cam.position);
      const size=Math.min(95,Math.max(58,w*.059));
      active.scale.setScalar(size*unit/1.42);
      active.quaternion.copy(cam.quaternion);
      active.rotateY(right?1.12:-1.12);active.rotateX(.22);active.translateY(-.38);
      const phase=elapsed%2.8;
      birds[current].mixer.setTime(phase < 1.5 ? .625 + (phase % .25) : phase < 1.625 ? 1.125 + (phase-1.5) : phase < 2.675 ? 1.5 : 1.25-(phase-2.675));
      hit.hidden=x<0||x>1;
      hit.style.width=size+'px';hit.style.height=Math.max(48,size*.76)+'px';
      hit.style.transform='translate('+Math.round(x*w)+'px,'+Math.round(y*h)+'px) translate(-50%,-50%)';
    };
  };
})(window.FSI);
