// What people say in the endless game. A line is [who, what]. 'me' is the player, and {name} is the name on the sign.
// This is the story of the first weeks. What they talk about after that is in gossip.js.

import { stamp } from './calendar.js';
import { CHATS, DATES, DATED_NIGHTS, NIGHTS } from './gossip.js';

export const OPENING = [
  ['praline', 'Fifty-one years I’ve stood behind this counter. My shell needs a rest, dear.'],
  ['me', 'You’re closing the shop?'],
  ['praline', 'Closing it? I’m giving it to you! Three pips, one stubborn kettle, and a bell that only works on Tuesdays.'],
  ['me', 'But I’ve never made a chocolate in my life.'],
  ['praline', 'Nobody has, until they do. What shall I paint on the sign?'],
];
export const SIGNED = [
  ['praline', '{name}. Yes. That’ll fit.'],
  ['praline', 'The bank wants its rent on the last evening of every month, mind. 100,000 gold for January.'],
  ['me', 'A hundred thousand?'],
  ['praline', 'Never more than a third of what you’ve sold. He’s a banker, not a monster. Now, wash your hands.'],
];
export const LETTER = `Dear {name},

The shop is yours for as long as you like it. There is no last day, and nobody to beat. Some mornings will go wrong. The next one comes anyway.

Be kind to the pips. Learn a new shape now and then. Take what’s left over to the neighbours.

Praline`;

