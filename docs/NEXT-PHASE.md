# Next phase: ideas from Nawa Kids (evaluated 17 Nov 2026)

Source: the Nawa Kids web shop (shop.nawa-kids.com), checked on 17 Nov 2026. It sells 9 separate web games for ages 3–7, at about 5.75 each as one-time purchases, each licensed to a single device. Three agents evaluated the ideas against this codebase. No code has been changed yet.

## Ranked ideas

| # | Idea (Nawa game) | What the child learns | Value | Ease | Dev days |
|---|---|---|---|---|---|
| 1 | ✅ **Mailbox: first letter** (أول حرف, built 19 Nov 2026): drag a parcel showing an animal to the mailbox with its first letter | Hearing the first sound of a word, before reading | 4 | 5 | 3–4 |
| 2 | **Parent practice list**: the parent picks the letters or numbers to practise, with a "weakest 5" button that reads the miss counts already saved | Focused review | 4 | 3 | 3–4 |
| 3 | **Penguin line** (ترتيب البطاريق): put shuffled penguins in number order within a chosen range | Number order | 4 | 4 | 4–5 |
| 4 | **Bus station** (محطة الباصات): board the zoo animals, count them, then pick the bus number | Linking a count to the written number (number levels test nothing today) | 5 | 3 | 6–8 |
| 5 | **Write the letters** (اكتب الحروف): trace a letter with a finger; the game checks the body and the dots | Writing the letters and placing the dots | 5 | 3 | 6–8 + voice |
| 6 | **Madd with the microphone** (سباق المد): say «بَ» short, then «بَا» long; a camel's bridge stretches while the child holds the sound | Short and long vowels (the game only measures length) | 4 | 2 | 2-day test, then 8–12 |
| 7 | Numbers 11–20 (in the ordering games only) | Larger numbers | 3 | 3 | 2–3 + 40 clips |
| 8 | Child's name shown on screen (no spoken name) | Personal touch | 2 | 4 | 1–1.5 |
| 9 | Word factory (مصنع الكلمات): blending بَ ← بَا ← بَاب | Mostly overlaps word mode and harakat mode | 3 | 2 | 5 + risky voice work |
| 10 | Train/tower 1–20 | Same skill as idea 3 | 3 | 2 | 6–8 (later, as a look for idea 3) |
| new | ✅ addition built 19 Nov · **Math operations (owner's direction, 19 Nov):** addition first (apples: 2 + 1 = ?), later subtraction | Adding and taking away small numbers | 5 | 3 | to estimate; builds on the counting and bus station work |
| new | ✅ **Vowel games (owner, 20 Nov 2026: all three ideas per language)**: English short vowels — Vowel houses (jam → cat), Fix the word (N _ T, a wrong vowel that makes a real word turns the picture: nut → net), Singing vowels (find A E I O U); Arabic madd — الدودة المطاطة (hear «بُو» or «بُ», the caterpillar is as long as its sound), قطار المد (hook ا / و / ي or no wagon), سلال المد (sort real words by their madd letter). Code: `src/vowels.js` (levels), `src/vgames.js` (one board). Long syllables: approved short clips with the vowel stretched (`tools/voice-qa/madd_stretch.py`); new English words and lines: `tools/voice-qa/vowel_en.py` | Short and long vowels | 5 | 3 | built |

## Rules every new mode follows
- **No racing.** Each mode is a calm 2D board over the paused 3D zoo, built from the DOM or a canvas. The pictures come from the existing `thumb(id)` renders of the animals and objects.
- **Tap, then tap:** tap a tile, then the slot. Dragging is a bonus. This suits 3-year-olds.
- **One Arabic voice and one English voice.** Every new Arabic clip is checked by speech recognition and stays behind a flag until the owner has listened to it.
- **Stars feed the garage:** each new mode adds its own save arrays in `src/store.js` and adds them to `learnStarsOf`.
- **Free and paid:** the first 3–5 levels of each mode are free and the rest unlock with `full_game`. Update `Purchase.isFree`, otherwise a new mode is free automatically.

## Prerequisites (before adding modes)
1. ✅ **Move the voice clips out of `index.html`** (done 19 Nov 2026). `build.js` now copies the clips to `www/voice/` and the game loads them by file name. `index.html` went from 9 MB to 0.9 MB, and all 617 clips load. New modes can add audio again.
2. ✅ **Make room for the modes** (done 19 Nov 2026): home screen with world cards and mode chips, see `docs/MENU-DESIGN.md`. Original note: The map already has 7 tabs, so new modes cannot be more tabs. Options:
   - a **zoo hub**: the kart drives to stations (Race, Mailbox, Numbers world, Garage), which keeps the kart and zoo identity;
   - a **Numbers world** tab with chips (🍎 apples, 🐧 penguins, 🚌 bus), like the word-pack chips.

   Estimate: 3–5 days.
3. **Merge each animal into one mesh** before the bus shows up to 10 animals at once (about 40 draw calls per animal today).

## Pricing
- Keep the single `full_game` purchase. The paywall already promises «وكل ما يُضاف لاحقاً» (everything added later), so separate purchases would break that promise to current buyers.
- After the new modes ship, consider raising the price to $2.99–3.99. Existing owners keep what they bought.
- The message against Nawa: one purchase covers everything, on all your devices.

## Microphone (idea 6): store and privacy notes
- **No speech-to-text.** The app only measures loudness and length on the device with Web Audio.
- **"Data Not Collected" stays true,** because the audio never leaves the device.
- **Changes the microphone needs:**
  - a new microphone paragraph in the privacy policy (EN and AR);
  - `NSMicrophoneUsageDescription` on iOS;
  - `RECORD_AUDIO` on Android;
  - a parent-gated "Speaking game" switch.
- **Ship only if** a 2-day test on a real iPhone and a cheap Android phone, with children, sorts short from long at least 85% of the time.

## Suggested order
1. **Prerequisites:** clips out of `index.html`, and the mode picker or hub.
2. **Mailbox (first letter, ✅ built) and the parent practice list.** These need almost no new audio. Add the name on screen as a small extra.
3. **Numbers world:** penguin line first (it builds the tile module), then the bus station, then addition and the other operations, then the 11–20 voice set. The social posts already say operations are coming.
4. **Write the letters.**
5. **Madd with the microphone,** only if the test passes. Ship it with the price change and the privacy update.
6. **Later or never:** word factory (blends would need human recordings) and train/tower.

## Mailbox mode as built (19 Nov 2026)
- One level per letter: 28 Arabic, 25 English (X is skipped because its animal, the ox, starts with O). Levels 1–5 in each language are free.
- Each level: 3 mailboxes (the level's letter plus 2 from the easy-first distractor ladder) and 3–4 parcels with pictures of letter animals and word-mode words. The first parcel is always the level's letter.
- The child hears the word, taps the right box, and hears the first-sound chain («بَ، بَ، بَطَّة» / "B is for bear."). A wrong box says «هَذَا حَرْفُ …» / "That is the letter …" and repeats the word; after 2 wrong picks the right box pulses.
- No new recordings: every spoken line is an existing clip, and the playtest checks this. The instruction is on screen only, for parents. A spoken instruction can come with the next voice batch.
- Code: `src/mailbox.js` (levels), the board in `src/main.js` (`startMail`, `mailTap`), progress in `Store.data.mailbox` / `enMailbox`.

## Addition mode as built (19 Nov 2026)
- In the Numbers world as the ➕ chip. 10 levels per language (adding 1, adding 2, then sums up to 5, 6, 7, 8, 9 and 10, and a last level with adding zero). 5 sums per level. Levels 1–5 are free.
- Two groups of apples with their digits, «٢ + ١ = ؟», and three answers (the sum and two near misses).
- Voice, from recorded number clips only: the two numbers, a wrong pick names the picked number, and a right answer counts every apple aloud («وَاحِد، اثْنَان، ثَلَاثَة»). After 2 wrong picks the right answer pulses.
- No recorded «زائد / يساوي» ("plus / equals") exists, so the signs are only shown. If the owner wants them spoken, record them in the next voice batch with the one chosen voice.
- Code: `src/addition.js` (levels and sums), the board in `src/main.js` (`startAdd`, `addTap`), progress in `Store.data.add` / `enAdd`. The mailbox and addition share the end card (`boardEnd`).
- ✅ Subtraction (➖, built 19 Nov 2026) uses the same board: «٥ − ٢ = ؟». The apples taken away are crossed out in the second group. On a right answer they fade from the first group and the voice counts the apples that are left («صِفْر» when none are left). 10 levels per language (taking 1, taking 2, then up to 5..10, and a last level with taking nothing or everything), levels 1–5 free. Progress in `Store.data.sub` / `enSub`; the levels are in `src/addition.js` (`SUB_LEVELS`).

## Owner feedback round (19 Nov 2026)
- Home cards: smaller pictures (animals, letters, kart).
- The board games (mailbox, addition, subtraction) start with a guided first round the first time: a big 👆 hand taps what to do (the parcel, then the right box; the apples, then the right answer) and the help line turns yellow. Wrong taps in the guided round cost nothing. The ? button replays the guide. Seen guides are stored in `Store.data.seen` (`guide:mailbox`, `guide:add`, `guide:sub`).
- The board games have their own drawn backgrounds (`src/boardbg.js`: a street for the mailbox, an orchard for the math), and no 3D is drawn behind them.
- Spoken math questions (owner's choice after listening, 19 Nov 2026): Arabic says the whole question as ONE natural sentence, «اثْنَان، زَائِدْ، وَاحِد، يُسَاوِي؟»: 118 clips `assets/voice/math-ar-<op>-<a>-<b>.mp3`, one per question the levels can ask, made and Whisper-checked by `tools/voice-qa/math_questions.py` (report: `tools/voice-qa/math-questions.json`, 118/118). English says "three · plus · one · equals" from single Jenny clips. The English number clips lost their 1.3 s of trailing silence (they made English counting slow too). Whisper keeps writing «يسوي» for «يُسَاوِي» inside sentences; the owner judged by ear.

## Owner feedback round 2 (19 Nov 2026)
- Home cards are a fixed card size (about 0.64 wide to 1 tall, at most 58% of the screen height), centred over the zoo.
- One language switch: the title's EN/ع button and the hub's أ ب ت | ABC switch both change the menus, the instructions and the letters, words and numbers taught (`setLang`). Arabic menus with the English track is no longer possible; the separate track setting caused confusion.
- Math roads show the level number (١ ٢ ٣ / 1 2 3) instead of a sample sum, because each level asks different sums.
- A right math answer is celebrated for about 2 seconds before the next question: the answer box bounces, a praise word pops up with a star burst, and a recorded praise line plays.
