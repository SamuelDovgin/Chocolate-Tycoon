// Replays what was measured in recordings of the original through this engine's kettle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

process.env.PRALINE_EDITION = 'copper';
const C = await import('../dist/career.js');
const { Tank, KINDS, ShopDay, RULES } = await import('../dist/engine.js');
const D = await import('../dist/copper/deals.js');
const P = await import('../dist/copper/pips.js');
const K = await import('../dist/copper/calendar.js');
const { DESIGNS, FILLINGS, GUESTS, TOPPINGS, ITEMS, HEADLINES, STORY, MIXERS, PERKS, PLACES, STAGES, UPGRADES, RENT, RENT_STEP, APRON_DAY } = await import('../dist/data.js');
const { SHAPES, choc } = await import('../dist/art.js');
const { play } = await import('../tools/simulate.mjs');
const W = await import('../dist/copper/works.js');
const S = await import('../dist/copper/story.js');
const G = await import('../dist/copper/gossip.js');
const { MASKS } = await import('../dist/copper/masks.js');
const { N, Roll, lean } = await import('../dist/copper/roll.js');

const { days } = JSON.parse(readFileSync(new URL('./fixtures/recorded-days.json', import.meta.url)));
const KIND = { w: 'cream', o: 'caramel', d: 'cocoa' }, NAME = { W: 'white', M: 'milk', D: 'dark' };

function replay(log) {
  const tank = new Tank(), out = [];
  let unsure = false;                                  // true while a block of unknown colour is in the tank
  for (const token of log.split(' ')) {
    const [what, label] = token.split('/');
    if (what.startsWith('start')) { for (let i = 0; i < +what.slice(5); i++) tank.add('caramel'); unsure = true; }
    else if (what[0] === 'F') for (let i = 0; i < +(what.slice(1) || 1); i++) tank.scoop();
    else { if (what === 'x') unsure = true; tank.add(KIND[what] ?? 'caramel'); }
    if (!tank.n) unsure = false;
    if (label && !unsure && tank.n) out.push({ label, type: tank.type, golden: tank.golden, share: tank.share });
  }
  return out;
}

const readings = days.flatMap(d => replay(d.log).map(r => ({ day: d.day, ...r })));

test('the recorded labels are all there', () => {
  assert.equal(days.length, 13);
  assert.equal(readings.length, 601);
  assert.equal(KINDS.length, 3);
});

test('white, milk and dark labels match the recordings', () => {
  const plain = readings.filter(r => r.label !== 'G');
  const wrong = plain.filter(r => NAME[r.label] !== r.type);
  assert.ok(wrong.length === 0, `${wrong.length} of ${plain.length} differ: ${JSON.stringify(wrong.slice(0, 5))}`);
});

test('the kettle turns golden when the original did', () => {
  const gold = readings.filter(r => r.label === 'G');
  assert.equal(gold.length, 18);
  assert.deepEqual(gold.filter(r => !r.golden), []);
  // The original's window has a fuzzy edge: 55.77% turned golden once, 55.78% and 56.33% did not.
  const early = new Set(readings.filter(r => r.label !== 'G' && r.golden).map(r => `day ${r.day} ${r.label} ${r.share.toFixed(4)}`));
  assert.ok(early.size <= 2, `golden here but not there: ${[...early].join(', ')}`);
});

test('the bar under the kettle changes its colour where the chocolate changes its type', () => {
  const css = readFileSync(new URL('../dist/copper/skin.css', import.meta.url), 'utf8');
  const [, white, milk, dark] = css.match(/\.dial i \{ flex: ([\d.]+); \} \.dial i\.milk \{ flex: ([\d.]+); \} \.dial i\.dark \{ flex: ([\d.]+); \}/).map(Number);
  assert.ok(Math.abs(white + milk + dark - 100) < 1e-9);
  assert.ok(Math.abs(white / 100 - RULES.whiteBelow) < 1e-9);
  assert.ok(Math.abs((white + milk) / 100 - RULES.darkFrom) < 1e-9);
});

test('the golden mixes players of the original wrote down work, whatever the order of the blocks', () => {
  // Cream, cocoa and caramel. The recordings show golden milk and dark but never a golden white, so
  // the white one rests on those players alone. The last two are the ones on the How to play page.
  for (const [type, cream, cocoa, caramel] of [['white', 12, 1, 2], ['milk', 2, 3, 3], ['dark', 1, 5, 3], ['milk', 3, 4, 1], ['dark', 2, 6, 1]]) {
    const blocks = [...Array(cream).fill('cream'), ...Array(cocoa).fill('cocoa'), ...Array(caramel).fill('caramel')];
    for (const order of [blocks, blocks.toReversed()]) {
      const tank = new Tank();
      order.forEach(k => tank.add(k));
      const scoops = Array.from({ length: Math.floor(tank.n / 3) }, () => tank.scoop());
      assert.ok(scoops.every(s => s.type === type && s.gold), `${type} ${cream}:${cocoa}:${caramel}`);
      if (type === 'white') assert.equal(scoops.length, 5);
    }
  }
});

test('an S streak follows the first twelve morning targets, order counts and unlocks', () => {
  const s = C.newGame(11);
  for (const r of days.filter(r => !r.day.includes('again'))) {
    const cfg = C.dayConfig(s);
    assert.equal(s.day, +r.day);
    assert.equal(s.level, r.level);
    assert.equal(C.target(s.level), r.target);
    assert.equal(cfg.customers, r.customers);
    assert.equal(cfg.price, 500);
    assert.equal(cfg.guests.length, s.day < 11 ? 3 : 4);
    assert.ok(cfg.guests.every(g => !g.taste));
    assert.equal(cfg.twos, 0);
    assert.equal(cfg.goldEnabled, s.day >= 3);
    assert.equal(cfg.stars > 0, s.day >= 4);
    assert.equal(cfg.gifts > 0, s.day >= 6);
    assert.equal('tile' in s.designs, s.day >= 12);
    const d = new ShopDay(cfg);
    d.sales = r.gold;
    d.stats.cool = r.customers;
    const result = C.settle(s, d);
    assert.equal(result.percent, r.percent);
    C.sleep(s);
  }
  assert.ok(C.dayConfig(s).twos > 0);
  assert.ok(C.dayConfig(s).guests.some(g => g.taste));
});

test('a wave lasts 1.48s, feeding takes 8.75s and the first visitor arrives around 13s', () => {
  const d = new ShopDay(C.dayConfig(C.newGame(83)));
  assert.ok(Math.abs(d.arrivals[0] - 13) <= 1.2);
  assert.equal(d.length, 80);
  assert.equal(d.rushStart, 64);
  assert.equal(d.arrivals.filter(t => t >= d.rushStart).length, 4);
  d.step(0.61);
  assert.ok(d.cells.some(c => c.block));
  d.step(1.46);
  assert.ok(d.cells.some(c => c.block));
  d.step(0.06);
  assert.ok(d.cells.every(c => !c.block));
  d.step(0.18);
  assert.ok(d.cells.some(c => c.block));
  for (let i = 0; i < 3; i++) d.tank.add('cream');
  assert.ok(d.feed(0));
  d.step(8.74);
  assert.equal(d.shelf.white.length, 0);
  d.step(0.02);
  assert.equal(d.shelf.white.length, 1);
});

test('while anyone waits somebody is chosen, and each finished order leads on to the next', () => {
  const d = new ShopDay({ customers: 0, guests: ['nana', 'fern', 'otto'].map(id => ({ id, patience: 20 })) });
  d.shelf.dark = [{}, {}, {}, {}, {}];
  assert.equal(d.serve('dark'), false);                // nobody is there yet
  assert.ok(d.drain().some(e => e.type === 'who'));
  for (const slot of [1, 0, 2]) { d.arrive(slot); d.step(1); assert.equal(d.selected, 1); }   // newcomers don't take over
  d.touch(2);
  d.touch(2);
  assert.equal(d.selected, 2);                         // tapping someone switches, a second tap doesn't let go
  assert.ok(d.serve('dark'));
  assert.equal(d.selected, 1);                         // whoever has waited longest is next
  d.slots[1].patience = 0.01;
  d.step(0.05);
  assert.equal(d.selected, 0);                         // the same when somebody gives up
  d.slots[2] = null;
  d.arrive(2);
  assert.ok(d.serve('dark') && d.serve('dark'));       // two quick taps serve two people
  assert.equal(d.selected, -1);
  assert.equal(d.shelf.dark.length, 2);
  assert.equal(d.stats.served, 3);
});

test('customers take the free place furthest to the left', () => {
  const d = new ShopDay({ customers: 0, guests: ['nana', 'fern', 'otto', 'gus'].map(id => ({ id, patience: 60 })) }), taken = () => d.slots.map(g => g ? 1 : 0).join('');
  d.arrivals = [1, 2, 3, 5];
  d.step(1.5); assert.equal(taken(), '100');
  d.step(1); assert.equal(taken(), '110');
  d.step(1); assert.equal(taken(), '111');
  d.slots[1] = null;
  d.step(2); assert.equal(taken(), '111');
  assert.equal(d.stats.arrived, 4);
});

