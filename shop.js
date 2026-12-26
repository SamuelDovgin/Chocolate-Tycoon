import { copper } from './edition.js';

// The shop screen: shows a ShopDay, turns taps and keys into its actions, and plays what happens.

import { ShopDay, TYPES, KINDS, RULES, stepTime } from './engine.js';
import { ITEMS, TYPE_NAME, FILLINGS, INGREDIENTS } from './data.js';
import * as C from './career.js';
import { dateOf, stamp } from './copper/calendar.js';
import { person, look, LivePip, block, choc, icon, CRUMBS } from './art.js';
import { h, show, view, stage, box, whenFit, toast, num, calm } from './stage.js';
import { sound, music } from './audio.js';
import { teach } from './tutorial.js';

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const KEYS = { KeyQ: 0, KeyW: 1, KeyE: 2, KeyA: 3, KeyS: 4, KeyD: 5, KeyZ: 6, KeyX: 7, KeyC: 8, Numpad7: 0, Numpad8: 1, Numpad9: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5, Numpad1: 6, Numpad2: 7, Numpad3: 8 };
const cap = k => `<kbd>${k}</kbd>`;
const SHORT = { bench: 98 };   // height of the pips' bench on a phone held sideways: see style.css
const wait = ms => new Promise(r => setTimeout(r, ms));

/** Colour of a mix, from cream to near black. */
function liquid(share) {
  const stops = [[0, 255, 241, 214], [0.35, 228, 184, 128], [0.5, 184, 112, 62], [0.65, 122, 64, 36], [1, 62, 26, 22]];
  const i = Math.max(1, stops.findIndex(s => s[0] >= share)), [a, b] = [stops[i - 1], stops[i]], k = (share - a[0]) / (b[0] - a[0]);
  return `rgb(${[1, 2, 3].map(n => Math.round(a[n] + (b[n] - a[n]) * k)).join(' ')})`;
}
/** What is in a kettle, or in a pip that was fed from it. */
const mixture = ({ golden, gold = golden, share }) => gold ? '#ffc62e' : liquid(share);

// Everything inside the glass uses the painted bottle's 887 × 1774 coordinates.
// The cap and base stay dry. Keep a separate clip for each kettle in twin mode.
const bottle = new URL('./village/bottle.webp', import.meta.url).href;
const chamber = 'M230 328Q444 301 658 328Q735 344 735 452V1570Q735 1668 655 1678Q444 1690 232 1678Q152 1668 152 1570V452Q152 344 230 328Z';
const surface = 'M-500 0q75-34 150 0t150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0 150 0';
const jar = i => `<svg viewBox="94 0 700 1774" preserveAspectRatio="none" class="jar" aria-hidden="true">
  <defs>
    <clipPath id="glass-${i}"><path d="${chamber}"/></clipPath>
    <linearGradient id="glaze-${i}">
      <stop stop-color="#51210a" stop-opacity=".33"/><stop offset=".13" stop-color="#ffe1ae" stop-opacity=".22"/>
      <stop offset=".49" stop-color="#ffebcf" stop-opacity=".03"/><stop offset=".88" stop-color="#56210c" stop-opacity=".24"/>
      <stop offset="1" stop-color="#ffdb93" stop-opacity=".26"/>
    </linearGradient>
  </defs>
  <image href="${bottle}" width="887" height="1774"/>
  <g clip-path="url(#glass-${i})">
    <g class="liquid">
      <g class="wave">
        <path d="${surface}v1450H-500Z" fill="currentColor" stroke="#662a11" stroke-width="12" stroke-opacity=".55"/>
        <path d="${surface}" fill="none" stroke="#fff0bd" stroke-width="19" stroke-opacity=".54" transform="translate(0 13)"/>
      </g>
    </g>
    <g class="reflections">
      <path d="${chamber}" fill="url(#glaze-${i})"/>
      <path d="M197 444Q183 738 193 1328M194 1392v70M700 495v320" fill="none" stroke="#fff" stroke-width="28" stroke-linecap="round" opacity=".5"/>
      <path d="M219 1628Q444 1660 667 1628" fill="none" stroke="#fff4da" stroke-width="18" opacity=".38"/>
    </g>
  </g>
  <path d="M634 665h82M654 832h62M617 1000h99M654 1168h62M634 1335h82" fill="none" stroke="#773621" stroke-width="20" stroke-linecap="round"/>
  <path d="M634 655h82M654 822h62M617 990h99M654 1158h62M634 1325h82" fill="none" stroke="#ffe8ae" stroke-width="10" stroke-linecap="round"/>
</svg>`;

