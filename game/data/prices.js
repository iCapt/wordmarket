// WORDMARKET — letter market data (hand-authored in this session).
// Every letter's base price on the market board. Common letters are cheap,
// rare letters are dear. Prices move as the game is played (see world.js):
// a sold word's letters drop, the letters it did not use rise. All prices
// stay inside [PRICE_MIN, PRICE_MAX].

// Base price per letter, A-Z.
export const BASE_PRICES = {
  A: 1, B: 5, C: 4, D: 3, E: 1, F: 4, G: 4, H: 3, I: 2, J: 8, K: 6,
  L: 3, M: 4, N: 2, O: 2, P: 5, Q: 10, R: 3, S: 2, T: 2, U: 3, V: 6,
  W: 4, X: 8, Y: 4, Z: 10,
};

export const PRICE_MIN = 1;
export const PRICE_MAX = 20;

// How much a sold letter's price falls, and how much every other letter's
// price rises, after a sale. The fall is bigger than the rise so a letter
// you keep selling stays cheap; the rise is what makes the letters you
// skip scarcer and pricier.
export const SELL_DROP = 2;
export const UNUSED_RISE = 1;

// Draw weights for a fresh letter (the free refill after a sale, and the
// opening hand). Common letters turn up more often, rare letters seldom.
export const BAG_WEIGHTS = {
  A: 9, B: 2, C: 3, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1,
  L: 4, M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 6, T: 9, U: 4, V: 2,
  W: 2, X: 1, Y: 2, Z: 1,
};

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
