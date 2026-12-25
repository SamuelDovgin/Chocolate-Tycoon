// Praline Lane in the endless game: nine shops in a ring. The one in the middle is where you stand. Tap a neighbour, or
// swipe, and the lane turns. Tap the middle one and its door opens.

import * as D from './deals.js';
import { PLACES, TYPE_NAME } from '../data.js';
import { person, icon } from '../art.js';
import { house } from '../scenes.js';
import { h, show, say, view, whenFit, sheet, esc, calm, stage } from '../stage.js';
import { sound, music } from '../audio.js';
import { closer } from '../cards.js';
import { stamp, until } from './calendar.js';
import { arc } from './board.js';
import { ring, errands } from './pages.js';
import { visit } from './shops.js';
import { chef, note, talk, tell } from './talk.js';
import { WELCOMES } from './story.js';

const N = PLACES.length;
// Where a shop stands when it is 0 to 4 doors from the middle: across and up, as shares of the room, and its size.
// Upright, the two at the back stand further up the hill by so many widths of the shop in the middle: just far enough for
// their names to clear the neighbours' roofs. Five are in sight. The rest wait beyond the edges of the screen, so that
// none of them ever appears or disappears in sight.
const SPOTS = {
  wide: [[0, 0, 1], [0.255, 0.17, 0.6], [0.455, -0.03, 0.78], [0.8, 0.1, 0.6], [1.1, 0.2, 0.5]],
  tall: [[0, 0, 1], [0.37, 0.34, 0.5], [0.146, 0.34, 0.46, 0.47], [0.74, 0.34, 0.38, 0.55], [1, 0.34, 0.38, 0.55]],
};
// Upright, the neighbours' names hang above the shoulders of the shop in front. These two are broader up there than the rest.
const SHOULDERS = { sundries: 2.5, bazaar: 2.7 };

// The see-through corners of the pictures lie over each other. A small copy of each sheet tells where a shop is really painted.
const sheets = {}, CELL = 64;
const piece = el => {
  const c = getComputedStyle(el), shares = v => v.split(' ').map(n => parseFloat(n) / 100);
  return { url: c.backgroundImage, size: shares(c.backgroundSize), spot: shares(c.backgroundPosition) };
};
function copy(el) {
  const { url, size: [across, down] } = piece(el), img = new Image();
  if (url in sheets) return;
  sheets[url] = null;
  img.src = url.slice(5, -2);
  img.decode().then(() => {
    const c = Object.assign(document.createElement('canvas'), { width: across * CELL, height: down * CELL }), g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);
    sheets[url] = g.getImageData(0, 0, c.width, c.height);
  }).catch(() => delete sheets[url]);
}
function painted(el, x, y) {
  const { url, size, spot } = piece(el), box = el.getBoundingClientRect(), pic = sheets[url];
  if (!pic) return true;
  const [across, down] = [(x - box.left) / box.width, (y - box.top) / box.height].map((v, i) => Math.floor((v + (size[i] - 1) * spot[i]) * CELL));
  return pic.data[(down * pic.width + across) * 4 + 3] > 99;
}

// The first days, when hardly any other shop is open yet and all of this is new.
const EARLY = 5;
const opens = (s, p) => `opens ${until(p.from - s.day)}`;
const called = p => p.id === 'sundries' ? p.name : `The ${p.name.replace(/^The /, '')}`;

/** What scrolls by at the top: what to do next, what is asked of you, and who fancies what. */
const news = s => [
  ...(s.day <= EARLY ? [s.phase === 'morning' ? 'Tap your shop to open it.' : 'Tap your shop for the next day.'] : []),
  ...(s.day >= 15 && s.phase === 'morning' ? [`Monsieur Sel fancies ${TYPE_NAME[s.critic].toLowerCase()} chocolate today.`] : []),
  ...errands(s).filter(q => !q.done && !q.over).slice(0, 6).map(q => q.line ?? q.text),
];

/**
 * Resolves to 'open', 'sleep', 'save', 'quit', 'bloom' or { state }. `first` is a function that runs as soon as the lane
 * is there, for conversations. When it returns something, the lane is left with that.
 */
