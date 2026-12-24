import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../dist/career.js';
import { ShopDay, TYPES } from '../dist/engine.js';
import { DESIGNS, GUESTS, PLACES, STORY, UPGRADES, DEED } from '../dist/data.js';
import { play } from '../tools/simulate.mjs';

const at = (day, over = {}) => { let s = C.newGame(42); while (s.day < day) { s.phase = 'evening'; s = C.sleep(s); } return Object.assign(s, over); };
const closed = (s, change = {}) => { const d = new ShopDay(C.dayConfig(s)); Object.assign(d, change); d.open = false; return d; };

test('targets and crowds grow steadily, and a good player gains about half a level a day', () => {
  for (let level = 1; level < 30; level++) {
    assert.ok(C.target(level + 1) > C.target(level) && C.target(level + 1) < 1.16 * C.target(level), `level ${level}`);
    assert.ok(C.crowd(level + 1) >= C.crowd(level));
  }
  let level = 1, exp = 0;
  for (let day = 1; day <= 30; day++) { exp += C.rankOf(150).exp + 12; while (exp >= C.need(level)) { exp -= C.need(level); level++; } }
  assert.ok(level >= 14 && level <= 18, `level ${level} on day 30`);
});

test('ranks', () => {
  assert.deepEqual([130, 122, 105, 85, 65, 10].map(p => C.rankOf(p).name), ['S', 'S', 'A', 'B', 'C', 'D']);
});

test('deliveries are paid for at closing time, except on the first three days', () => {
  for (const [cans, bill] of [[21.5, 970], [40, 1800]]) {
    const s = at(9), d = closed(s); d.delivered.cream = cans; const gold = s.gold;
    assert.equal(C.settle(s, d).bill, bill); assert.equal(s.gold, gold - bill);
  }
  const s = at(2), d = closed(s); d.delivered.cream = 50;
  assert.equal(C.settle(s, d).bill, 0);
});

test('every guest, place and quest is introduced by the paper on the right day', () => {
  for (const g of GUESTS.filter(x => x.from > 1)) assert.ok(STORY[g.from].text.includes(g.name.split(' ').at(-1)) || STORY[g.from].head.includes(g.name), g.name);
  for (let i = 1; i <= 15; i++) { assert.ok(STORY[i].head && STORY[i].text.length < 330, `day ${i}`); assert.ok(C.questText(STORY[i].quest), `quest ${i}`); }
  for (const p of PLACES.filter(x => x.keeper)) assert.ok(GUESTS.some(g => g.id === p.keeper));
  assert.ok(DESIGNS.every((d, i) => !i || (d.price > DESIGNS[i - 1].price && d.level > DESIGNS[i - 1].level)));
  assert.equal(new Set(UPGRADES.map(u => u.id)).size, UPGRADES.length);
});

test('quests: counted once, rewarded, and any quest kind can be described', () => {
  const s = at(3); assert.equal(s.quest.kind, 'golden');
  const d = closed(s); d.stats.golden = 1; const r = C.settle(s, d);
  assert.equal(r.quest.kind, 'golden'); assert.equal(s.stars, 4); assert.ok(s.questDone);
  for (let day = 16; day < 60; day++) { const t = at(day); assert.ok(C.questText(t.quest).length > 10, t.quest.kind); assert.ok(C.rewardText(t.quest)); }
});

test('the stock quest is checked when the shop opens', () => {
  const s = at(4, { gold: 9000 }); assert.equal(C.openShop(s), null);
  assert.ok(C.buyRestock(s)); assert.ok(s.stock.cream >= 24 && s.stock.sugar >= 24); assert.equal(C.restock(s).cost, 0);
  assert.equal(C.openShop(s).kind, 'stock'); assert.ok(s.exp > 0);
});

test('night: cream spoils, one leftover of each type stays, golden first, hearts mend', () => {
  const s = at(9, { hearts: 1 }); s.stock.cream = 80; s.stock.cocoa = 50;
  s.leftovers = { white: [{}, {}], milk: [{}, { gold: true }, {}], dark: [] };
  C.sleep(s); assert.deepEqual([s.stock.cream, s.stock.cocoa, s.hearts], [0, 50, 3]);
  assert.deepEqual(TYPES.map(t => s.shelf[t].length), [1, 1, 0]); assert.ok(s.shelf.milk[0].gold);
  s.upgrades.push('icebox', 'dome'); s.stock.cream = 80; s.leftovers.dark = [{}, {}, {}, {}];
  C.sleep(s); assert.equal(s.stock.cream, 60); assert.equal(s.shelf.dark.length, 3);
});

test('designs: buy, learn with gold or stars, and the dearest one goes on sale', () => {
  const s = at(5, { level: 6, gold: 30000, stars: 20 }); assert.equal(s.designs.tile, false);
  assert.equal(C.chooseDesign(s, 'tile'), false);
  assert.ok(C.payLesson(s, 'tile')); assert.equal(s.gold, 28500);
  assert.equal(C.learn(s, 'tile').quest.kind, 'learn'); assert.equal(C.priceNow(s), 460);
  assert.ok(C.buyDesign(s, 'shell')); assert.equal(C.buyDesign(s, 'castle'), false);
  assert.ok(C.learn(s, 'shell', true)); assert.equal(s.stars, 8); assert.equal(C.priceNow(s), 610);
  assert.ok(C.chooseDesign(s, 'button')); assert.equal(C.priceNow(s), 400);
});

