# LearningKart — حديقة الحروف والأرقام

A kart game that teaches **Arabic letters (أ–ي) and numbers (٠–١٠)** and **English letters (A–Z) and numbers (0–10)** to children aged 3–6, set in a zoo.
Built with Three.js and packaged for **Android** and **iOS** with [Capacitor 8](https://capacitorjs.com). Landscape, full screen, works offline.

| | |
|---|---|
| App name | LearningKart |
| App ID (bundle ID) | `com.satoof.learningkart` |
| Content | `src/data.js`: 28 Arabic letters and 26 English letters, each with an animal and a word; numbers 0–10 in both languages (`TRACKS`) |
| Game | `src/main.js` (flow, levels, map, celebration), `src/world.js` (zoo, road, habitats, kart), `src/animals.js` (28 animals) |
| Voice / sound | `src/voice.js` (Arabic text-to-speech), `src/audio.js` (synthesized effects + music) |
| UI | `template.html` (Arabic, right-to-left) |

## How the game plays

1. **Zoo map**: a winding path of letters (or numbers). Finished letters show their animal and 1–3 stars. The next letter has the kart on it; later ones are locked.
2. **Level intro**: the letter appears big and is spoken: «أَلِف ... هَيَّا نَجْمَعُ حَرْفَ أَلِف».
3. **Drive**: the kart drives itself (no gas or brake). The child only steers left or right. Letter bubbles come in pairs: the right letter on one side, another letter on the other. Collect the right letter **5 times**.
   - A correct pick says the letter's **name** («بَاء»), praise on every other one, then asks for the next letter; the sound with its word («بَ، بَ، بَطَّة») is heard in the intro and on a chip tap.
   - A wrong pick shows a big red ✕ (in every mode), names that letter and asks again: «هَذَا حَرْفُ تَاء… أَيْنَ حَرْفُ بَاء؟».
   - The first pairs use a clearly different shape; dotted look-alikes come once the child is doing well.
   - After 2 pickups the chip shows «؟» and the child finds the letter by ear (recall).
   - Help only comes after mistakes: a glow, then (after 3 misses) the letter straight ahead.
   - Stars count wrong picks *and* misses.

   See [docs/TEAM-REVIEW.md](docs/TEAM-REVIEW.md) for the reasoning and the backlog.
4. **Gate**: a rainbow gate with the letter and word appears; drive through it.
5. **Meet the animal**: the animal's habitat appears. The card shows the letter, the word with the first letter highlighted (أسد), and stars. The letter and word are spoken, the animal jumps, and tapping the animal says it again. The animal then lives in your zoo and appears in the enclosures along the road in later levels.
6. **Numbers**: collect *n* apples (each one is counted aloud), then exactly *n* apples appear one by one on a table, each with its number (counted right to left). Zero shows an empty basket: «صفر يعني لا شيء».

### Word mode (map tabs **كلمات** and **Words**)
Hear the word, collect its letters in order, then the first letter and the word: «دَال، دُبّ» / "F, O, X. Fox!". The word fills in at the top (Arabic stays joined). A word opens once all its letters are learned. Words: دب أسد قرد صقر جمل نمر نسر فيل · HEN DOG PIG CAT FOX OX YAK.

### The number train (Numbers world, «قطار الأرقام»)
What a number *is*: three is always a train of three wagons. Step 1 «See it» (levels 1–4) asks which parked train has three; step 2 «How many?» (levels 5–8) lets the child hook wagons onto the kart and decide when to stop, and then an animal looks for each wagon. The number is named first, then counted, and the numeral comes last. Levels in `src/ntraindata.js`, scene in `src/ntrain.js`, spoken lines in `src/mathvoice.js`; the six planned steps and the reasons behind them are in `docs/NUMBER-TRAIN.md`.

### Why an answer is wrong (every game)
A wrong answer is never only a cross. The voice and the sign say what the child's answer means, the picture shows the difference, and the child tries again: «هذا أقل. ما زال هناك تفاح لم نعدّه» while the forgotten apples light up. The lines, the choice of the line that fits the mistake and the clue for each letter are in `src/why.js`; while driving, a card shows what was picked beside what is wanted. The second mistake in a round is counted aloud together.

### Addition, subtraction, multiplication and division
The first levels start with the hands: tap the apples together, take them away, count basket by basket, share them out; the numbers to choose from come afterwards. ×5 counts hands (five fingers each) and ×10 counts tens. Division («القسمة», `src/divide.js`) has the first five of its fifteen planned levels: share fairly, fill bags, plant rows.

### Build the bridge (Numbers world, «ابنِ الجسر»)
The road is broken over a river: the child taps how many planks are missing, they fly into the gaps, and the kart drives over them to a waiting animal. A wrong answer shows itself: too few planks and the kart stops at the hole, too many and the rest falls into the water. One picture for counting, +, −, × and ÷ in 20 levels (`src/bridgedata.js`, scene in `src/bridge.js`); the first level of each operation is always open. Every question has a recorded line (`src/mathvoice.js`).

### Garage (🛠️ on the title screen and the map)
Kart body, colour, hat, the **character** at the wheel (a boy or a girl with a skin tone, or any animal of the game, all free) and an **animal co-pilot** (any animal friend the child has met). Items are bought with the **stars collected on the road**: the same count the map header, the race and the garage show. Buying spends the stars and the item stays owned (no real money, no ads); free items are always owned. A level whose stars reach a new item shows "🎁 Enough stars for a garage prize!". Items and prices are in `src/garage.js`.

See [docs/ROADMAP.md](docs/ROADMAP.md) for the team's evaluation and the next modes.

### Interface language (AR / EN)
The round **EN / ع** button on the title screen and the map switches the whole interface: menus, pause, parent settings, parent gate, on-screen instructions and the zoo banner. The layout also flips between right-to-left and left-to-right. It is separate from what the child learns: an English-speaking family can study the Arabic letters with an English interface, and the other way round. On first launch the interface follows the device language. Strings are in `src/i18n.js`.

### English track (map tabs **ABC** and **123**)
The same game in English, with its own saved progress. Capital letters are in the bubbles and «Aa» on the card. Lines are spoken by a US English neural voice: «Let's find the letter B!», «B is for bear.», «Where is the letter B?», «That is the letter D.». English numbers use the digits 1 2 3 and count left to right, and the card also shows the Arabic digit (٣).

A Alligator · B Bear · C Camel · D Duck · E Elephant · F Fox · G Giraffe · H Horse · I Iguana · J Jaguar · K Kangaroo · L Lion · M Monkey · N Newt · O Owl · P Peacock · Q Quail · R Rhino · S Sheep · T Tiger · U Unicorn · V Vulture · W Wolf · X Ox (the x is highlighted) · Y Yak · Z Zebra.

Letters and animals: أ أسد · ب بطة · ت تمساح · ث ثعلب · ج جمل · ح حصان · خ خروف · د دب · ذ ذئب · ر رنة · ز زرافة · س سلحفاة · ش شمبانزي · ص صقر · ض ضفدع · ط طاووس · ظ ظبي · ع عصفور · غ غزال · ف فيل · ق قرد · ك كنغر · ل لاما · م ماعز · ن نمر · ه هدهد · و وحيد القرن · ي يمامة.
Wrong-letter choices come from letters already learned plus look-alikes (ب/ت/ث, ج/ح/خ, د/ذ, ر/ز, س/ش ...).

### Parent settings
Hold the ⚙ button on the map for about one second. Options: sound effects, music, letter voice, vibration, glowing hint on the right letter, tilt steering (+ flip direction), car speed (slow/normal), unlock all levels, reset progress, and a voice test showing whether an Arabic voice is installed.

### Arabic voice
The game speaks in this order of preference:
1. **Recorded clips** in `assets/voice/<id>.mp3`. They are bundled into the app, so they work offline and sound the same on every device. This is the recommended setup for release.
2. **The device's Arabic text-to-speech**: the best Arabic voice found is chosen automatically, and parents can pick another one and set the speed in settings. If a device has **no** Arabic voice, the game stays silent rather than reading Arabic with an English voice.

**Making the voice pack**
- `npm run voice` writes `assets/voice/lines.csv`: all 384 lines (Arabic and English) (letter names, words, intros, "this is letter …", numbers, praise) with their file names.
- **Option A, neural voice (Azure Speech, licensed for apps):** `AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=uaenorth npm run voice` generates every clip. Defaults: `ar-SA-ZariyahNeural`, slightly slower for children. Change it with `AZURE_VOICE=ar-SA-HamedNeural`, `VOICE_RATE=-15%`.
- **Option B, a real voice:** record each line from `lines.csv` (e.g. with a phone) and save it as `assets/voice/<id>.mp3`. Missing clips fall back to text-to-speech, so you can record a few at a time.
- Then run `npm run build` (or `npm run sync`). Parent settings show how many recorded clips are in use.


### The shipped Arabic voice: Chatterbox (open model, MIT)

The Arabic clips in `assets/voice/` come from Resemble Chatterbox Multilingual (voice cloned from one verified sentence,
`tools/voice-qa/ref/amal-haraka-howto.mp3`). The models need a GPU-less cloud box, not a laptop; the recipe and the
engine comparison are in `tools/voice-qa/bench/cloud/REPORT.md`. Pipeline (all under `tools/voice-qa/`):

```
local_tts.py --engine chatterbox --ids all --out bench/cloud/chatterbox-all   # generate (cloud venv)
bench_judge.py bench/cloud/chatterbox-all                                     # Whisper ×3 + formants -> judge.json
cloud_cand.py chatterbox                                                      # -> cand/chatterbox/<id>.mp3 + report.json
listen.py --cand chatterbox                                                   # listen.html for the owner's ear
choose.py --from chatterbox                                                   # install into assets/voice, then npm run build
```

`assets/voice/VOICE.json` names the installed voice and lists the clips kept from the previous (Amal) set until they are
regenerated: `truncated` (Chatterbox burst under 0.25 s), `wrong` (wrong consonant or the letter name), `word` (word cut
short or misread; the owner hears Chatterbox words as too fast). Those Amal clips had ~1.2 s of trailing silence each and
were trimmed with ffmpeg `silenceremove`, so the voice chain after a pick fits the road before the next pair.
A second Chatterbox pass (`tools/voice-qa/retry_*.py`, several takes per id with a padded cut; see
`tools/voice-qa/bench/cloud/RETRY.md`) regenerated the 172 weak ids: every take the judge passed is installed (`retry` in
VOICE.json), a stopgap is replaced only when Whisper heard the target text itself, the rest stay on the Amal clip.

## What's in the mobile app

- **Landscape only, full screen** (Android immersive mode, iOS status bar hidden, notch-safe HUD).
- **Haptics** on collect, wrong letter, boost and the final celebration.
- **Tilt steering** (parent settings), re-centred when a level starts or resumes.
- **Pause on app switch / call / lock screen**, with Resume / Restart / Map.
- **Progress saved on the device** (stars per letter and number, total collected stars).
- **Automatic quality**: on a slow phone it lowers resolution, then turns off shadows.

## Prerequisites

- Node.js 22+
- **Android**: Android Studio (includes the SDK) and JDK 21
- **iOS**: a Mac with Xcode 16+ (Capacitor 8 uses Swift Package Manager, no CocoaPods needed)

## Quick start (on your computer)

```bash
npm install
npm run build          # bundles the game into www/index.html
npx cap sync           # copies www/ + plugins into android/ and ios/

npm run android        # build + sync + open Android Studio  -> press ▶ Run
npm run ios            # build + sync + open Xcode            -> pick a device/simulator, press ▶ Run
npm run android:apk    # command-line debug APK: android/app/build/outputs/apk/debug/app-debug.apk
```

Every time you change anything in `src/` or `template.html`, run `npm run sync` again.

### Try it in a browser first

```bash
npm run build && python3 -m http.server -d www 8080     # or just open www/index.html
```
Keyboard: ← → (or A / D) steer, Esc pauses.

## Cloud builds (GitHub Actions)

Push this folder to a GitHub repository and the workflows in `.github/workflows/` run automatically:

| Workflow | Does | Output |
|---|---|---|
| `android.yml` | Builds a **debug APK** on every push / PR | Artifact `LearningKart-debug-apk`; download, copy to the phone, install (allow "install unknown apps") |
| `ios.yml` | Compiles the iOS app for the simulator (unsigned) | Artifact `LearningKart-ios-simulator`; a build check only, it cannot be installed on a real iPhone |
| `android-release.yml` | Manual: signed **AAB + APK** for Google Play | Needs the 4 keystore secrets listed at the top of the file |

You can also run any workflow by hand from the repository's **Actions** tab ("Run workflow").

## Before you publish

The step-by-step beta guide (Google Play internal testing + TestFlight) is in [docs/BETA-RELEASE.md](docs/BETA-RELEASE.md). Store texts, categories, privacy answers and the in-app product are in [docs/STORE-LISTING.md](docs/STORE-LISTING.md), and the privacy policy page is [docs/privacy.html](docs/privacy.html).

- **App ID:** `com.satoof.learningkart` on both platforms. It is permanent once uploaded.
- **Full-game unlock:** a one-time non-consumable `full_game` (src/purchase.js, Capgo native-purchases). Letters and numbers are free in both languages, plus the first 5 animal words per language. Purchase and restore always go through the parent gate.
- **Build numbers:** Android reads `VERSION_CODE` / `VERSION_NAME`; CI passes the run number. iOS: raise *Build* in Xcode for every upload.
- **Store graphics:** run `npm run build && node tools/store-shots.js`. Screenshots for every required size, the Play icon and the feature graphic go to `store/` (gitignored).
- **Kids policies:** no ads, accounts, analytics or network calls, and no INTERNET permission of our own (Play Billing adds what it needs). The iOS privacy manifest is `ios/App/App/PrivacyInfo.xcprivacy`.

## Project layout

```
src/data.js            letters, animals, words, numbers, spoken lines (edit content here)
src/main.js            game flow: map, levels, pickups, gate, celebration, settings
src/world.js           zoo: road, fences, trees, habitats, kart, gate, confetti
src/animals.js         the 28 low-poly animals (built in code, no model files)
src/text.js            bundled Arabic font (Baloo Bhaijaan 2) + Arabic text drawing
src/voice.js           Arabic text-to-speech (native plugin / Web Speech)
src/audio.js           synthesized sound effects and music
src/store.js           saved progress and settings
src/platform.js        Capacitor layer (haptics, orientation lock, lifecycle) + tilt steering
template.html          HTML/CSS for menus + HUD (landscape + safe-area aware)
build.js               esbuild bundler -> www/index.html (single file)
capacitor.config.json  app name / id / webDir
android/  ios/         native projects (commit these)
assets/                icon + splash sources;  tools/make-assets.js renders them
test/                  headless Playwright checks (npm run build first)
```

Tuning: letters needed per level (`S.need` in `startLevel`), car speed (`baseSpeed()`), spacing of letter pairs (`spawnAhead`), road shape (`CP` in `src/world.js`). `npm test` runs a headless playthrough (needs Playwright) and saves screenshots to `test/shots/`.

## Notes / known limits

- The Android and iOS projects were generated and configured without compiling them (no Android SDK / Xcode in the authoring environment). The web game itself was tested in headless Chromium, including a landscape phone viewport. The first CI run is the real native build check, so please report any build error and it is usually a one-line fix.
- Tilt direction was verified with the W3C `deviceorientation` maths, not on a physical phone. Use the flip option in parent settings if it feels reversed.
- Speech quality depends on the phone's Arabic voice; test it from parent settings.
- iOS asks for motion permission the first time tilt steering is switched on.
