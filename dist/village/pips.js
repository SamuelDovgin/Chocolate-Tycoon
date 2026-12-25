// The pips. Every pose is painted: pips.webp is cut from the two pose sheets in docs/ by tools/pips.py. What depends on
// the batch is drawn here, over the pose: the mix that pours from the pipe, the mouthful, and the finished chocolate.
// Lengths are in pixels of those pose sheets: x from the middle of the pip, y from the floor, and up is negative.

const sheet = new URL('./pips.webp', import.meta.url).href;
const CELL = [420, 339], COLUMNS = 7;                      // pixels of pips.webp, three to one of a pose sheet
const PLACE = 'x="-70" y="-111" width="140" height="113"'; // where such a cell goes

/** The poses in the order of the sheet. From `pop` on the head has no tuft, because a chocolate sits there. */
export const POSES = ['idle', 'smile', 'ooh', 'open', 'wide', 'stuffed', 'chew', 'drip', 'squash', 'settle', 'stretch', 'hop', 'flat', 'dizzy', 'weary',
  'beg', 'shout', 'lick', 'pop', 'catch', 'cheer', 'hooray', 'yum', 'proud', 'content', 'drowsy', 'offer'];
/** How high the bare heads are. A chocolate sits so far below that line, over the forehead. */
const HEAD = { pop: -61, catch: -70, cheer: -84, hooray: -84, yum: -84, proud: -84, content: -84, drowsy: -74, offer: -84 }, SEATED = 20;

// These keys are stored in saves and inherited by new pips. Honey is the painted yellow itself. The others are apricot,
// cream, pink, lemon and caramel: gentle tints that leave white, ink and the red of the mouth as they are.
const TINTS = {
  terracotta: '.99 0 .01 0 0 .05 .59 .36 0 0 .02 -.1 1.08 0 0 0 0 0 1 0', honey: null,
  plum: '.99 -.02 .03 0 0 0 1.09 -.09 0 0 -.11 .8 .31 0 0 0 0 0 1 0', rose: '.99 .02 -.01 0 0 .04 .69 .27 0 0 -.08 .68 .4 0 0 0 0 0 1 0',
  sky: '.99 .02 -.01 0 0 -.01 1.22 -.21 0 0 -.04 .29 .75 0 0 0 0 0 1 0', moss: '1.02 -.38 .36 0 0 .08 .46 .46 0 0 .06 -.33 1.27 0 0 0 0 0 1 0',
};
export const HUES = Object.keys(TINTS);

/** The inside of the widest mouth, along the lip. */
const MOUTH = [[-1.3, -71.2], [10.3, -70.2], [17, -68.2], [24.3, -64.2], [30.3, -58.8], [34.3, -52.8], [37.7, -45.2], [37.7, -36.8], [33.7, -30.8], [30, -28.8], [25, -27.8], [20, -27.8],
  [4.7, -30.2], [-4, -30.2], [-20, -27.8], [-25.7, -27.8], [-31, -29.2], [-35.3, -32.5], [-37.7, -37.2], [-37.3, -44.2], [-33.7, -53.5], [-29.7, -59.2], [-24, -64.2], [-18, -67.5], [-11, -69.8]];

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const soft = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const quick = x => 1 - (1 - clamp(x)) ** 3;
const arc = x => 4 * clamp(x) * (1 - clamp(x));             // up and down again
const n1 = x => Math.round(x * 10) / 10;

/** A smooth line through points. */
function curve(p, closed = false) {
  const n = p.length, at = i => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)], far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  let d = `M${n1(p[0][0])} ${n1(p[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)], len = far(b, c), k = len / 3 / (far(a, b) + len || 1), m = len / 3 / (len + far(c, e) || 1);
    d += `C${n1(b[0] + (c[0] - a[0]) * k)} ${n1(b[1] + (c[1] - a[1]) * k)} ${n1(c[0] - (e[0] - b[0]) * m)} ${n1(c[1] - (e[1] - b[1]) * m)} ${n1(c[0])} ${n1(c[1])}`;
  }
  return closed ? d + 'z' : d;
}
const points = text => text.split(' ').map(p => p.split(',').map(Number));

/** What the drawings on a page share: the tints and the edge of the mouth. */
export const pipDefs = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${HUES.filter(h => TINTS[h]).map(h =>
  `<filter id="pip-${h}" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" ${PLACE}><feColorMatrix values="${TINTS[h]}"/></filter>`).join('')}<clipPath id="pip-mouth"><path d="${curve(MOUTH, true)}"/></clipPath></defs></svg>`;

