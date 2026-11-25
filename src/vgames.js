// The six vowel games on one calm board screen (#vg), see src/vowels.js for what each one teaches.
// The flow is the one of the other board games (mailbox, addition): 5 rounds, a guided first round with the
// hand, help after two mistakes, a celebration that stays 2 s on screen (owner), stars on the shared end card.
// Each game below only says how a round looks, what it says, and what a right or wrong tap does.
import { vowelLevel, VOWEL_LINES, MADD_LINES, MASCOT, VOWELS, morphOf, syl, MADD_OF, shapeTiles } from './vowels.js';
import { MADD_ENABLED } from './data.js';
import { Voice } from './voice.js';
import { Sound } from './audio.js';
import { Store } from './store.js';

let X = null; // main.js helpers: S, TR(), ui(), thumb, haptic, sleep, showScreen, boardEnd, boardCheer, guide, prepBoard
let G = null; // the level being played
const $ = id => document.getElementById(id);
const shake = el => { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
const live = run => G && run === G.run && X.S.mode === 'vg';
const R = () => G.lv.rounds[G.round];
const btn = (cls, k, html, aria) => `<button class="${cls}" data-k="${k}"${aria ? ` aria-label="${aria}"` : ''}>${html}</button>`;
const letterLine = ch => X.TR().lines.wrong(X.TR().letters.find(L => L.ch === ch)); // "That is the letter A."
const letterOf = ch => X.TR().letters.find(L => L.ch === ch);
const nameLine = ch => X.TR().letters.find(L => L.ch === ch).name;              // "Letter A"
// a bell for each vowel (pentatonic, so any order of found singers sounds like a tune)
const BELL = { A: 523, E: 587, I: 659, O: 784, U: 880 };
const bell = (v, at = 0) => { const f = BELL[v] || 700; Sound.tone(f, 0.7, { type: 'sine', vol: 0.15, at }); Sound.tone(f * 2.01, 0.45, { type: 'sine', vol: 0.05, at }); Sound.tone(f * 3.02, 0.25, { type: 'sine', vol: 0.025, at }); };
const fly = (from, to, scale = 0.2) => {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  from.style.transform = `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(${scale})`;
  from.classList.add('fly');
};
const parcel = (img, extra = '') => `<button class="vparcel enter" data-k="hear"><img alt="" src="${img}">${extra}<span class="spk">🔊</span></button>`;
// how long a caterpillar wiggles: as long as its sound (the stretched clips are about twice as long)
const wormMs = s => (s.long ? 950 : 420);

const GAMES = {
  // ---- English: post the picture to the animal whose word sounds the same inside (jam -> cat) ----
  houses: {
    setup(lv) {
      $('vgpick').innerHTML = lv.houses.map((v, i) => btn(`vhouse h${i}`, v, `<div class="rf"></div><div class="hb"><img alt="" src="${X.thumb(MASCOT[v])}"></div>${lv.letters ? `<div class="tag">${v}</div>` : ''}`, MASCOT[v])).join('');
    },
    render(r) { $('vgstage').innerHTML = parcel(X.thumb(r.pic)); },
    prompt: r => Voice.say(r.say),
    hear: r => Voice.say(r.say),
    // the picked house says its own word, then the parcel's word again: the two do not sound alike inside
    wrong: (r, k) => Voice.say([MASCOT[k], r.say], { gap: 450 }),
    async right(r, el) {
      fly(document.querySelector('#vgstage .vparcel'), el.querySelector('.hb'), 0.15);
      el.classList.add('ok');
      // "jam ... cat!": the same sound inside
      await Promise.all([Voice.say([r.say, MASCOT[r.v]], { gap: 450 }), X.sleep(1200)]);
    },
    guide: async (r, my) => { X.guide.handTo(document.querySelector('#vgstage .vparcel')); await X.sleep(2200); return my; }
  },

  // ---- English: fill the gap N _ T; a vowel that makes another pictured word turns the picture into it ----
  swap: {
    render(r) {
      $('vgstage').innerHTML = `<button class="vpic enter" data-k="hear"><img alt="" src="${X.thumb(r.pic)}"><span class="spk">🔊</span></button>`
        + `<div class="vword">${[...r.word].map((c, i) => `<span class="${i === r.at ? 'gap' : ''}">${i === r.at ? '' : c}</span>`).join('')}</div>`;
      $('vgpick').innerHTML = r.tiles.map(v => btn('vtile', v, v.toUpperCase())).join('');
    },
    prompt: r => Voice.say(r.say),
    hear: r => Voice.say(r.say),
    holdWrong: true,
    async wrong(r, k, run) {
      const gap = document.querySelector('#vgstage .gap'), img = document.querySelector('#vgstage .vpic img');
      gap.textContent = k.toUpperCase(); gap.classList.add('bad');
      const m = morphOf(r, k);
      if (m) {
        // the picture turns into the other word («nut» -> «net»), then back
        img.classList.add('morph'); await X.sleep(220); img.src = X.thumb(m.pic); img.classList.remove('morph');
        await Promise.all([Voice.say(m.say), X.sleep(1300)]);
        if (!live(run)) return;
        img.classList.add('morph'); await X.sleep(220); img.src = X.thumb(r.pic); img.classList.remove('morph');
      } else await Promise.all([Voice.say(letterLine(k.toUpperCase())), X.sleep(900)]);
      if (!live(run)) return;
      gap.textContent = ''; gap.classList.remove('bad');
      await Voice.say(r.say);
    },
    async right(r, el) {
      const gap = document.querySelector('#vgstage .gap');
      gap.textContent = r.v.toUpperCase(); gap.classList.add('good');
      document.querySelector('#vgstage .vpic').classList.add('happy');
      el.classList.add('ok');
      await Promise.all([Voice.say(r.say), X.sleep(900)]);
    },
    guide: async (r, my) => { X.guide.handTo(document.querySelector('#vgstage .gap')); await X.sleep(1800); return my; }
  },

  // ---- English: A E I O U are the singers; find every singer on the stage (or inside the word) ----
  choir: {
    setup(lv) { $('vgpick').innerHTML = lv.sing.map(v => `<div class="vbell" data-v="${v}">🔔<b>${v}</b></div>`).join(''); },
    render(r) {
      r.need = r.letters.map((c, i) => (G.lv.sing.includes(c) ? i : -1)).filter(i => i >= 0); r.found = new Set();
      $('vgstage').innerHTML = (r.pic ? `<button class="vpic small enter" data-k="hear"><img alt="" src="${X.thumb(r.pic)}"><span class="spk">🔊</span></button>` : '')
        + `<div class="vsingers${r.pic ? ' word' : ''}">${r.letters.map((c, i) => btn('vsinger', i, `<span>${c}</span><i></i>`, c)).join('')}</div>`;
    },
    async prompt(r) {
      // a new singer is introduced on the first round of levels 1-5
      if (!G.lv.words && G.round === 0) { const v = G.lv.sing[G.lv.sing.length - 1]; bell(v); await Voice.say(nameLine(v)); }
      return Voice.say(r.pic ? [r.say, VOWEL_LINES.find] : VOWEL_LINES.find);
    },
    hear: r => Voice.say(r.pic ? r.say : VOWEL_LINES.find),
    tap(r, k, el) {
      const i = +k, c = r.letters[i];
      if (!r.need.includes(i)) return 'wrong';
      if (r.found.has(i)) return 'part';
      r.found.add(i); el.classList.add('sing'); bell(c);
      const b = document.querySelector(`.vbell[data-v="${c}"]`); if (b) { b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring'); }
      if (r.found.size < r.need.length) { Voice.say(nameLine(c)); return 'part'; }
      return 'right';
    },
    wrong: (r, k) => Voice.say(letterLine(r.letters[+k])),
    async right(r) {
      await Voice.say(nameLine(r.letters[r.need[r.need.length - 1]]));
      // the singers sing their notes together, then the word (or the whole choir on the last round)
      r.need.forEach((i, j) => bell(r.letters[i], 0.1 + j * 0.28));
      document.querySelectorAll('#vgstage .vsinger.sing').forEach(e => e.classList.add('choir'));
      await X.sleep(400 + r.need.length * 280);
      if (r.pic) await Voice.say(r.say);
      else if (G.round === G.lv.rounds.length - 1 && G.lv.sing.length === 5) await Voice.say(VOWEL_LINES.chant);
    },
    hint: r => r.need.filter(i => !r.found.has(i)).map(i => document.querySelector(`#vgstage .vsinger[data-k="${i}"]`)),
    answerEl: r => document.querySelector(`#vgstage .vsinger[data-k="${r.need.find(i => !r.found.has(i))}"]`)
  },

  // ---- Arabic: hear «بُو» or «بُ», pick the caterpillar that is as long as the sound ----
  madd: {
    render(r) {
      $('vgstage').innerHTML = `<button class="vleaf enter" data-k="hear">🍃<span class="spk">🔊</span></button>`;
      $('vgpick').innerHTML = r.cards.map((s, i) => btn('vcater', i, `<div class="sy">${s.ch}</div><div class="worm">${'<i class="sg"></i>'.repeat(s.long ? 4 : 1)}<i class="hd"><b></b></i></div>`, s.ch)).join('');
    },
    prompt: r => Voice.say(r.target.text),
    hear: r => Voice.say(r.target.text),
    holdWrong: true,
    async wrong(r, k, run, el) {
      // the picked caterpillar says its own sound (and wiggles as long as it), then the sound to find again
      const s = r.cards[+k];
      el.style.setProperty('--ms', wormMs(s) + 'ms'); el.classList.add('say');
      await Promise.all([Voice.say(s.text), X.sleep(wormMs(s))]);
      el.classList.remove('say');
      if (!live(run)) return;
      await X.sleep(350);
      if (live(run)) await Voice.say(r.target.text);
    },
    async right(r, el) {
      el.style.setProperty('--ms', wormMs(r.target) + 'ms'); el.classList.add('say', 'ok');
      await Promise.all([Voice.say(r.target.text), X.sleep(wormMs(r.target))]);
      el.classList.remove('say');
      const leaf = document.querySelector('#vgstage .vleaf'); if (leaf) leaf.classList.add('eaten');
      await X.sleep(500);
    },
    guide: async (r, my) => { X.guide.handTo(document.querySelector('#vgstage .vleaf')); await X.sleep(1600); return my; }
  },

  // ---- Arabic: the engine carries «بُ»; hook the wagon that makes the sound heard (و for «بُو», none for «بُ») ----
  train: {
    render(r) {
      $('vgstage').innerHTML = `<div class="vtrain enter"><div class="eng" data-k="hear"><div class="cab"></div><div class="sy">${r.engine.ch}</div><div class="wh"><i></i><i></i></div></div><div class="hook">؟</div></div><div class="rails"></div>`;
      $('vgpick').innerHTML = r.wagons.map(w => btn('vwagon', w, `<div class="wg">${w || '🛑'}</div><div class="wh"><i></i><i></i></div>`, w || 'لا شيء')).join('');
    },
    prompt: r => Voice.say(r.target.text),
    hear: r => Voice.say(r.target.text),
    wrong: r => Voice.say(r.target.text),
    async right(r, el) {
      const hook = document.querySelector('#vgstage .hook'), train = document.querySelector('#vgstage .vtrain');
      el.classList.add('ok');
      if (r.ans) { hook.textContent = r.ans; hook.classList.add('on'); } else hook.classList.add('none');
      document.querySelector('#vgstage .eng .sy').textContent = r.target.ch;
      await Promise.all([Voice.say(r.target.text), X.sleep(700)]);
      Sound.whoosh(); train.classList.add('go');
      await X.sleep(900);
    },
    guide: async (r, my) => { X.guide.handTo(document.querySelector('#vgstage .eng')); await X.sleep(1600); return my; }
  },

  // ---- Arabic: sort real words by their madd letter (ا و ي), later also «no madd» 🛑 ----
  baskets: {
    setup(lv) {
      $('vgpick').innerHTML = lv.baskets.map((m, i) => btn(`vbasket b${i}`, m, `<div class="bl">${m || '🛑'}</div><div class="bk"></div>`, m || 'بلا مد')).join('');
    },
    render(r) {
      $('vgstage').innerHTML = parcel(X.thumb(r.pic), `<div class="vw">${[...r.word].map((c, i) => `<span${i === r.at ? ' class="md"' : ''}>${c}</span>`).join('')}</div>`);
    },
    prompt: r => Voice.say(r.say),
    hear: r => Voice.say(r.say),
    wrong: r => Voice.say(r.say),
    async right(r, el) {
      const p = document.querySelector('#vgstage .vparcel');
      p.classList.add('lit'); // the madd letter turns red in the word
      el.classList.add('ok');
      await Promise.all([Voice.say(r.say), X.sleep(1000)]);
      fly(p, el.querySelector('.bk'), 0.2);
      await X.sleep(600);
    },
    guide: async (r, my) => { X.guide.handTo(document.querySelector('#vgstage .vparcel')); await X.sleep(2200); return my; }
  },

  // ---- Arabic: find the letter inside the word, in the shape it has there (بـ ـبـ ـب) ----
  shapes: {
    noIntro: true,
    render(r) {
      $('vgstage').innerHTML = parcel(X.thumb(r.pic)) + `<div class="vask enter">${r.ch}</div>`;
      $('vgpick').innerHTML = `<div class="vshape">${shapeTiles(r.word).map((t, i) => btn('vsh', i, t, [...r.word][i])).join('')}</div>`;
    },
    // «جَمَل» ... «أين الحرف ميم؟»
    prompt: r => Voice.say([r.say, X.TR().lines.find(letterOf(r.ch))], { gap: 350 }),
    hear: r => Voice.say([r.say, X.TR().lines.find(letterOf(r.ch))], { gap: 350 }),
    // the tapped letter says its own name, then the question again
    wrong: (r, k) => Voice.say([letterLine([...r.word][+k]), X.TR().lines.find(letterOf(r.ch))], { gap: 350 }),
    async right(r, el) {
      el.classList.add('ok');
      document.querySelector('#vgstage .vask').classList.add('ok');
      await Promise.all([Voice.say([nameLine(r.ch), r.say], { gap: 350 }), X.sleep(1200)]);
    },
    guide: async (r, my) => { X.guide.handTo(document.querySelector('#vgstage .vask')); await X.sleep(2200); return my; }
  }
};

export function initVowelGames(helpers) {
  X = helpers;
  $('vgback').addEventListener('click', () => { Sound.click(); X.toMap(); });
  $('vgguide').addEventListener('click', () => { if (!G || G.busy || G.done) return; Sound.init(); Sound.click(); G.guide = true; GAMES[G.kind].hear(R()); guide(); });
  // one listener for every button of the board: the stage (hear again, choir singers) and the answers
  $('vgbook').addEventListener('click', async () => {
    if (!G || G.done || introOn) return;
    Sound.init(); Sound.click(); G.busy = true; G.run++; X.guide.off(); Voice.stop();
    const run = G.run;
    if (await playIntro(X.TR().lang, run)) round();
  });
  $('vgiskip').addEventListener('click', () => { Sound.click(); IR++; Voice.stop(); });
  $('vg').addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b || !G) return;
    if (b.dataset.k === 'hear') { if (!G.done && !G.busy) { Sound.init(); GAMES[G.kind].hear(R()); } return; }
    tap(b.dataset.k, b);
  });
}

