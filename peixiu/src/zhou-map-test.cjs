// 直接从离线成品检查十六州定位、足迹与开局或续局之间的边界。
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const html=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const out=process.argv[3];
(async()=>{
 const browser=await chromium.launch({channel:process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome',headless:true});
 try{
  const p=await browser.newPage({offline:true,reducedMotion:'reduce',hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push(r.url().slice(0,120))});
  p.setDefaultTimeout(5500);
  const el=s=>p.locator(s).first(),tap=s=>el(s).tap(),exit=()=>tap('#sheet [data-c=close]');
  const save=()=>p.evaluate(()=>localStorage.getItem(scriptKey));
  const match=()=>p.evaluate(()=>JSON.stringify([g,selected,plan,roundHistory,walkAsk,convert]));
  const shot=async file=>{if(out){await p.waitForTimeout(420);await p.screenshot({path:path.join(out,file+'.png')})}};
  async function fit(w,h){
   await p.setViewportSize({width:w,height:h});
   await p.waitForFunction(([x,y])=>logicalWidth()===x&&document.documentElement.style.getPropertyValue('--vh')===y+'px',[w,h]);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  }
  const check=async()=>{
   const problems=await p.evaluate(()=>{
    const bad=[];
    for(const b of sheet.querySelectorAll('.zhou-name,.zhou-tools button,.zhou-apply,[data-c=close]')){
     const r=b.getBoundingClientRect();
     if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(b.innerText);
    }
    if(sheet.scrollWidth>sheet.clientWidth+1||sheet.scrollHeight>sheet.clientHeight+1)bad.push('overflow '+sheet.scrollWidth+'×'+sheet.scrollHeight+' / '+sheet.clientWidth+'×'+sheet.clientHeight);
    if(!getComputedStyle(document.querySelector('.zhou-scroll')).backgroundImage.includes('data:image/webp'))bad.push('无底图');
    return bad
   });
   assert.deepEqual(problems,[],JSON.stringify(p.viewportSize())+' '+problems.join(','))
  };
  await p.goto(pathToFileURL(html).href+'#map=1&layout=reference&demo=1&seed=2524');
  await tap('.zhou-gate');
  assert.equal(await p.locator('.zhou-name').count(),16);
  for(const [w,h] of [[320,568],[390,844],[568,320],[844,390],[1366,768],[1920,1080]]){
   await fit(w,h);await check();
   if(w===1366||w===390||w===844)await shot('zhou-'+w);
  }
  const facts=await p.evaluate(()=>Terrain.reference.map(m=>[m.name,m.cities.map(c=>c.name),Terrain.solve(m).length]));
  await fit(390,844);
  for(const [i,[name,cities,steps]] of facts.entries()){
   await tap('[data-zhou="'+i+'"]');
   assert.equal(await el('.zhou-heading strong').innerText(),name);
   assert.deepEqual(await p.locator('#zhouInfo li b').allTextContents(),cities);
   assert((await el('.zhou-distance').innerText()).includes('最短 '+steps+' 步'))
  }
  await tap('.zhou-zoom');assert(await el('.zhou-window').evaluate(e=>e.scrollWidth>e.clientWidth));
  await tap('.zhou-list');assert(await el('.zhou-window.listing').isVisible());
  await tap('[data-zhou="0"]');await tap('.zhou-list');
  await tap('.zhou-apply');
  assert.equal(await el('#mselect').inputValue(),'0');
  assert.equal(await save(),null);
  console.log('PASS 离线底图、六种视口、16 州及 64 城、最短步数、缩放与列表');
  await p.fill('#soldierHp','12');await p.selectOption('#lselect','classic');await tap('[data-c=map-picker]');
  await tap('[data-zhou="10"]');await p.keyboard.press('Escape');
  assert.equal(await el('#mselect').inputValue(),'0');assert.equal(await el('#soldierHp').inputValue(),'12');
  await tap('[data-c=map-picker]');await tap('[data-zhou="10"]');
  assert.equal(await p.locator('#zhouInfo li').count(),6);
  await tap('.zhou-apply');
  assert.equal(await el('#mselect').inputValue(),'10');
  assert.equal(await el('#lselect').inputValue(),'classic');assert.equal(await el('#dselect').inputValue(),'1');
  assert.equal(await el('#soldierHp').inputValue(),'12');await exit();assert.equal(await save(),null);
  for(const mode of ['reference','compact','classic']){
   await tap('#startGame');await p.selectOption('#lselect',mode);await tap('[data-c=map-picker]');
   for(const [w,h] of [[568,295],[320,568],[844,390]]){
    await fit(w,h);
    const bad=await p.evaluate(()=>Array.from(sheet.querySelectorAll('[data-zhou]')).filter(b=>{
     b.click();
     const r=b.getBoundingClientRect();
     return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||sheet.scrollHeight>sheet.clientHeight+1||sheet.scrollWidth>sheet.clientWidth+1
    }).map(b=>b.textContent));
    assert.deepEqual(bad,[],mode+' '+w+'×'+h+' '+bad)
   }
   await exit();await exit();
  }
  console.log('PASS 参考图、旧版简图和原练习图在三种手机尺寸下逐州检查');
  await fit(390,844);await tap('#startGame');await tap('[data-c=start]');await p.waitForFunction(()=>!onCover&&g.initial===2524);
  await tap('#cards .card[aria-label^="♦A 诸葛连弩"]');const before=await match(),raw=await save();
  await tap('.maphead .chop');await check();
  assert.equal(await el('.zhou-name.here').innerText(),'并州');
  await tap('[data-zhou="4"]');await tap('.zhou-actions [data-c=study-map]');
  assert((await el('#popupTitle').innerText()).includes('冀州'));await exit();
  assert.equal(await match(),before);assert.equal(await save(),raw);
  await tap('.maphead .chop');await tap('[data-c=map-list]');assert.equal(await p.locator('.choosegrid .pick').count(),16);
  await tap('#sheet [data-c=maps]');await tap('.zhou-apply');await exit();
  assert.equal(await match(),before);assert.equal(await save(),raw);
  console.log('PASS 选州只回填，返回保留设置，局内推演、步数表与取消新局未动选牌和存档');
  await tap('#command [data-c=confirm]');await p.waitForFunction(()=>g.phase==='jinlan');
  await tap('#command [data-c=confirm]');await p.waitForFunction(()=>g.cities===1);
  await fit(1366,768);await tap('.maphead .chop');await shot('zhou-live');
  assert.match(await el('#zhouInfo li.marked').innerText(),/雁门/);const live=await save();
  await p.reload();await tap('.zhou-gate');await tap('[data-zhou="0"]');
  assert.match(await el('#zhouInfo li.marked').innerText(),/雁门/);
  await tap('.zhou-apply');await exit();assert.equal(await save(),live);
  await tap('#continueGame');assert.equal(await p.evaluate(()=>g.cities),1);
  await fit(390,844);
  await p.evaluate(()=>{screenChoice='landscape';refreshScreen()});await tap('.maphead .chop');await check();await exit();
  await p.setViewportSize({width:844,height:390});await p.evaluate(()=>{screenChoice='portrait';refreshScreen()});
  await tap('.maphead .chop');await check();await exit();
  assert.deepEqual(errors,[]);console.log('PASS 本局城市与累计足迹、刷新续局、横屏和竖屏旋转下选州，无网络请求或页面错误')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
