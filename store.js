import { copper } from './edition.js';

// Saving. Everything stays in this browser. Where storage is blocked, the game still runs until the tab closes.

import { load } from './career.js';
import { prefs as audio } from './audio.js';

const GAME = copper ? 'praline-lane-copper' : 'praline-lane', PREFS = GAME + '-settings';
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
/** False where there is nowhere to save. */
const write = (key, text) => { try { localStorage.setItem(key, text); return true; } catch { return false; } };

/** sound, music, and tastes: always show what each guest likes. That one used to be off until it was asked for, and
 *  every other switch stored the "off" along with itself. So a stored one from before version 2 was nobody's choice. */
export const prefs = Object.assign(audio, { tastes: true, v: 2 });
try {
  const kept = JSON.parse(read(PREFS) ?? '{}');
  if (kept.v !== 2) delete kept.tastes;
  Object.assign(prefs, kept, { v: 2 });
} catch { /* keep the defaults */ }
export const savePrefs = () => write(PREFS, JSON.stringify(prefs));

export const saveGame = s => write(GAME, JSON.stringify(s));
export const savedGame = () => load(read(GAME) ?? '');

/** The day of the shop in the other game, if there is one: the 30-day Classic's from the endless game, and the other way round. */
export function otherDay() {
  try { return JSON.parse(read(copper ? 'praline-lane' : 'praline-lane-copper'))?.day ?? null; } catch { return null; }
}

// An optional restore point is independent of the normal rolling autosave.
export const checkpoint = () => load(read(GAME + '-checkpoint') ?? '');
export function saveCheckpoint(s) {
  const key = GAME + '-checkpoint', data = JSON.stringify(s);
  write(key, data);
  return read(key) === data;
}
