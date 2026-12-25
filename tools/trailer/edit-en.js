// The cut of the English trailer. Lengths are in beats of the game's tune (116 bpm, one beat = 0.517 s);
// `in` is the second inside the filmed shot where the stretch starts. Words in captions: {y} = yellow, _ = a space kept together.
module.exports = {
  bpm: 116, w: 960, h: 540, scale: 2, tailBeats: 4.5, musicGain: 0.75, duckGain: 0.17, sfxGain: 1.5, voiceGain: 1,
  segs: [
    { shot: 'hero', in: 0, beats: 8, caps: [{ at: 4, text: '{y}RACE! CATCH! {p}LEARN!', size: 92, stagger: 0.517, slam: true, pos: '' }], sfxAdd: [{ at: 4, n: 'bump' }, { at: 5, n: 'bump' }, { at: 6, n: 'bump' }, { at: 6, n: 'star' }] },
    { shot: 'race', in: 8.25, beats: 2, voice: false },
    { shot: 'race', in: 11.0, beats: 7, voice: ['letter-03-name', 'letter-03-sound'], flash: false, caps: [{ at: 1.5, text: 'Every letter brings a {y}new_friend', size: 50, pos: 'side' }] },
    { shot: 'race2', in: 7.85, beats: 7, caps: [{ at: 0.6, text: 'In {y}English and {y}Arabic', size: 52, pos: 'side' }] },
    { shot: 'word', in: 7.75, beats: 3, voice: ['blend'], noSfx: ['gateOpen'] },
    { shot: 'word', in: 15.4, beats: 4, voice: false, flash: false, caps: [{ at: 0, text: 'Build {y}first_words', size: 56, pos: 'side' }] },
    { shot: 'count', in: 15.3, beats: 6, caps: [{ at: 0.5, text: 'Count {y}out_loud', size: 56, pos: 'side' }] },
    { shot: 'add', in: 0, beats: 8, voice: ['number', 'math'], caps: [{ at: 1, text: 'Add and {y}subtract', size: 64, pos: 'mid' }] },
    { shot: 'mul', in: 12.85, beats: 7, voice: ['num-en', 'number'], caps: [{ at: 0.6, text: '{y}Multiply with pictures', size: 46, pos: 'low' }] },
    { shot: 'sound2', in: 1.9, beats: 4, voice: ['letter-05-name'], caps: [{ at: 0.4, text: 'Play with {y}letter_sounds', size: 60, pos: 'low' }] },
    { shot: 'stickers', in: 0.2, beats: 3, caps: [{ at: 0.3, text: 'Collect {y}53_stickers', size: 64 }] },
    { shot: 'garage', in: 1.1, beats: 4, speed: 1.12, caps: [{ at: 0.4, len: 7.4, text: 'Build {y}your_own_kart', size: 58, pos: 'side' }] },
    { shot: 'garage', in: 6.2, beats: 4, speed: 1.18, flash: false },
    { shot: 'hub', in: 0, beats: 5, over: [{ type: 'dim' }, { type: 'badges', head: 'Safe for little learners', list: ['No ads', 'No subscription', 'Works offline'], step: 0.38 }], sfxAdd: [{ at: 0.7, n: 'pop' }, { at: 1.43, n: 'pop' }, { at: 2.17, n: 'pop' }] },
    { shot: 'title', in: 0, beats: 7.5, over: [{ type: 'end', tag: 'ABC · أ ب ت · 123', stores: [['Download on the', 'App Store'], ['Get it on', 'Google Play']], free: 'Free to start' }], sfxAdd: [{ at: 0.1, n: 'fanfare' }] }
  ]
};
