// Multiplication on one board screen (#mg). The levels and the words are in src/mult.js, the plan in docs/MULT-DIV-DESIGN.md.
// The flow is the one of the other board games: a guided first round with the hand, three answers, a celebration that
// stays 2 s on screen, stars on the shared end card. What is special here:
//   - a right answer is always counted group by group, with the running total said aloud («٢، ٤، ٦»): skip counting
//   - after two wrong taps the picture is counted aloud and the answer pulses (the level then gives fewer stars)
//   - a question that was missed comes back once at the end of the level
//   - practice (the 🎯 button on the road): any table or all of them, in order or mixed, ten questions with numbers only
//   - the kart levels open with a short lesson («٣ × ٢ means: jump by two, three times», then the kart shows it)
//   - the table levels (8-18) open with a short lesson of the table's trick (once; ⏭ skips it, 📖 plays it again), and
//     their picture fades: shown, then faded, then numbers only (💡 brings it back). The picture is worked out with
//     the trick, written step by step next to it («٤ + ٤ = ٨», then «٨ + ٤ = ١٢»)
//   - the first level starts with the hands: the child taps basket by basket, then the answers come
//   - a wrong answer is explained at once (src/why.js): what it means, shown on the picture
//   - division (src/divide.js) is played on the same board: sharing, filling bags, planting rows
// a × b always reads «a groups of b»: a baskets of b apples, a jumps of b, a rows of b.
import { mulLevel, mulPractice, mulTricky, mulTrick, MUL_LINES, MUL_WORDS, ROAD_JUMPS, mulQuestion, divQuestion, numSay } from './mult.js';
import { MATH_WORDS } from './data.js';
import { divLevel } from './divide.js';
import { WHY, whyMul, whyMiss, whyDiv, plain } from './why.js';
import { FRIENDS } from './bridge.js';
import { Voice } from './voice.js';
import { Sound } from './audio.js';
import { Store } from './store.js';
import { paintBg } from './boardbg.js';
import { FLAME } from './boardart.js';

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
// (the stage is measured: the lesson's board leaves another room than a round)
const fit = (vh, across, rows, min = 14) => Math.max(min, Math.min(innerHeight * vh / 100, $('mgstage').clientWidth * 0.86 / across, $('mgstage').clientHeight * 0.96 / rows)) + 'px';
const fruit = n => '<span class="fr"></span>'.repeat(n);
const QM = () => (lang() === 'ar' ? '؟' : '?');
const ansEl = () => q(`#mgans [data-n="${R().ans}"]`);
const group = k => q(`.mgp[data-g="${k}"]`);
const left = sel => document.querySelectorAll('#mg ' + sel).forEach(e => e.classList.add('left'));
const R0 = () => (G.inLesson ? G.demo : R());                             // the round, or the lesson's example
const clearLit = () => document.querySelectorAll('#mg .lit').forEach(e => e.classList.remove('lit'));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// a hand with its five fingers up: fives are counted as hands
const HAND = '<svg class="hd" viewBox="0 0 48 48" aria-hidden="true"><g fill="#ffc48f" stroke="#2a1a1e" stroke-width="2.600" stroke-linejoin="round"><path d="M31 41 43.500 29.500Q46.500 26 43.500 23.300Q40.500 21 37.500 24L31 31z"/><rect x="9.500" y="8" width="6.600" height="24" rx="3.300" transform="rotate(-13 13 30)"/><rect x="17" y="3" width="6.800" height="27" rx="3.400" transform="rotate(-4 20 30)"/><rect x="24.200" y="3" width="6.800" height="27" rx="3.400" transform="rotate(4 28 30)"/><rect x="31.500" y="8" width="6.600" height="24" rx="3.300" transform="rotate(13 35 30)"/><path d="M10.500 26H37.500V35Q36 46 24 46T10.500 35z"/></g><path d="M11.900 24.500H36.200V31H11.900z" fill="#ffc48f"/></svg>';
// the written fact «٣ × ٤ = ؟» (or with its answer), and the one with a number missing «٣ × ؟ = ١٢»
const fact = (a, b, ans) => `<span class="n" id="mgA">${D(a)}</span><span class="op" id="mgX">×</span><span class="n" id="mgB">${D(b)}</span><span class="op" id="mgE">=</span>`
  + `<span class="q${ans != null ? ' done' : ''}" id="mgQ">${ans != null ? D(ans) : QM()}</span>`;
