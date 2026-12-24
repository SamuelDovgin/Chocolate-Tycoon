// Everything between shop days: money, levels, stock, designs, pips, neighbours and the calendar.
// The state is one plain object, so it can be saved as JSON. No drawing in here.

import { TYPES, RULES, random, dayLength } from './engine.js';
import { GUESTS, DESIGNS, FILLINGS, INGREDIENTS, PACK, DELIVERY, UPGRADES, SHARES, PLACES, ITEMS, STORY, HEADLINES, BLOOM, DEED, DEED_DAY, QUAY_DAY } from './data.js';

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
    gear: {}, invest: {}, pocket: [], seen: {}, cargo: null, bloom: null, love: {}, met: {}, gifts: 0,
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
  if (s.deed && s.deed === s.day - 1 && !s.bloom) s.news = { ...BLOOM };
  else if (story) s.news = { head: story.head, text: story.text };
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
  if (s.day >= QUAY_DAY && s.cargo?.tide !== tide(s)) s.cargo = { tide: tide(s), list: newCargo(s, rng(s, 7)) };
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
    case 'share': return 'Buy a share in any shop on the lane.';
    case 'cargo': return 'Buy something off the boat at the Quay.';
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

/** How many steps of a line of fittings you own, and how many shares in a shop. */
export const step = (s, id) => s.gear[id] ?? 0;
export const has = (s, id) => step(s, id) > 0;
export const shares = (s, place) => s.invest[place] ?? 0;
export const guestsToday = s => GUESTS.filter(g => g.from <= s.day);
export const tasteOf = (s, g) => g.taste === 'daily' ? s.critic : g.taste;
export const friendship = (s, id) => Math.min(5, Math.floor((s.love[id] ?? 0) / 2));
export const crowdToday = s => crowd(s.level) + (has(s, 'bell') ? 1 : 0) + (has(s, 'sign') ? 2 : 0);
/** What one plain chocolate sells for today. Three shares in the Atelier add a twentieth. */
export const sellsFor = (s, base) => shares(s, 'atelier') >= 3 ? Math.round(base * 1.05 / 10) * 10 : base;
export const priceNow = s => sellsFor(s, s.design === 'own' ? s.own.price : design(s.design).price);
export const trayRoom = s => RULES.shelf + 2 * step(s, 'counter');
export const pocketRoom = s => has(s, 'pocket') ? 3 : 1;
const WAVES = [RULES.waveSizes, [9, 18, 23, 17, 7, 2], [4, 13, 23, 22, 11, 3]];   // 2.6, 3.0 and 3.4 blocks at a time
/** Madame Praline pays for ingredients on the first three days. */
export const freeStock = s => s.day <= 3;

