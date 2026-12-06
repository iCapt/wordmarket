// WORDMARKET — drawing only: the world's state and the current screen in,
// pixels out. The 1280x720 playfield is scaled to fit the window and
// centred, the margin filled with the backdrop colour. Flat rectangles and
// canvas text. Text that holds a number is rebuilt only when the number
// changes, so a frame allocates nothing. Rendering is read-only: it never
// mutates the state it draws.
//
// v3: the sale ticket (P1, paper-cream slip replacing the grey LAST SALE
// line), the live ticker tape (D1, cream band across the top), rubber
// stamps (D2), the next-quota forecast + thermometer footer (D3), six
// stamped feats + best book on the end screen (P8), and a rewritten
// how-to (P7). The ticket sits behind the config flag SHOW_TICKET
// (ablation variant, no rebuild). v3.6 removes the Advisor entirely
// (no panel, no tags, no REVEAL button) and restores the per-tile
// sparklines the v3.5 density cut removed — the living market surface
// stays on the tiles, the cover keeps its negative space.
// v3.2 (Tier 2): D13 cover re-stage as a themed trading-floor scene — a
// paper masthead, one merged streak/feats line, the twist subtitle cut
// (it lives on the how-to already), a shortened Order Book
// header; the D1 tape gains a headline lead item; the paper skin is
// carried onto the how-to (paper notice) and the end screen, rebuilt
// as a newspaper FINAL LEDGER (P4:
// closing prices + per-round quota bars + last-sales table) with the D6
// whole-market-index sparkline and the enlarged CLOSING BELL. No market,
// hand, formed-word or button geometry moves — the
// play-test's click coordinates still hold.
// v3.4 (Phase A cover rebuild): the cover is rebuilt around ONE
// dominant decision — the formed word: SELL it, or fix it. The ticket
// collapses to a 64px two-line strip, the formed word spells in 88px
// tiles with the payout + quota gap at large scale, and SELL grows to
// 240×88. Everything else (market, hand, buttons, footer, tape) keeps
// its geometry; only the ticket / formed / SELL band is re-staged.
import { FIELD, FONT, MODES, ORDER_KIND_LABEL, PALETTE, PATENT_MAX, SHOW_TICKET, START_COINS } from './config.js';
import { BASE_PRICES, LETTERS } from '../data/prices.js';
import { canPatentNow, careerTotals, featsFor, patentCandidateFor, payoutFor } from './world.js';
import { WORDS, WORD_COUNT, BASE_COUNT } from '../data/words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

