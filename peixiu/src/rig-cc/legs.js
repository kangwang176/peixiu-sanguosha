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
