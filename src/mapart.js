// The storybook world behind the map's road, drawn as inked SVG (no files, no emoji).
// Everything is laid out in units: the road area is always 400 units tall, x grows with the child's progress and the
// whole picture is mirrored for Arabic, so both languages share the same art.
//   mapScene()  - places, road and props, cut into a few wide tiles that the browser caches as pictures
//   mapSky()    - sky, clouds and three rows of hills behind it (they drift slower than the road)
//   MAPICON     - the icons of the chips; HUBART - the windows of the home cards
const INK = '#2a1a1e', TAU = Math.PI * 2, n1 = v => Math.round(v * 10) / 10;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const P = (d, f, w = 3, x = '') => `<path d="${d}" fill="${f}"${w ? ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''}${x}/>`;
const F = (d, f, o = 1) => `<path d="${d}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const L = (d, c = INK, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const O = (x, y, r, f, w = 0, ry = r) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(r)}" ry="${n1(ry)}" fill="${f}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
const at = (x, y, s, body, flip = 1) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s * flip * 100) / 100} ${n1(s * 100) / 100})">${body}</g>`;
const shadow = (w, y = 0) => `<ellipse cx="4" cy="${y}" rx="${w}" ry="${n1(w * 0.2)}" fill="#1d3a2a" opacity=".2"/>`;
// puffs with one ink line around them all, a shade side and a lit side each: trees, bushes, clouds
const puff = (C, [dark, mid, light], ink = 3) => C.map(([x, y, r]) => O(x, y, r + ink, INK)).join('') + C.map(([x, y, r]) => O(x, y, r, dark) + O(x - r * 0.1, y - r * 0.15, r * 0.82, mid)).join('')
  + C.slice(0, 3).map(([x, y, r]) => O(x - r * 0.3, y - r * 0.42, r * 0.3, light, 0, r * 0.2)).join('');

// ---------- palettes: one feel for each world ----------
const PAL = {
  letter: { sky: ['#3b9bf0', '#8fd8ff', '#fff1d6'], hills: [['#a9dceb', '#c9edf5', '#97cfe3'], ['#8adba0', '#b4eeb9', '#74c98f'], ['#6ccb5f', '#9be581', '#55b653']], grass: ['#86d862', '#b2ec83', '#6fc74f'], wood: '#5fbb57',
    tree: [['#3f9f4a', '#62c458', '#c6f09a'], ['#4bab45', '#7bd35c', '#dcf8a6'], ['#2f8f5a', '#4db877', '#aeeebc']], pine: ['#2c8a5b', '#46b173', '#a4e8b0'], cap: [['#ff5c7a', '#d93a62'], ['#8a5cf6', '#6a3fd0'], ['#ff9a3d', '#e0741c']] },
  word: { sky: ['#7d74ee', '#f7b3dc', '#ffe6c0'], hills: [['#cdbdf3', '#e3d6fb', '#bba8ea'], ['#a7c9e8', '#c6e0f5', '#92b8dd'], ['#7fcfa0', '#aae8b8', '#68bd8c']], grass: ['#8edb84', '#baf0a2', '#77cb72'], wood: '#63bd80',
    tree: [['#e56aa0', '#ff94bd', '#ffd3e4'], ['#4aa973', '#6fcb8c', '#c9f5c4'], ['#b070e0', '#cd95f3', '#eed6ff']], pine: ['#3a8f7c', '#55b697', '#b0ecd2'], cap: [['#8a5cf6', '#6a3fd0'], ['#ff5c7a', '#d93a62'], ['#38b6d8', '#1f8fb8']] },
  number: { sky: ['#2fa7cf', '#9fe6e6', '#fff0c2'], hills: [['#f7d9a8', '#ffeac6', '#ecc78f'], ['#f0c272', '#ffdb93', '#e0ac58'], ['#bccf5b', '#dbe884', '#a4ba48']], grass: ['#c8dc5c', '#e6f08c', '#b1c847'], wood: '#a6bd48',
    tree: [['#e8762c', '#ff9d42', '#ffd993'], ['#d9a021', '#f8c93e', '#fff0a0'], ['#cf4f3c', '#f2735a', '#ffc0a0']], pine: ['#3f8a4d', '#62ae5b', '#c0e694'], cap: [['#ff9a3d', '#e0741c'], ['#2f9bea', '#1c76c2'], ['#ff5c7a', '#d93a62']] }
};

// ---------- props: origin at the foot, y up is negative; w and h say how much room each one takes ----------
const flag = (x, y, c, h = 26, k = 1) => L(`M${x} ${y}V${y - h}`, INK, 3.4) + P(`M${x} ${y - h}q${9 * k} -4 ${14 * k} 1t${11 * k} 0l${-5 * k} 7l${5 * k} 6q${-7 * k} 3 ${-13 * k} 0t${-12 * k} 0z`, c, 2.4);
const arched = (x, y, w, h, f, sw = 3) => P(`M${x - w / 2} ${y}V${y - h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y}z`, f, sw);
const roundWin = (x, y, r) => O(x, y, r, '#ffe27a', 3) + F(`M${x - r * 0.75} ${y - r * 0.2}a${r * 0.8} ${r * 0.8} 0 0 1 ${r * 0.8} ${-r * 0.6}`, '#fff8d8') + L(`M${x} ${y - r}V${y + r}M${x - r} ${y}H${x + r}`, INK, 2.2);
const roofCone = (x, y, w, h, [c, d]) => P(`M${x - w / 2} ${y}Q${x - w * 0.2} ${y - h * 0.42} ${x} ${y - h}Q${x + w * 0.2} ${y - h * 0.42} ${x + w / 2} ${y}Q${x} ${y + 9} ${x - w / 2} ${y}z`, c)
  + F(`M${x + 1} ${y - h + 6}Q${x + w * 0.17} ${y - h * 0.4} ${x + w / 2 - 4} ${y - 0.5}Q${x + w * 0.3} ${y + 2.4} ${x + w * 0.12} ${y + 3}Q${x + w * 0.12} ${y - h * 0.4} ${x + 1} ${y - h + 6}z`, d) + L(`M${x - w * 0.27} ${y - 7}Q${x - w * 0.16} ${y - h * 0.35} ${x - w * 0.07} ${y - h * 0.6}`, '#ffffff99', 3.4);
const tower = (x, w, h, roof, fl) => flag(x, -h - 56 * w / 40 + 3, fl, 24) + P(`M${x - w / 2} 0V${-h}H${x + w / 2}V0z`, '#fff0d8') + F(`M${x + w * 0.16} -1.5V${-h + 1}H${x + w / 2 - 1.5}V-1.5z`, '#ecd0b8')
  + roofCone(x, -h, w + 15, 56 * w / 40, roof) + arched(x - 2, -h + 38, w * 0.34, w * 0.52, '#6b5bd6', 2.6) + L(`M${x - w * 0.34} ${-h * 0.35}h7M${x + w * 0.08} ${-h * 0.22}h8M${x - w * 0.3} ${-h * 0.12}h6`, '#d9b89c', 2.6);
