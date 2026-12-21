'use strict'
// Rebuild from the project's separated art and authored motion tracks. No
// cinematic frames in the runtime. Bind-pose layers are trimmed into one atlas.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module')
const {createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp')
const target=path.join(__dirname,'art/'),test=path.resolve(__dirname,'../../../tests/rig-cc')
const project=path.resolve(__dirname,'../../../../PeiXiu-Jade/four-actions/dragon')
process.chdir(project)
const pick=name=>fs.readFileSync('src/'+name+'.cjs','utf8').replace(/\r/g,'')
const bind=(name,fn)=>{
 const file=path.resolve('src',name+'.cjs')
 const m=new Module(file,module)
 m.filename=file;m.paths=Module._nodeModulePaths(project);m._compile(fn(pick(name)),file);return m.exports
}
const ref=require(path.join(project,'src/lake.cjs'))
const rig=require(path.join(project,'src/action.cjs'))
const arm=require(path.join(project,'src/rest-arm.cjs'))
const head=require(path.join(project,'src/portrait.cjs'))
const texture=require(path.join(project,'src/robe-flow.cjs'))
const hair=require(path.join(project,'src/tresses.cjs'))
const boot=require(path.join(project,'src/boots.cjs'))
const crop={};const pieces=[]
function save(k,c,scale=2){
 const img=c.getImageData(0,0,c.canvas.width,c.canvas.height)
 let l=img.width,t=img.height,r=0,b=0
 for(let i=3,j=0;i<img.data.length;i+=4,j++){
    if(img.data[i]<4)continue
    const x=j%img.width,y=Math.floor(j/img.width)
    if(l>x)l=x;if(t>y)t=y;if(r<=x)r=x+1;if(b<=y)b=y+1
 }
 l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(img.width,r+2);b=Math.min(img.height,b+2)
 const w=r-l,h=b-t
 const item={k,c:createCanvas(w,h),x:l/scale,y:t/scale,w,h,scale}
 item.c.getContext('2d').drawImage(c.canvas,l,t,w,h,0,0,w,h)
 pieces.push(item)
}
function ctx(scale=2){
 const c=createCanvas(800*scale,450*scale).getContext('2d')
 c.scale(scale,scale);return c
}
function pack(){
 const atlas=createCanvas(1120,1400).getContext('2d')
 let x=2,y=2,h=0
 for(const a of pieces.sort((a,b)=>b.h-a.h)){
   if(x+a.w+4>1120){x=2;y+=h+5;h=0}
   atlas.drawImage(a.c,x,y)
   crop[a.k]=[x,y,a.w,a.h,a.x,a.y,a.scale]
   x+=a.w+5;h=Math.max(h,a.h)
 }
 if(y+h>1400)throw Error('atlas overflow')
 return sharp(atlas.canvas.toBuffer('image/png')).extract({left:0,top:0,width:1120,height:y+h+2}).webp({quality:96,alphaQuality:97,effort:6,smartSubsample:true}).toFile(target+'cc-actor.webp')
}

function makeTracks(){
 const src=f=>require(path.join(project,'src/'+f+'.cjs'))
 const {tween}=src('cloak'),{pose}=src('brush'),{track}=ref
 const heads=require(path.join(project,'assets/track.json'))
 const poses=require(path.join(project,'ref/timeline.json'))
 const front=bind('write-arm',s=>s+'\nmodule.exports.geometry=id=>[camera(id),coords(id),turn(id)]')
 const intro=[0,3,5,7,10,13,15,18,20,23,26,28,29,30,31,32,33,34,36,39,42,45,48,51,52,53,54,55,57,60,63,66]
 const act=[70,73,76,80,84,88,90,180,184,187,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,207,211,216,221,226,231,236,239,242,244,245,247,249,251,252,257,262,267,272,277,282,283,284,285,286,287,288,289,290,291,292,293,294,295,296,297,298,299,300,301,302,303,304,305,308,313,318,322,324,325,326,327,328,329,332,336,341,346,352,359]
 const {sin,cos,PI,hypot,atan2}=Math
 const rad=PI/180,round=n=>Math.round(n*100)/100
 const clip=(x,a,b)=>Math.min(b,Math.max(a,x))
 const wrap=(a,start)=>a-360*Math.round((a-start)/360)
 const data=[]
 for(let i of [...intro,...act]){
   let headX,headY,tilt,scale=1,hipX,hipY,elX,elY,handX,handY,face,fore,lean=0,swing=0
   if(i<70){
    const n=i+20,[x,y,s]=heads[n]
    const [,,[e,w],h,,[a,b]]=tween(n)
    const [,x1,y1,,,x2,y2]=pose(Math.max(22,n))
    scale=s;headX=x-4.1*s;headY=y+2*s
    tilt=track(i,[[0,17],[15,20],[25,10],[31,12],[38,19],[46,17],[57,11],[66,3]])[0]
    hipX=(a[0]+b[0])*.5;hipY=(a[1]+b[1])*.5
    elX=e[0];elY=e[1];handX=h[0];handY=h[1]
    fore=wrap(atan2(e[1]-w[1],e[0]-w[0])/rad,i<=6?90:i<=31?172:51)
    face=wrap(atan2(y1-y2,x1-x2)/rad,fore)
    lean=track(i,[[0,30],[10,15],[21,2],[28,-1],[33,0],[37,-4],[47,1],[54,2],[66,3]])[0]
    swing=track(i,[[0,37],[12,32],[21,12],[27,3],[33,-6],[45,4],[57,-4],[66,-2]])[0]
   }else{
    const mode=i<180?'idle':i<252?'attack':'skill',t=i<90?i:i-(mode==='idle'?90:mode==='attack'?180:252)
    const [x,y,a]=rig.skullAt(i)
    headX=x;headY=y;tilt=a
    const bones=(i<90?rig.landingPose:rig.pose)(mode,t)
    hipX=405+bones[3]/2;hipY=163+bones[4]*.82
    const [[dx,dy],[tx,ty,gx,gy,wx,wy,ex,ey],turn]=front.geometry(i)
    elX=ex+dx;elY=ey+dy;fore=wrap((atan2(ey-wy,ex-wx)+turn)/rad,56)
    face=wrap((atan2(gy-ty,gx-tx)+turn)/rad,fore)
    const [,,fx,fy]=arm.root(i)
    handX=fx;handY=fy
    lean=bones[5]*.38;swing=a*.45
   }
   if(i<6)fore=track(i,[[0,80],[3,103],[5,99]])[0]
   const offset=clip(face-fore,-38,8)
   const reach=clip(26+offset,-13,25)
   data.push([i,headX,headY,tilt,scale,hipX,hipY,elX,elY,fore,reach,handX,handY,lean,swing].map(round))
 }
 const smooth=data.map((r,i)=>{
  if(i===0||i===data.length-1||r[0]<4||[66,70,90,180,251,252,359].includes(r[0]))return r
  return r.map((a,j)=>{
    if(j===0)return a
    const hard=(r[0]>=189&&r[0]<=205||r[0]>=284&&r[0]<=305||r[0]>=27&&r[0]<=34)
    const damp=j===10?.24:hard?(j<=5?.06:.125):.135
    return round((1-2*damp)*a+damp*(data[i-1][j]+data[i+1][j]))
  })
 })
 // The entrance changes silhouettes on the same exposure as the wrist. Time
 // the arc through the recorded elbow so the brush never teleports over the face.
 for(const [f,angle,wrist] of [[3,115,8],[5,147,7],[7,179,14],[28,141,25],[29,143,22],[30,137,17],[31,111,9],[32,73,-3],[33,53,-11]]){
    const k=smooth.find(v=>v[0]===f);k[9]=angle;k[10]=wrist
 }
 fs.writeFileSync(path.join(__dirname,'keys.json'),JSON.stringify(smooth,null,0).replace(/\],\[/g,'],\n['))
}

async function run(){
 makeTracks()
 await rig.init()
 let c=ctx(4)
 const plate=await ref.source(109),bones=rig.pose('idle',0)
 head.paint(c,109,109,true,{mode:'idle',t:0,bones,entry:false})
 save('face',c,4)
 c=ctx(3);hair(c,'idle',0);save('hair',c,3)
 c=ctx(3);head.idleHair(c,0);save('locks',c,3)
 c=ctx();texture(c,'idle',0,bones,[405,163],0,arm.root(90));save('chest',c)
 c=ctx();arm(c,90,plate,bones);save('rear',c)
 const split=bind('write-arm',s=>s.replace(' c.translate(ex,ey);c.rotate(turn(id));',' if(!globalThis.grip){c.restore();return} c.translate(ex,ey);c.rotate(turn(id));')
  .replace(' const fit=require',' if(globalThis.grip){c.restore();c.save();c.translate(dx,dy)}else{const fit=require').replace('id,fit)','id,fit)}'))
 c=ctx();split(c,90,plate,bones);save('fold',c)
 globalThis.grip=true
 c=ctx(3);split(c,90,plate,bones);save('grip',c,3);delete globalThis.grip
 const hem=bind('hem',s=>s.replace('const rig=motion?require(\'./silk-hem.cjs\')(g,motion,pixels):null','const rig={capture:i=>{globalThis.capture(i,g);g.save();g.resetTransform();g.clearRect(0,0,1600,900);g.restore()},finish(){}}'))
 globalThis.capture=(i,h)=>save('silk'+i,h)
 hem(c,109,plate,true,109,{})
 delete globalThis.capture
 const legs=bind('boots',src=>src
   .replace(' leg(380,258',' globalThis.legCapture("lining",c);leg(380,258')
   .replace(' leg(425,270',' globalThis.legCapture("leftBoot",c);leg(425,270'))
 globalThis.legCapture=(key,c)=>{save(key,c);c.save();c.resetTransform();c.clearRect(0,0,c.canvas.width,c.canvas.height);c.restore()}
 c=ctx();legs(c,'idle',0,bones);save('rightBoot',c);delete globalThis.legCapture
 const info=await pack()
 console.table(crop)
 fs.writeFileSync(path.join(__dirname,'bind.json'),JSON.stringify(crop,null,2))
 require("./compile.cjs")
 console.log(info)
}
run().catch(e=>{console.error(e);process.exitCode=1})
