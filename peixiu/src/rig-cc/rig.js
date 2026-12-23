// 800×450 pose coordinates. The launch through the white crest has its own
// shoulder, wrist and hair tracks. Both arms are solved continuously.
// Body, sleeves, and ankle contact use the same clock and brush coordinates.
// Project the whole decorated band along the turning waist. Coordinates are
// in the 121 x 76 silk5 island. The jade and its gold mount sit below the
// pale front lapel, with less space between studs on the receding side.
// Sample along the curved piping, keeping the silhouette and end seams fixed.
function beltPerspective(p,w,h){
 const src=p.slice(),mx=w/121,my=h/76
 const arc=x=>.00375*(x-38)*(x-38)
 const map=[[10,10],[30,24],[54,39],[70,50],[90,74],[108,99],[118,118]]
 for(let i=0,k=1;i<w;i++){
   const x=(i+.5)/mx
   if(x<=10||x>=118)continue
   while(x>map[k][0])k++
   const [l,a]=map[k-1],[r,b]=map[k]
   const u=a+(b-a)*(x-l)/(r-l),du=u*mx-.5,m=Math.floor(du),f=du-m
   const dv=(arc(u)-arc(x))*my
   for(let j=0;j<h;j++){
     const q=4*(j*w+i),n=Math.floor(j+dv),g=j+dv-n
     if(!p[q+3]||n<0||n+1>=h)continue
     const s=4*(n*w+m),t=s+4*w
     const A=(1-f)*(1-g)*src[s+3],B=f*(1-g)*src[s+7]
     const C=(1-f)*g*src[t+3],D=f*g*src[t+7],alpha=A+B+C+D
     if(alpha<1)continue
     for(let d=0;d<3;d++)p[q+d]=(A*src[s+d]+B*src[s+d+4]+C*src[t+d]+D*src[t+d+4])/alpha
   }
 }
}

// Shade the six silk islands once before playback.
function clothCache(bits,makeCanvas,binding){
 const source=bits['cc-actor.webp'],w=source.width,h=source.height
 const cache=makeCanvas(w,h),c=cache.getContext('2d',{willReadFrequently:true})
 c.drawImage(source,0,0)
 const mx=w/binding.size[0],my=h/binding.size[1]
 const sat=x=>Math.max(0,Math.min(1,x)),smooth=(l,r,x)=>{const z=sat((x-l)/(r-l));return z*z*(3-2*z)}
 // Reuse the largest island's workspace only during this atlas preparation.
 const islands=Array.from({length:6},(_,i)=>{
   const [l,t,W,H,x0,y0,z]=binding['silk'+i]
   return {x:Math.round(l*mx),y:Math.round(t*my),tw:Math.round(W*mx),th:Math.round(H*my),W,H,x0,y0,z}
 })
 const count=4*Math.max(...islands.map(({tw,th})=>tw*th))
 const diffuse=new Float32Array(count),near=new Float32Array(count),tmp=new Float32Array(count)
 // Radius filters use associated alpha inside each island. Discard the
 // filtered coverage so neither border alignment nor the UV cuts can move.
 function smoothField(input,out,w,h,r){
   function pass(src,dst,cols,rows,sx,sy){
     for(let j=0;j<rows;j++)for(let d=0;d<4;d++){
       const base=j*sy+d
       let a=0
       for(let i=-r;i<=r;i++)a+=src[base+Math.max(0,i)*sx]
       for(let i=0;i<cols;i++){
         dst[base+i*sx]=a/(2*r+1)
         a+=src[base+Math.min(cols-1,i+r+1)*sx]-src[base+Math.max(0,i-r)*sx]
       }
     }
   }
   // The horizontal pass consumes all source pixels before we write back.
   pass(input,tmp,w,h,4,w*4);pass(tmp,out,h,w,w*4,4)
 }
 for(let i=0;i<islands.length;i++){
   const {x,y,tw,th,W,H,x0,y0,z}=islands[i]
   const im=c.getImageData(x,y,tw,th),p=im.data
   diffuse.set(p)
   for(let k=0;k<p.length;k+=4)for(let d=0;d<3;d++)diffuse[k+d]*=p[k+3]
   const belt=i===5,radius=belt?2:5
   smoothField(diffuse,near,tw,th,1)
   smoothField(diffuse,diffuse,tw,th,radius)
   smoothField(diffuse,diffuse,tw,th,radius)
   for(let k=0;k<p.length;k+=4){
     if(!p[k+3])continue
     const X=x0+((k/4)%tw)*W/(tw*z),Y=y0+Math.floor(k/4/tw)*H/(th*z)
     const R=p[k],G=p[k+1],B=p[k+2],L=R*.25+G*.6+B*.15
     const gold=smooth(-8,25,R-B)*smooth(54,150,L)
     const jade=belt?smooth(4,35,G-R)*smooth(80,140,L):0
     const hi=smooth(62,173,L)
     const lower=smooth(197,300,Y),cool=smooth(306,435,X)
     const crisp=belt ? .325+.19*jade : .32-.025*gold
     const broad=belt ? .15+.045*gold-.12*jade : .239+.10*hi+.054*gold
     const a=Math.max(.001,near[k+3]),b=Math.max(.001,diffuse[k+3])
     for(let j=0;j<3;j++){
       let v=p[k+j]*crisp+near[k+j]/a*(1-crisp-broad)+diffuse[k+j]/b*broad
       // Cool reflected sky in the folds, subdued red leather, warm raised
       // edges. Compress specular light more than the surrounding midtones.
       if(belt){
         const gleam=1-.107*hi-.041*gold+.10*jade
         v=v*gleam+(j===0?-2:j===1?-2:4)+2*cool
         if(j===0)v-=4*gold
       }else{
         const shade=(1-.063*cool-.023*lower-.092*smooth(188,162,Y))
         const bounce=lower*(j===0?-4:j===1?0:2)
         const pigment=j===0?61:j===1?37:81
         const tone=(v-pigment)*(.976-.226*hi-.024*gold)+pigment
         v=shade*tone+(j===0?0:j===1?0:2)+bounce
         if(j===0)v+=2*gold
       }
       p[k+j]=v
     }
   }
   if(belt)beltPerspective(p,tw,th)
   c.putImageData(im,x,y)
 }
 return cache
}

