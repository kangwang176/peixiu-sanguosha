'use strict';
// Run offline with Node 22+, Playwright and local Chrome (or PEIXIU_BROWSER=msedge).
// node tests/accept.cjs [file.html] [--control | --release] [--desktop | --mobile] [--parallel]
// --control checks the deterministic route against a supplied unmodified two-skin file.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const args=process.argv.slice(2),control=args.includes('--control'),release=args.includes('--release');
assert(!(control&&release),'旧版对照与正式版验收不可同时指定');
const target=path.resolve(args.find(k=>!k.startsWith('--'))||path.resolve(__dirname,'../peixiu/',release?'peixiu-offline.html':'peixiu-dingchuan-beta.html'));
const local=release?'':'dc-beta-',otherChannel=release?'dc-beta-':'';
const url=pathToFileURL(target).href;
// 旧版对照沿用原种子。新版 18 号教学局首轮摸到 ♠10 杀，再用无中补牌以保留弃牌场景。
const seed=control?2524:18;
const tmp=path.resolve(__dirname,'.tmp'),out=path.resolve(__dirname,control?'control':args.includes('--parallel')?'parallel':'results',release?'release':'.');
for(const f of [tmp,out])fs.mkdirSync(f,{recursive:true});
for(const k of ['TMP','TEMP','TMPDIR'])process.env[k]=tmp;
const {chromium}=require('playwright');
const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
const report={target,channel,sha256:createHash('sha256').update(fs.readFileSync(target)).digest('hex'),control,cases:[]};
const {skins,limited}=require('./limited.cjs');
const variants=control?['xingyu']:limited;
const studio='#welcome [data-c=court]',confirm='#command [data-c=confirm]';
const card=id=>'#cards .card[data-i="'+id+'"]';
const hero=id=>'#sheet [data-hero-skin="'+id+'"]';
const tab=id=>'#sheet [data-gal-tab="'+id+'"]';
const expectedSkins=control?['default','xingyu']:Object.keys(skins);
const protect=Object.fromEntries(Object.entries({
 'peixiu-table-fk160-v4':'original-current',
 'peixiu-table-fk160-v4-previous':'original-backup',
 'peixiu-table-fk160-v4-unreadable':'original-rejected',
 'peixiu-studio-v1':'{"heroSkin":"xingyu","scene":"ember","quiet":true}',
 'peixiu-atlas-seals-v1':'ffffffffffffffff',
 'river-atlas-portraits-v2:original:me':'original-image',
 'river-atlas-portraits-v2:original:bot':'original-image'
}).map(([k,v])=>[otherChannel+k,v]));
async function exercise(browser,device,width,height,skin){
 const phone=device!=='desktop';
 // Each case has an empty incognito origin in a fresh temporary browser profile.
 const ctx=await browser.newContext({offline:true,locale:'zh-CN',serviceWorkers:'block',isMobile:phone,hasTouch:phone,
   viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference',acceptDownloads:false});
 const page=await ctx.newPage(),errors=[],net=[],ok=[],result={device,skin,width,height,ok,errors,net};
 report.cases.push(result);
 page.setDefaultTimeout(8500);page.setDefaultNavigationTimeout(30000);
 page.on('pageerror',e=>errors.push(e.message.slice(0,300)));
 page.on('request',r=>{if(!/^(data|blob):/.test(r.url())&&r.url().split('#')[0]!==url)net.push(r.url().slice(0,160))});
 const mark=s=>{ok.push(s);console.log(device,skin,'PASS',s)};
 const click=async sel=>{const el=page.locator(sel).first();await (phone?el.tap():el.click())};
 const close=()=>click('#sheet [data-c=close]');
 const phase=w=>page.waitForFunction(q=>g.phase===q&&Junzheng.valid(g),w);
 const state=()=>page.evaluate(()=>JSON.stringify([g,selected,localStorage.getItem(scriptKey)]));
 const prefix=device+(control||skin==='dingchuan'?'':'-'+skin);
 const shot=label=>page.screenshot({path:path.join(out,prefix+'-'+label+'.jpg'),quality:88,type:'jpeg',timeout:12000});
 async function checkMenu(attr){
   const rows=await page.locator('#sheet [data-'+attr+']').evaluateAll((items,attr)=>
     items.map(el=>[el.getAttribute('data-'+attr),el.querySelector('b')?.textContent.trim()]),attr);
   assert.deepEqual(rows,expectedSkins.map(id=>[id,skins[id]]),attr+' 皮肤名称和顺序');
 }
 const choose=async id=>{await click(hero(id));assert.equal(await page.locator('html').getAttribute('data-hero-skin'),id);assert.equal(await page.locator(hero(id)).getAttribute('aria-pressed'),'true')};
 const active=()=>page.evaluate(()=>Court.heroSkin);
 const safety=async()=>{
   const saved=await page.evaluate(keys=>({values:keys.map(k=>localStorage.getItem(k)),keys:[scriptKey,previousKey,rejectedKey],db:window.__betaDb||[]}),Object.keys(protect));
   if(!control){
    assert.deepEqual(saved.values,Object.values(protect),'不得改写另一渠道的存储');
    assert.deepEqual(saved.keys,['','-previous','-unreadable'].map(s=>local+'peixiu-table-fk160-v4'+s),'原有存档键必须保持可读');
    assert(saved.keys.every(k=>!(k in protect)),'两版必须有独立的存档、备份和损坏记录');
    assert(!saved.db.includes(otherChannel+'river-atlas-card-art-v1'),'不得打开另一渠道的卡面库');
   }
   result.storage={keys:saved.keys,db:saved.db};
 };
 const watch=async()=>page.evaluate(()=>{
   const api=window.LiveSkin;
   window.__calls=[];
   const fn=api.burst;
   api.burst=function(...args){window.__calls.push(args);return fn.apply(this,args)};
 });
 const calls=()=>page.evaluate(()=>window.__calls);
 const animations=control?null:require('./motion.cjs')({page,device,click,shot,mark,result,skin});
 try{
   // Pre-seed the other channel in *this context only*, once. Never open a real
   // profile or modify the user's localStorage. A reload must not reset sentinels.
   await page.addInitScript(values=>{
     if(location.protocol!=='file:')return;
     if(values&&!sessionStorage.getItem('probe-init')){
       for(const [k,v]of Object.entries(values))localStorage.setItem(k,v);
       sessionStorage.setItem('probe-init','1');
     }
     window.__betaDb=[];
     const open=IDBFactory.prototype.open;
     IDBFactory.prototype.open=function(name,...rest){window.__betaDb.push(name);return open.call(this,name,...rest)};
   },control?null:protect);
   await page.goto(url+'#map=1&seed='+seed+'&demo=1&layout=reference');
   assert.equal(await page.evaluate(()=>navigator.onLine),false);
   await page.locator('#startGame').waitFor();
   assert(await page.locator('#continueGame').isHidden());
   assert.deepEqual(await page.evaluate(()=>[localStorage.getItem(scriptKey),SealBook.summary().count]),[null,0]);
   if(!control)assert.equal(await active(),release?'default':'dingchuan','无偏好时默认皮肤有误');
   await safety();await click(studio);
   await checkMenu('hero-skin');
   for(const k of [...expectedSkins.filter(id=>id!==skin),skin])await choose(k);
   await close();
   if(!control)assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).heroSkin,local+'peixiu-studio-v1'),skin);
   await page.reload();await page.locator('#startGame').waitFor();
   assert.equal(await active(),skin);assert(await page.locator('#continueGame').isHidden());
   if(animations){await animations.cover();await shot('cover')}
   mark('首页换肤、偏好持久化、无旧档串入');
   await click(studio);await click('#sheet [data-c=heroskin]');
   await checkMenu('gal-tab');
   for(const k of ['default','xingyu']){
     await click(tab(k));
     assert.equal(await page.locator(tab(k)).getAttribute('aria-selected'),'true');
     assert.equal(await page.locator('[data-gal-fx]:visible').count(),0,'旧皮应隐藏四动作');
     if(await active()!==k)await click('[data-gal-equip]');
     assert.equal(await active(),k);
   }
   if(animations)await animations.gallery();
   await click('.gal-actions [data-c=close]');
   assert.equal(await active(),skin);mark('鉴赏换装和旧皮可用');
   await watch();await click('#startGame');await click('#sheet [data-c=start]');
   await phase('play');await page.waitForFunction(()=>!CardArt.busy());
   assert.equal(await page.evaluate(()=>g.initial),seed);
   assert.equal(await page.locator('#cards .card').count(),6);
   if(animations){
    assert.deepEqual(await calls(),[['entrance']]);
    await animations.start();
    await page.evaluate(()=>{window.__calls=[]});
   }
   await shot('table');
   const cardPlay=async id=>{await click(card(id));assert(await page.locator(confirm).isEnabled());await click(confirm)};
   const {slash,draw,north,flash}=await page.evaluate(()=>({
     slash:g.hand[0].find(c=>c.t==='杀').id,
     draw:g.hand[0].find(c=>c.t==='无中生有').id,
     north:g.hand[0].slice(0,4).find(c=>c.s==='U').id,
     flash:g.hand[0].find(c=>c.t==='闪').id
   }));
   await cardPlay(slash);
   await page.waitForFunction(()=>g.played===1&&g.top?.t==='杀');
   if(animations)await animations.battle('attack','杀');
   assert.deepEqual(await calls(),[['attack','杀']]);
   await phase('play');
   if(!control){await cardPlay(draw);await phase('play')}
   await cardPlay(north);await phase('jinlan');
   assert.equal((await calls()).length,1,'未确认走图时出牌不触发技能');
   if(animations)await animations.notBurst();
   const checkpoint=await state();
   await page.reload();await page.locator('#continueGame').waitFor();
   assert(await page.locator('.world').isHidden());
   await watch();await click('#continueGame');await phase('jinlan');
   assert.equal(await active(),skin);assert.equal(await state(),checkpoint);
   await safety();mark('实战出杀、等待走图时存档刷新和续局');
   if(animations)await animations.continueGame();
   await click(confirm);await phase('play');
   assert.deepEqual(await page.evaluate(()=>[g.steps,g.cities,SealBook.summary().count]),[1,1,1]);
   assert.deepEqual(await calls(),[],'尽览走图不触发限定皮技能动画');
   if(animations)await animations.notBurst();
   await click('#skills [data-c=exchange]');await phase('exchange');
   await click(card(flash));await click('#command [data-c=cancel]');await phase('play');
   assert.deepEqual(await calls(),[],'取消采风不播放技能动画');
   assert.equal(await page.evaluate(()=>!!g.swapped),false);
   await click('#skills [data-c=exchange]');await phase('exchange');
   await click(card(flash));await click(confirm);await phase('play');
   assert(await page.evaluate(()=>g.swapped));
   assert.deepEqual(await calls(),[['skill','采风']],'确认采风只触发一次技能动画');
   if(animations)await animations.battle('skill','采风');
   mark('尽览、雁门落印、取消采风、确认采风换牌');
   const before=await state();
   if(animations){
    const other=limited.find(id=>id!==skin);
    await click('#mine .skin-shirt');await click(tab(other));await click('[data-gal-equip]');await click('.gal-actions [data-c=close]');
    assert.equal(await active(),other);assert.equal(await state(),before);
    await animations.switched(other);
    mark('局内直接换到'+skins[other]+'，牌局和存档完全一致');
   }
   await click('#mine .skin-shirt');await click(tab('default'));await click('[data-gal-equip]');await click('.gal-actions [data-c=close]');
   assert.equal(await active(),'default');assert.equal(await state(),before);
   if(animations)await animations.old('default');
   await click('#mine .skin-shirt');await click(tab('xingyu'));await click('[data-gal-equip]');await click('.gal-actions [data-c=close]');
   assert.equal(await active(),'xingyu');assert.equal(await state(),before);
   await page.waitForFunction(()=>LiveSkin.ready().rig);
   assert(await page.locator('#mine .live-skin-canvas').isVisible());
   if(animations)await animations.old('xingyu');
   mark('局内改回经典和传说后牌局完全一致');
   if(!phone){
    if(animations){
     await animations.verifyExport();
     await click('#mine .skin-shirt');await click(tab(skin));await click('[data-gal-equip]');await click('.gal-actions [data-c=close]');
     assert.equal(await state(),before);
     await animations.continueGame();
    }
    await page.evaluate(()=>{window.__calls=[]});
    await click('#command [data-c=end]');await phase('discard');
    await click('#command [data-c=auto]');await click(confirm);await phase('choice');
    await click('#sheet [data-c=choose]');
    await phase('skillpick');
    assert.deepEqual(await calls(),[],'回合末茂著选技不触发限定皮技能动画');
    if(animations)await animations.notBurst();
    mark('回合末弃牌、茂著选技保持待机');
   }
   await safety();assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
   mark('本地文件断网运行、无运行错误、存储检查');
 }catch(e){
   result.frames=await page.evaluate(()=>({rig:window.Dingchuan?.stats?.()})).catch(()=>null);
   result.failed=e.message.slice(0,1200);
   console.error(device,skin,result.failed);await shot('failed').catch(()=>{});
   process.exitCode=1;
 }finally{await ctx.close()}
}
(async()=>{
 const b=await chromium.launch({channel,headless:true,downloadsPath:tmp,artifactsDir:tmp,args:['--disable-background-networking','--disable-component-update','--no-first-run']});
 try{
  const cases=[];
  if(!args.includes('--mobile'))cases.push(['desktop',1440,900]);
  if(!args.includes('--desktop')){
    cases.push(['landscape',844,390],['portrait',390,844]);
  }
  assert(cases.length,'请选择至少一种测试设备');
  // Keep at most three renderers busy at once even in parallel mode.
  for(const skin of variants){
   if(args.includes('--parallel'))await Promise.all(cases.map(c=>exercise(b,...c,skin)));
   else for(const c of cases)await exercise(b,...c,skin);
  }
 }finally{await b.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n')}
})().catch(e=>{console.error(e);process.exitCode=1});
