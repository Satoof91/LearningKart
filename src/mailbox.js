// Mailbox mode («أول حرف» / first letter): the child hears a word, sees its picture on a parcel, and posts the
// parcel in the mailbox whose letter the word starts with. One level per letter of the track.
// Pictures are the letter animals and the word-mode words (animals and objects). Every spoken line is a text
// that already has a recorded clip (see voiceLines() in data.js), so this mode needs no new recordings:
//   the word itself (say), the first-sound chain («بَ، بَ، بَطَّة») or «B is for bear.», «هَذَا حَرْفُ …».
import { TRACKS } from './data.js';

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// every picture of a track with the letter its word starts with, and what the voice says once it is posted
const cache = {};
function items(lang) {
  if (cache[lang]) return cache[lang];
  const tr = TRACKS[lang], out = [], seen = new Set();
  const letterOf = ch => tr.letters.find(x => x.ch === ch);
  const add = (first, it) => {
    const key = first + '|' + it.animal;
    if (!letterOf(first) || seen.has(key)) return;
    seen.add(key); out.push({ first, ...it });
  };
  // the letter animals whose word starts with their letter (English X is "Ox": skipped here; the word OX covers O)
  for (const L of tr.letters) {
    const first = lang === 'en' ? L.word[0].toUpperCase() : L.word[0];
    if (first !== L.ch) continue; // only lines that teach the right sound: «X is for ox» would not
    add(first, { say: L.say, animal: L.animal, sound: tr.lines.sound(L) });
  }
  // the words of word mode
  for (const W of tr.words) {
    const first = W.parts[0];
    const L = letterOf(first); if (!L) continue;
    add(first, { say: W.say, animal: W.animal, sound: lang === 'ar' ? [W.onset, W.onset, W.say] : [L.name, W.say] });
  }
  return (cache[lang] = out);
}
const itemsFor = (lang, ch) => items(lang).filter(x => x.first === ch);

// a letter has a level when at least one picture starts with it (English X has none)
export function mailPlayable(lang, i) {
  const L = TRACKS[lang].letters[i];
  return !!L && itemsFor(lang, L.ch).length > 0;
}

// one level: three mailboxes (the level's letter + two letters from the easy-first distractor ladder)
// and three or four parcels (one or two pictures for the level's letter, one for each other box). The first parcel is always the
// level's letter, so a child who only knows that one still starts with a success.
export function mailLevel(lang, index) {
  const tr = TRACKS[lang], T = tr.letters[index];
  const ok = L => L && L.ch !== T.ch && itemsFor(lang, L.ch).length > 0;
  let pool = shuffle(tr.distractors(index, false).filter(ok));
  if (pool.length < 2) pool = pool.concat(shuffle(tr.letters.filter(L => ok(L) && !pool.includes(L))));
  const others = pool.slice(0, 2);
  const boxes = shuffle([T, ...others]);
  const box = L => boxes.indexOf(L);
  const mine = shuffle(itemsFor(lang, T.ch).slice()).slice(0, 2);
  const rest = others.map(L => ({ ...shuffle(itemsFor(lang, L.ch).slice())[0], box: box(L) }));
  const parcels = [{ ...mine[0], box: box(T) }].concat(shuffle(mine.slice(1).map(x => ({ ...x, box: box(T) })).concat(rest)));
  return { boxes, parcels };
}
