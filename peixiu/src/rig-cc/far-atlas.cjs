// One UV island for the far sleeve, cuff, fingers and scroll. All texture
// coordinates refer to the unposed body from the existing Dingchuan artwork.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const sharp=require('sharp'),fs=require('fs'),path=require('path')
;(async()=>{
 const local=fs.existsSync(path.join(__dirname,'../rig-dc/art/body.webp'))
 const rig=local?__dirname:path.resolve(__dirname,'revision/peixiu/src/rig-cc')
 const body=await loadImage(path.resolve(rig,'../rig-dc/art/body.webp'))
 const w=624,h=632,ctx=createCanvas(w,h).getContext('2d')
 ctx.translate(-644,-264)
 ctx.beginPath()
 ctx.moveTo(652,315);ctx.bezierCurveTo(670,295,680,270,699,292)
 ctx.bezierCurveTo(717,309,715,337,710,356)
 ctx.bezierCurveTo(733,399,752,404,778,406)
 ctx.bezierCurveTo(806,410,800,435,814,451)
 ctx.quadraticCurveTo(827,454,844,476)
 ctx.quadraticCurveTo(868,478,871,480)
 ctx.quadraticCurveTo(898,485,905,501)
 ctx.quadraticCurveTo(911,501,915,502)
 ctx.lineTo(952,443)
 ctx.bezierCurveTo(965,425,1006,444,998,474)
 ctx.lineTo(952,530)
 ctx.quadraticCurveTo(961,531,958,544)
 ctx.quadraticCurveTo(964,556,956,562)
 ctx.bezierCurveTo(978,586,1007,652,1047,626)
 ctx.bezierCurveTo(1091,601,1070,526,1159,536)
 ctx.bezierCurveTo(1196,538,1210,558,1219,602)
 ctx.bezierCurveTo(1224,646,1184,718,1220,760)
 ctx.bezierCurveTo(1299,808,1225,852,1188,869)
 ctx.bezierCurveTo(1199,805,1180,748,1115,759)
 ctx.bezierCurveTo(1063,769,984,846,945,792)
 ctx.bezierCurveTo(910,730,814,703,783,663)
 ctx.bezierCurveTo(755,608,762,628,746,605)
 ctx.bezierCurveTo(723,569,691,563,661,515)
 ctx.lineTo(652,315);ctx.closePath();ctx.clip();ctx.drawImage(body,0,0)
 const im=ctx.getImageData(0,0,w,h),data=im.data
 const ease=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
 for(let i=0;i<w*h;i++){
   const j=i*4,x=i%w+644,y=(i/w|0)+264
   if(!data[j+3])continue
   const arm=ease(706,838,x),flight=ease(660,834,y)*ease(885,1095,x)
   const shadow=ease(727,694,x)*ease(351,455,y)
   const shade=.735+.12*arm+.045*ease(813,846,x)*ease(710,647,y)-.27*flight-.16*shadow
   data[j+2]+=shadow*33;data[j]*=1-.1*shadow
   data[j]=data[j]*shade+2
   data[j+1]=data[j+1]*(shade+.005)+1
   data[j+2]=data[j+2]*(shade+.018)+5
   data[j+3]*=ease(265,298,y)*ease(656,679,x)
 }
 const target=local?path.resolve(rig,'art/cc-far.webp'):path.resolve(__dirname,'far-cc-far.webp')
 await sharp(Buffer.from(data.buffer),{raw:{width:w,height:h,channels:4}}).webp({quality:95,alphaQuality:98,smartSubsample:true,effort:6}).toFile(target)
})().catch(e=>{console.error(e);process.exitCode=1})
