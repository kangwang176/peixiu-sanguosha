'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = ['terrain.js','junzheng.js','duel.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
const { Junzheng: J, Duel: D } = vm.runInNewContext(src + '\n;({Junzheng,Duel})');
// 牌面前可加方向和点数，例如 R8杀 表示黑桃 8 的普通杀。
const matches = (c, spec) => [c.t,c.s+c.t,c.s+c.r+c.t].includes(spec);
function setup(player=[], soldier=[], top=[], {gear=[[],[]], judge=[[],[]], ai=false}={}) {
  const g = D.create({seed:17, demo:false, start:0});
  // 取固定牌号的实体牌，指定顶牌按摸取顺序排列，未指定牌按原始牌号排序。
  const pool = [...g.pile, ...g.hand[0], ...g.hand[1]].sort((x,y) => x.id-y.id);
  function take(spec) {
    const i = pool.findIndex(c => matches(c,spec));
    assert.ok(i>=0, '场景缺少牌 ' + spec);
    return pool.splice(i,1)[0];
  }
  g.hand = [player.map(take),soldier.map(take)];
  g.equip = gear.map(names => Object.fromEntries(names.map(take).map(c => [c.kind,c])));
  g.judge = judge.map(names => names.map(take));
  const prefix = top.map(take);
  g.pile = pool.concat(prefix.reverse());
  if (ai) { g.turn=1; g.phase='ai'; g.aiPlays=0; }
  check(g);
  return g;
}

let checks = 0, tests = 0;
function check(g) {
  ++checks;
  const actual = [...g.pile,...g.bin,...g.table,...g.hand.flat(),...g.judge.flat(),
    ...Object.values(g.equip[0]),...Object.values(g.equip[1])];
  // 独立验算各实体区。top 是最后使用的牌的展示快照，不计入实体。
  assert.equal(actual.length,160,'实体牌总数变化');
  actual.sort((a,b) => a.id-b.id);
  for (let i=0;i<160;i++) {
    for (const k of ['id','t','s','r','kind','pack'])
      assert.equal(actual[i][k],J.cards[i][k],'实体牌 ' + i + ' 的 ' + k + ' 异常');
  }
  for (let p=0;p<2;p++) {
    for (const [slot,c] of Object.entries(g.equip[p])) assert.equal(c.kind,slot);
    assert.ok(g.judge[p].every(c => c.kind==='延时'));
    assert.equal(new Set(g.judge[p].map(c=>c.t)).size,g.judge[p].length);
  }
  if (['play','ai','end','choice','discard'].includes(g.phase)) assert.equal(g.table.length,0);
  assert.ok(J.valid(g),'牌堆内置校验失败');
}
function act(g,cmd,ids=[],opts={}) {
  D.act(g,cmd,ids,opts);
  check(g);
}
function unchanged(g,...args) {
  const before=JSON.stringify(g);
  act(g,...args);
  assert.equal(JSON.stringify(g),before,'无效操作改变了场上状态');
}
function card(g,name) {
  const c=g.hand[0].find(c=>matches(c,name));
  assert.ok(c,'缺少手牌 '+name); return c;
}
function play(g,name,opts={}) {
  const c=card(g,name);
  act(g,'confirm',[c.id],{walk:false,...opts});
  return c;
}
const phase=(g,p)=>assert.equal(g.phase,p);
const select=(g,index)=>act(g,'choose',[],{index});
const tick=g=>act(g,'tick');
const pass=g=>act(g,'pass');
const names=a=>Array.from(a,c=>c.t);
function startSoldier(g) {
  act(g,'end'); phase(g,'choice'); select(g,0);
  phase(g,'skillpick'); assert.equal(g.pending.t,'并州'); pass(g);
}
function test(name,fn) {
  try { fn(); ++tests; console.log('PASS',name); }
  catch (e) { console.error('FAIL',name); throw e; }
}

