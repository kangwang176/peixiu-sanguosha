// 保留图鉴原格与坐标，PNG 解码后的 RGB 必须与用户提交的源区域逐字节相同。
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sharp=require('sharp'),meta=require('./ink/classic.json');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
async function extract(out,write){
 const {w:width,h:height,cells,hand}=meta;
 const lines=['类别,牌名,截图序号,左,上,宽,高,花色,点数,张数,原格RGB的SHA256'];
 assert.equal(cells.length,45);assert.equal(new Set(cells.map(c=>c.name)).size,45);
 const suit={R:'黑桃',D:'梅花',L:'红桃',U:'方块'};
 for(const [n,c] of [...cells,...hand].entries()){
  const slot=n<45?n:n+3,group=n<43?'军争':n<45?'山河图':'实战';
  const png=path.join(__dirname,'ink','classic'+Math.floor(slot/16)+'.png');
  const crop={width,height,left:slot%4*width,top:Math.floor(slot%16/4)*height};
  const raw=await sharp(png).extract(crop).removeAlpha().raw().toBuffer();
  assert.equal(digest(raw),c.sha256,'图鉴坐标或原图不符 '+c.name);
  if(!out)continue;
  const dir=path.join(out,'01 截图原格 127×179',group);
  const f=path.join(dir,c.name+'.png');
  if(write){
   fs.mkdirSync(dir,{recursive:true});
   await sharp(raw,{raw:{width,height,channels:3}}).png().toFile(f);
  }
  const {data,info}=await sharp(f).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,width);assert.equal(info.height,height);assert.equal(digest(data),c.sha256);
  lines.push([group,c.name,c.page,c.left,c.top,width,height,suit[c.suit]||'',c.rank||'',c.quantity||'',c.sha256].join(','));
 }
 if(out&&write)fs.writeFileSync(path.join(out,'原图坐标.csv'),'\ufeff'+lines.join('\r\n')+'\r\n');
 console.log('PASS 43 种军争牌、2 件宝物、3 张实战手牌的 RGB 与源截图区域一致');
}
module.exports=extract;
if(require.main===module)extract(null,false).catch(e=>{console.error(e);process.exitCode=1});