const Day=(()=>{
'use strict';
const {curve,camera}=Glide,{piece,mark,mesh,bone,gradients,circle,line}=Puppet;
const {PI,cos,sin,max,min,hypot,atan2}=Math,rad=PI/180;
const v=(p,x,y)=>[p[0]+x,p[1]+y],mix=(a,b,t)=>a+(b-a)*t,blend=(a,b,t)=>a.map((k,i)=>mix(k,b[i],t)),clamp=x=>min(1,max(0,x)),e=x=>clamp(x)**2*(3-2*clamp(x)),ang=(a,b)=>atan2(b[1]-a[1],b[0]-a[0]);
function rotate(p,o,a){const x=p[0]-o[0],y=p[1]-o[1];return v(o,x*cos(a)-y*sin(a),x*sin(a)+y*cos(a))}
const paddle=[[0,4],[5,-10],[11,-24],[17,-17],[21,-7],[28,9],[34,12],[39,4],[46,1],[58,-4],[70,-7],[80,-11],[100,-13]];
const paddleRest=[[0,-13],[18,-16],[42,-13],[70,-9],[82,-14],[99,-22],[135,-18],[158,-15],[175,-12],[202,-11],[238,-8],[261,-9],[281,-13]];
// The narrow reverse side curls independently from the spindle.
const introMap=[[0,603,402,702,489],[6,614,360,682,483],[12,610,368,673,491],[17,597,394,694,504],[22,596,412,724,517],[26,621,434,750,514],[30,631,467,780,530],[34,630,471,780,544],[39,637,452,768,531],[44,641,462,771,530],[54,637,447,770,540],[66,626,461,769,543],[74,622,456,776,529],[82,642,448,778,508],[92,644,410,782,481],[100,647,398,780,476]];
const restMap=[[0,647,398,780,476],[15,639,429,782,480],[27,634,443,786,488],[39,633,447,785,493],[54,638,434,779,495],[69,644,412,775,488],[82,658,423,792,499],[94,663,457,810,505],[107,661,471,817,503],[124,661,482,817,499],[145,657,466,812,505],[159,660,447,797,512],[175,630,432,786,488],[185,622,425,783,475],[204,640,382,790,472],[218,644,403,782,483],[232,634,427,769,505],[246,629,438,765,501],[254,615,432,762,490],[271,630,410,773,478],[281,647,398,780,476]];
function pose(f,ent,drive=0){
 const a=curve(DayKeys[ent?0:1],f),get=i=>a.slice(i*2,i*2+2);
 const core=Spine.pose(f,ent);
 const {ls,rs,hip}=core;
 let [lh,le,rh,re,R,waist]=[2,3,4,5,6,7].map(get);
 const angle=drive*rad;
 const grip=curve(ent?paddle:paddleRest,f)[0]*rad;
 const drift=ent?1-e((f-2)/27):0;
 const P=rotate(v(lh,96,10),lh,grip),Q=rotate(v(lh,-575,10),lh,grip);
 const paper=curve(ent?introMap:restMap,f);
 const root=paper.slice(0,2);
 re=rotate(re,rs,angle);rh=rotate(rh,rs,angle);R=rotate(R,rs,angle);
 const sheetTurn=ang(rh,R)+.078;
 const M=rotate(paper.slice(2,4),rs,angle*.62);
 return {...core,waist,lh,le,rh,re,P,Q,grip,R,M,root,drift,sheetTurn};
}
function oar(c,p){
 c.save();c.translate(...p.lh);c.rotate(p.grip);c.translate(0,10);
 c.beginPath();c.moveTo(-865,-9);c.lineTo(97,-4.6);c.quadraticCurveTo(101,0,97,4.6);c.lineTo(-865,11);c.closePath();
 c.fillStyle=gradients(c,[0,-6],[0,7],['#705949','#5f4940','#342422','#261c1a','#161214']);c.fill();
 line(c,[[-835,-9],[96,-4]],'#ab94816e',1.25);
 for(let i=0;i<4;i++)line(c,[[-755,-7+4*i],[-20,-3+2*i],[90,-2+1.5*i]],i%2?'#1916145e':'#d2b49521',.9);
 line(c,[[91,-4],[91,4]],'#a99573',2);
 c.restore()
}
function map(c,A,p,phase,w){
 const {M,root,R,sheetTurn,rh}=p;
 const D=rotate(v(M,22,42),M,.65*sheetTurn),shoulder=blend(root,M,.45),curl=sin(phase*4+.5);
 const B=v(shoulder,-7,11+6*curl),K=v(shoulder,-16,42+7*curl);
 c.save();
 c.beginPath();c.moveTo(...v(root,-8,-3));c.quadraticCurveTo(...B,...v(M,4,1));c.lineTo(...v(D,10,1));c.quadraticCurveTo(...K,...v(root,-10,-3));
 c.fillStyle=gradients(c,root,D,['#b9a084','#a28b6c','#d6bb9c','#bda589','#92816a']);c.fill();
 c.beginPath();c.moveTo(...v(root,-10,-3));c.quadraticCurveTo(...B,...v(M,3,0));c.strokeStyle='#fde1bdad';c.lineWidth=1.3;c.stroke();
 c.restore();
 // The free corner is attached to the bent backing. The rolled end turns rigidly with the wrist.
 const warp=(x,y)=>{
  const h=rotate(v(rh,x-944,y-430),rh,sheetTurn);
  const a=rotate(v(rh,783-944,475-430),rh,sheetTurn);
  const t=1-e((x-783)/157),r=e((y-436)/79),u=e((x-790)/192);
  return v(h,(M[0]-a[0])*t+8*sin(phase*5)*r,(M[1]-a[1])*t+sin(PI*u)*r*(6*cos(phase*4)+9)+12*r*p.drift)
 };
 mesh(c,A,'dayChart',6,3,warp,w);
 mark(c,A,'dayThumb',[944,430],rh,sheetTurn,.99,1.02)
}
function hero(c,img,p,f,ent,phase,w){
 const {lh,le,ls,rh,re,rs,grip}=p,A=img['day-parts.webp'];
 Cloak.draw(c,img,p,f,ent,w);
 Hem.draw(c,img,p,f,ent,w);
 Hair.draw(c,img,p,f,ent,w);
 const eR=blend(re,rh,-.24);
 piece(c,A,'dayFar',bone([608,310],[514,389],ls,le,1.02));
 piece(c,A,'dayNear',bone([763,324],[860,399],rs,eR,1.02));
 Spine.draw(c,A,p,w,f,ent);
 Hem.belt(c,img,p,f,ent,w);
 piece(c,A,'dayBracerL',bone([514,389],[442,445],le,lh));
 piece(c,A,'dayBracerR',bone([876,405],[944,430],re,rh));
 oar(c,p);
 mark(c,A,'dayGrip',[442,445],lh,(grip+.21)*.45,1.07,1.05);
 map(c,A,p,phase,w)
}
function guide(c,p,w){
 c.save();c.lineJoin='round';c.lineCap='round';c.beginPath();
 for(const [a,b,d,r] of w){c.moveTo(...a);c.lineTo(...b);c.lineTo(...r);c.lineTo(...d);c.closePath()}
 c.strokeStyle='#8fd3ff75';c.lineWidth=.85;c.stroke();
 for(const [keys,col] of [['tip eye neck hip waist','#66eeff'],['lh le ls neck rs re rh','#66eeff'],['root M rh R','#ffdf84'],['Q lh P','#ffdf84']]){
 const pts=keys.split(' ').map(k=>p[k]);
 line(c,pts,'#072033d2',7);line(c,pts,col,2.5);
 for(let q of pts){circle(c,...q,6,'#062133');circle(c,...q,4,col)}
 }
 c.restore()
}
function draw(c,f,img,ent,opt={}){
 const p=pose(f,ent,opt.drive||0),phase=(ent?f-100:f)*2*PI/281,w=opt.bones?[]:null,fx=opt.fx!==false;
 const [s,y]=ent?camera(f):[1,405];
 c.save();c.translate(720,y);c.scale(s,s);c.translate(-720,-405);
 Lake.draw(c,f,img,ent,fx);
 hero(c,img,p,f,ent,phase,w);
 if(fx){
  const bank=gradients(c,[0,570],[0,855],['#83969800','#92a4a42b','#889a9b72','#90a2a256']);
  c.fillStyle=bank;c.fillRect(-240,570,1920,515);
 }
 Birds.draw(c,f,img,ent,fx,opt.bones);
 if(w)guide(c,p,w);
 c.restore();if(ent)Birds.fly(c,f,img,fx,opt.bones);
 return p
}
return {draw,pose}
})();
