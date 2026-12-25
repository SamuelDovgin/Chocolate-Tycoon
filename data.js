import { copper, pantryFrom, atelierFrom } from './edition.js';

// Everything that is content rather than rules: people, designs, shops, prices and the story.

export const TYPE_NAME = { white: 'White', milk: 'Milk', dark: 'Dark' };

/** Who comes to the counter: how many seconds they wait, what they eat, and from which day. */
export const GUESTS = [
  { id: 'nana', name: 'Nana Wool', patience: copper ? 22.7 : 23, taste: null, weight: 1.5, from: 1, place: 'dairy',
    note: 'Runs the Dairy. Eats anything, and is in no hurry.' },
  { id: 'bram', name: 'Bram', patience: copper ? 17.5 : 18, taste: null, weight: 1.5, from: 1, place: 'glasshouse',
    note: 'Grows the cacao, delivers the post. Never fussy.' },
  { id: 'otto', name: 'Otto', patience: copper ? 13.7 : 14, taste: null, weight: 1.5, from: 1, place: 'sundries',
    note: 'Sells odds and ends. Likes everything, and wants it now.' },
  { id: 'fern', name: 'Fern', patience: 13.5, taste: 'milk', from: copper ? 11 : 4, place: 'atelier',
    note: 'The artist on the hill. Milk chocolate only.' },
  { id: 'crumb', name: 'Mrs. Crumb', patience: 16, taste: 'white', from: copper ? 13 : 5, place: 'pantry',
    note: 'Keeps the Pantry. White chocolate, like her flour.' },
  { id: 'tock', name: 'Professor Tock', patience: 19, taste: 'dark', from: copper ? 13 : 7, place: 'clock',
    note: 'Minds the clock tower. The darker the better.' },
  { id: 'pepper', name: 'Pepper', patience: 13, taste: 'milk', two: 2.2, from: copper ? 13 : 9, place: 'nursery',
    note: 'Helps at the Nursery. Milk chocolate, often one for each paw.' },
  { id: 'blanche', name: 'Lady Blanche', patience: 13.5, taste: 'white', two: 1.6, from: copper ? 13 : 11, place: null,
    note: 'In town for the season. White chocolate only.' },
  { id: 'brine', name: 'Captain Brine', patience: 17, taste: 'dark', two: 2, from: 13, place: copper ? 'bazaar' : 'quay',
    note: copper ? 'Runs the Flea market off his boat. Black coffee, cold wind, dark chocolate.' : 'Trades off his boat at the Quay. Black coffee, cold wind, dark chocolate.' },
  { id: 'sel', name: 'Monsieur Sel', patience: 15, taste: 'daily', two: 0, tip: 0.5, weight: 0.8, from: 15, place: null,
    note: `The critic. Pays 50% more, but wants a different type every day. ${copper ? 'The card in the morning says which.' : 'The Gazette says which.'}` },
];

/** What you sell: the level it needs, the price of one chocolate, and what the mould costs. */
export const DESIGNS = copper ? [
  // As recorded: a chocolate sells for 400 gold and 50 more for every level its mould needs. Moulds cost
  // about 1,000 gold a level at first and 345,000 at level 44, the dearest one the recordings show.
  { id: 'button', name: 'Star', level: 1, price: 500, cost: 0 },
  { id: 'tile', name: 'Tile', level: 2, price: 550, cost: 1500 },
  { id: 'leaf', name: 'Leaf', level: 4, price: 600, cost: 4000 },
  { id: 'shell', name: 'Shell', level: 6, price: 700, cost: 6000 },
  { id: 'heart', name: 'Heart', level: 8, price: 800, cost: 8000 },
  { id: 'pod', name: 'Cacao pod', level: 10, price: 900, cost: 10000 },
  { id: 'crown', name: 'Crown', level: 12, price: 1000, cost: 13000 },
  { id: 'bow', name: 'Bow', level: 14, price: 1100, cost: 17000 },
  { id: 'rose', name: 'Rose', level: 16, price: 1200, cost: 21000 },
  { id: 'castle', name: 'Castle', level: 19, price: 1350, cost: 30000 },
  { id: 'swan', name: 'Swan', level: 22, price: 1500, cost: 40000 },
  { id: 'anchor', name: 'Anchor', level: 25, price: 1650, cost: 55000 },
  { id: 'butterfly', name: 'Butterfly', level: 28, price: 1800, cost: 74000 },
  { id: 'teapot', name: 'Teapot', level: 32, price: 2000, cost: 108000 },
  { id: 'balloon', name: 'Balloon', level: 36, price: 2200, cost: 160000 },
  { id: 'ship', name: 'Tall ship', level: 40, price: 2400, cost: 234000 },
  { id: 'tortoise', name: 'Tortoise', level: 44, price: 2600, cost: 345000 },
] : [
  { id: 'button', name: 'Button', level: 1, price: 400, cost: 0 },
  { id: 'tile', name: 'Tile', level: 2, price: 460, cost: 1500 },
  { id: 'leaf', name: 'Leaf', level: 4, price: 530, cost: 3000 },
  { id: 'shell', name: 'Shell', level: 6, price: 610, cost: 5000 },
  { id: 'heart', name: 'Heart', level: 8, price: 700, cost: 7500 },
  { id: 'pod', name: 'Cacao pod', level: 10, price: 800, cost: 10000 },
  { id: 'crown', name: 'Crown', level: 12, price: 910, cost: 13000 },
  { id: 'bow', name: 'Bow', level: 14, price: 1030, cost: 16000 },
  { id: 'rose', name: 'Rose', level: 16, price: 1160, cost: 20000 },
  { id: 'castle', name: 'Castle', level: 19, price: 1320, cost: 28000 },
  { id: 'swan', name: 'Swan', level: 22, price: 1500, cost: 38000 },
];

