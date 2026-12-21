'use strict';
// Optional offline preparation. The regular build reads the checked-in WebPs and MP3s.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp'),cp=require('node:child_process');
const root=__dirname,folder=path.join(root,'skin-data');
fs.mkdirSync(folder,{recursive:true});
const write=(name,buf)=>{fs.writeFileSync(path.join(folder,name),buf);return buf.length};
async function main(){
 let bytes=0,old=0;
 const entries=[['ccHomeStill','canglong-cover.jpg',85,1280],['ccPose','canglong-pose.jpg',93],
  ['dcStill','dingchuan.jpg',88,700],['dcHomeStill','dingchuan-cover.jpg',85,1280],['dcPose','dingchuan-pose.jpg',93],
  ['scene','desk2.jpg',85],['portraits','pairArt.jpg',90],['atlasink','landArt.jpg',84],['peixiuXingyu','peixiu-skin-xingyu.jpg',88],
  ...[0,1,2,3].map(i=>['ink'+i,'ink/classic'+i+'.png',94]),['basic-sheet','ink/sheet0.png',94],
  ['xy-bg','wide-rig/peixiu-wide-bg.jpg',83],
  ...Object.keys(require('./wide-rig/layers_meta.json')).map(k=>['xy-'+k,'wide-rig/'+k+'.png',/glow|sand/.test(k)?76:91])];
 for(const [id,file,quality,width] of entries){
  const b=fs.readFileSync(path.join(root,file));
  old+=b.length;
  let im=sharp(b);
  if(width)im=im.resize({width,withoutEnlargement:true});
  const data=await im.webp({quality,effort:6,alphaQuality:98,smartSubsample:true}).toBuffer();
  bytes+=write(id+'.webp',data);
 }
 console.log('Textures',old,bytes);
 if(!process.argv.includes('--sound'))return;
 for(const [id,stem,segments] of [
   ['dc','dingchuan',[[0,135],[255,345],[345,495]]],
   ['cc','canglong',[[0,90],[180,252],[252,360]]]
 ]){
  for(const [i,[begin,end]] of segments.entries()){
   const name=id+'-'+['entrance','attack','skill'][i]+'.mp3';
   cp.execFileSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-y','-i',path.join(root,stem+'.mp4'),'-vn','-map_metadata','-1','-af','atrim=start='+(begin/30)+':end='+(end/30)+',asetpts=PTS-STARTPTS,afade=t=out:st='+((end-begin)/30-.07)+':d=0.07','-ac','2','-ar','32000','-c:a','libmp3lame','-b:a','64k',path.join(folder,name)],{windowsHide:true});
  }
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