// One UV surface from headpiece to belt. No separately composited portrait.
// Rasterise only the torso's local bounding box so scrubbing also works in
// software-rendered browsers. Grid coordinates remain in 800x450 stage units.
function bindYoke(src,make,sleeve=false,cloth=null){
 const {headW,headH,headDX,headDY}=cloth
 const {sin,cos,min,max,hypot,floor,ceil}=Math
 const smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
 const w=src.width,h=src.height,input=make(w,h).getContext('2d',{willReadFrequently:true})

 // Bind the overlapping upper arm pieces in their native painting coordinates.
 // The lower embroidered leaf already lives on the silk. The upper leaf
 // meets it at the exact same vertices, with the harness drawn in front.
 if(sleeve){
   input.save();input.scale(w/491,h/584)
   input.beginPath();input.moveTo(349,49);input.lineTo(386,26)
   input.lineTo(441,28);input.lineTo(479,55);input.lineTo(490,226)
   input.lineTo(434,210);input.lineTo(411,88);input.lineTo(355,75)
   input.closePath();input.clip()
   input.drawImage(cloth.socket,55,70,93,72,342,18,149,221);input.restore()
   input.drawImage(src,0,0)
   const pixels=input.getImageData(0,0,w,h),rgba=pixels.data
   for(let k=0;k<rgba.length;k+=4){
     const v=floor(k/4/w)*584/h,u=(k/4%w)*491/w
     const underarm=smooth(302,364,u)*smooth(165,255,v)*smooth(405,309,v)
     const shade=(1-.69*underarm)*(1-.21*smooth(318,413,u)*smooth(123,252,v)*smooth(416,340,v)-.08*smooth(382,460,u)-.19*smooth(250,409,u)*smooth(361,214,v)-.55*smooth(243,451,u)*smooth(323,424,v))
     rgba[k]*=.84*shade;rgba[k+1]*=.80*shade;rgba[k+2]*=.892*(.17+.83*shade)
   }
   input.putImageData(pixels,0,0)
   input.save()
   input.scale(w/491,h/584);input.translate(323,-215)
   input.beginPath();input.moveTo(0,215);input.lineTo(124,215)
   input.bezierCurveTo(156,239,159,258,159,276)
   input.lineTo(113,294);input.lineTo(0,300);input.closePath();input.clip()
   input.drawImage(cloth.plate,0,0,472,540);input.restore()
 }else{
   input.save();input.scale(w/472,h/540)

   input.beginPath();input.moveTo(0,0);input.lineTo(472,0)
   input.lineTo(472,540);input.lineTo(0,540)
   input.lineTo(0,294);input.lineTo(158,294)
   input.bezierCurveTo(166,263,135,226,111,214)
   input.lineTo(0,207);input.closePath();input.clip()
   input.drawImage(src,0,0,472,540);input.restore()
 }
 const data=input.getImageData(0,0,w,h).data
 for(let k=3;k<data.length;k+=4)if(data[k]>=250)data[k]=255
 const nx=32,ny=42,vert=[]
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny,x=264+u*472,y=v*540
   // Rest-space sleeve coordinates. Saturate beyond the elbow and socket
   // so that the extra cloth rounds both ends without shortening the arm.
   if(sleeve){
     // Restore fabric across the concave cut below the pauldron. The
     // curve spreads the weave down to the ribs without widening the cuff.
     const U=u*491,V=v*584,extension=smooth(248,390,U)*smooth(88,221,V)*smooth(465,264,V)
     const k=(U+83*extension-206)/256
     const run=k<0 ? .313*Math.tanh(k/.313) : k-.16*k*(1-k)
     // Narrow the gold binding where it rolls into the dark fold.
     const join=smooth(276,367,U)*smooth(138,243,V)*smooth(415,340,V)
     const d=V-188+74*k+(267-V)*.51*join
     const normal=d<0?d*.153:.043*d+4.85*Math.tanh(d/66)
     const cuff=smooth(72,302,U)
     const hem=smooth(18,350,d)
     const armhole=smooth(284,457,U)
     const shoulder=smooth(235,384,U)
     // Diagonal fold running from the back of the cuff to the armpit.
     const bias=U-.36*(V-217)
     const crease=smooth(261,349,bias)*smooth(446,366,bias)*smooth(88,210,V)*smooth(491,293,V)
     const cap=smooth(235,328,U)*smooth(461,358,U)*smooth(211,3,V)
     vert.push({u:u*(w-1),v:v*(h-1),x:0,y:0,crease,cap,run,normal,cuff,hem,armhole,shoulder})
     continue
   }
   const lapel=smooth(205,440,y)
   const rawX=384+(x-453)*.247+lapel*(21-(559-453)*.247-.046*(x-559))
   const rise=smooth(449,300,x)*smooth(154,235,y)*smooth(380,297,y)
   const root=smooth(387,492,y),xx=rawX+root*((x-560)*.018-1)
   const yy=44+y*.25+lapel*4-13*rise+lapel*(x-559)*.016+root*(x-557)*.034
   const head=smooth(241,141,y)
   const waist=smooth(318,448,y)
   const reach=.24*smooth(463,314,x)*smooth(188,229,y)*smooth(385,296,y)
   const bias=smooth(558,384,x)*smooth(236,302,y)*smooth(422,340,y)
   vert.push({xx,yy,head,waist,reach,bias,u:u*(w-1),v:v*(h-1),x:0,y:0})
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
 return function fit(c,x,y,bx,by,s,sy,a,neck,belt,capx,capy,arm,quality,hand,steady=false){
   const co=cos(a),si=sin(a),nc=cos(neck),ns=sin(neck),bc=cos(belt),bs=sin(belt)
   const neckX=x+co*8*s-si*17*sy,neckY=y+si*8*s+co*17*sy
   const shx=x-co*25*s-si*23*sy,shy=y-si*25*s+co*23*sy
   const edgeX=max(-8*s,min(8*s,capx-shx)),edgeY=max(-8*s,min(8*s,capy-shy))
   // The inner rim is sewn to the collar. Only the free rim turns with
   // the humerus, easing into its stop as the elbow goes overhead.
   const angle=.59*Math.tanh((arm-a)*1.24),ac=cos(angle)-1,as=sin(angle)
   const pullForce=sleeve?0:Math.tanh((arm-a-.09)*1.5)-.25*hand.drag

   let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
   if(sleeve){
     // Use a single orthonormal frame from the actual elbow and socket.
     // Constrain the cloth near the guard. The bottom can still billow.
     const {px,py,ex,ey,drag}=hand
     const impulse=hand.impulse*.55+drag*.64
     const ax=px-ex,ay=py-ey,sn=ay/hypot(ax,ay)
     const up=smooth(-.15,.98,sn),low=smooth(.15,.98,-sn)
     // Chord to the front fold of the garment. The cap bends when the
     // elbow rises, while the inner seam descends under the strap.
     const dx=ax/s+21-6*low-5*up,dy=ay/s+13-low+2.1*up
     const len=hypot(dx,dy),cosine=dx/len,sine=dy/len
     for(const q of vert){
       const {run,normal,cuff,hem,armhole,shoulder}=q
       const ease=smooth(-1,21,normal)
       const back=smooth(4,21,normal)*armhole
       const sweep=hem*(5.6+impulse*2.2+3*cuff) + (5*up+2)*ease*armhole-3.8*shoulder*smooth(4,-8,normal)*(1-low)
       const drape=1+2.75*up+2.55*smooth(-.11,.27,run)*smooth(.84,.4,run)
       const drop=normal*(1+up*.06)*(1-.24*up*shoulder)+hem*(impulse*1.6+(1-armhole)*drape)
       q.x=ex+s*(dx*run+cosine*sweep-sine*drop)
       q.y=ey+s*(dy*run+sine*sweep+cosine*drop)
       q.x+=s*((-4.3+3*low)*shoulder+6*up*ease*armhole-6.6*up*shoulder*smooth(13,-12,normal))
       // The seam settles lower than the elbow. Keep the top attached
       // to the guard but let the free trim bow under its own weight.
       const slack=smooth(-.22,.27,run)*smooth(1.02,.27,run)*smooth(-7,15,normal)
       q.y+=s*(slack*(5.4+1.6*impulse)*(1-.8*up)+hem*(6.1-8.8*cuff)+back*(15-4*up-9*low)-low*shoulder)

       // Pull the lower sleeve seam down into the armhole. Spread
       // the force over the bias of the cloth, away from the plate.
       const tuck=smooth(.27,1.02,run)*smooth(-6,22,normal)
       q.y+=s*(10.7+8.5*up-8.7*low)*tuck
       q.x+=s*(.3+2.2*up)*tuck
       // Tension increases as the elbow clears the clavicle. Fold the
       // free lip of the guard away from the loaded sleeve.
       const tension=(3.5+1.1*impulse)*(1-.97*up)*(1-.96*low)*q.crease
       q.x+=s*(sine*tension+cosine*(5.6*up+drag*1.5)*q.cap)
       q.y+=s*(-cosine*tension+sine*(5.6*up+drag*1.5)*q.cap)
       // The arm leads the loose border. The harness does not slide.
       const lag=drag*hem*(1-.8*armhole)*smooth(-.23,.24,run)
       q.x-=s*sine*lag*2.4
       q.y+=s*cosine*lag*2.4
       l=min(l,q.x);t=min(t,q.y);r=max(r,q.x);b=max(b,q.y)
     }
   }else for(const q of vert){
     const {xx,yy,head,waist,reach}=q
     const u=(xx-384)*s,v=(yy-72)*sy
     let X=x+co*u-si*v,Y=y+si*u+co*v
     if(head>0){
       const m=((xx-392)*headW+headDX)*s,n=((yy-89)*headH+headDY)*s
       X+=(neckX+nc*m-ns*n-X)*head
       Y+=(neckY+ns*m+nc*n-Y)*head
     }
     if(reach>0){
       const m=X-shx,n=Y-shy
       X+=reach*(edgeX*.84+ac*m-as*n)
       Y+=reach*(edgeY*.84+as*m+ac*n)
     }
     if(waist>0&&!steady){
       const m=(xx-405)*s,n=(yy-163)*s
       X+=(bx+bc*m-bs*n-X)*waist
       Y+=(by+bs*m+bc*n-Y)*waist
     }
     if(q.bias){
       // Transfer the pull across the side of the chest into the folds
       // under the satchel strap. Nothing reaches the lower belt.
       const pull=q.bias*pullForce*(steady?.18:1)
       X-=s*pull*2.9;Y-=s*pull*3.8
     }
     if(steady){
       // Shoulder-to-sash motion is already present in the spine.
       // Share its length change over the coat, then ease out the
       // projected roll before the leather belt. No additive rib stretch.
       const top=smooth(123,82,yy),base=smooth(162,141,yy)
       const rise=.71+.29*top
       const gain=rise*(.58+.42*base)*smooth(162,149,yy)
       const side=(xx-393)*.006
       X=xx+(X-xx)*(.89+.11*top)*smooth(161,120,yy)
       Y=yy+(Y-yy)*gain
       if(yy>82){
         const fold=smooth(82,113,yy)*smooth(155,121,yy)
         X+=fold*(side*hand.breath+.15*hand.trail)
         Y+=fold*.12*hand.trail-.27*hand.breath*smooth(87,114,yy)*smooth(161,135,yy)
       }
     }
     q.x=X;q.y=Y;l=min(l,X);t=min(t,Y);r=max(r,X);b=max(b,Y)
   }
   if(steady){l=313;t=30;r=464;b=198}
   const z=(quality<.38?1.62:quality<.72?2.75:4)/s
   const W=ceil((r-l)*z)+4,H=ceil((b-t)*z)+4
   if(!pixels||stride<W||surface.height<H){
     surface.width=stride=max(stride||0,ceil(W/64)*64)
     surface.height=max(surface.height,ceil(H/64)*64)
     pixels=ctx.createImageData(stride,surface.height)
     buffer=pixels.data
   }
   buffer.fill(0)
   for(const q of vert){q.x=(q.x-l)*z+1.5;q.y=(q.y-t)*z+1.5}
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
     const k=i+j*(nx+1)
     const A=vert[k],B=vert[k+1],C=vert[k+nx+1],D=vert[k+nx+2]
     tri(A,B,C);tri(C,B,D)
   }
   ctx.putImageData(pixels,0,0,0,0,W+2,H+2)
   c.drawImage(surface,0,0,W,H,l-2/z,t-2/z,W/z,H/z)
 }
}
// Coordinates of a drawing pose are in 800x450 stage units. Reinstate the
// continuous embroidered sleeve and use the same shoulder mount for the collar.
function bindWritingArm(assets,make){
 const {PI,cos,sin,atan2,hypot,min,max,abs}=Math
 const mix=(a,b,t)=>a+(b-a)*t
 const sat=t=>min(1,max(0,t))
 const smooth=(a,b,x)=>{let u=sat((x-a)/(b-a));return u*u*(3-2*u)}
 const turn=t=>atan2(sin(t),cos(t))
 const clamp=(x,a,b)=>max(a,min(b,x))
 const pic=name=>assets['near-'+name+'.webp']
 const sleeve=bindYoke(pic('silk'),make,true,{plate:assets['cc-yoke.webp'],socket:pic('socket')})
 const hand=pic("grip"),brace=pic("bracer")
 // The old pose files encode cap landmarks rather than actual rotation centres.
 // Resolve the rotator just under the shoulder guard, in thorax coordinates.
 function solve(pose,socket,a,f,phase){
   const [,, , ,s, , , , , , , , , , ,tx,ty,hx,hy,wx,wy,capX,capY]=pose
   const [baseX,baseY]=socket(359,95),[ox,oy]=socket(359,87)
   const tdx=tx-baseX,tdy=ty-baseY
   const projected=hypot(tdx,tdy),dx=tdx/projected,dy=tdy/projected
   const follow=smooth(117,150,projected/s)*5.9*s
   const px=baseX+.21*clamp(capX-ox,-7*s,7*s)+dx*follow
   const py=baseY+.21*clamp(capY-oy,-8*s,8*s)+dy*follow
   // Inverse kinematics. The pole is always on the underside of the arm.
   // The two lengths are measured on the same projected plane at rest.
   const Y=ty-py,X=tx-px,D=hypot(X,Y)/s
   const up=smooth(116,144,D)
   const upper=40.4+3.65*up
   const base=86.7+2.65*up-5*smooth(86,62,D)
   const extra=D-upper+2.2-base
   const lower=base+.5*(extra+hypot(extra,3.2))
   const along=clamp(.5*(D+(upper*upper-lower*lower)/D),-upper,upper)
   const beta=Math.acos(along/upper)
   const axis=atan2(Y,X)-beta
   // At the top of a stroke keep the outside of the elbow visible.
   const alpha=turn(axis-PI)
   const u=alpha>1.18?1.18+.25*Math.tanh((alpha-1.18)/.25):alpha
   const ex=px-upper*s*cos(u),ey=py-upper*s*sin(u)
   const lineA=atan2(ey-ty,ex-tx),L=hypot(ey-ty,ex-tx)/s
   const handSize=.167*s
   const tip=clamp(.85*(L-52)+6,32,47)*s
   const pen=lineA-.404-.035*sin(phase)
   const gx=tx+tip*cos(pen),gy=ty+tip*sin(pen)
   const fore=atan2(ey-gy,ex-gx)
   const turnPalm=pen+.679
   const wristX=gx+handSize*(90*cos(turnPalm)-30*sin(turnPalm))
   const wristY=gy+handSize*(90*sin(turnPalm)+30*cos(turnPalm))
   const twist=turn(atan2(ey-py,ex-px)-atan2(12,-35))
   const roll=clamp(twist,-.45,.96)
   const impulse=.50*sin(phase+.53)+.35*sin(phase*2-.9)
   return {f,s,px,py,ex,ey,tx,ty,gx,gy,wx,wy,hx,hy,wristX,wristY,roll,fore,turnPalm,pen,tip,handSize,twist,phase,impulse}
 }
 function sleeveLayer(c,k,q,socket){
   // Continuous lining behind the shoulder: one edge rides on the arm,
   // the other is attached under the leather strap, meeting the ribs.
   const {px,py}=k
   const [rx,ry]=socket(369,134),[cx,cy]=socket(382,111)

   c.save()
   c.transform((cx-px)/100,(cy-py)/100,(rx-px)/100,(ry-py)/100,px,py)
   c.beginPath();c.moveTo(1,0);c.bezierCurveTo(-6,41,-13,92,27,101)
   c.lineTo(97,51);c.lineTo(88,-17);c.closePath();c.clip()
   c.drawImage(pic('silk'),349,108,60,142,-20,-19,127,126);c.fillStyle='rgba(19,9,31,.50)';c.fillRect(-22,-20,133,132)
   c.restore()
   sleeve(c,k.px,k.py,0,0,k.s,k.s,0,0,0,0,0,0,q,k)
 }
 // Brush wood, ferrule and bristles are all in the target prop frame. They
 // keep the recorded nib position, even as the wrist changes its roll.
 function rod(c,k){
   const {tx,ty,pen,s,tip}=k
   c.save();c.translate(tx,ty);c.rotate(pen);c.scale(s,s)
   const len=tip/s-2.3
   const wood=c.createLinearGradient(0,-1.22,0,1.22)
   ;['#231319','#754632','#af7652','#452225','#2c1520'].forEach((v,i)=>wood.addColorStop(i*.25,v))
   c.fillStyle=wood;c.beginPath();c.roundRect(8,-1.04,len-8,2.08,.95);c.fill()
   const ink=c.createLinearGradient(0,0,11,0)
   ;['#140e17','#25151c','#604238','#be9782','#f9dfb9'].forEach((v,i)=>ink.addColorStop(i*.25,v))
   c.fillStyle=ink;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(4,-.35,5,-2.65,10,-1.77);c.lineTo(10,1.66);c.quadraticCurveTo(6,2.3,0,0);c.fill()
   const gold=c.createLinearGradient(0,-1.54,0,1.54)
   ;['#583524','#ffe49e','#c3894e','#4d2821'].forEach((v,i)=>gold.addColorStop(i/3,v))
   c.fillStyle=gold;c.fillRect(9.55,-1.38,3.4,2.76);c.fillRect(13.2,-1.18,.65,2.36);c.fillRect(len-1.8,-1.03,1,2.06)
   c.restore()
 }
 // A rigid wrist band is clipped inside the lip of the large sleeve. Only
 // the wrapped forearm between the cuff and that lip changes projected length.
 function forearm(c,k){
   const {ex,ey,wristX:wx,wristY:wy,s,fore}=k
   const theta=atan2(ey-wy,ex-wx),len=hypot(ey-wy,ex-wx)
   c.save();c.translate(wx,wy);c.rotate(theta)
   const scale=clamp(len/144,.165*s,.36*s)
   const bore=.189*s
   c.scale(scale,bore);c.rotate(-.278)
   c.beginPath();c.roundRect(-53,-86,205,173,44);c.clip();c.drawImage(brace,-54,-88,229,210)
   c.restore()
 }
 function palm(c,k){
   const {gx,gy,pen,turnPalm,handSize,tip,s}=k
   c.save();c.translate(gx,gy);c.rotate(turnPalm);c.scale(handSize,handSize)
   c.beginPath();c.moveTo(-29,-131);c.lineTo(160,-148);c.lineTo(165,100);c.lineTo(-25,100);c.lineTo(-27,40);c.closePath();c.clip()
   c.drawImage(hand,-160,-164,356,346);c.restore()
 }
 return {solve,sleeve:sleeveLayer,forearm,palm,rod}
}
// Studio entrance, stage units. Recovering an elbow from a screen-space wrist
// flip moved the hand farther than its reach in one frame. Plan the entire
// arc instead. The original camera and every water cue keep their time.
function entryPose(raw,f){
 if(f>=36)return raw
 const track=[
  // frame, elbow offsets from eye, elevation of line from nib to elbow, length
  [0,-48,48,-20,78],[7,-54,52,-13,81],[13,-59,50,-6,83],
  [18,-66,39,17,83],[22,-64,18,53,82],[25,-54,3,85,82],
  [27,-49,-3,94,84],[29,-53,-9,88,86],[32,-69,-19,53,86],
  [34,-70,-19,35,85],[36,-63,-14,52,84]]
 let i=0
 while(i<track.length-2&&track[i+1][0]<f)i++
 const b=track[i],c=track[i+1],a=track[i-1]||b,d=track[i+2]||c
 const w=c[0]-b[0],u=(f-b[0])/w,v=1-u
 const evalK=j=>b[j]+(c[j]-b[j])*u*u*(3-2*u)+w*u*v*(v*(c[j]-a[j])/(c[0]-a[0])-u*(d[j]-b[j])/(d[0]-b[0]))
 let out=raw.slice()
 const s=raw[4],x=raw[1]+s*evalK(1),y=raw[2]+s*evalK(2)
 const theta=evalK(3)*Math.PI/180,r=evalK(4)*s
 const p=Math.min(1,Math.max(0,(f-33)/3)),t=p*p*(3-2*p)
 const move=(j,val)=>out[j]=val+(out[j]-val)*t
 move(7,x);move(8,y);move(15,x-r*Math.cos(theta));move(16,y-r*Math.sin(theta))
 return out
}
// Polar curves avoid reversing the elbow pole at the top of the stroke.
// Distances and bearings are relative to the travelling figure, so that a
// camera move cannot unintentionally change the forearm length.
function takeBrushPose(k,f) {
  const arcs=[
    [[35,139,41],[38,138,64],[43,138,76],[47,136,85],[50,128,85],[52,127,67],[54,129,34],[56,134,4],[58,137,-8],[60,136,-10],[63,129,-4],[66,126,-2]],
    [[187,119,14],[190,116,16],[193,111,42],[196,102,87],[199,107,122],[200,109,126],[202,116,104],[204,130,67],[206,143,37],[208,145,30],[211,144,30]],
    [[280,115,30],[284,124,18],[287,130,0],[289,128,3],[292,113,23],[296,91,46],[298,86,50],[300,103,44],[303,129,19],[306,134,8],[310,134,5]],
    [[320,136,6],[323,137,6],[325,133,8],[328,120,14],[332,118,15]]
  ]
  const track=arcs.find(a=>a[0][0]<f && f<a[a.length-1][0])
  if(!track)return k
  let i=0
  while(i<track.length-2&&track[i+1][0]<f)i++
  const b=track[i],c=track[i+1],a=track[i-1]||b,d=track[i+2]||c
  const w=c[0]-b[0],u=(f-b[0])/w,v=1-u
  const evalK=j=>b[j]+(c[j]-b[j])*u*u*(3-2*u)+w*u*v*(v*(c[j]-a[j])/(c[0]-a[0])-u*(d[j]-b[j])/(d[0]-b[0]))
  const blend=Math.min(1,(f-track[0][0])/2,(track[track.length-1][0]-f)/2)
  const r=evalK(1)*k[4],a0=evalK(2)*Math.PI/180,b0=blend*blend*(3-2*blend)
  const out=k.slice()
  out[15]+=b0*(k[1]-25*k[4]-r*Math.cos(a0)-k[15])
  out[16]+=b0*(k[2]+23*k[4]-r*Math.sin(a0)-k[16])
  return out
}
function stagedPose(source,f){
 const raw=source(f)
 const k=takeBrushPose(entryPose(raw,f),f)
 if(f>=90)return k
 const p=k.slice()
 const s=p[4]
 // The reference originally first reveals the head alone. Support its
 // shoulders from below instead of pulling the jacket across a hidden pelvis.
 const bearing=(p[5]-p[1])/s
 if(bearing<11)p[5]=p[1]+s*(11+21*Math.tanh((bearing-11)/21))
 const height=(p[6]-p[2])/s
 if(height<87)p[6]=p[2]+s*(87+5*Math.tanh((height-87)/5))
 if(f>66&&f<70){
   const a=source(66),b=source(70),u=(f-66)*.25,t=u*u*(3-2*u)
   for(let i=1;i<27;i++)p[i]=a[i]+(b[i]-a[i])*t
   p[0]=f
 }
 return p
}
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
// Screen-space stance calibrated to the shoulders, sash, and scale of the actor.
// Use the supplied sketch for direction and balance, not as a traced skeleton.
// Stop at the lower shins, before boot trim. No water on the actor.
function bindLegs(art,make){
 const {sin,cos,PI,hypot,min,max,abs,ceil,floor}=Math
 const mix=(u,v,t)=>u+(v-u)*t,sat=v=>max(0,min(1,v))
 const ease=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
 // Local coordinates in a low three-quarter view. The brush side is nearer.
 // The upper torso turns across the hips. Feet remain planted as the waist leads.
 const ends=[[-82,198],[5,195]]
 function solve(f,x,y,s,lean){
   const idle=f>=90&&f<180
   const pulse=(a,b,c,d)=>ease(a,b,f)*ease(d,c,f)
   const lift=pulse(3,22,27,45),sweep=pulse(26,43,52,66),land=pulse(68,71,75,89)
   const gather=pulse(181,194,197,207),strike=pulse(191,207,220,239),release=pulse(220,233,238,250)
   const cast=pulse(258,282,286,302),turn=pulse(285,309,317,333),trail=pulse(306,321,330,351)
   const ph=2*PI*(f<90?(f-90)/90:idle?(f-90)/90:f<252?(f-180)/71:(f-252)/107)
   const swell=(1-cos(ph))*.5,breath=sin(ph)*swell
   const leanRad=lean*PI/180
   // Lead with the waist. Shift over the straight leg during the stroke,
   // then let the cloth settle. The ankle plane recedes slightly.
   const pelvisX=2*lift-3*sweep+2.3*strike-1.6*release+2*cast+1.8*turn-8*sin(leanRad)
   const pelvisY=3*land+2*gather+2*strike-1.1*turn+.42*swell
   const follow=5*lift-6*sweep-2*land+1.1*gather-2.3*strike+1.0*release+2.7*cast+.9*turn-2.6*trail
   const height=3.6*pulse(22,30,34,42)+1.9*lift-1.6*sweep-2.6*gather-1.6*strike+2.1*turn+1.35*trail
   // The belt slopes down towards screen right. Project the transverse
   // pelvic axis into this same plane instead of drawing a horizontal bar.
   const yaw=(41+8*sweep-5*lift-4*gather+6*strike-4*release+4*cast-6*turn+2*trail)*PI/180
   const roll=.071+.48*leanRad+.025*cast-.016*strike
   const reach=15.8*cos(yaw)
   const depth=15.8*sin(yaw)
   const center=-4+pelvisX
   return ends.map(([wx,wy],j)=>{
     const side=j?1:-1
     const hip=[center+side*reach,33+pelvisY+side*(depth*.245+reach*roll)]
     const ankle=[wx+follow+side*(2.1*lift+1.5*sweep+1.35*strike-2*turn),wy+height]
     const t=j?.486:.468,spread=j?3.4:-5.75
     const bend=j?-.55*land-.7*gather-.8*strike+.42*release+.53*turn+.13*breath:
       -1.9*land-1.6*gather-2.9*strike+1.25*release-2*cast+1.55*turn-.82*trail-.55*breath-2.8*lift
     const knee=[mix(hip[0],ankle[0],t)+spread+bend+2.4*(sin(yaw)-.65),
                 mix(hip[1],ankle[1],t)+(j?.06:.44)*bend]
     const point=p=>[x+s*p[0],y+s*p[1]]
     return {hip:point(hip),knee:point(knee),ankle:point(ankle),s,depth:side*depth,yaw,flow:sin(ph-.54)+sin(.54)+.9*strike+.84*trail+.6*sweep}
   })
 }
 // Read only the unshod part of each leg atlas. The two separate cloth
 // panels keep the lighting direction continuous across both thighs.
 const panels=[0,1].map(j=>{
   const w=314,h=471,c=make(w,h).getContext('2d',{willReadFrequently:true})
   c.imageSmoothingQuality='high';c.drawImage(art,j*art.width/2,0,art.width/2,art.height,0,0,w,h)
   const data=c.getImageData(0,0,w,h).data,mid=[],base=[],widths=[]
   for(let y=0;y<h;y++){
     let l=0,r=w-1
     while(l<r&&data[(y*w+l)*4+3]<120)l++
     while(r>l&&data[(y*w+r)*4+3]<120)r--
     widths.push(r>l?r-l+1:100)
     mid.push(r>l?(l+r)*.5:j?196:197)
   }
   for(let y=0;y<h;y++){
     let v=0,r=0
     for(let i=-20;i<=20;i++){const a=21-abs(i);v+=a*mid[min(h-1,max(y+i,54))];r+=a}
     base.push(v/r)
   }
   return {data,mid,base,widths,w,h}
 })
 const W=480,H=490,buf=make(W,H).getContext('2d',{willReadFrequently:true}),image=buf.createImageData(W,H)
 function skin(j,leg,X,Y){
   const {hip:[hx,hy],knee:[kx,ky],ankle:[ax,ay],s,flow,depth,yaw}=leg
   const {w,h,data,base,mid,widths}=panels[j],out=image.data
   const top=max(0,floor(2*(hy-Y-24*s))),end=min(H,ceil(2*(ay-Y+5*s)))
   const runA=(kx-hx)/(ky-hy),runB=(ax-kx)/(ay-ky)
   for(let i=top;i<end;i++){
     const y=Y+(i+.5)*.5,v=(y-ay)/s
     const u=(y-hy)/(ky-hy),t=(y-ky)/(ay-ky)
     const flex=ease(-13,13,(y-ky)/s),legPos=mix(hx+runA*(y-hy),kx+runB*(y-ky),flex)
     const waist=ease(-.28,.19,u),waistX=hx+(j?1:2)*s
     const billow=(j?-1.65-.32*flow:.88+.32*flow)*sin(PI*sat(t*1.26))
     const center=mix(waistX,legPos,waist)+s*billow
     const k=j?365:337
     const rise=ease(-.34,1,u)
     const strain=sin(PI*sat(t))*(j?-10+3*flow:11-3*flow)
     const src=(u<1?104+(k-104)*(u+.31)/1.31:k+(699-k)*t+strain)*h/940
     if(src<0||src>=h-1)continue
     const row=src|0,fy=src-row
     const here=y0=>mix(y0[row],y0[row+1],fy)
     const origin=mix(here(base),here(mid),.85+.13*ease(.73,.99,t))
     // Taper from the seat through a defined knee to a narrow bound cuff.
     // Retain individual creases but limit the atlas's oversized calf balloon.
     const calf=ease(.03,.32,t)*ease(.68,.36,t)
     const width=(37.9+2.7*ease(-.2,.13,u)-12.35*ease(.06,.93,u)
       -2.1*ease(.01,.23,t)+1.6*calf-6.25*ease(.39,.86,t)-1.96*ease(.74,1,t))
       *(1-.006*depth)
     const texWidth=here(widths),reference=u<1?116:mix(108,81,ease(.58,.99,t))
     const step=s*width/(.75*texWidth+.25*reference)
     const a=max(0,floor(2*(center-X-41*s))),b=min(W,ceil(2*(center-X+41*s)))
     const light=(j?.74:.90)*(.66+.26*rise+.055*ease(.3,.9,t))
     for(let m=a;m<b;m++){
       const x=X+(m+.5)*.5,dx=(x-center)/s
       // The far knee turns towards the facing of the chest; retain the
       // outside edge of the near leg on the brush side.
       const qx=dx*2/width
       const tx=origin+(j?-1:1)*(x-center)/step+(j?2:5)*max(0,1-qx*qx)*sin(yaw)
       if(tx<0||tx>=w-1)continue
       const ix=tx|0,d=(row*w+ix)*4,e=d+w*4
       if(!(data[d+3]|data[d+7]|data[e+3]|data[e+7]))continue
       const fx=tx-ix,p=(1-fx)*(1-fy)*data[d+3],q=fx*(1-fy)*data[d+7],r=(1-fx)*fy*data[e+3],t0=fx*fy*data[e+7]
       const sum=p+q+r+t0
       if(sum<.5)continue
       const rim=v-.64+.018*dx*dx+.27*dx*runB
       const opacity=ease(.48,-.42,rim)*ease(-.305,-.145,u)
       const alpha=sum*opacity
       if(alpha<.5)continue
       const o=(i*W+m)*4,keep=out[o+3]*(1-alpha/255),total=alpha+keep
       const turnIn=1-.16*ease(-13,-5,v)+.10*ease(-5,-2.7,v)
       const shade=light*turnIn*(j?1.03-.24*ease(.35,.99,qx):1-.23*ease(.0,.96,qx))*(1-.39*ease(-3.6,-.5,rim))*(1-.18*ease(-17,-3,dx)*ease(-.05,.4,u)*ease(.88,.26,t))
       const bounce=ease(-48,0,v)
       for(let n=0;n<3;n++){
         const color=(data[d+n]*p+data[d+4+n]*q+data[e+n]*r+data[e+4+n]*t0)*shade
         const env=n===2?9+10*bounce:n===1?4+9*bounce:4+4*bounce
         out[o+n]=(color*opacity+env*alpha+out[o+n]*keep)/total
       }
       out[o+3]=total
     }
   }
 }
 function legs(c,f,x,y,s,lean,bones){
   const X=floor(x-148),Y=floor(y-12)
   c.save();c.translate(x,y);c.scale(s,s);c.rotate(lean*PI/330)
   const g=c.createLinearGradient(-29,0,25,0)
   ;['#302039','#513563','#35223f','#271931','#4f365d','#30213c'].forEach((k,i)=>g.addColorStop(i/5,k))
   c.fillStyle=g;c.beginPath();c.moveTo(-26,-3);c.lineTo(19,-3)
   c.bezierCurveTo(23,16,14,34,7,40);c.quadraticCurveTo(-1,51,-29,38)
   c.quadraticCurveTo(-31,22,-26,-3);c.fill();c.restore()
   image.data.fill(0);skin(1,bones[1],X,Y);skin(0,bones[0],X,Y)
   buf.putImageData(image,0,0);c.drawImage(buf.canvas,X,Y,W/2,H/2)
 }
 legs.solve=solve
 return legs
}
function bindWardrobe(bits,make,bind,poses,keys){
 const assets={}
 const sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t
 const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
 const {sin,cos,min,max,floor,hypot}=Math
 let binding,pattern,keyFrames
 // Scalar luminance with associated alpha. Separate the painted fold, local
 // occlusion and thread detail without picking up other islands at the edges.
 function field(p,w,h){
   const light=new Float32Array(w*h),alpha=new Float32Array(w*h)
   for(let i=0,j=0;i<light.length;i++,j+=4){
    light[i]=.25*p[j]+.60*p[j+1]+.15*p[j+2];alpha[i]=p[j+3]/255
   }
   const mean=r=>{
    const line=new Float32Array(w*h),weight=new Float32Array(w*h),out=new Float32Array(w*h)
    for(let j=0;j<h;j++){
      let s=0,n=0
      for(let i=-r;i<w;i++){
       if(i+r<w){const m=i+r+j*w;s+=light[m]*alpha[m];n+=alpha[m]}
       if(i>r){const m=i-r-1+j*w;s-=light[m]*alpha[m];n-=alpha[m]}
       if(i>=0){line[i+j*w]=s;weight[i+j*w]=n}
      }
    }
    for(let i=0;i<w;i++){
      let s=0,n=0
      for(let j=-r;j<h;j++){
       if(j+r<h){const m=i+(j+r)*w;s+=line[m];n+=weight[m]}
       if(j>r){const m=i+(j-r-1)*w;s-=line[m];n-=weight[m]}
       if(j>=0)out[i+j*w]=n>.002?s/n:light[i+j*w]
      }
    }
    return out
   }
   return {light,mean}
 }
 // Lift brushwork from the original silk panel. Remove the panel's lighting
 // before following the skirt grain, so it never produces a second highlight.
 function textile(ctx){
   const [x,y,w,h]=binding.mantle,im=ctx.getImageData(x,y,w,h)
   const {light,mean}=field(im.data,w,h),base=mean(5),fine=mean(1)
   const detail=light.map((v,i)=>Math.tanh((v*.6+fine[i]*.4-base[i])/19)*smooth(50,170,im.data[i*4+3]))
   const read=(a,b)=>{
     const u=a-2*(w-2)*floor(a/(2*w-4)),v=b-2*(h-2)*floor(b/(2*h-4))
     const x=min(u,2*w-4-u),y=min(v,2*h-4-v),i=floor(x),j=floor(y),d=j*w+i
     return mix(mix(detail[d],detail[d+1],x-i),mix(detail[d+w],detail[d+w+1],x-i),y-j)
   }
   return (x,y)=>read(.8*x+.65*y+6*sin(.03*y),.61*y-.36*x)*.72+read(1.72*x+1.31*y,2.21*y-.89*x)*.28
 }
 // Shared indigo shadows, mulberry midtones and muted silk highlights.
 function grade(ctx,rect,kind,slot){
   const [l,t,w,h,X,Y,z]=rect,im=ctx.getImageData(l,t,w,h),p=im.data
   const {light,mean}=field(p,w,h)
   const skirt=kind.startsWith('silk')&&kind!=='silk5',belt=kind==='silk5',collar=kind==='face'
   const sleeve=kind==='cap'||kind==='rear',grip=kind==='grip'
   const fine=mean(skirt?2:1),base=mean(skirt?9:3)
   const cap=kind==='cap'
   let ox,oy,dx,dy,span
   if(cap){
     const k=keyFrames.get(slot[0])
     ox=k[7];oy=k[8];dx=k[21]-ox;dy=k[22]-oy;span=hypot(dx,dy)||1
     dx/=span;dy/=span
   }
   const front=kind==='silk2'||kind==='silk3'||kind==='silk4'
   for(let i=0,k=0;i<light.length;i++,k+=4){
    if(!p[k+3])continue
    const xx=i%w,yy=floor(i/w),u=xx/w,v=yy/h
    const x=X+xx/z,y=Y+yy/z,R=p[k],G=p[k+1],B=p[k+2],L=light[i]
    // The face and hair share this island with the scarf. Do not grade skin.
    if(collar&&(yy<179||B<R+4||B<G+12))continue
    const pigment=smooth(1,24,B-G)*smooth(-13,5,B-R)
    const gold=smooth(4,30,R-B)*smooth(58,134,L)
    const edge=L-fine[i],ridge=fine[i]-base[i]
    let weight=pigment,tone=L,blue=0,warm=0
    if(skirt){
      const hi=smooth(48,133,L),back=smooth(312,444,x)
      const turn=smooth(156,192,y-(x-400)*.18)
      const occlusion=(1-turn)*(front?15:19)
      const brush=pattern(x*2+Number(kind[4])*19,y*2)
      // Keep a dark reflected side by the right hip and behind the sash.
      // Alternate the widths of the pleats instead of a run of bright tubes.
      const d=(x-402)+.72*(y-180)+.0018*(y-180)**2
      const seam=sin(.184*d+.42*cos(y*.08))+sin(.053*d-.009*y)
      const grain=brush*(4.0+hi*6.3)+seam*(1.2+hi*.9)
      const overlap=kind==='silk1'?7*Math.exp(-(((d+4)/17)**2)):0
      tone=L-.21*edge-.19*ridge-14*hi-2.8*front-occlusion-overlap+grain
      tone-=19*smooth(351,385,x)*smooth(201,174,y-.004*(x-381)**2)
      tone+=1.2-3*back+smooth(266,336,y)*4.5
      blue=smooth(236,332,y)*5+3*back
      warm=(1-back)*hi*5
      weight=.81*pigment
    }else if(belt){
      // Gold tooling and red leather share the lower lapel shadow. Keep jade.
      const jade=smooth(2,27,G-R)
      if(jade>.5)continue
      const border=174.18+(x-393)**2*(x<393?.011:.0087)
      const dx=x-377.6+.205*(y-155),end=428.2+.075*(y-162)-x
      const side=1-smooth(0,13,min(dx,end))
      const wrap=smooth(-6.5,-.2,y-border)
      const top=smooth(4,.2,y-151.55-.0077*(x-390)**2)
      const shade=.962-.305*side-.165*wrap+.055*top
      const trim=pattern(x*2.2,y*2.1)*4.5
      p[k]=R*.89*shade+5+edge*.12+trim+12*wrap
      p[k+1]=G*.93*shade+2+6*wrap+trim
      p[k+2]=B*.97*shade+8+15*side+15*wrap+trim
      // The little triangular tips are turned back into the sash.
      p[k+3]*=smooth(-1.9,.2,min(dx,end)+.18-.10*max(0,y-border+6)**2)
        *smooth(1.2,-.85,y-border+side*1.65)
      continue
    }else if(sleeve||grip){
      if(!cap&&B<G+2)continue
      const upper=cap
      // The hot patch on the upper arm is reflected light on silk, not white trim.
      const glare=upper?smooth(76,165,L):0
      const reflected=smooth(1,10,B-G)*smooth(38,9,R-B)
      weight=max(pigment,reflected*(upper?.94:.48))*smooth(0,10,B-G)
      tone=L+min(6,.72*edge)+.31*ridge-glare*50-smooth(97,157,L)*8
      if(upper){
        const ax=slot[6]+u*slot[8]-ox,ay=slot[7]+v*slot[9]-oy
        const along=(ax*dx+ay*dy)/span,across=(ay*dx-ax*dy)/span
        // Fabric is pulled taut at the shoulder and bunches towards the cuff.
        // Use the recorded elbow axis so highlights follow the arm through a turn.
        const fold=across*10+along*2.7+sin(3*along+.8*across)
        const raised=cos(fold)+.48*cos(fold*1.94+.92)
        const vein=smooth(.12,.69,along)*smooth(1.64,.96,along)
        const weave=pattern?pattern(82*along+41,56*across+28):0
        const texture=vein*(raised*(4.1+1.9*glare)+weave*9)
        const core=smooth(.2,.56,along)*smooth(45,14,R-B)
        weight=max(weight,core*smooth(-10,6,B-G))
        tone+=3.5-4.1*v-7*glare+texture
      }
      if(kind==='rear')tone-=2.3
      blue=kind==='rear'?4:1;warm=upper?3.2:0
    }else{
      tone=L+.26*edge+.16*ridge+(collar?-3:2)
      if(!collar&&kind==='chest'&&L>66&&B>=R-1&&B-G<17){
        const shade=.75*edge-3*smooth(134,165,y)
        p[k]=R+shade+2;p[k+1]=G+shade;p[k+2]=B+shade+1
      }
      weight*=(collar?.43:.72)*smooth(16,45,B-G)*smooth(195,118,L)
    }
    if(gold>0&&skirt){
      const a0=gold*.72
      p[k]=mix(R,R*.93+11,a0);p[k+1]=mix(G,G*.95+11,a0);p[k+2]=mix(B,B*.93+12,a0)
    }
    if(weight<.01)continue
    // Map lightness and chroma independently so reflected light cannot bleach
    // a fold into the same colour as the inner white robe.
    const a=smooth(21,78,tone),glint=smooth(98,158,tone)
    const chroma=(.48+.52*a)*(1-.37*glint)
    const rr=tone+chroma*(14+7*a)+warm
    const gg=tone-chroma*(13+5*a)+.28*blue
    const bb=tone+chroma*(32+12*a)+blue
    p[k]=mix(p[k],rr,weight);p[k+1]=mix(p[k+1],gg,weight);p[k+2]=mix(p[k+2],bb,weight)
   }
   ctx.putImageData(im,l,t)
 }
 {
   keyFrames=new Map(keys.map(k=>[k[0],k]))
   binding=bind
   const panel=make(...bind.size).getContext("2d",{willReadFrequently:true})
   panel.drawImage(bits["cc-actor.webp"],0,0,...bind.size);pattern=textile(panel);panel.canvas.width=1
 }
 assets.finishCloth=canvas=>{
   const ctx=canvas.getContext('2d',{willReadFrequently:true})

   for(const kind of ['silk0','silk1','silk2','silk3','silk4','silk5','chest','rear','face','reverse'])grade(ctx,binding[kind],kind)
 }
 // Wrap the leather around the torso. The lapel compresses just above
 // the top welt. The hem casts a soft contact shadow onto gathered cloth.
 const waistTex=make(318,275)
 {
   const t=waistTex.getContext('2d',{willReadFrequently:true}),im=t.createImageData(318,275)
   const bell=d=>Math.exp(-d*d)
   for(let row=0;row<275;row++)for(let col=0;col<318;col++){
     const x=362+col/4,y=135+row/4,k=(row*318+col)*4
     const l=151.6+(x-390)**2*(x<390?.017:.0079)
     const r=174.18+(x-393)**2*(x<393?.011:.0087)
     const under=y>165,d=under?y-r:l-y
     if(d< -2.25)continue
     const w=under?smooth(375,382,x)*smooth(430,424,x):smooth(379,384,x)*smooth(426,421,x)
     const cast=under?.39*bell((d-.1)/3.6)+.16*bell((d-1)/8):.38*bell((d-.1)/2.6)+.09*bell(d/6)
     const fold=under?(x-390)+.73*d:(x-392)+.48*d
     const line=(q,r)=>bell((fold-q)/r)
     const creases=under?
       line(0,1.5)+line(8+.40*d,1.4)+line(15+.75*d,2.25)+line(28+.86*d,2):
       line(1-.22*d,1.45)+line(12-.2*d,1.3)+line(19+.23*d,1.8)
     const glint=under?line(3,1.6)+line(11+.48*d,1.65)+line(24+.86*d,1.4):
       line(5-.2*d,1.9)+line(15.4,1.55)+line(22+.23*d,1.4)
     const v=cast+(.285*creases-.18*glint)*bell((d-3)/(under?11:6.3))
     im.data[k]=v>0?23:246;im.data[k+1]=v>0?10:185;im.data[k+2]=v>0?39:178
     im.data[k+3]=255*Math.abs(v)*w*smooth(-2.25,-.6,d)*smooth(138,145,y)
   }
   t.putImageData(im,0,0)
 }
 assets.seam=c=>c.drawImage(waistTex,362,135,79.5,68.75)
 // Two side gores are sewn into the rear half of the belt. Coordinates for
 // the folds are in the belt's rest frame. The cloth at each height shares
 // the same displacements, including the facing and both rows of piping.
 const bare=bindLegs(bits['cc-legs.webp'],make)
 function drape(c,f,x,y,s,lean,bones,front,belt){
   const idle=f>=90&&f<180
   const phase=2*Math.PI*(f<90?(f-90)/90:idle?(f-90)/90:f<252?(f-180)/71:(f-252)/107)
   const strength=idle?.63:f<90?.96:1.06
   const w=(d)=>sin(phase-d)+sin(d)
   const puff=(a,b,z,d)=>smooth(a,b,f)*smooth(d,z,f)
   const gust=6*puff(12,33,49,73)+10*puff(194,214,223,244)+8*puff(266,300,318,352)
   const l=(bones[0].knee[0]-x)/s+54,r=(bones[1].knee[0]-x)/s-10
   c.save();c.translate(x,y);c.scale(s,s)
   c.lineJoin='round';c.lineCap='round'
   const gradient=(x0,y0,x1,y1,...colors)=>{
     const g=c.createLinearGradient(x0,y0,x1,y1)
     colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
     return g
   }
   function panel(side){
     // Independent slack on each side. Interior points respond to the hip,
     // while the lower selvage follows the wind with a delay.
     const v=side>0?r:l
     const offset=side>0?.49:1.13
     return (i,j)=>{
       const u=smooth(6,180,j),h=min(1,j/170)
       const a=phase-.85*h-offset
       const vx=(3.7*w(offset+1.6*h)+1.7*(sin(2*a)-sin(-1.7*h-2*offset)))*strength
       const vy=(2.7*w(offset+2*h-1.1)+1.14*w(.7+h))*strength
       const wrap=.58*v*smooth(0,93,j)
       const roll=belt*(1-smooth(4,94,j)),co=Math.cos(roll),si=Math.sin(roll)
       const X=i+wrap+.21*lean*h+u*(vx-gust*(side>0?.5:.9))
       const Y=j+u*(vy-.54*gust)+u*.004*i*lean
       return [co*X-si*Y,si*X+co*Y]
     }
   }
   const left=panel(-1),right=panel(1)
   function line(fn,points,fill,stroke,width){
     c.beginPath();c.moveTo(...fn(points[0],points[1]))
     for(let k=2;k<points.length;k+=6)c.bezierCurveTo(...fn(points[k],points[k+1]),...fn(points[k+2],points[k+3]),...fn(points[k+4],points[k+5]))
     if(fill){c.closePath();c.fillStyle=fill;c.fill()}
     if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
   }
   if(!front){
     // Inside of the far panel. It hangs past the outside of the calf and
     // returns towards the split. It is always behind both legs.
     const shade=gradient(-57,116,38,136,'#351c45','#20142e','#452555','#221636','#302043','#171428','#493062')
     line(right,[-21,6, 19,0,21,12,29,45, 38,87,35,135,11,166, 6,172,2,175,-1,178, -16,167,-42,182,-51,163, -37,133,-35,70,-21,6],shade)
     line(right,[24,43, 24,112,-6,139,-49,169, -12,152,10,154,24,128, 31,107,31,68,24,43],gradient(-15,148,1,163,'#3a1c52','#693877','#372047'))
     line(right,[26,43, 36,108,13,147,-1,178, 20,157,43,104,26,43],gradient(4,115,34,124,'#1a1230','#2c1b41','#533062','#1e1830'))
     line(right,[-50,163,-39,181,-16,166,-1,177,18,161,40,106,27,47],null,'#956849',.85)
     line(right,[-49,160,-39,177,-17,164,0,174,17,156,36,104,26,55],null,'#735075',.75)
     // Longer return on the brush side, turning over to a muted plum lining.
     const back=gradient(-119,99,-33,157,'#39254f','#301837','#151026','#291832','#4f285f','#281633')
     line(left,[-26,6, -47,52,-68,98,-138,133, -115,139,-99,165,-79,168, -69,171,-58,147,-41,116, -20,93,18,26,12,11],back)
     line(left,[-111,143,-99,137,-84,154,-65,150, -70,162,-86,166,-97,153, -99,151,-103,147,-111,143],gradient(-80,142,-83,167,'#291433','#5b326b','#26152d'))
     line(left,[-136,133,-114,139,-99,164,-79,167, -69,170,-58,147,-43,119],null,'#855561',.86)
     line(left,[-122,137,-105,145,-95,162,-76,164],null,'#ab7858',.52)
   }else{
     // The lip of the side split turns in front of the outer knee only.
     // The lining behind the legs is never drawn on this pass.
     line(right,[19,29,42,87,24,148,1,170, 10,143,15,96,9,51],gradient(11,111,30,116,'#352047','#69407c','#452653','#231635'))
     line(right,[20,53,36,111,18,151,2,169],null,'#b48658',1.12)
     line(right,[18,52,32,111,16,151,3,166],null,'#805568',.72)
     line(left,[-20,16,-49,94,-72,142,-92,157, -56,150,-47,125,-27,84, -13,55,-17,37,-20,16],gradient(-78,109,-53,139,'#1e102e','#513062','#754684','#302042'))
     line(left,[-28,85,-47,125,-56,150,-92,157],null,'#9f7060',.86)
   }
   c.restore()
 }
 function lowerBody(c,f,x,y,s,lean,belt){
   const legs=bare.solve(f,x,y,s,lean)
   drape(c,f,x,y,s,lean,legs,false,belt)
   bare(c,f,x,y,s,lean,legs)
   drape(c,f,x,y,s,lean,legs,true,belt)
 }
 lowerBody.solve=bare.solve
 assets.legs=lowerBody
 return assets
}

