'use strict'
// Build a single texture per movable part from the original mesh's bind pose.
// There are no animated frames here. Images are generated once at build time.
const path = require('node:path'),fs = require('node:fs')
const sharp = require('sharp'), {loadImage,createCanvas}=require('@napi-rs/canvas')
const src=path.resolve(__dirname,'../../../../PeiXiu-Jade/dingchuan-long-v41')
const art=path.join(__dirname,'art')
fs.mkdirSync(art,{recursive:true})
process.chdir(src)
const get=name=>require(path.join(src,'src',name+'.cjs'))
// A few existing offline painters only expose draw(). Allow a read-only export
// of their static textures without modifying the original rendering project.
function bind(name,expose){
 const file=path.join(src,'src',name+'.cjs')
 const run=new Function('require','module','__dirname',fs.readFileSync(file,'utf8')+'\nreturn '+expose)
 return run(require('node:module').createRequire(file),{exports:{}},path.dirname(file))
}
const raw=({pixels,w=1672,h=941})=>sharp(pixels,{raw:{width:w,height:h,channels:4}})
let total=0,mem=0
async function save(name,img,quality=81,alphaQuality=80){
 const {size,width,height,channels}=await img.webp({quality,alphaQuality,effort:5,smartSubsample:true}).toFile(path.join(art,name+'.webp'))
 console.log(name,width,height,size)
 mem+=width*height*4;total+=size
}
;(async()=>{
 const hero=await get('stride').setup()
 const parts=[
   ['body',hero.mesh,260,0,1672,941,90],
   ['silk',hero.parts[0],201,215,692,799,84],
   ['socket',hero.joint,490,219,683,441,76],
   ['bracer',hero.parts[6],231,280,460,490,88],
   ['grip',hero.parts[7],34,174,390,520,94]
 ]
 for(const [name,mesh,x,y,x1,y1,q] of parts)
  await save(name,raw(mesh).extract({left:x,top:y,width:x1-x,height:y1-y}),q,name==='grip'?96:87)
 const dragon=await get('dragon').init()
 await save('crown',raw(dragon.skull).resize(848),86,86)
 await save('scale',raw(dragon.atlas).resize(228),79,80)
 const entry=bind('fold','paper=>{prepare(paper);return tex}')(await loadImage('assets/atlas.png'))
 await save('paper',raw({pixels:entry}).resize(912).removeAlpha(),72)
 const cloud=bind('summit','stratus')()
 await save('mist',sharp(cloud.toBuffer('image/png')).resize(512),58,61)
 await save('gorge',sharp('assets/gorge.png').resize(1320).blur(.92),79)
 await save('ridge',sharp('assets/jade.png').resize(440),68,64)
 console.log('Total',total,'bytes /',mem,'uncompressed')
})().catch(err=>{console.error(err);process.exitCode=1})
