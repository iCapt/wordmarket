# WORDMARKET — Number Ledger

**Run seed:** 20261203. **Run:** the P4 autopilot game (one consistent run —
`tools/probe.mjs` P4 and the four `?shot=` scenes in `game/src/shots.js` all
play the same policy from the same seed, so every number below comes from
that single run). **Title:** "WORDMARKET — 26 letters, 241 words, 10 rounds:
buy low, sell words high, flood the market".

## Title numbers (Appendix B.3)

| Number (as in title) | Shot # | Element (what/where in the shot) | Source (run seed + run id) | Verified |
|---|---|---|---|---|
| 26 | 1-cover | The market grid: 26 letter cells, A–Z, each with a price (A 2 … Z 13 in the frame) | seed 20261203, P4 autopilot run | yes — P1: 26/26 letters present |
| 241 | 2-howto | "241 WORDS — 3 to 8 letters, hand-picked for this game." (the hand-authored word list) | seed 20261203, P4 autopilot run (the list is seed-independent data) | yes — DATA: 241 words, tiers 50/52/45/39/30/25, 0 malformed, 0 duplicates, 0 wrong-tier |
| 10 | 1-cover, 2-howto, 4-end | "ROUND 4 / 10" (cover header) · "Reach 200 coins in 10 rounds" (howto) · "10 rounds" in the end receipt | seed 20261203, P4 autopilot run | yes — P4: roundsPlayed=10 |

Zero contradictions: no title number appears with a different value anywhere
in the dossier, and no shot contradicts a title number.

## The one run, round by round (seed 20261203)

The autopilot sells the best word the hand can spell; if the hand spells
nothing it buys the cheapest letter, and passes only if that still spells
nothing. Opening hand HORSEEE, 50 coins.

| Round | Action | Value | Streak bonus | Cost | Profit | Coins after | Streak |
|---|---|---|---|---|---|---|---|
| 1 | SOLD HORSE | 21 | 0 | 0 | 21 | 71 | 1 |
| 2 | SOLD ANT | 14 | +2 | 0 | 16 | 87 | 2 |
| 3 | SOLD WET | 15 | +4 | 0 | 19 | 106 | 3 |
| 4 | SOLD KEY | 23 | +6 | 0 | 29 | 135 | 4 |
| 5 | SOLD LEAF | 27 | +8 | 0 | 35 | 170 | 5 |
| 6 | SOLD HAT | 15 | +10 | 1 (bought A for 1) | 24 | 194 | 6 |
| 7 | SOLD NEST | 22 | +12 | 0 | 34 | 228 | 7 |
| 8 | SOLD SIT | 20 | +14 | 0 | 34 | 262 | 8 |
| 9 | PASS (bought T for 1, then passed for 2) | — | — | 3 | −3 | 259 | 0 |
| 10 | SOLD DOG | 40 | 0 | 0 | 40 | 299 | 1 |

Final: **299 coins, won, 9 words sold, best word DOG (+40), best streak 8,
10 rounds played.** (P4.)

## Cross-checks — every number in the shots against the run

| Number in a shot | Shot | What it is | Check against the run |
|---|---|---|---|
| COINS 106 / 200 | 1-cover | Coins after round 3 | R3 ends at 106 ✓ |
| ROUND 4 / 10 | 1-cover | The round in progress | R4 is the 4th of 10 ✓ |
| STREAK 3 | 1-cover | Streak after round 3 | R1–R3 all profitable → streak 3 ✓ |
| LAST SALE: WET +19 coins (+4 streak) | 1-cover | R3's sale, total earned | R3: value 15 + bonus 4 = 19 ✓ |
| WE ▼ cheaper · 23 letters ▲ pricier | 1-cover | R3's price moves | WET sold: W and E dropped (2 letters); the other 23 letters rose (T was already at the 1-coin floor, so it could not drop — it is not counted in "23 letters ▲") |
| KEY worth 23 coins | 1-cover | The word formed in round 4 | R4's word is KEY, value 23 ✓ (its sale, with the +6 streak bonus, would earn 29 → 135) |
| PASS — fresh hand (2 coins) | 1-cover | The pass fee | REFRESH_FEE = 2 ✓ |
| buys left this round: 3 | 1-cover | The per-round buy limit | MAX_BUYS_PER_ROUND = 3 ✓ |
| ON TRACK — 106/200, 7 rounds left, need 94 more | 1-cover | Progress line | 200 − 106 = 94; 10 − 3 = 7 rounds left ✓ |
| CAT worth 13 · QUIZ worth 33 | 3-choice | The two words the hand spells, at base prices | CAT = C 4 + A 1 + T 2 + length bonus 6 = 13 ✓; QUIZ = Q 10 + U 3 + I 2 + Z 10 + length bonus 8 = 33 ✓ |
| COINS 50 / 200 · ROUND 1 / 10 | 3-choice | The staged choice scene (a fresh game, round 1) | Start coins 50, target 200, round 1 of 10 ✓ |
| 299 coins · target 200 · 10 rounds · 9 words sold | 4-end | The receipt headline | Final 299, target 200, 10 rounds, 9 words sold ✓ |
| Best word: DOG (+40) · Best streak: 8 | 4-end | The receipt's bests | R10 DOG value 40; streak reached 8 after R8 ✓ |
| R5 LEAF +27 (+8) → 170 · R6 HAT +15 (+10) cost 1 → 194 · R7 NEST +22 (+12) → 228 · R8 SIT +20 (+14) → 262 · R10 DOG +40 → 299 | 4-end | Attempt history (last 5 sales) | Matches the round-by-round table above exactly ✓ (R9 is absent because it was a pass, not a sale) |
| 200 coins in 10 rounds · at most 3 a round · PASS (2 coins) · STREAK (+2 a streak level) · word values +6/+8/+10/+12/+14/+16 | 2-howto | The rules panel | TARGET_COINS 200; ROUNDS 10; MAX_BUYS_PER_ROUND 3; REFRESH_FEE 2; STREAK_BONUS 2; LENGTH_BONUS 2 per letter (3 letters +6 … 8 letters +16) ✓ |

No number in any shot contradicts another, and no shot contradicts the
title. The cover and the end are two frames of the same run: the cover is
round 4 in progress (106 coins, streak 3, last sale WET), the end is the
same run finished (299 coins, won).
