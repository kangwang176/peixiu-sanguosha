'use strict'
// Real-time water rig. Stage coordinates below are the survey plate (800 by 450).
// The visible spine runs continuously from the bottom curl to the jaw joint.
// Its last bone carries the skull, crest, hanging lower jaw and eye reflections.
// The bend behind the hand separates the front water from the far coil.
// Advect the near wake with the supporting waves and keep it below
// the arm. Phase always advances; phases meet exactly at the four handoffs.
const Foam = (assets,tile)=>{
 const frames=[assets['tide-0.webp'],assets['tide-1.webp']]
 const {min,max,PI,sin,cos}=Math
 const fade=(a,b,x)=>{const v=max(0,min(1,(x-a)/(b-a)));return v*v*(3-2*v)}
 return function foam(c,s,pass){
   const {f,joints}=s
   if(f<12)return
   const atk=f>=180&&f<252,skill=f>=252,early=f<68.15
   const t=skill?f-252:atk?f-180:f-90
   const cycle=t/(skill?108:atk?72:90),phase=2*PI*cycle
   const gust=atk?fade(11,24,t)*fade(66,45,t):0
   const power=skill?fade(9,34,t)*fade(90,66,t):0
   const shown=skill?1-fade(30,37,t)*fade(79,68,t):1
   const run=30*(cycle+1),base=Math.floor(run),u=run-base
   const dx=7*sin(phase)-gust*8,dy=4*cos(phase)+10*gust-6*power
   c.save()
   function strip(x,y,w,h,X,Y,W,H,a){
     if(a<.002)return
     const sample=(i,v)=>{
       const n=i%30,src=frames[n<15?0:1],k=n%15
       c.globalAlpha=v
       tile(c,src,512*(k%3)+x+1,332*Math.floor(k/3)+y+1,w-2,h-2,X+1,Y+1,W-2+(pass===1?.7:0),H-2)
     }
     sample(base,a*(1-u)/(1-a*u))
     sample(base+1,a*u)
   }
   if(pass===2){
      // The entry camera pulls the bank down, then back up at the flash.
     const track=[[0,256],[14,108],[24,46],[29,71],[38,95],[45,18],[53,44],[66,80],[69,62]]
     let rise=0
     if(early){
       let k=1;while(k<track.length-1&&track[k][0]<f)k++
       const [l,x]=track[k-1],[r,y]=track[k]
       rise=x+(y-x)*(f-l)/(r-l)
     }
     strip(0,0,380,198,146+dx,241+dy+rise-(early?7:4),398,231,.96*fade(12,24,f))
     if(!early){
       const spray=assets['water-glints.webp'],gate=fade(69,79,f)
       for(let i=0;i<96;i++){
         const a=(i*.91717)%1,b=(i*.6713)%1,k=(i*.4476)%1
         const u=(a+cycle*(2+(i%3))+2)%1
         const v=4*u*(1-u),edge=i<59
         const x=edge?566+142*b+124*u:288+154*b+118*u
         const y=(edge?431:331+(x-342)*.38)+dy*.7-v*(14+k*k*(edge?95:56)*(1+gust*.52+power*.35))
         const r=(.45+1.45*b*b)*(edge?1:.85)
         c.globalAlpha=v*gate*(.37+k*.57)
         c.drawImage(spray,0,0,64,64,x-r*2.7,y-r*2.45,r*5.4,r*4.9)
         c.fillStyle='#d0e9f4';c.fillRect(x-.5*r,y-.5*r,r,r)
       }
     }
   }else if(pass===1&&f>=70&&shown>.005){
     // Follow the same rib samples as the real-time body, including the
     // forward lunge. Each island is projected relative to the local tangent.
     const wake=fade(70,82,f)*shown
     function point(u){
       const z=u*(joints.length-1)/13,j=Math.floor(z),k=z-j
       return [joints[j].x+k*joints[j].dx,joints[j].y+k*joints[j].dy]
     }
     const count=20
     let [x,y]=point(6.16)
     for(let i=0;i<count;i++){
       const [nx,ny]=point(6.16-3.78*(i+1)/count)
       const span=512/count,alpha=fade(0,3,i)*fade(count-1,count-4,i)
       c.save();c.transform((nx-x)/span,(ny-y)/span,0,.95,x,y)
       strip(i*span,198,span+2,134,-1,-66,span+2,134,.69*alpha*wake)
       c.restore();x=nx;y=ny
     }
   }
   // Fine backlit spray at the two changes of direction. Particles travel
   // ahead of the rim and fall back to it, always yielding to the brush.
   if(pass===0&&s.show>.005&&s.head.u>7.5){
     const joint=joints[Math.round(6.96*(joints.length-1)/s.head.u)]
     const sprite=assets['water-glints.webp']
     for(let k=0;k<42;k++){
       const a=(k*.61803398875)%1,b=(k*.3479)%1,h=(k*.89927)%1
       const u=(a+cycle*(2+(k%2))+2)%1
       const lift=4*u*(1-u)
       const X=joint.x+(u-.42)*40-11-37*lift*h
       const Y=joint.y+22-u*70-lift*(20+b*52)
       c.save();c.translate(X,Y);c.rotate(-2+1.9*u);c.globalAlpha=s.show*fade(7.5,8.8,s.head.u)*lift*(.55+.4*b)
       const size=.3+2.5*h
       c.drawImage(sprite,64,0,64,64,-size*1.8,-size,size*3.6,size*2)
       c.restore()
     }
   }
   c.restore()
 }
}

