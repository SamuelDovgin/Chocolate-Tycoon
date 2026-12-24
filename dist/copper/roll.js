// The learning game without its picture: a pip, the outline it rolls along, the time and three tries. No drawing in here
// and no clock of its own: call step(seconds, direction), and it says what happened.

/** Points along an outline. */
export const N = 420;
/** Units a second at full tilt. A mould is 40 units wide. */
export const SPEED = 13;
export const TRIES = 3;
/** How long there is, in seconds, and how far the pip may stray from the line. Both shrink with the level of the mould. */
export const rules = (level, length) => ({ time: (13 + length / 5.4) * (1 - 0.0065 * Math.min(44, level)), reach: 2.6 - 0.02 * Math.min(44, level) });

export class Roll {
  /** `points` go once around an outline that is `length` long: N + 1 of them, evenly spaced. */
  constructor(points, length, level) {
    Object.assign(this, rules(level, length), { points, look: Math.round(3.2 * N / length), at: { ...points[0] }, v: { x: 0, y: 0 }, k: 0, t: 0, slips: 0, spin: 0, wait: 0, going: false, over: null });
  }

  far(i) { return Math.hypot(this.at.x - this.points[i].x, this.at.y - this.points[i].y); }
  /** Where to go from here, as an angle: a little way ahead along the outline, or back to the corner that was cut. */
  get way() { const next = this.points[this.far(this.k) > 0.8 * this.reach ? this.k : Math.min(N, this.k + this.look)]; return Math.atan2(next.y - this.at.y, next.x - this.at.x); }

  /** `want` points where the player steers, at most 1 long. The time starts with the first move. Returns 'slip', 'won', 'lost' or null. */
  step(dt, want) {
    if (this.over) return null;
    if (!this.going && Math.hypot(want.x, want.y) > 0.1) this.going = true;
    if (this.going) this.t += dt;
    if (this.t >= this.time) return (this.over = 'lost');
    if ((this.wait = Math.max(0, this.wait - dt))) return null;
    const { at, v } = this, grip = Math.min(1, dt * 7);
    v.x += (want.x * SPEED - v.x) * grip;
    v.y += (want.y * SPEED - v.y) * grip;
    at.x += v.x * dt;
    at.y += v.y * dt;
    this.spin += (Math.abs(v.x) > Math.abs(v.y) ? v.x : v.y) * dt * 0.42;
    for (let i = 0; i < 8 && this.k < N && this.far(this.k + 1) < this.reach * 0.92; i++) this.k++;
    let off = Infinity;
    for (let i = Math.max(0, this.k - 30); i <= Math.min(N, this.k + 10); i++) off = Math.min(off, this.far(i));
    if (off > this.reach) {                                  // off the line: back to where it left
      this.at = { ...this.points[this.k] };
      this.v = { x: 0, y: 0 };
      this.wait = 0.45;
      return ++this.slips >= TRIES ? (this.over = 'lost') : 'slip';
    }
    return this.k >= N - 3 ? (this.over = 'won') : null;
  }
}

/**
 * Which way a phone leans, in degrees, seen by whoever is holding it: to the right, and towards them. `angle` is how far
 * the screen has been turned. It goes by where gravity pulls, so it doesn't matter how steeply the phone is held.
 */
export function lean({ beta, gamma }, angle = 0) {
  const rad = Math.PI / 180, b = beta * rad, g = gamma * rad, right = Math.cos(b) * Math.sin(g), down = Math.sin(b), into = Math.cos(b) * Math.cos(g);
  const [x, y] = { 90: [down, -right], 180: [-right, -down], 270: [-down, right] }[(angle % 360 + 360) % 360] ?? [right, down];
  return [Math.asin(Math.max(-1, Math.min(1, x))) / rad, Math.atan2(y, into) / rad];
}
