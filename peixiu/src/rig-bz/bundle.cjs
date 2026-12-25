'use strict';
const fs=require('node:fs'),path=require('node:path');
// The four clips share one set of bindings, private to this skin. Keep the same
// renderer for gallery playback, the table and optional still generation.
module.exports=function bundle(){
 const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
 const parts=['track','peaks','surge','puppet','ease','day-motion','lake','birds',
              'spine-keys','spine','hair','cloak','hem','day','attack','scene'];
 return [
  'function BZModel(assets,cuts){',
  'const Bind='+JSON.stringify(JSON.parse(read('bind.json'))),
  ...parts.map(name=>read(name+'.js')),
  'return makeScene(assets,cuts);\n}'
 ].join('\n;\n');
};
