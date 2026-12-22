'use strict';
// node tests/cycle.cjs path/to/game.html [screenshot-directory]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const game=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu/peixiu-offline.html'));
const shots=process.argv[3];
if(shots)fs.mkdirSync(shots,{recursive:true});

// All cards come from this game's 160-card deck. Enemy gear guarantees a
// target choice. Keep one 闪 to answer the player's next attack.
function fixture(n){
 newGame({reference:true,demo:true,start:3,seed:2524});
 const stock=[...g.hand.flat(),...g.pile];
 function take(name){
  const i=stock.findIndex(c=>c.t===name);
  if(i<0)throw Error('missing '+name);
  return stock.splice(i,1)[0];
 }
 let weapon;
 if(n){
  const cancels=Array(n).fill('无懈可击');
  g.hand=[['顺手牵羊',...cancels,'杀','酒'].map(take),[...cancels,'桃','闪'].map(take)];
  weapon=g.equip[1].武器=take('诸葛连弩');
 }else g.hand=[['决斗','杀','杀','桃'].map(take),['杀','杀','闪'].map(take)];
 g.pile=stock;walkAsk=plan=false;
 if(!validSave(g))throw Error('invalid test deal');
 render();save();
 return weapon?.id;
}
async function exercise(browser,mode,width,height,n,reduced){
 const phone=mode!=='desktop';
 const p=await browser.newPage({offline:true,viewport:{width,height},isMobile:phone,hasTouch:phone,locale:'zh-CN',reducedMotion:reduced?'reduce':'no-preference'});
 p.setDefaultTimeout(7000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const shot=async stage=>{if(shots)await p.screenshot({path:path.join(shots,mode+'-'+stage+'.png')})};
 const click=sel=>phone?p.tap(sel):p.click(sel);
 const cmd=c=>click('#command [data-c="'+c+'"]');
 async function play(name){
  const id=await p.evaluate(t=>g.hand[0].find(c=>c.t===t).id,name);
  await click('#cards .card[data-i="'+id+'"]');await cmd('confirm');
 }
 const mark=(name,side)=>name+'/'+side,wx=p=>mark('无懈可击',p);
 async function check(phase,want,hold=false,seen=false){
  // Wait beyond the automatic fade while a decision is outstanding.
  if(hold)await p.waitForTimeout(2750);
  else if(!seen)await p.waitForTimeout(reduced?50:phase==='play'&&want.length>2?345:615);
  const state=await p.evaluate(()=>{
   const trays=document.querySelectorAll('#cycleTray');
   const cards=[...document.querySelectorAll('#cycleTray .flow-play')];
   const frame=trays[0]?.getBoundingClientRect();
   function visible(el){
    const r=el.getBoundingClientRect();
    if(r.width<1||r.height<1||r.right<1||r.left>=innerWidth||r.bottom<1||r.top>=innerHeight)return false;
    if(r.left<frame.left-1||r.top<frame.top-1||r.right>frame.right+1||r.bottom>frame.bottom+1)return false;
    for(let node=el;node;node=node.parentElement){
     const css=getComputedStyle(node);
     if(css.display==='none'||css.visibility==='hidden'||+css.opacity<.02)return false;
    }
    return true;
   }
   const inDialog=!!document.querySelector('#sheet[open] #cycleTray');
   const clear=inDialog||!!frame&&[...document.querySelectorAll('#atlas .tile:not(.rock)')].every(tile=>{
    const t=tile.getBoundingClientRect();
    return t.left>=frame.right||t.right<=frame.left||t.bottom<=frame.top||t.top>=frame.bottom
   });
   const snap={phase:g.phase,valid:validSave(g),trays:trays.length,inDialog,clear,
    cards:cards.map(el=>el.dataset.card+'/'+el.dataset.player),visible:cards.every(visible)};
   return snap;
  });
  assert.deepEqual(state,{phase,valid:true,trays:1,clear:true,inDialog:phase==='target',cards:want,visible:true},mode+' '+phase+' '+want.join(' → '));
 }
 async function resume(phase,cards){
  const before=await p.evaluate(()=>JSON.stringify(g));
  await p.reload();await click('#continueGame');
  await check(phase,cards);
  assert.equal(await p.evaluate(()=>JSON.stringify(g)),before,'resume changed card state');
 }
 try{
  await p.goto(pathToFileURL(game).href+'#map=1&demo=1&seed=2524&layout=reference');
  await click('#startGame');await click('#sheet [data-c=start]');
  const weapon=await p.evaluate(fixture,n);
  await play('顺手牵羊');
  const chain=[mark('顺手牵羊',0),wx(1)];
  for(let i=0;i<n;i++){
   await check('counter',chain,i===0);
   if(i===0)await shot('counter');
   if(i===0&&mode==='landscape'){
    await click('#fold');await click('#fold');
    await check('counter',chain);
    await click('#atlas .mapfooter [data-c=hint]');await check('counter',chain);
    await click('#atlas .mapfooter [data-c=hint]');
   }
   if(i===n-1)await resume('counter',chain);
   await cmd('confirmNoWalk');
   chain.push(wx(0));if(i<n-1)chain.push(wx(1));
  }
  await check('target',chain,true);await shot('target');
  await resume('target',chain);
  await click('#sheet [data-c=choose][data-i="'+weapon+'"]');
  await check('play',chain,false,true);
  assert(await p.evaluate(id=>g.hand[0].some(c=>c.id===id)&&!g.equip[1].武器,weapon),'equipment not acquired');
  await shot('resolved');
  async function expired(timeout){
   await p.waitForSelector('#cycleTray',{state:'detached',timeout});
  }
  // The portrait test waits for automatic expiry; the others play again
  // immediately to ensure the previous response chain is replaced.
  if(mode==='portrait')await expired(800);
  await play('杀');await check('play',[mark('杀',0),mark('闪',1)]);
  assert.deepEqual(await p.evaluate(()=>[g.hp[1],g.hand[1].map(c=>c.t)]),[4,['桃']]);
  const clear=await p.evaluate(()=>{
   const badge=$('routeRewards');
   if(!badge||!badge.textContent.includes('谯县')||$('toast').classList.contains('show'))return false;
   const a=badge.getBoundingClientRect(),b=$('atlas').getBoundingClientRect();
   return a.bottom<=b.top||a.right<=b.left||a.top>=b.bottom
  });
  assert(clear,mode+' city reward should appear once beside the map');
  await shot('sha');await expired(1350);
  if(mode==='desktop'){
   await p.evaluate(fixture,0);await play('决斗');
   const duel=[mark('决斗',0),mark('杀',1)];
   await check('answer',duel);
   await cmd('confirm');duel.push(mark('杀',0),mark('杀',1));
   await check('answer',duel);await resume('answer',duel);
   await cmd('confirm');duel.push(mark('杀',0));
   await check('play',duel);
   assert.deepEqual(await p.evaluate(()=>g.hp),[4,3]);
   await shot('duel');console.log('PASS 决斗连续四次出杀和响应中途刷新');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',mode,width+'×'+height,reduced?'静态':'动态',chain.length+'张连锁、等待响应、两次刷新、顺手取牌、杀闪与退场');
 }catch(err){
  await shot('failure');
  throw err;
 }finally{await p.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.PEIXIU_BROWSER||'msedge',headless:true});
 try{
  const runs=await Promise.allSettled([
   exercise(browser,'desktop',1366,768,1,false),
   exercise(browser,'portrait',390,844,3,false),
   exercise(browser,'landscape',844,390,2,false),
   exercise(browser,'reduced',360,740,1,true)
  ]);
  for(const r of runs)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