const factMiss = (a, total) => `<span class="n" id="mgA">${D(a)}</span><span class="op" id="mgX">×</span><span class="q" id="mgQ">${QM()}</span><span class="op" id="mgE">=</span><span class="n" id="mgT">${D(total)}</span>`;
const factDiv = (t, k, ans) => `<span class="n" id="mgA">${D(t)}</span><span class="op" id="mgX">÷</span><span class="n" id="mgB">${D(k)}</span><span class="op" id="mgE">=</span><span class="q${ans != null ? ' done' : ''}" id="mgQ">${ans != null ? D(ans) : QM()}</span>`;
// one piece of a written step: a number, a sign, or a number with the zero that ×10 puts behind it
const tok = t => (typeof t === 'string' ? `<i>${t}</i>` : t.z != null ? `<b>${D(t.z)}<em>${D(0)}</em></b>` : `<b>${D(t)}</b>`);

// ---------- the pictures: how a groups of b look, and what lights up when group (or step) k is counted ----------
const GAMES = {
  baskets: {
    render(a, b) {
      const cols = b <= 3 ? Math.max(b, 1) : b === 4 ? 2 : b <= 6 ? 3 : 4;
      $('mgstage').innerHTML = `<div class="mbks enter" style="font-size:${fit(17, a * (cols + 1.1), Math.max(1, Math.ceil(b / cols)) * 0.84 + 1.3)}">${Array.from({ length: a }, (_, i) => `<div class="mbk mgp${b ? '' : ' nil'}" data-g="${i}"><div class="in" style="--c:${cols}">${fruit(b)}</div><i class="bf"></i><b class="tot"></b></div>`).join('')}</div>`;
    },
    step(k, a, b) { const el = group(k - 1); clearLit(); el.classList.add('lit', 'on'); el.querySelector('.tot').textContent = D(k * b); },
    spot: k => group(k - 1)
  },
  garden: {
    render(a, b) {
      $('mgstage').innerHTML = `<div class="mgd enter" style="font-size:${G.lv.turn ? fit(14, Math.max(a, b) * 1.5, Math.max(a, b) * 1.24 + 0.5) : fit(17, b * 1.2 + 5, a * 1.24 + 0.5)}">${Array.from({ length: a }, (_, i) => `<div class="mgr mgp" data-g="${i}">${fruit(b)}<b class="tot"></b></div>`).join('')}</div>`;
    },
    step(k, a, b) { const el = group(k - 1); clearLit(); el.classList.add('lit', 'on'); el.querySelector('.tot').textContent = D(k * b); },
    spot: k => group(k - 1)
  },
  // the kart hops along a numbered road; jumps of 2 show every number, longer jumps only their own stops
  jumps: {
    render(a, b, r) {
      const step = b === 2 ? 1 : b, ticks = [];
      for (let n = 0; n <= b * ROAD_JUMPS; n += step) ticks.push(`<div class="tk${n % b ? ' minor' : ''}${r.hide && n ? ' hid' : ''}" data-n="${n}"><i></i><b>${D(n)}</b></div>`);
      $('mgstage').innerHTML = `<div class="mroad"><svg class="arcs"></svg><div class="lane"></div><div class="tks">${ticks.join('')}</div><div class="mkart${lang() === 'en' ? ' flip' : ''}"><div>${X.kart()}</div></div></div>`;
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
  },
  // division: the apples in a heap, and who gets them. share: every friend gets one, then every friend gets one more …
  share: {
    render(a, b, r) {
      const t = r.total, c = Math.min(b + 1, 3); G.pals = G.pals && G.pals.length >= a && G.palsAt === G.round ? G.pals : shuffle([...FRIENDS]).slice(0, 6); G.palsAt = G.round;
      $('mgstage').innerHTML = `<div class="mshare enter" style="font-size:${fit(9.5, Math.max(a * (c + 1.6), Math.min(t, 10) * 1.05), (t > 10 ? 6.3 : 5.3) + Math.ceil((b + 1) / c))}"><div class="mpile">${fruit(t)}</div><div class="mto">${Array.from({ length: a }, (_, i) => `<div class="mpl mgp" data-g="${i}"><div class="in" style="--c:${c};--r:${Math.ceil((b + 1) / c)}"></div><img alt="" src="${X.thumb(G.pals[i])}"><b class="tot"></b></div>`).join('')}</div></div>`;
    },
    steps: () => G.view.b, sayOf: k => k, ms: () => 850,
    give(i) { const p = q('.mpile .fr:not(.away)'); if (!p) return false; p.classList.add('away'); group(i).querySelector('.in').insertAdjacentHTML('beforeend', '<span class="fr new"></span>'); return true; },
    count1(i) { const el = group(i); el.classList.add('on'); el.querySelector('.tot').textContent = D(el.querySelectorAll('.in .fr:not(.none)').length); },
    step(k, a) { if (k === 1 && q('.mpile .away')) this.render(G.view.a, G.view.b, R0()); clearLit(); for (let i = 0; i < a; i++) if (this.give(i)) { this.count1(i); group(i).classList.add('lit'); } },
    spot: k => group(k - 1),
    // too few each: apples are left over; too many each: there are empty places
    wrong(n, a, b) { for (let k = 0; k < n - b; k++) document.querySelectorAll('#mg .mpl .in').forEach(e => e.insertAdjacentHTML('beforeend', '<span class="fr none"></span>')); left('.mpile .fr:not(.away)'); }
  },
  bags: {
    render(a, b, r) { $('mgstage').innerHTML = `<div class="mshare bags enter" style="font-size:${fit(11, Math.max((b + 1) * (Math.max(2.4, Math.min(a, 3) + 0.1) + 0.8), Math.min(r.total, 10) * 1.05), (r.total > 10 ? 5.5 : 4.5) + Math.ceil(a / 3))};--n:${Math.min(a, 3)}"><div class="mpile">${fruit(r.total)}</div><div class="mto"></div></div>`; this.bag(true); },
    bag(next) { q('.mto').insertAdjacentHTML('beforeend', `<div class="mbag mgp${next ? ' next' : ''}" data-g="${q('.mto').children.length}"><div class="in"></div><i class="bg"></i><b class="tot"></b></div>`); },
    steps: () => G.view.b, sayOf: k => k, ms: () => 850,
    step(k, a, b) {
      if (k === 1 && q('.mpile .away')) this.render(G.view.a, G.view.b, R0());
      clearLit(); const el = q('.mbag.next'); if (!el) return; el.classList.remove('next'); el.classList.add('lit', 'on'); el.querySelector('.tot').textContent = D(k);
      [...document.querySelectorAll('#mg .mpile .fr:not(.away)')].slice(0, a).forEach(p => { p.classList.add('away'); el.querySelector('.in').insertAdjacentHTML('beforeend', '<span class="fr new"></span>'); }); if (q('.mpile .fr:not(.away)')) this.bag(true);
    },
    spot: k => group(k - 1) || q('.mbag.next'),
    wrong(n, a, b) { const x = q('.mbag.next'); if (x) x.remove(); for (let k = 0; k < n - b; k++) { this.bag(true); q('.mto').lastChild.classList.add('left'); } left('.mpile .fr:not(.away)'); }
  },
  rows: {
    render(a, b, r) { $('mgstage').innerHTML = `<div class="mshare rows enter" style="font-size:${fit(11, b + 2 + Math.min(5, r.total) * 1.05 + 4, a * 1.3 + 0.5)}"><div class="mpile">${fruit(r.total)}</div><div class="mto">${Array.from({ length: a }, (_, i) => `<div class="mpl mgr mgp" data-g="${i}"><div class="in" style="min-width:${b + 1}em"></div><b class="tot"></b></div>`).join('')}</div></div>`; }
  },
  // a table fact with its trick: the groups (rows up to five, columns beyond) in the colours of the trick's parts, and
  // next to them the steps of the trick, written one by one as they are said
  table: {
    render(a, b, r) {
      const tr = G.trick = mulTrick(a, b, r && r.miss, G.lv.t), n = tr.groups, per = tr.per || b, cols = n > 5, hands = tr.per === 5;
      const edges = tr.plain ? [] : tr.steps.map(s => s.lit).filter(e => e && e < n), part = i => edges.filter(e => e <= i).length;
      $('mgstage').innerHTML = `<div class="mtab${r && r.pic === 'fade' && !G.picOn ? ' faded' : ''}"><div class="mgd enter${hands ? ' hands' : cols ? ' cols' : ''}" style="font-size:${hands ? fit(21, Math.min(n, 5) * 1.5 + 2.8, Math.ceil(n / 5) * 1.3 + 0.3) : fit(11, (cols ? n : per) * 1.3 + 5, (cols ? per : n) * 1.18 + 0.8, 9)}">`
        + Array.from({ length: n }, (_, i) => `<div class="mgr mgp p${part(i) % 3}${i && part(i) !== part(i - 1) ? ' gap' : ''}" data-g="${i}">${hands ? HAND : fruit(per)}</div>`).join('')
        + `</div><div class="mtr">${tr.plain ? '<div class="st"></div>' : tr.steps.map(s => `<div class="st">${s.tok.map(tok).join('')}</div>`).join('')}</div></div>`;
    },
    steps: () => G.trick.steps.length,
    sayOf: k => G.trick.steps[k - 1].say,
    ms: () => (G.trick.plain ? 800 : 1300),
    step(k) {
      const s = G.trick.steps[k - 1], rows = [...document.querySelectorAll('#mg .mgr')], chips = document.querySelectorAll('#mg .mtr .st');
      clearLit();
      if (k === 1) { rows.forEach(e => e.classList.remove('on', 'gone')); chips.forEach(c => c.classList.remove('on', 'now')); }
      if (s.keep) rows.forEach((e, i) => e.classList.add(i < s.keep ? 'lit' : 'gone'));
      else if (s.lit) rows.forEach((e, i) => { if (i < s.lit && !e.classList.contains('on')) e.classList.add('on', 'lit'); });
      else rows.forEach(e => e.classList.add('lit'));
      // counting a plain garden keeps one chip with the running total; a trick writes a new line per step
      const chip = chips[G.trick.plain ? 0 : k - 1];
      if (G.trick.plain) chip.innerHTML = s.tok.map(tok).join('');
      chips.forEach(c => c.classList.remove('now')); chip.classList.add('on', 'now');
    },
    spot: () => q('.mgd')
  }
};

for (const k of ['steps', 'sayOf', 'ms', 'give', 'count1', 'step', 'spot', 'wrong']) GAMES.rows[k] = GAMES.share[k];

export function initMulGames(helpers) {
  X = helpers;
  $('mgstage').addEventListener('click', handsTap);
  $('mgback').addEventListener('click', () => { Sound.click(); X.toMap(); });
  $('mgguide').addEventListener('click', () => { if (G && G.handsOn) { Sound.click(); G.guide = true; X.guide.handTo(handsSpot()); return; } if (!G || G.busy || G.done) return; Sound.init(); Sound.click(); G.guide = true; guide(); });
  $('mgans').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) tap(+b.dataset.n, b); });
  // 💡 brings the picture back (the trick is not played: that is what two wrong taps do)
  $('mgpic').addEventListener('click', () => { if (!G || G.busy || G.done) return; Sound.init(); Sound.click(); showPic(); });
  // ⏭ ends the lesson, 📖 plays it again
  $('mgskip').addEventListener('click', () => { if (!G || !G.inLesson) return; Sound.click(); G.les++; Voice.stop(); });
  $('mgbook').addEventListener('click', () => { if (!G || G.busy || G.done || !G.lv.demo) return; Sound.init(); Sound.click(); const run = G.run; lesson(run).then(on => { if (on) round(); }); });
  addEventListener('resize', () => { if (G && !G.done && X.S.mode === 'mg' && G.lv.game === 'jumps') GAMES.jumps.layout(); });
}

