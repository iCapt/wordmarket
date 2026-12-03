// WORDMARKET — drawing only: the world's state and the current screen in,
// pixels out. The 1280x720 playfield is scaled to fit the window and
// centred, the margin filled with the backdrop colour. Flat rectangles and
// canvas text. Text that holds a number is rebuilt only when the number
// changes, so a frame allocates nothing. Rendering is read-only: it never
// mutates the state it draws.
import { FIELD, FONT, PALETTE, ROUNDS, TARGET_COINS } from './config.js';
import { LETTERS } from '../data/prices.js';
import { bestWordFor, wordValue } from './world.js';
import { WORDS, WORD_COUNT } from '../data/words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

// Market grid: 13 columns, 2 rows.
const MARKET = { cols: 13, cellW: 88, cellH: 96, gap: 8, x0: 20, y0: 108 };
// Hand tiles and formed-word tiles.
const HAND = { tile: 64, gap: 10, y: 488 };
const FORMED = { tile: 64, gap: 8, x: 24, y: 388 };
// Buttons on the action bar.
const BUTTONS = {
  sell: { x: 700, y: 388, w: 170, h: 56 },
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
    text('Sell a word → its letters get CHEAPER, the letters you skip get PRICIER.', FIELD.width / 2, 76, 20, PALETTE.blue, 'center');
  }

  function drawMarket(state) {
    text('THE MARKET — click a letter to buy it', 24, 100, 20, PALETTE.muted);
    const dropped = new Set(state.lastSale === null ? [] : state.lastSale.dropped);
    const risen = new Set(state.lastSale === null ? [] : state.lastSale.risen);
    for (const cell of layout(state).market) {
      const price = state.prices[cell.letter];
      const affordable = state.coins >= price && !state.soldThisRound;
      panel(cell.x, cell.y, cell.w, cell.h, affordable ? PALETTE.tile : PALETTE.market, PALETTE.tileEdge);
      text(cell.letter, cell.x + cell.w / 2, cell.y + 46, 34, affordable ? PALETTE.text : PALETTE.muted, 'center');
      text(`${price}`, cell.x + cell.w / 2, cell.y + 80, 22, PALETTE.gold, 'center');
      if (dropped.has(cell.letter)) text('▼', cell.x + cell.w - 10, cell.y + 22, 18, PALETTE.red, 'right');
      else if (risen.has(cell.letter)) text('▲', cell.x + cell.w - 10, cell.y + 22, 18, PALETTE.green, 'right');
    }
  }

  function drawLastSale(state) {
    if (state.lastSale === null) {
      text('No sale yet — sell your first word to move the market.', 24, 344, 22, PALETTE.muted);
      return;
    }
    const sale = state.lastSale;
    text(`LAST SALE: ${sale.word} +${sale.value + sale.bonus} coins${sale.bonus > 0 ? ` (+${sale.bonus} streak)` : ''} — ${sale.dropped.join('')} ▼ cheaper · ${sale.risen.length} letters ▲ pricier`, 24, 344, 22, PALETTE.text);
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
      const value = wordValue(state.formed.join(''), state.prices);
      text(`worth ${value} coins`, FORMED.x + formed.length * (FORMED.tile + FORMED.gap) + 16, FORMED.y + 40, 26, PALETTE.gold);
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
    const onTrack = state.coins + 30 * left >= TARGET_COINS;
    text(
      state.over
        ? (state.won ? `YOU WIN — ${state.coins} coins, target ${TARGET_COINS} reached!` : `GAME OVER — ${state.coins} coins, short of ${TARGET_COINS}.`)
        : (onTrack ? `ON TRACK — ${state.coins}/${TARGET_COINS} coins, ${left} round${left === 1 ? '' : 's'} left, need ${Math.max(0, need)} more` : `BEHIND — ${state.coins}/${TARGET_COINS} coins, ${left} round${left === 1 ? '' : 's'} left, need ${Math.max(0, need)} more`),
      FIELD.width / 2, 692, 22, state.over ? (state.won ? PALETTE.green : PALETTE.red) : (onTrack ? PALETTE.green : PALETTE.red), 'center',
    );
  }

  function drawCompare(state) {
    rect(0, 0, FIELD.width, FIELD.height, 'rgba(10, 14, 22, 0.82)');
    panel(240, 150, 800, 420, PALETTE.panel, PALETTE.tileEdge);
    text('COMPARE — two words your hand can spell', 640, 200, 28, PALETTE.text, 'center');
    const formedWord = state.formed.join('');
    const formedValue = formedWord.length >= 3 ? wordValue(formedWord, state.prices) : 0;
    const best = bestWordFor(state.hand, state.prices, WORDS);
    const cards = [
      { title: 'YOUR WORD', word: formedWord === '' ? '(none yet)' : formedWord, value: formedValue, note: formedWord === '' ? 'Spell a word first, then compare.' : `Floods ${formedWord.split('').join(', ')} (they drop).` },
      { title: 'BEST ALTERNATIVE', word: best === null ? '(none)' : best.word, value: best === null ? 0 : best.value, note: best === null ? 'Your hand spells nothing in the list.' : `Floods ${best.word.split('').join(', ')} instead.` },
    ];
    for (let i = 0; i < 2; i += 1) {
      const card = cards[i];
      const x = 280 + i * 400;
      panel(x, 230, 360, 240, PALETTE.market, PALETTE.tileEdge);
      text(card.title, x + 180, 268, 20, PALETTE.muted, 'center');
      text(card.word, x + 180, 330, 44, PALETTE.text, 'center');
      text(`worth ${card.value} coins`, x + 180, 372, 26, PALETTE.gold, 'center');
      text(card.note, x + 180, 420, 18, PALETTE.muted, 'center');
    }
    text('Both choices flood the letters they use — the letters you skip get pricier. Press C or click to close.', 640, 520, 20, PALETTE.blue, 'center');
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
      '1. Click a market letter to BUY it (at most 3 a round).',
      '2. Click your hand to spell a word of 3–8 letters.',
      '3. Press ENTER to SELL it — you earn its letters’ prices + a length bonus.',
      '4. A profitable sale grows your STREAK (+2 coins a streak level).',
      '5. Press P to PASS (2 coins): a fresh hand, and the market drifts.',
      'WIN — Reach 200 coins in 10 rounds.',
      '',
      'WORD VALUES — 3 letters +6 · 4 letters +8 · 5 letters +10 · 6 letters +12 · 7 letters +14 · 8 letters +16,',
      'plus the current price of every letter in the word.',
      `${WORD_COUNT} WORDS — 3 to 8 letters, hand-picked for this game.`,
      'CONTROLS — Click: buy / spell · ENTER: sell · BACKSPACE: undo · P: pass · C: compare · H: help',
    ];
    let y = 282;
    for (const line of lines) {
      const size = line === 'HOW TO PLAY' ? 24 : 21;
      const color = line === 'HOW TO PLAY' ? PALETTE.text : PALETTE.muted;
      text(line, 640, y, size, color, 'center');
      y += line === '' ? 12 : 30;
    }
    text('Press SPACE or click to start.', 640, 632, 26, PALETTE.text, 'center');
  }

  function drawOver(state, best) {
    rect(0, 0, FIELD.width, FIELD.height, PALETTE.backdrop);
    const receipt = state.receiptData;
    panel(240, 60, 800, 600, PALETTE.panel, PALETTE.tileEdge);
    text(state.won ? 'YOU WIN — target reached!' : 'GAME OVER — short of the target', 640, 124, 40, state.won ? PALETTE.green : PALETTE.red, 'center');
    text(`${receipt.coins} coins  ·  target ${receipt.target}  ·  ${receipt.roundsPlayed} rounds  ·  ${receipt.wordsSold} words sold`, 640, 170, 24, PALETTE.text, 'center');
    text(`Best word: ${receipt.bestWord === '' ? '—' : `${receipt.bestWord} (+${receipt.bestValue})`}  ·  Best streak: ${receipt.bestStreak}`, 640, 206, 24, PALETTE.gold, 'center');
    text('ATTEMPT HISTORY — your words sold', 640, 256, 22, PALETTE.muted, 'center');
    const rows = receipt.history.slice(-5);
    let y = 292;
    if (rows.length === 0) {
      text('No words sold this game.', 640, y, 22, PALETTE.muted, 'center');
    } else {
      for (const row of rows) {
        text(`Round ${row.round}: ${row.word}  +${row.value} coins${row.bonus > 0 ? ` (+${row.bonus} streak)` : ''}  (cost ${row.cost}, profit ${row.profit})  → ${row.coinsAfter} coins`, 640, y, 21, PALETTE.text, 'center');
        y += 30;
      }
    }
    text(`Best score: ${best} coins`, 640, 520, 22, PALETTE.muted, 'center');
    text('Press SPACE or click to play again.', 640, 580, 26, PALETTE.text, 'center');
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