// ---- a pip that only looks at you ----------------------------------------------------------

const cell = pose => { const i = Math.max(0, POSES.indexOf(pose)); return `${i % COLUMNS * CELL[0]} ${Math.floor(i / COLUMNS) * CELL[1]} ${CELL[0]} ${CELL[1]}`; };
/** One pose. The tint covers just that, so that a phone has little to repaint. */
const figure = (pose, hue, cls = '') => {
  const cut = `<svg ${PLACE} viewBox="${cell(pose)}" overflow="hidden" class="${cls}"><image href="${sheet}" width="2940" height="1356"/></svg>`;
  return TINTS[hue] ? `<g filter="url(#pip-${hue})">${cut}</g>` : cut;
};
const floor = '<ellipse cy="-1" rx="46" ry="5.5" fill="#4a1a0e" opacity=".3"/>';

/** A pip on its own, for cards and lists. It blinks. */
export function pip(hue, cls = '', pose = 'idle') {
  return `<svg viewBox="-61 -99 122 104" class="pip ${cls}" aria-hidden="true" focusable="false">${floor}${figure(pose, hue)}${pose === 'idle' ? figure('smile', hue, 'wink') : ''}</svg>`;
}

// ---- a pip at work --------------------------------------------------------------------------

/** Where in a row of [pose, share] a pip is at k: the pose, which one it is, and how far into it. */
function along(row, k) {
  let at = k * row.reduce((sum, [, share]) => sum + share, 0), i = 0;
  while (i < row.length - 1 && at >= row[i][1]) at -= row[i++][1];
  return { pose: row[i][0], i, u: clamp(at / row[i][1]) };
}

const POURED = .56, WIPED = .67, POPPED = .5;              // shares of cooking and resting
const PIPE_END = -64, FULL = -45.5, EMPTY = -28;           // heights: the end of the pipe, and the mix in the mouth
const ROUND = [['squash', .17], ['settle', .1], ['stretch', .16], ['hop', .28], ['flat', .14], ['dizzy', .15]];
const SHOW = [['pop', .14], ['catch', .1], ['cheer', .08], ['hooray', .08], ['cheer', .08], ['hooray', .08], ['yum', .13], ['proud', .11], ['content', .05], ['drowsy', .05], ['offer', .1]];
const BEG = [['lick', .5], ['ooh', .12], ['beg', .3], ['open', .22], ['shout', .3], ['open', .22], ['idle', .5]];

