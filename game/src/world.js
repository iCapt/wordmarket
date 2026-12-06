// WORDMARKET — the game's rules and state, with no drawing and no browser
// in it: the market, the hand, buying, forming, selling, the twist (a sale
// moves prices), rounds, streaks and the receipt. Every function is a
// command on a serializable state object, so the probe, the autopilot and
// the renderer all run the same rules. Nothing here touches the DOM.
//
// v3 adds the sale ticket's data (per-letter prices before the sale +
// the best sale the rack could have made), the bought-a-crashed-letter
// flag and the six feats (featsFor), all behind the config.js flag
// SHOW_TICKET. v3.6 removes the Advisor entirely (no picks, no tags,
// no reveal fee, no COMPARE): the player decides alone — the greedy
// pick below is the reference strategy the autopilot plays, never a
// player-facing recommendation. The quota numbers live in config.js
// and are calibrated, never guessed — see tools/calibrate.mjs.
import {
  BUYER_NAMES, FEAT_DEFS, FILL_BONUS_CAP, FILL_BONUS_PER_LEVEL, HAND_SIZE,
  HIGH_VALUE_MIN, LENGTH_BONUS, MAX_BUYS_PER_ROUND, MEDAL_DEFS, MODES, ORDER_BOOK_GROWTH,
  ORDER_BOOK_MAX, ORDER_BOOK_START, ORDER_DECAY, ORDER_KINDS,
  ORDER_MULT_MIN, ORDER_MULT_START, PATENT_INCOME, PATENT_MAX, QUOTAS, REFRESH_FEE,
  SHOW_TICKET, START_COINS, STREAK_BONUS,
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
// to buy next round — that is how a sale deflates inflated prices.
export function deflationFor(word, prices) {
  let total = 0;
  for (const letter of new Set(word)) {
    total += Math.max(0, (prices[letter] ?? 0) - (BASE_PRICES[letter] ?? 0));
  }
  return total;
}

// The greedy pick: the single best word the hand can spell, by payout —
// the direct greedy strategy, with no Advisor around it. The reference
// autopilot and the buy logic play through this one function, so the
// probe, the calibration and the screenshot scenes agree on what a good
// game looks like. It returns the same candidate the old Advisor called
// its survival pick (same enumeration, same sort), so the canonical
// numbers change only by the removed reveal fee; the only difference
// is that no player-facing Advisor exists anymore. `quotas` is the
// game's own quota table (state.quotas): the standard table by
// default, so direct callers (probe, play-test, choice scene) keep
// working without passing one.
export function greedyPick(hand, prices, orders, streak, roundCost, round, fillStreak = 0, quotas = QUOTAS) {
  const quota = quotas[round - 1] || 0;
  let best = null;
  for (const word of WORDS) {
    if (word.length < MIN_WORD || word.length > MAX_WORD) continue;
    if (!canSpell(word, hand)) continue;
    const p = payoutFor(word, prices, orders, streak, roundCost, fillStreak);
    const candidate = {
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
    };
    if (best === null || candidate.payout > best.payout
      || (candidate.payout === best.payout && candidate.word.localeCompare(best.word) < 0)) {
      best = candidate;
    }
  }
  return best;
}

// v3 (P8): the twelve feats — the replay mechanism. `data` is a state
// or a receipt (both carry history, bestStreak, won, marginCalled,
// boughtCrashed, patents, patentIncome and rounds). SURVIVED means the
// run finished won without ever being margin-called; a margin call ends
// a run, so it cannot be survived in the other sense. CLEAN_SHEET is
// mode-aware: every round of THIS game met its quota (10 rounds in
// standard, 5 in Blitz). Returns [{ id, label, earned }] in display
// order. The table (ids + labels) lives in config.js (FEAT_DEFS); the
// conditions live here, so a feat is only listed when its condition
// actually fires in-engine.
const FEAT_CHECKS = {
  SALE_200: (d) => d.history.some((h) => h.payout >= 200),
  STREAK_5: (d) => d.bestStreak >= 5,
  FILLS_3: (d) => d.history.filter((h) => h.filledOrder !== null).length >= 3,
  SURVIVED_CALL: (d) => d.won === true && d.marginCalled !== true,
  WORD_7: (d) => d.history.some((h) => h.word.length >= 7),
  BOUGHT_CRASHED: (d) => d.boughtCrashed === true,
  WORD_8: (d) => d.history.some((h) => h.word.length >= 8),
  FILLS_10: (d) => d.history.filter((h) => h.filledOrder !== null).length >= 10,
  PATENT_3: (d) => (d.patents === undefined ? 0 : d.patents.length) >= 3,
  PATENT_20: (d) => (d.patentIncome || 0) >= 20,
  CLEAN_SHEET: (d) => d.history.length >= (d.rounds || 10) && d.history.every((h) => h.payout >= h.quota),
  DOUBLE_QUOTA: (d) => d.history.some((h) => h.payout >= 2 * h.quota),
  // v3.5 (Phase A, C5: 12 → 24) — each a distinct axis; every check
  // reads a field the receipt actually carries (see receipt(): the
  // history rows carry deflation + filledKind; the receipt carries
  // passes, maxBuysInRound, maxBuyPrice, kindsFilled, patentedRound1
  // and mode). A missing field reads as "not earned", never throws.
  FILL_STREAK_5: (d) => (d.bestFillStreak || 0) >= 5,
  CRASH_10: (d) => d.history.some((h) => (h.deflation || 0) >= 10),
  BUY_MAX: (d) => (d.maxBuysInRound || 0) >= 3,
  NO_PASS: (d) => d.won === true && (d.passes || 0) === 0,
  BLITZ_WIN: (d) => d.won === true && d.mode === 'blitz',
  KINDS_4: (d) => (d.kindsFilled || []).length >= 4,
  PATENT_R1: (d) => d.patentedRound1 === true,
  BIG_BUY: (d) => (d.maxBuyPrice || 0) >= 10,
  DOUBLE_WORD: (d) => d.history.some((h) => new Set(h.word).size < h.word.length),
  VOWEL_WORD: (d) => d.history.some((h) => 'AEIOU'.includes(h.word[0])),
  SALE_150: (d) => d.history.some((h) => h.payout >= 150),
  HIGH_FILL: (d) => d.history.some((h) => h.filledKind === 'HIGH_VALUE'),
};
export const FEATS = FEAT_DEFS.map((def) => ({ id: def.id, label: def.label, check: FEAT_CHECKS[def.id] }));
export function featsFor(data) {
  return FEATS.map((f) => ({ id: f.id, label: f.label, earned: f.check(data) }));
}

// v3.4 (Phase B, C5): the six medals — the milestone set, distinct from
// the replay feats: the big career moments (a 1,000-coin game, the full
// patent book, streak records). Same split as the feats: the table
// (MEDAL_DEFS, config.js) is the display contract, the conditions live
// here, the probe (P22) covers every row. Medals are earned per game;
// the career panel unions them across the session's games.
const MEDAL_CHECKS = {
  GOLD_1000: (d) => d.won === true && (d.coins || 0) >= 1000,
  PATENT_MASTER: (d) => (d.patents === undefined ? 0 : d.patents.length) >= 3,
  STREAK_10: (d) => d.bestStreak >= 10,
  FILL_10: (d) => d.history.filter((h) => h.filledOrder !== null).length >= 10,
  BIG_SALE_200: (d) => d.history.some((h) => h.payout >= 200),
  SURVIVOR: (d) => d.won === true && d.marginCalled !== true,
  // v3.5 (Phase A, C5: 6 → 12) — milestones on distinct axes; SALE_250
  // and PLATINUM_1500 are aspirational (the autopilot's best sale over
  // 50 seeds is 264 and its best final is 1,279, so both are earned
  // rarely and honestly, never by padding).
  PLATINUM_1500: (d) => d.won === true && (d.coins || 0) >= 1500,
  BLITZ_CHAMPION: (d) => d.won === true && d.mode === 'blitz',
  STREAK_8: (d) => d.bestStreak >= 8,
  CRASH_KING: (d) => d.history.some((h) => (h.deflation || 0) >= 15),
  KIND_COLLECTOR: (d) => (d.kindsFilled || []).length >= 6,
  SALE_250: (d) => d.history.some((h) => h.payout >= 250),
};
export const MEDALS = MEDAL_DEFS.map((def) => ({ id: def.id, label: def.label, check: MEDAL_CHECKS[def.id] }));
export function medalsFor(data) {
  return MEDALS.map((m) => ({ id: m.id, label: m.label, earned: m.check(data) }));
}

// v3.4 (Phase B, C5): the career totals of a session — the games played
// in THIS session only (the staged session, or the live visit's games),
// never invented cross-session history. `games` is an array of receipts
// (or states — both carry the fields the feats/medals read). Totals are
// sums for coins/patent income, maxima for the bests, unions for feats
// and medals (a feat/medal counts when ANY game in the session earned
// it). Pure and deterministic, so the probe (P25) recomputes it from
// the same receipts and checks the arithmetic.
export function careerTotals(games) {
  const receipts = games.filter((g) => g !== null && g !== undefined);
  let totalCoins = 0;
  let wins = 0;
  let totalPatentIncome = 0;
  let bestSale = null;
  let bestWord = '';
  let bestValue = 0;
  let bestStreak = 0;
  let bestFillStreak = 0;
  let bestScore = 0;
  // v3.5 (Phase A): per-mode progress for the select screen — the
  // career's games split by the mode each was played in. A receipt
  // without a mode reads as standard (the pre-v3.5 receipts all are).
  const byMode = {};
  for (const modeId of ['standard', 'blitz']) {
    byMode[modeId] = { games: 0, coins: 0, wins: 0, best: 0 };
  }
  for (const r of receipts) {
    totalCoins += r.coins || 0;
    if (r.won === true) wins += 1;
    totalPatentIncome += r.patentIncome || 0;
    if (r.bestSale !== null && r.bestSale !== undefined
      && (bestSale === null || r.bestSale.payout > bestSale.payout)) bestSale = { ...r.bestSale };
    if ((r.bestValue || 0) > bestValue) { bestValue = r.bestValue; bestWord = r.bestWord || ''; }
    bestStreak = Math.max(bestStreak, r.bestStreak || 0);
    bestFillStreak = Math.max(bestFillStreak, r.bestFillStreak || 0);
    bestScore = Math.max(bestScore, r.coins || 0);
    const slot = byMode[r.mode] || byMode.standard;
    slot.games += 1;
    slot.coins += r.coins || 0;
    if (r.won === true) slot.wins += 1;
    slot.best = Math.max(slot.best, r.coins || 0);
  }
  const feats = FEATS.map((f) => ({ id: f.id, label: f.label, earned: receipts.some((r) => f.check(r)) }));
  const medals = MEDALS.map((m) => ({ id: m.id, label: m.label, earned: receipts.some((r) => m.check(r)) }));
  return {
    games: receipts.length,
    totalCoins,
    wins,
    totalPatentIncome,
    bestSale,
    bestWord,
    bestValue,
    bestStreak,
    bestFillStreak,
    bestScore,
    byMode,
    feats,
    medals,
    featsEarned: feats.filter((f) => f.earned).length,
    medalsEarned: medals.filter((m) => m.earned).length,
  };
}

// The best single letter to buy: the letter whose purchase unlocks the
// word with the highest net payout (sale payout after the buy, minus the
// letter's price). Only words exactly one letter short of the hand are
// considered — the caller re-runs after each buy, so a word two letters
// short is found on the second buy. Returns null when no buy beats
// selling the best word the hand already spells (or when the hand
// spells nothing and no single affordable buy unlocks a word).
export function bestBuyFor(hand, prices, orders, streak, roundCost, coins, fillStreak = 0, quotas = QUOTAS) {
  const now = greedyPick(hand, prices, orders, streak, roundCost, 1, fillStreak, quotas);
  const bestNow = now === null ? 0 : now.payout;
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

// v3.3 (B3): the patent candidate for a state — the cheapest letter
// of the last sold word that is not already patented, with its current
// price. Module-level so the renderer (button label), the autopilot
// and the probe all use the same selection. Returns null when there
// is no last sale yet.
export function patentCandidateFor(state) {
  if (state.lastSale === null) return null;
  const held = new Set(state.patents.map((p) => p.letter));
  let best = null;
  for (const letter of new Set(state.lastSale.word)) {
    if (held.has(letter)) continue;
    const price = state.prices[letter];
    if (price === undefined) continue;
    if (best === null || price < best.price) best = { letter, price };
  }
  return best;
}

// v3.3 (B3): the patent window — when a patent can be bought. The
// sale itself opens it (soldThisRound, before endRound — the path the
// autopilot and the probe use), and it stays open into the NEXT round
// until the player's first buy there (buysThisRound === 0): the live
// game auto-advances the round the moment a sale lands (main.js
// afterAction), so a human player patents in the round after the sale,
// before buying. A buy closes the window; the next sale reopens it
// for the new word's letters. Exported so the renderer (button state)
// and the world action use the same window.
export function canPatentNow(state) {
  if (state.over) return false;
  if (state.soldThisRound) return true;
  return state.lastSale !== null && state.lastSale.round === state.round - 1 && state.buysThisRound === 0;
}

// The reference autopilot: the greedy strategy as a player. Buy the
// letter that unlocks the best net payout while one beats selling now
// (at most 3 buys); when the hand spells nothing and no buy unlocks a
// word, buy the cheapest letter and try again; sell the greedy pick,
// or pass when the hand still spells nothing. The probe, the
// calibration and the screenshot scenes all play through this one
// function, so they agree on what a good game looks like. It is a
// strategy, not a player action: nothing in the game calls it.
export function autoplayRound(world) {
  const state = world.state;
  // v3.6: no Advisor, no reveal fee — the autopilot plays the greedy
  // strategy directly, paying only buys and patents like any player.
  let buys = 0;
  while (buys < MAX_BUYS_PER_ROUND) {
    const buy = bestBuyFor(state.hand, state.prices, state.orders, state.streak, state.roundCost, state.coins, state.fillStreak, state.quotas);
    if (buy !== null) {
      if (!world.buyLetter(buy.letter).ok) break;
      buys += 1;
      continue;
    }
    const best = greedyPick(state.hand, state.prices, state.orders, state.streak, state.roundCost, state.round, state.fillStreak, state.quotas);
    if (best !== null) break;
    const cheapest = [...LETTERS].sort((a, b) => state.prices[a] - state.prices[b])[0];
    if (!world.buyLetter(cheapest).ok) break;
    buys += 1;
  }
  const best = greedyPick(state.hand, state.prices, state.orders, state.streak, state.roundCost, state.round, state.fillStreak, state.quotas);
  if (best === null) {
    const result = world.pass();
    world.endRound();
    return { sold: false, passed: result.ok, payout: 0, word: null };
  }
  for (const letter of best.word) world.addLetter(state.hand.indexOf(letter));
  const sold = world.sellWord();
  const payout = sold.ok ? sold.payout : 0;
  // v3.3 (B3): the autopilot prices patents the same way a player
  // does — it evaluates and pays the cost itself, so the win-rate
  // probe measures the real game. Rule: patent the cheapest
  // unpatented letter of the word just sold, when it is cheap (price
  // ≤ 3 — it pays back in ≤ 3 rising rounds) and at least two sales
  // remain to earn it back (round ≤ 8). Max 3 held (world enforces).
  if (sold.ok) {
    const candidate = world.patentCandidate();
    if (candidate !== null && candidate.price <= 3 && state.round <= 8) world.patentLetter(candidate.letter);
  }
  world.endRound();
  return { sold: sold.ok, passed: false, payout, word: best.word };
}

export function createWorld(random, modeId = 'standard') {
  // v3.4 (Phase B): the mode is fixed when the world is created and
  // kept for the whole game. The state carries the mode's own numbers
  // (rounds / target / quotas) so every rule below reads the game's own
  // table — the standard constants are only the defaults. An unknown
  // mode id falls back to standard, never to a half-built game.
  const mode = MODES[modeId] || MODES.standard;
  const state = {
    mode: mode.id,
    rounds: mode.rounds,
    target: mode.target,
    quotas: [...mode.quotas],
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
    // v3: the BOUGHT A CRASHED LETTER feat (bought a letter below base price?).
    boughtCrashed: false,
    // v3.3 (B3): letter patents — { letter, cost } each, max PATENT_MAX.
    // patentSpent / patentIncome are run totals (coins out / coins in).
    patents: [],
    patentSpent: 0,
    patentIncome: 0,
    // v3.5 (Phase A, C5: 12 → 24 feats): the tracking the new feat
    // conditions read — passes taken, the most buys in any one round,
    // the dearest single letter bought, the order kinds ever filled,
    // and whether a patent was bought in round 1. All ride the receipt
    // so featsFor works on receipts exactly as on live state.
    passes: 0,
    maxBuysInRound: 0,
    maxBuyPrice: 0,
    kindsFilled: [],
    patentedRound1: false,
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
    state.mode = mode.id;
    state.rounds = mode.rounds;
    state.target = mode.target;
    // A fresh copy of the mode's quota table, taken at reset time: the
    // probe stages the config tables (to 0, or to a huge quota) BEFORE
    // creating a world, so the staged values land here — and the live
    // game, which never stages, always gets the real table.
    state.quotas = [...mode.quotas];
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
    state.feedback = `Buy letters, form a word, sell it. Reach ${state.target} coins in ${state.rounds} rounds — and earn the quota every round.`;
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
    state.boughtCrashed = false;
    state.patents = [];
    state.patentSpent = 0;
    state.patentIncome = 0;
    state.passes = 0;
    state.maxBuysInRound = 0;
    state.maxBuyPrice = 0;
    state.kindsFilled = [];
    state.patentedRound1 = false;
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
    // v3 feat: buying below the letter's base price is buying a crashed
    // letter — the market sold it cheap after an earlier flood.
    if (price < (BASE_PRICES[letter] ?? 0)) state.boughtCrashed = true;
    // v3.5: the dearest single letter bought (BIG_BUY).
    if (price > state.maxBuyPrice) state.maxBuyPrice = price;
    state.hand.push(letter);
    state.buysThisRound += 1;
    state.feedback = `Bought ${letter} for ${price} coins.`;
    return { ok: true };
  }

  // v3.3 (B3): the patent candidate — see patentCandidateFor above.
  function patentCandidate() {
    return patentCandidateFor(state);
  }

  // v3.3 (B3): patent a letter after selling a word. The price is the
  // letter's CURRENT price, paid once from coins. Only in the round a
  // word was sold (soldThisRound, before endRound) — the patent rides
  // on the sale that just happened. Max PATENT_MAX held; a letter can
  // be patented once. The cost is tracked separately from the round's
  // buy+fee cost (the sale already happened, so it cannot change the
  // sale's profit); the receipt carries patentSpent / patentIncome so
  // the ledger closes: final = 50 + payouts + patentIncome − costs −
  // patentSpent. Income is credited in sellWord / pass, when a price
  // move actually raises a patented letter.
  function patentLetter(letter) {
    if (!canPatentNow(state)) return { ok: false, reason: 'Patent after selling a word — sell first, then patent before buying.' };
    if (state.patents.length >= PATENT_MAX) return { ok: false, reason: `Max ${PATENT_MAX} patents held.` };
    if (state.patents.some((p) => p.letter === letter)) return { ok: false, reason: `${letter} is already patented.` };
    const price = state.prices[letter];
    if (price === undefined) return { ok: false, reason: `${letter} is not on the market.` };
    if (state.coins < price) return { ok: false, reason: `Not enough coins: patenting ${letter} costs ${price}.` };
    state.coins -= price;
    state.patentSpent += price;
    state.patents.push({ letter, cost: price });
    // v3.5: a patent bought while the round is still 1 (PATENT_R1).
    if (state.round === 1) state.patentedRound1 = true;
    state.feedback = `Patented ${letter} for ${price} coins — +${PATENT_INCOME} coin each round its price rises.`;
    return { ok: true, letter, cost: price };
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
    const quota = state.quotas[state.round - 1] || 0;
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
    // v3 (P1 ticket data): capture the per-letter prices BEFORE the
    // sale moves them, and the best sale the rack could have made —
    // the rack is the hand PLUS the formed word (the formed letters
    // already left the hand). bestPct is the sale's share of the best
    // possible sale: the ticket's dominant line ("YOU TOOK 100% OF
    // IT"). Both are computed before any mutation below.
    const pricesBefore = { ...state.prices };
    const rack = [...state.hand, ...state.formed];
    const best = greedyPick(rack, state.prices, state.orders, state.streak, state.roundCost, state.round, state.fillStreak, state.quotas);
    const bestPayout = best === null ? payout : best.payout;
    const bestWord = best === null ? word : best.word;
    const bestPct = bestPayout > 0 ? Math.round((payout / bestPayout) * 100) : 100;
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
    // v3.3 (B3): patent income — every patented letter this sale did
    // NOT use rose by UNUSED_RISE (unless capped at PRICE_MAX), so it
    // pays PATENT_INCOME. A patented letter that was sold fell instead
    // and pays nothing this round. The income lands in coins now, so
    // the receipt's coinsAfter already includes it.
    let patentIncome = 0;
    for (const patent of state.patents) {
      if (word.includes(patent.letter)) continue;
      if ((state.prices[patent.letter] ?? 0) > (pricesBefore[patent.letter] ?? 0)) patentIncome += PATENT_INCOME;
    }
    state.coins += patentIncome;
    state.patentIncome += patentIncome;
    state.wordsSold += 1;
    if (value > state.bestValue) {
      state.bestValue = value;
      state.bestWord = word;
    }
    const quota = state.quotas[state.round - 1] || 0;
    const filledOrder = order === null ? null : { buyer: order.buyer, kind: order.kind, mult: order.mult };
    if (order !== null) state.orders = state.orders.filter((o) => o.id !== order.id);
    // v3.5: the kinds ever filled (KINDS_4 / KIND_COLLECTOR) and the
    // sale's crash — how much inflated price this word flooded
    // (CRASH_10 / CRASH_KING). Both ride the history row so the receipt
    // carries them and featsFor works on receipts exactly as on state.
    if (order !== null && !state.kindsFilled.includes(order.kind)) state.kindsFilled.push(order.kind);
    const saleDeflation = deflationFor(word, pricesBefore);
    state.history.push({
      round: state.round, word, value, mult, payout, bonus, fillBonus, fillRate,
      fillStreak: state.fillStreak, cost: state.roundCost,
      profit: earned - state.roundCost, quota, coinsAfter: state.coins,
      filledOrder: filledOrder === null ? null : filledOrder.buyer,
      filledKind: filledOrder === null ? null : filledOrder.kind,
      deflation: saleDeflation,
      patentIncome,
    });
    state.lastSale = {
      word, value, payout, mult, bonus, fillBonus, fillRate, fillStreak: state.fillStreak,
      filledOrder, dropped, risen, quota,
      // v3 (P1): per-letter prices before → after the sale, the best
      // sale the rack could have made, its share, and the profit.
      priceMoves: [...new Set(word)].map((letter) => ({
        letter, before: pricesBefore[letter], after: state.prices[letter],
      })),
      bestWord, bestPayout, bestPct, profit,
      coinsAfter: state.coins, round: state.round, patentIncome,
    };
    // v3 (P1): the ticket above now carries the sale's arithmetic, so
    // the feedback line stays short and does not duplicate it. In the
    // minus-P1 ablation variant (SHOW_TICKET off) there is no ticket
    // to point at, so the feedback stays a plain sale line instead.
    state.feedback = SHOW_TICKET
      ? `Sold ${word} for ${earned} coins — ticket above.`
      : `Sold ${word} for ${earned} coins.`;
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
    state.passes += 1;
    state.hand = [];
    state.formed = [];
    const pricesBeforePass = { ...state.prices };
    for (const letter of LETTERS) {
      const drift = random() < 0.5 ? -1 : 1;
      state.prices[letter] = Math.min(PRICE_MAX, Math.max(PRICE_MIN, state.prices[letter] + drift));
    }
    // v3.3 (B3): a pass drifts prices too, so a patented letter whose
    // price rose pays its +1 here as well (the run then margin-calls,
    // but the coins are banked).
    let passPatentIncome = 0;
    for (const patent of state.patents) {
      if ((state.prices[patent.letter] ?? 0) > (pricesBeforePass[patent.letter] ?? 0)) passPatentIncome += PATENT_INCOME;
    }
    state.coins += passPatentIncome;
    state.patentIncome += passPatentIncome;
    state.streak = 0;
    state.fillStreak = 0;
    state.roundEarned = 0;
    state.feedback = `Passed for ${REFRESH_FEE} coins: a fresh hand, and the market drifted.`;
    state.soldThisRound = true;
    recordPrices();
    refillHand();
    const margin = checkMargin(0);
    if (margin) {
      state.feedback = `MARGIN CALL — passed round ${state.round} and earned 0, below the quota of ${state.quotas[state.round - 1]}. The Exchange closes your run.`;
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
    // v3.5: the most buys in any one round (BUY_MAX) — read before the
    // round's buy count resets below.
    if (state.buysThisRound > state.maxBuysInRound) state.maxBuysInRound = state.buysThisRound;
    state.buysThisRound = 0;
    state.roundCost = 0;
    state.soldThisRound = false;
    state.roundEarned = 0;
    state.roundsPlayed += 1;
    if (state.round >= state.rounds) {
      state.over = true;
      state.won = state.coins >= state.target;
      state.feedback = state.won
        ? `Target reached — ${state.coins} coins! You win.`
        : `${state.coins} coins — short of the ${state.target} target.`;
      return { events: EVENT_OVER };
    }
    state.round += 1;
    if (state.round === state.rounds) {
      // MARKET CLOSE — the final arc: the old book closes and the final
      // book is dealt fresh as all HIGH VALUE orders at ×2.00, five
      // distinct buyers. The round-10 quota is the highest of the run
      // (see tools/calibrate.mjs: quotas never decrease). In Blitz the
      // same rule fires at round 5 — the finale is the finale in
      // either mode.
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
    // v3 (P8): the best sale is the highest PAYOUT (not the highest
    // base value — bestWord already covers that), and boughtCrashed
    // rides along so featsFor works on the receipt too.
    let bestSale = null;
    for (const h of state.history) {
      if (bestSale === null || h.payout > bestSale.payout) bestSale = { word: h.word, payout: h.payout };
    }
    return {
      mode: state.mode,
      coins: state.coins,
      target: state.target,
      roundsPlayed: state.roundsPlayed,
      rounds: state.rounds,
      wordsSold: state.wordsSold,
      bestWord: state.bestWord,
      bestValue: state.bestValue,
      bestSale,
      boughtCrashed: state.boughtCrashed,
      // v3.3 (B3): the patent book — held patents, total spent, total
      // income. The ledger closes on: final = 50 + Σpayout +
      // patentIncome − Σcost − patentSpent.
      patents: state.patents.map((p) => ({ ...p })),
      patentSpent: state.patentSpent,
      patentIncome: state.patentIncome,
      // v3.5 (Phase A, C5): the feat tracking — passes taken, most buys
      // in a round, dearest letter bought, order kinds filled, patent
      // in round 1. featsFor/medalsFor read these from the receipt.
      passes: state.passes,
      maxBuysInRound: state.maxBuysInRound,
      maxBuyPrice: state.maxBuyPrice,
      kindsFilled: [...state.kindsFilled],
      patentedRound1: state.patentedRound1,
      bestStreak: state.bestStreak,
      bestFillStreak: state.bestFillStreak,
      fillStreak: state.fillStreak,
      streak: state.streak,
      history: state.history.map((h) => ({ ...h })),
      won: state.won,
      over: state.over,
      marginCalled: state.marginCalled,
      marginRound: state.marginRound,
      quotas: [...state.quotas],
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
    patentLetter, patentCandidate,
  };
}
