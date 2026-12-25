import { copper, atelierFrom } from './edition.js';

// Everything between shop days: money, levels, stock, designs, pips, neighbours and the calendar.
// The state is one plain object, so it can be saved as JSON. No drawing in here.

import { TYPES, RULES, random, dayLength } from './engine.js';
import { GUESTS, DESIGNS, FILLINGS, EXTRAS, INGREDIENTS, PACK, DELIVERY, UPGRADES, MIXERS, SHARES, STAGES, PLACES, ITEMS, STORY, HEADLINES, BLOOM, DEED, DEED_DAY, RENT, RENT_STEP, APRON_DAY, QUAY_DAY } from './data.js';
import { dateOf, endOf, monthEnd } from './copper/calendar.js';
import { SPROUT, young, atWork, worth, cross, rescale } from './copper/pips.js';
import { fromCells } from './copper/works.js';

export const VERSION = 1;

// ---- curves ------------------------------------------------------------------------------

// Copper's targets start as recorded and reach about 22,000 at level 18. The recordings stop there. From then on
// a target is worth 17 chocolates of that level's mould, and one more for every two levels, so it never runs away.
const earlyTargets = [3300, 3400, 3900, 4300, 4900, 5400, 5900, 6500];
const lateTarget = level => level <= 18 ? 6500 * 1.13 ** (level - 8) : (400 + 50 * level) * (17 + (level - 18) / 2);
export const target = level => copper
  ? earlyTargets[level - 1] ?? Math.round(lateTarget(level) / 100) * 100
  : Math.round(28 * 1.108 ** level) * 100;
/** Experience needed to leave a level. */
export const need = level => (copper && [88, 96, 138, 142, 176, 182, 196][level - 1]) || 60 + 18 * level;
/**
 * Customers a day, before the bell and the sign. The original had 13 from day 8 and about 15 at level 18, so
 * Copper leaves the rest to those two fittings: more than an average player can serve only costs hearts.
 */
export const crowd = level => copper ? 13 : Math.min(22, 10 + Math.floor(level * 0.6));

// A rank, the percentage it takes, and its experience. In Copper a poor day teaches little, so that over the
// months the level, and the target with it, settles where the player can still make it.
const RANKS = copper
  ? [['S', 120, 92], ['A', 100, 75], ['B', 80, 50], ['C', 60, 25], ['D', 0, 0]]
  : [['S', 120, 92], ['A', 100, 78], ['B', 80, 60], ['C', 60, 42], ['D', 0, 25]];
export const rankOf = percent => { const [name, , exp] = RANKS.find(r => percent >= r[1]); return { name, exp }; };

export const design = id => DESIGNS.find(d => d.id === id);
export const guest = id => GUESTS.find(g => g.id === id);
export const upgrade = id => UPGRADES.find(u => u.id === id);
export const mixer = id => MIXERS.find(m => m.id === id);
/** The first mould you don't have that passes the test. The Tile is a present from Fern, so in the endless game nobody gets ahead of her. */
const firstNew = (s, fits) => DESIGNS.find(x => !(x.id in s.designs) && fits(x) && !(copper && x.id === 'tile' && s.day < atelierFrom));

const empty = () => ({ white: [], milk: [], dark: [] });
const HUES = ['terracotta', 'honey', 'plum', 'rose', 'sky', 'moss'];
const PIP_NAMES = ['Bean', 'Nutmeg', 'Clove', 'Toffee', 'Fudge', 'Truffle', 'Biscuit', 'Wafer', 'Nougat', 'Sorrel', 'Pudding', 'Cinder', 'Maple', 'Figgy', 'Custard', 'Brindle', 'Pretzel', 'Quince', 'Tansy', 'Cobnut'];

// ---- starting out ------------------------------------------------------------------------

export function newGame(seed = Date.now() % 1e9) {
  const s = {
    v: VERSION, seed, day: 1, phase: 'morning', level: 1, exp: 0, gold: 0, stars: 0, hearts: RULES.hearts,
    stock: { cream: 0, cocoa: 0, sugar: 0 }, syrup: Object.fromEntries(Object.keys(EXTRAS).map(id => [id, 0])), filling: null,
    shelf: empty(), leftovers: empty(), visited: [], designs: { button: true }, design: 'button', own: null,
    gear: {}, invest: {}, pocket: [], seen: {}, cargo: null, bloom: null, love: {}, met: {}, gifts: 0,
    pips: ['Bean', 'Nutmeg', 'Clove'].map((name, i) => ({ id: i + 1, name, hue: HUES[i], speed: 2, care: 1, ...(copper && { level: 1, pair: 10 }) })),
    team: [1, 2, 3], seeds: [], nextPip: 4, market: [], news: null, quest: null, questDone: false,
    history: [], ...(copper ? { rentDay: monthEnd(1), ...ENDLESS() } : { deed: null, deedDay: DEED_DAY }), before: null,
  };
  return dawn(s);
}
/** The endless game: the mould at each place, the mixers, the gold put into each shop, mornings to go back to, goals met, designs of your own. */
const ENDLESS = () => ({ trio: ['button', 'button', 'button'], mixer: 'plain', mixers: ['plain'], fund: {}, snaps: [], goals: [], name: 'Hazel', picked: [], born: [], works: [], draft: null });

export const rng = (s, salt) => random((s.seed ^ Math.imul(s.day, 7919) ^ Math.imul(salt, 104729)) >>> 0);

