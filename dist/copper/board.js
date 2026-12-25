// What the pages of the endless game are made of. Every page lies over the dimmed lane: a title at the top left, a cross
// at the top right, the bar with the date and the purse at the bottom.

import * as C from '../career.js';
import { person, pip, icon } from '../art.js';
import { sheet, num, toast, esc } from '../stage.js';
import { sound } from '../audio.js';
import { closer } from '../cards.js';
import { dateOf } from './calendar.js';
import { mug, sure, tell } from './talk.js';

const minus = n => num(n).replace('-', '−');
/** The bar at the bottom. It is red on the lane, and teal with the keeper's face inside a shop. */
export function arc(s, place = null, live = false) {
  const { year, date, name } = dateOf(s.day), night = s.phase === 'evening';
  const face = place ? `<span class="me" aria-hidden="true"><b>${place.name}</b>${person(place.keeper)}</span>`
    : live ? `<button class="me" data-do="menu" aria-label="Menu"><b>Menu</b>${mug('me')}</button>` : `<span class="me" aria-hidden="true"><b>Menu</b>${mug('me')}</span>`;
  return `<footer class="arc${place ? ' inside' : ''}"><div class="hill"></div><div class="date"><small>Year ${year}</small><b>${icon(night ? 'moon' : 'sun')}${date} ${name}</b></div>
<div class="sums"><span>${icon('coin')}<b>${minus(s.gold)}</b></span><span>${icon('star')}<b>${num(s.stars)} / ${num(C.STAR_CAP)}</b></span></div>${face}</footer>`;
}

/** Buttons over a shop. Resolves to the key of the one that was tapped. A third entry says why it can't be. */
export const choices = (s, { place = null, title = '', list, word = '' }) => sheet({
  cls: 'board choices', label: title || place?.name || 'Choose',
  draw: () => `${closer}<nav>${word ? `<p class="word">${word}</p>` : ''}${list().map(([key, text, why]) => `<button class="btn plain${why ? ' off' : ''}" data-do="${why ? `why:${key}` : `close:${key}`}">${text}</button>`).join('')}</nav>${arc(s, place)}`,
  acts: { why: key => { sound('no'); toast(list().find(x => x[0] === key)[2], { ms: 2200 }); return 'stay'; } },
});

const PER = 12;                                             // tiles on a page
/**
 * A page of tiles with a panel for the chosen one. list() returns { key, pic, name } and, if it has them, mark (a corner
 * badge), count and dim. panel(item) returns HTML. foot(item) goes under the grid. The acts get the chosen item last.
 */
export function shelf(s, { title, place = null, list, panel, foot, acts = {}, at, bare = 'Nothing here.' }) {
  let key = at, page = 0;
  const chosen = () => { const all = list(); return all.find(x => x.key === key) ?? all[0]; };
  if (at) page = Math.max(0, Math.floor(list().findIndex(x => x.key === at) / PER));
  return sheet({
    cls: 'board shelf', label: title,
    draw: () => {
      const all = list(), pages = Math.max(1, Math.ceil(all.length / PER)), now = chosen();
      page = Math.min(page, pages - 1);
      const tiles = all.slice(page * PER, page * PER + PER);
      return `${closer}<h2 class="tab">${title}</h2>
<div class="tiles">${Array.from({ length: PER }, (_, i) => tiles[i]).map(x => x ? `<button class="tile${x.dim ? ' dim' : ''}" data-do="pick:${x.key}" aria-pressed="${x === now || x.key === now?.key}" aria-label="${esc(x.name)}${x.count === undefined ? '' : `, ${x.count}`}${said(x.mark ?? '') ? `, ${said(x.mark)}` : ''}">${x.pic}${x.mark ? `<i class="mark-${MARKS[x.mark] ? x.mark : 'lock'}">${MARKS[x.mark]?.[0] ?? `${/^Level/.test(x.mark) ? '' : icon('lock')}${x.mark}`}</i>` : ''}${x.count === undefined ? '' : `<b>${x.count}</b>`}</button>` : '<span class="tile"></span>').join('')}</div>
${pages > 1 ? `<div class="leaf"><button class="round" data-do="leaf:-1" aria-label="Previous page"${page ? '' : ' disabled'}>${icon('play')}</button><b>${page + 1} / ${pages}</b><button class="round" data-do="leaf:1" aria-label="Next page"${page < pages - 1 ? '' : ' disabled'}>${icon('play')}</button></div>` : ''}
${foot ? `<div class="seats">${foot(now)}</div>` : ''}
<aside class="about${now ? '' : ' blank'}">${now ? panel(now) : `<p>${bare}</p>`}</aside>${arc(s, place)}`;
    },
    acts: {
      pick: k => { key = k; sound('select'); },
      leaf: d => { page += +d; key = list()[page * PER]?.key; sound('select'); },
      ...Object.fromEntries(Object.entries(acts).map(([name, act]) => [name, (arg, ctx) => act(arg, { ...ctx, item: chosen(), pick: k => { key = k; } })])),
    },
  });
}
/** Corner badges: what they show, and what a screen reader says. Any other mark is what something is locked behind. */
const MARKS = {
  on: ['On', 'in use'], learn: ['?', 'to be learned'], new: ['New', 'new'], done: [icon('check'), 'done'], draft: [icon('pencil'), 'unfinished'],
  white: ['White', ''], milk: ['Milk', ''], dark: ['Dark', ''],         // what a leftover is made of, as on the trays: a golden one doesn't show it
};
const said = mark => MARKS[mark]?.[1] ?? mark;

