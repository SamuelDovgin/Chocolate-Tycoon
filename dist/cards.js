import { copper } from './edition.js';

// Full-screen pages. The help page serves both games. The title, the newspaper, the results, the menu, the guest book
// and the deed belong to the 30-day Classic: the endless game has its own in copper/.

import * as C from './career.js';
import { TYPES } from './engine.js';
import { GUESTS, PLACES, DESIGNS, UPGRADES, TYPE_NAME, DEED, RENT, RENT_STEP, BLOOM, QUAY_DAY } from './data.js';
import { person, pip, choc, icon, block } from './art.js';
import { house } from './scenes.js';
import { h, show, sheet, num, esc, calm, toast, inApp } from './stage.js';
import { sound, music } from './audio.js';
import { stamp } from './copper/calendar.js';
import { prefs, savePrefs } from './store.js';

/** Shows a page and waits for a button with data-go. The functions in acts run without leaving it. */
export function page(html, acts = {}, ready) {
  return new Promise(resolve => {
    const node = h(html);
    node.addEventListener('click', e => {
      const b = e.target.closest('[data-go]');
      if (!b) return;
      sound('tap');
      const act = acts[b.dataset.go];
      if (act) act(node, b); else resolve(b.dataset.go);
    });
    show(node);
    node.querySelector('[data-first]')?.focus({ preventScroll: true });
    ready?.(node);
  });
}

export const closer = `<button class="round x" data-do="close" aria-label="Close">${icon('close')}</button>`;
const hearts = n => `<span class="loves" role="img" aria-label="Friendship ${n} of 5">${Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? '' : 'gone'}">${icon('heart')}</i>`).join('')}</span>`;
export { hearts };

export function purse(s) {
  const share = s.exp / C.need(s.level);
  return `<span class="coinage">${icon('coin')}<b>${num(s.gold)}</b></span><span class="coinage">${icon('star')}<b>${num(s.stars)}</b></span>
<span class="rung" role="img" aria-label="Level ${s.level}, ${Math.round(share * 100)}% to the next"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="${share * 100} 100"/></svg><b>${s.level}</b></span>`;
}

// Opened from the Home Screen the game has the whole screen. In a browser tab the bars take a good
// part of a phone held sideways, and an iPhone gives a page no way to hide them.
const iPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const HOME_TIP = 'For full screen, tap Share, then Add to Home Screen.';
let tipped = false;
/** Says so on the title page, on the first few visits, once each. */
export function homeTip() {
  if (tipped || !iPhone() || inApp() || (prefs.homeTips ?? 0) >= 3) return;
  tipped = true;
  prefs.homeTips = (prefs.homeTips ?? 0) + 1;
  savePrefs();
  setTimeout(() => toast(HOME_TIP, { ms: 7000 }), 1200);
}

// ---- title ---------------------------------------------------------------------------------

const endless = new URL('./', import.meta.url).href;
export async function title(s) {
  music('town');
  const speaker = () => icon(prefs.sound || prefs.music ? 'sound' : 'mute');
  homeTip();
  const go = await page(`<section class="screen title">
<a class="edition" href="${endless}">Endless game</a>
<header class="logo"><h1>Praline<br>Lane</h1><p>Classic: thirty days</p></header>
<nav>${s ? `<button class="btn big" data-go="continue" data-first>${icon('play')}Day ${s.day}: carry on</button><button class="btn plain" data-go="new">${icon('home')}New shop</button>` : `<button class="btn big" data-go="new" data-first>${icon('play')}Open the shop</button>`}
<div class="mini"><button class="round" data-go="sound" aria-label="Sound on or off">${speaker()}</button><button class="round" data-go="help" aria-label="How to play">${icon('help')}</button><button class="round" data-go="about" aria-label="About this game">${icon('heart')}</button></div></nav></section>`, {
    sound: (_, b) => { const on = !(prefs.sound || prefs.music); prefs.sound = prefs.music = on; savePrefs(); b.innerHTML = speaker(); },
    help: () => { help(s); },
    about: () => { about(); },
  });
  if (go !== 'new' || !s || (s.day === 1 && !s.taught)) return go;
  const sure = await ask({ who: 'praline', head: 'Start a new shop?', text: `Your shop on day ${s.day}, with ${num(s.gold)} gold, will be gone.`, yes: 'Start again', no: `Keep day ${s.day}` });
  return sure ? 'new' : title(s);
}

/** A question with two answers. Resolves true or false. */
export async function ask({ who, head, text, yes, no }) {
  return await sheet({
    cls: 'small', label: head, close: true,
    draw: () => `<div class="ask"><span class="bust">${person(who)}</span><h2>${esc(head)}</h2><p>${esc(text)}</p><div class="pair"><button class="btn plain" data-do="close">${icon('back')}${esc(no)}</button><button class="btn" data-do="close:yes">${icon('check')}${esc(yes)}</button></div></div>`,
  }) === 'yes';
}

function about() {
  return sheet({
    cls: 'small', label: 'About Praline Lane',
    draw: () => `${closer}<div class="ask"><span class="bust">${person('praline', 'happy')}</span><h2>Praline Lane</h2>
