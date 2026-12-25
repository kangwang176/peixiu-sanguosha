'use strict';
// node tests/upgrade.cjs previous-main.html candidate.html [beta.html]
// Use a fresh offline browser context. A route swaps local builds at the SAME URL.
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const {skins}=require('./limited.cjs');
const [before,release,beta]=process.argv.slice(2);
assert(before&&release,'node tests/upgrade.cjs previous-main.html candidate.html [beta.html]');
const old=fs.readFileSync(before),next=fs.readFileSync(release);
const oldKey='peixiu-table-fk160-v4',prefix='dc-beta-';
const url='https://upgrade.invalid/peixiu/peixiu-offline.html';

// Write tiny distinct images under the production keys the old game uses, including
// an exported edition. The beta namespace also gets separate marker images.
async function seedArt(prefix){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.width=canvas.height=12;
 const fixtures={};
 for(const [i,edition] of ['original','custom82'].entries()){
  c.fillStyle=(prefix?['#098','#504']:['#600','#055'])[i];c.fillRect(0,0,12,12);
  const png=fixtures[edition]=canvas.toDataURL();
  for(const slot of ['me','bot'])localStorage.setItem(prefix+'river-atlas-portraits-v2:'+edition+':'+slot,png);
 }
 await new Promise((resolve,reject)=>{
  const r=indexedDB.open(prefix+'river-atlas-card-art-v1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('editions');
  r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{
   const db=r.result,tx=db.transaction('editions','readwrite');
   for(const [edition,png] of Object.entries(fixtures))tx.objectStore('editions').put({name:{'杀':png},face:{1:png}},edition);
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);db.close();
  };
 });
 return fixtures;
}
async function run(){
 const browser=await chromium.launch({channel:process.env.PEIXIU_BROWSER||'msedge',headless:true});
 try{
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:1366,height:768}});
  let body=old;
  await ctx.route('**/*',r=>r.request().url()===url?r.fulfill({body,contentType:'text/html; charset=utf-8'}):r.abort());
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  async function load(bytes){
   body=bytes;
   await p.goto('about:blank');
   await p.goto(url+'#map=1&seed=2524&demo=1&layout=reference');
   await p.locator('#startGame').waitFor();
   await p.waitForFunction(()=>!CardArt.busy());
  }
  const visible=()=>p.locator('#continueGame').isVisible();
  const snapshot=beta=>p.evaluate(flag=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('dc-beta-')===flag)),beta);
  async function checkArt(image){
   assert(await p.evaluate(png=>{
    const root=document.documentElement,payload=CardArt.payload();
    return ['me','bot'].every(k=>root.classList.contains('custom-'+k)&&root.style.getPropertyValue('--portrait-'+k).includes(png))&&
     payload.name['杀']===png&&payload.face[1]===png;
   },image),'portrait or card art namespace mismatch');
  }
  const resume=async original=>{
   assert(await visible(),'missing Continue');
   await p.click('#continueGame');
   await p.waitForFunction(()=>g.phase==='play');
   assert.deepEqual(await p.evaluate(()=>JSON.parse(JSON.stringify(g))),JSON.parse(original).g,'resumed game differs');
  };
  await load(old);
  assert.equal(await p.evaluate(()=>scriptKey),oldKey);
  await p.click('#startGame');await p.fill('#soldierHp','8');await p.click('#sheet [data-c=start]');
  await p.waitForFunction(()=>g.phase==='play'&&localStorage.getItem(scriptKey));
  await p.evaluate(()=>{
   Court.setHeroSkin('xingyu');
   const key='peixiu-studio-v1',v=JSON.parse(localStorage.getItem(key));
   localStorage.setItem(key,JSON.stringify({...v,scene:'ember',legStatic:true,audio:false,quiet:true}));
   localStorage.setItem('peixiu-atlas-seals-v1','f300000000000000');
   localStorage.setItem(previousKey,localStorage.getItem(scriptKey));
   localStorage.setItem(rejectedKey,'prior-rejected-record');
   localStorage.setItem('dc-beta-peixiu-studio-v1',JSON.stringify({heroSkin:'canglong',scene:'jade',quiet:true}));
   localStorage.setItem('dc-beta-peixiu-atlas-seals-v1','1000000000000000');
  });
  const art=await p.evaluate(seedArt,''),betaArt=await p.evaluate(seedArt,prefix);
  await load(old);await checkArt(art.original);
  const primary=await snapshot(false);
  assert(await visible());
  if(beta){
   await load(fs.readFileSync(beta));await checkArt(betaArt.original);
   assert(!await visible(),'beta opened a formal game');
   assert.equal(await p.evaluate(()=>scriptKey),prefix+oldKey);
   await p.click('#startGame');await p.fill('#soldierHp','13');await p.click('#sheet [data-c=start]');
   await p.waitForFunction(()=>g.phase==='play'&&localStorage.getItem(scriptKey));
   assert.deepEqual(await snapshot(false),primary,'beta edited formal data');
  }else await p.evaluate(key=>localStorage.setItem(key,'other-game'),prefix+oldKey);
  const isolated=await snapshot(true);
  await load(next);
  assert.deepEqual(await p.evaluate(()=>[scriptKey,previousKey,rejectedKey]),['','-previous','-unreadable'].map(s=>oldKey+s));
  assert.deepEqual(await snapshot(false),primary,'opening the candidate overwrote old data');
  assert.deepEqual(await p.evaluate(()=>[Court.heroSkin,Court.audioChoice,Court.legStatic,document.documentElement.dataset.scene,document.documentElement.classList.contains('quiet-fx'),SealBook.summary().count]),['xingyu',false,true,'ember',true,6]);
  await checkArt(art.original);await resume(primary[oldKey]);
  console.log('PASS 正式版旧局、外观偏好、十六州足迹、立绘与卡面');
  await p.evaluate(()=>localStorage.setItem(scriptKey,'{broken'));
  await load(next);
  assert(await p.evaluate(()=>readSlot().damaged));await resume(primary[oldKey+'-previous']);
  assert.equal((await snapshot(false))[oldKey+'-unreadable'],'{broken');
  const template=next.toString('utf8').replace('<script id="builtin-art" type="application/json">{}</script>','<script id="builtin-art" type="application/json">{"edition":"custom82"}</script>');
  await load(template);await checkArt(art.custom82);
  assert.deepEqual(await snapshot(true),isolated,'candidate edited beta data');
  console.log('PASS 异常档保留、上一份备份、导出版本隔离、内测数据隔离');
  // Inspect a clean profile without clearing either set of saved data.
  const clean=await browser.newContext({offline:true,serviceWorkers:'block'});
  await clean.route('**/*',r=>r.request().url()===url?r.fulfill({body:next,contentType:'text/html; charset=utf-8'}):r.abort());
  const q=await clean.newPage();q.on('pageerror',e=>errors.push(e.message));
  await q.goto(url);
  assert.deepEqual(await q.evaluate(()=>[Court.heroSkin,document.getElementById('continueGame').hidden,SkinCatalog.list.map(s=>s.id)]),['default',true,Object.keys(skins)]);
  assert.deepEqual(errors,[]);
  console.log('PASS 正式版新玩家默认原皮、皮肤顺序与无档首页');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