const layout = (goal, keys, day) => `<section class="screen shop${keys ? ' keys' : ''}">
<header class="hud">${copper ? `<b class="today">${dateOf(day).date} <span>${dateOf(day).name}</span></b>` : ''}<div class="track" role="img" aria-label="Time of day"><i class="past"></i><span class="mark">${icon('crowd')}</span><b class="orb">${icon('sun')}</b></div>
<div class="till">${icon('coin')}<b class="sum">0</b>${copper ? `<small class="quota">/ ${num(goal)}</small>` : ''}<span class="goal" title="Target ${num(goal)}"><i></i><em>0%</em></span></div>
<div class="hearts" role="img"></div><button class="round pausebtn" aria-label="Pause">${icon('pause')}</button></header>
<div class="view"><div class="street"></div><div class="skies"><i></i><i></i></div>
<div class="slots">${[0, 1, 2].map(i => `<button class="slot" data-i="${i}" aria-label="Counter place ${i + 1}, empty"><span class="bubble"><span class="want"></span><i class="bar"><b></b></i><span class="gift"></span></span><span class="who"></span><span class="pile">${icon('coin')}${icon('coin')}${icon('coin')}<b></b></span><span class="verdict"></span>${cap('UIO'[i])}</button>`).join('')}</div>
</div>
<div class="case">${TYPES.map((t, i) => `<button class="tray ${t}" data-type="${t}" aria-label="${TYPE_NAME[t]} chocolates"><span class="plate"></span><b class="name">${TYPE_NAME[t]}</b>${cap('JKL'[i])}</button>`).join('')}</div>
<div class="machine">${copper ? '<div class="beacon" aria-hidden="true"><i></i></div><div class="pipe"></div>' : ''}<div class="grid">${Array.from({ length: 9 }, (_, i) => `<button class="cell" data-i="${i}" aria-label="Mould ${i + 1}"><span class="star">${icon('star')}</span>${KINDS.map(k => `<span class="b ${k}">${block(k)}</span>`).join('')}${cap('QWEASDZXC'[i])}</button>`).join('')}</div>
<div class="side"><div class="tanks"></div><div class="dial" role="img" aria-label="Mix"><i class="white"></i><i class="milk"></i><i class="dark"></i>${Object.values(RULES.golden).map(share => `<em style="left:${share * 100}%"></em>`).join('')}<b></b></div><div class="items"></div></div></div>
<div class="bench">${[0, 1, 2].map(i => `<button class="seat" data-i="${i}"><span class="say"></span><span class="body"></span><span class="spout"></span><i class="prog"><b></b></i>${cap(i + 1)}</button>`).join('')}</div>
<div class="fx" aria-hidden="true"></div></section>`;

/** Plays one day. Resolves with the finished ShopDay, or null if the player leaves. */
export function playDay(state, { tutorial = false, reminders = {}, pause }) {
  return new Promise(resolve => new ShopView(state, { tutorial, reminders, pause, resolve }));
}

class ShopView {
  constructor(state, opts) {
    this.s = state;
    this.o = opts;
    this.cfg = C.dayConfig(state);
    this.goal = C.target(state.level);
    this.team = state.team.map(id => state.pips.find(p => p.id === id));
    this.root = h(layout(this.goal, matchMedia('(hover: hover) and (pointer: fine)').matches, state.day));
    const $ = q => this.root.querySelector(q), $$ = q => [...this.root.querySelectorAll(q)];
    this.e = { hud: $('.hud'), past: $('.past'), orb: $('.orb'), sum: $('.sum'), goal: $('.goal i'), pct: $('.goal em'), hearts: $('.hearts'), view: $('.view'), skies: $$('.skies i'),
      slots: $$('.slot'), trays: Object.fromEntries($$('.tray').map(t => [t.dataset.type, t])), cells: $$('.cell'), tanks: $('.tanks'), dial: $('.dial'), needle: $('.dial b'), items: $('.items'), seats: $$('.seat'), fx: $('.fx'), grid: $('.grid'), machine: $('.machine'), bench: $('.bench'), case: $('.case') };
    // Only Classic marks its golden mixes on the bar. Such a mix is far too exact for a line that can be seen: a marker on it proves nothing.
    this.e.dial.classList.toggle('golden', !copper && state.day >= 3);
    if (copper) this.root.append(this.e.items);
    this.look = { design: state.design, own: copper ? C.mould(state, state.design).art : state.own?.cells };
    this.fill = this.cfg.filling ? FILLINGS[state.filling].color : null;
    this.paused = true;
    this.over = false;
    this.start(opts.tutorial ? this.practiceDay() : new ShopDay(this.cfg));
    this.bind();
    show(this.root);
    whenFit(this.root, () => this.fit());
    music('day');
    this.last = performance.now();
    requestAnimationFrame(this.frame);
    if (opts.tutorial) teach(this); else this.opening();
  }

  // ---- setting up --------------------------------------------------------------------------

  practiceDay() {
    return new ShopDay({ ...this.cfg, customers: 0, length: 1e7, rushStart: 1e7, coinLife: 1e5, stars: 0, items: 0, gifts: 0, startItems: [], pips: copper ? this.cfg.pips : [{ speed: 7 }, { speed: 7 }, { speed: 7 }], shelf: undefined });
  }

