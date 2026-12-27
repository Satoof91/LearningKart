// The storybook places behind the board games (instead of the race track): inked SVG, drawn with the map's pen.
//   street: a village street for posting parcels    orchard: apple trees and a crate, for counting
//   room: a playroom with a window and a rug        stage: curtains, lights and a wooden floor
//   railway: a meadow with a viaduct far away       sky: clouds and hot air balloons
//   meadow: just hills and flowers
// A picture is 1600 x 900 and always shows its bottom: a phone sees y 160-900, a tablet x 200-1400. The middle, where
// the children play, is washed pale; the strong colours and big props stand at the sides.
import { INK, rng, P, F, L, O, at, puff, shadow, arched, flower, star, apple, cloud, PAL, PROP } from './mapart.js';

const p = PAL.letter, n1 = v => Math.round(v * 10) / 10;
const defs = `<defs><clipPath id="f"><path d="M0 0H1024V452H0z"/></clipPath>
<radialGradient id="w" cx="800" cy="470" r="800" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 150) scale(1 .68)"><stop offset="0" stop-color="#fffdf4" stop-opacity=".62"/><stop offset=".55" stop-color="#fffdf4" stop-opacity=".42"/><stop offset="1" stop-color="#fffdf4" stop-opacity=".08"/></radialGradient>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58b4f6"/><stop offset=".4" stop-color="#a4e0ff"/><stop offset=".68" stop-color="#fff1d6"/></linearGradient></defs>`;
const svg = (x, w, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} 0 ${w} 900" width="${w}" height="900">${defs}${body}</svg>`;
// layers from back to front: the wide picture (washed pale), what stands at the left and at the right edge of any screen
// (420 wide each), and what hangs in front of all of them
const scene = (back, left = '', right = '', front = '', wash = 1) => [svg(0, 1600, back + (wash ? '<rect width="1600" height="900" fill="url(#w)"/>' : '')), left && svg(0, 420, left), right && svg(1180, 420, right), front && svg(0, 1600, front)];
const sky = () => '<rect width="1600" height="900" fill="url(#s)"/>' + cloud(0, 40, 130, 0.36) + cloud(2, 600, 190, 0.22) + cloud(1, 1180, 90, 0.4) + cloud(0, 880, 20, 0.2);
// a rolling ground: [x, y] points joined softly, with a lighter rim along its edge
const land = (pts, body, rim, w = 7) => { let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [x, y] = pts[i], m = (a + x) / 2; d += `C${m} ${b} ${m} ${y} ${x} ${y}`; } return F(d + 'V910H-20z', body) + L(d, rim, w); };
const far = () => land([[-20, 520], [260, 440], [620, 520], [980, 430], [1330, 510], [1620, 440]], p.hills[0][0], p.hills[0][1]) + land([[-20, 560], [300, 530], [700, 580], [1100, 520], [1620, 570]], p.hills[1][0], p.hills[1][1]);
const tufts = (y0, y1, n, seed) => { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const x = r() * 1600, y = y0 + r() * (y1 - y0), k = i % 3; s += k ? O(x, y, 26 + r() * 40, k === 1 ? p.grass[2] : p.grass[1], 0, 6 + r() * 4) : at(x, y, 1.4, PROP.tuft.f(r, p)); } return s; };
const put = (list, seed = 7) => { const r = rng(seed); return list.map(([name, x, y, s, flip]) => at(x, y, s, PROP[name].f(r, p), flip || 1)).join(''); };
const oak = (x, y, s, k = 0) => at(x, y, s, PROP.oak.f(() => k / 3 + 0.1, p));

// an apple tree: the big map tree with apples in its crown
const appleTree = (x, y, s, k = 0) => at(x, y, s, PROP.big.f(() => k / 3 + 0.1, p) + [[-22, -92], [4, -108], [28, -88], [-34, -62], [-2, -74], [20, -58], [38, -62]].map(([X, Y]) => apple(X, Y, 0.36)).join(''));
const crate = (x, y, s) => at(x, y, s, shadow(44) + [[-26, -34], [-4, -38], [19, -35], [-14, -44], [9, -47]].map(([X, Y], i) => apple(X, Y, 0.72, i === 3 ? ['#8fd14f', '#5fae33'] : undefined)).join('') + P('M-42 -30H42V0H-42z', '#e8ad6c') + F('M28 -28.5H40.5V-1.5H28z', '#c98b62') + L('M-42 -15H42', INK, 2.6) + P('M-42 -32H-32V1H-42zM32 -32H42V1H32z', '#d99a5b', 2.8));

