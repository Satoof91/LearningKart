// The drawn things of the sound games (vgames.js), as inked SVG in the style of the map and the home cards (mapart.js):
// houses, letter blocks, singers, caterpillars, the madd train, baskets and puzzle pieces.
// The scenes behind them are in boardbg.js.
// Letters are real text (never a picture), placed by their ink, so dots, hamza and descenders always stay inside.
import { INK, P, F, L, O, at, puff, rng, PROP } from './mapart.js';
import { FONT } from './text.js';

export const COL = { coral: ['#ff5c7a', '#d93a62'], sky: ['#5db8ff', '#2f8fd6'], grass: ['#7fd35f', '#55b653'], sun: ['#ffd23f', '#f0a81e'], violet: ['#8a5cf6', '#6a3fd0'], orange: ['#ff9a3d', '#e0741c'] };
const CREAM = '#fffaf0', PAPER = '#f3dfc0', DARK = '#2b1b6b', RED = '#e03131';
const svg = (vb, b, cls = '') => `<svg class="va ${cls}" viewBox="${vb}" aria-hidden="true">${b}</svg>`;
const n1 = v => Math.round(v * 10) / 10;

// ---------- letters ----------
// the ink of a text at 100 px, read from its pixels (the browser's own numbers are too tall for marks like the kasra)
let CTX = null; const SEEN = new Map(), CW = 640, CH = 320;
function measure(t) {
  if (!SEEN.has(t)) {
    if (!CTX) { const c = document.createElement('canvas'); c.width = CW; c.height = CH; CTX = c.getContext('2d', { willReadFrequently: true }); }
    const g = CTX; g.clearRect(0, 0, CW, CH); g.font = `800 100px ${FONT}, sans-serif`; g.textAlign = 'left'; g.direction = /^[ -~]+$/.test(t) ? 'ltr' : 'rtl';
    g.fillText(t, 60, 180); const D = g.getImageData(0, 0, CW, CH).data; let x0 = CW, x1 = 0, y0 = CH, y1 = 0;
    for (let y = 0, i = 3; y < CH; y++) for (let x = 0; x < CW; x++, i += 4) if (D[i] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    SEEN.set(t, { w: g.measureText(t).width / 100, l: (60 - x0) / 100, r: (x1 + 1 - 60) / 100, a: (180 - y0) / 100, d: (y1 + 1 - 180) / 100 });
  }
  return SEEN.get(t);
}
// text with its ink centred on (x, y) in a box w x h; max: the largest font size; y0: a shared baseline instead of centring
export function glyph(t, x, y, w, h, { fill = DARK, max = 999, px, base, body } = {}) {
  const m = measure(t); px = px || Math.min(max, w / (m.l + m.r), h / (m.a + m.d));
  const X = x + (m.w - (m.r - m.l)) / 2 * px, Y = base != null ? base : y + (m.a - m.d) / 2 * px;
  return `<text x="${n1(X)}" y="${n1(Y)}" font-size="${n1(px)}" text-anchor="middle" fill="${fill}">${body || t}</text>`;
}
// one size and one baseline for the letters of a word: [font size, baseline] for a box w x h centred on y
export function fitRow(list, w, h, y, max) {
  const M = list.map(measure), a = Math.max(...M.map(m => m.a)), d = Math.max(...M.map(m => m.d)), px = Math.min(max, h / (a + d), ...M.map(m => w / (m.l + m.r)));
  return [px, y + (a - d) / 2 * px];
}

// ---------- shared: the speaker badge, the parcel with a picture, a note ----------
export const SPK = `<span class="vspk">${svg('0 0 48 48', O(24, 26, 21, INK) + O(24, 24, 21, '#ff5c7a', 3) + F('M38 11A19 19 0 0 1 12 38Q36 36 38 11z', '#d93a62') + F('M11 20H17L25 13V35L17 28H11z', '#fff') + L('M30 19a7 7 0 0 1 0 10M34 14.500a13 13 0 0 1 0 19', '#fff', 3.200) + F('M11 14Q15 8 22 7Q17 10 14 16z', '#ffc2ce'))}</span>`;
const BOX = svg('0 0 120 126', P('M8 12Q8 6 14 6H106Q112 6 112 12V112Q112 122 102 122H18Q8 122 8 112z', '#b8743f', 3.6) + P('M8 12Q8 6 14 6H106Q112 6 112 12V106Q112 113 105 113H15Q8 113 8 106z', '#f0bf7a', 3.6)
  + F('M101 8H105.500Q110 8 110 12.500V105Q110 111 104 111H96Q102 60 101 8z', '#dc9f56') + F('M50 7.800H70V17L65 14L60 17L55 14L50 17zM50 111.200H70V102L65 105L60 102L55 105L50 102z', '#c98b4e') + L('M14 22V14Q14 12 16 12H26', '#ffe3b5', 3.4)
  + P('M17 21Q17 18 20 18H100Q103 18 103 21V98Q103 101 100 101H20Q17 101 17 98z', CREAM, 2.8) + F('M18.600 94H101.400V98Q101.400 99.400 100 99.400H20Q18.600 99.400 18.600 98z', PAPER));
export const parcel = (img, extra = '') => `<button class="vparcel enter" data-k="hear"><span class="bx">${BOX}</span><img alt="" src="${img}">${extra}${SPK}</button>`;
// a picture in a little wooden frame (fix the word, the choir's words)
const FRAME = svg('0 0 120 126', L('M42 5L60 -5L78 5', INK, 3) + O(60, -6, 3.4, '#ffd23f', 2.4) + P('M6 14Q6 5 15 5H105Q114 5 114 14V112Q114 122 104 122H16Q6 122 6 112z', '#a8683a', 3.6) + P('M6 14Q6 5 15 5H105Q114 5 114 14V106Q114 114 106 114H14Q6 114 6 106z', '#e8ad6c', 3.6)
  + L('M12 40V16Q12 11 17 11H46', '#ffd9a0', 3.4) + F('M106 7Q112.200 8 112.200 14V106Q112.200 111 107 112.200z', '#c98b4e') + P('M17 18H103V101H17z', '#fffdf6', 2.8) + F('M18.400 94.500H101.600V99.600H18.400z', '#efe3cf'));
export const framed = (img, cls = '') => `<button class="vpic ${cls} enter" data-k="hear"><span class="bx">${FRAME}</span><img alt="" src="${img}">${SPK}</button>`;
const NOTE = c => svg('0 0 30 36', O(9, 29, 6, c, 2.8, 5) + L('M14.600 28V6L25 3V12L14.600 15', INK, 3.4));
export const notes = () => `<span class="nts">${['#ffd23f', '#ff5c7a', '#5db8ff'].map((c, i) => `<b style="--i:${i}">${NOTE(c)}</b>`).join('')}</span>`;

// ---------- vowel houses: the mascot at the open door, the vowel letter over it, windows that light up ----------
const ROOF = [COL.coral, COL.sky, COL.grass, COL.orange, COL.violet];
export function house(i, img, letter) {
  const [c, d] = ROOF[i % 5], tiles = [[24, 82, 4], [40, 64, 3], [54, 46, 2]].map(([x, y, n]) => Array.from({ length: n }, (_, k) => k).map(k => L(`M${x + k * (160 - 2 * x) / n} ${y}q${(160 - 2 * x) / n / 2} 9 ${(160 - 2 * x) / n} 0`, d, 2.6)).join('')).join('');
  const win = x => `<g class="wn">${O(x, 76, 10.500, '#4f6fae', 3)}${O(x, 76, 9, '#ffe27a')}${L(`M${x} 66.500V85.500M${x - 9.500} 76H${x + 9.500}`, INK, 2.2)}</g>`;
  return `<span class="hs">${svg('0 0 160 178', '<ellipse cx="84" cy="170" rx="70" ry="8" fill="#1d3a2a" opacity=".22"/>' + P('M112 40V12H130V56z', '#e8b48c') + P('M108 13H134V4H108z', '#c98b62')
    + `<g class="smk">${O(124, -6, 6, '#fff', 2.4)}${O(133, -16, 8, '#fff', 2.4)}</g>`
    + P('M22 170Q16 128 26 84H134Q144 128 138 170Q80 176 22 170z', '#fff0d8', 3.6) + F('M118 86H132.600Q142 128 136.400 168.600Q128 170 120 170.400Q130 126 118 86z', '#ecd0b8') + L('M30 112h8M27 126h7M124 150h8M28 154h9', '#d9b89c', 2.8)
    + P('M4 94Q8 80 32 60Q58 8 80 6Q102 8 128 60Q152 80 156 94Q120 106 80 103Q40 106 4 94z', c, 3.8) + F('M92 9Q104 16 126 60.600Q150 80 153.600 93.200Q132 100 108 101Q126 60 92 9z', d) + tiles + L('M18 82Q36 66 46 48', '#ffffff88', 4)
    + win(38) + win(122)
    + P('M42 171V126Q42 90 80 90Q118 90 118 126V171Q80 175 42 171z', '#a8683a', 3.4) + `<path class="dr" d="M48 169V127Q48 96 80 96Q112 96 112 127V169Q80 172.500 48 169z" fill="#5a3b6e" stroke="${INK}" stroke-width="2.600"/>`
    + `<path class="lt" d="M48 169V127Q48 96 80 96Q112 96 112 127V169Q80 172.500 48 169z" fill="#ffc94d" stroke="${INK}" stroke-width="2.600"/>`)}<img alt="" src="${img}">${svg('0 0 160 178',
      (letter ? O(80, 57, 27, INK) + `<circle class="md" cx="80" cy="54" r="26" fill="${CREAM}" stroke="${INK}" stroke-width="3.400"/>` + `<circle cx="80" cy="54" r="21.500" fill="none" stroke="${c}" stroke-width="3.600"/>` + glyph(letter, 80, 54, 30, 27)
        : O(80, 52, 17, INK) + O(80, 50, 17, '#fff0d8', 3.2) + `<g class="wn">${O(80, 50, 12.500, '#4f6fae', 2.6)}${O(80, 50, 11.200, '#ffe27a')}${L('M80 38V62M68 50H92', INK, 2.4)}</g>`)
      + at(24, 173, 0.86, PROP.flowers.f(rng(11 + i * 7))) + at(138, 174, 0.8, PROP.flowers.f(rng(29 + i * 13))), 'fr')}</span>`;
}

// ---------- fix the word: toy blocks ----------
const BLK = ([c, d], t, good) => P('M4 16L12 5H66V58L58 70H4z', d, 3.4) + P('M4 16L12 5H66L58 16z', '#fff3d8', 3.4) + P('M4 16H58V70H4z', c, 3.4) + L('M58 16L66 5', INK, 3.4) + P('M10.500 22.500H51.500V63.500H10.500z', good ? '#dcf8cf' : CREAM, 2.6) + F('M11.800 58.500H50.200V62.200H11.800z', good ? '#a9e08f' : PAPER)
  + L('M8 28V20H17', '#ffffff99', 3) + (t ? glyph(t, 31, 41, 32, 29, { px: 42, base: 56 }) : '');
export const block = (t, kind = 'sky') => svg('0 0 70 74', BLK(COL[kind], t));
export const goodBlock = t => svg('0 0 70 74', BLK(COL.grass, t, true));
export const slot = () => svg('0 0 70 74', `<path d="M6 14Q6 10 10 10H60Q64 10 64 14V66Q64 70 60 70H10Q6 70 6 66z" fill="#fff" fill-opacity=".55" stroke="${COL.coral[0]}" stroke-width="4" stroke-dasharray="8 6" stroke-linecap="round"/>` + glyph('?', 35, 40, 30, 34, { fill: '#ff8fa5' }));

// ---------- singing vowels: every singer wears its letter on the belly ----------
const SUIT = [COL.sky, COL.coral, COL.grass, COL.violet, COL.orange, COL.sun];
const HAIR = [c => L('M50 9Q46 -2 38 0M50 9Q52 -4 60 -4M50 9Q50 0 49 -5', INK, 4), ([c, d]) => P('M50 6Q34 -8 33 5Q34 16 50 8Q66 16 67 5Q66 -8 50 6z', '#ffd23f', 2.8) + O(50, 6, 4, '#ff9a3d', 2.4), () => L('M44 9L40 -3M56 9L60 -3', INK, 3) + O(39.500, -5, 4, '#ffd23f', 2.6) + O(60.500, -5, 4, '#ffd23f', 2.6), () => P('M36 11Q38 -6 52 -6Q64 -5 64 8Q50 2 36 11z', '#ff5c7a', 2.8) + O(52, -7, 3.6, '#fff', 2.4)];
const eye = (x, y, k = 1) => `<g class="ey">${O(x, y, 6.6 * k, INK, 0, 8.4 * k)}${O(x, y + 3.2 * k, 4.4 * k, '#7a4a2a', 0, 4 * k)}${O(x - 2 * k, y - 3 * k, 2.6 * k, '#fff', 0, 3 * k)}${O(x + 2.4 * k, y + 3.4 * k, 1.2 * k, '#fff')}</g>`;
export function singer(i, t) {
  const [c, d] = SUIT[i % 6];
  return svg('0 0 100 152', '<ellipse cx="52" cy="146" rx="40" ry="6" fill="#1c1216" opacity=".28"/>' + P('M28 138Q22 148 32 149H46V136zM72 138Q78 148 68 149H54V136z', d, 3)
    + `<g class="bd">` + P('M12 86Q-2 92 1 104Q8 108 16 100zM88 86Q102 92 99 104Q92 108 84 100z', d, 3.2)
    + P('M10 126Q4 70 18 38Q27 9 50 9Q73 9 82 38Q96 70 90 126Q88 142 50 142Q12 142 10 126z', c, 3.6) + F('M66 13.500Q75 20 80.200 38.600Q94 70 88.200 126Q86 139 58 140.200Q86 128 80 76Q78 34 66 13.500z', d) + L('M22 40Q26 24 36 18', '#ffffffaa', 4) + HAIR[i % 4]([c, d])
    + O(27, 50, 5.6, '#ff8fa5', 0, 3.6) + O(73, 50, 5.6, '#ff8fa5', 0, 3.6)
    + eye(35, 38) + eye(65, 38) + `<g class="hp">${L('M27.500 40Q35 30 42.500 40M57.500 40Q65 30 72.500 40', INK, 3.6)}</g>`
    + `<g class="m0">${L('M44 49Q50 55 56 49', INK, 3)}</g><g class="m1">${O(50, 53, 8.500, '#8f1f3f', 2.8, 9.500)}${F('M43.500 57Q50 52 56.500 57Q54 61.600 50 61.600Q46 61.600 43.500 57z', '#ff8fa5')}</g>`
    + P('M17 100Q17 65 50 65Q83 65 83 100Q83 134 50 134Q17 134 17 100z', CREAM, 3) + F('M20.500 112Q28 126 50 126Q72 126 79.500 112Q75 132.400 50 132.400Q25 132.400 20.500 112z', PAPER) + glyph(t, 50, 98, 50, 46, { px: 62, base: 119.500 }) + '</g>');
}
export const bell = v => svg('0 0 76 84', `<path d="M-2 6H78" stroke="${INK}" stroke-width="9"/><path d="M-2 5H78" stroke="#ffd23f" stroke-width="4"/>` + `<g class="bl">${L('M38 6V16', INK, 4)}${O(38, 70, 7, '#d99a1c', 3)}${P('M38 14Q56 14 58 40Q59 54 67 60Q68 68 60 68H16Q8 68 9 60Q17 54 18 40Q20 14 38 14z', '#ffd23f', 3.4)}${F('M47 17Q55 22 56.400 40Q57 54 65 61Q65 66.400 60 66.400H50Q56 44 47 17z', '#f0a81e')}${L('M26 32Q27 24 32 21', '#fff6cf', 3.6)}${glyph(v, 37, 45, 28, 27, { px: 38, base: 57 })}</g>`);

// ---------- the caterpillar: as long as its sound ----------
const SEG = 23, BODY = ['#8fd14f', '#55c06a'];
const seg = i => `<g class="sg" style="--i:${i}">${L(`M${18 + i * SEG} 15v7M${26 + i * SEG} 15v7`, INK, 4)}${O(22 + i * SEG, 0, 16.500, BODY[i % 2], 3.2, 17.500)}${F(`M${24 + i * SEG} 15.600Q${37 + i * SEG} 12 ${36 + i * SEG} -4Q${32 + i * SEG} 10 ${15 + i * SEG} 13Q${19 + i * SEG} 16 ${24 + i * SEG} 15.600z`, ['#5fae33', '#349a4c'][i % 2])}${O(19 + i * SEG, -8, 4.4, ['#d2f29b', '#a9ebb4'][i % 2], 0, 3)}</g>`;
const HEAD = `<g class="hd">${L('M-14 -20Q-18 -33 -27 -34M4 -21Q6 -34 15 -36', INK, 3)}${O(-28, -34.500, 4.400, '#ff5c7a', 2.6)}${O(16, -36.500, 4.400, '#ff5c7a', 2.6)}${O(-5, 0, 25, '#a6e06a', 3.4, 23)}${F('M4 21Q19 17 18 -2Q11 15 -12 18Q-4 23.400 4 21z', '#6fbf3d')}${O(-19, 9, 4.600, '#ff9db0', 0, 3.200)}${O(9, 9, 4.600, '#ff9db0', 0, 3.200)}${eye(-15, -2, 0.95)}${eye(5, -2, 0.95)}<g class="m0">${L('M-9 10Q-5 14.500 -1 10', INK, 2.8)}</g><g class="m1">${O(-5, 13, 5, '#8f1f3f', 2.6, 5.600)}</g></g>`;
const LEAF = P('M4 26Q30 2 104 5Q170 6 198 24Q204 30 192 34Q150 50 96 47Q28 46 4 26z', '#4db05a', 3.6) + F('M18 26Q46 9 104 10.500Q160 11 186 26Q140 36 96 35Q46 35 18 26z', '#7fd35f') + L('M10 26Q100 20 194 27M60 23Q66 14 76 10M104 23Q112 15 124 11M146 24Q152 17 162 14', '#3d9a4c', 2.8);
export const wormShift = n => -((n - 1) * SEG + 44) / 2 + 10;                   // the caterpillar stays in the middle however long it is
// n segments are there; `all` are drawn (the lesson lets them grow)
export const worm = (n, all = n) => `<g class="worm" style="transform:translateX(${100 + wormShift(n)}px)"><g class="st">${Array.from({ length: all }, (_, k) => all - 1 - k).map(i => seg(i).replace('class="sg"', `class="sg${i >= n ? ' off' : ''}"`)).join('')}${HEAD}</g></g>`;
const BUBBLE = '<g class="say0">' + P('M26 6H174Q190 6 190 22V72Q190 88 174 88H104L88 101L86 88H26Q10 88 10 72V22Q10 6 26 6z', CREAM, 3.6, ' class="bub"') + F('M12 66Q12 72 12 73Q13 86 26 86H174Q188 86 188 72V66Q186 78 172 78H28Q14 78 12 66z', PAPER) + '</g>';
export const cater = (text, n, all) => svg('0 0 200 186', `<g transform="translate(0 137)">${LEAF}</g>${BUBBLE}<g transform="translate(0 138)">${worm(n, all)}</g>` + text);
// the syllables of one round share their size and their line: [font size, baseline]
export const sylFit = list => fitRow(list, 150, 61, 45, 80);
export const syllable = (t, [px, base], body) => glyph(t, 100, 0, 0, 0, { px, base, body });
export const leaf = () => `<span class="lf">${svg('0 0 150 110', `<g class="l0">${P('M8 92Q2 40 50 18Q96 0 144 8Q146 60 112 86Q66 116 24 88L8 104z', '#4db05a', 3.8) + F('M26 82Q16 46 56 28Q92 12 134 16Q134 40 118 58Q80 96 26 82z', '#7fd35f') + L('M10 100Q60 66 128 22M52 71Q48 50 56 38M78 55Q76 36 86 24M66 63Q84 70 100 66M90 47Q106 52 118 44', '#3d9a4c', 3)}</g>`
  + `<g class="l1">${P('M8 92Q2 60 18 42Q34 56 48 42Q56 30 46 20Q60 12 78 10Q78 26 92 28Q106 28 110 7Q128 6 144 8Q145 24 141 38Q124 34 118 48Q114 62 128 68Q122 78 112 86Q104 72 90 78Q78 86 84 100Q52 106 24 88L8 104z', '#4db05a', 3.8) + L('M10 100Q60 66 128 22', '#3d9a4c', 3.4)}</g>`)}</span>`;

// ---------- the madd train: it drives to the right, so «بُ» comes first and the letter that stretches it hangs behind ----------
const wheel = (x, y, r, c = '#ffd23f') => `<g class="wl" style="transform-origin:${x}px ${y}px">${O(x, y, r, INK) + O(x, y, r - 3, '#57527a') + O(x, y, r * 0.62, c, 2.4) + L(`M${x - r * 0.5} ${y}H${x + r * 0.5}M${x} ${y - r * 0.5}V${y + r * 0.5}`, INK, 2.2) + O(x, y, r * 0.18, INK)}</g>`;
export const engine = t => svg('0 0 236 160', `<g class="bd">` + P('M8 118H222V130H8z', '#57527a', 3.4) + P('M204 118H222L234 146H200z', '#ff9a3d', 3.4) + L('M209 121L207 144M217 121L222 144', INK, 2.4)
  + P('M192 44H204V20H210V10H186V20H192z', '#57527a', 3.4) + F('M200 21H203V43H200z', '#3a3553') + P('M182 12Q198 4 214 12L212 21H184z', '#ffd23f', 3)
  + P('M70 48H196Q218 50 218 82Q218 118 196 118H70z', COL.coral[0], 3.6) + F('M72 100H214Q208 116.400 196 116.400H72z', COL.coral[1]) + P('M196 48Q219 50 219 83Q219 118 196 118Q206 84 196 48z', '#57527a', 3.4) + O(222, 72, 7, '#fff3b0', 3, 9)
  + P('M14 28H72V118H14z', COL.violet[0], 3.6) + F('M58 30H70.200V116.200H58z', COL.violet[1]) + P('M24 42H56V76H24z', '#d9f2ff', 3) + F('M26 66L46 44H54L30 74H26z', '#ffffffcc') + P('M4 30Q8 14 24 14H68Q80 16 82 30z', COL.sun[0], 3.6) + F('M10 27.500Q12 24 14 23H78L80 28z', COL.sun[1]) + L('M20 92H52M20 102H52', '#c9b3ff', 3)
  + P('M80 36Q80 30 86 30H180Q186 30 186 36V106Q186 112 180 112H86Q80 112 80 106z', CREAM, 3.4) + F('M81.700 100H184.300V106Q184.300 110.300 180 110.300H86Q81.700 110.300 81.700 106z', PAPER) + (t || '') + '</g>'
  + wheel(38, 130, 20) + wheel(88, 130, 20) + wheel(140, 135, 15) + wheel(178, 135, 15) + `<g class="rod">${L('M38 134H88', INK, 8) + L('M38 134H88', '#c8c6d8', 3.4)}</g>`);
export const plate = t => glyph(t, 133, 67, 88, 58, { max: 70 });
export const wagon = t => svg('0 0 140 134', L('M-4 100H10M130 100H146', INK, 8) + L('M-4 100H10M130 100H146', '#c8c6d8', 3) + P('M10 24H130L124 104H16z', COL.sky[0], 3.6) + F('M112 26H128L122.400 102.200H108z', COL.sky[1]) + L('M14 40H126M16 88H124', COL.sky[1], 3) + P('M5 16H135V28H5z', '#ffd23f', 3.4)
  + P('M28 38Q28 32 34 32H106Q112 32 112 38V88Q112 94 106 94H34Q28 94 28 88z', CREAM, 3.2) + F('M29.600 84H110.400V88Q110.400 92.400 106 92.400H34Q29.600 92.400 29.600 88z', PAPER) + glyph(t, 70, 61, 62, 48, { fill: RED, max: 66 }) + wheel(38, 110, 16) + wheel(102, 110, 16));
const OCT = (x, y, r, f, w) => P('M' + Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return `${n1(x + Math.cos(a) * r)} ${n1(y + Math.sin(a) * r)}`; }).join('L') + 'z', f, w);
const hand = (x, y, s) => at(x, y, s, P('M-15 4V-13a4.500 4.500 0 0 1 9 0V-20a4.500 4.500 0 0 1 9 0V-18a4.500 4.500 0 0 1 9 0V-10a4.300 4.300 0 0 1 8.600 0V8Q20 24 4 25Q-6 25 -12 15L-22 2Q-23 -5 -17 -3z', '#fff', 3) + L('M-6 -12V1M3 -17V0M12 -14V1', INK, 2.4));
export const stopSign = (x, y, r) => OCT(x, y + r * 0.09, r, INK, 3) + OCT(x, y, r, '#fff', 3.4) + OCT(x, y, r * 0.85, '#f0384f', 0) + hand(x, y - r * 0.02, r / 42);
export const noWagon = () => svg('0 0 140 134', '<ellipse cx="72" cy="124" rx="44" ry="6" fill="#1d3a2a" opacity=".22"/>' + P('M64 80H76V122H64z', '#c98b62', 3.2) + P('M46 116H94V126H46z', '#a8683a', 3.4) + stopSign(70, 52, 47));
export const hookSlot = () => svg('0 0 140 134', `<path d="M10 24H130L124 104H16z" fill="#fff" fill-opacity=".6" stroke="${INK}" stroke-width="3.600" stroke-dasharray="9 7" stroke-linecap="round" stroke-linejoin="round"/><g fill="none" stroke="${INK}" stroke-width="3.400" stroke-dasharray="6 6"><circle cx="38" cy="110" r="15"/><circle cx="102" cy="110" r="15"/></g>` + L('M130 100H146', INK, 8) + glyph('؟', 70, 64, 60, 50, { fill: '#8a5cf6' }));
export const puffs = () => `<span class="pfs">${[0, 1, 2].map(i => `<b style="--i:${i}">${svg('0 0 60 50', puff([[22, 30, 14], [38, 28, 15], [30, 18, 13]], ['#c3d0f7', '#ffffff', '#ffffff'], 3))}</b>`).join('')}</span>`;

