// Chocolates the player designs in the endless game. Each has a mould or nothing underneath, a syrup and a topping if
// you like, and a drawing of 24 by 24 dots. No drawing in here: that is in copper/sketch.js.

import * as C from '../career.js';
import { DESIGNS, EXTRAS, FILLINGS } from '../data.js';
import { MASKS } from './masks.js';

export const SIDE = 24;
/** How many designs Fern has room for. */
export const ROOM = 12;
/** What a dot can be: '.' is nothing. a, b and c are the chocolate's own colour, a lighter and a darker one. 1 to 9 are inks. */
export const TONES = ['a', 'b', 'c'];
export const INKS = ['#e2476b', '#f7a8c8', '#f08a3c', '#ffd257', '#9ccb5a', '#5bb7b5', '#7cc3f0', '#9a7bd6', '#fff7ec'];
export const sheetOf = (base = null) => ({ base, px: '.'.repeat(SIDE * SIDE), ink: [...INKS], syrup: null, topping: null });

/** Whether a mould covers dot number i. */
export const covers = (base, i) => !!base && !!(parseInt(MASKS[base][i >> 2], 16) >> (3 - (i & 3)) & 1);
/** Whether there is any chocolate at dot number i. */
export const solid = (art, i) => art.px[i] !== '.' || covers(art.base, i);
/** Whether there is something to judge: more than one of Fern's own moulds. */
export const begun = art => /[^.]/.test(art.px) || !!art.base && !!(art.syrup || art.topping);

/** What Fern thinks of it, from 1 to 5: how much there is, how much detail, how tidy, how many colours. */
export function judge(art) {
  const at = (x, y) => x < 0 || y < 0 || x >= SIDE || y >= SIDE ? '.' : art.px[y * SIDE + x] !== '.' ? art.px[y * SIDE + x] : covers(art.base, y * SIDE + x) ? 'a' : '.';
  const colours = new Set();
  let filled = 0, mirror = 0, changes = 0;
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    const dot = at(x, y), right = at(x + 1, y), below = at(x, y + 1);
    if (dot === '.') continue;
    filled++;
    colours.add(dot);
    if (x < SIDE / 2 && dot === at(SIDE - 1 - x, y)) mirror++;
    if (right !== '.' && right !== dot) changes++;
    if (below !== '.' && below !== dot) changes++;
  }
  if (filled < 48 || !begun(art)) return 1;
  const shape = art.base ? 0.6 : Math.min(1, filled / 240) * (filled > 552 ? 0.6 : 1), detail = Math.min(1, changes / 100);
  const order = Math.min(1, 2 * mirror / filled), variety = Math.min(1, (colours.size - 1 + !!art.syrup + !!art.topping) / 3);
  return Math.max(1, Math.min(5, Math.round(1 + 4 * (0.3 * shape + 0.3 * detail + 0.15 * order + 0.25 * variety))));
}

/** A name for a design nobody has named yet, such as Strawberry heart. */
export const nameFor = art => art.base ? [art.syrup ? FILLINGS[art.syrup].name : 'My', C.design(art.base).name.toLowerCase()].join(' ') : 'My chocolate';
/** What a chocolate of this mould sells for with everything on it that its design asks for. */
export const sells = (s, d) => Math.round(C.sellsFor(s, d.price) * (1 + [d.art?.syrup, d.art?.topping].reduce((n, id) => n + (EXTRAS[id]?.add ?? 0), 0)) / 10) * 10;
/** The level a mould of this price would have. */
export const levelOf = price => Math.max(1, Math.round((price - 400) / 50));

/** Has Fern judge a drawing and cut a mould for it. She asks for stars. Returns the new design, or null. */
export function evaluate(s, art, name) {
  if (s.phase !== 'evening' || !begun(art) || s.works.length >= ROOM || s.stars < C.starsToDraw(s)) return null;
  s.stars -= C.starsToDraw(s);
  const marks = judge(art), price = C.ownPrice(s, marks), next = 1 + Math.max(0, ...s.works.map(w => +w.id.slice(3)));
  const work = { id: `own${next}`, name: String(name || nameFor(art)).slice(0, 18), art: structuredClone(art), marks, price, level: levelOf(price) };
  s.works.push(work);
  s.draft = null;
  s.drawn = (s.drawn ?? 0) + 1;
  return work;
}

/** What Captain Brine gives for a design of yours: about a day's sales of it. */
export const workBack = work => Math.round(work.price * 14 / 100) * 100;
export function sellWork(s, id) {
  const work = s.works.find(w => w.id === id);
  if (!work || s.trio.includes(id) || s.phase !== 'morning') return 0;
  s.works = s.works.filter(w => w !== work);
  s.gold += workBack(work);
  return workBack(work);
}

/** A drawing from before 24 December 2026: 12 by 12 dots, 1 to 3 for the chocolate's own colours and 4 to 6 for inks. */
export function fromCells({ cells, name, marks, price }) {
  const ink = ['#e2476b', '#5bb7b5', '#ffd257', ...INKS.slice(0, 6)], key = n => '.abc123'[n] ?? '.';
  const px = Array.from({ length: SIDE * SIDE }, (_, i) => key(cells[(i / SIDE / 2 | 0) * 12 + (i % SIDE / 2 | 0)] ?? 0)).join('');
  return { id: 'own1', name, art: { ...sheetOf(), px, ink }, marks, price, level: levelOf(price) };
}
export const learnedMoulds = s => DESIGNS.filter(d => s.designs[d.id] === true);
