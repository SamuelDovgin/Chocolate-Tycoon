// Everything that is content rather than rules: people, designs, shops, prices and the story.

export const TYPE_NAME = { white: 'White', milk: 'Milk', dark: 'Dark' };

/** Who comes to the counter: how many seconds they wait, what they eat, and from which day. */
export const GUESTS = [
  { id: 'nana', name: 'Nana Wool', patience: 23, taste: null, weight: 1.5, from: 1, place: 'dairy',
    note: 'Runs the Dairy. Eats anything, and is in no hurry.' },
  { id: 'bram', name: 'Bram', patience: 18, taste: null, weight: 1.5, from: 1, place: 'glasshouse',
    note: 'Grows the cacao, delivers the post. Never fussy.' },
  { id: 'otto', name: 'Otto', patience: 14, taste: null, weight: 1.5, from: 1, place: 'sundries',
    note: 'Sells odds and ends. Likes everything, and wants it now.' },
  { id: 'fern', name: 'Fern', patience: 13.5, taste: 'milk', from: 4, place: 'atelier',
    note: 'The artist on the hill. Milk chocolate only.' },
  { id: 'crumb', name: 'Mrs. Crumb', patience: 16, taste: 'white', from: 5, place: 'pantry',
    note: 'Keeps the Pantry. White chocolate, like her flour.' },
  { id: 'tock', name: 'Professor Tock', patience: 19, taste: 'dark', from: 7, place: 'clock',
    note: 'Minds the clock tower. The darker the better.' },
  { id: 'pepper', name: 'Pepper', patience: 13, taste: 'milk', two: 2.2, from: 9, place: 'nursery',
    note: 'Helps at the Nursery. Milk chocolate, often one for each paw.' },
  { id: 'blanche', name: 'Lady Blanche', patience: 13.5, taste: 'white', two: 1.6, from: 11, place: null,
    note: 'Has taken a suite for the season. White, to match.' },
  { id: 'brine', name: 'Captain Brine', patience: 17, taste: 'dark', two: 2, from: 13, place: null,
    note: 'Black coffee, cold wind, dark chocolate.' },
  { id: 'sel', name: 'Monsieur Sel', patience: 15, taste: 'daily', two: 0, tip: 0.5, weight: 0.8, from: 15, place: null,
    note: 'The critic. Pays half as much again, but his taste changes daily. The Gazette knows.' },
];

/** What you sell: the level it needs, the price of one chocolate, and what the mould costs. */
export const DESIGNS = [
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

export const PACK = 24;                    // everything in the Pantry comes in twenty-fours
export const INGREDIENTS = {
  cream: { name: 'Cream', pack: 480, note: 'For cream and caramel blocks. Goes off overnight.' },
  cocoa: { name: 'Cocoa', pack: 480, note: 'For cocoa and caramel blocks. Keeps.' },
  sugar: { name: 'Sugar', pack: 480, note: 'One for every chocolate. Keeps.' },
};
export const DELIVERY = 45;                // for one, when you run out while the shop is open

export const FILLINGS = {
  strawberry: { name: 'Strawberry', pack: 850, add: 0.09, color: '#e8476f' },
  hazelnut: { name: 'Hazelnut', pack: 1300, add: 0.14, color: '#c98a4b' },
  pistachio: { name: 'Pistachio', pack: 1800, add: 0.19, color: '#8fb54a' },
};

export const UPGRADES = [
  { id: 'drain', name: 'Kettle drain', cost: 2400, level: 2, text: 'Empties the kettle when a mix is past saving. What was in it is lost.' },
  { id: 'till', name: 'Brass till', cost: 4000, level: 2, text: 'Coins stay on the counter twice as long.' },
  { id: 'dome', name: 'Glass dome', cost: 4800, level: 3, text: 'Keeps three leftovers of each type overnight, not one.' },
  { id: 'bench', name: 'Cushioned bench', cost: 6400, level: 4, text: 'Everyone waits 15% longer.' },
  { id: 'counter', name: 'Longer counter', cost: 7200, level: 4, text: 'Each tray holds eight chocolates.' },
  { id: 'icebox', name: 'Ice box', cost: 8000, level: 5, text: 'Up to 60 cream keeps overnight.' },
  { id: 'kettle', name: 'Bigger kettle', cost: 9600, level: 6, text: 'Holds 26 blocks instead of 20.' },
  { id: 'bell', name: 'Shop bell', cost: 12000, level: 7, text: 'One more customer every day.' },
  { id: 'twin', name: 'Twin kettle', cost: 20000, level: 8, text: 'A second kettle. Tap one to pour into it, and keep two mixes going.' },
  { id: 'sign', name: 'Painted sign', cost: 22000, level: 10, text: 'Two more customers every day.' },
];

export const INVEST = {
  dairy: { what: 'cream', costs: [5000, 13000], text: ['Cream costs a fifth less.', 'Cream costs two fifths less.'] },
  glasshouse: { what: 'cocoa', costs: [5000, 13000], text: ['Cocoa costs a fifth less.', 'Cocoa costs two fifths less.'] },
};

export const PLACES = [
  { id: 'shop', name: 'Your shop', from: 1, keeper: null },
  { id: 'pantry', name: 'The Pantry', from: 4, keeper: 'crumb', say: 'Cream, cocoa, sugar. Everything else is icing.' },
  { id: 'atelier', name: 'Atelier', from: 5, keeper: 'fern', say: 'A better shape is worth a better price.' },
  { id: 'sundries', name: 'Odds & Ends', from: 6, keeper: 'otto', say: 'If it’s useful, it’s in here somewhere.' },
  { id: 'clock', name: 'Clock tower', from: 7, keeper: 'tock', say: 'Yesterday is still in the drawer, if you want it back.' },
  { id: 'nursery', name: 'Pip nursery', from: 9, keeper: 'pepper', say: 'Mind your ankles. They nibble.' },
  { id: 'dairy', name: 'The Dairy', from: 12, keeper: 'nana', say: 'Sit down, dear. The cream isn’t going anywhere.' },
  { id: 'glasshouse', name: 'Glasshouse', from: 12, keeper: 'bram', say: 'Warm in here, isn’t it? The trees like it.' },
];

export const ITEMS = {
  watch: { name: 'Pocket watch', text: 'Ten more seconds of business.' },
  mints: { name: 'Peppermints', text: 'Everyone waiting feels fresh again.' },
  ribbon: { name: 'Ribbon', text: 'Mends one heart.' },
  hat: { name: 'Party hat', text: 'For 20 seconds nobody minds which type they get.' },
};

export const DEED = 80000;
export const DEED_DAY = 30;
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
    text: 'The artist from the hill is coming to your counter, and eats only milk chocolate. Nobody will tell you their taste, so remember it. Also: from today, ingredients are yours to buy.',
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
    text: 'Captain Brine has been at sea for months, dreaming of dark chocolate. Two at a time, usually.',
    quest: { kind: 'type', type: 'dark', n: 5, gold: 2000, exp: 10 } },
  14: { head: 'Syrup shipment reaches the Pantry',
    text: 'Strawberry, hazelnut and pistachio. A filling raises the price of every chocolate you make, whether or not you sell it, so waste less.',
    quest: { kind: 'golden', n: 2, stars: 6, exp: 15 } },
  15: { head: 'The critic is in town',
    text: 'Monsieur Sel pays half as much again. His taste changes every day, and this paper prints it every morning.',
    quest: { kind: 'guest', who: 'sel', gold: 2400, exp: 15 } },
};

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
