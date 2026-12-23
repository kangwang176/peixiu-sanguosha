// The paper is a curved, moving material surface. Recalculate the ruling,
// foreshortening, and light each frame. No copy of the full canvas is stored.
function silk(c,t){
 const f=t*30,near=S(f,161,175)*(1-S(f,179,188))
 const [lead,lift,tail,lag]=tween(f,[
  [160.5,988,0,1460,180],[164,936,149,1430,290],[168,860,318,1406,407],
  [171,733,492,1380,510],[173,531,603,1340,628],[176,-62,628,1155,760],
  [177,-275,639,973,787],[180,-875,718,297,784],[183,-1438,756,-336,714],
  [186,-1900,702,-769,632],[187.8,-2059,662,-888,556]])
 const phase=.34*(f-160.5),focus=1-.46*near
 const rib=u=>{
    const flow=sin(PI*u),arc=flow*(.216*sin(5.7*u+phase-.32)+.084*cos(9.6*u-.46*phase))
    const top=lead-lift*(u+arc)
    const bottom=tail+lag*(1-u+flow*(.33*cos(5.8*u-phase)+.14*sin(8.2*u+.75*phase)))
    return {top,bottom,hem:(.67+.24*near+.16*cos(phase+5.7*u))*(53+71*near)}
 }
 const lines=Array.from({length:77},(_,i)=>rib(i/76))
 render.begin(.55)
 render.patch('paper',76,41,(u,h,i)=>{
   const {top,bottom,hem}=lines[i],x=u*1600,span=bottom-top
   const k=819+(x-800)*.81*focus+(f-176)*19
   const fraction=(1-cos(PI*h))*.5,turn=fraction*span/hem,release=(1-fraction)*span/(57+66*near)
   const ripple=.122*sin(phase+5.7*u)+.049*cos(7.9*u-phase*.41)
   let v=fraction+fraction*(1-fraction)*ripple
   let light=1+.12*cos(phase+u*7.1)+.084*sin(10.2*u-.5*phase)-.14*cos(2*PI*v-.55+u*2.1)
   if(turn<1||release<1){
    const value=Math.min(turn,release),z=Math.sqrt(Math.max(0,value*(2-value)))
    v+=(turn<release?.69*hem:-.66*(57+66*near))/span*(z-value)
    light*=.33+.72*z+.24*sin(value*PI)+.29*Math.max(0,1-Math.abs(value-.29)*4.7)**2
   }
   return [x,top+span*fraction,(k-280*(v-.5)+u*v*78)/1672,v,light]
 })
 render.show(c)
 c.strokeStyle='#fbcf7c';c.lineWidth=3
 for(const rim of ['top','bottom']){
   c.beginPath()
   lines.forEach((p,i)=>c.lineTo(i/76*1600,p[rim]));c.stroke()
 }
}
function dawn(c,t){
 c.drawImage(assets['gorge.webp'],0,0,1672,941)
 if(t>5.91)return
 c.save()
 const l=300+Math.max(0,t-3.56)*1020
 const g=c.createRadialGradient(336,775,0,336,775,l)
 const ramp=1-S(t,3.56,4.16),end=1-S(t,5.29,5.91)
 g.addColorStop(0,'rgba(18,43,68,'+ramp*.56+')')
 g.addColorStop(.46,'rgba(245,207,120,'+(.22*end*(1-ramp))+')')
 g.addColorStop(.82,'rgba(26,52,83,'+.55*end+')')
 c.fillStyle=g;c.fillRect(0,0,1672,941);c.restore()
}
function peaks(c,t){
 function group(left,base,w,h,start,mirror,strength){
   const fade=S(t,start,start+.36)*(1-S(t,3.48,4.37))
   if(!fade)return
   const rise=S(t,start,start+.8)
   c.save();c.translate(left,base);c.scale(mirror,1)
   c.globalAlpha=fade*strength
   c.drawImage(assets['ridge.webp'],-45*S(t,3,4.4),-h*(.27+.63*rise),w,h)
   c.restore()
 }
 group(-300,837,685,503,2.32,1,.98)
 group(1920,734,659,589,2.64,-1,.84)
 group(-278,977,565,360,2.75,1,.98)
}
function valleyMatrix(c,t){
 const [a,b,z]=tween(t,[[0,-242,-1463,2.69],[.27,-150,-899,2.169],[.55,-66,-311,1.513],[.95,-37,-57,1.055],[1.32,-25,-29,1.007],[1.86,-54,-49,1.069],[2.21,-41,-53,1.055],[2.87,-15,-9,.977],[3.33,-27,-20,1.003],[4.49,-15,-18,.984]])
 const phase=(t+3.5)*PI/2
 c.translate(a+3.6*sin(phase-.63),b+2.2*cos(phase-.8));c.scale(z,z)
}
// Only cache bone coordinates; time, pressure and weather still vary
// independently. Interpolate at 120Hz to avoid visible brush-tip stepping.
const nibs=[]
function tip(t){
 const n=t*120,j=Math.floor(n),k=n-j
 const a=nibs[j]||(nibs[j]=stride.resolve(j/120).tip)
 const b=nibs[j+1]||(nibs[j+1]=stride.resolve((j+1)/120).tip)
 return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]
}
function paint(c,frame,pass='scene',q=1){
 const t=Math.min(16.5,Math.max(0,frame/30))
 const p=stride.resolve(t),clock=p.clock
 quality=q
 const paper=5.866666667+(t-.6)*1.42
 const flood=3.62+(Math.min(t,6.99)-2.17)*1.226
 c.save()
 if(pass!=='front'){
   c.save()
   c.fillStyle='#243845';c.fillRect(0,0,1600,900)
   ink.camera(c,t);valleyMatrix(c,clock)
   dawn(c,flood);valley.draw(c,flood,clock+3.5);c.restore()
   if(t>=8.5){c.save();ink.depth(c,t);c.restore()}
   if(t>=1.94&&t<4.37){
    c.save();valleyMatrix(c,t);birds(c,5.15+(t-1.94)*1.15);c.restore()
   }
 }
 if(pass!=='back'){
   if(t>=.61){
    if(t>2.14&&t<4.49)peaks(c,t)
    if(t>1.25&&t<4.5)wave.behind(c,t,tip)
    const reveal=(t>2.46&&t<4.45)||(t>=12.25&&t<=15.96)
    if(reveal&&t<=13.405)dragon.draw(c,t,q)
    character(c,p,q)
    summit(c,clock+3.5)
    if(t>8.6&&t<14.9)ink.slash(c,t,tip)
    if(reveal&&t>13.405)dragon.draw(c,t,q)
    if((t>9.97&&t<11.22)||(t>13.46&&t<15.81))surge(c,t,tip)
    if(t>1.25&&t<4.5)wave.front(c,t,tip)
   }
   if(paper>5.35&&paper<6.26)silk(c,paper)
   if(pass==='scene')air(c,{...p,t:clock})
 }
 c.restore()
}
return {paint,dispose:render.dispose,get backend(){return render.backend},pose:frame=>stride.resolve(frame/30).joints}
