'use strict'
// Points on the lower fang in the original, unregistered exposures. The
// chin pivots with the tongue, independently of the forehead. Coordinates
// after the angle are on the cheek where the outer fin meets the jaw.
// Split the cuts explicitly. The tracking spline must never cross a cut.
const rest=[
 [90,535,185,.03,580,112],[92,538,179,.03,580,109],[93,540,172,.02,579,103],
 [94,541,184,.02,581,112],[95,541,174,.02,579,104],[96,541,179,.02,581,106],
 [97,542,184,.02,582,111],[98,541,172,.01,580,104],[99,542,183,.01,581,110],
 [100,542,183,.01,581,110],[101,542,174,.01,581,102],[102,545,183,.01,582,109],
 [103,544,177,.01,580,105],[104,543,173,.01,580,103],[105,543,183,0,583,110],
 [108,543,184,0,583,109],[109,546,184,0,584,109],[110,553,183,-.04,587,110],
 [111,553,183,-.04,587,110],[112,559,181,-.08,591,110],[113,562,181,-.1,592,110],
 [115,565,182,-.12,592,110],[117,561,183,-.11,590,111],[121,555,185,-.07,587,115],
 [127,548,188,.01,584,118],[133,545,190,.04,585,117],[139,547,187,.04,586,114],
 [146,552,182,.02,590,110],[152,560,180,-.03,596,105],[158,569,176,-.07,600,99],
 [164,578,172,-.12,603,95],[170,583,169,-.15,604,93],[177,583,169,-.15,604,93]
]
const rear=[
 [262,557,211,-.11,589,134],[263,562,200,-.13,592,124],[265,565,189,-.12,593,112],
 [266,566,179,-.12,593,105],[267,566,168,-.1,593,97],[268,565,157,-.1,591,88],
 [270,560,137,-.09,590,74],[271,557,128,-.09,588,71],[273,555,119,-.08,584,67],
 [274,555,117,-.09,583,65],[276,573,119,-.31,586,62],[277,573,119,-.31,586,62]
]
const attack=[
 [280,475,216,.10,523,131],[282,474,216,.12,523,130],[286,469,218,.16,521,132],
 [289,461,218,.22,520,131],[293,450,216,.31,516,135],[295,444,214,.37,512,134],
 [298,437,211,.43,508,137],[302,435,212,.49,506,142],[305,428,206,.55,501,144],
 [307,427,206,.59,499,144],[309,431,201,.61,499,146],[311,439,204,.61,502,149],
 [312,443,208,.59,503,151],[314,448,208,.57,507,155],[315,451,211,.55,511,159],
 [317,459,219,.50,517,164],[319,466,220,.46,521,167],[321,477,224,.39,527,169],
 [322,479,225,.38,529,171],[324,486,227,.34,533,171],[326,493,228,.30,537,172],
 [328,499,230,.25,541,172],[330,505,232,.21,544,173],[332,509,233,.17,548,174]
]
// Keep the dark cheek, gold crescent and the thin barb as one contour.
// This is a coverage pass over the supplied frame, no replacement artwork.
function jaw(n,tex,clean,track,s){
 const [x,y,turn,earX,earY]=n===86?[464,313,.12,535,215]:
  n===279?[569,167,-.49,581,94]:track(n,n<262?rest:n<280?rear:attack)
 const {min,max,abs,cos,sin,round}=Math
 const k=n===86?1.51:n>=280?1.21:1,cs=cos(turn),sn=sin(turn)
 const px=(a,b)=>x+k*(cs*a-sn*b),py=(a,b)=>y+k*(sn*a+cs*b)
 const ex=px(17,-17),ey=py(17,-17)
 const raised=n>=270&&n<=279
 for(let j=max(0,Math.floor(earY-27));j<y+27*k;j++){
   const v=min(1,max(0,(ey-j)/(ey-earY)))
   // The tip of the rear fin curves down into the throat.
   const rim=ex+(earX-ex)*v-6*k*v*(1-v)*4
   for(let i=Math.floor(min(x,earX)-38*k);i<=max(earX+58,x+44*k);i++){
     const p=4*(i+j*800),r=tex[p],g=tex[p+1],b=tex[p+2]
     const u=((i-x)*cs+(j-y)*sn)/k,h=((j-y)*cs-(i-x)*sn)/k
     const dark=s(188,104,r)*s(18,57,b)*s(-12,15,b-r)
     const shade=s(169,89,g)*s(202,117,r)
     const water=s(7,29,b-r)*s(-31,-8,g-r)
     // Narrow beneath the crescent. The air between its tip and the
     // whisker stays clear, including the three frames beside the scroll.
     const left=(raised?-18:-21.5)+1.2*max(0,h-3)+12*s(10,16,h)+max(0,-h-8)*.33
     const right=15.6+.06*max(0,-h)-.35*max(0,h-5)
     const chin=s(-22,-12,h)*s(23,18,h)*s(left-1,left+2,u)*s(right+1,right-2,u)
     const edge=max(s(3,6,u-left)*s(17,12,h),water,dark,shade,s(198,229,g)*s(-5,13,b-r))
     const horn=s(-23,-12,h)*s(19,9,h)*s(9,16,u)*s(21,15,u)
     const fringe=s(-14,-4,h)*s(18,7,h)*s(18,20,u)*s(28,20,u)
     const spur=s(3.5,1,abs(u-22+h*.52))*s(-11,-5,h)*s(17,8,h)*s(182,110,g)
     const tusk=s(-33,-22,h)*s(-6,-12,h)*s(-24,-17,u)*s(19,13,u)
     const cheek=s(ey+5,ey-9,j)*s(earY-21,earY+4,j)*s(rim-40*k,rim-26*k,i)
     // Dark purple structure survives the chroma key. Reject warm tones
     // on the bank and the source performer's fingers outside the cheek.
     const fin=s(rim+58,rim+9,i)*s(earY+61,earY+14,j)
     const membrane=max(s(rim+2,rim-4,i),s(rim+18,rim,i)*max(shade,dark,water),fin*max(dark,water,shade*.87))
     const back=cheek*membrane
     const front=max(chin*edge,tusk*max(s(-19,-13,u),edge),horn*max(dark,shade),max(dark,shade)*fringe,spur*.9)
     const a=round(255*max(back,front))
     if(a<=clean[p+3])continue
     clean[p]=r;clean[p+1]=g;clean[p+2]=b;clean[p+3]=a
   }
 }
 // A few specular highlights and petals are warm enough to pierce the
 // colour key. Only close small *enclosed* holes in the head, never an
 // open gap between the teeth. Preserve the light of the original eye.
 const seen=new Uint8Array(800*450),queue=[]
 const l=Math.floor(min(x,earX)-115*k),r=Math.ceil(earX+75)
 const t=max(0,Math.floor(earY-92*k)),b=Math.ceil(y+19*k)
 for(let j=t;j<b;j++)for(let i=l;i<r;i++){
   const p=i+800*j
   if(seen[p]||clean[4*p+3]>135)continue
   seen[p]=1
   queue[0]=p
   let size=1,open=false
   for(let a=0;a<size;a++){
     const point=queue[a],xx=point%800,yy=Math.floor(point/800)
     if(xx===l||xx===r-1||yy===t||yy===b-1){open=true;continue}
     for(const q of [point-1,point+1,point-800,point+800]){
       if(seen[q]||clean[q*4+3]>135)continue
       seen[q]=1;queue[size++]=q
     }
   }
   if(open||size>77*k*k)continue
   for(let a=0;a<size;a++){
     const z=queue[a]*4
     if(tex[z]-tex[z+1]>33||tex[z]-tex[z+2]>18)continue
     clean[z]=tex[z];clean[z+1]=tex[z+1];clean[z+2]=tex[z+2];clean[z+3]=255
   }
 }
}
module.exports=jaw
