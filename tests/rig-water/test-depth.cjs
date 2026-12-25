'use strict'
// Reconstruct the original isolated water plane from the two depth passes.
// Also test the actual brush and hand silhouettes at the high-speed crossing.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const src=path.resolve(__dirname,'../../peixiu/src')
const read=f=>fs.readFileSync(path.join(src,f),'utf8')
const board=()=>createCanvas(800,450).getContext('2d')
const install=new Function(read('limited-rigs.js')+';return installTileScale')()
async function assets(name,reduced){
 const dir=path.join(src,name,'art'),images={},index={}
 for(const key of fs.readdirSync(dir).filter(k=>k.endsWith('.webp')&&!/^(hem-|pose-|cc-sleeve\.)/.test(k))){
   const img=await loadImage(path.join(dir,key))
   index[key]=[0,0,img.width,img.height]
   const scale=!reduced?1:key==='cc-actor.webp'?.75:/^(fx|tide)-/.test(key)?.5:1
   const c=createCanvas(Math.ceil(img.width*scale),Math.ceil(img.height*scale))
   c.getContext('2d').drawImage(img,0,0,c.width,c.height)
   images[key]=c
 }
 if(reduced)install(images,index)
 return images
}
async function check(reduced,over=false){
 const water=read('rig-water/rig.js').replace('return {paint,dispose','return {pose,coil,raw:()=>plane,paint,dispose')
 const actor=read('rig-cc/rig.js').replace('near.palm(c,right)','near.palm(c,right);report(near,right)')
 const palm=board(),scene=board(),near=board(),far=board(),whole=board()
 const capture=(arm,state)=>{arm.rod(palm,state);arm.palm(palm,state)}
 const player=new Function('report',actor+';return CCActor')(capture)(await assets('rig-cc',reduced),createCanvas)
 const dragon=new Function(water+';return CCWater')()(await assets('rig-water',reduced),player.nib)
 scene.scale(.5,.5)
 const frames=[]
 for(let f=0;f<360;f++){
   frames.push(f)
   if(f>=34&&f<38||f>=196&&f<205)for(let k=1;k<8;k++)frames.push(f+k/8)
 }
 const pixels=c=>c.getImageData(0,0,800,450).data
 let largest=0,holes=0,doubled=0,palmCount=0,scrollCount=0
 for(const f of frames){
   const s=dragon.pose(f,1)
   for(const c of [palm,near,far,whole])c.clearRect(0,0,800,450)
   scene.clearRect(0,0,1600,900)
   player.paint(scene,f,reduced?.3:1)
   dragon.coil(far,s,false,over);dragon.coil(near,s,true,over)
   if(s.show>=.001&&f>=34){
     whole.globalAlpha=s.show
     whole.drawImage(dragon.raw(),0,450-dragon.raw().height)
   }
   const fg=pixels(near),bg=pixels(far),src=pixels(whole),p=pixels(palm)
   let overlap=0
   for(let i=3;i<src.length;i+=4){
     if(fg[i]&&bg[i])doubled++
     if(Math.abs(fg[i]+bg[i]-src[i])>1)holes++
     if(p[i])palmCount++
     overlap+=p[i]*fg[i]
   }
   largest=Math.max(largest,overlap/65025)
   // The attacking jaw must traverse the scroll hand, not pass behind it.
   if(Number.isInteger(f)&&f>=221&&f<=230){
     const [x,y]=player.joints().far.hand
     if(fg[4*(Math.round(y)*800+Math.round(x))+3]>180)scrollCount++
   }
 }
 console.log({reduced,over,samples:frames.length,largest,holes,doubled,scrollCount,palmCount})
 assert(palmCount>100000,'writing hand mask missing')
 assert(largest<.5,'foreground arc cuts across brush or hand')
 assert(scrollCount>=8,'jaw hidden by scroll hand')
 assert.equal(holes,0,'water missing at depth boundary')
 assert.equal(doubled,0,'two depths visible at the same pixel')
 dragon.dispose();player.dispose()
}
;(async()=>{await check(false);await check(true);await check(true,true)})().catch(e=>{console.error(e);process.exitCode=1})
