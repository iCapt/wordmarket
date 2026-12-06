# WORDMARKET v3.6 — Number Ledger

**Run seed:** 20261203. **Run:** the greedy autopilot game (one consistent run —
`tools/probe.mjs` P4, `tools/calibrate.mjs` phase 2a, and the four `?shot=` scenes
in `game/src/shots.js` all play the same policy from the same seed, so every
number below comes from that single run). **Head:** v3.6 internal (unpushed,
unsubmitted; v3.5 was killed on G2, v2 stands at `01a2406c` / `d74b40b`).
The staged session adds one Blitz game from the same seed (see "The career
totals") — every number below still comes from the autopilot playing the real
rules from seed 20261203, and the standard run is the same run as before.
**Title (written LAST, from this verified build):** NOT YET WRITTEN — the v3.6
title is written at submit packaging from this ledger. The v2 title
("WORDMARKET — 26 letters, 4,106 words, 10 rounds: buy low, sell words high,
fill the Order Book") is superseded; its numbers 26 / 4,106 / 10 still hold,
but the target is now 1,000 (not 400) and the canonical run is 1,288 (not
1,271).

**v3.6 (Sun 6 Dec ~11:40–15:30 WITA, this build — H3, Advisor removal):**
the Advisor is GONE in every form — no panel, no COMPARE button, no SURVIVAL
PICK / MARKET FIX tags, no quota check mark, no reveal fee, no hint naming
the best word (`world.js`: `advisorPicks` → `greedyPick`, a single best
candidate computed by the autopilot only, never shown; `revealTags` deleted;
`ACTION_COMPARE` / `ACTION_REVEAL` unbound; `drawCompare` deleted). The
forecast (cost + remaining margin + hazard) stays — information, not an
answer. The 26 per-tile sparklines are RESTORED (probe P31 inverted) — p2
blamed the v3.5 cut for the C4 loss ("the actual game surface is a
spreadsheet"). The economics CHANGE by exactly the saved fees: the autopilot
pays buys + patents only, so the canonical run is now **1,288 coins** (was
1,288: +50 = 10 saved reveal fees), cover coins **1,116** (was 1,071: +45 =
9 saved fees), Blitz **559** (was 559: +25 = 5 saved fees). Payouts, quotas,
words, hands and prices are UNCHANGED — the fee consumed no RNG, so the deal
stream is identical to v3.5. The seeded career moves too (seed 8 + the two
canonical games): **8 games, 5,930 coins, 3 wins, feats 22/24, medals 9/12**
(was 5,930 / 2 / 21 / 8 — seed Blitz 20261221 now WINS at 474, one coin
past the 450 target it missed by 1 in v3.5); the staged session totals
**10 games, 7,777 coins, 5 wins, feats 23/24, medals 9/12** (was 7,777 /
4 / 23 / 9). Win rate **27/50 at 1,000** (unchanged — the fee never decided
a win), median 1,095 (was 1,095). Probe **34/34** (P8/P12/P21/P31 rewritten
for greedy/no-Advisor/sparklines; P13/P14/P15/P17/P19/P22/P23/P25/P28/P30
re-numbered). Play-test + shots **49/49 PASS** (was 53/53 — the 9 Advisor
checks are gone, replaced by 5 no-Advisor checks: C opens nothing, no
reveal state, R costs nothing, round-2 C still nothing, the old COMPARE
spot opens nothing), 0 console exceptions. Shot SHAs updated below (all
four re-staged; cover/choice/end moved only by the new numbers +
sparklines, how-to by the new career numbers). Legibility 5/6+ on all four
shots at full size and 768×480 (how-to exemption stands).

## What changed vs v3.5 (all numbers below are v3.6)

- **Target 400 → 1,000** (P3). The canonical run still wins: 1,288 = +29%.
- **NO Advisor, no reveal fee** (P2, v3.6). The autopilot pays buys +
  patents only, so every round's `cost` is the buy cost alone and the
  canonical run ends 50 coins higher than v3.5 (1,288 vs 1,238: 10 saved
  reveal fees; 1,288 vs 1,271 v2: 50 saved fees, 17 back in net patent
  income since v3.3). Payouts, quotas, words, hands and prices are
  UNCHANGED — the fee consumed no RNG, so the deal stream is identical
  to v3.5. The greedy pick exists only as the reference strategy the
  autopilot plays in-engine, never as a player-facing recommendation.
- **Sale ticket** (P1): the cover now prints the round-9 sale's per-letter
  prices before → after, best-on-rack share, profit and quota margin.
- **Win rates** (50 seeds, quotas applied, no fee): greedy autopilot
  wins 27/50 at target 400 and **27/50 at target 1,000** (probe P13;
  `tools/measure-winrate.mjs`: survived 27/50, median final coins 1,095,
  min 211, max 1,329). The P3 fallback (<40% at 1,000) did NOT fire.
  **Blitz (v3.4 Phase B): wins 29/50 at target 450** (probe P23;
  `tools/calibrate-blitz.mjs`: median final coins 507, min 211, max 580;
  wins 29/50 at 400, 26/50 at 500, 6/50 at 550). The Blitz P3-style
  fallback (<40%, 20/50) did NOT fire.
- **Letter Patent (B3, v3.3):** patent a letter after selling a word, price
  = the letter's current price, max 3 held, +1 coin per later sale whose
  price move raises it. Canonical book: H/A/L at 1 coin each (spent 3,
  income 20, net +17) — see "The Letter Patent" below.
- **Blitz mode (v3.4 Phase B):** a second mode — 5 rounds, target 450,
  quotas [46, 52, 70, 77, 77] (calibrated, see "The Blitz mode" below).
  Canonical Blitz run (seed 20261203, autopilot): **559 coins, won** —
  HEAVIER 68, FALSEST 84, CYCLED 103, EQUIPS 132, DRAGONED 164 (round 5
  is the MARKET CLOSE: fresh ×2.00 HIGH VALUE book). Rounds 1–4 play
  identically to the standard run; only round 5 diverges.
- **Feats 12 → 24, medals 6 → 12, persistent career (v3.5 Phase A):**
  the canonical standard run earns **21/24 feats** and **7/12 medals**;
  the seeded career (8 real autopilot games) totals **5,930 coins, 3
  wins, feats 22/24, medals 9/12**; the staged session (seed 8 + Blitz
  + standard) totals **7,777 coins, 5 wins, feats 23/24, medals 9/12**
  — see "The feats", "The medals" and "The career totals" below. The
  mode is selectable on the how-to (M key or the mode cards) and badged
  on the cover masthead and the end screen.

## Title numbers (Appendix B.3)

| Number (as in title) | Shot # | Element (what/where in the shot) | Source (run seed + run id) | Verified |
|---|---|---|---|---|
| 26 | 1-cover | The market grid: 26 letter cells, A–Z, each with a price, a ▲/▼ move arrow and a per-tile sparkline (v3.6: the sparklines are RESTORED — the v3.5 cut is reversed; the D6 index sparkline on the end screen stays) | seed 20261203, greedy autopilot run | yes — P1: 26/26 letters present; P31: tile sparkline markers present, index sparkline present |
| 4,106 | 2-howto | "4106 WORDS — 3 to 8 letters, grown from 1297 hand-picked words." | seed 20261203 (the list is seed-independent data) | yes — DATA: 4,106 words, tiers 275/762/866/929/894/380, 0 malformed, 0 duplicates, 0 wrong-tier; BASE_COUNT 1,297 |
| 10 | 1-cover, 2-howto, 4-end | "ROUND 10 / 10" (cover header) · "Reach 1000 coins in 10 rounds" (howto) · "10 rounds" in the end receipt | seed 20261203, greedy autopilot run | yes — P4: roundsPlayed=10 |

Zero contradictions: no title number appears with a different value anywhere
in the dossier, and no shot contradicts a title number. The v2 title's "400
coins" is superseded — the cover, howto and end screen all carry 1,000 now.
The README is rewritten from this verified build (target 1,000, canonical
1,288, no Advisor). Blitz's "5 rounds" and "450 coins" are NOT
title numbers: the title is written from the standard canonical run, and
the how-to WIN line is mode-dependent (standard: "Reach 1000 coins in 10
rounds"; Blitz: "Reach 450 coins in 5 rounds").

## The one run, round by round (seed 20261203, greedy autopilot)

Payout = round(value × order mult) + streak bonus (+2 per streak level,
streak counted before the sale: +0 on the first fill, +2 on the second, …)
+ fill bonus (fill rate × round(value × mult): +10% on the 1st consecutive
fill, +20% on the 2nd, …, capped at +50% from the 5th). Cost is the
receipt's `cost` field: the letters bought that round ONLY — the Advisor
and its 5-coin reveal fee are gone in v3.6 (P2), so the autopilot pays
buys + patents and nothing else. PatInc is
the patent income credited at that round's sale (+1 per patented letter
the sale did NOT use, so it rose); PatCost is the patents bought after
that round's sale (each at the letter's price after the sale moved it).
The history row's `profit` (and the ticket's) is payout − cost — the
patent flows ride below it: PatInc lands in coins at the sale, PatCost
leaves after it. Opening hand EVIAREE, 50 coins. Every sale fills a live
Order Book order.

| Round | Word sold | Value | Order mult | Streak bonus | Fill bonus | Payout | Quota | Cost (buys + fee) | PatInc | PatCost | Coins after | Filled order |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | HEAVIER | 31 | ×2.00 | +0 | +6 (10%) | 68 | 46 | 3 | 0 | 1 (H) | 115 | DR. ORIOLE |
| 2 | FALSEST | 34 | ×2.00 | +2 | +14 (20%) | 84 | 52 | 6 | 1 (H) | 1 (A) | 193 | MS. WREN |
| 3 | CYCLED | 38 | ×2.00 | +4 | +23 (30%) | 103 | 70 | 13 | 2 (H,A) | 1 (L) | 284 | MS. KESTREL |
| 4 | EQUIPS | 45 | ×2.00 | +6 | +36 (40%) | 132 | 77 | 13 | 3 (H,A,L) | 0 | 405 | MS. RAVEN |
| 5 | DRAGONED | 52 | ×1.80 | +8 | +47 (50%) | 149 | 93 | 12 | 2 (H,L) | 0 | 544 | DR. ORIOLE |
| 6 | EMPTIED | 39 | ×2.00 | +10 | +39 (50%) | 127 | 98 | 15 | 3 (H,A,L) | 0 | 659 | MS. KESTREL |
| 7 | KNOWS | 45 | ×2.00 | +12 | +45 (50%) | 147 | 99 | 20 | 3 (H,A,L) | 0 | 789 | MS. KESTREL |
| 8 | WHISPERS | 47 | ×2.00 | +14 | +47 (50%) | 155 | 109 | 4 | 2 (H,L) | 0 | 942 | DR. ORIOLE |
| 9 | BRAVING | 58 | ×2.00 | +16 | +58 (50%) | 190 | 116 | 18 | 2 (H,L) | 0 | 1116 | CAPT. LARK |
| 10 | CLIMBED | 57 | ×2.00 | +18 | +57 (50%) | 189 | 133 | 19 | 2 (H,L) | 0 | 1288 | MS. RAVEN |

Patent cost timing (why the coinsAfter column still closes): a patent is
bought AFTER its round's sale, so the sale's own coinsAfter is recorded
before the cost lands — the cost comes out of the coins carried into the
next round. Check R1→R2: 115 − 1 (H) − 6 (R2 cost) + 84 (R2 payout) + 1
(R2 PatInc) = 193 ✓. R2→R3: 193 − 1 (A) − 13 + 103 + 2 = 284 ✓. R3→R4:
284 − 1 (L) − 13 + 132 + 3 = 405 ✓. Every later round has PatCost 0, so
coinsAfter = previous − cost + payout + PatInc directly.
Arithmetic closes: 50 start + 1,344 total payout + 20 patent income −
123 total cost (buys only, no fee) − 3 patent spent = **1,288 coins,
won, 10 words sold, best word BRAVING (+58), best sale BRAVING (+190),
best streak 10, best fill streak 10, 10 rounds played.** (P4, P13, P19,
calibration phase 2a, and the end shot all agree.) Round 5's mult is
×1.80, not ×2.00: the DRAGONED order had decayed twice (2.00 ×
0.95² = 1.805 → shown ×1.80). R5/R8 PatInc is 2, not 3: DRAGONED contains
A and WHISPERS contains H — a patented letter that was sold falls and
pays nothing that round; R9's PatInc is 2 for the same reason (BRAVING
contains A).

