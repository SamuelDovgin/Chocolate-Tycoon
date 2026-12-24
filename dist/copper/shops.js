// The shops on the lane: what each one offers by day and after closing, and the pages behind those buttons.

import * as C from '../career.js';
import * as D from './deals.js';
import { GRADES } from './pips.js';
import { TYPES } from '../engine.js';
import { GUESTS, DESIGNS, UPGRADES, INGREDIENTS, FILLINGS, EXTRAS, ITEMS, MIXERS, PACK, TYPE_NAME, THANKS, APRON_DAY, SHARES, extraName } from '../data.js';
import { person, choc, icon, gear } from '../art.js';
import { sheet, num, toast, esc, calm } from '../stage.js';
import { sound } from '../audio.js';
import { closer, hearts } from '../cards.js';
import { visitsFrom } from '../edition.js';
import { roll } from './lesson.js';
import { desk } from './desk.js';
import { sellWork, workBack } from './works.js';
import { stamp, until } from './calendar.js';
import { arc, choices, shelf, head, price, facts, bar, act, why, rating, body, lacking, buying, selling, questDone } from './board.js';
import { moulds, pips, keep, mixerPic, mouldTile, mouldPanel, pipPanel, scores, piece } from './pages.js';
import { talk, tell, sure, note } from './talk.js';

const PLAIN = { pantry: 'the Pantry', dairy: 'the Dairy', glasshouse: 'the Glasshouse', atelier: 'the Atelier', sundries: 'Odds & Ends', clock: 'the Clock tower', nursery: 'the Nursery' };

/** The buttons of a shop: [key, name] and, if it can't be done just now, why not. */
function offers(s, p) {
  if (p.id === 'shop') return s.phase === 'evening' ? [['sleep', 'Next day'], ['save', 'Next day, and save']] : [['open', 'Open the shop'], ['moulds', 'Change chocolate'], ['pips', 'Change pips']];
  if (s.phase !== 'evening') return { dairy: [['bulk', 'Buy']], glasshouse: [['bulk', 'Buy']], atelier: [['buy', 'Buy'], ['sell', 'Sell'], ['learn', 'Learn']], clock: [['tickets', 'Tickets', 'The Professor sells tickets after closing.'], ['present', 'Give a present', 'After closing.'], ['invest', 'Invest', 'After closing.']] }[p.id] ?? [['buy', 'Buy'], ['sell', 'Sell']];
  const first = { clock: [['tickets', 'Tickets']], nursery: [['mate', 'Pairing']], atelier: [['draw', 'Designing']], bazaar: [['leftovers', 'Sell']] }[p.id] ?? [];
  const present = ['present', 'Give a present', s.day < visitsFrom ? `The neighbours like a visit from ${stamp(visitsFrom)}.` : TYPES.every(t => !s.leftovers[t].length) ? 'You have nothing left over tonight.' : ''];
  const from = Math.max(p.from, SHARES.from[p.id] ?? SHARES.fromElse);
  return [...first, present, ...(C.KEPT.includes(p.id) ? [['invest', 'Invest', C.sharesOpen(s, p.id) ? '' : `Nobody here is looking for a partner until ${stamp(from)}.`]] : [])];
}

/** Everything that can be done in a shop. Resolves to what the lane does next: 'open', 'sleep', 'save', { state } or nothing. */
export async function visit(s, save, p, news) {
  const pages = { buy: { pantry, sundries, atelier: rack, nursery, bazaar: stall }[p.id], sell: { pantry: cupboard, sundries: secondhand, atelier: oldMoulds, nursery: oldPips, bazaar: ownDesigns }[p.id], bulk: grower, learn, moulds: (...a) => moulds(a[0], a[1], { place: p }), pips: (...a) => pips(a[0], a[1], { place: p }), tickets, mate: pairing, draw: desk, leftovers, present, invest };
  for (;;) {
    const list = offers(s, p), pick = list.length === 1 ? list[0][0] : await choices(s, { place: p, list: () => offers(s, p), word: p.id === 'shop' && s.phase === 'evening' ? night(s) : '' });
    if (!pick) return undefined;
    if (pick === 'open') { if (await ready(s, save)) return 'open'; continue; }
    if (pick === 'sleep' || pick === 'save') return pick;
    const out = await pages[pick](s, save, p);
    await news?.();
    if (out?.state || out === 'bloom') return out;
    if (list.length === 1) return undefined;
  }
}

/** What the night does to the shop, in a line. */
function night(s) {
  const next = C.overnight(s), kept = TYPES.reduce((n, t) => n + next.shelf[t].length, 0), all = TYPES.reduce((n, t) => n + s.leftovers[t].length, 0), lost = Math.floor(s.stock.cream - next.cream);
  return [
    kept ? `${kept} chocolate${kept === 1 ? '' : 's'} will keep until morning${all > kept ? `, and ${all - kept} won’t` : ''}.` : '',
    lost > 0 && !C.freeStock(s) ? `${lost} cream will go off.` : '', s.hearts < 3 ? `You’ll have ${next.hearts} of 3 hearts.` : '', C.rentDue(s) ? 'The bank’s man is at the door.' : '',
  ].filter(Boolean).join(' ') || 'Everything is put away.';
}

