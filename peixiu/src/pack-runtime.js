/* FreeKill v0.5.25 离线牌包。编辑 pack-runtime.js 和 compile-pack.cjs 后重建。
   原始 Lua 与 GPL 许可位于 vendor/，生成的数据不包含客户端、美术或对局状态。 */
const Junzheng=(()=>{
 const {specs,rows,spear}=/*PACK*/null;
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
