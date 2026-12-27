// Vowel games (owner, 20 Nov 2026: "the 3 of them can be applied" for each language), 10 levels of 5 rounds each.
//   English (short vowels a e i o u, taught with whole words only: TTS cannot say a bare /æ/, and the letter lines
//   "O is for owl" / "U is for unicorn" do not carry the short sound):
//     houses  Vowel houses   post the picture to the animal whose word sounds the same inside (jam -> cat)
//     swap    Fix the word   fill N _ T with the right vowel; a wrong vowel that makes a real word turns the
//                            picture into that thing (nut -> net), so a mistake becomes an experiment
//     choir   Singing vowels A E I O U are the "singers": find them among letters, then inside words
//   Arabic (المد الطويل والقصير):
//     madd    الدودة المطاطة  hear «بُو» or «بُ», pick the caterpillar: its body is as long as its sound
//     train   قطار المد        the engine carries «بُ»; hook the wagon ا / و / ي (or none) that makes the sound heard
//     baskets سلال السوق       sort real words by their madd letter (ا و ي), later also «no madd»
// The long syllables are the approved short clips with the vowel stretched (tools/voice-qa/madd_stretch.py);
// every other spoken line is an existing word clip, apart from the few English lines in VOWEL_LINES.
import { LETTERS, SYLLABLES, WORDS } from './data.js';

export const VOWEL_ROUNDS = 5;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[(Math.random() * a.length) | 0];
// five rounds from a pool, no item twice when the pool allows it
const draw = (pool, n = VOWEL_ROUNDS, key = x => x) => {
  const out = [], used = new Set();
  for (const x of shuffle(pool.slice())) { if (out.length >= n) break; if (!used.has(key(x))) { used.add(key(x)); out.push(x); } }
  while (out.length < n) out.push(pick(pool));
  return out;
};

// ---------------------------------------------------------------------------------------------
// English: short-vowel words with a picture (thumb id) and a clip. `v` is the vowel, `at` its place in the word.
export const EN_VWORDS = [
  ['CAT', 'cat'], ['JAM', 'jam'], ['YAK', 'yak'], ['CAP', 'cap'], ['BAG', 'bag'], ['PAN', 'pan'], ['CRAB', 'crab'], ['LAMP', 'lamp'], ['SAND', 'sand'], ['RAFT', 'raft'],
  ['HEN', 'hen'], ['BED', 'bed'], ['NET', 'net'], ['WEB', 'web'], ['PEN', 'pen'], ['NEST', 'nest'],
  ['PIG', 'pig'], ['FIG', 'fig'], ['PIN', 'pin'], ['FISH', 'fish'], ['MILK', 'milk'],
  ['DOG', 'dog'], ['FOX', 'fox'], ['BOX', 'box'], ['POT', 'pot'], ['LOG', 'log'],
  ['CUP', 'cup'], ['RUG', 'rug'], ['NUT', 'nut'], ['BUN', 'bun'], ['SUN', 'sun'], ['BUG', 'bug'], ['PLUM', 'plum']
].map(([word, pic]) => { const at = word.search(/[AEIOU]/); return { word, pic, say: word.toLowerCase(), v: word[at].toLowerCase(), at }; });
// pictured words new to the game (clips in VOWEL_LINES, pictures added to things.js)
export const EN_NEW_WORDS = ['cap', 'bag', 'pan', 'pen', 'pin', 'fish'];
const enWord = say => EN_VWORDS.find(w => w.say === say);
// the word you get by changing the vowel, when we have its picture (nut -> net)
export const morphOf = (W, v) => enWord(W.say.slice(0, W.at) + v + W.say.slice(W.at + 1));
// the house mascots: the animals that "sing" each vowel
export const MASCOT = { a: 'cat', e: 'hen', i: 'pig', o: 'dog', u: 'bug' };
export const VOWELS = ['a', 'e', 'i', 'o', 'u'];
export const VOWEL_LINES = { find: 'Find the singers!', chant: 'A, E, I, O, U!', intro: 'These are the vowels. They are the singers!', inside: 'Every word has a singer inside!' };
// the madd intro (Arabic, ar-QA-AmalNeural like the math questions; tools/voice-qa/vowel_intro_ar.py)
export const MADD_LINES = { short: 'هَذَا صَوْتٌ قَصِير', alef: 'الأَلِفُ تَمُدُّ الصَّوْت', waw: 'الوَاوُ تَمُدُّ الصَّوْت', yaa: 'اليَاءُ تَمُدُّ الصَّوْت', letters: 'هَذِهِ حُرُوفُ المَدِّ: أَلِف، وَاو، يَاء' };