/** Last look in the cupboard before opening. */
async function ready(s, save) {
  if (C.freeStock(s)) return true;
  const dry = C.outOf(s).map(id => extraName(id).toLowerCase()), { cost } = C.restock(s);
  if (!dry.length) delete s.seen.dry;
  else if (s.seen.dry !== dry.join()) {                       // said once, until something changes
    if (!await sure(`You’re out of ${dry.join(' and ')}. Your design will come out plain. Open anyway?`, { who: 'crumb' })) return false;
    s.seen.dry = dry.join();
  }
  if (!cost) return true;
  const pick = await note({ who: 'crumb', text: 'That won’t last a busy day. Open anyway?', answers: [['yes', 'Yes'], ['stock', `Stock up ${icon('coin')}${num(cost)}`, true], ['no', 'No', true]] });
  if (pick === 'stock') { if (lacking(s, cost)) return ready(s, save); C.buyRestock(s); sound('buy'); save(); return true; }
  return pick === 'yes';
}

// ---- buying ------------------------------------------------------------------------------

/** How many to buy, with a button on either side. */
const steps = (n, cost) => `<div class="steps"><button class="round" data-do="less" aria-label="One fewer"${n > 1 ? '' : ' disabled'}>−</button><b>${n}</b><button class="round" data-do="more" aria-label="One more"${n < 20 ? '' : ' disabled'}>+</button><span>${icon('coin')}${num(n * cost)}</span></div>`;

function pantry(s, save, p) {
  let n = 1;
  const cost = key => { const [kind, id] = key.split(':'); return kind === 'pack' ? C.packPrice(s, id) : kind === 'syrup' ? C.syrupPrice(s, id) : kind === 'bulk' ? D.bulk(s, 'pantry')[+id].cost : C.restock(s).cost; };
  return shelf(s, {
    title: 'Buy', place: p,
    list: () => [
      { key: 'today', pic: icon('basket'), name: 'Everything for today', mark: C.restock(s).cost ? '' : 'done' },
      ...Object.entries(INGREDIENTS).map(([k, x]) => ({ key: 'pack:' + k, pic: icon(k), name: x.name, count: Math.floor(s.stock[k]) })),
      ...(s.day >= 14 ? Object.keys(EXTRAS).map(k => ({ key: 'syrup:' + k, pic: icon(k), name: extraName(k), count: s.syrup[k] })) : []),
      ...D.bulk(s, 'pantry').map((lot, i) => ({ key: 'bulk:' + i, pic: icon('sugar'), name: `${lot.n} sugar`, mark: lot.open ? '' : '1 star', count: lot.n })),
    ],
    panel: x => {
      const [kind, id] = x.key.split(':'), { packs } = C.restock(s);
      if (kind === 'today') return head(x.pic, x.name) + `<p>${cost(x.key) ? 'As much as a busy day takes, on top of what you have.' : 'You’re set for today. Anything more is for the days after.'}</p>` + (cost(x.key) ? facts(Object.entries(packs).filter(e => e[1]).map(([k, m]) => [INGREDIENTS[k].name, m * PACK]), 'scores') + price(cost(x.key)) + act('Buy', 'buy', { off: s.gold < cost(x.key) }) : '');
      if (kind === 'bulk') return head(x.pic, x.name) + price(cost(x.key)) + '<p>By the hundred, for about half the price.</p>' + (x.mark ? why('For partners. It takes the Pantry’s first star.') : steps(n, cost(x.key)) + act('Buy', 'buy'));
      return head(x.pic, x.name, `In stock: ${x.count}`) + facts([[`${PACK} for`, `${num(cost(x.key))} gold`]]) + `<p>${kind === 'pack' ? INGREDIENTS[id].note : `${FILLINGS[id] ? 'Chocolates with it sell' : 'For your own designs. They sell'} for ${Math.round(EXTRAS[id].add * 100)}% more.`}</p>` + steps(n, cost(x.key)) + act('Buy', 'buy', { off: s.gold < n * cost(x.key) });
    },
    acts: {
      pick: (k, { pick }) => { pick(k); n = 1; sound('select'); },
      less: () => { n = Math.max(1, n - 1); sound('tap'); }, more: () => { n = Math.min(20, n + 1); sound('tap'); },
      buy: async (_, { item }) => {
        const [kind, id] = item.key.split(':'), m = kind === 'today' ? 1 : n;
        const f = { today: () => C.buyRestock(s), pack: () => C.buyPack(s, id, m), syrup: () => { for (let i = 0; i < m; i++) if (!C.buySyrup(s, id)) return i > 0; return true; }, bulk: () => { for (let i = 0; i < m; i++) if (!D.buyBulk(s, 'pantry', +id)) return i > 0; return true; } }[kind];
        if (await buying(s, save, m * cost(item.key), f)) n = 1;
      },
    },
  });
}

