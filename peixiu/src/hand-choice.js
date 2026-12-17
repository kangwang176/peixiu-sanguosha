// 只读公开牌和手牌数量。每张背面都提交 -1，由牌局原有的随机规则决定结果。
// 保持函数声明可提升，使恢复中的待选弹窗也能在页面载入时直接打开。
function showHandChoice(){
 if(!['target','harvest'].includes(g.phase))return false;
 const harvest=g.phase==='harvest',rows=[];
 const add=(label,cards,blind=false)=>{
  if(!cards.length)return;
  rows.push(`<div class="choose-row" role="group" aria-label="${label}区，共 ${cards.length} 张">
    <div class="choose-zone" aria-hidden="true"><span>${label}</span><small>${cards.length}</small></div>
    <div class="choose-row-cards${blind?' blind-row':''}">${cards.join('')}</div></div>`)
 };
 const openCard=(c,index)=>{
  const desc=D.fmt(c),title=esc(desc+' · '+c.kind+' · '+info[c.t]);
  return `<button type="button" data-c="choose" data-i="${index}" class="choose-face" title="${title}" aria-label="${title}">
   ${cardView(c,-1)}<b class="choose-caption">${esc(desc)}</b></button>`
 };
 const title=harvest?'五谷丰登':g.pending.t;
 let prompt='选择一张明牌加入手牌';
 if(harvest){
  add('明牌',g.table.slice(D.harvestBase(g)).map(openCard))
 }else{
  const count=g.hand[1].length;
  const back='<span class="choose-back" aria-hidden="true"><i>行</i></span>';
  add('手牌',Array.from({length:count},(_,i)=>
   `<button type="button" class="choose-face" data-c="choose" data-i="-1" aria-label="第 ${i+1} 个牌背，随机选择一张手牌" title="随机选择一张士兵手牌" style="--order:${Math.min(i,8)}">${back}</button>`),true);
  const publicCards=cs=>cs.map(c=>openCard(c,c.id));
  add('装备',publicCards(Object.values(g.equip[1])));
  add('判定',publicCards(g.judge[1]));
  prompt=(title==='顺手牵羊'?'获得':'弃置')+'士兵的一张牌'
 }
 const foot=harvest?'其余明牌按结算顺序分配':g.hand[1].length?'点牌背随机选一张手牌，明牌可指定':'点选一张明牌';
 modal(title+'<small>'+prompt+'</small>',
  `<section class="choose-zones">${rows.join('')}</section><div class="choose-foot">${foot}</div>`,true);
 return true
}