// a level of the road, or (index -1) the practice of table t, in order or mixed
export const startDiv = index => startMul(index, 0, false, 'div');
export function startMul(index, t, mixed, kind = 'mul') {
  X.prepBoard(kind, index, 'mg');
  // practice: table t, all tables (t = 0), or the child's tricky facts (t = -1)
  const lv = kind === 'div' ? divLevel(index) : index < 0 ? (t === -1 ? mulTricky(Store.trickyFacts()) : mulPractice(t, mixed)) : mulLevel(index);
  G = { index, lv, kind, hands: 0, round: 0, errs: 0, assisted: 0, wrongNow: 0, extra: 0, streak: 0, busy: false, done: false, guide: !Store.data.seen.includes('guide:mul-' + lv.game), run: (G ? G.run : 0) + 1, les: 0, inLesson: false, picOn: true, lastPraise: -1, view: null, trick: null, at: 0 };
  const mg = $('mg'), rtl = lang() === 'ar';
  mg.dataset.game = lv.game; mg.classList.toggle('en', !rtl); mg.classList.remove('lesson', 'nopic'); mg.classList.toggle('four', !!lv.four); $('mgans').className = '';
  $('mgbook').classList.toggle('hidden', !lv.demo); $('mgstreak').className = '';
  $('mgeq').dir = $('mgstage').dir = rtl ? 'rtl' : 'ltr'; $('mghelp').dir = X.ui().dir;
  X.showScreen('mg'); paintBg(mg, lv.game === 'jumps' || lv.game === 'share' ? 'meadow' : 'orchard');
  Sound.startMusic();
  const run = G.run;
  // a table level starts with the lesson of its trick (once)
  if (lv.demo && !Store.data.seen.includes(lessonKey())) lesson(run).then(on => { if (on) round(); });
  else round();
}
export const mulState = () => G;
export const mulAnswer = () => ansEl(); // the test hook taps the right answer

