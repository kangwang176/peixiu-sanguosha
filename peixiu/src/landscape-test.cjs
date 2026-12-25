// node peixiu/src/landscape-test.cjs [离线 HTML] [截图目录]
// 使用独立离线触屏环境，原生横屏和竖持时的网页横屏分别测量。
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const html=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const shots=process.argv[3];
const sizes=[[568,295],[568,320],[640,360],[667,375],[740,320],[812,375],[844,390],[896,414],[932,430],[960,480]];
function check(gallery){
 const issues=[],q=s=>document.querySelector(s),rc=e=>logicalRect(e.getBoundingClientRect());
 const within=(el,button=false)=>{
  if(!el){issues.push('缺少控件');return}
  const r=el.getBoundingClientRect(),name=el.dataset.c||el.id||el.className;
  if(!r.width||r.x<-.6||r.y<-.6||r.right>innerWidth+.6||r.bottom>innerHeight+.6)issues.push(name+' 越界');
  if(button&&!el.disabled&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(name+' 被挡住')
 };
 function apart(x,y){
  const a=rc(q(x)),b=rc(q(y));
  if(Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1)issues.push(x+' 压住 '+y)
 }
 if(gallery){
  for(const s of ['.gal-stage-wrap','.gal-panel','.gal-actions','#sheet .sheethead'])within(q(s));
  for(const b of document.querySelectorAll('.gal-tab,.gal-actions button,.gal-custom-btn,#sheet .sheethead button'))within(b,true);
  const r=rc(q('.gal-stage-wrap'));
  if(Math.abs(r.width/r.height-16/9)>.005)issues.push('鉴赏阁变形');
  if(sheet.scrollWidth>sheet.clientWidth+1||sheet.scrollHeight>sheet.clientHeight+1)issues.push('鉴赏阁外层溢出');
  apart('.gal-stage-wrap','.gal-panel');
  return issues
 }
 for(const el of document.querySelectorAll('#command button,header nav button,.tabletools button,.mapfooter button,.maphead button,#supply button,#skills button,.skin-shirt,.portrait')){
  if(el.getClientRects().length)within(el,true)
 }
 for(const [a,b] of [['.skin-shirt','#mine .portrait'],['.skin-shirt','#skills .skillset'],['.skin-shirt','#handinfo'],['#supply','.mapfooter .check'],['.maphead','#command .message'],['#atlas','#command .message'],['.tabletools','#theirs .portrait'],['#theirs .portrait','.desk'],['#tray','#skills']])apart(a,b);
 const a=rc(q('#mine .portrait')),b=rc(q('#theirs .portrait')),cv=q('#mine .live-skin-canvas');
 if(!cv||Math.abs(cv.width/cv.height-cv.clientWidth/cv.clientHeight)>.012)issues.push('画布与武将框比例不符');
 if(Math.abs(a.height-b.height)>.75||Math.abs(a.width-b.width)>.75)issues.push('武将框尺寸不一');
 if(rc(q('#command .buttons button')).height<26)issues.push('触摸按钮高度不足');
 const cards=[...document.querySelectorAll('#cards .card')],tray=rc(q('#tray'));
 if(cards.some(e=>rc(e).height<(document.documentElement.classList.contains('mob-tight')?75:82)||rc(e).bottom>tray.bottom+1||rc(e).top<tray.top-1))issues.push('手牌缩小或裁切');
 if(rc(cards.at(-1)).right>tray.right+1)issues.push('起手末牌被截断');
 return issues
}
async function run(){
 const browser=await chromium.launch({channel:process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome',headless:true});
 try{
  const p=await browser.newPage({isMobile:true,hasTouch:true,offline:true,deviceScaleFactor:1,viewport:{width:844,height:390}});
  const errors=[],failures=[];
  p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>Object.defineProperty(Element.prototype,'requestFullscreen',{configurable:true,value:()=>Promise.reject(new Error('无原生锁屏'))}));
  const tap=s=>p.locator(s).first().tap();
  const photo=async name=>{if(shots)await p.screenshot({path:path.join(shots,name+'.png')})};
  const audit=async(gallery=false)=>{
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    // 布局依赖方向事件以及手牌间距的 160ms 过渡。先等逻辑视口同步，再检查可触摸区域。
    await p.waitForFunction(([w,h])=>{
     const css=document.documentElement.style;
     return css.getPropertyValue('--vw')===w+'px'&&css.getPropertyValue('--vh')===h+'px'
    },[width,height]);
    await p.evaluate(async()=>{await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
     await Promise.allSettled(document.getAnimations().filter(a=>a.transitionProperty==='margin-left').map(a=>a.finished))});
    const issues=await p.evaluate(check,gallery);
    for(const msg of issues)failures.push([width,height,gallery?'鉴赏阁':'对局',msg]);
    if(width===844||width===568&&height===320)await photo((gallery?'鉴赏阁':'横屏')+width)
   }
   await p.setViewportSize({width:844,height:390})
  };
  await p.goto(pathToFileURL(html).href+'#seed=2524&map=1&demo=1&layout=reference');
  // 该套用例覆盖传说动皮的横屏骨骼，显式选装，避免依赖新玩家的默认皮肤。
  await p.evaluate(()=>Court.setHeroSkin('xingyu'));
  await p.waitForFunction(()=>Court.heroSkin==='xingyu'&&LiveSkin.ready().rig);
  await tap('#startGame');await tap('#sheet [data-c=start]');
  // 双轴开卷时地图控件暂时不接收点击。等真实开卷结束再测可触范围。
  await p.waitForFunction(()=>g.phase==='play'&&!CardArt.busy()&&!document.getElementById('atlas').hasAttribute('data-unroll'));
  const state=()=>p.evaluate(()=>JSON.stringify([g,selected,localStorage.getItem(scriptKey)]));
  const before=await state();
  await audit();
  // 两侧留出刘海区域，底部留出手势区域。在最窄视口上验证每张起手牌的实际命中区域。
  await p.setViewportSize({width:568,height:320});
  await p.evaluate(()=>{const s=document.documentElement.style;s.setProperty('--safeL','44px');s.setProperty('--safeR','44px');s.setProperty('--safeB','21px');refreshScreen()});
  await p.waitForTimeout(600);
  failures.push(...await p.evaluate(check,false));
  const taps=await p.evaluate(()=>{
   const cards=Array.from(document.querySelectorAll('#cards .card'));
   return cards.length===6&&cards.every((el,i)=>{
    const r=el.getBoundingClientRect(),end=cards[i+1]?.getBoundingClientRect().left||r.right;
    return end-r.left>=25.95&&el.contains(document.elementFromPoint((r.left+end)/2,r.top+r.height*.65))
   })
  });
  assert(taps,'安全区内必须能分别点取六张起手牌');
  await photo('横屏安全区');
  await p.evaluate(()=>{const s=document.documentElement.style;for(const k of ['--safeL','--safeR','--safeB'])s.removeProperty(k);refreshScreen()});
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(440);
  await tap('#mine .skin-shirt');await p.waitForTimeout(750);await audit(true);
  await tap('[data-gal-tab=default]');await tap('[data-gal-equip]');
  assert.equal(await p.evaluate(()=>Court.heroSkin),'default');
  await tap('[data-gal-tab=xingyu]');await tap('[data-gal-equip]');
  await tap('.gal-actions [data-c=close]');
  assert.equal(await state(),before);
  await p.setViewportSize({width:390,height:844});
  await tap('#fsbtn');await tap('[data-c=screen-landscape]');
  await p.waitForSelector('html.turn-right');await p.waitForTimeout(400);
  failures.push(...await p.evaluate(check,false));
  await tap('#mine .skin-shirt');await p.waitForTimeout(370);
  failures.push(...await p.evaluate(check,true));
  await tap('.gal-actions [data-c=close]');
  assert.equal(await state(),before);
  await tap('#cards .card[aria-label^="♦A 诸葛连弩"]');await p.waitForTimeout(260);
  assert.equal(await p.locator('#cards .sel').count(),1);
  await tap('[data-c=confirm]');await p.waitForFunction(()=>g.phase==='jinlan');
  const checkpoint=await state();
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(360);
  assert.equal(await state(),checkpoint);
  await p.reload();await tap('#continueGame');
  await p.waitForFunction(()=>g.phase==='jinlan'&&Court.heroSkin==='xingyu');
  assert.equal(await state(),checkpoint);
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
  console.log('PASS '+sizes.length+' 种手机横屏对局及鉴赏阁，480px 可用宽度下六张起手牌命中，武将比例、操作区、手牌尺寸、换肤、网页旋转、触屏出牌、尽览断点恢复')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
