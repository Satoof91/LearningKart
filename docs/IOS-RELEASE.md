# iOS release: from a Mac to the App Store

App ID: **`com.satoof.learningkart`** (permanent). In-app product: **`full_game`**, non-consumable, about US $1.99.
Texts, categories and privacy answers are in [STORE-LISTING.md](STORE-LISTING.md). Android went first (see [BETA-RELEASE.md](BETA-RELEASE.md)).

Most of Apple's setup is on the web (App Store Connect) and does not need the Mac. The Mac is only needed to **build and upload** the app (part C).

## A. One-time Mac setup
1. Install **Xcode** from the Mac App Store. Apple requires a recent SDK for uploads, so use the newest Xcode (26 or later). Open it once, accept the licence and let it install the iOS platform.
2. In Xcode: **Settings → Accounts → +** and sign in with the Apple ID of the developer account.
3. Install Node 22 and git (Homebrew: `brew install node@22 git`).
4. Get the code and the web build:
```bash
git clone https://github.com/Satoof91/LearningKart.git
cd LearningKart
npm ci
npm run build
npx cap sync ios
npx cap open ios
```
`npm ci` must run first: the iOS project reads its plugins from `node_modules` through Swift Package Manager.

## B. Apple setup on the web (no Mac needed)
Sign in at [App Store Connect](https://appstoreconnect.apple.com).
1. **Business → Agreements:** accept the **Paid Apps** agreement and add bank and tax details. Without them the purchase never loads. Also answer **EU trader status** if asked.
2. **Identifiers:** at developer.apple.com → Certificates, Identifiers & Profiles → Identifiers → +, App IDs, App, Bundle ID **explicit** `com.satoof.learningkart`, tick **In-App Purchase**. (Xcode's automatic signing can also create it in step C2.)
3. **Apps → + → New App:** iOS, name `LearningKart: ABC & أ ب ت` (30 characters; if taken, try `LearningKart: ABC أ ب ت`), primary language English (U.S.), the bundle ID above, SKU `learningkart`.
4. **Monetization → In-App Purchases → +:** Non-Consumable, reference name `Full game`, product ID `full_game`, price about $1.99. Add display name and description in English («Full game», «Unlock every word pack») and Arabic. Add a review screenshot (the word-pack unlock screen) and review notes.
5. **App Information:** category **Education** (secondary **Games → Racing**). Privacy policy URL `https://sites.google.com/view/learningkart`.
6. **App Privacy:** **Data Not Collected**.
7. **Age rating:** answer the questionnaire (no violence, no unrestricted web access, no gambling). The result should be **4+**.
8. **Made for Kids:** choose the age band **5 and under** (or 6–8). In the Kids category Apple forbids ads and third-party analytics and wants a parental gate before purchases. LearningKart has the gate and no trackers.
9. **Version 1.0 page:** description, promotional text, keywords (from STORE-LISTING.md), **Support URL** (required; the privacy site is fine), copyright `© 2026 Moustafa Bu Shajea`, screenshots from `store/apple-upload/` (iPhone 6.9" and iPad 13"; the other sizes are scaled from these).
10. **App Review Information:** contact name, phone, email. **Notes** (important):
> No account or sign-in exists. Letters, numbers and the first five words are free. The paid word packs open with one non-consumable purchase (`full_game`). Purchases and settings are behind a parent gate: tap a locked word on the map, then tap the two numbers that are written out as words (for example «two» then «four»). The game plays offline and collects no data.

## C. Build and upload (needs the Mac)
1. In Xcode choose the **App** project → **App** target → **Signing & Capabilities**: tick **Automatically manage signing**, choose your **Team**. Click **+ Capability → In-App Purchase**.
2. **General:** Version `1.0.0`, Build `1`. Every upload needs a higher Build number than the last one.
3. At the top choose the destination **Any iOS Device (arm64)**. Then **Product → Archive** (about 5–10 minutes).
4. In the **Organizer** window select the archive → **Distribute App → App Store Connect → Distribute** (upload, automatic signing). Fix any signing message it shows, then upload.
5. In App Store Connect the build appears under **TestFlight** after 10–30 minutes of processing. Answer the export question (`ITSAppUsesNonExemptEncryption` is already `false`, so it should not ask).

## D. Test on a real iPhone with TestFlight
1. **TestFlight → Internal Testing → +:** add a group and your own Apple ID (it must be a user in **Users and Access**). Install the **TestFlight** app on the iPhone and accept the invitation.
2. For purchase tests create a **Sandbox tester**: App Store Connect → **Users and Access → Sandbox**. On the iPhone sign in with it when the purchase sheet asks. Purchases are free.
3. Check: letters in both languages, a word pack purchase, **Restore purchase**, the parent gate, airplane mode, landscape on iPhone and iPad.
4. External testers need a short Apple beta review. Internal testers do not.

## E. Submit for review
1. **Version 1.0 page → Build:** pick the processed build.
2. **In-App Purchases and Subscriptions** (same page): add `full_game`. The first in-app purchase must go in together with the version.
3. Check every section shows a green tick, then **Add for Review → Submit for Review**.
4. Choose how to release: manually after approval (recommended for the first time) or automatically.
5. Review usually takes 1–2 days. If Apple rejects it, the message appears in the **Resolution Center**; fix and upload a new build (Build `2`).

## Likely review questions
- **Parent gate** must appear before the paywall, restore and settings: it does.
- **Restore Purchases** button must exist: it does.
- **No outside links** for children without the gate: the app has none.
- **Voice clips** are bundled, the text-to-speech engine is only a fallback.
- **Motion permission** text is set for tilt steering.
