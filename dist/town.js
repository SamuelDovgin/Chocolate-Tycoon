import { visitsFrom, pantryFrom } from './edition.js';

// The lane between shop days in the 30-day Classic: a map with places to visit, and what you can do in each.

import * as C from './career.js';
import { TYPES } from './engine.js';
import { GUESTS, PLACES, DESIGNS, UPGRADES, INGREDIENTS, FILLINGS, SHARES, ITEMS, WELCOME, PACK, DELIVERY, TYPE_NAME, THANKS, DEED } from './data.js';
import { person, pip, choc, icon, gear } from './art.js';
import { house, SPOTS } from './scenes.js';
import { h, show, whenFit, sheet, toast, num, esc, calm } from './stage.js';
import { sound, music } from './audio.js';
import { lesson, drawing } from './workshop.js';
import { purse, menu, guestBook, gazette, hearts, closer, ask, deed, bloom } from './cards.js';

// Lady Blanche and Monsieur Sel take a walk instead of waiting at a shop.
const WALKS = {
  tall: { blanche: [.47, .506], sel: [.57, .365] },
  wide: { blanche: [.397, .49], sel: [.594, .51] },
  short: { blanche: [.4, .67], sel: [.6, .62] },
};

/** Resolves to 'open', 'sleep', 'quit', or { state } after a visit to the clock tower. */
export function town(s, save) {
  const night = s.phase === 'evening';
  music(night ? 'night' : 'town');
  return new Promise(resolve => {
    const root = h(`<section class="screen town${night ? ' night' : ''}"><div class="map"></div><div class="spots"></div><header class="topbar"></header><footer class="dock"></footer></section>`);
    const $ = q => root.querySelector(q);
    const open = p => p.from <= s.day, home = p => GUESTS.find(g => g.place === p.id && g.from <= s.day);
    const face = (g, x, y) => `<button class="face${s.visited.includes(g.id) ? ' seen' : ''}" style="left:${x}px;top:${y}px" data-do="visit:${g.id}" aria-label="Visit ${g.name}"><span>${person(g.id)}</span>${s.visited.includes(g.id) ? icon('check') : ''}</button>`;
    const destination = p => {
      if (night && p.id === 'shop') return 'place:shop';
      if (!open(p)) return 'shut:' + p.from;
      if (!night) return 'place:' + p.id;
      const g = s.day >= visitsFrom && home(p);
      return g ? 'visit:' + g.id : 'closed';
    };
    const spots = v => {
      const shape = v.short ? 'short' : v.tall ? 'tall' : 'wide', out = [], scale = v.short ? 0.76 : Math.min(v.w / (v.tall ? 364 : 747), v.h / (v.tall ? 478 : 317));
      for (const p of PLACES) {
        const [x, y, size] = SPOTS[shape][p.id], g = night && s.day >= visitsFrom && p.id !== 'shop' && home(p), w = 88 * size * scale, mine = C.shares(s, p.id);
        const act = destination(p);
        out.push([y, `<button aria-label="${p.name}${open(p) ? '' : ', opens day ' + p.from}" class="spot at-${p.id}${open(p) ? '' : ' shut'}" style="left:${x * v.w}px;top:${y * v.h}px;width:${w}px" data-do="${act}">${house(p.id)}<span class="sign">${open(p) ? p.name + (mine ? held(mine) : '') : `${icon('lock')}Day ${p.from}`}</span>${open(p) && p.from === s.day && !night && p.id !== 'shop' ? '<b class="new">New</b>' : ''}</button>`]);
        // In the small sideways picture a neighbour stands in front of the house, where no sign is in the way.
        if (g) out.push([y + 0.001, v.short ? face(g, x * v.w, y * v.h - w * .62) : face(g, Math.min(x * v.w + w * .405, v.w - 31), Math.max(y * v.h - w * (v.tall && v.h < 470 ? .695 : .76), 36))]);
      }
      if (night && s.day >= visitsFrom) for (const g of GUESTS) if (!g.place && g.from <= s.day) out.push([1, face(g, WALKS[shape][g.id][0] * v.w, WALKS[shape][g.id][1] * v.h)]);
      return out.sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
    };
    let last;
    const eveningNote = left => {
      if (s.day < visitsFrom) return 'The lane is quiet.';
      if (!left.length) return 'Nothing left over tonight. The neighbours will survive.';
      const pieces = left.map(([t, n]) => {
        const c = s.leftovers[t][0];
        return `<span>${choc(c.recipe?.design ?? s.design, t, { own: c.recipe?.own ?? s.own?.cells, gold: c.gold })}${n}</span>`;
      });
      const rest = C.surplus(s);
      return `<b>Leftovers</b> ${pieces.join('')} ${rest.n ? 'Quay offer · ' + num(rest.gold) + ' G' : 'Tap a neighbour to share'}`;
    };
    const draw = v => {
      if (v) last = { ...v };
      $('.topbar').innerHTML = `<div class="when">${icon(night ? 'moon' : 'sun')}<b>Day ${s.day}</b></div>${purse(s)}<button class="round" data-do="menu" aria-label="Menu">${icon('options')}</button>`;
      const left = TYPES.map(t => [t, s.leftovers[t].length]).filter(x => x[1]);
      $('.dock').innerHTML = night
        ? `<p class="strip">${eveningNote(left)}</p>
<div class="keyrow">${s.gifts ? `<button class="btn teal" data-do="gifts">${icon('gift')}Open ${s.gifts > 1 ? `${s.gifts} gifts` : 'the gift'}</button>` : `<button class="btn plain" data-do="book" aria-label="Guest book">${icon('book')}</button>`}<button class="btn big" data-do="sleep">${icon('sleep')}Good night</button></div>`
        : `<p class="strip"><b>Quest</b> ${esc(C.questText(s.quest))}${s.questDone ? icon('check') : ''}</p><div class="keyrow"><button class="btn plain" data-do="paper" aria-label="Read the paper again">${icon('paper')}</button><button class="btn big" data-do="open">${icon('home')}Open the shop</button><button class="btn plain" data-do="book" aria-label="Guest book">${icon('book')}</button></div>`;
      const top = $('.topbar').offsetHeight;
      const h = last.h - top - $('.dock').offsetHeight;
      const layer = $('.spots');
      layer.classList.toggle('compact', last.tall && h < 470);
      layer.style.top = top + 'px';
      layer.style.height = h + 'px';
      layer.style.setProperty('--portrait', Math.min(last.tall ? 60 : 70, Math.max(44, h * (last.tall ? .1 : .147))) + 'px');
      layer.innerHTML = spots({ ...last, h });
    };
    let stop = () => {}, gone = false;
    const enter = () => { stop(); show(root); stop = whenFit(root, draw); };
    const leave = value => { gone = true; stop(); resolve(value); };
    const visits = { shop: yourShop, pantry, atelier, sundries, clock, nursery, dairy: grower, glasshouse: grower, quay };
    const acts = {
      shut: day => { sound('no'); toast(`Opens on day ${day}.`, { ms: 1600 }); },
      closed: () => { sound('no'); toast('Closed for the night.', { ms: 1600 }); },
      place: async (id, tab) => { const out = await visits[id](s, save, PLACES.find(p => p.id === id), tab); if (out === 'open') return acts.open(); if (out === 'bloom') return bloom(s); if (out?.state) return leave(out); },
      visit: async id => { await door(s, id, save); },
      gifts: async () => { await gifts(s, save); },
      menu: async () => {
        const choice = await menu(s);
        if (choice === 'quit') return leave('quit');
        if (choice === 'ledger') return acts.place('shop', 'ledger');
      },
      book: () => guestBook(s),
      paper: () => gazette(s),
      sleep: () => leave('sleep'),
      open: async () => { if (await ready(s, save)) leave('open'); },
    };
    root.addEventListener('click', async e => {
      const b = e.target.closest('[data-do]');
      if (!b) return;
      const [name, arg] = b.dataset.do.split(':');
      sound('tap');
      await acts[name](arg);
      if (gone) return;
      if (root.isConnected && !root.classList.contains('exit')) draw(); else { music(night ? 'night' : 'town'); enter(); }
    });
    enter();
  });
}

