// The endless game's business between shop days: partners, wholesale, second-hand, mixers, tickets, pairs of pips,
// goals and records. No drawing in here. What both editions share is in career.js.

import * as C from '../career.js';
import { DESIGNS, FILLINGS, GUESTS, INGREDIENTS, ITEMS, MIXERS, PACK, PERKS, PLACES, STAGES } from '../data.js';
import { visitsFrom } from '../edition.js';
import { TYPES, RULES } from '../engine.js';
import { dateOf } from './calendar.js';
import { GRADES, SPROUT, cross, gradeOf, matePrice, odds, worth } from './pips.js';

const round = (n, to) => Math.round(n / to) * to;

// ---- partners ----------------------------------------------------------------------------

/** What a shop has had from you, and what its next star takes. */
export function fund(s, place) {
  const stars = C.stage(s, place), have = s.fund[place] ?? 0, to = STAGES[stars] ?? null;
  return { have, stars, to, share: to ? have / to : 1, missing: to ? to - have : 0 };
}
/** Puts gold into a shop, in the evening. Returns what came of it, or null. */
export function invest(s, place, gold) {
  const n = Math.min(Math.floor(gold), STAGES.at(-1) - (s.fund[place] ?? 0)), before = C.stage(s, place);
  if (s.phase !== 'evening' || !C.sharesOpen(s, place) || !(n > 0) || !C.pay(s, n)) return null;
  s.fund[place] = (s.fund[place] ?? 0) + n;
  const stars = C.stage(s, place), up = stars > before, bloom = up && !s.bloom && C.KEPT.every(id => C.stage(s, id) === 5);
  if (bloom) s.bloom = s.day;
  return { gold: n, up, stars, bloom, quest: up && s.quest?.kind === 'share' ? C.finishQuest(s) : null };
}
/** What each of the five stars does in a shop. */
export const perks = place => [1, 2, 3, 4, 5].map(n => PERKS[place][n] ?? null);
export const starsInAll = s => C.KEPT.reduce((n, id) => n + C.stage(s, id), 0);

// ---- the rent ----------------------------------------------------------------------------

/** Takes the rent out of the till, and returns what the bank's man writes in his book about the month. */
export function rentSlip(s) {
  const end = s.rentDay, days = C.monthOf(s), sum = list => list.reduce((n, d) => n + d.sales, 0), before = sum(C.monthOf(s, end - dateOf(end).days));
  const asked = C.rentAsked(s), due = C.rentNow(s), short = C.payRent(s), sold = sum(days);
  return {
    month: dateOf(end).name, asked, due, short, sold, best: Math.max(0, ...days.map(d => d.sales)), top: days.filter(d => d.rank === 'S').length,
    change: before ? Math.round(100 * (sold / before - 1)) : null, next: dateOf(s.rentDay).name, then: C.rentAsked(s),
  };
}

// ---- ingredients -------------------------------------------------------------------------

const BULK = { dairy: ['cream', 1250], glasshouse: ['cocoa', 1400], pantry: ['sugar', 1250] };        // for a hundred: about half the shelf price, as recorded
/** What a shop sells by the hundred. A bigger lot takes a star, and so does sugar. */
export function bulk(s, place) {
  const [what, cost] = BULK[place] ?? [];
  if (!what || s.day < 12) return [];
  return (place === 'pantry' ? [[100, 1, 1]] : [[100, 1, 0], [300, 0.9, 1]])
    .map(([n, off, stars]) => ({ what, n, stars, cost: round(cost * n / 100 * off * C.cut(s, place), 10), open: C.stage(s, place) >= stars }));
}
export function buyBulk(s, place, i) {
  const lot = bulk(s, place)[i];
  if (!lot?.open || s.phase !== 'morning' || !C.pay(s, lot.cost)) return false;
  s.stock[lot.what] += lot.n;
  return true;
}
/** The Pantry takes ingredients back at half price, as recorded, but never for more than they cost somewhere else. */
export function resale(s, what) {
  const n = Math.min(PACK, Math.floor(s.stock[what])), lots = Object.keys(BULK).flatMap(place => bulk(s, place)).filter(lot => lot.what === what && lot.open);
  const each = Math.min(C.packPrice(s, what) / PACK / 2, ...lots.map(lot => 0.9 * lot.cost / lot.n));
  return { n, gold: Math.floor(each * n / 5) * 5 };
}
export function sellPack(s, what) {
  const { n, gold } = resale(s, what);
  if (n < 1 || s.phase !== 'morning') return 0;
  s.stock[what] -= n;
  s.gold += gold;
  return gold;
}
export const syrupBack = (s, id) => Math.floor(C.syrupPrice(s, id) / 2 * Math.min(PACK, s.syrup[id]) / PACK / 5) * 5;
export function sellSyrup(s, id) {
  const gold = syrupBack(s, id);
  if (!s.syrup[id] || s.phase !== 'morning') return 0;
  s.syrup[id] -= Math.min(PACK, s.syrup[id]);
  if (!s.syrup[id] && s.filling === id) s.filling = Object.keys(FILLINGS).find(x => s.syrup[x]) ?? null;
  s.gold += gold;
  return gold;
}

