// Multiplication on one board screen (#mg). The levels and the words are in src/mult.js, the plan in docs/MULT-DIV-DESIGN.md.
// The flow is the one of the other board games: a guided first round with the hand, three answers, a celebration that
// stays 2 s on screen, stars on the shared end card. What is special here:
//   - a right answer is always counted group by group, with the running total said aloud («٢، ٤، ٦»): skip counting
//   - after two wrong taps the picture is counted aloud and the answer pulses (the level then gives fewer stars)
//   - a question that was missed comes back once at the end of the level
// a × b always reads «a groups of b»: a baskets of b apples, a jumps of b, a rows of b.
import { mulLevel, MUL_LINES, MUL_WORDS, ROAD_JUMPS, mulQuestion, numSay } from './mult.js';
import { MATH_WORDS } from './data.js';
import { Voice } from './voice.js';
import { Sound } from './audio.js';
import { Store } from './store.js';

let X = null; // main.js helpers: S, TR(), ui(), kart(), haptic, sleep, showScreen, boardEnd, boardCheer, guide, prepBoard, toMap
let G = null; // the level being played
const $ = id => document.getElementById(id);
const q = sel => document.querySelector('#mg ' + sel);
const shake = el => { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
const live = run => G && run === G.run && X.S.mode === 'mg';
const R = () => G.lv.rounds[G.round];
const lang = () => X.TR().lang;
const D = n => X.TR().digits(n);
const say = n => numSay(lang(), n);
// the help line is interface text: its numbers follow the interface language, not the track
const UD = n => (X.ui().dir === 'rtl' ? String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));
// the apple size: as big as the screen allows for `across` apples side by side and `rows` apples high (at most `vh`)
const fit = (vh, across, rows) => Math.max(14, Math.min(innerHeight * vh / 100, innerWidth * 0.8 / across, innerHeight * 0.36 / rows)) + 'px';
const QM = () => (lang() === 'ar' ? '؟' : '?');
const ansEl = () => q(`#mgans [data-n="${R().ans}"]`);
const group = k => q(`.mgp[data-g="${k}"]`);
const clearLit = () => document.querySelectorAll('#mg .lit').forEach(e => e.classList.remove('lit'));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// the written fact «٣ × ٤ = ؟» (or with its answer)
const fact = (a, b, ans) => `<span class="n" id="mgA">${D(a)}</span><span class="op" id="mgX">×</span><span class="n" id="mgB">${D(b)}</span><span class="op" id="mgE">=</span>`
  + `<span class="q${ans != null ? ' done' : ''}" id="mgQ">${ans != null ? D(ans) : QM()}</span>`;

