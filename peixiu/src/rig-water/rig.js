'use strict'
// Real-time water rig. Stage coordinates below are the survey plate (800 by 450).
// The visible spine runs continuously from the bottom curl to the jaw joint.
// Its last bone carries the skull, crest, hanging lower jaw and eye reflections.
// The bend behind the hand separates the front water from the far coil.
const CCWater=assets=>{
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
       c.globalAlpha*=peel*(front?1:.77)
       c.drawImage(veil,uv+54-w*.89,0,w*.89,96,-b.len-pad,-.66*radius,w,1.32*radius)
     }
     // Tangent-aligned upper material from the repaired reach behind the
     // brush. Blend a second, finer strand over the first at the bend.
     if(!front){
       const a=ease(6.6,7.25,b.u)*ease(13,12.15,b.u)
       c.scale(-1,1)
       c.globalAlpha=s.show*a*.63
       const span=256*(j[i+1].u-b.u)/6.4
       const au=256*fract((b.u-6.6)/6.4+.042*sin(phase-1.5))-span*pad/b.len
       c.drawImage(arch,au<0?au+256:au,0,span*w/b.len,96,-pad,-.66*radius,w,1.32*radius)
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
     const h=liftAt(x),slope=(liftAt(x+22)-h)/22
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
     const j=min(n-1,floor(p*n/s.head.u)),g=bones[j],v=atan2(g.dy,g.dx)
     const z=(b>.5?1:-1)*(.4+d*.56)*g.r
     const x=g.x-z*sin(v),y=g.y+z*cos(v)
     const width=(front?3:2)+m*(front?26:16)
     glow(c,x,y,width,.8+2*k,s.show*sin(u*PI)*(.4+.46*m),v-.14+.35*b)
     if(!front||k<.46)continue
     const ox=x+sin(v)*z*.32,oy=y-cos(v)*z*.22
     glow(c,ox,oy,3*d+1,3*d+1,s.show*.82*sin(u*PI))
   }
   c.restore()
 }
 // The dilating front has a dark outer bank and two sharper light rims.
 function roar(c,s){
   const {t,head}=s
   if(t<23||t>51)return
   const x=head.x-36,y=head.y+47
   for(let i=0;i<3;i++){
     const u=(t-23-i*2.2)/19
     if(u<0||u>1)continue
     const cx=x-u*594,cy=y+41*u,xr=7+133*u,yr=13+233*u
     const amp=ease(0,.18,u)*ease(1,.57,u)*.76
     ripple(c,cx,cy,xr,yr,-.34,amp,.56+u,5.57+u,4.6)
     ripple(c,cx+3,cy,xr*.87,yr*.93,-.36,amp*.68,-2.76+u,-.6+u,2.7)
     ripple(c,cx-6,cy,xr*1.14,yr*1.06,-.34,amp*.46,2.6-u,5.3-u,1.9)
     for(let j=0;j<13;j++){
       const [a,b,d]=grains[j],v=a*1.85*PI+u,px=xr*cos(v),py=yr*sin(v)
       glow(c,cx+px*.94+py*.33,cy+py*.94-px*.33,5+18*b,1.5+3*d,amp,atan2(yr*cos(v),-xr*sin(v))-.32)
     }
   }
   const z=ease(27,33,t)*ease(44,35,t)*.79
   c.save();c.globalCompositeOperation='screen'
   for(let i=0;i<3;i++){
     const cx=366-(t-27)*14+18*sin(t*.35+i),cy=137+(i-1)*21+3*sin(t*.59)
     glow(c,cx,cy,254,28,.95*z,.11*i-.11)
     glow(c,cx+23,cy,132,47,.54*z,.11*i-.11)
   }
   for(let i=0;i<12;i++){
     const [a,b,d,m]=grains[i],u=fract(a+(t-23)/13)
     glow(c,x+12-456*u,y+u*(b*180-85)+d*16,(.43+m)*99,5+10*m,z*sin(PI*u)*.62,(85-180*b)/456)
   }
   c.restore()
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
 function drops(c,s,front,nib){
   const t=s.t
   if(t<32||t>79)return
   const [x,y]=nib&&nib.length===2?[nib[0]*.5,nib[1]*.5]:[235,42]
   const charge=ease(33,46,t)*ease(52,46,t)
   const release=ease(48,53,t)*ease(66,56,t)
   if(!front){
     const a=ease(33,48,t)*ease(75,61,t)
     bloom(c,409,184,342,.20*charge+.35*release)
     for(let i=0;i<3;i++){
       const v=t*.156+i*2.1
       ripple(c,384,214,119+37*release+i*8,186+i*12,-.35,a*.53,v,v+1.92,3)
     }
     for(let i=0;i<14;i++){
       const [l,m,h,u,b]=grains[i]
       const k=fract(l+(t-32)*.012),r=(.76+.42*b)*(1-.53*charge+.57*release)
       const px=404+cos(k*tau)*166*r,py=176+sin(k*tau)*133*r
       bead(c,px,py,5+11*m,PI+k,a*(.74+.26*u))
     }
     return
   }
   if(charge>.02){
     bloom(c,x,y,43,charge*.59)
     for(let i=0;i<5;i++){
       const [a,b,d]=grains[i],u=fract(a+t*.061)
       const angle=b*tau+t*.11,r=(1-u)*(42+41*d)
       bead(c,x+cos(angle)*r,y+sin(angle)*r,3+d*6,angle+PI,charge*sin(u*PI))
     }
     bead(c,x,y,3+9*charge,-2.74,charge)
   }
   // Measured centre of the water jet on the final shot. It sweeps in
   // front of the shoulder and fades into a separate spray behind the head.
   if(release>.001){
     const lead=500-535*ease(47,57,t),tail=548-594*ease(52,66,t)
     const axis=x=>78+.27*(x-305)+(t-53)*2.6
     c.save()
     for(let i=0;i<13;i++){
       const [a,b,r,h]=grains[i]
       const dy=57*(b-.5)*r,dx=(h-.5)*41,glowY=axis(tail)+dy*1.6
       c.beginPath()
       c.moveTo(tail+dx,glowY)
       c.quadraticCurveTo((tail+lead)*.5,axis((tail+lead)*.5)+dy+sin(t*.6+a*8)*22,lead+dx,axis(lead)+dy)
       c.globalAlpha=release*(i<4?.40:.24)
       const grad=c.createLinearGradient(tail+dx,glowY,lead+dx,axis(lead))
       const col=i<3?'59,193,228':'179,235,248'
       for(const [k,alpha] of [[0,0],[.13,.61],[.40,1],[.84,.85],[1,.17]])grad.addColorStop(k,'rgba('+col+','+alpha+')')
       c.strokeStyle=grad
       c.lineWidth=i<4?6+5*h:1+4*h
       c.lineCap='round';c.stroke()
     }
     c.globalCompositeOperation='screen'
     for(let i=0;i<21;i++){
       const [a,b,r,h]=grains[i],px=lerp(tail,lead,fract(a+t*.07))
       glow(c,px,axis(px)+(b-.5)*32,85+125*h,4+28*r,release*.81,.25+(a-.5)*.13)
     }
     c.restore()
     c.save();c.translate(lead,axis(lead))
     c.globalAlpha*=release*.95
     const d=.73+release*.47
     c.drawImage(jet,0,0,166,108,-123*d,-48*d,166*d,108*d)
     c.restore()
   }
   for(let i=0;i<18;i++){
     const [a,b,d,m]=grains[i]
     const u=(t-45-i*.61)/(12+d*9)
     if(u<0||u>1)continue
     const px=516-u*647,py=162+u*(314*b-276)+23*u*u
     const r=(i===0?21:4+10*a)*(1+.34*u),rot=PI+atan2(276-b*314-46*u,647)
     const amp=ease(0,.16,u)*ease(1,.77,u)
     const face=ease(0,24,Math.hypot(px-402,py-65)-36)
     glow(c,px+r*.82,py,r*4,r*1.7,amp*.74*face,rot)
     bead(c,px,py,r,rot,amp*face)
   }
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
     petalsLayer(c,s,false);coil(c,s,false);spindrift(c,s,false)
     if(s.early&&s.head.u>=6.6)head(c,s)
     if(s.skill)drops(c,s,false,nib)
   }
   if(pass==='front'){
     if(!s.early)head(c,s)
     coil(c,s,true);spindrift(c,s,true)
     if(s.early&&s.head.u<6.6)head(c,s)
     bank(c,s)
     // Fine mist at the ankle and in the bend beneath the brush.
     c.save();c.globalCompositeOperation="screen"
     const mist=ease(20,40,s.f)
     glow(c,394+6*sin(s.phase),342+17*s.gust,214,93,.23*mist,-.19)
     if(!s.early){
       glow(c,200-46*s.gust,121,71,108,.34*s.show,.4)
       glow(c,634,328,208,94,.17*s.show,.6)
     }
     c.restore()
     if(s.atk)roar(c,s)
     if(s.skill)drops(c,s,true,nib)
     petalsLayer(c,s,true)
     flash(c,frame)
   }
   c.restore()
 }
 return {paint,dispose(){last=null}}
}
