// 在离线成品中逐张排版，使用独立断网浏览器。node peixiu/src/export-cards.cjs 输出目录
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const out=path.resolve(process.argv[2]||'手牌导出'),html=path.join(__dirname,'../peixiu-offline.html');
async function run(){
 if(fs.existsSync(out))throw Error('请指定一个尚不存在的导出目录');
 await require('./classic-crops.cjs')(out,true);
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:1510,height:1650},deviceScaleFactor:1,offline:true,reducedMotion:'reduce',locale:'zh-CN'});
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push(r.url().slice(0,70))});
  await p.goto(pathToFileURL(html).href);
  await p.addStyleTag({content:`
   body{margin:0;overflow:hidden;background:#181411}
   #proof{position:fixed;inset:0;z-index:99999;background:#181411;display:grid;justify-content:start;align-content:start;
    grid-template-columns:repeat(8,auto);gap:0}
   #proof .card{flex:none;box-shadow:none;margin:0;filter:none;transform:none;border-radius:0}
  `});
  await p.evaluate(async()=>{
   const root=document.createElement('section');root.id='proof';document.body.appendChild(root);
   await Promise.all(['--ink0','--ink1','--ink2','--ink3','--basic-sheet'].map(prop=>{
    const img=new Image();img.src=getComputedStyle(document.documentElement).getPropertyValue(prop).trim().slice(4,-1).replace(/^"|"$/g,'');return img.decode()
   }));
   await document.fonts.ready
  });
  const plans=[['plain','02 无点数 135×190',45,135,190],
   ['game','03 军争整牌 135×190',160,135,190],['extra','04 山河宝物 135×190',2,135,190]];
  for(const [mode,dirname,count,width,height] of plans){
   const folder=path.join(out,dirname);fs.mkdirSync(folder,{recursive:true});
   const size=48;
   for(let base=0;base<count;base+=size){
    const meta=await p.evaluate(({mode,base,size,count})=>{
     const d=galleryDeck();
     const cards=mode==='game'?Junzheng.cards:mode==='extra'?d.slice(43):d;
     const page=cards.slice(base,Math.min(base+size,count));
     const root=document.getElementById('proof');
     root.className=mode;root.style.setProperty('--ch','190px');
     root.innerHTML=page.map(c=>cardView(c,-1)).join('');
     return [...root.children].map((el,i)=>{
      const c=page[i];
      if(mode==='plain')el.dataset.blank='';
      const {x,y,width,height}=el.getBoundingClientRect();
      return {index:c.id+1,name:c.t,printed:el.querySelector('.corner').textContent,expected:String(c.r)+suit[c.s],clip:{x,y,width,height}}
     })
    },{mode,base,size,count});
    assert.equal(meta.length,Math.min(count-base,size));
    for(const m of meta){
     assert.equal(m.printed,m.expected);
     assert.equal(m.clip.width,width);assert.equal(m.clip.height,height);
     const name=(mode==='game'?String(m.index).padStart(3,'0')+'-':mode==='plain'?'样张-':'宝物-')+m.name+'.png';
     const file=path.join(folder,name);
     assert(!fs.existsSync(file));
     const png=await p.screenshot({path:file,clip:m.clip,animations:'disabled'});
     assert.equal(png.readUInt32BE(16),width);assert.equal(png.readUInt32BE(20),height);
    }
   }
   assert.equal(fs.readdirSync(folder).length,count);console.log('PASS',dirname,count,'张')
  }
  fs.copyFileSync(path.join(__dirname,'../Junzheng-160.csv'),path.join(out,'Junzheng-160.csv'));
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
