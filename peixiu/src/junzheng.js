/* FreeKill v0.5.25 离线牌包。编辑 pack-runtime.js 和 compile-pack.cjs 后重建。
   原始 Lua 与 GPL 许可位于 vendor/，生成的数据不包含客户端、美术或对局状态。 */
const Junzheng=(()=>{
 const {specs,rows,spear}={"specs":{"杀":{"key":"slash","kind":"基本","trueName":"slash","range":0,"nature":"NormalDamage","passive":false,"multi":false},"闪":{"key":"jink","kind":"基本","trueName":"jink","range":0,"nature":"","passive":true,"multi":false},"桃":{"key":"peach","kind":"基本","trueName":"peach","range":0,"nature":"","passive":false,"multi":false},"过河拆桥":{"key":"dismantlement","kind":"锦囊","trueName":"dismantlement","range":0,"nature":"","passive":false,"multi":false},"顺手牵羊":{"key":"snatch","kind":"锦囊","trueName":"snatch","range":0,"nature":"","passive":false,"multi":false},"决斗":{"key":"duel","kind":"锦囊","trueName":"duel","range":0,"nature":"NormalDamage","passive":false,"multi":false},"借刀杀人":{"key":"collateral","kind":"锦囊","trueName":"collateral","range":0,"nature":"","passive":false,"multi":false},"无中生有":{"key":"ex_nihilo","kind":"锦囊","trueName":"ex_nihilo","range":0,"nature":"","passive":false,"multi":false},"无懈可击":{"key":"nullification","kind":"锦囊","trueName":"nullification","range":0,"nature":"","passive":true,"multi":false},"南蛮入侵":{"key":"savage_assault","kind":"锦囊","trueName":"savage_assault","range":0,"nature":"NormalDamage","passive":false,"multi":true},"万箭齐发":{"key":"archery_attack","kind":"锦囊","trueName":"archery_attack","range":0,"nature":"NormalDamage","passive":false,"multi":true},"桃园结义":{"key":"god_salvation","kind":"锦囊","trueName":"god_salvation","range":0,"nature":"","passive":false,"multi":true},"五谷丰登":{"key":"amazing_grace","kind":"锦囊","trueName":"amazing_grace","range":0,"nature":"","passive":false,"multi":true},"闪电":{"key":"lightning","kind":"延时","trueName":"lightning","range":0,"nature":"ThunderDamage","passive":false,"multi":false},"乐不思蜀":{"key":"indulgence","kind":"延时","trueName":"indulgence","range":0,"nature":"","passive":false,"multi":false},"诸葛连弩":{"key":"crossbow","kind":"武器","trueName":"crossbow","range":1,"nature":"","passive":false,"multi":false},"青釭剑":{"key":"qinggang_sword","kind":"武器","trueName":"qinggang_sword","range":2,"nature":"","passive":false,"multi":false},"寒冰剑":{"key":"ice_sword","kind":"武器","trueName":"ice_sword","range":2,"nature":"","passive":false,"multi":false},"雌雄双股剑":{"key":"double_swords","kind":"武器","trueName":"double_swords","range":2,"nature":"","passive":false,"multi":false},"青龙偃月刀":{"key":"blade","kind":"武器","trueName":"blade","range":3,"nature":"","passive":false,"multi":false},"丈八蛇矛":{"key":"spear","kind":"武器","trueName":"spear","range":3,"nature":"","passive":false,"multi":false},"贯石斧":{"key":"axe","kind":"武器","trueName":"axe","range":3,"nature":"","passive":false,"multi":false},"方天画戟":{"key":"halberd","kind":"武器","trueName":"halberd","range":4,"nature":"","passive":false,"multi":false},"麒麟弓":{"key":"kylin_bow","kind":"武器","trueName":"kylin_bow","range":5,"nature":"","passive":false,"multi":false},"八卦阵":{"key":"eight_diagram","kind":"防具","trueName":"eight_diagram","range":0,"nature":"","passive":false,"multi":false},"仁王盾":{"key":"nioh_shield","kind":"防具","trueName":"nioh_shield","range":0,"nature":"","passive":false,"multi":false},"的卢":{"key":"dilu","kind":"防御马","trueName":"dilu","range":0,"nature":"","passive":false,"multi":false},"绝影":{"key":"jueying","kind":"防御马","trueName":"jueying","range":0,"nature":"","passive":false,"multi":false},"爪黄飞电":{"key":"zhuahuangfeidian","kind":"防御马","trueName":"zhuahuangfeidian","range":0,"nature":"","passive":false,"multi":false},"赤兔":{"key":"chitu","kind":"进攻马","trueName":"chitu","range":0,"nature":"","passive":false,"multi":false},"大宛":{"key":"dayuan","kind":"进攻马","trueName":"dayuan","range":0,"nature":"","passive":false,"multi":false},"紫骍":{"key":"zixing","kind":"进攻马","trueName":"zixing","range":0,"nature":"","passive":false,"multi":false},"雷杀":{"key":"thunder__slash","kind":"基本","trueName":"slash","range":0,"nature":"ThunderDamage","passive":false,"multi":false},"火杀":{"key":"fire__slash","kind":"基本","trueName":"slash","range":0,"nature":"FireDamage","passive":false,"multi":false},"酒":{"key":"analeptic","kind":"基本","trueName":"analeptic","range":0,"nature":"","passive":false,"multi":false},"铁索连环":{"key":"iron_chain","kind":"锦囊","trueName":"iron_chain","range":0,"nature":"","passive":false,"multi":true},"火攻":{"key":"fire_attack","kind":"锦囊","trueName":"fire_attack","range":0,"nature":"FireDamage","passive":false,"multi":false},"兵粮寸断":{"key":"supply_shortage","kind":"延时","trueName":"supply_shortage","range":0,"nature":"","passive":false,"multi":false},"古锭刀":{"key":"guding_blade","kind":"武器","trueName":"guding_blade","range":2,"nature":"","passive":false,"multi":false},"朱雀羽扇":{"key":"fan","kind":"武器","trueName":"fan","range":4,"nature":"","passive":false,"multi":false},"藤甲":{"key":"vine","kind":"防具","trueName":"vine","range":0,"nature":"","passive":false,"multi":false},"白银狮子":{"key":"silver_lion","kind":"防具","trueName":"silver_lion","range":0,"nature":"","passive":false,"multi":false},"骅骝":{"key":"hualiu","kind":"防御马","trueName":"hualiu","range":0,"nature":"","passive":false,"multi":false}},"rows":[[65,"标准","决斗","R",1],[85,"标准","闪电","R",1],[94,"标准","雌雄双股剑","R",2],[100,"标准","八卦阵","R",2],[54,"标准","过河拆桥","R",3],[60,"标准","顺手牵羊","R",3],[55,"标准","过河拆桥","R",4],[61,"标准","顺手牵羊","R",4],[95,"标准","青龙偃月刀","R",5],[104,"标准","绝影","R",5],[87,"标准","乐不思蜀","R",6],[92,"标准","青釭剑","R",6],[1,"标准","杀","R",7],[78,"标准","南蛮入侵","R",7],[2,"标准","杀","R",8],[3,"标准","杀","R",8],[4,"标准","杀","R",9],[5,"标准","杀","R",9],[6,"标准","杀","R",10],[7,"标准","杀","R",10],[62,"标准","顺手牵羊","R",11],[74,"标准","无懈可击","R",11],[56,"标准","过河拆桥","R",12],[96,"标准","丈八蛇矛","R",12],[79,"标准","南蛮入侵","R",13],[107,"标准","大宛","R",13],[82,"标准","桃园结义","L",1],[81,"标准","万箭齐发","L",1],[31,"标准","闪","L",2],[32,"标准","闪","L",2],[46,"标准","桃","L",3],[83,"标准","五谷丰登","L",3],[47,"标准","桃","L",4],[84,"标准","五谷丰登","L",4],[99,"标准","麒麟弓","L",5],[106,"标准","赤兔","L",5],[48,"标准","桃","L",6],[89,"标准","乐不思蜀","L",6],[49,"标准","桃","L",7],[70,"标准","无中生有","L",7],[50,"标准","桃","L",8],[71,"标准","无中生有","L",8],[51,"标准","桃","L",9],[72,"标准","无中生有","L",9],[22,"标准","杀","L",10],[23,"标准","杀","L",10],[24,"标准","杀","L",11],[73,"标准","无中生有","L",11],[52,"标准","桃","L",12],[59,"标准","过河拆桥","L",12],[33,"标准","闪","L",13],[105,"标准","爪黄飞电","L",13],[66,"标准","决斗","D",1],[90,"标准","诸葛连弩","D",1],[8,"标准","杀","D",2],[101,"标准","八卦阵","D",2],[9,"标准","杀","D",3],[57,"标准","过河拆桥","D",3],[10,"标准","杀","D",4],[58,"标准","过河拆桥","D",4],[11,"标准","杀","D",5],[103,"标准","的卢","D",5],[12,"标准","杀","D",6],[88,"标准","乐不思蜀","D",6],[13,"标准","杀","D",7],[80,"标准","南蛮入侵","D",7],[14,"标准","杀","D",8],[15,"标准","杀","D",8],[16,"标准","杀","D",9],[17,"标准","杀","D",9],[18,"标准","杀","D",10],[19,"标准","杀","D",10],[20,"标准","杀","D",11],[21,"标准","杀","D",11],[68,"标准","借刀杀人","D",12],[75,"标准","无懈可击","D",12],[69,"标准","借刀杀人","D",13],[76,"标准","无懈可击","D",13],[91,"标准","诸葛连弩","U",1],[67,"标准","决斗","U",1],[34,"标准","闪","U",2],[35,"标准","闪","U",2],[36,"标准","闪","U",3],[63,"标准","顺手牵羊","U",3],[37,"标准","闪","U",4],[64,"标准","顺手牵羊","U",4],[38,"标准","闪","U",5],[97,"标准","贯石斧","U",5],[25,"标准","杀","U",6],[39,"标准","闪","U",6],[26,"标准","杀","U",7],[40,"标准","闪","U",7],[27,"标准","杀","U",8],[41,"标准","闪","U",8],[28,"标准","杀","U",9],[42,"标准","闪","U",9],[29,"标准","杀","U",10],[43,"标准","闪","U",10],[44,"标准","闪","U",11],[45,"标准","闪","U",11],[53,"标准","桃","U",12],[98,"标准","方天画戟","U",12],[30,"标准","杀","U",13],[108,"标准","紫骍","U",13],[93,"EX","寒冰剑","R",2],[86,"EX","闪电","L",12],[102,"EX","仁王盾","D",2],[77,"EX","无懈可击","U",12],[139,"军争","古锭刀","R",1],[141,"军争","藤甲","R",2],[123,"军争","酒","R",3],[113,"军争","雷杀","R",4],[114,"军争","雷杀","R",5],[115,"军争","雷杀","R",6],[116,"军争","雷杀","R",7],[117,"军争","雷杀","R",8],[124,"军争","酒","R",9],[137,"军争","兵粮寸断","R",10],[128,"军争","铁索连环","R",11],[129,"军争","铁索连环","R",12],[160,"军争","无懈可击","R",13],[158,"军争","无懈可击","L",1],[134,"军争","火攻","L",2],[135,"军争","火攻","L",3],[118,"军争","火杀","L",4],[154,"军争","桃","L",5],[155,"军争","桃","L",6],[119,"军争","火杀","L",7],[145,"军争","闪","L",8],[146,"军争","闪","L",9],[120,"军争","火杀","L",10],[147,"军争","闪","L",11],[148,"军争","闪","L",12],[159,"军争","无懈可击","L",13],[143,"军争","白银狮子","D",1],[142,"军争","藤甲","D",2],[125,"军争","酒","D",3],[138,"军争","兵粮寸断","D",4],[109,"军争","雷杀","D",5],[110,"军争","雷杀","D",6],[111,"军争","雷杀","D",7],[112,"军争","雷杀","D",8],[126,"军争","酒","D",9],[130,"军争","铁索连环","D",10],[131,"军争","铁索连环","D",11],[132,"军争","铁索连环","D",12],[133,"军争","铁索连环","D",13],[140,"军争","朱雀羽扇","U",1],[156,"军争","桃","U",2],[157,"军争","桃","U",3],[121,"军争","火杀","U",4],[122,"军争","火杀","U",5],[149,"军争","闪","U",6],[150,"军争","闪","U",7],[151,"军争","闪","U",8],[127,"军争","酒","U",9],[152,"军争","闪","U",10],[153,"军争","闪","U",11],[136,"军争","火攻","U",12],[144,"军争","骅骝","U",13]],"spear":{"skill":"spear","as":"slash","cost":2}};
 const ranks=['A',2,3,4,5,6,7,8,9,10,'J','Q','K'];
 const extras={
  虚妄之冕:Object.freeze({t:'虚妄之冕',s:'D',r:4,pack:'山河图',kind:'宝物',key:'xuwang_crown',extra:true}),
  螭纹玉佩:Object.freeze({t:'螭纹玉佩',s:'L',r:5,pack:'山河图',kind:'宝物',key:'chiwen_jade',extra:true})
 };
 for(const [t,e] of Object.entries(extras)){
  specs[t]={key:e.key,kind:e.kind,trueName:e.key,range:0,nature:'',passive:false,multi:false};
 }
 const kinds={},range={};
 for(const [t,s] of Object.entries(specs)){
  kinds[t]=s.kind;
  if(s.range)range[t]=s.range;
  Object.freeze(s)
 }
 const cards=rows.map(([fkRow,pack,t,s,n],id)=>Object.freeze({id,t,s,r:ranks[n-1],pack,kind:kinds[t],key:specs[t].key,fkRow}));
 // FreeKill 的视为技以子牌持有实体 ID。双色为无色，多张不继承花色、点数。
 function virtual(t,list){
  if(specs[t]?.key!==spear.as||list.length!==spear.cost||new Set(list.map(x=>x.id)).size!==spear.cost)throw Error('丈八需要两张不同手牌');
  const colors=new Set(list.map(c=>'DR'.includes(c.s)?'black':'red'));
  return {virtual:true,skillName:spear.skill,t,subcards:list.map(c=>c.id),s:null,r:null,
   black:colors.size===1&&colors.has('black'),color:colors.size===1?[...colors][0]:'none'}
 }
 function spawn(t,id){
  const e=extras[t];
  if(!e||!Number.isInteger(id)||id<cards.length)throw Error('无效宝物牌');
  return Object.freeze({...e,id})
 }
 // 只统计实体区域。战报、牌面预览和历史快照不持有牌。
 function valid(g){
  try{
   if(![g.hand,g.equip,g.judge].every(z=>Array.isArray(z)&&z.length===2))return false;
   if(!g.equip.every(z=>Object.entries(z).every(([k,c])=>['防具','武器','进攻马','防御马','宝物'].includes(k)&&c.kind===k)))return false;
   if(!g.judge.every(z=>z.every(c=>c.kind==='延时')&&new Set(z.map(c=>c.t)).size===z.length))return false;
   const zones=[g.pile,g.bin,...g.hand,...g.judge,...g.equip.map(x=>Object.values(x)),g.table];
   if(!zones.every(Array.isArray))return false;
   const saved=zones.flat(),seen=new Set();
   let baseCount=0;
   for(const c of saved){
    if(!Number.isInteger(c.id)||c.id<0||c.virtual||seen.has(c.id))return false;
    if(c.id<cards.length){
     const face=cards[c.id];
     if(!face||!Object.keys(face).every(k=>c[k]===face[k]))return false;
     baseCount++
    }else{
     const ex=extras[c.t];
     if(!ex||!c.extra||!Object.keys(ex).every(k=>c[k]===ex[k]))return false
    }
    seen.add(c.id)
   }
   return baseCount===cards.length
  }catch{return false}
 }
 return {cards:Object.freeze(cards),kinds:Object.freeze(kinds),ranks:Object.freeze(ranks),valid,virtual,spawn,
   extras:Object.freeze(extras),range:Object.freeze(range),specs:Object.freeze(specs),spear:Object.freeze(spear)}
})();