test('when time runs out nobody else comes in, but the shop stays open until the counter is clear', () => {
  const quiet = new ShopDay({ customers: 0, length: 20 });
  quiet.step(20.1);
  assert.equal(quiet.open, false);
  const d = new ShopDay({ customers: 0, length: 20 });
  d.arrivals = [18, 21];
  d.step(20.5);
  assert.ok(d.open);
  assert.equal(d.drain().filter(e => e.type === 'lastcall').length, 1);
  for (let i = 0; i < 3; i++) d.tank.add('cocoa');
  assert.ok(d.feed(0));                                // the machine is still running
  d.step(8.8);
  assert.ok(d.serve('dark'));
  d.step(1);
  assert.ok(d.open);                                   // there are coins on the counter
  assert.ok(d.touch(0));
  d.step(0.05);
  assert.equal(d.open, false);
  assert.equal(d.stats.arrived, 1);
  assert.ok(d.sales > 0);
  assert.equal(d.stats.lostCoins, 0);
  assert.equal(d.drain().filter(e => e.type === 'lastcall').length, 0);
  // Someone who is never served gives up in the end, so the day is always over sooner or later.
  const slow = new ShopDay({ customers: 0, length: 20 });
  slow.arrivals = [19];
  slow.step(19 + 18 + 0.9);
  assert.ok(slow.open);
  slow.step(0.2);
  assert.equal(slow.open, false);
  assert.equal(slow.hearts, 2);
});

test('the rush comes in one after another, and the last of it well before closing', () => {
  const last = [];
  for (let seed = 1; seed <= 200; seed++) for (const { level, customers } of days) {
    const d = new ShopDay({ level, customers, seed }), rush = d.arrivals.filter(t => t >= d.rushStart);
    assert.equal(rush.length, Math.round(customers * 0.4));
    last.push(d.length - rush.at(-1));
  }
  // In the recordings the last customer walks in between 5.5 and 10.4 seconds before closing, bar one straggler.
  assert.ok(Math.min(...last) > 5 && Math.max(...last) < 11, `${Math.min(...last)} to ${Math.max(...last)}`);
});

test('serving and collecting are separate actions, and coins nobody picks up are lost', () => {
  for (const outcome of ['collect', 'expire', 'close']) {
    const d = new ShopDay({ customers: 0 });
    d.arrive(1);
    d.shelf.dark.push({ gold: true }, {});
    assert.ok(d.serve('dark', 0));
    assert.equal(d.shelf.dark.length, 1);
    d.step(0.9);
    assert.equal(d.slots[1].state, 'react');
    d.step(0.1);
    assert.equal(d.slots[1].state, 'coins');
    assert.equal(d.slots[1].coins, 1200);
    assert.equal(d.sales, 0);
    d.step(6.3);
    if (outcome === 'collect') d.touch(1);
    else if (outcome === 'expire') d.step(0.3);
    else d.close('hearts');
    assert.equal(d.slots[1], null);
    assert.equal(d.sales, outcome === 'collect' ? 1200 : 0);
    assert.equal(d.stats.lostCoins, 1200 - d.sales);
  }
});

test('gold unlocks on day three and survives repeated scoops', () => {
  for (const day of [1, 2, 3]) {
    const d = new ShopDay(C.dayConfig({ ...C.newGame(1), day }));
    for (const k of 'ddddowww') d.tank.add(KIND[k]);
    assert.equal(d.tank.scoop().gold, day === 3);
    assert.equal(d.tank.scoop().gold, day === 3);
    assert.equal(d.tank.n, 2);
  }
});

test('ingredients cost nothing for five days, and then you buy your own', () => {
  // In the recording the bag is empty on the evening of day 4, yet no delivery sign shows on day 5. The bill
  // read out that night is never taken: 38,300 gold in the evening is still 38,300 in the morning.
  for (const [day, bill] of [[1, 0], [5, 0], [6, 105 * 60]]) {
    const s = morning(day), d = new ShopDay(C.dayConfig(s));
    for (const [what, n] of Object.entries({ cocoa: 43, cream: 39, sugar: 23 })) d.use(what, n);
    assert.equal(d.drain().filter(e => e.type === 'delivery').length, day < 6 ? 0 : 3);
    assert.equal(C.settle(s, d).bill, bill, `day ${day}`);
    assert.equal(s.gold, 60000 - bill);
    assert.deepEqual(s.stock, { cream: 0, cocoa: 0, sugar: 0 });
  }
});

test('delivery costs 240 per chocolate, a pack costs 750, and cream needs the ice box', () => {
  const s = C.newGame(41);
  while (s.day < 6) C.sleep(s);
  const d = new ShopDay(C.dayConfig(s));
  for (const k of ['cream', 'caramel', 'cocoa']) { d.put(0, k); d.tap(0); }
  d.feed(0);
  d.hearts = 0;
  assert.equal(C.settle(s, d).bill, 240);
  assert.equal(s.night, 'in');                         // “you lose hearts and won’t be able to get around at night”
  C.sleep(s);
  s.gold = 1500;
  assert.ok(C.buyPack(s, 'cream'));
  assert.equal(s.gold, 750);
  assert.equal(s.stock.cream, 30);
  C.sleep(s);
  assert.equal(s.stock.cream, 0);
  assert.equal(s.day, 8);
  while (s.day <= 18) {
    const day = s.day;
    s.stock.cream = 70;
    C.sleep(s);
    assert.equal(s.stock.cream, day < 18 ? 50 : 0);
  }
  Object.assign(s, { level: 8, gold: 100000 });
  s.stock.cream = 70;
  assert.ok(C.buyUpgrade(s, 'icebox'));
  assert.equal(s.gold, 0);
  C.sleep(s);
  assert.equal(s.stock.cream, 70);
});

test('a night mends one heart, and a night in, after losing all three, mends every one', () => {
  for (const [evening, next] of [[3, 3], [2, 3], [1, 2], [0, 3]]) assert.equal(C.sleep(morning(6, { hearts: evening })).hearts, next, `${evening} in the evening`);
});

function morning(day, overrides = {}) {
  const s = C.newGame(521);
  while (s.day < day) C.sleep(s);
  return Object.assign(s, { gold: 60000, level: 10 }, overrides);
}

test('six stars a day from day four, each gone in under six seconds, and no wave aims for them', () => {
  let waves = 0, covered = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const cfg = { ...C.dayConfig(morning(6)), customers: 0, seed }, d = new ShopDay(cfg), shown = [];
    assert.equal(d.starTimes.length, 6);
    assert.ok(d.starTimes[0] > 4 && d.starTimes[0] < 15);
    while (d.open) {
      d.step(0.05);
      for (const e of d.drain()) {
        if (e.type === 'starshow') shown.push(e.t);
        if (e.type === 'starlost') assert.ok(Math.abs(e.t - shown.at(-1) - 5.6) < 0.11);
        const star = d.cells.find(c => c.star && c.star.t > 0.1);
        if (e.type === 'wave' && star) { waves++; if (star.block) covered++; }
      }
    }
    assert.equal(shown.length, 6);
  }
  // 41 of 170 waves in the recordings. Two or three blocks in nine places make about 29 in 100.
  assert.ok(waves > 500 && covered / waves > 0.2 && covered / waves < 0.36, `${covered} of ${waves}`);
});

test('three things on day three, then about one a day, and only an apron keeps what is unused', () => {
  const gifts = day => {
    const s = morning(day), kinds = new Set();
    let n = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const d = new ShopDay({ ...C.dayConfig(s), seed });
      for (let i = 0; i < d.cfg.customers; i++) { d.slots[0] = null; d.arrive(0); const { item } = d.slots[0]; if (item) { kinds.add(item); d.stats.items++; n++; } }
    }
    return [n / 300, [...kinds].sort().join(' ')];
  };
  assert.deepEqual(gifts(2), [0, '']);
  const [first, early] = gifts(3), [later, all] = gifts(5);
  assert.ok(first > 2.2 && first <= 3, `${first} on day 3`);
  assert.ok(later > 0.6 && later < 1.4, `${later} on day 5`);
  assert.equal(early, 'hat ribbon watch');
  assert.equal(all, 'hat mints ribbon watch');

  const s = morning(6), closing = () => { const d = new ShopDay(C.dayConfig(s)); d.items = ['hat', 'watch', 'mints', 'hat']; C.settle(s, d); return s.pocket; };
  assert.deepEqual(closing(), []);
  C.sleep(s);
  s.gold = 60000;
  assert.ok(C.buyUpgrade(s, 'pocket'));
  assert.deepEqual(closing(), ['hat', 'watch', 'mints']);
});

/** The same shop after closing time. */
const close = s => Object.assign(s, { phase: 'evening', night: 'out' });

