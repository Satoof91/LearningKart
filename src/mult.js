// Multiplication («الضرب»): the level data. The plan for all 20 levels and for division is docs/MULT-DIV-DESIGN.md.
// a × b always reads «a groups of b».
// Stage A, «what times means» (levels 1-7):
//   1-2  baskets : 3 baskets with 2 apples each, counted basket by basket «٢، ٤، ٦»
//   3    baskets : «٢ + ٢ + ٢» folds into «٣ × ٢» (times is adding the same number again and again)
//   4-5  jumps   : the kart hops along a numbered road, 3 jumps of 2 land on 6 (then jumps of 5 and of 10)
//   6    garden  : apples planted in rows, 3 rows of 4
//   7    garden  : the garden turns: 3 rows of 4 are 4 rows of 3 (3 × 4 = 4 × 3)
// Stage B, the tables, easiest first, each with its trick (levels 8-18). A table level opens with a short lesson, and
// its picture fades: rounds 1-2 show it, round 3 shows it faded, rounds 4-5 are numbers only (💡 brings it back):
//   8 ×2 doubles · 9 ×10 counting tens · 10 ×5 counting hands (five fingers each) · 11 ×1 and ×0 (baskets) · 12 ×3 double and one more
//   13 ×4 double, double · 14 review · 15 ×9 ten groups less one · 16 ×6 five and one · 17 ×7 five and two · 18 ×8 double ×3
// Stage C: 19 the missing number «٣ × ؟ = ١٢» (the bridge to division) · 20 hero: 8 mixed questions, 4 answers, a streak
import { NUMBERS, EN_NUMBERS } from './data.js';

export const MUL_ROUNDS = 5;
export const MUL_LEVELS = [
  { game: 'baskets', g: [2, 4], s: [1, 3], max: 10, hands: 3 },                      // the child taps basket by basket first
  { game: 'baskets', g: [2, 5], s: [2, 5], max: 25 },
  { game: 'baskets', fold: true, g: [2, 4], s: [2, 5], max: 20 },
  { game: 'jumps', g: [2, 6], sizes: [2], demo: [[3, 2, 'j2']] },                    // the first two rounds draw the jumps on the road
  { game: 'jumps', g: [2, 5], sizes: [5, 10], hideFrom: 2, demo: [[2, 5, 'j5']] },   // from the third round the road signs are blank
  { game: 'garden', g: [2, 4], s: [2, 5], max: 20 },
  { game: 'garden', turn: true, g: [2, 4], s: [2, 5], max: 20 },
  { game: 'table', t: 2, demo: [[2, 4]] },
  { game: 'table', t: 10, turned: true, demo: [[3, 10, 'tens']] },
  { game: 'table', t: 5, turned: true, demo: [[4, 5, 'hands']] },
  { game: 'baskets', ones: true, demo: [[1, 4, 't1'], [3, 0, 't0']] },
  { game: 'table', t: 3, demo: [[3, 4]] },
  { game: 'table', t: 4, demo: [[4, 3]] },
  { game: 'table', mix: [2, 3, 4, 5, 10] },
  { game: 'table', t: 9, demo: [[9, 3]] },
  { game: 'table', t: 6, demo: [[6, 3]], hard: [6, 7, 8] },   // most rounds without the picture ask the really new facts
  { game: 'table', t: 7, demo: [[7, 3]], hard: [6, 7, 8] },
  { game: 'table', t: 8, demo: [[8, 3]], hard: [6, 7, 8] },
  { game: 'table', miss: true },
  { game: 'table', mix: [2, 3, 4, 5, 6, 7, 8, 9, 10], hero: true, n: 8, four: true }
];
const PICS = ['show', 'show', 'fade', 'hide', 'hide'];
// how many jumps the road has room for (so every question of a level has the same road)
export const ROAD_JUMPS = 6;

