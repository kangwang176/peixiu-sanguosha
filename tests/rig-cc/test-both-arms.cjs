'use strict'
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
;(async()=>{
 const dir=path.resolve(__dirname,'../../peixiu/src/rig-cc')
 const factory=new Function(fs.readFileSync(path.join(dir,'rig.js'),'utf8')+'; return CCActor')()
 const a={}
 for(const id of fs.readdirSync(dir+'/art').filter(k=>k.endsWith('.webp')&&!/^(pose-|hem-|cc-sleeve\.)/.test(k))){
  const p=await loadImage(path.resolve(dir,'art',id))
  const c=createCanvas(p.width,p.height);c.getContext('2d').drawImage(p,0,0);a[id]=c
 }
 const actor=factory(a,createCanvas),ctx=createCanvas(540,540).getContext('2d')
 let ranges={},n=0,prev=null
 const d=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1])
 const track=(k,x,t)=>{const r=ranges[k]??={min:1e6,max:-1e6};assert(Number.isFinite(x));if(x<r.min){r.min=x;r.minAt=t}if(x>r.max){r.max=x;r.maxAt=t}}
 const errors=[]
 for(let u=0;u<=718;u++){
  const t=u/2,k=actor.sample(t)
  const [f,x,y,p,s]=k
  ctx.resetTransform();ctx.clearRect(0,0,540,540);ctx.translate(270,190);ctx.scale(1/(2*s),1/(2*s));ctx.translate(-2*x,-2*y)
  actor.paint(ctx,t,.29)
  const {right:r,far:l}=actor.joints()
  const R=[[r.px,r.py],[r.ex,r.ey],[r.wristX,r.wristY],[r.gx,r.gy]]
  const L=[l.shoulder,l.elbow,l.wrist,l.hand]
  const local=p=>[(p[0]-x)/s,(p[1]-y)/s]
  const check=(name,V)=>{
    for(let j=0;j<3;j++)track(name+'-'+['upper','fore','grip'][j],d(V[j],V[j+1])/s,t)
    const z=ctx.getImageData(0,0,540,540).data
    for(let j=0;j<3;j++){
      const u=local(V[j]),v=local(V[j+1])
      let gap=0,peak=0
      for(let i=1;i<20;i++){
       const X=270+Math.round(u[0]+(v[0]-u[0])*i/20),Y=190+Math.round(u[1]+(v[1]-u[1])*i/20)
       gap=z[(X+540*Y)*4+3]<32?gap+1:0
       peak=Math.max(peak,gap)
      }
      if(peak>1)errors.push({t,name,j,peak})
    }
  }
  check('R',R);check('L',L)
  const tip=actor.nib(t);assert(d([2*r.tx,2*r.ty],tip)<1e-6)
  if(u%2===0){
   const cur=[local(R[3]),local(L[3])]
   const scene=t<90?'entrance':t<180?'idle':t<252?'attack':'skill'
   if(prev)for(let i of [0,1])track(scene+'-'+(i?'L':'R')+'-step',d(cur[i],prev[i]),t)
   prev=cur
  }
  n++
 }
 console.log('samples',n, 'gaps',errors.length,errors.slice(0,4))
 for(const [k,r] of Object.entries(ranges))console.log(k,r.min.toFixed(2), r.max.toFixed(2),r.maxAt)
 fs.writeFileSync(path.join(__dirname,'arm-metrics.json'),JSON.stringify({n,ranges,errors},null,2))
 assert.equal(errors.length,0)
 for(let k of ['L-upper','L-fore','L-grip','R-grip'])assert(ranges[k].max-ranges[k].min<1e-4,k)
 for(let k of ['R-upper','R-fore'])assert(ranges[k].max-ranges[k].min<5,k)
 for(let k of Object.keys(ranges).filter(k=>k.endsWith('step')))assert(ranges[k].max<31,k)
})().catch(e=>{console.error(e);process.exitCode=1})