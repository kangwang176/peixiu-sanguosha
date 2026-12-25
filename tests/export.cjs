'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{createHash,randomUUID}=require('node:crypto');
const {skins,limited,timeline}=require('./limited.cjs');
const tmp=path.resolve(__dirname,'.tmp');
fs.mkdirSync(tmp,{recursive:true});
for(const k of ['TMP','TEMP','TMPDIR'])process.env[k]=tmp;
const {chromium}=require('playwright');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu/peixiu-dingchuan-beta.html'));
const route='#map=1&seed=2524&demo=1&layout=reference';
const sum=x=>createHash('sha256').update(x).digest('hex');
const asset=(html,id)=>{
 const tag='id="'+id+'"',at=html.indexOf(tag),start=html.indexOf('>',at)+1,end=html.indexOf('</script>',start);
 assert(at>0&&end>start&&html.indexOf(tag,end)===-1,id+' 骨骼资源缺失、空白或重复');
 return Buffer.from(html.slice(start,end),'ascii');
};
function checksums(exported){
 const source=fs.readFileSync(file,'utf8'),bySkin={};
 assert(!/<video\b|data:video\/|id="(?:cc|dc)Rig"/i.test(exported));
 for(const id of limited){
   const key=timeline(id).prefix+'Rig',data=asset(exported,key),sha256=sum(data);
   assert(data.length>0);assert.equal(sha256,sum(asset(source,key)),key+' 贴图包导出不完整');
   bySkin[id]={bytes:data.length,sha256};
 }
 assert.equal(new Set(Object.values(bySkin).map(v=>v.sha256)).size,limited.length,'限定皮贴图包应互不相同');
 return bySkin;
}
async function playing(p,id,element,action){
 const [a,b]=timeline(id).cuts[action];
 await p.waitForFunction(({id,element,action,a,b})=>{
   const v=document.getElementById(element);
   return v instanceof HTMLCanvasElement&&v.dataset.skin===id&&v.dataset.action===action&&v.dataset.ready==='1'&&
     +v.dataset.frame>a+3&&+v.dataset.frame<b&&+v.dataset.draws>1&&Dingchuan.stats().active===element;
 },{id,element,action,a,b});
}
(async()=>{
 const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
 const b=await chromium.launch({channel,headless:true,downloadsPath:tmp,artifactsDir:tmp,args:['--disable-background-networking']});
 const browserPage=async()=>{
   const c=await b.newContext({offline:true,acceptDownloads:true,serviceWorkers:'block'});
   const p=await c.newPage();
   p.on('pageerror',e=>issues.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url().slice(0,200))});
   return p;
 };
 const issues=[];
 const shell=path.join(tmp,'export-'+randomUUID()+'.html');
 try{
   const p=await browserPage();
   await p.goto(pathToFileURL(file).href+route);
   const initial=await p.evaluate(()=>document.documentElement.dataset.channel==='beta'?'buzhang':'default');
   assert.equal(await p.evaluate(()=>Court.heroSkin),initial);
   await p.click('#startGame');await p.click('#sheet [data-c=start]');
   await p.click('nav [data-c=art]');
   await p.waitForFunction(()=>!CustomArt.busy());
   assert.deepEqual(await p.locator('[data-art-preset]').evaluateAll(items=>items.map(x=>[x.dataset.artPreset,x.textContent.trim()])),Object.entries(skins));
   // Switch skins before exporting.
   await p.click('[data-art-preset=xingyu]');
   assert.equal(await p.evaluate(()=>Court.heroSkin),'xingyu');
   await p.click('[data-art-preset=buzhang]');
   await playing(p,'buzhang','dcPortrait','idle');
   const [download]=await Promise.all([p.waitForEvent('download'),p.click('[data-art=export]')]);
   await download.saveAs(shell);
   assert.equal(await download.failure(),null);
   const htmlBytes=fs.statSync(shell).size,media=checksums(fs.readFileSync(shell,'utf8'));
   await p.context().close();
   // Reopen the actual downloaded file offline, in separate fresh contexts.
   for(const id of limited){
     const q=await browserPage();
     await q.goto(pathToFileURL(shell).href+route,{timeout:60000});
     assert.equal(await q.evaluate(()=>navigator.onLine),false);
     assert.equal(await q.evaluate(()=>Court.heroSkin),initial);
     assert(await q.locator('#continueGame').isHidden());
     assert.equal(await q.evaluate(()=>localStorage.getItem(scriptKey)),null);
     if(id!==initial){
       await q.click('#welcome [data-c=court]');
       await q.click('#sheet [data-hero-skin="'+id+'"]');
       await q.click('#sheet [data-c=close]');
     }
     await playing(q,id,'dcCover','idle');
     await q.click('#startGame');await q.click('#sheet [data-c=start]');
     await playing(q,id,'dcPortrait','entrance');
     await q.click('#mine .skin-shirt');
     await q.click('#sheet [data-gal-fx=skill]');
     await playing(q,id,'dcGallery','skill');
     await q.context().close();
   }
   assert.deepEqual(issues,[]);
   const report={channel,filename:download.suggestedFilename(),htmlBytes,media,newGame:true,resumedOriginal:false,issues};
   fs.mkdirSync(path.join(__dirname,'results'),{recursive:true});
   fs.writeFileSync(path.join(__dirname,'results/export-check.json'),JSON.stringify(report,null,2));
   console.log('PASS',report);
 }finally{await b.close();if(fs.existsSync(shell))fs.unlinkSync(shell)}
})().catch(e=>{console.error(e);process.exitCode=1});
