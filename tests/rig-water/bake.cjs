'use strict'
// Compile the separated parts from the supplied source artwork. No filmed frame
// or partial animation is exported; all deformation, motion and compositing
// live in rig.js. Run from any cwd with node tests/rig-water/bake.cjs.
const fs=require('node:fs'), path=require('node:path'), sharp=require('sharp')
const {createCanvas,loadImage,Path2D,ImageData}=require('@napi-rs/canvas')
const root=path.resolve(__dirname,'../../../PeiXiu-Jade/four-actions/dragon'),dest=path.resolve(__dirname,'../../peixiu/src/rig-water/art')
fs.mkdirSync(dest,{recursive:true})
process.chdir(root)
const {min,max,sin,cos,floor,round,PI,abs}=Math
const source=n=>'work/ref/'+('00'+n).slice(-3)+'.png'
const ctx=(w,h)=>createCanvas(w,h).getContext('2d')
const sat=x=>min(1,max(0,x)),ease=x=>(x=sat(x),x*x*(3-2*x)),sm=(a,b,x)=>ease((x-a)/(b-a))
async function save(name,c,q=94){
 const info=await sharp(c.canvas.toBuffer('image/png')).webp({quality:q,effort:6,alphaQuality:94,smartSubsample:true}).toFile(path.join(dest,'water-'+name+'.webp'))
 console.log(name,info.size)
}
async function mask(n,x,y,w,h,d,file){
 const image=await loadImage(source(n))
 const c=ctx(w,h);c.save()
 c.scale(.25,.25);c.clip(new Path2D(d))
 c.drawImage(image,-x*4,-y*4,3200,1800)
 c.restore()
 await save(file,c,98)
}
async function heads(){
 // Select profile plates for four separate skeletal attachments.
 const crown='M79 410 Q76 361 103 326 Q119 310 174 327 Q214 305 262 307 Q316 285 383 224 L558 344 Q620 345 689 297 Q637 351 591 367 Q677 350 674 368 Q646 423 507 459 L395 499 L340 434 L296 476 Q276 495 252 474 L223 464 L230 483 L190 449 L142 451 L127 442 Q106 442 137 501 Q86 463 79 410Z'
 const jaw='M169 418 L248 419 L305 417 L394 405 L480 425 Q587 463 693 358 Q621 442 557 450 Q475 497 629 509 Q469 502 500 540 L483 533 Q429 527 424 569 Q452 545 537 556 Q496 584 460 572 Q381 627 401 715 L458 700 L416 728 Q405 793 378 827 L350 800 Q247 808 241 725 L223 581 L249 655 Q268 638 225 555 L182 467Z'
 const mane='M185 350 Q300 310 318 265 Q376 123 502 73 Q546 62 560 94 Q473 79 423 156 Q549 15 579 136 Q607 114 626 102 Q665 195 632 236 L692 214 Q656 234 584 327 Q685 264 665 304 Q594 378 489 395 Q662 364 675 329 Q650 425 516 443 Q413 437 364 385Z'
 const lateral='M72 243 L145 232 Q88 181 120 88 L129 146 Q205 -98 413 206 Q445 235 532 255 L572 252 Q591 274 620 279 Q682 240 698 341 L680 412 Q674 368 651 366 L583 468 L630 425 L645 398 Q676 431 641 478 Q658 508 611 553 L618 526 L498 553 L537 522 L436 489 L354 488 L322 458 L282 458 L271 437 L170 427 Q89 363 72 243 Z'
 await mask(122,470,0,195,215,crown,'fang')
 await mask(122,470,0,195,215,mane,'crest')
 await mask(122,470,0,195,215,jaw,'jaw')
 await mask(76,307,0,189,150,lateral,'profile')
}
async function background(){
 // The clean upper sky is a separate moving depth plane. Crop before
 // the first appearance of the actor, and inside all ornamental corners.
 const sky=ctx(730,385)
 sky.drawImage(await loadImage("work/clean/020.png"),35,12,730,385,0,0,730,385)
 await save("sky",sky,81)
 for(const [name,w] of [['mid',1104],['late',1408]]){
  const base=await loadImage('assets/valley-'+name+'.png'),c=ctx(w,round(w*9/16))
  c.drawImage(base,0,0,w,c.canvas.height)
  // The original cliff, sky and tower are the outer banks; fill the moving
  // actor's footprint with the clean valley. No character pixels in the map.
  const p=ctx(800,450)
  p.drawImage(await loadImage(name==='late'?source(179):'work/clean/050.png'),0,0)
  if(name==='late'){
   const tower=await loadImage('work/clean/109.png')
   p.save()
   for(let y=0;y<78;y++){
     p.globalAlpha=sm(78,53,y)
     p.drawImage(tower,654,y,146,1,654,y,146,1)
   }
   p.restore()
  }
  const im=p.getImageData(0,0,800,450),d=im.data
  for(let y=0;y<450;y++)for(let x=0;x<800;x++){
    const z=sm(0,20,min(x-10,789-x,y-8,441-y))
    const sky=name==='late'?max(sm(230,153,x)*sm(229,173,y),sm(141,96,x)*sm(287,252,y),sm(603,690,x)*sm(342,192,y),sm(64,11,y)*sm(407,293,x),sm(59,12,y)*sm(472,553,x),sm(252,150,x)*sm(136,38,y))
       :max(sm(305,151,x)*sm(381,260,y),sm(648,743,x),sm(73,8,y)*sm(326,252,x))
    d[4*(x+y*800)+3]=round(245*sky*z)
  }
  p.putImageData(im,0,0)
  c.save();c.scale(w/800,c.canvas.height/450);c.drawImage(p.canvas,0,0);c.restore()
  await save(name,c,name==='late'?85:81)
 }
}
// Derive static materials from the final shoot, in 800 x 450 coordinates.
// The upper curve uses the same repaired pixels as the approved composite.
async function arcMaterial(){
 const c=ctx(800,450)
 c.drawImage(await loadImage(source(109)),0,0)
 const src=require(path.join(root,'src/upper-arc.cjs'))(c.getImageData(0,0,800,450).data,109).clean
 const points=[[227,167,57],[208,148,51],[199,120,56],[206,91,58],[219,74,59],[243,54,58],[268,42,50],[297,34,47],[332,25,45],[365,20,44],[406,15,43],[458,17,42],[503,26,51],[528,42,66]]
 const tex=ctx(512,96),im=tex.createImageData(512,96),o=im.data
 for(let x=0;x<256;x++){
   const u=x/256*(points.length-1),i=floor(u),k=u-i
   const [x0,y0,r]=points[i].map((p,j)=>p+(points[i+1][j]-p)*k)
   const a=points[max(i-1,0)],b=points[min(points.length-1,i+2)],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
   for(let y=0;y<96;y++){
     const h=(y-48)/64,ix=round(x0+h*r*dy/d),iy=round(y0-h*r*dx/d)
     const j=4*(ix+800*abs(iy)),l=4*(x+512*y)
     const wet=sm(13,43,src[j+2]-src[j])
     const m=sm(.68,.26,abs(h))*(.11+.89*wet)
     o[l]=src[j];o[l+1]=src[j+1];o[l+2]=src[j+2];o[l+3]=255*m
     for(let k=0;k<4;k++)o[l+1024+k]=o[l+k]
   }
 }
 tex.putImageData(im,0,0);await save('arch',tex,96)
}
async function cast(){
 // A flying glass bead with its own tail and the ragged edge of a jet.
 const plate=await loadImage(source(197)),c=ctx(264,108)
 c.drawImage(plate,0,0)
 c.clearRect(166,0,100,108)
 c.drawImage(plate,211,85,57,35,179,10,57,35)
 const im=c.getImageData(0,0,264,108),p=im.data
 for(let y=0;y<108;y++)for(let x=0;x<264;x++){
   const j=(y*264+x)*4,b=p[j+2],r=p[j],g=p[j+1]
   const wet=sm(12,47,b-r)*sm(0,33,g-r)
   const bead=x>=166
   const a=bead?sm(0,3,min(x-180,236-x,y-10,44-y))*sm(1.1,.78,Math.hypot((x-196)/21,(y-26-(x-196)*.25)/16))
      :sm(0,12,min(x,y,166-x,108-y))
   p[j+3]=255*a*max(wet,sm(206,244,g))
 }
 c.putImageData(im,0,0);await save('jet',c,95)
 // A single painted impact plate under an animated perspective push.
 await sharp('assets/impact.png').resize(922).webp({quality:80,effort:6}).toFile(path.join(dest,'water-impact.webp'))
}
async function crest(){
 const water=await loadImage(source(0))
 const c=ctx(800,294)
 c.save()
 c.translate(0,-210)
 // Upper outline rides behind the heel; two crests lap over the lower hem.
 c.clip(new Path2D('M0 289 L31 317 Q113 378 175 381 Q158 353 190 343 L185 351 Q186 334 201 328 Q237 308 312 321 Q367 330 404 364 Q461 391 508 395 L560 418 Q575 426 611 413 Q587 439 642 439 Q741 433 800 415 V450 H0Z'))
 c.drawImage(water,0,0);c.restore()
 // Isolate a splash over the base of the rolling wave. The arcing strand
 // is transparent on either side and composited above the shoe.
 c.save();c.translate(0,-210)
 c.clip(new Path2D('M188 246 Q159 224 154 237 Q154 277 220 338 L212 342 Q148 291 146 236 Q154 209 188 246 M236 325 C209 239 348 279 370 354 L347 340 C321 279 230 266 239 322Z M485 391 C520 366 634 387 545 399 C584 387 514 376 485 391'))
 c.globalAlpha=.83
 c.drawImage(water,0,0);c.restore()
 const im=c.getImageData(0,0,800,294),a=im.data
 for(let y=0;y<240;y++)for(let x=0;x<800;x++){
  const i=(x+y*800)*4
  // Eliminate the corners of the sample frame.
  if(y>210&&x<28){const j=(36+y*800)*4;for(let k=0;k<4;k++)a[i+k]=a[j+k]}
  if(y>212&&x>770){const j=(763+y*800)*4;for(let k=0;k<4;k++)a[i+k]=a[j+k]}
  if(x>536&&x<730&&y>197){
    const weight=sm(536,626,x)*sm(730,635,x)
    const l=(694+floor(29*(x-536)/194)+y*800)*4
    for(let k=0;k<4;k++)a[i+k]=round((1-weight)*a[i+k]+weight*a[l+k])
  }
 }
 // Extrude a continuous underside so that receding foam never shows a
 // straight lower edge. Dilate a few pixels only in the opaque lower sea.
 for(let x=0;x<800;x++){
  for(let y=236;y<294;y++){
    const h=y-235
    const j=(x+800*235)*4,i=(x+800*y)*4
    const l=(max(10,min(490,x-round(2*h)))+800*(179+h))*4,z=sm(0,10,h)*a[l+3]/255*sm(562,480,x)
    for(let k=0;k<3;k++)a[i+k]=round(((1-z)*a[j+k]+z*a[l+k])*(1-.31*sm(235,262,y)))
    a[i+3]=255
  }
 }
 c.putImageData(im,0,0)
 await save('tide',c,94)
}

