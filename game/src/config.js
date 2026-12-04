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
export const TARGET_COINS = 400;
export const ROUNDS = 10;
export const HAND_SIZE = 7;
export const MAX_BUYS_PER_ROUND = 3;
export const REFRESH_FEE = 2;
export const LENGTH_BONUS = 2;
export const STREAK_BONUS = 2;

// --- Fill streak (v2 stretch 1) ---
// Consecutive sales that fill a live Order Book order build a fill
// streak. Each fill pays a bonus of FILL_BONUS_PER_LEVEL of the
// order-multiplied value per fill-streak level (the streak INCLUDING
// this fill: first fill +10%, second +20% …), capped at FILL_BONUS_CAP
// (+50% from the 5th consecutive fill). A sale that fills no order, or
// a pass, resets the streak to 0. The bonus pays only when the sale is
// profitable (same condition as the streak bonus). The quota
// calibration (tools/calibrate.mjs) measures the Advisor autopilot's
// payouts WITH this bonus, so the quotas already account for it — see
// tools/number-ledger.md.
export const FILL_BONUS_PER_LEVEL = 0.10;
export const FILL_BONUS_CAP = 0.50;
export const RUN_SEED = 20261203;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordmarket.best';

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
// of the Advisor autopilot (so good play passes ~3 in 4 seeds), capped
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
// Advisor autopilot wins 27/50 seeds; a player who ignores the Order
// Book margin-calls on 50/50 seeds (median round 1). Canonical WIN run
// (seed 20261203): 1,271 coins. Canonical FAIL run: margin call round 1
// (VIE +15 < quota 46). Never hand-tune a quota without re-running the
// calibration.
export const QUOTAS = [46, 52, 70, 77, 93, 98, 99, 109, 116, 133];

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
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
