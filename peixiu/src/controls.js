// 保留完整提示，收起详情后沿用原选牌及当前响应阶段。
let promptDetail=null;
function showPromptDetail(){
 if(!promptDetail)return;
 const {title,msg}=promptDetail;
 const cards=selectedCards();
 const preview=cards.length?`<div class="prompt-cards">${cards.map(c=>cardView(c,-1)).join('')}</div>`:'';
 const path=predicted();
 const result=path?`<div class="prompt-path"><strong>第 ${g.pos+1} 格 → 第 ${path.pos+1} 格</strong>${path.taken.map(i=>{
  const c=D.map(g).cities[i];return `<span>${esc(c.name)} · ${esc(cityText(c))}</span>`
 }).join('')}</div>`:'';
 modal(esc(title),`<section class="prompt-detail">${preview}<div><p>${esc(msg)}</p>${result}</div></section><div class="buttons">${btn('close','继续对局','teal')}</div>`);
}
function shortRoute(s,step){
 const m=D.map(g);
 const hits=step.taken.map(i=>{
  const c=m.cities[i];
  return c.name+(c.type==='draw'?'摸'+c.n:c.type==='heal'?'回'+c.n:'向'+dir[c.dir]+c.n+'格');
 });
 return (step.path.length?`向${dir[s]} · 落在第 ${step.pos+1} 格`:'已到边界')+(hits.length?' · '+hits.join('、'):'');
}
const singleCardPhases=['play','answer','rescue','counter','borrow','fire','show'];
const canConfirmCard=c=>!!c&&!D.reason(g,c,convert);
function nudgeCard(el,why){
 if(el&&hasDom){
  el.classList.remove('nope');void el.offsetWidth;el.classList.add('nope');
  setTimeout(()=>el.classList.remove('nope'),280);
 }
 if(why)toast(why);
 sfx('unpick');
}
function renderCommand(){
 let title='',msg='',ops='',msgHtml='',compactMsg='',blockedCard=false;const n=selected.length,c=first(),pc=previewCard();
 const whySel=c?D.reason(g,c,convert):'',playable=!!c&&!whySel;
 switch(g.phase){
  case 'play':{
   const a=predicted(),t=convert&&playable?'杀':pc?.t;
   title=pc?suit[pc.s]+' '+t:g.drunk?'酒效生效':'出牌阶段';
   if(c&&whySel){
    blockedCard=true;
    msg=`${whySel} · ${info[c.t]}`;
    compactMsg=whySel;
   }else{
    msg=pc?(a?`结算后可向${dir[pc.s]}${a.path.length?'行进':'（已到边界）'}${a.taken.length?'，途经 '+a.taken.map(i=>D.map(g).cities[i].name).join('、'):''} · `:'')+info[t]:(convert?'选择一张黑色牌当杀使用。':g.drunk?'本回合下一张杀伤害加一。':g.demo&&g.round===1&&g.played===0&&g.m===0&&g.finished===0&&!g.swapped?'选 ♦ 顺手牵羊，双击/上拖或点「确定」向北走到雁门。':'请选择一张卡牌（支持双击或上拖直接出牌）');
    if(a)compactMsg=shortRoute(pc.s,a);
    else if(g.demo&&!pc&&!convert&&g.round===1&&g.played===0&&g.m===0&&g.finished===0&&!g.swapped&&!g.drunk)compactMsg='选 ♦ 顺手牵羊，点「确定」前往雁门';
   }
   ops=btn('confirm','确定','primary',!playable)+btn('clear','取消','',!c&&!convert)+btn('end','结束','endturn')+
    btn('sort','整理手牌','arrange',false,'aria-keyshortcuts="S" title="切换类型与花色排序（S）"');break}
  case 'jinlan':{
   const s=g.pending.s,a=Terrain.step(D.map(g),g.pos,g.mask,s);
   const hitCities=a.taken.length?'，途经 '+a.taken.map(i=>D.map(g).cities[i].name+'('+cityText(D.map(g).cities[i])+')').join('、'):'（不经过未绘城市）';
   title='尽览 '+suit[s];
   msg=`是否向${dir[s]}出发${hitCities}？共行进 ${a.path.length} 格，落在第 ${a.pos+1} 格。`;
   compactMsg=shortRoute(s,a);
   ops=btn('confirm','发动尽览','primary')+btn('pass','不移动');break}
  case 'pair':{
   const src=g.pairFrom==='play'?'出牌':g.pending.t;
   title='丈八蛇矛';msg=src+' · 选两张手牌当杀，已选 '+n+'/2。无花色，不走图。';
   ops=btn('confirm',g.pairFrom==='answer'?'打出杀':'使用杀','primary',n!==2)+btn('cancel','取消');break}
  case 'exchange':{
   const cut=new Set(selectedCards().map(c=>c.s));
   const rest=[...'ULDR'].filter(s=>!cut.has(s));
   title='采风';
   msg=n===0?'选手牌或左下装备，换取本次未弃的花色。':rest.length?`已选 ${n} 张，将换回 ${rest.map(s=>suit[s]).join(' ')}。`:'四种花色都已选中，将无法换回任何牌。';
   const pills=[...'ULDR'].map(s=>`<span class="cfsuit ${'UL'.includes(s)?'red':''} ${cut.has(s)?'cut':'keep'}" title="${dir[s]} · ${cut.has(s)?'已弃（不会换回）':'可换回'}">${suit[s]}</span>`).join('');
   msgHtml=`${esc(msg)}<span class="cfsuits" aria-hidden="true">${pills}</span>`;
   ops=(Object.keys(g.equip[0]).length?btn('equipmenu','选装备','equipmenu'):'')+btn('confirm',rest.length?'换牌 '+n+' 张':'仅弃牌',rest.length?'primary':'danger',!n)+btn('cancel','取消');break}
  case 'discard':title='弃牌阶段';msg=`手牌上限 ${D.handLimit(g,0)}，请选择 ${outstanding()} 张弃置（已选 ${n} 张）。`;ops=btn('confirm','确认弃牌','primary',outstanding()!==n)+btn('auto','建议弃牌');break;
  case 'ai':title='士兵行动';msg=g.journal.at(-1)?.msg||'士兵正在思考出牌…';ops=btn('journal','查看战报');break;
  case 'choice':title='茂著';msg='选择一项本回合解锁的临时技能。';ops=btn('again','选择技能','primary');break;
  case 'counter':{
   const x=g.pending;title='无懈可击';
   const target=x.target===undefined?'':'对'+(x.target?'士兵':'裴秀');
   const face=x.t==='五谷丰登'?' 明牌 '+g.table.slice(D.harvestBase(g),g.table.length-(x.counters?.length||0)).map(D.fmt).join('、'):'';
   if(c&&whySel){blockedCard=true;msg=whySel+' · '+(x.negated?'反制无懈，让':'抵消')+'「'+x.t+'」'+target+'的效果。';compactMsg=whySel}
   else msg=(x.negated?'反制无懈，让':'抵消')+'「'+x.t+'」'+target+'的效果。'+face;
   ops=(!g.turn&&hasDom?btn('confirm','无懈·走图','primary',!playable)+btn('confirmNoWalk','无懈·不走','',!playable):btn('confirm','无懈可击','primary',!playable))+btn('pass','不响应');break}
  case 'show':title=g.pending.p===0?'火攻自己':'火攻';msg=g.pending.p===0?'请选择一张自己的手牌展示（随后可决定是否弃同花色牌）。':'请选择一张手牌展示给士兵。';ops=btn('confirm','展示手牌','primary',!playable);break;
  case 'fire':{
   const selfFire=g.pending.target===0;
   title=selfFire?'火攻自己 · 是否弃牌':'火攻 · 是否弃牌';
   if(c&&whySel){blockedCard=true;msg=`${whySel} · 需弃 ${suit[g.pending.s]} 手牌，也可不弃牌。`;compactMsg=whySel}
   else msg=(selfFire?'你展示 ':'士兵展示 ')+g.pending.shown+'。可弃一张 '+suit[g.pending.s]+' 手牌对'+(selfFire?'自己':'士兵')+'造成 1 点火焰伤害，也可不弃牌。';
   ops=btn('confirm','弃牌造成伤害','primary',!playable)+btn('pass','不弃牌');break}
  case 'borrow':title='借刀杀人';if(c&&whySel){blockedCard=true;msg=whySel+' · 对士兵使用一张杀，或交出武器。';compactMsg=whySel}else msg='对士兵使用一张杀，或交出武器。';ops=btn('confirm','出杀','primary',!playable)+btn('pass','交出武器');break;
  case 'axe':title='贯石斧';msg='弃两张手牌使本次杀命中（已选 '+n+'/2 张）。';ops=btn('confirm','弃牌','primary',n!==2)+btn('pass','放弃');break;
  case 'ice':title='寒冰剑';msg='可放弃伤害，改为弃掉士兵至多两张牌。';ops=btn('confirm','弃对方牌','primary')+btn('pass','造成伤害');break;
  case 'target':case 'harvest':title=g.phase==='target'?g.pending.t:'五谷丰登';msg='请选择一张牌。';ops=btn('again','选牌','primary');break;
  case 'answer':case 'rescue':{
   const dying=g.phase==='rescue',p=g.pending,match=g.hand[0].filter(c=>!D.reason(g,c));
   title=dying?'濒死求救':(p.t==='决斗'&&p.counterCard?`决斗 · 士兵已打出 ${p.counterCard} 反击`:p.t+' · 响应');
   if(c&&whySel){
    blockedCard=true;
    msg=`${whySel} · ${dying?`需 ${1-g.hp[0]} 点回复，请选桃或酒自救。`:`需打出「${p.need}」，放弃将受 ${p.n} 点伤害。`}`;
    compactMsg=whySel;
   }else{
    msg=dying?`需 ${1-g.hp[0]} 点回复，使用桃或酒自救。`:`${p.counterCard?'士兵用 '+p.counterCard+' 反击了决斗！':''}${match.length?'请继续打出':D.canPair(g)?'可用丈八打出':'手中没有'}「${p.need}」，放弃将受 ${p.n} 点伤害。`;
   }
   ops=(match.length||c?btn('confirm',dying?'使用'+(playable?c.t:'救援牌'):'打出'+p.need,'primary',!playable):'')+btn('pass',dying?'放弃自救':'承受伤害','danger');break}
  case 'end':title=g.won===0?'胜利':'落败';msg=`第 ${g.round} 轮，绘制 ${g.cities} 城。`;ops=btn('again','查看结算')+btn('new','新对局','primary')
 }
 // 只在主动开启路线提示时提醒，仍由玩家决定要不要走。
 const next=hint&&['play','jinlan'].includes(g.phase)?predicted():null;
 const stuck=next?.path.length>0&&Terrain.solve(D.map(g),next.pos,next.mask)===null;
 if(stuck){
  compactMsg='落点无解 · '+compactMsg;
  msg='按此路线落位后，无法走完本州剩余城市。'+msg;
 }
 if(D.canPair(g))ops=btn('pair','丈八蛇矛','spear')+ops;
 const paused=g.phase==='ai'||g.phase==='end';
 const ribbon=$('phaseribbon');
 if(ribbon){
  ribbon.textContent=phaseName[g.phase]||'出牌阶段';
  ribbon.className='phaseribbon'+(g.turn?' other':['answer','rescue','counter','discard','fire','borrow','jinlan'].includes(g.phase)?' warn':'');
 }
 promptDetail={title,msg};
 const label=compactMsg?`<span class="long-msg">${esc(msg)}</span><span class="short-msg">${esc(compactMsg)}</span>`:msgHtml||esc(msg);
 $('command').innerHTML=`<button type="button" data-c="prompt-info" class="message${stuck?' blocked-route':''}${blockedCard?' unplayable':''}" aria-haspopup="dialog" aria-label="查看完整提示，${esc(title+' '+msg)}" title="查看完整提示"><strong>${esc(title)}</strong>${blockedCard?'<em class="lock-pill">暂不可用</em>':''}<span>${label}</span><i aria-hidden="true">详</i></button><div aria-hidden="true" class="timertrack${paused?' paused':''}"><div class="timerfill"></div></div><div class="buttons">${ops}</div>`;
 $('live').textContent=title+' '+msg;
}
function modal(title,body,locked=false){
 hideCityTip();hideCardTip();clearTimeout(timer);sheet.dataset.lock=locked?'1':'0';
 sheet.innerHTML=`<div class="sheethead"><h2 id="popupTitle">${title}</h2>${locked?'':'<button aria-label="关闭" data-c="close">×</button>'}</div>${body}`;
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0
}
function closeModal(){if(sheet.open)sheet.close();if(onCover)return describeSession();renderCardTip();schedule()}
function schedule(){
 clearTimeout(timer);if(g.phase==='ai'&&!sheet.open)timer=setTimeout(()=>go('tick'),hasDom?1250:840)
}
function displayPop(){
 if(hasDom&&typeof showHandChoice==='function'&&showHandChoice())return;
 if(g.phase==='target'){
  const list=D.board(g,1).map(c=>btn('choose',D.fmt(c)+' · '+c.kind,'',false,`data-i="${c.id}"`));
  if(g.hand[1].length)list.unshift(btn('choose','随机手牌 × 1','primary',false,'data-i="-1"'));
  modal(g.pending.t,`<p>选择士兵的一张牌。</p><div class="buttons">${list.join('')}</div>`,true)
 }
 if(g.phase==='harvest'){
  modal('五谷丰登',`<p>选择一张加入手牌。其余明牌按目标顺序结算，未分配的牌弃置。</p><div class="choosegrid">${g.table.slice(D.harvestBase(g)).map((c,i)=>`<button class="pick" data-c="choose" data-i="${i}"><b>${D.fmt(c)}</b><span>${info[c.t]}</span></button>`).join('')}</div>`,true)
 }

 if(g.phase==='choice')modal('茂著 · 择一研习',`<p>本回合共解锁 ${g.pool.length} 项。${g.pool.length>3?'随机列出三项，':''}所选技能持续到你下回合结束。</p><div class="choosegrid">${g.offers.map((b,i)=>`<button class="pick" data-c="choose" data-i="${i}"><b>${b.name}${skillBadge(b.name)}</b><span>${talents[b.key][0]}</span></button>`).join('')}</div>`,true);
 if(g.phase==='end')modal(g.won===0?'舆图告成 · 胜利':'惜败 · 再整行囊',`<div class="end-crest ${g.won===0?'triumph':''}"><span>${g.won===0?'胜':'败'}</span><div><b>${D.map(g).name}</b><small>${g.won===0?'舆图告成':'再整行囊'} · 士兵初始 ${D.maxHp(g,1)} 体力</small></div></div><p>${g.won===0?'士兵':'裴秀'}体力耗尽，无人救援，对局结束。</p><div class="stats"><b>${g.round} 轮</b><b>${g.steps} 次走图</b><b>${g.cities} 座城市</b><b>${g.finished} 幅完整地图</b></div><div class="buttons">${btn('close','回看牌局')}${btn('replay','同局重练','teal')}${btn('new','新对局','primary')}</div>`)
}
function speaker(){
 $('audio').innerHTML=glyph('M3 9h4l5-5v16l-5-5H3z '+(sound?'M16 8q4 4 0 8 M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6'));$('audio').title=sound?'关闭音效':'开启音效';$('audio').setAttribute('aria-pressed',sound)
}
function render(pop=false){
 $('stage').innerHTML=`<b>第 ${g.round} 轮</b><i class="line"></i><strong class="${g.turn?'other':''}">${phaseName[g.phase]}</strong>`;
 renderSide(0);renderSide(1);renderMap();renderCommand();renderHand();speaker();
 if(pop)displayPop();schedule()
}
function resetUI(){
 selected=[];hoverId=null;convert=false;plan=true;hideCityTip();hideCardTip();
 if(['answer','rescue','counter','borrow','fire'].includes(g.phase)){
  const c=g.hand[0].find(x=>!D.reason(g,x));if(c)selected=[c.id]
 }
}
let warned=false;
function save(){
 if(protectOriginal)return;
 try{
  if(!validSave(g)){
   if(!warned){warned=true;toast('本次进度校验失败，已保留上次有效存档。')}
   return
  }
  // 多选断点必须整组有效，避免丢掉一张后错误恢复为另一种选择。
  const cap=({pair:2,axe:2,exchange:160,discard:outstanding()}[g.phase]??1);
  const persistSel=selected.length<=cap&&new Set(selected).size===selected.length&&
    selected.every(id=>ownCards().some(c=>c.id===id&&!D.reason(g,c,convert)))?selected:[];
  const raw=JSON.stringify({version:4,g,sound,folded,roundHistory,selected:persistSel,convert,plan,walkAsk,hint,sortMode});
  if(verifiedRaw&&raw!==verifiedRaw){
   try{localStorage.setItem(previousKey,verifiedRaw)}catch{/* 备份空间不足时仍尝试保存当前有效进度 */}
  }
  localStorage.setItem(scriptKey,raw);verifiedRaw=raw;warned=false
 }
 catch{if(!warned){warned=true;toast('浏览器未能存档，关闭前请留意进度。')}}
}
function go(cmd,opts={}){
 const flow=hasDom&&typeof CardFlow!=='undefined'?CardFlow.capture(cmd,opts):null;
 if(sheet.open)sheet.close();
 const before={m:g.m,n:g.cities,steps:g.steps,finished:g.finished,mask:g.mask,hp:[...g.hp],h0:g.hand[0].length,h1:g.hand[1].length,phase:g.phase,sw:g.swapped,binLen:g.bin.length};
 const beforeFoeHand=new Map(g.hand[1].map(c=>[c.id,c]));
 const beforeFoeEquip=new Set(Object.values(g.equip[1]).map(c=>c.id));
 const oldTop=g.top,oldRound=g.round,oldPhase=g.phase,response=first();
 const walkOpt=opts.walk!==undefined?opts.walk:(plan?(walkAsk&&g.phase!=='counter'?'ask':true):false);
 D.act(g,cmd,selected,{walk:walkOpt,convert,...opts});resetUI();
 if(hasDom&&g.cities>before.n)SealBook.record(before,g);

 // 追踪本步对手打出的牌、响应牌、重铸牌和丢入弃牌堆的牌
 const newBinCards=g.bin.length>=before.binLen?g.bin.slice(before.binLen):g.bin.slice();
 const foeToBin=newBinCards.filter(c=>beforeFoeHand.has(c.id));
 const foeToTable=g.table.filter(c=>beforeFoeHand.has(c.id));
 const foeToEquip=Object.values(g.equip[1]).filter(c=>beforeFoeHand.has(c.id)&&!beforeFoeEquip.has(c.id));

 if(g.top&&oldTop!==g.top){
  const isEq=['武器','防具','防御马','进攻马','宝物'].includes(Junzheng.kinds[g.top.t]);
  const tag=g.top.p?(isEq?'士兵·装备':'士兵·出牌'):(isEq?'裴秀·装备':'裴秀');
  roundHistory=[...roundHistory.slice(-3),{...g.top,tag}];
 }
 if(['answer','rescue','counter','borrow'].includes(oldPhase)&&cmd==='confirm'&&response){
  roundHistory=[...roundHistory.slice(-3),{...response,p:0,tag:'裴秀·响应'}];
 }

 // 士兵弃牌、响应（闪/无懈/桃/酒/杀）或重铸：全部纳入可见出牌历史并在桌面中央清晰展示！
 const foePlayedTop=g.top&&oldTop!==g.top&&g.top.p===1;
 const foeDiscarded=oldPhase==='ai'&&g.turn===0&&foeToBin.length>0&&!foePlayedTop;
 if(foeDiscarded){
  for(const dc of foeToBin)roundHistory=[...roundHistory.slice(-3),{...dc,p:1,tag:'士兵·弃牌'}];
  sfx('play');
 }else if(!foePlayedTop&&(foeToBin.length||foeToTable.length||foeToEquip.length)){
  const shownFoe=foeToEquip.length?foeToEquip:foeToTable.length?foeToTable:foeToBin;
  const lastLog=g.journal.at(-1)?.msg||'';
  const isReforge=oldPhase==='ai'&&shownFoe.length===1&&shownFoe[0].t==='铁索连环'&&lastLog.includes('重铸');
  const isStripped=oldPhase==='target'||oldPhase==='ice'||lastLog.includes('士兵被弃掉了');
  const isDuelCounter=oldPhase==='answer'&&g.pending?.t==='决斗'&&shownFoe.some(x=>D.isSha(x.t));
  const verb=foeToEquip.length?'装备':isReforge?'重铸':isStripped?'被弃置':isDuelCounter?'反击决斗':'响应';
  const tag=isReforge?'士兵·重铸':isStripped?'士兵·被弃':isDuelCounter?'士兵·决斗':'士兵·'+verb;
  for(const fc of shownFoe)roundHistory=[...roundHistory.slice(-3),{...fc,p:1,tag}];
  if(isDuelCounter)sfx('slash');
 }

 // 真实打牌视听反馈（飞牌、指示线、扣血震动、回血光效、摸牌动画）
 const playedCard=(oldTop!==g.top&&g.top)?g.top:(['answer','rescue','counter','borrow'].includes(oldPhase)&&cmd==='confirm'&&response?{...response,p:0}:null);
 if(playedCard){
  const fromEl=playedCard.p?$('theirs'):$('mine');
  const isEquip=['武器','防具','防御马','进攻马','宝物'].includes(Junzheng.kinds[playedCard.t]);
  if(D.isSha(playedCard.t)){
   sfx('slash');
   if(hasDom&&!playedCard.p&&typeof LiveSkin!=='undefined')LiveSkin.burst('attack',playedCard.t);
   if(playedCard.t==='火杀'||playedCard.t==='雷杀')showBanner(playedCard.t+'！',playedCard.t==='火杀'?'crimson':'');
  }else if(playedCard.t==='闪'){sfx('dodge');spawnFloat(fromEl,'闪！','banner')}
  else if(isEquip)sfx('equip');
  else if(playedCard.t==='无懈可击'){sfx('trick');showBanner('无懈可击！','jade')}
  else if(playedCard.t==='酒'){sfx('trick');spawnFloat(fromEl,'酒！','fire')}
  else if(['决斗','万箭齐发','南蛮入侵','火攻'].includes(playedCard.t)){sfx('trick');showBanner(playedCard.t+'！','crimson')}
  else if(['桃园结义','五谷丰登'].includes(playedCard.t)){sfx('trick');showBanner(playedCard.t+'！','jade')}
  else if(['锦囊','延时'].includes(Junzheng.kinds[playedCard.t]))sfx('trick');
  else sfx('play');
 }
 for(const p of [0,1]){
  const delta=g.hp[p]-before.hp[p];
  if(delta<0){
   const lastMsg=g.journal.at(-1)?.msg||'';
   const dmgCls=lastMsg.includes('火焰')?'fire':lastMsg.includes('雷电')?'thunder':'dmg';
   shakeUnit(p,false);spawnFloat($(p?'theirs':'mine'),String(delta),dmgCls);sfx('damage');
  }else if(delta>0){
   shakeUnit(p,true);spawnFloat($(p?'theirs':'mine'),'+'+delta,'heal');sfx('heal');
  }
 }
 if(before.m!==g.m&&g.turn===0){
  const full=before.phase!=='ai';
  toast((full?'全图完成':'新回合')+' · 展开'+D.map(g).name+'，采风可用');
  showBanner(full?'全图绘毕 · '+D.map(g).name:'展开 '+D.map(g).name,'jade');
  sfx('newmap');
 }else if(g.cities>before.n){
  toast(g.journal.slice(-Math.min(3,g.cities-before.n)).map(j=>j.msg).join(' '));
  if(before.m===g.m){
   const curMap=D.map(g);
   curMap.cities.forEach((city,idx)=>{
    if((g.mask&(1<<idx))&&!(before.mask&(1<<idx))){
     const label=city.type==='draw'?`${city.name} +${city.n}牌`:city.type==='heal'?`${city.name} +${city.n}血`:`${city.name} ${shiftWord[city.dir]}${city.n}`;
     setTimeout(()=>spawnCityFx(city.pos,label),80);
    }
   });
  }
  sfx('city');
 }else if(!playedCard&&!foeDiscarded&&cmd!=='tick')sfx('play');
 if(before.phase==='exchange'&&cmd==='confirm'){
  const cf=[...g.journal].reverse().find(j=>j.msg.startsWith('采风'));
  toast(cf?cf.msg:g.journal.at(-1).msg);

 }
 if(before.phase!=='end'&&g.phase==='end')sfx(g.won===0?'win':'loss');
 save();render(true);
 if(flow)CardFlow.finish(flow);
 if(hasDom&&typeof JourneyFX!=='undefined')JourneyFX.after(before);
 if(hasDom&&typeof LiveSkin!=='undefined'){
  const playedSha=playedCard&&!playedCard.p&&D.isSha(playedCard.t);
  if(!playedSha){
   if((before.m!==g.m&&g.turn===0)||(before.phase==='choice'&&cmd==='choose'))LiveSkin.burst('skill','茂著');
   else if(g.steps>before.steps)LiveSkin.burst('skill','尽览');
   else if(!before.sw&&g.swapped)LiveSkin.burst('skill','采风');
  }
 }
}
function newGame(cfg){if(hasDom)document.activeElement?.blur?.();clearTimeout(timer);if(hasDom&&typeof CardFlow!=='undefined')CardFlow.clear();sheet.close();g=makeGame(cfg);roundHistory=[];folded=false;pane=0;logFilter=0;setLocalHash();resetUI();save();render();sfx('start')}
function pickCard(id){
 const c=ownCards().find(x=>x.id===id);if(!c)return;
 const why=D.reason(g,c,convert);
 const on=selected.includes(id);
 if(['exchange','discard','axe','pair'].includes(g.phase)){
  if(why){toast(why);return}
  if(!on&&['pair','axe'].includes(g.phase)&&selected.length>=2){toast('请先取消一张牌。');return}
  if(!on&&g.phase==='discard'&&selected.length>=outstanding()){toast('已经选够了，可先取消一张。');return}
  selected=on?selected.filter(x=>x!==id):[...selected,id]
 }else if(singleCardPhases.includes(g.phase)){
  selected=on?[]:[id];
 }else{
  if(why){toast(why);return}
  selected=on?[]:[id];
 }
 sfx(on?'unpick':'pick');save();render();
}
function canQuickPlay(c){
 if(!c||D.reason(g,c,convert))return false;
 return ['play','answer','rescue','counter','borrow','fire','show'].includes(g.phase);
}
function quickPlay(id){
 const c=ownCards().find(x=>x.id===id);
 if(!canQuickPlay(c))return;
 selected=[id];
 click(g.phase==='counter'&&!g.turn&&hasDom&&!plan?'confirmNoWalk':'confirm');
}
function showRules(focus=''){
 const intro=`<p>你是魏势力武将<b>裴秀（${peixiuOfficial.title}）</b>，先手对战一名男性士兵。双方均为 4 体力、4 张初始手牌，每次摸牌阶段正常摸 2 张，茂著补花色单独从牌堆底结算。将对方体力降至 0 且其无法自救即可获胜。</p>
 <h3>一局怎么打</h3><p>单击手牌抬起预览走图路线与目标，<b>双击手牌</b>或<b>向上拖拽出牌</b>可直接打出，也可点「确定」。攻击与干扰默认指向唯一对手。通常每回合限一张杀。结束回合按提示弃至手牌上限，再选择一项临时技能。士兵会自动行动。受攻击时可选牌响应，也可以承受伤害。濒死时可用桃或酒自救。</p>`;
 const a=`<h3>茂著</h3><p class="skillbox">${fmtSkill(peixiuOfficial.mao)}</p><p class="skilltip">操作说明：开局及绘完当前地图后自动从牌堆底补齐缺花色并展开新图；进图解锁州技、过城解锁城技。回合结束时至多随机展示三项，选定一项持续至自己下回合结束；主动技能在右下技能区发动。</p>`;
 const b=`<h3>尽览</h3><p class="skillbox">${fmtSkill(peixiuOfficial.jin)}</p><p class="skilltip">操作说明：<b>${sts('R')} 东　${sts('L')} 西　${sts('D')} 南　${sts('U')} 北</b>。蓝衣行者为当前位置，使用牌并结算后沿对应方向直行至山地或边界并依序结算沿途城市（每图每城仅一次）。出牌前可勾选/取消「走图」或切换「询问走图 / 自动走图」；己方回合内使用无懈可击、躲杀的闪或自救桃酒也可走图；决斗与南蛮打出的杀、无花色丈八转化、重铸与弃牌不触发尽览。点城市可看效果，路线提示给出忽略手牌的最短走法，预览落点无解时会提醒。点指令栏的「详」可展开完整牌效和走图信息。</p>`;
 const c=`<h3>采风</h3><p class="skillbox">${fmtSkill(peixiuOfficial.cai)}</p><p class="skilltip">操作说明：出牌阶段点「采风」，可选取手牌或自己的装备（已装备牌点左下栏，窄屏点「选装备」）。优先从牌堆、不足时从弃牌堆随机获得非本次弃置花色的牌；若同时弃置四种花色则获得 0 张。展开新地图后可再次发动。</p>`;
 const pool=`<h3>本回合已解锁 ${g.pool.length} 项</h3>${g.pool.map(x=>`<p><b>${x.name}</b>　${talents[x.key][0]}</p>`).join('')}`;
 const title=focus==='mao'?'茂著 · 技能说明':focus==='jin'?'尽览 · 采风 · 技能说明':'单挑演练 · 规则';
 modal(title,focus==='mao'?a+pool:focus==='jin'?b+c:intro+a+b+c+`<details><summary>查看 ${Object.keys(info).length} 种牌的效果</summary>${Object.entries(info).map(([n,d])=>`<p><b>${n}</b>　${d}</p>`).join('')}</details>
 <h3>演练范围</h3><p>默认地图参考十六州路线资料，州技和城技按本练习器的双人规则结算。点「推演」可换起点试算，不会改动牌局。牌堆含 104 张标准牌、4 张 EX 和 52 张军争牌（另含地图专属宝物【虚妄之冕】【螭纹玉佩】）。点右上角「第 N 轮 / 剩余牌」查完整牌表。装备和延时锦囊留在角色区域，点立绘查看。伤害、判定和反制按双人演练规则结算。五谷丰登、桃园结义和铁索连环按目标分别结算无懈。部分装备自动发动。装备丈八蛇矛后，出牌或应对决斗、南蛮入侵、借刀杀人时，点「丈八蛇矛」选两张手牌合杀。可按 Esc 退回。</p><p>FreeKill v0.5.25 的标准与军争牌包在构建时转换，游戏运行时无需安装客户端。上游 Lua 源码及 GPL 许可随源码包提供。</p><p>允许浏览器存储时，刷新后点「继续游戏」可回到原局。快捷键支持数字 1–9 选牌，回车确认，Esc 取消选牌，支持双击与上拖出牌。</p>`)
}
function setup(pickIdx=-1,layout='reference',demo=g.demo&&pickIdx===0,soldierHp=onCover?4:D.maxHp(g,1)){
 const preset=layout==='compact'||layout==='classic'?layout:'reference';
 modal('开始新对局',`<section class="game-setup${onCover?' cover-setup':''}">
   <div class="duel-title">
    <div class="art-preview me" aria-hidden="true"></div>
    <div><b>裴秀</b><span>我方 · 先手</span></div>
    <i aria-hidden="true">对</i>
    <div><b>士兵</b><span>电脑 · 后手</span></div>
    <div class="art-preview bot" aria-hidden="true"></div>
   </div>
   <label class="formrow">地图布局<select id="lselect"><option value="reference">十六州 · 参考站格号</option><option value="compact" ${preset==='compact'?'selected':''}>旧版简图 · 5×5</option><option value="classic" ${preset==='classic'?'selected':''}>原练习图 · 7×5</option></select></label><label class="formrow">起始地图<select id="mselect"><option value="-1" ${pickIdx===-1?'selected':''}>随机一州</option>${Terrain.maps.map((m,i)=>`<option value="${i}" ${i===pickIdx?'selected':''}>${m.name}</option>`).join('')}</select></label>
 <label class="formrow">起手牌<select id="dselect"><option value="0">随机发牌</option><option value="1" ${demo?'selected':''}>教学手牌</option></select></label>
   <div class="formrow soldier-row">
    <label for="soldierHp">士兵体力</label>
    <div class="soldier-config">
     <button type="button" data-step="-1" aria-label="减少士兵体力">−</button>
     <input id="soldierHp" type="number" min="1" max="99" step="1" required inputmode="numeric" value="${soldierHp}" aria-describedby="foeHand">
     <button type="button" data-step="1" aria-label="增加士兵体力">＋</button>
     <output id="foeHand" for="soldierHp">起手 ${soldierHp} 张</output>
    </div>
   </div>
   <p class="setup-note">军争 160 张 · 裴秀起手 4 张。士兵起手牌数等于初始体力（1～99）。${onCover?'':'重练沿用原开局。'}</p>
   <p class="replace-note">${onCover?'':`开始或重练将替换当前对局（${D.map(g).name} · 第 ${g.round} 轮）。`}</p>
   <div class="buttons">${btn('close','取消')}${onCover?'':btn('replay','同局重练')}${btn('start','开始对局','primary')}</div>
  </section>`);
 if(hasDom){
  const hp=$('soldierHp'),out=$('foeHand'),keys=sheet.querySelectorAll('button[data-step]');
  const update=()=>{
   const v=hp.valueAsNumber,valid=hp.validity.valid;
   out.textContent=valid?'起手 '+v+' 张':'1～99 整数';
   out.classList.toggle('invalid',!valid);
   hp.setAttribute('aria-invalid',String(!valid));
   keys[0].disabled=v<=1;keys[1].disabled=v>=99;
   sheet.querySelector('[data-c="start"]').disabled=!valid;
  };
  hp.oninput=update;
  for(const key of keys)key.onclick=()=>{
   hp.value=Math.min(99,Math.max(1,Math.round(hp.valueAsNumber||4)+Number(key.dataset.step)));update()
  };
  update();
 }
 if(onCover)showReplaceNote(sheet.querySelector('.replace-note'),readSlot())
}
function showLog(){
 modal('对局战报',`<div class="journal">${g.journal.slice().reverse().map(x=>`<div class="${x.t}"><small>第 ${x.r} 轮</small>${esc(x.msg)}</div>`).join('')}</div>`)
}
function atlas(){
 modal('十六州 · 练习图录',`<p>选择一州作为新对局的起点。步数按初始位置计算，不考虑手牌限制。当前为${g.reference?'十六州参考图':g.compact?'旧版简图':'原练习图'}。</p><div class="buttons">${btn('study','自由推演 · 不改动当前对局','teal')}</div><div class="choosegrid">${(g.reference?Terrain.provinceOrder:Terrain.maps.map((_,i)=>i)).map(i=>{const m=(g.reference?Terrain.reference:g.compact?Terrain.compact:Terrain.maps)[i];return `<button class="pick" data-c="setmap" data-i="${i}"><b>${m.name}</b><span>${g.reference?'第 '+(m.start+1)+' 格起　':''}${m.cities.length} 城　最短 ${Terrain.solve(m)?.length??'—'} 步　${m.cities.filter(c=>c.type==='draw').reduce((a,c)=>a+c.n,0)} 张奖励牌 ${g.m===i?' · 当前':''}<br>州技：${talents[m.name]?.[0]||''}</span></button>`}).join('')}</div>`)
}
function click(cmd,i){
 if(extraCalls(cmd,i))return;
 if(cmd==='court')return Court.open();
 if(cmd==='stamps')return SealBook.open();
 if(cmd==='close')return closeModal();
 if(cmd==='prompt-info')return showPromptDetail();
 if(cmd==='audio'){sound=!sound;if(hasDom)Court.rememberAudio(sound);sfx('pick');speaker();save();toast(sound?'音效已开启':'音效已关闭');return}
 if(cmd==='card')return pickCard(i);
 if(cmd==='equipmenu'&&g.phase==='exchange'){
  return modal('采风 · 选择装备','<p>点选装备可加入或移出本次弃牌。</p><div class="choosegrid">'+
   Object.values(g.equip[0]).map(c=>btn('cost',(selected.includes(c.id)?'已选　':'')+D.fmt(c),selected.includes(c.id)?'primary':'',false,'data-i="'+c.id+'"')).join('')+'</div>')
 }
 if(cmd==='cost'&&g.phase==='exchange'){if(sheet.open)sheet.close();return pickCard(i)}
 if(cmd==='clear'){selected=[];convert=false;save();return render()}
 if(cmd==='pair')return go('pair');
 if(cmd==='end')return go('end');
 if(cmd==='exchange')return go(g.phase==='exchange'?'cancel':'exchange');
 if(singleCardPhases.includes(g.phase)&&['confirm','confirmNoWalk'].includes(cmd)&&!canConfirmCard(first()))return;
 if(cmd==='confirm'&&g.phase==='exchange'&&new Set(selectedCards().map(c=>c.s)).size===4){
  return modal('四种花色已齐',`<p>此次采风将弃掉 ${selected.length} 张牌，换回 0 张。是否继续？</p><div class="buttons">${btn('close','重新选牌')}${btn('empty','仍然弃牌','danger')}</div>`)
 }
 if(cmd==='confirm'&&g.phase==='play'&&!convert&&first()?.t==='火攻'&&hasDom){
  const canFoe=g.hand[1].length>0,canSelf=g.hand[0].length>=2;
  if(canFoe&&canSelf){
   return modal('火攻 · 选择目标',`<p>火攻可对任意一名有手牌的角色（包括自己）使用。展示手牌后可自由选择是否弃置同花色牌。</p><div class="buttons">${btn('fireFoe','对士兵使用','primary')}${btn('fireSelf','对自己使用','teal')}${btn('close','取消')}</div>`)
  }
  if(!canFoe&&canSelf)return go('confirm',{mode:'self'});
 }
 if(cmd==='fireFoe')return go('confirm',{mode:''});
 if(cmd==='fireSelf')return go('confirm',{mode:'self'});
 if(cmd==='confirm'&&g.phase==='play'&&!convert&&first()?.t==='铁索连环'){
  return modal('铁索连环',`<p>选择要切换连环状态的角色。重铸可摸一张牌，不触发走图。</p><p>裴秀　${g.chain[0]?'已连环':'未连环'}　　士兵　${g.chain[1]?'已连环':'未连环'}</p><div class="buttons">${btn('linkFoe','士兵','primary')}${btn('linkSelf','裴秀')}${btn('linkBoth','双方')}${btn('reforge','重铸','teal')}</div>`)
 }
 if(cmd==='reforge')return go('reforge');
 if(['linkFoe','linkSelf','linkBoth'].includes(cmd))return go('confirm',{mode:cmd==='linkBoth'?'both':cmd==='linkSelf'?'self':''});
 if(cmd==='empty')return go('confirm',{empty:true});
 if(g.phase==='counter'&&!g.turn&&hasDom&&['confirm','confirmNoWalk'].includes(cmd))return go('confirm',{walk:cmd==='confirm'});
 if(cmd==='fullscreen')return showScreenMenu();
 if(['screen-landscape','screen-portrait','screen-exit'].includes(cmd)){
  closeModal();
  return cmd==='screen-exit'?leaveScreen():chooseScreen(cmd.slice(7))
 }
 if(cmd==='quicknew'){newGame({compact:!!g.compact,reference:!!g.reference,start:-1,demo:false,soldierHp:D.maxHp(g,1)});toast('随机新局 · 展开'+D.map(g).name);return}
 if(cmd==='walkmode'){walkAsk=!walkAsk;save();renderMap();toast(walkAsk?'尽览：出牌后询问是否走图':'尽览：出牌后自动走图');return}
 if(['confirm','cancel','pass','active'].includes(cmd))return go(cmd);
 if(cmd==='choose')return go(cmd,{index:i});
 if(cmd==='auto'){
  selected=g.hand[0].slice().sort((a,b)=>D.value(a)-D.value(b)).slice(0,outstanding()).map(c=>c.id);save();return render()
 }
 if(cmd==='sort'){
  const next=i===0?'type':i===1?'suit':(sortMode==='type'?'suit':'type');
  sortHand(next);sfx('pick');save();renderHand();
  toast(sortMode==='type'?'已按类型整理（基本 · 锦囊 · 装备）':'已按花色整理（♦ ♥ ♣ ♠）');
  return
 }
 if(cmd==='hint'){if(!hint)folded=false;hint=!hint;save();renderMap();renderCommand();renderCardTip();return}
 if(cmd==='maps')return atlas();
 if(cmd==='study-open')return setup(i);
 if(cmd==='new')return setup();
 if(cmd==='setmap')return setup(i,mapVersion(g));
 if(cmd==='start')return startConfiguredGame();
 if(cmd==='replay')return newGame({compact:!!g.compact,reference:!!g.reference,start:g.requestedMap??g.start,demo:g.demo,seed:g.initial,soldierHp:D.maxHp(g,1)});
 if(cmd==='journal')return showLog();
 if(cmd==='again')return displayPop();
 if(cmd==='counts')return modal('军争 · 160 张',`<div class="stats"><b>牌堆 ${g.pile.length}</b><b>手牌 ${g.hand.flat().length}</b><b>场上 ${[...D.board(g,0),...D.board(g,1),...g.table].length}</b><b>弃牌 ${g.bin.length}</b></div><div class="buttons">${btn('catalog','查看完整牌表','primary')}</div><h3>弃牌堆 · 最近弃置在前</h3><p>${g.bin.slice().reverse().map(c=>D.fmt(c)).join('　')||'暂无弃牌'}</p>`);
 if(['rules','mao','jin'].includes(cmd))return showRules(cmd==='rules'?'':cmd);
 if(cmd==='city'){
  const c=D.map(g).cities[i],b=D.keys(g.m,i,g.compact,g.reference);
  const trial=g.reference?`<div class="buttons">${btn('study-at','从本格推演','teal',false,'data-i="'+c.pos+'"')}${btn('close','返回对局')}</div>`:'';
  return modal(c.name+((g.mask&(1<<i))?' · 已绘制':''),`<p>第 ${c.pos+1} 格，经过时${cityText(c)}。每图仅触发一次。</p><h3>解锁的临时技能</h3><p>${talents[b.key][0]}回合结束时有机会选取。</p>${trial}`)
 }
 if(cmd==='buff'){
  if(convert){convert=false;selected=[];save();return render()}
  const b=g.buff,op=D.able(g)?btn(b.key==='凉州'?'convert':'active',actText(b.key),'primary'):'';
  return modal('临时技能 · '+b.name,`<p>${talents[b.key][0]}</p><p>${b.used?'本次技能已经生效。':g.turn?'持续至你的下回合结束。':'持续至本回合结束。'}</p><div class="buttons">${btn('close','关闭')}${op}</div>`)
 }
 if(cmd==='convert'){sheet.close();selected=[];convert=true;save();render()}
}

