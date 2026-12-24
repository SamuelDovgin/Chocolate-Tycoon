// Plays the whole story with simple bots, to check the balance.   node tools/simulate.mjs [days] [seeds]
import { copper, visitsFrom, pantryFrom, atelierFrom } from '../dist/edition.js';
import { ShopDay, TYPES } from '../dist/engine.js';
import * as C from '../dist/career.js';
import * as D from '../dist/copper/deals.js';
import { worth } from '../dist/copper/pips.js';
import { sheetOf, levelOf } from '../dist/copper/works.js';
import { DESIGNS, UPGRADES, DEED, QUAY_DAY, STAGES } from '../dist/data.js';

export const BOTS = {
  casual: { rate: 1.5, notice: 1.1, miss: 0.35, taste: 0.8, shop: 0.6 },
  steady: { rate: 2.2, notice: 0.7, miss: 0.2, taste: 0.93, shop: 0.85 },
  expert: { rate: 3.4, notice: 0.35, miss: 0.05, taste: 1, shop: 1 },
};
// Copper Kettle goes on for as long as you like, so somebody who never gets good at it has to be able to go on, too.
if (copper) BOTS.beginner = { rate: 1.1, notice: 1.6, miss: 0.45, taste: 0.7, shop: 0.4 };
/** Which mixers a bot likes, the best one last. */
const MIX = { beginner: ['slow'], casual: ['slow', 'full'], steady: ['quick', 'full'], expert: ['quick', 'full'] };
const nameOf = bot => Object.keys(BOTS).find(k => BOTS[k] === bot);
/** How many marks out of five Fern gives a bot's drawing. */
const ART = { beginner: 1, casual: 2, steady: 3, expert: 5 };
/** What it puts on its own designs. */
const DRESS = { steady: { syrup: 'hazelnut' }, expert: { syrup: 'pistachio', topping: 'raspberry' } };

const PULL = { white: ['cream', 'caramel'], milk: ['cream', 'caramel', 'cocoa'], dark: ['cocoa', 'caramel'] };

function wanted(d) {
  const total = d.cfg.guests.reduce((n, g) => n + (g.weight ?? 1), 0), want = { white: 0, milk: 0, dark: 0 };
  for (const g of d.cfg.guests) if (g.taste) want[g.taste] += (g.weight ?? 1) * (g.two ?? 1); else want.milk += (g.weight ?? 1) * 0.6;
  const room = d.cfg.shelfSize, have = t => d.shelf[t].length + d.pips.filter(p => p.state !== 'idle' && p.type === t).length;
  // Somebody at the counter whose type is neither on the shelf nor cooking comes first.
  const short = t => d.slots.reduce((n, g) => n + (g?.state === 'wait' && g.taste === t ? g.want - g.got.length : 0), 0) - have(t);
  const urgent = [...TYPES].sort((a, b) => short(b) - short(a))[0];
  if (short(urgent) > 0) return urgent;
  const gap = t => Math.min(room, want[t] ? Math.max(2, 9 * want[t] / total) : 0) - have(t);
  const best = [...TYPES].sort((a, b) => gap(b) - gap(a))[0];
  return gap(best) > 0 ? best : null;
}

function act(d, bot, rnd) {
  const suits = (g, c, t) => c.gold || !g.taste || d.hat > 0 || g.taste === t;
  const coin = d.slots.findIndex(g => g?.state === 'coins');
  if (coin >= 0) return d.touch(coin);
  if (copper && d.items.length) {
    const waiting = d.slots.filter(g => g?.state === 'wait'), low = waiting.some(g => g.patience < 0.4 * g.max);
    const use = d.items.findIndex(x => x === 'watch' || (x === 'ribbon' && d.hearts < 3) || (x === 'mints' && low) || (x === 'hat' && low && waiting.length > 1));
    if (use >= 0 && d.useItem(use)) return true;
  }
  const order = d.slots.map((g, i) => [g, i]).filter(([g]) => g?.state === 'wait' && g.t > bot.notice).sort((a, b) => a[0].patience - b[0].patience);
  for (const [g, i] of order) {
    const careless = g.careless ??= rnd() > bot.taste, stock = TYPES.flatMap(t => d.shelf[t].map((c, k) => [t, k, c])).filter(([t, , c]) => careless || suits(g, c, t));
    if (stock.length < g.want - g.got.length) continue;
    if (d.selected !== i) return d.touch(i);
    stock.sort((a, b) => (b[2].gold ? 1 : 0) - (a[2].gold ? 1 : 0) || d.shelf[b[0]].length - d.shelf[a[0]].length);
    return d.serve(stock[0][0], stock[0][1]);
  }
  const want = wanted(d), idle = d.pips.findIndex((p, i) => !d.refusal(i));
  if (idle >= 0 && want && (d.tank.type === want || d.tank.golden || d.tank.n > 9)) return d.feed(idle);
  if (d.tank.n > 9 && d.tank.type !== want && want && d.cfg.drain) return d.pour();
  if (d.tanks.length > 1 && want && d.tank.type !== want && d.tanks[1 - d.active].type === want) return d.swap();
  if (!want || d.tank.n >= (d.tank.type === want ? 12 : 17)) return false;
  const share = d.tank.share;
  for (const [i, c] of d.cells.entries()) {
    if (!c.block || c.block.t < 0.25) continue;
    if (c.block.skip ??= rnd() < bot.miss) continue;
    const kind = c.block.kind;
    let good = PULL[want].includes(kind);
    if (want === 'white' && kind === 'caramel') good = share < 0.2 && d.tank.n > 3;
    if (want === 'dark' && kind === 'caramel') good = share > 0.8 && d.tank.n > 3;
    if (want === 'milk' && d.tank.n > 3) good = kind === 'caramel' || (kind === 'cream' ? share > 0.45 : share < 0.55);
    if (good || c.star) return d.tap(i);
  }
  return false;
}

