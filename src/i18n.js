// Interface language (menus, settings, on-screen instructions). This is separate from the
// learning track: an English-speaking family can learn Arabic letters with an English interface,
// and an Arabic-speaking family can learn English letters with an Arabic interface.
import { arDigits } from './data.js';

const AR_NUM = ['صفر', 'واحد', 'اثنين', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
const EN_NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
// one wagon, two wagons, three to ten wagons: three ways to say it in Arabic (d = the digits to show)
const arWagon = (n, d) => (n === 1 ? 'عربة واحدة' : n === 2 ? 'عربتان' : `${d} عربات`);
export const UI = {
  ar: {
    dir: 'rtl', switchTo: 'EN', switchLabel: 'English',
    sub: 'حديقة الحروف والأرقام', play: 'العب', gearhint: 'اضغط مطولاً – للوالدين', banner: 'حديقة الحروف',
    // home cards (worlds) and the game chips inside them
    review: 'مراجعة',
    worlds: { letter: 'الحروف', word: 'الكلمات', number: 'الأرقام', garage: 'المرآب', stickers: 'ملصقاتي' }, soundGames: 'ألعاب الأصوات', zoo: 'حديقتي', zooPlaces: ['الثلج', 'الغابة', 'المزرعة', 'البستان', 'البركة', 'الأدغال', 'السهل', 'الصحراء'], zooTray: { apple: 'تفاحة', carrot: 'جزرة', fish: 'سمكة', leaf: 'ورق شجر', ball: 'كرة', bubbles: 'فقاعات', dance: 'هيا نرقص' },
    modes: { letter: 'سباق الحروف', haraka: 'الحركات', mailbox: 'صندوق البريد', call: 'مَن يُنادي؟', number: 'العدّ', add: 'الجمع', sub: 'الطرح', mul: 'الضرب', div: 'القسمة', ntrain: 'قطار الأرقام', bridge: 'ابنِ الجسر', houses: 'بيوت الأصوات', swap: 'أصلح الكلمة', choir: 'الحروف المغنية', madd: 'الدودة المطاطة', train: 'قطار المد', baskets: 'سلال المد', shapes: 'أشكال الحرف' },
    // vowel games: the help line under the picture, and the two steps of the first-round guide
    // multiplication: what the picture shows (a groups of b), and the two steps of the first-round guide
    mhint: { hands: n => `الأيدي: ${n}، في كل يد خمسة أصابع ✋`, share: (t, k) => `${t} 🍎 لـ ${k} أصدقاء، كم لكل صديق؟`, bags: (t, k) => `${t} 🍎، في كل كيس ${k}، كم كيساً؟`, rows: (t, k) => `${t} 🍎 في ${k} صفوف، كم في كل صف؟`, baskets: (a, b) => `السلال: ${a}، في كل سلة: ${b} 🍎`, jumps: (a, b) => `القفزات: ${a}، كل قفزة: ${b}`, garden: (a, b) => `الصفوف: ${a}، في كل صف: ${b} 🍎`, table: (a, b) => `المجموعات: ${a}، في كل مجموعة: ${b} 🍎`, miss: (a, t) => `المجموعات: ${a}، التفاح كله: ${t} 🍎` },
    mguide: { share: ['نوزّع بالتساوي 🍎', 'كم أخذ كل صديق؟ 👇'], bags: ['نملأ كيساً بعد كيس', 'كم كيساً؟ 👇'], rows: ['نزرع صفوفاً متساوية 🌱', 'كم في كل صف؟ 👇'], baskets: ['عُدّ السلال واحدة واحدة 🧺', 'اختر عدد التفاح كله 👇'], jumps: ['تابع القفزات 🏎️', 'اختر أين تقف السيارة 👇'], garden: ['عُدّ صفاً صفاً 🌱', 'اختر عدد التفاح كله 👇'], table: ['انظر إلى الحيلة 👀', 'اختر الجواب 👇'] },
    nthint: {
      see: 'اضغط على القطار الصحيح 👇', look: '👀 انظر جيداً!', same: 'أي قطار مرّ من هنا؟', tap: 'اضغط على العربات لتركيبها 👇', go: 'اضغط هنا لتنطلق 👇', few: 'العربات لا تكفي!', many: 'العربات أكثر من اللازم!',
      which: (n, d, show) => (show ? `أي قطار فيه ${arWagon(n, d)}؟` : 'أي قطار هو؟ 👂'), is: (n, d) => (n === 2 ? 'هاتان ' : 'هذه ') + arWagon(n, d), build: (n, d, show) => (show ? `ركّب ${arWagon(n, d)}` : 'كم عربة سمعت؟ 👂')
    },
    bhint: { fit: 'كم لوحاً ينقص الجسر؟', add: 'كم لوحاً للجسرين معاً؟', sub: 'كم لوحاً بقي لنكمل الجسر؟', miss: 'كم لوحاً ينقص؟', mul: 'كم لوحاً لكل الجسور؟', fact: 'كم لوحاً في كل جسر؟', div: 'وزّع الألواح بالتساوي: كم لكل جسر؟', tap: 'اختر عدد الألواح 👇', few: (n, d) => (!n ? 'الألواح لا تكفي!' : n === 1 ? 'ينقص لوح واحد!' : n === 2 ? 'ينقص لوحان!' : n <= 10 ? `ينقص ${d} ألواح!` : `ينقص ${d} لوحاً!`), many: (n, d) => (!n ? 'الألواح أكثر من اللازم!' : n === 1 ? 'زاد لوح واحد!' : n === 2 ? 'زاد لوحان!' : n <= 10 ? `زادت ${d} ألواح!` : `زاد ${d} لوحاً!`) },
    vhint: { houses: 'ضع الصورة عند الحيوان الذي يشبه صوتها', swap: 'اختر الحرف الناقص', choir: 'جد الحروف المغنية A E I O U', madd: 'اسمع: صوت قصير أم طويل؟', train: 'اسمع، ثم اختر العربة: ا و ي أو لا شيء', baskets: 'اسمع الكلمة، وضعها في سلة حرف المد', shapes: 'أين هذا الحرف داخل الكلمة؟' },
    vguide: { houses: ['اسمع الكلمة 🔊', 'ضعها عند الحيوان الذي يشبه صوتها 🏠'], swap: ['اسمع الكلمة 🔊', 'اختر الحرف الناقص 👇'], choir: ['', 'اضغط على الحروف المغنية 🎵'], madd: ['اسمع الصوت 🔊', 'اختر الدودة بطول الصوت 🐛'], train: ['اسمع الصوت 🔊', 'اختر العربة التي تمد الصوت 🚂'], baskets: ['اسمع الكلمة 🔊', 'ضعها في سلة حرف المد 🧺'], shapes: ['انظر إلى هذا الحرف 👀', 'اضغط عليه داخل الكلمة 👇'] }, isNew: 'جديد', practice: 'تدريب', practicePick: 'أيَّ جدول تريد أن تتدرب عليه؟', practiceMix: 'كل الجداول', practiceOrdered: 'بالترتيب', practiceMixed: 'مخلوط', tricky: 'الصعبة عليّ',
    rep: { btn: 'تقرير التقدم', title: 'تقرير التقدم', track: { ar: 'المسار العربي', en: 'المسار الإنجليزي' }, letters: 'حروف تحتاج تدريباً (اضغط حرفاً لفتح مرحلته)', facts: 'حقائق ضرب تحتاج تدريباً', none: 'لا أخطاء مسجلة بعد 👍', practise: 'تدريب عليها', note: 'هذا التقرير يبقى على هذا الجهاز فقط.' }, addHint: 'كم تفاحة معاً؟', subHint: 'كم تفاحة بقيت؟',
    mailHint: 'استمع للكلمة، ثم ضع الطرد في صندوق أول حرف منها', mailAgain: 'استمع مرة أخرى',
    guide: { mail1: 'اسمع الكلمة 🔊', mail2: 'ضع الطرد في صندوق أول حرف 📮', add1: 'عُدّ التفاح 🍎', sub1: 'التفاح المشطوب يُؤخذ، عُدّ ما بقي 🍎', math2: 'اضغط على الجواب 👇' },
    aria: { help: 'كيف ألعب؟', picture: 'أظهر الصورة', lesson: 'الدرس', skip: 'تخطَّ', home: 'الرئيسية', track: 'لغة التعلّم', settings: 'الإعدادات', garage: 'المرآب', pause: 'استراحة', map: 'الخريطة', hear: 'استمع', book: 'ملصقاتي', again: 'مرة أخرى', next: 'التالي', resume: 'تابع', restart: 'من البداية', close: 'إغلاق' },
    pause: 'استراحة', settingsTitle: 'إعدادات الوالدين',
    vtest: 'تجربة الصوت', vinstall: 'تثبيت الصوت العربي',
    unlock: 'فتح كل المراحل', lock: 'إغلاق المراحل', reset: 'مسح التقدم', resetConfirm: 'اضغط مرة أخرى للتأكيد', resetDone: 'تم المسح ✓',
    opts: {
      sfx: 'المؤثرات الصوتية', music: 'الموسيقى', voice: 'نطق الحروف', haptics: 'الاهتزاز', hint: 'توهج المساعدة بعد الخطأ',
      tilt: 'القيادة بإمالة الجهاز', flip: 'عكس اتجاه الإمالة', speed: 'سرعة السيارة', voiceRate: 'سرعة النطق', voiceName: 'صوت القارئ',
      timer: 'مدة اللعب في اليوم (دقائق)', calm: 'الوضع الهادئ (حركة أقل)', bigText: 'خط أكبر', captions: 'كتابة ما يُنطق'
    },
    slow: 'بطيئة', normal: 'عادية', timerOff: 'بلا حد', sleepTitle: 'السيارة نائمة الآن', sleepSub: 'انتهى وقت اللعب اليوم. نلعب غداً!', sleepParent: 'للوالدين: وقت إضافي',
    vClips: n => `يستخدم التطبيق تسجيلات صوتية جاهزة (${n}) ✓`,
    vOk: name => `الصوت العربي متوفر: ${name} ✓`,
    vNoneApp: 'لا يوجد صوت عربي على هذا الجهاز. ثبّت اللغة العربية من إعدادات "تحويل النص إلى كلام" في الهاتف.',
    vNoneWeb: 'هذا المتصفح لا يحتوي على صوت عربي. جرّب متصفح Edge أو Safari، أو ثبّت اللغة العربية في إعدادات الجهاز.',
    vUnknown: 'اضغط "تجربة الصوت" للتأكد من نطق الحروف.',
    // the numbers are written as words, so a child who knows the digit shapes cannot just match them
    gate: (a, b) => `للوالدين فقط: ${a} × ${b} = ؟`, gateDigit: arDigits, gateWait: s => `حاول مرة أخرى بعد ${s} ثانية`,
    note: {
      parents: 'للوالدين', later: 'لاحقاً', newBtn: 'تحديث جديد', rateBtn: 'قيّم اللعبة',
      update: ['يوجد تحديث جديد! 🎉', 'نزلت نسخة أحدث من اللعبة. تقدّم طفلك محفوظ ولن يضيع.', 'حدّث الآن'],
      rate: ['قيّم LearningKart', 'تقييمك في المتجر يساعد عائلات أخرى على إيجاد اللعبة.', 'قيّم اللعبة']
    },
    askGrown: 'اطلب من شخص كبير', askBtn: 'أنا شخص كبير', pwPending: 'الدفع قيد الانتظار. سيُفتح كل شيء عند اكتماله.',
    pwTitle: 'افتح اللعبة كاملة', pwBody: (n, h, m) => `${n} كلمة جديدة في البيت والسوق والبحر والطبيعة${h ? `، و${h} حرفاً بالحركات (بَ بِ بُ)` : ''}${m ? `، و${m} مرحلة في صندوق البريد و«من ينادي؟» والحساب وألعاب المد والحروف المتحركة` : ''}، وكل ما يُضاف لاحقاً.`,
    pwFree: 'الحروف والأرقام مجانية دائماً.', pwBuy: p => `افتح الكل – ${p}`, pwRestore: 'استعادة الشراء', pwParents: 'للوالدين فقط',
    pwOk: 'شكراً! كل شيء مفتوح الآن 🎉', pwCancel: 'لم يتم الشراء.', pwFail: 'تعذّر الاتصال بالمتجر. حاول لاحقاً.', pwNone: 'لا يوجد شراء سابق لهذا الحساب.',
    pwWeb: 'الشراء متاح داخل التطبيق على الهاتف.', pwOwned: 'اللعبة كاملة ✓',
    collect: L => `اجمع حرف ${L.ch}`, apples: (d, n) => (n === 1 ? 'اجمع تفاحة واحدة' : n === 2 ? 'اجمع تفاحتين' : `اجمع ${d} تفاحات`), zero: 'صفر = لا شيء', friend: 'صديق جديد في حديقتك!',
    buildWord: W => `ابنِ كلمة ${W.word}`, wordDone: 'كلمة جديدة!', callDone: 'أذنك رائعة!', harakaCollect: L => `اقرأ ${L.ch} بالحركات`, harakaDone: 'أحسنت! قرأت الحركات', hnames: ['فتحة', 'كسرة', 'ضمة'], packs: { zoo: 'الحيوانات', home: 'البيت', market: 'السوق', sea: 'البحر', sky: 'الطبيعة' },
    garage: 'المرآب', gTabs: { body: 'السيارة', color: 'اللون', hat: 'القبعة', trail: 'الأثر', skin: 'الشخصية', pilot: 'الرفيق' }, gNext: n => `الهدية التالية عند ★ ${n}`, gAll: 'فتحت كل الهدايا! 🏆',
    garageNew: 'هدية جديدة في المرآب!', pilotNone: 'بدون', pilotEmpty: 'أكمل حرفاً ليركب صديق معك!', learnStars: 'نجوم التعلّم'
  },
  en: {
    dir: 'ltr', switchTo: 'ع', switchLabel: 'العربية',
    sub: 'Letters & Numbers Zoo', play: 'Play', gearhint: 'Hold – for parents', banner: 'Letter Zoo',
    review: 'Review',
    worlds: { letter: 'Letters', word: 'Words', number: 'Numbers', garage: 'Garage', stickers: 'Stickers' }, soundGames: 'Sound games', zoo: 'My zoo', zooPlaces: ['Snow', 'Forest', 'Farm', 'Garden', 'Pond', 'Jungle', 'Plain', 'Desert'], zooTray: { apple: 'Apple', carrot: 'Carrot', fish: 'Fish', leaf: 'Leaves', ball: 'Ball', bubbles: 'Bubbles', dance: 'Dance' },
    modes: { letter: 'Letter race', haraka: 'Harakat', mailbox: 'Mailbox', call: 'Who\'s calling?', number: 'Counting', add: 'Addition', sub: 'Subtraction', mul: 'Multiplication', div: 'Division', ntrain: 'Number train', bridge: 'Build the bridge', houses: 'Vowel houses', swap: 'Fix the word', choir: 'Singing vowels', madd: 'Stretchy caterpillar', train: 'Madd train', baskets: 'Madd baskets', shapes: 'Letter shapes' },
    mhint: { hands: n => `${n} hands · five fingers on each ✋`, share: (t, k) => `${t} 🍎 for ${k} friends. How many each?`, bags: (t, k) => `${t} 🍎, ${k} in every bag. How many bags?`, rows: (t, k) => `${t} 🍎 in ${k} rows. How many in each row?`, baskets: (a, b) => `${a} basket${a === '1' ? '' : 's'} · ${b} 🍎 in each`, jumps: (a, b) => `${a} jumps · ${b} steps each`, garden: (a, b) => `${a} rows · ${b} 🍎 in each`, table: (a, b) => `${a} groups · ${b} 🍎 in each`, miss: (a, t) => `${a} groups · ${t} 🍎 in all` },
    mguide: { share: ['Share the apples fairly 🍎', 'How many did each one get? 👇'], bags: ['Fill bag after bag', 'How many bags? 👇'], rows: ['Plant equal rows 🌱', 'How many in each row? 👇'], baskets: ['Count basket by basket 🧺', 'Tap how many apples in all 👇'], jumps: ['Follow the jumps 🏎️', 'Tap where the kart lands 👇'], garden: ['Count row by row 🌱', 'Tap how many apples in all 👇'], table: ['Look at the trick 👀', 'Tap the answer 👇'] },
    nthint: {
      see: 'Tap the right train 👇', look: '👀 Look carefully!', same: 'Which train passed by?', tap: 'Tap the wagons to hook them on 👇', go: 'Tap here to go 👇', few: 'Not enough wagons!', many: 'Too many wagons!',
      which: (n, d, show) => (show ? `Which train has ${d} wagon${n === 1 ? '' : 's'}?` : 'Which train is it? 👂'), is: (n, d) => (n === 1 ? 'This is one wagon' : `These are ${d} wagons`), build: (n, d, show) => (show ? `Hook on ${d} wagon${n === 1 ? '' : 's'}` : 'How many wagons did you hear? 👂')
    },
    bhint: { fit: 'How many planks are missing?', add: 'How many planks for both gaps?', sub: 'How many planks are still missing?', miss: 'How many planks are missing?', mul: 'How many planks for all the gaps?', fact: 'How many planks in each gap?', div: 'Share the planks fairly: how many for each gap?', tap: 'Tap how many planks 👇', few: (n, d) => (!n ? 'Not enough planks!' : n === 1 ? 'One plank is missing!' : `${d} planks are missing!`), many: (n, d) => (!n ? 'Too many planks!' : n === 1 ? 'One plank too many!' : `${d} planks too many!`) },
    vhint: { houses: 'Which animal sounds the same inside?', swap: 'Pick the missing vowel', choir: 'Find the singers: A E I O U', madd: 'Listen: short or long?', train: 'Listen, then pick the wagon: ا و ي or none', baskets: 'Listen, then put the word in its madd basket', shapes: 'Where is this letter inside the word?' },
    vguide: { houses: ['Listen to the word 🔊', 'Post it to the animal that sounds the same 🏠'], swap: ['Listen to the word 🔊', 'Pick the missing vowel 👇'], choir: ['', 'Tap the singing letters 🎵'], madd: ['Listen to the sound 🔊', 'Pick the caterpillar as long as the sound 🐛'], train: ['Listen to the sound 🔊', 'Pick the wagon that stretches the sound 🚂'], baskets: ['Listen to the word 🔊', 'Put it in the basket of its madd letter 🧺'], shapes: ['Look at this letter 👀', 'Tap it inside the word 👇'] }, isNew: 'NEW', practice: 'Practice', practicePick: 'Which table do you want to practise?', practiceMix: 'All tables', practiceOrdered: 'In order', practiceMixed: 'Mixed', tricky: 'My tricky ones',
    rep: { btn: 'Progress report', title: 'Progress report', track: { ar: 'Arabic track', en: 'English track' }, letters: 'Letters to practise (tap one to open its level)', facts: 'Times-table facts to practise', none: 'No mistakes recorded yet 👍', practise: 'Practise these', note: 'This report stays on this device only.' }, addHint: 'How many apples altogether?', subHint: 'How many apples are left?',
    mailHint: 'Listen to the word, then post the parcel in the box of its first letter', mailAgain: 'Listen again',
    guide: { mail1: 'Listen to the word 🔊', mail2: 'Post it in the box of the first letter 📮', add1: 'Count the apples 🍎', sub1: 'Crossed apples are taken away. Count the rest 🍎', math2: 'Tap the answer 👇' },
    aria: { help: 'How to play', picture: 'Show the picture', lesson: 'Lesson', skip: 'Skip', home: 'Home', track: 'Learning language', settings: 'Settings', garage: 'Garage', pause: 'Pause', map: 'Map', hear: 'Listen', book: 'Stickers', again: 'Again', next: 'Next', resume: 'Resume', restart: 'Restart', close: 'Close' },
    pause: 'Paused', settingsTitle: 'Parent settings',
    vtest: 'Test voice', vinstall: 'Install Arabic voice',
    unlock: 'Unlock all levels', lock: 'Lock levels', reset: 'Reset progress', resetConfirm: 'Tap again to confirm', resetDone: 'Progress reset ✓',
    opts: {
      sfx: 'Sound effects', music: 'Music', voice: 'Spoken letters', haptics: 'Vibration', hint: 'Help glow after a mistake',
      tilt: 'Tilt to steer', flip: 'Flip tilt direction', speed: 'Car speed', voiceRate: 'Speech speed', voiceName: 'Voice',
      timer: 'Play time per day (minutes)', calm: 'Calm mode (less motion)', bigText: 'Larger text', captions: 'Captions'
    },
    slow: 'Slow', normal: 'Normal', timerOff: 'No limit', sleepTitle: 'The kart is sleeping', sleepSub: 'Play time is over for today. See you tomorrow!', sleepParent: 'Parents: more time',
    vClips: n => `Using the built-in recorded voice (${n} clips) ✓`,
    vOk: name => `Arabic voice available: ${name} ✓`,
    vNoneApp: 'No Arabic voice on this device. Install Arabic in the phone\'s text-to-speech settings.',
    vNoneWeb: 'This browser has no Arabic voice. Try Edge or Safari, or install Arabic in the device settings.',
    vUnknown: 'Tap "Test voice" to check the letter voice.',
    gate: (a, b) => `Parents only: ${a} × ${b} = ?`, gateDigit: n => String(n), gateWait: s => `Try again in ${s} seconds`,
    note: {
      parents: 'For parents', later: 'Later', newBtn: 'New update', rateBtn: 'Rate the game',
      update: ['A new version is here! 🎉', 'There is a newer version of the game. Your child\'s progress is saved and stays.', 'Update now'],
      rate: ['Rate LearningKart', 'Your rating in the store helps other families find the game.', 'Rate the game']
    },
    askGrown: 'Ask a grown-up', askBtn: 'I am a grown-up', pwPending: 'The payment is pending. Everything unlocks when it completes.',
    pwTitle: 'Unlock the full game', pwBody: (n, h, m) => `${n} more words for home, market, sea and nature${h ? `, ${h} more Arabic letters with vowel marks` : ''}${m ? `, ${m} more mailbox, listening, math and vowel game levels` : ''}, plus everything added later.`,
    pwFree: 'Letters and numbers are always free.', pwBuy: p => `Unlock all – ${p}`, pwRestore: 'Restore purchase', pwParents: 'For parents only',
    pwOk: 'Thank you! Everything is unlocked 🎉', pwCancel: 'No purchase was made.', pwFail: 'Could not reach the store. Please try again later.', pwNone: 'No earlier purchase found for this account.',
    pwWeb: 'Purchases are available in the phone app.', pwOwned: 'Full game ✓',
    collect: L => `Find the letter ${L.ch}`, apples: (d, n) => (n === 1 ? 'Collect 1 apple' : `Collect ${d} apples`), zero: '0 = nothing', friend: 'A new friend in your zoo!',
    buildWord: W => `Build the word ${W.word}`, wordDone: 'You built a word!', callDone: 'Great listening!', harakaCollect: L => `Read ${L.ch} with its vowel marks`, harakaDone: 'Great reading!', hnames: ['fatha', 'kasra', 'damma'], packs: { zoo: 'Animals', home: 'Home', market: 'Market', sea: 'Sea', sky: 'Nature' },
    garage: 'Garage', gTabs: { body: 'Kart', color: 'Color', hat: 'Hat', trail: 'Trail', skin: 'Character', pilot: 'Friend' }, gNext: n => `Next prize at ★ ${n}`, gAll: 'Every prize is open! 🏆',
    garageNew: 'A new garage prize!', pilotNone: 'None', pilotEmpty: 'Finish a letter and a friend can ride with you!', learnStars: 'Learning stars'
  }
};
