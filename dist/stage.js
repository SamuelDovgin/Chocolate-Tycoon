// The stage: one box that always fills the screen. Everything inside is laid out in stage pixels
// (390 wide when the screen is tall, 480 to 600 high when it is wide) and scaled as a whole.

import { copper } from './edition.js';

const game = document.getElementById('game');
export const stage = document.getElementById('stage');
export const view = { w: 390, h: 760, s: 1, tall: true };
const watchers = new Set();
const clamp = (lo, x, hi) => Math.max(lo, Math.min(hi, x));

export function fit() {
  const css = getComputedStyle(game);
  const vw = game.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  const vh = game.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
  if (vw < 50 || vh < 50) return;
  view.tall = vh > vw * 1.05;
  // The pages of the endless game are longer, so on a tablet held upright it shows things a little smaller.
  if (view.tall) { view.s = Math.min(vw / 390, vh / (copper && vw > 600 ? 700 : 590)); view.w = Math.min(560, vw / view.s); view.h = Math.min(900, vh / view.s); }
  else { view.s = Math.min(vh < 600 ? Math.min(1, vh / 480) : vh / 600, vw / 860); view.w = Math.min(1300, vw / view.s); view.h = Math.min(820, vh / view.s); }
  Object.assign(stage.style, {
    width: `${view.w}px`, height: `${view.h}px`,
    transform: `translate(${parseFloat(css.paddingLeft) + (vw - view.w * view.s) / 2}px, ${parseFloat(css.paddingTop) + (vh - view.h * view.s) / 2}px) scale(${view.s})`,
  });
  stage.style.setProperty('--tall', `${view.h}px`);
  stage.dataset.shape = view.tall ? 'tall' : 'wide';
  for (const f of watchers) f(view);
}
new ResizeObserver(fit).observe(game);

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
  return t.content.firstElementChild;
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
