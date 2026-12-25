import test from 'node:test';
import assert from 'node:assert/strict';
import { ShopDay, Tank, RULES, typeOf, isGolden, dayLength, random, stepTime } from '../dist/engine.js';

const fill = (tank, recipe) => { for (const [kind, n] of Object.entries(recipe)) for (let i = 0; i < n; i++) tank.add(kind); return tank; };
const day = (cfg = {}) => new ShopDay({ seed: 7, customers: 12, ...cfg });
const guest = (over = {}) => ({ id: 'a', want: 1, got: [], max: 20, patience: 20, state: 'wait', t: 0, coins: 0, taste: null, ...over });
const events = d => d.drain().map(e => e.type);

test('a mix is white below about a third of cocoa and dark above about two thirds', () => {
  assert.equal(typeOf(0), 'white'); assert.equal(typeOf(1 / 3), 'white'); assert.equal(typeOf(0.35), 'milk');
  assert.equal(typeOf(0.6), 'milk'); assert.equal(typeOf(2 / 3), 'dark'); assert.equal(typeOf(1), 'dark');
  assert.equal(fill(new Tank(), { cream: 5, cocoa: 5 }).type, 'milk');
});

test('golden mixes come in sevens', () => {
  assert.ok(fill(new Tank(), { cocoa: 4, cream: 3 }).golden, 'milk');
  assert.ok(fill(new Tank(), { cocoa: 5, cream: 2 }).golden, 'dark');
  assert.ok(fill(new Tank(), { cocoa: 2, cream: 5 }).golden, 'white');
  assert.ok(fill(new Tank(), { cocoa: 3, caramel: 2, cream: 2 }).golden, 'two caramels count as one of each');
  assert.ok(fill(new Tank(), { cocoa: 8, cream: 6 }).golden, 'fourteen works too');
  const small = new Set();
  for (let n = 1; n < 14; n++) for (let half = 0; half <= 2 * n; half++) if (isGolden(half / (2 * n))) small.add(n);
  assert.deepEqual([...small], [7], 'and below fourteen nothing else does');
});

test('scooping keeps the mix, and the kettle holds 20', () => {
  const t = fill(new Tank(), { cocoa: 4, cream: 3 });
  assert.deepEqual(t.scoop(), { type: 'milk', gold: true, share: 4 / 7 });                     // the exact mix, for its colour
  assert.ok(t.golden); assert.equal(t.n, 4);
  assert.ok(t.scoop().gold); assert.equal(t.scoop(), null);
  const full = fill(new Tank(), { cream: 25 });
  assert.equal(full.n, 20); assert.equal(full.add('cocoa'), false);
});

test('days grow from 80 seconds to two minutes', () => {
  assert.deepEqual([1, 5, 21, 40].map(dayLength), [80, 88, 120, 120]);
});

test('blocks come in waves, last a second and a half, and the three kinds are equally common', () => {
  const d = day({ customers: 0 }), kinds = { cream: 0, caramel: 0, cocoa: 0 }; let waves = 0, shown = 0;
  for (let s = 1; s <= 40; s++) {
    const e = new ShopDay({ seed: s, customers: 0 });
    while (e.open) {
      e.step(0.05);
      for (const x of e.drain()) {
        if (x.type === 'wave') { waves++; for (const c of e.cells) if (c.block?.t < 0.001) { kinds[c.block.kind]++; shown++; } }
      }
    }
  }
  const mean = shown / waves;
  assert.ok(mean > 2.3 && mean < 2.8, `mean ${mean}`);
  for (const k in kinds) assert.ok(Math.abs(kinds[k] / shown - 1 / 3) < 0.02, `${k} ${kinds[k] / shown}`);
  d.step(0.7); const n = d.cells.filter(c => c.block).length; assert.ok(n > 0);
  d.step(1.5); assert.equal(d.cells.filter(c => c.block).length, 0);
});

