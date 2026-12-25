'use strict'
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),{createHash}=require('node:crypto')
const tmp=path.resolve(__dirname,'../../reports/webp-test')
fs.mkdirSync(tmp,{recursive:true})
for(const k of ['TMP','TEMP','TMPDIR'])process.env[k]=tmp
const {chromium}=require('playwright')
const file=path.join(__dirname,'../peixiu-offline.html'),src=fs.readFileSync(file,'utf8')
const sum=data=>createHash('sha256').update(data).digest('hex');
const report={sha:sum(src),external:[],errors:[],rounds:[]}
const mark=(r,s)=>{r.tests.push(s);console.log('PASS',r.id,s)}
const getImages=html=>[...html.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g)].map(m=>sum(m[1])).sort()
async function run(browser,id,fp,fixture){
 const ctx=await browser.newContext({offline:true,serviceWorkers:'block',locale:'zh-CN',viewport:{width:1440,height:900},acceptDownloads:true})
 try{
  const p=await ctx.newPage(),r={id,tests:[]},url=pathToFileURL(fp).href
  report.rounds.push(r)
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>report.errors.push(e.message.slice(0,160)))
  p.on('request',r=>{const s=r.url().split('#')[0];if(!/^(blob|data):/.test(s)&&s!==url)report.external.push(s.slice(0,140))})
  await ctx.route(/^https?:/,r=>r.abort())
  // 18 号教学局首轮摸到 ♠10 杀，出杀后装备 ♦A 连弩可以向北进入雁门。
  await p.goto(url+'#map=1&seed=18&demo=1&layout=reference')
  const click=sel=>p.locator(sel).first().click()
  const phase=key=>p.waitForFunction(k=>g.phase===k&&Junzheng.valid(g),key)
  const check=()=>p.evaluate(()=>JSON.stringify([g,selected,localStorage.getItem(scriptKey)]))
  const bot=()=>p.evaluate(()=>document.documentElement.style.getPropertyValue('--portrait-bot'))
  assert.equal(await p.evaluate(()=>navigator.onLine),false)
  await p.waitForSelector('#startGame')
  assert.equal(await p.evaluate(()=>localStorage.getItem(scriptKey)),null)
  assert(await p.locator('#continueGame').isHidden())
  if(fixture)assert.equal(sum(await bot()),fixture)
  mark(r,'新会话离线打开，未包含存档'+(fixture?'，导入立绘一致':''))
  await click('#startGame');await click('#sheet [data-c=start]');await phase('play')
  await p.waitForFunction(()=>!CardArt.busy()&&!CustomArt.busy())
  assert.equal(await p.locator('#cards .card').count(),6)
  const initial=await check()
  await click('#mine .skin-shirt')
  for(const skin of ['xingyu','default','xingyu']){
   await click('[data-gal-tab='+skin+']')
   await p.waitForFunction(()=>{const c=document.querySelector('.gal-main-canvas');return c&&c.width>320&&c.toDataURL('image/jpeg',.4).length>5000})
   if(await p.evaluate(()=>Court.heroSkin)!==skin)await click('[data-gal-equip]')
   assert.equal(await p.evaluate(()=>Court.heroSkin),skin)
   assert.equal(await check(),initial)
  }
  await click('.gal-actions [data-c=close]')
  await p.waitForFunction(()=>{const c=document.querySelector('#mine .live-skin-canvas');return c&&c.width>80&&c.toDataURL('image/jpeg',.5).length>1700})
  mark(r,'原皮与传说三次切换，武将框可绘制，状态未改动')
  if(!fixture){
   await click('nav [data-c=art]')
   const sample=src.match(/--peixiuXingyu:url\(data:image\/webp;base64,([A-Za-z0-9+/=]+)/)[1]
   await p.locator('#art-file-bot').setInputFiles({name:'fixture.webp',mimeType:'image/webp',buffer:Buffer.from(sample,'base64')})
   await p.waitForFunction(()=>!CustomArt.busy()&&document.documentElement.classList.contains('custom-bot'))
   const value=await bot();assert(value.length>1000);r.fixture=sum(value)
   const [download]=await Promise.all([p.waitForEvent('download'),click('[data-art=export]')])
   r.out=path.join(tmp,'saved-main.html')
   await download.saveAs(r.out);assert.equal(await download.failure(),null)
   const dst=fs.readFileSync(r.out,'utf8'),all=getImages(dst),expected=getImages(src)
   r.exportSize=Buffer.byteLength(dst);r.originalWebPs=expected.length
   for(const sha of expected)assert(all.includes(sha))
   assert.equal(r.originalWebPs,30) // 含苍龙 2 张、定川 3 张、步丈山河 2 张封面和静态立绘
   await click('#sheet [data-c=close]')
   mark(r,'导入立绘、实际下载、校验内嵌 WebP')
  }
  for(const face of ['♠10 杀','♦A 诸葛连弩']){
   await click('#cards .card[aria-label^="'+face+'"]');await click('#command [data-c=confirm]')
   if(face==='♠10 杀'){await p.waitForFunction(()=>g.played===1&&g.top?.t==='杀');await phase('play')}
  }
  await phase('jinlan')
  const before=await check()
  await p.reload();await p.waitForSelector('#continueGame')
  assert.equal(await p.evaluate(()=>navigator.onLine),false)
  if(fixture)assert.equal(sum(await bot()),fixture)
  await click('#continueGame');await phase('jinlan')
  assert.equal(await p.evaluate(()=>Court.heroSkin),'xingyu')
  assert.equal(await check(),before)
  await click('#command [data-c=confirm]');await phase('play')
  assert.deepEqual(await p.evaluate(()=>[g.steps,g.cities,SealBook.summary().count]),[1,1,1])
  mark(r,'杀、诸葛连弩、尽览等待中刷新续玩，断点与皮肤一致，后续结算通过')
  return r
 }finally{await ctx.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:process.env.PEIXIU_BROWSER||'msedge',downloadsPath:tmp,artifactsDir:tmp,headless:true,args:['--disable-background-networking']})
 try{
  const first=await run(b,'main',file)
  await run(b,'export',first.out,first.fixture)
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[])
  console.log('PASS isolated offline tests, zero remote dependencies')
 }finally{
  await b.close();fs.writeFileSync(path.join(tmp,'offline-export-report.json'),JSON.stringify(report,null,2))
 }
})().catch(e=>{console.error(e.message.slice(0,400),e.stack.split('\n').filter(s=>/^\s+at/.test(s)).slice(0,2));process.exitCode=1})
