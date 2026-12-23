// Offline integration test. Run from the repo root with node tests/judgment.cjs <game.html>.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../peixiu/peixiu-offline.html'));
const channel=process.env.PEIXIU_BROWSER||'msedge';
const four=['U闪','L闪','D杀','R9杀'];
const cases={
 bolt:{me:four,judge:[['闪电'],[]],top:['R7杀'],events:[[0,'闪电','闪电命中']],hp:[1,4],phase:'play'},
 transfer:{me:four,judge:[['闪电'],[]],top:['R10杀'],events:[[0,'闪电','移至士兵']],hp:[4,4],phase:'play'},
 pass:{me:four,judge:[['兵粮寸断','乐不思蜀'],[]],top:['L闪','D杀'],events:[[0,'乐不思蜀','正常出牌'],[0,'兵粮寸断','正常摸牌']],phase:'play'},
 skip:{me:four,judge:[['兵粮寸断','乐不思蜀'],[]],top:['D杀','U闪'],events:[[0,'乐不思蜀','跳过出牌'],[0,'兵粮寸断','跳过摸牌']],phase:'choice',full:true},
 red:{me:['杀'],gear:[[],['八卦阵']],cmd:'confirm',top:['L闪'],events:[[1,'八卦阵','视为打出闪']],hp:[4,4],phase:'play'},
 black:{me:['闪'],foe:['R9杀'],gear:[['八卦阵'],[]],top:['R7杀'],events:[[0,'八卦阵','仍需出闪']],phase:'answer'},
 arrows:{me:['万箭齐发'],gear:[[],['八卦阵']],cmd:'confirm',top:['D杀'],events:[[1,'八卦阵','仍需出闪']],hp:[4,3],phase:'play'},
 pierce:{me:['杀'],gear:[['青釭剑'],['八卦阵']],cmd:'confirm',top:['L闪'],events:[],hp:[4,3],phase:'play'},
 veto:{me:['无懈可击','L闪','U闪','D杀','R杀'],judge:[['乐不思蜀'],[]],top:['D杀'],cmd:'veto',events:[],phase:'play'},
 repeat:{judge:[[],['闪电']],cmd:'choose',top:['R3顺手牵羊','D杀','L闪','R7杀','闪','闪'],events:[[0,'鄄城','收入手牌'],[0,'鄄城','收入手牌'],[0,'鄄城','判定结束'],[1,'闪电','闪电命中']],phase:'ai',hp:[4,1],fast:true}
};

// Arrange all physical cards once, then use the real engine for every resolution.
// The comparison run has no presentation callback, so it must give exactly the same save.
function arrange({me=[],foe=[],gear=[[],[]],judge=[[],[]],top,cmd='tick',events,full,fast}){
 clearTimeout(timer);if(sheet.open)sheet.close();
 if(document.getElementById('judgment')?.open)throw Error('unfinished judgment');
 const pool=Junzheng.cards.slice();
 function take(name){
  const i=pool.findIndex(c=>[c.t,c.s+c.t,c.s+c.r+c.t].includes(name));
  if(i<0)throw Error('missing card '+name);
  return pool.splice(i,1)[0]
 }
 g=D.create({seed:49,start:0,reference:true,aiMode:'standard'});
 g.hand=[me.map(take),foe.map(take)];
 g.equip=gear.map(list=>Object.fromEntries(list.map(take).map(c=>[c.kind,c])));
 g.judge=judge.map(list=>list.map(take));
 const deck=top.map(take);
 g.pile=pool.concat([...deck].reverse());
 if(cmd==='choose'){
  g.phase='choice';g.offers=g.pool=[{name:'鄄城',key:'鄄城'}]
 }else if(cmd!=='confirm'){
  g.phase='ai';g.turn=1;g.aiPlays=0;
  if(cmd==='veto'){
   D.act(g,'tick');
   if(g.phase!=='counter')throw Error('expected a counter prompt');
   cmd='confirm'
  }
 }
 if(full)g.journal=Array.from({length:400},()=>({r:1,msg:'历史',t:''}));
 if(!validSave(g))throw Error('invalid fixture');
 aiSpeed=fast?'fast':'normal';roundHistory=[];undoStack=[];resetUI();plan=false;
 if(cmd==='confirm')selected=[g.hand[0][0].id];
 save();render(true);clearTimeout(timer);
 const next=structuredClone(g),opts={walk:false,index:0};
 D.act(next,cmd,selected,opts);
 if(!validSave(next))throw Error('invalid expected game '+next.phase);
 const cards=events.map(([p,t,result],i)=>({id:deck[i].id,who:p?'士兵':'裴秀',t,face:D.fmt(deck[i]),result}));
 if(cmd==='tick'&&events[0]?.[1]==='闪电'){
  const el=document.getElementById('judgment'),times={};
  const obs=new MutationObserver(()=>{
   if(el.open){
    times[el.dataset.phase]=performance.now();
    if(el.dataset.phase==='turn')times.hidden=!!el.querySelector('.judge-back')&&!el.querySelector('.judge-deck .card')&&
     !document.querySelector('#played [data-id="'+deck[0].id+'"]')
   }
   else{times.closed=performance.now();obs.disconnect()}
  });
  obs.observe(el,{attributes:true,attributeFilter:['open','data-phase']});
  window.flipTimes=times
 }
 return {cmd,before:JSON.stringify(g),expected:JSON.stringify(next),cards}
}

