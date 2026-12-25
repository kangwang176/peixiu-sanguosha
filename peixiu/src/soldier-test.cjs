// node peixiu/src/soldier-test.cjs [peixiu/peixiu-offline.html]
// 独立离线上下文。只在临时页面中模拟士兵受伤，不访问已有的用户存档。
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';

function checkStarts(){
 const maps=[{}, {compact:true}, {reference:true}];
 let cases=0;
 for(const layout of maps)for(const demo of [false,true]){
  const opts={seed:2524,start:0,demo,...layout};
  const initial=D.create(opts);
  if(JSON.stringify(initial)!==JSON.stringify(D.create({...opts,soldierHp:4})))throw Error('默认四点体力开局变化');
  delete initial.maxHp;
  if(!validSave(initial)||D.maxHp(initial,1)!==4)throw Error('缺少体力上限的旧存档无法恢复');
  for(let n=1;n<=99;n++){
   const state=D.create({...opts,soldierHp:n});
   const check=(ok,msg)=>{if(!ok)throw Error(JSON.stringify(opts)+' 士兵 '+n+' 点体力，'+msg)};
   check(state.hp[1]===n&&D.maxHp(state,1)===n&&state.hand[1].length===n,'初始值不符');
   check(state.hp[0]===4&&D.maxHp(state,0)===4&&state.phase==='play'&&state.turn===0,'裴秀起局错误');
   if(demo){
    check(state.hand[1][0].t==='杀'&&(n===1||state.hand[1][1].t==='闪'),'士兵教学牌不符');
    check(state.hand[0].slice(0,4).map(c=>c.s+c.t).join()==='L无中生有,R顺手牵羊,U诸葛连弩,D过河拆桥','裴秀教学手牌的顺序、花色或牌名不符');
    check(state.hand[0].length===6&&state.hand[0][4].t==='闪','裴秀教学首摸不符');
   }
   const ids=savedZones(state).flat().map(c=>c.id).sort((a,b)=>a-b);
   check(ids.length===160&&ids.every((id,i)=>id===i),'实体编号缺失或重复');
   check(validSave(JSON.parse(JSON.stringify(state))),'无法恢复开局');
   cases++;
  }
 }
 for(const n of [0,-1,1.5,100,NaN,Infinity,'6',null]){
  let rejected=false;
  try{D.create({soldierHp:n})}catch(e){rejected=e instanceof RangeError}
  if(!rejected)throw Error('接受了无效士兵体力 '+n);
 }
 return cases;
}

async function checkHealth(page,hp,max){
 const info=await page.evaluate(()=>{
  const bar=document.querySelector('#theirs .hp'),portrait=document.querySelector('#theirs .portrait');
  const box=portrait.getBoundingClientRect(),items=[...bar.querySelectorAll('.life,b')];
  const readable=items.every(node=>{
   const b=node.getBoundingClientRect();
   return b.width>0&&b.height>0&&b.x>=box.x-1&&b.right<=box.right+1&&b.y>=box.y-1&&b.bottom<=box.bottom+1;
  });
  return {
   hp:g.hp[1],max:D.maxHp(g,1),counted:bar.classList.contains('counted'),readable,
   icons:bar.querySelectorAll('.life').length,out:bar.querySelectorAll('.life.out').length,
   tone:bar.querySelector('.life:not(.out)')?.classList[1],
   text:bar.textContent.replace(/\s/g,''),hand:g.hand[1].length,
   badge:Number(document.querySelector('#theirs .badge').textContent.trim())
  };
 });
 const tone=hp/max>.5?'green':hp/max>.25?'orange':'red';
 assert.deepEqual(info,{hp,max,counted:max>6,readable:true,icons:max>6?1:max,out:max>6?0:max-hp,
   tone,text:max>6?'×'+hp+'/'+max:'',hand:max,badge:max},'士兵 '+hp+'/'+max+' 体力及手牌显示');
}

