/* 山河行记 · 独立演练规则。只使用可序列化状态，便于重放和测试。 */
const Duel=(()=>{
 const suit={U:'♦',L:'♥',D:'♣',R:'♠'},dir={U:'北',D:'南',L:'西',R:'东'},arrow={U:'↑',D:'↓',L:'←',R:'→'};
 const info={
  杀:'对方需打出闪，否则受到 1 点普通伤害。三种杀共用次数。',
  火杀:'可用闪抵消，命中造成火焰伤害。与普通杀共用次数。',
  雷杀:'可用闪抵消，命中造成雷电伤害。与普通杀共用次数。',
  闪:'响应杀或万箭齐发，抵消这次伤害。',
  桃:'回复 1 点体力。濒死时也能自救。',
  酒:'下一张杀伤害加 1，本回合限一次。濒死时也可自救。',
  无中生有:'摸两张牌。',顺手牵羊:'获得距离 1 以内对手的一张手牌、装备或判定区牌。',
  过河拆桥:'弃置对手的一张手牌、装备或判定区牌。',
  决斗:'从对方开始，双方轮流打出杀，先放弃者受到 1 点伤害。',
  万箭齐发:'对方须打出闪，否则受到 1 点伤害。',南蛮入侵:'对方须打出任一种杀，否则受到 1 点伤害。',
  桃园结义:'受伤者依次回复 1 点体力。可对单个目标使用无懈可击。',五谷丰登:'亮出两张牌，从使用者起各选一张。可对单个目标无懈，未取的牌弃置。',
  无懈可击:'抵消锦囊对一个目标的效果，也可抵消另一张无懈可击。',
  铁索连环:'逐个切换所选角色的连环状态。连环传递属性伤害。也可重铸换一张牌，不走图。',
  火攻:'对一名有手牌的角色（包括自己）使用：目标展示一张手牌，你可选择弃置同花色手牌对其造成 1 点火焰伤害，也可放弃弃牌。',
  借刀杀人:'持有武器的对方须对你使用杀，否则交出武器。',
  乐不思蜀:'放入对方判定区，判定非红桃时跳过出牌阶段。',
  兵粮寸断:'放入距离 1 以内对方的判定区，判定非梅花时跳过摸牌阶段。',
  闪电:'置于自己判定区。黑桃 2 至 9 造成 3 点雷电伤害，否则传给对方。',
  诸葛连弩:'范围 1。出牌阶段使用杀不限次数。',
  雌雄双股剑:'范围 2。本局双方均为男性，无异性目标。',
  青釭剑:'范围 2。使用杀时忽略对方防具。',
  寒冰剑:'范围 2。杀将造成伤害时，可改为弃掉对方至多两张手牌或装备。',
  古锭刀:'范围 2。杀命中没有手牌的角色，伤害加 1。',
  青龙偃月刀:'范围 3。杀被闪抵消后，可对同一目标再用一张杀。',
  丈八蛇矛:'范围 3。可将两张手牌合为一张杀使用或打出。合成牌无花色，不走图。',
  贯石斧:'范围 3。杀被闪抵消时，可弃两张牌（含装备区，不含贯石斧本身）使其命中。',
  方天画戟:'范围 4。单挑局没有额外目标。',
  朱雀羽扇:'范围 4。使用普通杀时，可选择将其转为火杀。',
  麒麟弓:'范围 5。杀命中时，可选择弃置对手装备区的一匹坐骑。',
  八卦阵:'需要闪时自动判定一次，红色视为打出闪。',
  仁王盾:'抵消黑色的杀。',藤甲:'抵消普通杀、南蛮入侵和万箭齐发。受到火焰伤害加 1。',
  白银狮子:'单次伤害至多 1 点。离开装备区时回复 1 点体力。',
  虚妄之冕:'宝物 · 锁定技：摸牌阶段，你额外摸两张牌；你的手牌上限减 1。',
  螭纹玉佩:'宝物 · 锁定技：出牌阶段结束时，你回复 1 点体力；摸牌阶段开始时，若你未受伤，你多摸两张牌。'
 };
 for(const [t,kind] of Object.entries(Junzheng.kinds)){
  if(kind==='进攻马')info[t]='你计算与对手的距离时减 1，最小为 1。';
  if(kind==='防御马')info[t]='对手计算与你的距离时加 1。';
 }
 const {range,specs,spear}=Junzheng;
 const isSha=t=>specs[t]?.trueName==='slash';
 const nature=t=>({FireDamage:'火',ThunderDamage:'雷'})[specs[t]?.nature]||'';
 const match=(c,t)=>t==='杀'?isSha(c.t):c.t===t;
 const gear=t=>['武器','防具','进攻马','防御马','宝物'].includes(Junzheng.kinds[t]);
 const attack=t=>isSha(t)||['顺手牵羊','过河拆桥','决斗','南蛮入侵','万箭齐发','借刀杀人','铁索连环','火攻','兵粮寸断','乐不思蜀'].includes(t);
 const maxHp=(g,p)=>g.maxHp?.[p]||4;
 const treasure=(g,p)=>g.equip[p].宝物?.t;
 const handLimit=(g,p)=>{
  let n=Math.max(0,g.hp[p]);
  if(!p&&has(g,'任城'))n+=g.hand[0].filter(c=>isSha(c.t)).length;
  if(treasure(g,p)==='虚妄之冕'||(!p&&g.crown&&!treasure(g,0)))n=Math.max(0,n-1);
  return n
 };
 const weapon=(g,p)=>g.equip[p].武器?.t,armor=(g,p)=>g.equip[p].防具?.t;
 const distance=(g,p)=>Math.max(1,1+Number(!!g.equip[1-p].防御马)-Number(!!g.equip[p].进攻马)+(p&&has(g,'阴平')?1:0));
 const reach=(g,p)=>Math.max(range[weapon(g,p)]||1,p&&g.foeReach?g.foeReach:1);
 const board=(g,p)=>[...Object.values(g.equip[p]),...g.judge[p]];
 const axePool=(g,p)=>[...g.hand[p],...Object.values(g.equip[p]).filter(c=>c!==g.equip[p].武器)];
 const canTake=(g,p)=>!!(g.hand[p].length||board(g,p).length);
 const kindOf=t=>Junzheng.kinds[t];
 const bigKind=c=>gear(c.t)?'装备':(['锦囊','延时'].includes(kindOf(c.t))?'锦囊':'基本');
 const dmgTrick=t=>['决斗','南蛮入侵','万箭齐发','火攻'].includes(t);
 // 十六州 + 六十四城全部 80 项官方地图技能：[描述, 出牌阶段按钮文案(仅每回合主动技), 时机类别 instant|acquire|active|passive]
 const talents={
  // 十六州技能
  并州:['当你获得此技能后，你可以视为使用一张【决斗】。','','acquire'],
  冀州:['当你获得此技能后，你从牌堆中获得一张【万箭齐发】。','','instant'],
  荆州:['当你获得此技能后，你可以交给一名角色任意张手牌。','','acquire'],
  凉州:['当你获得此技能后，你可以将一张黑色牌当【杀】使用。','','acquire'],
  梁州:['你成为【杀】的目标后，使用者弃置一张牌。','','passive'],
  宁州:['你使用的【杀】不能被抵消，且造成的伤害均视为体力流失。','','passive'],
  秦州:['当你获得此技能后，你可以令一名其他角色使用的下一张牌对你无效。','','acquire'],
  青州:['当你获得此技能后，你可以弃置所有手牌，然后摸等量的牌。','','acquire'],
  司州:['当你获得此技能后，你可以获得一名角色一张手牌。','','acquire'],
  徐州:['当你获得此技能后，你可以令一名其他角色于其回合外使用牌后摸一张牌。','','acquire'],
  兖州:['每回合限一次，你回复体力后，你摸一张牌。','','passive'],
  扬州:['当你获得此技能后，你可以令一名其他角色回复1点体力。','','acquire'],
  益州:['你不能成为延时锦囊牌的目标。','','passive'],
  雍州:['当你获得此技能后，你可以摸两张牌，然后将手牌弃置至手牌上限。','','acquire'],
  幽州:['当你获得此技能后，你加1点体力上限。','','instant'],
  豫州:['当你获得此技能后，你可以横置，令一名体力值小于你的角色回复1点体力。','','acquire'],
  // 并州四城
  雁门:['当你获得此技能后，你从牌堆中获得一张武器牌和一张进攻坐骑牌。','','instant'],
  九原:['你使用【杀】可以额外指定任意名目标。','','passive'],
  祁县:['每回合限一次，你可以重铸一张装备牌，视为使用一张【杀】或【过河拆桥】。','重铸装备','active'],
  武乡:['当你获得此技能后，你从牌堆中获得一张【火攻】。','','instant'],
  // 冀州四城
  常山:['当你获得此技能后，你从牌堆中获得两张【闪】。','','instant'],
  渤海:['当你获得此技能后，你可以弃置一张武器牌，然后摸两张牌。','','acquire'],
  平原:['每回合限一次，你失去最后的手牌后，你摸一张牌。','','passive'],
  巨鹿:['每回合限一次，你失去黑桃2~9的牌后，你摸一张牌。','','passive'],
  // 荆州四城
  江夏:['当你获得此技能后，你可以令一名其他角色摸两张牌，然后交给你一张牌。','','acquire'],
  襄阳:['当你获得此技能后，你可以移动场上的一张牌。','','acquire'],
  上庸:['当你获得此技能后，你可以与一名其他角色各摸一张牌。','','acquire'],
  南阳:['当你获得此技能后，你可以重铸一张锦囊牌，与一名角色各回复1点体力。','','acquire'],
  // 凉州四城
  武威:['每回合限一次，你使用伤害牌可以额外指定一个目标。','','passive'],
  玉门:['已连环的角色不能响应你的牌。','','passive'],
  居延:['当你获得此技能后，你从牌堆中获得三张攻击范围各不相同的武器牌。','','instant'],
  敦煌:['你的【杀】被抵消后，你摸一张牌。','','passive'],
  // 梁州四城
  绵竹:['回合结束时，若你通过茂著获得此技能，观看牌堆顶的三张牌，然后可以获得其中类别不同的牌各一张。','','acquire'],
  巴西:['当你获得此技能后，你可以令一名其他角色使用其当前手牌无次数限制。','','acquire'],
  汉中:['当你获得此技能后，你可以与一名其他角色交换手牌。','','acquire'],
  涪陵:['你的装备牌不能被其他角色弃置。','','passive'],
  // 宁州四城
  哀牢:['当你获得此技能后，你可以令一名角色选择：弃置两张牌，或失去1点体力。','','acquire'],
  句町:['当你获得此技能后，你可以失去1点体力，然后摸三张牌。','','acquire'],
  滇池:['每回合限一次，一名角色受到火焰伤害后，你可以令其失去1点体力。','','passive'],
  南涪:['当你获得此技能后，你可以失去1点体力，视为使用一张【杀】。','','acquire'],
  // 秦州四城
  陇西:['当你获得此技能后，你从牌堆中获得一张防御坐骑牌。','','instant'],
  天水:['当你获得此技能后，你可以弃置一名角色一张手牌，若不为【杀】，你摸两张牌。','','acquire'],
  武都:['你使用牌无次数限制。','','passive'],
  阴平:['其他角色计算与你的距离+1。','','passive'],
  // 青州四城
  北海:['当你获得此技能后，你将手牌摸至体力上限。','','instant'],
  临淄:['当你获得此技能后，你获得弃牌堆中随机三张梅花牌。','','instant'],
  乐安:['当你获得此技能后，你从牌堆中获得一张属性【杀】和一张【铁索连环】。','','instant'],
  东莱:['当你获得此技能后，你可以令一名角色使用的下一张牌无次数和距离限制。','','acquire'],
  // 司州四城
  温县:['当你获得此技能后，你加1点体力上限并回复1点体力，然后获得一张【虚妄之冕】。','','instant'],
  弘农:['当你获得此技能后，你可以重铸任意张装备牌并回复1点体力。','','acquire'],
  闻喜:['你每回合首次使用一种花色的牌后，你摸一张牌。','','passive'],
  邯郸:['每回合限一次，你使用一张非伤害普通锦囊牌后，你令一名角色获得此牌。','','passive'],
  // 徐州四城
  彭城:['当你获得此技能后，你可以令一名其他角色交给你一张牌，然后其回复1点体力。','','acquire'],
  琅琊:['当你获得此技能后，你观看牌堆顶的五张牌，然后将这些牌以任意顺序置于牌堆顶或牌堆底。','','acquire'],
  广陵:['当你获得此技能后，你可以将两张牌当一张【五谷丰登】使用。','','acquire'],
  东海:['当你获得此技能后，你令一名角色下个摸牌阶段多摸一张牌。','','acquire'],
  // 兖州四城
  泰山:['当你获得此技能后，你获得一张【螭纹玉佩】。','','instant'],
  任城:['你每有一张【杀】，手牌上限便+1。','','passive'],
  陈留:['你跳过弃牌阶段。','','passive'],
  鄄城:['当你获得此技能后，你进行判定，若为黑色，你获得判定牌并重复此流程。','','instant'],
  // 扬州四城
  庐江:['当你获得此技能后，你可以与一名角色拼点，赢的角色摸两张牌。','','acquire'],
  合肥:['当你获得此技能后，你可以弃置至多两张牌，然后摸等量的牌。','','acquire'],
  居巢:['当你获得此技能后，你可以弃置你与一名角色各一张牌。','','acquire'],
  寿春:['当你获得此技能后，你可以令一名角色加1点体力上限。','','acquire'],
  // 益州四城
  临邛:['当你获得此技能后，你可以令任意名角色同时弃置一张牌。','','acquire'],
  牂牁:['你受到伤害后，你可以弃置你与伤害来源各一张牌。','','passive'],
  朱提:['每回合限一次，你受到属性伤害改为回复等量体力。','','passive'],
  成都:['每回合限一次，你对自己使用牌后，你摸一张牌。','','passive'],
  // 雍州四城
  冯翊:['当你获得此技能后，你可以回复1点体力。','','acquire'],
  京兆:['若有角色本回合对你使用过：【杀】/伤害锦囊牌，伤害锦囊牌/【杀】对你无效。','','passive'],
  扶风:['当你获得此技能后，你从牌堆中获得一张你手牌中未拥有类型的牌。','','instant'],
  安定:['防止你因传导受到的属性伤害。','','passive'],
  // 幽州四城
  范阳:['当你获得此技能后，你可以对攻击范围内的一名角色造成1点伤害。','','acquire'],
  北平:['当你获得此技能后，你从牌堆中获得两张【杀】。','','instant'],
  玄菟:['每回合限一次，有角色进入濒死状态时，你获得使其进入此濒死状态的牌。','','passive'],
  带方:['你的属性【杀】不能被响应。','','passive'],
  // 豫州四城
  汝南:['当你获得此技能后，你可以令一名角色摸等同于你手牌上限的牌。','','acquire'],
  许昌:['当你获得此技能后，你可以令一名其他角色攻击范围增加至与你相同。','','acquire'],
  沛县:['你的普通锦囊牌不能被响应。','','passive'],
  谯县:['你受到伤害后，可以摸一张牌。','','passive']
 };
 const skillTiming=k=>talents[k]?.[2]||'passive';
 const maps=(compact,reference)=>reference?Terrain.reference:compact?Terrain.compact:Terrain.maps;
 function keys(m,i,compact=false,reference=false){
  const terrain=maps(compact,reference)[m];
  if(i<0)return {name:terrain.name,key:terrain.name};
  const name=terrain.cities[i].name;
  return {name,key:Object.hasOwn(talents,name)?name:terrain.name}
 }
 function freshSeed(){
  try{
   if(typeof crypto!=='undefined'&&crypto.getRandomValues){
    const u=new Uint32Array(1);crypto.getRandomValues(u);return u[0]>>>0
   }
  }catch{}
  return ((Date.now()^Math.floor(Math.random()*4294967296))>>>0)
 }
 function rng(g){g.seed=(Math.imul(1664525,g.seed)+1013904223)>>>0;return g.seed/4294967296}
 function shuffle(g,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng(g)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 const fmt=c=>c.virtual?'丈八蛇矛 · '+c.t:suit[c.s]+c.r+' '+c.t;
 const who=p=>p?'士兵':'裴秀';
 const map=g=>maps(g.compact,g.reference)[g.m];
 const has=(g,k)=>g.buff?.key===k&&!g.buff.used;
 const count=g=>map(g).cities.filter((_,i)=>g.mask&(1<<i)).length;
 function log(g,msg,t=''){g.journal.push({r:g.round,msg,t});if(g.journal.length>400)g.journal.shift()}
 function deck(g){return shuffle(g,Junzheng.cards.slice())}
 function top(g){
  if(!g.pile.length&&g.bin.length){g.pile=shuffle(g,g.bin);g.bin=[];log(g,'弃牌堆洗回牌堆。')}
  return g.pile.pop()
 }
 function bottom(g){
  if(!g.pile.length&&g.bin.length){g.pile=shuffle(g,g.bin);g.bin=[];log(g,'弃牌堆洗回牌堆。')}
  return g.pile.shift()
 }
 function draw(g,p,n){
  let k=0;for(;k<n;k++){const c=top(g);if(!c)break;g.hand[p].push(c)}return k
 }
 function drawBottom(g,p,n){
  let k=0;for(;k<n;k++){const c=bottom(g);if(!c)break;g.hand[p].push(c)}return k
 }
 function findBottom(g,p,ok){
  for(const src of [g.pile,g.bin]){
   const i=src.findIndex(ok);
   if(i>=0){g.hand[p].push(src.splice(i,1)[0]);return 1}
  }
  return 0
 }
 function find(g,p,n,ok,onlyDeck=false){
  let k=0;
  for(const src of onlyDeck?[g.pile]:[g.pile,g.bin]){
   while(k<n){
    let ids=[];src.forEach((c,i)=>{if(ok(c))ids.push(i)});if(!ids.length)break;
    g.hand[p].push(src.splice(ids[Math.floor(rng(g)*ids.length)],1)[0]);k++
   }
  }return k
 }
 function onLoseCard(g,p,c,fromHand=true){
  if(p||g.phase==='end')return;
  if(fromHand&&has(g,'平原')&&!g.hand[0].length&&!g.usedTurn?.平原){
   (g.usedTurn??={}).平原=true;log(g,'平原 · 失去最后手牌，摸 '+draw(g,0,1)+' 张。','good');
  }
  if(has(g,'巨鹿')&&c&&c.s==='R'&&c.r>=2&&c.r<=9&&!g.usedTurn?.巨鹿){
   (g.usedTurn??={}).巨鹿=true;log(g,'巨鹿 · 失去黑桃2~9，摸 '+draw(g,0,1)+' 张。','good');
  }
 }
 function remove(g,p,c,dest=g.bin,silent=false){
  const list=g.hand[p],i=list.findIndex(x=>x.id===c.id);
  if(i<0)throw Error('无此牌');
  dest.push(...list.splice(i,1));
  if(!silent)onLoseCard(g,p,c)
 }
 function take(g,p,steal){
  let list=g.hand[1-p];if(!list.length)return null;
  let c=list.splice(Math.floor(rng(g)*list.length),1)[0];(steal?g.hand[p]:g.bin).push(c);
  if(!steal)announce(g,1-p,c,'被弃');
  log(g,who(1-p)+(steal?'被取走了':'被弃掉了')+fmt(c)+'。');
  onLoseCard(g,1-p,c);
  return c
 }
 function heal(g,p,n){
  const gain=Math.min(maxHp(g,p)-g.hp[p],n);g.hp[p]+=gain;
  if(gain>0){log(g,who(p)+'回复 '+gain+' 点体力。','good');
   if(!p&&has(g,'兖州')&&!g.usedTurn?.兖州){(g.usedTurn??={}).兖州=true;log(g,'兖州 · 回复体力后摸 '+draw(g,0,1)+' 张。','good')}}
 }
 function soldierUsed(g){
  if(!g.turn&&(g.xuzhou||has(g,'徐州')))log(g,'徐州 · 士兵回合外用牌摸 '+draw(g,1,1)+' 张。','foe')
 }
 function soldierRescue(g){
  while(g.hp[1]<=0){
   const c=g.hand[1].find(c=>c.t==='桃'||c.t==='酒');
   if(!c){gameover(g,0);return false}
   announce(g,1,c,'自救');remove(g,1,c);log(g,'士兵使用'+fmt(c)+'自救。');heal(g,1,1);soldierUsed(g)
  }
  return true
 }
 function loseHp(g,p,n){
  g.hp[p]-=n;log(g,who(p)+'失去 '+n+' 点体力。','bad');
  if(p){
   if(!soldierRescue(g))return
  }else{
   if(g.hp[0]<=0){if(!g.hand[0].some(c=>['桃','酒'].includes(c.t)))return gameover(g,1);g.phase='rescue';return}
  }
  afterDamage(g)
 }
 function openMap(g,m,stage='准备阶段'){
  g.m=m;g.pos=map(g).start;g.mask=0;g.trail=[];g.swapped=false;g.pool.push(keys(m,-1,g.compact,g.reference));
  const lack=Object.keys(suit).filter(s=>!g.hand[0].some(c=>c.s===s));
  const got=lack.filter(s=>findBottom(g,0,c=>c.s===s));
  log(g,(stage?stage+' · ':'')+'茂著展开'+map(g).name+(got.length?'，从牌堆底补入 '+got.map(s=>suit[s]).join(' '):'（四花色已齐）')+'。','gold')
 }
 function nextMap(g){if(!g.order.length)g.order=shuffle(g,Terrain.maps.map((_,i)=>i).filter(i=>i!==g.m));return g.order.shift()}
 function walk(g,d){
  if(!d||g.phase==='end')return;
  const a=Terrain.step(map(g),g.pos,g.mask,d);
  g.trail=[g.pos,...a.path];g.pos=a.pos;g.mask=a.mask;
  if(!a.path.length){log(g,'尽览 · '+dir[d]+'侧已到边界。');return}
  g.steps++;log(g,'尽览 · 向'+dir[d]+'行进。');
  for(const i of a.taken){
   const c=map(g).cities[i];g.cities++;g.pool.push(keys(g.m,i,g.compact,g.reference));
   if(c.type==='draw')log(g,c.name+' · 从牌堆底摸 '+drawBottom(g,0,c.n)+' 张。','good');
   if(c.type==='heal'){log(g,c.name+' · '+(g.hp[0]>=maxHp(g,0)?'体力已满。':'休整。'),'good');heal(g,0,c.n)}
   if(c.type==='shift')log(g,c.name+' · 向'+dir[c.dir]+'转行至多 '+c.n+' 格。','good');
  }
  if(count(g)===map(g).cities.length){g.finished++;log(g,map(g).name+'绘制完毕，刷新采风。','gold');openMap(g,nextMap(g),'全图绘毕')}
 }
 function start(g,first){
  g.phase='play';g.round++;g.turn=0;g.pool=[];g.used=[];g.usedTurn={};g.endStep=false;delete g.zangke;delete g.handanBin;
  if(g.freeNext===1)g.freeNext=null;
  g.qinzhou=false;g.foeUsedSha=false;g.foeUsedDmg=false;g.foeReach=0;g.foeInf=false;g.slash=0;g.wine=false;g.drunk=false;g.played=0;g.pending=null;g.move=null;g.gift=null;
  openMap(g,first?g.start:nextMap(g),'准备阶段');
  begin(g,first)
 }
 function conjure(g,p,name){
  const next=Math.max(Junzheng.cards.length,g.nextId||Junzheng.cards.length);
  const c=Junzheng.spawn(name,next);
  g.nextId=next+1;
  g.hand[p].push(c);
  return c
 }
 function create({seed=freshSeed(),start:idx=0,demo=false,compact=false,reference=false,soldierHp=4,aiMode='smart'}={}){
  if(!Number.isInteger(soldierHp)||soldierHp<1||soldierHp>99)throw new RangeError('士兵体力应为 1～99 的整数');
  const g={seed,compact:compact||reference,...(reference?{reference:true}:{}),...(aiMode==='standard'?{aiMode:'standard'}:{}),initial:seed,requestedMap:idx,round:0,hp:[4,soldierHp],maxHp:[4,soldierHp],crown:false,nextId:Junzheng.cards.length,hand:[[],[]],bin:[],table:[],equip:[{},{}],judge:[[],[]],chain:[false,false],journal:[],phase:'play',turn:0,buff:null,won:null,finished:0,cities:0,steps:0,demo,top:null,freeNext:null,eastSea:null,qinzhou:false,xuzhou:false,endStep:false};
  g.start=idx<0?Math.floor(rng(g)*16):idx;g.order=shuffle(g,Terrain.maps.map((_,i)=>i).filter(i=>i!==g.start));g.pile=deck(g);
  if(demo){
   for(const [s,t] of [['L','无中生有'],['R','顺手牵羊'],['U','诸葛连弩'],['D','过河拆桥']])find(g,0,1,c=>c.s===s&&c.t===t);
   find(g,1,1,c=>c.t==='杀');
   if(soldierHp>=2)find(g,1,1,c=>c.t==='闪');
   if(soldierHp>2)find(g,1,Math.min(soldierHp-2,2),c=>c.t!=='无懈可击');
   // 保留原教学开局的第一张摸牌和默认四体力时的随机序列。
   const [flash]=g.pile.splice(g.pile.findIndex(c=>c.t==='闪'),1);
   if(soldierHp>4)draw(g,1,soldierHp-4);
   g.pile.push(flash)
  }else{draw(g,0,4);draw(g,1,soldierHp)}
  log(g,'军争 160 张 · '+(demo?'教学选牌':'随机洗牌')+(soldierHp===4?'。双方各发四张，裴秀先行。':'。裴秀起手 4 张，士兵 '+soldierHp+' 点体力、起手 '+soldierHp+' 张。裴秀先行。'));start(g,true);return g
 }
 function clearTable(g){g.bin.push(...g.table.splice(0))}
 function gameover(g,w){completed(g);clearTable(g);delete g.lossSkill;delete g.zangke;delete g.handanBin;g.endStep=false;g.phase='end';g.won=w;g.pending=null;g.move=null;g.begin=null;g.spread=null;log(g,who(w)+'获胜。','gold')}
 // 用牌与打出分开。响应中使用的牌有独立的结算点，不能覆盖外层锦囊的走图计划。
 function beginUse(g,c,walk){
  if(g.turn||!c.s)return null;
  const bonus=has(g,'闻喜')&&!g.used.includes(c.s);
  g.used.push(c.s);g.played++;
  return {s:walk?c.s:null,ask:walk==='ask',bonus}
 }
 function finishUse(g,m,resume=null){
  if(!m)return false;
  if(m.s&&m.ask&&g.phase!=='end'){
   const step=Terrain.step(map(g),g.pos,g.mask,m.s);
   if(step.path.length){
    g.pending={t:'尽览',s:m.s,bonus:!!m.bonus,resume};
    g.phase='jinlan';
    return true
   }
   log(g,'尽览 · '+dir[m.s]+'侧已到边界。');
  }else if(m.s){
   walk(g,m.s);
  }
  if(m.bonus)log(g,g.buff.name+' · 摸 '+draw(g,0,1)+' 张。','good');
  return false
 }
 // 丈八的首张材料也可能恰好是借刀或决斗，须用子牌编号区分本次主牌。
 function spearMain(g){
  return g.top?.virtual&&g.table.length===spear.cost&&g.table.every((c,i)=>c.id===g.top.subcards[i])
 }
 function borrowedSlash(g){
  return g.table[0]?.t==='借刀杀人'&&g.table.length>1&&!spearMain(g)
 }
 function reclaimable(g,c){
  return has(g,'邯郸')&&!g.usedTurn?.邯郸&&c?.kind==='锦囊'&&!dmgTrick(c.t)
 }
 function reclaim(g,c){
  (g.usedTurn??={}).邯郸=true;g.hand[0].push(c);
  log(g,'邯郸 · 回收非伤害普通锦囊 '+fmt(c)+'。','good')
 }
 function finishAction(g,forceBorrowed=false){
  // 完成所有目标和嵌套响应后，可选发动邯郸回收登记的主锦囊或己方无懈。
  const main=g.table[0],borrowed=forceBorrowed||(!g.turn&&borrowedSlash(g));
  if(main&&main.id===g.move?.handan&&reclaimable(g,main)){
   g.pending={t:'邯郸',cardId:main.id,from:'main'};g.phase='handan';return
  }
  if(g.handanBin!=null){
   const hid=g.handanBin;delete g.handanBin;
   const bc=g.bin.find(x=>x.id===hid);
   if(bc&&reclaimable(g,bc)){
    g.pending={t:'邯郸',cardId:bc.id,from:'bin'};g.phase='handan';return
   }
  }
  clearTable(g);g.pending=null;g.phase=g.turn?'ai':'play';
  if(borrowed)soldierUsed(g);
  if(g.begin){completed(g);return advance(g)}
  const m=g.move;g.move=null;
  if(finishUse(g,m))return;
  completed(g);
  if(g.endStep&&!g.turn&&g.phase==='play')return endTurnFinish(g);
 }
 function unequip(g,p,k,dest=g.bin,silent=false){
  const c=g.equip[p][k];if(!c)return;
  delete g.equip[p][k];dest.push(c);log(g,who(p)+'失去 '+fmt(c)+'。');
  if(!silent){
   onLoseCard(g,p,c,false);
   if(c.t==='白银狮子')heal(g,p,1)
  }
 }
 function takeZone(g,p,steal,id){
  const q=1-p,dest=steal?g.hand[p]:g.bin,c=board(g,q).find(x=>x.id===id);
  if(!c)return take(g,p,steal);
  if(!steal&&!(p&&!q&&has(g,'涪陵')&&c.kind!=='延时'))announce(g,q,c,'被弃');
  if(c.kind==='延时'){const list=g.judge[q];dest.push(...list.splice(list.indexOf(c),1));log(g,'移出判定区 · '+fmt(c)+'。')}
  else{
   if(!steal&&p&&!q&&has(g,'涪陵')){log(g,'涪陵 · 裴秀的装备牌不能被弃置。','good');return}
   unequip(g,q,c.kind,dest)
  }
 }
 // 只在执行指令时发送公开牌面。无懈按出牌顺序登记，不依赖处理区逆序弹出和弃牌堆的去向。
 const displays=new WeakMap();
 function announce(g,p,c,role='响应',lead=false){
  displays.get(g)?.actions?.push({lead,card:{...c,p,tag:who(p)+'·'+role}})
 }
 function asSkill(g,t,lead=true,p=0){announce(g,p,{t,asSkill:true},'视为',lead)}
 function completed(g){displays.get(g)?.actions?.push({end:true})}
 function reveal(g,p,t,card,result,good){
  const presentation=displays.get(g);
  presentation?.events?.push({p,t,card:{...card},result,good,at:presentation.actions?.length})
 }
 function flip(g,t){
  const c=top(g);if(!c)return;
  g.bin.push(c);log(g,t+'判定为 '+fmt(c)+'。');return c
 }
 function begin(g,first=false){
  g.follow=false;g.begin={first,skipPlay:false,skipDraw:false,left:g.judge[g.turn].length};g.skip=false;advance(g)
 }
 function advance(g){
  const p=g.turn,b=g.begin,c=b.left>0?g.judge[p].pop():null;
  if(c){
   announce(g,p,c,'待判',true);
   b.left--;
   g.table.push(c);
   return trick(g,{p:1-p,t:c.t,judging:true})
  }
  g.begin=null;
  if(!b.skipDraw){
   let extra=0;
   if(g.eastSea===p){extra+=1;g.eastSea=null;log(g,'东海 · '+who(p)+'摸牌阶段额外摸 1 张。',p?'foe':'good')}
   else if(!p&&g.eastSea==null&&has(g,'东海')){extra+=1;g.buff.used=true;log(g,'东海 · 裴秀摸牌阶段额外摸 1 张。','good')}
   const tr=treasure(g,p);
   if(tr==='虚妄之冕'||(!p&&g.crown&&!tr)){extra+=2;log(g,'虚妄之冕 · '+who(p)+'摸牌阶段额外摸 2 张。',p?'foe':'good')}
   if(tr==='螭纹玉佩'&&g.hp[p]>=maxHp(g,p)){extra+=2;log(g,'螭纹玉佩 · '+who(p)+'未受伤，摸牌阶段额外摸 2 张。',p?'foe':'good')}
   log(g,'摸牌阶段 · '+who(p)+'摸 '+draw(g,p,2+extra)+' 张。',p?'foe':'');
  }
  else log(g,who(p)+'跳过摸牌阶段。');
  if(b.skipPlay){
   log(g,who(p)+'跳过出牌阶段。');if(p)g.skip=true;else return endPlay(g,true)
  }
  g.phase=p?'ai':'play'
 }
 function judge(g,x,voided){
  const p=g.turn,t=x.t,c=voided?null:flip(g,t);
  if(t==='闪电'){
   if(c&&c.s==='R'&&c.r>=2&&c.r<=9){
    reveal(g,p,t,c,'闪电命中',false);
    return hurt(g,p,3,nature(t),false,false,null)
   }
   const dest=(g.judge[1-p].some(c=>c.t==='闪电')||(p===1&&has(g,'益州')))?p:1-p;
   // 传给对方的新牌后放先判。若双闪电或益州不能转移，留在本方但排到待判牌之后。
   const bolt=g.table.pop();
   if(c)reveal(g,p,t,c,dest===p?'未命中 · 留置':'未命中 · 移至'+who(dest),true);
   if(dest===p)g.judge[p].unshift(bolt);else g.judge[dest].push(bolt);
   log(g,dest===p?'闪电本次留置。':'闪电移至'+who(dest)+'的判定区。')
  }
  if(c&&t==='乐不思蜀'){
   const pass=c.s==='L';
   if(!pass)g.begin.skipPlay=true;
   reveal(g,p,t,c,pass?'正常出牌':'跳过出牌阶段',pass)
  }
  if(c&&t==='兵粮寸断'){
   const pass=c.s==='D';
   if(!pass)g.begin.skipDraw=true;
   reveal(g,p,t,c,pass?'正常摸牌':'跳过摸牌阶段',pass)
  }
  finishAction(g)
 }
 function hurt(g,p,n,element='',ignore=false,spread=false,src=null){
  if(!p&&spread&&element&&has(g,'安定')){log(g,'安定 · 防止了传导的属性伤害。','good');return afterDamage(g)}
  if(!p&&element&&has(g,'朱提')&&!g.usedTurn?.朱提){(g.usedTurn??={}).朱提=true;log(g,'朱提 · 将属性伤害改为回复 '+n+' 点体力。','good');heal(g,0,n);return afterDamage(g)}
  const a=ignore?'':armor(g,p);
  if(a==='藤甲'&&element==='火')n++;
  if(a==='白银狮子')n=1;
  if(element&&g.chain[p]){
   g.chain[p]=false;
   if(!spread&&g.chain[1-p])g.spread={p:1-p,n,element,...(src!=null?{src}:{})}
  }
  g.hp[p]-=n;log(g,who(p)+'受到 '+n+' 点'+({火:'火焰',雷:'雷电'}[element]||'')+'伤害。','bad');
  if(element==='火'&&has(g,'滇池')&&!g.usedTurn?.滇池&&g.hp[p]>0){
   (g.usedTurn??={}).滇池=true;g.hp[p]--;log(g,'滇池 · 火焰伤害后令'+who(p)+'再失去 1 点体力。','good');
  }
  if(g.hp[p]<=0&&has(g,'玄菟')&&!g.usedTurn?.玄菟&&g.table.length){
   // 借刀伤害来自被迫使用的杀，决斗伤害则来自决斗本身，打出的杀不归入其中。
   const lethal=borrowedSlash(g)?g.table.splice(1):g.table.splice(0,spearMain(g)?spear.cost:1);
   (g.usedTurn??={}).玄菟=true;g.hand[0].push(...lethal);
   log(g,'玄菟 · 获得濒死牌 '+lethal.map(fmt).join('、')+'。','good')
  }
  if(p){
   if(!soldierRescue(g))return
  }else{
   if(has(g,'谯县'))log(g,'谯县 · 受伤后摸 '+draw(g,0,1)+' 张。','good');
   if(src===1&&has(g,'牂牁'))g.zangke=true;
   if(g.hp[0]<=0){if(!g.hand[0].some(c=>['桃','酒'].includes(c.t)))return gameover(g,1);g.phase='rescue';return}
  }
  afterDamage(g)
 }
 function afterDamage(g){
  // 失去体力是发动成本。自救和尽览全部完成后才继续效果，且只继续一次。
  if(g.zangke){
   delete g.zangke;
   if(has(g,'牂牁')&&(g.hand[0].length||Object.keys(g.equip[0]).length)&&(g.hand[1].length||Object.keys(g.equip[1]).length)){
    g.pending={t:'牂牁',step:'own'};g.phase='zangke';return
   }
  }
  if(g.lossSkill){
   const k=g.lossSkill;delete g.lossSkill;
   if(k==='南涪'){
    g.pending=null;g.phase='play';log(g,'南涪 · 视为使用【杀】。','gold');
    return skillSlash(g)
   }
   if(k==='句町')log(g,'句町 · 摸 '+draw(g,0,3)+' 张牌。','good')
  }
  if(g.spread){const {p,n,element,src}=g.spread;g.spread=null;log(g,'连环传递伤害。');return hurt(g,p,n,element,false,true,src??null)}
  finishAction(g)
 }
 function duel(g){
  if(has(g,'沛县')||(has(g,'玉门')&&g.chain[1]))return hurt(g,1,1,'',false,false,0);
  const c=soldierSha(g,'决斗');
  if(!c)return hurt(g,1,1,'',false,false,0);
  const round=(g.pending?.duelRound||1)+1;
  g.pending={t:'决斗',need:'杀',n:1,p:1,duelRound:round,counterCard:fmt(c)};g.phase='answer'
 }
 const hasFreeNext=(g,p)=>g.freeNext===p||(p===0&&g.freeNext===true);
 const limit=(g,p=g.turn)=>weapon(g,p)==='诸葛连弩'||(!p&&has(g,'武都'))||hasFreeNext(g,p)||(p&&g.foeInf)?Infinity:1;
 const canSlash=(g,p)=>hasFreeNext(g,p)||distance(g,p)<=reach(g,p);
 function skillCardReason(g,c,spec){
  if(!spec)return '当前不能选牌';
  const f=spec.filter;
  if(f==='equip'&&!gear(c.t))return '请选择装备牌';
  if(f==='weapon'&&kindOf(c.t)!=='武器')return '请选择武器牌';
  if(f==='trick'&&kindOf(c.t)!=='锦囊')return '请选择锦囊牌';
  if(f==='black'){
   if(!'DR'.includes(c.s))return '请选择黑色牌';
   if(spec.t==='凉州'&&!canSlashAfterDrop(g,c))return '弃用该装备后目标超出攻击范围';
  }
  return ''
 }
 function qixianCan(g,c,mode){
  if(!c||!gear(c.t))return false;
  if(mode==='dismantle')return canTake(g,1);
  if(mode==='sha'){
   if(g.slash>=limit(g,0)&&!g.follow)return false;
   if(hasFreeNext(g,0))return true;
   const dropEq=g.equip[0][c.kind]===c;
   const dist=Math.max(1,1+Number(!!g.equip[1].防御马)-Number(!!g.equip[0].进攻马&&!(dropEq&&c.kind==='进攻马')));
   const rch=dropEq&&c.kind==='武器'?1:reach(g,0);
   return dist<=rch
  }
  return false
 }
 function reason(g,c,convert=false){
  if(!c)return '请选择一张牌';
  if(['exchange','discard','show','pair'].includes(g.phase))return '';
  if(g.phase==='axe')return c===g.equip[0].武器?'不能弃置发动中的贯石斧':'';
  if(g.phase==='zangke')return g.pending?.step==='own'?'':'请在弹窗中选牌';
  if(g.phase==='skillpick')return g.pending?.mode==='cards'?skillCardReason(g,c,g.pending):'请在弹窗中确认';
  if(g.phase==='fire')return c.s===g.pending.s?'':'请选择与展示牌相同的花色';
  if(g.phase==='counter')return c.t==='无懈可击'?'':'请打出无懈可击';
  if(g.phase==='borrow')return isSha(c.t)?'':'请选择一张杀';
  if(g.phase==='rescue')return ['桃','酒'].includes(c.t)?'':'自救需要桃或酒';
  if(g.phase==='answer')return match(c,g.pending.need)?'':'请打出'+g.pending.need;
  if(g.phase!=='play')return '正在结算';
  if(convert&&(!has(g,'凉州')||!'DR'.includes(c.s)))return '请选择一张黑色牌';
  return playReason(g,0,convert?'杀':c.t)
 }
 // 双方共用出牌条件，士兵只在合法候选中按优先级选择。
 function playReason(g,p,t){
  const q=1-p;
  if(isSha(t)&&g.slash>=limit(g,p)&&!g.follow)return '已用完本回合的杀';
  if(isSha(t)&&!canSlash(g,p))return '目标超出攻击范围';
  if(specs[t]?.passive)return t==='闪'?'受到攻击时才能用闪':'仅在响应锦囊时可用';
  if(t==='桃'&&g.hp[p]>=maxHp(g,p))return '体力已满';
  if(t==='酒'&&g.wine&&!(!p&&has(g,'武都'))&&!hasFreeNext(g,p))return '本回合已用过酒';
  if(['顺手牵羊','过河拆桥'].includes(t)&&!canTake(g,q))return '对方没有可选的牌';
  if(['顺手牵羊','兵粮寸断'].includes(t)&&!hasFreeNext(g,p)&&distance(g,p)>1)return '与对方的距离超过 1';
  if(t==='火攻'&&!g.hand[q].length&&(p||g.hand[p].length<2))return '场上没有可供火攻的手牌目标';
  if(t==='借刀杀人'&&(!weapon(g,q)||!canSlash(g,q)))return '对方须有武器且可对你使用杀';
  if(kindOf(t)==='延时'&&(t==='闪电'?p:q)===0&&has(g,'益州'))return '益州 · 裴秀不能成为延时锦囊目标';
  if(kindOf(t)==='延时'&&g.judge[t==='闪电'?p:q].some(x=>x.t===t))return '判定区已有同名牌';
  return ''
 }
 function skillSlash(g){
  asSkill(g,'杀');
  const power=g.drunk?2:1;g.drunk=false;
  return strike(g,0,'杀',{virtual:true,t:'杀'},power)
 }
 function soldierDiscardOne(g,prefix){
  if(g.hand[1].length){
   const c=g.hand[1].slice().sort((a,b)=>value(a)-value(b))[0];
   remove(g,1,c);log(g,prefix+'士兵弃置 '+fmt(c)+'。','foe');return c
  }
  const eqs=Object.keys(g.equip[1]);
  if(eqs.length){
   const order=['进攻马','防御马','防具','武器','宝物'];
   const k=(g.equip[1].防具?.t==='白银狮子'&&g.hp[1]<maxHp(g,1))?'防具':(order.find(x=>g.equip[1][x])||eqs[0]);
   const c=g.equip[1][k];unequip(g,1,k);log(g,prefix+'士兵无手牌，弃置装备 '+fmt(c)+'。','foe');return c
  }
  return null
 }
 function strike(g,p,t,c,power=1,fanDecided=false){
  const q=1-p,sha=isSha(t);
  if(sha&&p&&!fanDecided){
   if(g.qinzhou||has(g,'秦州'))return protect(g,t);
   if(has(g,'京兆')&&g.foeUsedDmg){log(g,'京兆 · 本回合士兵已用伤害锦囊，此杀无效。','good');return finishAction(g)}
   g.foeUsedSha=true;
   if(has(g,'梁州'))soldierDiscardOne(g,'梁州 · ');
  }
  const w=weapon(g,p);
  if(t==='杀'&&w==='朱雀羽扇'&&!fanDecided){
   if(!p){
    g.pending={p:0,t:'杀',power,black:!!(c.black||['D','R'].includes(c.s))};g.phase='fan';return
   }
   const avoidFire=(has(g,'朱提')&&!g.usedTurn?.朱提)||(g.chain[0]&&g.chain[1]&&g.hp[1]<=1&&armor(g,1)==='藤甲');
   if(!avoidFire){t='火杀';log(g,'朱雀羽扇 · 士兵将此杀转为火杀。','foe')}
  }
  const ignore=sha&&w==='青釭剑',a=ignore?'':armor(g,q);
  const noCancel=!p&&(
   (sha&&has(g,'宁州'))||
   (sha&&nature(t)&&has(g,'带方'))||
   (has(g,'玉门')&&g.chain[1])||
   (!sha&&has(g,'沛县'))
  );
  if((a==='仁王盾'&&sha&&(c.black||['D','R'].includes(c.s)))||(a==='藤甲'&&['杀','万箭齐发','南蛮入侵'].includes(t))){
   log(g,a+'使'+t+'无效。');return finishAction(g)
  }
  const need=t==='南蛮入侵'?'杀':'闪',element=nature(t);
  const x={p,t,need,n:power,element,ignore,loss:(!p&&sha&&has(g,'宁州'))};
  if(noCancel)return hit(g,x);
  if(need==='闪'&&a==='八卦阵'){
   const card=flip(g,'八卦阵'),red=['L','U'].includes(card?.s);
   if(card)reveal(g,q,a,card,red?'视为打出闪':'仍需出闪',red);
   if(red){
    asSkill(g,'闪',false,q);
    if(!p&&sha)soldierUsed(g);
    return missed(g,x)
   }
  }
  if(p){g.pending=x;g.phase='answer';return}
  if(need==='杀')return soldierSha(g,t)?missed(g,x):hit(g,x);
  const dodge=g.hand[1].find(y=>match(y,need));
  if(!dodge)return hit(g,x);
  announce(g,1,dodge);remove(g,1,dodge);log(g,'士兵'+(sha?'使用':'打出')+' '+fmt(dodge)+'。','foe');
  if(sha)soldierUsed(g);
  missed(g,x)
 }
 function missed(g,x){
  const p=x.p,w=weapon(g,p);
  if(isSha(x.t)){
   if(w==='贯石斧'&&axePool(g,p).length>=2){
    if(!p){g.phase='axe';g.pending=x;return}
    const wantAxe=g.hand[1].length>=4||(g.aiMode!=='standard'&&(x.n>=2||g.hp[0]<=x.n)&&axePool(g,1).length>=2);
    if(wantAxe){
     const pool=g.hand[1].slice().sort((a,b)=>value(a)-value(b));
     const dropped=pool.splice(0,2);
     dropped.forEach(c=>remove(g,1,c));
     while(dropped.length<2){
      const eq=Object.values(g.equip[1]).find(c=>c!==g.equip[1].武器);
      if(!eq)break;unequip(g,1,eq.kind);dropped.push(eq)
     }
     for(const c of dropped)announce(g,1,c,'弃置');
     log(g,'士兵弃置 '+dropped.map(fmt).join('、')+'，贯石斧强制命中！','foe');
     return hit(g,x)
    }
   }
   if(w==='青龙偃月刀'&&p===g.turn){g.follow=true;log(g,'青龙偃月刀 · 可继续出杀。')}
   if(!p&&has(g,'敦煌'))log(g,'敦煌 · 杀被抵消摸 '+draw(g,0,1)+' 张。','good')
  }
  finishAction(g)
 }
 function hit(g,x,force=false){
  const {p,t,n,element,ignore,loss}=x,q=1-p;
  let points=n;
  if(isSha(t)){
   const w=weapon(g,p);
   if(w==='寒冰剑'&&!p&&!force&&(g.hand[1].length||Object.keys(g.equip[1]).length)){
    g.pending=x;g.phase='ice';return
   }
   if(w==='古锭刀'&&!g.hand[q].length)points++;
   if(w==='麒麟弓'&&!(p&&!q&&has(g,'涪陵'))&&(g.equip[q].防御马||g.equip[q].进攻马)){
    if(!p&&!x.qilinDone){
     g.pending={...x,qilinDone:true};g.phase='qilin';return
    }
    if(p)unequip(g,q,g.equip[q].防御马?'防御马':'进攻马')
   }
  }
  if(loss)return loseHp(g,q,points);
  hurt(g,q,points,element,ignore,false,p)
 }
 // 无懈链中的牌先留在处理区，不能被中途洗回或选作五谷明牌。
 function counter(g,x,p,c,walk=false){
  announce(g,p,c,'无懈');
  remove(g,p,c,g.table);
  (x.counters??=[]).push({p,move:p?null:beginUse(g,c,walk)});
  const what=x.negated?'无懈可击':x.t;
  x.negated=!x.negated;
  log(g,who(p)+'使用 '+fmt(c)+'，抵消'+what+'。',p?'foe':'good')
 }
 function trick(g,x){
  if(!x.p&&!x.judging&&has(g,'沛县'))return resolve(g,x,false);
  // 每个目标单独开始一条反制链。电脑保护自己，或阻止对手获益。
  const favor=x.remaining?
   (x.t==='铁索连环'&&!g.chain[x.target]?1-x.target:x.target):
   (x.t==='火攻'&&x.target===x.p?(g.chain[0]&&g.chain[1]?x.p:1-x.p):x.p);
  const yumenBlocksAi=!x.p&&!x.judging&&has(g,'玉门')&&g.chain[1];
  if(!!favor===!!x.negated&&!yumenBlocksAi){
   const ai=g.hand[1].find(c=>c.t==='无懈可击');
   // 裴秀满血且明牌在士兵手里都有同名牌时，保留无懈应对后续攻击。
   const keep=x.t==='五谷丰登'&&!x.counters?.length&&g.hp[0]>=maxHp(g,0)&&
    g.table.slice(harvestBase(g,x)).every(c=>g.hand[1].some(y=>y.t===c.t));
   if(ai&&!keep)counter(g,x,1,ai);
  }
  const aiStopped=!!favor===!!x.negated;
  // 己方回合非判定锦囊允许自己无懈自己（如拆/顺/无中自无懈走图，或双无懈反制后再走图）。
  const canAskMe=g.hand[0].some(c=>c.t==='无懈可击')&&(!aiStopped||(!g.turn&&!x.judging&&!g.skipSelfWuxie));
  if(canAskMe){
   g.pending=x;g.phase='counter';return
  }
  resolve(g,x,x.negated)
 }
 // 五谷明牌紧跟实体成本。旧档和普通五谷只保留一张，广陵保留两张子牌。
 function harvestBase(g,x=g.pending){return x?.base===2?2:1}
 function nextTarget(g,x){
  const {p,t,remaining,base}=x;
  if(!remaining.length||t==='五谷丰登'&&g.table.length<=harvestBase(g,x))return finishAction(g);
  const [target,...rest]=remaining;
  return trick(g,{p,t,target,remaining:rest,negated:false,...(base===2?{base}:{})})
 }
 function harvest(g,index,x=g.pending){
  const base=harvestBase(g,x);
  if(index!==0&&index!==1||!g.table[index+base])return;
  const c=g.table.splice(index+base,1)[0];
  g.hand[x.target].push(c);log(g,who(x.target)+'取走 '+fmt(c)+'。');
  nextTarget(g,x)
 }
 function groupEffect(g,x,voided){
  const {t,target}=x;
  if(!voided){
   if(t==='五谷丰登'){
    const base=harvestBase(g,x);
    if(!target&&g.table.length>base+1){g.pending=x;g.phase='harvest';return}
    return harvest(g,g.table.length===base+2&&value(g.table[base+1])>value(g.table[base])?1:0,x)
   }
   if(t==='桃园结义')heal(g,target,1);
   if(t==='铁索连环'){
    g.chain[target]=!g.chain[target];
    log(g,who(target)+(g.chain[target]?'进入':'解除')+'连环状态。')
   }
  }
  nextTarget(g,x)
 }
 function resolve(g,x,voided=false){
  const {p,t}=x,q=1-p;
  g.pending=null;
  while(x.counters?.length){
   const step=x.counters.pop();
   const c=g.table.pop();
   // 有已登记的主牌时保留本回合次数，否则记录己方无懈，在结算完时询问是否回收。
   g.bin.push(c);
   if(!step.p&&g.move?.handan==null&&g.handanBin==null&&reclaimable(g,c))g.handanBin=c.id;
   finishUse(g,step.move);
   if(step.p)soldierUsed(g)
  }
  if(x.remaining)return groupEffect(g,x,voided);
  if(x.judging)return judge(g,x,voided);
  if(voided)return finishAction(g);
  if(t==='无中生有')log(g,who(p)+'摸 '+draw(g,p,2)+' 张。');
  if(t==='顺手牵羊'||t==='过河拆桥'){
   if(!p&&board(g,1).length){g.phase='target';g.pending=x;return}
   const pickId=p&&g.aiMode!=='standard'?pickSoldierZoneTarget(g,t==='顺手牵羊'):(g.hand[q].length?-1:board(g,q)[0]?.id);
   takeZone(g,p,t==='顺手牵羊',pickId)
  }
  if(t==='火攻'){
   const tgt=x.target??q;
   if(!g.hand[tgt].length){log(g,'目标已无手牌，火攻结束。');return finishAction(g)}
   if(tgt===0){g.phase='show';g.pending={...x,target:0};return}
   const card=g.hand[1][Math.floor(rng(g)*g.hand[1].length)];
   announce(g,1,card,'展示');log(g,'士兵展示 '+fmt(card)+'。');
   if(g.hand[0].some(c=>c.s===card.s)){g.phase='fire';g.pending={...x,target:1,s:card.s,shown:fmt(card)};return}
   log(g,'没有同花色手牌，火攻结束。')
  }
  if(t==='借刀杀人'){
   if(p){g.phase='borrow';g.pending=x;return}
   const c=soldierSha(g,'借刀杀人');
   if(c)return strike(g,1,c.t,c)
   unequip(g,1,'武器',g.hand[0])
  }
  if(t==='决斗'){
   if(!p)return duel(g);
   g.pending={p,t,need:'杀',n:1,duelRound:1};g.phase='answer';return
  }
  if(t==='南蛮入侵'||t==='万箭齐发')return strike(g,p,t,g.table[0]);
  finishAction(g)
 }
 function protect(g,t){
  g.qinzhou=false;if(g.buff?.key==='秦州')g.buff.used=true;log(g,'秦州 · 抵消了'+t+'。','good');return finishAction(g)
 }
 function play(g,p,c,move=true,convert=false,mode=''){
  const t=convert?'杀':c.t,q=1-p;
  if(!p){
   if(convert&&g.buff?.key==='凉州')g.buff.used=true;
   if(hasFreeNext(g,0))g.freeNext=null;
   g.move=beginUse(g,c,move)
  }else{
   if(hasFreeNext(g,1))g.freeNext=null;
   g.aiPlays++
  }
  g.top={...c,p,t};
  announce(g,p,g.top,gear(t)?'装备':'出牌',true);
  if(!c.virtual){
   if(g.equip[p][c.kind]===c)unequip(g,p,c.kind,g.table);
   else remove(g,p,c,g.table);
   log(g,who(p)+'使用 '+fmt(c)+(convert?'当杀':'')+'。',p?'foe':'gold')
  }
  if(!p&&has(g,'成都')&&!g.usedTurn?.成都&&(gear(t)||['桃','酒','无中生有','闪电'].includes(t)||(t==='铁索连环'&&mode!=='')||(t==='火攻'&&mode==='self'))){
   (g.usedTurn??={}).成都=true;log(g,'成都 · 对自己用牌后摸 '+draw(g,0,1)+' 张。','good');
  }
  if(!p&&g.move&&!c.virtual&&reclaimable(g,c))g.move.handan=c.id;
  const power=isSha(t)&&g.drunk?2:1;
  if(isSha(t)){if(!g.follow&&!g.endStep)g.slash++;g.drunk=false}
  g.follow=false;
  if(p&&(g.qinzhou||has(g,'秦州'))&&!isSha(t)&&attack(t))return protect(g,t);
  if(p&&dmgTrick(t)){
   if(has(g,'京兆')&&g.foeUsedSha){log(g,'京兆 · 本回合士兵已用杀，'+t+'无效。','good');return finishAction(g)}
   g.foeUsedDmg=true;
  }
  if(gear(t)){
   unequip(g,p,c.kind);g.equip[p][c.kind]=g.table.pop()
  }else if(kindOf(t)==='延时'){
   g.judge[t==='闪电'?p:q].push(g.table.pop())
  }else if(isSha(t))return strike(g,p,t,c,power);
  else if(t==='酒'){g.wine=true;g.drunk=true}
  else if(t==='桃')heal(g,p,1);
  else if(t==='五谷丰登'){
   for(let i=0;i<2;i++){const card=top(g);if(card)g.table.push(card)}
   log(g,'五谷丰登 · '+(g.table.slice(1).map(fmt).join('、')||'无可展示的牌')+'。');
   return nextTarget(g,{p,t,remaining:[p,q]})
  }else if(t==='桃园结义'){
   return nextTarget(g,{p,t,remaining:[p,q].filter(side=>g.hp[side]<maxHp(g,side))})
  }else if(t==='铁索连环'){
   return nextTarget(g,{p,t,remaining:mode==='self'?[p]:mode==='both'?[p,q]:[q]})
  }else if(t==='火攻'){
   const target=mode==='self'?p:(g.hand[q].length?q:p);
   return trick(g,{p,t,target})
  }else if(kindOf(t)==='锦囊')return trick(g,{p,t});
  finishAction(g)
 }
 function endPlay(g,skipped=false){
  if(!skipped&&treasure(g,0)==='螭纹玉佩'&&g.hp[0]>0){
   if(g.hp[0]<maxHp(g,0)){log(g,'螭纹玉佩 · 出牌阶段结束，裴秀回复 1 点体力。','good');heal(g,0,1)}
   else log(g,'螭纹玉佩 · 出牌阶段结束，裴秀体力已满。');
  }
  if(g.hand[0].length>handLimit(g,0)&&!has(g,'陈留'))g.phase='discard';else pick(g)
 }
 function endTurnFinish(g){
  g.endStep=false;g.pending=null;g.follow=false;
  g.turn=1;g.phase='ai';g.slash=0;g.wine=false;g.drunk=false;g.aiPlays=0;g.usedTurn={};g.foeUsedSha=false;g.foeUsedDmg=false;
  begin(g)
 }
 function ensurePile(g,n){
  if(g.pile.length<n&&g.bin.length){
   const rest=shuffle(g,g.bin);g.bin=[];
   g.pile=rest.concat(g.pile);
   log(g,'弃牌堆洗回牌堆底。')
  }
 }
 function peekTopCards(g,n){
  ensurePile(g,n);
  const cnt=Math.min(n,g.pile.length);
  return g.pile.slice(g.pile.length-cnt).reverse()
 }
 function pick(g){
  if(g.buff)log(g,'临时技能「'+g.buff.name+'」到期。');
  g.buff=null;g.qinzhou=false;g.xuzhou=false;
  if(g.freeNext===0||g.freeNext===true)g.freeNext=null;
  g.phase='choice';g.offers=shuffle(g,g.pool.slice()).slice(0,3)
 }
 function finishMianzhu(g,takeIds){
  const x=g.pending;if(!x||x.t!=='绵竹')return;
  const n=x.cardIds.length;
  const topSlice=g.pile.splice(g.pile.length-n,n);
  const byId=new Map(topSlice.map(c=>[c.id,c]));
  const pickSet=new Set(takeIds);
  const got=[],rest=[];
  for(const id of x.cardIds){
   const card=byId.get(id);if(!card)continue;
   if(pickSet.has(id)){got.push(card);g.hand[0].push(card)}
   else rest.push(card)
  }
  g.pile.push(...rest.reverse());
  log(g,'绵竹 · 回合结束观顶三牌，获得 '+(got.length?got.map(fmt).join('、'):'0 张')+'。',got.length?'good':'');
  g.pending=null;
  // 旧版选牌断点在茂著之前，读档后仍须保留当回合的选技机会。
  if(!g.endStep)return pick(g);
  endTurnFinish(g)
 }
 function finishStargaze(g){
  const x=g.pending;if(!x||x.t!=='琅琊')return;
  const n=x.topIds.length+x.botIds.length;
  const topSlice=g.pile.splice(g.pile.length-n,n);
  const byId=new Map(topSlice.map(c=>[c.id,c]));
  const topCards=x.topIds.map(id=>byId.get(id)).filter(Boolean);
  const botCards=x.botIds.map(id=>byId.get(id)).filter(Boolean);
  g.pile.unshift(...botCards);
  g.pile.push(...topCards.slice().reverse());
  log(g,'琅琊 · 观星排布：牌堆顶（先摸在前）'+(topCards.length?topCards.map(fmt).join('、'):'无')+'；牌堆底 '+(botCards.length?botCards.map(fmt).join('、'):'无')+'。','good');
  g.pending=null;
  endTurnFinish(g)
 }
 function enterAcquireSkill(g,k){
  g.endStep=true;
  if(k==='绵竹'){
   g.buff.used=true;
   const peek=peekTopCards(g,3);
   if(!peek.length){log(g,'绵竹 · 牌堆无牌可观。');return endTurnFinish(g)}
   const seen=new Set(),pickIds=[];
   for(const c of peek){const bk=bigKind(c);if(!seen.has(bk)){seen.add(bk);pickIds.push(c.id)}}
   g.phase='mianzhu';
   g.pending={t:'绵竹',cardIds:peek.map(c=>c.id),pickIds};
   return
  }
  if(k==='琅琊'){
   const peek=peekTopCards(g,5);
   if(!peek.length){g.buff.used=true;log(g,'琅琊 · 牌堆无牌可观。');return endTurnFinish(g)}
   g.buff.used=true;g.phase='stargaze';
   g.pending={t:'琅琊',topIds:peek.map(c=>c.id),botIds:[]};
   return
  }
  if(k==='襄阳'){
   const opts=moveOptions(g);
   if(!opts.length){g.buff.used=true;log(g,'襄阳 · 场上没有可合法移动的牌。');return endTurnFinish(g)}
   g.phase='skillpick';g.pending={t:'襄阳',mode:'board'};return
  }
  // 需选牌的回合结束获技技能
  if(k==='渤海'){
   const hasW=g.hand[0].some(c=>kindOf(c.t)==='武器')||!!g.equip[0].武器;
   if(!hasW){g.buff.used=true;log(g,'渤海 · 没有可弃置的武器牌，跳过发动。');return endTurnFinish(g)}
   g.phase='skillpick';g.pending={t:'渤海',mode:'cards',min:1,max:1,allowEquip:true,filter:'weapon'};return
  }
  if(k==='弘农'){
   const hasEq=g.hand[0].some(c=>gear(c.t))||Object.keys(g.equip[0]).length>0;
   if(!hasEq){g.buff.used=true;log(g,'弘农 · 没有可重铸的装备牌，跳过发动。');return endTurnFinish(g)}
   g.phase='skillpick';g.pending={t:'弘农',mode:'cards',min:1,max:99,allowEquip:true,filter:'equip'};return
  }
  if(k==='南阳'){
   const hasTr=g.hand[0].some(c=>kindOf(c.t)==='锦囊');
   if(!hasTr){g.buff.used=true;log(g,'南阳 · 没有可重铸的锦囊牌，跳过发动。');return endTurnFinish(g)}
   g.phase='skillpick';g.pending={t:'南阳',mode:'cards',min:1,max:1,allowEquip:false,filter:'trick'};return
  }
  if(k==='凉州'){
   const blacks=[...g.hand[0],...Object.values(g.equip[0])].filter(c=>'DR'.includes(c.s)&&canSlashAfterDrop(g,c));
   if(!blacks.length){g.buff.used=true;log(g,'凉州 · 没有可用的黑色牌或目标超出攻击范围，跳过发动。');return endTurnFinish(g)}
   g.phase='skillpick';g.pending={t:'凉州',mode:'cards',min:1,max:1,allowEquip:true,filter:'black'};return
  }
  if(k==='广陵'){
   if(g.hand[0].length+Object.keys(g.equip[0]).length<2){g.buff.used=true;log(g,'广陵 · 牌数不足两张，跳过发动。');return endTurnFinish(g)}
   g.phase='skillpick';g.pending={t:'广陵',mode:'cards',min:2,max:2,allowEquip:true,filter:'any'};return
  }
  if(k==='荆州'){
   if(!g.hand[0].length){g.buff.used=true;log(g,'荆州 · 没有可交出的手牌，跳过发动。');return endTurnFinish(g)}
   g.phase='skillpick';g.pending={t:'荆州',mode:'cards',min:1,max:99,allowEquip:false,filter:'any'};return
  }
  if(k==='合肥'){
   if(!(g.hand[0].length+Object.keys(g.equip[0]).length)){g.buff.used=true;log(g,'合肥 · 没有可弃置的牌，跳过发动。');return endTurnFinish(g)}
   g.phase='skillpick';g.pending={t:'合肥',mode:'cards',min:1,max:2,allowEquip:true,filter:'any'};return
  }
  if(k==='居巢'){
   if(!(g.hand[0].length+Object.keys(g.equip[0]).length)||!canTake(g,1)){g.buff.used=true;log(g,'居巢 · 双方须各有可弃置的牌，跳过发动。');return endTurnFinish(g)}
   g.phase='skillpick';g.pending={t:'居巢',mode:'cards',min:1,max:1,allowEquip:true,filter:'any'};return
  }
  if(k==='庐江'){
   if(!g.hand[0].length||!g.hand[1].length){g.buff.used=true;log(g,'庐江 · 双方须均有手牌才能拼点，跳过发动。');return endTurnFinish(g)}
   g.phase='skillpick';g.pending={t:'庐江',mode:'cards',min:1,max:1,allowEquip:false,filter:'any'};return
  }
  // 需选目标的回合结束获技技能
  if(['天水','东莱','东海','寿春','临邛','汝南'].includes(k)){
   if(k==='天水'&&!g.hand[0].length&&!g.hand[1].length){g.buff.used=true;log(g,'天水 · 双方均无手牌，跳过发动。');return endTurnFinish(g)}
   if(k==='临邛'&&!(g.hand[0].length+Object.keys(g.equip[0]).length)&&!canTake(g,1)){g.buff.used=true;log(g,'临邛 · 双方均无可弃置的牌，跳过发动。');return endTurnFinish(g)}
   g.phase='skillpick';g.pending={t:k,mode:'target'};return
  }
  // 其余可选直接确认类回合结束获技技能
  const blocked=(
   (k==='司州'&&!g.hand[1].length&&'士兵没有手牌')||
   (k==='青州'&&!g.hand[0].length&&'没有手牌可弃')||
   (k==='冯翊'&&g.hp[0]>=maxHp(g,0)&&'体力已满')||
   (k==='扬州'&&g.hp[1]>=maxHp(g,1)&&'士兵体力已满')||
   (k==='豫州'&&(g.chain[0]||g.hp[1]>=g.hp[0]||g.hp[1]>=maxHp(g,1))&&'不满足连环或回复条件')||
   (k==='彭城'&&!canTake(g,1)&&'士兵没有可交出的牌')||
   (k==='范阳'&&!canSlash(g,0)&&'士兵超出攻击范围')||
   (k==='南涪'&&(!canSlash(g,0)||(g.hp[0]<=1&&!g.hand[0].some(c=>['桃','酒'].includes(c.t))))&&'超出攻击范围或体力不足')||
   (k==='句町'&&g.hp[0]<=1&&!g.hand[0].some(c=>['桃','酒'].includes(c.t))&&'体力不足以自救')
  );
  if(blocked){g.buff.used=true;log(g,k+' · '+blocked+'，跳过发动。');return endTurnFinish(g)}
  g.phase='skillpick';g.pending={t:k,mode:'confirm'};
 }
 function canSlashAfterDrop(g,c){
  if(hasFreeNext(g,0))return true;
  const dropEq=c&&g.equip[0][c.kind]===c;
  const dist=Math.max(1,1+Number(!!g.equip[1].防御马)-Number(!!g.equip[0].进攻马&&!(dropEq&&c.kind==='进攻马')));
  const rch=dropEq&&c.kind==='武器'?1:reach(g,0);
  return dist<=rch
 }
 function dropOwnCard(g,x,dest=g.bin,silent=false){
  if(g.equip[0][x.kind]===x)unequip(g,0,x.kind,dest,silent);
  else remove(g,0,x,dest,silent);
 }
 function choose(g,index){
  if(!Number.isInteger(index)||index<0||index>=g.offers.length)return;
  const b=g.offers[index];
  g.buff={...b,used:false};g.offers=[];log(g,'茂著 · 选择「'+b.name+'」（'+talents[b.key][0]+'），持续至下回合结束。','gold');
  const k=b.key,tm=skillTiming(k);
  if(tm==='instant'){
   g.buff.used=true;
   if(k==='冀州'){log(g,'冀州 · 从牌堆获得 '+find(g,0,1,c=>c.t==='万箭齐发',true)+' 张【万箭齐发】。','good')}
   else if(k==='雁门'){const a=find(g,0,1,c=>kindOf(c.t)==='武器',true),m=find(g,0,1,c=>kindOf(c.t)==='进攻马',true);log(g,'雁门 · 从牌堆获得武器×'+a+'、进攻马×'+m+'。','good')}
   else if(k==='武乡'){log(g,'武乡 · 从牌堆获得 '+find(g,0,1,c=>c.t==='火攻',true)+' 张【火攻】。','good')}
   else if(k==='常山'){log(g,'常山 · 从牌堆获得 '+find(g,0,2,c=>c.t==='闪',true)+' 张【闪】。','good')}
   else if(k==='居延'){
    const got=[],ranges=new Set();
    for(let i=g.pile.length-1;i>=0&&got.length<3;i--){
     const c=g.pile[i];if(kindOf(c.t)==='武器'&&!ranges.has(range[c.t])){ranges.add(range[c.t]);got.push(g.pile.splice(i,1)[0])}
    }
    g.hand[0].push(...got);log(g,'居延 · 从牌堆获得 '+got.map(fmt).join('、')+'。','good')
   }else if(k==='陇西'){log(g,'陇西 · 从牌堆获得 '+find(g,0,1,c=>kindOf(c.t)==='防御马',true)+' 张防御坐骑。','good')}
   else if(k==='北海'){const need=Math.max(0,maxHp(g,0)-g.hand[0].length);log(g,'北海 · 将手牌摸至体力上限，摸 '+draw(g,0,need)+' 张。','good')}
   else if(k==='临淄'){
    const got=[];
    while(got.length<3){const ids=[];g.bin.forEach((c,i)=>{if(c.s==='D')ids.push(i)});if(!ids.length)break;got.push(g.bin.splice(ids[Math.floor(rng(g)*ids.length)],1)[0])}
    g.hand[0].push(...got);log(g,'临淄 · 从弃牌堆获得 '+got.length+' 张梅花牌'+(got.length?'（'+got.map(fmt).join('、')+'）':'')+'。','good')
   }else if(k==='乐安'){const a=find(g,0,1,c=>c.t==='火杀'||c.t==='雷杀',true),l=find(g,0,1,c=>c.t==='铁索连环',true);log(g,'乐安 · 从牌堆获得属性杀×'+a+'、铁索连环×'+l+'。','good')}
   else if(k==='温县'){g.maxHp=[maxHp(g,0)+1,maxHp(g,1)];heal(g,0,1);const c=conjure(g,0,'虚妄之冕');log(g,'温县 · 体力上限+1并回复1点，获得宝物 '+fmt(c)+'（出牌装备后摸牌+2、手牌上限−1）。','good')}
   else if(k==='泰山'){const c=conjure(g,0,'螭纹玉佩');log(g,'泰山 · 将宝物 '+fmt(c)+' 置入手牌（出牌结束回1血，满血摸牌+2）。','good')}
   else if(k==='幽州'){g.maxHp=[maxHp(g,0)+1,maxHp(g,1)];log(g,'幽州 · 体力上限+1（当前上限 '+maxHp(g,0)+'）。','good')}
   else if(k==='北平'){log(g,'北平 · 从牌堆获得 '+find(g,0,2,c=>isSha(c.t),true)+' 张【杀】。','good')}
   else if(k==='扶风'){
    const owned=new Set(g.hand[0].map(bigKind));
    const n=find(g,0,1,c=>!owned.has(bigKind(c)),true);
    log(g,'扶风 · 从牌堆获得 '+n+' 张手牌未拥有类型的牌。','good')
   }else if(k==='鄄城'){
    for(let step=0;step<16;step++){
     const c=top(g);if(!c)break;
     const black='DR'.includes(c.s);
     reveal(g,0,k,c,black?'收入手牌':'判定结束',black);
     if(black){g.hand[0].push(c);log(g,'鄄城 · 判定 '+fmt(c)+'（黑色），收入手牌！','good')}
     else{g.bin.push(c);log(g,'鄄城 · 判定 '+fmt(c)+'（红色），判定结束。');break}
    }
   }
   return endTurnFinish(g)
  }
  if(tm==='acquire')return enterAcquireSkill(g,k);
  return endTurnFinish(g)
 }
 const value=c=>({桃:10,闪:9,无懈可击:8,无中生有:8,酒:6,顺手牵羊:5}[c.t]||(isSha(c.t)?7:gear(c.t)?3:4));
 const isSmartAi=g=>g.aiMode!=='standard';
 function pickSoldierZoneTarget(g,steal){
  const candidates=[];
  const h=g.hand[1];
  const hasFire=h.some(c=>c.t==='火杀'||c.t==='火攻')||(weapon(g,1)==='朱雀羽扇'&&h.some(c=>c.t==='杀'));
  if(g.hand[0].length){
   const handScore=g.hand[0].length<=2?74:(g.hand[0].length<=4?64:54);
   candidates.push({id:-1,score:handScore});
  }
  for(const c of Object.values(g.equip[0])){
   if(!steal&&has(g,'涪陵'))continue;
   let s=55;
   if(c.t==='螭纹玉佩')s=96;
   else if(c.t==='虚妄之冕')s=92;
   else if(c.t==='诸葛连弩')s=88;
   else if(c.t==='藤甲')s=hasFire?22:84;
   else if(c.t==='八卦阵')s=82;
   else if(c.kind==='防御马')s=80;
   else if(c.t==='仁王盾')s=h.some(x=>isSha(x.t)&&['D','R'].includes(x.s))?84:74;
   else if(c.t==='白银狮子')s=g.hp[0]<maxHp(g,0)?-20:(steal?70:42);
   else if(c.kind==='武器')s=66;
   else if(c.kind==='进攻马')s=48;
   candidates.push({id:c.id,score:s});
  }
  for(const c of g.judge[0]){
   // 不要帮裴秀拆掉乐不思蜀/兵粮寸断
   candidates.push({id:c.id,score:c.t==='闪电'?-10:-80});
  }
  if(!candidates.length)return board(g,0)[0]?.id??-1;
  candidates.sort((a,b)=>b.score-a.score);
  return candidates[0].id
 }
 function soldierShaBlocked(g,c){
  const w=weapon(g,1),ignore=w==='青釭剑',a=ignore?'':armor(g,0);
  const willFire=c.t==='杀'&&w==='朱雀羽扇'&&!(has(g,'朱提')&&!g.usedTurn?.朱提);
  const effType=willFire?'火杀':c.t;
  if(a==='藤甲'&&effType==='杀')return true;
  if(a==='仁王盾'&&['D','R'].includes(c.s))return true;
  if(has(g,'京兆')&&g.foeUsedDmg)return true;
  return false
 }
 function soldierPreferEquip(g,x){
  const cur=g.equip[1][x.kind];
  if(!cur)return true;
  if(x.kind==='武器'){
   const a0=armor(g,0);
   if(x.t==='青釭剑'&&a0&&cur.t!=='青釭剑')return true;
   if(x.t==='诸葛连弩'&&(g.slash||g.hand[1].filter(c=>isSha(c.t)).length>=2)&&cur.t!=='诸葛连弩')return true;
   if(!canSlash(g,1)&&range[x.t]>=distance(g,1))return true;
   return false
  }
  if(x.kind==='防具'&&cur.t==='白银狮子'&&g.hp[1]<maxHp(g,1))return true;
  return false
 }
 function ai(g){
  const h=g.hand[1],smart=isSmartAi(g);
  if(!g.skip&&g.aiPlays<24){
   const legal=h.filter(x=>!playReason(g,1,x.t)),can=t=>legal.find(x=>x.t===t);
   if(smart){
    const a0=armor(g,0),zhutiReady=has(g,'朱提')&&!g.usedTurn?.朱提;
    const jingzhaoNoDmg=has(g,'京兆')&&g.foeUsedSha;
    const jingzhaoNoSha=has(g,'京兆')&&g.foeUsedDmg;
    const qinzhouOn=!!(g.qinzhou||has(g,'秦州'));
    // 1. 秦州生效时：先用最低价值的合法进攻牌破掉秦州，绝不浪费酒或高价值核心锦囊
    if(qinzhouOn){
     const probeRank=x=>({铁索连环:1,借刀杀人:2,万箭齐发:3,南蛮入侵:4,杀:5,过河拆桥:6,火杀:7,雷杀:7,决斗:8,火攻:8,兵粮寸断:9,顺手牵羊:10,乐不思蜀:11}[x.t]||9);
     const probes=legal.filter(x=>attack(x.t)).sort((a,b)=>probeRank(a)-probeRank(b));
     if(probes.length)return play(g,1,probes[0]);
    }
    // 2. 筛选有效杀（避开藤甲普通杀、仁王盾黑杀、京兆限制、朱提回血属性杀）
    const shas=legal.filter(x=>isSha(x.t)&&!soldierShaBlocked(g,x));
    const goodSha=zhutiReady
     ?(shas.find(x=>x.t==='杀')||shas.find(x=>g.hp[0]>=maxHp(g,0))||null)
     :(shas.find(x=>x.t==='火杀'&&(a0==='藤甲'||g.chain[0]))||shas.find(x=>x.t==='火杀')||shas.find(x=>x.t==='雷杀')||shas.find(x=>x.t==='杀'));
    const hasUsefulDismantle=()=>{
     const c=can('过河拆桥');if(!c)return null;
     const tid=pickSoldierZoneTarget(g,false);
     if(tid!==-1&&g.judge[0].some(j=>j.id===tid&&j.t!=='闪电'))return null;
     return c
    };
    const aoeOk=t=>!jingzhaoNoDmg&&a0!=='藤甲'&&can(t);
    const fireOk=!jingzhaoNoDmg&&h.length>1&&!(zhutiReady&&g.hp[0]<maxHp(g,0))&&can('火攻');
    const duelOk=!jingzhaoNoDmg&&(h.some(x=>isSha(x.t))||g.hand[0].length<=2)&&can('决斗');
    // 3. 铁索连环智能判断：玉门/藤甲/残血自解，或已连环时配属性伤害连敌
    const linkCard=can('铁索连环');
    if(linkCard&&!qinzhouOn){
     if(g.chain[1]&&(has(g,'玉门')||armor(g,1)==='藤甲'||g.hp[1]<=2))return play(g,1,linkCard,true,false,'self');
     const hasElem=!!(shas.find(x=>nature(x.t))||fireOk);
     if(g.chain[1]&&!g.chain[0]&&hasElem&&!has(g,'安定')&&!zhutiReady&&g.hp[1]>g.hp[0])return play(g,1,linkCard,true,false,'');
    }
    const c=(g.follow&&goodSha)||can('桃')||can('无中生有')||
     legal.find(x=>gear(x.t)&&soldierPreferEquip(g,x))||
     can('顺手牵羊')||hasUsefulDismantle()||can('乐不思蜀')||can('兵粮寸断')||can('借刀杀人')||
     (goodSha&&!qinzhouOn&&(can('酒')||goodSha))||aoeOk('万箭齐发')||aoeOk('南蛮入侵')||
     fireOk||duelOk||
     (g.hp[1]<maxHp(g,1)&&g.hp[0]>=maxHp(g,0)&&can('桃园结义'))||can('五谷丰登')||
     ((armor(g,1)==='白银狮子'||g.hp[1]>g.hp[0])&&can('闪电'));
    if(c)return play(g,1,c);
    if(!jingzhaoNoSha&&!playReason(g,1,'杀')&&canCombine(g,1)&&a0!=='藤甲'){
     if(h.length>=3&&!qinzhouOn&&can('酒'))return play(g,1,can('酒'));
     const pair=soldierPair(g);
     if(a0!=='仁王盾'||pair.some(x=>'LU'.includes(x.s)))return play(g,1,combine(g,1,pair))
    }
    if(linkCard){
     g.follow=false;g.aiPlays++;remove(g,1,linkCard);draw(g,1,1);log(g,'士兵重铸 '+fmt(linkCard)+'。','foe');return
    }
   }else{
    const sha=can('火杀')||can('雷杀')||can('杀');
    const c=(g.follow&&sha)||can('桃')||can('无中生有')||
     legal.find(x=>gear(x.t)&&(!g.equip[1][x.kind]||
        x.kind==='武器'&&(!canSlash(g,1)&&range[x.t]>=distance(g,1)||g.slash&&x.t==='诸葛连弩')))||
     can('顺手牵羊')||can('过河拆桥')||can('乐不思蜀')||can('兵粮寸断')||can('借刀杀人')||
     (sha&&(can('酒')||sha))||can('万箭齐发')||can('南蛮入侵')||
     (h.length>1&&can('火攻'))||((h.some(x=>isSha(x.t))||g.hand[0].length<=2)&&can('决斗'))||
     (g.hp[1]<maxHp(g,1)&&g.hp[0]>=maxHp(g,0)&&can('桃园结义'))||can('五谷丰登')||
     ((armor(g,1)==='白银狮子'||g.hp[1]>g.hp[0])&&can('闪电'));
    if(c)return play(g,1,c);
    if(!playReason(g,1,'杀')&&canCombine(g,1)&&armor(g,0)!=='藤甲'){
     if(h.length>=3&&can('酒'))return play(g,1,can('酒'));
     const pair=soldierPair(g);
     if(armor(g,0)!=='仁王盾'||pair.some(c=>'LU'.includes(c.s)))return play(g,1,combine(g,1,pair))
    }
    if(can('铁索连环')){
     const rf=can('铁索连环');g.follow=false;g.aiPlays++;remove(g,1,rf);draw(g,1,1);log(g,'士兵重铸 '+fmt(rf)+'。','foe');return
    }
   }
  }
  if(!g.skip&&treasure(g,1)==='螭纹玉佩'&&g.hp[1]>0){
   if(g.hp[1]<maxHp(g,1)){log(g,'螭纹玉佩 · 出牌阶段结束，士兵回复 1 点体力。','foe');heal(g,1,1)}
  }
  const n=Math.max(0,h.length-handLimit(g,1));if(n){
   h.sort((a,b)=>value(a)-value(b));const dropped=h.splice(0,n);g.bin.push(...dropped);
   log(g,'士兵弃置 '+dropped.map(fmt).join('、')+'。','foe')
  }
  log(g,'士兵结束回合。');start(g,false)
 }
 // 列出场上所有可合法移动的装备牌与判定牌（满足目标空槽或判定区无同名牌）
 function moveOptions(g){
  const list=[];
  for(const p of [0,1]){
   for(const c of g.judge[p].slice().reverse()){
    if(!g.judge[1-p].some(x=>x.t===c.t))list.push({p,c})
   }
   for(const c of Object.values(g.equip[1-p])){
    if(!g.equip[p][c.kind])list.push({p:1-p,c})
   }
  }
  return list
 }
 function moveOption(g){return moveOptions(g)[0]||null}
 function able(g){
  if(g.phase!=='play'||!g.buff||g.buff.used||!talents[g.buff.key]?.[1])return false;
  const k=g.buff.key;
  if(k==='祁县'){
   if(g.usedTurn?.祁县)return false;
   const eqs=[...g.hand[0].filter(c=>gear(c.t)),...Object.values(g.equip[0])];
   return eqs.some(c=>qixianCan(g,c,'sha')||qixianCan(g,c,'dismantle'))
  }
  return false
 }
 function active(g){
  if(!able(g))return;
  const k=g.buff.key;
  if(k==='祁县'){
   g.phase='skillpick';
   g.pending={t:'祁县',mode:'cards',min:1,max:1,allowEquip:true,filter:'equip'};
   return
  }
 }
 function execSkillPick(g,cmd,cards,opts){
  const x=g.pending;if(!x)return;
  const k=x.t;
  // 祁县（出牌阶段每回合主动技：自选装备牌 + 自选视为【杀】或【过河拆桥】）
  if(k==='祁县'){
   if(cmd==='cancel'||cmd==='pass'){g.pending=null;g.phase='play';return}
   if((cmd==='skill-sha'||cmd==='skill-dismantle')&&cards.length===1){
    const c=cards[0],mode=cmd==='skill-sha'?'sha':'dismantle';
    if(!qixianCan(g,c,mode))return;
    (g.usedTurn??={}).祁县=true;g.follow=false;
    g.pending=null;g.phase='play';
    dropOwnCard(g,c,g.bin);
    const n=draw(g,0,1);
    log(g,'祁县 · 重铸 '+fmt(c)+'（摸 '+n+' 张），视为使用'+(mode==='sha'?'【杀】':'【过河拆桥】')+'！','gold');
    if(mode==='sha'){
     if(hasFreeNext(g,0))g.freeNext=null;
     g.slash++;
     return skillSlash(g)
    }
    asSkill(g,'过河拆桥');return trick(g,{p:0,t:'过河拆桥'})
   }
   return
  }
  // 其余均为回合结束获技时（g.endStep === true）的可选发动与配套操作
  if(cmd==='cancel'&&x.sub){
   g.pending={t:k,mode:'target'};return
  }
  if(cmd==='pass'||cmd==='cancel'){
   if(k==='东海')return; // 东海为必须指定一名角色
   g.buff.used=true;log(g,k+' · 回合结束选择不发动。');
   return endTurnFinish(g)
  }
  if(x.mode==='board'&&cmd==='choose'){
   const list=moveOptions(g),pick=list[opts.index];
   if(!pick)return;
   const {p,c}=pick;
   g.buff.used=true;g.pending=null;
   if(c.kind==='延时'){
    g.judge[p].splice(g.judge[p].indexOf(c),1);g.judge[1-p].push(c)
   }else{
    const moved=[];unequip(g,p,c.kind,moved);g.equip[1-p][c.kind]=moved[0]
   }
   log(g,'襄阳 · 将'+who(p)+'的 '+fmt(c)+' 移至'+who(1-p)+(c.kind==='延时'?'判定区。':'装备区。'),'good');
   return endTurnFinish(g)
  }
  if(x.mode==='target'&&cmd==='choose'){
   const idx=opts.index;
   if(k==='天水'){
    if(idx===0&&g.hand[0].length){g.pending={t:'天水',mode:'cards',min:1,max:1,allowEquip:false,filter:'any',sub:'self'};return}
    if(idx===1&&g.hand[1].length){
     g.buff.used=true;g.pending=null;
     const c=take(g,0,false);
     if(c&&!isSha(c.t))log(g,'天水 · 所弃不为杀，摸 '+draw(g,0,2)+' 张！','good');
     return endTurnFinish(g)
    }
    return
   }
   if(k==='临邛'){
    if(idx===1&&canTake(g,1)){
     g.buff.used=true;g.pending=null;
     if(board(g,1).length){g.pending={p:0,t:'临邛'};g.phase='target';return}
     take(g,0,false);return endTurnFinish(g)
    }
    if((idx===0||idx===2)&&(g.hand[0].length+Object.keys(g.equip[0]).length)&&(idx===0||canTake(g,1))){
     g.pending={t:'临邛',mode:'cards',min:1,max:1,allowEquip:true,filter:'any',sub:idx===2?'both':'self'};return
    }
    return
   }
   if(idx!==0&&idx!==1)return;
   g.buff.used=true;g.pending=null;
   if(k==='东莱'){g.freeNext=idx;log(g,'东莱 · 令'+who(idx)+'使用的下一张牌无次数和距离限制！',idx?'foe':'good');return endTurnFinish(g)}
   if(k==='东海'){g.eastSea=idx;log(g,'东海 · 令'+who(idx)+'下个摸牌阶段多摸一张牌！',idx?'foe':'good');return endTurnFinish(g)}
   if(k==='寿春'){g.maxHp=[maxHp(g,0)+(idx===0?1:0),maxHp(g,1)+(idx===1?1:0)];log(g,'寿春 · 令'+who(idx)+'体力上限+1（当前上限 '+maxHp(g,idx)+'）。',idx?'foe':'good');return endTurnFinish(g)}
   if(k==='汝南'){const n=handLimit(g,0);log(g,'汝南 · 令'+who(idx)+'摸等同于裴秀手牌上限的 '+draw(g,idx,n)+' 张牌！',idx?'foe':'good');return endTurnFinish(g)}
   return
  }
  if(x.mode==='cards'&&cmd==='confirm'){
   if(cards.length<x.min||cards.length>x.max||cards.some(c=>skillCardReason(g,c,x)))return;
   if(k==='凉州'&&!canSlashAfterDrop(g,cards[0]))return;
   g.buff.used=true;g.pending=null;g.phase='play';
   if(k==='渤海'){
    dropOwnCard(g,cards[0]);log(g,'渤海 · 弃置 '+fmt(cards[0])+'，摸 '+draw(g,0,2)+' 张。','good');return endTurnFinish(g)
   }
   if(k==='弘农'){
    const hadLion=cards.some(c=>c===g.equip[0].防具&&c.t==='白银狮子');
    for(const c of cards)dropOwnCard(g,c,g.bin,true);
    const n=draw(g,0,cards.length);
    if(hadLion)heal(g,0,1);
    heal(g,0,1);
    log(g,'弘农 · 重铸 '+cards.map(fmt).join('、')+'（摸 '+n+' 张）并回复 1 点体力。','good');return endTurnFinish(g)
   }
   if(k==='南阳'){
    dropOwnCard(g,cards[0]);const n=draw(g,0,1);
    log(g,'南阳 · 重铸 '+fmt(cards[0])+'（摸 '+n+' 张），双方各回复 1 点体力。','good');
    heal(g,0,1);heal(g,1,1);return endTurnFinish(g)
   }
   if(k==='凉州'){
    log(g,'凉州 · 回合结束将 '+fmt(cards[0])+' 当【杀】使用！','gold');
    return play(g,0,cards[0],opts.walk==='ask'?'ask':opts.walk!==false,true)
   }
   if(k==='广陵'){
    asSkill(g,'五谷丰登');
    for(const c of cards)dropOwnCard(g,c,g.table);
    log(g,'广陵 · 回合结束将 '+cards.map(fmt).join('、')+' 当【五谷丰登】使用！','gold');
    for(let i=0;i<2;i++){const card=top(g);if(card)g.table.push(card)}
    return nextTarget(g,{p:0,t:'五谷丰登',remaining:[0,1],base:cards.length})
   }
   if(k==='荆州'){
    for(const c of cards)remove(g,0,c,g.hand[1]);
    log(g,'荆州 · 将 '+cards.map(fmt).join('、')+' 交给士兵。');return endTurnFinish(g)
   }
   if(k==='合肥'){
    const hadLion=cards.some(c=>c===g.equip[0].防具&&c.t==='白银狮子');
    for(const c of cards)dropOwnCard(g,c,g.bin,true);
    const n=draw(g,0,cards.length);
    if(hadLion)heal(g,0,1);
    log(g,'合肥 · 弃置 '+cards.map(fmt).join('、')+'，摸 '+n+' 张。','good');return endTurnFinish(g)
   }
   if(k==='庐江'){
    const rIdx=c=>Junzheng.ranks.indexOf(c.r);
    const c0=cards[0];
    const c1=g.hand[1].slice().sort((a,b)=>rIdx(b)-rIdx(a))[0];
    remove(g,0,c0);remove(g,1,c1);
    const win=rIdx(c0)>rIdx(c1)?0:(rIdx(c1)>rIdx(c0)?1:-1);
    log(g,'庐江拼点 · 裴秀 '+fmt(c0)+' vs 士兵 '+fmt(c1)+' → '+(win===0?'裴秀赢摸2张':win===1?'士兵赢摸2张':'平局')+'。',win===0?'good':'foe');
    if(win>=0)draw(g,win,2);return endTurnFinish(g)
   }
   if(k==='居巢'){
    dropOwnCard(g,cards[0]);log(g,'居巢 · 裴秀弃置 '+fmt(cards[0])+'。');
    if(board(g,1).length){g.pending={p:0,t:'居巢'};g.phase='target';return}
    take(g,0,false);return endTurnFinish(g)
   }
   if(k==='天水'){
    remove(g,0,cards[0]);log(g,'天水 · 弃置己方手牌 '+fmt(cards[0])+'。');
    if(!isSha(cards[0].t))log(g,'天水 · 所弃不为杀，摸 '+draw(g,0,2)+' 张！','good');
    return endTurnFinish(g)
   }
   if(k==='临邛'){
    dropOwnCard(g,cards[0]);log(g,'临邛 · 裴秀弃置 '+fmt(cards[0])+'。');
    if(x.sub==='both'&&canTake(g,1)){
     if(board(g,1).length){g.pending={p:0,t:'临邛'};g.phase='target';return}
     take(g,0,false)
    }
    return endTurnFinish(g)
   }
   return
  }
  if(x.mode==='confirm'&&cmd==='confirm'){
   g.buff.used=true;g.pending=null;g.phase='play';g.follow=false;
   log(g,'回合结束 · 发动「'+k+'」。','gold');
   if(k==='并州'){asSkill(g,'决斗');return trick(g,{p:0,t:'决斗'})}
   if(k==='范阳')return hurt(g,1,1,'',false,false,0);
   if(k==='司州'){take(g,0,true);return endTurnFinish(g)}
   if(k==='冯翊'){heal(g,0,1);return endTurnFinish(g)}
   if(k==='青州'){const n=g.hand[0].length;g.bin.push(...g.hand[0].splice(0));log(g,'青州 · 弃置全部 '+n+' 张手牌，重摸 '+draw(g,0,n)+' 张。','good');return endTurnFinish(g)}
   if(k==='秦州'){g.qinzhou=true;log(g,'秦州 · 士兵使用的下一张牌将对裴秀无效。','good');return endTurnFinish(g)}
   if(k==='徐州'){g.xuzhou=true;log(g,'徐州 · 士兵回合外使用牌后将摸一张牌。');return endTurnFinish(g)}
   if(k==='扬州'){heal(g,1,1);return endTurnFinish(g)}
   if(k==='豫州'){g.chain[0]=true;heal(g,1,1);log(g,'豫州 · 裴秀横置连环，士兵回复 1 点体力。');return endTurnFinish(g)}
   if(k==='江夏'){draw(g,1,2);const c=take(g,0,true);log(g,'江夏 · 士兵摸两张牌并交出 '+(c?fmt(c):'牌')+'。','good');return endTurnFinish(g)}
   if(k==='上庸'){draw(g,0,1);draw(g,1,1);log(g,'上庸 · 双方各摸 1 张牌。','good');return endTurnFinish(g)}
   if(k==='巴西'){g.foeInf=true;log(g,'巴西 · 士兵下回合手牌无次数限制。');return endTurnFinish(g)}
   if(k==='汉中'){const tmp=g.hand[0];g.hand[0]=g.hand[1];g.hand[1]=tmp;log(g,'汉中 · 裴秀与士兵交换全部手牌！','gold');return endTurnFinish(g)}
   if(k==='哀牢'){
    const avail=g.hand[1].length+(isSmartAi(g)?Object.keys(g.equip[1]).length:0);
    if(avail>=2&&g.hp[1]<=(isSmartAi(g)?3:2)){
     const d=[];
     const handSorted=g.hand[1].slice().sort((a,b)=>value(a)-value(b));
     while(d.length<2&&handSorted.length){const c=handSorted.shift();remove(g,1,c);d.push(c)}
     const eqOrder=['进攻马','防御马','武器','防具','宝物'];
     while(d.length<2&&Object.keys(g.equip[1]).length){
      const ek=eqOrder.find(x=>g.equip[1][x])||Object.keys(g.equip[1])[0];
      const eq=g.equip[1][ek];unequip(g,1,ek);d.push(eq)
     }
     log(g,'哀牢 · 士兵选择弃置 '+d.map(fmt).join('、')+'。','foe');return endTurnFinish(g)
    }
    return loseHp(g,1,1)
   }
   if(k==='南涪'||k==='句町'){g.lossSkill=k;return loseHp(g,0,1)}
   if(k==='彭城'){
    if(g.hand[1].length)take(g,0,true);
    else{const ek=Object.keys(g.equip[1])[0];if(ek)unequip(g,1,ek,g.hand[0])}
    heal(g,1,1);return endTurnFinish(g)
   }
   if(k==='雍州'){
    const n=draw(g,0,2);
    if(g.hand[0].length>handLimit(g,0)){
     log(g,'雍州 · 摸 '+n+' 张牌，请弃置手牌至手牌上限（'+handLimit(g,0)+'）。','gold');
     g.phase='discard';return
    }
    log(g,'雍州 · 摸 '+n+' 张牌（未超出手牌上限）。','good');return endTurnFinish(g)
   }
   if(k==='许昌'){g.foeReach=reach(g,0);log(g,'许昌 · 士兵攻击范围同步为 '+g.foeReach+'。');return endTurnFinish(g)}
  }
 }
 const canCombine=(g,p)=>specs[weapon(g,p)]?.key===spear.skill&&g.hand[p].length>=spear.cost;
 function canPair(g){
  if(!canCombine(g,0))return false;
  return g.phase==='play'&&!g.turn&&!playReason(g,0,'杀')||
   g.phase==='answer'&&g.pending?.need==='杀'&&['决斗','南蛮入侵'].includes(g.pending.t)||
   g.phase==='borrow'&&g.pending?.t==='借刀杀人'
 }
 function combine(g,p,cards){
  const c=Junzheng.virtual('杀',cards);
  for(const card of cards)remove(g,p,card,g.table);
  g.top={...c,p};
  log(g,who(p)+'发动丈八蛇矛 · 将 '+cards.map(fmt).join(' 和 ')+' 当杀。',p?'foe':'gold');
  return c
 }
 function soldierPair(g){
  const sorted=g.hand[1].slice().sort((a,b)=>value(a)-value(b));
  const pair=sorted.slice(0,2);
  if(armor(g,0)==='仁王盾'&&pair.every(c=>'DR'.includes(c.s))){
   pair[1]=sorted.find(c=>'UL'.includes(c.s))||pair[1]
  }
  return pair
 }
 function soldierSha(g,t){
  const c=g.hand[1].find(x=>isSha(x.t));
  if(!c){
   if(!canCombine(g,1))return null;
   const pair=combine(g,1,soldierPair(g));announce(g,1,pair);return pair
  }
  announce(g,1,c);
  remove(g,1,c,t==='借刀杀人'?g.table:g.bin);
  log(g,t+' · 士兵'+(t==='借刀杀人'?'使用':'打出')+fmt(c)+'。','foe');
  return c
 }
 function paired(g,cards){
  const from=g.pairFrom;delete g.pairFrom;
  const c=combine(g,0,cards);
  if(from==='answer'||from==='borrow')announce(g,0,c);
  if(from==='answer')return g.pending.t==='决斗'?duel(g):missed(g,g.pending);
  if(from==='borrow')return strike(g,0,'杀',c);
  g.played++;return play(g,0,c)
 }
 function act(g,cmd,ids=[],opts={},events,actions){
  if(!events&&!actions)return dispatch(g,cmd,ids,opts);
  displays.set(g,{events,actions});
  try{return dispatch(g,cmd,ids,opts)}finally{displays.delete(g)}
 }
 function dispatch(g,cmd,ids,opts){
  if(g.phase==='end'||!Array.isArray(ids)||!opts)return;
  // 采风、贯石斧、牂牁与允许选装备的地图技能可把己方装备作为成本，判定区和对手区域始终不可选。
  const allowEq=g.phase==='exchange'||g.phase==='axe'||(g.phase==='zangke'&&g.pending?.step==='own')||(g.phase==='skillpick'&&g.pending?.mode==='cards'&&!!g.pending.allowEquip);
  const source=allowEq?[...g.hand[0],...Object.values(g.equip[0])]:g.hand[0];
  const cards=ids.map(id=>source.find(x=>x.id===id)),c=cards[0];
  if(cards.some(x=>!x)||new Set(ids).size!==ids.length)return;
  if(g.phase==='stargaze'){
   const x=g.pending;
   if(cmd==='star-place'){
    const {id,zone,index}=opts;
    if(!['top','bot'].includes(zone))return;
    const inTop=x.topIds.indexOf(id),inBot=x.botIds.indexOf(id);
    if(inTop<0&&inBot<0)return;
    if(inTop>=0)x.topIds.splice(inTop,1);else x.botIds.splice(inBot,1);
    const target=zone==='top'?x.topIds:x.botIds;
    const pos=Math.max(0,Math.min(target.length,Number.isInteger(index)?index:target.length));
    target.splice(pos,0,id);
    return
   }
   if(cmd==='star-move'){
    const {id,to}=opts;
    let inTop=x.topIds.indexOf(id),inBot=x.botIds.indexOf(id);
    if(inTop<0&&inBot<0)return;
    if(to==='top'&&inBot>=0){x.botIds.splice(inBot,1);x.topIds.push(id)}
    else if(to==='bot'&&inTop>=0){x.topIds.splice(inTop,1);x.botIds.push(id)}
    else if(to==='left'||to==='right'){
     const arr=inTop>=0?x.topIds:x.botIds,idx=inTop>=0?inTop:inBot,next=idx+(to==='left'?-1:1);
     if(next>=0&&next<arr.length)[arr[idx],arr[next]]=[arr[next],arr[idx]]
    }
    return
   }
   if(cmd==='confirm'||cmd==='pass'){finishStargaze(g);return}
   return
  }
  if(g.phase==='mianzhu'){
   const x=g.pending;
   if(cmd==='mianzhu-toggle'){
    const id=opts.id;
    if(!x.cardIds.includes(id))return;
    const pos=x.pickIds.indexOf(id);
    if(pos>=0){x.pickIds.splice(pos,1);return}
    const card=g.pile.find(z=>z.id===id);if(!card)return;
    const bk=bigKind(card);
    x.pickIds=x.pickIds.filter(pid=>{const pc=g.pile.find(z=>z.id===pid);return pc&&bigKind(pc)!==bk});
    x.pickIds.push(id);return
   }
   if(cmd==='confirm'){finishMianzhu(g,x.pickIds);return}
   if(cmd==='pass'){finishMianzhu(g,[]);return}
   return
  }
  if(g.phase==='skillpick'){execSkillPick(g,cmd,cards,opts);return}
  if(cmd==='pair'&&canPair(g)){g.pairFrom=g.phase;g.phase='pair';return}
  if(g.phase==='pair'){
   if(cmd==='cancel'){g.phase=g.pairFrom;delete g.pairFrom}
   if(cmd==='confirm'&&cards.length===spear.cost&&canPair({...g,phase:g.pairFrom}))paired(g,cards);
   return
  }
  if(g.phase==='jinlan'){
   const x=g.pending;
   if(cmd==='confirm'||cmd==='pass'||cmd==='cancel'){
    g.pending=null;g.phase='play';
    if(cmd==='confirm')walk(g,x.s);
    else log(g,'尽览 · 选择不移动。');
    if(x.bonus&&g.phase!=='end')log(g,g.buff.name+' · 摸 '+draw(g,0,1)+' 张。','good');
    if(g.phase==='end')return;
    if(x.resume?.kind==='afterDamage'){
     if(g.hp[0]<=0){if(!g.hand[0].some(c=>['桃','酒'].includes(c.t)))gameover(g,1);else g.phase='rescue';return}
     return afterDamage(g)
    }
    if(x.resume?.kind==='missed')return missed(g,x.resume.x);
    completed(g);
    if(g.endStep&&!g.turn&&g.phase==='play')return endTurnFinish(g);
   }return
  }
  if(g.phase==='ai'){if(cmd==='tick')ai(g);return}
  if(g.phase==='choice'){if(cmd==='choose')choose(g,opts.index);return}
  if(g.phase==='discard'){
   if(cmd==='confirm'&&cards.length===g.hand[0].length-handLimit(g,0)){
    cards.forEach(c=>remove(g,0,c));log(g,'裴秀弃置 '+cards.map(fmt).join('、')+'。');
    if(g.endStep)return endTurnFinish(g);
    pick(g)
   }return
  }
  if(g.phase==='exchange'){
   if(cmd==='cancel')g.phase='play';
   if(cmd==='confirm'&&c){
    const banned=new Set(cards.map(x=>x.s));if(banned.size===4&&!opts.empty)return;
    // 先同步移走本次全部弃牌（不中途触发单张失去摸牌），再严格按未弃花色换牌，最后结算白银狮子/失牌衍生技。
    const hadHand=g.hand[0].length>0;
    const hadLion=cards.some(x=>x===g.equip[0].防具&&x.t==='白银狮子');
    const lostSpade29=cards.some(x=>x.s==='R'&&x.r>=2&&x.r<=9);
    for(const x of cards){
     if(g.equip[0][x.kind]===x)unequip(g,0,x.kind,g.bin,true);else remove(g,0,x,g.bin,true)
    }
    const emptiedHand=hadHand&&g.hand[0].length===0;
    g.follow=false;
    const beforeLen=g.hand[0].length;
    const n=find(g,0,cards.length,x=>!banned.has(x.s));
    const gotCards=g.hand[0].slice(beforeLen);
    g.swapped=true;g.phase='play';
    log(g,'采风 · 弃置 '+cards.map(fmt).join('、')+'，换回 '+(gotCards.length?gotCards.map(fmt).join('、'):'0 张')+'。','gold');
    if(hadLion)heal(g,0,1);
    if(emptiedHand&&has(g,'平原')&&!g.usedTurn?.平原){
     (g.usedTurn??={}).平原=true;log(g,'平原 · 失去最后手牌，额外摸 '+draw(g,0,1)+' 张。','good');
    }
    if(lostSpade29&&has(g,'巨鹿')&&!g.usedTurn?.巨鹿){
     (g.usedTurn??={}).巨鹿=true;log(g,'巨鹿 · 失去黑桃2~9，额外摸 '+draw(g,0,1)+' 张。','good');
    }
   }return
  }
  if(g.phase==='harvest'){if(cmd==='choose')harvest(g,opts.index);return}
  if(g.phase==='target'){
   if(cmd==='choose'&&((opts.index===-1&&g.hand[1].length)||board(g,1).some(x=>x.id===opts.index))){
    takeZone(g,0,g.pending.t==='顺手牵羊',opts.index);finishAction(g)
   }return
  }
  if(g.phase==='ice'){
   if(cmd==='pass')return hit(g,g.pending,true);
   if(cmd==='confirm'){
    g.pending={p:0,t:'寒冰剑',left:2,picked:0};g.phase='icepick';return
   }return
  }
  if(g.phase==='icepick'){
   const x=g.pending;
   if(cmd==='pass'&&x.picked>0){log(g,'寒冰剑 · 停止继续弃牌。');return finishAction(g)}
   if(cmd==='choose'){
    const eq=Object.values(g.equip[1]).find(e=>e.id===opts.index);
    if(opts.index===-1&&g.hand[1].length)take(g,0,false);
    else if(eq){announce(g,1,eq,'被弃');unequip(g,1,eq.kind)}
    else return;
    x.left--;x.picked++;
    if(x.left>0&&(g.hand[1].length||Object.keys(g.equip[1]).length))return;
    return finishAction(g)
   }return
  }
  if(g.phase==='fan'){
   const x=g.pending;
   if(cmd==='confirm'){
    log(g,'朱雀羽扇 · 将此【杀】转为【火杀】！','gold');
    return strike(g,0,'火杀',{black:x.black,s:x.black?'R':'U'},x.power,true)
   }
   if(cmd==='pass'){
    log(g,'朱雀羽扇 · 保持普通【杀】。');
    return strike(g,0,'杀',{black:x.black,s:x.black?'R':'U'},x.power,true)
   }return
  }
  if(g.phase==='qilin'){
   const x=g.pending;
   if(cmd==='pass'){log(g,'麒麟弓 · 选择不弃置坐骑。');return hit(g,x,true)}
   if(cmd==='choose'){
    const k=opts.index===0?'防御马':opts.index===1?'进攻马':'';
    if(!k||!g.equip[1][k])return;
    log(g,'麒麟弓 · 弃置士兵坐骑 '+fmt(g.equip[1][k])+'！','good');
    announce(g,1,g.equip[1][k],'被弃');unequip(g,1,k);return hit(g,x,true)
   }return
  }
  if(g.phase==='zangke'){
   const x=g.pending;
   if(x.step==='own'){
    if(cmd==='pass'){log(g,'牂牁 · 选择不发动。');return afterDamage(g)}
    if(cmd==='confirm'&&cards.length===1){
     announce(g,0,cards[0],'弃置');
     dropOwnCard(g,cards[0]);log(g,'牂牁 · 裴秀弃置 '+fmt(cards[0])+'。');
     if(Object.keys(g.equip[1]).length){g.pending={t:'牂牁',step:'foe'};return}
     if(g.hand[1].length)take(g,0,false);
     return afterDamage(g)
    }return
   }
   if(x.step==='foe'&&cmd==='choose'){
    const eq=Object.values(g.equip[1]).find(e=>e.id===opts.index);
    if(opts.index===-1&&g.hand[1].length)take(g,0,false);
    else if(eq){announce(g,1,eq,'被弃');unequip(g,1,eq.kind)}
    else return;
    return afterDamage(g)
   }return
  }
  if(g.phase==='handan'){
   const x=g.pending,borrowed=!g.turn&&borrowedSlash(g);
   if(cmd==='confirm'){
    if(x.from==='main'&&g.table[0]?.id===x.cardId){
     reclaim(g,g.table.shift());if(g.move)delete g.move.handan;
    }else if(x.from==='bin'){
     const idx=g.bin.findIndex(c=>c.id===x.cardId);
     if(idx>=0)reclaim(g,g.bin.splice(idx,1)[0]);
    }
    return finishAction(g,borrowed)
   }
   if(cmd==='pass'){
    const card=x.from==='main'?g.table[0]:g.bin.find(c=>c.id===x.cardId);
    if(g.move&&x.from==='main')delete g.move.handan;
    log(g,'邯郸 · 选择不回收 '+(card?fmt(card):'此牌')+'（保留本回合次数）。');
    return finishAction(g,borrowed)
   }return
  }
  if(g.phase==='axe'){
   if(cmd==='pass'){if(!g.turn&&has(g,'敦煌'))draw(g,0,1);return finishAction(g)}
   if(cmd==='confirm'&&cards.length===2&&cards.every(x=>x!==g.equip[0].武器)){
    const hadHand=g.hand[0].length>0;
    const hadLion=cards.some(x=>x===g.equip[0].防具&&x.t==='白银狮子');
    const lostSpade29=cards.some(x=>x.s==='R'&&x.r>=2&&x.r<=9);
    for(const x of cards)dropOwnCard(g,x,g.bin,true);
    for(const c of cards)announce(g,0,c,'弃置');
    log(g,'贯石斧 · 裴秀弃置 '+cards.map(fmt).join('、')+'，强制命中！','gold');
    if(hadLion)heal(g,0,1);
    if(hadHand&&g.hand[0].length===0&&has(g,'平原')&&!g.usedTurn?.平原){
     (g.usedTurn??={}).平原=true;log(g,'平原 · 失去最后手牌，摸 '+draw(g,0,1)+' 张。','good');
    }
    if(lostSpade29&&has(g,'巨鹿')&&!g.usedTurn?.巨鹿){
     (g.usedTurn??={}).巨鹿=true;log(g,'巨鹿 · 失去黑桃2~9，摸 '+draw(g,0,1)+' 张。','good');
    }
    return hit(g,g.pending)
   }return
  }
  if(cmd==='noselfwuxie'&&g.phase==='counter'){
   g.skipSelfWuxie=true;return resolve(g,g.pending,g.pending.negated)
  }
  if(['counter','fire','show','borrow'].includes(g.phase)){
   const x=g.pending;
   if(cmd==='pass'&&g.phase!=='show'){
    if(g.phase==='counter')return resolve(g,x,x.negated);
    if(g.phase==='borrow')unequip(g,0,'武器',g.hand[1]);
    if(g.phase==='fire')log(g,'裴秀选择不弃牌，火攻未造成伤害。');
    return finishAction(g)
   }
   if(cmd!=='confirm'||cards.length!==1||reason(g,c))return;
   if(g.phase==='show'){
    announce(g,0,c,'展示');log(g,'裴秀展示 '+fmt(c)+'。');
    if(x.p===0){
     g.phase='fire';g.pending={...x,target:0,s:c.s,shown:fmt(c)};return
    }
    const cost=g.hand[1].find(y=>y.s===c.s);
    if(!cost)return finishAction(g);
    announce(g,1,cost,'弃置');remove(g,1,cost);log(g,'士兵弃掉 '+fmt(cost)+'。');return hurt(g,0,1,nature(x.t),false,false,1)
   }
   if(g.phase==='counter'){
    counter(g,x,0,c,opts.walk===true);return trick(g,x)
   }
   announce(g,0,c,g.phase==='borrow'?'响应':'弃置');
   remove(g,0,c,g.phase==='borrow'?g.table:g.bin);
   log(g,'裴秀'+(g.phase==='fire'?'弃置':'使用')+' '+fmt(c)+'。','good');
   if(g.phase==='fire')return hurt(g,x.target??1,1,nature(x.t),false,false,0);
   return strike(g,0,c.t,c)
  }
  if(g.phase==='answer'||g.phase==='rescue'){
   if(cmd==='pass')return g.phase==='rescue'?gameover(g,1):hit(g,g.pending);
   if(cmd!=='confirm'||cards.length!==1||reason(g,c))return;
   announce(g,0,c,g.phase==='rescue'?'自救':'响应');
   const use=g.phase==='rescue'||c.t==='闪'&&isSha(g.pending?.t);
   const move=use?beginUse(g,c,opts.walk==='ask'?'ask':opts.walk===true):null;
   remove(g,0,c);log(g,'裴秀'+(use?'使用':'打出')+' '+fmt(c)+'。','good');
   if(g.phase==='rescue'){
    heal(g,0,1);
    if(finishUse(g,move,{kind:'afterDamage'}))return;
    if(g.hp[0]<=0){if(!g.hand[0].some(x=>['桃','酒'].includes(x.t)))gameover(g,1);return}
    return afterDamage(g)
   }
   if(g.pending.t==='决斗'){finishUse(g,move);return duel(g)}
   const prev=g.pending;
   if(finishUse(g,move,{kind:'missed',x:prev}))return;
   return missed(g,prev)
  }
  if(g.phase!=='play')return;
  if(cmd==='exchange'&&!g.swapped&&(g.hand[0].length||Object.keys(g.equip[0]).length))g.phase='exchange';
  if(cmd==='active')active(g);
  if(cmd==='end')return endPlay(g);
  if(cmd==='reforge'&&cards.length===1&&c.t==='铁索连环'){
   g.follow=false;remove(g,0,c);const n=draw(g,0,1);log(g,'重铸 '+fmt(c)+'，摸 '+n+' 张。');return
  }
  if(cmd==='confirm'&&cards.length===1&&!reason(g,c,opts.convert))play(g,0,c,opts.walk==='ask'?'ask':opts.walk!==false,opts.convert,opts.mode)
 }
 return {create,act,freshSeed,info,talents,skillTiming,bigKind,keys,suit,dir,arrow,fmt,map,reason,limit,maxHp,handLimit,count,able,has,isSha,gear,attack,board,axePool,distance,reach,value,canPair,harvestBase,moveOptions,qixianCan,canSlashAfterDrop}
})();
