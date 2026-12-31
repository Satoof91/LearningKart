// Why an answer was wrong: the spoken lines, and the choice of the line that fits the mistake.
// The rule in every game: first say what the child's answer means, then the picture shows the difference, then the
// child tries again. Never only a cross and a sound. The clips are assets/voice/why-<ar|en>-<key>.mp3 (Namaa / Heart);
// a line without a clip is written on the board but not spoken.
export const WHY = {
  ar: {
    // addition and subtraction
    addOne: 'هَذِهِ مَجْمُوعَةٌ وَاحِدَةٌ فَقَط. نَعُدُّ المَجْمُوعَتَيْنِ مَعًا.', addFew: 'هَذَا أَقَلّ. مَا زَالَ هُنَاكَ تُفَّاحٌ لَمْ نَعُدَّه.', addMany: 'هَذَا أَكْثَر. انْتَهَى التُّفَّاحُ قَبْلَ هَذَا العَدَد.',
    subAll: 'هَذَا عَدَدُ التُّفَّاحِ قَبْلَ أَنْ نَأْخُذَ مِنْه.', subTook: 'هَذَا مَا أَخَذْنَاه. نَعُدُّ مَا بَقِي.', subFew: 'هَذَا أَقَلّ. بَقِيَ تُفَّاحٌ أَكْثَر.', subMany: 'هَذَا أَكْثَر. بَعْضُ التُّفَّاحِ ذَهَب.',
    // hands first
    addTap: 'اِضْغَطْ عَلَى التُّفَّاحِ لِنَعُدَّهُ مَعًا.', subTap: 'نَأْخُذُ مِنَ التُّفَّاح. اِضْغَطْ عَلَيْه.', mulTap: 'اِضْغَطْ عَلَى كُلِّ سَلَّةٍ لِنَعُدَّهَا.', divTap: 'أَعْطِ كُلَّ صَدِيقٍ تُفَّاحَة.', bagTap: 'اِضْغَطْ لِنَمْلَأَ كِيسًا.',
    // multiplication
    mulAdd: 'هَذَا جَمْعُ العَدَدَيْن. الضَّرْبُ مَجْمُوعَاتٌ مُتَسَاوِيَة.', mulLess1: 'نَسِينَا مَجْمُوعَةً وَاحِدَة.', mulMore1: 'هَذِهِ مَجْمُوعَةٌ زَائِدَة.', mulFew: 'هَذَا أَقَلُّ مِنَ المَجْمُوعَاتِ كُلِّهَا.', mulMany: 'هَذَا أَكْثَرُ مِنَ المَجْمُوعَاتِ كُلِّهَا.',
    missFew: 'لَا يَكْفِي. نَحْتَاجُ أَكْثَرَ فِي كُلِّ مَجْمُوعَة.', missMany: 'هَذَا كَثِير. نَحْتَاجُ أَقَلَّ فِي كُلِّ مَجْمُوعَة.',
    hands: 'الضَّرْبُ فِي خَمْسَة: نَعُدُّ الأَيْدِي. فِي كُلِّ يَدٍ خَمْسَةُ أَصَابِع.', tens: 'الضَّرْبُ فِي عَشَرَة: نَعُدُّ عَشَرَةً عَشَرَة.',
    // division
    divShare: 'القِسْمَةُ: نُوَزِّعُ بِالتَّسَاوِي. وَاحِدَةٌ لَك، وَوَاحِدَةٌ لَك.', divBags: 'نَضَعُ العَدَدَ نَفْسَهُ فِي كُلِّ كِيس.', divRows: 'نَزْرَعُ التُّفَّاحَ فِي صُفُوفٍ مُتَسَاوِيَة.', divSign: 'عَلَامَةُ القِسْمَةِ تَعْنِي: نُوَزِّعُ بِالتَّسَاوِي.',
    askShare: 'كَمْ تُفَّاحَةً لِكُلِّ صَدِيق؟', askBags: 'كَمْ كِيسًا نَحْتَاج؟', askRows: 'كَمْ تُفَّاحَةً فِي كُلِّ صَفّ؟',
    divFew: 'بَقِيَ تُفَّاحٌ لَمْ نُوَزِّعْه.', divMany: 'لَا يَكْفِي التُّفَّاحُ لِلْجَمِيع.', divWho: 'هَذَا عَدَدُ الأَصْدِقَاء. نُرِيدُ نَصِيبَ كُلِّ وَاحِد.', bagFew: 'بَقِيَ تُفَّاحٌ خَارِجَ الأَكْيَاس.', bagMany: 'هُنَاكَ كِيسٌ فَارِغ. لَا نَحْتَاجُهُ.', bagSize: 'هَذَا مَا فِي الكِيسِ الوَاحِد. نَعُدُّ الأَكْيَاس.',
    // the number train, the bridge and the counting race
    trainMore: 'العَرَبَاتُ هُنَا أَكْثَر. نُرِيدُ:', trainLess: 'العَرَبَاتُ هُنَا أَقَلّ. نُرِيدُ:', noWagon: 'هُنَاكَ مَنْ بَقِيَ بِلَا عَرَبَة. نُضِيفُ عَرَبَات.', empty: 'هُنَاكَ عَرَبَةٌ فَارِغَة. نَأْخُذُ الزَّائِد.', raceNum: 'جَمَعْنَا هَذَا العَدَدَ مِنَ التُّفَّاح:',
    // the marks, the mailbox and the sound games
    hfa: 'الفَتْحَةُ شَرْطَةٌ أَعْلَى الحَرْف.', hki: 'الكَسْرَةُ شَرْطَةٌ تَحْتَ الحَرْف.', hda: 'الضَّمَّةُ وَاوٌ صَغِيرَةٌ أَعْلَى الحَرْف.', start: 'نَسْمَعُ أَوَّلَ الكَلِمَة.',
    wasShort: 'هَذَا قَصِير. نُرِيدُ الصَّوْتَ الطَّوِيل.', wasLong: 'هَذَا طَوِيل. نُرِيدُ الصَّوْتَ القَصِير.', needWagon: 'الصَّوْتُ طَوِيل، يَحْتَاجُ عَرَبَة.', noNeed: 'الصَّوْتُ قَصِير، لَا يَحْتَاجُ عَرَبَة.', otherWagon: 'هَذِهِ العَرَبَةُ لَهَا صَوْتٌ آخَر.',
    red: 'حَرْفُ المَدِّ لَوْنُهُ أَحْمَر. نَسْمَعُ الكَلِمَةَ مَرَّةً أُخْرَى.', noMadd: 'لَيْسَ فِي الكَلِمَةِ صَوْتٌ طَوِيل.'
  },
  en: {
    addOne: 'That is only one group. Let\'s count both groups together.', addFew: 'Too few. There are still apples we did not count.', addMany: 'Too many. The apples ran out before that number.',
    subAll: 'That is how many there were before we took some away.', subTook: 'That is how many we took away. Let\'s count what is left.', subFew: 'Too few. More apples are left.', subMany: 'Too many. Some of the apples are gone.',
    addTap: 'Tap the apples, and we count them together.', subTap: 'Now we take some apples away. Tap them.', mulTap: 'Tap each basket, and we count them.', divTap: 'Give every friend an apple.', bagTap: 'Tap to fill a bag.',
    mulAdd: 'That is adding the two numbers. Times means equal groups.', mulLess1: 'We left out one group.', mulMore1: 'That is one group too many.', mulFew: 'That is less than all the groups together.', mulMany: 'That is more than all the groups together.',
    missFew: 'Not enough. Every group needs more.', missMany: 'Too many. Every group needs fewer.',
    hands: 'Times five: we count hands. Every hand has five fingers.', tens: 'Times ten: we count in tens.',
    divShare: 'Dividing means sharing fairly: one for you, and one for you.', divBags: 'We put the same number in every bag.', divRows: 'We plant the apples in equal rows.', divSign: 'The divide sign means: share fairly.',
    askShare: 'How many apples does each friend get?', askBags: 'How many bags do we need?', askRows: 'How many apples in each row?',
    divFew: 'Some apples are not shared out yet.', divMany: 'There are not enough apples for everyone.', divWho: 'That is how many friends there are. We want what each one gets.', bagFew: 'Some apples are still outside the bags.', bagMany: 'There is an empty bag. We do not need it.', bagSize: 'That is what goes in one bag. Let\'s count the bags.',
    trainMore: 'This train has more wagons. We want:', trainLess: 'This train has fewer wagons. We want:', noWagon: 'Somebody has no wagon. Let\'s add more.', empty: 'There is an empty wagon. Let\'s take off the extra.', raceNum: 'This is how many apples we collected:',
    start: 'Listen to how the word starts.', notSame: 'Those two do not sound the same inside.', otherWord: 'Now it is a different word.', noFit: 'That letter does not fit here.', noSing: 'That letter does not sing. The singers are A, E, I, O, and U.'
  }
};
// what to look at in the letter that is asked for (the English track says «B is for bear» instead)
export const LETTER_CLUE = {
  'أ': 'الأَلِفُ خَطٌّ وَاقِف، وَعَلَيْهِ هَمْزَة.', 'ب': 'البَاءُ تَحْتَهَا نُقْطَةٌ وَاحِدَة.', 'ت': 'التَّاءُ عَلَيْهَا نُقْطَتَان.', 'ث': 'الثَّاءُ عَلَيْهَا ثَلَاثُ نُقَط.', 'ج': 'الجِيمُ فِي بَطْنِهَا نُقْطَة.', 'ح': 'الحَاءُ لَيْسَ لَهَا نُقَط.', 'خ': 'الخَاءُ عَلَيْهَا نُقْطَة.',
  'د': 'الدَّالُ لَيْسَ لَهَا نُقَط.', 'ذ': 'الذَّالُ عَلَيْهَا نُقْطَة.', 'ر': 'الرَّاءُ لَيْسَ لَهَا نُقَط.', 'ز': 'الزَّايُ عَلَيْهَا نُقْطَة.', 'س': 'السِّينُ لَهَا أَسْنَان، وَلَيْسَ لَهَا نُقَط.', 'ش': 'الشِّينُ لَهَا أَسْنَان، وَعَلَيْهَا ثَلَاثُ نُقَط.', 'ص': 'الصَّادُ لَيْسَ لَهَا نُقَط.', 'ض': 'الضَّادُ عَلَيْهَا نُقْطَة.',
  'ط': 'الطَّاءُ لَهَا عَصَا طَوِيلَة، وَلَيْسَ لَهَا نُقَط.', 'ظ': 'الظَّاءُ لَهَا عَصَا طَوِيلَة، وَعَلَيْهَا نُقْطَة.', 'ع': 'العَيْنُ لَيْسَ لَهَا نُقَط.', 'غ': 'الغَيْنُ عَلَيْهَا نُقْطَة.', 'ف': 'الفَاءُ عَلَيْهَا نُقْطَةٌ وَاحِدَة.', 'ق': 'القَافُ عَلَيْهَا نُقْطَتَان.', 'ك': 'الكَافُ فِي دَاخِلِهَا هَمْزَةٌ صَغِيرَة.',
  'ل': 'اللَّامُ طَوِيلَة، وَآخِرُهَا مِثْلُ الصَّنَّارَة.', 'م': 'المِيمُ لَهَا رَأْسٌ مُدَوَّر، وَذَيْل.', 'ن': 'النُّونُ مِثْلُ الصَّحْن، وَعَلَيْهَا نُقْطَة.', 'ه': 'حَرْفُ الهَاءِ مُدَوَّرٌ مِثْلُ الدَّائِرَة.', 'و': 'الوَاوُ رَأْسُهَا مُدَوَّر، وَذَيْلُهَا إِلَى أَسْفَل.', 'ي': 'اليَاءُ تَحْتَهَا نُقْطَتَان.'
};
// the picture's words without the marks, for the sign on the board
export const sign = t => t.replace(/[\u064C-\u0652\u0670]/g, '');        // the same, but «راكبًا» keeps its two fathas
export const plain = t => t.replace(/[\u064B-\u0652\u0670]/g, '');

