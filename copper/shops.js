// The shops on the lane: what each one offers by day and after closing, and the pages behind those buttons.

import * as C from '../career.js';
import * as D from './deals.js';
import { TYPES } from '../engine.js';
import { GUESTS, PLACES, DESIGNS, UPGRADES, INGREDIENTS, FILLINGS, EXTRAS, ITEMS, MIXERS, STAGES, PACK, TYPE_NAME, THANKS, APRON_DAY, SHARES, extraName } from '../data.js';
import { GRADES } from './pips.js';
import { person, choc, icon, egg } from '../art.js';
import { sheet, num, toast, esc, calm } from '../stage.js';
import { sound } from '../audio.js';
import { closer } from '../cards.js';
import { visitsFrom } from '../edition.js';
import { roll } from './lesson.js';
import { desk } from './desk.js';
import { sellWork, workBack } from './works.js';
import { stamp, until } from './calendar.js';
import { arc, choices, shelf, head, price, facts, bar, act, why, pros, change, rating, body, lacking, buying, selling, questDone } from './board.js';
import { moulds, pips, mixerPic, fitted, mouldTile, mouldPanel, pipPanel, seedPanel, tooGood, scores, piece, spoils, extraText, loves, atFerns } from './pages.js';
import { talk, tell, sure, note } from './talk.js';

const PLAIN = { pantry: 'the Pantry', dairy: 'the Dairy', glasshouse: 'the Glasshouse', atelier: 'the Atelier', sundries: 'Odds & Ends', clock: 'the Clock tower', nursery: 'the Nursery' };

/** The day from which you can invest in a shop. */
const opens = place => Math.max(PLACES.find(p => p.id === place).from, SHARES.from[place] ?? SHARES.fromElse);
/** Why a shop won't sell something yet: it needs stars, or your shop a level. Says what to do about it. */
function locked(s, place, { stars = 0, level = 1, day = 1 }) {
  const all = `${stars} star${stars > 1 ? 's' : ''}`;
  if (C.stage(s, place) < stars) return C.sharesOpen(s, place) ? `Locked until this shop has ${all}. For that, invest ${num(STAGES[stars - 1] - D.fund(s, place).have)} more gold here in the evening.` : `Locked until this shop has ${all}. You can invest here from ${stamp(opens(place))}.`;
  return s.level < level ? `Locked until your shop is level ${level}. It’s level ${s.level} now.` : s.day < day ? `On sale from ${stamp(day)}.` : '';
}
/** The same on the corner of a tile, in a word. */
const lockMark = (s, place, { stars = 0, level = 1, day = 1 }) => C.stage(s, place) < stars ? 'Invest' : s.level < level ? `Level ${level}` : s.day < day ? stamp(day).replace(/(\w{3})\w*$/, '$1') : '';

