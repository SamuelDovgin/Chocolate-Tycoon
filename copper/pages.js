// The round menu of the endless game and its eight pages. Inside a shift the same pages open to look, not to change.

import * as C from '../career.js';
import * as D from './deals.js';
import { GRADES, atWork } from './pips.js';
import { RULES } from '../engine.js';
import { GUESTS, PLACES, DESIGNS, UPGRADES, INGREDIENTS, FILLINGS, EXTRAS, ITEMS, PACK, TYPE_NAME, extraName } from '../data.js';
import { person, choc, icon, egg, gear, square } from '../art.js';
import { sheet, num, toast, esc, calm } from '../stage.js';
import { sound } from '../audio.js';
import { closer, hearts, toggle, fullScreen, switches } from '../cards.js';
import { help } from './help.js';
import { checkpoint, saveCheckpoint } from '../store.js';
import { dateOf, stamp, brief, until } from './calendar.js';
import { arc, shelf, head, price, facts, bar, act, why, pros, rating, body } from './board.js';
import { mug, tell, sure, signName } from './talk.js';
import { sells } from './works.js';
import { atelierFrom } from '../edition.js';

// ---- the ring ----------------------------------------------------------------------------

const PAGES = [
  ['info', 'My info', () => mug('me')], ['goods', 'Ingredients', () => icon('basket')], ['things', 'Sundries', () => gear('kettle')],
  ['moulds', 'Moulds', () => gear('duo')], ['pips', 'Pips', () => icon('sleep')], ['quests', 'Quests', () => icon('book')],
  ['people', 'Customers', () => icon('crowd')], ['system', 'System', () => icon('options')],
];
/** What is new on a page since it was last opened today. */
const fresh = (s, page) => s.seen['menu ' + page] !== s.day && !!{
  things: () => s.gifts > 0, moulds: () => Object.values(s.designs).includes(false), pips: () => s.born.length,
  quests: () => s.phase === 'morning' && !s.questDone, people: () => GUESTS.some(g => g.from === s.day && s.day > 1),
}[page]?.();

/** Resolves to 'quit' when the player wants the title page. `shift` is the shop day the menu was opened in, if any. */
export async function ring(s, save, { shift = null } = {}) {
  let at = 'info';
  for (;;) {
    const pick = await sheet({
      cls: 'board wheel', label: shift ? 'Paused' : 'Menu',
      draw: () => `${closer}<nav>${PAGES.map(([id, name, pic], i) => `<button data-do="close:${id}" style="--i:${i}" class="${id === at ? 'on' : ''}" aria-label="${name}">${pic()}<small>${name}</small>${fresh(s, id) ? '<i class="new">New</i>' : ''}</button>`).join('')}
<p>${shift ? 'Paused' : PAGES.find(x => x[0] === at)[1]}</p></nav>${arc(s)}`,
    });
    if (!pick) return undefined;
    at = pick;
    s.seen['menu ' + pick] = s.day;
    const out = await { info, goods, things, moulds, pips, quests, people, system }[pick](s, save, { shift });
    if (out === 'quit') return out;
    if (out === 'back') return undefined;
  }
}

/** Says that a page can only be looked at while the shop is open. */
const later = why('You can change this when the shop is closed.');

// ---- my info -----------------------------------------------------------------------------

