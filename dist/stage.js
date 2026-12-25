// The stage: one box as large as the screen allows. Everything inside is laid out in stage pixels
// (390 wide when the screen is tall, 480 to 600 high when it is wide) and scaled as a whole.
// A phone on its side has too little height for the wide layout: that is the short stage, 360 high,
// with its own compact arrangement of every screen (village/short.css).
// Buttons and words keep to the stage. It leaves out what a phone's camera, round corners and home bar
// may cover (#game's padding in style.css), but the scenes go on behind those, to the edges of the window:
// --bt, --br, --bb and --bl say how far that is at the top, right, bottom and left, in stage pixels.

import { copper } from './edition.js';

const game = document.getElementById('game');

/** Opened from the Home Screen as an app of its own, with none of the browser's bars around it. */
export const inApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
// An iPhone lays such an app out lower than its screen when it is opened sideways: it leaves out the height
// of a status bar that is not there. A page that is itself as tall as the screen (html.app in style.css) is
// given all of it.
const root = document.documentElement;
root.classList.toggle('app', inApp());
export const stage = document.getElementById('stage');
export const view = { w: 390, h: 760, s: 1, tall: true, short: false };
const watchers = new Set();
const clamp = (lo, x, hi) => Math.max(lo, Math.min(hi, x));

let was = '';
export function fit() {
  const css = getComputedStyle(game), W = game.clientWidth, H = game.clientHeight;
  const [top, right, bottom, left] = ['Top', 'Right', 'Bottom', 'Left'].map(side => parseFloat(css[`padding${side}`]) || 0);
  const vw = W - left - right, vh = H - top - bottom;
  if (vw < 50 || vh < 50) return;
  const now = [W, H, top, right, bottom, left].join();   // several events can report one change
  if (now === was) return;
  was = now;
  view.tall = vh > vw * 1.05;
  view.short = !view.tall && vh < 470 && vw >= vh * 1.5;
  // The pages of the endless game are longer, so on a tablet held upright it shows things a little smaller.
  if (view.tall) { view.s = Math.min(vw / 390, vh / (copper && vw > 600 ? 700 : 590)); view.w = Math.min(560, vw / view.s); view.h = Math.min(900, vh / view.s); }
  else if (view.short) { view.s = Math.min(vh / 360, vw / 640); view.w = Math.min(1100, vw / view.s); view.h = vh / view.s; }
  else { view.s = Math.min(vh < 600 ? Math.min(1, vh / 480) : vh / 600, vw / 860); view.w = Math.min(1300, vw / view.s); view.h = Math.min(820, vh / view.s); }
  const wide = view.w * view.s, high = view.h * view.s, x = left + (vw - wide) / 2, y = top + (vh - high) / 2;
  Object.assign(stage.style, { width: `${view.w}px`, height: `${view.h}px`, transform: `translate(${x}px, ${y}px) scale(${view.s})` });
  // Whole pixels and one to spare, so that no hairline of the page behind shows at an edge.
  const beyond = { '--bt': y, '--br': W - x - wide, '--bb': H - y - high, '--bl': x };
  for (const [side, gap] of Object.entries(beyond)) stage.style.setProperty(side, `${gap > 0.5 ? Math.ceil(gap / view.s) + 1 : 0}px`);
  stage.style.setProperty('--tall', `${view.h}px`);
  stage.style.setProperty('--wide', `${view.w}px`);
  stage.dataset.shape = view.tall ? 'tall' : 'wide';
  stage.toggleAttribute('data-short', view.short);
  for (const f of watchers) f(view);
}
new ResizeObserver(fit).observe(game);
// Phones are not always prompt about telling the observer: turning the phone, or a browser bar
// sliding away, may only show up as one of these.
let settling = 0;
const settle = () => { clearTimeout(settling); settling = setTimeout(shown, 900); };
// A phone may take two quick taps for its own double tap and zoom the page in. The page asks never to be zoomed (the
// viewport line in index.html), and an app on the Home Screen keeps to that. A tab in a browser need not. Inside the
// game the fingers are the game's, so nothing there would lead back out: while the page is zoomed they are the
// browser's again (html.zoomed in style.css), and a pinch or a double tap undoes it. How far it is zoomed is read
// from the widths, because the scale an iPhone reports is often an old one.
const zoom = () => root.clientWidth / (window.visualViewport?.width || root.clientWidth);
function zoomed() {
  const is = zoom() > 1.02;
  if (is === root.classList.contains('zoomed')) return is;
  root.classList.toggle('zoomed', is);
  if (!is) settle();
  return is;
}
// Should the window still show less than the tall page, the foot of the game would be out of sight and out of
// reach: then the page goes back to the size the window reports. A zoomed window shows less of everything, and says
// nothing about that.
function shown() {
  if (zoomed() || !root.classList.contains('app') || document.activeElement instanceof HTMLInputElement) return;
  if (window.innerHeight < game.clientHeight - 1) { root.classList.remove('app'); fit(); }
}
addEventListener('resize', () => { fit(); settle(); });
addEventListener('orientationchange', () => { setTimeout(fit, 300); settle(); });
window.visualViewport?.addEventListener('resize', () => { fit(); zoomed(); });
fit();
zoomed();
settle();

