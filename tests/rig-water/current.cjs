'use strict'
// Rotoscope the moving surface of the supplied recording, not the character or UI.
// Coordinates in the 800 x 450 stage, before compositing over the new actor.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {createCanvas,loadImage,ImageData}=require('@napi-rs/canvas')
const jaw=require('./jaw.cjs')
const entry=require('./entry.cjs')
const root=path.resolve(__dirname,process.env.DRAGON_SOURCE||'../../../PeiXiu-Jade/four-actions/dragon')
const ref=name=>require(path.join(root,'src',name+'.cjs'))
const bend=ref('upper-arc'),river=ref('stream'),oldActor=ref('actor'),{track,fade:s}=ref('lake')
const map=require(path.resolve(root,'ref/map.json'))
const {max,min,hypot,round,abs,ceil,floor}=Math,W=800,H=450,N=W*H
const ctx=createCanvas(W,H).getContext('2d')
const scan=async n=>{
 const tag=String(n).padStart(3,'0')
 ctx.drawImage(await loadImage(path.join(root,'work',n<90?'clean':'ref',tag+'.png')),0,0,W,H)
 return ctx.getImageData(0,0,W,H).data
}
const dst=path.resolve(__dirname,'../../peixiu/src/rig-water/art')
const qa=path.resolve(__dirname,'./output')
fs.mkdirSync(qa,{recursive:true})
// Track at the left fang, temple and chin. Restrict the head key to wet
// features in front of the portrait and keep the dark jaws fully opaque.
const skull=[[90,471,59,545,200],[96,481,68,546,205],[109,486,66,546,201],[123,494,69,550,207],[145,501,69,556,193],[162,492,79,540,213],[177,465,80,524,196],[262,499,77,551,199],[265,509,80,555,195],[270,492,73,548,159],[277,502,63,552,135],[279,447,63,548,180],[280,393,58,449,207],[286,393,55,447,213],[296,396,53,450,214],[305,409,69,451,226],[311,420,85,456,231],[318,438,108,470,238],[325,448,119,494,233],[332,456,119,497,236]]
function integral(src){
 const buf=new Float32Array(801*451)
 for(let y=0;y<H;y++){
  let v=0
  for(let x=0;x<W;x++)buf[(y+1)*801+x+1]=(v+=src[W*y+x])+buf[y*801+x+1]
 }
 return (x,y,z)=>{
  const i=max(0,x-z),j=min(W,x+z+1),a=max(0,y-z),b=min(H,y+z+1)
  return (buf[b*801+j]+buf[a*801+i]-buf[b*801+i]-buf[a*801+j])/((b-a)*(j-i))
 }
}
// Outer hook at its leftmost tangent. The lower tooth turns independently
// of the upper snout. Do not use the diagonal bank key to trim either edge.
const snouts=[
 [86,398,169,541,317],[90,480,86,544,200],[95,486,86,548,205],[109,487,90,546,202],
 [121,490,103,549,208],[129,486,111,550,207],[139,484,110,553,206],[146,491,107,555,207],
 [152,498,109,559,208],[160,505,107,564,207],[170,511,98,569,204],[177,511,96,570,205],
 [262,487,126,548,241],[265,490,116,548,219],[268,493,102,547,202],[271,496,93,551,171],
 [274,497,89,552,165],[277,497,87,553,164],[279,445,99,563,212],
 [280,392,92,461,219],[286,393,86,458,223],[293,394,79,453,223],[298,397,79,453,222],
 [302,403,80,451,220],[306,411,86,443,218],[309,418,98,441,218],[312,426,110,444,221],
 [315,432,122,456,227],[319,439,134,477,234],[324,451,140,492,233],[332,461,143,500,235]
]
let background
async function separate(n){
 if(!background)background=await Promise.all([180,184,212].map(scan))
 const rgb=await scan(n),early=n<90
 const tex=early?rgb:bend(rgb,n).clean
 const froth=early?river(n,rgb,oldActor(n,rgb)):null
 const dest=Buffer.alloc(4*N)
 const [nose,top,eye,bottom]=track(n,skull)
 const [lipX,lipY,jawX,jawY]=track(n,snouts)
 const [muzzleTop]=track(n,[[280,64],[282,57],[286,59],[291,56],[296,53],[298,49],[300,44],[303,53],[305,64],[307,65],[310,77],[312,89],[314,91],[317,104],[319,106],[322,110],[324,114],[328,116],[332,118]])
 const hit=n>=280,wind=n>=262&&n<280
 const blue=new Float32Array(N),edge=new Float32Array(N)
 for(let i=0;i<N;i++){
  const j=i*4,r=tex[j],g=tex[j+1],b=tex[j+2]
  const d=b-r,k=g-r
  blue[i]=max(s(15,36,d)*s(-3,8,k),s(39,65,d),s(12,26,k)*s(7,34,d))
  edge[i]=min(1,(abs(g-tex[j+5])+abs(g-tex[j+3201]||0)+abs(g-tex[j-3])+abs(g-tex[j-3199]||0))/46)||0
 }
 const dn=integral(blue),detail=integral(edge)
 for(let y=0;y<445;y++)for(let x=66;x<761;x++){
   const i=y*W+x,j=i*4,r=tex[j],g=tex[j+1],b=tex[j+2],d=b-r,k=g-r
   const local=dn(x,y,4),wide=dn(x,y,12),fine=detail(x,y,5)
   const white=s(168,222,g)*s(-10,6,d)*s(-11,3,k)
   const wet=max(blue[i],white,s(6,18,d)*s(-5,5,k)*s(92,149,b))
   const bright=max(wet,white,edge[i]*s(1,12,d))
   let v=0
   if(early){
     // A thin thread emerges from the brush. The head traverses the
     // shoulder plane only after the brush has released it.
     const z=n>=63?s(303+.41*(x-180),355+.41*(x-180),y)*s(480,400,x):s(317,372,y)*s(467,342,x)
     v=froth[i]/255*(1-z)
     if(x>552&&y>90)v=max(v,max(wet,white)*s(.05,.31,wide)*s(540,597,x))
     if(n>=63&&x>112&&x<390&&y<272)v=max(v,s(.24,.65,local)*s(11,38,d)*s(65,110,b))
     if(n>=63&&x>183&&x<558&&y>220){
       const mid=260+(n-63)*3+.11*(x-319)
       const centre=s(81,44,abs(y-mid))
       v=max(v,centre*max(s(.28,.72,local),wet*s(.06,.37,wide))*s(-1,21,d)*s(-14,1,k))
     }
     if(n>=63&&y<170&&x<525)v=max(v,s(13,41,d)*s(-6,7,k)*s(49,141,b)*s(.01,.16,wide))
     if(n<=62&&x<520&&y>281)v*=s(338,292,y)
     if(n>=57&&n<=62&&x>308&&x<410&&y>174&&y<266)v*=s(13,32,d)*s(-3,11,k)
     if(n>=63&&y>216&&x>215&&x<519)v*=max(s(5,28,d),white)*s(-9,6,k)
     if(n>=83&&x>432&&x<589&&y>136&&y<337){
       const cheek=s(429,469,x)*s(585,540,x)
       v=max(v,cheek*max(s(.11,.46,local),s(.04,.22,wide)*max(white,wet,edge[i]*s(10,24,d))))
     }
     if(n>=63&&x<148&&y>160)v*=max(s(8,35,k),s(131,190,b))
     v*=max(s(.025,.30,fine),s(20,47,d),s(.055,.5,local),s(205,235,g))
   }else{
     // The colour and microcontrast keys operate inside separate moving
     // envelopes. Sharp ivory and lavender filaments survive on the crest.
     const th=hit?157:wind?184:170
     const turnY=hit?106:wind?147:122
     const topY=(hit?9:wind?5:32)+.00225*(x-387)**2
     const rim=s(topY+46,topY+9,y)
     const side=s(309,205,x)*s(th+32,th-18,y)
     const bodyEdge=s(394,323,x)*s(165,138,y)
     const topMask=max(side,rim,bodyEdge*s(302,243,x))
     const texture=max(s(.07,.32,fine),s(38,64,d),s(205,235,g))
     const turn=max(blue[i],s(15,33,d)*s(15,35,b-g),white,edge[i]*s(1,13,d))
     const keep=max(s(.08,.55,local)*s(.08,.50,wide),s(.35,.72,local)*s(-3,12,d),turn*s(.025,.29,wide),turn*texture)
     const boundary=s(87,137,x)*s(564,482,x)*s(th+38,th-7,y)
     v=max(v,boundary*topMask*max(keep*texture,turn*s(.14,.47,local)))
     // Rising filaments outside the left bank, including the lavender lip.
     if(x<307&&y<213){
       const z=s(315,221,x)*s(188,135,y)*s(80,136,x)*s(turnY+92,turnY+31,y)
       v=max(v,z*max(white,edge[i]*s(.035,.28,fine),s(.05,.35,local)*s(.19,.54,wide))*s(-11,7,d))
       if(x>133&&y<181)v=max(v,s(133,144,x)*s(307,276,x)*s(181,154,y)*s(.23,.50,local)*s(.16,.46,wide)*s(.12,.31,fine)*s(-15,7,d))
     }
     // Sky colour can be as blue as the water. Exclude the captured cap
     // and the dry strip below the upper arc, even during the high cast.
     const dry=s(306,353,x)*s(nose+18,nose-16,x)
     const yHair=(hit?20:wind?18:n<103?42:39)-s(129,157,n)*s(181,168,n)*11
     v*=1-dry*s(yHair-4,yHair+12,y)*(1-s(39,59,d)*s(-9,6,k)*s(93,157,b))
     if(x>260&&x<381&&y>64)v*=max(s(332,261,x),s(102,62,y),s(42,64,d))
     // Track the brow in the original exposure. The jaws make a near
     // silhouette over the old actor, so narrow the matte at the lip.
     if(x>nose-63&&x<686&&y<bottom+33){
       const ly=y-top
       const left=nose+max(0,min(41,(ly-25)*.74))
       const z=s(left-11,left+3,x)*s(bottom+18,bottom-7,y)*s(eye+163,eye+105,x)
       const near=max(s(.03,.46,local)*s(.10,.43,wide),s(.08,.53,wide)*wet,wet*texture)
       const foil=max(white,edge[i]*s(-5,11,d),s(14,43,d))
       let mask=max(near,s(.05,.3,wide)*foil)
       mask*=max(texture,s(.1,.58,local),white)
       if(hit&&x<nose+32&&y>top-16){
         const dx=x-nose
         const lip=s(-1.5,2,dx)*s(-3,1,ly-(dx<16?17-dx:0))*s(39,28,ly)
         mask=max(lip*s(3,26,d),mask*max(s(3,26,d)*s(0,10,k),s(17,32,dx)))
       }
       v=max(v,z*mask)
       // Crown rotates into the upper arc at the nape.
       const cran=s(nose-47,nose+2,x)*s(top+28,top+4,y)*s(658,603,x)
       v=max(v,cran*max(keep*s(.09,.34,fine),s(.38,.73,local)*s(-1,16,d)*max(texture,s(.1,.42,fine))))
     }
     // The lower jet crosses in front of the torso, narrows at the left
     // shoulder and meets the bank on the right. Work in camera space.
     const u=x-355
     const mid=216+.225*u+.00145*max(u-139,0)**2+(wind?27:hit?11:0)
     const span=abs(y-mid)
     const coast=s(175,224,x)*s(mid+83,mid+42,y)*s(mid-86,mid-47,y)
     const right=s(542,637,x)*s(164,250,y)*s(754,679,x)*s(429,395,y)
     const gate=max(coast,right,s(265,175,x)*s(106,167,x)*s(102,155,y)*s(221,wind?200:167,y))
     if(gate>0){
      const core=s(.20,.70,local)*s(.09,.55,wide)
      const line=max(s(4,19,d)*s(-6,5,k),white,blue[i])
      let cov=max(core,s(.12,.43,local)*max(line,edge[i]*s(-2,11,d)),line*s(.015,.16,wide),line*edge[i]*s(.08,.31,fine))
      if(x>265&&x<556)cov*=max(s(3,18,d)*s(-10,1,k),white*s(.24,.6,local),core*s(.34,.8,wide))
      v=max(v,gate*cov)
     }
     if(x>243&&x<440&&y>130&&y<204)v*=max(s(.08,.32,wide),s(21,38,k)*s(.01,.07,local))
     if(x>320&&x<434&&y>132&&y<210)v*=max(s(.06,.27,wide),s(18,42,k)*s(.03,.2,local))
     if(x>270&&x<570&&y>134&&y<306){
       const key=max(s(3,28,k)*s(9,42,d),s(195,237,g)*s(-11,5,k)*s(.12,.4,local))
       v*=max(key,s(.09,.38,local)*s(.12,.38,wide))
     }
     // A second key measures against the empty valley during the cast.
     // Keep low-contrast pixels inside the wave, suppress dry sky elsewhere.
     if(y<178||x<173||x>530){
      let dist=255
      for(const a of background)dist=min(dist,max(abs(a[j]-r),abs(a[j+1]-g),abs(a[j+2]-b)))
      v*=max(s(7,27,dist),s(.11,.35,fine)*s(.05,.4,local))
      if(y<74&&x>220&&x<500)v*=max(s(.049,.21,fine),s(54,81,d),s(21,44,k))
     }
     if(y>100&&x<180)v*=s(87,145,b)
     if(y<60&&x<344)v*=max(s(.085,.24,fine),s(49,74,d))
     if(y<134&&x<260&&x>127&&y>40)v=max(v,s(.35,.65,wide)*s(.13,.32,fine)*s(9,23,d))
     if(x>128&&x<200&&y>117&&y<192)v=max(v,edge[i]*s(6,23,d)*s(.01,.18,wide)*s(96,159,b))
     if(x<166&&y>144)v*=max(s(3,23,k),s(145,195,b))
     if(x>560&&y>147)v*=max(s(10,27,d),s(4,17,k),s(165,213,b)*s(.16,.4,fine))
   }
   if(x>505&&y>322){
     const coast=s(511,625,x)*s(323,393,y)*s(759,684,x)
     const wash=max(s(3,21,k)*s(15,39,d),white*s(.11,.42,wide))
     v=max(v,coast*wash*s(.02,.21,wide))
   }
   if(!early&&x>100&&x<242&&y<170)v=max(v,s(.27,.60,wide)*s(.17,.36,fine)*s(110,179,b))
   const petal=s(12,37,r-g)*s(0,32,r-b)
   v*=1-petal
   if(!early&&x>170&&y>135&&x<674&&y<345)v=max(v,petal*s(.25,.57,wide)*s(119,171,r))
   if(!early&&x>249&&x<558&&y>154&&y<298){
     // A diagonal crest can cross a single chroma macroblock. Measure
     // luminance variation along the grain before accepting the edge.
     const along=.25*(dn(x-5,y-2,3)+dn(x+5,y+2,3))+.5*local
     const opacity=s(.04,.40,along)
     const support=max(s(.14,.54,wide),s(.18,.56,fine))
     const channel=216+.225*(x-355)+(wind?27:hit?11:0)
     const strand=s(channel+65,channel+33,y)*s(249,271,x)*s(558,534,x)*s(298,281,y)
     v=max(v*(.34+.66*max(opacity,edge[i]*support)),strand*opacity*support*max(wet,s(-1,17,d)*s(4,15,k)))
   }
   // The second wave belongs in the shin pass. Discard the strip of
   // original white robe and spray below the near coil, not the coil.
   if(!early&&x>178&&x<470&&y>204){
     const floor=216+.225*(x-355)+(wind?27:hit?11:0)
     v*=1-s(178,247,x)*s(470,391,x)*s(floor+43,floor+68,y)
   }
   if(n===86&&x>=441&&x<501&&y>234&&y<299){
     const band=s(440,456,x)*s(501,485,x)*s(234,254,y)*s(299,286,y)
     const q=4*(x+round(227+(y-234)*.47)*W)
     v=max(v,band)
     for(let a=0;a<3;a++)tex[j+a]+=band*(rgb[q+a]-tex[j+a])
   }
   v*=1-s(83,25,b)*s(19,1,d)
   v*=s(69,101,x)*s(760,722,x)*s(446,404,y)
   v*=1-s(627,679,x)*s(93,58,y)
   if(n>=86&&x>lipX-30&&x<jawX+46&&y>lipY-60&&y<jawY+15){
     const dx=x-lipX,dy=y-lipY
     // Keep the hooked profile in the captured pixels, including the
     // low-luminance tip that falls outside the old water-colour key.
     const hook=s(-20,-8,dx)*s(99,72,dx)*s(-50,-25,dy)*s(57,33,dy)
     const chin=s(44,18,abs(x-jawX))*s(jawY+14,jawY-2,y)*s(jawY-75,jawY-41,y)
     const dark=s(183,124,r)*s(34,73,b)*max(s(5,23,d)*s(-12,4,k),s(24,49,d))
     const cold=max(dark,s(11,39,d)*s(-7,4,k),white*s(.1,.43,local))
     const edgeKey=hit?max(s(8,30,d)*s(-5,9,k),s(31,51,d)*s(50,93,b)):cold
     const throat=s(13,29,dx)*s(102,75,dx)*s(35,54,dy)*s(101,64,dy)
     const depth=max(hook,chin,throat)
     if(hit&&dx<48&&dy<0){
       // A dark hair ornament in the recording moves behind the nose.
       // Do not attach it to the surface when the dragon lunges.
       const above=s(-12,-26,dy)*s(50,29,dx)
       v*=1-above*(1-s(.14,.54,local)*s(-5,8,k))
     }
     // A very narrow curved tooth is brown against the warm reflected
     // light. In this corridor the outside edge is clearer in luminance.
     const lower=s(0,9,dy)*s(30,20,dy)
     const angle=hit?.008:wind&&n>=269&&n<279?.055:.028
     const tangent=angle*max(0,dy)**2
     const cusp=s(-5,-1,dx-tangent)*s(12,4,dx-tangent)*lower
     const tooth=hit?max(s(134,76,r)*s(-10,9,d)*s(-16,-4,k),s(18,41,d)*s(-5,9,k))
                    :s(181,109,r)*s(-15,1,d)*s(-36,-8,k)
     const enamel=s(2,17,d)*s(-13,2,k)*s(161,88,r)
     const core=s(19,42,d)*s(-15,1,k)*s(114,167,b)
     const toothLine=s(6,1,abs(dx-tangent-1.1))*s(29,18,dy)*s(0,8,dy)
     v=max(v,depth*edgeKey,cusp*tooth,hook*enamel*s(-6,0,dx)*s(-22,-6,dy),core*throat,
       toothLine*s(150,75,r)*s(-24,-5,k)*s(-12,6,d))
     if(hit&&n<=311&&dx<34&&dy<-22){
       v*=1-s(-22,-38,dy)*s(34,24,dx)*(1-s(.22,.60,local))
     }
     // An isolated petal against the dark muzzle must not punch a hole.
     if(hook>.5&&petal>.01&&wide>.27&&local>.14&&x>=lipX-3&&dy>-28&&dy<7){
       let weight=0,red=0,green=0,blueSum=0
       for(let side=-7;side<=7;side++)for(let row=-7;row<=7;row++){
         const p=j+4*(side+800*row)
         if(rgb[p+1]-rgb[p]<4||rgb[p+2]-rgb[p]<23||rgb[p]>121)continue
         const a=1/(1+row*row+side*side)
         weight+=a;red+=rgb[p]*a;green+=rgb[p+1]*a;blueSum+=rgb[p+2]*a
       }
       if(weight>1.1){
         const a=petal*s(1.1,2,weight)
         tex[j]+=a*(red/weight-r);tex[j+1]+=a*(green/weight-g);tex[j+2]+=a*(blueSum/weight-b)
         v=max(v,a)
       }
     }
   }
   // The original hairpin pokes through the skyline above the cap.
   // Suppress only the dark, isolated tip under the moving upper bank.
   if(n>=90&&n<=177&&y<58&&abs(x-395)<14){
     const start=37+4*s(109,90,n)
     const pin=s(14,6,abs(x-395))*s(start-4,start+1,y)*s(58,48,y)
     v*=1-pin*max(s(177,127,g),s(39,24,d))*(1-s(.46,.74,local))
   }
   if(hit&&x>359&&x<455&&y<93){
     const sky=s(359,378,x)*s(455,428,x)*s(muzzleTop,muzzleTop-4,y)*s(16,34,y)
     v*=1-sky
   }
   const a=round(255*s(.095,.9,v))
   if(a>2){dest[j]=tex[j];dest[j+1]=tex[j+1];dest[j+2]=tex[j+2];dest[j+3]=a}
   // Carry the submerged tip underneath the bank, limiting coverage
   // to its own moving rim rather than a horizontal crop through the tip.
   if(!early&&x>495&&y>377){
     const trail=s(501,605,x)*s(754,676,x)*s(377,421,y)
     const force=s(16,41,d)*s(-3,8,k)*s(.03,.3,wide)*s(444,416,y)
     if(trail*force*255>a){dest[j]=r;dest[j+1]=g;dest[j+2]=b;dest[j+3]=round(255*trail*force)}
   }
 }
 // Fill narrow occlusions using bracketing samples on the same strand.
 // Each donor is from the current exposure. No spatially fixed patches.
 const clean=Buffer.from(dest)
 function bridge(x,y,span,dy){
   const stride=dy?3200:4,p=(x+y*W)*4
   if(dest[p+3]>193)return
   let a=1,b=1
   while(a<span&&!(dest[p+3-a*stride]>212))a++
   while(b<span&&!(dest[p+3+b*stride]>212))b++
   if(a+b>=span)return
   const l=p-a*stride,h=p+b*stride
   const alpha=s(span,span*.61,a+b)
   const mix=alpha*(1-dest[p+3]/255)
   for(let i=0;i<3;i++){
     const color=(dest[l+i]*b+dest[h+i]*a)/(a+b)
     clean[p+i]=round(color*mix+dest[p+i]*(1-mix))
   }
   clean[p+3]=max(clean[p+3],round(alpha*235))
 }
 for(let y=6;y<375;y++)for(let x=109;x<722;x++){
   if(n===86&&x>=442&&x<506&&y>228&&y<301)bridge(x,y,29,true)
   else if(y<167&&x<258&&dn(x,y,6)>.26)bridge(x,y,10,false)
   else if(y>140&&x<682&&dn(x,y,6)>.35)bridge(x,y,8,true)
 }
 if(n<86)entry(n,rgb,clean,n===57?await scan(56):n>=66&&n<=72?await scan(73):null)
 else jaw(n,tex,clean,track,s)
 // Smooth at subpixel coverage only. Keep the RGB of the exposed water
 // intact. This cuts the square fringes inherited from 4:2:0 video.
 const out=Buffer.from(clean)
 for(let y=1;y<446;y++)for(let x=75;x<754;x++){
   const j=(x+y*W)*4,mid=clean[j+3]
   let a=0,m=0,b=0,g=0,r=0
   for(let i=j-3200;i<=j+3200;i+=3200)for(let u=i-4;u<=i+4;u+=4){
     const w=(1+(i===j))*(1+(u===i))*clean[u+3]
     a+=w;r+=w*clean[u];g+=w*clean[u+1];b+=w*clean[u+2]
   }
   if(!a||a===4080)continue
   const v=a/4080
   const mix=mid/255
   out[j+3]=round(255*s(.068,.94,v))
   out[j]=round(mix*clean[j]+(1-mix)*r/a)
   out[j+1]=round(mix*clean[j+1]+(1-mix)*g/a)
   out[j+2]=round(mix*clean[j+2]+(1-mix)*b/a)
 }
 return register(out,n)
}
// Resolve three original camera cuts and a loop on the water pass alone.
// The jaw, eye, high bank and the waist jet recover at different depths.
// Unlike a film dissolve, a single jaw is visible throughout the recovery.
function register(src,n){
 const loop=s(154,177,n)*s(178,177,n)
 const load=s(261,262,n)*s(269,262,n)
 const swing=s(274,279,n)*s(280,279,n)
 const surge=s(279,280,n)*s(325,312,n)
 const release=s(318,333,n)
 if(!max(loop,load,swing,surge,release))return src
 const out=Buffer.alloc(src.length)
 // Below the current's registration envelope, carry only this untouched
 // bank. The transformed area starts clear, including disoccluded pixels.
 src.copy(out,422*W*4,422*W*4)
 for(let y=0;y<422;y++){
   // Fade at the waterline so the submerged end never drifts.
   const bank=s(422,285,y),top=s(272,126,y)
   for(let x=83;x<758;x++){
     const hi=s(324,463,x)*s(256,187,y),neck=s(72,186,y)*hi
     const left=s(333,218,x),turn=s(70,191,x)
     const middle=s(103,372,x)*s(751,544,x)
     let dx=loop*(-23*hi-17*neck+7*left*top)+release*(32*hi+10*neck+5*middle)
     let dy=loop*(12*left*turn+4*hi+9*neck-5*middle*(1-top))
     dx+=load*5*hi-swing*12*hi+surge*20*hi
     dy-=load*(19*turn+8*hi)-surge*(10*middle*(1-top)*s(287,280,n))
     dy-=release*(12*turn+27*middle+13*hi)
     const u=x-bank*dx,v=y-bank*dy*(dy>0?s(0,44,y):.20+.80*s(0,106,y))
     if(v<0||v>448)continue
     const l=floor(u),t=floor(v),a=u-l,b=v-t
     const p=4*(l+800*t),q=4*(x+800*y)
     const w0=(1-a)*(1-b)*src[p+3],w1=a*(1-b)*src[p+7],w2=(1-a)*b*src[p+3203],w3=a*b*src[p+3207]
     const alpha=w0+w1+w2+w3
     if(alpha<1)continue
     for(let k=0;k<3;k++)out[q+k]=round((src[p+k]*w0+src[p+4+k]*w1+src[p+3200+k]*w2+src[p+3204+k]*w3)/alpha)
     out[q+3]=round(alpha)
   }
 }
 return out
}
async function diagnostic(ns){
 for(const n of ns){
   const matte=await separate(n)
   const c=createCanvas(W,H).getContext('2d')
   c.putImageData(new ImageData(new Uint8ClampedArray(matte.buffer,matte.byteOffset,matte.length),W,H),0,0)
   c.globalCompositeOperation='destination-over';c.fillStyle='#3b2930';c.fillRect(0,0,800,450)
   fs.writeFileSync(qa+'/raw'+n+'.png',c.canvas.toBuffer('image/png'))
 }
}
module.exports={separate,diagnostic,map,qa,dst}
if(require.main===module)diagnostic(process.argv.slice(2).map(Number)).catch(e=>{console.error(e);process.exitCode=1})