const hintOf = () => { const r = R(), { a, b } = G.view, h = X.ui().mhint; if (G.lv.div) { const d = R0(); return h[G.lv.game](UD(d.total), UD(d.g)); } if (G.trick && G.trick.turned && G.lv.game === 'table') return h.table(UD(b), UD(a)); if (G.trick && G.trick.per === 5 && G.lv.game === 'table') return h.hands(UD(a)); return !G.inLesson && r && r.miss ? h.miss(UD(a), UD(r.total)) : h[G.lv.game](UD(a), UD(b)); };
const help = () => X.guide.setHelp('mghelp', hintOf(), false);
// draw a groups of b (a table level without its picture only remembers them)
function show(a, b, r, draw = true) {
  G.view = { a, b };
  if (draw) GAMES[G.lv.game].render(a, b, r); else $('mgstage').innerHTML = '';
  $('mg').classList.toggle('nopic', !G.inLesson && G.lv.game === 'table' && !G.picOn);
  help();
}
// the picture of a table level comes back, at full strength
function showPic() { if (G.picOn) return; G.picOn = true; const r = R(); show(r.g, r.s, r); }

async function round() {
  const r = R(), run = G.run, lv = G.lv, L = MUL_LINES[lang()];
  $('mgprog').innerHTML = lv.rounds.map((_, i) => `<i class="${i < G.round ? 'on' : i === G.round ? 'now' : ''}"></i>`).join('');
  G.wrongNow = 0; G.busy = true; r.counted = false;
  G.picOn = lv.game !== 'table' || r.pic === 'show';
  show(r.g, r.s, r, lv.game !== 'table' || r.pic !== 'hide');
  const eq = $('mgeq'); eq.className = '';
  // levels 1-2 have no written sum yet (only «؟ 🍎»); level 3 writes the adding that will fold into ×
  if (r.div) eq.innerHTML = factDiv(r.total, r.g);
  else if (lv.game === 'baskets' && !lv.fold && !lv.ones) eq.innerHTML = `<span class="q" id="mgQ">${QM()}</span><span class="ic"></span>`;
  else if (lv.fold) eq.innerHTML = `<span class="adds">${Array(r.g).fill(`<span class="n">${D(r.s)}</span>`).join('<span class="op">+</span>')}</span><span class="op">=</span><span class="q" id="mgQ">${QM()}</span>`;
  else if (r.miss) eq.innerHTML = factMiss(r.g, r.total);
  else eq.innerHTML = fact(r.g, r.s, lv.turn && r.type === 'ask' ? r.ans : null);
  $('mgans').innerHTML = r.choices.map(n => `<button data-n="${n}">${D(n)}</button>`).join('');
  $('mgans').classList.toggle('wait', !!r.hands);
  if (r.div) await sayDiv(r, run);
  else if (lv.game === 'baskets' && !lv.ones) await Voice.say(L.all);
  else if (r.miss) await Voice.say(L.miss);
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
  if (r.hands) return startHands(r);
  G.busy = false;
  if (G.guide) guide();
}

