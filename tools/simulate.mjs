// Plays the whole story with simple bots, to check the balance.   node tools/simulate.mjs [days] [seeds]
import { ShopDay, TYPES, Tank } from '../dist/engine.js';
import * as C from '../dist/career.js';
import { DESIGNS, UPGRADES, DEED, QUAY_DAY } from '../dist/data.js';

export const BOTS = {
  casual: { rate: 1.5, notice: 1.1, miss: 0.35, taste: 0.8, shop: 0.6 },
  steady: { rate: 2.2, notice: 0.7, miss: 0.2, taste: 0.93, shop: 0.85 },
  expert: { rate: 3.4, notice: 0.35, miss: 0.05, taste: 1, shop: 1 },
};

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

export function morning(s, bot, rnd = Math.random) {
  const best = DESIGNS.filter(x => s.designs[x.id] === undefined && x.level <= s.level).at(-1);
  // Keeps a float for ingredients and, from day 23 until the deed is signed, saves towards it.
  const spare = () => s.gold - (s.day > 3 ? 5000 : 0) - (s.day > 22 && !s.deed ? DEED * Math.min(1, (s.day - 20) / 10) : 0);
  if (s.day >= 5 && best && C.sellsFor(s, best.price) > C.priceNow(s) && spare() > C.mouldPrice(s, best.id) + 2 * C.lessonPrice(s, best.id)) C.buyDesign(s, best.id);
  for (const id in s.designs) if (s.designs[id] === false && s.day >= 5 && C.sellsFor(s, DESIGNS.find(x => x.id === id).price) > C.priceNow(s)) {
    for (let k = 0; k < 3 && s.designs[id] === false && spare() > C.lessonPrice(s, id); k++) if (C.payLesson(s, id) && rnd() < bot.shop) C.learn(s, id);
  }
  if (s.day >= 6) for (const u of UPGRADES) if (C.nextStep(s, u.id) && rnd() < bot.shop && spare() > C.stepPrice(s, u.id) + 6000) C.buyUpgrade(s, u.id);
  // Shares are for gold with nothing better to do: the growers first, the rest once the deed is signed.
  for (const p of C.KEPT) if (C.sharesOpen(s, p) && C.sharePrice(s, p) && spare() > C.sharePrice(s, p) + (s.deed ? 12000 : ['dairy', 'glasshouse'].includes(p) ? 15000 : 60000)) C.invest(s, p);
  if (s.day >= QUAY_DAY) s.cargo.list.forEach((o, i) => { if (!C.cargoSnag(s, o) && rnd() < bot.shop * 0.5 && spare() > o.cost + 8000) C.buyCargo(s, i); });
  if (s.day >= 9) for (const p of [...s.market]) if (spare() > C.pipPrice(s, p) + 9000 && C.buyPip(s, p.id)) {
    const worst = [0, 1, 2].sort((a, b) => sum(s, s.team[a]) - sum(s, s.team[b]))[0];
    if (sum(s, p.id) > sum(s, s.team[worst])) C.employ(s, p.id, worst);
  }
  if (!C.freeStock(s)) C.buyRestock(s);
}
const sum = (s, id) => { const p = s.pips.find(x => x.id === id); return p.speed + p.care; };

export function play(botName, seed, days = 30) {
  const bot = BOTS[botName], s = C.newGame(seed), log = [];
  let state = s, r = seed; const rnd = () => ((r = (r * 16807 + 11) % 2147483647) / 2147483647);
  for (let i = 0; i < days; i++) {
    morning(state, bot, rnd);
    C.openShop(state);
    const d = playDay(C.dayConfig(state), bot, rnd), rep = C.settle(state, d);
    while (state.gifts) C.openGift(state);
    log.push({ day: rep.day, level: rep.from.level, target: rep.target, sales: rep.sales, percent: rep.percent, rank: rep.rank, sold: d.stats.sold, made: d.stats.fed, bad: d.stats.bad, golden: d.stats.soldGolden, bill: rep.bill, gold: state.gold, price: d.cfg.price, quest: !!rep.quest, shares: C.sharesHeld(state), fittings: Object.values(state.gear).reduce((a, b) => a + b, 0) });
    if (C.deedDue(state)) C.payDeed(state);
    C.sellSurplus(state);
    state = C.sleep(state);
  }
  return { log, state };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const days = +(process.argv[2] ?? 30), seeds = +(process.argv[3] ?? 12);
  for (const name of Object.keys(BOTS)) {
    const runs = Array.from({ length: seeds }, (_, i) => play(name, 1000 + i * 77, days));
    const avg = (i, k) => runs.reduce((n, r) => n + r.log[i][k], 0) / seeds;
    console.log(`\n${name}: deed bought in ${runs.filter(r => r.state.deed).length} of ${seeds} games, lane in bloom in ${runs.filter(r => r.state.bloom).length}${runs.some(r => r.state.bloom) ? ` (day ${Math.round(runs.filter(r => r.state.bloom).reduce((n, r) => n + r.state.bloom, 0) / runs.filter(r => r.state.bloom).length)} on average)` : ''}, gold at the end ${Math.round(runs.reduce((n, r) => n + r.state.gold, 0) / seeds)}`);
    console.log('day level target sales   %  sold made  bad golden bill   gold price shares fittings ranks');
    for (let i = 0; i < days; i++) console.log([String(i + 1).padStart(3), avg(i, 'level').toFixed(1).padStart(5), avg(i, 'target').toFixed(0).padStart(6), avg(i, 'sales').toFixed(0).padStart(5), avg(i, 'percent').toFixed(0).padStart(4), avg(i, 'sold').toFixed(1).padStart(5), avg(i, 'made').toFixed(1).padStart(4), avg(i, 'bad').toFixed(1).padStart(4), avg(i, 'golden').toFixed(1).padStart(5), avg(i, 'bill').toFixed(0).padStart(5), avg(i, 'gold').toFixed(0).padStart(7), avg(i, 'price').toFixed(0).padStart(5), avg(i, 'shares').toFixed(1).padStart(6), avg(i, 'fittings').toFixed(1).padStart(8), runs.map(r => r.log[i].rank).join('')].join(' '));
  }
}