/** The Dairy and the Glasshouse sell what they grow by the hundred. */
function grower(s, save, p) {
  let n = 1;
  return shelf(s, {
    title: 'Buy', place: p,
    list: () => D.bulk(s, p.id).map((lot, i) => ({ key: 'lot' + i, i, lot, pic: icon(lot.what), name: `${lot.n} ${lot.what}`, count: lot.n, mark: lot.open ? '' : '1 star' })),
    panel: ({ lot, pic, name }) => head(pic, name[0].toUpperCase() + name.slice(1), `In stock: ${Math.floor(s.stock[lot.what])}`) + price(lot.cost) + facts([['At the Pantry', `${num(C.packPrice(s, lot.what) / PACK * lot.n)} gold`]])
      + `<p>${lot.what === 'cream' ? (C.overnight(s).cold === Infinity ? 'Your ice box keeps all of it.' : 'Cream goes off overnight without an ice box.') : 'Cocoa keeps.'}</p>` + (lot.open ? steps(n, lot.cost) + act('Buy', 'buy', { off: s.gold < n * lot.cost }) : why('For partners. It takes this shop’s first star.')),
    acts: {
      pick: (k, { pick }) => { pick(k); n = 1; sound('select'); },
      less: () => { n = Math.max(1, n - 1); sound('tap'); }, more: () => { n = Math.min(20, n + 1); sound('tap'); },
      buy: async (_, { item }) => { if (await buying(s, save, n * item.lot.cost, () => { for (let i = 0; i < n; i++) if (!D.buyBulk(s, p.id, item.i)) return i > 0; return true; })) n = 1; },
    },
  });
}

const SNAG = { gone: 'Sold out until tomorrow.', pocket: 'Your apron is full.', house: 'Your house is full. Twelve pips and seeds is all it holds.' };
function sundries(s, save, p) {
  const stars = C.stage(s, 'sundries'), star = n => `${n} star${n === 1 ? '' : 's'}`;
  return shelf(s, {
    title: 'Buy', place: p, bare: 'Everything in here is yours already.',
    list: () => [
      ...(s.day >= APRON_DAY ? Object.keys(ITEMS).map(id => ({ key: 'item:' + id, pic: icon(id), name: ITEMS[id].name, dim: C.itemSnag(s, id) === 'gone' })) : []),
      ...[
        ...MIXERS.filter(m => !s.mixers.includes(m.id)).map(m => ({ key: 'mixer:' + m.id, pic: mixerPic(m.id), name: m.name, level: m.level, mark: stars < m.stage ? star(m.stage) : s.level < m.level ? `${m.level}` : '' })),
        ...UPGRADES.filter(u => C.nextStep(s, u.id)).map(u => { const next = C.nextStep(s, u.id); return { key: 'gear:' + u.id, pic: gear(u.id, C.step(s, u.id)), name: next.name, level: next.level, mark: stars < (next.stage ?? 0) ? star(next.stage) : s.level < next.level ? `${next.level}` : s.day < C.gearDay(next) ? stamp(C.gearDay(next)).replace(/(\w{3})\w*$/, '$1') : '' }; }),
      ].sort((a, b) => !!a.mark - !!b.mark || a.level - b.level),
    ],
    panel: x => {
      const [kind, id] = x.key.split(':');
      if (kind === 'item') { const snag = C.itemSnag(s, id), cost = C.itemPrice(s, id); return head(x.pic, x.name, 'For your apron') + price(cost) + `<p>${ITEMS[id].text}</p>` + (SNAG[snag] ? why(SNAG[snag]) : act('Buy', 'buy', { off: s.gold < cost })) + why(C.pocketRoom(s) > 1 ? 'Your apron holds three.' : 'Without pockets you can carry one.'); }
      const locked = (stage, level, day = 1) => stars < stage ? `For partners. It takes ${star(stage)} here.` : s.level < level ? `For a shop of level ${level}.` : s.day < day ? `From ${stamp(day)}.` : '';
      if (kind === 'mixer') { const m = C.mixer(id), cost = D.mixerPrice(s, id), no = locked(m.stage, m.level); return head(x.pic, m.name, 'Mixer') + price(cost, m.level) + `<p>${m.good} ${m.bad}</p>` + (no ? why(no) : act('Buy', 'buy', { off: s.gold < cost })); }
      const next = C.nextStep(s, id), now = C.step(s, id), cost = C.stepPrice(s, id), no = locked(next.stage ?? 0, next.level, C.gearDay(next));
      return head(x.pic, next.name, 'For the shop') + price(cost, next.level) + `<p>${next.text}${now ? ` It takes the place of your ${C.upgrade(id).steps[now - 1].name.toLowerCase()}.` : ''}</p>` + (no ? why(no) : act('Buy', 'buy', { off: s.gold < cost }));
    },
    acts: { buy: async (_, { item }) => {
      const [kind, id] = item.key.split(':');
      if (kind === 'item') return void await buying(s, save, C.itemPrice(s, id), () => C.buyItem(s, id));
      if (kind === 'mixer') return void await buying(s, save, D.mixerPrice(s, id), () => D.buyMixer(s, id), { done: `${C.mixer(id).name} is on. You can change it in the menu, under Sundries.` });
      await buying(s, save, C.stepPrice(s, id), () => C.buyUpgrade(s, id));
    } },
  });
}

