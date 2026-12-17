// 验证每张牌题框的中心与边界、宝物标题和叠放。只操作临时浏览器。
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
async function run(){
 const browser=await chromium.launch({channel,headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);
  const result=await page.evaluate(async()=>{
   const deck=galleryDeck(),proof=document.createElement('div');
   document.body.appendChild(proof);
   proof.style.cssText='position:fixed;display:flex;gap:4px;left:0;top:0;z-index:9999';
   const measurements=[],data=deck.map(c=>({name:c.t,suit:c.s,rank:c.r}));
   proof.innerHTML=deck.map(c=>cardView(c,-1)).join('');
   await document.fonts.ready;
   for(const h of [66.6,82.8,91.8,121.65,171,190,320,410]){
    proof.style.setProperty('--ch',h+'px');
    let spread=0;
    for(const [i,node] of [...proof.children].entries()){
     const box=node.getBoundingClientRect(),a=node.querySelector('.cardart'),r=a.getBoundingClientRect();
     const corner=node.querySelector('.corner').getBoundingClientRect();
     if(a.dataset.face!==deck[i].t||getComputedStyle(a,'::before').content==='none'||getComputedStyle(a,'::after').content==='none')throw Error('实战牌面缺失 '+deck[i].t);
     if(corner.left<box.left||corner.right>box.left+.23*box.width||corner.height<=0||corner.bottom>box.top+.34*box.height)throw Error('角标超出范围 '+deck[i].t+' '+h);
     if(getComputedStyle(node.querySelector('.name')).display!=='none')throw Error('原题名重复 '+deck[i].t);
     spread=Math.max(spread,Math.abs(r.left-box.left),Math.abs(r.right-box.right),Math.abs(r.top-box.top),Math.abs(r.bottom-box.bottom));
    }
    measurements.push({h,spread});
   }
   proof.classList.add('skin-gallery');
   for(const n of proof.children){
    const a=n.querySelector('.cardart');
    if(getComputedStyle(a,'::before').content!=='none'||getComputedStyle(a,'::after').content!=='none'||n.querySelector('.corner').getClientRects().length)throw Error('图鉴有重复图层');
   }
   proof.remove();
   const strip=document.getElementById('cards');
   strip.innerHTML=deck.map(c=>cardView(c,-1)).join('');
   const read=()=>[...strip.children].map(card=>{
    const title=card.querySelector('.name'),art=card.querySelector('.cardart');
    return [getComputedStyle(title).display,getComputedStyle(title).writingMode,getComputedStyle(art).maskImage,getComputedStyle(art,'::after').transform]
   });
   const before=read();strip.classList.add('lapped','dense');
   const after=read();
   if(after.some(row=>row[1]!=='horizontal-tb')||JSON.stringify(before)!==JSON.stringify(after))throw Error('叠放时改变了牌图或题字');
   return {measurements,data}
  });
  assert.deepEqual(result.data,require('./ink/classic.json').cells.map(({name,suit,rank})=>({name,suit,rank})));
  for(const sample of result.measurements){
   assert(sample.spread<.06,'牌图没有对齐');
   console.log(channel,'高',sample.h,'边界最大差',sample.spread.toFixed(3),'px');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS 45 张图鉴原格与代表花色点数相符，手牌有独立角标，叠放无竖排和新增遮罩');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