// Vowel houses: which houses stand, and from level 4 the vowel letter under each mascot
const HOUSES = [['a', 'o'], ['i', 'u'], ['a', 'o', 'u'], ['e', 'i', 'o'], ['a', 'e', 'u'], ['a', 'i', 'o', 'u'], ['a', 'e', 'i', 'o', 'u'], ['a', 'e', 'i', 'o', 'u'], ['a', 'e', 'i', 'o', 'u'], ['a', 'e', 'i', 'o', 'u']];
function housesLevel(i) {
  const vs = HOUSES[i], long = i >= 8; // the last two levels: the four-letter words
  const pool = EN_VWORDS.filter(w => vs.includes(w.v) && !Object.values(MASCOT).includes(w.say) && (long ? true : w.word.length === 3 || i >= 6));
  // every house gets a parcel first, then any
  const first = shuffle(vs.slice()).map(v => pick(pool.filter(w => w.v === v)));
  const rest = draw(pool.filter(w => !first.includes(w)), Math.max(0, VOWEL_ROUNDS - first.length), w => w.say);
  return { houses: vs, letters: i >= 3, rounds: shuffle(first.concat(rest)).slice(0, VOWEL_ROUNDS).map(w => ({ ...w, ans: w.v })) };
}

// Fix the word: which vowels the answers use and how many vowel tiles are offered
const SWAP = [
  { v: 'ao', n: 2 }, { v: 'aou', n: 2 }, { v: 'aou', n: 3 }, { v: 'iu', n: 3 }, { v: 'ae', n: 3 },
  { v: 'aeiou', n: 3 }, { v: 'aeiou', n: 3, long: true }, { v: 'aeiou', n: 4, long: true }, { v: 'aeiou', n: 5, long: true }, { v: 'aeiou', n: 3, morph: true }
];
function swapLevel(i) {
  const L = SWAP[i];
  let pool = EN_VWORDS.filter(w => L.v.includes(w.v) && w.at > 0 && (L.long || w.word.length === 3));
  if (L.morph) pool = EN_VWORDS.filter(w => VOWELS.some(v => v !== w.v && morphOf(w, v)));
  return {
    rounds: draw(pool, VOWEL_ROUNDS, w => w.say).map(w => {
      // the tiles: the right vowel, vowels that turn the word into another pictured word, then the far ones
      const morphs = VOWELS.filter(v => v !== w.v && morphOf(w, v));
      const others = shuffle(VOWELS.filter(v => v !== w.v && !morphs.includes(v)));
      const tiles = shuffle([w.v, ...shuffle(morphs), ...others].slice(0, L.n));
      return { ...w, tiles, ans: w.v };
    })
  };
}

// Singing vowels: levels 1-5 bring in one singer each (A, then E ...) among consonants (look-alikes later);
// levels 6-10 put a pictured word on the stage: find the singer inside it
const CONS = 'BCDFGHJKLMNPRSTVWZ', LOOK = { A: 'H', E: 'F', I: 'L', O: 'Q', U: 'V' };
function choirLevel(i) {
  if (i < 5) {
    const sing = VOWELS.slice(0, i + 1).map(v => v.toUpperCase());
    return {
      sing, rounds: Array.from({ length: VOWEL_ROUNDS }, (_, r) => {
        // one or two singers on a stage of six; from level 3 a look-alike stands in the crowd
        const n = r % 2 ? 2 : 1, vs = r === 0 ? [sing[sing.length - 1]] : Array.from({ length: n }, () => pick(sing));
        const crowd = shuffle([...CONS]).slice(0, 6 - vs.length);
        if (i >= 2) crowd[0] = LOOK[pick(sing)];
        return { letters: shuffle([...vs, ...crowd]), ans: 'vowels' };
      })
    };
  }
  const want = [['a'], ['e', 'i'], ['o', 'u'], VOWELS, VOWELS][i - 5], long = i === 9;
  const pool = EN_VWORDS.filter(w => want.includes(w.v) && (long ? w.word.length === 4 : w.word.length === 3));
  return { sing: VOWELS.map(v => v.toUpperCase()), words: true, rounds: draw(pool, VOWEL_ROUNDS, w => w.say).map(w => ({ ...w, letters: [...w.word], ans: 'vowels' })) };
}