/** Moulds for sale at the Atelier. */
const rack = (s, save, p) => shelf(s, {
  title: 'Buy', place: p, bare: 'You have every mould there is.',
  list: () => DESIGNS.filter(d => !(d.id in s.designs)).map(d => mouldTile(s, d.id, { mark: s.level < d.level ? String(d.level) : '' })),
  panel: x => { const cost = C.mouldPrice(s, x.key); return mouldPanel(s, x.key, cost) + (x.mark ? why(`For a shop of level ${x.mark}.`) : '<p>You learn it before you use it.</p>' + act('Buy', 'buy', { off: s.gold < cost })); },
  acts: { buy: async (_, { item }) => { if (await buying(s, save, C.mouldPrice(s, item.key), () => C.buyDesign(s, item.key), { done: 'Bought. Now learn it.' })) return learn(s, save, p, item.key); } },
});

function nursery(s, save, p) {
  return shelf(s, {
    title: 'Buy', place: p,
    list: () => [
      ...s.market.map(x => ({ key: String(x.id), x, pic: body(x), name: x.name, mark: x.level > s.level ? String(x.level) : '' })),
      ...D.SEEDS.map(([grade, stars]) => ({ key: 'seed:' + grade, grade, stars, pic: icon('seed'), name: GRADES[grade].name, mark: C.stage(s, 'nursery') < stars ? `${stars} star${stars > 1 ? 's' : ''}` : '' })),
    ],
    panel: x => {
      const cost = x.x ? C.pipPrice(s, x.x) : D.seedPrice(s, x.grade), full = !C.roomForPip(s) ? why(SNAG.house) : '';
      return x.x ? pipPanel(x.x, cost) + (full || act('Buy', 'buy', { off: s.gold < cost }))
        : head(x.pic, x.name, `Sprouts in ${C.sprout(s)} days`) + price(cost) + `<p>${GRADES[x.grade].text}</p>` + (x.mark ? why(`For partners. It takes ${x.mark} here.`) : full || act('Buy', 'buy', { off: s.gold < cost }));
    },
    acts: { buy: async (_, { item }) => void await (item.x ? buying(s, save, C.pipPrice(s, item.x), () => C.buyPip(s, item.x.id), { done: `${item.x.name} moves in. Put it to work in the menu, under Pips.` }) : buying(s, save, D.seedPrice(s, item.grade), () => D.buySeed(s, item.grade), { done: `It sprouts in ${C.sprout(s)} days.` })) },
  });
}

const CARGO = {
  crate: o => [icon(o.what), `${o.n} ${o.what}`, `Mrs. Crumb would ask ${num(o.was)} gold.`],
  item: o => [icon(o.id), ITEMS[o.id].name, `${ITEMS[o.id].text} It goes in your apron.`],
  stars: o => [icon('star'), `${o.n} stars`, 'They fell on the deck one clear night.'],
  seed: (o, s) => [icon('seed'), 'A fine seed', `From somewhere warm. It sprouts in ${C.sprout(s)} days.`],
  mould: (o, s) => [choc(o.id, 'milk'), `${C.design(o.id).name} mould`, `Sells for ${num(C.sellsFor(s, C.design(o.id).price))}, and you needn’t wait for level ${C.design(o.id).level}. You still have to learn it.`],
  syrup: o => [icon(o.id), `${FILLINGS[o.id].name} syrup`, `${o.n} portions, cheaper than at the Pantry.`],
};
function stall(s, save, p) {
  return shelf(s, {
    title: 'Buy', place: p,
    list: () => s.cargo.list.map((o, i) => { const [pic, name, text] = CARGO[o.kind](o, s); return { key: 'c' + i, i, o, pic, name, text, dim: o.gone }; }),
    panel: x => { const snag = x.o.gone ? 'gone' : C.cargoSnag(s, x.o); return head(x.pic, x.name[0].toUpperCase() + x.name.slice(1)) + price(x.o.cost) + `<p>${x.text}</p>` + (snag === 'gone' ? why('Sold.') : SNAG[snag] ? why(SNAG[snag]) : act('Buy', 'buy', { off: s.gold < x.o.cost })) + why(`New stock ${until(C.nextTide(s) - s.day)}.`); },
    acts: { buy: async (_, { item }) => { const out = await buying(s, save, item.o.cost, () => C.buyCargo(s, item.i)); await questDone(out?.quest); } },
  });
}

