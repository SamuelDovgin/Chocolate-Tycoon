# Praline Lane

A chocolate shop game for the browser, on phones and computers.

**Play it: https://samueldovgin.github.io/Chocolate-Tycoon/**

Tap cream, caramel and cocoa blocks to fill the kettle. The mix decides whether you make white, milk or dark chocolate. Feed it to three hungry pips, serve the queue before anyone loses patience, and catch the coins before they vanish. Between days you walk along the lane, where the neighbours sell ingredients, moulds, mixers and pips, and need a partner with some gold. There is no last day.

## An original game

Praline Lane has its own people, places, story and music. Its rhythm of mixing, feeding and serving, and the way its menus are laid out, follow the phone shop games of around 2011, above all Com2uS's *Chocolate Tycoon*. This independent project has no affiliation with Com2uS, and no picture, text, sound or code was taken from that game.

## Two ways to play

| Game | Address | What it is |
| --- | --- | --- |
| **Endless** | `/` | The main game. It follows the original as closely as recordings and old reviews show it. |
| **30-day Classic** | `/classic/` | The first version, with a town map and thirty days to buy the deed to the shop. It is finished: new work goes into the endless game only. |

Each title screen has a button that leads to the other game. They keep separate saves and settings.

The endless game used to be called Copper Kettle. The code still calls it `copper`, its older saves carry on, and `/copper/` leads to it.

## The endless game

### A day in the shop

The first day lasts 80 seconds, and days grow to two minutes by level 21. The last fifth is rush hour. Each chocolate takes three blocks and about 8.75 seconds.

- **Counter** — Customers take the free place furthest to the left. While anyone waits, one of them is highlighted, and each chocolate you tap goes to that customer. When the order is done, the highlight moves to whoever has waited longest. Tap someone else to serve them first. Coins vanish after 6.5 seconds.
- **Tastes** — From 13 January some customers eat only one kind of chocolate, though a golden one suits everybody. Their bubble shows which. **Always show tastes** in Options is on from the start. Switch it off, and they tell you only on their first two visits.
- **Three moulds** — Each pip has a mould of its own, and every chocolate sells at the price of its mould.
- **Golden mixes** — White is 12 cream, 1 cocoa and 2 caramel. Milk is 3, 4 and 1. Dark is 2, 6 and 1. Any other mix with the same share of cocoa works too.
- **Stars and items** — Six stars appear each day from 4 January, for 5.6 seconds each. Customers bring up to three items on the third day and about one a day after that. Unused items are lost at closing unless you own the apron.
- **Ingredients** — Free for five days. From 6 January you buy your own, and whatever runs out is delivered at 60 gold a unit.
- **Closing** — When the time is up nobody else comes in, but the shop stays open until the counter is clear. A card then shows the rank, gold, stars, gifts and level.

### The lane

Nine shops stand in a ring. Tap one to walk straight to it, and tap the one in the middle to go in. A swipe, an arrow or an arrow key takes you one door further, also while you are still walking. The map button goes straight to a shop.

| Shop | Opens | By day | After closing |
| --- | --- | --- | --- |
| Your shop | 1 January | Open the shop, change chocolate, change pips | Next day, or next day and save |
| Odds & Ends | 2 January | Buy fittings, mixers and things for the apron, sell what you don't need | Give a present, invest |
| The Pantry | 6 January | Buy and sell ingredients, and from 14 January syrups and toppings | Give a present, invest |
| Flea market | 6 January | Buy from a stall that changes every other day, sell chocolates you designed | Sell leftovers, give a present |
| Clock tower | 7 January | | Tickets back in time, give a present, invest |
| Pip nursery | 9 January | Buy and sell pips and eggs | Pair two pips, give a present, invest |
| Atelier | 12 January | Buy, sell and learn moulds | Design a chocolate, give a present, invest |
| The Dairy | 12 January | Cream by the hundred | Give a present, invest |
| Glasshouse | 12 January | Cocoa by the hundred | Give a present, invest |

The neighbours like presents from 10 January. The Dairy, the Glasshouse and Odds & Ends look for a partner from 12 January, the others from 16 January.

The **Menu** button opens a ring of eight pages: My info, Ingredients, Sundries, Moulds, Pips, Quests, Customers and System. System has Continue, Save, Help, Options and Main menu. The same ring pauses the shop.

