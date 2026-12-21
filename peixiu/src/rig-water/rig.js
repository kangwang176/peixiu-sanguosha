'use strict'
// Real-time water rig. Stage coordinates below are the survey plate (800 by 450).
// The visible spine runs continuously from the bottom curl to the jaw joint.
// Its last bone carries the skull, crest, hanging lower jaw and eye reflections.
// The bend behind the hand separates the front water from the far coil.
const CCWater=assets=>{
 const {PI,sin,cos,min,max,abs,atan2,hypot,floor,pow}=Math,tau=2*PI
 const material=part=>assets['water-'+part+'.webp']
 const [mid,late,glints,stream,veil,tide,face,jaw,crest,profile]=['mid','late','glints','stream','veil','tide','fang','jaw','crest','profile'].map(material)
 const lerp=(a,b,f)=>a+(b-a)*f, sat=t=>max(0,min(1,t))
 function ease(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
 const fract=x=>x-floor(x)
 function track(t,k){
   let i=0;while(i<k.length-2&&k[i+1][0]<t)i++
   const a=k[i],b=k[i+1],u=sat((t-a[0])/(b[0]-a[0]))
   return lerp(a[1],b[1],u)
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
   const show=early?ease(31,34,f):skill?1-ease(27,35,t)*ease(83,70,t):1
   const lead=early?track(f,tipTrack):13
   const liftWave=ease(37,57,f)
   const points=idle.map(([x,y,r],i)=>{
     const arch=ease(6,10,i),coil=ease(9,13,i),rear=ease(4,8,i)
     // Angular lag and lateral pressure travel along the spine. The first and
     // last derivatives of each resting channel coincide at the loop boundary.
     const a=phase-i*.52
     let u=x+sin(a)*(6+6*rear)+4*cos(2*a)-gust*(59*coil+22*rear)+tug*21*rear+power*18*rear
     let v=y+7*cos(a)+3*sin(a*2)+enter*(10-8*rear)+gust*(15-43*arch)+tug*(29-41*rear)+power*(28*arch-25*rear)
     if(early){
       u=lift[i][0]+cos(a)*7+ease(55,66,f)*15*rear
       v=lift[i][1]+sin(a)*7+liftWave*(78-71*ease(6,9,i))+ease(57,65,f)*32*arch
       r=lift[i][2]
     }
     const radius=r*(1+sin(a+.9)*.09+.04*sin(phase*3+i*.85)+strike*.22+power*.16)
     return [u,v,radius]
   })
   if(!early){
     points[13][0]=542+8*sin(phase)+6*(1-cos(phase*2))-50*gust+15*tug+power*6
     points[13][1]=81+6*sin(phase-.1)-16*gust+39*ease(37,54,t)*(atk?ease(68,54,t):0)-6*tug+4*power
     points[12][0]=points[13][0]-17+7*sin(phase-.55)
     points[12][1]=points[13][1]-35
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
   const head=joints[joints.length-1],neck=bone(max(0,lead-.58))
   const pitch=early?atan2(head.y-neck[1],head.x-neck[0]):.076*sin(phase+.5)+.21*gust-.28*tug
   const inflate=1+.14*gust+.12*strike+.025*sin(phase)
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
     const rise=track(f,upTrack),scale=1.095-.091*ease(1,62,f)
     const zoom=1+1.55*ease(18,0,f),pw=836*scale*zoom
     // Initial tilt uses a continuous optical push into the mid sky plate.
     c.drawImage(mid,400-pw/2,-32+min(0,rise-10),pw,zoom*(508-min(0,rise-10)))
   }else{
     const shake=s.strike*4*sin(2*t)
     c.drawImage(late,-15+2*sin(phase)+shake,-23+1.5*cos(phase),830,481)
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
 function coil(c,s,front){
   if(s.show<.001)return
   const {joints:j,phase,flow}=s
   c.save();c.globalAlpha*=s.show

   for(let i=0;i<j.length-1;i++){
     const b=j[i]
     if((b.u<6.6)!==front||b.len<.02)continue
     let angle=atan2(b.dy,b.dx)
     const bend=i&&i+1<j.length-1?abs(sin(atan2(j[i+1].dy,j[i+1].dx)-angle)):0
     const radius=.5*(b.r+j[i+1].r),pad=max(.92,min(.65*b.len,.6*radius*bend))
     const w=b.len+pad*2,uv=256*fract(flow-b.s/285-.16)
     c.save()
     c.translate(b.x,b.y);c.rotate(angle)
     c.scale(-1,-1)
     const peel=ease(5.8,7.4,b.u)
     if(peel<1)c.drawImage(stream,uv+54-w*.89,0,w*.89,96,-b.len-pad,-.66*radius,w,1.32*radius)
     if(peel>0){
       c.globalAlpha*=peel
       c.drawImage(veil,uv+54-w*.89,0,w*.89,96,-b.len-pad,-.66*radius,w,1.32*radius)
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
     bloom(c,77,86,24+13*gust,.48+.19*sin(phase*2)+.15*gust)
     glow(c,69,127,33+47*strike,71+35*strike,.09+.49*strike)
   }
   c.restore()
 }

 function bank(c,s){
   const {time,phase,gust,f,q,early,flow}=s
   const dx=sin(phase)*7-8*gust,dy=4*cos(phase)+10*gust-5-6*s.power+(early?track(f,[[0,175],[14,97],[24,46],[29,71],[38,95],[45,18],[53,44],[66,80],[69,62]]):0)
   c.save()
   c.translate(dx,dy)
   c.drawImage(tide,-21,172,846,298)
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
 // The broken foam of a vortex, winding in the direction of the brush.
 function ripple(c,x,y,w,h,rad,alpha,start,end,weight){
   if(alpha<=0||w<=0||h<=0)return
   c.save();c.translate(x,y);c.rotate(rad);c.globalAlpha*=alpha
   const n=Math.ceil((end-start)*7),size=weight*2.9,step=(end-start)/n
   for(let i=0;i<n;i++){
     const u=i/n,v=start+u*(end-start),a=1+.014*sin(7*v+start)
     const px=w*cos(v)*a,py=h*sin(v)*a
     const dx=w*cos(v+step)-px,dy=h*sin(v+step)-py
     const len=hypot(dx,dy)
     const r=size*(.14+.88*sin(PI*u))*(.89+.27*sin(6*v)+.14*cos(39*v))
     c.save();c.translate(px,py);c.rotate(atan2(dy,dx))
     c.drawImage(stream,256*fract(i*.074),0,len*1.4,96,-1,-r*.69,len+2,1.38*r)
     c.restore()
   }
   c.restore()
 }
 function roar(c,s){
   const {t,head,phase}=s
   if(t<20||t>59)return
   const x=head.x-8,y=head.y+57
   const start=ease(20,24,t),end=ease(59,38,t)
   // Repeated compression fronts propagate from the open mouth. The head
   // is kept to the right of the performer's face, even at full extension.
   for(let n=0;n<4;n++){
     const u=(t-20-n*3.5)/23
     if(u<0||u>1)continue
     const cx=x-570*u,cy=y+61*u,xr=6+120*u,yr=12+225*u,amp=ease(0,.14,u)*ease(1,.59,u)*.89
     ripple(c,cx,cy,xr,yr,-.34,amp,.62+u,5.64+u,3.7)
     ripple(c,cx+3,cy,xr*.89,yr*.92,-.36,amp*.82,-2.76+u,-.6+u,2.3)
     ripple(c,cx-6,cy,xr*1.09,yr*1.02,-.37,amp*.52,2.6-u,5.3-u,1.25)
     for(let i=0;i<16;i++){
       const [a,b,d]=grains[i]
       const v=a*1.85*PI+u
       const px=xr*cos(v),py=yr*sin(v)
       glow(c,cx+px*.94+py*.33,cy+py*.94-px*.33,5+18*b,1.5+3*d,amp,atan2(yr*cos(v),-xr*sin(v))-.32)
     }
   }
   for(let i=0;i<26;i++){
     const [a,b,d,m]=grains[i],u=fract(a+(t-21)/13)
     const px=x+12-540*u,py=y+u*(b*275-107)+d*16
     glow(c,px,py,(.43+m)*138,9+15*m,start*end*sin(PI*u)*.77,(107-275*b)/540)
   }
   bloom(c,x-12,y,70,start*end*.56)
 }
 function drop(c,x,y,r,heading,opacity){
   if(r<1||opacity<=.02)return
   sprite(c,1,x,y,r*1.56,r*1.88,heading,opacity)
   glow(c,x+.27*r*cos(heading),y+.27*r*sin(heading),r*1.08,r*.68,opacity*.34,heading)
 }
 function drops(c,s,front,nib){
   const t=s.t
   if(t<24||t>88)return
   const [x,y]=nib&&nib.length===2?[nib[0]*.5,nib[1]*.5]:[235,42]
   const charge=ease(24,47,t)*ease(55,47,t)
   const release=ease(44,49,t)*ease(77,57,t)
   if(!front){
     const amount=ease(26,37,t)*ease(81,65,t)
     bloom(c,409,172,260,(.19*charge+.25*release))
     for(let i=0;i<2;i++){
       let v=t*.135+i*PI
       ripple(c,401,208,108+36*release+i*21,190+i*17,-.35,amount*.67,v,v+2.8,3)
     }
     for(let i=0;i<28;i++){
       const [a,b,h,u,w]=grains[i]
       const g=fract(a+(t-28)*.012)
       const r=(.61+.54*w)*(.99+.12*sin(t*.12+a))*(1-.5*charge+.47*release)
       drop(c,404+cos(g*tau)*178*r,176+sin(g*tau)*126*r,6+13*b,g*tau+1.02,amount*(.69+.29*u))
     }
     return
   }
   // A single orb gathers on the ferrule. Each released drop follows
   // its own ballistic trajectory and keeps a bright meniscus.
   if(charge>.02){
     bloom(c,x,y,74,charge*.65)
     for(let i=0;i<13;i++){
       const [a,b,d]=grains[i],u=fract(a+t*.061)
       const angle=b*tau+t*.11,r=(1-u)*(45+63*d)
       drop(c,x+cos(angle)*r,y+sin(angle)*r,7+d*6,angle+PI,charge*sin(u*PI))
     }
     drop(c,x,y,9+27*charge,-2.74,charge)
   }
   const ox=251,oy=69
   for(let i=0;i<16;i++){
     const [a,b,d,m]=grains[i]
     const u=(t-46-i*.71)/(17+d*8)
     if(u<0||u>1)continue
     const px=ox-u*347,py=oy+u*(204*b-106)+77*u*u
     const r=(i===0?39:8+17*a)*(1+.45*u),rot=PI+atan2(106-b*204-154*u,347)
     const amp=ease(0,.082,u)*ease(1,.74,u)
     glow(c,px+r*.47,py,r*2.25,r*.61,amp*.53,rot)
     drop(c,px,py,r,rot,amp)
   }
 }
 function flash(c,f){
   if(f<66||f>=70)return
   const intensity=ease(66,68,f)*ease(70,68.3,f)
   c.save()
   c.fillStyle='rgba(213,244,255,'+(.96*intensity)+')'
   c.fillRect(-12,-24,824,490)
   bloom(c,519,155,710,intensity)
   c.restore()
 }
 function paint(c,frame,pass,quality=1,nib){
   const s=last&&last.f===frame&&last.q===quality?last:(last=pose(frame,quality))
   c.save();c.scale(2,2)
   if(pass==='back')valley(c,s)
   if(pass==='rear'){
     petalsLayer(c,s,false);coil(c,s,false)
     if(s.early&&s.head.u>=6.6)head(c,s)
     if(s.skill)drops(c,s,false,nib)
   }
   if(pass==='front'){
     if(!s.early)head(c,s)
     coil(c,s,true)
     if(s.early&&s.head.u<6.6)head(c,s)
     bank(c,s)
     if(s.atk)roar(c,s)
     if(s.skill)drops(c,s,true,nib)
     petalsLayer(c,s,true)
     flash(c,frame)
   }
   c.restore()
 }
 return {paint,dispose(){last=null}}
}
