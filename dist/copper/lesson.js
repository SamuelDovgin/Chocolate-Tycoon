// Learning a mould the fun way, as in the original: a pip rolls once around an outline far bigger than the screen. The
// view follows it, and a small map shows the whole shape. Steer with a finger, the arrow keys, or by tilting the phone.

import * as C from '../career.js';
import { SHAPES, choc, pip } from '../art.js';
import { h, stage, view, whenFit, calm, toast } from '../stage.js';
import { sound } from '../audio.js';
import { prefs, savePrefs } from '../store.js';
import { note } from './talk.js';
import { N, Roll, TRIES, lean } from './roll.js';

const canTilt = () => 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches;
let allowed = false;                                        // iPhones ask once for every visit
const WAYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };

/** One try. Resolves true if the pip came all the way round in time. */
export async function roll(s, save, id) {
  if (!s.seen.lesson) {
    await note({ cls: 'wide', pic: `<span class="pip idle">${pip('honey')}</span>`, text: `Roll the pip once around, along the red line, before the time is up. ${canTilt() ? 'Hold a finger where it should go, or tilt your phone.' : 'Hold the mouse where it should go, or use the arrow keys.'} Three slips and the mould is spoiled.` });
    s.seen.lesson = s.day;
    save();
  }
  const d = C.design(id), [shape, lines] = SHAPES[id];
  return new Promise(resolve => {
    const node = h(`<div class="veil"><section class="trail" role="dialog" aria-modal="true" aria-label="Learn ${d.name}" tabindex="-1">
<svg class="ground" aria-hidden="true"><g><path class="press" d="${lines}"/><path class="line" d="${shape}"/><path class="ahead" d="${shape}"/><path class="behind" d="${shape}"/></g></svg>
<div class="hub" aria-hidden="true"><svg class="cog" viewBox="-50 -50 100 100">${Array.from({ length: 10 }, (_, i) => `<rect x="-6" y="-49" width="12" height="13" rx="2" transform="rotate(${i * 36})"/>`).join('')}<circle r="37" fill="none" stroke-width="9"/></svg><svg class="arrow" viewBox="-50 -50 100 100"><path d="M47-9L68 0 47 9z"/></svg><span class="pip idle">${pip('honey')}</span></div>
<header><span class="pip idle">${pip('honey')}</span><div class="meter"><i></i></div><div class="tries">${'<i></i>'.repeat(TRIES)}</div></header>
<svg class="chart" viewBox="-3 -3 46 46" aria-hidden="true"><path d="${shape}"/><path class="behind" d="${shape}"/><circle r="2.600"/></svg>
<p class="caption" aria-live="polite">${d.name}</p>${canTilt() ? '<button class="btn plain small tilt" aria-pressed="false">Tilt</button>' : ''}<button class="btn plain small giveup">Stop</button></section></div>`);
    const $ = q => node.querySelector(q), line = $('.line'), world = $('.ground g'), ground = $('.trail'), ball = $('.hub .pip'), way = $('.arrow'), spot = $('.chart circle');
    stage.append(node);
    ground.focus({ preventScroll: true });
    const length = line.getTotalLength(), game = new Roll(Array.from({ length: N + 1 }, (_, i) => line.getPointAtLength(length * i / N)).map(({ x, y }) => ({ x, y })), length, d.level);
    const behind = [...node.querySelectorAll('.behind')], ahead = $('.ahead'), held = new Set();
    let scale = 26, finger = null, tilt = null, level = null, over = false, last = performance.now();

    const paint = () => {
      const x = view.w / 2 - game.at.x * scale, y = view.h / 2 - game.at.y * scale, done = length * game.k / N;
      world.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`);
      ground.style.backgroundPosition = `${x}px ${y}px`;
      for (const p of behind) p.style.strokeDasharray = `${done} ${length * 2}`;
      ahead.style.strokeDasharray = `0 ${done} ${length * 0.16} ${length * 2}`;
      way.style.transform = `rotate(${game.way}rad)`;
      ball.style.transform = `rotate(${game.spin}rad)`;
      spot.setAttribute('cx', game.at.x);
      spot.setAttribute('cy', game.at.y);
      $('.meter i').style.transform = `scaleX(${Math.max(0, 1 - game.t / game.time)})`;
    };
    /** Which way the player wants to go, and how fast: a vector no longer than 1. */
    const wish = () => {
      let x = 0, y = 0;
      if (held.size) { x = held.has('right') - held.has('left'); y = held.has('down') - held.has('up'); }
      else if (finger) { x = (finger.x - view.w / 2) / 95; y = (finger.y - view.h / 2) / 95; }
      else if (tilt) [x, y] = tilt.map(n => Math.abs(n) < 2 ? 0 : n / 20);
      const far = Math.max(1, Math.hypot(x, y));
      return { x: x / far, y: y / far };
    };

    const finish = async won => {
      if (over) return;
      over = true;
      stop();
      removeEventListener('keydown', key, true);
      removeEventListener('keyup', key, true);
      removeEventListener('deviceorientation', sway);
      sound(won ? 'golddrop' : 'lost');
      if (won) Object.assign(game, { k: N, at: game.points[N] });
      paint();
      ground.classList.add(won ? 'won' : 'lost');
      $('.caption').innerHTML = `${won ? choc(id, 'milk') : ''}<span>${won ? 'It pops out clean. You’ve got it!' : game.slips >= TRIES ? 'Spoiled. It happens to everyone.' : game.over ? 'It set before you were round.' : 'Back in the pot, then.'}</span>`;
      await new Promise(f => setTimeout(f, won ? 1700 : 1500));
      node.classList.add('out');
      setTimeout(() => node.remove(), calm() ? 0 : 200);
      resolve(won);
    };
    const tick = now => {
      if (over || !node.isConnected) return;
      let dt = document.hidden ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now;
      for (; dt > 0 && !game.over; dt -= 1 / 60) {
        const slips = game.slips, out = game.step(Math.min(dt, 1 / 60), wish());
        if (game.slips > slips) {
          node.querySelectorAll('.tries i')[slips].classList.add('spent');
          sound('bad');
          if (!calm()) $('.hub').animate([0, -7, 7, -4, 0].map(x => ({ translate: `${x}px 0` })), { duration: 260 });
        }
        if (game.over) finish(out === 'won');
      }
      if (!over) { paint(); requestAnimationFrame(tick); }
    };

    // ---- steering ----
    const touch = e => { const b = stage.getBoundingClientRect(); finger = { x: (e.clientX - b.left) / view.s, y: (e.clientY - b.top) / view.s }; };
    ground.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; ground.setPointerCapture(e.pointerId); touch(e); e.preventDefault(); });
    ground.addEventListener('pointermove', e => { if (finger) touch(e); });
    for (const end of ['pointerup', 'pointercancel']) ground.addEventListener(end, () => { finger = null; });
    const key = e => {
      const to = WAYS[e.key];
      if (e.key === 'Escape' && e.type === 'keydown') { e.preventDefault(); e.stopPropagation(); finish(false); }
      if (!to) return;
      e.preventDefault();
      if (e.type === 'keydown') held.add(to); else held.delete(to);
    };
    addEventListener('keydown', key, true);
    addEventListener('keyup', key, true);
    const sway = e => {
      if (e.beta === null) return;
      const now = lean(e, screen.orientation?.angle ?? window.orientation ?? 0);
      level ??= now;                                        // however you hold it to begin with is level
      tilt = now.map((n, i) => ((n - level[i] + 540) % 360) - 180);
    };
    const lay = on => {
      prefs.tilt = on;
      savePrefs();
      level = tilt = null;
      (on ? addEventListener : removeEventListener)('deviceorientation', sway);
      $('.tilt')?.setAttribute('aria-pressed', on);
    };
    $('.tilt')?.addEventListener('click', async () => {
      if ($('.tilt').getAttribute('aria-pressed') === 'true') return lay(false);
      if (!allowed) allowed = await (DeviceOrientationEvent.requestPermission?.().catch(() => 'denied') ?? 'granted') === 'granted';
      if (allowed) lay(true); else toast('Your phone won’t say which way it leans. Use a finger instead.', { ms: 2600 });
    });
    if (allowed && prefs.tilt) lay(true);
    $('.giveup').addEventListener('click', () => finish(false));
    const stop = whenFit(node, () => { scale = view.tall ? 21 : 26; if (!over) paint(); });
    requestAnimationFrame(tick);
  });
}