The game saves by itself. **Save** and **Next day, and save** also keep a day to come back to. There is one such day, and the title screen brings it back. The game asks before it replaces one that is older than yesterday. If the browser doesn't let it save at all, it says so.

### The long game

- **Rent** — The bank's man comes on the last evening of every month. He asks for 100,000 gold in January and 10,000 more each month, but never takes more than a third of what you sold that month. If the till can't cover it, it goes below zero, and you buy nothing on the lane until you have earned it back.
- **Moulds** — There are 17, up to level 44. The last one costs 345,000 gold. A chocolate sells for about 400 gold plus 50 for each level of its mould. Learn a mould the fun way, by rolling a pip once around its outline in time, or the fast way, for stars.
- **Your own chocolates** — For 100 stars Fern judges a drawing of 24 by 24 dots, on a mould or on nothing, with syrup and a topping if you like, and cuts a mould for it. Its price follows the best mould you have learned.
- **Investing** — Put any sum into a shop. It earns stars at 10,000, 60,000, 300,000, 1,200,000 and 4,000,000 gold. Every star takes 5% off all its prices, and the first, third and fifth do something more. With five stars in all seven shops the lane is in bloom, and the game goes on.
- **Mixers** — There are five. Each is good at one thing and worse at another.
- **Pips** — Each has a level and scores for speed, care and pairing. Pair two of them, and they lay an egg that hatches after fifteen days.
- **Tickets** — One takes you back to this morning. Longer ones need stars at the Clock tower.
- **Targets** — They rise with every level, but no faster than better moulds can follow. From 8 January, 13 customers come each day, or 16 with the bell and the sign.
- **Hearts** — One mends each night. Lose all three and the shop closes early, and you stay in that evening, but by morning all three are back. After three such days in a row Madame Praline has some advice.
- **Quests** — There is a new one every day. The quest book also holds long goals, paid in stars: levels, moulds, drawings, pips, friends, stars for the shops and chocolates sold. They go on for years.
- **Conversations** — They tell the story of the first weeks and explain what is new. After that a neighbour has something to say every few days, on certain dates and on every rent day. **Skip** ends any of them.

### Where the rules come from

The early targets, customer counts, timing and shop rules come from watching 13 recorded days of the original. The [tests](tests/copper.test.mjs) check the kettle against those 13 tap sequences, and the other rules against the measured numbers. The lane, the menu ring, the pages behind it and what can be done by day and by night follow later recordings and reviews of the time.

| Shown in a recording or a review | Our own design |
| --- | --- |
| A bill of 100,000 gold in January and 110,000 in February | That it goes on rising by 10,000, the limit of a third, and a till below zero |
| Mould prices up to level 44, and one day at level 18 | Targets past level 18 |
| A first star for an investment of 10,000 gold | The other four sums, and what all the stars do |
| Losing hearts keeps you in at night, and one heart mends a night | All three hearts mending after a night in |
| Five mixers, four tickets, and the price of the first ticket | What the mixers do, and the other three tickets |
| The scores and prices of a few pips, fifteen days for an egg, and weak, normal and golden ones | The odds of each, the good egg, the wait before a pair can lay again, and the prices in between |
| A drawing for 100 stars | How a drawing is judged, and the toppings |
| Two ways to learn a mould, one of them rolling around its outline | Three tries, and how much time there is |
| Ingredients by the hundred and sold back for about half price, a quarter for a mould, 250 gold for a gift box | What the stall at the flea market sells |
| A quest every morning, and the lessons of the first twelve days | The quests after that, and all the long goals |
| A conversation before and after every day | What is said, and only every few days after the first weeks |

Four more things are less certain:

- The recordings never show a golden white. That mix comes from players of the Korean versions, whose milk and dark mixes do match the recordings.
- The gold window is approximate. Two mixes also turn golden where the recordings show ordinary milk chocolate.
- Who is highlighted next when several people wait, half pay for the wrong type and picky customers starting on 13 January are design choices.
- Nothing found so far shows whether the original ever ended. This one doesn't.

The original could trade and compare scores online. Here the flea market and the records stay on your own device.

No video, audio or game artwork was extracted from the recordings for the site.

## The 30-day Classic

