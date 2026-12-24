import { copper } from './edition.js';
import { fitting, ingredient, item, sweet } from './village/sprites.js';
import { sketch, TOPPING_ICONS } from './copper/sketch.js';

// Character portraits, animated pips, chocolates and interface icons.

const INK = '#2a1016';
const svg = (w, h, body, cls = '') => `<svg viewBox="0 0 ${w} ${h}" class="${cls}" aria-hidden="true" focusable="false">${body}</svg>`;
const line = (d, w = 2.4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const el = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const ci = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const pa = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;

// ---- people --------------------------------------------------------------------------------

// The illustrations have slightly different silhouettes. Clip each to its own
// bounds, then fit it uniformly in the same frame used by the queue and cards.
const portraits = new URL('./village/portraits.webp', import.meta.url).href;
const bounds = {
  nana: [1, 0, 370, 362], bram: [373, 0, 339, 362], otto: [721, 0, 357, 362], fern: [1091, 0, 349, 362],
  crumb: [0, 367, 371, 356], tock: [373, 367, 344, 356], pepper: [723, 365, 362, 359], blanche: [1110, 364, 332, 360],
  brine: [0, 727, 368, 359], sel: [370, 727, 348, 359], praline: [704, 727, 371, 359],
};
const reaction = `<g class="f1" transform="translate(81 5) scale(1.5)">${item('heart')}</g>
  <g class="f2" stroke="#fff4dd" stroke-width="2" fill="#ce3346">
  <path d="M97 12l4 8 7-6-2 9 10 1-8 6 5 9-10-3-4 9-3-10-10 2 6-9-8-5 10-1z"/></g>`;
export function person(id, cls = '') {
  const [x, y, w, h] = bounds[id];
  const scale = 120 / Math.max(w, h);
  // Keep the cropped viewport at the sprite's aspect ratio. Otherwise adjacent
  // ears and whiskers can appear in the letterbox space at the sides. Where two
  // frames overlap, cut along the gap, in pixels of the sheet: a percentage would
  // be taken from the whole sheet, not from this frame.
  const gap = { praline: [[16, 0], [100, 0], [100, 100], [0, 100], [0, 74], [9, 59], [9, 29]], sel: [[0, 0], [100, 0], [100, 67], [90, 80], [90, 100], [0, 100]] }[id];
  const cut = gap ? ` style="clip-path:polygon(${gap.map(([px, py]) => `${x + px * w / 100}px ${y + py * h / 100}px`).join(',')}) fill-box"` : '';
  return svg(120, 128, `<svg x="${(120 - w * scale) / 2}" y="${128 - h * scale}" width="${w * scale}" height="${h * scale}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden">
    <image href="${portraits}" width="1448" height="1086"${cut}/></svg>${reaction}`, `person ${cls}`);
}

// ---- pips ----------------------------------------------------------------------------------

const pipSheet = new URL('./village/pips.webp', import.meta.url).href;
const hues = ['terracotta', 'honey', 'plum', 'rose', 'sky', 'moss'];

/** Painted body and six live expressions, selected by the pip's current job. */
export function pip(hue, cls = '') {
  const i = hues.includes(hue) ? hues.indexOf(hue) : 1;
  const eyes = (y = 51) => `<g class="blink">${[33, 67].map(x =>
    el(x, y, 6.8, 8.3, '#47201b') + el(x, y + 3, 4.7, 4, '#884320') + ci(x + 2, y - 3, 2.6, '#fff') + ci(x - 2, y + 3, 1.3, '#ffeacc')
  ).join('')}</g>`;
  const shut = line('M31 50q6 5 12 0M57 50q6 5 12 0', 3);
  return svg(100, 104, `<g class="pipbody">
<svg width="100" height="104" viewBox="${45 + i % 3 * 480} ${14 + Math.floor(i / 3) * 498} 480 498" overflow="hidden">
  <image href="${pipSheet}" width="1536" height="1024"/>
</svg>
<g class="glow">${el(50, 76, 20, 13, 'currentColor', 'stroke="#69331d" stroke-width="2"')}${pa('M36 74c4-6 12-8 18-7-6 1-12 4-14 9z', '#fff', 'opacity=".5"')}</g>
<g fill="#f46255" opacity=".55"><ellipse cx="24" cy="62" rx="8" ry="5"/><ellipse cx="76" cy="62" rx="8" ry="5"/></g>
<g class="m-idle">${eyes()}${pa('M43 60q7 4 14 0-1 10-7 10t-7-10', '#9c3839')}${el(50,67,4,2.3,'#ff9389')}${line('M41 59q4 6 9 1 5 5 9-1', 2.5)}</g>
<g class="m-hungry">${eyes(47)}${pa('M37 58h26c0 12-6 18-13 18s-13-6-13-18z', '#6d1530')}${pa('M42 70c3-4 13-4 16 0-2 4-5 6-8 6s-6-2-8-6z', '#f0808c')}${pa('M41 58h18v3.500H41z', '#fff')}</g>
<g class="m-chew">${line('M30 47l10 4-10 4M70 47l-10 4 10 4', 3)}${el(28, 63, 11, 9, '#fff1cf', 'opacity=".55"')}${el(72, 63, 11, 9, '#fff1cf', 'opacity=".55"')}${line('M43 63q3.500-4 7 0t7 0', 3)}</g>
<g class="m-cook">${shut}${ci(50, 61, 3.600, '#6d1530')}</g>
<g class="m-rest">${line('M31 49q6 6 12 0M57 49q6 6 12 0', 3)}${line('M43 60q7 6 14 0', 2.800)}</g>
<g class="m-full">${eyes()}${line('M44 63h12', 3)}${line('M29 41l12 3M71 41l-12 3', 2.600)}</g></g>`, `pip ${cls}`);
}

// ---- blocks, chocolates and small things ---------------------------------------------------

// Face, edge and light for the crumbs that fly off a tapped ingredient.
export const CRUMBS = {
  cream: ['#fff8e8', '#d9bf93', '#ffffff'],
  cocoa: ['#623027', '#2b0f0d', '#8a4d3f'],
  caramel: ['#f58b2b', '#b5520d', '#ffb765'],
};
export const block = kind => svg(60, 60, ingredient(kind, copper), 'block');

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
    const mould = Object.hasOwn(SHAPES, design) ? design : 'button';
    body = sweet(copper && mould === 'button' ? 'star' : mould, gold ? 'golden' : type);
  }
  if (filling && !gold) {
    const drizzle = 'M10 17q1-4 4 4t5-1 5 0 6 0';
    body += line(drizzle, 4, '#571d1866') + line(drizzle, 2.8, filling);
  }
  if (gold) body += `<g class="shine">${pa('M31 4l1.600 4.400L37 10l-4.400 1.600L31 16l-1.600-4.400L25 10l4.400-1.600z', '#fff')}${pa('M9 25l1 2.600 2.600 1-2.600 1-1 2.600-1-2.600-2.600-1 2.600-1z', '#fff')}</g>`;
  return svg(40, 42, body, 'choc');
}

export const icon = (name, cls = '') => svg(24, 24, TOPPING_ICONS[name] ?? item(name), `icon ${cls}`);

/** Each second fitting has its own illustration and a pair of gold bars. */
export const gear = (id, step = 0) => svg(40, 40, fitting(id, step) + (step
  ? ci(33, 7, 6.5, '#8f1c3d') + line('M31 4.5v5M35 4.5v5', 1.9, '#ffd77a')
  : ''), 'gear');
