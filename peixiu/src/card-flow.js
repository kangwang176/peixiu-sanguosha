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
  clearTimeout(expire);row=[];drag=choice=null;
  for(const a of motion)a.cancel();
  motion.clear();stage.replaceChildren();$('tabletop').classList.remove('flow-playing');
 }
 window.addEventListener('resize',clear);
 document.addEventListener('visibilitychange',clear);
 reduce.addEventListener?.('change',clear);
 new MutationObserver(()=>{if(quiet())clear()}).observe(root,{attributes:true,attributeFilter:['class']});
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
  if(onCover||quiet()||!stage.animate){clear();return null}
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
  align(el,to);
  return animate(el,[
   {transform:'translate('+(from.x-to.x)+'px,'+(from.y-to.y)+'px) scale('+ratio+')'},
   {transform:'translate(0,0) scale(1)'}
  ],duration,delay,remove?()=>el.remove():null)
 }
 function equipTarget(card){
  const selector=card.p?'#theirs .feq.filled':'#handstat .slot.filled';
  return [...document.querySelectorAll(selector)].find(el=>el.querySelector('b')?.textContent===card.t)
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
 function centre(incoming){
  if(!incoming.length)return;
  clearTimeout(expire);
  // 最多保留四张，旧牌左移，新牌从刚才所在的区域加入。
  const arena=logicalRect($('tabletop').getBoundingClientRect());
  const high=point(frame(1)),low=logicalRect($('command').getBoundingClientRect()).top;
  const top=Math.min(arena.top+arena.height*.45,high?high.y+high.h/2:arena.top);
  const handH=$('cards').querySelector('.card')?.offsetHeight;
  const h=Math.floor(Math.min(170,Math.max(62,(low-top)*.57),Number.isFinite(handH)?handH:arena.height*.265,arena.width*.31));
  const gap=h*.749,cy=Math.max(arena.top+h*.54,Math.min(low-h*.52,(top+low)/2));
  for(const old of row){old.from=point(old.el);old.shifting?.cancel()}
  row.push(...incoming);
  for(const old of row.splice(0,Math.max(0,row.length-4)))old.el?.remove();
  const base=arena.left+arena.width*.5-(row.length-1)*gap*.5;
  let n=0;
  row.forEach((item,i)=>{
   const end={x:base+gap*i,y:cy,h};
   if(item.el){
    item.shifting=fly(item.el,item.from||end,end,165,0);
    return
   }
   const {card,from,label,original,linked}=item;
   const el=item.el=face(original||card,h,end,'flow-play');
   el.dataset.player=String(card.p);el.dataset.card=card.t;
   const tag=document.createElement('span');tag.className='flow-tag';tag.textContent=h<72?label.replace('裴秀·','裴·').replace('士兵·','士·'):label;
   el.appendChild(tag);
   if(original){
    const result=document.createElement('span');result.className='flow-as';result.textContent=card.t;
    el.appendChild(result)
   }
   const delay=(linked?91:0)+n++*83;
   item.shifting=fly(el,from||end,end,213,delay);
   animate(tag,[{opacity:0},{opacity:1}],124,delay+154);
   if(linked&&card.t==='铁索连环')chain(el)
  });
  $('tabletop').classList.add('flow-playing');
  // 等玩家完成选牌后再一起淡出，点击选择时无需等待任何动画。
  if(['target','harvest'].includes(g.phase))return;
  expire=setTimeout(fade,1030+Math.min(480,n*100))
 }
 function fade(){
  for(const card of row)animate(card.el,[{opacity:1},{opacity:0}],410,0,()=>card.el.remove());
  row=[];$('tabletop').classList.remove('flow-playing')
 }
 function finish(before){
  if(!before||quiet())return;
  const fresh=roundHistory.filter(c=>!before.history.has(c));
  const used=before.top!==g.top&&g.top;
  const queue=[];
  const actor=p=>point(frame(p));
  const put=(card,label,from,linked=false,original=null)=>queue.push({card,label,from:from||actor(card.p),linked,original});
  for(const card of fresh){
   const isPlay=used&&card.p===used.p&&card.id===used.id&&card.t===used.t;
   if(isPlay)targets(card,before);
   const zone=before.phase==='target'&&card.p&&before.choice;
   const from=zone||before.hand.get(card.virtual?card.subcards?.[0]:card.id)||actor(card.p);
   if(isPlay&&D.gear(card.t)&&from){
    const slot=equipTarget(card);
    if(slot&&point(slot)){toSlot(card,from,slot);continue}
   }
   const raw=before.costs.find(c=>c.id===card.id&&c.t!==card.t);
   put(card,card.tag,from,isPlay&&D.attack(card.t),raw)
  }
  if(before.phase==='target'&&before.cmd==='choose'){
   // 弃置装备和延时锦囊会直接进入弃牌堆，未必写入出牌历史。
   for(const c of before.foeZone)if(!fresh.some(f=>f.id===c.id)&&g.bin.some(b=>b.id===c.id))
    put({...c,p:1},'士兵·被弃',before.choice)
  }
  if(before.cmd==='reforge'||(before.cmd==='confirm'&&['axe','exchange','discard','fire','show'].includes(before.phase))){
   const tag=before.cmd==='reforge'?'重铸':before.phase==='show'?'展示':before.phase==='exchange'?'采风':'弃置';
   for(const c of before.costs)if(before.phase==='show'||!g.hand[0].some(b=>b.id===c.id))
    put({...c,p:0},'裴秀·'+tag,before.hand.get(c.id)||point(equipTarget(c)))
  }
  if(g.phase==='fire'&&g.pending.target===1&&g.pending.shown!==before.reveal){
   const c=g.hand[1].find(card=>D.fmt(card)===g.pending.shown);
   if(c)put({...c,p:1},'士兵·展示',actor(1))
  }
  if(['target','harvest'].includes(before.phase)&&!queue.length&&row.length)expire=setTimeout(fade,715);
  centre(queue);
  adjustHand(before,!!used||!!queue.length)
 }
 return {capture,finish,clear}
})():null;

