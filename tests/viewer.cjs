'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(__dirname,'../peixiu-realtime.html'),out=path.join(__dirname,'results');
const {limited,timeline,faction}=require('./limited.cjs');
fs.mkdirSync(out,{recursive:true});
for(const f of [file,path.resolve(__dirname,'../peixiu/peixiu-dingchuan-beta.html'),path.resolve(__dirname,'../peixiu/peixiu-offline.html')]){
 const html=fs.readFileSync(f,'utf8');
 assert(!/<video\b|data:video\/|\.mp4\b|\.webm\b|src=["']https?:/i.test(html),f+' 包含视频或远程依赖');
 assert(!/id="(?:cc|dc)Rig"|一笔定川|笔引苍龙/.test(html),'发现历史皮肤');
 for(const id of limited)assert.equal(html.split('id="'+timeline(id).prefix+'Rig"').length,2,id+' 骨骼包缺失或重复');
}
(async()=>{
 const b=await chromium.launch({channel:process.env.PEIXIU_BROWSER||'msedge',headless:true});
 const problems=[];
 try{
  const p=await b.newPage({offline:true,viewport:{width:1160,height:770}});
  p.on('pageerror',e=>problems.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))problems.push(r.url())});
  await p.goto(pathToFileURL(file).href);
  assert.deepEqual(await p.locator('button[data-skin]').evaluateAll(items=>items.map(b=>b.dataset.skin)),limited);
  for(const id of limited.slice().reverse()){
   await p.click('[data-skin="'+id+'"]');
   assert.equal(await p.textContent('h1 i'),faction(id));
   for(const [a,[first,end]] of Object.entries(timeline(id).cuts)){
    await p.click('[data-move="'+a+'"]');
    await p.waitForFunction(({a,id,first,end})=>{
     const d=document.getElementById('art').dataset;
     return d.skin===id&&d.action===a&&+d.frame>=first+2&&+d.frame<end;
    },{a,id,first,end},{timeout:6000});
    await p.click('#play');
    const mid=first+Math.round((end-first)*.45);
    await p.locator('#pos').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input'))},mid-first);
    await p.waitForFunction(n=>+document.querySelector('#art').dataset.frame===n,mid);
    const count=await p.locator('#art').evaluate(v=>v.toDataURL('image/jpeg',.5).length);
    assert(count>25000,'空白画面');
    if(a==='attack'||a==='skill')await p.screenshot({path:path.join(out,id+'-'+a+'.jpg'),quality:91});
    await p.keyboard.press('ArrowRight');
    await p.waitForFunction(n=>+document.querySelector('#art').dataset.frame===n,mid+1);
   }
  }
  await p.click('#speed');assert.equal(await p.innerText('#speed'),'0.5×');
  await p.click('#audio');await p.click('#play');
  for(const key of ['3','1','4','2'])await p.keyboard.press(key);
  await p.waitForFunction(()=>{
   const d=document.querySelector('#art').dataset;
   return d.skin==='buzhang'&&d.action==='idle'&&!document.querySelector('p').getClientRects().length;
  });
  for(const [width,height] of [[320,568],[390,844],[844,390],[1152,768]]){
   await p.setViewportSize({width,height});
   await p.waitForTimeout(180);
   const sizes=await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight]);
   assert(sizes[0]<=width+1&&sizes[1]<=height+1,JSON.stringify({width,height,sizes}));
  }
  assert.deepEqual(problems,[]);
  console.log('PASS 步丈山河鉴赏，断网、四段动作、定帧、步进、倍速、音效开关、快速切换动作及四种屏幕');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