const rnd = (lo, hi) => lo + ((Math.random() * (hi - lo + 1)) | 0);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// three answers: the right one, and the mistakes children really make: adding instead of multiplying (3 + 4),
// one group too many or too few, a miscount by one
export function mulChoices(g, s, top = 100, count = 3) {
  const ans = g * s, out = [ans];
  const near = [g + s, ...shuffle([ans + s, ans - s]), ...shuffle([ans + g, ans - g, ans + 1, ans - 1, ans + 2])];
  for (const n of near) if (n > 0 && n <= top && !out.includes(n)) { out.push(n); if (out.length === count) break; }
  for (let n = 1; out.length < count; n++) if (!out.includes(n)) out.push(n);
  return shuffle(out);
}
// «٣ × ؟ = ١٢»: the missing number, its neighbours, and the other number of the sum
function missChoices(a, b) {
  const out = [b];
  for (const n of [...shuffle([b + 1, b - 1]), a, b + 2, b - 2]) if (n > 0 && !out.includes(n)) { out.push(n); if (out.length === 3) break; }
  return shuffle(out);
}
const pick = a => a[rnd(0, a.length - 1)];
// a table level (and the review, the missing number, the hero): a × b with a from the table
function tableRounds(lv) {
  const rounds = [], n = lv.n || MUL_ROUNDS;
  for (let t = 0; rounds.length < n && t < 400; t++) {
    const pic = lv.t || lv.miss ? PICS[rounds.length] : 'hide';
    let a, b;
    if (lv.miss) { a = pic === 'hide' ? rnd(2, 10) : rnd(2, 5); b = pic === 'hide' ? rnd(2, 10) : rnd(2, 5); }
    else {
      a = lv.t || pick(lv.mix);
      // with the picture the groups are small; without it come the bigger facts
      b = !lv.t ? rnd(2, 10) : pic === 'show' ? rnd(2, 5) : pic === 'fade' ? rnd(3, 6) : lv.hard && Math.random() < 0.75 ? pick(lv.hard) : rnd(6, 10);
    }
    if (lv.turned) [a, b] = [b, a];                                     // «4 × 5»: four hands of five
    if (rounds.some(r => r.g === a && r.s === b) && t < 200) continue;
    rounds.push(lv.miss ? { g: a, s: b, ans: b, total: a * b, miss: true, pic, choices: missChoices(a, b) } : { g: a, s: b, ans: a * b, pic, choices: mulChoices(a, b, 100, lv.four ? 4 : 3) });
  }
  return rounds;
}
// ×1 and ×0 with baskets: one basket is just the number, baskets of one, empty baskets
function onesRounds() {
  return shuffle(['one', 'ones', 'zero', 'one', 'zero']).map((k, i) => {
    const g = k === 'one' ? 1 : 2 + ((i + rnd(0, 2)) % 4), s = k === 'one' ? 3 + i : k === 'ones' ? 1 : 0;
    return { g, s, ans: g * s, choices: mulChoices(g, s) };
  });
}

