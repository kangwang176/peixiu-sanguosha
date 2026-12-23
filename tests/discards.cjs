// node tests/discards.cjs <离线 HTML> [截图目录]。规则给出实体牌的终点，界面只负责展示。
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const game=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu/peixiu-dingchuan-beta.html'));
function deal({me=[],foe=[],judge=[],top=[],armor=false,old=0,ai=false}){
 newGame({seed:49,reference:true,start:0,aiMode:'standard'});
 const pool=Junzheng.cards.slice();
 function take(key){
  const i=pool.findIndex(c=>[c.t,c.s+c.t,c.s+c.r+c.t].includes(key));
  if(i<0)throw Error('缺牌 '+key);
  return pool.splice(i,1)[0]
 }
 g.hand=[me.map(take),foe.map(take)];
 g.judge=[judge.map(take),[]];
 if(armor)g.equip[1].防具=take('八卦阵');
 const draw=top.map(take);
 g.bin=pool.splice(0,old);g.pile=pool.concat(draw.slice().reverse());
 if(ai){g.turn=1;g.phase='ai';g.aiPlays=0}
 plan=walkAsk=false;render();clearTimeout(timer);save();
 if(!validSave(g))throw Error('布牌错误');
 return draw.map(c=>c.id)
}
function snapshot(){
 const cards=Array.from(document.querySelectorAll('#played figure'));
 const rect=e=>logicalRect(e.getBoundingClientRect());
 return {
  ids:cards.map(c=>+c.dataset.id),bin:g.bin.slice(-4).map(c=>c.id),judged:cards.filter(c=>c.dataset.judge==='true').map(c=>+c.dataset.id),
  tag:cards.map(c=>c.querySelector('figcaption').textContent),valid:validSave(g),cycle:!!$('cycleTray'),
  timings:cards.map(c=>c.getAnimations().map(a=>a.effect.getTiming().delay)),
  sizes:cards.map(c=>rect(c.querySelector('.card')).height),
  side:cards.every(c=>rect(c).left>=rect($('theirs').querySelector('.portrait')).right&&rect(c).bottom<=rect($('atlas')).top)
 }
}
(async()=>{
 const b=await chromium.launch({channel:process.env.PEIXIU_BROWSER||'msedge',headless:true});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000);
  await p.goto(pathToFileURL(game).href);await p.click('#startGame');await p.click('#sheet [data-c=start]');
  const shot=async name=>{if(process.argv[3])await p.screenshot({path:path.join(process.argv[3],name+'.png')})};
  const hasBin=s=>{assert(s.valid);assert.deepEqual(s.ids,s.bin);assert.equal(new Set(s.ids).size,s.ids.length)};
  for(const ai of [false,true]){
   await p.evaluate(deal,ai?{ai,foe:Array(7).fill('闪')}:{me:Array(7).fill('闪')});
   const now=await p.evaluate(ai=>{
    if(ai)go('tick');
    else{
     go('end');if(g.phase!=='discard')throw Error(g.phase);
     selected=g.hand[0].slice(0,3).map(c=>c.id);go('confirm')
    }
    clearTimeout(timer);
    return [...$('played').querySelectorAll('figure')].map(e=>e.getAnimations().map(a=>a.effect.getTiming().delay))
   },ai);
   assert.deepEqual(now,[[0],[0],[0]],'同批三张牌须同时入堆');
   await p.evaluate(()=>Promise.all($('played').getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));
   await shot('弃牌-'+ai);const s=await p.evaluate(snapshot);hasBin(s);assert(!s.cycle&&s.side,JSON.stringify(s));assert.deepEqual(s.tag,Array(3).fill(ai?'士兵':'裴秀'));
   console.log('PASS',ai?'士兵':'裴秀','三张弃牌同步进入弃牌区')
  }
  for(const name of ['哀牢','青州','合肥','弘农']){
   await p.evaluate(deal,{me:name==='弘农'?['青釭剑','八卦阵']:['闪','杀'],foe:['闪','闪']});
   const result=await p.evaluate(name=>{
    g.hp[1]=2;
    g.phase='choice';g.offers=g.pool=[{name,key:name}];resetUI();render(true);
    go('choose',{index:0});
    if(g.phase!=='skillpick')throw Error(name+': '+g.phase);
    if(g.pending.mode==='cards')selected=g.hand[0].map(c=>c.id);
    go('confirm');clearTimeout(timer);
    return {valid:validSave(g),rows:[...$('played').querySelectorAll('figure')].map(c=>
      [c.querySelector('figcaption').textContent,c.getAnimations().map(a=>a.effect.getTiming().delay)])}
   },name);
   assert(result.valid);assert.deepEqual(result.rows,Array(2).fill([name==='哀牢'?'士兵':'裴秀',[0]]),name)
  }
  console.log('PASS 哀牢、青州、合肥、弘农批量弃置');
  const me=['闪','桃','闪','桃'];
  for(const [name,setup] of [
   ['闪电转移',{me,ai:true,judge:['闪电'],top:['R10杀']}],
   ['双判定',{me,ai:true,judge:['兵粮寸断','乐不思蜀'],top:['L闪','D杀']}],
   ['八卦阵',{me:['杀'],armor:true,top:['L闪']}]
  ]){
   const flipped=await p.evaluate(deal,{...setup,old:4});
   await p.evaluate(ai=>{
    if(ai)go('tick');else{selected=[g.hand[0][0].id];go('confirm',{walk:false})}
   },!!setup.ai);
   for(let i=0;i<flipped.length;i++){
    await p.waitForSelector('#judgment[open][data-phase="face"]');
    await p.click('#judgePause');
    await p.evaluate(()=>Promise.all(document.querySelector('#judgment .judge-deck').getAnimations({subtree:true}).map(a=>a.finished)));
    const sizes=await p.evaluate(()=>[...document.querySelectorAll('#judgment .judge-deck .card,#judgment .flow-play .card,#played .card')].map(c=>c.getBoundingClientRect().height));
    assert(sizes.length>=5&&Math.max(...sizes)-Math.min(...sizes)<1,'判定、出牌、弃牌大小必须一致 '+sizes);
    const during=await p.evaluate(snapshot);
    assert(!during.ids.includes(flipped[i]),'判定未结束不应提前入堆');
    await p.click('#judgeNext');
    if(!i){await p.waitForTimeout(250);await shot(name+'-翻牌')}
    await p.click('#judgeNext');
    if(i+1<flipped.length)await p.click('#judgePause')
   }
   await p.waitForSelector('#cycleTray',{state:'detached'});
   await p.evaluate(()=>Promise.all($('played').getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));
   await p.waitForFunction(()=>!document.querySelector('.flow-deal'));
   const s=await p.evaluate(snapshot);hasBin(s);
   assert(s.side);assert.deepEqual(s.judged,flipped);await shot(name+'-弃牌');
   const marked=await p.evaluate(()=>{
    const prior=pane;pane=2;renderFeed();
    const list=[...$('events').querySelectorAll('.bin-judge')].map(e=>e.textContent);
    pane=prior;renderFeed();return list
   });
   assert.equal(marked.length,flipped.length);
   assert(marked.every(t=>t.includes('判定')));
   if(name==='闪电转移'){
    assert.equal(await p.evaluate(()=>g.judge[1][0].t),'闪电');
    await p.reload();await p.click('#continueGame');
    const resumed=await p.evaluate(snapshot);hasBin(resumed);assert.deepEqual(resumed.judged,flipped)
   }
   console.log('PASS',name,'翻牌前保密、大小一致、判定结束按实体入堆')
  }
  for(const [width,height] of [[820,820],[900,650],[1024,600],[1366,768],[1920,1080]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{refreshScreen();render()});
   const s=await p.evaluate(snapshot);hasBin(s);
   assert(s.side&&s.sizes.length===4&&s.sizes.every(h=>h>60),width+' 桌面弃牌区 '+JSON.stringify(s.sizes))
  }
  console.log('PASS 5 种桌面宽度四张弃牌完整可见');
  // 回收和洗牌后不允许继续显示已离开弃牌堆的牌。
  await p.evaluate(()=>{g.pile.push(...g.bin.splice(0));render()});
  assert.deepEqual((await p.evaluate(snapshot)).ids,[]);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
