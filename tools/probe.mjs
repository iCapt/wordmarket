// WORDMARKET — D3 feasibility probe (brief §6). Load-bearing mechanics
// only, in-engine, numeric pass/fail. Run with: node tools/probe.mjs
// Exits 0 only when P1–P9 and the D5 slice all PASS. Any FAIL means
// re-scope to the C1-only fallback (recorded in tools/verify-report.md),
// never a silent cut.
//
// v2: P3 checks the payout (base value × order multiplier + streak
// bonus + fill bonus), P4/D5 drive with the Advisor's survival pick, and
// P6–P8 cover the Order Book, the margin call and the Advisor. P10
// covers the fill streak (+10% a level, cap +50%, reset on a miss/pass).
import { QUOTAS, RUN_SEED } from '../game/src/config.js';
import { LETTERS, PRICE_MAX, PRICE_MIN } from '../game/data/prices.js';
import { MAX_WORD, MIN_WORD, WORDS, WORDS_BY_TIER, WORD_COUNT, WORD_SET } from '../game/data/words.js';
import { advisorPicks, autoplayRound, bestBuyFor, bestOrderFor, bestWordFor, canSpell, createWorld, orderKindsFor, payoutFor, wordValue } from '../game/src/world.js';
import { createRandom } from '../game/src/random.js';

