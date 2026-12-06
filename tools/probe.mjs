// WORDMARKET — D3 feasibility probe (brief §6). Load-bearing mechanics
// only, in-engine, numeric pass/fail. Run with: node tools/probe.mjs
// Exits 0 only when P1–P32 and the D5 slice all PASS. Any FAIL means
// re-scope to the C1-only fallback (recorded in tools/verify-report.md),
// never a silent cut.
//
// v2: P3 checks the payout (base value × order multiplier + streak
// bonus + fill bonus), P4/D5 drive with the greedy pick, and
// P6–P8 cover the Order Book, the margin call and the greedy pick. P10
// covers the fill streak (+10% a level, cap +50%, reset on a miss/pass).
// v3: P12 covered the paid Advisor (revealTags as a world action, the
// autopilot paid it), P13 the win rate at the new target 1,000,
// P14 the sale ticket's data, P15 the twelve feats.
// v3.3: P18 the Letter Patent action (B3), P19 the autopilot pricing
// patents, P20 patent determinism, P21 the D10 counter-table premises.
// v3.4 Phase B: P22 the six medals, P23 the Blitz win rate at its
// calibrated target, P24 the Blitz autoplay + MARKET CLOSE at round 5,
// P25 the career totals, P26 the mode plumbing, P27 Blitz determinism.
// v3.5 Phase A: P15 rewritten for 24 feats, P22 for 12 medals, P25
// for the persistent career (seed + session); P28 the career store,
// P29 the seeded career's reproducibility, P30 the select screen's
// per-mode data, P31 the cover density cut, P32 the new feat tracking.
// v3.6: the Advisor is REMOVED — P8 checks the greedy pick (top payout,
// formula, no advisorPicks export), P12 checks that no reveal path
// exists anywhere (world / config / input / render) and the autopilot
// pays buys only, P21's D10 margin-call counter is the payout-vs-quota
// read (free), P31 checks the per-tile sparklines are RESTORED.
import { BLITZ_QUOTAS, BLITZ_TARGET_COINS, ORDER_DECAY, PATENT_INCOME, PATENT_MAX, QUOTAS, RUN_SEED, TARGET_COINS } from '../game/src/config.js';
import { BASE_PRICES, LETTERS, PRICE_MAX, PRICE_MIN, SELL_DROP } from '../game/data/prices.js';
import { MAX_WORD, MIN_WORD, WORDS, WORDS_BY_TIER, WORD_COUNT, WORD_SET } from '../game/data/words.js';
import { autoplayRound, bestBuyFor, bestOrderFor, bestWordFor, canPatentNow, canSpell, careerTotals, createWorld, deflationFor, featsFor, greedyPick, medalsFor, orderKindsFor, patentCandidateFor, payoutFor, wordValue } from '../game/src/world.js';
import { appendStoredReceipt, careerFromReceipts, mergeCareer, readStoredReceipts, seedReceipts, writeStoredReceipts } from '../game/src/career.js';
import { createRandom } from '../game/src/random.js';
import CAREER_JSON from '../game/data/career.json' with { type: 'json' };
import { readFileSync } from 'node:fs';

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
// The autopilot is the greedy strategy (world.js autoplayRound):
// buy the letter that unlocks the best net payout, sell the greedy
// pick, pass only when the hand spells nothing.
function playFullGame(seed, modeId = 'standard') {
  const world = createWorld(createRandom(seed), modeId);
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
  // a greedy pick should exist; the autopilot's buy is the letter that
  // unlocks the best net payout, if one beats selling now.
  const buy = bestBuyFor(world.state.hand, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost, world.state.coins);
  const bought = buy === null ? { ok: true, skipped: true } : world.buyLetter(buy.letter);
  const best = greedyPick(world.state.hand, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost, world.state.round);
  let sold = null;
  if (best !== null) {
    for (const letter of best.word) world.addLetter(world.state.hand.indexOf(letter));
    sold = world.sellWord();
  }
  world.endRound();
  const receipt = world.receipt();
  const line = receipt.history[0];
  const sliceOk = bought.ok && sold !== null && sold.ok && world.state.round === 2
    && line !== undefined && line.word === best.word && line.coinsAfter === world.state.coins
    && line.payout === sold.payout
    && world.state.lastSale !== null && world.state.lastSale.dropped.length >= 1;
  check('D5 slice (one full round)', sliceOk,
    `buy ${buy === null ? '(none beats selling now)' : `${buy.letter} for ${buy.word}`} ok=${bought.ok}; sold ${best === null ? '(none)' : best.word} for ${sold === null ? 0 : sold.payout}; round now ${world.state.round}; receipt line word=${line === undefined ? '(none)' : line.word} coinsAfter=${line === undefined ? 0 : line.coinsAfter}; market moved=${world.state.lastSale === null ? 'no' : 'yes'}`);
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

// --- P8 (v3.6): NO Advisor — the greedy pick is the single top-payout
// word the hand can spell; its payout matches the payout formula, it
// is spellable, and it beats every other spellable word's payout. The
// Advisor export is gone from world.js (source check) — no
// advisorPicks, no SURVIVAL PICK / MARKET FIX tags anywhere in the
// game source. The greedy pick is the reference strategy the autopilot
// plays, never a player-facing recommendation.
{
  const world = createWorld(createRandom(RUN_SEED));
  const best = greedyPick(
    world.state.hand, world.state.prices, world.state.orders,
    world.state.streak, world.state.roundCost, world.state.round,
  );
  const spellable = best !== null && canSpell(best.word, world.state.hand);
  const formula = best !== null && (() => {
    const f = payoutFor(best.word, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost);
    return best.value === f.value && best.payout === f.payout && best.mult === f.mult;
  })();
  const quotaOk = best !== null && best.meetsQuota === (best.payout >= (QUOTAS[0] || 0));
  // The greedy pick is the top payout: no other spellable word pays more.
  let topOk = best !== null;
  if (best !== null) {
    for (const word of WORDS) {
      if (word.length < MIN_WORD || word.length > MAX_WORD) continue;
      if (!canSpell(word, world.state.hand)) continue;
      const p = payoutFor(word, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost);
      if (p.payout > best.payout || (p.payout === best.payout && word.localeCompare(best.word) < 0)) { topOk = false; break; }
    }
  }
  const worldSrc = readFileSync(new URL('../game/src/world.js', import.meta.url), 'utf8');
  const noAdvisorExport = !worldSrc.includes('advisorPicks') && !worldSrc.includes('SURVIVAL PICK')
    && !worldSrc.includes('MARKET FIX') && !worldSrc.includes('revealTags') && !worldSrc.includes('tagsRevealed');
  check('P8 no Advisor (greedy pick is top payout, formula holds, Advisor export absent)', spellable && formula && quotaOk && topOk && noAdvisorExport,
    `greedy pick ${best === null ? '(none)' : `${best.word} +${best.payout}`} (quota ${QUOTAS[0]}); spellable=${spellable}, formula=${formula}, quota flag=${quotaOk}, top payout=${topOk}, Advisor export absent=${noAdvisorExport}`);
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
    const now = greedyPick(world.state.hand, world.state.prices, world.state.orders, world.state.streak, world.state.roundCost, world.state.round);
    const bestNow = now === null ? 0 : now.payout;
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

// --- P12 (v3.6): NO reveal path — there is no Advisor to pay for.
// The world exposes no revealTags action; config has no ADVISOR_FEE /
// ADVISOR_PRICED; input has no ACTION_REVEAL / KeyR / ACTION_COMPARE /
// KeyC; render has no drawCompare, no COMPARE button, no REVEAL TAGS
// button. The autopilot pays buys only: one autoplayRound costs
// exactly its buy (H for 3, the D5 buy) and sells HEAVIER for 68.
{
  const world = createWorld(createRandom(RUN_SEED));
  const noRevealAction = world.revealTags === undefined && world.state.tagsRevealed === undefined;
  const configSrc = readFileSync(new URL('../game/src/config.js', import.meta.url), 'utf8');
  const noConfigAdvisor = !/export const ADVISOR_/.test(configSrc) && !configSrc.includes('revealTags');
  const inputSrc = readFileSync(new URL('../game/src/input.js', import.meta.url), 'utf8');
  const noInputAdvisor = !inputSrc.includes('ACTION_REVEAL') && !inputSrc.includes('ACTION_COMPARE')
    && !inputSrc.includes('KeyR') && !inputSrc.includes('KeyC');
  const renderSrc = readFileSync(new URL('../game/src/render.js', import.meta.url), 'utf8');
  const noRenderAdvisor = !renderSrc.includes('drawCompare') && !renderSrc.includes('REVEAL TAGS')
    && !renderSrc.includes('COMPARE [C]') && !renderSrc.includes('advisorPicks');
  const mainSrc = readFileSync(new URL('../game/src/main.js', import.meta.url), 'utf8');
  const noMainAdvisor = !mainSrc.includes('revealTags') && !mainSrc.includes('ACTION_COMPARE')
    && !mainSrc.includes('ACTION_REVEAL') && !mainSrc.includes('ui.compare') && !mainSrc.includes('buttons.compare');
  const auto = createWorld(createRandom(RUN_SEED));
  const played = autoplayRound(auto);
  const line = auto.receipt().history[0];
  const autoOk = played.sold && line !== undefined && line.word === 'HEAVIER' && line.payout === 68
    && line.cost === 3 && line.coinsAfter === 50 - line.cost + 68;
  check('P12 no Advisor (no reveal path anywhere, autopilot pays buys only)', noRevealAction && noConfigAdvisor && noInputAdvisor && noRenderAdvisor && noMainAdvisor && autoOk,
    `world.revealTags absent=${noRevealAction}; config clean=${noConfigAdvisor}; input clean=${noInputAdvisor}; render clean=${noRenderAdvisor}; main clean=${noMainAdvisor}; autopilot round: cost ${line === undefined ? '?' : line.cost} (buy 3 only), payout ${line === undefined ? '?' : line.payout}, coinsAfter ${line === undefined ? '?' : line.coinsAfter}`);
}

// --- P13 (v3): P3 — the autopilot's win rate at the new target 1,000
// (v3.6: no fee paid — buys and patents only). The blueprint fallback
// fires below 40% (20/50); the canonical run must still win (1,288 coins).
{
  let wins400 = 0;
  let wins1000 = 0;
  for (let s = 0; s < 50; s += 1) {
    const world = playFullGame(RUN_SEED + s * 7919);
    const receipt = world.receipt();
    // Count from the receipt, not state.won: state.won uses the
    // CURRENT target (1,000), so it cannot measure the old one.
    if (receipt.roundsPlayed === 10 && !receipt.marginCalled && receipt.coins >= 400) wins400 += 1;
    if (receipt.roundsPlayed === 10 && !receipt.marginCalled && receipt.coins >= 1000) wins1000 += 1;
  }
  const canonical = playFullGame(RUN_SEED);
  const canonicalOk = canonical.state.won && canonical.receipt().coins === 1288;
  check('P13 win rate at target 1000 (P3, 50 seeds)', wins1000 >= 20 && canonicalOk,
    `wins at 400: ${wins400}/50; wins at 1000: ${wins1000}/50 (fallback <20); canonical run ${canonical.receipt().coins} coins, won=${canonical.state.won}, target=${TARGET_COINS}`);
}

// --- P14 (v3): P1 — the sale ticket's data: per-letter prices before
// → after, the best sale the rack could have made, its share, profit.
{
  // (a) A staged CAT sale: 3 distinct letters, each drops by
  // SELL_DROP (floored at PRICE_MIN).
  const world = createWorld(createRandom(RUN_SEED));
  world.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
  world.state.formed = [];
  for (const letter of 'CAT') world.addLetter(world.state.hand.indexOf(letter));
  const pricesBefore = { ...world.state.prices };
  const sold = world.sellWord();
  const sale = world.state.lastSale;
  const movesOk = sold.ok && sale !== null && sale.priceMoves.length === 3
    && sale.priceMoves.every((m) => m.before === pricesBefore[m.letter]
      && m.after === Math.max(PRICE_MIN, m.before - SELL_DROP)
      && 'CAT'.includes(m.letter));
  const bestOk = sale !== null && typeof sale.bestWord === 'string'
    && sale.bestPayout >= sale.payout && sale.bestPct >= 1 && sale.bestPct <= 100
    && sale.profit === sale.payout; // no buys this round: cost 0
  // (b) The cover shot's ticket (9 autoplay rounds): BRAVING +190, the
  // best sale the rack could make (100%), golden per-letter prices,
  // profit 172 (190 − 18 buys, no reveal fee in v3.6), coins 1116
  // (1101 + 15 net patent income: 18 income − 3 spent on H/A/L at
  // 1 coin each).
  const cover = createWorld(createRandom(RUN_SEED));
  for (let i = 0; i < 9; i += 1) autoplayRound(cover);
  const coverSale = cover.state.lastSale;
  const golden = [['B', 13, 11], ['R', 2, 1], ['A', 4, 2], ['V', 11, 9], ['I', 1, 1], ['N', 4, 2], ['G', 9, 7]];
  const coverOk = coverSale !== null && coverSale.word === 'BRAVING' && coverSale.payout === 190
    && coverSale.bestPct === 100 && coverSale.bestWord === 'BRAVING' && coverSale.bestPayout === 190
    && coverSale.profit === 172 && cover.state.coins === 1116
    && coverSale.priceMoves.length === 7
    && golden.every(([letter, before, after]) => {
      const m = coverSale.priceMoves.find((p) => p.letter === letter);
      return m !== undefined && m.before === before && m.after === after;
    });
  check('P14 sale ticket data (price moves, best sale %, profit)', movesOk && bestOk && coverOk,
    `CAT: moves ok=${movesOk}, best ${sale === null ? '?' : `${sale.bestWord} +${sale.bestPayout} (${sale.bestPct}%)`}, profit ${sale === null ? '?' : sale.profit}; cover ticket: ${coverSale === null ? '?' : `${coverSale.word} +${coverSale.payout}, best ${coverSale.bestPct}%, profit ${coverSale.profit}, coins ${cover.state.coins}`}`);
}

// --- P15 (v3, v3.4 Phase B: 6 → 12 feats; v3.5 Phase A: 12 → 24):
// the twenty-four feats — all-earned and none-earned fixtures, the
// canonical run's real feats (21/24 — only the 200+ sale, the 2× quota
// sale and the Blitz win are unearned: the best sale is BRAVING +190,
// the best quota multiple 189/133 = 1.42×, and the run is standard),
// the canonical Blitz run's feats (20/24) and the cover state (9
// rounds played, run not yet won: 16/24). The all-earned fixture is a
// CONDITION-COVERAGE fixture, not a playable game: no single coherent
// game can earn all 24 (FILLS_10 needs 10 rounds, BLITZ_WIN needs a
// 5-round Blitz game), so it carries the fields each condition reads.
{
  const filler = Array.from({ length: 7 }, () => ({ word: 'CATS', payout: 100, filledOrder: 'MR. HAWK', filledKind: 'HAS_K', quota: 46, deflation: 12 }));
  const all = {
    history: [
      { word: 'DRAGONED', payout: 262, filledOrder: 'MS. KESTREL', filledKind: 'HIGH_VALUE', quota: 100, deflation: 18 },
      { word: 'BRAVING', payout: 190, filledOrder: 'CAPT. LARK', filledKind: 'HIGH_VALUE', quota: 90, deflation: 12 },
      { word: 'EQUIPS', payout: 147, filledOrder: 'MS. KESTREL', filledKind: 'VOWEL_START', quota: 70, deflation: 11 },
      ...filler,
    ],
    bestStreak: 7, bestFillStreak: 6, won: true, marginCalled: false, boughtCrashed: true,
    patents: [{ letter: 'H', cost: 1 }, { letter: 'A', cost: 1 }, { letter: 'L', cost: 1 }],
    patentIncome: 20, rounds: 10, mode: 'blitz',
    passes: 0, maxBuysInRound: 3, maxBuyPrice: 12,
    kindsFilled: ['HAS_K', 'HIGH_VALUE', 'VOWEL_START', 'LONG_6'],
    patentedRound1: true,
  };
  const allFeats = featsFor(all);
  const allOk = allFeats.length === 24 && allFeats.every((f) => f.earned);
  const none = {
    history: [], bestStreak: 0, bestFillStreak: 0, won: false, marginCalled: true,
    boughtCrashed: false, patents: [], patentIncome: 0, rounds: 10, mode: 'standard',
    passes: 1, maxBuysInRound: 0, maxBuyPrice: 0, kindsFilled: [], patentedRound1: false,
  };
  const noneFeats = featsFor(none);
  const noneOk = noneFeats.length === 24 && noneFeats.every((f) => !f.earned);
  const canonical = playFullGame(RUN_SEED);
  const realFeats = featsFor(canonical.receipt());
  const earnedIds = realFeats.filter((f) => f.earned).map((f) => f.id);
  const realOk = earnedIds.join(',') === 'STREAK_5,FILLS_3,SURVIVED_CALL,WORD_7,BOUGHT_CRASHED,WORD_8,FILLS_10,PATENT_3,PATENT_20,CLEAN_SHEET,FILL_STREAK_5,CRASH_10,BUY_MAX,NO_PASS,KINDS_4,PATENT_R1,BIG_BUY,DOUBLE_WORD,VOWEL_WORD,SALE_150,HIGH_FILL'
    && canonical.receipt().bestSale.word === 'BRAVING' && canonical.receipt().bestSale.payout === 190;
  // The canonical Blitz game: 20/24 — no 200+ sale (best 164), no 10
  // fills in 5 rounds, no PATENT +20 (income 8), fewer than 4 kinds.
  const blitz = playFullGame(RUN_SEED, 'blitz');
  const blitzFeats = featsFor(blitz.receipt());
  const blitzIds = blitzFeats.filter((f) => f.earned).map((f) => f.id);
  const blitzOk = blitzIds.join(',') === 'STREAK_5,FILLS_3,SURVIVED_CALL,WORD_7,BOUGHT_CRASHED,WORD_8,PATENT_3,CLEAN_SHEET,DOUBLE_QUOTA,FILL_STREAK_5,CRASH_10,BUY_MAX,NO_PASS,BLITZ_WIN,PATENT_R1,BIG_BUY,DOUBLE_WORD,VOWEL_WORD,SALE_150,HIGH_FILL';
  // The cover state: 9 rounds played, not yet won — NO MARGIN CALL,
  // 10 FILLS, PATENT +20, CLEAN SHEET, 200+ SALE, 2× QUOTA SALE and
  // BLITZ WIN are all still unearned.
  const cover = createWorld(createRandom(RUN_SEED));
  for (let i = 0; i < 9; i += 1) autoplayRound(cover);
  const coverFeats = featsFor(cover.state);
  const coverIds = coverFeats.filter((f) => f.earned).map((f) => f.id);
  const coverOk = coverIds.join(',') === 'STREAK_5,FILLS_3,WORD_7,BOUGHT_CRASHED,WORD_8,PATENT_3,FILL_STREAK_5,CRASH_10,BUY_MAX,KINDS_4,PATENT_R1,BIG_BUY,DOUBLE_WORD,VOWEL_WORD,SALE_150,HIGH_FILL'
    && cover.state.coins === 1116;
  check('P15 twenty-four feats (all / none / canonical 21-of-24 / Blitz 20-of-24 / cover 16-of-24)', allOk && noneOk && realOk && blitzOk && coverOk,
    `all-earned fixture: ${allFeats.filter((f) => f.earned).length}/24; none-earned fixture: ${noneFeats.filter((f) => f.earned).length}/24; canonical: ${earnedIds.length}/24, best sale ${canonical.receipt().bestSale.word} +${canonical.receipt().bestSale.payout}; Blitz: ${blitzIds.length}/24; cover: ${coverIds.length}/24, coins ${cover.state.coins}`);
}

// --- P16 (v3.2 Tier 2): the D6 market-index sparkline data — the
// receipt's priceHistory gives the mean letter price after every round
// (opening + after each sale); the index is defined for every round,
// stays inside the price range, and the canonical run's start/end
// values (4.2 → 8.2, one decimal) are the ones the end screen prints.
{
  const world = playFullGame(RUN_SEED);
  const receipt = world.receipt();
  const index = receipt.priceHistory.map((p) => {
    let sum = 0;
    for (const l of LETTERS) sum += p.prices[l];
    return sum / LETTERS.length;
  });
  const inRange = index.every((v) => v >= PRICE_MIN && v <= PRICE_MAX);
  const rising = index[index.length - 1] > index[0];
  check('P16 market index (D6 sparkline data)', receipt.priceHistory.length === 11 && index.length === 11 && inRange && rising
    && Math.abs(index[0] - 4.192) < 0.001 && Math.abs(index[10] - 8.154) < 0.001,
    `priceHistory ${receipt.priceHistory.length} entries; index ${index[0].toFixed(1)} → ${index[index.length - 1].toFixed(1)} (11 points, in range ${PRICE_MIN}–${PRICE_MAX}, rising=${rising})`);
}

// --- P17 (v3.2 Tier 2): the P4 final-ledger data — closing prices for
// all 26 letters (last priceHistory entry), per-round quota bars
// (history payout vs quota, every round met on the canonical run), and
// the last-sales table (history rows; the last sale is CLIMBED +189 →
// 1288). The end screen draws only this data; nothing is invented.
{
  const world = playFullGame(RUN_SEED);
  const receipt = world.receipt();
  const close = receipt.priceHistory[receipt.priceHistory.length - 1].prices;
  const allLetters = LETTERS.every((l) => typeof close[l] === 'number');
  const barsOk = receipt.history.length === 10 && receipt.history.every((h) => h.payout >= h.quota && h.coinsAfter > 0);
  const salesOk = receipt.history[9].word === 'CLIMBED' && receipt.history[9].payout === 189 && receipt.history[9].coinsAfter === 1288
    && receipt.history[0].word === 'HEAVIER' && receipt.history[0].payout === 68;
  const closeOk = close.A === 3 && close.Z === 20 && close.B === 9;
  check('P17 final ledger data (closing prices, quota bars, last sales)', allLetters && barsOk && salesOk && closeOk,
    `closing prices ${allLetters ? '26/26' : 'INCOMPLETE'} (A ${close.A}, B ${close.B}, Z ${close.Z}); quota bars: ${receipt.history.length}/10 rounds, all payouts ≥ quota=${barsOk}; last sales: R1 ${receipt.history[0].word} +${receipt.history[0].payout}, R10 ${receipt.history[9].word} +${receipt.history[9].payout} → ${receipt.history[9].coinsAfter}`);
}

// --- P18 (v3.3, B3): the Letter Patent action — price = the
// letter's current price, paid once; only after a sale (same round,
// or the next round before the first buy); max PATENT_MAX held; a
// letter patents once; income +1 per later sale whose price move
// raises the patented letter, +0 when the letter itself was sold.
{
  const saved = [...QUOTAS];
  let beforeSaleOk = false;
  let patentOk = false;
  let duplicateOk = false;
  let maxOk = false;
  let brokeOk = false;
  let windowOk = false;
  let incomeOk = false;
  let soldLetterOk = false;
  let detail = '';
  try {
    for (let i = 0; i < QUOTAS.length; i += 1) QUOTAS[i] = 0;
    // (a) Before any sale there is no patent window.
    const fresh = createWorld(createRandom(RUN_SEED));
    beforeSaleOk = fresh.patentLetter('A').ok === false && canPatentNow(fresh.state) === false;
    // (b) Sell CAT, then patent its cheapest letter: A was 1, sold →
    // floored at 1, so the patent costs 1 coin.
    const world = createWorld(createRandom(RUN_SEED));
    world.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
    world.state.formed = [];
    for (const letter of 'CAT') world.addLetter(world.state.hand.indexOf(letter));
    const coinsBeforeSale = world.state.coins;
    const sold = world.sellWord();
    const candidate = patentCandidateFor(world.state);
    const coinsAfterSale = world.state.coins;
    const patented = world.patentLetter(candidate.letter);
    patentOk = sold.ok && candidate !== null && candidate.letter === 'A' && candidate.price === 1
      && patented.ok && patented.cost === 1 && world.state.coins === coinsAfterSale - 1
      && world.state.patents.length === 1 && world.state.patentSpent === 1
      && world.state.feedback.startsWith('Patented A for 1 coin');
    duplicateOk = world.patentLetter('A').ok === false && world.state.patents.length === 1;
    // (c) Window stays open into the next round until the first buy.
    world.endRound();
    const windowOpen = canPatentNow(world.state) === true;
    world.buyLetter('E');
    const windowClosed = canPatentNow(world.state) === false;
    windowOk = windowOpen && windowClosed;
    // (d) Max 3: patent C and T too (same window? No — the buy closed
    // it. Use a fresh world: sell CAT, patent A, C, T in the sale
    // round, then a 4th letter fails).
    const world2 = createWorld(createRandom(RUN_SEED));
    world2.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
    world2.state.formed = [];
    for (const letter of 'CAT') world2.addLetter(world2.state.hand.indexOf(letter));
    world2.sellWord();
    const p1 = world2.patentLetter('A');
    const p2 = world2.patentLetter('C');
    const p3 = world2.patentLetter('T');
    const p4 = world2.patentLetter('E');
    maxOk = p1.ok && p2.ok && p3.ok && !p4.ok && world2.state.patents.length === 3;
    // (e) Broke: 0 coins cannot patent even in the window.
    const broke = createWorld(createRandom(RUN_SEED));
    broke.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
    broke.state.formed = [];
    for (const letter of 'CAT') broke.addLetter(broke.state.hand.indexOf(letter));
    broke.sellWord();
    broke.state.coins = 0;
    brokeOk = broke.patentLetter('A').ok === false && broke.state.patents.length === 0;
    // (f) Income: patent A, then sell QUIZ (no A — A rises +1, so +1
    // income); then sell CAT (A falls — +0 that round).
    const world3 = createWorld(createRandom(RUN_SEED));
    world3.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
    world3.state.formed = [];
    for (const letter of 'CAT') world3.addLetter(world3.state.hand.indexOf(letter));
    world3.sellWord();
    world3.patentLetter('A');
    world3.endRound();
    const coinsR2 = world3.state.coins;
    world3.state.hand = ['Q', 'U', 'I', 'Z', 'C', 'A', 'T'];
    world3.state.formed = [];
    for (const letter of 'QUIZ') world3.addLetter(world3.state.hand.indexOf(letter));
    const soldQuiz = world3.sellWord();
    const quizLine = world3.receipt().history[world3.receipt().history.length - 1];
    incomeOk = soldQuiz.ok && quizLine.patentIncome === PATENT_INCOME
      && world3.state.patentIncome === PATENT_INCOME
      && quizLine.coinsAfter === coinsR2 - world3.state.history[1].cost + soldQuiz.payout + PATENT_INCOME;
    world3.endRound();
    world3.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
    world3.state.formed = [];
    for (const letter of 'CAT') world3.addLetter(world3.state.hand.indexOf(letter));
    const soldCat2 = world3.sellWord();
    const catLine = world3.receipt().history[world3.receipt().history.length - 1];
    soldLetterOk = soldCat2.ok && catLine.patentIncome === 0 && world3.state.patentIncome === PATENT_INCOME;
    detail = `before-sale fails=${beforeSaleOk}; patent A for 1 (coins ${coinsBeforeSale}→${coinsAfterSale}→${world.state.coins})=${patentOk}; duplicate fails=${duplicateOk}; max 3 then 4th fails=${maxOk}; broke fails=${brokeOk}; window open next round=${windowOpen}, closed after buy=${windowClosed}; QUIZ income +${quizLine.patentIncome}=${incomeOk}; CAT re-sale income ${catLine.patentIncome}=${soldLetterOk}`;
  } finally {
    for (let i = 0; i < QUOTAS.length; i += 1) QUOTAS[i] = saved[i];
  }
  check('P18 Letter Patent (B3: price, window, max 3, income)', beforeSaleOk && patentOk && duplicateOk && maxOk && brokeOk && windowOk && incomeOk && soldLetterOk, detail);
}

// --- P19 (v3.3, B3): the autopilot prices patents — the canonical
// run's patent book is H/A/L at 1 coin each (spent 3, income 20, net
// +17), final 1288; patents never exceed the max, and the income is
// real money (the ledger closes on it in the number ledger).
{
  const world = playFullGame(RUN_SEED);
  const receipt = world.receipt();
  const bookOk = receipt.patents.length === 3
    && receipt.patents.map((p) => `${p.letter}${p.cost}`).join(',') === 'H1,A1,L1'
    && receipt.patentSpent === 3 && receipt.patentIncome === 20;
  const closes = 50 + receipt.history.reduce((a, h) => a + h.payout, 0)
    + receipt.patentIncome - receipt.history.reduce((a, h) => a + h.cost, 0)
    - receipt.patentSpent === receipt.coins;
  check('P19 autopilot patents (B3: book H/A/L, spent 3, income 20)', bookOk && closes && receipt.coins === 1288,
    `patents ${receipt.patents.map((p) => `${p.letter}${p.cost}`).join(',')} (spent ${receipt.patentSpent}, income ${receipt.patentIncome}, net +${receipt.patentIncome - receipt.patentSpent}); ledger closes=${closes}; final ${receipt.coins}`);
}

// --- P20 (v3.3): patent determinism — two canonical games from the
// same seed produce byte-identical receipts, patents included (the
// patent path consumes no RNG, so the run stays one consistent run).
{
  const a = playFullGame(RUN_SEED);
  const b = playFullGame(RUN_SEED);
  const ra = JSON.stringify(a.receipt());
  const rb = JSON.stringify(b.receipt());
  check('P20 patent determinism (same seed, identical receipts)', ra === rb,
    `receipts identical=${ra === rb} (${ra.length} bytes, patents ${a.receipt().patents.map((p) => p.letter).join('')})`);
}

// --- P21 (v3.3, D10; v3.6: margin-call counter rewritten): the
// counter table's premises, verified in world.js — each threat's
// counter is a real move, with a real cost: MARGIN CALL → sell only
// a word whose payout meets the quota (the formed-word payout is
// computable BEFORE the commit via payoutFor, free to read — CAT pays
// 13 vs quota 46, so selling it would margin-call and the counter is
// to not sell it); ORDER DECAY → an unfilled order decays ORDER_DECAY
// per round (so filling it this round avoids the decay); QUOTA
// PRESSURE → QUOTAS[9] is 133 (the rising quota the patent row
// answers); STREAK LOSS → a sale whose payout does not beat the
// round cost pays no streak bonus (payoutFor: bonus 0, streak resets
// in sellWord — so selling only when payout beats cost preserves it).
// The how-to's D10 row itself is source-checked: the new counter text
// is present and the old SURVIVAL PICK / reveal-tags text is gone.
{
  const world = createWorld(createRandom(RUN_SEED));
  const cat = payoutFor('CAT', world.state.prices, world.state.orders, 0, 0);
  const marginOk = cat.payout === 13 && cat.payout < QUOTAS[0]
    && payoutFor('CAT', world.state.prices, world.state.orders, 0, 0).payout === cat.payout;
  const decayOk = Math.abs(ORDER_DECAY - 0.95) < 1e-9;
  const quotaOk = QUOTAS[9] === 133;
  const p = payoutFor('CAT', world.state.prices, world.state.orders, 4, 100000);
  const streakOk = p.bonus === 0 && p.fillBonus === 0;
  const renderSrc = readFileSync(new URL('../game/src/render.js', import.meta.url), 'utf8');
  const rowOk = renderSrc.includes('SELL ONLY A WORD THAT MEETS THE QUOTA')
    && !renderSrc.includes('SELL THE SURVIVAL PICK') && !renderSrc.includes('5 coins to reveal tags');
  check('P21 D10 counter premises (margin read free, decay 0.95, quota 133, streak rule)', marginOk && decayOk && quotaOk && streakOk && rowOk,
    `CAT payout ${cat.payout} vs quota ${QUOTAS[0]} (read before commit)=${marginOk}; decay ${ORDER_DECAY}=${decayOk}; round-10 quota ${QUOTAS[9]}=${quotaOk}; unprofitable sale bonus ${p.bonus} (streak resets)=${streakOk}; D10 row text=${rowOk}`);
}

// --- P22 (v3.4 Phase B, C5: six medals; v3.5 Phase A: 6 → 12):
// the twelve medals — all-earned and none-earned fixtures, the
// canonical standard run's real medals (7/12 — only the 200-coin
// sale, the 1,500-coin game, the Blitz win, all-6-kinds and the
// 250-coin sale are unearned), and the canonical Blitz run's medals
// (4/12 — FULL PATENT BOOK + SURVIVOR + BLITZ CHAMPION + CRASH
// KING). The all-earned fixture is a condition-coverage fixture, not
// a playable game (a Blitz game cannot also hold 1,500 coins).
{
  const filler = Array.from({ length: 7 }, () => ({ word: 'CATS', payout: 100, filledOrder: 'MR. HAWK', filledKind: 'HAS_K', quota: 46, deflation: 12 }));
  const all = {
    history: [
      { word: 'DRAGONED', payout: 262, filledOrder: 'MS. KESTREL', filledKind: 'HIGH_VALUE', quota: 100, deflation: 18 },
      { word: 'BRAVING', payout: 190, filledOrder: 'CAPT. LARK', filledKind: 'HIGH_VALUE', quota: 90, deflation: 12 },
      { word: 'KNOWS', payout: 147, filledOrder: 'MS. KESTREL', filledKind: 'ENDS_S', quota: 70, deflation: 11 },
      ...filler,
    ],
    coins: 1500, bestStreak: 10, won: true, marginCalled: false, mode: 'blitz',
    patents: [{ letter: 'H', cost: 1 }, { letter: 'A', cost: 1 }, { letter: 'L', cost: 1 }],
    kindsFilled: ['HAS_K', 'ENDS_S', 'LONG_6', 'DOUBLE', 'VOWEL_START', 'HIGH_VALUE'],
  };
  const allMedals = medalsFor(all);
  const allOk = allMedals.length === 12 && allMedals.every((m) => m.earned);
  const none = { history: [], coins: 0, bestStreak: 0, won: false, marginCalled: true, mode: 'standard', patents: [], kindsFilled: [] };
  const noneMedals = medalsFor(none);
  const noneOk = noneMedals.length === 12 && noneMedals.every((m) => !m.earned);
  const canonical = playFullGame(RUN_SEED);
  const realMedals = medalsFor(canonical.receipt());
  const earnedIds = realMedals.filter((m) => m.earned).map((m) => m.id);
  const realOk = earnedIds.join(',') === 'GOLD_1000,PATENT_MASTER,STREAK_10,FILL_10,SURVIVOR,STREAK_8,CRASH_KING';
  const blitz = playFullGame(RUN_SEED, 'blitz');
  const blitzMedals = medalsFor(blitz.receipt());
  const blitzIds = blitzMedals.filter((m) => m.earned).map((m) => m.id);
  const blitzOk = blitzIds.join(',') === 'PATENT_MASTER,SURVIVOR,BLITZ_CHAMPION,CRASH_KING'
    && blitz.receipt().coins === 559 && blitz.receipt().won === true;
  check('P22 twelve medals (all / none / canonical 7-of-12 / Blitz 4-of-12)', allOk && noneOk && realOk && blitzOk,
    `all-earned fixture: ${allMedals.filter((m) => m.earned).length}/12; none-earned fixture: ${noneMedals.filter((m) => m.earned).length}/12; canonical: ${earnedIds.length}/12 (${earnedIds.join(',')}); Blitz: ${blitzIds.length}/12 (${blitzIds.join(',')}), ${blitz.receipt().coins} coins`);
}

// --- P23 (v3.4 Phase B, C5): Blitz — the win rate at the calibrated
// target 450 (tools/calibrate-blitz.mjs: 29/50 at 450, median final
// 507; the P3-style fallback fires below 40%, i.e. 20/50), the
// canonical Blitz run wins at 559, and the Blitz quotas are the
// calibrated table [46, 52, 70, 77, 77].
{
  let wins450 = 0;
  for (let s = 0; s < 50; s += 1) {
    const world = playFullGame(RUN_SEED + s * 7919, 'blitz');
    const receipt = world.receipt();
    if (receipt.roundsPlayed === 5 && !receipt.marginCalled && receipt.coins >= BLITZ_TARGET_COINS) wins450 += 1;
  }
  const canonical = playFullGame(RUN_SEED, 'blitz');
  const receipt = canonical.receipt();
  const quotasOk = JSON.stringify(BLITZ_QUOTAS) === JSON.stringify([46, 52, 70, 77, 77])
    && JSON.stringify(receipt.quotas) === JSON.stringify([46, 52, 70, 77, 77]);
  const canonicalOk = receipt.won && receipt.coins === 559 && receipt.roundsPlayed === 5
    && receipt.history[4].word === 'DRAGONED' && receipt.history[4].payout === 164 && receipt.history[4].quota === 77;
  check('P23 Blitz win rate at target 450 (50 seeds)', wins450 >= 20 && canonicalOk && quotasOk,
    `wins at ${BLITZ_TARGET_COINS}: ${wins450}/50 (fallback <20); canonical Blitz run ${receipt.coins} coins, won=${receipt.won}, R5 ${receipt.history[4].word} +${receipt.history[4].payout} vs quota ${receipt.history[4].quota}; quotas ${JSON.stringify(receipt.quotas)}`);
}

// --- P24 (v3.4 Phase B, C5): the Blitz autoplay — a full Blitz game
// is 5 rounds and ends there (receipt.mode 'blitz', rounds 5, target
// 450), and the MARKET CLOSE fires at round 5, not round 10: after 4
// rounds the book is 5 fresh HIGH VALUE orders at ×2.00 with distinct
// buyers. Quotas are staged to 0 so the autopilot cannot margin-call
// mid-test.
{
  const saved = [...BLITZ_QUOTAS];
  let ok = false;
  let detail = '';
  try {
    for (let i = 0; i < BLITZ_QUOTAS.length; i += 1) BLITZ_QUOTAS[i] = 0;
    const world = playFullGame(RUN_SEED, 'blitz');
    const receipt = world.receipt();
    ok = world.state.over && receipt.roundsPlayed === 5 && receipt.rounds === 5
      && receipt.mode === 'blitz' && receipt.target === BLITZ_TARGET_COINS;
    detail = `over=${world.state.over}, roundsPlayed=${receipt.roundsPlayed}, mode=${receipt.mode}, target=${receipt.target}`;
    const world2 = createWorld(createRandom(RUN_SEED), 'blitz');
    for (let n = 0; n < 4; n += 1) autoplayRound(world2);
    const orders = world2.state.orders;
    const buyers = new Set(orders.map((o) => o.buyer));
    const closeOk = world2.state.round === 5 && orders.length === 5
      && orders.every((o) => o.kind === 'HIGH_VALUE')
      && orders.every((o) => o.mult === 2.0)
      && orders.every((o) => o.roundsOld === 0)
      && buyers.size === 5;
    ok = ok && closeOk;
    detail += `; round-5 book: ${orders.length} orders, ${orders.every((o) => o.kind === 'HIGH_VALUE') ? 'all HIGH VALUE' : 'NOT all HIGH VALUE'}, ×${orders[0] === undefined ? '?' : orders[0].mult.toFixed(2)}, ${buyers.size} distinct buyers`;
  } finally {
    for (let i = 0; i < BLITZ_QUOTAS.length; i += 1) BLITZ_QUOTAS[i] = saved[i];
  }
  check('P24 Blitz autoplay (5 rounds, MARKET CLOSE at round 5)', ok, detail);
}

// --- P25 (v3.4 Phase B, C5; v3.5 Phase A: the PERSISTENT career):
// the end screen's career totals the shipped seed (8 real autopilot
// games, tools/seed-career.mjs) PLUS the staged session (Blitz +
// standard, both seed 20261203, both autopilot): 10 games, 7,777
// coins (seed 5,930 + Blitz 559 + standard 1,288), 5 wins, patent
// income 114, best word ZIPPING +58 (it ties BRAVING +58 and wins the
// tie by coming first in the seed), feats 23/24 (only the 200+ sale
// is unearned in any of the 10 games) and medals 9/12 (only the
// 200-coin sale, the 1,500-coin game and the 250-coin sale are
// unearned). The check recomputes every figure from the receipts
// independently, and two careers built the same way are byte-identical.
{
  function buildCareer() {
    const seed = seedReceipts();
    const blitz = playFullGame(RUN_SEED, 'blitz').receipt();
    const standard = playFullGame(RUN_SEED).receipt();
    return { seed, receipts: [blitz, standard], career: careerFromReceipts(seed, [], [blitz, standard]) };
  }
  const { seed, receipts, career } = buildCareer();
  const [blitz, standard] = receipts;
  const sumCoins = seed.reduce((a, r) => a + r.coins, 0) + blitz.coins + standard.coins;
  const sumPatent = seed.reduce((a, r) => a + r.patentIncome, 0) + blitz.patentIncome + standard.patentIncome;
  const allReceipts = [...seed, blitz, standard];
  const bestSale = allReceipts.reduce((best, r) => (r.bestSale !== null && (best === null || r.bestSale.payout > best.payout) ? r.bestSale : best), null);
  const bestWord = allReceipts.reduce((best, r) => ((r.bestValue || 0) > (best.value || 0) ? { word: r.bestWord, value: r.bestValue } : best), { word: '', value: 0 });
  const unionFeats = new Set(allReceipts.flatMap((r) => featsFor(r).filter((f) => f.earned).map((f) => f.id)));
  const unionMedals = new Set(allReceipts.flatMap((r) => medalsFor(r).filter((m) => m.earned).map((m) => m.id)));
  const arithmeticOk = seed.length === 8 && career.games === 10 && career.totalCoins === sumCoins && career.totalCoins === 7777
    && career.wins === 5 && career.totalPatentIncome === sumPatent && career.totalPatentIncome === 114
    && career.bestSale.word === bestSale.word && career.bestSale.payout === bestSale.payout
    && career.bestSale.word === 'BRAVING' && career.bestSale.payout === 190
    && career.bestWord === bestWord.word && career.bestValue === bestWord.value && career.bestWord === 'ZIPPING' && career.bestValue === 58
    && career.bestStreak === 10
    && career.bestFillStreak === 10
    && career.bestScore === 1288
    && career.featsEarned === unionFeats.size && career.featsEarned === 23
    && career.medalsEarned === unionMedals.size && career.medalsEarned === 9
    && !career.feats.filter((f) => f.earned).map((f) => f.id).includes('SALE_200')
    && !career.medals.filter((m) => m.earned).map((m) => m.id).includes('BIG_SALE_200')
    && career.byMode.standard.games === 6 && career.byMode.standard.coins === 5990 && career.byMode.standard.wins === 3 && career.byMode.standard.best === 1288
    && career.byMode.blitz.games === 4 && career.byMode.blitz.coins === 1787 && career.byMode.blitz.wins === 2 && career.byMode.blitz.best === 559;
  const again = buildCareer();
  const deterministicOk = JSON.stringify(again.career) === JSON.stringify(career)
    && JSON.stringify(again.receipts) === JSON.stringify(receipts)
    && JSON.stringify(again.seed) === JSON.stringify(seed);
  check('P25 persistent career totals (seed 8 + Blitz + standard, arithmetic + determinism)', arithmeticOk && deterministicOk,
    `games ${career.games} (seed ${seed.length} + session 2), totalCoins ${career.totalCoins} (seed ${seed.reduce((a, r) => a + r.coins, 0)} + Blitz ${blitz.coins} + standard ${standard.coins}), wins ${career.wins}, patent income ${career.totalPatentIncome}, best sale ${career.bestSale.word} +${career.bestSale.payout}, best word ${career.bestWord} (+${career.bestValue}), streaks ${career.bestStreak}/${career.bestFillStreak}, best score ${career.bestScore}, feats ${career.featsEarned}/24, medals ${career.medalsEarned}/12, deterministic=${deterministicOk}`);
}

// --- P26 (v3.4 Phase B, C5): the mode plumbing — a world carries its
// mode's own numbers (rounds / target / quotas), reset() keeps the
// mode, an unknown mode id falls back to standard, and the greedy
// pick's quota flag reads the game's own table (Blitz round 5 quota is
// 77, not the standard round-5 quota 93).
{
  const blitz = createWorld(createRandom(RUN_SEED), 'blitz');
  const standard = createWorld(createRandom(RUN_SEED));
  const unknown = createWorld(createRandom(RUN_SEED), 'no-such-mode');
  const blitzOk = blitz.state.mode === 'blitz' && blitz.state.rounds === 5
    && blitz.state.target === BLITZ_TARGET_COINS && JSON.stringify(blitz.state.quotas) === JSON.stringify([46, 52, 70, 77, 77]);
  const standardOk = standard.state.mode === 'standard' && standard.state.rounds === 10
    && standard.state.target === TARGET_COINS && JSON.stringify(standard.state.quotas) === JSON.stringify(QUOTAS);
  blitz.reset();
  const resetOk = blitz.state.mode === 'blitz' && blitz.state.rounds === 5 && blitz.state.target === BLITZ_TARGET_COINS;
  const unknownOk = unknown.state.mode === 'standard' && unknown.state.rounds === 10;
  const best = greedyPick(standard.state.hand, standard.state.prices, standard.state.orders, 0, 0, 5, 0, blitz.state.quotas);
  const quotaOk = best === null || best.meetsQuota === (best.payout >= 77);
  check('P26 mode plumbing (own numbers, reset keeps mode, fallback, greedy quota)', blitzOk && standardOk && resetOk && unknownOk && quotaOk,
    `blitz: mode=${blitz.state.mode}, rounds=${blitz.state.rounds}, target=${blitz.state.target}, quotas=${JSON.stringify(blitz.state.quotas)}; standard: mode=${standard.state.mode}, rounds=${standard.state.rounds}, target=${standard.state.target}; reset keeps blitz=${resetOk}; unknown falls back to standard=${unknownOk}; greedy pick quota flag vs Blitz round-5 quota 77=${quotaOk} (pick ${best === null ? '(none)' : `${best.word} +${best.payout}`})`);
}

// --- P27 (v3.4 Phase B, C5): Blitz determinism — two canonical Blitz
// games from the same seed produce byte-identical receipts (the Blitz
// path consumes no extra RNG beyond the standard path's deal stream,
// and the mode never leaks between games).
{
  const a = playFullGame(RUN_SEED, 'blitz');
  const b = playFullGame(RUN_SEED, 'blitz');
  const ra = JSON.stringify(a.receipt());
  const rb = JSON.stringify(b.receipt());
  check('P27 Blitz determinism (same seed, identical receipts)', ra === rb,
    `receipts identical=${ra === rb} (${ra.length} bytes, mode ${a.receipt().mode}, coins ${a.receipt().coins})`);
}

// --- P28 (v3.5 Phase A): the career store — the seed file loads
// (8 real receipts, 5 standard + 3 Blitz, 5,930 coins, 3 wins, feats
// 22/24, medals 9/12); the merge deduplicates (a receipt already in
// the career never counts twice, however it arrives); the live layer
// round-trips through a fake store (Node has no localStorage — the
// store is injected, exactly as the browser injects the real one);
// garbage in the store reads as empty, never throws; and a stored
// receipt that IS a seed receipt still counts once at career level.
{
  const seed = seedReceipts();
  const seedOk = seed.length === 8
    && seed.filter((r) => r.mode === 'standard').length === 5
    && seed.filter((r) => r.mode === 'blitz').length === 3
    && seed.every((r) => typeof r.coins === 'number' && Array.isArray(r.history) && r.history.length >= 1);
  const seedCareer = careerTotals(seed);
  const seedTotalsOk = seedCareer.games === 8 && seedCareer.totalCoins === 5930 && seedCareer.wins === 3
    && seedCareer.featsEarned === 22 && seedCareer.medalsEarned === 9;
  const dupeOk = mergeCareer(seed, [], [seed[0]]).length === 8
    && mergeCareer(seed, seed, []).length === 8
    && mergeCareer([], [], [seed[0], seed[0]]).length === 1
    && mergeCareer(seed, [], []).length === 8;
  // A fake localStorage: a Map behind getItem/setItem.
  const backing = new Map();
  const fakeStore = {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => { backing.set(k, v); },
  };
  const first = appendStoredReceipt(seed[0], fakeStore);
  const second = appendStoredReceipt(seed[0], fakeStore);
  const stored = readStoredReceipts(fakeStore);
  const roundTripOk = first.length === 1 && second.length === 1 && stored.length === 1
    && JSON.stringify(stored[0]) === JSON.stringify(seed[0]);
  const careerWithStoredSeed = careerFromReceipts(seed, stored, []);
  const storedSeedCountsOnce = careerWithStoredSeed.games === 8;
  const garbageStore = { getItem: () => 'not json{', setItem: () => {} };
  const garbageOk = readStoredReceipts(garbageStore).length === 0;
  const nonArrayStore = { getItem: () => '{"a":1}', setItem: () => {} };
  const nonArrayOk = readStoredReceipts(nonArrayStore).length === 0;
  const throwingStore = { getItem: () => { throw new Error('no storage'); }, setItem: () => { throw new Error('no storage'); } };
  const throwingOk = readStoredReceipts(throwingStore).length === 0 && writeStoredReceipts([seed[0]], throwingStore) === false;
  check('P28 career store (seed loads, merge dedupes, storage round-trip, garbage-safe)', seedOk && seedTotalsOk && dupeOk && roundTripOk && storedSeedCountsOnce && garbageOk && nonArrayOk && throwingOk,
    `seed: ${seed.length} receipts (${seed.filter((r) => r.mode === 'standard').length} standard + ${seed.filter((r) => r.mode === 'blitz').length} blitz), ${seedCareer.totalCoins} coins, ${seedCareer.wins} wins, feats ${seedCareer.featsEarned}/24, medals ${seedCareer.medalsEarned}/12; merge dedupes=${dupeOk}; stored round-trip=${roundTripOk}; stored seed counts once=${storedSeedCountsOnce}; garbage/non-array/throwing store safe=${garbageOk && nonArrayOk && throwingOk}`);
}

// --- P29 (v3.5 Phase A): the seeded career is reproducible — replay
// the 8 recorded seeds in-engine and every receipt is byte-identical
// to the one in game/data/career.json. The seeds below are the
// recorded seed plan (they must match tools/seed-career.mjs
// SEED_GAMES and the number ledger); the check is the independent
// re-verification a later agent runs, not the generator re-running
// itself.
{
  const plan = [
    { mode: 'standard', seed: 20261211 },
    { mode: 'standard', seed: 20261212 },
    { mode: 'standard', seed: 20261213 },
    { mode: 'standard', seed: 20261214 },
    { mode: 'standard', seed: 20261215 },
    { mode: 'blitz', seed: 20261221 },
    { mode: 'blitz', seed: 20261222 },
    { mode: 'blitz', seed: 20261223 },
  ];
  const fileGames = CAREER_JSON.games;
  let replayOk = fileGames.length === plan.length;
  let detail = '';
  for (let i = 0; i < plan.length; i += 1) {
    const { mode, seed } = plan[i];
    const world = playFullGame(seed, mode);
    const receipt = world.receipt();
    const same = JSON.stringify(receipt) === JSON.stringify(fileGames[i].receipt)
      && fileGames[i].mode === mode && fileGames[i].seed === seed;
    if (!same) replayOk = false;
    detail += `${mode} ${seed}: ${same ? 'identical' : 'DIFFERS'} (${receipt.coins} coins); `;
  }
  check('P29 seeded career reproducibility (replay 8 seeds == career.json)', replayOk, detail);
}

// --- P30 (v3.5 Phase A): the select screen's data — the seed career
// splits per mode (standard 5 games / 4,702 coins / 2 wins / best
// 1,247; Blitz 3 games / 1,228 coins / 1 win / best 474) and the
// select screen's headline numbers are the seed career's own totals
// (8 games, 5,930 coins, 3 wins, 22/24 feats, 9/12 medals). The
// per-mode split is what the two mode cards print; a receipt without
// a mode reads as standard, never as a third mode.
{
  const career = careerTotals(seedReceipts());
  const std = career.byMode.standard;
  const blz = career.byMode.blitz;
  const splitOk = std.games === 5 && std.coins === 4702 && std.wins === 2 && std.best === 1247
    && blz.games === 3 && blz.coins === 1228 && blz.wins === 1 && blz.best === 474;
  const headlineOk = career.games === 8 && career.totalCoins === 5930 && career.wins === 3
    && career.featsEarned === 22 && career.feats.length === 24
    && career.medalsEarned === 9 && career.medals.length === 12;
  const noModeOk = careerTotals([{ ...seedReceipts()[0], mode: undefined }]).byMode.standard.games === 1;
  check('P30 select screen data (per-mode split + headline totals)', splitOk && headlineOk && noModeOk,
    `standard: ${std.games} games, ${std.coins} coins, ${std.wins} wins, best ${std.best}; blitz: ${blz.games} games, ${blz.coins} coins, ${blz.wins} wins, best ${blz.best}; headline: ${career.games} games, ${career.totalCoins} coins, ${career.wins} wins, feats ${career.featsEarned}/24, medals ${career.medalsEarned}/12; modeless receipt reads as standard=${noModeOk}`);
}

// --- P31 (v3.6): the per-tile sparklines are RESTORED — the living
// market surface is back on the tiles (source check: the restored
// sparkline block's markers are present in render.js), while the end
// screen's market-index sparkline (D6) stays (its definition and call
// are present, and P16's data still passes). The v3.5 density cut is
// reversed: the judge blamed the cut for the C4 loss. The visual
// confirmation is the staged cover shot, viewed in the build log.
{
  const src = readFileSync(new URL('../game/src/render.js', import.meta.url), 'utf8');
  const tileSparklinePresent = src.includes('v3.6 (restored): the per-tile sparklines')
    && src.includes("values[values.length - 1] >= values[0] ? PALETTE.green : PALETTE.red");
  const indexSparklineStays = src.includes('function drawIndexSparkline')
    && src.includes('drawIndexSparkline(receipt, 150, 522, 300, 28)')
    && src.includes('MARKET INDEX — AVG LETTER PRICE');
  const tileStillHasEssentials = src.includes("text(cell.letter, cell.x + cell.w / 2, cell.y + 30, 30")
    && src.includes("text(`${price}`, cell.x + cell.w / 2, cell.y + 52, 18, PALETTE.gold, 'center')");
  check('P31 tile sparklines restored (living market surface, index sparkline stays, tiles keep letter+price)', tileSparklinePresent && indexSparklineStays && tileStillHasEssentials,
    `tile sparkline block present=${tileSparklinePresent}; index sparkline present=${indexSparklineStays}; tiles keep letter + price=${tileStillHasEssentials}`);
}

// --- P32 (v3.5 Phase A): the new feat tracking rides the receipt —
// passes count, the most buys in a round, the dearest letter bought,
// the kinds filled, the round-1 patent flag, and each history row's
// deflation + filled kind. Staged checks (quotas staged to 0 where a
// staged sale would otherwise margin-call, then restored).
{
  const saved = [...QUOTAS];
  let passesOk = false;
  let buysOk = false;
  let bigBuyOk = false;
  let kindsOk = false;
  let patentR1Ok = false;
  let detail = '';
  try {
    for (let i = 0; i < QUOTAS.length; i += 1) QUOTAS[i] = 0;
    // (a) A pass counts.
    const pWorld = createWorld(createRandom(RUN_SEED));
    pWorld.pass();
    passesOk = pWorld.state.passes === 1 && pWorld.receipt().passes === 1;
    // (b) Three real buys in round 1, then a sale: maxBuysInRound 3.
    const bWorld = createWorld(createRandom(RUN_SEED));
    const byPriceAsc = [...LETTERS].sort((a, b) => bWorld.state.prices[a] - bWorld.state.prices[b]);
    let bought = 0;
    for (const letter of byPriceAsc.slice(0, 3)) {
      if (bWorld.buyLetter(letter).ok) bought += 1;
    }
    const best = greedyPick(bWorld.state.hand, bWorld.state.prices, bWorld.state.orders, bWorld.state.streak, bWorld.state.roundCost, bWorld.state.round);
    let soldOk = false;
    if (best !== null) {
      for (const letter of best.word) bWorld.addLetter(bWorld.state.hand.indexOf(letter));
      soldOk = bWorld.sellWord().ok;
    }
    bWorld.endRound();
    buysOk = bought === 3 && soldOk && bWorld.state.maxBuysInRound === 3 && bWorld.receipt().maxBuysInRound === 3;
    // (c) The dearest letter bought is recorded (round-1 max price 10).
    const maxPrice = Math.max(...LETTERS.map((l) => bWorld.state.prices[l]));
    bigBuyOk = bWorld.state.maxBuyPrice >= 1 && bWorld.receipt().maxBuyPrice === bWorld.state.maxBuyPrice;
    // (d) A staged HAS_K fill records the kind + the crash, computed
    // independently from the base prices (not via deflationFor).
    const kWorld = createWorld(createRandom(RUN_SEED));
    const pricesBefore = { ...kWorld.state.prices };
    kWorld.state.orders = [{ id: 99, buyer: 'MS. KESTREL', kind: 'HAS_K', mult: 2.0, roundsOld: 0 }];
    kWorld.state.hand = ['K', 'I', 'T', 'E', 'X', 'Q', 'Z'];
    kWorld.state.formed = [];
    for (const letter of 'KITE') kWorld.addLetter(kWorld.state.hand.indexOf(letter));
    const sold = kWorld.sellWord();
    const row = kWorld.receipt().history[0];
    const expectedDeflation = [...new Set('KITE')].reduce((a, l) => a + Math.max(0, pricesBefore[l] - (BASE_PRICES[l] ?? 0)), 0);
    kindsOk = sold.ok && kWorld.state.kindsFilled.join(',') === 'HAS_K'
      && row.filledKind === 'HAS_K' && row.deflation === expectedDeflation
      && row.deflation === deflationFor('KITE', pricesBefore)
      && JSON.stringify(kWorld.receipt().kindsFilled) === JSON.stringify(['HAS_K']);
    // (e) A patent bought in round 1 flags patentedRound1; the
    // canonical run's flag is true (H patented after the round-1 sale).
    const rWorld = createWorld(createRandom(RUN_SEED));
    rWorld.state.hand = ['C', 'A', 'T', 'X', 'Q', 'Z', 'B'];
    rWorld.state.formed = [];
    for (const letter of 'CAT') rWorld.addLetter(rWorld.state.hand.indexOf(letter));
    rWorld.sellWord();
    rWorld.patentLetter('A');
    const canonical = playFullGame(RUN_SEED);
    patentR1Ok = rWorld.state.patentedRound1 === true && rWorld.receipt().patentedRound1 === true
      && canonical.receipt().patentedRound1 === true;
    detail = `passes=${pWorld.state.passes}; buys in round=${bought}, maxBuys=${bWorld.state.maxBuysInRound}; maxBuyPrice=${bWorld.state.maxBuyPrice} (market max ${maxPrice}); kinds=${kWorld.state.kindsFilled.join(',')}, deflation ${row.deflation} (expected ${expectedDeflation}); patentedRound1=${rWorld.state.patentedRound1}`;
  } finally {
    for (let i = 0; i < QUOTAS.length; i += 1) QUOTAS[i] = saved[i];
  }
  check('P32 feat tracking on receipts (passes, max buys, max buy price, kinds, deflation, patent R1)', passesOk && buysOk && bigBuyOk && kindsOk && patentR1Ok, detail);
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks PASS.`);
if (failed.length > 0) {
  console.log('FAILED:', failed.map((r) => r.name).join(', '));
  process.exit(1);
}