/** In the morning, before the lane is yours. */
export const MORNINGS = {
  2: [
    ['praline', 'There’s a queue already. Serve people quickly and they rate you Cool, and pay 20% more.'],
    ['me', 'And if I’m slow?'],
    ['praline', 'Then they leave, and that costs you a heart. Lose all three and we close early, and there’s no going out that night. You get one back every night.'],
    ['praline', 'Otto’s shop is open as well. Have a look round, and tap your own shop when you’re ready.'],
  ],
  3: [
    ['praline', 'Come here. Closer. I’ve never told anybody this.'],
    ['me', 'Is it about the smell?'],
    ['praline', 'It’s about gold. Four cocoa, three cream and one caramel, in an empty kettle. Stop right there and feed two pips.'],
    ['praline', 'Golden chocolate sells for double, and nobody turns it down. White and dark have a golden mix too. They’re in the menu, under Help.'],
    ['praline', 'And when a customer leaves a thing behind, use it before you close. Your apron has no pockets.'],
  ],
  4: [
    ['bram', 'Morning. Did you see the sky last night? Stars all over. One came down my chimney.'],
    ['me', 'What do you do with a star?'],
    ['bram', 'Catch it, first. When one lands on your machine, tap the block on the same spot. Up at the Atelier you can pay with them.'],
  ],
  5: [
    ['crumb', 'Mrs. Crumb, from the Pantry. I’ve been paying for your cocoa, dear. Today is the last time.'],
    ['me', 'That was you? Thank you!'],
    ['crumb', 'Don’t thank me, buy from me. I open tomorrow. And try not to waste any today.'],
  ],
  6: [
    ['crumb', 'The Pantry is open! Cream, cocoa and sugar, thirty to a pack.'],
    ['me', 'What if I run out in the middle of the day?'],
    ['crumb', 'Then a boy brings you more, for 60 gold each. That’s more than double. And cream spoils overnight, so don’t hoard it.'],
    ['me', 'Whose stall is that, by my door?'],
    ['crumb', 'The Captain’s. Count your fingers after you shake hands. And Otto has unpacked the rest of his things. Aprons, bigger trays, a bigger kettle.'],
  ],
  7: [
    ['tock', 'Professor Tock. Clock tower, ninety stairs, no lift. I sell yesterday.'],
    ['me', 'You sell… yesterday?'],
    ['tock', 'This morning, to be exact. If a day goes badly, come up after closing and you may have it again.'],
    ['me', 'With everything I know now?'],
    ['tock', 'That is the whole point.'],
  ],
  8: [
    ['nana', 'You’re throwing cream away every night, dear. I can’t watch.'],
    ['me', 'It spoils! What can I do?'],
    ['nana', 'Borrow a shelf in my ice box. Fifty cream, for ten nights. I’ll want it back on the 18th.'],
    ['me', 'You’re very kind.'],
    ['nana', 'I’m very old. It looks the same.'],
  ],
  9: [
    ['pepper', 'Hi! I’m Pepper, from the Nursery. Do yours nibble? Mine nibble.'],
    ['me', 'Only when I forget to feed them.'],
    ['pepper', 'I sell new ones. Or come in the evening and pair two of yours. They lay an egg, and in fifteen days it hatches.'],
    ['me', 'And what’s that like?'],
    ['pepper', 'The best thing you ever saw.'],
  ],
  10: [
    ['praline', 'You look tired. Good. That means it’s going well.'],
    ['praline', 'When you’ve closed tonight, take what’s left over down the lane, and give somebody a chocolate. They all have a favourite, and they won’t tell you.'],
    ['me', 'Then how do I find out?'],
    ['praline', 'You watch their faces, dear. Friends visit more often, and they pay a little more.'],
  ],
  11: [
    ['fern', 'So this is where the smell comes from. I’m Fern. I paint, up on the hill.'],
    ['me', 'Would you like a chocolate?'],
    ['fern', 'I’ll take anything today, because I’m new. After that, milk. Only milk. Come and see me tomorrow. I’m opening my Atelier.'],
  ],
  12: [
    ['fern', 'I’ve opened! And I made you something. It’s a Tile.'],
    ['me', 'It’s a square.'],
    ['fern', 'It’s a Tile. Come up and learn it, and every chocolate you make sells for more.'],
    ['me', 'You’re the best.'],
    ['fern', 'The Dairy and the Glasshouse open today as well. They sell cream and cocoa by the hundred, for about half of what Mrs. Crumb asks. You didn’t hear that from me.'],
  ],
  13: [
    ['praline', 'New faces today. Mrs. Crumb, the Professor, Pepper, the Captain, and a Lady Blanche, who has taken a suite for the season.'],
    ['me', 'Are they hard to please?'],
    ['praline', 'They know what they like, which is worse. From now on people ask for white, milk or dark, and take nothing else. And when they ask for two, they mean two.'],
  ],
  14: [
    ['crumb', 'Syrups! Strawberry, hazelnut, pistachio. A spoonful in the middle, and every chocolate sells for up to 20% more.'],
    ['me', 'And if nobody buys it?'],
    ['crumb', 'Then you’ve made a very expensive snack. You choose the filling in the menu, under Ingredients.'],
  ],
  15: [
    ['sel', 'I am Monsieur Sel. I write about food. Perhaps you have read me.'],
    ['me', 'I’ve wrapped chocolates in you.'],
    ['sel', 'I want a different type every day, and I pay 50% more. Look for me on the morning card. I shall look for you in my column.'],
  ],
  16: [
    ['fern', 'Otto won’t stop talking about his investor. Now everybody wants one.'],
    ['me', 'Everybody?'],
    ['fern', 'Seven shops, five stars each. Come round in the evening with whatever you can spare. Every star makes that shop 5% cheaper, and some do more than that.'],
  ],
  17: [
    ['otto', 'Right, I’ve cleared a shelf. Ribbons, party hats, watches, peppermints. One of each, every morning.'],
    ['me', 'What do I do with a party hat?'],
    ['otto', 'Put it in your apron, and when it gets busy, put it on. For twenty seconds everybody takes any type you give them.'],
  ],
  18: [
    ['nana', 'It’s the 18th, dear. I need my shelf back. The cheese is complaining.'],
    ['me', 'Where do I put my cream now?'],
    ['nana', 'Buy less of it, or buy an ice box. Otto has one for 100,000. It’ll outlive all of us.'],
  ],
  21: [
    ['praline', 'Ten days until the rent, dear. How’s the till?'],
    ['me', 'Up and down. What if I can’t pay?'],
    ['praline', 'He takes a third of the month at most. If even that isn’t there, the till goes below zero and you earn it back. I’ve done it twice.'],
  ],
  25: [
    ['brine', 'Half the lane’s at my stall this morning. Can’t think why.'],
    ['me', 'Did you put something special in it?'],
    ['brine', 'Might have. The stock changes every other day, and I’m not saying what’s under the blanket.'],
  ],
  31: [
    ['praline', 'The bank’s man comes tonight, with his very small pen.'],
    ['me', 'Is he nice?'],
    ['praline', 'He likes hazelnuts. Sell well today, dear, and we’ll both sleep.'],
  ],
  32: [
    ['praline', 'That’s January done. He wants 110,000 for February.'],
    ['me', 'It goes up every month?'],
    ['praline', 'So do you, dear. But February is short, so start early.'],
  ],
};

/** After closing. */
export const EVENINGS = {
  1: [
    ['praline', 'Well? You’re still standing.'],
    ['me', 'Is it always like this?'],
    ['praline', 'No. Sometimes it’s busy. Tap the shop when you want to go to bed.'],
  ],
  12: [
    ['otto', 'Psst. I’ve got a shelf full of nothing and a head full of ideas.'],
    ['me', 'What do they cost?'],
    ['otto', 'Put 10,000 gold into Odds & Ends and I’ll fill it with things you’ve never seen. Any evening. For that, my shop gets its first star.'],
  ],
};

