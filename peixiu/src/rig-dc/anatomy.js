// A connected skin mesh follows the pelvis, rib cage, neck, face, hair,
// scroll and robe. The gripping fingers and cuff each have denser grids.
const bind=[
 ['socket',490,219,683,441,'map',8,9],
 ['silk',201,215,692,799,'cloth',23,27],
 ['body',260,0,1672,941,'map',82,54],
 ['bracer',231,280,460,490,'bracer',12,10],
 ['grip',34,174,390,520,'fingers',25,24]
]
function character(c,p,quality){
 render.begin(quality)
 const count=quality>.56?1:.70
 for(const [name,x,y,x1,y1,region,w,h] of bind){
   const warp=p[region]
   render.patch(name,Math.round(w*count),Math.round(h*count),(u,v)=>warp(x+(x1-x)*u,y+(y1-y)*v))
 }
 render.show(c)
}
function dragonMesh(c,h,t,quality){
 render.begin(quality)
 const count=quality>.56?14:8
 // Surface rows share the original 337 vertebrae, drawn tail-to-head.
 render.patch('scale',count,336,(a,b,i,row)=>{
   const j=336-row,o=h.nodes[j],q=2*a-1,d=o.d
   const z=1-.123*S(j,98,336)+.048*cos(q*7+.008*d+t*5)+.169*S(sin(d*.006+t*7+q*3),.69,.97)+.031*sin(.03*d+q*6)
   const radius=o.r*(1+.009*sin(12*q+d*.019+t*5)+.011*sin(.045*d-4*q+7*t))
   const u=295-q*237+10*sin(.007*d+q*3+t*3)*(1-q*q)
   const v=d*(1+.00005*d)+25*cos(3*q+d*.004+3*t)+18*cos(q*2+d*.01)+34*sin(4*t-.068*j)*S(j,0,25)-t*54
   return [o.x-radius*q*o.ny,o.y+radius*q*o.nx,u/590,v/1680,z,S(j,0,4)*S(j,336,306)]
 })
 if(h.x>-1030&&h.x<1600){
   const n=quality>.56?18:12
   render.patch('crown',3*n,2*n,(a,b)=>h.map(1536*a,1024*b))
 }
 render.show(c)
}
