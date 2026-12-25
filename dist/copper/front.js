// Full pages of the endless game: the title, the records, the evening the rent is due, and the lane in bloom.

import * as C from '../career.js';
import * as D from './deals.js';
import { PLACES } from '../data.js';
import { person, icon, choc } from '../art.js';
import { house } from '../scenes.js';
import { sheet, num } from '../stage.js';
import { sound, music } from '../audio.js';
import { page, closer, homeTip } from '../cards.js';
import { help } from './help.js';
import { checkpoint, otherDay } from '../store.js';
import { dateOf, stamp } from './calendar.js';
import { options } from './pages.js';
import { rating } from './board.js';
import { note } from './talk.js';

const classic = new URL('../classic/', import.meta.url).href;

/** Resolves to 'new', 'restore' or 'continue'. */
export async function title(s) {
  music('town');
  homeTip();
  const old = otherDay(), mark = checkpoint(), line = (go, word, more = '') => `<button class="btn plain" data-go="${go}">${word}${more ? `<small>${more}</small>` : ''}</button>`;
  for (;;) {
    const go = await page(`<section class="screen title front"><header class="logo"><h1>Praline<br>Lane</h1></header>
<nav class="first">${line('start', 'Start')}${line('options', 'Options')}${line('records', 'Records')}${line('help', 'Help')}<a class="btn plain" href="${classic}">30-day Classic${old ? `<small>Day ${old}</small>` : ''}</a></nav>
<nav class="second" hidden>${s ? line('continue', 'Continue', stamp(s.day)) : ''}${mark ? line('restore', 'Saved day', stamp(mark.day)) : ''}${line('new', 'New game')}${line('back', 'Back')}</nav>
<button class="round credits" data-go="about" aria-label="About this game">${icon('heart')}</button></section>`, {
      start: node => slide(node, true), back: node => slide(node, false),
      options, records: () => records(s), help: () => help(s), about,
    });
    if (go === 'continue') return go;
    if (go === 'restore') {
      if (!s || await note({ who: 'praline', text: `Go back to ${stamp(mark.day)}, with ${num(mark.gold)} gold? You are on ${stamp(s.day)} now.`, answers: [['yes', 'Yes'], ['no', 'No', true]] }) === 'yes') return go;
    }
    if (go === 'new') {
      if (!s || (s.day === 1 && !s.taught)) return go;
      if (await note({ who: 'praline', text: `Your shop on ${stamp(s.day)}, with ${num(s.gold)} gold, will be gone. Start a new one?`, answers: [['yes', 'Yes'], ['no', 'No', true]] }) === 'yes') return go;
    }
  }
}
/** The first five buttons make room for what Start leads to. */
function slide(node, on) {
  node.querySelector('.first').hidden = on;
  node.querySelector('.second').hidden = !on;
  node.querySelector(on ? '.second .btn' : '.first .btn').focus({ preventScroll: true });
}

function about() {
  return sheet({
    cls: 'small', label: 'About Praline Lane',
    draw: () => `${closer}<div class="ask"><span class="bust">${person('praline', 'happy')}</span><h2>Praline Lane</h2>
<p>A small shop with no last day. Its rhythm and its rules follow the phone shop games of around 2011, above all Com2uS’s Chocolate Tycoon, as closely as old recordings show them. The people, places, words and tunes are its own, and it isn’t connected with Com2uS.</p>
<p>The pictures were painted with an image generator. Your shop is saved in this browser and nowhere else.</p></div>`,
  });
}

