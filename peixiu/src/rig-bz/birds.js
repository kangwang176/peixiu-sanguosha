// Buzhang Shanhe · layered foreground. Coordinates are in the 1440 × 810 daylight scene.
// Bodies, feet, tails, primary and secondary flight feathers share a single static atlas.
const Birds=(()=>{
 'use strict';
 const PI=Math.PI,T=PI*2,sin=Math.sin,cos=Math.cos,clamp=x=>Math.max(0,Math.min(1,x));
 const between=(a,b,x)=>{let u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
 function interp(t,a){
  if(t<=a[0][0])return a[0].slice(1);
  for(let i=1;i<a.length;i++){
   let [t1,...right]=a[i];if(t>t1)continue;
   const [t0,...left]=a[i-1],u=(t-t0)/(t1-t0);
   return left.map((v,k)=>v+(right[k]-v)*u)
  }return a[a.length-1].slice(1)
 }
 const sprites=[
  [0,0,142,74,71,35],[0,110,51,72,11,9],[0,190,109,70,12,13],[165,0,208,80,171,31],[165,100,203,56,14,25],
  [420,0,150,55,94,31],[420,75,126,41,15,22],[420,135,42,38,11,7],[420,195,196,65,181,20],[640,211,135,55,22,34],
  [650,0,148,61,77,35],[650,72,159,61,24,35],[650,155,29,53,15,6],[0,280,167,245,117,223],[207,280,145,217,48,186],[420,280,140,85,115,60],[600,280,148,60,34,42]
 ];
 function stamp(c,at,index,x,y,angle=0,sx=1,sy=1){
  const [u,v,w,h,cx,cy]=sprites[index];c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);c.drawImage(at,u,v,w,h,-cx,-cy,w,h);c.restore()
 }
 function pin(c,pts){
  c.save();c.strokeStyle='#93ffff';c.fillStyle='#0c3949';c.lineWidth=1.7;c.beginPath();
  for(let p of pts)c.lineTo(...p);c.stroke();
  for(let p of pts){c.beginPath();c.arc(...p,3.1,0,T);c.fill();c.stroke()}
  c.restore();
 }
 // Shoulder + carpal bend. Narrow strips preserve a continuous feather contour.
 function wing(c,at,index,x,y,dir,angle,bend,len,thick,bones){
  const [u,v,w,h,cx,cy]=sprites[index],arm=dir>0?w-cx:cx;
  const curve=x=>{const s=Math.max(0,dir*x/arm-.36);return bend*arm*s*s*1.4};
  c.save();c.translate(x,y);c.rotate(-dir*angle);c.scale(len,thick);
  if(Math.abs(bend)<.035)c.drawImage(at,u,v,w,h,-cx,-cy,w,h);
  else {
   const N=10;
   for(let i=0;i<N;i++){
    const i0=Math.floor(i*w/N),i1=Math.floor((i+1)*w/N);
    const a=i0-cx,b=i1-cx,l=curve(a),r=curve(b),s=(r-l)/(b-a);
    c.save();c.transform(1,s,0,1,0,l-s*a);
    const ww=i1-i0+(i+1<N?.85:0);c.drawImage(at,u+i0,v,ww,h,a,-cy,ww,h);c.restore()
   }
  }
  if(bones)pin(c,[[0,0],[arm*.44*dir,0],[arm*.97*dir,curve(arm*.97*dir)]]);
  c.restore()
 }
 function bird(c,at,type,x,y,size,bank,beat,fold,bones=false){
  if(!size||x<-390||x>1860||y<-360||y>1180)return;
  c.save();c.translate(x,y);c.scale(size,size);c.rotate(bank);
  const pulse=sin(x*.014+y*.018),sweep=beat*.95,slim=1-.20*Math.abs(beat);
  if(type===0){
   wing(c,at,4,22,-17,1,sweep*.94-.05,fold,slim,1,bones);
   stamp(c,at,1,23,25,-.07+pulse*.09);stamp(c,at,0,0,0);stamp(c,at,2,34,8,.04*beat);
   wing(c,at,3,-20,-12,-1,sweep*1.05+.06,fold*.91,slim,1,bones);
  }else if(type===1){
   wing(c,at,9,12,-14,1,sweep*1.1+.08,fold*1.28,1.06,1,bones);
   stamp(c,at,7,17,9,.15*pulse);stamp(c,at,5,0,0);stamp(c,at,6,26,-3,-.08*beat);
   wing(c,at,8,-8,-15,-1,sweep+.108,fold,slim,1,bones)
  }else{
   const lift=between(.05,.92,Math.abs(beat));
   // Camera-facing wing foreshortens as the bird banks. The extended primary group
   // pivots about the same shoulder as the shorter, folded vane.
   const p=clamp((lift-.13)*1.43);
   const big=(near)=>{c.save();c.globalAlpha*=p;
    const flap=near?(-.36+beat*.28):(.55-beat*.46);
    const angle=beat<0?(near?-2.7-(beat+1)*.8:2.45+(beat+1)*.65):flap;
    stamp(c,at,near?13:14,near?-12:4,-8,angle,.76+.20*lift,.51+.47*lift);c.restore()
   };
   if(p>0)big(false);
   if(p<1){c.save();c.globalAlpha*=1-p;wing(c,at,16,8,-12,1,sweep*.92,fold,1,1,bones);c.restore()}
   stamp(c,at,12,20,13,.12*pulse);stamp(c,at,10,0,0);stamp(c,at,11,32,1,-.08+pulse*.035);
   if(p<1){c.save();c.globalAlpha*=1-p;wing(c,at,15,-3,-18,-1,sweep*.81+.08,fold,1,1,bones);c.restore()}
   if(p>0)big(true);
   if(bones&&p>.3)pin(c,[[-96,-9-196*beat],[-17,-6],[4,-6],[85,-16-172*beat]])
  }
  if(bones)pin(c,[[-55,-7],[0,0],[44,7],[73,10]]);
  c.restore()
 }
 function glide(c,at,f,bones){
   const a=T*f/281;
   const [u,v]=interp(f,[[0,0,0],[73,0,0],[76,.14,.44],[81,1,1.18],[84,1.18,.36],[89,.1,-1.19],[93,-.59,-1.1],[99,-1,.43],[104,-.52,.62],[110,0,0],[281,0,0]]);
   const [m,n]=interp(f,[[0,0,0],[202,0,0],[206,.68,.54],[210,1.08,.43],[214,.42,-1.08],[220,-.45,-.46],[225,-.83,.8],[229,.93,1.1],[234,1.34,.12],[239,.04,-1.32],[243,-.76,-.68],[250,-1,.54],[255,-.27,.84],[261,0,0],[281,0,0]]);
   const [j,k]=interp(f,[[0,0,0],[20,0,0],[24,.48,.04],[28,1,0],[31,1.1,0],[34,.45,.11],[37,-.22,-.11],[41,-.83,0],[44,-.9,.14],[49,-.20,.12],[55,0,0],[281,0,0]]);
   bird(c,at,0,interp(f,[[0,350],[15,341],[39,318],[51,324],[74,349],[87,351],[111,323],[125,314],[145,324],[170,346],[207,354],[249,337],[281,350]])[0],686+6*cos(3*a+.46),1,.03*sin(2*a),u+.043*sin(3*a),v+.033*cos(2*a),bones);
   bird(c,at,2,1239+21*cos(2*a+1.88)-14*sin(a),656+8*sin(a*3-.5),1,.04*sin(2*a-.7),j+.03*cos(4*a),k,bones);
   bird(c,at,1,1049+21*sin(a*3-1.12),641+8*sin(3*a+.26),1,.04*cos(2*a),m+.036*sin(2*a+.7),n,bones);
 }
 // Entry: first flock crosses the boat; the second rises into the resting composition.
 const passes=[
  [[0,1810,620,1.7,.04],[3,1415,589,1.54,.03],[5,1230,575,1.32,.0],[7,1051,565,1.21,-.04],[11,742,562,1,-.07],[14,592,555,.94,-.04],[18,452,530,.84,-.02],[21,326,501,.79,.07],[24,247,475,.72,.08],[29,138,443,.67,.11],[35,76,445,.66,.1],[41,57,448,.68,.09],[53,42,441,.70,.07],[56,-185,421,.72,.06]],
  [[0,1645,480,1.42,.02],[3,1304,462,1.29,.01],[5,1127,490,1.16,.02],[7,961,501,1.11,.0],[10,687,510,1.04,0],[14,379,475,.96,.08],[16,295,434,.87,.15],[20,144,326,.74,.19],[24,66,218,.64,.36],[28,21,130,.54,.49],[34,-17,69,.49,.54],[46,-79,28,.46,.6]],
  [[0,2050,512,1.93,.04],[5,1490,458,1.85,.03],[7,1279,442,1.79,.0],[11,964,424,1.62,-.02],[14,760,418,1.44,.07],[18,547,402,1.19,.05],[21,349,393,1,.12],[24,234,395,.88,.11],[28,134,392,.83,.07],[32,75,394,.76,.1],[39,40,399,.68,.08],[53,-8,386,.64,.10],[57,-183,351,.6,.04]]
 ];
 const flaps=[
  [[0,.0,0],[5,1.25,-.1],[8,.73,-.53],[11,.2,-.88],[15,-.94,.3],[18,.07,.75],[21,1.14,.91],[23,1.18,-.43],[26,-.05,.33],[30,-.83,.17],[34,-.15,.7],[39,0,0],[56,0,0]],
  [[0,.65,1],[3,1.03,.16],[5,.21,-.72],[7,-.61,.1],[9,-.94,.41],[11,.4,.83],[13,1.21,.78],[16,1.15,-.14],[18,-.13,-.91],[20,-.1,.52],[23,-.73,.62],[27,.12,-.4],[30,.04,.22],[46,0,0]],
  [[0,0,0],[6,.21,.32],[7,.85,.21],[9,1.1,.0],[12,.89,.4],[14,.38,.86],[16,-.72,.7],[18,-.57,.11],[20,0,.3],[24,1.12,.13],[26,1,.24],[29,.02,.07],[32,-.77,.41],[35,.15,.26],[38,.98,.57],[41,.05,.12],[45,0,.0],[57,0,0]]
 ];
 const arrival=[
  [[54,418,1052,2.61],[58,416,833,2.26],[61,402,817,2.08],[64,388,823,1.85],[68,365,796,1.67],[73,341,776,1.51],[77,337,761,1.38],[82,325,748,1.25],[87,316,731,1.17],[93,344,706,1.09],[100,350,691,1]],
  [[55,1594,1273,2],[60,1482,896,2.04],[65,1312,867,1.81],[68,1163,821,1.67],[71,1122,785,1.55],[74,1077,742,1.41],[78,1055,711,1.35],[82,1060,698,1.25],[86,1068,683,1.16],[92,1063,664,1.08],[100,1030,643,1]],
  [[53,1856,614,2.12],[58,1552,629,1.99],[61,1452,663,1.86],[64,1392,679,1.73],[70,1336,709,1.53],[77,1320,707,1.31],[84,1300,700,1.16],[92,1262,679,1.06],[100,1233,652,1]]
 ];
 const returns=[
  [[54,0,0],[63,.0,.01],[65,.13,.6],[69,1.17,1.05],[72,1.2,.42],[74,.83,-.79],[76,.0,-.72],[78,-.76,-.19],[81,-1.07,.56],[84,-.82,.64],[92,-.2,.32],[97,.0,.08],[100,0,.033]],
  [[55,0,.1],[61,1.0,-.34],[65,.4,-.9],[69,-.86,.37],[72,.12,.92],[74,1.1,.74],[77,1.33,-.35],[79,.58,-.88],[82,-.56,-.34],[86,-1.08,.47],[90,-.59,.92],[95,-.04,.1],[100,.023,0]],
  [[53,.03,0],[65,.0,.1],[78,-.04,.14],[88,.04,0],[100,.03,0]]
 ];
 function fly(c,f,img,fx=true,bones=false){
  const at=img['bird-wings.webp'];
  if(!at)return;
  for(let i of [1,2,0]){
   if(f>passes[i].at(-1)[0])continue;
   const [x,y,r,b]=interp(f,passes[i]),[flap,fold]=interp(f,flaps[i]);
   bird(c,at,i,x,y,r,b,flap,fold,bones)
  }
  for(let i of [0,2,1]){
   if(f<arrival[i][0][0])continue;
   const [x,y,r]=interp(f,arrival[i]),[flap,fold]=interp(f,returns[i]);
   bird(c,at,i,x,y,r,[0,.04,-.026][i]*between(74,100,f),flap,fold,bones)
  }
 }
 function maple(c,t,img,start,f){
  const at=img['bird-maple.webp'];if(!at)return;
  const approach=start?1-between(0,38,f):0;
  c.save();
  c.translate(-143-37*approach, -72+129.5*approach);c.scale(1.097+.153*approach,1.071+.179*approach);
  c.rotate(.0026*sin(t*3+.42));c.translate(0,210);
  c.save();c.scale(-1,1);c.drawImage(at,0,0,72,505,0,-3,72,505);c.restore();
  c.drawImage(at,0,0);c.restore()
 }
 function drift(c,t,img){
  const at=img['bird-wings.webp'];if(!at)return;
  const leaves=[[.94,30,1,1.1],[.32,113,1,.84],[.74,242,0,.53],[.07,286,2,.64],[.46,5,0,.7],[.18,20,1,.45],[.51,210,0,.3],[.04,287,2,1],[.69,360,2,.65]];
  c.save();
  for(let i=0;i<leaves.length;i++){
   let [offset,base,kind,r]=leaves[i],p=(t/T+offset+5)%1;
   const x=1520-1690*p+77*sin(2*t+i),y=base+p*560+44*sin(t*3+i);
   const [sx,sy,w,h]=[[830,0,40,39],[830,64,48,87],[830,180,43,30]][kind];
   const s=r*(kind===1?.55:1);c.save();c.translate(x,y);
   c.rotate(1.1*sin(2*t+i*.45)+.3);c.scale(s,s*(.1+.9*cos(4*t+i)));
   // Let foreground leaves drift out of focus near the face.
   const gap=Math.hypot((x-745)/118,(y-224)/125);
   c.globalAlpha*=clamp(7*p)*clamp(7*(1-p))*(.69+.21*sin(4*t+i))*between(.78,1.43,gap);
   c.drawImage(at,sx,sy,w,h,-w/2,-h/2,w,h);c.restore()
  }
  c.restore()
 }
 function fog(c,t,start,f,fx){
  const strong=start?1-between(12,40,f):0;
  c.save();
  if(strong){
   const g=c.createLinearGradient(0,720,0,995);
   g.addColorStop(0,'rgba(110,138,140,0)');g.addColorStop(.23,'rgba(104,128,132,.29)');
   g.addColorStop(.48,'rgba(107,130,131,.95)');g.addColorStop(.64,'rgb(106,131,134)');g.addColorStop(1,'rgb(88,116,122)');
   c.globalAlpha*=strong;c.fillStyle=g;c.fillRect(-250,720,1940,540);c.globalAlpha/=strong
  }
  if(fx!==false){
   for(let i=0;i<9;i++){
    c.save();c.translate(-190+245*i+74*sin(t+i*.29),743+27*sin(2*t+i*.77)+90*strong);
    c.scale(2.8+.44*cos(t+i),1);
    const g=c.createRadialGradient(0,0,0,0,0,134);
    const op=.16+strong*.20;g.addColorStop(0,'rgba(171,188,182,'+op+')');g.addColorStop(1,'rgba(144,167,171,0)');
    c.fillStyle=g;c.fillRect(-135,-135,270,270);c.restore()
   }
  }
  c.restore()
 }
 function draw(c,f,img,entrance=false,fx=true,bones=false){
  const t=T*(entrance?f-100:f)/281;
  fog(c,t,entrance,f,fx);maple(c,t,img,entrance,f);
  if(fx!==false)drift(c,t,img);
  if(!entrance&&img['bird-wings.webp'])glide(c,img['bird-wings.webp'],f,bones)
 }
 return {draw,fly}
})();
