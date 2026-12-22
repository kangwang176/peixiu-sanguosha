// Build the UV island for the connected head, scarf and tunic from the existing
// Dingchuan costume. Coordinates below use the native body atlas, before posing.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp'),path=require('path')
;(async()=>{
 const a=await loadImage(path.join(__dirname,'../rig-dc/art/body.webp'))
 const w=472,h=540,c=createCanvas(w,h).getContext('2d')
 c.translate(-264,0)
 // Trace the outer edge of the pauldron. Exclude the arm cutout and basket.
 c.beginPath();c.moveTo(264,0);c.lineTo(673,0);c.lineTo(673,182)
 c.lineTo(720,209);c.lineTo(664,213);c.quadraticCurveTo(645,248,690,265)
 c.bezierCurveTo(728,294,693,373,691,427);c.lineTo(702,535)
 c.bezierCurveTo(624,517,502,532,436,538);c.lineTo(417,465);c.quadraticCurveTo(385,414,405,348)
 c.quadraticCurveTo(418,311,412,291);c.bezierCurveTo(376,304,322,277,272,263)
 c.lineTo(264,260);c.closePath();c.clip();c.drawImage(a,0,0)
 const im=c.getImageData(0,0,w,h),v=im.data
 const ease=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
 for(let y=0;y<h;y++)for(let x=264;x<264+w;x++){
  const i=(y*w+x-264)*4;if(!v[i+3])continue
  const shade=ease(189,325,y)
  const [r,g,b]=[v[i],v[i+1],v[i+2]]
  const l=.26*r+.59*g+.15*b
  const strand=ease(24,82,y)*ease(249,186,y)
  const falloff=ease(550,672,x)*strand*ease(46,100,y)
  const fold=ease(326,415,y)*ease(430,407,x)
  const fade=ease(0,4,Math.min(x-264,736-x,y))
  v[i+3]*=fade*(1-falloff)*ease(718,694,x)*ease(528,503,y-.00048*(x-550)**2)
  const grain=Math.cos(y*.63+x*.31)
  const attenuate=(.959-.100*shade)-.061*ease(190,246,l)-.19*ease(469,533,y)
  v[i]=r*attenuate+2*shade
  v[i+1]=g*(attenuate+.005)+2
  v[i+2]=b*(attenuate+.040)+3.8*shade+grain
 }
 await sharp(Buffer.from(v.buffer),{raw:{width:w,height:h,channels:4}}).webp({quality:97,alphaQuality:98,effort:6,smartSubsample:true}).toFile(path.join(__dirname,'art/cc-yoke.webp'))
})().catch(e=>{console.error(e);process.exitCode=1})