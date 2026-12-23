// 单次动作的判定回放。队列只持有牌面快照，永远不重新执行规则。
const Judgment=hasDom?(()=>{
 const box=document.createElement('dialog');
 box.id='judgment';
 box.setAttribute('aria-labelledby','judgeTitle');
 box.innerHTML='<div class="judge-strip"><div class="judge-main"><div class="judge-deck" aria-hidden="true"></div></div></div>'+
  '<div class="judge-details"><h2 id="judgeTitle"><span class="judge-seal">判</span><span class="judge-who"></span><strong class="judge-name"></strong><span class="judge-count"></span></h2>'+
  '<div class="judge-face" aria-live="polite"></div><div class="judge-verdict"><div class="judge-rule"></div><div class="judge-result" role="status"></div></div>'+
  '<footer><button id="judgePause" type="button" aria-pressed="false">暂停</button><button id="judgeNext" type="button" autofocus>查看结果</button></footer></div><div class="judge-track"></div>';
 document.body.appendChild(box);
 const part=sel=>box.querySelector('.judge-'+sel),next=$('judgeNext'),pause=$('judgePause');
 const rules={闪电:'黑桃 2 至 9 命中',乐不思蜀:'红桃可正常出牌',兵粮寸断:'梅花可正常摸牌',八卦阵:'红色视为打出闪',鄄城:'黑色收牌，继续判定'};
 let queue=[],index=0,done=null,paused=false,remaining=0,start=0,timeout=null,bar=null;
 const busy=()=>done!==null;
 // 桌面沿用士兵左侧出牌区。空间不足时停靠在已锁定的操作栏，不覆盖地图。
 function place(){
  if(!busy()||!box.open)return;
  const rect=el=>logicalRect(el.getBoundingClientRect());
  const arena=rect($('tabletop')),hero=rect($('theirs').querySelector('.portrait'));
  const dock=rect($('playDock')),top=dock.top-24; // 包含出牌区标题
  const bottom=folded?hero.bottom+5:arena.top+$('atlas').offsetTop-5;
  const left=arena.left+7,right=hero.left-7;
  const details=part('details'),deck=part('deck'),tray=box.querySelector('#cycleTray');
  if(tray)tray.dataset.small=deck.offsetHeight<79?'1':'0';
  const fits=dock.width>0&&right-left>=details.offsetWidth+2*deck.offsetWidth+36&&
   bottom-top>=Math.max(details.offsetHeight,deck.offsetHeight)+19;
  box.style.maxWidth=(fits?right-left:arena.width-12)+'px';
  const half=box.offsetHeight/2;
  const x=fits?(left+right)/2:arena.left+arena.width/2;
  const y=fits?Math.min(top+half,bottom-half):rect($('command')).top+half+2;
  box.style.setProperty('--judge-x',x+'px');
  box.style.setProperty('--judge-y',Math.min(y,worldRoot().clientHeight-half-3)+'px')
 }
 const layout=typeof ResizeObserver==='function'?new ResizeObserver(place):null;
 if(!layout)window.addEventListener('resize',()=>requestAnimationFrame(place));
 function freeze(){
  if(timeout!==null){
   clearTimeout(timeout);timeout=null;
   remaining=Math.max(0,remaining-(performance.now()-start));
   bar?.pause()
  }
 }
 function resume(){
  if(!busy()||paused||document.hidden||timeout!==null)return;
  start=performance.now();
  bar?.play();
  timeout=setTimeout(advance,remaining)
 }
 function phase(name){
  freeze();bar?.cancel();bar=null;
  const {card,t,result,good}=queue[index],red='UL'.includes(card.s);
  box.dataset.phase=name;
  const times=aiSpeed==='fast'?{turn:150,face:850,result:650}:{turn:220,face:1250,result:950};
  remaining=times[name];
  if(name==='turn'){
   const {p,cards}=queue[index];
   if(typeof CardFlow!=='undefined')CardFlow?.judge(box,cards);
   part('who').textContent=p?'士兵':'裴秀';
   part('name').textContent=t;
   part('count').textContent=queue.length>1?(index+1)+' / '+queue.length:'';
   part('rule').textContent=rules[t]||'';
   part('deck').innerHTML='<div class="judge-back"><i>判</i></div>';
   box.style.setProperty('--judge-turn',remaining+'ms');
   part('strip').scrollLeft=0;
   part('face').textContent='翻牌中';
   part('result').textContent='';
   next.textContent='查看结果';
   place()
  }else if(name==='face'){
   part('deck').innerHTML=cardView(card,-1);
   const rank=document.createElement('b');
   rank.className=red?'heart':'spade';
   rank.textContent=suit[card.s]+card.r;
   part('face').replaceChildren(rank,' '+card.t);
   sfx('pick')
  }else{
   part('result').dataset.good=String(good);
   part('result').textContent=result;
   next.textContent=index+1<queue.length?'下一张':'继续'
  }
  if(!document.documentElement.classList.contains('quiet-fx')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   bar=part('track').animate?.([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:remaining,fill:'forwards'});
   bar?.pause()
  }
  resume()
 }
 function stop(){
  freeze();bar?.cancel();bar=null;
  layout?.disconnect();done=null;queue=[];box.close();part('deck').replaceChildren()
 }
 function advance(){
  if(!busy())return;
  if(box.dataset.phase==='turn')return phase('face');
  if(box.dataset.phase==='face')return phase('result');
  if(++index<queue.length)return phase('turn');
  const finish=done;
  stop();finish()
 }
 function play(events,finish){
  if(!box.showModal)return finish();
  queue=events;index=0;done=finish;paused=false;
  pause.textContent='暂停';pause.setAttribute('aria-pressed','false');
  hideCardTip();hideCityTip();
  box.showModal();phase('turn');
  for(const el of [box,$('tabletop'),$('atlas')])layout?.observe(el)
 }
 pause.onclick=()=>{
  paused=!paused;
  pause.textContent=paused?'自动播放':'暂停';
  pause.setAttribute('aria-pressed',String(paused));
  if(paused)freeze();else resume()
 };
 next.onclick=()=>{
  if(box.dataset.phase==='turn')phase('face');
  advance()
 };
 box.addEventListener('cancel',e=>{e.preventDefault();next.click()});
 document.addEventListener('visibilitychange',()=>document.hidden?freeze():resume());
 return {get active(){return busy()},play,stop}
})():null;