const SCENES = {
  street: () => scene(sky() + far() + land([[-20, 612], [500, 596], [1000, 604], [1620, 590]], p.grass[0], p.grass[1])
      + put([['house', 116, 652, 1.9], ['cottage', 1180, 648, 1.85], ['cottage', 366, 650, 1.8, -1], ['house', 1452, 654, 1.95]], 6) + oak(560, 640, 1.7) + oak(1008, 638, 1.6, 2) + oak(240, 646, 1.25, 1) + oak(1316, 646, 1.35, 1)
      + [0, 1, 2, 3].map(i => at(640 + i * 104, 652, 1.15, PROP.fence.f())).join('')
      + F('M-20 672Q800 656 1620 672V910H-20z', p.grass[2]) + F('M-20 706Q800 690 1620 706V842Q800 826 -20 842z', INK) + F('M-20 711Q800 695 1620 711V832Q800 816 -20 832z', '#f8e6bd') + F('M-20 711Q800 695 1620 711V722Q800 706 -20 722z', '#fff6dc')
      + (() => { const r = rng(21); let s = ''; for (let i = 0; i < 26; i++) { const x = 20 + i * 62 + r() * 20, y = 738 + (i % 3) * 30 + r() * 8 - 14 * Math.sin(Math.PI * x / 1600); s += O(x, y, 20 + r() * 10, '#ecd29a', 0, 6 + r() * 3); } return s; })()
      + F('M-20 846Q800 830 1620 846V910H-20z', p.grass[0]) + L('M-20 847Q800 831 1620 847', p.grass[1], 6),
    put([['lamp', 44, 716, 2.5], ['flowers', 70, 890, 2.1], ['bush', 196, 900, 1.7]], 5), put([['lamp', 1556, 716, 2.5], ['bush', 1530, 896, 2.1], ['flowers', 1424, 894, 1.6]], 5)),
  orchard: () => scene(sky() + far() + land([[-20, 590], [420, 560], [860, 590], [1240, 556], [1620, 580]], '#a5e283', '#c9f2a8')
      + [[420, 592, 0.95, 0], [560, 598, 0.9, 1], [700, 604, 0.92, 0], [840, 606, 0.9, 2], [980, 600, 0.92, 1], [1120, 594, 0.95, 0], [1260, 590, 0.95, 1]].map(a => appleTree(...a)).join('')
      + land([[-20, 650], [400, 626], [800, 640], [1200, 622], [1620, 646]], p.grass[0], p.grass[1]) + tufts(690, 880, 26, 9),
    appleTree(120, 742, 2.9) + put([['flowers', 60, 880, 1.9], ['flowers', 262, 850, 1.4]], 5), appleTree(1486, 738, 2.9, 1) + crate(1376, 846, 1.9) + put([['bush', 1560, 896, 1.9]], 5)),
  meadow: () => scene(sky() + far() + land([[-20, 610], [420, 570], [900, 604], [1300, 566], [1620, 596]], p.grass[0], p.grass[1]) + oak(420, 612, 1.2) + oak(1190, 606, 1.25, 1) + put([['mill', 270, 622, 1.35], ['house', 1360, 616, 1.3]]) + tufts(650, 880, 30, 17),
    oak(70, 700, 2.4, 2) + put([['flowers', 190, 868, 1.9], ['bush', 40, 900, 2]], 5), oak(1540, 690, 2.5) + put([['shrooms', 1500, 874, 1.9], ['flowers', 1400, 892, 1.7]], 5)),
  // no rails here: they must fit under the train, see RAILS
  railway: () => scene(sky() + land([[-20, 520], [260, 440], [620, 520], [980, 430], [1330, 510], [1620, 440]], p.hills[0][0], p.hills[0][1])
      + P('M-20 470H1620V500H-20z', '#f3dcc0', 3) + L('M-20 482H1620', '#d6b38e', 3) + Array.from({ length: 13 }, (_, i) => P(`M${i * 130 - 20} 500H${i * 130 + 110}V640H${i * 130 + 90}V566a45 45 0 0 0 -90 0V640H${i * 130 - 20}z`, '#f3dcc0', 3) + F(`M${i * 130 + 97} 502H${i * 130 + 108.500}V640H${i * 130 + 92}V566Q${i * 130 + 92} 530 ${i * 130 + 97} 502z`, '#dcb995')).join('')
      + land([[-20, 580], [300, 560], [700, 590], [1100, 554], [1620, 584]], p.hills[1][0], p.hills[1][1]) + land([[-20, 640], [500, 612], [1000, 630], [1620, 606]], p.grass[0], p.grass[1]) + oak(300, 640, 1.2, 1) + oak(1130, 634, 1.2) + put([['pine', 390, 640, 1.2], ['pine', 1230, 632, 1.3]]) + tufts(670, 880, 28, 31),
    oak(70, 710, 2.3, 2) + put([['flowers', 170, 880, 1.8]], 5), signal(1500, 716, 2) + put([['bush', 1580, 740, 1.8], ['rock', 1470, 890, 1.8], ['flowers', 1370, 878, 1.5]], 5)),
  sky: () => scene('<rect width="1600" height="900" fill="url(#s)"/>' + cloud(1, 560, 250, 0.36) + cloud(0, -90, 230, 0.5) + cloud(1, 1180, 210, 0.5) + cloud(2, 330, 170, 0.24) + cloud(2, 980, 150, 0.26)
      + at(410, 470, 1.15, PROP.hot.f(() => 0.85)) + at(1210, 430, 1, PROP.hot.f(() => 0.05)) + at(800, 330, 0.75, PROP.hot.f(() => 0.45))
      + land([[-20, 740], [260, 680], [620, 740], [980, 670], [1330, 730], [1620, 680]], p.hills[0][0], p.hills[0][1]) + land([[-20, 790], [300, 750], [700, 790], [1100, 744], [1620, 780]], p.hills[1][0], p.hills[1][1]) + land([[-20, 834], [420, 810], [900, 838], [1300, 806], [1620, 830]], p.grass[0], p.grass[1]),
    at(76, 430, 1.9, PROP.hot.f(() => 0.25)) + oak(150, 872, 1.5, 1) + put([['bush', 50, 890, 1.6], ['flowers', 280, 884, 1.3]], 5), at(1530, 470, 2, PROP.hot.f(() => 0.65)) + oak(1450, 866, 1.5) + put([['house', 1330, 872, 1], ['bush', 1570, 890, 1.6]], 5)),
  room: () => { let w = '', b = ''; for (let i = 0; i < 20; i++) w += `<rect x="${i * 80}" width="40" height="640" fill="#ffe9c0"/>`; const r = rng(3);
    for (let i = 0; i < 26; i++) w += star(20 + (i % 13) * 130 + (i > 12 ? 60 : 0), (i > 12 ? 420 : 260) + r() * 30, 11, '#ffd88a', 0);
    for (let i = -11; i <= 11; i++) { const X = t => n1(800 + i * (84 + t * 72)); b += (i % 2 ? F(`M${X(0)} 642H${n1(X(0) + 84)}L${n1(X(1) + 156)} 910H${X(1)}z`, '#f2c287') : '') + L(`M${X(0)} 642L${X(1)} 910`, '#c98b52', 3); const t = ((i * 7 + 77) % 5) / 6 + 0.1; b += L(`M${X(t)} ${n1(642 + t * 268)}h${n1(84 + t * 72)}`, '#c98b52', 3); }
    return scene('<rect width="1600" height="900" fill="#fff3d6"/>' + w + P('M-10 560H1610V640H-10z', '#fffaf0', 4) + Array.from({ length: 9 }, (_, i) => P(`M${i * 190 - 40} 580q0 -6 6 -6h138q6 0 6 6v40q0 6 -6 6h-138q-6 0 -6 -6z`, '#f6e6c8', 2.4)).join('') + P('M-10 640H1610V910H-10z', '#eab676', 4) + b
      + O(800, 800, 560, INK, 0, 92) + O(800, 797, 553, '#8a5cf6', 0, 86) + O(800, 796, 500, '#cdb8ff', 0, 74) + O(800, 796, 440, '#e9dfff', 0, 62),
    // the window with the hills outside, and the toy shelf
    P('M70 236H330V486H70z', '#ffffff', 5) + `<svg x="84" y="250" width="232" height="222" viewBox="84 250 232 222">${F('M84 250H316V472H84z', '#8fd8ff') + cloud(0, 120, 270, 0.13).replace(' clip-path="url(#f)"', '') + F('M84 420Q160 380 230 410T316 400V472H84z', '#8adba0') + F('M84 440Q190 410 316 442V472H84z', '#86d862') + at(270, 452, 0.62, PROP.oak.f(() => 0.1, p))}</svg>` + L('M200 238V484M72 356H328', INK, 11) + L('M200 240V482M74 356H326', '#fff', 5) + P('M54 484H346V506H54z', '#e8ad6c', 4)
      + P('M40 214H360V232H40z', '#c98b62', 4) + P('M52 232H128Q120 330 60 402Q44 330 52 232z', '#ff5c7a', 4) + F('M104 234H125Q117 324 63 394Q104 320 104 234z', '#d93a62') + P('M348 232H272Q280 330 340 402Q356 330 348 232z', '#ff5c7a', 4) + F('M328 234H346Q354 324 341 396Q318 340 328 234z', '#d93a62')
      + '', P('M1262 392H1540V412H1262zM1262 268H1540V288H1262z', '#e8ad6c', 4) + at(1312, 392, 1.9, PROP.ball.f()) + block(1370, 336, 54, '#5db8ff', '#2f8fd6') + block(1432, 336, 54, '#ffd23f', '#e8a51f') + block(1400, 282, 54, '#ff5c7a', '#d93a62') + [[1286, 74, '#8a5cf6'], [1312, 88, '#4cc96a'], [1338, 68, '#ff9a3d']].map(([x, h, c]) => P(`M${x} 268V${268 - h}h24V268z`, c, 3.4) + L(`M${x + 6} ${268 - h + 14}h12`, '#ffffffaa', 4)).join('') + at(1490, 268, 1.7, P('M-14 0L-18 -20H18L14 0z', '#ff9a3d', 2.4) + L('M0 -20V-40', '#3f9a4d', 4) + flower(0, -28, '#ff94bd', 1.5))); },
  stage: () => { let floor = '', fold = ''; for (let i = -9; i <= 9; i++) floor += L(`M${800 + i * 96} 650L${800 + i * 190} 905`, '#a8683a', 3);
    // one curtain: folds of two tones, held back by a gold rope
    const drape = (f) => `<g transform="translate(${f < 0 ? 1600 : 0} 0) scale(${f} 1)">` + P('M-20 60H300Q296 330 206 480Q176 540 214 742Q90 762 -20 742z', '#e8405f', 5) + [30, 104, 178, 246].map((x, i) => F(`M${x} 62h34Q${x + 26 - i * 6} 330 ${x * 0.66 + 26} 480Q${x * 0.6 + 14} 560 ${x * 0.72 + 34} 742h-22Q${x * 0.52 + 4} 560 ${x * 0.6 + 8} 480Q${x + 4 - i * 5} 330 ${x} 62z`, i % 2 ? '#c22b4c' : '#ff7088')).join('') + P('M-20 466Q110 500 206 466L200 500Q110 536 -20 500z', '#ffd23f', 4) + F('M-20 488Q110 522 202 488L200 498Q110 533 -20 498z', '#e8a51f') + '</g>';
    for (let i = 0; i < 9; i++) fold += P(`M${i * 178 - 2} 0V206a89 62 0 0 0 178 0V0z`, i % 2 ? '#ff5c7a' : '#e8405f', 5) + L(`M${i * 178 + 6} 214a82 56 0 0 0 162 0`, '#ffd23f', 9) + F(`M${i * 178 + 118} 0h30V200h-30z`, '#c22b4c', 0.5) + L(`M${i * 178 + 34} 60V196`, '#ffb0bf', 7);
    return scene('<rect width="1600" height="900" fill="#6a4bd0"/>' + Array.from({ length: 9 }, (_, i) => `<rect x="${i * 200}" width="100" height="660" fill="#7a5ade"/>`).join('') + [[430, 620, 250], [1170, 980, 250], [800, 800, 300]].map(([a, x, w]) => F(`M${a - 30} 120H${a + 30}L${x + w} 760H${x - w}z`, '#fff3b0', 0.24)).join('')
      + [[340, 330], [520, 420], [660, 300], [980, 330], [1120, 430], [1270, 310]].map(([x, y]) => star(x, y, 16, '#ffe58a', 0)).join('') + P('M-10 650H1610V910H-10z', '#e2a666', 5) + floor + O(800, 752, 520, '#fff3b0', 0, 74).replace('/>', ' opacity=".55"/>') + F('M-10 652H1610V664H-10z', '#f4c890'),
    drape(1), drape(-1), fold + P('M-10 868H1610V910H-10z', '#a8683a', 5) + Array.from({ length: 12 }, (_, i) => P(`M${i * 140 + 4} 890a30 30 0 0 1 60 0z`, '#57527a', 4) + F(`M${i * 140 + 14} 884a20 20 0 0 1 40 0z`, '#ffe27a')).join(''), 0); }
};
function block(x, y, s, c, d) { return P(`M${x} ${y}h${s}v${s}h${-s}z`, c, 3.4) + F(`M${x + s * 0.76} ${y + 1.7}H${x + s - 1.7}V${y + s - 1.7}H${x + s * 0.76}z`, d) + L(`M${x + 9} ${y + 11}h13`, '#ffffffbb', 4); }
function signal(x, y, s) { return at(x, y, s, shadow(14) + P('M-3.500 0V-92H3.500V0z', '#fff', 2.6) + F('M1 -1.500V-90.500H2.200V-1.500z', '#d8d2e8') + P('M-9 1V-5H9V1z', '#57527a', 2.6) + P('M-2 -88L-34 -98V-87L-2 -77z', '#ff5c7a', 2.6) + F('M-27 -94.600L-22 -93V-84.600L-27 -86.300z', '#fff') + O(4, -82, 6, '#4cc96a', 2.6) + O(0, -96, 4, '#ffd23f', 2.4)); }

