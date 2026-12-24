// All sound is made here with Web Audio: no files. Music is a small music box waltz.

let ac = null, master, fxBus, musicBus, timer = 0, tune = null;
export const prefs = { sound: true, music: true };

/** Browsers only allow sound after a tap or key press, so this is called from the first one. */
export function wake() {
  if (!ac) {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    // Only a safety net for when much happens at once: short sounds should keep their punch.
    master = ac.createDynamicsCompressor();
    for (const [k, v] of Object.entries({ threshold: -9, knee: 6, ratio: 10, attack: 0.002, release: 0.12 })) master[k].value = v;
    master.connect(ac.destination);
    fxBus = ac.createGain(); fxBus.gain.value = 0.8; fxBus.connect(master);
    musicBus = ac.createGain(); musicBus.gain.value = 0.15; musicBus.connect(master);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().catch(() => {}); });

function note(f, { at = 0, len = 0.15, type = 'sine', vol = 0.5, to = f, bus = fxBus, attack = 0.005 } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + len + 0.02);
}
function hiss(at, len, freq, vol) {
  const n = Math.floor(ac.sampleRate * len), buf = ac.createBuffer(1, n, ac.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(fxBus);
  s.start(ac.currentTime + at);
}
const bell = (f, at = 0, vol = 0.35, len = 0.7) => { note(f, { at, len, vol }); note(f * 2.76, { at, len: len * 0.4, vol: vol * 0.25 }); };

// A tapped block: a wooden knock with a note in it. Cocoa is the lowest of the three and cream the
// highest; quick taps climb the scale of whichever tune is playing.
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19];
function pluck(start, run = 0) {
  const f = hz((TUNES[tune?.name]?.key ?? 60) + 12 + STEPS[start + Math.min(5, run)]);
  note(f, { len: 0.17, vol: 0.3 });
  note(f / 2, { len: 0.08, type: 'triangle', vol: 0.2 });
  note(f * 3, { len: 0.04, vol: 0.07 });
  hiss(0, 0.03, 4800, 0.22);
}

const FX = {
  cream: run => pluck(3, run),
  caramel: run => pluck(2, run),
  cocoa: run => pluck(0, run),
  full: () => note(190, { to: 150, len: 0.1, type: 'triangle', vol: 0.3 }),
  feed: () => { note(240, { to: 420, len: 0.09, type: 'triangle', vol: 0.5 }); note(200, { at: 0.11, to: 360, len: 0.1, type: 'triangle', vol: 0.45 }); },
  drop: () => { note(780, { to: 520, len: 0.08, vol: 0.3 }); bell(1040, 0.07, 0.16, 0.3); },
  golddrop: () => [1046, 1318, 1568, 2093].forEach((f, i) => bell(f, i * 0.06, 0.2, 0.5)),
  golden: () => [784, 988, 1175].forEach((f, i) => bell(f, i * 0.07, 0.22, 0.6)),
  arrive: () => { bell(1175, 0, 0.16, 0.5); bell(1568, 0.09, 0.14, 0.5); },
  select: () => note(700, { to: 760, len: 0.05, vol: 0.2 }),
  serve: () => note(520, { to: 780, len: 0.09, type: 'triangle', vol: 0.35 }),
  cool: () => [784, 988, 1318].forEach((f, i) => note(f, { at: i * 0.07, len: 0.16, type: 'triangle', vol: 0.32 })),
  good: () => [660, 784].forEach((f, i) => note(f, { at: i * 0.08, len: 0.15, type: 'triangle', vol: 0.28 })),
  bad: () => { note(220, { to: 150, len: 0.3, type: 'sawtooth', vol: 0.16 }); note(208, { to: 140, len: 0.32, type: 'sawtooth', vol: 0.14 }); },
  coins: () => [1568, 2093, 2637].forEach((f, i) => bell(f, i * 0.045, 0.14, 0.25)),
  star: () => [1318, 1760, 2349].forEach((f, i) => bell(f, i * 0.06, 0.18, 0.5)),
  lost: () => note(420, { to: 160, len: 0.3, type: 'triangle', vol: 0.25 }),
  rush: () => [523, 523, 784].forEach((f, i) => bell(f * 2, i * 0.16, 0.26, 0.5)),
  close: () => [784, 659, 523].forEach((f, i) => bell(f, i * 0.2, 0.3, 0.9)),
  tick: () => note(1200, { len: 0.03, vol: 0.12 }),
  tap: () => note(560, { to: 640, len: 0.05, vol: 0.2 }),
  buy: () => { hiss(0, 0.05, 3500, 0.3); bell(1568, 0.05, 0.2, 0.4); },
  no: () => note(200, { to: 170, len: 0.14, type: 'triangle', vol: 0.3 }),
  pour: () => { hiss(0, 0.5, 700, 0.5); note(420, { to: 120, len: 0.5, vol: 0.22 }); },
  stamp: () => { hiss(0, 0.08, 500, 0.8); note(120, { to: 60, len: 0.16, vol: 0.6 }); },
  level: () => [523, 659, 784, 1046, 1318].forEach((f, i) => bell(f, i * 0.09, 0.26, 0.8)),
  open: () => [659, 880, 1108].forEach((f, i) => bell(f, i * 0.1, 0.24, 0.8)),
  paper: () => hiss(0, 0.16, 2600, 0.35),
};
export function sound(name, how) { if (ac && prefs.sound && !document.hidden) FX[name]?.(how); }

