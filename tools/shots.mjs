// WORDMARKET — headless play-test + screenshot capture (CDP, real input).
// Serves game/ locally, drives headless Chromium through the DevTools
// protocol: real keyboard/mouse events, real state reads, real screenshots.
// Usage: node tools/shots.mjs   (needs CHROME env or the default path)
// Exits non-zero on any failure. The four shots use seed 20261203 (the run
// seed in the number ledger) so they come from one consistent run.
import { spawn } from 'node:child_process';
import { writeFileSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORDS } from '../game/data/words.js';
import { advisorPicks, bestBuyFor, bestWordFor } from '../game/src/world.js';
import { QUOTAS } from '../game/src/config.js';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..');
const NODE = process.env.NODE_BIN || '/home/hatch/workspace/tools/node22/node-v22.23.4-linux-x64/bin/node';
const CHROME = process.env.CHROME
  || '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const PORT = 8902;
const CDP_PORT = 9223;
const SEED = 20261203;
const SHOTS = [
  { name: 'cover', file: '1-cover.jpg', query: `?shot=cover&seed=${SEED}` },
  { name: 'howto', file: '2-howto.jpg', query: `?shot=howto&seed=${SEED}` },
  { name: 'choice', file: '3-choice.jpg', query: `?shot=choice&seed=${SEED}` },
  { name: 'end', file: '4-end.jpg', query: `?shot=end&seed=${SEED}` },
];

const results = [];
let failures = 0;
function check(name, cond, detail) {
  results.push(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!cond) failures += 1;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function spawnLogged(cmd, args, name) {
  const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  child.on('error', (err) => console.log(`${name} failed to start: ${err.message}`));
  return child;
}

async function getJson(url) {
  const res = await fetch(url);
  return res.json();
}

// Minimal CDP client over Node's built-in WebSocket.
class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id && this.pending.has(data.id)) {
        const { resolve, reject } = this.pending.get(data.id);
        this.pending.delete(data.id);
        if (data.error) reject(new Error(data.error.message));
        else resolve(data.result);
      } else if (data.method) {
        this.events.push(data);
      }
    };
  }

  async send(method, params) {
    await this.ready;
    const id = this.nextId += 1;
    const p = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
    this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    return p;
  }

  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`eval threw: ${JSON.stringify(r.exceptionDetails)}`);
    return r.result.value;
  }

  async key(code, key, type) {
    await this.send('Input.dispatchKeyEvent', {
      type, code, key, windowsVirtualKeyCode: 0, nativeVirtualKeyCode: 0,
    });
  }

  async tapKey(code, key) {
    await this.key(code, key, 'keyDown');
    await sleep(60);
    await this.key(code, key, 'keyUp');
  }

  async click(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await sleep(50);
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
}

// Market cell centre for a letter (the renderer's grid: 13 columns, 2 rows,
// cell 88x76, gap 8, origin 20,96 — v2, shorter to leave room for the
// Order Book strip).
function marketCentre(letter) {
  const i = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(letter);
  const col = i % 13;
  const row = Math.floor(i / 13);
  return { x: 20 + col * 96 + 44, y: 96 + row * 84 + 38 };
}

// Hand tile centre for an index (tiles 64x64, gap 10, centred, row y 488).
function handCentre(index, handLength) {
  const handW = handLength * 64 + (handLength - 1) * 10;
  return { x: (1280 - handW) / 2 + index * 74 + 32, y: 488 + 32 };
}

