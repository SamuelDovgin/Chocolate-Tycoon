// One day in the shop. No drawing and no clock of its own: call step(seconds), then read the
// state and the list of events.

export const TYPES = ['white', 'milk', 'dark'];
export const KINDS = ['cream', 'caramel', 'cocoa'];
const COCOA = { cream: 0, caramel: 0.5, cocoa: 1 };

export const RULES = {
  cells: 9,
  waveGap: 1.7, blockLife: 1.5,             // seconds
  waveSizes: [18, 20, 20, 13, 4, 1],        // how likely 1, 2, 3 ... 6 blocks are
  tank: 20, scoop: 3, shelf: 6, slots: 3, hearts: 3,
  swallow: 0.4, cook: 3, rest: 5,           // seconds, for a pip of speed 2
  coolAt: 0.7,                              // share of the patience bar that must be left
  coolBonus: 1.2, goldBonus: 2, wrongPay: 0.5,
  coinBlink: 5, coinLife: 7,
  firstArrival: 10, arrivalGap: 8, rushAt: 0.8, rushShare: 0.4,   // the rush is the last fifth of the day
  react: 0.9, starLife: 9,
  whiteBelow: 0.35, darkFrom: 0.65,         // share of cocoa
  // Golden mixes come in sevens: two, four or five parts cocoa out of seven.
  golden: { white: 2 / 7, milk: 4 / 7, dark: 5 / 7 }, goldenEdge: 0.004,
};

/** Day length in seconds. */
export const dayLength = level => Math.min(120, 78 + 2 * level);

const EPS = 1e-9;
export const typeOf = share => share < RULES.whiteBelow - EPS ? 'white' : share < RULES.darkFrom - EPS ? 'milk' : 'dark';
export const isGolden = share => Math.abs(share - RULES.golden[typeOf(share)]) <= RULES.goldenEdge;

export function random(seed) {           // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** What is in the kettle: how many blocks, and what share of them is cocoa. */
export class Tank {
  constructor(size = RULES.tank) { this.size = size; this.n = 0; this.share = 0; }
  get full() { return this.n >= this.size; }
  get type() { return this.n ? typeOf(this.share) : null; }
  get golden() { return this.n > 0 && isGolden(this.share); }
  add(kind) {
    if (this.full) return false;
    this.share = (this.share * this.n + COCOA[kind]) / (this.n + 1);
    this.n++;
    return true;
  }
  /** Takes one chocolate's worth. The mix that stays behind does not change. */
  scoop() {
    if (this.n < RULES.scoop) return null;
    const out = { type: this.type, gold: this.golden };
    this.n -= RULES.scoop;
    if (!this.n) this.share = 0;
    return out;
  }
}

const pick = (rnd, weights) => {
  let r = rnd() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) if ((r -= weights[i]) < 0) return i;
  return weights.length - 1;
};

/**
 * cfg: { level, seed, price, customers, guests:[{id,patience,taste,two,weight,tip}], pips:[{speed,care}],
 *        tankSize, tanks, shelfSize, hearts, stock:{cream,cocoa,sugar}, shelf:{white:[],milk:[],dark:[]},
 *        drain, patience, coinLife, stars, items, gifts, twos, filling:{left,add}, length,
 *        waveSizes, startItems:[names] }
 */
export class ShopDay {
  constructor(cfg = {}) {
    const c = this.cfg = {
      level: 1, seed: 1, price: 500, customers: 10, guests: [{ id: 'guest', patience: 18, taste: null }],
      pips: [{}, {}, {}], tankSize: RULES.tank, tanks: 1, drain: false, shelfSize: RULES.shelf, hearts: RULES.hearts,
      patience: 1, coinLife: 1, stars: 0, items: 0, gifts: 0, twos: 0, filling: null, waveSizes: RULES.waveSizes, startItems: [], ...cfg,
    };
    this.rnd = random(c.seed);
    this.length = c.length ?? dayLength(c.level);
    this.t = 0;
    this.open = true;
    this.events = [];
    this.cells = Array.from({ length: RULES.cells }, () => ({ block: null, star: null }));
    this.tanks = Array.from({ length: c.tanks }, () => new Tank(c.tankSize));
    this.active = 0;
    this.pips = c.pips.map(p => ({ speed: 2, care: 1, ...p, state: 'idle', t: 0, type: null, gold: false }));
    this.shelf = Object.fromEntries(TYPES.map(t => [t, (c.shelf?.[t] ?? []).slice(0, c.shelfSize)]));
    this.slots = Array.from({ length: RULES.slots }, () => null);
    this.selected = -1;
    this.hearts = c.hearts;
    this.stock = { cream: Infinity, cocoa: Infinity, sugar: Infinity, ...c.stock };
    this.delivered = { cream: 0, cocoa: 0, sugar: 0 };
    this.items = [...c.startItems];       // what was in your pocket this morning
    this.hat = 0;                         // seconds left in which nobody minds the type
    this.rush = false;
    this.nextWave = 0.6;
    this.sales = 0;
    this.stats = {
      seen: 0, tapped: 0, fed: 0, made: { white: 0, milk: 0, dark: 0 }, golden: 0, wasted: 0, poured: 0, arrived: 0,
      served: 0, sold: 0, soldType: { white: 0, milk: 0, dark: 0 }, soldGolden: 0, cool: 0, good: 0, bad: 0,
      stars: 0, gifts: 0, items: 0, lostCoins: 0, used: { cream: 0, cocoa: 0, sugar: 0 }, best: 0,
    };
    this.cools = [];                      // who was pleased
    this.arrivals = this.planArrivals(c.customers);
    this.starTimes = this.spread(c.stars, 8, 0.92);
  }

