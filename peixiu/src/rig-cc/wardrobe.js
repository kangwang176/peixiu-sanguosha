function bindWardrobe(bits,make,bind,poses,keys){
 const parts=new WeakMap(),assets={}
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
   for(const kind of ['cap','grip','rear'])for(const stamp of poses[kind]){
     const tex=bits['pose-'+stamp[1]+'.webp']
     if(!parts.has(tex))parts.set(tex,[])
     parts.get(tex).push({kind,stamp})
   }
 }
 assets.finishCloth=canvas=>{
   const ctx=canvas.getContext('2d',{willReadFrequently:true})

   for(const kind of ['silk0','silk1','silk2','silk3','silk4','silk5','chest','rear','face','reverse'])grade(ctx,binding[kind],kind)
 }
 // Cache individual pose rectangles on demand. The upstream drawTile handles
 // reduced bitmap dimensions before grading, so UVs always use native units.
 const draw=bits.drawTile||((c,img,...args)=>c.drawImage(img,...args))
 assets.drawTile=(ctx,img,l,t,w,h,X,Y,W,H)=>{
   const item=parts.get(img)?.find(({stamp:k})=>t===k[3]&&l>=k[2]-.01&&l<k[2]+k[4]-.01)
   if(!item)return draw(ctx,img,l,t,w,h,X,Y,W,H)
   const {kind,stamp}=item,[,,x,y,width,height]=stamp
   if(!item.canvas){
     const canvas=make(width,height)
     const c=canvas.getContext('2d',{willReadFrequently:true})
     draw(c,img,x,y,width,height,0,0,width,height)
     grade(c,[0,0,width,height,0,0,1],kind,stamp)
     item.canvas=canvas
   }
   ctx.drawImage(item.canvas,l-x,t-y,w,h,X,Y,W,H)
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
 function drape(c,f,x,y,s,lean,bones,front){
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
       return [i+wrap+.21*lean*h+u*(vx-gust*(side>0?.5:.9)),
          j+u*(vy-.54*gust)+.004*i*lean]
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
 function lowerBody(c,f,x,y,s,lean){
   const legs=bare.solve(f,x,y,s,lean)
   drape(c,f,x,y,s,lean,legs,false)
   bare(c,f,x,y,s,lean,legs)
   drape(c,f,x,y,s,lean,legs,true)
 }
 lowerBody.solve=bare.solve
 assets.legs=lowerBody
 return assets
}