// ---- pieces ----------------------------------------------------------------------------------

const row = (pic, name, text, button = '', cls = '') => `<div class="row ${cls}"><span class="pic">${pic}</span><div class="txt"><b>${name}</b><p>${text}</p></div>${button}</div>`;
/** Three lozenges: how many of a shop's shares are yours. */
const held = n => `<span class="held" role="img" aria-label="${n} of 3 shares">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
/** Notes that this shop has been visited. True the first time, when the keeper has more to say. */
const arrive = (s, save, p) => { if (s.seen[p.id]) return false; s.seen[p.id] = s.day; save(); return true; };
const keeper = (s, p, { first = false, line, plain = false } = {}) => {
  const n = C.shares(s, p.id), words = line ?? (first ? WELCOME[p.id][0] : n >= 3 ? WELCOME[p.id][1] : p.say);
  return `${closer}<header class="keeper"><span class="bust">${person(p.keeper, 'happy')}</span><div><h2>${p.name}</h2><p>${words}</p></div></header>
<div class="topbar mine">${purse(s)}${!plain && C.sharesOpen(s, p.id) ? `<button class="sharebtn" data-do="shares" aria-label="Shares: ${n} of 3 are yours">${held(n)}Shares</button>` : ''}</div>`;
};
const gold = (s, cost, act, word = '') => `<button class="btn small${s.gold < cost ? ' off' : ''}" data-do="${s.gold < cost ? `short:${cost - s.gold}` : act}">${word}${icon('coin')}${num(cost)}</button>`;
const stars = (s, cost, act) => `<button class="btn small teal${s.stars < cost ? ' off' : ''}" data-do="${s.stars < cost ? `dim:${cost - s.stars}` : act}">${icon('star')}${cost}</button>`;
const locked = level => `<span class="tag">${icon('lock')}Level ${level}</span>`;
const yours = `<span class="tag on">${icon('check')}Yours</span>`;
const poor = {
  short: n => { sound('no'); toast(`You need ${num(n)} more gold.`, { ms: 1800 }); return 'stay'; },
  dim: n => { sound('no'); toast(`You need ${n} more star${n === '1' ? '' : 's'}.`, { ms: 1800 }); return 'stay'; },
};
/** Wraps a purchase: plays the sound and saves if it went through. */
const deal = (save, f) => (...a) => { const ok = f(...a); sound(ok ? 'buy' : 'no'); if (ok) save(); };
const questDone = () => setTimeout(() => toast('Quest done!', { cls: 'gold', ms: 1800 }), 900);
const pipBody = x => `<span class="pip idle">${pip(x.hue)}</span>`;
const traits = x => `<span class="traits"><i title="Speed">Speed <b>${x.speed}</b></i><i title="Care">Care <b>${x.care}</b></i></span>`;
const things = list => list.map(k => `<span title="${ITEMS[k].name}">${icon(k)}</span>`).join('');

// ---- shares ----------------------------------------------------------------------------------

const shareRows = (s, p) => {
  const n = C.shares(s, p.id);
  return SHARES.text[p.id].map((line, i) => row(`<b class="nth">${i + 1}</b>`, ['First share', 'Second share', 'Third share'][i], line,
    i < n ? yours : i > n ? `<span class="tag">${icon('lock')}Later</span>` : gold(s, C.sharePrice(s, p.id), 'share'), i < n ? '' : i > n ? 'later' : 'lit')).join('');
};
/** The act behind a share's price tag. The last share of all closes the panel: the town then celebrates. */
const buyShare = (s, save, p) => async (_, { done }) => {
  const out = C.invest(s, p.id);
  sound(out ? 'level' : 'no');
  if (!out) return;
  save();
  if (out.quest) questDone();
  if (out.bloom) return done('bloom');
  toast(`A share in ${p.name} is yours. ${SHARES.text[p.id][C.shares(s, p.id) - 1]}`, { cls: 'gold' });
};
const sharesOf = (s, save, p) => async (_, { done }) => { const out = await sheet({
  label: `Shares in ${p.name}`,
  draw: () => `${closer}<header class="keeper"><span class="bust">${person(p.keeper, C.shares(s, p.id) >= 3 ? 'happy' : '')}</span><div><h2>Shares ${held(C.shares(s, p.id))}</h2><p>${C.shares(s, p.id) >= 3 ? 'All three are yours, partner.' : 'Three to be had. Each one changes something for good.'}</p></div></header>