// ---- music ---------------------------------------------------------------------------------
// Chords as semitones from the key; three beats to a bar. The melody is picked from the chord with
// a fixed little rule, so it wanders but always comes home.

const TUNES = {
  day: { key: 60, beat: 0.36, bars: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14], [0, 4, 7], [4, 7, 11], [5, 9, 12], [7, 11, 17]], line: [7, 4, 0, 2, 1, 0, 5, 3, 1, 4, 2, 6, 7, 5, 4, 2, 3, 5, 6, 4, 3, 1, 2, 0] },
  rush: { key: 62, beat: 0.27, bars: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7], [9, 12, 16], [2, 5, 9], [7, 11, 14], [7, 11, 17]], line: [0, 2, 4, 5, 4, 2, 6, 4, 3, 7, 5, 4, 5, 4, 2, 3, 2, 1, 4, 6, 5, 3, 2, 1] },
  town: { key: 65, beat: 0.42, bars: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12], [0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], line: [4, null, 5, 6, null, 4, 5, 3, 2, 1, null, 3, 4, null, 7, 5, 4, 3, 2, null, 1, 0, null, null] },
  night: { key: 57, beat: 0.56, bars: [[0, 3, 7], [8, 12, 15], [5, 8, 12], [7, 11, 14], [0, 3, 7], [3, 7, 10], [5, 8, 12], [7, 11, 14]], line: [4, null, null, 5, null, 3, 2, null, 4, 3, null, null, 4, null, 6, 5, null, 4, 3, null, 1, 2, null, null] },
};
const hz = n => 440 * 2 ** ((n - 69) / 12);

export function music(name) {
  if (tune?.name === name) return;
  tune = name ? { name, i: 0, next: 0 } : null;
  clearInterval(timer);
  if (tune) timer = setInterval(play, 90);
}
function play() {
  if (!ac || !tune || !prefs.music || ac.state !== 'running') { if (tune) tune.next = 0; return; }
  const t = TUNES[tune.name];
  if (tune.next < ac.currentTime) tune.next = ac.currentTime + 0.05;
  while (tune.next < ac.currentTime + 0.3) {
    const beat = tune.i % 24, bar = t.bars[Math.floor(beat / 3)], at = tune.next - ac.currentTime, third = beat % 3;
    if (!third) note(hz(t.key - 12 + bar[0]), { at, len: t.beat * 2.4, type: 'triangle', vol: 0.5, bus: musicBus, attack: 0.02 });
    else for (const n of bar.slice(1)) note(hz(t.key + n), { at, len: t.beat * 0.9, vol: 0.16, bus: musicBus, attack: 0.015 });
    const step = t.line[(beat + (Math.floor(tune.i / 24) % 2 ? 6 : 0)) % 24];
    if (step !== null) {
      const scale = [...bar, ...bar.map(n => n + 12), ...bar.map(n => n + 24)], f = hz(t.key + 12 + scale[step]);
      note(f, { at, len: t.beat * 2.2, vol: 0.34, bus: musicBus });
      note(f * 3, { at, len: t.beat * 0.5, vol: 0.05, bus: musicBus });
    }
    tune.i++;
    tune.next += t.beat;
  }
}
