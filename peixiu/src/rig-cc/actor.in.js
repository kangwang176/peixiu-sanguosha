// 800×450 pose coordinates. The launch through the white crest has its own
// shoulder, wrist and hair tracks. Both arms are solved continuously.
// Body, sleeves, and ankle contact use the same clock and brush coordinates.
/*MATERIAL*/

/*YOKE*/
/*NEAR*/
/*INTRO*/
/*FAR*/
/*LEGS*/
/*WARDROBE*/

const CCActor = (assets,makeCanvas=(w,h)=>{
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h;return canvas
}) => {
  let wardrobe,atlas=assets['cc-actor.webp']
  const bind=/*BIND*/null
  const keys=/*KEYS*/null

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
