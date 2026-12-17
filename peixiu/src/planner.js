/* 自由推演独立于对局。试算不发牌、不发技能、不写入对局存档。 */
let trial;
function studyAction(cmd,i){
 if(cmd==='study-at'&&g.reference){
  trial={index:g.m,pos:g.pos,mask:g.mask};
  cmd='study-cell'
 }
 if(cmd==='study'||cmd==='study-map'||cmd==='study-reset'){
  const index=cmd==='study'?g.m:cmd==='study-map'?i:trial.index;
  const current=cmd==='study'&&g.reference;
  trial={index,pos:current?g.pos:Terrain.reference[index].start,mask:current?g.mask:0};
 }
 const m=Terrain.reference[trial.index];
 if(cmd==='study-cell'&&m.tiles.includes(i)){
  trial.pos=i;
  const j=m.cities.findIndex(c=>c.pos===i);
  if(j>=0)trial.mask|=1<<j;
 }
 const {mask,pos}=trial;
 const route=Terrain.solve(m,pos,mask,true);
 const left=m.cities.filter((c,i)=>!(mask&(1<<i)));
 const states=Terrain.provinceOrder.map(id=>`<button data-c="study-map" data-i="${id}" aria-pressed="${trial.index===id}">${Terrain.reference[id].name}</button>`).join('');
 const order=[];
 let v={pos,mask};
 for(const d of route||''){
  v=Terrain.step(m,v.pos,v.mask,d,mask);
  order.push(...v.taken)
 }
 const move=route===null?'当前起点无法走完剩余城市':route?
   [...route].map(d=>`<span title="向${dir[d]}">${sts(d)}${arrow[d]}</span>`).join(''):'已绘完全部城市';
 const board=Array.from({length:25},(_,p)=>{
  if(!m.tiles.includes(p))return '<div></div>';
  const j=m.cities.findIndex(c=>c.pos===p),city=m.cities[j],active=city&&!(mask&(1<<j)),here=pos===p;
  const label='第 '+(p+1)+' 格'+(here?' · 当前位置':'')+(city?' · '+city.name+' · '+(active?cityText(city):'已移除'):'');
  const rank=order.indexOf(j)+1;
  return `<button class="study-cell${here?' current':''}" data-c="study-cell" data-i="${p}" data-pos="${p+1}" aria-label="${label}" title="${label}"><small>${p+1}</small>${here?pin:active?`<span class="reward" data-small="${city.type==='draw'?'摸':city.type==='heal'?'回':arrow[city.dir]}${city.n}">${reward(city)}</span><b>${city.name}</b>${rank?`<em>${rank}</em>`:''}`:city?'✓':''}</button>`
 }).join('');
 modal(m.name+' · 路线推演',`<section class="study-panel">
 <div class="study-tabs">${states}</div>
 <div class="study-top"><strong>第 ${pos+1} 格　剩 ${left.length} 城</strong><button data-c="study-reset">重置本州</button></div>
 <div class="study-board">${board}</div>
 <div class="study-moves">${route?`<b>${route.length} 步</b>`:''}${move}</div>
 <p>点格试算，点城移除，圈号为顺序。推演可重复用箭头，实战每城仅一次。试算不改局面。</p>
 <div class="buttons">${btn('study-open','用本州新开局','',false,'data-i="'+trial.index+'"')}${btn('close','返回对局','primary')}</div></section>`)
}