export const PACK = copper ? 30 : 24;
export const INGREDIENTS = {
  cream: { name: 'Cream', pack: copper ? 750 : 480, note: 'A cream block uses 1, a caramel block uses half.' },
  cocoa: { name: 'Cocoa', pack: copper ? 750 : 480, note: 'A cocoa block uses 1, a caramel block uses half.' },
  sugar: { name: 'Sugar', pack: copper ? 750 : 480, note: 'Every chocolate uses 1.' },
};
export const DELIVERY = copper ? 60 : 45;                // for one, when you run out while the shop is open

export const FILLINGS = {
  strawberry: { name: 'Strawberry', pack: 850, add: 0.09, color: '#e8476f' },
  hazelnut: { name: 'Hazelnut', pack: 1300, add: 0.14, color: '#c98a4b' },
  pistachio: { name: 'Pistachio', pack: 1800, add: 0.19, color: '#8fb54a' },
};
/** The endless game: what goes on top of a chocolate you designed yourself. One portion for each, like syrup. */
export const TOPPINGS = {
  almond: { name: 'Almond slivers', pack: 700, add: 0.07 },
  pearls: { name: 'Sugar pearls', pack: 1050, add: 0.11 },
  raspberry: { name: 'Raspberry pieces', pack: 1500, add: 0.15 },
};
export const EXTRAS = copper ? { ...FILLINGS, ...TOPPINGS } : FILLINGS;
export const extraName = id => FILLINGS[id] ? `${FILLINGS[id].name} syrup` : TOPPINGS[id].name;

/**
 * What Otto sells for the shop. Most things come in steps: each step has its own name, its price,
 * the level it needs and what it does. What the steps change is in career.js.
 *
 * Every description in this file says what a thing does, in plain words and with the numbers the game uses. Jokes are
 * for conversations. tests/copper.test.mjs holds the numbers against the rules.
 */
export const UPGRADES = [
  { id: 'drain', steps: [{ name: 'Kettle drain', cost: 2400, level: 2, text: 'Adds a button that empties the kettle, for when a mix goes wrong. You lose the blocks in it.' }] },
  { id: 'pocket', steps: [{ name: 'Apron with pockets', cost: 3000, level: 3, text: copper ? 'You can carry 3 items instead of 1. What you don’t use is kept for the next day, not lost at closing.' : 'Keeps 3 items you didn’t use for the next day, instead of 1.' }] },
  { id: 'till', steps: [{ name: 'Brass till', cost: 4000, level: 2, text: 'Coins stay on the counter twice as long before they disappear.' }] },
  { id: 'dome', steps: [
    { name: 'Glass dome', cost: 4800, level: 3, text: 'Keeps 3 unsold chocolates of each type overnight, instead of 1.' },
    { name: 'Cold cabinet', cost: 15000, level: 9, text: 'Keeps 6 unsold chocolates of each type overnight, instead of 3.' }] },
  { id: 'press', steps: [
    { name: 'Livelier springs', cost: 6000, level: 5, text: 'More blocks pop up at a time: 3 on average, instead of 2.6.' },
    { name: 'Clockwork springs', cost: 18000, level: 11, text: 'More blocks pop up at a time: 3.4 on average, instead of 3.' }] },
  { id: 'bench', steps: [
    { name: 'Cushioned bench', cost: 6400, level: 4, text: 'Customers wait 15% longer before they leave.' },
    { name: 'Stove and armchair', cost: 21000, level: 12, text: 'Customers wait 30% longer before they leave, instead of 15%.' }] },
  { id: 'counter', steps: [
    { name: 'Longer counter', cost: 7200, level: 4, text: 'Each tray holds 8 chocolates, instead of 6.' },
    { name: 'Tiered stand', cost: 20000, level: 11, text: 'Each tray holds 10 chocolates, instead of 8.' }] },
  { id: 'icebox', steps: copper ? [{ name: 'Ice box', cost: 100000, level: 8, text: 'Cream no longer spoils overnight. You keep all of it.' }] : [
    { name: 'Ice box', cost: 8000, level: 5, text: 'Up to 60 cream keeps overnight. Without it, all of it spoils.' },
    { name: 'Cold room', cost: 24000, level: 13, text: 'All your cream keeps overnight, not just 60.' }] },
  { id: 'kettle', steps: [
    { name: 'Bigger kettle', cost: 9600, level: 6, text: 'The kettle holds 26 blocks, instead of 20.' },
    { name: 'Copper cauldron', cost: 24000, level: 12, text: 'The kettle holds 32 blocks, instead of 26.' }] },
  { id: 'bell', steps: [{ name: 'Shop bell', cost: 12000, level: 7, text: '1 more customer comes every day.' }] },
  { id: 'twin', steps: [{ name: 'Twin kettle', cost: 20000, level: 8, text: 'A second kettle, so you can have two mixes ready. Tap a kettle to choose where the blocks go.' }] },
  { id: 'sign', steps: [{ name: 'Painted sign', cost: 22000, level: 10, text: '2 more customers come every day.' }] },
];

