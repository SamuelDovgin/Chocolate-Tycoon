import { copper } from './edition.js';

// The first lesson, at the real machine but without a clock. Each step waits for the player to do it.

import { ShopDay, TYPES, RULES } from './engine.js';
import { person, icon } from './art.js';
import { h, esc } from './stage.js';
import { sound } from './audio.js';

const SEAT = RULES.places[0];             // the place at the counter that fills first
const STEPS = [
  { text: 'Blocks pop up in the moulds. Tap them before they sink. Get six into the kettle.', on: 'grid', done: v => v.d.stats.tapped >= 6 },
  { text: 'The label says what your mix would make. Cocoa makes it darker, cream makes it whiter, and caramel is half of each.', on: 'tanks', button: 'Got it' },
  { text: 'Now tap a pip. It eats three blocks and turns them into a chocolate.', on: 'bench', done: v => v.d.stats.fed >= 1 },
  { text: 'It needs a moment to cook. You can feed the others while you wait.', on: 'bench', done: v => TYPES.some(t => v.d.shelf[t].length) },
  { text: copper ? 'Here’s Nana Wool. Tap a chocolate and it goes to her. In a queue, tap whoever you want to serve first.' : 'Here’s Nana Wool. Tap her, then tap a chocolate.', on: copper ? 'case' : 'slot', low: true, begin: v => {
    v.d.slots[SEAT] = { id: 'nana', taste: null, want: 1, got: [], max: copper ? 1e7 : 90, patience: copper ? 1e7 : 90, state: 'wait', t: 0, item: null, coins: 0, rating: null };
    v.d.aim();
    v.d.emit('arrive', { slot: SEAT, who: 'nana', want: 1 });
  }, done: v => v.d.stats.served >= 1 },
  { text: 'Fast service earns a Cool. Tap the coins before they vanish.', on: 'slot', low: true, done: v => v.d.sales > 0 },
  { text: copper ? 'Your first sale counts today! Watch the timer drain toward the crowd. That’s when the rush begins.' : 'That’s the whole trade! The sun is your clock. When it reaches the crowd, so does everyone else.', on: 'track', button: 'Open the doors' },
];

export async function teach(view) {
  const card = h(`<div class="lesson"><span class="teacher">${person('praline', 'happy')}</span><div><p></p><button class="btn small"></button></div><button class="skip">${icon('leave')}Skip the lesson</button></div>`);
  const text = card.querySelector('p'), button = card.querySelector('.btn');
  let skipped = false, press = null;
  button.addEventListener('click', () => { sound('tap'); press?.(); });
  card.querySelector('.skip').addEventListener('click', () => { skipped = true; press?.(); });
  view.root.append(card);
  view.paused = false;
  const target = { grid: view.e.grid, tanks: view.e.tanks, bench: view.e.bench, slot: view.e.slots[SEAT], case: view.e.case, track: view.root.querySelector('.track') };
  for (const step of STEPS) {
    if (skipped || view.over) break;
    text.innerHTML = esc(step.text);
    button.hidden = !step.button;
    button.innerHTML = step.button ? icon('play') + step.button : '';
    card.classList.toggle('low', !!step.low);
    card.animate?.([{ transform: 'scale(.96)' }, { transform: 'scale(1)' }], { duration: 160 });
    target[step.on].classList.add('look');
    step.begin?.(view);
    await new Promise(next => {
      if (step.button) { press = next; return; }
      press = () => { clearInterval(poll); next(); };
      // The frame is put back every time: a place at the counter is drawn afresh with everything that happens there.
      const poll = setInterval(() => { if (view.over || step.done(view)) press(); else target[step.on].classList.add('look'); }, 120);
    });
    target[step.on].classList.remove('look');
  }
  card.remove();
  if (view.over) return;
  view.s.taught = true;
  view.paused = true;
  const day = new ShopDay(view.cfg);
  if (copper && view.d.sales) {
    day.sales = view.d.sales;
    day.stats = view.d.stats;
    day.stats.arrived = 1;
    day.cools = view.d.cools;
    day.shelf = view.d.shelf;
    day.tanks = view.d.tanks;
    day.pips = view.d.pips;
  }
  view.start(day);
  view.opening();
}
