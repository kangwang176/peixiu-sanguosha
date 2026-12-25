// node duel-test.cjs [局数，默认 200] [compact|reference]
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const args=process.argv.slice(2),reference=args.includes('reference'),compact=reference||args.includes('compact');
const options=args.filter(x=>x!=='compact'&&x!=='reference');
assert.ok(options.length<=1&&args.length===options.length+Number(compact),'参数应为 [局数] [compact|reference]');
const maps=['terrain.js','compact.js'];
if(reference||fs.existsSync(path.join(__dirname,'reference.js')))maps.push('reference.js');
const code=[...maps,'junzheng.js','duel.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
const {Terrain:T,Duel:D,Junzheng:J}=vm.runInNewContext(code+'\n;({Terrain,Duel,Junzheng})');
const all=g=>[...g.pile,...g.bin,...g.hand[0],...g.hand[1],...g.table,...D.board(g,0),...D.board(g,1)];
// 独立核对基础牌表，再按实体编号跟踪每局。额外宝物只由已执行的温县、泰山选择登记。
const canonical=Array.from(J.cards,c=>({...c}));
assert.equal(canonical.length,160);
const original=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../data/cards/ol-160.json'),'utf8'));
const suit={U:'♦',L:'♥',D:'♣',R:'♠'},rank=[null,'A',2,3,4,5,6,7,8,9,10,'J','Q','K'];
const printed=(pack,t,s,r)=>JSON.stringify([pack,t,s,r]);
assert.deepEqual(canonical.map((c,i)=>{
  assert.equal(c.id,i);assert.ok(!c.virtual&&!c.extra&&c.kind!=='宝物');
  return printed(c.pack,c.t,suit[c.s],rank.indexOf(c.r));
}).sort(),original.map(c=>printed(c.pack,c.name,c.suit,c.rank)).sort(),'基础 160 张与 OL 独立牌表不符');
const treasures={
  温县:{t:'虚妄之冕',s:'D',r:4,key:'xuwang_crown'},
  泰山:{t:'螭纹玉佩',s:'L',r:5,key:'chiwen_jade'}
};
const issued=new WeakMap(),obtained={温县:0,泰山:0};
let checks=0,moves=0;
function invariant(g){
  checks++;
  const seen=new Set(),extra=issued.get(g);
  assert.equal(g.nextId,160+extra.length,'下一编号须与已发宝物总数一致');
  let base=0;
  for(const c of all(g)){
    if(!Number.isInteger(c.id)||c.id<0||seen.has(c.id)||c.virtual)assert.fail('实体编号非法或重复 '+c.id);
    seen.add(c.id);
    if(c.id<160){
      const ref=canonical[c.id];base++;
      assert.ok(!c.extra&&ref.s===c.s&&ref.r===c.r&&ref.t===c.t&&ref.kind===c.kind&&
        ref.pack===c.pack&&ref.key===c.key&&ref.fkRow===c.fkRow,'基础牌标识变化');
    }else{
      const ref=extra[c.id-160];
      assert.ok(ref&&c.extra===true&&c.kind==='宝物'&&c.pack==='山河图'&&
        ref.t===c.t&&ref.s===c.s&&ref.r===c.r&&ref.key===c.key,'宝物来源或牌面错误');
    }
  }
  assert.equal(base,160,'基础实体缺失');
  assert.equal(seen.size,160+extra.length,'已发宝物缺失');
  const atlas=g.reference?T.reference:g.compact?T.compact:T.maps;
  assert.equal(D.map(g),atlas[g.m],'地图版本或州错位');
  assert.ok(atlas[g.m].tiles.includes(g.pos));
  assert.ok(g.mask>=0&&g.mask<1<<D.map(g).cities.length);
  assert.ok(g.hp.every((n,p)=>Number.isInteger(n)&&n<=D.maxHp(g,p)));
  if(g.phase==='end'){
    assert.ok(g.won===0||g.won===1);
    assert.ok(g.hp[g.won]>0&&g.hp[1-g.won]<=0);
  }else{
    assert.equal(g.won,null);
    assert.ok(g.hp[1]>0);
    if(g.phase==='jinlan'&&g.pending.resume?.kind==='afterDamage')assert.equal(g.turn,0);
    else assert.equal(g.hp[0]<=0,g.phase==='rescue');
  }
  if(g.phase==='answer')assert.ok(g.pending?.need);
  if(g.phase==='ai')assert.equal(g.turn,1);
  if(g.phase==='play')assert.equal(g.turn,0);
  if(g.phase==='choice')assert.ok(g.offers.length>0&&g.offers.length<=3);
  if(g.phase==='discard')assert.ok(g.hand[0].length>D.handLimit(g,0));
  if(g.buff)assert.ok(D.talents[g.buff.key]);
  for(const skill of g.pool)assert.ok(D.talents[skill.key]);
}
function act(g,cmd,ids=[],opts={}){
  const key=g.phase==='choice'&&cmd==='choose'&&g.offers[opts.index]?.key;
  D.act(g,cmd,ids,opts);moves++;
  if(Object.hasOwn(treasures,key)){
    const extra=issued.get(g),id=160+extra.length;
    extra.push(treasures[key]);obtained[key]++;
    assert.ok(g.hand[0].some(c=>c.id===id&&c.t===treasures[key].t),'选择技能时宝物应先进入手牌');
  }
  invariant(g);
}
function start(options={}){
  const g=D.create({seed:31,demo:true,...options});
  issued.set(g,[]);
  invariant(g);
  return g;
}
function suits(g){return new Set(g.hand[0].map(c=>c.s)).size}
const matches=(c,s)=>c.t===s||c.s+c.t===s;
// 指定双方手牌及牌堆顶，不造牌、不修改接口。顶牌按摸取顺序传入。
function setup(player=[],soldier=[],top=[],idx=0){
  const g=start({start:idx,demo:false});
  const pile=all(g);
  function get(s){
    const i=pile.findIndex(c=>matches(c,s));assert.ok(i>=0,'没有足够的 '+s);
    return pile.splice(i,1)[0];
  }
  g.hand=[player.map(get),soldier.map(get)];
  const extra=top.map(get);
  g.pile=pile.concat(extra.reverse());g.bin=[];
  invariant(g);
  return g;
}
function soldier(player,soldier,top=[]){
  const g=setup(player,soldier,top);
  g.phase='ai';g.turn=1;g.aiPlays=0;
  return g;
}
function card(g,s,opts){
  const c=g.hand[0].find(c=>matches(c,s));
  assert.ok(c,'手牌中没有 '+s);
  act(g,'confirm',[c.id],opts);
}
const ids=(g,n=g.hand[0].length)=>g.hand[0].slice(0,n).map(c=>c.id);
const tick=g=>act(g,'tick');
const expectPhase=(g,phase)=>assert.equal(g.phase,phase);
function unchanged(g,cmd,id,opts){
  const before=JSON.stringify(g);
  act(g,cmd,id,opts);
  assert.equal(JSON.stringify(g),before,'无效指令改变了状态');
}
function test(name,fn){fn();console.log('PASS',name)}
test('开局、随机种子、缺花色补齐',()=>{
  const g=start();
  assert.equal(g.hand[0].length,6);
  assert.equal(g.hand[1].length,4);
  assert.equal(g.hp.join(','),'4,4');
  assert.equal(g.round,1);assert.equal(g.pool[0].name,'并州');
  assert.equal(g.hand[0].slice(0,4).map(c=>c.s).join(''),'LRUD');
  assert.equal(JSON.stringify(g),JSON.stringify(start()));
  let max=0;
  for(let seed=1;seed<=100;seed++){
    const x=start({start:seed%16,demo:false,seed});
    assert.equal(suits(x),4);assert.equal(x.m,seed%16);
    const missing=4-new Set(x.hand[0].slice(0,4).map(c=>c.s)).size;
    assert.equal(x.hand[0].length,6+missing);
    assert.equal(new Set(x.hand[0].slice(0,-2).map(c=>c.s)).size,4,'茂著必须先补色，再独立摸两张');
    max=Math.max(max,missing);
  }
  assert.ok(max>=2);
});
test('采风排除、牌堆优先、弃牌堆补足、短缺及四花色确认',()=>{
  // 三花色弃牌，只允许第四花色。将其余同花色卡放入对方手牌。
  for(const [inDeck,inBin] of [[4,3],[1,3],[0,2],[0,0]]){
    const g=setup(['U杀','L杀','D杀']);
    const spades=g.pile.filter(c=>c.s==='R');
    g.pile=g.pile.filter(c=>c.s!=='R');
    const first=spades.splice(0,inDeck),second=spades.splice(0,inBin);
    g.pile.push(...first);g.bin.push(...second);g.hand[1].push(...spades);
    act(g,'exchange');act(g,'cancel');assert.equal(g.swapped,false);
    act(g,'exchange');unchanged(g,'confirm',[999]);unchanged(g,'confirm',[ids(g)[0],ids(g)[0]]);
    act(g,'confirm',ids(g));expectPhase(g,'play');assert.equal(g.swapped,true);
    assert.equal(g.hand[0].length,Math.min(3,inDeck+inBin));
    assert.ok(g.hand[0].every(c=>c.s==='R'));
    assert.ok(g.hand[0].slice(0,Math.min(inDeck,3)).every(c=>first.includes(c)));
    assert.ok(g.hand[0].slice(inDeck).every(c=>second.includes(c)));
    unchanged(g,'exchange');
  }
  const g=start(),four=ids(g,4);
  act(g,'exchange');unchanged(g,'confirm',four);
  const reserved=g.hand[0].slice(4).map(c=>c.id);
  act(g,'confirm',four,{empty:true});assert.equal(g.hand[0].length,2);
  assert.deepEqual(g.hand[0].map(c=>c.id),reserved);
  assert.ok(four.every(id=>g.bin.some(c=>c.id===id)));
});
test('尽览开关、沿途收集、转向、连续开图、采风刷新',()=>{
  const skip=setup(['U酒']);card(skip,'酒',{walk:false});
  assert.equal(skip.steps,0);assert.equal(skip.pos,T.maps[0].start);
  const g=start();
  act(g,'exchange');act(g,'confirm',[g.hand[0][4].id]);
  g.hp[0]=3;
  const next=g.order[0];
  card(g,'U诸葛连弩');assert.equal(g.pos,4);assert.equal(g.hand[0].length,6);
  assert.equal(g.equip[0].武器.t,'诸葛连弩');
  card(g,'L无中生有');assert.equal(g.pos,0);
  card(g,'D过河拆桥');assert.equal(g.trail.join(),'0,7,14,21,28,21,14');
  assert.ok(g.swapped);card(g,'R顺手牵羊');
  assert.equal(g.finished,1);assert.equal(g.cities,4);assert.equal(g.steps,4);
  assert.equal(g.round,1);assert.equal(g.m,next);assert.equal(g.pool.length,6);
  assert.equal(g.pos,T.maps[next].start);assert.equal(g.mask,0);
  assert.equal(g.hp[0],4);assert.equal(suits(g),4);assert.equal(g.swapped,false);
  assert.equal(g.slash,0);
  act(g,'exchange');expectPhase(g,'exchange');act(g,'cancel');
  act(g,'end');if(g.phase==='discard')act(g,'confirm',ids(g,g.hand[0].length-D.handLimit(g,0)));
  assert.equal(g.offers.length,3);
  assert.ok(g.offers.every(k=>g.pool.includes(k)));
});
test('冀州自动位移落入下一城，重复经过不再领收益',()=>{
  const g=setup(['L无中生有','U诸葛连弩','R青釭剑','U方天画戟','L无中生有'],[],[],4);
  g.hp[0]=2;
  card(g,'L无中生有');card(g,'U诸葛连弩');
  const before=g.cities,n=g.hand[0].length;
  card(g,'R青釭剑');assert.equal(g.trail.join(),'7,8,9,10,11,12,19');
  assert.equal(g.cities,before+3);assert.equal(g.hp[0],3);
  assert.equal(g.hand[0].length,n+1);
  card(g,'U方天画戟');card(g,'L无中生有');
  assert.equal(g.cities,before+3);assert.equal(g.hp[0],3);
});
test('士兵响应杀，玩家响应杀、万箭、南蛮，错误牌与放弃',()=>{
  const a=setup(['杀','杀','桃','闪'],['闪']);
  card(a,'杀');assert.equal(a.hp[1],4);assert.equal(a.hand[1].length,0);
  for(const c of a.hand[0])unchanged(a,'confirm',[c.id]);
  for(const [type,need] of [['杀','闪'],['万箭齐发','闪'],['南蛮入侵','杀']]){
    const g=soldier([need,'桃'],[type]);tick(g);expectPhase(g,'answer');
    assert.equal(g.pending.need,need);unchanged(g,'confirm',[g.hand[0][1].id]);
    card(g,need);expectPhase(g,'ai');assert.equal(g.hp[0],4);
    const p=soldier([],[type]);tick(p);act(p,'pass');assert.equal(p.hp[0],3);
  }
});
test('双方发起的决斗，交替响应与延迟走图',()=>{
  const g=setup(['D决斗','杀','杀'],['杀','杀']);
  card(g,'决斗');expectPhase(g,'answer');assert.equal(g.steps,0);
  card(g,'杀');expectPhase(g,'answer');assert.equal(g.steps,0);
  card(g,'杀');expectPhase(g,'play');assert.equal(g.hp[1],3);
  assert.equal(g.steps,1);assert.equal(g.slash,0);
  const p=soldier(['杀'],['决斗']);tick(p);card(p,'杀');
  expectPhase(p,'ai');assert.equal(p.hp[1],3);
  const q=setup(['决斗'],['杀']);card(q,'决斗');act(q,'pass');
  expectPhase(q,'play');assert.equal(q.hp[0],3);
});
test('酒、濒死连续救援、双方死亡和结束后锁定',()=>{
  let g=setup(['酒','酒','杀'],['桃','酒']);g.hp[1]=1;
  card(g,'酒');unchanged(g,'confirm',[g.hand[0][0].id]);card(g,'杀');
  assert.equal(g.hp[1],1);assert.equal(g.hand[1].length,0);assert.equal(g.drunk,false);
  g=setup(['酒','杀'],['桃']);g.hp[1]=1;card(g,'酒');card(g,'杀');
  expectPhase(g,'end');assert.equal(g.won,0);unchanged(g,'end');
  for(const hand of [['桃','酒'],['酒'],[],['桃','桃']]){
    const x=soldier(hand,['酒','杀']);x.hp[0]=1;
    tick(x);assert.ok(x.drunk);tick(x);assert.equal(x.pending.n,2);
    act(x,'pass');
    if(hand.length===2&&hand[1]==='桃')act(x,'pass');
    else for(const t of hand){expectPhase(x,'rescue');card(x,t)}
    if(hand[1]==='酒'){expectPhase(x,'ai');assert.equal(x.hp[0],1)}
    else{expectPhase(x,'end');assert.equal(x.won,1);unchanged(x,'tick')}
  }
});
test('弃牌、选技、士兵行动与弃牌、临时技能到期',()=>{
  const g=setup(['杀','杀','桃','闪','闪'],['闪','闪','闪'],['闪','闪']);
  g.pool=[{name:'武都',key:'武都'}];act(g,'end');expectPhase(g,'discard');
  unchanged(g,'confirm',ids(g,2));act(g,'confirm',[g.hand[0][4].id]);
  expectPhase(g,'choice');assert.equal(g.offers.length,1);
  act(g,'choose',[],{index:0});expectPhase(g,'ai');assert.equal(g.hand[1].length,5);
  tick(g);expectPhase(g,'play');assert.equal(g.round,2);assert.equal(g.hand[1].length,4);
  assert.equal(D.limit(g),Infinity);card(g,'杀');card(g,'杀');assert.equal(g.slash,2);
  act(g,'end');if(g.phase==='discard')act(g,'confirm',ids(g,g.hand[0].length-D.handLimit(g,0)));
  expectPhase(g,'choice');assert.equal(g.buff,null);assert.equal(D.limit(g),1);
  const p=start();p.buff={name:'陈留',key:'陈留',used:false};act(p,'end');
  expectPhase(p,'choice');assert.equal(p.hand[0].length,6);assert.equal(p.buff,null);
});
test('回合末获技即时、回合末选发、祁县主动与士兵回合护卫',()=>{
  const g=setup(['闪'],[]);
  g.pool=[{name:'北海',key:'北海'}];act(g,'end');expectPhase(g,'choice');
  act(g,'choose',[],{index:0});expectPhase(g,'ai');assert.equal(g.hand[0].length,4);
  const x=setup(['U闪','D酒'],[]);x.pool=[{name:'凉州',key:'凉州'}];
  act(x,'end');expectPhase(x,'choice');act(x,'choose',[],{index:0});expectPhase(x,'skillpick');
  unchanged(x,'confirm',[x.hand[0][0].id]);
  act(x,'confirm',[x.hand[0][1].id],{walk:false});expectPhase(x,'ai');assert.equal(x.hp[1],3);
  assert.ok(x.buff.used);
  const y=soldier([],['杀','万箭齐发']);
  y.qinzhou=true;y.buff={name:'秦州',key:'秦州',used:true};tick(y);expectPhase(y,'ai');
  assert.ok(!y.qinzhou);tick(y);expectPhase(y,'answer');act(y,'pass');assert.equal(y.hp[0],3);
});
test('兖州每回合首次回复后摸牌，对手回合自救后触发且随后重置',()=>{
  const x=soldier(['桃','桃'],['杀']);
  x.buff={name:'兖州',key:'兖州',used:false};x.hp[0]=1;
  tick(x);act(x,'pass');expectPhase(x,'rescue');card(x,'桃');
  assert.equal(x.usedTurn.兖州,true);assert.equal(x.hand[0].length,2);
  tick(x);expectPhase(x,'play');const before=x.hand[0].length;card(x,'桃',{walk:false});
  assert.equal(x.usedTurn.兖州,true);assert.equal(x.hand[0].length,before);
});
test('弃牌堆重新洗牌',()=>{
  const g=setup(['无中生有']);g.bin.push(...g.pile.splice(0));card(g,'无中生有',{walk:false});
  assert.equal(g.hand[0].length,2);assert.equal(g.bin.length,1);assert.equal(g.bin[0].t,'无中生有');
});
const games=Number(options[0]||200);
assert.ok(Number.isSafeInteger(games)&&games>0);
const wins=[0,0];let cycles=0,maxRound=0;
for(let i=1;i<=games;i++){
  let seed=(i*456791)>>>0;
  const rand=n=>{seed=(Math.imul(22695477,seed)+1)>>>0;return Math.floor(n*seed/4294967296)};
  const choose=a=>a[rand(a.length)];
  const g=start({seed,demo:i%7===0,start:i%16,compact,reference});
  assert.equal(D.map(g),(reference?T.reference:compact?T.compact:T.maps)[g.m],'未使用指定的随机对局地图');
  try{
    for(let k=0;k<3000&&g.phase!=='end';k++){
      const hand=g.hand[0],legal=hand.filter(c=>!D.reason(g,c));
      switch(g.phase){
        case 'play':{
          if(!g.swapped&&hand.length&&(!legal.length||!rand(5))){act(g,'exchange');break}
          if(D.able(g)&&rand(5)){act(g,'active');break}
          if(!legal.length||!rand(14)||g.played>=40){act(g,'end');break}
          // 参考图可进入无法收齐剩余城市的状态。无解时仍从所有合法手牌中选牌。
          const preferred=T.solve(D.map(g),g.pos,g.mask)?.[0];
          const guided=preferred?legal.filter(c=>c.s===preferred):[];
          act(g,'confirm',[choose(guided.length&&rand(3)?guided:legal).id],{walk:rand(12)?(rand(2)?'ask':true):false});
          break;
        }
        case 'stargaze':{
          const x=g.pending;
          if(x.topIds.length>1&&rand(2))act(g,'star-move',[],{id:x.topIds[0],to:'bot'});
          act(g,'confirm');break;
        }
        case 'mianzhu':act(g,rand(4)?'confirm':'pass');break;
        case 'skillpick':{
          const x=g.pending;
          if(x.t==='祁县'){
            const eqs=[...g.hand[0],...Object.values(g.equip[0])].filter(c=>!D.reason(g,c));
            const pickC=eqs.length?choose(eqs):null;
            if(pickC&&D.qixianCan(g,pickC,'sha')&&rand(2))act(g,'skill-sha',[pickC.id]);
            else if(pickC&&D.qixianCan(g,pickC,'dismantle'))act(g,'skill-dismantle',[pickC.id]);
            else act(g,'cancel');
            break;
          }
          if(x.mode==='board'){
            const opts=D.moveOptions(g);
            if(opts.length&&rand(3))act(g,'choose',[],{index:rand(opts.length)});else act(g,'pass');
            break;
          }
          if(x.mode==='target'){
            if(x.t==='东海'){act(g,'choose',[],{index:rand(2)});break}
            if(!rand(3)){act(g,'pass');break}
            if(x.t==='天水'){act(g,'choose',[],{index:g.hand[1].length?1:0});break}
            if(x.t==='临邛'){act(g,'choose',[],{index:g.hand[1].length||D.board(g,1).length?1:0});break}
            act(g,'choose',[],{index:rand(2)});break;
          }
          if(x.mode==='cards'){
            const pool=(x.allowEquip?[...g.hand[0],...Object.values(g.equip[0])]:g.hand[0]).filter(c=>!D.reason(g,c));
            if(pool.length>=x.min&&rand(3))act(g,'confirm',pool.slice(0,Math.min(x.max,Math.max(x.min,1))).map(c=>c.id));
            else act(g,x.sub?'cancel':'pass');
            break;
          }
          act(g,rand(3)?'confirm':'pass');break;
        }
        case 'jinlan':act(g,rand(5)?'confirm':'pass');break;
        case 'exchange':{
          const picks=hand.filter(()=>!rand(3));
          act(g,'confirm',picks.length?picks.map(c=>c.id):[choose(hand).id],{empty:true});break;
        }
        case 'discard':act(g,'confirm',ids(g,hand.length-D.handLimit(g,0)));break;
        case 'choice':act(g,'choose',[],{index:rand(g.offers.length)});break;
        case 'harvest':act(g,'choose',[],{index:rand(2)});break;
        case 'target':act(g,'choose',[],{index:choose([...D.board(g,1).map(c=>c.id),...(g.hand[1].length?[-1]:[])])});break;
        case 'ice':act(g,rand(2)?'pass':'confirm');break;
        case 'icepick':{
          const opts=[...Object.values(g.equip[1]).map(c=>c.id),...(g.hand[1].length?[-1]:[])];
          if(g.pending.picked>0&&!rand(3))act(g,'pass');
          else act(g,'choose',[],{index:choose(opts)});break;
        }
        case 'fan':act(g,rand(2)?'confirm':'pass');break;
        case 'qilin':{
          const hs=[...(g.equip[1].防御马?[0]:[]),...(g.equip[1].进攻马?[1]:[])];
          if(hs.length&&rand(3))act(g,'choose',[],{index:choose(hs)});else act(g,'pass');break;
        }
        case 'zangke':{
          if(g.pending.step==='own'){
            const pool=[...g.hand[0],...Object.values(g.equip[0])];
            if(pool.length&&rand(3))act(g,'confirm',[choose(pool).id]);else act(g,'pass');
          }else{
            const opts=[...Object.values(g.equip[1]).map(c=>c.id),...(g.hand[1].length?[-1]:[])];
            act(g,'choose',[],{index:choose(opts)});
          }break;
        }
        case 'handan':act(g,rand(2)?'confirm':'pass');break;
        case 'axe':{
          const pool=D.axePool(g,0);
          act(g,rand(2)||pool.length<2?'pass':'confirm',pool.slice(0,2).map(c=>c.id));break;
        }
        case 'show':act(g,'confirm',[choose(legal).id]);break;
        case 'counter':case 'fire':case 'borrow':
        case 'answer':case 'rescue':
          if(legal.length&&(g.phase==='rescue'||rand(5)))act(g,'confirm',[choose(legal).id]);
          else act(g,'pass');
          break;
        case 'ai':tick(g);break;
        default:assert.fail('不认识的阶段 '+g.phase);
      }
    }
    assert.equal(g.phase,'end','随机对局未能在 3000 次操作内完成');
    wins[g.won]++;cycles+=g.finished;maxRound=Math.max(maxRound,g.round);
  }catch(e){
    console.error({i,initial:g.initial,phase:g.phase,round:g.round,log:g.journal.slice(-6)});throw e;
  }
}
console.log('PASS 随机完整对局',{compact,reference,games,wins,cycles,maxRound,moves,checks,obtained});