/* ===== 真实打牌手感：双击出牌 & 向上拖拽甩牌（仅真实浏览器生效，不影响无头替身测试） ===== */
let dragState=null,suppressClick=false,lastCardClick=null;
if(hasDom){
 /* 桌面悬停手牌实时预览走图路线与目标，悬停地图城池显示城技说明 */
 $('cards').addEventListener('pointerover',e=>{
  if(dragState?.active||e.pointerType==='touch'||g.phase!=='play'||selected.length)return;
  const b=e.target.closest('button[data-c="card"]');
  const id=b?Number(b.dataset.i):null;
  if(id===hoverId)return;
  hoverId=id;renderMap();renderSide(1);renderCommand();renderFeed();
 });
 $('cards').addEventListener('pointerleave',()=>{
  if(hoverId===null)return;
  hoverId=null;if(!selected.length){renderMap();renderSide(1);renderCommand();renderFeed()}
 });
 $('atlas').addEventListener('pointerover',e=>{
  if(e.pointerType==='touch')return;
  const b=e.target.closest('button[data-c="city"]');
  if(b)showCityTip(b);else hideCityTip();
 });
 $('atlas').addEventListener('pointerleave',hideCityTip);
 // 横向拖动只调整位置。上拖仍是出牌手势，按下时不改选择、手牌或存档。
 const tray=$('tray'),strip=$('cards');
 const point=e=>toWorldPt(e.clientX,e.clientY);
 let swipe=null;
 function swallowClick(){
  lastCardClick=null;suppressClick=true;
  setTimeout(()=>{suppressClick=false},90)
 }
 function disarm(st){
  clearTimeout(st.hold);
  st.el.classList.remove('ready-move')
 }
 function validHand(st){
  return st.el.isConnected&&!sheet.open&&!onCover&&g.phase===st.phase&&
   g.hand[0].length===st.ids.length&&g.hand[0].every((c,i)=>c.id===st.ids[i])
 }
 function targetIndex(st,pt){
  const r=logicalRect(tray.getBoundingClientRect());
  if(pt.x<r.left||pt.x>r.right||pt.y<r.top||pt.y>r.bottom)return -1;
  // 叠牌时只按可见部分判定，计算使用未位移的布局坐标，避免预览来回跳动。
  const x=pt.x-logicalRect(strip.getBoundingClientRect()).left;
  let i=st.slots.length-1;
  while(i>0&&x<st.slots[i])i--;
  return i
 }
 function previewOrder(st){
  const to=targetIndex(st,st.pt);
  if(to===st.to)return;
  st.to=to;
  const from=st.from;
  st.nodes.forEach((el,i)=>{
   const dest=to<0?i:i>from&&i<=to?i-1:i<from&&i>=to?i+1:i;
   el.style.setProperty('--slide',(st.slots[dest]-st.slots[i])+'px')
  });
  strip.classList.toggle('insertion',to!==-1);
  if(to!==-1)strip.style.setProperty('--insert',st.slots[to]+'px')
 }
 function edgeScroll(st){
  st.frame=0;
  if(st!==dragState||!st.el.isConnected||st.to<0)return;
  const r=logicalRect(tray.getBoundingClientRect()),x=st.pt.x,edge=Math.min(32,r.width*.09);
  const shift=x<r.left+edge?-1:x>r.right-edge?1:0;
  const before=tray.scrollLeft;
  if(!shift)return;
  tray.scrollLeft+=shift*6;
  if(before!==tray.scrollLeft){previewOrder(st);st.frame=requestAnimationFrame(()=>edgeScroll(st))}
 }
 function startDrag(st,mode){
  disarm(st);swipe=null;st.active=true;st.mode=mode;lastCardClick=null;hideCardTip();
  if(st.el.hasPointerCapture&&!st.el.hasPointerCapture(st.pid)){
   try{st.el.setPointerCapture(st.pid)}catch{} // 设备可能已取消本次触控
  }
  if(mode==='order'){
   st.nodes=[...strip.querySelectorAll('button[data-c=card]')];
   st.slots=st.nodes.map(el=>el.offsetLeft);
   st.from=st.ids.indexOf(st.id);
   strip.classList.add('reordering');
  }else if(!selected.includes(st.id)){
   selected=[st.id];renderMap();renderSide(1);renderCommand()
  }
  document.querySelectorAll('.fx-flycard.drag-ghost').forEach(n=>n.remove());
  st.el.classList.add('dragging');
  const gh=document.createElement('div');
  gh.className='fx-flycard drag-ghost';
  gh.style.setProperty('--cw',st.w+'px');gh.style.setProperty('--ch',st.h+'px');
  gh.innerHTML=cardView(st.card,-1);
  gh.style.left=(st.x0-st.ox)+'px';gh.style.top=(st.y0-st.oy)+'px';
  gh.style.transition='none';gh.style.zIndex='45';
  (worldRoot()||document.body).appendChild(gh);
  st.ghost=gh;sfx('pick')
 }
 // 快速横滑保留看牌功能，按住后再横拖才整理。单指逻辑坐标兼容横竖屏旋转。
 tray.addEventListener('touchmove',e=>{
  if((quarterTurn||dragState?.active||swipe?.active)&&e.touches.length===1&&e.cancelable)e.preventDefault()
 },{passive:false});
 tray.addEventListener('contextmenu',e=>{if(dragState?.touch)e.preventDefault()});
 strip.addEventListener('dragstart',e=>e.preventDefault());
 tray.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||!e.isPrimary||(!quarterTurn&&!dragState?.touch))return;
  if(tray.scrollWidth>tray.clientWidth)swipe={...point(e),pid:e.pointerId,scroll:tray.scrollLeft,active:false}
 });
 strip.addEventListener('pointerdown',e=>{
  if(dragState||e.isPrimary===false||e.button!==0||onCover||sheet.open)return;
  const b=e.target.closest('button[data-c="card"]');
  if(!b)return;
  const id=Number(b.dataset.i),card=g.hand[0].find(x=>x.id===id);
  if(!card)return;
  const r=logicalRect(b.getBoundingClientRect()),pt=point(e);
  const st=dragState={id,card,el:b,previous:selected.slice(),pid:e.pointerId,x0:pt.x,y0:pt.y,ox:pt.x-r.left,oy:pt.y-r.top,w:r.width,h:r.height,
   ids:g.hand[0].map(c=>c.id),phase:g.phase,touch:e.pointerType==='touch',active:false,ghost:null,
   canMove:g.hand[0].length>1&&!['end','ai'].includes(g.phase)};
  if(st.touch&&st.canMove)st.hold=setTimeout(()=>{
   if(st===dragState&&!st.active&&validHand(st)){
    st.ready=true;st.el.classList.add('ready-move')
   }
  },300)
 });
 window.addEventListener('pointermove',e=>{
  const st=dragState,pt=point(e);
  if(swipe&&swipe.pid===e.pointerId&&!st?.ready){
   const dx=pt.x-swipe.x,dy=pt.y-swipe.y;
   if(!swipe.active&&Math.max(Math.abs(dx),Math.abs(dy))<9)return;
   if(swipe.active||Math.abs(dx)>Math.abs(dy)){
    if(st)disarm(st);
    swipe.active=true;dragState=null;tray.scrollLeft=swipe.scroll-dx;
    return
   }
   swipe=null
  }
  if(!st||e.pointerId!==st.pid)return;
  const dx=pt.x-st.x0,dy=pt.y-st.y0;
  if(!st.active){
   if(Math.max(Math.abs(dx),Math.abs(dy))<9)return;
   if(!validHand(st)){disarm(st);dragState=null;return}
   if(Math.abs(dx)>Math.abs(dy)&&st.canMove&&(!st.touch||st.ready)){
    startDrag(st,'order')
   }else if(dy<=-9&&-dy>=Math.abs(dx)){
    if(canQuickPlay(st.card)){
     startDrag(st,'play')
    }else{
     const why=D.reason(g,st.card,convert)||'该牌当前不可打出';
     disarm(st);dragState=null;swipe=null;swallowClick();
     nudgeCard(st.el,why);
     return
    }
   }else{
    disarm(st);dragState=null;swipe=null;swallowClick();return
   }
  }
  st.pt=pt;
  const gh=st.ghost;
  gh.style.left=(pt.x-st.ox)+'px';
  gh.style.top=(pt.y-st.oy-(st.mode==='order'?6:0))+'px';
  if(st.mode==='order'){
   gh.style.transform='scale(1.035)';
   previewOrder(st);
   if(!st.frame&&tray.scrollWidth>tray.clientWidth)st.frame=requestAnimationFrame(()=>edgeScroll(st));
   return
  }
  gh.style.transform='scale(1.06) rotate('+Math.max(-14,Math.min(14,dx*.08))+'deg)';
  $('tabletop').classList.toggle('drop-ready',pt.y<logicalRect(tray.getBoundingClientRect()).top-14)
 });
 const endDrag=e=>{
  if(swipe&&swipe.pid===e.pointerId){
   if(swipe.active&&e.type==='pointerup')swallowClick();
   swipe=null
  }
  const st=dragState;
  if(!st||e.pointerId!==st.pid)return;
  dragState=null;disarm(st);
  if(!st.active)return;
  if(st.frame)cancelAnimationFrame(st.frame);
  $('tabletop').classList.remove('drop-ready');
  st.el.classList.remove('dragging');st.ghost?.remove();
  swallowClick();hoverId=null;
  const ok=e.type==='pointerup'&&validHand(st);
  if(st.mode==='order'){
   strip.classList.remove('reordering','insertion');strip.style.removeProperty('--insert');
   st.nodes.forEach(el=>el.style.removeProperty('--slide'));
   if(ok){
    const to=targetIndex(st,point(e));
    if(to>=0&&to!==st.from){
     const hand=g.hand[0],moved=hand.splice(st.from,1)[0];
     hand.splice(to,0,moved);save()
    }
   }
   if(st.el.isConnected&&!onCover){renderHand();renderCommand();renderMap();renderSide(1)}
   return
  }
  if(!ok){
   if(st.el.isConnected){selected=st.previous.filter(id=>ownCards().some(c=>c.id===id));render()}
   return
  }
  if(point(e).y<logicalRect(tray.getBoundingClientRect()).top-14)quickPlay(st.id);
  else render()
 };
 const cancelGesture=()=>{
  swipe=null;
  if(dragState)endDrag({type:'pointercancel',pointerId:dragState.pid})
 };
 window.addEventListener('pointerup',endDrag);
 window.addEventListener('pointercancel',endDrag);
 window.addEventListener('blur',cancelGesture);
 window.addEventListener('resize',cancelGesture);
 document.addEventListener('keydown',e=>{
  if(!dragState?.active)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.key==='Escape')cancelGesture()
 },true);
 document.addEventListener('fullscreenchange',screenChanged);
 document.addEventListener('webkitfullscreenchange',screenChanged);
 window.addEventListener('orientationchange',()=>{refreshScreen();setTimeout(refreshScreen,140)});
 window.visualViewport?.addEventListener?.('resize',refreshScreen);
 $('events').addEventListener('scroll',syncFeedPosition,{passive:true});
 $('tray').addEventListener('scroll',renderCardTip,{passive:true});

 // 顶部对局计时器（使用 setInterval，不影响测试框架的 setTimeout 队列）
 if(typeof setInterval==='function'){
  const updateClock=()=>{
   const el=$('matchclock');if(!el)return;
   el.title='本地时间';
   el.textContent=new Date().toTimeString().slice(0,8);
  };
  updateClock();setInterval(updateClock,1000);
 }
}