/** The buttons of a shop: [key, name] and, if it can't be done just now, why not. */
function offers(s, p) {
  if (p.id === 'shop') return s.phase === 'evening' ? [['sleep', 'Next day'], ['save', 'Next day, and save']] : [['open', 'Open the shop'], ['moulds', 'Change chocolate'], ['pips', 'Change pips']];
  if (s.phase !== 'evening') return { dairy: [['bulk', 'Buy']], glasshouse: [['bulk', 'Buy']], atelier: [['buy', 'Buy'], ['sell', 'Sell'], ['learn', 'Learn']], clock: [['tickets', 'Tickets', 'Come back in the evening, after your shop has closed.'], ['present', 'Give a present', 'You can do that in the evening.'], ['invest', 'Invest', 'You can do that in the evening.']] }[p.id] ?? [['buy', 'Buy'], ['sell', 'Sell']];
  const first = { clock: [['tickets', 'Tickets']], nursery: [['mate', 'Pairing']], atelier: [['draw', 'Designing']], bazaar: [['leftovers', 'Sell']] }[p.id] ?? [];
  const present = ['present', 'Give a present', s.day < visitsFrom ? `You can give presents from ${stamp(visitsFrom)}.` : TYPES.every(t => !s.leftovers[t].length) ? 'You have nothing left over tonight.' : ''];
  return [...first, present, ...(C.KEPT.includes(p.id) ? [['invest', 'Invest', C.sharesOpen(s, p.id) ? '' : `You can invest here from ${stamp(opens(p.id))}.`]] : [])];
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

/** What the night does to the shop, in a line. Chocolates that won't keep are only mentioned while something can be done with them. */
function night(s) {
  const next = C.overnight(s), gone = Object.values(D.spare(s)).flat().length, lost = Math.floor(s.stock.cream - next.cream);
  const ways = gone ? D.outlets(s).map(way => ({ sell: `sell ${gone === 1 ? 'it' : 'them'} at the Flea market`, give: gone === 1 ? 'give it to a neighbour' : 'give them to the neighbours' })[way]) : [];
  return [
    ways.length ? `${gone} chocolate${gone === 1 ? '' : 's'} won’t keep until tomorrow. You can still ${ways.join(' or ')}.` : '',
    lost > 0 && !C.freeStock(s) ? `${lost} cream will spoil.` : '', s.hearts < 3 ? `You’ll start with ${next.hearts} of 3 hearts.` : '', C.rentDue(s) ? 'The rent for this month is due tonight.' : '',
  ].filter(Boolean).join(' ') || 'Everything is put away.';
}

/** Last look in the cupboard before opening. */
async function ready(s, save) {
  if (C.freeStock(s)) return true;
  const ask = (text, cost) => note({ who: 'crumb', text: `${text} Open anyway?`, answers: [['yes', 'Yes'], ['stock', `Stock up ${icon('coin')}${num(cost)}`, true], ['no', 'No', true]] });
  const dry = C.outOf(s), { cost } = C.restock(s);
  if (!dry.length) delete s.seen.dry;
  else if (s.seen.dry !== dry.join()) {                       // said once, until something changes
    const names = dry.map(id => extraName(id).toLowerCase()), price = dry.reduce((n, id) => n + C.syrupPrice(s, id), 0);
    const pick = await ask(`You’re out of ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}. Your chocolates will come out without ${names.length > 1 ? 'them' : 'it'}, and sell for less.`, price);
    if (pick === 'stock') { if (lacking(s, price)) return ready(s, save); for (const id of dry) C.buySyrup(s, id); sound('buy'); save(); }
    else if (pick === 'yes') s.seen.dry = dry.join();
    else return false;
  }
  if (!cost) return true;
  const pick = await ask('That won’t last a busy day.', cost);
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
      ...D.bulk(s, 'pantry').map((lot, i) => ({ key: 'bulk:' + i, pic: icon('sugar'), name: `${lot.n} sugar`, lot, mark: lockMark(s, 'pantry', lot), count: lot.n })),
    ],
    panel: x => {
      const [kind, id] = x.key.split(':'), { packs } = C.restock(s);
      if (kind === 'today') return head(x.pic, x.name) + `<p>${cost(x.key) ? 'What you still need for a busy day:' : 'You have enough for a busy day.'}</p>` + (cost(x.key) ? facts(Object.entries(packs).filter(e => e[1]).map(([k, m]) => [INGREDIENTS[k].name, m * PACK]), 'scores') + price(cost(x.key)) + act('Buy', 'buy', { off: s.gold < cost(x.key) }) : '');
      if (kind === 'bulk') return head(x.pic, x.name, `In stock: ${Math.floor(s.stock.sugar)}`) + price(cost(x.key)) + facts([['Usual price', `${num(C.packPrice(s, 'sugar') / PACK * x.lot.n)} gold`]]) + (x.mark ? why(locked(s, 'pantry', x.lot)) : steps(n, cost(x.key)) + act('Buy', 'buy', { off: s.gold < n * cost(x.key) }));
      return head(x.pic, x.name, `In stock: ${x.count}`) + facts([[`${PACK} for`, `${num(cost(x.key))} gold`]]) + `<p>${kind === 'pack' ? `${INGREDIENTS[id].note} ${spoils(s, id)}` : extraText(id)}</p>` + steps(n, cost(x.key)) + act('Buy', 'buy', { off: s.gold < n * cost(x.key) });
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
    list: () => D.bulk(s, p.id).map((lot, i) => ({ key: 'lot' + i, i, lot, pic: icon(lot.what), name: `${lot.n} ${lot.what}`, count: lot.n, mark: lockMark(s, p.id, lot) })),
    panel: ({ lot, pic, name }) => head(pic, name[0].toUpperCase() + name.slice(1), `In stock: ${Math.floor(s.stock[lot.what])}`) + price(lot.cost) + facts([['Price at the Pantry', `${num(C.packPrice(s, lot.what) / PACK * lot.n)} gold`]])
      + `<p>${spoils(s, lot.what)}</p>` + (lot.open ? steps(n, lot.cost) + act('Buy', 'buy', { off: s.gold < n * lot.cost }) : why(locked(s, p.id, lot))),
    acts: {
      pick: (k, { pick }) => { pick(k); n = 1; sound('select'); },
      less: () => { n = Math.max(1, n - 1); sound('tap'); }, more: () => { n = Math.min(20, n + 1); sound('tap'); },
      buy: async (_, { item }) => { if (await buying(s, save, n * item.lot.cost, () => { for (let i = 0; i < n; i++) if (!D.buyBulk(s, p.id, item.i)) return i > 0; return true; })) n = 1; },
    },
  });
}

