// 只记录十六州参考图在实战走完一步后新领取的城市。每州一个十六进制数，四位对应 reference.cities。
// 旧练习图的城市、顺序和数量可能不同。足迹不通过旧档、地名或战报推算。
const SealBook=(()=>{
 const key='dc-beta-peixiu-atlas-seals-v1';
 const maps=Terrain.reference,order=Terrain.provinceOrder;
 const titles=[[0,'初涉山河'],[4,'执笔问津'],[16,'登临四方'],[32,'纵览九州'],[48,'经纬山河'],[64,'制图宗师']];
 const count=n=>(n&1)+(n>>1&1)+(n>>2&1)+(n>>3&1);
 let marks=Array(16).fill(0),transient=false;

 function sync(){
  try{
   const saved=localStorage.getItem(key)??'0000000000000000';
   if(!/^[\da-f]{16}$/.test(saved))throw Error('足迹数据异常');
   marks=Array.from(saved,(ch,i)=>parseInt(ch,16)|(transient?marks[i]:0));
   return true
  }catch{transient=true;return false}
 }
 function summary(){
  sync();
  const cities=marks.reduce((sum,v)=>sum+count(v),0);
  const title=titles.filter(([n])=>cities>=n).at(-1)[1];
  return {title,count:cities,total:64,complete:marks.filter(v=>v===15).length}
 }
 function record(before,state){
  if(!state.reference||state.cities<=before.n||!maps[before.m])return false;
  // 集齐四城会立即换州，此时 state.mask 已被清空。
  const last=state.finished>before.finished?15:state.m===before.m?state.mask:0;
  const gained=last&~before.mask;
  if(count(gained)!==state.cities-before.n)return false;
  const writable=sync(),prior=marks[before.m];
  marks[before.m]|=gained;
  const changed=marks[before.m]!==prior;
  if(writable&&(changed||transient)){
   try{
    localStorage.setItem(key,marks.map(v=>v.toString(16)).join(''));
    transient=false
   }catch{transient=true}
  }
  return changed
 }
 function stamp(i){
  const mask=marks[i],name=maps[i].name,n=count(mask);
  const dots=[0,1,2,3].map(k=>'<i'+(mask&(1<<k)?' class="noted"':'')+'></i>').join('');
  return `<button type="button" data-province="${i}" class="seal-die${n===4?' sealed':''}" aria-label="${name}，已绘 ${n} 城" aria-controls="seal-detail">
   <b>${name}</b><span aria-hidden="true">${dots}</span></button>`
 }
 function cartouche(map,mask){
  // 地图形状及标记直接来自参考图，空格不显示为道路。
  const cells=map.tiles.map(pos=>{
   const j=map.cities.findIndex(c=>c.pos===pos);
   const hit=j>=0&&mask&(1<<j);
   const label=j>=0?map.cities[j].name:pos===map.start?'起':'';
   return `<g transform="translate(${pos%5*42+1} ${Math.floor(pos/5)*28+1})" class="${hit?'inked':label?'named':''}">
    <rect width="42" height="28"/>${label?`<text x="21" y="19" text-anchor="middle">${label}</text>`:''}</g>`
  }).join('');
  return `<svg class="seal-route" aria-hidden="true" viewBox="0 0 212 142">${cells}</svg>`
 }
 function detail(i){
  const map=maps[i],mask=marks[i];
  const cities=map.cities.map((c,k)=>{
   const bonus=c.type==='draw'?'摸 '+c.n:c.type==='heal'?'回复 '+c.n:({U:'向上',L:'向左',D:'向下',R:'向右'})[c.dir]+' '+c.n;
   const done=mask&(1<<k);
   return `<li${done?' class="noted"':''}><i aria-label="${done?'已绘':'未绘'}">${done?'绘':'未'}</i><b>${c.name}</b><span>${bonus}</span></li>`
  }).join('');
  return `<div class="seal-legend"><b>${map.name}</b><span>${mask===15?'州印已成':'已绘 '+count(mask)+' / 4'}</span></div>
   ${cartouche(map,mask)}<ul>${cities}</ul>
   ${onCover?`<button type="button" class="seal-start">设${map.name}为起点</button>`:''}`
 }
 function open(){
  const stats=summary(),next=titles.find(([n])=>n>stats.count);
  const first=order.find(i=>marks[i]&&marks[i]!==15)??order.find(i=>marks[i]!==15)??order[0];
  let current=!onCover&&g.reference?g.m:first;
  modal('裴秀行记',`<section class="sealbook">
    <div class="seal-rank"><span>${stats.title}</span><i></i><div>城池 <b>${stats.count}</b> / 64</div><div>州印 <b>${stats.complete}</b> / 16</div></div>
    <div class="seal-spread">
     <div class="seal-dies" role="group" aria-label="十六州印">${order.map(stamp).join('')}</div>
     <div id="seal-detail" aria-live="polite"></div>
    </div>
    <div class="seal-caption"><span>十六州足迹 · 集齐四城，落一州印。</span><span>${next?'再绘 '+(next[0]-stats.count)+' 城获得「'+next[1]+'」':'十六州印俱全'}</span></div>
    ${transient?'<div class="seal-warning" role="status">本地足迹无法保存，新增印记暂留本页。</div>':''}
   </section>`);
  const book=sheet.querySelector('.sealbook');
  function choose(i,focus=false){
   current=i;
   for(const b of book.querySelectorAll('[data-province]')){
    const active=Number(b.dataset.province)===i;
    b.setAttribute('aria-pressed',String(active));
    b.tabIndex=active?0:-1;
    if(active&&focus)b.focus();
   }
   book.querySelector('#seal-detail').innerHTML=detail(current)
  }
  choose(current);
  book.addEventListener('click',e=>{
   const b=e.target.closest('[data-province]');
   if(b)choose(Number(b.dataset.province));
   else if(onCover&&e.target.closest('.seal-start'))setup(current,'reference',false)
  });
  book.addEventListener('keydown',e=>{
   if(!e.target.matches('[data-province]'))return;
   const d={ArrowUp:-4,ArrowDown:4,ArrowLeft:-1,ArrowRight:1}[e.key];
   if(!d)return;
   e.preventDefault();
   choose(order[(order.indexOf(current)+d+16)%16],true)
  })
 }
 return {open,record,summary,progress(){sync();return marks.slice()}}
})();