if(typeof CardArt!=='undefined')CardArt.init();
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-c]');
 if(!b||b.disabled||(suppressClick&&b.dataset.c==='card'))return;
 const cmd=b.dataset.c,id=Number(b.dataset.i);
 // 首击重绘后，原按钮已被替换。使用浏览器记下的点击次数并核对实体编号。
 const repeat=cmd==='card'&&e.detail===2&&lastCardClick===id;
 lastCardClick=cmd==='card'&&e.detail===1?id:null;
 if(repeat){
  const card=ownCards().find(c=>c.id===id);
  if(canQuickPlay(card))return quickPlay(id);
  if(card&&singleCardPhases.includes(g.phase)){
   nudgeCard(b,D.reason(g,card,convert)||'该牌当前不可打出');
   return
  }
 }
 click(cmd,id);
});
document.addEventListener('change',e=>{if(['walk','foldwalk'].includes(e.target.id)&&mayWalk()){plan=e.target.checked;save();renderMap();renderCommand();renderCardTip()}});
sheet.addEventListener('cancel',e=>{e.preventDefault();if(sheet.dataset.lock!=='1')closeModal()});
sheet.addEventListener('click',e=>{if(e.target!==sheet||sheet.dataset.lock==='1')return;const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()});
$('tray').addEventListener('wheel',e=>{
 const tray=$('tray');
 if(e.deltaY&&tray.scrollWidth>tray.clientWidth&&Math.abs(e.deltaX)<Math.abs(e.deltaY)){tray.scrollLeft+=e.deltaY;e.preventDefault()}
},{passive:false});
document.addEventListener('keydown',e=>{
 if(!sheet.open&&e.key==='Escape'&&screenChoice){e.preventDefault();leaveScreen();return}
 if(onCover||sheet.open||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.repeat){if(e.key==='Enter')e.preventDefault();return}
 if(/^[1-9]$/.test(e.key)){
  const c=g.hand[0][Number(e.key)-1];
  if(c){
   e.preventDefault();
   // 避免按数字选牌后回车再次激活刚才用过的菜单或随机重开。
   document.activeElement?.blur?.();
   pickCard(c.id);
   if(selected.includes(c.id)){
    const action=g.phase==='counter'&&!g.turn&&!plan?'confirmNoWalk':'confirm';
    $('command').querySelector('[data-c="'+action+'"]:not(:disabled)')?.focus({preventScroll:true});
   }
  }
  return
 }
 if(e.key==='Escape'){if(['exchange','pair'].includes(g.phase))go('cancel');else if(g.phase==='jinlan')go('pass');else click('clear')}
 if(e.key==='Enter'&&!['BUTTON','INPUT','SELECT'].includes(e.target.tagName)){
  e.preventDefault();
  const cmd=g.phase==='counter'&&!g.turn&&!plan?'confirmNoWalk':'confirm';
  $('command').querySelector('[data-c="'+cmd+'"]:not(:disabled)')?.click()
 }
 if((e.key==='s'||e.key==='S')&&!['INPUT','SELECT'].includes(e.target.tagName))click('sort',NaN);
 if((e.key==='h'||e.key==='H')&&!['INPUT','SELECT'].includes(e.target.tagName))click('hint');
 if((e.key==='e'||e.key==='E')&&g.phase==='play'&&!['INPUT','SELECT'].includes(e.target.tagName))click('end');
});
window.addEventListener('resize',refreshScreen);
let onCover=hasDom&&!!$('welcome');
function leaveCover(){
 onCover=false;
 if(hasDom&&$('welcome'))$('welcome').hidden=true;
 syncOrientation();
}
function playable(slot){
 const u=slot.cache?.g;
 return u&&u.phase!=='end'?u:null;
}
// 页面自己生成的地址用于续局。手动打开的练习链接才预填新对局。
function coverPreset(){
 return window.history.state?.peixiuGame?null:initialSpec();
}
function describeSession(){
 if(!onCover)return;
 const slot=readSlot(),u=playable(slot);
 $('continueGame').hidden=!u;
 $('continueNote').textContent=u?
  (slot.damaged?'备份 · ':'')+D.map(u).name+' · 第 '+u.round+' 轮 · '+phaseName[u.phase]:
  slot.unavailable?'本地存储不可用，进度无法保存':slot.damaged?'存档异常，暂无可恢复的进度':'裴秀对士兵 · 单人演练';
 const note=sheet.querySelector('.cover-setup .replace-note');
 if(note)showReplaceNote(note,slot);
}
function showReplaceNote(note,slot){
 const u=playable(slot);
 note.hidden=!u&&!slot.damaged;
 note.textContent=u?`确认开始后将替换${slot.damaged?'可恢复的备份':'当前存档'}（${D.map(u).name} · 第 ${u.round} 轮）。`:
  slot.damaged?'当前存档无法恢复，开始新局时将尝试保留异常记录。':'';
}
function continueGame(){
 if(!onCover)return;
 const slot=readSlot();
 if(!playable(slot)){describeSession();toast('没有可继续的存档');return}
 // 显式续局以实际存档为准，不按地址中的练习参数重新发牌。
 if(!restore(null,slot)){toast('无法还原该局，原存档已保留。');return}
 if(hasDom&&Court.audioChoice!==null)sound=Court.audioChoice;
 leaveCover();render(true);save()
}
function startConfiguredGame(){
 const soldierHp=hasDom?$('soldierHp').valueAsNumber:4;
 if(!Number.isInteger(soldierHp)||soldierHp<1||soldierHp>99)return;
 const cfg={compact:$('lselect').value!=='classic',reference:$('lselect').value==='reference',
  start:Number($('mselect').value),soldierHp,demo:$('dselect').value==='1'};
 if(onCover){
  const slot=readSlot(),preset=coverPreset();
  if(preset&&preset.start===cfg.start&&preset.demo===cfg.demo&&mapVersion(preset)===mapVersion(cfg))cfg.seed=preset.seed;
  prepareSlot(slot);
  if(slot.cache){
   sound=!!slot.cache.sound;
   if(typeof slot.cache.walkAsk==='boolean')walkAsk=slot.cache.walkAsk;
  }
  if(hasDom&&Court.audioChoice!==null)sound=Court.audioChoice;
  leaveCover();
  if(protectOriginal)toast('存档异常且无法备份，已暂停自动保存。');
 }
 newGame(cfg)
}
syncOrientation();CustomArt.init();
if(onCover){
 describeSession();
 $('startGame').addEventListener('click',()=>{
  const cfg=coverPreset();
  setup(cfg?.start??-1,cfg?mapVersion(cfg):'reference',cfg?.demo??false,cfg?.soldierHp??4);
 });
 $('continueGame').addEventListener('click',continueGame);
 window.addEventListener('storage',e=>{if(!e.key||[scriptKey,previousKey].includes(e.key))describeSession()});
 window.addEventListener('pageshow',describeSession);
}else{
 restore();render(true);save()
}
window.addEventListener('hashchange',()=>{if(onCover)return describeSession();const cfg=initialSpec();if(cfg)newGame(cfg)});
