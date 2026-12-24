// The places of the lane. Their pictures are painted sheets in village/ (see ART.md); this file says which
// square of a sheet each place is and where it stands on the map. The map, the street outside the shop and
// the title page are whole paintings, set as backgrounds in the stylesheets.

/** The eight houses of houses.webp, four to a row. The boat and the market stall share port.webp. */
const SHEET = ['glasshouse', 'clock', 'dairy', 'atelier', 'nursery', 'pantry', 'shop', 'sundries'];
export const HOUSE_IDS = [...SHEET, 'quay', 'bazaar'];

/** A place as a picture. */
export function house(id) {
  const i = SHEET.indexOf(id);
  return i < 0
    ? `<span class="house port ${id}" aria-hidden="true"></span>`
    : `<span class="house" aria-hidden="true" style="background-position:${i % 4 * 100 / 3}% ${i < 4 ? 0 : 100}%"></span>`;
}

/**
 * Classic's map: where each place stands, by the shape of the screen: [centre, foot, size]. Centre and foot are shares of
 * the space between the bar above the map and the buttons below it. `short` is a phone held sideways.
 */
export const SPOTS = {
  tall: {
    glasshouse: [0.17, 0.241, 0.95], clock: [0.49, 0.207, 0.97], dairy: [0.81, 0.249, 0.94],
    atelier: [0.17, 0.47, 1], nursery: [0.815, 0.463, 0.96],
    pantry: [0.17, 0.716, 1.08], sundries: [0.815, 0.694, 0.98],
    shop: [0.453, 0.911, 1.32], quay: [0.81, 0.921, 0.97],
  },
  wide: {
    glasshouse: [0.103, 0.402, 1.04], clock: [0.313, 0.36, 1.05], dairy: [0.65, 0.37, 1.06], atelier: [0.867, 0.397, 1.06],
    nursery: [0.11, 0.867, 1.12], pantry: [0.293, 0.876, 1.13], shop: [0.49, 0.909, 1.43],
    sundries: [0.68, 0.87, 1.1], quay: [0.877, 0.897, 1.06],
  },
  short: {
    glasshouse: [0.09, 0.44, 1], clock: [0.3, 0.41, 1.04], dairy: [0.68, 0.41, 1.02], atelier: [0.9, 0.44, 1],
    nursery: [0.12, 0.8, 1.06], pantry: [0.3, 0.82, 1.08], shop: [0.5, 0.845, 1.4],
    sundries: [0.7, 0.82, 1.06], quay: [0.885, 0.81, 1.02],
  },
};
