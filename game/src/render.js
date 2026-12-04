// WORDMARKET — drawing only: the world's state and the current screen in,
// pixels out. The 1280x720 playfield is scaled to fit the window and
// centred, the margin filled with the backdrop colour. Flat rectangles and
// canvas text. Text that holds a number is rebuilt only when the number
// changes, so a frame allocates nothing. Rendering is read-only: it never
// mutates the state it draws.
import { FIELD, FONT, ORDER_KIND_LABEL, PALETTE, QUOTAS, ROUNDS, START_COINS, TARGET_COINS } from './config.js';
import { LETTERS } from '../data/prices.js';
import { advisorPicks, payoutFor } from './world.js';
import { WORDS, WORD_COUNT, BASE_COUNT } from '../data/words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

// Market grid: 13 columns, 2 rows. Shorter than v1 (cellH 80, not 96)
// to leave room for the Order Book strip below it.
const MARKET = { cols: 13, cellW: 88, cellH: 76, gap: 8, x0: 20, y0: 96 };
// The Order Book strip: one header line and a row of order cards.
const ORDERBOOK = { y: 264, headerY: 282, cardY: 292, cardH: 48, x0: 20, gap: 8 };
// Hand tiles and formed-word tiles.
const HAND = { tile: 64, gap: 10, y: 488 };
const FORMED = { tile: 64, gap: 8, x: 24, y: 388 };
// Buttons on the action bar. The SELL button sits at x 920 (not 700)
// so the formed word's value — which can run long when it names the
// ×2 order — never collides with it.
const BUTTONS = {
  sell: { x: 920, y: 388, w: 170, h: 56 },
  pass: { x: 24, y: 564, w: 350, h: 52 },
  compare: { x: 390, y: 564, w: 180, h: 52 },
  howto: { x: 586, y: 564, w: 220, h: 52 },
};

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const coinsLabel = cachedLabel('COINS ');
  const roundLabel = cachedLabel('ROUND ');
  const streakLabel = cachedLabel('STREAK ');
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function rect(x, y, w, h, color) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }

  function panel(x, y, w, h, color, edge) {
    rect(x, y, w, h, color);
    context.strokeStyle = edge;
    context.lineWidth = 2;
    context.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  function button(box, label, enabled) {
    panel(box.x, box.y, box.w, box.h, enabled ? PALETTE.tile : PALETTE.panel, PALETTE.tileEdge);
    text(label, box.x + box.w / 2, box.y + box.h / 2 + 8, 22, enabled ? PALETTE.text : PALETTE.muted, 'center');
  }

  // Where everything is, for hit-testing (main.js maps clicks through it).
  function layout(state) {
    const market = [];
    for (let i = 0; i < LETTERS.length; i += 1) {
      const col = i % MARKET.cols;
      const row = Math.floor(i / MARKET.cols);
      market.push({
        letter: LETTERS[i],
        x: MARKET.x0 + col * (MARKET.cellW + MARKET.gap),
        y: MARKET.y0 + row * (MARKET.cellH + MARKET.gap),
        w: MARKET.cellW,
        h: MARKET.cellH,
      });
    }
    const handW = state.hand.length * HAND.tile + (state.hand.length - 1) * HAND.gap;
    const hand = state.hand.map((letter, i) => ({
      letter,
      index: i,
      x: (FIELD.width - handW) / 2 + i * (HAND.tile + HAND.gap),
      y: HAND.y,
      w: HAND.tile,
      h: HAND.tile,
    }));
    const formed = state.formed.map((letter, i) => ({
      letter,
      index: i,
      x: FORMED.x + i * (FORMED.tile + FORMED.gap),
      y: FORMED.y,
      w: FORMED.tile,
      h: FORMED.tile,
    }));
    return { market, hand, formed, buttons: BUTTONS };
  }

  function drawHeader(state) {
    text('WORDMARKET', 24, 40, 40, PALETTE.text);
    text(coinsLabel(`${state.coins} / ${TARGET_COINS}`), 640, 40, 30, PALETTE.gold, 'center');
    text(roundLabel(`${state.round} / ${ROUNDS}`), 900, 38, 26, PALETTE.text, 'center');
    text(streakLabel(state.streak > 0 ? `${state.streak}` : '—'), 1150, 38, 26, state.streak > 0 ? PALETTE.green : PALETTE.muted, 'center');
    // The fill-streak badge: consecutive Order Book fills pay +10% a
    // level (max +50%). It sits under STREAK, clear of the centred
    // subtitle below it.
    const fillPct = Math.round(Math.min(0.10 * state.fillStreak, 0.50) * 100);
    text(state.fillStreak > 0 ? `FILL STREAK ${state.fillStreak} · +${fillPct}%` : 'FILL STREAK 0', 1150, 64, 18, state.fillStreak > 0 ? PALETTE.gold : PALETTE.muted, 'center');
    text('Sell a word → its letters get CHEAPER, the letters you skip get PRICIER.', FIELD.width / 2, 70, 18, PALETTE.blue, 'center');
  }

  function drawMarket(state) {
    text('THE MARKET — click a letter to buy it', 24, 92, 20, PALETTE.muted);
    const dropped = new Set(state.lastSale === null ? [] : state.lastSale.dropped);
    const risen = new Set(state.lastSale === null ? [] : state.lastSale.risen);
    for (const cell of layout(state).market) {
      const price = state.prices[cell.letter];
      const affordable = state.coins >= price && !state.soldThisRound;
      panel(cell.x, cell.y, cell.w, cell.h, affordable ? PALETTE.tile : PALETTE.market, PALETTE.tileEdge);
      text(cell.letter, cell.x + cell.w / 2, cell.y + 30, 30, affordable ? PALETTE.text : PALETTE.muted, 'center');
      text(`${price}`, cell.x + cell.w / 2, cell.y + 52, 18, PALETTE.gold, 'center');
      if (dropped.has(cell.letter)) text('▼', cell.x + cell.w - 10, cell.y + 20, 16, PALETTE.red, 'right');
      else if (risen.has(cell.letter)) text('▲', cell.x + cell.w - 10, cell.y + 20, 16, PALETTE.green, 'right');
      // Sparkline (stretch 2): the letter's price history, drawn from
      // the existing priceHistory array (initial prices + after every
      // sale/pass). 56px wide, 14px tall, at the tile's foot. The line
      // is green when the letter is up since the first round, red when
      // down; one point so far draws a dot. Normalised to the letter's
      // own min/max, so the shape — not the level — is what reads.
      const history = state.priceHistory;
      if (history.length > 0) {
        const values = history.map((h) => h.prices[cell.letter]);
        const lo = Math.min(...values);
        const hi = Math.max(...values);
        const x0 = cell.x + 16;
        const x1 = cell.x + cell.w - 16;
        const yTop = cell.y + 60;
        const yBot = cell.y + 74;
        const px = (i) => (values.length === 1 ? (x0 + x1) / 2 : x0 + (i * (x1 - x0)) / (values.length - 1));
        const py = (v) => (hi === lo ? (yTop + yBot) / 2 : yBot - ((v - lo) / (hi - lo)) * (yBot - yTop));
        context.strokeStyle = values[values.length - 1] >= values[0] ? PALETTE.green : PALETTE.red;
        context.lineWidth = 2;
        context.beginPath();
        if (values.length === 1) {
          context.moveTo(px(0) - 1, py(values[0]));
          context.lineTo(px(0) + 1, py(values[0]));
        } else {
          context.moveTo(px(0), py(values[0]));
          for (let i = 1; i < values.length; i += 1) context.lineTo(px(i), py(values[i]));
        }
        context.stroke();
      }
    }
  }

  // The Order Book strip: the live buyers, what each one pays ×2 for,
  // and this round's quota — the number the sale must earn or the
  // Exchange calls the margin. A decayed multiplier shows its age.
  function drawOrderBook(state) {
    const quota = QUOTAS[state.round - 1] || 0;
    // MARKET CLOSE (round 10): the book is all HIGH VALUE orders, so the
    // header says so instead of the usual ×2/decay explainer.
    text(state.round === ROUNDS
      ? `ORDER BOOK — MARKET CLOSE: only HIGH VALUE orders  ·  QUOTA: earn ≥ ${quota} or MARGIN CALL`
      : `ORDER BOOK — buyers pay ×2 for a matching word · unfilled −5%/round  ·  ROUND ${state.round} QUOTA: earn ≥ ${quota} or MARGIN CALL`, 24, ORDERBOOK.headerY, 20, PALETTE.gold);
    const orders = state.orders;
    const cardW = (FIELD.width - 2 * ORDERBOOK.x0 - (orders.length - 1) * ORDERBOOK.gap) / Math.max(orders.length, 1);
    for (let i = 0; i < orders.length; i += 1) {
      const order = orders[i];
      const x = ORDERBOOK.x0 + i * (cardW + ORDERBOOK.gap);
      panel(x, ORDERBOOK.cardY, cardW, ORDERBOOK.cardH, PALETTE.market, PALETTE.tileEdge);
      text(`${ORDER_KIND_LABEL[order.kind]}  ×${order.mult.toFixed(2)}`, x + 12, ORDERBOOK.cardY + 20, 20, PALETTE.text);
      text(`${order.buyer}${order.roundsOld > 0 ? ` — ${order.roundsOld} round${order.roundsOld === 1 ? '' : 's'} old` : ''}`, x + 12, ORDERBOOK.cardY + 41, 15, PALETTE.muted);
    }
  }

  function drawLastSale(state) {
    if (state.lastSale === null) {
      text('No sale yet — sell your first word to move the market.', 24, 356, 22, PALETTE.muted);
      return;
    }
    const sale = state.lastSale;
    const orderText = sale.filledOrder === null
      ? 'no order filled'
      : `×${sale.filledOrder.mult.toFixed(2)} ${sale.filledOrder.buyer}`;
    text(`LAST SALE: ${sale.word} +${sale.payout} coins (${orderText}${sale.bonus > 0 ? `, +${sale.bonus} streak` : ''}${sale.fillBonus > 0 ? `, +${sale.fillBonus} fill` : ''}) — ${sale.dropped.join('')} ▼ cheaper · ${sale.risen.length} letters ▲ pricier`, 24, 356, 22, PALETTE.text);
  }

  function drawFormed(state) {
    text('YOUR WORD', 24, 380, 20, PALETTE.muted);
    const formed = layout(state).formed;
    if (formed.length === 0) {
      panel(FORMED.x, FORMED.y, 8 * (FORMED.tile + FORMED.gap), FORMED.tile, PALETTE.market, PALETTE.tileEdge);
      text('click your hand to spell a word', FORMED.x + 16, FORMED.y + 40, 20, PALETTE.muted);
    } else {
      for (const tile of formed) {
        panel(tile.x, tile.y, tile.w, tile.h, PALETTE.tileHot, PALETTE.green);
        text(tile.letter, tile.x + tile.w / 2, tile.y + 44, 34, PALETTE.text, 'center');
      }
      const word = state.formed.join('');
      const quota = QUOTAS[state.round - 1] || 0;
      const p = payoutFor(word, state.prices, state.orders, state.streak, state.roundCost, state.fillStreak);
      const order = p.order;
      // Short formats at 22px: the text starts after the formed tiles
      // and must end before the SELL button at x 920, even for an
      // 8-letter word (tiles end at x 600). An order-filling word that
      // still misses the quota shows red — the fill bonus is in the
      // payout, so red means it genuinely misses.
      if (order !== null) {
        text(`${p.value} → ${p.payout} (×${p.mult.toFixed(2)} +${Math.round(p.fillRate * 100)}% fill)`, FORMED.x + formed.length * (FORMED.tile + FORMED.gap) + 16, FORMED.y + 40, 22, p.payout < quota ? PALETTE.red : PALETTE.gold);
      } else if (p.payout < quota) {
        text(`${p.value} coins — BELOW QUOTA ${quota}`, FORMED.x + formed.length * (FORMED.tile + FORMED.gap) + 16, FORMED.y + 40, 22, PALETTE.red);
      } else if (p.payout > p.value) {
        text(`${p.value} → ${p.payout} coins (+${p.bonus} streak)`, FORMED.x + formed.length * (FORMED.tile + FORMED.gap) + 16, FORMED.y + 40, 22, PALETTE.gold);
      } else {
        text(`worth ${p.value} coins`, FORMED.x + formed.length * (FORMED.tile + FORMED.gap) + 16, FORMED.y + 40, 22, PALETTE.gold);
      }
    }
    const canSell = state.formed.length >= 3 && !state.soldThisRound && !state.over;
    button(BUTTONS.sell, 'SELL ↵', canSell);
  }

  function drawHand(state) {
    text('YOUR HAND — click a letter to add it to your word', 24, 480, 20, PALETTE.muted);
    for (const tile of layout(state).hand) {
      panel(tile.x, tile.y, tile.w, tile.h, PALETTE.tile, PALETTE.tileEdge);
      text(tile.letter, tile.x + tile.w / 2, tile.y + 44, 32, PALETTE.text, 'center');
    }
    text(`buys left this round: ${3 - state.buysThisRound}`, 1150, 480, 20, PALETTE.muted, 'right');
  }

  function drawActions(state) {
    button(BUTTONS.pass, 'PASS — fresh hand (2 coins) [P]', !state.soldThisRound && !state.over && state.coins >= 2);
    button(BUTTONS.compare, 'COMPARE [C]', !state.over);
    button(BUTTONS.howto, 'HOW TO PLAY [H]', true);
    const invalid = state.feedback.startsWith('Too') || state.feedback.startsWith('Not') || state.feedback.includes('not in the word list') || state.feedback.startsWith('Max');
    text(state.feedback, 24, 650, 22, invalid ? PALETTE.red : PALETTE.text);
    const left = ROUNDS - state.round + 1;
    const need = TARGET_COINS - state.coins;
    const onTrack = state.coins + 50 * left >= TARGET_COINS;
    text(
      state.over
        ? (state.won ? `YOU WIN — ${state.coins} coins, target ${TARGET_COINS} reached!` : `GAME OVER — ${state.coins} coins, short of ${TARGET_COINS}.`)
        : (onTrack ? `ON TRACK — ${state.coins}/${TARGET_COINS} coins, ${left} round${left === 1 ? '' : 's'} left, need ${Math.max(0, need)} more` : `BEHIND — ${state.coins}/${TARGET_COINS} coins, ${left} round${left === 1 ? '' : 's'} left, need ${Math.max(0, need)} more`),
      FIELD.width / 2, 692, 22, state.over ? (state.won ? PALETTE.green : PALETTE.red) : (onTrack ? PALETTE.green : PALETTE.red), 'center',
    );
  }

  // The Advisor (was COMPARE in v1): the three best words the hand can
  // spell, by payout, each with the order it fills and whether it meets
  // this round's quota. The top payout is the SURVIVAL PICK; the pick
  // that crashes the most inflated prices is the MARKET FIX.
  function drawCompare(state) {
    rect(0, 0, FIELD.width, FIELD.height, 'rgba(10, 14, 22, 0.82)');
    panel(140, 130, 1000, 460, PALETTE.panel, PALETTE.tileEdge);
    text('ADVISOR — three words your hand can spell', 640, 180, 28, PALETTE.text, 'center');
    const { picks, survival, marketFix, quota } = advisorPicks(state.hand, state.prices, state.orders, state.streak, state.roundCost, state.round, state.fillStreak);
    const cardW = 300;
    for (let i = 0; i < 3; i += 1) {
      const x = 170 + i * 320;
      panel(x, 210, cardW, 260, PALETTE.market, PALETTE.tileEdge);
      const pick = picks[i] === undefined ? null : picks[i];
      if (pick === null) {
        text('(no more words)', x + cardW / 2, 340, 22, PALETTE.muted, 'center');
        continue;
      }
      const tags = [];
      if (survival !== null && pick.word === survival.word) tags.push('SURVIVAL PICK');
      if (marketFix !== null && pick.word === marketFix.word) tags.push('MARKET FIX');
      text(tags.length === 0 ? 'ALTERNATIVE' : tags.join(' + '), x + cardW / 2, 246, 19, tags.length === 0 ? PALETTE.muted : PALETTE.gold, 'center');
      text(pick.word, x + cardW / 2, 306, 42, PALETTE.text, 'center');
      // Two lines: the payout, then the formula (base value × order
      // multiplier + streak bonus + fill bonus). One line cannot hold
      // the full formula inside a 300px card.
      text(`pays ${pick.payout} coins`, x + cardW / 2, 344, 20, PALETTE.gold, 'center');
      text(`(worth ${pick.value}${pick.mult > 1 ? ` ×${pick.mult.toFixed(2)}` : ''}${pick.bonus > 0 ? ` +${pick.bonus} streak` : ''}${pick.fillBonus > 0 ? ` +${pick.fillBonus} fill` : ''})`, x + cardW / 2, 368, 16, PALETTE.muted, 'center');
      text(pick.order === null ? 'fills no order' : `fills ${pick.order.buyer} — ${ORDER_KIND_LABEL[pick.order.kind]}`, x + cardW / 2, 392, 19, PALETTE.muted, 'center');
      text(pick.meetsQuota ? `✓ meets the quota ${quota}` : `✗ below the quota ${quota}`, x + cardW / 2, 420, 20, pick.meetsQuota ? PALETTE.green : PALETTE.red, 'center');
      if (marketFix !== null && pick.word === marketFix.word && pick.deflation > 0) {
        text(`crashes ${pick.deflation} coins of inflated prices`, x + cardW / 2, 448, 18, PALETTE.blue, 'center');
      }
    }
    text('Selling floods the letters used — the letters you skip get pricier.', 640, 528, 20, PALETTE.blue, 'center');
    text(`Quota this round: earn ≥ ${quota} or the Exchange calls the margin. Press C or click to close.`, 640, 556, 20, PALETTE.blue, 'center');
  }

  function drawHowto() {
    rect(0, 0, FIELD.width, FIELD.height, 'rgba(10, 14, 22, 0.92)');
    panel(140, 48, 1000, 624, PALETTE.panel, PALETTE.tileEdge);
    text('WORDMARKET', 640, 116, 56, PALETTE.text, 'center');
    text('Buy low, sell words high.', 640, 152, 28, PALETTE.gold, 'center');
    text('THE TWIST — Sell a word → its letters flood the market and get CHEAPER;', 640, 204, 24, PALETTE.blue, 'center');
    text('the letters you skip get SCARCER and PRICIER.', 640, 234, 24, PALETTE.blue, 'center');
    const lines = [
      'HOW TO PLAY',
      '1. BUY a market letter (at most 3 a round).',
      '2. Spell a word of 3–8 letters from your hand.',
      '3. SELL it (ENTER): letters’ prices + length bonus.',
      '4. A profitable sale grows your STREAK (+2 a level).',
      '5. PASS [P] (2 coins): a fresh hand, market drifts.',
      '6. ORDER BOOK — buyers pay ×2 for a matching word',
      '   (HAS A K · ENDS IN S · 6+ LETTERS · DOUBLE LETTER ·',
      '   VOWEL START · HIGH VALUE). Unfilled: −5%/round.',
      '7. QUOTA — each sale must earn the quota, or MARGIN CALL.',
      '8. ADVISOR [C] — the 3 best words: SURVIVAL PICK + MARKET FIX.',
      '9. FILL STREAK — fills in a row pay +10% a level, max +50%; a miss or a pass resets it.',
      'WIN — Reach 400 coins in 10 rounds. Round 10 is the MARKET CLOSE: only HIGH VALUE orders.',
      '',
      'WORD VALUES — 3 letters +6 · 4 +8 · 5 +10 · 6 +12 · 7 +14 · 8 +16, plus each letter’s price.',
      `${WORD_COUNT} WORDS — 3 to 8 letters, grown from ${BASE_COUNT} hand-picked words.`,
      'CONTROLS — Click: buy / spell · ENTER: sell · BACKSPACE: undo · P: pass · C: advisor · H: help',
    ];
    let y = 262;
    for (const line of lines) {
      const size = line === 'HOW TO PLAY' ? 24 : 20;
      const color = line === 'HOW TO PLAY' ? PALETTE.text : PALETTE.muted;
      text(line, 640, y, size, color, 'center');
      y += line === '' ? 12 : 23;
    }
    text('Press SPACE or click to start.', 640, 650, 26, PALETTE.text, 'center');
  }

  function drawOver(state, best) {
    rect(0, 0, FIELD.width, FIELD.height, PALETTE.backdrop);
    const receipt = state.receiptData;
    panel(240, 60, 800, 600, PALETTE.panel, PALETTE.tileEdge);
    const margin = receipt.marginCalled === true;
    const last = receipt.history.length === 0 ? null : receipt.history[receipt.history.length - 1];
    // CLOSING BELL — FINAL LEDGER is the end screen's title in every
    // outcome; the verdict (YOU WIN / GAME OVER / MARGIN CALL) is the
    // headline below it, so the round-10 finale is named, not just won.
    text('CLOSING BELL — FINAL LEDGER', 640, 124, 40, PALETTE.gold, 'center');
    text(margin && last !== null
      ? `MARGIN CALL — Round ${receipt.marginRound}: earned ${last.payout} coins, quota was ${last.quota} — ${receipt.coins} coins banked`
      : `${margin ? 'MARGIN CALL' : (state.won ? 'YOU WIN' : 'GAME OVER')} — ${receipt.coins} coins  ·  target ${receipt.target}  ·  ${receipt.roundsPlayed} rounds  ·  ${receipt.wordsSold} words sold`, 640, 170, 24, margin ? PALETTE.red : (state.won ? PALETTE.green : PALETTE.red), 'center');
    text(`Best word: ${receipt.bestWord === '' ? '—' : `${receipt.bestWord} (+${receipt.bestValue})`}  ·  Best streak: ${receipt.bestStreak}  ·  Best fill streak: ${receipt.bestFillStreak}`, 640, 206, 22, PALETTE.gold, 'center');
    text('ATTEMPT HISTORY — your words sold', 640, 256, 22, PALETTE.muted, 'center');
    const rows = receipt.history.slice(-5);
    let y = 292;
    if (rows.length === 0) {
      text('No words sold this game.', 640, y, 22, PALETTE.muted, 'center');
    } else {
      for (const row of rows) {
        text(`Round ${row.round}: ${row.word}  +${row.payout} (×${row.mult.toFixed(2)}${row.bonus > 0 ? `, +${row.bonus} streak` : ''}${row.fillBonus > 0 ? `, +${row.fillBonus} fill` : ''}, quota ${row.quota})  → ${row.coinsAfter}`, 640, y, 21, PALETTE.text, 'center');
        y += 30;
      }
    }
    // The chart ledger: coins after each round, with the target line.
    const points = [START_COINS].concat(receipt.history.map((h) => h.coinsAfter));
    const chartX0 = 280;
    const chartX1 = 1000;
    const chartY0 = 452;
    const chartY1 = 508;
    const maxCoins = Math.max(receipt.target, ...points);
    text('COINS OVER ROUNDS — the ledger', 640, chartY0 - 8, 20, PALETTE.muted, 'center');
    const targetY = chartY1 - (receipt.target / maxCoins) * (chartY1 - chartY0);
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 1;
    context.setLineDash([6, 4]);
    context.beginPath();
    context.moveTo(chartX0, targetY);
    context.lineTo(chartX1, targetY);
    context.stroke();
    context.setLineDash([]);
    text(`target ${receipt.target}`, chartX0, targetY - 10, 16, PALETTE.gold);
    context.strokeStyle = margin ? PALETTE.red : PALETTE.green;
    context.lineWidth = 3;
    context.beginPath();
    for (let i = 0; i < points.length; i += 1) {
      const x = chartX0 + (i / Math.max(points.length - 1, 1)) * (chartX1 - chartX0);
      const y = chartY1 - (points[i] / maxCoins) * (chartY1 - chartY0);
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
    text(`Best score: ${best} coins`, 640, 540, 22, PALETTE.muted, 'center');
    text('Press SPACE or click to play again.', 640, 590, 26, PALETTE.text, 'center');
  }

  function draw(state, screen, ui) {
    resize();
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    rect(0, 0, FIELD.width, FIELD.height, PALETTE.backdrop);
    if (screen === SCREEN_TITLE) {
      drawHowto();
      return layout(state);
    }
    if (screen === SCREEN_OVER) {
      drawOver(state, ui.best);
      return layout(state);
    }
    drawHeader(state);
    drawMarket(state);
    drawOrderBook(state);
    drawLastSale(state);
    drawFormed(state);
    drawHand(state);
    drawActions(state);
    if (ui.compare) drawCompare(state);
    if (ui.showHowto) drawHowto();
    return layout(state);
  }

  return { draw };
}