<div class="topbar mine">${purse(s)}</div><div class="rows">${shareRows(s, p)}<p class="fine">${C.sharesHeld(s)} of the lane’s ${C.sharesInAll} shares are yours.</p></div>`,
  acts: { ...poor, share: buyShare(s, save, p) },
}); if (out === 'bloom') done('bloom'); };

// ---- your own shop ---------------------------------------------------------------------------

const TABS = [['counter', 'Counter', 'home'], ['store', 'Storeroom', 'basket'], ['ledger', 'Ledger', 'ledger']];

async function yourShop(s, save, p, tab = 'counter') {
  const pick = { ...s.designs };
  let seat = 0;
  const night = s.phase === 'evening', of = id => s.pips.find(x => x.id === id);
  const counter = () => {
    const own = s.own?.cells, have = DESIGNS.filter(d => s.designs[d.id] === true), kept = TYPES.flatMap(t => s.shelf[t].map(c => choc(c.recipe?.design ?? s.design, t, { own: c.recipe?.own ?? own, gold: c.gold, filling: c.filling })));
    const team = s.team.map(of), others = s.pips.filter(x => !s.team.includes(x.id));
    return `<h3>On sale${night ? ' tomorrow' : ' today'}</h3><div class="chips">${have.map(d => `<button class="chip" aria-pressed="${s.design === d.id}" data-do="sell:${d.id}">${choc(d.id, 'milk')}<b>${d.name}</b><small>${num(C.sellsFor(s, d.price))}</small></button>`).join('')}${s.own ? `<button class="chip" aria-pressed="${s.design === 'own'}" data-do="sell:own">${choc('own', 'milk', { own })}<b>${esc(s.own.name)}</b><small>${num(C.sellsFor(s, s.own.price))}</small></button>` : ''}</div>
${s.day >= 14 ? `<h3>Filling</h3><div class="chips"><button class="chip" aria-pressed="${!s.filling}" data-do="fill:none">${choc(s.design, 'milk', { own })}<b>Plain</b></button>${Object.entries(FILLINGS).map(([id, f]) => `<button class="chip${s.syrup[id] ? '' : ' off'}" aria-pressed="${s.filling === id}" data-do="fill:${id}">${choc(s.design, 'milk', { own, filling: f.color })}<b>${f.name}</b><small>${s.syrup[id]} left</small></button>`).join('')}</div>` : ''}
<h3>At the machine</h3><div class="chips team">${team.map((x, i) => `<button class="chip" aria-pressed="${seat === i && !!others.length}" data-do="seat:${i}">${pipBody(x)}<b>${x.name}</b>${traits(x)}</button>`).join('')}</div>
${others.map(x => row(pipBody(x), x.name, traits(x), `<button class="btn small" data-do="work:${x.id}">${icon('back')}Replace ${team[seat].name}</button>`)).join('')}
${kept.length ? `<h3>Already on the shelf</h3><p class="shelfline">${kept.join('')}</p>` : ''}`;
  };
  const store = () => {
    const own = s.own?.cells, moulds = DESIGNS.filter(d => d.id in s.designs), fitted = UPGRADES.filter(u => C.has(s, u.id));
    const cold = C.overnight(s).cold, cream = !cold ? 'Cream goes off overnight.' : cold === Infinity ? 'All of it keeps overnight.' : 'Up to 60 cream keeps overnight.';
    return `<h3>In the cupboard</h3><p class="cupboard">${Object.keys(INGREDIENTS).map(k => `<span>${icon(k)}<b>${s.stock[k]}</b></span>`).join('')}</p><p class="fine">${C.freeStock(s) ? 'Madame Praline pays for ingredients until day 3.' : cream}</p>
