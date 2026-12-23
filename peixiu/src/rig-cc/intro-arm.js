// Studio entrance, stage units. Recovering an elbow from a screen-space wrist
// flip moved the hand farther than its reach in one frame. Plan the entire
// arc instead. The original camera and every water cue keep their time.
function entryPose(raw,f){
 if(f>=36)return raw
 const track=[
  // frame, elbow offsets from eye, elevation of line from nib to elbow, length
  [0,-48,48,-20,78],[7,-54,52,-13,81],[13,-59,50,-6,83],
  [18,-66,39,17,83],[22,-64,18,53,82],[25,-54,3,85,82],
  [27,-49,-3,94,84],[29,-53,-9,88,86],[32,-69,-19,53,86],
  [34,-70,-19,35,85],[36,-63,-14,52,84]]
 let i=0
 while(i<track.length-2&&track[i+1][0]<f)i++
 const b=track[i],c=track[i+1],a=track[i-1]||b,d=track[i+2]||c
 const w=c[0]-b[0],u=(f-b[0])/w,v=1-u
 const evalK=j=>b[j]+(c[j]-b[j])*u*u*(3-2*u)+w*u*v*(v*(c[j]-a[j])/(c[0]-a[0])-u*(d[j]-b[j])/(d[0]-b[0]))
 let out=raw.slice()
 const s=raw[4],x=raw[1]+s*evalK(1),y=raw[2]+s*evalK(2)
 const theta=evalK(3)*Math.PI/180,r=evalK(4)*s
 const p=Math.min(1,Math.max(0,(f-33)/3)),t=p*p*(3-2*p)
 const move=(j,val)=>out[j]=val+(out[j]-val)*t
 move(7,x);move(8,y);move(15,x-r*Math.cos(theta));move(16,y-r*Math.sin(theta))
 return out
}
// Polar curves avoid reversing the elbow pole at the top of the stroke.
// Distances and bearings are relative to the travelling figure, so that a
// camera move cannot unintentionally change the forearm length.
function takeBrushPose(k,f) {
  const arcs=[
    [[35,139,41],[38,138,64],[43,138,76],[47,136,85],[50,128,85],[52,127,67],[54,129,34],[56,134,4],[58,137,-8],[60,136,-10],[63,129,-4],[66,126,-2]],
    [[187,119,14],[190,116,16],[193,111,42],[196,102,87],[199,107,122],[200,109,126],[202,116,104],[204,130,67],[206,143,37],[208,145,30],[211,144,30]],
    [[280,115,30],[284,124,18],[287,130,0],[289,128,3],[292,113,23],[296,91,46],[298,86,50],[300,103,44],[303,129,19],[306,134,8],[310,134,5]],
    [[320,136,6],[323,137,6],[325,133,8],[328,120,14],[332,118,15]]
  ]
  const track=arcs.find(a=>a[0][0]<f && f<a[a.length-1][0])
  if(!track)return k
  let i=0
  while(i<track.length-2&&track[i+1][0]<f)i++
  const b=track[i],c=track[i+1],a=track[i-1]||b,d=track[i+2]||c
  const w=c[0]-b[0],u=(f-b[0])/w,v=1-u
  const evalK=j=>b[j]+(c[j]-b[j])*u*u*(3-2*u)+w*u*v*(v*(c[j]-a[j])/(c[0]-a[0])-u*(d[j]-b[j])/(d[0]-b[0]))
  const blend=Math.min(1,(f-track[0][0])/2,(track[track.length-1][0]-f)/2)
  const r=evalK(1)*k[4],a0=evalK(2)*Math.PI/180,b0=blend*blend*(3-2*blend)
  const out=k.slice()
  out[15]+=b0*(k[1]-25*k[4]-r*Math.cos(a0)-k[15])
  out[16]+=b0*(k[2]+23*k[4]-r*Math.sin(a0)-k[16])
  return out
}
function stagedPose(source,f){
 const raw=source(f)
 const k=takeBrushPose(entryPose(raw,f),f)
 if(f>=90)return k
 const p=k.slice()
 const s=p[4]
 // The reference originally first reveals the head alone. Support its
 // shoulders from below instead of pulling the jacket across a hidden pelvis.
 const bearing=(p[5]-p[1])/s
 if(bearing<11)p[5]=p[1]+s*(11+21*Math.tanh((bearing-11)/21))
 const height=(p[6]-p[2])/s
 if(height<87)p[6]=p[2]+s*(87+5*Math.tanh((height-87)/5))
 if(f>66&&f<70){
   const a=source(66),b=source(70),u=(f-66)*.25,t=u*u*(3-2*u)
   for(let i=1;i<27;i++)p[i]=a[i]+(b[i]-a[i])*t
   p[0]=f
 }
 return p
}