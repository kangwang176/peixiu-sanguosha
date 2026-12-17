// Fullscreen API 和屏幕方向锁分开处理。锁方向被拒或浏览器没有原生全屏时，保留可操作的页面布局。
let screenChoice='',quarterTurn=0,screenRequest=0;
const nativeScreen=()=>document.fullscreenElement||document.webkitFullscreenElement;
function showScreenMenu(){
 const active=screenChoice||!!nativeScreen();
 const mode=(key,label)=>`<button class="mode-option" type="button" data-c="screen-${key}" aria-pressed="${screenChoice===key}">
   <i class="device ${key}" aria-hidden="true"></i><strong>${label}</strong></button>`;
 modal('全屏模式',`<section class="screen-picker">
  <div role="group" aria-label="选择屏幕方向">${mode('landscape','横屏全屏')}${mode('portrait','竖屏全屏')}</div>
  ${active?btn('screen-exit','退出全屏','leave-screen'):''}
  <p>${active&&!nativeScreen()?'当前为网页全屏，浏览器工具栏可能仍然可见。':'设备无法锁定方向时，画面会按所选方向旋转。'}</p>
 </section>`)
}
function refreshScreen(){
 syncOrientation();
 if(onCover)return;
 layoutCards();renderBeamPreview();renderCardTip()
}
function clearScreenChoice(){
 screenRequest++;
 screenChoice='';
 try{screen.orientation?.unlock?.()}catch{}
 refreshScreen()
}
async function chooseScreen(mode){
 const id=++screenRequest;
 screenChoice=mode;
 const root=document.documentElement;
 // 点击事件中直接请求原生全屏，避免丢失浏览器要求的用户手势。
 try{
  if(!nativeScreen()){
   if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
   else if(root.webkitRequestFullscreen)await root.webkitRequestFullscreen();
  }
 }catch{/* 原生全屏不可用时继续采用页面布局。 */}
 if(id!==screenRequest)return;
 refreshScreen();
 if(!nativeScreen()){
  toast('已切换网页全屏，浏览器工具栏可能保留。');
  return
 }
 try{
  if(screen.orientation?.lock)await screen.orientation.lock(mode);
 }catch{/* 系统拒绝锁定时，按窗口方向计算是否需要旋转。 */}
 if(id===screenRequest)refreshScreen()
}
async function leaveScreen(){
 clearScreenChoice();
 try{
  if(nativeScreen()){
   if(document.exitFullscreen)await document.exitFullscreen();
   else await document.webkitExitFullscreen?.();
  }
 }catch{toast('请用浏览器的返回键退出全屏。')}
 refreshScreen()
}
function screenChanged(){
 if(!nativeScreen())clearScreenChoice();
 else refreshScreen()
}
// 交换物理视口的媒体查询和视口长度。保持内联图集原样，不改导出模板。
let baseStyle=null,turnedStyle=null;
function turnLayout(enabled){
 const style=document.getElementById('game-style')||document.head.querySelector('style');
 if(!style)return;
 if(enabled&&!turnedStyle){
  baseStyle=style.textContent;
  const end=baseStyle.indexOf('}\n')+2;
  const swaps={width:'height',height:'width',portrait:'landscape',landscape:'portrait'};
  const layout=baseStyle.slice(end)
    .replace(/@media[^{]+/g,q=>q.replace(/\b(width|height|portrait|landscape)\b/g,k=>swaps[k]))
    .replace(/(\d)(d?v)(w|h)\b/g,(_,n,v,u)=>n+v+(u==='w'?'h':'w'));
  turnedStyle=baseStyle.slice(0,end)+layout;
 }
 style.textContent=enabled?turnedStyle:baseStyle
}
function syncOrientation(){
 if(!hasDom||typeof window==='undefined')return;
 const x=window.innerWidth,y=window.innerHeight;
 const turn=screenChoice==='landscape'&&x<y?1:screenChoice==='portrait'&&x>y?-1:0;
 if(!!turn!==!!quarterTurn)turnLayout(!!turn);
 quarterTurn=turn;
 const w=turn?y:x,h=turn?x:y;
 const portMob=w<h&&w<=768,landMob=w>=h&&h<=520&&w<=1050;
 const root=document.documentElement;
 root.style.setProperty('--vw',w+'px');
 root.style.setProperty('--vh',h+'px');
 root.classList.toggle('turn-right',turn===1);
 root.classList.toggle('turn-left',turn===-1);
 root.classList.toggle('mob-port',portMob);
 root.classList.toggle('mob-port-short',portMob&&(h<720||w<372));
 root.classList.toggle('mob-land',landMob);
 root.classList.toggle('mob-tight',landMob&&(w<720||h<372));
 root.classList.toggle('has-screen-menu',!!screenChoice||!!nativeScreen()||portMob||landMob||window.matchMedia?.('(pointer: coarse)').matches);
 root.classList.toggle('screen-active',!!screenChoice||!!nativeScreen());
}
function isAutoLand(){return quarterTurn!==0}
function logicalWidth(){return quarterTurn?window.innerHeight:window.innerWidth}
function toWorldPt(x,y){
 if(quarterTurn===1)return {x:y,y:window.innerWidth-x};
 if(quarterTurn===-1)return {x:window.innerHeight-y,y:x};
 return {x,y}
}
function logicalRect(r){
 if(!r||!quarterTurn)return r;
 const a=toWorldPt(r.left,r.top),b=toWorldPt(r.right,r.bottom);
 return {left:Math.min(a.x,b.x),right:Math.max(a.x,b.x),top:Math.min(a.y,b.y),bottom:Math.max(a.y,b.y),width:r.height,height:r.width}
}
function toArenaPt(x,y,ar){
 const p=toWorldPt(x,y),r=logicalRect(ar);
 return {x:p.x-r.left,y:p.y-r.top}
}
