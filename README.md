# WORDMARKET — 26 letters, 4,106 words, 10 rounds: buy low, sell words high, fill the Order Book

[![WORDMARKET on make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![WORDMARKET rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/icapt/wordmarket/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![WORDMARKET reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/icapt/wordmarket/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A letter-market word game built for the [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) bounty on [make.fun](https://make.fun). You start with 50 coins and 7 letters. A market board shows 26 letters with prices that change every round. Buy letters, spell a word, sell it — and watch the market move.

**The twist:** selling a word FLOODS the market with its letters (their prices DROP next round) and makes the letters you did NOT use SCARCER (their prices RISE). A cheap word today is a dear word tomorrow, and the letters you skip get pricier while you wait. Buy low, sell words high — but every sale reshapes the market you have to buy from next.

**The Order Book:** each round, named buyers post live orders — a word kind they want, at a multiplier. Fill an order and the sale pays ×2; leave an order unfilled and it decays −5% a round. Every round also sets a quota: earn at least the quota or the run ends in a MARGIN CALL. The sale is now a choice between orders, not a single price.

## The game

- **26 letters** on the market, each with a price (1–20) and a sparkline of its price history. Click a letter to buy it — at most 3 a round.
- **4,106 words** in the list, 3–8 letters, in 6 tiers — grown from 1,297 hand-authored bases by morphological expansion (every generated form reviewed, non-words blocklisted). Click your hand to spell a word, press ENTER to sell it. A word earns its letters' current prices plus a length bonus (+2 a letter).
- **10 rounds.** Reach **400 coins** by the end of round 10 to win.
- **Order Book:** 3 live orders in round 1, +1 a round, cap 5. Six order kinds (contains K / ends in S / 6+ letters / double letter / starts with a vowel / HIGH VALUE base > 40). Filling one pays ×2; unfilled orders decay −5%/round.
- **Quotas + margin call:** each round sets a quota (46, 52, 70, 77, 93, 98, 99, 109, 116, 133). A sale below the quota — or a pass below it — ends the run: MARGIN CALL, coins drain to 0.
- **Fill streak:** consecutive filled orders pay +10% a level, capped at +50%.
- **Streak bonus:** a profitable sale grows your streak (+2 coins a streak level); a loss or a pass resets it.
- **Advisor:** press C to see up to 3 candidate words your hand can spell, each tagged SURVIVAL PICK or MARKET FIX, with payout formulas, order fills, and quota ✓/✗ on the table.
- **Pass / refresh:** press P (2 coins) for a fresh hand — the market drifts too.
- **MARKET CLOSE:** round 10 takes only HIGH VALUE orders at ×2.00, with the highest quota of the run (133). The end screen is the CLOSING BELL — FINAL LEDGER.
- **End receipt:** coins, rounds, words sold, best word, best streak, best fill streak, and your attempt history.

**Win: reach 400 coins in 10 rounds. Lose: finish short of 400, or miss a quota.**

## Controls

- Click — buy a market letter / add a hand letter to your word / take a formed letter back
- ENTER — sell your word · BACKSPACE — undo a letter · P — pass (2 coins) · C — Advisor · H — how to play · SPACE — start / play again

## Play it

Vanilla JS + Canvas 2D, no engine, no build step, no network. Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` directly from the file system in a browser that allows ES modules from `file:` URLs.

Seeded and deterministic: `?seed=N` fixes the market and the hands, and the same seed replays the same game. The four screenshots in `screenshots/` are real renders of the game's own code (`?shot=cover|howto|choice|end&seed=20261203`), staged by `game/src/shots.js`. The verified run (seed 20261203) finishes at 1,271 coins — a win, best word BRAVING (+58), best streak 10, best fill streak 10. The same seed played by base value alone (ignoring the Order Book) margin-calls on round 1 (VIE +15 < quota 46).

## Structure

```
main.ts                  — entry point (Node 22): copies game/ + screenshots/, writes dossier.json
game/index.html          — page, canvas, minimal HUD DOM
game/src/config.js       — tuning (coins, rounds, target, bonuses, fees)
game/src/random.js       — seeded RNG (mulberry32)
game/data/prices.js       — the market: base prices, bag weights, price floor/ceiling
game/data/words.js       — the word list: 4,106 words, 3–8 letters, 6 tiers, grown from 1,297 hand-authored bases
game/src/world.js        — the rules, no DOM: market, hand, buy/form/sell, the twist, Order Book, quotas, streaks, receipt
game/src/input.js        — keyboard + pointer input (commands only)
game/src/render.js       — canvas drawing: market, hand, formed word, buttons, Advisor, how-to, receipt
game/src/shots.js        — the 4 screenshot scenes + the autopilot that plays them
game/src/main.js         — boot + the one loop (title / play / end)
tools/probe.mjs          — D3 feasibility probe (P1–P11), numeric pass/fail
tools/calibrate.mjs      — quota calibration over 50 seeds (pct × p25, capped at the canonical max)
tools/shots.mjs          — headless play-test (real input) + screenshot capture
tools/verify-report.md   — D3 log, self-test results, screenshot hashes, legibility notes
tools/number-ledger.md   — every title number → shot → element, one run (seed 20261203)
vendor/makefun-game.ts   — make.fun library (unmodified)
```

## License

MIT — see [LICENSE](LICENSE).
