/* 离线立绘管理。只接收玩家主动选取的本地位图，导出时使用对局开始前的空白模板。 */
const CustomArt=(()=>{
  'use strict';
  const slots=['me','bot'], labels={me:'裴秀',bot:'士兵'};
  const art={me:'',bot:''}, saved={me:true,bot:true}, serial={me:0,bot:0}, loading=new Set();
  const root=document.documentElement;
  let ready=false, status='';
  const node=id=>document.querySelector?.('#'+id);
  const valid=value=>typeof value==='string'&&value.length<2400000&&/^data:image\/(?:jpeg|webp|png);base64,[a-zA-Z0-9+/]+={0,2}$/.test(value);
  let builtin={};
  try{builtin=JSON.parse(node('builtin-art')?.textContent||'{}')||{}}catch{}
  const edition=typeof builtin.edition==='string'&&/^[a-z0-9]{1,30}$/.test(builtin.edition)?builtin.edition:'original';
  const storeKey=k=>'dc-beta-river-atlas-portraits-v2:'+edition+':'+k;
  const pristine=(()=>{
    // 此代码在首轮渲染前执行。只记录应用源码、静态结构、内联样式，
    // 不克隆打开中的对话框、手牌、存档、上传文件名或浏览器注入脚本。
    const code=document.currentScript||node('game-script');
    if(!code||!document.body||!root)return null;
    // Keep one copy of each compressed pack. Read its text only for an export.
    const packs=SkinCatalog.packs.map(id=>[id,node(id)]);
    const appendPacks=()=>packs.map(([id,el])=>{
      const data=el?.textContent||'';
      if(!data)return '';
      if(/[^a-zA-Z0-9+/=]/.test(data))throw Error('动皮资源异常');
      return '\x3cscript type="application/octet-stream" id="'+id+'">'+data+'<\/script>';
    });
    const copy=document.body.cloneNode(true);
    copy.querySelectorAll('script,style,link,iframe,frame,object,embed,base,meta,noscript').forEach(n=>n.remove());
    copy.querySelectorAll('*').forEach(n=>{
      for(const attr of Array.from(n.attributes)){
        if(/^on/i.test(attr.name)||/^(src|srcset|poster|action|formaction|nonce)$/i.test(attr.name)||(/^(href|xlink:href)$/i.test(attr.name)&&!attr.value.startsWith('#')))n.removeAttribute(attr.name);
      }
    });
    const css=Array.from(document.head.querySelectorAll('style')).filter(el=>!el.id&&!el.className||el.id==='game-style').map(el=>el.textContent).join('\n')||document.head.querySelector('style')?.textContent;
    if(!css||!code.textContent)return null;
    const title=document.title.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
    const icon=document.head.querySelector?.('link[rel="icon"]')?.getAttribute?.('href');
    const icons=valid(icon)&&icon.startsWith('data:image/png;')?'<link rel="icon" type="image/png" href="'+icon+'"><link rel="apple-touch-icon" href="'+icon+'">':'';
    const mobile='<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">';
    return {head:'<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'+mobile+icons+'<title>'+title+'</title><style>'+css+'</style></head><body>'+copy.innerHTML,
      appendPacks,tail:'\x3cscript'+(code.id==='game-script'?' id="game-script"':'')+'>'+code.textContent+'<\/script></body></html>'}
  })();
  function note(){
    return loading.size?'正在处理本地图片…':slots.some(k=>!saved[k])?'此浏览器未能保存更改。可导出离线版保留立绘。':status;
  }
  function html(){
    const curSkin=root?.dataset?.heroSkin||'default';
    const skinBar='<div class="skin-pills" role="group" aria-label="裴秀内置皮肤">'+
      SkinCatalog.list.map(({id,name})=>`<button type="button" class="skin-pill" data-art-preset="${id}" aria-pressed="${!art.me&&curSkin===id}">${name}</button>`).join('')+
      '</div>';
    return '<p class="art-note">可一键切换裴秀内置典藏皮肤，或选取本地图片替换人物立绘（PNG、JPG、WebP，建议 3∶4 竖图，不超过 16 MB）。</p><div class="art-grid">'+slots.map(k=>
      '<div class="art-slot '+k+'"><div class="art-preview '+k+'" role="img" aria-label="'+labels[k]+'立绘预览"></div><h3>'+labels[k]+'</h3>'+
      (k==='me'?skinBar:'')+
      '<div class="art-controls"><input id="art-file-'+k+'" data-portrait="'+k+'" type="file" hidden accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp">'+
      '<button type="button" class="btn" data-art="select" data-for="'+k+'" aria-label="选择'+labels[k]+'立绘">选图</button>'+
      '<button type="button" class="btn" data-art="reset" data-for="'+k+'" aria-label="重置'+labels[k]+'立绘" '+(!art[k]&&!loading.has(k)?'disabled':'')+'>重置</button></div></div>'
    ).join('')+'</div><p id="art-status" role="status" aria-live="polite">'+note()+'</p><p class="art-note">图片仅在本机处理。导出的单文件包含当前立绘和卡面，不含对局存档。</p><div class="buttons"><button type="button" data-art="export" class="btn primary" '+(loading.size?'disabled':'')+'>导出含立绘的离线版</button></div>'
  }
  function clearPresetOverride(){
    if(!art.me&&!loading.has('me'))return;
    serial.me++;loading.delete('me');remember('me','');refresh();
  }
  function refresh(){
    if(!root)return;
    for(const k of slots){
      root.classList.toggle('custom-'+k,!!art[k]);
      if(art[k])root.style.setProperty('--portrait-'+k,'url("'+art[k]+'")');
      else root.style.removeProperty('--portrait-'+k);
      const reset=document.querySelector('[data-art="reset"][data-for="'+k+'"]');
      if(reset)reset.disabled=!art[k]&&!loading.has(k);
    }
    const exportBtn=document.querySelector('[data-art="export"]');
    if(exportBtn)exportBtn.disabled=busy();
    const other=document.querySelector('[data-skin-action="export"]');
    if(other)other.disabled=busy();
    const curSkin=root?.dataset?.heroSkin||'default';
    document.querySelectorAll('[data-art-preset]').forEach(el=>el.setAttribute('aria-pressed',String(!art.me&&el.dataset.artPreset===curSkin)));
    const message=node('art-status');if(message)message.textContent=note();
  }
  function remember(k,value){
    art[k]=value;
    try{localStorage.setItem(storeKey(k),value);saved[k]=true}
    catch{saved[k]=false}
    status=labels[k]+(value?'立绘已更换。':'已恢复默认立绘。');
  }
  function rasterType(b){
    if([137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return 'image/png';
    if(b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
    if(String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP')return 'image/webp';
    return '';
  }
  async function prepare(file){
    if(!file.size||file.size>16*1024*1024)throw Error('文件为空或超过 16 MB，请重新选择。');
    const type=rasterType(new Uint8Array(await file.slice(0,12).arrayBuffer()));
    if(!type)throw Error('请选取有效的 PNG、JPG 或 WebP 图片。');
    const url=URL.createObjectURL(new Blob([file],{type}));
    try{
      const img=new Image();
      await new Promise((ok,fail)=>{img.onload=ok;img.onerror=()=>fail(Error('无法读取图片，请重新选择。'));img.src=url});
      const w=img.naturalWidth,h=img.naturalHeight;
      if(!w||!h||w*h>40000000||w>16000||h>16000)throw Error('图片尺寸不合适，请选用较小的竖图。');
      const canvas=document.createElement('canvas');
      // 重新编码为单帧位图。保留完整画幅和透明通道，去掉文件元数据。
      for(let size=Math.min(1440,Math.max(w,h));size>0;size=Math.floor(size*.78)){
        const scale=size/Math.max(w,h);
        canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
        const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const result=canvas.toDataURL('image/webp',.93);
        if(result.length<945000&&valid(result))return result;
        if(size<=400)break;
      }
      throw Error('无法保存该图片，请更换较小的图片。');
    }finally{URL.revokeObjectURL(url)}
  }
  async function importFile(k,file){
    const rev=++serial[k];loading.add(k);refresh();
    try{
      const result=await prepare(file);
      if(rev===serial[k])remember(k,result);
    }catch(e){
      if(rev===serial[k])status=e.message&&/^[\u3400-\u9fff]/.test(e.message)?e.message:'导入未成功，请检查图片格式和大小。';
    }finally{
      if(rev===serial[k]){loading.delete(k);refresh()}
    }
  }
  function busy(){return loading.size>0||(typeof CardArt!=='undefined'&&CardArt.busy())}
  function reportDownload(text){
    status=text;
    for(const id of ['skin-status','art-status']){
      const message=node(id);
      if(message)message.textContent=text;
    }
  }
  function download(){
    if(busy())return;
    if(!pristine)return reportDownload('未找到离线模板，请用浏览器打开原始 HTML 后重试。');
    try{
      const pay={edition:Date.now().toString(36)+Math.random().toString(36).slice(2,10)};
      for(const k of slots)if(valid(art[k]))pay[k]=art[k];
      if(typeof CardArt!=='undefined')pay.cards=CardArt.payload();
      const data='\x3cscript id="builtin-art" type="application/json">'+JSON.stringify(pay).replace(/</g,'\\u003c')+'<\/script>';
      const blob=new Blob([pristine.head,data,...pristine.appendPacks(),pristine.tail],{type:'text/html;charset=utf-8'});
      const a=document.createElement('a');const temp=URL.createObjectURL(blob);
      a.href=temp;a.download='PeiXiu-custom-offline.html';a.hidden=true;
      document.body.appendChild(a);
      try{a.click();reportDownload('已请求保存离线版，请查看浏览器下载列表。')}
      finally{a.remove();setTimeout(()=>URL.revokeObjectURL(temp),30000)}
    }catch{reportDownload('导出失败，请用桌面浏览器重试。')}
  }
  function init(){
    if(ready||!root)return;ready=true;
    for(const k of slots){
      art[k]=valid(builtin[k])?builtin[k]:'';
      try{const value=localStorage.getItem(storeKey(k));if(value===''||valid(value))art[k]=value}catch{}
    }
    document.addEventListener('click',e=>{
      const presetBtn=e.target.closest?.('button[data-art-preset]');
      if(presetBtn&&!presetBtn.disabled){
        const id=presetBtn.dataset.artPreset;
        if(window.Court?.setHeroSkin)window.Court.setHeroSkin(id,true);
        else if(root)root.dataset.heroSkin=id;
        const skin=SkinCatalog.get(id);
        status='已切换裴秀皮肤：'+skin.name+'（'+skin.faction+' · '+skin.tier+'）。';
        refresh();if(typeof sfx==='function')sfx('pick');
        return;
      }
      const button=e.target.closest?.('button[data-art]');
      if(!button||button.disabled)return;
      const k=button.dataset.for;
      if(button.dataset.art==='export')return download();
      if(!slots.includes(k))return;
      if(button.dataset.art==='select')node('art-file-'+k)?.click();
      else if(button.dataset.art==='reset'){
        serial[k]++;loading.delete(k);remember(k,'');refresh();
      }
    });
    document.addEventListener('change',e=>{
      const k=e.target.dataset?.portrait;
      if(!slots.includes(k))return;
      const file=e.target.files?.[0];e.target.value='';
      if(file)importFile(k,file);
    });
    refresh();
  }
  return {html,init,refresh,download,busy,clearPresetOverride};
})();