## The FAIL run (seed 20261203, base-value player — ignores the Order Book)

| Round | Word | Value | Mult | Payout | Quota | Coins |
|---|---|---|---|---|---|---|
| 1 | VIE | 15 | ×1.00 | 15 | 46 | 65 — **margin call, run ends** |

The margin call fires because 15 < 46. Unchanged from v2: the base-value
player never consults the greedy pick, so no fee is paid — and it never
patents (the run ends on round 1, before any patent window). This is the
proof the quota bites and the Order Book matters: the same seed, the same
hand, a player who sells the best base-value word instead of the greedy
order-filling pick loses on round 1. Field check (50 seeds, quotas applied):
greedy autopilot wins 27/50 at target 400, 27/50 at target 1,000;
base-value player margin-calls 50/50 (median round 1).

## Quota calibration sheet (`tools/calibrate.mjs`, 50 seeds)

Unchanged from v2 — the quotas were NOT recalibrated (P3 changes the
target, not the quotas). quota[r] = pct[r] × 25th percentile of the round's
max greedy-autopilot payout over 50 seeds (pct 70% rounds 1–2 teach, 80%
rounds 3–5, 85% rounds 6–10), capped at the canonical run's own max for
the round so the shipped run is always winnable. "Quota as % of canonical"
is the instruction's theoretical-max reading: the best ×2 word from that
round's market state in the shipped run. The measured payouts INCLUDE the
fill-streak bonus — the theoretical max for the quota sheet is the
autopilot's max payout with the bonus. Round 10's quota is the highest of
the run by the MARKET CLOSE floor (max(measured[10], quota[9]), capped at
canonical[10]); the floor did NOT fire this run — measured round 10 (133)
already exceeds round 9 (116). A full monotonic floor was tried and
REJECTED (it raised round 8 to 105 while the canonical run's round-8 max
was 67, breaking winnability, in the 2,057-word calibration).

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

