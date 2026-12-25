// Praline Lane in the endless game: nine shops in a ring. The one in the middle is where you stand. Tap a neighbour, or
// swipe, and the lane turns. Tap the middle one and its door opens.

import * as D from './deals.js';
import { PLACES, TYPE_NAME } from '../data.js';
import { person, icon } from '../art.js';
import { house } from '../scenes.js';
import { h, show, say, view, whenFit, sheet, toast, esc, calm, stage } from '../stage.js';
import { sound, music } from '../audio.js';
import { closer } from '../cards.js';
import { stamp } from './calendar.js';
import { arc } from './board.js';
import { ring, errands } from './pages.js';
import { visit } from './shops.js';
import { chef, talk, tell } from './talk.js';
import { WELCOMES } from './story.js';

const N = PLACES.length;
// Where a shop stands when it is 0 to 4 doors from the middle: across and up, as shares of the room, and its size.
const SPOTS = {
  wide: [[0, 0, 1], [0.255, 0.17, 0.6], [0.455, -0.03, 0.78], [0.8, 0.1, 0.6], [1.1, 0.2, 0.5]],
  tall: [[0, 0, 1], [0.37, 0.35, 0.5], [0.21, 0.525, 0.34], [0.62, 0.54, 0.3], [0.9, 0.54, 0.3]],
};
// Upright, the neighbours' names hang above the shoulders of the shop in front. These two are broader up there than the rest.
const SHOULDERS = { sundries: 2.5, bazaar: 2.7 };

/** What scrolls by at the top: what is asked of you, and who fancies what. */
const news = s => [
  ...(s.day >= 15 && s.phase === 'morning' ? [`Monsieur Sel fancies ${TYPE_NAME[s.critic].toLowerCase()} chocolate today.`] : []),
  ...errands(s).filter(q => !q.done && !q.over).slice(0, 6).map(q => q.line ?? q.text),
];

/**
 * Resolves to 'open', 'sleep', 'save', 'quit', 'bloom' or { state }. `first` is a function that runs as soon as the lane
 * is there, for conversations. When it returns something, the lane is left with that.
 */
