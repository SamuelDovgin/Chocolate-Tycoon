// Everything between shop days: money, levels, stock, designs, pips, neighbours and the calendar.
// The state is one plain object, so it can be saved as JSON. No drawing in here.

import { TYPES, RULES, random, dayLength } from './engine.js';
import { GUESTS, DESIGNS, FILLINGS, INGREDIENTS, PACK, DELIVERY, UPGRADES, INVEST, STORY, HEADLINES, DEED, DEED_DAY } from './data.js';

export const VERSION = 1;

// ---- curves ------------------------------------------------------------------------------

/** The day's sales target: about 11% more each level. */
export const target = level => Math.round(28 * 1.108 ** level) * 100;
/** Experience needed to leave a level. */
export const need = level => 60 + 18 * level;
/** Customers a day, before the bell and the sign. */
export const crowd = level => Math.min(22, 10 + Math.floor(level * 0.6));

const RANKS = [['S', 120, 92], ['A', 100, 78], ['B', 80, 60], ['C', 60, 42], ['D', 0, 25]];
export const rankOf = percent => { const [name, , exp] = RANKS.find(r => percent >= r[1]); return { name, exp }; };

export const design = id => DESIGNS.find(d => d.id === id);
export const guest = id => GUESTS.find(g => g.id === id);
export const upgrade = id => UPGRADES.find(u => u.id === id);

const empty = () => ({ white: [], milk: [], dark: [] });
const HUES = ['terracotta', 'honey', 'plum', 'rose', 'sky', 'moss'];
const PIP_NAMES = ['Bean', 'Nutmeg', 'Clove', 'Toffee', 'Fudge', 'Truffle', 'Biscuit', 'Wafer', 'Nougat', 'Sorrel', 'Pudding', 'Cinder', 'Maple', 'Figgy', 'Custard', 'Brindle', 'Pretzel', 'Quince', 'Tansy', 'Cobnut'];

// ---- starting out ------------------------------------------------------------------------

export function newGame(seed = Date.now() % 1e9) {
  const s = {
    v: VERSION, seed, day: 1, phase: 'morning', level: 1, exp: 0, gold: 0, stars: 0, hearts: RULES.hearts,
    stock: { cream: 0, cocoa: 0, sugar: 0 }, syrup: { strawberry: 0, hazelnut: 0, pistachio: 0 }, filling: null,
    shelf: empty(), leftovers: empty(), visited: [], designs: { button: true }, design: 'button', own: null,
    upgrades: [], invest: { dairy: 0, glasshouse: 0 }, love: {}, met: {}, gifts: 0,
    pips: ['Bean', 'Nutmeg', 'Clove'].map((name, i) => ({ id: i + 1, name, hue: HUES[i], speed: 2, care: 1 })),
    team: [1, 2, 3], seeds: [], nextPip: 4, market: [], news: null, quest: null, questDone: false,
    history: [], deed: null, deedDay: DEED_DAY, before: null,
  };
  return dawn(s);
}

const rng = (s, salt) => random((s.seed ^ Math.imul(s.day, 7919) ^ Math.imul(salt, 104729)) >>> 0);

