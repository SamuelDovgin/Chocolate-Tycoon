// Every picture in the game, as SVG. Light falls from the top left; each form gets a
// base colour, a shadow plane and, where it helps, a light edge.
// The painted pictures are sheets in village/ (see ART.md); this file cuts them up and draws what moves on top.

import { copper } from './edition.js';
import { fitting, ingredient, sweet, item } from './village/sprites.js';
import { sketch, TOPPING_ICONS } from './copper/sketch.js';

const INK = '#2a1016';
const svg = (w, h, body, cls = '') => `<svg viewBox="0 0 ${w} ${h}" class="${cls}" aria-hidden="true" focusable="false">${body}</svg>`;
const line = (d, w = 2.4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const el = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const ci = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const pa = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;

// ---- people --------------------------------------------------------------------------------

// The portraits are one painted sheet (see ART.md) on which neighbours touch. Each is cut to its own bounds,
// [x, y, width, height], and along a line down the middle of the gaps around it, so that no face loses its white
// edge or shows a sliver of the next one. All in pixels of the sheet. A face stands on the bottom edge of the same
// 120 by 128 frame.
const sheetUrl = name => new URL(`./village/${name}.webp`, import.meta.url).href;
const PORTRAITS = {
  nana: [3, 0, 370, 365, '198,0 348,0 372,217 327,364 3,364 3,1'],
  bram: [371, 2, 341, 364, '710,2 710,250 697,365 646,362 412,365 371,346 377,256 371,163 371,4'],
  otto: [720, 1, 360, 366, '1047,2 1079,152 1049,366 914,362 896,361 884,360 878,362 866,363 860,365 724,362 720,110 739,2'],
  fern: [1089, 2, 340, 365, '1428,2 1426,366 1369,359 1351,358 1348,359 1342,360 1339,361 1330,362 1324,364 1178,364 1166,362 1151,361 1089,362 1089,5'],
  crumb: [0, 364, 374, 362, '246,366 373,397 372,508 368,586 335,725 232,724 205,722 165,722 150,724 0,725 0,365'],
  tock: [370, 362, 349, 364, '718,384 717,570 714,725 564,723 528,722 525,723 516,724 370,724 371,511 375,406 427,370 649,363'],
  pepper: [721, 360, 364, 369, '912,362 921,364 1083,388 1084,727 911,725 890,721 881,721 878,720 875,721 866,722 854,724 842,727 722,728 722,558 749,376 857,366 869,363 881,362'],
  blanche: [1113, 358, 326, 371, '1363,359 1366,359 1420,381 1438,528 1395,728 1113,728 1115,372 1151,362 1163,362 1181,365 1319,367 1321,365 1333,362 1348,360'],
  brine: [0, 720, 369, 366, '200,721 216,722 232,725 268,732 344,804 368,987 367,1085 1,1085 0,1020 1,743 150,725 168,722 185,721'],
  sel: [371, 722, 350, 364, '538,723 562,723 583,725 720,756 720,963 690,1052 642,1085 378,1085 371,926 378,738 519,724'],
  praline: [700, 720, 375, 366, '893,722 920,727 968,739 1074,870 1073,1085 701,1085 700,978 725,939 744,762 840,728 855,724 867,722'],
  sprout: [1086, 730, 353, 355],
};
// A painted face keeps its smile, so a mood is a mark beside the head: a heart when pleased, a huff when cross.
const MOOD = `<g class="f1">${pa('M99 37C66 18 94 1 101 15C115 3 131 25 99 37Z', '#ee4562', 'stroke="#fff4dd" stroke-width="3"')}</g>
<g class="f2">${pa('M97 12l4 8 7-6-2 9 10 1-8 6 5 9-10-3-4 9-3-10-10 2 6-9-8-5 10-1z', '#ce3346', 'stroke="#fff4dd" stroke-width="2"')}</g>`;
export function person(id, cls = '') {
  const [x, y, w, h, line] = PORTRAITS[id] ?? PORTRAITS.praline, k = 120 / Math.max(w, h);
  const cut = line ? ` style="clip-path:polygon(${line.split(' ').map(p => p.replace(',', 'px ') + 'px').join(',')}) fill-box"` : '';
  return svg(120, 128, `<svg x="${(120 - w * k) / 2}" y="${128 - h * k}" width="${w * k}" height="${h * k}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden"><image href="${sheetUrl('portraits')}" width="1448" height="1086"${cut}/></svg>${MOOD}`, `person ${cls}`);
}

// ---- pips ----------------------------------------------------------------------------------

const HUES = ['terracotta', 'honey', 'plum', 'rose', 'sky', 'moss'];

/** A pip: a painted body with a face drawn over it. CSS picks the face: idle, hungry, chew, cook, rest or full. */
export function pip(hue, cls = '') {
  const i = Math.max(0, HUES.indexOf(hue) < 0 ? 1 : HUES.indexOf(hue));
  const eyes = (y = 51) => `<g class="blink">${[33, 67].map(x => el(x, y, 6.800, 8.300, '#47201b') + el(x, y + 3, 4.700, 4, '#884320') + ci(x + 2, y - 3, 2.600, '#fff') + ci(x - 2, y + 3, 1.300, '#ffeacc')).join('')}</g>`;
  const shut = line('M31 50q6 5 12 0M57 50q6 5 12 0', 3);
  return svg(100, 104, `<g class="pipbody">
<svg width="100" height="104" viewBox="${45 + i % 3 * 480} ${14 + Math.floor(i / 3) * 498} 480 498" overflow="hidden"><image href="${sheetUrl('pips')}" width="1536" height="1024"/></svg>
<g class="glow">${el(50, 76, 20, 13, 'currentColor', 'stroke="#69331d" stroke-width="2"')}${pa('M36 74c4-6 12-8 18-7-6 1-12 4-14 9z', '#fff', 'opacity=".5"')}</g>
<g class="cheeks" fill="#f46255" opacity=".55">${el(24, 62, 8, 5, 'inherit')}${el(76, 62, 8, 5, 'inherit')}</g>
<g class="m-idle">${eyes()}${pa('M43 60q7 4 14 0-1 10-7 10t-7-10', '#9c3839')}${el(50, 67, 4, 2.300, '#ff9389')}${line('M41 59q4 6 9 1 5 5 9-1', 2.500)}</g>
<g class="m-hungry">${eyes(47)}${pa('M37 58h26c0 12-6 18-13 18s-13-6-13-18z', '#6d1530')}${pa('M42 70c3-4 13-4 16 0-2 4-5 6-8 6s-6-2-8-6z', '#f0808c')}${pa('M41 58h18v3.500H41z', '#fff')}</g>
<g class="m-chew">${line('M30 47l10 4-10 4M70 47l-10 4 10 4', 3)}${el(28, 63, 11, 9, '#fff1cf', 'opacity=".55"')}${el(72, 63, 11, 9, '#fff1cf', 'opacity=".55"')}${line('M43 63q3.500-4 7 0t7 0', 3)}</g>
<g class="m-cook">${shut}${ci(50, 61, 3.600, '#6d1530')}</g>
<g class="m-rest">${line('M31 49q6 6 12 0M57 49q6 6 12 0', 3)}${line('M43 60q7 6 14 0', 2.800)}</g>
<g class="m-full">${eyes()}${line('M44 63h12', 3)}${line('M29 41l12 3M71 41l-12 3', 2.600)}</g></g>`, `pip ${cls}`);
}

// ---- blocks, chocolates and small things ---------------------------------------------------

/** Face, edge and light of each block: what it bursts into when tapped. */
export const CRUMBS = {
  cream: ['#fff8e8', '#d9bf93', '#ffffff'],
  caramel: ['#f58b2b', '#b5520d', '#ffb765'],
  cocoa: ['#623027', '#2b0f0d', '#8a4d3f'],
};
/** An ingredient in its mould: a square tile, or a round one in Copper Kettle. `round` is the drop that flies to the kettle. */
export const block = (kind, round = false) => svg(60, 60, ingredient(kind, round || copper), 'block');
/** The square tile in either edition, for pictures of a mixer. */
export const square = kind => svg(60, 60, ingredient(kind, false), 'block');

export const TONES = {
  white: ['#fff1d8', '#d6b988', '#e4cb9d', '#fffdf6'], milk: ['#b56f3e', '#7a4020', '#90522b', '#dba270'],
  dark: ['#5c2b23', '#2c0f0e', '#41191a', '#9a5c4b'], gold: ['#ffcf45', '#bf7a0c', '#e39f1d', '#fff3b8'],
};
// Each shape is an outline plus the lines pressed into it, inside a 40 by 40 box.
export const SHAPES = {
  button: copper ? ['M20 2L26 13L38 15L29 24L31 36L20 30L9 36L11 24L2 15L14 13Z', 'M10 17L16 16L20 9L24 16L30 17M14 29L20 26L26 29'] : ['M20 5a15 15 0 1 1 0 30 15 15 0 0 1 0-30z', 'M20 10a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM17 17v.1M23 17v.1M17 23v.1M23 23v.1'],
  tile: ['M10 5h20a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V10a5 5 0 0 1 5-5z', 'M20 9v22M9 20h22'],
  leaf: ['M8 33C2 16 14 5 34 5c2 20-8 32-26 28z', 'M8 33C14 24 20 17 28 11M16 23l-3-7M21 18l-2-6M16 23l8 2M21 18l8 1'],
  shell: ['M20 34l-5-2-2-5C6 24 3 19 5 14c1-3 4-4 6-3 1-4 5-6 9-6s8 2 9 6c2-1 5 0 6 3 2 5-1 10-8 13l-2 5z', 'M20 31V10M17 30L11 14M23 30l6-16M15 28L7 18M25 28l8-10'],
  heart: ['M20 35C8 27 4 20 4 14c0-9 12-12 16-3 4-9 16-6 16 3 0 6-4 13-16 21z', 'M11 13c1-3 4-4 6-2'],
  pod: ['M7 33C1 22 10 6 33 6c3 0 3 3 2 5-5 18-16 28-28 22z', 'M9 31C14 18 22 11 33 8M13 32C22 28 29 20 33 9M8 26c1-7 6-13 14-17'],
  crown: ['M6 32L4 12l9 7 7-13 7 13 9-7-2 20c-8 3-20 3-28 0z', 'M8 27c8 2 16 2 24 0M20 18v.1M12 23v.1M28 23v.1'],
  bow: ['M20 16C14 8 5 7 4 11v17c1 4 10 3 16-4 6 7 15 8 16 4V11c-1-4-10-3-16 5z', 'M16 15h8v10h-8zM8 15l6 3M8 25l6-3M32 15l-6 3M32 25l-6-3'],
  rose: ['M20 5c6-2 11 2 12 7 5 4 5 11 0 15-1 6-7 9-12 7-5 2-11-1-12-7-5-4-5-11 0-15 1-5 6-9 12-7z', 'M20 20c-3-1-2-5 1-5 5 0 5 8-1 9-8 0-8-13 1-14 11 0 12 16 0 19-6 1-11-2-12-6'],
  castle: ['M7 35V22l3-2V7h5v4h3V7h4v4h3V7h5v13l3 2v13z', 'M17 34v-7c0-4 6-4 6 0v7M10 18h20M14 14v.1M26 14v.1'],
  swan: ['M6 27c0-5 3-6 7-6 5 0 4-4 2-8-2-5 3-9 8-7 3 1 4 4 3 6l-4 1c1 4 1 6 0 8 6-4 12-3 13-1 0 8-6 14-15 14-8 0-14-3-14-7z', 'M20 27c4 2 9 1 12-4M23 9v.1'],
  // The outlines of the six in moulds.webp, traced from the art.
  anchor: ['M18.7 4.8q1.5-.5 2.9.1 1.3.6 2 1.7.6 1.1-.2 4-.9 3 2.6 3 3.4-.1 4.2 1.1.8 1.1.1 2.2-.8 1.2-4.5 1.2-3.7 0-3.6 7 .1 7.1 1.5 7 1.4-.1 3.8-1.9 2.4-1.9 2.7-3 .3-1.2-1.2-2-1.6-.7-.1-3.1 1.6-2.4 3.2-2.2 1.6.3 2.8 3 1.2 2.8-.1 3.1-1.2.3-2 2.5-.9 2.2-2.7 4.1-1.8 1.9-3.9 3-2.1 1.1-4.3 1.5-2.1.4-4.1 0-1.9-.4-3.9-1.4-2-1.1-3.9-3.1-1.9-1.9-2.8-4-.8-2.2-2-2.6-1.3-.3-.1-3.1 1.1-2.8 1.9-3.2.8-.4 1.6-.2.8.1 2.4 2.6 1.6 2.4 0 3.1-1.5.8-1.2 2 .3 1.2 2.8 3 2.4 1.9 3.7 2 1.3 0 1.4-7 .1-7.1-3.6-7.1-3.7 0-4.4-1.3-.7-1.4.2-2.4.9-1 2.8-.6 1.9.3 3.3.1 1.5-.3.6-2.4-.9-2.2-.9-3.1.1-.9.8-2 .7-1.1 2.2-1.6z',
    'M20 18.5L20 33M12.5 16L27.5 16M18.3 8.7a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0'],
  butterfly: ['M22.6 7.4q2.6-1.9 3-1.1.5.8-.8 1.4-1.3.5-2.2 1.4-.8.9-.2 2.7.7 1.8 5-.9 4.3-2.7 5.7-2.6 1.4 0 2.3 1.1.9 1.2 1 3.1 0 2-.8 4.3-.8 2.4-3.2 4.9-2.3 2.6-1.2 4.8 1.2 2.2 1 3.6-.1 1.3-1 2.9-.9 1.5-2.4 2.5-1.5 1-2.6.7-1-.3-2.9-2.2-1.9-1.8-2.6-1.4-.7.4-1.7 0-1-.3-2.4 1.3-1.3 1.5-2.1 2.1-.7.5-1.5.4-.8-.1-2.7-1.9-1.9-1.9-2.3-3.8-.4-2 .8-4.2 1.1-2.2-1.4-4.9-2.4-2.6-3.1-5-.7-2.3-.7-4.3.1-2.1 1-3 .8-1 2.1-1.1 1.2-.1 2.7.5 1.5.6 4.4 2.7 2.8 2.1 3.6.6.9-1.6.1-2.6-.7-1.1-2.1-1.6-1.4-.6-1.3-1.3.2-.8.8-.8.6-.1 2.9 1.7 2.2 1.9 4.8 0z',
    'M20 15.5L20 32.5M27.5 20Q24.5 20 25 17.5Q26 15 28.5 13.5Q31 11.5 32.5 11.5Q34 11.5 34 14Q33.5 16.5 32 18.5Q31 20.5 27.5 20zM12.5 20Q15.5 20 15 17.5Q14 15 11.5 13.5Q9 11.5 7.5 11.5Q6 11.5 6 14Q6.5 16.5 8 18.5Q9 20.5 12.5 20zM24 28.5Q23.5 26 26 25.5Q28 25 29 27Q30 29 28.5 31.5Q27 33.5 25.5 32.5Q24 31 24 28.5zM16 28.5Q16.5 26 14 25.5Q12 25 11 27Q10 29 11.5 31.5Q13 33.5 14.5 32.5Q16 31 16 28.5z'],
  teapot: ['M19.4 7q1.1-.6 2 0 .9.6 1.1 2.1.2 1.6 2.2 2.9 2 1.4 3.7 4.3 1.7 2.9 2.4 2.7.6-.2 1.5-2.4 1-2.2 2.3-2.4 1.4-.3 1.8 0 .3.2-.4 3.4-.6 3.1-1.6 5.3-.9 2.2-4.1 5.4-3.2 3.2-3.7 4.7-.5 1.6-1.3 1.9-.8.4-5.5.2-4.8-.1-6.2-2.7-1.3-2.5-5.1-5-3.8-2.6-4.5-4.4-.6-1.8-.5-3.5.2-1.8 1.3-3.5 1.1-1.7 2.2-2.2 1.1-.4 3.7.1 2.5.5 3.4-.5.8-1.1 2.3-1.9 1.5-.8 1.7-2.4.2-1.5 1.3-2.1z',
    'M12.5 16Q20.5 19 28 16M20.5 29Q14.5 23.5 15.5 21.5Q16 19 18 20Q20.5 21 22.5 20Q24.5 19 25.5 21.5Q26 23.5 20.5 29'],
  balloon: ['M18.1 4.6q2.3-.3 4.5.1 2.2.4 3.8 1.2 1.5.9 3 2.7 1.4 1.8 2 3.8.5 2.1-.4 5-.9 2.9-4.3 7.3-3.5 4.3-3.6 5.7-.1 1.3.5 2.2.5 1 .2 2-.3 1-.8 1.8-.5.8-1.4 1-.8.1-2.3 0-1.4 0-2-.5-.5-.5-1-1.8-.4-1.2.1-2.3.6-1.1.5-2.3-.1-1.2-3.5-5.7-3.5-4.4-4.4-7.5-.9-3.2-.3-5.2.6-2.1 2-3.8 1.4-1.6 3.2-2.5 1.8-.9 4.2-1.2z',
    'M9.5 16.5Q20 20 30.5 16.5M16.5 5Q12 16 18.5 28.5M23.5 5Q28 16 21.5 28.5M16.5 33L23.5 33'],
  ship: ['M21.6 4.9q1.1-.2 2.9.3 1.9.4 2 .9 0 .5-1.1 1.5-1.2 1-.9 2.3.2 1.3 1 1.9.8.7 2.3.5 1.4-.2 4.2 4.2 2.8 4.3 3.3 6.6.5 2.3-.5 6-1.1 3.6.3 5.7 1.4 2-14.8 2.1-16.2.1-16.1-.5.2-.7 1.9-2.3 1.8-1.7 1.1-4.1-.7-2.3-2.2-5-1.5-2.6 0-2.6 1.4 0 2-.5.6-.4 1.3-2.1.7-1.7.8-3.8 0-2 .7-3.2.8-1.1 1.8-1.6 1-.4 2.7-.2 1.8.3 3.5-1.6 1.7-1.8 2.2-3.1.6-1.3 1.6-1.4z',
    'M6.5 28Q20 31 35.5 27M12.5 12L12.5 26M20.5 6.5L20.5 26M29 13.5L29 25.5M9 18Q12.5 16.5 16 18M16.5 16Q20.5 14.5 24.5 16'],
  tortoise: ['M7.7 7q1.3-.7 2.2-.3.9.4 1.3 2.2.5 1.8 2 3 1.5 1.3 3.9-.3 2.5-1.6 4.1-1.8 1.6-.3 3.9.4 2.3.7 4.2 2.6 1.9 1.8 4.2 7.7 2.4 5.8 2.7 7.8.3 2-2.2 2.1-2.4.2-3.1 2.4-.6 2.2-2.4 2.5-1.8.3-2.9 0-1-.3-1.2-2.4-.2-2.2-2-2.5-1.7-.4-2.9 0-1.1.3-1.7 2.6-.5 2.2-3.3 2.1-2.7-.1-2.9-3.4-.1-3.3-2-5.3-1.8-2-3.4-2.9-1.6-.9-2.2-2.2-.6-1.3-.3-4.1.2-2.8 1.4-4.7 1.2-1.9 1.3-3.3.1-1.5 1.3-2.2z',
    'M20 13L25.5 13L28 17.5L25.5 22L20 22L17.5 17.5zM11 24.5Q22 27.5 34.5 24.5M4.3 18.2a1.5 1.5 0 1 0 3.1 0a1.5 1.5 0 1 0 -3.1 0M9 18.2a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M6 21Q8 23 10.5 21'],
};
const OWN = { 4: '#e2476b', 5: '#5bb7b5', 6: '#ffd257' };
/** Pixel colour for a hand-drawn chocolate: 1 to 3 follow the chocolate's type, 4 to 6 are fixed. */
export const pixel = (n, tone) => OWN[n] ?? [null, tone[0], tone[3], tone[1]][n];

export function choc(design, type, { gold = false, filling = null, own = null } = {}) {
  const t = TONES[gold ? 'gold' : type] ?? TONES.milk;
  let body;
  if (own?.px && !Object.hasOwn(SHAPES, design)) body = sketch(own, gold ? 'golden' : type, t);
  else if (design === 'own' && own) {
    body = own.map((n, i) => n ? `<rect x="${2 + (i % 12) * 3}" y="${4 + (i / 12 | 0) * 3}" width="3.150" height="4.200" fill="${t[1]}"/>` : '').join('')
      + own.map((n, i) => n ? `<rect x="${2 + (i % 12) * 3}" y="${2 + (i / 12 | 0) * 3}" width="3.150" height="3.150" fill="${gold && n > 3 ? t[2] : pixel(n, t)}"/>` : '').join('');
  } else {
    // One painting for each mould; white, dark and golden batches are recoloured from it (see village/sprites.js).
    // 'plain' is any chocolate at all: the button, which the endless game has no mould for.
    const mould = design === 'star' || Object.hasOwn(SHAPES, design) ? design : 'button';
    body = sweet(copper && mould === 'button' && design !== 'plain' ? 'star' : mould, gold ? 'golden' : type);
  }
  if (filling && !gold) { const drizzle = 'M10 17q1-4 4 4t5-1 5 0 6 0'; body += line(drizzle, 4, '#571d1866') + line(drizzle, 2.800, filling); }
  if (gold) body += `<g class="shine">${pa('M31 4l1.600 4.400L37 10l-4.400 1.600L31 16l-1.600-4.400L25 10l4.400-1.600z', '#fff')}${pa('M9 25l1 2.600 2.600 1-2.600 1-1 2.600-1-2.600-2.600-1 2.600-1z', '#fff')}</g>`;
  return svg(40, 42, body, 'choc');
}

// Drawn stand-ins, used only for a name the painted sheets do not have.
const I = {
  paper: `<rect x="3" y="4" width="15" height="17" rx="1.500" fill="#fffaf0" stroke="#8f1c3d" stroke-width="1.800"/>` + pa('M18 8h3v11a2 2 0 0 1-3 1.500z', '#8f1c3d') + line('M6 8h9', 2.200, '#8f1c3d') + `<rect x="6" y="11.500" width="4" height="4" fill="#e2476b"/>` + line('M12 12h3M12 15h3M6 18h9', 1.400, '#8f1c3d'),
  seed: pa('M12 22c-5 0-7-4-7-7 0-4 3-8 7-11 4 3 7 7 7 11 0 3-2 7-7 7z', '#c98a4b') + pa('M12 4c4 3 7 7 7 11 0 3-2 7-7 7 4-5 4-12 0-18z', '#9a5b34') + line('M12 5c0-2 2-3.500 4.500-3.500', 2, '#76993a'),
  mute: pa('M4 9h4l6-5v16l-6-5H4z', 'currentColor') + line('M17.500 9.500l5 5M22.500 9.500l-5 5', 2.200, 'currentColor'),
  help: line('M8 8.500c0-5 8-5 8 0 0 3-4 3-4 6.500', 3, 'currentColor') + ci(12, 19.500, 1.900, 'currentColor'),
  coin: ci(12, 12.8, 10, '#b9720c') + ci(12, 11.500, 10, '#ffcb3d') + ci(12, 11.500, 7, '#f3ac22') + pa('M12 6.500l1.500 3.300 3.500.4-2.600 2.400.8 3.500-3.200-1.800-3.200 1.800.8-3.500L7 10.200l3.500-.4z', '#fff0b0'),
  star: pa('M12 1.500l3.200 6.700 7.300.9-5.400 5 1.400 7.300L12 17.800l-6.500 3.600 1.400-7.300-5.400-5 7.300-.9z', '#e39f1d') + pa('M12 1.500l3.200 6.700 7.300.9-5.400 4L12 16l-5.100-2.900-5.400-4 7.300-.9z', '#ffd44d') + pa('M12 1.500V11L8.800 8.200z', '#fff2b0'),
  heart: pa('M12 21.500C4 16 1.500 11.500 1.500 8 1.500 2.500 9 .8 12 6c3-5.200 10.500-3.500 10.500 2 0 3.500-2.500 8-10.500 13.500z', '#e2476b') + pa('M5 8c0-2.200 1.600-3.200 3.200-2.800', 'none', 'stroke="#ffb3c1" stroke-width="1.800" stroke-linecap="round"') + pa('M20 4c1.600 1 2.500 2.400 2.500 4 0 3.500-2.500 8-10.500 13.500C18 15.500 21.500 10 20 4z', '#b92c51'),
  gift: `<rect x="3" y="10" width="18" height="12" rx="1.500" fill="#e2476b"/><rect x="2" y="7" width="20" height="5" rx="1.200" fill="#f56a88"/><rect x="10" y="7" width="4" height="15" fill="#ffd77a"/>` + line('M12 7C8 7 6 5 7 3s4-1 5 4c1-5 4-6 5-4s-1 4-5 4z', 2, '#ffd77a'),
  watch: line('M12 2v3', 2.600, '#c98412') + ci(12, 14, 9, '#c98412') + ci(12, 13.300, 9, '#f3b83a') + ci(12, 13.300, 6.500, '#fffaf0') + line('M12 9.500v4l2.700 1.700', 1.800),
  mints: ci(8, 15.500, 6.500, '#c9e8ea') + ci(8, 14.500, 6.500, '#fff') + line('M4.500 11.500c3 0 5 2 5 6M8 8.500c4 0 6 3 6 6', 2, '#e2476b') + ci(17, 8.500, 5.500, '#c9e8ea') + ci(17, 7.700, 5.500, '#fff') + line('M14 5c3 0 5 2 5 6', 2, '#1d8f95'),
  ribbon: pa('M12 9C8 3 2 3 2 6v7c0 3 6 2 10-3 4 5 10 6 10 3V6c0-3-6-3-10 3z', '#e2476b') + pa('M10 11l-4 11 4-2 2 2zM14 11l4 11-4-2-2 2z', '#b92c51') + `<rect x="9.500" y="6.500" width="5" height="6" rx="1.600" fill="#ff8ba1"/>`,
  hat: pa('M12 2l7.500 18h-15z', '#7a5cc0') + pa('M12 2l7.500 18H13z', '#5f43a3') + line('M8.800 11l5.500 2.600M7 15.500l9.500 4', 2, '#ffd44d') + ci(12, 2.800, 2.600, '#ff8ba1') + pa('M3.500 19.500c5-2 12-2 17 0v2.500c-5-2-12-2-17 0z', '#ffd44d'),
  cream: pa('M8 3h8v3l2 3v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9l2-3z', '#fffaf0') + pa('M14 3h2v3l2 3v11a2 2 0 0 1-2 2h-3z', '#dfd2bd') + `<rect x="6" y="12" width="12" height="6" fill="#8fcbe0"/><rect x="7.500" y="1.500" width="9" height="3" rx="1" fill="#e2476b"/>`,
  cocoa: el(12, 12, 10, 7, '#7a4020', 'transform="rotate(-35 12 12)"') + line('M5 17c5 0 5-4 7-5s5-1 7-6', 2, '#41191a'),
  sugar: `<path d="M3 9l9-5 9 5v8l-9 5-9-5z" fill="#fff"/><path d="M12 14v8l9-5V9z" fill="#d9e4ea"/><path d="M3 9l9 5v8l-9-5z" fill="#eef4f7"/>`,
  sun: ci(12, 12, 6, '#ffcf45') + line('M12 1.500v2.500M12 20v2.500M1.500 12H4M20 12h2.500M4.600 4.600l1.800 1.800M17.600 17.600l1.800 1.800M4.600 19.400l1.800-1.800M17.600 6.400l1.800-1.800', 2.200, '#ffcf45'),
  moon: pa('M20 14.500A9 9 0 1 1 10 3a7.500 7.500 0 0 0 10 11.500z', '#ffe9a8'),
  pause: `<rect x="6" y="5" width="4.500" height="14" rx="1.500" fill="currentColor"/><rect x="13.500" y="5" width="4.500" height="14" rx="1.500" fill="currentColor"/>`,
  close: line('M6 6l12 12M18 6L6 18', 3.200, 'currentColor'),
  back: line('M14.500 5l-7 7 7 7', 3.200, 'currentColor'),
  check: line('M5 13l5 5 9-11', 3.400, 'currentColor'),
  lock: `<rect x="5" y="11" width="14" height="10" rx="2.500" fill="currentColor"/>` + line('M8 11V8a4 4 0 0 1 8 0v3', 2.400, 'currentColor'),
  book: pa('M4 4c3-1 6-1 8 1 2-2 5-2 8-1v15c-3-1-6-1-8 1-2-2-5-2-8-1z', 'currentColor') + line('M12 6v13', 1.600, '#fff3e2'),
  ledger: `<rect x="5" y="2.500" width="14.500" height="19" rx="2.500" fill="currentColor"/>` + line('M9 8h7M9 12h7M9 16h4', 1.800, '#fff3e2') + line('M7 2.500v19', 1.400, '#fff3e2'),
  sound: pa('M3 9h4l5-4v14l-5-4H3z', 'currentColor') + line('M15.500 9c1.500 2 1.500 4 0 6M18.500 6.500c3 3.500 3 7.500 0 11', 2, 'currentColor'),
  music: line('M9 17V5l10-2v12', 2.400, 'currentColor') + ci(6.500, 17.500, 3, 'currentColor') + ci(16.500, 15.500, 3, 'currentColor'),
  drain: line('M12 3v9M8 9l4 4 4-4', 2.800, 'currentColor') + line('M4 16c3 0 3 2.500 6 2.500s3-2.500 6-2.500 2 1 4 1.500', 2.400, 'currentColor'),
  crowd: ci(7, 9, 3.200, 'currentColor') + ci(17, 9, 3.200, 'currentColor') + ci(12, 7, 3.800, 'currentColor') + pa('M1.500 20c0-5 3-7 5.500-7 1 0 2 .3 3 1-2 1.500-2.500 3.500-2.500 6zM22.500 20c0-5-3-7-5.500-7-1 0-2 .3-3 1 2 1.500 2.500 3.500 2.500 6zM8 20c0-6 1.500-8 4-8s4 2 4 8z', 'currentColor'),
};
/** A small picture by name: a painted sprite where there is one. Toppings are drawn like the sweets they go on. */
export const icon = (name, cls = '') => svg(24, 24, TOPPING_ICONS[name] ?? (item(name) || (I[name] ?? '')), `icon ${cls}`);

/** Fitting `id`, as Otto sells it; the second step of a line has its own picture and wears two gold bars. */
export const gear = (id, step = 0) => svg(40, 40, fitting(id, step) + (step ? ci(33, 7, 6.500, '#8f1c3d') + line('M31 4.500v5M35 4.500v5', 1.900, '#ffd77a') : ''), 'gear');
