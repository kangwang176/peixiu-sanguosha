// 800×450 bind coordinates. One atlas, analytic idle and captured joint tracks.
// Keys: frame, skull.xy, pitch, scale, hips.xy, elbow.xy, forearm, wrist bend,
// left hand.xy, pelvis angle, hair deflection. Angles in degrees.
const CCActor = assets => {
  let atlas=assets['cc-actor.webp']
  const mapX=atlas.width/1120,mapY=atlas.height/1132
  const bind=/*BIND*/null
  const keys=/*KEYS*/null
  const {sin,cos,atan2,hypot,PI}=Math, rad=PI/180, tau=2*PI
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
  const slope=(l,r)=>l*r<=0?0:2*l*r/(l+r)
  const rotate=(x,y,a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]
  function sample(f){
    if(f>=251&&f<252||f>=359)f=90
    if(f>=90&&f<180){
      const ph=tau*(f-90)/90,k=(1-cos(ph))*.5,d=sin(ph)*k
      const [ex,ey]=rotate(-35,20,(10*k+1.5*d)*rad)
      const [hx,hy]=rotate(37,45,(4.5*k-d)*rad)
      return [f,384+2.2*k+.55*d,72-3.3*k,2.35*k,1,405,163,
              359+ex+1.8*k,87+ey-2.5*k,39.61+14.5*k-1.4*d,.1-1.4*d,
              433+hx+1.9*k,118+hy-3*k,.38*d,1.8*k+3.1*d]
    }
    let lo=0,hi=keys.length-1
    if(f<=0)return keys[0]
    while(lo+1<hi){const mid=(lo+hi)>>1;if(keys[mid][0]>f) hi=mid; else lo=mid}
    const A=keys[lo-1],B=keys[lo],C=keys[hi],D=keys[hi+1]
    if(f===B[0])return B
    const span=C[0]-B[0],u=(f-B[0])/span,u2=u*u,e=u2*(3-2*u)
    const out=[f]
    for(let j=1;j<B.length;j++){
      const delta=(C[j]-B[j])/span
      const m=A?slope((B[j]-A[j])/(B[0]-A[0]),delta):0
      const n=D?slope((D[j]-C[j])/(D[0]-C[0]),delta):0
      out[j]=B[j]+e*(C[j]-B[j])+span*u*(1-u)*((1-u)*m-u*n)
    }
    return out
  }
  // The water emitter follows the brush in the palm, including the wrist joint.
  function nib(frame){
    const pose=sample(frame),a=(pose[9]-39.61)*rad,b=pose[10]*.7*rad
    const [x,y]=rotate(-54,-18,b),[u,v]=rotate(x-29,y-24,a)
    return [2*(pose[7]+pose[4]*u),2*(pose[8]+pose[4]*v)]
  }
  function paint(c,frame,quality=1){
    if(!atlas)return
    const [f,x,y,pitch,s,bx,by0,ex,ey,fore,wrist,rx,ry,lean,swing]=sample(frame)
    const idle=f>=90&&f<180,by=Math.max(by0,y+72*s)
    const cx=idle?384:x,cy=idle?72+(by-163):y
    const dx=bx-cx,dy=by-cy,a=atan2(dy,dx)-atan2(91,21)
    const sy=clamp(hypot(dx,dy)/hypot(21,91),.84*s,1.17*s)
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
    // Flexible lengths use continuous piecewise affine transforms. Joined
    // edges overlap by one output pixel to hide subpixel seams at any zoom.
    function silk(name,sideways,strength,lag,steps=n){
      const [l,t,w,h,X,Y,z]=bind[name]
      const length=sideways?w:h, start=sideways?X:Y
      let delta=0,last=0
      for(let i=1;i<=steps;i++){
        const u=i/steps,end=Math.round(length*u)
        const shift=strength*u*u*(.7*wave(lag+u*1.6)+.3*wave(lag+u*3.15))
        const slope=(shift-delta)*z/(end-last),origin=delta-(start+last/z)*slope
        const span=end-last+(i===steps?0:Math.min(z*blend,.31*(end-last)))
        c.save()
        if(sideways){
          c.transform(1,slope,0,1,0,origin)
          c.drawImage(atlas,(l+last)*mapX,t*mapY,span*mapX,h*mapY,X+last/z,Y,span/z,h/z)
        }else{
          c.transform(1,0,slope,1,origin,0)
          c.drawImage(atlas,l*mapX,(t+last)*mapY,w*mapX,span*mapY,X,Y+last/z,w/z,span/z)
        }
        c.restore();delta=shift;last=end
      }
    }
    function socket(x,y){
      const [u,v]=rotate((x-384)*s,(y-72)*sy,a)
      return [cx+u,cy+v]
    }
    const [sx,sty]=socket(359,93),[fx,fy]=socket(411,113)
    c.save();c.scale(2,2)
    at(bx,by,lean*rad*.14,405,163)
    sprite('lining')
    const lift=clamp((by-y-91*s)*.27,-4,4)
    at(380,260+lift,(2.9*wave(.1)+lean*.24)*rad,380,258,1)
    sprite('leftBoot');c.restore()
    at(425,270-lift,(1.5*wave(2.4)-lean*.27)*rad,425,270,1)
    sprite('rightBoot');c.restore();c.restore()
    at(bx,by,lean*rad*.81,405,163,s,.951*s)
    silk('silk0',false,wind*6.5,.1)
    silk('silk1',false,wind*8.3,.43)
    silk('silk2',false,wind*6,.87)
    silk('silk3',false,wind*3.4,1.3,4)
    c.save();c.translate(404,165);c.rotate(wave(.91)*.035*wind);c.translate(-404,-165)
    silk('silk4',false,wind*9.6,1.8,5);c.restore();c.restore()

    at(x,y,pitch*rad*.16,384,72)
    c.translate(398,73);c.rotate((swing*.75+wave(.35)*2.9)*rad);c.translate(-398,-73)
    silk('hair',true,wind*11.2,.25)
    silk('locks',true,wind*9.5,1.5)
    c.restore()

    // Rear sleeve, bracer and closed fist remain attached to the far shoulder.
    const fa=atan2(ry-fy,rx-fx)-atan2(50,59)
    const len=clamp(hypot(rx-fx,ry-fy)/hypot(59,50),.79*s,1.16*s)
    at(fx,fy,fa,411,113,len,len);sprite('rear');c.restore()
    at(cx,cy,a,384,72,s,sy);sprite('chest');c.restore()
    at(bx,by,lean*rad*.74+a*.3,405,163);sprite('silk5');c.restore()

    // The near sleeve rolls around the shoulder. Its lining remains behind
    // the cuff even when the forearm swings in front of the face.
    const ax=sx-ex,ay=sty-ey,upper=hypot(ax,ay)
    const side=f<32&&ax<0?-1:1
    // Degree of foreshortening when the elbow passes towards the viewer.
    const foldAngle=atan2(ay,Math.max(4,side*ax))
    const facing=f<32?clamp(Math.abs(ax)/(17*s),0,1):1
    const heading=side*clamp(.8*foldAngle+atan2(14,35),-.68,1.37)
    const stretch=clamp(upper/37.7,.72*s,1.24*s)*(.52+.48*facing)
    const d=upper/s,depth=21+3.6*wave(.26)+2.2*cos(heading)
    at(ex,ey,atan2(ay,ax),0,0,s,side*s)
    const fill=c.createLinearGradient(0,-15,0,depth)
    fill.addColorStop(0,'#412447');fill.addColorStop(.14,'#77448a');fill.addColorStop(.33,'#482255')
    fill.addColorStop(.53,'#503068');fill.addColorStop(.7,'#66367e');fill.addColorStop(.86,'#402458');fill.addColorStop(1,'#281532')
    c.beginPath();c.moveTo(-11,-5)
    c.bezierCurveTo(-5,-13,d*.35,-11,d-4,-12)
    c.quadraticCurveTo(d+9,-12,d+10,1)
    c.bezierCurveTo(d+12,11,d+7,depth*.72,d-2,depth*.81)
    c.bezierCurveTo(d*.37,depth-6,-6,depth-4,-10,6)
    c.quadraticCurveTo(-13,0,-11,-5);c.closePath()
    c.fillStyle=fill;c.fill();c.clip()
    at(0,0,atan2(14,35),324,107,stretch/s,1)
    c.globalAlpha*=.83*facing+.12
    sprite('fold');c.restore()
    c.lineWidth=.67;c.strokeStyle='#e4ab6488'
    c.beginPath();c.moveTo(-11,1)
    c.quadraticCurveTo(-7,depth-7,d+5,depth-1);c.stroke()
    c.restore()
    // A narrow mantle covers the shoulder seam as the sleeve turns.
    at(sx,sty,.48*a+.23*heading,0,0)
    const brocade=c.createLinearGradient(-9,-12,-4,11)
    brocade.addColorStop(0,'#94609b');brocade.addColorStop(.45,'#522d72');brocade.addColorStop(.75,'#492262');brocade.addColorStop(1,'#2b183f')
    c.beginPath();c.moveTo(14,-4);c.quadraticCurveTo(0,-19,-20,-5)
    c.quadraticCurveTo(-10,-5,-4,7);c.quadraticCurveTo(2,14,13,13)
    c.quadraticCurveTo(11,4,14,-4);c.closePath()
    c.fillStyle=brocade;c.fill()
    c.strokeStyle='#dfae6d';c.lineWidth=.8;c.stroke()
    c.beginPath();c.moveTo(-16,-5);c.quadraticCurveTo(-7,-5,-3,5)
    c.quadraticCurveTo(2,12,12,11);c.lineWidth=.53;c.stroke()
    c.beginPath();c.moveTo(-9,-6);c.bezierCurveTo(-6,-9,2,-9,1,-5)
    c.bezierCurveTo(1,-3,-4,-4,-2,-6);c.moveTo(2,-6)
    c.bezierCurveTo(8,-9,6,0,10,4);c.quadraticCurveTo(5,3,3,-2)
    c.quadraticCurveTo(1,-2,1,2);c.stroke()
    c.restore()
    at(x,y,pitch*rad,384,72)
    c.beginPath();c.rect(362,42,70,88);c.clip();sprite('face');c.restore()
    at(ex,ey,(fore-39.61)*rad,324,107)
    // Bind the grip to the wrist. The joint is covered by the gold cuff.
    const turn=wrist*.7*rad
    if(Math.abs(turn)<.018)sprite('grip')
    else{
      const cut=(side)=>{
        c.translate(-1.45*side,-1*side)
        c.beginPath();c.moveTo(248,142);c.lineTo(343,26)
        c.lineTo(343+100*side,26+80*side);c.lineTo(248+100*side,142+80*side)
        c.closePath();c.clip();c.translate(1.45*side,1*side)
      }
      c.save();cut(1);sprite('grip');c.restore()
      c.translate(295,83);c.rotate(turn);c.translate(-295,-83)
      cut(-1);sprite('grip')
    }
    c.restore();c.restore()
  }
  return {paint,nib,dispose(){atlas=null}}
}
