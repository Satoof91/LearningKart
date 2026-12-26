# Multiplication and division: design

Status: **approved 22 Nov 2026.** Built: multiplication stages A, B and C (levels 1-20), `src/mult.js` +
`src/mgames.js`, behind `MUL_ENABLED`. Division stage A (levels 1-5) is built too, `src/divide.js`; the owner plays it, then stages B and C.

Goal: a child who can count and add to 10 ends up knowing every fact to 10 × 10 and its division, and
understands why each one is true. Two new chips in the Numbers world: **Multiplication (الضرب)** with 20
levels and **Division (القسمة)** with 15 levels.

## Principles

1. **Picture first, numbers second, memory last.** Every idea is first something the child sees and does
   (baskets, jumps, rows), then the same thing written with numbers, and only then asked without a picture.
2. **One new idea per level.** A level never introduces two things at once.
3. **The picture fades inside a level.** Rounds 1-2 show the picture, round 3 shows it faded, rounds 4-5
   show numbers only. The 💡 button brings the picture back at any time.
4. **A wrong answer teaches.** The first wrong tap is explained (`src/why.js`). After two wrong taps the picture comes back and is counted aloud (same rule as
   the other board games). A missed question returns once more before the level ends.
5. **Tricks are taught, not hidden.** Each table has a short lesson (like the vowel lessons: plays once,
   ⏭ skips, 📖 replays) that shows its trick.
6. **No timer.** Speed comes from a streak (answers in a row), never from a clock.
7. Same shell as addition: 5 rounds (hero levels 8), guide hand on first play, stars at the end, first 5
   levels free.

## Multiplication: 20 levels

### Stage A. What "times" means (levels 1-7)

| # | Level | What the child sees and does | New idea |
|---|---|---|---|
| 1 | **Baskets** | 3 baskets, 2 apples in each. The voice counts basket by basket: "2, 4, 6". | Equal groups |
| 2 | **Baskets, bigger** | Up to 5 baskets of up to 5. | Same, larger |
| 3 | **From + to ×** | `2 + 2 + 2` is shown above the baskets, then folds into `3 × 2`. | × is repeated adding |
| 4 | **Kart jumps** | The kart hops along a numbered road: 3 jumps of 2 lands on 6. The child picks where it lands. | Skip counting by 2 |
| 5 | **Kart jumps, long** | Jumps of 5 and of 10. | Skip counting by 5, 10 |
| 6 | **Garden rows** | Apples planted in rows: 3 rows of 4. Rows light up one at a time: "4, 8, 12". | Rows and columns |
| 7 | **Turn the garden** | The garden turns a quarter: 3 rows of 4 becomes 4 rows of 3. Same apples. | 3 × 4 = 4 × 3 |

Level 7 is the most valuable single lesson: it halves the number of facts to learn.

### Stage B. The tables, easiest first, each with its trick (levels 8-18)

| # | Table | Trick taught in its lesson |
|---|---|---|
| 8 | × 2 | Doubles: the number and its twin (the child already adds `4 + 4`) |
| 9 | × 10 | Count the tens: 10, 20, 30 |
| 10 | × 5 | Count hands, five fingers each: 5, 10, 15 ("half of × 10" confused children: owner, 26 Dec 2026) |
| 11 | × 1 and × 0 | One basket is just the number; empty baskets hold nothing |
| 12 | × 3 | Double, then one more group |
| 13 | × 4 | Double, then double again |
| 14 | **Review** | Mixed 2, 3, 4, 5, 10. No picture unless asked |
| 15 | × 9 | Ten groups, take one group away (`9 × 6 = 60 − 6`); the digits add up to 9 |
| 16 | × 6 | Five groups and one more group (`6 × 7 = 35 + 7`): the garden splits in two colours |
| 17 | × 7 | Five groups and two more groups |
| 18 | × 8 | Double, double, double |

By level 15 only a handful of facts are really new (6×6, 6×7, 6×8, 7×7, 7×8, 8×8), because the earlier
tables and "turn the garden" already cover the rest. Levels 16-18 spend their rounds on exactly those.

### Stage C. Hero (levels 19-20)

| # | Level | What happens |
|---|---|---|
| 19 | **Missing number** | `3 × ? = 12`. This is the bridge to division |
| 20 | **Hero** | 8 mixed questions from every table, 4 answers to choose from, streak flames for answers in a row |

