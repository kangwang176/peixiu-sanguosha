'use strict';
function installTileScale(assets,index){
  // All pose and spray rectangles are recorded at native resolution.
  // Derive the two UV scales from the actual bitmap (also covers decode()
  // falling back to a full-size Image or odd source dimensions).
  const units=new WeakMap();
  for(const [name,img] of Object.entries(assets)){
   const [,,w,h]=index[name];
   if(img.width!==w||img.height!==h)units.set(img,[img.width/w,img.height/h]);
  }
  if(Object.values(assets).some(img=>units.has(img))){
   assets.drawTile=(ctx,img,x,y,w,h,X,Y,W,H)=>{
    const scale=units.get(img);
    if(scale){x*=scale[0];w*=scale[0];y*=scale[1];h*=scale[1]}
    ctx.drawImage(img,x,y,w,h,X,Y,W,H);
   };
  }
}
// Only the selected skeleton is decoded. Textures are separate from the JS
// source so that a second copy of the base64 is not kept alive in V8.
const LimitedRigs=(()=>{
 const index=/*RIG_INDEX*/{};
 const idOf=skin=>SkinCatalog.get(skin).prefix;
 const bin=(id,name)=>{
  const [offset,count]=index[id][name],el=document.getElementById(id+'Rig');
  const text=el.firstChild?.length>=offset+count?el.firstChild.substringData(offset,count):el.textContent.slice(offset,offset+count);
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
  const raw=atob(text),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes;
 };
 async function decode(bytes,w,h){
  const blob=new Blob([bytes],{type:'image/webp'});
  if(typeof createImageBitmap==='function'){
   try{
    return await createImageBitmap(blob,{premultiplyAlpha:'premultiply',resizeWidth:w,resizeHeight:h,resizeQuality:'high'});
   }catch{/* Some older browsers do not implement bitmap resampling. */}
  }
  const url=URL.createObjectURL(blob);
  try{
   const im=new Image();im.src=url;await im.decode();
   return im;
  }finally{URL.revokeObjectURL(url)}
 }
 function waterModel(assets){
  installTileScale(assets,index.cc);
  const actor=CCActor(assets),water=CCWater(assets,actor.nib);
  actor.prepare(true);
  return {
   backend:'canvas2d',
   paint(ctx,frame,pass,q){
    const tip=actor.nib?.(frame);
    const layer=kind=>{
     ctx.save();water.paint(ctx,frame,kind,q,tip,pass==='front');ctx.restore();
    };
    if(pass!=='front')layer('back');
    if(pass!=='back'){
     ctx.save();actor.paint(ctx,frame,q,()=>layer('rear'));ctx.restore();
     layer('front');
    }
   },
   dispose(){water.dispose?.();actor.dispose?.()}
  };
 }
 async function open(skin,reduced=false,stale=()=>false){
  const id=idOf(skin),assets={},files=Object.entries(index[id]).filter(([n])=>n.endsWith('.webp'));
  let model,bytes=0,cursor=0;
  function dispose(){
   model?.dispose?.();model=null;
   for(const k in assets){assets[k].close?.();delete assets[k]}
  }
  // Two decoders limit transient memory when several large layers are needed.
  async function load(){
   while(cursor<files.length&&!stale()){
    const [name,[,,w,h]]=files[cursor++];
    let factor=1;
    if(reduced){
     if(name==='cc-actor.webp')factor=.75;
     else if(id==='cc'&&/^(pose|fx|tide)-/.test(name))factor=.5;
     else if((id==='dc'&&Math.max(w,h)>400)||/^water-(mid|late|tide)\.webp$/.test(name))factor=.60;
    }
    const img=await decode(bin(id,name),Math.ceil(factor*w),Math.ceil(factor*h));
    bytes+=img.width*img.height*4;
    assets[name]=img;
   }
  }
  try{
   const results=await Promise.allSettled([load(),load()]);
   for(const r of results)if(r.status==='rejected')throw r.reason;
   if(stale()){dispose();return null}
   // Decode during the reveal, but keep the synchronous silk filters off the
   // map's moving frames. A cancelled reveal (fold, reduced motion) also releases it.
   if(reduced&&id==='cc'){
    const edge=document.querySelector('#atlas[data-unroll] > .map-edge');
    const reveal=edge?.getAnimations?.().find(a=>a.animationName==='spread-map');
    if(reveal){
     await reveal.finished.catch(()=>{});
     // Let animationend retire the temporary layers before processing pixels.
     await new Promise(resolve=>setTimeout(resolve,0));
     if(stale()){dispose();return null}
    }
   }
   model=id==='dc'?DCModel(assets):id==='bz'?BZModel(assets,SkinCatalog.get(skin).cuts):waterModel(assets);
   return {skin,bytes,count:files.length,reduced,dispose,
    get backend(){return model?.backend||'canvas2d'},
    paint(ctx,frame,pass='scene',q=1){
     ctx.save();model.paint(ctx,frame,pass,q);ctx.restore();
    }
   };
  }catch(e){dispose();throw e}
 }
 // Action-length audio only. There is no muted soundtrack or decoder at idle.
 function effects(){
  let current=null,foley;
  function stop(){
   foley?.stop();
   if(!current)return;
   const {url,player}=current;current=null;
   player.onended=player.onerror=null;player.pause();player.removeAttribute('src');player.load();URL.revokeObjectURL(url);
  }
  function play(skin,action,offset=0,speed=1){
   stop();
   if(action==='idle')return;
   if(skin==='buzhang'){
    foley??=BZSound();
    foley.play(action,offset,speed);
    return;
   }
   if(typeof Audio==='undefined')return;
   const clip=SkinCatalog.sourceAction(skin,action);
   const blob=new Blob([bin(idOf(skin),clip+'.mp3')],{type:'audio/mpeg'});
   const url=URL.createObjectURL(blob),player=new Audio(url);
   current={player,url};
   player.volume=.56;player.playbackRate=speed;
   if(offset>0)player.currentTime=offset;
   const done=()=>{if(current?.player===player)stop()};
   player.onended=player.onerror=done;
   player.play().catch(done);
  }
  return {play,stop};
 }
 return {open,effects};
})();
