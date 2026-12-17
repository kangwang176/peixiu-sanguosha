/* 在 go() 结算和重绘之后调用。只读本步差异，预览、取消、读档均不触发。 */
const JourneyFX=(()=>{
 const svg='http://www.w3.org/2000/svg';
 function mount(parent,node,kind){
  node.setAttribute('aria-hidden','true');
  node.setAttribute('class','jfx '+kind);
  parent.appendChild(node);
  // 重绘时父元素会整体替换。兜底清理也覆盖游戏中途关闭动效的情况。
  setTimeout(()=>node.remove(),1450);
 }
 function trace(before){
  const grid=$('atlas')?.querySelector('.grid'),trail=g.trail;
  if(!grid||trail.length<2)return;
  const {w,h,cities}=D.map(g),duration=Math.min(430,115+65*(trail.length-1));
  // 与预览同用格心坐标。路径跟随地图的斜切和旋转，不换算屏幕坐标。
  const line=document.createElementNS(svg,'svg');
  line.setAttribute('viewBox','0 0 '+100*w+' '+100*h);
  line.setAttribute('preserveAspectRatio','none');
  line.style.setProperty('--pen-time',duration+'ms');
  const d=trail.map((pos,i)=>(i?'L':'M')+(pos%w*100+50)+' '+(Math.floor(pos/w)*100+50)).join(' ');
  for(const layer of ['edge','foil','spark']){
   const stroke=document.createElementNS(svg,'path');
   stroke.setAttribute('d',d);
   stroke.setAttribute('pathLength','100');
   stroke.setAttribute('class','jfx-'+layer);
   line.appendChild(stroke);
  }
  mount(grid,line,'jfx-trace');
  const gained=g.mask&~before.mask;
  cities.forEach(({pos},i)=>{
   if(!(gained&(1<<i)))return;
   const seal=document.createElement('span');
   seal.textContent='绘';
   seal.style.left=(pos%w+.84)*100/w+'%';
   seal.style.top=(Math.floor(pos/w)+.23)*100/h+'%';
   seal.style.animationDelay=Math.max(0,duration*trail.indexOf(pos)/(trail.length-1)-50)+'ms';
   mount(grid,seal,'jfx-seal');
  });
 }
 function after(before){
  if(!hasDom||onCover||sheet.open||document.hidden||document.documentElement.classList.contains('quiet-fx')||
   window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  const moved=g.steps>before.steps;
  const skill=moved?'尽览':!before.sw&&g.swapped?'采风':'';
  if(moved&&!folded&&g.m===before.m)trace(before);
  for(const p of [0,1]){
   const delta=g.hp[p]-before.hp[p];
   if(!delta&&(p||!skill))continue;
   const box=$(p?'theirs':'mine')?.querySelector('.artbox');
   if(!box)continue;
   if(delta)mount(box,document.createElement('span'),delta>0?'jfx-heal':'jfx-hit');
   if(!p&&skill){
    const label=document.createElement('span');
    label.textContent=skill;
    mount(box,label,'jfx-inscription');
   }
  }
 }
 return {after};
})();