// ---------- hands first: the child counts the baskets, deals the apples or fills the bags; then the answers come ----------
const handsKey = () => ({ baskets: 'mulTap', share: 'divTap', bags: 'bagTap' })[G.lv.game];
const handsSpot = () => (G.lv.game === 'baskets' ? q('.mbk:not(.on)') : G.lv.game === 'bags' ? q('.mbag.next') : group(G.hands % R().g));
function startHands(r) {
  const k = handsKey(); G.hands = 0; G.handsOn = true; $('mg').classList.add('hands'); X.guide.start('mghelp', whyText(k)); X.guide.handTo(G.guide || G.round === 0 ? handsSpot() : null);
  if (G.round === 0 && Voice.hasClip(WHY[lang()][k])) Voice.say(WHY[lang()][k]);
}
async function handsTap(e) {
  if (!G || !G.handsOn || X.S.mode !== 'mg' || !e.target.closest('.mgp,.mpile')) return;
  const r = R(), run = G.run, game = GAMES[G.lv.game], g = G.lv.game; Sound.init(); X.haptic('tick'); const k = ++G.hands; Sound.count(k - 1);
  if (g === 'share') { const i = (k - 1) % r.g; clearLit(); game.give(i); game.count1(i); group(i).classList.add('lit'); Voice.say(say(Math.ceil(k / r.g))); }
  else if (g === 'baskets') { const el = e.target.closest('.mbk:not(.on)') || q('.mbk:not(.on)'); clearLit(); el.classList.add('lit', 'on'); el.querySelector('.tot').textContent = D(k * r.s); Voice.say(say(k * r.s)); }
  else { game.step(k, r.g, r.s); Voice.say(say(k)); }
  if (k < (g === 'share' ? r.total : g === 'baskets' ? r.g : r.ans)) { if (G.guide || G.round === 0) X.guide.handTo(handsSpot()); return; }
  G.handsOn = false; r.counted = true; $('mg').classList.remove('hands'); X.guide.off(); await X.sleep(900); if (!live(run)) return; clearLit(); help();
  const ask = r.div ? WHY[lang()][askKey()] : MUL_LINES[lang()].all; if (Voice.hasClip(ask)) await Voice.say(ask); if (!live(run)) return;
  $('mgans').classList.remove('wait'); G.busy = false; if (G.guide) { X.guide.start('mghelp', X.ui().mguide[g][1]); X.guide.handTo(ansEl()); }
}
const askKey = () => ({ share: 'askShare', bags: 'askBags', rows: 'askRows' })[G.lv.game];
// the sum, each part lighting up, then what is asked for («how many apples does each friend get?»)
async function sayDiv(r, run, ans) {
  const en = lang() === 'en', parts = [['mgA', say(r.total)], ['mgX', en ? 'divided by' : ''], ['mgB', say(r.g)], ['mgE', en ? MATH_WORDS.en.equals : '']];
  const whole = en ? '' : divQuestion(r.total, r.g);
  if (whole && Voice.hasClip(whole)) {                                  // Arabic: one natural sentence «سِتَّة، قِسْمَة، اثْنَان، يُسَاوِي؟»
    const said = Voice.say(whole);
    for (const [id] of parts) { const el = $(id); if (!live(run) || !el) return; el.classList.add('say'); await X.sleep(el.classList.contains('op') ? 520 : 680); el.classList.remove('say'); }
    await said;
  } else if (en || ans != null) for (const [id, t] of parts) { const el = $(id); if (!live(run) || !el) return; el.classList.add('say'); await Promise.all([t && Voice.hasClip(t) ? Voice.say(t) : null, X.sleep(t ? 380 : 260)]); el.classList.remove('say'); }
  if (ans != null) { if (live(run)) await Voice.say(say(ans)); return; }
  const line = WHY[lang()][askKey()]; if (live(run) && !r.hands && Voice.hasClip(line)) await Voice.say(line);
}

