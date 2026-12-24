// The street, the shops and the views behind the screens. Colours that change at night are CSS
// variables; each building also has a second layer with its lit windows.

import { choc, pip } from './art.js';

const r = (x, y, w, h, fill, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const c = (x, y, q, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${fill}" ${extra}/>`;
const l = (d, w, stroke) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const place = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const inner = html => html.replace(/^<svg[^>]*>|<\/svg>$/g, '');

/** Striped awning with a scalloped edge. */
export function awning(x, y, w, h, n, a = '#c22e57', b = '#fff3e2') {
  const q = w / n;
  return Array.from({ length: n }, (_, i) => p(`M${x + i * q} ${y}h${q}v${h}a${q / 2} ${q / 2} 0 0 1 ${-q} 0z`, i % 2 ? b : a)).join('')
    + `<rect x="${x}" y="${y}" width="${w}" height="${h * 0.22}" fill="#5a1230" opacity=".22"/>`;
}

const LIT = '#ffd97a';
const HOUSES = {
  shop: [
    r(18, 38, 84, 84, '#f7a5b6') + r(76, 38, 26, 84, '#e48399') + p('M10 41L22 13h76l12 28z', '#8f1c3d') + p('M72 13h26l12 28H80z', '#6d1230') + r(20, 9, 80, 5, '#ffd77a', 2)
    + c(60, 28, 7.5, '#fff3e2') + c(60, 28, 5, '#7cc8d8') + r(28, 46, 64, 14, '#5a1230', 3) + [40, 50, 60, 70, 80].map((x, i) => c(x, 53, 3.2, ['#fff1d8', '#b56f3e', '#ffcf45', '#b56f3e', '#fff1d8'][i])).join('')
    + r(25, 84, 38, 26, '#fff3e2', 2) + r(28, 87, 32, 20, '#9fdbe4', 1) + r(28, 100, 32, 3, '#8a4b2c') + [34, 44, 54].map((x, i) => c(x, 97, 3.4, ['#5c2b23', '#ffcf45', '#b56f3e'][i])).join('')
    + r(70, 82, 23, 40, '#fff3e2', 3) + r(73, 85, 17, 37, '#1d8f95', 2) + r(76, 88, 11, 14, '#9fdbe4', 1) + c(86, 107, 1.6, '#ffd77a') + awning(15, 64, 90, 13, 9) + r(12, 119, 96, 5, '#d9b98f', 2),
    r(28, 87, 32, 13, LIT, 1) + r(76, 88, 11, 14, LIT, 1) + c(60, 28, 5, LIT)],
  pantry: [
    r(20, 52, 80, 70, '#fff0d6') + r(78, 52, 22, 70, '#ecd3ab') + l('M20 74h80M40 52v22M62 52v22M84 52v22M22 74l18-20M82 74L64 54', 3.4, '#9a5b34') + p('M8 56c8-22 26-38 52-42 26 4 44 20 52 42-10 5-20-3-26 1-8 5-18-2-26 1-8-3-18 4-26-1-6-4-16 4-26-1z', '#c9824a') + p('M74 18c20 7 32 20 38 38-10 5-20-3-26 1-3 2-6 2-9 2 4-14 3-30-3-41z', '#a9643a')
    + r(28, 84, 24, 20, '#9a5b34', 2) + r(31, 87, 18, 14, '#a8dfe4') + l('M40 87v14M31 94h18', 1.8, '#9a5b34') + p('M62 122V92c0-12 22-12 22 0v30z', '#1d8f95') + c(80, 107, 1.7, '#ffd77a') + r(66, 90, 14, 9, '#a8dfe4', 4)
    + p('M6 122c-2-14 2-20 10-20s13 6 11 20z', '#efe0c4') + p('M18 103c7 2 11 8 9 19h-9c3-6 3-13 0-19z', '#d6c19c') + l('M10 104c4 2 8 2 12 0', 2.4, '#b3244d') + p('M92 122c-1-11 2-16 9-16s11 5 10 16z', '#efe0c4') + l('M95 107c4 2 8 2 11 0', 2.2, '#1d8f95'),
    r(31, 87, 18, 14, LIT) + r(66, 90, 14, 9, LIT, 4)],
  atelier: [
    p('M22 122V50l54-26 24 18v80z', '#7fd0c8') + p('M76 24l24 18v80H76z', '#58b0aa') + p('M14 54L78 18l30 24-6 6-25-19-59 32z', '#7a3f8c') + p('M78 18l30 24-6 6-25-19z', '#5d2d6d') + p('M34 52l30-15v22H34z', '#fff3e2') + p('M37 53.500l24-12v15H37z', '#a8dfe4') + l('M49 47v10', 1.8, '#fff3e2')
    + r(30, 78, 20, 44, '#fff3e2', 3) + r(33, 81, 14, 41, '#e8714a', 2) + c(44, 104, 1.6, '#ffd77a') + r(58, 76, 32, 24, '#fff3e2', 2) + r(61, 79, 26, 18, '#a8dfe4', 1) + c(68, 90, 3.200, '#ffcf45') + p('M72 97l6-10 7 10z', '#c22e57')
    + c(26, 68, 3.200, '#c22e57') + c(94, 66, 4, '#ffcf45') + c(88, 112, 3, '#fff3e2') + c(56, 108, 3.400, '#7a5cc0')
    + l('M100 122l8-30 8 30M103 112h11', 2.800, '#8a4b2c') + r(98, 88, 21, 17, '#fffaf0', 1) + p('M100 103l7-9 4 4 3-3 3 8z', '#1d8f95'),
    p('M37 53.500l24-12v15H37z', LIT) + r(61, 79, 26, 18, LIT, 1)],
  sundries: [
    r(24, 62, 72, 60, '#7fb0d6') + r(76, 62, 20, 60, '#5f90b8') + [72, 84, 96, 108].map(y => l(`M24 ${y}h72`, 1.300, '#6b9fc8')).join('') + p('M6 62c6-30 28-46 54-46s48 16 54 46z', '#c9493f') + p('M76 19c22 6 34 21 38 43H88c2-16-2-32-12-43z', '#a33430') + l('M60 16v46M36 24c-6 10-8 24-8 38M84 24c6 10 8 24 8 38', 2.400, '#e87c6a') + r(4, 58, 112, 7, '#fff3e2', 3)
    + r(32, 78, 22, 20, '#fff3e2', 2) + c(43, 88, 7, '#a8dfe4') + l('M43 81v14M36 88h14', 1.600, '#fff3e2') + r(64, 78, 22, 44, '#fff3e2', 2) + r(67, 81, 16, 41, '#33476f', 1) + c(80, 103, 1.600, '#ffd77a')
    + l('M96 70c10 0 12 4 12 10', 2.400, '#5a3a2a') + p('M103 80h10l2 12h-14z', '#ffd77a') + r(5, 98, 17, 24, '#9a5b34', 4) + l('M5 105h17M5 114h17', 2.200, '#e2c08d') + c(102, 114, 8, '#fff3e2') + c(102, 114, 4, '#c9493f'),
    c(43, 88, 7, LIT) + p('M103 80h10l2 12h-14z', '#fff0a8')],
  clock: [
    p('M36 122L42 34h36l6 88z', '#f3dcb8') + p('M66 34h12l6 88H66z', '#d9bb8d') + p('M34 36L60 2l26 34z', '#1d7f8c') + p('M60 2l26 34H66z', '#14616c') + l('M60 2v-1', 3, '#ffd77a') + r(36, 33, 48, 6, '#fff3e2', 2)
    + c(60, 57, 15.500, '#8f1c3d') + c(60, 57, 12.500, '#fffaf0') + l('M60 57V48M60 57l6 4', 2.400, '#2a1016') + [0, 1, 2, 3].map(i => c(60 + 10 * Math.sin(i * Math.PI / 2), 57 - 10 * Math.cos(i * Math.PI / 2), 1.100, '#8f1c3d')).join('')
    + p('M54 90c0-9 12-9 12 0v8H54z', '#8a6a4a') + p('M52 122v-12c0-10 16-10 16 0v12z', '#8f1c3d') + c(64.500, 114, 1.300, '#ffd77a') + r(28, 118, 64, 6, '#d9bb8d', 2) + l('M40 82h7M72 80h8M39 100h7M74 98h8', 2.200, '#e0c293'),
    c(60, 57, 12.500, LIT) + l('M60 57V48M60 57l6 4', 2.400, '#2a1016') + p('M54 90c0-9 12-9 12 0v8H54z', LIT)],
  nursery: [
    p('M22 60h76l-10 62H32z', '#d9683f') + p('M76 60h22l-10 62H74z', '#b54e2b') + r(16, 50, 88, 15, '#e8794f', 4) + p('M78 50h22a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4H78z', '#c25933')
    + l('M60 50V26', 4, '#5f7a2c') + p('M60 30C52 8 30 4 16 14c6 18 28 24 44 16z', '#8fb54a') + p('M60 30C46 28 30 24 16 14c6 18 28 24 44 16z', '#76993a') + p('M60 26C64 4 88-2 104 8 98 26 76 34 60 26z', '#a5c95d') + p('M60 26C76 22 92 18 104 8 98 26 76 34 60 26z', '#86aa44') + p('M58 40c-10-6-22-4-28 4 8 8 22 6 28-4z', '#a5c95d')
    + c(60, 96, 17, '#fff3e2') + p('M46 122V96a14 14 0 0 1 28 0v26z', '#7a4020') + c(70, 106, 1.600, '#ffd77a') + c(37, 82, 6.500, '#fff3e2') + c(37, 82, 4.500, '#a8dfe4') + c(83, 82, 6.500, '#fff3e2') + c(83, 82, 4.500, '#a8dfe4') + p('M8 122c0-10 4-13 8-13s8 3 8 13z', '#f4b53a') + l('M16 109c0-4 2-6 5-7', 2, '#5f7a2c') + c(13.500, 116, 1, '#2a1016') + c(18.500, 116, 1, '#2a1016'),
    c(37, 82, 4.500, LIT) + c(83, 82, 4.500, LIT) + c(60, 97, 6, LIT)],
  dairy: [
    p('M18 122V62l42-34 42 34v60z', '#fffaf0') + p('M80 44l22 18v60H80z', '#e3dccf') + p('M8 66L60 22l52 44-6 7-46-39-46 39z', '#3f8fc4') + p('M60 22l52 44-6 7-46-39z', '#2f719e') + c(60, 56, 8, '#3f8fc4') + c(60, 56, 5.500, '#a8dfe4')
    + r(40, 78, 40, 44, '#c22e57', 2) + l('M42 80l36 40M78 80l-36 40', 3, '#fffaf0') + `<rect x="40" y="78" width="40" height="44" rx="2" fill="none" stroke="#fffaf0" stroke-width="3"/>` + r(24, 84, 10, 14, '#a8dfe4', 1) + r(87, 84, 10, 14, '#8cc6cc', 1)
    + p('M4 122V108c0-4 3-4 3-8h10c0 4 3 4 3 8v14z', '#c5ced6') + p('M14 100h3c0 4 3 4 3 8v14h-7c2-7 2-15 1-22z', '#9eabb6') + r(5, 97, 14, 4, '#aeb9c3', 2),
    c(60, 56, 5.500, LIT) + r(24, 84, 10, 14, LIT, 1) + r(87, 84, 10, 14, LIT, 1)],
  glasshouse: [
    p('M10 122V74C10 40 32 22 60 22s50 18 50 52v48z', '#c8f0ea') + p('M84 28c17 8 26 24 26 46v48H84c8-28 8-66 0-94z', '#a3dcd5') + p('M26 122c-4-26 4-40 12-44 10 6 14 22 10 44z', '#6fae5a') + p('M46 122c-4-34 6-56 16-62 12 10 18 34 12 62z', '#4f9450') + p('M72 122c-2-22 6-34 14-38 9 6 12 20 9 38z', '#86bf62') + p('M53 82c5-1 8 3 7 9-5 0-8-4-7-9zM70 96c5 0 8 4 6 9-5-1-7-5-6-9zM36 98c4 0 7 4 5 8-4 0-6-4-5-8z', '#f08a2c')
    + `<g fill="none" stroke="#fffaf0" stroke-width="3.200"><path d="M10 122V74C10 40 32 22 60 22s50 18 50 52v48M60 22v100M10 76h100M30 34c-3 12-4 24-4 88M90 34c3 12 4 24 4 88M14 58c30-6 62-6 92 0"/></g>` + r(56, 10, 8, 12, '#fffaf0', 2) + c(60, 9, 4, '#ffd77a') + r(6, 117, 108, 7, '#d9b98f', 2) + r(50, 92, 20, 30, '#fffaf0', 2) + r(53, 95, 14, 27, '#8fd6cc', 1),
    `<path d="M10 122V74C10 40 32 22 60 22s50 18 50 52v48z" fill="${LIT}" opacity=".42"/>` + r(53, 95, 14, 27, LIT, 1)],
  quay: [
    p('M0 106c10-5 20-5 30 0s20 5 30 0 20-5 30 0 20 5 30 0v20H0z', '#4aa3c7') + r(55, 12, 5, 80, '#8a4b2c', 2) + p('M63 18l36 56H63z', '#fff3e2') + p('M63 18l36 56H87c-4-21-12-40-24-56z', '#e6d6bc') + p('M55 12L38 18.500 55 25z', '#ffcf45')
    + awning(13, 56, 40, 11, 4, '#1d8f95') + l('M15.500 66v25M50.500 66v25', 2.600, '#8a4b2c') + r(20, 77, 13, 14, '#c9824a', 2) + l('M20 84h13M26.500 77v14', 1.600, '#8a4b2c') + r(36, 75, 12, 16, '#a9643a', 4) + l('M36 80h12M36 86h12', 1.600, '#5a3a2a')
    + p('M10 91h100l-11 21c-2 3-4 4-8 4H31c-4 0-7-2-9-5z', '#8f1c3d') + p('M88 91h22l-11 21c-2 3-4 4-8 4h-9c4-8 6-16 6-25z', '#6d1230') + r(10, 89, 100, 5.500, '#fff3e2', 2.500) + c(78, 103, 3.600, '#ffe9a8') + c(64, 103.500, 3.600, '#ffe9a8')
    + p('M0 114c10-5 20-5 30 0s20 5 30 0 20-5 30 0 20 5 30 0v12H0z', '#6fbcd8') + l('M10 120c5-2.500 9-2.500 14 0M54 121c5-2.500 9-2.500 14 0M94 119.500c5-2.500 9-2.500 14 0', 1.800, '#c8ecf4'),
    c(78, 103, 3.600, LIT) + c(64, 103.500, 3.600, LIT) + c(57.500, 9, 4.500, LIT)],
};
export const HOUSE_IDS = Object.keys(HOUSES);

export const house = id => `<span class="house" aria-hidden="true"><svg viewBox="0 0 120 126" class="day">${HOUSES[id][0]}</svg><svg viewBox="0 0 120 126" class="lit">${HOUSES[id][1]}</svg></span>`;

const tree = (x, y, s, kind = 0) => place(x, y, s, kind
  ? r(-3, -20, 6, 20, 'var(--trunk)') + c(0, -38, 19, 'var(--bloom)') + c(-13, -28, 12, 'var(--bloom)') + c(13, -28, 12, 'var(--bloom2)') + c(7, -40, 13, 'var(--bloom2)')
  : r(-3, -14, 6, 14, 'var(--trunk)') + p('M0-62c13 16 19 32 19 41 0 8-8 11-19 11s-19-3-19-11c0-9 6-25 19-41z', 'var(--tree)') + p('M0-62c13 16 19 32 19 41 0 8-8 11-19 11 9-14 9-34 0-52z', 'var(--tree2)'));
const lamp = (x, y, s) => place(x, y, s, r(-1.800, -46, 3.600, 46, 'var(--iron)') + r(-6, -3, 12, 4, 'var(--iron)', 2) + p('M-6-60h12l-2.500 15h-7z', 'var(--lamp)') + p('M-8-60l8-7 8 7z', 'var(--iron)') + `<circle cx="0" cy="-53" r="22" fill="#ffe08a" opacity="var(--glow)"/>`);
const cloud = (x, y, s) => place(x, y, s, `<g fill="var(--cloud)">${c(0, 0, 14, 'inherit')}${c(17, -7, 18, 'inherit')}${c(37, 0, 14, 'inherit')}${r(-6, 0, 50, 14, 'inherit', 7)}</g>`.replaceAll('fill="inherit"', ''));

/** Where each place stands, as shares of the picture, with a size. */
export const SPOTS = {
  tall: { glasshouse: [0.2, 0.245, 0.8], clock: [0.52, 0.215, 0.86], dairy: [0.83, 0.262, 0.8], atelier: [0.17, 0.46, 0.92], nursery: [0.83, 0.475, 0.9], sundries: [0.8, 0.7, 1], pantry: [0.19, 0.69, 1], shop: [0.5, 0.815, 1.28], quay: [0.855, 0.915, 0.84] },
  wide: { glasshouse: [0.11, 0.4, 0.9], clock: [0.34, 0.345, 1.02], dairy: [0.62, 0.36, 0.9], atelier: [0.87, 0.415, 0.98], nursery: [0.14, 0.755, 1.06], pantry: [0.335, 0.795, 1.1], shop: [0.575, 0.83, 1.46], sundries: [0.84, 0.775, 1.1], quay: [0.905, 0.992, 0.86] },
};

/** The lane from above and in front. Returns the picture only; the places are buttons on top of it. */
let sceneId = 0;
export function townScene(w, h) {
  const id = `sky${++sceneId}`;
  const tall = h > w, X = v => v * w, Y = v => v * h, top = tall ? 0.17 : 0.24;
  const band = (y0, bump, col) => p(`M0 ${Y(y0)}C${X(.2)} ${Y(y0 - bump)} ${X(.34)} ${Y(y0 + bump * .7)} ${X(.52)} ${Y(y0 - bump * .2)}S${X(.84)} ${Y(y0 - bump)} ${w} ${Y(y0 - bump * .1)}V${h}H0z`, col);
  const lane = tall
    ? `M${X(.5)} ${h}C${X(.52)} ${Y(.9)} ${X(.4)} ${Y(.845)} ${X(.42)} ${Y(.78)}S${X(.62)} ${Y(.7)} ${X(.58)} ${Y(.62)}S${X(.36)} ${Y(.55)} ${X(.4)} ${Y(.46)}S${X(.6)} ${Y(.38)} ${X(.53)} ${Y(.3)}S${X(.5)} ${Y(.24)} ${X(.52)} ${Y(.2)}`
    : `M${X(.5)} ${h}C${X(.47)} ${Y(.93)} ${X(.42)} ${Y(.9)} ${X(.45)} ${Y(.8)}S${X(.56)} ${Y(.62)} ${X(.48)} ${Y(.52)}S${X(.36)} ${Y(.44)} ${X(.35)} ${Y(.33)}`;
  const side = tall
    ? `M${X(.42)} ${Y(.78)}C${X(.36)} ${Y(.75)} ${X(.26)} ${Y(.73)} ${X(.14)} ${Y(.73)}M${X(.58)} ${Y(.68)}C${X(.66)} ${Y(.73)} ${X(.74)} ${Y(.74)} ${X(.86)} ${Y(.74)}M${X(.4)} ${Y(.5)}C${X(.32)} ${Y(.5)} ${X(.26)} ${Y(.495)} ${X(.12)} ${Y(.5)}M${X(.47)} ${Y(.535)}C${X(.58)} ${Y(.52)} ${X(.72)} ${Y(.515)} ${X(.9)} ${Y(.515)}M${X(.52)} ${Y(.29)}C${X(.62)} ${Y(.3)} ${X(.74)} ${Y(.295)} ${X(.86)} ${Y(.295)}M${X(.52)} ${Y(.28)}C${X(.42)} ${Y(.285)} ${X(.32)} ${Y(.28)} ${X(.16)} ${Y(.28)}`
    : `M${X(.45)} ${Y(.8)}C${X(.38)} ${Y(.83)} ${X(.24)} ${Y(.82)} ${X(.08)} ${Y(.81)}M${X(.46)} ${Y(.84)}C${X(.6)} ${Y(.9)} ${X(.74)} ${Y(.84)} ${X(.92)} ${Y(.83)}M${X(.49)} ${Y(.54)}C${X(.6)} ${Y(.5)} ${X(.74)} ${Y(.49)} ${X(.93)} ${Y(.475)}M${X(.46)} ${Y(.5)}C${X(.34)} ${Y(.49)} ${X(.24)} ${Y(.47)} ${X(.06)} ${Y(.46)}`;
  const lw = tall ? 1 : 1.250;
  // The cove runs off the bottom of the picture (the scene lets it overflow), so the water has no hard edge.
  const below = h + 90, shore = (x0, a, b, c, d, e) => `M${X(x0)} ${below}V${h}C${X(a[0])} ${Y(a[1])} ${X(b[0])} ${Y(b[1])} ${X(c[0])} ${Y(c[1])}S${X(d[0])} ${Y(d[1])} ${w} ${Y(e)}V${below}z`;
  const cove = tall
    ? [shore(.6, [.62, .93], [.68, .86], [.8, .845], [.95, .8], .81), shore(.66, [.67, .94], [.72, .885], [.82, .87], [.95, .83], .84)]
    : [shore(.7, [.715, .955], [.77, .915], [.86, .905], [.96, .875], .878), shore(.74, [.755, .965], [.8, .94], [.87, .93], [.96, .905], .908)];
  const T = tall
    ? [[.36, .262, .62, 0], [.68, .25, .6, 1], [.05, .3, .62, 0], [.97, .33, .66, 1], [.05, .38, .7, 1], [.7, .37, .72, 0], [.34, .4, .7, 0], [.96, .57, .85, 0], [.05, .56, .85, 0], [.36, .6, .8, 1], [.66, .58, .82, 0], [.04, .79, 1, 1], [.97, .8, 1, 0], [.2, .8, .95, 0], [.78, .815, 1, 1]]
    : [[.2, .36, .8, 0], [.25, .4, .72, 1], [.45, .37, .8, 1], [.52, .34, .7, 0], [.73, .37, .8, 0], [.77, .41, .76, 1], [.98, .45, .9, 0], [.02, .45, .9, 1], [.03, .66, 1.100, 0], [.25, .6, 1, 1], [.4, .62, .95, 0], [.68, .6, 1, 0], [.73, .66, 1.050, 1], [.97, .68, 1.150, 1], [.025, .92, 1.300, 0], [.43, .97, 1.200, 1], [.665, .97, 1.300, 0]];
  return `<svg viewBox="0 0 ${w} ${h}" class="scene" aria-hidden="true">
<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient></defs>
<rect width="${w}" height="${Y(top + .12)}" fill="url(#${id})"/>
<g class="stars">${Array.from({ length: 26 }, (_, i) => c(X((i * 0.381966) % 1), Y(((i * 0.271) % 1) * top), i % 4 ? 1.1 : 1.8, '#fff')).join('')}</g>
${c(X(.82), Y(top * .42) + 36, tall ? 21 : 28, 'var(--orb)')}
${cloud(X(.13), Y(top * .42) + 32, tall ? .8 : 1.1)}${cloud(X(tall ? .66 : .56), Y(top * .26) + (tall ? 64 : 40), tall ? .55 : .9)}
${band(top, .035, 'var(--hill1)')}${band(top + .055, .028, 'var(--hill2)')}${band(tall ? .36 : .47, .03, 'var(--hill3)')}${band(tall ? .57 : .62, .028, 'var(--hill4)')}${band(tall ? .8 : .86, .02, 'var(--hill5)')}
${p(cove[0], 'var(--sand)')}${p(cove[1], 'var(--sea)')}${l(side, 12 * lw, 'var(--lane2)')}${l(lane, 25 * lw, 'var(--lane2)')}${l(side, 8 * lw, 'var(--lane)')}${l(lane, 19 * lw, 'var(--lane)')}
${T.map(([x, y, s, k]) => tree(X(x), Y(y), s * (tall ? .74 : .9), k)).join('')}
${(tall ? [[.3, .755, .7], [.68, .655, .66], [.29, .515, .6], [.66, .5, .6]] : [[.245, .845, 1], [.71, .87, 1.050], [.41, .545, .8], [.7, .5, .8]]).map(([x, y, s]) => lamp(X(x), Y(y), s)).join('')}
</svg>`;
}

/** What you see over the counter: the lane outside. Night comes with the CSS variable --dusk, 0 to 1. */
export function streetScene() {
  const row = [[-20, 62, 84, '#f7c6b4', '#8f5a3c'], [58, 78, 66, '#9fd3cd', '#33476f'], [120, 58, 78, '#fbe3b9', '#a3443f'], [194, 84, 70, '#c9b4e2', '#5d2d6d'], [260, 64, 76, '#f4a9b5', '#7d1838'], [332, 80, 82, '#b8dcec', '#2f719e'], [410, 60, 70, '#fbe3b9', '#8f5a3c'], [476, 76, 90, '#f7c6b4', '#33476f']];
  const wins = [];
  const houses = row.map(([x, h, w, wall, roof]) => {
    const y = 190 - h - 34, out = p(`M${x - 5} ${y + 2}L${x + w * .5} ${y - 26}L${x + w + 5} ${y + 2}z`, roof) + r(x, y, w, h + 34, wall) + r(x + w * .74, y, w * .26, h + 34, 'rgba(60,20,50,.12)');
    for (const [k, q] of [[.16, 14], [.52, 14], [.16, 46], [.52, 46]]) if (q < h + 6) wins.push(r(x + w * k, y + q, w * .22, 17, '#fff', 2));
    return out;
  }).join('');
  return `<svg viewBox="0 0 540 190" preserveAspectRatio="xMidYMax slice" class="street" aria-hidden="true">
${p('M0 96c60-34 120-30 180-8s120 6 180-14 130-14 180 10v110H0z', '#8fcbb4')}${p('M0 120c80-26 150-10 230-6s190-26 310 2v80H0z', '#6fb79b')}${houses}
<g fill="#dff4f6">${wins.join('').replaceAll('fill="#fff"', '')}</g>
<rect width="540" height="190" fill="#2b1650" style="opacity:calc(var(--dusk) * .58)"/>
<g fill="${LIT}" style="opacity:var(--dusk)">${wins.join('').replaceAll('fill="#fff"', '')}</g>
${r(0, 170, 540, 20, '#e8cda4')}<rect y="170" width="540" height="20" fill="#2b1650" style="opacity:calc(var(--dusk) * .5)"/></svg>`;
}

/** The front of the shop on the title screen, 390 by 430. */
export function shopFront() {
  const stand = (x, y, w, list) => l(`M${x} ${y}h${w}`, 4, '#e2a93b') + l(`M${x + w / 2} ${y}v14`, 3, '#c98412') + list.map(([d, t, g], i) => place(x + 3 + i * (w - 6) / list.length, y - 25, (w - 6) / list.length / 42, inner(choc(d, t, { gold: g })))).join('');
  return `<svg viewBox="0 0 390 430" class="front" aria-hidden="true">
${r(26, 74, 338, 340, '#f7a5b6')}${r(300, 74, 64, 340, '#eb8ea2')}${p('M12 78L44 14h302l32 64z', '#8f1c3d')}${p('M286 14h60l32 64h-70z', '#6d1230')}${r(38, 6, 314, 12, '#ffd77a', 4)}${r(18, 74, 354, 12, '#fff3e2', 4)}
${[108, 195, 282].map(x => p(`M${x - 23} 68V46c0-28 46-28 46 0v22z`, '#fff3e2') + p(`M${x - 16} 66V47c0-19 32-19 32 0v19z`, '#7cc8d8') + p(`M${x - 16} 66V47c0-6 3-10 7-12l14 31z`, '#a9e2ec') + l(`M${x} 32v34`, 2.500, '#fff3e2')).join('')}
${[60, 128, 262, 330].map(x => r(x - 5, 92, 10, 60, '#fbc3cd', 5)).join('')}
${r(38, 206, 196, 176, '#fff3e2', 8)}${r(48, 216, 176, 150, '#ffe3a8', 4)}${p('M48 216h176v60C160 300 100 250 48 300z', '#fff0c9')}
${stand(62, 268, 66, [['shell', 'white'], ['heart', 'milk'], ['button', 'dark']])}${stand(140, 254, 74, [['rose', 'milk'], ['crown', 'milk', true], ['bow', 'dark']])}
${r(48, 326, 176, 40, '#b3244d')}${r(48, 326, 176, 7, '#8f1c3d')}${stand(56, 326, 88, [['leaf', 'milk'], ['tile', 'white'], ['pod', 'dark'], ['button', 'milk']])}
${place(152, 262, .66, `<g class="pip idle">${inner(pip('honey'))}</g>`)}
<path d="M58 226l40 0-34 60z" fill="#fff" opacity=".45"/><rect x="48" y="216" width="176" height="150" rx="4" fill="none" stroke="#fff3e2" stroke-width="6"/>
${r(252, 206, 96, 208, '#fff3e2', 8)}${r(261, 215, 78, 199, '#1d8f95', 4)}${r(314, 215, 25, 199, '#14737c', 4)}${r(270, 226, 60, 84, '#ffe3a8', 3)}${p('M270 226h34l-34 52z', '#fff6dc')}${r(270, 330, 60, 66, '#14737c', 3)}${c(330, 322, 5, '#ffd77a')}
${l('M286 240l14-12 14 12', 2, '#8a4b2c')}${r(276, 240, 48, 24, '#fffaf0', 4)}<text x="300" y="258" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="800" font-size="16" fill="#8f1c3d">Open</text>
${awning(26, 160, 338, 34, 13)}
${[[30, 392], [208, 392]].map(([x, y]) => p(`M${x} ${y}h52l-6 26H${x + 6}z`, '#d9683f') + p(`M${x + 36} ${y}h16l-6 26H${x + 34}z`, '#b54e2b') + [[8, -6, '#ff7d96'], [20, -13, '#ffcf45'], [32, -7, '#fff3e2'], [44, -11, '#ff7d96']].map(([a, b, k]) => l(`M${x + a} ${y}V${y + b}`, 2.500, '#5f7a2c') + c(x + a, y + b, 6.500, k) + c(x + a, y + b, 2.300, '#b9720c')).join('')).join('')}
${r(0, 412, 390, 18, '#e8cda4')}${r(238, 404, 124, 12, '#fff3e2', 3)}</svg>`;
}