/** Once, the first time something happens. */
export const FIRSTS = {
  gift: [
    ['praline', 'Somebody left a parcel on the counter. People do that when they’re pleased.'],
    ['me', 'What’s in it?'],
    ['praline', 'Gold, or stars, or a very nice ribbon. It’s in the menu, under Sundries.'],
  ],
  sprout: [
    ['pepper', 'It’s out! It’s OUT! Your egg hatched! It has your nose!'],
    ['me', 'It hasn’t got a nose.'],
    ['pepper', 'Neither have you, from down there. It’s in the menu, under Pips.'],
  ],
  short: [
    ['praline', 'The till is below zero. Don’t make that face, dear. It happens to every shop.'],
    ['me', 'How will I buy cream?'],
    ['praline', 'You won’t, for a day or two. If you run out of something, it’s still delivered. Sell well and it’ll be over by the weekend.'],
  ],
  tired: [
    ['praline', 'Three days in a row, and not a heart left. Sit down a minute, dear.'],
    ['me', 'They all want something at once.'],
    ['praline', 'So have it ready. Fill all three trays while it’s quiet, and when there’s a queue, serve whoever has the shortest bar.'],
    ['praline', 'Otto can help. With his Slow and Steady mixer the blocks stay up longer, and on a cushioned bench people wait longer. And a ribbon gives you back a heart.'],
  ],
  jar: [
    ['bram', 'Your star jar’s full to the lid. It won’t take another one.'],
    ['me', 'What do I do with a thousand stars?'],
    ['bram', 'Take them up to Fern. She’ll make a mould from your own drawing for some of them, or teach you one of hers without the test.'],
  ],
  rack: [
    ['fern', 'That was the last one. You know every mould I’ve got.'],
    ['me', 'So what do I do now?'],
    ['fern', 'You draw. From here on, what a new drawing sells for goes up with your level. Every few levels, you can beat your old one.'],
  ],
  bloom: [
    ['praline', 'The whole lane in bloom. In fifty-one years I never managed that.'],
    ['me', 'So is that it? Am I finished?'],
    ['praline', 'Finished? The kettle’s still warm, dear, and there’s a queue outside.'],
  ],
};

/**
 * Who has something to say on this morning, and on this evening: first the story, then what belongs to the date, and else
 * the neighbours in turn. Nothing when it is quiet.
 */
export const morningWords = day => MORNINGS[day] ?? (day < 19 ? null : DATES[stamp(day)] ?? (day < 24 || day % 3 ? null : CHATS[(day - 24) / 3 % CHATS.length]));
export const eveningWords = day => EVENINGS[day] ?? (day < 14 ? null : DATED_NIGHTS[stamp(day)] ?? ((day - 14) % 4 ? null : NIGHTS[(day - 14) / 4 % NIGHTS.length]));

/** The first time you walk into a shop. */
export const WELCOMES = {
  sundries: [
    ['otto', 'Welcome, welcome. Nothing in here is new, but all of it works. Mostly.'],
    ['me', 'What should I buy first?'],
    ['otto', 'The drain. One day you’ll have a whole kettle of the wrong thing, and you’ll think of me.'],
  ],
  pantry: [
    ['crumb', 'Everything’s fresh, everything’s labelled, and nothing’s free.'],
    ['me', 'How much does a day take?'],
    ['crumb', 'One sugar for every chocolate, and rather more cream and cocoa than you’d think. The basket on the first shelf is all you need for today.'],
  ],
  bazaar: [
    ['brine', 'Captain Brine. The boat’s the Salty Biscuit. The stall’s whatever fell out of it.'],
    ['me', 'Does it change?'],
    ['brine', 'Every other day. And when you’ve closed, bring me what you couldn’t sell. A quarter of the price, no questions.'],
  ],
  clock: [
    ['tock', 'Ninety stairs, and you came anyway. Sit. Breathe.'],
    ['me', 'How does it work?'],
    ['tock', 'In the evening I sell tickets into the past. You play a day again, and what happened in it is undone. Today’s costs 5,000 gold. For longer trips, somebody would have to invest in my clock.'],
  ],
  nursery: [
    ['pepper', 'Careful where you step! Every pip has a level. It only works for a shop of that level, or a higher one.'],
    ['me', 'And speed and care?'],
    ['pepper', 'Speed is how fast they cook. With more Care, their chocolates sell for more. And in the evening, two of them can lay you an egg with a new one in it. The higher their Pairing, the better the egg.'],
  ],
  atelier: [
    ['fern', 'A new mould costs gold, and learning it costs a steady hand.'],
    ['me', 'And if my hand isn’t steady?'],
    ['fern', 'Then it costs stars. Come back one evening and draw one of your own. I’ll cut it for a hundred of them.'],
  ],
  dairy: [
    ['nana', 'Sit down, dear. I sell cream by the hundred. It’s too much for one day, unless you have somewhere cold.'],
    ['me', 'I’ll think about it.'],
    ['nana', 'Think sitting down.'],
  ],
  glasshouse: [
    ['bram', 'Mind the door, it lets the warm out. Cocoa, by the hundred.'],
    ['me', 'Does it spoil?'],
    ['bram', 'Cocoa? Never. Buy it like firewood.'],
  ],
};