const SNAG = { gone: 'Sold out until tomorrow.', pocket: 'Your apron is full. Use something first.', house: 'You have no room. There is space for 12 pips and eggs.' };
function sundries(s, save, p) {
  const needs = (x, day) => ({ stars: x.stage, level: x.level, day });
  return shelf(s, {
    title: 'Buy', place: p, bare: 'Everything in here is yours already.',
    list: () => [
      ...(s.day >= APRON_DAY ? Object.keys(ITEMS).map(id => ({ key: 'item:' + id, pic: icon(id), name: ITEMS[id].name, dim: C.itemSnag(s, id) === 'gone' })) : []),
      ...[
        ...MIXERS.filter(m => !s.mixers.includes(m.id)).map(m => ({ key: 'mixer:' + m.id, pic: mixerPic(m.id), name: m.name, level: m.level, mark: lockMark(s, 'sundries', needs(m)) })),
        ...UPGRADES.filter(u => C.nextStep(s, u.id)).map(u => { const next = C.nextStep(s, u.id); return { key: 'gear:' + u.id, pic: fitted(u.id, C.step(s, u.id)), name: next.name, level: next.level, mark: lockMark(s, 'sundries', needs(next, C.gearDay(next))) }; }),
      ].sort((a, b) => !!a.mark - !!b.mark || a.level - b.level),
    ],
    panel: x => {
      const [kind, id] = x.key.split(':');
      if (kind === 'item') { const snag = C.itemSnag(s, id), cost = C.itemPrice(s, id); return head(x.pic, x.name, 'Works once') + price(cost) + `<p>${ITEMS[id].text}</p>` + (SNAG[snag] ? why(SNAG[snag]) : act('Buy', 'buy', { off: s.gold < cost })) + why(`Tap it while the shop is open to use it. ${C.pocketKeeps(s) ? `You can carry ${C.pocketRoom(s)}, and keep what you don’t use.` : 'You can carry 1. If you don’t use it today, it’s gone at closing time.'}`); }
      if (kind === 'mixer') { const m = C.mixer(id), cost = D.mixerPrice(s, id), no = locked(s, 'sundries', needs(m)); return head(x.pic, m.name, 'Mixer') + price(cost, m.level) + pros(m) + (no ? why(no) : act('Buy', 'buy', { off: s.gold < cost }) + why('Switch mixers any morning in Menu, Sundries.')); }
      const next = C.nextStep(s, id), now = C.step(s, id), cost = C.stepPrice(s, id), no = locked(s, 'sundries', needs(next, C.gearDay(next)));
      return head(x.pic, next.name, 'Works every day') + price(cost, next.level) + `<p>${next.text}${now ? ` Replaces your ${C.upgrade(id).steps[now - 1].name.toLowerCase()}.` : ''}</p>` + (no ? why(no) : act('Buy', 'buy', { off: s.gold < cost }));
    },
    acts: { buy: async (_, { item }) => {
      const [kind, id] = item.key.split(':');
      if (kind === 'item') return void await buying(s, save, C.itemPrice(s, id), () => C.buyItem(s, id));
      if (kind === 'mixer') return void await buying(s, save, D.mixerPrice(s, id), () => D.buyMixer(s, id), { done: `You’re using ${C.mixer(id).name} now. You can switch in the menu, under Sundries.` });
      await buying(s, save, C.stepPrice(s, id), () => C.buyUpgrade(s, id));
    } },
  });
}

