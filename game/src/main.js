// WORDMARKET — boot and the one loop. The game is turn-based (no physics
// loop): the world changes only on a command, and the renderer repaints
// what is there every frame. The game moves between three screens: the
// how-to-play title, play, and the end receipt.
//
// ?seed=N fixes the market and the hands. ?shot=cover|howto|choice|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_BOOK_KEY, BEST_KEY, MODES, PATENT_MAX, RUN_SEED } from './config.js';
import { createRandom } from './random.js';
import { appendStoredReceipt, careerFromReceipts, readStoredReceipts, seedReceipts } from './career.js';
import { createWorld, EVENT_OVER, patentCandidateFor } from './world.js';
import { ACTION_CLEAR, ACTION_HOWTO, ACTION_MODE, ACTION_PASS, ACTION_PATENT, ACTION_SELL, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
// v3.4 (Phase B, C5): ?mode=blitz starts the live game in Blitz mode
// (default standard); an unknown value falls back to standard.
const modeParam = params.get('mode');
const initialMode = MODES[modeParam] !== undefined ? modeParam : 'standard';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let world = createWorld(createRandom(seed), initialMode);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

// v3 (P8): the best book across games — games played, best sale (by
// payout), best word (by value), best fill streak, best score.
function readBestBook() {
  const fallback = { games: 0, bestSale: null, bestWord: '', bestValue: 0, bestFillStreak: 0, bestScore: 0 };
  try {
    const raw = window.localStorage.getItem(BEST_BOOK_KEY);
    if (raw === null) return fallback;
    const book = JSON.parse(raw);
    if (typeof book !== 'object' || book === null) return fallback;
    return {
      games: typeof book.games === 'number' ? book.games : 0,
      bestSale: book.bestSale !== null && typeof book.bestSale === 'object' ? book.bestSale : null,
      bestWord: typeof book.bestWord === 'string' ? book.bestWord : '',
      bestValue: typeof book.bestValue === 'number' ? book.bestValue : 0,
      bestFillStreak: typeof book.bestFillStreak === 'number' ? book.bestFillStreak : 0,
      bestScore: typeof book.bestScore === 'number' ? book.bestScore : 0,
    };
  } catch {
    return fallback;
  }
}

function saveBestBook(book) {
  try {
    window.localStorage.setItem(BEST_BOOK_KEY, JSON.stringify(book));
  } catch {
    // Storage can be off: the best book then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world, seed);
  // Staged shots are deterministic: the tape does not scroll (tick 0).
  const ui = { showHowto: false, best: scene.best, bestBook: scene.bestBook || null, career: scene.career || null, tick: 0 };
  // The staged career (seed only) is exposed for the play-test to
  // assert — the how-to shot's select screen and the end shot's band
  // must total the seed career, never localStorage.
  window.__shotCareer = scene.career || null;
  // v3.3 (Tier 3 portraits): wait for every portrait to settle (loaded
  // or failed) BEFORE the first paint — a shot must never race image
  // load against the screenshot, or re-stages would differ. The
  // settled status is exposed for the play-test to assert.
  renderer.portraitsReady.then(() => {
    window.__shotPortraits = renderer.portraitStatus();
    let painted = 0;
    function paint() {
      renderer.draw(world.state, scene.screen, ui);
      painted += 1;
      if (painted < 2) requestAnimationFrame(paint);
      else window.__shotReady = true;
    }
    requestAnimationFrame(paint);
  });
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let bestBook = readBestBook();
  let showHowto = false;
  let started = false;
  let layout = null;
  let tick = 0;
  // v3.5 (Phase A, C5): the mode the live game plays in (M on the
  // title screen switches it; a switch rebuilds the world in the new
  // mode from the same seed, so the switch never mid-game) and the
  // persistent career: the shipped seed (8 real autopilot games) +
  // the receipts stored in this browser + this visit's session.
  // Nothing is invented: every game in the career was actually
  // played, and the seed is the only career a staged shot ever shows.
  let mode = initialMode;
  const seedGames = seedReceipts();
  let storedReceipts = readStoredReceipts();
  const session = [];
  let career = careerFromReceipts(seedGames, storedReceipts, session);

  // A handle for the headless play-test (and the parent's verify): the live
  // state and the current screen, read-only from outside. showHowto
  // rides along so the play-test can see whether an overlay is open.
  window.__wordmarket = {
    get state() { return world.state; },
    get screen() { return screen; },
    get showHowto() { return showHowto; },
    get portraits() { return renderer.portraitStatus(); },
    get mode() { return world.state.mode; },
    get career() { return career; },
  };

  // Screen readers (and anyone watching the page's text) hear the screen
  // changes and each sale.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    // The world arrives freshly reset from createWorld: the first start
    // keeps it, so the live game is the same run the probe and the
    // screenshots play (one seed, one run). Only a replay resets — a
    // second reset on the first start would consume the RNG again and
    // the live game would be a different, uncalibrated run.
    if (started) world.reset();
    started = true;
    showHowto = false;
    screen = SCREEN_PLAY;
    announce(`Playing. Buy letters, form a word, sell it. Reach ${world.state.target} coins in ${world.state.rounds} rounds — and earn the quota every round.`);
  }

  function endGame() {
    world.state.receiptData = world.receipt();
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    // v3 (P8): fold this game into the best book and keep it for the
    // end screen (and the next visit).
    const receipt = world.state.receiptData;
    // v3.5 (Phase A, C5): this game joins the session AND the stored
    // live layer, and the career panel totals the persistent career —
    // seed + stored + session, deduplicated, so a game counts once
    // however it arrives. The best book is the career's too (game #N,
    // bests are the career maxima).
    session.push(receipt);
    storedReceipts = appendStoredReceipt(receipt);
    career = careerFromReceipts(seedGames, storedReceipts, session);
    const book = readBestBook();
    book.games = career.games;
    book.bestSale = career.bestSale;
    book.bestWord = career.bestWord;
    book.bestValue = career.bestValue;
    book.bestFillStreak = career.bestFillStreak;
    book.bestScore = career.bestScore;
    saveBestBook(book);
    bestBook = book;
    announce(world.state.won
      ? `You win. ${world.state.coins} coins.`
      : (world.state.marginCalled
        ? `Margin call in round ${world.state.marginRound}. ${world.state.coins} coins banked.`
        : `Game over. ${world.state.coins} coins, short of ${world.state.target}.`));
  }

  function afterAction(result) {
    if (result !== undefined && result.ok === false && result.reason !== undefined) {
      world.state.feedback = result.reason;
    }
    if (world.state.soldThisRound) {
      const done = world.endRound();
      if (done.events === EVENT_OVER) endGame();
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE) {
      // v3.4 (Phase B, C5): M switches mode on the title screen only —
      // the world is rebuilt in the new mode from the same seed, so the
      // how-to's mode line, WIN line and counter quota all follow. A
      // mid-game switch is never offered (the mode is the game).
      if (actions & ACTION_MODE) {
        mode = mode === 'blitz' ? 'standard' : 'blitz';
        world = createWorld(createRandom(seed), mode);
        started = false;
        announce(`${mode === 'blitz' ? 'Blitz' : 'Standard'} mode — ${world.state.rounds} rounds, target ${world.state.target} coins. Press Space to start.`);
      }
      if (actions & ACTION_SELL) startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_SELL) startGame();
      return;
    }
    if (actions & ACTION_HOWTO) {
      showHowto = !showHowto;
    } else if (actions & ACTION_CLEAR) {
      if (world.state.formed.length > 0) world.removeLetter(world.state.formed.length - 1);
    } else if (actions & ACTION_PATENT) {
      // v3.3 (B3): T patents the candidate letter (cheapest unpatented
      // letter of the last sold word, at its current price). A failed
      // patent reports why in the feedback line.
      const candidate = patentCandidateFor(world.state);
      if (candidate !== null) {
        const result = world.patentLetter(candidate.letter);
        if (!result.ok && result.reason !== undefined) world.state.feedback = result.reason;
      } else if (world.state.patents.length >= PATENT_MAX) {
        world.state.feedback = `Max ${PATENT_MAX} patents held.`;
      } else {
        world.state.feedback = 'Patent after selling a word — sell first, then patent before buying.';
      }
    } else if (actions & ACTION_SELL) {
      const result = world.sellWord();
      if (result.ok) announce(world.state.feedback);
      afterAction(result);
    } else if (actions & ACTION_PASS) {
      const result = world.pass();
      if (result.ok) announce(world.state.feedback);
      afterAction(result);
    }
  }

  function pointIn(rect, x, y) {
    return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
  }

  function handleClicks() {
    if (layout === null) return;
    for (const click of input.takeClicks()) {
      // Clicks arrive in CSS pixels; the 1280x720 field is scaled to fit
      // the window and centred, so map them back into logical pixels.
      // (Mapped before the screen check: the title screen's mode cards
      // need the logical position.)
      const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
      const offsetX = (window.innerWidth - 1280 * scale) / 2;
      const offsetY = (window.innerHeight - 720 * scale) / 2;
      const x = (click.x - offsetX) / scale;
      const y = (click.y - offsetY) / scale;
      if (screen === SCREEN_TITLE) {
        // v3.5 (Phase A): the select screen's mode cards are clickable
        // — a click on the other mode's card switches to it and stays
        // on the title screen; a click on the current mode's card (or
        // anywhere else on the screen) starts the game in that mode.
        const cards = layout.selectCards || {};
        let cardHit = null;
        for (const modeId of ['standard', 'blitz']) {
          const card = cards[modeId];
          if (card !== undefined && pointIn(card, x, y)) cardHit = modeId;
        }
        if (cardHit !== null && cardHit !== mode) {
          mode = cardHit;
          world = createWorld(createRandom(seed), mode);
          started = false;
          announce(`${mode === 'blitz' ? 'Blitz' : 'Standard'} mode — ${world.state.rounds} rounds, target ${world.state.target} coins. Press Space to start.`);
        } else {
          startGame();
        }
        continue;
      }
      if (screen === SCREEN_OVER) {
        startGame();
        continue;
      }
      if (showHowto) {
        // A click anywhere closes an overlay; it does not act on the board.
        showHowto = false;
        continue;
      }
      let handled = false;
      for (const cell of layout.market) {
        if (pointIn(cell, x, y)) {
          afterAction(world.buyLetter(cell.letter));
          handled = true;
          break;
        }
      }
      if (handled) continue;
      for (const tile of layout.hand) {
        if (pointIn(tile, x, y)) {
          world.addLetter(tile.index);
          handled = true;
          break;
        }
      }
      if (handled) continue;
      for (const tile of layout.formed) {
        if (pointIn(tile, x, y)) {
          world.removeLetter(tile.index);
          handled = true;
          break;
        }
      }
      if (handled) continue;
      const buttons = layout.buttons;
      if (pointIn(buttons.patent, x, y)) {
        // v3.3 (B3): the PATENT button patents the candidate letter.
        // It does NOT go through afterAction: patenting happens after
        // a sale (or in the round after it), and must never trigger a
        // round advance.
        const candidate = patentCandidateFor(world.state);
        if (candidate !== null) {
          const result = world.patentLetter(candidate.letter);
          if (!result.ok && result.reason !== undefined) world.state.feedback = result.reason;
        }
      } else if (pointIn(buttons.sell, x, y)) {
        const result = world.sellWord();
        if (result.ok) announce(world.state.feedback);
        afterAction(result);
      } else if (pointIn(buttons.pass, x, y)) {
        const result = world.pass();
        if (result.ok) announce(world.state.feedback);
        afterAction(result);
      } else if (pointIn(buttons.howto, x, y)) {
        showHowto = true;
      }
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    tick += 1;
    handleActions();
    handleClicks();
    const ui = { showHowto, best, bestBook, career, tick };
    layout = renderer.draw(world.state, screen, ui);
  }

  announce('WORDMARKET. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