// ---- moulds, mixers and things -----------------------------------------------------------

/** A mould fetches a quarter of what it cost, as recorded. */
export const mouldBack = id => Math.max(250, round(C.design(id).cost / 4, 10));
export const mouldInUse = (s, id) => s.trio.includes(id);
export function sellMould(s, id) {
  if (!(id in s.designs) || mouldInUse(s, id) || s.phase !== 'morning') return 0;
  delete s.designs[id];
  s.gold += mouldBack(id);
  return mouldBack(id);
}

export const mixerPrice = (s, id) => round(C.mixer(id).cost * C.cut(s, 'sundries'), 100);
export function mixerSnag(s, id) {
  const m = C.mixer(id);
  return s.mixers.includes(id) ? 'yours' : C.stage(s, 'sundries') < m.stage ? 'stage' : s.level < m.level ? 'level' : s.gold < mixerPrice(s, id) ? 'gold' : null;
}
/** Buys a mixer and puts it to work. */
export function buyMixer(s, id) {
  if (mixerSnag(s, id) || s.phase !== 'morning' || !C.pay(s, mixerPrice(s, id))) return false;
  s.mixers.push(id);
  s.mixer = id;
  return true;
}
export const useMixer = (s, id) => s.mixers.includes(id) && ((s.mixer = id), true);
export const mixerBack = id => round(C.mixer(id).cost / 4, 10);
export function sellMixer(s, id) {
  if (!s.mixers.includes(id) || s.mixer === id || !mixerBack(id) || s.phase !== 'morning') return 0;
  s.mixers = s.mixers.filter(x => x !== id);
  s.gold += mixerBack(id);
  return mixerBack(id);
}

/** Otto gives 250 gold for a gift box nobody has opened, as recorded, and half for what is in your apron. */
export const BOX = 250;
export function sellBox(s) {
  if (s.gifts < 1 || s.phase !== 'morning') return 0;
  s.gifts--;
  s.gold += BOX;
  return BOX;
}
export const itemBack = (s, id) => round(C.itemPrice(s, id) / 2, 10);
export function sellItem(s, i) {
  const id = s.pocket[i];
  if (!(id in ITEMS) || s.phase !== 'morning') return 0;
  const gold = itemBack(s, id);
  s.pocket.splice(i, 1);
  s.gold += gold;
  return gold;
}

// ---- the flea market at night ------------------------------------------------------------

/** What Captain Brine gives for one chocolate the shop couldn't sell: a quarter of its price. */
export const leftoverBack = (s, c) => round((c.recipe?.price ?? C.priceNow(s)) * (c.gold ? RULES.goldBonus : 1) / 4, 5);
/** The chocolates that won't keep until morning. */
export const spare = s => Object.fromEntries(TYPES.map(t => [t, [...s.leftovers[t]].sort((a, b) => !!b.gold - !!a.gold).slice(C.keeps(s))]));
/** What can still be done with those tonight: 'sell' them to the Captain, 'give' them to a neighbour who'd be glad of one, or nothing yet. */
export function outlets(s) {
  const open = id => PLACES.some(p => p.id === id && p.from <= s.day);
  const glad = g => !s.visited.includes(g.id) && C.friendship(s, g.id) < 5 && (g.place ? open(g.place) : g.from <= s.day);
  return [open('bazaar') && 'sell', s.day >= visitsFrom && GUESTS.some(glad) && 'give'].filter(Boolean);
}
/**
 * What is left over, in piles that hold only one thing: the same type from the same mould, and never a golden one with
 * a plain one. `lost` are those of a pile that won't keep until morning.
 */