export function lane(s, save, first) {
  const night = s.phase === 'evening';
  music(night ? 'night' : 'town');
  return new Promise(resolve => {
    const root = h(`<section class="screen lane${night ? ' night' : ''}"><div class="meadow"></div><div class="ring-of-shops">${PLACES.map((p, i) => {
      const shut = p.from > s.day;
      return `<button class="stop at-${p.id}${shut ? ' shut' : ''}" data-do="go:${i}" aria-label="${p.name}${shut ? `, opens on ${stamp(p.from)}` : ''}">${house(night && p.id === 'bazaar' ? 'quay' : p.id)}${shut ? '' : `<span class="clerk">${person(p.keeper)}</span>`}<span class="plaque">${shut ? `${icon('lock')}${stamp(p.from)}` : p.name}</span>${p.from === s.day && s.day > 1 && !night ? '<b class="new">New</b>' : ''}</button>`;
    }).join('')}</div><div class="walker">${chef()}</div>
<header class="news">${icon('paper')}<p aria-live="off"></p><button class="round" data-do="find" aria-label="Go to a shop">${icon('map')}</button></header>
<button class="turn back" data-do="turn:-1" aria-label="The shop on the left">${icon('play')}</button><button class="turn on" data-do="turn:1" aria-label="The shop on the right">${icon('play')}</button><div class="foot"></div></section>`);
    const $ = q => root.querySelector(q), stops = [...root.querySelectorAll('.stop')], walker = $('.walker'), ticker = $('.news p');
    let at = 0, gone = false, moving = false;

    const place = () => {
      const { w, h: high, tall, short } = view, floor = high - (tall ? 138 : short ? 88 : 114), room = floor - (tall ? 60 : 44);
      const size = tall ? Math.min(w * 0.74, room * 0.52) : Math.min(room * 0.86, w * 0.34);
      const lift = tall ? Math.max(room, size * (SHOULDERS[PLACES[at].id] ?? 2.25)) : room;
      root.style.setProperty('--house', `${size}px`);
      root.style.setProperty('--floor', `${high - floor}px`);
      root.style.setProperty('--turn', `${SPOTS.tall[1][1] * Math.max(room, size * SHOULDERS.sundries) + size / 4}px`);     // the arrows' height upright: on the neighbours, above their names, and the same for every shop
      stops.forEach((el, i) => {
        const d = ((i - at + N + 4) % N) - 4, [x, y, k] = SPOTS[tall ? 'tall' : 'wide'][Math.abs(d)], far = Math.abs(d) > 2;
        el.style.transform = `translate(${(Math.sign(d) * x * w).toFixed(1)}px, ${(-y * lift).toFixed(1)}px) scale(${k})`;
        el.style.setProperty('--k', k);
        el.style.zIndex = d ? 6 - Math.abs(tall || Math.abs(d) < 2 ? d : 0) : 8;
        el.classList.toggle('here', !d);
        el.classList.toggle('far', far);
        el.classList.toggle('behind', tall && Math.abs(d) === 2);        // half hidden, so without a name
        el.inert = far;
      });
    };
    const draw = () => { $('.foot').innerHTML = arc(s, null, true); place(); };

    // The news line. Each piece waits its turn.
    let turn = 0, clock = 0;
    const speak = () => {
      const list = news(s);
      if (!root.isConnected || gone || !list.length) return;
      ticker.innerHTML = `<span>${esc(list[turn++ % list.length])}</span>`;
      const span = ticker.firstChild, long = Math.max(0, span.offsetWidth - ticker.offsetWidth + 24), ms = 4200 + long * 22;
      if (!calm()) span.animate([{ transform: 'translateX(60px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 300 / ms }, { transform: 'none', opacity: 1, offset: 1600 / ms }, { transform: `translateX(-${long}px)`, opacity: 1, offset: 1 - 900 / ms }, { transform: `translateX(-${long}px)`, opacity: 1, offset: 1 - 300 / ms }, { transform: `translateX(-${long + 40}px)`, opacity: 0 }], { duration: ms, fill: 'forwards' });
      clearTimeout(clock);
      clock = setTimeout(speak, ms);
    };

    /** Walks `steps` doors along. */
    const walk = async steps => {
      if (moving || !steps) return;
      moving = true;
      const way = Math.sign(steps), pace = calm() ? 0 : Math.abs(steps) > 1 ? 190 : 330;
      root.style.setProperty('--pace', `${pace + 60}ms`);
      walker.classList.toggle('right', way > 0);
      for (let i = 0; i < Math.abs(steps); i++) {
        at = (at + way + N) % N;
        sound('select');
        place();
        if (pace) walker.animate([{ transform: 'none' }, { transform: 'translateY(-34px) rotate(-3deg)', offset: 0.45 }, { transform: 'none' }], { duration: pace, easing: 'ease-out' });
        await new Promise(f => setTimeout(f, pace));
      }
      walker.classList.remove('right');
      moving = false;
      say(PLACES[at].name);
    };
    const between = i => { const d = (i - at + N) % N; return d > N / 2 ? d - N : d; };

    /** Goals that have been met since the last time. More than two at once share a card. */
    const cheer = async () => {
      const met = D.claim(s), won = n => n ? `You got ${n} star${n === 1 ? '' : 's'}.` : 'Your star jar is full already.';
      if (!met.length) return;
      save();
      const cards = met.length > 2 ? [`${met.length} goals done at once! ${won(met.reduce((n, g) => n + g.got, 0))}`] : met.map(g => `${g.name}: done! ${won(g.got)}`);
      for (const text of cards) { sound('level'); await tell(text, { pic: icon('trophy') }); }
    };
    const enter = async () => {
      const p = PLACES[at];
      if (p.from > s.day) { sound('no'); toast(`${p.name} opens on ${stamp(p.from)}.`, { ms: 1800 }); return; }
      if (WELCOMES[p.id] && !s.seen[p.id]) { s.seen[p.id] = s.day; save(); await talk(WELCOMES[p.id], s.name); }
      const out = await visit(s, save, p, async () => { draw(); await cheer(); });
      if (out) leave(out);
    };
    const leave = value => { if (gone) return; gone = true; stop(); clearTimeout(clock); removeEventListener('keydown', key); resolve(value); };
    const acts = {
      go: async i => { const d = between(+i); if (d) await walk(d); else await enter(); },
      turn: d => walk(+d),
      menu: async () => { if (await ring(s, save) === 'quit') leave('quit'); },
      find: async () => {
        const id = await finder(s, PLACES[at]);
        if (id) await walk(between(PLACES.findIndex(p => p.id === id)));
      },
    };
    let from = null, swiped = false;
    root.addEventListener('pointerdown', e => { from = { x: e.clientX, y: e.clientY }; swiped = false; });
    root.addEventListener('pointerup', e => {
      const dx = from ? e.clientX - from.x : 0;
      if (from && Math.abs(dx) > 36 && Math.abs(dx) > 1.4 * Math.abs(e.clientY - from.y)) { swiped = true; walk(dx < 0 ? 1 : -1); }
      from = null;
    });
    root.addEventListener('click', async e => {
      // The see-through corners of the pictures lie over each other. A tap on a name always means the shop of that name.
      const sign = e.target.closest('.stop') && document.elementsFromPoint(e.clientX, e.clientY).find(n => n.matches('.plaque'));
      const b = (sign || e.target).closest('[data-do]');
      if (!b || swiped || moving) { swiped = false; return; }
      const [name, arg] = b.dataset.do.split(':');
      sound('tap');
      await acts[name](arg);
      if (!gone) draw();
    });
    const key = e => {
      if (stage.querySelector('.veil:not(.out)') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); walk(e.key === 'ArrowLeft' ? -1 : 1); }
    };
    addEventListener('keydown', key);
    show(root);
    const stop = whenFit(root, draw);
    speak();
    (async () => {
      const out = await first?.();
      if (out) return leave(out);
      await cheer();
      draw();
    })();
  });
}

/** Every shop on one page. Resolves to the one to go to. */
const finder = (s, here) => sheet({
  cls: 'board picker', label: 'Go to a shop',
  draw: () => `${closer}<div><p class="word"><span>${here.from > s.day ? icon('lock') : person(here.keeper)}</span>You are at ${here.id === 'shop' ? 'your shop' : here.id === 'sundries' ? 'Odds & Ends' : `the ${here.name.replace(/^The /, '')}`}.</p>
<div class="faces">${PLACES.map(p => p.from > s.day ? `<button class="shut" aria-disabled="true">${person(p.keeper)}<small>${stamp(p.from)}</small></button>` : `<button data-do="close:${p.id}"${p === here ? ' class="on"' : ''}>${person(p.keeper)}<small>${p.name}</small></button>`).join('')}</div></div>${arc(s)}`,
});