const CCActor = (assets,makeCanvas=(w,h)=>{
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h;return canvas
}) => {
  let wardrobe,atlas=assets['cc-actor.webp']
  const bind={"silk0":[2,2,442,342,232,165.5,2],"face":[449,2,287,335,365.5,44.25,4],"silk1":[2,349,389,300,253.5,162,2],"hair":[396,349,311,272,393,66,3],"silk3":[712,349,80,218,393.5,167.5,2],"rightBoot":[797,349,142,202,374.5,260,2],"rear":[2,654,231,199,404,106.5,2],"silk2":[238,654,321,197,245,164.5,2],"lining":[564,654,239,193,333,222,2],"grip":[808,654,214,169,267,65,3],"leftBoot":[2,858,133,167,331.5,248.5,2],"silk4":[140,858,344,166,225,164,2],"chest":[489,858,203,164,347,84,2],"satin":[697,858,166,136,0,0,2],"reverse":[868,858,166,136,0,0,2],"mantle":[2,1030,166,136,0,0,2],"fold":[173,1030,213,117,304.5,84,2],"locks":[391,1030,210,100,395.6666666666667,67,3],"silk5":[606,1030,121,76,371.5,150.5,2],"size":[1120,1168]}
  const keys=[[0,452.79,447.08,15.36,0.54,434.5,457,414,447,386.62,442.39,424,500,11.96,33,387,421,387,446,398,451,439,443,0,0,0,0,438.75,443.04,433.53,439.97,428.36,436.83,424.39,432.4,425.88,426.78,422.14,425.82,418.18,430.23,416.54,436.04,415.58,442.01,415.42,448.03,418.98,452.81,423.78,456.5,428.57,459.83,424.15,455.7,419.85,451.46,420.98,446.51,426.8,444.95,432.77,444,424,500,424.1,500.03,424.19,500.06,424.29,500.09,424.39,500.12,424.49,500.15,424.58,500.17,424.58,500.17,424.49,500.15,424.39,500.12,424.29,500.09,424.19,500.06,424.1,500.03],
[1,452.79,447.08,15.48,0.54,434.5,457,414,447,386.62,442.39,424,500,11.96,33.07,387,421,387,446,398,451,439,443,0,0,0,0,438.75,443.04,433.53,439.97,428.36,436.83,424.39,432.4,425.88,426.78,422.14,425.82,418.18,430.23,416.54,436.04,415.58,442.01,415.42,448.03,418.98,452.81,423.78,456.5,428.57,459.83,424.15,455.7,419.85,451.46,420.98,446.51,426.8,444.95,432.77,444,424,500,424.1,500.03,424.19,500.06,424.29,500.09,424.39,500.12,424.49,500.15,424.58,500.17,424.58,500.17,424.49,500.15,424.39,500.12,424.29,500.09,424.19,500.06,424.1,500.03],
[2,439.35,429.13,15.8,0.47,420.5,446,404,426,385.84,434.98,420,487,9.8,33.26,387,421,387,446,390,432,425,430,0,0,0,0,424.79,429.96,420.41,424.29,416.94,418.06,418.65,412.19,425.63,410.71,429.56,405.82,423.86,402.04,416.8,401.83,411.37,406.3,407.95,412.58,405.28,419.22,403.65,426.17,406.94,432.21,413.1,435.83,417.84,435.3,412.05,431.11,410.7,427.44,417.76,428.62,420,487,420.1,487.03,420.19,487.06,420.29,487.09,420.39,487.12,420.49,487.15,420.58,487.17,420.58,487.17,420.49,487.15,420.39,487.12,420.29,487.09,420.19,487.06,420.1,487.03],
[3,427.42,413.64,16.28,0.49,406.5,434,394,407,371.1,425.82,412,477,5.74,33.5,371,410,374,438,376,419,417,418,0,0,0,0,416.77,417.89,410.93,412.05,405.16,406.13,400.34,399.46,405.43,395.35,412.92,392.97,411.21,385.42,403.38,383.35,397.2,387.87,394.1,395.52,391.4,403.34,389.5,411.37,391.42,418.99,399.24,421.34,406.86,419.99,401.78,413.71,401.83,410.83,409.32,414.32,412,477,412.1,477.03,412.19,477.06,412.29,477.09,412.39,477.12,412.49,477.15,412.58,477.17,412.58,477.17,412.49,477.15,412.39,477.12,412.29,477.09,412.19,477.06,412.1,477.03],
[4,415.93,398.67,16.87,0.52,390.5,422.5,389,402,357.36,417.76,400,457,11.75,33.74,356,400,362,434,365,414,404,397,0,0,0,0,403.85,397.05,397.9,393.48,392.08,389.71,387.38,384.68,388.01,378.54,386.87,373.17,380.48,371.31,375.34,375.61,373.75,382.33,373.47,389.26,373.64,396.2,374.48,403.07,377.97,408.86,384.51,410.96,391.43,411.16,396.34,408.18,391.96,403.01,397.27,399.24,400,457,400.1,457.03,400.19,457.06,400.29,457.09,400.39,457.12,400.49,457.15,400.58,457.17,400.58,457.17,400.49,457.15,400.39,457.12,400.29,457.09,400.19,457.06,400.1,457.03],
[5,405.08,385.21,17.5,0.55,370.5,411,375,401,374.14,433.46,387,443,5.74,33.93,361,426,384,441,375,426,383,380,0,0,0,0,382.92,380.21,376.43,380.21,369.96,379.91,364.07,377.4,360.12,372.28,355.4,367.92,350.3,370.82,347.69,376.72,348.27,383.1,351.14,388.91,354.5,394.46,358.26,399.74,363.67,403.17,370.05,404.21,376.52,404.1,376.53,398.57,378.31,392.34,380.61,386.27,387,443,387.1,443.03,387.19,443.06,387.29,443.09,387.39,443.12,387.49,443.15,387.58,443.17,387.58,443.17,387.49,443.15,387.39,443.12,387.29,443.09,387.19,443.06,387.1,443.03],
[6,394.44,372.34,18.14,0.58,368,403.5,363,392,375.56,417.46,375,435,12.62,34,362,408,386,425,374,412,371,367,0,0,0,0,370.92,367.25,365,370.42,358.38,371.21,351.79,369.96,346.53,366.16,342.23,361.31,335.81,360.09,331.83,365.24,331.44,371.81,335.2,377.34,339.46,382.54,343.99,387.51,349.5,391.31,355.87,393.41,362.08,392.61,364.69,386.43,366.82,380.06,368.87,373.65,375,435,375.1,435.03,375.19,435.06,375.29,435.09,375.39,435.12,375.49,435.15,375.58,435.17,375.58,435.17,375.49,435.15,375.39,435.12,375.29,435.09,375.19,435.06,375.1,435.03],
[7,385.29,360.64,18.72,0.61,353,397.5,354,381,375.56,404.52,366,427,10.93,33.41,360,401,386,408,373,396,359,355,0,0,0,0,358.95,355.26,352.91,358.83,346.1,360.21,339.19,359.07,333.14,355.72,327.95,351.34,321.2,351.79,317.88,357.82,317.47,364.74,322.37,369.38,327.92,373.65,332.87,378.61,338.91,382.12,345.73,383.69,352.35,382.44,354.79,375.9,356.3,369.05,357.62,362.15,366,427,366.1,427.03,366.19,427.06,366.29,427.09,366.39,427.12,366.49,427.15,366.58,427.17,366.58,427.17,366.49,427.15,366.39,427.12,366.29,427.09,366.19,427.06,366.1,427.03],
[8,376.19,349.21,19.21,0.64,342,387.5,344,370,370.24,391.74,356,417,9.45,32,354,391,383,390,365,387,351,344,0,0,0,0,350.93,344.26,344.21,347.74,336.8,349.24,329.24,349.71,321.72,349.03,315.83,344.68,308.35,344.64,304.18,350.52,304.48,357.98,310.21,362.56,317.12,365.64,323.48,369.75,330.4,372.78,337.81,374.32,345.09,373.76,345.3,366.28,346.99,358.9,348.96,351.58,356,417,356.1,417.03,356.19,417.06,356.29,417.09,356.39,417.12,356.49,417.15,356.58,417.17,356.58,417.17,356.49,417.15,356.39,417.12,356.29,417.09,356.19,417.06,356.1,417.03],
[9,378.84,340.47,19.53,0.67,351,383,348,363,372.76,386,357,407,7.65,30.34,354,383,389,386,370,378,351,338,0,0,0,0,350.97,338.25,344.16,341.99,336.49,343.31,328.7,343.66,320.93,343.15,313.81,340.23,306.14,340.58,302.7,347.22,303.07,354.95,308.42,360.14,315.91,362.29,322.77,365.96,329.58,369.71,337.2,371.14,344.2,368.34,347.54,361.37,349.08,353.73,350.04,345.99,357,407,357.1,407.03,357.19,407.06,357.29,407.09,357.39,407.12,357.49,407.15,357.58,407.17,357.58,407.17,357.49,407.15,357.39,407.12,357.29,407.09,357.19,407.06,357.1,407.03],
[10,387.11,332.34,19.65,0.71,356.5,375,358,359,387.66,376.9,376,407,9.16,29,372,376,401,374,382,371,360,332,0,0,0,0,359.98,332.27,352.77,336.34,344.66,337.89,336.37,338,328.08,337.75,319.82,337.11,311.93,339.24,306.82,345.39,308.55,353.35,314.25,359.14,322.35,360.67,330.26,363.07,337.73,366.55,345.97,366.96,353.66,364.2,357.44,356.99,358.72,348.8,359.37,340.54,376,407,376.1,407.03,376.19,407.06,376.29,407.09,376.39,407.12,376.49,407.15,376.58,407.17,376.58,407.17,376.49,407.15,376.39,407.12,376.29,407.09,376.19,407.06,376.1,407.03],
[11,394.87,320.22,19.64,0.73,363,364,367,351,392.88,366.53,386,398,6.43,28.12,373,366,407,363,391,359,367,325,0,0,0,0,367,325.26,358.96,328.91,350.4,330.99,341.6,331.53,332.78,331.17,324.12,329.53,315.82,331.92,310.69,338.78,312.89,347.14,319.22,353.08,327.86,354.67,336.52,356.37,345.16,358.07,353.98,358.5,362.77,357.99,367,351.75,367,342.92,367,334.09,386,398,389.25,393.36,388.2,401.44,385.24,409.11,381.76,416.55,378.11,423.92,374.55,431.33,371.23,438.84,370.9,433.66,372.01,425.51,373.32,417.4,375.25,409.41,378.95,402.16],
[12,402.62,306.07,19.61,0.76,369,356.5,375,337,402,354.59,397,387,8.14,27.4,380,354,421,351,400,344,377,305,0,0,0,0,376.98,305.32,369.19,311.68,359.91,315.37,349.92,316.46,339.92,317.6,329.91,318.53,320.08,319.39,315.09,327.9,315.98,337.61,323.74,343.66,333.73,343.74,343.63,345.1,353.47,346.96,363.51,346.58,373.29,344.5,375.34,335.45,375.74,325.4,376.35,315.36,397,387,397.1,387.03,397.19,387.06,397.29,387.09,397.39,387.12,397.49,387.15,397.58,387.17,397.58,387.17,397.49,387.15,397.39,387.12,397.29,387.09,397.19,387.06,397.1,387.03],
[13,410.1,290.84,19.57,0.78,379,346.5,386,326,414.22,337.31,409,377,5.93,26.72,391,339,428,333,411,327,384,294,0,0,0,0,384.17,296.72,376.95,301.39,368.82,304.14,360.38,305.79,352.28,308.67,343.84,309.77,336.19,312.46,331.98,319.85,334.01,327.96,341.01,332.31,349.61,332.02,358.21,332.22,366.81,331.89,375.33,330.72,383.71,328.8,386.19,322.45,385.26,313.9,384.71,305.31,409,377,412.77,377.38,410.8,384.74,407.02,391.4,404.74,398.7,403.15,406.2,399.73,413.01,394,416.96,395.37,409.53,397.26,402.1,398.65,394.56,399.72,386.97,402.14,379.75],
[14,416.77,274.81,19.5,0.81,391,336,397,313,427.43,323.02,416,363,6.43,25.96,403,324,445,318,424,311,392,279,0,0,0,0,392.43,281.89,385.77,287.35,378.31,291.62,370.32,294.81,361.98,296.9,353.4,297.38,345.12,299.29,340.1,306.15,343.19,313.13,351.2,316.19,359.76,316.87,368.32,315.99,376.92,315.83,385.51,316.16,393.96,314.65,396.11,307.45,394.93,298.92,393.68,290.41,416,363,422.48,358.07,424.48,366.09,421.61,373.7,417.2,380.72,415.37,389,412.17,396.81,406.36,402.91,401.12,402.53,404.19,394.64,407.11,386.68,408.93,378.41,412.23,370.6],
[15,428.94,240.26,19.41,0.86,407.5,305.5,418,280,455.9,289.66,437,333,4.56,25,431,298,482,274,445,276,402,248,0,0,0,0,403.36,250.72,398.21,258.69,390.22,263.75,381.05,266.17,371.55,266.11,362.06,266.26,353.98,270.79,350.26,279.46,355.16,286.72,364.25,289.43,373.73,290.13,383.25,290.38,392.76,290.49,402.18,289.3,410.33,284.55,414.82,276.77,411.81,267.78,407.62,259.23,437,333,443.41,335.7,438.63,346.01,434.58,356.73,436.24,368.55,434.95,380.37,430.48,391.43,425.27,396.72,426.25,384.87,422.11,373.78,418.83,362.5,421.93,351.04,427.95,340.77],
[16,428.85,240.27,19.31,0.86,407.5,305.5,418,280,455.9,289.66,437,333,4.56,23.79,431,298,482,274,445,276,402,248,0,0,0,0,403.36,250.72,398.22,258.69,390.25,263.77,381.1,266.19,371.61,266.08,362.12,266.22,354.01,270.69,350.2,279.3,355.17,286.49,364.27,289.13,373.75,289.81,383.25,290.11,392.76,290.31,402.18,289.22,410.35,284.52,414.82,276.74,411.81,267.76,407.61,259.23,437,333,443.41,335.7,438.67,346.01,434.57,356.71,436.19,368.52,434.74,380.32,430.07,391.28,424.52,396.95,425.75,385.11,422.04,373.89,418.96,362.55,422.03,351.08,427.97,340.78],
[17,433.32,223.81,18.55,0.88,412,291,429,262,467.22,272.4,445,319,5.53,22.4,441,281,491,255,458,260,407,234,0,0,0,0,408.87,236.38,402.3,243.86,393.69,248.78,384.05,251.21,374.11,251.3,364.16,251.61,356.72,257.66,354.46,266.95,362.58,272.2,372.23,274.61,382.15,275.61,392.1,276.11,402.06,276.19,411.86,274.53,420.49,269.69,425,261.19,421.07,252.14,415.03,244.22,445,319,449.18,323.5,442.35,335.03,443.66,348.03,444.34,361.49,439.66,374.23,432.39,385.75,423.4,395.63,426.64,382.58,430.64,369.55,431.45,356.16,432.13,342.83,437.32,330.25],
[18,437.06,207.71,17.54,0.9,416,276,435,246,482.27,246.69,450,307,5.53,20.92,464,267,495,224,465,237,408,220,0,0,0,0,410.3,222.21,405.54,231.32,396.64,236.19,386.45,237.71,376.23,236.69,366.02,236.71,357.66,242.44,356.12,251.83,365.02,256.8,375.03,259.21,385.3,260.18,395.6,260.72,405.91,260.82,416.03,259.03,425.02,254.1,430.02,245.5,425.04,236.63,417.72,229.36,450,307,455.1,306.35,447.83,317.2,447.68,329.78,451.31,342.86,445.2,355.06,436.49,365.77,426.8,375.11,433.14,362.9,439.28,350.55,441.37,337.04,439.01,323.45,438.17,309.73],
[19,439.75,192.51,16.37,0.92,417.5,264.5,438,232,489.46,225.26,457,294,4.56,19.42,476,248,497,198,475,222,409,208,0,0,0,0,411.47,210.04,407.12,219.48,398.5,225.12,388.39,227.52,378.45,224.95,368.2,223.78,359.7,229.24,360.34,238.28,369.76,242.68,379.69,245.86,389.89,248.05,400.27,248.93,410.7,248.8,420.91,246.82,429.53,241.13,433.38,231.88,427.44,223.45,419.5,216.69,457,294,462.48,293.97,457.29,305.45,456.02,317.77,462.2,329.56,462.49,342.74,457.78,355.2,449.32,365.3,448.14,354.55,450.97,341.52,450.1,328.3,445.67,315.74,447.09,302.72],
[20,441,179.86,15.1,0.93,418.5,256,444,222,494,208,465,280,5.97,18,487,236,494,177,480,208,409,198,0,0,0,0,411.98,200.04,409.27,210.84,403.48,219.93,392.87,218.16,383.55,212.19,372.59,211.3,362.69,216.2,362.24,224.71,372.35,229.36,382.8,233.21,393.51,236.24,404.52,237.83,415.63,237.54,426.37,234.7,436.27,229.69,438.44,220.23,430.3,212.7,421.16,206.34,465,280,469.82,280.63,466.75,294.34,461.25,307.03,471.45,316.58,480.24,327.51,477.86,341.39,468.67,351.82,468.66,337.79,464.84,324.26,454.27,314.64,449.98,301.18,452.88,287.32],
[21,439.47,172.46,13.82,0.94,420.5,251.5,446,216,494.49,196.28,469,274,1.67,16.61,492,227,489,165,479,199,408,194,0,0,0,0,411.23,195.87,407.7,206.83,400.2,214.92,389.73,211.61,380.8,204.55,369.47,203.44,359.07,208.12,363.54,216.66,373.42,222.59,383.58,228,394.37,232.01,405.56,234.71,417.03,235.22,427.83,231.48,436.81,224.3,440.13,214.58,431.14,207.47,421.2,201.64,469,274,474.51,269.68,472.06,282.41,465.62,294.15,472.56,304.84,485.08,309.83,492.68,319.25,486.74,329.49,482.07,317.08,469.38,312.61,457.61,305.95,451.8,294.64,459.5,283.66],
[22,437.26,167.09,12.59,0.96,419,248.5,445,210,492,185.7,470,270,1.32,15.2,494,218,481,155,480,190,407,190,0,0,0,0,410.23,191.7,406.5,202.64,397.93,208.83,388.34,202.95,378.72,196.89,367.26,196.46,357.44,201.58,364.33,210.23,373.51,217.26,383.11,223.66,393.86,227.87,405.12,230.4,416.65,230.58,427.62,227.14,436.94,220.42,439.36,209.98,430.63,202.57,420.46,197.08,470,270,476.66,269.91,472,283.86,470.19,296.97,484.3,301.86,498.81,305.67,505.14,318.19,498.31,328.51,489.97,316.34,476.7,309.41,462.9,303.54,453.46,292.53,457.93,278.93],
[23,434.63,163.06,11.51,0.97,418,246,442,204,491.58,175.47,473,263,2.74,13.8,503,208,476,147,476,184,404,187,0,0,0,0,407.23,188.45,403.29,199.26,393.69,202.34,383.66,196.78,372.75,193.67,361.35,194.98,357.52,202.52,365.91,210.41,374.73,217.82,384.78,223.38,395.71,226.99,407.03,229.06,418.51,228.93,429.02,224.44,436.85,216.15,437.08,205.16,428.19,198.01,417.75,193.15,473,263,477.71,268.65,471.33,283.66,474.22,297.71,490.42,297.71,506.68,298.65,515.2,311.03,508.55,311.35,495,305.77,478.71,304.23,463.07,299.52,453.02,287.82,460.85,273.98],
[24,431.79,160.59,10.64,0.98,418,246,440,202,487.53,168.41,473,261,2.74,12.45,507,200,469,143,473,179,401,185,0,0,0,0,404.32,186.45,401.04,197.46,391.74,200.09,381.3,195.29,370.04,193.53,358.65,194.96,357.53,202.77,365.61,210.95,374.01,218.79,383.74,224.88,394.46,228.94,405.88,230.08,417.16,228.27,426.86,222.24,434.13,213.42,434.46,202.58,425.34,195.76,414.86,191.04,473,261,478.63,267.89,474.04,284.22,479.2,297.82,495.95,295.51,512.76,293.26,526.19,300.81,511.54,304.58,494.56,304.93,477.62,304.22,461.67,298.55,452.81,285.72,459.17,270.85],
[25,428.63,160.96,10.06,0.99,416,247,435,202,483.29,166.84,473,258,2.74,11.17,509,195,463,143,469,179,396,187,0,0,0,0,399.32,188.28,396.03,198.91,387.88,205.28,377.06,203.11,366.08,202.21,355.11,204.12,354.53,211.48,362.99,218.72,372.06,225.16,382.21,229.68,393.1,231.91,404.21,231.73,414.82,228.63,423.51,221.76,429.96,212.75,429.35,202.37,420.06,196.38,409.71,192.27,473,258,479.27,267.95,475.08,284.28,483.7,296.61,500.52,295.03,517.47,294.01,526.52,298.27,510.07,302.58,493.2,304.45,476.47,301.58,460.68,295.34,452.52,281.12,457.99,265.99],
[26,425.2,162.57,9.85,0.99,415,248,433,203,478.7,163.29,474,256,2.74,10,510,189,458,144,465,178,393,189,0,0,0,0,396.4,190.19,393.3,201.04,388.49,211.1,377.78,212.31,366.94,209.26,355.8,210.31,349.23,216.93,358.3,223.58,367.98,229.39,378.28,233.94,389.32,236.02,400.45,234.38,410.76,229.94,419.17,222.48,425.92,213.45,427.43,203.24,417.67,197.73,407.05,193.92,474,256,479.76,270.26,477.19,289.33,487.88,301.96,506.33,296.83,523.64,288.39,537.77,289.55,521.82,300.29,503.61,306.23,484.44,305.26,466.88,297.68,454.61,283.07,457.56,266.03],
[27,422.4,165,9.89,1,413.5,252,430,207,474.2,164.66,474,256,1.71,8.91,509,187,452,147,462,180,387,194,0,0,0,0,390.66,195.11,390.23,206.61,388.32,217.9,379.31,223.45,368.26,220.3,356.87,219.63,347.26,225.19,355.64,232.61,365.27,238.9,375.95,243.1,387.37,243.88,398.53,241.19,408.78,236.06,416.6,227.72,422.31,217.74,422.76,207.19,412.66,201.85,401.67,198.44,474,256,480.53,270.38,483.08,289.71,495.94,302.63,513.37,294.01,530.07,283.72,537.63,286.11,524.41,300.47,506.8,308.83,487.42,308.05,469.45,300.29,456.08,286.32,458.88,268.49],
[28,422.42,165,10,1,413.5,252,430,207,474.2,164.66,474,256,1.71,7.95,509,187,452,147,462,180,387,194,0,0,0,0,390.66,195.11,390.23,206.61,388.3,217.9,379.23,223.41,368.13,220.41,356.73,220.01,347.25,225.77,355.64,233.2,365.28,239.5,375.98,243.63,387.41,244.23,398.53,241.35,408.72,236.07,416.53,227.71,422.28,217.75,422.77,207.2,412.67,201.85,401.68,198.44,474,256,480.56,270.44,483.29,289.81,495.85,303.36,513.44,295,530.22,284.71,537.91,287.04,524.64,301.45,506.96,309.8,487.53,308.88,469.74,300.6,456.44,286.41,458.77,268.45],
[29,416.14,171.39,10.18,1.01,410,259,425,213,465.1,165.63,470,260,3.95,7.26,502,181,443,152,455,182,382,201,0,0,0,0,385.66,202.02,384.93,213.61,383.83,225.16,376.78,233.13,365.3,234.53,354.08,236.76,346.03,244.69,354.03,252.26,364.27,257.6,375.81,258.08,387,255.21,396.81,249.06,405.45,241.32,413.14,232.64,419.31,222.82,418.71,212.7,408,208.32,396.84,205.14,470,260,479.83,268.1,486.04,287.43,503.36,297.16,522.68,289.86,540.67,279.46,549.53,282.12,537.31,298.74,518.59,307.42,497.99,308.78,478.07,303.17,461.94,290.25,453.63,272.23],
[30,398.49,162.75,10.44,1.01,383.5,252,358,211,413.28,191.58,450,251,3.59,7,426,220,404,162,397,201,369,177,0,0,0,0,368.18,179.55,355.64,181.34,343.51,184.81,334.34,193.26,330.44,205.24,328.26,217.71,326.04,230.19,323.77,242.65,321.35,255.08,320.46,267.44,332.11,266.23,341.4,257.85,345.83,246.07,349,233.81,353.58,222.02,360.75,211.63,360.92,203.8,364.28,191.6,450,251,463.64,250.15,473.32,267.48,487.26,281.29,506.23,279.9,521.22,267.66,515.23,286.24,503.86,302.37,485.58,303.41,466.84,296.83,449.92,286.48,434.29,274.2,431.8,258.95],
[31,390.76,163.02,10.77,1.01,383.5,252,350,208,406.63,216.44,443,251,3.59,7.94,405,253,414,183,391,213,358,176,0,0,0,0,357.4,178.4,345.44,180.61,333.92,184.32,326.41,193.42,324.72,205.43,325.12,217.57,327.91,229.38,333.12,240.35,340.06,250.3,347.75,259.64,351.6,269.99,359.78,261.45,357.25,249.81,354.59,237.96,352.99,225.91,352.89,213.76,351.78,202.05,354.45,190.2,443,251,456.78,250.6,468.69,265.45,483.54,277.3,501.5,276.18,513.15,273.07,507.18,291.11,492.57,302.3,473.68,302.28,456.44,294.35,440.51,283.89,425.2,272.55,425.24,257.93],
[32,388.87,164.02,11.8,1.01,374.5,251,319,161,299.7,132.16,438,251,3.59,10.17,311,164,291,102,300,140,373,185,0,0,0,0,368.95,183.2,356.27,170.4,340.31,162.55,322.83,157.51,316.77,172.09,321.09,190.08,330.12,206.21,335.8,223.73,341.47,241.25,350.05,257.54,356.23,262.41,362.17,244.95,364.69,226.59,365.7,208.08,358.26,192.18,344.13,180.18,334.84,168.71,352.01,175.67,438,251,452.81,250.8,468.16,262.13,485.47,270.58,503.25,268.66,506.11,278.37,497.98,295.7,480.43,301.79,462.6,294.77,446.02,284.97,429.39,275.26,413.36,264.65,418.9,253.44],
[33,382.32,163.2,13.2,1.01,367,252,316,150,284.65,113.45,438,249,2.04,12.83,240,124,296,112,286,124,360,167,0,0,0,0,356.7,165.73,342.19,155.42,326.99,146.75,314.45,154.44,314.37,172.26,317.17,189.83,327.33,204.26,334.22,220.61,343.88,235.6,353.6,250.56,360.94,260.32,360.27,242.5,360.33,224.66,359.22,206.91,349.96,191.75,339.29,177.45,329.28,162.73,340.06,159.3,438,249,453.14,249.36,469.85,260.83,489.07,267.82,506.97,259.87,508.59,272.2,497.52,288.88,477.76,289.58,458.69,282,439.99,273.55,421.47,264.7,404.03,254.01,417.51,247.8],
[34,377.49,161.82,14.79,1.01,363.5,249,313,149,293.89,103.47,434,242,2.32,15.06,243,101,304,105,292,116,356,164,0,0,0,0,352.78,162.88,338.09,153.78,324.02,144.07,312.15,151.89,309.87,169.08,312.31,186.13,321.6,200.66,330.87,215.08,338.98,230.34,348.93,244.56,361.11,255.38,361.09,238.21,360.05,220.89,356.5,203.96,347.41,189.2,336.79,175.47,326.65,161.41,336.38,157.16,434,242,448.8,236.12,464.6,245.45,481.68,252.45,499.55,252.8,511.03,253.16,505.09,270.48,489.29,278.1,471.42,273.53,453.88,267.78,436.38,261.86,418.97,255.72,415.99,246.09],
[35,374.6,157.67,16.37,1.01,363.5,245,311,145,299.26,97.35,434,236,2.32,16,251,87,310,101,297,104,351,157,0,0,0,0,348,156.1,334.27,146.47,319.06,139.45,308.36,149.79,306.03,166.7,307.75,183.54,316.41,198.22,326.59,211.94,337.08,225.41,347.82,238.69,360.07,249.8,358.41,233.29,356.79,216.33,355.86,199.47,346.36,185.31,335.66,172,325.36,158.4,331.64,151.19,434,236,447.36,229.52,463.85,238.41,481.74,244.47,500.24,244.24,511.31,246.62,502.79,263.18,485.58,261.42,467.07,258.1,448.21,257.13,429.39,255.59,411.79,249.05,415.36,239.06],
[36,373.76,150.36,17.75,1.01,365.5,240.5,311,136,303.91,88.34,436,228,2.3,15.73,258,70,315,94,300,96,350,154,0,0,0,0,347.08,152.65,333.83,142.3,321.88,131.08,308.55,138.98,303.3,155.16,303.14,172.11,310.92,187.17,321.67,200.43,332.67,213.49,343.63,226.59,355.2,239.08,357.04,226.56,354.86,209.66,352.29,193.08,343.45,178.49,333.63,164.52,324.16,150.33,331.57,145.49,436,228,442.26,221.21,451.88,223.23,459.51,229.48,464.13,238.23,461.67,246.56,451.86,247.75,441.99,246.7,432.25,244.73,422.62,242.25,413.33,238.82,416.77,233.03,426.38,230.51],
[37,374.79,140.82,18.71,1.01,366.5,234.5,313,128,312.78,79.59,438,226,1.78,15.03,267,53,321,86,307,87,351,142,0,0,0,0,348.15,140.95,333.76,131.73,320.33,121.31,306.65,131.12,301.32,147.91,302.66,165.45,312.51,180.17,323.9,193.81,335.55,207.22,347.33,220.52,359.76,233.16,363.45,221.84,359.69,204.48,356.91,187.04,347.11,172.26,336.72,157.85,326.53,143.3,331.48,134.81,438,226,438.1,226.03,438.19,226.06,438.29,226.09,438.39,226.12,438.49,226.15,438.58,226.17,438.58,226.17,438.49,226.15,438.39,226.12,438.29,226.09,438.19,226.06,438.1,226.03],
[38,375.73,132.51,19.08,1,369.5,228,313,123,315.7,69.45,441,224,2.8,14.06,278,39,325,79,310,75,352,133,0,0,0,0,349.08,132.25,335.7,124.19,322.45,114.13,309.65,125.06,301.91,140.63,300.32,157.87,308.8,172.66,322.01,184.04,335.29,195.35,347.91,207.39,360.43,219.52,365.42,213.52,360.19,196.88,355.82,180.02,346.96,165.05,336.63,150.99,326.5,136.8,332.18,127.92,441,224,441.1,224.03,441.19,224.06,441.29,224.09,441.39,224.12,441.49,224.15,441.58,224.17,441.58,224.17,441.49,224.15,441.39,224.12,441.29,224.09,441.19,224.06,441.1,224.03],
[39,376.06,128.11,19,1,371.5,225,317,116,321.78,63.93,446,204,2.8,13,286,30,329,72,315,70,350,126,0,0,0,0,347.53,125.25,336.1,114.39,321.99,106.78,311.03,119.12,301.92,133.96,297.81,150.76,302.64,166.97,317.81,175.22,333.56,182.43,346.73,193.81,358.46,206.7,367.81,209.06,363.35,192.23,363.41,174.89,354.09,160.44,343.24,146.8,332.55,133.03,330.82,120.32,446,204,446.1,204.03,446.19,204.06,446.29,204.09,446.39,204.12,446.49,204.15,446.58,204.17,446.58,204.17,446.49,204.15,446.39,204.12,446.29,204.09,446.19,204.06,446.1,204.03],
[40,376.38,125.33,18.79,1,372.5,221,318,112,325.92,60.45,446,200,2.8,12,290,21,332,69,319,66,350,124,0,0,0,0,346.16,122.56,335.72,112.2,322.52,106.17,311.76,116.81,303.97,130.5,300.85,145.92,305.81,160.43,319.51,167.85,334.5,172.6,347.56,181.4,359.31,191.95,368.98,196.49,362.55,182.12,362.15,166.54,352.47,154.25,342.77,141.79,333.47,129.04,331.33,117.18,446,200,446.1,200.03,446.19,200.06,446.29,200.09,446.39,200.12,446.49,200.15,446.58,200.17,446.58,200.17,446.49,200.15,446.39,200.12,446.29,200.09,446.19,200.06,446.1,200.03],
[41,376.41,125.36,18.49,1,372.5,221,318,112,325.92,60.45,446,200,2.8,11.06,290,21,332,69,319,66,350,124,0,0,0,0,346.16,122.56,335.7,112.16,322.44,106.18,311.69,116.92,303.96,130.69,300.98,146.18,306.1,160.7,319.81,168.21,334.81,173.07,347.88,181.96,359.63,192.56,369.05,196.84,362.61,182.43,362.27,166.81,352.52,154.49,342.83,141.97,333.52,129.16,331.29,117.18,446,200,446.1,200.03,446.19,200.06,446.29,200.09,446.39,200.12,446.49,200.15,446.58,200.17,446.58,200.17,446.49,200.15,446.39,200.12,446.29,200.09,446.19,200.06,446.1,200.03],
[42,376.84,122.41,18.12,1.01,372.5,217.5,319,108,330.68,58.07,447,201,1.78,10.08,301,17,336,67,321,64,350,122,0,0,0,0,346.28,120.32,335.77,109.96,321.95,104.61,311.56,115.83,302.31,128.74,299.02,144.26,304.65,158.57,318.75,165.77,334.03,170.26,347.58,178.63,359.71,189,370.93,194.81,364.45,180.25,363.11,164.5,353.07,152.3,343.54,139.49,334.47,126.36,331.66,113.96,447,201,455.58,198.1,464.88,210.41,478.5,205.18,492.64,198.94,508.08,197.44,522.25,203.36,518.08,209.08,502.59,207.73,487.51,211.23,472.96,216.71,457.48,216.03,442.32,212.54],
[43,379.87,111.64,17.73,1.01,374.5,209,324,98,340.39,48.69,449,197,2.8,9.07,324,-1,344,58,332,55,356,110,0,0,0,0,352.16,108.56,340,98.37,324.13,96.45,313.22,108.94,303.7,122.84,300.71,139.41,308.23,153.95,323.5,161.19,339.52,166.71,354.89,173.85,369.49,182.48,384.78,188.64,377.68,174.35,367.66,161.08,360.04,146.02,350.64,131.91,341.04,117.93,336.16,103.12,449,197,459.31,199.92,469.3,215.41,484.78,206.44,501.4,197.98,518.15,205.61,521.29,212.91,502.66,211.47,484.72,217.17,467.85,225.64,449.67,228.98,435.07,217.38,430.73,201.42],
[44,379.88,111.61,17.35,1,374.5,209,324,98,340.39,48.69,449,197,2.8,8.04,324,-1,344,58,332,55,356,110,0,0,0,0,352.16,108.56,339.96,98.33,324.02,96.48,312.97,108.95,303.41,122.85,300.72,139.53,308.63,153.95,323.93,161.24,339.97,166.89,355.35,174.16,369.94,182.89,385.25,189.05,377.81,174.72,367.94,161.27,360.27,146.17,350.82,132.03,341.16,118.02,336.12,103.16,449,197,459.28,199.86,469.11,215.41,484.58,206.79,500.99,198.07,517.74,205.52,520.69,212.44,502.11,211.53,484.33,217.5,467.54,225.98,449.43,229.03,435,217.32,430.8,201.41],
[45,381.62,105.83,17.02,1,379.5,201,325,91,339.48,36.74,450,193,2.8,7.01,327,-14,341,47,335,49,359,105,0,0,0,0,354.92,103.32,341.56,93.71,325.47,89.34,316.76,103.58,306.86,117.92,302.8,134.86,308.43,150.8,323.69,159.17,340.27,164.79,356.88,170.3,373.46,175.91,390.34,180.17,382,167.66,368.95,156.31,360.08,141.23,350.72,126.43,341.45,111.59,338.64,97,450,193,459.8,199.31,467.36,217.26,483.97,211.75,499,198.63,517.98,194.66,529.14,208.01,510.76,210.52,492.68,218.99,474.6,227.45,455.38,231.44,439.4,219.82,432.73,202.71],
[46,381.78,104.01,16.74,1,381.5,198,324.5,91.5,340.67,39.03,450,193,2.8,6,333,-12,342,49,333.5,49,359,105,0,0,0,0,354.86,103.38,341.17,94.07,325.13,90.02,315.94,103.89,306.63,118.4,303.21,135.33,309.03,151.18,323.97,159.77,340.38,165.37,357.01,170.28,373.79,174.63,390.82,177.58,381.96,166.43,368.85,155.33,359.89,140.5,350.4,125.98,341.01,111.41,338.64,97.34,450,193,459.49,201.92,469.59,217.26,485.83,212.05,500.75,201.22,518.34,197.81,516.45,207.87,499.88,215.95,483.51,224.42,466.07,230.25,448.42,227.21,434.46,215.21,433.18,200.53],
[47,381.35,103.45,16.49,1,383.5,198.5,324,92,341.86,41.31,450,193,1.78,4.97,339,-10,343,51,332,49,359,105,0,0,0,0,354.8,103.44,340.82,94.43,324.79,90.71,315.11,104.18,306.47,118.91,303.65,135.79,309.6,151.53,324.28,160.28,340.53,165.87,357.15,170.3,374.05,173.46,391.17,174.83,382.11,165.16,368.84,154.4,359.74,139.82,350.11,125.56,340.58,111.25,338.62,97.67,450,193,460.04,199.1,466.84,217.65,483.69,216.91,499.48,204.78,516.73,195.78,525.08,207.37,506.54,214.06,488.71,222.92,470.3,230.43,450.89,230.51,435.67,217.91,431.72,200.73],
[48,380.96,102.74,16.26,1,383.5,198.5,323,94,338.62,39.88,449,194,1.78,3.92,342,-6,339,49,332,51,357,105,0,0,0,0,352.92,103.68,339.24,94.49,323.32,91.85,313.3,105.3,305.26,120.18,304.13,137.16,310.71,152.63,325.17,161.54,341.29,167.21,357.92,171.12,374.9,173,391.98,172.84,381.25,166.2,367.94,155.79,358.63,141.46,349.02,127.31,339.52,113.1,336.58,98.79,449,194,458.62,198.31,463.79,216.46,479.4,221.09,495.19,210.68,509.92,198.92,516.62,209.4,501.33,220.5,484.12,228.32,465.71,232.57,447.6,228.82,433.4,216.37,431.23,200.49],
[49,380.96,102.74,16.04,1,383.5,198.5,323,94,338.62,39.88,449,194,1.78,2.86,342,-6,339,49,332,51,357,105,0,0,0,0,352.92,103.68,339.25,94.5,323.34,91.84,313.18,105.18,304.9,119.89,303.76,136.85,310.56,152.2,325.08,161,341.2,166.63,357.81,170.55,374.78,172.46,391.84,172.41,381.43,165.97,368.11,155.57,358.73,141.3,349.09,127.2,339.55,113.03,336.59,98.79,449,194,458.58,198.21,463.67,216.28,479.07,221.47,494.85,211.25,509.46,199.52,515.91,210.15,500.71,221.19,483.56,228.89,465.19,232.84,447.26,228.69,433.19,216.25,431.34,200.48],
[50,379.31,105.33,15.81,1,382,203,320,100,336,46.26,449,198,3.07,1.84,343,0,336,55,327,56,354,109,0,0,0,0,349.92,107.92,335.98,99.42,320.75,96.31,313.1,111.35,304.58,125.86,303.67,142.71,311.75,157.33,326.06,166.4,341.85,172.67,358.54,175.75,375.53,175.95,392.46,174.52,379.05,170.12,365.32,160.35,356.43,145.88,346.66,131.96,336.77,118.13,333.42,103.96,449,198,458.41,203.46,463.62,222.07,479.72,226.33,495.5,214.96,511.32,203.64,516.55,207.3,503.7,221.78,487.18,231.93,468.26,235.97,449.56,231.55,433.56,220.57,430.95,205.21],
[51,377.02,109.74,15.55,1,381,206,317,105,331.57,51.64,447,203,3.07,0.87,341,7,331,60,326,63,349,114,0,0,0,0,345.16,112.92,330.29,106.38,315.11,106.6,306.3,120.51,301.31,136.05,304.07,152.26,313.59,165.11,328.24,172.67,343.68,178.47,359.81,181.83,376.29,182.26,389.95,179.57,374.67,173.44,361.47,163.71,353.47,149.34,343.96,135.86,333.94,122.75,329.2,108.89,447,203,458.19,208.73,463.56,228.18,481.19,233.84,497.43,221.66,511.6,206.91,517.6,208.13,506,224.92,490.7,238.39,471.26,244.11,451.47,240.11,434.85,228.28,428.4,211.38],
[52,374.62,114.43,15.26,1,380,210,312,111,328.14,57.59,446,209,3.07,0,342,15,327,65,322,68,346,121,0,0,0,0,341.92,119.8,326.75,112.85,311.73,111.25,304.46,126.62,299.51,142.81,301.13,159.67,312.34,171.95,327.1,180.44,342.86,186.83,359.62,189.65,376.63,189.19,390.38,185.48,374.84,178.54,360.47,169.48,351.21,155.34,340.92,141.76,330.06,128.63,325.51,115.29,446,209,455.65,216.46,461.72,236.83,478.47,247.46,496.76,237.73,509.98,220.96,516.47,217.12,505.96,235.64,489.5,248.97,468.87,252.37,448.83,245.27,432.58,231.55,425.34,213.77],
[53,372.16,118.6,14.92,1,379,215,298,137,287.77,83.97,444,212,3.07,-0.84,278,43,291,91,286,99,338,131,0,0,0,0,333.2,131.72,317.47,128.92,301.58,128.76,301.38,145.21,302.26,162.07,308.18,177.7,321.57,187.8,337.08,194.5,353.47,198.53,370.22,197.59,385.63,190.78,388.25,185.01,371.52,185.75,357.41,176.87,345.59,164.89,331.83,155.08,317.85,145.58,316.48,134.23,444,212,454.57,217.32,459.86,238.29,476.88,251.62,495.17,245.74,508.51,228.44,515.3,227.68,505.25,247.07,489.62,261.38,468.09,259.04,447.84,250.98,431.06,237.16,423.36,218.49],
[54,369.61,122.9,14.51,1,379,218,296,150,270.47,98.3,443,214,3.07,-1.65,259,64,274,104,274,117,333,135,0,0,0,0,328.56,136.8,312.93,140.11,297.06,140.94,299.01,156.99,304.95,172.72,315.31,185.76,329.82,194.15,345.49,200.23,361.99,202.92,377.82,197.63,392.18,188.9,389,183.48,372.63,187.23,357.94,181.6,345.59,170.33,330.95,162.1,315.84,154.75,312.98,143.12,443,214,454.52,221.51,459.43,241.62,474.58,255.61,492.78,249.54,507.49,234.75,513.39,233.15,503.22,251.34,486.89,263.28,466.43,260.39,448,250.75,432.06,237.34,423.28,220.24],
[55,365.14,131.66,14.04,1,379,218,296,169,257.55,163.72,440,228,3.07,-2.34,206,147,268,166,257,174,331,144,0,0,0,0,326.8,147,312.08,152.96,297.83,157.95,298.99,174.31,306.67,189,320.31,198.52,335.52,205.47,350.96,211.89,367.28,214.84,382.68,208.84,395.39,198.02,388.06,195.47,371.8,199.19,357.53,191.17,344.47,180.83,329.14,174.23,313.31,168.93,313.19,156.72,440,228,450.57,229.43,457.47,248.96,470.86,264.98,489.41,268.03,502.68,251.88,510.23,253.97,500.04,272.18,481.98,279.66,462.7,271.64,445.54,259.74,429.98,245.74,419.28,229.73],
[56,365.11,131.69,13.45,1,379,218,296,169,257.55,163.72,440,228,3.07,-2.82,206,147,268,166,257,174,331,144,0,0,0,0,326.8,147,312.13,152.96,297.87,157.93,299.01,174.24,306.57,188.97,320.06,198.6,335.23,205.53,350.64,211.91,366.93,214.8,382.26,208.73,394.93,197.92,387.72,195.36,371.5,199.08,357.23,191.17,344.23,180.82,328.96,174.19,313.17,168.9,313.23,156.7,440,228,450.59,229.44,457.52,248.99,470.8,265.12,489.41,268.31,502.71,252.17,510.42,254,500.26,272.26,482.22,279.87,462.87,271.96,445.81,259.91,430.36,245.75,419.32,229.75],
[57,361.64,139.13,12.74,1.01,378,230,292,173,247.69,172.18,437,234,3.07,-3,200,188,257,168,254,181,327,152,0,0,0,0,322.8,154.52,308.21,157.72,294.21,160.69,293.15,176.36,297.39,191.67,307.77,203.51,322.33,209.9,337.27,215.5,352.06,221.47,367.46,225.37,382.48,220.61,377.01,213.44,363.4,205.31,351.69,194.48,339.36,184.45,324.83,177.97,309.55,173.43,309.12,162.73,437,234,449.96,235.13,456.05,253.18,467.02,268.7,483.5,276.85,500.93,269.5,504.42,272.63,490.91,285.74,472.85,284.8,456.9,274.31,440.71,264.2,425.77,252.35,418.32,237.4],
[58,361.7,139.11,11.93,1,378,230,292,173,247.69,172.18,437,234,3.07,-1.96,200,188,257,168,254,181,327,152,0,0,0,0,322.8,154.52,308.26,157.72,294.27,160.64,293.23,176.25,297.5,191.49,307.72,203.42,322.19,209.88,337.09,215.44,351.83,221.38,367.17,225.29,382.13,220.48,376.59,213.37,363.04,205.24,351.39,194.42,339.14,184.38,324.66,177.9,309.42,173.38,309.16,162.7,437,234,450,235.1,456.25,253.1,466.99,268.8,483.38,277.05,500.83,269.75,504.48,272.71,491.01,285.87,472.93,285.1,456.99,274.59,440.96,264.22,426.11,252.26,418.3,237.29],
[59,359.69,143.05,11.05,1,378,239,290,173,246.5,175.18,435,238,3.07,-0.04,197,191,256,171,251,180,326,156,0,0,0,0,321.68,158.04,306.54,159.17,293.12,163.34,292.76,178.96,297.64,194.07,308.06,205.75,322.88,211.49,337.57,217.62,351.88,224.61,367.17,228.72,383.04,228.23,372.92,218.94,362.08,207.31,350.92,195.96,338.14,186.56,323.56,180.2,308.49,175.06,307.28,164.84,435,238,448.8,236.25,457.47,251.73,467.03,266.71,480.01,278.57,497.2,279.32,502.31,282.21,487.78,290.6,470.55,286.66,455.78,276.81,442.02,265.55,428.26,254.28,417.78,241.36],
[60,357.89,146.27,10.12,1,377,241,289,176,245.31,172.99,434,241,3.07,1,194,190,255,169,251,179,326,158,0,0,0,0,321.56,160.16,307.1,162.67,292.6,164.87,291.01,179.99,294.68,195.05,303.83,207.38,318.01,213.58,332.46,219.31,346.65,225.69,361.3,230.86,376.47,232.65,367.62,220.51,358.96,207.6,348.61,196.02,335.89,187.2,321.39,181.62,306.59,176.89,307.57,166.96,434,241,447.24,238.23,456.51,252.69,466.03,267.04,478.8,278.31,495.69,280.21,500.7,286.87,485.25,290.91,469.13,284.89,454.21,276.29,439.83,266.78,426.05,256.45,417.1,243.79],
[61,355.96,149.46,9.16,1,377,244,289,177,246.26,165.99,434,243,3.07,0.93,199,186,255,162,251,174,326,160,0,0,0,0,321.56,162.04,306.76,163.78,292.5,165.99,289.46,180.67,292.94,195.68,301.89,208.05,315.83,214.51,330.28,219.99,344.45,226.17,358.97,231.44,374.17,233.7,366.7,222.5,358.28,209.55,347.88,198.17,335.11,189.56,320.83,183.67,306.3,178.45,307.51,168.49,434,243,447.34,239.73,456.45,254.35,465.99,268.73,479.02,279.91,495.5,283.85,501.18,290.51,484.92,291.83,468.69,285.95,453.66,277.43,439.05,268.19,425.37,257.65,416.89,244.5],
[62,354.17,152.2,8.19,1,376,245,287,179,246.26,166.23,433,246,3.07,0.74,199,186,255,163,251,173,325,163,0,0,0,0,320.44,164.92,306.06,166.55,292.05,168.9,288.45,183.66,290.27,199.03,297.98,212.29,311.32,219.68,326.69,221.58,341.2,227,355.47,233.09,370.51,236.59,365.06,224.38,357.24,210.99,346.9,199.51,333.82,191.25,319.38,185.6,304.73,180.54,306.14,170.94,433,246,445.78,241.5,455.72,255.36,465.5,269.43,478.59,280.45,493.52,288.87,502.38,298.41,486.36,293.55,470.82,286.27,455.33,278.91,440.6,270.12,426.81,259.91,416.25,247.38],
[63,351.39,156.27,7.12,1,375,246,286,181,246.46,165.04,433,248,3.07,0.5,199,184,256,162,249,173,324,166,0,0,0,0,319.44,167.8,304.39,168.8,290.43,170.9,287.09,185.71,287.66,201.12,292.81,215.45,305.75,223.23,321.03,225.36,336.35,227.24,351.56,229.92,366.66,233.09,365.64,223.84,357.61,210.7,346.91,199.8,333.17,192.81,318.63,187.65,304.01,182.74,305.08,173.47,433,248,445.63,241.77,455.79,255.47,465.98,269.28,478.78,280.69,493.29,289.88,501.01,299.61,484.76,294.34,469.41,286.65,454.4,278.29,439.12,270.44,424.96,260.74,415.91,248.11],
[64,350.35,157.66,5.89,1,373,246,285,183,247.07,166.66,434,249,3.07,0.26,200,185,256,164,249,173,323,168,0,0,0,0,318.44,169.8,303.41,170.5,289.09,171.68,285.47,186.48,285.45,201.9,290.17,216.44,302.33,225.21,317.69,224.82,333.1,224,348.52,224.39,363.58,227.6,366.67,224.03,356.92,212.14,346.24,201.09,332.89,193.46,318.26,188.57,303.43,184.32,304.08,175.47,434,249,445.1,243.64,455.25,257.09,466.84,269.27,482.28,276.5,496.8,285.35,499.28,299.68,483.58,294.39,469.71,284.51,455.67,275.34,439.35,270.48,424.74,261.78,417.01,249.45],
[65,350.35,157.66,4.64,1,373,246,285,183,247.07,166.66,434,249,3.07,0.07,200,185,256,164,249,173,323,168,0,0,0,0,318.44,169.8,303.38,170.49,289.05,171.71,285.46,186.55,285.44,201.99,290.11,216.58,302.19,225.52,317.56,225.12,332.99,224.13,348.44,224.32,363.58,227.32,367.06,223.79,357.22,211.94,346.53,200.88,333.1,193.34,318.42,188.52,303.55,184.31,304.06,175.48,434,249,445.16,243.72,455.31,257.25,467.23,269.18,482.8,276.3,497.19,285.47,499.46,299.85,483.8,294.18,470.05,284.02,455.93,274.91,439.42,270.45,424.66,261.89,416.94,249.51],
[66,349.7,158.46,3.5,1,372,247,284,185,246.88,166.85,434,249,3.07,0,200,186,256,164,249,173,323,168,0,0,0,0,318.32,170.04,303.71,172.6,289.7,174.02,284.85,188.54,284.44,204,289.04,218.6,300.63,228.51,315.85,228.44,330.9,224.85,346.32,223.66,361.68,225.26,367.28,222.08,357.11,210.44,345.16,200.91,330.67,195.46,315.88,190.87,301.25,185.9,304.13,176.23,434,249,439.85,242.95,447.57,248.47,451.75,257.25,456.86,265.47,463.66,270.9,454.3,273.17,444.72,271.53,435.65,267.98,427.11,263.29,419.35,257.41,414.74,249.74,424.25,248.7],
[70,384,76,0.1,1,404.6,166.8,321,104,272,86,471,164,-0.54,0,235,94,287.64,82.62,283,92,357,88,334,174,547,166],
[71,384,75.96,0.1,1,404.6,166.79,321.05,104,272.35,85.74,470.9,164,-0.54,0,235.03,93.2,288.04,82.6,283.26,91.79,357,88.07,334.67,174.15,547,167.1],
[72,384,75.85,0.09,1,404.61,166.73,321.19,104,273.25,85.05,470.65,164,-0.52,0,235.12,91.12,289.05,82.53,283.95,91.24,357,88.26,336.33,174.52,547,170.07],
[73,384,75.69,0.09,1,404.62,166.62,321.38,104,274.48,84.08,470.35,164,-0.51,0,235.27,88.27,290.39,82.38,284.92,90.46,357,88.5,338.5,175,547,174.39],
[74,384,75.48,0.08,1,404.64,166.47,321.6,104,275.83,82.98,470.1,164,-0.48,0,235.47,85.13,291.81,82.13,286.02,89.58,357,88.74,340.67,175.48,547,179.54],
[75,384,75.25,0.08,1,404.66,166.27,321.82,104,277.07,81.9,470,164,-0.46,0,235.71,82.21,293.07,81.79,287.1,88.72,357,88.93,342.33,175.85,547,185],
[76,384,75,0.07,1,404.69,166.05,322,104,278,81,470,164,-0.42,0,236,80,294,81.38,288,88,357,89,343,176,546.81,191.65],
[77,384,74.71,0.07,1,404.71,165.8,322.15,104.08,278.64,80.21,470,164,-0.39,0,236.35,78.45,294.62,80.88,288.78,87.37,357.11,88.96,343,175.83,546.25,199.79],
[78,384,74.37,0.06,1,404.74,165.53,322.29,104.3,279.18,79.41,470,164,-0.35,0,236.75,77.16,295.15,80.26,289.56,86.74,357.4,88.86,343,175.33,545.31,208.04],
[79,384,73.98,0.06,1,404.77,165.25,322.43,104.62,279.63,78.62,470,164,-0.31,0,237.2,76.04,295.6,79.59,290.33,86.11,357.79,88.72,343,174.54,544,215],
[80,384,73.58,0.05,1,404.8,164.96,322.57,104.99,280.03,77.85,470,163.74,-0.27,0,237.67,75.04,295.99,78.92,291.07,85.5,358.21,88.54,343,173.49,541.23,220.46],
[81,384,73.19,0.05,1,404.83,164.67,322.71,105.37,280.37,77.15,470,163.26,-0.23,0,238.14,74.07,296.33,78.31,291.77,84.93,358.6,88.36,343,172.19,537.72,224.45],
[82,384,72.82,0.04,1,404.86,164.39,322.85,105.72,280.69,76.52,470,163,-0.19,0,238.59,73.08,296.64,77.82,292.42,84.43,358.89,88.17,343,170.69,536,226],
[83,384,72.49,0.04,1,404.89,164.11,323,106,281,76,470,163,-0.15,0,239,72,296.93,77.52,293,84,359,88,343,169,536,224.81],
[84,384,72.23,0.03,1,404.91,163.85,323.16,106.23,281.26,75.69,470,163,-0.12,0,239.36,70.75,297.15,77.57,293.5,83.71,359,87.82,343.52,166.59,536,222.3],
[85,384,72.06,0.02,1,404.94,163.62,323.34,106.46,281.45,75.44,470,163,-0.08,0,239.69,69.38,297.28,77.74,293.91,83.5,359,87.6,344.81,163.28,536,220],
[86,384,72,0.02,1,404.96,163.41,323.52,106.67,281.59,75.25,470,163,-0.06,0,240.01,68.01,297.35,77.99,294.26,83.34,359,87.38,346.5,159.67,536,218.56],
[87,384,72,0.01,1,404.98,163.24,323.7,106.84,281.71,75.11,470,163,-0.03,0,240.32,66.75,297.39,78.28,294.55,83.22,359,87.19,348.19,156.36,536,217.33],
[88,384,72,0.01,1,404.99,163.11,323.86,106.96,281.84,75.03,470,163,-0.02,0,240.64,65.71,297.44,78.56,294.8,83.11,359,87.05,349.48,153.94,536,216],
[89,384,72,0,1,405,163.03,324,107,282,75,470,163,0,0,241,65,297.54,78.79,295,83,359,87,350,153,536,214],
[90,384,72,0,1,405,163,324,107,282,75,470,163,0,0,241,65,297.54,78.79,295,83,359,87,350,153,536,214],
[180,384,72,0,1,405,163,324,107,282,75,470,163,0,0,241,65,297.54,78.79,295,83,359,87,350,153,536,214],
[181,384,71.94,0.06,1,405.03,162.97,324.13,107,282.19,75,470,163,0,0.02,241.39,64.81,297.71,78.88,295.17,82.89,358.94,87,349.97,153.2,540,204],
[182,384,71.8,0.21,1,405.1,162.9,324.26,107,282.39,75,470,163,0,0.09,241.8,64.64,297.89,78.96,295.3,82.8,358.79,87,349.9,153.73,540,204],
[183,384,71.61,0.41,1,405.2,162.8,324.4,107,282.59,75,470,163,0,0.18,242.22,64.49,298.07,79.03,295.41,82.72,358.57,87,349.78,154.51,542,186],
[184,384,71.39,0.63,1,405.3,162.66,324.53,107,282.79,75,470,163,0,0.27,242.65,64.36,298.26,79.1,295.5,82.65,358.3,87,349.65,155.46,542.75,179.25],
[185,384,71.2,0.84,1,405.4,162.51,324.66,107,283,75,470,163,0,0.36,243.08,64.25,298.45,79.16,295.58,82.58,358,87,349.5,156.5,543,173],
[186,384,71.06,0.99,1,405.47,162.35,324.77,107,283.21,75,469,163,0,0.43,243.5,64.16,298.64,79.21,295.65,82.5,357.7,87,349.35,157.54,543,158],
[187,384,71,1.06,1,405.5,162.18,324.86,107,283.41,75,469.1,163,0,0.45,243.91,64.09,298.83,79.26,295.72,82.41,357.43,87,349.22,158.49,543.1,158.15],
[188,384,72.56,1.06,1,405.5,163.23,324.94,108,283.61,76,469.35,164,0.19,0.45,244.3,65.04,299.02,80.3,295.8,83.3,357.21,88,349.1,160.27,543.35,158.58],
[189,384,76.11,1.06,1,405.5,166.2,324.98,111,283.81,79,469.65,167,0.59,0.45,244.67,68.01,299.21,83.33,295.89,86.17,357.06,91,349.03,163.8,543.65,159.22],
[190,384,80,1.05,1,405.5,170.36,325,115,284,83,469.9,172,1,0.45,245,72,299.4,87.34,296,90,357,95,349,168,543.9,160.05],
[191,384.13,84.04,0.76,1,405.56,175.42,324,120,282.01,89.31,470,176,1.33,0.33,242.65,78.56,297.44,93.53,293.25,96.96,362,99,341,172,547,182],
[192,384.47,88.42,0.23,1,405.72,180.4,326,123,287.17,82.34,471,180,1.67,0.12,256.03,60.07,300.18,91.65,300.29,94.21,361,103,340,175,547,182],
[193,385,92,-0.08,1,406,183.46,325,124,303.29,70.25,471,182,2,0,281.03,36.71,312.13,83.58,308.96,83.65,361,105,336,176,548,181],
[194,385.65,93.5,-0.13,1,406.37,184.85,325,126,317.94,68.46,471,184,2.23,0,305.13,30.3,323.03,83.62,319.95,82.88,361,107,336,178,548,181],
[195,387,94,-0.16,1,406.79,185.95,328,119,332,62,472.15,182.24,2.39,0,328,22,333.59,77.92,329,77,361,105,332,173,549.86,179.44],
[196,389.92,93.96,0.02,1,407.27,186.69,330,115,354,56,474,180,2.66,0.09,367,17,348.94,71.18,346,71,364,104,331,165,552,177],
[197,393.57,93.84,0.49,1,407.87,187.29,341,106,375,58,475.44,177.59,3.21,0.32,402,25,364.87,70.38,364,69,370,102,332,157,553.81,173.45],
[198,397.17,93.64,1.11,1,408.63,187.84,356,89,401,59,478,173,4,0.64,434,29,389.16,69.76,388,63,374,100,343,147,557,166],
[199,399.91,93.36,1.79,1,409.43,188.02,362,84,416,61,479.03,171.25,4.9,1,450,35,403.29,70.72,401,65,379,101,352,138,558.35,162.99],
[200,401,93,2.46,1,410.34,187.82,374,79,428,64,480.72,168.46,5.93,1.35,465,43,414.09,71.9,415,66,383,100,355,136,560.62,157.87],
[201,400.75,91.73,3.22,1,411.04,187.2,362,82,411,49,481,168,6.8,1.71,446,24,397.98,58.3,399,54,378,99,349,134,561,157],
[202,400,90,4.47,1,411.7,186.78,347,77,362,27,474,188,7.77,2.25,377,-3,354.84,41.31,352,39,380,97,332,135,558,183],
[203,397.38,88.23,6.88,1,411.56,187.1,338,79,336,28,474,188,7.06,3.27,331,-10,338.09,43.86,334,43,375,97,331,136,558,183],
[204,395,87,8.79,1,410.41,186.03,327,85,292,45,464,202,5.32,4.05,261,20,304.45,55.04,299,58,366,94,320,135,550,201],
[205,394.07,86.77,9.05,1,408.51,184.72,326,88,282,53,461,204,2.2,4.1,243,37,296.8,59.07,294,64,365,94,321,137,548,204],
[206,393.26,86.56,9.21,1,407.35,184.64,326.07,88.29,282.22,53,460.9,204,1.36,4.15,242.39,37,297.07,58.96,294.15,64,364.55,94.07,320.93,137.31,547.91,204.27],
[207,392.56,86.39,9.3,1,406.67,184.88,326.26,88.5,282.78,53,460.81,204,1.18,4.19,241.89,37,297.68,58.83,294.52,64,364.1,94.26,320.74,137.56,547.82,204.52],
[208,391.95,86.25,9.39,1,406.48,185.42,326.5,88.65,283.5,53,460.72,204,1.11,4.22,241.5,37,298.45,58.7,295,64,363.68,94.5,320.5,137.75,547.75,204.74],
[209,391.41,86.14,9.48,1,406.36,186.13,326.74,88.77,284.22,53,460.64,204,1.08,4.24,241.22,37,299.22,58.58,295.48,64,363.33,94.74,320.26,137.89,547.68,204.94],
[210,390.91,86.06,9.55,1,406.31,186.87,326.93,88.88,284.78,53,460.56,204,1.1,4.26,241.06,37,299.8,58.5,295.85,64,363.09,94.93,320.07,137.97,547.63,205.12],
[211,390.45,86.02,9.6,1,406.33,187.5,327,89,285,53,460.49,204,1.16,4.27,241,37,300.04,58.47,296,64,363,95,320,138,547.57,205.28],
[212,390,86,9.64,1,406.4,188,327,89.13,285,53,460.42,204,1.28,4.28,241,37,300.04,58.47,296,64,363,95,320,138,547.53,205.42],
[213,389.54,86.03,9.65,1,406.44,188.39,327,89.24,285,53,460.36,204,1.39,4.27,241,37,300.04,58.47,296,64,363,95,320,138,547.49,205.56],
[214,389.08,86.11,9.65,1,406.41,188.66,327,89.35,285,53,460.3,204,1.43,4.27,241,37,300.04,58.47,296,64,363,95,320,138,547.45,205.68],
[215,388.62,86.23,9.62,1,406.32,188.81,327,89.46,285,53,460.25,204,1.39,4.25,241,37,300.04,58.47,296,64,363,95,320,138,547.42,205.8],
[216,388.16,86.39,9.59,1,406.17,188.87,327,89.56,285,53,460.2,204,1.26,4.24,241,37,300.04,58.47,296,64,363,95,320,138,547.38,205.91],
[217,387.73,86.57,9.54,1,405.96,188.83,327,89.66,285,53,460.16,204,1.04,4.22,241,37,300.04,58.47,296,64,363,95,320,138,547.35,206.01],
[218,387.33,86.78,9.5,1,405.69,188.72,327,89.77,285,53,460.12,204,0.72,4.21,241,37,300.04,58.47,296,64,363,95,320,138,547.32,206.12],
[219,386.96,86.99,9.45,1,405.38,188.57,327,89.88,285,53,460.09,204,0.34,4.19,241,37,300.04,58.47,296,64,363,95,320,138,547.29,206.22],
[220,386.64,87.21,9.41,1,405.08,188.42,327,90,285,53,460.06,204,-0.05,4.18,241,37,300.04,58.47,296,64,363,95,320,138,547.25,206.33],
[221,386.37,87.43,9.37,1,404.81,188.26,327,90.12,284.94,53,460.04,204,-0.39,4.16,241,37.11,299.99,58.44,295.94,64,363,95,320,138.05,547.21,206.44],
[222,386.17,87.64,9.33,1,404.59,188.12,327,90.24,284.8,53,460.02,204,-0.66,4.15,241,37.4,299.87,58.37,295.8,64,363,95,320,138.19,547.17,206.57],
[223,386.04,87.83,9.31,1,404.44,188.01,327,90.36,284.61,53,460.01,204,-0.81,4.14,241,37.79,299.71,58.27,295.61,64,363,95,320,138.42,547.12,206.7],
[224,386,88,9.29,1,404.4,187.84,327,90.63,284.2,53,460,204,-0.81,4.14,241,38.6,299.38,58.06,295.2,64,363,95,320,139.09,547,207],
[225,386.08,88.16,9.3,1,404.4,187.54,327,90.8,284.06,53,460.01,203.99,-0.74,4.15,241,38.89,299.26,57.98,295.06,64,363,95,320,139.52,546.92,207.19],
[226,386.3,88.33,9.33,1,404.44,187.14,327,91,284,53,460.04,203.96,-0.61,4.16,241,39,299.21,57.95,295,64,363,95,320,140,546.81,207.42],
[227,386.64,88.49,9.38,1,404.52,186.7,327,91.2,284.1,52.94,460.09,203.91,-0.37,4.18,241.19,38.72,299.29,57.98,295.06,64,363,95.04,320.12,140.55,546.69,207.68],
[228,387.06,88.65,9.43,1,404.63,186.29,327,91.58,284.81,52.61,460.25,203.75,-0.03,4.21,242.52,37.03,299.83,58.14,295.47,64,363,95.29,320.94,141.88,546.42,208.21],
[229,387.54,88.79,9.48,1,404.77,185.94,327,91.81,285.33,52.39,460.36,203.64,0.37,4.23,243.52,35.97,300.22,58.24,295.79,64,363,95.47,321.59,142.63,546.29,208.46],
[230,388.04,88.9,9.52,1,404.93,185.69,327,92.11,285.9,52.2,460.49,203.51,0.78,4.25,244.64,34.99,300.66,58.36,296.17,64,363,95.66,322.33,143.41,546.17,208.67],
[231,388.54,88.97,9.55,1,405.08,185.56,327,93,287,52,460.81,203.19,1.16,4.27,247,34,301.59,58.57,297,64,363,96,324,145,546.02,208.96],
[232,389,89,9.55,1,405.21,185.6,327,94.6,288.11,52.45,461.24,202.7,1.45,4.28,250.15,34,302.51,59.44,298.07,64.61,363,96.28,326.02,146.58,546.05,208.87],
[233,389.51,89,9.53,1,405.34,185.81,327,95.59,288.73,52.95,461.53,202.32,1.63,4.27,252.06,34,302.94,60.3,298.71,65.29,363,96.42,327.2,147.4,546.18,208.51],
[234,390.12,89,9.49,1,405.45,186.12,327,97.78,289.94,54.34,462.23,201.43,1.66,4.26,255.48,34,303.72,62.48,299.99,67.07,363,96.7,329.66,149.11,546.62,207.27],
[235,390.78,89,9.44,1,405.54,186.47,327,98.9,290.5,55.16,462.6,200.94,1.62,4.24,256.59,34,304.08,63.63,300.55,68.04,363,96.85,330.87,150.03,546.9,206.47],
[236,391.44,89,9.38,1,405.63,186.82,327,101.13,291.47,56.93,463.35,199.93,1.58,4.22,257,34.29,304.84,65.72,301.31,69.99,363,97.16,333.08,152.07,547.49,204.71],
[237,392.04,89,9.29,1,405.7,187.12,327,103.56,292.35,59.2,464,199,1.55,4.19,257,36.25,305.77,67.91,301.75,72.25,363,97.49,335.18,154.5,548,203],
[238,392.54,89,9.2,1,405.76,187.34,327,105.94,292.92,61.73,464.45,198.2,1.53,4.15,257,39.32,306.49,70.2,301.97,74.74,363,97.83,337.13,156.93,548.4,201.15],
[239,392.88,89,9.09,1,405.79,187.43,327,107,293,63,464.63,197.82,1.49,4.1,257,41,306.65,71.34,302,76,363,98,338,158,548.59,200.1],
[240,393,89,8.97,1,405.79,187.37,327,108.83,293,65.65,465,197,1.45,4.05,257,45.01,306.88,73.61,302,78.7,363,98.41,339.56,159.7,549,198],
[241,392.89,88.67,8.8,1,405.77,187.1,327,110.44,293,68.41,465.61,196.03,1.4,3.97,257,49.68,307.19,75.8,302,81.5,363,98.81,340.89,161.17,549.61,195.81],
[242,392.56,87.67,8.49,1,405.67,184.57,327,111,293,70,466,193,1.23,3.84,257,53,307.47,76.83,302,83,363,98,342,162,550,194],
[243,392,86,7.97,1,405.48,179.21,327,109.9,291.27,71.12,466,187.75,0.91,3.6,254.63,57.06,306.21,76.85,300.81,83.17,363,95,342.75,162.55,550,193.25],
[244,389.53,82.58,6.06,1,405.28,173.23,327,107,289.64,70.12,466,181,0.55,2.74,252.47,58.31,304.89,74.96,299.65,81.29,363,91,343,161,550,193],
[245,387,79,3.98,1,405.13,168.87,324.77,116,288.06,78.53,469,177,0.26,1.8,250.26,62.27,302.76,84.85,299.34,87.69,357.7,96,349.35,166.54,543,158],
[246,385.78,76.59,2.61,1,405.04,166.86,324.66,112,286.26,76.15,470,171,0.07,1.18,247.55,61.63,301.24,81.78,298.05,84.9,358,92,349.5,161.5,543,173],
[247,384.83,74.33,1.32,1,405,165.26,324.53,109,283.94,75.56,470,166,0,0.6,244.19,63.53,299.25,80.2,296.37,83.65,358.3,89,349.65,157.46,542.75,179.25],
[248,384.22,72.66,0.37,1,405,164.1,324.4,107,282.87,74.64,470,164,0,0.17,242.59,63.77,298.32,78.8,295.63,82.47,358.57,87,349.78,154.51,542,186],
[249,384,72,0,1,405,163.37,324.26,107,282.39,75,470,163,0,0,241.8,64.64,297.89,78.96,295.3,82.8,358.79,87,349.9,153.73,540,204],
[250,384,72,0,1,405,163.05,324.13,107,282.19,75,470,163,0,0,241.39,64.81,297.71,78.88,295.17,82.89,358.94,87,349.97,153.2,540,204],
[251,384,72,0,1,405,163,324,107,282,75,470,163,0,0,241,65,297.54,78.79,295,83,359,87,350,153,536,214],
[252,384,72,0,1,405,163,324,107,282,75,470,163,0,0,241,65,297.54,78.79,295,83,359,87,350,153,536,214],
[253,384,72,0,1,405.01,162.97,324,107,282,75,470,163,0.02,0,241,65,297.54,78.79,295,83,359,87,350,153,536,214],
[254,384,72,0,1,405.04,162.88,324.13,107,282.19,75,470,163,0.07,0,241.39,64.81,297.71,78.88,295.17,82.89,358.94,87,349.97,153.2,540,204],
[255,384,72,0,1,405.08,162.74,324.13,107,282.19,75,470,163,0.16,0,241.39,64.81,297.71,78.88,295.17,82.89,358.94,87,349.97,153.2,540,204],
[256,384,72,0.01,1,405.13,162.57,324.26,107,282.39,75,470,163,0.26,0,241.8,64.64,297.89,78.96,295.3,82.8,358.79,87,349.9,153.73,540,204],
[257,384,72,0.01,1,405.19,162.38,324.4,107,282.59,75,470,163,0.38,0,242.22,64.49,298.07,79.03,295.41,82.72,358.57,87,349.78,154.51,542,186],
[258,384,72,0.01,1,405.26,162.16,324.66,107,283,75,470,163,0.51,0,243.08,64.25,298.45,79.16,295.58,82.58,358,87,349.5,156.5,543,173],
[259,384,72,0.01,1,405.32,161.94,324.77,107,283.21,75,469,163,0.64,0,243.5,64.16,298.64,79.21,295.65,82.5,357.7,87,349.35,157.54,543,158],
[260,384,72,0.02,1,405.39,161.73,324.94,107,283.61,75,469.35,163,0.77,0,244.3,64.04,299.02,79.3,295.8,82.3,357.21,87,349.1,159.27,543.35,158.58],
[261,384,72,0.02,1,405.45,161.53,325,107,284,75,469.9,163,0.89,0,245,64,299.4,79.34,296,82,357,87,349,160,543.9,160.05],
[262,384,72,0.03,1,405.5,161.36,325,106.64,284.3,74.89,470,163.15,1,0,245.41,64.26,299.73,79.11,296.28,81.47,357.2,86.8,350.04,159.15,544,162.27],
[263,384,72,0.03,1,405.55,161.19,325,105.84,284.57,74.56,470,164.04,1.1,0,245.63,64.74,300.08,78.47,296.61,80.75,357.61,86.39,351.96,157.42,544,165.55],
[264,384,72,0.03,1,405.61,161.01,325,105,285,74,470,165,1.21,0,246,65,300.59,77.6,297,80,358,86,353,156,544,168],
[265,384.06,71.9,0.07,1,405.67,160.81,325.63,104.08,286.06,72.18,470.37,166.07,1.33,0.01,246.99,64.05,301.73,75.44,297.7,79.16,358.41,85.66,351.96,155.16,544.63,169.11],
[266,384.22,71.63,0.17,1,405.73,160.61,326.37,103.44,286.88,70.66,470.89,166.76,1.45,0.06,247.76,62.63,302.56,73.87,298.21,78.58,358.66,85.46,350.64,154.82,545.47,169.6],
[267,384.47,71.22,0.31,1,405.79,160.42,327,102,288,68,471.76,167.71,1.57,0.12,249,60,303.67,71.22,299,77,359,85,349,154,546.72,169.98],
[268,384.78,70.7,0.51,1,405.84,160.23,327,100.56,288.56,65.97,472.22,168.27,1.69,0.21,249.82,58.12,304.24,69.14,299.51,75.16,359.19,84.53,348.49,153.05,547.2,169.86],
[269,385.13,70.12,0.73,1,405.89,160.07,327,97.97,289.26,62.57,472.91,169.03,1.79,0.31,251.06,55.02,304.95,65.68,300.25,71.74,359.44,83.68,348.03,151.36,547.54,168.33],
[270,385.5,69.5,0.98,1,405.94,159.93,327,95.29,289.99,59.12,473.58,169.66,1.87,0.42,252.4,51.62,305.68,62.25,301.05,68.12,359.69,82.8,347.64,149.59,547.77,166.5],
[271,385.87,68.88,1.25,1,405.97,159.82,327,93,291,56,474.21,170.15,1.94,0.54,254,48,306.64,59.38,302,65,360,82,347,148,548.15,166.07],
[272,386.22,68.3,1.53,1,405.99,159.75,327.8,91.72,292.83,53.7,474.93,170.54,1.98,0.66,256.33,43.73,308.27,57.92,303.29,63.11,360.45,81.46,345.76,146.65,548.58,166.9],
[273,386.53,67.78,1.8,1,406,159.72,329,91,295,52,475.58,170.84,2,0.79,259,39,310.05,57.43,305,62,361,81,344,146,549.07,168.1],
[274,386.78,67.37,2.07,1,405.99,159.76,329.55,90.45,296.39,50.9,475.89,170.96,1.94,0.91,261,35.07,310.99,57.44,306.87,61.39,361.48,80.52,342.13,146,549.49,168.74],
[275,386.94,67.1,2.32,1,405.96,159.88,330,90,298,50,475.98,170.97,1.77,1.02,263,31,312.06,57.63,309,61,362,80,340,146,550.32,168.96],
[276,387,67,2.55,1,405.91,160.06,330,90.3,298.51,50.39,475.76,170.52,1.51,1.13,263,31.09,312.57,58.03,308.91,61.36,362,80.09,340.5,146.23,551.54,168.4],
[277,387,67.03,2.74,1,405.84,160.31,330,91.16,298.84,51.35,475.39,169.78,1.18,1.21,263,31.36,312.81,59.15,308.64,62.29,362,80.36,341.62,146.84,552.88,167.34],
[278,387,67.11,2.91,1,405.74,160.62,330,91.99,298.96,52.16,475.12,169.25,0.8,1.28,263,31.64,312.86,60.1,308.36,63.11,362,80.64,342.4,147.38,553.68,166.47],
[279,387,67.23,3.07,1,405.63,160.97,329.98,93.64,298.93,53.39,474.74,168.46,0.4,1.35,262.95,32.4,312.75,61.45,307.63,64.43,362,81.27,343.23,148.37,554.49,164.84],
[280,387,67.39,3.24,1,405.5,161.36,329.84,95.33,298.4,54.07,474.46,167.84,0,1.43,262.56,33.19,312.22,62.12,306.81,65.2,362,82.01,343.7,149.32,554.82,163.38],
[281,387,67.57,3.45,1,405.19,162.03,329.5,98.32,296.73,55.11,474,167,-0.51,1.53,261.25,34.61,310.58,63.12,305.34,66.43,362,83.34,344.34,150.98,555,161],
[282,387,67.78,3.71,1,404.68,162.97,329.26,100.15,295.13,56.03,473.6,166.54,-1.2,1.65,259.89,35.92,309.02,63.96,304.13,67.52,362,84.16,344.68,151.99,555,159.76],
[283,387,68,4.06,1,404,163.82,329.07,101.48,291.24,58.94,473.19,166.16,-2,1.8,255.33,40.93,305.54,66.12,301.26,70.21,362,84.77,344.91,152.72,555,158.44],
[284,388.75,68.36,4.9,1,402.89,164.46,329.02,101.86,286.39,63.63,473.05,166.04,-3.15,2.18,249.03,49.37,301.34,69.34,297.7,74,362,84.94,344.98,152.93,555,157.42],
[285,392,69,6.05,1,401.61,165,329,102,280.09,71.99,473,166,-4.41,2.7,241.06,64.05,295.77,75.18,293.16,80.54,362,85,345,153,555,156],
[286,395.93,70.01,7.26,1,401,165.46,333,102,286.67,85.29,475,170,-5,3.25,243.98,91.14,302.52,83.12,298.07,89.17,368,83,345,150,556,144],
[287,400.07,71.15,8.48,1,401.15,165.73,333.58,102,286.25,87.94,475,170,-4.89,3.8,244.34,95.69,301.98,85.03,297.81,91.25,369.25,83.33,346.5,151.08,556,144],
[288,402,72,9.03,1,401.52,165.83,334,102,286,90,473.78,169.04,-4.56,4.05,245,99,301.63,86.57,298,93,370,84,348,153,555.78,143.48],
[289,401.56,72.39,8.97,1,402,165.98,335,103,287,83,471.22,166.96,-4,4.02,246,87,302.92,81.45,300,88,371,85,348,155,555.11,142.52],
[290,400.5,72.63,8.78,1,402.61,166.36,335,111,295.26,74.57,469,165,-2.85,3.94,254.71,72.5,311.24,75.39,306.41,83.28,373,86,352,158,554,142],
[291,399.19,72.8,8.46,1,403.34,166.85,335,111,301.45,68.8,467.85,163.52,-1.36,3.8,261.79,58.41,316.93,72.86,311.1,79.15,373,86,352,158,552.19,142.26],
[292,398,73,8.02,1,404,167.2,335,111,304.76,67.47,467.04,162.15,0,3.6,267.01,52.8,319.67,73.26,314.56,78.64,373,86,352,159,549.93,142.74],
[293,396.93,73.3,7.02,1,404.53,167.47,336,114,313.84,69.44,466,161,1.11,3.16,281.1,45.66,326.78,78.84,319.66,81.06,373,87,359,166,548,143],
[294,395.81,73.63,5.65,1,405,167.76,336,114,318.62,67.36,464.48,160.22,2.14,2.56,288.54,40.3,330.51,78.07,323.2,79.53,373,87,359,166,546.85,142.89],
[295,394.79,73.89,4.43,1,405.47,167.91,337,116,322,68,462.74,159.67,3.11,2.03,298,38,332,80.49,326,81,372,87,362,169,546.04,142.56],
[296,394,74,3.9,1,406,167.74,339,122,328,70,461,159,4,1.8,308,39,336.67,83.44,329,83,372,87,367,170,545,142],
[297,393.56,73.66,3.87,1,406.77,167.16,339,122,334,68,458.96,157.85,4.9,1.8,320,36,340.41,82.66,333,84,372,87,367,170,543.11,140.93],
[298,393.25,72.75,3.86,1,407.61,166.33,339,124,341,71,456.93,156.59,5.67,1.8,332,37,345.09,86.47,336,85,372,87,368,171,541,139.63],
[299,393.06,71.47,3.9,1,408,165.46,341,127,339.68,73.42,456,156,6,1.8,331.45,38.31,343.32,88.99,333.88,86.62,372,88,367,173,540,139],
[300,393,70,3.98,1,408,164.12,326,106,315.62,55.43,466,162,6,1.8,302.47,20.62,321.28,70.4,316.61,72.87,369,82,353,155,550,152],
[301,395.1,67.58,7.25,1,407,160.53,326,84,290.2,47.96,474,172,5.91,3.22,261.15,13.99,300.6,60.12,298.51,59.4,366,75,342,138,558,171],
[302,399,65,12.22,1,404.86,156.64,326,83,281.51,61.53,477.11,172.49,6.23,5.4,253.25,41.38,294.54,70.82,292.19,67.45,366,75,342,138,560.52,171],
[303,403.47,63.16,16.01,1,403,153.6,334.44,75.69,291.93,49.43,479.22,172.76,7.45,7.05,256.17,55.11,307.73,46.91,302.19,57.1,377.92,68.04,341.79,128,561.98,171],
[304,408.21,61.64,19.5,1,402.17,152.95,334.44,75.69,290.2,52.46,480,173,9.32,8.59,254.92,60.62,305.78,48.85,300.97,59.39,377.92,68.04,341.79,128,563,171],
[305,411,61,21.46,1,401.67,152.1,334.44,75.69,288.68,55.6,480,173.26,11.08,9.45,254.06,66.21,303.98,50.91,299.91,61.77,377.92,68.04,341.79,128,563.88,170.28],
[306,411.38,61.02,21.66,1,401.5,151.36,334.44,75.69,288.68,55.6,480,173.5,12.49,9.54,254.06,66.21,303.98,50.91,299.91,61.77,377.92,68.04,341.79,128,564.5,168.5],
[307,411.72,61.06,21.85,1,401.53,151.24,334.44,75.69,288.68,55.6,480,173.74,13.09,9.61,254.06,66.21,303.98,50.91,299.91,61.77,377.92,68.04,341.79,128,564.88,166.22],
[308,412.02,61.14,22.04,1,401.6,151.58,334.44,75.69,288.68,55.6,480,174,12.84,9.68,254.06,66.21,303.98,50.91,299.91,61.77,377.92,68.04,341.79,128,565,164],
[309,412.28,61.23,22.21,1,401.69,152.06,334.44,75.69,288.68,55.6,479.8,174.32,12.65,9.74,254.06,66.21,303.98,50.91,299.91,61.77,377.92,68.04,341.79,128,565,161.3],
[310,412.5,61.34,22.37,1,401.8,152.6,335,76,289,56,479.39,174.68,12.51,9.79,255,66,304.35,51.49,300,62,378,68,342,128,565,158.37],
[311,412.68,61.47,22.51,1,401.91,153.12,335.36,76,289,56.26,479,175,12.43,9.83,255,66.19,304.36,51.78,300,62.21,378,68,342,128,565,157],
[312,412.82,61.6,22.63,1,402,153.57,335.64,76,289,56.47,478.73,175.27,12.4,9.86,255,66.7,304.32,51.86,300,62.43,378,68,342,128,565,157],
[313,412.92,61.74,22.71,1,402.07,153.94,335.84,76,289,56.65,478.48,175.52,12.43,9.88,255,67.42,304.25,51.82,300,62.65,378,68,342,128,565,157],
[314,412.98,61.87,22.77,1,402.12,154.29,335.96,76,289,56.82,478.24,175.76,12.5,9.9,255,68.22,304.17,51.73,300,62.84,378,68,342,128,565,157],
[315,413,62,22.79,1,402.17,154.63,336,76,289,57,478,176,12.62,9.9,255,69,304.09,51.67,300,63,378,68,342,128,565,157],
[316,413,62.13,22.75,1,402.22,154.97,336,76.01,288.93,57.18,477.77,176.23,12.78,9.89,254.85,69.79,303.93,51.63,299.98,63.12,378,68,342,128,564.91,157.52],
[317,413,62.27,22.65,1,402.29,155.31,336,76.04,288.72,57.34,477.56,176.44,12.97,9.85,254.44,70.68,303.63,51.53,299.93,63.21,378,68,342,128,564.69,158.88],
[318,413,62.43,22.48,1,402.38,155.66,336,76.09,288.42,57.47,477.32,176.68,13.18,9.79,253.83,71.62,303.23,51.42,299.85,63.29,378,68,342,128,564.37,160.8],
[319,413,62.6,22.26,1,402.5,156.03,336,76.16,288.05,57.61,477,177,13.4,9.7,253.08,72.59,302.76,51.31,299.75,63.35,378,68,342,128,564,163],
[320,413,62.79,21.98,1,402.68,156.41,336,76.25,287.64,57.75,476.48,177.52,13.67,9.59,252.25,73.55,302.25,51.23,299.64,63.42,378,68,342,128,563.6,165.67],
[321,413,63,21.66,1,402.91,156.79,336,76.36,287.21,57.91,475.81,178.19,13.99,9.45,251.4,74.47,301.74,51.2,299.51,63.49,378,68,342,128,563.15,168.88],
[322,412.44,63.21,21.12,1,403.18,157.17,336,76.49,286.81,58.11,475.24,178.76,14.35,9.21,250.59,75.31,301.26,51.24,299.38,63.57,378,68,342,128,562.62,172.14],
[323,410.78,63.49,20.2,1,403.46,157.58,334,76.64,284.7,57.67,474.5,178,14.72,8.81,247.9,74.86,299.2,50.9,297.42,63.18,376,68,340,128,562,175],
[324,408,64,18.59,1,403.74,158.21,331,76.81,281.91,56.72,474,176,14.37,8.1,244.4,73.25,296.56,50.27,294.65,62.4,373,68,337,128,560.91,177.09],
[325,402.35,65.85,14.84,1,404,159.19,324,77,275.01,56.41,473,172,12.84,6.44,237.12,72.45,289.74,50.17,287.73,62.08,366,68,330,128,560,178],
[326,396,68,10.46,1,404.3,160.58,336.98,107,293.68,77.95,471.65,170,10.54,4.5,253.87,69.72,309.35,81.19,306.23,84.26,369.06,87,361.03,159.8,543.65,159.22],
[327,390.76,69.75,6.82,1,404.63,162.22,331,107,288.91,76.45,470.9,167,7.85,2.9,249.55,66.82,304.45,80.25,301.15,83.03,363,87,355,160,543.9,160.05],
[328,386.04,71.32,3.44,1,404.89,163.74,327,106.9,286.16,74.97,470.5,165,5.09,1.41,247.25,64.07,301.57,79.29,298.13,81.77,359.05,86.95,351.3,159.76,544,161],
[329,384,72,1.23,1,405,164.76,325,106.27,284.43,74.75,470,163.53,2.56,0.45,245.52,64.5,299.9,78.83,296.43,81.13,357.39,86.61,351,158.32,544,163.88],
[330,384,72,0.82,1,405,165.23,325,105.84,284.57,74.56,470,164.04,0.7,0.29,245.63,64.74,300.08,78.47,296.61,80.75,357.61,86.39,351.96,157.42,544,165.55],
[331,384,72,0.5,1,405,165.31,325,105.4,284.75,74.31,470,164.56,0,0.16,245.77,64.93,300.31,78.05,296.79,80.37,357.83,86.17,352.7,156.59,544,167.02],
[332,384,72,0.28,1,405,165.14,325,105,285,74,470,165,0,0.07,246,65,300.59,77.6,297,80,358,86,353,156,544,168],
[333,384,72,0.16,1,405,164.93,325,105,285,74,470,165,0,0.02,246,65,300.59,77.6,297,80,358,86,353,156,544,168],
[334,384,72,0.1,1,405,164.7,325.09,104.67,285.31,73.46,470.05,165.36,0,0,246.3,64.88,300.94,76.9,297.22,79.68,358.14,85.87,352.86,155.63,544.08,168.42],
[335,384,71.97,0.09,1,405,164.45,325.31,104.37,285.67,72.86,470.18,165.71,0,0,246.63,64.55,301.32,76.18,297.45,79.41,358.28,85.76,352.49,155.36,544.3,168.79],
[336,384,71.87,0.06,1,405,164.22,325.31,104.37,285.67,72.86,470.18,165.71,0,0,246.63,64.55,301.32,76.18,297.45,79.41,358.28,85.76,352.49,155.36,544.3,168.79],
[337,384,71.74,0.04,1,405,164,325.63,104.08,286.06,72.18,470.37,166.07,0,0,246.99,64.05,301.73,75.44,297.7,79.16,358.41,85.66,351.96,155.16,544.63,169.11],
[338,384,71.58,0.02,1,405,163.82,325.63,104.08,286.06,72.18,470.37,166.07,0,0,246.99,64.05,301.73,75.44,297.7,79.16,358.41,85.66,351.96,155.16,544.63,169.11],
[339,384,71.42,-0.01,1,405,163.66,325.63,104.08,286.06,72.18,470.37,166.07,0,0,246.99,64.05,301.73,75.44,297.7,79.16,358.41,85.66,351.96,155.16,544.63,169.11],
[340,384,71.26,-0.03,1,405,163.48,325.63,104.08,286.06,72.18,470.37,166.07,0,0,246.99,64.05,301.73,75.44,297.7,79.16,358.41,85.66,351.96,155.16,544.63,169.11],
[341,384,71.13,-0.05,1,405,163.3,325.63,104.08,286.06,72.18,470.37,166.07,0,0,246.99,64.05,301.73,75.44,297.7,79.16,358.41,85.66,351.96,155.16,544.63,169.11],
[342,384,71.03,-0.06,1,405,163.12,325.63,104.08,286.06,72.18,470.37,166.07,0,0,246.99,64.05,301.73,75.44,297.7,79.16,358.41,85.66,351.96,155.16,544.63,169.11],
[343,384,71,-0.06,1,405,162.94,325.31,104.37,285.67,72.86,470.18,165.71,0,0,246.63,64.55,301.32,76.18,297.45,79.41,358.28,85.76,352.49,155.36,544.3,168.79],
[344,384,71.01,-0.06,1,405,162.77,325.31,104.37,285.67,72.86,470.18,165.71,0,0,246.63,64.55,301.32,76.18,297.45,79.41,358.28,85.76,352.49,155.36,544.3,168.79],
[345,384,71.04,-0.06,1,405,162.61,325.09,104.67,285.31,73.46,470.05,165.36,0,0,246.3,64.88,300.94,76.9,297.22,79.68,358.14,85.87,352.86,155.63,544.08,168.42],
[346,384,71.09,-0.06,1,405,162.47,325,105,285,74,470,165,0,0,246,65,300.59,77.6,297,80,358,86,353,156,544,168],
[347,384,71.16,-0.05,1,405,162.35,325,105,285,74,470,165,0,0,246,65,300.59,77.6,297,80,358,86,353,156,544,168],
[348,384,71.23,-0.05,1,405,162.26,325,105.4,284.75,74.31,470,164.56,0,0,245.77,64.93,300.31,78.05,296.79,80.37,357.83,86.17,352.7,156.59,544,167.02],
[349,384,71.32,-0.04,1,405,162.2,325,105.84,284.57,74.56,470,164.04,0,0,245.63,64.74,300.08,78.47,296.61,80.75,357.61,86.39,351.96,157.42,544,165.55],
[350,384,71.41,-0.04,1,405,162.18,325,106.27,284.43,74.75,470,163.53,0,0,245.52,64.5,299.9,78.83,296.43,81.13,357.39,86.61,351,158.32,544,163.88],
[351,384,71.5,-0.03,1,405,162.21,325,106.9,284.16,74.97,470,163,0,0,245.25,64.07,299.57,79.29,296.13,81.77,357.05,86.95,349.3,159.76,544,161],
[352,384,71.59,-0.03,1,405,162.28,325,107,284,75,469.9,163,0,0,245,64,299.4,79.34,296,82,357,87,349,160,543.9,160.05],
[353,384,71.68,-0.02,1,405,162.39,324.98,107,283.81,75,469.65,163,0,0,244.67,64.01,299.21,79.33,295.89,82.17,357.06,87,349.03,159.8,543.65,159.22],
[354,384,71.77,-0.01,1,405,162.52,324.86,107,283.41,75,469.1,163,0,0,243.91,64.09,298.83,79.26,295.72,82.41,357.43,87,349.22,158.49,543.1,158.15],
[355,384,71.84,-0.01,1,405,162.66,324.77,107,283.21,75,469,163,0,0,243.5,64.16,298.64,79.21,295.65,82.5,357.7,87,349.35,157.54,543,158],
[356,384,71.91,-0.01,1,405,162.79,324.66,107,283,75,470,163,0,0,243.08,64.25,298.45,79.16,295.58,82.58,358,87,349.5,156.5,543,173],
[357,384,71.96,0,1,405,162.9,324.4,107,282.59,75,470,163,0,0,242.22,64.49,298.07,79.03,295.41,82.72,358.57,87,349.78,154.51,542,186],
[358,384,71.99,0,1,405,162.97,324.26,107,282.39,75,470,163,0,0,241.8,64.64,297.89,78.96,295.3,82.8,358.79,87,349.9,153.73,540,204],
[359,384,72,0,1,405,163,324,107,282,75,470,163,0,0,241,65,297.54,78.79,295,83,359,87,350,153,536,214]]

  // Nib-only queries need no bitmap decode or material preparation.
  let yoke=null,near=null,farArm=null,joints=null
  function prepare(owned=false){
    if(yoke||!atlas)return
    yoke=bindYoke(assets["cc-yoke.webp"],makeCanvas,false,{silk:assets["near-silk.webp"],socket:assets["near-socket.webp"],headW,headH,headDX,headDY})
    near=bindWritingArm(assets,makeCanvas)
    farArm=bindFarArm(assets,makeCanvas)
    wardrobe=bindWardrobe(assets,makeCanvas,bind,null,keys)
    const source=atlas
    // The belt and seam use the same pixel coordinates for every viewport.
    let material=assets
    if(source.width!==bind.size[0]||source.height!==bind.size[1]){
      const native=makeCanvas(...bind.size)
      native.getContext('2d').drawImage(source,0,0,...bind.size)
      material={'cc-actor.webp':native}
    }
    atlas=clothCache(material,makeCanvas,bind)
    wardrobe.finishCloth(atlas)
    if(owned){
      // The in-game loader owns these bitmaps, unlike stand-alone rig tests.
      source.close?.()
      assets['cc-actor.webp']=atlas
    }
  }

  const {sin,cos,atan2,hypot,PI}=Math, rad=PI/180,tau=2*PI
  // Size the skull about the eye line, not about the collar. Use this
  // same local basis for the crown, temple locks and back hair roots.
  const headScale=1.075,headW=.877*headScale,headH=.91*headScale
  const headDX=5*(headScale-1),headDY=18*(headScale-1)
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
  const slope=(l,r)=>l*r<=0?0:2*l*r/(l+r)
  const rotate=(x,y,a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]
  const mix=(a,b,u)=>a+(b-a)*u
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
  function sample(f){return stagedPose(sourcePose,f)}
  function sourcePose(f){
    if(f===180||f===252||f>=251&&f<252||f>=359)f=90
    if(f>=90&&f<180){
      const ph=tau*(f-90)/90,k=(1-cos(ph))*.5,d=sin(ph)*k
      const dx=2.55*k+.43*d,dy=-3.8*k
      const arm=(11*k+d)*rad,bend=(4.6*k-1.2*d)*rad
      const swing=(5.1*k-.85*d)*rad
      const grip=(x,y)=>{
        const [u,v]=rotate(x-324,y-107,bend)
        const [a,b]=rotate(u-35,v+20,arm)
        return [359+dx+a,87+dy+b]
      }
      const [hx,hy]=rotate(37,45,swing)
      return [f,384+dx/.86,72+dy/.88,2.35*k,1,405,163,
              ...grip(324,107),...grip(282,75),433+hx+dx,118+hy+dy,0,2.1*k+3.5*d,
              ...grip(241,65),...grip(297.55,78.79),...grip(295,83),359+dx,87+dy,
              350-3*d,153+5*k,536+dx+2.1*d,214+dy-8*k+3.5*d]
    }
    // The three white impact exposures hide the new camera setup.
    if(f>66&&f<70)f=f<68.15?66:70
    let lo=0,hi=keys.length-1
    if(f<=0)return keys[0]
    while(lo+1<hi){const mid=(lo+hi)>>1;if(keys[mid][0]>f)hi=mid;else lo=mid}
    const A=keys[lo-1],B=keys[lo],C=keys[hi],D=keys[hi+1]
    if(f===B[0])return B
    const span=C[0]-B[0],u=(f-B[0])/span,u2=u*u,e=u2*(3-2*u)
    const out=[f]
    for(let j=1;j<B.length;j++){
      const delta=(C[j]-B[j])/span
      const m=A?slope((B[j]-A[j])/(B[0]-A[0]),delta):0
      const n=D&&j<D.length?slope((D[j]-C[j])/(D[0]-C[0]),delta):0
      out[j]=B[j]+e*(C[j]-B[j])+span*u*(1-u)*((1-u)*m-u*n)
    }
    return out
  }
  function nib(frame){
    const k=sample(frame)
    return [2*k[15],2*k[16]]
  }
  // Five independent, damped 9-point chains. Cache joint offsets once so
  // scrubbing in the still viewer never changes the cloth simulation.
  const params=[[.97,.75,0],[.92,.67,.9],[.78,1.04,1.72],[.91,.70,2.31],[.53,1.38,3.47]]
  const strips=params.map(([mass,wind,seed])=>{
    const drift=new Float32Array(360*18),x=new Float32Array(9),y=new Float32Array(9)
    const vx=x.slice(),vy=x.slice()
    let prev=keys[0]
    for(let i=0;i<360;i++){
      const k=sample(i),begin=i<70?0:i<90?70:i<180?90:i<252?180:252
      const end=i<70?66:i<90?90:i<180?180:i<252?251:359
      if(begin===i){prev=k;x.fill(0);y.fill(0);vx.fill(0);vy.fill(0)}
      const dx=1.44*(k[5]-prev[5])+1.35*(k[13]-prev[13])
      const dy=.84*(k[6]-prev[6])
      const w=wind*smooth(0,5,i-begin)*smooth(0,10,end-i)
      for(let step=0;step<3;step++)for(let j=8;j>=1;j--){
        const r=j/8,z=(.41+.32*(1-mass))*(1-.35*r),d=.72+.085*mass
        vx[j]=(vx[j]+z*(x[j-1]-x[j])*.36+(-.035*dx*1.38-.019*x[j])*r)*d
        vy[j]=(vy[j]+z*(y[j-1]-y[j])*.39+(-.041*dy*1.24-.025*y[j])*r)*d
        x[j]+=vx[j];y[j]+=vy[j]
      }
      for(let j=1;j<=8;j++){
        const index=i*18+j*2
        drift[index]=clamp(w*x[j],-10,10);drift[index+1]=clamp(w*y[j],-10,10)
      }
      prev=k
    }
    return drift
  })
  // Sample the real elbow in the chest frame. Store inertial displacement
  // per clip so a paused frame, a dropped frame and a seek all agree.
  let folds=null
  function makeFolds(){
    const values=new Float32Array(360)
    for(const [start,count] of [[0,90],[90,90],[180,72],[252,108]]){
      let prev=0,offset=0,speed=0
      const loop=start===90
      for(let j=loop?-count:0;j<count;j++){
        const frame=start+(j+count)%count,pose=sample(frame)
        const {socket,a}=bodyAxes(pose)
        const {twist}=near.solve(pose,socket,a,frame,0)
        const velocity=j===0&&!loop?0:twist-prev
        prev=twist
        speed=.61*speed-.18*offset+.63*velocity
        offset+=speed
        const gain=loop?smooth(0,6,Math.min(j,count-j)):smooth(0,6,j)*smooth(count-1,count-11,j)
        values[frame]=gain*Math.tanh((loop?7.2:1.58)*offset)
      }
    }
    return values
  }
  function inertialFold(f){
    if(!folds)folds=makeFolds()
    const i=Math.floor(f),j=i===179?90:Math.min(i+1,359)
    return folds[i]+(f-i)*(folds[j]-folds[i])
  }
  function bodyAxes(pose){
    const [,cx,cy,,s,bx,by0]=pose
    const by=Math.max(by0,cy+72*s),dx=bx-cx,dy=by-cy
    const a=atan2(dy,dx)-atan2(91,21),sy=clamp(hypot(dx,dy)/hypot(21,91),.79*s,1.16*s)
    function socket(x,y){
      const [u,v]=rotate((x-384)*s,(y-72)*sy,a)
      return [cx+u,cy+v]
    }
    return {cx,cy,by,a,sy,socket}
  }
  function paint(c,frame,quality=1,rear){
    if(!atlas)return
    prepare()
    const pose=sample(frame).slice()
    const [f,x,y,pitch,s,bx,,,,,,,,lean,swing]=pose
    const idle=f>=90&&f<180
    const {cx,cy,by,a,sy,socket}=bodyAxes(pose)
    const phase=tau*(f<90?(f-90)/90:idle?(f-90)/90:f<252?(f-180)/71:(f-252)/107)
    const wave=(lag=0)=>sin(phase-lag)+sin(lag)
    // The scroll arm still rolls forward over the coat. Its extra
    // lift belongs to the shoulder, not a second scale on the chest.
    const breath=idle?.5*(1-cos(phase)):0,trail=breath*sin(phase)
    function ribs(xx,yy,pt){
      const lift=smooth(82,107,yy)*smooth(156,122,yy)
      const flap=clamp((xx-387)/36,-1,1)
      pt[0]+=s*lift*(1.38*breath*flap+trail*(.41+.31*flap))
      pt[1]-=sy*lift*(2.66*breath+trail*(.98-.044*(yy-86)))
      return pt
    }
    const neck=a+.66*clamp(pitch*rad-a,-.32,.32)
    const belt=idle?0:clamp(.53*lean*rad+.20*a,-.24,.24)
    const wind=idle?.76:f<90?1.06:1.24
    const n=quality<.35?4:quality<.67?6:9
    const projection=c.getTransform()
    const blend=clamp(.62/(s*hypot(projection.a,projection.b)),.52,4.5)
    function at(px,py,angle,ox,oy,w=s,h=w){
      c.save();c.translate(px,py);c.rotate(angle);c.scale(w,h);c.translate(-ox,-oy)
    }

    // The material coordinate at every join is shared by the adjacent strips.
    // The lower panels trail the belt. Hair is combed along the other axis.
    function silk(name,sideways,strength,lag,steps=n){
      const [l,t,w,h,X,Y,z]=bind[name]
      const length=sideways?w:h,start=sideways?X:Y
      const id=sideways?-1:+name.at(-1),guide=strips[id]
      let delta=0,vertical=0,last=0
      for(let i=1;i<=steps;i++){
        const u=i/steps,end=Math.round(length*u)
        let shift,dy=0
        if(sideways)shift=strength*u*u*(.7*wave(lag+u*1.6)+.3*wave(lag+u*3.15))
        else{
          const [,gust,seed]=params[id]
          const q=u*8,j=Math.min(7,q|0),t=f|0
          const at=t*18+j*2
          const sampleAt=k=>mix(guide[k],guide[k+2],q-j)
          const sampleAxis=k=>mix(sampleAt(at+k),sampleAt(at+k+18),f-t)
          const gain=gust*smooth(0,1,u*1.1)
          const d=seed*.51-3.8*u,m=seed+.42-5.8*u
          shift=(wave(-d)*5.7+(sin(2*phase+m)-sin(m))*2.3)*gain+sampleAxis(0)+8*u*sin(phase)+.42*lean*u
          dy=((cos(phase+d)-cos(d))*4.9+(sin(2*phase+m+.6)-sin(m+.6))*2.4)*gain+sampleAxis(1)-6*u
        }
        if(!sideways){
          // The first rows stay sewn into the belt. Only the free material can lag.
          const loose=smooth(174,230,Y+end/z)
          shift*=loose;dy*=loose
        }
        const slope=(shift-delta)*z/(end-last),origin=delta-(start+last/z)*slope
        const span=end-last+(i===steps?0:Math.min(z*blend*(sideways?.12:1),.31*(end-last)))
        c.save()
        if(sideways){
          c.transform(1,slope,0,1,0,origin)
          c.drawImage(atlas,(l+last),t,span,h,X+last/z,Y,span/z,h/z)
        }else{
          const rise=(dy-vertical)*z/(end-last)
          c.transform(1,0,slope,1+rise,origin,vertical-(start+last/z)*rise)
          c.drawImage(atlas,l,(t+last),w,span,X,Y+last/z,w/z,span/z)
        }
        c.restore();delta=shift;vertical=dy;last=end
      }
    }
    const right=near.solve(pose,socket,a,f,phase)
    const drag=inertialFold(f)
    c.save();c.scale(2,2)
    wardrobe.legs(c,f,bx,by,s,lean,belt)
    // The front breaker crosses the shins, but stays behind the outer hem.
    if(rear){c.restore();rear();c.save();c.scale(2,2)}
    at(bx,by,belt,405,163,s,s)
    for(let i=0;i<5;i++)silk('silk'+i,false)
    c.restore()
    // Hair and face have separate pitch. The edge of the collar follows the
    // clavicle, even while the top of the knot and the loose hair trail it.
    const [hairX,hairY]=socket(392,89)
    const [hairDX,hairDY]=rotate(s*headDX,s*headDY,neck)
    at(hairX+hairDX,hairY+hairDY,neck,392,89,headW*s,headH*s)
    c.translate(398,73);c.rotate((swing+wave(.91)*2.9)*rad);c.translate(-398,-73)
    silk('hair',true,wind*11.2,.25)
    silk('locks',true,wind*8.3,.71)
    c.restore()
    const farPose=farArm(c,{f,s,pose,socket,quality,ribs,breath,trail})
    const {px,py}=right
    near.sleeve(c,{...right,drag},quality,socket)
    yoke(c,cx,cy,bx,by,s,sy,a,neck,belt,px,py,right.twist+a,quality,{drag,breath,trail},idle)
    joints={neck:[hairX,hairY],legs:wardrobe.legs.solve(f,bx,by,s,lean),right,far:farPose}
    near.forearm(c,right)
    near.rod(c,right)
    near.palm(c,right)
    c.restore()
  }
  return {paint,nib,prepare,sample,sourcePose,joints:()=>joints,dispose(){atlas=null;yoke=null;near=null;farArm=null;joints=null;wardrobe=null}}
}