test('开局、教学发牌、序列化与异常牌号',()=>{
  for (const demo of [false,true]) {
    const g=D.create({demo,seed:42,start:0}); check(g);
    const copy=JSON.parse(JSON.stringify(g)); check(copy);
    if (demo) assert.deepEqual(Array.from(copy.hand[0].slice(0,4),c=>c.s+c.t),['L无中生有','R顺手牵羊','U诸葛连弩','D过河拆桥']);
    const original=copy.pile[0];
    copy.pile[0]=copy.hand[0][0]; assert.equal(J.valid(copy),false);
    copy.pile[0]={...original,r:0}; assert.equal(J.valid(copy),false);
    copy.pile.shift(); assert.equal(J.valid(copy),false);
  }
});
test('装备替换、距离、白银狮子减伤与离场回复',()=>{
  const g=setup(['白银狮子','八卦阵','杀','赤兔','兵粮寸断','顺手牵羊'],[],[],
    {gear:[[],['绝影']]});
  g.hp[0]=2;
  const old=play(g,'白银狮子'); play(g,'八卦阵');
  assert.equal(g.hp[0],3); assert.ok(g.bin.includes(old)); assert.equal(g.equip[0].防具.t,'八卦阵');
  assert.equal(D.distance(g,0),2);
  for (const t of ['杀','顺手牵羊','兵粮寸断']) unchanged(g,'confirm',[card(g,t).id]);
  play(g,'赤兔'); assert.equal(D.distance(g,0),1);
  play(g,'杀'); assert.equal(g.hp[1],3);
  const x=setup(['酒','火杀','顺手牵羊'],[],[],{gear:[[],['白银狮子']]});
  play(x,'酒'); play(x,'火杀'); assert.equal(x.hp[1],3);
  const lion=x.equip[1].防具;
  play(x,'顺手牵羊'); phase(x,'target');
  unchanged(x,'choose',[],{index:-1}); select(x,lion.id);
  assert.ok(x.hand[0].includes(lion)); assert.equal(x.hp[1],4);
});
test('八卦阵红黑判定、仁王盾、青釭剑无视防具',()=>{
  for (const [gear,top,attack,damage,flips] of [
    [['八卦阵'],'L闪','杀',0,1], [['八卦阵'],'R杀','杀',1,1],
    [['仁王盾'],'L闪','雷杀',0,0], [['仁王盾'],'L闪','L杀',1,0],
    [['藤甲'],'L闪','南蛮入侵',0,0], [['藤甲'],'L闪','万箭齐发',0,0]
  ]) {
    const g=setup([attack],[],[top],{gear:[[],gear]});
    const c=g.pile.at(-1),n=g.pile.length;
    play(g,attack); assert.equal(g.hp[1],4-damage);
    assert.equal(g.pile.length,n-flips); assert.equal(g.bin.includes(c),!!flips);
  }
  for (const name of ['八卦阵','仁王盾','藤甲']) {
    const g=setup(['青釭剑','R杀'],[],['L闪'],{gear:[[],[name]]});
    const c=g.pile.at(-1); play(g,'青釭剑'); play(g,'R杀');
    assert.equal(g.hp[1],3); assert.equal(g.pile.at(-1),c);
  }
});
test('三种杀共用次数、诸葛连弩、藤甲、朱雀羽扇',()=>{
  const g=setup(['杀','火杀','雷杀','诸葛连弩'],[],[],{gear:[[],['藤甲']]});
  play(g,'杀'); assert.equal(g.hp[1],4);
  for (const t of ['火杀','雷杀']) unchanged(g,'confirm',[card(g,t).id]);
  play(g,'诸葛连弩'); play(g,'火杀'); assert.equal(g.hp[1],2);
  play(g,'雷杀'); assert.equal(g.hp[1],1); assert.equal(g.slash,3);
  const x=setup(['杀'],[],[],{gear:[['朱雀羽扇'],['藤甲']]});
  play(x,'杀'); phase(x,'fan'); act(x,'confirm'); assert.equal(x.hp[1],2);
});
test('贯石斧、寒冰剑、青龙偃月刀与麒麟弓',()=>{
  const g=setup(['杀','闪','酒'],['闪'],[],{gear:[['贯石斧'],[]]});
  play(g,'杀'); phase(g,'axe'); const [a,b]=g.hand[0].map(c=>c.id);
  unchanged(g,'confirm',[a]); unchanged(g,'confirm',[a,a]);
  act(g,'confirm',[a,b]); assert.equal(g.hp[1],3); assert.equal(g.bin.length,4);
  const x=setup(['杀'],['桃'],[],{gear:[['寒冰剑'],['赤兔']]});
  play(x,'杀'); phase(x,'ice'); act(x,'confirm');
  phase(x,'icepick'); select(x,-1); phase(x,'icepick'); select(x,x.equip[1].进攻马.id);
  assert.equal(x.hp[1],4); assert.equal(x.hand[1].length,0); assert.equal(D.board(x,1).length,0);
  const y=setup(['杀','雷杀','杀'],['闪'],[],{gear:[['青龙偃月刀'],[]]});
  play(y,'杀'); play(y,'雷杀'); assert.equal(y.hp[1],3);
  unchanged(y,'confirm',[card(y,'杀').id]);
  const z=setup(['杀'],[],[],{gear:[['麒麟弓'],['的卢']]});
  play(z,'杀'); phase(z,'qilin'); select(z,0); assert.equal(D.distance(z,0),1); assert.equal(z.hp[1],3);
});
test('连环传递属性伤害，普通杀不传递，自救后继续结算',()=>{
  for (const attack of ['杀','火杀','雷杀']) {
    const g=setup(['铁索连环',attack]);
    play(g,'铁索连环',{mode:'both'}); assert.ok(g.chain.every(Boolean));
    play(g,attack); assert.equal(g.hp[1],3);
    assert.equal(g.hp[0],attack==='杀'?4:3); assert.ok(g.chain.every(b=>b===(attack==='杀')));
  }
  const x=setup(['桃'],['火杀'],[],{ai:true}); x.hp[0]=1; x.chain=[true,true];
  tick(x); phase(x,'answer'); pass(x); phase(x,'rescue'); assert.equal(x.hp[1],4);
  play(x,'桃'); phase(x,'ai'); assert.equal(x.hp[0],1); assert.equal(x.hp[1],3);
  assert.ok(!x.chain.some(Boolean));
});
test('铁索重铸只换一张，双方都不触发连环、走图或无懈',()=>{
  const g=setup(['铁索连环','桃'],['无懈可击'],['雷杀']);
  const c=card(g,'铁索连环'),d=g.pile.at(-1);
  unchanged(g,'reforge',[card(g,'桃').id]);
  act(g,'reforge',[c.id]); phase(g,'play');
  assert.ok(g.bin.includes(c)); assert.ok(g.hand[0].includes(d));
  assert.equal(g.played,0); assert.equal(g.steps,0); assert.ok(!g.chain.some(Boolean));
  assert.equal(g.hand[1].length,1);
  const x=setup([],['铁索连环'],['闪'],{ai:true});
  tick(x); assert.deepEqual(names(x.hand[1]),['闪']); assert.deepEqual(names(x.bin),['铁索连环']);
});
test('判定区后放先判，兵粮和乐分别跳过摸牌、出牌',()=>{
  for (const skipDraw of [true,false]) for (const skipPlay of [true,false]) {
    const g=setup(['乐不思蜀','乐不思蜀','兵粮寸断'],['杀'],
      [skipDraw?'L闪':'D杀',skipPlay?'D杀':'L闪','闪','闪']);
    const [first,second]=g.pile.slice(-2).reverse();
    play(g,'乐不思蜀'); unchanged(g,'confirm',[card(g,'乐不思蜀').id]);
    play(g,'兵粮寸断'); assert.deepEqual(names(g.judge[1]),['乐不思蜀','兵粮寸断']);
    startSoldier(g); phase(g,'ai');
    assert.equal(g.judge[1].length,0); assert.ok(g.bin.includes(first)&&g.bin.includes(second));
    assert.equal(g.hand[1].length,skipDraw?1:3);
    tick(g); phase(g,skipPlay?'play':'answer');
  }
});
test('闪电黑桃 2 至 9 命中，其他点数与花色传递',()=>{
  for (const [top,hit] of [['R2八卦阵',true],['R9杀',true],['RA决斗',false],['R10杀',false],['D6杀',false]]) {
    const g=setup([],[],[top,'闪','闪'],{judge:[[],['闪电']]});
    const bolt=g.judge[1][0]; startSoldier(g);
    assert.equal(g.hp[1],hit?1:4); assert.equal(g.bin.includes(bolt),hit);
    assert.equal(g.judge[0].includes(bolt),!hit);
  }
});
test('双方各有一张闪电时，本阶段不重复判定同一张牌',()=>{
  const g=setup([],[],['L2闪','R8杀','桃'],{judge:[['闪电'],['闪电']]});
  const bolts=g.judge.map(zone=>zone[0]);
  startSoldier(g); phase(g,'ai');
  for (const p of [0,1]) assert.equal(g.judge[p][0],bolts[p]);
  assert.equal(g.hp[1],4); assert.deepEqual(names(g.hand[1]),['杀','桃']);
  assert.deepEqual(names(g.bin),['闪']);
});
test('判定时无懈不翻牌，过河拆桥可以移除判定牌',()=>{
  const g=setup(['乐不思蜀'],['无懈可击'],['闪','雷杀','桃']);
  play(g,'乐不思蜀'); assert.equal(g.hand[1].length,1);
  startSoldier(g); assert.deepEqual(names(g.hand[1]),['闪','雷杀']);
  assert.equal(g.pile.at(-1).t,'桃'); assert.equal(g.judge[1].length,0);
  const x=setup(['过河拆桥'],['桃'],[],{judge:[[],['兵粮寸断']]});
  const c=x.judge[1][0];
  play(x,'过河拆桥'); phase(x,'target'); unchanged(x,'choose',[],{index:999});
  select(x,c.id); assert.ok(x.bin.includes(c)); assert.equal(x.judge[1].length,0);
  assert.equal(x.hand[1].length,1);
});
test('无懈与反无懈逐张消耗，结算前锦囊留在处理区',()=>{
  for (const n of [1,2]) {
    const g=setup(['无中生有','无懈可击','桃'],Array(n).fill('无懈可击'),['闪','雷杀']);
    const trick=play(g,'无中生有'); phase(g,'counter'); assert.ok(g.table.includes(trick));
    unchanged(g,'confirm',[card(g,'桃').id]); play(g,'无懈可击'); phase(g,'play');
    assert.deepEqual(names(g.hand[0]),n===1?['桃','闪','雷杀']:['桃']);
    assert.equal(g.bin.length,2+n); assert.ok(g.bin.includes(trick));
  }
  const x=setup(['无懈可击','无懈可击'],['南蛮入侵','无懈可击'],[],{ai:true});
  tick(x); phase(x,'counter'); play(x,'无懈可击'); phase(x,'counter');
  pass(x); phase(x,'answer'); pass(x); phase(x,'ai'); assert.equal(x.hp[0],3);
});
test('五谷丰登两张明牌可选，余牌交给另一方，牌堆中途耗尽时洗牌',()=>{
  for (const i of [0,1]) {
    const g=setup(['五谷丰登'],[],['闪','桃']);
    const [first,second]=g.pile.slice(-2).reverse(),trick=play(g,'五谷丰登');
    phase(g,'harvest'); assert.deepEqual(names(g.table),['五谷丰登','闪','桃']);
    unchanged(g,'choose',[],{index:-1}); unchanged(g,'choose',[],{index:2});
    select(g,i); phase(g,'play');
    assert.ok(g.hand[i].includes(first)); assert.ok(g.hand[1-i].includes(second));
    assert.equal(g.bin.length,1); assert.equal(g.bin[0],trick);
  }
  const x=setup([],['五谷丰登'],['铁索连环','桃'],{ai:true});
  tick(x); assert.deepEqual(names(x.hand[1]),['桃']); assert.deepEqual(names(x.hand[0]),['铁索连环']);
  const y=setup(['五谷丰登'],[],['桃','闪']);
  y.hand[1].push(...y.pile.splice(0,y.pile.length-2)); y.bin.push(y.pile.shift()); check(y);
  play(y,'五谷丰登'); assert.deepEqual(names(y.table),['五谷丰登','桃','闪']);
  select(y,0); phase(y,'play'); assert.deepEqual(names(y.bin),['五谷丰登']);
});
test('火攻弃同花色，展示保留，主动放弃及无匹配时不伤害',()=>{
  for (const accept of [true,false]) {
    const g=setup(['火攻','L闪','R杀'],['L桃'],[],{gear:[[],['藤甲']]});
    const shown=g.hand[1][0],cost=card(g,'L闪');
    play(g,'火攻'); phase(g,'fire'); unchanged(g,'confirm',[card(g,'R杀').id]);
    if (accept) play(g,'L闪'); else pass(g);
    phase(g,'play'); assert.equal(g.hp[1],accept?2:4); assert.equal(g.bin.includes(cost),accept);
    assert.equal(g.hand[1][0],shown);
  }
  const x=setup(['火攻','R杀'],['L桃']);
  play(x,'火攻'); phase(x,'play'); assert.equal(x.hp[1],4);
  const y=setup(['L桃'],['火攻','L闪'],[],{ai:true});
  tick(y); phase(y,'show'); unchanged(y,'pass'); play(y,'L桃');
  phase(y,'ai'); assert.equal(y.hp[0],3); assert.deepEqual(names(y.hand[0]),['桃']);
  assert.equal(y.hand[1].length,0);
});
test('火攻反无懈后若展示方空手，双方都不会卡在展示阶段',()=>{
  const g=setup(['火攻','无懈可击'],['无懈可击']);
  play(g,'火攻'); phase(g,'counter'); play(g,'无懈可击'); phase(g,'play');
  const x=setup(['无懈可击'],['火攻','无懈可击'],[],{ai:true});
  tick(x); phase(x,'counter'); play(x,'无懈可击'); phase(x,'ai');
  for (const s of [g,x]) { assert.equal(s.bin.length,3); assert.equal(s.hp.join(','),'4,4'); }
});
test('借刀响应属性杀，放弃时转移同一张武器',()=>{
  const g=setup(['借刀杀人','闪'],['雷杀'],[],{gear:[[],['青釭剑']]});
  play(g,'借刀杀人'); phase(g,'answer'); play(g,'闪'); phase(g,'play');
  assert.equal(g.slash,0); assert.equal(g.equip[1].武器.t,'青釭剑');
  const x=setup([],['借刀杀人'],[],{gear:[['古锭刀'],[]],ai:true});
  const weapon=x.equip[0].武器;
  tick(x); phase(x,'borrow'); pass(x); phase(x,'ai');
  assert.ok(x.hand[1].includes(weapon)); assert.equal(x.equip[0].武器,undefined);
});
console.log('PASS',tests,'组军争回归场景，',checks,'次实体牌校验');