  get tank() { return this.tanks[this.active]; }
  get left() { return Math.max(0, this.length - this.t); }
  get rushStart() { return this.cfg.rushStart ?? dayLength(this.cfg.level) * RULES.rushAt; }

  emit(type, data = {}) { this.events.push({ type, t: this.t, ...data }); }
  drain() { const e = this.events; this.events = []; return e; }

  spread(n, from, until) {                // n moments, evenly spaced with some wobble
    const span = this.length * until - from;
    return Array.from({ length: n }, (_, i) => from + span * (i + 0.2 + 0.6 * this.rnd()) / n);
  }

  planArrivals(n) {
    const rushStart = this.rushStart, wobble = s => (this.rnd() - 0.5) * 2 * s;
    const inRush = Math.round(n * RULES.rushShare), before = n - inRush, out = [];
    const gap = Math.min(RULES.arrivalGap, (rushStart - RULES.firstArrival - 1) / Math.max(1, before - 1));
    for (let i = 0; i < before; i++) out.push(RULES.firstArrival + i * gap + wobble(1.2));
    const each = (this.length - rushStart - 3) / Math.max(1, inRush);
    for (let i = 0; i < inRush; i++) out.push(rushStart + 0.4 + i * each + wobble(each * 0.2));
    return out.map(t => Math.max(1, t)).sort((a, b) => a - b);
  }

  // ---- things the player does ------------------------------------------------------------

  tap(i) {
    const cell = this.cells[i];
    if (!this.open || !cell?.block) return false;
    if (this.tank.full) { this.emit('tankfull', { cell: i }); return false; }
    const kind = cell.block.kind;
    this.tank.add(kind);
    this.stats.tapped++;
    this.use('cocoa', COCOA[kind]);
    this.use('cream', 1 - COCOA[kind]);
    cell.block = null;
    this.emit('tap', { cell: i, kind, gold: this.tank.golden });
    if (cell.star) { cell.star = null; this.stats.stars++; this.emit('star', { cell: i }); }
    return true;
  }

  use(what, amount) {
    if (!amount) return;
    this.stats.used[what] += amount;
    const have = Math.min(this.stock[what], amount);
    this.stock[what] -= have;
    if (amount > have) {
      if (!this.delivered[what]) this.emit('delivery', { what });
      this.delivered[what] += amount - have;
    }
  }

  /** Why pip i will not eat right now, or null when it will. */
  refusal(i) {
    const p = this.pips[i];
    if (!this.open || !p) return 'closed';
    if (p.state !== 'idle') return 'busy';
    if (this.tank.n < RULES.scoop) return 'empty';
    if (this.shelf[this.tank.type].length >= this.cfg.shelfSize) return 'full';
    return null;
  }

  feed(i) {
    const why = this.refusal(i);
    if (why) { this.emit('refuse', { pip: i, why }); return false; }
    const p = this.pips[i];
    const filling = this.cfg.filling, add = filling?.left > 0 ? (filling.left--, filling.add) : 0;
    Object.assign(p, this.tank.scoop(), { state: 'swallow', t: 0, progress: 0, add });
    this.use('sugar', 1);
    this.stats.fed++;
    this.emit('feed', { pip: i, kind: p.type, gold: p.gold });
    return true;
  }

  swap() {
    if (this.tanks.length < 2) return false;
    this.active = (this.active + 1) % this.tanks.length;
    this.emit('swap', { tank: this.active });
    return true;
  }

  /** Empties the kettle down the drain, if there is one. The ingredients are gone. */
  pour() {
    if (!this.open || !this.cfg.drain || !this.tank.n) return false;
    this.stats.poured += this.tank.n;
    this.tank.n = this.tank.share = 0;
    this.emit('pour', { tank: this.active });
    return true;
  }

