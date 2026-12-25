// The page that starts the endless game, and what it does when one of its files doesn't come.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const page = fs.readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const script = new vm.Script(/<script>\n([\s\S]*?)<\/script>/.exec(page)[1]);

/** The page in a make-believe browser with its own clock. `state` is what the last try left behind, `there` whether the server answers. */
function open({ state = null, there = () => true } = {}) {
  let now = 0, id = 0, files = 0;
  const timers = new Map(), heard = {}, after = (f, ms, every) => { timers.set(++id, { f, at: now + ms, every }); return id; };
  const element = (...children) => ({
    children, set innerHTML(html) { this.children = [...html.matchAll(/<(\w+)/g)].map(m => ({ localName: m[1], textContent: '' })); },
    get firstChild() { return this.children[0]; }, get lastChild() { return this.children.at(-1); }, get lastElementChild() { return this.children.at(-1) ?? null; },
    querySelector(name) { return this.children.find(c => c.localName === name) ?? null; }, replaceWith(other) { p.boot = other; },
  });
  const p = {
    boot: element({ textContent: 'Warming the kettle…' }, { localName: 'svg', textContent: '' }), title: false, reloads: 0,
    get tries() { return browser.history.state?.tries ?? null; },
    get says() { return p.boot?.querySelector('button') ? `${p.boot.firstChild.textContent} [${p.boot.lastChild.textContent}]` : ''; },
    begin() { p.boot = null; p.title = true; }, play() { p.title = false; }, file() { files++; }, tap() { p.boot.querySelector('button').onclick(); },
    load() { heard.load({}); }, miss(href) { heard.error({ target: { rel: 'stylesheet', href } }); },
    async run(seconds) {
      for (const end = now + seconds * 1000; ;) {
        const [n, t] = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0] ?? [];
        if (!t) { now = end; return p; }
        now = t.at;
        if (t.every) t.at += t.every; else timers.delete(n);
        t.f();
        await new Promise(setImmediate);
      }
    },
  };
  const browser = {
    history: { state, replaceState(s) { this.state = s; } }, location: { origin: 'https://lane', href: 'https://lane/', reload() { p.reloads++; } },
    document: { querySelector: what => what === '.boot' ? p.boot : what === '.screen.title' && p.title ? {} : null, createElement: () => element(), body: { append(box) { p.boot = box; } } },
    performance: { getEntriesByType: () => Array.from({ length: files }, () => ({ name: 'https://lane/engine.js' })) }, AbortSignal, fetch: async () => { if (!there()) throw new TypeError('no connection'); return { ok: true }; },
    setTimeout: (f, ms) => after(f, ms), setInterval: (f, ms) => after(f, ms, ms), clearTimeout: n => timers.delete(n), clearInterval: n => timers.delete(n), addEventListener: (type, f) => { heard[type] = f; },
  };
  browser.window = browser;
  script.runInNewContext(browser);
  return p;
}

test('a start without trouble is left alone', async () => {
  const p = open({ state: { tries: 1 } });
  p.begin(); p.load();
  await p.run(120);
  assert.deepEqual([p.reloads, p.says, p.tries], [0, '', null]);
});

test('a file is missing: two more tries by itself, then a button, and never a third', async () => {
  let state = null;
  for (const n of [1, 2]) {
    const p = open({ state });
    p.load();
    await p.run(5);
    assert.deepEqual([p.reloads, p.tries, p.says], [1, n, '']);
    state = { tries: p.tries };
  }
  const p = open({ state });
  p.load();
  await p.run(600);
  assert.deepEqual([p.reloads, p.says], [0, 'The game didn’t load completely. [Try again]']);
  p.tap();
  await p.run(2);
  assert.deepEqual([p.reloads, p.tries, p.says], [1, 0, 'The game didn’t load completely. [Trying…]'], 'a tap starts all over');
});

test('a running game is never loaded again', async () => {
  const late = open();
  late.load();
  await late.run(0.6);
  late.begin();
  await late.run(120);
  assert.equal(late.reloads, 0, 'it came up just before the next try');
  const bare = open();
  bare.begin(); bare.miss('https://lane/copper/lane.css'); bare.load();
  await bare.run(0.6);
  bare.play();
  await bare.run(120);
  assert.equal(bare.reloads, 0, 'a style sheet is missing, but the player has begun');
});

test('a title page without its looks counts as missing, one without the typefaces does not', async () => {
  for (const [href, tries, reloads] of [['https://lane/style.css', 0, 1], ['https://lane/style.css', 2, 0], ['https://fonts.googleapis.com/css2', 0, 0]]) {
    const p = open({ state: { tries } });
    p.begin(); p.miss(href); p.load();
    await p.run(60);
    assert.equal(p.reloads, reloads, href);
    assert.equal(p.says, tries ? 'The game didn’t load completely. [Try again]' : '', 'over the title page');
  }
});

test('without a connection it says so, and loads again only when the server answers', async () => {
  let there = false;
  const p = open({ there: () => there });
  p.load();
  await p.run(300);
  assert.deepEqual([p.reloads, p.says], [0, 'No connection right now. The game keeps trying. [Try again]']);
  there = true;
  await p.run(5);
  assert.deepEqual([p.reloads, p.tries], [1, 1]);
});

test('nothing comes in: a button first, a new try much later, and patience with a slow line', async () => {
  const p = open();
  await p.run(7);
  assert.equal(p.says, '');
  await p.run(2);
  assert.deepEqual([p.reloads, p.says], [0, 'This is taking longer than usual. [Try again]']);
  await p.run(20);
  assert.deepEqual([p.reloads, p.tries], [1, 1]);
  const last = await open({ state: { tries: 2 } }).run(600);
  assert.deepEqual([last.reloads, last.says], [0, 'This is taking longer than usual. [Try again]'], 'not for ever');
  const slow = open();
  for (let i = 0; i < 12; i++) { await slow.run(6); slow.file(); }
  assert.deepEqual([slow.reloads, slow.says], [0, '']);
});

test('Safari has enough on the page to show it at once', () => assert.match(page, /<p class="boot">[^<]+<svg width="40" height="40"/));