// ---------------------------------------------------------------------------------------------
// Arabic madd. The letters (approved short clips, stretched long clips madd-<letter#>-<fa|ki|da>.mp3):
// clear, non-emphatic consonants; no أ (needs the bare ا), no و / ي as base letters, no ث (known clip issue),
// no ك (its «كُ» clip measures like «كَ»).
export const MADD_LETTERS = ['ب', 'م', 'ن', 'ل', 'ر', 'س', 'ف', 'د', 'ت', 'ج'].map(ch => LETTERS.findIndex(L => L.ch === ch));
export const MADD_OF = { fa: 'ا', ki: 'ي', da: 'و' };
const H = ['fa', 'ki', 'da'];
// a syllable: short «بُ» or long «بُو». `text` is the spoken line (and what is shown).
export const syl = (li, h, long) => {
  const s = SYLLABLES[li][H.indexOf(h)];
  return { li, h, long: !!long, short: s.tts, text: long ? s.tts + MADD_OF[h] : s.tts, ch: long ? s.ch + MADD_OF[h] : s.ch, id: `madd-${String(li + 1).padStart(2, '0')}-${h}` };
};
export const maddLines = () => MADD_LETTERS.flatMap(li => H.map(h => syl(li, h, true)));
const byCh = (...chs) => chs.map(c => LETTERS.findIndex(L => L.ch === c));
const ALL = MADD_LETTERS;
// long and short targets alternate in a shuffled order, so the child has to listen every time
const longs = () => shuffle([true, false, true, false, Math.random() < 0.5]);

// the caterpillar: three cards
const CATER = [
  { L: byCh('ب'), H: ['fa'], t: 'pair' }, { L: byCh('م', 'ن'), H: ['fa'], t: 'pair' }, { L: byCh('ب'), H, t: 'pair' },
  { L: byCh('م', 'ن'), H, t: 'pair' }, { L: byCh('ل', 'ر'), H, t: 'pair' }, { L: byCh('س', 'ف'), H, t: 'pair' },
  { L: byCh('د', 'ت', 'ج'), H, t: 'pair' }, { L: ALL, H, t: 'pair' }, { L: ALL, H, t: 'vowel' }, { L: ALL, H, t: 'mix' }
];
function caterLevel(i) {
  const C = CATER[i], ln = longs();
  return {
    rounds: Array.from({ length: VOWEL_ROUNDS }, (_, r) => {
      const li = pick(C.L), h = pick(C.H);
      let target, cards;
      if (C.t === 'vowel') { target = syl(li, h, true); cards = H.map(x => syl(li, x, true)); }
      else if (C.t === 'mix') { target = syl(li, h, ln[r]); const o = pick(H.filter(x => x !== h)); cards = [syl(li, h, false), syl(li, h, true), syl(li, o, !ln[r])]; }
      else {
        target = syl(li, h, ln[r]);
        // the same letter short and long, and a third card: another letter of the level (or a neighbour in the list)
        const other = pick(C.L.length > 1 ? C.L.filter(x => x !== li) : ALL.filter(x => x !== li).slice(0, 3));
        cards = [syl(li, h, false), syl(li, h, true), syl(other, h, Math.random() < 0.5)];
      }
      cards = shuffle(cards);
      return { target, cards, ans: cards.findIndex(c => c.text === target.text) };
    })
  };
}

// the train: the engine shows the short syllable; the wagon is ا / و / ي, or '' (no wagon: the sound stays short)
const TRAIN = [
  { L: byCh('ب', 'م', 'ن'), H: ['fa'] }, { L: byCh('ل', 'ر', 'س'), H: ['fa'] }, { L: byCh('ف', 'د', 'ت', 'ج'), H: ['fa'] },
  { L: byCh('ب', 'م', 'ن', 'ل', 'ر'), H: ['da'] }, { L: byCh('س', 'ف', 'د', 'ت', 'ج'), H: ['da'] },
  { L: byCh('ب', 'م', 'ن', 'ل', 'ر'), H: ['ki'] }, { L: byCh('س', 'ف', 'د', 'ت', 'ج'), H: ['ki'] },
  { L: ALL, H, longOnly: true }, { L: ALL, H, longOnly: true, n: 4 }, { L: ALL, H, n: 4 }
];
function trainLevel(i) {
  const T = TRAIN[i], ln = longs();
  return {
    rounds: Array.from({ length: VOWEL_ROUNDS }, (_, r) => {
      const li = pick(T.L), h = pick(T.H), long = T.longOnly ? true : ln[r];
      const target = syl(li, h, long), ans = long ? MADD_OF[h] : '';
      // wagons: the answer, «none» (until the long-only levels), and the other madd letters
      let wagons = [ans];
      if (!T.longOnly || T.n === 4) wagons.push(ans === '' ? MADD_OF[h] : '');
      for (const w of shuffle(['ا', 'و', 'ي'])) if (!wagons.includes(w)) wagons.push(w);
      wagons = shuffle(wagons.slice(0, T.n || 3));
      return { target, engine: syl(li, h, false), wagons, ans };
    })
  };
}