test('starter equipment, investing and the motor affect the next shop and survive a save', () => {
  const s = morning(2, { level: 2 });
  assert.ok(C.buyUpgrade(s, 'drain'));
  assert.ok(C.buyUpgrade(s, 'till'));
  assert.equal(C.buyUpgrade(s, 'till'), false);
  assert.equal(s.gold, 53600);
  assert.equal(C.dayConfig(s).drain, true);
  assert.equal(C.dayConfig(s).coinLife, 2);
  s.level = 10;
  assert.equal(C.buyUpgrade(s, 'dome'), false);
  assert.equal(D.invest(close(s), 'sundries', 10000), null);          // nobody is looking for a partner yet
  while (s.day < 12) C.sleep(s);
  assert.equal(C.buyUpgrade(s, 'motor'), false);
  assert.equal(D.invest(s, 'sundries', 10000), null);                 // partners are an evening matter
  assert.equal(D.invest(close(s), 'sundries', 10000).stars, 1);
  C.sleep(s);
  assert.ok(C.buyUpgrade(s, 'motor'));
  assert.equal(s.gold, 53600 - 10000 - 15200);                        // one star, a twentieth off
  const loaded = C.load(JSON.stringify(s));
  assert.deepEqual(C.dayConfig(loaded).pips.map(p => p.speed), [3, 3, 3]);
  assert.equal(loaded.pips[0].speed, 2);
  const d = new ShopDay(C.dayConfig(loaded));
  for (let i = 0; i < 3; i++) d.tank.add('cream');
  d.feed(0);
  d.step(8.21);
  assert.equal(d.shelf.white.length, 1);
});

test('three moulds cook, keep and sell at their own prices after a design change', () => {
  const s = morning(12, { stars: 5 });
  assert.deepEqual(s.trio, ['button', 'button', 'button']);
  assert.equal(C.chooseDesign(s, 'tile', 1), false);                  // Fern's spare has to be learned first
  assert.ok(C.learn(s, 'tile', true));
  assert.deepEqual(s.trio, ['tile', 'tile', 'tile']);                 // a dearer mould goes to work everywhere
  assert.ok(C.chooseDesign(s, 'button', 1));
  assert.deepEqual(s.trio, ['tile', 'button', 'tile']);
  assert.equal(C.priceNow(s), 550);
  const d = new ShopDay(C.dayConfig(s));
  for (let i = 0; i < 6; i++) d.tank.add(i < 3 ? 'cream' : 'cocoa');
  d.feed(0);
  for (let i = 0; i < 3; i++) d.tank.add('cocoa');
  d.feed(1);
  d.step(9);
  assert.equal(d.shelf.milk[0].recipe.design, 'tile');
  assert.equal(d.shelf.dark[0].recipe.design, 'button');
  C.settle(s, d);
  C.sleep(s);
  C.chooseDesign(s, 'button', 0);
  const next = new ShopDay({ ...C.dayConfig(s), guests: [{ id: 'nana', patience: 12 }], twos: 1 });
  next.arrive(0);
  next.touch(0);
  assert.ok(next.serve('milk'));
  assert.ok(next.serve('dark'));
  assert.equal(next.slots[0].coins, (550 + 500) * 1.2);
});

test('the growers sell by the hundred at about half the shelf price, and the shops buy back as recorded', () => {
  const s = morning(12);
  assert.deepEqual(D.bulk(s, 'dairy').map(l => [l.n, l.cost, l.open]), [[100, 1250, true], [300, 3380, false]]);
  assert.ok(D.buyBulk(s, 'dairy', 0) && D.buyBulk(s, 'glasshouse', 0));
  assert.equal(D.buyBulk(s, 'dairy', 1), false);
  assert.equal(D.buyBulk(s, 'pantry', 0), false);
  assert.deepEqual(s.stock, { cream: 100, cocoa: 100, sugar: 0 });
  assert.equal(s.gold, 60000 - 1250 - 1400);
  s.stock.sugar = 40;
  assert.equal(D.sellPack(s, 'sugar'), 375);                          // half of 750
  assert.equal(D.sellPack(s, 'sugar'), 125);
  assert.equal(D.sellPack(s, 'sugar'), 0);
  // A mould fetches a quarter of its price: 1,000 for the one of 4,000, 1,750 for the one of 7,000, and 250 for the first.
  assert.equal(D.mouldBack('leaf'), 1000);
  assert.equal(D.mouldBack('button'), 250);
  assert.equal(D.sellMould(s, 'button'), 0);                          // still in use
  s.designs.leaf = false;
  assert.equal(D.sellMould(s, 'leaf'), 1000);
  assert.ok(!('leaf' in s.designs));
  s.gifts = 1;
  assert.equal(D.sellBox(s), 250);
  assert.equal(D.sellBox(s), 0);
  close(s);
  assert.equal(D.buyBulk(s, 'dairy', 0), false);
  assert.equal(D.sellPack(s, 'cream'), 0);
});

test('buying from one shop and selling to another never makes gold', () => {
  for (const stars of [0, 1, 2, 3, 4, 5]) for (const pantry of [0, 5]) {
    const sum = n => [0, ...STAGES][n], s = morning(40, { fund: { dairy: sum(stars), glasshouse: sum(stars), pantry: sum(pantry), nursery: sum(stars), atelier: sum(stars), sundries: sum(stars) }, level: 44 });
    for (const place of ['dairy', 'glasshouse', 'pantry']) for (const lot of D.bulk(s, place).filter(l => l.open)) {
      s.stock[lot.what] = 300;
      assert.ok(D.resale(s, lot.what).gold / 30 < lot.cost / lot.n, `${place} ${stars} ${pantry}`);
    }
    for (const what of ['cream', 'cocoa', 'sugar']) assert.ok(D.resale(s, what).gold < C.packPrice(s, what));
    for (const p of s.market) assert.ok(D.pipBack(p) < C.pipPrice(s, p));
    for (const d of DESIGNS.slice(1)) assert.ok(D.mouldBack(d.id) < C.mouldPrice(s, d.id));
    for (const m of MIXERS.slice(1)) assert.ok(D.mixerBack(m.id) < D.mixerPrice(s, m.id));
    for (const id in ITEMS) assert.ok(D.itemBack(s, id) < C.itemPrice(s, id));
  }
});

test('golden and plain leftovers lie apart, and you give away or sell the one you picked', () => {
  const s = close(morning(18)), from = (design, price, gold) => ({ ...(gold && { gold }), recipe: { design, price } });
  s.leftovers.milk = [from('button', 700), from('button', 700, true), from('button', 700), from('button', 700, true), from('button', 700)];
  s.leftovers.dark = [from('crown', 900), from('button', 700)];
  assert.deepEqual(D.piles(s).map(x => [x.type, x.gold, x.design, x.list.length, x.lost.length]), [['milk', false, 'button', 3, 3], ['milk', true, 'button', 2, 1], ['dark', false, 'crown', 1, 0], ['dark', false, 'button', 1, 1]]);
  assert.equal(new Set(D.piles(s).map(x => x.key)).size, 4);
  const [plain, golden] = D.piles(s), left = gold => s.leftovers.milk.filter(c => !!c.gold === gold).length;
  assert.deepEqual(C.giveTo(s, 'tock', 'milk', plain.list[0]), { likes: false, golden: false, up: false });
  assert.deepEqual([left(false), left(true)], [2, 2]);
  assert.deepEqual(C.giveTo(s, 'nana', 'milk', golden.list[0]), { likes: true, golden: true, up: true });
  assert.deepEqual([left(false), left(true)], [2, 1]);
  assert.deepEqual(D.sellChocolates(s, [golden.list[1]]), { n: 1, gold: 350 });
  assert.deepEqual([left(false), left(true)], [2, 0]);
  assert.equal(D.sellChocolates(s, golden.list), null);                         // both are gone already
  assert.equal(C.giveTo(s, 'otto', 'milk', golden.list[1]), null);
  const early = close(morning(11));                                             // until the 13th nobody is choosy, at the door either
  early.leftovers.milk = [from('button', 700)];
  assert.equal(C.giveTo(early, 'tock', 'milk').likes, true);
});

test('the flea market pays a quarter for leftovers, and only for the ones it takes', () => {
  const s = close(morning(18));
  s.leftovers.dark = [{ gold: true, recipe: { price: 700 } }, { recipe: { price: 560 } }, { recipe: { price: 700 } }];
  assert.deepEqual(D.sellLeftovers(s, 'dark', true), { n: 2, gold: 315 });     // the golden one would keep until morning
  assert.equal(s.gold, 60315);
  assert.equal(D.sellLeftovers(s, 'dark', true), null);
  const preview = C.overnight(s);
  assert.equal(preview.shelf.dark[0].gold, true);
  assert.deepEqual(D.sellLeftovers(s, 'dark'), { n: 1, gold: 350 });
  assert.deepEqual(C.surplus(s), { n: 0, gold: 0 });
  assert.ok(s.cargo.list.length >= 3);
  assert.ok(!PLACES.some(p => p.id === 'quay'));
});