// ---------- the three pictures: how a groups of b look, and what lights up when group k is counted ----------
const GAMES = {
  baskets: {
    render(a, b) {
      const cols = b <= 3 ? b : b === 4 ? 2 : 3;
      $('mgstage').innerHTML = `<div class="mbks enter" style="font-size:${fit(9, a * (cols + 1.3), Math.ceil(b / cols) * 1.15)}">${Array.from({ length: a }, (_, i) => `<div class="mbk mgp" data-g="${i}"><div class="in" style="--c:${cols}">${'<span>🍎</span>'.repeat(b)}</div><b class="tot"></b></div>`).join('')}</div>`;
    },
    step(k, a, b) { const el = group(k - 1); clearLit(); el.classList.add('lit', 'on'); el.querySelector('.tot').textContent = D(k * b); },
    spot: k => group(k - 1)
  },
  garden: {
    render(a, b) {
      $('mgstage').innerHTML = `<div class="mgd enter" style="font-size:${fit(8, Math.max(a, b) * 1.5, Math.max(a, b) * 1.25)}">${Array.from({ length: a }, (_, i) => `<div class="mgr mgp" data-g="${i}">${'<span>🍎</span>'.repeat(b)}<b class="tot"></b></div>`).join('')}</div>`;
    },
    step(k, a, b) { const el = group(k - 1); clearLit(); el.classList.add('lit', 'on'); el.querySelector('.tot').textContent = D(k * b); },
    spot: k => group(k - 1)
  },
  // the kart hops along a numbered road; jumps of 2 show every number, longer jumps only their own stops
  jumps: {
    render(a, b, r) {
      const step = b === 2 ? 1 : b, ticks = [];
      for (let n = 0; n <= b * ROAD_JUMPS; n += step) ticks.push(`<div class="tk${n % b ? ' minor' : ''}${r.hide && n ? ' hid' : ''}" data-n="${n}"><i></i><b>${D(n)}</b></div>`);
      $('mgstage').innerHTML = `<div class="mroad"><svg class="arcs"></svg><div class="lane"></div><div class="tks">${ticks.join('')}</div><div class="mkart"><div>${X.kart()}</div></div></div>`;
      G.at = 0; this.layout();
      if (r.arcs || G.guide) this.reveal(false);
    },
    // the arcs and the kart are placed from where the road signs really are (so right-to-left needs no second layout)
    layout() {
      const road = q('.mroad'); if (!road) return;
      const { a, b } = G.view, rr = road.getBoundingClientRect(), y = q('.lane').getBoundingClientRect().top - rr.top;
      const x = n => { const t = q(`.tk[data-n="${n}"]`).getBoundingClientRect(); return t.left + t.width / 2 - rr.left; };
      const h = Math.min(Math.abs(x(b) - x(0)) * 0.55, y * 0.6), svg = q('.arcs'), old = [...svg.children].map(p => p.getAttribute('class'));
      svg.setAttribute('viewBox', `0 0 ${rr.width} ${rr.height}`);
      svg.innerHTML = Array.from({ length: a }, (_, k) => `<path class="${old[k] || 'off'}" d="M${x(k * b)} ${y} Q${(x(k * b) + x(k * b + b)) / 2} ${y - 2 * h} ${x(k * b + b)} ${y}"/>`).join('');
      const kart = q('.mkart'); kart.style.setProperty('--h', -h * 0.9 + 'px'); kart.style.left = x(G.at) + 'px'; kart.style.top = y + 'px';
      this.x = x;
    },
    // show the jumps drawn on the road (and the numbers of the signs)
    reveal(signs = true) { document.querySelectorAll('#mg .arcs .off').forEach(p => p.setAttribute('class', 'ghost')); if (signs) document.querySelectorAll('#mg .tk.hid').forEach(t => t.classList.remove('hid')); },
    step(k, a, b) {
      const kart = q('.mkart'), arc = q('.arcs').children[k - 1], t = q(`.tk[data-n="${k * b}"]`);
      if (k === 1) { document.querySelectorAll('#mg .arcs .on').forEach(p => p.setAttribute('class', 'ghost')); kart.classList.add('snap'); kart.style.left = this.x(0) + 'px'; void kart.offsetWidth; kart.classList.remove('snap'); }
      G.at = k * b; kart.style.left = this.x(G.at) + 'px';
      kart.classList.remove('hop'); void kart.offsetWidth; kart.classList.add('hop');
      arc.setAttribute('class', 'on');
      setTimeout(() => { clearLit(); t.classList.remove('hid'); t.classList.add('lit'); }, 450);
    },
    spot: (k, a, b) => q(`.tk[data-n="${k * b}"] b`)
  }
};

export function initMulGames(helpers) {
  X = helpers;
  $('mgback').addEventListener('click', () => { Sound.click(); X.toMap(); });
  $('mgguide').addEventListener('click', () => { if (!G || G.busy || G.done) return; Sound.init(); Sound.click(); G.guide = true; guide(); });
  $('mgans').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) tap(+b.dataset.n, b); });
  addEventListener('resize', () => { if (G && !G.done && X.S.mode === 'mg' && G.lv.game === 'jumps') GAMES.jumps.layout(); });
}

export function startMul(index) {
  X.prepBoard('mul', index, 'mg');
  const lv = mulLevel(index);
  G = { lv, round: 0, errs: 0, assisted: 0, wrongNow: 0, extra: 0, busy: false, done: false, guide: !Store.data.seen.includes('guide:mul-' + lv.game), run: (G ? G.run : 0) + 1, lastPraise: -1, view: null, at: 0 };
  const mg = $('mg'), rtl = lang() === 'ar';
  mg.dataset.game = lv.game; mg.classList.toggle('en', !rtl);
  $('mgeq').dir = $('mgstage').dir = rtl ? 'rtl' : 'ltr'; $('mghelp').dir = X.ui().dir;
  X.showScreen('mg');
  Sound.startMusic();
  round();
}
export const mulState = () => G;
export const mulAnswer = () => ansEl(); // the test hook taps the right answer

