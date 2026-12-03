// WORDMARKET — keyboard and pointer input. One-shot presses (sell, pass,
// compare, how-to-play) are queued as bit flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice.
// Clicks on letters and buttons are delivered as named commands with a
// position, so the game can hit-test them against what it drew.
export const ACTION_SELL = 1;
export const ACTION_PASS = 2;
export const ACTION_COMPARE = 4;
export const ACTION_HOWTO = 8;
export const ACTION_CLEAR = 32;

const SELL = new Set(['Enter', 'Space']);
const PASS = new Set(['KeyP']);
const COMPARE = new Set(['KeyC']);
const HOWTO = new Set(['KeyH']);
const CLEAR = new Set(['Backspace']);

export function createInput(target) {
  let actions = 0;
  const clicks = [];

  window.addEventListener('keydown', (event) => {
    if (SELL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SELL;
    } else if (PASS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PASS;
    } else if (COMPARE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_COMPARE;
    } else if (HOWTO.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HOWTO;
    } else if (CLEAR.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CLEAR;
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
