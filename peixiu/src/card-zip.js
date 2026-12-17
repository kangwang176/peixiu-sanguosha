/* 仅在内存中读取普通 ZIP。先核对中央目录、本地记录、路径和上限，再按条目解压。 */
const CardZip=(()=>{
  'use strict';
  const MB=1024*1024,broken='ZIP 目录或数据不完整。';
  const check=(ok,message=broken)=>{if(!ok)throw Error(message)};
  const table=Uint32Array.from({length:256},(_,i)=>{
    for(let k=0;k<8;k++)i=(i>>>1)^((i&1)?0xedb88320:0);
    return i;
  });
  function crc32(bytes){
    let v=0xffffffff;
    for(const b of bytes)v=(v>>>8)^table[(v^b)&255];
    return (v^0xffffffff)>>>0;
  }
  function decode(raw,utf){
    // 无 UTF-8 标志时，部分 GBK 牌名（如“杀”）恰好也是有效的 UTF-8 字节。
    let fallback='';
    for(const name of utf?['utf-8']:['utf-8','gbk']){
      try{
        const text=new TextDecoder(name,{fatal:true}).decode(raw);
        if(utf||/^[\x00-\x7f]+$/.test(text)||/[\u3400-\u9fff]/.test(text.split(/[\\/]/).at(-1)))return text;
        fallback||=text;
      }catch{}
    }
    if(fallback)return fallback;
    throw Error('ZIP 文件名编码不支持，请使用 UTF-8。');
  }
  async function inflate(src,size){
    let stream;
    try{stream=new DecompressionStream('deflate-raw')}
    catch{throw Error('浏览器不支持此压缩方式，请解压后选择文件夹。')}
    const reader=new Blob([src]).stream().pipeThrough(stream).getReader();
    const result=new Uint8Array(size);
    let n=0;
    try{
      while(true){
        const {value,done}=await reader.read();
        if(done)break;
        if(n+value.length>size){await reader.cancel();throw Error()}
        result.set(value,n);n+=value.length;
      }
    }catch{throw Error('ZIP 解压失败，请检查压缩包。')}
    finally{reader.releaseLock()}
    check(n===size);
    return result;
  }
  async function files(file){
    check(file&&file.size>=22&&file.size<=96*MB,'请选择有效的 ZIP，大小不超过 96 MB。');
    let bytes;
    try{bytes=new Uint8Array(await file.arrayBuffer())}catch{throw Error('无法读取所选 ZIP。')}
    check(bytes.length===file.size);
    const view=new DataView(bytes.buffer);
    const u16=p=>view.getUint16(p,true),u32=p=>view.getUint32(p,true);
    let end=bytes.length-22;
    const floor=Math.max(0,end-65535);
    while(end>=floor&&(u32(end)!==0x06054b50||end+22+u16(end+20)!==bytes.length))end--;
    check(end>=floor,'找不到 ZIP 目录，请检查文件。');
    const count=u16(end+10),central=u32(end+16);
    check(!u16(end+4)&&!u16(end+6)&&u16(end+8)===count&&count!==65535&&central!==0xffffffff,
      '不支持分卷或 ZIP64 压缩包。');
    check(count<=1024,'ZIP 条目过多，请拆为每包不超过 1024 项。');
    check(central+u32(end+12)===end);
    const ranges=[],images=[];
    let p=central,total=0;
    for(let i=0;i<count;i++){
      check(p+46<=end&&u32(p)===0x02014b50);
      const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),length=u32(p+20),size=u32(p+24);
      const n=u16(p+28),offset=u32(p+42),next=p+46+n+u16(p+30)+u16(p+32);
      check(n>0&&n<=2048&&next<=end&&!u16(p+34));
      check(!(flags&0x2041)&&method!==99,'不支持加密 ZIP，请先解除加密。');
      check(!(flags&~0x80e)&&(method===0||method===8),'仅支持存储或 Deflate 压缩的 ZIP。');
      check((u32(p+38)>>>28)!==10,'ZIP 中不能含符号链接。');
      total+=size;
      check(size<=16*MB&&total<=192*MB,'ZIP 解压后每项最多 16 MB，合计最多 192 MB。');
      check(method!==0||length===size);
      const raw=bytes.subarray(p+46,p+46+n);
      const path=decode(raw,flags&2048).replace(/\\/g,'/');
      const parts=path.split('/'),name=parts.at(-1);
      check(path&&!path.startsWith('/')&&!/[:\x00-\x1f\x7f]/.test(path)&&!parts.some(x=>x.trim()==='..'),
        'ZIP 含不安全路径，请重新打包。');
      check(offset+30<=central&&u32(offset)===0x04034b50&&u16(offset+6)===flags&&u16(offset+8)===method);
      const start=offset+30+n+u16(offset+28);
      let stop=start+length;
      check(stop<=central&&u16(offset+26)===n&&raw.every((b,j)=>bytes[offset+30+j]===b));
      const matches=q=>u32(q)===crc&&u32(q+4)===length&&u32(q+8)===size;
      if(flags&8){
        check(stop+12<=central);
        if(u32(stop)===0x08074b50&&!matches(stop))stop+=4;
        check(stop+12<=central&&matches(stop));
        stop+=12;
        check([crc,length,size].every((v,j)=>!u32(offset+14+j*4)||u32(offset+14+j*4)===v));
      }else check(matches(offset+14));
      ranges.push([offset,stop]);
      const ext=/\.(png|webp|jpe?g)$/i.exec(name)?.[1].toLowerCase();
      if(ext&&!name.startsWith('._')&&!parts.includes('__MACOSX')){
        check(images.length<512,'ZIP 图片超过 512 张，请分批导入。');
        images.push({name,start,length,size,crc,method,type:'image/'+(ext==='jpg'?'jpeg':ext)});
      }
      p=next;
    }
    check(p===end);
    ranges.sort((a,b)=>a[0]-b[0]);
    check(ranges.every(([a],i)=>!i||ranges[i-1][1]<=a));
    const result=[];
    for(const x of images){
      const src=bytes.subarray(x.start,x.start+x.length);
      const data=x.method===0?src:await inflate(src,x.size);
      check(data.length===x.size&&crc32(data)===x.crc,'ZIP 图片校验失败，请重新打包。');
      result.push(new File([data],x.name,{type:x.type}));
    }
    return result;
  }
  return {files};
})();