## The Blitz mode (v3.4 Phase B) — 5 rounds, target 450

Calibrated by `tools/calibrate-blitz.mjs` (same method as the standard
quotas, against the real price table + ×2 economy, greedy autopilot,
50 seeds). Rounds 1–4 of a Blitz game play identically to a standard
game — same deal stream, same policy — so their measured p25
reproduces the standard quotas exactly ([46, 52, 70, 77]); round 5 is
the MARKET CLOSE finale (a fresh ×2.00 HIGH VALUE book), so its quota
is measured from 5-round games: field p25 44, canonical 164 →
measured 37, floored up to **77** by the MARKET CLOSE floor
(max(measured, quota[4]), capped at the canonical 164) — quotas never
decrease. The round-5 field is bimodal (min 30, p25 44, median 143,
max 191): a hand that spells no HIGH VALUE word (value ≥ 40) earns
little even at ×2, which is why the p25 is low and the floor binds.
Target 450 is set from the 50-seed final-coins distribution with the
Blitz quotas applied (min 211, p25 421, median 507, max 580): wins
29/50 at 400, **29/50 at 450**, 26/50 at 500, 6/50 at 550 — 450 is
the ~50% point, matching the standard target's 27/50 at 1,000.

### The canonical Blitz run (seed 20261203, greedy autopilot)

Same policy as the standard run; rounds 1–4 are the standard run's
first four rounds (same words, same payouts, same costs — the patent
timing is identical too). Round 5 diverges: the MARKET CLOSE deals a
fresh ×2.00 HIGH VALUE book, so DRAGONED pays ×2.00 (164) where the
standard round 5 paid ×1.80 (149).

| Round | Word sold | Value | Order mult | Streak bonus | Fill bonus | Payout | Quota | Cost (buys + fee) | PatInc | PatCost | Coins after | Filled order |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | HEAVIER | 31 | ×2.00 | +0 | +6 (10%) | 68 | 46 | 3 | 0 | 1 (H) | 115 | DR. ORIOLE |
| 2 | FALSEST | 34 | ×2.00 | +2 | +14 (20%) | 84 | 52 | 6 | 1 (H) | 1 (A) | 193 | MS. WREN |
| 3 | CYCLED | 38 | ×2.00 | +4 | +23 (30%) | 103 | 70 | 13 | 2 (H,A) | 1 (L) | 284 | MS. KESTREL |
| 4 | EQUIPS | 45 | ×2.00 | +6 | +36 (40%) | 132 | 77 | 13 | 3 (H,A,L) | 0 | 405 | MS. RAVEN |
| 5 | DRAGONED | 52 | ×2.00 | +8 | +52 (50%) | 164 | 77 | 12 | 2 (H,L) | 0 | 559 | MS. RAVEN |

Arithmetic closes: 50 start + 551 total payout + 8 patent income −
47 total cost (buys only, no fee) − 3 patent spent = **559 coins,
won, 5 words sold, best word DRAGONED (+52), best sale DRAGONED
(+164), best streak 5, best fill streak 5, 5 rounds played** (P23,
P24, calibration phase 2). Patent book H/A/L at 1 coin each (spent 3,
income 8, net +5 — R5 pays 2: DRAGONED contains A, so A falls and
pays nothing). Without patents the run ends at 554. Round 5's fill
bonus is +52 (50% of the ×2.00 base 104), not +47 as in the standard
run's ×1.80 round 5.

### Blitz quotas, measured (50 seeds, quotas zeroed)

| Round | Field min | Field p25 | Field median | Field max | Canonical max | Quota |
|---|---|---|---|---|---|---|
| 1 | 46 | 66 | 73 | 114 | 68 | 46 |
| 2 | 57 | 74 | 88 | 108 | 84 | 52 |
| 3 | 25 | 87 | 103 | 137 | 103 | 70 |
| 4 | 63 | 96 | 112 | 147 | 132 | 77 |
| 5 | 30 | 44 | 143 | 191 | 164 | 77 (measured 37, MARKET CLOSE floor) |

## Order Book state at round 8 (from calibration phase 2a)

After 7 rounds played, round 8 about to start. Unchanged from v2 (the fee
consumes no RNG):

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

## The sale ticket (P1) — round 9, the cover's ticket

The cover stages round 10 in progress, so the ticket shows the LAST sale
(round 9, BRAVING). All values from `lastSale` (probe P14 verifies the
golden per-letter prices). **v3.4:** the ticket is a 64px two-line strip
(was a 112px four-row slip) — line 1 the sale, line 2 the arithmetic;
the "BEST ON THIS RACK WAS BRAVING +190" line is CUT (redundant with
"YOU TOOK 100% OF IT": the best sale IS this sale, bestPayout still
verified by P14); the portrait is 40×40 on line 1 (was 48×48 on Row B).

| Ticket row | Text | Check against the run |
|---|---|---|
| Header | SALE TICKET · ROUND 9 · BRAVING — SOLD TO CAPT. LARK (line 1) | Round 9's sale ✓ |
| Buyer | SOLD TO CAPT. LARK | R9 filled CAPT. LARK ✓ |
| Dominant | YOU TOOK 100% OF IT | Best on the rack was BRAVING +190; the sale IS the best (autopilot sells the survival pick) → 190/190 = 100% ✓ |
| Per-letter | B 13→11 · R 2→1 · A 4→2 · V 11→9 · I 1→1 · N 4→2 · G 9→7 | Prices before the R9 sale → after (SELL_DROP 2, floored at 1: R 2→1 is a 1-drop, I 1→1 floored) ✓ |
| Maths | +190 · ×2.00 order · +16 streak · +58 fill · profit +172 | 116 + 16 + 58 = 190 ✓; profit 190 − 18 cost (buys only, no fee) = 172 ✓ |
| Quota | 190 vs QUOTA 116 · +74 OVER | 190 − 116 = 74 ✓ |
| Stamps | SOLD · FILLED ×2 | An order filled (CAPT. LARK ×2.00) ✓ |
| Patents on the ticket | PATENTS H® A® L® · +18 (line 2, right) + ® stamps on the H/A/L market tiles | Patents held after 9 rounds: H/A/L at 1 each (spent 3); income earned through round 9 = 18 (R2 1 + R3 2 + R4 3 + R5 2 + R6 3 + R7 3 + R8 2 + R9 2) ✓; the R9 sale itself paid PatInc 2 (H and L rose; A was in BRAVING, so it fell and paid nothing) ✓ |
| Portrait | CAPT. LARK's portrait, 40×40, right of "SOLD TO CAPT. LARK" (line 1) | `game/assets/portraits/capt-lark.png` v3, 37.4 KB, loaded before the shot was painted (`__shotPortraits` 8/8) ✓ — see "Portraits" below |