/** Sets up a morning: the paper, the quest, the critic's taste, the Nursery's stock. */
function dawn(s) {
  const rnd = rng(s, 1), any = list => list[Math.floor(rnd() * list.length)];
  s.phase = 'morning';
  s.visited = [];
  if (copper) Object.assign(s, { picked: [], born: [] });
  s.critic = any(TYPES);
  const story = STORY[s.day];
  if (s.deed && s.deed === s.day - 1 && !s.bloom) s.news = { ...BLOOM };
  else if (story) s.news = { head: story.head, text: story.text };
  else { const [head, text] = HEADLINES[(s.day * 5 + s.seed) % HEADLINES.length]; s.news = { head, text }; }
  s.quest = story ? { ...story.quest } : dailyQuest(s, rnd);
  s.questDone = false;
  if (s.day >= 9 && (s.market.length === 0 || s.day % 3 === 0)) s.market = copper
    ? [1, 0.7, 0.4, 0.9].slice(0, stage(s, 'nursery') >= 1 ? 4 : 3).map(k => newPip(s, rnd, Math.max(1, Math.round(Math.min(40, s.level) * k))))
    : [0, 1].map(i => newPip(s, rnd, 1 + Math.floor(s.level / 4) + i));
  for (const seed of s.seeds.filter(x => x.day <= s.day)) {
    const pip = { ...newPip(s, rnd, copper ? 1 : 0), ...seed.pip };
    s.pips.push(pip);
    if (copper) s.born.push(pip.id);
    else s.news.text += ` ${seed.golden ? 'Your golden seed' : 'Your seed'} has sprouted: say hello to ${pip.name}.`;
  }
  s.seeds = s.seeds.filter(x => x.day > s.day);
  if (s.day === atelierFrom) s.designs.tile ??= false;                       // Fern's spare mould
  if (s.day >= QUAY_DAY && s.cargo?.tide !== tide(s)) s.cargo = { tide: tide(s), list: newCargo(s, rng(s, 7)) };
  if (copper) for (const [place, what] of [['dairy', 'cream'], ['glasshouse', 'cocoa'], ['pantry', 'sugar']]) s.stock[what] += doorstep(s, place);
  if (shares(s, 'dairy') >= 3) s.stock.cream += 12;
  if (shares(s, 'glasshouse') >= 3) s.stock.cocoa += 12;
  return s;
}

function dailyQuest(s, rnd) {
  const n = crowdToday(s), list = [
    { kind: 'percent', n: 140 }, { kind: 'cool', n: Math.round(n * 0.8) }, { kind: 'golden', n: 2 + Math.floor(rnd() * 2) },
    { kind: 'type', type: TYPES[Math.floor(rnd() * 3)], n: Math.round(n * 0.4) }, { kind: 'stars', n: 3 },
    { kind: 'nobad', n: 10 }, { kind: 'thrift', n: 4 }, { kind: 'sold', n: Math.round(n * 1.15) },
  ];
  const q = list[Math.floor(rnd() * list.length)];
  return { ...q, ...(rnd() < 0.6 ? { gold: Math.round(target(s.level) * 0.03) * 10 } : { stars: 3 + Math.floor(rnd() * 3) }), exp: 15 };
}

export function questText(q) {
  const s = n => n === 1 ? '' : 's';
  switch (q?.kind) {
    case 'percent': return q.n === 100 ? 'Reach today’s sales target.' : `Reach ${q.n}% of today’s target.`;
    case 'cool': return copper ? `Get ${q.n} Cool ratings, by serving quickly.` : `Earn ${q.n} Cool ratings.`;
    case 'golden': return q.n === 1 ? 'Make a golden chocolate.' : `Make ${q.n} golden chocolates.`;
    case 'type': return `Sell ${q.n} ${q.type} chocolate${s(q.n)}.`;
    case 'stars': return `Catch ${q.n} star${s(q.n)}.`;
    case 'nobad': return copper ? `Serve ${q.n} customers without a single Bad rating.` : `Serve ${q.n} people without a single Bad.`;
    case 'thrift': return `End the day with no more than ${q.n} unsold chocolates.`;
    case 'sold': return `Sell ${q.n} chocolates.`;
    case 'guest': return copper ? `Get a Cool rating from ${guest(q.who).name}, by serving quickly.` : `Get a Cool from ${guest(q.who).name}.`;
    case 'stock': return `Buy at least ${q.n} each of cream, cocoa and sugar.`;
    case 'learn': return copper ? 'Learn a new mould at the Atelier.' : 'Learn a new design at the Atelier.';
    case 'share': return copper ? 'Invest in a shop until it gets another star.' : 'Buy a share in any shop on the lane.';
    case 'cargo': return copper ? 'Buy something at the Flea market.' : 'Buy something off the boat at the Quay.';
    default: return '';
  }
}

export const rewardText = q => [q.gold && `${q.gold.toLocaleString('en')} gold`, q.stars && `${q.stars} stars`, q.exp && `${q.exp} experience`].filter(Boolean).join(', ');

/** Copper Kettle: your jar holds a thousand stars, as in the original. */
export const STAR_CAP = copper ? 1000 : Infinity;
export const gainStars = (s, n) => { s.stars = Math.max(s.stars, Math.min(STAR_CAP, s.stars + n)); };
export function finishQuest(s) {
  if (s.questDone || !s.quest) return null;
  s.questDone = true;
  s.gold += s.quest.gold ?? 0;
  gainStars(s, s.quest.stars ?? 0);
  return { ...s.quest, levels: gainExp(s, s.quest.exp ?? 0) };
}

export function gainExp(s, exp) {
  const gained = [];
  s.exp += exp;
  while (s.exp >= need(s.level)) { s.exp -= need(s.level); s.level++; gained.push(s.level); }
  return gained;
}

// ---- the shop day ------------------------------------------------------------------------

/** How many steps of a line of fittings you own, and how many shares in a shop. */
export const step = (s, id) => s.gear[id] ?? 0;
export const has = (s, id) => step(s, id) > 0;
export const shares = (s, place) => s.invest[place] ?? 0;
/** Copper Kettle: how many of its five stars a shop has, and what they do to its prices. */
export const stage = (s, place) => STAGES.filter(sum => (s.fund?.[place] ?? 0) >= sum).length;
export const cut = (s, place) => 1 - 0.05 * stage(s, place);
/** What a grower leaves on your step in the morning. */
const doorstep = (s, place) => place === 'pantry' ? (stage(s, place) >= 5 ? 30 : 0) : [0, 0, 0, 12, 12, 30][stage(s, place)];
export const guestsToday = s => GUESTS.filter(g => g.from <= s.day);
const favourite = (s, g) => g.taste === 'daily' ? s.critic : g.taste;
/** Copper Kettle: until the thirteenth day everybody eats anything. */
export const picky = s => !copper || s.day > 12;
export const tasteOf = (s, g) => picky(s) ? favourite(s, g) : null;
export const friendship = (s, id) => Math.min(5, Math.floor((s.love[id] ?? 0) / 2));
const visitors = s => copper && s.day <= 12 ? (s.day === 1 ? 10 : s.day < 8 ? 12 : 13) : crowd(s.level);
export const crowdToday = s => visitors(s) + (has(s, 'bell') ? 1 : 0) + (has(s, 'sign') ? 2 : 0);
export const mould = (s, id) => id === 'own' ? s.own : design(id) ?? s.works?.find(w => w.id === id);
/** The mould at each of the three places at the machine. In Classic they all share one. */
export const moulds = s => copper ? s.trio : [s.design, s.design, s.design];
/** The price of a plain chocolate. Copper Kettle: of the dearest of the three. */
export const priceNow = s => Math.max(...moulds(s).map(id => sellsFor(s, mould(s, id).price)));
export const learned = (s, id) => id === 'own' ? !!s.own : s.designs[id] === true || !!s.works?.some(w => w.id === id);

