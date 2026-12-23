'use strict';
// Optional. Compare two source trees through the same software renderer.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const dir='peixiu/src/rig-cc/',base=process.argv[2];
assert(base,'Pass the directory of the previous checkout as the first argument');
const hash=buf=>createHash('sha256').update(buf).digest('hex');
async function read(folder){
 const bits={};
 for(const file of fs.readdirSync(path.join(folder,dir,'art')).filter(f=>f.endsWith('.webp')&&!/^(pose-|hem-|cc-sleeve\.)/.test(f))){
  const image=await loadImage(path.join(folder,dir,'art',file));
  const cv=createCanvas(image.width,image.height);
  cv.getContext('2d').drawImage(image,0,0);bits[file]=cv;
 }
 const code=fs.readFileSync(path.join(folder,dir,'rig.js'),'utf8');
 const CCActor=new Function(code+';return CCActor')();
 const actor=CCActor(bits,createCanvas);
 const target=createCanvas(1600,900),ctx=target.getContext('2d');
 const frames={};
 for(const f of Array.from({length:360},(_,t)=>t)){
  ctx.resetTransform();ctx.clearRect(0,0,1600,900);
  actor.paint(ctx,f,1);
  frames[f]=hash(ctx.getImageData(0,0,1600,900).data)
 }
 actor.dispose();return frames
}
(async()=>{
 const a=await read(base),b=await read('.');
 assert.deepEqual(a,b);
 const distinct=new Set(Object.values(a)).size;
 console.log('Distinct poses',distinct);
 assert(Object.keys(a).length===360&&distinct>=320);
 for(const t of [180,251,252,359])assert.equal(a[t],a[90]);
 fs.mkdirSync('reports',{recursive:true});
 fs.writeFileSync('reports/cloth-frames.json',JSON.stringify(a,null,2));
 console.log('PASS 360 full actor frames, 1600 x 900, exact RGBA equality across 4 actions')
})().catch(e=>{console.error(e);process.exitCode=1})