The round-10 sale (CLIMBED, end screen's last sale) has the same shape:
C 8→6 · L 7→5 · I 1→1 · M 10→8 · B 11→9 · E 2→1 · D 4→2, best 100%,
profit +170 (189 − 19).

## The Letter Patent (B3, v3.3) — the canonical patent book

Rule: patent a letter after selling a word; the price is the letter's
CURRENT price (after the sale moved it), printed on the PATENT button;
+1 coin at each later sale whose price move raises that letter (it was
not in the sold word, so it rose by 1 — a letter at the 20-coin cap pays
nothing that round); max 3 held; a letter patents once. The autopilot
patents the cheapest unpatented letter of the word just sold when its
price ≤ 3 and the round ≤ 8 (at least two sales remain to earn it back).

| Patent | Bought after | Cost | Rounds it was paid for (the sale did not use it, so it rose) | Total |
|---|---|---|---|---|
| H | R1 HEAVIER (H 3→1) | 1 | R2, R3, R4, R5, R6, R7, R9, R10 (not R8 — WHISPERS contains H) | 8 |
| A | R2 FALSEST (A 1→1) | 1 | R3, R4, R6, R7, R8, R10 (not R5/R9 — DRAGONED and BRAVING contain A) | 6 |
| L | R3 CYCLED (L 3→1) | 1 | R4, R5, R6, R7, R8, R9 (not R10 — CLIMBED contains L) | 6 |

8 + 6 + 6 = **20 income**, cross-checked against the history PatInc
column round by round: R2 1 (H), R3 2 (H,A), R4 3 (H,A,L), R5 2 (H,L),
R6 3 (H,A,L), R7 3 (H,A,L), R8 2 (A,L), R9 2 (H,L), R10 2 (H,A) = 20 ✓.
Net: spent 3, income 20, **+17**; the canonical run is 1,288 with
patents vs 1,271 without (P19; the no-patent figure is the v2
canonical run, reproduced by the scratch sim `/tmp/sim-patent.mjs` —
scratch, not part of the build). The autopilot's rule (cheapest
unpatented letter of the sold word, price ≤ 3, round ≤ 8) never binds
on the canonical run — every candidate costs 1 — and the 50-seed win
rate with patents is 27/50 at 1,000 (vs 26/50 without), median 1,095
(vs 1,035): patents are net-positive, not a tax on the run.

## Portraits (Tier 3, v3.3) — wiring evidence

Source: the 8 QC'd portraits in `game/assets/portraits/` (quantized
palette PNG, 295,430 bytes total; QC report
`hidden_files/wordmarket-v3-portrait-qc/qc-report-2026-12-06.md` — all 8
PASS, GLM pick stands; Fernando has not replied as tiebreaker). Files:
dr-oriole v2 34.3 KB · ms-raven v2 35.0 KB · capt-lark v3 37.4 KB ·
ms-kestrel v1 35.2 KB · mr-vulture v1 39.2 KB · ms-wren v2 34.7 KB ·
mr-hawk v1 34.5 KB · prof-finch v2 38.2 KB.

- **Where they appear:** exactly one slot — the sale ticket's buyer row
  (v3.4: line 1 of the two-line strip, 40×40, immediately right of
  "SOLD TO {buyer}", paper-edge frame; was Row B, 48×48). The cover
  shot shows CAPT. LARK (the round-9 buyer). Order
  Book thumbnails were DELIBERATELY NOT drawn: the cover was just
  de-overpacked in v3.2, and a 32px thumbnail inside a 44px card would
  re-crowd it.
- **Pipeline:** `render.js` loads all 8 as `Image` assets from relative
  paths (`assets/portraits/<file>.png`, resolved against
  `game/index.html`) — the same path works under `serve.ts` dev AND in
  the bundled submission (`main.ts` copies `game/` wholesale, so the
  relative layout is preserved).
- **Fallback (mandatory, verified):** an image that fails (or has not
  loaded yet) simply does not draw — the ticket stays the existing
  typography-only version. `tools/fallback-test.mjs` blocks every
  portrait request (CDP Fetch.failRequest): live game starts and plays,
  cover shot stages, 0 console exceptions, `__shotPortraits` 0/8 loaded
  8/8 failed, and the fallback cover screenshot
  (`/tmp/wm3-fallback-cover.jpg`) shows the clean typography ticket
  with no gap and no broken-image box.
- **Determinism:** staged shots await `renderer.portraitsReady` (all 8
  settled, loaded or failed) before the first paint — no race between
  image load and screenshot. Evidence: two consecutive `shots.mjs`
  runs produce byte-identical SHAs for all four shots; every shot
  reports `__shotPortraits` loaded 8/8, failed none.

## The FINAL LEDGER (v3.2, P4 + D6) — end screen, all from the receipt

**Market index (D6, probe P16):** mean of the 26 letter prices after each
round (opening + after each sale), 11 points: 4.192, 4.692, 5.154, 5.615,
6.038, 6.269, 6.769, 7.192, 7.538, 7.846, 8.154 — printed start **4.2**,
end **8.2** (one decimal). Rising every round (each sale drops its letters
by 2 but raises the other 19 by 1).

**Closing prices (P4):** the last `priceHistory` entry (after the round-10
sale), with the move vs the opening prices. Row 1 (A–M): A 3▲ · B 9▲ ·
C 6▲ · D 2▼ · E 1· · F 11▲ · G 8▲ · H 7▲ · I 1▼ · J 18▲ · K 13▲ · L 5▲ ·
M 8▲. Row 2 (N–Z): N 3▲ · O 6▲ · P 6▲ · Q 17▲ · R 2▼ · S 3▲ · T 6▲ ·
U 10▲ · V 10▲ · W 8▲ · X 18▲ · Y 11▲ · Z 20▲. (D 2▼ / I 1▼ / R 2▼ are the
CLIMBED letters sold in round 10; E 1· floored at 1, no move.)

**Per-round quota bars (P4, probe P17):** payout / quota per round —
68/46, 84/52, 103/70, 132/77, 149/93, 127/98, 147/99, 155/109, 190/116,
189/133. All 10 payouts beat their quota (every bar green, every bar
above the dashed quota line; the tallest bars R5 149/93 and R9 190/116
hit the 1.6× cap).

**Last sales (P4, probe P17):** R1 HEAVIER +68 → 115 · R2 FALSEST +84 → 193 · R3 CYCLED +103 → 284 · R4 EQUIPS +132 → 405 · R5 DRAGONED +149 → 544 · R6 EMPTIED +127 → 659 · R7 KNOWS +147 → 789 · R8 WHISPERS +155 → 942 · R9 BRAVING +190 → 1116 · R10 CLIMBED +189 → 1288. Same rows as the
round-by-round table above (left column R1–R5, right column R6–R10).
The → coinsAfter values are the v3.6 figures (v3.5: 110/183/269/385/519/629/754/902/1071/1238 with the reveal fee); payouts and quotas are unchanged.

**Tape headline (D1, v3.2):** "BRAVING +190 — CAPT. LARK PAYS ×2" — the
last sale's word + payout + buyer + multiplier, all from `lastSale`.
Before any sale the headline reads "THE MARKET OPENS — 26 LETTERS ·
10 ROUNDS" (26 letters, 10 rounds — the title numbers).

## The feats (P15, v3.5 Phase A: 12 → 24) — canonical run 21/24