export function recipe(s, id) {
  const d = mould(s, id);
  return { design: id, price: sellsFor(s, d.price), ...(d.cells && { own: [...d.cells] }), ...(d.art && { own: d.art, extras: extrasOf(d.art) }) };
}
/** What goes on a chocolate of this design: its own syrup, or else the filling of the day, and its topping. */
export const extrasOf = art => [art.syrup ?? 'filling', art.topping].filter(Boolean);
/** The syrups and toppings that should go on today's chocolates, the filling of the day included, and that have run out. */
export const outOf = s => [...new Set(s.trio.flatMap(id => extrasOf(mould(s, id).art ?? {})).map(id => id === 'filling' ? s.filling : id))].filter(id => id && !s.syrup[id]);
/** What one plain chocolate sells for today. Three shares, or five stars, in the Atelier add a twentieth. */
export const sellsFor = (s, base) => shares(s, 'atelier') >= 3 || stage(s, 'atelier') >= 5 ? Math.round(base * 1.05 / 10) * 10 : base;
export const trayRoom = s => RULES.shelf + 2 * step(s, 'counter');
export const pocketRoom = s => has(s, 'pocket') ? 3 : 1;
/** How many of the things customers brought are still there the next day. */
export const pocketKeeps = s => copper && !has(s, 'pocket') ? 0 : pocketRoom(s);
const WAVES = [RULES.waveSizes, [9, 18, 23, 17, 7, 2], [4, 13, 23, 22, 11, 3]];   // 2.6, 3.0 and 3.4 blocks at a time
/** Somebody else pays for the stock on the first days, and nothing can run out. */
export const freeStock = s => s.day <= (copper ? 5 : 3);

export function dayConfig(s) {
  const free = freeStock(s), team = s.team.map(id => s.pips.find(p => p.id === id)).filter(Boolean), knack = copper && stage(s, 'sundries') >= 5;
  const machine = copper ? mixer(s.mixer) : null, faster = has(s, 'motor') ? 1 : 0;
  const larder = Object.fromEntries(Object.entries(EXTRAS).map(([id, x]) => [id, { left: s.syrup[id], add: x.add, color: x.color }]));
  return {
    level: s.level, seed: (s.seed ^ Math.imul(s.day, 2654435761)) >>> 0, length: dayLength(s.level) + [0, 0, 5, 10][shares(s, 'clock')] + (stage(s, 'clock') >= 5 ? 10 : 0),
    goldEnabled: !copper || s.day >= 3, price: priceNow(s), customers: crowdToday(s), hearts: s.hearts,
    guests: guestsToday(s).map(g => ({
      id: g.id, patience: g.patience, taste: tasteOf(s, g), two: g.two ?? 1,
      weight: (g.weight ?? 1) * (g.from === s.day ? 2 : 1) * (1 + 0.08 * friendship(s, g.id)),
      tip: (g.tip ?? 0) + 0.04 * friendship(s, g.id),
    })),
    ...(copper && s.quest?.kind === 'guest' && { must: s.quest.who }),
    pips: team.map((p, i) => copper
      ? { ...atWork(p), speed: Math.min(8, atWork(p).speed + faster), recipe: recipe(s, s.trio[i]) }
      : { speed: Math.min(8, p.speed), care: p.care }),
    tankSize: RULES.tank + 6 * step(s, 'kettle'), tanks: has(s, 'twin') ? 2 : 1, shelfSize: trayRoom(s), drain: has(s, 'drain'),
    patience: 1 + 0.15 * step(s, 'bench'), coinLife: (has(s, 'till') ? 2 : 1) * (knack ? 1.25 : 1), startItems: s.pocket.slice(0, pocketRoom(s)),
    waveSizes: WAVES[step(s, 'press')], ...(copper && { starLife: RULES.starLife, ...machine.cfg }), ...(knack && { starLife: 1.5 * (machine.cfg.starLife ?? RULES.starLife) }),
    stock: free ? {} : { ...s.stock }, shelf: structuredClone(s.shelf),
    larder, filling: s.filling && s.syrup[s.filling] > 0 ? larder[s.filling] : null,
    ...(copper
      // Six stars a day, most of them hard to reach. Three items on day 3, then about one a day.
      ? { stars: s.day < 4 ? 0 : 6 + (machine.stars ?? 0), itemChance: s.day === 3 ? 0.34 : 0.08, itemKinds: ['watch', 'ribbon', 'hat', 'mints'].slice(0, s.day < 5 ? 3 : 4) }
      : { stars: s.day < 6 ? 0 : 3 + (s.day % 3 === 0 ? 1 : 0), itemKinds: ['watch', 'mints', 'ribbon', 'hat'].slice(0, s.day < 4 ? 3 : 4) }),
    items: s.day < 3 ? 0 : 3,
    gifts: s.day < (copper ? 6 : 8) ? 0 : 0.23, twos: s.day < (copper ? 13 : 9) ? 0 : Math.min(0.45, 0.1 + 0.02 * s.level),
  };
}

/** Before opening. Returns the finished quest, if having the stock was the quest. */
export function openShop(s) {
  if (copper) { keepMorning(s); return s.quest?.kind === 'stock' && Object.values(s.stock).every(n => n >= s.quest.n) ? finishQuest(s) : null; }
  s.before = null;
  const before = JSON.stringify(s);
  const done = s.quest?.kind === 'stock' && Object.values(s.stock).every(n => n >= s.quest.n) ? finishQuest(s) : null;
  s.before = before;
  return done;
}