const ACTS = {
  idle: ({ t }) => ({ pose: t % 3.9 < .14 ? 'smile' : 'idle', sy: 1 + .012 * Math.sin(t * 2.2) }),
  full: ({ t }) => ({ pose: 'weary', sy: 1 + .02 * Math.sin(t * 1.7) }),
  hungry({ t }) {
    const { pose, u } = along(BEG, t / 2.3 % 1), up = pose === 'beg' || pose === 'shout';
    return { pose, y: up ? -9 * arc(u) : 0, sy: up ? 1 : 1 - .05 * arc(u * 2) };
  },
  /** The mouth opens, and the pipe comes down to it. */
  swallow: ({ k }) => ({ pose: k < .2 ? 'ooh' : k < .45 ? 'open' : 'wide', pipe: quick((k - .15) / .75), sy: 1 + .06 * arc(k * 1.2) }),
  /** Three gulps from the pipe, one for each block of a helping, until it runs over. Then the pip shuts its mouth and chews. */
  cook({ k, seconds, t }) {
    if (k < POURED) {
      const j = k / POURED, gulp = clamp(j / .72) * 3, level = (Math.floor(gulp) + soft(gulp % 1)) / 3;
      const top = j < .9 ? PIPE_END : PIPE_END + (FULL - PIPE_END) * ((j - .9) / .1) ** 2, surface = EMPTY + (FULL - EMPTY) * level;
      const stream = [top, j < .07 ? PIPE_END + (EMPTY - PIPE_END) * (j / .07) ** 2 : surface];
      const beat = .035 * Math.sin(gulp * 2 * Math.PI) * (j < .72);
      return { pose: 'wide', pipe: 1, mix: { level, spill: clamp((j - .5) / .46), stream: top < surface - 2 ? stream : null, splash: j > .07 && j < .93 ? .45 + .55 * level : .15, t }, sx: 1 + beat * .7, sy: 1 - beat };
    }
    if (k < WIPED) {
      const u = (k - POURED) / (WIPED - POURED);
      return { pose: 'drip', pipe: 1 - soft(u * 1.3), sip: ['drip', .8 + .3 * u], sy: 1 + .05 * arc(u) };
    }
    const beats = 2 * Math.max(2, Math.round((1 - WIPED) * seconds / .36)), at = (k - WIPED) / (1 - WIPED) * beats, u = at % 1, pose = at % 2 < 1 ? 'stuffed' : 'chew';
    return { pose, sip: [pose, 1], sx: 1 + .035 * arc(u), sy: 1 - .05 * arc(u), marks: pose === 'chew' ? 'chew' : null };
  },
  /** It works in there: squash and stretch, faster than it looks. Out of its head pops the chocolate, and it is proud of it. */
  rest({ k, seconds, t }) {
    if (k < POPPED) {
      const rounds = Math.max(1, Math.round(POPPED * seconds / .95)), at = k / POPPED * rounds, { pose, u } = along(ROUND, at % 1);
      if (at > rounds - .3) return { pose: 'squash', x: 1.3 * Math.sin(t * 62), sy: 1 - .1 * (at - rounds + .3) / .3 };       // any moment now
      return { pose, y: pose === 'hop' ? -24 * arc(u) : 0, sy: pose === 'hop' ? 1 : 1 + (pose === 'stretch' ? .05 : -.04) * arc(u) };
    }
    const { pose, i, u } = along(SHOW, (k - POPPED) / (1 - POPPED)), glad = pose === 'cheer' || pose === 'hooray', y = glad ? -5 * arc(u) : 0;
    const treat = { x: 0, y: HEAD[pose] + SEATED, turn: 0, size: 1, squash: .9 };
    if (pose === 'pop') Object.assign(treat, { y: HEAD.pop + 18 - 14 * quick(u * 2) - 12 * arc(u), turn: -28 * (1 - quick(u * 1.6)), size: quick(.18 + u * 2), squash: 1.06 });
    if (pose === 'catch') Object.assign(treat, { y: HEAD.catch + 10 + (SEATED - 10) * soft(u), squash: 1 - .18 * arc(u) });
    if (glad) Object.assign(treat, { y: treat.y - 4 * arc(u - .12), turn: i % 2 ? 4 : -4 });
    return { pose, y, treat, marks: pose === 'pop' || pose === 'catch' ? pose : null, sy: pose === 'pop' ? 1 + .06 * arc(u) : 1 };
  },
};
// For whoever wants less motion: one still picture for each part of the work.
const STILL = {
  idle: () => ({ pose: 'idle' }), full: () => ({ pose: 'weary' }), hungry: () => ({ pose: 'open' }), swallow: () => ({ pose: 'wide', pipe: 1 }),
  cook: ({ k }) => k < POURED ? { pose: 'wide', pipe: 1, mix: { level: 1, spill: 0, stream: [PIPE_END, FULL], splash: 1, t: 0 } } : { pose: 'stuffed', sip: ['stuffed', 1] },
  rest: ({ k }) => k < POPPED ? { pose: 'smile' } : { pose: 'offer', treat: { x: 0, y: HEAD.offer + SEATED, turn: 0, size: 1, squash: .9 } },
};
/**
 * What a pip looks like at one moment. `act` is its mood or the step of its work, `k` how far into that step it is (0 to
 * 1), `seconds` how long the step takes and `t` a clock for what goes round and round.
 */
