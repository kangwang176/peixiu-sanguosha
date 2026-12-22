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
 crop.size=[1120,y+h+2]
 if(y+h>1400)throw Error('atlas overflow')
 return sharp(atlas.canvas.toBuffer('image/png')).extract({left:0,top:0,width:1120,height:y+h+2}).webp({quality:96,alphaQuality:97,effort:6,smartSubsample:true}).toFile(target+'cc-actor.webp')
}


function makeTracks(){
 const src=f=>require(path.join(project,'src/'+f+'.cjs'))
 const {tween}=src('cloak'),{pose}=src('brush')
 const heads=require(path.join(project,'assets/track.json'))
 const front=bind('write-arm',s=>s+'\nmodule.exports.geometry=id=>[camera(id),coords(id),turn(id)]')
 const aft=bind('rest-arm',s=>s+'\nmodule.exports.edge=id=>track(timeline[id].n,pose)')
 const {sin,cos,PI,hypot,atan2}=Math
 const rad=PI/180,round=n=>Math.round(n*100)/100
 const clip=(x,a,b)=>Math.min(b,Math.max(a,x))
 const data=[]
 const section=src('sleeve').panels.edge
 const wind=[[20,33],[26,34],[30,29],[35,25],[40,18],[46,10],[50,7],[55,16],[60,12],[66,6],[72,0],[77,-3],[80,1],[86,0]]
 const facing=[[20,.17],[30,.245],[36,.239],[46,.074],[51,.09],[58,.235],[65,.199],[75,.147],[82,.045],[86,-.037],[90,-.101],[109,-.101]]
 // Match the real shoulder and wrist tracks, not the angle between the
 // outer corners of the sleeve. Track the brush tip as a separate constraint.
 for(let i=0;i<360;i++){
   if(i>90&&i<180||i>66&&i<70)continue
   if(i<67){
     const n=i+20,[x,y,s,r]=heads[n]
     const [out,inn,[e,w],h,tail,[a,b]]=tween(n)
     const [,x1,y1,x2,y2,u,v]=pose(Math.max(22,n))
     const L=hypot(x2-x1,y2-y1)
     // Grip centre is the orthogonal projection of the wrist on the shaft.
     const g=clip(((w[0]-x1)*(x2-x1)+(w[1]-y1)*(y2-y1))/(L*L),.19,.58)
     const [gx,gy]=[x1+g*(x2-x1),y1+g*(y2-y1)]
     const [lift]=ref.track(n,facing),[swing]=ref.track(n,wind)
     const roll=atan2(b[1]-a[1],b[0]-a[0])
     const fore=section([...out,...inn,e,out[0]])
     const back=section(tail?[h,...tail,h]:[h,[h[0]+1,h[1]+.3],h])
     const contour=(fn,k,wx,wy,shrink)=>Array.from({length:k},(_,j)=>{
       const [x,y]=fn(j/k)
       return [wx+(x-wx)*shrink,wy+(y-wy)*shrink]
     }).flat()
     data.push([i,x-4.1*s,y+2*s,(lift+.098)/rad,s,(a[0]+b[0])*.5,(a[1]+b[1])*.5,...e,
       gx,gy,...h,roll/rad-12,swing,
       u,v,x1,y1,...w,...out[0],0,0,0,0,
       ...contour(fore,18,(e[0]+out[0][0])/2,(e[1]+out[0][1])/2,n<33?.98:n<50?.83:n<60?.85:.76),
       ...contour(back,13,h[0],h[1],.83)].map(round))
   }else{
     const mode=i<180?'idle':i<252?'attack':'skill',t=i<90?i:i-(mode==='idle'?90:mode==='attack'?180:252)
     const [x,y,a]=rig.skullAt(i)
     const bones=(i<90?rig.landingPose:rig.pose)(mode,t)
     const [[dx,dy],[tx,ty,gx,gy,wx,wy,ex,ey,sx,sy,fx,fy],turn]=front.geometry(i)
     const rotate=(u,v)=>[ex+dx+(u-ex)*cos(turn)-(v-ey)*sin(turn),ey+dy+(u-ex)*sin(turn)+(v-ey)*cos(turn)]
     const [,,hx,hy]=arm.root(i),rear=aft.edge(i)
     const [tipX,tipY]=rotate(tx,ty),[gripX,gripY]=rotate(gx,gy)
     const angle=atan2(gripY-tipY,gripX-tipX)
     const pitch=src('gaze')(109,{mode,t})[0]
     data.push([i,x,y,a+.14*(pitch-.303)/rad,1,405+bones[3]/2,163+bones[4]*.82,ex+dx,ey+dy,
       gripX,gripY,hx,hy,bones[5],a*.45,tipX,tipY,gripX+16*cos(angle),gripY+16*sin(angle),...rotate(wx,wy),
       sx+dx,sy+dy,fx+dx,fy+dy,rear[8],rear[9]].map(round))
   }
 }
 fs.writeFileSync(path.join(__dirname,'keys.json'),JSON.stringify(data).replace(/\],\[/g,'],\n['))
}
function sampleSilk(){
 const {mesh,fabric,foil,silk}=require(path.join(project,'src/sleeve.cjs')).panels
 // Rest-space textile swatches: no body or scene exposures.
 for(const [name,uv,shade] of [
  ['satin',fabric,(u,v)=>.94+.12*Math.cos(7*v-3*u)+.08*Math.sin(19*u-7*v)-.085*v+.06*Math.cos(15*v-u*2)],
  ['reverse',silk,(u,v)=>.91+.14*Math.cos(7*v)+.08*Math.sin(14*u+3*v)],
  ['mantle',foil,(u,v)=>1.03+.11*Math.sin(u*6-v*3)-.13*v]
 ]){
   const c=ctx(),im=c.createImageData(1600,900)
   mesh(im.data,(u,v)=>[u*82,v*67],uv,shade)
   c.putImageData(im,0,0);save(name,c)
 }
}
async function run(){
 makeTracks()
 await rig.init()
 sampleSilk()
 let c=ctx(4)
 const plate=await ref.source(109),bones=rig.pose('idle',0)
 head.paint(c,109,109,true,{mode:'idle',t:0,bones,entry:false})
 save('face',c,4)
 c=ctx(3);hair(c,'idle',0);save('hair',c,3)
 c=ctx(3);head.idleHair(c,0);save('locks',c,3)
 c=ctx();texture(c,'idle',0,bones,[405,163],0,arm.root(90));save('chest',c)
 c=ctx();arm(c,90,plate,bones);save('rear',c)
 const split=bind('write-arm',s=>s.replace(/ const wood=[\s\S]*? c.restore\(\);c.restore\(\)\n return tip\(id\)/,' c.restore();c.restore()\n return tip(id)').replace(' c.translate(ex,ey);c.rotate(turn(id));',' if(!globalThis.grip){c.restore();return} c.translate(ex,ey);c.rotate(turn(id));')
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
