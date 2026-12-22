'use strict'
// Validate the shipped brush track against the full four-action authoring
// project when present. A clone without the original inputs can still check
// the exported poses, crossing silhouette and runtime interpolation directly.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../../peixiu/src/rig-cc')
const original=path.resolve(__dirname,'../../../PeiXiu-Jade/four-actions/dragon')
const code=fs.readFileSync(path.join(root,'rig.js'),'utf8')
const pieces=require(path.join(root,'bind.json'))
const keys=require(path.join(root,'keys.json'))
const factory=new Function(code+';return CCActor')()
const rig=factory({'cc-actor.webp':{width:pieces.size[0],height:pieces.size[1]}})
// Check the untouched reference keys separately from the posed brush arc.
const referenceNib=f=>rig.sourcePose(f).slice(15,17).map(q=>q*2)
for(const k of keys){
  assert.equal(k.length,k[0]<67?89:27)
  assert.ok(k.every(Number.isFinite))
  const [x,y]=referenceNib(k[0])
  assert.ok(Math.hypot(.5*x-k[15],.5*y-k[16])<.01,'mismatched prop at '+k[0])
}
const expected=[[15,431,298],[25,509,195],[31,405,253],[32,311,164],[33,240,124]]
for(const [f,x,y] of expected)assert.deepEqual(referenceNib(f),[2*x,2*y])
if(fs.existsSync(path.join(original,'src/write-arm.cjs'))){
  const {tip}=require(path.join(original,'src/write-arm.cjs'))
  const {pose}=require(path.join(original,'src/brush.cjs'))
  for(const [lo,hi] of [[2,66],[70,89],[180,251],[252,359]]){
    let peak=0
    for(let f=lo;f<=hi;f++){
      const [u,v]=f<=66?pose(f+20).slice(-2):tip(f)
      const [x,y]=referenceNib(f)
      peak=Math.max(peak,Math.hypot(.5*x-u,.5*y-v))
    }
    assert.ok(peak<.01,'track diverges from four-actions at '+lo+'..'+hi)
    console.log({lo,hi,peak})
  }
}
console.log('Verified '+keys.length+' pose and prop keys.')

let changed=0,peak=0
for(const k of keys){
 const f=k[0], [x,y]=rig.nib(f)
 const delta=Math.hypot(x/2-k[15],y/2-k[16])
 if(delta>.01){
   changed++
   assert(f<36||(f>35&&f<66)||(f>187&&f<211)||(f>280&&f<310)||(f>320&&f<332),'unplanned prop change '+f)
 }
}
for(let i=1;i<1440;i++){
 const [x,y]=rig.nib(i*.25), [u,v]=rig.nib((i-1)*.25)
 assert(Number.isFinite(x+y));peak=Math.max(peak,Math.hypot(x-u,y-v))
}
assert(peak<28,'nib teleported')
assert.equal(changed,129)
rig.dispose()
console.log({changed,peak})
