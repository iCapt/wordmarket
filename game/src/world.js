// WORDMARKET — the game's rules and state, with no drawing and no browser
// in it: the market, the hand, buying, forming, selling, the twist (a sale
// moves prices), rounds, streaks and the receipt. Every function is a
// command on a serializable state object, so the probe, the autopilot and
// the renderer all run the same rules. Nothing here touches the DOM.
import {
  HAND_SIZE, LENGTH_BONUS, MAX_BUYS_PER_ROUND, REFRESH_FEE, ROUNDS,
  START_COINS, STREAK_BONUS, TARGET_COINS,
} from './config.js';
import { BAG_WEIGHTS, BASE_PRICES, LETTERS, PRICE_MAX, PRICE_MIN, SELL_DROP, UNUSED_RISE } from '../data/prices.js';
import { MAX_WORD, MIN_WORD, WORDS, WORD_SET } from '../data/words.js';

export const EVENT_SOLD = 1;
export const EVENT_OVER = 2;
export const EVENT_INVALID = 4;

function letterCounts(letters) {
  const counts = {};
  for (const letter of letters) counts[letter] = (counts[letter] || 0) + 1;
  return counts;
}

// Can `word` be spelled from `hand`? Every letter used at most as often as
// the hand holds it.
export function canSpell(word, hand) {
  const have = letterCounts(hand);
  for (const letter of word) {
    if (!have[letter]) return false;
    have[letter] -= 1;
  }
  return true;
}

// The best word the hand can spell, by value (see wordValue). Returns null
// when the hand spells nothing in the list. The autopilot and the choice
// scene both use it.
export function bestWordFor(hand, prices, wordList) {
  let best = null;
  let bestValue = -1;
  for (const word of wordList) {
    if (word.length < MIN_WORD || word.length > MAX_WORD) continue;
    if (!canSpell(word, hand)) continue;
    const value = wordValue(word, prices);
    if (value > bestValue) {
      bestValue = value;
      best = word;
    }
  }
  return best === null ? null : { word: best, value: bestValue };
}

// A word's sale value: the current market prices of its letters, plus a
// bonus for each letter in it. Selling a word made of dear letters earns
// more — which is why buying low and selling high is the game.
export function wordValue(word, prices) {
  let value = LENGTH_BONUS * word.length;
  for (const letter of word) value += prices[letter] ?? 0;
  return value;
}