// ---------- the madd baskets: woven, the word's picture drops in between the back and the front ----------
export function basket(m, i) {
  const [c, d] = [COL.coral, COL.sky, COL.grass, COL.violet][i % 4], rows = [[62, 12, 168], [77, 14, 166], [92, 17, 163], [107, 20, 160]];
  const weave = rows.map(([y, a, b], r) => { let s = ''; const w = (b - a) / 9; for (let k = 0; k < 9; k++) s += `<path d="M${n1(a + k * w + 1)} ${y + 2}q${n1(w / 2)} ${(k + r) % 2 ? -4 : 4} ${n1(w - 2)} 0v10q${n1(-w / 2)} ${(k + r) % 2 ? -4 : 4} ${n1(2 - w)} 0z" fill="${(k + r) % 2 ? '#f0bf7a' : '#d2935a'}" stroke="#a8683a" stroke-width="1.800"/>`; return s; }).join('');
  return `<span class="bb">${svg('0 0 180 142', '<ellipse cx="92" cy="132" rx="76" ry="8" fill="#1d3a2a" opacity=".22"/>' + L('M20 54Q24 2 90 2Q156 2 160 54', INK, 13) + L('M20 54Q24 2 90 2Q156 2 160 54', '#d99a5b', 7) + `<path d="M20 54Q24 2 90 2Q156 2 160 54" fill="none" stroke="#a8683a" stroke-width="7" stroke-dasharray="3 9"/>` + O(90, 54, 84, '#6b3f26', 3.6, 13))}</span><span class="in"></span><span class="bf">${svg('0 0 180 142',
    P('M6 54Q40 68 90 68T174 54L160 122Q158 132 146 132H34Q22 132 20 122z', '#c98b4e', 3.8) + `<g clip-path="url(#bk)">${weave}${F('M146 50H176L160 134H132Q150 90 146 50z', '#7a4422', 0.22)}</g>` + '<defs><clipPath id="bk"><path d="M8 56Q40 70 90 70T172 56L158.500 121Q157 130 146 130H34Q23 130 21.500 121z"/></clipPath></defs>'
    + `<path d="M5 53Q40 69 90 69T175 53" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M5 53Q40 69 90 69T175 53" fill="none" stroke="${c}" stroke-width="9.500" stroke-linecap="round"/><path d="M5 53Q40 69 90 69T175 53" fill="none" stroke="#fff6e3" stroke-width="9.500" stroke-dasharray="9 13"/>`
    + O(90, 98, 34, INK) + `<circle class="tg" cx="90" cy="94" r="33.500" fill="${CREAM}" stroke="${INK}" stroke-width="3.400"/>` + (m ? `<circle cx="90" cy="94" r="28.500" fill="none" stroke="${c}" stroke-width="3.600"/>` + glyph(m, 90, 94, 36, 38, { fill: RED, max: 54 }) : stopSign(90, 93, 26)))}</span>`;
}

// ---------- letter shapes: the word as a puzzle, the asked letter on a medal ----------
const TAB = 'C{0} 52 {1} 53 {2} 50C{3} 44 {4} 50 {4} 58C{4} 66 {3} 72 {2} 66C{1} 63 {0} 64 {0} 70';
const side = x => TAB.replace(/\{(\d)\}/g, (_, k) => x + [0, -4, -7, -13, -19][k]);
const back = x => `V70C${x} 64 ${x - 4} 63 ${x - 7} 66C${x - 13} 72 ${x - 19} 66 ${x - 19} 58C${x - 19} 50 ${x - 13} 44 ${x - 7} 50C${x - 4} 53 ${x} 52 ${x} 46`;
export function piece(t, i, n, [px, base]) {
  const first = i === 0, last = i === n - 1, c = [COL.sky, COL.coral, COL.sun, COL.grass, COL.violet, COL.orange][i % 6];
  const shape = `M${last ? 8 : 0} 0H${first ? 92 : 100}${first ? 'Q100 0 100 8V108Q100 116 92 116' : `V46${side(100)}V116`}H${last ? 8 : 0}${last ? 'Q0 116 0 108V8Q0 0 8 0' : back(0) + 'V0'}z`;
  return svg('0 0 100 124', `${P(`M${last ? 0 : 0} 104H100V${first ? 115 : 123}${first ? 'Q100 123 92 123' : ''}H${last ? 8 : 0}${last ? 'Q0 123 0 115' : ''}z`, c[1], 3.4)}<path class="fc" d="${shape}" fill="${CREAM}" stroke="${INK}" stroke-width="3.400" stroke-linejoin="round"/><path d="M${last ? 6 : 2} 108H98" stroke="${c[0]}" stroke-width="7" stroke-linecap="${last || first ? 'round' : 'butt'}"/>` + L('M10 16V10H20', '#fff', 4) + glyph(t, first ? 50 : 42, 54, 78, 84, { px, base }));
}
export const pieceFit = list => fitRow(list, 74, 82, 53, 68);
export const ask = t => svg('0 0 124 128', O(62, 68, 57, INK) + O(62, 62, 57, COL.violet[0], 3.8) + F('M108 32A55 55 0 0 1 30 107Q104 104 108 32z', COL.violet[1]) + `<circle class="fc" cx="62" cy="62" r="46" fill="${CREAM}" stroke="${INK}" stroke-width="3.200"/>` + L('M15 44Q20 28 32 19', '#d9c8ff', 5) + glyph(t, 62, 62, 66, 62, { max: 84 }));
