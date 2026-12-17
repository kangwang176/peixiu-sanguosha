// 在独立断网窗口检查拖动、续玩和触屏横滑。可指定离线 HTML 与截图目录。
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const html=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const out=process.argv[3],channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
async function run(){
 const browser=await chromium.launch({channel,headless:true});
 try{
  const ctx=await browser.newContext({offline:true,hasTouch:true,reducedMotion:'reduce',locale:'zh-CN',viewport:{width:1366,height:768}});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));
  const idle=()=>p.waitForFunction(()=>!onCover&&g.phase==='play'&&!CardArt.busy());
  const cards=p.locator('#cards .card');
  const state=()=>p.evaluate(()=>({
   order:g.hand[0].map(c=>c.id),chosen:selected.slice(),played:g.played,phase:g.phase,
   history:JSON.stringify(roundHistory),valid:Junzheng.valid(g),
   visible:[...document.querySelectorAll('#cards .card')].map(c=>Number(c.dataset.i))
  }));
  const check=async(before,order=before.order)=>{
   const actual=await state();
   assert.deepEqual(actual,{...before,order,visible:order});
   assert.equal(actual.valid,true);
   assert.equal(await p.locator('#cards.reordering,#cards.insertion,#cards .dragging,#cards .ready-move,.drop-ready').count(),0);
  };
  const shifted=(ids,from,to)=>{
   const copy=ids.slice(),[item]=copy.splice(from,1);
   copy.splice(to,0,item);return copy
  };
  const point=async i=>cards.nth(i).evaluate(el=>{
   const r=el.getBoundingClientRect(),next=el.nextElementSibling?.getBoundingClientRect();
   const x=(r.left+Math.min(next?.left??r.right,r.right))/2,y=r.top+r.height*.6;
   if(!el.contains(document.elementFromPoint(x,y)))throw Error('手牌点选区受阻');
   return [x,y]
  });
  const shot=async name=>{
   if(!out)return;
   fs.mkdirSync(out,{recursive:true});
   await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'})
  };
  const move=async(from,to,cancel=false)=>{
   const a=await point(from),b=await point(to);
   await p.mouse.move(...a);await p.mouse.down();
   await p.mouse.move(...b,{steps:8});
   await p.locator('#cards.reordering').waitFor();
   if(cancel)await p.keyboard.press('Escape');
   else if(from===0)await shot('鼠标拖动手牌');
   await p.mouse.up()
  };
  await p.goto(pathToFileURL(html).href+'#map=1&seed=2524&demo=1&layout=reference');
  await p.locator('#startGame').click();
  await p.locator('[data-c=start]:visible').first().click();
  await idle();
  assert.equal(await cards.count(),6);
  await cards.first().click();
  const initial=await state();
  assert.deepEqual(initial.chosen,[initial.order[0]]);
  await move(0,2);
  const moved=shifted(initial.order,0,2);
  await check(initial,moved);
  assert.equal(await cards.nth(2).getAttribute('aria-pressed'),'true');
  await p.reload();
  await p.locator('#continueGame').click();await idle();
  await check(initial,moved);
  console.log('PASS',channel,'桌面首牌移至第三位，选中牌、实体与历史保持，刷新续玩恢复顺序');
  const before=await state();
  await move(4,1,true);await check(before);
  await move(4,1);await check(before,shifted(before.order,4,1));
  await p.locator('#command [data-c=sort]').click();
  const sorted=()=>p.evaluate(()=>{
   const h=g.hand[0],suitKey=c=>'ULDR'.indexOf(c.s),rank=c=>Junzheng.ranks.indexOf(c.r);
   return h.every((c,i)=>{
    if(!i)return true;
    const prev=h[i-1];
    return ((sortMode==='type'?typeRank(c)-typeRank(prev):0)||suitKey(c)-suitKey(prev)||rank(c)-rank(prev)||c.id-prev.id)>0
   })
  });
  assert(await sorted());
  const mode=await p.evaluate(()=>sortMode);
  await p.keyboard.press('s');
  assert.notEqual(await p.evaluate(()=>sortMode),mode);assert(await sorted());
  assert.deepEqual((await state()).order.slice().sort(),initial.order.slice().sort());
  console.log('PASS',channel,'反向换位、Esc 撤销、按钮与 S 键整理均正常');
  await p.locator('#command [data-c=clear]').click();
  await p.setViewportSize({width:390,height:844});
  await p.waitForFunction(()=>document.documentElement.classList.contains('mob-port')&&document.querySelector('#cards.lapped'));
  const cdp=await ctx.newCDPSession(p);
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:1}]});
  const holdDrag=async(from,to,cancel=false)=>{
   const [ax,ay]=await point(from),[bx]=await point(to);
   await touch('touchStart',ax,ay);await p.waitForTimeout(460);
   await touch('touchMove',(ax+bx)/2,ay);await touch('touchMove',bx,ay);
   await p.locator('#cards.reordering').waitFor();
   if(!cancel)await shot('触屏拖动手牌');
   await touch(cancel?'touchCancel':'touchEnd');
   await p.waitForFunction(()=>!document.querySelector('#cards.reordering'))
  };
  const touchBefore=await state();
  await holdDrag(3,1,true);await check(touchBefore);
  await holdDrag(3,1);await check(touchBefore,shifted(touchBefore.order,3,1));
  console.log('PASS',channel,'竖屏触控长按换位，系统取消不改顺序、不出牌');
  // 仅在本测试窗口中构造满手场景，操作前后分别核对牌序及实体守恒。
  await p.evaluate(()=>{
   while(g.hand[0].length<15)g.hand[0].push(g.pile.pop());
   render();document.getElementById('tray').scrollLeft=0
  });
  const many=await state();
  await holdDrag(1,4);await check(many,shifted(many.order,1,4));
  const swiped=await state(),[,y]=await point(3);
  await touch('touchStart',325,y);
  for(const x of [295,250,180,110,45])await touch('touchMove',x,y);
  await touch('touchEnd');
  await p.waitForFunction(()=>document.getElementById('tray').scrollLeft>100);
  await check(swiped);
  console.log('PASS',channel,'15 张密叠按露出位置换位，直接横滑仅滚动，不触发选牌或出牌');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
