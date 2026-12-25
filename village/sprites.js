// Sprite bounds in source pixels, [left, top, right, bottom]. The hand-painted
// objects vary slightly in size and spacing, even on the same sheet.
function sheet(file, width, height, frames) {
  const href = new URL(file, import.meta.url).href;
  return (key, size, padding = 0) => {
    const [x, y, right, bottom] = frames[key];
    const w = right - x, h = bottom - y;
    const scale = (size - padding * 2) / Math.max(w, h);
    const left = (size - w * scale) / 2, top = (size - h * scale) / 2;
    // Clip in the original image coordinates before fitting the item into its slot.
    return `<g transform="translate(${left} ${top}) scale(${scale}) translate(${-x} ${-y})"><image href="${href}" width="${width}" height="${height}" style="clip-path:inset(${y}px ${width-right}px ${height-bottom}px ${x}px) fill-box"/></g>`;
  };
}

const fittings = sheet('fittings.webp', 1402, 1122, {
  drain: [24, 36, 272, 285], pocket: [290, 13, 541, 295], till: [560, 14, 845, 289],
  dome: [852, 16, 1121, 290], press: [1158, 28, 1356, 290],
  bench: [5, 322, 286, 556], counter: [288, 315, 585, 551], icebox: [602, 294, 810, 559],
  kettle: [830, 296, 1122, 552], bell: [1124, 313, 1382, 549],
  twin: [1, 582, 298, 817], sign: [299, 569, 554, 815], duo: [556, 599, 840, 797],
  motor: [843, 568, 1106, 815], dome2: [1107, 569, 1401, 826],
  press2: [9, 847, 281, 1106], bench2: [288, 843, 560, 1113], counter2: [562, 815, 813, 1113],
  icebox2: [826, 842, 1105, 1111], kettle2: [1106, 830, 1400, 1110],
});

const items = {
  cream: [68, 17, 254, 316], cocoa: [332, 39, 600, 316], sugar: [639, 55, 917, 311], seed: [970, 28, 1207, 314],
  watch: [27, 323, 282, 632], mints: [323, 360, 617, 628], ribbon: [624, 340, 939, 631], hat: [960, 321, 1232, 636],
  gift: [6, 633, 313, 936], coin: [325, 642, 608, 932], star: [628, 641, 923, 925], heart: [937, 658, 1246, 930],
  paper: [9, 945, 305, 1239], book: [310, 962, 628, 1228], ledger: [641, 943, 921, 1234], options: [957, 936, 1220, 1232],
};
const treasures = sheet('treasures.webp', 1254, 1254, items);

const controls = {
  close: [18, 25, 305, 311], pause: [341, 23, 601, 309], check: [621, 28, 949, 311], play: [970, 22, 1228, 311],
  sound: [8, 347, 310, 610], mute: [323, 343, 615, 616], music: [622, 339, 915, 619], help: [971, 320, 1226, 633],
  lock: [23, 635, 290, 931], back: [309, 660, 622, 922], drain: [635, 641, 921, 931], crowd: [922, 665, 1254, 915],
  sun: [0, 938, 312, 1254], moon: [312, 951, 610, 1244], eraser: [620, 961, 931, 1246], pencil: [950, 931, 1249, 1246],
};
const controlArt = sheet('controls.webp', 1254, 1254, controls);

const actions = {
  home: [11, 9, 305, 307], map: [313, 33, 622, 294], bookmark: [680, 22, 891, 300], leave: [957, 22, 1227, 307],
  deed: [21, 337, 295, 620], key: [362, 324, 560, 623], basket: [622, 328, 940, 620], flower: [973, 325, 1221, 623],
  sleep: [8, 641, 307, 944], trophy: [314, 644, 625, 938], medal: [648, 630, 915, 944], rosette: [943, 630, 1244, 935],
  mirror: [1, 974, 311, 1224], trash: [337, 970, 599, 1236], tastes: [613, 997, 930, 1185], palette: [931, 950, 1250, 1238],
};
const actionArt = sheet('actions.webp', 1254, 1254, actions);

