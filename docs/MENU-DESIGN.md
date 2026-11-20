# Menu design for phase 2 (19 Nov 2026, built)

Mockups: `store/design/menu-*.png` (git-ignored). They are drawn from `store/design/mockup.html` over real game captures (`store/design/capture.js`, `render.js`). Nothing in the game code has changed.

## Recommendation

Replace the 7-tab row with a **home screen of 4 big picture cards**: Letters, Words, Numbers and Garage. These are the "worlds". Tapping a world opens today's road map. The world's header then shows a row of **big icon chips**, one chip per mode, built the same way as the word-pack chips. The **language switch (ع | A) lives on the home screen** and picks the track for all worlds, as the EN button already does today.

Why:
- **Pre-readers:** the child picks from 4 large pictures (a lion with أ ب ت, a monkey with a word, ١ ٢ ٣, a kart), not from 7 text pills. Each mode chip is an icon first (🍎 🐧 🚌 ➕ 📮 ✏️) with a short label under it for parents.
- **Parents:** the structure is "subject → game". A parent can explain it in one sentence. Stars per world sit on each card.
- **Scaling:** 3 learning worlds × up to 5 chips = 15 modes with no new top-level entry. Every planned mode in NEXT-PHASE fits (see the IA below).
- **Screen sizes:** the hub is 4 equal columns, so it works at 844×390 and at 4:3. The chips sit in the header, where the tabs used to be, so the road keeps its full height.
- **RTL/LTR:** a flex row with `dir` does all the mirroring: card order, chip order, the home button on the start side, and road direction (already handled in `renderMap`).
- **Locks:** worlds and modes are never locked, because every mode has free levels. Locks stay where they are today, on the road nodes (gold ★ for paid, grey lock for "not yet").
- **Cost:** about 5–6 days. The hub is plain DOM. The world screen reuses `renderMap`, `#path` and the pack-chip code.
- **Identity:** the hub sits over the live 3D zoo (the title scene, with the kart at the gate). Each world is still the kart's road. The Garage stays one tap from home.

## Options considered

| | A. Worlds + chips (recommended) | B. Drive-around zoo hub | C. Keep tabs, add a "more" tab | D. Hub → mode cards → road (3 levels) |
|---|---|---|---|---|
| Pre-reader finds the game | Good: 4 pictures, then icons | Fair: stations are small in 3D, and the child must steer to them | Poor: text pills, and modes are hidden | Good, but needs one more tap |
| Parent clarity | High | Medium | Low | High |
| Scales to ~12 modes | Yes (15) | Each station costs 3D art and space | No | Yes |
| Phone 844×390 | Fits | 3D labels too small | Already shrinking text today | Fits |
| RTL/LTR | Free with flex/`dir` | Camera paths ×2 | Free | Free |
| Implementation | ~5–6 days, DOM | 10–15 days, 3D navigation, hit tests, camera work | 1 day | ~7 days |
| Kart/zoo identity | Kept (zoo behind the hub, roads) | Strongest | Unchanged | Kept |

B could come later as decoration: the kart drives to the gate of the world you tapped before the road opens. Do not make it the way the child navigates.

## Information architecture

```
Title (logo, Play, Garage)            unchanged
└─ Home / hub (new)                   header: brand · ⭐ total · ⚙ (hold, parents) · ع|A
   ├─ Letters world                   chips (Arabic track)        chips (English track)
   │    🏎 أ ب ت  race                 = today's "الحروف"            🏎 ABC = today's "ABC"
   │    بَ  harakat                     = today's "الحركات" (AR only, behind HARAKA_ENABLED)
   │    📮 mailbox / first letter      new                          📮 Mailbox
   │    ✏️ write the letters           new                          ✏️ Write
   │    🐛 الدودة المطاطة (madd)        built 20 Nov 2026, AR only    🏠 Vowel houses   built 20 Nov 2026
   │    🚂 قطار المد (madd train)       built 20 Nov 2026, AR only    🔁 Fix the word   built 20 Nov 2026
   │    🧺 سلال المد (madd baskets)     built 20 Nov 2026, AR only    🎵 Singing vowels built 20 Nov 2026
   │       (the caterpillar and train are behind MADD_ENABLED until the owner approves the stretched long syllables)
   │    🎤 madd with the microphone    later, AR only, parent switch (a bonus on the caterpillar)
   ├─ Words world                     chips = the 5 word packs (🦁 🏠 🛒 🌊 🌤️), same as today
   │                                  AR = today's "كلمات", EN = today's "Words"
   ├─ Numbers world
   │    🍎 count (race)                = today's "الأرقام" / "123"
   │    🐧 penguin line                new (ranges 1–5, 1–10, later 11–20 as more levels)
   │    🚌 bus station                 new (11–20 as more levels)
   │    ➕ add                          new
   │    ➖ take away                    later
   └─ Garage card                     opens openGarage('hub'); the title keeps its Garage button
```

