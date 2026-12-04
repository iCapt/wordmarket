// WORDMARKET — the game's rules and state, with no drawing and no browser
// in it: the market, the hand, buying, forming, selling, the twist (a sale
// moves prices), rounds, streaks and the receipt. Every function is a
// command on a serializable state object, so the probe, the autopilot and
// the renderer all run the same rules. Nothing here touches the DOM.
//
// v2 adds the Order Book (live buyer orders: fill one and the sale pays
// ×2, an unfilled order pays 5% less each round), per-round quotas (a
// round's sale must earn the quota or the Exchange calls the margin and
// the run ends), the Advisor (the three best words the hand can spell,
// with the SURVIVAL PICK and the MARKET FIX named), the fill streak
// (consecutive fills pay +10% a level, max +50%), and the price ledger
// (every round's prices, for the chart). The quota numbers live in
// config.js and are calibrated, never guessed — see tools/calibrate.mjs.
import {
  BUYER_NAMES, FILL_BONUS_CAP, FILL_BONUS_PER_LEVEL, HAND_SIZE,
  HIGH_VALUE_MIN, LENGTH_BONUS, MAX_BUYS_PER_ROUND, ORDER_BOOK_GROWTH,
  ORDER_BOOK_MAX, ORDER_BOOK_START, ORDER_DECAY, ORDER_KINDS,
  ORDER_MULT_MIN, ORDER_MULT_START, QUOTAS, REFRESH_FEE, ROUNDS,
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

// A word's sale value: the current market prices of its letters, plus a
// bonus for each letter in it. Selling a word made of dear letters earns
// more — which is why buying low and selling high is the game.
export function wordValue(word, prices) {
  let value = LENGTH_BONUS * word.length;
  for (const letter of word) value += prices[letter] ?? 0;
  return value;
}

// Which Order Book kinds a word satisfies. `value` is its base sale
// value (letter prices + length bonus, before any multiplier).
export function orderKindsFor(word, value) {
  const kinds = [];
  if (word.includes('K')) kinds.push('HAS_K');
  if (word.endsWith('S')) kinds.push('ENDS_S');
  if (word.length >= 6) kinds.push('LONG_6');
  if (new Set(word).size < word.length) kinds.push('DOUBLE');
  if ('AEIOU'.includes(word[0])) kinds.push('VOWEL_START');
  if (value >= HIGH_VALUE_MIN) kinds.push('HIGH_VALUE');
  return kinds;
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

// The live order a word would fill: among the live orders whose kind the
// word satisfies, the one with the highest multiplier (first on a tie).
// Returns null when the word fills no order.
export function bestOrderFor(word, value, orders) {
  const kinds = new Set(orderKindsFor(word, value));
  let best = null;
  for (const order of orders) {
    if (!kinds.has(order.kind)) continue;
    if (best === null || order.mult > best.mult) best = order;
  }
  return best;
}

// The payout of selling `word` right now: base value × the filled order's
// multiplier (×1 when it fills no order), plus the streak bonus when the
// sale is profitable (payout before bonus beats what the round cost), plus
// the fill-streak bonus when the sale fills an order: +10% of the
// order-multiplied value per fill-streak level (the streak INCLUDING this
// fill), capped at +50%. `fillStreak` is the streak BEFORE this sale.
export function payoutFor(word, prices, orders, streak, roundCost, fillStreak = 0) {
  const value = wordValue(word, prices);
  const order = bestOrderFor(word, value, orders);
  const mult = order === null ? 1.0 : order.mult;
  const base = Math.round(value * mult);
  const profitable = base > roundCost;
  const bonus = profitable ? STREAK_BONUS * streak : 0;
  const fillLevel = order === null ? 0 : fillStreak + 1;
  const fillRate = order === null ? 0 : Math.min(FILL_BONUS_PER_LEVEL * fillLevel, FILL_BONUS_CAP);
  const fillBonus = profitable ? Math.round(base * fillRate) : 0;
  return { value, order, mult, bonus, fillBonus, fillRate, fillLevel, payout: base + bonus + fillBonus };
}

// How much inflated price a sale would crash: the sum, over the word's
// distinct letters, of (current price − base price) where the letter sits
// above its base. Selling dear letters floods them and makes them cheap
// to buy next round — that is the MARKET FIX.
export function deflationFor(word, prices) {
  let total = 0;
  for (const letter of new Set(word)) {
    total += Math.max(0, (prices[letter] ?? 0) - (BASE_PRICES[letter] ?? 0));
  }
  return total;
}

// The Advisor: the three best words the hand can spell, by payout, each
// with the order it fills, whether it meets this round's quota, and how
// much inflated price it would crash. `survival` is the highest payout
// (the pick that keeps the run alive); `marketFix` is the highest
// deflation among the picks that meet the quota (or overall, when none
// does) — a different word from `survival` whenever one exists.
export function advisorPicks(hand, prices, orders, streak, roundCost, round, fillStreak = 0) {
  const quota = QUOTAS[round - 1] || 0;
  const candidates = [];
  for (const word of WORDS) {
    if (word.length < MIN_WORD || word.length > MAX_WORD) continue;
    if (!canSpell(word, hand)) continue;
    const p = payoutFor(word, prices, orders, streak, roundCost, fillStreak);
    candidates.push({
      word,
      value: p.value,
      mult: p.mult,
      order: p.order === null ? null : { buyer: p.order.buyer, kind: p.order.kind },
      bonus: p.bonus,
      fillBonus: p.fillBonus,
      fillRate: p.fillRate,
      payout: p.payout,
      meetsQuota: p.payout >= quota,
      deflation: deflationFor(word, prices),
    });
  }
  candidates.sort((a, b) => b.payout - a.payout || a.word.localeCompare(b.word));
  const picks = candidates.slice(0, 3);
  const survival = picks.length === 0 ? null : picks[0];
  let marketFix = null;
  if (picks.length > 0) {
    const meeting = picks.filter((c) => c.meetsQuota && c !== survival);
    const pool = meeting.length > 0 ? meeting : picks.filter((c) => c !== survival);
    if (pool.length > 0) {
      marketFix = pool.reduce((best, c) => (c.deflation > best.deflation ? c : best), pool[0]);
    }
  }
  return { picks, survival, marketFix, quota };
}

// The best single letter to buy: the letter whose purchase unlocks the
// word with the highest net payout (sale payout after the buy, minus the
// letter's price). Only words exactly one letter short of the hand are
// considered — the caller re-runs after each buy, so a word two letters
// short is found on the second buy. Returns null when no buy beats
// selling the best word the hand already spells (or when the hand
// spells nothing and no single affordable buy unlocks a word).
export function bestBuyFor(hand, prices, orders, streak, roundCost, coins, fillStreak = 0) {
  const now = advisorPicks(hand, prices, orders, streak, roundCost, 1, fillStreak);
  const bestNow = now.survival === null ? 0 : now.survival.payout;
  const have = letterCounts(hand);
  let best = null;
  for (const word of WORDS) {
    if (word.length < MIN_WORD || word.length > MAX_WORD) continue;
    const need = {};
    for (const letter of word) need[letter] = (need[letter] || 0) + 1;
    const missing = [];
    for (const letter of Object.keys(need)) {
      const short = need[letter] - (have[letter] || 0);
      for (let i = 0; i < short; i += 1) missing.push(letter);
    }
    if (missing.length !== 1) continue;
    const letter = missing[0];
    const price = prices[letter];
    if (price === undefined || price > coins) continue;
    const p = payoutFor(word, prices, orders, streak, roundCost + price, fillStreak);
    const net = p.payout - price;
    if (net > bestNow && (best === null || net > best.net)) {
      best = { letter, word, payout: p.payout, net };
    }
  }
  return best;
}

// The reference autopilot: the Advisor's strategy as a player. Buy the
// letter that unlocks the best net payout while one beats selling now
// (at most 3 buys); when the hand spells nothing and no buy unlocks a
// word, buy the cheapest letter and try again; sell the survival pick,
// or pass when the hand still spells nothing. The probe, the
// calibration and the screenshot scenes all play through this one
// function, so they agree on what a good game looks like. It is a
// strategy, not a player action: nothing in the game calls it.
export function autoplayRound(world) {
  const state = world.state;
  let buys = 0;
  while (buys < MAX_BUYS_PER_ROUND) {
    const buy = bestBuyFor(state.hand, state.prices, state.orders, state.streak, state.roundCost, state.coins, state.fillStreak);
    if (buy !== null) {
      if (!world.buyLetter(buy.letter).ok) break;
      buys += 1;
      continue;
    }
    const advice = advisorPicks(state.hand, state.prices, state.orders, state.streak, state.roundCost, state.round, state.fillStreak);
    if (advice.survival !== null) break;
    const cheapest = [...LETTERS].sort((a, b) => state.prices[a] - state.prices[b])[0];
    if (!world.buyLetter(cheapest).ok) break;
    buys += 1;
  }
  const advice = advisorPicks(state.hand, state.prices, state.orders, state.streak, state.roundCost, state.round, state.fillStreak);
  if (advice.survival === null) {
    const result = world.pass();
    world.endRound();
    return { sold: false, passed: result.ok, payout: 0, word: null };
  }
  for (const letter of advice.survival.word) world.addLetter(state.hand.indexOf(letter));
  const sold = world.sellWord();
  const payout = sold.ok ? sold.payout : 0;
  world.endRound();
  return { sold: sold.ok, passed: false, payout, word: advice.survival.word };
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
    fillStreak: 0,
    bestFillStreak: 0,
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
    // v2: the Order Book, the price ledger, the margin call.
    orders: [],
    orderSeq: 0,
    priceHistory: [],
    marginCalled: false,
    marginRound: 0,
    roundEarned: 0,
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

  // How many live orders round r carries.
  function orderTarget(round) {
    return Math.min(ORDER_BOOK_START + (round - 1) * ORDER_BOOK_GROWTH, ORDER_BOOK_MAX);
  }

  // Deal fresh orders: distinct buyers, a random kind each, ×2.00 to start.
  // The shuffle is Fisher-Yates over the seeded RNG (exactly n−1 draws):
  // a sort with a random comparator would consume an engine-dependent
  // number of draws, and the browser run would then differ from the
  // probe's run on the same seed.
  // Deal fresh orders for buyers not already holding one. onlyKind
  // (the MARKET CLOSE) forces every dealt order to one kind.
  function dealOrders(count, onlyKind) {
    const used = new Set(state.orders.map((o) => o.buyer));
    const buyers = [...BUYER_NAMES];
    for (let i = buyers.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [buyers[i], buyers[j]] = [buyers[j], buyers[i]];
    }
    const dealt = [];
    for (const buyer of buyers) {
      if (dealt.length >= count) break;
      if (used.has(buyer)) continue;
      state.orderSeq += 1;
      dealt.push({
        id: state.orderSeq,
        buyer,
        kind: onlyKind !== undefined ? onlyKind : ORDER_KINDS[Math.floor(random() * ORDER_KINDS.length)],
        mult: ORDER_MULT_START,
        roundsOld: 0,
      });
    }
    return dealt;
  }

  function recordPrices() {
    state.priceHistory.push({ round: state.round, prices: { ...state.prices } });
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
    state.fillStreak = 0;
    state.bestFillStreak = 0;
    state.wordsSold = 0;
    state.bestWord = '';
    state.bestValue = 0;
    state.history = [];
    state.lastSale = null;
    state.feedback = 'Buy letters, form a word, sell it. Reach 400 coins in 10 rounds — and earn the quota every round.';
    state.over = false;
    state.won = false;
    state.buysThisRound = 0;
    state.roundCost = 0;
    state.soldThisRound = false;
    state.orders = [];
    state.orderSeq = 0;
    state.priceHistory = [];
    state.marginCalled = false;
    state.marginRound = 0;
    state.roundEarned = 0;
    refillHand();
    // The opening hand must always spell at least one word: a dead first
    // hand would force a buy or a pass before the player has played. When
    // the draw spells nothing, seed a short word into the hand instead.
    if (bestWordFor(state.hand, state.prices, WORDS) === null) {
      const short = WORDS.filter((w) => w.length <= 5);
      const word = short[Math.floor(random() * short.length)];
      for (let i = 0; i < word.length; i += 1) state.hand[i] = word[i];
    }
    state.orders = dealOrders(orderTarget(1));
    recordPrices();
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

  // The quota check every round-ending action runs: the round's payout
  // must reach the quota, or the Exchange calls the margin and the run
  // ends here. Returns true when the margin is called.
  function checkMargin(earned) {
    const quota = QUOTAS[state.round - 1] || 0;
    if (earned >= quota) return false;
    state.over = true;
    state.won = false;
    state.marginCalled = true;
    state.marginRound = state.round;
    return true;
  }

  // Sell the formed word. The payout is the base value × the filled
  // order's multiplier (×1 when it fills no order) + the streak bonus +
  // the fill-streak bonus (consecutive fills pay +10% a level, max +50%).
  // The twist: the word's letters flood the market and get cheaper, and
  // every letter it did not use gets scarcer and pricier. A profitable
  // sale grows the streak; a losing one resets it. A sale that fills an
  // order grows the fill streak; one that fills no order resets it. A
  // sale below the round's quota calls the margin and ends the run.
  function sellWord() {
    if (state.over) return { ok: false, reason: 'The game is over.', events: 0 };
    if (state.soldThisRound) return { ok: false, reason: 'You already sold this round.', events: 0 };
    const problem = validateFormed();
    if (problem) {
      state.feedback = problem;
      return { ok: false, reason: problem, events: EVENT_INVALID };
    }
    const word = state.formed.join('');
    const { value, order, mult, bonus, fillBonus, fillRate, fillLevel, payout } = payoutFor(word, state.prices, state.orders, state.streak, state.roundCost, state.fillStreak);
    const earned = payout;
    const profit = earned - state.roundCost;
    state.coins += earned;
    state.roundEarned = earned;
    if (profit > 0) {
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
    } else {
      state.streak = 0;
    }
    if (order !== null) {
      state.fillStreak += 1;
      state.bestFillStreak = Math.max(state.bestFillStreak, state.fillStreak);
    } else {
      state.fillStreak = 0;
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
    const quota = QUOTAS[state.round - 1] || 0;
    const filledOrder = order === null ? null : { buyer: order.buyer, kind: order.kind, mult: order.mult };
    if (order !== null) state.orders = state.orders.filter((o) => o.id !== order.id);
    state.history.push({
      round: state.round, word, value, mult, payout, bonus, fillBonus, fillRate,
      fillStreak: state.fillStreak, cost: state.roundCost,
      profit: earned - state.roundCost, quota, coinsAfter: state.coins,
      filledOrder: filledOrder === null ? null : filledOrder.buyer,
    });
    state.lastSale = { word, value, payout, mult, bonus, fillBonus, fillRate, fillStreak: state.fillStreak, filledOrder, dropped, risen, quota };
    const orderText = filledOrder === null
      ? 'no order filled'
      : `×${filledOrder.mult.toFixed(2)} ${filledOrder.buyer} order`;
    state.feedback = `Sold ${word} for ${earned} coins (${orderText}${bonus > 0 ? `, +${bonus} streak` : ''}${fillBonus > 0 ? `, +${fillBonus} fill` : ''}). ${dropped.join('')} cheaper now; the rest pricier.`;
    state.formed = [];
    state.soldThisRound = true;
    recordPrices();
    refillHand();
    const margin = checkMargin(earned);
    if (margin) {
      state.feedback = `MARGIN CALL — sold ${word} for ${earned} coins, below the round ${state.round} quota of ${quota}. The Exchange closes your run.`;
      return { ok: true, value, payout, mult, bonus, fillBonus, fillRate, filledOrder, events: EVENT_SOLD | EVENT_OVER };
    }
    return { ok: true, value, payout, mult, bonus, fillBonus, fillRate, filledOrder, events: EVENT_SOLD };
  }

  // Pass the round: pay the fee, throw the whole hand away, draw a fresh
  // one, and let the market drift one step. The streak resets. A pass
  // earns nothing, so it calls the margin whenever the quota is positive.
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
    state.fillStreak = 0;
    state.roundEarned = 0;
    state.feedback = `Passed for ${REFRESH_FEE} coins: a fresh hand, and the market drifted.`;
    state.soldThisRound = true;
    recordPrices();
    refillHand();
    const margin = checkMargin(0);
    if (margin) {
      state.feedback = `MARGIN CALL — passed round ${state.round} and earned 0, below the quota of ${QUOTAS[state.round - 1]}. The Exchange closes your run.`;
      return { ok: true, events: EVENT_OVER };
    }
    return { ok: true };
  }

  // End the round and start the next one (or the game, after round 10).
  // Unfilled orders decay 5% and age a round; filled orders are replaced
  // so the book tops up to the new round's target.
  function endRound() {
    if (state.over) return { events: EVENT_OVER };
    if (!state.soldThisRound) return { events: 0 };
    state.buysThisRound = 0;
    state.roundCost = 0;
    state.soldThisRound = false;
    state.roundEarned = 0;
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
    if (state.round === ROUNDS) {
      // MARKET CLOSE — the final arc: the old book closes and the final
      // book is dealt fresh as all HIGH VALUE orders at ×2.00, five
      // distinct buyers. The round-10 quota is the highest of the run
      // (see tools/calibrate.mjs: quotas never decrease).
      state.orders = [];
      state.orders = dealOrders(ORDER_BOOK_MAX, 'HIGH_VALUE');
    } else {
      for (const order of state.orders) {
        order.mult = Math.max(ORDER_MULT_MIN, order.mult * ORDER_DECAY);
        order.roundsOld += 1;
      }
      const topUp = orderTarget(state.round) - state.orders.length;
      if (topUp > 0) state.orders.push(...dealOrders(topUp));
    }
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
      bestFillStreak: state.bestFillStreak,
      fillStreak: state.fillStreak,
      streak: state.streak,
      history: state.history.map((h) => ({ ...h })),
      won: state.won,
      over: state.over,
      marginCalled: state.marginCalled,
      marginRound: state.marginRound,
      quotas: [...QUOTAS],
      priceHistory: state.priceHistory.map((p) => ({ round: p.round, prices: { ...p.prices } })),
    };
  }

  // A plain snapshot of the opening state, for the determinism probe.
  function snapshot() {
    return JSON.stringify({
      coins: state.coins, round: state.round, hand: state.hand,
      prices: state.prices, streak: state.streak,
      orders: state.orders.map((o) => ({ buyer: o.buyer, kind: o.kind, mult: o.mult })),
    });
  }

  reset();
  return {
    state, reset, buyLetter, addLetter, removeLetter, validateFormed,
    sellWord, pass, endRound, receipt, snapshot,
  };
}
