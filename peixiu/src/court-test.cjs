// 用单独的离线浏览器上下文验证雅阁偏好、足迹、实走及动画清理。
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
const out=process.argv[3];
async function run(){
 const b=await chromium.launch({channel,headless:true});
 try{
  const p=await b.newPage({offline:true,reducedMotion:'no-preference',viewport:{width:1366,height:768}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(13000);
  const click=s=>p.locator(s).first().click(),close=()=>click('#sheet [data-c=close]');
  const url=pathToFileURL(file).href+'#map=1&seed=2524&demo=1&layout=reference';
  const studio=()=>click('#welcome [data-c=court]');
  await p.goto(url);await studio();
  await click('#sheet [data-hero-skin=xingyu]');
  assert.equal(await p.locator('#sheet [data-hero-skin=xingyu]').getAttribute('aria-pressed'),'true');
  await click('[data-scene-choice=ember]');await click('[data-preference=motion]');
  assert.equal(await p.evaluate(()=>localStorage.getItem(scriptKey)),null);
  await p.reload();
  assert(await p.evaluate(()=>document.documentElement.dataset.scene==='ember'&&document.documentElement.classList.contains('quiet-fx')));
  assert.equal(await p.locator('html').getAttribute('data-hero-skin'),'xingyu');
  await studio();await click('#sheet [data-hero-skin=default]');
  assert.equal(await p.locator('html').getAttribute('data-hero-skin'),'default');
  await click('[data-scene-choice=jade]');await click('[data-preference=motion]');
  await click('[data-preference=audio]');assert(await p.evaluate(()=>sound));
  await click('[data-preference=audio]');assert(!await p.evaluate(()=>sound));
  await click('.studio-stamps');await click('[data-province="4"]');await click('.seal-start');
  assert.equal(await p.locator('#mselect').inputValue(),'4');assert(await p.locator('#welcome').isVisible());
  await close();
  console.log('PASS '+channel+' 偏好持久化、开关、指定州预填，取消对局不产生存档');
  await click('#startGame');
  for(const n of ['0','-2','1.2','100','']){
   await p.fill('#soldierHp',n);assert(await p.locator('#sheet [data-c=start]').isDisabled());
  }
  await p.fill('#soldierHp','4');await click('#sheet [data-c=start]');
  await p.waitForTimeout(600);
  await click('#cards .card[aria-label^="♦A 诸葛连弩"]');await click('#command [data-c=confirm]');
  await p.waitForFunction(()=>g.phase==='jinlan');
  assert.equal(await p.evaluate(()=>SealBook.summary().count),0);
  const marks=await p.evaluate(()=>{
   document.querySelector('#command [data-c=confirm]').click();
   return [g.cities,SealBook.summary().count,...['trace','seal','inscription'].map(cls=>!!document.querySelector('.jfx-'+cls))]
  });
  assert.deepEqual(marks,[1,1,true,true,true]);
  if(out){await p.waitForTimeout(320);await p.screenshot({path:path.join(out,'雁门落印.png')})}
  await p.waitForTimeout(1580);assert.equal(await p.locator('.jfx').count(),0);
  await p.reload();await studio();await click('.studio-stamps');
  assert.equal(await p.locator('#seal-detail li.noted').count(),1);
  assert.match(await p.locator('#seal-detail li.noted').innerText(),/雁门/);
  if(out)await p.locator('#sheet').screenshot({path:path.join(out,'足迹实录.png')});
  await close();await click('#continueGame');assert.equal(await p.evaluate(()=>g.cities),1);
  console.log('PASS 实战并州尽览、金线、朱印、技能题签、特效清理、刷新后续局与城市留存');
  await p.evaluate(()=>{if(sheet.open)closeModal()});
  const original=await p.evaluate(()=>localStorage.getItem(scriptKey));
  await click('.court-seal');await click('.studio-stamps');
  assert.equal(await p.locator('.seal-start').count(),0);
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1366,768]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(135);
   assert(await p.evaluate(()=>sheet.scrollWidth<=sheet.clientWidth+1&&sheet.getBoundingClientRect().right<=innerWidth+1));
  }
  await close();assert.equal(await p.evaluate(()=>localStorage.getItem(scriptKey)),original);
  const summary=await p.evaluate(()=>{
   for(let m=0;m<16;m++){
    const before={m,n:0,mask:0,finished:0},after={m:(m+1)%16,reference:true,cities:4,mask:0,finished:1};
    if(SealBook.record(before,{...after,reference:false}))throw Error('旧图被计入');
    SealBook.record(before,after);
    if(SealBook.record(before,after))throw Error('重复计入足迹')
   }
   return SealBook.summary()
  });
  assert.equal(summary.count,64);assert.equal(summary.complete,16);
  assert.deepEqual(errors,[]);console.log('PASS 足迹在局内只读、手机边界、跨州集齐与重复排除（独立测试数据）')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