  /** Tap a place at the counter: takes the coins there, or chooses that customer. */
  touch(slot) {
    const g = this.slots[slot];
    if (!this.open || !g) return false;
    if (g.state === 'coins') return this.collect(slot);
    if (g.state !== 'wait') return false;
    this.selected = this.selected === slot ? -1 : slot;
    this.emit('select', { slot: this.selected });
    return true;
  }

  collect(slot) {
    const g = this.slots[slot];
    if (g?.state !== 'coins') return false;
    this.sales += g.coins;
    this.stats.best = Math.max(this.stats.best, g.coins);
    this.slots[slot] = null;
    this.emit('collect', { slot, coins: g.coins });
    return true;
  }

  /** Hands chocolate number `index` of a pile to the chosen customer (or to the only one waiting). */
  serve(type, index = this.shelf[type].length - 1) {
    const pile = this.shelf[type];
    if (!this.open || !pile[index]) return false;
    let slot = this.selected;
    if (this.slots[slot]?.state !== 'wait') {
      const waiting = this.slots.flatMap((g, i) => g?.state === 'wait' ? [i] : []);
      if (waiting.length !== 1) { this.emit('who', { kind: type }); return false; }
      slot = waiting[0];
    }
    const g = this.slots[slot], [choc] = pile.splice(index, 1);
    g.got.push({ type, gold: !!choc.gold, care: choc.care ?? 1, add: choc.add ?? 0 });
    this.emit('serve', { slot, kind: type, gold: !!choc.gold, index });
    if (g.got.length >= g.want) this.rate(slot);
    return true;
  }

  useItem(i) {
    const item = this.items[i];
    if (!this.open || !item) return false;
    if (item === 'ribbon' && this.hearts >= RULES.hearts) { this.emit('noneed', { item }); return false; }
    this.items.splice(i, 1);
    if (item === 'watch') {
      this.length += 10;
      const late = this.arrivals.length ? this.arrivals.at(-1) : this.t;
      this.arrivals.push(Math.max(late, this.length - 11) + 2, Math.max(late, this.length - 11) + 5);
    }
    if (item === 'mints') for (const g of this.slots) if (g?.state === 'wait') g.patience = g.max;
    if (item === 'ribbon') this.hearts++;
    if (item === 'hat') this.hat = 20;
    this.emit('used', { item });
    return true;
  }

  // ---- what happens by itself ------------------------------------------------------------

  /** Does this guest mind that type? Golden chocolate suits everyone. */
  minds(guest, choc) { return !!guest.taste && !choc.gold && this.hat <= 0 && choc.type !== guest.taste; }

  rate(slot) {
    const g = this.slots[slot], wrong = g.got.some(c => this.minds(g, c)), left = g.patience / g.max;
    g.rating = wrong ? 'bad' : left >= RULES.coolAt - 1e-9 ? 'cool' : 'good';
    const factor = { cool: RULES.coolBonus, good: 1, bad: RULES.wrongPay }[g.rating];
    const sum = g.got.reduce((s, c) => s + this.cfg.price * (c.gold ? RULES.goldBonus : 1) * (1 + 0.03 * (c.care - 1) + c.add), 0);
    g.coins = Math.round(sum * factor * (1 + (g.tip ?? 0)) / 10) * 10;
    this.stats.served++;
    for (const c of g.got) { this.stats.sold++; this.stats.soldType[c.type]++; if (c.gold) this.stats.soldGolden++; }
    this.verdict(slot, wrong ? 'taste' : null);
    if (g.item) { this.items.push(g.item); this.stats.items++; this.emit('item', { slot, item: g.item }); g.item = null; }
    if (g.rating === 'cool' && this.rnd() < this.cfg.gifts) { this.stats.gifts++; this.emit('gift', { slot }); }
  }

  verdict(slot, why) {
    const g = this.slots[slot];
    this.stats[g.rating]++;
    if (g.rating === 'cool') this.cools.push(g.id);
    g.state = 'react';
    g.t = 0;
    if (this.selected === slot) this.selected = -1;
    this.emit('rate', { slot, rating: g.rating, who: g.id, why });
    if (g.rating === 'bad') {
      this.hearts--;
      this.emit('heart', { hearts: this.hearts });
    }
  }

  arrive(slot) {
    const here = new Set(this.slots.filter(Boolean).map(g => g.id));
    const free = this.cfg.guests.filter(g => !here.has(g.id)), list = free.length ? free : this.cfg.guests;
    const who = list[pick(this.rnd, list.map(g => g.weight ?? 1))];
    const want = this.rnd() < this.cfg.twos * (who.two ?? 1) ? 2 : 1;
    const max = who.patience * this.cfg.patience * (want > 1 ? 1.15 : 1);
    const item = this.stats.items + this.slots.filter(g => g?.item).length < this.cfg.items && this.rnd() < 0.34
      ? this.cfg.itemKinds?.[Math.floor(this.rnd() * this.cfg.itemKinds.length)] ?? null : null;
    this.slots[slot] = { ...who, want, got: [], max, patience: max, state: 'wait', t: 0, item, coins: 0, rating: null };
    this.stats.arrived++;
    this.emit('arrive', { slot, who: who.id, want });
  }