const mush = (r, s, [c, d]) => at(0, 0, s, P('M-6 0Q-4 -8 -5 -15H5Q4 -8 7 0Q0 3 -6 0z', '#fff0d8', 2.6) + P('M-16 -13Q-15 -33 0 -33Q15 -33 16 -13Q0 -7 -16 -13z', c, 2.8) + F('M6 -31Q15 -28 14.6 -13.6Q10 -12 6 -11.6Q11 -20 6 -31z', d) + O(-6, -22, 3.4, '#fff', 0, 3) + O(3, -26, 2.6, '#fff', 0, 2.2) + O(7, -17, 2.2, '#fff'));
const flower = (x, y, c, s = 1) => L(`M${x} ${y}q-1 ${-7 * s} 0 ${-13 * s}`, '#3d8f3f', 2.6) + `<g transform="translate(${x} ${n1(y - 15 * s)}) scale(${s})">` + [0, 1, 2, 3, 4].map(i => O(Math.sin(i * TAU / 5) * 4.6, -Math.cos(i * TAU / 5) * 4.6, 4.9, INK)).join('') + [0, 1, 2, 3, 4].map(i => O(Math.sin(i * TAU / 5) * 4.6, -Math.cos(i * TAU / 5) * 4.6, 3.3, c)).join('') + O(0, 0, 3, '#ffd23f') + '</g>';
const BR = ['#ff5c7a', '#ffd23f', '#5db8ff', '#8a5cf6', '#ff9a3d'];
const PROP = {
  oak: { w: 66, h: 104, f: (r, p) => { const c = p.tree[(r() * 3) | 0]; return shadow(30) + P('M-8 0Q-5 -20 -7 -42H7Q5 -20 10 0Q0 4 -8 0z', '#a86a3c') + F('M2 -40H5.6Q4 -20 8 -0.6L2 0.4z', '#85502e') + puff([[0, -80, 23], [-20, -60, 19], [20, -60, 19], [0, -52, 21]], c) + L('M4 -88q5 3 7 9M-27 -56q4 5 10 5M12 -47q5 1 9 -3', c[0], 2.6); } },
  big: { w: 92, h: 128, f: (r, p) => { const c = p.tree[(r() * 3) | 0]; return shadow(40) + P('M-12 0Q-7 -24 -9 -52H9Q7 -24 15 0Q0 5 -12 0z', '#a86a3c') + F('M3 -50H7.4Q5 -24 12.6 -1L3 1z', '#85502e') + O(-2, -26, 4.4, '#6b3f26', 2.4, 5.6) + puff([[2, -100, 25], [-24, -82, 23], [27, -80, 22], [-32, -60, 17], [33, -58, 16], [0, -64, 27]], c) + L('M8 -112q6 3 8 10M-36 -56q5 6 12 5M30 -86q5 -1 8 -6M10 -48q6 1 10 -4', c[0], 2.8); } },
  pine: { w: 50, h: 108, f: (r, p) => { const [d, m, l] = p.pine, t = (y, w, h) => P(`M0 ${y - h}Q${w * 0.35} ${y - h * 0.4} ${w} ${y - 3}q${-w * 0.16} 7 ${-w * 0.42} 3q${-w * 0.18} 7 ${-w * 0.58} 3q${-w * 0.36} 4 ${-w * 0.58} -3q${-w * 0.28} 4 ${-w * 0.42} -3Q${-w * 0.35} ${y - h * 0.4} 0 ${y - h}z`, m) + F(`M1 ${y - h + 5}Q${w * 0.34} ${y - h * 0.36} ${w - 4} ${y - 2}q${-w * 0.14} 4 ${-w * 0.36} 0.4q${-w * 0.1} 3 ${-w * 0.3} 1Q${w * 0.3} ${y - h * 0.4} 1 ${y - h + 5}z`, d) + L(`M${-w * 0.42} ${y - h * 0.24}Q${-w * 0.2} ${y - h * 0.42} ${-w * 0.1} ${y - h * 0.62}`, l, 3); return shadow(24) + P('M-6 0V-18H6V0Q0 3 -6 0z', '#a86a3c') + t(-14, 26, 38) + t(-38, 22, 36) + t(-61, 17, 38); } },
  bush: { w: 54, h: 30, f: (r, p) => { const c = p.tree[(r() * 3) | 0]; return shadow(27) + puff([[-13, -13, 13], [2, -18, 15], [17, -11, 12]], c) + (r() < 0.6 ? O(-8, -10, 2.6, '#ff5c7a') + O(6, -20, 2.6, '#ff5c7a') + O(14, -8, 2.6, '#ff5c7a') : ''); } },
  house: { w: 106, h: 122, f: (r, p) => { const [c, d] = p.cap[(r() * 3) | 0]; return shadow(48) + P('M22 -94V-122H36V-86z', '#e8b48c') + P('M19 -121H39V-128H19z', '#c98b62') + O(33, -137, 5, '#fff', 0) + O(40, -146, 6.5, '#fff', 0)
    + P('M-30 0Q-36 -26 -26 -54H26Q36 -26 30 0Q0 6 -30 0z', '#fff0d8') + F('M13 -52H25Q33.6 -26 28.6 -1Q18 2 12 2.4Q20 -26 13 -52z', '#ecd0b8') + P('M-54 -50Q-52 -112 0 -114Q52 -112 54 -50Q0 -30 -54 -50z', c, 3.4) + F('M22 -109Q51 -98 52 -50.6Q36 -44 20 -42Q42 -72 22 -109z', d) + F('M-44 -51Q0 -35 44 -51Q0 -42 -44 -51z', '#8f2947', 0.35)
    + O(-24, -70, 11, '#fff', 0, 10) + O(8, -86, 12, '#fff', 0, 10) + O(33, -64, 8, '#fff', 0, 8.6) + O(-10, -102, 6, '#fff', 0, 4) + O(-1, -56, 7, '#fff', 0, 5) + arched(-6, 2, 23, 37, '#a86a3c') + L('M-10 -2V-30M-2 -2V-30', '#85502e', 2.2) + O(1, -15, 2.2, '#ffd23f', 1.6) + roundWin(18, -24, 7.6) + flower(-29, 4, '#ff94bd', 0.9) + flower(28, 5, '#ffd23f', 0.8); } },
  cottage: { w: 104, h: 104, f: (r, p) => { const [c, d] = p.cap[(r() * 3) | 0]; return shadow(48) + P('M18 -70V-104H33V-60z', '#e8b48c') + P('M15 -103H36V-110H15z', '#c98b62') + P('M-38 0V-46H38V0z', '#fff0d8') + F('M20 -1.5V-46H36.5V-1.5z', '#ecd0b8') + P('M-50 -42Q-34 -52 -26 -88H26Q34 -52 50 -42Q0 -34 -50 -42z', c, 3.4) + F('M14 -86.4H25Q32 -54 46 -42.6Q32 -40 20 -39Q22 -64 14 -86.4z', d) + L('M-30 -56q6 5 12 0M-10 -66q6 5 12 0M-6 -48q6 5 12 0M-20 -76q5 4 10 0', d, 2.8) + arched(-14, 0, 22, 34, '#8a5cf6') + O(-8, -14, 2, '#ffd23f') + P('M8 -14V-32H28V-14z', '#ffe27a', 2.8) + L('M18 -32V-14M8 -23H28', INK, 2.2) + P('M5 -13H31L28 -5H8z', '#c98b62', 2.6) + O(12, -15, 4, '#ff5c7a') + O(19, -16, 4, '#ffd23f') + O(25, -15, 4, '#ff94bd'); } },
  mill: { w: 104, h: 138, f: (r, p) => { const [c, d] = p.cap[1]; return shadow(36) + P('M-24 0L-15 -78H15L24 0Q0 6 -24 0z', '#fff0d8') + F('M7 -76H13.6L22 -1Q14 1.8 9 2z', '#ecd0b8') + roofCone(0, -76, 44, 30, [c, d]) + arched(0, 2, 17, 28, '#a86a3c') + roundWin(0, -46, 6.6)
    + [28, 118, 208, 298].map(a => `<g transform="translate(0 -82) rotate(${a})">` + L('M0 0V-52', INK, 5) + P('M2 -14H16L18 -52H2z', '#fff', 2.6) + L('M2 -26H16M2 -39H17', '#c9a27e', 2) + '</g>').join('') + O(0, -82, 6, '#ffd23f', 3); } },
  tent: { w: 78, h: 66, f: (r, p) => shadow(38) + P('M-36 0L0 -60L36 0Q0 7 -36 0z', '#ff9a3d') + F('M3 -54L33 -0.6Q22 2.4 14 2.6z', '#e0741c') + P('M-13 3L0 -60L13 3Q0 5 -13 3z', '#5a2c3c') + P('M-13 3Q-14 -20 0 -60Q-20 -24 -24 2z', '#ffe0a8', 2.6) + L('M-36 0L-44 6M36 0L44 6', INK, 3) + flag(0, -58, '#5db8ff', 16) },
  fire: { w: 34, h: 34, f: () => shadow(16) + P('M-13 -1L11 -8L13 -3L-11 4z', '#a86a3c', 2.6) + P('M13 -1L-11 -8L-13 -3L11 4z', '#c98b62', 2.6) + P('M-9 -7Q-12 -18 -3 -24Q-2 -18 2 -19Q3 -27 0 -34Q13 -24 10 -8Q0 -3 -9 -7z', '#ff7a3d', 2.6) + F('M-4 -7Q-5 -14 1 -18Q6 -12 5 -7Q0 -5 -4 -7z', '#ffd23f') },
  stump: { w: 36, h: 24, f: () => shadow(18) + P('M-15 -1Q-13 -10 -13 -18H13Q13 -10 17 -1Q0 5 -15 -1z', '#a86a3c', 2.8) + O(0, -18, 13, '#f0c890', 2.8, 5) + L('M-6 -18a6 2.4 0 1 0 6 -2', '#c98b62', 1.8) + at(12, 2, 0.5, mush(0, 1, ['#ff5c7a', '#d93a62'])) },
  shrooms: { w: 40, h: 32, f: (r, p) => { const c = p.cap[(r() * 3) | 0]; return at(-7, 0, 0.95, mush(0, 1, c)) + at(11, 3, 0.62, mush(0, 1, c)); } },
  rock: { w: 40, h: 22, f: () => shadow(19) + P('M-18 0Q-20 -13 -8 -17Q2 -22 10 -15Q20 -11 18 0Q0 5 -18 0z', '#b9b6cc') + F('M4 -17Q18 -12 16.6 -0.4Q8 2 3 2Q12 -8 4 -17z', '#928eab') + L('M-11 -10Q-7 -14 -2 -14', '#e6e4f2', 3) },
  // the snow and sunset stretches of a road (theme.js: worldTheme)
  snowpine: { w: 50, h: 108, f: () => { const t = (y, w, h) => P(`M0 ${y - h}Q${w * 0.35} ${y - h * 0.4} ${w} ${y - 3}q${-w * 0.5} 9 ${-w} 3q${-w * 0.5} 6 ${-w} -3Q${-w * 0.35} ${y - h * 0.4} 0 ${y - h}z`, '#4fa98f') + F(`M2 ${y - h + 4}Q${w * 0.34} ${y - h * 0.36} ${w - 5} ${y - 2}q${-w * 0.3} 5 ${-w * 0.6} 2Q${w * 0.3} ${y - h * 0.4} 2 ${y - h + 4}z`, '#35806f') + F(`M0 ${y - h + 2}Q${w * 0.24} ${y - h * 0.56} ${w * 0.62} ${y - h * 0.3}q${-w * 0.2} 7 ${-w * 0.36} 0q${-w * 0.2} 9 ${-w * 0.46} 1q${-w * 0.2} 6 ${-w * 0.42} -1Q${-w * 0.24} ${y - h * 0.56} 0 ${y - h + 2}z`, '#fff'); return shadow(24) + P('M-6 0V-18H6V0Q0 3 -6 0z', '#8d5f4a') + t(-14, 26, 38) + t(-38, 22, 36) + t(-61, 17, 38); } },
  cabin: { w: 104, h: 104, f: () => shadow(48) + P('M18 -66V-104H33V-56z', '#d0605a') + P('M14 -103Q25 -114 37 -103z', '#fff', 2.8) + P('M-36 0V-44L0 -80L36 -44V0z', '#c07f48') + L('M-33 -34H33M-34 -22H34M-34 -10H34', '#9a6238', 2.4) + arched(0, 2, 20, 34, '#ff5c7a', 2.8) + O(6, -13, 2, '#ffd23f') + [-24, 24].map(x => P(`M${x - 8} -14V-30H${x + 8}V-14z`, '#ffe27a', 2.8) + L(`M${x} -30V-14M${x - 8} -22H${x + 8}`, INK, 2)).join('') + O(0, -50, 6.5, '#ffe27a', 2.8)
    + P('M0 -98Q8 -96 14 -88L52 -44Q56 -34 46 -33Q38 -32 34 -40L0 -74L-34 -40Q-38 -32 -46 -33Q-56 -34 -52 -44L-14 -88Q-8 -96 0 -98z', '#fff', 3.2) + F('M50 -44Q54 -36 46 -35Q39 -34 35 -41L14 -62Q34 -50 50 -44z', '#cfe0f6') + F('M-46 5Q-40 -8 -26 -3Q-20 -9 -12 0zM16 2Q26 -9 36 -3Q46 -6 48 6z', '#fff') },
  snowman: { w: 46, h: 66, f: r => { const c = BR[(r() * 4) | 0]; return shadow(20) + L('M-14 -22L-24 -32M14 -22L24 -34', '#7a4a34', 3.4) + O(0, -15, 17, '#fff', 3) + F('M10 -28A15 15 0 0 1 3 0Q12 -12 10 -28z', '#cfe0f6') + O(0, -40, 13, '#fff', 3) + P('M-11 -31Q0 -25 11 -31L12 -26Q0 -19 -12 -26z', c, 2.6) + P('M5 -26L12 -25L11 -11L5 -12z', c, 2.4) + O(-4.6, -42, 1.9, INK) + O(4.6, -42, 1.9, INK) + P('M-1 -39L11 -36L-1 -34.6z', '#ff9a3d', 2) + P('M-13 -48Q-10 -64 0 -64Q10 -64 13 -48z', c, 2.8) + P('M-14 -51H14V-45H-14z', '#fff', 2.6) + O(0, -65, 4, '#fff', 2.4); } },
  cane: { w: 34, h: 66, f: () => shadow(10) + ['M0 0V-44A10 10 0 0 1 20 -44V-40'].map(d => L(d, INK, 13) + L(d, '#fff', 7.4) + `<path d="${d}" fill="none" stroke="#ff4d66" stroke-width="7.4" stroke-dasharray="7 7"/>`).join('') + P('M-11 3Q-8 -8 0 -7Q9 -8 12 3z', '#fff', 2.6) },
  ice: { w: 74, h: 26, f: () => P('M-36 -10Q-34 -23 -8 -23Q30 -26 35 -12Q37 1 6 2Q-32 4 -36 -10z', '#fff') + F('M-30 -11Q-27 -19 -7 -19Q26 -21 29 -12Q29 -4 5 -2.6Q-26 -1 -30 -11z', '#8fd2f5') + L('M-14 -13H2M-6 -8H4M12 -15H20', '#f2fdff', 2.8) },
  drift: { w: 40, h: 15, f: () => P('M-19 1Q-15 -11 -5 -9Q3 -17 10 -8Q18 -8 19 1Q0 5 -19 1z', '#fff', 2.8) + F('M8 -8Q17 -6 16 0Q8 2 2 2Q10 -2 8 -8z', '#cfe0f6') },
  bloom: { w: 66, h: 104, f: r => { const c = [['#d9568f', '#ff8fbe', '#ffd3e4'], ['#e8706f', '#ffa89a', '#ffe0cc'], ['#b85aa8', '#ec86cc', '#ffc9ec']][(r() * 3) | 0]; return shadow(30) + P('M-8 0Q-5 -20 -7 -42H7Q5 -20 10 0Q0 4 -8 0z', '#7a4560') + F('M2 -40H5.6Q4 -20 8 -0.6L2 0.4z', '#5c3048') + puff([[0, -80, 23], [-20, -60, 19], [20, -60, 19], [0, -52, 21]], c) + O(-20, 1, 2.6, c[1]) + O(17, 3, 2.6, c[1]) + O(24, -2, 2, c[2]); } },
  duskpalm: { w: 84, h: 108, f: () => { const leaf = (a, l, k) => `<g transform="translate(8 -80) rotate(${a}) scale(${l} ${l * k})">` + P('M0 0Q18 -20 44 -5Q34 -4 29 1Q22 -4 12 3Q6 0 0 0z', a > 20 && a < 160 ? '#4a2f86' : '#6b48a8', 3) + '</g>'; return shadow(22) + P('M-11 0Q-7 -42 4 -82L12 -80Q3 -42 3 0Q-5 4 -11 0z', '#7a4a86') + leaf(148, 0.9, -1) + leaf(35, 0.9, 1) + leaf(178, 1, -1) + leaf(3, 1, 1) + leaf(215, 0.9, -1) + leaf(-38, 0.9, 1) + leaf(-85, 0.6, 1); } },
  dome: { w: 96, h: 106, f: r => { const [c, d] = [['#8a5cf6', '#6a3fd0'], ['#2fb3b0', '#1f8f92'], ['#ff5c8a', '#d43a6c']][(r() * 3) | 0]; return shadow(44) + P('M-34 0V-46H34V0Q0 6 -34 0z', '#ffdcb0') + F('M18 -44H32.4V-1Q24 2 16 2.6z', '#eebd98') + P('M-38 -44Q-46 -62 -28 -80Q-14 -92 0 -96Q14 -92 28 -80Q46 -62 38 -44Q0 -36 -38 -44z', c, 3.4) + F('M8 -92Q26 -86 33 -72Q41 -58 36 -45Q26 -42 16 -41.4Q32 -66 8 -92z', d) + L('M-29 -58Q-28 -70 -17 -79', '#ffffff99', 3.6) + O(0, -98, 5, '#ffd23f', 2.6) + arched(0, 3, 21, 34, '#6a3f9a') + O(6, -12, 2, '#ffd23f') + arched(-23, -12, 11, 20, '#ffe27a', 2.6) + arched(23, -12, 11, 20, '#ffe27a', 2.6) + [-2, -1, 0, 1, 2].map(i => P(`M${i * 6.4 - 3.2} -38L${i * 7.4 - 3.7} -29H${i * 7.4 + 3.7}L${i * 6.4 + 3.2} -38z`, i % 2 ? '#fff' : '#ff6f91', 2)).join(''); } },
  lantern: { w: 40, h: 74, f: () => shadow(9) + O(15, -42, 19, '#ffcf5a55') + P('M-6 0L-5 -66H-1L0 0z', '#6a4080', 2.8) + P('M-8 -64H17V-60H-8z', '#6a4080', 2.6) + L('M15 -60V-54', INK, 2.4) + P('M7 -34Q2 -44 7 -53H23Q28 -44 23 -34z', '#ff9a3a', 2.8) + F('M6 -41H24V-46H6z', '#ffe39a') },
  plume: { w: 40, h: 50, f: () => shadow(12) + [[-22, 0.86], [20, 0.9], [-9, 1], [9, 1.08]].map(([a, s], i) => `<g transform="rotate(${a}) scale(${s})">` + L('M0 0V-26', '#c98338', 2.8) + P('M0 -48Q8 -36 4 -23Q0 -20 -4 -23Q-8 -36 0 -48z', i % 2 ? '#fff0cc' : '#ffd3a0', 2.6) + '</g>').join('') },
  goldtuft: { w: 24, h: 16, f: r => F('M-11 1Q-9 -7 -12 -12Q-5 -8 -4 -1Q-3 -10 0 -16Q3 -9 3 -1Q5 -8 11 -11Q8 -4 9 1z', r() < 0.5 ? '#e2a04a' : '#fff0ba') },
  flowers: { w: 34, h: 24, f: r => { const c = ['#ff94bd', '#ff5c7a', '#ffffff', '#c9a0ff', '#ff9a3d'], a = c[(r() * 5) | 0], b = c[(r() * 5) | 0]; return F('M-15 2q2 -9 5 0q3 -11 6 0q3 -10 6 0q3 -9 6 0z', '#4da647') + flower(-9, 1, a, 0.85) + flower(1, 0, b, 1.1) + flower(11, 2, a, 0.8); } },
  tuft: { w: 24, h: 14, f: (r, p) => F('M-11 1Q-9 -6 -12 -10Q-5 -7 -4 -1Q-3 -9 0 -14Q3 -8 3 -1Q5 -7 11 -9Q8 -4 9 1z', p.wood) },
  fence: { w: 92, h: 30, f: () => [-20, -11].map(y => P(`M-44 ${y}H44V${y + 5.4}H-44z`, '#d99a5b', 2.6)).join('') + [-36, -12, 12, 36].map(x => P(`M${x - 5} 1V-25Q${x} -31 ${x + 5} -25V1z`, '#e8ad6c', 2.8) + F(`M${x + 1.4} 0V-26.6L${x + 3.7} -24.6V0z`, '#c07c42')).join('') },
  lamp: { w: 26, h: 78, f: () => shadow(11) + P('M-3 0L-2 -52H2L3 0z', '#57527a', 2.8) + P('M-7 1H7V-5H-7z', '#57527a', 2.8) + P('M-10 -52Q-12 -66 0 -67Q12 -66 10 -52z', '#fff1b8', 3) + P('M-12 -65Q0 -84 12 -65z', '#57527a', 2.8) },
  palm: { w: 92, h: 116, f: (r) => { const leaf = (a, l, k) => `<g transform="translate(10 -86) rotate(${a}) scale(${l} ${l * k})">` + P('M0 0Q18 -20 46 -6Q42 -4 40 0Q35 -4 31 1Q26 -4 22 1Q17 -3 12 3Q6 0 0 0z', a > 20 && a < 160 ? '#2f9f62' : '#4cc274', 3) + L('M4 -2Q20 -13 38 -7', '#a4ecae', 2) + '</g>'; return shadow(26) + P('M-13 0Q-8 -46 6 -88L14 -86Q4 -46 3 0Q-6 4 -13 0z', '#d99a5b') + L('M-9 -16Q-3 -13 2 -16M-7 -32Q-1 -29 4 -32M-3 -48Q2 -45 7 -48M1 -64Q6 -61 10 -64', '#a86a3c', 2.8) + leaf(148, 0.9, -1) + leaf(35, 0.9, 1) + leaf(178, 1, -1) + leaf(3, 1, 1) + leaf(212, 0.95, -1) + leaf(-34, 0.95, 1) + leaf(-82, 0.7, 1) + O(5, -80, 5.4, '#8a5232', 2.6) + O(15, -79, 5.4, '#a86a3c', 2.6); } },
  parasol: { w: 78, h: 78, f: () => P('M8 2L40 -2L46 8L12 13z', '#5db8ff', 2.8) + L('M17 3L22 12M28 1L34 10', '#fff', 4) + shadow(30, 4) + L('M0 4L-5 -58', INK, 6) + L('M0 3L-5 -56', '#fff', 2.4) + P('M-42 -40Q-34 -74 -6 -76Q26 -74 32 -46Q22 -52 14 -44Q4 -52 -6 -43Q-16 -50 -24 -41Q-34 -47 -42 -40z', '#fff', 3.2) + F('M-40 -42Q-32 -73 -7 -74.6Q-24 -62 -24 -43Q-33 -48 -40 -42zM-5 -74.6Q14 -64 13.6 -46Q4 -53 -5.6 -45Q-9 -62 -5 -74.6z', '#ff5c7a') },
  ball: { w: 26, h: 24, f: () => shadow(11) + O(0, -11, 11, '#fff', 2.8) + F('M0 -20.6A9.6 9.6 0 0 1 9 -14.4Q3 -14 0 -11zM0 -1.4A9.6 9.6 0 0 1 -9 -7.6Q-3 -8 0 -11z', '#ff5c7a') + F('M-9 -14.4A9.6 9.6 0 0 1 0 -20.6Q-3 -15 0 -11zM9 -7.6A9.6 9.6 0 0 1 0 -1.4Q3 -7 0 -11z', '#5db8ff') },
  sandcastle: { w: 58, h: 50, f: () => shadow(28) + P('M-24 0V-18H-20V-22H-14V-18H-10V-32H-6V-37H0V-33H4V-37H10V-32H12V-18H16V-22H22V-18H26V0Q0 5 -24 0z', '#f6c56f') + F('M5 -32H10.6V-17H16V-16.6H24.6V-1Q14 1.6 6 1.8z', '#dfa24a') + arched(-4, 1.6, 11, 15, '#a86a3c', 2.6) + flag(2, -34, '#ff5c7a', 17, 0.7) + P('M-36 4L-33 -10H-22L-19 4Q-28 7 -36 4z', '#5db8ff', 2.6) },
  shell: { w: 26, h: 16, f: r => (r() < 0.5 ? P('M-4 1H4L11 -7Q0 -20 -11 -7z', '#ffb3c7', 2.6) + L('M-1.6 -1L-5.4 -9M0 -1V-10.6M1.6 -1L5.4 -9', '#e0708f', 1.9) : P('M0 -15L3.6 -7.6L12 -7L5.6 -1.4L7.6 6L0 2L-7.6 6L-5.6 -1.4L-12 -7L-3.6 -7.6z', '#ff9a3d', 2.6)) },
  light: { w: 62, h: 142, f: () => P('M-36 4Q-32 -13 -14 -11Q0 -18 14 -11Q32 -11 36 4Q0 11 -36 4z', '#b9b6cc') + P('M-18 -8L-11 -92H11L18 -8Q0 -2 -18 -8z', '#fff') + F('M-15.6 -32L-14 -52H14L15.6 -32Q0 -27 -15.6 -32zM-12.4 -72L-11 -90H11L12.4 -72Q0 -68 -12.4 -72z', '#ff5c7a') + F('M5 -90.6H9.8L16.6 -9Q11 -6.6 8 -6z', '#2a1a1e', 0.16) + P('M-15 -91H15V-98H-15z', '#57527a', 2.8) + P('M-9 -98V-115H9V-98z', '#ffe27a') + roofCone(0, -113, 28, 19, ['#ff5c7a', '#d93a62']) + arched(0, -8, 11, 18, '#8a5232', 2.6) + O(0, -62, 3.6, '#5db8ff', 2.4) },
  boat: { w: 56, h: 54, f: r => { const c = BR[(r() * 4) | 0]; return P('M0 -10V-52Q22 -34 24 -12z', '#fff', 2.8) + F('M10 -13Q12 -28 5 -44Q20 -30 22 -13z', '#dfe6fa') + P('M-3 -13V-44Q-18 -30 -20 -13z', c, 2.8) + P('M-24 -9H26Q20 3 14 4H-14Q-20 2 -24 -9z', '#c98b62', 3) + L('M-20 5q6 4 11 0t11 0t11 0t9 0', '#fff', 2.8); } },
  reeds: { w: 32, h: 42, f: () => L('M-8 2Q-9 -14 -5 -30M2 2Q1 -18 4 -36M10 2Q11 -10 13 -24', '#3f9a4d', 3.6) + P('M-8 -24a3.6 8 6 0 1 7 -1l-1 11a3.6 3.6 0 0 1 -6.6 -1z', '#a86a3c', 2.4) + P('M0 -30a3.6 8 6 0 1 7 -1l-1 11a3.6 3.6 0 0 1 -6.6 -1z', '#a86a3c', 2.4) + F('M-14 3Q-12 -10 -17 -18Q-8 -12 -7 2zM8 3Q12 -8 20 -12Q14 -4 14 3z', '#5fbb57') },
  big_top: { w: 122, h: 136, f: (r, p) => { const c = BR[(r() * 2) | 0 ? 0 : 3], d = c === '#ff5c7a' ? '#d93a62' : '#6a3fd0'; let s = shadow(56) + P('M-46 0L-50 -54H50L46 0Q0 8 -46 0z', '#fff6e3'); for (const i of [-2, 0, 2]) s += F(`M${i * 19 - 8} ${3 - Math.abs(i)}L${i * 20 - 9} -52H${i * 20 + 9}L${i * 19 + 8} ${3 - Math.abs(i)}z`, c); s += F('M22 -52H48.6L44.6 -0.8Q32 1.6 20 2z', INK, 0.12) + arched(0, 4, 28, 42, '#5a2c3c') + P('M0 -38Q-14 -30 -15 4Q-6 6 -5 4Q-7 -20 0 -38Q7 -20 5 4Q6 6 15 4Q14 -30 0 -38z', '#ffd23f', 2.6);
    s += flag(0, -108, '#ffd23f', 26) + P('M-60 -54Q-22 -66 0 -112Q22 -66 60 -54Q0 -44 -60 -54z', '#fff6e3', 3.4) + F('M-57 -54.4Q-20 -67 -1.6 -107Q-10 -70 -26 -50.4Q-44 -51.6 -57 -54.4zM-10 -49.6Q-4 -74 0 -108Q5 -74 12 -49.6zM57 -54.4Q20 -67 1.6 -107Q12 -70 29 -50.6Q44 -51.6 57 -54.4z', c) + F('M57 -54.4Q20 -67 1.6 -107Q14 -72 40 -51.4Q50 -52.6 57 -54.4z', d);
    for (let i = -3; i <= 3; i++) s += P(`M${i * 16 - 8} ${-51 + (3 - Math.abs(i)) * 0.9}a8 10 0 0 0 16 0z`, i % 2 ? '#ffd23f' : c, 2.6); return s; } },
  wheel: { w: 164, h: 192, f: () => { let s = shadow(56) + P('M-46 2L-5 -106H5L46 2H36L0 -86L-36 2z', '#c9b8f5'); s += `<circle cy="-106" r="70" fill="#fff" fill-opacity=".28" stroke="${INK}" stroke-width="10"/><circle cy="-106" r="70" fill="none" stroke="#ff5c7a" stroke-width="5"/><circle cy="-106" r="46" fill="none" stroke="${INK}" stroke-width="7"/><circle cy="-106" r="46" fill="none" stroke="#ffd23f" stroke-width="3"/>`;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + 0.2, x = Math.cos(a) * 70, y = Math.sin(a) * 70, d = `M${n1(-x)} ${n1(-106 - y)}L${n1(x)} ${n1(-106 + y)}`; s += L(d, INK, 5.4) + L(d, '#fff', 2.2); }
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2, x = Math.cos(a) * 70, y = -106 + Math.sin(a) * 70, c = BR[i % 5]; s += at(x, y, 1, P('M-11 5H11Q10 19 0 19Q-10 19 -11 5z', c, 2.8) + L('M-9 5V-3M9 5V-3', INK, 2.6) + P('M-13 -2Q0 -13 13 -2z', '#fff6e3', 2.8)); }
    return s + O(0, -106, 9, '#ffd23f', 3.4); } },
  balloons: { w: 44, h: 84, f: () => L('M0 0Q-6 -24 -12 -40M0 0Q2 -30 1 -52M0 0Q8 -24 14 -40', INK, 2) + [[-13, -50, '#5db8ff'], [15, -49, '#ffd23f'], [1, -64, '#ff5c7a']].map(([x, y, c]) => O(x, y, 11, c, 2.8, 13) + O(x - 4, y - 5, 2.6, '#ffffffcc', 0, 4)).join('') + P('M-7 -1H7V6H-7z', '#c98b62', 2.6) },
  stall: { w: 74, h: 70, f: (r) => { const c = BR[(r() * 5) | 0]; let s = shadow(34) + P('M-30 0V-46H-25V0zM25 0V-46H30V0z', '#c98b62', 2.6) + P('M-32 0V-24H32V0Q0 4 -32 0z', '#e8ad6c'); s += [-20, -7, 6, 19].map((x, i) => O(x, -27, 6, ['#ff5c7a', '#ffd23f', '#7fd35f', '#ff9a3d'][i], 2.4)).join('') + P('M-34 -24H34V-18H-34z', '#a86a3c', 2.6); for (let i = 0; i < 5; i++) s += P(`M${-37 + i * 14.8} -46L${-30 + i * 12} -66H${-18 + i * 12}L${-22.2 + i * 14.8} -46a7.4 8 0 0 1 -14.8 0z`, i % 2 ? '#fff6e3' : c, 2.6); return s; } },
  hot: { w: 56, h: 86, f: r => { const c = BR[(r() * 5) | 0]; return L('M-14 -34L-7 -13M14 -34L7 -13', INK, 2.4) + P('M-9 -14H9L7 0H-7z', '#c98b62', 2.8) + P('M0 -86Q28 -85 28 -58Q27 -42 12 -31H-12Q-27 -42 -28 -58Q-28 -85 0 -86z', c, 3.2) + F('M0 -84.4Q12 -78 12 -58Q12 -42 5 -32.4H-5Q-12 -42 -12 -58Q-12 -78 0 -84.4z', '#fff6e3') + F('M12 -83Q26.6 -78 26.4 -58Q25 -42 12.4 -33Q24 -58 12 -83z', INK, 0.16) + O(-17, -66, 3, '#ffffffcc', 0, 7); } },
  castle: { w: 236, h: 236, f: (r, p) => { const [a, b, c] = p.cap; return shadow(116) + tower(-44, 34, 128, b, '#ffd23f') + tower(46, 34, 128, b, '#5db8ff') + tower(0, 48, 150, a, '#ffd23f') + P('M-84 0V-66H84V0Q0 8 -84 0z', '#fff0d8', 3.4) + F('M40 -64.4H82.4V-1.2Q60 2 40 2.4z', '#ecd0b8') + [-3, -2, -1, 0, 1, 2, 3].map(i => P(`M${i * 20 - 6.5} -64V-78H${i * 20 + 6.5}V-64z`, '#fff0d8', 3)).join('') + F('M-82 -66.6H82V-60H-82z', '#fff0d8') + L('M-84 -60H84', '#d9b89c', 3)
    + tower(-88, 42, 92, c, '#ff5c7a') + tower(88, 42, 92, c, '#ff5c7a') + arched(0, 6, 58, 56, '#d99a5b', 3.4) + arched(0, 6, 43, 47, '#3c2542', 3) + L('M-21 -18H21M-10 -38V4M0 -41V4M10 -38V4', '#8f7bb5', 2.8) + F('M-40 -52H-24V-34L-32 -28L-40 -34zM24 -52H40V-34L32 -28L24 -34z', '#8a5cf6') + O(-32, -42, 4, '#ffd23f') + O(32, -42, 4, '#ffd23f') + L('M-62 -34h8M-58 -16h9M50 -20h9M58 -40h7M-70 -46h7', '#d9b89c', 2.8); } }
};