export function piles(s) {
  const out = new Map(), lost = new Set(Object.values(spare(s)).flat());
  for (const type of TYPES) for (const gold of [false, true]) for (const c of s.leftovers[type].filter(x => !!x.gold === gold)) {
    const design = c.recipe?.design ?? s.design, key = [type, gold ? 'gold' : 'plain', design, leftoverBack(s, c), c.bare ? 'bare' : ''].join('-');
    if (!out.has(key)) out.set(key, { key, type, gold, design, list: [], lost: [] });
    out.get(key).list.push(c);
    if (lost.has(c)) out.get(key).lost.push(c);
  }
  return [...out.values()];
}
/** Sells these chocolates to the Captain. */
export function sellChocolates(s, list) {
  const go = TYPES.flatMap(t => s.leftovers[t]).filter(c => list.includes(c));
  if (s.phase !== 'evening' || !go.length) return null;
  const gold = go.reduce((sum, c) => sum + leftoverBack(s, c), 0);
  for (const t of TYPES) s.leftovers[t] = s.leftovers[t].filter(c => !go.includes(c));
  s.gold += gold;
  return { n: go.length, gold };
}
/** One of a type, a plain one before a golden one, or all that won't keep. */
export const sellLeftovers = (s, type, all = false) => sellChocolates(s, all ? spare(s)[type] : [...s.leftovers[type]].sort((a, b) => !!a.gold - !!b.gold).slice(0, 1));

// ---- pips --------------------------------------------------------------------------------

export const pipBack = p => worth(p);
export function sellPip(s, id) {
  const p = s.pips.find(x => x.id === id);
  if (!p || s.team.includes(id) || s.pips.length <= 3 || s.phase !== 'morning') return 0;
  s.pips = s.pips.filter(x => x !== p);
  s.gold += worth(p);
  return worth(p);
}
/** Eggs the Nursery sells by the piece. Better ones take stars. */
export const SEEDS = [['plain', 0], ['fine', 1], ['golden', 5]];
export const seedPrice = (s, grade) => { const size = C.seedSize(s); return round(2 * worth({ speed: 2 * size, care: 0.63 * size }) * GRADES[grade].gain ** 4 * C.cut(s, 'nursery'), 100); };
/** The level of the pip that comes out of one of those. */
export const seedLevel = (s, grade) => Math.max(1, C.seedSize(s) + GRADES[grade].level);
export function buySeed(s, grade) {
  const [, stars] = SEEDS.find(x => x[0] === grade) ?? [0, 9];
  if (C.stage(s, 'nursery') < stars || s.phase !== 'morning' || !C.roomForPip(s) || !C.pay(s, seedPrice(s, grade))) return false;
  C.sow(s, grade, 300 + s.seeds.length);
  return true;
}
/** A pip that has laid an egg waits for it to hatch before it pairs again. */
export const busy = (s, p) => Math.max(0, (p.rest ?? 0) - s.day);
export const mateCost = (s, a, b) => round(matePrice(a, b) * C.cut(s, 'nursery'), 10);
export const chances = (s, a, b) => odds(a, b, C.stage(s, 'nursery') >= 5 ? 8 : 0);
/** Pairs two pips in the evening. Returns the egg, or null. */
export function mate(s, idA, idB) {
  const a = s.pips.find(p => p.id === idA), b = s.pips.find(p => p.id === idB);
  if (!a || !b || a === b || s.phase !== 'evening' || busy(s, a) || busy(s, b) || !C.roomForPip(s) || !C.pay(s, mateCost(s, a, b))) return null;
  const rnd = C.rng(s, 50 + 7 * a.id + 13 * b.id), grade = gradeOf(chances(s, a, b), rnd()), day = s.day + C.sprout(s);
  a.rest = b.rest = day;
  const seed = { day, grade, cost: matePrice(a, b), pip: { ...cross(a, b, grade, rnd), hue: grade === 'golden' ? 'honey' : rnd() < 0.5 ? a.hue : b.hue } };
  s.seeds.push(seed);
  s.paired = (s.paired ?? 0) + 1;
  return seed;
}
/** What the Nursery gives for an egg that hasn't hatched yet. */
export const seedBack = seed => round((seed.cost ?? 4500) * GRADES[seed.grade].worth, 10);
export function sellSeed(s, i) {
  const seed = s.seeds[i];
  if (!seed || s.phase !== 'morning') return 0;
  s.seeds.splice(i, 1);
  s.gold += seedBack(seed);
  return seedBack(seed);
}

