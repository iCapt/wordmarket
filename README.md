# WORDMARKET — 26 letters, 4,106 words, 10 rounds to 1,000 coins: no Advisor, every sale is your call, fill the Order Book

[![WORDMARKET on make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![WORDMARKET rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/icapt/wordmarket/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![WORDMARKET reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/icapt/wordmarket/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A letter-market word game built for the [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) bounty on [make.fun](https://make.fun). You start with 50 coins and 7 letters. A market board shows 26 letters with prices that change every round. Buy letters, spell a word, sell it — and watch the market move.

**The twist:** selling a word FLOODS the market with its letters (their prices DROP next round) and makes the letters you did NOT use SCARCER (their prices RISE). A cheap word today is a dear word tomorrow, and the letters you skip get pricier while you wait. Buy low, sell words high — but every sale reshapes the market you have to buy from next.

**The Order Book:** each round, named buyers post live orders — a word kind they want, at a multiplier. Fill an order and the sale pays ×2; leave an order unfilled and it decays −5% a round. Every round also sets a quota: earn at least the quota or the run ends in a MARGIN CALL. The sale is now a choice between orders, not a single price.

**No Advisor (v3.6):** nothing pre-solves the core choice — no candidate list, no tags, no reveal. The player weighs every sale alone against the forecast (cost + remaining margin + hazard warning) and the quota. The greedy pick exists only as the reference strategy the autopilot plays in-engine, never as a player-facing recommendation. **Sparklines restored (v3.6):** the v3.5 density cut is reversed — every market tile again carries its price-history sparkline, so the market surface reads live instead of flat.

## The game

- **26 letters** on the market, each with a price (1–20) and a sparkline of its price history. Click a letter to buy it — at most 3 a round.
- **4,106 words** in the list, 3–8 letters, in 6 tiers — grown from 1,297 hand-authored bases by morphological expansion (every generated form reviewed, non-words blocklisted). Click your hand to spell a word, press ENTER to sell it. A word earns its letters' current prices plus a length bonus (+2 a letter).
- **10 rounds (Standard).** Reach **1,000 coins** by the end of round 10 to win. **Blitz mode:** 5 rounds, target 450, MARKET CLOSE on round 5.
- **Order Book:** 3 live orders in round 1, +1 a round, cap 5. Six order kinds (contains K / ends in S / 6+ letters / double letter / starts with a vowel / HIGH VALUE base > 40). Filling one pays ×2; unfilled orders decay −5%/round.
- **Quotas + margin call:** each round sets a quota (46, 52, 70, 77, 93, 98, 99, 109, 116, 133). A sale below the quota — or a pass below it — ends the run: MARGIN CALL, with the coins banked.
- **Fill streak:** consecutive filled orders pay +10% a level, capped at +50%.
- **Streak bonus:** a profitable sale grows your streak (+2 coins a streak level); a loss or a pass resets it.
- **Letter Patent:** after selling a word, patent one of its letters for its current price — every later sale whose price move raises it pays +1 coin. Max 3 held.
- **Pass / refresh:** press P (2 coins) for a fresh hand — the market drifts too.
- **MARKET CLOSE:** round 10 (Standard) / round 5 (Blitz) takes only HIGH VALUE orders at ×2.00, with the highest quota of the run (133 / 77). The end screen is the CLOSING BELL — FINAL LEDGER.
- **Persistent career:** every game is recorded; the select screen shows the seeded career (8 real autopilot games: 5,930 coins, 3 wins, 22/24 feats, 9/12 medals) and the end screen bands the session totals (10 games, 7,777 coins, 5 wins, 23/24 feats, 9/12 medals). 24 feats, 12 medals, each with a real earn condition.
- **End receipt:** coins, rounds, words sold, best word, best streak, best fill streak, and your attempt history.

**Win: reach 1,000 coins in 10 rounds (Standard) or 450 in 5 rounds (Blitz). Lose: finish short of target, or miss a quota.**

## Controls

- Click — buy a market letter / add a hand letter to your word / take a formed letter back
- ENTER — sell your word · BACKSPACE — undo a letter · P — pass (2 coins) · T — patent · M — switch mode (title screen) · H — how to play · SPACE — start / play again

## Play it

Vanilla JS + Canvas 2D, no engine, no build step, no network. Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` directly from the file system in a browser that allows ES modules from `file:` URLs.

Seeded and deterministic: `?seed=N` fixes the market and the hands, and the same seed replays the same game. The four screenshots in `screenshots/` are real renders of the game's own code (`?shot=cover|howto|choice|end&seed=20261203`), staged by `game/src/shots.js`. The verified run (seed 20261203) finishes at 1,288 coins — a win, best word BRAVING (+58), best sale BRAVING +190, best streak 10, best fill streak 10. The same seed played by base value alone (ignoring the Order Book) margin-calls on round 1 (VIE +15 < quota 46).

## Structure

```
main.ts                  — entry point (Node 22): copies game/ + screenshots/, writes dossier.json
game/index.html          — page, canvas, minimal HUD DOM
game/assets/portraits/   — 8 illustrated buyer portraits (with typography-only fallback)
game/data/career.json    — seeded career: 8 real autopilot games (5 standard + 3 Blitz)
game/data/prices.js       — the market: base prices, bag weights, price floor/ceiling
game/data/words.js       — the word list: 4,106 words, 3–8 letters, 6 tiers, grown from 1,297 hand-authored bases
game/src/config.js       — tuning (coins, rounds, target, bonuses, quotas, feats, medals, modes)
game/src/random.js       — seeded RNG (mulberry32)
game/src/world.js        — the rules, no DOM: market, hand, buy/form/sell, the twist, Order Book, quotas, streaks, patents, feats, medals, career totals, receipt
game/src/career.js       — the persistent career store (seed + stored + session, merged by receipt)
game/src/input.js        — keyboard + pointer input (commands only)
game/src/render.js       — canvas drawing: market (with per-tile sparklines), hand, formed word, buttons, sale ticket, how-to/select screen, receipt
game/src/shots.js        — the 4 screenshot scenes + the autopilot that plays them
game/src/main.js         — boot + the one loop (title / play / end)
tools/probe.mjs          — D3 feasibility probe (P1–P32 + D5), numeric pass/fail
tools/calibrate.mjs      — quota calibration over 50 seeds (pct × p25, capped at the canonical max)
tools/calibrate-blitz.mjs — Blitz quota/target calibration over 50 seeds
tools/measure-winrate.mjs — greedy autopilot win rate at 400 / 1,000 (Standard)
tools/seed-career.mjs    — regenerates game/data/career.json from the 8 recorded seeds
tools/shots.mjs          — headless play-test (real input) + screenshot capture
tools/fallback-test.mjs  — portrait fallback test (all 8 portraits blocked)
tools/number-ledger.md   — every title number → shot → element, one run (seed 20261203)
vendor/makefun-game.ts   — make.fun library (unmodified)
```

## License

MIT — see [LICENSE](LICENSE).
