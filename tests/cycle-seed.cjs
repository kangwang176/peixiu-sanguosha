'use strict';
// 仅通过真实页面操作走两个连续周期。无改牌、无引擎注入。
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu/peixiu-offline.html'));
const url=pathToFileURL(file).href+'#map=4&demo=0&seed=1351&layout=reference&hp=4';
(async()=>{
 const b=await chromium.launch({channel:process.env.PEIXIU_BROWSER||'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1366,height:768},offline:true,locale:'zh-CN'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
  const hand=key=>p.locator('#cards button[aria-label^="'+key+'"]');
  const command=c=>p.click('#command button[data-c="'+c+'"]');
  const shoot=async name=>{
   if(process.argv[3])await p.screenshot({path:path.join(process.argv[3],name+'.png')})
  };
  const row=async(expected,stage)=>{
   const tray=p.locator('#cycleTray');
   await tray.waitFor();
   assert.equal(await tray.getAttribute('data-state'),stage);
   assert.deepEqual(await tray.locator('.flow-play').evaluateAll(cards=>cards.map(c=>c.dataset.player+':'+c.dataset.card)),expected)
  };
  if(path.basename(file)==='index.html'){
   await p.goto(pathToFileURL(file).href);
   const play=new URL(await p.locator('#play').getAttribute('href'),p.url());
   assert.match(play.search,/^\?v=[\w.-]+$/);
   assert.equal(play.href,pathToFileURL(path.resolve(path.dirname(file),'peixiu/peixiu-offline.html')).href+play.search);
   await p.click('#practice');
   assert.equal(p.url(),play.href+new URL(url).hash);
  }else await p.goto(url);
  await p.click('#startGame');assert.equal(await p.inputValue('#mselect'),'3');
  await p.click('#sheet [data-c="start"]');
  await hand('♠4 顺手牵羊').click();await command('confirm');
  const counter=['0:顺手牵羊','1:无懈可击'];
  await row(counter,'结算中');
  await p.reload();await p.click('#continueGame');await row(counter,'结算中');
  await command('confirmNoWalk');
  const won=counter.concat('0:无懈可击');
  await row(won,'结算中');assert.match(await p.textContent('#command'),/尽览/);assert.equal(await hand('♣2 仁王盾').count(),1);
  await p.waitForTimeout(700);await shoot('01-无懈连锁');
  await p.click('#undobtn');await row(counter,'结算中');assert.equal(await hand('♣2 仁王盾').count(),0);
  await command('confirmNoWalk');await row(won,'结算中');
  await p.waitForTimeout(1700);
  await command('pass');await row(won,'已结算');
  assert.equal(await hand('♣2 仁王盾').count(),1);
  await hand('♠10 杀').click();await command('confirm');
  await row(['0:杀','1:闪'],'结算中');
  await p.waitForTimeout(1350);
  await p.evaluate(()=>{
   const tray=$('cycleTray');
   const observer=new MutationObserver(()=>{
    if(!tray.isConnected){
     window.trayLifetime=performance.now()-window.trayStart;
     observer.disconnect()
    }else if(tray.dataset.state==='已结算')window.trayStart??=performance.now()
   });
   observer.observe(tray,{attributes:true,attributeFilter:['data-state']});
   observer.observe(tray.parentNode,{childList:true})
  });
  await command('pass');await row(['0:杀','1:闪'],'已结算');
  await shoot('02-杀闪');
  await p.waitForSelector('#cycleTray',{state:'detached',timeout:900});
  const ms=await p.evaluate(()=>window.trayLifetime);
  assert(ms>=240&&ms<780,'读过的牌退场所用毫秒 '+ms);
  console.log('PASS 尽览回答后收起',Math.round(ms),'ms');
  assert.deepEqual(errors,[]);
  console.log('PASS 豫州 1351 · 真实开局、顺手与无懈、刷新、撤回再取仁王盾、下周期仅保留杀闪、自动退场');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
