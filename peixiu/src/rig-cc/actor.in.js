// 800×450 pose coordinates. The launch through the white crest has its own
// shoulder cuts, turning wrist, crossed sleeve silhouettes and hair track.
// Body, sleeves, and ankle contact use the same clock and brush coordinates.
/*MATERIAL*/
/*ELBOW*/
// Lining and ankle share one silhouette. Keep the current contact fixed
// through a fractional frame, without cross-fading two outlines.
const drawUnderRobe=(assets,keys,tile)=>(c,f)=>{
  const n=Math.round(f),k=keys[n]
  if(!k)return
  const [id,x,y,w,h,px,py,anchor]=k
  const next=keys[f<n?n-1:n+1]
  const shift=next&&(n!==66&&n!==70)?(next[7]-anchor)*Math.abs(f-n):0
  c.save()
  if(f<17)c.globalAlpha*=Math.min(1,Math.max(0,(f-13)/4))
  tile(c,assets['hem-'+id+'.webp'],x,y,w,h,px,py+anchor+shift,w,h)
  c.restore()
}

const CCActor = (assets,makeCanvas=(w,h)=>{
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h;return canvas
}) => {
  const tile=assets.drawTile||((c,img,...args)=>c.drawImage(img,...args))
  const underRobe=drawUnderRobe(assets,/*HEM*/null,tile)
  let atlas=assets['cc-actor.webp']
  const bind=/*BIND*/null
  const mapX=atlas.width/bind.size[0],mapY=atlas.height/bind.size[1]
  const keys=/*KEYS*/null
  const poses=/*SLOTS*/null
  // Nib-only queries need no bitmap decode or material preparation.
  let elbow=null
  function prepare(owned=false){
    if(elbow||!atlas)return
    elbow=bindElbow(assets,poses.cap.find(v=>v[0]===90),makeCanvas,tile)
    const source=atlas
    atlas=clothCache(assets,makeCanvas,bind)
    if(owned){
      // The in-game loader owns these bitmaps, unlike stand-alone rig tests.
      source.close?.()
      assets['cc-actor.webp']=atlas
    }
  }
  const sourceKey=Object.fromEntries(keys.map(k=>[k[0],k]))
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
    prepare()
    const pose=sample(frame).slice()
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
    underRobe(c,f)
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
    // Poses are stored as isolated garments. A single foreground texture per
    // limb is selected in joint space; the continuously evaluated rig supplies
    // its local matrix even between sampled poses. No second hand underneath.
    const bounds=f<67?[0,66]:f<90?[70,90]:idle?[90,90]:f<252?[180,251]:[252,359]
    const frontFrame=f>179&&(f<181||f>250&&f<253||f>358)?90:f
    const choose=(part)=>{
      const stamps=poses[part]
      let hit=part==='rear'&&f>=204.5&&f<241?204:frontFrame
      if(part==='rear'&&f>=304&&f<318)hit=319
      if(idle)hit=90
      if(hit===90)return stamps.find(v=>v[0]===90)
      let best=null,score=1e6
      for(const k of stamps){
       const id=k[0]
       if(id<bounds[0]||id>bounds[1])continue
       const dist=Math.abs(id-hit)
       if(dist<score){score=dist;best=k}
      }
      return best
    }
    function garment(name,start,end,targetA,targetB){
      const stamp=choose(name)
      if(!stamp)return
      const [id,slot,l,t,w,h,X,Y,W,H]=stamp,key=sourceKey[id],tex=assets['pose-'+slot+'.webp']
      const ax=key[start],ay=key[start+1],vx=key[end]-ax,vy=key[end+1]-ay
      const [bx,by]=targetA,[u,v]=targetB
      const angle=atan2(v-by,u-bx)-atan2(vy,vx)
      const r=clamp(hypot(v-by,u-bx)/(hypot(vx,vy)||1),.72,1.23)
      c.save();c.translate(bx,by);c.rotate(angle);c.scale(r,r);c.translate(-ax,-ay)
      if(name!=='rear'||entry){
        tile(c,tex,l,t,w,h,X,Y,W,H)
      }else{
        // The inside seam is registered on the wrist. The silk from there
        // to the free corner follows its own path, with a quadratic falloff.
        const k=clamp((ax+11-X)/W,.12,.88)
        const u0=key[25]-ax,v0=key[26]-ay
        const x=tailX-bx,y=tailY-by
        const dx=clamp((x*cos(angle)+y*sin(angle))/r-u0,-21,21)
        const dy=clamp((y*cos(angle)-x*sin(angle))/r-v0,-34,34)
        tile(c,tex,l,t,k*w,h,X,Y,k*W,H)
        for(let j=0;j<n;j++){
          const a=j/n,b=(j+1)/n,p=k+(1-k)*a,d=(1-k)/n
          const slope=(a+b)/((1-k)*W),intercept=a*a-(X+p*W)*slope
          c.save();c.transform(1+dx*slope,dy*slope,0,1,dx*intercept,dy*intercept)
          const run=d+(j===n-1?0:Math.min(blend/W,d*.32))
          tile(c,tex,l+p*w,t,run*w,h,X+p*W,Y,run*W,H)
          c.restore()
        }
      }
      c.restore()
    }
    function hemRibbon(path,angle,far){
      const corners=[]
      for(let i=0;i<path.length;i+=2)corners.push([path[i],path[i+1]])
      const closed=corners.concat(corners.slice(0,2))
      const [vx,vy]=[cos(angle),sin(angle)]
      let left=1e4,right=-1e4
      for(const [x,y] of corners){
        const q=x*vx+y*vy
        left=Math.min(left,q);right=Math.max(right,q)
      }
      if(right-left<3)return
      c.save()
      const shade=c.createLinearGradient(vx*left,vy*left,vx*right,vy*right)
      const colors=far?['#442444','#572b62','#77477d','#986d9e','#866893','#583662','#291637']:['#361b41','#834081','#5b2864','#87488c','#633679','#3e2053']
      colors.forEach((v,i)=>shade.addColorStop(i/(colors.length-1),v))
      c.fillStyle=shade
      c.beginPath();c.moveTo(.5*(path[0]+path[2]),.5*(path[1]+path[3]))
      for(let i=1;i<=corners.length;i++){
        const [x,y]=closed[i],[u,v]=closed[i+1]
        c.quadraticCurveTo(x,y,.5*(x+u),.5*(y+v))
      }
      c.closePath();c.fill()
      if(far){
         c.lineWidth=.81*s;c.strokeStyle='#bc926bcd';c.stroke()
         c.save();c.clip()
         c.globalAlpha*=.33
         const [l,t,w,h]=bind.reverse
         const axis=Math.max(25,Math.hypot(path[12]-rx,path[13]-ry))
         c.save();c.translate(rx,ry);c.rotate(angle-PI*.5)
         c.drawImage(atlas,l*mapX,t*mapY,w*mapX,h*mapY,-23,-18,axis+35,68)
         c.restore()
         c.globalAlpha=1
         if(f<35||f>41)garment("rear",11,5,[rx,ry],[bx,by0])
         c.restore()

       }
      c.restore()
    }
    if(entry&&f>10){
       const tail=pose.slice(63)
       const da=atan2(tail[13]-ry,tail[12]-rx)
       c.save();c.globalAlpha=smooth(10,15,f)
       hemRibbon(tail,da+PI*.5,true)
       const shrink=clamp(hypot(rx-fx,ry-fy)/hypot(59,50),.58*s,1.1*s)
       c.beginPath();c.moveTo(fx,fy);c.lineTo(rx,ry);c.lineWidth=23*s;c.lineCap='round';c.strokeStyle='#411e4e';c.stroke()
       c.beginPath();c.moveTo(rx-4,ry+4);c.lineTo(mix(tail[4],tail[20],.5),mix(tail[5],tail[21],.5));c.lineWidth=10*s;c.stroke()
       at(rx,ry,atan2(ry-fy,rx-fx)-atan2(45,37),470,163,shrink,Math.max(.83*s,shrink))
       c.beginPath();c.ellipse(446,146,42,51,-.53,0,tau);c.clip();sprite('rear');c.restore()
       c.restore()
    }else if(!entry)garment('rear',11,5,[rx,ry],[bx,by0])

    at(cx,cy,a,384,72,s,sy)
    if(entry&&f<=31){
      const dip=19-14*smooth(26,32,f)
      c.beginPath();c.moveTo(342,132+dip);c.quadraticCurveTo(355,89+dip,362,87+dip*.3)
      c.lineTo(385,78);c.lineTo(455,77);c.lineTo(455,172);c.lineTo(342,172);c.closePath();c.clip()
    }
    sprite('chest');c.restore()
    at(bx,by,lean*rad*.74+a*.36,405,163);sprite('silk5');c.restore()
if(entry){
       const cut=pose.slice(27,63)
       // The fitted contour is drawn underneath the stitched pieces to keep
       // the return edge continuous even when the source was wet.
       for(let i=0;i<cut.length;i+=2){
         const t=(f>29.5&&f<31.5?.01:.23)*smooth(4,28,hypot(cut[i]-ex,cut[i+1]-ey))
         cut[i]=mix(cut[i],ex*.67+sx*.33,t)
         cut[i+1]=mix(cut[i+1],ey*.67+sty*.33,t)
       }
       if(f>=29.5){
         if(f>=29.5&&f<31.5){
           cut[12]-=3*s;cut[14]-=2*s;cut[16]-=1*s
         }
         if(f>=29.5&&f<31.5){
           const u=smooth(30,31,f),p=mix(324,323,u),q=mix(230,228,u)
           c.save();c.beginPath()
           c.moveTo(p+3,q-10);c.quadraticCurveTo(p-10,q+14,p-6+31*u,q+32)
           c.lineTo(p+10+14*u,q+28);c.lineTo(p+19,q-12);c.closePath()
           const inner=c.createLinearGradient(p-1,0,p+18,0)
           ;['#7c498d','#e3bade','#8d5489','#45204c'].forEach((v,i)=>inner.addColorStop(i/3,v))
           c.fillStyle=inner;c.fill();c.restore()
         }
         hemRibbon(cut,atan2(ey-sty,ex-sx)+PI*.5,false)
       }
    }
    const SA=entry?capX:sx,SB=entry?capY:sty,length=hypot(ex-SA,ey-SB),roll=atan2(ey-SB,ex-SA)
    c.save();c.translate(SA,SB);c.rotate(roll)
    const lining=c.createLinearGradient(0,-10*s,0,14*s)
    ;['#381839','#8a4590','#532a69','#42204f'].forEach((v,j)=>lining.addColorStop(j/3,v))
    c.fillStyle=lining;c.beginPath();c.moveTo(-6*s,-6*s)
    c.bezierCurveTo(6*s,-13*s,length*.75,-9*s,length,-8*s)
    c.quadraticCurveTo(length+9*s,0,length,6*s)
    c.bezierCurveTo(length*.7,12*s,0,14*s,-6*s,7*s);c.closePath();if(!entry||f>=32)c.fill();c.restore()
    if(idle)elbow(c,phase,(x-384)*.86,(y-72)*.88)
    else garment("cap",7,21,[ex,ey],[capX,capY])
    at(x,y,pitch*rad,384,72);sprite("face");c.restore()
    if(entry){
       if(f<4 || (f>=13&&f<=17)){
         c.save();c.beginPath();c.moveTo(ex,ey);c.lineTo(gx,gy);c.lineCap='round';c.strokeStyle='#46233e';c.lineWidth=13*s;c.stroke();c.strokeStyle='#ac7758';c.lineWidth=8*s;c.stroke();c.strokeStyle='#5e3571';c.lineWidth=6*s;c.stroke();c.restore()
       }
       c.save();c.translate(tx,ty);c.rotate(atan2(hy-ty,hx-tx))
       const L=hypot(hx-tx,hy-ty)
       const r=clamp(hypot(gx-tx,gy-ty)/L,.2,.83)
       c.fillStyle='#573223';c.fillRect(4,-.89,Math.max(0,L*r-7),1.78)
       if(L>26)c.fillRect(L*r+3,-.8,Math.max(0,L*(1-r)-3),1.6)
       c.fillStyle='#d59d56';c.fillRect(6,-1.25,3,2.5)
       c.fillStyle='#372031';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(4,-2.6,6,-1.15);c.lineTo(6,1.15);c.quadraticCurveTo(3,2,0,0);c.fill()
       c.restore()
    }
    garment("grip",15,7,[tx,ty],[ex,ey])
    if(entry && f>23){
      c.save();c.translate(tx,ty);c.rotate(atan2(hy-ty,hx-tx))
      const L=hypot(hx-tx,hy-ty),g=clamp(hypot(gx-tx,gy-ty),11,L-5)
      c.fillStyle='#381821';c.fillRect(8,-1.12,g-11,2.24)
      if(L>g+5)c.fillRect(g+5,-1.03,L-g-5,2.06)
      // Keep the tuft above the returning sleeve on the shaft's local axis.
      const ink=c.createLinearGradient(0,0,7,0)
      ink.addColorStop(0,'#261824');ink.addColorStop(.42,'#462a33');ink.addColorStop(1,'#be9881')
      c.fillStyle=ink;c.beginPath();c.moveTo(0,0)
      c.bezierCurveTo(2,-.25,3,-2.68,7.1,-1.33)
      c.lineTo(7.1,1.27);c.quadraticCurveTo(4,2.46,0,0);c.fill()
      c.strokeStyle='#482326';c.lineWidth=.4;c.stroke()
      c.fillStyle='#76432a';c.fillRect(7,-1.45,3.2,2.9)
      c.fillStyle='#ffd48a';c.fillRect(7,-1.4,.75,2.8);c.fillRect(9,-1.4,.75,2.8)
      c.fillStyle='#ffe9b7ab';c.fillRect(10,-.76,g-14,.34);c.restore()
    }
    c.restore()
  }
  return {paint,nib,prepare,dispose(){atlas=null;elbow=null}}
}