// 数字栏紧贴右侧，勾玉、倍率、当前值和上限自上而下排列。
async function checkCountedLayout(page){
 const boxes=await page.evaluate(()=>{
  const {phase,turn}=g,equip=g.equip[1];
  try{
   g.equip[1]={'防具':{t:'仁王盾',s:'D',r:2}};
   return ['play','ai'].map(state=>{
    g.phase=state;g.turn=state==='ai'?1:0;renderSide(1);
    const rect=s=>document.querySelector('#theirs '+s)?.getBoundingClientRect();
    const box=rect('.portrait'),hp=rect('.hp'),jade=rect('.hp .life'),text=rect('.hp b');
    const equipment=rect('.feq.filled'),status=rect('.foestatus');
    const rows=[jade,...Array.from(document.querySelectorAll('#theirs .hp b span'),el=>el.getBoundingClientRect())];
    return {state,width:hp.width,height:hp.height,content:jade.height+text.height,
     stacked:rows.length===5&&rows.every((r,i)=>!i||r.top>=rows[i-1].bottom-.5),
     right:box.right-hp.right,bottom:box.bottom-hp.bottom,
     inside:rows.every(r=>r.left>=hp.left&&r.right<=hp.right&&r.top>=hp.top&&r.bottom<=hp.bottom),
     gap:hp.left-equipment.right,clear:state==='play'||hp.bottom<=status.top};
   });
  }finally{g.phase=phase;g.turn=turn;g.equip[1]=equip;renderSide(1)}
 });
 for(const b of boxes){
  assert(b.stacked&&b.width<=27&&b.height<=b.content+8&&b.inside,'体力框应紧贴竖排勾玉和数字 '+JSON.stringify(b));
  assert(b.right>=0&&b.right<=2&&b.bottom>=0&&b.bottom<=(b.state==='play'?2:10),'体力框应贴右下沿');
  assert(b.gap>=0&&b.clear,'装备或思考提示遮挡体力框');
 }
}

async function run(){
 const browser=await chromium.launch({channel,headless:true});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(file).href+'#map=1&seed=2524&demo=1&layout=reference');
  const cases=await p.evaluate(checkStarts);
  assert.equal(cases,594);
  console.log('PASS '+channel+' 三种地图、教学和随机共 '+cases+' 个开局，体力与起手牌、实体牌守恒、旧档和四体力默认开局');
  const hp=p.locator('#soldierHp'),out=p.locator('#foeHand');
  const minus=p.locator('#sheet [data-step="-1"]'),plus=p.locator('#sheet [data-step="1"]');
  const start=p.locator('#sheet [data-c="start"]');
  const setup=()=>p.locator('[data-c="new"]:visible').first().click();
  await p.locator('#startGame').click();
  assert.equal(await hp.inputValue(),'4');
  for(const bad of ['','0','100','3.5']){
   await hp.fill(bad);
   assert(await start.isDisabled(),'无效体力可开局 '+bad);
   assert.equal(await hp.getAttribute('aria-invalid'),'true');
  }
  await hp.fill('1');assert(await minus.isDisabled());
  await hp.fill('99');assert(await plus.isDisabled());
  await hp.fill('6');await plus.click();assert.equal(await hp.inputValue(),'7');
  await minus.click();assert.equal(await hp.inputValue(),'6');
  for(const [max,width,height] of [[6,1366,768],[7,390,844],[12,844,390],[99,320,568],[99,1366,768]]){
   await p.setViewportSize({width,height});
   if(max!==6){await setup();await hp.fill(String(max))}
   assert.equal((await out.innerText()).replace(/\s/g,''),'起手'+max+'张');
   assert(await start.isEnabled());
   await start.click();
   await p.locator('#sheet').waitFor({state:'hidden'});
   await p.waitForFunction(n=>g.phase==='play'&&D.maxHp(g,1)===n,max);
   await checkHealth(p,max,max);
   if(max>6)await checkCountedLayout(p);
   const opening=await p.evaluate(()=>g);
   const levels=new Set([Math.floor(max/2)+1,Math.floor(max/2),Math.floor(max/4)+1,Math.floor(max/4),1]);
   for(const n of levels){
    await p.evaluate(n=>{g.hp[1]=n;renderSide(1)},n);
    await checkHealth(p,n,max);
   }
   await p.evaluate(()=>save());
   await p.reload();
   await p.locator('#continueGame').click();
   await checkHealth(p,1,max);
   if(max>6)await checkCountedLayout(p);
   assert.deepEqual(await p.evaluate(()=>g),{...opening,hp:[4,1]},'低体力读档后局面变化');
   await setup();
   assert.equal(await hp.inputValue(),String(max),'新对局应使用体力上限');
   await hp.fill('4');
   await p.locator('#sheet [data-c="replay"]').click();
   await checkHealth(p,max,max);
   assert.deepEqual(await p.evaluate(()=>g),opening,'重练未复原本局最初牌序或体力');
   console.log('PASS '+width+'×'+height+' 士兵 '+max+' 点体力、起手 '+max+' 张，勾玉和阈值配色、低体力读档及同局重练');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});