function info(s, save, { shift }) {
  const next = DESIGNS.find(d => d.level > s.level), last = DESIGNS.findLast(d => d.level <= s.level)?.level ?? 1;
  return sheet({
    cls: 'board info', label: 'My info',
    draw: () => {
      const share = s.exp / C.need(s.level), line = (pic, html) => `<li><span>${pic}</span><div>${html}</div></li>`;
      return `${closer}<h2 class="tab">My info</h2><ul>
${line(mug('me'), `<b>${esc(s.name)}</b>${shift ? '' : `<button class="btn small plain" data-do="name">${icon('pencil')}Change</button>`}`)}
${line(icon('trophy'), bar(next ? (s.level + share - last) / (next.level - last) : 1, `Level ${s.level}`, next ? `${next.level} · ${next.name}` : ''))}
${line(icon('medal'), bar(share, `${num(s.exp)} of ${num(C.need(s.level))} experience`, 'Up'))}
${line(icon('home'), `<b>${s.day}</b> day${s.day === 1 ? '' : 's'} in business<button class="btn small plain" data-do="book">${icon('ledger')}Sales book</button>`)}
${line(icon('heart'), `${hearts3(shift?.hearts ?? s.hearts)}<small>${s.hearts < 3 ? 'You get one back every night.' : 'You lose one when a customer leaves or gets the wrong type.'}</small>`)}</ul>${arc(s)}`;
    },
    acts: { name: async () => { s.name = await signName(s.name); save(); }, book: () => book(s) },
  });
}
const hearts3 = n => `<span class="hearts" role="img" aria-label="${n} of 3 hearts">${[0, 1, 2].map(i => `<i class="${i < n ? '' : 'gone'}">${icon('heart')}</i>`).join('')}</span>`;

const ranks = list => { const n = list.filter(d => d.rank === 'S').length; return `${n || 'No'} S rank${n === 1 ? '' : 's'}`; };
/** Every day of the shop, newest first. A month that is over folds up into one line. */
export function book(s) {
  const day = d => `<li><b>${brief(d.day)}</b><span>${icon('coin')}${num(d.sales)}</span><span>${d.percent}%</span><i class="rk rk${d.rank}">${icon('rosette')}<b>${d.rank}</b></i></li>`;
  const months = Map.groupBy ? Map.groupBy([...s.history].reverse(), d => dateOf(d.day).month) : [...s.history].reverse().reduce((m, d) => m.set(dateOf(d.day).month, [...(m.get(dateOf(d.day).month) ?? []), d]), new Map());
  const now = dateOf(s.day).month;
  return sheet({
    label: 'Sales book',
    draw: () => `${closer}<h2>${icon('ledger')} Sales book</h2><div class="rows">${s.history.length ? [...months].map(([m, list]) => {
      const sum = list.reduce((n, d) => n + d.sales, 0), rent = list.find(d => d.rent != null)?.rent, { name, year } = dateOf(list[0].day);
      return `<details class="month"${m === now || months.size === 1 ? ' open' : ''}><summary><b>${name}, year ${year}</b><span>${icon('coin')}${num(sum)}</span><small>${ranks(list)}, best day ${num(Math.max(...list.map(d => d.sales)))}${rent == null ? '' : `, rent ${num(rent)}`}</small></summary><ol class="days">${list.map(day).join('')}</ol></details>`;
    }).join('') : '<p>Nothing in the book yet. Open the shop!</p>'}</div>`,
  });
}

// ---- ingredients -------------------------------------------------------------------------

/** What the night does to an ingredient. */
export const spoils = (s, what) => {
  const { cold } = C.overnight(s);
  return what !== 'cream' ? 'It never spoils.' : cold === Infinity ? 'Your ice box keeps it from spoiling.' : cold ? `Nana keeps ${cold} of it cold until 18 January. The rest spoils overnight.` : 'What you don’t use today spoils overnight.';
};
/** What a syrup or a topping is for. */
export const extraText = id => `${FILLINGS[id] ? 'A filling for your chocolates' : 'A topping for chocolates you design yourself'}. Each chocolate uses 1 portion and sells for ${Math.round(EXTRAS[id].add * 100)}% more.`;