  /** Points the screen at a day and draws all of it. */
  start(day) {
    this.d = day;
    this.practice = day.cfg.length > 1e6;
    this.e.fx.innerHTML = '';
    this.shown = { sales: day.sales, slots: [], seats: [], tank: '' };
    // The lesson hands its pips on to the first day just as they are, often with their mouths full.
    this.batch = day.pips.map(p => p.state === 'idle' ? {} : this.fed(p));
    this.still = calm();
    this.e.tanks.innerHTML = day.tanks.map((_, i) => `<div class="tank" data-i="${i}" ${day.tanks.length > 1 ? 'role="button" tabindex="0"' : 'role="img"'}>${jar(i)}<span class="label"></span><span class="count"><b></b></span></div>`).join('')
      + (day.cfg.drain ? `<button class="round drain" aria-label="Empty the kettle">${icon('drain')}${cap('R')}</button>` : '');
    this.e.tanks.classList.toggle('two', day.tanks.length > 1);
    this.e.cells.forEach(c => { c.className = 'cell'; });
    this.pips = this.e.seats.map((seat, i) => new LivePip(seat, this.team[i]?.hue ?? 'honey'));
    for (const [i, seat] of this.e.seats.entries()) {
      seat.querySelector('.mould-badge')?.remove();
      if (copper && new Set(this.s.trio).size > 1) seat.append(h(`<span class="mould-badge">${this.choc('milk', day.pips[i])}</span>`));
    }
    for (const s of this.e.slots) s.className = 'slot';
    this.money(true); this.drawHearts(); this.drawTank(); this.drawItems();
    for (const t of TYPES) this.drawTray(t);
    this.paint(true);
  }

  fit() {
    const { w, h: hh, tall, short } = view;
    if (copper) {
      // The copper machine fills whatever box it is given: only the boxes are measured here.
      const col = tall ? w : short ? clamp(w * 0.47, 340, 420) : clamp(w * 0.48, 405, 565);
      this.size({ col, side: col * 0.214, machine: Math.min(hh * 0.401, col * 0.73) });
      return;
    }
    let col, side, cell;
    if (short) {
      // A phone on its side: the counter and the trays take the left, the machine has the whole height
      // on the right, and the pips sit on a bench under it.
      side = clamp(w * 0.13, 92, 124);
      cell = Math.floor(Math.min((hh - SHORT.bench - 28) / 3, (w - 300 - side - 44) / 3));
      col = Math.max(cell * 3 + side + 44, Math.min(Math.round(w * 0.46), w - 300));
    } else {
      col = tall ? w : clamp(w * 0.47, 430, 560);
      side = tall ? clamp(w * 0.29, 108, 150) : clamp(col * 0.27, 116, 152);
      const room = tall ? (hh * 0.385 - 28) / 3 : (hh - 54 - 138 - 40) / 3;
      cell = Math.floor(Math.min(tall ? 96 : 110, (col - side - 48) / 3, room));
    }
    this.size({ cell, side, col });
  }
  size(px) { for (const k in px) this.root.style.setProperty(`--${k}`, `${Math.round(px[k])}px`); }

  async opening() {
    const sign = h(`<div class="banner">${icon('sun')}<b>${copper ? stamp(this.s.day) : `Day ${this.s.day}`}</b><span>Target ${num(this.goal)}</span></div>`);
    this.root.append(sign);
    sound('open');
    await wait(calm() ? 700 : 1300);
    sign.classList.add('out');
    setTimeout(() => sign.remove(), 300);
    this.paused = false;
  }

  // ---- input -------------------------------------------------------------------------------

