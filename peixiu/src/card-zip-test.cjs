// 全部在内存合成。使用 Node 的 zlib 产生独立 CRC 和压缩数据。
'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'card-zip.js'),'utf8');
const CardZip=new Function(source+'\nreturn CardZip')();
function archive(entries){
  const local=[],central=[];
  let size=0;
  for(const {name='001.jpg',method=0,flags=2048,body='fake-image-bytes',descriptor=true} of entries){
    const text=Buffer.from(name),data=Buffer.from(body),crc=z.crc32(data);
    const src=method===8?z.deflateRawSync(data):data;
    const h=Buffer.alloc(30),c=Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(flags,6);h.writeUInt16LE(method,8);
    h.writeUInt32LE(crc,14);h.writeUInt32LE(src.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(text.length,26);
    c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);h.copy(c,6,4);c.writeUInt32LE(size,42);
    central.push(c,text);local.push(h,text,src);size+=h.length+text.length+src.length;
    if(flags&8){
      const d=Buffer.alloc(descriptor?16:12);
      if(descriptor)d.writeUInt32LE(0x08074b50);
      h.copy(d,d.length-12,14,26);h.fill(0,14,26);
      local.push(d);size+=d.length;
    }
  }
  const end=Buffer.alloc(22),dir=Buffer.concat(central);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);
  end.writeUInt32LE(dir.length,12);end.writeUInt32LE(size,16);
  return Buffer.concat([...local,dir,end]);
}
const read=b=>CardZip.files(new Blob([b]));
async function test(){
  const raw=archive([{name:'目录/顺手牵羊.JPG'},{name:'cards\\001-决斗.png',method:8,flags:2056},
    {name:Buffer.from([0xc9,0xb1,46,119,101,98,112]),flags:0,method:8,body:'a'.repeat(40000)},
    {name:'more/snatch.jpeg',flags:8,descriptor:false},{name:'readme.txt'},{name:'__MACOSX/._001.jpg'}]);
  const result=await read(raw);
  assert.deepEqual(result.map(x=>x.name),['顺手牵羊.JPG','001-决斗.png','杀.webp','snatch.jpeg']);
  assert.deepEqual(result.map(x=>x.type),['image/jpeg','image/png','image/webp','image/jpeg']);
  assert.equal(await result[1].text(),'fake-image-bytes');
  assert.equal(await result[2].text(),'a'.repeat(40000));
  assert.deepEqual(await read(archive([])),[]);
  console.log('PASS 内存 ZIP，Store、Deflate、有无签名的数据描述符、UTF-8、GBK、多级目录和非图片过滤');
  let checks=0;
  async function reject(buf){
    await assert.rejects(read(buf),e=>/[\u3400-\u9fff]/.test(e.message));checks++;
  }
  for(const name of ['../001.jpg','cards\\..\\001.jpg','/image.jpg','C:\\x.jpg','..\\x.txt','aa\x00/b.png']){
    await reject(archive([{name}]));
  }
  for(const entry of [{flags:1},{method:12},{name:Buffer.from([255])}])await reject(archive([entry]));
  await reject(raw.subarray(0,-1));
  await reject(archive(Array(513).fill({})));
  await reject(archive(Array(1025).fill({name:'x.txt'})));
  for(const corrupt of [
    (b,d)=>b.writeUInt32LE(16777217,d+24),
    (b,d)=>b.writeUInt32LE(0xffffffff,d+42),
    (b,d)=>b.writeUInt32LE(0xa0000000,d+38),
    (b,d)=>{b.writeUInt32LE(1,14);b.writeUInt32LE(1,d+16)},
    (b,d)=>{b.writeUInt32LE(2,22);b.writeUInt32LE(2,d+24)},
    (b,d)=>{b.writeUInt32LE(40,22);b.writeUInt32LE(40,d+24)},
    b=>{b[30]^=1},
    b=>{b[38]^=255}
  ]){
    const b=archive([{method:8}]);corrupt(b,b.readUInt32LE(b.length-6));await reject(b);
  }
  await assert.rejects(CardZip.files({size:97*1024*1024}),/96 MB/);checks++;
  console.log('PASS',checks,'项异常路径、加密、编码、损坏、CRC、长度和资源上限检查');
}
module.exports={archive};
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1});