test('five mixers: each is good at one thing and worse at another, and the engine follows', () => {
  assert.equal(MIXERS.length, 5);
  const s = morning(12, { level: 20, gold: 500000 });
  assert.equal(D.mixerSnag(s, 'plain'), 'yours');
  assert.equal(D.mixerSnag(s, 'full'), 'stage');
  assert.ok(D.buyMixer(s, 'slow'));
  assert.equal(s.mixer, 'slow');
  s.fund.sundries = STAGES[1];
  for (const id of ['quick', 'star', 'full']) assert.ok(D.buyMixer(s, id), id);
  assert.equal(D.sellMixer(s, 'full'), 0);                            // it is at work
  /** Blocks a second, seconds to tap one, and stars in a day. */
  const feel = id => {
    D.useMixer(s, id);
    const cfg = C.dayConfig(s);
    let blocks = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const d = new ShopDay({ ...cfg, customers: 0, length: 200, seed });
      while (d.open) { d.step(0.05); d.drain(); }
      blocks += d.stats.seen / 2000;
    }
    return { blocks, life: cfg.life ?? 1.48, starLife: cfg.starLife, stars: cfg.stars };
  };
  const plain = feel('plain'), slow = feel('slow'), quick = feel('quick'), star = feel('star'), full = feel('full');
  assert.ok(slow.life > 1.4 * plain.life && slow.blocks < plain.blocks);
  assert.ok(quick.blocks > 1.15 * plain.blocks && quick.life < plain.life);
  assert.ok(star.stars === plain.stars + 3 && star.starLife === 2 * plain.starLife && star.blocks < plain.blocks);
  assert.ok(full.blocks > 1.2 * plain.blocks && full.starLife === plain.starLife / 2);
  assert.equal(D.sellMixer(s, 'quick'), 3000);
  assert.equal(D.useMixer(s, 'quick'), false);
});

test('evening preview leaves stock alone and matches what survives overnight', () => {
  const s = morning(8, { hearts: 1 });
  s.stock.cream = 70;
  s.leftovers.milk = [{}, { gold: true }, {}];
  const before = structuredClone(s), preview = C.overnight(s);
  assert.deepEqual(s, before);
  C.sleep(s);
  assert.deepEqual(s.shelf, preview.shelf);
  assert.equal(s.stock.cream, preview.cream);
  assert.equal(s.hearts, preview.hearts);
});

test('an older Copper save keeps its worth: mould stand, springs, shares, pips and seeds are carried over', () => {
  const old = { ...C.newGame(521), day: 18, level: 14, gold: 1000, gear: { kettle: 1, duo: 1, press: 2 }, invest: { sundries: 1, dairy: 3, quay: 2 }, second: 'tile', rentDay: 30 };
  Object.assign(old, { designs: { button: true, tile: true }, pips: old.pips.map(({ id, name, hue }) => ({ id, name, hue, speed: 5, care: 3 })), seeds: [{ day: 20, golden: true, pip: { speed: 6, care: 4, hue: 'honey' } }], market: [{ id: 9, name: 'Fudge', hue: 'sky', speed: 8, care: 8 }] });
  for (const key of ['trio', 'mixer', 'mixers', 'fund', 'snaps', 'goals', 'name', 'born', 'picked']) delete old[key];
  const s = C.load(JSON.stringify(old));
  assert.deepEqual(s.trio, ['button', 'tile', 'button']);
  assert.equal(C.dayConfig(s).pips[1].recipe.design, 'tile');
  assert.equal(C.nextStep(s, 'kettle').name, 'Copper cauldron');
  assert.deepEqual([s.mixer, s.mixers], ['full', ['plain', 'quick', 'full']]);
  assert.deepEqual([C.stage(s, 'sundries'), C.stage(s, 'dairy')], [1, 3]);
  assert.equal(s.gold, 1000 + 70000 + 7500);                          // the Quay's shares and the stand are paid back
  assert.deepEqual([s.pips[0].level, s.pips[0].speed, s.pips[0].care, s.pips[0].pair], [1, 36, 7, 10]);
  assert.ok(Math.abs(P.atWork(s.pips[0]).speed - 5) < 0.01 && P.atWork(s.pips[0]).care === 3);
  assert.equal(s.seeds[0].grade, 'golden');
  assert.equal(s.rentDay, 31);
  assert.equal(s.cargo.tide, C.tide(s));
  assert.equal(C.sharesOpen(s, 'bazaar') || C.sharesOpen(s, 'shop'), false);
  assert.deepEqual(C.load(JSON.stringify(s)), s);                     // once is enough
});

test('stars make a shop cheaper everywhere its prices are used', () => {
  const s = morning(18, { fund: { sundries: STAGES[0], pantry: STAGES[2], clock: STAGES[1] }, level: 13 });
  assert.equal(C.stepPrice(s, 'kettle'), 9100);
  assert.equal(C.stepPrice(s, 'motor'), 15200);
  assert.equal(C.packPrice(s, 'sugar'), 640);
  assert.equal(D.ticket(s, 'day').fee, 4500);
  const d = new ShopDay(C.dayConfig(s));
  d.delivered.sugar = 30;
  assert.equal(C.deliveryBill(s, d.delivered), C.packPrice(s, 'sugar'));
  assert.equal(C.settle(s, d).bill, C.packPrice(s, 'sugar'));
});

// ---- the long game: no deed, no last day ---------------------------------------------------

/** A shop that has sold this much every day so far, on a given evening. */
function evening(day, sales, overrides = {}) {
  const s = morning(day, overrides);
  s.history = Array.from({ length: day }, (_, i) => ({ day: i + 1, level: 5, target: 5000, sales, percent: 100, rank: 'A' }));
  s.phase = 'evening';
  return s;
}

test('the calendar opens on 1 January and knows how long the months are', () => {
  assert.deepEqual([1, 2, 31, 32, 46, 59, 60, 365, 366].map(K.stamp), ['1 January', '2 January', '31 January', '1 February', '15 February', '28 February', '1 March', '31 December', '1 January']);
  assert.deepEqual([K.dateOf(365).year, K.dateOf(366).year], [52, 53]);
  assert.deepEqual([1, 31, 32, 60, 366].map(K.monthEnd), [31, 31, 59, 90, 396]);
  for (let day = 1; day < 1500; day++) assert.equal(K.monthEnd(day), K.endOf(K.dateOf(day).month));
});

test('there is no deed: the rent comes on the last evening of the month and rises by 10,000, as recorded', () => {
  assert.deepEqual([RENT, RENT_STEP], [100000, 10000]);
  for (const day of [1, 30, 31, 32, 400]) assert.equal(C.deedDue(morning(day)), false);
  assert.equal(C.rentDue(evening(30, 5000)), false);
  // Our own safeguard: never more than a third of what the shop sold that month.
  for (const [sales, rent] of [[0, 0], [3000, 31000], [9600, 99200], [20000, 100000]]) {
    const s = evening(31, sales, { gold: 250000 });
    assert.ok(C.rentDue(s));
    assert.equal(C.rentNow(s), rent);
    assert.equal(C.payRent(s), 0);
    assert.equal(s.gold, 250000 - rent);
    assert.equal(s.history.at(-1).rent, rent);
    assert.equal(s.rentDay, 59);
    assert.equal(C.rentDue(s), false);                 // it is taken once, even if the page is closed before bedtime
    while (s.day < 59) { C.sleep(s); s.history.push({ day: s.day, sales: 1000 }); }
    assert.ok(C.rentDue(s));
    assert.equal(C.rentNow(s), 9300);                  // only the month that has just gone counts
    s.history = s.history.map(d => ({ ...d, sales: 50000 }));
    assert.equal(C.rentNow(s), 110000);
  }
  assert.equal(C.rentAsked(null, 366), 220000);
});

test('the rent slip sums up every month, the first one and a new year included', () => {
  const s = evening(31, 9000, { gold: 100000 }), first = D.rentSlip(s);
  assert.deepEqual([first.month, first.due, first.short, first.sold, first.best, first.change, first.next, first.then], ['January', 93000, 0, 279000, 9000, null, 'February', 110000]);
  const live = (until, sales) => { while (s.day < until) { C.sleep(s); s.history.push({ day: s.day, sales, rank: s.day % 2 ? 'S' : 'B' }); } };
  live(59, 18000);
  const second = D.rentSlip(s);
  assert.deepEqual([second.month, second.asked, second.due, second.short, second.top, second.change], ['February', 110000, 110000, 103000, 14, 81]);
  assert.equal(s.gold, -103000);
  for (let month = 2; month < 14; month++) {
    live(s.rentDay, 100 * month);
    const slip = D.rentSlip(s), days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month % 12];
    assert.deepEqual([slip.sold, slip.best, slip.asked, slip.then], [100 * month * days, 100 * month, 100000 + 10000 * month, 110000 + 10000 * month]);
  }
  assert.equal(s.rentDay, 365 + 90);                  // the last day of March, a year on
  assert.deepEqual(C.monthOf(C.newGame(3), 0), []);     // a month before the first one has no days
});

test('a rent the till cannot cover leaves it below zero, and the shop earns its way back', () => {
  const s = evening(31, 6000, { gold: 22000 });
  assert.equal(C.payRent(s), 40000);
  assert.equal(s.gold, -40000);
  C.sleep(s);
  assert.equal(C.buyPack(s, 'cream'), false);
  assert.equal(C.buyRestock(s), false);
  assert.equal(D.buyBulk(s, 'dairy', 0), false);
  for (const sold of [30000, 30000]) {
    C.openShop(s);
    const d = new ShopDay(C.dayConfig(s));
    d.use('cocoa', 10);                                // whatever runs out is delivered all the same
    d.sales = sold;
    assert.equal(C.settle(s, d).bill, 600);
    C.sleep(s);
  }
  assert.ok(s.gold > 0);
  assert.ok(C.buyPack(s, 'cream'));
});