  bind() {
    // pointerdown, because a block may be gone before a click would arrive. A click without a
    // pointer (keyboard or screen reader) does the same.
    const press = (sel, act) => {
      this.root.addEventListener('pointerdown', e => { const t = e.target.closest(sel); if (t && (e.button ?? 0) === 0) { t.dataset.by = 'pointer'; act(t, e); } });
      this.root.addEventListener('click', e => { const t = e.target.closest(sel); if (!t) return; if (t.dataset.by) delete t.dataset.by; else if (e.detail === 0) act(t, e); });
    };
    const live = f => (...a) => { if (!this.paused && !this.over) { f(...a); this.flush(); } };
    press('.cell', live(t => this.d.tap(+t.dataset.i)));
    press('.seat', live(t => this.d.feed(+t.dataset.i)));
    press('.slot', live(t => this.d.touch(+t.dataset.i)));
    press('.tray', live((t, e) => this.serve(t.dataset.type, this.nearest(t, e))));
    press('.item', live(t => this.d.useItem(+t.dataset.i)));
    press('.drain', live(() => this.d.pour()));
    press('.tank', live(t => { if (+t.dataset.i !== this.d.active) this.d.swap(); }));
    this.root.querySelector('.pausebtn').addEventListener('click', () => this.stop());
    this.root.addEventListener('contextmenu', e => e.preventDefault());
    this.key = e => {
      if (e.metaKey || e.ctrlKey || e.altKey || stage.querySelector('.veil')) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); return this.stop(); }
      if (e.repeat || this.paused || this.over) return;
      const d = this.d, n = 'UIO'.indexOf(e.code.slice(3)), k = 'JKL'.indexOf(e.code.slice(3)), num = /^Digit([1-6])$/.exec(e.code)?.[1];
      if (e.code in KEYS) d.tap(KEYS[e.code]);
      else if (num <= 3) d.feed(num - 1);
      else if (num) d.useItem(num - 4);
      else if (e.code.length === 4 && n >= 0) d.touch(n);
      else if (e.code.length === 4 && k >= 0) { const pile = d.shelf[TYPES[k]], i = pile.findLastIndex(c => !!c.gold === e.shiftKey); this.serve(TYPES[k], i < 0 ? pile.length - 1 : i); }
      else if (e.code === 'KeyR') d.pour();
      else if (e.code === 'KeyT') d.swap();
      else return;
      e.preventDefault();
      this.flush();
    };
    this.hide = () => { if (document.hidden) this.stop(); };
    addEventListener('keydown', this.key);
    document.addEventListener('visibilitychange', this.hide);
  }

  serve(type, index) {
    if (this.d.shelf[type].length) this.d.serve(type, index);
    else { this.bump(this.e.trays[type]); sound('no'); }
  }

  /** Which chocolate of a tray is closest to the finger. */
  nearest(tray, e) {
    const n = this.d.shelf[tray.dataset.type].length;
    if (!n || !e.clientX) return n - 1;
    const b = tray.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    let best = n - 1, d2 = Infinity;
    for (let i = 0; i < n; i++) { const [px, py] = this.spot(i), q = (px - x) ** 2 + ((py - y) * 0.7) ** 2; if (q < d2) { d2 = q; best = i; } }
    return best;
  }
  spot(i) {                                // place of chocolate i in its tray, as shares of the tray
    const per = Math.ceil(this.d.cfg.shelfSize / 2);
    return [0.5 + ((i % per) - (per - 1) / 2) * [0.285, 0.225, 0.186][per - 3], i < per ? 0.62 : 0.3];
  }

  async stop() {
    if (this.paused || this.over || !this.o.pause) return;
    this.paused = true;
    this.root.classList.add('paused');
    if (await this.o.pause(this.d) === 'quit') { this.end(null); return; }
    this.root.classList.remove('paused');
    this.last = performance.now();
    this.paused = false;
  }

  end(result) {
    this.over = true;
    removeEventListener('keydown', this.key);
    document.removeEventListener('visibilitychange', this.hide);
    this.o.resolve(result);
  }

  // ---- the loop ----------------------------------------------------------------------------

  frame = now => {
    if (this.over) return;
    requestAnimationFrame(this.frame);
    const dt = Math.min(0.12, (now - this.last) / 1000);
    this.last = now;
    if (this.paused) return;
    this.d.step(dt);
    this.flush();
    this.paint();
  };

  flush() {
    for (const e of this.d.drain()) this.on[e.type]?.(e);
    if (this.d.tank.n + '|' + this.d.active !== this.shown.tank) this.drawTank();
  }

  rushMarker() {
    const at = this.practice ? RULES.rushAt : this.d.rushStart / this.d.length;
    this.root.querySelector('.mark').style.left = `${100 * (copper ? 1 - at : at)}%`;
  }

  paint(all) {
    const d = this.d, e = this.e, t = this.practice ? 0 : clamp(d.t / d.length);
    if (copper) {
      this.root.classList.toggle('waiting', d.slots.some(g => g && g.state !== 'react'));
      e.past.style.transform = `scaleX(${1 - t})`;
    } else {
      e.orb.style.left = `${t * 100}%`;
      e.past.style.transform = `scaleX(${t})`;
    }
    if (all || d.t - (this.shown.sky ?? -1) > 0.25 || d.t < this.shown.sky) {
      this.shown.sky = d.t;
      const at = d.t / d.rushStart;
      e.skies[0].style.opacity = this.practice ? 0 : clamp((at - 0.5) / 0.4) * (1 - clamp((at - 0.94) / 0.12));
      e.skies[1].style.opacity = this.practice ? 0 : clamp((at - 0.94) / 0.12);
      if (all) this.rushMarker();
    }
    for (const [i, g] of d.slots.entries()) {
      const el = e.slots[i];
      if (g?.state === 'wait') {
        const left = g.patience / g.max, bar = el.querySelector('.bar'), zone = left >= RULES.coolAt ? 'cool' : left > 0.25 ? 'good' : 'low';
        bar.firstChild.style.transform = `scaleX(${left})`;
        if (bar.dataset.zone !== zone) { bar.dataset.zone = zone; el.classList.toggle('worried', zone === 'low'); }
      }
      if (g?.state === 'coins') el.classList.toggle('blink', g.t > RULES.coinBlink * d.cfg.coinLife);
      if (this.shown.sel !== d.selected || all) el.classList.toggle('chosen', d.selected === i);
    }
    this.shown.sel = d.selected;
    for (const [i, p] of d.pips.entries()) {
      const seat = e.seats[i], why = p.state === 'idle' ? d.refusal(i) : null;
      const mood = p.state === 'idle' ? (why === 'full' ? 'full' : why ? 'idle' : 'hungry') : { swallow: 'chew', cook: 'cook', rest: 'rest' }[p.state];
      if (this.shown.seats[i] !== mood || all) {
        this.shown.seats[i] = mood;
        seat.className = `seat ${mood}`;
        const text = { hungry: 'Feed me!', idle: 'Needs 3', full: 'Tray full', chew: '', cook: '', rest: '' }[mood];
        seat.querySelector('.say').textContent = text;
        seat.setAttribute('aria-label', `${this.team[i]?.name ?? 'Pip'}: ${text || { chew: 'eating', cook: 'cooking', rest: 'nearly done' }[mood]}`);
      }
      this.act(i);
      if (p.state !== 'idle') seat.querySelector('.prog b').style.transform = `scaleX(${(p.state === 'swallow' ? 0 : p.state === 'cook' ? 0.05 + 0.35 * p.progress : 0.4 + 0.6 * p.progress)})`;
    }
    if (d.hat > 0 !== !!this.shown.hat) { this.shown.hat = d.hat > 0; this.root.classList.toggle('party', d.hat > 0); }
  }

  /** Moves pip i along in what it is doing. */
  act(i) {
    const p = this.d.pips[i], t = this.d.t + i * 1.3, still = this.still;
    this.pips[i].show(p.state === 'idle' ? look(this.shown.seats[i], { t, still }) : look(p.state, { k: p.progress, seconds: stepTime(p.state, p.speed), t, still }), this.batch[i]);
  }
  /** What pip p was fed: a mix in the colour of the kettle, which becomes the chocolate on its head. */
  fed(p) { return { colour: mixture(p), gold: p.gold, treat: this.choc(p.type, this.made(p)) }; }
  /** The chocolate that pip p is making, as it will lie in the tray. */
  made(p) { return { gold: p.gold, add: p.add, bare: p.bare, ...(p.recipe && { recipe: p.recipe, filling: p.color }) }; }

  // ---- drawing the parts -------------------------------------------------------------------

  money(all) {
    const { sales } = this.d, percent = Math.floor(100 * sales / this.goal);
    this.e.sum.textContent = num(sales);
    this.e.goal.style.transform = `scaleX(${clamp(percent / 100)})`;
    this.e.pct.textContent = `${percent}%`;
    this.e.hud.classList.toggle('made', percent >= 100);
    if (!all) { this.bump(this.e.sum); if (percent >= 100 && this.shown.sales < this.goal && !this.practice) { toast('Target reached!', { ms: 1600, cls: 'gold' }); sound('level'); } }
    this.shown.sales = sales;
  }

  drawHearts() {
    this.e.hearts.innerHTML = Array.from({ length: RULES.hearts }, (_, i) => `<i class="${i < this.d.hearts ? '' : 'gone'}">${icon('heart')}</i>`).join('');
    this.e.hearts.setAttribute('aria-label', `${this.d.hearts} hearts left`);
  }

  drawTank() {
    const d = this.d;
    this.shown.tank = d.tank.n + '|' + d.active;
    for (const [i, t] of d.tanks.entries()) {
      const el = this.e.tanks.children[i], liq = el.querySelector('.liquid');
      liq.style.transform = `translateY(${t.n ? 1680 - 1340 * t.n / t.size : 1730}px)`;
      liq.style.color = mixture(t);
      el.className = `tank ${i === d.active ? 'active' : ''} ${t.golden ? 'golden' : ''} ${t.type ?? 'none'} ${t.full ? 'full' : ''}`;
      const label = t.golden ? 'Golden' : t.type ? TYPE_NAME[t.type] : 'Empty';
      el.querySelector('.label').textContent = label;
      const num = el.querySelector('.count b'), was = num.textContent;
      num.textContent = t.full ? 'Full' : t.n;
      if (t.full ? was !== 'Full' : t.n > Number(was)) this.bump(num, 1.3);
      if (d.tanks.length > 1) el.setAttribute('aria-pressed', i === d.active);
      el.setAttribute('aria-label', `Kettle ${i + 1}: ${label}, ${t.n} of ${t.size} blocks`);
    }
    this.e.needle.style.left = `${d.tank.n ? d.tank.share * 100 : 50}%`;
    this.e.dial.classList.toggle('on', d.tank.n > 0);
  }

  /** The kettle takes a block: the label hops when the type has changed. The digits hopped as they changed. */
  plop() {
    const el = this.e.tanks.children[this.d.active];
    if (!el) return;
    const type = this.d.tank.golden ? 'golden' : this.d.tank.type;
    if (type && this.shown.type && type !== this.shown.type) { el.classList.remove('turned'); void el.offsetWidth; el.classList.add('turned'); }
    this.shown.type = type;
  }

  /** Chocolates from `coming` on are still on their way there. */
  drawTray(type, coming = Infinity) {
    this.e.trays[type].querySelector('.plate').innerHTML = this.d.shelf[type].map((c, i) => {
      const [x, y] = this.spot(i);
      return `<i class="c${i >= coming ? ' coming' : ''}${c.gold ? ' gold' : ''}" style="left:${x * 100}%;top:${y * 100}%">${this.choc(type, c)}</i>`;
    }).join('');
    this.e.trays[type].classList.toggle('packed', this.d.shelf[type].length >= this.d.cfg.shelfSize);
    this.e.trays[type].classList.toggle('many', this.d.cfg.shelfSize > 6);
    this.e.trays[type].classList.toggle('lots', this.d.cfg.shelfSize > 8);
    this.e.trays[type].setAttribute('aria-label', `${TYPE_NAME[type]}: ${this.d.shelf[type].length}`);
  }
  choc(type, c = {}) {
    const look = c.recipe ?? this.look;
    const own = c.bare ? { ...look.own, syrup: null, topping: null } : look.own;            // the jar was empty
    return choc(look.design, type, { gold: c.gold, own, filling: c.recipe ? c.filling : c.add ? this.fill : null });
  }

  drawItems(fresh) {
    this.e.items.innerHTML = this.d.items.slice(0, 3).map((k, i) => `<button class="item${fresh && i === this.d.items.length - 1 ? ' fresh' : ''}" data-i="${i}" aria-label="${ITEMS[k].name}: ${ITEMS[k].text}">${icon(k)}${cap(i + 4)}</button>`).join('');
  }

  // ---- little shows ------------------------------------------------------------------------

  // Both use their own property, so a `transform` that holds an element in its place is left alone.
  bump(el, by = 1.14) { if (el && !calm()) el.animate([{ scale: '1' }, { scale: `${by}` }, { scale: '1' }], { duration: 220 }); }
  shake(el) { if (el && !calm()) el.animate([0, -5, 5, -3, 3, 0].map(x => ({ translate: `${x}px 0` })), { duration: 280 }); }

  /** Sends a small picture along an arc from one point to another. */
  fly(html, a, b, { ms = 300, size = 30, arc = 40, from = 1, to = 1, then } = {}) {
    if (calm()) { then?.(); return; }
    const el = h(`<span class="flyer" style="width:${size}px;height:${size}px">${html}</span>`), at = (x, y, s) => `translate(${x - size / 2}px, ${y - size / 2}px) scale(${s})`;
    this.e.fx.append(el);
    const steps = Array.from({ length: 9 }, (_, i) => { const k = i / 8; return { transform: at(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - arc * 4 * k * (1 - k), from + (to - from) * k) }; });
    const run = el.animate(steps, { duration: ms, easing: 'ease-in', fill: 'forwards' });
    run.onfinish = run.oncancel = () => { el.remove(); then?.(); };
  }
  float(text, x, y, cls = '') {
    const el = h(`<b class="float ${cls}" style="left:${x}px;top:${y}px">${text}</b>`);
    this.e.fx.append(el);
    setTimeout(() => el.remove(), 1100);
  }
  /** A tapped block cracks open: a ring, then crumbs in its own colours, wider than the mould. */
  burst(a, kind) {
    if (calm()) return;
    const [face, edge, light] = CRUMBS[kind], fx = this.e.fx, turn = Math.random() * 6.283, at = `left:${a.cx}px;top:${a.cy}px`, mid = 'translate(-50%,-50%)';
    const ring = h(`<i class="ring" style="${at};width:${a.w}px;height:${a.w}px;border-color:${light}"></i>`);
    fx.append(ring);
    ring.animate([{ transform: `${mid} scale(.7)`, opacity: 1, easing: 'cubic-bezier(.1,.7,.3,1)' }, { transform: `${mid} scale(1.28)`, opacity: 0.85, offset: 0.45 }, { transform: `${mid} scale(1.5)`, opacity: 0 }], { duration: 320 }).onfinish = () => ring.remove();
    for (let i = 0; i < 9; i++) {
      const angle = turn + i / 9 * 6.283, far = a.w * (0.7 + 0.4 * ((i * 7) % 5) / 4), size = Math.round(a.w * (0.17 + 0.1 * ((i * 3) % 4) / 3));
      const x = Math.cos(angle) * far, y = Math.sin(angle) * far, spin = (i % 2 ? 1 : -1) * (120 + 40 * (i % 3));
      const el = h(`<i class="crumb" style="${at};width:${size}px;height:${size}px;background:${[face, light, edge][i % 3]}"></i>`);
      fx.append(el);
      // Out fast, hang for a moment, then drop and fade: the crumbs are at full size for about half of it.
      el.animate([
        { transform: `${mid} scale(.6)`, opacity: 1, easing: 'cubic-bezier(.1,.7,.3,1)' },
        { transform: `translate(calc(-50% + ${x * 0.86}px), calc(-50% + ${y * 0.86}px)) rotate(${spin * 0.6}deg) scale(1)`, opacity: 1, offset: 0.5, easing: 'ease-in' },
        { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y + a.w * 0.22}px)) rotate(${spin}deg) scale(.4)`, opacity: 0 },
      ], { duration: 400 + 25 * (i % 3) }).onfinish = () => el.remove();
    }
  }
  /** How many taps have followed each other closely: each one sounds a step higher. */
  run() {
    const now = performance.now();
    this.streak = now - (this.tapped ?? 0) < 950 ? Math.min(5, (this.streak ?? 0) + 1) : 0;
    this.tapped = now;
    return this.streak;
  }
  sparkle(x, y, colour, n = 7) {
    if (calm()) return;
    for (let i = 0; i < n; i++) {
      const el = h(`<i class="spark" style="background:${colour};left:${x}px;top:${y}px"></i>`), a = i / n * 6.283 + Math.random(), r = 22 + Math.random() * 20;
      this.e.fx.append(el);
      el.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) scale(0)` }], { duration: 420, easing: 'ease-out' }).onfinish = () => el.remove();
    }
  }
  hint(key, text) {
    this.s.hints ??= {};
    if (this.practice || (this.s.hints[key] ?? 0) >= 1) return;
    this.s.hints[key] = 1;
    toast(text, { ms: 4200 });
  }
  trayPoint(type, i) { const b = box(this.e.trays[type]), [x, y] = this.spot(i); return { x: b.x + b.w * x, y: b.y + b.h * y }; }

  // ---- what each event looks like ----------------------------------------------------------

  on = {
    wave: () => { for (const [i, c] of this.d.cells.entries()) if (c.block) this.e.cells[i].className = `cell on ${c.block.kind}${c.star ? ' starry' : ''}`; },
    expire: ({ cell }) => { this.e.cells[cell].className = `cell${this.d.cells[cell].star ? ' starry' : ''}`; },
    tap: ({ cell, kind, gold }) => {
      const el = this.e.cells[cell], a = box(el), b = box(this.e.tanks.children[this.d.active]);
      el.className = `cell hit${this.d.cells[cell].star ? ' starry' : ''}`;
      this.burst(a, kind);
      this.fly(block(kind, true), { x: a.cx, y: a.cy }, { x: b.cx, y: b.y + 10 }, { ms: 230, size: a.w * 0.8, arc: 16, to: 0.3, then: () => this.plop() });
      sound(kind, this.run());
      if (gold) {
        this.drawTank();
        sound('golden');
        this.sparkle(b.cx, b.cy, '#ffd257', 12);
        this.hint('golden', 'A golden mix! Stop tapping and feed a pip.');
      }
    },
    tankfull: () => { this.shake(this.e.tanks); sound('full'); this.hint('tankfull', 'The kettle is full. Feed a pip to make room.'); },
    feed: ({ pip: i }) => {
      this.batch[i] = this.fed(this.d.pips[i]);
      sound('feed');
      this.drawTank();
    },
    refuse: ({ pip: i, why }) => {
      if (why === 'busy') return;
      this.shake(this.e.seats[i]);
      sound('no');
      if (why === 'full') this.hint('full', `The ${TYPE_NAME[this.d.tank.type]} tray is full. Sell some, or mix another type.`);
      if (why === 'empty') this.hint('empty', 'A pip needs three blocks in the kettle.');
    },
    drop: ({ pip: i, kind, gold, lost, n, place }) => {
      // It leaves from the pip's head, as large as it was there. If one helping made two, the second starts beside the first.
      const tray = this.e.trays[kind], { size, ...from } = this.pips[i].held(box(this.pips[i].body));
      from.x += (n - 1) * size * 0.6;
      if (lost) {
        const b = box(tray);
        this.fly(this.choc(kind, this.made(this.d.pips[i])), from, { x: b.cx, y: b.y - 10 }, { ms: 380, size: size * 1.05, arc: 40, to: 0.2 });
        this.float('No room', b.cx, b.y - 4, 'bad');
        sound('lost');
        return;
      }
      if (n === 1) this.drawTray(kind, place);
      const spot = () => tray.querySelector('.plate').children[place];
      this.fly(this.choc(kind, this.d.shelf[kind][place]), from, this.trayPoint(kind, place), { ms: 380, size: size * 1.05, arc: 50 * n, to: spot() ? box(spot()).w / size : 0.8, then: () => spot()?.classList.remove('coming') });
      sound(gold ? 'golddrop' : 'drop');
    },
    arrive: ({ slot, who, want }) => {
      const el = this.e.slots[slot], g = this.d.slots[slot], met = this.s.met;
      if (!g) return; // The shop may have closed in the same frame.
      met[who] = (met[who] ?? 0) + (this.practice ? 0 : 1);
      const tell = met[who] <= 2 || this.o.reminders?.tastes;
      const one = tell && g.taste ? this.choc(g.taste) : tell ? `<span class="any">${TYPES.map(t => this.choc(t)).join('')}</span>` : choc(this.look.design, 'milk', { own: this.look.own }).replace('class="choc"', 'class="choc plain"');
      el.className = `slot here ${g.taste && tell ? 'tells' : ''}`;
      el.querySelector('.who').innerHTML = person(who);
      el.querySelector('.want').innerHTML = copper && !(g.taste && tell) ? `<strong>${tell && C.picky(this.s) ? `Any ${want}!` : `${want}, please!`}</strong>` : Array.from({ length: want }, () => `<i>${one}</i>`).join('');
      el.querySelector('.gift').innerHTML = g.item ? icon(g.item) : '';
      el.setAttribute('aria-label', `${C.guest(who)?.name ?? who} wants ${want}${!tell ? '' : g.taste ? ` ${TYPE_NAME[g.taste].toLowerCase()}` : ' of any kind'}`);
      sound('arrive');
      if (want > 1) this.hint('two', 'An order for two: tap a chocolate twice.');
      if (g.item) this.hint('item', 'This customer brought something. Serve them and it’s yours.');
      if (g.taste && !this.s.hints?.taste) this.hint('taste', `${C.guest(who).name} wants ${TYPE_NAME[g.taste].toLowerCase()} chocolate, and only that.${this.o.reminders?.tastes ? '' : ' Remember it.'}`);
    },
    select: () => sound('select'),
    who: () => { for (const [i, g] of this.d.slots.entries()) if (g?.state === 'wait') this.shake(this.e.slots[i]); sound('no'); this.hint('who', copper ? 'Nobody is waiting yet. Your chocolates will keep in the tray.' : 'Tap a customer first, then a chocolate.'); },
    serve: ({ slot, kind, choc, index }) => {
      const b = box(this.e.slots[slot]), g = this.d.slots[slot];
      this.fly(this.choc(kind, choc), this.trayPoint(kind, index), { x: b.cx, y: b.y + b.h * 0.62 }, { ms: 240, size: 36, arc: 30, to: 0.8 });
      this.drawTray(kind);
      const order = this.e.slots[slot].querySelector('.want strong');
      if (order) order.textContent = `${g.want - g.got.length} left`;
      this.e.slots[slot].querySelectorAll('.want i')[g.got.length - 1]?.classList.add('done');
      sound('serve');
    },
    rate: ({ slot, rating, who, why }) => {
      const el = this.e.slots[slot], b = box(el);
      el.className = `slot here react ${rating === 'bad' ? 'cross' : 'happy'}`;
      el.querySelector('.verdict').textContent = { cool: 'Cool!', good: 'Good', bad: why === 'taste' ? 'Yuck!' : 'Too slow' }[rating];
      el.querySelector('.verdict').dataset.r = rating;
      if (rating === 'cool') this.sparkle(b.cx, b.y + b.h * 0.5, '#ffd257', 9);
      setTimeout(() => sound(rating), 110);
      if (rating === 'bad') this.shake(this.e.view);
      if (why === 'taste') this.hint('wrong', `${C.guest(who).name} doesn’t like that type. ${copper ? 'Pause and look under Customers to see who likes what.' : 'The guest book in the pause menu knows who likes what.'}`);
    },
    coins: ({ slot, coins }) => { const el = this.e.slots[slot]; el.className = 'slot paid'; el.querySelector('.pile b').textContent = num(coins); el.setAttribute('aria-label', `${num(coins)} gold to collect`); },
    collect: ({ slot, coins }) => {
      const b = box(this.e.slots[slot]), t = box(this.e.sum);
      this.e.slots[slot].className = 'slot';
      for (let i = 0; i < 4; i++) setTimeout(() => this.fly(icon('coin'), { x: b.cx + (i - 1.5) * 12, y: b.y + b.h * 0.8 }, { x: t.x, y: t.cy }, { ms: 380, size: 22, arc: 30 }), i * 45);
      this.float(`+${num(coins)}`, b.cx, b.y + b.h * 0.6, 'gold');
      sound('coins');
      this.money();
    },
    coinslost: ({ slot, coins }) => { const b = box(this.e.slots[slot]); this.e.slots[slot].className = 'slot'; this.float(`−${num(coins)}`, b.cx, b.y + b.h * 0.6, 'bad'); sound('lost'); this.hint('coins', 'Coins don’t wait for ever. Tap them before they vanish.'); },
    leave: ({ slot }) => { this.e.slots[slot].className = 'slot'; },
    heart: () => { this.drawHearts(); this.shake(this.e.hearts); },
    starshow: ({ cell }) => { this.e.cells[cell].classList.add('starry'); this.hint('star', 'A star! Tap a block on the same spot to catch it.'); },
    starlost: ({ cell }) => this.e.cells[cell].classList.remove('starry'),
    star: ({ cell }) => { const b = box(this.e.cells[cell]); this.sparkle(b.cx, b.cy, '#ffd257', 10); this.float('+1 star', b.cx, b.cy, 'gold'); this.e.cells[cell].classList.remove('starry'); sound('star'); },
    item: ({ slot, item }) => { const b = box(this.e.slots[slot]), t = box(this.e.items); this.fly(icon(item), { x: b.cx, y: b.cy }, { x: t.cx, y: t.cy }, { ms: 420, size: 32, then: () => this.drawItems(true) }); this.hint('use', `${ITEMS[item].name}: ${ITEMS[item].text} ${C.pocketKeeps(this.s) ? 'Tap it when you need it.' : 'Tap it before closing time, or it’s lost.'}`); },
    used: ({ item }) => { this.drawItems(); this.drawHearts(); sound('star'); toast(ITEMS[item].text, { ms: 1600, cls: 'gold' }); this.rushMarker(); },
    noneed: () => { sound('no'); toast(copper ? 'You still have all your hearts.' : 'No heart to mend yet.', { ms: 1400 }); },
    gift: ({ slot }) => { const b = box(this.e.slots[slot]); this.fly(icon('gift'), { x: b.cx, y: b.cy }, { x: b.cx, y: b.y - 6 }, { ms: 700, size: 40, arc: 30 }); this.float('A gift!', b.cx, b.y + b.h * 0.3, 'gold'); sound('star'); },
    delivery: ({ what }) => { toast(copper ? `Out of ${INGREDIENTS[what].name.toLowerCase()}. The Pantry is sending more, for ${num(C.deliveryPrice(this.s, what))} gold each.` : 'You’ve run out. The Pantry is sending more, at more than twice the price.', { ms: 3000 }); this.root.classList.add('delivery'); },
    pour: () => { this.drawTank(); sound('pour'); },
    swap: () => { this.drawTank(); sound('select'); },
    rush: () => { if (this.practice) return; toast('Rush hour!', { ms: 1500, cls: 'rush' }); sound('rush'); music('rush'); this.root.classList.add('rushing'); },
    lastcall: () => this.hint('lastcall', 'Time’s up! Nobody else comes in, but you can finish with whoever is still here.'),
    close: ({ why }) => { this.finish(why); },
  };

  async finish(why) {
    this.paused = true;
    this.money(true);
    for (const el of this.e.slots) el.className = 'slot';
    this.e.cells.forEach(c => { c.className = 'cell'; });
    music(null);
    sound('close');
    const shut = h(`<div class="shutter">${icon('moon')}<b>${why === 'hearts' ? 'Closed early' : 'Closed'}</b><span>${why === 'hearts' ? 'No hearts left today' : `${copper ? stamp(this.s.day) : `Day ${this.s.day}`} is done`}</span></div>`);
    this.root.append(shut);
    await wait(calm() ? 900 : 2000);
    this.end(this.d);
  }
}