<p>A small game about a small shop, and thirty days to buy the deed. The endless game keeps its own save.</p>
<p>Its rhythm of mixing, feeding and serving is a fond nod to the phone shop games of around 2011, above all Com2uS’s Chocolate Tycoon. The people, places, days and tunes are its own, and it isn’t connected with Com2uS. The pictures were painted with an image generator.</p>
<p>Your shop is saved in this browser and nowhere else.</p></div>`,
  });
}

// ---- the paper -----------------------------------------------------------------------------

function frontPicture(s) {
  const guest = GUESTS.find(g => g.from === s.day && s.day > 1), place = PLACES.find(p => p.from === s.day && s.day > 1);
  if (s.day === 1) return person('praline', 'happy');
  if (guest) return person(guest.id, 'happy');
  if (s.day === 2) return ['nana', 'bram', 'otto'].map(id => person(id)).join('');
  if (s.day === 3) return choc('star', 'milk', { gold: true });
  if (s.day === 8) return icon('gift');
  if (s.day === 10) return choc('own', 'milk', { own: heartArt });
  if (s.day === 16 || s.news.head === BLOOM.head) return ['pantry', 'atelier', 'sundries'].map(id => house(id)).join('');
  if (s.day === 20) return person('praline');
  if (s.day === 25) return house('quay');
  if (place) return PLACES.filter(p => p.from === s.day).map(p => house(p.id)).join('');
  if (s.day === 14) return ['strawberry', 'hazelnut', 'pistachio'].map(id => icon(id)).join('');
  return `<span class="pip idle">${pip(s.pips[s.day % s.pips.length].hue)}</span>`;
}
const heartArt = [...'000000000000011000011000155100155100154410144510154445444510154444444510015444445100001544451000000154510000000015100000000001000000000000000000'].map(Number).slice(0, 144);

/** The corner of the front page: how long until the next big bill, or what has been won. */
const calendar = s => s.bloom ? 'The lane is in bloom' : s.deed ? `${C.sharesHeld(s)} of ${C.sharesInAll} shares are yours` : `${Math.max(0, s.deedDay - s.day)} days to the deed`;

export function gazette(s) {
  sound('paper');
  const critic = s.day >= 15 ? `<aside class="critic"><span class="bust">${person('sel')}</span><p>Monsieur Sel fancies <b>${TYPE_NAME[s.critic].toLowerCase()}</b> today.</p></aside>` : '';
  return page(`<section class="screen paperback"><article class="paper">