Classic has a town map with nine places and a newspaper every morning. You have thirty days to earn 80,000 gold for the deed, and ten more whenever you need them. Its golden mixes come in sevens. Odds & Ends sells fittings, many of them in two steps. A boat at the Quay brings different cargo every other day, and its captain buys what you could not sell. Each of the eight neighbouring businesses sells three shares. Hold all twenty-four to bring the lane into bloom.

## On a phone

Hold it sideways: customers and trays on the left, the machine and the pips on the right. Upright works too, with the queue above the machine.

The scenery runs to every edge of the screen, behind the camera and into the round corners. Buttons and words keep clear of both.

On an iPhone the game gets the whole screen from the Home Screen: open the site in Safari, tap Share, then Add to Home Screen. Do that before you start a shop, because the Home Screen game and Safari keep separate saves.

A Home Screen game keeps the version it was opened with. To get an update, swipe the game away in the app switcher and open it again. Its icon stays the one it was added with.

## Running it

There is no build step and nothing to install.

```bash
python3 tools/serve.py
```

Then open http://localhost:8791/ for the endless game, or http://localhost:8791/classic/ for Classic.

```bash
node --test tests/*.test.mjs
```

```bash
node tools/simulate.mjs
```

The first Node command tests both games. The second lets simple bots play Classic. This one plays 30 days of the endless game for 12 seeds per player style:

```bash
PRALINE_EDITION=copper node tools/simulate.mjs 30 12
```

The bots skip the tutorial and its bonus sale. Runs of more than 60 days print one line a month. Name a player style to run only that one: `beginner`, `casual`, `steady` or `expert`.

```bash
PRALINE_EDITION=copper node tools/simulate.mjs 360 6 casual
```

## Where things are

Both games:

| File | What it does |
| --- | --- |
| `dist/edition.js` | Reads which game the page is, and when its first shops open. |
| `dist/engine.js` | One day in the shop: blocks, kettle, pips, customers. No drawing. |
| `dist/career.js` | Everything between days: money, levels, stock, moulds, pips, friends, fittings. |
| `dist/data.js` | Guests, places, prices, fittings, quests and headlines. |
| `dist/shop.js`, `dist/tutorial.js` | The shop while it is open, and the first lesson. |
| `dist/stage.js`, `dist/store.js` | The box that fits the game to any screen, and the saves. |
| `dist/art.js`, `dist/scenes.js`, `dist/village/` | Illustrated sprites, sweets and scenes. |
| `dist/village/pips.js` | The pips: how they move, the mix they drink and the chocolate on their heads. |
| `dist/village/short.css` | A phone on its side, for every screen. Both pages load it last. |
| `dist/begin.js` | What both pages do before the first screen. |
| `dist/audio.js` | Every sound and tune, made in code with Web Audio. |

The endless game, in `dist/copper/`:

| File | What it does |
| --- | --- |
| `app.js` | Which screen comes next. |
| `lane.js`, `shops.js`, `board.js` | The ring of shops, everything inside them, and the pieces their pages are made of. |
| `pages.js` | The menu ring and its eight pages. |
| `front.js`, `dayend.js`, `talk.js` | Title, records and rent, the closing card, conversations. |
| `story.js`, `gossip.js` | What everybody says: the first weeks, and all the years after them. |
| `deals.js`, `pips.js`, `works.js`, `calendar.js` | The rules: trading, investing, tickets and goals, breeding, your own designs, the date. No drawing. |
| `desk.js`, `sketch.js`, `masks.js` | The drawing desk. |
| `lesson.js`, `roll.js` | Learning a mould by rolling a pip around it. |

Classic alone uses `dist/app.js`, `dist/town.js`, `dist/workshop.js` and most of `dist/cards.js`.

[ART.md](ART.md) tells how the pictures were made. [ASSETS.md](ASSETS.md) shows where each one is used.

Progress is saved in the player's browser and nowhere else. The two typefaces, Baloo 2 and Oleo Script, load from Google Fonts.

If a file doesn't arrive, the endless game loads itself again, twice at most, and then shows a "Try again" button. The script for that is in `dist/index.html` itself, because a file of its own might be the one that is missing. `tests/start.test.mjs` tries it out.

Every push to `main` runs the tests, then `.github/workflows/pages.yml` puts `dist/` on the `gh-pages` branch, which is the site.