Every new feat is a genuinely distinct axis (documented in config.js):
a fill-streak level, a crash depth, a buy count, a no-pass run, a Blitz
win, an order-kind count, a round-1 patent, a buy price, a double-letter
word, a vowel-start word, a sale size, a HIGH VALUE fill. No feat is a
trivial split of another. Each is a real condition in world.js
(`featsFor`), covered by probe P15 (all/none fixtures + canonical
standard + canonical Blitz + cover state) and P32 (the new tracking
fields ride the receipt: passes, maxBuysInRound, maxBuyPrice,
kindsFilled, deflation, patentedRound1).

| Feat | Canonical standard | Evidence |
|---|---|---|
| 200+ SALE | NO | Best sale BRAVING +190 < 200 |
| STREAK ×5 | YES | Best streak 10 |
| 3 FILLS | YES | 10 orders filled |
| NO MARGIN CALL | YES | Won, never margin-called |
| 7-LETTER WORD | YES | BRAVING (7), WHISPERS (8), DRAGONED (8) |
| BOUGHT CRASHED | YES | Bought a letter below its base price (tracked in `buyLetter`) |
| 8-LETTER WORD | YES | DRAGONED (8), WHISPERS (8) |
| 10 FILLS | YES | 10 orders filled (every round) |
| 3 PATENTS | YES | H/A/L held (spent 3) |
| PATENT +20 | YES | Patent income 20 |
| CLEAN SHEET | YES | All 10 payouts ≥ their quota |
| 2× QUOTA SALE | NO | Best multiple 189/133 = 1.42× (R9 190/116 = 1.64×) |
| FILL STREAK ×5 | YES | Best fill streak 10 |
| CRASH 10+ | YES | A sold word's letters deflated ≥ 10 in total (canonical deflations up to 23, BRAVING) |
| MAX BUYS ×3 | YES | 3 letters bought in a round (every round) |
| NO PASS | YES | Won with 0 passes |
| BLITZ WIN | NO | A standard game, not a Blitz win |
| 4 ORDER KINDS | YES | DOUBLE, LONG_6, HAS_K, HIGH_VALUE filled (kindsFilled) |
| PATENT ROUND 1 | YES | H patented after round 1 |
| BIG BUY 10+ | YES | A letter bought at ≥ 10 coins (canonical max buy price 13) |
| DOUBLE LETTER | YES | A sold word with a repeated letter (FALSEST, WHISPERS, CLIMBED) |
| VOWEL START | YES | A sold word starting with a vowel (EQUIPS, EMPTIED) |
| 150+ SALE | YES | BRAVING +190, WHISPERS +155, CLIMBED +189 |
| HIGH-VALUE FILL | YES | A HIGH VALUE order filled (round 10, MARKET CLOSE) |

End screen: **FEATS 21/24** (200+ SALE, 2× QUOTA SALE and BLITZ WIN
grey). Cover (round 10 in progress, not yet won): **FEATS 16/24** —
STREAK ×5, 3 FILLS, 7-LETTER WORD, BOUGHT CRASHED, 8-LETTER WORD, 3
PATENTS, FILL STREAK ×5, CRASH 10+, MAX BUYS ×3, 4 ORDER KINDS,
PATENT ROUND 1, BIG BUY 10+, DOUBLE LETTER, VOWEL START, 150+ SALE,
HIGH-VALUE FILL (NO MARGIN CALL, 10 FILLS, PATENT +20, CLEAN SHEET,
200+ SALE, 2× QUOTA SALE, NO PASS and BLITZ WIN are all still unearned
at 9 rounds). The canonical Blitz game earns **20/24** on its own —
the standard game's list plus DOUBLE_QUOTA (DRAGONED +164 vs quota 77
= 2.13×) and BLITZ_WIN, minus FILLS_10, PATENT_20 and KINDS_4 (5
fills, 8 patent income, 3 kinds in 5 rounds).

## The medals (v3.5 Phase A, C5: 6 → 12) — canonical run 7/12

The milestone set: the big career moments, not the replay feats. Each
medal is a real condition in world.js (`medalsFor`), covered by probe
P22 (all/none fixtures + canonical standard + canonical Blitz). The six
new medals are milestones on distinct axes: a 1,500-coin game, a Blitz
win, an 8-streak, a 15+ crash, all 6 order kinds, a 250-coin sale. The
last two of the aspirational pair (PLATINUM_1500, SALE_250) are earned
rarely and honestly — the autopilot's best sale over 50 seeds is 264
and its best final is 1,329, so neither is padding.

| Medal | Canonical standard | Evidence |
|---|---|---|
| 1,000-COIN GAME | YES | Won at 1,288 coins |
| FULL PATENT BOOK | YES | H/A/L held (3/3) |
| 10-STREAK | YES | Best streak 10 |
| 10 FILLS | YES | 10 orders filled |
| 200-COIN SALE | NO | Best sale BRAVING +190 < 200 |
| SURVIVOR | YES | Won, never margin-called |
| 1,500-COIN GAME | NO | Best final 1,288 < 1,500 |
| BLITZ CHAMPION | NO | A standard game, not a Blitz win |
| 8-STREAK | YES | Best streak 10 |
| CRASH KING | YES | A sold word's letters deflated ≥ 15 (BRAVING 23) |
| ALL 6 KINDS | NO | 4 kinds filled (DOUBLE, LONG_6, HAS_K, HIGH_VALUE) — VOWEL_START and ENDS_S never filled |
| 250-COIN SALE | NO | Best sale 190 < 250 |

End screen: **MEDALS 7/12** (session union — see below). The canonical
Blitz game earns **4/12** on its own (FULL PATENT BOOK, SURVIVOR, BLITZ
CHAMPION, CRASH KING; no 1,000-coin game at 559, no 10-streak at 5, no
10 fills in 5 rounds, no 200 sale at 164, no 1,500 game, no 8-streak,
only 3 kinds, no 250 sale).

## The career totals (v3.5 Phase A, C5) — the seeded career + the staged session

**The seeded career** is 8 REAL autopilot games, played in-engine by
`tools/seed-career.mjs` and written as receipts to
`game/data/career.json` (82,140 bytes, SHA-256
`1667f5964df226edb21fcefa3a0fa44f8fd90c5c1a7f7dab0d58b7c69c5a386a`,
byte-identical across two generator runs). The seeds are distinct from
the run seed 20261203, so the session never double-counts them. Every
figure below is re-verifiable: probe P29 replays all 8 seeds and
compares the receipts byte-for-byte to the file. Nothing is invented —
including the losses: three standard games margin-called (20261211 lost
on a round-10 margin call, WAGES +44 vs quota 133, DESPITE 1,154 coins
— the quota bites even above target), one Blitz game finished below
the 450 target without a margin call (438 — 12 coins short is still a
loss), one Blitz game margin-called on round 4 (OUTS +65 vs quota 77).
Seed Blitz 20261221 WINS at 474 — in v3.5 it lost by one coin (449).