// Copper Kettle has mixers to choose from instead of springs, and something new for whoever invests.
if (copper) {
  UPGRADES.splice(UPGRADES.findIndex(u => u.id === 'press'), 1);
  UPGRADES.push({ id: 'motor', steps: [{ name: 'Brass motor', cost: 16000, level: 10, stage: 1, text: 'All three pips finish a chocolate about half a second sooner.' }] });
}

/**
 * Copper Kettle: the five mixers. Each is good at one thing and worse at another, so the best one is a matter of
 * taste. `stage` is how many stars Odds & Ends needs before Otto will sell it. `cfg` goes to the engine. `good` and
 * `bad` compare it with the first one.
 */
export const MIXERS = [
  { id: 'plain', name: 'Old Faithful', cost: 0, level: 1, stage: 0, good: 'The mixer that came with your shop.', bad: '', cfg: {} },
  { id: 'slow', name: 'Slow and Steady', cost: 6000, level: 3, stage: 0, good: 'Blocks stay up for 2.3 seconds, not 1.5, so you miss fewer.', bad: 'New blocks come every 2 seconds, not 1.7.', cfg: { gap: 2, life: 2.3, waveSizes: [12, 18, 22, 17, 7, 2] } },
  { id: 'quick', name: 'Quickstep', cost: 12000, level: 5, stage: 0, good: 'New blocks come 25% more often.', bad: 'Blocks disappear sooner: after 1.2 seconds, not 1.5.', cfg: { gap: 1.34, life: 1.18 } },
  { id: 'star', name: 'Stargazer', cost: 30000, level: 10, stage: 1, good: '3 more stars a day, and they stay twice as long.', bad: 'About 15% fewer blocks at a time.', stars: 3, cfg: { starLife: 11.2, waveSizes: [26, 24, 16, 8, 2, 0] } },
  { id: 'full', name: 'Full House', cost: 60000, level: 14, stage: 2, good: 'About a third more blocks at a time.', bad: 'Stars disappear twice as fast.', cfg: { starLife: 2.8, waveSizes: [4, 13, 23, 22, 11, 3] } },
];

/**
 * A share in a neighbour's business. Every shop on the lane sells three, each dearer than the
 * last, and each changes something for good. With three in every shop the lane is in bloom.
 */
export const SHARES = {
  cost: [5000, 13000, 30000],
  from: { dairy: 12, glasshouse: 12, ...(copper && { sundries: 12 }) }, fromElse: 16,       // the day the first ones are offered
  text: {
    pantry: ['Sugar costs 20% less.', 'Sugar costs 40% less.', 'If you run out of something in the shop, you pay the normal price for more, not extra.'],
    dairy: ['Cream costs 20% less.', 'Cream costs 40% less.', '12 free cream every morning.'],
    glasshouse: ['Cocoa costs 20% less.', 'Cocoa costs 40% less.', '12 free cocoa every morning.'],
    atelier: ['Moulds cost 20% less.', 'A lesson costs half as much.', 'Every chocolate sells for 5% more.'],
    sundries: ['Everything here costs 10% less.', 'Everything here costs 20% less.', 'Everything here costs 30% less.'],
    clock: ['Turning back a day costs half as much.', 'Your shop stays open 5 seconds longer every day.', 'Your shop stays open 10 seconds longer every day.'],
    nursery: ['Hiring and planting cost 20% less.', 'Seeds sprout a day sooner.', 'Every new pip gets 1 extra point, for speed or for care.'],
    quay: ['The boat brings 4 things to choose from, instead of 3.', 'Everything on the boat costs 20% less.', 'The captain pays twice as much for your leftovers.'],
  },
};

