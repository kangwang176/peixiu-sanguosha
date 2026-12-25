/* 采风 · 画卷化水。Water-column joints are expressed in artwork coordinates (1440 wide,
   top offset = 60). Each jet has one static pigment wash, animated filaments, whitewater
   and luminous edges. The moving scroll supplies the attachment points, in world space. */
const Surge=(()=>{
'use strict';
const {sin,cos,exp,min,max,PI,atan2}=Math,TAU=2*PI;
const rivers=[
 {name:'twin',back:true,tile:[0,0,266,315,307,146],points:[[559,348,10],[506,354,23],[451,362,27],[400,386,28],[355,404,29],[307,423,27],[294,444,15]]},
 {name:'bend',back:true,tile:[313,0,763,233,153,171],points:[[888,245,8],[880,278,17],[867,306,19],[842,326,21],[814,345,22],[795,366,23],[781,389,14]]},
 {name:'left',tile:[0,152,392,231,303,297],points:[[666,249,6],[611,282,31],[563,327,37],[527,382,44],[491,437,37],[450,481,32],[417,507,14]]},
 {name:'spine',tile:[316,177,714,269,147,251],points:[[780,279,6],[773,309,22],[762,345,25],[778,382,28],[791,414,27],[805,458,30],[823,499,12]]},
 {name:'right',tile:[472,0,873,205,259,308],points:[[883,247,8],[965,245,34],[1012,267,43],[1032,321,45],[1035,380,57],[1021,444,66],[1024,494,42]]}
];
const parts={
 // The pagoda and the taller miniature peaks have different parallax above the scroll.
 isles:[475,316,592,188,238,121,'M602 233 L618 230 L633 230 L625 214 L616 204 L633 213 L644 202 L650 215 L663 210 L674 215 L677 224 L686 221 L689 234 L697 237 L702 248 L708 243 L721 243 L728 234 L738 231 L734 223 L739 225 L740 230 L752 237 L757 240 L766 234 L775 237 L786 231 L819 271 Q777 295 736 287 Q657 271 602 233 Z',1.05],
 summits:[740,0,716,166,245,143,'M725 280 L743 263 Q753 256 760 266 L774 251 L783 233 L780 213 L786 212 L783 188 L791 184 Q804 185 826 210 L822 185 L829 186 L850 202 L879 194 L917 185 L924 186 L913 197 L936 209 Q897 231 877 250 L852 257 Q823 273 783 281 Q752 294 725 280Z',1.05],
 foam:[742,150,0,0,218,81]
};
function point(P,t){
 const z=max(0,min(t,.999999))*(P.length-1),i=Math.floor(z),k=z-i;
 const a=P[max(0,i-1)],b=P[i],d=P[i+1],e=P[min(i+2,P.length-1)];
 function s(j){return b[j]+.5*k*(d[j]-a[j]+k*(2*a[j]-5*b[j]+4*d[j]-e[j]+k*(3*(b[j]-d[j])+e[j]-a[j])))}
 return [s(0),s(1),s(2)]
}
const sat=x=>min(1,max(0,x)),S=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)};
const frac=t=>t-Math.floor(t),hash=i=>frac(sin(765.127*i+4.885)*64571.183);
const bell=(a,b,t)=>exp(-(((t-a)/b)**2));
function ink(c,img,[ox,oy,x,y,w,h],k){
 if(k<=0)return;
 let a=c.globalAlpha;c.globalAlpha*=sat(k);c.drawImage(img,ox,oy,w,h,x,y,w,h);c.globalAlpha=a
}
function glow(c,x,y,rx,ry,rgb,k){
 if(k<.002)return;
 c.save();c.globalAlpha*=sat(k);c.translate(x,y);c.scale(rx,ry);
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgb);g.addColorStop(.25,rgb+'95');g.addColorStop(1,rgb+'00');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function stream(c,img,d,i,t){
 const p=d.points,h=point(p,0),a=c.globalAlpha;
 c.save();
 const wave=sin(.222*t+1.45*i),wobble=cos(.185*t+1.6*i);
 c.translate(h[0],h[1]);c.transform(1+.07*wave,-.035*wobble,.085*wave,1+.026*wobble,0,0);c.translate(-h[0],-h[1]);
 // Transparent brush with a central blue-green wash and two arcs of gilding.
 ink(c,img,d.tile,.94);
 const q=d.back?.65:1;
 for(let j=0;j<14;j++){
  let u=frac(hash(j*153+i*19)+t*(.037+hash(i*90+j)*.027));
  const k=hash(i*17+2*j+445),phase=hash(j*149+i*53)*TAU;
  const head=.27+u*.95,tail=head-(.22+.36*k);
  const side=j===0?-1:j===1?1:sin(phase)*.65;
  const weight=q*powFade(u)*(.35+.48*hash(91*j+i));
  let [X,Y]=point(p,max(0,tail)),[A,B]=point(p,min(1,head));
  if(Math.abs(X-A)+Math.abs(Y-B)<6)continue;
  let tint=j<2?'#ffdb68':j%4===0?'#3edddb':j%3?'#c3fffa':'#fff6ce';
  let g=c.createLinearGradient(X,Y,A,B);g.addColorStop(0,tint+'00');g.addColorStop(.47,tint);g.addColorStop(1,tint+'00');
  c.beginPath();
  for(let m=0;m<=10;m++){
   let v=tail+(head-tail)*m/10;
   if(v<0||v>1)continue;
   let [x,y,r]=point(p,v),[x1,y1]=point(p,min(.99999,v+.01)),phi=atan2(y1-y,x1-x)+PI*.5;
   let R=r*(side+.15*sin(phase+v*9-t*.42)+.1*sin(phase+v*4));
   c.lineTo(x+R*cos(phi),y+R*sin(phi))
  }
  c.strokeStyle=g;c.globalCompositeOperation='lighter';
  c.lineWidth=j<2?1.2:q*(.8+k*1.75);
  c.globalAlpha=a*weight*.34;c.stroke();
  if(j%2===0){c.lineWidth*=4.75;c.globalAlpha=a*weight*.073;c.stroke()}
 }
 // Glints condense into breaking foam once the river unrolls.
 c.globalAlpha=a;
 for(let j=0;j<3;j++){
  let u=frac(t*.048+i*.33+j*.31);
  const [x,y,r]=point(p,u),[x1,y1]=point(p,u+.01);
  const energy=.17+.99*bell(21,7,t)+.42*bell(10,2.5,t);
  let k=energy*q*powFade(u)*(.62+.38*cos(i+j*3));
  c.save();c.translate(x,y);c.rotate(atan2(y1-y,x1-x));c.scale((r*2.8+40)/218,(r*1.63+19)/81);c.translate(-109,-40);
  ink(c,img,parts.foam,k*.8);c.restore();
  if(k>.23)glow(c,x,y,r*.82,r*.8,'#fffa9e',.26*k)
 }
 c.restore()
}
function powFade(t){return S(0,.24,t)*(1-S(.75,1,t))}
function streak(c,p,t,lo,hi,col,w,strength){
 const a=c.globalAlpha,head=1.75*S(lo,hi,t),tail=head-.72;
 if(head<.005||tail>1)return;
 const [x,y]=point(p,tail),[xx,yy]=point(p,head),g=c.createLinearGradient(x,y,xx,yy);
 g.addColorStop(0,col+'00');g.addColorStop(.46,col);g.addColorStop(.86,col+'a3');g.addColorStop(1,col+'00');
 c.beginPath();
 for(let i=0;i<=30;i++){const [u,v]=point(p,max(0,tail)+i*(min(1,head)-max(0,tail))/30);c.lineTo(u,v)}
 c.strokeStyle=g;
 for(let [scale,amt] of [[9,.048],[4,.12],[1,.83]]){c.globalAlpha=a*strength*amt;c.lineWidth=w*scale;c.stroke()}
 c.globalAlpha=a
}
function sparks(c,t,back){
 const top=c.globalAlpha;
 for(let i=0;i<(back?26:34);i++){
  const seed=i+(back?31:0),k=hash(seed+24);
  const q=frac(hash(seed*121+42)+t*(.012+.019*k));
  const x=(back?606:556)+hash(seed+847)*(back?474:464)+34*q+sin(i+q*4)*12;
  const y=(back?225:296)+48*hash(98+seed)-q*(back?226:97);
  if(x>681&&x<797&&y<203)continue;
  const A=top*powFade(q)*(.54+.46*sin(seed*27+t*.43));
  const R=.6+1.47*k;c.globalAlpha=A;
  const color=i%3?'#ffad3a':'#e6f64d';
  glow(c,x,y,R*7,R*7,color,.45);
  c.fillStyle='#fff6a8';c.beginPath();c.arc(x,y,R,0,TAU);c.fill();
 }
 c.globalAlpha=top
}
function miniatures(c,t,img){
 c.save();c.globalAlpha*=S(-5.9,-3.45,t);
 for(let [key,pivot,peakTime] of [['isles',686,9],['summits',838,12]]){
  c.save();
  const q=S(-3,peakTime,t),height=.57+.43*q+.023*sin(t*.25+q);
  c.translate(pivot,285);c.transform(.87+.13*q,0,.023*cos(t*.3),height,0,0);c.translate(-pivot,-285);
  ink(c,img,parts[key],.76+.23*q);
  c.restore()
 }
 c.globalCompositeOperation='lighter';
 glow(c,716,263,183,61,'#f8ca45',.068+.18*bell(3,4,t)+.25*bell(-2.2,2.4,t));
 glow(c,796,260,110,46,'#8dffec',.046+.09*bell(11,5,t));
 glow(c,665,238,71,47,'#fff79e',.05+.10*bell(6,4,t));
 for(let i=0;i<16;i++){
  let k=hash(i+99),x=608+k*302,y=245-27*cos(k*TAU)-24*hash(i+27);
  glow(c,x,y,9,8,i%3?'#ffff95':'#a9fffb',(.24+.22*sin(i*8+t*.33))*S(2,7,t))
 }
 c.restore()
}
function draw(c,f,img,layer,scroll){
 if(f<32.4)return;
 const sheet=img['surge-ink.webp'],back=layer==='back';
 if(!sheet)return;
 const t=f-39, L=scroll?.L||[567,264], R=scroll?.R||[1041,197],M=scroll?.M||[750,350];
 const sx=.92+.08*sat((R[0]-L[0])/470),dx=max(-40,min(35,M[0]-750));
 // Separate the baked camera staging from a live wrist rotation. Front water inlets
 // follow the wrist; scale the tail so a jet always arrives at its original mountain.
 const j=min(65,max(0,Math.floor(f))),ref=BuTrack?.[j],next=BuTrack?.[min(65,j+1)];
 const offset=(key,pt,axis)=>ref&&next?(pt[axis]-ref[key][axis]-(next[key][axis]-ref[key][axis])*(f-j))*S(33,36,f):0;
 const wrist=max(-115,min(115,offset('R',R,1))),center=max(-50,min(50,offset('M',M,1)));
 const dxR=max(-60,min(60,offset('R',R,0)));
 const dy=max(-11,min(16,M[1]-334-center)),rise=max(-.04,min(.15,(R[1]-wrist-L[1]+70)/450));
 c.save();c.translate(0,60);
 if(back){
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=S(-4,3,t);
  glow(c,899,191,166,62,'#fe9425',.28*bell(1,6,t));sparks(c,t,true);
  streak(c,[[864,199],[895,154],[911,85],[933,46],[964,34],[992,51]],t,1,26,'#fc6122',2.4,.96);
  streak(c,[[791,200],[835,172],[895,139],[945,132],[967,151]],t,8,30,'#f8c931',1.6,.88);
  c.restore();
 }
 for(let i=0;i<rivers.length;i++){
  const d=rivers[i];if(!!d.back!==back)continue;
  c.save();
  const pulse=d.back?S(32,43,f):S(33.65,43,f);
  c.globalAlpha*=pulse*(d.back?.92:1);
  if(pulse>.005){
   const anchor=d.points[0],mx=d.name==='left'?.53:d.name==='right'?.2:.63;
   let x=dx*mx,y=dy*.58-(d.name==='spine'?12:0);
   const weight=({left:.10,spine:.36,right:.68,bend:.52,twin:0})[d.name];
   if(d.name==='right')y+=max(-12,min(19,(R[1]-199-wrist)*.28));
   x+=weight*dxR;y+=weight*wrist;
   c.translate(x+anchor[0],y+anchor[1]);
   c.scale(.91+pulse*.09,.91+.09*pulse-wrist*weight/230);
   c.translate(-anchor[0],-anchor[1]);
   stream(c,sheet,d,i,t)
  }
  c.restore()
 }
 if(!back){
  c.save();c.translate(750+dx+.25*dxR,290+dy+center);
  c.transform(sx+dxR/488,rise+wrist/460,0,.98,0,0);c.translate(-750,-290);
  miniatures(c,t,sheet);c.restore();
  c.save();c.globalCompositeOperation='lighter';
  c.globalAlpha*=S(-5,-.5,t);
  sparks(c,t,false);
  streak(c,[[632,320],[597,269],[651,231],[755,203],[858,195],[965,194]],t,-5,19,'#ffdb43',2.2,.94);
  streak(c,[[615,322],[749,317],[835,275],[867,176],[943,140]],t,-6,14,'#f48b2d',1.8,1);
  streak(c,[[894,258],[963,253],[993,231],[982,169],[915,154]],t,0,19,'#e6fb45',1.7,.88);
  // End the leading spark in the hair, clear of the eyes.
  streak(c,[[552,371],[630,310],[672,211],[702,155],[731,128]],t,1,22,'#f7982b',1.75,.91);
  glow(c,719,286,235,24,'#ffdd61',.28*bell(.5,4.2,t));
  c.restore()
 }
 c.restore()
}
return {draw}
})();
