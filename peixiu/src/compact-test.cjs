// node peixiu/src/compact-test.cjs
// 对照交接路线，独立枚举简图的状态图，再反向计算所有位置到终局的最小步数。
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8').replace(/^\uFEFF/,'');
const code=['terrain.js','compact.js','junzheng.js','duel.js'].map(read).join('\n');
const {Terrain:T,Duel:D,Junzheng:J}=vm.runInNewContext(code+'\n;({Terrain,Duel,Junzheng})');
const direction={'♦':'U','♥':'L','♣':'D','♠':'R'};
const convert=s=>[...s].map(c=>direction[c]).join('');
const refs=new Map();
for(const row of read('../../data/peixiu/十六州路线.csv').trim().split(/\r?\n/).slice(1)){
 const [name,suits,,,steps,count,alt]=row.split(',');
 refs.set(name,{route:convert(suits),len:Number(steps),draw:Number(count),alt:convert(alt)})
}
assert.equal(refs.size,16);
assert.equal(T.compact.length,16);
assert.equal(new Set(T.compact.map(m=>m.name)).size,16);
function run(m,route,pos=m.start,mask=0){
 let s={pos,mask},draw=0;
 for(const d of route){
  assert.notEqual(s.mask,15,m.name+' 路线存在多余步骤');
  s=T.step(m,s.pos,s.mask,d);
  assert.ok(s.path.length>0,m.name+' 路线中有空步');
  for(const i of s.taken)if(m.cities[i].type==='draw')draw+=m.cities[i].n
 }
 assert.equal(s.mask,15,m.name+' 未完成');
 return draw
}
let states=0,edges=0,alternates=0,cityCount=0;
for(const [index,m] of T.compact.entries()){
 const {name,start,tiles,cities}=m,classic=T.maps[index],ref=refs.get(name);
 const snapshot=JSON.stringify(m);
 assert.equal(name,classic.name);assert.ok(ref);
 assert.equal(m.w,5);assert.equal(m.h,5);
 assert.ok(tiles.length>=10&&tiles.length<=14);
 assert.ok(tiles.every(p=>Number.isInteger(p)&&p>=0&&p<25));
 assert.equal(new Set(tiles).size,tiles.length);assert.ok(tiles.includes(start));
 assert.equal(cities.length,4);cityCount+=cities.length;
 assert.equal(new Set(cities.map(c=>c.pos)).size,4);
 assert.equal(new Set(cities.map(c=>c.name)).size,4);
 for(const [i,c] of cities.entries()){
  assert.ok(tiles.includes(c.pos)&&c.pos!==start);
  assert.ok(['draw','heal','shift'].includes(c.type)&&[1,2].includes(c.n));
  assert.ok(c.type==='shift'?/^[ULDR]$/.test(c.dir):!('dir' in c));
  const original=classic.cities.findIndex(a=>a.name===c.name);
  assert.ok(original>=0);
  assert.deepEqual(D.keys(index,i,true),D.keys(index,original,false))
 }
 const route=T.solve(m);
 assert.equal(route,ref.route,name+' 主路线');
 assert.equal(route.length,ref.len);
 assert.equal(run(m,route),ref.draw);
 if(ref.alt){assert.equal(run(m,ref.alt),ref.draw);alternates++}
 if(name==='梁州')assert.equal(m.start,12);
 if(name==='益州'){
  assert.ok(m.tiles.includes(24));
  assert.equal(T.solve(m,24),'LULDR');assert.equal(run(m,'LULDR',24),ref.draw);alternates++
 }
 const graph=new Map(),seen=new Set([start]),finals=[];
 function get(pos,mask){
  const id=pos+25*mask;
  if(!graph.has(id))graph.set(id,{pos,mask,parents:[],distance:Infinity});
  return graph.get(id)
 }
 get(start,0);
 for(const cur of graph.values()){
  if(cur.mask===15){cur.distance=0;finals.push(cur);continue}
  for(const d of 'ULDR'){
   const out=T.step(m,cur.pos,cur.mask,d);
   let p=cur.pos,bits=cur.mask;
   const taken=[];
   for(const q of out.path){
    assert.ok(tiles.includes(q));
    assert.equal(Math.abs(p%5-q%5)+Math.abs(Math.floor(p/5)-Math.floor(q/5)),1);
    seen.add(q);p=q;
    const i=cities.findIndex(c=>c.pos===q);
    if(i>=0&&!(bits&(1<<i))){bits|=1<<i;taken.push(i)}
   }
   assert.equal(p,out.pos);assert.equal(bits,out.mask);assert.deepEqual(Array.from(out.taken),taken);
   get(p,bits).parents.push(cur);edges++
  }
 }
 assert.equal(seen.size,tiles.length,name+' 道路不可达');
 for(const last of finals)for(const prev of last.parents){
  if(prev.distance===Infinity){prev.distance=last.distance+1;finals.push(prev)}
 }
 assert.equal(finals.length,graph.size,name+' 存在死局');
 for(const s of graph.values()){
  const path=T.solve(m,s.pos,s.mask);
  assert.equal(typeof path,'string');assert.equal(path.length,s.distance);
  run(m,path,s.pos,s.mask)
 }
 states+=graph.size;assert.equal(JSON.stringify(m),snapshot);
 console.log(name,route,tiles.length+' 格',ref.draw+' 张',graph.size+' 个状态')
}
for(const seed of [31,2524,2026]){
 const options={seed,start:0,demo:true};
 const classic=D.create(options),small=D.create({...options,compact:true});
 assert.equal(D.map(small),T.compact[0]);
 assert.equal(D.map(classic),T.maps[0]);
 classic.hp[0]=small.hp[0]=3;
 const opening=small.hand[0].slice(0,4);
 assert.equal(opening.map(c=>c.s).join(''),'LRUD');
 const route=Array.from('ULDR',s=>opening.find(c=>c.s===s));
 for(const [i,c] of route.entries()){
  for(const g of [small,classic]){D.act(g,'confirm',[c.id]);assert.ok(J.valid(g));assert.equal(g.phase,'play')}
  for(const key of ['hp','pile','bin','hand','table','pool','slash','steps','finished','cities']){
   assert.deepEqual(small[key],classic[key],'并州教学差异 '+key)
  }
  if(i===2)assert.equal(small.trail.join(','),'1,6,11,16,21,16,11')
 }
 assert.equal(small.finished,1);assert.equal(small.cities,4);assert.equal(small.hp[0],4);
 assert.equal(small.steps,4);assert.equal(small.swapped,false);
 assert.equal(D.map(small),T.compact[small.m]);assert.equal(small.mask,0)
}
console.log('PASS 简图主路线、备用路线、摸牌收益、可达性、最短解、同城技能和并州教学',
 {maps:T.compact.length,cityCount,alternates,states,edges});
