// Closing time in the endless game: one card over the closed shop, as in the original. The rank on top, then the day's
// gold, stars, gifts and level, then what you own. The small print underneath is this game's own.

import * as C from '../career.js';
import { TYPES } from '../engine.js';
import { DESIGNS, UPGRADES, MIXERS } from '../data.js';
import { icon } from '../art.js';
import { sheet, stage, view, whenFit, num, calm, esc } from '../stage.js';
import { sound } from '../audio.js';
import { rewards } from '../cards.js';
import { chef } from './talk.js';

const and = list => list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0];
/** What the levels just reached put within reach. */
const news = (s, r) => r.levels.flatMap(l => [
  ...(s.day >= 11 ? DESIGNS.filter(d => d.level === l && !(d.id in s.designs)).map(d => `the ${d.name} mould`) : []),
  ...UPGRADES.flatMap(u => u.steps.filter((step, i) => step.level === l && i >= C.step(s, u.id) && C.gearDay(step) <= s.day + 1 && C.stage(s, 'sundries') >= (step.stage ?? 0)).map(step => `the ${step.name.toLowerCase()}`)),
  ...MIXERS.filter(m => m.level === l && l > 1 && C.stage(s, 'sundries') >= m.stage).map(m => `the ${m.name} mixer`),
]);

export async function dayEnd(s, r) {
  const st = r.stats, left = TYPES.reduce((n, t) => n + s.leftovers[t].length, 0) + st.wasted, within = news(s, r);
  const print = [
    r.closedBy === 'hearts' && '<b>Closed early: no hearts left.</b>',
    `${st.cool} cool, ${st.good} good, ${st.bad} bad. ${st.sold} sold${st.soldGolden ? `, ${st.soldGolden} golden` : ''}, ${left} left over.`,
    st.lostCoins && `${num(st.lostCoins)} gold disappeared because nobody picked it up.`,
    r.bill && `Deliveries cost ${num(r.bill)}, because you ran out.`,
    C.rentDue(s) && `Rent tonight: ${num(C.rentNow(s))}.`,
  ].filter(Boolean).join(' ');
  const row = (name, body, cls = '') => `<li${cls ? ` class="${cls}"` : ''}><b>${name}</b>${body}</li>`;
  const answer = sheet({
    cls: `dayend rank${r.rank}`, label: 'Closing time', close: false,
    draw: () => `<span class="stamp" role="img" aria-label="Rank ${r.rank}">${icon('medal')}<b>${r.rank}</b></span>
<ul>${row('Gold', `<span class="won">0</span><em>${r.percent}%</em>`)}${row('Stars', `<span>${st.stars}</span>`)}${row('Gifts', `<span>${st.gifts}</span>`)}${row('Level', `<div class="meter"><i></i></div><em class="lv">${r.from.level}</em>`)}
${row('My gold', `<span>${num(s.gold).replace('-', '−')}</span>`, 'mine')}${row('My stars', `<span>${num(s.stars)}</span>`, 'mine')}</ul>
<p class="print">${print}</p><p class="print within" hidden>${icon('key')}<span>You can buy this now: ${esc(and(within) ?? '')}.</span></p>
<p class="print quest${s.questDone ? ' done' : ''}">${icon(s.questDone ? 'check' : 'close')}<span>${esc(C.questText(s.quest))}</span>${s.questDone ? rewards(s.quest) : ''}</p>
<button class="btn" data-do="close:on">OK</button>${chef('SA'.includes(r.rank) ? 'glad' : '')}`,
  });
  stage.querySelector('.shutter')?.remove();                  // the shop itself shows behind the card
  const card = stage.querySelector('.sheet.dayend'), size = () => { card.style.zoom = 1; card.style.zoom = Math.min(1, (view.h - (view.tall ? 190 : 62)) / card.offsetHeight); };
  const stop = whenFit(card, size);
  reveal(card, r, within.length, size);
  await answer;
  stop();
}

/** The gold counts up, the rank comes down on it, and the level climbs. */
async function reveal(card, r, within, size) {
  const wait = ms => new Promise(f => setTimeout(f, calm() ? 0 : ms)), $ = q => card.querySelector(q), won = $('.won'), climb = $('.meter i'), lv = $('.lv');
  const at = (level, exp) => { climb.style.transform = `scaleX(${exp / C.need(level)})`; };
  climb.style.transition = 'none';
  at(r.from.level, r.from.exp);
  $('.btn').focus({ preventScroll: true });
  await wait(250);
  for (let i = 1, n = calm() ? 1 : 22; i <= n; i++) { won.textContent = num(r.sales * i / n); if (i % 3 === 0) sound('tick'); await wait(28); }
  await wait(120);
  if (!card.isConnected) return;
  $('.stamp').classList.add('down');
  sound('stamp');
  await wait(450);
  climb.style.transition = '';
  for (let level = r.from.level; level < r.to.level; level++) {
    at(level, C.need(level));
    await wait(520);
    if (!card.isConnected) return;
    sound('level');
    lv.textContent = level + 1;
    lv.classList.remove('up'); void lv.offsetWidth; lv.classList.add('up');
    climb.style.transition = 'none'; at(level + 1, 0); void climb.offsetWidth; climb.style.transition = '';
  }
  at(r.to.level, r.to.exp);
  $('.within').hidden = !within;
  size();
}
