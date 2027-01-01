/* P01 · The same miniature is used at the counter and in the fitting room. */
(function(F,T){
'use strict';
const catalog=[
 ['发型','丸子头','双辫','短发'],
 ['发饰','金桂','桃花','红梅'],
 ['上衣','米白盘扣衫','蓝印花布衫','暖杏夹袄','西施浣纱裙'],
 ['围裙','武义温泉','杭州荷花','舟山海浪'],
 ['手持','青瓷茶杯','竹编提篮','团扇','油纸伞']
];
const price=(i,j)=>j===0?0:[6,3,8,5,7][i];
function restore(raw){
 const owned=[],wear=catalog.map((row,i)=>{
   row.slice(1).forEach((name,j)=>{if(!j||Array.isArray(raw?.owned)&&raw.owned.includes(name))owned.push(name)});
   const j=raw?.wear?.[i];
   return Number.isInteger(j)&&j>0&&j<row.length-1&&owned.includes(row[j+1])?j:0;
 });
 return {owned,wear};
}
function change(state,i,j,save){
 if(!Number.isInteger(i)||!Number.isInteger(j)||!catalog[i]||j<0||j>=catalog[i].length-1)return false;
 const name=catalog[i][j+1],old=state.keeper,coins=state.coins;
 if(i===2&&j===3&&!state.stickers?.includes("visit_zhuji"))return false;
 const cost=old.owned.includes(name)?0:price(i,j);
 if(coins<cost)return false;
 const next=restore(old);
 if(cost)next.owned.push(name);
 next.wear[i]=j;state.coins-=cost;state.keeper=next;
 if(!save()){state.keeper=old;state.coins=coins;return false}
 return true;
}
// Batch the small pieces by finish, retaining surface colours and normals.
function doll([hair,flower,shirt,apron,prop]){
 const xi=shirt===3;
 const group=new T.Group(),batches={};
 group.name='P01';
 const skin=0xffcca3,brown=0x37211d,black=0x200f10,gold=0xf3bd57,ivory=0xffebc9,
 cloth=[0xefd8b2,0x365982,0xc86142,0xc0e2d6][shirt],green=[0x455b39,0x49786a,0x255574][apron];
 function piece(g,c,x,y,z,rz=0,ry=0,finish='cloth'){
   g.rotateZ(rz);g.rotateY(ry);g.translate(x,y,z);
   const b=batches[finish]??={p:[],n:[],c:[],idx:[]},offset=b.p.length/3;
   const tint=new T.Color(c).convertSRGBToLinear();
   b.p.push(...g.attributes.position.array);b.n.push(...g.attributes.normal.array);
   for(let k=0;k<g.attributes.position.count;k++)b.c.push(tint.r,tint.g,tint.b);
   for(const v of g.index.array)b.idx.push(offset+v);
   g.dispose();
 }
 function ball(c,x,y,z,w,h,d,r=0,f='cloth'){
   const s=w>.2?28:14;
   piece(new T.SphereGeometry(1,s,s/2+2).scale(w,h,d),c,x,y,z,r,0,f)
 }
 function cone(c,x,y,z,a,b,h,r=0,d=1){
   piece(new T.CylinderGeometry(a,b,h,32).scale(1,1,d),c,x,y,z,r)
 }
 function line(c,r,...pts){
   piece(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),Math.max(8,pts.length*3),r,6,false),c,0,0,0)
 }
 function petal(x,y,z,size,c){
   for(let k=0;k<5;k++){
     const a=k*1.257;ball(c,x+size*Math.cos(a),y+size*Math.sin(a),z,size*.91,size*.72,size*.49,a)
   }
   ball(0xffbe37,x,y,z+size*.43,size*.58,size*.58,size*.46)
 }
 for(const s of [-1,1]){
   const x=s*.157;
   ball(brown,x,.078,.047,.14,.084,.194);
   ball(0xbe8e5d,x,.029,.047,.142,.029,.195);
   cone(skin,x,.174,0,.088,.079,.135);
   cone(0x38344a,x,.44,0,.14,.156,.465);
   cone(0x535064,x,.228,0,.158,.157,.029);
 }
 ball(cloth,0,1,0,.321,.375,.224);
 cone(cloth,0,1.343,0,.16,.184,.084);
 for(const s of [-1,1]){
   const raised=s===1;
   ball(cloth,s*.317,1.12,0,.134,.228,.134,s*.52);
   cone(ivory,s*.405,.988,.012,.143,.139,.089,s*.52);
   const hand=raised?[.64,1.015,.14]:[-.499,.756,.111];
   line(skin,.076,[s*.412,.965,.014],[s*.46,.906,.055],hand);
   ball(skin,...hand,.098,.093,.09);
   ball(skin,hand[0]-s*.058,hand[1]+.042,hand[2]+.052,.048,.052,.04);
 }
 if(!xi)for(let k=0;k<2;k++){
   const y=1.123+k*.111,z=.226-k*.035;
   ball(0xa97945,0,y,z,.082,.014,.012);
   ball(gold,-.034,y,z+.01,.022,.022,.016)
 }
 if(shirt===1)for(let s of [-1,1])for(let y of [1.08,1.18])petal(.154*s,y,.176-(y-1.08)*.36,.016,ivory);
 if(xi){
   const jade=0x237976,rose=0xe98688;
   cone(jade,0,.574,0,.291,.469,.849,0,.816);
   for(let i=0;i<22;i++){
     const a=i*2*Math.PI/22,x=Math.sin(a),z=.816*Math.cos(a);
     line(i%2?0x368a84:0x55a69a,.012,[x*.292,.969,z*.292],[x*.357,.681,z*.357],[x*.469,.168,z*.469]);
   }
   cone(0x9bcdb4,0,.189,0,.474,.482,.068,0,.824);
   cone(gold,0,.228,0,.469,.469,.012,0,.824);
   for(const d of [-1,1]){
     line(jade,.026,[d*.141,1.342,.115],[d*.094,1.255,.172],[0,1.157,.22],[-d*.129,1.05,.214]);
     cone(0x79b4a9,d*.396,1.02,.01,.14,.189,.21,d*.52);
     cone(gold,d*.444,.934,.012,.188,.188,.016,d*.52);
   }
   cone(rose,0,.991,0,.327,.328,.106,0,.82);
   line(rose,.025,[-.093,.99,.258],[-.125,.76,.272],[-.042,.51,.341],[-.119,.322,.355]);
   petal(-.084,.997,.278,.035,ivory);
   for(let k=0;k<5;k++)ball(k%2?0xf4a8ac:0xffe4d6,.134+k*.04,.331+.042*Math.sin(k*.78),.356-k*.017,.031,.072,.016,1-k*.46);
 }else{
 cone(green,0,.714,0,.301,.415,.507,0,.786);
 cone(green,0,.981,0,.321,.317,.084,0,.81);
 cone(gold,0,.491,0,.412,.416,.019,0,.79);
 for(let s of [-1,1])ball(green,-.224+s*.063,.947,.213,.083,.041,.047,s*.44);
 line(green,.027,[-.223,.942,.219],[-.24,.882,.238],[-.296,.761,.21]);
 if(apron===0){
   line(gold,.009,[.021,.656,.303],[.113,.632,.298],[.213,.656,.26]);
   for(let k=0;k<3;k++){const x=.066+k*.046,z=.308-.013*k;
    line(ivory,.008,[x,.672,z],[x+.01,.715,z-.01],[x-.008,.76,z-.02],[x,.796,z-.027])}
 }else if(apron===1){
   for(let i=-2;i<=2;i++)ball(i%2?0xff9990:0xffd6c6,.044*i,.708-.012*Math.abs(i),.299,.037,.089,.015,-i*.46);
 }else for(let i=0;i<3;i++){
   const y=.578+i*.066,z=.322-i*.013;
   line(ivory,.01,[-.22,y,.261-i*.014],[-.11,y+.044,z-.012],[0,y,z],[.11,y+.044,z-.012],[.22,y,.261-i*.014])
 }
 }
 // Face, swept fringe and separate flower cluster
 ball(skin,0,1.775,0,.502,.452,.436);
 ball(brown,0,1.904,-.104,.53,.46,.403);
 for(const s of [-1,1]){
   ball(skin,s*.475,1.705,0,.072,.092,.063);
   ball(black,s*.198,1.749,.402,.045,.059,.033,0,'glass');
   ball(0xffffff,s*.198-.012,1.77,.431,.012,.012,.007);
   ball(0xf09880,s*.275,1.644,.341,.067,.034,.017,s*.16);
   ball(brown,s*.202,1.887,.39,.067,.012,.015,-s*.16);
   ball(brown,s*.453,1.917,.117,.058,.174,.123,s*.22);
   if(hair===1)for(let k=0;k<6;k++)ball(brown,s*(.455+k*.012),1.69-k*.088,-.063,.078,.095,.082,s*(k%2?.52:-.52));
   if(hair===2)ball(brown,s*.409,1.682,-.112,.134,.241,.213);
 }
 line(brown,.011,[-.07,1.633,.412],[0,1.602,.407],[.07,1.633,.412]);
 ball(brown,-.147,2.119,.297,.37,.151,.167,.353);
 ball(brown,.283,2.099,.266,.244,.134,.149,-.52);
 if(!hair){ball(brown,-.073,2.365,-.09,.276,.224,.237);ball(0x513126,-.075,2.257,-.036,.25,.053,.2)}
 for(let s of [-1,1])ball(0x778340,-.38+s*.098,2.18,.32,.047,.115,.025,-s*.68);
 for(let k=0;k<3;k++)petal(-.433+k*.061,2.052+k%2*.075,.365,.036,[gold,0xffadbb,0xc03233][flower]);
 if(xi){
   line(gold,.012,[-.62,2.18,.208],[-.414,2.14,.347],[-.23,2.154,.385]);
   for(let i=0;i<5;i++)ball(i%2?0xe9bc70:ivory,-.541,2.135-i*.047,.25,.018,.025,.018);
   petal(-.525,2.17,.244,.041,0xffcecd);
 }
 if(!prop){
   cone(0x935020,.662,1.114,.14,.196,.173,.031);
   cone(0x91c6b5,.662,1.201,.14,.128,.074,.149);
   cone(0x947335,.662,1.277,.14,.112,.112,.004)
 }else if(prop===1){
   for(let k=0;k<6;k++)cone(k%2?0xc28744:0xf0b461,.697,.652+k*.037,.153,.138+k*.011,.138+k*.011,.039);
   line(0x956335,.018,[.504,.85,.153],[.572,1.008,.153],[.7,1.055,.153],[.89,.85,.153])
 }else if(prop===2){
   // One axis through the palm, ferrule, rim and blossom.
   const x=.701,z=.176,y=1.525,r=.179,neck=y-r;
   cone(0x985c36,x,(neck+.9)/2,z,.016,.019,neck-.9);
   cone(0xca8f49,x,neck-.008,z,.029,.019,.049);
   ball(ivory,x,y,z,r,r,.015);
   piece(new T.TorusGeometry(r,.006,8,56),0xbd894f,x,y,z);
   petal(x,y,z+.016,.042,0xef8781);
 }else{
   cone(0x985c36,.676,1.275,.13,.02,.02,.76);
   cone(0xbe4537,.676,1.712,.13,.034,.122,.68);cone(gold,.676,2.087,.13,.028,.033,.091);
 }
 for(const [key,b] of Object.entries(batches)){
   const g=new T.BufferGeometry();g.setIndex(b.idx);
   for(const [a,k] of [['position','p'],['normal','n'],['color','c']])g.setAttribute(a,new T.Float32BufferAttribute(b[k],3));
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness:key==='glass'?.19:.91});
   if(key==='cloth'){
     const data=new Uint8Array(128*128*4);
     for(let i=0;i<data.length;i+=4){
       const n=185+Math.random()*40+((i/4+Math.floor(i/512))%2)*29;
       data.set([n,n,n,255],i)
     }
     const tex=new T.DataTexture(data,128,128,T.RGBAFormat);
     tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;
     g.setAttribute('uv',new T.Float32BufferAttribute(b.p.flatMap((x,i)=>i%3===0?[x+b.p[i+2]*.42,b.p[i+1]+b.p[i+2]*.35]:[]),2));
     m.map=tex;m.bumpMap=tex;m.bumpScale=.002;
   }
   const mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 }
 return group
}
function mount(world,state,save,pause){
 const chip=document.querySelector('.fsi-hud-coins');
 if(!chip||!world?.scene)return;
 const anchor=new T.Group();
 anchor.rotation.y=world.seatTransform(0).rotation.y;
 world.scene.add(anchor);
 function replace(old,parent,wear){
   if(old){parent.remove(old);old.children.forEach(m=>{m.geometry.dispose();m.material.map?.dispose();m.material.dispose()})}
   const next=doll(wear);parent.add(next);return next
 }
 let owner;
 function dress(){
   owner=replace(owner,anchor,state.keeper.wear);
   owner.scale.setScalar(.717);owner.position.set(-3.42,.034,1.12);owner.rotation.y=.23;
 }
 dress();
 const dlg=document.createElement('dialog');dlg.id='fitting';dlg.setAttribute('aria-label','我的衣柜');
 dlg.innerHTML='<header><strong>我的衣柜</strong><span></span><button type="button">返回小店</button></header><section><figure><div></div><input aria-label="旋转店主" type="range" min="-180" max="180" value="0"></figure><article><nav></nav><main></main><p aria-live="polite"></p><button class="apply"></button></article></section>';
 document.body.appendChild(dlg);
 const q=s=>dlg.querySelector(s),apply=q('.apply'),status=q('p'),slot=q('figure div'),slider=q('input');
 let i=0,j=0,preview,renderer;
 const studio=new T.Scene(),cam=new T.OrthographicCamera(-1.5,1.5,1.5,-1.5,.01,20);
 cam.position.set(0,1.7,6);cam.lookAt(0,1.29,0);
 studio.add(new T.HemisphereLight(0xfffaf3,0xffe5d4,.68));
 const sun=new T.DirectionalLight(0xfff7e9,.98);sun.position.set(3,5,4);studio.add(sun);
 const base=new T.Mesh(new T.CylinderGeometry(.69,.71,.075,64),new T.MeshStandardMaterial({color:0xb77946}));
 base.position.y=-.035;studio.add(base);
 function render(){
   preview.rotation.y=slider.value*Math.PI/180;
   renderer.render(studio,cam)
 }
 slider.oninput=render;
 function draw(){
   const outfit=state.keeper.wear.slice();outfit[i]=j;
   preview=replace(preview,studio,outfit);render();
   q('header span').textContent='🪙 '+state.coins;
   q('nav').replaceChildren();q('main').replaceChildren();
   function option(container,label,active,click){
     const btn=document.createElement('button');btn.textContent=label;
     btn.setAttribute('aria-pressed',String(active));btn.onclick=click;q(container).appendChild(btn)
   }
   catalog.forEach(([title],k)=>option('nav',title,k===i,()=>{i=k;j=state.keeper.wear[i];draw()}));
   const owned=name=>state.keeper.owned.includes(name);
   catalog[i].slice(1).forEach((name,k)=>option('main',name+' · '+(state.keeper.wear[i]===k?'穿戴中':owned(name)?'已拥有':price(i,k)+' 金币'),j===k,()=>{j=k;draw()}));
   const name=catalog[i][j+1],cost=owned(name)?0:price(i,j),diff=cost-state.coins;
   status.textContent=diff>0?'还差 '+diff+' 枚金币，完成订单可以获得。':cost?'正在试穿，兑换后永久保留在本机。':'已拥有的单品可以免费更换。';
   apply.disabled=diff>0||state.keeper.wear[i]===j;
   apply.textContent=state.keeper.wear[i]===j?'穿戴中':cost?'花 '+cost+' 枚金币兑换并穿戴':'穿戴';
   if(i===2&&j===3){
     if(!state.stickers.includes('visit_zhuji')){
       status.textContent='到访诸暨后开放兑换，可先试穿。';apply.disabled=true;apply.textContent='待到访诸暨';
     }else status.textContent='浣纱江水色 · 交领长裙与珍珠流苏。'+status.textContent;
   }
   if(i===3&&outfit[2]===3){
     status.textContent='长裙会遮住围裙，换一件上衣后可试穿围裙。';apply.disabled=true;apply.textContent='请先换上衣';
   }
 }
 apply.onclick=()=>{
   if(apply.disabled||!dlg.open)return;
   if(!change(state,i,j,save)){status.textContent='未能保存，请检查本机存储。没有扣币。';return}
   dress();draw();status.textContent='已穿戴 · '+catalog[i][j+1]
 };
 q('header button').onclick=()=>dlg.close();
 dlg.onclose=()=>pause(false);
 dlg.addEventListener('keydown',e=>e.stopPropagation());
 chip.setAttribute('role','button');chip.tabIndex=0;chip.title='我 · 我的衣柜';
 chip.prepend('我');
 chip.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();chip.click()}};
 chip.onclick=()=>{
   if(dlg.open)return;
   if(!renderer){
     renderer=new T.WebGLRenderer({alpha:true,antialias:true});
     renderer.outputEncoding=T.sRGBEncoding;
     // Compress pale fabric highlights in the fitting room only.
     renderer.toneMapping=T.ACESFilmicToneMapping;
     renderer.toneMappingExposure=.88;
     renderer.setSize(600,600,false);
     slot.appendChild(renderer.domElement)
   }
   slider.value=0;j=state.keeper.wear[i];draw();dlg.showModal();pause(true)
 };
 return dlg
}
F.Keeper={restore,change,mount,doll,catalog};
})(window.FSI,window.THREE);