| Seed | Mode | Coins | Won? | Best sale | Best word | Feats | Medals |
|---|---|---|---|---|---|---|---|
| 20261211 | standard | 1,154 | NO — margin call R10 | ZIPPING +182 | ZIPPING (+58) | 16/24 | 4/12 |
| 20261212 | standard | 320 | NO — margin call R4 | PORKY +91 | PORKY (+35) | 6/24 | 1/12 |
| 20261213 | standard | 1,199 | YES | VIOLETS +180 | VIOLETS (+54) | 20/24 | 8/12 |
| 20261214 | standard | 782 | NO — margin call R8 | DITCHING +151 | DITCHING (+50) | 16/24 | 2/12 |
| 20261215 | standard | 1,247 | YES | BROWNIES +186 | BROWNIES (+56) | 20/24 | 7/12 |
| 20261221 | blitz | 474 | YES | LANTERNS +131 | CLOAKING (+43) | 17/24 | 3/12 |
| 20261222 | blitz | 438 | NO — below 450 | EQUALS +134 | EQUALS (+42) | 12/24 | 1/12 |
| 20261223 | blitz | 316 | NO — margin call R4 | GIVES +87 | GIVES (+32) | 6/24 | 1/12 |

Seeded totals: **8 games, 5,930 coins** (standard 4,702 + Blitz
1,228), **3 wins** (2 standard + 1 Blitz), patent income 86, best sale
BROWNIES +186, best word ZIPPING (+58), best streak 10, best fill
streak 10, best score 1,247. Feats union **22/24** — only SALE_200 (no
seed game sold ≥ 200; best 186) and DOUBLE_QUOTA (no seed sale ≥ 2× its
quota) are unearned; BLITZ_WIN is earned by seed Blitz 20261221 (474).
Medals union **9/12** — GOLD_1000, FULL PATENT BOOK, 10-STREAK, 10 FILLS,
SURVIVOR, 8-STREAK, CRASH KING, ALL 6 KINDS (the KIND_COLLECTOR comes
from 20261213, the only seed game to fill all 6 kinds) and BLITZ
CHAMPION (from seed Blitz 20261221); missing 200-COIN SALE,
1,500-COIN GAME, 250-COIN SALE.

**The staged session** is the seed 8 + the two canonical games from
run seed 20261203 (Blitz 559, then standard 1,288) — TEN games total.
Probe P25 recomputes every figure from the ten receipts and checks the
arithmetic, and rebuilds the session twice for determinism. The live
game's career is seed + localStorage + this visit's games, merged the
same way (`careerFromReceipts`, probe P28); the staged shots show the
seed only, so a fresh kit run renders the same screens.

| Career figure | Value | Check |
|---|---|---|
| Games | 10 | Seed 8 + Blitz + standard |
| Coins earned | 7,777 | 5,930 (seed) + 559 (Blitz) + 1,288 (standard) |
| Wins | 5 | Seed 3 + Blitz 1 + standard 1 |
| Patent income | 114 | 86 (seed) + 8 (Blitz) + 20 (standard) |
| Best sale | BRAVING +190 | max(BROWNIES +186, DRAGONED +164, BRAVING +190) |
| Best word | ZIPPING (+58) | max(ZIPPING +58, BRAVING +58) — TIE, and ZIPPING wins it by coming first in the seed order (`careerFromReceipts` keeps the first maximum) |
| Best streak | 10 | max(seed 10, 5, 10) |
| Best fill streak | 10 | max(seed 10, 5, 10) |
| Best score | 1,288 | max(1,247, 559, 1,288) |
| Feats (union) | 23/24 | Seed 22/24 ∪ Blitz 20/24 ∪ standard 21/24 — the seed Blitz game supplies BLITZ_WIN, the canonical Blitz game supplies DOUBLE_QUOTA, the canonical standard game supplies nothing new over the seed; only 200+ SALE is unearned in any game (best sale 190) |
| Medals (union) | 9/12 | Seed 9/12 ∪ Blitz 4/12 ∪ standard 7/12 — the seed Blitz game supplies BLITZ CHAMPION; only 200-COIN SALE, 1,500-COIN GAME and 250-COIN SALE are unearned in any game (best sale 190, best final 1,288) |
| Per-mode | standard 6 games / 5,990 coins / 3 wins / best 1,288; Blitz 4 games / 1,787 coins / 1 win / best 559 | Seed standard 5/4,702/2/1,247 + canonical 1,288; seed Blitz 3/1,228/0/474 + canonical 559 |

The end screen's best book is the session's too: **GAME #10**, best
sale BRAVING +190, best word ZIPPING (+58), best fill streak 10, best
score 1,288 coins.

## Cross-checks — every number in the shots against the run