/**
 * Copper Kettle: you put gold into a shop in the evening, as much as you like, and it earns stars. These are the
 * sums at which the five stars come. Every star takes a twentieth off all its prices, and some do something more.
 */
export const STAGES = [10000, 60000, 300000, 1200000, 4000000];
export const PERKS = {
  pantry: { 1: 'New: 100 sugar for about half the price.', 3: 'Refills during the day cost the normal price, not 60 gold each.', 5: '30 free sugar every morning.' },
  dairy: { 1: 'New: 300 cream at once, 10% cheaper.', 3: '12 free cream every morning.', 5: '30 free cream every morning, not 12.' },
  glasshouse: { 1: 'New: 300 cocoa at once, 10% cheaper.', 3: '12 free cocoa every morning.', 5: '30 free cocoa every morning, not 12.' },
  atelier: { 1: 'The mould test costs half the gold.', 3: 'Your own design costs 75 stars, not 100.', 5: 'All your chocolates sell for 5% more.' },
  sundries: { 1: 'New: brass motor and Stargazer mixer.', 2: 'New: Full House mixer.', 3: 'Buy 2 of each item a day, not 1.', 5: 'Coins stay 25% longer, stars 50%.' },
  clock: { 1: 'New ticket: replay 3 days.', 3: 'New ticket: replay a week.', 5: 'New ticket: replay the month. And your shop is open 10 seconds longer every day.' },
  nursery: { 1: 'New: good eggs, and a 4th pip on sale.', 3: 'Eggs hatch in 12 days, not 15.', 5: 'New: golden eggs. And your own pips lay better eggs.' },
};

export const PLACES = [
  { id: 'shop', name: 'Your shop', from: 1, keeper: null },
  { id: 'pantry', name: 'The Pantry', from: pantryFrom, keeper: 'crumb', say: 'Cream, cocoa, sugar. Everything else is icing.' },
  { id: 'atelier', name: 'Atelier', from: atelierFrom, keeper: 'fern', say: 'A better shape is worth a better price.' },
  { id: 'sundries', name: 'Odds & Ends', from: copper ? 2 : 6, keeper: 'otto', say: 'If it’s useful, it’s in here somewhere.' },
  { id: 'clock', name: 'Clock tower', from: 7, keeper: 'tock', say: 'Yesterday is still in the drawer, if you want it back.' },
  { id: 'nursery', name: 'Pip nursery', from: 9, keeper: 'pepper', say: 'Mind your ankles. They nibble.' },
  { id: 'dairy', name: 'The Dairy', from: 12, keeper: 'nana', say: 'Sit down, dear. The cream isn’t going anywhere.' },
  { id: 'glasshouse', name: 'Glasshouse', from: 12, keeper: 'bram', say: 'Warm in here, isn’t it? The trees like it.' },
  { id: 'quay', name: 'The Quay', from: 13, keeper: 'brine', say: 'New cargo with every other tide. Have a rummage.' },
];

// Copper Kettle: Madame Praline stays on at the shop, and Captain Brine sells from a stall. This is the order in which
// you walk past them.
if (copper) {
  PLACES.splice(PLACES.findIndex(p => p.id === 'quay'), 1);
  Object.assign(PLACES[0], { keeper: 'praline', say: 'Whenever you’re ready, dear.' });
  PLACES.push({ id: 'bazaar', name: 'Flea market', from: 6, keeper: 'brine', say: 'New stock every other day. Have a rummage.' });
  const walk = ['shop', 'clock', 'pantry', 'dairy', 'nursery', 'atelier', 'glasshouse', 'sundries', 'bazaar'];
  PLACES.sort((a, b) => walk.indexOf(a.id) - walk.indexOf(b.id));
}

