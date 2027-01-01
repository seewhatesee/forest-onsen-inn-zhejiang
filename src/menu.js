// The catalogue stays available to speech and the album. Only the current shelf can be ordered.
(function(F){
  'use strict';
  const cfg=F.CONFIG;
  const cities=['武义','开化','奉化','舟山','临安','杭州','诸暨'];
  for(const d of cfg.items)if(['taro','wuyang','wonton'].includes(d.id))d.city='武义';
  const recipes=[
    ['诸暨','ciwu','次坞打面','Cìwù dǎmiàn','一碗','🍜','手工打制的面条，吃起来很有嚼劲。'],
    ['诸暨','tuanyuan','西施团圆饼','Xīshī tuányuánbǐng','一块','🫓','圆圆的饼，藏着咸香的馅。'],
    ['诸暨','shijian','西施石笕茶','Xīshī Shíjiǎn chá','一杯','🍵','看看杯中的茶芽舒展开来。'],
    ['开化','longding','开化龙顶茶','Kāihuà Lóngdǐng chá','一杯','🍵','杯中嫩芽舒展，像一片小小的春山。'],
    ['开化','riverfish','清水鱼','qīngshuǐyú','一盘','🐟','溪水清清，尝一口山里的鲜味。'],
    ['奉化','layercake','千层饼','qiāncéngbǐng','一块','🫓','轻轻掰开，能看到薄薄的酥层。'],
    ['奉化','peach','水蜜桃','shuǐmìtáo','一个','🍑','桃尖染上粉红，咬一口满是果汁。'],
    ['奉化','tarohead','芋艿头','yùnǎitóu','一份','🍠','切开粗糙的外皮，露出粉糯的芋肉。'],
    ['舟山','seafood','海鲜面','hǎixiānmiàn','一碗','🍜','面条上卧着弯弯的虾。'],
    ['舟山','hairtail','带鱼','dàiyú','一盘','🐟','带鱼身形细长，像银色的带子。'],
    ['舟山','crab','梭子蟹','suōzi xiè','一只','🦀','看蟹壳两边的尖角，像不像一把织布梭？'],
    ['临安','hickory','山核桃','shānhétao','一碟','🌰','硬硬的果壳里藏着香脆的果仁。'],
    ['临安','shoots','笋干','sǔngān','一碟','🎋','鲜笋晒成笋干，留住春天的滋味。'],
    ['杭州','longjing','西湖龙井茶','Xīhú Lóngjǐng chá','一杯','🍵','龙井茶叶扁扁的，泡开后在水里舒展。'],
    ['杭州','dingsheng','定胜糕','dìngshènggāo','一块','🌸','粉红的米糕收着腰，名字带着美好祝愿。'],
    ['杭州','congbao','葱包桧','cōngbāohuì','一份','🌯','薄饼裹着油条和葱，压烤得香脆。'],
    ['杭州','osmanthus','桂花糕','guìhuāgāo','一块','🍰','白色糕面上，点点金桂像小星星。'],
    ['春','qingtuan','青团','qīngtuán','一个','🟢','青绿色的团子里藏着甜馅。'],
    ['夏','melonjuice','西瓜汁','xīguāzhī','一杯','🍉','夏天的清凉，装进一杯西瓜汁。'],
    ['秋','chestnut','糖炒栗子','tángchǎo lìzi','一袋','🌰','剥开棕色硬壳，里面是金黄的栗仁。'],
    ['冬','tangyuan','汤圆','tāngyuán','一碗','🥣','白白圆圆的汤圆，热汤里浮起团圆的祝福。']
  ];
  const units={'一杯':'a cup of','一盘':'a plate of','一块':'a piece of','一个':'a','一份':'a serving of','一碗':'a bowl of','一只':'a','一碟':'a small plate of','一袋':'a bag of'};
  for(const [place,id,zh,en,unit,icon,note] of recipes){
    const seasonal=place.length===1;
    cfg.items.push({id,zh,en,unit,icon,note,culture:'CN',unlockDay:1,category:unit==='一杯'?'drink':'food',
      phrase:units[unit]+' '+en,...(seasonal?{season:place}:{city:place})});
  }
  F.menuAt=function(index,day){
    const season=[null,'春','夏','夏','秋','冬','春'][index];
    const catalogue=cfg.items.concat(cfg.enableExtensionItems?cfg.extensionItems:[]);
    const stock=catalogue.filter(d=>d.unlockDay<=day&&(!d.city||d.city===cities[index])&&(!d.season||d.season===season));
    const counts={};
    return stock.filter(d=>d.city||d.season).concat(stock.filter(d=>!d.city&&!d.season))
      .filter(d=>(counts[d.category]=(counts[d.category]||0)+1)<=4);
  };
  F.orderFrom=function(stock,size,words){
    const local=stock.filter(d=>d.city),seasonal=stock.filter(d=>d.season),shared=stock.filter(d=>!d.city&&!d.season);
    const roll=Math.random()*(seasonal.length?10:8);
    const primary=roll<5?local:roll<8?shared:seasonal;
    const sample=list=>list[Math.floor(Math.random()*list.length)];
    const first=sample(primary.length?primary:stock);
    const result=[first];
    const other=Array.from(new Set(stock.map(d=>d.category))).filter(c=>c!==first.category);
    while(result.length<size&&other.length){
      const cat=other.splice(Math.floor(Math.random()*other.length),1)[0];
      const pool=stock.filter(d=>d.category===cat).sort((a,b)=>(words[a.id]||0)-(words[b.id]||0));
      result.push(sample(Math.random()<.55?pool.slice(0,Math.ceil(pool.length/2)):pool));
    }
    return result;
  };
})(window.FSI);
