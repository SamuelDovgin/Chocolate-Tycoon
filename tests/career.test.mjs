import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../dist/career.js';
import { ShopDay, TYPES } from '../dist/engine.js';
import { DESIGNS, GUESTS, PLACES, STORY, UPGRADES, SHARES, WELCOME, ITEMS, DEED, QUAY_DAY } from '../dist/data.js';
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
  const partner = at(9); partner.invest.pantry = 3; const late = closed(partner); late.delivered.sugar = 30;
  assert.equal(C.packPrice(partner, 'sugar'), 290); assert.equal(C.settle(partner, late).bill, 365, 'three shares in the Pantry: 30 at the shelf price of 290 for 24');
});

test('every guest, place and quest is introduced by the paper on the right day', () => {
  for (const g of GUESTS.filter(x => x.from > 1)) assert.ok(STORY[g.from].text.includes(g.name.split(' ').at(-1)) || STORY[g.from].head.includes(g.name), g.name);
  for (const i of [...Array(15).keys()].map(i => i + 1).concat(16, 20, 25)) { assert.ok(STORY[i].head && STORY[i].text.length < 330, `day ${i}`); assert.ok(C.questText(STORY[i].quest), `quest ${i}`); }
  for (const p of PLACES.filter(x => x.keeper)) {
    assert.ok(GUESTS.some(g => g.id === p.keeper && g.place === p.id), `${p.id} has a keeper who lives there`);
    assert.equal(SHARES.text[p.id].length, SHARES.cost.length, `${p.id} sells three shares`);
    assert.equal(WELCOME[p.id].length, 2, `${p.id} has a welcome`);
  }
  assert.equal(PLACES.find(p => p.id === 'quay').from, QUAY_DAY);
  assert.ok(DESIGNS.every((d, i) => !i || (d.price > DESIGNS[i - 1].price && d.level > DESIGNS[i - 1].level)));
  assert.equal(new Set(UPGRADES.map(u => u.id)).size, UPGRADES.length);
  for (const u of UPGRADES) assert.ok(u.steps.every((step, i) => step.name && step.text && (!i || (step.cost > u.steps[i - 1].cost && step.level > u.steps[i - 1].level))), u.id);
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
  s.gear.icebox = s.gear.dome = 1; s.stock.cream = 80; s.leftovers.dark = [{}, {}, {}, {}];
  C.sleep(s); assert.equal(s.stock.cream, 60); assert.equal(s.shelf.dark.length, 3);
  s.gear.icebox = s.gear.dome = 2; s.stock.cream = 80; s.leftovers.dark = Array.from({ length: 9 }, () => ({}));
  C.sleep(s); assert.equal(s.stock.cream, 80); assert.equal(s.shelf.dark.length, 6);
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
  assert.equal(C.sprout(s), 3); for (let i = 0; i < 3; i++) C.sleep(s);
  assert.equal(s.pips.length, n + 1); assert.equal(s.seeds.length, 0); assert.match(s.news.text, /sprouted/);
  assert.equal(C.dayConfig(s).pips.length, 3); assert.equal(new Set(s.pips.map(x => x.id)).size, s.pips.length);
});

test('fittings come in steps, each needing its level, and change the shop', () => {
  const s = at(12, { gold: 900000, level: 4 });
  assert.equal(C.nextStep(s, 'kettle').name, 'Bigger kettle'); assert.equal(C.buyUpgrade(s, 'kettle'), false, 'needs level 6');
  s.level = 6; assert.ok(C.buyUpgrade(s, 'kettle')); assert.equal(C.dayConfig(s).tankSize, 26);
  assert.equal(C.nextStep(s, 'kettle').name, 'Copper cauldron'); assert.equal(C.buyUpgrade(s, 'kettle'), false, 'needs level 12');
  s.level = 14; s.gold = 900000;
  for (const u of UPGRADES) while (C.nextStep(s, u.id)) assert.ok(C.buyUpgrade(s, u.id), u.id);
  assert.equal(900000 - s.gold, UPGRADES.flatMap(u => u.steps).reduce((n, x) => n + x.cost, 0) - 9600, 'every step at its price');
  assert.equal(C.buyUpgrade(s, 'bell'), false); assert.equal(C.nextStep(s, 'kettle'), undefined);
  const c = C.dayConfig(s);
  assert.deepEqual([c.tankSize, c.tanks, c.shelfSize, c.coinLife, c.patience, c.drain, c.customers], [32, 2, 10, 2, 1.3, true, 21]);
  const mean = sizes => sizes.reduce((n, w, i) => n + w * (i + 1), 0) / sizes.reduce((a, b) => a + b);
  assert.ok(mean(c.waveSizes) > 3.3 && mean(c.waveSizes) < 3.5 && mean(C.dayConfig(at(5)).waveSizes) < 2.7, 'the springs raise more blocks at a time');
  assert.equal(C.pocketRoom(s), 3); assert.equal(C.pocketRoom(at(5)), 1);
});

