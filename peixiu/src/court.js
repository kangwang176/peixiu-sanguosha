// 游戏外观和收集进度使用独立键，不占用当前局与上一份备份。
const Court=(()=>{
 const key='dc-beta-peixiu-studio-v1';
 const themes=[['jade','青山入画','玉青 · 晨光'],['ember','金陵夜宴','朱砂 · 暖灯'],['classic','旧时案几','原版 · 木纹']];
 const heroSkins=SkinCatalog.list.map(s=>[s.id,s.name,s.description]);
 let pref={scene:'jade',heroSkin:'buzhang',legStatic:false,quiet:false,audio:null},stored=true;
 const root=document.documentElement;
 function persist(){
  try{localStorage.setItem(key,JSON.stringify(pref));stored=true}catch{stored=false}
 }
 function setHeroSkin(id,clearCustom=true){
  if(!heroSkins.some(s=>s[0]===id))return;
  pref.heroSkin=id;
  if(clearCustom&&typeof CustomArt!=='undefined'&&CustomArt.clearPresetOverride)CustomArt.clearPresetOverride();
  persist();refresh();
 }
 function setLegStatic(flag){
  pref.legStatic=!!flag;
  persist();refresh();
 }
 function refresh(){
  root.dataset.scene=pref.scene;
  root.dataset.heroSkin=pref.heroSkin||'default';
  const title=document.querySelector('.dc-preview');
  if(title)title.textContent=(root.classList.contains('custom-me')?'本地立绘':SkinCatalog.get(pref.heroSkin).name)+' · 内测  〉';
  root.dataset.legStatic=pref.legStatic?'1':'0';
  root.classList.toggle('quiet-fx',pref.quiet);
  if(typeof window!=='undefined'&&window.LiveSkin?.sync)window.LiveSkin.sync();
  if(typeof renderSide==='function'&&$('mine')?.firstElementChild)renderSide(0);
  const summary=SealBook.summary();
  $('honor').textContent=summary.title+' · '+summary.count+'/'+summary.total;
  for(const el of sheet.querySelectorAll('[data-scene-choice]'))el.setAttribute('aria-pressed',el.dataset.sceneChoice===pref.scene);
  for(const el of sheet.querySelectorAll('[data-hero-skin]'))el.setAttribute('aria-pressed',el.dataset.heroSkin===pref.heroSkin&&!root.classList.contains('custom-me'));
  for(const el of sheet.querySelectorAll('[data-preference]')){
   const p=el.dataset.preference;
   const on=p==='audio'?sound:p==='leglive'?!pref.legStatic:!pref.quiet;
   el.setAttribute('aria-checked',on);
   el.querySelector('i').textContent=p==='leglive'?(on?'动态':'静态'):(on?'开':'关');
  }
  const note=$('courtNote');
  if(note)note.textContent=stored?'偏好仅保存在本机，随时可以切换。':'当前浏览器无法保存偏好，本页仍可使用。'
 }
 function rememberAudio(on){pref.audio=on;persist()}
 function open(){
  modal('雅阁',`<div class="studio">
  <div class="scene-pick">${themes.map(([id,name,description])=>`<button data-scene-choice="${id}"><span></span><b>${name}</b><small>${description}</small></button>`).join('')}</div>
  <div class="studio-label"><span>裴秀皮肤</span><button type="button" class="studio-gal-link" data-c="heroskin">典藏鉴赏阁 〉</button></div>
  <div class="hero-skin-pick">${heroSkins.map(([id,name,description])=>`<button data-hero-skin="${id}"><span class="skin-thumb ${id}"></span><div><b>${name}</b><small>${description}</small></div></button>`).join('')}</div>
  <div class="preferences"><button role="switch" data-preference="audio">琴玉音效<i></i></button><button role="switch" data-preference="motion">行卷动效<i></i></button><button role="switch" data-preference="leglive">传说动皮<i></i></button></div>
  <button class="studio-stamps" data-c="stamps"><strong>裴秀行记</strong><span>${SealBook.summary().complete} / 16 州成印　〉</span></button>
  <small role="status" id="courtNote"></small></div>`);
  refresh();
  sheet.querySelector('.studio').onclick=e=>{
   const btn=e.target.closest('button');if(!btn)return;
   const {sceneChoice,heroSkin,preference}=btn.dataset;
   if(sceneChoice)pref.scene=sceneChoice;
   else if(heroSkin){setHeroSkin(heroSkin,true);sfx('pick');return}
   else if(preference==='audio'){
    pref.audio=sound=!sound;
    if(!onCover){speaker();save()}
   }else if(preference==='motion')pref.quiet=!pref.quiet;
   else if(preference==='leglive')pref.legStatic=!pref.legStatic;
   else return;
   persist();refresh();sfx(preference==='audio'?'start':'pick')
  }
 }
 function inlay(){
  const points=Array.from({length:120},(_,i)=>'<path transform="rotate('+i*3+')" d="M0 -214v'+(i%10===0?16:i%5===0?10:4)+'"/>').join('');
  const stars=Array.from({length:32},(_,i)=>'<i style="left:'+(i*37%94+3)+'%;top:'+(i*i*19%87+7)+'%;animation-delay:-'+(i*.73).toFixed(1)+'s;animation-duration:'+(9+i%8)+'s"></i>').join('');
  document.querySelector('.celestial').innerHTML=`<svg viewBox="-250 -250 500 500" fill="none" stroke="currentColor">
   <circle r="237" stroke-dasharray="1 5"/><circle r="221"/><circle r="217"/><circle r="195" stroke-width=".45"/>
   <g class="astro">${points}${['北','東','南','西'].map((n,i)=>'<g transform="rotate('+i*90+')"><path d="M0 -210l-4 6 4 6 4-6Z" fill="currentColor"/><text y="-177" text-anchor="middle" stroke="none" fill="currentColor" font-size="14">'+n+'</text></g>').join('')}</g>
   <path stroke-width=".7" d="M-233 0H233M0 -233V233M-157 -157L157 157M157 -157L-157 157" stroke-dasharray="14 5 2 5"/>
  </svg>${stars}`;
 }
 if(hasDom){
  try{
   const v=JSON.parse(localStorage.getItem(key));
   if(themes.some(t=>t[0]===v?.scene))pref.scene=v.scene;
   if(v?.heroSkin==='chisu')pref.heroSkin='xingyu';
   else if(heroSkins.some(s=>s[0]===v?.heroSkin))pref.heroSkin=v.heroSkin;
   else if(v?.heroSkin)pref.heroSkin='default'; // 旧版限定皮只在显示时回退，读取时保留原存档。
   pref.legStatic=v?.legStatic===true;
   pref.quiet=v?.quiet===true;
   if(typeof v?.audio==='boolean')pref.audio=v.audio;
  }catch{stored=false}
  sound=pref.audio??!!readSlot().cache?.sound;
  inlay();refresh();
  window.addEventListener('pageshow',()=>{if(onCover)refresh()});
  window.addEventListener('storage',()=>{if(onCover)refresh()});
 }
 const api={open,rememberAudio,setHeroSkin,setLegStatic,refresh,get heroSkin(){return pref.heroSkin},get legStatic(){return pref.legStatic},get audioChoice(){return pref.audio}};
 if(hasDom)window.Court=api;
 return api
})();