function goods(s, save, { shift }) {
  const stock = shift && !C.freeStock(s) ? shift.stock : s.stock, left = id => shift ? shift.cfg.larder[id]?.left ?? 0 : s.syrup[id];
  return shelf(s, {
    title: 'Ingredients', bare: C.freeStock(s) ? 'Mrs. Crumb pays for your ingredients until 5 January.' : 'Your cupboard is bare.',
    list: () => [
      ...(C.freeStock(s) ? [] : Object.keys(INGREDIENTS).map(k => ({ key: k, pic: icon(k), name: INGREDIENTS[k].name, count: Math.floor(stock[k]) }))),
      ...(s.day >= 14 ? Object.keys(EXTRAS).map(k => ({ key: k, pic: icon(k), name: extraName(k), count: left(k), dim: !left(k), mark: s.filling === k ? 'on' : '' })) : []),
    ],
    panel: x => EXTRAS[x.key]
      ? head(x.pic, x.name, `${x.count} portions left`) + `<p>${extraText(x.key)}</p>`
        + (!FILLINGS[x.key] ? '' : shift ? later : x.mark ? act('Leave it out', 'fill:', { plain: true }) : act('Use as filling', `fill:${x.key}`, { off: !x.count }))
      : head(x.pic, x.name, `In stock: ${x.count}`) + `<p>${INGREDIENTS[x.key].note} ${spoils(s, x.key)}</p>` + facts([[`${PACK} at the Pantry`, `${num(C.packPrice(s, x.key))} gold`], ['If you run out', `${num(C.deliveryPrice(s, x.key))} gold each`]]),
    acts: { fill: k => {
      if (k && !s.syrup[k]) { sound('no'); toast('Mrs. Crumb sells it at the Pantry.', { ms: 1800 }); return 'stay'; }
      s.filling = k || null; sound('select'); save();
    } },
  });
}

// ---- sundries ----------------------------------------------------------------------------

/** What came with the shop. A better one takes its place. */
const BASICS = {
  kettle: ['Old kettle', 'The kettle holds 20 blocks.'], counter: ['Short counter', 'Each tray holds 6 chocolates.'], dome: ['Biscuit tin', 'Keeps 1 unsold chocolate of each type overnight.'],
};
/** A fitting's picture. There is one ice box here, the big one. The small one is Nana's, and only on loan. */
export const fitted = (id, step = 0) => gear(id === 'icebox' ? 'icebox2' : id, step);

/** How a mixer looks: the machine's nine wells in its own metal, as full as it keeps them, and what drives it. */
const WELLS = { plain: 'w.c.k.w.c', slow: '.w...c.k.', quick: 'cw.k.cw.k', star: '*.w.*.c.*', full: 'wckckwkwc' }, WORKS = { quick: 'press', full: 'press2' };
const inWell = { w: square('cream'), c: square('caramel'), k: square('cocoa'), '*': icon('star'), '.': '' };
export const mixerPic = id => `<span class="mixer mixer-${id}" aria-hidden="true">${[...WELLS[id]].map(c => `<i>${inWell[c]}</i>`).join('')}${WORKS[id] ? gear(WORKS[id]) : ''}</span>`;

function things(s, save, { shift }) {
  const all = () => [
    ...(s.gifts ? [{ key: 'gift', pic: icon('gift'), name: 'Gift box', count: s.gifts, mark: 'new' }] : []),
    ...s.mixers.map(id => ({ key: 'mixer:' + id, pic: mixerPic(id), name: C.mixer(id).name, mark: s.mixer === id ? 'on' : '' })),
    ...UPGRADES.filter(u => C.has(s, u.id) || BASICS[u.id]).map(u => { const n = C.step(s, u.id); return { key: 'gear:' + u.id, pic: fitted(u.id, Math.max(0, n - 1)), name: n ? u.steps[n - 1].name : BASICS[u.id][0], text: n ? u.steps[n - 1].text : BASICS[u.id][1], mark: 'on' }; }),
    ...(shift?.items ?? s.pocket).map((id, i) => ({ key: `item:${i}`, id, pic: icon(id), name: ITEMS[id].name })),
  ];
  return shelf(s, {
    title: 'Sundries', list: all,
    panel: x => {
      if (x.key === 'gift') return head(x.pic, 'Gift box', x.count > 1 ? `You have ${x.count}` : 'From a customer') + '<p>There can be gold, stars, a mould, an egg or syrup in it. About 1 in 3 is empty.</p>' + facts([['Otto pays, unopened', `${D.BOX} gold`]]) + (shift ? later : act(`${icon('gift')}Open`, 'open'));
      if (x.key.startsWith('mixer')) { const m = C.mixer(x.key.slice(6)); return head(x.pic, m.name, 'Mixer') + pros(m) + (shift ? later : x.mark ? why('In use.') : act('Use this one', `use:${m.id}`)); }
      if (x.key.startsWith('gear')) return head(x.pic, x.name, 'In your shop') + `<p>${x.text}</p>`;
      return head(x.pic, x.name, 'In your apron') + `<p>${ITEMS[x.id].text}</p>${why(`Tap it while the shop is open to use it.${C.pocketKeeps(s) ? '' : ' If you don’t use it today, it’s gone at closing time.'}`)}`;
    },
    acts: { open: () => unwrap(s, save), use: id => { D.useMixer(s, id); sound('select'); save(); toast(`${C.mixer(id).name} is on.`, { ms: 1500 }); } },
  });
}