test('what you did not use stays in your apron for the next day', () => {
  const s = at(6), d = closed(s); d.items = ['watch', 'hat', 'mints'];
  C.settle(s, d); assert.deepEqual(s.pocket, ['watch']);
  C.sleep(s); assert.deepEqual(C.dayConfig(s).startItems, ['watch']); assert.deepEqual(new ShopDay(C.dayConfig(s)).items, ['watch']);
  s.gear.pocket = 1; const e = closed(s); e.items = ['watch', 'hat', 'mints', 'ribbon'];
  C.settle(s, e); assert.deepEqual(s.pocket, ['watch', 'hat', 'mints']);
});

test('shares: three in every shop, each with its own effect, and then the lane is in bloom', () => {
  const early = at(12, { gold: 99999 }); assert.ok(C.sharesOpen(early, 'dairy')); assert.ok(!C.sharesOpen(early, 'pantry')); assert.ok(!C.sharesOpen(early, 'quay'));
  assert.equal(C.invest(early, 'pantry'), null); assert.ok(C.invest(early, 'dairy')); assert.equal(early.gold, 94999);
  const s = at(16, { gold: 2e6, level: 12 }); assert.equal(s.quest.kind, 'share'); assert.equal(C.KEPT.length, 8); assert.equal(C.sharesInAll, 24);
  assert.equal(C.invest(s, 'dairy').quest.kind, 'share'); assert.equal(C.packPrice(s, 'cream'), 380);
  C.invest(s, 'dairy'); assert.equal(C.packPrice(s, 'cream'), 290); assert.ok(C.invest(s, 'dairy')); assert.equal(C.packPrice(s, 'cream'), 290); assert.equal(C.invest(s, 'dairy'), null);
  const tile = C.mouldPrice(s, 'heart'), lesson = C.lessonPrice(s, 'heart'), price = C.priceNow(s), spring = C.stepPrice(s, 'press'), back = C.rewindPrice(s), length = C.dayConfig(s).length;
  const pipCost = C.pipPrice(s, { speed: 4, care: 3 });
  let bloomed = 0;
  for (const p of C.KEPT) while (C.sharePrice(s, p)) { const out = C.invest(s, p); assert.ok(out, p); bloomed += out.bloom ? 1 : 0; }
  assert.equal(bloomed, 1); assert.equal(s.bloom, 16); assert.equal(C.sharesHeld(s), 24);
  assert.equal(2e6 - s.gold, 8 * (5000 + 13000 + 30000));
  assert.deepEqual([C.packPrice(s, 'cocoa'), C.packPrice(s, 'sugar')], [290, 290]);
  assert.equal(C.mouldPrice(s, 'heart'), tile * 0.8); assert.equal(C.lessonPrice(s, 'heart'), lesson / 2); assert.equal(C.priceNow(s), Math.round(price * 1.05 / 10) * 10);
  assert.equal(C.stepPrice(s, 'press'), spring * 0.7); assert.equal(C.rewindPrice(s), back / 2); assert.equal(C.dayConfig(s).length, length + 10);
  assert.equal(C.pipPrice(s, { speed: 4, care: 3 }), pipCost * 0.8); assert.equal(C.sprout(s), 2);
  const cream = s.stock.cream, cocoa = s.stock.cocoa; C.sleep(s); assert.equal(s.stock.cocoa, cocoa + 12); assert.equal(s.stock.cream, 12, 'yesterday’s cream went off, the churn came');
  assert.ok(cream >= 0); assert.ok(!s.news.head.includes('One shop'));
});

