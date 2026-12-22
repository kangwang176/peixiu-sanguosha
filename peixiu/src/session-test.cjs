// node peixiu/src/session-test.cjs [局数，默认 1000] [compact|reference]
// 用内存存储运行实际 save / restore。DOM 替身只负责启动，不校验布局。
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const args=process.argv.slice(2),reference=args.includes('reference'),compact=reference||args.includes('compact');
const options=args.filter(x=>x!=='compact'&&x!=='reference');
assert.ok(options.length<=1&&args.length===options.length+Number(compact),'参数应为 [局数] [compact|reference]');
const maps=['terrain.js','compact.js'];
if(reference||fs.existsSync(path.join(__dirname,'reference.js')))maps.push('reference.js');
const files=[...maps,'skin-catalog.js','junzheng.js','duel.js','card-art.js','session.js','ui.js','screen.js','controls.js'];
const store=new Map(),noop=()=>{};
const node=()=>({dataset:{},style:{setProperty:noop},classList:{toggle:noop},
 addEventListener:noop,setAttribute:noop,querySelector:()=>null,showModal:noop,close:noop});
const context={
 storeReset:key=>store.delete(key),
 document:{documentElement:{dataset:{},classList:{contains:()=>false}},addEventListener:noop,getElementById:node},
 window:{addEventListener:noop,location:{hash:''},history:{replaceState:noop}},
 localStorage:{getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)},
 URLSearchParams,CustomArt:{init:noop},setTimeout:noop,clearTimeout:noop
};
const bridge=[
 ';const fallback=D.create({seed:40981233});',
 '({D,Terrain,validSave,phaseName,',
 ' write(state,ids=[]){g=state;resetUI();selected=ids;save();return localStorage.getItem(scriptKey)},',
 ' read(raw,withBackup=false){if(!withBackup)storeReset(previousKey);g=fallback;resetUI();roundHistory=[];localStorage.setItem(scriptKey,raw);restore();return {g,selected,roundHistory}}',
 '})'
].join('\n');
const {D,Terrain,validSave,phaseName,write,read:load}=vm.runInNewContext(files.map(read).join('\n')+'\n'+bridge,context);
const clone=g=>JSON.parse(JSON.stringify(g));
let rejected=0,restores=0;
function restored(g,ids=[]){
 assert.ok(validSave(g),'未承认有效断点 '+g.phase);
 const data=load(write(g,ids));
 assert.ok(JSON.stringify(data.g)===JSON.stringify(g),'读档后牌局变化 '+g.phase+' 局号 '+g.initial);
 assert.deepEqual(Array.from(data.selected),ids,'选牌未恢复 '+g.phase);
 restores++;return data.g
}
function reject(name,g,mutate){
 const bad=clone(g);mutate(bad);
 assert.equal(validSave(bad),false,'损坏状态未被拒绝 '+name);
 const cache=JSON.parse(write(g));cache.g=bad;
 const recovered=load(JSON.stringify(cache)).g;
 assert.notEqual(recovered.initial,bad.initial,'恢复了错误状态 '+name);
 assert.ok(validSave(recovered));rejected++
}
const base=D.create({seed:392,start:0,demo:true});
const cache=JSON.parse(write(base));
for(const raw of [JSON.stringify({...cache,version:3}),JSON.stringify({g:base}),'{"g":']){
 const x=load(raw).g;assert.notEqual(x.initial,base.initial);assert.ok(validSave(x));rejected++
}
reject('104 张旧局',base,g=>g.pile.splice(0,56));
reject('字符串冒充编号',base,g=>{g.pile[0].id='map'});
reject('无地图序列',base,g=>{delete g.order});
reject('伪造编号',base,g=>{g.pile[0].id=160});
reject('跨区重复实体',base,g=>{g.pile[0]=g.hand[0][0]});
reject('改写牌面',base,g=>{g.pile[0].t='探路'});
reject('虚拟牌混入牌堆',base,g=>{g.pile[0].virtual=true});
reject('装备槽错配',base,g=>{g.equip[0].武器=g.hand[0].pop()});
reject('无效地图',base,g=>{g.m=16});
reject('无效阶段',base,g=>{g.phase='toString'});
reject('手动伪造终局',base,g=>{g.phase='end';g.won=0});
reject('判负未进入濒死或结束',base,g=>{g.hp[0]=0});
function pairState(t=''){
 const g=D.create({seed:627,start:0}),pool=[...g.pile,...g.hand.flat()];
 const take=name=>{const pos=pool.findIndex(c=>c.t===name);assert.ok(pos>=0);return pool.splice(pos,1)[0]};
 g.hand=[[take('桃'),take('闪')],t?[take(t)]:[]];g.equip[0].武器=take('丈八蛇矛');g.pile=pool;
 if(t){g.turn=1;g.phase='ai';g.aiPlays=0;D.act(g,'tick')}
 D.act(g,'pair');assert.equal(g.phase,'pair');assert.ok(validSave(g));return g
}
for(const t of ['','南蛮入侵','借刀杀人','决斗']){
 const g=pairState(t),ids=Array.from(g.hand[0],c=>c.id);
 const first=restored(g,ids.slice(0,1)),both=restored(first,ids);
 D.act(both,'confirm',ids);assert.ok(validSave(both));assert.equal(both.hand[0].length,0);
 assert.equal(both.phase,t?'ai':'play');assert.equal(both.slash,t?0:1);
 assert.ok(ids.every(id=>both.bin.some(c=>c.id===id)))
}
const pair=pairState();
reject('丈八缺少来源',pair,g=>{delete g.pairFrom});
reject('丈八来源为弃牌',pair,g=>{g.pairFrom='discard'});
reject('丈八已离场',pair,g=>{g.bin.push(g.equip[0].武器);delete g.equip[0].武器});
reject('丈八手牌不足',pair,g=>g.bin.push(g.hand[0].pop()));
reject('丈八主动次数已用完',pair,g=>{g.slash=1});
reject('不存在的决斗响应',pairState('决斗'),g=>{g.pending=null});
reject('南蛮错误请求闪',pairState('南蛮入侵'),g=>{g.pending.need='闪'});
reject('借刀响应角色错位',pairState('借刀杀人'),g=>{g.turn=0});
const id=pair.hand[0][0].id;
for(const invalid of [[id,id],[id,id+1,999],[pair.pile[0].id],[pair.equip[0].武器.id]]){
 // 写档会先剔除手牌外的编号。另把原始非法数组放回存档，独立检验读档防线。
 const raw=write(pair,invalid),cache=JSON.parse(raw);
 const inHand=invalid.filter(n=>pair.hand[0].some(c=>c.id===n));
 assert.deepEqual(cache.selected,inHand);
 const saved=load(raw);assert.equal(saved.g.phase,'pair');
 assert.deepEqual(Array.from(saved.selected),new Set(inHand).size===inHand.length?inHand:[]);
 const copy=load(JSON.stringify({...cache,selected:invalid}));assert.equal(copy.g.phase,'pair');assert.equal(copy.selected.length,0)
}
const gear=pairState();D.act(gear,'cancel');gear.pile.push(...gear.hand[0].splice(0));
D.act(gear,'exchange');assert.equal(gear.phase,'exchange');
const equipIds=[gear.equip[0].武器.id],saved=restored(gear,equipIds);
D.act(saved,'confirm',equipIds);assert.ok(validSave(saved));assert.equal(saved.hand[0].length,1);
assert.ok(!saved.equip[0].武器);assert.equal(saved.swapped,true);
console.log('PASS',rejected,'项无效存档被拒，非法选牌已清除，丈八四种来源与空手装备采风可恢复');
// 从修复前单文件的隔离测试局取得。首轮摸牌数已改，直接读当时的真实存档。
const raw118=read('legacy-118.json'),old118=JSON.parse(raw118).g;
assert.equal(old118.initial,118);assert.equal(old118.round,2);
assert.equal(old118.pending.resume.kind,'missed');assert.equal(old118.table.length,2);
assert.deepEqual(clone(load(raw118).g),old118);
reject('未定义的尽览继续动作',old118,u=>u.pending.resume.kind='other');
reject('闪避后丢失外层响应',old118,u=>delete u.pending.resume.x);
reject('冒充自救',old118,u=>u.pending.resume={kind:'afterDamage'});
reject('普通尽览混入处理牌',old118,u=>u.pending.resume=null);
for(const cmd of ['pass','confirm']){
 let u=restored(clone(old118));D.act(u,cmd);
 if(u.phase==='jinlan'){assert.equal(u.pending.resume,null);u=restored(u);D.act(u,'pass')}
 assert.equal(u.phase,'play');assert.equal(u.round,2);assert.equal(u.hp[0],3);
 assert.equal(u.table.length,0);assert.ok(validSave(u));
 assert.equal(u.steps,cmd==='pass'?0:1)
}
const storageKey='dc-beta-peixiu-table-fk160-v4';
store.set(storageKey+'-previous',raw118);
assert.deepEqual(clone(load('{broken',true).g),old118);
assert.equal(store.get(storageKey+'-unreadable'),'{broken');
const beforeBad=write(base),bad=clone(base);
bad.hand[0].pop();assert.equal(write(bad),beforeBad,'非法牌局覆盖了有效进度');
const tall=clone(base);tall.maxHp[0]=13;tall.hp[0]=13;tall.round=12;restored(tall);
console.log('PASS 历史种子 118 的借刀 + 闪断点、非法续接拒绝、损坏隔离、备份回退和 13 点体力上限');
function fixture(names,key,gear=''){
 const u=D.create({seed:93,start:0,compact:true,reference:true});
 const pool=[...u.pile,...u.hand.flat()],take=n=>{
  const i=pool.findIndex(c=>c.t===n||c.s+c.t===n);
  assert.ok(i>=0,'缺少 '+n);return pool.splice(i,1)[0]
 };
 u.hand=[names.map(take),[]];if(gear)u.equip[0].防具=take(gear);
 u.pile=pool;u.hp[0]=1;if(key)u.buff={name:key,key,used:false};
 assert.ok(validSave(u));return u
}
function use(u,i=0,mode=''){D.act(u,'confirm',[u.hand[0][i].id],{walk:'ask',mode})}
function acquire(u,key){
 u.pool=[{name:key,key}];D.act(u,'end');assert.equal(u.phase,'choice');
 D.act(u,'choose',[],{index:0});assert.equal(u.phase,'skillpick');
 assert.equal(u.pending.t,key);assert.equal(u.endStep,true);
 return restored(u)
}
for(const gear of ['','藤甲']){
 let u=fixture(['火攻','L桃','U桃','L桃'],null,gear);
 use(u,0,'self');use(u);use(u);assert.equal(u.phase,'rescue');
 u=restored(u);use(u);
 assert.equal(u.phase,'jinlan');assert.equal(u.pending.resume.kind,'afterDamage');
 assert.equal(u.hp[0],gear?0:1);assert.equal(u.table[0].t,'火攻');
 u=restored(u);D.act(u,'pass');
 if(gear){assert.equal(u.phase,'rescue');u=restored(u);use(u)}
 while(u.phase==='jinlan'){u=restored(u);D.act(u,'pass')}
 assert.equal(u.phase,'play');assert.equal(u.hp[0],1);assert.equal(u.table.length,0);assert.ok(validSave(u))
}
for(const key of ['南涪','句町']){
 let u=fixture(['U桃']);for(let n=0;n<5;n++)u.pile.push(...u.pile.splice(u.pile.findIndex(c=>c.t==='闪'),1));
 u=acquire(u,key);D.act(u,'confirm');assert.equal(u.phase,'rescue');
 assert.equal(u.lossSkill,key);u=restored(u);use(u);
 assert.equal(u.phase,'jinlan');u=restored(u);D.act(u,'pass');
 assert.equal(u.hp[0],1);assert.equal(u.phase,'ai');assert.ok(!u.lossSkill);
 assert.equal(u.hp[1],key==='南涪'?3:4);assert.equal(u.hand[0].length,key==='句町'?3:0);
 u=restored(u);D.act(u,'tick');assert.equal(u.phase,'play');restored(u)
}
// 普通、紧凑地图不含邯郸和绵竹。用参考图的固定牌局补测这些阶段以及低频的牂牁。
// 仅统计实际结算、存读后仍处于指定阶段的断点，和随机对局的次数分开报告。
const fixed={};
function checkpoint(u,phase,ids=[]){
 assert.equal(u.phase,phase);u=restored(u,ids);assert.equal(u.phase,phase);
 fixed[u.phase]=(fixed[u.phase]||0)+1;return u
}
for(const key of ['广陵','邯郸']){
 let u=fixture(key==='广陵'?['桃','闪']:['五谷丰登'],key==='邯郸'?key:null);
 if(key==='广陵'){
  u.hp[0]=2;u=acquire(u,key);const ids=Array.from(u.hand[0],c=>c.id);
  u=restored(u,ids);D.act(u,'confirm',ids)
 }else use(u);
 assert.equal(u.phase,'harvest');const cost=D.harvestBase(u);
 assert.equal(cost,key==='广陵'?2:1);
 const [a,b]=u.table.slice(cost);u=restored(u);D.act(u,'choose',[],{index:1});
 if(key==='邯郸'){u=checkpoint(u,'handan');D.act(u,'confirm')}
 assert.ok(u.hand[0].some(c=>c.id===b.id));assert.equal(u.hand[1][0].id,a.id);
 assert.equal(u.hand[0].some(c=>c.t==='五谷丰登'),key==='邯郸');
 assert.equal(u.table.length,0);restored(u)
}
console.log('PASS 火攻自救、藤甲连续救援、南涪和句町续接、邯郸和广陵五谷选牌可复原');
{
 let u=fixture(['桃'],null);u.pool=[{name:'绵竹',key:'绵竹'}];
 D.act(u,'end');u=checkpoint(u,'choice');D.act(u,'choose',[],{index:0});
 u=checkpoint(u,'mianzhu');assert.ok(u.endStep&&u.buff.used);
 assert.equal(u.pending.cardIds.length,3);
 D.act(u,'mianzhu-toggle',[],{id:u.pending.cardIds[1]});
 const chosen=Array.from(u.pending.pickIds);
 u=checkpoint(u,'mianzhu');
 const legacy=clone(u);legacy.endStep=false;legacy.buff.used=false;
 const oldPick=checkpoint(legacy,'mianzhu');D.act(oldPick,'pass');assert.equal(oldPick.phase,'choice');
 D.act(u,'confirm');assert.equal(u.phase,'ai');assert.equal(u.turn,1);
 assert.deepEqual(Array.from(u.hand[0].slice(1),c=>c.id).sort(),chosen.sort());restored(u)
}
{
 let u=fixture(['桃','杀','闪'],'牂牁');u.hp[0]=4;
 u.hand[1]=u.hand[0].splice(1);u.phase='ai';u.turn=1;u.aiPlays=0;
 const mine=u.hand[0][0].id,foe=u.hand[1][1].id;
 D.act(u,'tick');assert.equal(u.phase,'answer');D.act(u,'pass');
 u=checkpoint(u,'zangke',[mine]);assert.equal(u.pending.step,'own');
 D.act(u,'confirm',[mine]);assert.equal(u.phase,'ai');assert.equal(u.hp[0],3);
 assert.equal(u.hand.flat().length,0);assert.ok([mine,foe].every(id=>u.bin.some(c=>c.id===id)));restored(u)
}
{
 // 旧存档没有 nextId。恢复后第一次获得宝物，编号仍应从 160 开始。
 let u=fixture(['U闪','L闪','D杀','R杀']);u.hp[0]=4;delete u.nextId;
 for(let i=0;i<2;i++)u.pile.push(...u.pile.splice(u.pile.findIndex(c=>c.t==='闪'),1));
 u.pool=[{name:'温县',key:'温县'}];D.act(u,'end');u=restored(u);
 D.act(u,'choose',[],{index:0});assert.equal(u.nextId,161);
 assert.equal(u.hand[0].at(-1).id,160);assert.equal(u.hand[0].at(-1).t,'虚妄之冕');
 u=restored(u);D.act(u,'tick');assert.equal(u.phase,'play');
 const before=rejected;
 reject('宝物编号回退',u,x=>x.nextId=160);
 reject('宝物编号跳号',u,x=>x.nextId=162);
 reject('宝物编号类型',u,x=>x.nextId='161');
 reject('已有宝物却缺少下一编号',u,x=>delete x.nextId);
 reject('宝物编号超界',u,x=>x.hand[0].find(c=>c.extra).id=161);
 u.buff={key:'凉州',name:'凉州',used:false};
 u.pos=D.map(u).tiles.find(pos=>Terrain.step(D.map(u),pos,u.mask,'D').path.length);
 u=restored(u,[160]);D.act(u,'confirm',[160],{convert:true,walk:'ask'});
 assert.equal(u.phase,'jinlan');assert.equal(u.top.t,'杀');assert.equal(u.top.id,160);
 assert.equal(u.bin.find(c=>c.id===160).t,'虚妄之冕');
 const history=JSON.parse(write(u)),ordinary={...u.hand[0][0],p:0};
 const relic={...u.bin.find(c=>c.id===160),p:0},converted={...u.top,tag:'裴秀·使用'};
 history.roundHistory=[ordinary,relic,{...converted,id:161},converted];
 const loaded=load(JSON.stringify(history));
 assert.deepEqual(clone(loaded.g),clone(u));
 assert.deepEqual(clone(loaded.roundHistory),clone([ordinary,relic,converted]),'应按实体编号恢复历史，剔除伪造宝物');
 u=restored(u);reject('伪造转化前的宝物',u,x=>x.top.key='chiwen_jade');
 reject('伪造转化宝物编号',u,x=>x.top.id=161);
 reject('伪造转化花色',u,x=>x.top.s='R');
 D.act(u,'pass');assert.equal(u.phase,'play');u=restored(u);
 u.pool=[{name:'泰山',key:'泰山'}];D.act(u,'end');
 if(u.phase==='discard')D.act(u,'confirm',u.hand[0].slice(D.handLimit(u,0)).map(c=>c.id));
 D.act(u,'choose',[],{index:0});assert.equal(u.nextId,162);assert.equal(u.hand[0].at(-1).id,161);
 assert.equal(u.hand[0].at(-1).t,'螭纹玉佩');restored(u);
 console.log('PASS 旧档续领宝物、凉州转杀尽览及后续存读，拒绝',rejected-before,'项编号或展示错误')
}
const games=Number(options[0]||1000);
assert.ok(Number.isSafeInteger(games)&&games>0);
const counters={};let seed=191,checks=0;
const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
const pick=a=>a[rand(a.length)];
const snapshots=restores;
for(let i=0;i<games;i++){
 let g=D.create({seed:rand(0xffffffff),start:i%16,demo:i%8===0,compact,reference});
 for(let k=0;k<3000;k++){
  assert.equal(D.map(g),(reference?Terrain.reference:compact?Terrain.compact:Terrain.maps)[g.m],'读档或换州后地图版本错误');
  assert.ok(validSave(g),'错误存档，局号 '+i+' 操作 '+k+' 阶段 '+g.phase);
  checks++;counters[g.phase]=(counters[g.phase]||0)+1;
  if(g.phase==='end')break;
  if(!rand(9)||g.phase==='pair'||g.phase==='jinlan'&&g.pending.resume)g=restored(g);
  const h=g.hand[0],legal=h.filter(c=>!D.reason(g,c));
  const act=(cmd,ids=[],extra={})=>D.act(g,cmd,ids,{walk:rand(5)?(g.phase==='counter'?true:'ask'):false,...extra});
  const use=c=>act('confirm',[c.id],{mode:pick(['self','both','other'])});
  if(D.canPair(g)&&rand(2)){act('pair');continue}
  switch(g.phase){
    case 'jinlan':act(rand(4)?'confirm':'pass');break;
    case 'play':
      if(!g.swapped&&h.length&&!rand(7))act('exchange');
      else if(D.able(g)&&g.buff.key!=='凉州'&&!rand(3))act('active');
      else if(!legal.length||!rand(10)||g.played>=40)act('end');
      else use(pick(legal));break;
    case 'exchange':act('confirm',h.slice(0,1+rand(h.length)).map(c=>c.id),{empty:true});break;
    case 'discard':act('confirm',h.slice(0,h.length-D.handLimit(g,0)).map(c=>c.id));break;
    case 'choice':act('choose',[],{index:rand(g.offers.length)});break;
    case 'skillpick':{
      const x=g.pending;
      if(x.t!=='东海'&&!rand(4)){act('pass');break}
      if(x.mode==='confirm')act('confirm');
      else if(x.mode==='board'){
        const opts=D.moveOptions(g);assert.ok(opts.length);
        act('choose',[],{index:rand(opts.length)})
      }else if(x.mode==='target'){
        let opts=[0,1];
        if(x.t==='天水')opts=opts.filter(i=>g.hand[i].length);
        if(x.t==='临邛'){
          const own=h.length+Object.keys(g.equip[0]).length,foe=g.hand[1].length+D.board(g,1).length;
          opts=[0,1,2].filter(i=>i===0?own:i===1?foe:own&&foe)
        }
        assert.ok(opts.length);act('choose',[],{index:pick(opts)})
      }else{
        assert.equal(x.mode,'cards');
        const pool=[...legal,...(x.allowEquip?Object.values(g.equip[0]).filter(c=>!D.reason(g,c)):[])];
        if(x.t==='祁县'){
          const opts=pool.flatMap(c=>['sha','dismantle'].filter(m=>D.qixianCan(g,c,m)).map(m=>[c.id,m]));
          assert.ok(opts.length);const [id,mode]=pick(opts);act('skill-'+mode,[id])
        }else{
          assert.ok(pool.length>=x.min,x.t+' 可选牌不足');
          const n=x.min+rand(Math.min(pool.length,x.max)-x.min+1);
          act('confirm',pool.slice(0,n).map(c=>c.id))
        }
      }
      break
    }
    case 'stargaze':{
      const ids=g.pending.topIds;
      if(ids.length)act('star-move',[],{id:pick(ids),to:'bot'});
      g=restored(g);act('confirm');break
    }
    case 'mianzhu':
      act('mianzhu-toggle',[],{id:pick(g.pending.cardIds)});g=restored(g);act(rand(4)?'confirm':'pass');break;
    case 'harvest':act('choose',[],{index:rand(2)});break;
    case 'target':act('choose',[],{index:pick(D.board(g,1)).id});break;
    case 'ice':act(rand(2)?'confirm':'pass');break;
    case 'icepick':{
     const opts=[...Object.values(g.equip[1]).map(c=>c.id),...(g.hand[1].length?[-1]:[])];
     if(g.pending.picked>0&&!rand(3))act('pass');else act('choose',[],{index:pick(opts)});break;
    }
    case 'fan':act(rand(2)?'confirm':'pass');break;
    case 'qilin':{
     const hs=[...(g.equip[1].防御马?[0]:[]),...(g.equip[1].进攻马?[1]:[])];
     if(hs.length&&rand(3))act('choose',[],{index:pick(hs)});else act('pass');break;
    }
    case 'zangke':{
     if(g.pending.step==='own'){
      const pool=[...g.hand[0],...Object.values(g.equip[0])];
      if(pool.length&&rand(3))act('confirm',[pick(pool).id]);else act('pass');
     }else{
      const opts=[...Object.values(g.equip[1]).map(c=>c.id),...(g.hand[1].length?[-1]:[])];
      act('choose',[],{index:pick(opts)});
     }break;
    }
    case 'handan':act(rand(2)?'confirm':'pass');break;
    case 'axe':{const pool=D.axePool(g,0);if(pool.length>=2&&rand(2))act('confirm',pool.slice(0,2).map(c=>c.id));else act('pass');break}
    case 'pair':if(!rand(5))act('cancel');else act('confirm',h.slice(0,2).map(c=>c.id));break;
    case 'show':use(pick(legal));break;
    case 'answer':case 'rescue':case 'counter':case 'fire':case 'borrow':
      if(legal.length&&(g.phase==='rescue'||rand(3)))use(pick(legal));else act('pass');break;
    case 'ai':act('tick');break;
    default:throw Error(g.phase);
  }
 }
 assert.equal(g.phase,'end')
}
if(games>=1000)assert.deepEqual(Object.keys({...counters,...fixed}).sort(),Object.keys(phaseName).sort());
console.log('PASS 存档与续玩',{compact,reference,games,checks,restores:restores-snapshots,counters,fixed});
