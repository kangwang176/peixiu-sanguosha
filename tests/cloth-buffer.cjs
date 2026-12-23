'use strict';
// Run with node tests/cloth-buffer.cjs. No image decoder or browser required.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'../peixiu/src/rig-cc');
const binding=require(path.join(dir,'bind.json'));
const source=fs.readFileSync(path.join(dir,'material.js'),'utf8');
const [nativeW,nativeH]=binding.size;

// Golden RGBA hashes from the original, unpooled cloth filter. Include both
// the destination and all four channels of each painted island.
const cases=[
 [nativeW,nativeH,'53f3c6705cd338e53b0580aecf412fe092a4d604905d895f3bc84a0e93c2cace'],
 [840,876,'19d8134027e26e98e133a6811cb761a93b9b1def1c3ca5d7b858f8b1ae1acbe2'],
 [701,617,'d75c0d425365be556770e7997ec908bf59f5348ab6d4fc8b6f0b1a5fe463419a']
];
for(const [width,height,expected] of cases){
 const allocations=[];
 class TrackedFloat32Array extends Float32Array{
  constructor(...args){super(...args);allocations.push(this.byteLength)}
 }
 const clothCache=new Function('Float32Array',source+'\nreturn clothCache')(TrackedFloat32Array);
 const hash=createHash('sha256'),sizes=[];
 const ctx={
  drawImage(){},
  getImageData(x,y,w,h){
   const data=new Uint8ClampedArray(w*h*4);
   sizes.push(data.length*Float32Array.BYTES_PER_ELEMENT);
   // A nonuniform synthetic atlas with transparent edges and partial alpha.
   for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
    const u=x+i,v=y+j;
    data[k]=(31*u+v)&255;
    data[k+1]=(u^v)&255;
    data[k+2]=(u+17*v)&255;
    data[k+3]=!i||!j||i===w-1||j===h-1?0:(u+v)%3?255:(u*v)&255;
   }
   return {data,width:w,height:h};
  },
  putImageData(im,x,y){
   hash.update(JSON.stringify([x,y,im.width,im.height]));
   hash.update(im.data);
  }
 };
 clothCache({'cc-actor.webp':{width,height}},()=>({getContext:()=>ctx}),binding);
 const digest=hash.digest('hex');
 const total=a=>a.reduce((sum,n)=>sum+n,0);
 // The original used one premultiplied input and three pairs of filter buffers.
 const before=7*total(sizes),after=total(allocations);
 const mib=n=>(n/1048576).toFixed(2);
 console.log(`${width}x${height} ${digest}  ${allocations.length} Float32Array allocations, ${mib(before)} -> ${mib(after)} MiB`);
 assert.equal(sizes.length,6);
 assert.equal(digest,expected,'cloth RGBA changed');
 assert.equal(allocations.length,3);
 assert.equal(after,3*Math.max(...sizes));
 assert.ok(after<before);
}
