// The drawing room of the endless game, set out like the original's: squared paper with a chocolate on it, tools on the
// left, and syrup, topping and a menu on the right. Fern judges the drawing for stars, and then it can go into the machine.

import * as C from '../career.js';
import * as W from './works.js';
import { FILLINGS, TOPPINGS, EXTRAS, extraName } from '../data.js';
import { choc, icon, person, TONES } from '../art.js';
import { h, sheet, stage, num, toast, esc, calm } from '../stage.js';
import { sound } from '../audio.js';
import { closer } from '../cards.js';
import { shelf, head, facts, act, why, lacking } from './board.js';
import { sure, tell, note, signName } from './talk.js';
import { DOT, LEFT, TOP, layers } from './sketch.js';

const { SIDE } = W;
const glyph = d => `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="${d}" fill="#ffe3a6" stroke="#6b2a1a" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const DROPPER = glyph('M3.500 20.500l1-3.500 8-8 2.500 2.500-8 8zM11.500 7.500l5 5M13 9l3.500-4.500c1-1.200 2.300-1.500 3.300-.5s.700 2.300-.5 3.300L15 11');
const CROSS = glyph('M12 2.500l3.300 3.800h-2.200v4.600h4.600V8.700l3.800 3.300-3.800 3.300v-2.200h-4.600v4.600h2.200L12 21.500l-3.300-3.800h2.200v-4.600H6.300v2.200L2.500 12l3.800-3.300v2.200h4.600V6.300H8.700z');
const nib = n => `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const x = i % 3, y = i / 3 | 0; return `<rect x="${3 + x * 6.3}" y="${3 + y * 6.3}" width="5.300" height="5.300" rx="1" fill="${x < n && y < n ? '#c8473f' : '#fff3d6'}" stroke="#6b2a1a" stroke-width="1.100"/>`; }).join('')}</svg>`;

/** What to start from: the unfinished drawing, a clean sheet, a design of your own, or a mould you know. */
export function desk(s, save, p) {
  const pic = (id, art) => choc(id, 'milk', { own: art }), sells = d => facts([['Each one sells for', `${num(W.sells(s, d))} gold`]]);
  return shelf(s, {
    title: 'Designing', place: p,
    list: () => [
      ...(s.draft ? [{ key: 'draft', from: s.draft, pic: pic('own', s.draft.art), name: s.draft.name || 'Your drawing', mark: 'draft', text: 'The drawing you haven’t finished yet.', word: 'Carry on' }] : []),
      { key: 'blank', from: { art: W.sheetOf() }, pic: icon('pencil'), name: 'A clean sheet', text: 'Draw the whole chocolate yourself, its shape too.' },
      ...s.works.map(w => ({ key: w.id, w, from: { art: w.art }, pic: pic(w.id, w.art), name: w.name, text: 'Start a new one from a copy of this. This one stays as it is.' })),
      ...W.learnedMoulds(s).map(d => ({ key: d.id, d, from: { art: W.sheetOf(d.id) }, pic: pic(d.id), name: d.name, text: 'Start from this shape. You can draw on it, and add a syrup and a topping.' })),
    ],
    panel: x => head(x.pic, esc(x.name))  + (x.w ?? x.d ? sells(x.w ?? x.d) : '')
      + `<p>${x.text}</p>` + act(x.word ?? 'Design', 'design') + why(`Drawing is free. When you’re happy with it, Fern turns it into a mould for ${C.starsToDraw(s)} stars.`),
    acts: { design: async (_, { item, pick }) => {
      if (s.draft && item.key !== 'draft' && !await sure('There’s an unfinished drawing on the table. Put it in the stove and start a new one?', { who: 'fern' })) return;
      if (item.key !== 'draft') s.draft = null;
      const work = await draw(s, save, item.from);
      pick(work?.id ?? (s.draft ? 'draft' : item.key));
    } },
  });
}

const NAMES = { draw: 'Draw', rub: 'Rub out', pick: 'Pick up a colour', move: 'Move' };
const LINES = `<path d="${Array.from({ length: SIDE + 1 }, (_, i) => `M${LEFT + i * DOT} ${TOP}v${SIDE * DOT}M${LEFT} ${TOP + i * DOT}h${SIDE * DOT}`).join('')}" fill="none" stroke="#7a3f1f" stroke-width=".07" opacity=".5"/>`;
/** The paper itself. Resolves to the new design if Fern has judged it, and to nothing if you leave before that. */
function draw(s, save, from) {
  const art = structuredClone(from.art), px = [...art.px], past = [], words = { name: from.name ?? '' };
  let tool = 'draw', ink = art.base ? '9' : 'a', wide = 1, mirror = false, open = '', kept = JSON.stringify(art), stroke = null;
  const color = key => W.TONES.includes(key) ? [TONES.milk[0], TONES.milk[3], TONES.milk[1]][W.TONES.indexOf(key)] : art.ink[key - 1];
  return new Promise(resolve => {
    const node = h(`<div class="veil"><section class="drawroom" role="dialog" aria-modal="true" aria-label="Designing" tabindex="-1">
