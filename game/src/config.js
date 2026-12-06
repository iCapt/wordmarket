// WORDMARKET v2 — every tuning number and colour in one place. The playfield
// is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.
//
// v2 adds the Order Book (live buyer orders, ×2 on a fill, −5% a round
// unfilled) and per-round quotas with a margin-call fail state. The quota
// numbers below are CALIBRATED, not guessed: they come from
// tools/calibrate.mjs run against the real price table + ×2 economy
// (see tools/number-ledger.md). Never hand-tune a quota without re-running
// the calibration.

export const FIELD = { width: 1280, height: 720 };

export const START_COINS = 50;
export const TARGET_COINS = 1000;
export const ROUNDS = 10;
export const HAND_SIZE = 7;
export const MAX_BUYS_PER_ROUND = 3;
export const REFRESH_FEE = 2;
export const LENGTH_BONUS = 2;
export const STREAK_BONUS = 2;

// --- v3 flags (ablation, mandatory — see the v3 blueprint §5) ---
// SHOW_TICKET: the sale ticket panel (P1) replaces the grey LAST SALE
// line. Flip to false for the v3-minus-P1 ablation variant (old line
// returns) — no rebuild, just re-stage.
// v3.6: the Advisor is REMOVED entirely — no ADVISOR_PRICED flag, no
// ADVISOR_FEE, no reveal action. The player decides alone.
export const SHOW_TICKET = true;

// --- Letter Patent (v3.3, B3 — first reinstatement) ---
// Patent a letter after selling a word: the price is the letter's
// CURRENT price, printed on the button, paid once from coins. A patent
// pays PATENT_INCOME (+1) coin at each later sale whose price move
// raises that letter (it was not in the sold word, so it rose by
// UNUSED_RISE — capped at PRICE_MAX, so a maxed letter pays nothing
// that round). Max PATENT_MAX held. Second genuine dual-use resource
// (W7): coins buy letters OR patents. The
// autopilot prices it the same way a player does (world.js
// autoplayRound), so the win-rate probe measures the real game.
export const PATENT_MAX = 3;
export const PATENT_INCOME = 1;

// --- Fill streak (v2 stretch 1) ---
// Consecutive sales that fill a live Order Book order build a fill
// streak. Each fill pays a bonus of FILL_BONUS_PER_LEVEL of the
// order-multiplied value per fill-streak level (the streak INCLUDING
// this fill: first fill +10%, second +20% …), capped at FILL_BONUS_CAP
// (+50% from the 5th consecutive fill). A sale that fills no order, or
// a pass, resets the streak to 0. The bonus pays only when the sale is
// profitable (same condition as the streak bonus). The quota
// calibration (tools/calibrate.mjs) measures the greedy autopilot's
// payouts WITH this bonus, so the quotas already account for it — see
// tools/number-ledger.md.
export const FILL_BONUS_PER_LEVEL = 0.10;
export const FILL_BONUS_CAP = 0.50;
export const RUN_SEED = 20261203;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordmarket.best';

/** Where the best book is kept: games played + best sale/word/fill streak (v3 P8). */
export const BEST_BOOK_KEY = 'wordmarket.bestbook';

/** Where the career's live-play receipts are kept (v3.5): the games
 * finished in this browser, on top of the shipped seed career
 * (game/data/career.json). The seed is never written here — the store
 * holds only games actually played on this machine, so a fresh profile
 * and a played profile differ only by real games. */
export const CAREER_KEY = 'wordmarket.career.v1';

// --- Order Book (v2) ---
// Live orders at the start of round r: min(ORDER_BOOK_START + (r - 1),
// ORDER_BOOK_MAX). A filled order is replaced at the next round start;
// an unfilled order stays and its multiplier decays by ORDER_DECAY each
// round it survives, floored at ORDER_MULT_MIN.
export const ORDER_BOOK_START = 3;
export const ORDER_BOOK_GROWTH = 1;
export const ORDER_BOOK_MAX = 5;
export const ORDER_MULT_START = 2.0;
export const ORDER_DECAY = 0.95;
export const ORDER_MULT_MIN = 1.0;

// Order kinds. A sale fills the live order with the highest multiplier
// whose kind the sold word satisfies (see world.js orderKinds).
// HIGH_VALUE means the word's base value (letter prices + length bonus,
// before multiplier and streak) is over HIGH_VALUE_MIN.
export const ORDER_KINDS = ['HAS_K', 'ENDS_S', 'LONG_6', 'DOUBLE', 'VOWEL_START', 'HIGH_VALUE'];
export const HIGH_VALUE_MIN = 40;
export const ORDER_KIND_LABEL = {
  HAS_K: 'HAS A K',
  ENDS_S: 'ENDS IN S',
  LONG_6: '6+ LETTERS',
  DOUBLE: 'DOUBLE LETTER',
  VOWEL_START: 'VOWEL START',
  HIGH_VALUE: 'HIGH VALUE',
};