/** Moulds for sale at the Atelier. */
const rack = (s, save, p) => shelf(s, {
  title: 'Buy', place: p, bare: 'You have every mould there is.',
  list: () => DESIGNS.filter(d => !(d.id in s.designs)).map(d => mouldTile(s, d.id, { mark: lockMark(s, 'atelier', { level: d.level }) })),
  panel: x => { const cost = C.mouldPrice(s, x.key), { level } = C.design(x.key); return mouldPanel(s, x.key, cost, level) + (x.mark ? why(locked(s, 'atelier', { level })) : `<p>You also have to learn it here: pass a test for ${num(C.lessonPrice(s, x.key))} gold a try, or pay ${C.lessonStars(x.key)} stars.</p>` + act('Buy', 'buy', { off: s.gold < cost })); },
  acts: { buy: async (_, { item }) => { if (await buying(s, save, C.mouldPrice(s, item.key), () => C.buyDesign(s, item.key), { done: 'It’s yours. Learn it now, and you can use it.' })) return learn(s, save, p, item.key); } },
});

function nursery(s, save, p) {
  return shelf(s, {
    title: 'Buy', place: p,
    list: () => [
      ...s.market.map(x => ({ key: String(x.id), x, pic: body(x), name: x.name, mark: lockMark(s, 'nursery', x) })),
      ...D.SEEDS.map(([grade, stars]) => ({ key: 'seed:' + grade, grade, stars, pic: egg(grade), name: GRADES[grade].name, mark: lockMark(s, 'nursery', { stars }) })),
    ],
    panel: x => {
      const cost = x.x ? C.pipPrice(s, x.x) : D.seedPrice(s, x.grade), full = !C.roomForPip(s) ? why(SNAG.house) : '';
      return x.x ? pipPanel(s, x.x, cost) + (full || act('Buy', 'buy', { off: s.gold < cost })) + (x.mark ? why(tooGood(s, x.x.level)) : '')
        : head(x.pic, x.name, `Hatches in ${C.sprout(s)} days`) + price(cost) + `<p>${GRADES[x.grade].text}</p>` + (x.mark ? why(locked(s, 'nursery', x)) : facts([['Its level will be', D.seedLevel(s, x.grade)]]) + (full || act('Buy', 'buy', { off: s.gold < cost })));
    },
    acts: { buy: async (_, { item }) => void await (item.x ? buying(s, save, C.pipPrice(s, item.x), () => C.buyPip(s, item.x.id), { done: `${item.x.name} is yours. Put it to work in the menu, under Pips.` }) : buying(s, save, D.seedPrice(s, item.grade), () => D.buySeed(s, item.grade), { done: `It hatches in ${C.sprout(s)} days.` })) },
  });
}

