/* 只处理本机选择的位图。插画按牌名复用，整牌用 CSV 序号定位，均不写入对局。 */
const CardArt=(()=>{
  'use strict';
  const cards=Junzheng.cards,aliases=new Map();
  for(const c of cards){
    aliases.set(c.t,c.t);
    if(c.key)aliases.set(c.key,c.t);
  }
  for(const e of Object.values(Junzheng.extras||{})){
    aliases.set(e.t,e.t);
    if(e.key)aliases.set(e.key,e.t);
  }
  const node=id=>document.querySelector?.('#'+id);
  const action=k=>document.querySelector?.('[data-skin-action="'+k+'"]');
  const themes={monthly:'月卡',classic:'经典'};
  const empty=(theme='monthly')=>({theme,name:Object.create(null),face:Object.create(null)});
  const limit=320000;
  let data=empty(),edition='original',pending=false,started=false,message='',progress=0,page=0;
  const busy=()=>pending;
  const payload=()=>({theme:data.theme,name:{...data.name},face:{...data.face}});
  function get(c){
    if(!c||c.virtual||typeof c.t!=='string')return null;
    const ref=Number.isInteger(c.id)&&cards[c.id];
    // 转化后的牌使用新牌名的插画，不能显示原实体上印刷的牌名。
    if(ref&&ref.t===c.t&&ref.s===c.s&&ref.r===c.r&&data.face[c.id+1]){
      return {type:'face',url:data.face[c.id+1]};
    }
    return data.name[c.t]?{type:'name',url:data.name[c.t]}:null;
  }
  function target(file){
    const m=/^(.+)\.(?:jpe?g|png|webp)$/i.exec(file.name);
    if(!m)return;
    const id=m[1].trim().toLowerCase();
    if(aliases.has(id))return ['name',aliases.get(id)];
    const match=/^(\d{3})(.*)$/.exec(id);
    if(!match)return;
    const number=Number(match[1]),ref=cards[number-1];
    if(!ref)return;
    if(match[2]&&aliases.get(match[2].replace(/^[\s_.-]+/,''))!==ref.t)return;
    return ['face',number];
  }
  function format(bytes){
    if([137,80,78,71,13,10,26,10].every((v,i)=>v===bytes[i]))return 'png';
    if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'jpeg';
    if(String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return 'webp';
    return '';
  }
  // 缓存与内嵌数据也只接受三种位图，并核对文件头，绝不把任意字符串作为图片地址。
  function valid(url){
    if(typeof url!=='string'||url.length>limit)return false;
    const m=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(url);
    if(!m||m[2].length%4)return false;
    const bytes=[];
    let acc=0,bits=0;
    for(const ch of m[2].slice(0,16)){
      if(ch==='=')break;
      acc=(acc<<6)|'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.indexOf(ch);
      bits+=6;
      if(bits>=8){bits-=8;bytes.push((acc>>bits)&255)}
    }
    return format(bytes)===m[1];
  }
  function read(raw){
    const safe=empty(raw?.theme==='classic'?'classic':'monthly');
    for(const t of Object.keys(Junzheng.kinds))if(valid(raw?.name?.[t]))safe.name[t]=raw.name[t];
    for(let n=1;n<=cards.length;n++)if(valid(raw?.face?.[n]))safe.face[n]=raw.face[n];
    return safe;
  }

  // 一次事务写入一整个版本。空记录特意保留，使重置优先于导出版自带的图片。
  function cache(save=false){
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open('dc-beta-river-atlas-card-art-v1',1);
      let blocked=false;
      open.onupgradeneeded=()=>open.result.createObjectStore('editions');
      open.onerror=()=>reject(open.error);
      open.onblocked=()=>{blocked=true;reject()};
      open.onsuccess=()=>{
        const db=open.result;
        if(blocked){db.close();return}
        try{
          const tx=db.transaction('editions',save?'readwrite':'readonly'),store=tx.objectStore('editions');
          const req=save?store.put(payload(),edition):store.get(edition);
          tx.oncomplete=()=>resolve(req.result);
          tx.onabort=()=>reject(tx.error);
        }catch(err){reject(err)}
        finally{db.close()}
      };
    });
  }
  async function prepare(file){
    if(!file.size||file.size>16*1024*1024)throw Error();
    const kind=format(new Uint8Array(await file.slice(0,12).arrayBuffer()));
    if(!kind)throw Error();
    const url=URL.createObjectURL(new Blob([file],{type:'image/'+kind}));
    try{
      const img=new Image();
      await new Promise((ok,fail)=>{img.onload=ok;img.onerror=fail;img.src=url});
      const w=img.naturalWidth,h=img.naturalHeight;
      if(!w||!h||w*h>40000000||w>16000||h>16000)throw Error();
      // 统一重编码，清除源文件信息。逐张处理，限制整副牌的内存占用。
      const canvas=document.createElement('canvas'),extent=Math.max(w,h);
      for(let size=Math.min(720,extent);size>0;size=Math.floor(size*.75)){
        canvas.width=Math.max(1,Math.round(w*size/extent));
        canvas.height=Math.max(1,Math.round(h*size/extent));
        const ctx=canvas.getContext('2d');
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const result=canvas.toDataURL('image/webp',.92);
        if(valid(result))return result;
        if(size<240)break;
      }
      throw Error();
    }finally{URL.revokeObjectURL(url)}
  }
  function update(){
    const status=node('skin-status'),bar=node('skin-progress');
    if(status){
      status.dataset.state=pending?'busy':'ready';
      status.textContent=message||'只替换匹配的卡面，已有的其他图片会保留。';
    }
    if(bar){bar.hidden=!pending;bar.value=progress}
  }
  function refresh(){
    document.documentElement.dataset.cardTheme=data.theme;
    for(const theme of Object.keys(themes)){
      const b=action(theme);
      if(b){b.disabled=pending;b.setAttribute('aria-pressed',String(data.theme===theme))}
    }
    const preview=node('skin-preview'),summary=node('skin-summary');
    const names=Object.keys(data.name),faces=Object.keys(data.face);
    const count=names.length+faces.length;
    // 每次只解码一组预览，整副导入时不在对话框保留上百张大图。
    const pageSize=6,pages=Math.ceil(count/pageSize);
    page=Math.max(0,Math.min(page,pages-1));
    const pager=node('skin-pager'),index=node('skin-index');
    if(pager)pager.hidden=pages<=1;
    if(index)index.textContent=(page+1)+' / '+pages;
    for(const k of ['prev','next']){
      const b=action(k);
      if(b)b.disabled=pending||(k==='prev'?page===0:page>=pages-1);
    }
    if(summary)summary.textContent='插画 '+names.length+' / '+new Set(aliases.values()).size+'　整牌 '+faces.length+' / '+cards.length;
    for(const k of ['pick','folder','zip','single','remove','reset','export']){
      const b=action(k);
      if(b)b.disabled=pending||k==='reset'&&!count||k==='export'&&typeof CustomArt!=='undefined'&&!!CustomArt.busy?.();
    }
    for(const k of ['skin-files','skin-folder','skin-zip','skin-single','skin-bind']){
      const input=node(k);
      if(input)input.disabled=pending;
    }
    if(preview){
      preview.hidden=!count;
      const all=faces.map(n=>[data.face[n],n.padStart(3,'0')+' '+cards[n-1].t]).concat(names.map(t=>[data.name[t],t]));
      preview.innerHTML=all.slice(page*pageSize,(page+1)*pageSize).map(([url,title])=>
        '<figure><img src="'+url+'" alt="'+title+'"><figcaption>'+title+'</figcaption></figure>').join('');
    }
    update();
  }
  function start(msg){
    pending=true;message=msg;progress=0;refresh();
  }
  function finish(){
    pending=false;refresh();
    if(typeof render==='function')render();
    if(typeof CustomArt!=='undefined')CustomArt.refresh?.();
  }
  async function commit(msg){
    message='正在保存本地卡面…';progress=1;update();
    try{await cache(true);message=msg+' 已保存到此浏览器。'}
    catch{message=msg+' 浏览器未能保存，请导出离线版保留更改。'}
    finish();
  }
  // 手动指定目标时以用户选择为准，批量导入只识别约定文件名。
  function chosen(){
    const [type,value]=node('skin-bind').value.split('|');
    return [type,value];
  }
  async function importFiles(files,mode){
    if(pending||!files.length)return;
    start('正在检查本地图片…');
    if(mode==='skin-zip'){
      try{
        message='正在本机读取 ZIP…';update();
        files=await CardZip.files(files[0]);
        if(!files.length){message='压缩包中没有可用的图片。';finish();return}
      }catch(e){message='未导入。'+e.message;finish();return}
    }
    const batch=payload(),used=new Set();
    let imported=0;
    for(let i=0;i<files.length;i++){
      const dest=mode==='skin-single'?chosen():target(files[i]);
      if(dest&&!used.has(dest.join('|'))){
        try{
          batch[dest[0]][dest[1]]=await prepare(files[i]);
          used.add(dest.join('|'));imported++;
        }catch{}
      }
      progress=(i+1)/files.length;
      message='正在处理 '+(i+1)+' / '+files.length+' 张';update();
    }
    message='已导入 '+imported+' 张，跳过 '+(files.length-imported)+' 张。';
    if(!imported){message+=' 请核对文件名、格式和大小。';finish();return}
    data=read(batch);
    await commit(message);
  }
  function html(){
    const accept='accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"';
    const byName=Object.keys(Junzheng.kinds).map(t=>'<option value="name|'+t+'">'+t+' · 通用插画</option>').join('');
    const byNumber=cards.map(c=>'<option value="face|'+(c.id+1)+'">'+String(c.id+1).padStart(3,'0')+' '+Duel.fmt(c)+'</option>').join('');
    return '<section class="skin-panel">'+
      '<div class="skin-theme"><div class="skin-pair" aria-hidden="true">'+
      '<span class="card basic" data-skin="builtin" data-blank>'+plateArt('杀')+'</span>'+
      '<span class="choose-back"><i>行</i></span></div>'+
      '<div><div class="skin-switch" role="group" aria-label="卡面与牌背">'+
      Object.entries(themes).map(([key,title])=>'<button type="button" data-skin-action="'+key+'" aria-pressed="'+(data.theme===key)+'">'+title+'</button>').join('')+
      '</div><small>同时更换卡面与牌背，保留导入的图片。</small></div></div>'+
      '<div class="skin-examples"><div><b>通用插画</b><span>同名牌共用，自动加角标</span><code>顺手牵羊.jpg</code> 或 <code>snatch.png</code></div>'+
      '<div><b>完整牌面</b><span>按 CSV 序号，优先于插画</span><code>001.jpg</code> 或 <code>001-决斗.jpg</code></div></div>'+
      '<p>选取自己的 JPG、PNG 或 WebP 图片，每张不超过 16 MB。完整牌面请用 001 至 160 的三位序号。</p>'+
      '<input hidden id="skin-files" type="file" multiple '+accept+'>'+
      '<input hidden id="skin-folder" type="file" webkitdirectory multiple '+accept+'>'+
      '<input hidden id="skin-zip" type="file" accept=".zip,application/zip">'+
      '<input hidden id="skin-single" type="file" '+accept+'>'+
      '<div class="buttons skin-pickers"><button type="button" data-skin-action="pick" class="btn teal">批量选图</button>'+
      '<button type="button" data-skin-action="folder" class="btn">选择文件夹</button><button type="button" data-skin-action="zip" class="btn" title="限 96 MB 以内的普通 ZIP 文件">导入 ZIP</button><button type="button" data-c="gallery" class="btn">卡面图鉴</button></div>'+
      '<details><summary>手动指定一张图片，或恢复单个牌面</summary>'+
      '<div class="formrow"><select id="skin-bind" aria-label="指定卡牌"><optgroup label="按牌名">'+byName+'</optgroup><optgroup label="按实体编号">'+byNumber+'</optgroup></select>'+
      '<button class="btn teal" data-skin-action="single">选图</button><button class="btn" data-skin-action="remove">恢复此项</button></div></details>'+
      '<div class="skin-count"><span id="skin-summary"></span><div id="skin-pager" hidden>'+
      '<button type="button" data-skin-action="prev">上一组</button><span id="skin-index"></span>'+
      '<button type="button" data-skin-action="next">下一组</button></div></div>'+
      '<div id="skin-preview" aria-label="已导入卡面" hidden></div>'+
      '<progress id="skin-progress" aria-label="卡面导入进度" max="1" hidden></progress>'+
      '<p id="skin-status" role="status" aria-live="polite"></p>'+
      '<p class="skin-note">图片只在本机处理。导出版包含卡面和立绘，不含文件名和对局存档。</p>'+
      '<div class="buttons"><button type="button" data-skin-action="reset" class="btn">恢复默认卡面</button>'+
      '<button type="button" data-skin-action="export" class="btn primary">导出离线版</button></div></section>';
  }
  async function init(){
    if(started||!document.querySelector)return;
    started=true;
    try{
      const builtin=JSON.parse(node('builtin-art')?.textContent||'{}');
      if(typeof builtin?.edition==='string'&&/^[a-z0-9]{1,30}$/.test(builtin.edition))edition=builtin.edition;
      data=read(builtin?.cards);
    }catch{}
    document.addEventListener('change',e=>{
      if(!['skin-files','skin-folder','skin-single','skin-zip'].includes(e.target.id))return;
      const files=Array.from(e.target.files||[]);
      e.target.value='';
      importFiles(files,e.target.id);
    });
    document.addEventListener('click',e=>{
      const button=e.target.closest?.('button[data-skin-action]');
      if(!button||button.disabled||pending)return;
      const key=button.dataset.skinAction;
      if(Object.hasOwn(themes,key)&&key!==data.theme){
        data.theme=key;start('正在保存卡牌样式…');commit('已换用'+themes[key]+'卡面与牌背。');
      }
      if(['pick','folder','single','zip'].includes(key))node('skin-'+(key==='pick'?'files':key))?.click();
      if(key==='remove'){
        const [type,id]=chosen();
        if(!data[type][id]){message='此项已使用默认设置。';update();return}
        delete data[type][id];start('正在保存…');commit('已恢复此项。');
      }
      if(key==='prev'||key==='next'){page+=key==='next'?1:-1;refresh()}
      if(key==='export')CustomArt.download();
      if(key==='reset'){
        data=empty(data.theme);start('正在恢复默认卡面…');
        commit('已恢复默认卡面。');
      }
    });
    start('正在读取本地卡面…');
    try{
      const saved=await cache();
      if(saved?.face&&saved?.name)data=read(saved);
      message='';
    }catch{message='浏览器未能读取本地卡面，仍可导入图片和导出离线版。'}
    finish();
  }
  return {init,html,refresh,get,payload,busy};
})();