// ---- selling -----------------------------------------------------------------------------

const cupboard = (s, save, p) => shelf(s, {
  title: 'Sell', place: p, bare: 'Your cupboard is bare.',
  list: () => [
    ...Object.keys(INGREDIENTS).filter(k => D.resale(s, k).gold > 0 && !C.freeStock(s)).map(k => ({ key: k, pic: icon(k), name: INGREDIENTS[k].name, count: Math.floor(s.stock[k]), ...D.resale(s, k) })),
    ...Object.keys(EXTRAS).filter(k => s.syrup[k]).map(k => ({ key: k, pic: icon(k), name: extraName(k), count: s.syrup[k], n: Math.min(PACK, s.syrup[k]), gold: D.syrupBack(s, k), syrup: true })),
  ],
  panel: x => head(x.pic, x.name, `In stock: ${x.count}`) + facts([[`Mrs. Crumb takes ${x.n} for`, `${num(x.gold)} gold`]]) + act(`Sell ${x.n}`, 'sell'),
  acts: { sell: async (_, { item }) => void await selling(save, item.gold, () => item.syrup ? D.sellSyrup(s, item.key) : D.sellPack(s, item.key), { text: `Sell ${item.n} for ${num(item.gold)} gold?` }) },
});

const secondhand = (s, save, p) => shelf(s, {
  title: 'Sell', place: p, bare: 'Nothing here that Otto could use.',
  list: () => [
    ...(s.gifts ? [{ key: 'gift', pic: icon('gift'), name: 'Gift box', count: s.gifts, gold: D.BOX, text: 'He doesn’t ask what’s inside.', f: () => D.sellBox(s) }] : []),
    ...s.pocket.map((id, i) => ({ key: 'item' + i, pic: icon(id), name: ITEMS[id].name, gold: D.itemBack(s, id), text: ITEMS[id].text, f: () => D.sellItem(s, i) })),
    ...s.mixers.filter(id => D.mixerBack(id)).map(id => ({ key: id, pic: mixerPic(id), name: C.mixer(id).name, gold: D.mixerBack(id), text: C.mixer(id).good, mark: s.mixer === id ? 'on' : '', f: () => D.sellMixer(s, id) })),
  ],
  panel: x => head(x.pic, x.name) + price(x.gold) + `<p>${x.text}</p>` + (x.mark ? why('In use.') : act('Sell', 'sell')),
  acts: { sell: async (_, { item }) => void await selling(save, item.gold, item.f) },
});

const oldMoulds = (s, save, p) => shelf(s, {
  title: 'Sell', place: p,
  list: () => DESIGNS.filter(d => d.id in s.designs).map(d => mouldTile(s, d.id, { mark: D.mouldInUse(s, d.id) ? 'on' : s.designs[d.id] ? '' : 'learn' })),
  panel: x => mouldPanel(s, x.key, D.mouldBack(x.key)) + (x.mark === 'on' ? why('In use.') : act('Sell', 'sell')),
  acts: { sell: async (_, { item }) => void await selling(save, D.mouldBack(item.key), () => D.sellMould(s, item.key), { text: `Sell the ${item.name} for ${num(D.mouldBack(item.key))} gold? You would have to buy and learn it again.` }) },
});

/** The Captain also takes chocolates you designed, and sells them on wherever the Salty Biscuit goes next. */
const ownDesigns = (s, save, p) => shelf(s, {
  title: 'Sell', place: p, bare: 'The Captain buys chocolates you have designed. You draw them at the Atelier, after closing.',
  list: () => s.works.map(w => mouldTile(s, w.id, { mark: s.trio.includes(w.id) ? 'on' : '' })),
  panel: x => mouldPanel(s, x.key) + (x.mark ? why('In use.') : act('Sell', 'sell')),
  acts: { sell: async (_, { item }) => { const gold = workBack(C.mould(s, item.key)); await selling(save, gold, () => sellWork(s, item.key), { text: `Sell the design ${esc(item.name)} for ${num(gold)} gold? You won’t get it back.`, who: 'brine' }); } },
});

