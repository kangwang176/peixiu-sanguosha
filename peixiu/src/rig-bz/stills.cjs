'use strict';
// Optional. Render the loading and reduced-motion stills directly from idle.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
async function main(){
 const art=path.join(__dirname,'art'),assets={};
 for(const file of fs.readdirSync(art).filter(n=>n.endsWith('.webp')))
  assets[file]=await loadImage(path.join(art,file));
 const catalog=fs.readFileSync(path.join(__dirname,'../skin-catalog.js'),'utf8');
 const cuts=new Function(catalog+"\nreturn SkinCatalog.get('buzhang').cuts;")();
 const rig=new Function(require('./bundle.cjs')()+'\nreturn BZModel;')()(assets,cuts);
 for(const [name,w,h,mid,top,view,quality] of [
  ['bzHomeStill',1280,720,720,0,810,85],
  ['bzPose',414,552,743,80,686,93]
 ]){
  const canvas=createCanvas(w,h),ctx=canvas.getContext('2d'),scale=h/view;
  ctx.translate(w/2-mid*scale,-top*scale);
  ctx.scale(.9*scale,.9*scale);
  rig.paint(ctx,cuts.idle[0],'scene');
  const result=await sharp(canvas.toBuffer('image/png')).webp({quality,effort:6,smartSubsample:true})
   .toFile(path.join(__dirname,'../skin-data/'+name+'.webp'));
  console.log(name,result.size);
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