## Division: 15 levels

Opens after multiplication level 7 (the child needs groups and rows first).

### Stage A. What "divide" means (levels 1-5)

| # | Level | What the child sees and does | New idea |
|---|---|---|---|
| 1 | **Share fairly** | 6 apples, 2 animals. Apples are dealt one by one: one for you, one for you. How many each? | Sharing |
| 2 | **Share, bigger** | Up to 20 apples among 2 to 5 animals. | Same, larger |
| 3 | **Pack the bags** | 8 apples, bags of 2. Bags fill one after another. How many bags? | Grouping |
| 4 | **Pack, bigger** | Bags of 2 to 5. | Same, larger |
| 5 | **Back through the garden** | The garden from multiplication: 12 apples in 3 rows, how many in each row? `3 × 4 = 12` turns into `12 ÷ 3 = 4`. | Division undoes multiplication |

### Stage B. Division facts (levels 6-12)

Same order as the tables, each using the trick the child already knows backwards.

| # | Facts | Trick |
|---|---|---|
| 6 | ÷ 2 | Halves: which double makes it? |
| 7 | ÷ 10 | Take the zero away |
| 8 | ÷ 5 | Count the fives |
| 9 | ÷ 1 and a number ÷ itself | One group holds everything; everyone gets one |
| 10 | ÷ 3 and ÷ 4 | "3 times what makes 12?" |
| 11 | ÷ 6 and ÷ 7 | Same question, bigger tables |
| 12 | ÷ 8 and ÷ 9 | Same |

### Stage C. Hero (levels 13-15)

| # | Level | What happens |
|---|---|---|
| 13 | **Fact families** | Three numbers (3, 4, 12) make four sums. The child completes the missing one |
| 14 | **Leftovers** | 7 apples, 2 animals: 3 each and 1 left over. Answer is the leftover count | 
| 15 | **Hero** | 8 mixed × and ÷ questions, 4 answers, streak flames |

## Wrong answers

Wrong choices are never random. For `6 × 7` the choices are 42, 36 (6 × 6) and 48 (6 × 8): the neighbours a
child really confuses. On "turn the garden" one wrong choice is the sum (`3 + 4 = 7`), the most common
mistake of all.

## Voice

The number clips stop at ten, so this needs a new batch, made and checked the same way as before:

- Numbers 11-100 that can appear as answers or while counting, in both languages.
- English sign words: "times", "divided by".
- Arabic: one natural sentence per question, as for addition.
- Lesson lines for stage A and for each table trick, both languages.

English is the Jenny voice, Arabic is the Amal voice. All of it is Whisper-checked; the Arabic stays behind a
switch until the owner has listened.

## Build order

1. Multiplication stage A (levels 1-7) with its voice. Owner plays it.
2. Multiplication stages B and C.
3. Division stage A. Owner plays it.
4. Division stages B and C.

## Decisions (owner, 22 Nov 2026)

1. Arabic sign words: «ضَرْب» and «قِسْمَة» («ثَلَاثَة، ضَرْب، أَرْبَعَة، يُسَاوِي؟»).
2. Tables stop at 10 × 10.

## Notes from building stage A

- `a × b` always reads "a groups of b": a baskets of b, a jumps of b, a rows of b.
- Stage A keeps its picture in every round (the picture is the lesson). The fading of principle 3 starts in
  stage B. Level 5 already hides the road signs from the third round.
- A right answer is always counted group by group with the running total said aloud ("4, 8, 12").
- A missed question comes back once at the end of the level (at most two extra rounds).

## Notes from building stages B and C

- One picture for all tables (`GAMES.table`): the groups of apples coloured by the parts of the trick, and next to them
  the steps of the trick written one by one as they are said. Up to five groups are rows, more are columns.
- x5 and x9 draw ten groups first and then grey out the ones that are not needed (half of them, or one).
- Level 11 (x1 and x0) uses the baskets of stage A: one basket, baskets of one apple, empty baskets.
- The lesson plays once per level (key `lesson:mul-<level>`); the skip button ends it, the book button replays it.
- Without the picture a right answer is just said; the bulb brings the picture back, two wrong taps bring it back and
  play the trick (fewer stars, as everywhere).
- The missing number (level 19) uses the plain picture: the groups are counted until the total is reached.
- The hero level has 8 questions, 4 answers and a flame that counts the answers in a row.
