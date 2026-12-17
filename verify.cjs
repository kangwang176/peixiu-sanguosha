// 在解压目录执行 node verify.cjs。仅读取本地文件，无网络请求。
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const fs = require('node:fs');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8').replace(/^\uFEFF/,'');
const load = file => JSON.parse(read(file));
const ref = load('data/cards/ol-160.json');
const fk = load('data/cards/freekill-160.json');
const game = vm.runInNewContext(read('peixiu/src/junzheng.js')+'\n;Junzheng.cards', {}, {timeout:2000});
const suit = {U:'♦',L:'♥',D:'♣',R:'♠',方块:'♦',红桃:'♥',梅花:'♣',黑桃:'♠'};
const rank = r => ({A:1,J:11,Q:12,K:13})[r]||Number(r);
const pack=p=>({standard_cards:'标准',maneuvering:'军争',EX:'标准'})[p]||p;
const norm=rows=>Array.from(rows,c=>[pack(c.pack),c.suit,c.rank,c.name].join('|')).sort();
const strict=rows=>Array.from(rows,c=>[c.pack,c.suit,c.rank,c.name].join('|')).sort();
const impl=Array.from(game,c=>({name:c.t,suit:suit[c.s],rank:rank(c.r),pack:c.pack}));
const csv=f=>read(f).trim().split(/\r?\n/).slice(1).map(x=>{
  const [id,p,s,r,t]=x.split(',');
  return {name:t,suit:suit[s],rank:rank(r),pack:p}
});
assert.equal(ref.length,160);
assert.equal(new Set(game.map(c=>c.id)).size,160);
assert.deepEqual(norm(fk),norm(ref),'FreeKill 与 OL 的分包、花色、点数、牌名或份数有差异');
assert.deepEqual(strict(impl),strict(ref),'源码与 OL 不符');
for(const f of ['data/cards/Junzheng-160.csv','peixiu/Junzheng-160.csv']){
  assert.deepEqual(strict(csv(f)),strict(ref),f);
}
for(const t of ['木牛流马','探路','银月枪'])assert.equal(impl.filter(c=>c.name===t).length,0,t);
assert.deepEqual(impl.filter(c=>c.suit==='♦'&&c.rank===5).map(c=>c.name).sort(),['闪','贯石斧','火杀'].sort());
assert.deepEqual(['标准','EX','军争'].map(p=>impl.filter(c=>c.pack===p).length),[104,4,52]);
assert.deepEqual(Array.from('♠♥♣♦',s=>impl.filter(c=>c.suit===s).length),[40,40,40,40]);
assert.equal(new Set(impl.map(c=>c.name)).size,43);
assert.equal(new Set(impl.map(c=>c.name+c.suit+c.rank)).size,143);
const hero=load('data/peixiu/裴秀资料.json');
assert.equal(hero.十六州路线.length,16);
assert.equal(Object.keys(hero.技能概括).length,3);
console.log('PASS　OL、FreeKill、源码和两份 CSV 的 160 张牌一致。各花色 40 张，木牛流马 0 张。');
console.log('PASS　裴秀三项技能及十六州参考路线可读。');


// 双向复核上游编译产物，并检查 CSV 的稳定实体编号、类型及列顺序。
const compiled=require('./peixiu/src/compile-pack.cjs').compile();
assert.equal(read('peixiu/src/junzheng.js'),compiled,'请重建 FreeKill 牌包');
const gameRows=Array.from(game,c=>[c.id+1,c.pack,{U:'方块',L:'红桃',D:'梅花',R:'黑桃'}[c.s],c.r,c.t,c.kind].join(','));
for(const f of ['data/cards/Junzheng-160.csv','peixiu/Junzheng-160.csv']){
  assert.deepEqual(read(f).trim().split(/\r?\n/).slice(1),gameRows,f);
}
assert.deepEqual(Array.from(game,c=>c.fkRow).sort((a,b)=>a-b),Array.from({length:160},(_,i)=>i+1));
assert.equal(impl.filter(c=>c.suit==='♦'&&c.rank===11&&c.name==='闪').length,3);
const categories=['基本','锦囊','延时','武器','防具','防御马','进攻马'];
assert.deepEqual(categories.map(type=>game.filter(c=>c.kind===type).length),[85,43,7,12,6,4,3]);
console.log('PASS　FreeKill 两版注册记录、实体 ID 和 CSV 逐行对应，基本 85、锦囊 50、装备 25，♦J 三张闪。');
