// Progress + settings, saved on the device (localStorage, mirrored to native Preferences in the app).
import { Preferences } from '@capacitor/preferences';
import { isNative } from './platform.js';
import { DEFAULT_LOOK, GARAGE, BUY_KINDS } from './garage.js';
import { WORDS, EN_WORDS } from './data.js';
import { BRIDGE_STARTS } from './bridgedata.js';
import { isTrainStart } from './ntraindata.js';

const KEY = 'learningkart_v1';
// a test build (LK_TEST_UNLOCK=1 in build.js) opens the whole game: full game + every level, on a new or an old save
const TEST_UNLOCK = typeof window !== 'undefined' && !!window.LK_TEST_UNLOCK;
const VOWEL_KEYS = ['houses', 'swap', 'choir', 'madd', 'train', 'baskets', 'shapes'];
const DEFAULT = () => ({
  v: 4, ...(TEST_UNLOCK ? { full: true, unlockAll: true } : {}), look: DEFAULT_LOOK(), letters: Array(28).fill(0), numbers: Array(11).fill(0), totalStars: 0, kart: 1,
  // garage items an older save bought with stars (ids per kind): they stay open. Since v4 items open at thresholds
  // of the learning stars and nothing is spent; totalStars (the old wallet) is kept but no longer used
  owned: { body: [], color: [], hat: [], trail: [] },
  // per letter: how often the child picked a wrong letter or missed it
  miss: Array(28).fill(0),
  // English track (A-Z, 0-10)
  enLetters: Array(26).fill(0), enNumbers: Array(11).fill(0), enMiss: Array(26).fill(0),
  // word mode (stars per word)
  words: Array(WORDS.length).fill(0), enWords: Array(EN_WORDS.length).fill(0),
  // harakat mode (Arabic): stars per letter with fatha/kasra/damma, and its own mistake counts
  harakat: Array(28).fill(0), hmiss: Array(28).fill(0),
  // review stops on the letters road (one after every 4 letters): stars per stop, per language
  rev: Array(7).fill(0), enRev: Array(6).fill(0),
  // mailbox mode («أول حرف»): stars per letter level, per language
  mailbox: Array(28).fill(0), enMailbox: Array(26).fill(0),
  // addition mode: stars per level, per language
  add: Array(10).fill(0), enAdd: Array(10).fill(0),
  // subtraction mode: stars per level, per language
  sub: Array(10).fill(0), enSub: Array(10).fill(0),
  // multiplication: stars per level, per language (20 levels planned, docs/MULT-DIV-DESIGN.md)
  mul: Array(20).fill(0), enMul: Array(20).fill(0),
  div: Array(15).fill(0), enDiv: Array(15).fill(0),       // room for all fifteen planned levels
  // multiplication facts the child got wrong: { '3x7': n } (smaller factor first). +2 for a miss, -1 for a right answer
  mulMiss: {},
  // vowel games (10 levels each): English houses / swap / choir, Arabic madd (caterpillar) / train / baskets
  houses: Array(10).fill(0), swap: Array(10).fill(0), choir: Array(10).fill(0), madd: Array(10).fill(0), train: Array(10).fill(0), baskets: Array(10).fill(0), shapes: Array(10).fill(0),
  // listening race «من ينادي؟»: stars per level, per language
  call: Array(10).fill(0), enCall: Array(10).fill(0),
  // «build the bridge»: stars per level, per language
  bridge: Array(20).fill(0), enBridge: Array(20).fill(0),
  // the number train: room for all six steps (24 levels), the first two are in the game
  ntrain: Array(24).fill(0), enNtrain: Array(24).fill(0),
  // the parents' cards (src/notices.js): first start, last «new version» card, «rate the game» cards
  notice: { first: 0, upd: '', updAt: 0, rateN: 0, rateAt: 0, rated: false },
  // game modes the child has opened (a new mode shows a NEW tag until then)
  seen: [],
  settings: { sfx: true, music: true, voice: true, haptics: true, hint: true, tilt: false, flip: false, speed: 'normal', voiceName: '', voiceRate: 'normal', uiLang: 'ar', practiceMix: false, timer: 0, calm: false, bigText: false, captions: false }
});
const int = (v, lo, hi, dflt) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : dflt; };
const arr = (a, len, hi) => Array.from({ length: len }, (_, i) => int(Array.isArray(a) ? a[i] : 0, 0, hi, 0));
// old or damaged saves never break the game: every field is coerced to a valid value
function sanitize(d) {
  const def = DEFAULT();
  const out = Object.assign(def, d, { settings: Object.assign(def.settings, (d.settings && typeof d.settings === 'object') ? d.settings : {}) });
  out.letters = arr(d.letters, 28, 3); out.numbers = arr(d.numbers, 11, 3); out.miss = arr(d.miss, 28, 999);
  out.words = arr(d.words, WORDS.length, 3); out.enWords = arr(d.enWords, EN_WORDS.length, 3);
  out.harakat = arr(d.harakat, 28, 3); out.hmiss = arr(d.hmiss, 28, 999);
  out.rev = arr(d.rev, 7, 3); out.enRev = arr(d.enRev, 6, 3);
  out.mailbox = arr(d.mailbox, 28, 3); out.enMailbox = arr(d.enMailbox, 26, 3);
  out.add = arr(d.add, 10, 3); out.enAdd = arr(d.enAdd, 10, 3);
  out.sub = arr(d.sub, 10, 3); out.enSub = arr(d.enSub, 10, 3);
  out.mul = arr(d.mul, 20, 3); out.enMul = arr(d.enMul, 20, 3);
  out.div = arr(d.div, 15, 3); out.enDiv = arr(d.enDiv, 15, 3);
  out.call = arr(d.call, 10, 3); out.enCall = arr(d.enCall, 10, 3);
  out.ntrain = arr(d.ntrain, 24, 3); out.enNtrain = arr(d.enNtrain, 24, 3);
  out.bridge = arr(d.bridge, 20, 3); out.enBridge = arr(d.enBridge, 20, 3);
  const nt = (d.notice && typeof d.notice === 'object') ? d.notice : {};
  out.notice = { first: int(nt.first, 0, 1e14, 0), upd: typeof nt.upd === 'string' ? nt.upd.slice(0, 20) : '', updAt: int(nt.updAt, 0, 1e14, 0), rateN: int(nt.rateN, 0, 99, 0), rateAt: int(nt.rateAt, 0, 1e14, 0), rated: !!nt.rated };
  out.mulMiss = {};
  if (d.mulMiss && typeof d.mulMiss === 'object') for (const k of Object.keys(d.mulMiss).slice(0, 120)) if (/^\d{1,2}x\d{1,2}$/.test(k)) { const n = int(d.mulMiss[k], 0, 999, 0); if (n > 0) out.mulMiss[k] = n; }
  for (const k of VOWEL_KEYS) out[k] = arr(d[k], 10, 3);
  out.seen = Array.isArray(d.seen) ? d.seen.filter(x => typeof x === 'string').slice(0, 50) : [];
  out.enLetters = arr(d.enLetters, 26, 3); out.enNumbers = arr(d.enNumbers, 11, 3); out.enMiss = arr(d.enMiss, 26, 999);
  out.totalStars = int(d.totalStars, 0, 1e7, 0); out.kart = int(d.kart, 0, GARAGE.color.length - 1, 1);
  const lk = (d.look && typeof d.look === 'object') ? d.look : {}, L = DEFAULT_LOOK();
  out.look = {
    body: GARAGE.body.some(x => x.id === lk.body) ? lk.body : L.body, hat: GARAGE.hat.some(x => x.id === lk.hat) ? lk.hat : L.hat,
    skin: int(lk.skin, 0, 3, 0), pilot: typeof lk.pilot === 'string' ? lk.pilot.slice(0, 20) : '',
    driver: typeof lk.driver === 'string' && lk.driver ? lk.driver.slice(0, 20) : L.driver,
    trail: GARAGE.trail.some(x => x.id === lk.trail) ? lk.trail : L.trail
  }; out.unlockAll = !!d.unlockAll; out.full = !!d.full;
  if (TEST_UNLOCK) { out.full = true; out.unlockAll = true; }
  const own = (d.owned && typeof d.owned === 'object') ? d.owned : {};
  out.owned = {};
  for (const k of BUY_KINDS) out.owned[k] = GARAGE[k].filter(it => it.cost && Array.isArray(own[k]) && own[k].includes(it.id)).map(it => it.id);
  // saves from before stars were spent (v2): keep what the learning stars had opened, and what is in use
  if (!(d.v >= 3)) {
    const learned = learnStarsOf(out);
    for (const k of BUY_KINDS) for (const it of GARAGE[k]) if (it.cost && it.cost <= learned && !out.owned[k].includes(it.id)) out.owned[k].push(it.id);
  }
  keepInUse(out);
  out.v = 4;
  return out;
}
// what the kart wears now is always owned (old saves, a reset that keeps the colour)
function keepInUse(d) {
  const use = { body: d.look.body, hat: d.look.hat, color: d.kart, trail: d.look.trail };
  for (const k of BUY_KINDS) { const it = GARAGE[k].find(x => x.id === use[k]); if (it && it.cost && !d.owned[k].includes(it.id)) d.owned[k].push(it.id); }
}
const sum = a => a.reduce((x, y) => x + y, 0);
const learnStarsOf = d => sum(d.ntrain || []) + sum(d.enNtrain || []) + sum(d.bridge || []) + sum(d.enBridge || []) + sum(d.rev || []) + sum(d.enRev || []) + sum(d.letters) + sum(d.numbers) + sum(d.enLetters) + sum(d.enNumbers) + sum(d.words) + sum(d.enWords) + sum(d.harakat) + sum(d.mailbox) + sum(d.enMailbox) + sum(d.add) + sum(d.enAdd) + sum(d.sub) + sum(d.enSub) + sum(d.mul) + sum(d.enMul) + sum(d.div || []) + sum(d.enDiv || []) + sum(d.call || []) + sum(d.enCall || []) + VOWEL_KEYS.reduce((n, k) => n + sum(d[k] || []), 0);
export const Store = {
  data: DEFAULT(),
  async load() {
    let raw = null, rawN = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* ignore */ }
    if (isNative) { try { const r = await Preferences.get({ key: KEY }); if (r && r.value) rawN = r.value; } catch (e) { /* ignore */ } }
    const parse = t => { try { return t ? JSON.parse(t) : null; } catch (e) { return null; } };
    let d = parse(raw); const n = parse(rawN);
    // use whichever copy was saved last (a native write can be lost when the app is killed)
    if (n && (!d || (n.savedAt || 0) >= (d.savedAt || 0))) d = n;
    if (d && typeof d === 'object') this.data = sanitize(d);
    // first launch: interface in the device language (Arabic devices -> Arabic, everything else -> English)
    else { try { this.data.settings.uiLang = /^ar/i.test(navigator.language || '') ? 'ar' : 'en'; } catch (e) { /* keep Arabic */ } }
  },
  save() {
    this.data.savedAt = Date.now();
    const s = JSON.stringify(this.data);
    try { localStorage.setItem(KEY, s); } catch (e) { /* ignore */ }
    if (isNative) { try { Preferences.set({ key: KEY, value: s }).catch(() => {}); } catch (e) { /* ignore */ } }
  },
  // reset clears the child's progress only: the paid unlock, the kart and the settings stay
  reset() { const k = this.data.kart, st = this.data.settings, full = this.data.full, nt = this.data.notice; this.data = DEFAULT(); this.data.notice = nt; this.data.kart = k; this.data.settings = st; this.data.full = full; keepInUse(this.data); this.save(); },
  // learning stars: the sum of the 1-3 stars of every finished level in every track (the map's progress)
  learnStars() { return learnStarsOf(this.data); },
  // progress array for a track: kind 'letter' | 'number', lang 'ar' | 'en'
  prog(kind, lang = 'ar') {
    const d = this.data;
    if (kind === 'word') return lang === 'en' ? d.enWords : d.words;
    if (kind === 'haraka') return d.harakat;
    if (kind === 'review') return lang === 'en' ? d.enRev : d.rev;
    if (kind === 'mailbox') return lang === 'en' ? d.enMailbox : d.mailbox;
    if (kind === 'add') return lang === 'en' ? d.enAdd : d.add;
    if (kind === 'sub') return lang === 'en' ? d.enSub : d.sub;
    if (kind === 'mul') return lang === 'en' ? d.enMul : d.mul;
    if (kind === 'div') return lang === 'en' ? d.enDiv : d.div;
    if (kind === 'ntrain') return lang === 'en' ? d.enNtrain : d.ntrain;
    if (kind === 'bridge') return lang === 'en' ? d.enBridge : d.bridge;
    if (kind === 'call') return lang === 'en' ? d.enCall : d.call;
    if (VOWEL_KEYS.includes(kind)) return d[kind]; // each vowel game belongs to one language
    return lang === 'en' ? (kind === 'letter' ? d.enLetters : d.enNumbers) : (kind === 'letter' ? d.letters : d.numbers);
  },
  missArr(lang = 'ar') { return lang === 'en' ? this.data.enMiss : this.data.miss; },
  addHMiss(i) { const m = this.data.hmiss; if (i >= 0 && i < m.length) m[i] = Math.min(999, (m[i] || 0) + 1); },
  // multiplication facts: a miss weighs 2, a right answer takes 1 off, so a fact leaves the list after it was known twice
  factMiss(g, s) { const k = Math.min(g, s) + 'x' + Math.max(g, s), m = this.data.mulMiss; m[k] = Math.min(999, (m[k] || 0) + 2); this.save(); },
  factRight(g, s) { const k = Math.min(g, s) + 'x' + Math.max(g, s), m = this.data.mulMiss; if (m[k] && --m[k] <= 0) delete m[k]; },
  trickyFacts(n = 10) { return Object.entries(this.data.mulMiss).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, c]) => { const [g, s] = k.split('x').map(Number); return { g, s, n: c }; }); },
  // the letters the child mixed up most (for the parents' report)
  weakLetters(lang = 'ar', n = 5) { return this.missArr(lang).map((c, i) => ({ i, n: c })).filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, n); },
  // a letter known in a review stop: one mistake less on its count
  lessMiss(i, lang = 'ar') { const m = this.missArr(lang); if (m[i] > 0) m[i]--; },
  addMiss(i, lang = 'ar') { const m = this.missArr(lang); if (i >= 0 && i < m.length) m[i] = Math.min(999, (m[i] || 0) + 1); },
  unlocked(kind, i, lang = 'ar') {
    const arr = this.prog(kind, lang);
    if (this.data.unlockAll) return true;
    // a harakat level opens once its plain letter is learned (and the harakat level before it is done)
    if (kind === 'haraka') return arr[i] > 0 || (this.data.letters[i] > 0 && (i === 0 || arr[i - 1] > 0));
    if (kind === 'ntrain' && isTrainStart(i)) return true;
    if (kind === 'bridge' && BRIDGE_STARTS.includes(i)) return true;   // counting, +, −, ×, ÷: each can be started
    return i === 0 || arr[i - 1] > 0 || arr[i] > 0;
  },
  complete(kind, i, stars, lang = 'ar') {
    const arr = this.prog(kind, lang);
    const first = !arr[i];
    if (stars > arr[i]) arr[i] = stars;
    // a letter level without a mistake halves that letter's old mistake count: the report shows today's weak letters
    if (kind === 'letter' && stars === 3) { const m = this.missArr(lang); m[i] = m[i] >> 1; }
    this.save();
    return first;
  }
};