<header><h1>The Lane Gazette</h1><p><span>Day ${s.day}</span><span>${calendar(s)}</span></p></header>
<h2>${esc(s.news.head)}</h2><figure class="n${[2, 12, 14, 16].includes(s.day) || s.news.head === BLOOM.head ? 3 : 1}">${frontPicture(s)}</figure><p class="story">${esc(s.news.text)}</p>${critic}
<div class="errand"><h3>Today’s quest</h3><p>${esc(C.questText(s.quest))}</p><p class="prize">${rewards(s.quest)}</p></div>
</article><button class="btn big" data-go="on" data-first>${s.day < 4 ? icon('home') + 'Open the shop' : icon('map') + 'Off to the lane'}</button></section>`);
}
export const rewards = q => [q.gold && `${icon('coin')}${num(q.gold)}`, q.stars && `${icon('star')}${q.stars}`, q.exp && `<b class="xp">+${q.exp} experience</b>`].filter(Boolean).map(x => `<span>${x}</span>`).join('');

// ---- closing time --------------------------------------------------------------------------

const REMARK = {
  S: 'That’s my shop!', A: 'Lovely. Every last crumb of it.', B: 'A decent day. My shell is proud.', C: 'We’ve had better, dear.', D: 'Well. The chocolate was nice.',
};

export function results(s, r) {
  const st = r.stats, left = TYPES.reduce((n, t) => n + s.leftovers[t].length, 0) + st.wasted, done = s.questDone;
  const within = r.levels.flatMap(l => [...(s.day >= 4 ? DESIGNS.filter(d => d.level === l && !(d.id in s.designs)).map(d => `${d.name} mould`) : []), ...(s.day >= 5 ? UPGRADES.flatMap(u => u.steps.filter((step, i) => step.level === l && (!step.stage || s.invest.sundries) && i >= C.step(s, u.id)).map(step => step.name)) : [])]);
  const lines = [['Chocolates sold', st.sold], st.soldGolden && ['Golden ones among them', st.soldGolden], ['Left over', left], st.stars && ['Stars caught', st.stars], st.gifts && ['Gifts to open', st.gifts], st.lostCoins && ['Coins that vanished', num(st.lostCoins), 'minus'], r.bill && ['Emergency deliveries', `−${num(r.bill)}`, 'minus']].filter(Boolean);
  return page(`<section class="screen results rank${r.rank}"><article class="ledger">
<header><div><h1>Day ${r.day}</h1><p>${r.closedBy === 'hearts' ? 'Closed early: no hearts left' : 'Closing time'}</p></div><span class="stamp" role="img" aria-label="Rank ${r.rank}">${icon('medal')}<b>${r.rank}</b></span></header>
<div class="half"><div class="take">${icon('coin')}<b>0</b><span>of ${num(r.target)}</span></div>
<div class="meter${r.percent >= 100 ? ' made' : ''}"><i></i><em>${r.percent}%</em></div>
<ul class="ratings"><li class="cool"><b>${st.cool}</b>Cool</li><li class="fine"><b>${st.good}</b>Good</li><li class="poor"><b>${st.bad}</b>Bad</li></ul>
<div class="climb"><b class="lv">Level ${r.from.level}</b><div class="meter thin"><i></i></div><span>+${r.exp}</span></div>
${within.length ? `<p class="within" hidden>${icon('key')}<span>Now within reach: ${esc(within.join(', '))}.</span></p>` : ''}</div>
<div class="half"><dl>${lines.map(([k, v, c]) => `<div class="${c ?? ''}"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
<p class="errand ${done ? 'done' : ''}">${icon(done ? 'check' : 'close')}<span>${esc(C.questText(s.quest))}</span>${done ? `<span class="prize">${rewards(s.quest)}</span>` : ''}</p>
<div class="remark"><span class="bust">${person('praline', 'SA'.includes(r.rank) ? 'happy' : r.rank === 'D' ? 'cross' : '')}</span><p>${REMARK[r.rank]}</p></div></div>
</article><button class="btn big" data-go="on" data-first>${s.night === 'out' && (s.day >= 7 || s.gifts) ? icon('moon') + 'Into the evening' : icon('sleep') + 'Good night'}</button></section>`, {}, node => reveal(node, r));
}

async function reveal(node, r) {
  const wait = ms => new Promise(f => setTimeout(f, calm() ? 0 : ms)), $ = q => node.querySelector(q);
  const sum = $('.take b'), stamp = $('.stamp'), meter = $('.meter i'), climb = $('.climb .meter i'), lv = $('.lv');
  const at = (level, exp) => { climb.style.transform = `scaleX(${exp / C.need(level)})`; };
  climb.style.transition = 'none';
  at(r.from.level, r.from.exp);
  await wait(350);
  meter.style.transform = `scaleX(${Math.min(1, r.percent / 100)})`;
  for (let i = 1, n = calm() ? 1 : 22; i <= n; i++) { sum.textContent = num(r.sales * i / n); if (i % 3 === 0) sound('tick'); await wait(28); }
  await wait(180);
  if (!node.isConnected) return;
  stamp.classList.add('down');
  sound('stamp');
  await wait(500);
  climb.style.transition = '';
  for (let level = r.from.level; level < r.to.level; level++) {
    at(level, C.need(level));
    await wait(520);
    if (!node.isConnected) return;
    sound('level');
    lv.textContent = `Level ${level + 1}`;
    lv.classList.remove('up'); void lv.offsetWidth; lv.classList.add('up');
    climb.style.transition = 'none'; at(level + 1, 0); void climb.offsetWidth; climb.style.transition = '';
  }
  at(r.to.level, r.to.exp);
  const within = $('.within');
  if (within) within.hidden = false;
}

