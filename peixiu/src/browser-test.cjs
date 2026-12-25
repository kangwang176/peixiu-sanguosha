// 需 playwright 和本机 Chrome 或 Edge。此测试仅通过界面操作和带种子的本地网址推进对局。
// 在根目录执行 node peixiu/src/browser-test.cjs [peixiu/peixiu-offline.html]
'use strict';
async function openSetup(page) {
  await page.locator('#welcome').waitFor({state:'visible'});
  await page.locator('#startGame').click();
  const setup=page.locator('#sheet .game-setup');
  await setup.waitFor({state:'visible'});
  assert(await page.locator('.world').isHidden(),'开局设置尚未确认，不应进入牌桌');
  return setup;
}
async function waitForTable(page) {
  await page.locator('#welcome').waitFor({state:'hidden'});
  await page.locator('.world').waitFor({state:'visible'});
}
// 打开带参数的文件也要从首页确认新局，不能误续之前的存档。
async function enterGame(page) {
  const params=new URLSearchParams(new URL(page.url()).hash.slice(1));
  const setup=await openSetup(page);
  const map=params.get('map');
  if(map){
    const selected=setup.locator('#mselect');
    if(/^\d+$/.test(map))assert.equal(await selected.inputValue(),String(Number(map)-1));
    else assert.equal(await selected.locator('option:checked').textContent(),map);
  }
  for(const [key,id] of [['layout','#lselect'],['demo','#dselect']]){
    if(params.has(key))assert.equal(await setup.locator(id).inputValue(),params.get(key));
  }
  await setup.locator('[data-c=start]').click();
  await waitForTable(page);
  if(params.has('seed'))assert.equal(await page.evaluate(()=>g.initial),Number(params.get('seed')),'新局应沿用地址指定的种子');
}
// 刷新页面后只走继续入口，不从地址重新发牌。
async function reloadGame(page) {
  await page.reload();
  await page.locator('#welcome').waitFor({state:'visible'});
  await page.locator('#continueGame').click();
  await waitForTable(page);
  assert(await page.locator('#sheet .game-setup').isHidden(),'继续对局不应打开新局设置');
}
module.exports={enterGame,reloadGame};
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const input = path.resolve(process.argv[2] || path.join(__dirname, '../peixiu-offline.html'));
const reports = path.resolve(__dirname, '../../reports');
const errors = [];
// 教学起手按 ♥♠♦♣ 发牌，并州的走图顺序为北、西、南、东。
function tutorialRoute({cards}) {
  assert.deepEqual(cards.slice(0, 4).map(c => c.s+c.t), ['L无中生有','R顺手牵羊','U诸葛连弩','D过河拆桥']);
  return [2,0,3,1].map(i=>cards[i]);
}

