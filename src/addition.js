// Math modes on one board: addition («الجمع») and subtraction («الطرح»), with apples.
//   addition:    two groups of apples, «٢ + ١ = ؟»; a right answer counts ALL the apples aloud.
//   subtraction: «٥ − ٢ = ؟»; the apples taken away are crossed out, a right answer makes them fade from the
//                first group and the voice counts the apples that are LEFT («صِفْر» when none are left).
// The voice uses only recorded clips (the number clips 0-10). There is no recorded «زائد / ناقص / يساوي»
// ("plus / minus / equals"), so the signs are shown, not spoken. Counting is the lesson.

// one level per step; numbers never go over 10 (the number clips stop at ten)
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
// subtraction: `max` is the largest first number, `b` how many are taken away
export const SUB_LEVELS = [
  { max: 4, b: [1, 1] },           // − 1, small
  { max: 6, b: [1, 1] },           // − 1
  { max: 6, b: [2, 2] },           // − 2
  { max: 5, b: [1, 4] },
  { max: 6, b: [1, 5] },
  { max: 7, b: [1, 6] },
  { max: 8, b: [1, 7] },
  { max: 9, b: [1, 8] },
  { max: 10, b: [1, 9] },
  { max: 10, b: [0, 9], zero: true } // nothing taken «٥ − ٠», or everything «٣ − ٣ = ٠»
];
export const ADD_ROUNDS = 5;
export const mathLevels = op => (op === 'sub' ? SUB_LEVELS : ADD_LEVELS);
const rnd = (lo, hi) => lo + ((Math.random() * (hi - lo + 1)) | 0);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

function addProblem(lv, zeroNow) {
  for (let t = 0; t < 50; t++) {
    let b = zeroNow ? 0 : rnd(Math.max(1, lv.b[0]), lv.b[1]);
    let a = rnd(1, lv.max - b);
    if (a < 1 || a + b < 2 || a + b > lv.max) continue;
    if (zeroNow && Math.random() < 0.5) [a, b] = [b, a]; // «٠ + ٣» too
    return { a, b, ans: a + b, sum: a + b };
  }
  return { a: 1, b: 1, ans: 2, sum: 2 };
}
function subProblem(lv, zeroNow) {
  if (zeroNow) {
    const a = rnd(2, Math.min(6, lv.max));
    return Math.random() < 0.5 ? { a, b: 0, ans: a } : { a, b: a, ans: 0 };
  }
  for (let t = 0; t < 50; t++) {
    const b = rnd(Math.max(1, lv.b[0]), lv.b[1]);
    const a = rnd(b + 1, lv.max); // something is always left (zero results are the last level's lesson)
    if (a > lv.max || a - b < 1) continue;
    return { a, b, ans: a - b };
  }
  return { a: 2, b: 1, ans: 1 };
}
// three answers: the right one and two near misses (one of the shown numbers when it is a tempting wrong answer)
function choices(p, op) {
  const tempt = op === 'sub' ? p.a : Math.max(p.a, p.b);
  const near = shuffle([p.ans - 1, p.ans + 1, p.ans + 2, p.ans - 2, tempt]);
  const out = [p.ans];
  for (const n of near) if (n >= 0 && n <= 10 && !out.includes(n)) { out.push(n); if (out.length === 3) break; }
  return shuffle(out);
}
export function mathLevel(op, i) {
  const lv = mathLevels(op)[i], out = [];
  while (out.length < ADD_ROUNDS) {
    const zeroNow = lv.zero && (out.length === 1 || out.length === 3);
    const p = op === 'sub' ? subProblem(lv, zeroNow) : addProblem(lv, zeroNow);
    const last = out[out.length - 1];
    if (last && last.a === p.a && last.b === p.b) continue; // never the same question twice in a row
    out.push({ ...p, op, choices: choices(p, op) });
  }
  return out;
}
// what a level's circle on the road shows: a typical question of that level
const SAMPLES = {
  add: [[1, 1], [3, 1], [2, 2], [2, 3], [4, 2], [3, 4], [5, 3], [6, 3], [5, 5], [3, 0]],
  sub: [[3, 1], [5, 1], [5, 2], [4, 3], [6, 2], [7, 4], [8, 3], [9, 5], [10, 4], [3, 3]]
};
export const mathSample = (op, i) => SAMPLES[op][i];