async function exercise(p,name){
 const spec=cases[name],{cmd,before,expected,cards}=await p.evaluate(arrange,spec);
 const expectedState=JSON.parse(expected);
 assert.equal(expectedState.phase,spec.phase,name);
 if(spec.hp)assert.deepEqual(expectedState.hp,spec.hp,name);
 if(name==='skip')assert.equal(expectedState.hand[0].length,4);
 if(name==='pass')assert.equal(expectedState.hand[0].length,6);
 if(name==='transfer')assert.equal(expectedState.judge[1][0].t,'闪电');
 if(name==='repeat')assert.equal(expectedState.hand[0].length,2);
 if(cmd==='tick')await p.evaluate(()=>go('tick'));
 else if(cmd==='choose')await p.click('#sheet [data-c=choose]');
 else if(name==='veto')await p.click('#command [data-c=confirmNoWalk]');
 else await p.click('#command [data-c=confirm]:visible');
 const info=await p.evaluate(()=>({
  actual:JSON.stringify(g),saved:JSON.stringify(JSON.parse(localStorage.getItem(scriptKey)).g),
  valid:validSave(g),open:!!document.querySelector('#judgment[open]')
 }));
 assert(info.valid&&info.saved===expected&&info.actual===expected,'wrong resolution or unsaved judgment '+name);
 assert.equal(info.open,!!cards.length,name+' show judgment');
 if(!cards.length)return;
 const next=()=>p.click('#judgeNext');
 for(const [i,card] of cards.entries()){
  await p.waitForSelector('#judgment[open][data-phase=face]');
  const face=await p.evaluate(future=>{
   const dialog=document.querySelector('#judgment'),el=s=>dialog.querySelector(s);
   const rect=e=>logicalRect(e.getBoundingClientRect());
   const box=rect(dialog),atlas=rect($('atlas')),hero=rect($('theirs').querySelector('.portrait'));
   const deck=el('.judge-deck'),strip=rect(el('.judge-strip')),card=el('.judge-deck .card');
   const prior=[...dialog.querySelectorAll('#cycleTray .card')];
   const sameSize=e=>Math.abs(e.offsetWidth-deck.offsetWidth)<=1&&Math.abs(e.offsetHeight-deck.offsetHeight)<=1;
   const onScreen=e=>{
    const r=e.getBoundingClientRect(),s=getComputedStyle(e);
    return r.width>0&&r.height>0&&r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&s.visibility!=='hidden'&&s.display!=='none'
   };
   return {t:el('.judge-name').textContent,who:el('.judge-who').textContent,
    face:card.getAttribute('aria-label'),result:el('.judge-result').textContent.trim(),
    fits:['.judge-deck .card','.judge-name','.judge-who','.judge-rule','.judge-face','#judgePause','#judgeNext'].every(s=>onScreen(el(s))),
    clear:box.bottom<=atlas.top&&box.right<=hero.left||box.top>=atlas.bottom,
    compact:box.height<=Math.max(120,deck.offsetHeight+34)&&rect(deck).left>=strip.left-1&&rect(deck).right<=strip.right+1,
    sameSize:[card,...prior].every(sameSize)&&Math.abs(deck.offsetWidth-deck.offsetHeight*135/190)<1,
    leaked:future.some(id=>document.querySelector('#played [data-id="'+id+'"]')),
    sheet:sheet.open}
  },cards.slice(i).map(c=>c.id));
  assert(face.t.includes(card.t)&&face.who.includes(card.who)&&face.face.startsWith(card.face),JSON.stringify({face,card}));
  assert(face.fits&&!face.sheet&&!face.result,'covered or premature result '+JSON.stringify(face));
  assert(face.clear&&face.compact&&face.sameSize&&!face.leaked,'map overlap, mismatched size or early discard '+JSON.stringify(face));
  if(name==='black'){
   await p.reload();await p.click('#continueGame');
   assert(await p.evaluate(raw=>!document.getElementById('judgment').open&&g.phase==='answer'&&JSON.stringify(g)===raw,expected),'reload changed the pending answer');
   return
  }else if(name!=='bolt'){
   if(name==='repeat'&&!i){
    await p.click('#judgePause');
    await p.waitForTimeout(1450);
    assert(await p.evaluate(raw=>document.getElementById('judgment').dataset.phase==='face'&&JSON.stringify(g)===raw,expected),'AI or flip advanced while paused');
    await p.click('#judgePause')
   }
   if(name==='red')await p.keyboard.press('e');
   await next()
  }
  await p.waitForSelector('#judgment[open][data-phase=result]');
  assert((await p.locator('#judgment .judge-result').innerText()).includes(card.result),'wrong result '+card.result);
  assert(await p.locator('#judgment .judge-details').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'clipped result or controls');
  assert(await p.evaluate(raw=>!sheet.open&&JSON.stringify(g)===raw,expected),'state changed behind judgment');
  if(name!=='bolt')await next()
 }
 await p.waitForSelector('#judgment[open]',{state:'detached'});
 if(name==='bolt'){
  const {turn,face,result,closed,hidden}=await p.evaluate(()=>window.flipTimes);
  assert(hidden,'judgment face exposed during turn');
  assert(face-turn>=150&&result-face>=1100&&closed-result>=800,'card or result disappeared too soon')
 }
 if(['bolt','transfer','repeat'].includes(name)){
  const shown=await p.locator('#played [data-judge="true"]').evaluateAll(list=>list.map(e=>+e.dataset.id));
  const expectedIds=expectedState.bin.slice(-4).filter(c=>cards.some(j=>j.id===c.id)).map(c=>c.id);
  assert.deepEqual(shown,expectedIds,'wrong judgment cards in discard pile '+name)
 }
 if(name==='skip')await p.waitForSelector('#sheet[open] [data-c=choose]');
 if(name==='repeat')await p.waitForFunction(()=>g.round===2&&g.phase==='play');
 if(name==='red'){
  await p.click('#undobtn');
  assert(await p.evaluate(raw=>JSON.stringify(g)===raw&&!document.getElementById('judgment').open,before),'undo changed the original deal')
 }
}

(async()=>{
 const browser=await chromium.launch({channel,headless:true});
 try{
  for(const [width,height,names] of [[1366,768,Object.keys(cases)],[390,844,['bolt','skip','black']],[568,320,['bolt','red','repeat']]]){
   const mobile=width<1000;
   const p=await browser.newPage({offline:true,viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:'zh-CN'});
   p.setDefaultTimeout(7000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(file).href+'#map=1&demo=1&seed=2524&layout=reference');
   await p.click('#startGame');await p.click('#sheet [data-c=start]');
   for(const name of names){
    await exercise(p,name);
    assert.deepEqual(errors,[]);
    console.log('PASS',width+'x'+height,name)
   }
   if(mobile){
    const mode=width>height?'portrait':'landscape';
    await p.evaluate(mode=>{screenChoice=mode;refreshScreen()},mode);
    await exercise(p,'transfer');
    assert.deepEqual(errors,[]);
    console.log('PASS',width+'x'+height,mode,'transfer')
   }
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
