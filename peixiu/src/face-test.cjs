// 离线牌图、角标和图鉴回归。测试窗口使用独立临时配置。
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const immutable=fs.readFileSync(file,'utf8'),url=pathToFileURL(file).href;
const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
const src=['classic0.png','classic1.png','classic2.png','classic3.png','sheet0.png'];
const uploads=['2bc5d4e6dadf62d4cc319c8ca4b26ab32cd155ea97aef1fe6fbc4641479e290b','ea7e091563ba40ecdb09fa0551dc12588acc2749a319de88738e6dd4014501b3','f9298ec9f7e57063790d65ec1a3e0511bc5ab1fa6c89a328bdda458dbff5d689'];
for(const [i,name] of src.entries()){
 const key=i===4?'basic-sheet':'ink'+i,packed=immutable.includes('--'+key+':url(data:image/webp;');
 const b=fs.readFileSync(packed?path.join(__dirname,'skin-data',key+'.webp'):path.join(__dirname,'ink',name));
 if(i<3)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'ink','sheet'+i+'.png'))).digest('hex'),uploads[i]);
 assert(immutable.includes((i===4?'--basic-sheet':'--ink'+i)+':url(data:image/'+(packed?'webp':name.split('.')[1])+';base64,'+b.toString('base64')+')'));
}
console.log('PASS 三张上传旧图逐文件 SHA-256 匹配，五张当前图集均原样内嵌');
async function run(){
 const b=await chromium.launch({channel,headless:true});
 const errors=[];
 try{
  const p=await b.newPage({offline:true,reducedMotion:'reduce',locale:'zh-CN',hasTouch:true,viewport:{width:1920,height:1080}});
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push(r.url().slice(0,100))});
  const tap=async s=>p.locator(s+':visible').first().tap();
  const act=k=>tap('[data-c="'+k+'"]');
  const dims=async selector=>{
   const rows=await p.locator(selector).evaluateAll(nodes=>nodes.map(n=>{
    const s=getComputedStyle(n);
    return [parseFloat(s.width),parseFloat(s.height)]
   }));
   assert(rows.length);
   for(const [w,h] of rows)assert(h>0&&Math.abs(w-h*135/190)<.04,selector+' 比例 '+w+'x'+h);
  };
  await p.goto(url+'#map=1&seed=2524&demo=1&layout=reference');
  await tap('#startGame');await act('start');await p.waitForFunction(()=>g.phase==='play');
  const env=()=>p.evaluate(()=>JSON.stringify([g,roundHistory,selected,plan,walkAsk,localStorage.getItem(scriptKey)]));
  const first=await env();
  const actual=await p.evaluate(()=>{
   const all=[...Junzheng.cards,...Object.values(Junzheng.extras)];
   const div=document.createElement('div');
   div.innerHTML=all.map(c=>cardView(c,-1)).join('');
   const seen=new Set();
   return [all.length,[...div.children].every((el,i)=>{
    const c=all[i],a=el.querySelector('.cardart'),k=texNames.indexOf(c.t);
    const bg=a.style.backgroundImage,pos=a.style.backgroundPosition;
    seen.add(bg+pos);
    return bg==='var(--ink'+Math.floor(k/16)+')'&&
      Math.abs(parseFloat(a.style.backgroundPositionX)-100*(k%4)/3)<.01&&
      Math.abs(parseFloat(a.style.backgroundPositionY)-100*Math.floor(k%16/4)/3)<.01&&
      el.querySelector('.name').textContent===c.t&&el.querySelector('.corner').textContent===String(c.r)+suit[c.s]
   }),seen.size]
  });
  assert.deepEqual(actual,[162,true,45]);
  console.log('PASS 160 张实体及 2 件宝物逐张核对名称、点数、花色与图集坐标，45 幅独立牌面');
  for(const [width,height] of [[1920,1080],[1366,768],[390,844],[320,568],[844,390],[568,320]]){
   await p.setViewportSize({width,height});await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
   await dims('#cards .card');
   if(await p.locator('[data-c=skins]:visible').count()===0){
    const face=p.locator('#mine .portrait:visible').first(),box=await face.boundingBox();
    // In the smallest portrait layout the skin picker overlaps the centre.
    await face.tap({position:{x:box.width*.5,y:box.height*.75}});
   }
   await act('skins');await act('gallery');await dims('.skin-gallery .card');
   assert.equal(await p.locator('.gallery-item').count(),45);
   await tap('.gallery-item[data-i="33"]');
   for(const [name,action] of [['仁王盾','enlargeNext'],['藤甲','enlargeNext'],['白银狮子','back']]){
    await dims('.art-reader .card');
    assert.equal(await p.locator('.reader-meta h3').innerText(),name);
    const ok=await p.evaluate(()=>{const el=document.querySelector('.art-reader .card'),r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});
    assert(ok,'卡面被遮挡 '+width+' '+name);
    if(action==='back')await act('gallery');else await tap('.reader-nav button:last-child')
   }
   await tap('.gallery-item[data-i="0"]');await tap('.reader-nav button:first-child');
   assert.equal(await p.locator('.reader-meta h3').innerText(),'螭纹玉佩');
   await tap('#sheet .sheethead [data-c=close]');assert.equal(await env(),first);
   console.log('PASS',channel,width+'×'+height,'手牌、图鉴和放大图保持 135∶190，翻页返回及循环浏览不改牌局和存档');
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