const FOUND = {
  gold: r => [icon('coin'), r.purse ? `A whole purse! You got ${num(r.n)} gold.` : `You got ${num(r.n)} gold.`], stars: r => [icon('star'), `You got ${r.n} stars.`],
  design: (r, s) => [choc(r.id, 'milk'), `You got the ${C.design(r.id).name} mould. You can learn it ${atFerns(s)}.`],
  seed: r => [egg(r.golden ? 'golden' : 'fine'), `You got a ${r.golden ? 'golden' : 'good'} egg. It hatches in ${r.days} days.`],
  syrup: r => [icon(r.id), `You got ${r.n} portions of ${FILLINGS[r.id].name.toLowerCase()} syrup.`], nothing: () => [icon('ribbon'), 'Nothing in it but a very nice ribbon.'],
};
async function unwrap(s, save) {
  if (!s.gifts || !await sure('Open the gift box?', { pic: icon('gift') })) return;
  sound('paper');
  const got = C.openGift(s);
  save();
  await new Promise(f => setTimeout(f, calm() ? 0 : 350));
  sound(got.kind === 'nothing' ? 'paper' : got.purse ? 'level' : got.kind === 'gold' ? 'coins' : 'star');
  const [pic, text] = FOUND[got.kind](got, s);
  await tell(text, { pic });
}

// ---- moulds and pips: what works at which of the three places ------------------------------

/** Where a mould is learned and, as long as the Atelier is shut, from when. */
export const atFerns = s => `at the Atelier${s.day < atelierFrom ? `, which opens on ${stamp(atelierFrom)}` : ''}`;
/** A chocolate from this mould, whether it is one of Fern's or your own. */
export const cast = (s, id, type = 'milk') => choc(id, type, { own: C.mould(s, id).art });
/** One of the chocolates that are left, as it came out of the machine. */
export function piece(s, c, type) {
  const own = c.recipe ? c.recipe.own : C.mould(s, s.design).art;
  return choc(c.recipe?.design ?? s.design, type, { gold: c.gold, filling: c.filling, own: c.bare ? { ...own, syrup: null, topping: null } : own });
}
export const mouldTile = (s, id, more) => ({ key: id, pic: cast(s, id), name: C.mould(s, id).name, ...more });
/** A mould's card. With a sum, it is what you pay or get for it. */
export const mouldPanel = (s, id, cost, level) => {
  const d = C.mould(s, id), { syrup, topping } = d.art ?? {};
  return head(cast(s, id), esc(d.name), d.art ? 'Your own design' : '') + (cost === undefined ? '' : price(cost, level)) + facts([['Each one sells for', `${num(sells(s, d))} gold`], syrup && ['Syrup', FILLINGS[syrup].name], topping && ['Topping', EXTRAS[topping].name]]);
};
const seatRow = (seat, pics, names) => pics.map((pic, i) => `<button class="tile" data-do="seat:${i}" aria-pressed="${seat === i}" aria-label="Place ${i + 1}: ${esc(names[i])}">${pic}<b>${i + 1}</b></button>`).join('');