// ---------- the tricks ----------
// How a × b is worked out, by its table (a groups of b). `groups` is how many groups the picture draws (×9 draws ten), and each step lights the groups before `lit`, or keeps only the groups before `keep`, writes `tok` and says `say`.
// Fives are counted as hands and tens as tens, «5, 10, 15» (`per` in each group), never as «half of ten»: a child who is
// just learning the table can see and count a hand (owner). `t` is the table of the level: there its own trick is used.
export function mulTrick(a, b, plain, t) {
  const S = (tok, o) => ({ tok, say: tok[tok.length - 1], ...o });
  const dbl = n => [n, '+', n, '=', 2 * n];
  const by = (n, per) => ({ groups: n, per, plain: true, turned: per !== b, steps: Array.from({ length: n }, (_, k) => S([(k + 1) * per], { lit: k + 1 })) });
  if (!plain && a > 1 && b > 1 && (!t || t === 5 || t === 10)) for (const per of [10, 5]) { if (b === per) return by(a, per); if (a === per) return by(b, per); }
  if (plain || a === 1) return { groups: a, plain: true, steps: Array.from({ length: a }, (_, k) => S([(k + 1) * b], { lit: k + 1 })) };
  switch (a) {
    case 2: return { groups: 2, steps: [S([b], { lit: 1 }), S(dbl(b), { lit: 2 })] };
    case 3: return { groups: 3, steps: [S(dbl(b), { lit: 2 }), S([2 * b, '+', b, '=', 3 * b], { lit: 3 })] };
    case 4: return { groups: 4, steps: [S(dbl(b), { lit: 2 }), S(dbl(2 * b), { lit: 4 })] };
    case 6: return { groups: 6, steps: [S([5, '×', b, '=', 5 * b], { lit: 5 }), S([5 * b, '+', b, '=', 6 * b], { lit: 6 })] };
    case 7: return { groups: 7, steps: [S([5, '×', b, '=', 5 * b], { lit: 5 }), S([2, '×', b, '=', 2 * b], { lit: 7 }), S([5 * b, '+', 2 * b, '=', 7 * b], {})] };
    case 8: return { groups: 8, steps: [S(dbl(b), { lit: 2 }), S(dbl(2 * b), { lit: 4 }), S(dbl(4 * b), { lit: 8 })] };
    case 9: return { groups: 10, steps: [S([10, '×', b, '=', 10 * b], { lit: 10 }), S([10 * b, '−', b, '=', 9 * b], { keep: 9 })] };
    default: return { groups: a, plain: true, steps: Array.from({ length: a }, (_, k) => S([(k + 1) * b], { lit: k + 1 })) };
  }
}
// practice: the ten facts of one table (t = 0: ten facts from all the tables), numbers only (💡 brings the picture
// back), with the streak flame. In order («٧ × ١، ٧ × ٢ … ٧ × ١٠», for beginners: owner) or mixed. It gives stars for
// the garage, but is no level of the road.
export function mulPractice(t, mixed) {
  const facts = t ? Array.from({ length: 10 }, (_, i) => [t, i + 1]) : [];
  for (let k = 0; facts.length < 10 && k < 400; k++) { const f = [rnd(2, 10), rnd(2, 10)]; if (!facts.some(x => x[0] === f[0] && x[1] === f[1])) facts.push(f); }
  return { game: 'table', practice: true, hero: true, rounds: (mixed ? shuffle(facts) : facts.sort((x, y) => x[0] - y[0] || x[1] - y[1])).map(([g, s]) => ({ g, s, ans: g * s, pic: 'hide', choices: mulChoices(g, s) })) };
}
// practice of the facts the child got wrong (the 💪 button, and «practise these» in the parents' report):
// up to eight of them, filled up to six questions with other facts of the same tables
export function mulTricky(facts) {
  const list = facts.slice(0, 8).map(f => (Math.random() < 0.5 ? [f.g, f.s] : [f.s, f.g]));
  for (let k = 0; facts.length && list.length < 6 && k < 400; k++) { const f = [facts[k % facts.length].s, rnd(2, 10)]; if (!list.some(x => x[0] === f[0] && x[1] === f[1])) list.push(f); }
  return { game: 'table', practice: true, hero: true, rounds: shuffle(list).map(([g, s]) => ({ g, s, ans: g * s, pic: 'hide', choices: mulChoices(g, s) })) };
}
export function mulLevel(i) {
  const lv = MUL_LEVELS[i], rounds = [];
  if (lv.game === 'table') return { ...lv, rounds: tableRounds(lv) };
  if (lv.ones) return { ...lv, rounds: onesRounds() };
  for (let t = 0; rounds.length < MUL_ROUNDS && t < 400; t++) {
    const s = lv.sizes ? lv.sizes[rnd(0, lv.sizes.length - 1)] : rnd(lv.s[0], lv.s[1]);
    const g = rnd(lv.g[0], s === 10 ? Math.min(lv.g[1], 5) : lv.g[1]);
    if (lv.max && g * s > lv.max) continue;
    if (lv.turn && g === s) continue;                                   // a square garden looks the same turned
    if (rounds.some(r => r.g === g && r.s === s) && t < 200) continue;  // no question twice in a level
    const k = rounds.length;
    rounds.push({ g, s, ans: g * s, choices: mulChoices(g, s), ...(k < (lv.hands || 0) ? { hands: true } : {}), ...(lv.turn ? { type: k < 2 ? 'show' : 'ask' } : {}), ...(lv.hideFrom != null && k >= lv.hideFrom ? { hide: true } : {}), ...(lv.game === 'jumps' && k < 2 ? { arcs: true } : {}) });
  }
  return { ...lv, rounds };
}

