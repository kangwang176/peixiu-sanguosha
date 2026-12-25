'use strict';
// Pure Node build. No renderer, codec or access to the authoring projects is required.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file));
function bundle(){
 const dir='rig-bz/art',files={},map={bz:files};
 const names=fs.readdirSync(path.join(__dirname,dir)).filter(f=>f.endsWith('.webp')).sort();
 if(!names.length)throw Error('No textures in '+dir);
 let body='';
 for(const name of names){
  const buf=read(path.join(dir,name)),start=body.length;
  if(!buf.length)throw Error('Empty asset '+name);
  body+=buf.toString('base64');
  files[name]=[start,body.length-start];
 }
 const tags='<script type="application/octet-stream" id="bzRig">'+body+'</script>';
 const core=['rig-bz/sound.js','limited-rigs.js']
   .map(f=>read(f).toString('utf8')).concat(require('./rig-bz/bundle.cjs')()).join('\n;\n').replace(/\r\n/g,'\n')
   .replace('/*RIG_INDEX*/{}',()=>JSON.stringify(map));
 if(/<\/script\b/i.test(core))throw Error('Invalid script boundary');
 return {core,tags};
}
module.exports={bundle};