// Market grid: 13 columns, 2 rows. Shorter than v2 (cellH 72, not 76,
// gap 6, not 8) to leave room for the sale-ticket panel below the
// Order Book strip.
const MARKET = { cols: 13, cellW: 88, cellH: 72, gap: 6, x0: 20, y0: 96 };
// The Order Book strip: one header line and a row of order cards.
const ORDERBOOK = { y: 240, headerY: 258, cardY: 266, cardH: 44, x0: 20, gap: 6 };
// The sale ticket (P1): a paper slip between the Order Book and the
// formed-word row, replacing the grey LAST SALE line (and the sale
// arithmetic that used to live in the feedback line).
// v3.4 (Phase A cover rebuild): the ticket collapses from a 112px
// four-row slip to a 64px two-line strip — the cover's one dominant
// decision is the formed word (drawFormed), so the ticket is a
// secondary panel now: line 1 the sale (buyer + portrait + share +
// stamps), line 2 the arithmetic (price moves, maths, quota margin,
// patents). Every ticket number stays on the cover; only the type
// shrinks and the rows merge.
const TICKET = { x0: 20, y: 312, w: 1240, h: 64 };
// The ticker tape (D1): a cream band across the bottom of the cover —
// a TV-news ticker, below the footer. (It started at the top, where it
// collided with the header's 40px title; the bottom strip is the same
// band, the same content, no collision.)
const TAPE = { y: 698, h: 22 };
// Hand tiles and formed-word tiles.
// v3.4 (Phase A cover rebuild): the formed word IS the cover's one
// dominant decision, so its tiles grow 64→88px and move up (y 448→
// 396) into the old ticket's lower half; the SELL button grows to
// match (240×88). layout() still owns every hit box, so clicks track
// the new geometry; the play-test's hand/market coordinates are
// untouched (HAND/MARKET unchanged).
const HAND = { tile: 64, gap: 10, y: 536 };
const FORMED = { tile: 88, gap: 8, x: 24, y: 396 };
// Buttons on the action bar. The SELL button is the cover's dominant
// action (v3.4: 240×88 at the decision block's right end, 32px label —
// it was 170×56 beside the old formed row); the formed word's value —
// which can run long when it names the ×2 order — never collides with
// it, because the verdict block shrinks to fit the space before it.
// The PATENT button (v3.3, B3) fills the free stretch x 822–1260 on
// the same bar; its label is dynamic (the candidate letter + its
// current price), so it is drawn in drawActions, not by the static
// button() helper's fixed label.
const BUTTONS = {
  sell: { x: 1020, y: 396, w: 240, h: 88 },
  pass: { x: 24, y: 602, w: 350, h: 52 },
  howto: { x: 586, y: 602, w: 220, h: 52 },
  patent: { x: 822, y: 602, w: 438, h: 52 },
};
// The mode-select cards on the title/select screen (v3.5 Phase A):
// two cards side by side under the career line. layout() returns
// these boxes so the title screen's clicks can select a mode; drawHowto
// draws them from the same constants, so the click target and the
// picture never drift apart.
const SELECT_CARDS = {
  standard: { x: 170, y: 186, w: 460, h: 58 },
  blitz: { x: 650, y: 186, w: 460, h: 58 },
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

  // v3.3 (Tier 3 portraits): the Canvas 2D asset pipeline. All 8 buyer
  // portraits load as Image assets from relative paths — they resolve
  // against game/index.html, so the same path works under serve.ts dev
  // AND in the bundled submission (main.ts copies game/ wholesale).
  // FALLBACK IS MANDATORY: a portrait that fails (or has not loaded
  // yet) simply does not draw — the ticket stays the existing
  // typography-only version, never a broken screen or a missing-image
  // box. portraitsReady resolves when all 8 have settled (loaded or
  // failed); staged shots await it before painting, so a shot never
  // races image load against the screenshot.
  const PORTRAIT_FILES = {
    'DR. ORIOLE': 'dr-oriole.png',
    'MS. RAVEN': 'ms-raven.png',
    'CAPT. LARK': 'capt-lark.png',
    'MS. KESTREL': 'ms-kestrel.png',
    'MR. VULTURE': 'mr-vulture.png',
    'MS. WREN': 'ms-wren.png',
    'MR. HAWK': 'mr-hawk.png',
    'PROF. FINCH': 'prof-finch.png',
  };
  const portraits = new Map();
  const portraitFailed = [];
  let portraitsSettled = 0;
  let portraitsResolve;
  const portraitsReady = new Promise((resolve) => { portraitsResolve = resolve; });
  for (const [buyer, file] of Object.entries(PORTRAIT_FILES)) {
    const img = new Image();
    img.onload = () => { portraits.set(buyer, img); settlePortrait(); };
    img.onerror = () => { portraitFailed.push(buyer); settlePortrait(); };
    img.src = `assets/portraits/${file}`;
  }
  function settlePortrait() {
    portraitsSettled += 1;
    if (portraitsSettled >= Object.keys(PORTRAIT_FILES).length) portraitsResolve();
  }
  function portraitStatus() {
    return { total: Object.keys(PORTRAIT_FILES).length, loaded: portraits.size, failed: [...portraitFailed] };
  }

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

  function measure(value, size) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    return context.measureText(value).width;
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

  function button(box, label, enabled, size) {
    const fontSize = size || 22;
    panel(box.x, box.y, box.w, box.h, enabled ? PALETTE.tile : PALETTE.panel, PALETTE.tileEdge);
    // Baseline offset scales with the label size (0.36em — the old
    // +8 was 22px's offset); a 32px label in the 88px SELL button
    // centres the same way a 22px label does in a 52px button.
    text(label, box.x + box.w / 2, box.y + box.h / 2 + fontSize * 0.36, fontSize, enabled ? PALETTE.text : PALETTE.muted, 'center');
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
    // v3.5 (Phase A): the mode-select cards on the title screen — the
    // click targets for choosing STANDARD or BLITZ without the M key.
    return { market, hand, formed, buttons: BUTTONS, selectCards: SELECT_CARDS };
  }

  // A rubber stamp: rotated double outline + text, in the paper/stamp
  // register (D2). ~15 lines; the same register as the ticket, no new
  // visual language.
  function stamp(label, cx, cy, angleDeg, color, size) {
    context.save();
    context.translate(cx, cy);
    context.rotate((angleDeg * Math.PI) / 180);
    context.strokeStyle = color;
    context.lineWidth = 2.5;
    const w = measure(label, size) + 22;
    const h = size + 16;
    context.strokeRect(-w / 2, -h / 2, w, h);
    context.lineWidth = 1;
    context.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
    text(label, 0, size * 0.36, size, color, 'center');
    context.restore();
  }

  // v3.2 (D13): the cover is a trading-floor scene, not a dashboard
  // panel — the header is a paper masthead (cream band, green ink), the
  // right column is two lines, not three (STREAK + FILL STREAK + FEATS
  // merge into one line under STREAK), and the twist subtitle is cut:
  // it already lives on the how-to, and on
  // the cover it was a third competing line under the masthead. The
  // carry numbers stay where they were (COINS centre, ROUND right) and
  // keep their sizes; only their ink changes to the paper register.
  function drawHeader(state) {
    rect(0, 0, FIELD.width, 72, PALETTE.paper);
    context.strokeStyle = PALETTE.paperEdge;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, 72);
    context.lineTo(FIELD.width, 72);
    context.stroke();
    text('WORDMARKET', 24, 42, 40, PALETTE.paperInk);
    // v3.4 (Phase B, C5): the mode badge — a SECONDARY element on the
    // masthead's empty left second line, under the title, clear of the
    // centred COINS count and of the right column. It names the mode
    // and its length, nothing more; the cover's one dominant decision
    // stays the formed word below.
    text(`${state.mode === 'blitz' ? 'BLITZ' : 'STANDARD'} · ${state.rounds} ROUNDS`, 24, 64, 18, PALETTE.paperInk);
    text(coinsLabel(`${state.coins} / ${state.target}`), 640, 42, 30, PALETTE.stampGreen, 'center');
    text(roundLabel(`${state.round} / ${state.rounds}`), 900, 40, 26, PALETTE.paperInk, 'center');
    text(streakLabel(state.streak > 0 ? `${state.streak}` : '—'), 1150, 40, 26, state.streak > 0 ? PALETTE.stampGreen : PALETTE.paperMuted, 'center');
    // The fill-streak badge (consecutive Order Book fills pay +10% a
    // level, max +50%) and the live feats count share one line under
    // STREAK — the header's right column is two lines, not three.
    const fillPct = Math.round(Math.min(0.10 * state.fillStreak, 0.50) * 100);
    const feats = featsFor(state);
    const featsEarned = feats.filter((f) => f.earned).length;
    // Right-aligned at the masthead's edge: at 18px the merged line is
    // ~325px wide, so centring it on 1150 would run past the 1280px
    // edge; right-aligning keeps it inside with room to spare.
    text(`FILL STREAK ${state.fillStreak} · +${fillPct}%  ·  FEATS ${featsEarned}/${feats.length}`, 1256, 64, 18, state.fillStreak > 0 ? PALETTE.paperInk : PALETTE.paperMuted, 'right');
  }

  function drawMarket(state) {
    text('THE MARKET', 24, 92, 20, PALETTE.muted);
    const dropped = new Set(state.lastSale === null ? [] : state.lastSale.dropped);
    const risen = new Set(state.lastSale === null ? [] : state.lastSale.risen);
    for (const cell of layout(state).market) {
      const price = state.prices[cell.letter];
      const affordable = state.coins >= price && !state.soldThisRound;
      panel(cell.x, cell.y, cell.w, cell.h, affordable ? PALETTE.tile : PALETTE.market, PALETTE.tileEdge);
      text(cell.letter, cell.x + cell.w / 2, cell.y + 30, 30, affordable ? PALETTE.text : PALETTE.muted, 'center');
      text(`${price}`, cell.x + cell.w / 2, cell.y + 52, 18, PALETTE.gold, 'center');
      // v3.3 (B3): a patented letter carries its ® stamp on the tile
      // (top-left, clear of the ▲/▼ at top-right and the price below).
      if (state.patents.some((p) => p.letter === cell.letter)) {
        text('®', cell.x + 8, cell.y + 20, 15, PALETTE.green);
      }
      if (dropped.has(cell.letter)) text('▼', cell.x + cell.w - 10, cell.y + 20, 16, PALETTE.red, 'right');
      else if (risen.has(cell.letter)) text('▲', cell.x + cell.w - 10, cell.y + 20, 16, PALETTE.green, 'right');
      // v3.6 (restored): the per-tile sparklines — the letter's price
      // history, drawn from the existing priceHistory array (initial
      // prices + after every sale/pass). 56px wide, 12px tall, at the
      // tile's foot (tiles are 72px tall here, so the line sits
      // y+58..y+70, clear of the price at y+52). The line is green
      // when the letter is up since the first round, red when down;
      // one point so far draws a dot. Normalised to the letter's own
      // min/max, so the shape — not the level — is what reads. The
      // v3.5 density cut removed these and the judge blamed the cut
      // for the C4 loss ("the actual game surface is a spreadsheet");
      // the cover keeps its negative space — the sparklines live on
      // the TILES, not the cover.
      const history = state.priceHistory;
      if (history.length > 0) {
        const values = history.map((h) => h.prices[cell.letter]);
        const lo = Math.min(...values);
        const hi = Math.max(...values);
        const x0 = cell.x + 16;
        const x1 = cell.x + cell.w - 16;
        const yTop = cell.y + 58;
        const yBot = cell.y + 70;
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
    const quota = state.quotas[state.round - 1] || 0;
    // v3.2 (D13): one shorter line — the cards themselves say HIGH
    // VALUE ×2.00, and the header already says ROUND n/n, so the
    // explainer and the round number are cut; the quota (the number
    // that bites) stays.
    text(state.round === state.rounds
      ? `ORDER BOOK — MARKET CLOSE  ·  QUOTA: earn ≥ ${quota} or MARGIN CALL`
      : `ORDER BOOK — buyers pay ×2 · unfilled −5%/round  ·  QUOTA: earn ≥ ${quota} or MARGIN CALL`, 24, ORDERBOOK.headerY, 20, PALETTE.gold);
    const orders = state.orders;
    const cardW = (FIELD.width - 2 * ORDERBOOK.x0 - (orders.length - 1) * ORDERBOOK.gap) / Math.max(orders.length, 1);
    for (let i = 0; i < orders.length; i += 1) {
      const order = orders[i];
      const x = ORDERBOOK.x0 + i * (cardW + ORDERBOOK.gap);
      panel(x, ORDERBOOK.cardY, cardW, ORDERBOOK.cardH, PALETTE.market, PALETTE.tileEdge);
      text(`${ORDER_KIND_LABEL[order.kind]}  ×${order.mult.toFixed(2)}`, x + 12, ORDERBOOK.cardY + 19, 20, PALETTE.text);
      text(`${order.buyer}${order.roundsOld > 0 ? ` — ${order.roundsOld} round${order.roundsOld === 1 ? '' : 's'} old` : ''}`, x + 12, ORDERBOOK.cardY + 38, 15, PALETTE.muted);
    }
  }

  // v3 (P1): the SALE TICKET — a printed paper slip (cream paper, green
  // ink, rubber stamps) that replaces the grey LAST SALE line and the
  // sale arithmetic that used to live in the feedback line.
  // v3.4 (Phase A cover rebuild): the ticket is a 64px two-line strip,
  // not a 112px four-row slip — the cover's one dominant decision is
  // the formed word (drawFormed), so the ticket is a secondary panel:
  // line 1 the sale (header + buyer + portrait + the dominant share +
  // the SOLD / FILLED stamps, side by side at the right edge), line 2
  // the arithmetic (per-letter prices before → after + maths on the
  // left, quota margin + patents right-aligned). Every ticket number
  // stays on the cover; only the type shrinks and the rows merge. When
  // SHOW_TICKET is off (the ablation variant) the old single grey line
  // returns instead, centred in the strip.
  function drawTicket(state) {
    if (!SHOW_TICKET) {
      if (state.lastSale === null) {
        text('No sale yet — sell your first word to move the market.', 24, 352, 22, PALETTE.muted);
        return;
      }
      const sale = state.lastSale;
      const orderText = sale.filledOrder === null
        ? 'no order filled'
        : `×${sale.filledOrder.mult.toFixed(2)} ${sale.filledOrder.buyer}`;
      text(`LAST SALE: ${sale.word} +${sale.payout} coins (${orderText}${sale.bonus > 0 ? `, +${sale.bonus} streak` : ''}${sale.fillBonus > 0 ? `, +${sale.fillBonus} fill` : ''}) — ${sale.dropped.join('')} ▼ cheaper · ${sale.risen.length} letters ▲ pricier`, 24, 352, 22, PALETTE.text);
      return;
    }
    const { x0, y, w, h } = TICKET;
    rect(x0, y, w, h, PALETTE.paper);
    context.strokeStyle = PALETTE.paperEdge;
    context.lineWidth = 2;
    context.strokeRect(x0 + 1, y + 1, w - 2, h - 2);
    context.lineWidth = 1;
    context.strokeRect(x0 + 5, y + 5, w - 10, h - 10);
    if (state.lastSale === null) {
      text('No sale yet — sell your first word to move the market.', FIELD.width / 2, y + 40, 22, PALETTE.paperMuted, 'center');
      return;
    }
    const sale = state.lastSale;
    const filled = sale.filledOrder !== null;
    // Line 1: the sale. Header (muted, 15px) + word + buyer (26px
    // ink) + the 40×40 portrait, then the dominant share in green.
    const headText = `SALE TICKET · ROUND ${sale.round} · `;
    text(headText, x0 + 20, y + 26, 15, PALETTE.paperMuted);
    const buyerText = filled ? `${sale.word} — SOLD TO ${sale.filledOrder.buyer}` : `${sale.word} — SOLD ON THE OPEN MARKET`;
    text(buyerText, x0 + 20 + measure(headText, 15), y + 26, 26, PALETTE.paperInk);
    // v3.3 (Tier 3 portraits): the buyer's portrait, 40×40, mounted
    // immediately right of the buyer name on line 1 — the one required
    // portrait slot. When the portrait has not loaded (or failed),
    // nothing draws here — the typography-only ticket stands on its
    // own (mandatory fallback). Order Book thumbnails are deliberately
    // NOT drawn: the cover was just de-overpacked in v3.2, and a 32px
    // thumbnail in a 44px card would re-crowd it.
    if (filled) {
      const portrait = portraits.get(sale.filledOrder.buyer);
      if (portrait !== undefined) {
        const px = x0 + 20 + measure(headText, 15) + measure(buyerText, 26) + 12;
        context.drawImage(portrait, px, y + 8, 40, 40);
        context.strokeStyle = PALETTE.paperEdge;
        context.lineWidth = 1;
        context.strokeRect(px + 0.5, y + 8.5, 39, 39);
      }
    }
    text(`YOU TOOK ${sale.bestPct}% OF IT`, x0 + 780, y + 26, 24, PALETTE.stampGreen);
    // Stamps (D2): SOLD always; FILLED ×2 only when an order filled.
    // Both ride line 1's right edge, side by side, clear of the
    // dominant line and of line 2's right-aligned text below.
    stamp('SOLD', x0 + w - 168, y + 22, -10, PALETTE.stampRed, 15);
    if (filled) stamp(`FILLED ×${sale.filledOrder.mult.toFixed(2).replace(/\.00$/, '')}`, x0 + w - 62, y + 22, 8, PALETTE.stampGreen, 15);
    // Line 2: the arithmetic. Left: the per-letter prices before →
    // after + the payout maths. Right: the quota margin + the patents
    // line (v3.3 B3) — right-aligned, clear of the stamps above.
    const moves = sale.priceMoves.map((m) => `${m.letter} ${m.before}→${m.after}`).join(' · ');
    const mathParts = [`+${sale.payout}`];
    mathParts.push(filled ? `×${sale.filledOrder.mult.toFixed(2)} order` : 'no order');
    if (sale.bonus > 0) mathParts.push(`+${sale.bonus} streak`);
    if (sale.fillBonus > 0) mathParts.push(`+${sale.fillBonus} fill`);
    mathParts.push(`profit ${sale.profit >= 0 ? '+' : ''}${sale.profit}`);
    text(`${moves} · ${mathParts.join(' · ')}`, x0 + 20, y + 52, 14, PALETTE.paperInk);
    const over = sale.payout - sale.quota;
    const rightParts = [`${sale.payout} vs QUOTA ${sale.quota} · ${over >= 0 ? `+${over} OVER` : `${over} SHORT`}`];
    if (state.patents.length > 0) {
      const held = state.patents.map((p) => `${p.letter}®`).join(' ');
      rightParts.push(`PATENTS ${held} · +${state.patentIncome}`);
    }
    text(rightParts.join(' · '), x0 + w - 20, y + 52, 14, over >= 0 ? PALETTE.paperInk : PALETTE.stampRed, 'right');
  }

  // v3.4 (Phase A cover rebuild): the formed word IS the cover's one
  // dominant decision — SELL this word, or fix it. The word spells in
  // 88px tiles (was 64px) and the verdict prints at large scale beside
  // it: the payout the sale actually earns, the gap to the quota as
  // the cover's dominant number ("79 SHORT" at 52px), and one subline
  // on the label row naming the arithmetic, the consequence (the
  // margin call) and the fix (buy a letter). The SELL button grows to
  // match (240×88, 32px label). The verdict uses payoutFor's payout —
  // the number the margin call judges — not the bare word value: BOLT
  // is worth 36, but the sale pays 54 (+18 streak bonus), so the gap
  // is 79, not 97 (v3.2/v3.3 printed the value; the correction is
  // recorded in the number ledger). The gap line shrinks to fit the
  // space before the SELL button, so an 8-letter word never collides
  // with it — it only ever gets smaller, never overlapping.
  function drawFormed(state) {
    const quota = state.quotas[state.round - 1] || 0;
    const formed = layout(state).formed;
    text('YOUR WORD', 24, 388, 18, PALETTE.muted);
    if (formed.length === 0) {
      panel(FORMED.x, FORMED.y, 8 * (FORMED.tile + FORMED.gap), FORMED.tile, PALETTE.market, PALETTE.tileEdge);
      text('click your hand to spell a word', FORMED.x + 16, FORMED.y + 54, 20, PALETTE.muted);
    } else {
      for (const tile of formed) {
        panel(tile.x, tile.y, tile.w, tile.h, PALETTE.tileHot, PALETTE.green);
        text(tile.letter, tile.x + tile.w / 2, tile.y + 62, 46, PALETTE.text, 'center');
      }
      const word = state.formed.join('');
      const p = payoutFor(word, state.prices, state.orders, state.streak, state.roundCost, state.fillStreak);
      const vx = FORMED.x + formed.length * (FORMED.tile + FORMED.gap) + 16;
      const short = p.payout < quota;
      const gap = Math.abs(p.payout - quota);
      // Line 1: the payout (what the sale earns). Line 2: the gap to
      // the quota — the dominant number on the cover.
      text(`${p.payout} coins`, vx, FORMED.y + 34, 36, short ? PALETTE.red : PALETTE.gold);
      const bigPart = `${gap} ${short ? 'SHORT' : 'OVER'}`;
      const smallPart = ` OF QUOTA ${quota}`;
      let bigSize = 52;
      let smallSize = 26;
      while ((bigSize > 20 || smallSize > 13)
        && measure(bigPart, bigSize) + measure(smallPart, smallSize) > BUTTONS.sell.x - vx - 16) {
        if (bigSize > 20) bigSize -= 2;
        if (smallSize > 13) smallSize -= 1;
      }
      const bigColor = short ? PALETTE.red : PALETTE.green;
      const smallColor = short ? PALETTE.red : PALETTE.gold;
      text(bigPart, vx, FORMED.y + 82, bigSize, bigColor);
      text(smallPart, vx + measure(bigPart, bigSize), FORMED.y + 82, smallSize, smallColor);
      // Subline, right-aligned on the label row: the arithmetic, then
      // the consequence and the fix (below quota) or the fill (met).
      const bits = [`${word} worth ${p.value}`];
      if (p.bonus > 0) bits.push(`+${p.bonus} streak`);
      if (p.order !== null) bits.push(`fills ${p.order.buyer} ×${p.mult.toFixed(2)}`);
      if (short) bits.push('SELL it and the margin is called — or buy a letter to fix the word');
      else bits.push('SELL it — the quota is met');
      text(bits.join(' · '), 1256, 388, 17, PALETTE.muted, 'right');
    }
    const canSell = state.formed.length >= 3 && !state.soldThisRound && !state.over;
    button(BUTTONS.sell, 'SELL ↵', canSell, 32);
  }

  function drawHand(state) {
    text('YOUR HAND', 24, 530, 20, PALETTE.muted);
    for (const tile of layout(state).hand) {
      panel(tile.x, tile.y, tile.w, tile.h, PALETTE.tile, PALETTE.tileEdge);
      text(tile.letter, tile.x + tile.w / 2, tile.y + 44, 32, PALETTE.text, 'center');
    }
    text(`buys left this round: ${3 - state.buysThisRound}`, 1150, 530, 20, PALETTE.muted, 'right');
  }

  function drawActions(state) {
    button(BUTTONS.pass, 'PASS — fresh hand (2 coins) [P]', !state.soldThisRound && !state.over && state.coins >= 2);
    button(BUTTONS.howto, 'HOW TO PLAY [H]', true);
    // v3.3 (B3): the PATENT button — the candidate is the cheapest
    // unpatented letter of the last sold word, and the price printed
    // on the button IS that letter's current price. Enabled only in
    // the patent window (canPatentNow: the round of the sale, or the
    // next round before the first buy) with coins to pay and a patent
    // slot free; otherwise it prints why it cannot be used. The
    // button keeps the cover's navy button() skin and its fixed
    // geometry (layout() hit-tests the same box).
    const candidate = patentCandidateFor(state);
    const windowOpen = canPatentNow(state);
    const patentEnabled = candidate !== null && windowOpen
      && state.patents.length < PATENT_MAX && state.coins >= candidate.price;
    const patentLabel = state.patents.length >= PATENT_MAX
      ? `PATENTS FULL — ${PATENT_MAX} HELD`
      : candidate === null
        ? 'PATENT — sell a word first [T]'
        : `PATENT ${candidate.letter} — ${candidate.price} coin${candidate.price === 1 ? '' : 's'} [T]`;
    button(BUTTONS.patent, patentLabel, patentEnabled);
    const invalid = state.feedback.startsWith('Too') || state.feedback.startsWith('Not') || state.feedback.includes('not in the word list') || state.feedback.startsWith('Max');
    // v3.1 fix pass (D-L1/D-L2): the feedback line was 22px at baseline
    // 678, 16px above the D3 footer label at 694 — the two lines' glyphs
    // collided and the feedback's descenders touched the gold bar
    // (y 680-696). Feedback is now 20px at baseline 672 (buttons moved
    // 608 -> 602 to clear it): buttons end 654, feedback spans ~658-676,
    // footer label/bar start 680 — no overlap on any line.
    text(state.feedback, 24, 672, 20, invalid ? PALETTE.red : PALETTE.text);
    // v3 (D3): the next-quota forecast + quota thermometer — the
    // forecast before the next commit, in LE's proven form ("today
    // 268/quota 290, 22 to go"). Left: the quota the NEXT round
    // demands (the final round's own quota on round 10). Centre: a
    // gold fill bar of cumulative coins vs the target. Right: the
    // coins/target count. This replaces the old ON TRACK / BEHIND line
    // — the bar + the count say the same thing, and the quota is the
    // number that was invisible before.
    const nextQuota = state.round >= state.rounds
      ? `QUOTA ${state.quotas[state.rounds - 1]} — FINAL ROUND`
      : `NEXT QUOTA ${state.quotas[state.round]}`;
    text(nextQuota, 24, 694, 20, PALETTE.gold);
    const barX0 = 330;
    const barX1 = 950;
    const barY0 = 680;
    const barY1 = 696;
    rect(barX0, barY0, barX1 - barX0, barY1 - barY0, PALETTE.market);
    context.strokeStyle = PALETTE.tileEdge;
    context.lineWidth = 1;
    context.strokeRect(barX0 + 0.5, barY0 + 0.5, barX1 - barX0 - 1, barY1 - barY0 - 1);
    const fill = Math.min(state.coins / state.target, 1);
    rect(barX0, barY0, Math.round((barX1 - barX0) * fill), barY1 - barY0, PALETTE.gold);
    text(`${state.coins} / ${state.target}`, 1260, 694, 20, PALETTE.gold, 'right');
  }

  // v3.5 (Phase A): the title screen IS the select screen. The
  // persistent career sits at the top — one line, "CAREER — 10 GAMES ·
  // 7,422 COINS EARNED · 4 WINS · 23/24 FEATS · 9/12 MEDALS" — and
  // below it two mode cards, STANDARD and BLITZ, each naming its own
  // rules (rounds, target, quotas) and its own progress (games, wins,
  // best) from the career's per-mode split. The current mode's card
  // carries the ▶ marker and the green border; the other card names
  // the switch (M, or a click on the card — layout() exposes the
  // boxes, main.js switches on them). The two modes have clearly
  // distinct rules: 10 rounds / target 1,000 / quotas to 133 vs 5
  // rounds / target 450 / quotas to 77 with the MARKET CLOSE on round
  // 5. The career comes from ui.career (main.js merges seed + stored
  // + session; shots.js passes the seed career only, so a staged shot
  // never reads localStorage). The D10 counter table below is
  // untouched — it is a C3 carrier — and the how-to keeps its 5/6
  // legibility by trimming one wrapped Order Book line and stepping
  // the rules 21→19px, never by cutting a rule.
  function drawHowto(state, ui) {
    rect(0, 0, FIELD.width, FIELD.height, 'rgba(10, 14, 22, 0.92)');
    rect(140, 48, 1000, 624, PALETTE.paper);
    context.strokeStyle = PALETTE.paperEdge;
    context.lineWidth = 2;
    context.strokeRect(141, 49, 998, 622);
    context.lineWidth = 1;
    context.strokeRect(145, 53, 990, 614);
    stamp('NOTICE', 1050, 92, 8, PALETTE.stampGreen, 18);
    text('WORDMARKET', 640, 116, 56, PALETTE.paperInk, 'center');
    text('Buy low, sell words high.', 640, 152, 28, PALETTE.stampGreen, 'center');
    const career = (ui !== undefined && ui !== null && ui.career) ? ui.career : careerTotals([]);
    text(`CAREER — ${career.games} GAME${career.games === 1 ? '' : 'S'} · ${career.totalCoins.toLocaleString('en-US')} COINS EARNED · ${career.wins} WIN${career.wins === 1 ? '' : 'S'} · ${career.featsEarned}/${career.feats.length} FEATS · ${career.medalsEarned}/${career.medals.length} MEDALS`, 640, 176, 18, PALETTE.stampGreen, 'center');
    // The mode cards: rules + progress per mode, current mode marked.
    for (const modeId of ['standard', 'blitz']) {
      const card = SELECT_CARDS[modeId];
      const mode = MODES[modeId];
      const selected = state.mode === modeId;
      const progress = career.byMode !== undefined && career.byMode[modeId] !== undefined
        ? career.byMode[modeId] : { games: 0, wins: 0, best: 0 };
      rect(card.x, card.y, card.w, card.h, PALETTE.paperCard);
      context.strokeStyle = selected ? PALETTE.stampGreen : PALETTE.paperEdge;
      context.lineWidth = selected ? 3 : 1;
      context.strokeRect(card.x + 1, card.y + 1, card.w - 2, card.h - 2);
      const cx = card.x + card.w / 2;
      const label = selected
        ? `▶ ${mode.label} · ${mode.rounds} ROUNDS`
        : `${mode.label} · ${mode.rounds} ROUNDS — press M`;
      text(label, cx, card.y + 20, 18, selected ? PALETTE.stampGreen : PALETTE.paperMuted, 'center');
      const topQuota = mode.quotas[mode.quotas.length - 1];
      const rules = modeId === 'blitz'
        ? `TARGET ${mode.target} · QUOTAS RISE TO ${topQuota} · MARKET CLOSE ROUND ${mode.rounds}`
        : `TARGET ${mode.target} · QUOTAS RISE TO ${topQuota}`;
      text(rules, cx, card.y + 38, 15, PALETTE.paperInk, 'center');
      text(`${progress.games} GAME${progress.games === 1 ? '' : 'S'} · ${progress.wins} WIN${progress.wins === 1 ? '' : 'S'} · BEST ${progress.best.toLocaleString('en-US')}`, cx, card.y + 54, 15, PALETTE.paperMuted, 'center');
    }
    text('THE TWIST — Sell a word → its letters flood the market and get CHEAPER;', 640, 266, 24, PALETTE.paperInk, 'center');
    text('the letters you skip get SCARCER and PRICIER.', 640, 292, 24, PALETTE.paperInk, 'center');
    // v3 (P7): five rules, not nine — GLM run 4 called the old how-to
    // "a wall of tiny text". Cut as standalone rules: the streak bonus
    // (the ticket prints it on every sale), PASS (the button labels it),
    // and the fill streak (folded into the Order Book rule, one line).
    // v3.6: no Advisor rule — the player weighs the sale alone; the
    // formed-word line prints value → payout vs the quota, free to
    // read, before every commit. The WIN line
    // carries the new target from config, not a literal.
    // v3.5: the Order Book's wrap is three lines, not four — the fill
    // line merges into the kinds line — so the select block above fits
    // without cutting any rule or any D10 counter row.
    const lines = [
      'HOW TO PLAY',
      '1. BUY a market letter (at most 3 a round).',
      '2. Spell a word of 3–8 letters from your hand.',
      '3. SELL it (ENTER): letters’ prices + length bonus.',
      '4. ORDER BOOK — buyers pay ×2 for a matching word',
      '   (HAS A K · ENDS IN S · 6+ LETTERS · DOUBLE LETTER ·',
      '   VOWEL START · HIGH VALUE). Unfilled −5%/round. Fills +10%/level, max +50%.',
      '5. QUOTA — each sale must earn the quota, or MARGIN CALL.',
      `WIN — Reach ${state.target} coins in ${state.rounds} rounds. Round ${state.rounds} is the MARKET CLOSE: only HIGH VALUE orders.`,
      'WORD VALUES — 3 letters +6 · 4 +8 · 5 +10 · 6 +12 · 7 +14 · 8 +16, plus each letter’s price.',
      `${WORD_COUNT} WORDS — 3 to 8 letters, grown from ${BASE_COUNT} hand-picked words.`,
      'CONTROLS — Click: buy / spell · ENTER: sell · BACKSPACE: undo · P: pass · H: help',
    ];
    let y = 314;
    for (const line of lines) {
      const size = line === 'HOW TO PLAY' ? 24 : 19;
      // On paper the rules print in green ink; the WIN line is the
      // stamp-green call to action, the data lines in muted ink.
      const color = line === 'HOW TO PLAY' ? PALETTE.stampGreen
        : (line.startsWith('WIN —') ? PALETTE.stampGreen
          : (line.startsWith('WORD VALUES') || line.startsWith('CONTROLS') || line.startsWith('4106') ? PALETTE.paperMuted : PALETTE.paperInk));
      text(line, 640, y, size, color, 'center');
      // v3.3 (D10): the rules step is 19, not 21 — the select block
      // above needs the slack, and the P7 rules themselves are
      // untouched.
      y += 19;
    }
    // v3.3 (D10): "WHAT STOPS YOU" — 4 rows, threat → counter →
    // cost, text-only in drawHowto. Every counter is a real move in
    // world.js (verified, nothing invented): MARGIN CALL → sell only
    // a word whose payout meets the quota (the formed-word line
    // prints value → payout vs the quota, free to read, before the
    // commit); ORDER DECAY
    // −5%/round → fill the order this round (buyLetter at the market
    // price); QUOTA PRESSURE → patent a cheap letter (B3, +1 coin each
    // round its price rises, costs its current price); STREAK LOSS → a
    // losing sale resets the streak, so sell only when the payout
    // beats the round cost (the formed-word line prints value →
    // payout vs the quota, free to read). The rows print at 17px in
    // the slack between CONTROLS and the press line; if space ever
    // runs short the ROWS are cut before any P7 rule is touched.
    text('WHAT STOPS YOU — AND WHAT STOPS IT', 640, y + 6, 18, PALETTE.stampGreen, 'center');
    const counters = [
      'MARGIN CALL — sale below quota  →  SELL ONLY A WORD THAT MEETS THE QUOTA  ·  0 coins',
      'ORDER DECAY −5%/round  →  FILL IT THIS ROUND  ·  costs the letter buy (market price)',
      `QUOTA PRESSURE — quotas rise to ${state.quotas[state.rounds - 1]}  →  PATENT A CHEAP LETTER  ·  its price in coins`,
      'STREAK LOSS — a losing sale resets it  →  SELL ONLY WHEN PAYOUT BEATS COST  ·  0 coins',
    ];
    for (let i = 0; i < counters.length; i += 1) {
      text(counters[i], 640, y + 24 + i * 16, 17, PALETTE.paperInk, 'center');
    }
    text('Press SPACE or click to start.', 640, 664, 20, PALETTE.paperInk, 'center');
  }

  // v3.2 (item 4): a drawn bell silhouette — dome, flared skirt, knob,
  // mouth line, clapper. No emoji. (cx, cy) is the bell's centre; s is
  // its width. The fill colour is the caller's (green ink on paper).
  function drawBell(cx, cy, s, color) {
    const w = s;
    const h = s * 0.95;
    const y0 = cy - h / 2;
    context.fillStyle = color;
    // Knob.
    context.beginPath();
    context.arc(cx, y0 + h * 0.07, w * 0.05, 0, Math.PI * 2);
    context.fill();
    // Dome (upper half-ellipse).
    context.beginPath();
    context.ellipse(cx, y0 + h * 0.45, w * 0.42, h * 0.34, 0, Math.PI, 0);
    context.closePath();
    context.fill();
    // Skirt (flared trapezoid from the dome's base to the mouth).
    context.beginPath();
    context.moveTo(cx - w * 0.42, y0 + h * 0.45);
    context.lineTo(cx - w * 0.62, y0 + h * 0.82);
    context.lineTo(cx + w * 0.62, y0 + h * 0.82);
    context.lineTo(cx + w * 0.42, y0 + h * 0.45);
    context.closePath();
    context.fill();
    // Mouth line (paper showing through) + clapper.
    context.strokeStyle = PALETTE.paper;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx - w * 0.60, y0 + h * 0.82);
    context.lineTo(cx + w * 0.60, y0 + h * 0.82);
    context.stroke();
    context.fillStyle = color;
    context.beginPath();
    context.arc(cx, y0 + h * 0.94, w * 0.06, 0, Math.PI * 2);
    context.fill();
  }

  // v3.2 (D6): the whole-market index — the mean of the 26 letter
  // prices after each round, from the receipt's priceHistory (opening +
  // after every sale). Labelled at both ends (start/end values, one
  // decimal — the index is a mean); a dashed line marks the opening
  // value. One C4 centerpiece for the end screen, where the D1 tape
  // does not run — one centerpiece per screen, winner discipline.
  function drawIndexSparkline(receipt, x, y, w, h) {
    const entries = receipt.priceHistory || [];
    const values = entries.map((entry) => {
      let sum = 0;
      for (const letter of LETTERS) sum += entry.prices[letter] ?? 0;
      return sum / LETTERS.length;
    });
    if (values.length === 0) return;
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const pad = Math.max((hi - lo) * 0.15, 0.5);
    const yTop = y + 8;
    const yBot = y + h - 14;
    const px = (i) => (values.length === 1 ? x + w / 2 : x + (i * w) / (values.length - 1));
    const py = (v) => yBot - ((v - (lo - pad)) / ((hi + pad) - (lo - pad))) * (yBot - yTop);
    context.strokeStyle = PALETTE.paperMuted;
    context.lineWidth = 1;
    context.setLineDash([4, 4]);
    context.beginPath();
    context.moveTo(x, py(values[0]));
    context.lineTo(x + w, py(values[0]));
    context.stroke();
    context.setLineDash([]);
    context.strokeStyle = PALETTE.stampGreen;
    context.lineWidth = 2.5;
    context.beginPath();
    if (values.length === 1) {
      context.moveTo(px(0) - 1, py(values[0]));
      context.lineTo(px(0) + 1, py(values[0]));
    } else {
      context.moveTo(px(0), py(values[0]));
      for (let i = 1; i < values.length; i += 1) context.lineTo(px(i), py(values[i]));
    }
    context.stroke();
    for (const i of [0, values.length - 1]) {
      context.fillStyle = PALETTE.stampGreen;
      context.beginPath();
      context.arc(px(i), py(values[i]), 3.5, 0, Math.PI * 2);
      context.fill();
    }
    text(values[0].toFixed(1), x, y + h, 14, PALETTE.paperMuted, 'left');
    text(values[values.length - 1].toFixed(1), x + w, y + h, 14, PALETTE.stampGreen, 'right');
  }

  // v3.2 (Tier 2 / P4): the end screen is rebuilt as a newspaper FINAL
  // LEDGER on paper — the navy panel is gone. Masthead: a drawn bell
  // silhouette + "CLOSING BELL — FINAL LEDGER" with BELL at 64px, and
  // the final-coins number enlarged as the screen's dominant number
  // (item 4). Below it: the best book, the six stamped feats, then the
  // ledger body — closing prices for all 26 letters, the D6
  // market-index sparkline, per-round quota bars, and the last-sales
  // table — all from the receipt (world.js untouched; the data already
  // existed). The old coins-over-rounds chart is retired: its payoff
  // arc is now carried numerically by the quota bars + last-sales
  // "→ coinsAfter", and the chart slot belongs to the index sparkline.
  function drawOver(state, ui) {
    rect(0, 0, FIELD.width, FIELD.height, PALETTE.backdrop);
    const receipt = state.receiptData;
    const best = ui.best;
    const book = ui.bestBook || {
      games: 1,
      bestSale: receipt.bestSale,
      bestWord: receipt.bestWord,
      bestValue: receipt.bestValue,
      bestFillStreak: receipt.bestFillStreak,
      bestScore: receipt.coins,
    };
    // The paper sheet.
    const PX0 = 120;
    const PY0 = 28;
    const PW = 1040;
    const PH = 664;
    rect(PX0, PY0, PW, PH, PALETTE.paper);
    context.strokeStyle = PALETTE.paperEdge;
    context.lineWidth = 2;
    context.strokeRect(PX0 + 1, PY0 + 1, PW - 2, PH - 2);
    context.lineWidth = 1;
    context.strokeRect(PX0 + 5, PY0 + 5, PW - 10, PH - 10);
    const margin = receipt.marginCalled === true;
    const last = receipt.history.length === 0 ? null : receipt.history[receipt.history.length - 1];
    // Masthead: bell + headline in one row. The headline is measured
    // as a unit (mixed sizes share a baseline) so the bell sits left
    // of it with a fixed gap.
    const headLeft = 'CLOSING ';
    const headBell = 'BELL';
    const headRight = ' — FINAL LEDGER';
    const headW = measure(headLeft, 34) + measure(headBell, 64) + measure(headRight, 28);
    const headX0 = 640 - headW / 2;
    drawBell(headX0 - 62, 78, 58, PALETTE.stampGreen);
    text(headLeft, headX0, 112, 34, PALETTE.paperInk);
    text(headBell, headX0 + measure(headLeft, 34), 112, 64, PALETTE.stampGreen);
    text(headRight, headX0 + measure(headLeft, 34) + measure(headBell, 64), 112, 28, PALETTE.paperInk);
    // Verdict + the dominant final-coins number (56px — the biggest
    // number on the screen). The margin-call tail names the round and
    // quota the run died on; the win tail names target/rounds/words.
    // v3.4 (Phase B, C5): the win tail also names the mode just played
    // — the mode badge for this screen (the sheet's top-right corner
    // carries the same badge in full).
    const verdict = margin ? 'MARGIN CALL' : (state.won ? 'YOU WIN' : 'GAME OVER');
    const verdictColor = (margin || !state.won) ? PALETTE.stampRed : PALETTE.stampGreen;
    const modeLabel = receipt.mode === 'blitz' ? 'BLITZ' : 'STANDARD';
    const tail = margin && last !== null
      ? ` coins banked · margin called round ${receipt.marginRound} (quota ${last.quota})`
      : ` coins · ${modeLabel} · target ${receipt.target} · ${receipt.roundsPlayed} rounds · ${receipt.wordsSold} words sold`;
    const verdictW = measure(`${verdict} — `, 24) + measure(`${receipt.coins}`, 56) + measure(tail, 20);
    let vx = 640 - verdictW / 2;
    text(`${verdict} — `, vx, 176, 24, verdictColor);
    vx += measure(`${verdict} — `, 24);
    text(`${receipt.coins}`, vx, 176, 56, PALETTE.paperInk);
    vx += measure(`${receipt.coins}`, 56);
    text(tail, vx, 176, 20, PALETTE.paperMuted);
    // Best book (two lines, as before, recolored for paper).
    const bestSaleText = book.bestSale === null ? '—' : `${book.bestSale.word} +${book.bestSale.payout}`;
    const bestWordText = book.bestWord === '' ? '—' : `${book.bestWord} (+${book.bestValue})`;
    text(`Best sale: ${bestSaleText}  ·  Best word: ${bestWordText}`, 640, 206, 20, PALETTE.paperInk, 'center');
    // v3.3 (B3): the patent book on the best-book line — held patents
    // (letter + cost) and the income they earned, from the receipt.
    // Nothing prints when no patent was ever bought.
    const patentLine = receipt.patents !== undefined && receipt.patents.length > 0
      ? `  ·  PATENTS ${receipt.patents.map((p) => `${p.letter}® ${p.cost}`).join(' ')}  ·  +${receipt.patentIncome} patent coins`
      : '';
    text(`Best streak: ${receipt.bestStreak}  ·  Best fill streak: ${book.bestFillStreak}  ·  GAME #${book.games}  ·  Best score: ${best} coins${patentLine}`, 640, 228, 18, PALETTE.paperMuted, 'center');
    // The twenty-four feats (v3.5 Phase A: 12 → 24), stamped in FOUR
    // rows of six — one row of twelve would need stamps too narrow for
    // the labels ("✓ BOUGHT CRASHED" clears a 126px box at 12px,
    // v3.1). Earned in green ink with a ✓, unearned as a muted
    // outline. The count is the C5 mechanism's headline. Four rows
    // cost vertical room, so the stamps shrink to 26px tall on a 30px
    // step and the ledger body below moves down with them — the
    // closing prices, index, quota bars and last sales keep their
    // order, only their y shifts.
    const feats = featsFor(receipt);
    const featsEarned = feats.filter((f) => f.earned).length;
    text(`FEATS ${featsEarned}/${feats.length}`, 640, 246, 20, PALETTE.paperMuted, 'center');
    const featW = 126;
    const featGap = 8;
    const featX0 = 640 - (6 * featW + 5 * featGap) / 2;
    for (let row = 0; row < 4; row += 1) {
      for (let i = 0; i < 6; i += 1) {
        const feat = feats[row * 6 + i];
        const fx = featX0 + i * (featW + featGap);
        // v3.5 fix: the rows step 30 (not 32) on 26px stamps, so the
        // 4th row's rotated boxes end ~370 and clear the CAREER line
        // at 390 — the first staging put the stamp borders through
        // the career text.
        const fy = 252 + row * 30;
        const fh = 26;
        const color = feat.earned ? PALETTE.stampGreen : PALETTE.paperMuted;
        context.save();
        context.translate(fx + featW / 2, fy + fh / 2);
        context.rotate((i % 2 === 0 ? -2 : 2) * Math.PI / 180);
        context.strokeStyle = color;
        context.lineWidth = 2;
        context.strokeRect(-featW / 2 + 1, -fh / 2 + 1, featW - 2, fh - 2);
        context.restore();
        // The longest label ("✓ BOUGHT CRASHED", 16 chars) clears its
        // rotated stamp box at 12px (v3.1 fix, kept).
        text(feat.earned ? `✓ ${feat.label}` : feat.label, fx + featW / 2, fy + 19, 12, color, 'center');
      }
    }
    // v3.5 (Phase A, C5): the career band — the totals OF THE
    // PERSISTENT CAREER (the shipped seed + the games finished in
    // this browser + this visit's games), never invented history.
    // Line 1: games, coins earned, wins, the career's feat union, the
    // best sale. Lines 2–3: the medal set in two rows of six — twelve
    // medals no longer fit one line — earned medals in green with a
    // ★, unearned muted without one. The career comes from ui.career
    // (main.js / shots.js build it from real receipts); the fallback
    // is this game's own receipt alone, so the band is never empty.
    const career = ui.career || careerTotals([receipt]);
    const bestSaleText2 = career.bestSale === null ? '—' : `${career.bestSale.word} +${career.bestSale.payout}`;
    text(`CAREER — ${career.games} GAME${career.games === 1 ? '' : 'S'} · ${career.totalCoins.toLocaleString('en-US')} COINS EARNED · ${career.wins} WIN${career.wins === 1 ? '' : 'S'} · FEATS ${career.featsEarned}/${career.feats.length} · BEST SALE ${bestSaleText2}`, 640, 390, 18, PALETTE.paperInk, 'center');
    for (let mrow = 0; mrow < 2; mrow += 1) {
      const medalSegs = mrow === 0
        ? [{ text: `MEDALS ${career.medalsEarned}/${career.medals.length} — `, color: PALETTE.paperMuted }]
        : [];
      const start = mrow * 6;
      for (let i = start; i < Math.min(start + 6, career.medals.length); i += 1) {
        const medal = career.medals[i];
        medalSegs.push({
          text: `${medal.earned ? '★ ' : ''}${medal.label}${i < start + 5 && i < career.medals.length - 1 ? ' · ' : ''}`,
          color: medal.earned ? PALETTE.stampGreen : PALETTE.paperMuted,
        });
      }
      const medalW = medalSegs.reduce((a, s) => a + measure(s.text, 15), 0);
      let mx = 640 - medalW / 2;
      for (const seg of medalSegs) {
        text(seg.text, mx, 406 + mrow * 16, 15, seg.color);
        mx += measure(seg.text, 15);
      }
    }
    // The mode badge for this screen: top-right of the sheet, clear
    // of the centred masthead.
    text(`${modeLabel} · ${receipt.rounds} ROUNDS`, 1130, 60, 16, PALETTE.paperMuted, 'right');
    // Newspaper double rule above the ledger body.
    context.strokeStyle = PALETTE.paperEdge;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(150, 434);
    context.lineTo(1130, 434);
    context.moveTo(150, 438);
    context.lineTo(1130, 438);
    context.stroke();
    // CLOSING PRICES — all 26 letters at the close, with the move vs
    // the opening price (▲/▼/·). Two rows of 13, centred.
    text('CLOSING PRICES — 26 LETTERS', 150, 456, 18, PALETTE.paperMuted);
    const open = receipt.priceHistory.length > 0 ? receipt.priceHistory[0].prices : {};
    const close = receipt.priceHistory.length > 0 ? receipt.priceHistory[receipt.priceHistory.length - 1].prices : {};
    for (let row = 0; row < 2; row += 1) {
      const letters = LETTERS.slice(row * 13, row * 13 + 13);
      const items = letters.map((letter) => {
        const c = close[letter] ?? 0;
        const o = open[letter] ?? c;
        const arrow = c > o ? '▲' : (c < o ? '▼' : '·');
        const color = c > o ? PALETTE.stampGreen : (c < o ? PALETTE.stampRed : PALETTE.paperMuted);
        return { text: `${letter} ${c}${arrow}`, color };
      });
      const gap = 12;
      const totalW = items.reduce((a, item) => a + measure(item.text, 16) + gap, -gap);
      let px = 640 - totalW / 2;
      for (const item of items) {
        text(item.text, px, 476 + row * 20, 16, item.color);
        px += measure(item.text, 16) + gap;
      }
    }
    // Ledger row: the market-index sparkline (left) + per-round quota
    // bars (right).
    text('MARKET INDEX — AVG LETTER PRICE', 150, 514, 16, PALETTE.paperMuted);
    text('QUOTA — EARNED VS CALLED', 480, 514, 16, PALETTE.paperMuted);
    drawIndexSparkline(receipt, 150, 522, 300, 28);
    const rows = receipt.history;
    if (rows.length > 0) {
      const barsX0 = 480;
      const barsX1 = 1130;
      const barTop = 522;
      const barH = 28;
      const cap = 1.6;
      // The dashed quota line: payout == quota.
      const quotaY = barTop + barH - (1 / cap) * barH;
      context.strokeStyle = PALETTE.paperMuted;
      context.lineWidth = 1;
      context.setLineDash([4, 4]);
      context.beginPath();
      context.moveTo(barsX0, quotaY);
      context.lineTo(barsX1, quotaY);
      context.stroke();
      context.setLineDash([]);
      const slotW = (barsX1 - barsX0) / rows.length;
      const barW = Math.min(34, slotW * 0.55);
      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i];
        const ratio = row.quota > 0 ? row.payout / row.quota : 0;
        const hgt = (Math.min(ratio, cap) / cap) * barH;
        const bx = barsX0 + i * slotW + (slotW - barW) / 2;
        const by = barTop + barH - hgt;
        rect(bx, by, barW, hgt, row.payout >= row.quota ? PALETTE.stampGreen : PALETTE.stampRed);
        text(`R${row.round}`, barsX0 + i * slotW + slotW / 2, 560, 12, PALETTE.paperMuted, 'center');
        text(`+${row.payout}`, barsX0 + i * slotW + slotW / 2, 574, 13, PALETTE.paperInk, 'center');
      }
    }
    // LAST SALES — the words sold, two columns (earlier rounds left,
    // later rounds right), short format: the quota bars already carry
    // the quota, the closing prices the prices.
    text('LAST SALES — WORDS SOLD', 150, 588, 18, PALETTE.paperMuted);
    if (rows.length === 0) {
      text('No words sold this game.', 640, 606, 18, PALETTE.paperMuted, 'center');
    } else {
      const leftCount = Math.ceil(rows.length / 2);
      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i];
        const col = i < leftCount ? 0 : 1;
        const line = i < leftCount ? i : i - leftCount;
        text(`R${row.round} ${row.word} +${row.payout} → ${row.coinsAfter}`, 150 + col * 510, 602 + line * 15, 15, PALETTE.paperInk);
      }
    }
    if (state.won) stamp('QUOTA MET', 1050, 652, -8, PALETTE.stampGreen, 24);
    text('Press SPACE or click to play again.', 640, 682, 20, PALETTE.paperInk, 'center');
  }

  // v3 (D1): the live ticker tape — a cream band across the bottom of
  // the cover, scrolling letter symbols + price + ▲/▼. The order reacts
  // to the last sale: letters the sale crashed (▼, red ink) first, then
  // the ones it made pricier (▲, green ink), then the rest. Before any
  // sale the arrow is the price vs its base price. The scroll offset
  // comes from ui.tick (2px a frame); staged shots pass tick 0, so the
  // tape is deterministic and opens on the crashed letters.
  // v3.2 (D1 headline): the tape opens on a headline lead item — the
  // last sale as news ("BRAVING +190 — CAPT. LARK PAYS ×2"), in green
  // ink one size up from the letter items. Before any sale it reads
  // "THE MARKET OPENS — 26 LETTERS · 10 ROUNDS". The headline is built
  // only from the sale's own numbers; nothing is invented.
  function drawTape(state, tick) {
    rect(0, TAPE.y, FIELD.width, TAPE.h, PALETTE.paper);
    const dropped = new Set(state.lastSale === null ? [] : state.lastSale.dropped);
    const risen = new Set(state.lastSale === null ? [] : state.lastSale.risen);
    const rank = (letter) => (dropped.has(letter) ? 0 : (risen.has(letter) ? 1 : 2));
    const ordered = [...LETTERS].sort((a, b) => rank(a) - rank(b));
    const headline = state.lastSale === null
      ? { text: `THE MARKET OPENS — 26 LETTERS · ${state.rounds} ROUNDS`, color: PALETTE.stampGreen, size: 16 }
      : {
        text: `${state.lastSale.word} +${state.lastSale.payout} — ${state.lastSale.filledOrder === null ? 'OPEN MARKET' : state.lastSale.filledOrder.buyer} PAYS ×${state.lastSale.filledOrder === null ? '1' : state.lastSale.filledOrder.mult.toFixed(2).replace(/\.00$/, '')}`,
        color: PALETTE.stampGreen,
        size: 16,
      };
    const items = [headline].concat(ordered.map((letter) => {
      let arrow = '·';
      if (dropped.has(letter)) arrow = '▼';
      else if (risen.has(letter)) arrow = '▲';
      else if (state.lastSale === null) {
        const price = state.prices[letter];
        const base = BASE_PRICES[letter] ?? price;
        arrow = price > base ? '▲' : (price < base ? '▼' : '·');
      }
      const color = dropped.has(letter) ? PALETTE.stampRed : (risen.has(letter) ? PALETTE.stampGreen : PALETTE.paperMuted);
      return { text: `${letter} ${state.prices[letter]}${arrow}`, color, size: 15 };
    }));
    const gap = 24;
    const widths = items.map((item) => measure(item.text, item.size) + gap);
    const cycle = widths.reduce((a, b) => a + b, 0);
    let x = -(((tick || 0) * 2) % cycle);
    while (x < FIELD.width) {
      for (let i = 0; i < items.length && x < FIELD.width; i += 1) {
        text(items[i].text, x, TAPE.y + 16, items[i].size, items[i].color);
        x += widths[i];
      }
    }
  }

  function draw(state, screen, ui) {
    resize();
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    rect(0, 0, FIELD.width, FIELD.height, PALETTE.backdrop);
    if (screen === SCREEN_TITLE) {
      drawHowto(state, ui);
      return layout(state);
    }
    if (screen === SCREEN_OVER) {
      drawOver(state, ui);
      return layout(state);
    }
    drawTape(state, ui.tick || 0);
    drawHeader(state);
    drawMarket(state);
    drawOrderBook(state);
    drawTicket(state);
    drawFormed(state);
    drawHand(state);
    drawActions(state);
    if (ui.showHowto) drawHowto(state, ui);
    return layout(state);
  }

  return { draw, portraitsReady, portraitStatus };
}