// ---------- why an answer is wrong ----------
const whyText = k => { const l = X.ui().dir === 'rtl' ? 'ar' : 'en'; return plain(WHY[l][k] || WHY[lang()][k]); };
async function explain(n, r, run) {
  const lv = G.lv, game = GAMES[lv.game], g = lv.game, { a, b } = G.view;
  await Promise.all([Voice.say(say(n)), X.sleep(650)]); if (!live(run)) return false;
  if (r.div) {
    const key = whyDiv(g, r.g, r.ans, n); show(r.g, r.s, r); q('.mshare').classList.remove('enter');
    for (let k = 1; k <= Math.min(n, r.ans); k++) { game.step(k, r.g, r.s); Sound.count(k - 1); await X.sleep(380); if (!live(run)) return false; }
    clearLit(); game.wrong(n, r.g, r.s); await X.explain('mghelp', key); if (!live(run)) return false;
    show(r.g, r.s, r); if (r.hands) { for (let k = 1; k <= r.ans; k++) game.step(k, r.g, r.s); clearLit(); }
    return true;
  }
  if (r.miss) {                                                         // «3 × ?»: this is what the child's number makes
    const on = G.picOn; G.picOn = true; show(r.g, n, { ...r, pic: 'show' }); document.querySelectorAll('#mg .mgr').forEach(e => e.classList.add('on')); const c = q('.mtr .st'); if (c) { c.innerHTML = [r.g, '×', n, '=', r.g * n].map(tok).join(''); c.classList.add('on', 'now'); }
    await X.explain('mghelp', whyMiss(r.ans, n), { pre: [say(r.g * n)] }); if (!live(run)) return false; G.picOn = on; show(r.g, r.s, r, on); return true;
  }
  if (lv.ones && (r.s === 0 || r.g === 1)) { const k = r.s === 0 ? 't0' : 't1', line = MUL_LINES[lang()][k]; X.guide.setHelp('mghelp', plain(MUL_LINES[X.ui().dir === 'rtl' ? 'ar' : 'en'][k]), true); document.querySelectorAll('#mg .mgp').forEach(e => e.classList.add('lit')); await Promise.all([Voice.say(line), X.sleep(1800)]); if (!live(run)) return false; clearLit(); help(); return true; }
  const key = whyMul(r.g, r.s, n);
  if (g === 'table') {
    showPic(); const all = document.querySelectorAll('#mg .mgr'), whole = all.length === r.g && !(G.trick && G.trick.turned), tail = all[all.length - 1];
    if (whole && key === 'mulLess1') tail.classList.add('left');
    if (whole && key === 'mulMore1') { const x = tail.cloneNode(true); x.classList.add('extra', 'left'); tail.after(x); }
  } else if (g === 'jumps') game.reveal();
  else {                                                                // the baskets or rows one after the other, with the total so far
    const off = document.querySelectorAll('#mg .mgp'); off.forEach(e => e.classList.remove('on', 'lit')); const upTo = key === 'mulLess1' ? a - 1 : a;
    for (let k = 1; k <= upTo; k++) { game.step(k, a, b); Sound.count(k - 1); await X.sleep(420); if (!live(run)) return false; }
    clearLit(); if (key === 'mulLess1') group(a - 1).classList.add('left');
    if (key === 'mulMore1') { const x = group(0).cloneNode(true); x.classList.add('extra', 'left'); x.classList.remove('on'); x.dataset.g = 'x'; group(a - 1).after(x); }
  }
  await X.explain('mghelp', key); if (!live(run)) return false;
  const x = q('.extra'); if (x) x.remove(); document.querySelectorAll('#mg .left').forEach(e => e.classList.remove('left')); help(); return true;
}

