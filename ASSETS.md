# Praline Lane asset map

Use this guide to find a picture on screen, identify its source and reuse it in the **endless game** or in the **30-day Classic**. It covers the shipped artwork in [dist](dist/), including **144 named frames on eleven sheets**, four backgrounds, the chef, the filling bottle and the app icons. The last sections cover what is drawn in code, fonts and sound. [ART.md](ART.md) records the original illustration prompts.

[Screen index](#screen-index) · [Bottle](#filling-bottle) · [Scenery](#scenery) · [Buildings](#buildings) · [People](#people) · [The chef](#the-chef) · [Pips](#pips) · [Ingredients](#ingredients) · [Chocolates](#chocolates) · [Equipment](#equipment) · [Rewards](#rewards-and-supplies) · [Controls](#controls) · [Actions](#actions) · [Drawn in code](#drawn-in-code) · [App icons](#app-icons) · [Fonts and audio](#fonts-and-audio) · [Editing](#editing-and-checking)

## Screen index

### Both games

| Where you see it | Main artwork | Where it is assembled |
| --- | --- | --- |
| First lesson and live shift | Praline, street, customers, ingredient blocks, bottle, pips, trays and timers | [tutorial.js](dist/tutorial.js) · `teach()` and [shop.js](dist/shop.js) · `ShopView` |
| Help | Chocolates, ingredient blocks | [cards.js](dist/cards.js) · `help()` |

### Endless game

| Where you see it | Main artwork | Where it is assembled |
| --- | --- | --- |
| Title, records, rent and the lane in bloom | Boutique, lettering, Praline, trophy, neighbours | [front.js](dist/copper/front.js) · `title()`, `records()`, `rent()`, `bloom()` |
| Day card, conversations, letter and small notes | Sun, neighbours, the chef | [talk.js](dist/copper/talk.js) · `dayCard()`, `talk()`, `letter()`, `note()` |
| The lane, day and evening, and the shop finder | Daybreak or moonlight, building cutouts, keepers, the chef | [lane.js](dist/copper/lane.js) · `lane()`, `finder()` |
| Everything inside the shops | Tiles with supplies, chocolates, fittings, mixers, eggs and pips | [shops.js](dist/copper/shops.js) · `visit()` and [board.js](dist/copper/board.js) · `choices()`, `shelf()`, `arc()` |
| Menu ring, its eight pages, sales book and options | Basket, fittings, mould halves, sleeping pip, book, crowd, wind-up gear | [pages.js](dist/copper/pages.js) · `ring()`, `book()`, `options()` |
| Drawing desk, palette and Fern’s verdict | Paper, dots, toppings, Fern | [desk.js](dist/copper/desk.js) · `desk()` and [sketch.js](dist/copper/sketch.js) · `sketch()` |
| Learning a mould | Mould outline, honey pip, cog | [lesson.js](dist/copper/lesson.js) · `roll()` |
| Closing card | Rank medal, the chef, meters | [dayend.js](dist/copper/dayend.js) · `dayEnd()` |

### Classic

| Where you see it | Main artwork | Where it is assembled |
| --- | --- | --- |
| Title and the way to the endless game | Boutique, lettering, play, home, sound, help, heart | [cards.js](dist/cards.js) · `title()` |
| Gazette and daily quest | Boutique backdrop, lane illustration, featured guest, building, pip or sweet, reward icons | [cards.js](dist/cards.js) · `gazette()`, `frontPicture()` |
| Town, day and evening | Daybreak or moonlight, building cutouts, signs, neighbours, dock buttons | [town.js](dist/town.js) · `town()` and [scenes.js](dist/scenes.js) · `SPOTS` |
| The shops in town | Supplies, syrup jars, team, equipment, prices and shares | [town.js](dist/town.js) · `yourShop()`, `pantry()`, `grower()`, `quay()`, `sundries()`, `nursery()`, `clock()` |
| Atelier, tracing and free drawing | Fern, mould paths, honey pip, pixel grid, drawing tools and chocolate previews | [town.js](dist/town.js) · `atelier()` and [workshop.js](dist/workshop.js) · `lesson()`, `drawing()` |
| Pause, options and guest book | Illustrated buttons, switches, portraits and friendship hearts | [cards.js](dist/cards.js) · `menu()`, `guestBook()` |
| Results, visits and presents | Rank ribbon, progress meters, reactions, leftover sweets, gifts | [cards.js](dist/cards.js) · `results()` and [town.js](dist/town.js) · `door()`, `gifts()` |
| Buying the shop and completing the town | Trophy or flower, shop or glasshouse, neighbours and confetti | [cards.js](dist/cards.js) · `deed()`, `finale()`, `bloom()` |

### Reading the tables

**Cell** means row then column, starting at **1,1** in the upper left. Cells locate the drawing visually. Use the named helper for rendering because many frames have irregular margins. [sprites.js](dist/village/sprites.js) stores exact crop bounds as `[left, top, right, bottom]` in source pixels. Portraits, pips and buildings have separate crop rules described below.

**C / E** means Classic / endless game. A day is the first day allowed by the data. The story, time of day and current game state determine when a screen actually appears. [data.js](dist/data.js) defines names, availability and effects. [edition.js](dist/edition.js) selects the edition.

## Filling bottle

<img src="dist/village/bottle.webp" width="100" alt="Empty glass bottle with a ridged copper cap and red heart">

[**bottle.webp**](dist/village/bottle.webp) · 887 × 1774 · transparent. Clear rounded glass, a ribbed copper cap, red candy heart and copper foot. Use this file alone for an empty bottle illustration. For a working fill gauge, use the layers in [shop.js](dist/shop.js).

| Layer | Owner | How it works |
| --- | --- | --- |
| Glass and cap | `bottle`, `jar(i)` | The SVG crops the side margins with `viewBox="94 0 700 1774"`. The image keeps its original coordinate system. |
| Liquid | `chamber`, `surface`, `liquid(share)`, `drawTank()` | Each bottle has its own clip. The surface rises with `n / size` and changes from pale cream to dark cocoa. A golden mix uses a separate colour. |
| Depth, motion and ticks | `.wave`, `.reflections`, `glaze-…` and the last two SVG paths | A moving meniscus, edge highlights and five contrasting marks stay inside or over the glass. The marks are visual guides. The count gives the quantity. |
| Labels and interaction | `.tank`, `.label`, `.count`, `.dial`, `.two`, `.drain` in [style.css](dist/style.css) and [controls.css](dist/village/controls.css) | The label shows type, the badge shows count or Full, and the dial indicates the mix. Twin kettles are individually selectable. The drain has its own button. |

**When replacing the bottle**, keep the silhouette aligned to the original canvas or adjust the image bounds, clip, surface travel, highlights and ticks together. Check empty, one block, half, full and golden in single and twin mode. The equipment thumbnails `gear('kettle')` and `gear('twin')` are separate illustrations.

## Scenery

| Preview | File and native size | Composition and use |
| --- | --- | --- |
| <img src="dist/village/boutique.webp" width="175" alt="Patisserie with chef and two pips"> | [boutique.webp](dist/village/boutique.webp) · 1672 × 941 | Chocolate roof, cherry, chef and two pips, one with a chocolate star on its head. Title background, and shaded backdrop for the Gazette, results, records and rent. Portrait mode favours the shop on the right. |
| <img src="dist/village/lane.webp" width="175" alt="Cobblestone shopping street"> | [lane.webp](dist/village/lane.webp) · 1536 × 1024 | Street seen over the counter. Leave the foreground clear for customers. Also appears behind newspaper illustrations and the bloom finale. |
| <img src="dist/village/daybreak.webp" width="130" alt="Sunny town landscape"> | [daybreak.webp](dist/village/daybreak.webp) · 1254 × 1254 | The meadow by day, behind Classic’s town map and the endless game’s lane, and Classic’s deed celebration. Buildings, neighbours and labels are positioned separately. |
| <img src="dist/village/moonlight.webp" width="130" alt="Moonlit town landscape"> | [moonlight.webp](dist/village/moonlight.webp) · 1254 × 1254 | The same meadow at night. Keep the open areas aligned with the daytime picture when repainting. |

[**town.css**](dist/village/town.css) sets the background crops and shop dusk effect, [**lane.css**](dist/copper/lane.css) the meadow behind the lane. [**controls.css**](dist/village/controls.css) sets the celebration backgrounds. All four are opaque images.

## Buildings

<img src="dist/village/houses.webp" width="450" alt="Eight town buildings in two rows">
<img src="dist/village/port.webp" width="240" alt="Quay boat and market stall">

[**houses.webp**](dist/village/houses.webp) · 1774 × 887 · 4 × 2. [**port.webp**](dist/village/port.webp) · 1774 × 887 · 2 × 1. Both have transparent backgrounds. Use `house(id)` from [scenes.js](dist/scenes.js). It returns a decorative `span`. Give it a width and a block or grid layout. The surrounding button owns the label and click target.

| Sheet · cell | ID | Opens C / E | Drawing and destination |
| --- | --- | --- | --- |
| Houses 1,1 | `glasshouse` | 12 / 12 | Glass conservatory with cacao trees. Bram sells cocoa here. Also the centrepiece of the bloom finale. |
| Houses 1,2 | `clock` | 7 / 7 | Gold clock face on a brick tower. Professor Tock offers a return to the previous morning. |
| Houses 1,3 | `dairy` | 12 / 12 | Red barn with white trim. Nana Wool sells cream. |
| Houses 1,4 | `atelier` | 5 / 12 | Cottage with giant paintbrushes. Fern teaches moulds and runs the drawing desk. |
| Houses 2,1 | `nursery` | 9 / 9 | Acorn roof and sprout. Pepper manages pip hiring, pairing and team changes. |
| Houses 2,2 | `pantry` | 4 / 6 | Striped produce shop. Mrs. Crumb sells supplies and syrups. |
| Houses 2,3 | `shop` | 1 / 1 | Cherry-topped chocolate shop. Counter, storeroom, ledger and Classic’s deed finale. In the endless game Madame Praline waits here. |
| Houses 2,4 | `sundries` | 6 / 2 | Teal workshop with gears. Otto sells fittings at Odds & Ends. |
| Port 1,1 | `quay` | 13 / — | Red sailing boat with a cream sail. Captain Brine trades cargo and handles work offers. In the endless game it takes the stall’s place after closing. |
| Port 1,2 | `bazaar` | — / 6 | Striped stall of chocolates and jars. Captain Brine sells from it by day. After closing he buys leftovers from the boat. |

Change the order of the eight entries in `SHEET` in [scenes.js](dist/scenes.js) only if the sheet order changes. `.house.port` and `.house.bazaar` select the two port frames in [town.css](dist/village/town.css). Move a destination with `SPOTS.tall`, `SPOTS.wide` and `SPOTS.short`. Those numbers control horizontal centre, baseline and scale, independently of the artwork. In the endless game, `SPOTS` in [lane.js](dist/copper/lane.js) says where a shop stands when it is none to four doors from the middle.

## People

<img src="dist/village/portraits.webp" width="465" alt="Guest and guide portraits, with an extra pip in the last cell">

[**portraits.webp**](dist/village/portraits.webp) · 1448 × 1086 · 4 × 3. Use `person(id)`, `person(id, 'happy')` or `person(id, 'cross')` for the queue, shops, customer list, conversations and results. [art.js](dist/art.js) stores `PORTRAITS` as **x, y, width, height** and adds extra clipping for Sel and Praline. The reaction heart or red burst is an overlay.

| Cell | ID | Guest day C / E | Description and role |
| --- | --- | --- | --- |
| 1,1 | `nana` | 1 / 1 | Nana Wool, sheep with round red glasses and lavender flowers. Dairy keeper who accepts any type. |
| 1,2 | `bram` | 1 / 1 | Bram, badger postman in a teal cap carrying letters. Glasshouse keeper who accepts any type. |
| 1,3 | `otto` | 1 / 1 | Otto, whiskered otter in a yellow raincoat. Odds & Ends keeper who accepts any type. |
| 1,4 | `fern` | 4 / 11 | Fern, red-bereted fox with brushes. Atelier and drawing guide who prefers milk. |
| 2,1 | `crumb` | 5 / 13 | Mrs. Crumb, mouse in a baker’s cap and gingham. Pantry keeper who prefers white. |
| 2,2 | `tock` | 7 / 13 | Professor Tock, owl with a monocle and bow tie. Clock tower keeper who prefers dark. |
| 2,3 | `pepper` | 9 / 13 | Pepper, raccoon in an orange knit hat. Nursery keeper who prefers milk. |
| 2,4 | `blanche` | 11 / 13 | Lady Blanche, pearl-wearing rabbit with a red flower. Walking visitor who prefers white. |
| 3,1 | `brine` | 13 / 13 | Captain Brine, walrus in a naval cap. Keeps the Quay or the Flea market, and prefers dark. |
| 3,2 | `sel` | 15 / 15 | Monsieur Sel, black cat in a top hat. Critic whose daily preference is in the Gazette or on the day card. |
| 3,3 | `praline` | Guide | Madame Praline, bespectacled turtle in a red shawl. Tutorial, advice, deed and rent. She keeps your shop in the endless game. |
| 3,4 | `sprout` | — | An early pip portrait that nothing shows any more, available through `person('sprout')`. Use `pip('honey')` for the current character. |

The day column records guest eligibility in `GUESTS`. A keeper may appear in dialogue on a different day. `WALKS` in [town.js](dist/town.js) positions Blanche and Sel independently of the buildings on Classic’s map.

## The chef

<img src="dist/village/chef.webp" width="110" alt="Young confectioner in a teal apron carrying a tray of bonbons">

[**chef.webp**](dist/village/chef.webp) · 562 × 794 · transparent. The player in the endless game: on the lane, in conversations, on the closing card and in the round Menu button. Use `chef()` for the whole figure and `mug('me')` for the face, both from [talk.js](dist/copper/talk.js). `.chef.mug` in [lane.css](dist/copper/lane.css) holds the crop for the face. The figure comes out of `boutique.webp`, so redraw both together.

## Pips

<img src="dist/village/pips.webp" width="700" alt="A yellow pip in 27 poses: waiting, opening its mouth, chewing, wobbling, hopping, begging and cheering">

[**pips.webp**](dist/village/pips.webp) · 2940 × 1356 · 7 × 4 · **420 × 339 pixels per pose**, transparent. The last cell is empty. [tools/pips.py](tools/pips.py) cuts it from the two pose sheets [pips-plain.webp](docs/pips-plain.webp) and [pips-chocolate.webp](docs/pips-chocolate.webp), three pixels to one. `POSES` in [pips.js](dist/village/pips.js) names the poses in the order of the sheet. Every pose stands on the same spot of its cell.

| Row | Poses |
| --- | --- |
| 1 | `idle`, `smile`, `ooh`, `open`, `wide`, `stuffed`, `chew` |
| 2 | `drip`, `squash`, `settle`, `stretch`, `hop`, `flat`, `dizzy` |
| 3 | `weary`, `beg`, `shout`, `lick`, `pop`, `catch`, `cheer` |
| 4 | `hooray`, `yum`, `proud`, `content`, `drowsy`, `offer` |

From `pop` on the head has no tuft, because a chocolate sits there.

| Saved hue key | Colour and use |
| --- | --- |
| `honey` | The yellow of the pose sheets, untouched. Nutmeg, pips from golden eggs (golden seeds in Classic), tracing guide, help, bedtime and fallback colour. |
| `terracotta` | Apricot. Bean’s starting colour. |
| `plum` | Cream. Clove’s starting colour. |
| `rose` / `sky` / `moss` | Pink, lemon and caramel. Additional pips. |

## Eggs

<img src="dist/village/eggs.webp" width="330" alt="Four eggs: a cracked grey one with a plaster, a cream one with freckles, a teal one with spots and a golden one with a sparkle">

[**eggs.webp**](dist/village/eggs.webp) · 1039 × 311 · 4 × 1. For the endless game only. Use `egg(grade)`. [tools/eggs.py](tools/eggs.py) makes this sheet and prints its frame bounds. The grades and their odds are in [pips.js](dist/copper/pips.js). The code and the saved games call an egg a seed, as Classic does.

| Cell | Grade | Name in the game | Appearance |
| --- | --- | --- | --- |
| 1 | `tired` | Weak egg | Grey, cracked, with a plaster. |
| 2 | `plain` | Normal egg | Cream with brown freckles. Also stands for the Better pips quests. |
| 3 | `fine` | Good egg | Teal with cream spots. |
| 4 | `golden` | Golden egg | Gold with a sparkle. |

The other five are gentle tints of the same painting, which leave the eyes, the ink and the red of the mouth alone. `pipDefs` holds them as SVG filters, and [begin.js](dist/begin.js) inserts them once. [career.js](dist/career.js) saves and inherits the hue keys, so keep these stable. Neither appearance nor animation changes a pip’s scores.

Use `pip(hue)` for a pip on its own, which blinks now and then, or `pip(hue, 'a class', 'smile')` for another pose. The endless game’s [board.js](dist/copper/board.js) wraps it for the team and the nursery.

### A pip at work

In the shop a `LivePip` sits in each seat. Every frame [shop.js](dist/shop.js) asks `look()` what a pip looks like at that moment, from its state and `progress` in [engine.js](dist/engine.js). It follows the clock of the day, so it waits when the game pauses. `look()` draws nothing itself: change the timing there.

| State | What it shows |
| --- | --- |
| `idle`, `hungry`, `full` | Waits and blinks. Begs, licks its lips and jumps once there are three blocks. Looks worn out while its tray is full. |
| `swallow` | The mouth opens wide and a striped pipe comes down to it: 400 ms in Classic, 450 ms in the endless game. |
| `cook` | Three gulps of the mix, one for each block, until it runs over the lip. Then a drip, and a chewing mouth full of it. |
| `rest` | It squashes, stretches and hops. Halfway through, the chocolate pops out of its head, and the pip carries it about, proud as anything, until it flies to the tray. |

Everything that depends on the batch is drawn over the painting, on layers of its own:

- **The mix** has exactly the colour of the kettle at the moment of feeding, golden mixes included. `shades()` makes its shadow and gleam from that one colour, and `pour()` draws the stream, the pool and the drips.
- **The chocolate** is the one that will lie in the tray: the mould of that pip, white, milk, dark or golden, with its filling, syrup, topping or drawing. It takes off from the head, as large as it was there. If one helping makes two, the second starts beside the first.
- **Marks** for chewing and popping, and the sparkles around a golden batch, are in `MARKS`.

With reduced motion each part of the work is one still picture (`STILL`). The layers have `will-change` in [style.css](dist/style.css), or Safari repaints the whole pip for every hop. A change to the artwork should leave the seat button, its accessible label and its progress bar intact.

## Ingredients

<img src="dist/village/mixes.webp" width="345" alt="Round and square ingredient buttons above three syrup jars">

[**mixes.webp**](dist/village/mixes.webp) · 1254 × 1254 · 3 × 3. `block(kind)` picks a plain round disc for the endless game or a rounded square for Classic. `block(kind, true)` gives the round piece that flies to the bottle. `square(kind)` picks a square for mixer previews. The bonus star is a separate game cue. The syrup jars use `icon(id)`.

| Cell | Frame | How to use it |
| --- | --- | --- |
| 1,1 / 2,1 | `cream` / `creamTile` | Plain ivory glaze. `block('cream')` makes the mix lighter. |
| 1,2 / 2,2 | `caramel` / `caramelTile` | Plain amber glaze. `block('caramel')` contributes equal cream and cocoa. |
| 1,3 / 2,3 | `cocoa` / `cocoaTile` | Plain dark chocolate glaze. `block('cocoa')` makes the mix darker. |
| 3,1 | `strawberry` | Pink fruit jar. Show in stock, purchasing and prizes. Drizzle colour `#e8476f`. |
| 3,2 | `hazelnut` | Nut jar with teal ribbon. Stock, purchasing and prizes. Drizzle colour `#c98a4b`. |
| 3,3 | `pistachio` | Green nut jar. Stock, purchasing and prizes. Drizzle colour `#8fb54a`. |

Use `icon('cream')` and `icon('cocoa')` for purchased stock. They come from the [supplies sheet](#rewards-and-supplies). Sugar is stock only. Finished sweets use the colour from `FILLINGS` for the drizzle. The endless game’s three toppings, and their dishes in the shops, are drawn in [sketch.js](dist/copper/sketch.js).

## Chocolates

<img src="dist/village/bonbons.webp" width="415" alt="Twelve raised chocolate designs in three rows">

[**bonbons.webp**](dist/village/bonbons.webp) · 1448 × 1086 · 4 × 3. Use `choc(design, type, options)` for tray pieces, orders, stock previews, mould selections, trades, gifts to neighbours and recipe help. The level is the standard design level in `DESIGNS`. Shops and alternative unlocks have their own rules.

| Cell | Sheet frame | Level | Appearance and design ID |
| --- | --- | --- | --- |
| 1,1 | `button` | 1 | Four-hole round button. `choc('button', 'milk')` in Classic. In the endless game `choc('plain', 'milk')` draws it for “Most chocolates” in Records. |
| 1,2 | `star` | 1 | Five-point star. The endless game draws this for the **same** `button` ID. Use `icon('star')` for currency. |
| 1,3 | `tile` | 2 | Square split into four raised pieces. |
| 1,4 | `leaf` | 4 | Curved leaf with a pressed vein. |
| 2,1 | `shell` | 6 | Fan-shaped scallop shell with fluted ridges. |
| 2,2 | `heart` | 8 | Rounded chocolate heart. Use `icon('heart')` for lives and affection. |
| 2,3 | `pod` | 10 | Ribbed cacao pod. Use `icon('cocoa')` for stock and `block('cocoa')` for the machine. |
| 2,4 | `crown` | 12 | Three-point crown with raised studs. |
| 3,1 | `bow` | 14 | Folded bow with a square centre. The red repair ribbon is a power-up. |
| 3,2 | `rose` | 16 | Layered rose petals. |
| 3,3 | `castle` | 19 | Castle with a doorway and battlements. |
| 3,4 | `swan` | 22 | Curved neck and folded wing. |

<img src="dist/village/moulds.webp" width="375" alt="Six more raised chocolate designs in two rows">

[**moulds.webp**](dist/village/moulds.webp) · 1050 × 700 · 3 × 2. The six dearest moulds, which only the endless game has. `choc(design, type, options)` picks the sheet by itself. [tools/moulds.py](tools/moulds.py) makes this sheet and prints its frame bounds.

| Cell | Sheet frame | Level | Appearance and design ID |
| --- | --- | --- | --- |
| 1,1 | `anchor` | 25 | Ship’s anchor with a ring. |
| 1,2 | `butterfly` | 28 | Spread wings with raised panels. |
| 1,3 | `teapot` | 32 | Round pot with a heart on its side. |
| 2,1 | `balloon` | 36 | Hot-air balloon and basket. |
| 2,2 | `ship` | 40 | Three-masted ship on a wave, “Tall ship” in the game. |
| 2,3 | `tortoise` | 44 | Tortoise with a bun and glasses, like Madame Praline. |

- **Chocolate type.** The original image is milk chocolate. `white` and `dark` use the colour ramps in [sprites.js](dist/village/sprites.js). [begin.js](dist/begin.js) inserts `coatings` once so the SVG filters resolve.
- **Gold and fillings.** Pass `{ gold: true }` for gold and sparkle, or `{ filling: FILLINGS.strawberry.color }` for pink drizzle. Gold suppresses drizzle.
- **Your own designs.** `choc('own', 'milk', { own })` draws what the player made. In Classic `own` is 144 cells: zero is empty, 1–3 follow the chocolate tone, and 4–6 are raspberry, mint and gold leaf. In the endless game it is a sheet with a mould or none, a syrup, a topping, nine inks and 24 × 24 dots.
- **Outlines.** `SHAPES` in [art.js](dist/art.js) holds a 40 × 40 outline for every mould. Classic’s lesson traces it, and the endless game’s learning game rolls a pip around it.
- **Masks.** [masks.js](dist/copper/masks.js) says which dots of the drawing paper each mould covers. After changing a mould’s picture or frame, run [tools/masks.py](tools/masks.py).

## Equipment

<img src="dist/village/fittings.webp" width="475" alt="Twenty equipment illustrations including six upgraded forms">

[**fittings.webp**](dist/village/fittings.webp) · 1402 × 1122 · 5 × 4. Use `gear(id)` for the first illustration and `gear(id, 1)` for a supported second tier. The latter selects the matching `2` frame and overlays the two-bar badge. Pass the base ID in both cases. Classic shows the next purchase in Odds & Ends and the installed tier in the storeroom. The endless game shows both kinds in Odds & Ends and on the Sundries page.

| Cell | Frame | Illustration and purpose |
| --- | --- | --- |
| 1,1 | `drain` | Brass grate, Kettle drain. Unlocks discarding a batch. Use `icon('drain')` for the live action. |
| 1,2 | `pocket` | Apron with pockets. Carry more unused items overnight. |
| 1,3 | `till` | Brass till. Coins stay collectible longer. |
| 1,4 | `dome` | Glass dome over sweets. Keep more leftovers. |
| 1,5 | `press` | Coiled spring, Livelier springs. More ingredient blocks per wave in Classic. In the endless game it drives the Quickstep [mixer](#drawn-in-code). |
| 2,1 | `bench` | Cushioned red bench. Guests wait longer. |
| 2,2 | `counter` | Wooden display counter. Increase tray space. |
| 2,3 | `icebox` | Blue ice box. Classic’s first step in keeping cream overnight. In the endless game it is the shelf Nana Wool lends from day 8 to 17, shown among the quests. |
| 2,4 | `kettle` | Copper pot and spoon. Increase batch capacity. |
| 2,5 | `bell` | Brass shop bell. Attract another customer. |
| 3,1 | `twin` | Two kettles. Unlock the second selectable bottle. |
| 3,2 | `sign` | Hanging heart sign. Attract more customers. |
| 3,3 | `duo` | Two mould halves. Marks the Moulds page in the menu ring. |
| 3,4 | `motor` | Crank and gears. The endless game’s Brass motor makes all pips faster. |
| 3,5 | `dome2` | Cold cabinet. Second leftover storage tier. |
| 4,1 | `press2` | Interlocking gears. Clockwork springs increase block supply. In the endless game they drive the Full House [mixer](#drawn-in-code). |
| 4,2 | `bench2` | Red armchair. Stove and armchair extend patience further. |
| 4,3 | `counter2` | Tiered stand. Highest tray capacity. |
| 4,4 | `icebox2` | Frosted double doors. Classic’s cold room and the endless game’s ice box: all cream keeps overnight. |
| 4,5 | `kettle2` | Heated copper cauldron. Highest batch capacity. |

## Rewards and supplies

<img src="dist/village/treasures.webp" width="330" alt="Sixteen supplies, power-ups, rewards and books in four rows">

[**treasures.webp**](dist/village/treasures.webp) · 1254 × 1254 · 4 × 4. Use `icon(id)`.

| Cell | ID | Illustration and purpose |
| --- | --- | --- |
| 1,1 | `cream` | Milk bottle. Cream in stock, not the block in the machine. |
| 1,2 | `cocoa` | Two cacao pods. Cocoa in stock. |
| 1,3 | `sugar` | Sugar cubes. |
| 1,4 | `seed` | Sprouting seed for a pip, in Classic only. The endless game has [eggs](#eggs). |
| 2,1 | `watch` | Pocket watch, ten more seconds. Also on the Clock tower’s tickets. |
| 2,2 | `mints` | Peppermints, fresh patience for everybody waiting. |
| 2,3 | `ribbon` | Red bow, mends a heart. |
| 2,4 | `hat` | Party hat, nobody minds the type for a while. |
| 3,1 | `gift` | Gift box a happy customer leaves. |
| 3,2 | `coin` | Gold. |
| 3,3 | `star` | Stars, the second currency. |
| 3,4 | `heart` | Lives in the shop, and friendship with a neighbour. |
| 4,1 | `paper` | Classic’s Gazette. In the endless game, the news line on the lane and the morning card. |
| 4,2 | `book` | Guest book, quests. |
| 4,3 | `ledger` | Sales book. |
| 4,4 | `options` | Wind-up gear: options, and System in the menu ring. |

## Controls

<img src="dist/village/controls.webp" width="330" alt="Sixteen control icons in four rows">

[**controls.webp**](dist/village/controls.webp) · 1254 × 1254 · 4 × 4. Use `icon(id)`.

| Cell | ID | Illustration and purpose |
| --- | --- | --- |
| 1,1 | `close` | Red cross. Closes a page, and marks a quest that was missed. |
| 1,2 | `pause` | Two bars. |
| 1,3 | `check` | Green tick. |
| 1,4 | `play` | Green arrow. Also turns the lane, mirrored for the left. |
| 2,1 / 2,2 | `sound` / `mute` | Loudspeaker. The crossed-out one marks the Sound switch when it is off. |
| 2,3 | `music` | Two notes. |
| 2,4 | `help` | Question mark. |
| 3,1 | `lock` | Padlock on what isn’t open yet. |
| 3,2 | `back` | Curved arrow: back, undo and turning back the clock. |
| 3,3 | `drain` | Arrow down to a line. Empties the kettle. |
| 3,4 | `crowd` | Three figures: rush hour, and Customers in the menu ring. |
| 4,1 / 4,2 | `sun` / `moon` | Day and night. |
| 4,3 / 4,4 | `eraser` / `pencil` | Drawing tools. The pencil also changes your name. |

## Actions

<img src="dist/village/actions.webp" width="330" alt="Sixteen action and award icons in four rows">

[**actions.webp**](dist/village/actions.webp) · 1254 × 1254 · 4 × 4. Use `icon(id)`.

| Cell | ID | Illustration and purpose |
| --- | --- | --- |
| 1,1 | `home` | Your shop. |
| 1,2 | `map` | Goes straight to a shop. |
| 1,3 | `bookmark` | Saving: the Save button and the note that follows it. |
| 1,4 | `leave` | Open door: leave the lesson, a page or the drawing desk. |
| 2,1 | `deed` | Sealed scroll: Classic’s deed, the endless game’s rent. |
| 2,2 | `key` | Something new can be opened or bought. |
| 2,3 | `basket` | Stocking up, and Ingredients in the menu ring. |
| 2,4 | `flower` | The lane in bloom. |
| 3,1 | `sleep` | An early sleeping pip. `icon('sleep')` shows the yellow pip with its eyes shut instead, for bedtime and the team menu. |
| 3,2 | `trophy` | Level, records and the deed. |
| 3,3 / 3,4 | `medal` / `rosette` | Frames for a rank letter. |
| 4,1 / 4,2 / 4,4 | `mirror` / `trash` / `palette` | Drawing tools. The last two are Classic’s. |
| 4,3 | `tastes` | An eye and a wink: always show what customers like. |

## Drawn in code

| What | Where |
| --- | --- |
| The mix a pip drinks, the pipe, its mouthful and the marks around it | [pips.js](dist/village/pips.js) · `LivePip`, `MARKS` |
| Moods of the customers, crumbs and sparkles | [art.js](dist/art.js) · `person()`, `CRUMBS`, `choc()` |
| The five mixers: nine wells, each kind in its own metal, with the painted blocks in them | `.mixer` in [lane.css](dist/copper/lane.css), `mixerPic()` in [pages.js](dist/copper/pages.js) |
| Tickets, tiles, meters, the red and teal arcs, plaques | [lane.css](dist/copper/lane.css) |
| Drawing paper, dots, poured syrup and toppings | [sketch.js](dist/copper/sketch.js), [desk.css](dist/copper/desk.css) |
| The trail, the small map and the cog of the learning game | [lesson.js](dist/copper/lesson.js), [desk.css](dist/copper/desk.css) |
| Buttons, sheets, trays and the machine’s frame | [style.css](dist/style.css), [controls.css](dist/village/controls.css), [skin.css](dist/copper/skin.css) |

## App icons

<img src="dist/village/emblem-180.png" width="90" alt="Yellow pip with a chocolate star on its head">

[tools/icon.py](tools/icon.py) cuts all four from [icon.webp](docs/icon.webp). [emblem-48.png](dist/village/emblem-48.png) is the browser tab icon, [emblem-180.png](dist/village/emblem-180.png) the Home Screen icon on Apple devices, and [emblem-512.png](dist/village/emblem-512.png) the one an installed app uses. [emblem-mask.png](dist/village/emblem-mask.png) has a wider edge for Android, which trims icons to a circle. Both web manifests list the three larger ones.

## Fonts and audio

Baloo 2 is the lettering of the interface, Oleo Script that of titles and names. Both load from Google Fonts, and the game falls back to system fonts without them. There are no sound files: [audio.js](dist/audio.js) makes every sound and tune with Web Audio.

| Existing audio keys in [audio.js](dist/audio.js) | Where they play |
| --- | --- |
| `music('town')`, `music('night')`, `music('day')`, `music('rush')` | Title and morning lane, evening lane, normal shift and celebrations, rush hour. |
| `cream`, `caramel`, `cocoa`, `full`, `pour`, `golden` | Ingredient taps, kettle capacity, discharge and golden mix. |
| `feed`, `drop`, `golddrop` | Feeding and completed chocolates. |
| `arrive`, `select`, `serve`, `cool`, `good`, `bad`, `coins`, `lost` | Queue, selection, serving, ratings and payment. |
| `open`, `rush`, `close`, `tick`, `stamp`, `level` | Shift transitions, counting, rank reveal and achievements. |
| `tap`, `buy`, `no`, `star`, `paper` | Navigation, purchases, unavailable actions, rewards and pages. |

## Editing and checking

1. Check [sprites.js](dist/village/sprites.js) for item and mould crops, [pips.js](dist/village/pips.js) for pips, [art.js](dist/art.js) for portraits, and [scenes.js](dist/scenes.js) for buildings. A new sheet also needs a preload entry in the relevant game’s `begin()` call.
2. Leave a gap around every drawing, so that its neighbours don’t show at the edge.
3. After changing a mould, run `python3 tools/masks.py`. After changing the pose sheets or the icon in [docs](docs/), run `python3 tools/pips.py` or `python3 tools/icon.py`.
4. Run `node --test tests/sprites*.test.mjs` for pictures and `node --test tests/*.test.mjs` for both games.
5. Look at both games, with the phone upright and sideways.
