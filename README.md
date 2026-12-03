# WORDMARKET — 26 letters, 241 words, 10 rounds: buy low, sell words high, flood the market

[![WORDMARKET on make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![WORDMARKET rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/icapt/wordmarket/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![WORDMARKET reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/icapt/wordmarket/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A letter-market word game built for the [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) bounty on [make.fun](https://make.fun). You start with 50 coins and 7 letters. A market board shows 26 letters with prices that change every round. Buy letters, spell a word, sell it — and watch the market move.

**The twist:** selling a word FLOODS the market with its letters (their prices DROP next round) and makes the letters you did NOT use SCARCER (their prices RISE). A cheap word today is a dear word tomorrow, and the letters you skip get pricier while you wait. Buy low, sell words high — but every sale reshapes the market you have to buy from next.

## The game

- **26 letters** on the market, each with a price (1–20). Click a letter to buy it — at most 3 a round.
- **241 words** in a hand-authored list, 3–8 letters, in 6 tiers. Click your hand to spell a word, press ENTER to sell it. A word earns its letters' current prices plus a length bonus (+2 a letter).
- **10 rounds.** Reach **200 coins** by the end of round 10 to win.
- **Streak bonus:** a profitable sale grows your streak (+2 coins a streak level); a loss or a pass resets it.
- **Pass / refresh:** press P (2 coins) for a fresh hand — the market drifts too.
- **Compare:** press C to see your word against the best alternative your hand can spell, with both coin values and both market consequences on the table (QUIZ 33 vs CAT 13 is the kind of choice that decides a round).
- **End receipt:** coins, rounds, words sold, best word, best streak, and your attempt history.

**Win: reach 200 coins in 10 rounds. Lose: finish short of 200.**

## Controls

- Click — buy a market letter / add a hand letter to your word / take a formed letter back
- ENTER — sell your word · BACKSPACE — undo a letter · P — pass (2 coins) · C — compare · H — how to play · SPACE — start / play again

## Play it

Vanilla JS + Canvas 2D, no engine, no build step, no network. Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` directly from the file system in a browser that allows ES modules from `file:` URLs.

Seeded and deterministic: `?seed=N` fixes the market and the hands, and the same seed replays the same game. The four screenshots in `screenshots/` are real renders of the game's own code (`?shot=cover|howto|choice|end&seed=20261203`), staged by `game/src/shots.js`. The verified run (seed 20261203) finishes at 299 coins — a win, best word DOG (+40), best streak 8.

## Structure

```
main.ts                  — entry point (Node 22): copies game/ + screenshots/, writes dossier.json
game/index.html          — page, canvas, minimal HUD DOM
game/src/config.js       — tuning (coins, rounds, target, bonuses, fees)
game/src/random.js       — seeded RNG (mulberry32)
game/data/prices.js       — the market: base prices, bag weights, price floor/ceiling
game/data/words.js       — the hand-authored word list: 241 words, 3–8 letters, 6 tiers
game/src/world.js        — the rules, no DOM: market, hand, buy/form/sell, the twist, rounds, streaks, receipt
game/src/input.js        — keyboard + pointer input (commands only)
game/src/render.js       — canvas drawing: market, hand, formed word, buttons, compare, how-to, receipt
game/src/shots.js        — the 4 screenshot scenes + the autopilot that plays them
game/src/main.js         — boot + the one loop (title / play / end)
tools/probe.mjs          — D3 feasibility probe (P1–P5 + D5 slice), numeric pass/fail
tools/shots.mjs          — headless play-test (real input) + screenshot capture
tools/verify-report.md   — D3 log, self-test results, screenshot hashes, legibility notes
tools/number-ledger.md   — every title number → shot → element, one run (seed 20261203)
vendor/makefun-game.ts   — make.fun library (unmodified)
```

## License

MIT — see [LICENSE](LICENSE).
