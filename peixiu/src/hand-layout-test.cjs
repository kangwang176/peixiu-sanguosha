// 离线检查手牌固定大小、可见宽度、选择和极端牌数。可选第二个参数为截图目录。
'use strict';
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const html=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const out=process.argv[3],channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
async function run(){
 const browser=await chromium.launch({channel,headless:true});
 try{
  const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce',locale:'zh-CN',viewport:{width:1366,height:768}});
  const errors=[];
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(html).href+'#map=1&seed=2524&demo=1&layout=reference');
  await page.locator('#startGame').tap();
  await page.locator('[data-c="start"]:visible').first().tap();
  await page.waitForFunction(()=>g.phase==='play'&&!CardArt.busy());
  const tapFirst=()=>page.locator('#cards .card').first().tap({position:{x:16,y:42}});
  const save=()=>page.evaluate(()=>JSON.stringify([g,selected,localStorage.getItem(scriptKey)]));
  const initial=await save();
  for(const [width,height] of [[1366,768],[1920,1080],[1280,720],[1024,768],[390,844],[375,812],[320,568],[844,390],[568,320]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   const stats=await page.evaluate(()=>{
    const tray=document.getElementById('tray'),strip=document.getElementById('cards'),tr=tray.getBoundingClientRect();
    const original=g.hand[0],full=[...original,...g.pile.slice().reverse()];
    const rows=[];
    try{
     for(const n of [0,1,2,4,5,6,7,8,9,10,12,15,20,30,6,1]){
      g.hand[0]=full.slice(0,n);renderHand();tray.scrollLeft=0;
      if(strip.children.length!==Math.max(1,n))throw Error('渲染数量不对');
      if(!n){if(strip.classList.contains('lapped')||strip.classList.contains('dense'))throw Error('空手牌残留');continue}
      const cards=[...strip.children],rect=cards.map(c=>c.getBoundingClientRect());
      const first=rect[0],last=rect.at(-1),step=n===1?first.width:rect[1].left-first.left;
      if(Math.abs(first.left-tr.left-parseFloat(getComputedStyle(tray).paddingLeft))>1)throw Error('手牌没有从装备侧排起 '+innerWidth+'/'+n);
      if(first.left<tr.left-1||first.top<tr.top-1||first.bottom>tr.bottom+1)throw Error('第一张越界 '+innerWidth+'/'+n);
      if(strip.classList.contains('lapped')!==(step<first.width-.01))throw Error('叠放状态异常 '+innerWidth+'/'+n);
      const dense=strip.classList.contains('dense');
      // 窄横屏允许更密的叠放，同时保证六张起手牌无需滚动即可点到。
      const tight=document.documentElement.matches('.mob-land.mob-tight');
      if(step<(tight?25.96:39.96))throw Error('点选区域不够 '+innerWidth+'/'+n);
      if(tight&&n===6&&last.right>tr.right+1)throw Error('六张起手牌未全部露出');
      for(const [i,c] of cards.entries()){
       const label=c.querySelector('.name'),image=c.querySelector('.cardart');
       if(c.dataset.skin==='builtin'&&image){
        if(getComputedStyle(label).writingMode!=='horizontal-tb'||label.getClientRects().length)throw Error('叠牌出现额外题签');
        if(getComputedStyle(image).maskImage!=='none')throw Error('牌面被遮罩');
       }
       // 手动平移到露出区域，验证命中的是本牌，尤其是有重叠的相邻牌。
       tray.scrollLeft=Math.max(0,rect[i].left-tr.left-10);
       const r=c.getBoundingClientRect(),x=r.left+Math.min(step,r.width)/2;
       if(!c.contains(document.elementFromPoint(x,r.top+r.height*.58)))throw Error('点选遮挡 '+innerWidth+'/'+n+'/'+i);
      }
      tray.scrollLeft=tray.scrollWidth;
      if(cards.at(-1).getBoundingClientRect().right>tr.right+1)throw Error('末牌无法滑出');
      rows.push({n,w:first.width,h:first.height,step,overflow:tray.scrollWidth-tray.clientWidth,dense});
     }
    }finally{g.hand[0]=original;renderHand();tray.scrollLeft=0}
    return rows
   });
   const issues=await page.evaluate(()=>{
    const bad=[],crest=document.querySelector('#command .arrange');
    if(document.querySelector('.leftdock [data-c=sort],#sortsuit,#sorttype')||document.querySelectorAll('.world [data-c=sort]').length!==1)bad.push('整理入口重复');
    const end=document.querySelector('#command [data-c=end]');
    const a=crest.getBoundingClientRect(),b=end.getBoundingClientRect();
    if(end.nextElementSibling!==crest||a.left<=b.right||Math.abs(a.bottom-b.bottom)>1||a.right>innerWidth||a.top<0||crest.scrollWidth>crest.clientWidth+1||crest.innerText!=='整理手牌')bad.push('指令位置异常 '+innerWidth);
    for(const item of [...document.querySelectorAll('#command .buttons button:not(:disabled)'),document.querySelector('#brief button')]){
     if(!item){bad.push('控件缺失');continue}
     const r=item.getBoundingClientRect();
     if(r.width&&r.height){
      for(const y of [.1,.5,.9])if(!item.contains(document.elementFromPoint(r.left+r.width*.5,r.top+r.height*y)))bad.push(item.title+' 控件被遮挡 '+innerWidth);
     }else if(item===crest)bad.push('整理按钮不可见');
    }
    return bad
   });
   assert.deepEqual(issues,[]);
   const first=stats[0];
   for(const row of stats){
    assert.equal(row.w,first.w);assert.equal(row.h,first.h);
    assert(Math.abs(row.w-row.h*135/190)<.04);
   }
   if(width===390||width===1366){
    const target=stats.find(r=>r.n===(width===390?6:10));
    assert(target.step<target.w&&!target.dense&&target.overflow<=1);
    assert(Math.abs(target.h-((width===390?102:135.168)*.90))<.1)
   }
   if(width===390)assert(stats.find(r=>r.n===15).overflow>100);
   assert.equal(initial,await save());
   console.log('PASS',channel,width+'×'+height,'0 至 30 张抽测，单牌 '+first.w.toFixed(1)+'×'+first.h.toFixed(1)+'，最小露宽 '+Math.min(...stats.map(row=>row.step)).toFixed(1)+'，无竖排题签，点选、末牌与恢复正常');
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await tapFirst();
  assert(await page.evaluate(()=>selected[0]===g.hand[0][0].id));
  // 等待触控双击窗口结束，检查第二次单击确实取消了选择，没有打出这张牌。
  await page.waitForTimeout(700);
  await tapFirst();assert(await page.evaluate(()=>selected.length===0));
  assert.equal(await page.evaluate(()=>JSON.stringify(g)),JSON.stringify(JSON.parse(initial)[0]));
  console.log('PASS 竖屏 6 张轻叠，点选和取消命中首牌');
  if(out){
   fs.mkdirSync(out,{recursive:true});
   for(const [width,height,n,name] of [[1366,768,6,'桌面6张'],[1366,768,9,'桌面9张'],[1366,768,15,'桌面15张'],[390,844,6,'竖屏6张'],[390,844,15,'手机横滑'],[844,390,8,'横屏8张']]){
    await page.setViewportSize({width,height});
    await page.evaluate(n=>{while(g.hand[0].length<n)g.hand[0].push(g.pile.pop());while(g.hand[0].length>n)g.pile.push(g.hand[0].pop());render();document.getElementById('tray').scrollLeft=0},n);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    await page.locator('#tray').screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
    if(n===9)await page.screenshot({path:path.join(out,'牌桌.png')})
   }
  }
  for(const [width,height] of [[1366,768],[390,844],[844,390]]){
   await page.setViewportSize({width,height});
   const before=await page.evaluate(()=>[sortMode,g.hand[0].map(c=>c.id).sort()]);
   await page.locator('#command .arrange').tap();
   assert.notEqual(await page.evaluate(()=>sortMode),before[0]);
   await page.keyboard.press('s');
   assert.deepEqual(await page.evaluate(()=>[sortMode,g.hand[0].map(c=>c.id).sort()]),before);
  }
  console.log('PASS 桌面、横屏和竖屏整理手牌位于结束右侧，点按与 S 键切换且牌张守恒，完整战报无遮挡');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
