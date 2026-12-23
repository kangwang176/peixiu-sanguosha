'use strict';
// Offline entry motion: verify the travelling edges independently of game timing.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const url=pathToFileURL(file).href+'#map=4&demo=0&seed=1351&layout=reference&hp=4';
async function test(){
 const browser=await chromium.launch({headless:true,channel:process.env.PEIXIU_BROWSER||'msedge'});
 try{
  for(const [width,height,mode] of [[1536,864,'normal'],[768,640,'normal'],[844,390,'normal'],[390,844,'normal'],[1366,768,'reduce'],[1366,768,'quiet']]){
   const page=await browser.newPage({offline:true,viewport:{width,height},reducedMotion:mode==='reduce'?'reduce':'no-preference'});
   page.setDefaultTimeout(8000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);
   await page.click('#startGame');
   await page.evaluate(mode=>{
    if(mode==='quiet')document.documentElement.classList.add('quiet-fx');
    document.querySelector('#sheet [data-c=start]').click();
   },mode);
   if(mode==='normal'){
    const samples=await page.evaluate(async()=>{
     const atlas=document.getElementById('atlas');
     const frame=()=>new Promise(requestAnimationFrame);
     for(let n=0;n<12&&atlas.dataset.unroll==='ready';n++)await frame();
     if(atlas.dataset.unroll!=='running')throw Error('reveal did not start');
     const list=()=>atlas.getAnimations({subtree:true}).filter(a=>a.animationName==='spread-map');
     const a=list();
     if(a.length!==5)throw Error('expected two gates, paper and two spindles, got '+a.length);
     for(const it of a)it.pause();
     await Promise.all(a.map(it=>it.ready));
     window.mapTestSeek=t=>{
      for(const it of a)it.currentTime=it.effect.getTiming().duration*t;
      const rect=sel=>atlas.querySelector(sel).getBoundingClientRect();
      const left=rect('.map-spindle'),right=rect('.map-spindle.map-right');
      const first=rect('.roller'),last=rect('.roller.r');
      if(!first.width||!last.width||Math.abs(first.x+first.width/2-left.x)>.1||
        Math.abs(last.right-last.width/2-right.right)>.1)throw Error('spindle detached');
      if(!t&&Math.abs(first.right-last.left)>.1)throw Error('gap between spindles');
      const paper=rect('.map-paper'),box=atlas.getBoundingClientRect();
      return [left.x-box.x,box.x-right.x,paper.x-box.x,paper.width-box.width,rect('.tile.here').x,rect('.tile.here').width]
     };
     const samples=Array.from({length:21},(_,i)=>window.mapTestSeek(i/20));
     window.mapTestSeek(.45);
     renderMap();
     if(list().some(it=>!a.includes(it)))throw Error('motion restarted on redraw');
     return samples
    });
    for(const [i,[l,r,dx,dw,x,w]] of samples.entries()){
     assert(Math.abs(l-r)<.1&&Math.abs(dx)<.1&&Math.abs(dw)<.1,'misaligned edges '+i+' '+samples[i]);
     assert(Math.abs(x-samples[0][4])<.1&&Math.abs(w-samples[0][5])<.1,'moving or stretching tile');
     if(i)assert(l<=samples[i-1][0]+.1,'edge reversed');
    }
    assert(samples[0][0]>80&&Math.abs(samples.at(-1)[0])<.1);
    if(process.env.MAP_PROOF){
     for(const n of [0,16,32,55,90]){
      await page.evaluate(t=>window.mapTestSeek(t/100),n);
      await page.screenshot({path:path.join(process.env.MAP_PROOF,width+'-'+n+'.jpg'),quality:90});
     }
    }
    await page.evaluate(()=>{window.mapTestSeek(.6);for(const it of document.getElementById('atlas').getAnimations({subtree:true}))if(it.animationName==='spread-map')it.play()});
    await page.waitForFunction(()=>!document.getElementById('atlas').hasAttribute('data-unroll'));
    await page.click('#fold');await page.click('#fold');
    await page.waitForFunction(()=>!document.getElementById('tabletop').classList.contains('folded'));
    assert(await page.evaluate(()=>!document.getElementById('atlas').hasAttribute('data-unroll')));
    await page.reload();await page.click('#continueGame');
    await page.waitForFunction(()=>!document.getElementById('atlas').hasAttribute('data-unroll'));
    await page.locator('#atlas .tile.town').first().click();
    assert(await page.locator('#sheet').isVisible());
   }else{
    assert(await page.evaluate(()=>!document.getElementById('atlas').hasAttribute('data-unroll')&&!document.getAnimations().some(a=>a.animationName==='spread-map')));
   }
   assert.deepEqual(errors,[]);
   await page.close();console.log('PASS map motion',width,height,mode)
  }
 }finally{await browser.close()}
}
test().catch(err=>{console.error(err);process.exitCode=1});