// which place each board game is played in
export const PLACE_OF = { mailbox: 'street', add: 'orchard', sub: 'orchard', mul: 'orchard', div: 'orchard', review: 'sky', houses: 'street', baskets: 'orchard', swap: 'room', shapes: 'room', choir: 'stage', madd: 'meadow', train: 'railway' };
// a piece of railway line that repeats sideways, 200 x 46: background: var(--rails) repeat-x left bottom/auto <height>
export const RAILS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 46" width="200" height="46">${F('M0 14H200V46H0z', '#cbb79c') + [8, 40, 74, 104, 138, 170].map((x, i) => O(x + 6, 40 - (i % 2) * 5, 10, i % 2 ? '#b8a287' : '#ddccb4', 0, 5)).join('') + [0, 50, 100, 150].map(x => P(`M${x + 11} 12h28v18h-28z`, '#a86a3c', 3) + F(`M${x + 13} 24h24v4.500h-24z`, '#85502e')).join('') + F('M0 3H200V16H0z', INK) + F('M0 6H200V13H0z', '#c8cbe0') + F('M0 6H200V8.600H0z', '#f2f3fb')}</svg>`;
// a scene as the layers of a CSS background; drawn once, when its game is first opened. H is the height that "cover" gives
// the wide picture, so the side pieces keep its scale on every screen
const made = {}, H = 'max(100vh,56.25vw)';
export const sceneSvg = name => SCENES[name]();
export const SCENE_NAMES = Object.keys(SCENES);
export function paintBg(el, name) {
  if (el.dataset.scene === name) return;
  el.dataset.scene = name;
  el.style.background = made[name] = made[name] || sceneSvg(name).map((s, i) => s && `url("${URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }))}") ${['center', 'left', 'right', 'center'][i]} bottom/auto ${H} no-repeat`).filter(Boolean).reverse().join(',');
}
// any small svg as a CSS url()
export const bgUrl = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
