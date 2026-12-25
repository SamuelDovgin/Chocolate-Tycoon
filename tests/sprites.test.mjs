// The painted pictures. tests/sprites-copper.test.mjs runs all of this again for the Copper Kettle edition.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { copper } from '../dist/edition.js';
import { block, choc, egg, gear, icon, look, person, pip, CRUMBS, SHAPES } from '../dist/art.js';
import { house, HOUSE_IDS, SPOTS } from '../dist/scenes.js';
import { DESIGNS, FILLINGS, GUESTS, INGREDIENTS, ITEMS, PLACES, TOPPINGS, UPGRADES } from '../dist/data.js';
import { KINDS } from '../dist/engine.js';
import { GRADES } from '../dist/copper/pips.js';
import { HUES, POSES, pipDefs, shades } from '../dist/village/pips.js';
import { coatings, ingredient } from '../dist/village/sprites.js';

const dist = new URL('../dist/', import.meta.url), read = f => readFileSync(new URL(f, dist), 'utf8');
const list = (dir, end) => readdirSync(new URL(dir, dist)).filter(f => f.endsWith(end)).map(f => dir + f);

/** A picture cut from a painted sheet: well formed, and the sheet is there. */
function painted(markup, what) {
  assert.doesNotMatch(markup, /undefined|NaN|Infinity/, what);
  const src = markup.match(/<image[^>]* href="([^"]+)"/)?.[1];
  assert.ok(src && existsSync(new URL(src)), `no painted sheet for ${what}`);
}
/** Where a picture is cut from: which sheet, and where on it. */
const cut = markup => markup.match(/href="([^"]+)"/)[1] + markup.match(/viewBox="(\d[^"]*)" overflow|<g transform="([^"]+)"><image/).slice(1).find(Boolean);

test('every guest, Madame Praline and the pips have a painted portrait of their own', () => {
  const faces = [...GUESTS.map(g => g.id), 'praline', 'sprout'].map(id => [id, person(id)]);
  for (const [id, markup] of faces) painted(markup, id);
  assert.equal(new Set(faces.map(([, m]) => cut(m))).size, faces.length);
  assert.match(person('nana', 'happy'), /class="person happy"/);
});

test('the pips are one painting in 27 poses: yellow as it was painted, and five tints of it', () => {
  assert.deepEqual(HUES, ['terracotta', 'honey', 'plum', 'rose', 'sky', 'moss']);  // these names are in saved games
  for (const hue of HUES) {
    painted(pip(hue), hue);
    assert.equal(pip(hue).includes(`url(#pip-${hue})`), hue !== 'honey', hue);
    assert.equal(pipDefs.includes(`id="pip-${hue}"`), hue !== 'honey', hue);
  }
  assert.equal(new Set(HUES.map(hue => pip(hue))).size, 6);
  assert.equal(pip('no such colour'), pip('honey'));
  assert.equal(new Set(POSES.map(pose => cut(pip('honey', '', pose)))).size, 27);
  assert.equal(cut(icon('sleep')), cut(pip('honey', '', 'smile')));
});

test('a pip at work drinks from the pipe, chews, and has the chocolate on its head until it flies off', () => {
  const bare = POSES.slice(POSES.indexOf('pop')), moments = Array.from({ length: 401 }, (_, i) => i / 400);
  for (const still of [false, true]) {
    for (const act of ['idle', 'full', 'hungry', 'swallow', 'cook', 'rest']) {
      const film = moments.map(k => look(act, { k, seconds: 3, t: k * 9, still }));
      for (const now of film) {
        assert.ok(POSES.includes(now.pose), `${act} shows ${now.pose}`);
        for (const n of ['x', 'y', 'sx', 'sy', 'pipe']) assert.ok(Number.isFinite(now[n]), `${act} ${n}`);
        assert.equal(bare.includes(now.pose), !!now.treat, `${now.pose}: a head has either a tuft or a chocolate`);
        assert.ok(!now.mix || now.pose === 'wide' && now.pipe === 1, 'the mix pours from the pipe into an open mouth');
      }
      // The mix comes first and never again, then the mouthful. The chocolate, once it is out, stays.
      const when = part => film.flatMap((now, i) => now[part] ? [i] : []), mix = when('mix'), sip = when('sip'), treat = when('treat');
      assert.equal(mix.length > 0 && sip.length > 0, act === 'cook', act);
      if (act === 'cook') { assert.equal(mix[0], 0); assert.equal(mix.length + sip.length, film.length); assert.ok(mix.at(-1) < sip[0]); }
      assert.equal(treat.length > 0, act === 'rest', act);
      if (act === 'rest') { assert.equal(treat.at(-1), 400); assert.equal(treat.length, 401 - treat[0]); assert.equal(film[400].treat.size, 1); assert.ok(treat[0] > 100); }
    }
  }
  const gulps = [0, .1, .2, .3, .4].map(k => look('cook', { k }).mix.level);
  assert.deepEqual(gulps, [...gulps].sort((a, b) => a - b), 'the mouth fills up');
  assert.deepEqual(look('cook', { k: .3, t: 2, still: true }), look('cook', { k: .1, t: 7, still: true }), 'a still picture');
});

