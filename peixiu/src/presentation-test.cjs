// 离线 UI 回归。通过真实操作切换阶段，批量调整视口。仅从页面读取状态。
'use strict';
const {enterGame}=require('./browser-test.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'))).href;
const sizes=[[1366,768],[1920,1080],[1024,768],[1280,720],[1536,864],[1600,620],[900,600],[800,600],[820,1180],[768,1024],[390,844],[375,667],[360,740],[320,568],[844,390],[667,375],[568,320],[640,360],[740,360],[914,412]];
const errors=[];

function inspect(kind){
 const rect=selector=>document.querySelector(selector)?.getBoundingClientRect();
 const issues=[];
 function apart(x,y){
  const a=rect(x),b=rect(y);
  if(a&&b&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1&&
     Math.min(a.right,b.right)-Math.max(a.left,b.left)>1)issues.push(x+' 与 '+y+' 重叠');
 }
 function reachable(selectors){
  for(const el of document.querySelectorAll(selectors)){
   const r=el.getBoundingClientRect();
   if(!r.width||!r.height||el.disabled)continue;
   const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
   if(!el.contains(hit)||r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)
    issues.push((el.dataset.c||el.dataset.extra||el.id)+' 无法点击');
  }
 }
 if(kind==='牌表'){
  reachable('.cat-relics button,.cat-suits button,.sheethead button');
  if(rect('.cat-page').height<90)issues.push('牌表可视区太小');
  if(document.querySelector('#sheet').scrollWidth>document.querySelector('#sheet').clientWidth+1)issues.push('牌表横向溢出');
  return issues;
 }
 if(kind==='开局'){
  const sheet=document.querySelector('#sheet');
  if(sheet.scrollWidth>sheet.clientWidth+1)issues.push('开局横向溢出');
  sheet.scrollTop=0;
  reachable('.game-setup select,.game-setup button:not(.buttons button),#soldierHp,.sheethead button');
  // 新增士兵策略和出牌节奏后，矮屏的底部按钮需滚动到达。仅允许用户可操作的纵向滚动。
  if(sheet.scrollHeight>sheet.clientHeight+1){
   if(!['auto','scroll'].includes(getComputedStyle(sheet).overflowY))issues.push('开局无法纵向滚动');
   else sheet.scrollTop=sheet.scrollHeight;
  }
  const footer=['close','replay','start'].map(c=>'.buttons [data-c="'+c+'"]');
  for(const selector of ['#speedselect','#soldierHp',...footer]){
   const el=sheet.querySelector('.game-setup '+selector);
   if(!el||!el.getClientRects().length||el.disabled)issues.push(selector+' 缺失或不可用');
  }
  reachable('.game-setup .buttons button');
  sheet.scrollTop=0;
  return issues;
 }
 reachable('.tabletools button,#command button,.mapfooter button,#supply button,#skills button,.maphead button,nav button,#atlas .tile.town,.hintpanel');
 apart('#stage','nav');apart('.brand','#stage');apart('#command .message','#atlas');
 apart('#supply','.mapfooter .check');apart('#atlas .study-button','.grid');
 const tray=rect('#tray'),card=rect('#cards .card:not(.sel)'),sel=rect('#cards .card.sel');
 if(card&&card.bottom>tray.bottom+1||sel&&sel.top<tray.top-1)issues.push('手牌裁切');
 if(kind==='选牌'){
  if(!rect('#cardtip.show'))issues.push('未显示选牌提示');
  for(const s of ['#command .buttons','#command .message','#atlas','#handstat','#cards .card.sel .corner'])apart('#cardtip.show',s);
 }else{
  for(const s of ['#supply','#theirs','#atlas','#command .buttons','#mine .portrait'])apart('#played figure:last-child',s);
  apart('.hintpanel','.grid');apart('.hintpanel','.mapfooter');
 }
 const label=document.querySelector('#command .message>span');
 if(label.scrollWidth-label.clientWidth>2)issues.push('并州示范提示遭裁切');
 return issues;
}
async function run(){
 const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
 const browser=await chromium.launch({channel,headless:true});
 try{
  const ctx=await browser.newContext({offline:true,locale:'zh-CN',reducedMotion:'reduce',viewport:{width:1366,height:768}});
  const page=await ctx.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
  page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push(r.url().slice(0,150))});
  const button=name=>page.locator('button[data-c="'+name+'"]:visible').first();
  const click=name=>button(name).click();
  const esc=()=>page.keyboard.press('Escape');
  async function deal(map){
   await page.goto('about:blank');
   await page.goto(url+'#map='+map+'&seed=2524&demo=1&layout=reference');
   await enterGame(page);
   await page.waitForFunction(()=>g.phase==='play'&&!CardArt.busy());
   await click('new');await click('replay');
  }
  const frame=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
  const failures=[];
  async function audit(kind){
   await page.mouse.move(1,1);
   for(const [width,height] of sizes){
    await page.setViewportSize({width,height});await frame();
    for(const reason of await page.evaluate(inspect,kind))failures.push(width+'×'+height+' '+kind+' '+reason);
   }
  }
  await deal(1);
  await page.locator('.tabs [data-i="1"]').click();
  assert(await page.locator('#events').evaluate(el=>el.clientHeight>80&&el.scrollHeight>el.clientHeight),'技能说明独立滚动');
  await page.locator('.tabs [data-i="0"]').click();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await click('new');await audit('开局');await click('replay');
  await page.keyboard.press('3'); // ♦ 诸葛连弩，向北
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.c),'confirm','键盘选牌后回车应执行确认');
  await audit('选牌');
  const before=await page.evaluate(()=>JSON.stringify([g,selected,plan]));
  await click('prompt-info');
  assert.equal(await page.locator('.prompt-cards .card').count(),1);
  assert.match(await page.locator('.prompt-detail').innerText(),/雁门/);
  await esc();
  assert.equal(await page.evaluate(()=>JSON.stringify([g,selected,plan])),before);
  await page.keyboard.press('Escape');
  await click('rules');await esc();await page.keyboard.press('3');await page.keyboard.press('Enter');
  await page.waitForFunction(()=>g.phase==='jinlan');
  assert.equal(await page.evaluate(()=>g.initial),2524);
  assert(await page.locator('#walk').isDisabled());
  await click('fold');assert(await page.locator('#foldwalk').isDisabled());await click('fold');
  await audit('尽览');
  await click('prompt-info');
  assert.match(await page.locator('.prompt-detail').innerText(),/向南位移 2 格[\s\S]*第 14 格/);
  await esc();
  await click('hint');await audit('路线');
  await click('hint');await click('bin');await page.locator('[data-lookup]').first().click();
  for(const choice of await page.locator('[data-extra]').all()){
   await choice.click();
   assert.equal(await page.locator('.catalog :is([data-extra],[data-lookup])[aria-pressed=true]').count(),1);
   assert((await page.locator('.cat-info').innerText()).includes(await choice.getAttribute('data-extra')));
  }
  await audit('牌表');
  await esc();await click('pass');assert.equal(await page.evaluate(()=>g.pos),23);
  await deal(6);await click('hint');await page.keyboard.press('3');
  assert.match(await page.locator('.message').innerText(),/无解|无法走完/,'青州向北不能走完，需提醒');
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
  console.log('PASS '+channel+' '+browser.version()+' 断网，'+sizes.length+' 个尺寸 × 5 个场景，选牌气泡、键盘焦点、尽览断点、路线预警与宝物查牌');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