const oldPips = (s, save, p) => shelf(s, {
  title: 'Sell', place: p,
  list: () => [
    ...s.pips.map(x => ({ key: String(x.id), x, pic: body(x), name: x.name, mark: s.team.includes(x.id) ? 'on' : '' })),
    ...s.seeds.map((seed, i) => ({ key: 'seed' + i, i, seed, pic: icon('seed'), name: GRADES[seed.grade].name })),
  ],
  panel: ({ x, seed, name }) => x ? pipPanel(x, D.pipBack(x)) + (s.team.includes(x.id) ? why('It works for you.') : s.pips.length <= 3 ? why('You need three.') : act('Sell', 'sell'))
    : head(icon('seed'), name, `Sprouts ${until(seed.day - s.day)}`) + price(D.seedBack(seed)) + act('Sell', 'sell'),
  acts: { sell: async (_, { item }) => void await (item.x ? selling(save, D.pipBack(item.x), () => D.sellPip(s, item.x.id), { text: `Let ${item.x.name} go for ${num(D.pipBack(item.x))} gold? There’s always room in the Nursery garden.` }) : selling(save, D.seedBack(item.seed), () => D.sellSeed(s, item.i))) },
});

/** The Captain buys what you couldn't sell, after closing. */
function leftovers(s, save, p) {
  const spare = D.spare(s);
  return shelf(s, {
    title: 'Sell', place: p, bare: 'Nothing left over tonight.',
    list: () => TYPES.flatMap(t => [false, true].map(gold => ({ t, gold, pile: s.leftovers[t].filter(c => !!c.gold === gold) }))).filter(x => x.pile.length)
      .map(({ t, gold, pile }) => ({ key: t + (gold ? ' gold' : ''), t, gold, pile, pic: piece(s, pile[0], t), name: gold ? `Golden ${t}` : TYPE_NAME[t], count: pile.length })),
    panel: x => { const extra = D.spare(s)[x.t], sum = extra.reduce((n, c) => n + D.leftoverBack(s, c), 0); return head(x.pic, x.name, `${x.count} left over`) + facts([['The Captain gives', `${num(D.leftoverBack(s, x.pile[0]))} each`]])
      + `<p>${extra.length ? `${extra.length} of your ${x.t} chocolates won’t keep until morning.` : 'What’s left will keep until morning.'}</p><div class="pair">${act('Sell one', 'one')}${extra.length > 1 ? act(`Sell those ${extra.length} ${icon('coin')}${num(sum)}`, 'spare', { plain: true }) : ''}</div>`; },
    acts: { one: (_, { item }) => sold(D.sellLeftovers(s, item.t)), spare: (_, { item }) => sold(D.sellLeftovers(s, item.t, true)) },
  });
  function sold(out) { sound(out ? 'coins' : 'no'); if (out) { save(); toast(`You got ${num(out.gold)} gold.`, { ms: 1500 }); } }
}

// ---- the Atelier -------------------------------------------------------------------------

const learn = (s, save, p, at) => shelf(s, {
  title: 'Learn', place: p, at, bare: 'You know every mould you have.',
  list: () => DESIGNS.filter(d => s.designs[d.id] === false).map(d => mouldTile(s, d.id, { mark: 'learn' })),
  panel: x => mouldPanel(s, x.key) + '<p>Roll a pip once around it, or let Fern do it for you.</p>' + act('Learn', 'learn'),
  acts: { learn: async (_, { item, paint }) => {
    const id = item.key, gold = C.lessonPrice(s, id), stars = C.lessonStars(id);
    const way = await choices(s, { place: p, title: item.name, list: () => [['fun', `The fun way ${icon('coin')}${num(gold)}`], ['fast', `The fast way ${icon('star')}${stars}`]] });
    if (!way) return;
    let out = null;
    if (way === 'fun') {
      if (lacking(s, gold) || !await sure(`A try costs ${num(gold)} gold. Shall we?`, { who: 'fern' }) || !C.payLesson(s, id)) return;
      sound('buy');
      save();
      paint();
      if (!await roll(s, save, id)) { await tell('Not this time. Fern melts it down, and you can try again.', { who: 'fern' }); return; }
      out = C.learn(s, id);
    } else {
      if (lacking(s, 0, stars) || !await sure(`You have ${s.stars} stars. Fern asks for ${stars} of them.`, { who: 'fern' })) return;
      out = C.learn(s, id, true);
    }
    if (!out) return;
    save();
    paint();
    sound('level');
    await tell(`You know the ${C.design(id).name} by heart. It sells for ${num(C.sellsFor(s, C.design(id).price))}${s.trio.includes(id) ? ', and it’s in the machine already' : ''}.`, { pic: choc(id, 'milk') });
    await questDone(out.quest);
  } },
});

// ---- the Nursery, after closing ----------------------------------------------------------

