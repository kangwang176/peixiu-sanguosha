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
   // 旧教学存档仍可能拿着方块顺手牵羊。按实际手牌提示并州的第一步。
   const opener=g.demo&&!pc&&!convert&&g.round===1&&g.played===0&&g.m===0&&g.finished===0&&!g.swapped&&!g.drunk
    &&g.hand[0].find(card=>card.s==='U'&&['诸葛连弩','顺手牵羊'].includes(card.t));
   title=pc?suit[pc.s]+' '+t:g.drunk?'酒效生效':'出牌阶段';
   if(c&&whySel){
    blockedCard=true;
    msg=`${whySel} · ${info[c.t]}`;
    compactMsg=whySel;
   }else{
    msg=pc?(a?`结算后可向${dir[pc.s]}${a.path.length?'行进':'（已到边界）'}${a.taken.length?'，途经 '+a.taken.map(i=>D.map(g).cities[i].name).join('、'):''} · `:'')+info[t]:(convert?'选择一张黑色牌当杀使用。':g.drunk?'本回合下一张杀伤害加一。':opener?`选 ♦ ${opener.t}，双击/上拖或点「确定」向北走到雁门。`:'请选择一张卡牌（支持双击或上拖直接出牌）');
    if(a)compactMsg=shortRoute(pc.s,a);
    else if(opener)compactMsg=`选 ♦ ${opener.t}，点「确定」前往雁门`;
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
  case 'discard':title=g.endStep?'雍州 · 弃牌':'弃牌阶段';msg=`手牌上限 ${D.handLimit(g,0)}，请选择 ${outstanding()} 张弃置（已选 ${n} 张）。`;ops=btn('confirm','确认弃牌','primary',outstanding()!==n)+btn('auto','建议弃牌');break;
  case 'ai':{
   title='士兵行动';
   const last=roundHistory.at(-1);
   msg=last?.p===1&&g.top?.id===last.id?last.tag+' · '+D.fmt(last):g.journal.at(-1)?.msg||'士兵正在思考出牌…';
   ops=btn('journal','查看战报');break
  }
  case 'choice':title='茂著 · 回合结束';msg='选择一项本回合解锁的地图技能（部分技能将在获技后立即询问是否发动）。';ops=btn('again','选择技能','primary');break;
  case 'stargaze':{
   const x=g.pending;title='琅琊 · 观星';
   msg=`观看牌堆顶 ${x.topIds.length+x.botIds.length} 张牌：已排堆顶 ${x.topIds.length} 张、堆底 ${x.botIds.length} 张。`;
   ops=btn('again','排布牌序','primary')+btn('confirm','确认摆放','teal');break}
  case 'mianzhu':{
   const x=g.pending;title='绵竹 · 回合结束';
   msg=`观看牌堆顶 ${x.cardIds.length} 张牌，可获不同类别各一张（已选 ${x.pickIds.length} 张）。`;
   ops=btn('again','选择牌面','primary')+btn('confirm','确认获得','teal');break}
  case 'skillpick':{
   const x=g.pending,k=x.t;
   title=(g.endStep?'回合结束 · ':'')+k;
   if(x.mode==='cards'){
    const hasEq=x.allowEquip&&Object.values(g.equip[0]).some(eq=>!D.reason(g,eq));
    if(k==='祁县'){
     const c0=first(),canSha=!!c0&&D.qixianCan(g,c0,'sha'),canDis=!!c0&&D.qixianCan(g,c0,'dismantle');
     msg=c0?`已选 ${D.fmt(c0)}：重铸摸 1 张，请选择视为【杀】或【过河拆桥】。`:'请从手牌或左下装备栏选择 1 张装备牌重铸。';
     ops=(hasEq?btn('equipmenu','选装备','equipmenu'):'')+btn('skill-sha','视为【杀】','primary',!canSha)+btn('skill-dismantle','视为【过河拆桥】','teal',!canDis)+btn('cancel','取消');
    }else{
     const needTxt=x.min===x.max?`请选择 ${x.min} 张`:x.max>=99?`请选择任意张（至少 ${x.min} 张）`:`请选择 ${x.min}～${x.max} 张`;
     const fMap={weapon:'武器牌',equip:'装备牌',trick:'锦囊牌',black:'黑色牌',any:x.allowEquip?'手牌或装备牌':'手牌'};
     msg=`${talents[k][0]} ${needTxt}${fMap[x.filter]||'牌'}（已选 ${n} 张）。`;
     const ok=n>=x.min&&n<=x.max&&selectedCards().every(sc=>!D.reason(g,sc));
     ops=(hasEq?btn('equipmenu','选装备','equipmenu'):'')+btn('confirm','发动「'+k+'」','primary',!ok)+btn(x.sub?'cancel':'pass',x.sub?'返回选目标':'不发动');
    }
   }else{
    msg=talents[k][0];
    ops=btn('again','打开技能面板','primary')+(k==='东海'?'':btn('pass','不发动'));
   }
   break}
  case 'counter':{
   const x=g.pending;
   const target=x.target===undefined?'':'对'+(x.target?'士兵':'裴秀');
   const face=x.t==='五谷丰登'?' 明牌 '+g.table.slice(D.harvestBase(g),g.table.length-(x.counters?.length||0)).map(D.fmt).join('、'):'';
   const favor=x.remaining?(x.t==='铁索连环'&&!g.chain[x.target]?1-x.target:x.target):(x.t==='火攻'&&x.target===x.p?(g.chain[0]&&g.chain[1]?x.p:1-x.p):x.p);
   const isSelf=!!favor===!!x.negated;
   const selfUndo=!isSelf&&x.negated&&x.counters?.at(-1)?.p===0;
   title=isSelf?'自无懈 · '+x.t:'无懈可击';
   if(c&&whySel){blockedCard=true;msg=whySel+' · '+(x.negated?'反制无懈，让':'抵消')+'「'+x.t+'」'+target+'的效果。';compactMsg=whySel}
   else if(isSelf)msg=`己方「${x.t}」${target}即将生效：可自无懈触发尽览走图，或点「不响应」正常结算。${face}`;
   else if(selfUndo)msg=`己方已无懈「${x.t}」${target}：可再打无懈反制，让原锦囊恢复生效并再次走图！${face}`;
   else msg=(x.negated?'反制无懈，让':'抵消')+'「'+x.t+'」'+target+'的效果。'+face;
   if(isSelf){
    ops=btn('pass','不响应','primary')+(!g.turn&&hasDom?btn('confirm','自无懈·走图','teal',!playable)+btn('confirmNoWalk','自无懈·不走','',!playable):btn('confirm','自无懈','',!playable))+btn('noselfwuxie','本局免问');
   }else{
    ops=(!g.turn&&hasDom?btn('confirm','无懈·走图','primary',!playable)+btn('confirmNoWalk','无懈·不走','',!playable):btn('confirm','无懈可击','primary',!playable))+btn('pass','不响应');
   }
   break}
  case 'show':title=g.pending.p===0?'火攻自己':'火攻';msg=g.pending.p===0?'请选择一张自己的手牌展示（随后可决定是否弃同花色牌）。':'请选择一张手牌展示给士兵。';ops=btn('confirm','展示手牌','primary',!playable);break;
  case 'fire':{
   const selfFire=g.pending.target===0;
   title=selfFire?'火攻自己 · 是否弃牌':'火攻 · 是否弃牌';
   if(c&&whySel){blockedCard=true;msg=`${whySel} · 需弃 ${suit[g.pending.s]} 手牌，也可不弃牌。`;compactMsg=whySel}
   else msg=(selfFire?'你展示 ':'士兵展示 ')+g.pending.shown+'。可弃一张 '+suit[g.pending.s]+' 手牌对'+(selfFire?'自己':'士兵')+'造成 1 点火焰伤害，也可不弃牌。';
   ops=btn('confirm','弃牌造成伤害','primary',!playable)+btn('pass','不弃牌');break}
  case 'borrow':title='借刀杀人';if(c&&whySel){blockedCard=true;msg=whySel+' · 对士兵使用一张杀，或交出武器。';compactMsg=whySel}else msg='对士兵使用一张杀，或交出武器。';ops=btn('confirm','出杀','primary',!playable)+btn('pass','交出武器');break;
  case 'axe':{
   const hasEq=Object.values(g.equip[0]).some(eq=>!D.reason(g,eq));
   title='贯石斧';msg='弃置两张手牌或装备（不含贯石斧本身）使本次杀强制命中（已选 '+n+'/2 张）。';
   ops=(hasEq?btn('equipmenu','选装备','equipmenu'):'')+btn('confirm','弃牌强制命中','primary',n!==2)+btn('pass','放弃');break}
  case 'ice':title='寒冰剑';msg='可放弃本次伤害，改为依次弃置士兵至多两张手牌或装备。';ops=btn('confirm','发动寒冰剑','primary')+btn('pass','造成伤害');break;
  case 'icepick':{
   const x=g.pending;title='寒冰剑 · 第 '+(x.picked+1)+' 张';
   msg='请选择要弃置的士兵手牌或装备（还可弃 '+x.left+' 张）。';
   ops=btn('again','选择弃牌','primary')+(x.picked>0?btn('pass','停止弃牌'):'');break}
  case 'fan':{
   const warn=g.equip[1].防具?.t==='藤甲'?'（士兵装备藤甲，火杀伤害 +1！）':g.chain[0]&&g.chain[1]?'（注意：双方已连环，火杀将传导伤害！）':'';
   title='朱雀羽扇';msg='是否发动【朱雀羽扇】将此【杀】转为【火杀】？'+warn;
   ops=btn('confirm','转为【火杀】','primary')+btn('pass','保持普通【杀】');break}
  case 'qilin':title='麒麟弓';msg='杀命中士兵，可选择弃置其装备区的一匹坐骑。';ops=btn('again','选择坐骑','primary')+btn('pass','不弃置');break;
  case 'zangke':{
   const x=g.pending;
   if(x.step==='own'){
    const hasEq=Object.keys(g.equip[0]).length>0;
    title='牂牁 · 受伤触发';msg='你受到士兵伤害：可选 1 张手牌或装备弃置，再弃置士兵 1 张牌（已选 '+n+'/1 张）。';
    ops=(hasEq?btn('equipmenu','选装备','equipmenu'):'')+btn('confirm','弃牌发动【牂牁】','primary',n!==1)+btn('pass','不发动');
   }else{
    title='牂牁 · 弃置士兵牌';msg='请选择要弃置的士兵手牌或装备。';
    ops=btn('again','选择士兵牌','primary');
   }
   break}
  case 'handan':{
   const x=g.pending,hc=x.from==='main'?g.table[0]:g.bin.find(c=>c.id===x.cardId);
   title='邯郸 · 每回合限一次';msg='是否发动【邯郸】回收 '+(hc?D.fmt(hc):'此非伤害普通锦囊')+'？（不回收则保留本回合次数）';
   ops=btn('confirm','回收此牌','primary')+btn('pass','留待后用');break}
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
  ribbon.className='phaseribbon'+(g.turn?' other':['answer','rescue','counter','discard','fire','borrow','jinlan','stargaze','mianzhu','skillpick','axe','ice','icepick','fan','qilin','zangke','handan'].includes(g.phase)?' warn':'');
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
function closeModal(){
 if(hasDom&&sheet.open){
  const back=sheet.querySelector('.zhou-book')?.backToSetup;
  if(back)return back()
 }
 if(sheet.open){
  const limitedPreview=hasDom&&sheet.querySelector('#dcGallery');
  sheet.close();
  // Release the gallery canvas before resuming the table. The dialog close event is queued.
  if(limitedPreview&&typeof Dingchuan!=='undefined')Dingchuan.gallery(null);
 }
 if(onCover)return describeSession();renderCardTip();schedule()}
// 士兵只在牌桌可见且无需玩家响应时自动出牌。返回牌桌后留满一个间隔。
function canAdvanceSoldier(){
 return !onCover&&g.phase==='ai'&&!sheet.open&&!showingJudgment()&&(!hasDom||!document.hidden)
}
function schedule(){
 clearTimeout(timer);
 if(!canAdvanceSoldier())return;
 timer=setTimeout(()=>{if(canAdvanceSoldier())go('tick')},pace().delay)
}
if(hasDom)document.addEventListener('visibilitychange',schedule);
function showingJudgment(){return hasDom&&typeof Judgment!=='undefined'&&Judgment?.active}
function displayPop(){
 if(g.phase==='icepick'){
  const x=g.pending;
  const list=Object.values(g.equip[1]).map(c=>btn('choose',D.fmt(c)+' · '+c.kind,'',false,`data-i="${c.id}"`));
  if(g.hand[1].length)list.unshift(btn('choose',`随机手牌 × 1（余 ${g.hand[1].length} 张）`,'primary',false,'data-i="-1"'));
  if(x.picked>0)list.push(btn('pass','停止继续弃牌','teal'));
  modal(`寒冰剑 · 弃置第 ${x.picked+1} 张（还可弃 ${x.left} 张）`,`<p>选择弃置士兵的一张手牌或装备牌（不含判定区）。${x.picked>0?'若不想触发其白银狮子等效果，可选择停止弃牌。':''}</p><div class="buttons">${list.join('')}</div>`,true)
 }
 if(g.phase==='qilin'){
  const list=[];
  if(g.equip[1].防御马)list.push(btn('choose','弃置 +1 防御马 · '+D.fmt(g.equip[1].防御马),'primary',false,'data-i="0"'));
  if(g.equip[1].进攻马)list.push(btn('choose','弃置 −1 进攻马 · '+D.fmt(g.equip[1].进攻马),'teal',false,'data-i="1"'));
  list.push(btn('pass','不发动（保留坐骑）'));
  modal('麒麟弓 · 选择弃置坐骑',`<p>杀命中士兵，可选择弃置士兵装备区的一匹坐骑。</p><div class="buttons">${list.join('')}</div>`,true)
 }
 if(g.phase==='zangke'&&g.pending?.step==='foe'){
  const list=Object.values(g.equip[1]).map(c=>btn('choose',D.fmt(c)+' · '+c.kind,'',false,`data-i="${c.id}"`));
  if(g.hand[1].length)list.unshift(btn('choose',`随机手牌 × 1（余 ${g.hand[1].length} 张）`,'primary',false,'data-i="-1"'));
  modal('牂牁 · 弃置士兵一张牌',`<p>请选择要弃置的士兵手牌或装备牌。</p><div class="buttons">${list.join('')}</div>`,true)
 }
 if(hasDom&&typeof showHandChoice==='function'&&showHandChoice())return;
 if(g.phase==='target'){
  const list=D.board(g,1).map(c=>btn('choose',D.fmt(c)+' · '+c.kind,'',false,`data-i="${c.id}"`));
  if(g.hand[1].length)list.unshift(btn('choose','随机手牌 × 1','primary',false,'data-i="-1"'));
  modal(g.pending.t,`<p>选择士兵的一张牌。</p><div class="buttons">${list.join('')}</div>`,true)
 }
 if(g.phase==='harvest'){
  modal('五谷丰登',`<p>选择一张加入手牌。其余明牌按目标顺序结算，未分配的牌弃置。</p><div class="choosegrid">${g.table.slice(D.harvestBase(g)).map((c,i)=>`<button class="pick" data-c="choose" data-i="${i}"><b>${D.fmt(c)}</b><span>${info[c.t]}</span></button>`).join('')}</div>`,true)
 }

 if(g.phase==='choice')modal('茂著 · 择一研习',`<p>本回合共解锁 ${g.pool.length} 项。${g.pool.length>3?'随机列出三项，':''}所选技能持续到你下回合结束；标注「回合末选发」的技能将在选定后立即询问是否发动。</p><div class="choosegrid">${g.offers.map((b,i)=>`<button class="pick" data-c="choose" data-i="${i}"><b>${b.name}${skillBadge(b.name)}</b><span>${talents[b.key][0]}</span></button>`).join('')}</div>`,true);
 if(g.phase==='stargaze'){
  const x=g.pending,byId=new Map(g.pile.map(c=>[c.id,c]));
  const cardSlot=(id,idx,len,zone)=>{
   const c=byId.get(id);if(!c)return '';
   const badge=zone==='top'?`顶 ${idx+1}`:`底 ${idx+1}`;
   return `<div class="stargaze-item" data-sg-id="${id}" data-sg-zone="${zone}" data-sg-idx="${idx}" title="按住拖动可自由排序或跨区放入牌堆顶/底"><span class="sg-rank ${zone}">${badge}</span>${cardView(c,-1)}<div class="sg-ops">
    <button type="button" class="btn sg-btn" data-c="star-move" data-i="${id}" data-dir="left" ${idx===0?'disabled':''} title="左移">←</button>
    <button type="button" class="btn sg-btn ${zone==='top'?'':'teal'}" data-c="star-move" data-i="${id}" data-dir="${zone==='top'?'bot':'top'}" title="${zone==='top'?'移至牌堆底':'移至牌堆顶'}">${zone==='top'?'堆底↓':'堆顶↑'}</button>
    <button type="button" class="btn sg-btn" data-c="star-move" data-i="${id}" data-dir="right" ${idx===len-1?'disabled':''} title="右移">→</button>
   </div></div>`
  };
  const topHtml=x.topIds.length?x.topIds.map((id,i)=>cardSlot(id,i,x.topIds.length,'top')).join(''):'<p class="sg-empty">（拖动卡牌到此处放入牌堆顶）</p>';
  const botHtml=x.botIds.length?x.botIds.map((id,i)=>cardSlot(id,i,x.botIds.length,'bot')).join(''):'<p class="sg-empty">（拖动卡牌到此处放入牌堆底）</p>';
  modal('琅琊 · 观星排布（顶 '+(x.topIds.length+x.botIds.length)+' 牌）',`<p class="sg-tip"><strong>直接拖动卡牌</strong>即可在「牌堆顶 / 牌堆底」之间或行内自由排序（亦可用下方按钮微调）。<strong>牌堆顶最左侧</strong>最先被摸牌摸出；<strong>牌堆底最左侧</strong>最先被【茂著】/城池摸牌从堆底摸出。</p>
   <div class="stargaze-zone" data-sg-zone="top"><h4>牌堆顶（先摸在左 · ${x.topIds.length} 张）</h4><div class="stargaze-row" data-sg-zone="top">${topHtml}</div></div>
   <div class="stargaze-zone bot" data-sg-zone="bot"><h4>牌堆底（堆底先取在左 · ${x.botIds.length} 张）</h4><div class="stargaze-row" data-sg-zone="bot">${botHtml}</div></div>
   <div class="buttons">${btn('confirm',`确认摆放（顶 ${x.topIds.length} · 底 ${x.botIds.length}）`,'primary')}</div>`,true);
 }
 if(g.phase==='mianzhu'){
  const x=g.pending,byId=new Map(g.pile.map(c=>[c.id,c]));
  const items=x.cardIds.map(id=>{
   const c=byId.get(id);if(!c)return '';
   const on=x.pickIds.includes(id),bk=D.bigKind(c);
   return `<button type="button" class="mianzhu-card${on?' on':''}" data-c="mianzhu-toggle" data-i="${id}" aria-pressed="${on}">
    <span class="mz-tag">${bk}</span>${cardView(c,-1)}<b class="mz-stat">${on?'已选 ✓':'点击选取'}</b>
   </button>`
  }).join('');
  modal('绵竹 · 回合结束观顶三牌',`<p>观看牌堆顶 ${x.cardIds.length} 张牌，每种类别（基本 / 锦囊 / 装备）至多可获得 1 张；未选的牌按原序留于牌堆顶。</p><div class="mianzhu-grid">${items}</div><div class="buttons">${btn('confirm',`确认获得（${x.pickIds.length} 张）`,'primary')}${btn('pass','全部放回')}</div>`,true);
 }
 if(g.phase==='skillpick'&&g.pending?.mode!=='cards'){
  const x=g.pending,k=x.t;
  if(x.mode==='board'){
   const list=D.moveOptions(g);
   const picks=list.map(({p,c},idx)=>{
    const fromWho=p?'士兵':'裴秀',toWho=p?'裴秀':'士兵',zone=c.kind==='延时'?'判定区':'装备区';
    return `<button class="pick" data-c="choose" data-i="${idx}"><b>${D.fmt(c)}</b><span>将${fromWho}${zone}的此牌移至${toWho}${zone}</span></button>`
   }).join('');
   modal('回合结束 · 襄阳（移动场上牌）',`<p>${talents[k][0]} 请选择要移动的场上牌，或跳过不发动。</p><div class="choosegrid">${picks}</div><div class="buttons">${btn('pass','不发动（结束回合）')}</div>`,true);
  }else if(x.mode==='target'){
   let optsHtml='';
   if(k==='天水'){
    optsHtml=(g.hand[1].length?btn('choose',`弃置士兵手牌 × 1（士兵手牌 ${g.hand[1].length} 张）`,'primary',false,'data-i="1"'):'')+
     (g.hand[0].length?btn('choose','自选弃置自己一张手牌','teal',false,'data-i="0"'):'')+btn('pass','不发动（结束回合）');
   }else if(k==='临邛'){
    const meHas=g.hand[0].length+Object.keys(g.equip[0]).length>0,foeHas=g.hand[1].length+D.board(g,1).length>0;
    optsHtml=(foeHas?btn('choose','仅令士兵弃置 1 张牌','primary',false,'data-i="1"'):'')+
     (meHas&&foeHas?btn('choose','双方同时各弃 1 张（自选）','teal',false,'data-i="2"'):'')+
     (meHas?btn('choose','仅自己弃置 1 张（自选）','',false,'data-i="0"'):'')+btn('pass','不发动（结束回合）');
   }else if(k==='东莱'){
    optsHtml=btn('choose','令裴秀下张牌无次数距离限制','primary',false,'data-i="0"')+btn('choose','令士兵下张牌无次数距离限制','',false,'data-i="1"')+btn('pass','不发动（结束回合）');
   }else if(k==='东海'){
    optsHtml=btn('choose','令裴秀下个摸牌阶段多摸 1 张','primary',false,'data-i="0"')+btn('choose','令士兵下个摸牌阶段多摸 1 张','',false,'data-i="1"');
   }else if(k==='寿春'){
    optsHtml=btn('choose',`令裴秀体力上限 +1（当前 ${D.maxHp(g,0)}）`,'primary',false,'data-i="0"')+btn('choose',`令士兵体力上限 +1（当前 ${D.maxHp(g,1)}）`,'',false,'data-i="1"')+btn('pass','不发动（结束回合）');
   }else if(k==='汝南'){
    const lim=D.handLimit(g,0);
    optsHtml=btn('choose',`令裴秀摸 ${lim} 张牌（手牌上限）`,'primary',false,'data-i="0"')+btn('choose',`令士兵摸 ${lim} 张牌`,'',false,'data-i="1"')+btn('pass','不发动（结束回合）');
   }
   modal('回合结束 · '+k,`<p>${talents[k][0]}</p><div class="buttons">${optsHtml}</div>`,true);
  }else{
   const ctx={
    汉中:`当前手牌对比：裴秀 ${g.hand[0].length} 张 vs 士兵 ${g.hand[1].length} 张。`,
    青州:`当前裴秀手牌 ${g.hand[0].length} 张。`,
    雍州:`摸两张后若超过手牌上限（${D.handLimit(g,0)}），由你自选弃牌。`,
    范阳:`当前攻击范围 ${D.reach(g,0)}，与士兵距离 ${D.distance(g,0)}。`,
    南涪:`当前裴秀体力 ${g.hp[0]}/${D.maxHp(g,0)}，攻击范围 ${D.reach(g,0)}。`,
    句町:`当前裴秀体力 ${g.hp[0]}/${D.maxHp(g,0)}，失去 1 点体力后摸 3 张牌。`,
    徐州:'提示：单挑局发动此技会令士兵在回合外用牌时摸牌，通常建议不发动。',
    巴西:'提示：单挑局发动此技会令士兵下回合手牌无次数限制，通常建议不发动。',
    扬州:'提示：单挑局发动此技会为士兵回复 1 点体力，通常建议不发动。',
    许昌:'提示：单挑局发动此技会提高士兵攻击范围，通常建议不发动。',
    豫州:'提示：单挑局发动此技会令自己连环并为士兵回复体力，请酌情选择。'
   }[k]||'';
   modal('回合结束 · 是否发动「'+k+'」？',`<p class="skillbox">${talents[k][0]}</p>${ctx?`<p class="skilltip">${ctx}</p>`:''}<div class="buttons">${btn('confirm','发动「'+k+'」','primary')}${btn('pass','不发动（结束回合）')}</div>`,true);
  }
 }
 if(g.phase==='end')modal(g.won===0?'舆图告成 · 胜利':'惜败 · 再整行囊',`<div class="end-crest ${g.won===0?'triumph':''}"><span>${g.won===0?'胜':'败'}</span><div><b>${D.map(g).name}</b><small>${g.won===0?'舆图告成':'再整行囊'} · 士兵初始 ${D.maxHp(g,1)} 体力</small></div></div><p>${g.won===0?'士兵':'裴秀'}体力耗尽，无人救援，对局结束。</p><div class="stats"><b>${g.round} 轮</b><b>${g.steps} 次走图</b><b>${g.cities} 座城市</b><b>${g.finished} 幅完整地图</b></div><div class="buttons">${btn('close','回看牌局')}${btn('replay','同局重练','teal')}${btn('new','新对局','primary')}</div>`)
}
function speaker(){
 if(typeof window!=='undefined')window.Dingchuan?.audio();
 $('audio').innerHTML=glyph('M3 9h4l5-5v16l-5-5H3z '+(sound?'M16 8q4 4 0 8 M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6'));$('audio').title=sound?'关闭音效':'开启音效';$('audio').setAttribute('aria-pressed',sound)
}
let undoStack=[];
function render(pop=false){
 if(showingJudgment())return;
 $('stage').innerHTML=`<b>第 ${g.round} 轮</b><i class="line"></i><strong class="${g.turn?'other':''}">${phaseName[g.phase]}</strong>`;
 syncSpeedButton();
 const ub=$('undobtn');if(ub){ub.disabled=soldierTurn()||!undoStack.length;ub.textContent=undoStack.length?'撤回('+undoStack.length+')':'撤回'}
 if(hasDom)document.querySelector('[data-c="quicknew"]').disabled=soldierTurn();
 renderSide(0);renderSide(1);renderMap();renderStatusPills();renderCommand();renderHand();speaker();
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
  const persistSel=selected.filter(id=>ownCards().some(c=>c.id===id&&!D.reason(g,c,convert)));
  const raw=JSON.stringify({version:4,g,sound,folded,roundHistory,cycle:currentCycle?.pending?currentCycle.cards:undefined,selected:persistSel,convert,plan,walkAsk,hint,sortMode,aiSpeed});
  if(verifiedRaw&&raw!==verifiedRaw){
   try{localStorage.setItem(previousKey,verifiedRaw)}catch{/* 备份空间不足时仍尝试保存当前有效进度 */}
  }
  localStorage.setItem(scriptKey,raw);verifiedRaw=raw;warned=false
 }
 catch{if(!warned){warned=true;toast('浏览器未能存档，关闭前请留意进度。')}}
}
function go(cmd,opts={}){
 if(showingJudgment()||g.phase==='ai'&&cmd!=='tick')return;
 const flow=hasDom&&typeof CardFlow!=='undefined'?CardFlow?.capture(cmd,opts):null;
 if(sheet.open)sheet.close();
 const before={m:g.m,n:g.cities,steps:g.steps,finished:g.finished,mask:g.mask,hp:[...g.hp],h0:g.hand[0].length,h1:g.hand[1].length,phase:g.phase,sw:g.swapped,skill:g.phase==='skillpick'?g.pending?.t:null,chosen:new Set(selected),bin:new Set(g.bin.map(c=>c.id))};
 const beforeHandIds=new Set(g.hand[0].map(c=>c.id));
 const beforeFoeHand=new Map(g.hand[1].map(c=>[c.id,c]));
 const beforeFoeEquip=new Set(Object.values(g.equip[1]).map(c=>c.id));
 const oldTop=g.top,oldPhase=g.phase,response=first(),oldHistory=roundHistory;
 const selCardEl=hasDom&&response?$('cards')?.querySelector?.(`[data-i="${response.id}"]`):null;
 const selRect=selCardEl?.getBoundingClientRect?.()||null;
 const walkOpt=opts.walk!==undefined?opts.walk:(plan?(walkAsk&&g.phase!=='counter'?'ask':true):false);
 const canSnap=cmd!=='tick'&&validSave(g);
 const snapRaw=canSnap?{gRaw:JSON.stringify(g),rhRaw:JSON.stringify(roundHistory),cycle:currentCycle?.pending?currentCycle:null,convert,plan}:null;
 const judgments=[],actions=[];
 D.act(g,cmd,selected,{walk:walkOpt,convert,...opts},judgments,actions);
 updateCycle(actions,judgments);
 if(snapRaw&&JSON.stringify(g)!==snapRaw.gRaw){undoStack.push(snapRaw);if(undoStack.length>24)undoStack.shift()}
 resetUI();
 if(hasDom&&g.cities>before.n)SealBook.record(before,g);

 // 追踪本步对手打出的牌、响应牌、重铸牌和丢入弃牌堆的牌
 const newBinCards=g.bin.filter(c=>!before.bin.has(c.id));
 const foeToBin=newBinCards.filter(c=>beforeFoeHand.has(c.id));
 const foeToTable=g.table.filter(c=>beforeFoeHand.has(c.id));
 const foeToEquip=Object.values(g.equip[1]).filter(c=>beforeFoeHand.has(c.id)&&!beforeFoeEquip.has(c.id));

 if(g.top&&oldTop!==g.top){
  const isEq=['武器','防具','防御马','进攻马','宝物'].includes(Junzheng.kinds[g.top.t]);
  const tag=g.top.p?(isEq?'士兵·装备':'士兵·出牌'):(isEq?'裴秀·装备':'裴秀');
  roundHistory=[...roundHistory.slice(-11),{...g.top,tag}];
 }
 if(['answer','rescue','counter','borrow'].includes(oldPhase)&&cmd==='confirm'&&response){
  roundHistory=[...roundHistory.slice(-11),{...response,p:0,tag:'裴秀·响应'}];
 }

 // 士兵弃牌、响应（闪/无懈/桃/酒/杀）或重铸：全部纳入可见出牌历史并在桌面中央清晰展示！
 const foePlayedTop=g.top&&oldTop!==g.top&&g.top.p===1;
 const foeDiscarded=oldPhase==='ai'&&g.turn===0&&foeToBin.length>0&&!foePlayedTop;
 if(foeDiscarded){
  for(const dc of foeToBin)roundHistory=[...roundHistory.slice(-11),{...dc,p:1,tag:'士兵·弃牌'}];
  if(!flow)showFoeCards(foeToBin,`士兵弃置 ${foeToBin.length} 张牌（进入弃牌堆）`,2400);
  const foeRect=hasDom?$('theirs')?.getBoundingClientRect?.():null;
  if(!flow&&foeRect)foeToBin.slice(0,4).forEach((dc,idx)=>flyCardFx(dc,foeRect,$('played'),false,0));
  sfx('play');
 }else if(!foePlayedTop&&(foeToBin.length||foeToTable.length||foeToEquip.length)){
  const shownFoe=foeToEquip.length?foeToEquip:foeToTable.length?foeToTable:foeToBin;
  const lastLog=g.journal.at(-1)?.msg||'';
  const isReforge=oldPhase==='ai'&&shownFoe.length===1&&shownFoe[0].t==='铁索连环'&&lastLog.includes('重铸');
  const isStripped=['target','ice','icepick','qilin','zangke'].includes(oldPhase)||lastLog.includes('士兵被弃掉了');
  const isDuelCounter=oldPhase==='answer'&&g.pending?.t==='决斗'&&shownFoe.some(x=>D.isSha(x.t));
  const verb=foeToEquip.length?'装备':isReforge?'重铸':isStripped?'被弃置':isDuelCounter?'反击决斗':'响应';
  const tag=isReforge?'士兵·重铸':isStripped?'士兵·被弃':isDuelCounter?'士兵·决斗':'士兵·'+verb;
  for(const fc of shownFoe)roundHistory=[...roundHistory.slice(-11),{...fc,p:1,tag}];
  if(!flow)showFoeCards(shownFoe,`士兵${verb} ${shownFoe.map(D.fmt).join('、')}`,isDuelCounter?1800:1500);
  if(isDuelCounter){fireBeam(1,0,'#ff4229');sfx('slash')}
  const foeRect=hasDom?$('theirs')?.getBoundingClientRect?.():null;
  if(!flow&&foeRect)shownFoe.slice(0,3).forEach((fc,idx)=>flyCardFx(fc,foeRect,$('played'),false,idx*70));
 }

 // 近期记录与临时结算区使用同一条时间线。避免无懈出栈倒序、丈八子牌重复入列。
 const played=actions.filter(e=>e.card&&!e.card.asSkill).map(e=>e.card);
 if(played.length)roundHistory=oldHistory.concat(played).slice(-12);

 // 判定牌没有“使用”动作。只标记最终确实进入弃牌堆的实体牌，避免误报鄄城收牌、闪电转移。
 const judged=judgments.filter(j=>newBinCards.some(c=>c.id===j.card.id));
 // 弃牌阶段和技能的多张代价是同批变化，保留其实际来源（包括士兵被迫弃装备）。
 const foeBatch=foeDiscarded||before.skill==='哀牢';
 const ownBatch=['discard','exchange'].includes(oldPhase)||['弘农','合肥','青州'].includes(before.skill);
 const batch=newBinCards.filter(c=>foeBatch?beforeFoeHand.has(c.id)||beforeFoeEquip.has(c.id):
  ownBatch&&(before.skill==='青州'?beforeHandIds:before.chosen).has(c.id));
 const tags=batch.map(c=>({...c,p:foeBatch?1:0,tag:foeBatch?'士兵·弃牌':oldPhase==='exchange'?'裴秀·采风':'裴秀·弃牌'}));
 for(const j of judged)tags.push({...j.card,p:j.p,tag:j.t+'·判定'});
 if(tags.length)roundHistory=roundHistory.filter(c=>!tags.some(t=>t.id===c.id)).concat(tags).slice(-12);
 if(flow){flow.batch=batch;flow.judgments=judgments;flow.discarder=foeBatch?1:0}

 // 真实打牌视听反馈（飞牌、指示线、扣血震动、回血光效、摸牌动画）
 const playedCard=(oldTop!==g.top&&g.top)?g.top:(['answer','rescue','counter','borrow'].includes(oldPhase)&&cmd==='confirm'&&response?{...response,p:0}:null);
 if(playedCard){
  const fromEl=playedCard.p?$('theirs'):$('mine');
  const fromRect=(!playedCard.p&&selRect)?selRect:fromEl?.getBoundingClientRect?.();
  const isEquip=['武器','防具','防御马','进攻马','宝物'].includes(Junzheng.kinds[playedCard.t]);
  const toEl=isEquip&&!playedCard.p?$('handstat'):$('played');
  if(playedCard.p){
   if(!flow)showFoeCards([playedCard],`士兵${isEquip?'装备':'使用'} ${D.fmt(playedCard)}`,1300);
  }
  if(!flow&&fromRect)flyCardFx(playedCard,fromRect,toEl,false);
  if(!flow&&(D.isSha(playedCard.t)||['决斗','顺手牵羊','过河拆桥','火攻','借刀杀人','乐不思蜀','兵粮寸断'].includes(playedCard.t))){
   const beamCol=playedCard.t==='火杀'||playedCard.t==='火攻'?'#ff7828':playedCard.t==='雷杀'?'#6ea8ff':'#ff4229';
   fireBeam(playedCard.p,playedCard.p?0:1,beamCol);
  }
  if(D.isSha(playedCard.t)){
   sfx('slash');
   if(!playedCard.p&&typeof LiveSkin!=='undefined')LiveSkin.burst('attack',playedCard.t);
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
 // 规则已一次性结算，存档立即落盘。等待翻牌展示完毕再刷新牌桌与后续操作。
 save();
 if(hasDom&&judgments.length&&typeof Judgment!=='undefined'&&Judgment){
  clearTimeout(timer);
  return Judgment.play(judgments,finishStep)
 }
 finishStep();
 function finishStep(){
  const d0=g.hand[0].length-before.h0,d1=g.hand[1].length-before.h1;
  const deckRect=hasDom?$('supply')?.getBoundingClientRect?.():null;
  if(!flow&&deckRect&&d0>0){for(let k=0;k<Math.min(d0,3);k++)flyCardFx(null,deckRect,$('tray'),true,k*65)}
  if(!flow&&deckRect&&d1>0){for(let k=0;k<Math.min(d1,2);k++)flyCardFx(null,deckRect,$('theirs'),true,k*65)}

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
  const newIds=g.hand[0].filter(c=>!beforeHandIds.has(c.id)).map(c=>c.id);
  if(newIds.length){freshIds=new Set(newIds);setTimeout(()=>{freshIds.clear()},460)}
  if(before.m!==g.m&&g.turn===0){
   const full=before.phase!=='ai';
   toast((full?'全图完成':'新回合')+' · 展开'+D.map(g).name+'，采风可用');
   showBanner(full?'全图绘毕 · '+D.map(g).name:'展开 '+D.map(g).name,'jade');
   sfx('newmap');
  }else if(g.cities>before.n){
   showRouteRewards(before);
   sfx('city');
  }else if(!playedCard&&!foeDiscarded&&cmd!=='tick')sfx('play');
  if(before.phase==='exchange'&&cmd==='confirm'){
   const cf=[...g.journal].reverse().find(j=>j.msg.startsWith('采风'));
   toast(cf?cf.msg:g.journal.at(-1).msg);

  }
  if(before.phase!=='end'&&g.phase==='end')sfx(g.won===0?'win':'loss');
  render(true);
  if(flow)CardFlow.finish(flow);
  if(hasDom&&typeof JourneyFX!=='undefined')JourneyFX.after(before);
  // 仅在采风实际结算时播放限定皮技能动画。
  if(hasDom&&typeof LiveSkin!=='undefined'&&before.phase==='exchange'&&cmd==='confirm'&&!before.sw&&g.swapped){
   LiveSkin.burst('skill','采风');
  }
 }
}
function newGame(cfg){if(showingJudgment())Judgment.stop();if(hasDom)document.activeElement?.blur?.();clearTimeout(timer);clearTimeout(foeShowTimer);if(hasDom&&typeof CardFlow!=='undefined')CardFlow?.clear();sheet.close();undoStack=[];g=makeGame(cfg);roundHistory=[];currentCycle=null;folded=false;pane=0;logFilter=0;setLocalHash();resetUI();save();render();if(hasDom&&typeof LiveSkin!=='undefined')LiveSkin.burst('entrance');sfx('start')}
function pickCard(id){
 if(g.phase==='ai')return;
 const c=ownCards().find(x=>x.id===id);if(!c)return;
 const why=D.reason(g,c,convert);
 const on=selected.includes(id);
 if(['exchange','discard','axe','pair'].includes(g.phase)||(g.phase==='zangke'&&g.pending?.step==='own')||(g.phase==='skillpick'&&g.pending?.mode==='cards')){
  if(why){toast(why);return}
  if(!on&&['pair','axe'].includes(g.phase)&&selected.length>=2){toast('请先取消一张牌。');return}
  if(!on&&g.phase==='discard'&&selected.length>=outstanding()){toast('已经选够了，可先取消一张。');return}
  if(g.phase==='zangke'){
   selected=on?[]:[id];
  }else if(g.phase==='skillpick'){
   const max=g.pending.max||1;
   if(max===1)selected=on?[]:[id];
   else if(!on&&selected.length>=max){toast(`最多只能选择 ${max} 张牌，请先取消一张。`);return}
   else selected=on?selected.filter(x=>x!==id):[...selected,id];
  }else{
   selected=on?selected.filter(x=>x!==id):[...selected,id]
  }
 }else if(singleCardPhases.includes(g.phase)){
  selected=on?[]:[id];
 }else{
  if(why){toast(why);return}
  selected=on?[]:[id];
 }
 if(hasDom&&g.phase==='play'&&!on&&typeof CardFlow!=='undefined')CardFlow?.dismiss();
 sfx(on?'unpick':'pick');save();
 if(hasDom&&g.phase==='play'&&!dragState?.active)return previewHand(true);
 render();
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
 const a=`<h3>茂著</h3><p class="skillbox">${fmtSkill(peixiuOfficial.mao)}</p><p class="skilltip">操作说明：开局及绘完当前地图后自动从牌堆底补齐缺花色并展开新图；进图解锁州技、过城解锁城技。回合结束时至多随机展示三项：标注「获技即时」的技能立即结算；标注「回合末选发」的技能会在回合结束时立即询问是否发动并提供选牌、选目标或观星排布配套操作；「祁县」为出牌阶段每回合主动技；其余为持续/触发技直至下回合结束。</p>`;
 const b=`<h3>尽览</h3><p class="skillbox">${fmtSkill(peixiuOfficial.jin)}</p><p class="skilltip">操作说明：<b>${sts('R')} 东　${sts('L')} 西　${sts('D')} 南　${sts('U')} 北</b>。蓝衣行者为当前位置，使用牌并结算后沿对应方向直行至山地或边界并依序结算沿途城市（每图每城仅一次）。出牌前可勾选/取消「走图」或切换「询问走图 / 自动走图」；己方回合内使用无懈可击、躲杀的闪或自救桃酒也可走图；决斗与南蛮打出的杀、无花色丈八转化、重铸与弃牌不触发尽览。点城市可看效果，路线提示给出忽略手牌的最短走法，预览落点无解时会提醒。点指令栏的「详」可展开完整牌效和走图信息。</p>`;
 const c=`<h3>采风</h3><p class="skillbox">${fmtSkill(peixiuOfficial.cai)}</p><p class="skilltip">操作说明：出牌阶段点「采风」，可选取手牌或自己的装备（已装备牌点左下栏，窄屏点「选装备」）。优先从牌堆、不足时从弃牌堆随机获得非本次弃置花色的牌；若同时弃置四种花色则获得 0 张。展开新地图后可再次发动。</p>`;
 const pool=`<h3>本回合已解锁 ${g.pool.length} 项</h3>${g.pool.map(x=>`<p><b>${x.name}</b>　${talents[x.key][0]}</p>`).join('')}`;
 const title=focus==='mao'?'茂著 · 技能说明':focus==='jin'?'尽览 · 采风 · 技能说明':'单挑演练 · 规则';
 const reading='<h3>临时结算区与出牌节奏</h3><p>电脑端在士兵左侧按顺序显示出牌与响应，右侧显示最近四张弃牌。判定后实际弃掉的牌会标记「判定」。等你出牌、选牌或决定是否走图时，牌序会一直保留。结算完毕后牌框会自动收起。士兵自动行动，需要你响应时会停下等待。士兵回合内暂停撤回和整理手牌。点左上角的速度按钮可切换常规和疾速。判定时可以暂停看牌或提前查看结果。</p>';
 modal(title,focus==='mao'?a+pool:focus==='jin'?b+c:intro+reading+a+b+c+`<details><summary>查看 ${Object.keys(info).length} 种牌的效果</summary>${Object.entries(info).map(([n,d])=>`<p><b>${n}</b>　${d}</p>`).join('')}</details>
 <h3>演练范围</h3><p>默认地图参考十六州路线资料，州技和城技按本练习器的双人规则结算。点「推演」可换起点试算，不会改动牌局。牌堆含 104 张标准牌、4 张 EX 和 52 张军争牌（另含地图专属宝物【虚妄之冕】【螭纹玉佩】）。点右上角「第 N 轮 / 剩余牌」查完整牌表。装备和延时锦囊留在角色区域，点立绘查看。伤害、判定和反制按双人演练规则结算。五谷丰登、桃园结义和铁索连环按目标分别结算无懈。部分装备自动发动。装备丈八蛇矛后，出牌或应对决斗、南蛮入侵、借刀杀人时，点「丈八蛇矛」选两张手牌合杀。可按 Esc 退回。</p><p>FreeKill v0.5.25 的标准与军争牌包在构建时转换，游戏运行时无需安装客户端。上游 Lua 源码及 GPL 许可随源码包提供。</p> <p>允许浏览器存储时，刷新后点「继续游戏」可回到原局。快捷键支持数字 1–9 选牌，回车确认，Esc 取消选牌，<b>Z 撤回上一步</b>，S 整理手牌，H 切换手牌与最短路线提示，E 结束回合；支持双击与上拖出牌。</p>`)
}
function setup(pickIdx=-1,layout='reference',demo=g.demo&&pickIdx===0,soldierHp=onCover?4:D.maxHp(g,1)){
 const preset=layout==='compact'||layout==='classic'?layout:'reference';
 const curAi=g.aiMode==='standard'?'standard':'smart';
 modal('开始新对局',`<section class="game-setup${onCover?' cover-setup':''}">
   <div class="duel-title">
    <div class="art-preview me" aria-hidden="true"></div>
    <div><b>裴秀</b><span>我方 · 先手</span></div>
    <i aria-hidden="true">对</i>
    <div><b>士兵</b><span>电脑 · 后手</span></div>
    <div class="art-preview bot" aria-hidden="true"></div>
   </div>
   <label class="formrow">地图布局<select id="lselect"><option value="reference">十六州 · 参考站格号</option><option value="compact" ${preset==='compact'?'selected':''}>旧版简图 · 5×5</option><option value="classic" ${preset==='classic'?'selected':''}>原练习图 · 7×5</option></select></label><div class="formrow"><label for="mselect">起始地图</label><div class="zhou-picker"><select id="mselect"><option value="-1" ${pickIdx===-1?'selected':''}>随机一州</option>${Terrain.maps.map((m,i)=>`<option value="${i}" ${i===pickIdx?'selected':''}>${m.name}</option>`).join('')}</select><button type="button" data-c="map-picker">舆图</button></div></div>
 <label class="formrow">起手牌<select id="dselect"><option value="0">随机发牌</option><option value="1" ${demo?'selected':''}>教学手牌</option></select></label>
 <label class="formrow">士兵策略<select id="aiselec"><option value="smart" ${curAi==='smart'?'selected':''}>进阶老练（智能拆顺与防具识别）</option><option value="standard" ${curAi==='standard'?'selected':''}>演练标准（基础出牌）</option></select></label>
 <label class="formrow">出牌节奏<select id="speedselect">${Object.entries(playPaces).map(([key,option])=>`<option value="${key}" ${aiSpeed===key?'selected':''}>${option.description}</option>`).join('')}</select></label>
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
function atlasList(){
 modal('十六州 · 练习图录',`<p>选择一州作为新对局的起点。步数按初始位置计算，不考虑手牌限制。当前为${g.reference?'十六州参考图':g.compact?'旧版简图':'原练习图'}。</p><div class="buttons">${btn('maps','返回舆图')}${btn('study','自由推演 · 不改动当前对局','teal')}</div><div class="choosegrid">${(g.reference?Terrain.provinceOrder:Terrain.maps.map((_,i)=>i)).map(i=>{const m=(g.reference?Terrain.reference:g.compact?Terrain.compact:Terrain.maps)[i];return `<button class="pick" data-c="setmap" data-i="${i}"><b>${m.name}</b><span>${g.reference?'第 '+(m.start+1)+' 格起　':''}${m.cities.length} 城　最短 ${Terrain.solve(m)?.length??'—'} 步　${m.cities.filter(c=>c.type==='draw').reduce((a,c)=>a+c.n,0)} 张奖励牌 ${g.m===i?' · 当前':''}<br>州技：${talents[m.name]?.[0]||''}</span></button>`}).join('')}</div>`)
}
function click(cmd,i,btnEl=null){
 if(showingJudgment())return;
 // 快捷键和按钮共用此处，避免在对方行动或等待响应时改变牌局。
 if(soldierTurn()&&['undo','quicknew','sort','auto','aimode','toggleselfwuxie','walkmode','convert'].includes(cmd))return;
 if(g.phase==='ai'&&cmd==='clear')return;
 if(extraCalls(cmd,i))return;
 if(cmd==='court')return Court.open();
 if(cmd==='stamps')return SealBook.open();
 if(cmd==='close')return closeModal();
 if(cmd==='prompt-info')return showPromptDetail();
 if(cmd==='audio'){sound=!sound;if(hasDom)Court.rememberAudio(sound);sfx('pick');speaker();save();toast(sound?'音效已开启':'音效已关闭');return}
 if(cmd==='card')return pickCard(i);
 if(cmd==='star-move'&&g.phase==='stargaze'){
  D.act(g,'star-move',[],{id:i,to:btnEl?.dataset?.dir});sfx('pick');save();return render(true);
 }
 if(cmd==='mianzhu-toggle'&&g.phase==='mianzhu'){
  D.act(g,'mianzhu-toggle',[],{id:i});sfx('pick');save();return render(true);
 }
 if(cmd==='equipmenu'&&(g.phase==='exchange'||g.phase==='axe'||(g.phase==='zangke'&&g.pending?.step==='own')||(g.phase==='skillpick'&&g.pending?.mode==='cards'&&g.pending.allowEquip))){
  const eqs=Object.values(g.equip[0]).filter(c=>!D.reason(g,c));
  const title=g.phase==='exchange'?'采风 · 选择装备':g.phase==='axe'?'贯石斧 · 选择装备':g.phase==='zangke'?'牂牁 · 选择装备':g.pending.t+' · 选择装备';
  return modal(title,'<p>点选已装备的牌可加入或移出本次选牌。</p><div class="choosegrid">'+
   eqs.map(c=>btn('cost',(selected.includes(c.id)?'已选　':'')+D.fmt(c),selected.includes(c.id)?'primary':'',false,'data-i="'+c.id+'"')).join('')+'</div>')
 }
 if(cmd==='cost'&&(g.phase==='exchange'||g.phase==='axe'||(g.phase==='zangke'&&g.pending?.step==='own')||(g.phase==='skillpick'&&g.pending?.mode==='cards'&&g.pending.allowEquip))){if(sheet.open)sheet.close();return pickCard(i)}
 if(cmd==='clear'){
  const simple=hasDom&&g.phase==='play'&&!convert&&!dragState?.active;
  selected=[];convert=false;save();return simple?previewHand(true):render()
 }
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
 if(cmd==='quicknew'){newGame({compact:!!g.compact,reference:!!g.reference,start:-1,demo:false,soldierHp:D.maxHp(g,1),aiMode:g.aiMode==='standard'?'standard':'smart'});toast('随机新局 · 展开'+D.map(g).name);return}
 if(cmd==='aispeed'){
  aiSpeed=pace().next;
  syncSpeedButton();renderSide(1);save();
  if(sheet.open)extraCalls('person',1);
  else{
   renderCommand();schedule();
   if(hasDom&&typeof CardFlow!=='undefined')CardFlow?.retime()
  }
  toast('士兵出牌 · '+pace().description);return
 }
 if(cmd==='aimode'){
  if(g.aiMode==='standard')delete g.aiMode;else g.aiMode='standard';
  save();if(sheet.open)extraCalls('person',1);
  toast(g.aiMode==='standard'?'士兵策略已切为：演练标准':'士兵策略已切为：进阶老练');return
 }
 if(cmd==='toggleselfwuxie'){
  if(g.skipSelfWuxie)delete g.skipSelfWuxie;else g.skipSelfWuxie=true;
  save();if(sheet.open)extraCalls('person',0);
  toast(g.skipSelfWuxie?'已关闭己方锦囊自无懈询问':'已开启己方锦囊自无懈询问（拆/顺/无中等可自无懈走图）');return
 }
 if(cmd==='noselfwuxie'){
  go('noselfwuxie');toast('本局已关闭自无懈询问（可在裴秀详情弹窗中重新开启）');return
 }
 if(cmd==='undo'){
  if(!undoStack.length){toast('当前没有可撤回的操作');return}
  clearTimeout(timer);clearTimeout(foeShowTimer);
  if(hasDom&&typeof CardFlow!=='undefined')CardFlow?.clear();
  if(sheet.open)sheet.close();
  const snap=undoStack.pop();
  g=JSON.parse(snap.gRaw);roundHistory=JSON.parse(snap.rhRaw);currentCycle=snap.cycle;
  resetUI();convert=!!snap.convert;plan=snap.plan!==false;
  save();render(true);if(hasDom&&typeof CardFlow!=='undefined')CardFlow?.sync();sfx('unpick');
  toast('已撤回上一步'+(undoStack.length?`（余 ${undoStack.length} 步）`:''));return
 }
 if(cmd==='walkmode'){walkAsk=!walkAsk;save();renderMap();toast(walkAsk?'尽览：出牌后询问是否走图':'尽览：出牌后自动走图');return}
 if(['confirm','cancel','pass','active','skill-sha','skill-dismantle'].includes(cmd))return go(cmd);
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
 if(cmd==='hint'){if(!hint)folded=false;hint=!hint;save();renderMap();renderCommand();renderCardTip();if(hasDom&&typeof CardFlow!=='undefined')CardFlow?.reposition();return}
 if(cmd==='zhou-cover'||cmd==='maps'||cmd==='map-picker')return openZhouMap(cmd==='map-picker');
 if(cmd==='map-list')return atlasList();
 if(cmd==='study-open')return setup(i);
 if(cmd==='new')return setup();
 if(cmd==='setmap')return setup(i,mapVersion(g));
 if(cmd==='start')return startConfiguredGame();
 if(cmd==='replay')return newGame({compact:!!g.compact,reference:!!g.reference,start:g.requestedMap??g.start,demo:g.demo,seed:g.initial,soldierHp:D.maxHp(g,1),aiMode:g.aiMode==='standard'?'standard':'smart'});
 if(cmd==='journal')return showLog();
 if(cmd==='again')return displayPop();
 if(cmd==='counts')return modal('军争 · 160 张',`<div class="stats"><b>牌堆 ${g.pile.length}</b><b>手牌 ${g.hand.flat().length}</b><b>场上 ${[...D.board(g,0),...D.board(g,1),...g.table].length}</b><b>弃牌 ${g.bin.length}</b></div><div class="buttons">${btn('catalog','查看完整牌表','primary')}</div><h3>弃牌堆 · 最近弃置在前</h3><p>${g.bin.slice().reverse().map(c=>D.fmt(c)+judgeNote(c)).join('　')||'暂无弃牌'}</p>`);
 if(['rules','mao','jin'].includes(cmd))return showRules(cmd==='rules'?'':cmd);
 if(cmd==='city'){
  const c=D.map(g).cities[i],b=D.keys(g.m,i,g.compact,g.reference);
  const trial=g.reference?`<div class="buttons">${btn('study-at','从本格推演','teal',false,'data-i="'+c.pos+'"')}${btn('close','返回对局')}</div>`:'';
  return modal(c.name+((g.mask&(1<<i))?' · 已绘制':''),`<p>第 ${c.pos+1} 格，经过时${cityText(c)}。每图仅触发一次。</p><h3>解锁的临时技能</h3><p>${talents[b.key][0]}回合结束时有机会选取。</p>${trial}`)
 }
 if(cmd==='buff'){
  if(g.phase==='skillpick'&&g.pending?.t===g.buff?.key)return go('cancel');
  const b=g.buff,tm=D.skillTiming(b.key);
  const op=D.able(g)?btn('active',actText(b.key),'primary'):'';
  const status=tm==='active'?(g.usedTurn?.[b.key]?'本回合已发动过（每回合限一次）。':'出牌阶段可发动，点击下方自选装备牌重铸。'):
   b.used?'本次获技效果已在回合结束时结算完毕。':
   g.turn?'持续至你的下回合结束。':'持续至本回合结束。';
  return modal('临时技能 · '+b.name,`<p>${talents[b.key][0]}</p><p>${status}</p><div class="buttons">${btn('close','关闭')}${op}</div>`)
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
  hoverId=id;previewHand();
 });
 $('cards').addEventListener('pointerleave',()=>{
  if(hoverId===null)return;
  hoverId=null;if(!selected.length)previewHand()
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
  if(dragState||e.isPrimary===false||e.button!==0||onCover||sheet.open||g.phase==='ai')return;
  const b=e.target.closest('button[data-c="card"]');
  if(!b)return;
  const id=Number(b.dataset.i),card=g.hand[0].find(x=>x.id===id);
  if(!card)return;
  const r=logicalRect(b.getBoundingClientRect()),pt=point(e);
  const st=dragState={id,card,el:b,previous:selected.slice(),pid:e.pointerId,x0:pt.x,y0:pt.y,ox:pt.x-r.left,oy:pt.y-r.top,w:r.width,h:r.height,
   ids:g.hand[0].map(c=>c.id),phase:g.phase,touch:e.pointerType==='touch',active:false,ghost:null,
   canMove:g.hand[0].length>1&&g.phase!=='end'&&!soldierTurn()};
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

 /* ===== 琅琊 · 观星直接拖动排序（支持行内任意调序 & 牌堆顶/底跨区拖放，兼容鼠键与触屏） ===== */
 let sgDrag=null;
 function sgCleanup(){
  if(!sgDrag)return;
  sgDrag.el?.classList.remove('sg-dragging');
  sgDrag.ghost?.remove();
  sgDrag.bar?.remove();
  sheet.querySelectorAll('.stargaze-zone.sg-over').forEach(z=>z.classList.remove('sg-over'));
  sgDrag=null;
 }
 function sgLocateDrop(cx,cy){
  const zones=[...sheet.querySelectorAll('.stargaze-zone[data-sg-zone]')];
  if(!zones.length)return null;
  let bestZone=zones[0],bestDist=Infinity;
  for(const z of zones){
   const r=z.getBoundingClientRect();
   const dy=cy<r.top?r.top-cy:cy>r.bottom?cy-r.bottom:0;
   const dx=cx<r.left?r.left-cx:cx>r.right?cx-r.right:0;
   const d=dy*2+dx;
   if(d<bestDist){bestDist=d;bestZone=z}
  }
  const zone=bestZone.dataset.sgZone;
  const row=bestZone.querySelector('.stargaze-row');
  const sibs=[...row.querySelectorAll('.stargaze-item:not(.sg-dragging)')];
  if(!sibs.length){
   const rr=row.getBoundingClientRect();
   return {zone,zoneEl:bestZone,index:0,barX:rr.left+rr.width/2,barY:rr.top+8,barH:Math.max(48,rr.height-16)};
  }
  // 找到垂直距离最近的一行（兼容窄屏换行），再按水平中心决定插入位置
  const rects=sibs.map((el,i)=>({el,i,r:el.getBoundingClientRect()}));
  let minRowDy=Infinity;
  for(const it of rects){const dy=Math.abs(cy-(it.r.top+it.r.height/2));if(dy<minRowDy)minRowDy=dy}
  const sameRow=rects.filter(it=>Math.abs(cy-(it.r.top+it.r.height/2))<=minRowDy+42);
  let insertIdx=sameRow[sameRow.length-1].i+1;
  let ref=sameRow[sameRow.length-1].r,atEnd=true;
  for(const it of sameRow){
   if(cx<it.r.left+it.r.width/2){insertIdx=it.i;ref=it.r;atEnd=false;break}
  }
  const barX=atEnd?ref.right+5:ref.left-5;
  return {zone,zoneEl:bestZone,index:insertIdx,barX,barY:ref.top+4,barH:ref.height-8};
 }
 sheet.addEventListener('pointerdown',e=>{
  if(g.phase!=='stargaze'||e.isPrimary===false||e.button!==0)return;
  if(e.target.closest('button'))return;
  const item=e.target.closest('.stargaze-item[data-sg-id]');
  if(!item)return;
  const r=item.getBoundingClientRect();
  sgDrag={
   id:Number(item.dataset.sgId),el:item,pid:e.pointerId,
   x0:e.clientX,y0:e.clientY,ox:e.clientX-r.left,oy:e.clientY-r.top,w:r.width,h:r.height,
   active:false,ghost:null,bar:null,drop:null
  };
  try{item.setPointerCapture(e.pointerId)}catch{}
 });
 window.addEventListener('pointermove',e=>{
  const st=sgDrag;if(!st||e.pointerId!==st.pid||g.phase!=='stargaze')return;
  const dx=e.clientX-st.x0,dy=e.clientY-st.y0;
  if(!st.active){
   if(Math.hypot(dx,dy)<5)return;
   st.active=true;
   const cardEl=st.el.querySelector('.card');
   const gh=document.createElement('div');
   gh.className='sg-drag-ghost';
   gh.style.width=st.w+'px';
   gh.innerHTML=cardEl?cardEl.outerHTML:st.el.innerHTML;
   sheet.appendChild(gh);
   const bar=document.createElement('div');
   bar.className='sg-insert-bar';
   sheet.appendChild(bar);
   st.ghost=gh;st.bar=bar;
   st.el.classList.add('sg-dragging');
   sfx('pick');
  }
  if(e.cancelable)e.preventDefault();
  st.ghost.style.left=(e.clientX-st.ox)+'px';
  st.ghost.style.top=(e.clientY-st.oy)+'px';
  st.ghost.style.transform='scale(1.05) rotate('+Math.max(-8,Math.min(8,dx*.04))+'deg)';
  const drop=sgLocateDrop(e.clientX,e.clientY);
  st.drop=drop;
  sheet.querySelectorAll('.stargaze-zone.sg-over').forEach(z=>{if(z!==drop?.zoneEl)z.classList.remove('sg-over')});
  if(drop){
   drop.zoneEl.classList.add('sg-over');
   st.bar.style.left=drop.barX+'px';
   st.bar.style.top=drop.barY+'px';
   st.bar.style.height=drop.barH+'px';
   st.bar.style.display='block';
  }else st.bar.style.display='none';
 });
 const sgEnd=e=>{
  const st=sgDrag;if(!st||e.pointerId!==st.pid)return;
  const ok=e.type==='pointerup'&&st.active&&st.drop&&g.phase==='stargaze';
  const id=st.id,drop=st.drop;
  sgCleanup();
  if(ok){
   D.act(g,'star-place',[],{id,zone:drop.zone,index:drop.index});
   sfx('pick');save();render(true);
  }
 };
 window.addEventListener('pointerup',sgEnd);
 window.addEventListener('pointercancel',sgEnd);
 sheet.addEventListener('dragstart',e=>{if(g.phase==='stargaze')e.preventDefault()});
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
 // 不同结算阶段可能重建按钮。用点击次数和实体编号一起识别双击。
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
 click(cmd,id,b);
});
document.addEventListener('change',e=>{if(['walk','foldwalk'].includes(e.target.id)&&mayWalk()){plan=e.target.checked;save();renderMap();renderCommand();renderCardTip()}});
sheet.addEventListener('cancel',e=>{e.preventDefault();if(sheet.dataset.lock!=='1')closeModal()});
sheet.addEventListener('click',e=>{if(e.target!==sheet||sheet.dataset.lock==='1')return;const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()});
$('tray').addEventListener('wheel',e=>{
 const tray=$('tray');
 if(e.deltaY&&tray.scrollWidth>tray.clientWidth&&Math.abs(e.deltaX)<Math.abs(e.deltaY)){tray.scrollLeft+=e.deltaY;e.preventDefault()}
},{passive:false});
document.addEventListener('keydown',e=>{
 if(showingJudgment()){
  if(e.repeat&&['Enter','Escape',' '].includes(e.key))e.preventDefault();
  return
 }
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
 if(e.key==='Escape'){if(['exchange','pair'].includes(g.phase)||(g.phase==='skillpick'&&g.pending?.t==='祁县'))go('cancel');else if(['jinlan','counter'].includes(g.phase))go('pass');else click('clear')}
 if(e.key==='Enter'&&!['BUTTON','INPUT','SELECT'].includes(e.target.tagName)){
  e.preventDefault();
  const cmd=g.phase==='counter'&&!g.turn&&!plan?'confirmNoWalk':'confirm';
  $('command').querySelector('[data-c="'+cmd+'"]:not(:disabled)')?.click()
 }
 if((e.key==='s'||e.key==='S')&&!['INPUT','SELECT'].includes(e.target.tagName))click('sort',NaN);
 if((e.key==='h'||e.key==='H')&&!['INPUT','SELECT'].includes(e.target.tagName))click('hint');
 if((e.key==='e'||e.key==='E')&&g.phase==='play'&&!['INPUT','SELECT'].includes(e.target.tagName))click('end');
 if((e.key==='z'||e.key==='Z')&&!['INPUT','SELECT'].includes(e.target.tagName))click('undo');
});
window.addEventListener('resize',refreshScreen);
let onCover=hasDom&&!!$('welcome');
// 等首帧完成布局后再放卷。重绘地图仅替换内页，不重置正在运行的卷轴。
function unrollAtlas(){
 const atlas=$('atlas'),edge=atlas.querySelector('.map-edge');
 const enabled=()=>!$('tabletop').classList.contains('folded')&&!document.documentElement.classList.contains('quiet-fx')&&
  window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
 if(!edge||!enabled())return;
 function settle(e){
  if(e&&(e.target!==edge||e.animationName!=='spread-map'))return;
  delete atlas.dataset.unroll;
  edge.removeEventListener('animationend',settle);
  edge.removeEventListener('animationcancel',settle)
 }
 edge.addEventListener('animationend',settle);
 edge.addEventListener('animationcancel',settle);
 atlas.dataset.unroll='ready';
 // 首次绘制整张牌桌时浏览器可能停顿，暂停态不消耗开卷时间。
 // 正常约等三帧；慢设备最多采样十次，期间对局照常响应。
 let first,last,steady=0,frames=0;
 requestAnimationFrame(function launch(){
  if(atlas.dataset.unroll!=='ready')return;
  if(!enabled()){settle();return}
  const now=performance.now();
  first??=now;
  steady=now-last<=40?steady+1:0;last=now;
  if(++frames<10&&(now-first<48||steady<2)){requestAnimationFrame(launch);return}
  atlas.dataset.unroll='running'
 })
}
function leaveCover(){
 onCover=false;
 if(hasDom&&$('welcome')){
  $('welcome').hidden=true;
  unrollAtlas()
 }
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
 undoStack=[];
 if(hasDom&&Court.audioChoice!==null)sound=Court.audioChoice;
 leaveCover();render(true);if(hasDom&&typeof CardFlow!=='undefined')CardFlow?.sync();save()
}
function startConfiguredGame(){
 const soldierHp=hasDom?$('soldierHp').valueAsNumber:4;
 if(!Number.isInteger(soldierHp)||soldierHp<1||soldierHp>99)return;
 const cfg={compact:$('lselect').value!=='classic',reference:$('lselect').value==='reference',
  start:Number($('mselect').value),soldierHp,demo:$('dselect').value==='1',
  aiMode:$('aiselec')?.value==='standard'?'standard':'smart'};
 if($('speedselect'))aiSpeed=Object.hasOwn(playPaces,$('speedselect').value)?$('speedselect').value:'normal';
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
