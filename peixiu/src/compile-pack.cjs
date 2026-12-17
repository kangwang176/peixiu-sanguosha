// 将固定版 FreeKill 的 Lua 声明编译成无依赖的离线牌包。仅解析约定字段，不运行 Lua。
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/^\uFEFF/,'');
const data=f=>read('../../data/cards/'+f);
const suit={Spade:'♠',Heart:'♥',Club:'♣',Diamond:'♦'};
const kinds={TypeBasic:'基本',TypeTrick:'锦囊',SubtypeDelayedTrick:'延时',SubtypeWeapon:'武器',
  SubtypeArmor:'防具',SubtypeOffensiveRide:'进攻马',SubtypeDefensiveRide:'防御马'};
function parse(root){
  const specs={},entries=[];
  for(const pack of ['standard_cards','maneuvering']){
    const lua=read(root+pack+'/pkg/init.lua');
    assert.equal(lua.match(/Package:new\("(\w+)"/)[1],pack);
    for(const [,key,block] of lua.matchAll(/local\s+(\w+)\s*=\s*fk\.CreateCard\s*\{([\s\S]*?)\r?\n\}/g)){
      assert.equal(block.match(/\bname\s*=\s*"(\w+)"/)[1],key);
      const type=block.match(/\bsub_type\s*=\s*Card\.(\w+)/)?.[1]||block.match(/\btype\s*=\s*Card\.(\w+)/)[1];
      const kind=kinds[type],range=Number(block.match(/attack_range\s*=\s*(\d+)/)?.[1]||0);
      assert(kind && !specs[key] && (kind==='武器')===!!range,key);
      specs[key]={key,kind,trueName:key.split('__').at(-1),range,
        nature:block.match(/damage_type\s*=\s*fk\.(\w+)/)?.[1]||'',
        passive:/is_passive\s*=\s*true/.test(block),multi:/multiple_targets\s*=\s*true/.test(block)};
    }
    for(const [,key,s,n] of lua.matchAll(/^extension:addCardSpec\("(\w+)",\s*Card\.(\w+),\s*(\d+)\)/gm)){
      assert(specs[key]&&suit[s],key);
      entries.push({pack,key,suit:suit[s],rank:Number(n)});
    }
    assert.equal(entries.filter(c=>c.pack===pack).length,pack==='standard_cards'?108:52);
  }
  const view=read(root+'standard_cards/pkg/skills/spear.lua');
  const spear={skill:view.match(/attached_equip\s*=\s*"(\w+)"/)[1],
    as:view.match(/Fk:cloneCard\("(\w+)"\)/)[1],cost:Number(view.match(/min_num\s*=\s*(\d+)/)[1])};
  assert.equal(Number(view.match(/max_num\s*=\s*(\d+)/)[1]),spear.cost);
  assert.match(view,/c:addSubcards\(cards\)/);
  assert.deepEqual(spear,{skill:'spear',as:'slash',cost:2});
  return {specs,entries,spear};
}
function compile(){
  const fk=parse('vendor/FreeKill/packages/');
  assert.deepEqual(fk,parse('vendor/freekill-core/'),'FreeKill 与交接所用核心仓库的声明不一致');
  const names=JSON.parse(data('freekill-160.json')),ol=JSON.parse(data('ol-160.json'));
  const specs={},available=new Map(),rows=[];
  const key=(pack,suit,rank,name)=>[pack,suit,rank,name].join('|');
  assert.equal(names.length,fk.entries.length);
  fk.entries.forEach((item,i)=>{
    const {name,row,...entry}=names[i];
    assert.deepEqual(item,entry,'上游第 '+(i+1)+' 张与采集记录不符');
    assert.equal(row,i+1);
    assert(!specs[name]||specs[name].key===item.key);
    specs[name]=fk.specs[item.key];
    const id=key(item.pack,item.suit,item.rank,name);
    if(!available.has(id))available.set(id,[]);
    available.get(id).push({row,...item});
  });
  assert.equal(Object.keys(specs).length,43);
  // OL 单独标 EX，牌面相同的记录逐张出队，禁止去重。CSV 只确定原游戏的稳定 ID 顺序。
  const olIds=ol.map(c=>key(c.pack,c.suit,c.rank,c.name)).sort();
  const entries=data('Junzheng-160.csv').trim().split(/\r?\n/).slice(1);
  const ref=entries.map(line=>{
    const [num,pack,suit,rank,t,kind]=line.split(',');
    const sym={黑桃:'♠',红桃:'♥',梅花:'♣',方块:'♦'}[suit],n=({A:1,J:11,Q:12,K:13})[rank]||Number(rank);
    const item=available.get(key(pack==='军争'?'maneuvering':'standard_cards',sym,n,t))?.shift();
    assert(item && specs[t].kind===kind && Number(num)===rows.length+1,line);
    rows.push([item.row,pack,t,{'♠':'R','♥':'L','♣':'D','♦':'U'}[item.suit],item.rank]);
    return key(pack,sym,n,t);
  });
  assert.deepEqual(ref.sort(),olIds,'OL 基准不匹配');
  assert([...available.values()].every(x=>!x.length)&&rows.length===160);
  const src=read('pack-runtime.js');
  return src.replace('/*PACK*/null',()=>JSON.stringify({specs,rows,spear:fk.spear},null,0));
}
function generate(){
  const js=compile(),file=path.join(__dirname,'junzheng.js');
  if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==js)fs.writeFileSync(file,js);
  console.log('PASS FreeKill v0.5.25 → 43 种定义、108 + 52 张实体与丈八转化，已与核心仓库和 OL 逐张核对');
}
if(require.main===module)generate();
module.exports={compile,generate};