// ---------- the words ----------
// numbers 0-100. English 0-10 are the number clips of the counting levels. Arabic multiplication has its own clips of
// 0-10 (the full stop makes them lines of their own): the same voice as its questions, and three to ten said at a pause
// with a silent ة («سِتَّهْ», never «سِتَّتُن»: owner)
const EN_ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const EN_TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const enBig = n => (n === 100 ? 'one hundred' : n < 20 ? EN_TEENS[n - 10] : EN_TENS[(n / 10) | 0] + (n % 10 ? '-' + EN_ONES[n % 10] : ''));
// said the way the counting clips say them (pausal «وَاحِد», not «وَاحِدٌ»)
const AR_ONES = ['', 'وَاحِد', 'اثْنَانِ', 'ثَلَاثَة', 'أَرْبَعَة', 'خَمْسَة', 'سِتَّة', 'سَبْعَة', 'ثَمَانِيَة', 'تِسْعَة'];
const AR_TEENS = ['', 'أَحَدَ عَشَر', 'اثْنَا عَشَر', 'ثَلَاثَةَ عَشَر', 'أَرْبَعَةَ عَشَر', 'خَمْسَةَ عَشَر', 'سِتَّةَ عَشَر', 'سَبْعَةَ عَشَر', 'ثَمَانِيَةَ عَشَر', 'تِسْعَةَ عَشَر'];
const AR_TENS = ['', '', 'عِشْرُون', 'ثَلَاثُون', 'أَرْبَعُون', 'خَمْسُون', 'سِتُّون', 'سَبْعُون', 'ثَمَانُون', 'تِسْعُون'];
const arBig = n => (n === 100 ? 'مِئَة' : n < 20 ? AR_TEENS[n - 10] : (n % 10 ? AR_ONES[n % 10].replace(/ة$/, 'ةٌ') + ' وَ' : '') + AR_TENS[(n / 10) | 0]);
const arSmall = n => NUMBERS[n].say + '.';
// the line that says a number (0-100) in a language
export const numSay = (lang, n) => (lang === 'en' ? (n <= 10 ? EN_NUMBERS[n].say : enBig(n)) : n <= 10 ? arSmall(n) : arBig(n));