function questMet(s, d, percent) {
  const q = s.quest, st = d.stats;
  switch (q?.kind) {
    case 'percent': return percent >= q.n;
    case 'cool': return st.cool >= q.n;
    case 'golden': return st.golden >= q.n;
    case 'type': return st.soldType[q.type] >= q.n;
    case 'stars': return st.stars >= q.n;
    case 'nobad': return st.bad === 0 && st.served >= q.n;
    case 'thrift': return st.sold >= 8 && TYPES.reduce((n, t) => n + d.shelf[t].length, 0) + st.wasted <= q.n;
    case 'sold': return st.sold >= q.n;
    case 'guest': return (d.cools ?? []).includes(q.who);
    default: return false;
  }
}

export function deliveryBill(s, delivered) {
  const bill = Object.entries(delivered).reduce((sum, [what, n]) => sum + n * deliveryPrice(s, what), 0);
  return freeStock(s) ? 0 : Math.round(bill / 5) * 5;
}

/** Closing time. Books the day `d` (a finished ShopDay) and returns what the results card shows. */
export function settle(s, d) {
  const goal = target(s.level), percent = Math.floor(100 * d.sales / goal), rank = rankOf(percent);
  const from = { level: s.level, exp: s.exp };
  const bill = deliveryBill(s, d.delivered);
  if (!freeStock(s)) for (const k in s.stock) s.stock[k] = Math.floor(d.stock[k]);
  for (const id in d.cfg.larder) s.syrup[id] = d.cfg.larder[id].left;
  s.gold += d.sales - bill;
  gainStars(s, d.stats.stars);
  s.gifts += d.stats.gifts;
  s.hearts = Math.max(0, d.hearts);
  s.leftovers = structuredClone(d.shelf);
  s.shelf = empty();
  s.pocket = d.items.slice(0, pocketKeeps(s));
  const levels = gainExp(s, rank.exp);
  const quest = questMet(s, d, percent) ? finishQuest(s) : null;
  if (quest) levels.push(...quest.levels);
  const report = {
    day: s.day, target: goal, sales: d.sales, percent, rank: rank.name, exp: rank.exp + (quest?.exp ?? 0), bill, quest,
    from, to: { level: s.level, exp: s.exp }, levels, stats: d.stats, closedBy: d.hearts <= 0 ? 'hearts' : 'time',
  };
  s.history.push({ day: s.day, level: from.level, target: goal, sales: d.sales, percent, rank: rank.name, ...(copper && { bill, sold: d.stats.sold, golden: d.stats.golden, stars: d.stats.stars, quest: s.questDone }) });
  s.phase = 'evening';
  s.night = d.hearts <= 0 ? 'in' : 'out';                  // no walk after losing every heart
  if (copper) s.shut = d.hearts <= 0 ? (s.shut ?? 0) + 1 : 0;        // how many days in a row
  return report;
}

// ---- evening -----------------------------------------------------------------------------

/** A present for a neighbour: this very chocolate or, if none is named, a golden one before a plain one. */
export function giveTo(s, who, type, which = null) {
  const pile = s.leftovers[type] ?? [], at = which ? pile.indexOf(which) : Math.max(0, pile.findIndex(c => c.gold));
  if (!pile[at] || s.visited.includes(who)) return null;
  const choc = pile.splice(at, 1)[0];
  const taste = tasteOf(s, guest(who)), likes = choc.gold || !taste || taste === type;
  const before = friendship(s, who);
  s.love[who] = (s.love[who] ?? 0) + (choc.gold ? 2 : likes ? 1 : 0);
  s.visited.push(who);
  return { likes, golden: !!choc.gold, up: friendship(s, who) > before };
}

/**
 * Unwraps one gift. A third hold nothing but ribbon; a quarter hold gold, and how much goes by the
 * day's target: usually a third of it, sometimes more than half, and now and then all of it.
 */
export function openGift(s) {
  if (s.gifts < 1) return null;
  s.gifts--;
  s.opened = (s.opened ?? 0) + 1;
  const rnd = random((s.seed + s.opened * 65537) >>> 0), r = rnd();
  const found = firstNew(s, x => x.level <= Math.min(22, s.level + 2));     // nobody gives away the dearest ones
  const starry = () => { const n = 3 + Math.floor(rnd() * 4); gainStars(s, n); return { kind: 'stars', n }; };
  if (r < 0.24) {
    const size = rnd(), share = size < 0.1 ? 1 : size < 0.4 ? 0.5 + 0.2 * rnd() : 0.25 + 0.15 * rnd();
    const gold = Math.round(target(s.level) * share / 100) * 100;
    s.gold += gold;
    return { kind: 'gold', n: gold, purse: share === 1 };
  }
  if (r < 0.46) return starry();
  if (r < 0.54) { if (!found) return starry(); s.designs[found.id] = false; return { kind: 'design', id: found.id }; }
  if (r < 0.61 && s.day >= 9 && roomForPip(s)) {
    const golden = rnd() < 0.3;
    if (copper) sow(s, golden ? 'golden' : 'fine', 90 + s.opened); else plant(s, golden ? 4 : 2, golden, 90 + s.opened);
    return { kind: 'seed', golden, days: sprout(s) };
  }
  if (r < 0.68 && s.day >= 14) { const id = Object.keys(FILLINGS)[Math.floor(rnd() * 3)]; s.syrup[id] += 12; return { kind: 'syrup', id, n: 12 }; }
  return { kind: 'nothing' };
}

// ---- the deed (Classic) and the rent (Copper Kettle) ----------------------------------------

export const deedDue = s => !copper && !s.deed && s.day >= s.deedDay;
/** Pays for the deed, or puts it off ten days. */
export function payDeed(s) {
  if (s.gold < DEED) { s.deedDay += 10; return false; }
  s.gold -= DEED;
  s.deed = s.day;
  return true;
}