/** Sets up a morning: the paper, the quest, the critic's taste, the Nursery's stock. */
function dawn(s) {
  const rnd = rng(s, 1), any = list => list[Math.floor(rnd() * list.length)];
  s.phase = 'morning';
  s.visited = [];
  s.critic = any(TYPES);
  const story = STORY[s.day];
  if (story) s.news = { head: story.head, text: story.text };
  else { const [head, text] = HEADLINES[(s.day * 5 + s.seed) % HEADLINES.length]; s.news = { head, text }; }
  s.quest = story ? { ...story.quest } : dailyQuest(s, rnd);
  s.questDone = false;
  if (s.day >= 9 && (s.market.length === 0 || s.day % 3 === 0)) s.market = [0, 1].map(i => newPip(s, rnd, 1 + Math.floor(s.level / 4) + i));
  for (const seed of s.seeds.filter(x => x.day <= s.day)) {
    const pip = { ...newPip(s, rnd, 0), ...seed.pip };
    s.pips.push(pip);
    s.news.text += ` ${seed.golden ? 'Your golden seed' : 'Your seed'} has sprouted: say hello to ${pip.name}.`;
  }
  s.seeds = s.seeds.filter(x => x.day > s.day);
  if (s.day === 5) s.designs.tile ??= false;                       // Fern's spare mould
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
    case 'cool': return `Earn ${q.n} Cool ratings.`;
    case 'golden': return q.n === 1 ? 'Make a golden chocolate.' : `Make ${q.n} golden chocolates.`;
    case 'type': return `Sell ${q.n} ${q.type} chocolate${s(q.n)}.`;
    case 'stars': return `Catch ${q.n} star${s(q.n)}.`;
    case 'nobad': return `Serve ${q.n} people without a single Bad.`;
    case 'thrift': return `End the day with no more than ${q.n} unsold chocolates.`;
    case 'sold': return `Sell ${q.n} chocolates.`;
    case 'guest': return `Get a Cool from ${guest(q.who).name}.`;
    case 'stock': return `Buy at least ${q.n} each of cream, cocoa and sugar.`;
    case 'learn': return 'Learn a new design at the Atelier.';
    default: return '';
  }
}

export const rewardText = q => [q.gold && `${q.gold.toLocaleString('en')} gold`, q.stars && `${q.stars} stars`, q.exp && `${q.exp} experience`].filter(Boolean).join(', ');

function finishQuest(s) {
  if (s.questDone || !s.quest) return null;
  s.questDone = true;
  s.gold += s.quest.gold ?? 0;
  s.stars += s.quest.stars ?? 0;
  return { ...s.quest, levels: gainExp(s, s.quest.exp ?? 0) };
}

export function gainExp(s, exp) {
  const gained = [];
  s.exp += exp;
  while (s.exp >= need(s.level)) { s.exp -= need(s.level); s.level++; gained.push(s.level); }
  return gained;
}

// ---- the shop day ------------------------------------------------------------------------

export const has = (s, id) => s.upgrades.includes(id);
export const guestsToday = s => GUESTS.filter(g => g.from <= s.day);
export const tasteOf = (s, g) => g.taste === 'daily' ? s.critic : g.taste;
export const friendship = (s, id) => Math.min(5, Math.floor((s.love[id] ?? 0) / 2));
export const crowdToday = s => crowd(s.level) + (has(s, 'bell') ? 1 : 0) + (has(s, 'sign') ? 2 : 0);
export const priceNow = s => s.design === 'own' ? s.own.price : design(s.design).price;
export const trayRoom = s => RULES.shelf + (has(s, 'counter') ? 2 : 0);
/** Madame Praline pays for ingredients on the first three days. */
export const freeStock = s => s.day <= 3;

export function dayConfig(s) {
  const free = freeStock(s), team = s.team.map(id => s.pips.find(p => p.id === id)).filter(Boolean);
  return {
    level: s.level, seed: (s.seed ^ Math.imul(s.day, 2654435761)) >>> 0, length: dayLength(s.level),
    price: priceNow(s), customers: crowdToday(s), hearts: s.hearts,
    guests: guestsToday(s).map(g => ({
      id: g.id, patience: g.patience, taste: tasteOf(s, g), two: g.two ?? 1,
      weight: (g.weight ?? 1) * (g.from === s.day ? 2 : 1) * (1 + 0.08 * friendship(s, g.id)),
      tip: (g.tip ?? 0) + 0.04 * friendship(s, g.id),
    })),
    pips: team.map(({ speed, care }) => ({ speed, care })),
    tankSize: RULES.tank + (has(s, 'kettle') ? 6 : 0), tanks: has(s, 'twin') ? 2 : 1, shelfSize: trayRoom(s), drain: has(s, 'drain'),
    patience: has(s, 'bench') ? 1.15 : 1, coinLife: has(s, 'till') ? 2 : 1,
    stock: free ? {} : { ...s.stock }, shelf: structuredClone(s.shelf),
    filling: s.filling && s.syrup[s.filling] > 0 ? { left: s.syrup[s.filling], add: FILLINGS[s.filling].add } : null,
    stars: s.day < 6 ? 0 : 3 + (s.day % 3 === 0 ? 1 : 0), items: s.day < 3 ? 0 : 3, itemKinds: ['watch', 'mints', 'ribbon', 'hat'].slice(0, s.day < 4 ? 3 : 4),
    gifts: s.day < 8 ? 0 : 0.23, twos: s.day < 9 ? 0 : Math.min(0.45, 0.1 + 0.02 * s.level),
  };
}

