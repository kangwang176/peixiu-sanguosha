'use strict'
// A bounding box can miss a guillotined arch. Follow one connected component
// from the left bend through the overscan to the neck, also between exposures.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const root=path.resolve(__dirname,'../../peixiu/src/rig-water')
const width=800,height=200,queue=new Int32Array(width*height)
function connected(rgba){
 const seen=new Uint8Array(queue.length)
 const wet=i=>rgba[4*i+3]>=82
 for(let seed=171*width;seed<seen.length;seed++){
   if(seed%width<109||seed%width>256||seen[seed]||!wet(seed))continue
   seen[seed]=1;queue[0]=seed
   let end=1,top=0,neck=false
   function add(k){
     if(!seen[k]&&wet(k)){seen[k]=1;queue[end++]=k}
   }
   for(let j=0;j<end;j++){
     const i=queue[j],x=i%width,y=Math.floor(i/width)
     if(y>156&&x>458&&x<593)neck=true
     if(y<80)top++
     if(neck&&top>500)return true
     if(x>0)add(i-1)
     if(x<width-1)add(i+1)
     if(y>0)add(i-width)
     if(y<height-1)add(i+width)
   }
 }
 return false
}
;(async()=>{
 const assets={},dir=path.join(root,'art')
 for(const file of fs.readdirSync(dir).filter(k=>k.endsWith('.webp')))assets[file]=await loadImage(path.join(dir,file))
 const code=fs.readFileSync(path.join(root,'rig.js'),'utf8').replace('return {paint,dispose','return {buildLayer,pose,raw:()=>plane,paint,dispose')
 const water=new Function(code+';return CCWater')()(assets)
 const c=createCanvas(800,530).getContext('2d')
 let arches=0,hidden=0
 for(let f=180;f<360;f+=.5){
   water.buildLayer(c,water.pose(f,1),true)
   const p=water.raw().getContext('2d').getImageData(0,0,width,height).data
   if(f>=288&&f<=320){
     assert(!p.some(v=>v>0),'crest persisted after the coil dissolved at '+f)
     hidden++
   }else{
     assert(connected(p),'broken upper arch at '+f)
     arches++
   }
 }
 water.dispose()
 console.log({arches,hidden})
})().catch(e=>{console.error(e);process.exitCode=1})
