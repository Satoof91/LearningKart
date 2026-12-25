// «ابنِ الجسر» / Build the bridge: the level data. One idea for all the maths of the game: the road is broken over the
// river, the child says how many planks are missing, and the kart really drives over the answer. So a wrong answer is
// not a cross on a screen: too few planks and the kart stops at a hole, too many and the rest falls into the water.
//   fit  : one gap, count the missing planks                      (counting)
//   add  : two gaps of a and b planks,  a + b = ?
//   sub  : a gap of a planks, b already lie there,  a − b = ?
//   miss : a planks lie there, the whole gap is t,  a + ? = t     (friends of ten)
//   mul  : a gaps of b planks each,  a × b = ?                    (the kart counts in jumps: 4, 8, 12)
//   fact : a gaps, t planks in all,  a × ? = t
//   div  : t planks for b gaps, the same for each,  t ÷ b = ?
// `marks`: the places of the missing planks are drawn, so they can be counted. Without them only the signs with the
// numbers are there. Two wrong answers bring the marks back.
import { mulChoices } from './mult.js';

export const BRIDGE_ROUNDS = 5;
export const BRIDGE_LEVELS = [
  // how many are missing
  { q: ['fit'], max: 5, marks: true }, { q: ['fit'], lo: 4, max: 10, marks: true },
  // addition
  { q: ['add'], max: 5, marks: true }, { q: ['add'], lo: 5, max: 10, marks: true }, { q: ['miss'], ten: true, marks: true },
  // subtraction, then both up to 20
  { q: ['sub'], lo: 3, max: 6, marks: true }, { q: ['sub'], lo: 6, max: 10, marks: true }, { q: ['add', 'sub'], lo: 5, max: 10 },
  { q: ['add', 'miss'], lo: 11, max: 20 }, { q: ['sub', 'add'], lo: 11, max: 20 },
  // multiplication
  { q: ['mul'], a: [2, 4], b: [2, 3], marks: true }, { q: ['mul'], a: [2, 5], pick: [2, 5, 10], cap: 40 }, { q: ['mul'], a: [3, 6], pick: [3, 4] },
  { q: ['mul'], a: [3, 8], pick: [6, 7, 8, 9], cap: 56 }, { q: ['fact'], a: [2, 6], b: [2, 9], cap: 45 },
  // division
  { q: ['div'], a: [2, 3], b: [2, 4], marks: true }, { q: ['div'], a: [2, 5], pick: [2, 5, 10], cap: 40 }, { q: ['div'], a: [3, 4], b: [3, 9], cap: 36 },
  { q: ['div'], a: [5, 8], b: [4, 9], cap: 56 },
  // all of it
  { q: ['add', 'sub', 'mul', 'div', 'fact', 'mul'], lo: 9, max: 20, a: [2, 7], b: [2, 9], cap: 56, n: 6, four: true }
];
// The first level of every operation is always open: a child of eight does not have to count to five first
export const BRIDGE_STARTS = [0, 2, 5, 10, 15];
export const bridgeSign = i => ['؟', '+', '−', '×', '÷'][BRIDGE_STARTS.filter(s => s <= i).length - 1];

const rnd = (lo, hi) => lo + ((Math.random() * (hi - lo + 1)) | 0), pick = a => a[rnd(0, a.length - 1)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// spans: the gaps in the road { len, pre } (pre = planks that already lie there); per: the answer is planks per gap
function make(kind, lv) {
  const lo = lv.lo || 1, max = lv.max || 10;
  if (kind === 'fit') { const n = rnd(lo, max); return { spans: [{ len: n, pre: 0 }], ans: n }; }
  if (kind === 'add') { const t = rnd(Math.max(2, lo), max), a = rnd(Math.max(1, t - 10), Math.min(10, t - 1)); return { a, b: t - a, ans: t, spans: [{ len: a, pre: 0 }, { len: t - a, pre: 0 }] }; }
  if (kind === 'sub') { const a = rnd(Math.max(2, lo), max), b = rnd(Math.max(1, a - 10), Math.min(10, a - 1)); return { a, b, ans: a - b, spans: [{ len: a, pre: b }] }; }
  if (kind === 'miss') { const t = lv.ten ? 10 : rnd(Math.max(3, lo), max), a = rnd(Math.max(1, t - 10), Math.min(10, t - 1)); return { a, t, ans: t - a, spans: [{ len: t, pre: a }] }; }
  for (;;) {
    const a = rnd(...lv.a), b = lv.pick ? pick(lv.pick) : rnd(...lv.b); if (a * b > (lv.cap || 99)) continue;
    const spans = Array.from({ length: a }, () => ({ len: b, pre: 0 }));
    if (kind === 'mul') return { a, b, ans: a * b, spans };
    return { a, t: a * b, ans: b, per: true, spans };          // fact: a × ? = t, div: t ÷ a = ?
  }
}
// wrong answers are the mistakes children make: one off, or one of the numbers that stand there
function choices(kind, p, n) {
  if (kind === 'mul') return mulChoices(p.a, p.b, 100, n);
  const out = [p.ans], near = [...shuffle([p.ans - 1, p.ans + 1]), ...shuffle([p.ans + 2, p.ans - 2, p.a || 0]), p.ans + 3, p.ans + 4];
  for (const x of near) if (x > 0 && !out.includes(x)) { out.push(x); if (out.length === n) break; }
  return shuffle(out);
}
export function bridgeLevel(i) {
  const lv = BRIDGE_LEVELS[i], rounds = [], n = lv.n || BRIDGE_ROUNDS;
  for (let t = 0; rounds.length < n; t++) {
    const kind = lv.q[rounds.length % lv.q.length], p = make(kind, lv), id = kind + p.a + '.' + p.ans;
    if (t < 200 && rounds.some(r => r.id === id)) continue;    // no question twice in a level, while there are others
    // the planks fall away to the easier side: small numbers first
    rounds.push({ kind, id, ...p, marks: !!lv.marks, choices: choices(kind, p, lv.four ? 4 : 3) });
  }
  if (!lv.four && lv.q.length === 1) rounds.sort((x, y) => (x.t || x.ans) - (y.t || y.ans));
  return { ...lv, rounds };
}
