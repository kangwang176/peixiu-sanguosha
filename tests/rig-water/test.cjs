'use strict'
const {createCanvas,loadImage}=require('@napi-rs/canvas'),path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const src=path.resolve(__dirname,'../../peixiu/src')
const installTileScale=new Function(fs.readFileSync(path.join(src,'limited-rigs.js'),'utf8')+'\nreturn installTileScale')()
const out=__dirname
const sample=[0,10,20,30,35,41,48,54,63,66,68,70,78,87,142,200,212,235,274,286,290,294,299,305,310,318,324,331,340,352]
async function get(folder,name,portrait=false,trackNib){
 const dir=path.join(src,folder),assets={},index={}
 for(const file of fs.readdirSync(dir+'/art')){
  if(!file.endsWith('.webp')||/^(hem-|pose-|cc-sleeve\.)/.test(file))continue
  const img=await loadImage(path.join(dir,'art',file))
  index[file]=[0,0,img.width,img.height]
  const k=/^(fx|tide)-/.test(file)?.5:/^water-(tide|mid|late)\.webp$/.test(file)?.6:1
  if(portrait&&k<1){
   const small=createCanvas(Math.ceil(img.width*k),Math.ceil(img.height*k))
   small.getContext('2d').drawImage(img,0,0,small.width,small.height)
   assets[file]=small
  }else assets[file]=img
 }
 if(portrait)installTileScale(assets,index)
 const factory=new Function(fs.readFileSync(dir+'/rig.js','utf8')+'\nreturn '+name)()
 return factory(assets,name==='CCWater'?trackNib:createCanvas)
}
;(async()=>{
 const a=process.argv.includes('actor')?await get('rig-cc','CCActor'):null
 const w=await get('rig-water','CCWater',false,a?.nib)
 const atlas=createCanvas(1800,1224).getContext('2d'),ctx=createCanvas(800,450).getContext('2d')
 const paint=(n,q=.5)=>{
   ctx.resetTransform()
   ctx.clearRect(0,0,800,450)
   ctx.scale(q,q)
   const nib=a?.nib?.(n)
   w.paint(ctx,n,'back',q,nib)
   const breaker=()=>w.paint(ctx,n,'rear',q,nib)
   if(a)a.paint(ctx,n,q,breaker)
   else breaker()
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
 // Portrait wave textures decode at 60% and spray/effect atlases at 50%.
 // Incorrect source rectangles can create hard edges only on the card.
 const reduced=await get('rig-water','CCWater',true,a?.nib)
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
