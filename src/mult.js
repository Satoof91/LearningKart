// Multiplication («الضرب»): the level data. The plan for all 20 levels and for division is docs/MULT-DIV-DESIGN.md.
// Built so far: stage A, «what times means» (levels 1-7). a × b always reads «a groups of b».
//   1-2  baskets : 3 baskets with 2 apples each, counted basket by basket «٢، ٤، ٦»
//   3    baskets : «٢ + ٢ + ٢» folds into «٣ × ٢» (times is adding the same number again and again)
//   4-5  jumps   : the kart hops along a numbered road, 3 jumps of 2 land on 6 (then jumps of 5 and of 10)
//   6    garden  : apples planted in rows, 3 rows of 4
//   7    garden  : the garden turns: 3 rows of 4 are 4 rows of 3 (3 × 4 = 4 × 3)
import { NUMBERS, EN_NUMBERS } from './data.js';

export const MUL_ROUNDS = 5;
export const MUL_LEVELS = [
  { game: 'baskets', g: [2, 4], s: [1, 3], max: 10 },
  { game: 'baskets', g: [2, 5], s: [2, 5], max: 25 },
  { game: 'baskets', fold: true, g: [2, 4], s: [2, 5], max: 20 },
  { game: 'jumps', g: [2, 6], sizes: [2] },                    // the first two rounds draw the jumps on the road
  { game: 'jumps', g: [2, 5], sizes: [5, 10], hideFrom: 2 },   // from the third round the road signs are blank
  { game: 'garden', g: [2, 4], s: [2, 5], max: 20 },
  { game: 'garden', turn: true, g: [2, 4], s: [2, 5], max: 20 }
];
// how many jumps the road has room for (so every question of a level has the same road)
export const ROAD_JUMPS = 6;

const rnd = (lo, hi) => lo + ((Math.random() * (hi - lo + 1)) | 0);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// three answers: the right one, and the mistakes children really make: adding instead of multiplying (3 + 4),
// one group too many or too few, a miscount by one
export function mulChoices(g, s, top = 100) {
  const ans = g * s, out = [ans];
  const near = [g + s, ...shuffle([ans + s, ans - s]), ...shuffle([ans + g, ans - g, ans + 1, ans - 1, ans + 2])];
  for (const n of near) if (n > 0 && n <= top && !out.includes(n)) { out.push(n); if (out.length === 3) break; }
  return shuffle(out);
}
export function mulLevel(i) {
  const lv = MUL_LEVELS[i], rounds = [];
  for (let t = 0; rounds.length < MUL_ROUNDS && t < 400; t++) {
    const s = lv.sizes ? lv.sizes[rnd(0, lv.sizes.length - 1)] : rnd(lv.s[0], lv.s[1]);
    const g = rnd(lv.g[0], s === 10 ? Math.min(lv.g[1], 5) : lv.g[1]);
    if (lv.max && g * s > lv.max) continue;
    if (lv.turn && g === s) continue;                                   // a square garden looks the same turned
    if (rounds.some(r => r.g === g && r.s === s) && t < 200) continue;  // no question twice in a level
    const k = rounds.length;
    rounds.push({ g, s, ans: g * s, choices: mulChoices(g, s), ...(lv.turn ? { type: k < 2 ? 'show' : 'ask' } : {}), ...(lv.hideFrom != null && k >= lv.hideFrom ? { hide: true } : {}), ...(lv.game === 'jumps' && k < 2 ? { arcs: true } : {}) });
  }
  return { ...lv, rounds };
}

// ---------- the words ----------
// numbers 11-100 (0-10 are the number clips of the counting levels)
const EN_ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const EN_TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const enBig = n => (n === 100 ? 'one hundred' : n < 20 ? EN_TEENS[n - 10] : EN_TENS[(n / 10) | 0] + (n % 10 ? '-' + EN_ONES[n % 10] : ''));
// said the way the counting clips say them (pausal «وَاحِد», not «وَاحِدٌ»)
const AR_ONES = ['', 'وَاحِد', 'اثْنَانِ', 'ثَلَاثَة', 'أَرْبَعَة', 'خَمْسَة', 'سِتَّة', 'سَبْعَة', 'ثَمَانِيَة', 'تِسْعَة'];
const AR_TEENS = ['', 'أَحَدَ عَشَر', 'اثْنَا عَشَر', 'ثَلَاثَةَ عَشَر', 'أَرْبَعَةَ عَشَر', 'خَمْسَةَ عَشَر', 'سِتَّةَ عَشَر', 'سَبْعَةَ عَشَر', 'ثَمَانِيَةَ عَشَر', 'تِسْعَةَ عَشَر'];
const AR_TENS = ['', '', 'عِشْرُون', 'ثَلَاثُون', 'أَرْبَعُون', 'خَمْسُون', 'سِتُّون', 'سَبْعُون', 'ثَمَانُون', 'تِسْعُون'];
const arBig = n => (n === 100 ? 'مِئَة' : n < 20 ? AR_TEENS[n - 10] : (n % 10 ? AR_ONES[n % 10] + ' وَ' : '') + AR_TENS[(n / 10) | 0]);
// the line that says a number (0-100) in a language
export const numSay = (lang, n) => (n <= 10 ? (lang === 'en' ? EN_NUMBERS : NUMBERS)[n].say : lang === 'en' ? enBig(n) : arBig(n));

// the question. Arabic: one natural sentence per question («ثَلَاثَة، ضَرْب، أَرْبَعَة، يُسَاوِي؟»), like the addition
// questions; English: "three" + "times" + "four" + "equals" from single clips.
export const mulQuestion = (a, b) => `${NUMBERS[a].say}، ضَرْب، ${NUMBERS[b].say}، يُسَاوِي؟`;
export const MUL_WORDS = { en: { times: 'times' } };
export const MUL_LINES = {
  en: { all: 'How many apples are there in all?', times: 'The same number, again and again. That is times!', land: 'Where does the kart land?', turn: 'Turn the garden. It is still the same!' },
  ar: { all: 'كَمْ تُفَّاحَةً فِي السِّلَالِ كُلِّهَا؟', times: 'العَدَدُ نَفْسُهُ مَرَّةً بَعْدَ مَرَّة. هَذَا هُوَ الضَّرْب!', land: 'أَيْنَ تَقِفُ السَّيَّارَة؟', turn: 'نُدِيرُ الحَدِيقَة، وَالعَدَدُ لَا يَتَغَيَّر!' }
};

// the clips multiplication adds (voice.js and tools/make-voice.js read them next to voiceLines() in data.js);
// tools/voice-qa/mult_voice.py makes and checks them and must use the same texts
export function mulVoiceLines() {
  const out = [];
  for (let n = 11; n <= 100; n++) {
    out.push({ id: `num-ar-${n}`, text: arBig(n), note: `العدد ${n}` });
    out.push({ id: `num-en-${n}`, text: enBig(n), note: `number ${n}`, lang: 'en' });
  }
  for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) out.push({ id: `mul-ar-${a}-${b}`, text: mulQuestion(a, b), note: 'سؤال ضرب' });
  out.push({ id: 'en-math-times', text: MUL_WORDS.en.times, note: 'math sign', lang: 'en' });
  for (const [k, t] of Object.entries(MUL_LINES.ar)) out.push({ id: `mul-line-ar-${k}`, text: t, note: 'الضرب' });
  for (const [k, t] of Object.entries(MUL_LINES.en)) out.push({ id: `mul-line-en-${k}`, text: t, note: 'multiplication', lang: 'en' });
  return out;
}
