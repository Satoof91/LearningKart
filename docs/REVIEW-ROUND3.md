# Team review round 3 (25 Nov 2026)

The owner asked: "make this game the best educational kids game: review what we have done so far and propose enhancements or features to add." Six reviewers read the whole project and changed nothing:

1. A learning scientist
2. A kids' game designer
3. An Arabic teacher and voice reviewer
4. An engineer
5. A market strategist
6. A parents, privacy and accessibility reviewer

I checked the main bugs (marked ✔) in the code myself.

## What is already strong (several reviewers agreed)
- **Honest stars, no fail state.** Help comes only after a mistake, and a level the game had to steer for gives at most 2 stars.
- **Retrieval practice.** The «؟» chip makes the child find a letter from its sound alone. Look-alike letters (ب ت ث) come only later.
- **Multiplication done right.** It goes from picture to number to memory, teaches the tricks, and the wrong choices are diagnostic: one of them is g+s, which catches a child who adds instead of multiplying.
- **Mistakes that teach.** In vowel swap a wrong vowel changes the picture (nut → net). The mailbox trains first sounds.
- **Strong market position.** No other app found teaches Arabic and English, letters through multiplication, with one price, no subscription, no account, fully offline and "Data Not Collected". Lamsa and I Read Arabic are subscriptions, and their reviews complain about exactly that.
- **Every spoken line has its own clip.** 1,115 lines, 1,115 mp3s, so the device voice is never used.

## A. Fix before or right after release (small, important)

| # | Problem | Evidence | Fix | Days |
|---|---|---|---|---|
| A1 | ✔ **"Reset progress" removes the paid unlock** until the next app start, and for good if the device is offline | `store.js:100` rebuilds the save from `DEFAULT()` | Keep `full`, like `kart` and `settings` | 0.1 |
| A2 | ✔ **Background music keeps running all session**, even when Music is off (a 60 ms timer making about 15 audio nodes a second) | `stopMusic` (`audio.js:74`) is never called | Stop it when leaving the road and when Music is off | 0.3 |
| A3 | ✔ **«اجمع ١ تفاحات» / "Collect 1 apples"** | `i18n.js:43,78` | ١ تفاحة واحدة, ٢ تفاحتين, ٣–١٠ تفاحات | 0.2 |
| A4 | **The store listing and privacy page describe an older app**: no addition, multiplication, mailbox or vowel games; the purchase is described as "word packs" | `STORE-LISTING.md:32,78`, `privacy.html:15` | Rewrite the subtitle, keywords (including the Arabic keyword field), screenshot captions and the purchase description. Apple can reject a listing that doesn't match the app (2.3.2) | 0.5 |
| A5 | **Weak parent gate.** It asks to tap numbers written as words, which a 6–8-year-old reading numbers can do, with unlimited tries. The paywall with its price also opens straight from a locked level, before the gate | `main.js:1472`, `238`, `986`, `1012` | An adult question (e.g. 7 + 5 or 2-digit multiplication), a 30 s lock after 3 wrong answers, and a child-facing "Ask a grown-up 🔒" card that shows no price | 1 |
| A6 | **Mailbox: a leftover timer from a finished level** can skip the first parcel of the next one. Celebration star sounds can play over the next screen | `main.js:1091`, `1058`, `721`, `1113` | Run token like mgames; clear the timers | 0.5 |
| A7 | **Purchases:** a "pending" purchase shows "failed"; Restore has no double-tap guard; a purchase that is later accepted may never be acknowledged (Google refunds those after 3 days) | `purchase.js:52`, `58`, `41` | A pending message, a busy guard, and `acknowledgePurchase` | 0.5 |
| A8 | **A red ✕ and «ممتاز!» on screen at the same time** | `test/shots/5-wrong.png` | Hide the praise while the ✕ shows | 0.1 |

## B. Biggest learning gains (ranked)

| # | Proposal | What the child learns | Impact | Days |
|---|---|---|---|---|
| B1 | **Number levels with a real choice.** Today every number level gives 3 ★ even if the child never steers (`main.js:711`). Show 2–3 digits; count the apples, then pick the digit | Matching an amount to its digit, the core early-number skill | 5 | 3–4 |
| B2 | **Parent page behind the gate.** Stars per world, plus the 5 weakest letters or facts taken from the mistake counts the game already saves but never shows, and a "practise these" button. Stays on the device | Focused practice. Every paid competitor sells this, and it's a 7th screenshot | 5 | 2–3 |
| B3 | **Review stop every 4 levels.** A separate stop that asks for the 3–4 weakest learned letters, not mixed into a level (the owner had rejected that) | Remembering earlier letters (spaced retrieval) | 5 | 3 |
| B4 | **Letter positions بـ ـبـ ـب.** "Where is ب inside the word?" using the joined words of word mode | Reading Arabic. Gulf KG and Grade 1 tests check this, and the game shows only standalone letters today | 5 | 3–4 |
| B5 | **"Tricky ones" practice for multiplication.** Remember each wrong fact and offer a 3rd practice chip | Practice where the child is weak | 4 | 2–3 |
| B6 | **Missing addend ٣ + ؟ = ٥, and counting on from the bigger group** | Parts and whole; the bridge to subtraction | 4 | 2–4 |
| B7 | **Sukun, shadda and tanween levels**, then reading CVC words with harakat (بَ + ا + بُ → بَابُ) | From vowel marks to real reading | 4 | 5+ (clips need checking) |
| B8 | **English lowercase** in the recall half and the word outlines | Real print is mostly lowercase | 3 | 2 |

