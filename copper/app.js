// The endless game: which screen comes next. A day is a card, the lane in the morning, the shop, the results, and the
// lane at night. There is no last one.

import { begin } from '../begin.js';
import * as C from '../career.js';
import { playDay } from '../shop.js';
import { DESIGNS } from '../data.js';
import { toast } from '../stage.js';
import { checkpoint, prefs, saveGame, savedGame } from '../store.js';
import { stamp } from './calendar.js';
import { lane } from './lane.js';
import { dayEnd } from './dayend.js';
import { ring, keep } from './pages.js';
import { title, rent, bloom } from './front.js';
import { talk, letter, dayCard, signName, sure, tell } from './talk.js';
import { OPENING, SIGNED, LETTER, EVENINGS, FIRSTS, morningWords, eveningWords } from './story.js';

begin(['daybreak', 'chef', 'portraits', 'houses', 'port', 'lane', 'pips', 'bottle', 'mixes', 'bonbons', 'controls', 'treasures', 'actions', 'fittings', 'moulds', 'eggs', 'moonlight']);

let s = savedGame(), warned = false;
const save = () => saveGame(s);
/** Some browsers keep nothing. That is said once, while there is time to read it. */
const saveOrSay = async () => { if (save() || warned) return; warned = true; await tell('This browser won’t let the game save anything. You can play, but when you close this page, your shop is gone.', { who: 'praline' }); };
/** A conversation for the first time something happens. */
const once = async what => { if (s.seen['told ' + what]) return; s.seen['told ' + what] = s.day; save(); await talk(FIRSTS[what], s.name); };

/** The first morning: how the shop came to be yours. */
async function opening() {
  await talk(OPENING, s.name);
  s.name = await signName(s.name);
  save();
  await talk(SIGNED, s.name);
  await letter(LETTER, s.name);
  if (!await sure('Shall I show you how the kettle works?', { who: 'praline' })) s.taught = true;
  save();
  return 'open';
}
/** Whoever has something to say this morning. */
async function morning() {
  if (s.told === s.day) return;
  s.told = s.day;
  save();
  await talk(morningWords(s.day), s.name);
  if (s.day === 12 && s.designs.tile === false) await tell('You got the Tile mould.', { who: 'fern' });
  // One of these a morning. The others keep until tomorrow, except an egg that has just hatched, so that comes first.
  const news = Object.entries({
    sprout: s.born.length, short: s.gold < 0, tired: s.shut >= 3, bloom: s.bloom && s.bloom < s.day,
    rack: DESIGNS.every(d => s.designs[d.id]), jar: s.day > 18 && s.stars >= C.STAR_CAP,
  }).find(([what, now]) => now && !s.seen['told ' + what]);
  if (news) await once(news[0]);
}
async function evening() {
  if (s.toldAt === s.day) return;
  const from = Math.max(s.toldAt ?? 0, s.day - 3);            // what a night in kept you from hearing comes first
  s.toldAt = s.day;
  save();
  for (let day = from + 1; day < s.day; day++) await talk(EVENINGS[day], s.name);
  await talk(eveningWords(s.day), s.name);
  if (s.gifts) await once('gift');
}

/** Goes on until the player leaves for the title page. */
async function career() {
  for (;;) {
    if (s.phase === 'morning') {
      if (s.day === 1 && s.read !== 1) await lane(s, save, opening);
      if (s.read !== s.day) { await dayCard(s); s.read = s.day; save(); }
      if (s.day > 1) {
        const next = await lane(s, save, morning);
        if (next === 'quit') return;
        if (next === 'bloom') { await bloom(s); continue; }
      }
      const stocked = C.openShop(s);
      save();
      if (stocked) setTimeout(() => toast('Quest complete!', { cls: 'gold', ms: 1800 }), 1700);
      const day = await playDay(s, { tutorial: !s.taught, reminders: prefs, pause: shift => ring(s, save, { shift }) });
      if (!day) return;
      const report = C.settle(s, day);
      save();
      await dayEnd(s, report);
    }
    const next = s.night === 'in' ? await tell('You lost all 3 hearts today, dear, so there’s no going out tonight. You’ll have them back in the morning.', { who: 'praline' }) : await lane(s, save, evening);
    if (next === 'quit') return;
    if (next === 'bloom') { await bloom(s); continue; }
    if (next?.state) { s = next.state; save(); toast(`It’s the morning of ${stamp(s.day)} again.`); continue; }
    if (C.rentDue(s)) await rent(s, save);
    C.sleep(s);
    await saveOrSay();
    if (next === 'save') await keep(s);
  }
}

for (;;) {
  const start = await title(s);
  if (start === 'new') { s = C.newGame(); await saveOrSay(); }
  if (start === 'restore') { s = checkpoint(); if (!s) continue; save(); }
  await career();
}