export function startVowel(kind, index) {
  X.prepBoard(kind, index, 'vg');
  const u = X.ui();
  G = { kind, lv: vowelLevel(kind, index), round: 0, errs: 0, assisted: 0, wrongNow: 0, busy: false, done: false, guide: !Store.data.seen.includes('guide:' + kind), run: (G ? G.run : 0) + 1, lastPraise: -1 };
  const vg = $('vg'); vg.dataset.kind = kind; vg.dir = X.TR().lang === 'ar' ? 'rtl' : 'ltr';
  X.guide.setHelp('vghelp', u.vhint[kind], false); $('vghelp').dir = u.dir;
  $('vgpick').innerHTML = '';
  if (GAMES[kind].setup) GAMES[kind].setup(G.lv);
  const lang = X.TR().lang;
  const intro = introAvail(lang) && !GAMES[kind].noIntro;
  $('vgbook').classList.toggle('hidden', !intro);
  X.showScreen('vg');
  Sound.startMusic();
  // the first vowel game of a language starts with its short lesson (once; 📖 plays it again)
  if (intro && !Store.data.seen.includes('intro:vowels-' + lang)) { G.busy = true; const run = G.run; playIntro(lang, run).then(on => { if (on) round(); }); }
  else round();
}

// ---------- the short lessons before the vowel games ----------
// English: the five singers with their animals («A… cat»), "every word has a singer inside".
// Arabic: «بَ» is a short sound; ا / و / ي stretch it («بَا بُو بِي»), with the caterpillar growing as it is said.
// The Arabic one uses the stretched clips, so it is behind MADD_ENABLED like the caterpillar and the train.
const introAvail = lang => lang === 'en' || MADD_ENABLED;
let IR = 0, introOn = false;
async function playIntro(lang, run) {
  const my = ++IR, ov = $('vgintro'), ok = () => my === IR && G && run === G.run && X.S.mode === 'vg';
  introOn = true; ov.dir = lang === 'ar' ? 'rtl' : 'ltr'; ov.classList.remove('hidden');
  try { await (lang === 'en' ? introEn(ok) : introAr(ok)); if (ok()) await X.sleep(700); } catch (e) { /* the screen was left */ }
  introOn = false; ov.classList.add('hidden'); $('vgistage').innerHTML = ''; $('vgistage').classList.remove('all');
  const on = !!G && run === G.run && X.S.mode === 'vg';
  if (on && !Store.data.seen.includes('intro:vowels-' + lang)) { Store.data.seen.push('intro:vowels-' + lang); Store.save(); }
  return on;
}
async function introEn(ok) {
  const st = $('vgistage');
  st.innerHTML = `<div class="iv-row">${VOWELS.map((v, i) => { const w = MASCOT[v].toUpperCase(); return `<div class="iv-col" data-v="${v}" style="animation-delay:${i * 0.12}s"><div class="vsinger"><span>${v.toUpperCase()}</span><i></i></div><img alt="" src="${X.thumb(MASCOT[v])}"><div class="iv-word">${w[0]}<b>${w[1]}</b>${w.slice(2)}</div></div>`; }).join('')}</div>`;
  VOWELS.forEach((v, i) => bell(v.toUpperCase(), 0.2 + i * 0.15));
  await Voice.say(VOWEL_LINES.intro);
  for (const v of VOWELS) {
    if (!ok()) return;
    const col = st.querySelector(`[data-v="${v}"]`); col.classList.add('on'); col.querySelector('.vsinger').classList.add('sing');
    bell(v.toUpperCase());
    await Promise.all([Voice.say([nameLine(v.toUpperCase()), MASCOT[v]], { gap: 350 }), X.sleep(1200)]);
    await X.sleep(200);
  }
  if (!ok()) return;
  st.querySelectorAll('.vsinger').forEach(e => e.classList.add('choir'));
  VOWELS.forEach((v, i) => bell(v.toUpperCase(), i * 0.12));
  await Voice.say(VOWEL_LINES.inside);
}
async function introAr(ok) {
  const st = $('vgistage'), li = 1; // ب
  const order = [['fa', 'alef'], ['da', 'waw'], ['ki', 'yaa']];
  st.innerHTML = `<div class="iv-cards">${order.map(([h]) => { const s = syl(li, h, false); return `<div class="vcater iv-c" data-h="${h}"><div class="sy"><span>${s.ch}</span><span class="md">${MADD_OF[h]}</span></div><div class="worm"><i class="sg"></i><i class="hd"><b></b></i></div></div>`; }).join('')}</div>`;
  const wiggle = async (card, s) => { card.style.setProperty('--ms', wormMs(s) + 'ms'); card.classList.remove('say'); void card.offsetWidth; card.classList.add('say'); await Promise.all([Voice.say(s.text), X.sleep(wormMs(s))]); card.classList.remove('say'); };
  for (const [k, [h, line]] of order.entries()) {
    if (!ok()) return;
    const card = st.querySelector(`[data-h="${h}"]`); card.classList.add('on');
    const short = syl(li, h, false), long = syl(li, h, true);
    await X.sleep(300); await wiggle(card, short);
    if (!ok()) return;
    if (k === 0) { await Voice.say(MADD_LINES.short); await X.sleep(250); }
    if (!ok()) return;
    // the madd letter arrives and the caterpillar grows
    card.classList.add('grow'); const worm = card.querySelector('.worm');
    for (let n = 0; n < 3; n++) { worm.insertAdjacentHTML('afterbegin', '<i class="sg new"></i>'); Sound.tone(500 + n * 120, 0.12, { type: 'triangle', vol: 0.08 }); await X.sleep(140); }
    await X.sleep(250); await wiggle(card, long);
    if (!ok()) return;
    await Voice.say(MADD_LINES[line]); await X.sleep(350);
  }
  if (!ok()) return;
  st.classList.add('all');
  await Voice.say(MADD_LINES.letters);
}
export const vowelState = () => G;

