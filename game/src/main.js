// WORDMARKET — boot and the one loop. The game is turn-based (no physics
// loop): the world changes only on a command, and the renderer repaints
// what is there every frame. The game moves between three screens: the
// how-to-play title, play, and the end receipt.
//
// ?seed=N fixes the market and the hands. ?shot=cover|howto|choice|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, RUN_SEED } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER } from './world.js';
import { ACTION_CLEAR, ACTION_COMPARE, ACTION_HOWTO, ACTION_PASS, ACTION_SELL, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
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

function runShot(name) {
  const scene = stageShot(name, world);
  const ui = { compare: scene.compare, showHowto: false, best: scene.best };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let compare = false;
  let showHowto = false;
  let started = false;
  let layout = null;

  // A handle for the headless play-test (and the parent's verify): the live
  // state and the current screen, read-only from outside.
  window.__wordmarket = {
    get state() { return world.state; },
    get screen() { return screen; },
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
    compare = false;
    showHowto = false;
    screen = SCREEN_PLAY;
    announce('Playing. Buy letters, form a word, sell it. Reach 400 coins in 10 rounds — and earn the quota every round.');
  }

  function endGame() {
    world.state.receiptData = world.receipt();
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    announce(world.state.won
      ? `You win. ${world.state.coins} coins.`
      : (world.state.marginCalled
        ? `Margin call in round ${world.state.marginRound}. ${world.state.coins} coins banked.`
        : `Game over. ${world.state.coins} coins, short of 400.`));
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
      if (actions & ACTION_SELL) startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_SELL) startGame();
      return;
    }
    if (actions & ACTION_HOWTO) {
      showHowto = !showHowto;
      compare = false;
    } else if (actions & ACTION_COMPARE) {
      compare = !compare;
      showHowto = false;
    } else if (actions & ACTION_CLEAR) {
      if (world.state.formed.length > 0) world.removeLetter(world.state.formed.length - 1);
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
      if (screen === SCREEN_TITLE) {
        startGame();
        continue;
      }
      if (screen === SCREEN_OVER) {
        startGame();
        continue;
      }
      if (compare || showHowto) {
        // A click anywhere closes an overlay; it does not act on the board.
        compare = false;
        showHowto = false;
        continue;
      }
      // Clicks arrive in CSS pixels; the 1280x720 field is scaled to fit
      // the window and centred, so map them back into logical pixels.
      const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
      const offsetX = (window.innerWidth - 1280 * scale) / 2;
      const offsetY = (window.innerHeight - 720 * scale) / 2;
      const x = (click.x - offsetX) / scale;
      const y = (click.y - offsetY) / scale;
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
      if (pointIn(buttons.sell, x, y)) {
        const result = world.sellWord();
        if (result.ok) announce(world.state.feedback);
        afterAction(result);
      } else if (pointIn(buttons.pass, x, y)) {
        const result = world.pass();
        if (result.ok) announce(world.state.feedback);
        afterAction(result);
      } else if (pointIn(buttons.compare, x, y)) {
        compare = true;
      } else if (pointIn(buttons.howto, x, y)) {
        showHowto = true;
      }
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    handleClicks();
    const ui = { compare, showHowto, best };
    layout = renderer.draw(world.state, screen, ui);
  }

  announce('WORDMARKET. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
