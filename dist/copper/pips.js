// Pips in the endless game. The scale is the one in the recordings: a pip of level 1 has speed 2, care 1 and
// pairing 10, one of level 3 has 6, 3 and 10, and one somebody bred up to level 35 has 70, 22 and 40.

// On the screen a pair lays an egg, and it hatches. In saved games and in Classic it is a seed that sprouts, so the code
// keeps those names.
export const SPROUT = 15;                                   // days
/** The four grades of egg. `gain` is what the young one makes of its parents' scores. The texts compare it with a normal one. */
export const GRADES = {
  tired: { name: 'Weak egg', gain: 0.85, level: -2, pair: 0, worth: 0.25, text: 'Hatches into a pip about 20% weaker than one from a normal egg.' },
  plain: { name: 'Normal egg', gain: 1.04, level: 1, pair: 3, worth: 0.5, text: 'Hatches into an ordinary pip.' },
  fine: { name: 'Good egg', gain: 1.16, level: 2, pair: 8, worth: 1, text: 'Hatches into a pip about 10% stronger than one from a normal egg.' },
  golden: { name: 'Golden egg', gain: 1.3, level: 3, pair: 15, worth: 2, text: 'Hatches into a pip 25% stronger than one from a normal egg. Now and then that pip makes 2 chocolates at once.' },
};
export const TOP = { speed: 99, care: 33, pair: 99 };
const within = (lo, x, hi) => Math.max(lo, Math.min(hi, Math.round(x)));
const CARE = 0.63;                                          // care for every level

/** A pip of this level, a little better or worse than most. */
export function young(level, rnd) {
  const luck = () => 0.88 + 0.28 * rnd();
  return { level, speed: within(2, 2 * level * luck(), TOP.speed), care: within(1, CARE * level * luck(), TOP.care), pair: 10 };
}

/** The same pip in the engine's terms: speed from 2 to 8, care from 1 to 8. */
export const atWork = p => ({
  speed: Math.min(8, 2 + (p.speed - 2) * 6 / 68), care: Math.min(8, 1 + (p.care - 1) / 3), ...(p.twin && { twin: p.twin }),
});

/** Two parents cost 18,000 at levels 35 and 3, as recorded. */
export const matePrice = (a, b) => 450 * (a.level + b.level) + 900;
/**
 * What the Nursery gives for one: 250 at level 1, 1,000 at level 3 and 115,000 at level 35, as recorded. It
 * goes by the scores, so a well-bred pip is worth more than its level says.
 */
export const worth = p => Math.max(250, Math.round(0.533 * ((p.speed / 2 + p.care / CARE) / 2) ** 2.16) * 100);

/** How likely each grade of egg is, in percent. Parents who are good at pairing lay better ones. */
export function odds(a, b, luck = 0) {
  const p = a.pair + b.pair, golden = Math.min(18, 1 + p * 0.08 + luck / 2), fine = Math.min(45, p * 0.35 + luck), tired = Math.max(4, 42 - p * 0.4 - luck);
  return { tired, plain: 100 - tired - fine - golden, fine, golden };
}
export function gradeOf(chances, r) {
  let at = 0;
  for (const [grade, share] of Object.entries(chances)) if (100 * r < (at += share)) return grade;
  return 'plain';
}

/** The young one of two parents. */
export function cross(a, b, grade, rnd) {
  const { gain, level: up, pair } = GRADES[grade], best = grade === 'tired' ? Math.min : Math.max;
  const mix = k => { const w = 0.35 + 0.3 * rnd(); return ((a[k] * w + b[k] * (1 - w)) * 0.6 + best(a[k], b[k]) * 0.4) * gain; };
  const level = Math.max(1, Math.round((a.level + b.level) / 4 + Math.max(a.level, b.level) / 2) + up);
  return {
    level, speed: within(2, mix('speed'), TOP.speed), care: within(1, mix('care') + (grade === 'tired' ? 0 : 0.4), TOP.care),
    pair: within(10, (a.pair + b.pair) / 2 + pair, TOP.pair), ...(grade === 'golden' && { twin: Math.min(0.2, 0.06 + 0.002 * level) }),
  };
}

/** Pips from before 24 December 2026 were scored from 2 to 8 and from 1 to 8. */
export const rescale = p => ({ ...p, level: 1, speed: Math.round(2 + (p.speed - 2) * 68 / 6), care: Math.round(1 + (p.care - 1) * 3), pair: 10 });