export function playDay(cfg, bot, rnd = Math.random) {
  const d = new ShopDay(cfg);
  let next = 0;
  while (d.open) {
    d.step(0.05);
    if (d.t >= next) next = d.t + (act(d, bot, rnd) ? (0.7 + 0.6 * rnd()) / bot.rate : 0.05);
    d.drain();
  }
  return d;
}

const drawn = (s, bot) => C.ownPrice(s, ART[nameOf(bot)] ?? 3);

export function morning(s, bot, rnd = Math.random) {
  if (copper && s.day >= atelierFrom && s.stars >= C.starsToDraw(s) && drawn(s, bot) > C.mould(s, s.design).price) {
    const id = `own${s.day}`, price = drawn(s, bot);
    s.stars -= C.starsToDraw(s);
    s.drawn = (s.drawn ?? 0) + 1;
    s.works.push({ id, name: 'Bot’s own', art: { ...sheetOf('button'), ...DRESS[nameOf(bot)] }, marks: ART[nameOf(bot)], price, level: levelOf(price) });
    C.chooseDesign(s, id);
    s.works = s.works.filter(w => s.trio.includes(w.id));
  }
  const best = DESIGNS.filter(x => s.designs[x.id] === undefined && x.level <= s.level).at(-1);
  // Keeps a float for ingredients and, from day 23 until the deed is signed, saves towards it. In Copper it saves
  // through the last week of the month for the rent.
  const bill = copper ? saved(s) : s.day > 22 && !s.deed ? DEED * Math.min(1, (s.day - 20) / 10) : 0;
  const spare = () => s.gold - (s.day > 3 ? 5000 : 0) - bill;
  // A drawing always beats the mould it is priced from, so it takes a better mould to make learning worth it.
  const known = () => copper ? C.sellsFor(s, DESIGNS.findLast(x => s.designs[x.id] === true).price) : C.priceNow(s);
  if (s.day >= atelierFrom && best && C.sellsFor(s, best.price) > known() && spare() > C.mouldPrice(s, best.id) + 2 * C.lessonPrice(s, best.id)) C.buyDesign(s, best.id);
  for (const id in s.designs) if (s.designs[id] === false && s.day >= atelierFrom && C.sellsFor(s, DESIGNS.find(x => x.id === id).price) > known()) {
    for (let k = 0; k < 3 && s.designs[id] === false && spare() > C.lessonPrice(s, id); k++) if (C.payLesson(s, id) && rnd() < bot.shop) C.learn(s, id);
  }
  if (s.day >= 6) for (const u of UPGRADES) if (C.nextStep(s, u.id) && rnd() < bot.shop && spare() > C.stepPrice(s, u.id) + 6000) C.buyUpgrade(s, u.id);
  // Shares are for gold with nothing better to do: the growers first, the rest once the deed is signed.
  if (!copper) for (const p of C.KEPT) if (C.sharesOpen(s, p) && C.sharePrice(s, p) && spare() > C.sharePrice(s, p) + (s.deed ? 12000 : ['dairy', 'glasshouse'].includes(p) ? 15000 : 60000)) C.invest(s, p);
  if (copper && s.day >= 6) for (const id of MIX[nameOf(bot)]) if (!D.mixerSnag(s, id) && spare() > D.mixerPrice(s, id) + 6000) D.buyMixer(s, id);
  if (s.day >= QUAY_DAY) s.cargo.list.forEach((o, i) => { if (!C.cargoSnag(s, o) && rnd() < bot.shop * 0.5 && spare() > o.cost + 8000) C.buyCargo(s, i); });
  const weakest = () => [0, 1, 2].sort((a, b) => sum(s, s.team[a]) - sum(s, s.team[b]))[0];
  if (s.day >= 9) for (const p of [...s.market]) if (spare() > C.pipPrice(s, p) + 9000 && (!copper || sum(s, 0, p) > 1.15 * sum(s, s.team[weakest()])) && C.buyPip(s, p.id)) {
    if (sum(s, p.id) > sum(s, s.team[weakest()])) C.employ(s, p.id, weakest());
  }
  if (copper) {
    // Young ones that came up may be better, and nobody keeps more than six.
    for (const p of [...s.pips].sort((a, b) => sum(s, 0, b) - sum(s, 0, a))) if (sum(s, p.id) > sum(s, s.team[weakest()])) C.employ(s, p.id, weakest());
    for (const p of [...s.pips].sort((a, b) => sum(s, 0, a) - sum(s, 0, b)).slice(0, Math.max(0, s.pips.length - 6))) D.sellPip(s, p.id);
    for (const [place, what, least] of [['dairy', 'cream', 45], ['glasshouse', 'cocoa', 45], ['pantry', 'sugar', 30]]) if (s.stock[what] < least && rnd() < bot.shop) D.buyBulk(s, place, 0);
  }
  if (s.day >= pantryFrom && !C.freeStock(s)) C.buyRestock(s);
  if (copper && s.day >= 14) for (const id of new Set(s.trio.flatMap(x => C.extrasOf(C.mould(s, x).art ?? {})))) while (s.syrup[id] < 30 && spare() > C.syrupPrice(s, id) + 3000) C.buySyrup(s, id);
  if (copper) for (const id of ['ribbon', 'mints', 'hat']) if (s.gold > C.itemPrice(s, id) + 5000 && !s.pocket.includes(id)) C.buyItem(s, id);
}
const sum = (s, id, p = s.pips.find(x => x.id === id)) => copper ? worth(p) : p.speed + p.care;
/** Copper: gold put aside for the rent in the last week of the month. */
const saved = s => { const left = s.rentDay - s.day; return left < 8 ? C.rentAsked(s) * (10 - left) / 10 : 0; };

