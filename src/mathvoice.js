// Spoken lines of the number train (src/ntrain.js) and of «build the bridge» (src/bridge.js).
// Every text here has a recorded clip assets/voice/<id>.mp3: Namaa in Arabic, Heart (Kokoro) in English.
// A line without a clip is not spoken (the game says the numbers and shows the sign instead).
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
export const TRAIN_SEE_MAX = 6;                      // «which train has …» goes up to six
export function mathGameVoiceLines() {
  const out = [];
  for (const lang of ['ar', 'en']) {
    const add = (id, text, note) => out.push({ id: `${id.replace('-', `-${lang}-`)}`, text, note, ...(lang === 'en' ? { lang } : {}) }), T = TRAIN_SAY[lang];
    for (let n = 1; n <= 10; n++) { if (n <= TRAIN_SEE_MAX) add(`ntrain-which${n}`, T.which(n), 'number train'); add(`ntrain-is${n}`, T.is(n), 'number train'); add(`ntrain-build${n}`, T.build(n), 'number train'); }
    for (const [k, t] of Object.entries(T)) if (typeof t === 'string') add(`ntrain-${k}`, t, 'number train');
    for (const [k, t] of Object.entries(BRIDGE_SAY[lang])) add(`bridge-${k}`, t, 'build the bridge');
  }
  return out;
}