// ---------- places along the road: ground, big things to meet, small things in between ----------
const PLACE = {
  meadow: { y: 226, a: 60, big: ['house', 'oak', 'mill', 'house', 'big'], small: ['flowers', 'fence', 'bush', 'shrooms', 'flowers', 'tuft', 'rock'] },
  village: { y: 226, a: 60, big: ['cottage', 'oak', 'cottage', 'mill', 'cottage'], small: ['fence', 'flowers', 'lamp', 'bush', 'flowers', 'tuft'] },
  river: { y: 226, a: 52, river: 1, big: ['big', 'cottage', 'oak', 'big'], small: ['reeds', 'rock', 'flowers', 'bush', 'tuft', 'reeds'] },
  forest: { y: 226, a: 60, big: ['pine', 'tent', 'big', 'pine', 'oak', 'pine'], small: ['shrooms', 'stump', 'pine', 'shrooms', 'bush', 'rock', 'fire', 'tuft'] },
  beach: { y: 262, a: 30, big: ['palm', 'parasol', 'light', 'palm', 'parasol'], small: ['shell', 'ball', 'sandcastle', 'shell', 'rock', 'palm'] },
  snow: { y: 226, a: 58, big: ['snowpine', 'cabin', 'snowpine', 'ice', 'snowman', 'cabin'], small: ['drift', 'snowman', 'cane', 'snowpine', 'drift', 'ice', 'drift'] },
  sunset: { y: 226, a: 58, big: ['bloom', 'dome', 'duskpalm', 'bloom', 'dome', 'duskpalm'], small: ['goldtuft', 'plume', 'lantern', 'flowers', 'goldtuft', 'plume', 'goldtuft'] },
  fair: { y: 226, a: 56, big: ['big_top', 'stall', 'wheel', 'big_top', 'stall'], small: ['balloons', 'flowers', 'lamp', 'bush', 'balloons', 'flowers'] }
};
// which places a road visits; the last word (castle or fair) is what stands at its end
const ROUTE = {
  letter: ['meadow', 'river', 'forest', 'beach', 'castle'], mailbox: ['village', 'beach', 'river', 'fair', 'castle'], shapes: ['forest', 'river', 'meadow', 'castle'],
  number: ['fair', 'meadow', 'river', 'wheel'], add: ['river', 'village', 'forest', 'castle'], sub: ['beach', 'forest', 'river', 'wheel'], mul: ['forest', 'river', 'beach', 'fair', 'castle'], div: ['fair', 'village', 'meadow', 'castle'],
  ntrain: ['meadow', 'village', 'fair', 'castle'],
  bridge: ['river', 'forest', 'river', 'beach', 'castle'],
  zoo: ['forest', 'river', 'castle'], home: ['village', 'river', 'castle'], market: ['fair', 'river', 'wheel'], sea: ['river', 'beach', 'light'], sky: ['meadow', 'river', 'hot'], sound: ['river', 'fair', 'meadow', 'castle']
};
export const NODE = 106;                       // a level badge, in units
const GAP = 207, LEAD = 172, TAIL = 330, RIVER = 96, EDGE = 116;
const edgeY = x => EDGE + 7 * Math.sin(x / 170) + 4 * Math.sin(x / 61);

