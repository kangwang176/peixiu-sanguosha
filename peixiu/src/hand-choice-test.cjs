// 断网检查真实牌堆下的选牌、目标区域、转化和减弱动效。
// node peixiu/src/hand-choice-test.cjs [HTML] [可选截图目录]
'use strict';
const {chromium}=require('playwright'),{enterGame,reloadGame}=require('./browser-test.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const html=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
async function run(){
 const b=await chromium.launch({channel:process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome',headless:true});
 try{
  const page=await b.newPage({offline:true,hasTouch:true,viewport:{width:1366,height:768}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5500);
  const shot=async(name,selector)=>{if(process.argv[3])await page.locator(selector).screenshot({path:path.join(process.argv[3],name+'.png')})};
  const button=cmd=>page.locator('#command [data-c='+cmd+']');
  await page.goto(pathToFileURL(html).href+'#map=1&seed=2524&demo=1&layout=reference');
  await enterGame(page);
  async function deal(me,enemy,equipment=[],judge=[]){
   await page.evaluate(([my,foe,gear,jdg])=>{
    if(sheet.open)sheet.close();
    g=makeGame({seed:67,demo:false,start:0});
    const pool=[...g.pile,...g.hand.flat()];
    const take=name=>{
     const i=pool.findIndex(c=>c.t===name||c.s+c.t===name);
     if(i<0)throw Error('缺少 '+name);
     return pool.splice(i,1)[0]
    };
    g.hand=[my.map(take),foe.map(take)];g.equip[1]=Object.fromEntries(gear.map(take).map(c=>[c.kind,c]));g.judge[1]=jdg.map(take);
    g.pile=pool;
    if(!Junzheng.valid(g))throw Error('牌堆无效');
    resetUI();plan=false;render();save()
   },[me,enemy,equipment,judge])
  }
  const first=page.locator('#cards .card').first();
  const playFirst=async()=>{await first.click();await button('confirm').click()};
  const heads=()=>page.locator('.choose-zone span').allTextContents();
  const hands=['闪','桃','杀','决斗','无中生有','酒','过河拆桥'];
  await deal(['过河拆桥','杀','桃'],hands,['诸葛连弩'],['兵粮寸断']);
  assert(await button('confirm').isDisabled());assert(await button('clear').isDisabled());
  const y=(await first.boundingBox()).y;await first.click();
  await page.mouse.move(0,0);assert(await button('confirm').isEnabled());assert(await button('clear').isEnabled());
  // 点击后本帧的 transform 可能仍为零，等选中牌的上提过渡结束再量位置。
  await first.evaluate(el=>Promise.all(el.getAnimations().filter(a=>a.transitionProperty==='transform').map(a=>a.finished)));
  assert((await first.boundingBox()).y<y);await button('confirm').click();
  const backs=page.locator('.blind-row button');
  assert.deepEqual(await heads(),['手牌','装备','判定']);assert.equal(await backs.count(),7);
  assert(await backs.evaluateAll(items=>items.every(e=>e.dataset.i==='-1'&&!e.querySelector('[data-face],img,.card,.corner,.suit'))));
  assert(!await page.locator('.blind-row').evaluate(el=>el.innerHTML.includes('无中生有')));
  const options=page.locator('.choose-face .card');assert.equal(await options.count(),2);
  const faces=await page.locator('.choose-face .cardart').evaluateAll(art=>art.map(el=>el.dataset.face));
  assert.deepEqual(faces,['诸葛连弩','兵粮寸断']);
  await page.waitForFunction(()=>document.querySelector('.blind-row').getAnimations({subtree:true}).every(a=>a.playState==='finished'));
  await shot('过河拆桥选牌','#sheet');
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1366,768]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(w=>document.documentElement.style.getPropertyValue('--vw')===w+'px',width);
   const box=await page.locator('#sheet').boundingBox();
   assert(box.width<=width&&box.height<=height);
   assert(await page.locator('#sheet').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
   const c=await options.first().boundingBox();
   assert(Math.abs(c.width/c.height-135/190)<.02)
  }
  await reloadGame(page);assert.deepEqual(await heads(),['手牌','装备','判定']);
  await page.locator('.choose-face:has([data-face="诸葛连弩"])').click();
  assert(await page.evaluate(()=>!g.equip[1].武器&&g.hand[1].length===7&&g.bin.some(c=>c.t==='诸葛连弩')&&Junzheng.valid(g)));
  await page.emulateMedia({reducedMotion:'reduce'});
  await deal(['顺手牵羊','闪'],hands,['仁王盾']);
  await playFirst();
  assert.equal(await backs.count(),7);assert.equal(await backs.first().evaluate(e=>getComputedStyle(e).animationName),'none');
  await backs.last().click();
  assert(await page.evaluate(()=>g.equip[1].防具.t==='仁王盾'&&g.hand[1].length===6&&g.hand[0].length===2&&Junzheng.valid(g)));
  await deal(['过河拆桥','闪'],[],[],['乐不思蜀']);
  await playFirst();assert.deepEqual(await heads(),['判定']);
  await page.locator('.choose-face').click();
  assert(await page.evaluate(()=>!g.judge[1].length&&Junzheng.valid(g)));
  console.log('PASS 士兵暗牌不泄露，公开装备和判定牌可选，背面走随机结算，读档、窄屏和减少动效正常');
  await deal(['五谷丰登','杀'],['酒']);
  await playFirst();
  const shown=await page.evaluate(()=>g.table.slice(D.harvestBase(g)).map(c=>D.fmt(c)));
  assert.deepEqual(await heads(),['明牌']);assert.deepEqual(await page.locator('.choose-caption').allTextContents(),shown);
  await page.locator('.choose-face').last().click();
  assert.equal(await page.evaluate(()=>D.fmt(g.hand[0].at(-1))),shown.at(-1));
  await deal(['火攻','R杀','闪','酒'],['R杀']);
  await playFirst();await page.locator('[data-c=fireFoe]').click();
  assert.equal(await page.evaluate(()=>g.phase),'fire');
  assert(await page.locator('#cards .card.off').first().evaluate(el=>getComputedStyle(el,'::after').backgroundImage.includes('gradient')));
  await shot('火攻响应','#tray');
  await button('pass').click();
  assert(await page.locator('#cards .card.off').first().evaluate(el=>getComputedStyle(el,'::after').backgroundImage==='none'));
  await deal(['R杀','闪','桃'],['杀']);
  await page.evaluate(()=>{g.buff={name:'凉州',key:'凉州',used:false};convert=true;render()});
  await first.click();
  assert.equal(await first.evaluate(el=>getComputedStyle(el,'::after').content),'"杀"');
  assert.deepEqual(errors,[]);
  console.log('PASS 选牌上提，五谷明牌按原序选择，火攻条件提示与凉州转杀状态正确')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