/** Choose two, see what they would leave, and pair them. */
function pairing(s, save, p) {
  let two = [], made = null;
  const of = id => s.pips.find(x => String(x.id) === id);
  return shelf(s, {
    title: 'Pairing', place: p,
    list: () => [
      ...s.pips.map(x => ({ key: String(x.id), x, pic: body(x), name: x.name, mark: two.includes(String(x.id)) ? 'on' : '', dim: D.busy(s, x) > 0 })),
      ...s.seeds.map((seed, i) => ({ key: 'seed' + i, seed, pic: icon('seed'), name: GRADES[seed.grade].name, count: seed.day - s.day, mark: seed === made ? 'new' : '' })),
    ],
    panel: ({ x, seed, name }) => {
      const [a, b] = two.map(of);
      if (a && b) {
        const odds = D.chances(s, a, b), cost = D.mateCost(s, a, b);
        return `<div class="couple">${[a, b].map(q => `<div>${body(q)}<b>${q.name}</b><small>Level ${q.level}</small></div>`).join(icon('heart'))}</div>`
          + facts(Object.entries(odds).filter(e => e[1] >= 0.5).map(([g, n]) => [GRADES[g].name, `${Math.round(n)}%`]), 'odds') + price(cost)
          + (C.roomForPip(s) ? `<div class="pair">${act('Pair them', 'mate', { off: s.gold < cost })}${act('Cancel', 'clear', { plain: true })}</div>` : why(SNAG.house));
      }
      if (seed) return head(icon('seed'), name, `Sprouts on ${stamp(seed.day)}`) + `<p>${GRADES[seed.grade].text}</p>`;
      const rest = D.busy(s, x);
      return head(body(x), x.name, `Level ${x.level}`) + scores(x) + (rest ? why(`Waits for its seed until ${stamp(s.day + rest)}.`) : a === x ? why('Now choose another.') : act(a ? `Pair with ${a.name}` : 'Choose', 'choose'));
    },
    acts: {
      pick: (k, { pick }) => { if (two.length === 2) two = []; pick(k); sound('select'); },
      choose: (_, { item }) => { two.push(item.key); sound('select'); },
      clear: () => { two = []; sound('tap'); },
      mate: async (_, { pick }) => {
        const [a, b] = two.map(of), cost = D.mateCost(s, a, b);
        if (lacking(s, cost) || !await sure(`Pair ${a.name} and ${b.name} for ${num(cost)} gold?`, { who: 'pepper' })) return;
        made = D.mate(s, a.id, b.id);
        two = [];
        if (!made) return void sound('no');
        save();
        await flash();
        pick('seed' + s.seeds.indexOf(made));
        sound(made.grade === 'golden' ? 'golden' : 'star');
      },
    },
  });
}
/** The room goes white for a moment. */
async function flash() {
  const node = document.createElement('div');
  node.className = 'flash';
  document.getElementById('stage').append(node);
  sound('swap');
  await new Promise(f => setTimeout(f, calm() ? 0 : 700));
  node.classList.add('out');
  setTimeout(() => node.remove(), 300);
}

// ---- the Clock tower ---------------------------------------------------------------------

async function tickets(s, save, p) {
  let state = null;
  await shelf(s, {
    title: 'Tickets', place: p,
    list: () => D.TICKETS.map(t => { const x = D.ticket(s, t.id); return { key: t.id, x, pic: `<span class="ticket t-${t.id}">${icon('watch')}<em>${t.back ? `−${t.back}` : '1st'}</em></span>`, name: t.name, mark: x.snag === 'stage' ? `${t.stars} star${t.stars > 1 ? 's' : ''}` : '', dim: x.snag === 'none' }; }),
    panel: ({ x, pic, mark }) => {
      const then = s.history.find(d => d.day === x.day);
      return head(pic, x.name, x.snag === 'none' ? '' : `The morning of ${stamp(x.day)}`) + price(x.fee)
        + (mark ? why(`For partners. It takes ${mark} here.`) : x.snag === 'none' ? why('There’s no such morning in the drawer.')
          : `<p>${then ? `You sold ${num(then.sales)} that day, rank ${then.rank}. ` : ''}Everything since will not have happened.</p>` + act('Travel', 'ride', { off: s.gold < x.fee }));
    },
    acts: { ride: async (_, { item, done }) => {
      const { x } = item;
      if (lacking(s, x.fee) || !await sure(`Go back to the morning of ${stamp(x.day)}?`, { who: 'tock' })) return;
      state = D.ride(s, x.id);
      if (state) { await flash(); done(); }
    } },
  });
  return state && { state };
}

// ---- presents and partners ---------------------------------------------------------------