// ---- menus ---------------------------------------------------------------------------------

export const toggle = (key, name, note = '', cls = '') => `<button class="toggle ${cls}" role="switch" aria-checked="${!!prefs[key]}" data-do="flip:${key}">${icon(key === 'sound' && !prefs.sound ? 'mute' : key)}<span>${name}${note ? `<small>${note}</small>` : ''}</span><i></i></button>`;

// Phones that allow it can hide the browser's bars; an iPhone is told how to keep the game on its Home Screen.
export const fullScreen = () => document.fullscreenElement || (!inApp() && document.fullscreenEnabled)
  ? `<button class="toggle" role="switch" aria-checked="${!!document.fullscreenElement}" data-do="full"><span>Full screen</span><i></i></button>`
  : iPhone() && !inApp() ? `<p class="toggle tip"><span>Full screen<small>Tap Share, then Add to Home Screen</small></span></p>` : '';
/** What the switches of a menu do. */
export const switches = {
  flip: key => { prefs[key] = !prefs[key]; savePrefs(); sound('tap'); },
  full: async () => { sound('tap'); try { await (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })); } catch { /* the browser said no */ } },
};

/** The pause menu, also reachable in town. Resolves to 'quit' when the player wants the title page. */
export function menu(s, { shop = false } = {}) {
  return sheet({
    cls: 'small menu', label: shop ? 'Paused' : 'Menu',
    draw: () => `<h2>${shop ? 'Paused' : 'Menu'}</h2><div class="stack"><button class="btn big" data-do="close">${icon(shop ? 'play' : 'map')}${shop ? 'Back to the counter' : 'Back to the lane'}</button>
${shop ? '' : `<button class="btn plain" data-do="close:ledger">${icon('ledger')}Your ledger</button>`}<button class="btn plain abreast" data-do="book">${icon('book')}Guest book</button><button class="btn plain abreast" data-do="help">${icon('help')}How to play</button>
${toggle('sound', 'Sound', '', 'abreast')}${toggle('music', 'Music', '', 'abreast')}${toggle('tastes', 'Always show tastes', 'Otherwise only on a guest’s first two visits')}${fullScreen()}
<button class="btn plain" data-do="close:quit">${icon('leave')}Leave for the title page</button>${shop ? '<p class="fine-print">Today starts over when you come back.</p>' : ''}</div>`,
    acts: {
      ...switches,
      book: () => guestBook(s),
      help: () => help(s),
    },
  });
}

export function guestBook(s) {
  const seen = GUESTS.filter(g => s.met[g.id] || g.from < s.day);
  return sheet({
    label: 'Guest book',
    draw: () => `${closer}<h2>Guest book</h2><div class="rows">${GUESTS.map(g => {
      if (!seen.includes(g)) return `<div class="row unseen"><span class="pic">${person(g.id)}</span><div class="txt"><b>Somebody new</b><p>Not seen on the lane yet.</p></div></div>`;
      const taste = C.tasteOf(s, g), wait = g.patience > 17 ? 'Waits patiently' : g.patience > 14.5 ? 'Waits a while' : 'Won’t wait long';
      return `<div class="row"><span class="pic">${person(g.id, 'happy')}</span><div class="txt"><b>${g.name}</b>${hearts(C.friendship(s, g.id))}<p>${g.note}${g.place && C.shares(s, g.place) ? ` <b class="partner">${['', 'One share', 'Two shares', 'All three shares'][C.shares(s, g.place)]} of the business ${C.shares(s, g.place) > 1 ? 'are' : 'is'} yours.</b>` : ''}</p></div>
<span class="taste">${taste ? choc(s.design, taste, { own: s.own?.cells }) : TYPES.map(t => choc(s.design, t, { own: s.own?.cells })).join('')}<small>${taste ? `${TYPE_NAME[taste]}${g.taste === 'daily' ? ' today' : ''}` : 'Anything'}</small><small>${wait}</small></span></div>`;
    }).join('')}</div>`,
  });
}

