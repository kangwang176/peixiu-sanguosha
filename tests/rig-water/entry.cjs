'use strict'
// The opening shot crosses the robe once, then rises behind the brush.
// All registration and masks use the native 800 × 450 capture coordinates.
const {min,max,abs,floor,round,sin,cos,hypot}=Math
const S=(a,b,t)=>{const z=max(0,min(1,(t-a)/(b-a)));return z*z*(3-2*z)}
const idx=(x,y)=>4*(800*y+x)
function sample(p,x,y){
 const i=floor(x),j=floor(y),u=x-i,v=y-j,k=idx(i,j)
 const color=d=>(1-v)*(p[k+d]*(1-u)+p[k+4+d]*u)+v*(p[k+3200+d]*(1-u)+p[k+3204+d]*u)
 return [color(0),color(1),color(2)]
}
function mix(p,j,c,w){
 if(w<=0)return
 const a=p[j+3]/255,z=w+(1-w)*a
 for(let q=0;q<3;q++)p[j+q]=round((p[j+q]*a*(1-w)+c[q]*w)/z)
 p[j+3]=round(255*z)
}
function curve(points,x){
 let i=2
 while(i<points.length-2&&x>points[i])i+=2
 const t=min(1,max(0,(x-points[i-2])/(points[i]-points[i-2])))
 return (1-t)*points[i-1]+t*points[i+1]
}
// Track both banks of the lower stream, including the dip at the belt.
// Carry a textured sample along the tangent into the area hidden by the old actor.
const banks={
 57:[[307,226,336,220,365,214,406,198,440,194],[310,243,340,249,375,273,405,258,437,242]],
 58:[[298,205,340,211,377,213,402,208,434,196],[298,251,344,268,365,268,393,259,414,240,449,228]],
 59:[[298,210,334,219,359,221,384,219,416,208,440,199],[298,261,355,266,402,256,440,243]],
 60:[[298,215,331,223,361,226,396,221,434,207],[298,269,350,271,397,261,438,250]],
 62:[[298,223,342,235,375,232,411,221,441,218],[298,279,340,280,391,271,435,258]]
}
// Anchor point on the unoccluded snout, angle relative to frame 73,
// followed by the upper and lower intersections with the old wrist.
const crossing={
 66:[324,16,-.53,342,19,325,91],
 67:[355,22,-.42,339,21,319,95],
 68:[371,24,-.30,338,24,319,96],
 69:[371,24,-.30,338,24,319,96],
 70:[394,27,-.22,338,24,317,100],
 71:[412,34,-.16,335,33,316,103],
 72:[431,42,-.08,331,29,312,107],
 73:[444,50,0,274,46,296,125],
 74:[444,54,0,258,62,281,121]
}
module.exports=function entry(n,rgb,clean,donor=null){
 if(n<54||n>85)return
 if(n>=57&&n<=62){
   const [hi,lo]=banks[n===61?60:n]
   for(let x=294;x<=438;x++){
     const a=curve(hi,x),b=curve(lo,x)
     for(let y=183;y<298;y++){
       const j=idx(x,y),t=(y-a+1.7*sin(x*.12)+1.3*sin(x*.21+y*.08))/(b-a)
       let support=S(300,323,x)*S(434,411,x)*S(-.03,.105,t)*S(1.02,.86,t)
       // The far bank gradually reappears as the tail clears the old chest.
       support*=max(1-clean[j+3]/255,S(309,339,x)*S(429,400,x)*.90)
       if(support>0){
         const tick=n===61?60:n
         const u=423+(x-294)*.85+(tick-58)*6
         const v=(n===57?201:n===58?196:n===59?203:n===62?222:210)+t*38-4*sin((x-293)*.023)+1.5*sin(t*7+x*.031+tick)
         mix(clean,j,sample(rgb,u,v),support)
       }
     }
   }
   if(n===57&&donor){
     // The whole near fang disappears behind the original sleeve for one
     // exposure. Reproject the adjacent unobstructed profile at its new angle.
     for(let x=312;x<435;x++){
       const top=curve([312,229,319,220,330,213,364,209,393,206,430,200],x)
       const bottom=curve([312,230,319,244,327,248,334,244,340,248,344,268,361,292,371,277,403,259,433,252],x)
       for(let y=198;y<=297;y++){
         const w=S(top-2,top+3,y)*S(bottom+1,bottom-3,y)*S(313,320,x)*S(435,409,x)
         if(!w)continue
         const c=sample(donor,429.5+(x-317)*.88+(y-221)*.009,189+(y-220)*1.035+.088*(x-317))
         mix(clean,idx(x,y),c,w*max(S(5,23,c[2]-c[0]),S(212,235,c[1])))
       }
     }
   }
 }
 if(crossing[n]){
   const [nx,ny,angle,u,y0,v,y1]=crossing[n]
   const ca=cos(angle),sa=sin(angle)
   for(let y=0;y<140;y++){
     const center=u+(v-u)*(y-y0)/(y1-y0)
     for(let x=224;x<=383;x++){
       const j=idx(x,y),d=abs(x-center)
       if(d>29)continue
       const dx=x-nx,dy=y-ny
       const sx=444+dx*ca+dy*sa,sy=50+dy*ca-dx*sa
       const radius=17+6*S(y1-45,y1,y)
       const w=S(radius+5,radius-5,d)*S(y1+15,y1-3,y)
       if(!w)continue
       const neck=n>=73
       const l=neck?(n===73?58:76)-(x-u)*.38:curve([286,62,302,30,314,17,332,25,351,43,374,47,424,47,444,51],sx)
       const r=neck?(n===73?123:128)-(x-u)*.25:curve([284,118,313,107,335,102,358,100,383,103,405,110,434,113,446,106],sx)
       const row=neck?y:sy
       let strength=w*S(l-3,l+3,row)*S(r+1,r-5,row)
       if(!strength)continue
       let col
       if(!neck&&donor){
         col=sample(donor,sx,sy)
         if(sx>386&&sy>69&&sy<100&&col[1]<164)col=sample(donor,sx-24,sy-2)
         const solid=S(l,l+6,sy)*S(r-3,r-10,sy)*S(444,432,sx)*S(295,304,sx)
         strength*=max(solid,S(1,21,col[2]-col[0]),S(195,237,col[1]))
         if(n===66){
           const limit=curve([14,326,22,333,33,328,43,320,53,316,59,328,68,348],y)
           strength*=S(limit+2,limit-2,x)
         }
       }else{
         const shift=neck?-41:34
         col=sample(rgb,x+shift,y+(neck?22:-3)+2*sin(.17*x+.12*y))
         strength*=max(S(-2,17,col[2]-col[0]),S(l+3,l+12,row)*S(r-4,r-11,row))
       }
       mix(clean,j,col,strength*max(1-clean[j+3]/255,S(17,8,d)))
     }
   }
 }
 if(n===65){
   for(let y=0;y<57;y++)for(let x=265;x<352;x++){
     const edge=curve([265,32,275,39,284,50,309,55,335,61],x)
     const j=idx(x,y)
     clean[j+3]=round(clean[j+3]*S(edge-4,edge+1,y))
   }
 }
 if(n>=58&&n<=62){
   // Golden reflections from the mountain are outside the passing jaw.
   for(let y=130;y<338;y++)for(let x=95;x<309;x++){
     const j=idx(x,y),r=rgb[j],g=rgb[j+1],b=rgb[j+2]
     const warm=S(0,23,r-b)*S(-12,12,g-b)
     clean[j+3]=round(clean[j+3]*(1-warm))
   }
 }
 // Preserve the light inner rim of the side view without filling the
 // mouth with sky. Its lower edge passes behind the old hairpin.
 if(n>=65&&n<=75){
   const k={65:[288,318,71,62],66:[309,349,76,65],67:[319,360,73,68],68:[332,387,73,78],69:[332,387,73,78],70:[339,405,76,81],71:[351,417,79,88],72:[362,433,85,95],73:[366,440,88,99],74:[369,442,89,100],75:[392,462,91,103]}[n]
   const [x0,x1,y0,y1]=k
   for(let x=x0;x<=x1;x++){
     const t=(x-x0)/(x1-x0),mid=y0+(y1-y0)*t
     for(let y=round(mid)-12;y<=round(mid)+17;y++){
       const j=idx(x,y),r=rgb[j],g=rgb[j+1],b=rgb[j+2]
       const w=S(-11,-3,y-mid)*S(17,10,y-mid)*S(0,.16,t)*S(1,.89,t)
       const cold=max(S(8,28,b-r)*S(-5,11,g-r),S(208,237,g)*S(-6,6,b-r))
       if(cold>.08)mix(clean,j,[r,g,b],w*cold)
       else if(n>=70&&n<=74&&x>375&&x<410&&clean[j+3]<193){
         const col=sample(rgb,x+20,y+2)
         mix(clean,j,col,w*S(6,24,col[2]-col[0]))
       }
     }
   }
 }
 // The tangent of the left elbow turns violet and white. It loses
 // saturation against the tower even though its edge is continuous.
 if(n>=83&&n<=85){
   const outer=n===83?[143,177,165,162,186,150,216,147,234,151,254,171]:
     [143,157,159,143,175,140,198,144,214,149,231,162]
   const inner=n===83?[143,217,165,197,188,177,205,172,226,171,248,179]:
     [143,196,162,182,180,172,201,168,221,171,235,182]
   for(let y=139;y<247;y++){
     const l=curve(outer,y),r=curve(inner,y)
     for(let x=floor(l)-4;x<r+4;x++){
       const j=idx(x,y),a=rgb[j],b=rgb[j+1],c=rgb[j+2]
       const w=S(l-3,l+3,x)*S(r+3,r-3,x)*S(139,155,y)*S(245,222,y)
       const key=max(S(7,26,c-a),S(192,224,b)*S(-7,5,c-a))
       mix(clean,j,[a,b,c],w*max(key,S(l+1,l+5,x)*S(r-1,r-5,x)))
     }
   }
 }
 // Small voids such as a petal over the temple or the tip of the old
 // hairpin interrupt a single fully surrounded filament. Sample the
 // closest opaque colour on every side without crossing an open edge.
 if(n<57)return
 const original=Buffer.from(clean)
 function close(x0,x1,y0,y1,d){
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const j=idx(x,y)
   if(original[j+3]>=192)continue
   let r=0,g=0,b=0,w=0,count=0
   for(const stride of [-3200,3200,-4,4,-3196,3196,-3204,3204]){
     for(let t=1;t<=d;t++){
       const k=j+stride*t
       if(original[k+3]<218)continue
       const a=1/(t*t)
       r+=a*original[k];g+=a*original[k+1];b+=a*original[k+2];w+=a;count++
       break
     }
   }
   if(count>=7)mix(clean,j,[r/w,g/w,b/w],count===8?1:.86)
 }
 }
 if(n<=62)close(140,436,180,310,13)
 else{
   if(n<=74)close(148,436,10,134,11)
   close(128,258,146,308,9)
   close(206,573,244,376,11)
 }
}
