/* 步丈山河 · 采风。每个局部地貌只占一块静态纹理，按独立时间轴升起。 */
const Peaks=(()=>{
'use strict';
// Atlas cell x, y, natural x, y, width, height. Local terrain origin is 60px down in the full scene.
const cells={
  high:    [  2,  2, 840,275,490,338],
  west:    [496,  2,  10,389,390,195],
  apricot: [892,  2, 200,434,165,125],
  left:    [496,201, 292,423,355,166],
  peach:   [856,202, 908,536,152,108],
  east:    [  2,374,1220,446,180,128],
  behind:  [190,375, 771,380,140,153],
  near:    [336,374, 676,510,295,152],
  tooth:   [637,375, 424,545,204, 90],
  tuft:    [849,375, 204,510,122, 74]
};
const {sin,cos,exp,pow,min,max}=Math;
const sat=q=>min(1,max(0,q)),span=(v,a,b)=>sat((v-a)/(b-a));
const smooth=(v,a,b)=>{let q=span(v,a,b);return q*q*(3-2*q)};
const pulse=(v,m,s)=>exp(-(((v-m)/s)**2));
const hash=i=>(Math.imul(i*11939+993797,0xc9435ab7)>>>0)/4294967296;
const gold=[
 [139,410,163,435],[300,397,355,459],[473,446,403,554],
 [972,318,910,503],[991,303,1047,424],[989,434,911,536],[1132,343,1173,452],
 [1215,480,1121,564],[250,517,285,542],[532,553,466,606],[801,524,868,588],[781,558,728,619]
];
function draw(c,f,img,layer){
 if(f<=33)return;
 const hill=img['peak-hills.webp'],cloud=img['peak-mist.webp'];
 const back=layer==='back',u=f-33,flash=pulse(u,7.55,5.8),crest=smooth(u,.6,5);
 const passed=smooth(u,4,23),wind=smooth(u,3,20);
 if(!hill||!cloud)return;
 c.save();c.translate(0,60);
 const alpha=c.globalAlpha*smooth(u,0,1.2);
 function wash(x,y,w,h,opacity,stamp=0,tilt=0,mode='lighter'){
  if(opacity<.002)return;
  c.save();c.globalAlpha=alpha*sat(opacity);c.globalCompositeOperation=mode;c.translate(x,y);
  if(tilt)c.rotate(tilt);
  c.drawImage(cloud,0,stamp*96,384,96,-w*.5,-h*.5,w,h);c.restore()
 }
 function rock(key,t,opa,wx,hy,dx,dy,extra=0){
  if(t<=0||opa<=0)return;
  const [a,b,x,y,w,h]=cells[key];
  const q=1-t,sx=1-wx*q,sy=1-hy*q;
  c.globalAlpha=alpha*sat(opa);
  c.drawImage(hill,a,b,w,h,x+w*(1-sx)*.5+q*dx,y+h*(1-sy)-dy*q+extra,w*sx,h*sy);
  c.globalAlpha=alpha;
 }
 const hi=smooth(u,-1.3,4.9),detail=smooth(u,-2,16),bloom=smooth(u,-1,10);
 if(back){
  // Wind pushes the low mist in opposite directions on each bank.
  const fog=smooth(u,-.45,6.8)*(1-.40*passed);
  wash(660,528,1560,405,.24*fog,2);
  for(let j=0;j<6;j++){
   const left=j%2===0,n=left?-1:1,r=j>>1;
   const x=720+n*(390+160*wind+30*sin(.13*u+r)+r*10),y=360+r*81+20*cos(r+.17*u)+33*(1-wind);
   wash(x,y,606+r*74,148+r*19,fog*(.29+r*.04),j%2,(-.11+.105*r)*n);
   if(r===1)wash(x+n*51,y-40,630,102,.29*fog,1-j%2,-.2*n)
  }
  // Distant folds, then flowering groves and the two main escarpments.
  rock('west',smooth(u,-1.9,10),.29*hi+.71*smooth(u,.4,18),.25,.2,85,10);
  rock('behind',bloom,.27*hi+.73*smooth(u,2,8),.06,.12,1,-6);
  rock('apricot',bloom,.23*hi+.77*smooth(u,2,11),.11,.2,15,-6);
  rock('east',hi,.32*hi+.68*smooth(u,4,17),.11,.14,-19,2);
  rock('tuft',bloom,.10*hi+.90*smooth(u,3,12),.11,.2,15,-6);
  rock('left',smooth(u,.1,8),.19*hi+.81*smooth(u,2,14),.14,.22,17,0);
  rock('high',hi,.39*hi+.61*detail,.075,.078,-14,15);
  rock('peach',smooth(u,.2,6),.33*hi+.67*smooth(u,4,17),.12,.22,-24,7);
  wash(1027,456,402,321,.13*crest,4,-.27);
  wash(314,499,321,126,.18*crest,3);
  wash(864,476,158,170,.21*crest,3);
  wash(1131,534,324,137,.10*crest,3,-.3);
  wash(933,593,219,133,.36*crest,0);
  wash(830,522,129,128,.24*crest,2);
  // Footlights across the lower ink wash.
  wash(392,556,480,125,(.21+.26*flash)*crest,1);
  wash(1056,565,520,131,(.22+.19*flash)*crest,0);
  wash(422-56*wind,536,592,89,.29*flash*crest,3,-.03);
  wash(1049+24*wind,528,532,110,.24*flash*crest,3,.05);
  wash(356,619,451,125,.25*crest*(1-passed*.55),0,.12);
  wash(976,623,572,107,.28*crest*(1-passed*.61),1,-.12);
 }else{
  rock('tooth',smooth(u,.1,7.7),.32*hi+.68*smooth(u,2,9),.17,.26,32,10);
  rock('near',smooth(u,.15,6.8),.32*hi+.68*smooth(u,1,12),.14,.17,10,9);
  // The light sweeps across the robe at release, then drifts below the shoes.
  const fog=crest*(1-.47*passed);
  for(let j=0;j<5;j++){
   const dx=(j%2?-1:1)*(108+180*wind+j*46+28*sin(j+.11*u));
   const y=620+j*19+19*sin(.13*u+j)+18*wind;
   wash(704+dx,y,546+j*29,135+(j%3)*26,.39*fog,j%2,(.2-.09*j)*Math.sign(dx));
  }
  wash(709+33*cos(.19*u),709,820,149,.21*fog,0,-.03);
  wash(732,653,609,76,.18*fog,2);
  wash(655,603,814,175,.26*fog,1,.08);
  wash(686,571,691,86,.49*crest*flash,0,-.1);
  wash(594-110*wind,471,470,62,.18*crest*flash,1,-.02);
  for(let j=0;j<7;j++){
   const k=(j%2?-1:1),z=j/7,drift=85*wind;
   const x=735+k*(107+z*271+drift),y=514+z*61+24*sin(u*.14+j*1.11);
   const a=crest*pulse(u,5+z*5,5.5);
   wash(x,y,260+80*z,41+z*21,.53*a,j%2,.19*sin(j+u*.109));
   wash(x-(z-.5)*99,y,303,26,.24*a,3,.095*sin(j+u*.13))
  }
  wash(816,608,221,104,.28*crest*flash,3,.19);
  wash(521,581,180,65,.46*crest*flash,3,-.25);
  wash(436-100*passed,488,409,65,.33*crest*flash,3,.037);
  wash(1045+100*passed,487,406,64,.24*crest*flash,3,-.037)
 }
 // Glints anchored to individual ridges, never the actor.
 c.globalCompositeOperation='lighter';
 for(let i=back?0:9;i<(back?9:gold.length);i++){
  let [x,y,X,Y]=gold[i],p=span(u,(i%3)*2+3,17+(i%4)*3);
  const weight=sin(p*Math.PI);
  if(weight>0)wash(x+(X-x)*p,y+(Y-y)*p,84,39,.29*weight,3,Math.atan2(Y-y,X-x));
  for(let k=0;k<6;k++){
   const r=hash(i*71+k*113),P=pulse(u,r*23+7,1.8);
   if(P<.025)continue;
   c.globalAlpha=alpha*.85*P;
   const px=x+(X-x)*r,py=y+(Y-y)*r;
   c.fillStyle='#ffcc56';c.fillRect(px,py,1.4+P,1.4+P)
  }
 }
 c.restore()
}
return {draw}
})();