// ---------- which line fits the mistake ----------
export function whySum(op, P, n) {
  if (op === 'sub') return n === P.a && P.b ? 'subAll' : n < P.ans ? (n === P.b ? 'subTook' : 'subFew') : n === P.b ? 'subTook' : 'subMany';
  return (n === P.a || n === P.b) && P.a && P.b ? 'addOne' : n < P.ans ? 'addFew' : 'addMany';
}
// g groups of s
export function whyMul(g, s, n) {
  const ans = g * s; if (s === 0 || g === 1) return n === g + s && s ? 'mulAdd' : n < ans ? 'mulFew' : 'mulMany';
  return n === ans - s ? 'mulLess1' : n === ans + s ? 'mulMore1' : n === g + s ? 'mulAdd' : n < ans ? 'mulFew' : 'mulMany';
}
export const whyMiss = (ans, n) => (n < ans ? 'missFew' : 'missMany');
// t apples: shared among k friends (share, rows), or packed into bags of k (bags)
export const whyDiv = (kind, k, ans, n) => (kind === 'bags' ? (n === k ? 'bagSize' : n < ans ? 'bagFew' : 'bagMany') : kind === 'share' && n === k ? 'divWho' : n < ans ? 'divFew' : 'divMany');

export function whyVoiceLines() {
  const out = [];
  for (const lang of ['ar', 'en']) for (const [k, text] of Object.entries(WHY[lang])) out.push({ id: `why-${lang}-${k}`, text, note: lang === 'ar' ? 'شرح الخطأ' : 'why it is wrong', ...(lang === 'en' ? { lang } : {}) });
  Object.values(LETTER_CLUE).forEach((text, i) => out.push({ id: `why-ar-letter-${String(i + 1).padStart(2, '0')}`, text, note: 'شكل الحرف' }));
  out.push({ id: 'en-math-divided', text: 'divided by', note: 'math sign', lang: 'en' });
  return out;
}