async function main() {
  console.log('WORDMARKET PLAY-TEST + SCREENSHOTS');
  mkdirSync(join(ROOT, 'screenshots'), { recursive: true });

  const server = spawnLogged(NODE, [join(ROOT, 'serve.ts'), '--port', String(PORT)], 'serve.ts');
  const chrome = spawnLogged(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--remote-debugging-port=${CDP_PORT}`, '--window-size=1280,720', 'about:blank',
  ], 'chrome');
  try {
    let targets = null;
    for (let i = 0; i < 40; i += 1) {
      try {
        targets = await getJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
        break;
      } catch { await sleep(250); }
    }
    check('chrome CDP reachable', !!targets, targets ? `${targets.length} targets` : 'no response');
    if (!targets) throw new Error('chrome did not start');
    const page = targets.find((t) => t.type === 'page');
    check('page target found', !!page);
    const cdp = new CDP(page.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 720, deviceScaleFactor: 1, mobile: false,
    });

    // --- Play-test: real input on the live game (seeded, so it repeats). ---
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?seed=${SEED}` });
    await sleep(2500);
    check('game handle exists', await cdp.eval('!!window.__wordmarket'));
    check('starts on the title', (await cdp.eval('window.__wordmarket.screen')) === 'title');
    check('no console exceptions so far',
      !cdp.events.some((e) => e.method === 'Runtime.exceptionThrown'),
      `${cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown').length} exceptions`);

    await cdp.tapKey('Space', ' ');
    await sleep(300);
    check('Space starts the game', (await cdp.eval('window.__wordmarket.screen')) === 'play');

    const hand0 = await cdp.eval('window.__wordmarket.state.hand.slice()');
    const coins0 = await cdp.eval('window.__wordmarket.state.coins');
    const prices0 = await cdp.eval('window.__wordmarket.state.prices');
    check('opening hand spells a word', bestWordFor(hand0, prices0, WORDS) !== null, `hand ${hand0.join('')}`);
    const orders0 = await cdp.eval('window.__wordmarket.state.orders');
    check('Order Book opens with 3 live orders at ×2.00',
      orders0.length === 3 && orders0.every((o) => o.mult === 2.0),
      orders0.map((o) => `${o.buyer} ${o.kind} ×${o.mult}`).join(' | '));
    const advice0 = advisorPicks(hand0, prices0, orders0, 0, 0, 1);
    check('round-1 quota is the calibrated value', advice0.quota === QUOTAS[0], `game quota ${advice0.quota}, config QUOTAS[0] = ${QUOTAS[0]}`);

    // Buy the Advisor's recommended letter with a real mouse click:
    // the letter that unlocks the best net payout. (Buying the cheapest
    // letter instead can leave a sale below the round-1 quota — that is
    // the margin call, and the play-test plays to win.)
    const buy = bestBuyFor(hand0, prices0, orders0, 0, 0, coins0);
    check('Advisor names a buy that unlocks a better sale', buy !== null,
      buy === null ? 'none' : `${buy.letter} unlocks ${buy.word} (net ${buy.net})`);
    const buyLetter = buy === null ? 'A' : buy.letter;
    const centre = marketCentre(buyLetter);
    await cdp.click(centre.x, centre.y);
    await sleep(300);
    const coins1 = await cdp.eval('window.__wordmarket.state.coins');
    const hand1 = await cdp.eval('window.__wordmarket.state.hand.slice()');
    check('click buys the recommended letter', coins1 === coins0 - prices0[buyLetter] && hand1.length === hand0.length + 1,
      `${buyLetter} for ${prices0[buyLetter]}: coins ${coins0} -> ${coins1}, hand ${hand0.length} -> ${hand1.length}`);

    // Form the Advisor's survival pick (the highest payout the hand can
    // spell — selling the best base-value word could miss the quota and
    // margin-call in round 1), by clicking its letters.
    const stateAfterBuy = await cdp.eval('({ hand: window.__wordmarket.state.hand.slice(), prices: window.__wordmarket.state.prices, orders: window.__wordmarket.state.orders, streak: window.__wordmarket.state.streak, roundCost: window.__wordmarket.state.roundCost, round: window.__wordmarket.state.round })');
    const advice = advisorPicks(stateAfterBuy.hand, stateAfterBuy.prices, stateAfterBuy.orders, stateAfterBuy.streak, stateAfterBuy.roundCost, stateAfterBuy.round);
    const best = advice.survival;
    check('Advisor names a survival pick', best !== null, best === null ? 'none' : `${best.word} +${best.payout} (quota ${advice.quota})`);
    if (best !== null) {
      let hand = hand1.slice();
      for (const letter of best.word) {
        const idx = hand.indexOf(letter);
        const at = handCentre(idx, hand.length);
        await cdp.click(at.x, at.y);
        await sleep(120);
        hand.splice(idx, 1);
      }
      const formed = await cdp.eval('window.__wordmarket.state.formed.join("")');
      check('clicks spell the word', formed === best.word, `formed "${formed}", want "${best.word}"`);
      const coins2 = await cdp.eval('window.__wordmarket.state.coins');
      await cdp.tapKey('Enter', 'Enter');
      await sleep(300);
      const coins3 = await cdp.eval('window.__wordmarket.state.coins');
      const round = await cdp.eval('window.__wordmarket.state.round');
      const history = await cdp.eval('window.__wordmarket.state.history.length');
      const marginCalled = await cdp.eval('window.__wordmarket.state.marginCalled');
      const payout = await cdp.eval('window.__wordmarket.state.lastSale.payout');
      check('Enter sells the word', coins3 > coins2 && round === 2 && history === 1 && !marginCalled,
        `coins ${coins2} -> ${coins3}, round ${round}, history ${history}, payout ${payout} (quota ${advice.quota}), marginCalled=${marginCalled}`);
      const dropped = await cdp.eval('window.__wordmarket.state.lastSale.dropped.length');
      const risen = await cdp.eval('window.__wordmarket.state.lastSale.risen.length');
      check('the sale moved the market', dropped >= 1 && risen >= 1, `dropped ${dropped}, risen ${risen}`);
      const filled = await cdp.eval('window.__wordmarket.state.lastSale.filledOrder');
      check('the sale filled an order at ×2', filled !== null && filled.mult === 2.0,
        filled === null ? 'no order filled' : `${filled.buyer} ${filled.kind} ×${filled.mult}`);
    }

    check('no console exceptions during play',
      !cdp.events.some((e) => e.method === 'Runtime.exceptionThrown'));

    // --- Screenshots: one per shot, real render, seeded. ---
    for (const shot of SHOTS) {
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/${shot.query}` });
      let ready = false;
      for (let i = 0; i < 40; i += 1) {
        await sleep(100);
        try {
          ready = await cdp.eval('window.__shotReady === true');
        } catch { ready = false; }
        if (ready) break;
      }
      check(`shot ${shot.name} ready`, ready);
      const shotResult = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      const file = join(ROOT, 'screenshots', shot.file);
      writeFileSync(file, Buffer.from(shotResult.data, 'base64'));
      const size = statSync(file).size;
      check(`shot ${shot.name} saved (${shot.file})`, size > 10000, `${size} bytes`);
      check(`shot ${shot.name} under 256 KiB`, size <= 262144, `${size} bytes`);
    }
    check('no console exceptions on shot pages',
      !cdp.events.some((e) => e.method === 'Runtime.exceptionThrown'));
  } finally {
    chrome.kill('SIGKILL');
    server.kill('SIGKILL');
  }

  console.log(`\n${results.join('\n')}`);
  console.log(`\nWORDMARKET PLAY-TEST  ${results.filter((r) => r.startsWith('PASS')).length}/${results.length} passed`);
  if (failures > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error('PLAY-TEST ERROR:', err.message);
  process.exitCode = 1;
});