async function round() {
  const r = R(), run = G.run, game = GAMES[G.kind];
  $('vgprog').innerHTML = G.lv.rounds.map((_, i) => `<i class="${i < G.round ? 'on' : i === G.round ? 'now' : ''}"></i>`).join('');
  document.querySelectorAll('#vgpick [data-k]').forEach(b => b.classList.remove('hint', 'ok', 'shake'));
  G.wrongNow = 0; G.busy = true; clearTimeout(G.idleT);
  game.render(r);
  await game.prompt(r);
  if (!live(run)) return;
  G.busy = false;
  if (G.guide) guide();
  // first round of the first level: show the answer after a while if nothing is tapped
  else if (X.S.index === 0 && G.round === 0) G.idleT = setTimeout(() => { if (live(run) && !G.busy) hint(); }, 7000);
}
const answerEl = () => { const g = GAMES[G.kind]; return g.answerEl ? g.answerEl(R()) : document.querySelector(`#vg [data-k="${CSS.escape(String(R().ans))}"]:not(.vparcel)`); };
function hint() { const g = GAMES[G.kind], els = g.hint ? g.hint(R()) : [answerEl()]; els.forEach(e => e && e.classList.add('hint')); }
// the guide: (the game shows where to look or listen,) then the hand keeps tapping the right answer
async function guide() {
  const u = X.ui(), g = GAMES[G.kind], my = X.guide.start('vghelp', u.vguide[G.kind][0]);
  if (g.guide) { await g.guide(R(), my); if (my !== X.guide.run() || !G || G.done) return; }
  X.guide.setHelp('vghelp', u.vguide[G.kind][1], true);
  X.guide.handTo(answerEl());
}