// ---- inside a panel ----------------------------------------------------------------------

export const head = (pic, name, line = '') => `<header><span class="pic">${pic}</span><div><h3>${name}</h3>${line ? `<p>${line}</p>` : ''}</div></header>`;
/** What it costs, or what you get for it. A second number is the level your shop needs for it. */
export const price = (gold, level) => `<p class="cost">${icon('coin')}<b>${num(gold)}</b>${level > 1 ? `<i>Needs level</i><b>${level}</b>` : ''}</p>`;
export const facts = (rows, cls = '') => `<dl class="${cls}">${rows.filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
export const bar = (share, text, flag = '') => `<div class="meter"><i style="transform:scaleX(${Math.max(0, Math.min(1, share))})"></i><em>${text}</em>${flag ? `<b class="flag">${flag}</b>` : ''}</div>`;
export const act = (word, act, { off = false, plain = false } = {}) => `<button class="btn small${plain ? ' plain' : ''}${off ? ' off' : ''}" data-do="${act}">${word}</button>`;
export const why = text => `<p class="why">${text}</p>`;
/** What is good about something, and what is bad. */
export const pros = ({ good, bad }) => `<p class="pro">${good}</p>${bad ? `<p class="con">${bad}</p>` : ''}`;
/** A number now, and what it becomes. */
export const change = (from, to) => `${minus(from)} <i class="to">→</i> ${minus(to)}`;
/** Five stars, as many of them lit as a shop has. */
export const rating = n => `<span class="five" role="img" aria-label="${n} of 5 stars">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? '' : 'gone'}">${icon('star')}</i>`).join('')}</span>`;
export const body = p => `<span class="pip idle">${pip(p.hue)}</span>`;

// ---- paying ------------------------------------------------------------------------------

/** Not enough of something: says how much is missing. */
export function lacking(s, gold, stars = 0) {
  if (s.gold >= gold && s.stars >= stars) return false;
  sound('no');
  toast(s.gold < gold ? `You need ${num(gold - s.gold)} more gold.` : `You need ${stars - s.stars} more star${stars - s.stars === 1 ? '' : 's'}.`, { ms: 2000 });
  return true;
}
/** Asks, buys, saves. `f` does the buying and returns what came of it. */
export async function buying(s, save, gold, f, { text = `${num(gold)} gold in total. Buy it?`, who, done = 'Bought.' } = {}) {
  if (lacking(s, gold) || !await sure(text, { who })) return null;
  const out = f();
  sound(out ? 'buy' : 'no');
  if (!out) return null;
  save();
  if (done) toast(done, { ms: 1500 });
  return out;
}
/** Asks, sells, saves. */
export async function selling(save, gold, f, { text = `Sell it for ${num(gold)} gold?`, who } = {}) {
  if (!await sure(text, { who })) return 0;
  const got = f();
  sound(got ? 'coins' : 'no');
  if (got) { save(); toast(`You got ${num(got)} gold.`, { ms: 1500 }); }
  return got;
}
export const questDone = async quest => { if (!quest) return; sound('level'); await tell(`Quest complete! You got ${C.rewardText(quest)}.`, { pic: icon('trophy') }); };