export function moulds(s, save, { shift, place = null } = {}) {
  let seat = 0;
  const mine = () => [...DESIGNS.filter(d => d.id in s.designs).map(d => mouldTile(s, d.id, { mark: s.trio.includes(d.id) ? 'on' : s.designs[d.id] ? '' : 'learn' })), ...s.works.map(w => mouldTile(s, w.id, { mark: s.trio.includes(w.id) ? 'on' : '' }))];
  const put = (id, i) => { if (C.chooseDesign(s, id, i)) { sound('select'); save(); } };
  return shelf(s, {
    title: 'Moulds', place, list: mine,
    foot: () => seatRow(seat, s.trio.map(id => cast(s, id)), s.trio.map(id => C.mould(s, id).name)),
    panel: x => mouldPanel(s, x.key) + (shift ? later : s.designs[x.key] === false ? `<p>You have to learn this one before you can use it. You do that ${atFerns(s)}.</p>` + act('Equip', 'learn', { off: true })
      : s.trio.every(id => id === x.key) ? why('In use at all three places.') : `<p>Place ${seat + 1} makes ${esc(C.mould(s, s.trio[seat]).name)} now.</p><div class="pair">${act(`Equip at ${seat + 1}`, `put:${x.key}`, { off: s.trio[seat] === x.key })}${act('At all three', `all:${x.key}`, { plain: true })}</div>`),
    acts: {
      seat: i => { seat = +i; sound('select'); },
      put: id => { if (s.trio[seat] === id) return 'stay'; put(id, seat); seat = (seat + 1) % 3; },
      all: id => { for (const i of [0, 1, 2]) put(id, i); },
      learn: () => { sound('no'); toast('Learn the mould before you use it.', { ms: 1800 }); return 'stay'; },
    },
  });
}

/** A pip's scores, as they are on its label. */
export const scores = p => facts([['Speed', p.speed], ['Care', p.care], ['Pairing', p.pair], p.twin && ['Two at once', `${Math.round(p.twin * 100)}%`]], 'scores');
/** What they come to in the shop. */
const pipText = (s, p) => `Makes a chocolate in ${seconds(s, p)} seconds.${atWork(p).care > 1.1 ? ` Its chocolates sell for ${Math.round(3 * (atWork(p).care - 1))}% more.` : ''}`;
/** A pip's card. With a sum, it is what you pay or get for it. */
export const pipPanel = (s, p, gold) => head(body(p), p.name, `Level ${p.level}`) + (gold === undefined ? '' : price(gold)) + scores(p) + `<p>${pipText(s, p)}</p>`;
/** A pip only works for a shop that is as far along as it is. */
export const tooGood = (s, level) => `It only works for a shop of level ${level} or higher. Yours is level ${s.level}.`;
/** An egg's card. */
export const seedPanel = (s, seed) => head(egg(seed.grade), GRADES[seed.grade].name, `Hatches on ${stamp(seed.day)}`) + `<p>${GRADES[seed.grade].text}</p>` + facts([['Its level will be', seed.pip.level]]);