const help = () => { const { a, b } = G.view; X.guide.setHelp('mghelp', X.ui().mhint[G.lv.game](UD(a), UD(b)), false); };
function show(a, b, r) { G.view = { a, b }; GAMES[G.lv.game].render(a, b, r); help(); }

async function round() {
  const r = R(), run = G.run, lv = G.lv, L = MUL_LINES[lang()];
  $('mgprog').innerHTML = lv.rounds.map((_, i) => `<i class="${i < G.round ? 'on' : i === G.round ? 'now' : ''}"></i>`).join('');
  G.wrongNow = 0; G.busy = true; r.counted = false;
  show(r.g, r.s, r);
  const eq = $('mgeq'); eq.className = '';
  // levels 1-2 have no written sum yet (only «؟ 🍎»); level 3 writes the adding that will fold into ×
  if (lv.game === 'baskets' && !lv.fold) eq.innerHTML = `<span class="q" id="mgQ">${QM()}</span><span class="ic">🍎</span>`;
  else if (lv.fold) eq.innerHTML = `<span class="adds">${Array(r.g).fill(`<span class="n">${D(r.s)}</span>`).join('<span class="op">+</span>')}</span><span class="op">=</span><span class="q" id="mgQ">${QM()}</span>`;
  else eq.innerHTML = fact(r.g, r.s, lv.turn && r.type === 'ask' ? r.ans : null);
  $('mgans').innerHTML = r.choices.map(n => `<button data-n="${n}">${D(n)}</button>`).join('');
  if (lv.game === 'baskets') await Voice.say(L.all);
  else if (lv.turn && r.type === 'ask') {
    // a fact the child has just met, then the garden turns: the same apples, so what is the turned fact?
    await sayFact(r.g, r.s, run, r.ans); if (!live(run)) return;
    await X.sleep(300);
    await turn(run, false); if (!live(run)) return;
    await sayFact(r.s, r.g, run);
  } else {
    if (lv.game === 'jumps' && G.round === 0) await Voice.say(L.land);
    if (!live(run)) return;
    await sayFact(r.g, r.s, run);
  }
  if (!live(run)) return;
  G.busy = false;
  if (G.guide) guide();
}

// «three times four equals» (and the answer when it is known), each part lighting up while it is said
async function sayFact(a, b, run, ans) {
  const els = ['mgA', 'mgX', 'mgB', 'mgE'].map($), line = mulQuestion(a, b);
  const flash = async (el, ms, said) => { el.classList.add('say'); await Promise.all([said, X.sleep(ms)]); el.classList.remove('say'); };
  if (lang() === 'ar' && Voice.hasClip(line)) {
    // Arabic: one natural sentence «ثَلَاثَة، ضَرْب، أَرْبَعَة، يُسَاوِي؟»
    const said = Voice.say(line);
    for (const el of els) { if (!live(run)) return; await flash(el, el.classList.contains('op') ? 520 : 680); }
    await said;
  } else {
    // English from single clips (Arabic without its sentence clip: the two numbers only)
    const en = lang() === 'en';
    const parts = [[els[0], say(a)], ...(en ? [[els[1], MUL_WORDS.en.times]] : []), [els[2], say(b)], ...(en ? [[els[3], MATH_WORDS.en.equals]] : [])];
    for (const [el, t] of parts) { if (!live(run)) return; await flash(el, el.classList.contains('op') ? 200 : 380, Voice.say(t)); }
  }
  if (ans != null && live(run)) await flash($('mgQ'), 500, Voice.say(say(ans)));
}

// count the picture group by group, saying the running total: «٤، ٨، ١٢»
async function count(run) {
  const { a, b } = G.view, game = GAMES[G.lv.game];
  for (let k = 1; k <= a; k++) {
    if (!live(run)) return false;
    game.step(k, a, b); Sound.count(k - 1);
    await Promise.all([Voice.say(say(k * b)), X.sleep(750)]);
  }
  return live(run);
}

