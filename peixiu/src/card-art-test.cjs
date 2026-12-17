// 仅使用项目已有的原创图片，借助 Playwright 测试真实浏览器中的本地卡面、缓存与导出。
// 在工程根目录运行 node peixiu/src/card-art-test.cjs [peixiu/peixiu-offline.html]
'use strict';
const {enterGame,reloadGame}=require('./browser-test.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const input = path.resolve(process.argv[2] || path.join(__dirname, '../peixiu-offline.html'));
const reports = path.resolve(__dirname, '../../reports');
const errors = [];
const jpg = (name, file) => ({
  name: name + '.jpg', mimeType: 'image/jpeg', buffer: fs.readFileSync(path.join(__dirname, file))
});

async function check(browser, file, output) {
  const ctx = await browser.newContext({
    offline:true, acceptDownloads:true, reducedMotion:'reduce', locale:'zh-CN',
    viewport:{width:1366, height:768}
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(String(e)));
  page.on('request', req => {
    if (!/^(file:|data:|blob:)/.test(req.url())) errors.push('外部请求 ' + req.url());
    if (req.url().startsWith('file:') && !req.isNavigationRequest()) errors.push('依赖其他本地文件 ' + req.url());
  });
  const local = pathToFileURL(file).href;
  const ready = page.locator('#skin-status[data-state=ready]');
  const open = async () => {
    await page.locator('button[data-c=skins]').first().click();
    await ready.waitFor();
  };
  const close = async () => {
    await page.locator('#sheet [data-c=close]').first().click();
    await page.locator('#sheet[open]').waitFor({state:'hidden'});
  };
  const card = id => page.locator('#cards .card[data-c=card][data-i="' + id + '"]');
  const skin = (id, mode) => page.locator('#cards .card[data-i="' + id + '"][data-skin="' + mode + '"]').waitFor();
  const count = () => page.locator('#cards .card:is([data-skin=name],[data-skin=face])').count();
  const snapshot = () => page.evaluate(() => {
    if (!Junzheng.valid(g)) throw Error('实体牌缺失或重复');
    return JSON.stringify(g);
  });
  async function deal(seed, demo) {
    await page.goto('about:blank');
    await page.goto(local + '#map=1&seed=' + seed + '&demo=' + Number(demo));
    await enterGame(page);
    await page.waitForFunction(([n, d]) => g.phase === 'play' && g.initial === n && g.demo === d, [seed, demo]);
    return snapshot();
  }
  try {
    const start = await deal(2524, true);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    const snatch = await page.evaluate(() => g.hand[0].find(c => c.t === '顺手牵羊').id);
    assert.equal(await page.evaluate(() => g.played), 0);
    if (output) {
      assert.equal(await count(), 0);
      const before = await card(snatch).screenshot({animations:'disabled'});
      await open();
      const picker = page.locator('#skin-files');
      const {archive}=require('./card-zip-test.cjs');
      const zip=page.locator('#skin-zip');
      const importZip=entries=>zip.setInputFiles({name:'测试.zip',mimeType:'application/zip',buffer:archive(entries)});
      const keys=await page.evaluate(()=>[...new Set(Junzheng.cards.map(c=>c.key))]);
      assert.equal(keys.length,43);
      const images=Array.from({length:160},(_,i)=>({name:'整牌/'+String(i+1).padStart(3,'0')+'.png',body:before,method:8}));
      for (const key of keys)images.push({name:'插画/'+key+'.png',body:before,method:0});
      images.push({name:'杂项/不属于牌表.png',body:before},{name:'说明.txt'},{name:'001-桃.png',body:before});
      await importZip(images);
      await ready.filter({hasText:'已导入 203 张'}).waitFor();
      assert.match(await ready.innerText(),/跳过 2 张/);
      assert.match(await page.locator('#skin-summary').innerText(),/43 \/ 45.*160 \/ 160/);
      assert(await page.evaluate(()=>Junzheng.cards.every(c=>CardArt.get(c)?.type==='face')));
      assert.equal(await page.locator('#skin-preview img').count(),6);
      await page.locator('[data-skin-action=next]').click();
      assert.match(await page.locator('#skin-index').innerText(),/2 \/ 34/);
      await importZip([{name:'../001.png',body:before}]);
      await ready.filter({hasText:'未导入'}).waitFor();
      assert(await page.evaluate(()=>Junzheng.cards.every(c=>CardArt.get(c)?.type==='face')));
      await page.locator('[data-skin-action=reset]').click();
      await ready.filter({hasText:'已恢复默认卡面'}).waitFor();
      await page.locator('.skin-panel summary').click();
      await page.locator('#skin-bind').selectOption('name|顺手牵羊');
      await page.locator('#skin-single').setInputFiles(jpg('任意名字','pairArt.jpg'));
      await ready.filter({hasText:'已导入 1 张'}).waitFor();
      await skin(snatch,'name');
      assert.equal(await count(),1);
      await page.locator('[data-skin-action=remove]').click();
      await ready.filter({hasText:'已恢复此项'}).waitFor();
      assert.equal(await count(),0);
      assert.equal(await snapshot()===start,true);
      console.log('PASS 本地合成 ZIP 导入 160 张整牌和 43 个 FreeKill 牌名、翻页、异常包保留原图、手动指定及单独恢复');
      assert(await picker.evaluate(el => el.type === 'file' && el.multiple));
      // “闪”是教学手牌之一，损坏文件若被错误识别会直接改变可见卡面。
      await picker.setInputFiles([
        jpg('顺手牵羊', 'tiles2.jpg'),
        jpg('001', 'desk2.jpg'),
        jpg('决斗', 'landArt.jpg'),
        jpg('不在牌表中的名字', 'tiles2.jpg'),
        {name:'闪.jpg', mimeType:'image/jpeg', buffer:Buffer.from([255,216,255,224,0,0,1])}
      ]);
      await ready.filter({hasText:/已导入\s*3\s*张/}).waitFor();
      const message = await ready.innerText();
      assert.match(message, /跳过\s*2\s*张/);
      await close();
      await skin(snatch, 'name');
      assert.equal(await count(), 1);
      assert.equal(await snapshot() === start, true, '导入改变了对局');
      await page.mouse.move(1, 1);
      const after = await card(snatch).screenshot({animations:'disabled'});
      assert(!before.equals(after), '导入后卡面未变化');
      console.log('PASS 多选导入，跳过未知牌名及损坏图片。' + message);
      await reloadGame(page);
      await skin(snatch, 'name');
      assert.equal(await snapshot() === start, true, '重载对局发生变化');
    } else {
      await skin(snatch, 'name');
      assert.equal(await count(), 1);
      console.log('PASS 导出文件在新浏览器上下文中独立打开，未携带旧局进度');
    }

    await card(snatch).click();
    assert.equal(await card(snatch).getAttribute('aria-pressed'), 'true');
    await page.locator('#command [data-c=confirm]').click();
    assert.equal(await card(snatch).count(), 0);
    assert.equal(await page.evaluate(() => g.played), 1);
    await snapshot();
    const duel = await deal(15, false);
    assert.equal(await page.evaluate(() => g.hand[0].find(c => c.id === 0)?.t), '决斗');
    await skin(0, 'face');
    assert.equal(await count(), 1, '001 必须优先于同名决斗卡图');
    console.log('PASS ' + (output ? '重载后' : '独立导出后') + '按牌名出牌、按 CSV 序号覆盖及 160 张实体守恒');

    await open();
    if (output) {
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.locator('[data-skin-action=export]').click()
      ]);
      await download.saveAs(output);
      assert.equal(await download.failure(), null);
      assert.match(download.suggestedFilename(), /\.html?$/i);
      assert.equal(fs.readdirSync(path.dirname(output)).length, 1);
      assert.equal(await snapshot() === duel, true, '导出改变了对局');
    }
    await page.locator('[data-skin-action=reset]').click();
    await page.locator('#cards [data-skin=face]').waitFor({state:'detached'});
    await ready.waitFor();
    await close();
    await open();
    await close();
    assert.equal(await count(), 0, '重开卡面面板后重置失效');
    await reloadGame(page);
    await open();
    await close();
    assert.equal(await snapshot() === duel, true, '重置改变了对局');
    assert.equal(await count(), 0, '重载后序号图重置失效');
    await deal(2524, true);
    assert.equal(await count(), 0, '重载后牌名图重置失效');
    console.log('PASS ' + (output ? '原版' : '导出版') + '卡面重置、重新打开面板及刷新后恢复默认图');
  } catch (e) {
    console.error('卡面状态', await page.locator('#skin-status').allTextContents(), errors);
    throw e;
  } finally {
    await ctx.close();
  }
}

async function main() {
  fs.mkdirSync(reports, {recursive:true});
  const source = path.join(fs.mkdtempSync(path.join(reports, '卡面测试 ')), '单文件.html');
  const exported = path.join(fs.mkdtempSync(path.join(reports, '卡面导出 ')), '含卡图.html');
  let browser;
  try {
    fs.copyFileSync(input, source, fs.constants.COPYFILE_EXCL);
    const channel = process.env.PEIXIU_BROWSER === 'msedge' ? 'msedge' : 'chrome';
    browser = await chromium.launch({channel, headless:true});
    console.log(channel + ' ' + browser.version() + ' · file:// 断网，两个隔离上下文');
    await check(browser, source, exported);
    await check(browser, exported);
    assert.deepEqual(errors, []);
    console.log('PASS 无外部请求、外部文件依赖或页面异常');
  } finally {
    await browser?.close();
    for (const file of [source, exported]) {
      if (fs.existsSync(file)) fs.unlinkSync(file);
      fs.rmdirSync(path.dirname(file));
    }
  }
}
main().catch(e => {console.error(e); process.exitCode = 1;});
