const fs=require('fs'),sharp=require('sharp'),assert=require('node:assert/strict'),dir=require('node:path').resolve(process.argv[2]||'手牌导出')+'/';
const names=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'ui.js'),'utf8').match(/const texNames=(.*?);/)[1]);
(async()=>{
 await require('./classic-crops.cjs')(dir,false);
 const table=fs.readFileSync(dir+'Junzheng-160.csv','utf8').trim().split(/\r?\n/).slice(1);assert.equal(table.length,160);
 let dupes=0;
 for (const line of table){
  const [i,p,s,r,name]=line.split(','),f=dir+'03 军争整牌 135×190/'+i.padStart(3,'0')+'-'+name+'.png';
  const buf=fs.readFileSync(f);assert.equal(buf.readUInt32BE(16),135);assert.equal(buf.readUInt32BE(20),190);
  if(s==='方块'&&r==='J'&&name==='闪')dupes++;
 }
 assert.equal(dupes,3);console.log('PASS CSV 文件名逐张核对，包括三张独立方块 J 闪');
 // 比较原格及游戏版的题字区域。避免边框、角标和插图进入统计。
 const path=require('node:path');
 for(const name of names){
  const group=names.indexOf(name)<43?'军争':'山河图';
  const raw=path.join(dir,'01 截图原格 127×179',group,name+'.png');
  const card=path.join(dir,'02 无点数 135×190','样张-'+name+'.png');
  const sample=path.join(dir,group==='军争'?'03 军争整牌 135×190':'04 山河宝物 135×190');
  const game=path.join(sample,fs.readdirSync(sample).find(f=>f.endsWith('-'+name+'.png')));
  const plain=await sharp(card).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(plain.info.width,135);assert.equal(plain.info.height,190);
  const normal=await sharp(game).removeAlpha().raw().toBuffer();
  let dark=0,ink=0;
  for(let j=8;j<49;j++)for(let i=9;i<26;i++){
   const k=(135*j+i)*3;
   if(plain.data[k+1]<104)dark++;
   if(normal[k+1]<104)ink++;
  }
  assert(dark<8,'样张角标残留 '+name+' '+dark);assert(ink>30,'实体角标缺失 '+name);
  if(!['杀','闪','桃','酒'].includes(name))continue;
  const mass=async f=>{
   const {data,info:{width:w,height:h}}=await sharp(f).removeAlpha().raw().toBuffer({resolveWithObject:true});
   let sum=0;
   for(let y=Math.round(.04*h);y<Math.round(.378*h);y++)for(let x=Math.round(.247*w);x<Math.round(.88*w);x++){
    const k=(y*w+x)*3;
    sum+=Math.max(0,190-(data[k]*.3+data[k+1]*.7));
   }
   return sum/(w*h)
  };
  const ratio=await mass(card)/await mass(raw);
  console.log(name,'相对原格的题字墨量（计入抗锯齿灰度）',ratio.toFixed(3));
  assert(ratio>.94&&ratio<1.06,'字形与原图差异过大 '+name);
 }
 console.log('PASS 45 张样张无角标残留，实战角标可见，杀闪桃酒保留原字重');
})().catch(e=>{console.error(e);process.exitCode=1})