// ---- the clock tower ---------------------------------------------------------------------

/** Four tickets, all of them backwards. The recordings only show the first one's price. */
export const TICKETS = [
  { id: 'day', name: 'Replay today', tag: '1 day', cost: 5000, stars: 0, back: 1, text: 'Play today again. All you sold, bought and earned since this morning is undone.' },
  { id: 'three', name: 'Replay 3 days', tag: '3 days', cost: 12000, stars: 1, back: 3, text: 'Play the last 3 days again. All you sold, bought and earned in them is undone.' },
  { id: 'week', name: 'Replay a week', tag: '7 days', cost: 25000, stars: 3, back: 7, text: 'Play the last 7 days again. All you sold, bought and earned in them is undone.' },
  { id: 'month', name: 'Replay the month', tag: 'Month', cost: 100000, stars: 5, back: null, text: 'Play this month again. All you sold, bought and earned in it is undone.' },
];
/** The morning a ticket leads to. The shortest one leads to this morning, before you opened. */
export function ticket(s, id) {
  const t = TICKETS.find(x => x.id === id), day = t.back ? s.day - t.back + 1 : s.day - dateOf(s.day).date + 1;
  const fee = round(t.cost * C.cut(s, 'clock'), 10);
  const snag = s.phase !== 'evening' ? 'day' : C.stage(s, 'clock') < t.stars ? 'stage' : !s.snaps.some(x => x.day === day) ? 'none' : s.gold < fee ? 'gold' : null;
  return { ...t, day, fee, snag };
}
export function ride(s, id) {
  const { day, fee, snag } = ticket(s, id);
  return snag ? null : C.goBack(s, day, fee);
}
/** The shop as a ticket would leave it: that morning's, less the price. Null if that morning isn't kept. */
export function landing(s, id) {
  const { day, fee } = ticket(s, id);
  return C.goBack({ ...s, gold: Math.max(s.gold, fee) }, day, fee);
}

// ---- goals -------------------------------------------------------------------------------

