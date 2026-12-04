// WORDMARKET — the screenshot scenes behind ?shot=cover|howto|choice|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of rounds, steered by the reference autopilot (world.js
// autoplayRound: buy the letter that unlocks the best net payout, sell
// the Advisor's survival pick), so the frame is what a real game looks
// like and the same seed always gives the same frame. The choice scene
// stages one hand by hand (Q U I Z C A T) so the two words the brief
// names are both on the table.
import { WORDS } from '../data/words.js';
import { autoplayRound, bestBuyFor, bestWordFor } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// One round of autopilot: the reference strategy (buy to unlock, sell
// the survival pick, pass only when the hand spells nothing).
function playRound(world) {
  autoplayRound(world);
}

function playRounds(world, count) {
  for (let i = 0; i < count && !world.state.over; i += 1) playRound(world);
}

/**
 * Set `world` to the named scene (cover, howto, choice or end; any other
 * name is the title) and return the screen to draw over it, whether the
 * compare panel is open, and the best score to show.
 */
export function stageShot(name, world) {
  // No reset() here: the world arrives freshly reset (createWorld resets
  // in its constructor), and a second reset would consume the RNG again —
  // the shots would then come from a different run than the probe's P4
  // game, and the end shot would not be the one-run ledger.
  if (name === 'howto' || (name !== 'cover' && name !== 'choice' && name !== 'end')) {
    return { screen: SCREEN_TITLE, compare: false, best: 0 };
  }
  if (name === 'choice') {
    // A hand that spells QUIZ (dear, high value), QUIT and CAT: the
    // consequential choice the brief names, shown by the Advisor with
    // the full hand — forming a word first would shrink the hand and
    // leave the Advisor with one pick.
    world.state.hand = ['Q', 'U', 'I', 'Z', 'C', 'A', 'T'];
    return { screen: SCREEN_PLAY, compare: true, best: 0 };
  }
  if (name === 'end') {
    playRounds(world, 10);
    world.state.receiptData = world.receipt();
    return { screen: SCREEN_OVER, compare: false, best: world.state.receiptData.coins };
  }
  // cover: nine rounds played, then a word formed in round 10 — the
  // MARKET CLOSE (not yet sold), so the frame shows the climax of a real
  // 10-round run: the highest quota, the Order Book as five HIGH VALUE
  // orders at ×2.00, the fill streak at its +50% cap, and the last sale's
  // price arrows on the market. When the round-10 hand spells nothing,
  // buy the Advisor's unlock letter first, as a player would, and then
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
  return { screen: SCREEN_PLAY, compare: false, best: 0 };
}
