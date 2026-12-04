# WORDMARKET v2 — Number Ledger

**Run seed:** 20261203. **Run:** the Advisor autopilot game (one consistent run —
`tools/probe.mjs` P4, `tools/calibrate.mjs` phase 2a, and the four `?shot=` scenes
in `game/src/shots.js` all play the same policy from the same seed, so every
number below comes from that single run). **Head:** `180ba98` (v2.9 final).
**Title (written LAST, from this verified build):** "WORDMARKET — 26 letters,
4,106 words, 10 rounds: buy low, sell words high, fill the Order Book".

## Title numbers (Appendix B.3)

| Number (as in title) | Shot # | Element (what/where in the shot) | Source (run seed + run id) | Verified |
|---|---|---|---|---|
| 26 | 1-cover | The market grid: 26 letter cells, A–Z, each with a price and a sparkline | seed 20261203, Advisor autopilot run | yes — P1: 26/26 letters present |
| 4,106 | 2-howto | "4106 WORDS — 3 to 8 letters, grown from 1297 hand-picked words." | seed 20261203 (the list is seed-independent data) | yes — DATA: 4,106 words, tiers 275/762/866/929/894/380, 0 malformed, 0 duplicates, 0 wrong-tier; BASE_COUNT 1,297 |
| 10 | 1-cover, 2-howto, 4-end | "ROUND 10 / 10" (cover header) · "Reach 400 coins in 10 rounds" (howto) · "10 rounds" in the end receipt | seed 20261203, Advisor autopilot run | yes — P4: roundsPlayed=10 |

Zero contradictions: no title number appears with a different value anywhere
in the dossier, and no shot contradicts a title number. The v1 title's "241
words" and "200 coins" are superseded — the howto, cover, and end screen all
carry the v2 numbers (4,106 words, 400 coins). The stretch-1 title's "1,518
words" is superseded by the 3,000-word push (final: 4,106).

## The one run, round by round (seed 20261203, Advisor autopilot)

Payout = round(value × order mult) + streak bonus (+2 per streak level,
streak counted before the sale: +0 on the first fill, +2 on the second, …)
+ fill bonus (fill rate × round(value × mult): +10% on the 1st consecutive
fill, +20% on the 2nd, …, capped at +50% from the 5th). Buy cost is the
receipt's `cost` field (the letters bought that round). Opening hand EVIAREE,
50 coins. Every sale fills a live Order Book order.

| Round | Word sold | Value | Order mult | Streak bonus | Fill bonus | Payout | Quota | Buy cost | Coins after | Filled order |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | HEAVIER | 31 | ×2.00 | +0 | +6 (10%) | 68 | 46 | 3 | 115 | DR. ORIOLE |
| 2 | FALSEST | 34 | ×2.00 | +2 | +14 (20%) | 84 | 52 | 6 | 193 | MS. WREN |
| 3 | CYCLED | 38 | ×2.00 | +4 | +23 (30%) | 103 | 70 | 13 | 283 | MS. KESTREL |
| 4 | EQUIPS | 45 | ×2.00 | +6 | +36 (40%) | 132 | 77 | 13 | 402 | MS. RAVEN |
| 5 | DRAGONED | 52 | ×1.80 | +8 | +47 (50%) | 149 | 93 | 12 | 539 | DR. ORIOLE |
| 6 | EMPTIED | 39 | ×2.00 | +10 | +39 (50%) | 127 | 98 | 15 | 651 | MS. KESTREL |
| 7 | KNOWS | 45 | ×2.00 | +12 | +45 (50%) | 147 | 99 | 20 | 778 | MS. KESTREL |
| 8 | WHISPERS | 47 | ×2.00 | +14 | +47 (50%) | 155 | 109 | 4 | 929 | DR. ORIOLE |
| 9 | BRAVING | 58 | ×2.00 | +16 | +58 (50%) | 190 | 116 | 18 | 1101 | CAPT. LARK |
| 10 | CLIMBED | 57 | ×2.00 | +18 | +57 (50%) | 189 | 133 | 19 | 1271 | MS. RAVEN |

Arithmetic closes: 50 start + 1,344 total payout − 123 total buy cost =
**1,271 coins, won, 10 words sold, best word BRAVING (+58), best streak 10,
best fill streak 10, 10 rounds played.** (P4, calibration phase 2a, and the
end shot all agree.) Round 5's mult is ×1.80, not ×2.00: the DRAGONED order
had decayed twice (2.00 × 0.95² = 1.805 → shown ×1.80).

## The FAIL run (seed 20261203, base-value player — ignores the Order Book)

| Round | Word | Value | Mult | Payout | Quota | Coins |
|---|---|---|---|---|---|---|
| 1 | VIE | 15 | ×1.00 | 15 | 46 | 65 — **margin call, run ends** |

The margin call fires because 15 < 46. This is the proof the quota bites and
the Order Book matters: the same seed, the same hand, a player who sells the
best base-value word instead of the Advisor's order-filling pick loses on
round 1. Field check (50 seeds, quotas applied): Advisor autopilot wins 27/50;
base-value player margin-calls 50/50 (median round 1).