test('turning back the clock neither wipes out a debt nor makes one', () => {
  for (const [then, now] of [[-30000, -30000], [2000, 0], [50000, 45000]]) {
    const s = morning(33, { gold: then });
    C.openShop(s);
    s.gold = 9000;
    assert.equal(D.ride(s, 'day'), null);              // tickets are sold after closing
    const back = D.ride(close(s), 'day');
    assert.deepEqual([back.gold, back.day, back.phase], [now, 33, 'morning']);
  }
});

test('a ticket says beforehand what it will leave you with', () => {
  const s = morning(33, { gold: 50000 });
  s.stars = 12;
  C.openShop(s);
  s.gold = 90000;
  s.stars = 40;
  close(s);
  const said = D.landing(s, 'day'), back = D.ride(s, 'day');
  assert.deepEqual([said.gold, said.stars, said.level], [45000, 12, back.level]);
  assert.deepEqual([back.gold, back.stars], [said.gold, said.stars]);
  s.gold = 100;                                        // it also says so to somebody who can't pay
  assert.deepEqual([D.landing(s, 'day').gold, D.ride(s, 'day'), D.landing(s, 'week')], [45000, null, null]);
});

test('the other tickets lead three days, a week and up to a month back, and the sales book follows', () => {
  let s = morning(33, { gold: 900000 });
  for (let i = 0; i < 12; i++) {
    C.openShop(s);
    const d = new ShopDay(C.dayConfig(s));
    d.sales = 1000 * s.day;
    C.settle(s, d);
    if (i < 11) C.sleep(s);
  }
  assert.equal(s.day, 44);
  assert.deepEqual(s.snaps.map(x => x.day), [33, 38, 39, 40, 41, 42, 43, 44]);
  assert.ok(JSON.stringify(s).length < 60000);
  assert.equal(D.ticket(s, 'three').snag, 'stage');
  s.fund.clock = STAGES[4];
  assert.deepEqual(['day', 'three', 'week', 'month'].map(id => [D.ticket(s, id).day, D.ticket(s, id).snag]), [[44, null], [42, null], [38, null], [32, 'none']]);
  const back = D.ride(s, 'week');
  assert.deepEqual([back.day, back.history.at(-1).day, back.snaps.at(-1).day], [38, 37, 33]);
  assert.equal(C.stage(back, 'clock'), 0);             // whatever happened since then is gone
});

test('a Copper Kettle saved while it still had a deed goes on with the rent', () => {
  const old = (day, deed, deedDay = 30, phase = 'morning') => {
    const s = { ...morning(day), deed, deedDay, phase };
    s.gear.icebox = 2;
    delete s.rentDay;
    delete s.picked;
    return C.load(JSON.stringify(s));
  };
  // Not signed yet, put off once, signed last month, signed this month: that gold was this month's rent.
  for (const [day, deed, deedDay, due] of [[12, null, 30, 31], [35, null, 40, 59], [35, 28, 30, 59], [35, 33, 40, 90], [30, 30, 30, 59]]) {
    const s = old(day, deed, deedDay);
    assert.equal(s.rentDay, due, `day ${day}, signed ${deed}`);
    assert.ok(!('deed' in s) && !('deedDay' in s));
    assert.deepEqual(s.picked, []);
    assert.equal(C.overnight(s).cold, Infinity);
    assert.equal(C.nextStep(s, 'icebox'), undefined);
  }
  assert.equal(C.rentDue(old(30, null, 30, 'evening')), false);
});

test('targets go on rising for ever, but never faster than the moulds can follow', () => {
  assert.ok(Math.abs(C.target(18) - 22000) < 500);
  for (let level = 1; level < 300; level++) {
    const price = l => 400 + 50 * l, pieces = l => C.target(l) / price(l);
    assert.ok(C.target(level + 1) > C.target(level), `level ${level}`);
    if (level >= 18) assert.ok(pieces(level + 1) - pieces(level) < 0.6, `level ${level}`);
  }
  // Thirteen customers from level 8 as recorded, and at most three more with the bell and the sign.
  const s = morning(40, { level: 60, gold: 1e6 });
  assert.equal(C.crowdToday(s), 13);
  for (const id of ['bell', 'sign']) assert.ok(C.buyUpgrade(s, id));
  assert.equal(C.crowdToday(s), 16);
  // A day never uses more than about sixty of anything, so the restock button stops growing at level 15.
  assert.deepEqual(C.restock(s).packs, { cream: 2, cocoa: 2, sugar: 2 });
  assert.deepEqual(C.restock(morning(40, { level: 15 })).packs, { cream: 2, cocoa: 2, sugar: 2 });
});

test('moulds follow the recorded prices up to level 44, and each has its art and an outline to trace', () => {
  assert.deepEqual([DESIGNS.at(-1).level, DESIGNS.at(-1).price, DESIGNS.at(-1).cost], [44, 2600, 345000]);
  DESIGNS.forEach((d, i) => {
    if (d.level >= 4) assert.equal(d.price, 400 + 50 * d.level, d.id);
    if (i) assert.ok(d.level > DESIGNS[i - 1].level && d.cost > DESIGNS[i - 1].cost, d.id);
    assert.ok(SHAPES[d.id]?.every(p => /^M[\d.]/.test(p)), d.id);
  });
  assert.equal(new Set(DESIGNS.map(d => choc(d.id, 'milk'))).size, DESIGNS.length);
  const s = morning(150, { level: 44, gold: 345000 + 44000 });
  assert.ok(C.buyDesign(s, 'tortoise'));
  assert.ok(C.payLesson(s, 'tortoise'));
  C.learn(s, 'tortoise');
  assert.deepEqual([s.gold, s.design, C.priceNow(s)], [0, 'tortoise', 2600]);
});

test('nobody leaves one of the six dearest moulds on the doorstep', () => {
  const s = morning(200, { level: 50 });
  for (const d of DESIGNS) if (d.level <= 19) s.designs[d.id] = true;
  s.gifts = 600;
  const found = [];
  while (s.gifts) { const got = C.openGift(s); if (got.kind === 'design') found.push(got.id); }
  assert.deepEqual(found, ['swan']);
});

test('the Tile is Fern’s present on 12 January: before that it is in no gift box, and on no stall', () => {
  const s = morning(8, { level: 5, gifts: 200 }), found = [];
  while (s.gifts) { const got = C.openGift(s); if (got.kind === 'design') found.push(got.id); }
  assert.deepEqual(found, ['leaf', 'shell']);
  for (let seed = 1; seed < 200; seed++) for (const c of C.newGame(seed).cargo?.list ?? morning(6, { level: 1, seed, cargo: null }).cargo?.list ?? []) assert.notEqual(c.id, 'tile');
  while (s.day < 12) C.sleep(s);
  assert.equal(s.designs.tile, false);
});

test('the critic comes in on the day you are asked to please him, and no other day changes', () => {
  const visits = cfg => { const d = new ShopDay({ ...cfg, hearts: 99 }), who = []; while (d.open) { d.step(0.1); for (const e of d.drain()) if (e.type === 'arrive') who.push(e.who); } return who; };
  let forced = 0;
  for (let seed = 1; seed <= 150; seed++) {
    const s = morning(15, { level: 9 });
    s.seed = seed * 7919;
    assert.equal(s.quest.who, 'sel');
    const cfg = C.dayConfig(s), who = visits(cfg), before = visits({ ...cfg, must: undefined });
    assert.ok(who.indexOf('sel') >= 0 && who.indexOf('sel') < 5, `seed ${seed}: ${who}`);
    if (!before.includes('sel')) forced++;
    if (before.slice(0, 5).includes('sel')) assert.deepEqual(who, before);
  }
  assert.ok(forced > 5, `${forced} shops would have waited for him all day`);
  assert.equal(C.dayConfig(morning(16)).must, undefined);
});

test('from day 17 Odds & Ends has one of each thing for the apron every morning', () => {
  const s = morning(APRON_DAY - 1);
  assert.equal(C.buyItem(s, 'ribbon'), false);
  C.sleep(s);
  const cost = C.itemPrice(s, 'ribbon');
  assert.equal(cost, Math.max(1000, Math.round(C.target(10) / 1000) * 100));
  assert.ok(C.buyItem(s, 'ribbon'));
  assert.equal(s.gold, 60000 - cost);
  assert.equal(C.itemSnag(s, 'ribbon'), 'gone');
  assert.equal(C.itemSnag(s, 'mints'), 'pocket');      // no room without the apron
  assert.ok(C.buyUpgrade(s, 'pocket'));
  assert.ok(C.buyItem(s, 'mints') && C.buyItem(s, 'hat'));
  assert.equal(C.buyItem(s, 'watch'), false);
  assert.deepEqual(C.dayConfig(s).startItems, ['ribbon', 'mints', 'hat']);
  s.phase = 'evening';
  s.pocket = [];
  assert.equal(C.buyItem(s, 'watch'), false);
  C.sleep(s);
  assert.ok(C.buyItem(s, 'ribbon'));
  // At the flea market it is a fifth cheaper.
  s.level = 30;
  for (let day = 0; day < 40; day++) {
    C.sleep(s);
    const crate = s.cargo.tide === C.tide(s) && s.day % 2 === 0 && s.cargo.list.find(o => o.kind === 'item');
    if (crate) assert.ok(Math.abs(crate.cost - 0.8 * C.itemPrice(s, crate.id)) <= 25, crate.id);
  }
  assert.equal(Object.keys(ITEMS).length, 4);
});