- **Language.** The ع | A switch on the hub sets the track language (and the interface language, as `toggleUiLang` does now). The cards then show أ ب ت / ١ ٢ ٣ or ABC / 123. Arabic-only chips (harakat, madd) do not appear in English. Numbers 11–20 are extra levels inside penguins and bus, not a separate chip.
- **Parent practice list.** This is set in parent settings (long-press ⚙ → `openGate`). While a list is active, a pale-yellow "⭐ practice" chip appears first in Letters or Numbers. With no list, there is no chip.
- **"New" markers.** A world card shows a yellow "NEW"/"جديد" tag, and a chip shows a pink dot, until the child has opened it once. Store the seen modes in `Store.data`.
- **Unreleased modes are not shown.** The dimmed ➖ and 🎤 chips in the mockups only show that the row has room.

## Screens

Sizes are CSS px. They follow the existing `clamp(min, vh, max)` style.

### Home / hub
- Header: `max(64px, 15vh)` tall.
  - Start side: the brand (hidden below 1180px wide, as today).
  - End side: ⭐ total (`Store.data.totalStars`), ⚙ (long-press, parent gate as now) and the ع | A pill.
  - Each control is at least 52px tall on phone and up to 104px on tablet.
- Cards: 4 in a row, with the Garage card about 0.72× as wide. They fill from below the header to 4vh above the bottom. Gap: 10–32px.
  - Phone 844×390 (44px safe area each side): each card is about 175×300.
  - 1920×1200: each card is about 470×960.
  - iPad 1376×1032: each card is about 310×830.
  - The whole card is the tap target.
- Card content:
  - A white window with art: glyphs plus an animal from `thumb(id)` for Letters and Words, digits plus 🍎🐧🚌➕ for Numbers, and the kart for Garage.
  - The name on a coloured band: pink letters, purple words, orange numbers, blue garage (the `.cbtn` gradients).
  - Star badge top-end: the sum of `Store.prog(kind, lang)` across the world's modes, for the current track language.
- Tap: `Sound.click()`, plus the world name spoken in the interface language. Spoken names help non-readers, and the clips already exist for some words (needs one clip per world). Then the world opens.
- Back (Android back button): goes to the title.

### World (road with chips)
- Header: `max(64px, 15vh)`.
  - Start side: 🏠 home button, round, blue `.cbtn` style, 52–104px. Right in Arabic, left in English.
  - Middle: the chip row.
  - End side: ⭐ total.
  - No ⚙ and no language switch here, to keep the row short for small children. Those live on the hub.
- Chips:
  - Size: at least 72×58px on phone, up to 160×150 on tablet. The icon is 26–76px with a 11–30px label under it.
  - The selected chip is white with a coloured underline (the `.pack.on` style).
  - 5 chips fit at 844×390 with notch insets (measured in the mockups). The road gets the rest of the screen, unchanged.
  - The words world uses the same chips for packs, with the pack count "3/8" or 🔒 as the small label.
- Locks: chips are never locked. Paid levels show the existing gold ★ on the node and open the paywall (parent gate first) as today.
- Stars: per node, as today (3 stars under each done node).
- Back: 🏠 or the Android back button goes to the hub. A finished level ("home" on the celebrate card) returns to the same world and mode.

