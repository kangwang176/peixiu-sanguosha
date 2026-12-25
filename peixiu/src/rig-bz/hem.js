const Hem=(()=>{
'use strict';
const {mesh,mark,line,gradients}=Puppet;
const {curve}=Glide;
Object.assign(Bind,{hemSash:{x:3,y:3,l:250,t:465,w:475,h:254},hemTrim:{x:2,y:264,l:185,t:579,w:123,h:54}});
const sat=u=>Math.min(1,Math.max(0,u)),ease=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)},mix=(x,y,t)=>x+t*(y-x);
// Surveyed in world space after removing the opening dolly. Columns are the
// blue fold and gold piping at y=582, the white hem, the belt, tassel and sash.
const entry=[
[0,606,726,720,482,475,487,546,609],
[5,588,717,683,482,478,488,558,619],
[10,568,697,663,476,473,479,548,607],
[15,558,685,657,468,468,467,541,595],
[20,589,707,707,458,463,450,520,582],
[25,622,715,720,453,458,455,515,597],
[30,634,715,671,461,470,465,529,612],
[35,632,714,670,470,480,478,543,613],
[40,626,712,681,482,490,494,553,617],
[45,618,711,693,493,502,506,561,614],
[50,615,712,697,502,509,512,565,612],
[55,621,714,704,508,514,513,560,612],
[60,623,717,710,511,517,511,558,609],
[65,612,718,716,511,516,504,552,606],
[70,601,718,722,505,509,498,550,606],
[75,592,715,729,494,498,476,549,609],
[80,588,709,723,487,483,464,550,614],
[85,586,703,697,478,475,453,555,617],
[90,588,698,695,476,473,457,565,616],
[95,590,696,708,478,479,466,571,612],
[100,589,695,717,485,489,477,570,610]];
const idle=[
[0,589,695,717,485,489,477,570,610],
[8,576,695,727,495,499,483,572,607],
[16,575,698,736,501,503,494,564,604],
[24,582,702,720,502,500,495,555,608],
[32,600,705,706,495,489,485,548,615],
[40,615,705,697,482,477,474,550,623],
[48,622,704,686,472,471,465,556,630],
[56,618,702,699,467,470,464,561,628],
[64,612,702,713,470,480,476,567,622],
[72,600,703,722,482,493,485,570,612],
[80,579,710,732,497,503,499,563,605],
[88,565,714,740,504,499,497,548,600],
[96,559,712,717,499,491,492,540,609],
[104,571,712,701,485,476,480,541,619],
[112,587,710,689,474,465,468,548,626],
[120,608,706,696,466,465,462,556,628],
[128,622,703,702,465,474,466,562,625],
[136,626,701,705,474,487,477,567,619],
[144,616,702,714,488,500,490,571,612],
[152,599,704,725,498,505,501,567,606],
[160,578,704,737,502,503,496,557,604],
[168,592,705,715,501,496,488,548,611],
[176,608,709,703,490,482,473,549,621],
[184,618,710,694,478,473,459,555,625],
[192,622,709,683,469,469,454,562,624],
[200,615,705,699,467,477,460,569,619],
[208,604,703,717,474,490,477,574,611],
[216,594,704,726,487,501,488,579,603],
[224,576,706,737,498,507,502,574,598],
[232,568,708,718,504,502,503,561,602],
[240,561,709,710,500,491,491,550,610],
[248,567,708,702,489,478,476,546,618],
[256,579,707,690,477,469,462,549,624],
[264,592,703,680,469,467,456,557,626],
[272,599,699,700,474,475,465,565,620],
[281,589,695,717,485,489,477,570,610]];
const contour=[[347,716,756],[374,715,758],[410,707,760],[445,694,749],[480,674,734],[500,659,725],[518,645,716],[550,613,706],[581,578,697],[608,548,689],[683,524,674]];
function draw(c,img,p,f,ent,w){
 const A=img['attack-parts.webp'],S=img['hem-cloth.webp'];
 const [x,y]=p.hip||[620,426],k=curve(ent?entry:idle,f),[fold,trim,heel,,,,sash,bottom]=k;
 const swing=fold-597,skew=trim-705;
 // The inner robe follows the belt; its lower end is much more stable than the jade.
 mesh(c,A,'atkback',6,5,(a,b,u,t)=>{
  const q=ease(380,581,b),pull=ease(640,410,a);
  return [x+(a-674)*1.28+q*(swing*.54+skew*.45)-13*pull,y+24+(b-366)*1.34+pull*(sash-557)-q*5]
 },w);
 mesh(c,A,'atkcream',4,5,(a,b,u,t)=>{
  const q=ease(472,694,b);
  const high=mix(x+98,trim+17,ease(470,555,b));
  const X=mix(high,heel,q),Y=mix(y+60,833,(b-465)/245);
  return [X+(a-mix(746,783,ease(490,658,b)))*1.20,Y]
 },w);
 // Reproject a single brocade panel onto the two tracked edges of the daylight garment.
 c.save();
 c.beginPath();c.moveTo(90,355);c.lineTo(x+111,355);c.lineTo(x+113,y+10);
 c.bezierCurveTo(x+109,y+33,trim+29,505,trim+5,592);
 c.lineTo(778,918);c.lineTo(90,918);c.closePath();c.clip();
 const panel=(a,b,u,t)=>{
  const [left,right]=curve(contour,b),T=ease(373,500,b),U=ease(485,601,b),H=ease(470,615,b);
  const hi= y+8+(b-397)*1.36;
  const Y=mix(hi,582+(b-500)*1.66,T)+27*ease(500,590,b)-47*ease(590,683,b);
  const L=mix(x+41,fold,T)-U*(145-.25*swing);
  const R=mix(x+124,trim,T)-H*45+U*(heel-713)*.56;
  return [mix(L,R,(a-left)/(right-left)),Y]
 };
 mesh(c,A,'atkfront',6,10,panel,w);
 c.restore();
 // Soft indigo shadow at the waist and folded gold edge.
 c.save();
 const X=x+43,Y=y+6;
 const path=[];
 for(let b=390;b<=551;b+=8)path.push(panel(curve(contour,b)[0],b));
 c.beginPath();for(let q of path)c.lineTo(...q);
 c.lineTo(trim-12,640);c.bezierCurveTo(trim+21,517,x+110,y+28,x+112,Y);
 c.closePath();
 c.fillStyle=gradients(c,[X,Y],[X,638],['#17314400','#122e43b0','#11283f75','#132b3a37','#17314400']);c.fill();
 line(c,path,gradients(c,[X,Y],[X,604],['#74503511','#563625bd','#6d4933a0','#69463200']),5);
 c.restore();
 // Shape the contrasting lining all the way into the sash. The top of the old
 // fighting-pose fold lies behind this surface, above the visible brocade.
 const leftEdge=b=>panel(curve(contour,b)[0],b);
 const XY=[];
 for(let b=381;b<=535;b+=7)XY.push(leftEdge(b));
 c.save();c.beginPath();c.moveTo(x-22,y+1);
 for(let q of XY)c.lineTo(q[0]+1,q[1]);
 c.lineTo(x-126,658);c.bezierCurveTo(x-68,562,x-58,490,x-22,y+1);c.closePath();c.clip();
 c.fillStyle=gradients(c,[x,y+4],[x-10,618],['#18202d','#2c2935','#282634b5','#26212b00']);c.fillRect(x-140,y-3,236,303);
 c.beginPath();c.moveTo(x+10,y+18);
 c.bezierCurveTo(x+4,y+55,x-8,532,x-12,601);
 c.lineTo(x+71,608);c.lineTo(x+68,y+13);c.closePath();
 c.fillStyle=gradients(c,[x,y+7],[x-6,603],['#2a221f','#897c6c','#796c5b','#655a4e00']);c.fill();
 c.restore();
 c.beginPath();c.moveTo(x+9,y+17);c.quadraticCurveTo(x+6,y+69,x-10,542);c.lineTo(x+18,y+22);c.fillStyle=gradients(c,[x,y+25],[x,542],['#493926bf','#493a2e00']);c.fill();
 line(c,XY,gradients(c,[x,y+8],[x,605],['#725338','#452d229d','#9573466b','#69463200']),4.5);
 // Gold-edged tail and buff sash, pinned to the same belt node.
 mesh(c,A,'atkstrap',5,2,(a,b,u,t)=>{
  const s=ease(555,366,a);
  return [x+(a-660)*1.39+s*(swing*.32-4),mix(y+42+(b-400)*1.22,bottom+(b-501)*1.38,s)]
 },w);
 mesh(c,S,'hemSash',7,3,(a,b,u,t)=>{
  const s=ease(591,275,a),m=ease(596,435,a);
  return [x+(a-622)*1.06+s*(swing*.42+12),y+(b-442)*.98+m*(sash-562)-s*(y-426)*.77]
 },w)
}
function belt(c,img,p,f,ent,w){
 const [fold,trim,heel,fly,mid,tassel]=curve(ent?entry:idle,f);
 const A=img['day-parts.webp'],[x,y]=p.hip||[620,426],j=p.waist;
 const x0=337+(fold-607)*.36,bend=y+64+.32*(mid-480);
 // Brown strap turns over just after leaving the belt. Its tip lags the knot.
 c.save();c.beginPath();c.moveTo(x-17,y+21);
 c.quadraticCurveTo(x-80,bend+27,x-116,mid+16);
 c.bezierCurveTo(447,mid+11,381,fly+5,x0+3,fly+21);
 c.lineTo(x0-3,fly+7);
 c.bezierCurveTo(369,fly-11,449,mid-3,x-111,mid+2);
 c.quadraticCurveTo(x-73,bend+16,x-18,y+16);
 c.closePath();c.fillStyle=gradients(c,[x0,fly],[x-20,y+30],['#2c231c','#241c15','#211a17','#36251f','#896a51']);c.fill();
 c.beginPath();c.moveTo(x0-3,fly+7);c.bezierCurveTo(369,fly-11,449,mid-3,x-111,mid+2);
 c.strokeStyle='#c7bda086';c.lineWidth=1.1;c.stroke();
 c.beginPath();c.moveTo(x-9,y+9);c.quadraticCurveTo(x-81,bend+40,x-139,mid+16);
 c.quadraticCurveTo(x-77,bend+18,x-15,y+13);
 c.fillStyle=gradients(c,[x-120,mid],[x-12,y+20],['#342721','#926c53','#4f352a','#614939']);c.fill();c.restore();
 const alpha=Math.atan2(tassel-j[1]-1,74);
 const knot=[x+32,y+1];c.save();c.lineCap='round';
 line(c,[knot,j],'#392616',4);
 line(c,[knot,j],'#a67b41',2.2);
 line(c,[[knot[0]-1,knot[1]-1],[j[0]-1,j[1]-1]],'#d7bb74',.8);
 c.save();c.beginPath();c.arc(j[0],j[1],16.3,0,Math.PI*2);c.clip();
 mark(c,A,'dayJade',[619,459],j,-alpha*.26);c.restore();
 const theta=Math.atan2(knot[1]-j[1],knot[0]-j[0]),length=Math.hypot(knot[0]-j[0],knot[1]-j[1]);
 c.translate(...j);c.rotate(theta);
 c.fillStyle=gradients(c,[0,-2],[0,3],['#57381c','#aa8449','#64422c','#3e2a1e']);c.fillRect(0,-1.7,length,3.4);
 for(let j0=14;j0<23;j0+=2.1){
  line(c,[[j0-1,-3],[j0+1,3]],'#5f4625',2);
  line(c,[[j0-1,-3],[j0+.7,1]],'#c79e5e',.87);
 }
 c.translate(length,0);c.beginPath();c.arc(0,0,2.2,0,Math.PI*2);
 c.fillStyle=gradients(c,[0,-3],[0,3],['#ecd48d','#a8793e','#402b1e']);c.fill();
 c.restore();
 mark(c,A,'dayTassel',[601,459],[j[0]-16,j[1]+alpha*10],-alpha)
}
return {draw,belt};
})();