// the question. Arabic: one flowing sentence with the taa said («ثَلَاثَةٌ ضَرْبُ أَرْبَعَةٍ يُسَاوِي؟», «سِتَّةٌ قِسْمَةُ ثَلَاثَةٍ يُسَاوِي؟»:
// owner, 26 Dec 2026); English: "three" + "times" + "four" + "equals" from single clips.
const AR_FIRST = n => (n === 0 ? 'صِفْرٌ' : n === 1 ? 'وَاحِدٌ' : n === 2 ? 'اثْنَانِ' : n < 10 ? AR_ONES[n] + 'ٌ' : n === 10 ? 'عَشَرَةٌ' : n === 100 ? 'مِئَةٌ' : arBig(n).replace(/^وَاحِد /, 'وَاحِدٌ ') + 'َ');
const AR_AFTER = n => (n === 0 ? 'صِفْرٍ' : n === 1 ? 'وَاحِدٍ' : n === 2 ? 'اثْنَيْنِ' : n === 10 ? 'عَشَرَةٍ' : AR_ONES[n] + 'ٍ');
export const mulQuestion = (a, b) => `${AR_FIRST(a)} ضَرْبُ ${AR_AFTER(b)} يُسَاوِي؟`;
export const divQuestion = (t, k) => `${AR_FIRST(t)} قِسْمَةُ ${AR_AFTER(k)} يُسَاوِي؟`; // k 2-10, the answer 1-10
export const MUL_WORDS = { en: { times: 'times' } };
export const MUL_LINES = {
  en: { all: 'How many apples are there in all?', times: 'The same number, again and again. That is times!', land: 'Where does the kart land?',
    j2: 'Three times two means: we jump by two, three times. Watch the kart!', j5: 'Two times five means: we jump by five, two times. Watch the kart!', turn: 'Turn the garden. It is still the same!',
    t2: 'Times two is a double: the number and its twin.',
    t1: 'One basket: it is just the number itself.', t0: 'Empty baskets hold nothing. Times zero is always zero.',
    t3: 'Times three: double it, then add one more group.', t4: 'Times four: double it, then double again.',
    t9: 'Times nine: take ten groups, then take one group away.', t6: 'Times six: five groups, and one more group.',
    t7: 'Times seven: five groups, and two more groups.', t8: 'Times eight: double, double, and double again.', miss: 'Which number is missing?' },
  ar: { all: 'كَمْ تُفَّاحَةً فِي السِّلَالِ كُلِّهَا؟', times: 'العَدَدُ نَفْسُهُ مَرَّةً بَعْدَ مَرَّة. هَذَا هُوَ الضَّرْب!', land: 'أَيْنَ تَقِفُ السَّيَّارَة؟',
    j2: 'ثَلَاثَةٌ ضَرْبُ اثْنَيْنِ مَعْنَاهَا: نَقْفِزُ اثْنَيْنِ اثْنَيْن، ثَلَاثَ مَرَّات. شَاهِدِ السَّيَّارَة!', j5: 'اثْنَانِ ضَرْبُ خَمْسَةٍ مَعْنَاهَا: نَقْفِزُ خَمْسَةً خَمْسَة، مَرَّتَيْن. شَاهِدِ السَّيَّارَة!', turn: 'نُدِيرُ الحَدِيقَة، وَالعَدَدُ لَا يَتَغَيَّر!',
    t2: 'الضَّرْبُ فِي اثْنَيْن: العَدَدُ وَتَوْأَمُه.',
    t1: 'سَلَّةٌ وَاحِدَة: هُوَ العَدَدُ نَفْسُه.', t0: 'السِّلَالُ الفَارِغَةُ لَيْسَ فِيهَا شَيْء. الضَّرْبُ فِي صِفْرٍ يُسَاوِي صِفْرًا.',
    t3: 'الضَّرْبُ فِي ثَلَاثَة: نُضَاعِفُ العَدَد، ثُمَّ نَزِيدُ مَجْمُوعَة.', t4: 'الضَّرْبُ فِي أَرْبَعَة: نُضَاعِفُ العَدَد، ثُمَّ نُضَاعِفُهُ مَرَّةً أُخْرَى.',
    t9: 'الضَّرْبُ فِي تِسْعَة: عَشْرُ مَجْمُوعَات، ثُمَّ نَحْذِفُ مَجْمُوعَة.', t6: 'الضَّرْبُ فِي سِتَّة: خَمْسُ مَجْمُوعَات، وَمَجْمُوعَةٌ أُخْرَى.',
    t7: 'الضَّرْبُ فِي سَبْعَة: خَمْسُ مَجْمُوعَات، وَمَجْمُوعَتَانِ.', t8: 'الضَّرْبُ فِي ثَمَانِيَة: نُضَاعِف، ثُمَّ نُضَاعِف، ثُمَّ نُضَاعِف.', miss: 'مَا العَدَدُ النَّاقِص؟' }
};

// the clips multiplication adds (voice.js and tools/make-voice.js read them next to voiceLines() in data.js);
// tools/voice-qa/mult_voice.py makes and checks them and must use the same texts
export function mulVoiceLines() {
  const out = [];
  for (let n = 0; n <= 10; n++) out.push({ id: `num-ar-${n}`, text: arSmall(n), note: `العدد ${n} (الضرب)` });
  for (let n = 11; n <= 100; n++) {
    out.push({ id: `num-ar-${n}`, text: arBig(n), note: `العدد ${n}` });
    out.push({ id: `num-en-${n}`, text: enBig(n), note: `number ${n}`, lang: 'en' });
  }
  for (let a = 2; a <= 5; a++) out.push({ id: `mul-ar-${a}-0`, text: mulQuestion(a, 0), note: 'سؤال ضرب' });
  for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) out.push({ id: `mul-ar-${a}-${b}`, text: mulQuestion(a, b), note: 'سؤال ضرب' });
  for (let k = 2; k <= 10; k++) for (let n = 1; n <= 10; n++) out.push({ id: `div-ar-${k * n}-${k}`, text: divQuestion(k * n, k), note: 'سؤال قسمة' });
  out.push({ id: 'en-math-times', text: MUL_WORDS.en.times, note: 'math sign', lang: 'en' });
  for (const [k, t] of Object.entries(MUL_LINES.ar)) out.push({ id: `mul-line-ar-${k}`, text: t, note: 'الضرب' });
  for (const [k, t] of Object.entries(MUL_LINES.en)) out.push({ id: `mul-line-en-${k}`, text: t, note: 'multiplication', lang: 'en' });
  return out;
}