const learnedAll = s => DESIGNS.filter(d => s.designs[d.id] === true).length;
const starred = (s, n) => C.KEPT.filter(id => C.stage(s, id) >= n).length;
const friends = (s, n) => Object.keys(s.love).filter(id => C.friendship(s, id) >= n).length;
const best = s => Math.max(...s.pips.map(p => p.level));
/** Long goals, a row of them for each side of the shop. Only the first open one of a row is in the quest book. */
const ROWS = [
  { name: 'A name on the lane', text: n => `Reach level ${n}.`, have: s => s.level, steps: Array.from({ length: 40 }, (_, i) => [5 * i + 5, i < 3 ? 10 : 20]), from: 1 },
  { name: 'Good neighbours', text: () => `Give Odds & Ends its first star. You do that by investing ${STAGES[0].toLocaleString('en')} gold there in the evening.`, have: s => C.stage(s, 'sundries'), steps: [[1, 10]], from: 12 },
  { name: 'Good neighbours', text: n => `Give ${n < 7 ? n : 'all 7'} shops their first star, by investing in them in the evening.`, have: s => starred(s, 1), steps: [[3, 15], [7, 40]], from: 16 },
  { name: 'The lane in bloom', text: n => `Give ${n === 1 ? 'a shop' : n < 7 ? `${n} shops` : 'all 7 shops'} all 5 stars, by investing in ${n === 1 ? 'it' : 'them'} in the evening.`, have: s => starred(s, 5), steps: [[1, 50], [3, 100], [7, 300]], from: 30 },
  { name: 'A full mould rack', text: n => `Learn ${n < DESIGNS.length ? `${n} moulds` : 'every mould there is'}. You buy and learn them at the Atelier.`, have: learnedAll, steps: [[3, 10], [6, 15], [9, 20], [12, 30], [15, 40], [DESIGNS.length, 100]], from: 12 },
  { name: 'A drawing of your own', text: n => n === 1 ? 'Draw a chocolate of your own at the Atelier, in the evening.' : `Draw ${n} chocolates of your own, all in all. Every one counts, even if you’ve sold it.`, have: s => Math.max(s.drawn ?? 0, s.works.length), steps: [[1, 25], [3, 25], [6, 30], [10, 40], [15, 50], [25, 75], [50, 100]], from: 13 },
  { name: 'Better pips', text: n => n === 1 ? 'Pair two of your pips at the Nursery, in the evening. They lay an egg, and a new pip hatches from it.' : `Pair your pips ${n} times, all in all.`, have: s => s.paired ?? 0, steps: [[1, 10], [5, 15], [15, 25], [30, 40], [60, 60], [100, 100]], from: 9 },
  { name: 'Better pips', text: n => `Have a pip of level ${n} or more. ${n > 40 ? 'The Nursery doesn’t sell any that good. You have to hatch it from an egg.' : 'Buy one, or hatch one from an egg.'}`, have: best, steps: [[10, 15], [20, 25], [30, 40], [40, 80], [50, 80], [60, 100]], from: 12 },
  { name: 'Friends on the lane', text: n => `Get 3 friendship hearts with ${n === 1 ? 'a neighbour' : `${n} neighbours`}, by giving presents in the evening.`, have: s => friends(s, 3), steps: [[1, 10], [4, 20], [8, 40]], from: 10 },
  // A row is known by its place in this list, so a new one goes at the end.
  { name: 'Friends on the lane', text: n => `Get all 5 friendship hearts with ${n === 1 ? 'a neighbour' : n < 10 ? `${n} neighbours` : 'all 10 neighbours'}.`, have: s => friends(s, 5), steps: [[1, 20], [5, 40], [10, 100]], from: 20 },
  { name: 'Known for miles', text: n => `Sell ${n.toLocaleString('en')} chocolates, all in all.`, have: s => s.history.reduce((n, d) => n + (d.sold ?? 0), 0), steps: [500, 1000, 2000, 3500, ...Array.from({ length: 40 }, (_, i) => 5000 + 2500 * i)].map((n, i) => [n, i < 3 ? 10 : 20]), from: 20 },
];
const key = (row, n) => `${ROWS.indexOf(row)}-${n}`;
/** The goals in the book right now. */
export const goals = s => ROWS.filter(r => s.day >= r.from).flatMap(row => {
  const step = row.steps.find(([n]) => !s.goals.includes(key(row, n)));
  return step ? [{ key: key(row, step[0]), name: row.name, text: row.text(step[0]), stars: step[1], n: step[0], have: Math.min(step[0], row.have(s)) }] : [];
});
/** Pays for every goal that has been met, and returns them. */
export function claim(s) {
  const met = [];
  for (let found = true; found;) {
    found = false;
    for (const g of goals(s)) if (g.have >= g.n) { const before = s.stars; s.goals.push(g.key); C.gainStars(s, g.stars); met.push({ ...g, got: s.stars - before }); found = true; }
  }
  return met;
}

// ---- records -----------------------------------------------------------------------------

/** The best this shop has done, from its sales book. */
export function records(s) {
  const top = k => s.history.reduce((a, d) => (d[k] ?? 0) > (a?.[k] ?? 0) ? d : a, null);
  let run = 0, streak = 0;
  for (const d of s.history) { run = d.rank === 'S' ? run + 1 : 0; streak = Math.max(streak, run); }
  const sum = k => s.history.reduce((n, d) => n + (d[k] ?? 0), 0);
  return { sales: top('sales'), percent: top('percent'), sold: top('sold'), golden: top('golden'), streak, days: s.history.length, total: sum('sales'), chocolates: sum('sold'), stars: sum('stars'), rent: sum('rent') };
}
export { GRADES, SPROUT, MIXERS, INGREDIENTS };