export function help(s) {
  const gold = (list, type) => `<li>${choc('star', type, { gold: true })}${copper ? `<small style="min-width:2.9em;font:700 16px/1 var(--ui)">${TYPE_NAME[type]}</small>` : ''}<span>${list.map(([k, n]) => `<b>${n}</b>${block(k)}`).join('')}</span></li>`;
  const keys = matchMedia('(hover: hover) and (pointer: fine)').matches;
  return sheet({
    label: 'How to play',
    draw: () => `${closer}<h2>How to play</h2><div class="rows prose">
<h3>The mix</h3><p>Tap blocks as they rise. Cream makes the kettle whiter, cocoa darker, and a caramel counts as half of each. The label shows what the mix would make.</p>
<ul class="mixes">${TYPES.map((t, i) => `<li>${choc('button', t)}<b>${TYPE_NAME[t]}</b><span>${(copper ? ['below 33.8%', '33.8 to under 68%', '68% and up'] : ['under 35% cocoa', '35 to 65%', 'over 65%'])[i]}</span></li>`).join('')}</ul>
<h3>The pips</h3><p class="withbust"><span class="bust">${person('sprout')}</span>Each pip eats three blocks and turns them into one chocolate. It is busy for about ${copper ? 'nine' : 'eight'} seconds, so keep all three fed.</p>
${!s || s.day >= 3 ? `<h3>Golden mixes</h3><p>${copper ? 'From day three, start with an empty kettle. Build one of these mixes, then feed the pips before you tap again. The white one takes longest, but it makes five chocolates.' : 'They come in sevens. Hit one of these exactly, then feed two pips before you tap again.'} A golden chocolate sells for double and suits everyone.</p><ul class="golds">${copper ? gold([['cream', 12], ['cocoa', 1], ['caramel', 2]], 'white') + gold([['cream', 3], ['cocoa', 4], ['caramel', 1]], 'milk') + gold([['cream', 2], ['cocoa', 6], ['caramel', 1]], 'dark') : gold([['cream', 5], ['cocoa', 2]], 'white') + gold([['cream', 3], ['cocoa', 4]], 'milk') + gold([['cream', 2], ['cocoa', 5]], 'dark')}</ul>` : ''}
<h3>The counter</h3><p>${copper ? 'Tap a chocolate and it goes to the highlighted customer. Tap someone else to serve them first. A double order takes two chocolates. Serve before the patience bar falls below 70%' : 'Tap a customer, then a chocolate. If only one is waiting, the chocolate is enough. Serve while the bar is teal'} for a Cool and a fifth more gold. Letting someone wait too long, or serving a type they don’t like, costs a heart. ${copper ? 'Collect coins within 6½ seconds. When the time is up nobody else comes in, but the shop stays open until the counter is clear. Sleep mends one heart. Lose all three and the shop closes early, and you stay in that night, but by morning all three are back.' : 'Coins disappear after seven seconds.'}</p>
${copper ? `<h3>The rent</h3><p>On the last evening of every month the bank asks for its rent: ${num(RENT)} gold in January, and ${num(RENT_STEP)} more each month. It never takes more than a third of what you sold that month. If your till can’t cover it, it goes below zero, and you buy nothing on the lane until you have earned it back.</p>
<h3>After closing</h3><p>In the evening you can sell what’s left to the Captain, take a present to a neighbour, invest in a shop, pair two pips, or design a chocolate of your own. Friends come by more often and tip better. A shop you invest in has more to sell, for less.</p>\n` : ''}${!copper && s && s.day >= 4 ? `<h3>The lane</h3><p>Between shop days the lane is yours to walk. The Pantry sells what the kettle eats. The Atelier sells moulds: a dearer shape raises the price of every chocolate. Odds &amp; Ends sells fittings for the shop, many of them in two steps.</p>
${s.day >= 12 ? '<p>Every shop sells three shares. Each one changes something for good, and with all three in every shop the lane is in bloom.</p>' : ''}
${s.day >= QUAY_DAY ? '<p>The cargo at the Quay changes every other day. After closing, the captain buys whatever would not keep until morning.</p>' : ''}
<p>Your storeroom and ledger are in your own shop, or under the menu button.</p>` : ''}
${keys ? `<h3>Keys</h3><ul class="keylist"><li><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd> <kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> <kbd>Z</kbd><kbd>X</kbd><kbd>C</kbd> blocks, as they lie on the keyboard</li><li><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> feed a pip</li><li><kbd>U</kbd><kbd>I</kbd><kbd>O</kbd> customers and coins</li><li><kbd>J</kbd><kbd>K</kbd><kbd>L</kbd> white, milk, dark. With <kbd>Shift</kbd>: a golden one</li><li><kbd>4</kbd><kbd>5</kbd><kbd>6</kbd> items, <kbd>R</kbd> drain, <kbd>T</kbd> other kettle, <kbd>Esc</kbd> pause</li></ul>` : ''}</div>`,
  });
}

