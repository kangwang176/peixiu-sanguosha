// 用独立的 DOM 替身测试成品脚本的点击、弹窗、暂停与读档。此测试不模拟浏览器排版。
'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'../peixiu-offline.html'),'utf8');
const source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
assert(!/\b(?:src|href)=["']https?:/.test(html));
assert(!source.includes('fetch(')&&!source.includes('XMLHttpRequest'));
let store={},timers=new Map(),idx=0;
function fixture(hash=''){
 const elements={};
 const make=()=>({listeners:{},dataset:{},style:{setProperty(){},removeProperty(){}},classList:{toggle(){},contains(){return false}},innerHTML:'',scrollLeft:0,clientWidth:816,setAttribute(){},querySelectorAll(){return []},querySelector(s){return s==='.card'?{offsetWidth:102}:null},addEventListener(k,fn){const prior=this.listeners[k];this.listeners[k]=e=>{prior?.(e);fn(e)}},showModal(){this.open=true},close(){this.open=false}});
 for(const a of html.matchAll(/\bid="(\w+)"/g))elements[a[1]]=make();
 const document={...make(),documentElement:make(),getElementById(s){assert(s in elements,'缺少元素 '+s);return elements[s]}};
 const fixture={document,performance,window:make(),getComputedStyle:el=>({width:el.offsetWidth+'px',paddingLeft:'8px',paddingRight:'8px',getPropertyValue:()=>''}),localStorage:{getItem:k=>store[k],setItem(k,v){store[k]=v}},setTimeout(f,t){timers.set(++idx,{f,t});return idx},clearTimeout:i=>timers.delete(i)};
 fixture.URLSearchParams=URLSearchParams;fixture.window.location={hash};
 fixture.window.history={replaceState(a,b,val){fixture.window.location.hash=val}};
 const ctx=vm.createContext(fixture);vm.runInContext(source,ctx);
 const state=()=>vm.runInContext('g',ctx);
 function click(c,i){
  const code=html.slice(html.indexOf('<body>'),html.indexOf('<script id="builtin-art"'))+Object.values(elements).map(x=>x.innerHTML).join('');
  assert(code.includes('data-c="'+c+'"'),'按钮不存在 '+c+' '+state().phase);
  document.listeners.click({target:{closest:sel=>sel==='button[data-c]'?{dataset:{c,i}}:null}});
 }
 function tick(){const key=vm.runInContext('timer',ctx),action=timers.get(key);assert(action,'无士兵回合计时器');assert.equal(action.t,1800);timers.delete(key);action.f()}
 return {state,click,tick,els:elements,document,here:()=>vm.runInContext('D.map(g).start',ctx)};
}
const random=fixture();
assert.equal(random.state().demo,false);
assert.equal(random.state().reference,true);
assert.equal(random.state().pos,random.here());
assert.equal(random.state().hand[0].length,6+4-new Set(random.state().hand[0].slice(0,4).map(c=>c.s)).size);
assert.equal(new Set(random.state().hand[0].slice(0,-2).map(c=>c.s)).size,4,'茂著补花色须先于正常摸两张');
checkCards(random);
random.click('quicknew');
assert.equal(random.state().pos,random.here());assert.equal(random.state().demo,false);
const randomStart=JSON.stringify(random.state());
random.click('new');random.click('replay');assert.equal(JSON.stringify(random.state()),randomStart);
const fresh=fixture('#map=1&seed=992&demo=0&layout=reference');assert.equal(fresh.state().demo,false);
assert.equal(fresh.state().compact,true);
assert.equal(fresh.state().reference,true);
assert.equal(fresh.state().pos,23);
assert.equal((fresh.els.atlas.innerHTML.match(/class="tile /g)||[]).length,25);
const startData=JSON.stringify(fresh.state());
fresh.click('study');assert(fresh.els.sheet.innerHTML.includes('第 24 格'));
fresh.click('study-cell',3);assert(fresh.els.sheet.innerHTML.includes('第 4 格'));
fresh.click('study-reset');assert(fresh.els.sheet.innerHTML.includes('第 24 格'));
fresh.click('close');assert.equal(JSON.stringify(fresh.state()),startData);
fresh.click('new');fresh.click('replay');assert.equal(fresh.state().reference,true);
const oldMap=fixture('#map=并州&demo=1&seed=2524&layout=classic');
assert.equal(oldMap.state().compact,false);
assert.equal((oldMap.els.atlas.innerHTML.match(/class="tile /g)||[]).length,35);
oldMap.click('new');oldMap.click('replay');assert.equal(oldMap.state().compact,false);
// 上一版 160 张存档既无布局标记也无 URL 布局参数。进度必须按原图继续。
oldMap.click('card',oldMap.state().hand[0][0].id);oldMap.click('confirm');
if(oldMap.state().phase==='jinlan')oldMap.click('confirm');
assert.equal(oldMap.state().steps,1);
const saveKey=(html.includes('data-channel="beta"')?'dc-beta-':'')+'peixiu-table-fk160-v4',legacy=JSON.parse(store[saveKey]);
delete legacy.g.compact;store[saveKey]=JSON.stringify(legacy);
const resumed=fixture('#map=并州&demo=1&seed=2524');
assert.equal(JSON.stringify(resumed.state()),JSON.stringify(legacy.g));
assert.equal((resumed.els.atlas.innerHTML.match(/class="tile /g)||[]).length,35);
console.log('PASS 上一版 160 张存档续玩，未重置地图、手牌或进度');
let {state,click,tick,els,document}=fixture('#map=并州&demo=1&seed=2524&layout=compact');
click('bin');assert(els.sheet.innerHTML.includes('160 张'));
const faces=new Set();
for(let n=0;n<4;n++){
 click('catalog',n);
 const ids=Array.from(els.sheet.innerHTML.matchAll(/data-lookup="(\d+)"/g),m=>Number(m[1]));
 assert.equal(ids.length,40);ids.forEach(id=>faces.add(id))
}
assert.deepEqual([...faces].sort((a,b)=>a-b),Array.from({length:160},(_,i)=>i));
for(const name of ['虚妄之冕','螭纹玉佩'])assert(els.sheet.innerHTML.includes('data-extra="'+name+'"'));
click('close');
assert.equal(state().round,1);
assert(els.mine.innerHTML.includes('裴秀')&&els.theirs.innerHTML.includes('群 · 士兵'));
assert(els.atlas.innerHTML.includes('并州'));
assert.equal((els.atlas.innerHTML.match(/class="tile /g)||[]).length,25);
assert.equal(state().compact,true);assert(!state().reference);
click('skins');click('gallery');
const art=Array.from(els.sheet.innerHTML.matchAll(/background-image:var\(--ink\d\);background-position:[^"]+/g),m=>m[0]);
assert.equal(art.length,45);assert.equal(new Set(art).size,45);
for(const name of ['虚妄之冕','螭纹玉佩'])assert(els.sheet.innerHTML.includes(name));
assert(!els.sheet.innerHTML.includes('undefined'));click('close');
console.log('PASS 三套地图切换、旧图重练、160 张基础牌、43 种军争牌名及 2 种宝物插画');
for(const c of ['rules','mao','jin','maps','bin','journal','new','art']){
 click(c);assert(els.sheet.open);click('close');assert(!els.sheet.open)
}
click('feed',1);assert(els.events.innerHTML.includes('采风'));click('feed',2);assert(els.events.innerHTML.includes('已弃'));click('feed',0);
click('fold');assert(els.minimap.innerHTML.includes('并州'));click('fold');assert.equal(els.minimap.innerHTML,'');
click('hint');
assert.match(els.atlas.innerHTML,/最短\s*4\s*步/);
assert.equal(els.atlas.innerHTML.split('class="hintpanel"')[1].replace(/[^♦♣♥♠]/g,''),'♦♥♣♠');
click('hint');assert(!els.atlas.innerHTML.includes('class="hintpanel"'));
click('exchange');for(const c of state().hand[0].slice(0,4))click('card',c.id);
click('confirm');assert(els.sheet.innerHTML.includes('四种花色已齐'));click('close');click('cancel');
const initial=state().hand[0].slice();
assert.equal(initial.length,6,'四种起手花色已齐，首轮正常摸两张');
assert(state().journal.some(e=>e.msg.includes('裴秀摸 2 张')));
if(els.atlas.innerHTML.includes('自动走图'))click('walkmode');
assert(els.atlas.innerHTML.includes('询问走图'));
const route=Array.from('ULDR',s=>initial.find(c=>c.s===s));
assert(els.command.innerHTML.includes('♦ 诸葛连弩'));
click('card',route[0].id);assert(els.atlas.innerHTML.includes('routevec'));
const preview=JSON.stringify(state());
click('prompt-info');
assert(els.sheet.innerHTML.includes('诸葛连弩')&&els.sheet.innerHTML.includes('雁门'));
assert.match(els.sheet.innerHTML,/第\s*19\s*格\s*→\s*第\s*4\s*格/);
click('close');assert.equal(JSON.stringify(state()),preview);
assert.deepEqual(pressed({els}),[route[0].id],'收起提示应保留手牌选择');
document.listeners.change({target:{id:'walk',checked:false}});assert(!els.atlas.innerHTML.includes('routevec'));
document.listeners.change({target:{id:'walk',checked:true}});click('confirm');
assert.equal(state().phase,'jinlan');assert.equal(state().steps,0);
assert.equal(state().pending.s,'U');assert(els.command.innerHTML.includes('发动尽览'));
const waiting=JSON.stringify(state());
click('prompt-info');assert(els.sheet.innerHTML.includes('雁门'));click('close');
assert.equal(JSON.stringify(state()),waiting,'查看与关闭提示不能代替尽览响应');
click('confirm');
for(const c of route.slice(1)){
 click('card',c.id);click('confirm');
 assert.equal(state().phase,'jinlan');assert.equal(state().pending.s,c.s);
 click('confirm')
}
assert.equal(state().finished,1);assert.equal(state().cities,4);
assert.equal((els.played.innerHTML.match(/class="shownCard\b/g)||[]).length,4);
assert.equal((els.played.innerHTML.match(/class="shownCard dim"/g)||[]).length,3);
assert(els.played.innerHTML.includes('士兵'));
const played=els.played.innerHTML;
click('fold');assert.equal(els.played.innerHTML,played);click('fold');
click('logwho',2);assert(els.events.innerHTML.includes('士兵'));click('logwho',0);
click('exchange');click('card',state().hand[0][0].id);click('confirm');assert(state().swapped);
click('end');assert.equal(state().phase,'discard');click('auto');click('confirm');assert.equal(state().phase,'choice');
assert.equal(state().offers.length,3);click('choose',0);assert.equal(state().phase,'skillpick');
assert.equal(state().pending.t,'并州');click('pass');assert.equal(state().phase,'ai');
assert(!els.command.innerHTML.includes('data-c="nextAI"'));
click('journal');assert(![...timers.values()].some(t=>t.t===1800));click('close');
for(let n=0;n<50&&state().round===1&&state().phase!=='end';n++){
 if(state().phase==='ai')tick();
 else if(state().phase==='show'){click('card',state().hand[0][0].id);click('confirm')}
 else if(['axe','ice','fan','qilin','handan','counter','borrow','fire'].includes(state().phase))click('pass');
 else if(state().phase==='zangke'){if(state().pending.step==='own')click('pass');else click('choose',-1)}
 else if(state().phase==='icepick')click('choose',-1);
 else if(state().phase==='jinlan')click('confirm');
 else if(['answer','rescue'].includes(state().phase)){click(els.command.innerHTML.includes('data-c="confirm"')?'confirm':'pass')}
 else assert.fail(state().phase)
}
assert(state().round===2||state().phase==='end');
const reload=fixture();assert.equal(JSON.stringify(reload.state()),JSON.stringify(state()));
reload.click('new');reload.click('replay');assert.equal(reload.state().round,1);assert.equal(reload.state().finished,0);
assert.equal(JSON.stringify(initial),JSON.stringify(reload.state().hand[0]));
const linked=fixture('#map=益州&seed=77&demo=0');
assert.equal(linked.state().initial,77);assert.equal(linked.state().demo,false);assert(linked.els.atlas.innerHTML.includes('益州'));
linked.click('card',linked.state().hand[0][0].id);linked.click('fold');
const rejoin=fixture('#map=益州&seed=77&demo=0');assert(rejoin.els.minimap.innerHTML.includes('益州'));
assert.equal(fixture('#map=1&seed=7&demo=1').state().initial,7);
console.log('PASS 立绘入口、实时战报、上桌牌、收起与展开、按州和开局编号定位');
console.log('PASS 离线脚本模拟点击、确认、四花色警告、并州完整路径、采风、弃牌、选技、士兵响应、暂停、保存、恢复、同局重练');

// 从固定随机局正常装备与出牌。整段仅点界面，不直接改牌局或存档内容。
function enabled(f,cmd){
 const tags=f.els.command.innerHTML.match(/<button\b[^>]*>/g)||[];
 return tags.some(t=>t.includes('data-c="'+cmd+'"')&&!/\sdisabled\b/.test(t));
}
function pressed(f){
 const tags=f.els.cards.innerHTML.match(/<button\b[^>]*>/g)||[];
 return tags.filter(t=>t.includes('aria-pressed="true"')).map(t=>Number(t.match(/data-i="(\d+)"/)[1]));
}
function checkCards(f){
 const g=f.state();
 const ids=[...g.pile,...g.bin,...g.table,...g.hand.flat(),...g.judge.flat(),...g.equip.flatMap(e=>Object.values(e))].map(c=>c.id);
 assert.deepEqual(ids.sort((a,b)=>a-b),Array.from({length:160},(_,i)=>i),'界面操作后实体牌异常');
}
function useWithoutWalk(f,name){
 const card=f.state().hand[0].find(c=>c.t===name);
 assert.ok(card,'缺少场景手牌 '+name);
 f.click('card',card.id);
 f.document.listeners.change({target:{id:'walk',checked:false}});
 assert.ok(enabled(f,'confirm'));
 f.click('confirm');checkCards(f);
}
function pairOpening(seed,advance){
 store={};timers.clear();
 const f=fixture('#map=1&seed='+seed+'&demo=0');
 assert.ok(!enabled(f,'pair'),'未装备不能发动丈八');
 useWithoutWalk(f,'丈八蛇矛');
 assert.equal(f.state().equip[0].武器.t,'丈八蛇矛');
 if(advance){
  f.click('end');
  if(f.state().phase==='discard'){
   for(const c of f.state().hand[0].slice(4))f.click('card',c.id);
   f.click('confirm');
  }
  assert.equal(f.state().phase,'choice');
  f.click('choose',0);
  if(f.state().phase==='skillpick'){assert.equal(f.state().pending.t,'并州');f.click('pass')}
  for(let i=0;i<8&&f.state().phase==='ai';i++)f.tick();
 }
 return f;
}
for(const [seed,scene,phase] of [[5,'出牌','play'],[409,'决斗','answer'],[122,'南蛮入侵','answer'],[22818,'借刀杀人','borrow']]){
 let f=pairOpening(seed,['南蛮入侵','借刀杀人'].includes(scene));
 if(scene==='决斗')useWithoutWalk(f,'决斗');
 assert.equal(f.state().phase,phase);
 if(phase!=='play')assert.equal(f.state().pending.t,scene);
 assert.ok(enabled(f,'pair'),scene+' 缺少丈八入口');
 const before=JSON.stringify(f.state());
 const hand=Array.from(f.state().hand[0],c=>c.id);
 const [a,b,c]=hand;
 assert.ok(Number.isInteger(c));
 f.click('pair');
 assert.equal(f.state().phase,'pair');
 assert.equal(f.state().pairFrom,phase);
 assert.deepEqual(pressed(f),[],'不能带入原响应预选');
 assert.ok(!enabled(f,'confirm')&&enabled(f,'cancel'));
 f.click('card',a);f.click('cancel');
 assert.equal(JSON.stringify(f.state()),before,'取消不应扣牌或改变原响应');
 f.click('pair');f.click('card',a);
 f.document.listeners.keydown({key:'Escape',target:{tagName:'BODY'},preventDefault(){}});
 assert.equal(JSON.stringify(f.state()),before,'Esc 应退回原阶段');
 f.click('pair');f.click('card',a);
 assert.deepEqual(pressed(f),[a]);assert.ok(!enabled(f,'confirm'));
 f=fixture();
 assert.equal(f.state().phase,'pair');assert.equal(f.state().pairFrom,phase);
 assert.deepEqual(pressed(f),[a],'刷新需保留已选的第一张牌');
 assert.ok(!enabled(f,'confirm'));
 f.click('card',b);assert.ok(enabled(f,'confirm'));
 f.click('card',c);assert.deepEqual(pressed(f),[a,b],'不能继续选择第三张');
 f.click('card',b);assert.ok(!enabled(f,'confirm'));
 f.click('card',c);
 assert.deepEqual(pressed(f),[a,c]);checkCards(f);
 f=fixture();
 assert.equal(f.state().phase,'pair');assert.equal(f.state().pairFrom,phase);
 assert.deepEqual(pressed(f),[a,c],'刷新需保留两张选择');
 assert.ok(enabled(f,'confirm'));
 assert.ok(!f.els.atlas.innerHTML.includes('routevec'),'合杀不应预览走图');
 f.click('confirm');checkCards(f);
 const g=f.state();
 assert.equal(g.phase,['出牌','决斗'].includes(scene)?'play':'ai');
 assert.equal(g.slash,phase==='play'?1:0);assert.equal(g.steps,0);
 assert.equal(g.hp[0],4);assert.equal(g.hp[1],scene==='南蛮入侵'?4:3);
 assert.equal(g.equip[0].武器.t,'丈八蛇矛');
 assert.deepEqual(Array.from(g.hand[0],x=>x.id),hand.filter(id=>id!==a&&id!==c));
 for(const id of [a,c])assert.equal(g.bin.filter(x=>x.id===id).length,1);
 assert.equal(enabled(f,'pair'),scene==='决斗'&&g.hand[0].length>=2,'决斗中打出的杀不消耗出牌次数');
 assert.ok(!f.els.played.innerHTML.includes('undefined'),'合杀展示有未定义字段');
 assert.equal(JSON.stringify(fixture().state()),JSON.stringify(g),'结算后读档不应重复扣牌');
 console.log('PASS 丈八界面',scene,'双选、取消、Esc、断点续选、结算和重读');
}
const needDodge=pairOpening(5,true);
assert.equal(needDodge.state().phase,'answer');assert.equal(needDodge.state().pending.need,'闪');
assert.ok(!enabled(needDodge,'pair'),'需闪不能使用丈八');
console.log('PASS 未装备、用完杀和需要闪时均无可用的丈八入口');
