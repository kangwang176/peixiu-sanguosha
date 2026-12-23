// node peixiu/src/equipment-test.cjs [本地 HTML]。只改独立浏览器上下文中的测试牌局。
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const sizes=[[1710,1232],[1366,768],[1024,768],[820,1180],[768,1024],[390,844],[360,740],[320,568],[844,390],[667,375],[568,320],[480,272]];

function checkSlots(){
 const check=(ok,msg)=>{if(!ok)throw Error(innerWidth+'×'+innerHeight+' '+msg)};
 const get=s=>document.querySelector('#theirs '+s);
 const rect=s=>get(s)?.getBoundingClientRect();
 const rows=()=>[...document.querySelectorAll('#theirs .foe-equips > *')];
 const cards=['青龙偃月刀','白银狮子','爪黄飞电','赤兔'].map(t=>Junzheng.cards.find(c=>c.t===t));
 const read=(slot,name)=>{
  const b=slot.querySelector('b'),range=document.createRange();
  range.selectNodeContents(b);
  check(b.textContent===name&&range.getBoundingClientRect().width<=b.getBoundingClientRect().width+.5,name+' 缩写或宽度异常');
 };
 const place=()=>{
  renderSide(1);
  return rows().map(el=>el.getBoundingClientRect().y);
 };
 g.turn=0;g.phase='play';g.equip[1]={};
 const pos=place();
 check(pos.length===4&&pos.every((y,j)=>!j||y>pos[j-1]+8),'未给空槽留位');
 const stable=()=>{
  check(place().every((y,j)=>Math.abs(y-pos[j])<.1),'装备位置变化');
  for(const empty of document.querySelectorAll('#theirs .feq:not(.filled)'))
   check(getComputedStyle(empty).visibility==='hidden','空槽可见');
  for(const slot of document.querySelectorAll('#theirs .feq.filled')){
   const r=slot.getBoundingClientRect();
   for(const sel of ['.badge','.hp','.ribbon','.foestatus','.judge-side']){
    const other=rect(sel);
    check(!other||r.right<=other.left||r.left>=other.right||r.top>=other.bottom||r.bottom<=other.top,'装备与 '+sel+' 重叠');
   }
  }
 };
 const show=['青龙刀','白银狮子','爪黄飞电','赤兔'];
 for(const n of [2,0,3,1]){
  const c=cards[n];g.equip[1][c.kind]=c;stable();
  read(rows()[n],show[n]);
 }
 g.phase='ai';g.turn=1;
 g.maxHp[1]=g.hp[1]=8;
 g.judge[1]=['乐不思蜀','闪电','兵粮寸断'].map(t=>Junzheng.cards.find(c=>c.t===t));
 stable();
 delete g.equip[1].防具;stable();
 g.equip[1].宝物={...Junzheng.extras.虚妄之冕,id:160};stable();
 check(rows()[3].querySelectorAll('.feq.filled').length===2,'宝物应与进攻马共享第四行');
 read(get('.feqpair > :first-child'),'赤兔');read(get('.feqpair > :last-child'),'虚妄之冕');
 for(const c of Junzheng.cards.filter(c=>c.kind==='武器')){
  const name=c.t,abbr=({雌雄双股剑:'雌雄剑',青龙偃月刀:'青龙刀'})[name]||name;
  g.equip[0].武器=g.equip[1].武器=c;
  renderHand();stable();
  const mine=document.querySelector('#handstat .slot.filled');
  read(mine,abbr);read(rows()[0],abbr);
  check(mine.getAttribute('aria-label').includes(name)&&gearView(1,true).includes(name),'详情不含完整牌名');
  check(g.equip[1].武器.t===name&&rows()[0].dataset.equipId===String(c.id),'装备实体不匹配');
 }
}

(async()=>{
 const browser=await chromium.launch({channel:process.env.PEIXIU_BROWSER||'msedge',headless:true});
 try{
  const p=await browser.newPage({offline:true,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(file).href+'#map=1&seed=2524&demo=1&layout=reference');
  await p.locator('#startGame').click();
  await p.locator('#sheet [data-c=start]').click();
  await p.waitForFunction(()=>g.phase==='play');
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
   await p.evaluate(checkSlots);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS '+sizes.length+' 种视窗，武器简称、装备槽固定、空位透明、装备替换和宝物并排');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