/** The best this shop has done. */
function records(s) {
  const r = s && D.records(s), of = (d, k, unit = '') => d ? [`${num(d[k])}${unit}`, stamp(d.day)] : ['–', ''];
  const rows = r ? [
    ['sun', 'Best day', ...of(r.sales, 'sales', ' gold')], ['medal', 'Furthest past the target', ...of(r.percent, 'percent', '%')], [choc('plain', 'milk'), 'Most chocolates', ...of(r.sold, 'sold')], [choc('star', 'milk', { gold: true }), 'Most golden ones', ...of(r.golden, 'golden')],
    ['rosette', 'S ranks in a row', num(r.streak), ''], ['home', 'Days in business', num(r.days), ''], ['coin', 'Sold in all', `${num(r.total)} gold`, `${num(r.chocolates)} chocolates`], ['deed', 'Rent paid', `${num(r.rent)} gold`, ''],
  ] : [];
  return sheet({
    label: 'Records',
    draw: () => `${closer}<h2>${icon('trophy')} Records</h2><div class="rows">${r?.days ? `<dl class="best">${rows.map(([pic, k, v, when]) => `<div><dt>${pic[0] === '<' ? pic : icon(pic)}${k}</dt><dd>${v}<small>${when}</small></dd></div>`).join('')}</dl>
<h3>On the lane</h3><dl class="best">${C.KEPT.map(id => `<div><dt>${PLACES.find(p => p.id === id).name}</dt><dd>${rating(C.stage(s, id))}</dd></div>`).join('')}</dl>` : '<p>Nothing yet. Every shop starts with an empty book.</p>'}</div>`,
  });
}

/** The bank's man comes on the last evening of the month. The game goes on either way. */
export function rent(s, save) {
  const { month, asked, due, short, sold, best, top, change, next, then } = D.rentSlip(s), later = `For ${next} he asks ${num(then)}.`;
  save();
  sound(short ? 'lost' : 'coins');
  const story = short
    ? `The rent comes to ${num(due)} gold, and you’re ${num(short)} short. Madame Praline had a word with the bank’s man. It was a long word, and he went rather pale. The till goes below zero for now, and what you sell fills it up again. ${later}`
    : `${due < asked ? `A third of the month’s sales comes to ${num(due)} gold. The bank’s man` : `The bank’s man takes his ${num(due)} gold,`} counts it twice and signs the book with a very small pen. ${later}`;
  return page(`<section class="screen paperback"><article class="paper letter"><span class="bust">${person('praline', short ? '' : 'happy')}</span><h2>${short ? 'A little short' : `${month} is paid`}</h2>
<p class="story">${story}</p>
<ul class="tally"><li><b>${num(sold)}</b>sold this month</li>${change === null ? '' : `<li><b>${change < 0 ? '−' : '+'}${Math.abs(change)}%</b>on last month</li>`}<li><b>${num(best)}</b>best day</li><li><b>${top}</b>S ranks</li></ul></article>
<button class="btn big" data-go="on" data-first>${icon(short ? 'heart' : 'sleep')}${short ? 'Thank her' : 'Good night'}</button></section>`);
}

/** Five stars behind every door: the lane's own party. The shop stays open. */
export function bloom(s) {
  sound('level');
  music('day');
  const keepers = PLACES.filter(p => C.KEPT.includes(p.id)).map(p => p.keeper), flowers = ['#ff7d96', '#ffcf45', '#fff3e2', '#c9b4e2', '#7fcac6'];
  return page(`<section class="screen finale bloom"><div class="confetti" aria-hidden="true">${Array.from({ length: 40 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${-(i * 0.41) % 6}s;background:${flowers[i % 5]}"></i>`).join('')}</div>
<div class="cheer"><header>${icon('flower')}<h1>In bloom!</h1><p>Five stars behind every door, on ${stamp(s.bloom)} of year ${dateOf(s.bloom).year}.</p></header>
<ul class="record"><li><b>35</b>stars given</li><li><b>${keepers.length}</b>partners</li><li><b>${s.bloom}</b>days it took</li></ul></div>
<div class="facade" aria-hidden="true">${house('glasshouse')}</div><div class="crowd wide">${['praline', ...keepers].map(id => `<span>${person(id, 'happy')}</span>`).join('')}</div>
<button class="btn big" data-go="on" data-first>${icon('map')}Back to the lane</button></section>`);
}
