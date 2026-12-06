// WORDMARKET v3.6 — P3 decision measurement (not a gate): the greedy
// autopilot's win rate over 50 seeds at the old target (400) and the
// new target (1,000). v3.6: no Advisor, no reveal fee — the autopilot
// pays buys and patents only. A "win" is the calibrate.mjs definition: the run
// completes all 10 rounds AND ends with coins >= the target. The
// blueprint fallback fires when the win rate at 1,000 is < 40% —
// then TARGET_COINS reverts to 400 and the end screen prints the
// calibration number instead. (The fee itself is verified unit-level
// by probe P12; this script only measures the win rate.)
// Run with: node tools/measure-winrate.mjs
import { QUOTAS, ROUNDS, RUN_SEED } from '../game/src/config.js';
import { autoplayRound, createWorld } from '../game/src/world.js';
import { createRandom } from '../game/src/random.js';

const SEEDS = 50;
let wins400 = 0;
let wins1000 = 0;
let survived = 0;
const finalCoins = [];
for (let s = 0; s < SEEDS; s += 1) {
  const world = createWorld(createRandom(RUN_SEED + s * 7919));
  while (!world.state.over) {
    autoplayRound(world);
    if (world.state.roundsPlayed >= ROUNDS) break;
  }
  const receipt = world.receipt();
  if (receipt.roundsPlayed === ROUNDS && !receipt.marginCalled) survived += 1;
  // Count from the receipt, not state.won: state.won uses the CURRENT
  // target (1,000), so it cannot measure the old one.
  if (receipt.roundsPlayed === ROUNDS && !receipt.marginCalled && receipt.coins >= 400) wins400 += 1;
  if (receipt.roundsPlayed === ROUNDS && !receipt.marginCalled && receipt.coins >= 1000) wins1000 += 1;
  finalCoins.push(receipt.coins);
}
finalCoins.sort((a, b) => a - b);
console.log(`seeds: ${SEEDS} (quotas applied: [${QUOTAS.join(', ')}])`);
console.log(`survived 10 rounds (no margin call): ${survived}/${SEEDS}`);
console.log(`greedy autopilot wins at target 400: ${wins400}/${SEEDS} (${Math.round((wins400 / SEEDS) * 100)}%)`);
console.log(`greedy autopilot wins at target 1000: ${wins1000}/${SEEDS} (${Math.round((wins1000 / SEEDS) * 100)}%)`);
console.log(`final coins over all seeds: min ${finalCoins[0]}, median ${finalCoins[Math.floor(finalCoins.length / 2)]}, max ${finalCoins[finalCoins.length - 1]}`);
console.log(`P3 fallback threshold: win rate at 1000 < 40% (${Math.floor(SEEDS * 0.4)} wins) -> revert to 400.`);
console.log(wins1000 / SEEDS < 0.4 ? 'DECISION: REVERT to 400 + print calibration on the end screen.' : 'DECISION: KEEP 1000.');