async function run(browser, url, width, height) {
  const context = await browser.newContext({
    viewport: {width, height}, locale: 'zh-CN', offline: true, reducedMotion: 'reduce'
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('request', req => {
    if (!/^(file:|data:|blob:)/.test(req.url())) errors.push('外部请求 ' + req.url());
  });
  const shot = name => page.screenshot({path: path.join(reports, name + '.png'), animations: 'disabled'});
  const btn = key => page.locator('button[data-c="' + key + '"]:visible').first();
  const click = key => btn(key).click();
  const close = () => page.locator('#sheet [data-c=close]').first().click();
  const handCard = id => page.locator('#cards button[data-i="' + id + '"]');
  const pick = id => handCard(id).click({position: {x: 15, y: 33}});
  const state = () => page.evaluate(() => {
    if (!Junzheng.valid(g)) throw Error('实体牌校验失败，阶段 ' + g.phase);
    return {
      seed: g.initial, phase: g.phase, turn: g.turn, round: g.round, demo: g.demo,
      map: D.map(g).name, pos:g.pos, mask:g.mask, start:D.map(g).start, steps:g.steps,
      reference:!!g.reference, compact:!!g.compact,
      hp: g.hp, cards: g.hand[0].map(({id, s, t}) => ({id, s, t})), foeCount: g.hand[1].length,
      cities: g.cities, finished: g.finished, swapped: g.swapped, slash: g.slash,
      weapon:g.equip[0].武器?.t, treasure:g.equip[0].宝物?.t, limit:D.handLimit(g,0),
      won: g.won, pending: g.pending?.t, from: g.pairFrom
    };
  });
  const phase = p => page.waitForFunction(expected => g.phase === expected, p);
  async function declineSelfCounter(name) {
    if ((await state()).phase !== 'counter') return;
    assert(await page.evaluate(t=>g.pending.t===t&&g.pending.p===0&&!g.pending.negated&&
      !g.pending.judging&&g.hand[0].some(c=>c.t==='无懈可击'),name),'应为己方锦囊的自无懈询问');
    assert(await btn('noselfwuxie').isVisible(),'自无懈应允许本局免问');
    await click('pass');
  }
  async function walkWith(card, reload = false) {
    const before = await state();
    await pick(card.id);
    await click('confirm');
    await declineSelfCounter(card.t);
    await phase('jinlan');
    const waiting = await state();
    assert.equal(waiting.steps, before.steps);
    assert.equal(waiting.pos, before.pos);
    assert.equal(await page.evaluate(() => g.pending.s), card.s);
    const landing=Number(await page.locator('#atlas .tile.landing').getAttribute('data-pos'));
    assert(landing>0,'尽览询问应标示最终落点');
    assert.match(await btn('confirm').innerText(), /发动尽览/);
    if (reload) {
      await reloadGame(page);
      assert.deepEqual(await state(), waiting, '尽览询问未能原样恢复');
    }
    await click('confirm');
    const after = await state();
    assert.equal(after.steps, before.steps + 1);
    if(after.finished===before.finished)assert.equal(after.pos+1,landing,'尽览落点与预览应一致');
    assert.equal(after.phase, 'play');
  }
  async function deal(seed, demo = false, compact = true) {
    await page.goto('about:blank');
    await page.goto(url + '#map=1&seed=' + seed + '&demo=' + Number(demo) + '&layout=' + (compact ? 'compact' : 'classic'));
    await enterGame(page);
    await page.waitForFunction(n => g.initial === n && g.phase === 'play', seed);
    assert(await page.locator('.world').isVisible());
    const s = await state();
    assert.equal(s.demo, demo);
    assert.equal(await page.evaluate(()=>g.compact), compact);
    assert.equal(await page.locator('#atlas .tile').count(), compact?25:35);
    return s;
  }
  async function play(name) {
    const card = (await state()).cards.find(c => c.t === name);
    assert(card, '缺牌 ' + name);
    await page.locator('#walk').uncheck();
    await pick(card.id);
    await click('confirm');
  }
  async function finishTurn(skill) {
    await click('end');
    if ((await state()).phase === 'discard') {
      await click('auto');
      await click('confirm');
    }
    await phase('choice');
    if (skill) {
      const option=page.locator('#sheet [data-c=choose]').filter({hasText:skill});
      assert.equal(await option.locator('.skilltag.inst').innerText(),'获技即时');
      await option.click();
    } else {
      // 这组并州局只测士兵出牌与响应，明确放弃回合末的可选决斗。
      await page.locator('#sheet [data-c=choose]').filter({hasText:'并州'}).click();
      await phase('skillpick');
      assert.equal((await state()).pending,'并州');
      assert.match(await page.locator('#sheet .skillbox').innerText(),/决斗/);
      await page.locator('#sheet [data-c=pass]').click();
    }
  }
  // 上图后选择实际解锁的城技，牌局由点击推进。地图宝物独立于军争牌堆。
  async function treasure(seed, province, route, skill, name) {
    await page.goto('about:blank');
    await page.goto(url+'#map='+encodeURIComponent(province)+'&seed='+seed+'&demo=1&layout=reference');
    await enterGame(page);
    await page.waitForFunction(n=>g.initial===n&&g.reference&&g.demo&&g.phase==='play',seed);
    const opening=await state();
    assert.equal(opening.map,province);
    for(const t of route)await walkWith(opening.cards.find(c=>c.t===t));
    assert.equal((await state()).cities,1);
    await finishTurn(skill);
    await phase('play');
    const acquired=await state(), card=acquired.cards.find(c=>c.t===name);
    assert.equal(acquired.round,2);
    assert.equal(acquired.treasure,undefined,'新获得的宝物应先进入手牌');
    assert(card&&card.id>=160);
    assert.equal(await handCard(card.id).locator('.name').textContent(),name);
    await play(name);
    const equipped=await state();
    assert.equal(equipped.treasure,name);
    assert.equal(equipped.cards.length,acquired.cards.length-1);
    assert.equal(equipped.limit,acquired.limit-Number(name==='虚妄之冕'));
    assert.equal(await page.locator('#played .card.treasure').count(),0,'装备中的宝物不应显示在弃牌区');
    await reloadGame(page);
    assert.deepEqual(await state(),equipped,'装备宝物后刷新应恢复整局');
    assert.equal(await page.locator('#played .card.treasure').count(),0,'刷新后不得把装备记录当弃牌');
    const slot=page.locator('#handstat .slot.treasure.filled');
    assert(await slot.isVisible());
    assert.equal(await slot.locator('b').textContent(),name);
    await click('exchange');
    await slot.click();
    assert.equal(await slot.getAttribute('aria-pressed'),'true');
    await click('confirm');
    const swapped=await state();
    assert(swapped.swapped);
    assert.equal(swapped.treasure,undefined);
    assert.equal(swapped.limit,acquired.limit);
    assert.equal(swapped.cards.length,acquired.cards.length);
    assert.notEqual(swapped.cards.at(-1).s,card.s);
    const zones=await page.evaluate(()=>{
      const cards=[...g.pile,...g.bin,...g.hand.flat(),...g.table,...D.board(g,0),...D.board(g,1)];
      return {base:cards.filter(c=>!c.extra).length,extra:cards.filter(c=>c.extra).length,
        discarded:g.bin.filter(c=>c.extra).map(c=>c.id)};
    });
    assert.deepEqual(zones,{base:160,extra:1,discarded:[card.id]});
    console.log('PASS '+province+' · '+skill+'获得'+name+'、装备、刷新与采风，160 张基础牌及 1 张地图宝物均守恒');
  }
  async function catalog() {
    await click('bin');
    if (!await page.locator('.catalog').count()) await click('catalog');
    assert.match(await page.locator('.catalog > .cat-totals').innerText(), /85[\s\S]*50[\s\S]*25/);
    const extras=page.locator('.catalog button[data-extra]');
    assert.deepEqual((await extras.evaluateAll(nodes=>nodes.map(n=>n.dataset.extra))).sort(),
      ['螭纹玉佩','虚妄之冕'].sort());
    for(const name of ['螭纹玉佩','虚妄之冕']){
      await page.locator('.catalog button[data-extra="'+name+'"]').click();
      assert.equal(await page.locator('.catalog [data-extra][aria-pressed=true]').getAttribute('data-extra'),name);
      assert.equal(await page.locator('.cat-preview .card.treasure .name').textContent(),name);
      const info=await page.locator('.cat-info').innerText();
      assert(info.includes(name)&&info.includes('宝物')&&info.includes('摸牌'));
    }
    const ids = new Set();
    for (let i = 0; i < 4; ++i) {
      await page.locator('.cat-suits [data-i="' + i + '"]').click();
      const rows = page.locator('#sheet [data-lookup]');
      assert.equal(await rows.count(), 40);
      (await rows.evaluateAll(list => list.map(x => x.dataset.lookup))).forEach(id => ids.add(id));
      if (i === 0) {
        const names = await rows.evaluateAll(list => list.map(x => x.getAttribute('aria-label')));
        assert.deepEqual(names.filter(s => s.startsWith('方块5 ')).map(s => s.split(' ')[1]).sort(),
          ['闪', '贯石斧', '火杀'].sort());
        assert.equal(names.filter(s => s.startsWith('方块J 闪 ')).length, 3);
        await page.locator('[data-lookup][aria-label^="方块5 火杀 "]').click();
        assert.equal(await page.locator('.catalog [data-extra][aria-pressed=true]').count(),0);
        assert.match(await page.locator('.cat-info').innerText(), /编号 \d{3}.*火杀.*火焰/s);
        assert.equal(await page.locator('.cat-preview .card .name').innerText(),'火杀');
        if (width === 1366) await shot('查牌-方块');
      }
    }
    assert.deepEqual([...ids].map(Number).sort((a,b)=>a-b),Array.from({length:160},(_,i)=>i),
      '军争实体编号须从 0 到 159，宝物应在图鉴单列');
    await close();
  }
  async function spear(seed, type) {
    await deal(seed);
    await play('丈八蛇矛');
    assert.equal((await state()).weapon, '丈八蛇矛');
    await page.locator('#mine .portrait').click();
    assert.match(await page.locator('#sheet').innerText(), /武器\s+♠Q 丈八蛇矛/);
    await close();
    const equipped=page.locator('#handstat .slot.filled').first();
    assert(await equipped.isVisible(),'横屏装备槽应可见');
    assert.match(await equipped.innerText(), /丈八蛇矛/);
    if (type === '决斗') await play(type);
    if (type === '借刀杀人' || type === '南蛮入侵') {
      await finishTurn();
      if (type === '南蛮入侵') {
        await phase('answer');
        assert.equal((await state()).pending, '雷杀');
        await click('pass');
      }
    }
    const from = type === '出牌' ? 'play' : type === '借刀杀人' ? 'borrow' : 'answer';
    await phase(from);
    const before = await state();
    if (type !== '出牌') assert.equal(before.pending, type);
    assert.equal(before.weapon,'丈八蛇矛','使用或响应前应仍装备丈八蛇矛');
    const [a, b] = before.cards;
    await page.locator('#command [data-c=pair]').click();
    await pick(a.id);
    assert(await btn('confirm').isDisabled());
    await click('cancel');
    assert.deepEqual(await state(), before);
    await page.locator('#command [data-c=pair]').click();
    await pick(a.id);
    await reloadGame(page);
    await phase('pair');
    assert.equal((await state()).from, from);
    assert.equal(await page.locator('#cards [aria-pressed=true]').count(), 1);
    assert.equal(await page.locator('#cards [aria-pressed=true]').getAttribute('data-i'), String(a.id));
    await pick(b.id);
    assert.equal(await page.locator('#cards [aria-pressed=true]').count(), 2);
    if (type === '决斗') await shot('丈八蛇矛-决斗响应');
    await click('confirm');
    const after = await state();
    assert.notEqual(after.phase, 'pair');
    assert.equal(after.weapon, '丈八蛇矛');
    assert.equal(after.slash - before.slash, type === '出牌' ? 1 : 0);
    assert.deepEqual(after.cards, before.cards.slice(2));
    assert.equal(after.hp[0], before.hp[0]);
    console.log('PASS 丈八蛇矛 ' + type + ' · 双选、取消、刷新续选及扣牌，开局 ' + seed);
  }
  try {
    // 在页面脚本运行前读取已有存档，只观察存储，不写入牌局。
    const saveKey='peixiu-table-fk160-v4';
    await page.addInitScript(key=>{
      if(location.protocol==='file:'&&!location.hash)window.__beforeWelcome=localStorage.getItem(key);
    },saveKey);
    await page.goto(url);
    const welcome=page.locator('#welcome');
    await welcome.waitFor({state:'visible'});
    assert(await welcome.isVisible());
    const lines=(await welcome.innerText()).replace(/\s/g,'');
    assert(lines.includes('绘湖海于一苇，览山河于一叶'));
    assert(lines.includes('堪舆之经纬，国家之方圆'));
    const startGame=page.locator('#startGame');
    await startGame.waitFor({state:'visible'});
    const [before,stored]=await page.evaluate(key=>[window.__beforeWelcome,localStorage.getItem(key)],saveKey);
    assert.equal(stored,before,'开始前不应写入或替换存档');
    assert.equal(before,null,'独立上下文应无历史进度');
    const resume=page.locator('#continueGame');
    assert(await resume.isHidden(),'无存档时不显示继续入口');
    const setup=await openSetup(page);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),saveKey),null,'打开设置不应生成存档');
    await setup.locator('[data-c=close]').click();
    await setup.waitFor({state:'hidden'});
    assert(await welcome.isVisible()&&await startGame.isVisible(),'取消设置应回到首页');
    assert(await resume.isHidden()&&await page.locator('.world').isHidden());
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),saveKey),null,'取消设置不应生成存档');
    await enterGame(page);
    assert(await page.locator('.world').isVisible());
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    const initial = await state();
    assert.equal(initial.demo, false);
    assert.equal(initial.reference,true);
    assert.equal(initial.pos,initial.start);
    assert.equal(await page.locator('#atlas .here').getAttribute('data-pos'),String(initial.start+1));
    assert.equal(await page.locator('#atlas .town').count(),4);
    assert.equal(initial.foeCount, 4);
    assert.equal(initial.round, 1);
    assert.deepEqual(initial.hp, [4, 4]);
    assert.equal(new Set(initial.cards.map(c => c.s)).size, 4);
    assert.equal(initial.cards.length, 6+4-new Set(initial.cards.slice(0,4).map(c=>c.s)).size,
      '随机开局应有初始 4 张、茂著补缺花色和首轮 2 张');
    assert.equal(new Set(initial.cards.slice(0,-2).map(c=>c.s)).size,4);
    await click('quicknew');
    const quick=await state();
    assert.equal(quick.demo,false);
    assert.equal(quick.reference,true);
    assert.equal(quick.pos,quick.start);
    assert.equal(quick.foeCount,4);
    await click('new');
    await click('replay');
    assert.deepEqual(await state(),quick,'随机重开后同局重练应保留州和牌局');
    await click('new');
    assert.equal(await page.locator('#lselect').inputValue(),'reference');
    assert.equal(await page.locator('#mselect').inputValue(),'-1');
    await page.locator('#lselect').selectOption('classic');
    await page.locator('#mselect').selectOption('0');
    await click('start');
    assert.equal(await page.locator('#atlas .tile').count(),35);
    await reloadGame(page);
    assert.equal(await page.locator('#atlas .tile').count(),35);
    await click('new');
    assert.equal(await page.locator('#lselect').inputValue(),'reference');
    await page.locator('#lselect').selectOption('compact');
    await page.locator('#mselect').selectOption('0');
    await click('start');
    assert.equal(await page.locator('#atlas .here').getAttribute('data-pos'),'19');
    await reloadGame(page);
    assert.equal(await page.locator('#atlas .here').getAttribute('data-pos'),'19');
    await click('new');
    assert.equal(await page.locator('#lselect').inputValue(),'reference');
    await page.locator('#mselect').selectOption('0');
    await page.locator('#dselect').selectOption('1');
    await click('start');
    const demo = await state();
    assert(demo.demo);
    assert.equal(demo.cards.length,6);
    assert.equal(await page.locator('#atlas .here').getAttribute('data-pos'),'24');
    await click('study');
    assert.equal(await page.locator('.study-cell').count(),12);
    assert.equal(await page.locator('.study-cell.current').getAttribute('data-pos'),'24');
    if(width===1366)await shot('自由推演');
    await page.locator('.study-cell[data-pos="4"]').click();
    assert.equal(await page.locator('.study-cell.current').getAttribute('data-pos'),'4');
    await click('study-reset');
    assert.equal(await page.locator('.study-cell.current').getAttribute('data-pos'),'24');
    await close();assert.deepEqual(await state(),demo);
    const [north]=tutorialRoute(demo);
    const mobilePortrait=width<height&&width<=768;
    const metrics = await page.evaluate(port => {
      const outside = ['#theirs .portrait', '#mine .portrait', '#atlas', '#tray', '#command', '#supply',
        '#command [data-c=confirm]', port?'#mine [data-c=person]':'nav [data-c=skins]',
        'nav [data-c=new]', 'nav [data-c=quicknew]', '#command [data-c=end]', '#skills [data-c=exchange]']
        .filter(sel => {
          const rect = document.querySelector(sel).getBoundingClientRect();
          return rect.width < 1 || rect.height < 1 || rect.left < -1 || rect.top < -1 ||
            rect.right > innerWidth + 1 || rect.bottom > innerHeight + 1;
        });
      for (const slot of document.querySelectorAll('#handstat .slot')) {
          if (!slot.offsetWidth) continue;
          const box=slot.getBoundingClientRect(), name=slot.querySelector('b').getBoundingClientRect();
          if(name.left<box.left||name.right>box.right) outside.push('装备位 '+slot.innerText);
        }
        return {outside, overflow: document.documentElement.scrollWidth - innerWidth};
    },mobilePortrait);
    assert.deepEqual(metrics.outside, [], '视口外的关键控件 ' + JSON.stringify(metrics));
    assert(metrics.overflow <= 1, '页面横向溢出');
    await page.mouse.move(1, 1);
    await shot('牌桌-' + width + 'x' + height);
    assert.equal(await page.locator('.compact .tile.town').count(),4);
    assert.equal(await page.locator('.compact .tile.rock:visible').count(),0);
    assert.equal(await page.locator('#handstat .slot:visible').count(),4);
    assert.equal(await page.locator('#theirs .feq').count(),4);
    if(mobilePortrait){
      await page.locator('#mine .portrait').click();
      await page.locator('#sheet [data-c=skins]').click();
    }else await page.locator('nav [data-c=skins]').click();
    await page.locator('#skin-status[data-state=ready]').waitFor();
    if(width===1366)await shot('导入卡面');
    const modalOverflow=()=>page.locator('#sheet').evaluate(el=>el.scrollWidth-el.clientWidth);
    assert(await modalOverflow()<=1);
    await click('gallery');
    assert.equal(await page.locator('.skin-gallery .card').count(),45);
    assert.equal(await page.locator('.skin-gallery .card:not(.treasure)').count(),43);
    const art=await page.locator('.skin-gallery [data-skin=builtin] .cardart').evaluateAll(nodes=>
      nodes.map(node=>[node.style.backgroundImage,node.style.backgroundPosition].join(' ')));
    assert.equal(new Set(art).size,45,'图鉴应有 43 种基础牌和 2 种宝物的独立插画');
    assert(art.every(s=>s.startsWith('var(--ink')));
    assert(await modalOverflow()<=1);
    if(width===1366){
      await page.setViewportSize({width:1366,height:1240});
      const gallery=page.locator('.skin-gallery');
      const box=await gallery.boundingBox();
      assert(box.y>0&&box.y+box.height<1240);
      await gallery.screenshot({path:path.join(reports,'卡面图鉴.png'),animations:'disabled'});
      await page.setViewportSize({width,height});
    }
    await close();
    await pick(north.id);
    const tip=page.locator('#cardtip.show');
    assert.equal(await tip.locator('strong').innerText(),'诸葛连弩');
    assert.match(await tip.locator('.ct-dir').innerText(),/北↑/);
    const tipBox=await tip.boundingBox();
    assert(tipBox&&tipBox.x>=0&&tipBox.x+tipBox.width<=width+1&&tipBox.y>=0);
    assert.equal(await page.locator('#atlas .routevec').getAttribute('viewBox'),'0 0 500 500');
    assert.equal(await page.locator('#atlas .tile.landing').getAttribute('data-pos'),'14',
      '并州向北先到第 4 格，再经雁门向南 2 格');
    if(width>=1366){
      const journey=page.locator('#journey');
      assert(await journey.isVisible());
      assert.match(await journey.innerText(),/第\s*24\s*格\s*→\s*第\s*14\s*格[\s\S]*雁门/);
    }
    if(width===1366){await page.mouse.move(1,1);await shot('并州走图')}
    await pick(north.id);
    assert.equal(await tip.count(),0,'取消选牌应收起气泡');
    await catalog();
    await click('exchange');
    const last = demo.cards.at(-1);
    await pick(last.id);
    await click('confirm');
    const swapped = await state();
    assert(swapped.swapped);
    assert.equal(swapped.cards.length, demo.cards.length);
    assert.notEqual(swapped.cards.at(-1).s, last.s);
    await reloadGame(page);
    assert.deepEqual(await state(), swapped);
    await click('new');
    await click('replay');
    assert.deepEqual(await state(), demo);
    console.log('PASS ' + width + '×' + height + ' · 随机局、教学设置、视口、查牌 160 张、采风、恢复及重练');
    if (width === 390 || width === 1366) {
     for(const [seed,compact] of [[4932,false],[2880,true]]){
      const start = await deal(seed, true, compact);
      for (const card of tutorialRoute(start)) await walkWith(card);
      for (let i = 0; i < 2; ++i) {
        const draw=(await state()).cards.find(c=>c.t==='无中生有');
        if(!i) await walkWith(draw);
        else{
          await pick(draw.id);
          await click('confirm');
          await declineSelfCounter(draw.t);
          assert.equal((await state()).phase,'play','西侧已到边界，应跳过尽览询问');
        }
      }
      const many = await state();
      assert.equal(many.cards.length, 13);
      await click('exchange');
      for (const card of many.cards) {
        await page.mouse.move(1, 1);
        await pick(card.id);
        assert.equal(await page.locator('#cards [aria-pressed=true]').getAttribute('data-i'), String(card.id));
        await pick(card.id);
      }
      await pick(many.cards[0].id);
      await pick(many.cards[1].id);
      assert.equal(await page.locator('#cards [aria-pressed=true]').count(), 2);
      assert.equal(await tip.locator('strong').innerText(),many.cards[1].t);
      assert.match(await tip.locator('.ct-cnt').innerText(),/已选\s*2\s*张/);
      await page.waitForSelector('#toast.show',{state:'hidden'});
      if(compact)await shot('叠牌多选-'+width);
      await click('cancel');
      assert.deepEqual(await state(), many);
      console.log('PASS ' + width + 'px · 13 张手牌逐张点选、取消，'+(compact?'简图':'原图')+'开局 '+seed);
     }
    }
    await deal(5);
    await play('丈八蛇矛');
    const equipped=await state();
    await click('exchange');
    const slot=page.locator('#handstat .slot.filled[data-c=cost]');
    assert.equal(await slot.count(),1);
    assert.match(await slot.innerText(),/丈八蛇矛/);
    await slot.click();
    assert.equal(await slot.getAttribute('aria-pressed'),'true');
    assert.match(await page.locator('#command').innerText(), /已选 1 张/);
    await reloadGame(page);
    assert.match(await page.locator('#command').innerText(), /已选 1 张/);
    await click('confirm');
    const after=await state();
    assert(after.swapped);assert.equal(after.weapon,undefined);
    assert.equal(after.cards.length,equipped.cards.length+1);
    assert.notEqual(after.cards.at(-1).s,'R');
    console.log('PASS '+width+'px · 装备采风及刷新续选');
    if(width===390)await treasure(8,'兖州',['顺手牵羊','诸葛连弩'],'泰山','螭纹玉佩');
    if(width===1366)await treasure(606,'司州',['过河拆桥'],'温县','虚妄之冕');
    if (width !== 1366) return;
    await deal(409);
    await play('丈八蛇矛');
    await play('决斗');
    assert.equal((await state()).phase,'answer');
    await click('pair');
    await pick((await state()).cards[0].id);
    await page.keyboard.press('Escape');
    assert.equal((await state()).phase,'answer');
    await click('pass');
    assert.equal((await state()).hp[0],3);
    console.log('PASS 决斗中 Esc 取消丈八并承受伤害');

    await page.goto('about:blank');
    await page.goto(url+'#map=1&seed=2524&demo=1&layout=reference');
    await enterGame(page);
    await page.waitForFunction(()=>g.reference&&g.demo&&g.initial===2524);
    const tutorial=await state();
    for (const [i,card] of tutorialRoute(tutorial).entries()) await walkWith(card,i===0);
    assert.equal((await state()).weapon,'诸葛连弩');
    assert.equal((await state()).finished, 1);
    assert.equal((await state()).cities, 4);
    await click('fold');
    await page.waitForSelector('#cycleTray',{state:'detached'});
    assert.equal(await page.locator('#played .shownCard').count(), 4);
    assert.equal(await page.locator('#played .shownCard.dim').count(), 3);
    assert.match(await page.locator('#played').innerText(), /士兵/);
    const recent=await page.locator('#played figure').allTextContents();
    await reloadGame(page);
    assert.deepEqual(await page.locator('#played figure').allTextContents(),recent,'重载后应保留四张牌和来源');
    await click('fold');
    await click('art');
    await page.locator('#art-file-me').setInputFiles(path.join(__dirname, 'pairArt.jpg'));
    await page.waitForSelector('html.custom-me');
    await reloadGame(page);
    assert(await page.locator('html.custom-me').count());
    await click('art');
    const downloading = page.waitForEvent('download');
    await page.locator('[data-art=export]').click();
    const download = await downloading;
    const exported = path.join(path.dirname(require('node:url').fileURLToPath(url)), '导出验证.html');
    assert.equal(fs.existsSync(exported),false);
    try {
      await download.saveAs(exported);
      const html=fs.readFileSync(exported,'utf8');
      assert(!html.includes('"journal":[')&&!html.includes('"pile":[')&&!html.includes('pairArt.jpg'));
      const check=await context.newPage();
      const issues=[];
      check.on('pageerror', e=>issues.push(String(e)));
      check.on('request', req=>{if(!/^(file:|data:|blob:)/.test(req.url()))issues.push(req.url())});
      await check.goto(pathToFileURL(exported).href+'#seed=384&map=1');
      await enterGame(check);
      await check.waitForSelector('html.custom-me');
      assert(await check.evaluate(()=>Junzheng.valid(g)&&g.initial===384&&g.finished===0&&!navigator.onLine));
      assert.deepEqual(issues,[]);
      await check.close();
    } finally {
      if(fs.existsSync(exported))fs.unlinkSync(exported);
    }
    await page.locator('[data-art=reset][data-for=me]').click();
    assert.equal(await page.locator('html.custom-me').count(), 0);
    await close();
    console.log('PASS 教学四步并州、收放地图、本地立绘导入、恢复、导出离线重开及重置');
    // 384 的智能士兵现在会先用过河拆桥拆掉武器。1338 保留雷杀后南蛮的次序和丈八响应条件。
    for (const [seed, type] of [[5,'出牌'], [409,'决斗'], [55,'借刀杀人'], [1338,'南蛮入侵']]) {
      await spear(seed, type);
    }

    const winning = await deal(433);
    for (const name of ['诸葛连弩', '雷杀', '雷杀', '火杀', '杀']) await play(name);
    await phase('end');
    assert.equal((await state()).won, 0);
    assert.match(await page.locator('#popupTitle').innerText(), /胜利/);
    await shot('胜利-连弩');
    await page.locator('#sheet [data-c=replay]').click();
    assert.deepEqual(await state(), winning);

    const losing = await deal(37);
    await finishTurn();
    for (let i = 0; i < 4; ++i) {
      await phase('answer');
      await click('pass');
    }
    await phase('rescue');
    const rescue = await state();
    assert.equal(rescue.hp[0], 0);
    await reloadGame(page);
    assert.deepEqual(await state(), rescue);
    await click('pass');
    await phase('end');
    assert.equal((await state()).won, 1);
    assert.match(await page.locator('#popupTitle').innerText(), /败/);
    await shot('落败-放弃救援');
    await page.locator('#sheet [data-c=replay]').click();
    assert.deepEqual(await state(), losing);

    await deal(572);
    await finishTurn();
    for (let i = 0; i < 3; ++i) {
      await phase('answer');
      await click('pass');
    }
    await phase('rescue');
    await click('confirm');
    assert.equal((await state()).hp[0], 1);
    console.log('PASS 连弩出杀获胜、弃牌择技、AI 连攻、濒死续局、败局重练及用桃自救');
  } catch (e) {
    console.error('失败视口 ' + width + '×' + height, await state().catch(() => ''), errors);
    await shot('浏览器失败现场-' + width).catch(() => {});
    throw e;
  } finally {
    await context.close();
  }
}