test('the mix a pip drinks has the colour of the kettle, with a shade darker and a gleam lighter than itself', () => {
  const light = colour => (colour[0] === '#' ? [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16)) : colour.match(/\d+/g).map(Number)).reduce((a, b) => a + b);
  for (const colour of ['rgb(255 241 214)', 'rgb(184 112 62)', 'rgb(62 26 22)', '#ffc62e']) {
    const s = shades(colour);
    assert.equal(s['--mix'], colour);
    assert.ok(light(s['--deep']) < light(colour) && light(s['--gleam']) > light(colour) && light(s['--lit']) > light(colour), colour);
  }
});

test('blocks are painted, square in Classic and round in Copper Kettle, and a round one flies to the kettle', () => {
  for (const kind of KINDS) {
    assert.equal(CRUMBS[kind].length, 3);
    painted(block(kind), kind);
    painted(ingredient(kind, true), `${kind} drop`);
    assert.notEqual(ingredient(kind, false), ingredient(kind, true));
    assert.ok(block(kind).includes(ingredient(kind, copper)), kind);
    assert.ok(block(kind, true).includes(ingredient(kind, true)), kind);
  }
});

test('every mould has a painting and a tracing guide; white, dark and golden are recoloured from it', () => {
  for (const { id } of DESIGNS) assert.ok(SHAPES[id], id);
  const all = Object.keys(SHAPES).map(id => [id, choc(id, 'milk')]);             // Copper Kettle's six dearest are in here, too
  for (const [id, markup] of all) painted(markup, id);
  assert.equal(new Set(all.map(([, m]) => cut(m))).size, all.length);
  painted(choc('star', 'milk'), 'star');
  for (const type of ['white', 'dark', 'golden']) {
    assert.ok(choc('heart', type === 'golden' ? 'milk' : type, { gold: type === 'golden' }).includes(`url(#coating-${type})`), type);
    assert.ok(coatings.includes(`id="coating-${type}"`), type);
  }
  assert.doesNotMatch(choc('heart', 'milk'), /coating-/);
  const own = choc('own', 'milk', { own: [1, 4, 0] });
  assert.match(own, /<rect/);
  assert.doesNotMatch(own, /<image/);
  const toppings = Object.keys(TOPPINGS).map(id => icon(id));                      // drawn, like the sweets they go on
  for (const markup of toppings) assert.doesNotMatch(markup, /undefined|NaN/);
  assert.equal(new Set(toppings).size, 3);
});

test('every fitting, and each of its steps, has a picture of its own', () => {
  const all = UPGRADES.flatMap(u => u.steps.map((_, i) => [`${u.id} ${i + 1}`, gear(u.id, i)]));
  // Copper Kettle sells these two. Classic only shows their pictures.
  for (const id of ['duo', 'motor']) if (!UPGRADES.some(u => u.id === id)) all.push([id, gear(id)]);
  for (const [what, markup] of all) painted(markup, what);
  assert.equal(new Set(all.map(([, m]) => cut(m))).size, all.length);
});

test('every grade of egg has a painting of its own', () => {
  const all = Object.keys(GRADES).map(grade => [grade, egg(grade)]);
  for (const [grade, markup] of all) painted(markup, `the ${grade} egg`);
  assert.equal(new Set(all.map(([, m]) => cut(m))).size, 4);
});