// ---- the deed ------------------------------------------------------------------------------

/** The bank comes round: the deed is bought or put off. */
export async function deed(s, save) {
  const can = s.gold >= DEED, evening = s.phase === 'evening' && C.deedDue(s);
  if (can) {
    const yes = await ask({ who: 'praline', head: 'The deed', text: `The bank’s man is here with the papers and a very small pen. ${num(DEED)} gold, and Number One, Praline Lane belongs to you.`, yes: 'Sign it', no: evening ? 'Ten more days' : 'Not yet' });
    if (!yes) { if (evening) { s.deedDay += 10; save(); } return false; }
    C.payDeed(s);
    save();
    await finale(s);
    return true;
  }
  if (!evening) return false;
  C.payDeed(s);
  save();
  await page(`<section class="screen paperback"><article class="paper letter"><span class="bust">${person('praline')}</span><h2>Ten more days</h2>
<p class="story">You’re ${num(DEED - s.gold)} gold short. Madame Praline had a word with the bank. It was a long word, and the bank went rather pale. You have until the evening of day ${s.deedDay}.</p></article><button class="btn big" data-go="on" data-first>${icon('heart')}Thank her</button></section>`);
  return false;
}

function finale(s) {
  sound('level');
  music('day');
  const sold = s.history.reduce((n, d) => n + d.sales, 0), top = s.history.filter(d => d.rank === 'S').length, best = s.history.reduce((a, b) => b.sales > a.sales ? b : a);
  return page(`<section class="screen finale"><div class="confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${-(i * 0.47) % 6}s;background:${['#ffcf45', '#e2476b', '#7fcac6', '#fff3e2', '#b56f3e'][i % 5]}"></i>`).join('')}</div>
<div class="cheer"><header>${icon('trophy')}<h1>It’s yours!</h1><p>Number One, Praline Lane. Signed on day ${s.day}.</p></header>
<ul class="record"><li><b>${num(sold)}</b>gold earned</li><li><b>${num(best.sales)}</b>on your best day</li><li><b>${top}</b>S-rank days</li></ul></div>
<div class="crowd">${['nana', 'bram', 'fern', 'praline', 'otto', 'tock', 'pepper'].map(id => `<span>${person(id, 'happy')}</span>`).join('')}</div>
<button class="btn big" data-go="on" data-first>${icon('key')}Keep the shop open</button></section>`);
}

/** Three shares behind every door: the lane's own party. */
export function bloom(s) {
  sound('level');
  music('day');
  const keepers = PLACES.filter(p => p.keeper && p.id !== 'bazaar').map(p => p.keeper), flowers = ['#ff7d96', '#ffcf45', '#fff3e2', '#c9b4e2', '#7fcac6'];
  return page(`<section class="screen finale bloom"><div class="confetti" aria-hidden="true">${Array.from({ length: 40 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${-(i * 0.41) % 6}s;background:${flowers[i % 5]}"></i>`).join('')}</div>
<div class="cheer"><header>${icon('flower')}<h1>In bloom!</h1><p>A partner behind every door of Praline Lane, since day ${s.bloom}.</p></header>
<ul class="record"><li><b>${C.sharesInAll}</b>shares held</li><li><b>${keepers.length}</b>partners</li><li><b>${s.bloom}</b>days it took</li></ul></div>
<div class="crowd wide">${['praline', ...keepers].map(id => `<span>${person(id, 'happy')}</span>`).join('')}</div>
<button class="btn big" data-go="on" data-first>${icon('map')}Back to the lane</button></section>`);
}
