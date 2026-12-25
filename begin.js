// What both games do before their first page.

import { pipDefs } from './village/pips.js';
import { coatings } from './village/sprites.js';
import { wake } from './audio.js';

/** `paintings` are the painted sheets, in the order this game first needs them. */
export function begin(paintings) {
  // The painted chocolates are recoloured to white, dark and golden through these filters, and the pips to their hues.
  document.body.insertAdjacentHTML('afterbegin', coatings + pipDefs);
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, wake, true);
  // A phone slides the page up to show a text box above its keyboard, and does not always slide it back.
  addEventListener('focusout', e => { if (e.target instanceof HTMLInputElement) setTimeout(() => scrollTo(0, 0), 60); });
  // Once the title page is up, the rest are fetched one after another, so that no later screen waits for its pictures.
  const fetched = [];
  const next = () => {
    const name = paintings[fetched.length];
    if (!name) return;
    const picture = new Image();
    picture.onload = picture.onerror = next;
    fetched.push(picture);
    picture.src = new URL(`./village/${name}.webp`, import.meta.url).href;
  };
  if (document.readyState === 'complete') setTimeout(next, 400); else addEventListener('load', () => setTimeout(next, 400), { once: true });
}