/** Calls f now and whenever the stage changes size, for as long as `node` is on the page. */
export function whenFit(node, f) {
  const run = () => node.isConnected || !node.dataset.shown ? f(view) : watchers.delete(run);
  watchers.add(run);
  f(view);
  return () => watchers.delete(run);
}

export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  // A template keeps its content in a document of its own, whose clock stands still: an animation started
  // there would hold its first frame for good. So the new piece moves to this document at once.
  return document.adoptNode(t.content.firstElementChild);
}
export const esc = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const num = n => Math.round(n).toLocaleString('en');
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** An element's box in stage pixels. */
export function box(el) {
  const a = el.getBoundingClientRect(), b = stage.getBoundingClientRect();
  const x = (a.left - b.left) / view.s, y = (a.top - b.top) / view.s, w = a.width / view.s, hh = a.height / view.s;
  return { x, y, w, h: hh, cx: x + w / 2, cy: y + hh / 2 };
}

let current = null;
/** Swaps the whole screen. A screen that was left can be shown again. */
export function show(node) {
  const old = current === node ? null : current;
  current = node;
  node.dataset.shown = '1';
  node.classList.remove('exit');
  node.classList.add('enter');
  stage.append(node);
  document.querySelector('.boot')?.remove();
  setTimeout(() => node.classList.remove('enter'), 400);
  if (old) { old.classList.add('exit'); setTimeout(() => { if (old !== current) old.remove(); }, calm() ? 0 : 260); }
  return node;
}

export function say(text) { document.getElementById('live').textContent = text; }

/** A short note at the top of the stage. */
export function toast(text, { ms = 3200, cls = '' } = {}) {
  stage.querySelectorAll('.toast').forEach(t => t.remove());
  const t = h(`<div class="toast ${cls}"><p>${esc(text)}</p></div>`);
  stage.append(t);
  say(text);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 250); }, ms);
}

/**
 * A panel over the screen. draw() returns its inner HTML; acts maps data-do names to functions,
 * called with the part after the colon. After each one the panel is drawn again.
 */
export function sheet({ cls = '', draw, acts = {}, close = true, label = '' }) {
  return new Promise(resolve => {
    const node = h(`<div class="veil"><section class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${esc(label)}" tabindex="-1"></section></div>`);
    const inner = node.firstElementChild, before = document.activeElement;
    const paint = () => { const y = inner.querySelector('.rows')?.scrollTop ?? 0; inner.innerHTML = draw(); const rows = inner.querySelector('.rows'); if (rows) rows.scrollTop = y; };
    const done = value => {
      removeEventListener('keydown', key, true);
      node.classList.add('out');
      setTimeout(() => node.remove(), calm() ? 0 : 200);
      before?.focus?.({ preventScroll: true });
      resolve(value);
    };
    const key = e => {
      if ([...stage.querySelectorAll('.veil:not(.out)')].at(-1) !== node) return;
      if (e.key === 'Escape' && close) { e.preventDefault(); e.stopPropagation(); done(); }
    };
    node.addEventListener('click', async e => {
      const b = e.target.closest('[data-do]');
      if (!b) { if (close && e.target === node) done(); return; }
      if (b.disabled || b.getAttribute('aria-disabled') === 'true') return;
      const [name, ...rest] = b.dataset.do.split(':');
      if (name === 'close') return done(rest[0]);
      const back = b.dataset.do;
      const result = await acts[name]?.(rest.join(':'), { done, paint, button: b });
      if (result !== 'stay' && node.isConnected && !node.classList.contains('out')) {
        paint();
        inner.querySelector(`[data-do="${CSS.escape(back)}"]`)?.focus({ preventScroll: true });
      }
    });
    addEventListener('keydown', key, true);
    paint();
    stage.append(node);
    inner.focus({ preventScroll: true });
  });
}
