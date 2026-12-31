// «قطار الأرقام» / the number train: the level data. A number is a train: three is always three wagons.
// Six steps are planned (docs/NUMBER-TRAIN.md), four levels each; the first two are here, and three trial levels of «make ten».
//   see   : which of the parked trains has n wagons?         `teach`: how many rounds first show and name such a train
//           `mix`: wagons of other sizes and gaps, so a longer train is not always more
//           `blink`: the train only passes by and hides in the tunnel; then find the one that passed
//   build : hook n wagons onto the kart and decide when to stop
//           `aloud`: the voice counts while the child hooks them on; without it the child counts alone
//           `digit`: the numeral is shown from the start; without it, it comes at the end (it is always shown when the voice is off)
import { TRAIN_SEE_MAX, TEN_CROSS } from './mathvoice.js';

export const TRAIN_ROUNDS = 5, TRAIN_STEP = 4, TRAIN_LOOSE = 12;       // most loose wagons in the yard
export const TRAIN_LEVELS = [
  { kind: 'see', lo: 1, hi: 3, rows: 2, teach: 5 }, { kind: 'see', lo: 1, hi: 4, rows: 3, teach: 2 },
  { kind: 'see', lo: 2, hi: 5, rows: 3, mix: true }, { kind: 'see', lo: 1, hi: 4, rows: 3, blink: true },
  { kind: 'build', lo: 1, hi: 3, aloud: true }, { kind: 'build', lo: 2, hi: 5, aloud: true },
  { kind: 'build', lo: 3, hi: 6, digit: true }, { kind: 'build', lo: 5, hi: 10, digit: true },
  // make ten (src/tentrain.js): lo-hi passengers sit already. `home`: the mission for real things at home
  { ten: 'fill', lo: 5, hi: 9, home: 'fill' }, { ten: 'need', lo: 4, hi: 9, home: 'need' }, { ten: 'cross', lo: 2, hi: 9, home: 'cross' }
];
export const trainStep = i => Math.floor(i / TRAIN_STEP);              // which of the steps a level belongs to
export const isTrainStart = i => i % TRAIN_STEP === 0;                 // the first level of a step is always open

const rnd = (lo, hi) => lo + ((Math.random() * (hi - lo + 1)) | 0);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// the numbers of a level: every number once before one comes again, never the same twice in a row
function numbers(lv) {
  const out = []; while (out.length < TRAIN_ROUNDS) { const bag = shuffle(Array.from({ length: lv.hi - lv.lo + 1 }, (_, i) => lv.lo + i)); if (bag.length > 1 && bag[0] === out[out.length - 1]) bag.reverse(); out.push(...bag); }
  return out.slice(0, TRAIN_ROUNDS);
}
export function trainLevel(i) {
  const lv = TRAIN_LEVELS[i];
  const rounds = numbers(lv).map((n, k) => {
    if (lv.ten === 'cross') { const a = TEN_CROSS[0], t = a + n; return { n: t, a, b: n, loose: n, choices: shuffle([t, t - 1, t + 1]) }; }   // t + 1: the one that filled the ten was counted twice
    if (lv.ten) return { n: 10, a: n, b: 10 - n, loose: 10 - n + 2 };
    if (lv.kind === 'build') return { n, loose: Math.min(TRAIN_LOOSE, n + rnd(2, 3)) };
    // the other trains are neighbours of n: one more, one less, then two away
    const near = [...shuffle([n - 1, n + 1]), ...shuffle([n - 2, n + 2])].filter(x => x >= 1 && x <= TRAIN_SEE_MAX && x <= lv.hi + 1);
    return { n, rows: shuffle([n, ...near.slice(0, lv.rows - 1)]), teach: k < (lv.teach || 0) };
  });
  return { ...lv, rounds };
}