const results = [];
function check(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name} — ${detail}`);
}

// --- Data sanity: the hand-authored word list. ---
{
  const bad = WORDS.filter((w) => !/^[A-Z]+$/.test(w) || w.length < MIN_WORD || w.length > MAX_WORD);
  const dupes = WORDS.length - WORD_SET.size;
  const tierBad = WORDS_BY_TIER.flatMap((tier, i) => tier.filter((w) => w.length !== i + 3));
  check('DATA word list', WORD_COUNT >= 3000 && bad.length === 0 && dupes === 0 && tierBad.length === 0,
    `${WORD_COUNT} words (tiers ${WORDS_BY_TIER.map((t) => t.length).join('/')}), ${bad.length} malformed, ${dupes} duplicates, ${tierBad.length} wrong-tier`);
}

// --- P1: the market shows all 26 letters with prices in range. ---
{
  const world = createWorld(createRandom(RUN_SEED));
  const present = LETTERS.filter((l) => world.state.prices[l] !== undefined);
  const values = LETTERS.map((l) => world.state.prices[l]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  check('P1 market complete', present.length === 26 && min >= PRICE_MIN && max <= PRICE_MAX,
    `${present.length}/26 letters present, prices min ${min} max ${max} (range ${PRICE_MIN}–${PRICE_MAX})`);
}

// --- P2: a valid word is accepted; an invalid word is rejected with feedback. ---
{
  const world = createWorld(createRandom(RUN_SEED));
  // (a) Valid: CAT from a hand that holds it.
  world.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
  world.state.formed = [];
  for (const letter of 'CAT') world.addLetter(world.state.hand.indexOf(letter));
  const validProblem = world.validateFormed();
  const validOk = validProblem === null;
  // (b) Invalid: a word not in the list.
  world.state.hand = ['Z', 'Z', 'Z', 'X', 'Q', 'J', 'B'];
  world.state.formed = ['Z', 'Z', 'Z'];
  const invalidProblem = world.validateFormed();
  const invalidRejected = typeof invalidProblem === 'string' && invalidProblem.length > 0;
  // (c) A letter not in the hand cannot be spelled.
  const spellNo = canSpell('QUIZ', ['C', 'A', 'T', 'X', 'Q', 'Z', 'B']) === false;
  const spellYes = canSpell('CAT', ['C', 'A', 'T', 'X', 'Q', 'Z', 'B']) === true;
  check('P2 word validation', validOk && invalidRejected && spellNo && spellYes,
    `valid CAT accepted=${validOk}; "ZZZ" rejected="${invalidProblem}"; canSpell QUIZ-without-I=${!spellNo ? 'WRONG' : 'false'}; canSpell CAT=${spellYes}`);
}

// --- P3: selling earns coins AND moves prices (sold letters drop, unused rise).
// The payout is the base value × the filled order's multiplier + streak
// bonus + fill bonus; CAT fills no order (no K, no double, 3 letters, starts with a
// consonant, does not end in S, value under 40), so its payout is its
// base value here — but the check uses the general formula either way.
{
  const world = createWorld(createRandom(RUN_SEED));
  world.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
  world.state.formed = [];
  for (const letter of 'CAT') world.addLetter(world.state.hand.indexOf(letter));
  const coinsBefore = world.state.coins;
  const pricesBefore = { ...world.state.prices };
  const expectedValue = wordValue('CAT', pricesBefore);
  const sold = world.sellWord();
  const coinsAfter = world.state.coins;
  const dropped = ['C', 'A', 'T'].filter((l) => world.state.prices[l] < pricesBefore[l]);
  const risen = LETTERS.filter((l) => !'CAT'.includes(l) && world.state.prices[l] > pricesBefore[l]);
  const expectedPayout = Math.round(expectedValue * sold.mult) + sold.bonus + sold.fillBonus;
  check('P3 sell moves the market', sold.ok && coinsAfter - coinsBefore === sold.payout
    && sold.value === expectedValue && sold.payout === expectedPayout
    && dropped.length >= 1 && risen.length >= 1,
    `CAT sold: value ${sold.value} (expected ${expectedValue}), mult ×${sold.mult}, payout ${sold.payout} (expected ${expectedPayout}); coins ${coinsBefore} → ${coinsAfter}; dropped ${dropped.length} (${dropped.join('')}); risen ${risen.length} letters`);
}

// --- P4: a full 10-round game completes with a score receipt. ---
// The autopilot is the Advisor's strategy (world.js autoplayRound):
// buy the letter that unlocks the best net payout, sell the survival
// pick, pass only when the hand spells nothing.
function playFullGame(seed) {
  const world = createWorld(createRandom(seed));
  let rounds = 0;
  while (!world.state.over && rounds < 12) {
    rounds += 1;
    autoplayRound(world);
  }
  return world;
}
{
  const world = playFullGame(RUN_SEED);
  const receipt = world.receipt();
  check('P4 full 10-round game', world.state.over && receipt.roundsPlayed === 10
    && typeof receipt.coins === 'number' && receipt.history.length === receipt.wordsSold
    && receipt.history.length <= 10,
    `over=${world.state.over}, roundsPlayed=${receipt.roundsPlayed}, wordsSold=${receipt.wordsSold} (history ${receipt.history.length}), coins=${receipt.coins}, best=${receipt.bestWord || '(none)'} ${receipt.bestValue}, won=${receipt.won}`);
}

// --- P5: determinism — the same seed gives the same opening state. ---
{
  const a = createWorld(createRandom(RUN_SEED));
  const b = createWorld(createRandom(RUN_SEED));
  const c = createWorld(createRandom(RUN_SEED + 1));
  const same = a.snapshot() === b.snapshot();
  const different = a.snapshot() !== c.snapshot();
  check('P5 determinism', same && different,
    `same seed identical=${same}; different seed differs=${different}; opening hand ${a.state.hand.join('')}`);
}

// --- D5 slice: ONE full round (buy → form → sell → market updates → receipt line). ---
{
  const world = createWorld(createRandom(RUN_SEED));
  // The opening hand is guaranteed to spell a word (world.js reset), so
  // a survival pick should exist; the autopilot's buy is the letter that
  // unlocks the best net payout, if one beats selling now.
  const buy = bestBuyFor(world.state.hand, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost, world.state.coins);
  const bought = buy === null ? { ok: true, skipped: true } : world.buyLetter(buy.letter);
  const advice = advisorPicks(world.state.hand, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost, world.state.round);
  let sold = null;
  if (advice.survival !== null) {
    for (const letter of advice.survival.word) world.addLetter(world.state.hand.indexOf(letter));
    sold = world.sellWord();
  }
  world.endRound();
  const receipt = world.receipt();
  const line = receipt.history[0];
  const sliceOk = bought.ok && sold !== null && sold.ok && world.state.round === 2
    && line !== undefined && line.word === advice.survival.word && line.coinsAfter === world.state.coins
    && line.payout === sold.payout
    && world.state.lastSale !== null && world.state.lastSale.dropped.length >= 1;
  check('D5 slice (one full round)', sliceOk,
    `buy ${buy === null ? '(none beats selling now)' : `${buy.letter} for ${buy.word}`} ok=${bought.ok}; sold ${advice.survival === null ? '(none)' : advice.survival.word} for ${sold === null ? 0 : sold.payout}; round now ${world.state.round}; receipt line word=${line === undefined ? '(none)' : line.word} coinsAfter=${line === undefined ? 0 : line.coinsAfter}; market moved=${world.state.lastSale === null ? 'no' : 'yes'}`);
}

// --- P6: the Order Book — 3 live orders in round 1, distinct buyers,
// ×2.00 to start; a matching sale fills at ×2; an unfilled order decays
// 5% a round and the book tops up to the next round's target.
{
  const world = createWorld(createRandom(RUN_SEED));
  const opening = world.state.orders;
  const buyersOk = new Set(opening.map((o) => o.buyer)).size === opening.length;
  const kindsOk = opening.every((o) => ['HAS_K', 'ENDS_S', 'LONG_6', 'DOUBLE', 'VOWEL_START', 'HIGH_VALUE'].includes(o.kind));
  const multOk = opening.every((o) => o.mult === 2.0);
  // A staged fill: one live HAS_K order, a hand spelling KITE.
  world.state.orders = [{ id: 99, buyer: 'MS. KESTREL', kind: 'HAS_K', mult: 2.0, roundsOld: 0 }];
  world.state.hand = ['K', 'I', 'T', 'E', 'X', 'Q', 'Z'];
  world.state.formed = [];
  for (const letter of 'KITE') world.addLetter(world.state.hand.indexOf(letter));
  const value = wordValue('KITE', world.state.prices);
  const kinds = orderKindsFor('KITE', value);
  const sold = world.sellWord();
  const filledOk = sold.ok && sold.filledOrder !== null && sold.filledOrder.buyer === 'MS. KESTREL'
    && sold.mult === 2.0 && sold.payout === Math.round(value * 2.0) + sold.bonus + sold.fillBonus
    && sold.fillBonus === Math.round(Math.round(value * 2.0) * 0.10) && world.state.fillStreak === 1
    && kinds.includes('HAS_K') && world.state.orders.length === 0;
  // Decay: an unfilled order loses 5% at the round change and the book
  // tops up 3 → 4 for round 2. (The round-1 quota is staged to 0 here
  // so the CAT sale — payout 13 — does not margin-call first; P7
  // covers the margin call itself.)
  const savedQuota = QUOTAS[0];
  let decayOk = false;
  let kept = undefined;
  let bookSize = 0;
  let roundNow = 0;
  try {
    QUOTAS[0] = 0;
    const world2 = createWorld(createRandom(RUN_SEED));
    world2.state.orders = [{ id: 7, buyer: 'MR. HAWK', kind: 'LONG_6', mult: 2.0, roundsOld: 0 }];
    world2.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
    world2.state.formed = [];
    for (const letter of 'CAT') world2.addLetter(world2.state.hand.indexOf(letter));
    const sold2 = world2.sellWord();
    world2.endRound();
    kept = world2.state.orders.find((o) => o.id === 7);
    bookSize = world2.state.orders.length;
    roundNow = world2.state.round;
    decayOk = sold2.ok && sold2.filledOrder === null && kept !== undefined
      && Math.abs(kept.mult - 1.9) < 1e-9 && kept.roundsOld === 1
      && bookSize === 4 && roundNow === 2;
  } finally {
    QUOTAS[0] = savedQuota;
  }
  check('P6 Order Book (fill ×2, decay, top-up)', opening.length === 3 && buyersOk && kindsOk && multOk && filledOk && decayOk,
    `round 1 book: ${opening.length} orders, distinct buyers=${buyersOk}, kinds valid=${kindsOk}, mult ×2.00=${multOk}; KITE fill: ok=${filledOk} (payout ${sold === null ? 0 : sold.payout} = 2×${value}); decay: mult ${kept === undefined ? '?' : kept.mult.toFixed(2)}, book now ${bookSize} orders, round ${roundNow}`);
}

// --- P7: the margin call — a round's payout below the quota ends the run.
// QUOTAS is a module-level array, so the probe stages a huge round-1
// quota and restores it afterwards.
{
  const saved = QUOTAS[0];
  let sellCall = false;
  let passCall = false;
  try {
    QUOTAS[0] = 10000;
    const world = createWorld(createRandom(RUN_SEED));
    world.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
    world.state.formed = [];
    for (const letter of 'CAT') world.addLetter(world.state.hand.indexOf(letter));
    const sold = world.sellWord();
    sellCall = sold.ok && world.state.over && world.state.marginCalled && world.state.marginRound === 1 && !world.state.won;
    const world2 = createWorld(createRandom(RUN_SEED));
    const passed = world2.pass();
    passCall = passed.ok && world2.state.over && world2.state.marginCalled && world2.state.marginRound === 1;
  } finally {
    QUOTAS[0] = saved;
  }
  check('P7 margin call (sale + pass below quota)', sellCall && passCall,
    `sell below quota ends run=${sellCall}; pass below quota ends run=${passCall}; quota restored to ${QUOTAS[0]}`);
}

// --- P8: the Advisor — up to 3 picks, all spellable, sorted by payout;
// the survival pick is the top payout and the market fix is a different
// word; every payout matches the payout formula.
{
  const world = createWorld(createRandom(RUN_SEED));
  const { picks, survival, marketFix, quota } = advisorPicks(
    world.state.hand, world.state.prices, world.state.orders,
    world.state.streak, world.state.roundCost, world.state.round,
  );
  const spellable = picks.every((p) => canSpell(p.word, world.state.hand));
  const sorted = picks.every((p, i) => i === 0 || p.payout <= picks[i - 1].payout);
  const formula = picks.every((p) => {
    const f = payoutFor(p.word, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost);
    return p.value === f.value && p.payout === f.payout && p.mult === f.mult;
  });
  const slotsOk = survival !== null && survival === picks[0]
    && (picks.length < 2 || marketFix === null || marketFix.word !== survival.word);
  const quotaOk = quota === (QUOTAS[0] || 0) && picks.every((p) => p.meetsQuota === (p.payout >= quota));
  check('P8 Advisor (3 picks, survival + market fix)', picks.length >= 1 && picks.length <= 3 && spellable && sorted && formula && slotsOk && quotaOk,
    `${picks.length} picks (survival ${survival === null ? '(none)' : `${survival.word} +${survival.payout}`}, market fix ${marketFix === null ? '(none)' : marketFix.word}); spellable=${spellable}, sorted=${sorted}, formula=${formula}, quota ${quota}`);
}

// --- P9: bestBuyFor — the buy that unlocks the best net payout.
// Property test on a staged hand (Q U I C A E X: no T, so QUITE is one
// letter away): the returned letter must be the word's one missing
// letter, the net must beat selling the best word the hand already
// spells, and the net must equal payout-after-buy minus the price.
// With 0 coins no buy is possible.
{
  const world = createWorld(createRandom(RUN_SEED));
  world.state.hand = ['Q', 'U', 'I', 'C', 'A', 'E', 'X'];
  const buy = bestBuyFor(world.state.hand, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost, world.state.coins);
  let propsOk = false;
  let detail = '';
  if (buy !== null) {
    const have = {};
    for (const l of world.state.hand) have[l] = (have[l] || 0) + 1;
    const missing = [];
    const need = {};
    for (const l of buy.word) need[l] = (need[l] || 0) + 1;
    for (const l of Object.keys(need)) {
      for (let i = 0; i < need[l] - (have[l] || 0); i += 1) missing.push(l);
    }
    const now = advisorPicks(world.state.hand, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost, world.state.round);
    const bestNow = now.survival === null ? 0 : now.survival.payout;
    const price = world.state.prices[buy.letter];
    const after = payoutFor(buy.word, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost + price);
    propsOk = missing.length === 1 && missing[0] === buy.letter
      && buy.net > bestNow && buy.net === after.payout - price && buy.payout === after.payout;
    detail = `buy ${buy.letter} unlocks ${buy.word} (net ${buy.net} vs sell-now ${bestNow}, price ${price})`;
  } else {
    detail = 'no buy found';
  }
  const broke = createWorld(createRandom(RUN_SEED));
  broke.state.hand = ['Q', 'U', 'I', 'C', 'A', 'E', 'X'];
  broke.state.coins = 0;
  const none = bestBuyFor(broke.state.hand, broke.state.prices, broke.state.orders, broke.state.streak, broke.state.roundCost, broke.state.coins);
  check('P9 bestBuyFor (one-away unlock, net beats sell-now)', propsOk && none === null,
    `${detail}; 0 coins -> ${none === null ? 'null' : 'a buy (WRONG)'}`);
}

// --- P10: the fill streak — consecutive fills pay +10% a level, capped
// at +50% from the 5th fill; a sale that fills no order resets the
// streak to 0, and so does a pass. Quotas are staged to 0 so no staged
// sale margin-calls mid-test.
{
  const saved = [...QUOTAS];
  let seqOk = false;
  let seqDetail = '';
  let missOk = false;
  let passOk = false;
  try {
    for (let i = 0; i < QUOTAS.length; i += 1) QUOTAS[i] = 0;
    // (a) Six staged fills in a row: KITE fills a fresh HAS_K order each
    // round. Expected rates: 10/20/30/40/50/50%.
    const world = createWorld(createRandom(RUN_SEED));
    const rates = [];
    let fillsOk = true;
    for (let n = 0; n < 6; n += 1) {
      world.state.orders = [{ id: 100 + n, buyer: 'MS. KESTREL', kind: 'HAS_K', mult: 2.0, roundsOld: 0 }];
      world.state.hand = ['K', 'I', 'T', 'E', 'X', 'Q', 'Z'];
      world.state.formed = [];
      for (const letter of 'KITE') world.addLetter(world.state.hand.indexOf(letter));
      const base = Math.round(wordValue('KITE', world.state.prices) * 2.0);
      const sold = world.sellWord();
      const expectedRate = Math.min(0.10 * (n + 1), 0.50);
      rates.push(sold.fillRate);
      if (!sold.ok || sold.fillBonus !== Math.round(base * expectedRate)
        || Math.abs(sold.fillRate - expectedRate) > 1e-9
        || world.state.fillStreak !== n + 1
        || sold.payout !== base + sold.bonus + sold.fillBonus) fillsOk = false;
      world.endRound();
    }
    seqOk = fillsOk && rates.map((r) => Math.round(r * 100)).join(',') === '10,20,30,40,50,50'
      && world.state.bestFillStreak === 6;
    seqDetail = `rates ${rates.map((r) => `${Math.round(r * 100)}%`).join('/')}, best ${world.state.bestFillStreak}`;
    // (b) A fill, then a sale that fills no order: the streak resets.
    const world2 = createWorld(createRandom(RUN_SEED));
    world2.state.orders = [{ id: 201, buyer: 'MS. KESTREL', kind: 'HAS_K', mult: 2.0, roundsOld: 0 }];
    world2.state.hand = ['K', 'I', 'T', 'E', 'X', 'Q', 'Z'];
    world2.state.formed = [];
    for (const letter of 'KITE') world2.addLetter(world2.state.hand.indexOf(letter));
    world2.sellWord();
    world2.endRound();
    world2.state.orders = [{ id: 202, buyer: 'MR. HAWK', kind: 'LONG_6', mult: 2.0, roundsOld: 0 }];
    world2.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
    world2.state.formed = [];
    for (const letter of 'CAT') world2.addLetter(world2.state.hand.indexOf(letter));
    const sold2 = world2.sellWord();
    missOk = world2.state.fillStreak === 0 && sold2.fillBonus === 0 && sold2.fillRate === 0;
    // (c) A fill, then a pass next round: the streak resets.
    const world3 = createWorld(createRandom(RUN_SEED));
    world3.state.orders = [{ id: 301, buyer: 'MS. KESTREL', kind: 'HAS_K', mult: 2.0, roundsOld: 0 }];
    world3.state.hand = ['K', 'I', 'T', 'E', 'X', 'Q', 'Z'];
    world3.state.formed = [];
    for (const letter of 'KITE') world3.addLetter(world3.state.hand.indexOf(letter));
    world3.sellWord();
    world3.endRound();
    const passed = world3.pass();
    passOk = passed.ok && world3.state.fillStreak === 0;
  } finally {
    for (let i = 0; i < QUOTAS.length; i += 1) QUOTAS[i] = saved[i];
  }
  check('P10 fill streak (+10%/level, cap +50%, reset)', seqOk && missOk && passOk,
    `6 fills: ${seqDetail}; miss resets=${missOk}; pass resets=${passOk}; quotas restored`);
}

// --- P11: the MARKET CLOSE — round 10 deals a fresh book of 5 orders,
// all HIGH VALUE at ×2.00, roundsOld 0, five distinct buyers. Quotas
// are staged to 0 so the autopilot cannot margin-call mid-test.
{
  const saved = [...QUOTAS];
  let ok = false;
  let detail = '';
  try {
    for (let i = 0; i < QUOTAS.length; i += 1) QUOTAS[i] = 0;
    const world = createWorld(createRandom(RUN_SEED));
    for (let n = 0; n < 9; n += 1) autoplayRound(world);
    const orders = world.state.orders;
    const buyers = new Set(orders.map((o) => o.buyer));
    ok = world.state.round === 10 && orders.length === 5
      && orders.every((o) => o.kind === 'HIGH_VALUE')
      && orders.every((o) => o.mult === 2.0)
      && orders.every((o) => o.roundsOld === 0)
      && buyers.size === 5;
    detail = `round ${world.state.round}, ${orders.length} orders: ${orders.map((o) => `${o.buyer} ${o.kind} ×${o.mult.toFixed(2)}`).join(' | ')}`;
  } finally {
    for (let i = 0; i < QUOTAS.length; i += 1) QUOTAS[i] = saved[i];
  }
  check('P11 MARKET CLOSE (round 10: 5× HIGH VALUE ×2.00)', ok, detail);
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks PASS.`);
if (failed.length > 0) {
  console.log('FAILED:', failed.map((r) => r.name).join(', '));
  process.exit(1);
}
