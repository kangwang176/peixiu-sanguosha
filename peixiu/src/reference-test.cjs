// 校验值来自浏览器中公开可见的格号、效果、城市次序、初始提示与逐格重置后的点选结果。
// 对局和推演分开核对。不能默认任意起点都有解，更不能在无解时修改道路。
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const cases=JSON.parse(read('reference-cases.json'));
const code=['terrain.js','compact.js','reference.js','junzheng.js','duel.js'].map(read).join('\n');
const {Terrain:T,Duel:D,Junzheng:J}=vm.runInNewContext(code+'\n;({Terrain,Duel,Junzheng})');
const convert=s=>Array.from(s,c=>'LURD'['♥♦♠♣'.indexOf(c)]).join('');
const kind=c=>c.type==='draw'?'抽牌':c.type==='heal'?'回血':'向'+'左上右下'['LURD'.indexOf(c.dir)];
assert.equal(cases.length,16);assert.equal(T.reference.length,16);
assert.equal(new Set(cases.map(c=>c.name)).size,16);
let taps=0,unreachable=0,states=0,dead=0,options=0;
for(const [idx,ref] of cases.entries()){
 const i=T.provinceOrder[idx],m=T.reference[i];
 assert.equal(m.name,ref.name);
 assert.equal(m.name,T.maps[i].name);
 assert.equal(m.w,5);assert.equal(m.h,5);assert.equal(m.start+1,ref.start);
 assert.deepEqual(Array.from(m.tiles,p=>p+1),ref.moves,ref.name+' 道路');
 assert.equal(m.cities.length,4);
 const expected=convert(ref.route);
 assert.equal(T.solve(m),expected);assert.equal(T.solve(m,m.start,0,true),expected);
 let s={pos:m.start,mask:0},order=[];
 for(const d of expected){
   s=T.step(m,s.pos,s.mask,d);assert.ok(s.path.length);order.push(...s.taken)
 }
 assert.equal(s.mask,15);
 assert.deepEqual(Array.from(m.cities,(c,j)=>[c.pos+1,c.name,kind(c)+c.n,1+order.indexOf(j)]),ref.cells,ref.name+' 城市与顺序');
 for(const [j,c] of m.cities.entries())assert.equal(D.keys(i,j,true,true).name,c.name);
 assert.deepEqual(ref.taps.map(([id])=>id),ref.moves);
 for(const [id,prediction] of ref.taps){
   const pos=id-1,slot=m.cities.findIndex(c=>c.pos===pos),mask=slot<0?0:1<<slot;
   const route=T.solve(m,pos,mask,true);
   assert.equal(route,prediction||null,ref.name+' 重置并点选第 '+id+' 格');
   taps++;if(route===null)unreachable++;
 }
 // 反向枚举每种对局情况到完成状态的可行性和最短距离。
 const graph=new Map(),q=[];
 function add(pos,mask){
   const k=mask*25+pos;
   if(!graph.has(k)){
    const state={pos,mask,before:[],cost:Infinity};graph.set(k,state);
    if(mask===15){state.cost=0;q.push(state)}
   }
   return graph.get(k)
 }
 add(m.start,0);
 for(const a of graph.values()){
  if(a.mask===15)continue;
  for(const dir of 'LURD'){
   const n=T.step(m,a.pos,a.mask,dir);options++;
   let at=a.pos;
   for(const p of n.path){
     assert(m.tiles.includes(p));
     assert.equal(Math.abs(at%5-p%5)+Math.abs(Math.floor(at/5)-Math.floor(p/5)),1);
     at=p
   }
   assert.equal(at,n.pos);
   add(n.pos,n.mask).before.push(a)
  }
 }
 for(const a of q)for(const prev of a.before)if(prev.cost===Infinity){prev.cost=a.cost+1;q.push(prev)}
 for(const a of graph.values()){
   const r=T.solve(m,a.pos,a.mask);
   assert.equal(r?.length??Infinity,a.cost,ref.name+' 第 '+(a.pos+1)+' 格');
   if(r===null)dead++;
   else {
     let x=a;
     for(const d of r)x=T.step(m,x.pos,x.mask,d);
     assert.equal(x.mask,15)
   }
   states++
 }
 console.log(m.name,'起点',ref.start,'可走',ref.moves.length,ref.route,ref.cells.map(c=>c[1]+c[2]).join('、'));
}
const g=D.create({seed:2524,reference:true,demo:true});
const initial=g.hand[0].slice(0,4);
assert.equal(g.pos+1,24);
const route=Array.from('ULDR',s=>initial.find(c=>c.s===s));
for(const [j,c] of route.entries()){
 const n=T.step(D.map(g),g.pos,g.mask,c.s);
 assert.equal(n.pos+1,[14,12,17,20][j]);
 if(!j)assert.equal(n.path.map(x=>x+1).join(','),'19,14,9,4,9,14');
 D.act(g,'confirm',[c.id]);assert(J.valid(g));assert.equal(g.cities,j+1);
 if(j<3)assert.equal(g.pos,n.pos);
 assert.equal(g.pool.at(j+1).name,['雁门','九原','祁县','武乡'][j])
}
assert.equal(g.finished,1);assert.equal(D.map(g),T.reference[g.m]);
assert.equal(taps,193);
console.log('PASS 400 格、64 城、16 条起始路线、并州四步与换州，点选和对局状态核验',{taps,unreachable,states,dead,options});
