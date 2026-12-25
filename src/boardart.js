// The drawn things of the board games, inked with the map's pen: the guide's glove, the round buttons, apples, crates and
// baskets, mailbox, parcel, balloon. Pictures used many times are CSS variables (--hand, --apple ...), set once here.
import { INK, P, F, L, O, at, star, apple, flower, MAPICON } from './mapart.js';
import { bgUrl } from './boardbg.js';

const S = (w, h, b, x = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${x}>${b}</svg>`;
const mix = (c, k) => { const n = parseInt(c.slice(1), 16), t = k < 0 ? 0 : 255, a = Math.abs(k); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * a).toString(16).padStart(2, '0')).join(''); };

// the hand of every guide (board games, listening race, first race): a white glove; the tip of its finger is at 36% / 4%
const HAND = S(64, 80, P('M17 46V10.500a6.500 6.500 0 0 1 13 0V33Q35 28.500 40 33Q46 30 49 35.500Q57 34 57 42V51Q57 61 51 67H24Q18 58 11 51Q3 43 6 38Q10 34 17 41z', '#ffffff', 3.6)
  + F('M49 37.500Q55.200 36.500 55.200 42V51Q55 60 50 65.200H40Q50 56 49 37.500z', '#d5cdf0') + F('M17 43.500L19 46V52Q12 47 8 41.500Q12 38 17 43.500z', '#d5cdf0') + L('M30 33V44M40 34V44M49 37V45', INK, 3) + L('M21 12Q21 9.600 23 9', '#c9e6ff', 2.6)
  + P('M20 65H54Q58 65 58 69V74Q58 78 54 78H20Q16 78 16 74V69Q16 65 20 65z', '#ff5c7a', 3.6) + F('M46 66.800H54Q56.200 66.800 56.200 69V74Q56.200 76.200 54 76.200H46z', '#d93a62') + L('M22 70H34', '#ffc3cf', 2.8));

// ---------- the round buttons ----------
export const BOARD_ICON = {
  speaker: S(48, 48, P('M6 18H14L26 8V40L14 30H6z', '#fff', 3.2) + F('M20 15L24.400 11.200V36.800L20 33z', '#e6def8') + L('M32 17Q37 24 32 31M38 11Q47 24 38 37', INK, 7.6) + L('M32 17Q37 24 32 31M38 11Q47 24 38 37', '#fff', 3.2)),
  book: S(48, 48, P('M4 12Q14 7 24 13Q34 7 44 12V39Q34 35 24 41Q14 35 4 39z', '#8a5cf6', 3.2) + P('M8 10Q17 7 24 13V36Q17 31 8 34z', '#fff6e3', 2.8) + P('M40 10Q31 7 24 13V36Q31 31 40 34z', '#fff6e3', 2.8) + L('M12 16Q16 15 20 17.500M12 23Q16 22 20 24.500', '#c9a27e', 2.4) + star(32, 21, 5.600, '#ffd23f', 2)),
  bulb: S(48, 48, L('M24 2V4M7 9L9 11M41 9L39 11M3 24H5M45 24H43', '#ff9a3d', 3.4) + P('M24 8Q38 8 38 21Q38 27 32 32V36H16V32Q10 27 10 21Q10 8 24 8z', '#ffd23f', 3.2) + F('M30 10.500Q36.400 14 36.400 21Q36 26 30.400 31V34.400H27Q33 22 30 10.500z', '#f0a81f') + O(18, 17, 2.8, '#ffffffdd', 0, 4) + P('M17 36H31V40Q31 45 24 45Q17 45 17 40z', '#c8c6d8', 3)),
  skip: S(48, 48, P('M22 10V38L5 24z', '#ff5c7a', 3.4) + P('M39 10V38L22 24z', '#ff5c7a', 3.4) + F('M20.400 26V34.600L9 25z', '#d93a62') + F('M37.400 26V34.600L26 25z', '#d93a62')),
  help: S(48, 48, L('M15 17Q15 8 24 8Q33.500 8 33.500 16.500Q33.500 21 28.500 24Q24.500 26.500 24.500 31', INK, 11) + O(24.500, 40, 5.600, INK) + L('M15 17Q15 8 24 8Q33.500 8 33.500 16.500Q33.500 21 28.500 24Q24.500 26.500 24.500 31', '#8a5cf6', 5.4) + O(24.500, 40, 2.9, '#8a5cf6'))
};
export const FLAME = S(48, 48, P('M10 32Q5 20 17 8Q18 16 23 17Q28 10 25 2Q42 12 40 30Q38 46 24 46Q13 46 10 32z', '#ff7a3d', 3.2) + F('M16 34Q15 26 22 21Q24 27 28 25Q34 33 30 39Q27 43.500 23 43.500Q17 42 16 34z', '#ffd23f') + L('M12.500 26Q12.500 20 16 15', '#ffc9a8', 2.6));

// ---------- things to play with ----------
export const MAIL_COLORS = ['#ff5c7a', '#4aa8f5', '#5cc45a'];
// a mailbox seen from the front, 150 x 200: the mouth opens (.sl), the flag goes up (.fl)
export const mailbox = c => { const d = mix(c, -0.24), l = mix(c, 0.5), w = '#c98b52'; return S(150, 200, `<ellipse cx="78" cy="193" rx="52" ry="7" fill="#1d3a2a" opacity=".22"/>` + P('M64 160H88V193Q76 197 64 193z', w) + F('M78 161.500H86.500V192.500Q82 194 78 194z', '#a4683a')
  + `<g class="fl">${P('M131 104V44H138V104z', '#fff6e3', 2.8) + P('M134 44H149Q147 51 149 60H134z', '#ffd23f', 2.8)}</g>` + `<g class="bx">`
  + P('M8 164V68Q8 6 70 6Q132 6 132 68V164Q132 171 125 171H15Q8 171 8 164z', INK, 3.5) + P('M8 158V68Q8 6 70 6Q132 6 132 68V158Q132 164 126 164H14Q8 164 8 158z', c, 3.5) + F('M104 17Q130.200 30 130.200 68V158Q130 162.200 126 162.200H106Q116 90 104 17z', d) + L('M19 62Q20 26 48 18', l, 6) + L('M17 76V82', l, 6)
  + `<g class="sl"><rect class="hole" x="28" y="41" width="84" height="14" rx="7" fill="#3a1f3f" stroke="${INK}" stroke-width="3.4"/></g><g class="lid">` + P('M24 42Q24 31 35 31H105Q116 31 116 42Q116 46 112 46H28Q24 46 24 42z', mix(c, 0.22), 3.4) + L('M34 37H66', '#ffffffaa', 3.4) + '</g>'
  + P('M29 66H111Q118 66 118 73V150Q118 157 111 157H29Q22 157 22 150V73Q22 66 29 66z', '#fffaf0', 3.4) + F('M24 145H116V150Q116 155.200 111 155.200H29Q24 155.200 24 150z', '#ecdcc0') + '</g>'); };
// a parcel, 160 x 160: brown paper, string with a bow, a stamp; the picture goes on its label
export const PARCEL = S(160, 160, P('M14 10H146Q154 10 154 18V148Q154 157 146 157H14Q6 157 6 148V18Q6 10 14 10z', INK, 4) + P('M14 10H146Q154 10 154 18V141Q154 149 146 149H14Q6 149 6 141V18Q6 10 14 10z', '#eab676', 4) + F('M138 12H146Q152 12 152 18V141Q152 147 146 147H8.600Q8 144 8 139H132Q138 139 138 133z', '#c98b52')
  + L('M80 11V148M7 80H153', INK, 9) + L('M80 12V147M8 80H152', '#ff5c7a', 4.4) + P('M28 24H132Q138 24 138 30V130Q138 136 132 136H28Q22 136 22 130V30Q22 24 28 24z', '#fffaf0', 3.4) + F('M23.700 126H136.300V130Q136.300 134.300 132 134.300H28Q23.700 134.300 23.700 130z', '#ecdcc0')
  + P('M80 16Q58 22 52 11Q50 0 62 2Q74 4 80 16z', '#ff5c7a', 3.4) + P('M80 16Q102 22 108 11Q110 0 98 2Q86 4 80 16z', '#ff5c7a', 3.4) + O(80, 14, 6.500, '#ff8fa5', 3.2)
  + `<g transform="rotate(9 134 32)">${P('M120 16h5a2.500 2.500 0 0 0 5 0h5a2.500 2.500 0 0 0 5 0h6v6a2.500 2.500 0 0 0 0 5v5a2.500 2.500 0 0 0 0 5v7h-6a2.500 2.500 0 0 0 -5 0h-5a2.500 2.500 0 0 0 -5 0h-5v-7a2.500 2.500 0 0 0 0 -5v-5a2.500 2.500 0 0 0 0 -5z', '#ffffff', 2.4)}<rect x="124" y="20.500" width="18" height="19" fill="#5db8ff"/>${star(133, 30, 7, '#ffd23f', 1.8)}</g>`, 'class="pcl" aria-hidden="true"');
// a balloon, 120 x 190, and what is left of it when it pops
export const balloon = c => S(120, 190, L('M60 146Q50 160 60 170T58 188', INK, 3.4) + P('M51 147L60 131L69 147Q60 151 51 147z', c, 3.4) + P('M60 5C92 5 113 31 113 64C113 98 86 128 60 135C34 128 7 98 7 64C7 31 28 5 60 5z', c, 4) + F('M80 10C100 18 111 40 111 64C110 96 86 125 61 133C98 100 100 48 80 10z', mix(c, -0.2)) + `<g fill="#fff" transform="rotate(32 33 34)"><ellipse cx="33" cy="34" rx="8" ry="15" opacity=".92"/><ellipse cx="33" cy="58" rx="4" ry="5" opacity=".92"/></g>` + L('M22 88Q30 104 44 115', mix(c, 0.4), 4), 'class="bl" aria-hidden="true"');
export const POP = S(120, 190, P('M' + Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12, r = i % 2 ? 45 : i % 4 ? 57 : 64; return `${(60 + Math.sin(a) * r * 0.92).toFixed(1)} ${(70 - Math.cos(a) * r).toFixed(1)}`; }).join('L') + 'z', '#ffd23f', 4) + O(60, 70, 39, '#fffaf0', 3.4), 'class="pp" aria-hidden="true"');

const taken = S(48, 48, `<g opacity=".42">${apple(24, 26.5, 1.02)}</g>` + L('M10 12L38 40M38 12L10 40', INK, 9) + L('M10 12L38 40M38 12L10 40', '#ffffff', 4));
const bead = (x, y, c) => S(40, 40, star(x, y, 17, c, 3.4) + (c === '#ffd23f' ? L('M13 17L17 16.500L19.500 11.500', '#fffbe0', 2.8) : ''));
const plank = S(240, 96, `<path fill="#f6d19a" d="M0 0H240V96H0z"/>` + L('M0 32H240M0 64H240M0 96H240', '#c98b52', 2.6) + L('M20 14H70M130 20H190M50 48H110M170 44H210M10 80H60M120 84H176', '#e6b574', 2.6) + F('M0 33.300H240V36H0zM0 65.300H240V68H0zM0 0H240V2.600H0z', '#ffe9c4'));
const weave = S(48, 32, `<path fill="#e8ad6c" d="M0 0H48V32H0z"/>` + F('M0 0H24V16H0zM24 16H48V32H24z', '#f2c287') + L('M0 0H48M0 16H48M0 32H48M0 0V32M24 0V32M48 0V32', '#b87a42', 2.6));
const soil = S(80, 40, `<path fill="#a96f43" d="M0 0H80V40H0z"/>` + L('M8 11q6 -4 12 0M46 9q6 -4 12 0M26 29q6 -4 12 0M62 31q6 -4 12 0', '#87522d', 3.4) + O(34, 12, 2.6, '#c98f5f') + O(70, 18, 2.2, '#c98f5f') + O(12, 27, 2.4, '#c98f5f'));
const KERB = ['#ff6467', '#ffd24d', '#8fd14f', '#4aa8e8', '#9a74d6', '#ff9d55'];
const lane = S(180, 60, F('M0 0H180V60H0z', INK) + KERB.map((c, i) => F(`M${i * 30 + 1.500} 3.500H${i * 30 + 28.500}V11H${i * 30 + 1.500}zM${i * 30 + 1.500} 46H${i * 30 + 28.500}V53.500H${i * 30 + 1.500}z`, c)).join('') + F('M0 13.500H180V43.500H0z', '#777688') + F('M0 13.500H180V16.500H0z', '#8f8da6') + F('M12 27H42V31.500H12zM72 27H102V31.500H72zM132 27H162V31.500H132z', '#fff1d0'));
const scrap = (c, d) => S(30, 30, P('M6 9L20 4L25 19L11 25z', c, 3) + F('M18 6.500L19 5.800L23.400 18.200L16 21z', d));
const vars = { hand: HAND, apple: S(48, 48, apple(24, 26.5, 1.02)), appleX: taken, 'star-on': bead(20, 21, '#ffd23f'), 'star-now': bead(20, 21, '#ff5c7a'), 'star-off': bead(20, 21, '#fffaf0'), plank, weave, soil, lane, scrap1: scrap('#ff5c7a', '#d93a62'), scrap2: scrap('#5db8ff', '#2f8fd6'), scrap3: scrap('#7fd35f', '#55b653') };
for (const [k, s] of Object.entries(vars)) document.documentElement.style.setProperty('--' + k, bgUrl(s));

// help lines: the little pictures in the interface texts are our own drawings; a pointing hand is not needed there
const WORD_ICON = { '🍎': S(48, 48, apple(24, 26.5, 1.02)), '🔊': BOARD_ICON.speaker, '🧺': MAPICON.baskets, '📮': MAPICON.mailbox, '🎵': MAPICON.sound, '🐛': MAPICON.madd, '🚂': MAPICON.train, '🏠': MAPICON.houses };
export const helpHtml = t => t.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`).replace(/ ?(\p{Extended_Pictographic})\uFE0F?/gu, (m, e) => (WORD_ICON[e] ? ` <i class="hi">${WORD_ICON[e]}</i>` : ''));