${s.day >= 14 ? `<p class="cupboard">${Object.keys(FILLINGS).map(id => `<span>${icon(id)}<b>${s.syrup[id]}</b></span>`).join('')}</p>` : ''}
${s.day >= 3 ? `<h3>In your apron</h3>${s.pocket.length ? `<p class="cupboard apron">${things(s.pocket)}</p>` : ''}<p class="fine">${s.pocket.length ? 'Ready for the next shop day.' : 'Empty.'} ${C.pocketKeeps(s) ? `${C.pocketKeeps(s) > 1 ? 'Three things' : 'One thing'} you don’t use in the shop will keep here.` : 'Things you don’t use in the shop are lost at closing. An apron with pockets keeps three.'}</p>` : ''}
${s.gifts ? `<h3>Gifts</h3>${row(icon('gift'), `${s.gifts} unopened`, 'From customers you served quickly.', `<button class="btn small teal" data-do="gifts">${icon('gift')}Open</button>`, 'lit')}` : ''}
${s.seeds.length ? `<h3>On the windowsill</h3>${s.seeds.map(x => `<p class="seedling">${icon('seed')}${x.golden ? 'A golden seed' : 'A seed'} sprouts on day ${x.day}.</p>`).join('')}` : ''}
<h3>${gear('duo')}Moulds</h3><div class="chips tiny">${moulds.map(d => `<span class="chip${s.designs[d.id] ? '' : ' off'}">${choc(d.id, 'milk')}<b>${d.name}</b><small>${s.designs[d.id] ? num(C.sellsFor(s, d.price)) : 'To learn'}</small></span>`).join('')}${s.own ? `<span class="chip">${choc('own', 'milk', { own })}<b>${esc(s.own.name)}</b><small>${num(C.sellsFor(s, s.own.price))}</small></span>` : ''}</div>
${fitted.length ? `<h3>${gear('motor')}Fittings</h3><div class="chips tiny">${fitted.map(u => `<span class="chip">${gear(u.id, C.step(s, u.id) - 1)}<b>${u.steps[C.step(s, u.id) - 1].name}</b></span>`).join('')}</div>` : s.day >= 6 ? '<h3>Fittings</h3><p class="fine">Nothing yet. Otto sells them at Odds & Ends.</p>' : ''}`;
  };
  const ledger = () => {
    const days = s.history, sold = days.reduce((n, d) => n + d.sales, 0), best = days.reduce((a, b) => b.sales > (a?.sales ?? -1) ? b : a, null), mine = C.sharesHeld(s);
    const friends = GUESTS.reduce((n, g) => n + C.friendship(s, g.id), 0);
    const deedRow = () => s.deed ? `<p>Signed on day ${s.deed}, framed and hung above the till.</p>` : `<div class="deedrow"><div class="meter${s.gold >= DEED ? ' made' : ''}"><i style="transform:scaleX(${Math.min(1, s.gold / DEED)})"></i><em>${num(Math.min(s.gold, DEED))} of ${num(DEED)}</em></div>${s.gold >= DEED ? `<button class="btn small" data-do="deed">${icon('deed')}Buy it</button>` : `<small>by the evening of day ${s.deedDay}</small>`}</div>`;
    return `<h3>${icon('deed')}The deed</h3>${deedRow()}
${s.day >= SHARES.from.dairy ? `<h3>The lane</h3>${s.bloom ? `<p>In bloom since day ${s.bloom}: you are a partner behind every door.</p>` : `<div class="deedrow"><div class="meter"><i style="transform:scaleX(${mine / C.sharesInAll})"></i><em>${mine} of ${C.sharesInAll} shares</em></div><small>three in each shop, and the lane is in bloom</small></div>`}` : ''}
<h3>The last days</h3>${days.length ? `<ol class="days">${days.slice(-7).reverse().map(d => `<li><b>Day ${d.day}</b><span>${icon('coin')}${num(d.sales)}</span><span>${d.percent}%</span><i class="rk rk${d.rank}">${icon('rosette')}<b>${d.rank}</b></i></li>`).join('')}</ol>` : '<p class="fine">Nothing in the book yet. Open the shop!</p>'}
${days.length ? `<h3>All in all</h3><ul class="tally"><li><b>${days.length}</b>days open</li><li><b>${num(sold)}</b>gold taken</li><li><b>${num(best.sales)}</b>best day</li><li><b>${days.filter(d => d.rank === 'S').length}</b>S ranks</li><li><b>${friends}</b>hearts won</li></ul>` : ''}`;
  };
  const out = await sheet({
    label: 'Your shop',
    draw: () => `${closer}<h2>${icon('home')}Your shop</h2><div class="topbar mine">${purse(s)}</div>