// the baskets: real words with an existing clip and picture, by their madd letter ('' = no madd).
// Words with a ligature on the madd letter (لاما) or a «لين» sound (مَوْز، بَيْت، غَيْم) are left out.
const bw = (pic, m) => {
  const src = WORDS.find(x => x.animal === pic) || LETTERS.find(x => x.animal === pic);
  return { pic, word: src.word, say: src.say, m, at: m ? src.word.indexOf(m) : -1 };
};
export const AR_VWORDS = [
  bw('gazelle', 'ا'), bw('goat', 'ا'), bw('giraffe', 'ا'), bw('horse', 'ا'), bw('crocodile', 'ا'),
  bw('whale', 'و'), bw('cup', 'و'), bw('sheep', 'و'), bw('sparrow', 'و'),
  bw('elephant', 'ي'), bw('milk', 'ي'), bw('bed', 'ي'),
  bw('camel', ''), bw('pen', ''), bw('fish', ''), bw('moon', ''), bw('grapes', ''), bw('carrot', ''), bw('shell', ''), bw('tiger', '')
];
const BASKETS = [['ا', 'و'], ['ا', 'ي'], ['و', 'ي'], ['ا', 'و', 'ي'], ['ا', 'و', 'ي'], ['ا', 'و', 'ي'], ['ا', ''], ['و', 'ي', ''], ['ا', 'و', 'ي', ''], ['ا', 'و', 'ي', '']];
function basketsLevel(i) {
  const bs = BASKETS[i], pool = AR_VWORDS.filter(w => bs.includes(w.m));
  const first = shuffle(bs.slice()).map(m => pick(pool.filter(w => w.m === m)));
  const rest = draw(pool.filter(w => !first.includes(w)), Math.max(0, VOWEL_ROUNDS - first.length), w => w.pic);
  return { baskets: bs, rounds: shuffle(first.concat(rest)).slice(0, VOWEL_ROUNDS).map(w => ({ ...w, ans: w.m })) };
}

// ---- Arabic letter shapes: a letter looks different at the start, in the middle and at the end of a word ----
// The word is shown as tiles, each letter in the shape it has inside this word (a zero width joiner on the
// joined side keeps the shape when the letter stands alone on its tile). The child finds the asked letter.
// Only words whose letters are all taught letters, without «لا», and nothing new is spoken: the word, the
// question «أين الحرف…؟» and «هذا حرف…» already have clips.
const NO_JOIN = 'أدذرزو', ZWJ = '\u200d';
export const shapeTiles = word => [...word].map((c, i, a) => (i > 0 && !NO_JOIN.includes(a[i - 1]) ? ZWJ : '') + c + (i < a.length - 1 && !NO_JOIN.includes(c) ? ZWJ : ''));
const AR_CHS = LETTERS.map(L => L.ch);
export const SHAPE_WORDS = [...WORDS, ...LETTERS].filter((w, i, a) => a.findIndex(x => x.word === w.word) === i && !w.word.includes('لا') && [...w.word].every(c => AR_CHS.includes(c)))
  .map(w => ({ pic: w.animal, word: w.word, say: w.say }));
const SHAPE_POS = ['start', 'start', 'end', 'end', 'mid', 'mid', 'any', 'any', 'any', 'any'];
function shapesLevel(i) {
  const want = SHAPE_POS[i], all = [];
  for (const w of SHAPE_WORDS) {
    const cs = [...w.word];
    cs.forEach((c, at) => {
      const pos = at === 0 ? 'start' : at === cs.length - 1 ? 'end' : 'mid';
      if ((want === 'any' || want === pos) && cs.indexOf(c) === cs.lastIndexOf(c)) all.push({ ...w, at, ch: c, pos, ans: at });
    });
  }
  shuffle(all);
  // five different words that ask for five different letters
  const rounds = [];
  for (const r of all) { if (rounds.length < VOWEL_ROUNDS && !rounds.some(x => x.word === r.word || x.ch === r.ch)) rounds.push(r); }
  for (const r of all) { if (rounds.length < VOWEL_ROUNDS && !rounds.some(x => x.word === r.word)) rounds.push(r); }
  return { rounds };
}