/** Every mould on the drawing paper, a pattern that is the same on both sides, and something on top. */
const fancy = (base = 'heart') => ({ ...W.sheetOf(base), px: Array.from({ length: 576 }, (_, i) => { const x = Math.min(i % 24, 23 - i % 24), y = i / 24 | 0; return W.covers(base, i) && (x + y) % 3 === 0 ? String(1 + y % 4) : '.'; }).join(''), syrup: 'strawberry', topping: 'pearls' });

test('every mould has its shape on the drawing paper', () => {
  for (const { id } of DESIGNS) {
    const n = Array.from({ length: 576 }, (_, i) => W.covers(id, i)).filter(Boolean).length;
    assert.ok(MASKS[id].length === 144 && n > 200 && n < 500, `${id} ${n}`);
  }
});

test('Fern judges a design for a hundred stars, and the better ones sell for more', () => {
  const s = morning(40, { stars: 1000, level: 20, phase: 'evening' }), base = C.design('button').price;
  assert.equal(W.evaluate(s, W.sheetOf(), 'Air'), null);            // nothing on the paper
  assert.equal(W.evaluate(s, W.sheetOf('heart'), 'Hers'), null);    // one of Fern's own moulds, as it is
  const crumb = { ...W.sheetOf(), px: '1'.repeat(9) + '.'.repeat(567) };
  assert.equal(W.judge(crumb), 1);
  assert.equal(W.judge(fancy()), 5);
  s.draft = { art: fancy(), name: '' };
  const heart = W.evaluate(s, fancy(), '');
  assert.deepEqual([heart.id, heart.name, heart.marks, heart.price, s.stars, s.draft, s.drawn], ['own1', 'Strawberry heart', 5, Math.round(base * 0.125) * 10, 900, null, 1]);
  assert.equal(W.sells(s, heart), Math.round(heart.price * (1 + FILLINGS.strawberry.add + TOPPINGS.pearls.add) / 10) * 10);
  assert.ok(C.chooseDesign(s, 'own1'));
  assert.deepEqual(s.trio, ['own1', 'own1', 'own1']);               // it sells for more than a Star
  assert.equal(W.evaluate(s, crumb, 'Crumb').price < base, true);
  while (s.works.length < W.ROOM) assert.ok(W.evaluate(s, crumb, 'More', s.stars = 100));
  s.stars = 1000;
  assert.equal(W.evaluate(s, crumb, 'One too many'), null);
  // The Captain buys them by day, but not the one that is in the machine.
  assert.equal(W.sellWork(s, 'own2'), 0);
  s.phase = 'morning';
  const gold = s.gold, back = W.workBack(C.mould(s, 'own2'));
  assert.equal(W.sellWork(s, 'own1'), 0);
  assert.equal(W.sellWork(s, 'own2'), back);
  assert.equal(s.gold, gold + back);
  assert.equal(C.mould(s, 'own2'), undefined);
  assert.deepEqual(C.load(JSON.stringify(s)).works, s.works);
});

test('a design takes a portion of its own syrup and topping for every chocolate, and comes out plain without', () => {
  const s = morning(40, { stars: 1000, level: 20, phase: 'evening' });
  W.evaluate(s, { ...fancy(), topping: 'almond' }, 'Mine');
  Object.assign(s, { phase: 'morning', trio: ['own1', 'button', 'button'], filling: 'hazelnut', stock: { cream: 99, cocoa: 99, sugar: 99 } });
  Object.assign(s.syrup, { strawberry: 1, almond: 2, hazelnut: 1 });
  assert.deepEqual(C.outOf(s), []);
  const d = new ShopDay({ ...C.dayConfig(s), customers: 0 }), helping = i => { for (const c of [0, 1, 2]) { d.put(c, 'caramel'); d.tap(c); } d.pips[i].state = 'idle'; assert.ok(d.feed(i)); const { add, color, bare } = d.pips[i]; return [+add.toFixed(2), color, bare]; };
  const { strawberry, hazelnut } = FILLINGS, { almond } = TOPPINGS;
  assert.deepEqual(helping(0), [+(strawberry.add + almond.add).toFixed(2), null, false]);
  assert.deepEqual(helping(0), [almond.add, null, true]);
  assert.deepEqual(helping(1), [hazelnut.add, hazelnut.color, false]);   // the other moulds take the filling of the day
  assert.deepEqual(helping(1), [0, null, false]);
  assert.deepEqual(helping(0), [0, null, true]);
  C.settle(s, d);
  assert.deepEqual([s.syrup.strawberry, s.syrup.almond, s.syrup.hazelnut], [0, 0, 0]);
  assert.deepEqual(C.outOf(s), ['strawberry', 'almond', 'hazelnut']);    // the filling of the day has run out as well
  s.filling = null;
  assert.deepEqual(C.outOf(s), ['strawberry', 'almond']);                // nobody misses what they left out
  Object.assign(s, { filling: 'hazelnut', trio: ['own1', 'own1', 'own1'] });
  assert.deepEqual(C.outOf(s), ['strawberry', 'almond']);                // or what none of the three moulds takes
});

test('a mould you have just learned only takes the places where the chocolate sells for less', () => {
  const s = morning(60, { stars: 1000, level: 20, phase: 'evening' });
  const mine = W.evaluate(s, fancy(), 'Mine');
  Object.assign(s, { phase: 'morning', trio: [mine.id, 'button', 'button'], designs: { button: true, tile: false } });
  assert.ok(mine.price > C.design('tile').price);
  mine.price = C.design('tile').price - 10;                               // on its own it sells for less than a Tile, with its syrup and topping for more
  assert.ok(C.learn(s, 'tile', true));
  assert.deepEqual(s.trio, [mine.id, 'tile', 'tile']);
});

test('the one drawing of an older save becomes the first of your designs', () => {
  const s = morning(20), cells = Array(144).fill(0);
  cells[0] = 1; cells[13] = 5;
  Object.assign(s, { own: { cells, name: 'Dot', marks: 2, price: 700 }, trio: ['own', 'button', 'own'], design: 'own' });
  for (const key of ['works', 'draft']) delete s[key];
  delete s.syrup.pearls;
  const back = C.load(JSON.stringify(s));
  assert.deepEqual([back.trio, back.design, back.own, back.syrup.pearls], [['own1', 'button', 'own1'], 'own1', null, 0]);
  assert.deepEqual([back.works.length, back.works[0].name, back.works[0].price], [1, 'Dot', 700]);
  const { px } = back.works[0].art;
  assert.equal(px.length, 576);
  assert.deepEqual([0, 1, 24, 25, 2, 50, 51, 74, 75].map(i => px[i]), ['a', 'a', 'a', 'a', '.', '2', '2', '2', '2']);
  assert.equal(back.works[0].art.ink[1], '#5bb7b5');
  assert.equal(C.dayConfig(back).pips[0].recipe.price, 700);
});

test('chocolates you design are drawn in all four colours', () => {
  const art = fancy(), looks = [['white'], ['milk'], ['dark'], ['milk', true]].map(([type, gold]) => choc('own1', type, { own: art, gold }));
  assert.equal(new Set(looks).size, 4);
  for (const look of looks) { assert.doesNotMatch(look, /undefined|NaN|Infinity/); assert.match(look, /<image/); assert.ok(look.length < 7000, `${look.length}`); }
  assert.ok(choc('own1', 'milk', { own: { ...art, syrup: null, topping: null } }).length < looks[1].length);
  assert.doesNotMatch(choc('own1', 'milk', { own: { ...W.sheetOf(), px: 'a'.repeat(576) } }), /<image|undefined|NaN/);
});

test('learning a mould by hand: a fair hand is round in time, a careless one spoils it', () => {
  const circle = Array.from({ length: N + 1 }, (_, i) => { const a = i / N * 2 * Math.PI; return { x: 20 + 16 * Math.cos(a), y: 20 + 16 * Math.sin(a) }; }), length = 32 * Math.PI;
  const go = (level, steer) => { const g = new Roll(circle, length, level); for (let i = 0; i < 60 * 90 && !g.over; i++) g.step(1 / 60, steer(g)); return g; };
  for (const { level } of DESIGNS) {
    const g = go(level, g => ({ x: 0.7 * Math.cos(g.way), y: 0.7 * Math.sin(g.way) }));
    assert.deepEqual([g.over, g.slips], ['won', 0], `level ${level}`);
    assert.ok(g.t < 0.7 * g.time, `level ${level}: ${g.t} of ${g.time}`);
  }
  assert.equal(go(5, () => ({ x: 0, y: 0 })).t, 0);                  // the time waits for the first move
  assert.deepEqual([go(5, () => ({ x: 1, y: 0 }))].map(g => [g.over, g.slips])[0], ['lost', 3]);
  const slow = go(5, g => ({ x: 0.15 * Math.cos(g.way), y: 0.15 * Math.sin(g.way) }));
  assert.deepEqual([slow.over, slow.slips, slow.t >= slow.time], ['lost', 0, true]);
});

