// The 30-day Classic: which screen comes next. The endless game has its own flow in copper/app.js.

import { coatings } from './village/sprites.js';
import * as C from './career.js';
import { playDay } from './shop.js';
import { town } from './town.js';
import { title, gazette, results, menu, deed } from './cards.js';
import { toast } from './stage.js';
import { wake } from './audio.js';
import { prefs, saveGame, savedGame } from './store.js';

for (const type of ['pointerdown', 'keydown']) addEventListener(type, wake, true);
document.body.insertAdjacentHTML('afterbegin', coatings);

let s = savedGame();
const save = () => saveGame(s);

/** Days follow each other until the player leaves for the title page. */
async function career() {
  for (;;) {
    if (s.phase === 'morning') {
      if (s.read !== s.day) { await gazette(s); s.read = s.day; save(); }
      if (s.day >= 4) {                    // before that there is nowhere to go yet
        const next = await town(s, save);
        if (next === 'quit') return;
        if (next.state) { s = next.state; save(); toast(`The morning of day ${s.day}, again.`); continue; }
      }
      const stocked = C.openShop(s);
      save();
      if (stocked) setTimeout(() => toast('Quest done!', { cls: 'gold', ms: 1800 }), 1700);
      const day = await playDay(s, { tutorial: !s.taught, reminders: prefs, pause: () => menu(s, { shop: true }) });
      if (!day) return;
      const report = C.settle(s, day);
      save();
      await results(s, report);
    }
    if (s.night === 'out' && (s.day >= 7 || s.gifts) && await town(s, save) === 'quit') return;
    if (C.deedDue(s)) await deed(s, save);
    const { n, gold } = C.surplus(s);
    if (C.sellSurplus(s)) setTimeout(() => toast(`Captain Brine took ${n} leftover${n > 1 ? 's' : ''} for ${gold.toLocaleString('en')} gold.`), 600);
    C.sleep(s);
    save();
  }
}

for (;;) {
  if (await title(s) === 'new') { s = C.newGame(); save(); }
  await career();
}
