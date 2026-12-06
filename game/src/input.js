// WORDMARKET — keyboard and pointer input. One-shot presses (sell, pass,
// how-to-play) are queued as bit flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice.
// Clicks on letters and buttons are delivered as named commands with a
// position, so the game can hit-test them against what it drew.
// v3.6: no Advisor — no COMPARE action, no REVEAL action (the C and
// R keys are unbound; the player decides alone).
export const ACTION_SELL = 1;
export const ACTION_PASS = 2;
export const ACTION_HOWTO = 8;
export const ACTION_CLEAR = 32;
// v3.3 (B3): patent the candidate letter (KeyT).
export const ACTION_PATENT = 64;
// v3.4 (Phase B, C5): switch mode Standard/Blitz (KeyM, title screen).
export const ACTION_MODE = 128;

const SELL = new Set(['Enter', 'Space']);
const PASS = new Set(['KeyP']);
const HOWTO = new Set(['KeyH']);
const CLEAR = new Set(['Backspace']);
const PATENT = new Set(['KeyT']);
const MODE = new Set(['KeyM']);

export function createInput(target) {
  let actions = 0;
  const clicks = [];

  window.addEventListener('keydown', (event) => {
    if (SELL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SELL;
    } else if (PASS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PASS;
    } else if (HOWTO.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HOWTO;
    } else if (CLEAR.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CLEAR;
    } else if (PATENT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PATENT;
    } else if (MODE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MODE;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    actions = 0;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    clicks.push({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The clicks since the last call, in canvas CSS pixels. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