## Quota calibration sheet (`tools/calibrate.mjs`, 50 seeds)

quota[r] = pct[r] × 25th percentile of the round's max Advisor-autopilot
payout over 50 seeds (pct 70% rounds 1–2 teach, 80% rounds 3–5, 85% rounds
6–10), capped at the canonical run's own max for the round so the shipped run
is always winnable. "Quota as % of canonical" is the instruction's
theoretical-max reading: the best ×2 word from that round's market state in
the shipped run. The measured payouts INCLUDE the fill-streak bonus — the
theoretical max for the quota sheet is the autopilot's max payout with the
bonus. Round 10's quota is the highest of the run by the MARKET CLOSE floor
(max(measured[10], quota[9]), capped at canonical[10]); the floor did NOT
fire this run — measured round 10 (133) already exceeds round 9 (116). A full
monotonic floor was tried and REJECTED (it raised round 8 to 105 while the
canonical run's round-8 max was 67, breaking winnability, in the 2,057-word
calibration).

| Round | Field min | Field p25 | Field median | Field max | Canonical max | Quota | Quota as % of p25 | Quota as % of canonical max |
|---|---|---|---|---|---|---|---|---|
| 1 | 46 | 66 | 73 | 114 | 68 | 46 | 70% | 68% |
| 2 | 57 | 74 | 88 | 108 | 84 | 52 | 70% | 62% |
| 3 | 25 | 87 | 103 | 137 | 103 | 70 | 80% | 68% |
| 4 | 63 | 96 | 112 | 147 | 132 | 77 | 80% | 58% |
| 5 | 89 | 116 | 128 | 191 | 149 | 93 | 80% | 62% |
| 6 | 69 | 115 | 127 | 175 | 127 | 98 | 85% | 77% |
| 7 | 90 | 117 | 141 | 201 | 147 | 99 | 85% | 67% |
| 8 | 80 | 128 | 155 | 206 | 155 | 109 | 85% | 70% |
| 9 | 90 | 136 | 154 | 226 | 190 | 116 | 85% | 61% |
| 10 | 42 | 156 | 171 | 264 | 189 | 133 | 85% | 70% |

No round hit the canonical cap this time (p25 ≤ canonical in every round), so
every quota is exactly pct × p25. The cap is what guarantees the shipped run
is winnable; it binds only when a round's field is stronger than the run.

## Order Book state at round 8 (from calibration phase 2a)

After 7 rounds played, round 8 about to start:

| Buyer | Kind | Mult | Age |
|---|---|---|---|
| PROF. FINCH | HIGH_VALUE | ×1.40 | 7 rounds old |
| MR. HAWK | HIGH_VALUE | ×1.40 | 7 rounds old |
| MR. VULTURE | VOWEL_START | ×1.47 | 6 rounds old |
| MS. RAVEN | ENDS_S | ×1.71 | 3 rounds old |
| DR. ORIOLE | LONG_6 | ×2.00 | new |

## Order Book state at round 10 — MARKET CLOSE (from calibration phase 2a)

After 9 rounds played, round 10 about to start. The round-10 special-casing
replaces the book with 5 fresh HIGH VALUE orders at ×2.00, distinct buyers:

| Buyer | Kind | Mult | Age |
|---|---|---|---|
| MS. RAVEN | HIGH_VALUE | ×2.00 | new |
| CAPT. LARK | HIGH_VALUE | ×2.00 | new |
| DR. ORIOLE | HIGH_VALUE | ×2.00 | new |
| MR. HAWK | HIGH_VALUE | ×2.00 | new |
| MS. KESTREL | HIGH_VALUE | ×2.00 | new |

The cover shot stages this round-10 state (9 rounds played, word BOLT formed,
not sold). Decay −5%/round, top-up to 5 orders — all consistent with the
round-8 book decayed twice, except the round-10 replacement, which is the
MARKET CLOSE rule, not decay.

## Cross-checks — every number in the shots against the run

