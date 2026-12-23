// node peixiu/src/card-flow-test.cjs [本地 HTML] [截图目录]
// 断网、独立浏览器上下文。按牌名从本局 160 张牌中布置场景，实际点击走完整交互。
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {enterGame}=require('./browser-test.cjs');
const html=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const shots=process.argv[3];
async function run(browser){
 const p=await browser.newPage({viewport:{width:1366,height:768},offline:true,reducedMotion:'no-preference'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(6000);
 await p.goto(pathToFileURL(html).href+'#seed=2524&map=1&demo=1&layout=reference');
 await enterGame(p);
 const shot=async name=>{if(shots)await p.screenshot({path:path.join(shots,name+'.png')})};
 const cmd=k=>p.locator('button[data-c="'+k+'"]:visible').first().click();
 async function deal(hand,foe=['闪','桃'],equip=false){
  await p.evaluate(({hand,foe,equip})=>{
   newGame({...initialSpec(),seed:2524,demo:true,start:0,layout:'reference'});
   const cards=[...g.hand.flat(),...g.pile];
   const take=t=>{const i=cards.findIndex(c=>c.t===t);if(i<0)throw Error(t);return cards.splice(i,1)[0]};
   g.hand=[hand.map(take),foe.map(take)];
   if(equip)g.equip[1].武器=take('诸葛连弩');
   g.pile=cards;walkAsk=false;plan=false;
   if(!Junzheng.valid(g))throw Error('场景布牌不完整');
   render();save()
  },{hand,foe,equip});
 }
 async function use(idx,after){
  await p.locator('#cards button').nth(idx).click();await cmd('confirm');if(after)await cmd(after);
  assert(await p.evaluate(()=>Junzheng.valid(g)))
 }
 const settle=()=>p.waitForFunction(()=>!document.querySelector('.flow-stage>*'));
 const centre=()=>p.locator('.flow-play').evaluateAll(list=>list.map(el=>el.dataset.card));
 const record=()=>p.evaluate(()=>JSON.stringify(g));
 const verify=async()=>assert.deepEqual(errors,[]);
 await deal(['闪','顺手牵羊','铁索连环','酒','过河拆桥','桃']);
 await use(2,'linkBoth');await verify();
 assert.deepEqual(await centre(),['铁索连环']);
 const link=await p.evaluate(()=>{
  const count=s=>document.querySelectorAll(s).length;
  const el=document.querySelector('.flow-play'),a=el.getAnimations()[0];
  const {duration,delay}=a.effect.getTiming();
  const box=logicalRect($('cycleTray').getBoundingClientRect());
  const atlas=logicalRect($('atlas').getBoundingClientRect());
  return [count('.flow-ring'),count('.flow-link'),count('.flow-chain'),duration,delay,
   box.bottom<=atlas.top&&box.right<=logicalRect($('theirs').getBoundingClientRect()).left,
   [...$('cards').children].some(el=>el.getAnimations().some(a=>a.effect.getKeyframes()[0].translate))]
 });
 assert.deepEqual(link,[2,2,1,213,91,true,true]);
 if(shots){
  await p.mouse.move(3,3);
  for(const [time,name] of [[168,'目标与飞牌'],[438,'铁索连环']]){
   await p.evaluate(time=>{
    for(const a of $('foeshow').getAnimations({subtree:true})){a.pause();a.currentTime=time}
   },time);
   await shot(name)
  }
  await p.evaluate(()=>{for(const a of $('foeshow').getAnimations({subtree:true}))a.play()})
 }
 const saved=await record();
 await settle();assert.equal(await record(),saved);
 console.log('PASS 目标红框与金线、铁索落桌、余牌补位，动画结束不改变对局');
 await deal(['无中生有','八卦阵','杀','闪']);
 await use(0);assert.equal(await p.locator('.flow-deal').count(),2);
 assert.deepEqual(await centre(),['无中生有']);
 await settle();
 await use(0);assert.equal(await p.locator('.flow-equip').count(),1);
 assert.equal(await p.locator('#handstat .slot.filled b').textContent(),'八卦阵');
 await settle();
 await use(0);assert.deepEqual(await centre(),['杀','闪']);
 await p.waitForTimeout(680);await shot('响应并排');
 await settle();await verify();
 console.log('PASS 无中生有净增一张时两张牌入手，装备入栏，杀、闪依次并排');
 await deal(['过河拆桥','顺手牵羊','杀'],['闪','酒'],true);
 await use(0);await p.locator('#sheet button[data-c=choose]:not([data-i="-1"])').first().click();
 assert.deepEqual(await centre(),['过河拆桥','诸葛连弩']);
 await settle();
 await use(0);
 assert.equal(await p.locator('.flow-deal').count(),1);
 await settle();await verify();
 console.log('PASS 过拆公开装备与原锦囊并排，顺手获得的牌移入右端');
 await deal(['五谷丰登','酒','闪']);
 await use(0);await p.locator('#sheet button[data-c=choose]').first().click();
 assert.equal(await p.locator('.flow-deal').count(),1);
 assert.equal(await p.locator('.flow-harvest').count(),1);
 assert.equal(await p.locator('.flow-draw').count(),0);
 await settle();await verify();
 console.log('PASS 五谷两张明牌分别飞到两位角色，无重复摸牌背面');
 await deal(['桃','铁索连环','酒','闪','杀','闪']);
 await cmd('exchange');await p.locator('#cards button').nth(1).click();await cmd('confirm');
 assert.deepEqual(await centre(),[]);assert.match(await p.locator('#played .shownCard').last().getAttribute('data-face'),/铁索连环/);assert.equal(await p.locator('.flow-deal').count(),1);
 await settle();await verify();
 await p.emulateMedia({reducedMotion:'reduce'});
 await deal(['酒','闪']);await use(0);assert.equal(await p.locator('.flow-stage>*').count(),0);
 await p.emulateMedia({reducedMotion:'no-preference'});
 await deal(['酒','闪']);await p.evaluate(()=>document.documentElement.classList.add('quiet-fx'));
 await use(0);assert.equal(await p.locator('.flow-stage>*').count(),0);
 await p.evaluate(()=>document.documentElement.classList.remove('quiet-fx'));
 console.log('PASS 采风等量换牌、系统减少动态效果、雅阁关闭动效');
 for(const [width,height,mode] of [[390,844,''],[844,390,''],[390,844,'landscape'],[844,390,'portrait']]){
  await p.setViewportSize({width,height});
  await p.evaluate(m=>{screenChoice=m;refreshScreen()},mode);
  await deal(['杀','酒','闪']);
  await use(0);
  await p.waitForTimeout(680);await shot('出牌'+width+'-'+height+mode);
  const result=await p.evaluate(()=>{
   const a=logicalRect($('tabletop').getBoundingClientRect());
   return [...document.querySelectorAll('.flow-play')].map(el=>{
    const r=logicalRect(el.getBoundingClientRect());
    const clear=[...document.querySelectorAll('#atlas .tile:not(.rock)')].every(t=>{
     const b=logicalRect(t.getBoundingClientRect());
     return r.left>=b.right||r.right<=b.left||r.top>=b.bottom||r.bottom<=b.top
    });
    return clear&&r.left>=a.left&&r.right<=a.right&&r.top>=a.top&&r.bottom<=a.bottom
   })
  });
  assert.deepEqual(result,[true,true],JSON.stringify([width,height,mode]));
 }
 await p.evaluate(()=>{screenChoice='';refreshScreen();newGame({seed:2524,start:0,demo:true,layout:'reference'})});
 assert.equal(await p.locator('.flow-stage>*').count(),0);
 await verify();console.log('PASS 手机竖屏、横屏、两种方向旋转和重开清场');
}
(async()=>{const browser=await chromium.launch({headless:true,channel:process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome'});
 try{await run(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

