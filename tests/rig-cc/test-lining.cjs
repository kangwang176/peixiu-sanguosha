'use strict'
const {createCanvas,loadImage}=require('@napi-rs/canvas'), fs=require('fs'),assert=require('assert/strict')
const dir=require('node:path').resolve(__dirname,'../../peixiu/src/rig-cc')
const quick=process.argv.includes('--quick')
const w=260,h=236,M=4
const c=createCanvas(w,h).getContext('2d')
const results=[]
;(async()=>{
 const files={}
 for(const f of fs.readdirSync(dir+'/art').filter(f=>f.endsWith('.webp')&&!/^(hem|pose)/.test(f))){
  const p=await loadImage(fs.readFileSync(dir+'/art/'+f))
  const a=createCanvas(p.width,p.height)
  a.getContext('2d').drawImage(p,0,0);files[f]=a
 }
 const code=fs.readFileSync(dir+'/rig.js','utf8').replace('near.sleeve(c,{...right,drag},quality,socket)','c.clearRect(-1e4,-1e4,2e4,2e4);c.resetTransform();c.scale(4/s,4/s);c.translate(32*s-px,12*s-py);near.sleeve(c,{...right,drag},quality,socket)').replace('near.forearm(c,right)','c.restore();return')
 assert(code.includes('32*s-px')&&code.includes('c.restore();return'))
 const r=new Function(code+';return CCActor')()(files,createCanvas)
 const times=quick?[0,9,16,24,31,38,47,61,90,126,135,195,197,198,199,200,201,206,208,290,302]:Array.from({length:360},(_,i)=>i)
 const weight=(k,alpha)=>alpha[k*4+3]
 for(const i of times){
   r.paint(c,i,1)
   const d=c.getImageData(0,0,w,h).data
   const marked=new Uint8Array(w*h)
   const spots=[]
   for(let k=0;k<w*h;k++){
    if(marked[k]||weight(k,d)>88) continue
    const q=[k];let edge=false,minX=w,minY=h,maxX=0,maxY=0
    marked[k]=1
    for(let m=0;m<q.length;m++){
     const p=q[m],x=p%w,y=p/w|0
     if(x===0||y===0||x===w-1||y===h-1)edge=true
     minX=Math.min(x,minX);minY=Math.min(y,minY);maxX=Math.max(x,maxX);maxY=Math.max(y,maxY)
     for(let j of [p-w,p+w,p-1,p+1]){
       if(j<0||j>=w*h||marked[j]||weight(j,d)>88)continue
       marked[j]=1;q.push(j)
     }
    }
    // Stay in the garment. Exclude the open space around the hair beside the collar.
    if(!edge && (minX/M-32 < 6 || minY/M-12 >= 7) && q.length>=4)spots.push([q.length,minX/M-32,minY/M-12,maxX/M-32,maxY/M-12])
   }
   if(spots.length)results.push({i,spots})
 }
 console.log('Pose count',times.length,'enclosed gaps >=4 px at 4x',results.length,JSON.stringify(results.slice(0,8)))
 if(!quick){

  fs.writeFileSync(__dirname+'/lining-report.json',JSON.stringify({frames:times.length,scale:M,region:{left:-32,right:33,top:-12,bottom:47,excludeHair:{xFrom:6,yBelow:7}},alphaMax:88,connectedPixels:4,results},null,2))
  assert.deepEqual(results,[])
 }
})().catch(e=>{console.error(e);process.exitCode=1})