export function pips(s, save, { shift, place = null } = {}) {
  let seat = 0;
  const of = id => s.pips.find(p => p.id === id);
  return shelf(s, {
    title: 'Pips', place,
    list: () => [
      ...s.pips.map(p => ({ key: String(p.id), p, pic: body(p), name: p.name, mark: s.team.includes(p.id) ? 'on' : s.born.includes(p.id) ? 'new' : p.level > s.level ? String(p.level) : '' })),
      ...s.seeds.map((x, i) => ({ key: 'seed' + i, x, pic: egg(x.grade), name: GRADES[x.grade].name, count: x.day - s.day })),
    ],
    foot: () => seatRow(seat, s.team.map(id => body(of(id))), s.team.map(id => of(id).name)),
    panel: ({ p, x }) => x ? seedPanel(s, x) : pipPanel(s, p) + (shift ? later : s.team.includes(p.id) ? why(`Working at place ${s.team.indexOf(p.id) + 1}.`)
      : p.level > s.level ? why(tooGood(s, p.level)) : act(`Equip at ${seat + 1}`, `work:${p.id}`)),
    acts: {
      seat: (i, { pick }) => { seat = +i; pick(String(s.team[seat])); sound('select'); },
      work: id => { if (C.employ(s, +id, seat)) { sound('serve'); save(); } },
    },
  });
}
const seconds = (s, p) => (RULES.swallow + (RULES.cook + RULES.rest) * (1 - 0.07 * (Math.min(8, atWork(p).speed + (C.has(s, 'motor') ? 1 : 0)) - 2))).toFixed(1);

// ---- quests ------------------------------------------------------------------------------

/** What is asked of the player just now, and for the long run. */
export function errands(s) {
  const left = s.rentDay - s.day, month = dateOf(s.rentDay).name, asked = C.rentAsked(s), out = [];
  if (s.quest) out.push({ key: 'day', name: 'Today', text: C.questText(s.quest), reward: C.rewardText(s.quest), done: s.questDone, over: s.phase === 'evening' && !s.questDone });
  out.push({ key: 'rent', name: 'The monthly rent', text: `You pay it on the last evening of every month. For ${month} it is ${num(asked)} gold, or a third of what you sold that month if that is less.`, have: Math.max(0, s.gold), n: asked, foot: `${left ? `Due ${until(left)}` : 'Due tonight'}. If it were due now, you would pay ${num(C.rentNow(s))} gold.`, line: `The rent for ${month} is ${num(asked)} gold. ${left ? `Due ${until(left)}.` : 'He comes tonight.'}` });
  if (s.day >= 8 && s.day < 18) out.push({ key: 'loan', name: 'A shelf on loan', text: 'Nana Wool keeps 50 cream for you overnight. She wants her shelf back on 18 January.', foot: `${18 - s.day} day${s.day === 17 ? '' : 's'} left.`, line: `${18 - s.day} day${s.day === 17 ? '' : 's'} left with Nana’s shelf.` });
  return [...out, ...D.goals(s).map(g => ({ ...g, reward: `${g.stars} stars` }))];
}
/** The picture beside each errand, and beside each row of long goals. */
const SIGNS = {
  day: () => icon('sun'), rent: () => icon('deed'), loan: () => gear('icebox'), 'A name on the lane': () => icon('trophy'), 'Good neighbours': q => q.n === 1 ? person('otto') : icon('home'), 'The lane in bloom': () => icon('flower'),
  'A full mould rack': () => gear('duo'), 'A drawing of your own': () => icon('pencil'), 'Better pips': () => egg('plain'), 'Friends on the lane': () => icon('heart'), 'Known for miles': () => icon('ledger'),
};
function quests(s) {
  return shelf(s, {
    title: 'Quests', bare: 'Nothing in the book.',
    list: () => errands(s).map(q => ({ ...q, pic: (SIGNS[q.key] ?? SIGNS[q.name])?.(q) ?? icon('book'), mark: q.done ? 'done' : '', dim: q.over })),
    panel: q => head(q.pic, q.name) + `<p>${esc(q.text)}</p>${q.n > 1 ? bar(q.have / q.n, `${num(q.have)} of ${num(q.n)}`) : ''}${q.foot ? why(q.foot) : ''}${q.reward ? facts([['Reward', q.reward]]) : ''}${q.done ? why('Done!') : q.over ? why('You didn’t make it today. There’s a new one in the morning.') : ''}`,
  });
}

// ---- customers ---------------------------------------------------------------------------

