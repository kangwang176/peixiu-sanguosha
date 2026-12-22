// 在完整牌堆中抽取固定场景。跨阶段存档用 JSON 往返，避免测试依赖对象引用。
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=['terrain.js','junzheng.js','duel.js','session.js','ui.js']
 .map(name=>fs.readFileSync(path.join(__dirname,name),'utf8')).join('\n');
const {Duel:D,Junzheng:J,validSave,views}=vm.runInNewContext(source+`
;({Duel,Junzheng,validSave,views(state,c,p=0){
 g=state;
 return {face:cardView(c,-1),detail:gearView(p,true),zone:gearView(p),selectable:ownCards().some(x=>x.id===c.id)}
}})`,
 {document:{getElementById:()=>null}});
const matches=(c,name)=>[c.t,c.s+c.t,c.s+c.r+c.t].includes(name);
const names=cards=>Array.from(cards,c=>c.t);
const reload=g=>JSON.parse(JSON.stringify(g));
let checks=0,tests=0;
function test(name,fn){fn();tests++;console.log('PASS',name)}
function check(g){
 checks++;
 assert.ok(J.valid(g));
 assert.ok(validSave(reload(g)),'规则断点无法存档 '+g.phase+' '+g.buff?.key);
 const zones=[g.pile,g.bin,g.table,...g.hand,...g.judge,...g.equip.map(e=>Object.values(e))];
 const cards=zones.flat(),base=cards.filter(c=>c.id<160),extras=cards.filter(c=>c.id>=160);
 assert.deepEqual(base.map(c=>c.id).sort((a,b)=>a-b),Array.from({length:160},(_,i)=>i));
 assert.equal(g.nextId,160+extras.length);
 assert.deepEqual(extras.map(c=>c.id).sort((a,b)=>a-b),Array.from({length:extras.length},(_,i)=>i+160));
 for(const c of extras){
  assert.ok(c.extra===true&&c.kind==='宝物'&&c.pack==='山河图');
  assert.ok(c.t==='虚妄之冕'&&c.s==='D'&&c.r===4||c.t==='螭纹玉佩'&&c.s==='L'&&c.r===5)
 }
 if(['play','ai','discard','choice','end'].includes(g.phase))assert.equal(g.table.length,0);
 if(g.phase==='counter'){
  const depth=g.pending.counters?.length||0;
  assert.equal(!!g.pending.negated,!!(depth%2));
  if(depth)assert.ok(g.table.slice(-depth).every(c=>c.t==='无懈可击'));
 }
}
function setup(me=[],foe=[],top=[],{ai=false,gear=[[],[]],judge=[[],[]]}={}){
 const g=D.create({seed:49,start:0}),pool=J.cards.slice();
 function take(name){
  const i=pool.findIndex(c=>matches(c,name));
  assert.ok(i>=0,'场景缺牌 '+name);return pool.splice(i,1)[0]
 }
 g.hand=[me.map(take),foe.map(take)];
 g.equip=gear.map(items=>Object.fromEntries(items.map(take).map(c=>[c.kind,c])));
 g.judge=judge.map(items=>items.map(take));
 g.pile=pool.concat(top.map(take).reverse());
 if(ai){g.phase='ai';g.turn=1;g.aiPlays=0}
 check(g);return g
}
function act(g,cmd,ids=[],opts={}){D.act(g,cmd,ids,opts);check(g)}
function use(g,name,opts={}){
 const c=g.hand[0].find(c=>matches(c,name));assert.ok(c,'无手牌 '+name);
 act(g,'confirm',[c.id],{walk:false,...opts})
}
const tick=g=>act(g,'tick'),pass=g=>act(g,'pass'),pick=(g,index)=>act(g,'choose',[],{index});
const phase=(g,name)=>assert.equal(g.phase,name);
const wx='无懈可击';
// 固定起始州为并州。获技时先明确放弃可选的决斗，再让士兵判定、摸牌。
function declineDuel(g){
 phase(g,'choice');assert.equal(g.offers[0].key,'并州');
 pick(g,0);phase(g,'skillpick');assert.equal(g.pending.t,'并州');
 assert.equal(g.pending.mode,'confirm');pass(g);phase(g,'ai')
}
test('六张无懈连续反制，断点恢复后逐张释放，原锦囊只结算一次',()=>{
 let g=setup(['无中生有',wx,wx,wx],[wx,wx,wx],['闪','桃']);
 use(g,'无中生有');
 for(let i=0;i<3;i++){
  phase(g,'counter');assert.equal(g.table.length,2+i*2);assert.equal(g.bin.length,0);
  g=reload(g);use(g,wx)
 }
 phase(g,'play');assert.deepEqual(names(g.hand[0]),['闪','桃']);
 assert.equal(g.bin.length,7);assert.equal(g.steps,0)
});
test('火攻、顺手、拆桥在无懈链中失去最后目标手牌，双方均结束结算',()=>{
 for(const t of ['火攻','顺手牵羊','过河拆桥']){
  const a=setup([t,wx],[wx]);
  use(a,t);phase(a,'counter');use(a,wx);phase(a,'play');
  const b=setup([wx],[t,wx],[],{ai:true});
  tick(b);phase(b,'counter');use(b,wx);phase(b,'ai');
  for(const g of [a,b]){
   assert.equal(g.hand.flat().length,0);assert.equal(g.bin.length,3);
   assert.equal(g.hp.join(),'4,4')
  }
 }
});
test('五谷先亮牌，分别反制两名角色，未取得的明牌进入弃牌堆',()=>{
 let g=setup(['五谷丰登',wx],[wx],['闪','桃']);
 use(g,'五谷丰登');phase(g,'counter');assert.equal(g.pending.target,0);
 assert.deepEqual(names(g.table),['五谷丰登','闪','桃',wx]);
 g=reload(g);pass(g);phase(g,'counter');assert.equal(g.pending.target,1);
 assert.deepEqual(names(g.table),['五谷丰登','闪','桃']);
 use(g,wx);phase(g,'play');assert.equal(g.hand.flat().length,0);assert.equal(g.bin.length,5);
 const a=setup(['五谷丰登'],[],[wx,'桃']);
 use(a,'五谷丰登');phase(a,'harvest');pick(a,0);phase(a,'counter');
 use(a,wx);phase(a,'play');assert.equal(a.hand[1].length,0);assert.ok(names(a.bin).includes('桃'));
 const b=setup([wx],['五谷丰登'],['桃','闪'],{ai:true});
 tick(b);phase(b,'counter');use(b,wx,{walk:true});phase(b,'harvest');
 pick(b,1);phase(b,'ai');assert.deepEqual(names(b.hand[0]),['闪']);assert.equal(b.steps,0)
});
test('五谷在两堆仅剩一张或没有牌时不会等待不存在的选项',()=>{
 for(const left of [0,1]){
  const g=setup(['五谷丰登'],[],['闪']);
  g.hand[0].push(...g.pile.splice(0,g.pile.length-left));check(g);
  use(g,'五谷丰登');
  // 牌堆移入手牌后也含无懈。允许自己的五谷结算，继续检查空牌堆。
  if(g.phase==='counter'){assert.equal(g.pending.target,0);pass(g)}
  phase(g,'play');assert.equal(g.hand[0].length,159);
  assert.deepEqual(names(g.bin),['五谷丰登'])
 }
});
test('桃园只为受伤者结算，单目标无懈不会取消另一方的回复，己方回合可自无懈拆顺走图与双无懈反制',()=>{
 const g=setup(['桃园结义'],[wx]);g.hp=[2,3];
 use(g,'桃园结义');phase(g,'play');assert.equal(g.hp.join(),'2,4');
 const x=setup(['桃园结义',wx],[]);x.hp=[3,2];
 use(x,'桃园结义');phase(x,'counter');assert.equal(x.pending.target,0);assert.equal(x.hp[0],3);
 pass(x);phase(x,'counter');assert.equal(x.pending.target,1);assert.equal(x.hp[0],4);
 use(x,wx);assert.equal(x.hp.join(),'4,2');
 const y=setup(['桃园结义',wx],[wx]);
 use(y,'桃园结义');phase(y,'play');assert.equal(y.hand.flat().length,2);
 // 己方拆/顺可自无懈走图，且双无懈反制后原锦囊照常生效
 let s1=setup(['过河拆桥','U无懈可击'],['闪']);
 use(s1,'过河拆桥');phase(s1,'counter');assert.equal(!!s1.pending.negated,false);
 s1=reload(s1);use(s1,'U无懈可击',{walk:true});phase(s1,'play');
 assert.equal(s1.steps,1);assert.equal(s1.hand[1].length,1);assert.equal(s1.bin.length,2);
 let s2=setup(['顺手牵羊','U无懈可击','L无懈可击'],['桃']);
 use(s2,'顺手牵羊');phase(s2,'counter');use(s2,'U无懈可击',{walk:true});
 phase(s2,'counter');assert.equal(s2.pending.negated,true);
 s2=reload(s2);use(s2,'L无懈可击',{walk:true});phase(s2,'play');
 assert.equal(s2.steps,2);assert.deepEqual(names(s2.hand[0]),['桃']);assert.equal(s2.hand[1].length,0);
});
test('双目标铁索按顺序分别反制，重铸不打开反制链',()=>{
 const g=setup(['铁索连环'],[wx]);
 use(g,'铁索连环',{mode:'both'});phase(g,'play');
 assert.deepEqual(Array.from(g.chain),[true,false]);assert.equal(g.bin.length,2);
 const x=setup(['铁索连环'],[wx],['杀']);
 act(x,'reforge',[x.hand[0][0].id]);assert.deepEqual(names(x.hand[1]),[wx]);
 assert.deepEqual(names(x.hand[0]),['杀']);assert.ok(!x.chain.some(Boolean))
});
test('回合内使用无懈、借刀后的闪或自救桃可走图，打出决斗杀不触发',()=>{
 const a=setup(['无中生有','U无懈可击'],[wx],['闪','酒','杀']);
 use(a,'无中生有',{walk:true});use(a,wx,{walk:true});
 assert.equal(a.steps,2);assert.equal(a.pos,0);assert.equal(a.hand[0].length,3);
 const b=setup(['借刀杀人','U闪'],['杀'],[],{gear:[[],['青釭剑']]});
 use(b,'借刀杀人');phase(b,'answer');use(b,'闪',{walk:true});
 assert.equal(b.steps,1);assert.equal(b.hp[0],4);
 const c=setup(['火杀','U桃']);c.hp[0]=1;c.chain=[true,true];
 use(c,'火杀');phase(c,'rescue');use(c,'桃',{walk:true});
 assert.equal(c.steps,1);assert.equal(c.hp[0],1);assert.equal(c.hp[1],3);
 const d=setup(['决斗','U杀'],['杀']);
 use(d,'决斗');use(d,'杀',{walk:true});assert.equal(d.steps,0);assert.equal(d.slash,0)
});
test('连环传导按受伤方各自防具修正，首位死亡时清理待传导状态',()=>{
 const g=setup(['酒','火杀'],[],[],{gear:[['白银狮子'],['藤甲']]});g.chain=[true,true];
 use(g,'酒');use(g,'火杀');assert.equal(g.hp.join(),'3,1');assert.ok(!g.chain.some(Boolean));
 const x=setup(['火杀']);x.chain=[true,true];x.hp[1]=1;
 use(x,'火杀');phase(x,'end');assert.equal(x.hp[0],4);assert.equal(x.spread,null)
});
test('闪电转移遵循后放先判，双闪电留置不妨碍其余判定',()=>{
 const g=setup([],[],['L闪','闪','杀'],{judge:[['兵粮寸断'],['闪电']]});
 act(g,'end');declineDuel(g);assert.deepEqual(names(g.judge[0]),['兵粮寸断','闪电']);
 const x=setup([],[],['L闪','D杀','杀','闪'],{judge:[['闪电'],['乐不思蜀','闪电']]});
 const bolt=x.judge[1][1].id;act(x,'end');declineDuel(x);
 assert.equal(x.judge[1][0].id,bolt);assert.equal(x.skip,true);
 assert.deepEqual(names(x.hand[1]),['杀','闪']);assert.equal(x.hp[1],4)
});
test('玩家兵粮和乐连续判定，分别跳过摸牌与出牌，照常择技',()=>{
 const g=setup(['U闪','L闪','D杀','R杀'],[],['D杀','U闪'],{judge:[['兵粮寸断','乐不思蜀'],[]],ai:true});
 tick(g);phase(g,'choice');assert.equal(g.hand[0].length,4);
 assert.equal(g.judge[0].length,0);assert.equal(g.round,2);assert.ok(g.offers.length>0)
});
test('士兵与玩家共用距离、重复延时、借刀目标和出杀次数限制',()=>{
 const a=setup(['闪'],['杀','顺手牵羊','兵粮寸断','乐不思蜀'],[],
   {gear:[['绝影'],[]],judge:[['乐不思蜀'],[]],ai:true});
 tick(a);assert.equal(a.turn,0);assert.equal(a.hand[1].length,4);assert.equal(a.aiPlays,0);
 const b=setup(['闪'],['借刀杀人'],[],{gear:[['诸葛连弩'],['绝影']],ai:true});
 tick(b);assert.equal(b.turn,0);assert.equal(b.hand[1].length,1);
 const c=setup([],['酒','杀','雷杀'],[],{ai:true});
 c.buff={name:'武都',key:'武都',used:false};
 tick(c);tick(c);phase(c,'answer');pass(c);tick(c);
 assert.equal(c.hp[0],2);assert.equal(c.hand[1].length,1);assert.equal(c.turn,0)
});
test('士兵可主动丈八，也可响应决斗、借刀或南蛮，同样只消耗两张手牌',()=>{
 const gear=[[],['丈八蛇矛']];
 let a=setup(['闪'],['闪','桃'],[],{gear,ai:true});
 tick(a);phase(a,'answer');assert.equal(a.table.length,2);
 assert.ok(a.top.virtual);assert.equal(a.top.subcards.length,2);assert.equal(a.slash,1);
 a=reload(a);use(a,'闪');phase(a,'ai');assert.equal(a.bin.length,3);
 for(const t of ['决斗','借刀杀人','南蛮入侵']){
  const g=setup([t],['闪','桃'],[],{gear});
  use(g,t);assert.equal(g.hand[1].length,0);assert.equal(g.slash,0);
  if(t!=='南蛮入侵'){phase(g,'answer');pass(g);assert.equal(g.hp[0],3)}
  phase(g,'play');assert.equal(g.bin.length,3);assert.equal(g.hp[1],4)
 }
});
test('青龙追击只在紧接出杀时有效，换武器或采风后不可借用次数',()=>{
 for(const mode of ['gear','exchange']){
  const g=setup(['杀','丈八蛇矛','杀','闪'],['闪'],[],{gear:[['青龙偃月刀'],[]]});
  use(g,'杀');assert.ok(g.follow);
  if(mode==='gear')use(g,'丈八蛇矛');
  else{act(g,'exchange');act(g,'confirm',[g.hand[0].at(-1).id])}
  assert.ok(!g.follow);assert.ok(!D.canPair(g));assert.ok(D.reason(g,g.hand[0].find(c=>c.t==='杀')))
 }
});
test('空手仍可用已装备的白银狮子采风，离场回复和技能摸牌独立结算',()=>{
 const g=setup([],[],['D杀'],{gear:[['白银狮子','青釭剑'],[]]});
 g.hp[0]=2;g.buff={name:'兖州',key:'兖州',used:false};
 const top=g.pile.at(-1);
 const lion=g.equip[0].防具,weapon=g.equip[0].武器;
 act(g,'exchange');phase(g,'exchange');act(g,'cancel');phase(g,'play');
 assert.equal(g.hp[0],2);assert.equal(g.equip[0].防具,lion);assert.ok(!g.swapped);
 act(g,'exchange');act(g,'confirm',[lion.id]);phase(g,'play');
 assert.equal(g.hp[0],3);assert.ok(g.usedTurn.兖州);assert.equal(g.hand[0].length,2);
 assert.notEqual(g.hand[0][0].s,lion.s);assert.equal(g.hand[0][1],top);
 assert.ok(g.bin.includes(lion));assert.equal(g.equip[0].武器,weapon);
 assert.ok(!g.equip[0].防具);assert.ok(g.swapped);act(g,'exchange');phase(g,'play');
 const x=setup([],[],[],{judge:[['闪电'],[]]});
 act(x,'exchange');phase(x,'play')
});
test('混合手牌和装备采风排除全部花色，弃牌堆不足时只拿可用牌',()=>{
 const g=setup(['U闪'],[],['R杀','R雷杀'],{gear:[['白银狮子','赤兔','贯石斧'],[]]});
 g.hp[0]=3;
 const cost=[g.equip[0].防具,g.hand[0][0],g.equip[0].进攻马];
 const allowed=g.pile.splice(-2);g.bin.push(...allowed);g.hand[1].push(...g.pile.splice(0));
 act(g,'exchange');const copy=reload(g);act(copy,'confirm',cost.map(c=>c.id));
 phase(copy,'play');assert.equal(copy.hp[0],4);assert.equal(copy.hand[0].length,2);
 assert.ok(copy.hand[0].every(c=>c.s==='R'&&allowed.some(a=>a.id===c.id)));
 assert.ok(cost.every(c=>copy.bin.some(b=>b.id===c.id)));assert.equal(copy.bin.length,3);
 assert.equal(copy.equip[0].武器.t,'贯石斧');assert.equal(Object.keys(copy.equip[0]).length,1)
});
test('采风拒收对手装备、判定牌和重复编号，混合四花色先确认，其他阶段只认手牌',()=>{
 const g=setup(['U闪'],[],[],{gear:[['白银狮子','赤兔','青釭剑'],['丈八蛇矛']],judge:[['闪电'],['乐不思蜀']]});
 g.hp[0]=2;
 const [lion,horse,weapon]=Object.values(g.equip[0]),hand=g.hand[0][0];
 const four=[hand,lion,horse,weapon].map(c=>c.id);
 const reject=ids=>{
  const before=JSON.stringify(g);act(g,'confirm',ids);
  assert.equal(JSON.stringify(g),before,'非法成本改变局面')
 };
 reject([lion.id]);act(g,'exchange');phase(g,'exchange');
 for(const x of [...g.judge.flat(),g.equip[1].武器,hand])reject([hand.id,x.id]);
 reject([weapon.id,weapon.id]);reject(four);
 act(g,'confirm',four,{empty:true});phase(g,'play');assert.equal(g.hp[0],3);
 assert.equal(g.hand[0].length,0);assert.equal(g.bin.length,4);
 assert.equal(g.judge.flat().length,2);assert.equal(g.equip[1].武器.t,'丈八蛇矛');
 const x=setup(['杀','闪','闪','闪','闪'],[],[],{gear:[['白银狮子'],[]]});
 act(x,'end');phase(x,'discard');act(x,'confirm',[x.equip[0].防具.id]);
 phase(x,'discard');assert.equal(x.hand[0].length,5)
});
const grant=(g,key)=>{g.buff={name:key,key,used:false};return g};
test('先手首轮摸两张，茂著补色独立，士兵和第二轮各摸两张',()=>{
 for(const demo of [false,true]){
  const g=D.create({seed:49,demo});check(g);
  const lack=4-new Set(g.hand[0].slice(0,4).map(c=>c.s)).size;
  assert.equal(g.hand[0].length,6+lack);assert.equal(g.hand[1].length,4);
  assert.equal(g.pile.length,150-lack);assert.equal(g.nextId,160);
  assert.equal(new Set(g.hand[0].slice(0,-2).map(c=>c.s)).size,4)
 }
 const a=setup(['U闪','L闪','D杀','R杀'],[],['闪','闪','桃','酒']);
 act(a,'end');declineDuel(a);assert.deepEqual(names(a.hand[1]),['闪','闪']);
 tick(a);phase(a,'play');assert.equal(a.round,2);
 assert.deepEqual(names(a.hand[0].slice(4)),['桃','酒'])
});
test('南涪、句町在回合结束选发：先支付体力，再自救和尽览，恢复断点后只结算一次',()=>{
 for(const key of ['南涪','句町'])for(const card of ['U桃','U酒']){
  let g=setup([card],[],['桃','闪','杀']);g.hp[0]=1;g.pool=[{name:key,key}];
  act(g,'end');phase(g,'choice');pick(g,0);phase(g,'skillpick');
  act(g,'confirm');phase(g,'rescue');assert.equal(g.hp.join(),'0,4');
  assert.equal(g.lossSkill,key);assert.equal(g.hand[0].length,1);assert.ok(g.buff.used);
  const dead=reload(g);pass(dead);phase(dead,'end');assert.equal(dead.won,1);
  assert.equal(dead.hp[1],4);assert.equal(dead.hand[0].length,1);assert.ok(!dead.lossSkill);
  g=reload(g);use(g,card,{walk:'ask'});phase(g,'jinlan');
  assert.equal(g.pending.resume.kind,'afterDamage');assert.equal(g.lossSkill,key);
  assert.equal(g.hp.join(),'1,4');assert.equal(g.hand[0].length,0);
  const walked=reload(g);act(walked,'confirm');phase(walked,'ai');assert.equal(walked.steps,1);
  assert.equal(walked.hp[1],key==='南涪'?3:4);assert.ok(!walked.lossSkill);
  g=reload(g);pass(g);phase(g,'ai');assert.ok(!g.lossSkill);assert.equal(g.steps,0);
  assert.equal(g.hp.join(),key==='南涪'?'1,3':'1,4');
  assert.deepEqual(names(g.hand[0]),key==='南涪'?[]:['桃','闪','杀']);
 }
});
test('襄阳在回合结束列出所有合法场上牌由玩家选择，原主白银狮子离场回复',()=>{
 for(const p of [0,1]){
  const gear=[['青釭剑'],['丈八蛇矛']];gear[p].push('白银狮子');
  const g=setup([],[],['L闪'],{gear,judge:[['闪电'],['闪电']]});g.hp=[2,2];g.pool=[{name:'襄阳',key:'襄阳'}];
  const judgement=g.pile.at(-1);
  const lion=g.equip[p].防具;act(g,'end');pick(g,0);phase(g,'skillpick');
  assert.equal(D.moveOptions(g).length,1);pick(g,0);phase(g,'ai');
  assert.equal(g.equip[1-p].防具,lion);assert.ok(!g.equip[p].防具);
  assert.equal(g.hp[p],3);assert.equal(g.hp[1-p],2);
  // 移动完成后自动进行士兵的闪电判定。弃牌堆只能有那张判定牌。
  assert.deepEqual(Array.from(g.bin,c=>c.id),[judgement.id]);
  assert.equal(g.equip[0].武器.t,'青釭剑');assert.equal(g.equip[1].武器.t,'丈八蛇矛');
  assert.ok(g.judge.every(j=>j.length===1))
 }
 for(const opts of [{},{gear:[['青釭剑'],['丈八蛇矛']],judge:[['闪电'],['闪电']]}]){
  const g=setup([],[],[],opts);g.pool=[{name:'襄阳',key:'襄阳'}];
  act(g,'end');pick(g,0);phase(g,'ai')
 }
});
test('邯郸五谷先完成双方选牌，只回收原牌一次，第二次正常弃置',()=>{
 let g=grant(setup(['五谷丰登'],[],['桃','闪','杀','酒']),'邯郸');
 const id=g.hand[0][0].id;
 use(g,'五谷丰登');phase(g,'harvest');assert.equal(g.move.handan,id);assert.ok(!g.usedTurn.邯郸);
 assert.deepEqual(names(g.table),['五谷丰登','桃','闪']);assert.equal(g.hand[0].length,0);
 g=reload(g);pick(g,1);phase(g,'handan');g=reload(g);act(g,'confirm');phase(g,'play');assert.deepEqual(names(g.hand[0]),['闪','五谷丰登']);
 assert.deepEqual(names(g.hand[1]),['桃']);assert.equal(g.hand[0][1].id,id);assert.ok(g.usedTurn.邯郸);
 use(g,'五谷丰登');pick(g,0);phase(g,'play');assert.deepEqual(names(g.hand[0]),['闪','杀']);
 assert.deepEqual(names(g.hand[1]),['桃','酒']);assert.equal(g.bin[0].id,id)
});
test('邯郸反制、借刀与嵌套尽览不会误取无懈、杀或丈八子牌',()=>{
 let g=grant(setup(['无中生有',wx],[wx],['桃','闪']),'邯郸');
 use(g,'无中生有');phase(g,'counter');assert.deepEqual(names(g.table),['无中生有',wx]);
 const denied=reload(g);pass(denied);phase(denied,'handan');act(denied,'confirm');assert.deepEqual(names(denied.hand[0]),[wx,'无中生有']);
 g=reload(g);use(g,wx);phase(g,'handan');act(g,'confirm');assert.deepEqual(names(g.hand[0]),['桃','闪','无中生有']);
 assert.deepEqual(names(g.bin),[wx,wx]);
 for(const foe of [['杀'],['桃','闪']]){
  let a=grant(setup(['借刀杀人','U闪'],foe,[],{gear:[[],['丈八蛇矛']]}),'邯郸');
  use(a,'借刀杀人');phase(a,'answer');assert.deepEqual(names(a.table),['借刀杀人',...foe.slice().reverse()]);
  use(a,'闪',{walk:'ask'});phase(a,'jinlan');assert.equal(a.pending.resume.kind,'missed');
  assert.equal(a.hand[0].length,0);a=reload(a);pass(a);phase(a,'handan');a=reload(a);act(a,'confirm');phase(a,'play');
  assert.deepEqual(names(a.hand[0]),['借刀杀人']);assert.equal(a.bin.length,foe.length+1)
 }
 const b=grant(setup(['决斗'],['杀']),'邯郸');use(b,'决斗');pass(b);
 assert.deepEqual(names(b.hand[0]),[]);assert.ok(!b.usedTurn.邯郸)
});
test('广陵回合结束自选两牌当五谷，两张子牌保留到五谷及无懈结算结束',()=>{
 let g=setup(['杀','雷杀',wx],[wx],['桃','闪']);g.pool=[{name:'广陵',key:'广陵'}];
 act(g,'end');pick(g,0);phase(g,'skillpick');
 act(g,'confirm',[g.hand[0][0].id,g.hand[0][1].id]);phase(g,'counter');assert.equal(D.harvestBase(g),2);
 assert.deepEqual(names(g.table),['杀','雷杀','桃','闪',wx]);assert.equal(g.bin.length,0);
 g=reload(g);use(g,wx);phase(g,'harvest');assert.equal(D.harvestBase(g),2);
 assert.deepEqual(names(g.table),['杀','雷杀','桃','闪']);assert.deepEqual(names(g.bin),[wx,wx]);
 const peach=g.table[2].id,drawIds=g.pile.slice(-2).reverse().map(c=>c.id);
 g=reload(g);pick(g,1);phase(g,'ai');assert.deepEqual(names(g.hand[0]),['闪']);
 assert.deepEqual(names(g.hand[1].slice(0,1)),['桃']);
 assert.deepEqual(g.hand[1].map(c=>c.id),[peach,...drawIds]);
 assert.deepEqual(names(g.bin),[wx,wx,'杀','雷杀']);
});
test('琅琊回合结束观星五牌自由摆置顶底，祁县出牌自选装备重铸视为杀或拆桥',()=>{
 let g=setup([],['闪'],['桃','杀','无中生有','酒','闪']);g.pool=[{name:'琅琊',key:'琅琊'}];
 act(g,'end');pick(g,0);phase(g,'stargaze');
 const initTop=g.pending.topIds.slice();
 act(g,'star-move',[],{id:initTop[0],to:'bot'});
 act(g,'star-move',[],{id:initTop[1],to:'right'});
 g=reload(g);act(g,'confirm');phase(g,'ai');
 assert.equal(g.pile[0].id,initTop[0],'首张置底牌应在牌堆最底');
 // 观星一确定，士兵立即从左到右摸走两张，核对五张牌的去向。
 assert.deepEqual(g.hand[1].slice(1).map(c=>c.id),[initTop[2],initTop[1]],'牌堆顶最左侧应先摸到');
 assert.deepEqual(g.pile.slice(-2).reverse().map(c=>c.id),[initTop[3],initTop[4]]);
 // 祁县：自选装备牌 + 视为【过河拆桥】或【杀】
 let q=grant(setup(['青釭剑'],['闪'],['桃'],{gear:[['白银狮子'],['八卦阵']]}),'祁县');
 assert.ok(D.able(q));act(q,'active');phase(q,'skillpick');
 const lion=q.equip[0].防具;
 act(q,'skill-dismantle',[lion.id]);phase(q,'target');
 pick(q,q.equip[1].防具.id);phase(q,'play');
 assert.ok(!q.equip[0].防具&&!q.equip[1].防具&&q.usedTurn.祁县);
});
test('绵竹在回合结束选中后立即观顶，断点恢复后直接进入士兵回合',()=>{
 assert.equal(D.skillTiming('绵竹'),'acquire');
 let m=setup([],[],['桃','杀','八卦阵','酒']);
 m.pool=[{name:'绵竹',key:'绵竹'}];
 act(m,'end');phase(m,'choice');pick(m,0);phase(m,'mianzhu');
 assert.ok(m.endStep&&m.buff.used);
 assert.equal(m.turn,0);
 assert.equal(m.pending.cardIds.length,3);
 act(m,'mianzhu-toggle',[],{id:m.pending.cardIds[1]});
 assert.deepEqual(names(m.pending.pickIds.map(id=>m.pile.find(c=>c.id===id))),['八卦阵','杀']);
 m=reload(m);act(m,'confirm');phase(m,'ai');
 // 选牌面板按点击顺序记录，实际入手按原牌堆顺序结算。
 assert.equal(m.pending,null);
 assert.deepEqual(names(m.hand[0]),['杀','八卦阵']);
 assert.deepEqual(names(m.hand[1]),['桃','酒']);
 assert.ok(m.buff.used&&!m.endStep);
});
test('绵竹先弃牌再选技，不取牌保留顺序，旧技能到期不再观顶',()=>{
 const m=grant(setup(['桃','闪','闪','杀','杀'],[],['酒','决斗','藤甲']),'绵竹');
 m.pool=[{name:'绵竹',key:'绵竹'}];
 act(m,'end');phase(m,'discard');
 act(m,'confirm',[m.hand[0][0].id]);phase(m,'choice');
 pick(m,0);phase(m,'mianzhu');
 assert.equal(m.pending.pickIds.length,3);
 pass(m);phase(m,'ai');
 assert.equal(m.hand[0].length,4);
 assert.deepEqual(names(m.hand[1]),['酒','决斗']);
 assert.equal(m.pile.at(-1).t,'藤甲');
});
test('防具使杀无效时不触发贯石斧、青龙或敦煌，八卦阵红判仍视为闪',()=>{
 for(const armor of ['藤甲','仁王盾']){
  for(const weapon of ['青龙偃月刀','贯石斧']){
   const g=grant(setup(['R杀','闪','酒'],['闪'],['桃'],{gear:[[weapon],[armor]]}),'敦煌');
   use(g,'杀');phase(g,'play');assert.ok(!g.follow);assert.equal(g.hp[1],4);
   assert.deepEqual(names(g.hand[0]),['闪','酒']);assert.deepEqual(names(g.hand[1]),['闪'])
  }
  const a=grant(setup(['R杀'],['闪'],[],{gear:[[],[armor]]}),'宁州');
  use(a,'杀');phase(a,'play');assert.equal(a.hp[1],4);assert.equal(a.hand[1].length,1);
  const b=setup(['R杀'],[],[],{gear:[['青釭剑'],[armor]]});
  use(b,'杀');phase(b,'play');assert.equal(b.hp[1],3)
 }
 const x=grant(setup(['R杀'],[],['L闪','桃'],{gear:[['青龙偃月刀'],['八卦阵']]}),'敦煌');
 use(x,'杀');phase(x,'play');assert.ok(x.follow);assert.deepEqual(names(x.hand[0]),['桃']);
 const y=grant(setup(['R杀','酒','闪'],['闪'],['桃'],{gear:[['贯石斧'],[]]}),'敦煌');
 use(y,'杀');phase(y,'axe');pass(y);assert.deepEqual(names(y.hand[0]),['酒','闪','桃'])
});
test('平原只在失去最后手牌时发动，装备单独离场不会误触发',()=>{
 const g=grant(setup([],[],[],{gear:[['白银狮子'],[]]}),'平原');
 act(g,'exchange');act(g,'confirm',[g.equip[0].防具.id]);
 assert.equal(g.hand[0].length,1);assert.ok(!g.usedTurn.平原);
 const a=grant(setup([],['过河拆桥'],[],{gear:[['青釭剑'],[]],ai:true}),'平原');
 tick(a);phase(a,'ai');assert.ok(!a.equip[0].武器&&!a.usedTurn.平原);assert.equal(a.hand[0].length,0);
 const b=grant(setup(['杀'],[],['酒','桃']),'平原');
 use(b,'杀');assert.deepEqual(names(b.hand[0]),['酒']);assert.ok(b.usedTurn.平原);
 use(b,'酒');assert.equal(b.hand[0].length,0);
 const c=grant(setup(['D杀'],[],['D雷杀'],{gear:[['白银狮子'],[]]}),'平原');
 act(c,'exchange');act(c,'confirm',[c.hand[0][0].id,c.equip[0].防具.id]);
 assert.equal(c.hand[0].length,3);assert.equal(c.hand[0][2].t,'雷杀');assert.ok(c.usedTurn.平原);
 const d=grant(setup([],['过河拆桥'],['桃'],{gear:[['青釭剑'],[]],ai:true}),'巨鹿');
 tick(d);assert.ok(d.usedTurn.巨鹿);assert.deepEqual(names(d.hand[0]),['桃'])
});
test('益州拒绝己方闪电和对手延时牌，允许向士兵使用延时牌',()=>{
 const g=grant(setup(['闪电','乐不思蜀','兵粮寸断']),'益州');
 assert.match(D.reason(g,g.hand[0][0]),/益州/);use(g,'闪电');assert.equal(g.judge[0].length,0);
 use(g,'乐不思蜀');use(g,'兵粮寸断');assert.deepEqual(names(g.judge[1]),['乐不思蜀','兵粮寸断']);
 const a=grant(setup([],['乐不思蜀','兵粮寸断'],[],{ai:true}),'益州');
 tick(a);phase(a,'play');assert.equal(a.judge[0].length,0);assert.equal(a.hand[1].length,2);
 const b=setup([],[],['U闪','闪','杀'],{judge:[[],['闪电']]});
 act(b,'end');b.offers=[{name:'益州',key:'益州'}];pick(b,0);
 assert.equal(b.judge[0].length,0);assert.deepEqual(names(b.judge[1]),['闪电'])
});
test('徐州仅对士兵回合外使用牌生效，闪与自救计入，打出牌不计',()=>{
 const g=grant(setup(['杀'],['闪'],['桃']),'徐州');use(g,'杀');
 assert.equal(g.hp[1],4);assert.deepEqual(names(g.hand[1]),['桃']);
 const b=grant(setup(['杀'],[],['U闪','桃'],{gear:[[],['八卦阵']]}),'徐州');
 use(b,'杀');assert.equal(b.hp[1],4);assert.deepEqual(names(b.hand[1]),['桃']);
 for(const [main,reply] of [['南蛮入侵','杀'],['万箭齐发','闪'],['决斗','杀']]){
  const a=grant(setup([main],[reply],['桃']),'徐州');
  use(a,main);if(a.phase==='answer')pass(a);phase(a,'play');assert.equal(a.hand[1].length,0)
 }
 const c=grant(setup(['酒','杀'],['桃'],['酒','闪']),'徐州');c.hp[1]=1;
 use(c,'酒');use(c,'杀');phase(c,'play');assert.equal(c.hp[1],1);assert.deepEqual(names(c.hand[1]),['闪']);
 const x=grant(setup(['杀'],['决斗'],['桃'],{ai:true}),'徐州');tick(x);use(x,'杀');
 phase(x,'ai');assert.equal(x.hand[1].length,0)
});
test('徐州借刀和反制均在使用结束摸牌，无懈未完成时不能提前再摸无懈',()=>{
 for(const foe of [['杀'],['桃','闪']]){
  const a=grant(setup(['借刀杀人','闪'],foe,['桃'],{gear:[[],['丈八蛇矛']]}),'徐州');
  use(a,'借刀杀人');phase(a,'answer');assert.equal(a.hand[1].length,0);
  use(a,'闪');phase(a,'play');assert.deepEqual(names(a.hand[1]),['桃'])
 }
 const b=grant(setup(['无中生有',wx],[wx],[wx,'桃','闪']),'徐州');
 use(b,'无中生有');phase(b,'counter');assert.equal(b.hand[1].length,0);
 use(b,wx);phase(b,'play');assert.deepEqual(names(b.hand[1]),[wx]);assert.deepEqual(names(b.hand[0]),['桃','闪'])
});
test('邯郸未预留主锦囊时可以收回自己的无懈，两堆枯竭时主锦囊也不会被洗回',()=>{
 const a=grant(setup([wx],['过河拆桥'],[],{ai:true}),'邯郸'),own=a.hand[0][0].id;
 tick(a);phase(a,'counter');use(a,wx);phase(a,'handan');act(a,'confirm');phase(a,'ai');assert.equal(a.hand[0][0].id,own);
 assert.deepEqual(names(a.bin),['过河拆桥']);assert.ok(a.usedTurn.邯郸);
 const b=grant(setup(['决斗',wx],[wx]),'邯郸'),id=b.hand[0][1].id;
 use(b,'决斗');use(b,wx);phase(b,'handan');act(b,'confirm');phase(b,'play');assert.equal(b.hand[0][0].id,id);
 assert.equal(b.hp[1],3);assert.deepEqual(names(b.bin),[wx,'决斗']);
 const c=grant(setup(['无中生有'],[],['桃']),'邯郸'),trick=c.hand[0][0].id;
 c.hand[0].push(...c.pile.splice(0,c.pile.length-1));use(c,'无中生有');
 phase(c,'counter');assert.equal(c.pending.t,'无中生有');pass(c);phase(c,'handan');act(c,'confirm');
 assert.deepEqual(names(c.hand[0].slice(-2)),['桃','无中生有']);assert.equal(c.hand[0].at(-1).id,trick);
 assert.equal(c.bin.length,0);assert.ok(!c.journal.some(j=>j.msg.includes('洗回')))
});
test('玄菟按伤害来源取回决斗或借刀中的杀，丈八两个子牌同去同留',()=>{
 for(const t of ['决斗','借刀杀人']){
  let g=grant(setup([t,'U桃'],['闪','L桃'],[],{gear:[[],['丈八蛇矛']]}),'玄菟');g.hp[0]=1;
  const main=g.hand[0][0].id,materials=g.hand[1].map(c=>c.id);
  use(g,t);phase(g,'answer');pass(g);phase(g,'rescue');
  const expected=t==='决斗'?[main]:materials;
  assert.ok(g.usedTurn.玄菟);assert.deepEqual(g.hand[0].slice(1).map(c=>c.id).sort(),expected.sort());
  assert.equal(g.table.length,3-expected.length);
  use(g,'U桃',{walk:'ask'});phase(g,'jinlan');g=reload(g);pass(g);phase(g,'play');
  assert.deepEqual(g.hand[0].map(c=>c.id).sort(),expected);assert.equal(g.hp[0],1)
 }
 for(const key of ['玄菟','徐州']){
  const g=grant(setup(['借刀杀人','决斗'],key==='玄菟'?['桃']:[],['酒'],{gear:[['丈八蛇矛'],[]]}),key);
  if(key==='玄菟')g.hp[1]=1;
  act(g,'pair');act(g,'confirm',g.hand[0].map(c=>c.id));phase(g,'play');
  assert.deepEqual(names(g.hand[0]),key==='玄菟'?['借刀杀人','决斗']:[]);
  assert.equal(g.hand[1].length,0);assert.equal(g.hp[1],key==='玄菟'?1:3)
 }
});
// 先通过真实的回合末选择取得宝物，再核对牌面、区域、上限与下一轮效果。
const relics=[
 {key:'温县',t:'虚妄之冕',face:'♣4 虚妄之冕',s:'D',hp:4,max:5},
 {key:'泰山',t:'螭纹玉佩',face:'♥5 螭纹玉佩',s:'L',hp:3,max:4}
];
function award(g,key){
 const next=g.nextId;g.pool=[{name:key,key}];act(g,'end');
 if(g.phase==='discard')act(g,'confirm',g.hand[0].slice(D.handLimit(g,0)).map(c=>c.id));
 phase(g,'choice');pick(g,0);phase(g,'ai');assert.equal(g.nextId,next+1);
 assert.equal(g.hand[0].at(-1).id,next);assert.ok(g.buff.used);
 return g.hand[0].at(-1)
}
test('温县、泰山从选择入手到装备和采风，宝物牌面、读档、上限及额外摸牌',()=>{
 for(const {key,t,face,s,hp,max} of relics){
  const crown=key==='温县',top=['闪','闪','D杀','L闪','闪','闪','杀','桃','酒','闪'];
  let g=setup(['U闪','R杀',crown?'L闪':'D杀'],[],top,{gear:[['赤兔'],[]]});
  g.hp[0]=hp;const c=award(g,key);assert.equal(c.t,t);assert.equal(c.id,160);
  assert.equal(D.fmt(c),face);assert.ok(D.gear(t));assert.ok(!g.equip[0].宝物);
  assert.equal(D.maxHp(g,0),max);assert.equal(g.hp[0],crown?5:3);
  assert.equal(D.handLimit(g,0),g.hp[0]);assert.ok(!g.crown);
  const hand=views(g,c);assert.ok(hand.face.includes(face)&&hand.face.includes(D.info[t]));
  assert.ok(hand.face.includes('宝物')&&hand.face.includes('山河图'));assert.ok(!hand.detail.includes(t));
  g=reload(g);tick(g);phase(g,'play');assert.equal(g.hand[0].length,6);
  assert.deepEqual(names(g.hand[0].slice(-2)),['杀','闪']);
  use(g,t);phase(g,'play');assert.equal(g.equip[0].宝物.id,160);assert.equal(g.equip[0].进攻马.t,'赤兔');
  assert.equal(g.top.p,0);assert.equal(g.top.id,160);assert.equal(g.top.t,t);assert.ok(g.top.extra);
  assert.equal(g.used.at(-1),s);assert.equal(D.handLimit(g,0),crown?4:3);
  const equip=views(g,c);assert.ok(equip.detail.includes(face)&&equip.detail.includes(D.info[t]));
  assert.ok(!equip.selectable);assert.equal(g.hand[0].length,5);
  g=reload(g);g.pool=[{key:'并州',name:'并州'}];act(g,'end');phase(g,'discard');
  assert.equal(g.hp[0],max);assert.equal(D.handLimit(g,0),4);
  const dup=g.hand[0].find(card=>card.s===(crown?'L':'D'));
  act(g,'confirm',[dup.id]);declineDuel(g);
  const wounded=reload(g);wounded.hp[0]--;tick(wounded);
  assert.equal(wounded.hand[0].length,crown?8:6,'玉佩须满血才多摸，冕受伤仍多摸');
  tick(g);phase(g,'play');assert.deepEqual(names(g.hand[0].slice(4)),['杀','桃','酒','闪']);
  act(g,'exchange');assert.ok(views(g,c).selectable);act(g,'confirm',[c.id]);phase(g,'play');
  assert.ok(!g.equip[0].宝物);assert.equal(g.equip[0].进攻马.t,'赤兔');
  assert.ok(g.bin.some(x=>x.id===160));assert.notEqual(g.hand[0].at(-1).s,s);
  assert.equal(D.handLimit(g,0),max);assert.equal(g.nextId,161);assert.ok(!views(g,c).detail.includes(t))
 }
});
test('两类宝物连续获得、同名重复与替换，每次均有独立实体编号',()=>{
 let g=setup([],[],Array(18).fill('闪'));
 for(const [i,key] of ['温县','泰山','泰山'].entries()){
  const c=award(g,key);assert.equal(c.id,160+i);g=reload(g);tick(g);phase(g,'play');
  use(g,c.t);assert.equal(g.equip[0].宝物.id,c.id);assert.equal(g.top.id,c.id);
  assert.equal(D.board(g,0).filter(x=>x.kind==='宝物').length,1);
  assert.equal(D.handLimit(g,0),i?5:4);
  assert.deepEqual(Array.from(g.bin.filter(x=>x.extra),x=>x.id),Array.from({length:i},(_,n)=>160+n))
 }
 assert.equal(g.nextId,163);
 for(const bad of [{t:'不存在的宝物'},{s:'R'},{r:7},{extra:false},{id:160},{id:0},{kind:'防具'}]){
  const x=reload(g);Object.assign(x.equip[0].宝物,bad);
  assert.equal(J.valid(x),false);assert.equal(validSave(x),false)
 }
});
test('士兵获得宝物后装备，同一编号进入展示和装备栏，玉佩回复、冕降低手牌上限',()=>{
 for(const {key,t,face} of relics){
  let g=setup([],['闪','闪'],['闪','闪'],{gear:[[],['赤兔']]});
  const c=award(g,key);g.hand[1].push(g.hand[0].pop());g.hp[1]=3;g=reload(g);
  tick(g);phase(g,'ai');assert.equal(g.equip[1].宝物.id,c.id);assert.equal(g.top.p,1);
  assert.equal(g.top.id,c.id);assert.equal(g.top.t,t);assert.equal(g.equip[1].进攻马.t,'赤兔');
  const foe=views(g,c,1);assert.ok(foe.zone.includes(t)&&foe.zone.includes('赤兔'));
  assert.ok(foe.detail.includes(face)&&foe.detail.includes(D.info[t]));
  assert.equal(D.handLimit(g,1),key==='温县'?2:3);
  tick(g);phase(g,'play');assert.equal(g.hp[1],key==='温县'?3:4);
  assert.equal(g.hand[1].length,key==='温县'?2:4);assert.equal(g.equip[1].宝物.id,c.id)
 }
});
test('乐不思蜀跳过出牌阶段时双方玉佩都不回复，红桃判定则照常结算',()=>{
 for(const p of [0,1])for(const skipped of [true,false]){
  const judge=[[],[]];judge[p].push('乐不思蜀');
  const g=setup(['U闪','L闪','D杀','R杀'],[],[skipped?'D杀':'L闪','闪','闪'],{judge,ai:!p});
  g.equip[p].宝物=J.spawn('螭纹玉佩',g.nextId++);g.hp[p]=2;
  if(p){act(g,'end');declineDuel(g);assert.equal(!!g.skip,skipped)}
  tick(g);
  if(!p){
   if(!skipped){phase(g,'play');assert.equal(g.hp[0],2);act(g,'end')}
   phase(g,'discard');assert.equal(g.hand[0].length,6);
   assert.equal(D.handLimit(g,0),skipped?2:3)
  }
  assert.equal(g.hp[p],skipped?2:3);
  assert.equal(g.journal.filter(j=>j.msg.includes('螭纹玉佩 · 出牌阶段结束')).length,skipped?0:1);
  assert.equal(g.equip[p].宝物.id,160)
 }
});
test('温县宝物留手至凉州转杀，尽览、牌面展示和弃牌堆使用同一编号',()=>{
 let g=setup([],[],['闪','闪','杀',...Array(12).fill('闪')]);
 const c=award(g,'温县');tick(g);phase(g,'play');
 // 先用掉出牌阶段的次数，凉州在回合结束获技时仍可转杀，不额外计次。
 use(g,'杀');phase(g,'play');assert.equal(g.slash,1);
 g.pool=[{name:'凉州',key:'凉州'}];act(g,'end');
 if(g.phase==='discard')act(g,'confirm',g.hand[0].slice(D.handLimit(g,0)).map(x=>x.id));
 pick(g,0);phase(g,'skillpick');assert.equal(g.pending.t,'凉州');assert.equal(D.reason(g,c,true),'');
 act(g,'confirm',[c.id],{walk:'ask',convert:true});phase(g,'jinlan');
 assert.equal(g.pending.s,'D');assert.equal(D.fmt(g.top),'♣4 杀');assert.equal(g.top.id,c.id);
 assert.ok(views(g,g.top).face.includes('♣4 杀'));
 g=reload(g);assert.equal(g.slash,1);pass(g);phase(g,'ai');assert.equal(g.slash,0);
 tick(g);phase(g,'play');
 assert.equal(g.bin.find(x=>x.id===c.id).t,'虚妄之冕');assert.ok(!g.equip[0].宝物)
});
console.log('PASS',tests,'组规则扩展场景，',checks,'次实体及阶段核验');
