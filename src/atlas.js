// Fixed view art plate. Geographic coordinates are metadata only.
(function(F,T){
  'use strict';
  const places=[
    ['武义','主店','温泉山居','溪上小廊桥取意熟溪桥，檐下木构借鉴延福寺。',119.82,28.90,'#c57c47'],
    ['开化','春','台回山花田','沿着山坡找一找，油菜花开成了几层？',118.26,29.16,'#edbd30'],
    ['奉化','夏','千丈岩瀑布','水从岩壁落下，潭边飘起细细的水雾。',121.23,29.69,'#349b9b'],
    ['舟山','夏','沈家门渔港','木栈桥边，渔船随着水面轻轻摇晃。',122.30,29.95,'#417caa'],
    ['临安','秋','指南村秋色','枫叶转红，庭院里的金桂开了。',119.60,30.36,'#c45230'],
    ['杭州','冬','断桥残雪','桥面一半留雪，一半露出湿润的石色。',120.15,30.26,'#88afd0'],
    ['诸暨','春','西施故里','乌篷船停在浣纱江畔，白墙映着春水。',120.24,29.70,'#86bf9e']
  ];
  const keys=['wuyi','kaihua','fenghua','zhoushan','linan','hangzhou','zhuji'];
  // Only the original album can be required for the seventh stop.
  F.atlasAccess=(i,day,earned=[])=>{
    if(i<6)return {allow:true};
    const required=F.CONFIG.stickers.filter(s=>!F.zhujiCards.includes(s.id));
    const missing=required.filter(s=>!earned.includes(s.id));
    return {allow:i===6&&day>=4&&!missing.length,count:required.length,left:missing.length,next:missing[0]?.zh}
  };
  F.startStop=(day,earned)=>{
    const i=keys.indexOf(new URLSearchParams(window.location?.search||'').get('stop'));
    return i>0&&F.atlasAccess(i,day,earned).allow?i:0
  };
  // Art coordinates on a 750 x 500 plate. x, y, width, effect offsets in percent.
  const layout=[
    [306,293,147,['steam',67,59],['wave',65,62]],
    [163,189,122,['leaf',52,51]],
    [461,202,110,['wave',41,82]],
    [565,118,117,['light',65,10]],
    [240,107,111,['leaf',26,39]],
    [382,120,116,['snow',34,18]],
    [306,198,123,['wave',37,79]]
  ];
  F.openAtlas=function(world,pause,onVisit,getDay=()=>1,earned=()=>[],simulate=null){
    const $=id=>document.getElementById(id),dialog=$('journey'),stage=$('terrain'),entry=$('atlas-open');
    let active=0,chosen=0,zoom=false,tags=true,coords=[],timer,dx=0,dy=0,drag=null;
    const preview=!world;
    const src=k=>F.plates?.[k]||'assets/atlas/'+k+'.webp';
    const land=document.createElement('img');land.className='plate';land.alt='浙江山水微雕沙盘';land.src=src('land');stage.prepend(land);
    if(preview)$('arrive').hidden=true;
    const access=i=>F.atlasAccess(i,getDay(),earned());
    const visible=i=>i>=0&&(!simulate||simulate()!==0)&&access(i).allow;
    const features=new Map(),pins=new Map();
    const views=[
      ['spring','春','桃花映水','春柳垂到水边，乌篷船停在石阶旁。','#b2ca70','petal'],
      ['summer','夏','荷叶田田','柳荫下，找一找挨着乌篷船的荷花。','#5db6a4','wave'],
      ['autumn','秋','金叶临水','金黄的树影落进水里，和窗灯连成一片。','#e79944','leaf'],
      ['winter','冬','江南薄雪','屋瓦上落了薄雪，河水还在流动。','#c5e6ff','snow']
    ];
    let view=0;
    function seasonView(next){
      if(!visible(6)||!features.has(6)||chosen!==6)return;
      view=next;
      const [key,name,title,detail,color,effect]=views[next],el=features.get(6);
      const img=el.children[0],path=src('zhuji-'+key);
      if(img.src!==path)img.src=path;
      img.alt='西施故里 · '+title;
      const pin=pins.get(6);
      pin.style.setProperty('--season',color);
      pin.setAttribute('aria-label',name+' · 诸暨');
      for(let n=2;n<el.children.length;n++){
        const fx=el.children[n];
        fx.className=effect;
        fx.style.left=(next===1?56:next===0?76+(n-2)*4:18+(n-2)*22)+'%';
        fx.style.top=(next===1?79:next===0?44+(n%2)*6:24+(n%2)*9)+'%';
      }
      views.forEach((v,j)=>{
        const b=$('z'+j);b.setAttribute('aria-pressed',String(next===j));
        b.setAttribute('aria-label',v[1]+' · '+v[2]);
      });
      $('destination').textContent='诸暨 · 西施故里  /  '+name+' · '+title;
      $('description').textContent=detail;
      $('progress-note').textContent='四季赏景 · 门店经营保持春季';
      resize();
    }
    views.forEach((v,j)=>$('z'+j).onclick=()=>seasonView(j));
    function sync(){
      places.forEach(([city,season,,,,,color],i)=>{
        if(!visible(i)){
          features.get(i)?.remove();pins.get(i)?.leader.remove();pins.get(i)?.remove();
          features.delete(i);pins.delete(i);return;
        }
        if(features.has(i))return;
        const el=document.createElement('div'),img=document.createElement('img');
        el.className='feature';img.alt='';img.src=src(i===6?"zhuji-"+views[view][0]:keys[i]);el.appendChild(img);
        for(const [type,x,y] of layout[i].slice(3)){
          const fx=document.createElement('i');fx.className=type;
          fx.style.left=x+'%';fx.style.top=y+'%';el.appendChild(fx);
        }
        if(i===6){
          for(let n=0;n<3;n++){
            const flake=document.createElement('i');
            flake.style.animationDelay=(-1.3*n)+'s';
            el.appendChild(flake);
          }
        }
        el.onclick=()=>{if(!zoom){select(i);$('macro').onclick()}};
        stage.appendChild(el);features.set(i,el);
        const p=document.createElement('button');p.className='pin';p.textContent=city;
        p.style.setProperty('--season',color);p.setAttribute('aria-label',season+' · '+city);
        p.leader=document.createElement('i');p.leader.className='leader';
        p.onclick=()=>{if(i===chosen)$('macro').onclick();else select(i)};
        stage.appendChild(p.leader);stage.appendChild(p);pins.set(i,p);
      });
    }
    function select(i){
      if(i!==-1&&!visible(i))return;
      chosen=i;dx=dy=0;
      $('z-seasons').hidden=i!==6;
      if(!visible(6))view=0;
      pins.forEach((p,j)=>p.setAttribute('aria-pressed',String(j===i)));
      const a=access(6);
      $('progress-note').textContent=i===-1?'':a.allow?'七站已开放':'下一站 · 第 4 天起集齐前六站贴纸开放 · '+(a.count-a.left)+' / '+a.count;
      $('macro').disabled=i===-1;
      $('arrive').disabled=i===-1;
      if(i===-1){
        $('destination').textContent='浙江山水';
        $('description').textContent='纯地形预览';return;
      }
      const [city,season,title,story]=places[i];
      $('destination').textContent=season+' · '+city+' · '+title;
      const tastes=F.menuAt(i,getDay()).filter(d=>d.city||d.season).map(d=>d.zh);
      $('description').textContent=story+(tastes.length?' 今日特色 '+tastes.join('、')+'。':'');
      $('arrive').textContent=i===active?'返回小店':'前往'+city;
      if(i===6&&features.has(6))seasonView(view);
      else resize();
    }
    function resize(){
      if(!dialog.open)return;
      const w=stage.clientWidth,h=stage.clientHeight;
      if(!w||!h)return;
      const scale=Math.min(w/660,h/453)*(zoom?(chosen===6?3.35:2.85):1);
      const clamp=(v,l,r)=>Math.min(r,Math.max(l,v));
      const [cx,cy]=zoom?layout[chosen]:[375,250];
      const left=zoom?clamp(w/2-cx*scale+dx,Math.min(0,w-750*scale),Math.max(0,w-750*scale)):w/2-375*scale;
      const top=zoom?clamp(h/2-cy*scale+dy,Math.min(0,h-500*scale),Math.max(0,h-500*scale)):h/2-250*scale;
      const put=(el,x,y,b)=>Object.assign(el.style,{left:left+x*scale+'px',top:top+y*scale+'px',width:b*scale+'px'});
      put(land,0,0,750);
      coords=[];
      features.forEach((el,i)=>{
        el.hidden=zoom&&chosen===6&&i!==6;
        const [x,y,b]=layout[i];put(el,x-b/2,y-b*.50,b);
        coords[i]=[(left+x*scale)/w,(top+y*scale)/h];
      });
      const occupied=[];

      pins.forEach((pin,i)=>{
        pin.hidden=pin.leader.hidden=!tags||zoom;
        if(pin.hidden)return;
        const px=coords[i][0]*w,py=coords[i][1]*h+layout[i][2]*scale*.28,half=pin.offsetWidth/2;
        const idealX=px+[-12,-60,50,59,-56,26,-45][i]*scale,idealY=py+[34,9,18,14,-71,-71,8][i]*scale;
        let x=px,y=py,best=Infinity;
        for(let a=half+2;a<=w-half;a+=4)for(let b=15;b<=h-14;b+=4){
          const score=(a-idealX)**2+(b-idealY)**2;
          if(score>=best||occupied.some(([u,v,l])=>Math.abs(u-a)<l+half+3&&Math.abs(v-b)<31))continue;
          if(coords.some(([u,v])=>Math.abs(u*w-a)<half+6&&Math.abs(v*h-b)<Math.min(36*scale,h*.09)))continue;
          x=a;y=b;best=score;
        }
        const line=pin.leader;
        line.style.left=px+'px';line.style.top=py+'px';line.style.width=Math.hypot(x-px,y-py)+'px';
        line.style.transform='rotate('+Math.atan2(y-py,x-px)+'rad)';
        pin.style.left=x+'px';pin.style.top=y+'px';occupied.push([x,y,half]);
      });
    }

    stage.onpointerdown=e=>{
      if(!zoom)return;
      drag=[e.clientX,e.clientY,dx,dy];stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove=e=>{
      if(!drag)return;
      dx=drag[2]+e.clientX-drag[0];dy=drag[3]+e.clientY-drag[1];resize();
    };
    stage.onpointercancel=stage.onpointerup=()=>drag=null;
    function buttons(){
      stage.className=zoom?'closeup':'';
      $('macro').textContent=zoom?'返回全图':'地标特写';
      $('tags').textContent=tags?'隐藏地名':'显示地名';
      $('tags').disabled=zoom||chosen<0;
    }
    $('macro').onclick=()=>{if(chosen<0)return;zoom=!zoom;dx=dy=0;buttons();resize()};
    $('tags').onclick=()=>{tags=!tags;buttons();resize()};
    function refresh(i){
      zoom=false;sync();select(visible(i)?i:visible(active)?active:-1);buttons();resize()
    }
    entry.onclick=()=>{
      dialog.showModal();pause(true);refresh(active);
    };
    if(window.ResizeObserver)new ResizeObserver(()=>resize()).observe(stage);
    window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(resize,120)});
    dialog.onclose=()=>pause(false);
    $('leave-map').onclick=()=>dialog.close();
    function travel(){
      if(!world||!visible(chosen))return;
      if(chosen!==active){
        world.visit(chosen);active=chosen;
        F.CONFIG.shop.locality=places[active][0];
        entry.textContent='浙地四时 · '+places[active][0];
        world.lens.select(0);
        if(document.querySelector)document.querySelector('.fsi-scenery[aria-expanded="true"]')?.click();
      }
      if(onVisit)onVisit(active);
    }
    $('arrive').onclick=()=>{if(visible(chosen)){travel();dialog.close()}};
    const start=F.startStop(getDay(),earned());
    if(preview)entry.onclick();
    if(start>0){select(start);if(!preview)travel()}
    else if(!preview&&onVisit)onVisit(0);
    return refresh;
  };
})(window.FSI,window.THREE);