/** What each keeper says the first time you come in, and once you hold all three shares. */
export const WELCOME = {
  pantry: [`You’re the one who took on Number One? Then you’ll be needing me. Everything comes in packs of ${PACK}. Keep an eye on the cream!`, 'Partner! Mind the flour, it gets everywhere.'],
  atelier: ['Oh! A customer who makes chocolate. A new mould costs gold, and learning it costs a steady hand. Trace it once around and it’s yours.', 'Our shop, I suppose I should say now. I’ve hung your first Button by the door.'],
  sundries: ['Welcome, welcome. Nothing in here is new, but all of it works. Mostly. The better things want a shop of some standing, so come back as you grow.', 'Half of this is yours anyway, partner. Don’t ask which half.'],
  clock: ['Ah. You’ll have had a bad day, then. Nobody climbs ninety stairs after a good one. I can give you yesterday morning back, for a fee.', 'Partner, the clock has never been so nearly right.'],
  nursery: ['Careful where you step! Fast pips cook quicker, careful pips make chocolates that sell for more. You can hire one, or plant two together and wait.', 'They’ve started asking after you by name. Well, by squeak.'],
  dairy: ['Sit down, dear, you look worn out. I can’t sell cream any cheaper than Mrs. Crumb does. Unless we were partners, of course.', 'There’s my partner. The cows send their regards.'],
  glasshouse: ['Mind the door, it lets the warm out. These trees came across the water as seeds. Put a little gold into them and the cocoa gets cheaper for us both.', 'Partner! The big tree by the stove has your name on it.'],
  quay: ['Ahoy. The Salty Biscuit carries whatever fits in the hold, so the stall is never the same for long. And when your shutters come down, I buy what you couldn’t sell.', 'Welcome aboard, partner. Mind your head.'],
};

/** The day the Salty Biscuit ties up. Its cargo changes every other day after that. */
export const QUAY_DAY = copper ? 6 : 13;                 // in Copper Kettle, the Flea market's first day

export const ITEMS = {
  watch: { name: 'Pocket watch', text: 'Your shop stays open 10 seconds longer, and 2 more customers come.' },
  mints: { name: 'Peppermints', text: 'Fills up the patience bar of everyone who is waiting.' },
  ribbon: { name: 'Ribbon', text: 'Gives you back one lost heart.' },
  hat: { name: 'Party hat', text: 'For 20 seconds every customer takes any type: white, milk or dark.' },
};

/** Classic: the deed, and the evening by which the bank wants the gold for it. */
export const DEED = 80000;
export const DEED_DAY = 30;
/**
 * Copper Kettle has no deed and no last day. The bank's man comes for the rent on the last evening of every month:
 * 100,000 gold in January and 10,000 more each month, as recorded.
 */
export const RENT = 100000;
export const RENT_STEP = 10000;
/** From this day Odds & Ends sells one of each of the ITEMS every morning (Copper Kettle). */
export const APRON_DAY = 17;
const price = DEED.toLocaleString('en');

