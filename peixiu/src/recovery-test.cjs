// 在一次性浏览器配置里重放改版前存档，再通过真实按钮打出新版本的同类局面。
'use strict';
const {enterGame,reloadGame}=require('./browser-test.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../../peixiu-dingchuan-beta.html'))).href;
const last=fs.readFileSync(path.join(__dirname,'legacy-118.json'),'utf8').trim(),old=JSON.parse(last);
const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
async function test(){
 const browser=await chromium.launch({channel,headless:true});
 try{
  const ctx=await browser.newContext({offline:true,reducedMotion:'reduce',locale:'zh-CN',viewport:{width:1366,height:768}});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push(r.url())});
  page.setDefaultTimeout(16000);
  const click=async k=>(await page.locator('#sheet[open]').count()?page.locator('#sheet'):page).locator('button[data-c="'+k+'"]:visible').first().click();
  const pick=id=>page.locator('#cards button[data-i="'+id+'"]').click({position:{x:13,y:30}});
  const now=()=>page.evaluate(()=>{
   const obj=JSON.parse(localStorage.getItem(scriptKey));
   if(!validSave(g)||JSON.stringify(g)!==JSON.stringify(obj.g))throw Error('磁盘进度与当前对局不一致');
   return obj.g
  });
  const reload=async()=>{
   const before=await now();await reloadGame(page);
   assert.deepEqual(await now(),before,'刷新后整局状态不一致');
  };
  async function finish(){
   let n=0;
   while((await now()).phase==='jinlan'){
    assert.ok(++n<=2);await reload();await click(n===1?'confirm':'pass')
   }
   assert.equal(n,2,'须依次处理闪和借刀杀人两次尽览');
   const u=await now();assert.equal(u.phase,'play');assert.equal(u.round,2);assert.equal(u.steps,1);assert.equal(u.table.length,0);
   await reload()
  }
  await page.goto('about:blank');
  // 地址与旧档不一致。继续入口应以有效存档为准，不应重开地址中的教学局。
  await page.goto(url+'#map=2&seed=118&demo=1&layout=compact');
  await page.locator('#welcome').waitFor({state:'visible'});
  await page.evaluate(raw=>localStorage.setItem(scriptKey,raw),last);
  await reloadGame(page);assert.deepEqual(await now(),old.g);await reload();
  await page.screenshot({path:path.join(__dirname,'../../reports/旧局恢复-借刀尽览.png'),animations:'disabled'});
  // 真实执行一次操作，检查上一步被独立保存。随后模拟主记录截断。
  await click('pass');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem(previousKey)).g),old.g);
  await page.evaluate(()=>localStorage.setItem(scriptKey,'{bad'));await reloadGame(page);
  assert.deepEqual(await now(),old.g);
  assert.equal(await page.evaluate(()=>localStorage.getItem(rejectedKey)),'{bad');
  assert.match(await page.locator('#toast').textContent(),/有效进度/);
  await finish();
  console.log('PASS',channel,browser.version(),'旧版种子 118 第 2 轮借刀闪避断点、主记录损坏时回退上一份、保留异常原文和继续结算');
  // 新版首轮摸两张。保留借刀杀人和两张闪，士兵回合挨一击，次轮响应借刀。
  await page.goto('about:blank');
  await page.goto(url+'#map=1&seed=60&demo=0&layout=reference');
  await enterGame(page);
  await page.waitForFunction(()=>g.initial===60);
  const first=await now();assert.equal(first.hand[0].length,7);assert.ok(first.journal.some(e=>e.msg.includes('裴秀摸 2 张')));
  assert.equal(new Set(first.hand[0].slice(0,4).map(c=>c.s)).size,3);
  assert.equal(new Set(first.hand[0].slice(0,-2).map(c=>c.s)).size,4);
  await click('end');await pick(113);await pick(141);await pick(35);await click('confirm');await click('choose');
  // 并州获得后还有一次是否发动决斗的询问，此局要留闪应对借刀。
  const choice=await now();
  if(choice.phase==='skillpick'){assert.equal(choice.pending.t,'并州');await click('pass')}
  await page.waitForFunction(()=>g.phase==='answer');await click('pass');
  await page.waitForFunction(()=>g.phase==='play'&&g.round===2);
  await pick(76);await click('confirm');if((await now()).phase==='counter')await click('pass');
  assert.equal((await now()).phase,'answer');
  if(!await page.evaluate(()=>selected.includes(81)))await pick(81);
  await click('confirm');
  const nested=await now();assert.equal(nested.pending.resume.kind,'missed');
  assert.equal(nested.table[0].t,'借刀杀人');assert.equal(nested.table.length,2);
  await finish();assert.deepEqual(errors,[]);
  console.log('PASS 新版种子 60 完整点击、响应闪、内外两层尽览刷新与继续出牌，无远程请求')
  // 梁州起点向西一步是绵竹。用红桃无中生有走到该城，再从茂著选技。
  await page.goto('about:blank');
  await page.goto(url+'#map=梁州&seed=2524&demo=1&layout=reference');
  await enterGame(page);
  const card=(await now()).hand[0].find(c=>c.t==='无中生有'&&c.s==='L');
  await pick(card.id);await click('confirm');
  if((await now()).phase==='counter')await click('pass');
  assert.equal((await now()).phase,'jinlan');await click('confirm');
  assert.ok((await now()).pool.some(b=>b.key==='绵竹'));
  await click('end');assert.equal((await now()).phase,'discard');
  await click('auto');await click('confirm');assert.equal((await now()).phase,'choice');
  await page.locator('#sheet [data-c=choose]').filter({hasText:'绵竹'}).click();
  assert.equal((await now()).phase,'mianzhu');
  assert.equal(await page.locator('#sheet .mianzhu-card').count(),3);
  await page.locator('#sheet .mianzhu-card').first().click();
  await reload();
  const cards=await now();
  assert.equal(await page.locator('#sheet .mianzhu-card.on').count(),cards.pending.pickIds.length);
  await click('confirm');
  const after=await now();
  assert.equal(after.turn,1);assert.equal(after.phase,'ai');
  assert.equal(after.hand[0].length,cards.hand[0].length+cards.pending.pickIds.length);
  assert.deepEqual(errors,[]);
  console.log('PASS 梁州走到绵竹，弃牌后选技立即观顶，刷新保留选牌，确认后进入士兵回合');
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
