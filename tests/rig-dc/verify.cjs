'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const rig=path.resolve(__dirname,'../../peixiu/src/rig-dc')
const stride=require(path.resolve(__dirname,'../../../PeiXiu-Jade/dingchuan-long-v41/src/stride.cjs'))
const source=fs.readFileSync(path.join(rig,'rig.js'),'utf8')
assert.doesNotMatch(source,/mp4|gif|avc1|\.webm|fetch\(|\.play\(|VideoDecoder|\.m4v|data:image|\.apng/i)
const dc=new Function('Path2D','document',source+'\nreturn DCModel')(require('@napi-rs/canvas').Path2D,{createElement:()=>require('@napi-rs/canvas').createCanvas(1,1)})
const model=dc({})
let anchors=0,errors=0,maxDeviation=0
for(let i=0;i<990;i++){
 const n=i*.5
 const expected=stride.resolve(n/30).joints,got=model.pose(n)
 for(const name in expected){
   const [x,y]=got[name],[a,b]=expected[name]
   const d=Math.hypot(x-a,y-b)
   maxDeviation=Math.max(d,maxDeviation)
   if(!(d<1e-6)){errors++;console.error('joint',n,name,d)}
   anchors++
 }
}
model.dispose()
assert.equal(errors,0)
const sharp=require('sharp'),art=path.join(rig,'art')
;(async()=>{
 const textures=fs.readdirSync(art)
 let raw=0,webp=0
 for(const texture of textures){
   const filename=path.join(art,texture)
   const {width,height,pages}=await sharp(filename).metadata()
   assert.equal(pages??1,1)
   raw+=width*height*4
   webp+=fs.statSync(filename).size
 }
 assert.ok(webp<1_000_000)
 console.log(JSON.stringify({anchors,maxDeviation,raw,webp,textures:textures.length}))
})().catch(e=>{console.error(e);process.exitCode=1})
