// WORDMARKET — the screenshot scenes behind ?shot=cover|howto|choice|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of rounds, steered by the reference autopilot (world.js
// autoplayRound: buy the letter that unlocks the best net payout, sell
// the greedy pick), so the frame is what a real game looks
// like and the same seed always gives the same frame. The choice scene
// stages one hand by hand (Q U I Z C A T) so the two words the brief
// names are both on the table.
import { WORDS } from '../data/words.js';
import { autoplayRound, bestBuyFor, bestWordFor, createWorld } from './world.js';
import { careerFromReceipts, seedReceipts } from './career.js';
import { createRandom } from './random.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// One round of autopilot: the reference strategy (buy to unlock, sell
// the greedy pick, pass only when the hand spells nothing).
function playRound(world) {
  autoplayRound(world);
}

function playRounds(world, count) {
  for (let i = 0; i < count && !world.state.over; i += 1) playRound(world);
}

/**
 * Set `world` to the named scene (cover, howto, choice or end; any other
 * name is the title) and return the screen to draw over it and the best
 * score to show. `seed` is the run
 * seed the world was created from: the end scene needs it to play the
 * Blitz game of the staged session from the same seed.
 */
export function stageShot(name, world, seed) {
  // No reset() here: the world arrives freshly reset (createWorld resets
  // in its constructor), and a second reset would consume the RNG again —
  // the shots would then come from a different run than the probe's P4
  // game, and the end shot would not be the one-run ledger.
  if (name === 'howto' || (name !== 'cover' && name !== 'choice' && name !== 'end')) {
    // v3.5 (Phase A): the title screen IS the select screen — it shows
    // the persistent career, and on a staged shot that is the SEED
    // career only (never localStorage: a fresh kit run must render the
    // same select screen). The live game merges the stored receipts on
    // top (main.js), so a played profile shows more games — real ones.
    return { screen: SCREEN_TITLE, best: 0, career: careerFromReceipts(seedReceipts(), [], []) };
  }
  if (name === 'choice') {
    // A hand that spells QUIZ (dear, high value), QUIT and CAT: the
    // consequential choice the brief names, shown with the full hand
    // and no Advisor — the player decides alone. Forming a word first
    // would shrink the hand and hide the choice.
    world.state.hand = ['Q', 'U', 'I', 'Z', 'C', 'A', 'T'];
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    // v3.5 (Phase A, C5): the staged session is TWO games from the one
    // seed — a Blitz game first, then the standard game this screen
    // closes — and the career band totals the PERSISTENT career: the
    // shipped seed (8 real autopilot games, tools/seed-career.mjs)
    // PLUS this session's two games. Both session games are played by
    // the real autopilot, in-engine, from the same seed, so the career
    // totals a career that was actually played: seed 5,930 + Blitz 559
    // + standard 1,288 = 7,777 coins, 10 games, 5 wins, feats 23/24,
    // medals 9/12 (probe P25 recomputes every figure). The end screen
    // itself is still the standard game's close — the same run the
    // cover shows in round 10 — so the cover and the end stay two
    // frames of one run; the Blitz game is the session's earlier game,
    // not a second end screen. The best book is the career's (game
    // #10, bests are the career maxima — best word ZIPPING +58 ties
    // BRAVING +58 and wins the tie by coming first in the seed).
    const blitzWorld = createWorld(createRandom(seed), 'blitz');
    playRounds(blitzWorld, 5);
    const blitzReceipt = blitzWorld.receipt();
    playRounds(world, 10);
    world.state.receiptData = world.receipt();
    const receipt = world.state.receiptData;
    const career = careerFromReceipts(seedReceipts(), [], [blitzReceipt, receipt]);
    return {
      screen: SCREEN_OVER,
      best: receipt.coins,
      bestBook: {
        games: career.games,
        bestSale: career.bestSale,
        bestWord: career.bestWord,
        bestValue: career.bestValue,
        bestFillStreak: career.bestFillStreak,
        bestScore: career.bestScore,
      },
      career,
    };
  }
  // cover: nine rounds played, then a word formed in round 10 — the
  // MARKET CLOSE (not yet sold), so the frame shows the climax of a real
  // 10-round run: the highest quota, the Order Book as five HIGH VALUE
  // orders at ×2.00, the fill streak at its +50% cap, and the last sale's
  // price arrows on the market. When the round-10 hand spells nothing,
  // buy the greedy unlock letter first, as a player would, and then
  // form the word.
  playRounds(world, 9);
  let best = bestWordFor(world.state.hand, world.state.prices, WORDS);
  if (best === null) {
    const buy = bestBuyFor(world.state.hand, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost, world.state.coins);
    if (buy !== null) {
      world.buyLetter(buy.letter);
      best = bestWordFor(world.state.hand, world.state.prices, WORDS);
    }
  }
  if (best !== null) {
    for (const letter of best.word) world.addLetter(world.state.hand.indexOf(letter));
  }
  return { screen: SCREEN_PLAY, best: 0 };
}