<div class="tabs" role="tablist">${TABS.map(([id, name, art]) => `<button role="tab" aria-selected="${tab === id}" data-do="tab:${id}">${icon(art)}${name}</button>`).join('')}</div>
<div class="rows">${{ counter, store, ledger }[tab]()}</div>${night ? '' : `<button class="btn big" data-do="close:open">${icon('home')}Open the shop</button>`}`,
    acts: {
      tab: (id, { button }) => { tab = id; sound('select'); const rows = button.closest('.sheet').querySelector('.rows'); if (rows) rows.scrollTop = 0; },
      sell: id => { if (C.chooseDesign(s, id)) { sound('select'); save(); } },
      fill: id => { if (id !== 'none' && !s.syrup[id]) { sound('no'); toast('Mrs. Crumb sells it at the Pantry.', { ms: 1800 }); return 'stay'; } s.filling = id === 'none' ? null : id; sound('select'); save(); },
      seat: i => { seat = +i; sound('select'); },
      work: id => { C.employ(s, +id, seat); sound('serve'); save(); },
      gifts: () => gifts(s, save),
      deed: (_, { done }) => { done('deed'); },
    },
  });
  if (out === 'deed') { await deed(s, save); return undefined; }
  return out;
}

/** Last check before opening: enough in the cupboard? */
async function ready(s, save) {
  if (C.freeStock(s) || s.day < pantryFrom) return true;
  const { packs, cost } = C.restock(s);
  if (!cost) return true;
  const list = Object.entries(packs).filter(x => x[1]).map(([k, n]) => `<span>${icon(k)}<b>${n * PACK}</b></span>`).join('');
  const dear = C.deliveryPrice(s, 'sugar') >= DELIVERY;
  const out = await sheet({
    cls: 'small', label: 'Running low',
    draw: () => `<div class="ask"><span class="bust">${person('crumb')}</span><h2>Running low</h2><p>That won’t last a busy day. ${dear ? `Anything you run out of is delivered at ${DELIVERY} gold a piece, more than double.` : 'What you run out of comes round at the shelf price, partner, but why wait?'}</p><p class="cupboard">${list}</p>
<div class="pair"><button class="btn plain" data-do="close:risk">${icon('play')}Open anyway</button>${gold(s, cost, 'stock', 'Stock up')}</div></div>`,
    acts: { ...poor, stock: (_, { done }) => { C.buyRestock(s); sound('buy'); save(); done('go'); } },
  });
  return out === 'go' || out === 'risk';
}

// ---- the shops -------------------------------------------------------------------------------

const packRow = (s, k) => row(icon(k), `${INGREDIENTS[k].name} <small>you have ${s.stock[k]}</small>`, INGREDIENTS[k].note, gold(s, C.packPrice(s, k), `pack:${k}`, `<small>${PACK} for</small>`));

function pantry(s, save, p) {
  const first = arrive(s, save, p);
  return sheet({
    label: p.name,
    draw: () => {
      const { cost } = C.restock(s);
      return `${keeper(s, p, { first })}<div class="rows">
${cost ? row(icon('basket'), 'Everything for today', 'As much as a busy day takes.', gold(s, cost, 'all'), 'lit') : row(icon('check'), 'You’re set for today', 'Anything more is for the days after.', '', 'lit')}
${Object.keys(INGREDIENTS).map(k => packRow(s, k)).join('')}
${s.day >= 14 ? `<h3>Syrups</h3>${Object.entries(FILLINGS).map(([id, f]) => row(icon(id), `${f.name} <small>you have ${s.syrup[id]}</small>`, `Each chocolate sells for ${Math.round(f.add * 100)}% more.`, gold(s, f.pack, `syrup:${id}`, `<small>${PACK} for</small>`))).join('')}` : ''}</div>`;
    },
    acts: { ...poor, shares: sharesOf(s, save, p), all: deal(save, () => C.buyRestock(s)), pack: deal(save, k => C.buyPack(s, k)), syrup: deal(save, id => C.buySyrup(s, id)) },
  });
}

/** The Dairy and the Glasshouse: what they grow, and the shares that make it cheaper. */
function grower(s, save, p) {
  const first = arrive(s, save, p), what = { dairy: 'cream', glasshouse: 'cocoa' }[p.id];
  return sheet({
    label: p.name,
    draw: () => `${keeper(s, p, { first, plain: true })}<div class="rows">${packRow(s, what)}<h3>Shares ${held(C.shares(s, p.id))}</h3>${shareRows(s, p)}</div>`,
    acts: { ...poor, pack: deal(save, k => C.buyPack(s, k)), share: buyShare(s, save, p) },
  });
}

function atelier(s, save, p) {
  const first = arrive(s, save, p);
  const learned = (id, r) => { save(); sound('level'); toast(`${C.design(id).name} learned. Every chocolate now sells for ${num(C.priceNow(s))}.`, { cls: 'gold' }); if (r?.quest) setTimeout(() => toast('Quest done!', { cls: 'gold', ms: 1800 }), 3400); };
  return sheet({
    label: p.name,
    draw: () => {
      const next = DESIGNS.filter(d => d.level > s.level).slice(0, 2), untried = Object.values(s.designs).includes(false);
      return `${keeper(s, p, { first })}<div class="rows">${untried ? '<p>Learn a mould by tracing it once around. Or pay in stars, and Fern shows you how.</p>' : ''}