/** Friendship with somebody, in hearts. An ordinary present is half a one. */
export const loves = (s, id) => { const n = C.friendship(s, id); return hearts(n, n < 5 && (s.love[id] ?? 0) % 2 === 1); };

function people(s) {
  const met = g => s.met[g.id] || g.from <= s.day || PLACES.some(p => p.keeper === g.id && p.from <= s.day);
  return shelf(s, {
    title: 'Customers',
    list: () => GUESTS.map(g => ({ key: g.id, g, pic: person(g.id), name: met(g) ? g.name : 'Somebody new', mark: g.from === s.day && s.day > 1 ? 'new' : '', dim: !met(g) })),
    panel: ({ g, pic }) => {
      if (!met(g)) return head(pic, 'Somebody new') + '<p>Not seen on the lane yet.</p>';
      const taste = C.tasteOf(s, g), place = PLACES.find(p => p.id === g.place);
      const stars = place && C.KEPT.includes(place.id) ? C.stage(s, place.id) : null, friends = C.friendship(s, g.id);
      return head(pic, g.name, place?.name ?? '') + `<p>${g.id === 'fern' && s.day <= 12 ? 'The artist on the hill. She’ll take anything until 12 January. After that, milk.' : g.note}</p>`
        + facts([['Likes', taste ? `${cast(s, s.design, taste)}${TYPE_NAME[taste]}${g.taste === 'daily' ? ' today' : ''}` : 'Anything'], ['Waits', g.patience > 17 ? 'Patiently' : g.patience > 14.5 ? 'A while' : 'Not for long'], ['Friendship', loves(s, g.id)], stars !== null && ['Stars of the shop', rating(stars)]])
        + why(friends ? `${friends} heart${friends > 1 ? 's' : ''}: visits about ${8 * friends}% more often and pays ${4 * friends}% more.` : 'Every friendship heart brings more visits, and 4% more gold per order.');
    },
  });
}

// ---- system ------------------------------------------------------------------------------

async function system(s, save, { shift }) {
  for (;;) {
    const mark = checkpoint(), pick = await sheet({
      cls: 'board choices', label: 'System',
      draw: () => `${closer}<nav>${[['on', 'Continue', 'play'], ...(shift ? [] : [['save', 'Save', 'bookmark']]), ['help', 'Help', 'help'], ['options', 'Options', 'options'], ['quit', 'Main menu', 'home']].map(([key, name, pic]) => `<button class="btn plain" data-do="close:${key}">${icon(pic)}${name}</button>`).join('')}<p class="word">${shift ? 'If you leave now, today starts over when you come back.' : `The game saves itself as you go. Save also keeps this day, so you can come back to it from the title page.${mark ? ` Kept now: ${stamp(mark.day)}.` : ''}`}</p></nav>${arc(s)}`,
    });
    if (!pick) return undefined;
    if (pick === 'on') return 'back';
    if (pick === 'quit') return 'quit';
    if (pick === 'help') await help(s);
    if (pick === 'options') await options();
    if (pick === 'save') await keep(s);
  }
}
/** Saves a day to come back to. There is one, so an older one is replaced. Yesterday's goes without a question: that is somebody who saves every night. */
export async function keep(s) {
  const mark = checkpoint();
  if (mark && (mark.day < s.day - 1 || mark.day > s.day) && !await sure(`You can keep one day, and that’s ${stamp(mark.day)} now. Keep today instead?`)) return;
  const ok = saveCheckpoint(s);
  sound(ok ? 'buy' : 'no');
  await tell(ok ? 'Saved.' : 'This browser won’t let the game save anything.', ok ? { pic: icon('bookmark') } : {});
}
export function options() {
  return sheet({
    cls: 'small', label: 'Options',
    draw: () => `${closer}<h2>Options</h2><div class="stack">${toggle('sound', 'Sound')}${toggle('music', 'Music')}${toggle('tastes', 'Always show tastes', 'Otherwise only on a customer’s first two visits')}${fullScreen()}</div>`,
    acts: switches,
  });
}