/** Before opening. Returns the finished quest, if having the stock was the quest. */
export function openShop(s) {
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

/** Closing time. Books the day `d` (a finished ShopDay) and returns what the results card shows. */
export function settle(s, d) {
  const goal = target(s.level), percent = Math.floor(100 * d.sales / goal), rank = rankOf(percent);
  const from = { level: s.level, exp: s.exp };
  const bill = freeStock(s) ? 0 : Math.round(Object.values(d.delivered).reduce((a, b) => a + b, 0) * DELIVERY / 5) * 5;
  if (!freeStock(s)) for (const k in s.stock) s.stock[k] = Math.floor(d.stock[k]);
  if (d.cfg.filling) s.syrup[s.filling] = d.cfg.filling.left;
  s.gold += d.sales - bill;
  s.stars += d.stats.stars;
  s.gifts += d.stats.gifts;
  s.hearts = Math.max(0, d.hearts);
  s.leftovers = structuredClone(d.shelf);
  s.shelf = empty();
  const levels = gainExp(s, rank.exp);
  const quest = questMet(s, d, percent) ? finishQuest(s) : null;
  if (quest) levels.push(...quest.levels);
  const report = {
    day: s.day, target: goal, sales: d.sales, percent, rank: rank.name, exp: rank.exp + (quest?.exp ?? 0), bill, quest,
    from, to: { level: s.level, exp: s.exp }, levels, stats: d.stats, closedBy: d.hearts <= 0 ? 'hearts' : 'time',
  };
  s.history.push({ day: s.day, level: from.level, target: goal, sales: d.sales, percent, rank: rank.name });
  s.phase = 'evening';
  s.night = d.hearts <= 0 ? 'in' : 'out';        // no walk after losing every heart
  return report;
}

// ---- evening -----------------------------------------------------------------------------

export function giveTo(s, who, type) {
  const pile = s.leftovers[type];
  if (!pile?.length || s.visited.includes(who)) return null;
  const golden = pile.findIndex(c => c.gold), choc = pile.splice(golden >= 0 ? golden : 0, 1)[0];
  const taste = tasteOf(s, guest(who)), likes = choc.gold || !taste || taste === type;
  const before = friendship(s, who);
  s.love[who] = (s.love[who] ?? 0) + (choc.gold ? 2 : likes ? 1 : 0);
  s.visited.push(who);
  return { likes, golden: !!choc.gold, up: friendship(s, who) > before };
}

export function openGift(s) {
  if (s.gifts < 1) return null;
  s.gifts--;
  s.opened = (s.opened ?? 0) + 1;
  const rnd = random((s.seed + s.opened * 65537) >>> 0), r = rnd();
  const found = DESIGNS.find(x => !(x.id in s.designs) && x.level <= s.level + 2);
  if (r < 0.36) { const gold = 400 * (1 + Math.floor(rnd() * 4)) * (1 + Math.floor(s.level / 6)); s.gold += gold; return { kind: 'gold', n: gold }; }
  if (r < 0.62) { const n = 2 + Math.floor(rnd() * 3); s.stars += n; return { kind: 'stars', n }; }
  if (r < 0.72 && found) { s.designs[found.id] = false; return { kind: 'design', id: found.id }; }
  if (r < 0.8 && s.day >= 9 && s.pips.length + s.seeds.length < 9) { const golden = rnd() < 0.3; plant(s, golden ? 4 : 2, golden); return { kind: 'seed', golden }; }
  if (r < 0.88 && s.day >= 14) { const id = Object.keys(FILLINGS)[Math.floor(rnd() * 3)]; s.syrup[id] += 10; return { kind: 'syrup', id, n: 10 }; }
  return { kind: 'nothing' };
}

export const deedDue = s => !s.deed && s.day >= s.deedDay;
/** Pays for the deed, or puts it off ten days. */
export function payDeed(s) {
  if (s.gold < DEED) { s.deedDay += 10; return false; }
  s.gold -= DEED;
  s.deed = s.day;
  return true;
}

/** Night: cream spoils, hearts mend, one of each leftover keeps, and the next morning begins. */
export function sleep(s) {
  const keep = has(s, 'dome') ? 3 : 1;
  for (const t of TYPES) s.shelf[t] = s.leftovers[t].sort((a, b) => !!b.gold - !!a.gold).slice(0, keep);
  s.leftovers = empty();
  s.stock.cream = has(s, 'icebox') ? Math.min(60, s.stock.cream) : 0;
  s.hearts = RULES.hearts;
  s.day++;
  return dawn(s);
}

// ---- shopping ----------------------------------------------------------------------------

const pay = (s, gold) => s.gold >= gold && ((s.gold -= gold), true);

export function packPrice(s, what) {
  const shop = Object.keys(INVEST).find(k => INVEST[k].what === what);
  return Math.round(INGREDIENTS[what].pack * (1 - 0.2 * (s.invest[shop] ?? 0)) / 10) * 10;
}
export const buyPack = (s, what, packs = 1) => pay(s, packPrice(s, what) * packs) && ((s.stock[what] += PACK * packs), true);

/** How many packs would bring today's stock up to what a busy day uses. */
export function restock(s) {
  const last = 21 + s.level, wanted = { cream: last * 1.5, cocoa: last * 1.5, sugar: last };
  const packs = Object.fromEntries(Object.keys(wanted).map(k => [k, Math.max(0, Math.ceil((wanted[k] - s.stock[k]) / PACK))]));
  return { packs, cost: Object.entries(packs).reduce((sum, [k, n]) => sum + n * packPrice(s, k), 0) };
}
export function buyRestock(s) {
  const { packs, cost } = restock(s);
  if (!cost || !pay(s, cost)) return false;
  for (const k in packs) s.stock[k] += packs[k] * PACK;
  return true;
}
export const buySyrup = (s, id) => pay(s, FILLINGS[id].pack) && ((s.syrup[id] += PACK), (s.filling ??= id), true);

export function buyUpgrade(s, id) {
  const u = upgrade(id);
  if (has(s, id) || s.level < u.level || !pay(s, u.cost)) return false;
  s.upgrades.push(id);
  return true;
}

export function invest(s, place) {
  const cost = INVEST[place].costs[s.invest[place]];
  if (cost === undefined || !pay(s, cost)) return false;
  s.invest[place]++;
  return true;
}

export function buyDesign(s, id) {
  const d = design(id);
  if (id in s.designs || s.level < d.level || !pay(s, d.cost)) return false;
  s.designs[id] = false;
  return true;
}
/** Learning costs gold per try, or stars and no trying. */
export const lessonPrice = id => design(id).level * 750;
export const lessonStars = id => design(id).level * 2;
export const payLesson = (s, id) => s.designs[id] === false && pay(s, lessonPrice(id));
export function learn(s, id, withStars = false) {
  if (s.designs[id] !== false) return null;
  if (withStars) { if (s.stars < lessonStars(id)) return null; s.stars -= lessonStars(id); }
  s.designs[id] = true;
  if (priceNow(s) < design(id).price) s.design = id;
  return { quest: s.quest?.kind === 'learn' ? finishQuest(s) : null };
}
export const chooseDesign = (s, id) => (id === 'own' ? !!s.own : s.designs[id] === true) && ((s.design = id), true);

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
export const STARS_TO_DRAW = 10;
export const ownPrice = (level, marks) => Math.round((350 + 45 * level) * (0.8 + 0.07 * marks) / 10) * 10;
export function mouldOwn(s, cells, name) {
  if (s.stars < STARS_TO_DRAW) return null;
  s.stars -= STARS_TO_DRAW;
  const marks = judge(cells);
  s.own = { cells: [...cells], name: String(name || 'My chocolate').slice(0, 18), marks, price: ownPrice(s.level, marks) };
  return s.own;
}

// ---- pips --------------------------------------------------------------------------------

function newPip(s, rnd, points) {
  const id = s.nextPip++, taken = new Set([...s.pips, ...s.market].map(p => p.name)), names = PIP_NAMES.filter(n => !taken.has(n));
  let speed = 2, care = 1;
  for (let i = 0; i < points; i++) if (rnd() < 0.5) speed++; else care++;
  return { id, name: names[(id * 7 + s.seed) % names.length] ?? `Pip ${id}`, hue: HUES[Math.floor(rnd() * HUES.length)], speed: Math.min(8, speed), care: Math.min(8, care) };
}
export const pipPrice = p => 2000 * (p.speed + p.care - 2);
export function buyPip(s, id) {
  const p = s.market.find(x => x.id === id);
  if (!p || s.pips.length >= 9 || !pay(s, pipPrice(p))) return false;
  s.market = s.market.filter(x => x !== p);
  s.pips.push(p);
  return true;
}
/** Gives place 0, 1 or 2 at the machine to another pip. */
export function employ(s, id, place) {
  if (!s.pips.some(p => p.id === id) || s.team.includes(id)) return false;
  s.team[place] = id;
  return true;
}
export function letGo(s, id) {
  if (s.team.includes(id) || s.pips.length <= 3) return false;
  s.pips = s.pips.filter(p => p.id !== id);
  return true;
}
export const pairPrice = (a, b) => 800 * (a.speed + a.care + b.speed + b.care);
export const SPROUT = 3;                   // days
export function pair(s, idA, idB) {
  const a = s.pips.find(p => p.id === idA), b = s.pips.find(p => p.id === idB);
  if (!a || !b || a === b || s.pips.length + s.seeds.length >= 9 || !pay(s, pairPrice(a, b))) return false;
  const rnd = rng(s, 50 + s.nextPip), mix = k => Math.min(8, Math.max(a[k], b[k]) - (rnd() < 0.4 ? 1 : 0) + (rnd() < 0.55 ? 1 : 0));
  s.seeds.push({ day: s.day + SPROUT, golden: false, pip: { speed: Math.max(1, mix('speed')), care: Math.max(1, mix('care')), hue: rnd() < 0.5 ? a.hue : b.hue } });
  return true;
}
function plant(s, points, golden) {
  const rnd = rng(s, 90 + s.opened), pip = newPip(s, rnd, points);
  s.seeds.push({ day: s.day + SPROUT, golden, pip: { speed: pip.speed, care: pip.care, hue: golden ? 'honey' : pip.hue } });
}

// ---- the clock tower ---------------------------------------------------------------------

export const REWIND = 4000;
/** Back to the last time the shop was about to open. Only the fee is remembered. */
export function rewind(s) {
  if (!s.before || s.gold < REWIND) return null;
  const back = JSON.parse(s.before);
  back.gold = Math.max(0, back.gold - REWIND);
  back.phase = 'morning';
  back.before = null;
  return back;
}

export function load(text) {
  try { const s = JSON.parse(text); return s?.v === VERSION && s.day >= 1 && Array.isArray(s.pips) ? s : null; } catch { return null; }
}
