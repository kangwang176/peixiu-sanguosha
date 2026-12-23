'use strict'
// Pack only supported scanline runs. Each is inset in a guard band for
// mobile decoders. No frame of the landscape, face or player UI is packed.
const {separate,map,qa,dst}=require('./current.cjs')
const fs=require('fs'),sharp=require('sharp'),path=require('path')
const {min,max,ceil,round,floor,abs}=Math
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
const keys=[...range(54,86),...range(90,177),...new Set(map.slice(191,245))]
const width=1760,band=32,step=band+4,rows=48
const table={},sheets=[]
let x=0,y=0,k=0,page=Buffer.alloc(width*step*rows*4),count=0,previous,last
const pending=[]
async function flush(){
  const height=min(y+step,rows*step)
  const id=k++
  const name='fx-curve'+id+'.webp'
  const img=page
  const processSheet=async()=>{
   const {size}=await sharp(img.subarray(0,height*width*4),{raw:{width,height,channels:4}}).webp({quality:82,alphaQuality:60,effort:5,smartSubsample:true}).toFile(path.join(dst,name))
   console.log(name, size, height)
   sheets[id]={name,size,height}
  }
  pending.push(processSheet())
  page=Buffer.alloc(width*step*rows*4);x=0;y=0
}
function similar(a,b){
 if(!a||!b)return false
 let v=0,m=0
 for(let j=1;j<a.length;j+=12){
   if(a[j+2]+b[j+2]<35)continue
   const col=abs(a[j]*a[j+2]-b[j]*b[j+2])/255
   v+=min(80,col);m++
 }
 return m&&v/m<3.5
}
async function bake(){
 for(const n of keys){
   const raw=await separate(n)
   if(n===last+1&&similar(previous,raw)){table[n]=last;continue}
   last=n;previous=raw;count++
   const arr=table[n]=[]
   for(let j=3;j<raw.length;j+=4)raw[j]=round(raw[j]/17)*17
   for(let row=0;row<448;row+=band){
     let start=-1,end=-1
     for(let i=64;i<800;i+=4){
       let sum=0
       if(i<764)for(let y1=row;y1<row+band;y1++){
         const z=(y1*800+i)*4
         sum+=raw[z+3]+raw[z+7]+raw[z+11]+raw[z+15]
       }
       if(sum>590){
         if(start<0)start=i
         end=i+4
       }
       if(start<0||i<end+44&&i!==796)continue
       const left=start-4,w=end-left+4
       if(x+w+4>width){x=0;y+=step}
       if(y>=rows*step)await flush()
       for(let j=-2;j<band+2;j++){
         if(row+j<0)continue
         const u=(800*(row+j)+left-2)*4
         raw.copy(page,4*((y+j+2)*width+x),u,u+4*(w+4))
       }
       arr.push(k,x+2,y+2,left,row,w)
       x+=w+4;start=-1
     }
   }
   if(n%15===0)console.log('exposure',n,'unique',count)
 }
 await flush();await Promise.all(pending)
 const hdr={table,sheets,keys,attack:map.slice(191,245)}
 fs.writeFileSync(path.resolve(qa,'table.json'),JSON.stringify(hdr))
 // Keep the bake and the renderer in sync even when the run packing changes.
 const file=path.join(dst,'..','rig.js'),src=fs.readFileSync(file,'utf8')
 const poses=/^ const plates=\{.*\},attackExposures=\[.*\]$/m
 const names=/^ const textures=\[.*\](?=\.map\(name=>assets\[name\]\))/m
 if(!poses.test(src)||!names.test(src))throw Error('Missing water atlas index in rig.js')
 const packed=src.replace(poses,' const plates='+JSON.stringify(table)+',attackExposures='+JSON.stringify(hdr.attack))
  .replace(names,' const textures='+JSON.stringify(sheets.map(s=>s.name)))
 if(packed!==src)fs.writeFileSync(file,packed)
 console.log('plates',count,'bytes',sheets.reduce((v,a)=>v+a.size,0),'pixels',sheets.reduce((v,a)=>v+a.height*width,0))
}
bake().catch(e=>{console.error(e);process.exitCode=1})
