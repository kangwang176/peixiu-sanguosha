// The left arm lives on a single UV island. The elbow has a fixed pole on
// the underside of the arm. The painted wrist, hand and book are rigidly
// attached to the forearm, with a separate bend only beyond the fingers.
function bindFarArm(assets,make){
 const {atan2,sin,cos,hypot,min,max,ceil,sqrt,tanh,PI}=Math
 const art=assets['cc-far.webp']
 const w=art.width,h=art.height,input=make(w,h).getContext('2d',{willReadFrequently:true})
 input.drawImage(art,0,0)
 const data=input.getImageData(0,0,w,h).data
 const smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
 // UV landmarks, in the full source painting. The two lengths are measured
 // from the same elbow. No per-pose scaling of fingers or book is needed.
 const scale=.222,U=scale*hypot(753-684,511-316),D=scale*hypot(901-753,548-511)
 const oldA=atan2(511-316,753-684),oldB=atan2(548-511,901-753)

 // The cuff and silk are a single sheet. Tailor only the free material in
 // source space; leave a full ring of vertices around the hand and scroll.
 function silk(x,y){
   const beyond=(v)=>v<=0?0:v<40?v*v/80:v-20
   const cuff=smooth(37,107,x)*smooth(166,116,x)*smooth(102,203,y)*smooth(407,320,y)
   const X=x-.50*beyond(x-379)+.20*(187-x)*cuff + .15*beyond(y-505)
   const end=smooth(315+62*smooth(334,264,y),447,X)
   const edge=354+.58*(X-353)-10*smooth(447,380,X)
   const upper=smooth(44,134,x)*smooth(269,214,x)*smooth(135,185,y)*smooth(243,194,y)
   const Y=y-.63*beyond(y-429)-.53*smooth(250,327,x)*beyond(min(y,430)-381)
            +.17*(253-y)*upper-.28*beyond(y-250)*smooth(166,98,x)*smooth(452,362,y)
   return [X,Y+(edge-Y)*(.85*end)+.18*end*beyond(Y-350)]
 }
 const [tx,ty]=silk(551,566)
 const nx=30,ny=31,vert=[],mesh=[]
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny,xx=u*624+644,yy=v*632+264
   const fold=smooth(-60,57,(xx-753)*.84+(yy-511)*.86)
   const [X,Y]=silk(xx-644,yy-264)
   const loose=smooth(379,515,X)
   vert.push({u:u*(w-1),v:v*(h-1),m:(X-109)*scale,n:(Y-247)*scale,fold,loose,x:0,y:0})
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const k=j*(nx+1)+i,A=vert[k],B=vert[k+1],C=vert[k+nx+1],D=vert[k+nx+2]
   let any=false
   for(let y=A.v|0;y<=ceil(D.v)&&!any;y++)for(let x=A.u|0;x<=ceil(D.u);x++){
     if(data[4*(y*w+x)+3]){any=true;break}
   }
   if(any)mesh.push(A,B,C,C,B,D)
 }
 const surface=make(2,2),ctx=surface.getContext('2d')
 let pixels,buffer,stride
 // Pixels are addressed at centers. Both triangles share the exact same
 // edge and a single destination, avoiding transparent canvas clip seams.
 function tri(p,b,c){
   const ux=b.x-p.x,uy=b.y-p.y,vx=c.x-p.x,vy=c.y-p.y
   const det=ux*vy-uy*vx
   if(det<.0001)return
   const su=((b.u-p.u)*vy-(c.u-p.u)*uy)/det,sv=((b.v-p.v)*vy-(c.v-p.v)*uy)/det
   const tu=((c.u-p.u)*ux-(b.u-p.u)*vx)/det,tv=((c.v-p.v)*ux-(b.v-p.v)*vx)/det
   let a=p,m=b,r=c,z
   if(a.y>m.y){z=a;a=m;m=z}
   if(m.y>r.y){z=m;m=r;r=z}
   if(a.y>m.y){z=a;a=m;m=z}
   const ya=ceil(a.y),ym=ceil(m.y),yr=ceil(r.y)
   if(ya>=yr)return
   const across=(r.x-a.x)/(r.y-a.y),upper=(m.x-a.x)/(m.y-a.y||1),lower=(r.x-m.x)/(r.y-m.y||1)
   for(let y=ya;y<yr;y++){
     const x1=a.x+(y-a.y)*across,x2=y<ym?a.x+(y-a.y)*upper:m.x+(y-m.y)*lower
     const l=ceil(min(x1,x2)),end=ceil(max(x1,x2))
     let u=p.u+su*(l-p.x)+tu*(y-p.y),v=p.v+sv*(l-p.x)+tv*(y-p.y),d=(y*stride+l)*4
     for(let x=l;x<end;x++,d+=4,u+=su,v+=sv){
       const i=u|0,j=v|0,k=(i+j*w)*4,k2=k+w*4
       if(!(data[k+3]|data[k+7]|data[k2+3]|data[k2+7]))continue
       const a=u-i,b=v-j,A=(1-a)*(1-b),B=a*(1-b),C=(1-a)*b,D=a*b
       for(let ch=0;ch<4;ch++)buffer[d+ch]=data[k+ch]*A+data[k+ch+4]*B+data[k2+ch]*C+data[k2+ch+4]*D
     }
   }
 }

 // Shoulder-local reach and the two fabric guide channels. Reduced from
 // the original fist / cloth tracks, with a follow-through instead of the
 // instantaneous changes of pose at frames 201–204 and 299–301.
 const neutral=[50,56,66,51]
 const enter=[
   [0,41,56,51,42],[9,40,59,39,47],[17,40,65,27,58],[24,41,58,53,49],
   [32,44,46,63,32],[40,46,43,67,10],[48,43,51,74,12],[53,44,53,74,16],
   [61,45,59,68,44],[65,48,57,68,49],[70,51,54,77,7],[74,50,54,77,19],
   [81,50,56,68,61],[90,...neutral]]
 const hit=[
   [180,...neutral],[187,49,58,74,-6],[191,50,56,76,0],
   [198,50,45,79,-8],[200,49,46,81,-9],[206,42,68,86,-2],
   [209,42,70,87,3],[218,44,67,87,1],[227,44,68,86,5],
   [238,43,66,84,4],[243,46,63,81,6],[248,50,57,73,30],[251,...neutral]]
 const cast=[
   [252,...neutral],[261,50,57,74,-2],[273,53,65,74,0],[281,52,62,81,-4],
   [290,44,53,83,-21],[297,42,48,84,-17],[304,49,66,83,-4],
   [314,45,65,87,-19],[322,44,65,87,-8],[331,50,56,74,3],
   [341,51,59,74,2],[353,50,56,74,-4],[359,...neutral]]
 function control(f){
   const k=f<90?enter:f<252?hit:cast
   let i=0
   while(i+2<k.length&&k[i+1][0]<f)i++
   const p=k[i-1],a=k[i],b=k[i+1],q=k[i+2],span=b[0]-a[0],t=(f-a[0])/span
   const slope=(a,b,j)=>(b[j]-a[j])/(b[0]-a[0])
   const hermite=(u,v)=>u*v<=0?0:(2*u*v)/(u+v)
   const curve=j=>{
     const v=slope(a,b,j),l=p?hermite(slope(p,a,j),v):0,r=q?hermite(v,slope(b,q,j)):0
     return a[j]+(b[j]-a[j])*t*t*(3-2*t)+t*(1-t)*span*((1-t)*l-t*r)
   }
   return [curve(1),curve(2),curve(3),curve(4)]
 }
 return function farArm(c,{f,s,pose,socket,quality=1,ribs,breath,trail}){
   const shoulder=socket(420,107)
   const resting=f>=90&&f<180
   if(resting)ribs(420,107,shoulder)
   const [x,y]=shoulder
   // Soft reach limits avoid both elbow inversion and penetration of the
   // sash when a frame was authored for the old, empty-handed silhouette.
   const [dx,dy,side,fall]=resting?
     [50,56,
      (pose[25]-pose[11])/s,(pose[26]-pose[12])/s]:control(f)
   const d=hypot(dx,dy),L=71+7.35*tanh((d-71)/7.35)
   const along=(U*U+L*L-D*D)/(2*L),across=sqrt(max(0,U*U-along*along))
   // Rest: cascade shoulder → elbow → grip, with a small phase delay.
   // Actions: retain the authored target and two-link solution.
   const A=atan2(along*dy+across*dx,along*dx-across*dy)-.047*breath+.009*trail
   const B=atan2((L-along)*dy-across*dx,(L-along)*dx+across*dy)-.134*breath+.062*trail
   const ex=x+s*U*cos(A),ey=y+s*U*sin(A)
   const elbow=[ex,ey]
   const hand=[ex+s*D*cos(B),ey+s*D*sin(B)]
   const a=A-oldA,b=B-oldB
   const uc=cos(a),us=sin(a),dc=cos(b),ds=sin(b)
   const rigid=(m,n)=>[ex+s*scale*(dc*m-ds*n),ey+s*scale*(ds*m+dc*n)]
   const wrist=rigid(845-753,549-511)
   // Secondary motion is driven by the original sleeve trajectory, but
   // long silk settles behind the wrist rather than changing its angle.
   const phase=2*PI*(f<90?(f-90)/90:f<180?(f-90)/90:f<252?(f-180)/71:(f-252)/107)
   const drift=sin(phase-.82)+sin(.82)
   const pull=tanh((side-66)/29)
   const lift=tanh((fall-51)/46)
   const tipX=1.8*pull+1.6*drift+8*sin(b)
   const tipY=13*lift+3.3*drift-31*sin(b)
   const weight=smooth(379,515,tx),tail=rigid(tx-109,ty-247)
   tail[0]+=weight*tipX*s;tail[1]+=weight*tipY*s
   let l=Infinity,t=Infinity,r=-Infinity,bot=-Infinity
   for(const q of vert){
     const {m,n,fold,loose}=q,co=uc+(dc-uc)*fold,si=us+(ds-us)*fold
     const X=ex+s*(co*m-si*n+loose*tipX),Y=ey+s*(si*m+co*n+loose*tipY)
     q.x=X;q.y=Y
   }
   for(const q of mesh){l=min(l,q.x);t=min(t,q.y);r=max(r,q.x);bot=max(bot,q.y)}
   const z=(quality<.38?1.45:quality<.72?2.3:3.35)/s
   const W=ceil((r-l)*z)+4,H=ceil((bot-t)*z)+4
   if(!pixels||stride<W||surface.height<H){
     surface.width=stride=max(stride||0,ceil(W/64)*64)
     surface.height=max(surface.height,ceil(H/64)*64)
     pixels=ctx.createImageData(stride,surface.height)
     buffer=pixels.data
   }
   buffer.fill(0)
   for(const q of vert){q.x=(q.x-l)*z+1.5;q.y=(q.y-t)*z+1.5}
   for(let k=0;k<mesh.length;k+=3)tri(mesh[k],mesh[k+1],mesh[k+2])
   ctx.putImageData(pixels,0,0,0,0,W+2,H+2)
   c.drawImage(surface,0,0,W,H,l-2/z,t-2/z,W/z,H/z)
   return {shoulder,elbow,wrist,hand,tail}
 }
}