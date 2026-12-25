'use strict';
// Pure Node build. No renderer, codec or access to the authoring projects is required.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file));
function dimensions(b){
 const tag=b.toString('ascii',12,16);
 if(tag==='VP8X')return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];
 if(tag==='VP8 ')return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
 if(tag==='VP8L')return [(b.readUInt32LE(21)&16383)+1,((b.readUInt32LE(21)>>>14)&16383)+1];
 throw Error('Unsupported WebP encoding '+tag);
}
function bundle(){
 const map={},tags=[];
 for(const [id,paths] of [['dc',['rig-dc']],['cc',['rig-cc','rig-water']],['bz',['rig-bz']]]){
  let body='';
  const files=map[id]={};
  function add(name,file){
   if(files[name])throw Error('Duplicate asset name '+name);
   const buf=read(file),start=body.length;
   if(!buf.length)throw Error('Empty asset '+file);
   body+=buf.toString('base64');
   files[name]=[start,body.length-start,...(name.endsWith('.webp')?dimensions(buf):[])];
  }
  for(const folder of paths){
   const dir=folder+'/art/';
   // The legacy Canglong sheets are unused. Buzhang's hem-cloth is a live layer.
   const imgs=fs.readdirSync(path.join(__dirname,dir)).filter(f=>
    f.endsWith('.webp')&&!(id==='cc'&&/^(hem-|pose-|cc-sleeve\.)/.test(f))).sort();
   if(!imgs.length)throw Error('No textures in '+dir);
   for(const file of imgs)add(file,dir+file);
  }
  // 步丈山河的风、水和纸声由 Web Audio 实时合成。
  if(id!=='bz')for(const action of ['entrance','attack','skill'])add(action+'.mp3','skin-data/'+id+'-'+action+'.mp3');
  tags.push('<script type="application/octet-stream" id="'+id+'Rig">'+body+'</script>');
 }
 const core=['rig-dc/rig.js','rig-cc/rig.js','rig-water/rig.js','rig-bz/sound.js','limited-rigs.js']
   .map(f=>read(f).toString('utf8')).concat(require('./rig-bz/bundle.cjs')()).join('\n;\n').replace(/\r\n/g,'\n')
   .replace('/*RIG_INDEX*/{}',()=>JSON.stringify(map));
 if(/<\/script\b/i.test(core))throw Error('Invalid script boundary');
 return {core,tags:tags.join('')};
}
module.exports={bundle};
