// 检查默认裴秀拼图的冠冕留白、姓名旗的文字和装饰层级，以及手牌点数和花色。
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu-offline.html'));
const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';

async function run(){
 const browser=await chromium.launch({channel,headless:true});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  await p.goto(pathToFileURL(file).href+'#map=1&seed=2524&demo=1&layout=reference');
  // 正式版默认原皮，双限定内测版默认一笔定川。两版均实际切换一次再检查原皮。
  const skin=()=>p.locator('html').getAttribute('data-hero-skin');
  assert.equal(await skin(),await p.evaluate(()=>document.documentElement.dataset.channel==='beta')?'dingchuan':'default');
  await p.locator('#welcome .stamp-gate').click();
  await p.locator('#sheet [data-hero-skin=xingyu]').click();
  assert.equal(await skin(),'xingyu');
  await p.locator('#sheet [data-hero-skin=default]').click();
  await p.keyboard.press('Escape');
  await p.reload();
  assert.equal(await p.locator('html').getAttribute('data-hero-skin'),'default');
  await p.locator('#startGame').click();
  await p.locator('[data-c="start"]:visible').first().click();
  await p.waitForFunction(()=>g.phase==='play');
  await p.mouse.move(0,0);
  const sizes=[[1710,1232],[1920,1080],[1366,768],[1024,768],[820,1180],[768,1024],[390,844],[360,740],[320,568],[844,390],[667,375],[568,320]];
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
   const gap=await p.evaluate(()=>{
    const el=s=>document.querySelector('#mine '+s);
    const rect=s=>el(s).getBoundingClientRect();
    const layer=s=>Number(getComputedStyle(el(s)).zIndex)||0;
    const art=rect('.artbox'),flag=rect('.ribbon'),title=rect('.ribbon strong'),id=rect('.identity');
    const count=rect('.handpill'),box=rect('.portrait');
    const check=(ok,msg)=>{if(!ok)throw Error(innerWidth+'×'+innerHeight+' '+msg)};
    // pairArt 左半幅冠冕最左约为 48%，给框角和阴影留出空间。
    check(art.width>0&&flag.left<art.left&&flag.left>=0&&flag.right<=art.left+.44*art.width,'姓名旗侵入冠冕区或越界');
    check(parseFloat(getComputedStyle(el('.artbox')).backgroundPositionY)===0,'立绘顶部被裁');
    check(el('.ribbon strong').textContent==='裴秀'&&rect('.ribbon i').left>=flag.left&&title.right<=flag.right-2&&title.height<=flag.height+.5,'姓名被裁');
    check(layer('.leftpanel')>layer('.cr.nw'),'框饰覆盖姓名');
    check(count.width>0&&count.bottom<=innerHeight+.5&&count.left>=0,'手牌数越界');
    if(id.height)check(id.top>flag.bottom&&id.bottom<count.top,'身份与姓名或手牌数重叠');
    else check(count.right>box.left&&layer('.player-crest')>layer('.portrait')&&rect('.rolebadge').left>flag.right,'手机手牌数或身份被遮挡');
    const root=document.documentElement;
    if(root.matches('.mob-port,.mob-land')){
     const mark=rect('.ribbon i'),foe=document.querySelector('#theirs .portrait');
     const badge=foe.querySelector('.ribbon i').getBoundingClientRect();
     check(getComputedStyle(el('.ribbon')).backgroundSize==='auto 100%'&&Math.abs(mark.width-mark.height)<.1,'势力字缩放失真');
     check(Math.abs(badge.width-badge.height)<.1,'士兵群徽变形');
     const ink=document.createRange();
     ink.selectNodeContents(foe.querySelector('.ribbon strong'));
     check(ink.getBoundingClientRect().bottom<=foe.querySelector('.badge').getBoundingClientRect().top,'士兵姓名被手牌数遮挡');
     for(const button of document.querySelectorAll('.tabletools button')){
      const r=button.getBoundingClientRect();
      check(r.right<=badge.left||r.left>=badge.right||r.bottom<=badge.top||r.top>=badge.bottom,'牌桌按钮遮挡群徽');
     }
    }
    root.classList.add('custom-me');
    try{
     root.style.setProperty('--portrait-me','linear-gradient(red, blue)');
     check(getComputedStyle(el('.artbox')).backgroundSize.startsWith('cover'),'自选立绘裁切规则异常');
    }finally{root.style.removeProperty('--portrait-me');root.classList.remove('custom-me')}
    return (art.left+.48*art.width-flag.right).toFixed(1)
   });
   console.log('PASS '+width+'×'+height+' 姓名旗至冠冕左缘约 '+gap+'px');
  }
  const result=await p.evaluate(async()=>{
   const proof=document.createElement('div');
   proof.style.cssText='position:fixed;display:flex;left:0;top:0;z-index:9999';
   document.body.appendChild(proof);
   const deck=galleryDeck(),ranks=['A',2,3,4,5,6,7,8,9,10,'J','Q','K'];
   const heights=[66.6,82.8,91.8,121.65,171,177,190,320];
   proof.innerHTML=ranks.map((r,i)=>cardView({...deck[8],r,s:'URLD'[i%4]},-1)).join('');
   await document.fonts.ready;
   let delta=0;
   for(const h of heights){
    proof.style.setProperty('--ch',h+'px');
    for(const [i,node] of [...proof.children].entries()){
     const c=node.querySelector('.corner'),box=node.getBoundingClientRect();
     const suit=c.querySelector('.suit').getBoundingClientRect(),range=document.createRange();
     range.selectNodeContents(c.firstChild);
     const ink=range.getBoundingClientRect(),rank=String(ranks[i]),style=getComputedStyle(c);
     if(c.firstChild.textContent!==rank||/narrow/i.test(style.fontFamily)||!ink.width||!suit.width)throw Error('点数字体异常 '+rank);
     if(ink.left<box.x+.04*box.width||ink.right>box.x+.225*box.width||suit.bottom>box.y+.32*box.height)throw Error('角标超界 '+rank+' '+h);
     if(/^[2-9]$/.test(rank)&&ink.width<.092*box.width)throw Error('数字过窄 '+rank+' '+h);
     delta=Math.max(delta,Math.abs(ink.left+ink.width/2-suit.left-suit.width/2));
    }
   }
   proof.remove();
   return {cases:heights.length*ranks.length,delta}
  });
  assert(result.delta<.55,'花色中心偏移 '+result.delta);
  assert.deepEqual(errors,[]);
  console.log('PASS '+channel+' '+sizes.length+' 种视窗，'+result.cases+' 组点数，花色中心最大偏差 '+result.delta.toFixed(3)+'px');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
