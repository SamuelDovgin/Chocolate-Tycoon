// The switches under Options, and what becomes of the ones a browser kept from an earlier version. Both editions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

/** Starts the game's settings on what a browser had kept, does something, and tells the switches and what is kept then. */
function open(edition, kept, act = '', blocked = false) {
  const key = edition === 'copper' ? 'praline-lane-copper-settings' : 'praline-lane-settings';
  const run = `const kept = new Map(${JSON.stringify(kept === null ? [] : [[key, kept]])});
globalThis.document = { documentElement: { dataset: { edition: '${edition}' } }, addEventListener() {} };
globalThis.addEventListener = () => {};
globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => { if (${blocked}) throw new Error('blocked'); kept.set(k, String(v)); } };
const { prefs, savePrefs, saveGame, savedGame } = await import('./dist/store.js');
let out = null;
${act}
console.log(JSON.stringify({ prefs, out, kept: kept.get('${key}') ?? null }));`;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', run], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }));
}

for (const edition of ['copper', 'classic']) test(`${edition}: customers show what they like unless the player says otherwise`, () => {
  assert.equal(open(edition, null).prefs.tastes, true, 'on for a new player');
  const old = open(edition, '{"sound":false,"music":true,"tastes":false}').prefs;
  assert.deepEqual([old.tastes, old.sound, old.music], [true, false, true], 'an old "off" came along with another switch, which stays');
  const off = open(edition, null, 'prefs.tastes = false; savePrefs();').kept;
  assert.equal(open(edition, off).prefs.tastes, false, 'an "off" of their own stays off');
  const both = open(edition, off, 'prefs.sound = false; savePrefs();').kept;
  assert.deepEqual([open(edition, both).prefs.tastes, open(edition, both).prefs.sound], [false, false], 'also after another switch');
  for (const junk of ['', 'null', '{', '7']) assert.equal(open(edition, junk).prefs.tastes, true, `survives ${JSON.stringify(junk)}`);
});

test('saving says whether it worked, so that a browser that keeps nothing can be told from one that does', () => {
  const act = "const C = await import('./dist/career.js'), s = C.newGame(5); out = [saveGame(s), savedGame()?.seed ?? null];";
  assert.deepEqual(open('copper', null, act).out, [true, 5]);
  assert.deepEqual(open('copper', null, act, true).out, [false, null]);
});
