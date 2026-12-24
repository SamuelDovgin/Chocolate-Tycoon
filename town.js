// The lane between shop days: a map with places to visit, and what you can do in each.

import * as C from './career.js';
import { TYPES } from './engine.js';
import { GUESTS, PLACES, DESIGNS, UPGRADES, INGREDIENTS, FILLINGS, INVEST, PACK, DELIVERY, TYPE_NAME, THANKS, DEED } from './data.js';
import { person, pip, choc, icon, gear } from './art.js';
import { townScene, house, SPOTS } from './scenes.js';
import { h, show, whenFit, sheet, toast, num, esc } from './stage.js';
import { sound, music } from './audio.js';
import { lesson, drawing } from './workshop.js';
import { purse, menu, guestBook, gazette, hearts, closer, ask, deed } from './cards.js';

/** Where the three guests without a house take their evening walk. */
const WALKS = { tall: { blanche: [0.6, 0.625], brine: [0.43, 0.46], sel: [0.62, 0.355] }, wide: { blanche: [0.47, 0.67], brine: [0.5, 0.45], sel: [0.4, 0.45] } };

/** Resolves to 'open', 'sleep', 'quit', or { state } after a visit to the clock tower. */
export function town(s, save) {
  const night = s.phase === 'evening';
  music(night ? 'night' : 'town');
  return new Promise(resolve => {
    const root = h(`<section class="screen town${night ? ' night' : ''}"><div class="map"></div><div class="spots"></div><header class="topbar"></header><footer class="dock"></footer></section>`);
    const $ = q => root.querySelector(q);
    const open = p => p.from <= s.day, home = p => GUESTS.find(g => g.place === p.id && g.from <= s.day);
    const face = (g, x, y) => `<button class="face${s.visited.includes(g.id) ? ' seen' : ''}" style="left:${x}px;top:${y}px" data-do="visit:${g.id}" aria-label="Visit ${g.name}"><span>${person(g.id)}</span>${s.visited.includes(g.id) ? icon('check') : ''}</button>`;
    const spots = v => {
      const shape = v.tall ? 'tall' : 'wide', out = [], scale = Math.max(0.8, Math.min(1.15, v.h / (v.tall ? 680 : 536)));
      for (const p of PLACES) {
        const [x, y, size] = SPOTS[shape][p.id], g = night && p.id !== 'shop' && home(p), w = 88 * size * scale;
        const act = !open(p) ? `shut:${p.from}` : night ? g ? `visit:${g.id}` : 'closed' : `place:${p.id}`;
        out.push([y, `<button class="spot at-${p.id}${open(p) ? '' : ' shut'}" style="left:${x * v.w}px;top:${y * v.h}px;width:${w}px" data-do="${act}">${house(p.id)}<span class="sign">${open(p) ? p.name : `${icon('lock')}Day ${p.from}`}</span>${open(p) && p.from === s.day && !night && p.id !== 'shop' ? '<b class="new">New</b>' : ''}</button>`]);
        if (g) out.push([y + 0.001, face(g, Math.min(x * v.w + w * 0.42, v.w - 34), Math.max(y * v.h - w * 0.92, 90))]);
      }
      if (night) for (const g of GUESTS) if (!g.place && g.from <= s.day) out.push([1, face(g, WALKS[shape][g.id][0] * v.w, WALKS[shape][g.id][1] * v.h)]);
      return out.sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
    };
    let last = null;
    const draw = v => {
      if (v) { last = { ...v, h: v.h - 64 }; $('.map').innerHTML = `<div style="height:${last.h}px">${townScene(v.w, last.h)}</div>`; }
      $('.spots').innerHTML = spots(last);
      $('.topbar').innerHTML = `<div class="when">${icon(night ? 'moon' : 'sun')}<b>Day ${s.day}</b></div>${purse(s)}<button class="round" data-do="menu" aria-label="Menu">${icon('pause')}</button>`;
      const left = TYPES.map(t => [t, s.leftovers[t].length]).filter(x => x[1]);
      $('.dock').innerHTML = night
        ? `<p class="strip">${s.day < 7 ? 'The lane is quiet.' : left.length ? `<b>Leftovers</b> ${left.map(([t, n]) => `<span>${choc(s.design, t, { own: s.own?.cells })}${n}</span>`).join('')} One each for the neighbours?` : 'Nothing left over tonight. The neighbours will survive.'}</p>
<div class="keyrow">${s.gifts ? `<button class="btn teal" data-do="gifts">${icon('gift')}Open ${s.gifts > 1 ? `${s.gifts} gifts` : 'the gift'}</button>` : `<button class="btn plain" data-do="book" aria-label="Guest book">${icon('book')}</button>`}<button class="btn big" data-do="sleep">Good night</button></div>`
        : `<p class="strip"><b>Quest</b> ${esc(C.questText(s.quest))}${s.questDone ? icon('check') : ''}</p><div class="keyrow"><button class="btn plain" data-do="paper" aria-label="Read the paper again">${icon('paper')}</button><button class="btn big" data-do="open">Open the shop</button><button class="btn plain" data-do="book" aria-label="Guest book">${icon('book')}</button></div>`;
    };
    let stop = () => {}, gone = false;
    const enter = () => { stop(); show(root); stop = whenFit(root, draw); };
    const leave = value => { gone = true; stop(); resolve(value); };
    const visits = { shop: yourShop, pantry, atelier, sundries, clock, nursery, dairy: partner, glasshouse: partner };
    const acts = {
      shut: day => { sound('no'); toast(`Opens on day ${day}.`, { ms: 1600 }); },
      closed: () => { sound('no'); toast('Closed for the night.', { ms: 1600 }); },
      place: async id => { const out = await visits[id](s, save, PLACES.find(p => p.id === id)); if (out === 'open') return acts.open(); if (out?.state) return leave(out); },
      visit: async id => { await door(s, id, save); },
      gifts: async () => { await gifts(s, save); },
      menu: async () => { if (await menu(s) === 'quit') leave('quit'); },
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
const keeper = (s, p, line = p.say) => `${closer}<header class="keeper"><span class="bust">${person(p.keeper, 'happy')}</span><div><h2>${p.name}</h2><p>${line}</p></div></header><div class="topbar mine">${purse(s)}</div>`;
const gold = (s, cost, act, word = '') => `<button class="btn small${s.gold < cost ? ' off' : ''}" data-do="${s.gold < cost ? `short:${cost - s.gold}` : act}">${word}${icon('coin')}${num(cost)}</button>`;
const stars = (s, cost, act) => `<button class="btn small teal${s.stars < cost ? ' off' : ''}" data-do="${s.stars < cost ? `dim:${cost - s.stars}` : act}">${icon('star')}${cost}</button>`;
const locked = level => `<span class="tag">${icon('lock')}Level ${level}</span>`;
const poor = {
  short: n => { sound('no'); toast(`You need ${num(n)} more gold.`, { ms: 1800 }); return 'stay'; },
  dim: n => { sound('no'); toast(`You need ${n} more star${n === '1' ? '' : 's'}.`, { ms: 1800 }); return 'stay'; },
};
/** Wraps a purchase: plays the sound and saves if it went through. */
const deal = (save, f) => (...a) => { const ok = f(...a); sound(ok ? 'buy' : 'no'); if (ok) save(); };

// ---- your own shop ---------------------------------------------------------------------------

async function yourShop(s, save) {
  const pick = { ...s.designs };
  const out = await sheet({
    label: 'Your shop',
    draw: () => {
      const own = s.own?.cells, have = DESIGNS.filter(d => pick[d.id] === true), kept = TYPES.flatMap(t => s.shelf[t].map(c => choc(s.design, t, { own, gold: c.gold })));
      return `${closer}<h2>Your shop</h2><div class="topbar mine">${purse(s)}</div><div class="rows">
<h3>On sale today</h3><div class="chips">${have.map(d => `<button class="chip" aria-pressed="${s.design === d.id}" data-do="sell:${d.id}">${choc(d.id, 'milk')}<b>${d.name}</b><small>${num(d.price)}</small></button>`).join('')}${s.own ? `<button class="chip" aria-pressed="${s.design === 'own'}" data-do="sell:own">${choc('own', 'milk', { own })}<b>${esc(s.own.name)}</b><small>${num(s.own.price)}</small></button>` : ''}</div>
${s.day >= 14 ? `<h3>Filling</h3><div class="chips"><button class="chip" aria-pressed="${!s.filling}" data-do="fill:none">${choc(s.design, 'milk', { own })}<b>Plain</b></button>${Object.entries(FILLINGS).map(([id, f]) => `<button class="chip${s.syrup[id] ? '' : ' off'}" aria-pressed="${s.filling === id}" data-do="fill:${id}">${choc(s.design, 'milk', { own, filling: f.color })}<b>${f.name}</b><small>${s.syrup[id]} left</small></button>`).join('')}</div>` : ''}
${kept.length ? `<h3>Already on the shelf</h3><p class="shelfline">${kept.join('')}</p>` : ''}
<h3>In the cupboard</h3><p class="cupboard">${Object.keys(INGREDIENTS).map(k => `<span>${icon(k)}<b>${s.stock[k]}</b></span>`).join('')}</p>
<h3>The deed</h3>${s.deed ? '<p>Signed, framed and hung above the till.</p>' : `<div class="deedrow"><div class="meter${s.gold >= DEED ? ' made' : ''}"><i style="transform:scaleX(${Math.min(1, s.gold / DEED)})"></i><em>${num(Math.min(s.gold, DEED))} of ${num(DEED)}</em></div>${s.gold >= DEED ? '<button class="btn small" data-do="deed">Buy it</button>' : `<small>by the evening of day ${s.deedDay}</small>`}</div>`}</div>
<button class="btn big" data-do="close:open">Open the shop</button>`;
    },
    acts: {
      sell: id => { if (C.chooseDesign(s, id)) { sound('select'); save(); } },
      fill: id => { if (id !== 'none' && !s.syrup[id]) { sound('no'); toast('Mrs. Crumb sells it at the Pantry.', { ms: 1800 }); return 'stay'; } s.filling = id === 'none' ? null : id; sound('select'); save(); },
      deed: (_, { done }) => { done('deed'); },
    },
  });
  if (out === 'deed') { await deed(s, save); return undefined; }
  return out;
}

/** Last check before opening: enough in the cupboard? */
async function ready(s, save) {
  if (C.freeStock(s)) return true;
  const { packs, cost } = C.restock(s);
  if (!cost) return true;
  const list = Object.entries(packs).filter(x => x[1]).map(([k, n]) => `<span>${icon(k)}<b>${n * PACK}</b></span>`).join('');
  const out = await sheet({
    cls: 'small', label: 'Running low',
    draw: () => `<div class="ask"><span class="bust">${person('crumb')}</span><h2>Running low</h2><p>That won’t last a busy day. Anything you run out of is delivered at ${DELIVERY} gold a piece, more than double.</p><p class="cupboard">${list}</p>
<div class="pair"><button class="btn plain" data-do="close:risk">Open anyway</button>${gold(s, cost, 'stock', 'Stock up')}</div></div>`,
    acts: { ...poor, stock: (_, { done }) => { C.buyRestock(s); sound('buy'); save(); done('go'); } },
  });
  return out === 'go' || out === 'risk';
}

// ---- the shops -------------------------------------------------------------------------------

function pantry(s, save, p) {
  return sheet({
    label: p.name,
    draw: () => {
      const { cost } = C.restock(s);
      return `${keeper(s, p)}<div class="rows">
${cost ? row(`<span class="trio">${['cream', 'cocoa', 'sugar'].map(k => icon(k)).join('')}</span>`, 'Everything for today', 'As much as a busy day takes.', gold(s, cost, 'all'), 'lit') : row(icon('check'), 'You’re set for today', 'Anything more is for the days after.', '', 'lit')}
${Object.entries(INGREDIENTS).map(([k, g]) => row(icon(k), `${g.name} <small>you have ${s.stock[k]}</small>`, g.note, gold(s, C.packPrice(s, k), `pack:${k}`, `<small>${PACK} for</small>`))).join('')}
${s.day >= 14 ? `<h3>Syrups</h3>${Object.entries(FILLINGS).map(([id, f]) => row(choc('button', 'dark', { filling: f.color }), `${f.name} <small>you have ${s.syrup[id]}</small>`, `Each chocolate sells for ${Math.round(f.add * 100)}% more.`, gold(s, f.pack, `syrup:${id}`, `<small>${PACK} for</small>`))).join('')}` : ''}</div>`;
    },
    acts: { ...poor, all: deal(save, () => C.buyRestock(s)), pack: deal(save, k => C.buyPack(s, k)), syrup: deal(save, id => C.buySyrup(s, id)) },
  });
}

function atelier(s, save, p) {
  const learned = (id, r) => { save(); sound('level'); toast(`${C.design(id).name} learned. Every chocolate now sells for ${num(C.priceNow(s))}.`, { cls: 'gold' }); if (r?.quest) setTimeout(() => toast('Quest done!', { cls: 'gold', ms: 1800 }), 3400); };
  return sheet({
    label: p.name,
    draw: () => {
      const next = DESIGNS.filter(d => d.level > s.level).slice(0, 2), untried = Object.values(s.designs).includes(false);
      return `${keeper(s, p)}<div class="rows">${untried ? '<p>Learn a mould by tracing it once around. Or pay in stars, and Fern shows you how.</p>' : ''}
${s.day >= 10 ? row(choc(s.own ? 'own' : 'heart', 'milk', { own: s.own?.cells }), s.own ? esc(s.own.name) : 'Your own drawing', s.own ? `Sells for ${num(s.own.price)}. Draw it again as your level grows.` : 'Draw a chocolate and Fern will cut the mould.', `<button class="btn small teal" data-do="draw">${s.own ? 'Redraw' : 'Draw'}</button>`, 'lit') : ''}
${DESIGNS.filter(d => d.level <= s.level || next.includes(d) || d.id in s.designs).map(d => {
        const has = s.designs[d.id], pic = choc(d.id, 'milk'), sells = `Sells for ${num(d.price)}.`;
        if (has === true) return row(pic, d.name, sells, s.design === d.id ? `<span class="tag on">${icon('check')}On sale</span>` : `<button class="btn plain small" data-do="sell:${d.id}">Sell this</button>`);
        if (has === false) return row(pic, d.name, sells, `<div class="two-up">${gold(s, C.lessonPrice(d.id), `learn:${d.id}`, 'Try ')}${stars(s, C.lessonStars(d.id), `skip:${d.id}`)}</div>`);
        return row(pic, d.name, sells, s.level >= d.level ? gold(s, d.cost, `buy:${d.id}`, 'Mould ') : locked(d.level), s.level >= d.level ? '' : 'later');
      }).join('')}</div>`;
    },
    acts: {
      ...poor,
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

const sundries = (s, save, p) => sheet({
  label: p.name,
  draw: () => `${keeper(s, p)}<div class="rows">${[...UPGRADES].sort((a, b) => C.has(s, a.id) - C.has(s, b.id)).map(u => row(gear(u.id), u.name, u.text,
    C.has(s, u.id) ? `<span class="tag on">${icon('check')}Yours</span>` : s.level < u.level ? locked(u.level) : gold(s, u.cost, `buy:${u.id}`), C.has(s, u.id) ? '' : s.level < u.level ? 'later' : '')).join('')}</div>`,
  acts: { ...poor, buy: deal(save, id => C.buyUpgrade(s, id)) },
});

const partner = (s, save, p) => sheet({
  label: p.name,
  draw: () => `${keeper(s, p)}<div class="rows">${INVEST[p.id].costs.map((cost, i) => row(icon(INVEST[p.id].what), ['Become a partner', 'Buy a second share'][i], `${INVEST[p.id].text[i]} For good.`,
    s.invest[p.id] > i ? `<span class="tag on">${icon('check')}Yours</span>` : s.invest[p.id] < i ? `<span class="tag">${icon('lock')}Later</span>` : gold(s, cost, 'invest'), s.invest[p.id] < i ? 'later' : '')).join('')}</div>`,
  acts: { ...poor, invest: deal(save, () => C.invest(s, p.id)) },
});

async function clock(s, save, p) {
  const then = s.before && s.history.at(-1), out = await sheet({
    label: p.name,
    draw: () => `${keeper(s, p)}<div class="rows">${then
      ? row(icon('watch'), `Back to the morning of day ${then.day}`, `You sold ${num(then.sales)} that day, ${then.percent}% of the target, rank ${then.rank}. Everything since will not have happened.`, gold(s, C.REWIND, 'back'))
      : row(icon('watch'), 'Nothing in the drawer', 'Come back when there is a day behind you.')}</div>`,
    acts: { ...poor, back: (_, { done }) => done('back') },
  });
  if (out !== 'back' || !await ask({ who: 'tock', head: 'Turn it back?', text: `It will be the morning of day ${then.day} again, less ${num(C.REWIND)} gold.`, yes: 'Turn it back', no: 'Leave it' })) return undefined;
  return { state: C.rewind(s) };
}

// ---- the nursery -----------------------------------------------------------------------------

function nursery(s, save, p) {
  let place = 0;
  const pairing = new Set(), of = id => s.pips.find(x => x.id === id);
  const body = x => `<span class="pip idle">${pip(x.hue)}</span>`, traits = x => `<span class="traits"><i title="Speed">Speed <b>${x.speed}</b></i><i title="Care">Care <b>${x.care}</b></i></span>`;
  return sheet({
    label: p.name,
    draw: () => {
      const team = s.team.map(of), others = s.pips.filter(x => !s.team.includes(x.id)), two = [...pairing].map(of), full = s.pips.length + s.seeds.length >= 9;
      return `${keeper(s, p)}<div class="rows"><p>Speed makes a pip cook faster. Care makes its chocolates sell for more.</p>
<h3>At the machine</h3><div class="chips team">${team.map((x, i) => `<button class="chip" aria-pressed="${place === i && !!others.length}" data-do="place:${i}">${body(x)}<b>${x.name}</b>${traits(x)}</button>`).join('')}</div>
${others.length ? `<h3>Resting</h3>${others.map(x => row(body(x), x.name, traits(x), `<div class="two-up"><button class="btn small" data-do="work:${x.id}">Replace ${team[place].name}</button><button class="btn small plain" data-do="free:${x.id}">Let go</button></div>`)).join('')}` : ''}
${s.market.length ? `<h3>Looking for work</h3>${s.market.map(x => row(body(x), x.name, traits(x), s.pips.length < 9 ? gold(s, C.pipPrice(x), `hire:${x.id}`) : '<span class="tag">Full house</span>')).join('')}` : ''}
<h3>Plant a seed</h3><p>${full ? 'Nine pips and seeds is all the shop can hold.' : `Choose two parents. The young one takes after the better of them and sprouts in ${C.SPROUT} days.`}</p>
${full ? '' : `<div class="chips tiny">${s.pips.map(x => `<button class="chip" aria-pressed="${pairing.has(x.id)}" data-do="mate:${x.id}">${body(x)}<b>${x.name}</b></button>`).join('')}</div>${two.length === 2 ? gold(s, C.pairPrice(...two), 'plant', 'Plant ') : ''}`}
${s.seeds.map(x => `<p class="seedling">${icon('seed')}${x.golden ? 'A golden seed' : 'A seed'} sprouts on day ${x.day}.</p>`).join('')}</div>`;
    },
    acts: {
      ...poor,
      place: i => { place = +i; sound('select'); },
      work: id => { C.employ(s, +id, place); sound('serve'); save(); },
      free: async id => { if (await ask({ who: 'pepper', head: `Let ${of(+id).name} go?`, text: 'There’s always room in the Nursery garden.', yes: 'Let go', no: 'Keep' })) { pairing.delete(+id); C.letGo(s, +id); save(); } },
      hire: deal(save, id => C.buyPip(s, +id)),
      mate: id => { const n = +id; if (pairing.has(n)) pairing.delete(n); else { if (pairing.size > 1) pairing.delete([...pairing][0]); pairing.add(n); } sound('select'); },
      plant: deal(save, () => { const ok = C.pair(s, ...pairing); if (ok) pairing.clear(); return ok; }),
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
${seen ? '<button class="btn" data-do="close">Good night</button>' : TYPES.some(t => s.leftovers[t].length) ? `<div class="chips">${TYPES.map(t => { const pile = s.leftovers[t], golden = pile.some(c => c.gold); return `<button class="chip${pile.length ? '' : ' off'}" data-do="${pile.length ? `give:${t}` : 'none'}">${choc(s.design, t, { own: s.own?.cells, gold: golden })}<b>${golden ? 'Golden' : TYPE_NAME[t]}</b><small>${pile.length} left</small></button>`; }).join('')}</div>` : '<p>You have nothing left to bring tonight.</p>'}</div>`;
    },
    acts: {
      none: () => { sound('no'); return 'stay'; },
      give: t => { r = C.giveTo(s, id, t); sound(r.golden ? 'golden' : r.likes ? 'cool' : 'bad'); save(); },
    },
  });
}

function gifts(s, save) {
  let got = null;
  const tell = {
    gold: r => [icon('coin'), `${num(r.n)} gold!`], stars: r => [icon('star'), `${r.n} stars!`],
    design: r => [choc(r.id, 'milk'), `A ${C.design(r.id).name} mould! Learn it at the Atelier.`],
    seed: r => [icon('seed'), r.golden ? 'A golden pip seed! It sprouts in three days.' : 'A pip seed. It sprouts in three days.'],
    syrup: r => [choc('button', 'dark', { filling: FILLINGS[r.id].color }), `${r.n} portions of ${FILLINGS[r.id].name.toLowerCase()} syrup.`],
    nothing: () => [icon('ribbon'), 'Just a very nice ribbon.'],
  };
  return sheet({
    cls: 'small', label: 'Gifts',
    draw: () => {
      const [pic, text] = got ? tell[got.kind](got) : [icon('gift'), 'Somebody left this for you.'];
      return `<div class="ask"><span class="prizepic${got ? ' open' : ''}">${pic}</span><h2>${text}</h2>${got ? '' : '<p>There’s no card.</p>'}<div class="pair">${got ? '<button class="btn plain" data-do="close">Lovely</button>' : ''}${s.gifts ? `<button class="btn" data-do="tear">${got ? `Open another (${s.gifts})` : 'Open it'}</button>` : ''}</div></div>`;
    },
    acts: { tear: () => { got = C.openGift(s); sound(got.kind === 'nothing' ? 'paper' : 'star'); save(); } },
  });
}
