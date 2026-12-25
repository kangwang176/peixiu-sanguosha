/* 步丈山河 · 普攻。Independent articulated bind pose with measured motion curves.
   All moving body parts refer to a single non-animated texture atlas. */
const Attack=(()=>{
'use strict';
// DATA_START
const keys=[0,2,4,5,6,7,8,10,12,15,18,21,24,27,30,34,38,42,46,50,54,58,61,64,68],tracks={"hat":[763,136,762,139,762,143,763,145,764,147,765,149,766,151,770,155,773,159,776,164,779,168,780,171,780,174,780,175,780,176,780,176,780,176,780,175,779,171,775,167,768,160,764,156,761,153,758,150,758,150],"eye":[785,195,785,197,786,201,787,203,788,205,789,207,790,209,791,213,791,218,791,224,791,229,791,232,791,235,791,238,791,238,791,238,791,238,791,238,789,234,785,229,781,221,777,216,775,213,775,210,775,210],"neck":[736,243,736.3,247,737.2,251,737.9,253.1,738.5,255.1,739,257,739.5,258.8,740.4,262,740.9,264.8,741,268.9,741.1,272.5,741.1,275.3,741,277.5,741.1,279.1,741.1,280,741.3,280.4,741,279.9,741,278.3,739.8,275.3,736.7,270.7,732.2,265.3,727.8,260,725.6,257.1,724.9,255.5,725,254.6],"ls":[676,248,676,252,678,254,679,255,680,256,681,257,682,258,682,260,682,262,682,265,682,268,682,271,682,274,682,277,682,279,682,280,682,280,682,279,682,275,679,271,675,267,671,266,669,265,669,264,669,264],"le":[610,319,611,322,611,324,611,324,610,324,610,324,609,324,608,325,608,327,608,330,608,333,608,336,608,339,608,342,608,343,608,343,608,343,608,343,608,343,608,343,604,339,600,335,598,332,597,330,597,330],"lh":[577,341,578,345,578,346,577,346,577,346,576,346,575,346,574,346,573,346,572,349,571,351,571,354,571,357,571,360,571,362,571,362,571,362,571,362,571,362,571,361,569,357,567,353,567,350,567,348,567,347],"rs":[793,267,793.5,270.6,793.9,275.9,794,278.9,794.2,281.6,794.5,283.8,795,285.5,795.9,288.4,796.5,291.2,797,294.9,797.2,298,797.3,300.4,797.3,302.5,797.2,304,797.1,304.9,796.8,305.3,796.5,305,795.9,304.1,794,301.4,790.9,296.3,786.6,289.7,782.2,283.3,780,279.9,779.2,278,779.3,277],"re":[851,337,854,338,852,344,849,350,845,356,843,360,843,362,846,363,848,365,850,368,850,371,852,372,855,372,857,372,857,372,857,372,857,372,856,372,853,370,849,366,846,358,843,350,841,347,841,344,841,344],"rh":[907,362,910,359,906,365,902,375,900,387,899,397,901,403,905,404,913,401,914,398,916,398,916,398,916,398,916,398,916,398,916,398,916,398,915,398,912,397,911,394,907,386,903,378,902,374,902,371,904,371],"waist":[673,366,673.6,369.9,674.1,373.7,674.2,375.5,674.2,377.2,674.3,379,674.4,380.7,674.6,383.9,675,387.1,675.1,391.2,675.3,394.9,675.3,398.1,675.7,401,675.7,403,675.7,404.3,675.6,405.2,675.7,405,675.3,403.3,675,400.9,674.6,397.9,674.1,394.7,673.3,391.5,673,389.4,672.9,388,672.9,387.2],"foot":[582,674,584,678,586,683,587,685,588,687,589,689,590,691,592,695,594,699,597,705,600,711,603,717,605,722,607,726,610,729,612,733,612,737,612,738,612,738,612,738,612,738,611,738,609,737,608,735,608,735],"R":[958,361,959,357,953,366,950,380,949,395,951,406,955,412,961,411,964,406,966,401,967,400,968,400,969,400,969,400,969,400,969,400,969,400,968,400,966,398,964,393,961,385,957,377,957,372,957,369,957,368],"cape":[351,318,355,326,357,328,358,327,358,327,358,327,358,327,358,327,358,328,358,329,355,332,352,334,349,334,347,333,346,332,346,332,346,332,346,328,347,326,347,327,349,331,353,336,355,339,356,341,358,342],"crest":[458,258,460,258,462,255,463,252,465,250,466,248,467,247,469,246,470,247,469,251,468,257,467,265,465,272,462,278,461,284,460,290,460,294,460,293,459,291,458,290,458,290,458,287,458,284,459,280,460,273],"flap":[499,300,501,300,503,297,504,296,505,295,506,295,507,295,509,297,509,301,509,310,509,321,509,333,509,342,509,349,509,354,509,357,509,357,509,352,508,345,505,340,503,336,503,332,503,328,503,322,503,315],"belt":[465,388,465,390,465,392,464,394,464,395,463,397,462,399,461,402,459,406,459,412,459,418,461,425,464,434,467,443,470,450,475,458,478,461,479,459,480,453,478,447,475,440,471,433,469,427,467,423,464,420],"sash":[405,463,405,466,405,466,405,465,406,464,407,463,408,463,412,463,416,464,419,476,425,488,428,500,430,509,430,515,430,519,430,519,430,513,430,501,430,489,430,479,430,471,430,467,430,466,430,469,430,476],"tail":[359,505,361,507,362,506,362,504,362,503,363,502,363,501,363,499,363,498,363,498,363,501,363,504,363,508,365,514,364,519,365,526,364,530,364,531,364,531,364,531,364,531,364,527,364,522,364,516,363,508],"hem":[565,600,569,606,568,611,567,613,566,614,565,615,564,615,560,615,556,614,550,614,544,613,538,612,532,610,527,609,524,609,524,609,530,613,535,614,542,616,550,617,558,617,564,617,564,617,563,614,555,610],"brocade":[670,676,669,679,664,682,660,684,657,686,654,687,652,688,646,688,641,689,635,693,632,696,633,704,638,709,642,711,646,714,654,718,662,718,668,715,672,711,675,707,676,703,672,697,667,694,660,691,649,688],"trim":[717,626,718,629,720,631,721,633,722,635,723,637,724,639,726,643,730,645,736,649,742,652,748,655,754,658,760,660,763,663,767,664,767,665,764,663,760,659,755,656,747,654,743,650,740,647,740,644,740,643],"jade":[674,366,675.1,371.2,676.3,376.4,676.8,379,677.4,381.5,677.9,383.9,678.4,386.2,679.3,390.5,680.1,394.4,680.9,399.2,681.3,402.9,681.3,405.4,680.9,406.9,680.3,407.4,679.4,407,678.3,405.4,677.3,403.1,676.7,400.4,676.5,397.7,676.7,395.4,677.1,394,677.9,393.3,678.5,393.3,679.1,393.6,680,394.5],"chest":[707,297,707.5,301.2,708,305.1,708,307.1,708.1,309.1,708.1,311,708.3,312.7,708.6,315.8,708.8,318.7,708.9,323,708.8,326.8,708.9,330,708.8,332.5,709.1,334.4,709,335.7,708.6,336.8,708.8,336.1,708.1,334.6,706.4,331.9,704.4,327.2,700.8,321.8,697.2,317,695.5,314,694.8,312.2,694.8,310.8],"beltTop":[681,325,681.6,329,682,332.9,681.9,334.6,681.8,336.2,681.8,338.1,682.1,340,682.3,343.2,682.3,346.2,682.4,350.4,682.4,354,682.1,357,682.5,359.9,682.7,362.2,682.7,363.7,682.4,364.3,682.5,364.3,682.1,362.8,681.7,360.3,680.4,356.7,677.9,352.5,676.2,349.5,675.7,347.6,675.4,346.3,674.2,344.5],"brooch":[771,285,771.5,289.2,772,294.7,772.1,297.8,772.4,300.5,772.8,302.7,773.4,304.5,774.4,307.4,775,310.3,775.6,314.1,776.1,317.5,776.5,320.2,776.8,322.3,776.8,323.8,776.6,324.9,776.1,325.3,775.3,324.8,774.1,323.5,772,320.4,768.3,315.2,763.4,308,758.6,301.1,756.4,297.5,755.9,295.3,756.2,294.1],"knot":[0,0,-0.024,-0.016,-0.076,-0.041,-0.104,-0.056,-0.121,-0.073,-0.134,-0.091,-0.151,-0.108,-0.187,-0.148,-0.222,-0.191,-0.28,-0.249,-0.332,-0.313,-0.369,-0.38,-0.392,-0.426,-0.407,-0.45,-0.401,-0.449,-0.329,-0.413,-0.245,-0.36,-0.16,-0.271,-0.09,-0.187,-0.055,-0.127,-0.053,-0.099,-0.087,-0.105,-0.147,-0.127,-0.213,-0.158,-0.237,-0.206]};Object.assign(Bind,{"atkcloak":{"x":4,"y":4,"w":487,"h":260,"l":332,"t":226},"atkback":{"x":497,"y":4,"w":492,"h":440,"l":395,"t":336},"atkcream":{"x":995,"y":4,"w":230,"h":368,"l":618,"t":447},"atkfront":{"x":1231,"y":4,"w":335,"h":460,"l":531,"t":347},"atkstrap":{"x":1572,"y":4,"w":336,"h":178,"l":345,"t":391},"atksash":{"x":4,"y":470,"w":366,"h":155,"l":385,"t":359},"atktorso":{"x":376,"y":470,"w":324,"h":276,"l":595,"t":194},"atkhair":{"x":706,"y":470,"w":230,"h":138,"l":584,"t":169},"atkhead":{"x":942,"y":470,"w":232,"h":195,"l":664,"t":116},"atkarmL":{"x":1180,"y":470,"w":154,"h":195,"l":584,"t":222},"atkarmR":{"x":1340,"y":470,"w":184,"h":184,"l":752,"t":236},"atkbracerL":{"x":1530,"y":470,"w":116,"h":92,"l":549,"t":302},"atkbracerR":{"x":1652,"y":470,"w":124,"h":92,"l":822,"t":310},"atkhandL":{"x":1782,"y":470,"w":80,"h":74,"l":519,"t":350},"atkhandR":{"x":1868,"y":470,"w":86,"h":76,"l":878,"t":332},"atkfoot":{"x":4,"y":752,"w":119,"h":142,"l":535,"t":586},"atktassel":{"x":129,"y":752,"w":155,"h":82,"l":579,"t":331},"atkmap":{"x":290,"y":752,"w":258,"h":152,"l":786,"t":347},"atkdust":{"x":554,"y":752,"w":315,"h":127,"l":718,"t":373}});
// DATA_END
const {sin,cos,min,max,hypot,atan2,PI,exp}=Math;
const {piece,mark,mesh,skeleton,gradients,circle,line,bone}=Puppet;
const sat=x=>min(1,max(0,x)),step=(t,a,b)=>(t=sat((t-a)/(b-a)),t*t*(3-2*t));
const mix=(x,y,u)=>x+(y-x)*u,V=(p,x,y)=>[p[0]+x,p[1]+y],blend=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u)];
const ang=(a,b)=>atan2(b[1]-a[1],b[0]-a[0]),rotate=([x,y],a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)];
const diff=(a,b)=>[a[0]-b[0],a[1]-b[1]],turn=(b,o,a)=>V(o,...rotate(diff(b,o),a));
const tangent=(p,q)=>p*q<=0?0:2*p*q/(p+q);
function interp(a,i,t,j){
 const lo=max(0,i-1),hi=min(keys.length-1,i+2),B=a[2*i+j],C=a[2*i+2+j],A=a[2*lo+j],D=a[2*hi+j];
 return mix(B,C,t*t*(3-2*t))+t*(1-t)*((1-t)*tangent(B-A,C-B)-t*tangent(C-B,D-C))
}
function pose(f,drive=0){
 f=max(0,min(f,68));let i=0;while(i<keys.length-2&&keys[i+1]<f)i++;
 const t=(f-keys[i])/(keys[i+1]-keys[i]),P={};
 for(const [k,a] of Object.entries(tracks))P[k]=[interp(a,i,t,0),interp(a,i,t,1)];
 const W=P.waist,F=P.foot;
 P.knee=V(blend(W,F,.55),-7+8*sin(f*.074),-4);
 // Cuff drives the far fist. The bracer bends independently from the shoulder.
 P.wrist=P.lh;P.lh=V(P.wrist,-24-3*step(f,4,15),25+2*sin(f*.08));
 const lift=step(f,3,8)*(1-step(f,8,15)),axis=drive*PI/180;
 const tail=V(W,38+2*sin(f*.2),1-19*step(f,9,14)*(1-step(f,19,32))+10*lift);
 const mid=V(P.rh,-108-24*lift,44-35*lift+5*sin(f*.29));
 P.L=tail;P.M=mid;P.axis=axis;
 const A=turn(P.re,P.rs,axis),wrist=turn(P.rh,P.re,axis*.81);
 P.R=V(A,...rotate(diff(P.R,P.re),axis*.81));
 P.rh=V(A,...diff(wrist,P.re));P.re=A;
 P.M=V(P.rh,...rotate(diff(mid,tracksAtR(i,t)),axis*.67));
 return P
}
function tracksAtR(i,t){return [interp(tracks.rh,i,t,0),interp(tracks.rh,i,t,1)]}
function outfit(c,a,P,f,wire){
 const {hat,eye,neck,waist,lh,le,ls,rh,re,rs,foot,crest,cape,flap,trim,hem}=P;
 const move=(key,x,y)=>diff(P[key],[x,y]);
 const W=move('waist',673,366),F=move('foot',582,674);
 const crestD=move('crest',458,258),flapD=move('flap',499,300),tipD=move('cape',351,318);

 // Yoke, gold embroidery, upper and lower belt are independently constrained.
 // The ring may lag the waist. Its displacement is local to the clasp only.
 const collar=move('neck',736,243),chest=move('chest',707,297);
 const band=move('beltTop',681,325),pendant=move('jade',674,366);
 const shoulder=move('rs',793,267),pin=move('brooch',771,285);
 function coat(x,y){
  const mid=y<297?blend(collar,chest,sat((y-243)/54)):y<325?
   blend(chest,band,(y-297)/28):blend(band,W,sat((y-325)/16));
  const side=blend(shoulder,pin,step(y,257,285));
  const around=blend(mid,side,step(x,715,773)*(1-step(y,314,372)));
  const atJade=step(y,344,357)*(1-step(x,685,712));
  return V(blend(around,pendant,atJade),x,y)
 }
 mesh(c,a,'atkcloak',7,3,(x,y,u,v)=>{
  const hinge=step(x,352,458),q=step(x,456,510),r=step(x,507,681);
  const shift=blend(blend(blend(tipD,crestD,hinge),flapD,q),move('ls',676,248),r);
  const gust=sin(f*.18-6*u+v*2);
  return [x+shift[0]+4*v*gust,y+shift[1]+8*v*sin(f*.19-u*5)+7*gust*hinge*(1-q)]
 },wire);
 const ear=V(eye,-40,-5);
 mesh(c,a,'atkhair',4,2,(x,y,u,v)=>{
  const d=sat((745-x)/130);
  return V(ear,x-745+7*d*cos(f*.24+d*4),y-190+d*(13*sin(f*.22-d*5+v)+8*cos(f*.11-d*4)+3))
 },wire);
 const heel=V(foot,13+5*sin(f*.073),-62);
 piece(c,a,'atkfoot',bone([595,612],[582,674],heel,foot));
 mesh(c,a,'atkback',6,5,(x,y,u,v)=>{
   const lower=step(y,393,651),tail=step(x,639,420),flow=sin(f*.133-v*4.1-u);
   const anchor=blend(W,F,lower);
   return V(anchor,x+tail*(8*flow-10*lower)-11*flow*lower*(1-u),y+tail*(6*sin(f*.16-3*u)+9*lower)-lower*step(x,576,740)*16)
 },wire);
 const opening=step(f,0,29)*(1-step(f,32,68)),bD=move('brocade',670,676),hD=move('hem',565,600),trimD=move('trim',717,626);
 mesh(c,a,'atkcream',3,4,(x,y,u,v)=>{
   const base=V(waist,(x-678)*.66,y-406),end=V(trim,(x-765)*(.64+.36*opening),y-664);
   return V(blend(base,end,step(y,470,654)),8*sin(v*5-f*.113)*(1-u),4*sin(f*.16+u*2))
 },wire);
 mesh(c,a,'atkfront',5,6,(x,y,u,v)=>{
   const low=step(y,401,615),side=step(x,562,675),offset=blend(W,blend(hD,bD,side),low);
   return V(offset,x-17*opening*(1-side)*low+5*sin(f*.15-v*6)*low,y+3*low*sin(f*.1+u*3))
 },wire);
 const drift=move('tail',359,505);
 mesh(c,a,'atkstrap',4,2,(x,y,u,v)=>V(blend(drift,W,step(x,350,564)),x,y+3*sin(f*.12-u*6)*sin(u*PI)),wire);
 // Free end and fold of the wide silk. No additive lift on top of its track.
 const [endX,endY,roll,fold]=Glide.curve([
  [0,400,429,0,0],[6,404,442,2,11],[12,416,464,2,26],[18,418,489,4,36],
  [24,421,514,9,42],[31,425,535,11,46],[38,421,535,12,48],[44,416,518,10,47],
  [50,411,499,6,43],[56,409,487,5,34],[62,409,479,4,25],[68,411,473,3,22]
 ],f);
 mesh(c,a,'atksash',8,3,(x,y,u,v)=>{
   const k=step(x,413,624),h=sin(PI*k),b=step(x,470,643);
   const dx=mix(endX-400,W[0],k),dy=mix(mix(endY-429,fold,step(x,410,529)),W[1],b);
   return [x+dx+roll*(v-.6)*(1-k),y+dy+3*h*(v-.4)]
 },wire);
 // Pale inner fold under the leather loop. Both tips are sewn to the doublet.
 const join=coat(667,323),tongue=V(waist,-108,37),middle=V(waist,-33,16);
 c.save();c.beginPath();c.moveTo(...join);c.quadraticCurveTo(...V(waist,-49,-17),...tongue);
 c.quadraticCurveTo(...V(middle,-14,-12),...V(waist,2,-34));
 c.fillStyle=gradients(c,join,tongue,['#332c25','#9c9285','#61594e','#71685b']);c.fill();c.restore();
 piece(c,a,'atkarmL',bone([676,248],[610,319],ls,le));
 mesh(c,a,'atktorso',9,14,coat,wire);
 piece(c,a,'atkarmR',bone([803,257],[851,337],V(rs,10,-10),re));
 const rotateHead=ang(eye,hat)-ang([785,195],[763,136]);
 mark(c,a,'atkhead',[785,195],eye,.72*rotateHead);
 piece(c,a,'atkbracerL',bone([610,319],[577,341],le,P.wrist));
 mark(c,a,'atkhandL',[549,377],lh,ang(le,lh)-2.48,.97);
 piece(c,a,'atkbracerR',bone([851,337],[907,362],re,rh));
 // Trace the leather tie as a tapered strip from the free end to the fold.
 const B=P.belt;
 const [ax,ay,bx,by,joinY]=Glide.curve([
  [0,505,348,543,361,25],[6,500,369,551,381,23],[12,485,390,531,399,19],
  [18,480,420,560,419,20],[24,487,438,547,420,18],[31,517,443,558,415,18],
  [38,526,426,551,409,19],[44,518,410,555,404,22],[50,517,395,566,408,24],
  [56,515,398,552,407,26],[62,516,404,552,414,27],[68,507,404,550,416,26]
 ],f);
 const root=V(waist,-53,joinY),top=V(B,-3,-4),bottom=V(B,-7,13);
 c.save();c.beginPath();c.moveTo(...bottom);c.lineTo(...top);
 c.bezierCurveTo(ax,ay,bx,by,...V(root,0,-6));c.lineTo(...V(root,0,3));
 c.bezierCurveTo(bx,by+8,ax,ay+10,...bottom);c.closePath();
 c.fillStyle=gradients(c,B,root,['#281d16','#1b1311','#2d211b','#241a17']);c.fill();
 c.beginPath();c.moveTo(...bottom);c.lineTo(...top);c.bezierCurveTo(ax,ay,bx,by,...V(root,0,-6));
 c.strokeStyle='#c1af9282';c.lineWidth=1.2;c.stroke();
 const hook=V(waist,-2,-9);
 c.beginPath();c.moveTo(...V(root,-52,2));c.quadraticCurveTo(...V(root,-13,28),...hook);
 c.quadraticCurveTo(...V(waist,-27,27),...V(root,14,1));
 c.quadraticCurveTo(...V(root,-25,24),...V(root,-44,-2));c.closePath();
 c.fillStyle=gradients(c,root,hook,['#302019','#9f7560','#433127','#312721']);c.fill();c.restore();
 // The loop stays on the torso texture, only its gold thread and fan move.
 const ring=P.jade;
 mesh(c,a,'atktassel',6,2,(x,y)=>{
   const angle=mix(P.knot[0],P.knot[1],step(674-x,39,67));
   return V(ring,...rotate([x-674,y-366],angle))
 },wire)
}
function scroll(c,a,P,f,wire){
 const {L,R,M,rh}=P,angle=ang(rh,R)-ang([907,362],[958,361]);
 const lift=step(f,3,7.5)*(1-step(f,8,16)),fall=step(f,13,23)*(1-step(f,42,58));
 const base=bone([907,362],[958,361],rh,R,1-.31*lift);
 const D=diff(M,base(797,407));
 const surface=(x,y)=>{
   const s=step(x,912,798),lo=step(y,390,446);
   return V(base(x,y),s*D[0],D[1]*s+lo*(4*fall-5*lift))
 };
 const end=surface(840,445),bottom=surface(800,429),ridge=surface(799,407);
 const left=V(L,-3,-1);
 c.beginPath();c.moveTo(...left);
 c.quadraticCurveTo(...V(blend(left,ridge,.57),-3,13-11*lift),...V(ridge,5,0));
 c.lineTo(...V(end,3,-1));c.quadraticCurveTo(...V(bottom,-45,8),...left);
 c.fillStyle=gradients(c,left,end,['#65503d','#a4896b','#ac977a','#9d876f']);c.fill();
 mesh(c,a,'atkmap',4,3,surface,wire);
 mark(c,a,'atkhandR',[907,362],rh,angle);
 return surface
}
const hash=n=>{let v=sin(n*37.322)*45667;return v-Math.floor(v)};
function aura(c,x,y,rx,ry,color,strength){
 if(strength<.002)return;
 c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=sat(strength);
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(.26,color+'6e');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function glints(c,a,P,f,surface){
 const level=step(f,7.1,12)*(1-step(f,42,61));if(level<=0)return;
 const origin=surface(867,410),angle=ang(P.rh,P.R);
 const A=c.globalAlpha*level;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=A;
 aura(c,...origin,98,55,'#ffc232',.16+.06*sin(f*.39));
 const rise=sin(f*.15+1);
 mark(c,a,'atkdust',[865,430],origin,angle+.035*sin(f*.22),1.06,.94,.48+.14*rise);
 aura(c,...P.rh,47,24,'#ffd434',.18+.08*sin(f*.53));
 mark(c,a,'atkdust',[868,411],V(P.rh,-13,4),angle-.05*sin(f*.27),.77,.85,.26-.11*rise);
 for(let i=0;i<25;i++){
  const tt=(hash(i+31)+.026*f)%1,u=hash(i+2),x=origin[0]-58+u*116+11*sin(f*.19+i),y=origin[1]+22*hash(33*i)-tt*(23+u*43)+5*sin(tt*4+i*.86);
  const k=sin(PI*tt)*(.52+.48*cos(f*.51+i));
  c.globalAlpha=A*k;circle(c,x,y,.8+u*1.25,'#fffbb1');aura(c,x,y,8,7,'#ffdf42',.46)
 }
 // The swirls travel along the scroll surface from its left curl to the thumb.
 for(let j=0;j<7;j++){
  const t=(hash(j*22+9)+f*.039)%1;
  const travel=(t*.96),start=V(P.L,-18,-11+hash(j+29)*42);
  const finish=V(P.R,-22+22*cos(j),-11+18*sin(j*4));
  const p=s=>V(blend(start,finish,s),6*sin(s*PI*2+j),sin(s*PI*3+j*2+f*.15)*15+23*sin(PI*s)*cos(j*4));
  const h=p(travel),tail=p(travel-.125);
  const g=c.createLinearGradient(...tail,...h);g.addColorStop(0,'#e7c52000');g.addColorStop(.83,'#fff892b5');g.addColorStop(1,'#fff9a0');
  c.beginPath();for(let n=0;n<=12;n++)c.lineTo(...p(travel-.125+n/96));
  c.strokeStyle=g;c.lineWidth=1.25;c.globalAlpha=A*sin(PI*t);c.stroke();
  aura(c,...h,10,10,'#fff045',.82);circle(c,...h,1.8,'#fffcea');
  c.globalAlpha*=.17;c.lineWidth=5.4;c.stroke();
 }
 c.restore()
}
function draw(c,f,img,options={}){
 const a=img['attack-parts.webp'],P=pose(f,options.drive||0),wire=options.bones?[]:null;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
 outfit(c,a,P,f,wire);const surf=scroll(c,a,P,f,wire);
 if(options.fx!==false)glints(c,a,P,f,surf);if(wire)skeleton(c,P,wire);c.restore();return P
}
return {draw,pose}
})();
