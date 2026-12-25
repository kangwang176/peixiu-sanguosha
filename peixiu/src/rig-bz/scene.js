function makeScene(tex,cuts){
'use strict';
let ctx;const river=tex['river.webp'];
const pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
const curve=(a,b,x)=>ease((x-a)/(b-a)),rand=i=>{const q=sin(i*484.39+43)*45785.44;return q-Math.floor(q)};
const w=1440,h=810;
function push(){ctx.save()} function pop(){ctx.restore()}
function gradient(x,y,x2,y2,stops){
 const g=ctx.createLinearGradient(x,y,x2,y2);
 stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));return g;
}
function circle(x,y,r,fill,stroke,width=1){
 ctx.beginPath();ctx.arc(x,y,r,0,tau);if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
}
function poly(points,color,border,width=1){
 ctx.beginPath();for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);ctx.closePath();
 if(color){ctx.fillStyle=color;ctx.fill()}if(border){ctx.strokeStyle=border;ctx.lineWidth=width;ctx.stroke()}
}
function halo(x,y,rx,ry,color,A){
 if(A<=0)return;
 push();ctx.globalAlpha*=clamp(A);ctx.translate(x,y);ctx.scale(rx,ry);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,color);g.addColorStop(.38,color+'75');g.addColorStop(1,color+'00');
 ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);pop();
}
function inkRing(x,y,R,t,a){
 push();ctx.translate(x,y);ctx.globalAlpha*=a;
 for(const [r,str,l] of [[.81,'#dfbc72',1],[.97,'#e6c387',2],[1,'#f1d193',1]]){
  circle(0,0,R*r,null,str,l)
 }
 ctx.rotate(-t*.04);ctx.beginPath();
 for(let i=0;i<144;i++){
  ctx.rotate(tau/144);ctx.moveTo(0,-R*.975);ctx.lineTo(0,-R*(i%18===0?.84:i%6===0?.89:.94))
 }
 ctx.strokeStyle='#ffeeab';ctx.lineWidth=1.45;ctx.stroke();
 for(let i=0;i<8;i++){ctx.rotate(pi/4);poly([-5,-R,0,-R-10,5,-R,0,-R+10],'#f8d191')}
 pop();
}
function field(t,amplitude){
 push();ctx.translate(720,395);ctx.scale(1.012,1.012);ctx.translate(-720,-395);
 ctx.drawImage(river,0,0,w,h);
 // A short refracted strip travelling across the painted water.
 for(let j=559;j<810;j+=12){
  const dy=(j-559)/251;
  ctx.drawImage(river,0,j*river.height/810,river.width,12*river.height/810,sin(j*.097+2.4*t)*dy*2.5,j,w,12);
 }
 pop();
 halo(730,310,490,455,'#529bbe',.34);
 if(amplitude)inkRing(720,381,278,t,.12+amplitude*.17);
 halo(732,646,615,106,'#4ad0b1',amplitude*.42);
 push();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<64;i++){
  const u=rand(i+320),r=(rand(i+98)+t*(.029+.052*u))%1;
  const x=80+rand(i+1)*1280+Math.sin(t*.86+i)*27,y=759-r*652;
  const a=(.2+u*.7)*Math.sin(pi*r)*(.7+.3*Math.sin(4*t+i));
  ctx.globalAlpha=a;circle(x,y,.68+u*1.6,i%4?'#ffcc68':'#92efff');
  if(u>.77)halo(x,y,9,9,'#ff973c',.34);
 }
 pop();
}
function slash(t){
 const a=curve(.41,.61,t)*(1-curve(1.08,1.37,t));
 if(a<=.001)return;
 push();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;
 const f=curve(.44,1.03,t);
 function point(k){return [866+522*k,438-455*k+134*k*k]}
 for(let i=0;i<3;i++){
  ctx.beginPath();
  for(let j=0;j<=60;j++){
   const k=clamp(f-(60-j)*.011),[x,y]=point(k);ctx.lineTo(x,y+i*5*(1-k))
  }
  ctx.strokeStyle=gradient(868,420,1380,150,['#ffac1900','#ffc457b5','#fff7bf']);ctx.lineWidth=3.8-i*1.35;
  if(i===0){push();ctx.lineWidth=11;ctx.globalAlpha*=.16;ctx.stroke();pop()}
  ctx.stroke()
 }
 const [x,y]=point(f);halo(x,y,80,17,'#f0a234',.73);halo(x,y,13,42,'#fff6ac',.86);
 ctx.shadowBlur=0;
 for(let i=0;i<54;i++){
  const u=rand(i+18),k=f-u*.67;if(k<0)continue;
  const [x,y]=point(k);const dy=(rand(i)-.55)*123*u+u*u*18;
  circle(x,y+dy,1+rand(i+10)*1.55,'#ffe78e')
 }
 pop()
}
function reveal(t){
 const dt=t-1.06;if(dt<0)return;
 push();ctx.globalCompositeOperation='lighter';
 const k=clamp(dt/.88);
 halo(716,355,615,58,'#fbe780',Math.exp(-Math.pow((dt-.133)*12,2))*.68);
 halo(723,344,385,241,'#91f9ce',Math.exp(-Math.pow((dt-.16)*9,2))*.42);
 ctx.globalAlpha=Math.sin(pi*k)*.75;
 for(let i=0;i<78;i++){
  const angle=rand(i)*tau,speed=110+rand(i+332)*525,r=speed*(1-(1-k)**2);
  const x=729+r*cos(angle),y=345+r*sin(angle)*.6+85*k*k;
  if(Math.abs(x-720)<112&&y<270)continue;
  ctx.fillStyle=i%3?'#ffe68d':'#83fffa';ctx.fillRect(x,y,2.1,2.1+2.2*rand(i+18))
 }
 pop()
}
// The game uses a 1600 × 900 stage. The review rig uses 1440 × 810.
// Only the transparent night foreground is allowed through the portrait rim.
function paint(c,frame,pass='scene'){
 const action=frame<cuts.idle[0]?'entrance':frame<cuts.attack[0]?'idle':frame<cuts.skill[0]?'attack':'skill';
 const [start,end]=cuts[action];
 const f=Math.max(0,Math.min(frame-start,end-start-1)),t=f/30;
 ctx=c;
 push();ctx.scale(10/9,10/9);
 if(action==='entrance'||action==='idle'){
  if(pass!=='front')Day.draw(ctx,f,tex,action==='entrance');
 }else{
  const skill=action==='skill';
  if(pass!=='front')field(t,skill?.18+curve(1.01,1.34,t)*.62:.28);
  if(pass!=='back'){
   halo(650,715,222,24,'#020b13',.88);
   (skill?Puppet:Attack).draw(ctx,f,tex);
   if(skill)reveal(t);else slash(t);
  }
 }
 pop();ctx=null;
}
return {paint,backend:'canvas2d'};
}