const CARGO = {
  crate: o => [icon(o.what), `${o.n} ${o.what}`, `The same at the Pantry costs ${num(o.was)} gold.`],
  item: o => [icon(o.id), ITEMS[o.id].name, `${ITEMS[o.id].text} It goes into your apron.`],
  stars: o => [icon('star'), `${o.n} stars`, 'For your jar. At the Atelier you can pay with stars.'],
  seed: (o, s) => [egg('fine'), GRADES.fine.name, `In ${C.sprout(s)} days it hatches into a pip of level ${D.seedLevel(s, 'fine')}, about 10% stronger than one from a normal egg.`],
  mould: (o, s) => [choc(o.id, 'milk'), `${C.design(o.id).name} mould`, `Each one sells for ${num(C.sellsFor(s, C.design(o.id).price))} gold. Here you can buy it before level ${C.design(o.id).level}. You still have to learn it ${atFerns(s)}.`],
  syrup: o => [icon(o.id), `${FILLINGS[o.id].name} syrup`, `${o.n} portions, for less than at the Pantry. ${extraText(o.id)}`],
};
function stall(s, save, p) {
  return shelf(s, {
    title: 'Buy', place: p,
    list: () => s.cargo.list.map((o, i) => { const [pic, name, text] = CARGO[o.kind](o, s); return { key: 'c' + i, i, o, pic, name, text, dim: o.gone }; }),
    panel: x => { const snag = x.o.gone ? 'gone' : C.cargoSnag(s, x.o); return head(x.pic, x.name[0].toUpperCase() + x.name.slice(1)) + price(x.o.cost) + `<p>${x.text}</p>` + (snag === 'gone' ? why('Sold.') : SNAG[snag] ? why(SNAG[snag]) : act('Buy', 'buy', { off: s.gold < x.o.cost })) + why(`The Captain has new things ${until(C.nextTide(s) - s.day)}.`); },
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
  panel: x => head(x.pic, x.name, `In stock: ${x.count}`) + facts([[`You get, for ${x.n}`, `${num(x.gold)} gold`]]) + act(`Sell ${x.n}`, 'sell'),
  acts: { sell: async (_, { item }) => void await selling(save, item.gold, () => item.syrup ? D.sellSyrup(s, item.key) : D.sellPack(s, item.key), { text: `Sell ${item.n} for ${num(item.gold)} gold?` }) },
});

const secondhand = (s, save, p) => shelf(s, {
  title: 'Sell', place: p, bare: 'Nothing here that Otto could use.',
  list: () => [
    ...(s.gifts ? [{ key: 'gift', pic: icon('gift'), name: 'Gift box', count: s.gifts, gold: D.BOX, text: 'What Otto pays for it unopened. There may be more in it, or nothing.', f: () => D.sellBox(s) }] : []),
    ...s.pocket.map((id, i) => ({ key: 'item' + i, pic: icon(id), name: ITEMS[id].name, gold: D.itemBack(s, id), text: ITEMS[id].text, f: () => D.sellItem(s, i) })),
    ...s.mixers.filter(id => D.mixerBack(id)).map(id => ({ key: id, pic: mixerPic(id), name: C.mixer(id).name, gold: D.mixerBack(id), text: C.mixer(id).good, mark: s.mixer === id ? 'on' : '', f: () => D.sellMixer(s, id) })),
  ],
  panel: x => head(x.pic, x.name) + price(x.gold) + `<p>${x.text}</p>` + (x.mark ? why('You’re using it. To sell it, switch to another mixer first, in the menu under Sundries.') : act('Sell', 'sell')),
  acts: { sell: async (_, { item }) => void await selling(save, item.gold, item.f) },
});

const INUSE = 'You’re using it. To sell it, pick another mould first, in the menu under Moulds.';
const oldMoulds = (s, save, p) => shelf(s, {
  title: 'Sell', place: p,
  list: () => DESIGNS.filter(d => d.id in s.designs).map(d => mouldTile(s, d.id, { mark: D.mouldInUse(s, d.id) ? 'on' : s.designs[d.id] ? '' : 'learn' })),
  panel: x => mouldPanel(s, x.key, D.mouldBack(x.key)) + (x.mark === 'on' ? why(INUSE) : act('Sell', 'sell')),
  acts: { sell: async (_, { item }) => void await selling(save, D.mouldBack(item.key), () => D.sellMould(s, item.key), { text: `Sell the ${item.name} for ${num(D.mouldBack(item.key))} gold? You would have to buy and learn it again.` }) },
});

/** The Captain also takes chocolates you designed, and sells them on wherever the Salty Biscuit goes next. */
const ownDesigns = (s, save, p) => shelf(s, {
  title: 'Sell', place: p, bare: 'The Captain buys chocolates you have designed. You draw them at the Atelier, after closing.',
  list: () => s.works.map(w => mouldTile(s, w.id, { mark: s.trio.includes(w.id) ? 'on' : '' })),
  panel: x => mouldPanel(s, x.key, workBack(C.mould(s, x.key))) + (x.mark ? why(INUSE) : act('Sell', 'sell')),
  acts: { sell: async (_, { item }) => { const gold = workBack(C.mould(s, item.key)); await selling(save, gold, () => sellWork(s, item.key), { text: `Sell the design ${esc(item.name)} for ${num(gold)} gold? You won’t get it back.`, who: 'brine' }); } },
});

const oldPips = (s, save, p) => shelf(s, {
  title: 'Sell', place: p,
  list: () => [
    ...s.pips.map(x => ({ key: String(x.id), x, pic: body(x), name: x.name, mark: s.team.includes(x.id) ? 'on' : '' })),
    ...s.seeds.map((seed, i) => ({ key: 'seed' + i, i, seed, pic: egg(seed.grade), name: GRADES[seed.grade].name })),
  ],
  panel: ({ x, seed }) => x ? pipPanel(s, x, D.pipBack(x)) + (s.team.includes(x.id) ? why('It’s working for you. To sell it, put another pip in its place first, in the menu under Pips.') : s.pips.length <= 3 ? why('You need at least 3 pips.') : act('Sell', 'sell'))
    : seedPanel(s, seed) + price(D.seedBack(seed)) + act('Sell', 'sell'),
  acts: { sell: async (_, { item }) => void await (item.x ? selling(save, D.pipBack(item.x), () => D.sellPip(s, item.x.id), { text: `Let ${item.x.name} go for ${num(D.pipBack(item.x))} gold? There’s always room in the Nursery garden.` }) : selling(save, D.seedBack(item.seed), () => D.sellSeed(s, item.i))) },
});

/** A pile of leftovers. The label says what the chocolates are made of, because a golden one doesn't show it. */
const pileTile = (s, x) => ({ ...x, pic: piece(s, x.list[0], x.type), name: x.gold ? `Golden ${x.type}` : TYPE_NAME[x.type], mark: x.type, count: x.list.length });

/** The Captain buys what you couldn't sell, after closing. */
function leftovers(s, save, p) {
  return shelf(s, {
    title: 'Sell', place: p, bare: 'Nothing left over tonight.',
    list: () => D.piles(s).map(x => pileTile(s, x)),
    panel: x => {
      const each = D.leftoverBack(s, x.list[0]), n = x.lost.length;
      return head(x.pic, x.name, `${x.count} left over`) + facts([['The Captain pays', `${num(each)} gold each`]])
        + `<p>${n ? `${n === x.count ? n === 1 ? 'It' : `All ${n}` : `${n} of them`} will be thrown away tonight. You can only keep ${C.keeps(s)} of each type until tomorrow.` : x.count === 1 ? 'You can also keep it until tomorrow.' : 'You can also keep them until tomorrow.'}</p>
<div class="pair">${act('Sell one', 'one')}${n > 1 ? act(`Sell ${n} ${icon('coin')}${num(n * each)}`, 'spare', { plain: true }) : ''}</div>`;
    },
    acts: { one: (_, { item }) => sold(D.sellChocolates(s, [item.lost[0] ?? item.list[0]])), spare: (_, { item }) => sold(D.sellChocolates(s, item.lost)) },
  });
  function sold(out) { sound(out ? 'coins' : 'no'); if (out) { save(); toast(`You got ${num(out.gold)} gold.`, { ms: 1500 }); } }
}

// ---- the Atelier -------------------------------------------------------------------------

const learn = (s, save, p, at) => shelf(s, {
  title: 'Learn', place: p, at, bare: 'You know every mould you have.',
  list: () => DESIGNS.filter(d => s.designs[d.id] === false).map(d => mouldTile(s, d.id, { mark: 'learn' })),
  panel: x => mouldPanel(s, x.key) + '<p>To learn it, pass a test: roll a pip around the shape with your finger. Or skip the test and pay with stars.</p>' + act('Learn', 'learn'),
  acts: { learn: async (_, { item, paint }) => {
    const id = item.key, gold = C.lessonPrice(s, id), stars = C.lessonStars(id);
    const way = await choices(s, { place: p, title: item.name, list: () => [['fun', `Take the test ${icon('coin')}${num(gold)}`], ['fast', `Skip the test ${icon('star')}${stars}`]] });
    if (!way) return;
    let out = null;
    if (way === 'fun') {
      if (lacking(s, gold) || !await sure(`One try costs ${num(gold)} gold. Start the test?`, { who: 'fern' }) || !C.payLesson(s, id)) return;
      sound('buy');
      save();
      paint();
      if (!await roll(s, save, id)) { await tell(`Not this time. You can try again, for another ${num(gold)} gold.`, { who: 'fern' }); return; }
      out = C.learn(s, id);
    } else {
      if (lacking(s, 0, stars) || !await sure(`Pay ${stars} of your ${s.stars} stars, and learn it without the test?`, { who: 'fern' })) return;
      out = C.learn(s, id, true);
    }
    if (!out) return;
    save();
    paint();
    sound('level');
    await tell(`You learned the ${C.design(id).name}! Each one sells for ${num(C.sellsFor(s, C.design(id).price))} gold. ${s.trio.includes(id) ? 'Your pips will make it from now on.' : 'To make it, pick it in the menu, under Moulds.'}`, { pic: choc(id, 'milk') });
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
      ...s.seeds.map((seed, i) => ({ key: 'seed' + i, seed, pic: egg(seed.grade), name: GRADES[seed.grade].name, count: seed.day - s.day, mark: seed === made ? 'new' : '' })),
    ],
    panel: ({ x, seed }) => {
      const [a, b] = two.map(of);
      if (a && b) {
        const odds = D.chances(s, a, b), cost = D.mateCost(s, a, b);
        return `<div class="couple">${[a, b].map(q => `<div>${body(q)}<b>${q.name}</b><small>Level ${q.level}</small></div>`).join(icon('heart'))}</div>`
          + facts(Object.entries(odds).filter(e => e[1] >= 0.5).map(([g, n]) => [GRADES[g].name, `${Math.round(n)}%`]), 'odds') + price(cost)
          + (C.roomForPip(s) ? `<div class="pair">${act('Pair them', 'mate', { off: s.gold < cost })}${act('Cancel', 'clear', { plain: true })}</div>` : why(SNAG.house));
      }
      if (seed) return seedPanel(s, seed);
      const rest = D.busy(s, x);
      return head(body(x), x.name, `Level ${x.level}`) + scores(x) + (rest ? why(`Can’t pair again until its egg hatches, on ${stamp(s.day + rest)}.`) : a === x ? why('Now choose the second one.')
        : `<p>${a ? 'The higher their Pairing numbers, the better the egg.' : `Two pips lay an egg that hatches into a new pip in ${C.sprout(s)} days. You keep both pips.`}</p>` + act(a ? `Pair with ${a.name}` : 'Choose', 'choose'));
    },
    acts: {
      pick: (k, { pick }) => { if (two.length === 2) two = []; pick(k); sound('select'); },
      choose: (_, { item }) => { two.push(item.key); sound('select'); },
      clear: () => { two = []; sound('tap'); },
      mate: async (_, { pick }) => {
        const [a, b] = two.map(of), cost = D.mateCost(s, a, b);
        if (lacking(s, cost) || !await sure(`Pair ${a.name} and ${b.name} for ${num(cost)} gold? You get one egg.`, { who: 'pepper' })) return;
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
    list: () => D.TICKETS.map(t => { const x = D.ticket(s, t.id); return { key: t.id, x, pic: `<span class="ticket t-${t.id}">${icon('watch')}<em>${t.tag.replace(/^(\d+) /, '<b>$1</b>')}</em></span>`, name: t.name, mark: lockMark(s, 'clock', t), dim: x.snag === 'none' }; }),
    panel: ({ x, pic, mark }) => {
      const then = D.landing(s, x.id);
      return head(pic, x.name, then ? `From the morning of ${stamp(x.day)}` : '') + price(x.fee)
        + `<p>${x.text}</p>`
        + (then && !mark ? facts([['Your gold', change(s.gold, then.gold)], s.stars !== then.stars && ['Your stars', change(s.stars, then.stars)], s.level !== then.level && ['Your level', change(s.level, then.level)]], 'tight') : '')
        + (mark ? why(locked(s, 'clock', x)) : !then ? why(x.day < 1 ? 'Your shop hasn’t been open that long yet.' : 'That morning isn’t kept any more. The tower keeps the last 7 mornings, and the first of the month.') : act('Go back', 'ride', { off: s.gold < x.fee }));
    },
    acts: { ride: async (_, { item, done }) => {
      const { x } = item;
      if (lacking(s, x.fee) || !await sure(`Go back to the morning of ${stamp(x.day)}? You’ll have ${num(D.landing(s, x.id).gold).replace('-', '−')} gold, and you can’t undo this.`, { who: 'tock' })) return;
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
  if (s.visited.includes(id)) { await tell(`${g.name} already had a present from you today. You can give another one tomorrow.`, { who: id }); return; }
  let got = null;
  await shelf(s, {
    title: 'Give a present', place: p, bare: 'You have nothing left over tonight.',
    list: () => D.piles(s).map(x => pileTile(s, x)),
    panel: x => {
      const taste = C.tasteOf(s, g), best = C.friendship(s, id) === 5;
      return head(x.pic, x.name, `${x.count} left over`) + facts([['For', g.name], ['Likes', taste ? TYPE_NAME[taste] : 'Any type'], ['Friendship', loves(s, id)]], 'tight')
        + `<p>${best ? 'You have all 5 hearts already.' : x.gold ? 'A golden one gives a whole heart, whatever its type.' : !taste || taste === x.type ? 'This gives half a heart. A golden one gives a whole one.' : `This gives no hearts, because ${g.name} only likes ${taste}. A golden one of any type gives a whole heart.`}</p>` + act(`${icon('gift')}Give one`, 'give');
    },
    acts: { give: async (_, { item, done }) => { if (!await sure(`Give ${g.name} one ${item.name.toLowerCase()} chocolate?`, { who: id })) return; got = C.giveTo(s, id, item.type, item.list[0]); if (got) { sound(got.golden ? 'golden' : got.likes ? 'cool' : 'bad'); save(); done(); } } },
  });
  if (!got) return;
  await talk([[id, got.golden ? 'A golden one? For me?' : THANKS[id][got.likes ? 0 : 1]]]);
  const friends = C.friendship(s, id);
  if (got.up) await tell(`You and ${g.name} have ${friends} friendship heart${friends > 1 ? 's' : ''} now. Each one means more visits, and 4% more gold per order.`, { who: id });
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
<div class="pair"><button class="btn" data-do="invest">Invest</button><button class="btn plain" data-do="close">Cancel</button></div><p class="spent">The gold is spent. You don’t get it back.</p>` : '<p>This shop has all 5 stars. You can’t invest any more here.</p>'}</div>
<ol class="perks">${lines.map((text, i) => text ? `<li class="${i < f.stars ? 'on' : ''}"><b>${i + 1}${icon('star')}</b>${text}</li>` : '').join('')}<li class="every">Each star makes everything here 5% cheaper.</li></ol>${arc(s, p)}`;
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
        await tell(`You put ${num(out.gold)} gold into ${PLAIN[p.id]}.${out.up ? ` It has ${out.stars} star${out.stars > 1 ? 's' : ''} now. ${perk ? `${perk} ` : ''}Prices here are ${5 * out.stars}% lower now.` : ''}`, { who: p.keeper });
        await questDone(out.quest);
        if (out.bloom) { bloom = true; done(); }
      },
    },
  });
  return bloom ? 'bloom' : undefined;
  function read() { return Math.min(most(), Math.floor(+(document.getElementById('sum')?.value.replace(/\D/g, '') ?? 0)) || 0); }
}
