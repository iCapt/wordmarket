// WORDMARKET — every tuning number and colour in one place. The playfield
// is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

export const START_COINS = 50;
export const TARGET_COINS = 200;
export const ROUNDS = 10;
export const HAND_SIZE = 7;
export const MAX_BUYS_PER_ROUND = 3;
export const REFRESH_FEE = 2;
export const LENGTH_BONUS = 2;
export const STREAK_BONUS = 2;
export const RUN_SEED = 20261203;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordmarket.best';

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