/** One front page a day. quest.kind is checked in career.js. */
export const STORY = {
  1: { head: 'Madame Praline hands over the keys',
    text: `After fifty-one years she says her shell needs a rest. The shop, three pips and a stubborn kettle are yours. The deed isn’t: the bank wants ${price} gold for it by the evening of day ${DEED_DAY}.`,
    quest: { kind: 'percent', n: 100, gold: 400, exp: 10 } },
  2: { head: 'Queue forms before breakfast',
    text: 'Quick service earns a Cool and a fifth more gold. Anyone who gives up waiting costs you a heart. Lose all three and the shutters come down early.',
    quest: { kind: 'cool', n: 8, gold: 800, exp: 10 } },
  3: { head: 'Kettle seen glowing at dusk',
    text: 'Madame Praline finally tells: golden mixes come in sevens. Try 4 cocoa and 3 cream, then stop. Golden chocolate sells for double, and nobody turns it down.',
    quest: { kind: 'golden', n: 1, stars: 4, exp: 10 } },
  4: { head: 'Fern puts down the paintbrush',
    text: 'The artist from the hill is coming to your counter, and eats only milk chocolate. Anything else gets a very long look. Also: from today, ingredients are yours to buy.',
    quest: { kind: 'stock', n: 24, exp: 20 } },
  5: { head: 'Atelier opens its doors',
    text: 'Fern has a spare Tile mould for you. Learn it and every chocolate sells for more. Mrs. Crumb plans to visit too, and she takes hers white.',
    quest: { kind: 'learn', exp: 20, gold: 800 } },
  6: { head: 'Stars fall on Praline Lane',
    text: 'When one lands on your machine, tap a block on the same spot to catch it. Otto’s Odds & Ends is open as well, with things a shop could use.',
    quest: { kind: 'stars', n: 2, gold: 1200, exp: 10 } },
  7: { head: 'Clock strikes thirteen',
    text: 'Professor Tock blames the dust. Expect a visit, and have dark chocolate ready. In the evening you can now take leftovers to the neighbours. Friends tip better.',
    quest: { kind: 'type', type: 'dark', n: 3, gold: 1200, exp: 10 } },
  8: { head: 'Mystery parcels on doorsteps',
    text: 'Customers who rate you Cool sometimes leave a gift behind. Open them in the evening. Some hold gold, some hold less.',
    quest: { kind: 'cool', n: 10, stars: 4, exp: 10 } },
  9: { head: 'Pips in bloom at the Nursery',
    text: 'New pips work faster, or make people happier. Pepper from the Nursery will be in, and likes milk chocolate in pairs. When someone asks for two, give them two.',
    quest: { kind: 'sold', n: 14, gold: 1600, exp: 10 } },
  10: { head: 'Draw it, mould it, sell it',
    text: `Fern will now turn your own drawing into a chocolate, for a few stars. Twenty days left to find ${price} gold for the deed.`,
    quest: { kind: 'percent', n: 130, gold: 1600, exp: 15 } },
  11: { head: 'Lady Blanche takes a suite',
    text: 'White gloves, white fur, white chocolate. She has very little patience for anything else.',
    quest: { kind: 'type', type: 'white', n: 4, gold: 1600, exp: 10 } },
  12: { head: 'Dairy and Glasshouse seek partners',
    text: 'Put some gold into either one and your ingredients get cheaper for good. The earlier, the better.',
    quest: { kind: 'nobad', n: 10, gold: 1600, exp: 15 } },
  13: { head: 'The Salty Biscuit drops anchor',
    text: 'Captain Brine has been at sea for months, dreaming of dark chocolate. Two at a time, usually. He sells cargo off his boat at the Quay, and in the evening he buys the chocolates you couldn’t sell.',
    quest: { kind: 'type', type: 'dark', n: 5, gold: 2000, exp: 10 } },
  14: { head: 'Syrup shipment reaches the Pantry',
    text: 'Strawberry, hazelnut and pistachio. A filling raises the price of every chocolate you make, whether or not you sell it, so waste less.',
    quest: { kind: 'golden', n: 2, stars: 6, exp: 15 } },
  15: { head: 'The critic is in town',
    text: 'Monsieur Sel pays half as much again. His taste changes every day, and this paper prints it every morning.',
    quest: { kind: 'guest', who: 'sel', gold: 2400, exp: 15 } },
  16: { head: 'Whole lane seeks partners',
    text: 'After the Dairy and the Glasshouse, everyone wants one. Each shop sells three shares, and each share changes something for good: cheaper sugar, quicker seeds, a longer day. Ask inside.',
    quest: { kind: 'share', stars: 6, exp: 20 } },
  20: { head: 'Ten days to the deed',
    text: `The bank’s man has been seen polishing his very small pen. ${price} gold by the evening of day ${DEED_DAY}. Madame Praline’s advice: a better mould pays for itself within the week. A share takes a season.`,
    quest: { kind: 'percent', n: 140, gold: 3000, exp: 15 } },
  25: { head: 'Tide tables in great demand',
    text: 'The stall at the Quay changes with every other tide, and half the lane now goes down to look. Captain Brine denies hiding the best crate for a certain chocolatier.',
    quest: { kind: 'cargo', gold: 2000, exp: 15 } },
};

/** The front page on the morning after the deed is signed. */
export const BLOOM = {
  head: 'One shop is not a lane',
  text: 'The deed hangs above the till. Madame Praline already has another idea: a lane where every door has a partner. Hold all three shares in each of the eight shops, and Praline Lane will be in bloom.',
};

// Copper Kettle: each lesson comes with the thing it is about. The neighbours do the talking, in copper/story.js.
if (copper) {
  const day = (head, quest) => ({ head, text: '', quest });
  for (const id in STORY) delete STORY[id];
  Object.assign(STORY, {
    1: day('A shop of your own', { kind: 'percent', n: 100, gold: 400, exp: 10 }),
    2: day('A queue before breakfast', { kind: 'cool', n: 8, gold: 800, exp: 10 }),
    3: day('A glint in the kettle', { kind: 'golden', n: 1, stars: 4, exp: 10 }),
    4: day('Stars over the lane', { kind: 'stars', n: 2, gold: 1200, exp: 10 }),
    5: day('The last of the free cocoa', { kind: 'thrift', n: 4, gold: 1000, exp: 10 }),
    6: day('Market day', { kind: 'stock', n: 30, exp: 10 }),
    7: day('A second chance', { kind: 'cool', n: 10, stars: 4, exp: 10 }),
    8: day('An ice box on loan', { kind: 'stars', n: 2, gold: 1000, exp: 10 }),
    9: day('Pips in bloom', { kind: 'sold', n: 12, gold: 1000, exp: 10 }),
    10: day('After hours', { kind: 'percent', n: 120, gold: 1200, exp: 10 }),
    11: day('Fern comes down the hill', { kind: 'type', type: 'milk', n: 5, gold: 1000, exp: 10 }),
    12: day('The Atelier opens its doors', { kind: 'learn', gold: 800, exp: 20 }),
    13: day('New faces', { kind: 'type', type: 'dark', n: 5, gold: 2000, exp: 10 }),
    14: day('Syrup in the Pantry', { kind: 'golden', n: 2, stars: 6, exp: 15 }),
    15: day('The critic is in town', { kind: 'guest', who: 'sel', gold: 2400, exp: 15 }),
    16: day('Everybody wants a partner', { kind: 'share', stars: 6, exp: 20 }),
    17: day('Otto clears a shelf', { kind: 'nobad', n: 10, gold: 2000, exp: 15 }),
    18: day('The Dairy wants its shelf back', { kind: 'percent', n: 120, gold: 2000, exp: 15 }),
    21: day('Ten days to the rent', { kind: 'percent', n: 140, gold: 3000, exp: 15 }),
    25: day('A crowd at the stall', { kind: 'cargo', gold: 2000, exp: 15 }),
    31: day('The last day of January', { kind: 'percent', n: 120, gold: 3000, exp: 15 }),
    32: day('A quiet first of the month', { kind: 'percent', n: 120, gold: 3000, exp: 15 }),
  });
}

