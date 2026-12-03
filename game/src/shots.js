// WORDMARKET — the screenshot scenes behind ?shot=cover|howto|choice|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of rounds, steered by a simple autopilot (buy the cheapest letter
// when the hand spells nothing, otherwise sell the best word the hand can
// spell), so the frame is what a real game looks like and the same seed
// always gives the same frame. The choice scene stages one hand by hand
// (Q U I Z C A T) so the two words the brief names are both on the table.
import { WORDS } from '../data/words.js';
import { bestWordFor } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

// One round of autopilot: sell the best word the hand can spell, buying
// the cheapest letter first when it spells nothing, passing when it still
// spells nothing after buying.
function playRound(world) {
  const state = world.state;
  let best = bestWordFor(state.hand, state.prices, WORDS);
  if (best === null) {
    const cheapest = [...LETTERS].sort((a, b) => state.prices[a] - state.prices[b])[0];
    world.buyLetter(cheapest);
    best = bestWordFor(state.hand, state.prices, WORDS);
  }
  if (best === null) {
    world.pass();
  } else {
    for (const letter of best.word) world.addLetter(state.hand.indexOf(letter));
    world.sellWord();
  }
  world.endRound();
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
    // A hand that spells both QUIZ (dear, high value) and CAT (cheap,
    // safe): the consequential choice the brief names.
    world.state.hand = ['Q', 'U', 'I', 'Z', 'C', 'A', 'T'];
    for (const letter of 'CAT') world.addLetter(world.state.hand.indexOf(letter));
    return { screen: SCREEN_PLAY, compare: true, best: 0 };
  }
  if (name === 'end') {
    playRounds(world, 10);
    world.state.receiptData = world.receipt();
    return { screen: SCREEN_OVER, compare: false, best: world.state.receiptData.coins };
  }
  // cover: three rounds played, then a word formed in round 4 (not yet
  // sold), so the frame shows a round in progress with the last sale's
  // price arrows on the market.
  playRounds(world, 3);
  const best = bestWordFor(world.state.hand, world.state.prices, WORDS);
  if (best !== null) {
    for (const letter of best.word) world.addLetter(world.state.hand.indexOf(letter));
  }
  return { screen: SCREEN_PLAY, compare: false, best: 0 };
}
