// Spoken lines of the number train (src/ntrain.js) and of «build the bridge» (src/bridge.js).
// Every text here has a recorded clip assets/voice/<id>.mp3: Namaa in Arabic, Heart (Kokoro) in English.
// A line without a clip is not spoken (the game says the numbers and shows the sign instead).
import { mathQuestion } from './data.js';
const AR_N = ['', '', '', 'ثَلَاثُ', 'أَرْبَعُ', 'خَمْسُ', 'سِتُّ', 'سَبْعُ', 'ثَمَانِي', 'تِسْعُ', 'عَشْرُ'];
const AR_G = ['', '', '', 'ثَلَاثِ', 'أَرْبَعِ', 'خَمْسِ', 'سِتِّ', 'سَبْعِ', 'ثَمَانِي', 'تِسْعِ', 'عَشْرِ'];
const EN_N = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
// Arabic counts one, two and three-to-ten in three different ways, so each number has its own sentence
const arWagons = n => (n === 1 ? 'عَرَبَةٌ وَاحِدَة' : n === 2 ? 'عَرَبَتَان' : AR_N[n] + ' عَرَبَات');
const arOfWagons = n => (n === 1 ? 'عَرَبَةٍ وَاحِدَة' : n === 2 ? 'عَرَبَتَيْن' : AR_G[n] + ' عَرَبَات');
const enWagons = n => `${EN_N[n]} wagon${n === 1 ? '' : 's'}`;

