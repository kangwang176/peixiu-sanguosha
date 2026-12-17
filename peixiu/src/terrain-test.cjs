// node terrain-test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {maps,step,solve} = vm.runInNewContext(
  fs.readFileSync(require('node:path').join(__dirname,'terrain.js'),'utf8')+'\nTerrain;'
);
assert.equal(maps.length,16);
assert.equal(new Set(maps.map(m=>m.name)).size,16);
let states=0,edges=0,cityCount=0;
const manhattan=(a,b)=>Math.abs(a%7-b%7)+Math.abs(Math.floor(a/7)-Math.floor(b/7));
const key=(pos,mask)=>mask*35+pos;
for(const map of maps){
  const {name,w,h,tiles,start,cities}=map;
  const before=JSON.stringify(map);
  assert.equal(w,7);
  assert.equal(h,5);
  assert.ok(tiles.length>=25&&tiles.length<=35);
  assert.ok(tiles.every(t=>Number.isInteger(t)&&t>=0&&t<35));
  assert.equal(tiles.length,new Set(tiles).size);
  assert.ok(tiles.includes(start));
  assert.ok(cities.length>=4&&cities.length<=6);
  assert.equal(new Set(cities.map(c=>c.name)).size,cities.length);
  assert.equal(new Set(cities.map(c=>c.pos)).size,cities.length);
  assert.equal(new Set(cities.map(c=>c.type)).size,3);
  assert.ok(cities.every(c=>tiles.includes(c.pos)&&c.pos!==start&&['draw','heal','shift'].includes(c.type)&&[1,2].includes(c.n)&&(c.type==='shift'?/^[ULDR]$/.test(c.dir):!('dir' in c))));
  cityCount+=cities.length;
  const target=(1<<cities.length)-1;
  const route=solve(map,start,0);
  assert.ok(route&&route.length>=4&&route.length<=8);
  assert.equal(cities[step(map,start,0,route[0]).taken[0]].type,'draw');
  if(name==='并州'){
    assert.equal(route,'ULDR');
    assert.equal(step(map,0,1,'D').path.join(','),'7,14,21,28,21,14');
  }
  // 独立构图，再由所有终点沿反向边计算每个状态到终点的最少步数。
  const graph=new Map(),finished=[],visited=new Set([start]);
  function ensure(pos,mask){
    const id=key(pos,mask);
    if(!graph.has(id))graph.set(id,{pos,mask,rev:[],distance:Infinity});
    return graph.get(id);
  }
  ensure(start,0);
  for(const state of graph.values()){
    if(state.mask===target){state.distance=0;finished.push(state);continue}
    for(const dir of 'ULDR'){
      const nxt=step(map,state.pos,state.mask,dir);
      let cursor=state.pos,bits=state.mask;
      const expected=[];
      for(const p of nxt.path){
        assert.ok(tiles.includes(p));
        assert.equal(manhattan(p,cursor),1);
        cursor=p;
        visited.add(p);
        const i=cities.findIndex(c=>c.pos===p);
        if(i>=0&&!(bits&(1<<i))){expected.push(i);bits|=(1<<i)}
      }
      assert.equal(nxt.pos,cursor);
      assert.equal(nxt.mask,bits);
      assert.equal(nxt.taken.join(','),expected.join(','));
      ensure(nxt.pos,nxt.mask).rev.push(state);
      edges++;
    }
  }
  assert.equal(visited.size,tiles.length);
  for(const next of finished){
    for(const state of next.rev){
      if(state.distance!==Infinity)continue;
      state.distance=next.distance+1;
      finished.push(state);
    }
  }
  assert.equal(finished.length,graph.size,name+' 有死局');
  for(const state of graph.values()){
    const path=solve(map,state.pos,state.mask);
    assert.equal(typeof path,'string');
    assert.equal(path.length,state.distance);
    let cur=state;
    for(const dir of path)cur=step(map,cur.pos,cur.mask,dir);
    assert.equal(cur.mask,target);
  }
  assert.equal(JSON.stringify(map),before);
  states+=graph.size;
  console.log(name,route,graph.size);
}
const chain={w:3,h:3,tiles:[0,1,2,3,4,5,6,7,8],start:0,
  cities:[{pos:1,type:'shift',dir:'D',n:2},{pos:5,type:'shift',dir:'L',n:2},{pos:6,type:'draw',n:1}]};
const end=step(chain,0,0,'R');
assert.equal(end.path.join(','),'1,2,5,8,7,6');
assert.equal(end.taken.join(','),'0,1,2');
assert.equal(solve(chain,0,0),'R');
assert.equal(solve({...chain,tiles:[0,1,2]},0,0),null);
console.log('PASS', {maps:maps.length, cityCount, states, edges});