// the garden turns a quarter: a rows of b become b rows of a, and the written fact turns with it
async function turn(run, line) {
  const gd = q('.mgd'), known = $('mgQ').classList.contains('done');
  Sound.whoosh(); gd.classList.add('turn');
  await Promise.all([line ? Voice.say(MUL_LINES[lang()].turn) : null, X.sleep(1100)]);
  if (!live(run)) return;
  const { a, b } = G.view;
  show(b, a, R()); q('.mgd').classList.remove('enter');
  const eq = $('mgeq'); eq.innerHTML = fact(b, a, known ? a * b : null);
  eq.classList.remove('swap'); void eq.offsetWidth; eq.classList.add('swap');
  await X.sleep(400);
}

// the guide: the hand goes over the groups one by one (count them), then keeps tapping the right answer
async function guide() {
  const t = X.ui().mguide[G.lv.game], game = GAMES[G.lv.game], { a, b } = G.view, my = X.guide.start('mghelp', t[0]);
  if (game.reveal) game.reveal(false);
  for (let k = 1; k <= a; k++) {
    X.guide.handTo(game.spot(k, a, b)); await X.sleep(900);
    if (my !== X.guide.run() || !G || G.done || X.S.mode !== 'mg') return;
  }
  X.guide.setHelp('mghelp', t[1], true);
  X.guide.handTo(ansEl());
}

async function tap(n, el) {
  if (!G || G.busy || G.done || X.S.mode !== 'mg') return;
  Sound.init();
  const r = R(), run = G.run, lv = G.lv;
  if (n !== r.ans) {
    shake(el); Sound.wrong(); X.haptic('tick');
    if (G.guide) return; // the guided round costs nothing
    G.errs++; G.wrongNow++; r.missed = true;
    if (G.wrongNow === 2) {
      // two wrong taps: the picture is counted aloud, then the answer pulses
      G.assisted++; G.busy = true;
      if (GAMES[lv.game].reveal) GAMES[lv.game].reveal();
      await Voice.say(say(n)); if (!live(run)) return;
      await X.sleep(250);
      if (!await count(run)) return;
      r.counted = true; ansEl().classList.add('hint'); G.busy = false;
      return;
    }
    if (G.wrongNow > 2) ansEl().classList.add('hint');
    Voice.say(say(n));
    return;
  }
  if (G.guide) { G.guide = false; X.guide.done('mul-' + lv.game); help(); }
  G.busy = true; el.classList.add('ok'); el.classList.remove('hint'); Sound.collect(G.round); X.haptic('tick');
  if (!r.counted && !await count(run)) return;
  clearLit();
  $('mgQ').textContent = D(r.ans); $('mgQ').classList.add('done');
  if (lv.fold) {
    // «٢ + ٢ + ٢» folds into «٣ × ٢»: times is the same number added again and again
    await X.sleep(500); if (!live(run)) return;
    q('.adds').classList.add('out'); Sound.whoosh(); await X.sleep(450); if (!live(run)) return;
    const eq = $('mgeq'); eq.innerHTML = fact(r.g, r.s, r.ans); eq.classList.add('swap');
    if (G.round === 0) { await Voice.say(MUL_LINES[lang()].times); if (!live(run)) return; }
    await sayFact(r.g, r.s, run, r.ans); if (!live(run)) return;
  }
  if (lv.turn && r.type === 'show') {
    await X.sleep(500); if (!live(run)) return;
    await turn(run, G.round === 0); if (!live(run)) return;
    await sayFact(r.s, r.g, run, r.ans); if (!live(run)) return;
  }
  // celebrate and leave the result on screen for 2 s before the next question (owner)
  await Promise.all([X.boardCheer($('mgQ'), 'mgcheer', G), X.sleep(2000)]);
  if (!live(run)) return;
  // a missed question comes back once, at the end (at most two per level)
  if (r.missed && !r.redo && G.extra < 2) { G.extra++; lv.rounds.push({ ...r, redo: true, missed: false, choices: shuffle([...r.choices]) }); }
  G.round++;
  if (G.round < lv.rounds.length) round();
  else { G.done = true; $('mgprog').innerHTML = lv.rounds.map(() => '<i class="on"></i>').join(''); X.boardEnd(G.errs, G.assisted); }
}