  wave() {
    const empty = this.cells.flatMap((c, i) => c.block ? [] : [i]);
    let n = Math.min(empty.length, 1 + pick(this.rnd, this.cfg.waveSizes));
    const starred = empty.find(i => this.cells[i].star);
    if (starred !== undefined && this.rnd() < 0.55) { this.put(starred); empty.splice(empty.indexOf(starred), 1); n--; }
    while (n-- > 0 && empty.length) this.put(empty.splice(Math.floor(this.rnd() * empty.length), 1)[0]);
    this.emit('wave');
  }

  put(cell, kind = KINDS[Math.floor(this.rnd() * 3)]) {
    this.cells[cell].block = { kind, t: 0, life: RULES.blockLife };
    this.stats.seen++;
  }

  step(dt) {
    // Small steps, so a slow frame cannot skip over anything.
    while (this.open && dt > 1e-9) { const d = Math.min(dt, 0.05); this.tick(d); dt -= d; }
  }

  tick(dt) {
    this.t += dt;
    this.hat = Math.max(0, this.hat - dt);
    if (!this.rush && this.t >= this.rushStart) { this.rush = true; this.emit('rush'); }

    for (const [i, c] of this.cells.entries()) {
      if (c.block && (c.block.t += dt) >= c.block.life) { this.emit('expire', { cell: i, kind: c.block.kind }); c.block = null; }
      if (c.star && (c.star.t += dt) >= RULES.starLife) { this.emit('starlost', { cell: i }); c.star = null; }
    }
    if (this.t >= this.nextWave) { this.nextWave += RULES.waveGap; this.wave(); }
    if (this.starTimes.length && this.t >= this.starTimes[0]) {
      const empty = this.cells.flatMap((c, i) => c.block || c.star ? [] : [i]);
      if (empty.length) {
        this.starTimes.shift();
        const i = empty[Math.floor(this.rnd() * empty.length)];
        this.cells[i].star = { t: 0 };
        this.emit('starshow', { cell: i });
      }
    }

    for (const [i, p] of this.pips.entries()) this.digest(i, p, dt);

    for (const [i, g] of this.slots.entries()) {
      if (!g) continue;
      g.t += dt;
      if (g.state === 'wait' && (g.patience -= dt) <= 0) { g.patience = 0; g.rating = 'bad'; g.coins = 0; this.verdict(i, 'slow'); }
      else if (g.state === 'react' && g.t >= RULES.react) {
        if (g.coins) { g.state = 'coins'; g.t = 0; this.emit('coins', { slot: i, coins: g.coins }); }
        else { this.slots[i] = null; this.emit('leave', { slot: i }); }
      } else if (g.state === 'coins' && g.t >= RULES.coinLife * this.cfg.coinLife) {
        this.stats.lostCoins += g.coins;
        this.slots[i] = null;
        this.emit('coinslost', { slot: i, coins: g.coins });
      }
    }
    if (this.arrivals.length && this.t >= this.arrivals[0]) {
      const slot = [1, 0, 2].find(i => !this.slots[i]);
      if (slot !== undefined) { this.arrivals.shift(); this.arrive(slot); }
    }

    if (this.hearts <= 0) this.close('hearts');
    else if (this.t >= this.length) this.close('time');
  }

  digest(i, p, dt) {
    if (p.state === 'idle') return;
    p.t += dt;
    const quick = 1 - 0.07 * (p.speed - 2);
    const next = { swallow: ['cook', RULES.swallow], cook: ['rest', RULES.cook * quick], rest: ['idle', RULES.rest * quick] };
    const [state, length] = next[p.state];
    p.progress = Math.min(1, p.t / length);
    if (p.t < length) return;
    p.t -= length;
    p.state = state;
    p.progress = 0;
    if (state === 'rest') this.emit('cooked', { pip: i, kind: p.type });
    if (state !== 'idle') return;
    this.stats.made[p.type]++;
    if (p.gold) this.stats.golden++;
    const room = this.shelf[p.type].length < this.cfg.shelfSize;
    if (room) this.shelf[p.type].push({ gold: p.gold, care: p.care, add: p.add });
    else this.stats.wasted++;
    this.emit('drop', { pip: i, kind: p.type, gold: p.gold, lost: !room });
  }

  close(why) {
    this.open = false;
    this.selected = -1;
    for (const [i, g] of this.slots.entries()) {
      if (g?.coins) { this.sales += g.coins; this.stats.best = Math.max(this.stats.best, g.coins); }
      this.slots[i] = null;
    }
    this.emit('close', { why });
  }
}
