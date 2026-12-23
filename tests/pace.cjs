// node tests/pace.cjs [offline.html]   Playwright 1.45+ with local Edge/Chrome.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu/peixiu-offline.html'));

// Rearrange only physical cards. Use the real end-of-turn choice and AI draw,
// then leave all soldier moves to the game's scheduler.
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
 go('end');go('choose',{index:0});
 if(!validSave(g)||g.phase!=='ai'||g.aiPlays)throw Error('bad fixture');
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
  assert.deepEqual(await p.locator('#speedselect option').evaluateAll(a=>a.map(o=>o.value)),['normal','fast']);
  await p.click('#sheet [data-c=start]');
  await p.waitForFunction(()=>g.phase==='play');
  await p.evaluate(deal);
  const legacy=await p.evaluate(()=>{
   const slot=JSON.parse(localStorage.getItem(scriptKey));
   slot.aiSpeed='step';localStorage.setItem(scriptKey,JSON.stringify(slot));
   return JSON.stringify(g)
  });
  await p.reload();
  // Install before continuing, so the first timer is also driven by the virtual clock.
  const t=Date.UTC(2026,0,1);
  await p.clock.install({time:t});await p.clock.pauseAt(t+2000);
  const advance=n=>p.clock.fastForward(n);
  await p.click('#continueGame');
  assert.equal(await p.evaluate(()=>JSON.stringify(g)),legacy,'切换旧档速度不能改变牌局');
  const state=async(phase,plays,speed)=>{
   const got=await p.evaluate(()=>[g.phase,g.aiPlays,aiSpeed,JSON.parse(localStorage.getItem(scriptKey)).aiSpeed,validSave(g)]);
   assert.deepEqual(got,[phase,plays,speed,speed,true]);
  };
  const press=cmd=>p.click('#command [data-c="'+cmd+'"]');
  const cycle=()=>p.click('#speedbtn');
  await state('ai',0,'normal');
  assert.match(await p.textContent('#speedbtn'),/常规/);
  assert.equal(await p.locator('[data-c=nextAI]').count(),0);
  assert.equal(await p.textContent('#theirs .foestatus'),'正在思考');
  assert.equal(await p.locator('#theirs .foe-prog,#theirs [role=progressbar]').count(),0);
  assert.equal(await p.locator('#cards button:not(:disabled)').count(),0);
  const aiCard=t=>p.locator('#cycleTray .flow-play[data-player="1"][data-card="'+t+'"] .card');
  await advance(900);
  await p.evaluate(()=>{click('nextAI');click('confirm');click('pass')});
  await p.keyboard.press('Escape');await p.keyboard.press('Enter');
  await advance(899);await state('ai',0,'normal');
  await advance(1);await state('ai',1,'normal');
  await p.waitForTimeout(500);
  assert(await aiCard('青釭剑').isVisible(),'AI equipment missing');
  assert.equal(await p.evaluate(()=>g.equip[1].武器?.t),'青釭剑');
  await advance(1800);await state('answer',2,'normal');
  await advance(5000);await p.waitForTimeout(500);
  assert(await aiCard('杀').isVisible(),'AI attack expired before response');
  assert.equal(await p.evaluate(()=>g.pending.need),'闪');
  await p.reload();await p.click('#continueGame');
  await advance(5000);await state('answer',2,'normal');
  assert(await aiCard('杀').isVisible(),'读档后仍应保留士兵的杀');
  await press('confirm');await state('ai',2,'normal');
  assert.deepEqual(await p.evaluate(()=>[g.hp[0],g.hand[0].map(c=>c.t)]),[4,['桃']]);
  await p.waitForTimeout(450);
  const attack=await aiCard('杀').boundingBox(),reply=await p.locator('.flow-play[data-player="0"][data-card="闪"] .card').boundingBox();
  assert(attack&&reply&&Math.abs(attack.y-reply.y)<3&&attack.x+attack.width<=reply.x+1,'杀 and 闪 should be side by side');
  await advance(1800);await state('play',2,'normal');
  assert(await p.isEnabled('#undobtn')&&await p.isEnabled('[data-c=quicknew]'));
  console.log('PASS 旧档自动恢复常规速、装备落桌、待响应读档、杀闪并排、自动交回操作权');

  await p.evaluate(deal);
  const blocked=async()=>{
   assert(await p.isDisabled('#undobtn')&&await p.isDisabled('[data-c=quicknew]'));
   const snapshot=()=>p.evaluate(()=>JSON.stringify([g,selected,sortMode,undoStack.length,walkAsk]));
   const before=await snapshot();
   for(const key of ['s','z','e'])await p.keyboard.press(key);
   await p.evaluate(()=>{for(const cmd of ['undo','sort','aimode','quicknew','walkmode','nextAI'])click(cmd)});
   assert.equal(await snapshot(),before,'士兵回合的按钮或快捷键改变了牌局');
  };
  assert(await p.evaluate(()=>undoStack.length>0));
  await blocked();
  await advance(1200);await press('journal');await advance(10000);await state('ai',0,'normal');
  await p.click('#sheet [data-c=close]');
  await advance(900);await p.evaluate(visibility,true);
  await advance(10000);await state('ai',0,'normal');
  await p.evaluate(visibility,false);await advance(1799);await state('ai',0,'normal');
  await advance(1);await state('ai',1,'normal');
  await advance(900);await cycle();await advance(1049);await state('ai',1,'fast');
  await advance(1);await state('answer',2,'fast');
  await blocked();
  await cycle();await advance(3000);await state('answer',2,'normal');
  await press('pass');await state('ai',2,'normal');
  assert.equal(await p.evaluate(()=>g.hp[0]),3);
  console.log('PASS 常规 1800 ms、疾速 1050 ms 自动出牌，查阅和后台暂停，响应期间防误触');

  await p.emulateMedia({reducedMotion:'reduce'});
  const checkStatic=async name=>{
   assert(await aiCard(name).isVisible(),name+' missing in static tray');
   const moving=await p.locator('#cycleTray').evaluate(el=>el.getAnimations({subtree:true}).some(a=>
    a.effect.getKeyframes().some(k=>['transform','translate','scale','rotate'].some(key=>key in k))));
   assert(!moving,'reduced motion should not animate card movement');
  };
  await p.evaluate(deal);await advance(1800);await checkStatic('青釭剑');
  await advance(420);await p.evaluate(()=>CardFlow.sync());
  await advance(300);await checkStatic('青釭剑');
  await advance(120);assert.equal(await p.locator('#cycleTray').count(),0,'重排不能延长结算牌停留');
  await state('ai',1,'normal');
  await advance(960);await checkStatic('杀');
  await state('answer',2,'normal');
  await advance(10000);await p.waitForTimeout(400);
  await checkStatic('杀');
  await press('confirm');await state('ai',2,'normal');
  await cycle();await p.evaluate(deal);await advance(1050);
  await advance(420);await checkStatic('青釭剑');
  await advance(120);assert.equal(await p.locator('#cycleTray').count(),0,'疾速结算牌应更快收起');
  await state('ai',1,'fast');
  console.log('PASS 静态结算区常规约 780ms、疾速约 480ms，不因重排续时或影响士兵出牌');
  assert.deepEqual(issues,[]);
  console.log('PASS 减少动态效果下士兵出牌等待响应');
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