test('a phone leans the same way however it is held', () => {
  const near = ([x, y], to) => assert.ok(Math.abs(x - to[0]) < 0.01 && Math.abs(y - to[1]) < 0.01, `${x}, ${y} for ${to}`);
  near(lean({ beta: 0, gamma: 12 }), [12, 0]);
  near(lean({ beta: 50, gamma: 0 }), [0, 50]);
  near(lean({ beta: 12, gamma: 0 }, 90), [12, 0]);
  near(lean({ beta: 0, gamma: -50 }, 90), [0, 50]);
  near(lean({ beta: 0, gamma: 50 }, -90), [0, 50]);
  near(lean({ beta: -12, gamma: 0 }, 270), [12, 0]);
  near(lean({ beta: 0, gamma: -89 }, 90), [0, 89]);
  near(lean({ beta: 180, gamma: 89 }, 90), [0, 91]);                 // past upright: the numbers jump, the lean doesn't
});

test('a design is priced from the best mould you have learned, and takes a hundred stars', () => {
  const s = morning(12, { stars: 199, level: 60, phase: 'evening' });
  s.designs = { button: true, tile: false };
  assert.ok(C.ownPrice(s, 1) < 500);                   // a crumb sells for less than a Star
  assert.equal(C.ownPrice(s, 5), 630);
  s.designs.tile = true;
  assert.equal(C.ownPrice(s, 5), 690);
  assert.ok(W.evaluate(s, fancy(), 'Heart'));
  assert.equal(s.stars, 99);
  assert.equal(W.evaluate(s, fancy(), 'Again'), null);
  for (const d of DESIGNS) s.designs[d.id] = true;
  assert.equal(C.ownPrice(s, 5), Math.round((400 + 50 * 60) * 0.125) * 10);   // knowing them all, it goes by your level
});

test('any sum can go into a shop after closing: 10,000 is the first star, as recorded, and five is not the end', () => {
  const s = close(morning(40, { gold: 7 * STAGES[4] + 4000 }));
  assert.equal(C.KEPT.length, 7);
  assert.equal(STAGES[0], 10000);
  assert.equal(D.invest(s, 'dairy', 4000).up, false);
  assert.deepEqual(D.fund(s, 'dairy'), { have: 4000, stars: 0, to: 10000, share: 0.4, missing: 6000 });
  assert.deepEqual([D.invest(s, 'dairy', 6000).stars, D.invest(s, 'dairy', 0), D.invest(s, 'dairy', NaN)], [1, null, null]);
  let blooms = 0;
  for (const place of C.KEPT) { const out = D.invest(s, place, 1e9 > s.gold ? s.gold : 1e9); if (out.bloom) blooms++; assert.equal(out.stars, 5); }
  assert.equal(blooms, 1);
  assert.equal(s.gold, 4000);                          // never more than the last star takes
  assert.equal(D.invest(s, 'dairy', 1000), null);
  assert.equal(D.starsInAll(s), 35);
  for (const place of C.KEPT) assert.ok([1, 3, 5].every(n => D.perks(place)[n - 1] === PERKS[place][n] && PERKS[place][n].length > 10), place);
  C.sleep(s);
  assert.deepEqual(s.stock, { cream: 30, cocoa: 30, sugar: 30 });
  assert.equal(s.phase, 'morning');
  assert.ok(C.dayConfig(s).customers > 0);
});

test('leftovers are only worth a word once the Captain buys them, or a neighbour may have one', () => {
  const s = C.newGame(3), on = day => { s.day = day; return D.outlets(s).join(); };
  assert.deepEqual([1, 2, 5].map(on), ['', '', '']);                   // nobody to sell to or to give to
  assert.deepEqual([6, 9].map(on), ['sell', 'sell']);                  // the Flea market opens, presents come later
  assert.deepEqual([10, 40].map(on), ['sell,give', 'sell,give']);
  s.visited = GUESTS.map(g => g.id);
  assert.equal(on(40), 'sell');                                        // everybody has had a present tonight
  s.visited = [];
  for (const g of GUESTS) s.love[g.id] = 10;
  assert.equal(on(40), 'sell');                                        // everybody is a friend for life
});

test('pips keep to the recorded scores, and a pair lays an egg that takes fifteen days', () => {
  assert.deepEqual([[2, 1], [6, 3], [70, 22]].map(([speed, care]) => P.worth({ speed, care })), [250, 1000, 115000]);
  assert.equal(P.matePrice({ level: 35 }, { level: 3 }), 18000);
  assert.deepEqual(P.atWork({ speed: 2, care: 1 }), { speed: 2, care: 1 });
  for (const a of [10, 50, 99]) for (const luck of [0, 8]) {
    const o = P.odds({ pair: a }, { pair: a }, luck);
    assert.ok(Math.abs(Object.values(o).reduce((x, y) => x + y) - 100) < 1e-9 && Object.values(o).every(x => x > 0));
    // Selling eggs straight away must not be a business.
    assert.ok(Object.entries(o).reduce((n, [g, share]) => n + share / 100 * P.GRADES[g].worth, 0) < 1, `${a} ${luck}`);
  }
  const s = close(morning(20, { gold: 90000, level: 20 })), [a, b, c] = s.pips;
  assert.equal(D.mate(s, a.id, a.id), null);
  const seed = D.mate(s, a.id, b.id);
  assert.equal(seed.day, 35);
  assert.equal(D.mate(s, a.id, c.id), null);           // not again until it has hatched
  assert.equal(D.busy(s, a), 15);
  while (s.day < 34) C.sleep(s);
  assert.equal(s.pips.length, 3);
  C.sleep(s);
  assert.equal(s.pips.length, 4);
  assert.deepEqual(s.born, [s.pips[3].id]);
  assert.equal(D.busy(s, a), 0);
  // A pip has to suit the shop, and one that is at work or one of the last three is not for sale.
  const young = s.pips[3];
  young.level = 21;
  assert.equal(C.employ(s, young.id, 0), false);
  young.level = 20;
  assert.ok(C.employ(s, young.id, 0));
  assert.equal(D.sellPip(s, young.id), 0);
  assert.equal(D.sellPip(s, a.id), P.worth(a));
  assert.equal(D.sellPip(s, b.id), 0);
});

test('the numbers on the cards are the ones the game uses', () => {
  const text = (id, n = 1) => UPGRADES.find(u => u.id === id).steps[n - 1].text, set = (id, n) => Object.assign(morning(60), { gear: { [id]: n } }), day = (id, n) => C.dayConfig(set(id, n));
  const says = (what, ...parts) => { for (const part of parts) assert.ok(what.includes(part), `"${what}" should say "${part}"`); };
  for (const n of [1, 2]) {
    says(text('kettle', n), `holds ${day('kettle', n).tankSize} blocks`, `instead of ${day('kettle', n - 1).tankSize}`);
    says(text('counter', n), `holds ${C.trayRoom(set('counter', n))} chocolates`, `instead of ${C.trayRoom(set('counter', n - 1))}`);
    says(text('dome', n), `Keeps ${C.keeps(set('dome', n))} `, `instead of ${C.keeps(set('dome', n - 1))}`);
    says(text('bench', n), `${Math.round(100 * (day('bench', n).patience - 1))}% longer`);
  }
  for (const id of ['bell', 'sign']) says(text(id), `${day(id, 1).customers - day(id, 0).customers} more customer`);
  says(text('pocket'), `carry ${C.pocketRoom(set('pocket', 1))} items instead of ${C.pocketRoom(set('pocket', 0))}`);
  assert.deepEqual([C.pocketKeeps(set('pocket', 0)), C.pocketKeeps(set('pocket', 1))], [0, 3]);
  assert.equal(day('till', 1).coinLife, 2);
  assert.equal(C.overnight(set('icebox', 1)).cold, Infinity);
  const { slow, quick, star, full } = Object.fromEntries(MIXERS.map(m => [m.id, m])), wave = (sizes = RULES.waveSizes) => sizes.reduce((n, w, i) => n + w * (i + 1), 0) / sizes.reduce((n, w) => n + w, 0);
  says(slow.good, `for ${slow.cfg.life} seconds, not ${RULES.blockLife.toFixed(1)}`);
  says(slow.bad, `every ${slow.cfg.gap} seconds, not ${RULES.waveGap.toFixed(1)}`);
  says(quick.good, `${Math.round(100 * (RULES.waveGap / quick.cfg.gap - 1))}% more often`);
  says(quick.bad, `after ${quick.cfg.life.toFixed(1)} seconds, not ${RULES.blockLife.toFixed(1)}`);
  says(star.good, `${star.stars} more stars`);
  assert.deepEqual([star.cfg.starLife, full.cfg.starLife], [2 * RULES.starLife, RULES.starLife / 2]);
  for (const [m, ratio] of [[star, 0.85], [full, 1.33]]) assert.ok(Math.abs(wave(m.cfg.waveSizes) / wave() - ratio) < 0.02, `${m.name}: ${wave(m.cfg.waveSizes) / wave()}`);
  const s = morning(60), rich = place => Object.assign(morning(60), { fund: { [place]: STAGES[4] } });
  says(PERKS.atelier[3], `${C.starsToDraw(rich('atelier'))} stars, not ${C.starsToDraw(s)}`);
  says(PERKS.nursery[3], `${C.sprout(rich('nursery'))} days, not ${C.sprout(s)}`);
  says(PERKS.clock[5], `${C.dayConfig(rich('clock')).length - C.dayConfig(s).length} seconds`);
  assert.equal(C.deliveryPrice(s, 'sugar'), 60);
  says(PERKS.pantry[3], '60 gold each');
  for (const [grade] of D.SEEDS) {
    const t = Object.assign(rich('nursery'), { gold: 1e7 });
    assert.ok(D.buySeed(t, grade));
    assert.equal(t.seeds.at(-1).pip.level, D.seedLevel(t, grade), grade);
  }
});

