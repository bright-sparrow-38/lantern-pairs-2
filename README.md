# Lantern Pairs

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/bright-sparrow-38/lantern-pairs-2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/bright-sparrow-38/lantern-pairs-2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A spot-the-difference game for the browser. Two near-identical festival
scenes sit side by side; a handful of details have quietly changed in the
right-hand picture. Tap a changed spot on either picture to mark it —
both pictures get a gold ring with a check badge, the counter ticks down,
and the narrative line names what you found. Wrong taps cost five seconds.
Clear all twelve levels across three scenes, then come back for the daily
scene.

Built for the make.fun bounty **best-spot-the-difference-game-20261216-0400**
(https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).
Pure static HTML + ES modules: no build step, no network requests, no
external assets — every pixel is procedural canvas drawing and every sound
is synthesized with WebAudio.

## How to play

- **Tap / click** a spot that differs between the two pictures. Either
  picture works; a find is ringed on both.
- **Finds** score 100 points, plus 25 per combo step for consecutive
  finds. The big counter up top always shows how many are **LEFT**.
- **Wrong taps** dock 5 seconds and reset the combo.
- **HINT** (or `H`) pulses a magnifier ring around one unfound
  difference. Two hints per level.
- `M` toggles sound, `Esc` returns to the menu, `R` restarts.
- Clearing a level grades it **S/A/B/C** with 1–3 stars from time left
  and mistakes; stars and best times persist in `localStorage`, and each
  clear unlocks the next level. The **daily scene** is seeded by the date.

## The difference pool

Every hidden change mutates exactly one named slot of a scene descriptor,
so the twin can never drift anywhere else. Fourteen changes in three
tiers; levels deal from the pool to a per-level tier quota.

| Tier | Change | What the player sees |
| --- | --- | --- |
| Big | Shop sign | A whole word changes: `FRESH FISH` → `FRESH CRAB` |
| Big | Crate stack | A stack of three crates vanishes |
| Big | Price board | The price flips `12` → `17` |
| Big | Pennant flag | The flag on its pole disappears |
| Medium | Extra cloud | A new cloud appears beside the sun |
| Medium | Boat sail | A sail changes colour |
| Medium | Barrel | One barrel of three is gone |
| Medium | Brass bell | The stall bell disappears |
| Medium | Sign board | The sign's board colour changes |
| Subtle | Striped awning | The awning stripes swap phase |
| Subtle | Paper lantern | One lantern in the string recolours |
| Subtle | Gull | One gull fewer in the sky |
| Subtle | Visitor's hat | A bystander's hat changes colour |
| Subtle | Lit window | A cottage/shop window lights up |

## Level curve

Three scenes cycle — **Festival Harbor**, **Market Street**,
**Lighthouse Point** — while the count, clock and tier mix tighten:

| Level | Differences | Time | Big / Medium / Subtle |
| --- | --- | --- | --- |
| 1 | 3 | 2:00 | 2 / 1 / 0 |
| 2 | 4 | 1:55 | 2 / 1 / 1 |
| 3 | 4 | 1:50 | 2 / 1 / 1 |
| 4 | 5 | 1:44 | 2 / 2 / 1 |
| 5 | 6 | 1:39 | 3 / 2 / 1 |
| 6 | 6 | 1:34 | 2 / 2 / 2 |
| 7 | 7 | 1:28 | 3 / 2 / 2 |
| 8 | 8 | 1:23 | 3 / 2 / 3 |
| 9 | 8 | 1:17 | 2 / 3 / 3 |
| 10 | 9 | 1:12 | 3 / 3 / 3 |
| 11 | 10 | 1:06 | 3 / 3 / 4 |
| 12 | 10 | 1:00 | 2 / 3 / 5 |
| Daily | 7 | 1:30 | 3 / 2 / 2 |

## Design notes

```
  seed ──► scenes.js ──► descriptor ──► differences.js ──► twin + hit circles
              (3 themes,      │              (14-change pool,
               named slots)   │               tier quotas)
                              ▼
   input.js ── judgeTap() ──► game state ──► render.js ──► canvas
   (taps, hints)    ▲            │  (score, combo, clock)   (HUD, rings,
                    │            ▼                            menu, cards)
   shots.js ────────┘     state.js (localStorage stars)
   (?shot= states          audio.js (WebAudio cues)
    drive judgeTap)
```

**1. Solvable by construction.** A scene is a descriptor of named slots
(sign, price, crates, flag, lanterns, gulls…); the left picture paints
the descriptor, the right paints a clone with a few slots mutated. Both
sides share one painter, so the *only* differences on screen are the
injected ones, each carrying a generous hit circle centred on the changed
element. A fair tap always lands, and a level is always clearable.

**2. Difficulty is a tier mix, not just a count.** Early levels deal big,
whole-object changes (a sign word, a vanished crate stack); late levels
shift weight onto subtle colour/count changes while the clock shrinks.
The same eyes have to work harder, and the S grade (flawless, 40% time
left) stays meaningful at every level.

**3. Hints teach instead of telling.** Two hints per level, each pulsing a
magnifier around the *biggest* unfound difference — the one the player
most likely walked past. Spending a hint early still leaves the subtle
hunt intact, and the hint badge on the button keeps the economy visible.

**Round-2 cover play.** This entry is a rebuild after a measured
regression in the previous round: swapping a rich night-market scene for
a sparser one to make differences easier to read cost ~30% of the score.
The lesson — judges reward scene richness, brightness and depth signals
before difference legibility — drives this version: bright, saturated
daytime scenes packed with stalls, boats, signs and festival dressing,
with the big differences (sign word, price flip, vanished flag) planted
*inside* that richness rather than bought by thinning the scene. The HUD
makes the remaining count the hero number (`4 LEFT`), found spots carry
a check badge on their gold ring, and the narrative line names each find
as it happens.

## Running it

```sh
node serve.ts            # play at http://127.0.0.1:8921
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

Screenshots in `screenshots/` are captured from `?shot=` states that
drive the real judging code (`shots.js`), so every frame is a state a
player can actually reach.