// Arc-length material maps from an unobscured section of the photographed water.
// Core, spray and highlight bands share UV coordinates; the first/last 30 columns
// overlap so u can run forward forever around the spine.
async function material(n,f,k){
 const img=await loadImage(source(n)),c=ctx(800,450);c.drawImage(img,0,0)
 const a=c.getImageData(0,0,800,450).data,w=256,h=96
 const b=ctx(2*w,h),im=b.createImageData(2*w,h),d=im.data
 const curve=x=>{
  let j=0;while(j<k.length-2&&x>k[j+1][0])j++
  const [u,v]=[k[j],k[j+1]]
  return [1,2].map(i=>u[i]+(v[i]-u[i])*sat((x-u[0])/(v[0]-u[0])))
 }
 const fetch=(x,t)=>{
   const [mid,radius]=curve(x)
   const y=mid+radius*t,j=4*(x+800*floor(y)),m=y-floor(y)
   let [r,g,b]=[0,1,2].map(i=>(1-m)*a[j+i]+m*a[j+3200+i])
   let wet=sm(12,27,b-r)*sm(-2,13,g-r)
   const core=sm(1.04,.76,abs(t))
   // Prevent deep-blue glints from punching holes in the inner half of the ribbon.
   const cover=max(core,wet*sm(1.55,1.12,abs(t)))
   const v=.23*r+.56*g+.21*b
   const s=sm(11,37,b-r)*sm(-9,10,g-r)
   return [r*s+(v*.73)*(1-s),g*s+v*1.04*(1-s),b*s+(v*1.24+9)*(1-s),cover]
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=(y-48)/30, j=(x+(w*2)*y)*4
  const left=fetch(275+x,t),right=x<32?fetch(531+x,t):left
  const mix=sm(0,32,x)
  const [r,g,b,v]=left.map((u,i)=>mix*u+(1-mix)*right[i])
  const light=sin(t*7+x*PI/32)*.03+(f==='stream'?-.081:.015)
  d[j]=r*(.97+light);d[j+1]=g*(1+light);d[j+2]=b*(1.02+light);d[j+3]=255*v
  for(let i=0;i<4;i++)d[j+4*w+i]=d[j+i]
 }
 b.putImageData(im,0,0)
 await save(f,b,98)
}
async function detail(){
 const c=ctx(192,96);c.scale(2,2)
 // Prepare small lens and petal materials once for all emitters.
 const blob=(x,y,r,colors)=>{
  const g=c.createRadialGradient(x,y,0,x,y,r)
  colors.forEach(([s,v])=>g.addColorStop(s,v))
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 blob(16,16,16,[[0,'#ffffff'],[.11,'#edffffe0'],[.35,'#7fefffa8'],[1,'#6afaff00']])
 c.save();c.clip(new Path2D('M34 14 Q44 7 56 10 C69 13 64 23 53 23 Q45 21 34 14Z'))
 blob(56,16,27,[[0,'#1f75ad'],[.31,'#73d7ef'],[.46,'#dbffff'],[.76,'#4eb5d0a3'],[1,'#c4ffff00']])
 blob(57,20,8,[[0,'white'],[1,'#9beeff00']])
 blob(57,12,3,[[0,'#fff'],[1,'#99faff00']])
 c.beginPath();c.moveTo(41,14);c.quadraticCurveTo(53,8,60,12);c.strokeStyle='white';c.lineWidth=1;c.stroke()
 c.restore()
 const g=c.createLinearGradient(73,10,80,23)
 g.addColorStop(0,'#ffe9d9');g.addColorStop(.3,'#f79695');g.addColorStop(1,'#9e244e')
 c.fillStyle=g;c.fill(new Path2D('M68 23 Q71 7 79 8 L81 11 L85 8 Q95 24 68 23'))
 await save('glints',c,96)
}
;(async()=>{
 await arcMaterial();await cast();await background();await heads();await crest()
 await material(0,'stream',[[275,193,20],[296,201,19],[320,210,19],[360,223,21],[380,227,20],[418,230,22],[443,230,25],[479,235,28],[495,238,30],[525,244,31],[562,251,33]])
 await material(76,'veil',[[274,336,22],[313,342,20],[346,337,25],[373,334,23],[420,322,28],[464,327,30],[508,327,26],[553,349,31],[563,354,32]])
 await detail()
})().catch(e=>{console.error(e);process.exitCode=1})