/** Whether the bank's man is at the door: he comes on the last evening of every month. */
export const rentDue = s => copper && s.day >= s.rentDay;
/** The days of the month that ends on the evening of a rent day. There was none before the first January. */
export const monthOf = (s, end = s.rentDay) => end < 1 ? [] : s.history.filter(d => d.day > end - dateOf(end).days && d.day <= end);
/** What he asks for: 100,000 in January and 10,000 more every month, as recorded. */
export const rentAsked = (s, day = s.rentDay) => RENT + RENT_STEP * dateOf(day).month;
/** He never takes more than a third of what the shop sold, so a slow month has a small rent. */
export const rentNow = s => Math.min(rentAsked(s), Math.round(monthOf(s).reduce((n, d) => n + d.sales, 0) / 300) * 100);
/** Takes the rent out of the till, which may end up below zero. Returns how much was missing. */
export function payRent(s) {
  const rent = rentNow(s), short = Math.max(0, rent - Math.max(0, s.gold)), last = s.history.at(-1);
  s.gold -= rent;
  s.rentDay = monthEnd(s.rentDay + 1);
  if (last) last.rent = rent;                          // for the sales book
  return short;
}

/** How many leftovers of each type keep overnight. */
export const keeps = s => [1, 3, 6][step(s, 'dome')];

/** Night: cream spoils, hearts mend, one of each leftover keeps, and the next morning begins. */
export function overnight(s) {
  const keep = keeps(s), shelf = empty();
  for (const t of TYPES) shelf[t] = [...s.leftovers[t]].sort((a, b) => !!b.gold - !!a.gold).slice(0, keep);
  // Copper: nothing keeps without the ice box, except for the ten nights the Dairy lends one.
  const cold = copper ? has(s, 'icebox') ? Infinity : s.day >= 8 && s.day < 18 ? 50 : 0 : [0, 60, Infinity][step(s, 'icebox')];
  // Copper: one heart a night, as recorded. After losing all three you stay in, and a whole night's rest mends them all.
  const hearts = copper ? Math.min(RULES.hearts, s.hearts + (s.hearts ? 1 : 3)) : RULES.hearts;
  return { shelf, cold, cream: Math.min(cold, s.stock.cream), hearts };
}

export function sleep(s) {
  const next = overnight(s);
  s.shelf = next.shelf;
  s.leftovers = empty();
  s.stock.cream = next.cream;
  s.hearts = next.hearts;
  s.day++;
  return dawn(s);
}

// ---- shopping ----------------------------------------------------------------------------

export const pay = (s, gold) => s.gold >= gold && ((s.gold -= gold), true);
const round = (n, to) => Math.round(n / to) * to;

const GROWER = { cream: 'dairy', cocoa: 'glasshouse', sugar: 'pantry' };
export const packPrice = (s, what) => round(INGREDIENTS[what].pack * (copper ? cut(s, 'pantry') : 1 - 0.2 * Math.min(2, shares(s, GROWER[what]))), 10);
/** What one of something costs when it has to be brought round in the middle of the day. */
export const deliveryPrice = (s, what) => shares(s, 'pantry') >= 3 || stage(s, 'pantry') >= 3 ? packPrice(s, what) / PACK : DELIVERY;
export const buyPack = (s, what, packs = 1) => pay(s, packPrice(s, what) * packs) && ((s.stock[what] += PACK * packs), true);

/** How many packs would bring today's stock up to what a busy day uses. */
export function restock(s) {
  const last = 21 + (copper ? Math.min(15, s.level) : s.level), wanted = { cream: last * 1.5, cocoa: last * 1.5, sugar: last };
  const packs = Object.fromEntries(Object.keys(wanted).map(k => [k, Math.max(0, Math.ceil((wanted[k] - s.stock[k]) / PACK))]));
  return { packs, cost: Object.entries(packs).reduce((sum, [k, n]) => sum + n * packPrice(s, k), 0) };
}
export function buyRestock(s) {
  const { packs, cost } = restock(s);
  if (!cost || !pay(s, cost)) return false;
  for (const k in packs) s.stock[k] += packs[k] * PACK;
  return true;
}
/** Syrup or, in the endless game, a topping. A first syrup is used right away. */
export const syrupPrice = (s, id) => round(EXTRAS[id].pack * cut(s, 'pantry'), 10);
export const buySyrup = (s, id) => pay(s, syrupPrice(s, id)) && ((s.syrup[id] += PACK), FILLINGS[id] && (s.filling ??= id), true);

// The first two pieces of equipment are available before the full catalogue.
export const gearDay = u => copper && u.level === 2 ? 2 : 6;
/** The next step of a line of fittings, or undefined when you have them all. */
export const nextStep = (s, id) => upgrade(id)?.steps[step(s, id)];
export function stepPrice(s, id) {
  return round(nextStep(s, id).cost * (copper ? cut(s, 'sundries') : 1 - 0.1 * shares(s, 'sundries')), 100);
}
export function buyUpgrade(s, id) {
  const next = nextStep(s, id);
  if (copper && next && (s.phase !== 'morning' || s.day < gearDay(next) || stage(s, 'sundries') < (next.stage ?? 0))) return false;
  if (!next || s.level < next.level || !pay(s, stepPrice(s, id))) return false;
  s.gear[id] = step(s, id) + 1;
  return true;
}

/** Copper: what Otto asks for something to put in your apron. It goes by the size of the shop. */
const ITEM_SHARE = { ribbon: 0.1, hat: 0.1, watch: 0.08, mints: 0.06 };
export const itemPrice = (s, id) => round(Math.max(1000, target(s.level) * ITEM_SHARE[id]) * cut(s, 'sundries'), 100);
/** Why it can't be bought right now, or null when it can. There is one of each every morning, or two. */
export const itemSnag = (s, id) => s.picked.filter(x => x === id).length >= (stage(s, 'sundries') >= 3 ? 2 : 1) ? 'gone' : s.pocket.length >= pocketRoom(s) ? 'pocket' : s.gold < itemPrice(s, id) ? 'gold' : null;
export function buyItem(s, id) {
  if (!copper || s.day < APRON_DAY || s.phase !== 'morning' || !(id in ITEMS) || itemSnag(s, id) || !pay(s, itemPrice(s, id))) return false;
  s.pocket.push(id);
  s.picked.push(id);
  return true;
}

// ---- shares ------------------------------------------------------------------------------

