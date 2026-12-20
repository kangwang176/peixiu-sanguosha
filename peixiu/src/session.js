// 只恢复本版可继续结算的对局。历史出牌只用于展示，不放回任何实体区域。
function savedZones(u){
 return [u.pile,u.bin,u.table,...u.hand,...u.judge,...u.equip.map(e=>Object.values(e))]
}
function publicView(c,u){
 if(!c||![0,1].includes(c.p))return false;
 if(c.virtual)return c.t==='杀'&&Array.isArray(c.subcards)&&c.subcards.length===2&&c.subcards.every(Number.isInteger);
 if(!Number.isInteger(c.id))return false;
 // 凉州可把手中的黑色宝物当杀，展示名变为杀，原牌按实体编号核对。
 const face=Junzheng.cards[c.id]||(c.extra===true&&u?.hand&&savedZones(u).flat().find(x=>x.id===c.id));
 if(face?.extra&&(c.extra!==true||c.key!==face.key||c.kind!==face.kind||
    c.t==='杀'&&(c.p!==0||!'DR'.includes(face.s))))return false;
 return !!face&&c.s===face.s&&c.r===face.r&&c.pack===face.pack&&(c.t===face.t||c.t==='杀')
}
function validTreasures(u){
 // 旧版没有宝物和 nextId。基础牌已核对为 160 张，所有实体编号已判重；
 // 总数等于下一编号且没有越界编号，才能保证下次授予宝物不会重号。
 const base=Junzheng.cards.length,next=u.nextId===undefined?base:u.nextId;
 const zones=savedZones(u);
 if(next!==zones.reduce((n,zone)=>n+zone.length,0))return false;
 const extras=next===base?[]:zones.flat().filter(c=>c.id>=base);
 if(extras.some(c=>c.id>=next||!Object.hasOwn(Junzheng.extras,c.t)))return false;
 return !u.top||publicView(u.top,u)
}
function validSave(u){
 try{return checkState(u)}catch{return false}
}
// 尽览可能在一张牌结算完毕后触发，也可能暂停外层借刀或濒死结算。
// 只允许已知的两种续接动作携带处理区，不能把任意 pending 当成可执行断点。
function validJinlan(u){
 const x=u.pending,r=x?.resume;
 if(u.turn!==0||x?.t!=='尽览'||!Object.hasOwn(suit,x.s)||!u.used.includes(x.s)||typeof x.bonus!=='boolean'||
    x.bonus&&u.buff?.key!=='闻喜'||!Terrain.step(D.map(u),u.pos,u.mask,x.s).path.length)return false;
 if(r==null)return !u.table.length&&!u.begin&&!u.spread&&!u.move;
 if(r.kind==='missed'){
  const hit=r.x;
  if(hit?.p!==1||hit.need!=='闪'||!D.isSha(hit.t)||hit.n!==1||u.begin||u.spread||u.hp[0]<=0)return false;
  // 借刀杀人 + 一张实体杀，或借刀杀人 + 丈八的两张子牌。
  const offset=u.table[0]?.t==='借刀杀人'?1:0;
  if(!offset&&!(u.buff?.key==='邯郸'&&u.usedTurn?.邯郸&&u.move))return false;
  const card=u.table[offset],weapon=u.equip[1].武器?.t;
  if(u.table.length===offset+2)return hit.t==='杀'&&weapon==='丈八蛇矛';
  return u.table.length===offset+1&&(card.t===hit.t||
    card.t==='杀'&&hit.t==='火杀'&&weapon==='朱雀羽扇')
 }
 if(r.kind!=='afterDamage'||u.hp[0]>1)return false;
 if(u.spread&&(u.spread.p!==1||!['火','雷'].includes(u.spread.element)||
    !Number.isInteger(u.spread.n)||u.spread.n<=0))return false;
 // 玄菟可能已拿走伤害牌，失去体力时也可能没有牌。判断闪电时要保留 begin。
 if(u.begin&&u.table.length&&u.table[0].t!=='闪电')return false;
 if(!u.table.length&&!u.lossSkill&&!['玄菟','并州','句町','邯郸','南涪','祁县'].includes(u.buff?.key))return false;
 return true
}
function checkState(u){
 if(!u||!Object.hasOwn(phaseName,u.phase)||!Junzheng.valid(u))return false;
 const side=p=>p===0||p===1,idx=n=>Number.isInteger(n)&&!!Terrain.maps[n];
 const uint=n=>Number.isInteger(n)&&n>=0&&n<=4294967295;
 if(u.reference!==undefined&&(typeof u.reference!=='boolean'||u.reference&&(!u.compact||!Terrain.reference)))return false;
 if(u.compact!==undefined&&typeof u.compact!=='boolean')return false;
 if(u.aiMode!==undefined&&!['standard','smart'].includes(u.aiMode))return false;
 if(u.skipSelfWuxie!==undefined&&typeof u.skipSelfWuxie!=='boolean')return false;
 if(typeof u.demo!=='boolean'||!(u.requestedMap===-1||idx(u.requestedMap))||!validTreasures(u))return false;
 if(!side(u.turn)||!uint(u.seed)||!uint(u.initial)||!idx(u.start)||!idx(u.m)||!u.order.every(idx)||
  !D.map(u).tiles.includes(u.pos)||!uint(u.mask)||u.mask>=1<<D.map(u).cities.length||!Array.isArray(u.trail)||!u.trail.every(n=>D.map(u).tiles.includes(n)))return false;
 if(u.maxHp!==undefined&&(!Array.isArray(u.maxHp)||u.maxHp.length!==2||u.maxHp.some((n,i)=>!uint(n)||(i===0?n<4:n<1||n>99))))return false;
 if(![u.chain,u.hp].every(x=>Array.isArray(x)&&x.length===2)||u.hp.some((n,i)=>!Number.isInteger(n)||n>(u.maxHp?.[i]||4)))return false;
 const rescuing=u.phase==='jinlan'&&u.pending?.resume?.kind==='afterDamage';
 if(u.phase==='end'?(!side(u.won)||u.hp[u.won]<=0||u.hp[1-u.won]>0):u.hp[1]<=0||u.won!==null||
    (!rescuing&&(u.hp[0]<=0)!==(u.phase==='rescue')))return false;
 if(u.lossSkill!=null&&(!['南涪','句町'].includes(u.lossSkill)||u.turn||!u.buff?.used||
    u.buff.key!==u.lossSkill||u.table.length||(!rescuing&&u.phase!=='rescue')))return false;
 if(![u.round,u.slash,u.steps,u.cities,u.finished,u.played].every(uint)||!Array.isArray(u.used))return false;
 const skill=s=>s&&Object.hasOwn(talents,s.key)&&typeof s.name==='string'&&!/[<>&"]/.test(s.name);
 if(!Array.isArray(u.pool)||!Array.isArray(u.journal)||!u.pool.length||!u.pool.every(skill)||u.buff&&!skill(u.buff)||!u.journal.every(x=>uint(x.r)&&typeof x.msg==='string'&&/^[a-z]*$/.test(x.t)))return false;
 if(u.phase==='pair'&&(!['play','answer','borrow'].includes(u.pairFrom)||!D.canPair({...u,phase:u.pairFrom})))return false;
 const phase=u.phase==='pair'?u.pairFrom:u.phase,x=u.pending;
 if(['play','exchange','choice','discard','stargaze','mianzhu','skillpick'].includes(phase)&&u.turn||phase==='ai'&&!u.turn)return false;
 if(['play','exchange','choice','discard','stargaze','mianzhu','skillpick','ai','end'].includes(phase)&&u.table.length)return false;
 if(['answer','borrow','counter','axe','ice','icepick','fan','qilin','show','fire','harvest'].includes(phase)&&(!x||!Object.hasOwn(info,x.t)))return false;
 if(phase==='target'&&(!x||(!Object.hasOwn(info,x.t)&&!['居巢','临邛'].includes(x.t))))return false;
 if(phase==='jinlan'&&!validJinlan(u))return false;
 if(x?.counters&&(!Array.isArray(x.counters)||x.counters.length>u.table.length||!x.counters.every((c,i)=>side(c.p)&&u.table.at(-1-i).t==='无懈可击')))return false;
 if(x?.remaining&&(!side(x.target)||!Array.isArray(x.remaining)||!x.remaining.every(side)))return false;
 if(x?.base!=null&&(x.t!=='五谷丰登'||x.base!==2||u.buff?.key!=='广陵'||u.table.length<2))return false;
 if(u.move?.handan!=null&&(!Number.isInteger(u.move.handan)||u.table[0]?.id!==u.move.handan||
    u.buff?.key!=='邯郸'||u.usedTurn?.邯郸))return false;
 if(x?.judging&&!u.begin)return false;
 if(u.begin&&(!uint(u.begin.left)||u.begin.left>u.judge[u.turn].length))return false;
 if(phase==='fire'&&(!Object.hasOwn(suit,x.s)||!u.hand[0].some(c=>c.s===x.s)))return false;
 switch(phase){
  case 'choice':return u.offers.length>0&&u.offers.length<=3&&u.offers.every(skill);
  case 'stargaze':{
   if(x?.t!=='琅琊'||!Array.isArray(x.topIds)||!Array.isArray(x.botIds))return false;
   const all=[...x.topIds,...x.botIds],n=all.length;
   if(!n||n>5||n>u.pile.length||new Set(all).size!==n)return false;
   const topSet=new Set(u.pile.slice(u.pile.length-n).map(c=>c.id));
   return all.every(id=>topSet.has(id))
  }
  case 'mianzhu':{
   if(x?.t!=='绵竹'||!Array.isArray(x.cardIds)||!Array.isArray(x.pickIds))return false;
   const n=x.cardIds.length;
   if(!n||n>3||n>u.pile.length)return false;
   const topIds=u.pile.slice(u.pile.length-n).reverse().map(c=>c.id);
   if(!x.cardIds.every((id,i)=>id===topIds[i]))return false;
   const seen=new Set();
   for(const id of x.pickIds){
    if(!x.cardIds.includes(id))return false;
    const bk=D.bigKind(u.pile.find(c=>c.id===id));
    if(seen.has(bk))return false;seen.add(bk)
   }
   return true
  }
  case 'skillpick':return !!x&&Object.hasOwn(talents,x.t)&&['confirm','target','board','cards'].includes(x.mode);
  case 'axe':return D.axePool(u,0).length>=2;
  case 'icepick':return x.t==='寒冰剑'&&uint(x.left)&&x.left>=1&&x.left<=2&&uint(x.picked)&&x.left+x.picked===2&&!!(u.hand[1].length||Object.keys(u.equip[1]).length);
  case 'fan':return x.t==='杀'&&u.equip[0].武器?.t==='朱雀羽扇'&&uint(x.power)&&x.power>=1;
  case 'qilin':return D.isSha(x.t)&&u.equip[0].武器?.t==='麒麟弓'&&!!(u.equip[1].防御马||u.equip[1].进攻马);
  case 'zangke':return x?.t==='牂牁'&&u.buff?.key==='牂牁'&&!u.buff.used&&(x.step==='own'?!!(u.hand[0].length||Object.keys(u.equip[0]).length):x.step==='foe'&&!!(u.hand[1].length||Object.keys(u.equip[1]).length));
  case 'handan':{
   if(x?.t!=='邯郸'||u.buff?.key!=='邯郸'||u.buff.used||u.usedTurn?.邯郸||!Number.isInteger(x.cardId))return false;
   if(x.from==='main')return u.table[0]?.id===x.cardId;
   if(x.from==='bin')return u.bin.some(c=>c.id===x.cardId);
   return false
  }
  case 'answer':return ['闪','杀'].includes(x.need)&&uint(x.n)&&x.n>0;
  case 'borrow':return !!u.turn&&x.t==='借刀杀人'&&!!u.equip[0].武器;
  case 'target':return !!D.board(u,1).length;
  case 'harvest':return u.table.length===2+D.harvestBase(u)&&x.t==='五谷丰登'&&x.target===0;
  case 'show':return !!u.hand[0].length;
  case 'counter':return u.hand[0].some(c=>c.t==='无懈可击');
  case 'exchange':return !u.swapped&&!!(u.hand[0].length||Object.keys(u.equip[0]).length);
  case 'discard':return u.hand[0].length>D.handLimit(u,0);
  default:return true
 }
}