// where the road, the badges and the places are; minW: the picture is never narrower than the screen (in units)
// worlds: for each badge the world its race drives through (null: the places of the route, evenly)
export function mapPlan(world, key, n, minW, worlds = null) {
  const route = ROUTE[key] || ROUTE[world === 'letter' ? 'sound' : world] || ROUTE.letter, end = route[route.length - 1];
  let W = LEAD + GAP * (n - 1) + TAIL, places = route.slice(0, -1);
  places = places.slice(0, Math.max(2, Math.min(places.length, Math.round((W - TAIL) / 520))));
  // first[i]: the badge where place i starts. A stretch of snow or sunset is a place of its own; the meadow between them
  // visits the route's places in turn
  let first = places.map((_, i) => Math.ceil(i * n / places.length));
  if (worlds && worlds.some(w => w !== 'meadow')) {
    const visit = route.slice(0, -1), runs = []; let v = 0; places = []; first = [];
    worlds.forEach((w, i) => { if (!i || w !== worlds[i - 1]) runs.push([w, i, 0]); runs[runs.length - 1][2]++; });
    for (const [w, at, len] of runs) { places.push(w === 'meadow' ? visit[v++ % visit.length] : w); first.push(at); }
  }
  first.push(n);
  const rv = places.indexOf('river'), base = Math.max(GAP, (minW - LEAD - TAIL - RIVER) / Math.max(1, n - 1));
  const pl = i => { let k = 0; while (first[k + 1] <= i && k < places.length - 1) k++; return k; }, y = i => { const p = PLACE[places[pl(i)]]; return p.y + Math.sin(i * 1.15) * p.a; };
  // the bridge stands between two badges of about the same height, near the middle of its place
  let bi = -1, best = 1e9;
  if (rv >= 0) for (let i = first[rv]; i < Math.min(n - 1, first[rv + 1]); i++) { const c = Math.abs(y(i) - y(i + 1)) + Math.abs(i + 0.5 - (first[rv] + first[rv + 1]) / 2) * 26; if (c < best) { best = c; bi = i; } }
  const nodes = []; let x = LEAD; for (let i = 0; i < n; i++) { nodes.push({ x, y: y(i) }); x += base + (i === bi ? RIVER : 0); }
  W = nodes[n - 1].x + TAIL;
  const gate = { x: W - (end === 'light' || end === 'hot' ? 100 : 142), y: 232 }, knots = [{ x: -40, y: nodes[0].y + 6 }];
  let bridge = null;
  nodes.forEach((p, i) => { knots.push({ ...p, node: i }); if (i === bi) { const q = nodes[i + 1]; bridge = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 - 16 }; knots.push(bridge); } });
  knots.push(end === 'light' || end === 'hot' ? { x: W + 40, y: 244 } : { ...gate, up: 1 });
  // the road as points: for the kart's drive, and to keep the props off it
  const pts = [], stop = []; let d = `M${n1(knots[0].x)} ${n1(knots[0].y)}`, len = 0;
  for (let i = 1; i < knots.length; i++) {
    // the last bend turns up into the gate
    const a = knots[i - 1], b = knots[i], mx = b.up ? a.x + 120 : (a.x + b.x) / 2, nx = b.up ? b.x : mx, ny = b.up ? b.y + 130 : b.y; d += `C${n1(mx)} ${n1(a.y)} ${n1(nx)} ${n1(ny)} ${n1(b.x)} ${n1(b.y)}`;
    for (let k = i > 1 ? 1 : 0; k <= 24; k++) { const t = k / 24, u = 1 - t, X = u * u * u * a.x + 3 * u * t * (u * mx + t * nx) + t * t * t * b.x, Y = u * u * (u + 3 * t) * a.y + 3 * u * t * t * ny + t * t * t * b.y, q = pts[pts.length - 1]; if (q) len += Math.hypot(X - q.x, Y - q.y); pts.push({ x: X, y: Y, s: len }); }
    if (b.node != null) stop[b.node] = len;
  }
  const xs = places.map((_, i) => (i ? (nodes[first[i]].x + nodes[first[i] - 1].x) / 2 : -60)); xs.push(end === 'light' ? W + 60 : W - 285);
  return { world, W, nodes, pts, stop, d, bridge, places, xs, end, gate };
}
// the point of the road s units from its start; the kart waits PARK units before a badge
export const PARK = 92;
export function roadAt(plan, s) { const p = plan.pts; let i = 1; while (i < p.length - 1 && p[i].s < s) i++; const a = p[i - 1], b = p[i], t = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1))); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }

