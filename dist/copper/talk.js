// Everything that speaks to the player in the endless game: conversations, the letter, the card at the start of a
// day, and small notes with an answer or two.

import { TYPE_NAME } from '../data.js';
import { person, icon } from '../art.js';
import { h, stage, show, sheet, esc, calm } from '../stage.js';
import { sound } from '../audio.js';
import { dateOf } from './calendar.js';

/** The player: all of her, or with 'mug' only the face. */
export const chef = (cls = '') => `<span class="chef ${cls}" aria-hidden="true"></span>`;
export const mug = who => who === 'me' ? chef('mug') : person(who);

/** Puts something over the lane that the player taps through. `tap` returns true when it is over. */
function over(node, tap) {
  return new Promise(resolve => {
    const before = document.activeElement;
    const done = () => {
      removeEventListener('keydown', key, true);
      node.classList.add('out');
      setTimeout(() => node.remove(), calm() ? 0 : 200);
      before?.focus?.({ preventScroll: true });
      resolve();
    };
    const key = e => {
      if ([...stage.querySelectorAll('.veil:not(.out)')].at(-1) !== node) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); }
      else if (['Enter', ' ', 'ArrowRight'].includes(e.key) && !e.target.closest?.('button')) { e.preventDefault(); if (tap()) done(); }
    };
    node.addEventListener('click', e => { sound('tap'); if (e.target.closest('.hush') || tap()) done(); });
    addEventListener('keydown', key, true);
    stage.append(node);
    node.focus({ preventScroll: true });
  });
}

/** A conversation. The player stands on the right. Whoever is speaking stands in the light. */
export function talk(lines, name = '') {
  if (!lines?.length) return Promise.resolve();
  const node = h(`<div class="veil talk" role="dialog" aria-modal="true" aria-label="Conversation" tabindex="-1">
<div class="voice them"></div><div class="voice you">${chef()}</div>
<div class="speech"><p aria-live="polite"></p></div><button class="btn plain small hush">Skip</button></div>`);
  const them = node.querySelector('.them'), text = node.querySelector('.speech p');
  let i = -1, shown = null;
  const next = () => {
    if (++i >= lines.length) return true;
    const [who, say] = lines[i], other = who === 'me' ? lines.slice(i).find(l => l[0] !== 'me')?.[0] ?? shown : who;
    if (other && other !== shown) { shown = other; them.innerHTML = person(other); }
    node.classList.toggle('mine', who === 'me');
    text.textContent = say.replaceAll('{name}', name);
    if (!calm()) node.querySelector('.speech').animate([{ transform: 'scale(.96)', opacity: 0.4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 170 });
    return false;
  };
  const heard = over(node, next);
  next();                                                  // only now is the bubble on the page and can fade in
  return heard;
}

/** A sheet of parchment that writes itself. The first tap finishes the writing. */
export function letter(text, name = '') {
  const words = text.replaceAll('{name}', name);
  const node = h(`<div class="veil talk" role="dialog" aria-modal="true" aria-label="Letter" tabindex="-1"><article class="parchment"><p>${[...words].map(c => c === '\n' ? '<br>' : `<i>${esc(c)}</i>`).join('')}</p></article></div>`);
  const marks = [...node.querySelectorAll('i')];
  let n = calm() ? marks.length : 0;
  const write = to => { for (; n < to && n < marks.length; n++) marks[n].className = 'inked'; };
  marks.slice(0, n).forEach(m => { m.className = 'inked'; });
  const pen = setInterval(() => { write(n + 2); if (n >= marks.length || !node.isConnected && n > 20) clearInterval(pen); }, 45);
  return over(node, () => { if (n >= marks.length) return true; clearInterval(pen); write(marks.length); return false; });
}

/** The black card between two days. It leaves by itself. */
export function dayCard(s) {
  const { date, name, year } = dateOf(s.day), news = s.news;
  const node = h(`<section class="screen daycard" tabindex="-1"><div>${icon('sun')}<h1>${date} ${name}</h1><p class="year">Year ${year} · ${s.day} day${s.day === 1 ? '' : 's'} in business</p>
<p class="word"><b>${icon('paper')}${esc(news.head)}</b>${news.text ? ` ${esc(news.text)}` : ''}</p>
${s.day >= 15 ? `<p class="fancy"><span>${person('sel')}</span>Monsieur Sel fancies ${TYPE_NAME[s.critic].toLowerCase()} today.</p>` : ''}</div></section>`);
  sound('paper');
  return new Promise(resolve => {
    const go = () => { clearTimeout(clock); removeEventListener('keydown', key); resolve(); };
    const key = e => { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); go(); } };
    const clock = setTimeout(go, news.text ? 5200 : 3400);
    node.addEventListener('click', go);
    addEventListener('keydown', key);
    show(node);
  });
}

/** A small card. Resolves to the chosen answer: 'yes' unless `answers` says otherwise, or undefined. */
export const note = ({ text, who, pic, answers = [['yes', 'OK']], cls = '' }) => sheet({
  cls: `note ${cls}`, label: 'Note',
  draw: () => `${who ? `<span class="stamped">${mug(who)}</span>` : ''}${pic ? `<span class="prizepic">${pic}</span>` : ''}<p>${text}</p>
<div class="pair">${answers.map(([key, word, plain]) => `<button class="btn${plain ? ' plain' : ''}" data-do="close:${key}">${word}</button>`).join('')}</div>`,
});
export const tell = (text, more) => note({ text, ...more });
export const sure = async (text, more) => await note({ text, answers: [['yes', 'Yes'], ['no', 'No', true]], ...more }) === 'yes';

/** Asks for a name: the one on the sign, or that of a chocolate. */
export async function signName(now, { label = 'The name on the sign', who = 'me', max = 12 } = {}) {
  let name = now;
  const answer = sheet({
    cls: 'note', label, close: false,
    draw: () => `<span class="stamped">${mug(who)}</span><label for="sign-name">${label}</label><input id="sign-name" maxlength="${max}" value="${esc(now)}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done">
<div class="pair"><button class="btn" data-do="done">OK</button></div>`,
    acts: { done: (_, { done }) => { done(); return 'stay'; } },
  });
  const field = stage.querySelector('#sign-name');
  field.addEventListener('input', () => { name = field.value.trim() || now; });
  field.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); field.closest('.sheet').querySelector('[data-do]').click(); } });
  await answer;
  return name;
}
