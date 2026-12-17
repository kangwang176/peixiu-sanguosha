'use strict';
/* 裴秀三品阶实时动皮与破框特效引擎（纯离线 Canvas 2D，零外部依赖）
 * - 限定动皮「尺素山河」：11 层独立亚像素精抠骨骼（东堂云海青绿留白 + 立体 S 形《禹贡》长卷 + 计里画方金线 + 攻击单道青金墨弧 + 局内技能/出杀联动）
 * - 传说皮肤「行舆开秘」：真 10 层独立抠图骨骼（原图红穗 + 隶书十六州城楼背景 + 动/静一键切换）
 * - 经典静态「地载十六州」：纯静态魏蓝经典立绘
 */
const LiveSkin=(()=>{
 const WIDE_RIG=/*WIDE_RIG_START*/null/*WIDE_RIG_END*/;
 const CHISU_RIG=/*CHISU_RIG_START*/null/*CHISU_RIG_END*/;
 const W=1344,H=756,OX=188,OY=106,BW=W+OX*2,BH=H+OY*2;
 const PROVINCES=['冀','幽','并','雍','凉','司','豫','兖','青','徐','扬','荆','益','交','宁','秦'];
 const SIX_PRINCIPLES=['分率','准望','道里','高下','方邪','迂直'];

 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const lerp=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
 const gauss=(dx,dy,rx,ry)=>Math.exp(-0.5*((dx/rx)*(dx/rx)+(dy/ry)*(dy/ry)));
 const easeOutCubic=t=>1-Math.pow(1-clamp(t,0,1),3);
 const easeInOut=t=>{t=clamp(t,0,1);return t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2};
 const easeInOutCubic=t=>{t=clamp(t,0,1);return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};

 // ==================== 1. 静态资源按需加载 ====================
 const rigImgs={};
 const rigKeys=WIDE_RIG&&WIDE_RIG.assets?Object.keys(WIDE_RIG.assets):[];
 let rigLoaded=0,rigLoading=false;

 const chisuImgs={};
 const chisuKeys=CHISU_RIG&&CHISU_RIG.assets?Object.keys(CHISU_RIG.assets):[];
 let chisuLoaded=0,chisuLoading=false;

 const defImg=typeof Image!=='undefined'?new Image():null;
 let defReady=false,defLoading=false;

 function loadRig(){
  if(!WIDE_RIG||!rigKeys.length||rigLoaded>=rigKeys.length||rigLoading||typeof Image==='undefined')return;
  rigLoading=true;
  for(const k of rigKeys){
   const im=new Image();
   im.onload=()=>{
    rigLoaded++;
    if(rigLoaded>=rigKeys.length){rigLoading=false;renderAll(performance.now());tickCheck()}
   };
   im.onerror=()=>{rigLoading=false};
   im.src=WIDE_RIG.assets[k];
   rigImgs[k]=im;
  }
 }

 function loadChisu(){
  if(!CHISU_RIG||!chisuKeys.length||chisuLoaded>=chisuKeys.length||chisuLoading||typeof Image==='undefined')return;
  chisuLoading=true;
  for(const k of chisuKeys){
   const im=new Image();
   im.onload=()=>{
    chisuLoaded++;
    if(chisuLoaded>=chisuKeys.length){chisuLoading=false;renderAll(performance.now());tickCheck()}
   };
   im.onerror=()=>{chisuLoading=false};
   im.src=CHISU_RIG.assets[k];
   chisuImgs[k]=im;
  }
 }

 function loadDefault(){
  if(!defImg||defReady||defLoading||typeof document==='undefined')return;
  defLoading=true;
  const raw=getComputedStyle(document.documentElement).getPropertyValue('--portraits')||'';
  const m=raw.match(/url\((['"]?)(.*?)\1\)/);
  if(!m||!m[2]){defLoading=false;return}
  defImg.onload=()=>{defReady=true;defLoading=false;renderAll(performance.now());tickCheck()};
  defImg.onerror=()=>{defLoading=false};
  defImg.src=m[2];
 }

 // ==================== 2. 粒子与星轨池 ====================
 const glyphs=PROVINCES.map((ch,i)=>({
  ch,
  angle:(i/PROVINCES.length)*Math.PI*2,
  speed:0.24+(i%3)*0.04,
  rx:430+(i%4)*55,
  ry:82+(i%3)*26,
  cy:475+((i%5)-2)*32,
  tilt:-0.11+((i%3)-1)*0.04,
  size:26+(i%4)*5,
  phase:i*1.13
 }));

 const sandParticles=Array.from({length:92},(_,i)=>({
  u:(i*0.3719)%1,
  lane:(i*0.61803)%1,
  speed:0.14+((i*17)%11)*0.021,
  len:18+((i*13)%15)*3.4,
  w:1.1+((i*7)%5)*0.55,
  phase:i*1.27,
  color:i%4===0?'255,244,198':i%4===1?'246,198,108':i%4===2?'118,224,238':'228,158,64',
  alpha:0.24+((i*11)%7)*0.075
 }));

 const motes=Array.from({length:34},(_,i)=>({
  x:(i*197.3)%W,
  y:90+((i*143.7)%(H-140)),
  vy:14+(i%7)*4.5,
  vx:10+(i%5)*5,
  r:1.3+(i%4)*0.7,
  phase:i*1.71,
  cyan:i%5===0
 }));

 const birds=Array.from({length:6},(_,i)=>({
  x:160+i*74,
  y:195+(i%3)*26,
  speed:14+(i%3)*4,
  scale:0.55+(i%3)*0.18,
  phase:i*1.4
 }));

 const scrollMotes=Array.from({length:28},(_,i)=>({
  u:0.06+((i*0.371)%0.88),
  v:0.46+((i*0.293)%0.34),
  speed:0.036+((i*13)%7)*0.008,
  drift:0.014+((i*19)%5)*0.004,
  r:1.0+((i*7)%4)*0.45,
  phase:i*1.61,
  jade:i%3===0
 }));

 // 《尺素山河》克制粒子池（仅 16 粒慢飘暖金微尘 + 10 滴水墨金珠）
 const chisuGoldDust=Array.from({length:16},(_,i)=>({
  x:110+((i*89)%720),
  y:260+((i*53)%340),
  vx:-10-(i%4)*4,
  vy:-9-(i%5)*3.5,
  r:1.4+(i%3)*0.65,
  phase:i*1.47,
  cyan:i%3===0
 }));
 const chisuInkDrops=Array.from({length:10},(_,i)=>({
  u:0.14+(i/10)*0.72,
  ang:-2.45+((i%5)-2)*0.24,
  spd:68+(i%4)*38,
  r:2.0+(i%3)*1.2,
  gold:i%2===0
 }));

 function makeBurstPool(kind,countGlyph,countSpark,wideMode){
  const pool=kind==='skill'?[...PROVINCES,...SIX_PRINCIPLES]:[...PROVINCES,'杀','破','图','山','河','州'];
  const bg=[],bs=[];
  for(let i=0;i<countGlyph;i++){
   const ang=kind==='skill'
    ?(i/countGlyph)*Math.PI*2
    :(-0.52+(i/countGlyph)*1.04)+(i%2?0:Math.PI);
   bg.push({
    ch:pool[i%pool.length],
    x:wideMode?(kind==='skill'?760:680):0,
    y:wideMode?(kind==='skill'?280:350):0,
    ang,
    vx:Math.cos(ang)*(kind==='skill'?260+(i%5)*85:540+(i%6)*120),
    vy:Math.sin(ang)*(kind==='skill'?190+(i%4)*65:220+(i%5)*70)-(kind==='skill'?60:30),
    size:28+(i%4)*10,
    rot:((i%5)-2)*0.14,
    cyan:i%3===0,
    delay:(i%5)*0.042
   });
  }
  for(let i=0;i<countSpark;i++){
   const a=(i/countSpark)*Math.PI*2+(i%3)*0.17;
   const spd=kind==='skill'?240+(i%7)*90:480+(i%9)*130;
   bs.push({
    x:wideMode?(kind==='skill'?722:700):0,
    y:wideMode?(kind==='skill'?170:310):0,
    a,
    vx:Math.cos(a)*spd*(kind==='attack'?1.45:1),
    vy:Math.sin(a)*spd*(kind==='attack'?0.65:1),
    len:12+(i%6)*8,
    w:1.4+(i%4)*0.9,
    cyan:i%3===0,
    ink:kind==='attack'&&i%5===0
   });
  }
  return {glyphs:bg,sparks:bs};
 }

 // ==================== 3. 通用绘制原语 ====================
 function drawTexTri(ctx,img,sx0,sy0,sx1,sy1,sx2,sy2,dx0,dy0,dx1,dy1,dx2,dy2){
  const cx=(dx0+dx1+dx2)/3,cy=(dy0+dy1+dy2)/3;
  const pad=(x,y)=>{const vx=x-cx,vy=y-cy,len=Math.hypot(vx,vy)||1;return [x+vx/len*0.85,y+vy/len*0.85]};
  const [px0,py0]=pad(dx0,dy0),[px1,py1]=pad(dx1,dy1),[px2,py2]=pad(dx2,dy2);
  const u1=sx1-sx0,v1=sy1-sy0,u2=sx2-sx0,v2=sy2-sy0;
  const det=u1*v2-u2*v1;
  if(Math.abs(det)<1e-4)return;
  const p1=dx1-dx0,p2=dx2-dx0,q1=dy1-dy0,q2=dy2-dy0;
  const a=(p1*v2-p2*v1)/det,b=(u1*p2-u2*p1)/det,c=dx0-a*sx0-b*sy0;
  const d=(q1*v2-q2*v1)/det,e=(u1*q2-u2*q1)/det,f=dy0-d*sx0-e*sy0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(px0,py0);ctx.lineTo(px1,py1);ctx.lineTo(px2,py2);ctx.closePath();
  ctx.clip();
  ctx.transform(a,d,b,e,c,f);
  ctx.drawImage(img,0,0);
  ctx.restore();
 }

 function drawRibbonStripMesh(ctx,img,m,cols,deformFn,rows=3){
  const iw=img.width,ih=img.height;
  const n=(cols+1)*(rows+1);
  const gx=new Float32Array(n),gy=new Float32Array(n);
  const sx=new Float32Array(n),sy=new Float32Array(n);
  for(let r=0;r<=rows;r++){
   const v=r/rows;
   for(let c=0;c<=cols;c++){
    const u=c/cols,i=r*(cols+1)+c;
    const [dx,dy]=deformFn(u,v);
    sx[i]=u*iw;sy[i]=v*ih;
    gx[i]=m.x+u*m.w+dx;gy[i]=m.y+v*m.h+dy;
   }
  }
  for(let r=0;r<rows;r++){
   for(let c=0;c<cols;c++){
    const i0=r*(cols+1)+c,i1=i0+1,i2=i0+cols+1,i3=i2+1;
    drawTexTri(ctx,img,sx[i0],sy[i0],sx[i1],sy[i1],sx[i2],sy[i2],gx[i0],gy[i0],gx[i1],gy[i1],gx[i2],gy[i2]);
    drawTexTri(ctx,img,sx[i1],sy[i1],sx[i3],sy[i3],sx[i2],sy[i2],gx[i1],gy[i1],gx[i3],gy[i3],gx[i2],gy[i2]);
   }
  }
 }

 function xfPt(px,py,tx,ty,rot,sx,sy,x,y){
  const lx=(x-px)*sx,ly=(y-py)*sy;
  const ca=Math.cos(rot),sa=Math.sin(rot);
  return [px+tx+lx*ca-ly*sa,py+ty+lx*sa+ly*ca];
 }

 function drawDeformedMesh(ctx,img,m,cols,rows,vertexFn){
  if(!img||!m)return;
  const iw=img.width,ih=img.height;
  const n=(cols+1)*(rows+1);
  const gx=new Float32Array(n),gy=new Float32Array(n);
  const sx=new Float32Array(n),sy=new Float32Array(n);
  for(let r=0;r<=rows;r++){
   const v=r/rows;
   for(let c=0;c<=cols;c++){
    const u=c/cols,i=r*(cols+1)+c;
    sx[i]=u*iw;sy[i]=v*ih;
    const [wx,wy]=vertexFn(u,v,m.x+u*m.w,m.y+v*m.h);
    gx[i]=wx;gy[i]=wy;
   }
  }
  for(let r=0;r<rows;r++){
   for(let c=0;c<cols;c++){
    const i0=r*(cols+1)+c,i1=i0+1,i2=i0+cols+1,i3=i2+1;
    drawTexTri(ctx,img,sx[i0],sy[i0],sx[i1],sy[i1],sx[i2],sy[i2],gx[i0],gy[i0],gx[i1],gy[i1],gx[i2],gy[i2]);
    drawTexTri(ctx,img,sx[i1],sy[i1],sx[i3],sy[i3],sx[i2],sy[i2],gx[i1],gy[i1],gx[i3],gy[i3],gx[i2],gy[i2]);
   }
  }
 }

 function drawPivoted(ctx,img,m,px,py,tx,ty,rot,sx=1,sy=1){
  if(!img||!m)return;
  ctx.save();
  ctx.translate(px+tx,py+ty);
  ctx.rotate(rot);
  ctx.scale(sx,sy);
  ctx.drawImage(img,m.x-px,m.y-py,m.w,m.h);
  ctx.restore();
 }

 function drawTaperedRibbon(ctx,pts,maxW,col0,col1,col2){
  if(pts.length<3)return;
  const left=[],right=[];
  for(let i=0;i<pts.length;i++){
   const u=i/(pts.length-1);
   const prev=pts[Math.max(0,i-1)],next=pts[Math.min(pts.length-1,i+1)];
   const tx=next[0]-prev[0],ty=next[1]-prev[1];
   const len=Math.hypot(tx,ty)||1;
   const nx=-ty/len,ny=tx/len;
   const halfW=Math.sin(Math.pow(u,0.85)*Math.PI)*maxW*0.5;
   left.push([pts[i][0]+nx*halfW,pts[i][1]+ny*halfW]);
   right.push([pts[i][0]-nx*halfW,pts[i][1]-ny*halfW]);
  }
  const p0=pts[0],p1=pts[pts.length-1];
  const grd=ctx.createLinearGradient(p0[0],p0[1],p1[0],p1[1]);
  grd.addColorStop(0,col0);grd.addColorStop(0.52,col1);grd.addColorStop(1,col2);
  ctx.fillStyle=grd;
  ctx.beginPath();
  ctx.moveTo(left[0][0],left[0][1]);
  for(let i=1;i<left.length;i++)ctx.lineTo(left[i][0],left[i][1]);
  for(let i=right.length-1;i>=0;i--)ctx.lineTo(right[i][0],right[i][1]);
  ctx.closePath();
  ctx.fill();
 }

 function sandY(u,lane,t,surge=0){
  const base=545-52*Math.sin(u*Math.PI*1.12)+46*Math.sin((u-0.55)*3.1);
  const spread=(lane-0.5)*110;
  const wave=(14+surge*18)*Math.sin(t*2.8-u*8.2+lane*6.28);
  return base+spread+wave;
 }

 function drawCompass(ctx,cx,cy,R,t,alpha,jadeTone=false){
  if(alpha<=0.005)return;
  ctx.save();
  ctx.translate(cx,cy);
  ctx.globalCompositeOperation='screen';
  ctx.save();
  ctx.rotate(t*0.14);
  ctx.strokeStyle=jadeTone?`rgba(168,242,206,${(alpha*0.85).toFixed(3)})`:`rgba(246,214,132,${(alpha*0.85).toFixed(3)})`;
  ctx.lineWidth=1.8;
  ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle=jadeTone?`rgba(244,218,128,${(alpha*0.7).toFixed(3)})`:`rgba(128,224,242,${(alpha*0.65).toFixed(3)})`;
  ctx.lineWidth=1.2;
  ctx.setLineDash([8,6]);
  ctx.beginPath();ctx.arc(0,0,R*0.86,0,Math.PI*2);ctx.stroke();
  ctx.setLineDash([]);
  for(let i=0;i<24;i++){
   const a=(i/24)*Math.PI*2;
   const r0=i%6===0?R*0.78:R*0.90;
   ctx.beginPath();ctx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);ctx.lineTo(Math.cos(a)*R,Math.sin(a)*R);ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.rotate(-t*0.22);
  ctx.strokeStyle=`rgba(255,232,166,${(alpha*0.7).toFixed(3)})`;
  ctx.lineWidth=1.3;
  ctx.beginPath();ctx.arc(0,0,R*0.62,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle=jadeTone?`rgba(124,232,188,${(alpha*0.45).toFixed(3)})`:`rgba(116,222,240,${(alpha*0.45).toFixed(3)})`;
  for(let k=-2;k<=2;k++){
   const p=k*R*0.24;
   const half=Math.sqrt(Math.max(0,(R*0.62)*(R*0.62)-p*p));
   ctx.beginPath();ctx.moveTo(-half,p);ctx.lineTo(half,p);ctx.stroke();
   ctx.beginPath();ctx.moveTo(p,-half);ctx.lineTo(p,half);ctx.stroke();
  }
  ctx.font=`700 ${Math.round(R*0.11)}px STKaiti,KaiTi,serif`;
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=`rgba(255,240,188,${(alpha*0.95).toFixed(3)})`;
  SIX_PRINCIPLES.forEach((txt,i)=>{
   const a=(i/6)*Math.PI*2;
   ctx.save();ctx.rotate(a);ctx.fillText(txt,0,-R*0.74);ctx.restore();
  });
  ctx.restore();
  ctx.restore();
 }

 function drawOrbitGlyphs(ctx,t,back,boost,opts={}){
  const cx=opts.cx??755,rxScale=opts.rxScale??1,ryScale=opts.ryScale??1,szScale=opts.szScale??1,jade=!!opts.jade;
  ctx.save();
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const g of glyphs){
   const a=g.angle+t*(g.speed+boost*0.45);
   const z=Math.sin(a);
   if(back?z>=0:z<0)continue;
   const ex=Math.cos(a)*g.rx*rxScale;
   const ey=z*g.ry*ryScale;
   const x=cx+ex*Math.cos(g.tilt)-ey*Math.sin(g.tilt);
   const y=(opts.cyBase??g.cy)+ex*Math.sin(g.tilt)+ey*Math.cos(g.tilt)+Math.sin(t*2+g.phase)*7;
   const depth=(z+1)*0.5;
   const sc=(0.62+depth*0.52+boost*0.18)*szScale;
   const alpha=(back?0.18+depth*0.24:0.34+depth*0.44)*(0.72+0.28*Math.sin(t*2.4+g.phase))+boost*0.28;
   ctx.save();
   ctx.translate(x,y);
   ctx.scale(sc,sc);
   ctx.font=`700 ${g.size}px STKaiti,KaiTi,"Songti SC",serif`;
   ctx.shadowColor=depth>0.55?'rgba(255,196,72,0.85)':(jade?'rgba(92,232,178,0.65)':'rgba(92,216,242,0.65)');
   ctx.shadowBlur=10+boost*12;
   ctx.fillStyle=depth>0.45
    ?`rgba(255,240,186,${clamp(alpha,0,0.96).toFixed(3)})`
    :(jade?`rgba(176,248,214,${clamp(alpha,0,0.85).toFixed(3)})`:`rgba(176,238,248,${clamp(alpha,0,0.85).toFixed(3)})`);
   ctx.fillText(g.ch,0,0);
   ctx.restore();
  }
  ctx.restore();
 }

 // 4×实测精准对齐的官图柔羽化写实眨眼眼皮（直接绑定连续网格变形后的真实眼眶中心，零漂移、零生硬裁切边！）
 function drawOfficialBlink(ctx,t,deformPt){
  const cycle=t%4.3;
  let cl=0;
  if(cycle>3.84&&cycle<4.02)cl=Math.sin(((cycle-3.84)/0.18)*Math.PI);
  else if(cycle>4.10&&cycle<4.26&&Math.floor(t/4.3)%3===1)cl=Math.sin(((cycle-4.10)/0.16)*Math.PI);
  if(cl<=0.02)return;
  const eyes=[
   {x:656.0,y:224.0,rx:8.2,ry:3.8,ang:-0.52,c0:'208,162,144',c1:'178,128,112',c2:'148,98,84'},
   {x:679.5,y:207.5,rx:8.8,ry:4.0,ang:-0.60,c0:'192,144,126',c1:'162,114,98', c2:'134,88,74'}
  ];
  ctx.save();
  for(const e of eyes){
   const [ex,ey]=deformPt(e.x,e.y);
   const [rxP,ryP]=deformPt(e.x+10,e.y);
   const dAng=Math.atan2(ryP-ey,rxP-ex);
   ctx.save();
   ctx.translate(ex,ey);
   ctx.rotate(e.ang+dAng);
   const lidH=e.ry*(0.55+0.72*cl);
   const lidY=-e.ry*0.58+e.ry*0.52*cl;
   ctx.save();
   ctx.translate(0,lidY);
   ctx.scale(e.rx*1.18,lidH);
   const lg=ctx.createRadialGradient(0,-0.15,0.12,0,0,1.0);
   lg.addColorStop(0.00,`rgba(${e.c0},${(0.98*cl).toFixed(3)})`);
   lg.addColorStop(0.56,`rgba(${e.c1},${(0.92*cl).toFixed(3)})`);
   lg.addColorStop(0.82,`rgba(${e.c2},${(0.55*cl).toFixed(3)})`);
   lg.addColorStop(1.00,`rgba(${e.c2},0)`);
   ctx.fillStyle=lg;
   ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
   ctx.restore();
   if(cl>0.25){
    ctx.strokeStyle=`rgba(102,60,48,${(0.32*cl).toFixed(3)})`;
    ctx.lineWidth=0.8;ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(-e.rx*0.65,-e.ry*0.35+cl*0.8);
    ctx.quadraticCurveTo(0,-e.ry*0.85+cl*1.1,e.rx*0.65,-e.ry*0.35+cl*0.8);
    ctx.stroke();
   }
   const lashY=-e.ry*0.65+e.ry*1.30*cl;
   const arch=-e.ry*0.45*(1-cl)+e.ry*0.38*cl;
   ctx.save();
   ctx.strokeStyle=`rgba(38,18,13,${(0.72+0.18*cl).toFixed(3)})`;
   ctx.shadowColor=`rgba(48,24,18,${(0.45*cl).toFixed(3)})`;
   ctx.shadowBlur=1.5;ctx.lineCap='round';ctx.lineWidth=1.15+0.25*cl;
   ctx.beginPath();
   ctx.moveTo(-e.rx*0.84,lashY-0.35*cl);
   ctx.quadraticCurveTo(0,lashY+arch,e.rx*0.84,lashY-0.35*cl);
   ctx.stroke();
   ctx.restore();
   ctx.restore();
  }
  ctx.restore();
 }

 // ==================== 4. 传说动皮「行舆开秘」10 层零断层高清骨骼 + 动/静双态渲染 ====================
 function makeOfficialHeroDeformer(t){
  const breath=Math.sin(t*1.48);
  const sway=Math.sin(t*0.78);
  const heroTy=-4.2*breath;
  const heroTx=2.4*sway;
  const heroRot=0.0085*Math.sin(t*0.78+0.25);
  const headTilt=0.016*Math.sin(t*0.72+0.35);
  return (x,y)=>{
   // 1. 整体自然呼吸与稳重微摇（底部渐归零，下摆紧贴底边绝不悬空）
   const groundW=1-smooth(650,756,y)*0.78;
   const chestW=gauss(x-712,y-335,175,125);
   let [bx,by]=xfPt(740,560,heroTx*groundW,heroTy*groundW,heroRot*groundW,1+0.005*breath*chestW,1+0.010*breath*chestW,x,y);

   // 2. 头部+端正头冠+护额笔手整体 C² 柔顺微俯仰（绝不扭歪帽子、绝不与额头/袖子错位断层！）
   const headW=gauss(x-668,y-196,98,74)*(1-smooth(248,298,y));
   if(headW>0.002){
    const [hx,hy]=xfPt(695,274,0,0,headTilt*headW,1,1,bx,by);
    bx=hx;by=hy;
   }

   // 3. 右臂宽袖垂摆连续柔浪（单一完整官图贴图上的 C² 连续场，数学上 0% 胳膊袖子断层！）
   const slvW=gauss(x-576,y-328,48,34)*smooth(276,306,y)*(1-smooth(366,396,y));
   if(slvW>0.002){
    bx+=3.8*slvW*Math.sin(t*2.15-(x-520)*0.032);
    by+=4.2*slvW*Math.cos(t*2.15-(x-520)*0.028);
   }

   // 4. 左手书卷随呼吸柔和微提（连续平滑无接缝）
   const scrollW=smooth(815,865,x)*gauss(0,y-245,1,68);
   if(scrollW>0.002){
    bx+=1.6*scrollW*Math.sin(t*1.48-0.55);
    by+=-2.8*scrollW*Math.sin(t*1.48-0.55);
   }

   // 5. 右腋下垂发发梢微拂
   const hairLW=smooth(336,368,y)*(1-smooth(402,424,y))*gauss(x-618,0,28,1);
   if(hairLW>0.002){
    bx+=4.6*hairLW*Math.sin(t*2.35-(y-335)*0.055);
    by+=2.0*hairLW*Math.cos(t*2.35);
   }
   return [bx,by];
  };
 }

 function drawXingyuScene(ctx,t,params){
  if(rigLoaded<rigKeys.length||!WIDE_RIG)return;
  const META=WIDE_RIG.meta;
  const {
   cw,ch,wide=false,
   heroAlpha=1,shakeX=0,shakeY=0,
   xray=false,isWelcome=false,
   staticMode=isLegStatic()
  }=params;

  ctx.save();
  if(!wide){
   // 严格保留 1.00× 官方原版人物比例映射至 3:4 武将立绘与封面画幅（补全伞顶自然越出 y=0，呼吸绝无平切）
   const aspect=cw/Math.max(1,ch);
   const camH=isWelcome?744:738;
   const camW=Math.min(1300,camH*aspect);
   const camCenterX=isWelcome?696:704;
   const camX=clamp(camCenterX-camW*0.5,0,W-camW);
   const camY=isWelcome?6:14;
   const scX=cw/camW,scY=ch/camH;
   ctx.scale(scX,scY);
   ctx.translate(-camX+shakeX,-camY+shakeY);
  }else{
   const scX=cw/W,scY=ch/H;
   ctx.scale(scX,scY);
   ctx.translate(shakeX,shakeY);
  }

  // Z=0: 洁净山河峡谷底图 + 清晰「华文新魏」十六州古印浮层（严格同坐标 0px 偏移，彻底零重影零模糊！）
  const bgScale=staticMode?1.0:(1.018+0.006*Math.sin(t*0.58));
  const bgPanX=staticMode?0:(3.6*Math.sin(t*0.40));
  const bgPanY=staticMode?0:(2.0*Math.cos(t*0.50));
  ctx.save();
  ctx.translate(W/2+bgPanX,H/2+bgPanY);
  ctx.scale(bgScale,bgScale);
  ctx.drawImage(rigImgs.bg,-W/2,-H/2,W,H);
  if(rigImgs.seals_glow){
   const pulse=staticMode?0:Math.sin(t*1.15);
   ctx.save();
   // Pass 1: subtle anchor (0.24) so strokes stay crisp over bright cream clouds
   ctx.globalAlpha=0.24;
   ctx.drawImage(rigImgs.seals_glow,-W/2,-H/2,W,H);
   // Pass 2: True Optical Screen (0.78) — warm golden photon light emission matching original art
   ctx.globalCompositeOperation='screen';
   ctx.globalAlpha=staticMode?0.78:clamp(0.76+0.06*pulse,0.68,0.84);
   ctx.drawImage(rigImgs.seals_glow,-W/2,-H/2,W,H);
   // Pass 3: Whisper-soft Linear Dodge shimmer
   ctx.globalCompositeOperation='lighter';
   ctx.globalAlpha=staticMode?0.04:clamp(0.055+0.035*pulse,0.02,0.10);
   ctx.drawImage(rigImgs.seals_glow,-W/2,-H/2,W,H);
   ctx.restore();
  }
  ctx.restore();

  if(!staticMode){
   ctx.save();
   ctx.globalCompositeOperation='screen';
   const sunA=0.09+0.04*Math.sin(t*1.15);
   const sg=ctx.createRadialGradient(wide?270:520,wide?95:115,20,wide?340:560,wide?210:210,wide?560:400);
   sg.addColorStop(0,`rgba(255,244,200,${sunA.toFixed(3)})`);
   sg.addColorStop(0.5,`rgba(246,196,112,${(sunA*0.45).toFixed(3)})`);
   sg.addColorStop(1,'rgba(246,196,112,0)');
   ctx.fillStyle=sg;
   ctx.fillRect(0,0,W,H);
   ctx.restore();

   if(wide){
    ctx.save();
    ctx.strokeStyle='rgba(72,48,28,0.42)';ctx.lineWidth=1.45;
    for(const b of birds){
     const bx=((b.x+t*b.speed)%620)+60;
     const by=b.y+Math.sin(t*1.4+b.phase)*7;
     const flap=Math.sin(t*7.2+b.phase)*4.2*b.scale;
     ctx.beginPath();
     ctx.moveTo(bx-8*b.scale,by+flap);
     ctx.quadraticCurveTo(bx-3*b.scale,by-3*b.scale,bx,by);
     ctx.quadraticCurveTo(bx+3*b.scale,by-3*b.scale,bx+8*b.scale,by+flap);
     ctx.stroke();
    }
    ctx.restore();
   }
  }

  ctx.save();
  ctx.globalAlpha=heroAlpha;

  if(staticMode){
   // ==================== 传说静态态：100% 零变形 10 层高清原画合图 ====================
   const sKeys=['leg_bell_rod','leg_bell_pendulum','leg_umbrella','leg_ribbon','leg_hair_right','leg_grey_ribbon','leg_lower_robe','leg_cloak_right','leg_upper_body','leg_tassel'];
   for(const k of sKeys){if(rigImgs[k]&&META[k]){const m=META[k];ctx.drawImage(rigImgs[k],m.x,m.y,m.w,m.h)}}
   if(rigImgs.fg_sand&&META.fg_sand){
    const m=META.fg_sand;ctx.save();ctx.globalAlpha=0.74*heroAlpha;
    ctx.drawImage(rigImgs.fg_sand,m.x,m.y,m.w,m.h);ctx.restore();
   }
   ctx.restore();
  }else{
   // ==================== 传说动态态：10 层零断层分层联动骨骼（高清细节 + 亚像素无绿边） ====================
   const deformHero=makeOfficialHeroDeformer(t);
   const breath=Math.sin(t*1.48),sway=Math.sin(t*0.78);
   const heroTy=-4.2*breath,heroTx=2.4*sway,heroRot=0.0085*Math.sin(t*0.78+0.25);

   // Z=1..3: 完整独立竹背舆 + 补全圆弧油纸伞顶 + 曲竹青铜风铃（真实阻尼钟摆）
   const umbTx=heroTx*0.86+1.8*Math.sin(t*0.72-0.65);
   const umbTy=heroTy*0.86-1.2*Math.sin(t*1.48-0.55);
   const umbRot=heroRot*0.84+0.008*Math.sin(t*0.78-0.5);
   if(rigImgs.leg_bell_rod&&META.leg_bell_rod){
    drawPivoted(ctx,rigImgs.leg_bell_rod,META.leg_bell_rod,730,360,umbTx,umbTy,umbRot);
   }
   if(rigImgs.leg_bell_pendulum&&META.leg_bell_pendulum){
    const bp=META.leg_bell_pendulum;
    const bellPiv=xfPt(730,360,umbTx,umbTy,umbRot,1,1,bp.px,bp.py);
    const bellSwing=0.088*Math.sin(t*1.95-0.55)+0.024*Math.sin(t*3.9)-umbRot*1.45;
    drawPivoted(ctx,rigImgs.leg_bell_pendulum,bp,bp.px,bp.py,bellPiv[0]-bp.px,bellPiv[1]-bp.py,bellSwing);
   }
   if(rigImgs.leg_umbrella&&META.leg_umbrella){
    drawPivoted(ctx,rigImgs.leg_umbrella,META.leg_umbrella,730,360,umbTx,umbTy,umbRot);
   }

   // Z=4: 官方原图紧致长度左臂紫飘巾（根部暗插锁死于左肩后方，14×4 沉稳丝绸波）
   if(rigImgs.leg_ribbon&&META.leg_ribbon){
    drawDeformedMesh(ctx,rigImgs.leg_ribbon,META.leg_ribbon,wide?14:9,wide?4:3,(u,v,x,y)=>{
     const [bx,by]=deformHero(x,y);
     const dist=clamp(Math.hypot(u,1-v)/1.12,0,1);
     const amp=Math.pow(dist,1.35);
     return [bx+7.5*amp*Math.cos(t*2.15-dist*4.4),by+10.2*amp*Math.sin(t*2.15-dist*4.9)];
    });
   }

   // Z=5: 独立脑后飘发层（根部暗插藏于肩领下方，独立迎风柔浪）
   if(rigImgs.leg_hair_right&&META.leg_hair_right){
    drawDeformedMesh(ctx,rigImgs.leg_hair_right,META.leg_hair_right,wide?10:7,3,(u,v,x,y)=>{
     const [bx,by]=deformHero(x,y);
     const amp=Math.pow(smooth(0.10,1.0,u),1.25);
     return [bx+6.4*amp*Math.cos(t*2.65-u*4.2),by+8.6*amp*Math.sin(t*2.65-u*4.8)];
    });
   }

   // Z=6: 独立书卷旁青玉灰丝飘带（根部锁定书卷底角，轻盈独立风拂）
   if(rigImgs.leg_grey_ribbon&&META.leg_grey_ribbon){
    drawDeformedMesh(ctx,rigImgs.leg_grey_ribbon,META.leg_grey_ribbon,wide?10:7,3,(u,v,x,y)=>{
     const [bx,by]=deformHero(x,y);
     const amp=Math.pow(smooth(0.08,1.0,u),1.22);
     return [bx+7.2*amp*Math.cos(t*2.55-u*4.6),by+9.4*amp*Math.sin(t*2.55-u*5.2)];
    });
   }

   // Z=7: 独立下摆晋紫长袍与金玉腰带（顶端暗插藏于红金腰带下方 18px，12×9 厚重魏晋垂坠行波！）
   if(rigImgs.leg_lower_robe&&META.leg_lower_robe){
    drawDeformedMesh(ctx,rigImgs.leg_lower_robe,META.leg_lower_robe,wide?12:8,wide?9:6,(u,v,x,y)=>{
     const [bx,by]=deformHero(x,y);
     const amp=Math.pow(smooth(0.08,0.92,v),1.38)*(1-smooth(726,756,y)*0.42);
     return [
      bx+9.8*amp*Math.sin(t*1.72-v*2.9-u*1.9)+2.8*amp*u*Math.sin(t*1.35),
      by+3.6*amp*Math.cos(t*1.58-v*2.5+u*1.4)
     ];
    });
   }

   // Z=8: 独立右摆晋紫鎏金披风与双金腰绶带（根部暗插于腰扣后方，自然覆于下摆前侧迎风舒展！）
   if(rigImgs.leg_cloak_right&&META.leg_cloak_right){
    drawDeformedMesh(ctx,rigImgs.leg_cloak_right,META.leg_cloak_right,wide?12:8,wide?4:3,(u,v,x,y)=>{
     const [bx,by]=deformHero(x,y);
     const amp=Math.pow(smooth(0.08,1.0,u),1.28);
     const ribBoost=1+(1-smooth(0.18,0.48,v))*0.35;
     return [
      bx+8.8*amp*ribBoost*Math.cos(t*2.05-u*3.6),
      by+11.4*amp*ribBoost*Math.sin(t*2.05-u*4.1)
     ];
    });
   }

   // Z=9: 高清未切分上身核心（端正云纹帽冠 + 高清五官 + 零断层右臂宽袖 + 红金腰带 + 左手书卷，20×16 C² 连续场！）
   if(rigImgs.leg_upper_body&&META.leg_upper_body){
    drawDeformedMesh(ctx,rigImgs.leg_upper_body,META.leg_upper_body,wide?20:14,wide?16:11,(u,v,x,y)=>deformHero(x,y));
   }

   // 写实柔羽化眨眼（像素级锁死于连续变形后的真实眼眶！）
   drawOfficialBlink(ctx,t,deformHero);

   // Z=10: 右袖绿玉垂穗（独立物理钟摆，锁死于玉佩下端世界坐标 527,306，绝不裁切白袖！）
   if(rigImgs.leg_tassel&&META.leg_tassel){
    const tPiv=deformHero(527,306);
    const tasRot=0.095*Math.sin(t*2.15-0.80)+0.024*Math.sin(t*4.3);
    drawPivoted(ctx,rigImgs.leg_tassel,META.leg_tassel,527,306,tPiv[0]-527,tPiv[1]-306,tasRot);
   }

   // 笔锋微芒（精准锁死于毛笔笔锋 714,150）
   const [brushX,brushY]=deformHero(714,150);
   const brushGlow=0.18+0.11*Math.sin(t*2.4);
   ctx.save();
   ctx.globalCompositeOperation='screen';
   const brR=24;
   const bg2=ctx.createRadialGradient(brushX,brushY,2,brushX,brushY,brR);
   bg2.addColorStop(0,`rgba(255,255,235,${brushGlow.toFixed(3)})`);
   bg2.addColorStop(0.32,`rgba(126,232,255,${(brushGlow*0.72).toFixed(3)})`);
   bg2.addColorStop(1,'rgba(246,196,92,0)');
   ctx.fillStyle=bg2;
   ctx.fillRect(brushX-brR,brushY-brR,brR*2,brR*2);
   ctx.restore();
   ctx.restore(); // end heroAlpha

   // Z=7: 官方原画身前鎏金流沙薄纱 + 轻盈暖光浮尘
   if(rigImgs.fg_sand&&META.fg_sand){
    ctx.save();
    ctx.globalAlpha=clamp(0.74*heroAlpha,0,0.82);
    drawDeformedMesh(ctx,rigImgs.fg_sand,META.fg_sand,wide?12:8,3,(u,v,x,y)=>{
     const ph=t*1.25-u*4.8+v*1.4;
     return [x+10*Math.sin(ph)*Math.sin(u*Math.PI),y+6*Math.cos(ph*0.85)*Math.sin(u*Math.PI)];
    });
    ctx.restore();
   }
   ctx.save();
   const pStep=wide?1:2;
   for(let i=0;i<sandParticles.length;i+=pStep){
    const p=sandParticles[i];
    const u=(p.u+t*p.speed)%1.2-0.1;
    const fade=smooth(-0.08,0.12,u)*(1-smooth(0.88,1.08,u));
    if(fade<=0.01)continue;
    const x=u*W,y=sandY(clamp(u,0,1),p.lane,t,0);
    const x2=x+p.len,y2=sandY(clamp(u+p.len/W,0,1),p.lane,t,0);
    const a=p.alpha*0.72*fade*(0.72+0.28*Math.sin(t*4.6+p.phase));
    ctx.strokeStyle=`rgba(${p.color},${clamp(a,0,0.78).toFixed(3)})`;
    ctx.lineWidth=p.w*(wide?1:1.35);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
   }
   for(let i=0;i<motes.length;i+=pStep){
    const m=motes[i];
    const prog=(t*0.075+m.phase*0.13)%1;
    const x=(m.x+prog*m.vx*10+Math.sin(t*1.3+m.phase)*16)%W;
    const y=m.y-prog*m.vy*7;
    const a=Math.sin(prog*Math.PI)*(0.28+0.20*Math.sin(t*3.2+m.phase));
    if(a<=0.02)continue;
    ctx.fillStyle=m.cyan?`rgba(148,242,255,${clamp(a,0,0.82).toFixed(3)})`:`rgba(255,242,192,${clamp(a,0,0.88).toFixed(3)})`;
    ctx.beginPath();ctx.arc(x,y,m.r*(wide?1:1.3),0,Math.PI*2);ctx.fill();
   }
   ctx.restore();
  }

  // 图层透视模式（鉴赏阁：完整 10 层无断层骨骼标注）
  if(wide&&xray){
   const boxes=[
    ['1. 曲竹风铃杆',META.leg_bell_rod,0,0,'#f5c976'],
    ['2. 青铜风铃（独立阻尼钟摆）',META.leg_bell_pendulum,0,0,'#ffd97a'],
    ['3. 油纸伞与独立竹背舆',META.leg_umbrella,0,0,'#7ae8ff'],
    ['4. 紧致左臂紫飘巾',META.leg_ribbon,0,0,'#c69cff'],
    ['5. 独立脑后飘发层',META.leg_hair_right,0,0,'#ff9ed2'],
    ['6. 书卷青玉灰丝飘带',META.leg_grey_ribbon,0,0,'#8ef5d4'],
    ['7. 独立下摆长袍与金玉腰带',META.leg_lower_robe,0,0,'#6bc2ff'],
    ['8. 右摆披风与双金腰绶带',META.leg_cloak_right,0,0,'#ffb870'],
    ['9. 上身核心（零臂袖断层）',META.leg_upper_body,0,0,'#8affb0'],
    ['10. 右袖绿玉垂穗（独立钟摆）',META.leg_tassel,0,0,'#ff8a68']
   ].filter(b=>b[1]);
   ctx.save();
   ctx.font='700 14px "Microsoft YaHei",sans-serif';
   for(const [label,m,dx,dy,col] of boxes){
    ctx.strokeStyle=col;ctx.lineWidth=2;ctx.setLineDash([7,4]);
    ctx.strokeRect(m.x+dx,m.y+dy,m.w,m.h);ctx.setLineDash([]);
    const tw=ctx.measureText(label).width+12;
    ctx.fillStyle='rgba(8,16,22,0.86)';ctx.fillRect(m.x+dx,Math.max(4,m.y+dy-22),tw,21);
    ctx.fillStyle=col;ctx.fillText(label,m.x+dx+6,Math.max(19,m.y+dy-6));
   }
   ctx.restore();
  }

  ctx.restore();
 }

 // ==================== 4B. 全新限定动皮「尺素山河 * 裴秀」11 层零断层引擎 ====================
 function applyChisuCam(ctx,cam,parallax=1.0,offX=0,offY=0){
  const cx=lerp(W*0.5,cam.cx,parallax),cy=lerp(H*0.5,cam.cy,parallax);
  const z=1+(cam.zoom-1)*parallax;
  ctx.translate(W*0.5+offX,H*0.5+offY);
  ctx.rotate((cam.roll||0)*parallax);
  ctx.scale(z,z);
  ctx.translate(-cx,-cy);
 }

 function computeChisuCamera(st,el,t){
  let cx=W*0.5+Math.sin(t*0.36)*3.2;
  let cy=H*0.5+Math.cos(t*0.44)*1.8;
  let zoom=1.008+Math.sin(t*0.48)*0.005;
  let roll=0;
  if(st==='entrance'){
   if(el<1.10){
    const p=easeInOutCubic(el/1.10);
    cx=lerp(708,672,p);cy=lerp(248,282,p);
    zoom=lerp(1.66,1.56,p);roll=lerp(-0.016,-0.010,p);
   }else if(el<2.45){
    const p=easeOutCubic((el-1.10)/1.35);
    cx=lerp(672,W*0.5,p);cy=lerp(282,H*0.5,p);
    zoom=lerp(1.56,1.008,p);roll=lerp(-0.010,0,p);
   }
  }else if(st==='skill'){
   const s=Math.sin(clamp(el/2.20,0,1)*Math.PI);
   cx-=s*16;cy+=s*4;zoom+=s*0.022;
  }else if(st==='attack'){
   const punch=smooth(0.20,0.36,el)*(1-smooth(0.55,1.25,el));
   cx-=punch*22;zoom+=punch*0.036;roll=-punch*0.012;
  }
  return {cx,cy,zoom,roll};
 }

 function computeChisuPose(t,st,el,gustAmt){
  const breath=Math.sin(t*1.38);
  const sway=Math.sin(t*0.68);
  let rootTx=1.8*sway,rootTy=-3.4*breath,rootRot=0.0065*Math.sin(t*0.68+0.3);
  let headRot=0.020*Math.sin(t*0.64+0.35);
  let rArmRot=0.026*Math.sin(t*1.22-0.35);
  let rArmTx=0,rArmTy=0;
  let lArmTy=-1.6*breath,lArmRot=0.008*Math.sin(t*0.95);
  let scrollUnfurl=1.0,scrollExpand=0.0;
  let gridAlpha=0.0,brushGlow=0.20+0.10*Math.sin(t*2.1);
  let rippleProg=-1,inkArcProg=-1,inkArcFade=0;

  let eyeClose=0;
  const cyc=t%4.5;
  if(cyc>4.02&&cyc<4.20)eyeClose=Math.sin(((cyc-4.02)/0.18)*Math.PI);
  else if(cyc>4.28&&cyc<4.44&&Math.floor(t/4.5)%3===1)eyeClose=Math.sin(((cyc-4.28)/0.16)*Math.PI);

  if(st==='entrance'){
   if(el<1.10){
    const dip=Math.sin(clamp((el-0.22)/0.56,0,1)*Math.PI);
    rArmRot=-0.075*dip;rArmTy=6*dip;
    headRot=lerp(-0.045,0.012,smooth(0.45,1.05,el));
    if(el>0.48&&el<0.78)eyeClose=Math.max(eyeClose,Math.sin(((el-0.48)/0.30)*Math.PI));
    if(el>0.38)rippleProg=clamp((el-0.38)/0.95,0,1);
    scrollUnfurl=smooth(0.70,1.10,el)*0.18;
    gridAlpha=smooth(0.42,0.95,el)*0.65;
    brushGlow=0.35+0.55*dip;
   }else if(el<2.45){
    const p=clamp((el-1.10)/1.35,0,1);
    const arc=Math.sin(p*Math.PI);
    rArmRot=0.11*arc;rArmTx=-4*arc;rArmTy=-6*arc;
    lArmTy-=5*arc;
    scrollUnfurl=lerp(0.18,1.0,easeOutCubic(p));
    gridAlpha=(1-smooth(0.65,1.0,p))*0.72;
    brushGlow=0.28+0.36*arc;
    if(el<1.33)rippleProg=clamp((el-0.38)/0.95,0,1);
   }else{
    const p=clamp((el-2.45)/0.95,0,1);
    gridAlpha=(1-p)*0.14;
   }
  }else if(st==='skill'){
   const p=clamp(el/2.20,0,1);
   const env=smooth(0,0.14,p)*(1-smooth(0.80,1.0,p));
   lArmTy-=9.5*env;lArmRot+=0.024*env;
   headRot+=-0.036*env;
   rArmRot=env*(0.14*Math.sin(p*Math.PI*2.2)+0.05*Math.cos(p*Math.PI*3.0));
   rArmTx=-4*env*Math.sin(p*Math.PI);
   rArmTy=-5*env*Math.sin(p*Math.PI*1.5);
   scrollExpand=0.11*env;
   gridAlpha=0.94*env;
   brushGlow=0.28+0.62*env;
  }else if(st==='attack'){
   if(el<0.26){
    const q=easeOutCubic(el/0.26);
    rootTx+=5*q;rootTy+=3*q;rootRot+=0.015*q;
    rArmRot=0.20*q;rArmTx=4*q;rArmTy=-6*q;
    headRot=0.022*q;
    brushGlow=0.35+0.65*q;
   }else if(el<0.64){
    const q=easeOutCubic((el-0.26)/0.38);
    rootTx+=lerp(5,-6,q);rootTy+=lerp(3,-2,q);rootRot+=lerp(0.015,-0.020,q);
    rArmRot=lerp(0.20,-0.22,q);rArmTx=lerp(4,-4,q);rArmTy=lerp(-6,5,q);
    headRot=lerp(0.022,-0.028,q);
    lArmTy-=5*Math.sin(q*Math.PI);
    brushGlow=0.95-0.35*q;
   }else{
    const q=easeInOutCubic((el-0.64)/0.96);
    rootTx+=lerp(-6,0,q);rootTy+=lerp(-2,0,q);rootRot+=lerp(-0.020,0,q);
    rArmRot=lerp(-0.22,0,q);rArmTx=lerp(-4,0,q);rArmTy=lerp(5,0,q);
    headRot=lerp(-0.028,0,q);
    brushGlow=lerp(0.60,0.22,q);
   }
   if(el>=0.24&&el<1.24){
    inkArcProg=easeOutCubic(clamp((el-0.24)/0.28,0,1));
    inkArcFade=smooth(0.24,0.32,el)*(1-smooth(0.70,1.22,el));
    gridAlpha=0.42*inkArcFade;
   }
  }else if(gustAmt>0.01){
   rArmRot+=-0.055*Math.sin(gustAmt*Math.PI);
   brushGlow+=0.42*gustAmt;
   gridAlpha=0.52*gustAmt;
  }

  const rootP=[872,460];
  const xTorso=(x,y)=>xfPt(rootP[0],rootP[1],rootTx,rootTy,rootRot,1+0.004*breath,1+0.008*breath,x,y);
  const neckW=xTorso(864,240);
  const xHead=(x,y)=>xfPt(864,240,neckW[0]-864,neckW[1]-240,rootRot+headRot,1,1,x,y);
  const rShW=xTorso(756,336);
  const xRArm=(x,y)=>xfPt(756,336,rShW[0]-756+rArmTx,rShW[1]-336+rArmTy,rootRot+rArmRot,1,1,x,y);
  const lShW=xTorso(985,360);
  const xLArm=(x,y)=>xfPt(985,360,lShW[0]-985,lShW[1]-360+lArmTy,rootRot+lArmRot,1,1,x,y);
  const brushTipW=xRArm(497,366);
  const rollerW=xLArm(804,560);
  return {
   rootP,rootTx,rootTy,rootRot,breath,headRot,rArmRot,lArmTy,lArmRot,
   eyeClose,scrollUnfurl,scrollExpand,gridAlpha,brushGlow,rippleProg,inkArcProg,inkArcFade,
   xTorso,xHead,xRArm,xLArm,brushTipW,rollerW,gustAmt
  };
 }

 function drawChisuBlink(ctx,pose){
  const cl=pose.eyeClose;
  if(cl<=0.02)return;
  const eyes=[
   {x:842.0,y:169.0,rx:8.2,ry:3.4,ang:0.04,c0:'220,174,148',c1:'190,142,118',c2:'154,108,88'},
   {x:878.0,y:167.0,rx:9.5,ry:3.8,ang:-0.05,c0:'214,168,142',c1:'184,136,112',c2:'148,102,82'}
  ];
  ctx.save();
  for(const e of eyes){
   const [ex,ey]=pose.xHead(e.x,e.y);
   ctx.save();ctx.translate(ex,ey);ctx.rotate(e.ang+pose.rootRot+pose.headRot);
   const lidH=e.ry*(0.55+0.72*cl),lidY=-e.ry*0.56+e.ry*0.52*cl;
   ctx.save();ctx.translate(0,lidY);ctx.scale(e.rx*1.18,lidH);
   const lg=ctx.createRadialGradient(0,-0.15,0.12,0,0,1.0);
   lg.addColorStop(0.00,`rgba(${e.c0},${(0.98*cl).toFixed(3)})`);
   lg.addColorStop(0.56,`rgba(${e.c1},${(0.92*cl).toFixed(3)})`);
   lg.addColorStop(0.84,`rgba(${e.c2},${(0.54*cl).toFixed(3)})`);
   lg.addColorStop(1.00,`rgba(${e.c2},0)`);
   ctx.fillStyle=lg;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
   ctx.restore();
   const lashY=-e.ry*0.62+e.ry*1.24*cl,arch=-e.ry*0.42*(1-cl)+e.ry*0.36*cl;
   ctx.strokeStyle=`rgba(42,20,14,${(0.70+0.18*cl).toFixed(3)})`;
   ctx.lineWidth=1.15+0.25*cl;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(-e.rx*0.84,lashY-0.3*cl);
   ctx.quadraticCurveTo(0,lashY+arch,e.rx*0.84,lashY-0.3*cl);ctx.stroke();
   ctx.restore();
  }
  ctx.restore();
 }

 function drawChisuScrollGridAndSeals(ctx,t,pose,st,el,gustIdx){
  if(pose.gridAlpha<=0.01||pose.scrollUnfurl<0.25)return;
  const a=pose.gridAlpha;
  const roll=pose.rollerW;
  ctx.save();
  ctx.globalCompositeOperation='screen';

  ctx.strokeStyle=`rgba(255,232,160,${(a*0.42).toFixed(3)})`;
  ctx.lineWidth=1.05;
  const x0=roll[0]-(roll[0]-80)*pose.scrollUnfurl*(1+pose.scrollExpand);
  const x1=roll[0]-18;
  const cols=10,rows=4;
  const scrollY=nx=>538-118*Math.sin(nx*Math.PI*1.45)+34*Math.cos(nx*Math.PI*2.1)+Math.sin(t*2.1-nx*5.2)*7*(1-nx);
  for(let r=0;r<=rows;r++){
   const offY=(r-2)*32;
   ctx.beginPath();
   for(let s=0;s<=24;s++){
    const u=s/24,px=lerp(x0,x1,u),py=scrollY(u)+offY;
    if(s===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
   }
   ctx.stroke();
  }
  for(let c=1;c<cols;c++){
   const u=c/cols,px=lerp(x0,x1,u),cy=scrollY(u);
   ctx.beginPath();ctx.moveTo(px-10,cy-68);ctx.lineTo(px+10,cy+68);ctx.stroke();
  }

  const seals=[
   {name:'司隸',u:0.46,dy:-16,delay:0.0},
   {name:'冀州',u:0.72,dy:14,delay:0.28},
   {name:'豫州',u:0.24,dy:6,delay:0.56}
  ];
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(let i=0;i<seals.length;i++){
   if(st==='idle'&&i!==(gustIdx%seals.length))continue;
   const s=seals[i];
   const localA=st==='skill'?a*smooth(s.delay,s.delay+0.35,clamp(el/1.4,0,1)):a;
   if(localA<=0.02)continue;
   const sx=lerp(x0,x1,s.u),sy=scrollY(s.u)+s.dy;
   const rg=ctx.createRadialGradient(sx,sy,2,sx,sy,44);
   rg.addColorStop(0,`rgba(255,244,196,${(localA*0.55).toFixed(3)})`);
   rg.addColorStop(0.5,`rgba(92,222,196,${(localA*0.24).toFixed(3)})`);
   rg.addColorStop(1,'rgba(92,222,196,0)');
   ctx.fillStyle=rg;ctx.beginPath();ctx.arc(sx,sy,44,0,Math.PI*2);ctx.fill();

   ctx.save();ctx.translate(sx,sy);ctx.rotate(-0.18);
   ctx.strokeStyle=`rgba(255,240,186,${(localA*0.85).toFixed(3)})`;ctx.lineWidth=1.3;
   ctx.strokeRect(-14,-25,28,50);
   ctx.font='700 17px LiSu,"隶书",STKaiti,KaiTi,serif';
   ctx.fillStyle=`rgba(255,250,224,${(localA*0.96).toFixed(3)})`;
   ctx.fillText(s.name[0],0,-10);
   ctx.fillText(s.name[1],0,11);
   ctx.restore();
  }

  for(const d of chisuGoldDust){
   const ph=(t*0.22+d.phase*0.17)%1;
   const dx=d.x+ph*d.vx*8+Math.sin(t*1.4+d.phase)*10;
   const dy=d.y+ph*d.vy*8;
   const da=Math.sin(ph*Math.PI)*a*0.78;
   if(da<=0.02)continue;
   ctx.fillStyle=d.cyan?`rgba(144,238,224,${da.toFixed(3)})`:`rgba(255,238,178,${da.toFixed(3)})`;
   ctx.beginPath();ctx.arc(dx,dy,d.r,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }

 function drawChisuScrollMesh(ctx,t,pose,wide){
  const META=CHISU_RIG.meta;
  if(!chisuImgs.chisu_scroll||!META.chisu_scroll||pose.scrollUnfurl<=0.02)return;
  const m=META.chisu_scroll;
  const roll=pose.rollerW;
  const dxRoll=roll[0]-804,dyRoll=roll[1]-560;
  const unfurl=pose.scrollUnfurl;
  const expand=1.0+pose.scrollExpand;
  ctx.save();
  ctx.globalAlpha=smooth(0.02,0.22,unfurl);
  drawDeformedMesh(ctx,chisuImgs.chisu_scroll,m,wide?20:14,wide?6:4,(u,v,x,y)=>{
   const dist=1.0-u;
   const amp=Math.pow(dist,1.25);
   const lx=(x-804)*unfurl*expand;
   const ly=(y-560)*(0.76+0.24*unfurl);
   const waveX=(6.8+pose.scrollExpand*28)*amp*Math.cos(t*2.05-dist*4.6);
   const waveY=(9.6+pose.scrollExpand*34)*amp*Math.sin(t*2.05-dist*5.2);
   return [804+dxRoll+lx+waveX,560+dyRoll+ly+waveY];
  });
  ctx.restore();
 }

 function drawChisuScene(ctx,brkCtx,t,params){
  if(chisuLoaded<chisuKeys.length||!CHISU_RIG)return;
  const META=CHISU_RIG.meta;
  const {
   cw,ch,bw=BW,bh=BH,wide=false,
   state='idle',elapsed=0,gustAmt=0,gustIndex=0,
   xray=false,isWelcome=false
  }=params;

  const pose=computeChisuPose(t,state,elapsed,gustAmt);
  const cam=wide?computeChisuCamera(state,elapsed,t):{cx:W*0.5,cy:H*0.5,zoom:1,roll:0};

  ctx.save();
  if(!wide){
   const aspect=cw/Math.max(1,ch);
   const camH=756;
   const camW=Math.min(W,camH*aspect);
   const camCenterX=isWelcome?762:776;
   const camX=clamp(camCenterX-camW*0.5,0,W-camW);
   ctx.scale(cw/camW,ch/camH);
   ctx.translate(-camX,0);
  }else{
   ctx.scale(cw/W,ch/H);
  }

  // Z=0: 洁净东堂云海与青绿远山底图（65% 呼吸留白 + 右下汉白玉栏角）
  ctx.save();
  if(wide)applyChisuCam(ctx,cam,0.55);
  else{
   ctx.translate(W*0.5+Math.sin(t*0.36)*2.4,H*0.5+Math.cos(t*0.44)*1.4);
   ctx.scale(1.01,1.01);
   ctx.translate(-W*0.5,-H*0.5);
  }
  ctx.drawImage(chisuImgs.bg,0,0,W,H);
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const sunA=0.08+0.035*Math.sin(t*0.95);
  const sg=ctx.createRadialGradient(wide?260:520,120,20,wide?310:560,190,wide?560:420);
  sg.addColorStop(0,`rgba(255,248,214,${sunA.toFixed(3)})`);
  sg.addColorStop(0.55,`rgba(246,216,144,${(sunA*0.42).toFixed(3)})`);
  sg.addColorStop(1,'rgba(246,216,144,0)');
  ctx.fillStyle=sg;ctx.fillRect(0,0,W,H);
  ctx.restore();
  ctx.restore();

  // Z=1..9: 11 层零断层分层人物骨骼
  ctx.save();
  if(wide)applyChisuCam(ctx,cam,1.0);

  drawDeformedMesh(ctx,chisuImgs.chisu_hair_back,META.chisu_hair_back,wide?10:7,wide?4:3,(u,v,x,y)=>{
   const [bx,by]=pose.xHead(x,y);
   const amp=Math.pow(smooth(0.08,1.0,u),1.25);
   return [bx+6.2*amp*Math.cos(t*2.35-u*4.2),by+7.8*amp*Math.sin(t*2.35-u*4.8)];
  });

  drawDeformedMesh(ctx,chisuImgs.chisu_shawl,META.chisu_shawl,wide?12:8,wide?4:3,(u,v,x,y)=>{
   const [bx,by]=pose.xTorso(x,y);
   const amp=Math.pow(smooth(0.10,1.0,u),1.30);
   return [bx+7.4*amp*Math.cos(t*2.10-u*4.0),by+9.2*amp*Math.sin(t*2.10-u*4.6)];
  });

  drawDeformedMesh(ctx,chisuImgs.chisu_lower_robe,META.chisu_lower_robe,wide?10:7,wide?8:6,(u,v,x,y)=>{
   const [bx,by]=pose.xTorso(x,y);
   const amp=Math.pow(smooth(0.10,0.94,v),1.38)*(1-smooth(724,756,y)*0.45);
   return [bx+7.2*amp*Math.sin(t*1.85-v*2.6-u*1.8),by+2.6*amp*Math.cos(t*1.65-v*2.2)];
  });

  drawDeformedMesh(ctx,chisuImgs.chisu_right_arm,META.chisu_right_arm,wide?12:8,wide?10:7,(u,v,x,y)=>{
   const [bx,by]=pose.xRArm(x,y);
   const slvW=smooth(420,520,y)*smooth(0.88,0.25,u);
   return [
    bx+(6.8+Math.abs(pose.rArmRot)*24)*slvW*Math.sin(t*2.15-(y-420)*0.018),
    by+4.2*slvW*Math.cos(t*2.00-(x-490)*0.016)
   ];
  });

  drawDeformedMesh(ctx,chisuImgs.chisu_torso,META.chisu_torso,wide?10:7,wide?8:6,(u,v,x,y)=>pose.xTorso(x,y));

  const pPiv=pose.xTorso(876,558);
  const pendRot=0.068*Math.sin(t*1.88-0.75)+0.018*Math.sin(t*3.76)-pose.rootRot*1.3;
  drawPivoted(ctx,chisuImgs.chisu_pendant,META.chisu_pendant,876,558,pPiv[0]-876,pPiv[1]-558,pendRot);

  drawDeformedMesh(ctx,chisuImgs.chisu_left_arm,META.chisu_left_arm,wide?10:7,wide?8:6,(u,v,x,y)=>{
   const [bx,by]=pose.xLArm(x,y);
   const hemW=smooth(0.45,0.95,u)*smooth(0.48,0.95,v);
   return [bx+6.4*hemW*Math.sin(t*1.95-v*3.2),by+4.8*hemW*Math.cos(t*1.95-u*3.0)];
  });

  const neckNow=pose.xTorso(864,240);
  drawPivoted(ctx,chisuImgs.chisu_head,META.chisu_head,864,240,neckNow[0]-864,neckNow[1]-240,pose.rootRot+pose.headRot);
  drawChisuBlink(ctx,pose);

  drawChisuScrollMesh(ctx,t,pose,wide);
  drawChisuScrollGridAndSeals(ctx,t,pose,state,elapsed,gustIndex);

  const [btX,btY]=pose.brushTipW;
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const bR=26+pose.brushGlow*18;
  const bg=ctx.createRadialGradient(btX,btY,1,btX,btY,bR);
  bg.addColorStop(0,`rgba(244,255,248,${clamp(pose.brushGlow,0,0.95).toFixed(3)})`);
  bg.addColorStop(0.35,`rgba(92,226,210,${(pose.brushGlow*0.62).toFixed(3)})`);
  bg.addColorStop(0.70,`rgba(252,220,136,${(pose.brushGlow*0.28).toFixed(3)})`);
  bg.addColorStop(1,'rgba(252,220,136,0)');
  ctx.fillStyle=bg;ctx.fillRect(btX-bR,btY-bR,bR*2,bR*2);

  if(wide&&pose.rippleProg>=0&&pose.rippleProg<1){
   const rp=easeOutCubic(pose.rippleProg);
   const ra=(1-rp)*0.85;
   for(let k=0;k<2;k++){
    const rad=14+(rp*135)+k*28;
    ctx.strokeStyle=k===0?`rgba(255,236,174,${ra.toFixed(3)})`:`rgba(104,226,204,${(ra*0.65).toFixed(3)})`;
    ctx.lineWidth=1.6-k*0.5;
    ctx.beginPath();ctx.ellipse(btX-10,btY+12,rad,rad*0.44,-0.14,0,Math.PI*2);ctx.stroke();
   }
  }
  ctx.restore();

  if(wide&&xray){
   const boxes=[
    ['L02 脑后飘逸长发',META.chisu_hair_back,'#ff9ed2'],
    ['L03 右侧半透披帛',META.chisu_shawl,'#c69cff'],
    ['L04 下摆礼服长袍',META.chisu_lower_robe,'#6bc2ff'],
    ['L05 左手玉轴与广袖',META.chisu_left_arm,'#7ae8ff'],
    ['L06 躯干核心与青玉带',META.chisu_torso,'#8affb0'],
    ['L07 头部与紫玉小冠',META.chisu_head,'#ffe07a'],
    ['L08 独立执笔右臂宽袖',META.chisu_right_arm,'#ff9f68'],
    ['L09 翡翠玉牌流苏钟摆',META.chisu_pendant,'#62f5a8'],
    ['L10 《禹贡》青绿丝绢长卷',META.chisu_scroll,'#ffd27a']
   ];
   ctx.save();ctx.font='700 13px "Microsoft YaHei",sans-serif';
   for(const [lbl,m,col] of boxes){
    if(!m)continue;
    ctx.strokeStyle=col;ctx.lineWidth=1.8;ctx.setLineDash([6,4]);
    ctx.strokeRect(m.x,m.y,m.w,m.h);ctx.setLineDash([]);
    const tw=ctx.measureText(lbl).width+10;
    ctx.fillStyle='rgba(8,16,22,0.85)';ctx.fillRect(m.x,Math.max(4,m.y-20),tw,19);
    ctx.fillStyle=col;ctx.fillText(lbl,m.x+5,Math.max(17,m.y-6));
   }
   ctx.restore();
  }
  ctx.restore();
  ctx.restore();

  if(wide&&brkCtx){
   brkCtx.clearRect(0,0,bw,bh);
   brkCtx.save();
   brkCtx.scale(bw/BW,bh/BH);
   if(state==='skill'&&pose.scrollExpand>0.01){
    brkCtx.save();
    brkCtx.beginPath();brkCtx.rect(0,0,OX+12,BH);brkCtx.clip();
    applyChisuCam(brkCtx,cam,1.0,OX,OY);
    drawChisuScrollMesh(brkCtx,t,pose,true);
    brkCtx.restore();
   }
   if(state==='attack'&&pose.inkArcFade>0.01&&chisuImgs.chisu_ink_arc&&META.chisu_ink_arc){
    brkCtx.save();
    applyChisuCam(brkCtx,cam,1.0,OX,OY);
    const am=META.chisu_ink_arc;
    const prog=pose.inkArcProg;
    const fade=pose.inkArcFade;
    const cx=372,cy=468;
    brkCtx.save();
    brkCtx.translate(cx,cy);
    brkCtx.rotate(-0.08+(1-prog)*0.08);
    const sc=0.86+prog*0.14;
    brkCtx.scale(sc,sc);
    brkCtx.beginPath();
    brkCtx.moveTo(0,-140);
    const a0=-0.85,a1=lerp(a0+0.12,3.15,prog);
    brkCtx.arc(0,-140,820,a0,a1,false);
    brkCtx.closePath();
    brkCtx.clip();
    brkCtx.globalAlpha=clamp(fade*0.96,0,1);
    brkCtx.drawImage(chisuImgs.chisu_ink_arc,-am.w*0.54,-am.h*0.52,am.w,am.h);
    brkCtx.globalCompositeOperation='screen';
    brkCtx.globalAlpha=clamp(fade*0.24,0,0.35);
    brkCtx.drawImage(chisuImgs.chisu_ink_arc,-am.w*0.54,-am.h*0.52,am.w,am.h);
    brkCtx.restore();

    const dp=clamp((elapsed-0.32)/0.82,0,1);
    if(dp>0&&dp<1){
     const da=Math.sin(dp*Math.PI)*fade;
     for(const d of chisuInkDrops){
      const px=220+d.u*220+Math.cos(d.ang)*d.spd*easeOutCubic(dp);
      const py=540-d.u*70+Math.sin(d.ang)*d.spd*easeOutCubic(dp);
      brkCtx.fillStyle=d.gold?`rgba(252,226,144,${(da*0.92).toFixed(3)})`:`rgba(24,58,68,${(da*0.82).toFixed(3)})`;
      brkCtx.beginPath();brkCtx.arc(px,py,d.r*(1-dp*0.35),0,Math.PI*2);brkCtx.fill();
     }
    }
    brkCtx.restore();
   }
   brkCtx.restore();
  }
 }

 // 《尺素山河》局内克制清雅破框联动（仅技能计里画方金线 + 攻击单道青金飞白墨弧，零杂乱游龙！）
 function drawChisuHeroBreakout(ctx,cw,ch,t){
  ctx.clearRect(0,0,cw,ch);
  const bElapsed=t-heroBurst.startSec;
  if(!heroBurst.active||bElapsed<0||bElapsed>=heroBurst.dur){
   if(heroBurst.active&&bElapsed>=heroBurst.dur)heroBurst.active=false;
   return;
  }
  const pxC=cw*(132/210),pyC=ch*(104/180);
  const boxW=cw*(100/210),boxH=ch*(100/180);
  const p=clamp(bElapsed/heroBurst.dur,0,1);
  const isAtk=heroBurst.kind==='attack';
  const isFire=heroBurst.tone==='fire';
  const isThunder=heroBurst.tone==='thunder';

  ctx.save();
  if(!isAtk){
   // 技能 · 计里画方细金线弧光向左侧微展
   const env=smooth(0,0.16,p)*(1-smooth(0.74,1.0,p));
   ctx.save();
   ctx.globalCompositeOperation='screen';
   ctx.strokeStyle=`rgba(255,236,172,${(env*0.52).toFixed(3)})`;
   ctx.lineWidth=Math.max(1,boxW*0.008);
   const span=boxW*(0.45+0.55*easeOutCubic(clamp(p/0.45,0,1)));
   for(let r=-1;r<=1;r++){
    const yy=pyC+boxH*(0.16+r*0.14);
    ctx.beginPath();
    ctx.moveTo(pxC-boxW*0.42-span,yy+boxH*0.04);
    ctx.quadraticCurveTo(pxC-boxW*0.42-span*0.45,yy-boxH*0.08,pxC-boxW*0.26,yy);
    ctx.stroke();
   }
   for(let c=1;c<=4;c++){
    const xx=pxC-boxW*0.32-(c/4)*span;
    ctx.beginPath();ctx.moveTo(xx-4,pyC-boxH*0.02);ctx.lineTo(xx+4,pyC+boxH*0.34);ctx.stroke();
   }
   ctx.restore();
  }else if(chisuImgs.chisu_ink_arc&&CHISU_RIG?.meta?.chisu_ink_arc){
   // 攻击 · 实拍单道「青金飞白墨弧」自笔锋斜扫出左框
   const prog=easeOutCubic(clamp(p/0.32,0,1));
   const fade=smooth(0,0.12,p)*(1-smooth(0.56,1.0,p));
   const am=CHISU_RIG.meta.chisu_ink_arc;
   const targetW=boxW*1.28,targetH=targetW*(am.h/am.w);
   ctx.save();
   ctx.translate(pxC-boxW*0.58,pyC+boxH*0.04);
   ctx.rotate(-0.10+(1-prog)*0.08);
   ctx.beginPath();
   ctx.moveTo(0,-targetH*0.3);
   ctx.arc(0,-targetH*0.3,targetW*1.1,-0.85,lerp(-0.72,3.15,prog),false);
   ctx.closePath();
   ctx.clip();
   ctx.globalAlpha=clamp(fade*0.95,0,1);
   ctx.drawImage(chisuImgs.chisu_ink_arc,-targetW*0.54,-targetH*0.52,targetW,targetH);
   ctx.globalCompositeOperation='screen';
   ctx.globalAlpha=clamp(fade*0.28,0,0.40);
   ctx.drawImage(chisuImgs.chisu_ink_arc,-targetW*0.54,-targetH*0.52,targetW,targetH);
   ctx.restore();
  }

  // 边框左侧留白区轻盈水墨隶书/楷书技能印铭（绝不遮挡「晋·裴秀」名旌与主公印柱）
  if(heroBurst.label){
   const la=p<0.18?easeOutCubic(p/0.18):Math.max(0,1-easeInOut((p-0.55)/0.45));
   const lx=pxC-boxW*1.04,ly=pyC-boxH*0.24-(1-la)*8;
   ctx.save();
   ctx.translate(lx,ly);
   const fs=Math.max(15,Math.round(boxW*0.145));
   const pillW=fs*(heroBurst.label.length+0.9),pillH=fs*1.32;
   const pg=ctx.createRadialGradient(0,0,2,0,0,pillW*0.62);
   pg.addColorStop(0,`rgba(8,20,22,${(la*0.86).toFixed(3)})`);
   pg.addColorStop(0.7,`rgba(8,20,22,${(la*0.44).toFixed(3)})`);
   pg.addColorStop(1,'rgba(8,20,22,0)');
   ctx.fillStyle=pg;
   ctx.beginPath();ctx.ellipse(0,0,pillW*0.62,pillH*0.58,0,0,Math.PI*2);ctx.fill();
   ctx.font=`900 ${fs}px STKaiti,KaiTi,"Songti SC",serif`;
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.shadowColor=isFire?'rgba(255,92,42,0.9)':isThunder?'rgba(78,176,255,0.9)':'rgba(112,232,204,0.85)';
   ctx.shadowBlur=12;
   ctx.strokeStyle=`rgba(10,18,20,${(la*0.95).toFixed(3)})`;ctx.lineWidth=3.4;
   ctx.strokeText(heroBurst.label,0,0);
   ctx.fillStyle=isFire?`rgba(255,222,172,${la.toFixed(3)})`:isThunder?`rgba(212,244,255,${la.toFixed(3)})`:`rgba(255,248,214,${la.toFixed(3)})`;
   ctx.fillText(heroBurst.label,0,0);
   ctx.restore();
  }
  ctx.restore();
 }

 // ==================== 5. 经典皮肤「地载十六州」青绿山水画卷浮金微动引擎 ====================
 function defScrollY(u,lane,t,surge=0){
  // 贴合原图青绿金色山水画卷弧线：(0, 0.63) -> (0.36, 0.51) -> (0.72, 0.60) -> (1.0, 0.80)
  const base=0.63-0.13*Math.sin(u*Math.PI*0.92)+0.17*u*u;
  const spread=(lane-0.5)*0.095;
  const ripple=(0.009+surge*0.012)*Math.sin(t*2.2-u*7.4+lane*6.28);
  return base+spread+ripple;
 }

 function deformDefaultUV(u,v,t,energy=0){
  let du=0,dv=0;
  // 1. 儒雅呼吸微起伏（头部与躯干刚体微移，绝不扭曲五官）
  const bodyW=gauss(u-0.52,v-0.30,0.34,0.24)*smooth(0.56,0.38,v);
  dv+=-0.0046*(1+energy*0.6)*Math.sin(t*1.35)*bodyW;
  du+=0.0022*Math.sin(t*0.78)*bodyW;
  // 2. 右侧飘逸长发随山风轻拂 (u: 0.62..1.0, v: 0.14..0.34)
  const hairW=gauss(u-0.78,v-0.23,0.18,0.085)*smooth(0.58,0.66,u);
  if(hairW>0.001){
   const hw=Math.sin(t*(2.8+energy*2.5)-u*14.0);
   du+=0.009*(1+energy*0.8)*hw*hairW;
   dv+=0.006*(1+energy*0.8)*Math.cos(t*2.8-u*12.0)*hairW;
  }
  // 3. 左上苍松枝叶微摇 (u: 0..0.38, v: 0..0.24)
  const pineW=smooth(0.42,0.16,u)*smooth(0.28,0.06,v);
  if(pineW>0.001){
   du+=0.0055*Math.sin(t*1.45-v*5.0)*pineW;
   dv+=0.004*Math.cos(t*1.25)*pineW;
  }
  // 4. 手中山水发光画卷柔波浮动 (v: 0.44..0.85)
  const scW=smooth(0.40,0.50,v)*smooth(0.92,0.78,v);
  if(scW>0.001){
   const w=Math.sin(t*(2.3+energy*2.4)-u*7.5+v*3.0);
   du+=0.0075*(1+energy*0.9)*w*scW;
   dv+=0.0085*(1+energy*0.9)*Math.cos(t*2.1-u*6.8)*scW;
  }
  // 5. 底部前景青枝绿叶微摆
  const leafW=smooth(0.84,0.96,v);
  if(leafW>0.001)du+=0.006*Math.sin(t*1.9+u*6.0)*leafW;
  return [du,dv];
 }

 function drawDefaultPortraitMesh(ctx,dx,dy,dw,dh,t,energy,cropTopFrac=0){
  if(!defReady)return;
  const iw=defImg.naturalWidth,ih=defImg.naturalHeight;
  const srcHalfW=iw*0.498; // 左半幅为裴秀，留 0.2% 避开中缝
  const aspectDst=dw/Math.max(1,dh),aspectSrc=srcHalfW/ih;
  let cropW=srcHalfW,cropH=ih,cropX=0,cropY=0;
  if(aspectDst>aspectSrc){
   cropW=srcHalfW;cropH=srcHalfW/aspectDst;cropY=(ih-cropH)*cropTopFrac;
  }else{
   cropH=ih;cropW=ih*aspectDst;cropX=(srcHalfW-cropW)*0.5;
  }
  const COLS=10,ROWS=14,ov=0.028;
  const n=(COLS+1)*(ROWS+1);
  const gx=new Float32Array(n),gy=new Float32Array(n),sx=new Float32Array(n),sy=new Float32Array(n);
  for(let r=0;r<=ROWS;r++){
   const fv=r/ROWS;
   for(let c=0;c<=COLS;c++){
    const fu=c/COLS,idx=r*(COLS+1)+c;
    const u=(cropX+fu*cropW)/srcHalfW,v=(cropY+fv*cropH)/ih;
    const [du,dv]=deformDefaultUV(u,v,t,energy);
    sx[idx]=cropX+fu*cropW;sy[idx]=cropY+fv*cropH;
    gx[idx]=dx+(-ov+fu*(1+ov*2)+du*(srcHalfW/cropW))*dw;
    gy[idx]=dy+(-ov+fv*(1+ov*2)+dv*(ih/cropH))*dh;
   }
  }
  ctx.save();
  ctx.beginPath();ctx.rect(dx,dy,dw,dh);ctx.clip();
  for(let r=0;r<ROWS;r++){
   for(let c=0;c<COLS;c++){
    const i0=r*(COLS+1)+c,i1=i0+1,i2=i0+COLS+1,i3=i2+1;
    drawTexTri(ctx,defImg,sx[i0],sy[i0],sx[i1],sy[i1],sx[i2],sy[i2],gx[i0],gy[i0],gx[i1],gy[i1],gx[i2],gy[i2]);
    drawTexTri(ctx,defImg,sx[i1],sy[i1],sx[i3],sy[i3],sx[i2],sy[i2],gx[i1],gy[i1],gx[i3],gy[i3],gx[i2],gy[i2]);
   }
  }

  const toX=u=>dx+((u*srcHalfW-cropX)/cropW)*dw;
  const toY=v=>dy+((v*ih-cropY)/cropH)*dh;

  // 左上晨雾山谷天光呼吸
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const sunA=0.075+0.045*Math.sin(t*1.15)+energy*0.14;
  const sx0=toX(0.16),sy0=toY(0.18),sr=dw*0.58;
  const sg=ctx.createRadialGradient(sx0,sy0,sr*0.05,sx0,sy0,sr);
  sg.addColorStop(0,`rgba(248,255,220,${sunA.toFixed(3)})`);
  sg.addColorStop(0.5,`rgba(170,236,198,${(sunA*0.48).toFixed(3)})`);
  sg.addColorStop(1,'rgba(170,236,198,0)');
  ctx.fillStyle=sg;ctx.fillRect(dx,dy,dw,dh);

  // 执笔笔锋柔和青金灵光 (u=0.33, v=0.23)
  const bx=toX(0.33),by=toY(0.23),br=dw*(0.08+energy*0.12);
  const bg=ctx.createRadialGradient(bx,by,1,bx,by,br);
  const bA=0.18+0.12*Math.sin(t*2.4)+energy*0.72;
  bg.addColorStop(0,`rgba(255,255,232,${clamp(bA,0,0.95).toFixed(3)})`);
  bg.addColorStop(0.42,`rgba(148,246,214,${clamp(bA*0.65,0,0.8).toFixed(3)})`);
  bg.addColorStop(1,'rgba(148,246,214,0)');
  ctx.fillStyle=bg;ctx.fillRect(bx-br,by-br,br*2,br*2);

  // 迷你金峰与画卷花蕊浮光 (u=0.25,v=0.49 & u=0.64,v=0.55)
  for(const [mu,mv,radK] of [[0.25,0.49,0.22],[0.64,0.55,0.16]]){
   const mx=toX(mu),my=toY(mv),mr=dw*radK;
   const mA=0.14+0.09*Math.sin(t*2.0+mu*8)+energy*0.32;
   const mg=ctx.createRadialGradient(mx,my,2,mx,my,mr);
   mg.addColorStop(0,`rgba(255,248,188,${clamp(mA,0,0.85).toFixed(3)})`);
   mg.addColorStop(0.55,`rgba(232,210,112,${clamp(mA*0.42,0,0.6).toFixed(3)})`);
   mg.addColorStop(1,'rgba(232,210,112,0)');
   ctx.fillStyle=mg;ctx.fillRect(mx-mr,my-mr,mr*2,mr*2);
  }

  // 5 条山水画卷浮金青绿流光丝带
  for(let k=0;k<5;k++){
   const lane=0.12+k*0.19;
   const prog=(t*(0.20+k*0.026+energy*0.16)+k*0.21)%1;
   const u0=-0.22+prog*1.36,u1=u0+0.42;
   const x0=toX(u0),x1=toX((u0+u1)*0.5),x2=toX(u1);
   const y0=toY(defScrollY(clamp(u0,0,1),lane,t,energy));
   const y1=toY(defScrollY(clamp((u0+u1)*0.5,0,1),lane,t,energy))-dh*0.012*Math.sin(t*2+k);
   const y2=toY(defScrollY(clamp(u1,0,1),lane,t,energy));
   const grd=ctx.createLinearGradient(x0,y0,x2,y2);
   const peak=(k%2===0?0.36:0.26)+energy*0.28;
   grd.addColorStop(0,'rgba(255,232,138,0)');
   grd.addColorStop(0.36,`rgba(255,248,188,${clamp(peak,0,0.86).toFixed(3)})`);
   grd.addColorStop(0.72,`rgba(138,236,192,${clamp(peak*0.75,0,0.75).toFixed(3)})`);
   grd.addColorStop(1,'rgba(138,236,192,0)');
   ctx.strokeStyle=grd;
   ctx.lineWidth=Math.max(1.3,dh*(0.007+(k%3)*0.004)+energy*2);
   ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(x1,y1,x2,y2);ctx.stroke();
  }

  // 画卷升腾浮金微尘
  for(const m of scrollMotes){
   const prog=(t*m.speed+m.phase*0.17)%1;
   const u=m.u+Math.sin(t*1.2+m.phase)*m.drift+prog*0.07;
   const v=m.v-prog*0.18;
   const fade=Math.sin(prog*Math.PI);
   if(fade<=0.02)continue;
   const x=toX(u),y=toY(v);
   const a=fade*(0.28+0.22*Math.sin(t*3.6+m.phase)+energy*0.35);
   ctx.fillStyle=m.jade?`rgba(176,252,216,${clamp(a,0,0.9).toFixed(3)})`:`rgba(255,246,184,${clamp(a,0,0.92).toFixed(3)})`;
   ctx.beginPath();ctx.arc(x,y,Math.max(0.85,m.r*(dw/220)),0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
  ctx.restore();
 }

 // 鉴赏阁 16:9 宽幅「地载十六州」青绿山水全景舞台
 function drawDefaultWideScene(ctx,t,params){
  if(!defReady)return;
  const {cw,ch,entReveal=1,skillAmp=0,atkAmp=0,gust=0,shakeX=0,shakeY=0,state='idle',elapsed=0}=params;
  const energy=Math.max(skillAmp,atkAmp,gust*0.55);
  ctx.save();
  ctx.scale(cw/W,ch/H);
  ctx.translate(shakeX,shakeY);

  // 1. 青绿山水云岚全景底图（左右双翼水墨远山 + 暖晨天光）
  const bgGrd=ctx.createLinearGradient(0,0,W,H);
  bgGrd.addColorStop(0,'#0f2428');
  bgGrd.addColorStop(0.45,'#19393c');
  bgGrd.addColorStop(0.82,'#162d2c');
  bgGrd.addColorStop(1,'#0c1a1c');
  ctx.fillStyle=bgGrd;
  ctx.fillRect(0,0,W,H);

  // 放大柔化原图作为两侧景深延展
  ctx.save();
  ctx.globalAlpha=0.34;
  const bgScale=1.05+0.01*Math.sin(t*0.6)+skillAmp*0.02;
  ctx.translate(W/2+Math.sin(t*0.4)*8,H/2+Math.cos(t*0.5)*4);
  ctx.scale(bgScale,bgScale);
  ctx.drawImage(defImg,0,0,defImg.naturalWidth*0.498,defImg.naturalHeight,-W*0.55,-H*0.8,W*1.1,H*1.65);
  ctx.restore();

  // 两侧远山剪影与宣纸岚雾渐变
  ctx.save();
  const sideGrad=ctx.createRadialGradient(W*0.5,H*0.46,180,W*0.5,H*0.48,W*0.6);
  sideGrad.addColorStop(0,'rgba(22,52,50,0.08)');
  sideGrad.addColorStop(0.55,'rgba(12,30,32,0.52)');
  sideGrad.addColorStop(1,'rgba(7,16,18,0.86)');
  ctx.fillStyle=sideGrad;ctx.fillRect(0,0,W,H);
  ctx.restore();

  // 远山青绿剪影（随视差慢移）
  const drawRidge=(yBase,amp,col,shift)=>{
   ctx.fillStyle=col;
   ctx.beginPath();ctx.moveTo(0,H);
   for(let x=0;x<=W;x+=48){
    const y=yBase+Math.sin(x*0.0052+shift)*amp+Math.cos(x*0.012-shift*0.7)*amp*0.45;
    ctx.lineTo(x,y);
   }
   ctx.lineTo(W,H);ctx.closePath();ctx.fill();
  };
  drawRidge(485,48,'rgba(28,68,66,0.45)',t*0.06);
  drawRidge(560,36,'rgba(18,46,48,0.58)',-t*0.09+1.4);

  // 后景「制图六体」青玉鎏金罗盘
  drawCompass(ctx,W*0.5,335,275+skillAmp*55,t,0.16+gust*0.2+skillAmp*0.72+atkAmp*0.28,true);
  drawOrbitGlyphs(ctx,t,true,energy,{cx:W*0.5,rxScale:1,ryScale:1,szScale:1,jade:true});

  // 2. 中央「地载十六州」微动主体（离屏真 Alpha 水平羽化，100% 无缝融入 16:9 青绿山水全景）
  const pw=620,ph=826;
  const px=(W-pw)*0.5,py=-24+(1-entReveal)*28;
  ctx.save();
  ctx.globalAlpha=state==='entrance'?smooth(0.15,0.75,entReveal):1;
  if(!defFeatherCv){
   defFeatherCv=document.createElement('canvas');
   defFeatherCv.width=pw;defFeatherCv.height=ph;
   defFeatherCtx=defFeatherCv.getContext('2d');
  }
  defFeatherCtx.clearRect(0,0,pw,ph);
  drawDefaultPortraitMesh(defFeatherCtx,0,0,pw,ph,t,energy,0.04);
  defFeatherCtx.save();
  defFeatherCtx.globalCompositeOperation='destination-in';
  const fGrad=defFeatherCtx.createLinearGradient(0,0,pw,0);
  fGrad.addColorStop(0,'rgba(0,0,0,0)');
  fGrad.addColorStop(0.20,'rgba(0,0,0,1)');
  fGrad.addColorStop(0.80,'rgba(0,0,0,1)');
  fGrad.addColorStop(1,'rgba(0,0,0,0)');
  defFeatherCtx.fillStyle=fGrad;
  defFeatherCtx.fillRect(0,0,pw,ph);
  defFeatherCtx.restore();
  ctx.drawImage(defFeatherCv,px,py);
  ctx.restore();

  // 3. 贯穿整幅 16:9 的青绿浮金山水长卷光流 + 前景十六州金篆字
  ctx.save();
  ctx.globalCompositeOperation='screen';
  for(let k=0;k<7;k++){
   const lane=0.1+k*0.14;
   const prog=(t*(0.18+k*0.025+energy*0.18)+k*0.17)%1;
   const u0=-0.22+prog*1.42,u1=u0+0.36;
   const x0=u0*W,x1=((u0+u1)*0.5)*W,x2=u1*W;
   const y0=490-58*Math.sin(clamp(u0,0,1)*Math.PI)+(lane-0.5)*110+Math.sin(t*2.2-u0*7+k)*14;
   const y1=490-58*Math.sin(clamp((u0+u1)*0.5,0,1)*Math.PI)+(lane-0.5)*110-16*Math.sin(t*2+k);
   const y2=490-58*Math.sin(clamp(u1,0,1)*Math.PI)+(lane-0.5)*110+Math.sin(t*2.2-u1*7+k)*14;
   const g=ctx.createLinearGradient(x0,y0,x2,y2);
   const peak=0.34+energy*0.32;
   g.addColorStop(0,'rgba(255,234,142,0)');
   g.addColorStop(0.35,`rgba(255,248,192,${clamp(peak,0,0.88).toFixed(3)})`);
   g.addColorStop(0.7,`rgba(126,238,192,${clamp(peak*0.8,0,0.8).toFixed(3)})`);
   g.addColorStop(1,'rgba(126,238,192,0)');
   ctx.strokeStyle=g;ctx.lineWidth=3.6+(k%3)*2.2+energy*3.5;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(x1,y1,x2,y2);ctx.stroke();
  }
  ctx.restore();

  drawOrbitGlyphs(ctx,t,false,energy,{cx:W*0.5,rxScale:1,ryScale:1,szScale:1,jade:true});

  // 入场青雾散开
  if(state==='entrance'&&elapsed<1.55){
   const p=easeInOut(elapsed/1.45),fogA=1-p;
   ctx.save();
   for(const [cx,col] of [[W*(0.3-p*0.65),'18,46,44'],[W*(0.7+p*0.65),'140,180,124'],[W*0.5,'230,224,168']]){
    const fg=ctx.createRadialGradient(cx,H*0.5,40,cx,H*0.5,W*0.55);
    fg.addColorStop(0,`rgba(${col},${(fogA*0.9).toFixed(3)})`);
    fg.addColorStop(0.6,`rgba(${col},${(fogA*0.42).toFixed(3)})`);
    fg.addColorStop(1,`rgba(${col},0)`);
    ctx.fillStyle=fg;ctx.fillRect(0,0,W,H);
   }
   ctx.restore();
  }
  ctx.restore();
 }

 // ==================== 6. 鉴赏阁 16:9 破框外扩特效 ====================
 function drawWideBreakout(brkCtx,cw,ch,params){
  const {state,elapsed,skillAmp,atkAmp,atkSlash,gust,gustT,shakeX,shakeY,burstPool,jadeTone=false}=params;
  brkCtx.clearRect(0,0,cw,ch);
  if(state==='idle'&&gust<=0.02)return;
  brkCtx.save();
  brkCtx.scale(cw/BW,ch/BH);
  brkCtx.translate(OX+shakeX,OY+shakeY);

  // A. 待机偶发小高潮破框掠镜
  if(gust>0.02){
   const gp=gustT/1.55;
   const sx=-160+gp*(W+340),sy=H*0.72-gp*H*0.28;
   brkCtx.save();brkCtx.globalCompositeOperation='screen';
   const lg=brkCtx.createLinearGradient(sx-280,sy+70,sx+220,sy-60);
   lg.addColorStop(0,'rgba(255,224,132,0)');
   lg.addColorStop(0.42,`rgba(255,244,186,${(gust*0.62).toFixed(3)})`);
   lg.addColorStop(0.72,jadeTone?`rgba(128,246,196,${(gust*0.48).toFixed(3)})`:`rgba(128,236,255,${(gust*0.45).toFixed(3)})`);
   lg.addColorStop(1,'rgba(128,236,255,0)');
   brkCtx.strokeStyle=lg;brkCtx.lineWidth=18*gust;brkCtx.lineCap='round';
   brkCtx.beginPath();brkCtx.moveTo(sx-290,sy+75);
   brkCtx.quadraticCurveTo(sx-20,sy-35,sx+240,sy-58);brkCtx.stroke();
   brkCtx.restore();
  }

  // B. 技能爆发（全息《禹贡地域图》长卷 + 写意锥形水墨流金游龙）
  if(state==='skill'&&skillAmp>0.01){
   const p=clamp(elapsed/1.85,0,1);
   brkCtx.save();
   const scProg=easeOutCubic(clamp(elapsed/0.55,0,1));
   const scrollW=880*scProg;
   brkCtx.save();
   brkCtx.globalCompositeOperation='screen';
   brkCtx.translate(725,405);brkCtx.rotate(-0.13);
   const sgScroll=brkCtx.createLinearGradient(-scrollW*0.55,0,scrollW*0.55,0);
   sgScroll.addColorStop(0,'rgba(64,204,242,0)');
   sgScroll.addColorStop(0.16,jadeTone?`rgba(104,236,184,${(skillAmp*0.30).toFixed(3)})`:`rgba(74,212,248,${(skillAmp*0.28).toFixed(3)})`);
   sgScroll.addColorStop(0.5,jadeTone?`rgba(202,255,224,${(skillAmp*0.38).toFixed(3)})`:`rgba(176,246,255,${(skillAmp*0.36).toFixed(3)})`);
   sgScroll.addColorStop(0.84,`rgba(255,224,132,${(skillAmp*0.30).toFixed(3)})`);
   sgScroll.addColorStop(1,'rgba(255,212,102,0)');
   brkCtx.fillStyle=sgScroll;
   brkCtx.beginPath();
   brkCtx.moveTo(-scrollW*0.55,-48);
   brkCtx.quadraticCurveTo(0,-104,scrollW*0.55,-34);
   brkCtx.lineTo(scrollW*0.52,58);
   brkCtx.quadraticCurveTo(0,-4,-scrollW*0.52,46);
   brkCtx.closePath();brkCtx.fill();
   brkCtx.strokeStyle=`rgba(218,252,255,${(skillAmp*0.68).toFixed(3)})`;brkCtx.lineWidth=1.8;brkCtx.stroke();
   brkCtx.strokeStyle=`rgba(255,238,176,${(skillAmp*0.55).toFixed(3)})`;brkCtx.lineWidth=1.4;
   brkCtx.beginPath();
   for(let i=-5;i<=5;i++){
    const mx=(i/5.5)*scrollW*0.45;
    const my=-24+Math.sin(i*1.9)*20-Math.abs(Math.cos(i*1.1))*18;
    if(i===-5)brkCtx.moveTo(mx,my);else brkCtx.lineTo(mx,my);
   }
   brkCtx.stroke();
   brkCtx.restore();

   const buildArc=(s,span)=>{
    const pts=[];
    for(let i=0;i<=40;i++){
     const u=i/40,ang=-2.35+u*span+p*2.2+s*Math.PI;
     const rx=250+u*310+p*85,ry=145+u*185+p*45;
     pts.push([715+Math.cos(ang)*rx,375+Math.sin(ang)*ry-u*42]);
    }
    return pts;
   };
   drawTaperedRibbon(brkCtx,buildArc(0,3.6),44*skillAmp,
    'rgba(10,32,48,0)',jadeTone?`rgba(16,68,56,${(skillAmp*0.52).toFixed(3)})`:`rgba(16,58,86,${(skillAmp*0.52).toFixed(3)})`,'rgba(10,32,48,0)');
   brkCtx.globalCompositeOperation='screen';
   brkCtx.shadowColor='#ffd066';brkCtx.shadowBlur=18;
   drawTaperedRibbon(brkCtx,buildArc(0,3.6),22*skillAmp,
    'rgba(255,216,112,0)',`rgba(255,236,170,${(skillAmp*0.85).toFixed(3)})`,'rgba(255,216,112,0)');
   brkCtx.shadowColor=jadeTone?'#54f0b0':'#4cd8ff';brkCtx.shadowBlur=18;
   drawTaperedRibbon(brkCtx,buildArc(1,3.4),18*skillAmp,
    jadeTone?'rgba(92,240,186,0)':'rgba(92,224,255,0)',
    jadeTone?`rgba(176,255,222,${(skillAmp*0.82).toFixed(3)})`:`rgba(166,246,255,${(skillAmp*0.82).toFixed(3)})`,
    jadeTone?'rgba(92,240,186,0)':'rgba(92,224,255,0)');
   brkCtx.restore();
   drawWideBurstParticles(brkCtx,burstPool,elapsed,skillAmp,false,jadeTone);
  }

  // C. 攻击爆发（泼墨金沙破框横斩）
  if(state==='attack'&&atkAmp>0.01){
   const sp=clamp(atkSlash,0,1);
   brkCtx.save();
   if(sp>0&&sp<1){
    const fade=Math.sin(sp*Math.PI);
    const headX=-170+easeOutCubic(sp)*(W+410),tailX=headX-780;
    const gInk=brkCtx.createLinearGradient(tailX,490,headX,210);
    gInk.addColorStop(0,'rgba(10,20,30,0)');
    gInk.addColorStop(0.32,`rgba(12,26,40,${(fade*0.84).toFixed(3)})`);
    gInk.addColorStop(0.72,jadeTone?`rgba(20,86,74,${(fade*0.78).toFixed(3)})`:`rgba(24,78,118,${(fade*0.78).toFixed(3)})`);
    gInk.addColorStop(1,'rgba(136,236,255,0)');
    brkCtx.strokeStyle=gInk;brkCtx.lineWidth=108*fade;brkCtx.lineCap='round';
    brkCtx.beginPath();brkCtx.moveTo(tailX,535);
    brkCtx.bezierCurveTo(tailX+260,275,headX-260,455,headX,195);brkCtx.stroke();

    brkCtx.globalCompositeOperation='screen';
    const gSand=brkCtx.createLinearGradient(tailX+40,520,headX+30,190);
    gSand.addColorStop(0,'rgba(246,192,88,0)');
    gSand.addColorStop(0.4,`rgba(255,224,132,${(fade*0.78).toFixed(3)})`);
    gSand.addColorStop(0.76,`rgba(255,244,196,${(fade*0.92).toFixed(3)})`);
    gSand.addColorStop(1,'rgba(164,244,255,0)');
    brkCtx.strokeStyle=gSand;brkCtx.lineWidth=44*fade;
    brkCtx.shadowColor='#ffbe44';brkCtx.shadowBlur=32;
    brkCtx.beginPath();brkCtx.moveTo(tailX+55,515);
    brkCtx.bezierCurveTo(tailX+290,295,headX-220,435,headX+30,185);brkCtx.stroke();

    brkCtx.strokeStyle=jadeTone?`rgba(220,255,234,${(fade*0.96).toFixed(3)})`:`rgba(218,252,255,${(fade*0.96).toFixed(3)})`;
    brkCtx.lineWidth=11*fade;brkCtx.shadowColor=jadeTone?'#54f0b0':'#66e6ff';brkCtx.shadowBlur=24;
    brkCtx.beginPath();brkCtx.moveTo(tailX+140,490);
    brkCtx.bezierCurveTo(tailX+330,305,headX-190,415,headX+50,178);brkCtx.stroke();
   }
   brkCtx.restore();
   drawWideBurstParticles(brkCtx,burstPool,elapsed,atkAmp,true,jadeTone);
  }

  // D. 入场尾焰
  if(state==='entrance'&&elapsed>0.25&&elapsed<1.85){
   const ef=Math.sin(((elapsed-0.25)/1.60)*Math.PI);
   drawWideBurstParticles(brkCtx,burstPool,elapsed-0.25,ef*0.72,false,jadeTone);
  }
  brkCtx.restore();
 }

 function drawWideBurstParticles(ctx,pool,elapsed,amp,isAtk,jadeTone){
  if(!pool)return;
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  for(const g of pool.glyphs){
   const lt=elapsed-g.delay;if(lt<=0)continue;
   const x=g.x+g.vx*lt*0.85,y=g.y+g.vy*lt*0.85+60*lt*lt;
   const a=clamp(amp*smooth(0,0.14,lt),0,0.96);
   ctx.save();ctx.translate(x,y);ctx.rotate(g.rot+lt*0.35);
   const sc=0.72+easeOutCubic(Math.min(1,lt*2.2))*0.55;ctx.scale(sc,sc);
   ctx.font=`900 ${g.size}px STKaiti,KaiTi,serif`;
   ctx.shadowColor=g.cyan?(jadeTone?'#48eba8':'#42d8ff'):'#ffb838';ctx.shadowBlur=16;
   ctx.fillStyle=g.cyan?(jadeTone?`rgba(188,255,224,${a.toFixed(3)})`:`rgba(182,248,255,${a.toFixed(3)})`):`rgba(255,244,196,${a.toFixed(3)})`;
   ctx.fillText(g.ch,0,0);ctx.restore();
  }
  for(const s of pool.sparks){
   const x=s.x+s.vx*elapsed*0.75,y=s.y+s.vy*elapsed*0.75+90*elapsed*elapsed;
   const a=clamp(amp*0.9,0,0.95);
   ctx.strokeStyle=s.ink?`rgba(14,28,42,${a.toFixed(3)})`:s.cyan?(jadeTone?`rgba(148,255,212,${a.toFixed(3)})`:`rgba(148,244,255,${a.toFixed(3)})`):`rgba(255,232,148,${a.toFixed(3)})`;
   ctx.lineWidth=s.w*(isAtk?1.35:1);ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-s.vx*0.04,y-s.vy*0.04);ctx.stroke();
  }
  ctx.restore();
 }

 // ==================== 7. 局内右下角 #mine 破框爆发画布（约 1 秒轻盈爆发，随后丝滑回待机） ====================
 const heroBurst={active:false,kind:'skill',label:'',startSec:-10,dur:1.18,pool:null,tone:'gold'};
 let heroGustStart=-10,heroNextGust=6.8;

 function drawHeroBreakout(ctx,cw,ch,t,skin){
  ctx.clearRect(0,0,cw,ch);
  const bElapsed=t-heroBurst.startSec;
  const inBurst=heroBurst.active&&bElapsed>=0&&bElapsed<heroBurst.dur;
  if(heroBurst.active&&bElapsed>=heroBurst.dur)heroBurst.active=false;

  const gT=t-heroGustStart;
  const gust=(!inBurst&&skin==='xingyu'&&gT>=0&&gT<=1.15)?Math.sin((gT/1.15)*Math.PI):0;
  if(!inBurst&&gust<=0.02)return;

  // 画布覆盖 #mine .portrait 外扩区域：left:-82%, top:-54%, width:210%, height:180%
  // 因此武将框中心位于画布 (pxC = (82+50)/210 = 0.6286, pyC = (54+50)/180 = 0.578)
  const pxC=cw*(132/210),pyC=ch*(104/180);
  const boxW=cw*(100/210),boxH=ch*(100/180);
  const isJade=skin==='default';

  // 待机偶发「流沙掠镜」轻流光掠过边框
  if(gust>0.02){
   const gp=gT/1.15;
   const x0=pxC-boxW*0.85+gp*boxW*1.65,y0=pyC+boxH*0.26-gp*boxH*0.62;
   ctx.save();ctx.globalCompositeOperation='screen';
   const lg=ctx.createLinearGradient(x0-boxW*0.45,y0+boxH*0.16,x0+boxW*0.42,y0-boxH*0.14);
   lg.addColorStop(0,'rgba(255,224,132,0)');
   lg.addColorStop(0.45,`rgba(255,242,188,${(gust*0.58).toFixed(3)})`);
   lg.addColorStop(0.76,`rgba(124,236,255,${(gust*0.44).toFixed(3)})`);
   lg.addColorStop(1,'rgba(124,236,255,0)');
   ctx.strokeStyle=lg;ctx.lineWidth=Math.max(4,boxW*0.055)*gust;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x0-boxW*0.46,y0+boxH*0.16);
   ctx.quadraticCurveTo(x0,y0-boxH*0.10,x0+boxW*0.42,y0-boxH*0.14);ctx.stroke();
   ctx.restore();
   return;
  }

  const p=clamp(bElapsed/heroBurst.dur,0,1);
  const amp=p<0.24?easeOutCubic(p/0.24):Math.max(0,1-easeInOut((p-0.34)/0.66));
  const isAtk=heroBurst.kind==='attack';
  const isFire=heroBurst.tone==='fire';
  const isThunder=heroBurst.tone==='thunder';

  ctx.save();
  if(!isAtk){
   // === 技能爆发（茂著 / 尽览 / 采风）：半透全息舆图弧带 + 双锥形墨金游龙向左上破框飞扬 ===
   const scProg=easeOutCubic(clamp(p/0.45,0,1));
   const sw=boxW*1.75*scProg;
   ctx.save();
   ctx.globalCompositeOperation='screen';
   ctx.translate(pxC-boxW*0.16,pyC-boxH*0.14);ctx.rotate(-0.24);
   const sg=ctx.createLinearGradient(-sw*0.5,0,sw*0.5,0);
   sg.addColorStop(0,'rgba(64,204,242,0)');
   sg.addColorStop(0.2,isJade?`rgba(112,240,188,${(amp*0.32).toFixed(3)})`:`rgba(82,218,248,${(amp*0.30).toFixed(3)})`);
   sg.addColorStop(0.55,`rgba(255,244,192,${(amp*0.38).toFixed(3)})`);
   sg.addColorStop(1,'rgba(255,212,102,0)');
   ctx.fillStyle=sg;
   ctx.beginPath();
   ctx.moveTo(-sw*0.52,-boxH*0.09);ctx.quadraticCurveTo(0,-boxH*0.20,sw*0.52,-boxH*0.07);
   ctx.lineTo(sw*0.48,boxH*0.10);ctx.quadraticCurveTo(0,-boxH*0.02,-sw*0.48,boxH*0.09);
   ctx.closePath();ctx.fill();
   ctx.strokeStyle=`rgba(235,252,255,${(amp*0.72).toFixed(3)})`;ctx.lineWidth=1.4;ctx.stroke();
   ctx.restore();

   // 双写意锥形水墨流金/青墨游龙弧带破出上/左边框
   const buildArc=(s,span)=>{
    const pts=[];
    for(let i=0;i<=28;i++){
     const u=i/28,ang=-2.65+u*span+p*2.1+s*Math.PI;
     const rx=boxW*(0.42+u*0.64+p*0.14),ry=boxH*(0.30+u*0.44+p*0.10);
     pts.push([pxC-boxW*0.12+Math.cos(ang)*rx,pyC-boxH*0.08+Math.sin(ang)*ry]);
    }
    return pts;
   };
   drawTaperedRibbon(ctx,buildArc(0,3.4),boxW*0.15*amp,
    'rgba(8,26,38,0)',isJade?`rgba(16,66,54,${(amp*0.54).toFixed(3)})`:`rgba(14,54,82,${(amp*0.54).toFixed(3)})`,'rgba(8,26,38,0)');
   ctx.globalCompositeOperation='screen';
   ctx.shadowColor='#ffd066';ctx.shadowBlur=12;
   drawTaperedRibbon(ctx,buildArc(0,3.4),boxW*0.082*amp,
    'rgba(255,216,112,0)',`rgba(255,240,178,${(amp*0.9).toFixed(3)})`,'rgba(255,216,112,0)');
   ctx.shadowColor=isJade?'#52f0b2':'#48d8ff';ctx.shadowBlur=12;
   drawTaperedRibbon(ctx,buildArc(1,3.2),boxW*0.068*amp,
    'rgba(92,228,255,0)',isJade?`rgba(176,255,222,${(amp*0.86).toFixed(3)})`:`rgba(170,248,255,${(amp*0.86).toFixed(3)})`,'rgba(92,228,255,0)');
  }else{
   // === 攻击爆发（出杀）：泼墨流沙笔锋斜斩自右下破框直指左上敌将 ===
   const sp=clamp(p/0.86,0,1);
   if(sp>0&&sp<1){
    const fade=Math.sin(sp*Math.PI);
    const pts=[];
    for(let i=0;i<=24;i++){
     const u=i/24;
     const prog=clamp(sp*1.35-0.35*(1-u),0,1);
     const x=pxC+boxW*0.56-prog*boxW*1.65;
     const y=pyC+boxH*0.42-prog*boxH*1.12-Math.sin(u*Math.PI)*boxH*0.18;
     pts.push([x,y]);
    }
    drawTaperedRibbon(ctx,pts,boxW*0.36*fade,
     'rgba(10,18,28,0)',isFire?`rgba(86,20,12,${(fade*0.82).toFixed(3)})`:`rgba(14,42,68,${(fade*0.82).toFixed(3)})`,'rgba(10,18,28,0)');
    ctx.globalCompositeOperation='screen';
    ctx.shadowColor=isFire?'#ff7828':isThunder?'#5ea8ff':'#ffbe44';ctx.shadowBlur=18;
    drawTaperedRibbon(ctx,pts,boxW*0.18*fade,
     'rgba(255,212,110,0)',
     isFire?`rgba(255,156,74,${(fade*0.92).toFixed(3)})`:isThunder?`rgba(132,208,255,${(fade*0.92).toFixed(3)})`:`rgba(255,232,148,${(fade*0.92).toFixed(3)})`,
     'rgba(255,244,196,0)');
    drawTaperedRibbon(ctx,pts,boxW*0.055*fade,
     'rgba(255,255,255,0)',`rgba(240,254,255,${(fade*0.98).toFixed(3)})`,'rgba(255,255,255,0)');
   }
  }

  // 破框飞散十六州篆字与金沙火花
  const pool=heroBurst.pool;
  if(pool){
   ctx.textAlign='center';ctx.textBaseline='middle';
   for(const g of pool.glyphs){
    const lt=bElapsed-g.delay;if(lt<=0)continue;
    const dist=easeOutCubic(clamp(lt/0.85,0,1));
    const gx=pxC-boxW*0.10+Math.cos(g.ang)*boxW*(0.38+dist*0.72);
    const gy=pyC-boxH*0.08+Math.sin(g.ang)*boxH*(0.32+dist*0.56);
    const a=clamp(amp*smooth(0,0.12,lt),0,0.95);
    ctx.save();ctx.translate(gx,gy);ctx.rotate(g.rot+lt*0.4);
    const fs=Math.max(12,Math.round(boxW*0.125));
    ctx.font=`900 ${fs}px STKaiti,KaiTi,serif`;
    ctx.shadowColor=isFire?'#ff7030':(g.cyan?(isJade?'#48eba8':'#44daff'):'#ffb838');ctx.shadowBlur=10;
    ctx.fillStyle=isFire?`rgba(255,212,158,${a.toFixed(3)})`:g.cyan?`rgba(182,248,255,${a.toFixed(3)})`:`rgba(255,244,196,${a.toFixed(3)})`;
    ctx.fillText(g.ch,0,0);ctx.restore();
   }
   for(const s of pool.sparks){
    const dist=clamp(bElapsed/0.9,0,1);
    const r0=boxW*(0.15+dist*0.95);
    const sx=pxC-boxW*0.08+Math.cos(s.a)*r0;
    const sy=pyC-boxH*0.06+Math.sin(s.a)*r0*(isAtk?0.68:0.88);
    const a=clamp(amp*0.9,0,0.92);
    ctx.strokeStyle=isFire?`rgba(255,186,104,${a.toFixed(3)})`:s.cyan?`rgba(148,244,255,${a.toFixed(3)})`:`rgba(255,232,148,${a.toFixed(3)})`;
    ctx.lineWidth=Math.max(1.1,boxW*0.011);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx-Math.cos(s.a)*boxW*0.085,sy-Math.sin(s.a)*boxW*0.085);ctx.stroke();
   }
  }

  // 边框外侧（主公金柱左侧暗色留白处，绝不遮挡「魏·裴秀」名旌或主公印柱）轻盈水墨书法印铭
  if(heroBurst.label){
   const la=p<0.18?easeOutCubic(p/0.18):Math.max(0,1-easeInOut((p-0.52)/0.48));
   const lx=pxC-boxW*1.06,ly=pyC-boxH*0.26-(1-la)*8;
   ctx.save();
   ctx.translate(lx,ly);
   const fs=Math.max(15,Math.round(boxW*0.145));
   const pillW=fs*(heroBurst.label.length+0.9),pillH=fs*1.32;
   const pg=ctx.createRadialGradient(0,0,2,0,0,pillW*0.62);
   pg.addColorStop(0,`rgba(8,18,24,${(la*0.86).toFixed(3)})`);
   pg.addColorStop(0.7,`rgba(8,18,24,${(la*0.45).toFixed(3)})`);
   pg.addColorStop(1,'rgba(8,18,24,0)');
   ctx.fillStyle=pg;
   ctx.beginPath();ctx.ellipse(0,0,pillW*0.62,pillH*0.58,0,0,Math.PI*2);ctx.fill();
   ctx.font=`900 ${fs}px STKaiti,KaiTi,"Songti SC",serif`;
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.shadowColor=isFire?'rgba(255,82,36,0.92)':isThunder?'rgba(72,164,255,0.92)':'rgba(255,196,68,0.92)';
   ctx.shadowBlur=14;
   ctx.strokeStyle=`rgba(14,10,6,${(la*0.95).toFixed(3)})`;ctx.lineWidth=3.6;
   ctx.strokeText(heroBurst.label,0,0);
   ctx.fillStyle=isFire?`rgba(255,222,172,${la.toFixed(3)})`:isThunder?`rgba(208,244,255,${la.toFixed(3)})`:`rgba(255,244,200,${la.toFixed(3)})`;
   ctx.fillText(heroBurst.label,0,0);
   ctx.restore();
  }
  ctx.restore();
 }

 // ==================== 8. 实例管理与主循环 ====================
 const instances=new Map(); // hostEl -> {canvas,ctx,mode}
 let heroBreakout={host:null,canvas:null,ctx:null};
 let defFeatherCv=null,defFeatherCtx=null;
 let gallery=null; // 当前打开的鉴赏阁实例
 let rafId=0,startMs=null,frozen=false;

 function isReduced(){
  if(typeof document==='undefined')return true;
  return document.documentElement.classList.contains('quiet-fx');
 }

 function isLegStatic(){
  if(typeof document==='undefined')return false;
  return document.documentElement.dataset.legStatic==='1';
 }

 function activeSkin(){
  if(typeof document==='undefined')return 'default';
  const root=document.documentElement;
  if(root.classList.contains('custom-me'))return 'custom';
  const s=root.dataset.heroSkin;
  return (s==='xingyu'||s==='chisu')?s:'default';
 }

 function resizeCanvas(host,canvas,maxW){
  const rect=host.getBoundingClientRect();
  if(!rect.width||!rect.height)return false;
  const dpr=Math.min(window.devicePixelRatio||1,1.75);
  const scale=Math.min(dpr,maxW/Math.max(1,rect.width));
  const nw=Math.max(64,Math.round(rect.width*scale));
  const nh=Math.max(64,Math.round(rect.height*scale));
  if(canvas.width!==nw||canvas.height!==nh){canvas.width=nw;canvas.height=nh}
  return true;
 }

 function attachPortrait(host,mode){
  if(!host)return;
  let inst=instances.get(host);
  if(!inst){
   const canvas=document.createElement('canvas');
   canvas.className='live-skin-canvas';
   canvas.setAttribute('aria-hidden','true');
   host.insertBefore(canvas,host.firstChild);
   inst={canvas,ctx:canvas.getContext('2d'),mode};
   instances.set(host,inst);
  }else{
   inst.mode=mode;
   if(inst.canvas.parentNode!==host)host.insertBefore(inst.canvas,host.firstChild);
  }
  resizeCanvas(host,inst.canvas,mode==='welcome'?520:280);
 }

 function detachPortrait(host){
  const inst=instances.get(host);
  if(!inst)return;
  inst.canvas.remove();
  instances.delete(host);
 }

 function attachHeroBreakout(){
  const port=document.querySelector('#mine .portrait');
  if(!port){
   if(heroBreakout.canvas)heroBreakout.canvas.remove();
   heroBreakout={host:null,canvas:null,ctx:null};
   return;
  }
  if(heroBreakout.host===port&&heroBreakout.canvas?.isConnected)return;
  if(heroBreakout.canvas)heroBreakout.canvas.remove();
  const cv=document.createElement('canvas');
  cv.className='hero-breakout-canvas';
  cv.setAttribute('aria-hidden','true');
  port.appendChild(cv);
  heroBreakout={host:port,canvas:cv,ctx:cv.getContext('2d')};
 }

 function sync(){
  if(typeof document==='undefined')return;
  const skin=activeSkin();
  const isLive=(skin==='xingyu'||skin==='chisu');
  const wanted=new Map();

  // 1. 牌桌右下角裴秀立绘（传说「行舆开秘」与限定「尺素山河」启用实时画布；经典「地载十六州」纯静态）
  const meArt=document.querySelector('#mine .artbox');
  if(isLive&&meArt)wanted.set(meArt,'hero');

  // 2. 山河卷首封面立绘
  const wel=document.getElementById('welcome');
  const welArt=wel&&!wel.hidden?wel.querySelector('.welcome-art'):null;
  if(isLive&&welArt)wanted.set(welArt,'welcome');

  for(const host of [...instances.keys()]){
   if(!wanted.has(host)||!host.isConnected)detachPortrait(host);
  }
  for(const [host,mode] of wanted)attachPortrait(host,mode);

  // 仅限定动皮「尺素山河」挂载局内克制破框画布（传说皮严格保持原地微动，无局内破框！）
  if(skin==='chisu'&&meArt){
   attachHeroBreakout();
  }else{
   if(heroBreakout.canvas)heroBreakout.canvas.remove();
   heroBreakout={host:null,canvas:null,ctx:null};
   heroBurst.active=false;
  }

  // 鉴赏阁关闭检测
  if(gallery&&(!gallery.root.isConnected||!document.getElementById('sheet')?.open)){
   gallery=null;
  }

  if(skin==='xingyu'||gallery?.skin==='xingyu')loadRig();
  if(skin==='chisu'||gallery?.skin==='chisu')loadChisu();
  if(skin==='default'||gallery?.skin==='default')loadDefault();
  renderAll(performance.now());
  tickCheck();
 }

 // 仅限定动皮「尺素山河」响应局内技能（茂著/尽览/采风）与出杀（杀/火杀/雷杀）清雅破框联动
 function burst(kind,label){
  if(activeSkin()!=='chisu'||isReduced()||typeof document==='undefined')return;
  const now=performance.now();
  if(startMs===null)startMs=now;
  heroBurst.active=true;
  heroBurst.kind=kind==='attack'?'attack':'skill';
  heroBurst.label=label||(kind==='attack'?'杀':'尽览');
  heroBurst.tone=label==='火杀'?'fire':label==='雷杀'?'thunder':'gold';
  heroBurst.startSec=(now-startMs)/1000;
  heroBurst.dur=heroBurst.kind==='attack'?1.35:1.65;
  attachHeroBreakout();
  loadChisu();
  tickCheck();
 }

 // ==================== 9. 16:9 「典藏皮肤鉴赏阁」三品阶挂载控制器 ====================
 const SKIN_INFO={
  chisu:{
   id:'chisu',name:'尺素山河 * 裴秀',shortName:'尺素山河',
   badge:'限定',badgeCls:'limited',
   subtitle:'晋 · 限定动皮「东堂定图 · 清雅青绿留白宗师风」',
   bio:'西晋司空裴秀，字季彦。临风东堂，白玉小楷轻点尺素，一卷《禹贡地域图》青绿舒展、经纬暗明，以「制图六体」一笔定九州山河。',
   gustLabel:'触发待机小高潮（笔锋点州 · 隶书微亮）',
   rigNote:'<b>《尺素山河》全新限定动皮：</b>① <b>西晋司空礼服 + 右手执白玉小楷 + 65% 云海青绿留白</b>；② <b>11 层亚像素零断层骨骼</b>，支持运镜入场、技能《禹贡》展卷「计里画方」金线、攻击单道青金飞白墨弧，并与对局技能/出杀联动。',
   hasXray:true,noFxPanel:false
  },
  xingyu:{
   id:'xingyu',name:'行舆开秘 * 裴秀',shortName:'行舆开秘',
   badge:'传说',badgeCls:'legendary',
   subtitle:'晋 · 传说皮肤（支持动态 / 静态一键切换）',
   bio:'裴秀，字季彦，河东闻喜人。考订古今地名，编成《禹贡地域图》，创立「制图六体」——分率、准望、道里、高下、方邪、迂直。负舆执笔，纵览十六州山河。',
   gustLabel:'',
   rigNote:'<b>官图精修传说皮（支持动/静切换）：</b>10 层零断层高清骨骼，还原原图左肩红穗飘巾、曲竹青铜风铃摆动与同款「隶书」十六州古印及城楼徽记；上方可随时在<b>【动态】</b>与<b>【静态】</b>之间一键切换。',
   hasXray:true,noFxPanel:true
  },
  default:{
   id:'default',name:'地载十六州 * 裴秀',shortName:'地载十六州',
   badge:'经典',badgeCls:'jade',
   subtitle:'魏 · 经典静态皮肤',
   bio:'登东堂综文宣艺，绘湖海于一苇，览山河于一叶。展卷绘川，尽显魏晋制图宗师儒雅风骨。',
   gustLabel:'',
   rigNote:'<b>经典静态立绘：</b>还原《三国杀 OL》裴秀初始原画静谧质感，不含动态效果。',
   hasXray:false,isStatic:true
  }
 };
 const CHISU_STATE_TXT={
  entrance:'运镜入场 · 落笔定经纬',
  idle:'东堂待机 · 清风展卷',
  skill:'技能爆发 · 制图六体展卷点州',
  attack:'攻击爆发 · 一笔定疆青金墨弧',
  gust:'待机小高潮 · 笔锋点州隶书微亮'
 };
 const VOICE_LINES=[
  ['茂著 · 登东堂综文宣艺，忝作儒林之丈。','茂著 · 身负可育之材，当以栋梁处之。'],
  ['尽览 · 绘湖海于一苇，览山河于一叶。','尽览 · 堪舆之经纬，国家之方圆。'],
  ['采风 · 世皆吾师，当道法自然。','采风 · 言天下之事，形四方之风，吾道不穷。'],
  ['阵亡 · 此酒微寒，不妨入腹……']
 ];

 function mountGallery(rootEl,initialSkin){
  if(!rootEl)return null;
  const skin=(initialSkin==='chisu'||initialSkin==='xingyu')?initialSkin:'default';
  const mainCv=rootEl.querySelector('.gal-main-canvas');
  const brkCv=rootEl.querySelector('.gal-breakout-canvas');
  if(!mainCv||!brkCv)return null;

  const now=performance.now();
  if(startMs===null)startMs=now;
  const t0=(now-startMs)/1000;

  const gObj={
   root:rootEl,skin,
   mainCv,mainCtx:mainCv.getContext('2d'),
   brkCv,brkCtx:brkCv.getContext('2d'),
   state:skin==='chisu'?'entrance':'idle',stateStart:t0,
   gustStart:-10,gustIndex:0,nextGustAt:1e9,
   xray:false,burstPool:null,
   lineTimer:0,
   lineCursor:VOICE_LINES.map(()=>0)
  };
  gallery=gObj;
  loadRig();loadChisu();loadDefault();

  const updateHud=()=>{
   const info=SKIN_INFO[gObj.skin];
   const legStatic=isLegStatic();
   const pill=rootEl.querySelector('.gal-state-pill');
   const txt=rootEl.querySelector('.gal-state-txt');
   if(gObj.skin==='chisu'){
    const isBurst=gObj.state==='entrance'||gObj.state==='skill'||gObj.state==='attack';
    if(txt)txt.textContent=CHISU_STATE_TXT[gObj.state]||CHISU_STATE_TXT.idle;
    if(pill)pill.classList.toggle('burst',isBurst);
   }else{
    if(txt)txt.textContent=info.isStatic?'经典静态 · 原画赏析':(legStatic?'传说静态 · 高清原画赏析':'传说动态 · 原地柔动赏析');
    if(pill)pill.classList.toggle('burst',false);
   }
   const hideFx=!!info.isStatic||!!info.noFxPanel;
   const fxHead=rootEl.querySelector('.gal-fx-head'),fxGrid=rootEl.querySelector('.gal-fx-grid');
   if(fxHead)fxHead.hidden=hideFx;
   if(fxGrid){
    fxGrid.hidden=hideFx;
    fxGrid.querySelectorAll('[data-gal-fx]').forEach(b=>{
     b.classList.toggle('active',!hideFx&&b.dataset.galFx===gObj.state);
    });
   }
   const motWrap=rootEl.querySelector('[data-gal-motion-wrap]');
   if(motWrap){
    motWrap.hidden=gObj.skin!=='xingyu';
    motWrap.querySelectorAll('[data-gal-motion]').forEach(b=>{
     b.setAttribute('aria-pressed',String((b.dataset.galMotion==='static')===legStatic));
    });
   }
   const xrayBtn=rootEl.querySelector('[data-gal-xray]');
   if(xrayBtn){
    xrayBtn.hidden=!info.hasXray;
    xrayBtn.setAttribute('aria-pressed',String(gObj.xray&&info.hasXray));
   }
  };

  const updateSkinUI=()=>{
   const info=SKIN_INFO[gObj.skin];
   const equipped=activeSkin()===gObj.skin;
   const titleEl=rootEl.querySelector('.gal-skin-title');
   if(titleEl)titleEl.innerHTML=`${info.name}<small>${info.subtitle}</small>`;
   const bioEl=rootEl.querySelector('.gal-bio-text');
   if(bioEl)bioEl.textContent=info.bio;
   const noteEl=rootEl.querySelector('.gal-rig-note');
   if(noteEl)noteEl.innerHTML=info.rigNote;
   const gustLabel=rootEl.querySelector('[data-gal-fx="gust"] .gal-fx-label');
   if(gustLabel&&info.gustLabel)gustLabel.textContent=info.gustLabel;
   const seal=rootEl.querySelector('.gal-limited-seal');
   if(seal){seal.textContent=info.badge;seal.className='gal-limited-seal '+info.badgeCls}
   rootEl.querySelectorAll('[data-gal-tab]').forEach(b=>{
    const id=b.dataset.galTab;
    b.setAttribute('aria-selected',String(id===gObj.skin));
    b.classList.toggle('equipped',activeSkin()===id);
   });
   const eqBtn=rootEl.querySelector('[data-gal-equip]');
   if(eqBtn){
    eqBtn.textContent=equipped?'✓ 当前已穿戴':'穿戴此皮肤';
    eqBtn.disabled=equipped;
   }
   updateHud();
  };

  const setGalState=(next,nowSec)=>{
   gObj.state=gObj.skin==='chisu'?next:'idle';
   gObj.stateStart=nowSec;
   updateHud();
  };

  const resetVoiceButtons=()=>{
   gObj.lineCursor=VOICE_LINES.map(()=>0);
   rootEl.querySelectorAll('[data-gal-line]').forEach(b=>{
    b.classList.remove('playing');
    const ic=b.querySelector('span:last-child');
    if(ic)ic.textContent='❝';
   });
  };

  const showGalLine=(idx,fixedSlot)=>{
   const sub=rootEl.querySelector('.gal-voice-sub');
   const list=VOICE_LINES[idx];
   if(!sub||!list||!list.length)return;
   const slot=typeof fixedSlot==='number'
    ?((fixedSlot%list.length)+list.length)%list.length
    :(gObj.lineCursor[idx]||0)%list.length;
   gObj.lineCursor[idx]=(slot+1)%list.length;
   sub.textContent=list[slot];
   sub.classList.add('show');
   rootEl.querySelectorAll('[data-gal-line]').forEach(b=>{
    const isCur=Number(b.dataset.galLine)===idx;
    b.classList.toggle('playing',isCur);
    const ic=b.querySelector('span:last-child');
    if(ic&&isCur)ic.textContent=list.length>1?`${slot+1}/${list.length}`:'❝';
   });
   clearTimeout(gObj.lineTimer);
   gObj.lineTimer=setTimeout(()=>{
    sub.classList.remove('show');
    rootEl.querySelectorAll('[data-gal-line].playing').forEach(b=>b.classList.remove('playing'));
   },3600);
  };

  rootEl.addEventListener('click',e=>{
   const nowSec=(performance.now()-(startMs??performance.now()))/1000;
   const tab=e.target.closest('[data-gal-tab]');
   if(tab){
    const id=tab.dataset.galTab;
    gObj.skin=(id==='chisu'||id==='xingyu')?id:'default';
    if(!SKIN_INFO[gObj.skin].hasXray)gObj.xray=false;
    resetVoiceButtons();
    gObj.gustStart=-10;
    setGalState(gObj.skin==='chisu'?'entrance':'idle',nowSec);
    updateSkinUI();
    renderAll(performance.now());
    tickCheck();
    if(typeof sfx==='function')sfx('pick');
    return;
   }
   const fxBtn=e.target.closest('[data-gal-fx]');
   if(fxBtn&&gObj.skin==='chisu'){
    const fx=fxBtn.dataset.galFx;
    if(fx==='gust'){
     gObj.state='idle';gObj.stateStart=nowSec;
     gObj.gustStart=nowSec;gObj.gustIndex++;
     const txt=rootEl.querySelector('.gal-state-txt');
     if(txt)txt.textContent=CHISU_STATE_TXT.gust;
    }else{
     gObj.gustStart=-10;
     setGalState(fx,nowSec);
     if(fx==='skill')showGalLine(1);
     else if(fx==='attack')showGalLine(0);
    }
    renderAll(performance.now());
    tickCheck();
    if(typeof sfx==='function')sfx('pick');
    return;
   }
   const lineBtn=e.target.closest('[data-gal-line]');
   if(lineBtn){
    const idx=Number(lineBtn.dataset.galLine);
    showGalLine(idx);
    if(gObj.skin==='chisu'&&idx<=2&&gObj.state==='idle'){
     setGalState('skill',nowSec);
     tickCheck();
    }
    if(typeof sfx==='function')sfx('pick');
    return;
   }
   const motBtn=e.target.closest('[data-gal-motion]');
   if(motBtn){
    const wantStatic=motBtn.dataset.galMotion==='static';
    if(window.Court?.setLegStatic)window.Court.setLegStatic(wantStatic);
    else document.documentElement.dataset.legStatic=wantStatic?'1':'0';
    updateHud();
    renderAll(performance.now());
    tickCheck();
    if(typeof sfx==='function')sfx('pick');
    return;
   }
   const xrayBtn=e.target.closest('[data-gal-xray]');
   if(xrayBtn){
    gObj.xray=!gObj.xray;updateHud();
    renderAll(performance.now());
    if(typeof sfx==='function')sfx('pick');
    return;
   }
   const eqBtn=e.target.closest('[data-gal-equip]');
   if(eqBtn&&!eqBtn.disabled){
    if(window.Court?.setHeroSkin)window.Court.setHeroSkin(gObj.skin,true);
    else document.documentElement.dataset.heroSkin=gObj.skin;
    updateSkinUI();
    if(typeof sfx==='function')sfx('start');
    if(typeof toast==='function')toast('已穿戴皮肤：'+SKIN_INFO[gObj.skin].shortName);
   }
  });

  gObj.setState=setGalState;
  gObj.showLine=showGalLine;
  gObj.updateSkinUI=updateSkinUI;
  gObj.updateHud=updateHud;
  updateSkinUI();
  renderAll(performance.now());
  tickCheck();
  return gObj;
 }

 function renderGalleryFrame(gObj,t){
  const frame=gObj.mainCv.parentElement;
  if(!frame)return;
  const rect=frame.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const dpr=Math.min(window.devicePixelRatio||1,1.6);
  const mw=clamp(Math.round(rect.width*dpr),480,1344);
  const mh=Math.round(mw*(H/W));
  if(gObj.mainCv.width!==mw||gObj.mainCv.height!==mh){gObj.mainCv.width=mw;gObj.mainCv.height=mh}
  const bw=Math.round(mw*(BW/W)),bh=Math.round(mh*(BH/H));
  if(gObj.brkCv.width!==bw||gObj.brkCv.height!==bh){gObj.brkCv.width=bw;gObj.brkCv.height=bh}

  gObj.mainCtx.clearRect(0,0,mw,mh);
  gObj.brkCtx.clearRect(0,0,bw,bh);

  if(gObj.skin==='chisu'){
   let el=Math.max(0,t-gObj.stateStart);
   if(!frozen){
    if(gObj.state==='entrance'&&el>=3.4){gObj.state='idle';gObj.stateStart=t;el=0;gObj.updateHud()}
    else if(gObj.state==='skill'&&el>=2.2){gObj.state='idle';gObj.stateStart=t;el=0;gObj.updateHud()}
    else if(gObj.state==='attack'&&el>=1.6){gObj.state='idle';gObj.stateStart=t;el=0;gObj.updateHud()}
   }
   const gT=t-gObj.gustStart;
   const gustAmt=(gObj.state==='idle'&&gT>=0&&gT<=1.85)?Math.sin((gT/1.85)*Math.PI):0;
   drawChisuScene(gObj.mainCtx,gObj.brkCtx,t,{
    cw:mw,ch:mh,bw,bh,wide:true,
    state:gObj.state,elapsed:el,gustAmt,gustIndex:gObj.gustIndex,
    xray:gObj.xray
   });
  }else if(gObj.skin==='xingyu'){
   const params={
    cw:mw,ch:mh,wide:true,state:'idle',elapsed:0,
    entReveal:1,skillAmp:0,atkAmp:0,atkSlash:0,gust:0,gustT:0,
    heroAlpha:1,shakeX:0,shakeY:0,xray:gObj.xray,
    staticMode:isLegStatic(),
    burstPool:null,jadeTone:false
   };
   drawXingyuScene(gObj.mainCtx,t,params);
  }else{
   drawDefaultStaticCard(gObj.mainCtx,mw,mh);
  }
 }

 // ==================== 10. 统一帧调度 ====================
 function renderAll(now){
  if(startMs===null)startMs=now;
  const t=isReduced()?0:(now-startMs)/1000;

  // 若鉴赏阁开启，优先把全部 GPU 预算给鉴赏阁宽屏动皮
  if(gallery&&gallery.root.isConnected&&document.getElementById('sheet')?.open){
   renderGalleryFrame(gallery,t);
   return;
  }

  const skin=activeSkin();
  const bElapsed=t-heroBurst.startSec;
  const inChisuBurst=(skin==='chisu'&&heroBurst.active&&bElapsed>=0&&bElapsed<heroBurst.dur);

  for(const [host,inst] of instances){
   if(!host.isConnected){detachPortrait(host);continue}
   const maxW=inst.mode==='welcome'?520:280;
   if(!resizeCanvas(host,inst.canvas,maxW))continue;
   const cw=inst.canvas.width,ch=inst.canvas.height;
   inst.ctx.clearRect(0,0,cw,ch);
   if(skin==='chisu'){
    drawChisuScene(inst.ctx,null,t,{
     cw,ch,wide:false,isWelcome:inst.mode==='welcome',
     state:(inst.mode==='hero'&&inChisuBurst)?heroBurst.kind:'idle',
     elapsed:(inst.mode==='hero'&&inChisuBurst)?bElapsed:0,
     gustAmt:0
    });
   }else if(skin==='xingyu'){
    // 传说皮纯原地柔和微动（零技能/攻击爆发特效、零掠镜闪光）
    drawXingyuScene(inst.ctx,t,{
     cw,ch,wide:false,isWelcome:inst.mode==='welcome',
     skillAmp:0,atkAmp:0,gust:0
    });
   }
  }

  if(skin==='chisu'&&heroBreakout.host&&heroBreakout.canvas?.isConnected){
   if(resizeCanvas(heroBreakout.host,heroBreakout.canvas,480)){
    drawChisuHeroBreakout(heroBreakout.ctx,heroBreakout.canvas.width,heroBreakout.canvas.height,t);
   }
  }
 }

 function drawDefaultStaticCard(ctx,cw,ch){
  if(!defReady)return;
  ctx.save();
  ctx.scale(cw/W,ch/H);
  // 静态典雅墨青宣纸底衬 + 居中完整展示原始静态「地载十六州」立绘（无动态内容）
  const bg=ctx.createRadialGradient(W*0.5,H*0.46,120,W*0.5,H*0.5,W*0.62);
  bg.addColorStop(0,'#1b3536');bg.addColorStop(0.6,'#0f2023');bg.addColorStop(1,'#081114');
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  const srcW=defImg.naturalWidth*0.498,srcH=defImg.naturalHeight;
  const dh=H-48,dw=dh*(srcW/srcH),dx=(W-dw)*0.5,dy=24;
  ctx.shadowColor='rgba(0,0,0,0.75)';ctx.shadowBlur=28;
  ctx.drawImage(defImg,0,0,srcW,srcH,dx,dy,dw,dh);
  ctx.shadowBlur=0;
  ctx.strokeStyle='rgba(223,187,112,0.75)';ctx.lineWidth=2;
  ctx.strokeRect(dx,dy,dw,dh);
  ctx.restore();
 }

 function hasActiveWork(){
  if(gallery&&gallery.root.isConnected&&document.getElementById('sheet')?.open){
   if(gallery.skin==='chisu')return chisuLoaded>=chisuKeys.length;
   if(gallery.skin==='xingyu')return !isLegStatic()&&rigLoaded>=rigKeys.length;
   return false;
  }
  const skin=activeSkin();
  if(skin==='chisu')return (instances.size>0||heroBurst.active)&&chisuLoaded>=chisuKeys.length;
  if(skin==='xingyu')return !isLegStatic()&&instances.size>0&&rigLoaded>=rigKeys.length;
  return false;
 }

 function loop(now){
  rafId=0;
  if(frozen||document.hidden||isReduced()||!hasActiveWork())return;
  renderAll(now);
  rafId=requestAnimationFrame(loop);
 }

 function tickCheck(){
  if(rafId){cancelAnimationFrame(rafId);rafId=0}
  if(frozen||document.hidden||isReduced()||!hasActiveWork())return;
  rafId=requestAnimationFrame(loop);
 }

 // 调试与多端视觉验收精确截帧 API
 function renderAt(sec){
  frozen=true;
  if(rafId){cancelAnimationFrame(rafId);rafId=0}
  startMs=0;
  renderAll(sec*1000);
 }
 function snapHeroBurst(kind,label,elapsedSec){
  frozen=true;
  if(rafId){cancelAnimationFrame(rafId);rafId=0}
  heroBurst.active=true;
  heroBurst.kind=kind==='attack'?'attack':'skill';
  heroBurst.label=label||(kind==='attack'?'杀':'尽览');
  heroBurst.tone=label==='火杀'?'fire':label==='雷杀'?'thunder':'gold';
  heroBurst.startSec=0;
  heroBurst.dur=heroBurst.kind==='attack'?1.35:1.65;
  attachHeroBreakout();
  startMs=0;
  renderAll(elapsedSec*1000);
 }
 function snapGallery(skinId,mode,sec,xrayOn=false){
  if(!gallery)return;
  frozen=true;
  if(rafId){cancelAnimationFrame(rafId);rafId=0}
  gallery.skin=(skinId==='chisu'||skinId==='xingyu')?skinId:'default';
  gallery.xray=!!xrayOn&&!!SKIN_INFO[gallery.skin]?.hasXray;
  gallery.setState(mode==='gust'?'idle':mode,0);
  gallery.gustStart=mode==='gust'?0:-10;
  if(mode==='skill')gallery.showLine(1,0);
  if(mode==='attack')gallery.showLine(0,0);
  gallery.updateSkinUI();
  startMs=0;
  renderGalleryFrame(gallery,sec);
 }

 if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',tickCheck);
  window.addEventListener('resize',()=>{if(!frozen)renderAll(performance.now())},{passive:true});
  const sheetEl=document.getElementById('sheet');
  if(sheetEl)sheetEl.addEventListener('close',()=>{gallery=null;sync()});
  if(typeof MutationObserver!=='undefined'){
   const mo=new MutationObserver(()=>{if(gallery&&gallery.updateSkinUI)gallery.updateSkinUI();sync()});
   mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-hero-skin','data-leg-static','class']});
   const wel=document.getElementById('welcome');
   if(wel)mo.observe(wel,{attributes:true,attributeFilter:['hidden']});
  }
 }

 const api={
  sync,tickCheck,burst,mountGallery,renderAt,snapHeroBurst,snapGallery,
  ready:()=>({rig:rigLoaded>=rigKeys.length,chisu:chisuLoaded>=chisuKeys.length,def:defReady})
 };
 if(typeof window!=='undefined')window.LiveSkin=api;
 return api;
})();
