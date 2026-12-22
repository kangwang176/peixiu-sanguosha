'use strict'
// Run with node tests/rig-cc/test-browser.cjs. Browser assertions use a blank,
// offline context and the same ImageBitmap path as the standalone HTML.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'../../peixiu/src/rig-cc')
const code=fs.readFileSync(path.join(root,'rig.js'),'utf8')
const loader=fs.readFileSync(path.join(root,'../limited-rigs.js'),'utf8')
const art={},dir=path.join(root,'art')
let bytesPacked=0
for(const file of fs.readdirSync(dir)){
 if(!file.endsWith('.webp')||/^(hem-|pose-|cc-sleeve\.)/.test(file))continue
 const data=fs.readFileSync(path.join(dir,file))
 art[file]=data.toString('base64')
 bytesPacked+=data.length
}
async function run(){
 const b=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})})
 try{
   const p=await b.newPage({offline:true,viewport:{width:1600,height:900}})
   await p.addScriptTag({content:loader+'\n'+code+'\nwindow.factory=CCActor'})
   const report=await p.evaluate(async files=>{
     const assets={},index={}
     const bytesOf=images=>Object.values(images).reduce((sum,img)=>sum+img.width*img.height*4,0)
     for(const [file,bytes] of Object.entries(files)){
       const decoded=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))
       const bitmap=await createImageBitmap(new Blob([decoded],{type:'image/webp'}))
       assets[file]=bitmap
       index[file]=[0,bytes.length,bitmap.width,bitmap.height]
     }
     const c=document.createElement('canvas');document.body.style.margin=0
     document.body.style.backgroundColor='#e8e3db';document.body.appendChild(c)
     const ctx=c.getContext('2d',{willReadFrequently:true})
     const actor=window.factory(assets)
     const reset=q=>{c.width=1600*q;c.height=900*q;ctx.scale(q,q)}
     const draw=(t,q=1)=>{ctx.clearRect(0,0,1600,900);actor.paint(ctx,t,q)}
     const pixels=(x,y,w,h)=>ctx.getImageData(x,y,w,h).data
     // At the breaker pass both trouser legs and the rear lining must
     // already be painted, while the torso still belongs to the next pass.
     reset(1)
     let layers=0
     actor.paint(ctx,122,1,()=>{
       layers++
       const covered=(x,y)=>pixels(2*x,2*y,1,1)[3]>220
       if(!covered(327,344)||!covered(410,344)||!covered(380,289)||covered(395,115))
         throw Error('Missing shins or incorrect robe depth at the breaker')
     })
     if(layers!==1)throw Error('Expected one foreground breaker pass')
     reset(1);draw(90)
     const neutral=pixels(0,0,c.width,c.height)
     const torso=pixels(795,268,36,29)
     const match=t=>{draw(t);const now=pixels(0,0,c.width,c.height);return now.every((n,i)=>n===neutral[i])}
     const loops=[180,251,252,359].map(match)
     const mirrors=[]
     for(const f of [95,108,122]){
       draw(f);const off=pixels(0,0,c.width,c.height)
       draw(270-f);const now=pixels(0,0,c.width,c.height)
       mirrors.push(now.reduce((n,v,i)=>n+(v!==off[i]),0))
     }
     let peakRibMotion=0,peakRibStep=0,seamStep=0,prev=torso,drift=0,tipPeak=0
     for(let t=90;t<180;t+=.5){
       draw(t)
       const now=pixels(795,268,36,29)
       let step=0,diff=0
       for(let k=0;k<now.length;k++){diff+=Math.abs(now[k]-torso[k]);step+=Math.abs(now[k]-prev[k])}
       peakRibMotion=Math.max(peakRibMotion,diff/now.length)
       peakRibStep=Math.max(peakRibStep,step/now.length)
       if(t===179.5)seamStep=diff/now.length
       prev=now
     }
     for(let f=0;f<360;f+=.25){
       const [x,y]=actor.nib(f),[a,b]=actor.nib(f+.25)
       if(!Number.isFinite(x+y+a+b))throw Error('non-finite coordinates at '+f)
       tipPeak=Math.max(tipPeak,Math.hypot(x-a,y-b))
     }
     const timing=[]
     for(const q of [.2,.5,1]){
       reset(q)
       const n=q===1?108:360,ms=[]
       for(let i=0;i<n;i++){
         const t=performance.now()
         draw(i*360/n,q)
         const {a,b,c,d,e,f}=ctx.getTransform()
         drift=Math.max(drift,Math.abs(a-q),Math.abs(d-q),Math.abs(b),Math.abs(c),Math.abs(e),Math.abs(f))
         pixels(100,100,1,1)
         ms.push(performance.now()-t)
       }
       ms.sort((a,b)=>a-b)
       timing.push({scale:q,frames:n,median:+ms[n>>1].toFixed(2),p95:+ms[Math.floor(.95*n)].toFixed(2)})
     }
     const densities=[]
     reset(.35)
     for(const density of [.6,.75]){
       // The body has normalized UVs. The sleeve and hem use pixel rectangles
       // in two separate pairs of atlases, decoded at half size in portraits.
       const small={}
       for(const [file,bitmap] of Object.entries(assets)){
         const k=file==='cc-actor.webp'?density:.5
         small[file]=await createImageBitmap(bitmap,{
           resizeWidth:Math.ceil(k*bitmap.width),resizeHeight:Math.ceil(k*bitmap.height),resizeQuality:'high'
         })
       }
       const bytes=bytesOf(small)
       installTileScale(small,index)
       const model=window.factory(small)
       let overlap=1,nibDiff=0
       for(const t of [23,46,82,90,110,159,200,225,286,312]){
         draw(t,.35);const high=pixels(0,0,c.width,c.height)
         ctx.clearRect(0,0,1600,900);model.paint(ctx,t,.35)
         const low=pixels(0,0,c.width,c.height)
         let intersection=0,union=0
         for(let i=3;i<low.length;i+=4){
           intersection+=Math.min(low[i],high[i]);union+=Math.max(low[i],high[i])
         }
         overlap=Math.min(overlap,intersection/union)
         const [x,y]=actor.nib(t),[u,v]=model.nib(t)
         nibDiff=Math.max(nibDiff,Math.hypot(x-u,y-v))
       }
       densities.push({density,overlap,nibDiff,bytes})
       model.dispose()
       for(const file of Object.keys(assets))small[file].close()
     }
     actor.dispose();draw(0)
     const blank=pixels(0,0,c.width,c.height).every(v=>v===0)
     const bytesDecoded=bytesOf(assets)
     for(const bitmap of Object.values(assets))bitmap.close()
     return {loops,mirrors,peakRibMotion,peakRibStep,seamStep,drift,tipPeak,blank,timing,bytesDecoded,densities}
   },art)
   const details={...report,bytesPacked,bytesJS:Buffer.byteLength(code)}
   console.log(JSON.stringify(details,null,2))
   fs.writeFileSync(path.join(__dirname,'metrics.json'),JSON.stringify(details,null,2))
   assert.ok(report.loops.every(Boolean),'mismatched neutral poses')
   assert.ok(report.mirrors.every(n=>n>20000),'idle mirrored')
   assert.ok(report.drift<1e-6,'canvas transform leaked')
   assert.ok(report.peakRibMotion>1,'idle torso is frozen')
   assert.ok(report.peakRibStep < .21*report.peakRibMotion,'chest jumps between samples')
   assert.ok(report.seamStep < .06*report.peakRibMotion,'idle chest pops on loop')
   assert.ok(report.blank,'dispose keeps drawing')
   assert.ok(report.densities.every(d=>d.overlap>.96&&d.nibDiff===0),'wrong reduced bitmap mapping')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
