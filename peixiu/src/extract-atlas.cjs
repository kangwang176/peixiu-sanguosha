// 从四张用户图鉴和一张实战截图按像素分格。只读牌框，输出 PNG 图集，不打包整屏。
// 用法 node extract-atlas.cjs 军争上.png 军争中.png 军争下.png 山河图.png 实战.png 输出目录
'use strict';
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp'),crypto=require('node:crypto'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=process.argv.slice(2,7),out=process.argv[7];
const names=JSON.parse(fs.readFileSync(path.join(__dirname,'ui.js'),'utf8').match(/const texNames=(.*?);/)[1]);
const deck=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'junzheng.js'),'utf8')+';Junzheng');
const lines=[
 [0,505,[0,2,1,3,4,5,21],[88,111,124,80,100,155,78]],
 [0,704,[22,23,26,27,28,31,25],[2,11,8,23,87,34,108]],
 [0,903,[30,29,24,32,33,34,35],[147,101,104,3,106,135,134]],
 [1,515,[36,38,37,40,39,41,42],[35,103,25,9,61,51,159]],
 [2,511,[7,8,12,9,11,10,18],[83,49,31,79,13,27,1]],
 [2,710,[13,14,19,15,20,17,16],[26,75,37,144,117,74,122]],
 [2,909,[6],[39]],
 [3,490,[null,43],[]],[3,888,[null,null,null,44],[]]
];
const x=[352,497,643,788,934,1080,1225],w=127,h=179;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function run(){
 assert(files.length===5&&out,'请按注释中的顺序传入截图和输出目录');
 const sources=await Promise.all(files.map(f=>sharp(f).removeAlpha().raw().toBuffer({resolveWithObject:true})));
 const sheets=Array.from({length:4},()=>Buffer.alloc(w*h*16*3));
 const cells=[];
 const put=(page,left,top,slot)=>{
  const {info,data}=sources[page];
  assert.equal(info.width,page===4?1710:1718);assert.equal(info.height,page===4?1364:1379);
  const tile=Buffer.alloc(w*h*3);
  for(let j=0;j<h;j++){
   const start=((top+j)*info.width+left)*3,end=start+w*3;
   data.copy(tile,j*w*3,start,end);
   data.copy(sheets[Math.floor(slot/16)],((Math.floor(slot%16/4)*h+j)*w*4+slot%4*w)*3,start,end);
  }
  return sha(tile);
 };
 for(const [page,top,ids,cardIds] of lines)for(const [col,slot] of ids.entries()){
  if(slot===null)continue;
  const name=names[slot],left=x[col],card=slot<43?deck.cards[cardIds[col]]:deck.extras[name];
  assert.equal(name,card.t);assert(!cells[slot]);
  cells[slot]={name,page:page+1,left,top,quantity:slot<43?deck.cards.filter(c=>c.t===name).length:1,
   suit:card.s,rank:card.r,sha256:put(page,left,top,slot)};
 }
 assert.equal(cells.filter(Boolean).length,45);
 assert.equal(cells.slice(0,43).reduce((n,c)=>n+c.quantity,0),160);
 const hand=[['杀',607],['闪',220],['青釭剑',349]].map(([name,left],k)=>({name,page:5,left,top:1180,sha256:put(4,left,1180,48+k)}));
 fs.mkdirSync(out,{recursive:true});
 for(const [i,b] of sheets.entries())await sharp(b,{raw:{width:w*4,height:h*4,channels:3}}).png().toFile(path.join(out,'classic'+i+'.png'));
 fs.writeFileSync(path.join(out,'classic.json'),JSON.stringify({w,h,cells,hand},null,2)+'\n');
 console.log('已分格 43 种军争牌 + 2 张山河图 + 3 张实战手牌');
}
run().catch(e=>{console.error(e);process.exitCode=1});