<header><span class="thumb"></span><p aria-live="polite"></p><button class="round" data-do="mirror" aria-label="Mirror">${icon('mirror')}</button><button class="round" data-do="undo" aria-label="Undo">${icon('back')}</button></header>
<nav class="kit" aria-label="Tools"></nav><svg class="squares" viewBox="${LEFT} ${TOP} ${SIDE * DOT} ${SIDE * DOT}" role="img" aria-label="Drawing, 24 by 24 dots"></svg><nav class="extras"></nav></section></div>`);
    const $ = q => node.querySelector(q), paper = $('.squares');
    const paint = () => {
      art.px = px.join('');
      const markup = layers(art, 'milk', TONES.milk);
      paper.innerHTML = markup + LINES;
      $('.thumb').innerHTML = `<svg viewBox="0 0 40 42" aria-hidden="true">${markup}</svg>`;
    };
    const dress = () => {
      $('header p').textContent = NAMES[tool];
      $('[data-do=mirror]').setAttribute('aria-pressed', mirror);
      $('[data-do=undo]').disabled = !past.length;
      $('.kit').innerHTML = `<button data-do="ink" aria-label="Colour"><i style="background:${color(ink)}"></i></button>${[['draw', icon('pencil')], ['rub', icon('eraser')], ['pick', DROPPER], ['move', CROSS]].map(([id, pic]) => `<button data-do="tool:${id}" aria-label="${NAMES[id]}" aria-pressed="${tool === id}">${pic}</button>`).join('')}<button data-do="wide" aria-label="Brush, ${wide} dot${wide > 1 ? 's' : ''} wide">${nib(wide)}</button>`;
      const list = { syrup: [['', 'None'], ...Object.keys(FILLINGS).map(id => [id, FILLINGS[id].name])], topping: [['', 'None'], ...Object.keys(TOPPINGS).map(id => [id, TOPPINGS[id].name])], menu: [['fresh', 'Start over'], ['keep', 'Save'], ['judge', 'Evaluate'], ['leave', 'Close']] }[open];
      $('.extras').innerHTML = [['syrup', 'Syrup'], ['topping', 'Topping'], ['menu', 'Menu']].map(([id, name]) => `<button class="btn small${open === id ? ' teal' : ' plain'}" data-do="open:${id}" aria-expanded="${open === id}">${name}</button>${open === id ? `<ul>${list.map(([key, word]) => `<li><button data-do="${id === 'menu' ? key : `${id}:${key}`}"${id === 'menu' ? '' : ` aria-pressed="${(art[id] ?? '') === key}"`}>${id === 'menu' || !key ? '' : icon(key)}${word}</button></li>`).join('')}</ul>` : ''}`).join('');
    };
    const remember = () => { past.push(JSON.stringify([px.join(''), art.syrup, art.topping])); if (past.length > 60) past.shift(); };
    const done = value => { removeEventListener('keydown', key, true); node.classList.add('out'); setTimeout(() => node.remove(), calm() ? 0 : 200); resolve(value); };
    const keep = () => { s.draft = { art: structuredClone(art), name: words.name }; kept = JSON.stringify(art); save(); };

    // ---- the pencil ----
    const dot = e => { const b = paper.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width * SIDE, y: (e.clientY - b.top) / b.height * SIDE }; };
    const dab = to => {
      const a = stroke.last ?? to, n = Math.ceil(2 * Math.hypot(to.x - a.x, to.y - a.y)) || 1, mark = tool === 'rub' ? '.' : ink;
      for (let k = 1; k <= n; k++) {
        const x0 = Math.floor(a.x + (to.x - a.x) * k / n - (wide - 1) / 2), y0 = Math.floor(a.y + (to.y - a.y) * k / n - (wide - 1) / 2);
        for (let i = 0; i < wide * wide; i++) {
          const x = x0 + i % wide, y = y0 + (i / wide | 0);
          if (x < 0 || y < 0 || x >= SIDE || y >= SIDE) continue;
          px[y * SIDE + x] = mark;
          if (mirror) px[y * SIDE + SIDE - 1 - x] = mark;
        }
      }
      stroke.last = to;
    };
    paper.addEventListener('pointerdown', e => {
      e.preventDefault();
      paper.setPointerCapture(e.pointerId);
      const at = dot(e), i = Math.floor(at.y) * SIDE + Math.floor(at.x);
      if (tool === 'pick') {
        if (px[i] && px[i] !== '.') ink = px[i]; else if (W.covers(art.base, i)) ink = 'a';
        tool = 'draw';
        sound('select');
        return dress();
      }
      remember();
      stroke = { from: at, before: [...px] };
      if (tool !== 'move') { dab(at); paint(); }
      dress();
    });
    paper.addEventListener('pointermove', e => {
      if (!stroke) return;
      const at = dot(e);
      if (tool === 'move') {
        const dx = Math.round(at.x - stroke.from.x), dy = Math.round(at.y - stroke.from.y);
        for (let i = 0; i < px.length; i++) { const x = i % SIDE - dx, y = (i / SIDE | 0) - dy; px[i] = x < 0 || y < 0 || x >= SIDE || y >= SIDE ? '.' : stroke.before[y * SIDE + x]; }
      } else dab(at);
      paint();
    });
    for (const end of ['pointerup', 'pointercancel']) paper.addEventListener(end, () => { stroke = null; });

    // ---- the buttons ----
    const acts = {
      tool: id => { tool = id; },
      wide: () => { wide = wide % 3 + 1; if (tool !== 'rub') tool = 'draw'; },
      mirror: () => { mirror = !mirror; },
      undo: () => { const was = JSON.parse(past.pop() ?? 'null'); if (was) { px.splice(0, px.length, ...was[0]); [, art.syrup, art.topping] = was; } },
      ink: async () => { ink = await colours(art, ink, color); tool = 'draw'; },
      open: id => { open = open === id ? '' : id; },
      syrup: id => { remember(); art.syrup = id || null; },
      topping: id => { remember(); art.topping = id || null; },
      fresh: async () => { if (await sure('Rub it all out?')) { remember(); px.fill('.'); art.syrup = art.topping = null; } },
      keep: () => { keep(); sound('buy'); toast('Saved. It’s on Fern’s table.', { ms: 1600 }); open = ''; },
      leave: async () => {
        if (JSON.stringify(art) !== kept) {
          const pick = await note({ text: 'Save the drawing before you go?', answers: [['yes', 'Yes'], ['no', 'No', true]] });
          if (!pick) return;
          if (pick === 'yes') keep();
        }
        done();
      },
      judge: async () => {
        const stars = C.starsToDraw(s);
        if (!W.begun(art)) { sound('no'); return toast('Draw something first.', { ms: 1600 }); }
        if (s.works.length >= W.ROOM) return void await tell('Fern’s drawer is full. Sell one of your designs at the Flea market first.', { who: 'fern' });
        if (lacking(s, 0, stars)) return;
        if (!await sure(`Finish it for ${stars} of your ${s.stars} stars? Fern looks at the drawing and sets its price. After that you can’t change it.`, { who: 'fern' })) return;
        const work = W.evaluate(s, art, words.name);
        if (!work) return void sound('no');
        C.chooseDesign(s, work.id);
        save();
        sound('golddrop');
        await verdict(s, save, work);
        done(work);
      },
    };
    node.addEventListener('click', async e => {
      const b = e.target.closest('[data-do]');
      if (!b || b.disabled) return;
      const [name, arg] = b.dataset.do.split(':');
      sound('tap');
      await acts[name](arg);
      if (node.classList.contains('out')) return;
      paint();
      dress();
    });
    const key = e => {
      if ([...stage.querySelectorAll('.veil:not(.out)')].at(-1) !== node) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); acts.leave(); }
      if (e.key === 'z' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); acts.undo(); paint(); dress(); }
    };
    addEventListener('keydown', key, true);
    paint();
    dress();
    stage.append(node);
    $('.drawroom').focus({ preventScroll: true });
  });
}

// ---- colours -----------------------------------------------------------------------------

const clamp = (lo, x, hi) => Math.max(lo, Math.min(hi, x));
/** Hue 0 to 360, the others 0 to 1. */
const toHex = (hue, sat, light) => '#' + [0, 8, 4].map(n => { const k = (n + hue / 30) % 12, a = sat * Math.min(light, 1 - light); return Math.round(255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
function toHsl(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), top = Math.max(r, g, b), low = Math.min(r, g, b), d = top - low, light = (top + low) / 2;
  const hue = !d ? 0 : top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, d ? d / (1 - Math.abs(2 * light - 1)) : 0, light];
}
const [LIGHT, DEEP] = [0.96, 0.08];
/** The palette: three colours that follow the chocolate, and nine to mix yourself. Resolves to the chosen one. */
async function colours(art, now, color) {
  let ink = now, [hue, sat, light] = toHsl(color(now));
  const swatch = (key, name) => `<button data-do="take:${key}" aria-label="${name}" aria-pressed="${ink === key}" style="background:${color(key)}"></button>`;
  const answer = sheet({
    cls: 'small palettecard', label: 'Change colour',
    draw: () => `${closer}<h2>Change colour</h2><div class="swatches">${W.TONES.map((key, i) => swatch(key, ['Chocolate', 'Lighter chocolate', 'Darker chocolate'][i])).join('')}${art.ink.map((_, i) => swatch(String(i + 1), `Colour ${i + 1}`)).join('')}</div>