export const KEPT = PLACES.filter(p => p.keeper && p.id !== 'bazaar' && p.id !== 'shop').map(p => p.id);           // every shop but your own
/** Whether a shop is looking for partners yet: it has to be open, and the idea has to have gone round. */
export function sharesOpen(s, place) {
  return KEPT.includes(place) && s.day >= Math.max(PLACES.find(p => p.id === place).from, SHARES.from[place] ?? SHARES.fromElse);
}
export const sharePrice = (s, place) => SHARES.cost[shares(s, place)];
export const sharesHeld = s => KEPT.reduce((n, id) => n + shares(s, id), 0);
export const sharesInAll = KEPT.length * SHARES.cost.length;
/** Buys the next share. Returns what happened besides: a finished quest, the lane in bloom. */
export function invest(s, place) {
  const cost = sharePrice(s, place);
  if (cost === undefined || !sharesOpen(s, place) || !pay(s, cost)) return null;
  s.invest[place] = shares(s, place) + 1;
  const bloom = !s.bloom && sharesHeld(s) === sharesInAll;
  if (bloom) s.bloom = s.day;
  const quest = s.quest?.kind === 'share' ? finishQuest(s) : null;
  return { bloom, quest };
}

export const mouldPrice = (s, id) => round(design(id).cost * (copper ? cut(s, 'atelier') : shares(s, 'atelier') >= 1 ? 0.8 : 1), 100);
export function buyDesign(s, id) {
  const d = design(id);
  if (id in s.designs || s.level < d.level || !pay(s, mouldPrice(s, id))) return false;
  s.designs[id] = false;
  return true;
}
/** Learning costs gold per try, or stars and no trying. */
export const lessonPrice = (s, id) => design(id).level * (copper ? 1000 : 750) * (shares(s, 'atelier') >= 2 || stage(s, 'atelier') >= 1 ? 0.5 : 1);
export const lessonStars = id => design(id).level * 2;
export const payLesson = (s, id) => s.designs[id] === false && pay(s, lessonPrice(s, id));
export function learn(s, id, withStars = false) {
  if (s.designs[id] !== false) return null;
  if (withStars) { if (s.stars < lessonStars(id)) return null; s.stars -= lessonStars(id); }
  s.designs[id] = true;
  if (copper || priceNow(s) < sellsFor(s, design(id).price)) chooseDesign(s, id);
  return { quest: s.quest?.kind === 'learn' ? finishQuest(s) : null };
}
/** What a chocolate of this mould brings in with everything that goes on it: its own syrup, or else the filling of the day, and its topping. */
const dressed = (s, id) => { const d = mould(s, id); return d.price * (1 + extrasOf(d.art ?? {}).reduce((n, x) => n + (EXTRAS[x === 'filling' ? s.filling : x]?.add ?? 0), 0)); };
/** Copper Kettle: puts a mould at one place, or, without a place, wherever the chocolate sells for less now. */
export function chooseDesign(s, id, place) {
  if (!learned(s, id)) return false;
  if (copper) {
    s.trio = s.trio.map((now, i) => (place === undefined ? dressed(s, id) > dressed(s, now) : place === i) ? id : now);
    s.design = s.trio[0];
  } else s.design = id;
  return true;
}

/** What Fern thinks of a 12 by 12 drawing: 0 is empty, 1 to 6 are colours. Returns 1 to 5. */
export function judge(cells) {
  const at = (x, y) => x < 0 || y < 0 || x > 11 || y > 11 ? 0 : cells[y * 12 + x];
  const filled = cells.filter(Boolean).length, colours = new Set(cells.filter(Boolean)).size;
  if (filled < 12) return 1;
  let mirror = 0, changes = 0;
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
    if (x < 6 && at(x, y) === at(11 - x, y) && at(x, y)) mirror++;
    if (at(x, y) && at(x + 1, y) && at(x, y) !== at(x + 1, y)) changes++;
    if (at(x, y) && at(x, y + 1) && at(x, y) !== at(x, y + 1)) changes++;
  }
  const shape = Math.min(1, filled / 60) * (filled > 138 ? 0.6 : 1), detail = Math.min(1, changes / 45);
  const order = Math.min(1, 2 * mirror / filled), variety = Math.min(1, (colours - 1) / 3);
  return Math.max(1, Math.min(5, Math.round(1 + 4 * (0.3 * shape + 0.3 * detail + 0.15 * order + 0.25 * variety))));
}
export const starsToDraw = s => copper ? stage(s, 'atelier') >= 3 ? 75 : 100 : 10;      // 100 is what the original asks
/** Copper: a drawing is priced from the best mould you have learned and, once you know them all, from your level. */
function drawingBase(s) {
  const best = DESIGNS.findLast(d => s.designs[d.id] === true);
  return best === DESIGNS.at(-1) ? Math.max(best.price, 400 + 50 * s.level) : best.price;
}
/** What a drawing with this many marks, 1 to 5, would sell for. */
export const ownPrice = (s, marks) => Math.round((copper ? drawingBase(s) * (0.85 + 0.08 * marks) : (350 + 45 * s.level) * (0.8 + 0.07 * marks)) / 10) * 10;
export function mouldOwn(s, cells, name) {
  if (s.stars < starsToDraw(s)) return null;
  s.stars -= starsToDraw(s);
  const marks = judge(cells);
  s.own = { cells: [...cells], name: String(name || 'My chocolate').slice(0, 18), marks, price: ownPrice(s, marks) };
  return s.own;
}

// ---- pips --------------------------------------------------------------------------------

