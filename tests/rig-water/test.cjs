'use strict'
const {createCanvas,loadImage}=require('@napi-rs/canvas'),path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const src=path.resolve(__dirname,'../../peixiu/src')
const out=__dirname
const sample=[0,10,20,30,35,41,48,54,63,66,68,70,78,87,142,200,212,235,274,286,290,294,299,305,310,318,324,331,340,352]
async function get(folder,name,portrait=false){
 const dir=path.join(src,folder),assets={}
 for(const f of fs.readdirSync(dir+'/art'))assets[f]=await loadImage(dir+'/art/'+f)
 if(portrait)for(const key of ['water-tide.webp','water-mid.webp','water-late.webp']){
  const img=assets[key],small=createCanvas(Math.ceil(img.width*.6),Math.ceil(img.height*.6))
  small.getContext('2d').drawImage(img,0,0,small.width,small.height)
  assets[key]=small
 }
 const model=new Function('assets',fs.readFileSync(dir+'/rig.js','utf8')+'\nreturn '+name+'(assets)')(assets)
 return model
}
;(async()=>{
 const w=await get('rig-water','CCWater')
 const a=process.argv.includes('actor')?await get('rig-cc','CCActor'):null
 const atlas=createCanvas(1800,1224).getContext('2d'),ctx=createCanvas(800,450).getContext('2d')
 const paint=(n,q=.5)=>{
   ctx.resetTransform()
   ctx.clearRect(0,0,800,450)
   ctx.scale(q,q)
   const nib=a?.nib?.(n)
   w.paint(ctx,n,'back',q,nib)
   w.paint(ctx,n,'rear',q,nib)
   if(a)a.paint(ctx,n,q)
   w.paint(ctx,n,'front',q,nib)
 }
 const label=a?'actor':'water'
 if(process.argv.includes('pictures'))sample.forEach((f,i)=>{
   paint(f)
   atlas.drawImage(ctx.canvas,i%5*360,204*Math.floor(i/5),360,204)
   fs.writeFileSync(out+'/'+label+'-'+f+'.png',ctx.canvas.toBuffer('image/png'))
 })
 if(process.argv.includes('pictures'))fs.writeFileSync(out+'/'+label+'.jpg',atlas.canvas.toBuffer('image/jpeg',96))
 if(process.argv.includes('quick'))return
 // The exact phase at the loop and handoff points must agree to within
 // less than one antialiased edge pixel per channel across the frame.
 const still=n=>{
   paint(n)
   return ctx.getImageData(0,0,800,450).data
 }
 const rest=still(90)
 for(const n of [89.9999,179.9999,180,251.9999,252,359.9999]){
   let sum=0,edge=still(n)
   for(let i=0;i<edge.length;i++)sum+=Math.abs(edge[i]-rest[i])
   console.log(n,'mean delta',sum/rest.length)
   assert(sum/rest.length < 1,'Pose discontinuity at '+n)
 }
 // Check the extra sky required by the portrait camera, with a transparent
 // destination. This catches missing strips at the edges during the pan.
 const tiny=createCanvas(320,188).getContext('2d');tiny.translate(0,8);tiny.scale(.2,.2)
 for(let n=0;n<360;n++){
   tiny.clearRect(0,-40,1600,940)
   w.paint(tiny,n,'back',.2)
   const data=tiny.getImageData(0,0,320,188).data
   for(const i of [0,319,320*187,320*188-1])assert.equal(data[i*4+3],255,n+' missing background at '+i)
 }
 // Portrait assets are decoded at 60%. A crop in source pixels can turn the
 // foreground wave into a hard-edged block under the feet, only on the card.
 const reduced=await get('rig-water','CCWater',true)
 const layer=createCanvas(400,225).getContext('2d');layer.scale(.25,.25)
 const coverage=(model,n)=>{
   layer.clearRect(0,0,1600,900)
   model.paint(layer,n,'front',.25)
   return layer.getImageData(134,135,148,90).data
 }
 for(const n of [53,125,205,212,305,312]){
   const full=coverage(w,n),small=coverage(reduced,n)
   let difference=0
   for(let i=3;i<full.length;i+=4)difference+=Math.abs(full[i]-small[i])
   const delta=4*difference/full.length
   console.log('wave opacity delta',n,delta.toFixed(2))
   assert(delta<6,'Portrait wave crop at frame '+n)
 }
 reduced.dispose()
 const t=performance.now()
 for(let f=0;f<360;f++){
  paint(f,f%2?.2:.45)
  if(f%30===0)ctx.getImageData(0,0,800,450)
 }
 console.log((performance.now()-t)/360,'ms draw')
 w.dispose();a?.dispose()
})().catch(e=>{console.error(e);process.exitCode=1})
