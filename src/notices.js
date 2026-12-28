// Two short cards for the parents, on the title screen or the hub only (never during a level):
//  - «a new version is out»: at most once a day; the button on the title screen stays until the app is updated.
//  - «rate the game»: once the child has really played, again after two weeks, three times in all.
// Both lead to the store, so both pass the parent gate (Apple Kids category, Google Families policy).
import { AppUpdate } from '@capawesome/capacitor-app-update';
import { isNative, platform } from './platform.js';
import { Store } from './store.js';

const APPLE_ID = '6834414902';
const HOUR = 3600e3, DAY = 24 * HOUR;
const CHECK_EVERY = 6 * HOUR, UPDATE_EVERY = DAY;
const RATE_AFTER = 2 * DAY, RATE_STARS = 15, RATE_EVERY = 14 * DAY, RATE_MAX = 3;
const AVAILABLE = 2, IN_PROGRESS = 3;                     // UpdateAvailability in the plugin

export const Notices = {
  api: AppUpdate, native: isNative, ios: platform === 'ios', now: () => Date.now(), // replaced in the tests
  update: null,                                           // the newer version in the store ('1.4', or a build number on Android)
  checkedAt: 0,
  // Asks the store itself (Google Play on the phone, Apple's public app page). No network: no notice.
  async check() {
    if (!this.native || (this.checkedAt && this.now() - this.checkedAt < CHECK_EVERY)) return;
    this.checkedAt = this.now();
    try {
      const i = await this.api.getAppUpdateInfo();
      const on = i.updateAvailability === AVAILABLE || i.updateAvailability === IN_PROGRESS;
      this.update = on ? String(i.availableVersionName || i.availableVersionCode || 'new') : null;
      this.immediate = !!i.immediateUpdateAllowed;
    } catch (e) { this.checkedAt = 0; console.warn('update check', e); }
  },
  // which card is due now: 'update' | 'rate' | null
  due() {
    if (!this.native) return null;
    const n = Store.data.notice, t = this.now();
    if (!n.first) { n.first = t; Store.save(); }
    if (this.update) return n.upd !== this.update || t - n.updAt >= UPDATE_EVERY ? 'update' : null;
    if (n.rated || n.rateN >= RATE_MAX || t - n.first < RATE_AFTER || Store.learnStars() < RATE_STARS) return null;
    return t - n.rateAt >= RATE_EVERY ? 'rate' : null;
  },
  shown(kind) {
    const n = Store.data.notice;
    if (kind === 'update') { n.upd = this.update; n.updAt = this.now(); } else { n.rateN++; n.rateAt = this.now(); }
    Store.save();
  },
  // Android updates inside the app when Google Play allows it; otherwise the store page opens
  async openUpdate() {
    try {
      if (!this.ios && this.immediate) {
        const { code } = await this.api.performImmediateUpdate();
        if (code === 0 || code === 1) { this.checkedAt = 0; return; } // done, or the parent said no
      }
    } catch (e) { console.warn('update', e); }
    try { await this.api.openAppStore({ appId: APPLE_ID }); } catch (e) { console.warn('store', e); }
  },
  // The store's own page, not the system rating pop-up: that one has a quota, and a button could then do nothing.
  async openRating() {
    Store.data.notice.rated = true; Store.save();
    // iOS: the plugin builds apps.apple.com/app/id<appId>, so this opens Apple's «write a review» sheet
    try { await this.api.openAppStore({ appId: APPLE_ID + '?action=write-review' }); } catch (e) { console.warn('store', e); }
  }
};