// «three times four equals» (and the answer when it is known), each part lighting up while it is said
async function sayFact(a, b, run, ans) {
  const els = [$('mgA'), $('mgX'), $('mgB') || $('mgQ'), $('mgE')], line = mulQuestion(a, b);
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
  if (ans != null && live(run)) await flash($('mgT') || $('mgQ'), 500, Voice.say(say(ans)));
}

// count the picture group by group, saying the running total: «٤، ٨، ١٢» (a table picture: step by step of its trick)
async function count(run, ok = () => live(run)) {
  const { a, b } = G.view, game = GAMES[G.lv.game], n = game.steps ? game.steps() : a, ms = game.ms ? game.ms() : 750;
  for (let k = 1; k <= n; k++) {
    if (!ok()) return false;
    game.step(k, a, b); Sound.count(k - 1);
    await Promise.all([Voice.say(say(game.sayOf ? game.sayOf(k) : k * b)), X.sleep(ms)]);
  }
  return ok();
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

// ---------- the lesson of a table: its trick said once, then shown on one small fact ----------
const lessonKey = () => 'lesson:' + G.kind + '-' + (G.index + 1);
async function lesson(run) {
  const lv = G.lv, mg = $('mg'), my = ++G.les, ok = () => live(run) && my === G.les, L = MUL_LINES[lang()];
  G.busy = true; G.inLesson = true; X.guide.off(); mg.classList.add('lesson'); X.pal();
  $('mgprog').innerHTML = ''; $('mgans').innerHTML = '';
  const line = async key => { if (L[key]) return Voice.say(L[key]); const t = WHY[lang()][key]; X.guide.setHelp('mghelp', whyText(key), true); await Promise.all([Voice.hasClip(t) ? Voice.say(t) : null, X.sleep(Voice.enabled && Voice.hasClip(t) ? 0 : 1300 + t.length * 40)]); };
  for (const [d0, d1, key, last] of lv.demo) {
    if (!ok()) break;
    const a = lv.div ? d1 : d0, b = lv.div ? d0 / d1 : d1; if (lv.div) G.demo = { div: true, g: a, s: b, ans: b, total: d0 };
    G.picOn = true; show(a, b, lv.div ? G.demo : { arcs: true });
    const eq = $('mgeq'); eq.className = ''; eq.innerHTML = lv.div ? factDiv(d0, a) : fact(a, b, null);
    await line(key || 't' + a); if (!ok()) break;
    await X.sleep(300);
    if (!await count(run, ok)) break;
    clearLit(); $('mgQ').textContent = D(lv.div ? b : a * b); $('mgQ').classList.add('done');
    if (lv.div) await sayDiv(G.demo, run, b); else await sayFact(a, b, run, a * b); if (!ok()) break;
    if (last) { $('mgX').classList.add('say'); await line(last); if (!ok()) break; $('mgX').classList.remove('say'); }
    await X.sleep(900);
  }
  if (!live(run)) return false;
  Voice.stop(); G.inLesson = false; mg.classList.remove('lesson');
  if (!Store.data.seen.includes(lessonKey())) { Store.data.seen.push(lessonKey()); Store.save(); }
  return true;
}

// the guide: the hand goes over the groups one by one (count them), then keeps tapping the right answer
async function guide() {
  const t = X.ui().mguide[G.lv.game], game = GAMES[G.lv.game], { a, b } = G.view, my = X.guide.start('mghelp', t[0]);
  if (game.reveal) game.reveal(false);
  for (let k = 1; k <= (game.steps ? (G.picOn ? 1 : 0) : a); k++) {
    X.guide.handTo(game.spot(k, a, b)); await X.sleep(game.steps ? 1600 : 900);
    if (my !== X.guide.run() || !G || G.done || X.S.mode !== 'mg') return;
  }
  X.guide.setHelp('mghelp', t[1], true);
  X.guide.handTo(ansEl());
}

// answers in a row (the hero level): the flame grows with the streak
function streak(n) {
  G.streak = n; const el = $('mgstreak');
  el.innerHTML = n >= 2 ? FLAME + UD(n) : ''; el.className = n >= 2 ? 'on' : '';
  if (n >= 2) { void el.offsetWidth; el.classList.add('pop'); }
}

async function tap(n, el) {
  if (!G || G.busy || G.done || X.S.mode !== 'mg') return;
  Sound.init();
  const r = R(), run = G.run, lv = G.lv;
  if (n !== r.ans) {
    shake(el); Sound.wrong(); X.haptic('tick');
    if (G.guide) return; // the guided round costs nothing
    if (!r.missed) Store.factMiss(r.g, r.s);
    G.errs++; G.wrongNow++; r.missed = true;
    if (lv.hero) streak(0);
    G.busy = true; $('mgans').classList.add('off'); const on = await explain(n, r, run); $('mgans').classList.remove('off'); if (!on) return;
    el.classList.remove('shake'); el.classList.add('no'); G.busy = false;
    if (G.wrongNow === 2) {
      // two wrong taps: the picture is counted aloud, then the answer pulses
      G.assisted++; G.busy = true;
      if (GAMES[lv.game].reveal) GAMES[lv.game].reveal();
      if (lv.game === 'table') showPic();
      if (!await count(run)) return;
      r.counted = true; ansEl().classList.add('hint'); G.busy = false;
      return;
    }
    if (G.wrongNow > 2) ansEl().classList.add('hint');
    return;
  }
  if (G.guide) { G.guide = false; X.guide.done('mul-' + lv.game); help(); }
  G.busy = true; el.classList.add('ok'); el.classList.remove('hint'); Sound.collect(G.round); X.haptic('tick');
  if (!r.missed) Store.factRight(r.g, r.s);
  if (lv.hero && !r.missed) streak(G.streak + 1);
  // a picture on screen is counted (a faded one comes back first); numbers only: the answer is just said
  const seen = lv.game !== 'table' || G.picOn || r.pic === 'fade';
  if (!r.counted && seen) { if (lv.game === 'table') showPic(); if (!await count(run)) return; }
  clearLit();
  $('mgQ').textContent = D(r.ans); $('mgQ').classList.add('done');
  if (r.div) {
    await sayDiv(r, run, r.ans); if (!live(run)) return;
    if (lv.game === 'rows') { await X.sleep(500); if (!live(run)) return; Sound.whoosh(); const eq = $('mgeq'); eq.innerHTML = fact(r.g, r.s, r.total); eq.classList.remove('swap'); void eq.offsetWidth; eq.classList.add('swap'); await sayFact(r.g, r.s, run, r.total); if (!live(run)) return; }
  } else if (r.hands) await Voice.say(say(r.ans));
  if (r.miss) { await sayFact(r.g, r.s, run, r.total); if (!live(run)) return; }
  else if (!r.counted && !seen) { $('mgQ').classList.add('say'); await Promise.all([Voice.say(say(r.ans)), X.sleep(500)]); if (!live(run)) return; $('mgQ').classList.remove('say'); }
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
  // a missed question comes back once, at the end (at most two per level), without its picture
  if (r.missed && !r.redo && G.extra < 2) { G.extra++; lv.rounds.push({ ...r, redo: true, missed: false, hands: false, ...(r.pic ? { pic: 'hide' } : {}), choices: shuffle([...r.choices]) }); }
  G.round++;
  if (G.round < lv.rounds.length) round();
  else { G.done = true; $('mgprog').innerHTML = lv.rounds.map(() => '<i class="on"></i>').join(''); X.boardEnd(G.errs, G.assisted); }
}
