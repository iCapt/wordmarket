// WORDMARKET v3.4 Phase B — Blitz calibration (5-round mode).
// Same method as tools/calibrate.mjs, against the real price table +
// ×2 economy, but for 5-round games: quotas are measured, never
// guessed. Rounds 1–4 of a Blitz game play identically to a standard
// game (same deal stream, same policy), so their measured p25 must
// reproduce the standard quotas — the script checks that. Round 5 is
// the MARKET CLOSE finale (a fresh ×2 HIGH VALUE book), so its quota
// is measured from 5-round games with the same MARKET CLOSE floor as
// the standard round 10. The target is then chosen from the 50-seed
// final-coins distribution with the Blitz quotas applied (~50% win
// rate, canonical run wins).
//
// Run with: node tools/calibrate-blitz.mjs
// It prints the exact BLITZ_QUOTAS line and target candidates to paste
// into game/src/config.js.
import { BLITZ_QUOTAS, BLITZ_TARGET_COINS, QUOTAS, RUN_SEED } from '../game/src/config.js';
import { autoplayRound, createWorld } from '../game/src/world.js';
import { createRandom } from '../game/src/random.js';

const SEEDS = 50;
const PCT5 = 0.85;

function playBlitz(seed) {
  const world = createWorld(createRandom(seed), 'blitz');
  const payouts = [];
  while (!world.state.over) {
    const before = world.state.roundsPlayed;
    const payout = autoplayRound(world).payout;
    if (world.state.roundsPlayed > before) payouts.push(payout);
    if (world.state.roundsPlayed >= 5) break;
  }
  return { payouts, world };
}

function median(xs) {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}
function pct25(xs) {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(0.25 * (s.length - 1))];
}

// --- Phase 1: measure with quotas zeroed. ---
const savedBlitz = [...BLITZ_QUOTAS];
BLITZ_QUOTAS.forEach((_, i) => { BLITZ_QUOTAS[i] = 0; });
const perRound = Array.from({ length: 5 }, () => []);
let canonical = null;
let canonicalWorld = null;
for (let s = 0; s < SEEDS; s += 1) {
  const { payouts, world } = playBlitz(RUN_SEED + s * 7919);
  if (s === 0) { canonical = payouts; canonicalWorld = world; }
  payouts.forEach((p, i) => { if (i < 5) perRound[i].push(p); });
}
console.log('--- phase 1: Blitz sale payouts per round (greedy autopilot, 50 seeds, quotas zeroed) ---');
perRound.forEach((ps, i) => {
  const sorted = [...ps].sort((a, b) => a - b);
  console.log(`round ${i + 1}: n ${ps.length} field min ${sorted[0]} p25 ${pct25(ps)} median ${median(ps)} max ${sorted[sorted.length - 1]} | canonical ${canonical[i]}`);
});
console.log(`canonical Blitz run (seed ${RUN_SEED}): ${canonicalWorld.receipt().coins} coins, won=${canonicalWorld.receipt().won} (target staged ${BLITZ_TARGET_COINS}), rounds=${canonicalWorld.receipt().roundsPlayed}, marginCalled=${canonicalWorld.receipt().marginCalled}`);
canonicalWorld.receipt().history.forEach((h) => {
  console.log(`  round ${h.round}: ${h.word} value ${h.value} x${h.mult.toFixed(2)} payout ${h.payout} -> ${h.coinsAfter} coins${h.filledOrder ? ` (filled ${h.filledOrder})` : ''}`);
});
const r = canonicalWorld.receipt();
console.log(`  best sale ${r.bestSale.word} +${r.bestSale.payout}, best word ${r.bestWord} (+${r.bestValue}), best streak ${r.bestStreak}, best fill streak ${r.bestFillStreak}, patents ${r.patents.map((p) => `${p.letter}${p.cost}`).join(',') || 'none'} (spent ${r.patentSpent}, income ${r.patentIncome})`);

// Rounds 1–4 must reproduce the standard quotas (same stream, same
// policy): measured quota = pct × min(p25, canonical).
const stdPct = [0.70, 0.70, 0.80, 0.80];
const quotas = [];
for (let i = 0; i < 4; i += 1) {
  quotas.push(Math.round(stdPct[i] * Math.min(pct25(perRound[i]), canonical[i])));
}
console.log(`\nrounds 1–4 measured quotas: [${quotas.join(', ')}] vs standard [${QUOTAS.slice(0, 4).join(', ')}] — ${quotas.join(',') === QUOTAS.slice(0, 4).join(',') ? 'MATCH (reuse the standard quotas)' : 'DIFFER — investigate before pasting'}`);
// Round 5: MARKET CLOSE floor, same rule as the standard round 10.
const measured5 = Math.round(PCT5 * Math.min(pct25(perRound[4]), canonical[4]));
quotas[4] = Math.min(Math.max(measured5, quotas[3]), canonical[4]);
console.log(`round 5: p25 ${pct25(perRound[4])}, canonical ${canonical[4]} -> measured ${measured5}, floored up from ${measured5} to ${quotas[4]}${quotas[4] > measured5 ? ' — MARKET CLOSE floor, capped at canonical' : ''}`);
console.log(`\nBLITZ_QUOTAS = [${quotas.join(', ')}];`);

// --- Phase 2: apply the quotas, measure the final-coins distribution. ---
quotas.forEach((q, i) => { BLITZ_QUOTAS[i] = q; });
const finals = [];
let winsAt = {};
const candidates = [400, 450, 500, 550, 600, 650];
for (const c of candidates) winsAt[c] = 0;
let canonical2 = null;
for (let s = 0; s < SEEDS; s += 1) {
  const { world } = playBlitz(RUN_SEED + s * 7919);
  const receipt = world.receipt();
  if (s === 0) canonical2 = receipt;
  finals.push(receipt.coins);
  for (const c of candidates) {
    if (receipt.roundsPlayed === 5 && !receipt.marginCalled && receipt.coins >= c) winsAt[c] += 1;
  }
}
finals.sort((a, b) => a - b);
console.log('\n--- phase 2: Blitz final coins over 50 seeds (quotas applied) ---');
console.log(`min ${finals[0]} p25 ${pct25(finals)} median ${median(finals)} max ${finals[finals.length - 1]}`);
for (const c of candidates) console.log(`  wins at target ${c}: ${winsAt[c]}/50 (${Math.round((winsAt[c] / 50) * 100)}%)`);
console.log(`canonical Blitz run with quotas: ${canonical2.coins} coins, won at 500=${canonical2.coins >= 500}, rounds=${canonical2.roundsPlayed}, marginCalled=${canonical2.marginCalled}`);
canonical2.history.forEach((h) => {
  console.log(`  round ${h.round}: ${h.word} payout ${h.payout} quota ${h.quota} -> ${h.coinsAfter}`);
});
console.log('\nCALIBRATION DONE — paste the BLITZ_QUOTAS line into game/src/config.js and pick BLITZ_TARGET_COINS from the candidates above (aim ~50% wins, canonical run wins).');
BLITZ_QUOTAS.forEach((_, i) => { BLITZ_QUOTAS[i] = savedBlitz[i]; });