export function lane(s, save, first) {
  const night = s.phase === 'evening', looks = p => night && p.id === 'bazaar' ? 'quay' : p.id;      // the flea market closes at night, and its boat is in
  music(night ? 'night' : 'town');
  return new Promise(resolve => {
    const root = h(`<section class="screen lane${night ? ' night' : ''}"><div class="meadow"></div><div class="ring-of-shops">${PLACES.map((p, i) => {
      const shut = p.from > s.day;
      return `<button class="stop at-${p.id}${shut ? ' shut' : ''}" data-do="go:${i}" aria-label="${p.name}${shut ? `, locked, ${opens(s, p)}` : ''}">${house(looks(p))}${shut ? `<span class="bolt">${icon('lock')}</span><span class="soon">Opens ${until(p.from - s.day)}</span>` : `<span class="clerk">${person(p.keeper)}</span>`}<span class="plaque">${p.name}</span>${p.from === s.day && s.day > 1 && !night ? '<b class="new">New</b>' : ''}</button>`;
    }).join('')}</div><div class="walker">${chef()}</div><p class="tip"></p>
<header class="news">${icon('paper')}<p aria-live="off"></p><button class="round" data-do="find" aria-label="Go to a shop">${icon('map')}</button></header>
<button class="turn back" data-do="turn:-1" aria-label="The shop on the left">${icon('play')}</button><button class="turn on" data-do="turn:1" aria-label="The shop on the right">${icon('play')}</button><button class="btn plain small homeward" data-do="home" hidden>${icon('home')}Back to your shop</button><div class="foot"></div></section>`);
    const $ = q => root.querySelector(q), stops = [...root.querySelectorAll('.stop')], walker = $('.walker'), ticker = $('.news p');
    let at = 0, gone = false, moving = false, ahead = 0;      // ahead: how many doors are still to go, and which way
    const shut = () => PLACES[at].from > s.day;

    const place = () => {
      const { w, h: high, tall, short } = view, floor = high - (tall ? 138 : short ? 88 : 114), room = floor - (tall ? 60 : 44);
      const size = tall ? Math.min(w * 0.74, room * 0.52) : Math.min(room * 0.86, w * 0.34);
      const lift = tall ? Math.max(room, size * (SHOULDERS[looks(PLACES[at])] ?? 2.25)) : room;
      root.style.setProperty('--house', `${size}px`);
      root.style.setProperty('--floor', `${high - floor}px`);
      root.style.setProperty('--turn', `${SPOTS.tall[1][1] * Math.max(room, size * SHOULDERS.sundries) + size / 4}px`);     // the arrows' height upright: on the neighbours, above their names, and the same for every shop
      stops.forEach((el, i) => {
        const d = ((i - at + N + 4) % N) - 4, [x, y, k, more] = SPOTS[tall ? 'tall' : 'wide'][Math.abs(d)];
        const up = more ? Math.min(y * lift + more * size, room - 42 - k * size) : y * lift;      // at the back, but never under the button that leads home
        el.style.transform = `translate(${(Math.sign(d) * x * w).toFixed(1)}px, ${(-up).toFixed(1)}px) scale(${k})`;
        el.style.setProperty('--k', k);
        el.style.zIndex = d ? 6 - Math.abs(tall || Math.abs(d) < 2 ? d : 0) : 8;
        el.classList.toggle('here', !d);
        el.classList.toggle('far', Math.abs(d) === 4);                   // from here a shop goes round to the other end
        el.inert = Math.abs(d) > 2;
      });
      $('.homeward').hidden = !at;
      $('.homeward').classList.toggle('now', shut() && s.day <= EARLY);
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

    // Whoever does nothing for a while is shown where to tap: soon in the first days, later only after a long wait.
    let idle = 0;
    const wait = () => {
      clearTimeout(idle);
      root.classList.remove('hint');
      idle = setTimeout(() => {
        if (!root.isConnected || gone) return;
        if (moving || stage.querySelector('.veil:not(.out)')) { wait(); return; }
        const text = shut() ? '' : at ? 'Tap the shop to come in.' : night ? 'Tap your shop for the next day.' : 'Tap your shop to open it.';
        $('.tip').textContent = text;
        if (text) say(text);
        root.classList.add('hint');
      }, s.day <= EARLY ? 4000 : 20000);
    };

    // Walking. A lone step is a stroll. More may be asked for on the way: they wait in `ahead`, one the other way takes
    // one off again, and the steps that follow hurry. Each still waits for the one before it, because the shops that
    // come and go at the ends must be out of sight when they do. Turning round needs no wait: then they already are.
    let hop = null, nudge = null, way = 0, began = 0, till = 0;      // the last step: which way, when, and when it is over
    const rests = [];
    const pause = ms => new Promise(f => { const t = setTimeout(f, ms); nudge = () => { clearTimeout(t); f(); }; });
    const frame = () => new Promise(f => { const t = setTimeout(f, 300); requestAnimationFrame(() => { clearTimeout(t); f(); }); });
    /**
     * A step that way sends one shop to wait beyond the edge and fetches another back from there. Both must be out of
     * sight by now, or standing still, and the two that are next in line must have done with fading. A clock alone
     * can't tell: a phone that stutters is late with the slide, but not with the clock. It is asked as a picture of
     * the lane is about to be drawn, because that picture is where the next slide starts from: between two pictures
     * Safari already tells of places the shops have not been seen at yet. Only when all four stand still is there
     * nothing to wait for.
     */
    const still = el => !el.getAnimations?.().some(a => a.playState === 'running');
    const ends = to => [-3, 4, 3, -4].map(d => stops[(at + d * to + 2 * N) % N]);      // the one that goes, the one that comes back, and the two that did so a step ago
    const ready = to => {
      const edge = root.getBoundingClientRect(), [going, coming, came, went] = ends(to);
      const hidden = el => [el, el.querySelector('.plaque')].every(part => { const r = part.getBoundingClientRect(); return r.right < edge.left - 8 || r.left > edge.right + 8 || r.bottom < edge.top - 8 || r.top > edge.bottom + 8; });      // well out, not just out: a name still finds its size as it goes
      const shows = el => +getComputedStyle(el).opacity;
      return [going, coming].every(el => hidden(el) || still(el)) && shows(came) > 0.99 && shows(went) < 0.01;
    };
    const run = async () => {
      moving = true;
      for (let taken = 0, drawing = false; !gone;) {
        const next = Math.sign(ahead), now = performance.now();
        const left = !next ? till - now : next === -way ? 0 : began + (calm() ? 0 : 190) - now;
        if (left > 0) { await pause(left); drawing = false; continue; }
        if (!next) break;
        // The same way again while the lane may still be turning: not before the ends are clear, and not for ever either.
        if (next === way && now < began + 1200 && !calm() && !(drawing ? ready(next) : ends(next).every(still))) { await frame(); drawing = true; continue; }
        drawing = false;
        const pace = calm() ? 0 : taken++ || Math.abs(ahead) > 1 ? 190 : 330;
        ahead -= next;
        way = next;
        began = performance.now();
        till = began + pace;
        at = (at + way + N) % N;
        root.style.setProperty('--pace', `${pace + 60}ms`);
        walker.classList.toggle('right', way > 0);
        sound('select');
        place();
        if (pace) {
          const air = getComputedStyle(walker).transform;                // she may still be in the air from the hop before
          hop?.cancel();
          hop = walker.animate([{ transform: air }, { transform: 'translateY(-34px) rotate(-3deg)', offset: 0.45 }, { transform: 'none' }], { duration: pace, easing: 'ease-out' });
        }
      }
      walker.classList.remove('right');
      moving = false;
      ahead = 0;
      if (!gone) { say(PLACES[at].name + (shut() ? `, locked, ${opens(s, PLACES[at])}` : '')); wait(); }
      for (const f of rests.splice(0)) f();
    };
    const stir = () => { wait(); if (moving) nudge?.(); else run(); };
    /** One door along, for an arrow, a swipe or a key: on top of what is still to come. */
    const step = to => { if (gone) return; ahead = Math.max(1 - N, Math.min(N - 1, ahead + to)); stir(); };
    /** Walks `steps` doors along from where she is, in place of what was still to come. Resolves when the lane stands still. */
    const walk = steps => new Promise(f => {
      if (gone || !steps && !moving) return f();
      ahead = steps;
      rests.push(f);
      stir();
    });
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
      if (shut()) {
        sound('no');
        const back = await note({ pic: icon('lock'), text: `${called(p)} ${opens(s, p)}, on ${stamp(p.from)}.`, answers: [['home', 'Back to your shop'], ['yes', 'OK', true]] });
        if (back === 'home') await walk(between(0));
        return;
      }
      if (WELCOMES[p.id] && !s.seen[p.id]) { s.seen[p.id] = s.day; save(); await talk(WELCOMES[p.id], s.name); }
      const out = await visit(s, save, p, async () => { draw(); await cheer(); });
      if (out) leave(out);
    };
    const leave = value => { if (gone) return; gone = true; stop(); clearTimeout(clock); clearTimeout(idle); removeEventListener('keydown', key); resolve(value); };
    const acts = {
      go: async i => { const d = between(+i); if (d) await walk(d); else await enter(); },
      home: () => walk(between(0)),
      menu: async () => { if (await ring(s, save) === 'quit') leave('quit'); },
      find: async () => {
        const id = await finder(s, PLACES[at]);
        if (id) await walk(between(PLACES.findIndex(p => p.id === id)));
      },
    };
    let from = null, swiped = false, pressed = 0;
    root.addEventListener('pointerdown', e => {
      const arrow = e.target.closest('.turn');
      swiped = false;
      wait();
      if (!arrow || e.button) { from = { x: e.clientX, y: e.clientY }; return; }
      // An arrow answers as the finger comes down, and it answers every tap. A click would come later, and for the
      // second of two quick taps a phone may send none.
      from = null;
      pressed = performance.now();
      sound('tap');
      if (!calm()) arrow.animate([{ transform: 'scale(.84)' }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
      step(+arrow.dataset.do.split(':')[1]);
    });
    // To a phone two quick taps are a double tap, and it may zoom the page in for one. What an arrow has just answered
    // ends there: the phone gets nothing more of it.
    for (const arrow of root.querySelectorAll('.turn')) arrow.addEventListener('touchend', e => { if (e.cancelable && performance.now() - pressed < 1000) e.preventDefault(); }, { passive: false });
    root.addEventListener('pointerup', e => {
      const dx = from ? e.clientX - from.x : 0;
      if (from && Math.abs(dx) > 36 && Math.abs(dx) > 1.4 * Math.abs(e.clientY - from.y)) { swiped = true; step(dx < 0 ? 1 : -1); }
      from = null;
    });
    root.addEventListener('click', async e => {
      // A tap on a name always means the shop of that name, and one on a picture the shop that is painted there.
      const under = e.target.closest('.stop') ? document.elementsFromPoint(e.clientX, e.clientY) : [];
      const meant = under.find(n => n.matches('.plaque')) ?? under.find(n => n.matches('.house') && painted(n, e.clientX, e.clientY));
      const b = (meant ?? e.target).closest('[data-do]');
      if (!b || swiped) { swiped = false; return; }
      const [name, arg] = b.dataset.do.split(':');
      // An arrow has answered already. Only a click that came without a finger, from a keyboard or a screen reader, counts here.
      if (name === 'turn') { if (!e.detail && performance.now() - pressed > 500) { sound('tap'); step(+arg); } return; }
      // On the way, only the button that leads home is heard. A shop is not entered in passing.
      if (moving && name !== 'home') return;
      sound('tap');
      await acts[name](arg);
      if (!gone) { draw(); wait(); }
    });
    const key = e => {
      if (stage.querySelector('.veil:not(.out)') || e.metaKey || e.ctrlKey || e.altKey) return;
      // A key that is held down walks on and on, but it doesn't run ahead: the walk ends where the key is let go.
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); if (!e.repeat || !ahead) step(e.key === 'ArrowLeft' ? -1 : 1); }
    };
    addEventListener('keydown', key);
    show(root);
    root.querySelectorAll('.house').forEach(copy);
    const stop = whenFit(root, draw);
    speak();
    (async () => {
      const out = await first?.();
      if (out) return leave(out);
      await cheer();
      draw();
      wait();
    })();
  });
}

/** Every shop on one page. Resolves to the one to go to. */
const finder = (s, here) => sheet({
  cls: 'board picker', label: 'Go to a shop',
  draw: () => `${closer}<div><p class="word"><span>${here.from > s.day ? icon('lock') : person(here.keeper)}</span>You are at ${here.id === 'shop' ? 'your shop' : here.id === 'sundries' ? 'Odds & Ends' : `the ${here.name.replace(/^The /, '')}`}.</p>
<div class="faces">${PLACES.map(p => p.from > s.day ? `<button class="shut" aria-disabled="true" aria-label="${p.name}, locked, ${opens(s, p)}">${person(p.keeper)}${icon('lock')}<small>${p.name}</small></button>` : `<button data-do="close:${p.id}"${p === here ? ' class="on"' : ''}>${person(p.keeper)}<small>${p.name}</small></button>`).join('')}</div></div>${arc(s)}`,
});
