// node peixiu/src/interaction-test.cjs [HTML 路径]。需要 Playwright 和本机 Chrome 或 Edge。
// 在独立、断网的浏览器上下文中运行。仅广陵、15 张手牌使用定向场景，所有实体仍取自同一副牌。
'use strict';
const {enterGame,reloadGame}=require('./browser-test.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const url=pathToFileURL(file).href;

async function run(browser){
 const ctx=await browser.newContext({offline:true,hasTouch:true,locale:'zh-CN',viewport:{width:1366,height:768},acceptDownloads:true});
 const page=await ctx.newPage(),errors=[];
 page.setDefaultTimeout(6500);
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('request',r=>{if(!/^(blob|data):/.test(r.url())&&r.url().split('#')[0]!==url)errors.push(r.url().slice(0,200))});
 const cmd=name=>page.locator('button[data-c="'+name+'"]').first();
 const card=id=>page.locator('#cards [data-i="'+id+'"]');
 const close=()=>page.locator('#sheet [data-c=close]').click();
 const phase=expected=>page.waitForFunction(s=>g.phase===s&&Junzheng.valid(g),expected);
 async function deal(seed,demo=false,layout='reference'){
  // 跨页新开，避免相同种子续读上次已处理的响应。
  await page.goto('about:blank');
  await page.goto(url+'#map=1&seed='+seed+'&demo='+Number(demo)+'&layout='+layout);
  await enterGame(page);
  await page.waitForFunction(()=>!CardArt.busy());
  await cmd('new').click();await cmd('replay').click();
  await phase('play');
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
 }
 async function size(width,height){
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>{
   const style=document.documentElement.style;
   return style.getPropertyValue('--vh')===h+'px'&&style.getPropertyValue('--vw')===w+'px';
  },[width,height]);
 }
 try{
  await deal(2524,true,'compact');
  await cmd('maps').click();
  await page.locator('#sheet [data-c=study]').click();
  await page.locator('#sheet [data-c=study-map][data-i="8"]').click();
  await cmd('study-open').click();
  assert.equal(await page.locator('#mselect').inputValue(),'8');
  assert.equal(await page.locator('#lselect').inputValue(),'reference');
  await cmd('start').click();
  assert.equal(await page.evaluate(()=>g.reference&&g.start===8),true);
  console.log('PASS 推演指定州开局与参考图布局');

  for(const walk of [true,false]){
   await deal(187);
   await page.locator('#walk').uncheck();
   await card(24).click();await cmd('confirm').click();await phase('counter');
   assert.equal(await page.evaluate(()=>g.hand[0].find(c=>c.id===selected[0]).t),'无懈可击');
   // 让按钮与复选框相反，检验按钮语义是否落实。第一次还会在响应中刷新读档。
   if(walk){await page.locator('#walk').uncheck();await reloadGame(page);await phase('counter')}
   assert.equal(await page.locator('#walk').isChecked(),!walk);
   await cmd(walk?'confirm':'confirmNoWalk').click();
   await phase('play');
   assert.equal(await page.evaluate(()=>g.steps),Number(walk));
  }
  console.log('PASS 无懈反制、响应读档及走图与不走图的明确选择');

  await deal(2524,true);
  const beforeStudy=await page.evaluate(()=>JSON.stringify(g));
  await page.locator('#atlas [data-c=study-at][data-pos="8"]').click();
  assert.equal(await page.locator('.study-cell.current').getAttribute('data-pos'),'8');
  assert.equal((await page.locator('.study-moves').innerText()).replace(/[^♦♣♥♠]/g,''),'♣♠♥♦♠♦');
  await page.locator('#sheet [data-c=close]').first().click();
  assert.equal(await page.evaluate(()=>JSON.stringify(g)),beforeStudy,'点击空白路格推演不得移动实战棋子或改变对局');
  console.log('PASS 并州第 8 格直接推演与实战隔离');
  const crossbow=page.locator('#cards .card[aria-label^="♦A 诸葛连弩"]');
  await crossbow.dblclick();
  await phase('jinlan');
  assert.equal(await page.evaluate(()=>g.played),1);
  await cmd('pass').click();
  // 连弩留在武器栏，另出一张顺手牵羊检查弃牌区的只读提示。
  await page.locator('#cards .card[aria-label*="顺手牵羊"]').first().dblclick();
  await phase('play');
  assert.equal(await page.evaluate(()=>g.played),2);
  const readOnly=async selector=>{
   const tips=await page.locator(selector).evaluateAll(list=>list.map(el=>el.title));
   assert.ok(tips.length&&tips.every(t=>t&&!/单击|双击|上拖/.test(t)),'只读预览不应提示出牌');
  };
  await page.waitForSelector('#cycleTray',{state:'detached'});
  await readOnly('#played .card');
  const history=await page.locator('#played .shownCard').first().elementHandle();
  assert.match(await history.getAttribute('data-face'),/顺手牵羊/);
  await page.locator('#cards .card').first().hover();
  assert.equal(await history.evaluate(element=>element.isConnected),true,'悬停预览不得重建历史牌');
  await history.dispose();
  await cmd('bin').click();
  await page.locator('[data-lookup]').first().click();await readOnly('.cat-preview .card');await close();
  await cmd('skins').click();await cmd('gallery').click();
  assert.equal(await page.locator('.skin-gallery .card').count(),45);
  assert.deepEqual((await page.locator('.skin-gallery .card.treasure .name').allTextContents()).sort(),
    ['螭纹玉佩','虚妄之冕'].sort());
  await readOnly('.skin-gallery .card');
  assert.equal(await page.locator('.skin-gallery .card').first().evaluate(el=>getComputedStyle(el).touchAction),'auto');
  await close();
  await deal(5);
  await page.locator('#walk').uncheck();await card(23).click();await cmd('confirm').click();
  await cmd('pair').click();await card(134).click();await card(74).click();await cmd('confirm').click();
  await phase('play');
  assert.equal(await page.locator('#cycleTray .virtual').count(),1);
  assert.equal(await page.locator('#cycleTray .virtual .name').count(),0);
  await page.waitForSelector('#cycleTray',{state:'detached'});
  assert.equal(await page.locator('#played .virtual').count(),0);
  assert.deepEqual(await page.locator('#played .shownCard').evaluateAll(els=>els.map(el=>+el.dataset.id)),await page.evaluate(()=>g.bin.slice(-4).map(c=>c.id)));
  console.log('PASS 双击一次出牌、桌面与图鉴只读预览、丈八虚拟牌不重字');

  await deal(2524,true);
  // 广陵改为获得时发动。仅指定候选城技，弃牌、选技与两张转化牌均走真实界面。
  await page.evaluate(()=>{g.pool=[{name:'广陵',key:'广陵'}];render()});
  await cmd('end').click();await phase('discard');
  await cmd('auto').click();await cmd('confirm').click();await phase('choice');
  await page.locator('#sheet [data-c=choose]').filter({hasText:'广陵'}).click();
  await phase('skillpick');
  const costs=await page.evaluate(()=>g.hand[0].filter(c=>c.t!=='无懈可击').slice(0,2).map(c=>c.id));
  assert.equal(costs.length,2);
  for(const id of costs)await card(id).click();
  await cmd('confirm').click();await phase('harvest');
  assert.equal(await page.evaluate(()=>D.harvestBase(g)),2);
  assert.deepEqual(await page.evaluate(()=>g.table.slice(0,2).map(c=>c.id)),costs);
  const reveal=await page.evaluate(()=>g.table.slice(2).map(c=>D.fmt(c)));
  assert.equal(reveal.length,2);
  assert.deepEqual(await page.locator('#sheet [data-c=choose] b').allTextContents(),reveal);
  await cmd('choose').click();
  assert.equal(await page.evaluate(()=>Junzheng.valid(g)),true);
  console.log('PASS 广陵转化五谷仅展示两张明牌');

  await deal(2524,true);
  await cmd('skins').click();
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('[data-skin-action=export]').click()]);
  assert.match(await page.locator('#skin-status').innerText(),/已请求保存/);
  const stream=await download.createReadStream(),chunks=[];
  for await(const chunk of stream)chunks.push(chunk);
  const html=Buffer.concat(chunks).toString('utf8');
  for(const meta of ['apple-mobile-web-app-capable','mobile-web-app-capable'])assert.ok(html.includes('<meta name="'+meta+'" content="yes">'));
  for(const rel of ['icon','apple-touch-icon'])assert.match(html,new RegExp('<link rel="'+rel+'"[^>]+href="data:image/png;base64,'));
  await page.evaluate(()=>{
   const original=HTMLAnchorElement.prototype.click;
   try{HTMLAnchorElement.prototype.click=()=>{throw Error('模拟下载失败')};CustomArt.download()}
   finally{HTMLAnchorElement.prototype.click=original}
  });
  assert.match(await page.locator('#skin-status').innerText(),/导出失败/);
  await close();
  console.log('PASS 导出保留离线图标与移动端元数据，卡面入口反馈成功和失败');

  for(const [w,h] of [[320,568],[375,667],[390,844],[568,320],[844,390],[1366,768],[1600,620],[1920,1080]]){
   await size(w,h);
   const issues=await page.evaluate(()=>{
    const problems=[];
    for(const b of document.querySelectorAll('nav button,#command button,#walk,.mapfooter button,#supply button,#skills button,.maphead button')){
     const r=b.getBoundingClientRect();
     if(!r.width||!r.height)continue;
     const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     if(!top||!b.contains(top)||r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1)problems.push(b.id||b.dataset.c);
    }
    return problems;
   });
   assert.deepEqual(issues,[],w+'×'+h+' 控件越界或被遮挡');
  }
  console.log('PASS 8 个横竖屏尺寸的常用控件边界与遮挡检查');

  await size(375,667);
  const cdp=await ctx.newCDPSession(page);
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:1}]});
  // 窄屏选择手牌后仍可查看武将，关闭弹窗不应改变选牌状态。
  await crossbow.tap({position:{x:14,y:32}});
  const bubble=page.locator('#cardtip.show');
  assert.equal(await bubble.locator('strong').innerText(),'诸葛连弩');
  await cmd('prompt-info').tap();
  assert.equal(await bubble.count(),0);
  assert.equal(await page.locator('.prompt-detail .card .name').textContent(),'诸葛连弩');
  assert.match(await page.locator('.prompt-path').innerText(),/第\s*24\s*格\s*→\s*第\s*14\s*格[\s\S]*雁门/);
  await page.locator('#sheet .buttons [data-c=close]').tap();
  assert.equal(await crossbow.getAttribute('aria-pressed'),'true');
  await page.locator('#mine .portrait').tap();
  assert.equal(await bubble.count(),0);
  assert.deepEqual(await page.locator('#sheet .skillbox b').allTextContents(),['茂著','尽览','采风']);
  await page.locator('#sheet .voicelist summary').tap();
  assert.equal(await page.locator('#sheet .voicelist[open] p:visible').count(),4);
  await page.locator('#sheet [data-c=close]').first().tap();
  assert.equal(await crossbow.getAttribute('aria-pressed'),'true');
  assert.equal(await bubble.locator('strong').innerText(),'诸葛连弩');
  await crossbow.tap({position:{x:14,y:32}});
  assert.equal(await bubble.count(),0);
  assert.deepEqual(await page.evaluate(()=>[g.phase,g.played,selected.length]),['play',0,0]);
  console.log('PASS 触屏选牌提示、武将技能与台词、弹窗关闭后恢复选牌');
  const rect=await crossbow.boundingBox();
  const x=rect.x+18,y=rect.y+rect.height/2;
  await touch('touchStart',x,y);
  await touch('touchMove',x,rect.y-75);
  await page.locator('.drop-ready').waitFor();
  await touch('touchCancel');
  await page.locator('.drop-ready').waitFor({state:'detached'});
  assert.deepEqual(await page.evaluate(()=>[g.phase,g.played,selected.length]),['play',0,0]);
  await touch('touchStart',x,y);
  await touch('touchMove',x,rect.y-75);
  await page.locator('.drop-ready').waitFor();
  await touch('touchEnd');
  await phase('jinlan');
  await cmd('pass').click();
  await page.evaluate(()=>{
   while(g.hand[0].length<15)g.hand[0].push(g.pile.pop());
   render();
  });
  const before=await page.evaluate(()=>JSON.stringify(g));
  const tray=await page.locator('#tray').boundingBox();
  const cy=tray.y+tray.height/2;
  await touch('touchStart',330,cy);
  for(const x of [300,260,200,140,80,20])await touch('touchMove',x,cy);
  await touch('touchEnd');
  await page.waitForFunction(()=>document.getElementById('tray').scrollLeft>100);
  assert.equal(await page.evaluate(()=>Junzheng.valid(g)),true);
  assert.equal(await page.evaluate(()=>JSON.stringify(g)),before);
  assert.equal(await page.evaluate(()=>selected.length),0);
  console.log('PASS 真实触控事件模拟，取消拖牌不出牌、上拖出牌和 15 张手牌横滑');
  assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
(async()=>{
 const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
 const browser=await chromium.launch({channel,headless:true});
 try{console.log(channel,browser.version(),'· file:// 断网交互检查');await run(browser)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