/** Copper: what a bot does after closing. It pairs its two best pips, and puts what it doesn't need into the shops. */
export function evening(s, bot, rnd = Math.random) {
  for (const t of TYPES) D.sellLeftovers(s, t, true);
  const spare = () => s.gold - 5000 - saved(s), free = s.pips.filter(p => !D.busy(s, p)).sort((a, b) => sum(s, 0, b) - sum(s, 0, a));
  if (s.day >= 9 && free.length > 1 && s.pips.length + s.seeds.length < 8 && spare() > D.mateCost(s, free[0], free[1]) + 9000 && rnd() < bot.shop) D.mate(s, free[0].id, free[1].id);
  // The next star in the shop where it costs least, but a mould within reach comes first.
  const mould = DESIGNS.find(x => s.designs[x.id] !== true && x.level <= s.level + 2 && x.price > C.priceNow(s));
  const next = C.KEPT.filter(p => C.sharesOpen(s, p) && D.fund(s, p).to).sort((a, b) => D.fund(s, a).missing - D.fund(s, b).missing)[0];
  if (next && spare() > D.fund(s, next).missing + (mould ? C.mouldPrice(s, mould.id) : 0) + 12000 && rnd() < bot.shop) D.invest(s, next, D.fund(s, next).missing);
}

export function play(botName, seed, days = 30) {
  const bot = BOTS[botName], s = C.newGame(seed), log = [];
  let state = s, r = seed; const rnd = () => ((r = (r * 16807 + 11) % 2147483647) / 2147483647);
  for (let i = 0; i < days; i++) {
    morning(state, bot, rnd);
    C.openShop(state);
    const d = playDay(C.dayConfig(state), bot, rnd), rep = C.settle(state, d);
    while (state.gifts) C.openGift(state);
    log.push({ day: rep.day, level: rep.from.level, target: rep.target, sales: rep.sales, percent: rep.percent, rank: rep.rank, sold: d.stats.sold, made: d.stats.fed, bad: d.stats.bad, golden: d.stats.soldGolden, bill: rep.bill, gold: state.gold, price: d.cfg.price, quest: !!rep.quest, shares: copper ? D.starsInAll(state) : C.sharesHeld(state), stars: state.stars, fittings: Object.values(state.gear).reduce((a, b) => a + b, 0) });
    if (C.deedDue(state)) C.payDeed(state);
    if (copper) { D.claim(state); if (state.night === 'out') evening(state, bot, rnd); }        // all hearts gone: it stays in
    if (C.rentDue(state)) Object.assign(log.at(-1), { rent: C.rentNow(state), short: C.payRent(state) });
    if (copper && state.night === 'out' && state.day >= visitsFrom) for (const g of C.guestsToday(state)) {
      const type = TYPES.find(t => state.leftovers[t].length && (!g.taste || t === (g.taste === 'daily' ? state.critic : g.taste)));
      if (type) C.giveTo(state, g.id, type);
    }
    Object.assign(log.at(-1), { early: rep.closedBy === 'hearts', till: state.gold, pip: copper ? mean(state.team.map(id => state.pips.find(p => p.id === id)), 'level') : 0 });
    C.sellSurplus(state);
    state = C.sleep(state);
  }
  return { log, state };
}

