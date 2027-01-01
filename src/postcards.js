// Small vector seals for the travel pages. The original achievements retain their IDs.
(function(F){
  'use strict';
  const scenic=[
    ['wuyi','温泉山居·武义','Wuyi Hot Springs','山溪绕过石桥，竹筒把泉水引进汤池。'],
    ['kaihua','台回山花田·开化','Taihui Mountain · Kaihua','层层田埂顺着山坡，春天开满金黄的油菜花。'],
    ['fenghua','千丈岩瀑布·奉化','Qianzhangyan Falls · Fenghua','顺着雪窦山的崖壁，看飞瀑落进青潭。'],
    ['zhoushan','沈家门渔港·舟山','Shenjiamen Harbour · Zhoushan','木栈桥外，渔船在群岛之间归港。'],
    ['linan','指南村秋色·临安',"Zhinan Village · Lin’an",'古树环抱村庄，山塘里映着红叶。'],
    ['hangzhou','断桥残雪·杭州','Lingering Snow on Broken Bridge · Hangzhou','白堤东端，桥上残雪和湖中的倒影相接。'],
    ['zhuji','西施故里·诸暨','Hometown of Xi Shi · Zhuji','一艘乌篷船停在浣纱江畔。']
  ];
  const seasons=[
    ['spring','春·花田初醒','Spring Bloom','开化或诸暨','油菜花开，蝴蝶在梯田上方停停飞飞。'],
    ['summer','夏·山海纳凉','Summer Breeze','奉化或舟山','山间听瀑，海边吹风，都是浙江的夏天。'],
    ['autumn','秋·桂香枫红','Autumn Colours','临安','金桂藏在叶间，红枫落在水面。'],
    ['winter','冬·湖畔寻雪','Winter Snow','杭州','桥面露出湿石，湖面仍有小舟。']
  ];
  F.landmarks=scenic.map(s=>s[0]);
  F.seasonAt=[null,'spring','summer','summer','autumn','winter','spring'];
  F.zhujiCards=['visit_zhuji','taste_ciwu','taste_tuanyuan','taste_shijian'];
  const cards=F.CONFIG.stickers;
  // 浙江诸暨白塔湖国家湿地公园总体规划（2020-2025）鸟类名录 37、54
  for(const [art,name,en,note] of [
    ['egret','白鹭','Little Egret','白鹭有一双黄脚，在浅水中觅食。'],
    ['kingfisher','普通翠鸟','Common Kingfisher','蓝背橙腹，常在水边等候小鱼。']
  ]){
    const id=art+'_friend';
    F.zhujiCards.push(id);
    cards.push({id,art,section:'湿地访客',zh:name+'·诸暨',en,note:'白塔湖 · '+note,desc:'在诸暨完成'+name+'的订单'});
  }
  scenic.forEach(([id,zh,en,note])=>cards.push({id:'visit_'+id,art:id,section:'名胜',zh,en,note,desc:'到访'+zh.split('·')[1]+'门店'}));
  seasons.forEach(([id,zh,en,where,note])=>cards.push({id:'season_'+id,art:id,section:'四季',zh,en,note,desc:where+' · 赏景 → 风物特写'}));
  for(const [id,zh,note] of [['taro','芋饺·武义','小巧的芋饺，一盘端上桌。'],['wuyang','武阳春雨茶·武义','茶杯里，嫩绿的芽叶慢慢舒展。'],['wonton','宣平馄饨·武义','薄皮包馅，盛在一碗热汤里。']]){
    const dish=F.CONFIG.items.find(item=>item.id===id);
    cards.push({id:'taste_'+id,art:id,section:'地方味道',zh,en:dish.en,note,desc:(dish.unlockDay>1?'第'+dish.unlockDay+'天起，':'')+'正确递送'+dish.zh});
  }
  for(const d of F.CONFIG.items.filter(d=>d.note&&(d.city||d.season))){
    const where=d.city||({春:'开化或诸暨',夏:'奉化或舟山',秋:'临安',冬:'杭州'})[d.season];
    cards.push({id:'taste_'+d.id,art:d.id,section:'地方味道',zh:d.zh+'·'+(d.city||d.season+'季'),
      en:d.en,note:d.note,desc:'在'+where+'递送'+d.zh});
  }
  const local=[
    ['yuyuan','俞源太极星象村','Yuyuan Village','俞源古村的布局常让人联想到什么？',['太极与星象','海潮与风帆'],0,'村边弯曲的溪流勾出太极图般的曲线。'],
    ['yanfu','延福寺','Yanfu Temple','延福寺大殿保留了哪种古建筑工艺？',['冰块砌筑','木构架'],1,'抬头看梁架，能读到元代木构的历史。'],
    ['shuxi','熟溪桥','Shuxi Covered Bridge','熟溪桥上哪种结构能为行人遮雨？',['桥下的桥墩','桥上的长廊'],1,'廊屋盖在桥上，行人渡溪时也能躲雨。'],
    ['redrock','大红岩','Dahongyan','大红岩的红色陡崖属于哪种地貌？',['丹霞地貌','冰川地貌'],0,'红色岩层经风化、流水侵蚀等作用形成陡崖。'],
    ['niutou','牛头山','Niutou Mountain','沿牛头山的山路能看到什么？',['高山森林','海边滩涂'],0,'山坡上是树林，山谷里有溪水奔流。'],
    ['fluorite','萤石','Fluorite','武义的萤石属于哪一类？',['昆虫','矿物'],1,'萤石是矿物，有些样品在紫外光下能发出荧光。']
  ];
  local.forEach(([id,name,en,desc,choices,answer,note])=>cards.push({id:'wuyi_'+id,art:id,section:'武义寻访',zh:name+'·武义',en,desc,choices,answer,note}));
  const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
  const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
  const line=(d,c,w=2)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
  const snow='#fffef6',teal='#256a64',gold='#ffc64b',ink='#254754';
  const waves=line('M15 64h13m6 5h33m4-5h13M24 76h17m7 4h18',snow,1.7);
  const plume=line('M39 45q-6-4 0-10t0-11m11 18q-6-6 0-11t0-12m11 26q-5-4 0-10t0-10',snow,3);
  const tree=dot(33,36,15,'#b34824')+dot(47,30,13,'#ef7532')+dot(27,24,11,gold)+line('M36 62V35m0 13L24 36m12 9 12-11','#73412d',3);
  const petals=Array.from({length:5},(_,i)=>'<ellipse transform="rotate('+i*72+' 50 49)" cx="50" cy="34" rx="10" ry="16" fill="#ffdc43" stroke="#ef9b2a"/>').join('')+dot(50,49,8,'#dd7123');
  const bowl=path('M17 51Q23 80 50 79Q77 80 83 51Z','#417875')+line('M30 71Q50 80 70 71','#b3e4cb',3)+'<ellipse cx="50" cy="51" rx="33" ry="11" fill="#e3a14b" stroke="white" stroke-width="4"/>';
  const dumplings=[-18,0,18].map((x,i)=>'<g transform="translate('+(50+x)+' '+(i===1?51:47)+')">'+path('M-11 4Q-10-6-1-12Q10-7 11 4Q0 10-11 4','#fff5d6')+line('M-6 0l6-9 4 8','#e8bd80',1.6)+'</g>').join('');
  const roof=path('M18 43L37 27H63L82 43Z',ink)+line('M15 41Q50 48 85 41',ink,4);
  const marks={
    egret:waves+line('M42 58V76M52 58V76',ink,3)+line('M42 76h6M52 76h6',gold,3)+path('M13 43Q35 34 62 48Q58 74 28 58Z',snow)+line('M54 51Q72 42 54 35T59 20',snow,10)+dot(60,23,10,snow)+path('M67 22L91 27L67 28Z',ink)+dot(62,21,2.7,ink),
    kingfisher:waves+path('M15 70L26 47Q26 21 53 20Q76 22 69 44Q69 72 44 70Z','#10779a')+dot(52,52,16,'#ef983b')+path('M32 42Q64 39 35 60L19 65Z','#20beb9')+path('M65 29L94 35L66 37Z',ink)+dot(57,30,5,ink)+dot(58,29,1.6,snow)+line('M49 43L62 39',snow,4),
    yuyuan:path('M23 42H77V72H23Z',snow)+roof+dot(50,58,13,ink)+path('M50 45A13 13 0 0 1 50 71Q38 64 50 58T50 45',snow)+dot(50,52,2,snow)+dot(50,64,2,ink),
    yanfu:line('M29 44V72M71 44V72M41 47V72M59 47V72M23 71H77M26 50H74','#a04c27',6)+roof+line('M15 39Q50 22 85 39',gold,2),
    shuxi:line('M8 56H91M28 56V79M72 56V79',ink,6)+line('M17 50V35H83V50M37 50V35M63 50V35','#a74d24',5)+path('M8 35L22 25H78L92 35',ink),
    redrock:path('M6 77L23 30L49 22L62 35L74 31L97 82Z','#b04c30')+line('M26 39L50 32M22 55L55 47M15 68L75 55','#ee9b5f',4),
    niutou:path('M4 77L44 17L88 77','#255c54')+path('M28 79L67 34L98 79','#52944c')+line('M50 54Q26 62 52 69T47 87',snow,3),
    fluorite:path('M17 41L51 19L82 38L48 57Z','#c2ffed')+path('M17 41L48 57V86L17 66Z','#46a39b')+path('M48 57L82 38V67L48 86Z','#655689')+line('M28 27v18M19 36H37',snow,3),
    hangzhou:line('M12 66Q48 17 88 66','#556874',11)+line('M10 61Q48 13 90 61',snow,6)+line('M15 51Q49 10 85 51M23 43v10m14-19v8m13-11v8m13-5v9m13 0v9',ink,2.2),
    wuyi:plume+line('M21 56Q45 46 79 56M14 63Q52 82 86 63','#656451',9)+line('M22 61Q51 69 77 61','#a9f3dd',5),
    kaihua:path('M1 62Q25 37 59 47T100 33V100H1','#578140')+line('M5 65Q54 40 94 52M10 74Q40 55 91 61M21 82Q47 66 85 70','#ffdc4f',6),
    fenghua:path('M11 54L25 22L45 27H62L78 20L90 57Z','#486858')+path('M38 26Q44 48 33 64H69Q56 48 62 26Z',snow)+line('M49 30Q52 51 46 59m9-27 1 22','#89cdd9',3),
    zhoushan:path('M14 55H87L75 68H31Z','#bd502d')+path('M34 55V37H60V55Z',snow)+line('M33 37H63M41 45h10M68 55V19',ink,4)+path('M69 18L84 25L69 31','#e45035'),
    linan:tree+dot(69,47,13,'#f2992b')+line('M69 45v19','#82502a',3),
    spring:line('M50 50v32M50 74L33 63M50 68l15-9',teal,5)+petals,
    summer:dot(50,40,20,gold)+path('M4 66Q30 35 63 52Q41 51 49 64T99 54V95H3','#279697')+waves,
    autumn:path('M49 80L45 65L20 58L30 50L16 32L38 39L37 20L47 26L53 9L61 34L82 27L75 46L88 51L55 66Z','#cb4e23')+line('M48 84L55 27M51 56L31 39M51 61l20-19',gold,2.5),
    winter:[0,60,120].map(n=>'<g transform="rotate('+n+' 50 50)">'+line('M50 17v66M40 24l10 10 10-10M40 76l10-10 10 10',snow,4)+'</g>').join(''),
    taro:bowl+dumplings,
    wonton:plume+bowl+dumplings+dot(40,54,2,teal)+dot(63,52,2,teal)+dot(56,48,2,teal),
    wuyang:plume+line('M70 50Q97 51 72 65H62',snow,6)+bowl+'<ellipse cx="50" cy="51" rx="30" ry="9" fill="#9dbc50"/>'+path('M46 52Q20 49 31 31Q46 32 46 52M49 51Q56 32 72 33Q69 49 49 51',teal)
  };
  const oval=(x,y,w,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'"/>';
  const plate=oval(50,62,35,14,teal)+oval(50,58,35,14,snow)+oval(50,58,29,10,'#cce3db');
  const leaf=path('M49 34Q49 12 74 21Q72 33 49 34',teal);
  const trio=c=>[[-16,0],[1,-12],[16,1]].map(([x,y])=>dot(50+x,51+y,13,c)+dot(46+x,46+y,3,'#ffffff88')).join('');
  const layers=Array.from({length:4},(_,n)=>line('M26 '+(59-n*7)+'h48',n%2?'#ecac4c':'#9f5c29',7)).join('');
  Object.assign(marks,{
    zhuji:path('M10 58H90L78 71H22Z','#944526')+path('M29 57Q31 17 65 30Q78 32 78 57Z',ink)+line('M40 55Q42 32 54 30M61 55Q62 39 69 36',gold,2),
    ciwu:plume+bowl+line('M23 49Q37 33 46 48T76 46',gold,5),
    shijian:marks.wuyang+leaf,
    tuanyuan:plate+oval(50,51,26,13,'#ac5823')+oval(50,46,26,12,'#f3bd5d')+line('M35 44l4 1m9-2 4 1m7 3 4 1',snow,3),
    longding:marks.wuyang+line('M39 52l10 5 14-5',snow),
    longjing:marks.wuyang+line('M30 65q20 10 40 0',gold,4),
    riverfish:plate+path('M13 30L38 45L13 61Z','#32647b')+oval(54,46,29,15,'#60959c')+dot(70,43,3,ink)+line('M44 37l-4 11m15-10-4 11',snow),
    layercake:plate+layers,
    peach:plate+dot(40,47,18,'#ff907d')+dot(59,47,18,'#ffae91')+leaf+line('M49 34Q44 40 48 53','#d66862'),
    tarohead:plate+oval(45,46,24,18,'#855434')+oval(58,45,16,18,'#ebd5df')+dot(58,42,3,'#ac7d81'),
    seafood:bowl+line('M33 48q10-15 20 0t19 0M29 55q10-15 20 0t19 0',snow,4)+line('M53 39a12 12 0 1 0-19 6','#ee6834',8),
    hairtail:plate+[-1,0,1].map(i=>line('M'+(43+i*15)+' 34l-12 22','#859ba6',13)).join(''),
    crab:plate+line('M20 35L35 50H65L80 35M20 57L50 45L80 57','#bf4124',5)+oval(50,48,21,14,'#e96028')+dot(20,33,8,'#ed6534')+dot(80,33,8,'#ed6534')+dot(43,39,3,ink)+dot(57,39,3,ink),
    hickory:plate+trio('#a55629'),
    shoots:plate+[-2,-1,0,1,2].map(i=>line('M'+(55+i*10)+' 30l-12 29',i%2?'#ba662c':gold,8)).join(''),
    dingsheng:plate+path('M23 28H77L66 45L77 61H23L34 45Z','#e4808c')+dot(50,44,6,snow),
    congbao:plate+line('M26 48L69 35M32 61L75 48',teal,7)+line('M33 46L63 37M39 59L69 50','#d18b31',13),
    osmanthus:plate+path('M22 33H78V60H22Z','#fff5d9')+dot(35,44,4,gold)+dot(49,52,4,gold)+dot(64,41,4,gold),
    qingtuan:plate+trio('#649750'),melonjuice:path('M29 31H71L65 78H35Z','#df5052')+line('M50 50L61 20H73',snow,5)+line('M30 30H70',teal,5),
    chestnut:trio('#76361b')+path('M21 48L79 48L70 77H30Z','#e9ac59')+dot(50,61,7,snow),
    tangyuan:plume+bowl+trio(snow)
  });
  F.seal=function(def){
    const key=def.art,cold=key==='winter'||key==='hangzhou',view=def.section==='名胜'||def.section==='武义寻访';
    const back=cold?'#7e9db8':key==='autumn'||key==='linan'?'#ffdda3':def.section==='地方味道'?'#d0ac75':'#94d9ce';
    const hills=dot(67,28,10,cold?'#e4effa':'#ffe490')+path('M0 56L28 30L46 49L67 36L101 57V92H0',cold?'#607d94':'#508c71')+path('M0 52Q34 62 100 52V100H0',cold?'#43748f':'#429b9f')+waves;
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="seal-'+key+'">'+dot(50,50,44,snow)+'</clipPath></defs>'+dot(50,50,49,snow)+'<g clip-path="url(#seal-'+key+')">'+dot(50,50,45,back)+(view?hills:'')+marks[key]+'</g><circle cx="50" cy="50" r="45" stroke="#805d3133" fill="none"/></svg>';
  };
})(window.FSI);
