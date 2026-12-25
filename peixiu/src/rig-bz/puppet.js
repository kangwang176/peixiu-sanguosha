// 2D Pei Xiu puppet. All attachments draw from one immutable atlas. Curves use scene units.
const Puppet=(()=>{
'use strict';
const {sin,cos,atan2,hypot,PI,abs,max,min}=Math, V=(p,x,y)=>[p[0]+x,p[1]+y],mix=(a,b,u)=>a+(b-a)*u;
const blend=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u)),delta=(a,b)=>[b[0]-a[0],b[1]-a[1]],len=(a,b)=>hypot(b[0]-a[0],b[1]-a[1]),ang=(a,b)=>atan2(b[1]-a[1],b[0]-a[0]);
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),e=(t,a,b)=>(t=clamp((t-a)/(b-a)),t*t*(3-2*t));
const bind=Bind,cast=BuTrack;
function fabric(f,keys){
 let j=1;while(j<keys.length-1&&keys[j][0]<f)j++;
 const lo=keys[j-1],hi=keys[j];
 return mix(lo[1],hi[1],e(f,lo[0],hi[0]))
}
function curve(frame,key){
 const j=min(64,Math.floor(frame)),t=frame-j,pt=k=>cast[clamp(k,0,65)][key];
 return pt(j).map((u,i)=>{
  const a=pt(j-1)[i],b=pt(j+1)[i],d=pt(j+2)[i];
  // Monotone tangents keep the extreme wrist and shoulder extension stable.
  const m=(p,q)=>p*q<=0?0:2*p*q/(p+q);
  return u+(b-u)*t*t*(3-2*t)+t*(1-t)*(m(u-a,b-u)*(1-t)-m(b-u,d-b)*t)
 })
}
function pose(f,drive=0){
 const P={};for(const k in cast[0])if(k!=='f')P[k]=curve(f,k);
 let r=drive*PI/180*e(f,33,37);
 const rot=(p,org,a)=>{const [x,y]=delta(org,p);return V(org,x*cos(a)-y*sin(a),x*sin(a)+y*cos(a))};
 // Parent to child, shoulder -> elbow -> wrist -> outer spool.
 for(const k of ['re','rh','R'])P[k]=rot(P[k],P.rs,r);
 P.M=V(P.M,-6*r,92*r);
 P.knee=V(blend(P.waist,P.foot,.54),-12+14*sin(f*.092),0);
 return P;
}
// Texture-space affine from the two attachment anchors. Scale along the
// articulated bone only. Transverse scale preserves the foreshortened sleeve.
function bone(a,b,A,B,width=1,stretch=null){
 const d=ang(a,b),t=ang(A,B),s=stretch??(len(A,B)/len(a,b));
 const c=cos(t),u=sin(t),co=cos(d),si=sin(d);
 return (x,y)=>{
  const h=((x-a[0])*co+(y-a[1])*si)*s,v=(-(x-a[0])*si+(y-a[1])*co)*width;
  return V(A,h*c-v*u,h*u+v*c)
 }
}
function piece(c,img,key,fn,opacity=1){
 if(opacity<=0)return;
 const p=bind[key],a=fn(p.l,p.t),b=fn(p.l+.75,p.t),d=fn(p.l,p.t+.75);
 c.save();c.globalAlpha*=opacity;
 c.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);
 c.drawImage(img,p.x,p.y,p.w,p.h,0,0,p.w,p.h);c.restore()
}
function mark(c,img,key,src,dst,angle=0,sx=1,sy=sx,opacity=1){
 piece(c,img,key,(x,y)=>V(dst,(x-src[0])*sx*cos(angle)-(y-src[1])*sy*sin(angle),(x-src[0])*sx*sin(angle)+(y-src[1])*sy*cos(angle)),opacity)
}
// Flexible textiles. UVs are evaluated once per vertex, never per video frame.
// The overlap skirt only covers the antialias fringe at shared triangle edges.
function mesh(c,img,key,nx,ny,warp,wire){
 const p=bind[key],U=p.w/nx,V=p.h/ny,verts=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)verts.push(warp(p.l+i*U*.75,p.t+j*V*.75,i/nx,j/ny));
 function tri(a,b,d,i,j,dir){
  const A=(b[0]-a[0])/(U*dir),B=(b[1]-a[1])/(U*dir),C=(d[0]-a[0])/(V*dir),D=(d[1]-a[1])/(V*dir);
  const x=(a[0]+b[0]+d[0])/3,y=(a[1]+b[1]+d[1])/3;
  c.save();c.beginPath();
  for(const [u,v] of [a,b,d]){
   const k=1.35/max(1,hypot(u-x,v-y));c.lineTo(u+(u-x)*k,v+(v-y)*k)
  }
  c.closePath();c.clip();c.transform(A,B,C,D,a[0],a[1]);
  let u=U*i,v=V*j,xx=max(0,u+(dir<0?-U:0)-3),yy=max(0,v+(dir<0?-V:0)-3);
  let ww=min(p.w-xx,U+6),hh=min(p.h-yy,V+6);
  c.drawImage(img,p.x+xx,p.y+yy,ww,hh,xx-u,yy-v,ww,hh);c.restore()
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  let n=j*(nx+1)+i,a=verts[n],b=verts[n+1],d=verts[n+nx+1],r=verts[n+nx+2];
  tri(a,b,d,i,j,1);tri(r,d,b,i+1,j+1,-1);
  if(wire)wire.push([a,b,d,r])
 }
}
function line(c,arr,col,width=1){c.beginPath();arr.forEach(p=>c.lineTo(...p));c.strokeStyle=col;c.lineWidth=width;c.stroke()}
function gradients(c,a,b,colors){let g=c.createLinearGradient(...a,...b);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function circle(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
function roll(c,P){
 const {L,R}=P,l=len(L,R);
 c.save();c.translate(...L);c.rotate(ang(L,R)-PI/2);
 function cyl(x,y,W,H,palette){
  c.fillStyle=gradients(c,[x,y],[x+W,y],palette);c.beginPath();c.roundRect(x,y,W,H,3);c.fill()
 }
 cyl(-5,0,10,l,['#302218','#6e5034','#988060','#49321d']);
 cyl(-12.7,14,25.4,l-29,['#563c2b','#9c7d56','#c3ac87','#dec9aa','#e2cb9f','#94734e']);
 for(const y of [12,l-21]){
  cyl(-13.2,y,26.4,8,['#39281c','#796040','#9b7d51','#d3bb84','#82633c']);
  line(c,[[-11,y+6],[11,y+6]],'#ffe5b27d');
 }
 line(c,[[-9,21],[-9,l-22]],'#ddbd84bb',1);line(c,[[11,22],[11,l-22]],'#60452c66',1);
 c.restore()
}
function sheet(c,P,f){
 const {L,R,M}=P,k=e(f,32.65,35),v=e(f,35,57);
 if(f<33.68){
  const a=V(P.rh,2,0);
  line(c,[L,P.lh,M,R],'#9f865b',15);
  line(c,[L,P.lh,M,R],'#e0c892',7);
  const paper=gradients(c,M,R,['#c6ac7b','#fdf4c1','#6ccac1','#bca974']);
  c.beginPath();c.moveTo(...L);c.lineTo(...M);c.lineTo(...a);c.quadraticCurveTo(...V(R,-5,-15),...R);c.lineTo(...M);c.closePath();
  c.fillStyle=paper;c.fill();circle(c,...L,6,'#6b543e');circle(c,...R,5,'#5b3921');return
 }
 c.save();c.translate(...L);c.rotate(-.14);
 const wood=gradients(c,[-9,0],[8,0],['#644730','#c19659','#ecdfac','#7c603e']);
 c.fillStyle=wood;c.fillRect(-7,0,15,80*k+8);circle(c,0,0,9,'#705538');circle(c,0,0,7,'#927654');circle(c,0,0,4,'#66462a');
 circle(c,1,-3,1.5,'#e1d0a0');c.restore();
 const LL=V(L,8,68*k+13),RR=V(R,-9*k,18*k+1),mid=V(M,0,25+8*v);
 const gold=gradients(c,LL,RR,['#805635','#dbc184','#fff0be','#f4ebbe','#b7cfad','#83b3a5','#4b3925']);
 c.save();c.beginPath();c.moveTo(...L);
 c.bezierCurveTo(...V(L,42*k,46*k),...V(M,-103*k,-8),...V(M,0,-9));
 const join=V(P.rh,1,3),T=blend(M,join,.65);
 c.bezierCurveTo(...V(M,90*k,-16),...V(T,18,-8),...join);
 c.quadraticCurveTo(...V(blend(join,R,.52),3,-4),...R);
 c.lineTo(...RR);c.bezierCurveTo(...V(R,-58*k,64*k),...V(mid,104*k,-5),...mid);
 c.bezierCurveTo(...V(mid,-67*k,6),...V(LL,91*k,2),...LL);
 c.closePath();c.fillStyle=gold;c.fill();c.strokeStyle='#eed699bb';c.lineWidth=1.3;c.stroke();c.clip();
 c.fillStyle=gradients(c,M,mid,['#f6e5aa00','#4b6d6040','#fff4af70']);c.fillRect(350,100,850,480);
 for(let i=0;i<8;i++){
  c.beginPath();c.moveTo(...V(L,0,35+i*5));
  c.quadraticCurveTo(...V(M,33,65-i*6),...V(R,0,10));c.strokeStyle='#8c623036';c.stroke()
 }
 c.restore();circle(c,...V(R,-2,6),7,'#725633');circle(c,...V(R,-1,7),4,'#412918')
}
function hero(c,f,img,p,wire){
 const {ls,le,lh,rs,re,rh,neck,eye,hat,waist:base,foot}=p;
 const burst=e(f,32,34),open=e(f,33,36);
 const cloakRoot=V(ls,8,-15),waist=base,wind=sin(.201*f-.4);
 const torso=bone([738,227],[675,366],neck,waist,.955,clamp(len(neck,waist)/152,.79,1.05));
 const root=torso(677,238);
 const lift=fabric(f,[[0,3],[9,9],[18,2],[28,-1],[32,8],[35,10],[38,-23],[42,3],[46,-41],[51,-50],[56,-20],[63,25],[65,24]]);
 const drape=(x,y,u,v)=>{
  const back=1-u,g=back*back,lo=clamp((y-322)/105);
  const ox=-12+11*wind-12*open;
  const tip=[waist[0]-255+ox,waist[1]-25+lift];
  const top=blend(tip,root,clamp((x-315)/253,0,1.14)),hump=sin(back*PI);
  const v1=y-(360-(x-315)*.32);
  return [top[0]+.1*v1+back*7*sin(.316*f-4*u)+lo*5,top[1]+v1*(.97-.09*lo)+hump*(13*sin(f*.26-6*back)+6*wind)+g*7*sin(f*.28+v*6)]
 };
 mesh(c,img,'cape',9,5,drape,wire);
 // Knotted hair follows the skull with a phase lag growing down the strand.
 const hairRoot=V(eye,-33,1);
 mesh(c,img,'hair',6,3,(x,y,u,v)=>{
  const d=clamp((673-x)/126);
  return V(hairRoot,(x-673)*(1+.075*sin(f*.21-3*d)),y-213+d*(10*sin(f*.36-d*3+.3)+9*sin(f*.17-.8)+9*burst+v*4)+20*open*d)
 },wire);
 const shin=bone([530,631],[517,683],V(foot,12-10*open,-54),foot);
 piece(c,img,'shoe',shin);
 const billow=fabric(f,[[0,0],[5,.17],[11,.62],[18,.93],[27,1],[32,.68],[35,.63],[37,.36],[42,.05],[47,.4],[53,.98],[56,1],[60,.72],[65,.37]]);
 const cloth=(x,y)=>{
  const footWeight=e(y,379,635);
  const tail=clamp((588-x)/196),tip=e(y,412,615);
  const gust=sin(.22*f-.013*(y-368)+1);
  const shift=(foot[0]-waist[0]+118)*footWeight*.83;
  const anchor=waist[0]+(x-636)+shift;
  const hemY=waist[1]+(y-377)+footWeight*(foot[1]-waist[1]-306);
  return [anchor+tip*(11*gust-12*open)-tail*(9*sin(.18*f-3*tail)+shift*.85+14*open)-28*tip*tail+tail*9,hemY+tail*(16*sin(.21*f-tail*4)+16*open)+tip*(8*sin(f*.19-.018*x)+9*open)-e(x,582,683)*tip*12*gust]
 };
 mesh(c,img,'robe',10,10,cloth,wire);
 // Separate blue brocade front panel. Its upper edge is tied to the belt;
 // the free corner flares out in the backswing, then follows the gust.
 mesh(c,img,'bootTrim',6,8,(x,y,u,v)=>{
  const a=cloth(x,y),s=e(y,393,572),weight=1-.78*e(x,568,686);
  return V(a,-(75+26*open)*billow*weight*s,-billow*s*(8+20*weight)+7*s*sin(f*.22+u*2))
 },wire);
 // Layer order: far sleeve, front sleeve, shoulder mantle, skull, bracers, hands.
 if(f<32.7)piece(c,img,'bendL',bone([611,272],[575,314],ls,le,1));
 else piece(c,img,'sleeveL',bone([674,258],[615,323],ls,le,1));
 // The spine gets a two-point displacement, with exact lower-belt registration.
 const torsoMap=(x,y)=>{
  const a=torso(x,y),gap=delta(torso(675,366),waist),b=e(y,258,366);
  return V(a,gap[0]*b-17*e(x,695,776)*b,gap[1]*b)
 };
 mesh(c,img,'torso',5,5,torsoMap);
 if(f<4.5)piece(c,img,'firstR',bone([721,275],[751,330],rs,re));
 else if(f<33.65)piece(c,img,'bendR',bone([668,298],[640,362],V(rs,6,-3),V(re,4,0),1.12));
 else if(f<35.3)piece(c,img,'sleeveR',bone([790,279],[851,341],rs,re,1.02));
 else piece(c,img,'sleeveHigh',bone([797,250],[890,258],rs,re,1.04));
 const nape=V(eye,-29,4);line(c,[V(neck,-2,10),nape],'#92755b',20);
 piece(c,img,'collar',torso);
 const turn=+(f>=34.5);
 const tilt=ang([706,211],[703,168]),dt=ang(eye,hat);
 const fix=a=>atan2(sin(a),cos(a));
 mark(c,img,'head',[706,211],eye,fix(dt-tilt)*.91,1,1,1-turn);
 if(turn)mark(c,img,'gaze',[768,187],eye,fix(dt-ang([768,187],[743,152]))*.62,1,1,turn);
 const leftWrist=blend(le,lh,clamp(1-11/len(le,lh),.58,.94));
 const rightWrist=blend(re,rh,clamp(1-10/len(re,rh),.58,.94));
 // Local orientation of the wrist cuff is independent of the forearm's projection.
 piece(c,img,'bracer',bone([633,362],[587,362],le,leftWrist,.99));
 if(f<35.3)piece(c,img,'bracer',bone([633,362],[587,362],re,rightWrist,1.04));
 else piece(c,img,'foreHigh',bone([902,231],[951,227],re,rightWrist,1.04));
 mesh(c,img,'beltTail',7,2,(x,y,u,v)=>V(waist,x-636+sin(f*.24-u*4)*(1-u)*10,y-377+(1-u)*(12*sin(.27*f-u*4)+11*cos(f*.16-5*u)+12*open)));
 const angle=ang(p.L,p.R)-PI/2;
 if(f<32.85)roll(c,p);else sheet(c,p,f);
 if(f<33.75){
  if(f<4.4)mark(c,img,'palmLoose',[618,329],lh,-.04*f);
  else mark(c,img,'gripL',[554,310],lh,angle*.79+.11);
  mark(c,img,'gripR',[575,357],rh,angle+.14)
 }else{
  mark(c,img,'gripL',[554,310],lh,2.94,.89,.96);
  mark(c,img,'palmHigh',[969,222],rh,ang(re,rh)+.15,1.04,1.03)
 }
}
function skeleton(c,p,wire){
 c.save();c.lineJoin='round';c.lineCap='round';c.globalAlpha=.4;
 c.beginPath();
 for(const [a,b,d,r] of wire){c.moveTo(...a);c.lineTo(...b);c.lineTo(...r);c.lineTo(...d);c.closePath()}
 c.strokeStyle='#7ec9ff';c.lineWidth=.85;c.stroke();c.globalAlpha=1;
 const links=[['hat','eye','neck','waist','knee','foot'],['lh','le','ls','neck','rs','re','rh'],['L','M','R']];
 for(const s of links){
  const pts=s.map(k=>p[k]),color=s[0]==='L'?'#ffda66':'#69efff';
  line(c,pts,'#03162aca',7);line(c,pts,color,2.6);
  for(const a of pts){circle(c,...a,6.1,'#012436');circle(c,...a,4.1,color)}
 }
 c.restore()
}
function draw(c,f,img,options={}){
 const p=pose(clamp(f,0,65),options.drive||0),wire=options.bones?[]:null;
 const fx=options.fx!==false;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
 if(fx){Peaks.draw(c,f,img,'back');Surge.draw(c,f,img,'back',p)}
 hero(c,f,img['actor.webp'],p,wire);
 if(fx){Surge.draw(c,f,img,'front',p);Peaks.draw(c,f,img,'front')}
 if(wire)skeleton(c,p,wire);c.restore();return p
}
return {draw,pose,bone,piece,mark,mesh,skeleton,gradients,circle,line,fabric}
})();
