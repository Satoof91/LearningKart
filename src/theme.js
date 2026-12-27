// The three worlds the race drives through: which level belongs to which world, and the colours of each one.
// The shapes (trees, houses, fences) are in places.js, the building in world.js.
import { WORDS, EN_WORDS } from './data.js';

export const THEMES = ['meadow', 'snow', 'sunset'];
// how many levels in a row share a world: letters change at the review stops, words inside their own pack
const RUN = { letter: 4, haraka: 4, word: 3, number: 3, call: 2, bridge: 5, ntrain: 4 };
// Fixed by level, so a child learns «the snow level»: the first run is always the meadow, then snow, then sunset, and
// round again. Everything that is not a race (boards, title, garage, zoo) is the meadow.
export function worldTheme(kind, index, lang = 'ar') {
  if (!RUN[kind] || !(index >= 0)) return 'meadow';
  if (kind === 'word') { const W = lang === 'en' ? EN_WORDS : WORDS, w = W[index]; if (!w) return 'meadow'; index -= W.findIndex(x => x.pack === w.pack); }
  return THEMES[Math.floor(index / RUN[kind]) % 3];
}

// fog: colour, near, far.  lit / dim: what the light makes of white paper in the sun and in a shadow (linear r, g, b).
// sunAt: where the shadows come from.  cel: the shade of grey paint and of saturated paint (null = the usual one).
// sky.stops: height of the horizon colour's end, of the middle, start and end of the top colour.
// sky.disc: cosines: the glow's start and end, the sun's edge, a pale ring around it (2 = none).  side: how much the horizon glows under the sun.
// hills: distance, how many, width, height from-to, body, rim, shade, trees, tree style (mix), outline (dome)
// cloud: the lit side, the shade
export const LOOK = {
  meadow: {
    fog: [0xc9eed6, 190, 640], sunAt: [45, 90, 30],
    sky: { top: 0x2f8fef, mid: 0x8fd8ff, bot: 0xfff1d6, sun: [Math.PI * 1.5 + 0.62, 0.36], stops: [0.05, 0.21, 0.17, 0.60], disc: [0.955, 0.9985, 0.9966, 2], ray: [1, 0.97, 0.85], glow: [1, 0.95, 0.76], core: [1, 0.985, 0.90], side: 0 },
    hills: [[650, 13, 215, 62, 104, 0xa9dceb, 0xc4eaf2, 0x97cfe3, 0], [570, 16, 160, 36, 64, 0x8adba0, 0xaeeab4, 0x74c98f, 2], [490, 21, 112, 15, 33, 0x6ccb5f, 0x97e07c, 0x55b653, 4]]
  },
  snow: {
    fog: [0xd6e8fa, 150, 600], sunAt: [45, 80, 40], lit: [0.93, 0.955, 0.985], dim: [0.47, 0.60, 0.86], cel: [0.60, 0.70, 0.92, 0.55, 0.56, 0.80],
    sky: { top: 0x4f9fe8, mid: 0xa8dbfb, bot: 0xffeef2, sun: [Math.PI * 1.5 + 0.62, 0.34], stops: [0.04, 0.20, 0.17, 0.62], disc: [0.95, 0.9985, 0.9972, 0.9925], ray: [1, 1, 1], glow: [1, 0.98, 0.95], core: [1, 1, 1], side: 0 },
    hills: [[650, 11, 170, 80, 128, 0x9dbfe6, 0xffffff, 0x86a9d8, 0, 'pine', 'peak'], [570, 14, 175, 34, 60, 0xcfe1f6, 0xffffff, 0xb4cdec, 6, 'pine'], [490, 18, 128, 14, 30, 0xeaf3fd, 0xffffff, 0xcfe0f4, 8, 'pine']],
    cloud: [0xffffff, 0xbfd3f2]
  },
  sunset: {
    fog: [0xffbf9e, 140, 620], sunAt: [80, 72, 26], lit: [1.0, 0.89, 0.80], dim: [0.52, 0.36, 0.52], cel: [0.70, 0.50, 0.66, 0.74, 0.44, 0.56],
    sky: { top: 0x6a4cc4, mid: 0xff86ab, bot: 0xffd488, sun: [1.22, 0.20], stops: [0.03, 0.27, 0.20, 0.66], disc: [0.80, 0.985, 0.9883, 0.9720], ray: [1, 0.72, 0.38], glow: [1, 0.70, 0.26], core: [1, 0.90, 0.48], side: 0.6 },
    hills: [[650, 12, 200, 60, 112, 0xa06fd0, 0xd79be6, 0x8a5cc0, 0], [570, 15, 165, 34, 62, 0xe0709f, 0xffa6b4, 0xc95a93, 3, 'palm'], [490, 20, 116, 14, 32, 0xf78f7c, 0xffc490, 0xe5706f, 4, 'bloom']],
    cloud: [0xffe3b0, 0xd47ac0]
  }
};
