'use strict';
// 解码当前动皮，保留独立的压缩数据块供离线导出使用。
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
 async function decode(bytes){
  const blob=new Blob([bytes],{type:'image/webp'});
  if(typeof createImageBitmap==='function'){
   try{
    return await createImageBitmap(blob,{premultiplyAlpha:'premultiply'});
   }catch{/* 浏览器无法解码位图时改用 Image。 */}
  }
  const url=URL.createObjectURL(blob);
  try{
   const im=new Image();im.src=url;await im.decode();
   return im;
  }finally{URL.revokeObjectURL(url)}
 }
 async function open(skin,stale=()=>false){
  const id=idOf(skin),assets={},files=Object.keys(index[id]);
  let model,bytes=0,cursor=0;
  function dispose(){
   model?.dispose?.();model=null;
   for(const k in assets){assets[k].close?.();delete assets[k]}
  }
  // Two decoders limit transient memory when several large layers are needed.
  async function load(){
   while(cursor<files.length&&!stale()){
    const name=files[cursor++];
    const img=await decode(bin(id,name));
    bytes+=img.width*img.height*4;
    assets[name]=img;
   }
  }
  try{
   const results=await Promise.allSettled([load(),load()]);
   for(const r of results)if(r.status==='rejected')throw r.reason;
   if(stale()){dispose();return null}
   model=BZModel(assets,SkinCatalog.get(skin).cuts);
   return {skin,bytes,count:files.length,dispose,
    get backend(){return model?.backend||'canvas2d'},
    paint(ctx,frame,pass='scene',q=1){
     ctx.save();model.paint(ctx,frame,pass,q);ctx.restore();
    }
   };
  }catch(e){dispose();throw e}
 }
 // 步丈山河的风、水和纸声由 Web Audio 按动作实时合成。
 function effects(){
  let foley;
  function stop(){foley?.stop()}
  function play(skin,action,offset=0,speed=1){
   stop();
   if(skin!=='buzhang'||action==='idle')return;
   foley??=BZSound();
   foley.play(action,offset,speed);
  }
  return {play,stop};
 }
 return {open,effects};
})();
