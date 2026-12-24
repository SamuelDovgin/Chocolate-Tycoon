// Draws a chocolate the player designed, in the 40 by 42 box of choc() in art.js: the mould, then the syrup that runs down
// it, the topping, and the drawing over that. Dots of one colour become one path, so a full counter stays light.

import { FILLINGS } from '../data.js';
import { sweet } from '../village/sprites.js';
import { SIDE, TONES, solid } from './works.js';

export const DOT = 1.6, LEFT = 0.8, TOP = 1.8;               // the same as in tools/masks.py
const r = n => +n.toFixed(2);
/** Two colours mixed: `k` parts of the second one. */
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

/** One path around all the dots that `pick` says yes to, in dots. A hair of an outline hides the seams. */
function dots(pick, fill, down = 0) {
  let d = '';
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE;) {
    if (!pick(y * SIDE + x)) { x++; continue; }
    const from = x;
    while (x < SIDE && pick(y * SIDE + x)) x++;
    d += `M${from} ${y}h${x - from}v1h${from - x}z`;
  }
  return d && `<path d="${d}" fill="${fill}"${down ? ` transform="translate(0 ${down})"` : ` stroke="${fill}" stroke-width=".06"`}/>`;
}
const onPaper = paths => paths && `<g transform="translate(${LEFT} ${TOP}) scale(${DOT})">${paths}</g>`;

const DRIPS = [0, 1, 3, 4, 4, 2, 0, 1, 4, 7, 7, 5, 1, 0, 2, 4, 4, 2, 0, 3, 5, 5, 3, 1];
/** Where the syrup runs: over the top of the shape, and down it in drips. */
function pour(shape) {
  const rows = Array.from({ length: SIDE }, (_, y) => shape.slice(y * SIDE, y * SIDE + SIDE).some(Boolean)), top = rows.indexOf(true), low = rows.lastIndexOf(true);
  const line = top + Math.round((low - top) * 0.34);
  return shape.map((on, i) => on && (i / SIDE | 0) <= line + DRIPS[i % SIDE]);
}

const BIT = {
  almond: (x, y, i) => `<ellipse cx="${x}" cy="${y}" rx="2.3" ry="1.1" transform="rotate(${(i * 67) % 180} ${x} ${y})" fill="#f7e3b8" stroke="#a06a35" stroke-width=".5"/>`,
  pearls: (x, y, i) => `<circle cx="${x}" cy="${y}" r="1.25" fill="${['#fff8ea', '#f9bfd4', '#bfe6ee'][i % 3]}" stroke="#8a5a4a" stroke-width=".4"/><circle cx="${r(x - 0.4)}" cy="${r(y - 0.45)}" r=".4" fill="#fff"/>`,
  raspberry: (x, y) => [[-0.8, 0.3], [0.8, 0.4], [0, -0.7]].map(([dx, dy]) => `<circle cx="${r(x + dx)}" cy="${r(y + dy)}" r="1.05" fill="#d92f5d" stroke="#8d1639" stroke-width=".35"/>`).join('') + `<circle cx="${r(x - 0.3)}" cy="${r(y - 1)}" r=".32" fill="#ffb9cb"/>`,
};
/** Seven bits of topping, spread over the upper half of the shape. */
function strew(shape, bit) {
  const rows = shape.flatMap((on, i) => on ? [i / SIDE | 0] : []), top = Math.min(...rows), half = top + (Math.max(...rows) - top) * 0.62;
  const inside = i => shape[i] && [-1, 1, -SIDE, SIDE].every(d => shape[i + d]);
  const free = shape.flatMap((_, i) => inside(i) && (i / SIDE | 0) <= half ? [i] : []);
  return [0.06, 0.24, 0.37, 0.52, 0.66, 0.81, 0.95].flatMap((k, n) => { const i = free[Math.floor(k * free.length)]; return i === undefined ? [] : [BIT[bit](r(LEFT + (i % SIDE + 0.5) * DOT), r(TOP + ((i / SIDE | 0) + 0.5) * DOT), n)]; }).join('');
}

/** The picture. `tone` has the colours of the type: its own, the darkest, a darker one, a light one. `type` may be 'golden'. */
export function layers(art, type, tone) {
  const golden = type === 'golden', shape = Array.from({ length: SIDE * SIDE }, (_, i) => solid(art, i));
  if (!shape.includes(true)) return '';
  const drawing = onPaper(dots(i => art.px[i] !== '.', art.base ? '#3a141066' : tone[1], art.base ? 0.3 : 1.05)
    + TONES.map((key, n) => dots(i => art.px[i] === key, [tone[0], tone[3], tone[1]][n])).join('')
    + art.ink.map((ink, n) => dots(i => art.px[i] === String(n + 1), golden ? mix(ink, tone[0], 0.62) : ink)).join(''));
  let over = '';
  if (art.syrup) {
    const wet = pour(shape), color = golden ? mix(FILLINGS[art.syrup].color, tone[3], 0.7) : FILLINGS[art.syrup].color;
    const rim = i => wet[i] && !wet[i + SIDE], gleam = i => wet[i] && wet[i - 1] && !wet[i - SIDE] !== !wet[i - 2 * SIDE] && wet[i - SIDE] && i % SIDE < SIDE * 0.6;
    over += onPaper(dots(i => wet[i], '#3a141055', 0.38) + dots(i => wet[i], color) + dots(rim, mix(color, '#5a1f14', 0.3)) + dots(gleam, mix(color, '#ffffff', 0.6)));
  }
  if (art.topping) over += strew(shape, art.topping);
  return art.base ? sweet(art.base === 'button' ? 'star' : art.base, type) + over + drawing : drawing + over;
}

const drawn = new Map();
/** The same, kept for the next time. */
export function sketch(art, type, tone) {
  const key = [type, art.base, art.syrup, art.topping, art.ink, art.px].join('|');
  if (!drawn.has(key)) { if (drawn.size > 150) drawn.clear(); drawn.set(key, layers(art, type, tone)); }
  return drawn.get(key);
}

const dish = (inside, glaze) => `<ellipse cx="12" cy="20.300" rx="8.500" ry="1.800" fill="#3a141033"/>${inside}<path d="M2.600 11.500h18.800c0 5-3.200 8.700-9.400 8.700s-9.400-3.700-9.400-8.700z" fill="${glaze}" stroke="#6b3320" stroke-width="1.100"/><path d="M4.600 13.300c.5 2.600 2 4.400 4.400 5.200" fill="none" stroke="#ffffffb0" stroke-width="1.100" stroke-linecap="round"/><path d="M2.200 11.500h19.600" stroke="#6b3320" stroke-width="1.700" stroke-linecap="round"/>`;
const heap = (bit, spots) => `<path d="M4 11.500C6 6 9 4.300 12 4.300s6 1.700 8 7.200z" fill="${{ almond: '#d9a766', pearls: '#efc6cf', raspberry: '#a61f45' }[bit]}"/>${spots.map(([x, y], i) => BIT[bit](x, y, i)).join('')}`;
const SPOTS = [[6.5, 9.8], [17.4, 9.6], [9.2, 7.6], [14.8, 7.2], [12, 5.4], [11.8, 9.7], [14.6, 10.2]];
/** The toppings as icons: a little dish of each. */
export const TOPPING_ICONS = { almond: dish(heap('almond', SPOTS), '#f5efe2'), pearls: dish(heap('pearls', SPOTS), '#a9d5d3'), raspberry: dish(heap('raspberry', SPOTS), '#f7dfa8') };
