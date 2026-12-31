# The number train · «قطار الأرقام»

Goal: a child understands what a number means, not only its name. One picture for everything: **a number is a train**, and three is always three wagons.

It is the first game of the Numbers world. «ابنِ الجسر» (build the bridge) is the practice that follows.

| Step | Levels | The child learns | Status |
|---|---|---|---|
| 1. See it | 1–4 | to recognise 1–5 at a glance | built |
| 2. How many? | 5–8 | to make a train of n and to know when to stop | built |
| Trial: make ten | 9–11 | a full ten: fill it, say how many are missing, go over it (9 + 4 = 10 + 3) | built, web trial only |
| 3. One more | later | each number is the one before plus one; more and less | planned |
| 4. Hidden wagons | later | a number is made of two parts | planned |
| 5. Trains of ten | later | tens and ones | planned |
| 6. Equal trains | later | groups, towards × and ÷ | planned |

## Rules for every step
- Hands first, numeral last. The numeral card shows an ear until the answer is right (levels 7–8 and voice off show it from the start).
- Say the number, **then** count the wagons.
- Plain wagons. Animals only board and cheer after the answer, so they don't distract from the amount.
- A mistake shows itself: an animal without a wagon, or an empty wagon. No scolding.
- From the second mistake in a round the game counts together with the child.
- Mixed wagon sizes and gaps (level 3), so that "longer" is not taken for "more".
- Wagon 1 is next to the kart, so counting runs in the reading direction of each language.
- Five rounds a level, about ten minutes a day. Fingers are welcome.

## Make ten (`src/tentrain.js`, agreed 31 Dec 2026 as a small web trial)
Plan: eight levels here, then five new addition levels up to 18. The three built ones are levels 9, 10 and 13 of that plan, and sit at 9, 10 and 11 until the others exist.
- One wagon, ten seats in two rows of five; plain peg dolls, blue for those who sat already, orange for the new ones.
- `fill`: drag or tap passengers to the empty seats; the voice counts on from the number that sits there.
- `need`: get the missing passengers ready first, then they board.
- `cross`: 9 + b: one passenger fills the ten, the others ride in the next wagon, and only then «how many altogether?». The wrong answers are one less, and one more (the passenger who moved, counted twice).
- **Home mission** («مهمة البيت», `src/homework.js`): after a level the same idea with spoons, dates or socks. Optional, on the family's word, kept as `home` in the save, with a sticker in the book.

## Voice
All lines are in `src/mathvoice.js`, recorded in the game's existing voices (see `assets/voice/VOICE.json`). A line without a clip is skipped, never read by a device voice.

## Does it work?
Before starting, ask the child: "bring me 3 spoons", then 4, then 5. Ask again after two weeks of play. A child who brings exactly the right number has understood it.
