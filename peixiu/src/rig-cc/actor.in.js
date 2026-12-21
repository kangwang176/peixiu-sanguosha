// 800×450 pose coordinates. The launch through the white crest has its own
// shoulder cuts, turning wrist, crossed sleeve silhouettes and hair track.
// Each pose stores only bone coordinates. All actions share a single atlas.
const CCActor = assets => {
  let atlas=assets['cc-actor.webp']
  const bind=/*BIND*/null
  const mapX=atlas.width/bind.size[0],mapY=atlas.height/bind.size[1]
  const keys=/*KEYS*/null
  const {sin,cos,atan2,hypot,PI}=Math, rad=PI/180,tau=2*PI
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
  const slope=(l,r)=>l*r<=0?0:2*l*r/(l+r)
  const rotate=(x,y,a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]
  const mix=(a,b,u)=>a+(b-a)*u
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
  function sample(f){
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
  function paint(c,frame,quality=1){
    if(!atlas)return
    const pose=sample(frame).slice()
    const offset=frame<70?0:frame<=90?smooth(70,90,frame):frame<=180?1:frame<252?1-smooth(0,10,Math.min(frame-180,251-frame)):1-smooth(0,10,Math.min(frame-252,359-frame))
    pose[7]-=offset*2;pose[8]+=offset*3.1
    const [f,x,y,pitch,s,bx,by0,ex,ey,gx,gy,rx,ry,lean,swing,tx,ty,hx,hy,wx,wy,capX,capY,hangX,hangY,tailX,tailY]=pose
    const idle=f>=90&&f<180,entry=f<70,by=Math.max(by0,y+72*s)
    const cx=idle?384:x,cy=idle?72:y
    const dx=bx-cx,dy=by-cy,a=atan2(dy,dx)-atan2(91,21)
    const sy=clamp(hypot(dx,dy)/hypot(21,91),.79*s,1.16*s)
    const phase=tau*(f<90?(f-90)/90:idle?(f-90)/90:f<252?(f-180)/71:(f-252)/107)
    const wave=(lag=0)=>sin(phase-lag)+sin(lag)
    const wind=idle?.76:f<90?1.06:1.24
    const n=quality<.35?4:quality<.67?6:9
    const projection=c.getTransform()
    const blend=clamp(.62/(s*hypot(projection.a,projection.b)),.52,4.5)
    function at(px,py,angle,ox,oy,w=s,h=w){
      c.save();c.translate(px,py);c.rotate(angle);c.scale(w,h);c.translate(-ox,-oy)
    }
    function sprite(name){
      const [l,t,w,h,X,Y,z]=bind[name]
      c.drawImage(atlas,l*mapX,t*mapY,w*mapX,h*mapY,X,Y,w/z,h/z)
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
        const slope=(shift-delta)*z/(end-last),origin=delta-(start+last/z)*slope
        const span=end-last+(i===steps?0:Math.min(z*blend,.31*(end-last)))
        c.save()
        if(sideways){
          c.transform(1,slope,0,1,0,origin)
          c.drawImage(atlas,(l+last)*mapX,t*mapY,span*mapX,h*mapY,X+last/z,Y,span/z,h/z)
        }else{
          const rise=(dy-vertical)*z/(end-last)
          c.transform(1,0,slope,1+rise,origin,vertical-(start+last/z)*rise)
          c.drawImage(atlas,l*mapX,(t+last)*mapY,w*mapX,span*mapY,X,Y+last/z,w/z,span/z)
        }
        c.restore();delta=shift;vertical=dy;last=end
      }
    }
    function socket(x,y){
      const [u,v]=rotate((x-384)*s,(y-72)*sy,a)
      return [cx+u,cy+v]
    }
    const [sx,sty]=socket(359,93),[fx,fy]=socket(411,113)
    c.save();c.scale(2,2)
    const spread=.5-.5*cos(phase),pull=idle?0:lean*.33,rise=-.57*(by-163)
    const settle=smooth(70,89,f)
    at(bx,by,lean*rad*.14,405,163)
    sprite('lining')
    function leg(name,kx,ky,px,py,X,Y){
      const a=atan2(Y-ky,X-kx)-atan2(py-ky,px-kx)
      const len=clamp(hypot(X-kx,Y-ky)/hypot(px-kx,py-ky),.77,1.2)
      at(kx,ky,a,kx,ky,1,len);sprite(name);c.restore()
    }
    leg('leftBoot',380,258,361,320,361-2.8*sin(phase)-3.4*spread+pull+7*(1-settle),320-2.1*spread+rise+1.25*sin(phase)+8*(1-settle))
    leg('rightBoot',425,270,407,344,407-1.5*sin(phase)+1.6*spread-pull,344+rise-2*spread-1.55*sin(phase)+4*(1-settle))
    c.restore()
    at(bx,by,lean*rad*.61,405,163,s,.983*s)
    for(let i=0;i<5;i++)silk('silk'+i,false)
    c.restore()
    // Hair and face have separate pitch. The edge of the collar follows the
    // clavicle, even while the top of the knot and the loose hair trail it.
    at(x,y,0,384,72)
    c.translate(398,73);c.rotate((swing+wave(.91)*2.9)*rad);c.translate(-398,-73)
    silk('hair',true,wind*11.2,.25)
    silk('locks',true,wind*8.3,.71)
    c.restore()
    // Render a curved panel in UV coordinates aligned to its outer hem.
    function panel(points,material,angle,opacity,rim=true){
      const [l,t,w,h]=bind[material]
      const co=cos(angle),si=sin(angle)
      let lo=1e4,hi=-1e4,top=1e4,base=-1e4
      c.save();c.globalAlpha*=opacity;c.beginPath()
      const end=points.length
      for(let i=0;i<end;i+=2){
        const x=points[i],y=points[i+1]
        const u=x*co+y*si,v=y*co-x*si
        lo=Math.min(lo,u);hi=Math.max(hi,u);top=Math.min(top,v);base=Math.max(base,v)
        const mx=.5*(x+points[(i+2)%end]),my=.5*(y+points[(i+3)%end])
        if(!i)c.moveTo(mx,my)
        else c.quadraticCurveTo(x,y,mx,my)
      }
      c.quadraticCurveTo(points[0],points[1],.5*(points[0]+points[2]),.5*(points[1]+points[3]));c.closePath()
      c.fillStyle='#4b265e';c.fill();c.clip()
      c.save();c.rotate(angle)
      c.drawImage(atlas,(l+3)*mapX,(t+3)*mapY,(w-6)*mapX,(h-6)*mapY,lo-1,top-1,hi-lo+2,base-top+2)
      c.restore()
      if(material!=='mantle'){
        c.fillStyle=material==='reverse'?'#4b175f85':'#46145199';c.fillRect(130,0,600,540)
      }
      if(rim){c.lineWidth=1.12*s;c.strokeStyle='#ce936fbc';c.stroke()}
      c.restore()
    }
    if(entry){
      const back=pose.slice(63)
      const vx=back[12]-rx,vy=back[13]-ry,d=vx*vx+vy*vy||1
      for(let i=0;i<back.length;i+=2){
        const u=((back[i]-rx)*vx+(back[i+1]-ry)*vy)/d
        const w=.21+.19*smooth(0,.7,u)
        back[i]=mix(back[i],rx+u*vx,w);back[i+1]=mix(back[i+1],ry+u*vy,w)
      }
      panel(back,'reverse',.18+wave(.3)*.25,smooth(9,16,f)*.91)
    }
    // The back sleeve and fist rotate about the palm. Keep the hand at its
    // measured position even when the arm pivots or recedes behind the torso.
    const fa=atan2(ry-fy,rx-fx)-atan2(50,59)
    const len=clamp(hypot(rx-fx,ry-fy)/hypot(59,50),.52*s,1.18*s)
    at(rx,ry,fa,470,163,len,Math.max(.84*s,len))
    if(entry){
      c.beginPath();c.rect(393,75,91,108);c.clip();sprite('rear')
    }else{
      const [l,t,w,h,X,Y,z]=bind.rear
      const u=tailX-rx,v=tailY-ry
      const bendX=clamp((u*cos(fa)+v*sin(fa))/len-66,-20,23)
      const bendY=clamp((v*cos(fa)-u*sin(fa))/Math.max(.84*s,len)-51,-72,32)
      const edge=482,last=X+w/z
      c.drawImage(atlas,l*mapX,t*mapY,(edge-X)*z*mapX,h*mapY,X,Y,edge-X,h/z)
      for(let i=0;i<n;i++){
        const width=(last-edge)/n,from=edge+width*i
        const a=i/n,b=(i+1)/n,factor=(b*b-a*a)/width
        c.save()
        c.transform(1+bendX*factor,bendY*factor,0,1,(a*a-from*factor)*bendX,(a*a-from*factor)*bendY)
        const seam=i<n-1?blend:0
        c.drawImage(atlas,(l+(from-X)*z)*mapX,t*mapY,(width+seam)*z*mapX,h*mapY,from,Y,width+seam,h/z)
        c.restore()
      }
    }
    c.restore()
    at(cx,cy,a,384,72,s,sy)
    if(entry&&f<=31){
      const dip=19-14*smooth(26,32,f)
      c.beginPath();c.moveTo(342,132+dip);c.quadraticCurveTo(355,89+dip,362,87+dip*.3)
      c.lineTo(385,78);c.lineTo(455,77);c.lineTo(455,172);c.lineTo(342,172);c.closePath();c.clip()
    }
    sprite('chest');c.restore()
    at(bx,by,lean*rad*.74+a*.36,405,163);sprite('silk5');c.restore()
    // Split the crossing sleeve's silhouette at the recorded change of
    // facing. The elbow, independent of this seam, always carries the radius.
    const ax=sx-ex,ay=sty-ey,upper=hypot(ax,ay)
    const turn=atan2(ay,ax),stretch=clamp(upper/37.7,.64*s,1.44*s)
    if(entry){
      const cut=pose.slice(27,63)
      panel(cut,'satin',f<30?-.32:.12+wave(.36)*.19,.96)
    }
    if(!entry||f>=32){
      const depth=entry?27:clamp(29+(hangY-ey-46)*.41+4.2*wave(.35),23,44)
      at(ex,ey,turn,0,0,s,s)
      const d=upper/s
      c.beginPath();c.moveTo(-10,-5);c.bezierCurveTo(-4,-14,d*.38,-10,d-3,-11)
      c.quadraticCurveTo(d+9,-12,d+10,1)
      c.bezierCurveTo(d+11,11,d+8,depth*.72,d-1,depth*.81)
      c.bezierCurveTo(d*.37,depth-3,-6,depth-1,-10,6)
      c.quadraticCurveTo(-13,0,-10,-5);c.closePath()
      const g=c.createLinearGradient(0,-14,0,depth)
      ;['#472742','#77438d','#562b6e','#46205b','#311938'].forEach((col,i)=>g.addColorStop(i/4,col))
      c.fillStyle=g;c.fill();c.clip()
      at(0,0,atan2(14,35),324,107,stretch/s,depth/25)
      c.globalAlpha*=.92;sprite('fold');c.restore()
      c.restore()
    }
    if(!entry||f>=32){
      const heading=clamp(turn+atan2(14,35),-.52,.49)
      at(sx,sty,.36*a+.22*heading,0,0)
      panel([-23,-5,2,-14,14,-5,11,9,14,19,-4,8,-13,-3],'mantle',.3,.95)
      c.restore()
    }
    at(x,y,pitch*rad,384,72);sprite('face');c.restore()

    // The measured elbow carries the sleeve. Keep fingers attached to the
    // rotating palm and draw the shaft on both sides of the pinching fingers.
    const reach=clamp(hypot(ey-gy,ex-gx)/hypot(32,42),.48*s,1.38*s)
    c.save();c.translate(gx,gy);c.rotate(atan2(ey-gy,ex-gx));c.scale(reach,1.1*s);c.rotate(-atan2(32,42));c.translate(-282,-75)
    sprite('grip');c.restore()
    at(tx,ty,atan2(gy-ty,gx-tx),0,0,1)
    const shaft=hypot(gx-tx,gy-ty),butt=hypot(hx-gx,hy-gy)
    c.scale(s,s)
    const r=shaft/s,h=butt/s
    c.fillStyle='#512e20';c.fillRect(7,-1.4,r-9,2.8);c.fillRect(r+4,-1.4,h-4,2.8)
    c.fillStyle='#d18a3c';c.fillRect(8,-1.5,3,3);c.fillRect(r+h-2,-1.45,1,2.9)
    c.fillStyle='#dd9b5a';c.fillRect(11,-.94,r-13,.52)
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(4,-2.1,8,-1.2)
    c.lineTo(8,1.2);c.quadraticCurveTo(5,2.5,0,0);c.fillStyle='#331f24';c.fill()
    c.restore();c.restore()
  }
  return {paint,nib,dispose(){atlas=null}}
}
