// Addition mode («الجمع»): two groups of apples, «٢ + ١ = ؟», the child picks the answer from three numbers.
// The voice uses only recorded clips: the two numbers, then it counts all the apples one by one (number
// clips 0-10). There is no recorded «زائد / يساوي» ("plus / equals"), so the signs are shown, not spoken.
// Counting all the apples is how young children first add, so the counting is the lesson.

// one level per step; sums never go over 10 (the number clips stop at ten)
export const ADD_LEVELS = [
  { max: 4, b: [1, 1] },           // + 1, small
  { max: 6, b: [1, 1] },           // + 1
  { max: 6, b: [2, 2] },           // + 2
  { max: 5, b: [1, 4] },           // small sums
  { max: 6, b: [1, 5] },
  { max: 7, b: [1, 6] },
  { max: 8, b: [1, 7] },
  { max: 9, b: [1, 8] },
  { max: 10, b: [1, 9] },
  { max: 10, b: [0, 9], zero: true } // adding nothing: «٣ + ٠»
];
export const ADD_ROUNDS = 5;
const rnd = (lo, hi) => lo + ((Math.random() * (hi - lo + 1)) | 0);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

function problem(lv, zeroNow) {
  for (let t = 0; t < 50; t++) {
    let b = zeroNow ? 0 : rnd(Math.max(1, lv.b[0]), lv.b[1]);
    let a = rnd(1, lv.max - b);
    if (a < 1 || a + b < 2 || a + b > lv.max) continue;
    if (zeroNow && Math.random() < 0.5) [a, b] = [b, a]; // «٠ + ٣» too
    return { a, b, sum: a + b };
  }
  return { a: 1, b: 1, sum: 2 };
}
// three answers: the sum and two near misses (one of the addends when it is a tempting wrong answer)
function choices(p) {
  const near = shuffle([p.sum - 1, p.sum + 1, p.sum + 2, p.sum - 2, Math.max(p.a, p.b)]);
  const out = [p.sum];
  for (const n of near) if (n >= 0 && n <= 10 && !out.includes(n)) { out.push(n); if (out.length === 3) break; }
  return shuffle(out);
}
export function addLevel(i) {
  const lv = ADD_LEVELS[i], out = [];
  while (out.length < ADD_ROUNDS) {
    const p = problem(lv, lv.zero && (out.length === 1 || out.length === 3));
    const last = out[out.length - 1];
    if (last && last.a === p.a && last.b === p.b) continue; // never the same sum twice in a row
    out.push({ ...p, choices: choices(p) });
  }
  return out;
}
// what the level's circle on the road shows: a typical sum of that level
export const addSample = i => [[1, 1], [3, 1], [2, 2], [2, 3], [4, 2], [3, 4], [5, 3], [6, 3], [5, 5], [3, 0]][i];