const mixes = sheet('mixes.webp', 1254, 1254, {
  cream: [29, 21, 402, 407], caramel: [433, 21, 815, 406], cocoa: [845, 17, 1225, 408],
  creamTile: [32, 426, 396, 795], caramelTile: [442, 425, 814, 796], cocoaTile: [847, 424, 1224, 798],
  strawberry: [45, 806, 374, 1248], hazelnut: [453, 805, 793, 1248], pistachio: [867, 805, 1202, 1248],
});

const bonbons = sheet('bonbons.webp', 1448, 1086, {
  button: [25, 33, 349, 362], star: [374, 18, 714, 357], tile: [751, 38, 1057, 354], leaf: [1115, 19, 1412, 366],
  shell: [1, 385, 366, 709], heart: [374, 396, 711, 712], pod: [744, 369, 1046, 717], crown: [1079, 383, 1447, 700],
  bow: [0, 752, 365, 1068], rose: [367, 727, 716, 1074], castle: [731, 737, 1076, 1064], swan: [1088, 720, 1447, 1075],
});

// The six dearest moulds, which only Copper Kettle has.
const dearest = {
  anchor: [8, 8, 338, 344], butterfly: [352, 8, 688, 326], teapot: [702, 8, 1042, 310],
  balloon: [8, 358, 258, 692], ship: [272, 358, 608, 687], tortoise: [622, 358, 959, 660],
};
const moulds = sheet('moulds.webp', 1050, 700, dearest);

// The four grades of egg, for the endless game only. Classic has the sprouting seed above.
const eggs = sheet('eggs.webp', 1039, 311, {
  tired: [8, 8, 249, 303], plain: [263, 8, 504, 303], fine: [518, 8, 759, 303], golden: [773, 8, 1031, 303],
});
export const shell = grade => eggs(grade, 24);

export const fitting = (id, step) => fittings(step ? id + '2' : id, 40);
export const ingredient = (kind, round) => mixes(round ? kind : kind + 'Tile', 60, 1);
// Reuse the same raised details for every recipe. Each ramp maps the mould's
// shadows, midtones and highlights to the corresponding chocolate colours.
const ramps = {
  white: ['#723810', '#bc8547', '#e8bd80', '#ffe5b1', '#ffefcc', '#fff5da', '#fffcf4', '#ffffff', '#fff0ce'],
  dark: ['#110809', '#210c0d', '#321314', '#461f1c', '#59291e', '#743d2e', '#9c5f4a', '#cc9271', '#ffebca'],
  golden: ['#883203', '#ae4904', '#df7705', '#fcaf11', '#ffcf29', '#ffde4b', '#ffeb80', '#fff5b7', '#fffde5'],
};
const colours = Object.entries(ramps).map(([type, ramp]) => {
  const channels = ['R', 'G', 'B'].map((ch, i) => {
    const values = ramp.map(c => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16) / 255).join(' ');
    return `<feFunc${ch} type="table" tableValues="${values}"/>`;
  });
  return `<filter id="coating-${type}" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="0" y="0" width="40" height="40">
    <feColorMatrix values=".7 .25 .05 0 0  .7 .25 .05 0 0  .7 .25 .05 0 0  0 0 0 1 0"/>
    <feComponentTransfer>${channels.join('')}</feComponentTransfer>
  </filter>`;
}).join('');
export const coatings = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${colours}</defs></svg>`;
export const sweet = (design, type) => {
  const tint = Object.hasOwn(ramps, type) ? ` filter="url(#coating-${type})"` : '';
  const art = Object.hasOwn(dearest, design) ? moulds : bonbons;
  return `<g transform="translate(0 1)"${tint}>${art(design, 40, 1)}</g>`;
};
export const item = name => {
  if (Object.hasOwn(controls, name)) return controlArt(name, 24);
  if (Object.hasOwn(actions, name)) return actionArt(name, 24);
  if (Object.hasOwn(items, name)) return treasures(name, 24);
  if (['strawberry', 'hazelnut', 'pistachio'].includes(name)) return mixes(name, 24);
  return '';
};
