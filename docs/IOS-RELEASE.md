# iOS release: complete step-by-step guide (for someone new to Apple)

Written for LearningKart, checked against Apple's documentation in November 2026. Menu names inside Apple's tools change now and then; if a label differs slightly, look for the closest one.

**Fixed facts**
- App ID (bundle ID): `com.satoof.learningkart` (permanent, cannot change after the first upload)
- In-app product: `full_game`, non-consumable, about US $1.99
- Store texts, keywords and privacy answers: [STORE-LISTING.md](STORE-LISTING.md)
- Screenshots: `store/apple-upload/` (English and Arabic; iPhone 6.9" and iPad 13", 10 each)

## Where your account stands (checked in the browser on 15 Nov 2026)

Team ID `Z49X78KZK6`, app record `LearningKart: ABC & أ ب ت` (Apple ID 6834414902), App ID `com.satoof.learningkart` with In-App Purchase on, two development certificates, two registered iPhones. So the Mac and Xcode signing part has already started working.

**Done (by you earlier, or fixed on 15 Nov)**
- Free Apps agreement is active.
- App record, categories (Education + Games › Racing), age rating **4+**.
- Subtitle «Race to learn letters & words», privacy policy URL.
- App price **Free**, available in all 175 countries.
- In-app purchase **`full_game`** (Non-Consumable, $1.99 in all countries, English «Full game» and Arabic «اللعبة الكاملة», review note). The first draft you made had product ID `LearningKart`. A product ID cannot be changed and the game asks for `full_game`, so a new one was created.

**Still open (these are legal declarations, bank details and uploads, so they are yours)**
1. **Delete the old draft purchase** whose Product ID is `LearningKart` (App → In-App Purchases → open it → *Delete This In-App Purchase*). It was never submitted.
2. **Business → Agreements:** *Paid Apps Agreement* is **New** (not signed). First click **Edit Legal Entity** if it says so, then sign it, then add **Banking** and **Tax**. Also answer the **EU trader status** (Digital Services Act) banner.
3. **App Information → Content Rights → Set Up:** choose *No, it does not contain third-party content*, Done, Save.
4. **App Privacy → Get Started:** *Data Not Collected*, then **Publish**.
5. **Made for Kids:** App Information → *Age Ratings → Edit*, choose **Made for Kids**, age band 5 and under. Locked after approval.
6. **In-app purchase `full_game` → Review Information → Screenshot:** upload one screenshot of the word-pack unlock screen (for example `store/apple-upload/en/iphone-6.9in/` image about word packs).
7. **Version 1.0 page:** screenshots, description, keywords, support URL, copyright, App Review contact and notes (section 2.6). Nothing is filled there yet.
8. **TestFlight → Test Information** and an internal group (section 4.1 and 4.2). No build has been uploaded yet (TestFlight shows *No Builds*).
9. **App Information → Digital Services Act:** *Set Up* (same trader answer as step 2).
10. In **Pricing and Availability** the app is also offered on Apple Silicon Macs and Apple Vision Pro by default. Untick both if you only want iPhone and iPad.

## 0. The big picture (read this first)

Apple has four things you will hear about. Here is what each is and whether you must do it by hand.

| Thing | What it is | Do you do it by hand? |
|---|---|---|
| **Apple Developer account** | The paid membership you already have. | Done. |
| **Certificate** | A digital signature that proves the app comes from you. You need an *Apple Development* one (to run on your own iPhone) and an *Apple Distribution* one (for TestFlight and the App Store). | **No.** Xcode creates both for you when "Automatically manage signing" is on. |
| **Provisioning profile** | A file that links the app ID, your certificate and (for development only) your devices. | **No.** Xcode creates and renews it. |
| **Device registration** | Adding an iPhone's unique ID to your account so you can install a *development* build on it from Xcode. | **Only if you want to run the app on your own iPhone straight from Xcode.** Not needed for TestFlight or the App Store. |

**Key point:** testers who install through **TestFlight** do **not** need their devices registered. They only need the free TestFlight app and an invitation. You test the real build the same way.

**The path, in order**
1. Mac setup (Xcode, code).
2. Apple Developer / App Store Connect web setup (agreements, app record, in-app purchase).
3. Xcode: signing, archive, upload.
4. TestFlight: install on your own iPhone, test, optionally invite others.
5. Submit for App Review, release.

Allow a few hours of work, then 10 to 30 minutes of Apple processing after each upload, then usually 1 to 2 days of review.

## 1. One-time Mac setup