## C. Fun and motivation (game designer)

| # | Proposal | Why | Impact | Days |
|---|---|---|---|---|
| C1 | **Rework the star economy.** Today the garage is paid with road coins that can be farmed by replaying, buying spends the stars (the roadmap promised "nothing is spent"), and everything is bought out after about 12 of about 400 levels. Fill it only from learning stars, open items at thresholds, and spread them over about 400 ★ (wheels, trails, horns, stickers) | The best motivator in the game stops working early and rewards coin-grabbing, not learning | 5 | 3–4 |
| C2 | **First-run auto-play.** With no progress, Play goes straight into أ / A, a 10 s steering tutorial (👆 on ← →), and hub cards say their name when tapped | A first run with no voice and no tutorial loses pre-readers | 5 | 2–3 + 8 clips |
| C3 | **One kart pin: "this is next"**, plus a big ▶ on the world. Today every open level has a kart, a swarm with many open | The child can't tell which kart is "me" | 4 | 1 |
| C4 | **Sticker zoo / collection book** (5th hub card). Every finished board level gives a sticker (gold at 3 ★) | Board games end flatly next to the 3D animal at the end of a race | 5 | 4–5 |
| C5 | **Spoken gift news** («هدية جديدة!») with a bouncing garage icon, and icon tabs in the garage | Small text-only news is invisible to pre-readers | 4 | 1.5 |
| C6 | **Calmer letters world.** Six text chips → 4, with the vowel games behind one 🎵 chip | Too many similar chips | 3 | 1.5 |

## D. Arabic and voice

- **One Arabic voice (owner rule) is not true yet.** VOICE.json shows Chatterbox clips, about 46 Amal stand-ins, and 7 **Reem** clips (ث letter and vowel lines, بطة). Reem was the deliberate exception chosen for the voiceless ث. The owner should decide whether that stays or everything moves to Amal.
- **Multiplication wording.**
  - The same fact is said three ways: «ثلاثة، ضرب، **اثنان**», «ثلاثة ضرب **اثنين**» and «الضرب **في** اثنين».
  - Gulf schools read «ثلاثة **في** اثنين».
  - Pick one before the owner approves the clips. Changing it means re-voicing about 104 clips.
- **«نضع صفرًا بعد العدد» (×10 trick).** «بعد» is unclear in a right-to-left context. Better: «عن يمين العدد», and in English "add a zero at the end".
- **Gender.** «في حديقتكَ», «بطل!» and «شاطر!» are masculine, but there is a girl driver. Use neutral praise (رائع، ممتاز، أحسنت) or pick it by driver.
- **Letter words.**
  - ل = «لاما» hides the ل inside لا; suggest «لقلق».
  - A = Alligator, but the model is a crocodile; suggest Ant, which already exists.
  - X = Ox.
- **Owner listening pass.** The 8 Nov review marked 27 intros "bad". It is not clear they were all replaced, so a fresh listening pass on the intros is due.

## E. Parents, accessibility, market

- **Play-time timer** (off/10/20/30 min, "the kart is sleeping"), with unlock behind the gate. Impact 4, 1–2 days.
- **Calm mode:** follows the device's reduced-motion setting, stops the endless pulse animations, and adds a ✓ to correct answers (not just green). Impact 3, 1 day.
- **Larger text and captions** for parents and hard-of-hearing children. The settings text is 13–14 px, and Reset is cut off in `26-ui-en-settings.png`. Impact 3, 1–2 days.
- **Child profiles (2–4 per device)** for big families. Impact 4, 3 days.
- **Price.**
  - Lead with "no subscription".
  - After the first 20–30 ratings, consider $4.99: $1.99 can look cheap next to SAR 30 a month.
  - Decide deliberately on Family Sharing; Apple doesn't let you turn it off once it's on.
- **Rating prompt** only after the parent gate. Impact 3, 0.5 day.
- **Free Ramadan pack** (هلال، فانوس، تمر، a lantern kart). Ramadan 2027 starts around 8 Feb, so it would need to ship by late January. Impact 3–4.

## F. Engineering

- **Tests that can fail.** `test/game.js` prints results with `console.log` and fails only when an exception is thrown. Add assertions and fast Node tests for `store.js` and `purchase.js`; A1 would have been caught.
- **One enter/leave per screen** that stops music, clears timers and bumps a run token. This fixes A2 and A6 at the root.
- **Performance on cheap tablets.**
  - Remember the quality level, and start low-RAM devices at pixel ratio 1.
  - Draw once when paused instead of every frame.
  - Cap the bubble texture cache.
  - Dispose the second WebGL context used for map thumbnails.
- **APK size.** 29 MB, of which 9.4 MB is splash images made from two 5.2 MB PNGs. Compress them.
- **Test builds.**
  - The release workflow should fail if `LK_TEST_UNLOCK` is in `index.html`.
  - Show a "TEST" badge in test builds.
  - The local `app-debug.apk` is currently the unlocked build.

## Suggested order
1. **Now (about 3 days):** all of A, plus C3 and A8. Store text (A4) before the next version.
2. **Next (about 2 weeks):** B1 numbers with a choice, B2 parent page, C1 star economy, C2 first run, B3 review stop.
3. **Then:** B4 letter positions, B5 tricky facts, C4 sticker book, timer and calm mode, the Ramadan pack (by late January).
4. **Later:** sukun/shadda/tanween and reading, profiles, division, price change after ratings.
