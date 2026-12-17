'use strict';

// node deck-test.cjs  ·  无网络或第三方依赖
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const filename = path.join(__dirname, 'junzheng.js');
const sandbox = {};
sandbox.window = sandbox;
sandbox.self = sandbox;
const cards = vm.runInNewContext(readFileSync(filename, 'utf8') + '\n;Junzheng.cards', sandbox,
  { filename, timeout: 2000 });
assert.ok(Array.isArray(cards), 'Junzheng.cards 应为数组');
assert.equal(cards.length, 160, '总牌数');

const suits = { U: '♦', L: '♥', D: '♣', R: '♠' };
const ranks = [null, 'A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'];
const kinds = {
  基本: '杀 火杀 雷杀 闪 桃 酒',
  锦囊: '过河拆桥 顺手牵羊 决斗 借刀杀人 无中生有 无懈可击 铁索连环 火攻 万箭齐发 南蛮入侵 桃园结义 五谷丰登',
  延时: '闪电 乐不思蜀 兵粮寸断',
  武器: '诸葛连弩 青釭剑 雌雄双股剑 寒冰剑 古锭刀 贯石斧 青龙偃月刀 丈八蛇矛 方天画戟 朱雀羽扇 麒麟弓',
  防具: '八卦阵 仁王盾 藤甲 白银狮子',
  进攻马: '大宛 赤兔 紫骍',
  防御马: '绝影 爪黄飞电 骅骝 的卢'
};
const kindByName = new Map(Object.entries(kinds).flatMap(([kind, names]) =>
  names.split(' ').map(name => [name, kind])));

// SHA-256 基准来自独立整理的 160 张牌，分包另据 OL BWIKI 逐条核对。
// https://wiki.biligame.com/sgsol/标准包卡牌
// https://wiki.biligame.com/sgsol/军争篇卡牌
const fullHash = '85424b0587d1e89d01934ec0380185db2aa075fc10597b7e53a270ee1e128e8b';
const packs = {
  标准: { n: 104, hash: 'f5129227a54a406827c78aec6a7916b9c3e79c1be8eb52f6a7865fb33c43c407' },
  EX:   { n: 4,   hash: 'a77d00828a105bded1a9559f9645992e2319be46afa4a58d33235ad3753c47d3' },
  军争: { n: 52,  hash: '4b94600f539b4a32581187f75bf3c67bed06728ff4d64ac52fe3467bf8fa093a' }
};

const rows = Array.from(cards, ({ id, t, s, r, pack, kind }, index) => {
  assert.equal(id, index, '牌序与 id 应一致');
  const label = 'id=' + id + ' ' + s + r + ' ' + t;
  assert.ok(Object.hasOwn(suits, s), label + ' 花色无效');
  assert.ok(ranks.indexOf(r) > 0, label + ' 点数无效');
  assert.ok(Object.hasOwn(packs, pack), label + ' 分包无效');
  assert.ok(kindByName.has(t), label + ' 不属于标准军争 160 张');
  assert.equal(kind, kindByName.get(t), label + ' 类别错误');
  return [suits[s], ranks.indexOf(r), t];
});
const count = (suit, rank, name) => rows.filter(([s, r, t]) =>
  s === suit && r === rank && (name === undefined || name === t)).length;

assert.equal(new Set(rows.map(row => row[2])).size, 43, '牌名数（区分三种杀）');
assert.deepEqual(Object.keys(kinds).map(k => cards.filter(c => c.kind === k).length),
  [85, 43, 7, 12, 6, 3, 4], '各类别数量');
for (const suit of Object.values(suits)) {
  assert.equal(rows.filter(row => row[0] === suit).length, 40, suit + ' 总数');
  const extra = '♠♣'.includes(suit) ? 2 : 12;
  for (let r = 1; r <= 13; ++r) {
    assert.equal(count(suit, r), r === extra ? 4 : 3, suit + ranks[r] + ' 张数');
  }
}
assert.equal(count('♦', 11, '闪'), 3, '♦J 闪应保留三份');
assert.equal(count('♥', 6, '桃'), 2, '♥6 桃应保留两份');
assert.equal(count('♦', 5, '木牛流马'), 0);
assert.equal(count('♦', 12, '银月枪'), 0);

// 各三元组先单独编码，再按字符串排序。保留每张重复牌，且不依赖牌堆顺序。
function digest(list) {
  const sorted = list.map(row => JSON.stringify(row)).sort();
  return createHash('sha256').update(JSON.stringify(sorted), 'utf8').digest('hex');
}
for (const [pack, { n, hash }] of Object.entries(packs)) {
  const subset = rows.filter((_, i) => cards[i].pack === pack);
  assert.equal(subset.length, n, pack + ' 张数');
  assert.equal(digest(subset), hash, pack + ' 牌名、花色、点数或重复数有误');
}
assert.equal(digest(rows), fullHash, '全牌堆与独立核对表不一致');
console.log('通过：标准 104 + EX 4 + 军争 52 = 160 张。牌名、花色、点数、类别和重复数均匹配。');