test('one chocolate takes three blocks and 8.4 seconds', () => {
  const d = day({ customers: 0 }); fill(d.tank, { cream: 3 });
  assert.ok(d.feed(0)); assert.equal(d.tank.n, 0); assert.equal(d.refusal(0), 'busy');
  d.step(8.3); assert.equal(d.shelf.white.length, 0);
  d.step(0.2); assert.equal(d.shelf.white.length, 1); assert.equal(d.pips[0].state, 'idle');
});

test('a pip keeps the mix it was fed, and each chocolate knows its place in the tray', () => {
  const d = day({ customers: 0, length: 60, shelfSize: 3, pips: [{ speed: 2, twin: 1 }] });    // twin: 1 always makes two
  fill(d.tank, { cream: 4, cocoa: 2 });
  d.feed(0);
  assert.equal(d.pips[0].share, 2 / 6);
  fill(d.tank, { cocoa: 9 });                                                       // what goes into the kettle later is not in the pip
  assert.equal(d.pips[0].share, 2 / 6);
  const busy = ['swallow', 'cook', 'rest'].reduce((sum, step) => sum + stepTime(step, 2), 0), drops = () => { d.drain(); d.step(busy + 0.01); return d.drain().filter(e => e.type === 'drop'); };
  assert.deepEqual(drops().map(e => [e.kind, e.n, e.place, e.lost]), [['white', 1, 0, false], ['white', 2, 1, false]]);
  d.tank.n = 6; d.tank.share = 0;
  d.feed(0);
  assert.deepEqual(drops().map(e => [e.n, e.place, e.lost]), [[1, 2, false], [2, 2, true]], 'no room for the second');
  assert.ok(stepTime('cook', 8) < stepTime('cook', 2) && stepTime('swallow', 8) === stepTime('swallow', 2));
});

test('a pip refuses an empty kettle and a full tray, and late chocolates are lost', () => {
  const d = day({ customers: 0 }); assert.equal(d.refusal(0), 'empty');
  fill(d.tank, { cream: 9 });
  d.shelf.white = Array.from({ length: 5 }, () => ({ gold: false }));
  d.feed(0); d.feed(1); d.step(9);
  assert.equal(d.shelf.white.length, 6); assert.equal(d.stats.wasted, 1); assert.equal(d.refusal(2), 'full');
});

test('prices: 600 for Cool, 500 for Good, double for golden', () => {
  const sell = (patience, choc, over = {}) => {
    const d = day(); d.slots[0] = guest({ patience, ...over }); d.shelf.milk = [choc];
    assert.ok(d.touch(0)); assert.ok(d.serve('milk')); const { rating, coins } = d.slots[0];
    d.step(1); assert.ok(d.touch(0)); assert.equal(d.sales, coins); return [rating, coins, d.hearts];
  };
  assert.deepEqual(sell(14, {}), ['cool', 600, 3]);
  assert.deepEqual(sell(13.9, {}), ['good', 500, 3]);
  assert.deepEqual(sell(20, { gold: true }), ['cool', 1200, 3]);
  assert.deepEqual(sell(20, {}, { taste: 'dark' }), ['bad', 250, 2]);
  assert.deepEqual(sell(20, { gold: true }, { taste: 'dark' }), ['cool', 1200, 3]);
});

test('a guest who waits too long pays nothing and costs a heart; three of them close the shop', () => {
  const d = day({ customers: 0 });
  for (const i of [0, 1, 2]) d.slots[i] = guest({ patience: 1 + i });
  d.step(1.1); assert.equal(d.hearts, 2); assert.equal(d.sales, 0);
  d.step(3); assert.equal(d.hearts, 0); assert.equal(d.open, false);
  assert.ok(events(d).includes('close'));
});

test('orders for two wait for both, and one wrong type spoils them', () => {
  const d = day(); d.slots[1] = guest({ want: 2, taste: 'milk' }); d.shelf.milk = [{}, {}]; d.shelf.dark = [{}];
  d.touch(1); d.serve('milk'); assert.equal(d.slots[1].state, 'wait');
  d.serve('milk'); assert.equal(d.slots[1].rating, 'cool'); assert.equal(d.slots[1].coins, 1200);
  d.slots[2] = guest({ want: 2, taste: 'milk' }); d.shelf.milk = [{}]; d.touch(2); d.serve('milk'); d.serve('dark');
  assert.equal(d.slots[2].rating, 'bad');
});

