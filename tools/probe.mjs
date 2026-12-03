// WORDMARKET — D3 feasibility probe (brief §6). Load-bearing mechanics
// only, in-engine, numeric pass/fail. Run with: node tools/probe.mjs
// Exits 0 only when P1–P5 and the D5 slice all PASS. Any FAIL means
// re-scope to the C1-only fallback (recorded in tools/verify-report.md),
// never a silent cut.
import { RUN_SEED } from '../game/src/config.js';
import { LETTERS, PRICE_MAX, PRICE_MIN } from '../game/data/prices.js';
import { MAX_WORD, MIN_WORD, WORDS, WORDS_BY_TIER, WORD_COUNT, WORD_SET } from '../game/data/words.js';
import { bestWordFor, canSpell, createWorld, wordValue } from '../game/src/world.js';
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
  check('DATA word list', WORD_COUNT >= 200 && bad.length === 0 && dupes === 0 && tierBad.length === 0,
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

// --- P3: selling earns coins AND moves prices (sold letters drop, unused rise). ---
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
  check('P3 sell moves the market', sold.ok && coinsAfter - coinsBefore === sold.value
    && sold.value === expectedValue && dropped.length >= 1 && risen.length >= 1,
    `CAT sold for ${sold.value} (expected ${expectedValue}); coins ${coinsBefore} → ${coinsAfter}; dropped ${dropped.length} (${dropped.join('')}); risen ${risen.length} letters`);
}

// --- P4: a full 10-round game completes with a score receipt. ---
function playFullGame(seed) {
  const world = createWorld(createRandom(seed));
  let rounds = 0;
  while (!world.state.over && rounds < 12) {
    rounds += 1;
    // Buy the cheapest letter, then sell the best word the hand can spell;
    // pass when the hand spells nothing.
    let best = bestWordFor(world.state.hand, world.state.prices, WORDS);
    if (best === null) {
      const cheapest = [...LETTERS].sort((a, b) => world.state.prices[a] - world.state.prices[b])[0];
      world.buyLetter(cheapest);
      best = bestWordFor(world.state.hand, world.state.prices, WORDS);
    }
    if (best === null) {
      world.pass();
    } else {
      for (const letter of best.word) world.addLetter(world.state.hand.indexOf(letter));
      world.sellWord();
    }
    world.endRound();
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
  const cheapest = [...LETTERS].sort((x, y) => world.state.prices[x] - world.state.prices[y])[0];
  const bought = world.buyLetter(cheapest);
  let best = bestWordFor(world.state.hand, world.state.prices, WORDS);
  // The opening hand is guaranteed to spell a word (world.js reset), so a
  // best word should exist; buy up to two more cheapest letters first if
  // the first buy somehow broke it.
  let extraBuys = 0;
  while (best === null && extraBuys < 2) {
    const next = [...LETTERS].sort((x, y) => world.state.prices[x] - world.state.prices[y])[extraBuys + 1];
    world.buyLetter(next);
    extraBuys += 1;
    best = bestWordFor(world.state.hand, world.state.prices, WORDS);
  }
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
    && world.state.lastSale !== null && world.state.lastSale.dropped.length >= 1;
  check('D5 slice (one full round)', sliceOk,
    `bought ${cheapest} ok=${bought.ok}; sold ${best === null ? '(none)' : best.word} for ${sold === null ? 0 : sold.value}; round now ${world.state.round}; receipt line word=${line === undefined ? '(none)' : line.word} coinsAfter=${line === undefined ? 0 : line.coinsAfter}; market moved=${world.state.lastSale === null ? 'no' : 'yes'}`);
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks PASS.`);
if (failed.length > 0) {
  console.log('FAILED:', failed.map((r) => r.name).join(', '));
  process.exit(1);
}
