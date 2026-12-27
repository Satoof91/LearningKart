// One-time "full game" unlock (non-consumable in-app purchase on Google Play and the App Store).
// Free: all letters and numbers in both languages, multiplication practice (any table) + the first FREE_WORDS animal words per language
// + the first FREE_WORDS harakat letters (أ ب ت ث ج) + the first FREE_WORDS mailbox, listening race («من ينادي؟»), addition and subtraction levels per language, and of each vowel game (letter shapes too).
// The purchase is always reached through the parent gate (Families policy / Apple Kids category).
// The entitlement is cached in the save (Store.data.full) so the game works offline; on start the
// store is asked again on start, so a purchase made on another device (same account) unlocks here too.
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';
import { isNative } from './platform.js';
import { Store } from './store.js';

export const PRODUCT_ID = 'full_game';
export const FREE_WORDS = 5;
const FALLBACK_PRICE = '$1.99';

const isPaid = p => p.purchaseState === undefined || p.purchaseState === '1' || p.purchaseState === 'PURCHASED';

export const Purchase = {
  price: FALLBACK_PRICE, available: false, busy: false, onChange: null,
  isFull() { return !!Store.data.full; },
  // is this level part of the free game?
  isFree(kind, i) { return !['word', 'haraka', 'mailbox', 'call', 'add', 'sub', 'mul', 'div', 'bridge', 'ntrain', 'houses', 'swap', 'choir', 'madd', 'train', 'baskets', 'shapes'].includes(kind) || i < FREE_WORDS; },
  canPlay(kind, i) { return this.isFull() || this.isFree(kind, i); },
  _set(full) {
    const was = !!Store.data.full; Store.data.full = !!full; Store.save();
    if (was !== !!full && this.onChange) this.onChange(!!full);
  },
  async init() {
    if (!isNative) return;
    try {
      const { isBillingSupported } = await NativePurchases.isBillingSupported();
      this.available = !!isBillingSupported;
      if (!this.available) return;
      const { products } = await NativePurchases.getProducts({ productIdentifiers: [PRODUCT_ID], productType: PURCHASE_TYPE.INAPP });
      if (products && products[0] && products[0].priceString) this.price = products[0].priceString;
      await this.refresh();
    } catch (e) { console.warn('purchase init', e); }
  },
  // ask the store what this account owns (no network = keep the cached value)
  async refresh() {
    const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP });
    const mine = (purchases || []).filter(p => p.productIdentifier === PRODUCT_ID && isPaid(p));
    const owned = mine.length > 0;
    // a purchase that was pending and got accepted later (cash, a parent's approval): Google refunds it after
    // 3 days unless the app acknowledges it
    for (const p of mine) if (p.isAcknowledged === false && p.purchaseToken) { try { await NativePurchases.acknowledgePurchase({ purchaseToken: p.purchaseToken }); } catch (e) { console.warn('acknowledge', e); } }
    // only ever unlock here: an empty answer (signed out, store hiccup) must not lock a paid family out
    if (owned) this._set(true);
    return owned;
  },
  // returns 'ok' | 'pending' | 'cancel' | 'unavailable' | 'busy' | 'error'
  async buy() {
    if (!isNative || !this.available) return 'unavailable';
    if (this.busy) return 'busy';
    this.busy = true;
    try {
      const t = await NativePurchases.purchaseProduct({ productIdentifier: PRODUCT_ID, productType: PURCHASE_TYPE.INAPP, quantity: 1, isConsumable: false });
      if (t && isPaid(t)) { this._set(true); return 'ok'; }
      return 'pending'; // e.g. cash payment or a parent's approval: unlocked on a later start once it completes
    } catch (e) {
      const msg = String((e && (e.message || e.code)) || e).toLowerCase();
      return msg.includes('cancel') ? 'cancel' : 'error';
    } finally { this.busy = false; }
  },
  async restore() {
    if (!isNative || !this.available) return 'unavailable';
    if (this.busy) return 'busy';
    this.busy = true;
    try { await NativePurchases.restorePurchases(); return (await this.refresh()) ? 'ok' : 'none'; } catch (e) { return 'error'; } finally { this.busy = false; }
  }
};