export const look = (act, { k = 0, seconds = 1, t = 0, still = false } = {}) => ({ x: 0, y: 0, sx: 1, sy: 1, pipe: 0, mix: null, sip: null, treat: null, marks: null, ...(still ? STILL : ACTS)[act]({ k, seconds, t }) });

// ---- the chocolate --------------------------------------------------------------------------

// Two moments of the splash around the stream, seen from the back of the mouth, when it is full. The surface sways between them.
const SPLASH = [points('-42,-38.5 -31.3,-42.8 -20.6,-45.3 -19.6,-48 -17.6,-50.6 -15.4,-51.1 -14.3,-49.2 -11.4,-47.3 -7,-46 0,-45.2 7,-46 12.4,-47.6 15.2,-49.8 17.6,-51.2 20.2,-50.9 20.6,-48.4 21.2,-45.7 32.7,-42.5 42,-38.5'),
  points('-42,-38.5 -33,-42.2 -23.4,-45 -22,-47.6 -21,-50.8 -18.9,-52.4 -16.6,-51.4 -14.3,-48.2 -9.5,-46.3 0,-44.6 8,-44.5 11.6,-46.6 14.8,-49.2 18,-52.2 21,-52.4 21.6,-49.6 20.6,-46 31,-43.8 42,-38.5')];
// The lower lip, and how far the mix hangs over it at last.
const LIP = points('-39,-37 -36,-32.2 -32,-28.8 -29,-27.8 -20,-27.2 -8.3,-29.2 4.7,-29.5 20,-27.2 27.7,-27.5 34,-30.2 37.3,-33.8 39,-37');
const HANG = points('-38.5,-37 -36,-31.8 -31,-28.2 -25.7,-26.9 -18.7,-26.9 -14.3,-25.2 -11.7,-22.5 -10.3,-19.2 -9.3,-11.5 -7.3,-8.3 -4.6,-7.2 -1.7,-7.8 .6,-10.6 2,-16.5 4,-20.5 7.3,-23.5 11.3,-25.2 16.7,-25.4 20.5,-26 22.8,-25.2 24.8,-22.2 25.4,-17.4 26.5,-13.6 28.6,-12.2 30.7,-13.6 31.7,-17.4 32.2,-22.4 33.8,-27.4 36.2,-31.8 38.5,-37');
const lip = x => { const i = Math.max(1, LIP.findIndex(p => p[0] >= x)), [a, b] = [LIP[i - 1], LIP[i]]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0])); };
/** The mouthfuls that go with three of the poses, and the gleam on each. */
const SIPS = {
  stuffed: [curve(points('6,-40.8 8.7,-40.5 9.4,-36.4 12.7,-34.5 13.2,-32 10,-31.2 3.7,-25.5 1.3,-24.8 -2.3,-25.2 -6,-29.5 -11,-31.8 -11,-34.8 -7.7,-38.2 -5.3,-37.8 -1,-37.5'), true), 'M-5.5 -34.6q4 2.4 7.6 -.8'],
  chew: [curve(points('-1,-44.2 3,-44.2 7.7,-41.8 12,-40.8 13.3,-38.5 15,-37.2 16,-33.5 18.7,-29 15.3,-25.2 8.7,-24.8 7,-22.2 5,-16.5 .7,-13.5 -3.7,-17.2 -4.7,-21.8 -8.3,-27.2 -13.3,-27.5 -16.3,-30 -13,-37.8 -10.7,-38.2 -9,-40.5 -4.3,-41.8'), true), 'M-8 -36.6q3.4 -3 8 -2.6 M-.6 -23.4v4.2'],
  drip: [curve(points('-1.7,-29.8 4.7,-29.8 6.3,-28.8 11,-28.8 14.3,-27.5 17,-25.5 16.4,-21.5 17,-15.2 14.3,-11.2 13,-11.2 11,-13.5 11,-17.8 8.7,-20.2 6.7,-20.2 3,-18.8 -3.7,-19.2 -6.3,-17.5 -9.3,-12.8 -10,-12.5 -12,-14.2 -14,-17.8 -14,-25.2 -11,-25.5 -6.7,-28.2'), true), 'M-6 -25q5 -2 10 -1.4 M14 -19v3.6'],
};
const INK = '#4b1d10';
const EDGE = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
const MIX = `<g class="pour"><g clip-path="url(#pip-mouth)"><path data-n="pool" fill="var(--mix)"/><path data-n="shore" fill="none" ${EDGE}/></g>
<path data-n="spill" fill="var(--mix)"/><path data-n="rim" fill="none" ${EDGE}/>
<g clip-path="url(#pip-mouth)"><g data-n="tide"><path d="M-24.5 -42q5 -2 10.5 -1q3 2.6 -1.5 4q-6 .6 -9 -3z M24.5 -42q-5 -2 -10.5 -1q-3 2.6 1.5 4q6 .6 9 -3z" fill="var(--deep)" opacity=".75"/>
<path d="M-20 -43.4Q-31 -40.5 -28.3 -36Q-25.5 -32.6 -18 -32.3 M-14.5 -37.6Q-11 -35.8 -6.6 -35.2 M16.3 -35.4Q19 -35.8 20.6 -37.8 M22.5 -31.9Q29.6 -32.6 30 -37" fill="none" stroke="var(--gleam)" stroke-width="1.9" stroke-linecap="round" opacity=".85"/></g></g>
<path data-n="wet" d="M-10.5 -28.800Q-6 -27.4 -1 -28.6 M-7.2 -20.200L-5.9 -13.6 M27.3 -18.500q-.4 2.6 1.2 3.2" fill="none" stroke="var(--gleam)" stroke-width="1.9" stroke-linecap="round" opacity=".85"/>
<path data-n="stream" fill="var(--lit)"/><path data-n="sides" fill="none" ${EDGE}/>
<path data-n="run" fill="none" stroke="var(--gleam)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="11 7"/></g>
<g data-n="sip"><path data-n="bite" fill="var(--mix)" ${EDGE}/><path data-n="shine" fill="none" stroke="var(--gleam)" stroke-width="1.8" stroke-linecap="round"/></g>
<ellipse data-n="shade" rx="17" ry="4" fill="#c06a12" opacity=".5"/>`;