${s.day >= 10 ? row(choc(s.own ? 'own' : 'heart', 'milk', { own: s.own?.cells }), s.own ? esc(s.own.name) : 'Your own drawing', s.own ? `Sells for ${num(C.sellsFor(s, s.own.price))}. Draw it again as your level grows.` : `Draw a chocolate and Fern will cut the mould.`, `<button class="btn small teal" data-do="draw">${icon('pencil')}${s.own ? 'Redraw' : 'Draw'}</button>`, 'lit') : ''}
${DESIGNS.filter(d => d.level <= s.level || next.includes(d) || d.id in s.designs).map(d => {
        const has = s.designs[d.id], pic = choc(d.id, 'milk'), sells = `Sells for ${num(C.sellsFor(s, d.price))}.`;
        if (has === true) return row(pic, d.name, sells, s.design === d.id ? `<span class="tag on">${icon('check')}On sale</span>` : `<button class="btn plain small" data-do="sell:${d.id}">${icon('check')}Sell this</button>`);
        if (has === false) return row(pic, d.name, sells, `<div class="two-up">${gold(s, C.lessonPrice(s, d.id), `learn:${d.id}`, 'Try ')}${stars(s, C.lessonStars(d.id), `skip:${d.id}`)}</div>`);
        return row(pic, d.name, sells, s.level >= d.level ? gold(s, C.mouldPrice(s, d.id), `buy:${d.id}`, 'Mould ') : locked(d.level), s.level >= d.level ? '' : 'later');
      }).join('')}</div>`;
    },
    acts: {
      ...poor,
      shares: sharesOf(s, save, p),
      sell: id => { C.chooseDesign(s, id); sound('select'); save(); },
      buy: deal(save, id => C.buyDesign(s, id)),
      draw: () => drawing(s, save),
      skip: id => { const r = C.learn(s, id, true); if (r) learned(id, r); },
      learn: async id => {
        if (!C.payLesson(s, id)) return;
        sound('buy');
        save();
        if (await lesson(id)) learned(id, C.learn(s, id));
        else toast('Not this time. Fern will melt it down and you can try again.');
      },
    },
  });
}

/** Otto's shelves: what you can buy now comes first, then what needs a higher level, then what is yours. */
function sundries(s, save, p) {
  const first = arrive(s, save, p);
  const place = u => { const next = C.nextStep(s, u.id); return !next ? 2 : s.level < next.level ? 1 : 0; };
  return sheet({
    label: p.name,
    draw: () => `${keeper(s, p, { first })}<div class="rows">${[...UPGRADES].sort((a, b) => place(a) - place(b)).map(u => {
      const n = C.step(s, u.id), next = C.nextStep(s, u.id), mine = u.steps[n - 1];
      if (!next) return row(gear(u.id, n - 1), mine.name, mine.text, yours);
      const late = s.level < next.level, opens = C.gearDay(next);
      if (s.day < opens || (next.stage && !C.shares(s, p.id))) {
        const label = s.day < opens ? 'Day ' + opens : 'Buy a share';
        return row(gear(u.id, n), next.name, next.text, `<span class="tag">${label}</span>`, 'later');
      }
      return row(gear(u.id, n), next.name, `${next.text}${mine ? ` <small>In place of your ${mine.name.toLowerCase()}.</small>` : ''}`, late ? locked(next.level) : gold(s, C.stepPrice(s, u.id), `buy:${u.id}`), late ? 'later' : '');
    }).join('')}</div>`,
    acts: { ...poor, shares: sharesOf(s, save, p), buy: deal(save, id => C.buyUpgrade(s, id)) },
  });
}

async function clock(s, save, p) {
  const first = arrive(s, save, p), then = s.before && s.history.at(-1), out = await sheet({
    label: p.name,
    draw: () => `${keeper(s, p, { first })}<div class="rows">${then
      ? row(icon('bookmark'), `Back to the morning of day ${then.day}`, `You sold ${num(then.sales)} that day, ${then.percent}% of the target, rank ${then.rank}. Everything since will not have happened.`, gold(s, C.rewindPrice(s), 'back'))
      : row(icon('watch'), 'Nothing in the drawer', 'Come back when there is a day behind you.')}</div>`,
    acts: { ...poor, shares: sharesOf(s, save, p), back: (_, { done }) => done('back') },
  });
  if (out === 'bloom') return out;
  if (out !== 'back' || !await ask({ who: 'tock', head: 'Turn it back?', text: `It will be the morning of day ${then.day} again, less ${num(C.rewindPrice(s))} gold.`, yes: 'Turn it back', no: 'Leave it' })) return undefined;
  return { state: C.rewind(s) };
}

// ---- the nursery -----------------------------------------------------------------------------

function nursery(s, save, p) {
  const first = arrive(s, save, p);
  let place = 0;
  const pairing = new Set(), of = id => s.pips.find(x => x.id === id);
  return sheet({
    label: p.name,
    draw: () => {
      const team = s.team.map(of), others = s.pips.filter(x => !s.team.includes(x.id)), two = [...pairing].map(of), full = s.pips.length + s.seeds.length >= 9;
      return `${keeper(s, p, { first })}<div class="rows"><p>Speed makes a pip cook faster. Care makes its chocolates sell for more.</p>
