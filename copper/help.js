// How the endless game is played: on the title page, and in the menu under System.

import { ITEMS, TYPE_NAME, RENT, RENT_STEP } from '../data.js';
import { TYPES } from '../engine.js';
import { pip, choc, icon, block } from '../art.js';
import { sheet, num } from '../stage.js';
import { closer } from '../cards.js';

const MIXES = { white: [['cream', 12], ['cocoa', 1], ['caramel', 2]], milk: [['cream', 3], ['cocoa', 4], ['caramel', 1]], dark: [['cream', 2], ['cocoa', 6], ['caramel', 1]] };
const golden = type => `<li>${choc('star', type, { gold: true })}<small>${TYPE_NAME[type]}</small><span>${MIXES[type].map(([k, n]) => `<b>${n}</b>${block(k)}`).join('')}</span></li>`;

export function help(s) {
  const from = day => !s || s.day >= day;                     // nothing is explained before it can happen
  const keys = matchMedia('(hover: hover) and (pointer: fine)').matches;
  return sheet({
    label: 'How to play',
    draw: () => `${closer}<h2>How to play</h2><div class="rows prose">
<h3>Mixing</h3><p>Tap the blocks that pop up. They go into the kettle, the glass jar beside the board. Cream makes the mix whiter, cocoa makes it darker, and caramel is half of each. The label says what the mix would make right now.</p>
<ul class="mixes">${TYPES.map((t, i) => `<li>${choc('button', t)}<b>${TYPE_NAME[t]}</b><span>${['under 34% cocoa', '34 to 68% cocoa', '68% cocoa and up'][i]}</span></li>`).join('')}</ul>
<p>The bar under the kettle shows the same: white on the left, milk in the middle, dark on the right. The red marker is your mix.</p>
${from(3) ? `<h3>Golden mixes</h3><p>A few exact mixes are golden. When you hit one, the kettle turns gold. Feed your pips before you tap another block, because one more usually spoils it. Golden chocolates sell for double, and every customer takes them. From an empty kettle, these get you there:</p><ul class="golds">${TYPES.map(golden).join('')}</ul>` : ''}
<h3>Pips</h3><p class="withbust"><span class="bust">${pip('honey')}</span>A pip takes 3 blocks out of the kettle and makes 1 chocolate. That takes about nine seconds at first, so keep all three busy.</p>
<p>The higher its Speed, the faster it works. The higher its Care, the more its chocolates sell for. Pairing is for hatching new pips: the higher it is, the better the egg. A pip only works for a shop of its own level or higher.</p>
<h3>Customers</h3><p>Tap a chocolate and it goes to the highlighted customer. Tap another customer to serve them first. An order for two takes two chocolates. Serve while the bar is above 70% for a Cool rating and 20% more gold. Then tap the coins within 6½ seconds, or they disappear.</p>
<p>You lose a heart when somebody waits too long, or gets a type they don’t like. You get one back every night. If you lose all three, the shop closes early and you can’t go out that evening, but the next morning you have all three again.</p>
${from(4) ? '<h3>Stars</h3><p>There are two kinds. The ones you catch on the board are yours to spend at the Atelier. To catch one, tap a block on the same spot. The other kind belongs to the shops on the lane: each can have five. You get those by investing gold in the shop in the evening. Every star makes the shop 5% cheaper, and most of them unlock something.</p>' : ''}
${from(3) ? `<h3>Items</h3><p>Some customers leave one behind, and from 17 January Otto sells them at Odds &amp; Ends. Tap an item while the shop is open to use it. Each works once.</p><ul class="uses">${Object.entries(ITEMS).map(([id, x]) => `<li>${icon(id)}<span><b>${x.name}</b>${x.text}</span></li>`).join('')}</ul>` : ''}
${from(6) ? '<h3>In the evening</h3><p>After closing you can sell leftovers to the Captain, give each neighbour one present, invest in a shop, pair two pips at the Nursery, draw a chocolate at the Atelier, or buy a ticket at the Clock tower to play a day again. Every friendship heart brings more visits, and 4% more gold per order.</p>' : ''}
<h3>The rent</h3><p>You pay it on the last evening of every month: ${num(RENT)} gold for January, and ${num(RENT_STEP)} more each month. It’s never more than a third of what you sold that month. If you don’t have enough, your gold goes below zero, and you can’t buy anything until you have earned it back.</p>
${keys ? '<h3>Keys</h3><ul class="keylist"><li><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd> <kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> <kbd>Z</kbd><kbd>X</kbd><kbd>C</kbd> blocks, as they lie on the keyboard</li><li><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> feed a pip</li><li><kbd>U</kbd><kbd>I</kbd><kbd>O</kbd> customers and coins</li><li><kbd>J</kbd><kbd>K</kbd><kbd>L</kbd> white, milk, dark. With <kbd>Shift</kbd>: a golden one</li><li><kbd>4</kbd><kbd>5</kbd><kbd>6</kbd> items, <kbd>R</kbd> drain, <kbd>T</kbd> other kettle, <kbd>Esc</kbd> pause</li></ul>' : ''}</div>`,
  });
}