/** A chocolate for a neighbour. At the stall you also meet the two who have no shop of their own. */
async function present(s, save, p) {
  const who = GUESTS.filter(g => g.place === p.id || p.id === 'bazaar' && !g.place && g.from <= s.day);
  let id = who[0].id;
  if (who.length > 1) {
    id = await sheet({
      cls: 'board picker', label: 'A present for…',
      draw: () => `${closer}<div><p class="word">A present for…</p><div class="faces">${who.map(g => `<button data-do="close:${g.id}"${s.visited.includes(g.id) ? ' class="seen"' : ''}>${person(g.id)}<small>${g.name}</small></button>`).join('')}</div></div>${arc(s, p)}`,
    });
    if (!id) return;
  }
  const g = C.guest(id);
  if (s.visited.includes(id)) { await tell(`You’ve been to see ${g.name} tonight. Come back tomorrow.`, { who: id }); return; }
  let got = null;
  await shelf(s, {
    title: 'Give a present', place: p, bare: 'You have nothing left over tonight.',
    list: () => TYPES.filter(t => s.leftovers[t].length).map(t => { const golden = s.leftovers[t].some(c => c.gold), c = s.leftovers[t].find(x => !!x.gold === golden); return { key: t, golden, pic: piece(s, c, t), name: golden ? `Golden ${t}` : TYPE_NAME[t], count: s.leftovers[t].length }; }),
    panel: x => { const taste = C.tasteOf(s, g); return head(x.pic, x.name, `${x.count} left over`) + facts([['For', g.name], ['Friendship', hearts(C.friendship(s, id))], taste && ['Likes', TYPE_NAME[taste]]]) + act(`${icon('gift')}Give it`, 'give'); },
    acts: { give: async (_, { item, done }) => { if (!await sure(`Give ${g.name} the ${item.golden ? 'golden' : item.name.toLowerCase()} chocolate?`, { who: id })) return; got = C.giveTo(s, id, item.key); if (got) { sound(got.golden ? 'golden' : got.likes ? 'cool' : 'bad'); save(); done(); } } },
  });
  if (!got) return;
  await talk([[id, got.golden ? 'A golden one? For me?' : THANKS[id][got.likes ? 0 : 1]]]);
  if (got.up) await tell(`You and ${g.name} are closer friends now. Expect more visits, and better tips.`, { who: id });
}

/** Any sum, any evening. The stars come at set amounts. */
async function invest(s, save, p) {
  let sum = 0, bloom = false;
  const most = () => Math.max(0, Math.min(s.gold, 4e6 - D.fund(s, p.id).have));
  await sheet({
    cls: 'board invest', label: `Invest in ${p.name}`,
    draw: () => {
      const f = D.fund(s, p.id), lines = D.perks(p.id);
      return `${closer}<h2 class="tab">${p.name}</h2><span class="keeperpic">${person(p.keeper, 'happy')}</span>
<div class="fund"><p><b>Invest</b>${rating(f.stars)}</p>${bar(f.share, f.to ? `${num(f.have)} of ${num(f.to)}` : `${num(f.have)}, all five`)}</div>
<div class="sum">${f.to ? `<label class="hidden" for="sum">Gold to invest</label><input id="sum" inputmode="numeric" pattern="[0-9]*" maxlength="7" autocomplete="off" enterkeyhint="done" value="${sum || ''}" placeholder="0">
<div class="quick">${[1000, 10000, 100000].map(n => `<button class="btn plain small" data-do="add:${n}">+${num(n)}</button>`).join('')}<button class="btn plain small" data-do="star">Next ${icon('star')}</button></div>
<div class="pair"><button class="btn" data-do="invest">Invest</button><button class="btn plain" data-do="close">Cancel</button></div>` : '<p>All five stars are lit. There’s nothing left to improve.</p>'}</div>
<ol class="perks">${lines.map((text, i) => text ? `<li class="${i < f.stars ? 'on' : ''}"><b>${i + 1}${icon('star')}</b>${text}</li>` : '').join('')}<li class="every">Every star takes a twentieth off the prices here.</li></ol>${arc(s, p)}`;
    },
    acts: {
      add: n => { sum = Math.min(most(), read() + +n); sound('tap'); },
      star: () => { sum = Math.min(most(), D.fund(s, p.id).missing); sound('tap'); },
      invest: async (_, { done }) => {
        sum = read();
        if (!sum) { sound('no'); toast('How much?', { ms: 1400 }); return 'stay'; }
        if (lacking(s, sum)) return 'stay';
        const out = D.invest(s, p.id, sum);
        if (!out) return void sound('no');
        sum = 0;
        save();
        sound(out.up ? 'level' : 'coins');
        const perk = out.up ? D.perks(p.id)[out.stars - 1] : '';
        await tell(`You put ${num(out.gold)} gold into ${PLAIN[p.id]}.${out.up ? ` It has ${out.stars} star${out.stars > 1 ? 's' : ''} now. ${perk ?? 'Everything here costs a little less.'}` : ''}`, { who: p.keeper });
        await questDone(out.quest);
        if (out.bloom) { bloom = true; done(); }
      },
    },
  });
  return bloom ? 'bloom' : undefined;
  function read() { return Math.min(most(), Math.floor(+(document.getElementById('sum')?.value.replace(/\D/g, '') ?? 0)) || 0); }
}
