// The first lesson, at the real machine but without a clock. Each step waits for the player to do it.

import { ShopDay, TYPES } from './engine.js';
import { person } from './art.js';
import { h, esc } from './stage.js';
import { sound } from './audio.js';

const STEPS = [
  { text: 'Blocks pop up in the moulds. Tap them before they sink. Get six into the kettle.', on: 'grid', done: v => v.d.stats.tapped >= 6 },
  { text: 'The label says what your mix would make. Cocoa makes it darker, cream makes it whiter, and caramel is half of each.', on: 'tanks', button: 'Got it' },
  { text: 'Now tap a pip. It eats three blocks and turns them into a chocolate.', on: 'bench', done: v => v.d.stats.fed >= 1 },
  { text: 'It needs a moment to cook. You can feed the others while you wait.', on: 'bench', done: v => TYPES.some(t => v.d.shelf[t].length) },
  { text: 'Here’s Nana Wool. Tap her, then tap a chocolate.', on: 'slot', low: true, begin: v => {
    v.d.slots[1] = { id: 'nana', taste: null, want: 1, got: [], max: 90, patience: 90, state: 'wait', t: 0, item: null, coins: 0, rating: null };
    v.d.emit('arrive', { slot: 1, who: 'nana', want: 1 });
  }, done: v => v.d.stats.served >= 1 },
  { text: 'Fast service earns a Cool. Tap the coins before they vanish.', on: 'slot', low: true, done: v => v.d.sales > 0 },
  { text: 'That’s the whole trade! The sun is your clock. When it reaches the crowd, so does everyone else.', on: 'track', button: 'Open the doors' },
];

export async function teach(view) {
  const card = h(`<div class="lesson"><span class="teacher">${person('praline', 'happy')}</span><div><p></p><button class="btn small"></button></div><button class="skip">Skip the lesson</button></div>`);
  const text = card.querySelector('p'), button = card.querySelector('.btn');
  let skipped = false, press = null;
  button.addEventListener('click', () => { sound('tap'); press?.(); });
  card.querySelector('.skip').addEventListener('click', () => { skipped = true; press?.(); });
  view.root.append(card);
  view.paused = false;
  const target = { grid: view.e.grid, tanks: view.e.tanks, bench: view.e.bench, slot: view.e.slots[1], track: view.root.querySelector('.track') };
  for (const step of STEPS) {
    if (skipped || view.over) break;
    text.innerHTML = esc(step.text);
    button.hidden = !step.button;
    button.textContent = step.button ?? '';
    card.classList.toggle('low', !!step.low);
    card.animate?.([{ transform: 'scale(.96)' }, { transform: 'scale(1)' }], { duration: 160 });
    target[step.on].classList.add('look');
    step.begin?.(view);
    await new Promise(next => {
      if (step.button) { press = next; return; }
      press = () => { clearInterval(poll); next(); };
      const poll = setInterval(() => { if (view.over || step.done(view)) press(); }, 120);
    });
    target[step.on].classList.remove('look');
  }
  card.remove();
  if (view.over) return;
  view.s.taught = true;
  view.paused = true;
  view.start(new ShopDay(view.cfg));
  view.opening();
}