const CCWater=(assets,trackNib)=>{
 const tile=assets.drawTile||((c,img,...args)=>c.drawImage(img,...args))
 const mistLayer=Foam(assets,tile)
 const {PI,sin,cos,min,max,abs,atan2,hypot,floor,pow}=Math,tau=2*PI
 const material=part=>assets['water-'+part+'.webp']
 const [mid,late,glints,stream,veil,tide,face,jaw,crest,profile]=['mid','late','glints','stream','veil','tide','fang','jaw','crest','profile'].map(material)
 const sky=material("sky"),arch=material('arch'),impact=material('impact'),jet=material('jet')
 const lerp=(a,b,f)=>a+(b-a)*f, sat=t=>max(0,min(1,t))
 function ease(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
 const fract=x=>x-floor(x)
 function track(t,k){
   let i=0;while(i<k.length-2&&k[i+1][0]<t)i++
   const a=k[i],b=k[i+1],u=sat((t-a[0])/(b[0]-a[0]))
   return lerp(a[1],b[1],u)
 }
 // The source has two actions in the opposite order before remapping.
 // Track the brow in final action coordinates, not the raw plate index.
 // During the lunge hold the nearest fang just to the right of Pei's cheek.
 const lunge=[
   [0,547,86,1,0],[9,551,86,.97,-.02],[15,550,79,.95,-.27],
   [20,551,56,.82,-.43],[22,543,56,.84,-.34],[25,483,86,1.11,.16],
   [30,468,91,1.24,.20],[35,467,91,1.22,.21],[42,473,91,1.21,.29],
   [47,478,101,1.17,.30],[53,486,136,1.10,.33],[58,496,148,1.02,.42],
   [63,512,136,1,.34],[66,533,111,1,.16],[72,547,86,1,0]]
 const resting=[[0,547,86],[18,550,89],[44,545,91],[63,545,101],[73,533,107],[82,541,96],[90,547,86]]
 function spline(k,t,key){
   let j=0;while(j<k.length-2&&k[j+1][0]<t)j++
   const a=k[j],b=k[j+1],u=sat((t-a[0])/(b[0]-a[0]))
   const left=k[max(j-1,0)],right=k[min(j+2,k.length-1)]
   const d=b[0]-a[0],p=(b[key]-left[key])*d/(b[0]-left[0]),q=(right[key]-a[key])*d/(right[0]-a[0])
   return lerp(a[key],b[key],u*u*(3-2*u))+u*(1-u)*((1-u)*p-u*q)
 }
 const tipTrack=[[31,0],[33,.76],[35,2.28],[37,3.88],[39,5.69],[41,6.74],[43,7.55],[46,8.41],[51,9.97],[56,10.94],[61,12.27],[65,13],[67,13]]
 const upTrack=[[0,40],[12,40],[19,-5],[27,-24],[35,-33],[43,-14],[54,6],[62,12],[68,-7],[70,0]]
 // x, y, painted diameter. Controls here are the fully settled posture.
 const idle=[[539,437,39],[640,412,52],[661,344,68],[591,280,93],[467,241,82],[330,213,55],[222,174,39],[185,127,42],[219,80,67],[311,35,61],[409,8,48],[487,16,52],[525,41,60],[542,80,58]]
 const lift=[[534,502,31],[649,439,46],[666,346,57],[586,275,76],[472,236,85],[332,245,75],[208,248,61],[148,214,57],[169,150,63],[239,104,62],[304,77,58],[384,70,59],[454,89,60],[502,153,61]]
 // Small deterministic sets shared by spray, drifting petals and jet particles.
 let seed=1739
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const grains=Array.from({length:92},()=>[rand(),rand(),rand(),rand(),rand()])
 const petals=Array.from({length:31},()=>[rand(),rand(),rand(),rand(),rand()])
 let last=null
 function pose(f,q){
   const atk=f>=180&&f<252,skill=f>=252,early=f<68.15,t=skill?f-252:atk?f-180:f-90
   const time=skill?t/108:atk?t/72:t/90,phase=tau*time
   const gust=atk?ease(11,24,t)*ease(66,45,t):0
   const strike=atk?ease(21,27,t)*ease(49,31,t):0
   const tug=atk?ease(4,18,t)*ease(26,18,t):0
   const enter=early?1:ease(90,70,f)
   const power=skill?ease(9,34,t)*ease(90,66,t):0
   const show=early?ease(31,34,f):skill?1-ease(30,37,t)*ease(79,68,t):1
   const lead=early?track(f,tipTrack):13
   const liftWave=ease(37,57,f)
   const points=idle.map(([x,y,r],i)=>{
     const arch=ease(6,10,i),coil=ease(9,13,i),rear=ease(4,8,i)
     // Angular lag and lateral pressure travel along the spine. The first and
     // last derivatives of each resting channel coincide at the loop boundary.
     const a=phase-i*.52
     let u=x+sin(a)*(5+4*rear)+4*cos(2*a)-gust*(59*coil+22*rear)+tug*21*rear+power*18*rear
     let v=y+7*cos(a)+3*sin(a*2)+enter*(10-8*rear)+gust*(15-43*arch)+tug*(29-41*rear)+power*(28*arch-25*rear)
     if(early){
       u=lift[i][0]+cos(a)*7+ease(55,66,f)*15*rear
       v=lift[i][1]+sin(a)*7+liftWave*(78-71*ease(6,9,i))+ease(57,65,f)*32*arch
       r=lift[i][2]
     }
     const radius=r*(1+sin(a+.9)*.09+.04*sin(phase*3+i*.85)+strike*.22+power*.16)
     return [u,v,radius]
   })
   const waveClock=early?0:atk?0:skill?(t<35?t*1.97:90-(108-t)*.75):t<0?0:t
   const hx=atk?spline(lunge,t,1)+24*ease(20,25,t)*ease(54,41,t):spline(resting,waveClock,1)
   const hy=atk?spline(lunge,t,2):spline(resting,waveClock,2)
   if(!early){
     points[13][0]=hx;points[13][1]=hy
     points[12][0]=hx-8+15*gust;points[12][1]=hy-32
     points[11][0]=hx-35;points[11][1]=hy-65-33*gust
     // The front crest sinks on the wind-up and surges forward with the roar.
     const load=atk?ease(3,15,t)*ease(27,20,t):0
     for(let i=2;i<=8;i++){
       const p=points[i]
       p[1]+=load*(i===2?13:25)-strike*(i===2?0:13)
       p[0]-=strike*36*ease(5,8,i)
       p[2]*=i<7?.91:.88
     }
     points[9][0]-=strike*46;points[10][0]-=strike*36
     if(atk)points[9][1]-=strike*14
   }
   function bone(k){
     const i=min(12,floor(k)),u=k-i,p=points[max(0,i-1)],a=points[i],b=points[i+1],n=points[min(13,i+2)]
     const v=u*u*(3-2*u),l=.5*u*(1-u)*(1-u),h=.5*u*u*(1-u)
     const sample=j=>a[j]+v*(b[j]-a[j])+l*(b[j]-p[j])-h*(n[j]-a[j])
     return [sample(0),sample(1),sample(2)]
   }
   const joints=[],spacing=q<.26?4:q<.56?5:7
   let length=0
   for(let i=0;i<=Math.ceil(lead*spacing);i++){
     const k=min(lead,i/spacing),p=bone(k),prev=joints[i-1]
     if(i){
       const dx=p[0]-prev.x,dy=p[1]-prev.y,d=hypot(dx,dy)
       length+=d;prev.dx=dx;prev.dy=dy;prev.len=d
     }
     joints.push({x:p[0],y:p[1],r:p[2],u:k,s:length})
   }
   // Preserve the original material coordinates in .s. Only the submerged
   // end moves, leaving the position and texture of the visible body alone.
   function curlBelowBank(){
     for(let i=0;i<joints.length-1&&joints[i].u<1;i++){
       const a=joints[i],b=joints[i+1],z=ease(1,0,a.u),next=ease(1,0,b.u)
       a.x-=43*z;a.y+=41*z;a.r*=1-.48*z
       a.dx=b.x-43*next-a.x;a.dy=b.y+41*next-a.y
       a.len=hypot(a.dx,a.dy)
     }
   }
   if(!early)curlBelowBank()

   const head=joints[joints.length-1],neck=bone(max(0,lead-.58))
   const pitch=early?atan2(head.y-neck[1],head.x-neck[0]):atk?spline(lunge,t,4):.065*sin(phase)
   const inflate=atk?spline(lunge,t,3):1+.021*sin(phase)
   const flow=early?f*.034:time*2
   return {f,t,q,phase,time,early,head,pitch,inflate,joints,flow,show,enter,power,atk,skill,gust,strike}
 }
 function sprite(c,kind,x,y,w,h,rot,opacity){
   if(opacity<.01||w<.01||h<.01)return
   c.save();c.globalAlpha*=sat(opacity)
   c.translate(x,y);if(rot)c.rotate(rot)
   c.drawImage(glints,kind*64,0,64,64,-w/2,-h/2,w,h)
   c.restore()
 }
 function glow(c,x,y,w,h,opacity,rot=0){sprite(c,0,x,y,w,h,rot,opacity)}
 function bloom(c,x,y,r,o){
   c.save();c.globalCompositeOperation='lighter'
   glow(c,x,y,r,r,o)
   glow(c,x,y,r*1.43,r*.11,o*1.2,-.09);c.restore()
 }
 function valley(c,s){
   const {f,early,phase,t}=s
   if(early){
     const lift=ease(20,0,f),rise=track(f,upTrack),pw=827+70*lift
     const y=-18+min(0,rise)*.28+lift*176+135*ease(9,0,f)
     // Roll from the sky to the valley. Stretch only the upper sky band
     // so the ridge and the distant pagoda retain their proportions.
     const skyH=mid.height*.165
     c.drawImage(mid,0,0,mid.width,skyH,400-pw/2,-21,pw,102+y)
     c.drawImage(mid,0,skyH,mid.width,mid.height-skyH,400-pw/2,y+80,pw,409)
     if(f<12){
       c.save();c.globalAlpha*=ease(12,1,f)
       c.drawImage(sky,-92+5*f,-28-2*f,966,520)
       c.restore()
     }
   }else{
     const shake=s.strike*4*sin(2*t)
     c.drawImage(late,-15+2*sin(phase)+shake,-22+1.5*cos(phase),830,494)
   }
 }
 function petalsLayer(c,s,front){
   const {time,f,early,q}=s
   for(let i=0;i<petals.length;i++){
     if((i%4===0)!==front)continue
     const [l,m,n,h,a]=petals[i],u=fract((early?f/77:time)+l)
     const life=ease(0,.11,u)*ease(1,.81,u)
     const x=(m*1000-107)+u*186-93+47*cos(tau*u),y=455*n+u*137-85+56*sin(tau*(u+h))
     const size=(front?11:4)*(1.1+a*.7)*(1+1.25*ease(22,0,f))
     if(early&&f<24||x<304||x>491||y>284||!front)
       sprite(c,2,x,y,size,size*(.41+.61*abs(cos(9*u+a))),u*4+4*m,life*(front?.89:.7))
   }
 }
 // Texture coordinates are arc length, not time offsets of old plates.
 // The covered segment overlap scales with curvature at each join.
 // Rasterize the curl into a single transparent surface. Its ribs share
 // both edges, so the inside of a turn never has stacked translucent tiles.
 let turnSurface
 function createTurn(c){
   function make(w,h){
     if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(w,h)
     if(typeof document==='undefined')return new c.canvas.constructor(w,h)
     const el=document.createElement('canvas');el.width=w;el.height=h;return el
   }
   const source=make(512,96).getContext('2d',{willReadFrequently:true})
   const read=img=>{
     source.clearRect(0,0,512,96);source.drawImage(img,0,0,512,96)
     return source.getImageData(0,0,512,96).data
   }
   const bed=read(stream),skin=read(veil),ripples=read(arch)
   const surface=make(1,1),ctx=surface.getContext('2d')
   let pixels,buf,stride=0
   // v tracks a water streamline, u follows distance along the spine.
   // Sample premixed layers in a single pass; no per-frame texture readback.
   function tri(a,b,d){
     const x=b.x-a.x,y=b.y-a.y,z=d.x-a.x,w=d.y-a.y,det=x*w-y*z
     if(abs(det)<.00001)return
     const du=((b.u-a.u)*w-(d.u-a.u)*y)/det,dv=((b.v-a.v)*w-(d.v-a.v)*y)/det
     const eu=((d.u-a.u)*x-(b.u-a.u)*z)/det,ev=((d.v-a.v)*x-(b.v-a.v)*z)/det
     const df=((b.k-a.k)*w-(d.k-a.k)*y)/det,ef=((d.k-a.k)*x-(b.k-a.k)*z)/det
     let p=a,q=b,r=d,m
     if(p.y>q.y){m=p;p=q;q=m}
     if(q.y>r.y){m=q;q=r;r=m}
     if(p.y>q.y){m=p;p=q;q=m}
     const y0=Math.ceil(p.y),y1=Math.ceil(q.y),y2=Math.ceil(r.y)
     if(y0>=y2)return
     const ab=(q.x-p.x)/(q.y-p.y||1),ac=(r.x-p.x)/(r.y-p.y),bc=(r.x-q.x)/(r.y-q.y||1)
     for(let iy=y0;iy<y2;iy++){
       const e=p.x+(iy-p.y)*ac,g=iy<y1?p.x+(iy-p.y)*ab:q.x+(iy-q.y)*bc
       const start=Math.ceil(min(e,g)),end=Math.ceil(max(e,g))
       let u=a.u+du*(start-a.x)+eu*(iy-a.y),v=a.v+dv*(start-a.x)+ev*(iy-a.y)
       let k=a.k+df*(start-a.x)+ef*(iy-a.y),o=(iy*stride+start)*4
       for(let ix=start;ix<end;ix++,o+=4,u+=du,v+=dv,k+=df){
         const vv=min(94.99,max(.01,v)),row=vv|0,fv=vv-row
         const uv=u+4096,fu=uv-(uv|0)
         const t=4*(((((uv|0)+128)&255)+128)+row*512)
         const j=4*((((227-(uv|0))&255)+128)+row*512)
         const cover=ease(5.48,6.27,k)*ease(10.76,9.86,k)
         const wave=ease(5.7,7.75,k),curl=ease(6.02,7.34,k)*ease(9.85,8.15,k)
         const f0=(1-fu)*(1-fv),f1=fu*(1-fv),f2=(1-fu)*fv,f3=fu*fv
         const primary=wave<.5?bed:skin,op=wave<.5?1-wave:wave
         const other=wave<.5?skin:bed
         const A=op*sample(primary,t+3,f0,f1,f2,f3)
         const B=(1-op)*sample(other,t+3,f0,f1,f2,f3)
         const C=(.42*wave+.22*curl)*sample(ripples,j+3,f1,f0,f3,f2)
         const sum=A+B+C
         if(sum<1)continue
         const shine=1+curl*.044
         for(let n=0;n<3;n++){
           const color=A*sample(primary,t+n,f0,f1,f2,f3)+B*sample(other,t+n,f0,f1,f2,f3)+C*sample(ripples,j+n,f1,f0,f3,f2)
           buf[o+n]=(color*shine/sum-155)*1.15+155+(n===0?curl*6:n===1?-4*curl:0)
         }
         buf[o+3]=min(229,sum*(1.01-.17*wave))*cover
       }
     }
   }
   function sample(arr,i,a,b,d,e){
     return arr[i]*a+arr[i+4]*b+arr[i+2048]*d+arr[i+2052]*e
   }
   return function turn(c,s){
     const j=s.joints,scale=s.q<.26?.85:s.q<.56?1.2:1.82,rows=[]
     let l=1e4,t=1e4,r=-1e4,b=-1e4
     for(let i=1;i<j.length-1;i++){
       const p=j[i]
       if(p.u<5.2||p.u>11.02)continue
       const prev=j[i-1],dx=p.dx/p.len,dy=p.dy/p.len,px=prev.dx/prev.len,py=prev.dy/prev.len
       const h=hypot(dx+px,dy+py),nx=-(dy+py)/h,ny=(dx+px)/h
       const angle=px*dy-py*dx
       const radius=.66*p.r*(1+.17*ease(5.95,7.23,p.u)*ease(9.76,8.05,p.u))
       const u=256*(s.flow-p.s/285-.16)+54
       const row=[]
       for(let n=-2;n<=2;n++){
         let d=radius*n*.5
         if(d*angle>0)d=Math.sign(d)*min(abs(d),abs(n)*.385*min(prev.len,p.len)/abs(angle))
         const x=(p.x+nx*d)*scale,y=(p.y+ny*d)*scale
         row.push({x,y,u:u+n*1.5*sin(u*(3*tau/256)+n+s.phase),v:47.5-23.75*n,k:p.u})
         l=min(l,x);r=max(r,x);t=min(t,y);b=max(b,y)
       }
       rows.push(row)
     }
     l=floor(l)-2;t=floor(t)-2
     const W=Math.ceil(r)-l+2,H=Math.ceil(b)-t+2
     if(!(W>0&&H>0))return
     if(!pixels||W>stride||H>surface.height){
       surface.width=stride=max(stride,Math.ceil(W/64)*64)
       surface.height=max(surface.height,Math.ceil(H/64)*64)
       pixels=ctx.createImageData(stride,surface.height);buf=pixels.data
     }
     buf.fill(0,0,H*stride*4)
     for(let i=0;i<rows.length;i++){
       const row=rows[i],prev=rows[i-1]
       for(let n=0;n<row.length;n++){
         const p=row[n];p.x-=l;p.y-=t
         if(i&&n){tri(prev[n-1],row[n-1],prev[n]);tri(prev[n],row[n-1],p)}
       }
     }
     ctx.putImageData(pixels,0,0,0,0,W,H)
     c.drawImage(surface,0,0,W,H,l/scale,t/scale,W/scale,H/scale)
   }
 }
 // Narrow ribbons shed from the outside of the curl. Their centres
 // advance with the texture, not with the position of the brush.
 function froth(c,s){
   const j=s.joints,tiles=j.length-1
   const loc=(u,d)=>{
     let lo=0,hi=tiles
     while(hi-lo>1){
       const m=(lo+hi)>>1
       if(j[m].s<u)lo=m;else hi=m
     }
     const a=j[lo],b=j[hi],t=sat((u-a.s)/a.len)
     const prev=j[lo-1]||a,next=b.len?b:a
     const x=a.dx/a.len+(1-t)*prev.dx/prev.len+t*next.dx/next.len
     const y=a.dy/a.len+(1-t)*prev.dy/prev.len+t*next.dy/next.len
     const offset=d*lerp(a.r,b.r,t)/hypot(x,y)
     return [a.x+t*a.dx-y*offset,a.y+t*a.dy+x*offset,a.u+(b.u-a.u)*t]
   }
   c.save();c.lineCap='round'
   for(let i=0;i<47;i++){
     const [seed,depth,tint,speed,width]=grains[20+i]
     // Detach gently from the convex bank, with one crest every 285 units.
     const offset=seed*285+s.flow*285
     const d=(i%4===0?1:-1)*(.25+.325*depth)
     for(let lap=-2;lap<=4;lap++){
       const u=offset+lap*285
       if(u<490||u>1150)continue
       const centre=loc(u,d),k=centre[2]
       const fade=ease(5.8,7,k)*ease(10.25,8.45,k)
       if(fade<.01)continue
       const size=1.55+speed*speed*13
       const p=loc(u-size,d+.045*(tint-.5)),q=loc(u+size*.68,d-.05*(tint-.5))
       c.globalAlpha=s.show*fade*(.14+.36*width)
       c.lineWidth=.2+.75*width*width
       c.strokeStyle=i%6===0?'#3779a0':i%2?'#aceeff':'#f4f8ff'
       c.beginPath();c.moveTo(p[0],p[1]);c.quadraticCurveTo(2*centre[0]-.5*(p[0]+q[0]),2*centre[1]-.5*(p[1]+q[1]),q[0],q[1]);c.stroke()
       if(width>.47)glow(c,q[0],q[1],1+width*2,1+width,fade*.96)
     }
   }
   c.restore()
 }
 function coil(c,s,front){
   if(s.show<.001)return
   const {joints:j,phase,flow}=s
   c.save();c.globalAlpha*=s.show

   if(!s.early&&!front){
     if(!turnSurface)turnSurface=createTurn(c)
     turnSurface(c,s);froth(c,s)
   }
   for(let i=0;i<j.length-1;i++){
     const b=j[i]
     const midU=(b.u+j[i+1].u)*.5
     const edge=s.early?1:1-ease(5.63,6.26,midU)*ease(10.53,9.88,midU)
     if(edge<.001)continue
     if((b.u<6.6)!==front||b.len<.02)continue
     let angle=atan2(b.dy,b.dx)
     const bend=i&&i+1<j.length-1?abs(sin(atan2(j[i+1].dy,j[i+1].dx)-angle)):0
     const radius=.5*(b.r+j[i+1].r),pad=max(.92,min(.65*b.len,.6*radius*bend))
     const w=b.len+pad*2,uv=256*fract(flow-(b.s+b.len+pad)/285-.16)
     c.save()
     c.translate(b.x,b.y);c.rotate(angle)
     c.scale(-1,-1)
     c.globalAlpha*=edge*ease(0,.85,b.u)
     const peel=ease(5.8,7.4,b.u)
     if(peel<1){const opacity=c.globalAlpha;c.globalAlpha*=1-peel;c.drawImage(stream,uv+54,0,w*(256/285),96,-b.len-pad,-.66*radius,w,1.32*radius);c.globalAlpha=opacity}
     if(peel>0){
       c.globalAlpha*=peel*(.98-.21*ease(6.2,7.15,b.u))
       c.drawImage(veil,uv+54,0,w*(256/285),96,-b.len-pad,-.66*radius,w,1.32*radius)
     }
     // Upper reflections move in the same direction and at the same
     // speed as the base water. Both sample the same continuous length.
     const a=ease(5.9,7.4,b.u)*ease(13,12.15,b.u)
     if(a>0){
       c.scale(-1,1)
       c.globalAlpha=s.show*a*.52*edge
       const du=256/285
       const au=256*fract((b.s-pad)/285-flow+.18)
       c.drawImage(arch,au,0,du*w,96,-pad,-.66*radius,w,1.32*radius)
     }
     c.restore()
   }
   // Reflected caustic filaments attach to, and move between, the same joints.
   const range=front?[.14,6.6]:[6.6,13],len=range[1]-range[0]
   for(let i=0;i<(s.q<.25?21:41);i++){
     const [a,m,n,u,h]=grains[i],x=fract(a+flow*.5),k=range[0]+x*len
     const g=min(j.length-2,floor(k*max(1,(j.length-1)/max(.1,s.head.u))))
     if(g<0||k>s.head.u)continue
     let b=j[g],d=j[g+1],r=sat((k-b.u)/(d.u-b.u))
     const v=(m<.5?-1:1)*(.17+n*.44)*b.r,angle=atan2(b.dy,b.dx)
     const px=b.x+b.dx*r-v*sin(angle),py=b.y+b.dy*r+v*cos(angle)
     const alpha=sin(PI*x)*(.23+.55*h)*(.74+.26*sin(phase*3+13*a))
     glow(c,px,py,4+u*23,1+3*h,alpha,angle-.22*(n-.5))
   }
   c.restore()
 }
 function head(c,s){
   if(s.show<.002)return
   const {head:h,pitch,inflate:z,phase,early,strike,gust,f}=s
   c.save();c.globalAlpha*=s.show;c.translate(h.x,h.y);c.rotate(pitch);c.scale(z,z)
   if(early){
     const pull=ease(33,44,f)
     c.scale(.94+.1*pull,.86+.15*pull)
     c.drawImage(profile,-58,-85)
     bloom(c,48,-13,36,.36+.24*cos(phase))
   }else{
     c.translate(-77,-86)
     // A pressure fold continues into the base of the crest, so the neck
     // stays attached even when the head pitches up to roar.
     c.save();c.translate(72,84);c.rotate(.87-pitch)
     c.drawImage(veil,193,2,61,92,-33,-29,53,56);c.restore()
     // Crest is hinged at the outer brow. Let the jaw extend opposite the
     // snout instead of scaling the complete head with each roar.
     c.save();c.translate(83,90);c.rotate(.071*sin(phase-.69)+.086*gust)
     c.scale(1+sin(phase)*.056,1+cos(phase+.2)*.08)
     c.drawImage(crest,-83,-90);c.restore()
     c.save();c.translate(95,103);c.rotate(.04*cos(phase)+.095*strike)
     c.scale(1,.9+.072*sin(phase+.52)+.20*strike)
     c.drawImage(jaw,-95,-103);c.restore()
     c.drawImage(face,0,0)
     bloom(c,77,86,24+6*gust,.35+.14*sin(phase*2)+.11*gust)
     glow(c,69,127,33+25*strike,71+23*strike,.08+.16*strike)
   }
   c.restore()
 }

// Offsets in 800x450 stage coordinates, registered to the existing bank
// (including its own motion) and the moment the visible ankle meets foam.
function contactBank(c,s,rear=false){
 const {f,early}=s
 const z=early?track(f,[[0,0],[11,0],[14,14],[16,16],[19,19],[21,15],[24,24],[26,28],[29,50],[32,69],[35,67],[39,46],[41,54],[45,65],[48,58],[53,48],[57,48],[60,50],[64,64],[68,65]]):
   track(f,[[68,16],[78,19],[90,12],[100,13],[109,20],[122,24],[135,29],[143,25],[156,17],[168,14],[180,12],[186,13],[189,18],[193,37],[196,43],[202,32],[209,23],[214,26],[220,23],[228,17],[236,24],[241,30],[244,23],[248,14],[252,12],[266,16],[280,23],[295,29],[306,29],[314,32],[320,29],[328,23],[341,15],[352,13],[360,12]])
 const slope=early ? .079 : .013
 const lift=track(f,[[0,0],[26,0],[31,4],[34,10],[38,27],[40,18],[43,10],
 [48,13],[51,10],[56,7],[60,7],[63,12],[66,21],[68,14],[72,5],[75,3],[90,3],[115,3],[135,5],[145,5],
 [168,3],[180,3],[190,5],[196,11],[202,11],[207,5],[218,1],[238,1],[245,5],
 [252,3],[273,3],[290,1],[298,4],[307,8],[315,8],[323,4],[339,2],[360,3]])
 c.save()
 c.transform(1,slope,0,1,0,z-lift-slope*(early?370:404))
 if(rear)bank(c,s)
 else mistLayer(c,s,2)
 c.restore()
}

 function bank(c,s){
   const {time,phase,gust,f,q,early,flow}=s
   const dx=sin(phase)*7-8*gust,dy=4*cos(phase)+10*gust-5-6*s.power+(early?track(f,[[0,256],[14,108],[24,46],[29,71],[38,95],[45,18],[53,44],[66,80],[69,62]]):0)
   c.save()
   c.translate(dx,dy)
   // A raised foreground crest covers the shoe contact and lengthens into
   // the bank. Keep the texture continuous beneath the moving heel.
   const peak=397+11*sin(phase+.63),amplitude=25-7*gust-2*cos(phase)
   const liftAt=x=>42*ease(438,662,x)-amplitude*Math.exp(-(((x-peak)/118)**2))
   for(let x=-18;x<818;x+=22){
     const h=liftAt(x)-(early?11:6),slope=(liftAt(x+22)-liftAt(x))/22
     c.save();c.transform(1,slope,0,1,0,h-slope*x)
     c.drawImage(tide,(x+18)*tide.width/836,0,22.7*tide.width/836,tide.height,x,202,22.7,317.3)
     c.restore()
   }
   // Crest spray rides above the ankles, occluding the heel at contact.
   for(let i=0;i<(q<.25?34:62);i++){
    const [u,v,w,a,m]=grains[i]
    const t=fract(u+time*(1+(i%3===0)))
    const x=166+v*247+t*89,y=311+max(0,x-273)*.37-(53*w+14)*4*t*(1-t)+9*a
    const life=sin(PI*t)
    glow(c,x,y,2+3*m,1.6+8*m,life*(.46+.53*a),atan2(-89,4*(53*w+14)*(2*t-1)))
   }
   c.restore()
 }
 // Trace each wave as one tapered ribbon. Speeds differ across the rim so the
 // upper crest separates into spray while the lower half thins out in flight.
 function ripple(c,x,y,w,h,rad,alpha,start,end,weight){
   if(alpha<=.004||w<=0||h<=0)return
   c.save();c.translate(x,y);c.rotate(rad);c.globalAlpha*=alpha
   const n=Math.ceil((end-start)*13),step=(end-start)/n
   const v0=start*4.3+w*.018
   const rim=[]
   for(let i=0;i<=n;i++){
     const u=i/n,v=start+i*step,cs=cos(v),sn=sin(v)
     const k=weight*sin(PI*u),j=sin(v*6+v0),d=sin(v*17-v0*2)
     const off=k*(.30*j+.075*d+.34*cos(v*3+v0))
     const r=k*(1-.64*sn)*(.75+.17*sin(7*v-v0)+.1*d)
     rim.push([(w+off)*cs,(h+off)*sn,cs*r,sn*r,k*j*.5])
   }
   function ribbon(lo,hi,drift,ink){
     c.beginPath()
     for(let i=0;i<=n;i++){
       const [px,py,a,b,j]=rim[i],k=lo+j*drift
       c.lineTo(px+a*k,py+b*k)
     }
     for(let i=n;i>=0;i--){
       const [px,py,a,b,j]=rim[i],k=hi+j*drift
       c.lineTo(px+a*k,py+b*k)
     }
     c.closePath();c.fillStyle=ink;c.fill()
   }
   ribbon(-2.7,2.5,.08,'#8ce1ff26')
   ribbon(-1.3,.56,.045,'#145482c9')
   ribbon(-.58,.9,.07,'#4daadf9f')
   ribbon(.07,.47,.095,'#dcffff99')
   ribbon(1.42,1.69,.22,'#ddf9ff79')
   c.save();c.globalAlpha*=.52
   for(let i=0;i<n;i++){
     const [px,py,a,b]=rim[i],[nx,ny]=rim[i+1],len=hypot(nx-px,ny-py)
     const size=hypot(a,b)*2
     if(size<.1)continue
     c.save();c.translate(px,py);c.rotate(atan2(ny-py,nx-px))
     c.drawImage(veil,256*fract(i*.043+v0*.14),0,2*len,96,-.8,-size,len+1.6,2*size)
     c.restore()
   }
   c.restore()
   for(let i=1;i<n;i+=3){
     const [px,py,a,b,j]=rim[i]
     glow(c,px+a*j*1.5,py+b*j*1.5,2+abs(j)*2,1.1+abs(j)*.43,.84,atan2(a,-b))
   }
   c.restore()
 }
 // Wisps follow the outside edge of the crest. Each travels forward through
 // the spline continuously; spray in front and behind is occluded separately.
 function spindrift(c,s,front){
   if(s.show<.01)return
   const bones=s.joints,n=bones.length-1
   if(n<5)return
   c.save()
   for(let i=0;i<(s.q<.33?54:84);i++){
     const [a,b,d,m,k]=grains[i],u=fract(a+s.flow*.5)
     const p=(front?.5:6.6)+u*(front?6.1:6.25)
     if(p>s.head.u)continue
     const j=min(n-1,floor(p*n/s.head.u)),g=bones[j],v=atan2(g.dy,g.dx),f=sat((p-g.u)/(bones[j+1].u-g.u))
     const z=(b>.5?1:-1)*(.4+d*.56)*g.r
     const x=g.x+g.dx*f-z*sin(v),y=g.y+g.dy*f+z*cos(v)
     const width=(front?3:2)+m*(front?26:16)
     glow(c,x,y,width,.8+2*k,s.show*sin(u*PI)*(.4+.46*m),v-.14+.35*b)
     if(!front||k<.46)continue
     const ox=x+sin(v)*z*.32,oy=y-cos(v)*z*.22
     glow(c,ox,oy,3*d+1,3*d+1,s.show*.82*sin(u*PI))
   }
   c.restore()
 }
 // The dilating front has a dark outer bank and two sharper light rims.
 // Each surge opens from a small wet ring then rips apart twice. Graduated
 // speeds keep the leading wall of air ahead of the later curls of water.
 function roar(c,s){
   const {t,head}=s
   if(t<22||t>56)return
   const x=head.x-48,y=head.y+49
   for(let i=0;i<5;i++){
     const v=t-[23.8,28.3,30,35.8,39.9][i]
     const u=v/21
     if(u<0||u>1)continue
     const amp=ease(0,.084,u)*ease(i<3?1:.77,i<3?.56:.29,u)*(.83-i*.087)
     if(amp<.008)continue
     const cx=353-263*u-245*u*u,cy=151+15*sin(u*PI)+i*2
     const xr=39+121*u,yr=xr*1.24,turn=.41*u+i*.7
     const begin=-3.5+.75*u+.46*cos(turn)
     // Broken upper rim. Spiral tails are occluded by the lower coil.
     ripple(c,cx,cy,xr,yr,-.24,amp,begin,-.04-.45*i/4,2.42)
     ripple(c,cx-2,cy-3,xr*1.06,yr*1.01,-.25,amp*.8,begin+.64,-.48,1.37)
     ripple(c,cx,cy,xr,yr,-.24,amp*.9,.14-.4*sin(turn),2.29-.24*u,3.1)
     ripple(c,cx-3,cy,xr*1.04,yr*1.12,-.24,amp*.48,1.14,2.69,1.32)
     for(let j=0;j<20;j++){
       const [a,b,d,m]=grains[(j+i*17)%grains.length],v=a*1.85*PI+u
       const r=.94+.23*sin(v+turn)*m
       const px=xr*cos(v)*r,py=yr*sin(v)*r
       const cx2=cx+px*.97+py*.24,cy2=cy+py*.97-px*.24
       const theta=atan2(yr*cos(v),-xr*sin(v))-.24
       glow(c,cx2,cy2,3+16*b,1.5+3.4*d,amp,theta)
       if(m>.77)bead(c,cx2,cy2,1+2.6*d,theta,amp)
     }
   }
   const z=ease(26,33,t)*ease(49,37,t)
   c.save();c.globalCompositeOperation='screen'
   for(let i=0;i<4;i++){
     const u=sat((t-27-.7*i)/16)
     const cx=396-223*u+15*sin(t*.35+i),cy=148+(i-1.5)*21+4*sin(t*.59)
     const k=.4+1.4*sin(PI*u)
     glow(c,cx,cy,121*k,25,.72*z,.05-i*.109)
     glow(c,cx+23,cy,93*k,45,.47*z,.05-i*.109)
   }
   for(let i=0;i<20;i++){
     const [a,b,d,m]=grains[i],u=fract(a+(t-23)/13)
     glow(c,x+12-456*u,y+u*(b*180-85)+d*16,(.45+m)*119,4+13*m,z*sin(PI*u)*.85,(85-180*b)/456)
   }
   c.restore()
   for(let i=0;i<21;i++){
     const [a,b,d,m]=grains[i]
     const u=(t-27-15*a)/(5+6*d)
     if(u<=0||u>=1)continue
     const px=x-352*u,py=y+u*(b*141-60)+24*u*u
     const size=1.75+5*d
     bead(c,px,py,size,PI+(60-141*b)/352,.66*z*sin(u*PI))
   }
 }


 function bead(c,x,y,r,heading,alpha){
   if(r<1||alpha<.01)return
   c.save()
   c.translate(x,y);c.rotate(heading-PI-.27);c.globalAlpha*=sat(alpha)
   const d=r*.069,stretch=1+.36*sat((r-4)/11)
   c.scale(d*stretch,d)
   glow(c,8,0,81,43,.61,.12)
   c.drawImage(jet,179,10,57,35,-17,-16,57,35)
   c.restore()
 }
 // The forward roar changes the silhouette of both the snout and the
 // gill fan. The atlas carries only these wet patches, registered at the
 // eye. They travel continuously with the tracked end of the water spine.
 const casting=assets['fx-casting.webp'],lungeArt=assets['fx-lunge.webp']
 function poseTile(c,tex,index,w,h,stride,x,y,width,height){
   const i=Math.round(index)
   tile(c,tex,(i%stride)*(w+4)+2,floor(i/stride)*(h+4)+2,w,h,x,y,width,height)
 }
 function bellow(c,s){
   const {t,head:h}=s
   // Do not dissolve between dissimilar jaw poses. Follow the eye joint
   // through the foreshortened launch with exactly one silhouette.
   if(t<22.65||t>=64.65)return head(c,s)
   c.save()
   const strike=ease(22.65,25.7,t),settle=ease(59,64.65,t)
   c.translate(h.x+8*ease(21,27,t)*ease(55,47,t),h.y)
   c.rotate(-.26*(1-strike)+.03*settle)
   c.scale(.74+.26*strike-.03*settle,.78+.22*strike-.03*settle)
   c.translate(-h.x,-h.y)
   const index=max(0,min(t-25,39))
   const angle=track(t,[[24,0],[30,.07],[38,.27],[44,.38],[51,.55],[55,.48],[61,.12],[64,.03]])
   const cx=h.x-8,cy=h.y+13
   c.save()
   c.translate(cx,cy);c.rotate(angle)
   glow(c,-3,42,94,121,.67)
   glow(c,-5,46,62,77,.78)
   c.restore()
   const d=1+.035*ease(25,30,t)*ease(53,39,t)
   c.save()
   c.translate(h.x-10,h.y-8);c.rotate(.88)
   c.drawImage(veil,193,2,61,92,-24,-23,49,50)
   c.restore()
   // The free end of the flowing throat has a sharp lower lip. Its
   // underside is a separate hinged piece, even during foreshortening.
   const lip=track(t,[[25,-8],[31,-13],[37,-31],[44,-45],[49,-56],[52,-60],[56,-47],[60,-25],[64,-18]])
   const opening=track(t,[[25,120],[31,122],[37,120],[44,117],[49,97],[52,89],[56,90],[60,95],[64,103]])
   c.save();c.translate(h.x+d*lip,h.y+opening*d)
   c.rotate(atan2(-lip-6,opening-24))
   c.scale(.96,d*opening/111)
   c.drawImage(jaw,-79,-186)
   c.restore()
   poseTile(c,lungeArt,index,232,228,8,h.x-98*d,h.y-103*d,232*d,228*d)
   bloom(c,h.x,h.y,27,.46)
   glow(c,h.x-3-33*angle,h.y+55,39,81,.32+.15*sin(t*.51),angle)
   c.restore()
 }
 // From the dry cut in the original action. A broad bloom sits behind the
 // shoulders, while only the fast leading wave passes across the sleeves.
 function cast(c,s,front,nib){
   const {t}=s
   if(t<32||t>79)return
   const [x,y]=nib&&nib.length===2?[nib[0]*.5,nib[1]*.5]:[235,42]
   const charge=ease(33,46,t)*ease(52,46,t)
   const release=ease(48,51,t)*ease(59,54,t)
   const tail=ease(33,46,t)*ease(73,61,t)
   const art=ease(38,44,t)*ease(69,64,t)
   const tick=max(0,min(29,t-39))
   if(!front){
     c.save()
     glow(c,403,182,339,284,.5*tail+.31*release)
     glow(c,413,174,262,238,.21*tail+.41*release)
     for(let j=0;j<31;j++){
       const [a,b,v,r]=grains[j]
       const u=fract(a+(t-35)*.026)
       const angle=b*tau+.023*t,w=37+u*130+43*release
       const px=403+w*cos(angle),py=166+w*.8*sin(angle)
       glow(c,px,py,(23+v*81)*(1.6-u),4+r*26,tail*(.18+release*.25)*sin(PI*u),angle)
     }
     for(let i=0;i<3;i++){
       const v=t*.132+i*2.1
       ripple(c,382,224,128+30*release+i*8,184+i*14,-.35,tail*.32,v,v+1.72,3)
     }
     if(art>0){
       c.globalAlpha=art
       poseTile(c,casting,tick,464,238,5,0,0,580,297)
     }
     c.restore()
     return
   }
   if(charge>.02){
     bloom(c,x,y,52,charge*.76)
     for(let i=0;i<5;i++){
       const [a,b,d]=grains[i],u=fract(a+t*.061)
       const angle=b*tau+t*.11,r=(1-u)*(42+41*d)
       const px=x+cos(angle)*r,py=y+sin(angle)*r
       bead(c,px,py,3+d*5,angle+PI,charge*sin(u*PI)*.73*ease(33,53,hypot(px-404,py-70)))
     }
     bead(c,x,y,3+9*charge,-2.74,charge)
   }
   if(release>.001){
     const axis=x=>78+.27*(x-305)
     c.save()
     c.beginPath();c.moveTo(0,0);c.lineTo(270,0)
     c.lineTo(358,72);c.quadraticCurveTo(389,101,437,96);c.lineTo(520,107);c.lineTo(543,174)
     c.lineTo(316,114);c.lineTo(242,127);c.lineTo(0,128);c.closePath();c.clip()
     c.globalAlpha=release
     poseTile(c,casting,tick,464,238,5,0,0,580,297)
     c.restore()
     const lead=450-548*ease(47,54,t),end=550-592*ease(53,61,t)
     c.save();c.globalCompositeOperation='screen'
     for(let j=0;j<25;j++){
       const [a,b,h,r]=grains[j],u=fract(a+t*.073)
       const px=lerp(end,lead,u),py=axis(px)+(b-.5)*46
       glow(c,px,py,80+134*h,6+26*r,release*(.34+.52*h)*sin(PI*u)*ease(66,87,py+.2*(396-px)),.26+(a-.5)*.05)
     }
     c.restore()
   }
   for(let i=0;i<19;i++){
     const [a,b,d,m]=grains[i]
     const u=(t-47-i*.57)/(13+10*d)
     if(u<0||u>1)continue
     const px=520-u*556,py=172+u*(335*b-264)+23*u*u
     const amp=sin(PI*u)*.68
     const face=ease(0,28,hypot(px-402,py-65)-41)
     glow(c,px,py,8+27*a,2+8*m,amp*face,atan2(264-b*335,556))
   }
 }


 // A six-sample ribbon follows the tracked tip, even after the wrist
 // changes direction. Never accumulate the previous render on the canvas.
 const brushTrack=[[[243.08,64.25],[243.5,64.16],[243.91,64.09],[244.3,65.04],[244.67,68.01],[245,72],[242.65,78.56],[256.03,60.07],[281.03,36.71],[305.13,30.3],[328,22],[367,17],[402,25],[434,29],[450,35],[465,43],[446,24],[377,-3],[331,-10],[261,20],[243,37],[242.39,37],[241.89,37],[241.5,37],[241.22,37],[241.06,37],[241,37],[241,37],[241,37],[241,37],[241,37],[241,37],[241,37]],[[263,31.36],[263,31.64],[262.95,32.4],[262.56,33.19],[261.25,34.61],[259.89,35.92],[255.33,40.93],[249.03,49.37],[241.06,64.05],[243.98,91.14],[244.34,95.69],[245,99],[246,87],[254.71,72.5],[261.79,58.41],[267.01,52.8],[281.1,45.66],[288.54,40.3],[298,38],[308,39],[320,36],[332,37],[331.45,38.31],[302.47,20.62],[261.15,13.99],[253.25,41.38],[256.17,55.11],[254.92,60.62],[254.06,66.21],[254.06,66.21],[254.06,66.21],[254.06,66.21],[254.06,66.21],[255,66],[255,66.19],[255,66.7],[255,67.42],[255,68.22]]]
 function trace(c,s,nib){
   const {t}=s
   const strength=s.atk?ease(12,20,t)*ease(36,26,t):ease(32,43,t)*ease(61,51,t)
   if(strength<.001||!nib)return
   const pts=s.atk?brushTrack[0]:brushTrack[1]
   const at=t=>{
     if(trackNib){const n=trackNib(t+(s.atk?180:252));return [n[0]/2,n[1]/2]}
     const index=t-(s.atk?5:25),i=floor(index),v=index-i
     const a=pts[i],b=pts[i+1]||a
     return [lerp(a[0],b[0],v),lerp(a[1],b[1],v)]
   }
   c.save();c.globalCompositeOperation='screen'
   let a=at(t-7)
   for(let j=1;j<=7;j++){
      const b=j===7?[.5*nib[0],.5*nib[1]]:at(t-7+j),z=j/8
      for(let k=0;k<=1;k++){
        c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineCap='round'
        c.lineWidth=(k?1.28:6)*z;c.strokeStyle=k?'#d7ffff':'#159bae'
        c.globalAlpha=(k?.85:.35)*z*strength;c.stroke()
      }
      for(let k=0;k<4;k++){
        const p=t-j+1+17*k
        c.globalAlpha=strength*z*(.33+.47*cos(p)**2)
        c.fillStyle='#acf2ff';c.beginPath()
        c.arc(a[0]+(1-z)*17*cos(p*33),a[1]+(1-z)*(15*sin(p*3)+6),.47+cos(p)**2*1.3,0,tau);c.fill()
      }
      a=b
   }
   c.restore()
 }


 function flash(c,f){
   if(f<66||f>=70)return
   const a=ease(66,67,f)*ease(70,69,f),k=1.03+.02*(f-66)
   c.save();c.globalAlpha*=a
   c.translate(473,140);c.scale(k,k)
   c.drawImage(impact,-473,-140,800,450)
   c.restore()
 }
 function paint(c,frame,pass,quality=1,nib){
   const s=last&&last.f===frame&&last.q===quality?last:(last=pose(frame,quality))
   c.save();c.scale(2,2)
   if(pass==='back')valley(c,s)
   if(pass==='rear'){
     contactBank(c,s,true);if(!s.early){c.save();c.globalCompositeOperation='screen';glow(c,394+6*sin(s.phase),351+21*s.gust,214,93,.19,-.19);c.restore()}
     petalsLayer(c,s,false);coil(c,s,false);mistLayer(c,s,0);spindrift(c,s,false)
     if(s.early&&s.head.u>=6.6)head(c,s)
     if(s.skill)cast(c,s,false,nib)
   }
   if(pass==='front'){
     if(!s.early)(s.atk?bellow:head)(c,s)
     coil(c,s,true);mistLayer(c,s,1);spindrift(c,s,true)
     if(s.early&&s.head.u<6.6)head(c,s)
     contactBank(c,s)
     // Fine mist at the ankle and in the bend beneath the brush.
     c.save();c.globalCompositeOperation="screen"


     if(!s.early){
       glow(c,200-46*s.gust,121,71,108,.34*s.show,.4)
       glow(c,634,328,208,94,.17*s.show,.6)
     }
     c.restore()
     if(s.atk)roar(c,s)
     if(s.skill)cast(c,s,true,nib)
     if(s.atk||s.skill)trace(c,s,nib)
     petalsLayer(c,s,true)
     flash(c,frame)
   }
   c.restore()
 }
 return {paint,dispose(){last=null;turnSurface=null}}
}
