// Two things to do by hand: tracing a mould to learn it, and drawing a chocolate of your own.

import * as C from './career.js';
import { TYPES } from './engine.js';
import { SHAPES, TONES, pixel, choc, person, pip, icon } from './art.js';
import { h, stage, num, calm, esc, toast } from './stage.js';
import { sound } from './audio.js';

const inner = html => html.replace(/^<svg[^>]*>|<\/svg>$/g, '');
const N = 260;

/** Trace the outline before the chocolate sets. Resolves true when it worked. */
export function lesson(id) {
  const d = C.design(id), [shape, lines] = SHAPES[id], reach = Math.max(3, 4.8 - 0.09 * d.level);
  return new Promise(resolve => {
    const node = h(`<div class="veil"><section class="sheet small lessonsheet" role="dialog" aria-modal="true" aria-label="Learn ${d.name}" tabindex="-1">
<h2>${d.name}</h2><p class="lead">Drag the pip along the groove, once around. Three spills and the mould is spoiled.</p>
<div class="meter thin sand"><i></i></div>
<svg class="mould" viewBox="-2 -2 44 44" aria-hidden="true"><rect x="-1" y="-1" width="42" height="42" rx="6" fill="#c5ced6"/><rect x="0" y="0" width="40" height="40" rx="5" fill="#dfe6ea"/>
<path d="${shape}" fill="#b9c4cd"/><path d="${lines}" fill="none" stroke="#9eabb6" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/><path class="groove" d="${shape}" fill="none" stroke="#8b99a5" stroke-width="4.200" stroke-linejoin="round"/><path class="piped" d="${shape}" fill="none" stroke="${TONES.milk[1]}" stroke-width="3.400" stroke-linejoin="round" stroke-linecap="round"/><path class="piped top" d="${shape}" fill="none" stroke="${TONES.milk[0]}" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round"/>
<path class="way" fill="none" stroke="#fffaf0" stroke-width="1.100" stroke-linecap="round" stroke-linejoin="round"/><g class="carrier"><circle r="6.500" fill="#fffaf0" opacity=".55"/><g class="pip idle" transform="translate(-5 -5.600) scale(.1)">${inner(pip('honey'))}</g></g></svg>
<div class="spills" aria-hidden="true"><i></i><i></i><i></i></div><button class="btn plain small">${icon('back')}Stop here</button></section></div>`);
    const $ = q => node.querySelector(q), svg = $('.mould'), path = $('.groove'), piped = [...node.querySelectorAll('.piped')], carrier = $('.carrier');
    stage.append(node);
    $('.sheet').focus({ preventScroll: true });
    const length = path.getTotalLength(), pts = Array.from({ length: N + 1 }, (_, i) => path.getPointAtLength(length * i / N));
    const limit = (5 + length / 9) * (1 - 0.01 * Math.min(30, d.level));
    let k = 0, t = 0, spills = 0, held = false, started = false, over = false, last = performance.now();
    const place = () => { carrier.setAttribute('transform', `translate(${pts[k].x} ${pts[k].y})`); for (const p of piped) p.style.strokeDashoffset = length * (1 - k / N); };
    for (const p of piped) p.style.strokeDasharray = `${length} ${length}`;
    const [a, b] = [pts[16], pts[22]], u = Math.hypot(b.x - a.x, b.y - a.y) || 1, [ux, uy] = [(b.x - a.x) / u, (b.y - a.y) / u];
    $('.way').setAttribute('d', `M${b.x - 1.8 * ux - 1.6 * uy} ${b.y - 1.8 * uy + 1.6 * ux}L${b.x} ${b.y}L${b.x - 1.8 * ux + 1.6 * uy} ${b.y - 1.8 * uy - 1.6 * ux}`);
    place();

    const finish = async won => {
      if (over) return;
      over = true;
      sound(won ? 'golddrop' : 'lost');
      if (won) svg.innerHTML = `<g class="ready">${inner(choc(id, 'milk'))}</g>`;
      node.querySelector('.lead').textContent = won ? 'It pops out clean. You’ve got it!' : spills >= 3 ? 'Spoiled. It happens to everyone.' : 'It set before you were done.';
      $('.btn').hidden = true;
      await new Promise(f => setTimeout(f, won ? 1300 : 1500));
      node.classList.add('out');
      setTimeout(() => node.remove(), calm() ? 0 : 200);
      resolve(won);
    };
    const where = e => { const m = svg.getScreenCTM().inverse(); return new DOMPoint(e.clientX, e.clientY).matrixTransform(m); };
    const far = (p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y);
    svg.addEventListener('pointerdown', e => {
      if (over || far(where(e), k) > reach * 2.2) return;
      held = started = true;
      svg.setPointerCapture(e.pointerId);
      $('.way').style.opacity = 0;
      e.preventDefault();
    });
    svg.addEventListener('pointermove', e => {
      if (!held || over) return;
      const moves = e.getCoalescedEvents?.() ?? [];
      for (const q of moves.length ? moves : [e]) {
        const p = where(q);
        for (let i = 0; i < 40 && k < N && far(p, k + 1) < reach; i++) k++;
        let off = Infinity;
        for (let i = Math.max(0, k - 24); i <= Math.min(N, k + 12); i++) off = Math.min(off, far(p, i));
        if (off > reach * 1.7) {
          held = false;
          node.querySelectorAll('.spills i')[spills++]?.classList.add('spilt');
          sound('bad');
          if (!calm()) svg.animate([0, -4, 4, -2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 240 });
          if (spills >= 3) finish(false);
          break;
        }
      }
      if (!over) place();
      if (k >= N - 2) finish(true);
    });
    const lift = () => { held = false; };
    svg.addEventListener('pointerup', lift);
    svg.addEventListener('pointercancel', lift);
    $('.btn').addEventListener('click', () => finish(false));
    const tick = now => {
      if (over || !node.isConnected) return;
      if (started && !document.hidden) t += Math.min(0.1, (now - last) / 1000);
      last = now;
      $('.sand i').style.transform = `scaleX(${Math.max(0, 1 - t / limit)})`;
      if (t >= limit) finish(false); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

const VIEW = [
  '', '“Is that… a crumb?”', '“It’s a start. Fill it out, add a colour or two.”', '“I’d eat it. More detail and I’d frame it.”', '“Now that has style.”', '“I’m a little jealous.”',
];

/** The drawing desk: twelve by twelve squares and six colours. */
export function drawing(s, save) {
  const cells = s.own ? [...s.own.cells] : Array(144).fill(0), past = [];
  let brush = 1, mirror = true;
  return new Promise(resolve => {
    const node = h(`<div class="veil"><section class="sheet desk" role="dialog" aria-modal="true" aria-label="Draw your own chocolate" tabindex="-1">
<button class="round x" aria-label="Close" data-x>${icon('close')}</button><header class="keeper"><span class="bust">${person('fern')}</span><div><h2>${icon('palette')}Drawing desk</h2><p class="view-of"></p></div></header>
<div class="easel"><svg class="canvas" viewBox="0 0 12 12" role="img" aria-label="Drawing, twelve by twelve squares"></svg>
<div class="tools"><div class="palette">${[1, 2, 3, 4, 5, 6, 0].map(n => `<button data-n="${n}" aria-label="${['Rubber', 'Base colour', 'Light', 'Shadow', 'Raspberry', 'Mint', 'Gold leaf'][n]}">${n ? '' : icon('eraser')}</button>`).join('')}</div>
<div class="odds"><div class="triple">${TYPES.map(t => `<span data-t="${t}"></span>`).join('')}</div><button class="btn plain small" data-m aria-pressed="true">${icon('mirror')}Mirror</button><button class="btn plain small" data-u>${icon('back')}Undo</button><button class="btn plain small" data-c>${icon('trash')}Clear</button></div></div></div>
<div class="sendoff"><input maxlength="18" value="${esc(s.own?.name ?? '')}" placeholder="Give it a name" aria-label="Name of your chocolate" autocomplete="off" spellcheck="false"><button class="btn" data-go></button></div></section></div>`);
    const $ = q => node.querySelector(q), canvas = $('.canvas'), go = $('[data-go]');
    const paint = () => {
      const marks = C.judge(cells), ink = cells.some(Boolean);
      canvas.innerHTML = cells.map((n, i) => `<rect x="${i % 12 + 0.03}" y="${(i / 12 | 0) + 0.03}" width=".94" height=".94" rx=".14" fill="${n ? pixel(n, TONES.milk) : (i + (i / 12 | 0)) % 2 ? '#f6e6d2' : '#fbf0e0'}"/>`).join('');
      node.querySelectorAll('.triple span').forEach(x => { x.innerHTML = choc('own', x.dataset.t, { own: cells }); });
      node.querySelectorAll('.palette button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === brush));
      $('.view-of').textContent = ink ? `${VIEW[marks]} It would sell for ${num(C.ownPrice(s, marks))}.` : '“Go on. The first line is the hard one.”';
      go.innerHTML = `Mould it ${icon('star')}${C.starsToDraw(s)}`;
      go.classList.toggle('off', !ink || s.stars < C.starsToDraw(s));
    };
    const done = value => { node.classList.add('out'); setTimeout(() => node.remove(), calm() ? 0 : 200); removeEventListener('keydown', key, true); resolve(value); };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } };
    let last = null;                       // where the brush was, so that a quick stroke has no gaps
    const dab = e => {
      const b = canvas.getBoundingClientRect(), at = { x: (e.clientX - b.left) / b.width * 12, y: (e.clientY - b.top) / b.height * 12 }, from = last ?? at;
      const steps = Math.ceil(2 * Math.hypot(at.x - from.x, at.y - from.y)) || 1;
      let changed = false;
      for (let k = 1; k <= steps; k++) {
        const x = Math.floor(from.x + (at.x - from.x) * k / steps), y = Math.floor(from.y + (at.y - from.y) * k / steps);
        if (x < 0 || y < 0 || x > 11 || y > 11) continue;
        for (const i of mirror ? [y * 12 + x, y * 12 + 11 - x] : [y * 12 + x]) if (cells[i] !== brush) { cells[i] = brush; changed = true; }
      }
      last = at;
      if (changed) paint();
    };
    canvas.addEventListener('pointerdown', e => { past.push([...cells]); if (past.length > 40) past.shift(); last = null; canvas.setPointerCapture(e.pointerId); dab(e); e.preventDefault(); });
    canvas.addEventListener('pointermove', e => { if (last) dab(e); });
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { last = null; });
    node.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.n !== undefined) brush = +b.dataset.n;
      else if ('m' in b.dataset) { mirror = !mirror; b.setAttribute('aria-pressed', mirror); }
      else if ('u' in b.dataset) { const old = past.pop(); if (old) cells.splice(0, 144, ...old); }
      else if ('c' in b.dataset) { past.push([...cells]); cells.fill(0); }
      else if ('x' in b.dataset) return done(false);
      else if ('go' in b.dataset) {
        if (!cells.some(Boolean)) { sound('no'); return toast('Draw something first.'); }
        if (s.stars < C.starsToDraw(s)) { sound('no'); return toast(`Fern asks for ${C.starsToDraw(s)} stars. You have ${s.stars}.`); }
        C.mouldOwn(s, cells, $('input').value.trim());
        C.chooseDesign(s, 'own');
        save();
        sound('golddrop');
        toast(`${s.own.name} is on sale for ${num(s.own.price)}.`, { cls: 'gold' });
        return done(true);
      }
      sound('tap');
      paint();
    });
    addEventListener('keydown', key, true);
    paint();
    stage.append(node);
    $('.sheet').focus({ preventScroll: true });
  });
}