| Number in a shot | Shot | What it is | Check against the run |
|---|---|---|---|
| COINS 1101 / 400 | 1-cover | Coins after round 9 | R9 ends at 1101 ✓ |
| ROUND 10 / 10 | 1-cover | The round in progress | R10 is the 10th of 10 ✓ |
| STREAK 9 · FILL STREAK 9 · +50% | 1-cover | Streaks after round 9 | R1–R9 all profitable and all filled → streak 9, fill streak 9 at the +50% cap ✓ |
| ORDER BOOK — MARKET CLOSE: only HIGH VALUE orders · QUOTA: earn ≥ 133 or MARGIN CALL | 1-cover | The round-10 header | Round 10 = MARKET CLOSE, all HIGH VALUE; QUOTAS[9] = 133 ✓ |
| 5× HIGH VALUE ×2.00 (MS. RAVEN, CAPT. LARK, DR. ORIOLE, MR. HAWK, MS. KESTREL) | 1-cover | The round-10 book | Matches the calibration round-10 book exactly ✓ |
| LAST SALE: BRAVING +190 coins (×2.00 CAPT. LARK, +16 streak, +58 fill) | 1-cover | R9's sale, total earned | R9: round(58 × 2.00) = 116 + 16 + 58 = 190 ✓ |
| BRAVNG ▼ cheaper · 19 letters ▲ pricier | 1-cover | R9's price moves | BRAVING sold: B, R, A, V, N, G dropped (6 letters); I was at the 1-coin floor so it could not drop; the other 19 letters rose ✓ (6 + 19 + 1 floored = 26) |
| BOLT 36 coins — BELOW QUOTA 133 | 1-cover | The word formed in round 10 | B 11 + O 5 + L 7 + T 5 + length bonus 8 = 36 ✓; 36 < 133 → below quota (red) ✓; BOLT value 36 < HIGH_VALUE_MIN 40, so it fills no order — shown without a ×2 ✓ |
| PASS — fresh hand (2 coins) | 1-cover | The pass fee | REFRESH_FEE = 2 ✓ |
| buys left this round: 3 | 1-cover | The per-round buy limit | MAX_BUYS_PER_ROUND = 3 ✓ |
| ON TRACK — 1101/400, 1 round left, need 0 more | 1-cover | Progress line | 400 − 1101 < 0 → 0 more; 10 − 9 = 1 round left ✓ |
| 4106 WORDS — 3 to 8 letters, grown from 1297 hand-picked words | 2-howto | The word list claim | WORD_COUNT 4,106, BASE_COUNT 1,297 ✓ |
| 9 rules · WIN — Reach 400 coins in 10 rounds. Round 10 is the MARKET CLOSE: only HIGH VALUE orders. · word values +6/+8/+10/+12/+14/+16 | 2-howto | The rules panel | TARGET_COINS 400; ROUNDS 10; LENGTH_BONUS 2 per letter (3 letters +6 … 8 letters +16) ✓; rules 6–9 name the Order Book (×2, −5%/round), the quota + margin call, the Advisor (SURVIVAL PICK + MARKET FIX), and the fill streak (+10%/level, max +50%) ✓ |
| QUIZ pays 33 · QUIT pays 25 · ZIT pays 20 | 3-choice | The three Advisor picks from hand Q U I Z C A T | QUIZ = Q 10 + U 3 + I 2 + Z 10 + length bonus 8 = 33 ✓; QUIT = Q 10 + U 3 + I 2 + T 2 + length bonus 8 = 25 ✓; ZIT = Z 10 + I 2 + T 2 + length bonus 6 = 20 ✓ |
| ✗ below the quota 46 (all three picks) | 3-choice | The round-1 quota check | QUOTAS[0] = 46; no pick meets it without buying first — the honest teaching state ✓ |
| COINS 50 / 400 · ROUND 1 / 10 | 3-choice | The staged choice scene (a fresh game, round 1) | Start coins 50, target 400, round 1 of 10 ✓ |
| CLOSING BELL — FINAL LEDGER · YOU WIN — 1271 coins · target 400 · 10 rounds · 10 words sold | 4-end | The receipt headline | Final 1271, target 400, 10 rounds, 10 words sold; end screen titled CLOSING BELL — FINAL LEDGER (MARKET CLOSE) ✓ |
| Best word: BRAVING (+58) · Best streak: 10 · Best fill streak: 10 | 4-end | The receipt's bests | R9 BRAVING value 58; streak reached 10 after R10; fill streak 10 after R10 ✓ |
| R6 EMPTIED +127 (×2.00, +10 streak, +39 fill, quota 98) → 651 · R7 KNOWS +147 (×2.00, +12, +45, quota 99) → 778 · R8 WHISPERS +155 (×2.00, +14, +47, quota 109) → 929 · R9 BRAVING +190 (×2.00, +16, +58, quota 116) → 1101 · R10 CLIMBED +189 (×2.00, +18, +57, quota 133) → 1271 | 4-end | Attempt history (last 5 sales) | Matches the round-by-round table above exactly ✓ |

No number in any shot contradicts another, and no shot contradicts the
title. The cover and the end are two frames of the same run: the cover is
round 10 in progress (1101 coins, streak 9, last sale BRAVING), the end is
the same run finished (1271 coins, won).

## Shot files

| Shot | File | Size | SHA-256 |
|---|---|---|---|
| 1-cover | screenshots/1-cover.jpg | 154,148 B | 3a1b7a4c3370f662861511d7b83c34552a958b6a6887ab2d3747bcf700841eb8 |
| 2-howto | screenshots/2-howto.jpg | 118,901 B | 94c0906e5470b80f7c663a935decdb218d9a35305fe60e22df40d294202ced1d |
| 3-choice | screenshots/3-choice.jpg | 88,316 B | 6a1991ef10a792122dfc9551821e6171726deab8c5c78e6b2706f459fcfc0383 |
| 4-end | screenshots/4-end.jpg | 91,561 B | edd0bfcc3d5b6c9b31d67895821aa1104a7a719de0095d65d103f889640d2c5b |

All four under the 256 KiB cap.
