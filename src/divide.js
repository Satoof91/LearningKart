// Division («القسمة»): the first five of the levels planned in docs/MULT-DIV-DESIGN.md. They are played on the board of
// multiplication (src/mgames.js). t ÷ k = ?
//   share : t apples for k friends, dealt one by one: one for you, one for you. How many does each one get?
//   bags  : t apples, k in every bag. How many bags?
//   rows  : t apples planted in k equal rows; the right answer turns back into the multiplication the child knows
// `hands`: the child deals the apples (or fills the bags) and only then picks the number.
const rnd = (lo, hi) => lo + ((Math.random() * (hi - lo + 1)) | 0);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const DIV_ROUNDS = 5;
export const DIV_LEVELS = [
  { game: 'share', k: [2, 3], ans: [2, 4], max: 9, hands: 3, demo: [[6, 2, 'divShare', 'divSign']] },
  { game: 'share', k: [2, 5], ans: [2, 5], max: 20 },
  { game: 'bags', k: [2, 2], ans: [1, 5], max: 10, hands: 3, demo: [[6, 2, 'divBags']] },
  { game: 'bags', k: [2, 5], ans: [2, 5], max: 20 },
  { game: 'rows', k: [2, 4], ans: [2, 6], max: 20, demo: [[12, 3, 'divRows']] }
];
// the right answer and the mistakes children make: one off, or the other number of the sum
function choices(k, ans) {
  const out = [ans];
  for (const n of [k, ...shuffle([ans + 1, ans - 1]), ans + 2, ans + 3]) if (n > 0 && !out.includes(n)) { out.push(n); if (out.length === 3) break; }
  return shuffle(out);
}
export function divLevel(i) {
  const lv = DIV_LEVELS[i], rounds = [];
  for (let t = 0; rounds.length < DIV_ROUNDS && t < 400; t++) {
    const k = rnd(...lv.k), ans = rnd(...lv.ans); if (k * ans > lv.max || k * ans < 3) continue;
    if (rounds.some(r => r.g === k && r.ans === ans) && t < 200) continue;
    rounds.push({ div: true, g: k, s: ans, ans, total: k * ans, choices: choices(k, ans), ...(rounds.length < (lv.hands || 0) ? { hands: true } : {}) });
  }
  return { ...lv, div: true, rounds };
}