export const HEADLINES = [
  ['Pip found asleep in teapot', 'It was returned to its owner, who had not noticed.'],
  ['Lamplighter retires, lamps unsure', 'They have been going on by themselves ever since.'],
  ['Record marrow stolen, returned', 'A note said it was too heavy.'],
  ['Rain expected, umbrellas confident', 'The Gazette recommends something warm and sweet.'],
  ['Otto finds left boot', 'He is now looking for the matching foot.'],
  ['Town band learns second tune', 'Residents asked them to keep practising the first.'],
  ['Fog rolls in, orders cocoa', 'It left without paying.'],
  ['Clock tower only slightly wrong', 'Professor Tock calls it a triumph.'],
  ['Nana Wool finishes scarf', 'It reaches the harbour. She has started on the hat.'],
  ['Bakers and chocolatiers shake hands', 'Both left with sticky fingers.'],
  ['Snail wins lane race', 'All other entrants were disqualified for running.'],
  ['Moon unusually round', 'Fern has painted it eleven times.'],
];

// A shop that never has to close needs more news. The day picks every fifth headline, so
// the length of the list must not be a multiple of five.
if (copper) HEADLINES.push(
  ['Bakery smells of toast', 'The baker says this was always the plan.'],
  ['Bridge repainted the same colour', 'Residents agree that it looks much better.'],
  ['Postman delivers own birthday card', 'He signed for it with a flourish.'],
  ['Lost kite found wearing hat', 'Nobody has reported a missing hat.'],
  ['Wind changes its mind', 'Washing was hung out, taken in and hung out again.'],
  ['Choir praised for quiet passage', 'The sheet music had blown away.'],
  ['Puddle enters third week', 'The council has given it a small fence.'],
  ['Gardener beats slug', 'The slug has asked for a rematch.'],
  ['Town hall door sticks again', 'Meetings now end when somebody pushes.'],
  ['Fishmonger reports quiet morning', 'The fish had nothing to add.'],
  ['Weathervane points at bakery', 'Nobody has had the heart to correct it.'],
  ['New bench thoroughly tested', 'Testing is expected to go on all summer.'],
  ['Painter runs out of blue', 'Tomorrow’s sky will be mostly cloud.'],
  ['Umbrella returned after nine years', 'It is said to have seen a great deal.'],
  ['Echo on hill gets the last word', 'The last word was “word”.'],
  ['Spoon missing from tea room', 'Everybody has been asked to check their pockets.'],
  ['Biscuit tin found full of buttons', 'The sewing box is being searched for biscuits.'],
  ['Harbour light mistaken for moon', 'Two poems have had to be withdrawn.'],
  ['Street sweeper sweeps twice', 'The second time, he says, was for pleasure.'],
  ['Library book due back tomorrow', 'So says the borrower, as he has since spring.'],
  ['Cobbler’s children go barefoot', 'They say it is nicer in the grass.'],
  ['Fog lifts, finds nothing underneath', 'It has put itself back.'],
  ['Market sells out of string', 'Several parcels remain at large.'],
  ['Brass band practises downhill', 'The tuba arrived first.'],
  ['Stargazers report a cloud', 'They have given it a name.'],
  ['Kettle judged loudest on the lane', 'Its owner calls it a singer.'],
  ['Sign says “wet paint”', 'Eleven people checked. It was.'],
  ['Mayor cuts ribbon, then finger', 'The opening went ahead with a plaster.'],
  ['Haystack wins tidiest in show', 'There was some talk of a needle.'],
  ['Letter to the editor arrives unsigned', 'We thank the writer for the jam.'],
  ['Goose takes charge of crossing', 'Traffic has never been so orderly.'],
  ['Choir loses tenor', 'He had gone home early. Nobody noticed until the high note.'],
  ['Longest scarf on the lane measured', 'It goes round the pond and back to Nana Wool.'],
  ['Baker counts to thirteen', 'It’s tradition, he says, and he won’t be hurried.'],
  ['Ferry late, sea blamed', 'The sea had nothing to say about it.'],
  ['Owl asked to be quieter at night', '“Who?” he said.'],
  ['Carrot wins beauty contest', 'Lady Blanche, who was the judge, has since eaten it.'],
  ['Teapot sold twice in one day', 'Both buyers are happy. Otto is looking for a second teapot.'],
  ['Cow walks into library', 'She left with two novels and a cookery book.'],
  ['Snowman applies for summer job', 'His letter arrived damp.'],
  ['Critic seen smiling', 'Monsieur Sel has asked us to print a correction.'],
  ['Hat blows onto gatepost', 'It looks so good there that the owner has gone home without it.'],
  ['Pond declared “about right”', 'The ducks say they could have told us that.'],
  ['New clock has no hands', 'Professor Tock says it’s more honest that way.'],
  ['Jam jar opened at last', 'The whole lane had a go. In the end it was Mrs. Crumb.'],
  ['Fisherman catches own hat', 'It’s the biggest thing he has ever landed.'],
  ['Old oak too wide to hug', 'Eight children are looking for a ninth.'],
  ['Ghost at the mill turns out to be the miller', 'He had been at the flour again.'],
  ['Pie vanishes from windowsill', 'Crumbs lead in four directions.'],
  ['Rooster oversleeps', 'Several people have sent him a thank-you card.'],
  ['All sheep counted', 'They were asleep, and so is the man who counted them.'],
  ['Staring contest ends without a winner', 'Both of them were fish.'],
  ['Rainbow ends behind the bakery', 'The pot turned out to be soup.'],
  ['Town crier loses voice', 'A search has been announced, very quietly.'],
  ['Bell rings for no reason', 'People came anyway, and it was rather nice.'],
  ['Lighthouse keeper afraid of the dark', 'He says that’s why he took the job.'],
  ['Button found, shirt wanted', 'Please ask for Otto.'],
  ['Bees move house', 'The new one looks the same, but it has a better view.'],
  ['Wishing well returns a coin', 'There was a note with it: “Sorry, we tried.”'],
  ['Professor loses marbles', 'They were under the clock. He had all nine by tea time.'],
  ['Map of the lane goes on sale', 'It shows one lane.'],
  ['Seagull steals sandwich', 'It has since brought back the lettuce.'],
  ['Tug of war enters second day', 'Both sides are still holding on.'],
  ['Painted door fools three visitors', 'Fern has promised to add a real handle.'],
  ['Drummer asked to start later', 'He has agreed to start louder.'],
  ['Runaway cheese passes harbour', 'It was still picking up speed.'],
  ['Barber gives everybody the same haircut', 'It suits the baker best.'],
  ['Foghorn takes singing lessons', 'It can do two notes now.'],
  ['Old photograph shows the lane unchanged', 'Even the puddle is in it.'],
  ['Ladder found leaning on nothing', 'Nobody wants to be the first to move it.'],
  ['Rowing boat overtaken by swan', 'The swan looked back twice.'],
  ['Hiccups cured after nine days', 'It was the tuba.'],
  ['Knitting club runs out of necks', 'New members are asked to bring their own.'],
  ['Weather “the same as yesterday”', 'So was yesterday’s, according to our files.'],
  ['Raccoon returns lost wallet', 'Pepper had to be asked twice.'],
);

/** What a neighbour says to a present they like, and to one they do not. */
export const THANKS = {
  nana: ['Oh, you shouldn’t have. Is there another?', 'How kind. I’ll have it with my tea.'],
  bram: ['Grew that cacao myself, you know. Came out well.', 'Well now. I never say no.'],
  otto: ['Mine? Mine! Wait there, I’ll find you something.', 'Gone already. What was it?'],
  fern: ['That is exactly the right brown.', 'I’ll… paint it. It’s a lovely shape.'],
  crumb: ['White as fresh flour. You remembered.', 'Oh. Well. My nephew will be pleased.'],
  tock: ['Seventy-two per cent. No, seventy-three!', 'Curious. It appears to be sweet.'],
  pepper: ['Can I have one for the other paw?', 'The pips will like it. Probably.'],
  blanche: ['Finally, somebody with manners.', 'One does not eat that.'],
  brine: ['Dark as a night watch. Aye.', 'I’ve had worse. In a storm.'],
  sel: ['I shall deny ever saying this, but: superb.', 'I will not be writing about this.'],
};
