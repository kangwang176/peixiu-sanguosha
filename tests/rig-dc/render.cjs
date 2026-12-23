'use strict'
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),sharp=require('sharp')
process.chdir(__dirname)
const rig=path.resolve(__dirname,'../../peixiu/src/rig-dc')
const {pathToFileURL}=require('url')
const software=process.argv.includes('software'),full=process.argv.includes('full')
const id=software?'sw':full?'hd':'normal'
const frames=[11,18,33,68,89,105,135,161,199,254,271,285,296,309,326,359,382,398,409,423,437,450,465,494]
;(async()=>{
 const page=path.resolve(__dirname,'motion.html')
 fs.writeFileSync(page,'<!doctype html><meta charset=utf-8><canvas id="stage"></canvas><script src="../../peixiu/src/rig-dc/rig.js"></script>')
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1600,height:900}})
 p.on('pageerror',e=>console.error(e))
 p.on('console',v=>console.log(v.text().slice(0,290)))
 await p.goto(pathToFileURL(page).href)
 const assets=Object.fromEntries(fs.readdirSync(rig+'/art').map(name=>[name,'data:image/webp;base64,'+fs.readFileSync(rig+'/art/'+name).toString('base64')]))
 await p.evaluate(async({assets,software,full})=>{
   const images={}
   if(software){
     const get=HTMLCanvasElement.prototype.getContext
     HTMLCanvasElement.prototype.getContext=function(t,...args){if(t==='webgl2')return null;return get.call(this,t,...args)}
   }
   await Promise.all(Object.keys(assets).map(async name=>{
     const i=new Image();i.src=assets[name]
     await i.decode();images[name]=await createImageBitmap(i)
   }))
   window.hero=DCModel(images)
   console.log('backend',hero.backend)
   window.cv=document.getElementById('stage')
   window.q=full?1:.55
   cv.width=q*1600;cv.height=q*900
   window.ctx=cv.getContext('2d')
   ctx.scale(q,q)
   window.paint=(n,pass='scene')=>{
     const start=performance.now()
     ctx.clearRect(0,0,1600,900);hero.paint(ctx,n,pass,q)
     return performance.now()-start
   }
 },{assets,software,full})
 const checks=await p.evaluate(()=>{
   let actions=0
   for(const scale of [.2,.55,1]){
     const z=document.createElement('canvas')
     z.width=320;z.height=180
     const c=z.getContext('2d',{willReadFrequently:true})
     c.scale(.2,.2)
     function coverage(n,pass){
       c.clearRect(0,0,1600,900)
       hero.paint(c,n,pass,scale)
       const data=c.getImageData(0,0,320,180).data
       let visible=0
       for(let i=3;i<data.length;i+=4)if(data[i]>210)visible++
       return visible/(320*180)
     }
     for(const n of [105,204.5,296,423]){
       const bg=coverage(n,'back'),fg=coverage(n,'front')
       if(bg<.98||fg<.1||fg>.95)throw Error(JSON.stringify({scale,n,bg,fg}))
       actions++
     }
   }
   return actions
 })
 console.log('background / foreground coverage checks',checks)
 const samples=[]
 for(const n of frames){
  const [ms,data]=await p.evaluate(n=>[paint(n),cv.toDataURL('image/jpeg',.94)],n)
  const contents=Buffer.from(data.split(',')[1],'base64')
  if(process.argv.includes('--keep-all')||id==='hd'&&n===423)fs.writeFileSync(id+'-'+n+'.jpg',contents)
  samples.push({input:await sharp(contents).resize(420,236).toBuffer(),left:420*((samples.length)%3),top:236*Math.floor(samples.length/3)})
 }
 await sharp({create:{width:1260,height:8*236,channels:3,background:'#000'}}).composite(samples).jpeg({quality:93}).toFile(id+'-sheet.jpg')
 const stats=await p.evaluate(async()=>{
   const results={}
   for(let [key,from,to] of [['intro',20,135],['idle',135,254],['attack',255,345],['skill',345,495]]){
     const times=[]
     for(let i=0;i<30;i++){
       await new Promise(resolve=>requestAnimationFrame(resolve))
       times.push(paint(from+(to-from)*i/30))
     }
     times.sort((a,b)=>a-b)
     results[key]={ms:times.reduce((a,b)=>a+b)/times.length,p50:times[15],p90:times[27],peak:times.at(-1)}
   }
   const backend=hero.backend;hero.dispose()
   return {results,backend}
 })
 fs.writeFileSync(id+'-stats.json',JSON.stringify(stats,null,2))
 console.log(stats)
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