/** What the end of the bill looks like: the deed in Classic, the rent in Copper Kettle. */
const paid = runs => {
  if (!copper) return `deed bought in ${runs.filter(r => r.state.deed).length} of ${runs.length} games`;
  const rents = runs.flatMap(r => r.log.filter(d => d.rent != null));
  return `rent paid in full ${rents.filter(d => !d.short).length} of ${rents.length} times`;
};
const mean = (list, k) => list.reduce((n, d) => n + d[k], 0) / list.length;

if (import.meta.url === `file://${process.argv[1]}`) {
  const days = +(process.argv[2] ?? 30), seeds = +(process.argv[3] ?? 12), only = process.argv[4];
  for (const name of only ? [only] : Object.keys(BOTS)) {
    const runs = Array.from({ length: seeds }, (_, i) => play(name, 1000 + i * 77, days));
    const avg = (i, k) => runs.reduce((n, r) => n + r.log[i][k], 0) / seeds;
    console.log(`\n${name}: ${paid(runs)}, lane in bloom in ${runs.filter(r => r.state.bloom).length}${runs.some(r => r.state.bloom) ? ` (day ${Math.round(runs.filter(r => r.state.bloom).reduce((n, r) => n + r.state.bloom, 0) / runs.filter(r => r.state.bloom).length)} on average)` : ''}, gold at the end ${Math.round(runs.reduce((n, r) => n + r.state.gold, 0) / seeds)}`);
    if (days > 60) {
      // A long game: one line for every month, with how often each rank came up.
      console.log('month level target  sales   %    S   A   B   C   D  closed early     till price stars below zero  jar pip');
      for (let m = 0; m < days / 30; m++) {
        const list = runs.flatMap(r => r.log.slice(m * 30, m * 30 + 30)), last = runs.map(r => r.log.slice(0, m * 30 + 30).at(-1)), part = f => `${Math.round(100 * list.filter(f).length / list.length)}%`;
        console.log([String(m + 1).padStart(5), mean(last, 'level').toFixed(1).padStart(5), mean(last, 'target').toFixed(0).padStart(6), mean(list, 'sales').toFixed(0).padStart(6), mean(list, 'percent').toFixed(0).padStart(3),
          ...['S', 'A', 'B', 'C', 'D'].map(k => part(d => d.rank === k).padStart(k === 'S' ? 4 : 3)), part(d => d.early).padStart(12), mean(last, 'till').toFixed(0).padStart(9), mean(last, 'price').toFixed(0).padStart(5), mean(last, 'shares').toFixed(1).padStart(5), part(d => d.till < 0).padStart(10), mean(last, 'stars').toFixed(0).padStart(4), mean(last, 'pip').toFixed(0).padStart(3)].join(' '));
      }
      continue;
    }
    console.log('day level target sales   %  sold made  bad golden bill   gold price shares fittings ranks');
    for (let i = 0; i < days; i++) console.log([String(i + 1).padStart(3), avg(i, 'level').toFixed(1).padStart(5), avg(i, 'target').toFixed(0).padStart(6), avg(i, 'sales').toFixed(0).padStart(5), avg(i, 'percent').toFixed(0).padStart(4), avg(i, 'sold').toFixed(1).padStart(5), avg(i, 'made').toFixed(1).padStart(4), avg(i, 'bad').toFixed(1).padStart(4), avg(i, 'golden').toFixed(1).padStart(5), avg(i, 'bill').toFixed(0).padStart(5), avg(i, 'gold').toFixed(0).padStart(7), avg(i, 'price').toFixed(0).padStart(5), avg(i, 'shares').toFixed(1).padStart(6), avg(i, 'fittings').toFixed(1).padStart(8), runs.map(r => r.log[i].rank).join('')].join(' '));
  }
}
