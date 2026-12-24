import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { block, choc, gear, icon, CRUMBS, SHAPES } from '../dist/art.js';
import { DESIGNS, FILLINGS, INGREDIENTS, ITEMS, TOPPINGS, UPGRADES } from '../dist/data.js';
import { KINDS } from '../dist/engine.js';
import { coatings, ingredient, sweet } from '../dist/village/sprites.js';

function checkSprite(markup) {
  assert.doesNotMatch(markup, /undefined|NaN|Infinity/);
  const src = markup.match(/<image href="([^"]+)"/)?.[1];
  assert.ok(src && existsSync(new URL(src)), 'Missing sprite sheet for ' + markup);
}

test('each fitting and its upgrades have distinct illustrations', () => {
  const illustrations = [];
  for (const { id, steps } of UPGRADES) {
    for (let i = 0; i < steps.length; i++) illustrations.push(gear(id, i));
  }
  illustrations.push(gear('duo'), gear('motor'));
  illustrations.forEach(checkSprite);
  const pictures = illustrations.map(s => s.match(/<g transform="([^"]+)"/)[1]);
  assert.equal(new Set(pictures).size, illustrations.length);
});

test('the tap grid, pantry, power-ups and rewards have art', () => {
  for (const kind of KINDS) {
    assert.equal(CRUMBS[kind].length, 3);
    checkSprite(block(kind));
    checkSprite(ingredient(kind, true));
    assert.notEqual(ingredient(kind, false), ingredient(kind, true));
  }
  for (const id of Object.keys(TOPPINGS)) assert.doesNotMatch(icon(id), /undefined|NaN/);
  assert.equal(new Set(Object.keys(TOPPINGS).map(id => icon(id))).size, 3);
  for (const id of [...Object.keys(INGREDIENTS), ...Object.keys(FILLINGS), ...Object.keys(ITEMS),
    'gift', 'coin', 'heart', 'star', 'seed', 'book', 'ledger', 'paper', 'options']) checkSprite(icon(id));
});

test('each standard mould has a tracing guide and a sprite, while custom sweets keep their pixels', () => {
  for (const { id } of DESIGNS) assert.ok(SHAPES[id], id);
  const pictures = Object.keys(SHAPES).map(id => choc(id, 'milk'));                // Copper Kettle's six dearest are in here, too
  pictures.forEach(checkSprite);
  assert.equal(new Set(pictures).size, Object.keys(SHAPES).length);
  checkSprite(sweet('star', 'milk'));
  for (const type of ['white', 'dark', 'golden']) {
    const markup = choc('heart', type === 'golden' ? 'milk' : type, { gold: type === 'golden' });
    assert.ok(markup.includes('url(#coating-' + type + ')'));
    assert.ok(coatings.includes('id="coating-' + type + '"'));
  }
  const own = choc('own', 'milk', { own: [1, 4, 0] });
  assert.match(own, /<rect/);
  assert.doesNotMatch(own, /<image/);
});

test('every control, tool and award has its own sprite', () => {
  const keys = [
    'close', 'pause', 'check', 'play', 'sound', 'mute', 'music', 'help',
    'lock', 'back', 'drain', 'crowd', 'sun', 'moon', 'eraser', 'pencil',
    'home', 'map', 'bookmark', 'leave', 'deed', 'key', 'basket', 'flower',
    'sleep', 'trophy', 'medal', 'rosette', 'mirror', 'trash', 'tastes', 'palette',
  ];
  const pictures = keys.map(k => icon(k));
  pictures.forEach(checkSprite);
  assert.equal(new Set(pictures).size, keys.length);
});

test('all local artwork and styles referenced by both editions are present', () => {
  const files = readdirSync(new URL('../dist/', import.meta.url), { recursive: true }).filter(path => /\.(html|css|js)$/.test(path));
  assert.ok(files.length > 30);
  for (const path of files) {
    const file = new URL('../dist/' + path, import.meta.url);
    const source = readFileSync(file, 'utf8');
    for (const [, asset] of source.matchAll(/(?:href="|url\(|new URL\('|sheet\(')([\w./-]+\.(?:png|webp|css))/g)) {
      assert.ok(existsSync(new URL(asset, file)), path + ' references missing ' + asset);
    }
    for (const [, name] of source.matchAll(/\bicon\('([\w-]+)'/g)) checkSprite(icon(name));
  }
  for (const path of ['manifest.webmanifest', 'classic/manifest.webmanifest']) {
    const manifest = new URL('../dist/' + path, import.meta.url), { icons, start_url } = JSON.parse(readFileSync(manifest, 'utf8'));
    for (const { src } of icons) assert.ok(existsSync(new URL(src, manifest)), src);
    assert.ok(existsSync(new URL('index.html', new URL(start_url, manifest))), path);
  }
});