<p>${W.TONES.includes(ink) ? 'This one follows the chocolate: white, milk, dark or golden.' : 'Mix your own.'}</p>
<div class="mixer-field${W.TONES.includes(ink) ? ' off' : ''}"><div class="field" style="--sat:${Math.round(sat * 100)}%"><i style="left:${hue / 3.6}%;top:${100 * (LIGHT - light) / (LIGHT - DEEP)}%;background:${color(ink)}"></i></div>
<label><span class="hidden">Strength</span><input type="range" min="0" max="100" value="${Math.round(sat * 100)}" style="--at:${toHex(hue, 1, 0.5)}"></label></div><button class="btn" data-do="close:ok">OK</button>`,
    acts: { take: key => { ink = key; [hue, sat, light] = toHsl(color(key)); sound('select'); } },
  });
  const card = stage.querySelector('.palettecard');
  const mix = () => {
    if (W.TONES.includes(ink)) return;
    art.ink[ink - 1] = toHex(hue, sat, light);
    card.querySelector(`[data-do="take:${ink}"]`).style.background = color(ink);
    const pin = card.querySelector('.field i');
    Object.assign(pin.style, { left: `${hue / 3.6}%`, top: `${100 * (LIGHT - light) / (LIGHT - DEEP)}%`, background: color(ink) });
    card.querySelector('.field').style.setProperty('--sat', `${Math.round(sat * 100)}%`);
    card.querySelector('input').style.setProperty('--at', toHex(hue, 1, 0.5));
  };
  const reach = e => {
    const field = e.target.closest?.('.field') ?? card.querySelector('.field'), b = field.getBoundingClientRect();
    hue = clamp(0, (e.clientX - b.left) / b.width, 0.999) * 360;
    light = LIGHT - clamp(0, (e.clientY - b.top) / b.height, 1) * (LIGHT - DEEP);
    mix();
  };
  let held = false;
  card.addEventListener('pointerdown', e => { if (!e.target.closest('.field')) return; held = true; card.setPointerCapture(e.pointerId); reach(e); e.preventDefault(); });
  card.addEventListener('pointermove', e => { if (held) reach(e); });
  for (const end of ['pointerup', 'pointercancel']) card.addEventListener(end, () => { held = false; });
  card.addEventListener('input', e => { sat = e.target.value / 100; mix(); });
  await answer;
  return ink;
}

// ---- Fern's verdict ----------------------------------------------------------------------

const SAID = ['', 'Is that… a crumb?', 'It’s a start. A few more colours, perhaps?', 'I’d eat it. With more detail I’d frame it.', 'Now that has style.', 'I’m a little jealous.'];
function verdict(s, save, work) {
  const { syrup, topping } = work.art, row = (pic, text) => `<li><span>${pic}</span>${text}</li>`;
  return sheet({
    cls: 'judged', label: 'Fern’s verdict', close: false,
    draw: () => `<h2>Fern’s verdict</h2><div class="named"><b>${esc(work.name)}</b><button class="btn small plain" data-do="name">${icon('pencil')}Change</button></div>
<div class="plate">${choc(work.id, 'milk', { own: work.art })}<p>Level <b>${work.level}</b></p><p>Sells for <b>${num(W.sells(s, work))}</b></p></div>
<ul>${row(syrup ? icon(syrup) : '', syrup ? `${extraName(syrup)}, +${Math.round(EXTRAS[syrup].add * 100)}%` : 'No syrup')}${row(topping ? icon(topping) : '', topping ? `${extraName(topping)}, +${Math.round(EXTRAS[topping].add * 100)}%` : 'No topping')}${row(person('fern'), `“${SAID[work.marks]}”`)}</ul>
<p class="closing">${s.trio.includes(work.id) ? 'It’s in the machine already.' : 'Put it in the machine whenever you like. It’s in the menu, under Moulds.'}${syrup || topping ? ' One portion of each goes on every chocolate.' : ''}</p><button class="btn" data-do="close:ok">OK</button>`,
    acts: { name: async () => { work.name = await signName(work.name, { label: 'What will you call it?', who: 'fern', max: 18 }); save(); } },
  });
}
