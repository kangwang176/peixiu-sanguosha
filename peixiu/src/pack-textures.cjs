'use strict';
// Optional offline preparation. The regular build reads the checked-in WebPs.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const root=__dirname,folder=path.join(root,'skin-data');
fs.mkdirSync(folder,{recursive:true});
const write=(name,buf)=>{fs.writeFileSync(path.join(folder,name),buf);return buf.length};
async function main(){
 let bytes=0,old=0;
 const entries=[['scene','desk2.jpg',85],['portraits','pairArt.jpg',90],['atlasink','landArt.jpg',84],['peixiuXingyu','peixiu-skin-xingyu.jpg',88],
  ...[0,1,2,3].map(i=>['ink'+i,'ink/classic'+i+'.png',94]),['basic-sheet','ink/sheet0.png',94],
  ['xy-bg','wide-rig/peixiu-wide-bg.jpg',83],
  ...Object.keys(require('./wide-rig/layers_meta.json')).map(k=>['xy-'+k,'wide-rig/'+k+'.png',/glow|sand/.test(k)?76:91])];
 for(const [id,file,quality] of entries){
  const b=fs.readFileSync(path.join(root,file));
  old+=b.length;
  const im=sharp(b);
  const data=await im.webp({quality,effort:6,alphaQuality:98,smartSubsample:true}).toBuffer();
  bytes+=write(id+'.webp',data);
 }
 console.log('Textures',old,bytes);
}
main().catch(e=>{console.error(e);process.exitCode=1});