/** `points` to share out between speed and care or, in Copper Kettle, the level. */
function newPip(s, rnd, points) {
  const id = s.nextPip++, taken = new Set([...s.pips, ...s.market].map(p => p.name)), names = PIP_NAMES.filter(n => !taken.has(n));
  if (copper) return { id, name: names[(id * 7 + s.seed) % names.length] ?? `Pip ${id}`, hue: HUES[Math.floor(rnd() * HUES.length)], ...young(points, rnd) };
  let speed = 2, care = 1;
  for (let i = 0; i < points; i++) if (rnd() < 0.5) speed++; else care++;
  return { id, name: names[(id * 7 + s.seed) % names.length] ?? `Pip ${id}`, hue: HUES[Math.floor(rnd() * HUES.length)], speed: Math.min(8, speed), care: Math.min(8, care) };
}
const nurseryRate = s => shares(s, 'nursery') >= 1 ? 0.8 : 1;
/** Copper Kettle: the Nursery gives back a quarter of what a pip costs, like the Atelier with moulds. */
export const pipPrice = (s, p) => copper ? round(4 * worth(p) * cut(s, 'nursery'), 100) : 2000 * (p.speed + p.care - 2) * nurseryRate(s);
/** How many pips and seeds you have room for. */
export const HOUSE = copper ? 12 : 9;
export const roomForPip = s => s.pips.length + s.seeds.length < HOUSE;
export function buyPip(s, id) {
  const p = s.market.find(x => x.id === id);
  if (!p || (copper ? !roomForPip(s) : s.pips.length >= HOUSE) || !pay(s, pipPrice(s, p))) return false;
  s.market = s.market.filter(x => x !== p);
  s.pips.push(p);
  return true;
}
/** Gives place 0, 1 or 2 at the machine to another pip. */
export function employ(s, id, place) {
  const p = s.pips.find(x => x.id === id);
  if (!p || s.team.includes(id) || (copper && p.level > s.level)) return false;
  s.team[place] = id;
  return true;
}
export function letGo(s, id) {
  if (s.team.includes(id) || s.pips.length <= 3) return false;
  s.pips = s.pips.filter(p => p.id !== id);
  return true;
}
export const pairPrice = (s, a, b) => 800 * (a.speed + a.care + b.speed + b.care) * nurseryRate(s);
/** Days until a seed sprouts. */
export const sprout = s => copper ? SPROUT - (stage(s, 'nursery') >= 3 ? 3 : 0) : 3 - (shares(s, 'nursery') >= 2 ? 1 : 0);
/** Three shares in the Nursery: the weaker side of every seedling is a point better. */
const nurtured = (s, pip) => { if (shares(s, 'nursery') >= 3) pip[pip.speed <= pip.care ? 'speed' : 'care'] = Math.min(8, Math.min(pip.speed, pip.care) + 1); return pip; };
export function pair(s, idA, idB) {
  const a = s.pips.find(p => p.id === idA), b = s.pips.find(p => p.id === idB);
  if (!a || !b || a === b || !roomForPip(s) || !pay(s, pairPrice(s, a, b))) return false;
  const rnd = rng(s, 50 + s.nextPip), mix = k => Math.min(8, Math.max(a[k], b[k]) - (rnd() < 0.4 ? 1 : 0) + (rnd() < 0.55 ? 1 : 0));
  s.seeds.push({ day: s.day + sprout(s), golden: false, pip: nurtured(s, { speed: Math.max(1, mix('speed')), care: Math.max(1, mix('care')), hue: rnd() < 0.5 ? a.hue : b.hue }) });
  return true;
}
function plant(s, points, golden, salt) {
  const rnd = rng(s, salt), pip = newPip(s, rnd, points);
  s.seeds.push({ day: s.day + sprout(s), golden, pip: nurtured(s, { speed: pip.speed, care: pip.care, hue: golden ? 'honey' : pip.hue }) });
}

/** Copper Kettle: the level a seed starts from when nobody's pips left it behind. It is a little below the shop's. */
export const seedSize = s => Math.max(1, Math.min(40, Math.round(s.level * 0.7)));
export function sow(s, grade, salt) {
  const rnd = rng(s, salt), size = seedSize(s);
  s.seeds.push({ day: s.day + sprout(s), grade, pip: { ...cross(young(size, rnd), young(size, rnd), grade, rnd), hue: grade === 'golden' ? 'honey' : HUES[Math.floor(rnd() * HUES.length)] } });
}

// ---- the Quay, or in Copper Kettle the Flea market -----------------------------------------

/** The cargo changes every other day. */
export const tide = s => Math.floor((s.day - QUAY_DAY) / 2);
export const nextTide = s => QUAY_DAY + 2 * (tide(s) + 1);

/** What came in on this tide: a crate, something for the pocket, and something you can't get next door. */
function newCargo(s, rnd) {
  const any = list => list[Math.floor(rnd() * list.length)], off = shares(s, 'quay') >= 2 ? 0.8 : 1;
  const tag = (cost, round = 50) => Math.round(cost * off / round) * round;
  const crate = what => ({ kind: 'crate', what, n: 2 * PACK, cost: tag(packPrice(s, what) * 1.5, 10), was: 2 * packPrice(s, what) });
  // In Copper Kettle the growers sell cream and cocoa by the hundred from day 12.
  const crates = copper && s.day >= 12 ? [crate('sugar')] : [crate('cocoa'), crate('sugar'), ...(has(s, 'icebox') ? [crate('cream')] : [])];
  const things = Object.keys(ITEMS).map(id => ({ kind: 'item', id, cost: tag(copper ? itemPrice(s, id) * 0.8 : { watch: 1500, mints: 1000, ribbon: 1300, hat: 1800 }[id]) }));
  const mould = firstNew(s, x => x.level > s.level && x.level <= s.level + 3);
  const rare = [
    { kind: 'stars', n: 5, cost: tag(3000) }, { kind: 'seed', cost: tag(5000) },
    ...(mould ? [{ kind: 'mould', id: mould.id, cost: tag(mould.cost * 0.7, 100) }] : []),
    ...(s.day >= 14 ? Object.keys(FILLINGS).map(id => ({ kind: 'syrup', id, n: PACK, cost: tag(FILLINGS[id].pack * 0.7) })) : []),
  ];
  const first = any(crates), list = [first, any(things), any(rare)];
  if (copper) { const more = rare.filter(c => c !== list[2]); return more.length ? [...list, any(more)] : list; }
  if (shares(s, 'quay') >= 1) list.push(any([...crates.filter(c => c !== first), ...rare.filter(c => c !== list[2])]));
  return list;
}

/** Why a crate can't be bought right now, or null when it can. */
export function cargoSnag(s, offer) {
  if (!offer || offer.gone) return 'gone';
  if (offer.kind === 'item' && s.pocket.length >= pocketRoom(s)) return 'pocket';
  if (offer.kind === 'seed' && !roomForPip(s)) return 'house';
  if (offer.kind === 'mould' && offer.id in s.designs) return 'gone';
  return s.gold < offer.cost ? 'gold' : null;
}
export function buyCargo(s, i) {
  const offer = s.cargo?.list[i];
  if (cargoSnag(s, offer) || !pay(s, offer.cost)) return null;
  offer.gone = true;
  if (offer.kind === 'crate') s.stock[offer.what] += offer.n;
  if (offer.kind === 'item') s.pocket.push(offer.id);
  if (offer.kind === 'stars') gainStars(s, offer.n);
  if (offer.kind === 'seed') { if (copper) sow(s, 'fine', 200 + s.day); else plant(s, 3, false, 200 + s.day); }
  if (offer.kind === 'mould') s.designs[offer.id] = false;
  if (offer.kind === 'syrup') { s.syrup[offer.id] += offer.n; s.filling ??= offer.id; }
  return { quest: s.quest?.kind === 'cargo' ? finishQuest(s) : null };
}

