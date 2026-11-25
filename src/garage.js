// Garage: kart and driver customisation. Items open with the child's LEARNING stars (the 1-3 stars of every
// finished level): each item has a threshold, nothing is spent and nothing can be lost. Road stars picked up while
// driving are only fun, so replaying an easy level to grab them opens nothing. Never real money or ads.
// Items that cost 0 are always open. The co-pilot is any animal friend met. The thresholds are spread over about
// 400 stars so that there is a next prize for a long time (before, everything was bought after about 12 levels).
export const KART_COLORS = ['#ff4d6d', '#3da5ff', '#ffd23f', '#4cd964', '#c77dff', '#20c997', '#ff922b', '#343a40', '#ff70a6', '#00b4d8', '#f8f9fa', '#d4a017'];
export const GARAGE = {
  body: [
    { id: 'classic', icon: '🚗', cost: 0 }, { id: 'racer', icon: '🏎️', cost: 10 },
    { id: 'jeep', icon: '🚙', cost: 45 }, { id: 'rocket', icon: '🚀', cost: 150 }
  ],
  color: KART_COLORS.map((c, i) => ({ id: i, color: c, cost: [0, 0, 0, 0, 0, 5, 25, 60, 100, 180, 260, 340][i] })),
  hat: [
    { id: 'helmet', icon: '⛑️', cost: 0 }, { id: 'cap', icon: '🧢', cost: 15 }, { id: 'safari', icon: '🤠', cost: 35 },
    { id: 'bunny', icon: '🐰', cost: 80 }, { id: 'crown', icon: '👑', cost: 220 }
  ],
  // a trail of sparks behind the kart while it drives
  trail: [
    { id: 'none', icon: '🚫', cost: 0 }, { id: 'spark', icon: '✨', cost: 120, cols: [0xffffff, 0xfff3bf, 0xffd60a] },
    { id: 'rainbow', icon: '🌈', cost: 200, cols: [0xff4d6d, 0xff922b, 0xffd23f, 0x4cd964, 0x3da5ff, 0xc77dff] },
    { id: 'fire', icon: '🔥', cost: 300, cols: [0xff5400, 0xff9e00, 0xffd60a] }, { id: 'gold', icon: '🌟', cost: 400, cols: [0xffd60a, 0xffb703, 0xfff3bf] }
  ],
  skin: ['#ffd6a5', '#f1c27d', '#c68642', '#8d5524'].map((c, i) => ({ id: i, color: c, cost: 0 }))
};
export const GARAGE_TABS = ['body', 'color', 'hat', 'trail', 'skin', 'pilot'];
export const TAB_ICON = { body: '🚗', color: '🎨', hat: '🧢', trail: '✨', skin: '🧒', pilot: '🐾' };
// driver: 'boy' | 'girl' | an animal id (any animal of the game, free); skin tone only for boy and girl
export const DRIVERS = ['boy', 'girl'];
export const DEFAULT_LOOK = () => ({ body: 'classic', hat: 'helmet', skin: 0, pilot: '', driver: 'boy', trail: 'none' });

// the kinds with thresholds. `owned` keeps what an older save had bought with stars: that stays open for good
export const BUY_KINDS = ['body', 'color', 'hat', 'trail'];
export const isOwned = (owned, kind, it, stars = 0) => !it.cost || stars >= it.cost || !!(owned && owned[kind] && owned[kind].includes(it.id));
// items the learning stars of this level opened: announced after the level
export function newlyOpened(before, after, owned) {
  const out = [];
  for (const k of BUY_KINDS) for (const it of GARAGE[k]) if (it.cost > before && it.cost <= after && !isOwned(owned, k, it)) out.push(it);
  return out;
}
// the next threshold above the child's stars (0: everything is open)
export function nextGift(stars, owned) {
  let best = 0;
  for (const k of BUY_KINDS) for (const it of GARAGE[k]) if (!isOwned(owned, k, it, stars) && (!best || it.cost < best)) best = it.cost;
  return best;
}