const KERB = ['#ff6467', '#ff9d55', '#ffd24d', '#8fd14f', '#4aa8e8', '#9a74d6'];
function road(plan) {
  const s = (w, c, x = '') => `<path d="${plan.d}" fill="none" stroke="${c}" stroke-width="${w}"${x}/>`, B = 26;
  return `<g transform="translate(0 7)">${s(70, INK, ' opacity=".16"')}</g>` + s(76, '#f3dba0') + `<g transform="translate(0 4)">${s(64, INK)}</g>` + s(64, INK) + KERB.map((c, i) => s(58, c, ` stroke-dasharray="${B} ${B * 5}" stroke-dashoffset="${-B * i}"`)).join('') + s(58, INK, ` stroke-dasharray="2.6 ${n1(B - 2.6)}"`)
    + s(45, INK) + s(40, '#777688') + s(35, '#fff1d0') + s(31.6, '#777688') + s(4.6, '#fff1d0', ' stroke-dasharray="15 15" stroke-linecap="round"');
}
function river({ x, y }, p) {
  const w = (k, dx = 0) => { const X = x + dx; return `M${X - 16 * k} 108C${X + 34 - 20 * k} 150 ${X - 10 - 34 * k} 180 ${X - 40 * k} ${y}C${X + 8 - 44 * k} ${y + 60} ${X - 46 - 48 * k} 340 ${X - 20 - 58 * k} 404H${X - 20 + 58 * k}C${X - 46 + 48 * k} 340 ${X + 8 + 44 * k} ${y + 60} ${X + 40 * k} ${y}C${X - 10 + 34 * k} 180 ${X + 34 + 20 * k} 150 ${X + 16 * k} 108z`; };
  return F(w(1.28), p.grass[2]) + P(w(1.1), '#f3dba0', 3) + F(w(0.98), '#3aa9ea') + F(w(0.8, -3), '#62c8f7')
    + L(`M${x - 14} ${y - 62}q7 -5 14 0M${x - 2} ${y - 46}q7 -5 14 0M${x - 26} ${y + 84}q9 -6 18 0M${x - 4} ${y + 108}q9 -6 18 0M${x - 46} ${y + 132}q9 -6 18 0`, '#e4f8ff', 3.4) + at(x + 8, y + 88, 1, P('M-10 0A10 5 0 1 0 9 -2L0 0z', '#4fb85a', 2.4) + O(-3, -4, 3.4, '#ff94bd', 2)) + at(x - 58, y + 116, 0.8, P('M-10 0A10 5 0 1 0 9 -2L0 0z', '#4fb85a', 2.4));
}
function bridge(plan) {
  const { x, y } = plan.bridge, R = 78, q = plan.pts.filter(p => p.x > x - R && p.x < x + R), line = dy => q.map((p, i) => `${i ? 'L' : 'M'}${n1(p.x)} ${n1(p.y + dy)}`).join('');
  const posts = [-72, -48, -24, 0, 24, 48, 72].map(d => { const p = plan.pts.reduce((a, b) => (Math.abs(b.x - x - d) < Math.abs(a.x - x - d) ? b : a)); return [x + d, p.y]; });
  const rail = dy => L(line(dy - 15), INK, 9) + L(line(dy - 15), '#f0b878', 4) + posts.map(([X, Y]) => P(`M${n1(X - 4)} ${n1(Y + dy + 4)}V${n1(Y + dy - 20)}q4 -6 8 0V${n1(Y + dy + 4)}z`, '#d99a5b', 2.8)).join('');
  const yl = q[0].y, yr = q[q.length - 1].y;
  return {
    under: P(`${line(24)}L${x + R + 6} ${yr + 66}H${x + 46}Q${x + 40} ${y + 44} ${x} ${y + 42}Q${x - 40} ${y + 44} ${x - 46} ${yl + 66}H${x - R - 6}z`, '#b8743f', 3.4) + L(`M${x - 44} ${yl + 52}Q${x - 34} ${y + 38} ${x} ${y + 37}Q${x + 34} ${y + 38} ${x + 44} ${yr + 52}`, '#e8ad6c', 3) + L(`M${x - 70} ${yl + 46}v12M${x - 60} ${yl + 44}v14M${x + 62} ${yr + 44}v14M${x + 72} ${yr + 46}v12`, '#8a5232', 3),
    over: L(line(0), INK, 66).replace(/linecap="round"/, 'linecap="butt"') + L(line(0), '#e2a666', 59).replace(/linecap="round"/, 'linecap="butt"') + `<path d="${line(0)}" fill="none" stroke="#a8683a" stroke-width="59" stroke-dasharray="2.4 10.6"/>` + L(line(-8), '#f4c890', 3) + rail(-26) + rail(30)
  };
}
function sea(x0, x1, p) {
  const a = Math.max(-60, x0) + (x0 < 0 ? 0 : 46), b = x1 - 40, m = (a + b) / 2, r = rng(91), sy = 176; let shore = '', x = b - 30, s = '';
  while (x > a + 60) { const k = 34 + r() * 24; shore += `q${n1(-k / 2)} ${n1(7 + r() * 5)} ${n1(-k)} 0`; x -= k; }
  const body = dy => `M${a} 111H${b}Q${b - 6} ${sy - 12 + dy} ${b - 30} ${sy + dy}${shore}Q${a + (x0 < 0 ? 0 : 22)} ${sy + dy} ${a} 111z`;
  s += F(body(16), '#f7cf80') + F(body(7), '#ffffff') + F(body(2), '#5ccdf5') + `<path d="${body(-24)}" fill="#35aeea"/>` + F(`M${a} 111H${b}V119H${a}z`, '#1f93d6') + L(`M${a} 110.4H${b}`, '#d9f4ff', 2.4);
  for (let i = 0; i < (b - a) / 55; i++) { const X = a + 40 + r() * (b - a - 90), Y = 128 + r() * 30; s += L(`M${n1(X)} ${n1(Y)}q7 -5 14 0t14 0`, '#d9f6ff', 2.8); }
  for (let i = 0, k = Math.max(1, Math.round((b - a) / 420)); i < k; i++) s += at(a + (i + 0.5) / k * (b - a) + 30, 140 + (i % 2) * 10, 0.86, PROP.boat.f(r));
  return s;
}
// all props: big ones spread evenly on whichever side of the road has room, small ones fill the rest
function dress(plan, p) {
  const r = rng(4242 + plan.nodes.length * 7 + plan.places[0].length), put = [], { pts, nodes, W } = plan;
  const lim = (a, b) => { let t = 999, m = -999; for (const q of pts) if (q.x > a - 26 && q.x < b + 26) { t = Math.min(t, q.y - 42); m = Math.max(m, q.y + 44); } for (const q of nodes) if (q.x + 58 > a && q.x - 58 < b) { t = Math.min(t, q.y - 60); m = Math.max(m, q.y + 76); } if (plan.bridge && Math.abs((a + b) / 2 - plan.bridge.x) < 84 + (b - a) / 2) return [-1, 999]; return [t, m]; };
  const free = (x, y, w, h, k) => !put.some(o => Math.abs(o.x - x) < (o.w + w) * k && (Math.abs(o.y - y) < 34 || (y > o.y ? y - h < o.y - o.h * 0.12 : o.y - o.h < y - h * 0.12)));
  const tryPut = (name, x, up, sea, k, soft) => {
    const o = PROP[name], s = o.w < 45 ? 0.95 + r() * 0.25 : 0.94 + r() * 0.16, w = o.w * s, h = o.h * s, [t, m] = lim(x - w / 2, x + w / 2);
    if (name === 'reeds' && (!plan.bridge || Math.abs(x - plan.bridge.x) > 150)) return false;
    const lo = sea ? 204 : edgeY(x) + 12, ys = up ? [Math.min(t, lo + 70), lo + (t - lo) * r(), h + 6] : [Math.max(m + h, 398 - r() * 14), m + h, 404 + (soft ? h * 0.22 : 0)];
    for (const y of ys) { if (up ? y - h < 5 || y < lo - 0.5 || y > t || (sea && name === 'palm' && y < 200) : y < m + h - (soft ? h * 0.1 : 0) || y > 404 + (soft ? h * 0.25 : 0)) continue; if (x - w / 2 < 6 || x + w / 2 > W - (Math.abs(y - plan.gate.y) < 200 && plan.end !== 'hot' && plan.end !== 'light' ? 262 : 170)) continue; if (!free(x, y, w, h, k)) continue; put.push({ name, x, y, w, h, s, flip: r() < 0.5 && !/castle|house|mill/.test(name) ? -1 : 1 }); return true; }
    return false;
  };
  plan.places.forEach((pn, i) => {
    const q = PLACE[pn], a = Math.max(0, plan.xs[i]) + 16, b = Math.min(W, plan.xs[i + 1]) - 16, len = b - a, sea = pn === 'beach', nb = Math.max(2, Math.round(len / 118));
    for (let k = 0; k < nb; k++) { const name = q.big[k % q.big.length], x = a + (k + 0.5) / nb * len; for (let j = 0; j < 22; j++) { const X = x + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 11; if (X < a || X > b) continue; if (tryPut(name, X, j % 4 < 2, sea, 0.44, 0) || tryPut(name, X, j % 4 >= 2, sea, 0.44, 0)) break; } }
    for (let k = 0; k < len / 15; k++) tryPut(q.small[(r() * q.small.length) | 0], a + r() * len, r() < 0.5, sea, 0.5, 1);
  });
  put.sort((a, b) => a.y - b.y);
  return put.map(o => ({ x: o.x, w: o.w, y: o.y, svg: at(o.x, o.y, o.s, PROP[o.name].f(r, p), o.flip) }));
}
function ground(plan, p) {
  const { W, places, xs } = plan, r = rng(77); let top = `M-60 ${n1(edgeY(-60))}`, rim = ''; for (let x = -40; x <= W + 60; x += 20) top += `L${x} ${n1(edgeY(x))}`; rim = top; top += `L${W + 60} 410H-60z`;
  const patch = (a, b, c) => F(`M${a} 90C${a + 50} 180 ${a - 50} 270 ${a + 20} 410H${b + 20}C${b - 50} 270 ${b + 50} 180 ${b} 90z`, c);
  const out = [[-1e4, 1e5, F(top, p.grass[0]) + L(rim, p.grass[1], 7)]], add = (x, w, svg) => out.push([x - w, x + w, svg]);
  const deco = (a, b, c, l) => { for (let k = 0; k < (b - a) / 62; k++) { const x = a + r() * (b - a), y = 145 + r() * 245, w = 16 + r() * 30; add(x, w, O(x, y, w, k % 3 ? c : l, 0, w * 0.2)); } };
  places.forEach((pn, i) => {
    const a = xs[i], b = xs[i + 1];
    if (pn === 'forest') { out.push([a - 60, b + 60, `<g clip-path="url(#g)">${patch(a, b, p.wood)}</g>`]); for (let x = Math.max(-20, a) + 10, k = 0; x < Math.min(b, W - 190); x += 25 + r() * 14, k++) add(x, 40, at(x, edgeY(x) + 8 + r() * 6, 0.5 + r() * 0.16, PROP[k % 3 === 1 ? 'oak' : 'pine'].f(r, p))); deco(a, b, p.pine[1] + '66', p.grass[0]); }
    else if (pn === 'snow' || pn === 'sunset') {
      // the ground of that world, and its trees along the far edge
      const sn = pn === 'snow', [c, l, d] = sn ? ['#eef5fd', '#ffffff', '#d3e2f5'] : ['#f9cf7c', '#ffe3a4', '#efb45c'];
      out.push([a - 60, b + 60, `<g clip-path="url(#g)">${patch(a, b, d) + patch(a + 8, b - 8, c)}</g>`]); deco(a + 40, b - 40, d, l);
      for (let x = Math.max(0, a) + 34, k = 0; x < Math.min(b - 24, W - 200); x += 38 + r() * 40, k++) add(x, 40, at(x, edgeY(x) + 8 + r() * 4, 0.42 + r() * 0.16, PROP[sn ? 'snowpine' : k % 3 === 2 ? 'duskpalm' : 'bloom'].f(r, p)));
    }
    else if (pn === 'beach') { out.push([a - 60, b + 60, `<g clip-path="url(#g)">${patch(a, b, '#f7cf80') + patch(a + 9, b - 9, '#ffe3a3')}</g>`]); deco(a + 40, b - 40, '#f7d188', '#fff0c4'); out.push([a - 60, b + 60, sea(a, b, p)]); }
    else { deco(a, b, p.grass[2], p.grass[1]); for (let x = Math.max(0, a) + 30; x < Math.min(b, W - 200); x += 70 + r() * 90) add(x, 40, at(x, edgeY(x) + 7, 0.42 + r() * 0.12, PROP[r() < 0.7 ? 'oak' : 'bush'].f(r, p))); }
  });
  return out;
}
// the whole road picture as tiles: [{ x, w, svg }] in units, already mirrored for right-to-left
export function mapScene(plan, rtl) {
  const p = PAL[plan.world], { W, gate, end } = plan, items = dress(plan, p), br = plan.bridge && bridge(plan), r = rng(5);
  const back = ground(plan, p), wet = plan.bridge ? river(plan.bridge, p) + br.under : '', way = road(plan) + (br ? br.over : '');
  let fin = '';
  if (end === 'castle' || end === 'wheel') {
    // the road ends at a gate: the castle, or the fair's big tent with the wheel behind it
    fin = end === 'castle' ? at(gate.x, gate.y + 14, 0.98, PROP.castle.f(r, p)) : at(gate.x + 52, gate.y - 30, 0.94, PROP.wheel.f(r, p)) + at(gate.x - 10, gate.y + 26, 1.2, PROP.big_top.f(r, p));
    fin += at(gate.x + 62, gate.y + 52, 1, PROP.flowers.f(r)) + at(gate.x + 112, gate.y + 60, 1.05, PROP.bush.f(r, p)) + at(gate.x + 84, gate.y + 128, 1.12, PROP.stall.f(r)) + at(gate.x + 30, gate.y + 158, 1.1, PROP.balloons.f()) + at(gate.x + 118, gate.y + 160, 1, PROP.flowers.f(r));
  } else fin = end === 'light' ? at(gate.x, gate.y - 40, 1.15, PROP.light.f()) + at(gate.x - 60, gate.y + 150, 1.1, PROP.sandcastle.f()) + at(gate.x + 30, gate.y + 158, 1, PROP.parasol.f())
    : at(gate.x - 6, gate.y - 74, 1.25, PROP.hot.f(r)) + at(gate.x + 62, gate.y - 116, 0.7, PROP.hot.f(r)) + at(gate.x - 30, gate.y + 150, 1.05, PROP.house.f(r, p));
  const n = Math.max(1, Math.round(W / 1100)), w = Math.ceil(W / n), tiles = [];
  for (let i = 0; i < n; i++) {
    const a = i * w, body = back.filter(o => o[1] > a && o[0] < a + w).map(o => o[2]).join('') + wet + items.filter(o => o.y < 300).filter(o => o.x + o.w > a - 30 && o.x - o.w < a + w + 30).map(o => o.svg).join('') + way + items.filter(o => o.y >= 300 && o.x + o.w > a - 30 && o.x - o.w < a + w + 30).map(o => o.svg).join('') + (i === n - 1 || a + w > W - 320 ? fin : '');
    tiles.push({ x: rtl ? W - a - w : a, w, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${a} 0 ${w} 400" width="${w}" height="400" preserveAspectRatio="none"><defs><clipPath id="g"><path d="M-60 121H${W + 60}V410H-60z"/></clipPath></defs>${rtl ? `<g transform="translate(${2 * a + w} 0) scale(-1 1)">${body}</g>` : body}</svg>` });
  }
  return tiles;
}

// ---------- behind the road: clouds and three rows of hills, each a strip that repeats ----------
const SKYW = 1500;
const CLOUDS = [
  [[330, 300, 120], [690, 300, 125], [430, 190, 120], [600, 170, 135], [510, 110, 95], [215, 355, 85], [810, 360, 90], [390, 335, 115], [640, 330, 120], [520, 300, 130], [120, 400, 52], [905, 402, 50]],
  [[250, 330, 100], [420, 260, 120], [560, 300, 110], [720, 330, 105], [350, 350, 95], [500, 355, 105], [640, 365, 95], [150, 390, 62], [840, 385, 70], [925, 415, 38]],
  [[400, 340, 90], [520, 290, 110], [640, 350, 90], [480, 380, 80], [580, 385, 80], [310, 405, 48], [730, 405, 50]]
];
// the game's own cumulus (sky.js), as SVG
const cloud = (k, x, y, s, id) => `<g transform="translate(${x} ${y}) scale(${s})" clip-path="url(#f)">` + CLOUDS[k].map(([X, Y, r]) => O(X, Y, r, '#d3dcf9') + O(X - r * 0.08, Y - r * 0.12, r * 0.9, '#edf1ff') + O(X - r * 0.13, Y - r * 0.22, r * 0.8, '#fff')).join('') + '</g>';
const strip = (h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SKYW} ${h}" width="${SKYW}" height="${h}" preserveAspectRatio="none"><defs><clipPath id="f"><path d="M0 0H1024V452H0z"/></clipPath><linearGradient id="u" x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stop-color="#becbf6" stop-opacity="0"/><stop offset="1" stop-color="#becbf6" stop-opacity=".8"/></linearGradient></defs>${body}</svg>`;
function hills([body, rim, dark], row, seed, h, foot, trees) {
  const r = rng(seed), wrap = f => f(0) + f(-SKYW) + f(SKYW); let s = '';
  row.forEach(([x, w, t], i) => s += wrap(o => {
    const X = x + o; if (X + w < 0 || X - w > SKYW) return '';
    const q = rng(seed + i * 31), dome = (dx, dt) => `M${X - w + dx} ${h}C${X - w * 0.78} ${t + (h - t) * 0.2 + dt} ${X - w * 0.4} ${t + dt} ${X} ${t + dt}S${X + w * 0.78} ${t + (h - t) * 0.2 + dt} ${X + w - dx} ${h}z`;
    let g = F(dome(0, 0), rim) + F(dome(9, 6), body);
    for (let k = 0; k < 3; k++) g += O(X - w * 0.45 + k * w * 0.42, t + 26 + k % 2 * 16, w * (0.1 + q() * 0.06), k % 2 ? rim : dark, 0, 3.4);
    for (let k = 0; k < trees; k++) { const dx = (q() - 0.5) * 1.2, tx = X + dx * w, ty = t + 5 + (h - t) * Math.pow(Math.abs(dx), 2.4) * 0.9 + q() * 12, S = Math.min(7 + q() * 4, ty / 2.6); g += F(`M${n1(tx - 1.4)} ${n1(ty)}h2.8v${-S}h-2.8z`, foot) + O(tx, ty - S * 1.5, S, foot) + O(tx - S * 0.2, ty - S * 1.7, S * 0.62, dark); }
    return g;
  }));
  return strip(h, s);
}
// each layer: its strip, height, top (units, on the road's scale) and how fast it follows the road
export function mapSky(world) {
  const p = PAL[world], [a, b, c] = p.hills;
  const mixD = { letter: ['#4aa36e', '#3f9a55'], word: ['#6e93c4', '#46a077'], number: ['#c98a3a', '#8aa03a'] }[world];
  return {
    css: `linear-gradient(${p.sky[0]} 0,${p.sky[1]} 30%,${p.sky[2]} 48%,${p.grass[0]} 48.1%)`, W: SKYW,
    layers: [
      { k: 0.04, y: -84, h: 220, svg: strip(220, cloud(0, 60, 50, 0.32) + cloud(1, 520, 10, 0.2) + cloud(2, 780, 64, 0.34) + cloud(0, 1090, 26, 0.36) + cloud(2, 380, 110, 0.2)) },
      { k: 0.1, y: 12, h: 130, svg: hills(a, [[120, 250, 22], [520, 300, 6], [930, 260, 26], [1290, 270, 10]], 5, 130, a[2], 0) },
      { k: 0.2, y: 42, h: 100, svg: hills(b, [[300, 230, 14], [690, 220, 24], [1060, 250, 8], [1430, 210, 26]], 9, 100, mixD[0], 3) },
      { k: 0.34, y: 74, h: 70, svg: hills(c, [[60, 190, 16], [360, 200, 6], [640, 170, 20], [900, 190, 8], [1190, 200, 18], [1400, 160, 8]], 13, 70, mixD[1], 4) }
    ]
  };
}

// ---------- icons (48 x 48, inked) ----------
const I = (b, v = '0 0 48 48') => `<svg viewBox="${v}" aria-hidden="true">${b}</svg>`;
const apple = (x = 24, y = 28, s = 1, c = ['#ff5470', '#d9304f']) => at(x, y, s, P('M0 -9C-5 -15 -17 -13 -17 1C-17 12 -9 18 -4 18C-2 18 -1 17 0 17C1 17 2 18 4 18C9 18 17 12 17 1C17 -13 5 -15 0 -9z', c[0], 2.8) + F('M6 -11.4Q15.6 -10.6 15.6 1Q15.6 10 9 15Q3 17.4 2.6 16Q13 6 6 -11.4z', c[1]) + O(-9, -3, 2.6, '#ffffffcc', 0, 4.6) + L('M0 -9Q0 -15 3 -19', INK, 3.2) + P('M3 -14Q8 -22 15 -18Q11 -11 3 -14z', '#6fcf57', 2.4));
const star = (x, y, r, f = '#ffd23f', w = 2.8) => P('M' + Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, q = i % 2 ? r * 0.5 : r; return `${n1(x + Math.sin(a) * q)} ${n1(y - Math.cos(a) * q)}`; }).join('L') + 'z', f, w);
const plus = 'M18 6H30V18H42V30H30V42H18V30H6V18H18z';
export const MAPICON = {
  mailbox: I(P('M20 28H28V45H20z', '#c98b62') + P('M5 30V17Q5 8 14 8H36Q43 9 43 17V30z', '#ff5c7a') + F('M34 9.6H36Q41.4 10.6 41.4 17V28.4H33z', '#d93a62') + P('M5 30V17Q5 8 13 8Q22 8 22 17V30z', '#ffe3ea') + P('M8 20H19V25H8z', '#6b4a7a', 2.4) + P('M31 16V3H41V9H34V16z', '#ffd23f', 2.6)),
  shapes: I(P('M6 15H15Q12 5 20 5Q28 5 25 15H34V24Q43 21 43 28.5Q43 36 34 33V43H24Q27 34 20 34Q13 34 16 43H6V32Q14 35 14 28.500Q14 22 6 25z', '#4cc96a') + F('M29 16.6H32.4V26Q41 23 41.4 28.500Q41 34 32.4 31V41.400H27z', '#2fa552') + L('M10 19.500H18', '#d4fbc4', 3)),
  sound: I(P('M17 35V9L41 4V30', 'none', 7.6) + L('M17 34V10L41 5V29', '#8a5cf6', 3.4) + P('M15 8L43 2.500V12L15 17.500z', '#8a5cf6') + O(12, 36, 7.600, '#ff5c7a', 3, 6.4) + O(36, 31, 7.600, '#ff5c7a', 3, 6.4) + O(10, 34.500, 2.2, '#ffffffbb') + O(34, 29.500, 2.2, '#ffffffbb')),
  back: I(P('M20 8L4 22L20 36V28H30Q36 28 36 34V41H44V32Q44 16 30 16H20z', '#5db8ff') + L('M11 21L17 15.600', '#d9f2ff', 3)),
  number: I(apple()),
  add: I(P(plus, '#4cc96a') + F('M28.400 7.600V19.600H40.400V28.400H30L28.400 40.400H25V24z', '#2fa552', 0.55) + L('M21.500 10V20.500H10', '#d4fbc4', 3)),
  sub: I(P('M6 17H42V31H6z', '#ff9a3d') + F('M7.600 25H40.400V29.400H7.600z', '#e0741c') + L('M11 21.400H26', '#ffe2bd', 3)),
  ntrain: I(P('M2 17H14V32H2z', '#3da5ff', 2.8) + P('M18 17H30V32H18z', '#ffb02e', 2.8) + P('M34 17H46V32H34z', '#ff5c7a', 2.8) + L('M14 28H18M30 28H34', INK, 3) + [5, 11, 21, 27, 37, 43].map(x => O(x, 35, 3.2, '#57527a', 2.2)).join('')),
  bridge: I(P('M3 25Q24 8 45 25V42H37Q36 29 24 29Q12 29 11 42H3z', '#e8ad6c') + L('M13 18V26M24 14.500V24M35 18V26', '#a86a3c', 3) + L('M4 21Q24 3 44 21', '#ff5c7a', 4)),
  div: I(P('M6 19.500H42V28.500H6z', '#22b8a6') + O(24, 9.500, 4.600, '#22b8a6', 3) + O(24, 38.500, 4.600, '#22b8a6', 3) + L('M11 22.300H26', '#c4f5ec', 3)),
  mul: I(`<g transform="rotate(45 24 24)">${P(plus, '#8a5cf6') + F('M28.400 7.600V19.600H40.400V28.400H30L28.400 40.400H25V24z', '#6a3fd0', 0.6) + L('M21.500 10V20.500H10', '#dccfff', 3)}</g>`),
  houses: I(P('M31 6H38V18H31z', '#c98b62') + P('M9 22H39V43H9z', '#fff0d8') + F('M30 24H37.500V41.500H30z', '#ecd0b8') + P('M3 24L24 5L45 24Q24 29 3 24z', '#ff5c7a') + P('M19 43V33a5 5 0 0 1 10 0V43z', '#a86a3c', 2.8)),
  swap: I(P('M5 19Q8 6 23 6Q32 6 37 11L42 6V21H27L32 16Q28 13 23 13Q14 13 12 19z', '#5db8ff') + P('M43 29Q40 42 25 42Q16 42 11 37L6 42V27H21L16 32Q20 35 25 35Q34 35 36 29z', '#ff9a3d')),
  choir: I(P('M15 24L31 40L26 44Q12 42 5 45Q7 36 15 24z', 'none', 0) + P('M19 21L27 29L9 44Q5 44 4 40z', '#57527a') + O(30, 17, 12.500, '#ffd23f', 3) + L('M22 12L36 26M20 18L30 28M28 6L41 19', '#d99a1c', 2.2) + O(25, 11, 2.8, '#ffffffcc')),
  madd: I(O(38, 32, 7.500, '#8fd14f', 2.8) + O(28, 30, 8, '#4cc96a', 2.8) + O(17, 24, 11.500, '#8fd14f', 3) + O(13, 23, 3, INK) + O(21, 23, 3, INK) + O(12, 22, 1.1, '#fff') + O(20, 22, 1.1, '#fff') + L('M14 29q3 3 6 0M12 13L9 6M21 13L24 6', INK, 2.6) + O(9, 6, 2.4, '#ff5c7a') + O(24, 6, 2.4, '#ff5c7a')),
  train: I(P('M8 10H20V34H8z', '#ff5c7a') + P('M5 6H23V11H5z', '#d93a62') + P('M20 19H42V34H20z', '#5db8ff') + P('M32 8H40L38 19H34z', '#57527a') + P('M11.500 15H17V22H11.500z', '#fff0d8', 2.4) + F('M21.500 28H40.500V32.500H21.500z', '#2f8fd6') + [12, 25, 37].map(x => O(x, 37, 6, '#ffd23f', 3) + O(x, 37, 1.8, INK)).join('')),
  baskets: I(L('M10 24Q10 5 24 5Q38 5 38 24', INK, 7) + L('M10 24Q10 5 24 5Q38 5 38 24', '#c98b62', 2.4) + apple(18, 20, 0.5) + apple(31, 20, 0.5, ['#8fd14f', '#5fae33']) + P('M4 22H44L38 43H10z', '#e8ad6c') + F('M36 23.500H42L36.800 41.500H31z', '#c98b62') + L('M8 30H40M14 23.500L17 41M24 23.500V41M34 23.500L31 41', '#a86a3c', 2.2)),
  review: I(L('M24 34Q20 40 25 46', INK, 2.6) + O(24, 19, 15, '#ff5c7a', 3, 17) + F('M31 5.500Q37.400 10 37.400 19Q37 30 27 34Q37 20 31 5.500z', '#d93a62') + O(17, 12, 3.4, '#ffffffcc', 0, 5.4) + P('M20.500 38L24 34.500L27.500 38z', '#ff5c7a', 2.6)),
  zoo: I(Array.from({ length: 9 }, (_, i) => O(24 + Math.sin(i * TAU / 9) * 13, 25 - Math.cos(i * TAU / 9) * 13, 8.600, INK)).join('') + Array.from({ length: 9 }, (_, i) => O(24 + Math.sin(i * TAU / 9) * 13, 25 - Math.cos(i * TAU / 9) * 13, 5.900, '#e07b2c')).join('') + O(24, 26, 13, '#ffc566', 2.6) + O(19, 24.500, 2.6, INK, 0, 3.4) + O(29, 24.500, 2.6, INK, 0, 3.4) + O(18.300, 23.300, 1, '#fff') + O(28.300, 23.300, 1, '#fff') + F('M21.500 29H26.500L24 31.800z', INK) + L('M24 31.500q-2 3 -4.500 1.800M24 31.500q2 3 4.500 1.800', INK, 1.8)),
  gift: I(P('M7 21H41V44H7z', '#8a5cf6') + F('M31 22.500H39.500V42.500H31z', '#6a3fd0') + P('M4 13H44V23H4z', '#a98bff') + P('M19.500 13H28.500V44H19.500z', '#ffd23f') + P('M24 13Q10 13 11 6Q14 0 24 13Q34 0 37 6Q38 13 24 13z', '#ffd23f')),
  target: I(O(24, 24, 20, '#ff5c7a', 3) + O(24, 24, 13.500, '#fff') + O(24, 24, 7.500, '#ff5c7a') + O(24, 24, 2.6, '#fff')),
  lock: I(L('M15 23V15a9 9 0 0 1 18 0V23', INK, 9) + L('M15 23V15a9 9 0 0 1 18 0V23', '#d9d4ee', 4) + P('M8 21H40V43H8z', '#ffc83d') + F('M31 22.500H38.500V41.500H31z', '#e8a01f') + O(24, 30, 3.600, INK) + F('M22.400 31H25.600L26.600 38H21.400z', INK))
};
MAPICON.home = MAPICON.houses; MAPICON.market = MAPICON.baskets;
MAPICON.sea = I(P('M23 30V5Q40 16 42 30z', '#fff') + P('M19 30V10Q8 18 6 30z', '#ff5c7a') + P('M4 32H44Q40 42 35 43H13Q7 41 4 32z', '#c98b62') + L('M3 45q5 -4 10 0t10 0t11 0t11 0', '#35aeea', 4));
MAPICON.sky = I(O(31, 17, 10, '#ffd23f', 3) + L('M31 2V4M44 17H46M41 7L42 6', '#ff9a3d', 3.4) + puff([[14, 32, 8.500], [25, 28, 10.500], [35, 33, 7.500], [24, 35, 7]], ['#c3d0f7', '#ffffff', '#ffffff'], 2.8));