<h3>At the machine</h3><div class="chips team">${team.map((x, i) => `<button class="chip" aria-pressed="${place === i && !!others.length}" data-do="place:${i}">${pipBody(x)}<b>${x.name}</b>${traits(x)}</button>`).join('')}</div>
${others.length ? `<h3>Resting</h3>${others.map(x => row(pipBody(x), x.name, traits(x), `<div class="two-up"><button class="btn small" data-do="work:${x.id}">${icon('back')}Replace ${team[place].name}</button><button class="btn small plain" data-do="free:${x.id}">${icon('leave')}Let go</button></div>`)).join('')}` : ''}
${s.market.length ? `<h3>Looking for work</h3>${s.market.map(x => row(pipBody(x), x.name, traits(x), s.pips.length < 9 ? gold(s, C.pipPrice(s, x), `hire:${x.id}`) : '<span class="tag">Full house</span>')).join('')}` : ''}
<h3>Plant a seed</h3><p>${full ? 'Nine pips and seeds is all the shop can hold.' : `Choose two parents. The young one takes after the better of them and sprouts in ${C.sprout(s)} days.`}</p>
${full ? '' : `<div class="chips tiny">${s.pips.map(x => `<button class="chip" aria-pressed="${pairing.has(x.id)}" data-do="mate:${x.id}">${pipBody(x)}<b>${x.name}</b></button>`).join('')}</div>${two.length === 2 ? gold(s, C.pairPrice(s, ...two), 'plant', 'Plant ') : ''}`}
${s.seeds.map(x => `<p class="seedling">${icon('seed')}${x.golden ? 'A golden seed' : 'A seed'} sprouts on day ${x.day}.</p>`).join('')}</div>`;
    },
    acts: {
      ...poor,
      shares: sharesOf(s, save, p),
      place: i => { place = +i; sound('select'); },
      work: id => { C.employ(s, +id, place); sound('serve'); save(); },
      free: async id => { if (await ask({ who: 'pepper', head: `Let ${of(+id).name} go?`, text: 'There’s always room in the Nursery garden.', yes: 'Let go', no: 'Keep' })) { pairing.delete(+id); C.letGo(s, +id); save(); } },
      hire: deal(save, id => C.buyPip(s, +id)),
      mate: id => { const n = +id; if (pairing.has(n)) pairing.delete(n); else { if (pairing.size > 1) pairing.delete([...pairing][0]); pairing.add(n); } sound('select'); },
      plant: deal(save, () => { const ok = C.pair(s, ...pairing); if (ok) pairing.clear(); return ok; }),
    },
  });
}

// ---- the quay --------------------------------------------------------------------------------

/** How one piece of cargo is shown: picture, name, and a line about it. */
const CARGO = {
  crate: (s, o) => [icon(o.what), `Crate of ${INGREDIENTS[o.what].name.toLowerCase()}`, `${o.n} at once. The Pantry would ask ${num(o.was)}.${o.what === 'cream' ? ' It keeps no better than hers.' : ''}`],
  item: (s, o) => [icon(o.id), ITEMS[o.id].name, `${ITEMS[o.id].text} Goes in your apron for the next shop day.`],
  stars: (s, o) => [icon('star'), `${o.n} stars`, 'They fell on the deck one clear night.'],
  seed: s => [icon('seed'), 'A pip seed', `From somewhere warm. Sprouts in ${C.sprout(s)} days.`],
  mould: (s, o) => [choc(o.id, 'milk'), `${C.design(o.id).name} mould`, `Sells for ${num(C.sellsFor(s, C.design(o.id).price))}, and you needn’t wait for level ${C.design(o.id).level}. You still have to learn it.`],
  syrup: (s, o) => [icon(o.id), `${FILLINGS[o.id].name} syrup`, `${o.n} portions, cheaper than ashore.`],
};
const SNAG = { pocket: 'Apron full', house: 'Full house' };

function quay(s, save, p) {
  const first = arrive(s, save, p), of = id => s.pips.find(x => x.id === id);
  return sheet({
    label: p.name,
    draw: () => {
      const resting = s.pips.length > 3 ? s.pips.filter(x => !s.team.includes(x.id)) : [];
      return `${keeper(s, p, { first })}<div class="rows"><h3 class="withstall">${house('bazaar')}Off the boat</h3>
${s.cargo.list.map((o, i) => {
        const [pic, name, text] = CARGO[o.kind](s, o), snag = C.cargoSnag(s, o);
        return row(pic, name, text, o.gone ? '<span class="tag">Sold</span>' : SNAG[snag] ? `<span class="tag">${SNAG[snag]}</span>` : gold(s, o.cost, `cargo:${i}`), o.gone ? 'later' : '');
      }).join('')}<p class="fine">New cargo on day ${C.nextTide(s)}.</p>
