# Praline Lane

A chocolate shop game for the browser, on phones and computers.

**Play it: https://samueldovgin.github.io/Chocolate-Tycoon/**

Tap cream, caramel and cocoa blocks to fill the kettle. The mix decides whether you make white, milk or dark chocolate. Feed it to three hungry pips, serve the queue before anyone loses patience, and catch the coins before they vanish. Between days there is a small town to visit, with moulds to learn, pips to raise and neighbours to win over. You have thirty days to buy the deed to the shop.

The lane has nine places. Odds & Ends sells fittings for the shop, many of them in two steps. A boat at the Quay brings different cargo every other day, and its captain buys what you could not sell. Every shop sells three shares, each of which changes something for good: hold all twenty-four and the lane is in bloom, which is the goal after the deed. Your own shop has a storeroom and a ledger.

## An original game

Praline Lane has its own name, characters, art, town, levels, prices, story and music. Its rhythm of mixing, feeding and serving is a nod to the phone shop games of around 2011, above all Com2uS's *Chocolate Tycoon*. It uses nothing taken from that game and is not connected with Com2uS.

## Running it

There is no build step and nothing to install.

```bash
python3 tools/serve.py
```

Then open http://localhost:8791/.

```bash
node --test tests/*.test.mjs
```

```bash
node tools/simulate.mjs
```

The first command runs the tests. The second plays the whole story with simple bots, to check that it is neither too easy nor too hard.

## Where things are

| File | What it does |
| --- | --- |
| `dist/engine.js` | One day in the shop: blocks, kettle, pips, customers. No drawing. |
| `dist/career.js` | Everything between days: money, levels, stock, moulds, pips, friends, fittings, shares, cargo. |
| `dist/data.js` | Guests, places, prices, fittings, shares, the story and the newspaper. |
| `dist/shop.js`, `dist/town.js`, `dist/cards.js`, `dist/workshop.js` | The screens. |
| `dist/art.js`, `dist/scenes.js` | Every picture, drawn in code as SVG. |
| `dist/audio.js` | Every sound and tune, made in code with Web Audio. |

Progress is saved in the player's browser and nowhere else. The two typefaces, Baloo 2 and Oleo Script, load from Google Fonts.

Every push to `main` runs the tests, then `.github/workflows/pages.yml` puts `dist/` on the `gh-pages` branch, which is the site.
