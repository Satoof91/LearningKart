// The cut of the Arabic trailer (see edit-en.js for the notation). It opens with the idea of the game
// (two cards over the world), then a countdown at the start line, then the gameplay.
module.exports = {
  bpm: 116, w: 960, h: 540, scale: 2, tailBeats: 4.5, musicGain: 0.75, duckGain: 0.17, sfxGain: 1.5, voiceGain: 1,
  holeBeats: [7.7, 12], // the music drops out for the countdown and returns on «انطلق!»
  segs: [
    { shot: 'title', in: 0, beats: 8, over: [{ type: 'dim' }], caps: [
      { at: 0.3, len: 3.4, text: 'ماذا لو صار {y}التعلّم {p}سباقًا؟', size: 84, pos: 'mid', stagger: 0.16 },
      { at: 3.9, len: 4.1, text: 'لعبة سباق تعلّم طفلك {y}الحروف {y}والأرقام {y}والكلمات', size: 66, pos: 'mid', stagger: 0.14 }],
      sfxAdd: [{ at: 0.3, n: 'pop' }, { at: 3.9, n: 'pop' }] },
    { shot: 'start', in: 1.43, beats: 8, voice: ['letter-02-intro'], noSfx: ['whoosh'], caps: [
      { at: 1, len: 0.95, text: '٣', size: 240, pos: 'mid', slam: true }, { at: 2, len: 0.95, text: '{y}٢', size: 240, pos: 'mid', slam: true }, { at: 3, len: 0.95, text: '{p}١', size: 240, pos: 'mid', slam: true },
      { at: 4, len: 2.2, text: '{y}انطلق!', size: 190, pos: 'mid', slam: true }],
      sfxAdd: [{ at: 1, n: 'count', a: [0] }, { at: 2, n: 'count', a: [0] }, { at: 3, n: 'count', a: [0] }, { at: 4, n: 'count', a: [6] }, { at: 4, n: 'boost' }, { at: 4, n: 'gateOpen' }] },
    { shot: 'hero', in: 0, beats: 8, voice: ['letter-02-name', 'praise'], caps: [{ at: 4, text: '{y}سابِق! اجمَع! {p}تعلَّم!', size: 96, stagger: 0.517, slam: true }], sfxAdd: [{ at: 4, n: 'bump' }, { at: 5, n: 'bump' }, { at: 6, n: 'bump' }, { at: 6, n: 'star' }] },
    { shot: 'race', in: 11.0, beats: 7, voice: ['letter-03-name', 'letter-03-snd', 'letter-03-word'], caps: [{ at: 1.2, text: 'مع كل حرف {y}صديق_جديد', size: 58, pos: 'side' }] },
    { shot: 'race2', in: 7.85, beats: 7, caps: [{ at: 0.6, text: 'بالعربية {y}والإنجليزية', size: 58, pos: 'side' }] },
    { shot: 'word', in: 7.75, beats: 3, voice: false, noSfx: ['gateOpen'] },
    { shot: 'word', in: 15.75, beats: 5, flash: false, caps: [{ at: 0, text: 'كوّن {y}أولى_الكلمات', size: 60, pos: 'side' }] },
    { shot: 'count', in: 15.3, beats: 6, caps: [{ at: 0.5, text: 'عُدّ {y}بصوت_عالٍ', size: 60, pos: 'side' }] },
    { shot: 'mul', in: 17.9, beats: 8, voice: ['num-ar'], caps: [{ at: 0.6, text: 'جمع وطرح {y}وضرب_بالصور', size: 50, pos: 'low' }] },
    { shot: 'sound1', in: 0, beats: 4, voice: ['letter-25-snd'], caps: [{ at: 0.4, text: 'العب {y}بأصوات_الحروف', size: 60, pos: 'mid' }] },
    { shot: 'stickers', in: 0.2, beats: 3, caps: [{ at: 0.3, text: 'اجمع {y}٥٣_ملصقًا', size: 66 }] },
    { shot: 'garage', in: 1.1, beats: 4, speed: 1.12, caps: [{ at: 0.4, len: 7.4, text: 'صمّم {y}سيارتك', size: 64, pos: 'side' }] },
    { shot: 'garage', in: 6.2, beats: 4, speed: 1.18, flash: false },
    { shot: 'hub', in: 0, beats: 5, over: [{ type: 'dim' }, { type: 'badges', head: 'آمنة لصغارك', list: ['بلا إعلانات', 'بلا اشتراك', 'تعمل بلا إنترنت'], step: 0.38 }], sfxAdd: [{ at: 0.7, n: 'pop' }, { at: 1.43, n: 'pop' }, { at: 2.17, n: 'pop' }] },
    { shot: 'title', in: 4.4, beats: 7.5, over: [{ type: 'end', tag: 'ABC · أ ب ت · 123', stores: [['حمّلها من', 'App Store'], ['حمّلها من', 'Google Play']], free: 'ابدأ مجانًا' }], sfxAdd: [{ at: 0.1, n: 'fanfare' }] }
  ]
};