export const VOWEL_KINDS = ['houses', 'swap', 'choir', 'madd', 'train', 'baskets', 'shapes'];
export const VOWEL_LANG = { houses: 'en', swap: 'en', choir: 'en', madd: 'ar', train: 'ar', baskets: 'ar', shapes: 'ar' };
export const VOWEL_LEVELS = 10;
const MAKE = { houses: housesLevel, swap: swapLevel, choir: choirLevel, madd: caterLevel, train: trainLevel, baskets: basketsLevel, shapes: shapesLevel };
// What a level shows on the map: letters, not its number (owner, 27 Dec 2026: "in the letters world levels are letters").
// `is` tells which round teaches it, and that round comes first, so the circle never promises something the level lacks.
const Z = '\u200d', long = (ch, h) => { const t = syl(byCh(ch)[0], h, true); return { sign: t.ch, is: r => r.target.text === t.text }; };
const shape = (sign, is) => ({ sign, is: is || (r => shapeTiles(r.word)[r.at] === sign) }), any = ch => shape(ch, r => r.ch === ch);
const word = (pic, sign) => ({ sign, is: r => r.pic === pic }), has = sign => ({ sign, is: r => sign.toLowerCase().includes(r.v) });
const SIGNS = {
  shapes: [shape('س' + Z), shape('ق' + Z), shape(Z + 'ل'), shape(Z + 'م'), shape(Z + 'ح' + Z), shape(Z + 'ي' + Z), any('ن'), any('ج'), any('ف'), any('ك')],
  madd: [long('ب', 'fa'), long('م', 'fa'), long('ب', 'da'), long('ن', 'ki'), long('ل', 'da'), long('س', 'ki'), long('د', 'da'), long('ر', 'fa'), long('ج', 'ki'), long('ف', 'da')],
  train: [long('ن', 'fa'), long('س', 'fa'), long('ف', 'fa'), long('ب', 'da'), long('ج', 'da'), long('م', 'ki'), long('ت', 'ki'), long('ر', 'da'), long('د', 'ki'), long('ل', 'da')],
  baskets: [word('whale', 'حُو'), word('elephant', 'فِي'), word('cup', 'كُو'), word('gazelle', 'زَا'), word('milk', 'لِي'), word('horse', 'صَا'), word('giraffe', 'رَا'), word('sheep', 'رُو'), word('bed', 'رِي'), word('sparrow', 'فُو')],
  houses: ['AO', 'IU', 'AOU', 'EIO', 'AEU', 'A', 'E', 'I', 'O', 'U'].map(has),
  swap: ['AO', 'OU', 'AU', 'IU', 'AE', 'A', 'E', 'I', 'O', 'U'].map(has),
  choir: [...['A', 'E', 'I', 'O', 'U'].map(sign => ({ sign, is: r => r.letters.includes(sign) })), ...['A', 'EI', 'OU', 'AEI', 'IOU'].map(has)]
};
export const levelSign = (kind, i) => SIGNS[kind][i].sign;
export function vowelLevel(kind, i) {
  const { is } = SIGNS[kind][i]; let lv, at = -1;
  for (let k = 0; k < 400 && at < 0; k++) { lv = MAKE[kind](i); at = lv.rounds.findIndex(is); }
  if (at > 0) lv.rounds.unshift(...lv.rounds.splice(at, 1));
  return lv;
}

// the clips these games add (voice.js and tools/make-voice.js read them next to voiceLines() in data.js)
export function vowelVoiceLines() {
  return [
    ...maddLines().map(s => ({ id: s.id, text: s.text, note: `مد طويل ${s.ch} (المقطع القصير ممدوداً)` })),
    ...EN_NEW_WORDS.map(w => ({ id: `en-vword-${w}`, text: w, note: `word ${w.toUpperCase()}`, lang: 'en' })),
    ...Object.entries(VOWEL_LINES).map(([k, t]) => ({ id: `en-vowel-${k}`, text: t, note: 'vowel games', lang: 'en' })),
    ...Object.entries(MADD_LINES).map(([k, t]) => ({ id: `madd-intro-${k}`, text: t, note: 'شرح المد (المقدمة)' }))
  ];
}