export function createWorld(random) {
  const state = {
    coins: START_COINS,
    round: 1,
    roundsPlayed: 0,
    hand: [],
    formed: [],
    prices: {},
    streak: 0,
    bestStreak: 0,
    wordsSold: 0,
    bestWord: '',
    bestValue: 0,
    history: [],
    lastSale: null,
    feedback: '',
    over: false,
    won: false,
    buysThisRound: 0,
    roundCost: 0,
    soldThisRound: false,
  };

  function drawLetter() {
    let total = 0;
    for (const letter of LETTERS) total += BAG_WEIGHTS[letter];
    let roll = random() * total;
    for (const letter of LETTERS) {
      roll -= BAG_WEIGHTS[letter];
      if (roll <= 0) return letter;
    }
    return 'E';
  }

  function refillHand() {
    while (state.hand.length < HAND_SIZE) state.hand.push(drawLetter());
  }

  function reset() {
    state.coins = START_COINS;
    state.round = 1;
    state.roundsPlayed = 0;
    state.hand = [];
    state.formed = [];
    state.prices = { ...BASE_PRICES };
    state.streak = 0;
    state.bestStreak = 0;
    state.wordsSold = 0;
    state.bestWord = '';
    state.bestValue = 0;
    state.history = [];
    state.lastSale = null;
    state.feedback = 'Buy letters, form a word, sell it. Reach 200 coins in 10 rounds.';
    state.over = false;
    state.won = false;
    state.buysThisRound = 0;
    state.roundCost = 0;
    state.soldThisRound = false;
    refillHand();
    // The opening hand must always spell at least one word: a dead first
    // hand would force a buy or a pass before the player has played. When
    // the draw spells nothing, seed a short word into the hand instead.
    if (bestWordFor(state.hand, state.prices, WORDS) === null) {
      const short = WORDS.filter((w) => w.length <= 5);
      const word = short[Math.floor(random() * short.length)];
      for (let i = 0; i < word.length; i += 1) state.hand[i] = word[i];
    }
  }

  // Buy one letter from the market at its current price. At most 3 buys a
  // round, and only while you can afford it.
  function buyLetter(letter) {
    if (state.over) return { ok: false, reason: 'The game is over.' };
    if (state.soldThisRound) return { ok: false, reason: 'You already sold this round.' };
    if (state.buysThisRound >= MAX_BUYS_PER_ROUND) return { ok: false, reason: `Max ${MAX_BUYS_PER_ROUND} buys a round.` };
    const price = state.prices[letter];
    if (price === undefined) return { ok: false, reason: `${letter} is not on the market.` };
    if (state.coins < price) return { ok: false, reason: `Not enough coins: ${letter} costs ${price}.` };
    state.coins -= price;
    state.roundCost += price;
    state.hand.push(letter);
    state.buysThisRound += 1;
    state.feedback = `Bought ${letter} for ${price} coins.`;
    return { ok: true };
  }

  // Move a hand letter into the word being formed (index into the hand).
  function addLetter(handIndex) {
    if (state.over || state.soldThisRound) return { ok: false, reason: 'You already sold this round.' };
    if (handIndex < 0 || handIndex >= state.hand.length) return { ok: false, reason: 'No such letter.' };
    if (state.formed.length >= MAX_WORD) return { ok: false, reason: `Words are at most ${MAX_WORD} letters.` };
    const letter = state.hand.splice(handIndex, 1)[0];
    state.formed.push(letter);
    return { ok: true };
  }

  // Move a formed letter back to the hand (index into the formed word).
  function removeLetter(formedIndex) {
    if (state.over || state.soldThisRound) return { ok: false, reason: 'You already sold this round.' };
    if (formedIndex < 0 || formedIndex >= state.formed.length) return { ok: false, reason: 'No such letter.' };
    const letter = state.formed.splice(formedIndex, 1)[0];
    state.hand.push(letter);
    return { ok: true };
  }

  // Why the formed word cannot be sold, or null when it can.
  function validateFormed() {
    const word = state.formed.join('');
    if (state.formed.length < MIN_WORD) return `Too short: a word needs at least ${MIN_WORD} letters.`;
    if (state.formed.length > MAX_WORD) return `Too long: words are at most ${MAX_WORD} letters.`;
    if (!WORD_SET.has(word)) return `"${word}" is not in the word list — try another word.`;
    return null;
  }

  // Sell the formed word. The twist: the word's letters flood the market
  // and get cheaper, and every letter it did not use gets scarcer and
  // pricier. A profitable sale grows the streak; a losing one resets it.
  function sellWord() {
    if (state.over) return { ok: false, reason: 'The game is over.', events: 0 };
    if (state.soldThisRound) return { ok: false, reason: 'You already sold this round.', events: 0 };
    const problem = validateFormed();
    if (problem) {
      state.feedback = problem;
      return { ok: false, reason: problem, events: EVENT_INVALID };
    }
    const word = state.formed.join('');
    const value = wordValue(word, state.prices);
    const profit = value - state.roundCost;
    const bonus = profit > 0 ? STREAK_BONUS * state.streak : 0;
    const earned = value + bonus;
    state.coins += earned;
    if (profit > 0) {
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
    } else {
      state.streak = 0;
    }
    const dropped = [];
    const risen = [];
    for (const letter of word) {
      const before = state.prices[letter];
      state.prices[letter] = Math.max(PRICE_MIN, before - SELL_DROP);
      if (state.prices[letter] < before) dropped.push(letter);
    }
    for (const letter of LETTERS) {
      if (word.includes(letter)) continue;
      const before = state.prices[letter];
      state.prices[letter] = Math.min(PRICE_MAX, before + UNUSED_RISE);
      if (state.prices[letter] > before) risen.push(letter);
    }
    state.wordsSold += 1;
    if (value > state.bestValue) {
      state.bestValue = value;
      state.bestWord = word;
    }
    state.history.push({
      round: state.round, word, value, bonus, cost: state.roundCost,
      profit: earned - state.roundCost, coinsAfter: state.coins,
    });
    state.lastSale = { word, value, bonus, dropped, risen };
    state.feedback = `Sold ${word} for ${earned} coins${bonus > 0 ? ` (+${bonus} streak bonus)` : ''}. ${dropped.join('')} cheaper now; the rest pricier.`;
    state.formed = [];
    state.soldThisRound = true;
    refillHand();
    return { ok: true, value: earned, events: EVENT_SOLD };
  }

  // Pass the round: pay the fee, throw the whole hand away, draw a fresh
  // one, and let the market drift one step. The streak resets.
  function pass() {
    if (state.over) return { ok: false, reason: 'The game is over.' };
    if (state.soldThisRound) return { ok: false, reason: 'You already sold this round.' };
    if (state.coins < REFRESH_FEE) return { ok: false, reason: `Passing costs ${REFRESH_FEE} coins.` };
    state.coins -= REFRESH_FEE;
    state.roundCost += REFRESH_FEE;
    state.hand = [];
    state.formed = [];
    for (const letter of LETTERS) {
      const drift = random() < 0.5 ? -1 : 1;
      state.prices[letter] = Math.min(PRICE_MAX, Math.max(PRICE_MIN, state.prices[letter] + drift));
    }
    state.streak = 0;
    state.feedback = `Passed for ${REFRESH_FEE} coins: a fresh hand, and the market drifted.`;
    state.soldThisRound = true;
    refillHand();
    return { ok: true };
  }

  // End the round and start the next one (or the game, after round 10).
  function endRound() {
    if (state.over) return { events: 0 };
    if (!state.soldThisRound) return { events: 0 };
    state.buysThisRound = 0;
    state.roundCost = 0;
    state.soldThisRound = false;
    state.roundsPlayed += 1;
    if (state.round >= ROUNDS) {
      state.over = true;
      state.won = state.coins >= TARGET_COINS;
      state.feedback = state.won
        ? `Target reached — ${state.coins} coins! You win.`
        : `${state.coins} coins — short of the ${TARGET_COINS} target.`;
      return { events: EVENT_OVER };
    }
    state.round += 1;
    return { events: 0 };
  }

  function receipt() {
    return {
      coins: state.coins,
      target: TARGET_COINS,
      roundsPlayed: state.roundsPlayed,
      rounds: ROUNDS,
      wordsSold: state.wordsSold,
      bestWord: state.bestWord,
      bestValue: state.bestValue,
      bestStreak: state.bestStreak,
      streak: state.streak,
      history: state.history.map((h) => ({ ...h })),
      won: state.won,
      over: state.over,
    };
  }

  // A plain snapshot of the opening state, for the determinism probe.
  function snapshot() {
    return JSON.stringify({
      coins: state.coins, round: state.round, hand: state.hand,
      prices: state.prices, streak: state.streak,
    });
  }

  reset();
  return {
    state, reset, buyLetter, addLetter, removeLetter, validateFormed,
    sellWord, pass, endRound, receipt, snapshot,
  };
}