// ---------- the home cards: a small scene each, 160 x 200, the bottom always in view ----------
const win = b => `<svg class="scene" viewBox="0 0 160 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><clipPath id="hf"><path d="M0 0H1024V452H0z"/></clipPath></defs>${b}</svg>`;
const HS = p => F('M-60 0H220V200H-60z', p[1]) + F('M-60 78H220V140H-60z', p[2], 0.75);
const cl = (k, x, y, s) => cloud(k, x, y, s).replace('#f)', '#hf)');
const rays = (x, y, c) => Array.from({ length: 12 }, (_, i) => { const a = i * TAU / 12, b = a + TAU / 28; return F(`M${x} ${y}L${n1(x + Math.cos(a) * 260)} ${n1(y + Math.sin(a) * 260)}L${n1(x + Math.cos(b) * 260)} ${n1(y + Math.sin(b) * 260)}z`, c, 0.3); }).join('');
const block = (x, y, s, c, d, t = '') => P(`M${x} ${y}h${s}v${s}h${-s}z`, c, 3) + F(`M${x + s * 0.8} ${y + 1.5}H${x + s - 1.5}V${y + s - 1.5}H${x + s * 0.8}z`, d) + P(`M${x} ${y}l6 -8h${s}l-6 8z`, '#fff3d8', 3) + P(`M${x + s} ${y}l6 -8v${s}l-6 8z`, d, 3) + (t ? `<text x="${x + s * 0.44}" y="${y + s * 0.74}" text-anchor="middle" font-weight="800" font-size="${s * 0.72}" fill="#fff">${t}</text>` : '');
export const HUBART = {
  letter: () => win(HS(PAL.letter.sky) + rays(80, 110, '#fff') + cl(0, -40, 26, 0.13) + cl(1, 92, 2, 0.1) + F('M-60 128Q-10 96 50 118T170 104T220 118V200H-60z', '#8adba0') + F('M-60 146Q20 116 90 138T220 130V200H-60z', '#86d862') + L('M-60 146Q20 116 90 138T220 130', '#b2ec83', 4) + at(10, 146, 0.62, PROP.oak.f(() => 0.1, PAL.letter)) + at(150, 142, 0.56, PROP.oak.f(() => 0.5, PAL.letter)) + at(18, 186, 0.9, PROP.flowers.f(rng(8))) + at(146, 180, 0.85, PROP.shrooms.f(() => 0, PAL.letter))),
  word: () => win(HS(PAL.word.sky) + rays(80, 110, '#fff') + cl(2, 70, 6, 0.14) + cl(1, -46, 30, 0.12) + F('M-60 126Q0 100 70 116T220 108V200H-60z', '#a7c9e8') + F('M-60 144Q30 122 100 138T220 132V200H-60z', '#8edb84') + L('M-60 144Q30 122 100 138T220 132', '#baf0a2', 4) + at(146, 142, 0.6, PROP.oak.f(() => 0.1, PAL.word))),
  number: () => win(HS(PAL.number.sky) + rays(80, 100, '#fff') + cl(0, 70, 4, 0.12) + F('M-60 128Q0 104 70 120T220 110V200H-60z', '#f0c272') + F('M-60 146Q30 126 100 140T220 134V200H-60z', '#c8dc5c') + L('M-60 146Q30 126 100 140T220 134', '#e6f08c', 4) + at(8, 148, 0.64, PROP.oak.f(() => 0.1, PAL.number)) + at(154, 144, 0.56, PROP.oak.f(() => 0.4, PAL.number)) + `<g transform="translate(24 40) rotate(-10) scale(1.05)">${MAPICON.add.replace(/<\/?svg[^>]*>/g, '')}</g><g transform="translate(88 34) rotate(9) scale(1.05)">${MAPICON.sub.replace(/<\/?svg[^>]*>/g, '')}</g>`),
  garage: () => win(F('M-60 0H220V200H-60z', '#7fc4f0') + [0, 1, 2, 3, 4, 5, 6].map(i => L(`M-60 ${12 + i * 21}H220`, '#69b3e4', 3)).join('') + F('M-60 142H220V200H-60z', '#8f8da6') + L('M-60 142H220', INK, 3.4) + F('M-60 144H220V152H-60z', '#a9a7bf') + P('M66 34H126V74H66z', '#d9f2ff', 3.4) + F('M68 58Q82 48 96 58T124 54V72H68z', '#86d862') + L('M96 34V74', INK, 3) + [[32, 100], [136, 104]].map(([x, y]) => O(x, y, 15, '#3f3a55', 3) + O(x, y, 7, '#ffd23f', 2.8)).join('') + at(18, 6, 1, L('M20 24V52M34 28V52', INK, 7) + L('M20 24V52M34 28V52', '#c8c6d8', 3) + O(20, 22, 6, '#c8c6d8', 2.8) + P('M27 22H41V32H27z', '#ff5c7a', 2.8)) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => P(`M${-24 + i * 22} 0V12a11 8 0 0 0 22 0V0z`, i % 2 ? '#fff' : '#ff5c7a', 2.8)).join('') + O(80, 180, 60, '#5b5870', 0, 9)),
  stickers: () => win(F('M-60 0H220V200H-60z', '#a7ecb0') + rays(80, 100, '#fff') + [[18, 44, 9, '#ffd23f'], [142, 40, 8, '#ff94bd'], [14, 104, 6, '#fff'], [148, 98, 6, '#ffd23f']].map(a => star(...a)).join('') + at(80, 150, 1, P('M-66 34V-28Q-34 -40 0 -24Q34 -40 66 -28V34Q34 24 0 38Q-34 24 -66 34z', '#8a5cf6', 3.4) + P('M-59 26V-32Q-30 -42 0 -26V32Q-30 18 -59 26zM59 26V-32Q30 -42 0 -26V32Q30 18 59 26z', '#fff6e3', 3) + F('M0 -24Q12 -32 22 -33V21Q10 24 0 30z', '#e9d9c4') + [[-46, -8, '#ff5c7a'], [-26, 8, '#5db8ff'], [30, 9, '#ffd23f'], [46, -8, '#7fd35f']].map(([x, y, c]) => star(x, y, 8.500, c, 2.4)).join('')))
};
// the number card's own heroes: three apples with the first digits, on a basket
export const hubApples = d => `<svg class="hero apples" viewBox="0 0 160 124" aria-hidden="true">${P('M14 74H146L132 118H28z', '#e8ad6c', 3.4) + F('M118 76H142L129.500 116H110z', '#c98b62') + L('M20 90H140M44 76L50 116M80 76V116M116 76L110 116', '#a86a3c', 2.8)}${[[34, 52, 1.75], [126, 52, 1.75], [80, 46, 1.95]].map(([x, y, s], i) => apple(x, y, s, [['#ff5470', '#d9304f'], ['#8fd14f', '#5fae33'], ['#ffc22e', '#e59a14']][[0, 2, 1][i]])).join('')}${[[33, 66, 38, 0], [127, 66, 38, 2], [80, 61, 42, 1]].map(([x, y, s, i]) => `<text x="${x}" y="${y}" text-anchor="middle" font-weight="800" font-size="${s}" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${d[i]}</text>`).join('')}${P('M8 74H152V84H8z', '#c98b62', 3.4)}</svg>`;
export const hubBlocks = l => `<svg class="blocks" viewBox="${[52, 29, 6][Math.min(3, l.length) - 1]} 0 146 62" aria-hidden="true">${l.slice(0, 3).map((t, i) => block((l.length < 2 ? 98 : l.length < 3 ? 55 : 9) + i * 46, 14, 42, BR[[0, 2, 4][i]], ['#d93a62', '#2f8fd6', '#e0741c'][i], t)).join('')}</svg>`;
export const svgUrl = s => URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
export const KIT = { P, F, L, O, I, at, INK, PROP, PAL, star };
// the board games draw with the same pen (boardbg.js, boardart.js)
export { INK, rng, P, F, L, O, at, puff, shadow, arched, flower, star, apple, cloud, PAL, PROP };
