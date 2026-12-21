'use strict';
// 两款限定各自使用同一时间轴的横版/竖版素材，封面只有待机段。
const Dingchuan=(()=>{
 const supports=id=>!!SkinCatalog.find(id)?.cuts;
 const names={entrance:'登场',idle:'待机',attack:'普攻',skill:'技能'};
 const media={};
 let portrait=null,exhibit=null,raf=0;
 function source(id){
  if(media[id])return media[id];
  const el=document.getElementById(id),text=el.textContent,parts=[];
  for(let i=0;i<text.length;i+=65536){
   const part=atob(text.slice(i,i+65536)),bytes=new Uint8Array(part.length);
   for(let n=0;n<bytes.length;n++)bytes[n]=part.charCodeAt(n);
   parts.push(bytes);
  }
  media[id]=URL.createObjectURL(new Blob(parts,{type:id.endsWith('Frame')?'video/webm':'video/mp4'}));
  el.textContent='';
  return media[id];
 }
 const range=p=>p.cover?[0,p.film.cuts.idle[1]-p.film.cuts.idle[0]]:p.film.cuts[p.action];
 const quiet=()=>document.documentElement.classList.contains('quiet-fx');
 function muted(p){return p.cover||p.action==='idle'||typeof sound==='undefined'||!sound}
 function audio(){for(const p of [portrait,exhibit])if(p)p.v.muted=muted(p)}
 function visible(p){
  if(!p||document.hidden||!p.v.isConnected||p.failed)return false;
  const sheet=document.getElementById('sheet');
  if(p===exhibit)return !!sheet.open;
  return !quiet()&&!(sheet.open&&sheet.querySelector('.skin-cabinet'));
 }
 // 一路视频同时携带彩色画面和半分辨率遮罩。武将框由 video 直接显示，
 // 只在两个出框动作期间还原外侧像素，待机不占用画布和像素回读。
 function retract(p){
  if(p.edge){p.edge.canvas.remove();p.edge=null}
 }
 function project(p){
  const v=p.v;
  if(p!==portrait||p.cover||!v.classList.contains('packed')||p.noEdge||
     (p.action!=='attack'&&p.action!=='skill')||v.readyState<2||v.seeking||
     v.currentTime*30<range(p)[0]-.1||v.videoWidth!==1248){retract(p);return}
  try{
   const rect=v.getBoundingClientRect(),box=v.parentNode.getBoundingClientRect();
   if(!box.height||!rect.width){retract(p);return}
   if(!p.edge){
    const canvas=document.createElement('canvas'),matte=document.createElement('canvas');
    canvas.id='dcBreakout';canvas.width=832;canvas.height=640;canvas.setAttribute('aria-hidden','true');
    matte.width=416;matte.height=320;
    p.edge={canvas,ctx:canvas.getContext('2d'),mask:matte.getContext('2d',{willReadFrequently:true})};
    document.body.append(canvas);
   }
   const e=p.edge,{canvas,ctx,mask}=e,scale=rect.width/1248;
   const clip=[(box.left-rect.left)/scale,(box.top-rect.top)/scale,box.width/scale,box.height/scale];
   const geometry=[rect.left,rect.top,rect.width,rect.height,...clip].join(',');
   const frame=v.getVideoPlaybackQuality?.().totalVideoFrames||Math.floor(v.currentTime*30);
   if(e.geometry===geometry&&e.frame===frame)return;
   if(e.geometry!==geometry){
    Object.assign(canvas.style,{left:rect.left+'px',top:rect.top+'px',width:832*scale+'px',height:rect.height+'px'});
    e.geometry=geometry;
   }
   e.frame=frame;
   mask.drawImage(v,832,0,416,320,0,0,416,320);
   const img=mask.getImageData(0,0,416,320),d=img.data;
   for(let i=0;i<d.length;i+=4)d[i+3]=(d[i]-6)*255/245;
   mask.putImageData(img,0,0);
   ctx.globalCompositeOperation='copy';
   ctx.drawImage(v,0,0,832,640,0,0,832,640);
   ctx.globalCompositeOperation='destination-in';
   ctx.drawImage(mask.canvas,0,0,832,640);
   ctx.globalCompositeOperation='source-over';
   // Feather the overlap into the native image, leaving the hand count exposed.
   const [x,y,w,h]=clip,host=v.closest('.portrait');
   const title=host?.querySelector('.ribbon')?.getBoundingClientRect();
   const lip=title?Math.max(9,(title.bottom-rect.top)/scale-y+4):9;
   if(!e.trim){
    const pad=document.createElement('canvas');
    pad.width=832;pad.height=640;
    e.trim=pad.getContext('2d');
   }
   if(e.trimGeometry!==geometry){
    e.trimGeometry=geometry;
    const c=e.trim;
    c.clearRect(0,0,832,640);
    const across=c.createLinearGradient(x,y,x+w,y),down=c.createLinearGradient(x,y+lip,x,y+lip+22);
    for(const [k,a] of [[0,0],[.08,1],[.92,1],[1,0]])across.addColorStop(k,'rgba(0,0,0,'+a+')');
    c.fillStyle=across;c.fillRect(x,y,w,h);
    down.addColorStop(0,'transparent');down.addColorStop(1,'#000');
    c.globalCompositeOperation='destination-in';
    c.fillStyle=down;c.fillRect(0,0,832,640);
    c.globalCompositeOperation='source-over';
    const badge=host?.querySelector('.handpill')?.getBoundingClientRect();
    if(badge?.width){
     const bx=(badge.left+badge.width*.5-rect.left)/scale,by=(badge.top+badge.height*.5-rect.top)/scale;
     c.save();c.translate(bx,by);c.scale(badge.width/scale,badge.height/scale);
     const halo=c.createRadialGradient(0,0,.49,0,0,.93);
     halo.addColorStop(0,'#000');halo.addColorStop(1,'transparent');
     c.fillStyle=halo;c.fillRect(-1,-1,2,2);c.restore();
    }
   }
   ctx.globalCompositeOperation='destination-out';
   ctx.drawImage(e.trim.canvas,0,0);
   ctx.globalCompositeOperation='source-over';
  }catch(err){retract(p);p.noEdge=true;console.warn('限定皮肤出框层不可用',err)}
 }
 function run(p){
  const v=p.v;
  if(!visible(p)){retract(p);v.pause();return}
  if(v.paused&&!p.wait){
   const ticket=++p.serial;
   p.wait=true;
   v.play().catch(err=>{
    if(ticket!==p.serial||err.name==='AbortError'||!visible(p))return;
    if(err.name==='NotAllowedError'&&!v.muted){v.muted=true;return v.play().catch(()=>fail(p))}
    if(!v.error)fail(p);
   }).finally(()=>{if(ticket===p.serial)p.wait=false});
  }
  if(!raf)raf=requestAnimationFrame(tick);
 }
 function fail(p){
  if(!p.v.isConnected)return;
  retract(p);p.failed=true;p.v.pause();p.v.hidden=true;
  if(p===exhibit){
   const label=p.cab.root.querySelector('.gal-state-txt');
   if(label)label.textContent='当前浏览器无法播放，已显示静态原画';
  }
 }
 function dispose(p){
  if(!p)return;
  retract(p);clearTimeout(p.recover);++p.serial;p.v.pause();p.v.remove();p.v.removeAttribute('src');p.v.load();
 }
 function make(id,host,skin,cab=null){
  const film=SkinCatalog.get(skin);
  const v=document.createElement('video');
  v.id=id;v.dataset.skin=skin;v.preload='auto';v.playsInline=true;v.muted=true;v.defaultMuted=true;
  v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');
  v.setAttribute('aria-hidden','true');v.disablePictureInPicture=true;v.disableRemotePlayback=true;
  v.volume=.56;
  const p={v,cab,skin,film,serial:0,wait:false,cover:id==='dcCover',action:'idle'};
  if(p.cover)v.loop=true;
  host.prepend(v);
  v.addEventListener('loadedmetadata',()=>{if(v.isConnected)seek(p)});
  // WebKit/Chromium may pause asynchronously when the table replaces the portrait node.
  v.addEventListener('pause',()=>{
   if(!v.ended&&visible(p)&&p===portrait&&document.getElementById(v.id)===v)
    requestAnimationFrame(()=>{if(visible(p)&&v.paused&&!v.ended)run(p)});
  });
  // Multiple tabs may exhaust the hardware decoder buffers. Re-prime at the
  // displayed frame if a local Blob stalls; never advance gameplay to do so.
  v.addEventListener('waiting',()=>{
   clearTimeout(p.recover);
   const at=v.currentTime,which=p.action;
   p.recover=setTimeout(()=>{
    if(!visible(p)||which!==p.action||v.ended||v.paused||v.seeking||v.readyState===0||v.currentTime>at+.05)return;
    const end=range(p)[1]/30;
    if(at>=end-.04)action(p,'idle');
    else{v.currentTime=at+1/30;run(p)}
   },760);
  });
  v.addEventListener('playing',()=>clearTimeout(p.recover));
  v.addEventListener('ended',()=>{if(v.isConnected&&!v.seeking)action(p,'idle')});
  let compact=id==='dcPortrait'&&!!v.canPlayType('video/webm; codecs="vp8, opus"');
  if(id==='dcPortrait')v.classList.add(compact?'packed':'wide-fallback');
  function fallback(){
   if(!v.isConnected)return;
   if(!compact){fail(p);return}
   retract(p);compact=false;v.classList.replace('packed','wide-fallback');p.wait=false;++p.serial;
   try{v.src=source(film.prefix+'Movie');run(p)}catch{fail(p)}
  }
  v.addEventListener('error',fallback);
  try{v.src=source(film.prefix+(p.cover?'Home':compact?'Frame':'Movie'))}catch{fallback()}
  return p;
 }
 function seek(p){
  const v=p.v;
  if(v.readyState>=1)v.currentTime=(range(p)[0]+.015)/30;
 }
 function action(p,id){
  if(!p||p.failed||!Object.prototype.hasOwnProperty.call(p.film.cuts,id))return;
  retract(p);p.action=id;p.v.dataset.action=id;
  p.v.muted=muted(p);
  if(p.cab){
   p.cab.state=id;
   p.cab.updateHud();
  }
  seek(p);run(p);
 }
 function tick(){
  raf=0;
  for(const p of [portrait,exhibit]){
   if(!p)continue;
   const v=p.v;
   if(!visible(p)){retract(p);if(!v.paused)v.pause();continue}
   if(v.paused&&!v.ended&&!p.wait){run(p);continue}
   if(!p.cover&&!v.seeking&&v.readyState>=2&&v.currentTime*30>=range(p)[1]-.34){
    action(p,'idle');
   }else{if(p===portrait)project(p);if(!raf)raf=requestAnimationFrame(tick)}
  }
 }
 function sync(skin,host,cover,cab){
  const enabled=supports(skin);
  if(!enabled||!host||quiet()||portrait&&(portrait.cover!==cover||portrait.skin!==skin)){dispose(portrait);portrait=null}
  if(enabled&&host&&!quiet()){
   if(!portrait){
    portrait=make(cover?'dcCover':'dcPortrait',host,skin);
    action(portrait,'idle');
   }else if(portrait.v.parentNode!==host)host.prepend(portrait.v);
  }
  gallery(cab);
  if(portrait)run(portrait);
  audio();
 }
 function gallery(cab){
  const want=supports(cab?.skin)&&cab.root.isConnected;
  if(exhibit&&(!want||exhibit.cab!==cab||exhibit.skin!==cab.skin)){dispose(exhibit);exhibit=null}
  if(cab){cab.root.classList.toggle('dc-exhibit',!!want);cab.root.dataset.previewSkin=cab.skin}
  if(want&&!exhibit){
   exhibit=make('dcGallery',cab.mainCv.parentNode,cab.skin,cab);
   action(exhibit,quiet()?'idle':'entrance');
  }
  if(exhibit)run(exhibit);
  if(portrait)run(portrait);
 }
 function burst(kind){
  if(!portrait||portrait.cover||quiet()||document.hidden)return;
  action(portrait,kind);
 }
 if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>{for(const p of [portrait,exhibit])if(p)run(p)});
  window.addEventListener('pageshow',()=>{for(const p of [portrait,exhibit])if(p)run(p)});
 }
 return {supports,sync,burst,audio,gallery,preview:id=>action(exhibit,id),names};
})();
if(typeof window!=='undefined')window.Dingchuan=Dingchuan;