export const TRAIN_SAY = {
  ar: {
    which: n => `أَيُّ قِطَارٍ فِيهِ ${arWagons(n)}؟`, is: n => (n === 1 ? 'هَذِهِ ' : n === 2 ? 'هَاتَانِ ' : 'هَذِهِ ') + arWagons(n), build: n => `اِبْنِ قِطَاراً مِنْ ${arOfWagons(n)}`,
    look: 'اُنْظُرْ جَيِّداً!', same: 'أَيُّ قِطَارٍ مَرَّ مِنْ هُنَا؟', tap: 'اِضْغَطْ عَلَى الْعَرَبَاتِ لِتَرْكِيبِهَا', go: 'اِضْغَطْ عَلَى السَّيَّارَةِ لِتَنْطَلِق', count: 'هَيَّا نَعُدُّ مَعاً',
    few: 'الْعَرَبَاتُ لَا تَكْفِي!', many: 'الْعَرَبَاتُ أَكْثَرُ مِنَ اللَّازِم!'
  },
  en: {
    which: n => `Which train has ${enWagons(n)}?`, is: n => (n === 1 ? 'This is ' : 'These are ') + enWagons(n) + '.', build: n => `Build a train with ${enWagons(n)}.`,
    look: 'Look carefully!', same: 'Which train passed by?', tap: 'Tap the wagons to hook them on.', go: 'Tap the kart to go!', count: 'Let\'s count together.',
    few: 'Not enough wagons!', many: 'Too many wagons!'
  }
};
export const BRIDGE_SAY = {
  ar: {
    fit: 'كَمْ لَوْحاً يَنْقُصُ الْجِسْر؟', add: 'كَمْ لَوْحاً لِلْجِسْرَيْنِ مَعاً؟', sub: 'كَمْ لَوْحاً بَقِيَ لِنُكْمِلَ الْجِسْر؟', miss: 'كَمْ لَوْحاً يَنْقُص؟', mul: 'كَمْ لَوْحاً لِكُلِّ الْجُسُور؟', fact: 'كَمْ لَوْحاً فِي كُلِّ جِسْر؟',
    div: 'وَزِّعِ الْأَلْوَاحَ بِالتَّسَاوِي. كَمْ لَوْحاً لِكُلِّ جِسْر؟', few1: 'يَنْقُصُ لَوْحٌ وَاحِد!', few2: 'يَنْقُصُ لَوْحَان!', few: 'الْأَلْوَاحُ لَا تَكْفِي!', many1: 'لَوْحٌ وَاحِدٌ زَائِد!', many2: 'لَوْحَانِ زَائِدَان!', many: 'الْأَلْوَاحُ أَكْثَرُ مِنَ اللَّازِم!'
  },
  en: {
    fit: 'How many planks are missing?', add: 'How many planks for both gaps?', sub: 'How many planks are still missing?', miss: 'How many more planks do we need?', mul: 'How many planks for all the gaps?', fact: 'How many planks in each gap?',
    div: 'Share the planks fairly. How many for each gap?', few1: 'One plank is missing!', few2: 'Two planks are missing!', few: 'Not enough planks!', many1: 'One plank too many!', many2: 'Two planks too many!', many: 'Too many planks!'
  }
};
// «make ten» (src/tentrain.js, plan: docs/NUMBER-TRAIN.md): a wagon with ten seats
export const TEN_SAY = {
  ar: {
    fill: 'اِمْلَأِ الكَرَاسِيَّ الفَارِغَة، لِنُكْمِلَ العَشَرَة.', need: 'كَمْ رَاكِبًا نَحْتَاجُ لِنُكْمِلَ العَشَرَة؟', cross: 'أَكْمِلِ العَشَرَةَ أَوَّلًا.', all: 'كَمْ رَاكِبًا مَعًا؟',
    tap: 'اِسْحَبِ الرَّاكِبَ إِلَى الكُرْسِيّ.', pick: 'اِضْغَطْ عَلَى الرُّكَّابِ الَّذِينَ نَحْتَاجُهُمْ.', full: 'العَرَبَةُ امْتَلَأَت!',
    few: 'هُنَاكَ كُرْسِيٌّ فَارِغ. لَمْ تَكْتَمِلِ العَشَرَة.', many: 'العَرَبَةُ امْتَلَأَت، وَهُنَاكَ رَاكِبٌ زَائِد.', on: 'هَذِهِ عَشَرَة، وَنُكْمِلُ العَدّ.'
  },
  en: {
    fill: 'Fill the empty seats to make ten.', need: 'How many more do we need to make ten?', cross: 'First, make ten.', all: 'How many altogether?',
    tap: 'Move a passenger to an empty seat.', pick: 'Tap the passengers we need.', full: 'The wagon is full!',
    few: 'There is an empty seat. It is not ten yet.', many: 'The wagon is full, and someone has no seat.', on: 'This is ten, and we keep counting.'
  }
};
// the home mission of a level: the same idea with real things («مهمة البيت»)
export const HOME_SAY = {
  ar: {
    fill: 'ضَعْ سِتَّ مَلَاعِقَ عَلَى الطَّاوِلَة. كَمْ مِلْعَقَةً نُضِيفُ لِنُكْمِلَ العَشَرَة؟', need: 'فِي الصَّحْنِ سَبْعُ تَمَرَات. كَمْ تَمْرَةً نُحْضِرُ لِنُكْمِلَ العَشَرَة؟',
    cross: 'عِنْدَنَا تِسْعَةُ جَوَارِبَ وَأَرْبَعَةُ جَوَارِب. نُكْمِلُ العَشَرَةَ أَوَّلًا. كَمْ جَوْرَبًا مَعًا؟'
  },
  en: {
    fill: 'Put six spoons on the table. How many more spoons make ten?', need: 'There are seven dates on the plate. How many more dates make ten?', cross: 'We have nine socks and four socks. Make ten first. How many socks altogether?'
  }
};
export const TEN_CROSS = [9, [2, 3, 4, 5, 6, 7, 8, 9]];       // the sums over ten that have a recorded question: 9 + 2 … 9 + 9
export const TRAIN_SEE_MAX = 6;                      // «which train has …» goes up to six
export function mathGameVoiceLines() {
  const out = [];
  for (const lang of ['ar', 'en']) {
    const add = (id, text, note) => out.push({ id: `${id.replace('-', `-${lang}-`)}`, text, note, ...(lang === 'en' ? { lang } : {}) }), T = TRAIN_SAY[lang];
    for (let n = 1; n <= 10; n++) { if (n <= TRAIN_SEE_MAX) add(`ntrain-which${n}`, T.which(n), 'number train'); add(`ntrain-is${n}`, T.is(n), 'number train'); add(`ntrain-build${n}`, T.build(n), 'number train'); }
    for (const [k, t] of Object.entries(T)) if (typeof t === 'string') add(`ntrain-${k}`, t, 'number train');
    for (const [k, t] of Object.entries(BRIDGE_SAY[lang])) add(`bridge-${k}`, t, 'build the bridge');
    for (const [k, t] of Object.entries(TEN_SAY[lang])) add(`ntrain-ten-${k}`, t, 'make ten');
    for (const [k, t] of Object.entries(HOME_SAY[lang])) add(`home-ten-${k}`, t, 'home mission');
    if (lang === 'ar') for (const b of TEN_CROSS[1]) out.push({ id: `math-ar-add-${TEN_CROSS[0]}-${b}`, text: mathQuestion('add', TEN_CROSS[0], b), note: 'make ten' });
  }
  return out;
}
