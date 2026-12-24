const shops = ['glasshouse', 'clock', 'dairy', 'atelier', 'nursery', 'pantry', 'shop', 'sundries'];
export function house(id) {
  const i = shops.indexOf(id);
  if (i < 0) return `<span class="house port ${id}" aria-hidden="true"></span>`;
  return `<span class="house" aria-hidden="true" style="background-position:${i % 4 * 100 / 3}% ${i < 4 ? 0 : 100}%"></span>`;
}

// Classic's map: horizontal centre, baseline and scale within the area between the bars.
export const SPOTS = {
  tall: {
    glasshouse: [.17, .241, .95], clock: [.49, .207, .97], dairy: [.81, .249, .94],
    atelier: [.17, .47, 1], nursery: [.815, .463, .96],
    pantry: [.17, .716, 1.08], sundries: [.815, .694, .98],
    shop: [.453, .911, 1.32], quay: [.81, .921, .97],
  },
  wide: {
    glasshouse: [.103, .402, 1.04], clock: [.313, .36, 1.05], dairy: [.65, .37, 1.06], atelier: [.867, .397, 1.06],
    nursery: [.11, .867, 1.12], pantry: [.293, .876, 1.13], shop: [.49, .909, 1.43],
    sundries: [.68, .87, 1.1], quay: [.877, .897, 1.06],
  },
};
