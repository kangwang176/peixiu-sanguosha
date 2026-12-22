// node tests/pace.cjs [offline.html]   Playwright 1.45+ with local Edge/Chrome.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu/peixiu-offline.html'));

// Rearrange only physical cards. Use the real end-of-turn choice and AI draw,
// then leave the next move to the game's scheduler and buttons.
function deal(){
 newGame({reference:true,demo:true,start:3,seed:2524});
 const stock=[...g.hand.flat(),...g.pile];
 function take(t){
  const i=stock.findIndex(c=>c.t===t);
  if(i<0)throw Error('missing '+t);
  return stock.splice(i,1)[0];
 }
 g.hand=[['闪','桃'].map(take),['青釭剑','杀','闪','闪'].map(take)];
 stock.push(take('闪'),take('闪'));g.pile=stock;
 D.act(g,'end',[]);D.act(g,'choose',[],{index:0});
 if(!validSave(g)||g.phase!=='ai'||g.aiPlays)throw Error('bad fixture');
 render();save();
}
function visibility(hidden){
 for(const [key,value] of Object.entries({hidden,visibilityState:hidden?'hidden':'visible'}))
  Object.defineProperty(document,key,{configurable:true,value});
 document.dispatchEvent(new Event('visibilitychange'));
}
async function run(){
 const b=await chromium.launch({channel:process.env.PEIXIU_BROWSER||'msedge',headless:true});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768},reducedMotion:'no-preference'});
  const issues=[];
  p.on('pageerror',e=>issues.push(e.message));
  p.setDefaultTimeout(6000);
  await p.goto(pathToFileURL(file).href+'#map=1&seed=2524&demo=1&layout=reference');
  await p.click('#startGame');
  assert.deepEqual(await p.locator('#speedselect option').evaluateAll(a=>a.map(o=>o.value)),['normal','fast','step']);
  await p.selectOption('#speedselect','step');
  await p.click('#sheet [data-c=start]');
  await p.waitForFunction(()=>g.phase==='play');
  await p.evaluate(deal);await p.reload();await p.click('#continueGame');
  const state=async(phase,plays,speed)=>{
   const got=await p.evaluate(()=>[g.phase,g.aiPlays,aiSpeed,JSON.parse(localStorage.getItem(scriptKey)).aiSpeed,validSave(g)]);
   assert.deepEqual(got,[phase,plays,speed,speed,true]);
  };
  const press=cmd=>p.click('#command [data-c="'+cmd+'"]');
  const cycle=()=>p.click('#speedbtn');
  await state('ai',0,'step');
  assert.match(await p.textContent('#speedbtn'),/逐张看/);
  // Virtual JS time for precise boundaries. WAAPI movement is checked in real time.
  const t=Date.UTC(2026,0,1);
  await p.clock.install({time:t});await p.clock.pauseAt(t+2000);
  const advance=n=>p.clock.fastForward(n);
  const aiCard=t=>p.locator('#cycleTray .flow-play[data-player="1"][data-card="'+t+'"] .card');
  await advance(5000);await state('ai',0,'step');
  await press('nextAI');await state('ai',1,'step');
  await advance(5000);await p.waitForTimeout(500);
  assert(await aiCard('青釭剑').isVisible(),'AI equipment missing');
  assert.equal(await p.evaluate(()=>g.equip[1].武器?.t),'青釭剑');
  await press('nextAI');await state('answer',2,'step');
  await advance(5000);await p.waitForTimeout(500);
  assert(await aiCard('杀').isVisible(),'AI attack expired before response');
  assert.equal(await p.evaluate(()=>g.pending.need),'闪');
  await press('confirm');await state('ai',2,'step');
  assert.deepEqual(await p.evaluate(()=>[g.hp[0],g.hand[0].map(c=>c.t)]),[4,['桃']]);
  await p.waitForTimeout(450);
  const attack=await aiCard('杀').boundingBox(),reply=await p.locator('.flow-play[data-player="0"][data-card="闪"] .card').boundingBox();
  assert(attack&&reply&&Math.abs(attack.y-reply.y)<3&&attack.x+attack.width<=reply.x+1,'杀 and 闪 should be side by side');
  console.log('PASS 逐张看续局、装备落桌、等待响应、杀与闪并排');

  await cycle();await p.evaluate(deal);
  await advance(2399);await state('ai',0,'normal');
  await advance(1);await state('ai',1,'normal');
  await cycle();await advance(1199);await state('ai',1,'fast');
  await advance(1);await state('answer',2,'fast');
  await cycle();await state('answer',2,'step');
  await press('confirm');await cycle();await p.evaluate(deal);
  await advance(1800);await p.evaluate(visibility,true);
  await advance(10000);await state('ai',0,'normal');
  await p.evaluate(visibility,false);await advance(2399);await state('ai',0,'normal');
  await advance(1);await state('ai',1,'normal');
  // An explicit next step replaces the old timer even when the next phase is still AI.
  await p.evaluate(deal);await advance(1800);
  await press('nextAI');await state('ai',1,'normal');
  await advance(600);await state('ai',1,'normal');
  await advance(1800);await state('answer',2,'normal');
  console.log('PASS 常规 2400 ms、疾速 1200 ms、切速保存、切后台暂停并恢复');

  await p.emulateMedia({reducedMotion:'reduce'});
  const checkStatic=async name=>{
   assert(await aiCard(name).isVisible(),name+' missing in static tray');
   const moving=await p.locator('#cycleTray').evaluate(el=>el.getAnimations({subtree:true}).some(a=>
    a.effect.getKeyframes().some(k=>['transform','translate','scale','rotate'].some(key=>key in k))));
   assert(!moving,'reduced motion should not animate card movement');
  };
  await p.evaluate(deal);await advance(2400);await checkStatic('青釭剑');
  await advance(420);await p.evaluate(()=>CardFlow.sync());
  await advance(239);await checkStatic('青釭剑');
  await advance(2);assert.equal(await p.locator('#cycleTray').count(),0,'重排不能延长结算牌停留');
  await state('ai',1,'normal');
  await advance(1739);await checkStatic('杀');
  await state('answer',2,'normal');
  await advance(10000);await p.waitForTimeout(400);
  await checkStatic('杀');
  await press('confirm');await state('ai',2,'normal');
  await cycle();await p.evaluate(deal);await advance(1200);
  await advance(389);await checkStatic('青釭剑');
  await advance(2);assert.equal(await p.locator('#cycleTray').count(),0,'疾速结算牌应更快收起');
  await state('ai',1,'fast');
  console.log('PASS 静态结算区常规 660ms、疾速 390ms，不因重排续时或影响下一步');
  assert.deepEqual(issues,[]);
  console.log('PASS 减少动态效果下士兵出牌等待响应');
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