async function main() {
  fs.mkdirSync(reports, {recursive:true});
  const isolated = fs.mkdtempSync(path.join(reports, '独立单文件 '));
  const copy = path.join(isolated, '裴秀 演练.html');
  let browser;
  try {
    fs.copyFileSync(input, copy, fs.constants.COPYFILE_EXCL);
    assert.equal(fs.readdirSync(isolated).length, 1);
    const channel=process.env.PEIXIU_BROWSER==='msedge'?'msedge':'chrome';
    browser = await chromium.launch({channel, headless:true});
    console.log(channel+' ' + browser.version() + ' · 无头模式，断网上下文，独立副本 file://');
    // 桌面完整对局含士兵行动计时。其间并行检查其他尺寸，每个视口使用独立的存储及页面。
    const url=pathToFileURL(copy).href;
    const tracks=await Promise.allSettled([
      run(browser,url,1366,768),
      (async()=>{
        for(const [w,h] of [[1920,1080],[390,844],[844,390]])await run(browser,url,w,h);
      })()
    ]);
    for(const result of tracks)if(result.status==='rejected')throw result.reason;
    assert.deepEqual(errors, []);
    console.log('PASS 无外部请求、页面异常或控制台错误。仅通过界面操作推进，未注入牌局。');
  } finally {
    await browser?.close();
    if (fs.existsSync(copy)) fs.unlinkSync(copy);
    fs.rmdirSync(isolated);
  }
}
if(require.main===module)main().catch(e => {console.error(e); process.exitCode = 1;});