export function dayConfig(s) {
  const free = freeStock(s), team = s.team.map(id => s.pips.find(p => p.id === id)).filter(Boolean);
  return {
    level: s.level, seed: (s.seed ^ Math.imul(s.day, 2654435761)) >>> 0, length: dayLength(s.level) + [0, 0, 5, 10][shares(s, 'clock')],
    price: priceNow(s), customers: crowdToday(s), hearts: s.hearts,
    guests: guestsToday(s).map(g => ({
      id: g.id, patience: g.patience, taste: tasteOf(s, g), two: g.two ?? 1,
      weight: (g.weight ?? 1) * (g.from === s.day ? 2 : 1) * (1 + 0.08 * friendship(s, g.id)),
      tip: (g.tip ?? 0) + 0.04 * friendship(s, g.id),
    })),
    pips: team.map(({ speed, care }) => ({ speed, care })),
    tankSize: RULES.tank + 6 * step(s, 'kettle'), tanks: has(s, 'twin') ? 2 : 1, shelfSize: trayRoom(s), drain: has(s, 'drain'),
    patience: 1 + 0.15 * step(s, 'bench'), coinLife: has(s, 'till') ? 2 : 1, waveSizes: WAVES[step(s, 'press')], startItems: s.pocket.slice(0, pocketRoom(s)),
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
  const bill = freeStock(s) ? 0 : Math.round(Object.keys(d.delivered).reduce((sum, k) => sum + d.delivered[k] * deliveryPrice(s, k), 0) / 5) * 5;
  if (!freeStock(s)) for (const k in s.stock) s.stock[k] = Math.floor(d.stock[k]);
  if (d.cfg.filling) s.syrup[s.filling] = d.cfg.filling.left;
  s.gold += d.sales - bill;
  s.stars += d.stats.stars;
  s.gifts += d.stats.gifts;
  s.hearts = Math.max(0, d.hearts);
  s.leftovers = structuredClone(d.shelf);
  s.shelf = empty();
  s.pocket = d.items.slice(0, pocketRoom(s));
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

/**
 * Unwraps one gift. A third hold nothing but ribbon; a quarter hold gold, and how much goes by the
 * day's target: usually a third of it, sometimes more than half, and now and then all of it.
 */
export function openGift(s) {
  if (s.gifts < 1) return null;
  s.gifts--;
  s.opened = (s.opened ?? 0) + 1;
  const rnd = random((s.seed + s.opened * 65537) >>> 0), r = rnd();
  const found = DESIGNS.find(x => !(x.id in s.designs) && x.level <= s.level + 2);
  const starry = () => { const n = 3 + Math.floor(rnd() * 4); s.stars += n; return { kind: 'stars', n }; };
  if (r < 0.24) {
    const size = rnd(), share = size < 0.1 ? 1 : size < 0.4 ? 0.5 + 0.2 * rnd() : 0.25 + 0.15 * rnd();
    const gold = Math.round(target(s.level) * share / 100) * 100;
    s.gold += gold;
    return { kind: 'gold', n: gold, purse: share === 1 };
  }
  if (r < 0.46) return starry();
  if (r < 0.54) { if (!found) return starry(); s.designs[found.id] = false; return { kind: 'design', id: found.id }; }
  if (r < 0.61 && s.day >= 9 && s.pips.length + s.seeds.length < 9) { const golden = rnd() < 0.3; plant(s, golden ? 4 : 2, golden, 90 + s.opened); return { kind: 'seed', golden, days: sprout(s) }; }
  if (r < 0.68 && s.day >= 14) { const id = Object.keys(FILLINGS)[Math.floor(rnd() * 3)]; s.syrup[id] += 12; return { kind: 'syrup', id, n: 12 }; }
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

/** How many leftovers of each type keep overnight. */
export const keeps = s => [1, 3, 6][step(s, 'dome')];

/** Night: cream spoils, hearts mend, one of each leftover keeps, and the next morning begins. */
export function sleep(s) {
  for (const t of TYPES) s.shelf[t] = s.leftovers[t].sort((a, b) => !!b.gold - !!a.gold).slice(0, keeps(s));
  s.leftovers = empty();
  s.stock.cream = Math.min([0, 60, Infinity][step(s, 'icebox')], s.stock.cream);
  s.hearts = RULES.hearts;
  s.day++;
  return dawn(s);
}

// ---- shopping ----------------------------------------------------------------------------

const pay = (s, gold) => s.gold >= gold && ((s.gold -= gold), true);

const GROWER = { cream: 'dairy', cocoa: 'glasshouse', sugar: 'pantry' };
export const packPrice = (s, what) => Math.round(INGREDIENTS[what].pack * (1 - 0.2 * Math.min(2, shares(s, GROWER[what]))) / 10) * 10;
/** What one of something costs when it has to be brought round in the middle of the day. */
export const deliveryPrice = (s, what) => shares(s, 'pantry') >= 3 ? packPrice(s, what) / PACK : DELIVERY;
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

/** The next step of a line of fittings, or undefined when you have them all. */
export const nextStep = (s, id) => upgrade(id).steps[step(s, id)];
export const stepPrice = (s, id) => Math.round(nextStep(s, id).cost * (1 - 0.1 * shares(s, 'sundries')) / 100) * 100;
export function buyUpgrade(s, id) {
  const next = nextStep(s, id);
  if (!next || s.level < next.level || !pay(s, stepPrice(s, id))) return false;
  s.gear[id] = step(s, id) + 1;
  return true;
}

// ---- shares ------------------------------------------------------------------------------

export const KEPT = PLACES.filter(p => p.keeper).map(p => p.id);           // every shop but your own
/** Whether a shop sells shares yet: it has to be open, and the idea has to have gone round. */
export const sharesOpen = (s, place) => s.day >= Math.max(PLACES.find(p => p.id === place).from, SHARES.from[place] ?? SHARES.fromElse);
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
  return { bloom, quest: s.quest?.kind === 'share' ? finishQuest(s) : null };
}

export const mouldPrice = (s, id) => Math.round(design(id).cost * (shares(s, 'atelier') >= 1 ? 0.8 : 1) / 100) * 100;
export function buyDesign(s, id) {
  const d = design(id);
  if (id in s.designs || s.level < d.level || !pay(s, mouldPrice(s, id))) return false;
  s.designs[id] = false;
  return true;
}
/** Learning costs gold per try, or stars and no trying. */
export const lessonPrice = (s, id) => design(id).level * (shares(s, 'atelier') >= 2 ? 375 : 750);
export const lessonStars = id => design(id).level * 2;
export const payLesson = (s, id) => s.designs[id] === false && pay(s, lessonPrice(s, id));
export function learn(s, id, withStars = false) {
  if (s.designs[id] !== false) return null;
  if (withStars) { if (s.stars < lessonStars(id)) return null; s.stars -= lessonStars(id); }
  s.designs[id] = true;
  if (priceNow(s) < sellsFor(s, design(id).price)) s.design = id;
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
const nurseryRate = s => shares(s, 'nursery') >= 1 ? 0.8 : 1;
export const pipPrice = (s, p) => 2000 * (p.speed + p.care - 2) * nurseryRate(s);
export function buyPip(s, id) {
  const p = s.market.find(x => x.id === id);
  if (!p || s.pips.length >= 9 || !pay(s, pipPrice(s, p))) return false;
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
export const pairPrice = (s, a, b) => 800 * (a.speed + a.care + b.speed + b.care) * nurseryRate(s);
/** Days until a seed sprouts. */
export const sprout = s => shares(s, 'nursery') >= 2 ? 2 : 3;
/** Three shares in the Nursery: the weaker side of every seedling is a point better. */
const nurtured = (s, pip) => { if (shares(s, 'nursery') >= 3) pip[pip.speed <= pip.care ? 'speed' : 'care'] = Math.min(8, Math.min(pip.speed, pip.care) + 1); return pip; };
export function pair(s, idA, idB) {
  const a = s.pips.find(p => p.id === idA), b = s.pips.find(p => p.id === idB);
  if (!a || !b || a === b || s.pips.length + s.seeds.length >= 9 || !pay(s, pairPrice(s, a, b))) return false;
  const rnd = rng(s, 50 + s.nextPip), mix = k => Math.min(8, Math.max(a[k], b[k]) - (rnd() < 0.4 ? 1 : 0) + (rnd() < 0.55 ? 1 : 0));
  s.seeds.push({ day: s.day + sprout(s), golden: false, pip: nurtured(s, { speed: Math.max(1, mix('speed')), care: Math.max(1, mix('care')), hue: rnd() < 0.5 ? a.hue : b.hue }) });
  return true;
}
function plant(s, points, golden, salt) {
  const rnd = rng(s, salt), pip = newPip(s, rnd, points);
  s.seeds.push({ day: s.day + sprout(s), golden, pip: nurtured(s, { speed: pip.speed, care: pip.care, hue: golden ? 'honey' : pip.hue }) });
}

// ---- the Quay ----------------------------------------------------------------------------

/** The cargo changes every other day. */
export const tide = s => Math.floor((s.day - QUAY_DAY) / 2);
export const nextTide = s => QUAY_DAY + 2 * (tide(s) + 1);

/** What came in on this tide: a crate, something for the pocket, and something you can't get next door. */
function newCargo(s, rnd) {
  const any = list => list[Math.floor(rnd() * list.length)], off = shares(s, 'quay') >= 2 ? 0.8 : 1;
  const tag = (cost, round = 50) => Math.round(cost * off / round) * round;
  const crate = what => ({ kind: 'crate', what, n: 2 * PACK, cost: tag(packPrice(s, what) * 1.5, 10), was: 2 * packPrice(s, what) });
  const crates = [crate('cocoa'), crate('sugar'), ...(has(s, 'icebox') ? [crate('cream')] : [])];
  const things = Object.keys(ITEMS).map(id => ({ kind: 'item', id, cost: tag({ watch: 1500, mints: 1000, ribbon: 1300, hat: 1800 }[id]) }));
  const mould = DESIGNS.find(x => !(x.id in s.designs) && x.level > s.level && x.level <= s.level + 3);
  const rare = [
    { kind: 'stars', n: 5, cost: tag(3000) }, { kind: 'seed', cost: tag(5000) },
    ...(mould ? [{ kind: 'mould', id: mould.id, cost: tag(mould.cost * 0.7, 100) }] : []),
    ...(s.day >= 14 ? Object.keys(FILLINGS).map(id => ({ kind: 'syrup', id, n: PACK, cost: tag(FILLINGS[id].pack * 0.7) })) : []),
  ];
  const first = any(crates), list = [first, any(things), any(rare)];
  if (shares(s, 'quay') >= 1) list.push(any([...crates.filter(c => c !== first), ...rare.filter(c => c !== list[2])]));
  return list;
}

/** Why a crate can't be bought right now, or null when it can. */
export function cargoSnag(s, offer) {
  if (!offer || offer.gone) return 'gone';
  if (offer.kind === 'item' && s.pocket.length >= pocketRoom(s)) return 'pocket';
  if (offer.kind === 'seed' && s.pips.length + s.seeds.length >= 9) return 'house';
  if (offer.kind === 'mould' && offer.id in s.designs) return 'gone';
  return s.gold < offer.cost ? 'gold' : null;
}
export function buyCargo(s, i) {
  const offer = s.cargo?.list[i];
  if (cargoSnag(s, offer) || !pay(s, offer.cost)) return null;
  offer.gone = true;
  if (offer.kind === 'crate') s.stock[offer.what] += offer.n;
  if (offer.kind === 'item') s.pocket.push(offer.id);
  if (offer.kind === 'stars') s.stars += offer.n;
  if (offer.kind === 'seed') plant(s, 3, false, 200 + s.day);
  if (offer.kind === 'mould') s.designs[offer.id] = false;
  if (offer.kind === 'syrup') { s.syrup[offer.id] += offer.n; s.filling ??= offer.id; }
  return { quest: s.quest?.kind === 'cargo' ? finishQuest(s) : null };
}

/** The captain buys, at a fifth of the price, whatever would not keep until morning. */
export function surplus(s) {
  if (s.day < QUAY_DAY) return { n: 0, gold: 0 };
  const rate = shares(s, 'quay') >= 3 ? 0.4 : 0.2, rest = TYPES.flatMap(t => [...s.leftovers[t]].sort((a, b) => !!b.gold - !!a.gold).slice(keeps(s)));
  return { n: rest.length, gold: Math.round(rest.reduce((sum, c) => sum + priceNow(s) * (c.gold ? RULES.goldBonus : 1) * rate, 0) / 10) * 10 };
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

export const rewindPrice = s => shares(s, 'clock') >= 1 ? 2000 : 4000;
/** Back to the last time the shop was about to open. Only the fee is remembered. */
export function rewind(s) {
  if (!s.before || s.gold < rewindPrice(s)) return null;
  const back = mend(JSON.parse(s.before));
  back.gold = Math.max(0, back.gold - rewindPrice(s));
  back.phase = 'morning';
  back.before = null;
  return back;
}

/** Brings a shop that was saved by an earlier build up to date. */
function mend(s) {
  if (Array.isArray(s.upgrades)) { s.gear = Object.fromEntries(s.upgrades.map(id => [id, 1])); delete s.upgrades; }
  for (const [key, value] of Object.entries({ gear: {}, invest: {}, pocket: [], seen: {}, cargo: null, bloom: null })) s[key] ??= value;
  if (s.day >= QUAY_DAY && !s.cargo) s.cargo = { tide: tide(s), list: newCargo(s, rng(s, 7)) };
  return s;
}

export function load(text) {
  try { const s = JSON.parse(text); return s?.v === VERSION && s.day >= 1 && Array.isArray(s.pips) ? mend(s) : null; } catch { return null; }
}
