// 只读结算前后的快照。牌的所在区域、响应顺序、AI 时钟和存档均由对局本身决定。
// 用逻辑屏幕坐标算飞行起止位置，兼容网页横竖屏旋转和重叠手牌。
const CardFlow=hasDom?(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),root=document.documentElement;
 const stage=$('foeshow');
 stage.className='flow-stage';stage.inert=true;worldRoot().appendChild(stage);
 const quiet=()=>reduce.matches||root.classList.contains('quiet-fx')||document.hidden;
 const side=p=>$(p?'theirs':'mine'),frame=p=>side(p).querySelector('.portrait');
 const point=el=>{
  if(!el)return null;
  const r=logicalRect(el.getBoundingClientRect());
  return r.width&&r.height?{x:r.left+r.width/2,y:r.top+r.height/2,h:r.height,w:r.width}:null
 };
 const align=(el,pos)=>{el.style.left=pos.x+'px';el.style.top=pos.y+'px'};
 let row=[],expire,choice,drag;
 const motion=new Set();
 function animate(el,keys,ms,delay=0,finish=null,easing='cubic-bezier(.24,.66,.36,1)'){
  const a=el.animate(keys,{duration:ms,delay,easing,fill:'backwards'});
  motion.add(a);
  a.onfinish=()=>{motion.delete(a);finish?.()};
  a.oncancel=()=>motion.delete(a);
  return a
 }
 function clear(){
  empty();drag=choice=null;$('routeRewards')?.remove();
  clearTimeout(foeShowTimer);stage.className='flow-stage';
  for(const a of motion)a.cancel();
  motion.clear();stage.replaceChildren();$('tabletop').classList.remove('flow-playing');
 }
 window.addEventListener('resize',()=>requestAnimationFrame(sync));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(expire);else retime()});
 reduce.addEventListener?.('change',sync);
 new MutationObserver(()=>{if(row.length)sync()}).observe(root,{attributes:true,attributeFilter:['class']});
 // 必须在按钮关闭弹窗、拖影被卸下前读取起点。没有后续确认就释放坐标。
 document.addEventListener('click',e=>{
  const btn=e.target.closest('#sheet [data-c="choose"]');
  if(!btn)return;
  choice=point(btn);setTimeout(()=>{choice=null},0)
 },true);
 window.addEventListener('pointerup',e=>{
  if(dragState?.mode!=='play'||dragState.pid!==e.pointerId)return;
  drag=point(dragState.ghost);setTimeout(()=>{drag=null},0)
 },true);
 function capture(cmd,opts){
  $('routeRewards')?.remove();
  if(onCover){clear();return null}
  if(!stage.classList.contains('flow-stage'))clear();
  const hand=new Map();
  for(const el of $('cards').querySelectorAll('button[data-i]'))hand.set(+el.dataset.i,point(el));
  const costs=selectedCards();
  if(drag&&costs.length===1)hand.set(costs[0].id,drag);
  return {cmd,mode:opts.mode,phase:g.phase,pairFrom:g.pairFrom,top:g.top,hand,costs,choice,
   history:new Set(roundHistory),foeCount:g.hand[1].length,foeZone:D.board(g,1).slice(),
   harvest:g.phase==='harvest'?g.table[D.harvestBase(g)+opts.index]?.id:null,
   display:g.phase==='harvest'?g.table.slice(D.harvestBase(g)).map((card,i)=>({card,from:point(sheet.querySelector('[data-c=choose][data-i="'+i+'"] .card'))})):[],
   choiceCard:g.phase==='target'&&g.pending.t==='顺手牵羊'?opts.index:null,
   reveal:g.pending?.shown}
 }
 function layer(name,origin){
  const el=document.createElement('div');el.className=name;align(el,origin);
  stage.appendChild(el);return el
 }
 function face(card,height,pos,type){
  const el=layer('flow-face '+type,pos);el.style.setProperty('--ch',height+'px');
  el.innerHTML=card?cardView(card,-1):'<div class="fx-cardback">杀</div>';
  return el
 }
 function fly(el,from,to,duration,delay,remove=false){
  const ratio=Math.min(1.35,Math.max(.48,from.h/to.h));
  if(!el.classList.contains('flow-play'))align(el,to);
  return animate(el,[
   {transform:'translate('+(from.x-to.x)+'px,'+(from.y-to.y)+'px) scale('+ratio+')'},
   {transform:'translate(0,0) scale(1)'}
  ],duration,delay,remove?()=>el.remove():null)
 }
 function equipTarget(card){
  const selector=card.p?'#theirs .feq.filled':'#handstat .slot.filled';
  return document.querySelector(selector+'[data-equip-id="'+card.id+'"]')
 }
 function toSlot(card,from,slot){
  const end=point(slot);if(!end)return;
  const h=Math.min(145,Math.max(74,from.h)),el=face(card,h,end,'flow-equip');
  const move='translate('+(from.x-end.x)+'px,'+(from.y-end.y)+'px)';
  animate(el,[{transform:move,opacity:1},{transform:'scale(.42)',opacity:.95,offset:.86},{transform:'scale(.24)',opacity:0}],308,0,()=>el.remove());
  animate(slot,[{filter:'brightness(1.75)'},{filter:'brightness(1)'}],355,244)
 }
 function adjustHand(before,hasPlay){
  const tray=logicalRect($('tray').getBoundingClientRect());
  const elements=new Map([...$('cards').querySelectorAll('button[data-i]')].map(el=>[+el.dataset.i,el]));
  const dealt=g.hand[0].filter(c=>!before.hand.has(c.id));
  for(const card of g.hand[0]){
   const target=elements.get(card.id),end=point(target);if(!end)continue;
   if(end.x+end.w/2<tray.left||end.x-end.w/2>tray.right)continue;
   const was=before.hand.get(card.id);
   if(was){
    const dx=was.x-end.x;
    if(Math.abs(dx)>1.6)animate(target,[{translate:dx+'px 0'},{translate:'0 0'}],186,hasPlay?62:0);
    continue
   }
   // 五谷/顺手来自点选的牌。普通摸牌按实际新增编号从手牌区右上方同时落下。
   const picked=before.harvest===card.id||before.choiceCard===card.id||
    (before.choiceCard===-1&&card===dealt[0]);
   const start=picked&&before.choice||{x:Math.min(tray.right-end.w/2,end.x+end.w*.42),y:end.y-end.h*.81,h:end.h*.91};
   const ms=picked?258:221,delay=picked?0:hasPlay?167:22;
   const entering=face(card,end.h,end,'flow-deal');
   fly(entering,start,end,ms,delay,true);
   animate(entering,[{opacity:0},{opacity:1,offset:.38},{opacity:1}],ms,delay);
   // 真按钮仍在最终位置且可点击，选中、重排或重绘不会把飞牌当成一张新手牌。
   animate(target,[{opacity:0},{opacity:0,offset:.98},{opacity:1}],ms,delay,null,'linear');
  }
  const harvest=before.display.find(item=>item.from&&g.hand[1].includes(item.card));
  if(harvest){
   const foe=point(frame(1));
   if(foe){
    const dest={...foe,h:Math.min(80,foe.h*.76)},el=face(harvest.card,dest.h,dest,'flow-harvest');
    fly(el,harvest.from,dest,253,45,true);
    animate(el,[{opacity:1},{opacity:1,offset:.76},{opacity:0}],253,45,null,'linear')
   }
  }
  const taken=g.hand[1].length-before.foeCount-Number(!!harvest);
  if(taken>0){
   const deck=point($('supply')),foe=point(frame(1));if(!deck||!foe)return;
   for(let i=0;i<Math.min(2,taken);i++){
    const dest={...foe,h:Math.min(72,foe.h*.64)},back=face(null,dest.h,dest,'flow-draw');
    fly(back,deck,dest,260,55*i,true);
    animate(back,[{opacity:0},{opacity:1,offset:.18},{opacity:1,offset:.78},{opacity:0}],260,55*i)
   }
  }
 }
 function targets(card,before){
  const p=card.p,q=1-p,t=card.t;
  if(!D.attack(t)||before.pairFrom==='answer')return;
  const ids=t==='铁索连环'&&before.mode==='both'?[p,q]:
   (t==='铁索连环'||t==='火攻')&&before.mode==='self'?[p]:[q];
  const start=point(frame(p));if(!start)return;
  for(const id of ids){
   const end=point(frame(id));if(!end)continue;
   const band=layer('flow-ring',end);
   band.style.width=end.w+'px';band.style.height=end.h+'px';
   animate(band,[{opacity:1},{opacity:1,offset:.65},{opacity:0}],635,0,()=>band.remove(),'linear');
   const from=id===p?before.hand.get(card.id):start;if(!from)continue;
   const x=end.x-from.x,y=end.y-from.y;
   const line=layer('flow-link',from);
   line.style.width=Math.hypot(x,y)+'px';line.style.rotate=Math.atan2(y,x)+'rad';
   animate(line,[{scale:'0 1',opacity:0},{scale:'1 1',opacity:1,offset:.35},
    {scale:'1 1',opacity:.92,offset:.7},{scale:'1 1',opacity:0}],464,46,()=>line.remove(),'linear')
  }
 }
 function chain(el){
  // 两股交叉铁索随多目标锦囊落桌而收紧。尺寸跟牌高走，避免覆盖操作区。
  const chains=document.createElement('div');chains.className='flow-chain';
  for(const angle of [-38,38]){
   const cord=document.createElement('div');cord.style.rotate=angle+'deg';
   for(let k=0;k<9;k++)cord.appendChild(document.createElement('i'));
   chains.appendChild(cord)
  }
  el.appendChild(chains);
  animate(chains,[{opacity:0,transform:'scale(1.55)'},{opacity:1,transform:'scale(1)',offset:.36},
   {opacity:.92,transform:'scale(1.07)',offset:.67},{opacity:0,transform:'scale(.92)'}],504,313,()=>chains.remove(),'linear')
 }
 // 结算区持有的只是公开牌的视图。换弹窗、调速度、旋转或换肤都不改变牌序。
 const tray=document.createElement('div');
 tray.id='cycleTray';tray.inert=true;
 tray.setAttribute('aria-label','临时结算区');
 let leaving=null,settledAt=null,lastArrival=null;
 function empty(){
  clearTimeout(expire);leaving?.cancel();leaving=null;settledAt=lastArrival=null;
  tray.remove();tray.replaceChildren();row=[];
  $('tabletop').classList.remove('flow-playing');
  if(!onCover&&g&&!showingJudgment())renderDiscards()
 }
 // 桌面固定在士兵左侧，竖屏共用右侧空位。横屏按当前州实际地块留白选边，
 // 空间不够时使用顶栏牌序。整个周期（包括最后亮牌）都不回落到地图中央。
 const rect=el=>logicalRect(el.getBoundingClientRect());
 function tableDock(){
  const arena=rect($('tabletop')),atlas=$('atlas'),supply=rect($('supply'));
  const hero=rect(frame(1)),land=root.classList.contains('mob-land');
  const count=row.length;
  const marker=point($('playDock'));
  if(marker){
   const {w,h,x,y}=marker,cardW=h*135/190;
   // 以相同高度叠放长连锁，保护每张牌的花色点数，不让新增牌挤小整组。
   const stride=Math.min(cardW+h*.048,(w-cardW-2)/Math.max(1,count-1));
   if(stride<cardW*.32)return ledger('play',x-w/2,y-h/2,x+w/2,y+h/2);
   return {dock:'play',cols:count,h,x,y,stride}
  }
  const shared=parseFloat(getComputedStyle($('playDock')).height);
  let best=null;
  function fit(dock,l,t,r,b,cap){
   const width=r-l,height=b-t;
   if(width<40||height<48)return;
   for(let cols=count;cols>=1;cols--){
    const lines=Math.ceil(count/cols);
    // 与 CSS 中的牌宽、间距和边距相同。标题只放在有额外空间的大牌上。
    const w=cols*(135/190+.048)+.066,k=lines*1.048+.066;
    const h=Math.floor(Math.min(cap,shared>=46?shared:cap,(width-7)/w,(height-7)/k));
    if(h<46)continue;
    const label=h>=85&&height>=h*k+29;
    const score=h/(1+.25*(lines-1));
    if(!best||score>best.score+1)best={dock,cols,h,label,score,x:(l+r)/2,y:(t+b+(label?20:0))/2}
   }
  }
  if(!land){
   // offsetTop 不受卷轴开合时 scaleY 的影响。
   const top=arena.top+4,bottom=arena.top+atlas.offsetTop-4;
   const tokens=[...$('theirs').querySelectorAll('.judge-side .jtok')].map(rect);
   const l=Math.max(hero.right,...tokens.map(q=>q.right))+6,r=arena.right-5;
   fit('foe',l,top,supply.left-5,bottom,138);
   fit('foe',l,supply.bottom+3,r,bottom,138);
   return best||ledger('foe',l,supply.bottom+3,r,bottom)
  }
  const tools=rect(document.querySelector('.tabletools'));
  if(folded){
   fit('fold',tools.right+5,arena.top+4,supply.left-5,rect($('minimap')).top-4,126)
  }else{
   const head=rect(atlas.querySelector('.maphead')),foot=rect(atlas.querySelector('.mapfooter'));
   const tiles=[...atlas.querySelectorAll('.tile:not(.rock),.hintpanel,.handhint')].map(rect);
   const bottom=arena.top+atlas.offsetTop+atlas.offsetHeight-8;
   const top=tools.bottom+4;
   fit('east',Math.max(...tiles.map(q=>q.right))+5,Math.max(top,supply.bottom+3),foot.left-4,bottom,96);
   fit('west',head.right+4,top,Math.min(...tiles.map(q=>q.left))-5,bottom,96)
  }
  if(best)return best;
  const bar=rect(document.querySelector('.world>header'));
  return ledger('bar',rect(document.querySelector('.court-seal')).right+5,bar.top+1,
   rect(document.querySelector('.world>header nav')).left-5,bar.bottom-1)
 }
 // 小屏长连锁不把牌面压成难辨的小图。颜色及「裴 / 兵」标出来源，依序排版。
 function ledger(dock,l,t,r,b){
  const w=Math.max(36,Math.floor(r-l)),height=Math.max(18,Math.floor(b-t));
  const n=row.length,lines=Math.max(1,Math.min(Math.floor((height-4)/17),Math.ceil(n*54/w)));
  const cols=Math.ceil(n/lines),cell=Math.floor((w-4)/cols);
  const h=Math.max(12,Math.min(23,Math.floor((height-4)/lines)));
  return {dock,cols,cell,h,x:(l+r)/2,y:(t+b)/2}
 }
 function positionTray(host){
  const inJudge=host.id==='judgment',dialog=host===sheet||inJudge;
  tray.dataset.state=currentCycle?.pending||inJudge?'结算中':'已结算';
  let layout;
  if(dialog){
   const area=host.clientWidth-64,vh=worldRoot().clientHeight;
   const maxH=Math.min(100,Math.max(49,vh*.142));
   const cols=Math.max(1,Math.min(row.length,Math.floor(area/(.76*Math.min(66,maxH)))));
   const lines=Math.ceil(row.length/cols);
   const h=Math.floor(Math.min(maxH,area/(cols*.76),Math.max(maxH,vh*.26)/(lines*1.06)));
   layout={dock:'dialog',cols:inJudge?row.length:cols,h};
   tray.style.left='';tray.style.top='';
   const after=host.querySelector(inJudge?'.judge-main':'.sheethead');
   if(after.nextElementSibling!==tray)after.after(tray)
  }else{
   layout=tableDock();
   if(tray.parentElement!==host)host.appendChild(tray);
   align(tray,layout)
  }
  const {dock,cols,h,cell,label,stride}=layout;
  tray.style.gridTemplateColumns=stride&&cols>1?'repeat('+(cols-1)+','+stride+'px) var(--cw)':'';
  tray.dataset.dock=dock;
  tray.dataset.small=h<79?'1':'0';
  tray.classList.toggle('caption',!!label);
  tray.classList.toggle('ledger',!!cell);
  tray.style.setProperty('--cols',cols);
  tray.style.setProperty('--height',inJudge?'var(--table-card-h)':h+'px');
  if(cell){
   tray.style.setProperty('--cell',cell+'px');
   for(const {el,card} of row){
    const name=card.t,who=card.p?'兵':'裴',rank=card.s&&card.r?suit[card.s]+card.r:'';
    const short=({顺手牵羊:'顺手',过河拆桥:'过拆',无懈可击:'无懈',借刀杀人:'借刀',万箭齐发:'万箭',南蛮入侵:'南蛮',无中生有:'无中'})[name]||name;
    const full=who+' '+(rank?rank+' ':'')+name;
    const brief=who+' '+short;
    const text=cell>=full.length*10+4?full:cell>=brief.length*10+3?brief:short;
    el.dataset.face=text;
    el.style.setProperty('--ink-size',Math.min(13,h-3,Math.floor((cell-3)/text.length))+'px')
   }
  }
 }
 // 只重新排版，不重新计时。路线提示可能改变横屏可用的左右空白。
 function reposition(){
  if(row.length&&tray.isConnected&&!showingJudgment())positionTray(tray.parentElement)
 }
 function centre(items,host=null,instant=false){
  if(!items.length){empty();return}
  clearTimeout(expire);
  const modal=sheet.open&&sheet.dataset.lock==='1'&&currentCycle?.pending;
  host=host||(modal?sheet:quiet()?worldRoot():stage);
  const inDialog=host===sheet||host.id==='judgment';
  const moving=!instant&&!quiet()&&!inDialog&&!!stage.animate;
  if(leaving||row[0]?.card!==items[0].card)empty();
  const positions=row.map(item=>point(item.el));
  const sameHost=tray.parentElement===host&&!tray.classList.contains('ledger');
  for(const item of row)item.shifting?.cancel();
  while(row.length>items.length)row.pop().el.remove();
  const old=row.length;
  for(const item of items.slice(old)){
   const {card,label,original}=item;
   const el=item.el=document.createElement('div');
   el.className='flow-face flow-play';
   el.innerHTML=card.asSkill?'<div class="card virtual" role="img" aria-label="视为'+esc(card.t)+'">'+plateArt(card.t)+'</div>':cardView(original||card,-1);
   el.dataset.player=String(card.p);el.dataset.card=card.t;
   const tag=document.createElement('span');tag.className='flow-tag';tag.textContent=label;
   tag.dataset.short=card.p?'士兵':'裴秀';el.appendChild(tag);
   if(original){
    const result=document.createElement('span');result.className='flow-as';result.textContent=card.t;
    el.appendChild(result)
   }
   tray.appendChild(el);row.push(item)
  }
  positionTray(host);
  $('tabletop').classList.add('flow-playing');
  $('playDock').dataset.state=tray.dataset.state;
  if(!showingJudgment())renderDiscards();
  let arrival=0,delay=0;
  if(moving&&!tray.classList.contains('ledger')){
   row.forEach((item,i)=>{
    const end=point(item.el);if(!end)return;
    if(i<old){
     if(sameHost&&positions[i])item.shifting=fly(item.el,positions[i],end,165,0);
     return
    }
    // 同次提交的代价一起到达，只给双方接续的响应留一个短拍。
    if(i===old)delay=item.linked?91:0;
    else if(item.card.p!==row[i-1].card.p||!item.label?.endsWith('弃置'))delay+=aiSpeed==='fast'?145:275;
    arrival=Math.max(arrival,delay+213);
    item.shifting=fly(item.el,item.from||end,end,213,delay);
    animate(item.el.querySelector('.flow-tag'),[{opacity:0},{opacity:1}],124,delay+154);
    if(item.linked&&item.card.t==='铁索连环')chain(item.el)
   })
  }
  if(row.length>old)lastArrival=performance.now()+arrival;
  if(host.id!=='judgment')retime()
 }
 function retime(){
  clearTimeout(expire);
  if(!row.length||leaving||currentCycle?.pending||holdsCards()||document.hidden||showingJudgment())return;
  // 只对最后一张新牌留阅读时间。已经看过的牌在选牌或尽览结束后迅速收起。
  // AI 的思考间隔保持独立，调速、重排和旋转不会重新获得整段展示时间。
  const now=performance.now();
  settledAt??=now;
  const fast=aiSpeed==='fast';
  const until=Math.max(settledAt+(fast?155:290),lastArrival+(fast?480:780));
  expire=setTimeout(fade,Math.max(0,until-now))
 }
 function fade(){
  if(!row.length||leaving)return;
  if(quiet()||!stage.animate)return empty();
  leaving=animate(tray,[{opacity:1},{opacity:0}],110,0,empty)
 }
 function views(cards){return cards.map(card=>({card,label:card.tag}))}
 function judge(box,cards){centre(views(cards||[]),box,true)}
 function sync(){
  if(onCover||showingJudgment())return;
  if(currentCycle?.pending)centre(views(currentCycle.cards),null,true);
  else if(row.length&&!leaving)centre(row.slice(),null,true);
  else if(leaving)reposition()
 }
 function finish(before){
  const animated=!quiet()&&!!stage.animate;
  const used=before.top!==g.top&&g.top;
  const {batch=[],judgments=[]}=before;
  const fresh=currentCycle?.cards||roundHistory.filter(c=>!before.history.has(c)&&!batch.length&&!judgments.length);
  // 判定弹窗已展示过的牌不再重飞一次。仍需响应（例如八卦阵未生效）则保留原链。
  const replayed=judgments.length&&!currentCycle?.pending&&
   fresh.every(c=>judgments.some(j=>j.cards?.includes(c)));
  const queue=[];
  for(const card of replayed?[]:fresh){
   const isPlay=used&&card.p===used.p&&card.id===used.id&&card.t===used.t;
   const linked=isPlay&&D.attack(card.t);
   if(isPlay&&animated)targets(card,before);
   const zone=before.phase==='target'&&card.p&&before.choice;
   const from=zone||before.hand.get(card.virtual?card.subcards?.[0]:card.id)||point(frame(card.p));
   if(isPlay&&D.gear(card.t)&&from&&animated){
    const slot=equipTarget(card);
    if(slot&&point(slot))toSlot(card,from,slot)
   }
   const raw=before.costs.find(c=>c.id===card.id&&c.t!==card.t);
   queue.push({card,label:card.tag,from,linked,original:raw})
  }
  if(!currentCycle&&!batch.length&&(before.cmd==='reforge'||(before.cmd==='confirm'&&before.phase==='exchange'))){
   const tag=before.cmd==='reforge'?'重铸':before.phase==='exchange'?'采风':'弃置';
   for(const c of before.costs)if(!g.hand[0].some(b=>b.id===c.id))
    queue.push({card:{...c,p:0},label:'裴秀·'+tag,from:before.hand.get(c.id)||point(equipTarget(c))})
  }
  centre(queue);
  if(animated){
   // 弃置直接进入弃牌区。使用相同时间轴，移动同一批可见实体牌，不复制牌面。
   const active=batch.concat(judgments.map(j=>j.card));
   for(const c of active){
    const target=$('played').querySelector('[data-id="'+c.id+'"]');
    const to=point(target);if(!to||!target.querySelector('.card').getClientRects().length)continue;
    const from=batch.includes(c)?before.hand.get(c.id)||point(frame(before.discarder)):null;
    const move=from?'translate('+(from.x-to.x)+'px,'+(from.y-to.y)+'px)':'translateY(-8px)';
    animate(target,[{transform:move,opacity:.5},{transform:'none',opacity:1}],aiSpeed==='fast'?160:230)
   }
   adjustHand(before,!!used||!!queue.length)
  }
 }
 function dismiss(){$('routeRewards')?.remove();if(!currentCycle?.pending)fade()}
 return {capture,finish,clear,retime,judge,sync,dismiss,reposition,onTable:()=>row.map(item=>item.card)}
})():null;
