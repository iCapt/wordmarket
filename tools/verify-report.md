# WORDMARKET — Verify Report

**Workdir:** `~/workspace/.scratch/makefun/word-game/` (local git only, not pushed).
**Bounty:** Build a Word Game People Want to Play — slug
`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`, FREE entry,
deadline Mon 7 Dec 2026 04:00 WITA. **Run seed:** 20261203.
**Kit:** level 94, build 322a753475b7 (read-only, not modified).
**Build GO:** Fernando, 3 Dec 2026 09:48 WITA.

## 1. D3 probe — `tools/probe.mjs` (Node 22.23.4), exit 0, 7/7 PASS

Run 3 Dec ~10:00 WITA, after the final word-list change (241 words).

| Check | Result | Detail |
|---|---|---|
| DATA word list | PASS | 241 words (tiers 50/52/45/39/30/25), 0 malformed, 0 duplicates, 0 wrong-tier |
| P1 market complete | PASS | 26/26 letters present, prices min 1 max 10 (range 1–20) |
| P2 word validation | PASS | Valid CAT accepted=true; "ZZZ" rejected with readable feedback; canSpell QUIZ-without-I=false; canSpell CAT=true |
| P3 sell moves the market | PASS | CAT sold for 13 (expected 13); coins 50 → 63; dropped 2 (CT); risen 23 letters |
| P4 full 10-round game | PASS | over=true, roundsPlayed=10, wordsSold=9 (history 9), coins=299, best=DOG 40, won=true |
| P5 determinism | PASS | Same seed identical=true; different seed differs=true; opening hand HORSEEE |
| D5 slice (one full round) | PASS | Bought A ok=true; sold HORSE for 21; round now 2; receipt line word=HORSE coinsAfter=70; market moved=yes |

**Scope is LOCKED** (all of P1–P5 pass; no re-scope to the C1-only
fallback was needed). The D5 slice gate (feasibility AND slice pass) is met.

**Fixes made during the probe (recorded, not silent):**
- `game/data/words.js` — 'BUTTER' (6 letters, wrong tier) → 'NETWORK' (7);
  'TOWER' (5 letters, wrong tier) → 'WINDOW' (6). Word list is now 241
  words (QUIZ + JAZZ added to TIER_4 for the choice shot).
- `game/src/world.js` — added a `roundsPlayed` counter (passes add no
  history entries, so the receipt must count rounds separately) and an
  opening-hand guarantee (the opening hand always spells ≥1 word).

## 2. Headless play-test — `tools/shots.mjs` (CDP, real input), 26/26 PASS

Real keyboard/mouse events in headless Chromium (Playwright Chromium 1255),
seed 20261203. Run 3 Dec ~10:05 WITA (after the final render fixes).

- Game handle exists; starts on the title; **zero console exceptions** on
  the title, during play, and on all four shot pages.
- Space starts the game; opening hand NFATKTW spells a word.
- Click buys the cheapest letter (A for 1: coins 50 → 49, hand 7 → 8).
- Clicks spell the word (ANT); Enter sells it (coins 49 → 60, round 2,
  history 1); the sale moved the market (dropped 2, risen 23).
- All four shots reached `window.__shotReady` and saved as JPEG, each
  ≤256 KiB.

## 3. Self-test — `main.ts` (Node 22.23.4, the grader runtime)

| Check | Result |
|---|---|
| main.ts runs twice, byte-identical output | PASS — `diff -r` on two `MAKEFUN_OUTPUT_DIR` runs: identical; `dossier.json` sha256 `ad052bb43ffe4e6b1336535d79c72f569ece39cce1c35e1180b94a6b6bc4b873` both runs; both exit 0; dossier.json 510,481 bytes |
| No eval / Function / cookie / network in `game/` | PASS — grep found none |
| 0 `rmSync(` in main.ts | PASS — 0 occurrences (uses `mkdirSync(outDir, { recursive: true })` only) |
| Absolute repoRoot idiom in main.ts | PASS — line 23: `fileURLToPath(new URL('.', import.meta.url))`; no `process.cwd()` and no relative paths (imports only) |
| Dossier builds | PASS — `buildDossier` writes `dossier.json` (cover 0, 4 images, schema, text); no refusal |

## 4. Screenshots — `screenshots/` (1280×720 JPEG, real renders, seed 20261203)

| File | Size | sha256 |
|---|---|---|
| `1-cover.jpg` | 113,024 bytes | `10dff5f9fad99fb474f380722475a9bb533bf0f425b2dde72118149e1ef4adb7` |
| `2-howto.jpg` | 94,739 bytes | `32517bfed267f9f9f86b1ebf5a60f86c15985b66c35491693ec8f7a0b885ff18` |
| `3-choice.jpg` | 73,130 bytes | `87986cfffabc370c3623ba0306e71b0e1f828e7600c3b61e6adb31edd729819d` |
| `4-end.jpg` | 73,282 bytes | `9b253bbe85895ff8facbf34accdb314b10d2422dbfbf7a935756b1f2d8b560f1` |

