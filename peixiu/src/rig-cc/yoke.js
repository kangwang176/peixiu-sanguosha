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