test('the morning after the deed, the paper sets the next goal', () => {
  const s = at(30, { gold: DEED }); assert.ok(C.payDeed(s)); C.sleep(s);
  assert.match(s.news.text, /in bloom/); assert.ok(C.questText(s.quest));
  C.sleep(s); assert.doesNotMatch(s.news.text, /in bloom/);
});

test('the Quay: cargo with every other tide, a crate, something for the apron, something rare', () => {
  assert.equal(at(12).cargo, null);
  const s = at(QUAY_DAY, { gold: 99999, level: 9 }); assert.equal(s.cargo.list.length, 3); assert.deepEqual(s.cargo.list.map(o => o.kind).slice(0, 2), ['crate', 'item']);
  const [crate, thing] = s.cargo.list, stock = s.stock[crate.what], gold = s.gold;
  assert.equal(crate.n, 48); assert.equal(crate.cost, 720); assert.equal(crate.was, 960); assert.ok(C.buyCargo(s, 0)); assert.equal(s.stock[crate.what], stock + 48); assert.equal(s.gold, gold - 720);
  assert.equal(C.buyCargo(s, 0), null, 'only once'); assert.equal(C.cargoSnag(s, crate), 'gone');
  assert.ok(C.buyCargo(s, 1)); assert.deepEqual(s.pocket, [thing.id]); assert.ok(ITEMS[thing.id]);
  const tide = s.cargo.tide, same = JSON.stringify(s.cargo); C.sleep(s); assert.equal(JSON.stringify(s.cargo), same, 'the same boat the next day'); assert.equal(C.nextTide(s), QUAY_DAY + 2);
  C.sleep(s); assert.equal(s.cargo.tide, tide + 1); assert.ok(s.cargo.list.every(o => !o.gone));
  const kinds = new Set(), full = at(QUAY_DAY, { gold: 0 }); full.pocket = ['hat'];
  assert.equal(C.cargoSnag(full, full.cargo.list[1]), 'pocket'); assert.equal(C.cargoSnag(full, full.cargo.list[0]), 'gold');
  for (let seed = 1; seed < 60; seed++) { let t = C.newGame(seed); t.level = 8; while (t.day < 21) { t.phase = 'evening'; t = C.sleep(t); if (t.cargo) for (const o of t.cargo.list) { kinds.add(o.kind); assert.ok(o.cost > 0 && o.cost % (o.kind === 'crate' ? 10 : 50) === 0, `${o.kind} ${o.cost}`); } } }
  assert.deepEqual([...kinds].sort(), ['crate', 'item', 'mould', 'seed', 'stars', 'syrup']);
  for (const kind of ['stars', 'seed', 'mould', 'syrup']) {
    let t = null;
    for (let seed = 1; !t && seed < 80; seed++) { let x = C.newGame(seed); x.level = 8; while (x.day < 15) { x.phase = 'evening'; x = C.sleep(x); } if (x.cargo.list[2].kind === kind) t = x; }
    t.gold = 99999; const before = { stars: t.stars, seeds: t.seeds.length, moulds: Object.keys(t.designs).length, syrup: Object.values(t.syrup).reduce((a, b) => a + b) };
    assert.ok(C.buyCargo(t, 2), kind);
    assert.ok({ stars: t.stars > before.stars, seed: t.seeds.length > before.seeds, mould: Object.keys(t.designs).length > before.moulds, syrup: Object.values(t.syrup).reduce((a, b) => a + b) > before.syrup }[kind], kind);
  }
});

test('after closing the captain buys what will not keep, and a resting pip can go to sea', () => {
  const s = at(14, { gold: 0 }); s.leftovers = { white: [{}, {}, {}], milk: [{ gold: true }, { gold: true }], dark: [] };
  assert.deepEqual(C.surplus(s), { n: 3, gold: 320 }, 'two white and one golden milk, at a fifth of 400');
  assert.equal(C.sellSurplus(s), 320); assert.equal(s.gold, 320); assert.deepEqual(TYPES.map(t => s.leftovers[t].length), [1, 1, 0]); assert.ok(s.leftovers.milk[0].gold);
  assert.equal(C.sellSurplus(s), 0); s.invest.quay = 3; s.leftovers.dark = [{}, {}]; assert.equal(C.surplus(s).gold, 160);
  assert.deepEqual(C.surplus(Object.assign(at(9), { leftovers: { white: [{}, {}], milk: [], dark: [] } })), { n: 0, gold: 0 }, 'not before he is in town');
  const t = at(14, { gold: 99999 }), extra = t.market[0]; C.buyPip(t, extra.id); const gold = t.gold;
  assert.equal(C.sendToSea(t, t.team[0]), 0, 'not from the machine'); assert.equal(C.sendToSea(t, extra.id), C.berthPay(t, extra)); assert.equal(t.gold, gold + C.berthPay(t, extra)); assert.equal(t.pips.length, 3);
});

