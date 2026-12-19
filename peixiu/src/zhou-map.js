// 山河底图只示州名方位。所有州号、城池和路线沿用当前布局的数据。
function openZhouMap(fromSetup=false){
 const form=fromSetup?sheet.querySelector('.game-setup'):null;
 const preset=onCover?coverPreset():null;
 const layout=form?$('lselect').value:mapVersion(onCover?(preset||{reference:true}):g);
 const maps=layout==='classic'?Terrain.maps:Terrain[layout];
 const here=onCover||form?-1:g.m;
 const points={
  凉州:[236,211],秦州:[413,393],雍州:[560,375],梁州:[494,512],益州:[395,621],宁州:[333,867],
  并州:[706,243],幽州:[885,158],冀州:[849,283],司州:[702,390],青州:[981,342],
  兖州:[845,393],徐州:[976,460],豫州:[810,490],荆州:[688,551],扬州:[915,557]
 };
 const chosen=form?Number($('mselect').value):preset?.start;
 let index=maps[chosen]?chosen:here>=0?here:maps.findIndex(m=>m.name==='司州');
 const marks=layout==='reference'?SealBook.progress():[];
 const entries=Terrain.provinceOrder.map(i=>{
  const name=maps[i].name,[x,y]=points[name];
  const note=i===here?'本局所在':marks[i]===15?'州印已成':'';
  return `<button type="button" class="zhou-name${i===here?' here':''}${marks[i]===15?' sealed':''}" data-zhou="${i}" style="left:${x/14.48}%;top:${y/10.86}%" aria-controls="zhouInfo" aria-label="${name}${note?'，'+note:''}" title="${name} ${note}">${name}</button>`
 }).join('');
 modal('十六州舆图',`<section class="zhou-book">
  <div class="zhou-window">
   <div class="zhou-scroll" role="group" aria-label="点选州名">
    <div class="zhou-geography" aria-hidden="true">
     <i class="zhou-title">西晋十六州图<small>示意</small></i><i class="zhou-sea">东海</i><i class="zhou-empire">吴</i>
     <i class="zhou-river yellow">黄河</i><i class="zhou-river yangtze">长江</i>
     <i class="zhou-capital">洛阳</i>
    </div>${entries}
   </div>
  </div>
  <div class="zhou-side"><div id="zhouInfo" aria-live="polite"></div><div class="zhou-actions"></div></div>
 </section>`);
 if(!hasDom)return;
 const book=sheet.querySelector('.zhou-book');
 const view=book.querySelector('.zhou-window'),scroll=book.querySelector('.zhou-scroll');
 const buttons=Array.from(book.querySelectorAll('[data-zhou]'));
 const head=sheet.querySelector('.sheethead');
 head.lastElementChild.insertAdjacentHTML('beforebegin',`<div class="zhou-tools">
  <button type="button" class="zhou-zoom" aria-pressed="false">放大</button>
  <button type="button" class="zhou-list" aria-pressed="false">列表</button>
  ${!onCover&&!form?'<button type="button" data-c="map-list">步数表</button>':''}
 </div>`);
 function back(){
  modal('开始新对局','');
  sheet.append(form);
  form.querySelector('[data-c="map-picker"]').focus();
  if(onCover)showReplaceNote(form.querySelector('.replace-note'),readSlot())
 }
 if(form)book.backToSetup=back;
 function select(i){
  index=i;
  const m=maps[i],live=i===here;
  const pos=live?g.pos:m.start,mask=live?g.mask:0;
  const route=Terrain.solve(m,pos,mask),steps=route?.length;
  const path=route?[...route].map(d=>`<span title="向${dir[d]}">${sts(d)}${arrow[d]}</span>`).join(''):'';
  const ink=live?mask:(marks[i]||0);
  const progress=m.cities.filter((_,k)=>ink&(1<<k)).length;
  const status=live?'本局已绘':marks.length?'累计足迹':'城池';
  const cities=m.cities.map((c,k)=>{
   const done=!!(ink&(1<<k));
   const short=done&&live?'已绘':(c.type==='draw'?'摸':c.type==='heal'?'回':arrow[c.dir])+c.n;
   return `<li class="${done?'marked':''}"><i aria-label="第 ${c.pos+1} 格">${c.pos+1}</i><b>${c.name}</b><span data-short="${short}">${done&&live?'本局已绘':cityText(c)}</span>${done&&!live?'<em>访</em>':''}</li>`
  }).join('');
  for(const b of buttons)b.setAttribute('aria-pressed',String(+b.dataset.zhou===i));
  $('zhouInfo').innerHTML=`<div class="zhou-heading"><strong>${m.name}</strong>${live?'<em>所在</em>':''}<span>${status} ${live||marks.length?progress+' / ':''}${m.cities.length}</span></div>
   <div class="zhou-distance">${live?'当前':'起点'}第 ${pos+1} 格　·　${steps==null?'暂无路线':steps===0?'已绘完':'最短 '+steps+' 步'}</div>
   <ul>${cities}</ul>${path?`<div class="zhou-path" aria-label="最短路线">${path}</div>`:''}<div class="zhou-talent"><b>州技</b>${talents[m.name][0]}</div>`;
  const study=live?'study':'study-map';
  const tools=book.querySelector('.zhou-actions');
  tools.innerHTML=`${!onCover&&!form?btn(study,layout==='reference'?'路线推演':'参考图推演','teal',false,'data-i="'+i+'"'):''}
   <button type="button" class="btn ${form||onCover?'primary':''} zhou-apply">${form?'选定'+m.name:onCover?'以'+m.name+'为起点':'新局设置'}</button>`;
  tools.querySelector('.zhou-apply').onclick=()=>{
   if(form){back();$('mselect').value=String(index);return}
   setup(index,layout,preset?.demo??false,onCover?preset?.soldierHp??4:D.maxHp(g,1))
  }
 }
 const zoom=head.querySelector('.zhou-zoom'),list=head.querySelector('.zhou-list');
 function enlarge(on){
  view.classList.toggle('enlarged',on);
  zoom.textContent=on?'全图':'放大';
  zoom.setAttribute('aria-pressed',String(on));
  const active=buttons.find(b=>+b.dataset.zhou===index);
  view.scrollLeft=active.offsetLeft-view.clientWidth/2;
  view.scrollTop=active.offsetTop-view.clientHeight/2
 }
 zoom.onclick=()=>enlarge(!view.classList.contains('enlarged'));
 list.onclick=()=>{
  enlarge(false);
  const listing=view.classList.toggle('listing');
  zoom.disabled=listing;
  list.textContent=listing?'舆图':'列表';
  list.setAttribute('aria-pressed',String(listing));
 };
 scroll.onclick=e=>{
  const b=e.target.closest('button[data-zhou]');
  if(b)select(+b.dataset.zhou)
 };
 select(index)
}