/** The captain buys, at a fifth of the price, whatever would not keep until morning. */
export function surplus(s) {
  if (copper || s.day < QUAY_DAY) return { n: 0, gold: 0 };             // Copper Kettle: you sell them at the Flea market yourself
  const rate = shares(s, 'quay') >= 3 ? 0.4 : 0.2, rest = TYPES.flatMap(t => [...s.leftovers[t]].sort((a, b) => !!b.gold - !!a.gold).slice(keeps(s)));
  return { n: rest.length, gold: Math.round(rest.reduce((sum, c) => sum + (c.recipe?.price ?? priceNow(s)) * (c.gold ? RULES.goldBonus : 1) * rate, 0) / 10) * 10 };
}
export function sellSurplus(s) {
  const { n, gold } = surplus(s);
  if (!n) return 0;
  for (const t of TYPES) s.leftovers[t] = s.leftovers[t].sort((a, b) => !!b.gold - !!a.gold).slice(0, keeps(s));
  s.gold += gold;
  return gold;
}

/** A pip that isn't at the machine can sign on as ship's cook. */
export const berthPay = (s, p) => Math.max(600, 800 * (p.speed + p.care - 2));
export function sendToSea(s, id) {
  const p = s.pips.find(x => x.id === id);
  if (!p || !letGo(s, id)) return 0;
  s.gold += berthPay(s, p);
  return berthPay(s, p);
}

// ---- the clock tower ---------------------------------------------------------------------

export const rewindPrice = s => 4000 / (shares(s, 'clock') >= 1 ? 2 : 1);
/** Back to the last time the shop was about to open. Only the fee is remembered. */
export function rewind(s) {
  if (!s.before || s.gold < rewindPrice(s)) return null;
  const back = mend(JSON.parse(s.before));
  back.gold = Math.max(Math.min(0, back.gold), back.gold - rewindPrice(s));         // the fee never makes a debt, or wipes one out
  back.phase = 'morning';
  back.before = null;
  return back;
}

/** Copper Kettle: the last seven mornings, and the first of the month. The sales book is left out, because it only grows. */
function keepMorning(s) {
  const { snaps, history, before, ...morning } = s, first = snaps.find(x => dateOf(x.day).month === dateOf(s.day).month);
  s.snaps = [...snaps.filter(x => x.day < s.day && (x.day > s.day - 7 || x === first)), { day: s.day, text: JSON.stringify(morning) }];
}
/** Goes back to one of those mornings. Only the fee is remembered. */
export function goBack(s, day, fee) {
  const snap = s.snaps.find(x => x.day === day);
  if (!snap || s.gold < fee) return null;
  const back = mend({ ...JSON.parse(snap.text), snaps: s.snaps.filter(x => x.day < day), history: s.history.filter(d => d.day < day), before: null });
  back.gold = Math.max(Math.min(0, back.gold), back.gold - fee);
  back.phase = 'morning';
  return back;
}

/** Brings a shop that was saved by an earlier build up to date. */
function mend(s) {
  if (Array.isArray(s.upgrades)) { s.gear = Object.fromEntries(s.upgrades.map(id => [id, 1])); delete s.upgrades; }
  for (const [key, value] of Object.entries({ gear: {}, invest: {}, pocket: [], seen: {}, cargo: null, bloom: null })) s[key] ??= value;
  if (copper) {
    // Copper Kettle used to have a deed to buy on day 30, and after that a rent every thirtieth evening. Whoever has
    // paid for a month has paid for it.
    const end = Math.ceil(s.day / 30) * 30;
    s.rentDay ??= s.deed > end - 30 ? end + 30 : end;
    if (monthEnd(s.rentDay) !== s.rentDay) s.rentDay = endOf(s.rentDay / 30 - 1);
    delete s.deed;
    delete s.deedDay;
    if (s.gear.icebox > 1) s.gear.icebox = 1;          // there were two sizes
    if (!s.trio) {
      // One mould, or two with a stand; springs instead of mixers; three shares in each of eight shops, and a Quay.
      s.trio = [s.design, s.gear.duo && s.second || s.design, s.design];
      s.mixers = ['plain', 'quick', 'full'].slice(0, 1 + (s.gear.press ?? 0));
      s.mixer = s.mixers.at(-1);
      s.fund = Object.fromEntries(Object.entries(s.invest).map(([place, n]) => [place, [0, 10000, 70000, 420000][n]]));
      s.gold += (s.fund.quay ?? 0) + (s.gear.duo ? 7500 : 0);
      for (const key of ['duo', 'press']) delete s.gear[key];
      delete s.fund.quay;
      delete s.second;
      Object.assign(s, { invest: {}, bloom: null, cargo: null, pips: s.pips.map(rescale), market: s.market.map(rescale) });
      s.seeds = s.seeds.map(({ day, golden, pip }) => ({ day, grade: golden ? 'golden' : 'plain', pip: rescale(pip) }));
    }
    for (const [key, value] of Object.entries(ENDLESS())) s[key] ??= value;
    for (const id in EXTRAS) s.syrup[id] ??= 0;
    if (s.own) {                                       // there was one drawing, of 12 by 12 dots
      s.works.push(fromCells(s.own));
      s.trio = s.trio.map(id => id === 'own' ? 'own1' : id);
      s.design = s.trio[0];
      s.own = null;
    }
  }
  if (s.day >= QUAY_DAY && !s.cargo) s.cargo = { tide: tide(s), list: newCargo(s, rng(s, 7)) };
  return s;
}

export function load(text) {
  try { const s = JSON.parse(text); return s?.v === VERSION && s.day >= 1 && Array.isArray(s.pips) ? mend(s) : null; } catch { return null; }
}