test('with two guests waiting you must choose one; with one you need not', () => {
  const d = day(); d.slots[0] = guest(); d.slots[2] = guest({ id: 'b' }); d.shelf.milk = [{}, {}];
  assert.equal(d.serve('milk'), false); assert.ok(events(d).includes('who'));
  d.slots[0] = null; assert.ok(d.serve('milk')); assert.equal(d.slots[2].rating, 'cool');
});

test('coins vanish after 7 seconds, and closing time collects what is left', () => {
  const d = day({ customers: 0 }); d.slots[0] = guest({ state: 'coins', coins: 600 });
  d.step(7.1); assert.equal(d.slots[0], null); assert.equal(d.sales, 0); assert.equal(d.stats.lostCoins, 600);
  d.slots[1] = guest({ state: 'coins', coins: 600 }); d.t = d.length - 1; d.step(2);
  assert.equal(d.open, false); assert.equal(d.sales, 600);
});

test('ingredients: caramel is half and half, and running out means a delivery', () => {
  const d = day({ stock: { cream: 1, cocoa: 1, sugar: 0 } });
  const tap = kind => { d.put(4, kind); assert.ok(d.tap(4)); };
  tap('caramel'); tap('caramel'); assert.deepEqual([d.stock.cream, d.stock.cocoa], [0, 0]);
  assert.ok(!events(d).includes('delivery'));
  tap('cocoa'); assert.equal(d.delivered.cocoa, 1); assert.ok(events(d).includes('delivery'));
  d.feed(0); assert.equal(d.delivered.sugar, 1);
});

test('items: watch, mints, ribbon and hat', () => {
  const d = day({ customers: 0 }); const L = d.length;
  d.items = ['watch', 'mints', 'hat', 'ribbon', 'ribbon'];
  d.useItem(0); assert.equal(d.length, L + 10); assert.equal(d.arrivals.length, 2);
  d.slots[0] = guest({ patience: 3, taste: 'white' }); d.useItem(0); assert.equal(d.slots[0].patience, 20);
  d.useItem(0); d.shelf.dark = [{}]; d.serve('dark'); assert.equal(d.slots[0].rating, 'cool');
  assert.equal(d.useItem(0), false, 'a ribbon is kept while no heart is missing');
  d.hearts = 1; assert.ok(d.useItem(0)); assert.equal(d.hearts, 2);
});

test('stars are collected with the block on the same cell', () => {
  const d = day(); d.cells[3].star = { t: 0 }; assert.equal(d.tap(3), false);
  d.put(3, 'cream'); assert.ok(d.tap(3)); assert.equal(d.stats.stars, 1); assert.equal(d.cells[3].star, null);
});

test('two kettles keep separate mixes', () => {
  const d = day({ tanks: 2 }); d.put(0, 'cream'); d.tap(0); d.swap(); d.put(0, 'cocoa'); d.tap(0);
  assert.deepEqual(d.tanks.map(t => t.type), ['white', 'dark']);
  assert.equal(day().swap(), false);
});

test('arrivals: the first after about 10 s, and two in five in the rush', () => {
  let first = 0, rush = 0, n = 0;
  for (let s = 0; s < 200; s++) {
    const d = new ShopDay({ seed: s, level: 5, customers: 12 }); first += d.arrivals[0];
    rush += d.arrivals.filter(t => t >= d.rushStart).length; n += d.arrivals.length;
    assert.ok(d.arrivals.at(-1) < d.length - 2);
  }
  assert.ok(Math.abs(first / 200 - 10) < 0.5); assert.ok(Math.abs(rush / n - 0.42) < 0.05);
});

test('the same seed gives the same day', () => {
  const run = () => { const d = day({ seed: 99 }); d.step(60); return JSON.stringify([d.cells, d.slots.map(g => g?.id), d.stats]); };
  assert.equal(run(), run()); assert.notEqual(random(1)(), random(2)());
});
