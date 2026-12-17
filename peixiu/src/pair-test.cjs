// 固定丈八蛇矛场景。每步按原始牌号验算实体区，展示牌和战报不计入。
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=['terrain.js','junzheng.js','duel.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
const {Duel:D,Junzheng:J}=vm.runInNewContext(source+'\n;({Duel,Junzheng})');
let checks=0,tests=0;
function check(g){
  const cards=[...g.pile,...g.bin,...g.table,...g.hand.flat(),...g.judge.flat(),...g.equip.flatMap(e=>Object.values(e))];
  assert.equal(cards.length,160);
  cards.sort((a,b)=>a.id-b.id);
  for(let i=0;i<160;i++){
    for(const key of ['id','pack','s','r','t','kind'])assert.equal(cards[i][key],J.cards[i][key],'实体牌 '+i+' '+key);
  }
  assert.ok(J.valid(g));
  if(['play','ai','end'].includes(g.phase))assert.equal(g.table.length,0);
  checks++;
}
function act(g,cmd,ids=[],opts={}){
  D.act(g,cmd,ids,opts);check(g);
}
function unchanged(g,cmd,ids){
  const before=JSON.stringify(g);
  act(g,cmd,ids);
  assert.equal(JSON.stringify(g),before,'无效指令竟然改变了牌局 '+cmd);
}
function test(name,body){
  body();tests++;console.log('PASS',name);
}
const ids=cards=>Array.from(cards,c=>c.id);
function setup(hand,foe=[],armor='',ai=false){
  const g=D.create({seed:32,start:0});
  const pool=[...g.pile,...g.hand.flat()];
  function take(spec){
    const i=pool.findIndex(c=>[c.t,c.s+c.t,c.s+c.r+c.t].includes(spec));
    assert.ok(i>=0,'找不到牌 '+spec);
    return pool.splice(i,1)[0];
  }
  g.hand=[hand.map(take),foe.map(take)];
  g.equip[0].武器=take('丈八蛇矛');
  if(armor)g.equip[1].防具=take(armor);
  g.pile=pool;
  if(ai){g.turn=1;g.phase='ai';g.aiPlays=0}
  check(g);
  return g;
}
function confirmPair(g){
  const from=g.phase;
  assert.ok(D.canPair(g));
  const cost=ids(g.hand[0].slice(0,2));
  act(g,'pair');assert.equal(g.phase,'pair');assert.equal(g.pairFrom,from);
  act(g,'confirm',cost);
  assert.equal(g.pairFrom,undefined);
  for(const id of cost){
    assert.ok(!ids(g.hand[0]).includes(id));
    assert.equal(ids([...g.table,...g.bin]).filter(x=>x===id).length,1);
  }
  return cost;
}

test('未装备、缺牌、需闪、用完杀和弃牌阶段均不可合杀',()=>{
  const none=setup(['闪','闪','桃']);none.hand[0].push(none.equip[0].武器);delete none.equip[0].武器;
  const short=setup(['闪']);
  const dodge=setup(['桃','桃'],['万箭齐发'],'',true);act(dodge,'tick');
  assert.equal(dodge.pending.need,'闪');
  const spent=setup(['雷杀','闪','闪']);act(spent,'confirm',[spent.hand[0][0].id],{walk:false});
  const discard=setup(['闪','闪','闪','闪','闪']);act(discard,'end');assert.equal(discard.phase,'discard');
  for(const g of [none,short,dodge,spent,discard]){
    assert.ok(!D.canPair(g));unchanged(g,'pair');
  }
});

test('双选拒绝重复编号、第三张和非手牌，取消及读档后仅扣两张同牌面实体',()=>{
  const g=setup(['UJ闪','UJ闪','UJ闪','火杀']);
  const [a,b,c,d]=ids(g.hand[0]);
  const before=JSON.stringify(g);
  act(g,'pair');
  for(const bad of [[],[a],[a,a],[a,b,c],[a,g.equip[0].武器.id],[a,g.pile[0].id],[a,-1]])unchanged(g,'confirm',bad);
  for(const cmd of ['pair','pass','end','exchange'])unchanged(g,cmd);
  act(g,'cancel');assert.equal(JSON.stringify(g),before);
  act(g,'pair');
  const copy=JSON.parse(JSON.stringify(g));check(copy);
  act(copy,'confirm',[c,a]);
  assert.deepEqual(ids(copy.hand[0]),[b,d]);
  assert.deepEqual(ids(copy.bin).sort((x,y)=>x-y),[a,c].sort((x,y)=>x-y));
  assert.equal(copy.steps,0);assert.equal(copy.played,1);assert.equal(copy.slash,1);
  assert.equal(copy.hp[1],3);assert.ok(!D.canPair(copy));
  unchanged(copy,'confirm',[c,a]);unchanged(copy,'confirm',[d]);
});

test('主动合杀消耗酒效，双黑受仁王盾抵消，混色可命中，藤甲和闪有效',()=>{
  const wine=setup(['酒','闪','桃']);act(wine,'confirm',[wine.hand[0][0].id],{walk:false});
  assert.equal(wine.drunk,true);confirmPair(wine);
  assert.equal(wine.drunk,false);assert.equal(wine.hp[1],2);assert.equal(wine.steps,0);
  for(const [hand,guard,damage] of [
    [['R酒','D酒'],'仁王盾',0],[['R酒','U闪'],'仁王盾',1],[['闪','闪'],'藤甲',0]
  ]){
    const g=setup(hand,[],guard);confirmPair(g);assert.equal(g.hp[1],4-damage);assert.equal(g.slash,1);
  }
  const dodge=setup(['闪','闪'],['闪']);confirmPair(dodge);
  assert.equal(dodge.hand[1].length,0);assert.equal(dodge.hp[1],4);assert.equal(dodge.bin.length,3);
});

test('响应士兵决斗、南蛮入侵和借刀杀人，取消保留上下文，读档再响应不占出牌次数',()=>{
  for(const t of ['决斗','南蛮入侵','借刀杀人']){
    const g=setup(['桃','闪'],[t],'',true);
    const spear=g.equip[0].武器.id;
    act(g,'tick');assert.equal(g.pending.t,t);assert.equal(g.phase,t==='借刀杀人'?'borrow':'answer');
    const snapshot=JSON.stringify(g);
    act(g,'pair');const copy=JSON.parse(JSON.stringify(g));check(copy);
    act(copy,'cancel');assert.equal(JSON.stringify(copy),snapshot);
    confirmPair(copy);
    assert.equal(copy.phase,'ai');assert.equal(copy.hand[0].length,0);assert.equal(copy.bin.length,3);
    assert.equal(copy.equip[0].武器.id,spear);assert.equal(copy.slash,0);assert.equal(copy.played,0);
    assert.equal(copy.hp[0],4);assert.equal(copy.hp[1],t==='南蛮入侵'?4:3);assert.equal(copy.steps,0);
  }
  const g=setup(['桃','闪'],['借刀杀人'],'',true),spear=g.equip[0].武器.id;
  act(g,'tick');act(g,'pair');act(g,'cancel');act(g,'pass');
  assert.equal(g.hand[0].length,2);assert.equal(g.equip[0].武器,undefined);assert.deepEqual(ids(g.hand[1]),[spear]);
});

test('自己发起决斗可连续两次合杀，处理区保留第一组实体，结算后仅决斗走图一次',()=>{
  const g=setup(['D决斗','闪','桃','闪','桃'],['雷杀','火杀']);
  const trick=g.hand[0][0].id;act(g,'confirm',[trick]);
  const first=confirmPair(g);
  assert.equal(g.phase,'answer');assert.equal(g.steps,0);
  assert.ok([trick,...first].every(id=>ids(g.table).includes(id)));
  const restored=JSON.parse(JSON.stringify(g));check(restored);
  const second=confirmPair(restored);
  assert.equal(restored.phase,'play');assert.equal(restored.steps,1);assert.equal(restored.slash,0);
  assert.equal(restored.hp[1],3);assert.equal(restored.hp[0],4);
  assert.ok([trick,...first,...second].every(id=>ids(restored.bin).includes(id)));
});

test('合杀结束对局后重复点击不再消耗实体',()=>{
  const g=setup(['闪','桃','闪','桃']);g.hp[1]=1;
  const cost=confirmPair(g);
  assert.equal(g.phase,'end');assert.equal(g.won,0);assert.equal(g.hand[0].length,2);
  unchanged(g,'confirm',cost);unchanged(g,'pair');unchanged(g,'confirm',ids(g.hand[0]));
});
console.log('PASS',tests,'组丈八蛇矛场景，',checks,'次实体牌校验');