// The buyers. A name never appears twice in the live book at once.
export const BUYER_NAMES = [
  'MS. KESTREL', 'MR. VULTURE', 'DR. ORIOLE', 'CAPT. LARK',
  'MS. WREN', 'MR. HAWK', 'PROF. FINCH', 'MS. RAVEN',
];

// --- Per-round quotas (v2) ---
// The coins a round's sale must earn (payout: word value × order
// multiplier + streak bonus) or the Exchange calls the margin and the run
// ends. Calibrated, never guessed — see tools/calibrate.mjs: quota[r] =
// pct[r] × the 25th percentile of the round's max payout over 50 seeds
// of the greedy autopilot (so good play passes ~3 in 4 seeds), capped
// at the canonical run's own max for the round (so the shipped run is
// always winnable). pct = 70% rounds 1–2 (teach), 80% rounds 3–5, 85%
// rounds 6–10. The measured payouts INCLUDE the fill-streak bonus
// (+10% a level, max +50%) — the theoretical max for the quota sheet is
// the autopilot's max payout with the bonus. Round 10's quota is the
// highest of the run by the MARKET CLOSE floor (max(measured[10],
// quota[9]), capped at the canonical run's round-10 max); rounds 1–9
// keep their measured quotas, dips included — a full monotonic floor was
// tried and REJECTED (it broke winnability at round 8 in the 2,057-word
// calibration). Measured (Fisher-Yates deal stream, 4,106-word list):
// greedy autopilot wins 27/50 seeds at target 400 and 27/50 at target
// 1,000 (v3.6: no Advisor, no reveal fee — the autopilot pays buys
// and patents H/A/L at 1 coin each only, so the canonical run ends at
// 1,288 coins — see tools/measure-winrate.mjs); a player who
// ignores the Order Book margin-calls on 50/50 seeds (median round 1).
// Canonical WIN run (seed 20261203): 1,288 coins. Canonical FAIL run:
// margin call round 1 (VIE +15 < quota 46). Never hand-tune a quota
// without re-running the calibration.
export const QUOTAS = [46, 52, 70, 77, 93, 98, 99, 109, 116, 133];

// --- Feats (v3.5 Phase A, C5 breadth: 12 → 24) ---
// The feat table is the display contract: the cover masthead and the end
// screen count from this table's length (FEATS n/24). The rule behind
// each id lives in world.js (FEAT_CHECKS / featsFor) — a feat is only
// listed here when its condition actually fires in-engine, and the probe
// (P15/P29) covers every row. Labels are the stamp text on the end
// screen, so they stay short (≤ 15 chars).
// The twelve new feats are NOT tiers of the old twelve: each is a
// genuinely distinct, earnable condition on a different axis —
// consecutive fills (FILL_STREAK_5) vs total fills (FILLS_10), the
// market-fix crash (CRASH_10), the buy allowance (BUY_MAX), never
// passing (NO_PASS), the Blitz mode (BLITZ_WIN), order-kind breadth
// (KINDS_4), patent timing (PATENT_R1), spending (BIG_BUY), word shape
// (DOUBLE_WORD, VOWEL_WORD), a mid-tier sale (SALE_150) and a
// kind-specific fill (HIGH_FILL). No feat is a trivial split of
// another: the only threshold pair is SALE_150/SALE_200, two different
// bars a sale either clears or does not.
export const FEAT_DEFS = [
  { id: 'SALE_200', label: '200+ SALE' },
  { id: 'STREAK_5', label: 'STREAK ×5' },
  { id: 'FILLS_3', label: '3 FILLS' },
  { id: 'SURVIVED_CALL', label: 'NO MARGIN CALL' },
  { id: 'WORD_7', label: '7-LETTER WORD' },
  { id: 'BOUGHT_CRASHED', label: 'BOUGHT CRASHED' },
  { id: 'WORD_8', label: '8-LETTER WORD' },
  { id: 'FILLS_10', label: '10 FILLS' },
  { id: 'PATENT_3', label: '3 PATENTS' },
  { id: 'PATENT_20', label: 'PATENT +20' },
  { id: 'CLEAN_SHEET', label: 'CLEAN SHEET' },
  { id: 'DOUBLE_QUOTA', label: '2× QUOTA SALE' },
  { id: 'FILL_STREAK_5', label: 'FILL STREAK ×5' },
  { id: 'CRASH_10', label: 'CRASH 10+' },
  { id: 'BUY_MAX', label: 'MAX BUYS ×3' },
  { id: 'NO_PASS', label: 'NO PASS' },
  { id: 'BLITZ_WIN', label: 'BLITZ WIN' },
  { id: 'KINDS_4', label: '4 ORDER KINDS' },
  { id: 'PATENT_R1', label: 'PATENT ROUND 1' },
  { id: 'BIG_BUY', label: 'BIG BUY 10+' },
  { id: 'DOUBLE_WORD', label: 'DOUBLE LETTER' },
  { id: 'VOWEL_WORD', label: 'VOWEL START' },
  { id: 'SALE_150', label: '150+ SALE' },
  { id: 'HIGH_FILL', label: 'HIGH-VALUE FILL' },
];