test('pips lay eggs: nothing the endless game tells you still speaks of seeds', async () => {
  const story = [...Object.values(S), ...Object.values(G)].map(x => typeof x === 'string' ? x : Object.values(x));
  const told = JSON.stringify([Object.values(P.GRADES), PERKS, D.goals(morning(60)), story]);
  assert.match(told, /\beggs?\b/);
  assert.doesNotMatch(told, /\bseeds?\b|sprout|\bplant/i);
});

test('a pip from a golden egg now and then makes two from one helping', () => {
  const made = twin => {
    const d = new ShopDay({ ...C.dayConfig(morning(6)), customers: 0, length: 4000, shelfSize: 9999, seed: 3, stock: {} });
    d.pips[0].twin = twin;
    let fed = 0;
    while (d.open) { while (d.tank.n < 3) d.tank.add('cream'); if (!d.refusal(0)) { d.feed(0); fed++; } d.step(0.1); d.drain(); }
    return d.shelf.white.length / fed;
  };
  assert.ok(made(undefined) <= 1);
  const two = made(0.2);
  assert.ok(two > 1.12 && two < 1.28, `${two} for each helping`);
  assert.ok(P.cross({ level: 30, speed: 60, care: 19, pair: 20 }, { level: 30, speed: 60, care: 19, pair: 20 }, 'golden', () => 0.5).twin > 0.1);
});

test('goals pay once, in stars, and the jar holds a thousand', () => {
  const s = morning(12, { level: 4 });
  assert.deepEqual(D.claim(s), []);
  s.level = 11;
  assert.deepEqual(D.claim(s).map(g => [g.text, g.stars]), [['Reach level 5.', 10], ['Reach level 10.', 10]]);
  assert.equal(s.stars, 20);
  assert.deepEqual(D.claim(s), []);
  assert.equal(D.goals(s)[0].text, 'Reach level 15.');
  s.stars = 995;
  D.invest(close(s), 'sundries', 10000);
  assert.equal(D.claim(s)[0].stars, 10);
  assert.equal(s.stars, 1000);
  C.gainStars(s, 5);
  assert.equal(s.stars, 1000);
  for (const day of [1, 12, 40, 400]) assert.ok(D.goals(morning(day)).length >= 1);
});

test('there are goals left after years, and the ones of an older shop still count', () => {
  // A goal is remembered by the place of its row, so the first nine have to stay where they are.
  assert.deepEqual(D.goals(morning(32)).map(g => g.key), ['0-5', '1-1', '2-3', '3-1', '4-3', '5-1', '6-1', '7-10', '8-1', '9-1', '10-500']);
  const s = morning(900, { level: 90, drawn: 12, paired: 40, stars: 0 });
  for (const d of DESIGNS) s.designs[d.id] = true;
  for (const id of C.KEPT) s.fund[id] = STAGES[4];
  for (const { id } of C.guestsToday(s)) s.love[id] = 20;
  s.pips[0].level = 47;
  s.history = Array.from({ length: 899 }, (_, i) => ({ day: i + 1, rank: 'A', sales: 90000, percent: 100, sold: 20 }));
  D.claim(s);
  assert.deepEqual(D.goals(s).map(g => [g.text, g.have, g.n]), [
    ['Reach level 95.', 90, 95], ['Draw 15 chocolates of your own, all in all. Every one counts, even if you’ve sold it.', 12, 15],
    ['Pair your pips 60 times, all in all.', 40, 60], ['Have a pip of level 50 or more. The Nursery doesn’t sell any that good. You have to hatch it from an egg.', 47, 50],
    ['Sell 20,000 chocolates, all in all.', 17980, 20000],
  ]);
});

test('three days in a row without a heart left are counted, and one good day starts the count again', () => {
  const s = morning(20), day = hearts => { const d = new ShopDay({ ...C.dayConfig(s), customers: 0 }); while (d.open) d.step(1); d.hearts = hearts; C.settle(s, d); C.sleep(s); return s.shut; };
  assert.deepEqual([0, 0, 0, 2, 0].map(day), [1, 2, 3, 0, 1]);
});

test('the neighbours go on talking: every few days, about something else, and on the last day of every month', () => {
  const met = new Set([...C.guestsToday(morning(40)).map(g => g.id), 'praline', 'me']), all = [...G.CHATS, ...G.NIGHTS, ...Object.values(G.DATES), ...Object.values(G.DATED_NIGHTS), ...Object.values(S.FIRSTS)];
  for (const lines of all) {
    assert.ok(lines.length >= 3 && lines[0][0] !== 'me', JSON.stringify(lines));
    for (const [who, text] of lines) { assert.ok(met.has(who), who); assert.ok(text.length > 1 && text.length <= 200 && !/["']/.test(text), text); }
  }
  assert.equal(new Set(all.map(lines => JSON.stringify(lines))).size, all.length);
  // Every date is a real one, and every rent day but the first, which has a story of its own, is among them.
  const year = Array.from({ length: 365 }, (_, i) => K.stamp(i + 1));
  for (const date of [...Object.keys(G.DATES), ...Object.keys(G.DATED_NIGHTS)]) assert.ok(year.includes(date), date);
  for (let m = 1; m <= 24; m++) assert.match(JSON.stringify(S.morningWords(K.endOf(m))), /bank’s man|[Rr]ent/, K.stamp(K.endOf(m)));
  // Three years: never silent for a week, and nothing twice within two months.
  const last = new Map();
  let quiet = 0;
  for (let d = 2; d <= 3 * 365; d++) {
    const now = [S.morningWords(d), S.eveningWords(d)].filter(Boolean);
    quiet = now.length ? 0 : quiet + 1;
    assert.ok(quiet < 4, `${K.stamp(d)}: nobody has said a word for four days`);
    for (const lines of now) { assert.ok(d - (last.get(lines) ?? -99) > 60, `day ${d}: ${lines[0]}`); last.set(lines, d); }
  }
  for (const lines of all.slice(0, -Object.keys(S.FIRSTS).length)) assert.ok(last.has(lines), `nobody ever hears ${lines[0]}`);
  assert.deepEqual(S.morningWords(32), S.MORNINGS[32]);
});

test('the records come out of the sales book', () => {
  const s = morning(6);
  s.history = [['S', 100], ['S', 300], ['A', 200], ['S', 50], ['S', 60], ['S', 70]].map(([rank, sales], i) => ({ day: i + 1, rank, sales, percent: sales, sold: 2, golden: i === 2 ? 1 : 0, stars: 1 }));
  const r = D.records(s);
  assert.deepEqual([r.sales.day, r.streak, r.golden.day, r.total, r.chocolates, r.rent], [2, 3, 3, 780, 12, 0]);
  assert.equal(D.records(C.newGame(1)).sales, null);
});

test('there is still something new on the lane after a year, and nothing about a deed', () => {
  const s = morning(40), seen = new Set();
  for (let i = 0; i < HEADLINES.length; i++) { seen.add(s.news.head); C.sleep(s); }
  assert.equal(seen.size, HEADLINES.length);
  for (const [day, { head, quest }] of Object.entries(STORY)) {
    assert.ok(!/deed/i.test(head), `day ${day}`);
    assert.ok(C.questText(quest).length > 10 && C.rewardText(quest).length > 3, `day ${day}`);
  }
});

test('anyone can keep the shop going: five months in the hands of a beginner and of a casual player', () => {
  for (const name of ['beginner', 'casual']) {
    const { log, state } = play(name, 1000, 151), rents = log.filter(d => d.rent != null);
    assert.deepEqual(rents.map(d => d.day), [31, 59, 90, 120, 151], name);
    assert.ok(log.every(d => [d.sales, d.till, d.target, d.price].every(Number.isFinite)), name);
    const red = log.filter(d => d.till < 0).length;
    assert.ok(name === 'casual' ? red === 0 : red < 25, `${name}: ${red} evenings below zero`);
    assert.ok(state.level > 20 && state.gold > 0, `${name}: level ${state.level}, ${state.gold} gold`);
    const last = log.slice(-30), mean = last.reduce((n, d) => n + d.percent, 0) / 30;
    assert.ok(mean > (name === 'casual' ? 85 : 50), `${name}: ${mean}% of the target in month five`);
  }
});