All four are ≤256 KiB and were captured from the game's own code
(`?shot=cover|howto|choice|end&seed=20261203`), not mockups.

## 5. Legibility (read at full size and at 768×480)

All four shots were read visually. Each one is readable at 768×480 and
states what it is in under 2 seconds:

- **Cover:** header (WORDMARKET · COINS 106 / 200 · ROUND 4 / 10 · STREAK 3)
  clean, no overlap; the 26-letter market with price-move arrows (E ▼, W ▼
  red; the rest ▲ green; T no arrow — it was already at the 1-coin floor);
  "LAST SALE: WET +19 coins (+4 streak) — WE ▼ cheaper · 23 letters ▲
  pricier"; the formed word KEY worth 23 coins with a SELL button; the hand
  (F M T F left after forming KEY); PASS / COMPARE / HOW TO PLAY buttons
  with their labels fully inside the buttons; the sale feedback; the
  "ON TRACK — 106/200 coins, 7 rounds left, need 94 more" line.
- **How-to:** the twist in one line, 5 numbered rules, the win line, the
  word-value table, "241 WORDS — 3 to 8 letters, hand-picked for this
  game.", and the controls — all inside the panel, nothing clipped.
- **Choice:** the compare panel shows CAT worth 13 vs QUIZ worth 33, each
  with its market consequence ("Floods C, A, T (they drop)." /
  "Floods Q, U, I, Z instead."), both fitting inside their cards; the
  closing line fits.
- **End:** "YOU WIN — target reached!" (green), the receipt headline
  (299 coins · target 200 · 10 rounds · 9 words sold), best word DOG (+40),
  best streak 8, and the attempt history (last 5 sales) — all legible.

**Legibility fixes applied after the first screenshot pass (recorded):**
- Removed the play-header subtitle ("buy low, sell words high") — it
  overlapped the COINS label.
- Widened the PASS button (300 → 350 px) and re-spaced COMPARE / HOW TO
  PLAY — the PASS label overflowed its button.
- Shortened the compare-panel notes so they fit inside their cards.
- Shortened the how-to CONTROLS line so it fits inside the panel.
- Removed a double `reset()` in `game/src/shots.js` `stageShot` — the
  world arrives freshly reset from `createWorld`, and a second reset
  consumed the RNG again, so the end shot came from a different run than
  P4 (it lost at 193 coins). After the fix the end shot is the same run
  as P4 (299 coins, won).
- Made the cover's LAST SALE line show the total earned (value + streak
  bonus) so it matches the sale feedback line ("+19 coins (+4 streak)"
  = "Sold WET for 19 coins (+4 streak bonus)").

## 6. Number ledger

`tools/number-ledger.md` — every title number → shot → element, one run
(seed 20261203), **zero contradictions**. Title numbers: 26 (market,
cover), 241 (word list, howto), 10 (rounds, cover/howto/end). The ledger
also carries the full round-by-round trace of the one run and a cross-check
of every number visible in the four shots (coins, rounds, streak, word
values, pass fee, buy limit, history lines) against that run.

## 7. Title (written LAST, from the verified build)

**"WORDMARKET — 26 letters, 241 words, 10 rounds: buy low, sell words
high, flood the market"**

Counted systems (≥3, every count true of the built game, every count
visible in the dossier): **26 letters** (the market, cover), **241 words**
(the hand-authored list, howto), **10 rounds** (cover/howto/end). The twist
is named ("flood the market") and the tagline is the game's own subtitle.

## 8. Known variances / residual risks

- **Player experience is UNVALIDATED** (no human playtest yet) — the
  headless play-test above is a scripted-input check, not a human.
- **The end shot's attempt history shows the last 5 sales only** (rounds
  5, 6, 7, 8, 10). Round 9 was a pass (bought T for 1, then passed for 2),
  so it has no sale line — that is correct, not a missing row.
- **The cover's hand shows 4 letters (F M T F)** — the other 3 are in the
  formed word KEY. That is the real mid-formation state, not a thin hand.
- **The choice shot stages a hand by hand** (Q U I Z C A T) so the two
  words the brief names are both on the table; its prices are the base
  prices of a fresh game (round 1, 50 coins).
- The `window.__wordmarket` handle in `game/src/main.js` is a read-only
  debug handle for the headless play-test and the parent's verify; it does
  not change the game.

## 9. What was NOT done (out of scope for this build)

- No GitHub repo created, no push, no bundle, no submit — the parent does
  that after Verify + Fernando's submit GO.
- No other entry's code was read; no word list was downloaded (the 241-word
  list is hand-authored in `game/data/words.js`).
- No CCLS gate / kit check run here — those are the parent's Verify step
  (the kit check needs the session transcripts bundle).