### iPad 4:3
Same layout. Cards get narrower, so the art sizes use `min(vh, vw)` so glyphs and the kart never overflow (see `menu-hub-ar-ipad.png`). The road nodes are capped at 118px today, which looks small on tablets. Consider raising the cap to about 160px, as a separate change.

## Implementation outline

| Step | Files and functions | Days |
|---|---|---|
| 1. State: replace `mapTab` and `tabInfo` with `{ world, mode, lang }`. Keep a per-world `lastMode`, and keep `wordPack` as the words world's mode. Persist in `Store.data.settings`. | `src/main.js` (`toMap`, `tabInfo`, `toggleUiLang`, `startLevel` back-path), `src/store.js` | 1 |
| 2. Hub screen: new `#hub` markup and CSS; `renderHub()` builds the cards and star sums; title Play → hub. | `template.html`, `src/main.js` (`$('play')` handler, new `toHub`) | 1.5 |
| 3. World header: delete `.tabs`, `.tab` and `fitTabs`. Generalise the `#packs` loop in `renderMap` into `renderChips(world)` inside the header. Add the home button. Keep the top tree band clear on every world (today only the words tab does this). | `template.html`, `src/main.js` (`renderMap`, `applyUiLang` tab lines) | 1.5 |
| 4. Back chain: level → world → hub → title in `onBack`; celebrate/pause "home" → world; settings close → re-render the current screen. | `src/main.js` (`onBack`, `toMap`) | 0.5 |
| 5. Text: world and mode names in `UI.ar` and `UI.en`; drop the `tab*` keys. One spoken clip per world name (through the voice check). | `src/i18n.js`, voice tools | 0.5 + voice |
| 6. Store screenshots: `tools/store-shots.js` calls `toMap('word')` and similar; switch it to the new state and redo all store screenshots. | `tools/store-shots.js` | 0.5–1 |

Total: about 5–6 days, before any new mode. Each new mode then only adds a chip entry plus its own board. `Purchase.isFree` and the `learnStarsOf` arrays change per mode, as NEXT-PHASE says.

## Risks
- **Word unlock rule.** Words open early once their letters are learned, and the check reads letter progress per language (`renderMap`, the `unlocked` line for words). Keep that line working when `tKind` and `tLang` come from the new state.
- **Harakat gate.** A harakat level opens only after its plain letter (the guard in `main.js` around line 1050). Keep the guard, and keep the chip hidden when `HARAKA_ENABLED` is false.
- **Kart pin under the chips.** On phone, the bouncing kart pin sits at `top:-58%` of a node. When a node is near the top of the wave, the pin can reach into the 64px header and hide under a chip. Start `#path` below the real header height, and lower the node band a little on short screens. The mockups shift the road down 16px for this.
- **Coupled language.** Coupling the track language to the interface language removes one setup that works today: Arabic menus with the ABC track. If parents use that setup, add a separate track-language setting (+1 day).
- **One more screen.** Moving from map to hub adds one tap before a child reaches the last level they played. Mitigation: Play on the title could open the last world directly, with the hub one 🏠 tap away (owner decision).

## Owner decisions (19 Nov 2026) and what was built
1. **One language switch** (changed 19 Nov 2026 after the owner tested it): the title's EN/ع button and the hub's أ ب ت | ABC switch both set the interface language and the learning track together. The first build kept them separate, and switching the hub to ABC left the menus in Arabic.
2. **Play opens the hub.**
3. **Cards speak the world's name:** yes, in the next voice batch (one Arabic and one English clip per world, checked like the other clips). Not built yet.
4. **Garage is a full card.**

Built: hub screen (`#hub`, `toHub`, `renderHub`), the world header with 🏠 and mode chips (`#chips`, `worldModes`), back chain road → hub → title, level circles up to 170 px on tablets. The "NEW" markers and the practice chip come with the first new mode. Store screenshots still show the old tab row and need a new run of `tools/store-shots.js` before the next store update.
