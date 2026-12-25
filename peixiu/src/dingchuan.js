'use strict';
// One clock and one decoded skeleton. A skin change invalidates any unfinished
// decode. The gallery, welcome page and battle frame never animate together.
const Dingchuan=(()=>{
 const supports=id=>!!SkinCatalog.find(id)?.cuts;
 const names={entrance:'登场',idle:'待机',attack:'普攻',skill:'技能'};
 const soundFX=LimitedRigs.effects();
 const quiet=()=>document.documentElement.classList.contains('quiet-fx');
 const audible=()=>typeof sound!=='undefined'&&sound;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
 let portrait=null,exhibit=null,active=null,model=null,loading=null,epoch=0,raf=0,last=0;
 function create(tag){const cv=document.createElement('canvas');cv.id=tag;cv.setAttribute('aria-hidden','true');return cv}
 function make(tag,host,skin,cab=null){
  const v=create(tag);
  const p={v,skin,cab,ctx:v.getContext('2d'),cover:tag==='dcCover',cuts:SkinCatalog.get(skin).cuts,
   action:'idle',start:null,edge:null,draws:0,frame:0};
  v.dataset.skin=skin;v.dataset.ready='0';v.hidden=true;host.prepend(v);
  return p;
 }
 function drop(cv){cv.remove();cv.width=cv.height=1}
 function retract(p){
  if(!p?.edge)return;
  drop(p.edge.canvas);drop(p.edge.trim.canvas);p.edge=null;
 }
 function remove(p){if(p){retract(p);drop(p.v)}}
 function release(){
  ++epoch;loading=null;
  model?.dispose();model=null;
 }
 function change(p,action){
  if(!p||!Object.hasOwn(p.cuts,action))return;
  retract(p);p.action=action;p.start=null;p.frame=p.cuts[action][0];
  const data=p.v.dataset;
  data.action=action;data.ready='0';data.effect=SkinCatalog.get(p.skin).effects?.[action]||action;
  if(p.cab){p.cab.state=action;p.cab.updateHud()}
  if(p===active){soundFX.stop();last=0}
 }
 function audio(){
  if(!audible())soundFX.stop();
  else if(active&&!active.cover&&active.start!==null&&active.action!=='idle')
   soundFX.play(active.skin,active.action,(performance.now()-active.start)/1000);
 }
 function drive(){
  const galleryOpen=document.getElementById('sheet')?.open&&document.querySelector('#sheet .skin-cabinet');
  const next=galleryOpen?exhibit:!quiet()?portrait:null;
  const p=next?.v.isConnected&&!document.hidden?next:null;
  if(p!==active){
   soundFX.stop();retract(active);
   if(active)active.suspended=performance.now();
   active=p;last=0;
   if(p?.suspended){
    if(p.start!==null)p.start+=performance.now()-p.suspended;
    p.suspended=0;
    if(!p.cab&&p.action!=='idle')change(p,'idle');
   }
  }
  if(!p){
   if(raf)cancelAnimationFrame(raf);raf=0;
   release();return;
  }
  const reduced=!p.cab&&!p.cover;
  const key=p.skin+(reduced?'-small':'');
  if(model?.key!==key&&loading!==key&&!p.failed){
   release();loading=key;
   const ticket=epoch;
   LimitedRigs.open(p.skin,reduced,()=>ticket!==epoch).then(rig=>{
    if(ticket!==epoch){rig?.dispose();return}
    loading=null;model=rig;model.key=key;
    if(active&&!raf)raf=requestAnimationFrame(tick);
   }).catch(e=>{if(ticket===epoch)fail(active,e)});
  }
  if(model?.key===key&&!raf)raf=requestAnimationFrame(tick);
 }
 function fail(p,e){
  release();soundFX.stop();retract(p);
  if(p){
   p.failed=true;p.v.hidden=true;p.v.dataset.ready='0';
   const label=p.cab?.root.querySelector('.gal-state-txt');
   if(label)label.textContent='暂时无法绘制，已显示静态原画';
  }
  console.warn('限定皮肤绘制失败',e);
 }
 function size(cv,w,h){
  w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 }
 function full(p,frame,rect){
  const {ctx:c,v,cover,skin}=p,cc=skin==='canglong';
  // The gallery always shows all of the 16:9 stage. On the cover, crop
  // around the character without allocating pixels outside its visible box.
  const dpr=Math.min(window.devicePixelRatio||1,1.65);
  if(cover){
   const k=Math.min(dpr,1440/rect.width,900/rect.height);
   size(v,rect.width*k,rect.height*k);
  }else{
   const w=Math.min(1600,Math.round(rect.width*dpr));size(v,w,w*9/16);
  }
  const q=Math.max(v.width/1600,v.height/900);
  const anchor=skin==='buzhang'?.5:rect.width>rect.height?(cc?.34:.38):(cc?.49:.46);
  c.setTransform(q,0,0,q,(v.width-1600*q)*anchor,(v.height-900*q)*.5);
  if(cover&&skin==='dingchuan'){
   model.paint(c,frame,'back',q);
   c.translate(750,136);c.scale(.85,.85);c.translate(-750,0);
   model.paint(c,frame,'front',q);
  }else model.paint(c,frame,'scene',q);
  c.resetTransform();
 }
 const pan=[[0,830,280,620],[12,830,280,620],[17,854,257,598],[21,856,198,570],[26,837,173,548],
  [30,806,160,542],[33,777,138,540],[37,750,49,540],[42,742,0,543],[48,745,0,551],[56,738,18,574],
  [66,735,97,567],[67,984,0,842]];
 function camera(p,frame){
  const cc=p.skin==='canglong';
  if(cc&&frame<68.15){
   if(frame>=67)return {cx:984,top:0,height:842,amount:0};
   let i=1;while(i<pan.length-1&&frame>pan[i][0])i++;
   const a=pan[i-1],b=pan[i],k=(frame-a[0])/(b[0]-a[0]);
   return {cx:a[1]+(b[1]-a[1])*k,top:a[2]+(b[2]-a[2])*k,height:a[3]+(b[3]-a[3])*k,amount:0};
  }
  const clip=SkinCatalog.sourceAction(p.skin,p.action);
  const hit=clip==='attack',t=frame-p.cuts[p.action][0],len=p.cuts[p.action][1]-p.cuts[p.action][0];
  if(p.skin==='buzhang'){
   // Follow the original day camera into the idle crop, then let the raised
   // scroll and the brush of light extend past the portrait on both strikes.
   const view=(cx,top,height,amount=0)=>({cx:cx*10/9,top:top*10/9,height:height*10/9,amount});
   if(!hit&&clip!=='skill'){
    const settle=clip==='idle'?1:smooth(58,100,t);
    return view(743,30+50*settle,733-47*settle);
   }
   const lift=smooth(0,hit?18:29,t)*smooth(len-1,len-14,t);
   const amount=smooth(0,10,t)*smooth(len-1,len-12,t);
   if(hit)return view(763+47*lift,69+113*lift,683-105*lift,amount);
   return view(675+94*smooth(25,39,t),85+87*lift,680-76*lift,amount);
  }
  let zoom=1,dx=0,amount=0;
  if(hit||clip==='skill'){
   const curve=(a,b,c,d)=>smooth(a,b,t)*smooth(d,c,t);
   const rise=cc?(hit?curve(0,21,37,71):curve(0,32,68,107)):(hit?curve(0,26,48,89):curve(0,43,95,149));
   const punch=cc?(hit?curve(16,26,32,57):curve(34,49,60,90)):(hit?curve(20,40,48,79):curve(40,69,85,124));
   amount=curve(0,cc?14:19,len-(hit?19:26),len-1);
   if(cc){
    // Hold room for the right whiskers while the coil is visible. The cast
    // comes back in towards the brush as the coil dissolves into droplets.
    const arc=curve(0,11,hit?60:93,len-1)*(hit?1:1-curve(31,45,60,74));
    return {cx:757+294*arc+17*punch,top:31+59*rise+45*punch,height:636+318*arc+12*rise,amount};
   }
   zoom+=.15*rise+.12*punch;
   dx=7*rise+14*punch;
  }
  // The cropped card camera places the eye line near 1/6 and belt near 1/2.
  if(cc)return {cx:757,top:31,height:636,amount};
  const height=900/zoom;
  return {cx:742+dx*height/450,top:900-height,height,amount};
 }
 // 出框画布和遮罩跟随已旋转的 body，武将框、手牌数和名牌须在同一逻辑坐标系内。
 function skinBounds(el){
  const box=el?.getBoundingClientRect();
  return box&&typeof logicalRect==='function'?logicalRect(box):box;
 }
 function boundary(p,box,density){
  if(!p.edge){
   const canvas=create('dcBreakout'),mask=create('dcTrim');
   p.edge={canvas,ctx:canvas.getContext('2d'),trim:mask.getContext('2d')};
   document.body.append(canvas);
  }
  const e=p.edge,{canvas,trim:c}=e;
  const height=box.height,scale=height/450,cc=p.skin==='canglong';
  // Let the expanding rings and the cast droplets finish beyond the old
  // stage. Grow only up and left, keeping the portrait and badges anchored.
  const W=cc?1000:832,H=cc?732:640,cx=W-257;
  const left=box.left+box.width*.5-cx*scale,top=box.bottom-H*scale;
  const badge=skinBounds(document.querySelector('#mine .handpill'));
  const title=skinBounds(p.v.closest('.portrait')?.querySelector('.ribbon'));
  const geometry=[left,top,scale,density,box.width,badge?.left,badge?.top,badge?.width,title?.bottom].join(',');
  if(e.geometry===geometry)return e;
  e.geometry=geometry;
  size(canvas,W*scale*density,H*scale*density);size(c.canvas,canvas.width,canvas.height);
  Object.assign(canvas.style,{left:left+'px',top:top+'px',width:W*scale+'px',height:H*scale+'px'});
  e.x=(box.left-left)*density;e.y=(box.top-top)*density;
  const w=box.width/scale,x=cx-w/2,y=H-450,h=450;
  const lip=title?Math.max(9,(title.bottom-top)/scale-y+4):9;
  // Only the pixels crossing the border should cover the frame and ribbon.
  c.resetTransform();c.clearRect(0,0,canvas.width,canvas.height);
  c.scale(canvas.width/W,canvas.height/H);
  const across=c.createLinearGradient(x,y,x+w,y),down=c.createLinearGradient(x,y+lip,x,y+lip+22);
  for(const [k,a] of [[0,0],[.08,1],[.92,1],[1,0]])across.addColorStop(k,'rgba(0,0,0,'+a+')');
  c.fillStyle=across;c.fillRect(x,y,w,h);
  down.addColorStop(0,'transparent');down.addColorStop(1,'#000');
  c.globalCompositeOperation='destination-in';c.fillStyle=down;c.fillRect(0,0,W,H);
  c.globalCompositeOperation='source-over';
  if(badge?.width){
   const bx=(badge.left+badge.width*.5-left)/scale,by=(badge.top+badge.height*.5-top)/scale;
   c.save();c.translate(bx,by);c.scale(badge.width/scale,badge.height/scale);
   const halo=c.createRadialGradient(0,0,.49,0,0,.93);
   halo.addColorStop(0,'#000');halo.addColorStop(1,'transparent');
   c.fillStyle=halo;c.fillRect(-1,-1,2,2);c.restore();
  }
  // Soften the outside limit of the available artwork.
  c.globalCompositeOperation='source-over';
  for(const [dx,dy,a,b] of [[1,0,0,cc?89:135],[0,1,0,50],[0,-1,-H,(cc?128:178)-H],[-1,0,-W,35-W]]){
   const g=c.createLinearGradient(a*dx,a*dy,b*dx,b*dy);
   g.addColorStop(0,'#000');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(0,0,W,H);
  }
  return e;
 }
 function table(p,frame,box){
  const {ctx:c,v}=p,cam=camera(p,frame);
  const density=Math.min(2,Math.max(1.4,window.devicePixelRatio||1),456/box.height);
  size(v,box.width*density,box.height*density);
  const q=v.height/cam.height;
  const ox=v.width*.5-cam.cx*q,oy=-cam.top*q;
  c.setTransform(q,0,0,q,ox,oy);
  if(p.skin==='canglong'&&cam.top+cam.height>900)c.scale(1,(cam.top+cam.height)/900);
  model.paint(c,frame,'back',q);
  c.resetTransform();
  const paintActor=(ctx,x,y)=>{
   ctx.setTransform(q,0,0,q,x+ox,y+oy);
   if(p.skin==='dingchuan'){ctx.translate(742,88);ctx.scale(.975,.975);ctx.translate(-742,0)}
   model.paint(ctx,frame,'front',q);ctx.resetTransform();
  };
  if(cam.amount<=0){retract(p);paintActor(c,0,0);return}
  // Draw the foreground once with overscan, then reuse the central area
  // in the portrait. The visible edge shares that very pose, with no readback.
  const e=boundary(p,box,density),f=e.ctx;
  f.clearRect(0,0,e.canvas.width,e.canvas.height);
  paintActor(f,e.x,e.y);
  c.drawImage(e.canvas,-e.x,-e.y);
  f.globalCompositeOperation='destination-out';f.drawImage(e.trim.canvas,0,0);f.globalCompositeOperation='source-over';
  e.canvas.style.opacity=String(cam.amount);
 }
 function tick(now){
  raf=0;
  const p=active;
  if(!p||!model||model.skin!==p.skin)return;
  if(document.hidden||!p.v.isConnected){drive();return}
  if(now-last>=31||!last||p.start===null){
   const rect=skinBounds(p.v.parentElement);
   if(rect.width&&rect.height){
    try{
     if(p.start===null){
      p.start=now;
      if(!p.cover&&audible())soundFX.play(p.skin,p.action);
     }
     let [a,b]=p.cuts[p.action],t=(now-p.start)*.03;
     if(t>=b-a){
      if(p.action!=='idle'){
       change(p,'idle');[a,b]=p.cuts.idle;t=0;
      }else t%=b-a;
      p.start=now-t/.03;
     }
     p.frame=a+t;
     if(p.cab||p.cover)full(p,p.frame,rect);else table(p,p.frame,rect);
     p.v.hidden=false;
     p.v.dataset.frame=p.frame.toFixed(3);p.v.dataset.ready='1';
     p.v.dataset.draws=String(++p.draws);
     last=now;
    }catch(e){fail(p,e);return}
   }
  }
  raf=requestAnimationFrame(tick);
 }
 function gallery(cab){
  const want=supports(cab?.skin)&&cab.root.isConnected;
  if(exhibit&&(!want||exhibit.cab!==cab||exhibit.skin!==cab.skin)){remove(exhibit);exhibit=null}
  if(cab){
   cab.root.classList.toggle('dc-exhibit',!!want);cab.root.dataset.previewSkin=cab.skin;
   if(want)for(const cv of [cab.mainCv,cab.brkCv])if(cv&&cv.width>1)cv.width=cv.height=1;
  }
  if(want&&!exhibit){
   exhibit=make('dcGallery',cab.mainCv.parentNode,cab.skin,cab);
   change(exhibit,quiet()?'idle':'entrance');
  }
  drive();
 }
 function sync(skin,host,cover,cab){
  const want=supports(skin)&&host&&!quiet();
  if(portrait&&(!want||portrait.skin!==skin||portrait.cover!==cover)){remove(portrait);portrait=null}
  if(want){
   if(!portrait){
    portrait=make(cover?'dcCover':'dcPortrait',host,skin);
    change(portrait,'idle');
   }else if(portrait.v.parentNode!==host)host.prepend(portrait.v);
  }
  gallery(cab);
 }
 function burst(kind){
  if(!portrait||portrait.cover||quiet()||document.hidden)return;
  change(portrait,kind);drive();
 }
 function preview(kind){if(exhibit){change(exhibit,kind);drive()}}
 if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',drive);
  window.addEventListener('pageshow',drive);
 }
 function stats(){
  return {skin:model?.skin,backend:model?.backend,decodedBytes:model?.bytes||0,textures:model?.count||0,
   active:active?.v.id,frame:active?.frame,draws:active?.draws,action:active?.action,effect:active?.v.dataset.effect};
 }
 return {supports,sync,burst,audio,gallery,preview,names,stats};
})();
if(typeof window!=='undefined')window.Dingchuan=Dingchuan;