async function tap(k, el) {
  if (!G || G.busy || G.done || X.S.mode !== 'vg') return;
  Sound.init(); clearTimeout(G.idleT);
  const r = R(), run = G.run, game = GAMES[G.kind];
  const res = game.tap ? game.tap(r, k, el) : (k === String(r.ans) ? 'right' : 'wrong');
  if (res === 'part') { X.haptic('tick'); if (G.guide) X.guide.handTo(answerEl()); return; }
  if (res === 'wrong') {
    shake(el); Sound.wrong(); X.haptic('tick');
    if (G.guide) return; // the guided round costs nothing
    G.errs++; G.wrongNow++;
    if (G.wrongNow >= 2) { if (G.wrongNow === 2) G.assisted++; hint(); }
    if (game.holdWrong) { G.busy = true; await game.wrong(r, k, run, el); if (live(run)) G.busy = false; }
    else game.wrong(r, k, run, el);
    return;
  }
  if (G.guide) { G.guide = false; X.guide.done(G.kind); X.guide.setHelp('vghelp', X.ui().vhint[G.kind], false); }
  G.busy = true; el.classList.remove('hint'); Sound.collect(G.round); X.haptic('tick');
  await game.right(r, el);
  if (!live(run)) return;
  // celebrate and leave the result on screen for 2 s before the next round (owner)
  await Promise.all([X.boardCheer(el, 'vgcheer', G), X.sleep(2000)]);
  if (!live(run)) return;
  G.round++;
  if (G.round < G.lv.rounds.length) round();
  else { G.done = true; $('vgprog').innerHTML = G.lv.rounds.map(() => '<i class="on"></i>').join(''); X.boardEnd(G.errs, G.assisted); }
}
// the test hook taps the right answer (and every singer)
export const introState = () => ({ on: introOn });
export function vowelAnswer() { const g = GAMES[G.kind]; return g.answerEl ? g.answerEl(R()) : answerEl(); }
export { MADD_OF };
