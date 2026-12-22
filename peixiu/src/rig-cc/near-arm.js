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