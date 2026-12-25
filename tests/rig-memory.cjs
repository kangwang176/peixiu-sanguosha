'use strict';
// Windows only. Isolated Chromium instance; sample only its renderer processes.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=path.resolve(__dirname,'..'),old=process.argv.includes('--baseline');
const file=path.join(base,old?'backup/pre-realtime':'peixiu','peixiu-dingchuan-beta.html');
const channel=process.env.PEIXIU_BROWSER||'msedge';
const mib=n=>+(n/1048576).toFixed(2);
const report={file:path.basename(file),bytes:fs.statSync(file).size,channel,viewport:{width:1440,height:900},steps:[]};
(async()=>{
 const browser=await chromium.launch({channel,headless:true,args:['--disable-background-networking','--disable-component-update','--no-first-run']});
 try{
 const cdp=await browser.newBrowserCDPSession();
 const context=await browser.newContext({viewport:report.viewport,offline:true,locale:'zh-CN',serviceWorkers:'block'});
 await context.setOffline(true);
 const page=await context.newPage();
 const tab=await context.newCDPSession(page),errors=[];
 await context.route(/^https?:/,r=>r.abort());
 // A second CDP client can reset Chromium's network state.
 await tab.send('Network.enable');
 await tab.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,140))});
 await page.goto(pathToFileURL(file).href+'#map=1&seed=2524&demo=1&layout=reference');
 assert.equal(await page.evaluate(()=>navigator.onLine),false);
 report.offline=true;
 async function sample(label,id,action,selector='#dcPortrait'){
  await page.waitForFunction(({id,action,selector})=>{
   const el=document.querySelector(selector);
   return el&&el.dataset.skin===id&&el.dataset.action===action&&
    (el.tagName==='VIDEO'?el.readyState>=2&&!el.seeking&&!el.paused:el.dataset.ready==='1'&&el.width>0);
  },{id,action,selector});
  await page.waitForTimeout(action==='idle'?1300:430);
  await tab.send('HeapProfiler.collectGarbage');
  const {usedSize,embedderHeapUsedSize,backingStorageSize}=await tab.send('Runtime.getHeapUsage');
  const ids=(await cdp.send('SystemInfo.getProcessInfo')).processInfo.filter(r=>r.type.toLowerCase()==='renderer').map(x=>Number(x.id));
  assert(ids.length&&ids.every(Number.isSafeInteger));
  const query='Get-Process -Id '+ids.join(',')+' -ErrorAction SilentlyContinue | Select-Object PrivateMemorySize64,WorkingSet64 | ConvertTo-Json -Compress';
  const proc=[].concat(JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',query],{encoding:'utf8',windowsHide:true})));
  const stats=await page.evaluate(s=>{
   const el=document.querySelector(s);
   return {action:el?.dataset.action,width:el?.width,height:el?.height,frame:el?.dataset.frame,diagnostics:window.Dingchuan?.stats?.()};
  },selector);
  const sum=k=>mib(proc.reduce((s,p)=>s+p[k],0));
  const r={label,id,processes:proc.length,privateMiB:sum('PrivateMemorySize64'),workingMiB:sum('WorkingSet64'),jsMiB:mib(usedSize),embedderMiB:mib(embedderHeapUsedSize),backingMiB:mib(backingStorageSize),stats};
  report.steps.push(r);console.log(label,r.privateMiB,r.workingMiB,r.jsMiB);
 }
 const first=old?'dingchuan':'buzhang',second=old?'canglong':'buzhang';
 await sample('cover',first,'idle','#dcCover');
 await page.click('#startGame');await page.click('#sheet [data-c=start]');
 await sample('game',first,'idle');
 await page.evaluate(()=>Court.setHeroSkin('default'));
 await page.waitForSelector('#dcPortrait',{state:'detached'});
 await page.evaluate(id=>Court.setHeroSkin(id),second);
 await sample('switch',second,'idle');
 await page.evaluate(()=>Dingchuan.burst('skill'));
 await sample('burst',second,'skill');
 await page.click('#mine .skin-shirt');await page.click('#sheet [data-gal-fx=idle]');
 await sample('gallery',second,'idle','#dcGallery');
 await page.click('.gal-actions [data-c=close]');
 await sample('resume',second,'idle');
 assert.deepEqual(errors,[]);
 fs.mkdirSync(path.join(base,'tests/results'),{recursive:true});
 fs.writeFileSync(path.join(base,'tests/results/rig-memory-'+(old?'before':'after')+'.json'),JSON.stringify(report,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
