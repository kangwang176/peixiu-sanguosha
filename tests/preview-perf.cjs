'use strict';
// Compare two self-contained builds in fresh offline contexts, alternating order.
// No frame-rate claims: timings include JS, style and forced layout, not GPU presentation.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),fs=require('node:fs');
const files=process.argv.slice(2).map(f=>path.resolve(f));
if(!files.length)files.push(path.resolve(__dirname,'../peixiu/peixiu-offline.html'));
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
async function measure(browser,file){
 const p=await browser.newPage({viewport:{width:1366,height:768},offline:true,locale:'zh-CN',reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,100))});
 try{
  await p.goto(pathToFileURL(file).href+'#map=4&demo=0&seed=1351&layout=reference&hp=4');
  await p.click('#startGame');await p.click('#sheet [data-c="start"]');
  await p.waitForTimeout(350);
  const result=await p.evaluate(()=>{
   const buttons=[...document.querySelectorAll('#cards button[data-c="card"]')];
   if(buttons.length<4)throw Error('No practice hand');
   const start=JSON.stringify(g),signature=[];
   const layout=()=>document.querySelector('#command').offsetWidth;
   const obs=new MutationObserver(()=>{});
   function on(){for(const id of ['atlas','theirs','events','mine','cards'])obs.observe($(id),{childList:true})}
   const press=b=>b.dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));
   const leave=()=>$('cards').dispatchEvent(new PointerEvent('pointerleave',{pointerType:'mouse'}));
   function lap(record){
    for(const b of [...buttons,null]){
     if(b)press(b);else leave();
     layout();
     if(record){
      const cells=[...$('atlas').querySelectorAll('.tile')].map(t=>[t.dataset.pos,...[...t.classList].sort()]);
      signature.push([cells,$('atlas').querySelector('path.routevec,.routevec path')?.getAttribute('d'),
       [...$('atlas').querySelectorAll('.mark')].map(t=>t.className),$('theirs').classList.contains('targeted'),
       !!$('theirs').querySelector('.lockon'),$('brief').textContent,$('command').textContent,$('journey')?.textContent,
       $('atlas').querySelector('.handhint')?.textContent,!!$('beamlayer').querySelector('.beam-preview')]);
     }
    }
   }
   function series(){
    lap(true);lap(false);
    on();const t=performance.now(),steps=8*(buttons.length+1);
    for(let i=0;i<8;i++)lap(false);
    const elapsed=performance.now()-t;
    const replacements=obs.takeRecords().length;obs.disconnect();
    return {steps,replacements,ms:elapsed/steps}
   }
   const normal=series();
   $('atlas').querySelector('[data-c="hint"]').click();
   if(!hint)throw Error('Hints unavailable');
   const hints=series();
   $('atlas').querySelector('[data-c="hint"]').click();
   function choices(record){
    for(const b of buttons){
     const id=b.dataset.i;
     const card=()=>$('cards').querySelector('button[data-i="'+id+'"]');
     for(const active of [true,false]){
      card().click();layout();
      if(card().classList.contains('sel')!==active||card().getAttribute('aria-pressed')!==String(active))throw Error('Bad selection');
      if(record)signature.push([$('command').textContent,$('brief').textContent,$('cardtip').className,
       $('mine').classList.contains('targeted'),$('theirs').classList.contains('targeted'),
       $('atlas').querySelector('.routevec path')?.getAttribute('d')]);
     }
    }
   }
   choices(true);on();const began=performance.now();
   for(let i=0;i<3;i++)choices(false);
   const pick={ms:(performance.now()-began)/(6*buttons.length),replacements:obs.takeRecords().length};
   obs.disconnect();render();layout();on();
   const t=performance.now();
   for(let i=0;i<10;i++){render();layout()}
   const redraw={ms:(performance.now()-t)/10,replacements:obs.takeRecords().length};
   obs.disconnect();
   if(JSON.stringify(g)!==start||hoverId!==null)throw Error('Preview changed the game');
   return {normal,hints,pick,redraw,signature,dom:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
    paint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime}
  });
  assert.deepEqual(errors,[]);
  return result
 }finally{await p.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.PEIXIU_BROWSER||'msedge',headless:true});
 const rounds=Number(process.env.PERF_ROUNDS||5),runs=files.map(()=>[]);
 let ref;
 try{
  for(let r=0;r<rounds;r++)for(const i of files.map((_,i)=>r%2?files.length-1-i:i)){
   const {signature,...metrics}=await measure(browser,files[i]);
   if(!ref)ref=signature;
   assert.deepEqual(signature,ref,'Preview differs from the reference');
   runs[i].push(metrics);
  }
  const report=files.map((file,i)=>{
   const samples=runs[i],med=fn=>+median(samples.map(fn)).toFixed(3);
   const summary={file,domMs:med(s=>s.dom),paintMs:med(s=>s.paint)};
   for(const key of ['normal','hints','pick','redraw']){
    summary[key+'Ms']=med(s=>s[key].ms);summary[key+'Writes']=med(s=>s[key].replacements)
   }
   console.log(summary);
   return {summary,samples}
  });
  if(files.length===1){
   for(const key of ['normal','hints','pick'])assert.equal(report[0].summary[key+'Writes'],0,'Preview replaced a stable panel: '+key)
  }
  fs.mkdirSync('reports',{recursive:true});
  fs.writeFileSync('reports/preview-perf.json',JSON.stringify({browser:browser.version(),rounds,report},null,2));
  console.log('PASS offline, same preview, no game state mutations');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
