// 开始页的两个入口及手机方向切换。无外部请求，不使用真实的浏览器存储。
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const url=pathToFileURL(file).href;
const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
async function run(){
 const browser=await chromium.launch({channel,headless:true});
 const errors=[];
 const mobile={locale:'zh-CN',offline:true,isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:844}};
 async function pageForTest(){
  const page=await browser.newPage(mobile);
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push(r.url().slice(0,130))});
  return page;
 }
 const ensureHit=async locator=>{
  assert(await locator.evaluate(el=>{
   const b=el.getBoundingClientRect();
   return b.width>0&&b.height>0&&b.x>=-1&&b.y>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&
     el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
  }),'控件越界或被遮挡 '+locator);
 };
 async function choose(p,mode){
  const entry=p.locator('[data-c=fullscreen]:visible');
  await ensureHit(entry);await entry.tap();
  const option=p.locator('[data-c=screen-'+mode+']');
  await ensureHit(option);await option.tap();
  await p.waitForFunction(key=>!sheet.open&&(key==='exit'?!screenChoice&&!nativeScreen():screenChoice===key&&document.documentElement.classList.contains('screen-active')),mode);
  await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
 }
 try{
  const p=await pageForTest();
  const raw=()=>p.evaluate(()=>localStorage.getItem(scriptKey));
  const current=()=>p.evaluate(()=>JSON.stringify([g,selected,roundHistory,plan,walkAsk]));
  const tap=s=>p.locator(s).first().tap();
  const act=c=>tap('[data-c="'+c+'"]:visible');
  const setup=async()=>{
   await tap('#startGame');await p.locator('.cover-setup').waitFor();
   assert(await p.locator('.world').isHidden());
   assert.equal(await p.locator('.cover-setup [data-c=replay]').count(),0);
  };
  await p.goto(url+'#map=1&demo=1&layout=reference&seed=2524');
  assert(await p.locator('#continueGame').isHidden());
  await setup();
  assert.equal(await p.locator('#mselect').inputValue(),'0');
  assert.equal(await p.locator('#dselect').inputValue(),'1');
  await p.keyboard.press('Escape');
  assert(await p.locator('#welcome').isVisible());assert.equal(await raw(),null);
  await choose(p,'landscape');
  const native=await p.evaluate(()=>!!nativeScreen());
  await ensureHit(p.locator('#startGame'));
  await setup();await ensureHit(p.locator('.cover-setup [data-c=start]'));await act('start');
  await p.waitForFunction(()=>!onCover&&g.initial===2524);
  const id=await p.evaluate(()=>g.hand[0].find(c=>c.s==='U'&&c.t==='诸葛连弩').id);
  const hand=p.locator('#cards [data-i="'+id+'"]');
  await hand.tap();assert.deepEqual(await p.evaluate(()=>selected),[id]);
  const chosen=await current();
  await choose(p,'portrait');assert.equal(await current(),chosen);
  await p.setViewportSize({width:844,height:390});
  // 旋转设备前后均为竖屏布局，等物理视口的新方向生效后再检查按钮。
  await p.waitForSelector('html.mob-port.turn-left #fsbtn');await ensureHit(p.locator('#command [data-c=confirm]'));
  await choose(p,'exit');await p.waitForSelector('html.mob-land');
  assert.equal(await current(),chosen);
  await p.setViewportSize({width:320,height:568});await p.reload();
  await ensureHit(p.locator('#continueGame'));await ensureHit(p.locator('#startGame'));
  const saved=await raw();await setup();
  assert.equal(await p.locator('#mselect').inputValue(),'-1','点击新局不能沿用旧开局编号');
  assert.match(await p.locator('.replace-note').innerText(),/替换.*并州/);
  await p.locator('#mselect').selectOption('5');await p.locator('.game-setup [data-c=close]').tap();
  assert.equal(await raw(),saved);assert(await p.locator('#welcome').isVisible());
  await tap('#continueGame');assert.equal(await current(),chosen);
  await act('confirm');await p.waitForFunction(()=>g.phase==='jinlan');
  const pending=await current(),old=await raw();
  await p.reload();await tap('#continueGame');assert.equal(await current(),pending);
  await p.reload();await setup();await p.locator('#mselect').selectOption('5');await act('start');
  assert.equal(await p.evaluate(()=>g.start),5);
  assert.equal(await p.evaluate(()=>localStorage.getItem(previousKey)),old);
  console.log('PASS',channel,browser.version(),'首页新开、取消、显示有效存档、选牌与尽览续局、明确替换和上一份备份，系统全屏',native);
  await p.reload();await p.evaluate(()=>{localStorage.clear()});
  await tap('#continueGame');assert(await p.locator('#continueGame').isHidden());assert.equal(await raw(),null);
  await p.evaluate(()=>localStorage.setItem(scriptKey,'{truncated'));
  await p.reload();assert(await p.locator('#continueGame').isHidden());
  await setup();await p.keyboard.press('Escape');assert.equal(await raw(),'{truncated');
  await p.evaluate(v=>localStorage.setItem(previousKey,v),old);await p.reload();await tap('#continueGame');
  assert.equal(await current(),pending);assert.equal(await p.evaluate(()=>localStorage.getItem(rejectedKey)),'{truncated');
  await p.close();
  console.log('PASS 存档在首页期间被清除、损坏且无备份、损坏时从备份恢复');
  const q=await pageForTest();
  await q.addInitScript(()=>{
   Object.defineProperty(document.documentElement||Element.prototype,'requestFullscreen',{configurable:true,value:()=>Promise.reject(new Error('unsupported'))});
  });
  await q.goto(url+'#map=1&demo=1&layout=reference&seed=2524');
  await choose(q,'landscape');assert.equal(await q.evaluate(()=>!!nativeScreen()),false);
  await q.waitForSelector('html.turn-right');
  await q.locator('#startGame').tap();
  await q.locator('[data-c=start]').tap();await ensureHit(q.locator('#fsbtn'));
  const cdp=await q.context().newCDPSession(q);
  const sendTouch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:1}]});
  async function dragUp(right,cancel){
   const r=await q.locator('#cards .card[aria-label^="♦A 诸葛连弩"]').boundingBox();
   const x=r.x+r.width/2,y=right?r.y+16:r.y+r.height-16;
   await sendTouch('touchStart',x,y);
   await sendTouch('touchMove',right?r.x+r.width+75:r.x-75,y);
   await q.locator('.drop-ready').waitFor();
   await sendTouch(cancel?'touchCancel':'touchEnd');
   await q.locator('.drop-ready').waitFor({state:'detached'});
   if(cancel)assert.deepEqual(await q.evaluate(()=>[g.phase,g.played,selected.length]),['play',0,0]);
   else await q.waitForFunction(()=>g.phase==='jinlan');
  }
  await dragUp(true,true);
  await choose(q,'portrait');await q.waitForSelector('html.mob-port');
  await q.setViewportSize({width:844,height:390});await q.waitForSelector('html.turn-left');
  await ensureHit(q.locator('#command [data-c=end]'));
  await dragUp(false,false);
  console.log('PASS 页面向右旋转后上拖取消，向左旋转后上拖出牌进入尽览');
  await q.waitForFunction(()=>!suppressClick);
  await q.locator('[data-c=pass]').first().tap();
  await q.waitForFunction(()=>g.phase==='play');
  await q.evaluate(()=>{while(g.hand[0].length<15)g.hand[0].push(g.pile.pop());render()});
  const before=await q.evaluate(()=>JSON.stringify(g));
  const tray=await q.locator('#tray').boundingBox();
  const cx=tray.x+tray.width/2;
  await sendTouch('touchStart',cx,50);
  for(const y of [80,120,180,240,310,354])await sendTouch('touchMove',cx,y);
  await sendTouch('touchEnd');
  await q.waitForFunction(()=>document.getElementById('tray').scrollLeft>100);
  assert.equal(await q.evaluate(()=>JSON.stringify(g)),before);
  assert.equal(await q.evaluate(()=>selected.length),0);
  console.log('PASS 网页旋转时 15 张手牌滑动后保持局面');
  await choose(q,'exit');
  assert.equal(await q.evaluate(()=>JSON.stringify(g)),before);
  assert(await q.locator('html.turn-left,html.turn-right').count()===0);
  console.log('PASS 全屏请求被拒时切换网页横竖屏，退出后恢复物理方向');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