| Number in a shot | Shot | What it is | Check against the run |
|---|---|---|---|
| COINS 1116 / 1000 | 1-cover | Coins after round 9 — v3.6: 1071 + 45 saved reveal fees (9 rounds × 5); green ink on the paper masthead | R9 ends at 1116 (v3.5 1071; the +45 is the 9 saved reveal fees — see "What changed vs v3.5") ✓ |
| ROUND 10 / 10 | 1-cover | The round in progress — v3.2: paper ink on the masthead | R10 is the 10th of 10 ✓ |
| STREAK 9 · FILL STREAK 9 · +50% · FEATS 16/24 | 1-cover | Streaks after round 9 + live feats — v3.2: two header lines, not three (fill streak + feats merged into one right-aligned line); the twist subtitle line is cut (it lives on the how-to + Advisor); v3.5 Phase A: 24 feats, so the cover shows 16/24 | R1–R9 all profitable and all filled → streak 9, fill streak 9 at the +50% cap ✓; FEATS 16/24 = STREAK ×5, 3 FILLS, 7-LETTER WORD, BOUGHT CRASHED, 8-LETTER WORD, 3 PATENTS, FILL STREAK ×5, CRASH 10+, MAX BUYS ×3, 4 ORDER KINDS, PATENT ROUND 1, BIG BUY 10+, DOUBLE LETTER, VOWEL START, 150+ SALE, HIGH-VALUE FILL (NO MARGIN CALL, 10 FILLS, PATENT +20, CLEAN SHEET, 200+ SALE, 2× QUOTA SALE, NO PASS, BLITZ WIN all still unearned at 9 rounds) ✓ |
| STANDARD · 10 ROUNDS (masthead, left second line) | 1-cover | The mode badge (v3.4 Phase B) — secondary, under WORDMARKET, clear of COINS and of the right column; the cover's one dominant decision stays the formed word | The staged cover is the standard game: 10 rounds ✓; a Blitz cover would read BLITZ · 5 ROUNDS (verified live, `?mode=blitz`) ✓ |
| ORDER BOOK — MARKET CLOSE · QUOTA: earn ≥ 133 or MARGIN CALL | 1-cover | The round-10 header — v3.2: shortened (the cards say HIGH VALUE ×2.00; the round number lives in the masthead) | Round 10 = MARKET CLOSE, all HIGH VALUE; QUOTAS[9] = 133 ✓ |
| 5× HIGH VALUE ×2.00 (MS. RAVEN, CAPT. LARK, DR. ORIOLE, MR. HAWK, MS. KESTREL) | 1-cover | The round-10 book | Matches the calibration round-10 book exactly ✓ |
| SALE TICKET rows (see the ticket table above) | 1-cover | R9's sale, total earned | All rows verified in the ticket table ✓ |
| BOLT — 54 coins · 79 SHORT OF QUOTA 133 | 1-cover | The word formed in round 10 — v3.4: the cover's one dominant decision, printed at large scale (88px tiles, "54 coins" 36px, "79 SHORT OF QUOTA 133" 52px red, SELL 240×88) + subline "BOLT worth 36 · +18 streak · SELL it and the margin is called — or buy a letter to fix the word" | CORRECTION vs v3.2/v3.3, which printed the word VALUE ("36 coins — BELOW QUOTA 133"): the sale actually pays 54 — value 36 (B 11 + O 5 + L 7 + T 5 + length bonus 8) + 18 streak bonus (profitable: 36 > roundCost 0, streak 9), so the margin-call gap is 133 − 54 = 79, not 97. Verified in-engine (`payoutFor('BOLT', …) = {value 36, bonus 18, payout 54}`, quota 133). Either way the sale is below quota (red) ✓; BOLT value 36 < HIGH_VALUE_MIN 40, so it fills no order — shown without a ×2 ✓ |
| QUOTA 133 — FINAL ROUND · [gold bar full] · 1116 / 1000 | 1-cover | D3 thermometer footer | Round 10's quota is 133; bar = 1116/1000, full (over target) ✓ |
| Ticker tape (bottom): BRAVING +190 — CAPT. LARK PAYS ×2 · A 2▼ B 11▼ G 7▼ N 2▼ R 1▼ V 9▼ C 8▲ D 4▲ … | 1-cover | D1 tape — v3.2: opens on the headline lead item (last sale as news), then the dropped letters first | Headline = R9 sale word +190, buyer CAPT. LARK, ×2.00 ✓; dropped letters (BRAVING's B,R,A,V,N,G — I floored at 1, no arrow) first in red ▼, then the 19 risen in green ▲ ✓ |
| PATENTS H® A® L® · +18 (ticket line 2, right) · ® on the H/A/L market tiles · PATENTS FULL — 3 HELD (button) | 1-cover | B3 patent state, visible (v3.3; v3.4: the patents line moves to the ticket strip's line 2) | Patents held after 9 rounds H/A/L at 1 each; income through R9 = 18; 3 held = max, so the button prints PATENTS FULL ✓; the ® stamps sit on the H (6), A (2) and L (7) tiles ✓ |
| CAPT. LARK portrait, 40×40, right of "SOLD TO CAPT. LARK" | 1-cover | Tier 3 portrait slot (v3.3; v3.4: 40×40 on the ticket strip's line 1, was 48×48 on Row B) | `game/assets/portraits/capt-lark.png` v3 (37.4 KB); 8/8 portraits loaded before the shot painted ✓; the fallback cover (assets blocked) is typography-only with no gap or broken box ✓ |
| PASS — fresh hand (2 coins) | 1-cover | The pass fee | REFRESH_FEE = 2 ✓ |
| buys left this round: 3 | 1-cover | The per-round buy limit | MAX_BUYS_PER_ROUND = 3 ✓ |
| Sold BRAVING for 190 coins — ticket above. | 1-cover | Feedback line | Short pointer; the arithmetic lives on the ticket now ✓ |
| Market tiles: letter + price + ® + ▲/▼ + per-tile sparkline | 1-cover | The v3.6 RESTORE — the 26 per-tile sparklines are back (v3.5 cut reversed: p2 blamed the cut for the C4 loss, "the actual game surface is a spreadsheet"); the tiles keep letter, price, patent ® and the move arrow; the D6 market-index sparkline on the end screen stays | Probe P31 asserts the tile-sparkline markers are present in `drawMarket` and the index sparkline is present in `drawEnd`; the dominant decision (SELL BOLT + 79 SHORT + 240×88 SELL) and the C4 identity (ticket, tape, portraits, thermometer) are untouched ✓ |
| 5 rules · MODE — STANDARD · 10 ROUNDS — press M to switch to BLITZ · 5 ROUNDS · WIN — Reach 1000 coins in 10 rounds. Round 10 is the MARKET CLOSE: only HIGH VALUE orders. · word values +6/+8/+10/+12/+14/+16 · WHAT STOPS YOU — 4 counter rows (D10, v3.3) | 2-howto | The rules panel — v3.2: printed as a paper notice (cream/green ink, NOTICE stamp); same text, same 5 rules; v3.3: the 4 counter rows print at 17px below CONTROLS (MARGIN CALL → SELL ONLY A WORD THAT MEETS THE QUOTA · 0 coins; ORDER DECAY → FILL IT THIS ROUND · letter buy; QUOTA PRESSURE → PATENT A CHEAP LETTER · its price; STREAK LOSS → SELL ONLY WHEN PAYOUT BEATS COST · 0 coins); v3.4 Phase B: the mode choice lives on this first screen (one line under the subtitle) and the WIN line + quota-pressure counter read the current mode's own numbers; v3.5 Phase A: the how-to IS the select screen — the career line + two clickable mode cards sit above the rules | TARGET_COINS 1000; ROUNDS 10; LENGTH_BONUS 2 per letter (3 letters +6 … 8 letters +16) ✓; rules 1–5: BUY, SPELL, SELL, ORDER BOOK (×2, −5%/round, fill streak +10%/level max +50%), QUOTA + NO ADVISOR (the player decides alone; the forecast shows cost + margin + hazard) ✓; D10 counters verified in world.js by probe P21 (the margin counter is the free payout-vs-quota read, decay 0.95, quota 133, unprofitable sale pays no streak bonus) ✓; the Blitz how-to (verified live, `?mode=blitz`) reads MODE — BLITZ · 5 ROUNDS, WIN — Reach 450 coins in 5 rounds, quotas rise to 77 ✓ |
| CAREER — 8 GAMES · 5,930 COINS EARNED · 3 WINS · 22/24 FEATS · 9/12 MEDALS · ▶ STANDARD · 10 ROUNDS — TARGET 1000 · QUOTAS RISE TO 133 · 5 GAMES · 2 WINS · BEST 1,247 · BLITZ · 5 ROUNDS — TARGET 450 · QUOTAS RISE TO 77 · MARKET CLOSE ROUND 5 · 3 GAMES · 1 WIN · BEST 474 | 2-howto | The select screen (v3.5 Phase A) — the career line + two mode cards, clickable (the current mode's card carries the ▶ marker and the green border); the title screen shows the same line and cards | The seed career, 8 games, 5,930 coins, 3 wins, feats 22/24, medals 9/12 (see "The career totals") ✓; standard split 5 games / 4,702 coins / 2 wins / best 1,247; Blitz split 3 games / 1,228 coins / 1 win / best 474 ✓; the cards switch mode without starting the game (play-test clicks both centres, 49/49) ✓; the staged shot shows the seed only — a fresh kit run renders the same screen (shots.mjs asserts `__shotCareer` 8 games, 5,930 coins) ✓ |
| 4106 WORDS — 3 to 8 letters, grown from 1297 hand-picked words | 2-howto | The word list claim | WORD_COUNT 4,106, BASE_COUNT 1,297 ✓ |
| NO ADVISOR — the hand QUIZ/CAT, no panel, no COMPARE button, no reveal | 3-choice | The staged choice scene (v3.6): the player decides alone; the forecast shows NEXT QUOTA 52 + the thermometer; the greedy pick is computed in the test only, never shown | QUIZ = Q 10 + U 3 + I 2 + Z 10 + length bonus 8 = 33 ✓; QUIT = Q 10 + U 3 + I 2 + T 2 + length bonus 8 = 25 ✓; ZIT = Z 10 + I 2 + T 2 + length bonus 6 = 20 ✓ — the three word values, verified in-engine (probe P15) ✓ |
| ✗ below the quota 46 (no hand word meets it) | 3-choice | The round-1 quota check, in the forecast | QUOTAS[0] = 46; no hand word meets it without buying first — the honest teaching state ✓ |
| COINS 50 / 1000 · ROUND 1 / 10 · NEXT QUOTA 52 · FEATS 0/24 | 3-choice | The staged choice scene (a fresh game, round 1) | Start coins 50, target 1000, round 1 of 10; next round's quota QUOTAS[1] = 52 ✓; a fresh game has earned 0 of 24 feats ✓ |
| CLOSING BELL — FINAL LEDGER · YOU WIN — 1288 coins · STANDARD · target 1000 · 10 rounds · 10 words sold | 4-end | The receipt headline — v3.2: drawn bell silhouette + BELL at 64px; the final-coins number 1288 is enlarged to 56px as the screen's dominant number; v3.4 Phase B: the win tail names the mode just played, and the sheet's top-right corner carries the mode badge (STANDARD · 10 ROUNDS) | Final 1288 (v3.5 1238 + 50 saved reveal fees), target 1000, 10 rounds, 10 words sold; end screen titled CLOSING BELL — FINAL LEDGER (MARKET CLOSE) ✓; mode STANDARD, 10 rounds ✓ |
| Best sale: BRAVING +190 · Best word: ZIPPING (+58) · Best streak: 10 · Best fill streak: 10 · GAME #10 · Best score: 1288 coins · PATENTS H® 1 A® 1 L® 1 · +20 patent coins | 4-end | The best book — v3.3 adds the patent book line; v3.4 Phase B: the book is the SESSION's; v3.5 Phase A: the session is TEN games (seed 8 + Blitz + standard), so the game number is #10 and the best word is ZIPPING, not BRAVING | Best sale = max payout (BRAVING 190); best word = max value — ZIPPING +58 ties BRAVING +58 and wins the tie by coming first in the seed order (seed game 20261211; `careerFromReceipts` keeps the first maximum) ✓; streaks 10/10; game #10 (staged session: seed 8, Blitz 9th, standard 10th); best score 1288; patents H/A/L at 1 each, income 20 (the standard game's book — the best book is the closing game's) ✓ |
| FEATS 21/24 (200+ SALE + 2× QUOTA SALE + BLITZ WIN grey, rest green ✓) · QUOTA MET stamp | 4-end | The twenty-four feats (v3.5 Phase A: four rows of six stamps, 26px on a 30px step — the v3.5 fix pass moved the 4th row up so its rotated boxes clear the CAREER line) + D2 stamp | See the feats table above; QUOTA MET stamps a won run ✓ |
| CAREER — 10 GAMES · 7,777 COINS EARNED · 4 WINS · FEATS 23/24 · BEST SALE BRAVING +190 | 4-end | The career band, line 1 (v3.5 Phase A) — the session's totals: seed 8 + Blitz + standard | 5,930 + 559 + 1,288 = 7,777 ✓; 5 wins ✓; feats union 23/24 (only 200+ SALE unearned — the seed Blitz game supplies BLITZ_WIN, the canonical Blitz game supplies DOUBLE_QUOTA) ✓; best sale BRAVING +190 ✓ |
| MEDALS 9/12 — ★ 1,000-COIN GAME · ★ FULL PATENT BOOK · ★ 10-STREAK · ★ 10 FILLS · 200-COIN SALE · ★ SURVIVOR · 1,500-COIN GAME · ★ BLITZ CHAMPION · ★ 8-STREAK · ★ CRASH KING · ★ ALL 6 KINDS · 250-COIN SALE | 4-end | The career band, line 2 (v3.5 Phase A) — the medal set, earned in green with a ★, unearned muted without one | 9/12: only 200-COIN SALE, 1,500-COIN GAME and 250-COIN SALE unearned in any game (best sale 190, best final 1,288) ✓; the seed Blitz game 20261221 supplies BLITZ CHAMPION; the KIND_COLLECTOR comes from seed game 20261213 ✓ |
| CLOSING PRICES A 3▲ B 9▲ … Z 20▲ · MARKET INDEX 4.2 → 8.2 · QUOTA bars 68/46 … 189/133 · LAST SALES R1 HEAVIER +68 → 115 … R10 CLIMBED +189 → 1288 | 4-end | The FINAL LEDGER body (v3.2, P4 + D6) — the old coins-over-rounds chart is retired; its arc is carried by the bars + last-sales "→ coinsAfter" | See "The FINAL LEDGER (v3.2)" section above; every figure recomputed from the receipt (probe P16/P17) ✓; the last-sales → coinsAfter values are the v3.3 patent-era figures ✓ |
| R6 EMPTIED +127 (×2.00, +10 streak, +39 fill, quota 98) → 659 · R7 KNOWS +147 (×2.00, +12, +45, quota 99) → 789 · R8 WHISPERS +155 (×2.00, +14, +47, quota 109) → 942 · R9 BRAVING +190 (×2.00, +16, +58, quota 116) → 1116 · R10 CLIMBED +189 (×2.00, +18, +57, quota 133) → 1288 | 4-end | Attempt history (last 5 sales) — v3.2: the full 10-sale table, short format (R6 EMPTIED +127 → 659 …), in the LAST SALES section; the mult/streak/fill/quota detail now lives in the quota bars | Matches the round-by-round table above exactly ✓ |

No number in any shot contradicts another, and no shot contradicts the
title. The cover and the end are two frames of the same run: the cover is
round 10 in progress (1116 coins, streak 9, last sale BRAVING), the end is
the same run finished (1288 coins, won).

## Shot files

| Shot | File | Size | SHA-256 |
|---|---|---|---|
| 1-cover | screenshots/1-cover.jpg | 171,510 B | 72d488ff1bc7fa80ed085349bf4a155b7b6b9d5ce5004e5741ebaafb9b7ce0f9 |
| 2-howto | screenshots/2-howto.jpg | 158,054 B | b789da1407c3250fba21bc631fd888bd1eeb08c2b8226b95f6c4d9e95ac2aafd |
| 3-choice | screenshots/3-choice.jpg | 132,614 B | ecb1a5ba52b614f59faca0057123acc3b74a74d08f465886145d123f29c584da |
| 4-end | screenshots/4-end.jpg | 152,668 B | ecb97ceaf8ff57eb1d57d7a9363bf94af4f2b137d5790fcf653796493de7e8de |

All four under the 256 KiB cap. Determinism: two consecutive `shots.mjs`
runs give byte-identical SHAs for all four shots (re-staged twice in this
build, same SHAs both times).
