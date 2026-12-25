const Spine=(()=>{
'use strict';
const {cos,sin,pow,max,min}=Math,{piece,mesh}=Puppet,clamp=u=>min(1,max(0,u)),ease=u=>{u=clamp(u);return u*u*(3-2*u)};
const raw=Bind.dayPortrait;
Bind.dayCrown={...raw,h:122};
Bind.dayBust={...raw,y:raw.y+120,t:raw.t+90,h:raw.h-120};
// Displacements are relative to the same bind pose. Each anchor has its own trajectory.
// The belt supports the torso, the loose jade pendant is a separate swinging child.
const anchors=[[613,271],[644,295],[690,284],[780,290],[735,330],[647,344],[608,351],[733,387],[622,408],[680,400]];
function pose(f,ent){
 const a=Glide.curve(SpineKeys[ent?0:1],f);
 const [ex,ey,turn,z]=a,co=z*cos(turn),si=z*sin(turn);
 const head=(x,y)=>[ex+(x-758)*co-(y-215)*si,ey+(y-215)*co+(x-758)*si];
 const ctrl=anchors.map(([x,y],i)=>[x,y,a[4+2*i],a[5+2*i]]);
 const hip=[620+a[20],426+a[21]];
 const back=(x,y)=>{
  let dx=0,dy=0,s=0;
  for(const [u,v,sx,sy] of ctrl){
   let w=1/(120+(x-u)*(x-u)+(y-v)*(y-v));w*=Math.sqrt(w);
   dx+=w*sx;dy+=w*sy;s+=w
  }
  return [x+dx/s,y+dy/s]
 };
 // The eye, ear, cheek, chin and cap form one rigid island. The neck follows a gradual
 // blend into the clavicle. Both regions share the same original skin pixels.
 const skin=(x,y)=>{
  if(y<202)return head(x,y);
  const lip=202+61*ease((x-670)/73),collar=270+31*ease((x-653)/86);
  const b=ease((y-lip)/(collar-lip));
  if(!b)return head(x,y);if(b===1)return back(x,y);
  const h=head(x,y),p=back(x,y);return [h[0]+b*(p[0]-h[0]),h[1]+b*(p[1]-h[1])]
 };
 return {eye:[ex,ey],turn,head,back,skin,hip,hairRoot:head(697,206),tip:head(734,134),neck:skin(704,257),gem:back(735,330),ls:back(608,310),rs:back(763,324),capePin:back(610,281)}
}
function draw(c,img,p,w,f,ent){
 // The tip of the headscarf is independent of the wind in the long hair.
 const clock=(ent?f-100:f)/281*2*Math.PI;
 c.save();
 const k=p.head(668,172),a=p.turn;c.translate(...k);c.rotate(a);
 const dip=6*Math.cos(clock*4)+1.7*Math.cos(clock*8);
 const col=c.createLinearGradient(-36,-10,16,8);col.addColorStop(0,'#081925');col.addColorStop(.55,'#0a273c');col.addColorStop(1,'#0d1d28');
 c.beginPath();c.moveTo(11,0);
 c.bezierCurveTo(-15,4+dip*.20,-14,-22+dip,-34,-15+dip);
 c.bezierCurveTo(-16,-18+dip,-16,3+dip*.20,-1,3.5);
 c.quadraticCurveTo(5,5,11,10);
 c.closePath();c.fillStyle=col;c.fill();
 c.beginPath();c.moveTo(2,.5);
 c.bezierCurveTo(-11,.25+dip*.24,-15,-17+dip,-27,-16+dip);
 c.quadraticCurveTo(-19,-17+dip,-12,-6+dip*.68);
 c.quadraticCurveTo(-6,1+dip*.28,2,1.4);
 c.fillStyle='#458eb57a';c.fill();
 c.restore();
 piece(c,img,'dayCrown',p.head);
 mesh(c,img,'dayBust',10,15,p.skin,w);
 const t=clamp(.34-4.5*p.turn);
 const e=p.head(713,215);
 c.save();c.translate(...e);c.rotate(p.turn);
 c.beginPath();c.moveTo(-2,-3);c.quadraticCurveTo(3,3,2+4*t,4+t*10);
 c.quadraticCurveTo(6,4,19,-.5);c.closePath();
 const side=c.createLinearGradient(2,-2,4,13);side.addColorStop(0,'#312020f0');side.addColorStop(1,'#281e1814');
 c.fillStyle=side;c.globalAlpha=.66*t;c.fill();
 c.restore()
}
return {pose,draw}
})();