${resting.length ? `<h3>Hands wanted</h3>${resting.map(x => row(pipBody(x), x.name, traits(x), `<button class="btn small plain" data-do="berth:${x.id}">Sign on ${icon('coin')}${num(C.berthPay(s, x))}</button>`)).join('')}` : ''}
<h3>After closing</h3><p class="fine">Whatever won’t keep until morning, the captain buys at ${C.shares(s, 'quay') >= 3 ? 'two fifths' : 'a fifth'} of its price. You needn’t come down: he sends a boy.</p></div>`;
    },
    acts: {
      ...poor,
      shares: sharesOf(s, save, p),
      cargo: i => { const out = C.buyCargo(s, +i); sound(out ? 'buy' : 'no'); if (!out) return; save(); if (out.quest) questDone(); },
      berth: async id => {
        const x = of(+id);
        if (!await ask({ who: 'brine', head: `${x.name} goes to sea?`, text: `Ship’s cook on the Salty Biscuit, for ${num(C.berthPay(s, x))} gold. The postcards will be sticky.`, yes: 'Sign on', no: 'Keep' })) return;
        if (C.sendToSea(s, +id)) { sound('coins'); save(); }
      },
    },
  });
}

// ---- evenings --------------------------------------------------------------------------------

function door(s, id, save) {
  const g = C.guest(id);
  let r = null;
  return sheet({
    cls: 'small', label: g.name,
    draw: () => {
      const seen = s.visited.includes(id), mood = r ? r.likes ? 'happy' : 'cross' : seen ? 'happy' : '';
      const line = r ? r.golden ? 'A golden one? For me?' : THANKS[id][r.likes ? 0 : 1] : seen ? 'You’ve already been by. Come in from the cold, though.' : g.note;
      return `${closer}<div class="ask porch"><span class="bust big">${person(id, mood)}</span><h2>${g.name}</h2>${hearts(C.friendship(s, id))}<p>${line}</p>${r?.up ? '<p class="warm">You’re closer friends now: more visits, better tips.</p>' : ''}
${seen ? `<button class="btn" data-do="close">${icon('sleep')}Good night</button>` : TYPES.some(t => s.leftovers[t].length) ? `<div class="chips">${TYPES.map(t => { const pile = s.leftovers[t], golden = pile.some(c => c.gold); return `<button class="chip${pile.length ? '' : ' off'}" data-do="${pile.length ? `give:${t}` : 'none'}">${choc(s.design, t, { own: s.own?.cells, gold: golden })}<b>${golden ? 'Golden' : TYPE_NAME[t]}</b><small>${pile.length} left</small></button>`; }).join('')}</div>` : '<p>You have nothing left to bring tonight.</p>'}</div>`;
    },
    acts: {
      none: () => { sound('no'); return 'stay'; },
      give: t => { r = C.giveTo(s, id, t); sound(r.golden ? 'golden' : r.likes ? 'cool' : 'bad'); save(); },
    },
  });
}

/** Gifts are unwrapped one at a time: a rattle first, then what was inside. */
function gifts(s, save) {
  let got = null, rattling = false;
  const tell = {
    gold: r => [icon('coin'), r.purse ? `A whole purse: ${num(r.n)} gold!` : `${num(r.n)} gold!`], stars: r => [icon('star'), `${r.n} stars!`],
    design: r => [choc(r.id, 'milk'), `A ${C.design(r.id).name} mould! Learn it at the Atelier.`],
    seed: r => [icon('seed'), `${r.golden ? 'A golden pip seed!' : 'A pip seed.'} It sprouts in ${r.days} days.`],
    syrup: r => [icon(r.id), `${r.n} portions of ${FILLINGS[r.id].name.toLowerCase()} syrup.`],
    nothing: () => [icon('ribbon'), 'Just a very nice ribbon.'],
  };
  return sheet({
    cls: 'small', label: 'Gifts',
    draw: () => {
      const [pic, text] = got && !rattling ? tell[got.kind](got) : [icon('gift'), rattling ? 'It rattles…' : 'Somebody left this for you.'];
      const prize = got && !rattling ? ` open ${got.kind}${got.purse ? ' purse' : ''}` : rattling ? ' rattle' : '';
      return `<div class="ask"><span class="prizepic${prize}">${pic}</span><h2>${text}</h2>${got || rattling ? '' : '<p>There’s no card.</p>'}<div class="pair">${rattling ? '' : `${got ? `<button class="btn plain" data-do="close">${icon('heart')}Lovely</button>` : ''}${s.gifts ? `<button class="btn" data-do="tear">${icon('gift')}${got ? `Open another (${s.gifts})` : 'Open it'}</button>` : ''}`}</div></div>`;
    },
    acts: {
      tear: async (_, { paint }) => {
        rattling = true;
        sound('paper');
        paint();
        await new Promise(f => setTimeout(f, calm() ? 0 : 650));
        got = C.openGift(s);
        rattling = false;
        sound(got.kind === 'nothing' ? 'paper' : got.purse ? 'level' : got.kind === 'gold' ? 'coins' : 'star');
        save();
      },
    },
  });
}