// --- Medals (v3.5 Phase A, C5 breadth: 6 → 12) ---
// The milestone set: the big career moments, not the replay feats. Same
// split as the feats — the table (id + label) lives here, the condition
// in world.js (MEDAL_CHECKS / medalsFor), the probe (P22/P30) covers
// every row. Medals are earned per game and shown on the end screen's
// career band; the career panel unions them across the career's games.
// The six new medals are milestones on distinct axes: a 1,500-coin game
// (PLATINUM_1500), a Blitz win (BLITZ_CHAMPION), an 8-streak
// (STREAK_8), a 15-coin crash (CRASH_KING), all six order kinds in one
// game (KIND_COLLECTOR) and a 250-coin sale (SALE_250, aspirational —
// the autopilot's best sale over 50 seeds is 264, so it is earned
// rarely and honestly).
export const MEDAL_DEFS = [
  { id: 'GOLD_1000', label: '1,000-COIN GAME' },
  { id: 'PATENT_MASTER', label: 'FULL PATENT BOOK' },
  { id: 'STREAK_10', label: '10-STREAK' },
  { id: 'FILL_10', label: '10 FILLS' },
  { id: 'BIG_SALE_200', label: '200-COIN SALE' },
  { id: 'SURVIVOR', label: 'SURVIVOR' },
  { id: 'PLATINUM_1500', label: '1,500-COIN GAME' },
  { id: 'BLITZ_CHAMPION', label: 'BLITZ CHAMPION' },
  { id: 'STREAK_8', label: '8-STREAK' },
  { id: 'CRASH_KING', label: 'CRASH KING' },
  { id: 'KIND_COLLECTOR', label: 'ALL 6 KINDS' },
  { id: 'SALE_250', label: '250-COIN SALE' },
];

// --- Blitz mode (v3.4 Phase B, C5 breadth) ---
// A second mode: 5 rounds instead of 10, with its own quotas and its
// own target — calibrated, never guessed, exactly like the standard
// quotas (see tools/calibrate-blitz.mjs). Rounds 1–4 reuse the standard
// quotas (the first four rounds of a Blitz game play identically to a
// standard game: same deal stream, same policy — the calibration
// reproduces them exactly: [46, 52, 70, 77]); round 5 is the MARKET
// CLOSE finale, so its quota is measured from 5-round games: p25 44
// gives a measured 37, floored up to 77 by the MARKET CLOSE floor
// (max(measured, quota[4]), capped at the canonical 164) — quotas
// never decrease. BLITZ_TARGET_COINS 450 is set from the 50-seed
// final-coins distribution with the Blitz quotas applied (min 211,
// p25 421, median 507, max 580): wins 29/50 at 400, 29/50 at 450,
// 26/50 at 500, 6/50 at 550 — 450 is the ~50% point, matching the
// standard target's 27/50 at 1,000, and the canonical Blitz run wins
// at 559 (+24% over target, cf. standard +29%). v3.6: no Advisor, no
// reveal fee — the +25 vs v3.5's 534 is exactly the 5 saved fees.
export const BLITZ_QUOTAS = [46, 52, 70, 77, 77];
export const BLITZ_TARGET_COINS = 450;

// The mode table: id + label + rounds + target + quotas. A world is
// created in one mode (createWorld(random, modeId)) and keeps it for
// the whole game; the state carries mode/rounds/target/quotas so the
// rules, the renderer and the probe all read the game's own numbers,
// never the standard constants. The standard mode's quotas entry is
// the live QUOTAS array, so the standard calibration's staging still
// works the same way it always did.
export const MODES = {
  standard: { id: 'standard', label: 'STANDARD', rounds: ROUNDS, target: TARGET_COINS, quotas: QUOTAS },
  blitz: { id: 'blitz', label: 'BLITZ', rounds: 5, target: BLITZ_TARGET_COINS, quotas: BLITZ_QUOTAS },
};

export const PALETTE = {
  backdrop: '#141a24',
  sky: '#1a2230',
  panel: '#232c3d',
  panelEdge: '#3a4a63',
  market: '#1e2839',
  tile: '#2c3a52',
  tileEdge: '#4a5f82',
  tileHot: '#3d5a3a',
  text: '#eef1f5',
  muted: '#93a0b5',
  gold: '#f2c94c',
  green: '#5ec97a',
  red: '#e5534b',
  blue: '#4fc3f7',
  purple: '#b388eb',
  // v3: the paper-ticket register (P1/D1/D2) — cream paper, green ink,
  // red/green rubber stamps. Used ONLY on the ticket, the tape and the
  // stamps — not a global reskin (A6 stays cut).
  // v3.2 (Tier 2): the register is carried as a SKIN onto the how-to
  // (paper notice), the cover masthead, and the end screen's FINAL
  // LEDGER. The navy base stays
  // everywhere else; paperCard is the slightly darker cream for cards
  // sitting on a paper panel.
  paper: '#f5eeda',
  paperCard: '#ece0b8',
  paperEdge: '#2e6b34',
  paperInk: '#1e4d24',
  paperMuted: '#6b7a5e',
  stampRed: '#b3352b',
  stampGreen: '#2e6b34',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
