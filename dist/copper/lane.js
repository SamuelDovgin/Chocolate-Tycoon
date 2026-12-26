// Praline Lane in the endless game: nine shops in a ring. The one in the middle is where you stand. Tap an arrow or
// another shop, or swipe, and the ring turns. Tap the middle one and its door opens.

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

const N = PLACES.length, mod = n => ((n % N) + N) % N;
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
/**
 * On the way a shop stands between two of those places: on a smooth line through all five, `d` doors from the middle.
 * It never overshoots, and where the places turn back the line is flat. `mirror` is -1 for what has the other sign on
 * the other side.
 */
const curve = (p, d, mirror = 1) => {
  const at = i => i < 0 ? mirror * p[-i] : i > 4 ? p[4] + (i - 4) * (p[4] - p[3]) : p[i];
  const slope = i => { const a = at(i) - at(i - 1), b = at(i + 1) - at(i); return a * b > 0 ? 2 * a * b / (a + b) : 0; };
  const i = Math.floor(d), f = d - i, g = 1 - f;
  return g * g * ((1 + 2 * f) * at(i) + f * slope(i)) + f * f * ((3 - 2 * f) * at(i + 1) - g * slope(i + 1));
};
// How hard the ring is pulled to the door she is heading for: this brings it there in about a third of a second.
const PULL = 19, PICTURE = 1000 / 60;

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
/** Whether anything is painted at a spot of a shop's picture, which is given in shares of its width and height. */
function painted(el, ...share) {
  const { url, size, spot } = piece(el), pic = sheets[url];
  if (!pic) return true;
  const [across, down] = share.map((v, i) => Math.floor((v + (size[i] - 1) * spot[i]) * CELL));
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
    const names = stops.map(el => el.querySelector('.plaque'));
    let at = 0, gone = false, moving = false;
    const shut = () => PLACES[at].from > s.day;

    /**
     * Measures the room. The answer tells where a shop stands when she is at `pos`, which may be between two doors: how many
     * doors away, the middle of its foot, how wide it is, and how much its name is reduced.
     */
    const survey = () => {
      const { w, h: high, tall, short } = view, floor = high - (tall ? 138 : short ? 88 : 114), room = floor - (tall ? 60 : 44);
      const size = tall ? Math.min(w * 0.74, room * 0.52) : Math.min(room * 0.86, w * 0.34);
      root.style.setProperty('--house', `${size}px`);
      root.style.setProperty('--floor', `${high - floor}px`);
      root.style.setProperty('--turn', `${SPOTS.tall[1][1] * Math.max(room, size * SHOULDERS.sundries) + size / 4}px`);     // the arrows' height upright: on the neighbours, above their names, and the same for every shop
      const spots = SPOTS[tall ? 'tall' : 'wide'], across = spots.map(p => p[0] * w), sizes = spots.map(p => p[2]), less = short ? 0.79 : 0.74;
      const ups = PLACES.map(p => {                                                        // how high the others stand depends on the shop in the middle
        const lift = tall ? Math.max(room, size * (SHOULDERS[looks(p)] ?? 2.25)) : room;
        return spots.map(([, y, k, more]) => more ? Math.min(y * lift + more * size, room - 42 - k * size) : y * lift);      // at the back, but never under the button that leads home
      });
      return (i, pos) => {
        const n = Math.floor(pos), f = pos - n, d = mod(i - pos + N / 2) - N / 2, far = Math.abs(d), k = curve(sizes, far), small = 1 - (1 - less) * Math.min(1, far);
        const x = Math.sign(d) * curve(across, far, -1), up = curve(ups[mod(n)], far) * (1 - f) + (f && curve(ups[mod(n + 1)], far) * f);
        return {
          d, k, x: w / 2 + x, y: floor - up, wide: k * size, small,
          house: `translate(${x.toFixed(1)}px, ${(-up).toFixed(1)}px) scale(${+k.toFixed(4)})`, name: `translate(-50%, 60%) scale(${(small / k).toFixed(4)})`,      // a name hardly changes its size while the shop does
        };
      };
    };
    let spot;
    /** Which shop stands before which, by how many doors away it is. */
    const front = d => d ? 6 - (view.tall || d < 2 ? d : 0) : 8;
    const stack = n => stops.forEach((el, i) => { el.style.zIndex = front(Math.abs(mod(i - n + 4) - 4)); });
    const place = () => {
      stops.forEach((el, i) => {
        const d = mod(i - at + 4) - 4, { house, name, k } = spot(i, at);
        el.style.transform = house;
        names[i].style.transform = name;
        el.style.setProperty('--k', k);
        el.classList.toggle('here', !d);
        el.inert = Math.abs(d) > 2;
      });
      if (!moving) stack(at);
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

    // Walking. The ring turns as one piece, and a tap only changes the door she is heading for. From wherever the ring is
    // at that moment, and as fast as it is going, it is pulled there: hard at first, then ever more gently, and harder the
    // further it is. So no tap waits for the one before it, and she passes the doors in between without stopping at any.
    // Shops go round to the other end behind the edge of the screen, however fast it goes.
    let goal = 0, ride = { at: 0, speed: 0, since: 0, pull: PULL }, films = [], hop = null, arrival = 0, middle = 0;      // `goal` counts on from door 8 to 9 and from 0 to -1
    const rests = [];
    const now = () => document.timeline?.currentTime ?? performance.now();
    /** Where the ring is at a moment, in doors, and how fast it turns, in doors a second. */
    const going = time => {
      const t = Math.max(0, time - ride.since) / 1000, gap = ride.at - goal, rush = ride.speed + ride.pull * gap, left = Math.exp(-ride.pull * t);
      return { at: goal + (gap + rush * t) * left, speed: (ride.speed - ride.pull * rush * t) * left };
    };
    const rest = () => {
      clearTimeout(arrival);
      moving = false;
      for (const f of films.splice(0)) f.cancel();
      goal = at;
      ride = { at, speed: 0, since: now(), pull: PULL };
      stack(at);
      walker.classList.remove('right');
      if (!gone) { say(PLACES[at].name + (shut() ? `, locked, ${opens(s, PLACES[at])}` : '')); wait(); }
      for (const f of rests.splice(0)) f();
    };
    /** Whichever shop is nearest to the middle stands in front of the others. */
    const follow = () => {
      if (!moving) return;
      const n = mod(Math.round(going(now()).at));
      if (n !== middle) stack(middle = n);
      requestAnimationFrame(follow);
    };
    const head = to => {
      const since = now(), { at: from, speed } = going(since), first = !moving;
      ride = { at: from, speed, since, pull: PULL / (1 + 0.12 * Math.max(0, Math.abs(to - from) - 1)) };
      goal = to;
      at = mod(goal);
      moving = !calm();
      wait();
      sound('select');
      place();
      if (!moving) { rest(); return; }
      walker.classList.toggle('right', goal > from);
      // The whole way is worked out now and handed to the browser, which plays it even while the page is busy.
      const way = [from];
      for (let g; way.length < 90; way.push(g.at)) { g = going(since + way.length * PICTURE); if (Math.abs(g.at - goal) < 0.002 && Math.abs(g.speed) < 0.05) break; }
      way.push(goal);
      const ms = (way.length - 1) * PICTURE, old = films.splice(0);
      stops.forEach((el, i) => {
        const seen = way.map(pos => spot(i, pos));
        if (seen.every(p => Math.abs(p.d) >= 3)) return;                                    // it stays beyond the edge
        const house = [], name = [];
        seen.forEach((p, j) => {
          const offset = j / (way.length - 1);
          if (j && Math.abs(p.d - seen[j - 1].d) > N / 2) house.push({ offset, transform: seen[j - 1].house });      // round to the other end, at one go
          house.push({ offset, transform: p.house });
          name.push({ offset, transform: p.name });
        });
        films.push(el.animate(house, ms), names[i].animate(name, ms));
      });
      for (const f of films) f.startTime = since;                                            // they take over from the old ones without a jolt
      for (const f of old) f.cancel();
      const air = getComputedStyle(walker).transform;                                      // she may still be in the air
      hop?.cancel();
      hop = walker.animate([{ transform: air }, { transform: 'translateY(-34px) rotate(-3deg)', offset: 0.45 }, { transform: 'none' }], { duration: 330, easing: 'ease-out' });
      clearTimeout(arrival);
      arrival = setTimeout(rest, ms);
      if (first) { middle = mod(Math.round(from)); requestAnimationFrame(follow); }
    };
    /** One door along, for an arrow, a swipe or a key: on from the door she is heading for. */
    const step = to => { if (!gone) head(goal + to); };
    /** Walks to shop i, by the shorter way round from where she is. Resolves when the lane stands still. */
    const walk = i => new Promise(f => {
      const { at: pos } = going(now()), to = Math.round(pos + mod(i - pos + N / 2) - N / 2);
      if (gone || !moving && to === goal) return f();
      rests.push(f);
      if (to !== goal) head(to);
    });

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
        if (back === 'home') await walk(0);
        return;
      }
      if (WELCOMES[p.id] && !s.seen[p.id]) { s.seen[p.id] = s.day; save(); await talk(WELCOMES[p.id], s.name); }
      const out = await visit(s, save, p, async () => { draw(); await cheer(); });
      if (out) leave(out);
    };
    const leave = value => { if (gone) return; gone = true; stop(); clearTimeout(clock); clearTimeout(idle); removeEventListener('keydown', key); resolve(value); };
    const acts = {
      turn: to => step(+to),
      go: i => +i === at ? enter() : walk(+i),
      home: () => walk(0),
      menu: async () => { if (await ring(s, save) === 'quit') leave('quit'); },
      find: async () => {
        const id = await finder(s, PLACES[at]);
        if (id) await walk(PLACES.findIndex(p => p.id === id));
      },
    };
    // Fingers. `aimed` is what a finger came down on. `answered` is when the lane has answered it, 0 as long as it hasn't.
    let aimed = null, answered = 0, sent = null, walked = 0;
    const near = (e, p) => Math.hypot(e.clientX - p.x, e.clientY - p.y) < 30;
    /**
     * The shop a finger means. On the way that is the one that will stand there when she has arrived: that is what one has in
     * mind when a tap follows so soon, and nobody can aim at a shop that rushes by. A name always means the shop of that
     * name, and a picture the shop that is painted there.
     */
    const shop = e => {
      const box = stage.getBoundingClientRect(), x = (e.clientX - box.left) / view.s, y = (e.clientY - box.top) / view.s;
      const all = stops.map((el, i) => ({ ...spot(i, at), el, i, plate: names[i] })).filter(p => Math.abs(p.d) < 3).sort((a, b) => front(Math.abs(b.d)) - front(Math.abs(a.d)) || b.i - a.i);
      const named = ({ x: middle, y: foot, k, small, plate: { offsetWidth: long, offsetHeight: tall } }) => { const top = foot - 0.4 * tall * k; return Math.abs(x - middle) < small * long / 2 && y > top && y < top + small * tall; };
      const share = p => [(x - p.x) / p.wide + 0.5, (y - p.y) / p.wide + 1], inside = all.filter(p => share(p).every(v => v >= 0 && v < 1));
      return (all.find(named) ?? inside.find(p => painted(p.el.querySelector('.house'), ...share(p))) ?? inside[0])?.el;
    };
    const meant = e => e.target.closest('[data-do]:not(.stop)') ?? shop(e) ?? e.target.closest('.stop');
    /** What the finger came down on, if this is still the same tap. */
    const seen = e => aimed && performance.now() - aimed.time < 1000 && near(e, aimed) ? aimed.el : null;
    const tapped = async (b, e) => {
      const [name, arg] = b.dataset.do.split(':'), twice = aimed?.twice && name === 'go';
      aimed = null;
      if (twice) return;
      sent = name === 'go' && +arg !== at ? { x: e.clientX, y: e.clientY, time: performance.now() } : null;
      sound('tap');
      await acts[name](arg);
      if (!gone) { draw(); wait(); }
    };
    root.addEventListener('pointerdown', e => {
      const arrow = e.target.closest('.turn'), time = performance.now();
      aimed = null;
      answered = 0;
      wait();
      if (e.button) return;
      if (!arrow) {
        // Two quick taps on a shop mean that shop, not the one that has come to stand there since.
        aimed = { x: e.clientX, y: e.clientY, id: e.pointerId, time, el: meant(e), moving, twice: sent && time - sent.time < 350 && near(e, sent) };
        return;
      }
      // An arrow answers as the finger comes down, and it answers every tap. A click would come later, and for the
      // second of two quick taps a phone may send none.
      answered = time;
      sent = null;
      sound('tap');
      if (!calm()) arrow.animate([{ transform: 'scale(.84)' }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
      step(+arrow.dataset.do.split(':')[1]);
    });
    // A swipe answers while the finger is still moving.
    const swipe = e => {
      if (e.pointerId !== aimed?.id) return;
      if (e.type === 'pointermove' && e.pointerType === 'mouse' && !e.buttons) { aimed = null; return; }      // its button was let go outside the window
      const dx = e.clientX - aimed.x;
      if (Math.abs(dx) > 36 && Math.abs(dx) > 1.4 * Math.abs(e.clientY - aimed.y)) { aimed = null; answered = performance.now(); step(dx < 0 ? 1 : -1); }
    };
    root.addEventListener('pointermove', swipe);
    root.addEventListener('pointercancel', () => { aimed = null; });
    root.addEventListener('pointerup', e => {
      swipe(e);
      // A phone may send no click when the shop has moved on from under the finger. On the way the lane doesn't wait for one.
      const b = aimed?.moving && e.pointerId === aimed.id && seen(e);
      if (b && b.matches('.stop')) { answered = performance.now(); tapped(b, e); }
    });
    root.addEventListener('click', e => {
      // Whatever has been answered is over. Only a click without a finger, from a keyboard or a screen reader, is a new one.
      if (answered && (e.detail || performance.now() - answered < 500)) return;
      const b = seen(e) ?? (e.detail ? meant(e) : e.target.closest('[data-do]'));
      if (b) tapped(b, e);
    });
    // To a phone two quick taps are a double tap, and it may zoom the page in for one. What the lane has answered ends
    // there: the phone gets nothing more of it.
    for (const el of root.querySelectorAll('.turn, .ring-of-shops')) el.addEventListener('touchend', e => { if (e.cancelable && answered && performance.now() - answered < 1000) e.preventDefault(); }, { passive: false });
    const key = e => {
      if (stage.querySelector('.veil:not(.out)') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      // A key that is held down walks on, about five doors a second, and ends where it is let go.
      if (e.repeat && performance.now() - walked < 190) return;
      walked = performance.now();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    };
    addEventListener('keydown', key);
    show(root);
    root.querySelectorAll('.house').forEach(copy);
    const stop = whenFit(root, () => { if (moving) rest(); spot = survey(); draw(); });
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