test('your own drawing: more care, better marks', () => {
  const blank = Array(144).fill(0), full = Array(144).fill(1);
  const art = blank.map((_, i) => { const x = i % 12, y = i / 12 | 0, r = Math.hypot(x - 5.5, y - 5.5); return r < 5.6 ? 1 + (Math.floor(r) + (Math.abs(x - 5.5) > 2 ? 1 : 0)) % 4 : 0; });
  assert.equal(C.judge(blank), 1); assert.ok(C.judge(full) <= 2); assert.ok(C.judge(art) >= 4, `${C.judge(art)}`);
  const s = at(10, { stars: 12, level: 8 }); assert.ok(C.mouldOwn(s, art, 'Bullseye').price > 700); assert.equal(s.stars, 2);
  assert.ok(C.chooseDesign(s, 'own')); assert.equal(C.priceNow(s), s.own.price); assert.equal(C.mouldOwn(s, art, 'x'), null);
});

test('presents make friends, once an evening each, and friends tip', () => {
  const s = at(8); s.leftovers = { white: [], milk: [{}, { gold: true }], dark: [{}] };
  assert.deepEqual(C.giveTo(s, 'tock', 'milk'), { likes: true, golden: true, up: true });
  assert.equal(C.giveTo(s, 'tock', 'dark'), null); assert.equal(C.giveTo(s, 'fern', 'dark').likes, false);
  assert.equal(C.dayConfig(s).guests.find(g => g.id === 'tock').tip, 0.04);
});

test('pips: hire, employ, pair, sprout', () => {
  const s = at(9, { gold: 99999 }); assert.equal(s.market.length, 2); const p = s.market[0];
  assert.ok(C.buyPip(s, p.id)); assert.ok(C.employ(s, p.id, 1)); assert.equal(s.team[1], p.id); assert.equal(C.employ(s, p.id, 0), false);
  assert.ok(C.pair(s, s.pips[0].id, p.id)); assert.equal(s.seeds.length, 1); const n = s.pips.length;
  for (let i = 0; i < C.SPROUT; i++) C.sleep(s);
  assert.equal(s.pips.length, n + 1); assert.equal(s.seeds.length, 0); assert.match(s.news.text, /sprouted/);
  assert.equal(C.dayConfig(s).pips.length, 3); assert.equal(new Set(s.pips.map(x => x.id)).size, s.pips.length);
});

test('investing and upgrades change prices and the shop', () => {
  const s = at(12, { gold: 200000, level: 10 }); C.invest(s, 'dairy'); assert.equal(C.packPrice(s, 'cream'), 380); C.invest(s, 'dairy');
  assert.equal(C.packPrice(s, 'cream'), 290); assert.equal(C.invest(s, 'dairy'), false);
  for (const u of UPGRADES) assert.ok(C.buyUpgrade(s, u.id), u.id); assert.equal(C.buyUpgrade(s, 'bell'), false);
  const c = C.dayConfig(s); assert.deepEqual([c.tankSize, c.tanks, c.shelfSize, c.coinLife, c.patience, c.drain, c.customers], [26, 2, 8, 2, 1.15, true, 19]);
});

test('the clock tower brings back the morning before the last shop day', () => {
  let s = at(9, { gold: 20000 }); C.openShop(s); C.settle(s, closed(s, { sales: 100 })); s = C.sleep(s);
  assert.equal(s.day, 10); const b = C.rewind(s); assert.equal(b.day, 9); assert.equal(b.gold, 16000); assert.equal(b.phase, 'morning');
  assert.equal(C.rewind(b), null);
});

test('the deed: pay, or get ten more days', () => {
  const s = at(30, { gold: 5000 }); assert.ok(C.deedDue(s)); assert.equal(C.payDeed(s), false); assert.equal(s.deedDay, 40); assert.ok(!C.deedDue(s));
  s.gold = DEED + 1; assert.ok(C.payDeed(s)); assert.equal(s.gold, 1); assert.equal(s.deed, 30);
});

test('a save survives the trip through text, and nonsense does not load', () => {
  const s = at(12); assert.deepEqual(C.load(JSON.stringify(s)), s);
  for (const x of ['', 'null', '{}', '{"v":0,"day":3,"pips":[]}']) assert.equal(C.load(x), null);
});

test('bots can play the whole story, and the deed is within reach', () => {
  const runs = Array.from({ length: 12 }, (_, i) => play('steady', 500 + i, 35));
  const mean = (day, k) => runs.reduce((n, r) => n + r.log[day - 1][k], 0) / runs.length;
  for (const day of [1, 2, 3, 4]) assert.ok(mean(day, 'percent') > 125 && mean(day, 'percent') < 190, `day ${day}: ${mean(day, 'percent')}%`);
  assert.ok(runs.every(r => r.state.deed), 'steady players buy the deed');
  for (const r of runs) for (const l of r.log) assert.ok(Object.values(l).every(v => typeof v !== 'number' || Number.isFinite(v)));
  assert.ok(Array.from({ length: 12 }, (_, i) => play('casual', 900 + i, 41)).filter(r => r.state.deed).length >= 11, 'and slow ones by day 40');
});
