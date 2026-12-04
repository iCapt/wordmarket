# WORDMARKET v2 — Verify Report

**Workdir:** `~/workspace/.scratch/makefun/word-game-v2/` (local git only, not
pushed). **Base:** v1 submitted commit `66c119a` (submission
`01a23a46-d167-70fb-9806-b6b3282310b1`, repo https://github.com/iCapt/wordmarket).
**Head:** `180ba98` (v2.9 final).
**Bounty:** Build a Word Game People Want to Play — slug
`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`, $100, 10 paid,
FREE entry, deadline Mon 7 Dec 2026 04:00 WITA. R2 cutoff Sat 5 Dec 2026 19:53
WITA. **Run seed:** 20261203.
**Kit:** level 94, on disk at `~/workspace/.scratch/makefun/wordgame-kit/`
(read-only, not modified, never re-downloaded).
**Build GO:** Fernando, 4 Dec 2026 12:41 ("Ok boleh di coba") + 12:59 ("Ok go!
Kali ini harus top 10"); budget amendment 14:14 (ceiling ~2–2.5 h, ~$20–25);
word-list firm target 3,000 (14:31).

## 1. Probe — `tools/probe.mjs` (Node 22.23.4), exit 0, 13/13 PASS

Run 4 Dec after the final word-list change (4,106 words) and the quota
recalibration ([46, 52, 70, 77, 93, 98, 99, 109, 116, 133]).

| Check | Result | Detail |
|---|---|---|
| DATA word list | PASS | 4,106 words (tiers 275/762/866/929/894/380), 0 malformed, 0 duplicates, 0 wrong-tier; BASE_COUNT 1,297 |
| P1 market complete | PASS | 26/26 letters present, prices min 1 max 10 (range 1–20) |
| P2 word validation | PASS | Valid CAT accepted=true; "ZZZ" rejected with readable feedback; canSpell QUIZ-without-I=false; canSpell CAT=true |
| P3 sell moves the market | PASS | CAT sold: value 13 (expected 13), mult ×1, payout 13 (expected 13); coins 50 → 63; dropped 2 (CT); risen 23 letters |
| P4 full 10-round game | PASS | over=true, roundsPlayed=10, wordsSold=10 (history 10), coins=1271, best=BRAVING 58, won=true |
| P5 determinism | PASS | Same seed identical=true; different seed differs=true; opening hand EVIAREE |
| D5 slice (one full round) | PASS | Buy H for HEAVIER ok=true; sold HEAVIER for 68; round now 2; receipt line word=HEAVIER coinsAfter=115; market moved=yes |
| P6 Order Book (fill ×2, decay, top-up) | PASS | Round 1 book: 3 orders, distinct buyers=true, kinds valid=true, mult ×2.00=true; KITE fill: ok=true (payout 42 = 2×19); decay: mult 1.90, book now 4 orders, round 2 |
| P7 margin call (sale + pass below quota) | PASS | Sell below quota ends run=true; pass below quota ends run=true; quota restored to 46 |
| P8 Advisor (3 picks, survival + market fix) | PASS | 1 picks (survival VIE +15, market fix (none)); spellable=true, sorted=true, formula=true, quota 46 |
| P9 bestBuyFor (one-away unlock, net beats sell-now) | PASS | Buy K unlocks QUICK (net 29 vs sell-now 14, price 6); 0 coins -> null |
| P10 fill streak (+10%/level, cap +50%, reset) | PASS | 6 fills: rates 10%/20%/30%/40%/50%/50%, best 6; miss resets=true; pass resets=true; quotas restored |
| P11 MARKET CLOSE (round 10: 5× HIGH VALUE ×2.00) | PASS | Round 10, 5 orders: MS. RAVEN HIGH_VALUE ×2.00 \| CAPT. LARK HIGH_VALUE ×2.00 \| DR. ORIOLE HIGH_VALUE ×2.00 \| MR. HAWK HIGH_VALUE ×2.00 \| MS. KESTREL HIGH_VALUE ×2.00 |

**Fixes made during the probe (recorded, not silent):**
- `game/data/words.js` — the 3,000-word push: 1,297 hand-authored bases
  (re-sorted into true length tiers; 10 duplicate bases removed — ARC, BOX,
  CAP, COW, CUP, EGG, FOX, TOOK, FULL, DULL; 2-letter stems DO/GO replaced
  by authored DOES/GOES/DOING/GOING) expand to 4,106 real words. New
  STRESS_DOUBLE rule (EQUIPPED, not EQUIPED; BEGINNING/FORGETTING filtered
  by the 8-letter cap); GROWN/SPOKE moved to NO_EXPAND (their -s/-ed/-ing
  forms were non-words: GROWNS, SPOKES…). 9 bad forms blocklisted.
- `tools/calibrate.mjs` — the full monotonic quota floor was REJECTED (it
  broke winnability at round 8 in the 2,057-word calibration: floor 105 vs
  canonical max 67). Replaced by a round-10-only floor (max(measured[10],
  quota[9]), capped at canonical[10]).
- `game/src/render.js` — cover legibility: the last-sale line overlapped the
  Order Book cards' buyer names. Cards shortened (52→48px), buyer line moved
  up and set at 15px, last-sale line moved to y=356. Verified at full size,
  at 3× magnification of the Order Book region, and downscaled to 768×432.

## 2. Play-test + screenshots — `tools/shots.mjs`, 30/30 PASS

Run 4 Dec on HEAD `180ba98` (after the legibility fix; probe re-run 13/13
after the fix). Live game opens, buys, sells, fills orders, no console
exceptions. Shots (seed 20261203, one consistent run):

| Shot | File | Size | What it stages |
|---|---|---|---|
| 1-cover | screenshots/1-cover.jpg | 154,148 B | Round 10 / MARKET CLOSE of the real run (9 rounds played, BOLT formed, not sold); 5× HIGH VALUE ×2.00; FILL STREAK 9 · +50% |
| 2-howto | screenshots/2-howto.jpg | 118,901 B | HOW TO PLAY: 9 rules (Order Book, quota, Advisor, fill streak), WIN line with MARKET CLOSE, 4106 WORDS claim |
| 3-choice | screenshots/3-choice.jpg | 88,316 B | Advisor open on hand Q U I Z C A T: QUIZ 33 / QUIT 25 / ZIT 20, all below quota 46 |
| 4-end | screenshots/4-end.jpg | 91,561 B | Full 10-round run: CLOSING BELL — FINAL LEDGER, YOU WIN 1271 coins |

All four under the 256 KiB cap. SHA-256 in `tools/number-ledger.md`.

## 3. Legibility — viewed at full size AND downscaled to 768×432

**PASS.** Cover: header (COINS 1101/400, ROUND 10/10, STREAK 9, FILL STREAK 9
· +50%), market grid with sparklines (green/red trend lines per tile), Order
Book header + 5 HIGH VALUE cards with buyer names, last sale on its own line
below the cards, formed BOLT "36 coins — BELOW QUOTA 133" (red), buttons,
feedback, ON TRACK — all readable, no overlap (the one overlap found — the
last-sale line crossing the buyer names — was fixed and re-verified, §1).
Howto: 9 rules, WIN, word values, "4106 WORDS — 3 to 8 letters, grown from
1297 hand-picked words", CONTROLS, Press SPACE — all inside the panel.
Choice: Advisor with 3 picks, two-line payout, quota ✗, footer in two lines.
End: "CLOSING BELL — FINAL LEDGER" (gold) + YOU WIN headline, history rows
R6–R10 with mult/streak/fill/quota, chart ledger with the target-400 line.
All history-line arithmetic verified by hand (see the number ledger).

## 4. Number ledger — `tools/number-ledger.md`

Zero contradictions. Title numbers 26 / 4,106 / 10 traced to shot + element.
Round-by-round WIN run (1,271 coins) and FAIL run (margin call round 1, VIE
+15 < 46) with buy costs from the receipt. Calibration sheet: quota = pct ×
p25 over 50 seeds, capped at the canonical max; the fill-streak bonus is
INCLUDED in the measured payouts (the theoretical max). Order Book at round 8
and at round 10 (MARKET CLOSE, 5× HIGH VALUE ×2.00). Every number in the
four shots cross-checked against the run (letter prices, dropped/floored/
risen counts, formed-word value, quotas, streaks).

## 5. Kit check — HEAD `180ba98`, Node 22.23.4, MAKEFUN_OFFLINE=1

`node <kit>/cli/makefun.mjs check --kit <kit> --repo . --commit 180ba98`

**4 passed, 1 failed, 14 skipped, 5 checked at submission.**
- PASS: competition_open, snapshot (27 files, 694,719 B), license_osi (MIT),
  entrypoint (main.ts node22).
- FAIL: transcripts_present — no transcripts uploaded; expected pre-bundle
  (the bundle is built by the parent at submit time; the builder must NOT
  bundle).
- Skips: strategy_note (not asked), committed_secret (no --dotenv), all
  transcript checks (no bundle).
- At submission (deferred, repo not pushed yet): repo_public, repo_owner,
  repo_created_after_open, commit_in_repo, duplicate_snapshot.

## 6. CCLS gate — PASS (run 3fa89f3f2f98)

`python3 ccls_gate.py check <workdir> --slug
u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01 --owner icapt
--repo wordmarket` — badge PASS (3 specific badge URLs 1× each, generic 0×),
rmsync PASS (0 rmSync in main.ts), relpath PASS, authorship PASS
(icapt/wordmarket), ledger PASS (no blocking UNKNOWN rows).

## 7. Title (written LAST, from this verified build)

"WORDMARKET — 26 letters, 4,106 words, 10 rounds: buy low, sell words high,
fill the Order Book". Counted systems: 26 letters (cover market grid), 4,106
words (howto), 10 rounds (cover/howto/end).

## 8. Delta statement (v1 → v2)

v1 was "WORDMARKET — 26 letters, 241 words, 10 rounds: buy low, sell words
high, flood the market" (R1: rank 1002/5,671, score 590296, NOT paid). v2 is
a concretely dominating rebuild, not a polish pass:
- **Order Book** — 3–5 live buyer orders; filling one pays ×2; unfilled
  orders decay −5%/round; the book tops up to 5. The sale is now a choice
  between orders, not a single price.
- **Per-round quotas + margin call** — every sale must earn the quota
  ([46…133], calibrated from 50 seeds) or the run ends. The FAIL run proves
  the quota bites: a base-value player margin-calls on round 1.
- **COMPARE → Advisor** — up to 3 candidate words per round with SURVIVAL
  PICK / MARKET FIX tags, payout formulas, order fills, and quota ✓/✗.
- **Fill streak** — consecutive filled orders pay +10%/level, capped +50%;
  the bonus is inside the quota calibration's theoretical max, and the
  canonical WIN run still meets every quota with it.
- **Word list 241 → 4,106 real words** (1,297 hand-authored bases,
  morphological expansion, every generated form reviewed, non-words
  blocklisted). The list covers every order kind in every round (Monte
  Carlo 300 hands with 3 buys: all kinds 300/300 except HIGH_VALUE 224/300).
- **MARKET CLOSE** — round 10 is the named finale: only HIGH VALUE orders,
  the highest quota of the run, end screen "CLOSING BELL — FINAL LEDGER".
- **Visible price history** — sparklines on every market tile; chart ledger
  on the end screen; flood feedback on every sale.
- **Howto rewritten** — the v1 howto described the old game; the v2 howto
  documents the Order Book, quotas, Advisor, fill streak, MARKET CLOSE, and
  the true 4,106-word count.
- Canonical WIN run: 1,271 coins (target 400), 10/10 rounds, every sale
  fills an order. v1's best run was 299 coins (target 200).

## 9. Known issues (not fixed, recorded)

- Pre-existing v1 soft-lock edge (coins < 2 + dead hand + unaffordable buys
  = stuck; the margin call makes passing fatal instead of merely stuck —
  practically unreachable since coins grow every round, noted not fixed).
- Player experience UNVALIDATED (no human playtest yet).
- TARGET_COINS stays 400 (deliberate non-change; the canonical run scores
  1,271 — optimal play crushes the target, same pattern as v1 299 vs 200).
- Ticker-tape was CUT: no ticker-tape existed in the P0 build and building
  one from scratch was the designated first cut (lowest-priority stretch).
- The full monotonic quota floor was tried and REJECTED (see §1) — rounds
  1–9 keep measured quotas, dips included; only round 10 is floored.
- The word list overshot the 3,000 firm target (4,106) — the overshoot is
  real words, verified form by form; no trimming was done because every
  form passed review.