/** The pipe is striped like a stick of rock. It hangs from above the seat and ends at y = 0. */
const PIPE = (() => {
  let bands = '';
  for (let y = -5.4; y > -170; y -= 18.6) bands += `M-8.8 ${n1(y)}L8.8 ${n1(y - 7.5)}v-9.3L-8.8 ${n1(y - 9.3)}z`;
  const tube = 'M-8.8 -180V-1.6Q0 3.6 8.8 -1.6V-180';
  return `<path d="${tube}z" fill="#fffaf2"/><path d="${bands}" fill="#f58db4"/><path d="M3 -180V.9Q6.6 .2 8.8 -1.6V-180z" fill="#6b1235" opacity=".2"/><path d="M-5.4 -180V-3" stroke="#fff" stroke-width="2.4" opacity=".55"/><path d="${tube}" fill="none" stroke="#5a1f1c" stroke-width="2"/>`;
})();
const twinkle = (x, y, r) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`;
const MARKS = {
  chew: '<path d="M-64 -56q-5 9 -2 19 M-70 -52q-3 6 -1.5 12 M64 -56q5 9 2 19 M70 -52q3 6 1.5 12"/>',
  pop: `<path d="${twinkle(-41, -72, 8)}${twinkle(33, -95, 7)}" fill="#ffdc7a" stroke-width="1.2"/><path d="M-36 -96l5 6 M27 -66q5 -8 11 -11 M31 -62q3 -2 7 -2"/>`,
  catch: '<path d="M-33 -86q-2 6 1.5 11 M-38 -83q-1.5 5 1.5 9 M33 -86q2 6 -1.5 11 M38 -83q1.5 5 -1.5 9"/>',
  gold: `<path d="${twinkle(-52, -72, 6)}${twinkle(54, -64, 7)}${twinkle(46, -86, 4)}" fill="#fff3b0" stroke-width="1"/>`,
};

/** The colours of a mix: itself, its hollows, where it catches the light, and the gleam on it. */
export function shades(colour) {
  const c = colour[0] === '#' ? [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16)) : colour.match(/\d+/g).map(Number);
  const rgb = f => `rgb(${c.map((v, i) => Math.round(f(v, i))).join(' ')})`, toward = (to, k) => rgb((v, i) => v + (to[i] - v) * k);
  const pale = c[0] * .3 + c[1] * .6 + c[2] * .1 > 185;
  return { '--mix': colour, '--deep': rgb((v, i) => v * [.86, .76, .64][i]), '--lit': toward(pale ? [255, 244, 222] : [255, 208, 164], pale ? .3 : .2), '--gleam': pale ? '#fffefa' : toward([255, 232, 204], .68) };
}

const FRAME = [-60, -98, 120, 101];                        // the box of a live pip: its feet are 98 below the top
const layer = (name, body) => `<svg viewBox="${FRAME.join(' ')}" class="${name}" aria-hidden="true" focusable="false">${body}</svg>`;
const move = (x, y) => `translate(${n1(x / FRAME[2] * 1000) / 10}%, ${n1(y / FRAME[3] * 1000) / 10}%)`;
const TREAT = 50;                                          // width of a chocolate on a head

/** A pip in its seat. The body, the mix, the chocolate and the pipe lie over each other, so that each redraws only when it changes. */
export class LivePip {
  constructor(seat, hue) {
    this.body = seat.querySelector('.body');
    this.body.innerHTML = `${layer('floor', floor)}<span class="lift">${layer('pip', figure('idle', hue))}${layer('mix', MIX)}${layer('treat', '')}</span>${layer('marks', Object.entries(MARKS).map(([name, body]) => `<g data-n="${name}" stroke="#fff1cf" stroke-width="2" fill="none" stroke-linecap="round">${body}</g>`).join(''))}`;
    seat.querySelector('.spout').innerHTML = `<span class="body">${layer('tube', PIPE)}</span>`;
    const $ = q => seat.querySelector(q);
    this.el = { floor: $('.floor'), lift: $('.lift'), figure: $('.pip svg'), mix: $('.mix'), pour: $('.pour'), treat: $('.treat'), tube: $('.tube') };
    for (const part of seat.querySelectorAll('[data-n]')) this.el[part.dataset.n] = part;
    this.was = new Map();
  }
  /** Both write only what is new: an attribute, or a style. */
  set(part, name, value) { if (this.fresh(part + name, value)) this.el[part].setAttribute(name, value); }
  css(part, name, value) { if (this.fresh(`${part}.${name}`, value)) this.el[part].style.setProperty(name, value); }
  fresh(key, value) { if (this.was.get(key) === value) return false; this.was.set(key, value); return true; }
  seen(part, on) { this.css(part, 'display', on ? '' : 'none'); }

  /** Shows a look (see above). `batch` is what the pip was fed: { colour, gold, treat }, the last one the picture of the chocolate it makes. */
  show(now, batch = {}) {
    this.now = now;
    this.set('figure', 'viewBox', cell(now.pose));
    this.css('lift', 'transform', `${move(now.x, now.y)} scale(${now.sx.toFixed(3)}, ${now.sy.toFixed(3)})`);
    this.css('floor', 'transform', `scale(${(1 + now.y / 70).toFixed(2)})`);
    this.css('tube', 'transform', move(0, PIPE_END - 72 * (1 - now.pipe)));
    this.seen('tube', now.pipe > 0);
    if (batch.colour && batch.colour !== this.colour) {
      this.colour = batch.colour;
      for (const [name, value] of Object.entries(shades(batch.colour))) this.css('mix', name, value);
    }
    this.seen('mix', now.mix || now.sip || now.treat);
    this.seen('shade', now.treat);
    this.seen('pour', now.mix);
    this.seen('sip', now.sip);
    if (now.mix) this.pour(now.mix);
    if (now.sip) {
      const [name, long] = now.sip, [shape, gleam] = SIPS[name];
      this.set('bite', 'd', shape);
      this.set('shine', 'd', gleam);
      this.set('sip', 'transform', `translate(0 -29) scale(1 ${long.toFixed(2)}) translate(0 29)`);
    }
    for (const name in MARKS) this.seen(name, now.marks === name || name === 'gold' && batch.gold && !now.marks && (now.mix || now.treat));
    this.seen('treat', now.treat);
    if (now.treat) {
      const { x, y, turn, size, squash } = now.treat;
      this.set('shade', 'cy', now.pose === 'pop' || now.pose === 'catch' ? HEAD[now.pose] + 13 : HEAD[now.pose] + SEATED + 1);
      if (this.sweet !== batch.treat) {
        this.sweet = batch.treat;
        this.el.treat.innerHTML = batch.treat.replace('<svg ', `<svg x="${-TREAT / 2}" y="${-TREAT}" width="${TREAT}" height="${TREAT * 1.05}" `);
      }
      this.css('treat', 'transform', `${move(x, y)} rotate(${turn.toFixed(1)}deg) scale(${size.toFixed(3)}, ${(size * squash).toFixed(3)})`);
    }
  }
  /** Where the chocolate on the head is, for one that flies off: the middle and the width, given the box of this.body. */
  held(b) {
    const { x, y, treat } = this.now, u = b.w / FRAME[2], t = treat ?? { x: 0, y: HEAD.offer + SEATED, size: 1, squash: .9 };
    return { x: b.cx + u * (x + t.x), y: b.y + u * (98 + y + t.y - TREAT / 2 * t.size * t.squash), size: u * TREAT * t.size };
  }

  pour({ level, spill, stream, splash, t }) {
    const drop = (1 - level) * (EMPTY - FULL), sway = .5 + .5 * Math.sin(t * 17), calm = x => FULL + 7 * (x / 42) ** 2;
    const back = SPLASH[0].map((a, i) => {
      const b = SPLASH[1][i], x = a[0] + (b[0] - a[0]) * sway, y = a[1] + (b[1] - a[1]) * sway;
      return [x, calm(x) + (y - calm(x)) * splash + drop];
    }), line = curve(back);
    this.set('pool', 'd', `${line}V-20H-42z`);
    this.set('shore', 'd', line);
    this.set('tide', 'transform', `translate(0 ${n1(drop)}) translate(0 -38) scale(${(1 + .04 * Math.sin(t * 13)).toFixed(3)} 1) translate(0 38)`);
    this.seen('spill', spill);
    this.seen('rim', spill);
    this.seen('wet', spill > .75);
    if (spill) {
      // The drop on the left goes first, the one on the right follows.
      const rim = curve(HANG.map(([x, y]) => [x, lip(x) + (y - lip(x)) * soft(x > 21.5 ? spill * 1.6 - .6 : spill * 1.25)]));
      this.set('rim', 'd', rim);
      this.set('spill', 'd', `${rim}L34 -39H-34z`);
    }
    for (const name of ['stream', 'sides', 'run']) this.seen(name, stream);
    if (!stream) return;
    const [a, b] = stream, falling = a === PIPE_END && b < EMPTY && !splash, y = n1(b + 1.5), q = n1(a + (b - a) * .55), w = 8.4;
    const left = `M-6 ${n1(a)}C-6 ${q} -6.4 ${n1(b - 4)} -${w} ${y}`, right = `M6 ${n1(a)}C6 ${q} 6.4 ${n1(b - 4)} ${w} ${y}`;
    this.set('sides', 'd', falling ? `M-6 ${n1(a)}V${n1(b - 4)}Q0 ${n1(b + 5)} 6 ${n1(b - 4)}V${n1(a)}` : left + right);
    this.set('stream', 'd', falling ? `M-6 ${n1(a)}V${n1(b - 4)}Q0 ${n1(b + 5)} 6 ${n1(b - 4)}V${n1(a)}z` : `${left}Q0 ${n1(b + 5)} ${w} ${y}C6.4 ${n1(b - 4)} 6 ${q} 6 ${n1(a)}z`);
    this.set('run', 'd', `M-2.4 ${n1(a + 2)}V${n1(Math.max(a + 2, b - 3))}`);
    this.css('run', 'stroke-dashoffset', n1(-t * 95 % 18));
  }
}
