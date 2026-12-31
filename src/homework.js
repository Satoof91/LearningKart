// «مهمة البيت» / the home mission: what the level showed, done again with real things at home. Optional: the family says
// that it was done, and the child gets a sticker. The spoken lines are in src/mathvoice.js.
import { HOME_SAY } from './mathvoice.js';
import { sign } from './why.js';

const I = '#2a1a1e', svg = q => `<svg viewBox="0 0 48 64" aria-hidden="true"><g stroke="${I}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">${q}</g></svg>`;
export const HOME_ART = {
  fill: svg('<path d="M21 30h6l2 26q-5 5-10 0z" fill="#c9d3e6"/><ellipse cx="24" cy="18" rx="11" ry="15" fill="#e4eaf5"/>'),
  need: svg('<ellipse cx="24" cy="34" rx="13" ry="21" fill="#a8602f"/><path d="M18 22q-4 10 0 20" fill="none" stroke="#e0a06a"/><path d="M19 12q5-6 10 0z" fill="#ffd98a"/>'),
  cross: svg('<path d="M14 6h18v28l10 12q3 10-8 12-6 0-10-5L14 42z" fill="#5cc45a"/><path d="M14 6h18v9H14z" fill="#fff3dc"/>')
};
const row = (k, n) => HOME_ART[k].repeat(n), Q = r => `<span class="q">${r ? '؟' : '?'}</span>`, PLUS = '<span class="q">+</span>';
const PIC = { fill: r => row('fill', 6) + PLUS + Q(r), need: r => row('need', 7) + PLUS + Q(r), cross: () => row('cross', 9) + PLUS + row('cross', 4) };
// `lang`: of the text on the screen, or of the voice
export const homeOf = (k, lang) => ({ say: HOME_SAY[lang][k], text: sign(HOME_SAY[lang][k]), pic: PIC[k](lang === 'ar') });