1. **Install Xcode** from the Mac App Store. Apple requires uploads built with **Xcode 26 or later** (iOS 26 SDK) since 28 April 2026, so install the newest one. It is a very large download (about 10 GB or more); keep 40 GB free.
2. Open Xcode once. Accept the licence and let it install the extra components. If it asks for the **iOS platform**, install it.
3. In Xcode: menu **Xcode → Settings → Accounts → +** and sign in with the Apple ID of your Developer account. Select it and check that your team shows with the role *Account Holder* or *Admin*.
4. Install Homebrew if you do not have it (paste the one-line installer from https://brew.sh into Terminal), then:
```bash
brew install node@22 git
brew link --overwrite node@22
```
5. Get the code and build the web part. In Terminal:
```bash
git clone https://github.com/Satoof91/LearningKart.git
cd LearningKart
npm ci
npm run build
npx cap sync ios
npx cap open ios
```
`npm ci` must come first, because the iOS project loads its plugins from the `node_modules` folder. `npx cap open ios` opens the project in Xcode. Every time the game code changes, repeat `git pull`, `npm run build` and `npx cap sync ios` before archiving.

## 2. Apple web setup (App Store Connect and developer.apple.com)

Do these in a browser, on any computer. Sign in with the Developer account Apple ID.

### 2.1 Agreements (needed for the paid word pack)
1. Go to [App Store Connect](https://appstoreconnect.apple.com) → **Business** (older name: Agreements, Tax, and Banking).
2. The **Account Holder** accepts the latest **Apple Developer Program License Agreement** (a banner usually shows).
3. Open **Paid Apps** agreement: **Set Up** or **Request** → accept it, then add **Banking** (the account where Apple pays you) and **Tax** forms. Until the status is **Active**, in-app purchases cannot load, even in tests.
4. If asked for **EU trader status** (Digital Services Act), answer it. If you sell as an individual or business to EU users you must state whether you are a trader. Without it the app is not shown in the EU.

### 2.2 Register the App ID (bundle ID)
1. Go to [developer.apple.com/account](https://developer.apple.com/account) → **Certificates, Identifiers & Profiles → Identifiers → +**.
2. Choose **App IDs → App**, continue.
3. Description `LearningKart`, Bundle ID **Explicit** `com.satoof.learningkart`.
4. In Capabilities tick **In-App Purchase** (it is usually already on). Continue → Register.
(If you skip this, Xcode's automatic signing will create it for you in step 3, which also works.)

### 2.3 Create the app record
1. App Store Connect → **Apps → + → New App**.
2. **Platforms:** iOS. **Name:** `LearningKart: ABC & أ ب ت` (30 characters; if taken, try `LearningKart: ABC أ ب ت` or `LearningKart Letters`). **Primary Language:** English (U.S.). **Bundle ID:** pick `LearningKart - com.satoof.learningkart` from the list (if missing, do 2.2 first). **SKU:** `learningkart`. **User Access:** Full Access. Click **Create**.
3. The app shows status **Prepare for Submission**.

### 2.4 Create the in-app purchase
1. Open the app → left sidebar **Monetization → In-App Purchases → +**.
2. Type **Non-Consumable**. **Reference Name** `Full game`. **Product ID** `full_game` (must match the code exactly). Create.
3. Fill in:
   - **Price:** choose about $1.99 (Apple shows the price in every country).
   - **Availability:** all countries.
   - **Localization:** add English (display name «Full game», description «Unlock every word pack») and Arabic (e.g. «اللعبة الكاملة» / «افتح كل حزم الكلمات»).
   - **Review information:** a screenshot of the word-pack unlock screen and a short note: «Tap a locked word on the map, then pass the parent gate.»
4. The status changes from *Missing Metadata* to **Ready to Submit**. The first in-app purchase is sent for review **together with the first app version** (step 5.2).

### 2.5 App Information, privacy, rating
1. **App Information:** primary category **Education**, secondary **Games → Racing**. **Privacy Policy URL:** `https://sites.google.com/view/learningkart`.
2. **App Privacy → Get Started:** answer **No, we do not collect data from this app**. Publish.
3. **Age Ratings → Set Up Age Ratings** (inside App Information): Apple updated these questions in 2026. First select any in-app controls that exist (we have a **parental gate**). Then answer every content question **None/No** (no violence, gambling, contests, web access, user-generated content, chat). In **Age Categories and Override** keep **Not Applicable**. The result should be **4+**.
4. In the same place choose **Made for Kids** (shown when the rating is 4+ or 9+) and select the age band **5 and under**. This puts the app in the Kids category. Apple then forbids ads and third-party analytics and wants a parental gate before purchases and links. LearningKart has the gate and no trackers. **This choice is locked after approval**, so be sure.

### 2.6 Version 1.0 page
Open the app → **iOS App → 1.0 Prepare for Submission** and fill in:
- **Screenshots:** upload from `store/apple-upload/en/iphone-6.9in` and `…/ipad-13in` (all 10 of each, in numeric order). For the Arabic page, add the **Arabic (Saudi Arabia or Arabic)** localization and upload from `ar/`. Apple scales these for smaller devices.
- **Promotional text, Description, Keywords, Support URL** (required; the privacy site is fine), **Marketing URL** (optional). Texts are in STORE-LISTING.md. Add the Arabic localization with Arabic texts.
- **Copyright:** `© 2026 Moustafa Bu Shajea`.
- **Version:** 1.0.
- **App Review Information** (scroll down): your name, phone, email. **Sign-in required:** off. **Notes:**
> No account or sign-in exists. Letters, numbers and the first five words are free. The paid word packs open with one non-consumable purchase (`full_game`). Purchases and settings are behind a parent gate: tap a locked word on the map, then tap the two numbers that are written out as words (for example «two» then «four»). The game plays offline and collects no data.
- **Content Rights:** answer *No, it does not contain third-party content*.
- **Version Release:** choose **Manually release** the first time.

## 3. Xcode: signing, archive, upload (this is where certificates and devices happen)

### 3.1 Sign in and set the team
1. In Xcode, in the left file list click the blue **App** project, then under **Targets** choose **App**.
2. Tab **Signing & Capabilities**. Tick **Automatically manage signing**.
3. **Team:** choose your developer team (your name, *Account Holder*). Bundle Identifier must read `com.satoof.learningkart`.
4. Xcode now creates the *Apple Development* certificate and a profile by itself. If a red message appears, see section 7.
5. Click **+ Capability** and double-click **In-App Purchase**.
6. Tab **General:** **Version** `1.0.0`, **Build** `1`. Every new upload must have a **higher Build number** than the previous one (2, 3, …); the version can stay the same until it is released.

### 3.2 (Optional) Run it on your own iPhone first: device registration
Skip this if you only want TestFlight. Do it if you want to see the app on a real iPhone within minutes.
1. Connect the iPhone to the Mac with a cable. Unlock it and tap **Trust This Computer**.
2. On the iPhone: **Settings → Privacy & Security → Developer Mode → on**, then restart when asked.
3. In Xcode, open the **Devices** panel (Window → Devices and Simulators, or *Device Hub* in the newest Xcode) and check the iPhone is listed.
4. In the top bar choose the iPhone as the destination, make sure automatic signing is on, click **Register Device** if the button shows, then press the **Run** (play) button. Xcode adds the iPhone to your account and your profile.
5. The first time, on the iPhone open **Settings → General → VPN & Device Management**, tap your developer name, **Trust**.
There is a yearly limit of registered devices per device family, so register only your own devices.

### 3.3 Archive and upload to Apple
1. Top bar destination: **Any iOS Device (arm64)**.
2. Menu **Product → Archive**. Wait 5 to 10 minutes. The **Organizer** window opens.
3. Select the archive → **Distribute App → App Store Connect → Distribute** (choose *Upload*, then *Automatically manage signing*). Xcode creates the *Apple Distribution* certificate and a distribution profile the first time. Click through, then **Upload**.
4. When it says *Upload Successful*, wait 10 to 30 minutes. You get an email when the build finishes processing, and it appears in App Store Connect under **TestFlight → iOS Builds**.
5. If the build shows **Missing Compliance**, click **Manage** and answer the encryption question: the app uses only standard encryption (it sets `ITSAppUsesNonExemptEncryption` to `false`, so Apple should not even ask).

### 3.4 Without a Mac: Xcode Cloud (from version 1.1)
Xcode Cloud (App Store Connect → the app → **Xcode Cloud**) builds on Apple's Macs every time `main` is pushed to GitHub. It has 25 free hours a month, and a build takes a few minutes.
- `ios/App/ci_scripts/ci_post_clone.sh` runs on the cloud Mac right after the clone. It installs Node, runs `npm ci` and `npm run build`, and runs `npx cap sync ios`, because `www/` and `node_modules/` are not in git.
- **Purchase lock:** the script always makes the store build. If `www/index.html` contains the test unlock (`window.LK_TEST_UNLOCK=true`), it stops with an error, so a build that opens everything can never reach TestFlight.
- **Swift packages:** Xcode Cloud only uses the pinned versions in `ios/App/App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved`. When `@capacitor/ios` is updated, update the `capacitor-swift-pm` pin there too: use the version from `ios/App/CapApp-SPM/Package.swift` and its commit (`git ls-remote https://github.com/ionic-team/capacitor-swift-pm.git refs/tags/<version>`).
- **Scheme:** the shared scheme `App` is in git (`xcshareddata/xcschemes/App.xcscheme`); Xcode Cloud only sees shared schemes.
- **Workflow** ("Default"): starts on every push to `main` and runs one action, **Archive – iOS** with the `App` scheme and Distribution Preparation **App Store Connect**. Each green build is uploaded and appears in **TestFlight → iOS Builds**. To have new builds sent to your phone automatically, create an internal tester group in TestFlight, then add the post-action **TestFlight Internal Testing** with that group. Xcode Cloud sets the build number; you set the version (`MARKETING_VERSION`) in the project.
- **Releasing an update:** in App Store Connect click **+** next to iOS App, enter the new version (for example 1.1), choose the Xcode Cloud build under **Build**, write *What's New*, then **Add for Review**.

## 4. TestFlight: test the real build

### 4.1 Provide the test information (once)
App Store Connect → your app → **TestFlight → Test Information**: a beta app description (e.g. «Letters, numbers and words for kids in Arabic and English»), what to test, a feedback email, and review contact details.

### 4.2 Test it yourself on your iPhone (internal testing, no review)
1. **TestFlight → Internal Testing → +** to create a group named `Team`, with **Enable automatic distribution** on.
2. Add yourself: the person must be a user of your App Store Connect account (**Users and Access**). The Account Holder is already one. Up to 100 internal testers.
3. Install the free **TestFlight** app from the App Store on your iPhone, signed in with the same Apple ID. The build appears there; tap **Install**.
4. Builds last **90 days**. Upload a higher Build number any time you change the game.

### 4.3 Test in-app purchases
1. App Store Connect → **Users and Access → Sandbox → Test Accounts → +**: create a fake Apple ID (an email you own, e.g. an alias).
2. On the iPhone: **Settings → Developer → Sandbox Apple Account** (or sign in with it when the purchase sheet asks).
3. In the app, buy the word pack. The sandbox purchase is free. Test **Restore purchase** too.
   (TestFlight itself also makes purchases free automatically.)

### 4.4 Invite other people (optional, external testing)
1. **TestFlight → External Testing → +** → create a group, **add the build**. The **first** build of a version goes through a short **Beta App Review** (usually under 48 hours).
2. Invite up to 10,000 people by email or a **public link**. They need no registered device. They install TestFlight and tap the link.

### 4.5 What to check
Letters in both languages, voice clips, a word-pack purchase, **Restore purchase**, the parent gate, airplane mode (offline), landscape on iPhone and iPad, no crash after ten minutes of play.

## 5. Submit for App Review

1. App Store Connect → app → **1.0 Prepare for Submission**. In the **Build** section click **+** and pick the processed build.
2. Scroll to **In-App Purchases and Subscriptions** and add `full_game` (required with the first version).
3. Check every section is complete (no red warnings): screenshots, description, keywords, support URL, privacy, age rating, App Review information, pricing and availability (set **Price: Free**, all countries, in the **Pricing and Availability** page).
4. Click **Add for Review** → **Submit for Review**. Status goes to *Waiting for Review*.
5. Review usually takes 1 to 2 days. If Apple rejects it, the reason is in the **Resolution Center** (App Review). Fix, increase the Build number, upload again, reply, and resubmit.
6. After **Approved** you press **Release This Version** (because you chose manual release).

## 6. Likely review questions
- **Parent gate** must appear before purchases, restore, settings and any link: it does.
- **Restore Purchases** button must exist: it does.
- **No ads or trackers** (Kids category): none.
- **Voice clips** are bundled; the text-to-speech engine is only a fallback.
- **Motion permission** text is set for tilt steering.

## 7. Common problems
| Message | Fix |
|---|---|
| *No account for team* | Xcode → Settings → Accounts: add your Apple ID again. |
| *Failed to register bundle identifier* | The ID is already taken, or the Developer agreement is unsigned. Accept the agreement in 2.1 and check the bundle ID. |
| *Signing requires a development team* | Choose the Team in 3.1. |
| *No profiles for 'com.satoof.learningkart' were found* | Tick Automatically manage signing, wait a minute, try again. |
| *Profile doesn't include the selected signing certificate* | Turn automatic signing on, then Product → Clean Build Folder and archive again. |
| *You have reached the maximum number of certificates* | developer.apple.com → Certificates → revoke an old, unused one, then retry. |
| Upload says SDK too old | Update Xcode to 26 or later. |
| Build does not appear in TestFlight | Wait up to 30 minutes and check the email for a processing error. |
| In-app purchase does not load | Paid Apps agreement not *Active* (2.1), or the product ID is not exactly `full_game`, or the IAP is not Ready to Submit. Sandbox changes can take up to an hour. |
| `Module not found` or missing plugins in Xcode | Run `npm ci` then `npx cap sync ios` and reopen. |