test('gifts: a third hold only ribbon, and gold comes in thirds, halves and whole purses of the target', () => {
  const seen = { gold: 0, stars: 0, design: 0, seed: 0, syrup: 0, nothing: 0 }, sizes = [];
  let purses = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const s = at(15, { level: 9, seed }); s.gifts = 50;
    while (s.gifts) { const gold = s.gold, got = C.openGift(s); seen[got.kind]++; if (got.kind === 'gold') { assert.equal(s.gold, gold + got.n); sizes.push(got.n / C.target(9)); purses += got.purse ? 1 : 0; } }
  }
  const share = k => seen[k] / 2000;
  assert.ok(share('gold') > 0.2 && share('gold') < 0.28, `gold ${share('gold')}`); assert.ok(share('nothing') > 0.28 && share('nothing') < 0.45, `nothing ${share('nothing')}`);
  assert.ok(share('stars') > 0.2 && seen.design > 0 && seen.seed > 0 && seen.syrup > 0);
  assert.ok(Math.min(...sizes) >= 0.24 && Math.max(...sizes) <= 1.01 && purses > 10 && purses < 90, `purses ${purses}`);
  const mean = sizes.reduce((a, b) => a + b) / sizes.length; assert.ok(mean > 0.4 && mean < 0.56, `mean ${mean}`);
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
  const later = at(18, { gold: 50000 }); C.buyCargo(later, 0); later.pocket.push('hat'); later.gear.dome = 2; C.invest(later, 'clock'); assert.deepEqual(C.load(JSON.stringify(later)), later);
  for (const x of ['', 'null', '{}', '{"v":0,"day":3,"pips":[]}']) assert.equal(C.load(x), null);
});

test('a shop saved by the first build still opens, with its fittings', () => {
  const old = JSON.parse(JSON.stringify(at(20, { gold: 30000 })));
  for (const key of ['gear', 'pocket', 'seen', 'cargo', 'bloom']) delete old[key];
  old.upgrades = ['kettle', 'dome', 'twin']; old.invest = { dairy: 2, glasshouse: 0 };
  old.before = JSON.stringify(old);
  const s = C.load(JSON.stringify(old));
  assert.deepEqual(s.gear, { kettle: 1, dome: 1, twin: 1 }); assert.equal(s.upgrades, undefined); assert.deepEqual(s.pocket, []); assert.equal(s.cargo.list.length, 3);
  assert.equal(C.shares(s, 'dairy'), 2); assert.equal(C.shares(s, 'pantry'), 0); assert.equal(C.dayConfig(s).tankSize, 26); assert.equal(C.keeps(s), 3);
  s.history.push({ day: 19, sales: 1, percent: 1, rank: 'D' }); const back = C.rewind(s); assert.deepEqual(back.gear, { kettle: 1, dome: 1, twin: 1 }); assert.equal(back.gold, 26000);
});

test('bots can play the whole story, and the deed is within reach', () => {
  const runs = Array.from({ length: 12 }, (_, i) => play('steady', 500 + i, 35));
  const mean = (day, k) => runs.reduce((n, r) => n + r.log[day - 1][k], 0) / runs.length;
  for (const day of [1, 2, 3, 4]) assert.ok(mean(day, 'percent') > 125 && mean(day, 'percent') < 190, `day ${day}: ${mean(day, 'percent')}%`);
  assert.ok(runs.every(r => r.state.deed), 'steady players buy the deed');
  for (const r of runs) for (const l of r.log) assert.ok(Object.values(l).every(v => typeof v !== 'number' || Number.isFinite(v)));
  assert.ok(Array.from({ length: 12 }, (_, i) => play('casual', 900 + i, 41)).filter(r => r.state.deed).length >= 11, 'and slow ones by day 40');
});
