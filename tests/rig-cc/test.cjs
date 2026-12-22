const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const root=path.resolve(__dirname,'../../peixiu/src/rig-cc/')
const def=new Function(fs.readFileSync(path.join(root,'rig.js'),'utf8')+';return CCActor')()
const frames=process.argv.length>2?process.argv.slice(2).map(Number):[15,22,29,31,32,34,41,48,54,63,70,90,125,155,191,195,198,200,205,215,249,286,300,318]
async function run(){
const assets={}
for(const file of fs.readdirSync(path.join(root,'art'))){
 if(file.endsWith('.webp'))assets[file]=await loadImage(path.join(root,'art',file))
}
const rig=def(assets,createCanvas)
let big=frames.length<8,z=big?1.65:.73,width=Math.round(400*z),height=Math.round(405*z),cols=big?Math.min(2,frames.length):5
const test=createCanvas(1600,900),c=test.getContext('2d')
const sheet=createCanvas(width*cols,height*Math.ceil(frames.length/cols)),m=sheet.getContext('2d')
let i=0
for(const f of frames){
 c.fillStyle='#DEDFE5';c.fillRect(0,0,1600,900)
 rig.paint(c,f,1)
 if(process.env.DEBUG_NIB){
   const [x,y]=rig.nib(f)
   c.fillStyle='#E23';c.fillRect(x-5,y-5,10,10)
 }
 const x0=i%cols*width,y0=Math.floor(i/cols)*height
 m.drawImage(test,365,20,800,810,x0,y0,width,height)
 m.fillStyle='#000';m.font='bold 18px Arial';m.fillText(String(f),x0+6,y0+23)
 i++
}
rig.dispose()
fs.writeFileSync(path.join(__dirname,big?'detail.png':'contact.jpg'),big?sheet.toBuffer('image/png'):sheet.toBuffer('image/jpeg',93))
}
run().catch(e=>{console.error(e);process.exitCode=1})
