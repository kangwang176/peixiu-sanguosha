// 使用真实布局和游戏牌面，逐州检查停靠位置，真实出牌与定时另见 cycle 和 pace。
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu/peixiu-dingchuan-beta.html'));
const shots=process.argv[3];
const screens=[[1920,1080],[1366,768],[1024,600],[820,820],[768,1024],[430,932],[390,844],[360,640],[320,568],
 [960,480],[844,390],[740,360],[667,375],[568,320],[480,320],[390,844,'landscape'],[568,320,'portrait']];
function inspect(mode){
 screenChoice=mode;refreshScreen();
 const errors=[],docks={};
 let count=0;
 const rect=el=>logicalRect(el.getBoundingClientRect());
 const cases=[1,2,3,5,7];
 const samples=['顺手牵羊',...Array(6).fill('无懈可击')].map((t,i)=>({...Junzheng.cards.find(c=>c.t===t),p:i%2,tag:i%2?'士兵·无懈':'裴秀·出牌'}));
 const targets=['.tile:not(.rock)','.maphead','.mapfooter','.handhint','.hintpanel','.tabletools','#supply','#theirs .portrait','#theirs .jtok','.world>header nav','.court-seal','#command .buttons'];
 for(let i=0;i<16;i++){
  g.m=i;g.pos=D.map(g).start;g.trail=[];g.mask=0;
  for(const help of [false,true]){
   hint=help;renderMap();
   const blocks=targets.flatMap(sel=>Array.from(document.querySelectorAll(sel),e=>[sel,rect(e)])).filter(([,r])=>r.width&&r.height);
   for(const n of cases){
    currentCycle={cards:samples.slice(0,n),pending:true};CardFlow.sync();
    const tray=$('cycleTray'),dock=tray.dataset.dock,r=rect(tray);
    const label=getComputedStyle(tray,'::before'),top=r.top-(label.content==='none'?0:parseFloat(label.lineHeight)+2);
    const fail=why=>{if(errors.length<4)errors.push([D.map(g).name,n,help,dock,why])};
    if(tray.children.length!==n||r.left<0||r.right>logicalWidth()||top<0||r.bottom>worldRoot().clientHeight)fail('bounds');
    for(const [sel,b] of blocks)
     if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>.5&&Math.min(r.bottom,b.bottom)-Math.max(top,b.top)>.5)fail(sel);
    for(const el of tray.children){
     const c=rect(el);
     if(c.left<r.left-1||c.right>r.right+1||c.top<r.top-1||c.bottom>r.bottom+1||!c.width||!c.height)fail('clipped');
     if(tray.classList.contains('ledger')&&(!el.dataset.face||el.scrollWidth>el.clientWidth+1))fail('label '+[el.dataset.face,el.clientWidth,el.scrollWidth,getComputedStyle(el,'::after').fontSize]);
    }
    docks[dock]=(docks[dock]||0)+1;
    count++;
   }
  }
 }
 return {count,errors,docks};
}
(async()=>{
 const b=await chromium.launch({channel:process.env.PEIXIU_BROWSER||'msedge',headless:true});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(file).href+'#map=4&demo=0&seed=1351&layout=reference&hp=4');
  await p.click('#startGame');await p.click('#sheet [data-c=start]');
  let checks=0;
  for(const [width,height,mode=''] of screens){
   await p.setViewportSize({width,height});
   const info=await p.evaluate(inspect,mode);
   if(shots)await p.screenshot({path:path.join(shots,'grid-'+width+mode+'.png')});
   const name=width+'x'+height+' '+mode;
   console.log(info.errors.length?'FAIL':'PASS',name,info.docks,JSON.stringify(info.errors));
   if(info.errors.length)errors.push(name);
   checks+=info.count
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',checks,'种组合，16 州，路线提示开关、1/2/3/5/7 张、网页旋转');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
