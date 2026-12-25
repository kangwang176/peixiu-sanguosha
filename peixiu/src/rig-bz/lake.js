/* 步丈山河。湖面、船舷、斗笠、灯架和两条蓝绸的独立运动。 */
const Lake=(()=>{
'use strict';
const {sin,cos,PI,max,min,abs,sqrt}=Math,turn=PI*2;
const sat=x=>max(0,min(1,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
const mix=(a,b,t)=>a+(b-a)*t;
function rnd(i){let a=sin(i*5313.587+314.5)*7129.3;return a-Math.floor(a)}
function grad(c,x,y,X,Y,stops){let g=c.createLinearGradient(x,y,X,Y);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
function path(c,p,fill,stroke,lineWidth){
 c.beginPath();for(let i=0;i<p.length;i++)c.lineTo(...p[i]);c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lineWidth||1;c.stroke()}
}
function bloom(c,x,y,r,s,col,alpha){
 if(alpha<=.001)return;
 c.save();c.translate(x,y);c.scale(r,s);c.globalAlpha*=sat(alpha);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,col);g.addColorStop(.4,col+'86');g.addColorStop(1,col+'00');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function water(c,scene,t,fx){
 // Offset only water scanlines below the rising shoreline. All phases are periodic in 281 frames.
 if(!fx){c.drawImage(scene,-208,-136);return}
 c.drawImage(scene,0,0,1856,548,-208,-136,1856,548);
 c.save();c.beginPath();c.moveTo(-204,266);c.lineTo(185,274);c.lineTo(826,337);c.lineTo(1130,344);
 c.lineTo(1641,398);c.lineTo(1641,1090);c.lineTo(-204,1090);c.closePath();c.clip();
 for(let y=266;y<1086;){
  let depth=sat((y-266)/420),h=y<530?7:y<774?10:18;
  let dx=(1+3.2*depth)*(sin(y*.095+t*4.0)+.76*sin(y*.034-t*3.0));
  let dy=(.44+1.1*depth)*sin(y*.156+2*t)+.68*sin(y*.047-t*3);
  c.drawImage(scene,8,y+136+dy,1840,h+2,-200+dx,y,1840,h+2);y+=h;
 }
 c.globalCompositeOperation='lighter';
 bloom(c,1004+33*sin(t*2),568+20*cos(3*t),372,191,'#76eae7',.13+.04*cos(3*t));
 for(let j=0;j<155;j++){
  const k=j%5,phase=turn*rnd(j+21),w=rnd(j+329),tau=t*(3+j%6)+phase,a=smooth((cos(tau)*.56+.52));
  if(a<.055)continue;
  const x=(k===0?(-170+357*rnd(j+104)):(722+885*rnd(j+104)))+17*sin(t*2+phase);
  const y=303+(.105*x)+346*rnd(j+49)**1.4+9*cos(t*2+phase)+3.5*sin(tau);
  const tilt=x<=360?-.14:(.08+.25*sat((y-352)/294)),len=3+(6+33*w*w)*(.52+.48*a);
  c.globalAlpha=.092*a*(.48+sat((y-303)/470));
  c.fillStyle=j%4?'#dcfff8':'#ffffff';
  c.beginPath();c.ellipse(x,y,len,1.04+.98*rnd(j+225),tilt,0,turn);c.fill();
  if(j%6===1)bloom(c,x,y,4+6*w,3,'#f1ffff',.83)
 }
 c.restore()
}
function interp(P,u){
 let q=sat(u)*(P.length-1),i=min(P.length-2,Math.floor(q)),s=q-i;
 let A=P[max(0,i-1)],B=P[i],D=P[i+1],E=P[min(P.length-1,i+2)];
 const sample=k=>B[k]+.5*s*(D[k]-A[k]+s*(2*A[k]-5*B[k]+4*D[k]-E[k]+s*(3*(B[k]-D[k])+E[k]-A[k])));
 return [sample(0),sample(1),sample(2)]
}
function ribbon(c,P,time,longTape){
 const a=[],b=[],shine=[],n=longTape?62:48;
 for(let j=0;j<=n;j++){
  const u=j/n,tau=6*time-u*10,dt=sin(tau)*.58+sin(4*time-u*15)*.42;
  const [x,y,width]=interp(P,u),[x2,y2]=interp(P,min(.99999,u+.004));
  const X=x+u*dt*(longTape?6:10);
  const Y=y+u*(dt*(longTape?11:20)+5*sin(3*time-9*u));
  const theta=j<n?Math.atan2(y2-y,x2-x):Math.PI;
  const radius=width*(1+.13*cos(tau+2.1))*.5*(.86+.19*sin(u*17+time*4+1.1));
  const nx=sin(theta)*radius,ny=-cos(theta)*radius;
  a.push([X+nx,Y+ny]);b.push([X-nx,Y-ny]);
  shine.push([X+.64*nx,Y+.64*ny])
 }
 const g=longTape?grad(c,1253,430,708,540,['#012e47','#145072','#2787ad','#1581a8','#0b6287','#27a2cc','#36a1c0']):
 grad(c,1265,452,1054,590,['#063049','#082c42','#07608c','#258bbe','#054462','#0c3c52']);
 path(c,a.concat(b.slice().reverse()),g,'#10364d55',.74);
 const h=grad(c,1245,424,987,579,['#03253c00','#0345622e','#99e9fd7e','#11577515','#95f7ff42']);
 path(c,shine.concat(b.slice().reverse()),h);
 c.beginPath();for(let p of b)c.lineTo(...p);c.strokeStyle='#122c4580';c.lineWidth=1.2;c.stroke();
}
function lamp(c,pieces,t,f,enter,bob){
 const settle=enter?1-smooth((f-6)/94):0;
 const tx=1.8*sin(2*t)+1.5*cos(5*t)-settle*(36+6*sin(f*.22));
 const ty=4.8*sin(2*t-1.1)+2.3*cos(3*t+1)+bob*.25-settle*(9-10*cos(.12*f));
 c.save();c.translate(tx,ty);
 const d=sin(3*t+1.9),wave=sin(4*t+.11);
 // Wind pulls the long ribbon behind the map and the shorter one below the staff.
 ribbon(c,[[1263,418,6],[1245,446,9],[1226,458,13],[1192,454+4*d,13],[1172,432,15],
  [1146,421+5*wave,10],[1103,420+4*d,7],[1078,426+6*wave,17],[1026,447+11*d,11],
  [966,467+10*wave,14],[899,495+13*d,9],[825,515+14*wave,14],[762,536+12*d,15],[692,549,.2]],t,true);
 ribbon(c,[[1267,427,10],[1263,450,12],[1256,467,7],[1233,470,3],[1205,482,9],[1174,486,7],
  [1158,495-4*wave,4],[1121,519+5*d,17],[1103,543,9],[1074,555,2],[1058,572,10],[1058,586,1]],t,false);
 const baseX=999-tx,baseY=827-ty+bob;
 bloom(c,baseX+4,baseY+6,27,20,'#21160f',.80);
 c.beginPath();c.ellipse(baseX+1,baseY+1,15,8,.48,0,turn);c.fillStyle='#23150f';c.fill();
 path(c,[[baseX-8,baseY],[1243,423],[1270,382],[1299,365],[1270,428],[baseX+11,baseY+8]],
   grad(c,1277,397,baseX,baseY,['#582f18','#2d2020','#30231d','#171817','#0e1115']),'#30262988',1);
 path(c,[[1244,429],[1275,380],[1281,383],[1254,433],[baseX-1,baseY+3],[baseX-8,baseY]],
   grad(c,1273,376,baseX,baseY,['#643719','#593a2d','#30231e','#040405']));
 path(c,[[baseX-7,baseY],[1248,426],[1251,421],[baseX-4,baseY]],'#a4755166');
 // A small flax binding below the blue scarf.
 c.save();c.translate(1092-.64*tx-.42*ty,675);c.rotate(.04*sin(5*t));
 path(c,[[0,-4],[-24,8],[-43,12],[-83,5],[-54,15],[-34,15],[-10,12],[4,7]],grad(c,-83,5,-7,9,['#a2a293','#e7dfd0','#8a796b']));
 path(c,[[4,4],[-13,21+4*d],[-32,25],[-61,23+5*d],[-94,35+6*d],[-81,23+5*d],[-55,20],[-34,23],[-12,17+3*d]],'#cdc2b2');
 path(c,[[-8,-6],[4,-1],[17,-3],[10,9],[-2,11],[-12,6]],'#afa18f');c.restore();
 // Offset only the paper shade, retaining the fabric knot at the staff.
 const angle=.013*sin(4*t-.99)+.011*sin(7*t+.3);
 c.save();c.translate(1290,383);c.rotate(angle);c.translate(-1290,-383);
 c.drawImage(pieces,0,0,233,229,1154,210,233,229);
 c.globalCompositeOperation='screen';
 bloom(c,1279,319,101,80,'#ffc866',.11+.04*sin(6*t));
 bloom(c,1278,322,42,37,'#ffdd8c',.11+.066*sin(6*t));
 c.restore();c.restore()
}
// Track the shore independently from the nearer hull. The anchor is the
// corner of the colonnade, (788,252) in the rest view. The first two knots
// allow for the missing area on the far left of the wide-angle source.
const bankKeys=[
 [0,.848,.882,811,171.9],[4,.853,.906,809.9,172.2],[8,.863,.935,806.5,177.1],
 [12,.881,.968,802.5,186],[16,.909,.990,798.6,196.3],[20,.939,1.015,794.4,207],
 [24,.972,1.040,790.2,217.2],[28,1.002,1.069,786.7,225.6],[32,1.031,1.093,784,231.6],
 [40,1.079,1.126,781.3,241.3],[44,1.099,1.138,781.1,246.6],[52,1.131,1.155,782.3,256.8],
 [60,1.154,1.165,785.1,264.7],[68,1.171,1.173,788.1,267.1],[72,1.177,1.176,789.7,265],
 [76,1.178,1.177,791,261.4],[80,1.160,1.158,791.3,257.5],[84,1.125,1.123,790.9,254.9],
 [92,1.043,1.042,789.2,252.5],[96,1.014,1.013,788.4,252.2],[100,1,1,788,252]
];
function bankCamera(c,f){
 const [s,y]=Glide.camera(f),[sx,sy,tx,ty]=Glide.curve(bankKeys,f);
 const tilt=1-smooth(f/70);
 c.translate(720+(tx-720)/s,405+(ty-y)/s);
 c.transform(sx/s,-.005*tilt/s,-.009*tilt/s,sy/s,0,0);
 c.translate(-788,-252)
}
function draw(c,f,img,entrance=false,fx=true){
 const scene=img['lake-valley.webp'],boat=img['lake-boat.webp'],pieces=img['lake-pieces.webp'];
 const t=(entrance?f-100:f)*turn/281;
 const bob=4.2*sin(2*t-.22)+2.6*sin(5*t+.3);
 c.save();
 c.save();if(entrance)bankCamera(c,f);
 water(c,scene,t,fx);c.restore();
 c.save();c.translate(480,411+bob);c.rotate(.006*sin(2*t)+.002*cos(5*t));
 c.translate(-480,-411);
 c.drawImage(boat,44,236);
 c.save();c.translate(338+2*sin(4*t),293);c.rotate(.035*sin(t*2+.47));c.translate(-338,-293);
 c.drawImage(pieces,249,0,279,229,208,218,279,229);
 c.restore();c.restore();
 lamp(c,pieces,t,f,entrance,bob);
 c.restore()
}
return {draw}
})();
