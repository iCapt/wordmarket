// WORDMARKET — the seeded career generator (v3.6).
// Plays K deterministic autopilot games and writes their REAL receipts
// into game/data/career.json — the shipped seed file the select screen
// and the end screen's career band total. Nothing here is invented:
// every number in career.json is a receipt the autopilot actually
// produced from the recorded seed, and re-running this script must
// produce a byte-identical file (the probe's P32 replays the same
// seeds in-engine and compares).
//
// K = 8 games: 5 standard + 3 Blitz. The seeds are deliberately
// DISTINCT from the run seed 20261203 (the staged session's Blitz +
// standard games), so the career never double-counts the session's
// games: career = seed (8) + session (2) = 10 games on the end shot.
// A seed game may margin-call — that is honest, and its wins count
// shows it (a loss is a game with 1 history row and won=false).
//
// Usage: node tools/seed-career.mjs   (writes game/data/career.json)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { autoplayRound, careerTotals, createWorld } from '../game/src/world.js';
import { createRandom } from '../game/src/random.js';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..');

// The seed plan: mode + seed, in the order the career lists them.
// Fixed, recorded, replayable — the ledger names every one.
export const SEED_GAMES = [
  { mode: 'standard', seed: 20261211 },
  { mode: 'standard', seed: 20261212 },
  { mode: 'standard', seed: 20261213 },
  { mode: 'standard', seed: 20261214 },
  { mode: 'standard', seed: 20261215 },
  { mode: 'blitz', seed: 20261221 },
  { mode: 'blitz', seed: 20261222 },
  { mode: 'blitz', seed: 20261223 },
];

function playSeedGame({ mode, seed }) {
  const world = createWorld(createRandom(seed), mode);
  let rounds = 0;
  const maxRounds = mode === 'blitz' ? 5 : 10;
  while (!world.state.over && rounds < maxRounds + 2) {
    rounds += 1;
    autoplayRound(world);
  }
  const receipt = world.receipt();
  return { mode, seed, receipt };
}

export function buildSeedCareer() {
  const games = SEED_GAMES.map(playSeedGame);
  const career = careerTotals(games.map((g) => g.receipt));
  return { games, career };
}

function main() {
  const { games, career } = buildSeedCareer();
  const payload = {
    generatedBy: 'tools/seed-career.mjs (v3.6)',
    note: 'REAL autopilot games, played in-engine from the seeds below. '
      + 'Every total on the select screen and the end screen traces to '
      + 'these receipts; re-run this script to reproduce the file '
      + 'byte-for-byte.',
    games: games.map((g) => ({ mode: g.mode, seed: g.seed, receipt: g.receipt })),
  };
  const text = `${JSON.stringify(payload, null, 2)}\n`;
  mkdirSync(join(ROOT, 'game', 'data'), { recursive: true });
  writeFileSync(join(ROOT, 'game', 'data', 'career.json'), text);
  console.log(`seed career: ${games.length} games (${games.filter((g) => g.mode === 'standard').length} standard + ${games.filter((g) => g.mode === 'blitz').length} blitz)`);
  for (const g of games) {
    console.log(`  ${g.mode} seed ${g.seed}: ${g.receipt.coins} coins, won=${g.receipt.won}, rounds=${g.receipt.roundsPlayed}, best=${g.receipt.bestSale === null ? '—' : `${g.receipt.bestSale.word} +${g.receipt.bestSale.payout}`}`);
  }
  console.log(`career totals: ${career.games} games, ${career.totalCoins} coins, ${career.wins} wins, feats ${career.featsEarned}/${career.feats.length}, medals ${career.medalsEarned}/${career.medals.length}`);
  console.log(`  standard: ${career.byMode.standard.games} games, ${career.byMode.standard.coins} coins, ${career.byMode.standard.wins} wins, best ${career.byMode.standard.best}`);
  console.log(`  blitz: ${career.byMode.blitz.games} games, ${career.byMode.blitz.coins} coins, ${career.byMode.blitz.wins} wins, best ${career.byMode.blitz.best}`);
  console.log(`  feats earned: ${career.feats.filter((f) => f.earned).map((f) => f.id).join(',')}`);
  console.log(`  medals earned: ${career.medals.filter((m) => m.earned).map((m) => m.id).join(',')}`);
  console.log(`wrote game/data/career.json (${text.length} bytes)`);
}

main();
