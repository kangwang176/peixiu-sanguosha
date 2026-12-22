'use strict'
// Regress the original idle defect without including the actor, shore or
// particles. Count distinct exposures, inspect seam registration and check
// that the bend continues to acquire new detail during the idle cycle.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
;(async()=>{
 const root=path.resolve(__dirname,'../../peixiu/src/rig-water'),assets={}
 for(const name of fs.readdirSync(path.join(root,'art')).filter(s=>s.endsWith('.webp'))){
   assets[name]=await loadImage(path.join(root,'art',name))
 }
 const rig=fs.readFileSync(path.join(root,'rig.js'),'utf8').replace('return {paint,dispose','return {pose,coil,paint,dispose')
 const w=new Function(rig+'\nreturn CCWater')()(assets)
 const t=createCanvas(800,450),c=t.getContext('2d')
 function shot(f){
   c.clearRect(0,0,800,450);const s=w.pose(f,1);w.coil(c,s,false);w.coil(c,s,true)
   return c.getImageData(0,0,800,450).data
 }
 let last,loop=null
 const records=[]
 function diff(left,right,x,y,w,h){
   let sum=0
   for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
     const k=4*(j*800+i)
     sum+=Math.abs(left[k+1]*left[k+3]-right[k+1]*right[k+3])/255
   }
   return +(sum/(w*h)).toFixed(3)
 }
 const roi=[168,88,63,71]
 for(let f=90;f<=180;f++){
    const d=shot(f)
    if(!loop)loop=d
    if(last){
      const bend=diff(d,last,...roi)
      assert(bend>.65,'idle bend stuck '+f)
      records.push({frame:f,change:bend})
    }
    let sumx=0,sum=0
    for(let x=470;x<606;x++)for(let y=129;y<175;y++){
      const i=4*(y*800+x)
      const wt=d[i+3]/255
      sum+=wt;sumx+=wt*x
    }
    const center=sumx/sum
    assert(sum>750&&center>510&&center<589,'missing jaw '+f)
    if(f===180)assert(diff(d,loop,0,0,800,450)<.03,'idle reset')
    last=d
 }
 // Sample the muzzle on each side of the actor separately. A composite
 // alone can hide a double exposure or a jaw drawn behind the hair.
 function area(f,front,x,y,width,height){
   c.clearRect(0,0,800,450)
   w.coil(c,w.pose(f,1),front)
   const pixels=c.getImageData(x,y,width,height).data
   let sum=0
   for(let p=3;p<pixels.length;p+=4)sum+=pixels[p]
   return sum/255
 }
 assert(area(65,false,410,170,28,42)<10,'two snouts on the entrance cut')
 // The small warm crescent at the chin used to be completely transparent
 // even though the total area of the blue mouth was above the threshold.
 for(const [f,x,y] of [
   [90,556,184],[191,572,182],[197,576,154],[205,501,225],
   [228,454,212],[230,456,211],[233,470,214],[235,462,218],[244,557,186]
 ]){
   assert(area(f,true,x-3,y-3,7,7)>26,'lower fang missing at '+f)
   assert(area(f,false,x-3,y-3,7,7)<1,'lower fang behind actor at '+f)
 }
 for(const [f,x,y,width,height,minimum] of [
   [66,395,148,45,64,1500],[137,480,87,31,51,350],[191,485,83,47,52,900],
   [205,392,74,41,45,750],[226,440,133,35,31,760],[228,440,133,35,31,670]
 ]){
   assert(area(f,true,x,y,width,height)>minimum,'clipped dragon muzzle at '+f)
   assert(area(f,false,x,y,width,height)<1,'muzzle behind hair at '+f)
 }
 const sheetBytes=Object.keys(assets).filter(f=>/^fx-curve/.test(f)).map(f=>assets[f].width*assets[f].height*4).reduce((a,b)=>a+b)
 const stats={pairs:records.length,minimum:Math.min(...records.map(r=>r.change)),median:records.map(r=>r.change).sort((a,b)=>a-b)[45],sheetBytes}
 console.log(JSON.stringify(stats))
 w.dispose()
})().catch(e=>{console.error(e);process.exitCode=1})
