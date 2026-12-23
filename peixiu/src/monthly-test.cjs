// node peixiu/src/monthly-test.cjs [单文件 HTML] [可选截图目录]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {enterGame,reloadGame}=require('./browser-test.cjs');
const html=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const shots=process.argv[3];

async function run(){
 const browser=await chromium.launch({channel:process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},offline:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{
   if(!/^(data|blob):/.test(r.url())&&!(r.isNavigationRequest()&&r.url().startsWith('file:')))errors.push(r.url().slice(0,80))
  });
  page.setDefaultTimeout(10000);
  const ready=()=>page.waitForFunction(()=>!CardArt.busy());
  const state=()=>page.evaluate(()=>JSON.stringify([g,selected,localStorage.getItem(scriptKey)]));
  const open=async()=>{await page.locator('nav [data-c=skins]').click();await ready()};
  const action=key=>page.locator('[data-skin-action="'+key+'"]');
  const save=async theme=>{
   await action(theme).click();
   await ready();
   assert.equal(await action(theme).getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('html').getAttribute('data-card-theme'),theme)
  };
  await page.goto(pathToFileURL(html).href+'#map=1&seed=2524&demo=1&layout=reference');
  await enterGame(page);await ready();
  const start=await state();
  assert.equal(await page.locator('html').getAttribute('data-card-theme'),'monthly');
  const n=await page.evaluate(async()=>{
   const style=getComputedStyle(document.documentElement);
   const asset=async key=>{
    const img=new Image();
    img.src=style.getPropertyValue(key).trim().slice(4,-1).replace(/^"|"$/g,'');
    if(!img.src.startsWith('data:image/svg+xml;base64,'))throw Error('未内嵌 '+key);
    await img.decode();
    return 'url("'+img.src+'")'
   };
   const face=await asset('--monthlyFace'),back=await asset('--monthlyBack');
   const deck=[...Junzheng.cards,...Object.values(Junzheng.extras),{virtual:true}];
   const proof=document.createElement('div');
   proof.innerHTML=deck.map(c=>cardView(c,-1)).join('');
   document.body.appendChild(proof);
   for(const [i,el] of [...proof.children].entries()){
    const art=el.querySelector('.cardart'),c=deck[i];
    if(getComputedStyle(art).borderImageSource!==face)throw Error('缺月卡纸框 '+i);
    if(!c.virtual&&el.querySelector('.corner').textContent!==String(c.r)+suit[c.s])throw Error('角标异常 '+i);
   }
   proof.remove();
   const check=(el,pseudo=null)=>{
    if(!el||getComputedStyle(el,pseudo).backgroundImage!==back)throw Error('牌背不一致 '+el?.className);
    if(el.querySelector('i')?.getClientRects().length)throw Error('旧牌背文字重叠')
   };
   const source=document.querySelector('#supply .stack i');
   check(source,'::after');
   flyCardFx(null,source.getBoundingClientRect(),$('theirs'),true);
   check(document.querySelector('.fx-flycard .fx-cardback'));
   Judgment.play([{card:g.pile[0],p:0,t:'闪电',result:'演示'}],()=>{});
   check(document.querySelector('#judgment .judge-back'));
   $('judgeNext').click();
   if(getComputedStyle(document.querySelector('#judgment .cardart')).borderImageSource!==face)throw Error('翻牌后缺纸框');
   Judgment.stop();
   return deck.length
  });
  assert.equal(n,163);
  console.log('PASS 月卡默认启用，160 张实体、2 件宝物与虚拟杀沿用原角标，牌堆、摸牌、判定和翻面采用内嵌图案');
  await open();
  const pair=page.locator('.skin-pair');
  const monthly=await pair.screenshot();
  if(shots)await page.locator('#sheet').screenshot({path:path.join(shots,'月卡设置.png')});
  await save('classic');
  assert(!(await pair.screenshot()).equals(monthly));
  assert.equal(await pair.locator('.cardart').evaluate(el=>getComputedStyle(el).borderImageSource),'none');
  assert.equal(await state(),start);
  await reloadGame(page);await ready();
  assert.equal(await page.locator('html').getAttribute('data-card-theme'),'classic');
  await open();
  const fixture=fs.readFileSync(path.join(__dirname,'peixiu-icon.png'));
  await page.locator('#skin-files').setInputFiles(['杀','001'].map(name=>({name:name+'.png',mimeType:'image/png',buffer:fixture})));
  await page.locator('#skin-status[data-state=ready]').filter({hasText:'已导入 2 张'}).waitFor();
  const before=await page.evaluate(()=>CardArt.payload());
  const [download]=await Promise.all([page.waitForEvent('download'),action('export').click()]);
  const exported=fs.readFileSync(await download.path(),'utf8');
  const bundle=JSON.parse(exported.match(/<script id="builtin-art" type="application\/json">([^<]+)</)[1]);
  assert.deepEqual(bundle.cards,before);
  await save('monthly');
  assert.deepEqual(await page.evaluate(()=>CardArt.payload()),{...before,theme:'monthly'});
  assert.equal(await page.locator('#cards .card[data-skin=name]').count(),1);
  assert.deepEqual(await page.evaluate(()=>[CardArt.get(Junzheng.cards[0]).type,Junzheng.valid(g)]),['face',true]);
  assert.equal(await state(),start);
  for(const [width,height] of [[320,568],[568,320],[1366,768]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(w=>document.documentElement.style.getPropertyValue('--vw')===w+'px',width);
   assert(await page.locator('#sheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  }
  console.log('PASS 经典切换、刷新、离线导出和月卡恢复均保留导入图片与存档，窄屏面板无横向溢出');
  await page.locator('#sheet [data-c=close]').first().click();
  const snatch=await page.evaluate(()=>{
   // 只有手牌时自动随机结算。布置一件公开装备，才能同时查看暗牌与明牌。
   g.equip[1].武器=g.pile.splice(g.pile.findIndex(c=>c.kind==='武器'),1)[0];
   if(!Junzheng.valid(g))throw Error('场景布牌不完整');
   render();
   return g.hand[0].find(c=>c.t==='顺手牵羊').id
  });
  await page.locator('#cards [data-i="'+snatch+'"]').click();
  await page.locator('#command [data-c=confirm]').click();
  const backs=page.locator('.blind-row .choose-back');
  await backs.first().waitFor();
  assert(await backs.evaluateAll(nodes=>nodes.every(el=>
   getComputedStyle(el).backgroundImage.startsWith('url("data:image/svg+xml;base64,')&&
   !el.querySelector('i').getClientRects().length&&getComputedStyle(el,'::after').content==='none'&&
   el.parentElement.dataset.i==='-1'&&!el.querySelector('[data-face],img,.card,.corner'))));
  if(shots)await page.locator('#sheet').screenshot({path:path.join(shots,'月卡背面.png')});
  await backs.first().locator('..').click();
  assert(await page.evaluate(()=>Junzheng.valid(g)));
  assert.deepEqual(errors,[]);
  console.log('PASS 随机选择只显示统一牌背，选牌后实体守恒，未依赖外部文件或网络')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