test('every place has a house of its own, and those on the map of the Classic a spot in each shape of screen', () => {
  const ids = PLACES.map(p => p.id), pictures = HOUSE_IDS.map(id => house(id));
  assert.deepEqual(ids.filter(id => !HOUSE_IDS.includes(id)), []);
  assert.equal(new Set(pictures).size, pictures.length);
  assert.equal(ids.includes('bazaar'), copper);                                    // Classic shows the stall at the Quay
  assert.equal(ids.includes('quay'), !copper);
  if (!copper) for (const shape of ['tall', 'wide', 'short']) {
    for (const id of ids) {
      const [x, y, size] = SPOTS[shape][id];
      assert.ok(x > 0.05 && x < 0.95 && y > 0.15 && y <= 1 && size >= 0.9, `${id} on a ${shape} screen`);
    }
  }
});

test('every small picture the game asks for by name is painted, and every painted one is asked for', () => {
  const files = [...list('', '.js'), ...list('copper/', '.js')].map(read);
  const named = new Set([...Object.keys(INGREDIENTS), ...Object.keys(FILLINGS), ...Object.keys(ITEMS)]);
  for (const source of files) for (const [, name] of source.matchAll(/\bicon\('([\w-]+)'/g)) named.add(name);
  for (const name of named) painted(icon(name), name);
  assert.equal(new Set([...named].map(n => cut(icon(n)))).size, named.size);

  // The names on the three sheets of small pictures, read from the table of where each is cut.
  const table = read('village/sprites.js'), sheets = [];
  for (const start of ['const items = {', 'const controls = {', 'const actions = {']) {
    const from = table.indexOf(start);
    assert.ok(from > 0, start);
    sheets.push(...[...table.slice(from, table.indexOf('};', from)).matchAll(/(\w+): \[/g)].map(m => m[1]));
  }
  assert.equal(sheets.length, 48);
  const all = files.join('\n');
  for (const name of sheets) assert.ok(all.includes(`'${name}'`), `the painted ${name} is not used`);
});

test('every painted sheet is used, and every file the pages and styles name is there', () => {
  const pages = ['index.html', 'classic/index.html'], styles = ['', 'village/', 'copper/'].flatMap(d => list(d, '.css'));
  const manifests = ['manifest.webmanifest', 'classic/manifest.webmanifest'];
  const sources = [...pages, ...styles, ...manifests, ...['', 'copper/', 'village/'].flatMap(d => list(d, '.js'))].map(f => [f, read(f)]);
  for (const [file, source] of sources) {
    for (const [, asset] of source.matchAll(/(?:(?:href|src)="|url\(|new URL\('|sheet\('|"src": ")((?!https?:|data:)[\w./-]+\.(?:png|webp|svg|css|js|webmanifest))/g)) {
      assert.ok(existsSync(new URL(asset, new URL(file, dist))), `${file} names ${asset}, which is missing`);
    }
  }
  const all = sources.map(([, source]) => source).join('\n'), art = readdirSync(new URL('village/', dist)).filter(f => /\.(webp|png)$/.test(f));
  for (const sheet of art) {
    assert.ok(all.includes(sheet) || all.includes(`sheetUrl('${sheet.replace(/\.\w+$/, '')}')`), `${sheet} is not used`);
  }
  for (const page of pages) {                                                      // the sideways phone's rules have the last word
    const sheets = [...read(page).matchAll(/rel="stylesheet" href="([^"]+\.css)"/g)].map(m => m[1].replace('../', ''));
    assert.deepEqual(sheets.filter(f => !f.startsWith('copper/')), ['style.css', 'village/town.css', 'village/controls.css', 'village/short.css'], page);
    assert.equal(sheets.at(-1), 'village/short.css', page);
  }
  // Each game fetches its paintings ahead of time: the title's own comes with the page, and the endless game shows all of them.
  const ahead = file => JSON.parse(read(file).match(/\bbegin\((\[[^\]]+\])\)/)[1].replaceAll("'", '"'));
  for (const names of [ahead('app.js'), ahead('copper/app.js')]) {
    assert.equal(new Set(names).size, names.length);
    for (const name of names) assert.ok(art.includes(`${name}.webp`), name);
  }
  assert.deepEqual([...ahead('copper/app.js'), 'boutique'].sort(), art.filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort());
});

test('a hop or a shake leaves alone the transform that holds an element in its place', () => {
  const lines = readFileSync(new URL('shop.js', dist), 'utf8').split('\n').map(l => l.trim());
  for (const [name, by] of [['bump(', 'scale:'], ['shake(', 'translate:']]) {
    const line = lines.find(l => l.startsWith(name));
    assert.ok(line.includes(by), name);
    assert.doesNotMatch(line, /transform/, name);
  }
});
