// node art-test.cjs [构建后的 HTML 路径]
// Node.js DOM 替身测试。模拟画布、图片解码、下载和本地存储，不验证真实浏览器排版或像素。
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n?/g,'\n');
const mod=read(path.join(__dirname,'skin-catalog.js'))+'\n'+read(path.join(__dirname,'custom-art.js'));
const live='FAKE_CURRENT_HAND_AND_BATTLE_LOG';
const save='FAKE_PRIVATE_SAVE_NOT_FOR_EXPORT';
const png='data:image/png;base64,iVBORw0KGgo=';
const out='data:image/webp;base64,UklGRgAAAABXRUJQ';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const scripts=html=>[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const program=html=>scripts(html).find(m=>!m[1].includes('application/'));
let main={id:'game-script',textContent:mod+'\nCustomArt.init();'};
if(process.argv[2]){
  const html=read(process.argv[2]),script=program(html);
  const bundled=html.includes('data-channel="release"')?mod.replace("'dc-beta-river-atlas-portraits-v2:","'river-atlas-portraits-v2:"):mod;
  assert(script?.[2].includes(bundled.trim()),'构建文件没有包含同目录的最新立绘模块');
  main={id:script[1].includes('game-script')?'game-script':'',textContent:script[2]};
}
function fixture(builtin={},storage={},script=main,blocked=false){
  const flags={},css={},status={},events={},urls=new Map();
  let picked='',downloaded,created=0;
  const presets=['default','xingyu'].map(artPreset=>({dataset:{artPreset},setAttribute(k,v){this[k]=v}}));
  const body={
    innerHTML:'<main id="table"></main><dialog id="sheet"></dialog>',
    cloneNode(){return {innerHTML:this.innerHTML,querySelectorAll:()=>[]}},
    appendChild(){}
  };
  const document={
    currentScript:script,title:'离线演练',body,
    head:{querySelectorAll:()=>[{textContent:'main{color:teal}'}]},
    querySelectorAll(s){assert.equal(s,'[data-art-preset]');return presets},
    documentElement:{dataset:{},classList:{toggle:(k,v)=>flags[k]=v},
      style:{setProperty:(k,v)=>css[k]=v,removeProperty:k=>delete css[k]}},
    querySelector(s){
      if(s==='#builtin-art')return {textContent:JSON.stringify(builtin)};
      if(s==='#art-status')return status;
      if(s.startsWith('#art-file-'))return {click(){picked=s}};
      return null;
    },
    addEventListener(k,f){assert(!events[k],'重复注册事件');events[k]=f},
    createElement(tag){
      if(tag==='canvas')return {getContext:()=>({drawImage(){}}),toDataURL:()=>out};
      assert.equal(tag,'a');
      return {click(){downloaded=urls.get(this.href)},remove(){}};
    }
  };
  const context=vm.createContext({
    document,window:{},Blob,URL:{
      createObjectURL(blob){const k='blob:local-'+(++created);urls.set(k,blob);return k},
      revokeObjectURL:k=>urls.delete(k)
    },
    setTimeout:f=>f(),
    localStorage:{
      getItem(k){if(blocked)throw Error('不可用');return storage[k]??null},
      setItem(k,x){if(blocked)throw Error('不可用');storage[k]=x}
    },
    Image:class{set src(v){
      assert(urls.has(v));this.naturalWidth=768;this.naturalHeight=1024;this.onload()
    }}
  });
  // 只执行被测模块。传入成品时保留整个内联程序并校验其导出语法。
  const api=vm.runInContext(mod+'\nCustomArt;',context);
  api.init();api.init();api.refresh();
  assert(api.html().includes('data-art="export"'));
  body.innerHTML='<main>'+live+'</main>';
  return {
    flags,css,status,storage,selected:()=>picked,
    click(art,k){events.click({target:{closest:s=>s==='button[data-art]'?{dataset:{art,for:k}}:null}})},
    selectPreset(i){events.click({target:{closest:s=>s==='button[data-art-preset]'?presets[i]:null}})},
    pressed:()=>presets.map(el=>el['aria-pressed']),
    load(k,bytes){
      const file=new Blob([Uint8Array.from(bytes)]);file.name='PRIVATE_FILE_NAME.jpg';
      const target={dataset:{portrait:k},value:file.name,files:[file]};
      events.change({target});assert.equal(target.value,'');
    },
    async export(){
      downloaded=null;this.click('export');
      assert(downloaded?.type.startsWith('text/html'),'导出文件缺失');
      const text=await downloaded.text();
      for(const s of [live,save,'PRIVATE_FILE_NAME.jpg'])assert(!text.includes(s),'导出泄露了临时信息');
      assert(text.includes('<main id="table"></main>'));
      assert(!/(?:src|href)=["']https?:/i.test(text));
      const all=scripts(text);assert.equal(all.length,2);
      const data=JSON.parse(all.find(m=>m[1].includes('builtin-art'))[2]);
      assert(Object.keys(data).every(k=>['me','bot','edition'].includes(k))&&data.edition);
      const js=program(text)[2];assert.equal(js,script.textContent);new vm.Script(js);
      assert.equal(urls.size,0,'临时 URL 未被释放');
      return {data,script:{id:script.id,textContent:js}};
    }
  };
}
(async()=>{
  const a=fixture({me:png,bot:'data:image/svg+xml;base64,AAAA'},{battle:save});
  const gallery=fixture();
  assert.deepEqual(gallery.pressed(),['true','false']);
  gallery.selectPreset(1);assert.deepEqual(gallery.pressed(),['false','true']);
  gallery.selectPreset(0);assert.deepEqual(gallery.pressed(),['true','false']);
  assert.deepEqual(a.pressed(),['false','false']);
  assert(a.flags['custom-me']);assert(!a.flags['custom-bot']);
  a.click('select','bot');assert.equal(a.selected(),'#art-file-bot');
  a.load('bot',[255,216,255,219]);await tick();
  assert(a.flags['custom-bot']);assert(a.css['--portrait-bot'].includes(out));
  a.load('bot',Buffer.from('<svg/>'));await tick();
  assert(a.status.textContent.includes('PNG'));assert(a.css['--portrait-bot'].includes(out));
  const both=await a.export();assert.equal(both.data.me,png);assert.equal(both.data.bot,out);
  const b=fixture(both.data,{},both.script);
  assert(b.flags['custom-bot']&&b.flags['custom-me']);
  b.click('reset','me');assert(!b.flags['custom-me']&&b.flags['custom-bot']);
  const only=await b.export();assert(!('me' in only.data));assert.equal(only.data.bot,out);
  const c=fixture(both.data,b.storage,both.script);
  assert(!c.flags['custom-me']&&c.flags['custom-bot'],'重置应优先于内嵌图');
  c.load('me',[137,80,78,71,13,10,26,10]);c.click('reset','me');await tick();
  assert(!c.flags['custom-me'],'异步导入覆盖了重置');
  const d=fixture(only.data,{},only.script,true);
  d.load('me',Buffer.from('RIFF0000WEBP'));await tick();
  assert(d.status.textContent.includes('未能保存'));
  assert.equal((await d.export()).data.me,out,'存储不可用时仍应允许导出');
  console.log('PASS 立绘 DOM 替身测试：双角色、格式限制、独立重置、缓存、导出重读、无对局状态、存储不可用。');
  if(process.argv[2])console.log('PASS 成品内联脚本与导出脚本一致且可编译。');
})().catch(e=>{console.error(e);process.exitCode=1});

