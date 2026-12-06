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
import { bestBuyFor, bestWordFor, greedyPick } from '../game/src/world.js';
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
// cell 88x72, gap 6, origin 20,96 — v3, shorter to leave room for the
// sale-ticket panel).
function marketCentre(letter) {
  const i = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(letter);
  const col = i % 13;
  const row = Math.floor(i / 13);
  return { x: 20 + col * 94 + 44, y: 96 + row * 78 + 36 };
}

// Hand tile centre for an index (tiles 64x64, gap 10, centred, row y 536 — v3).
function handCentre(index, handLength) {
  const handW = handLength * 64 + (handLength - 1) * 10;
  return { x: (1280 - handW) / 2 + index * 74 + 32, y: 536 + 32 };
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

    // v3.5 (Phase A): the title screen IS the select screen — it shows
    // the persistent career. Clear any stored receipts first (a previous
    // run in this profile would otherwise add real played games on top
    // of the seed), reload, and assert the seed career: 8 games, 5,930
    // coins, 3 wins, 22/24 feats, 9/12 medals, split standard 5/4,702/2
    // and blitz 3/1,228/1.
    await cdp.eval('window.localStorage.clear()');
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?seed=${SEED}` });
    await sleep(1500);
    const titleCareer = await cdp.eval('window.__wordmarket.career');
    check('title shows the seed career (8 games, 5930 coins, 22/24 feats, 9/12 medals)',
      titleCareer !== null && titleCareer !== undefined && titleCareer.games === 8
      && titleCareer.totalCoins === 5930 && titleCareer.wins === 3
      && titleCareer.featsEarned === 22 && titleCareer.medalsEarned === 9,
      titleCareer === null || titleCareer === undefined ? 'no career' : `${titleCareer.games} games, ${titleCareer.totalCoins} coins, ${titleCareer.wins} wins, feats ${titleCareer.featsEarned}/24, medals ${titleCareer.medalsEarned}/12`);
    check('title career splits per mode (standard 5/4702/2, blitz 3/1228/1)',
      titleCareer !== null && titleCareer !== undefined
      && titleCareer.byMode.standard.games === 5 && titleCareer.byMode.standard.coins === 4702 && titleCareer.byMode.standard.wins === 2 && titleCareer.byMode.standard.best === 1247
      && titleCareer.byMode.blitz.games === 3 && titleCareer.byMode.blitz.coins === 1228 && titleCareer.byMode.blitz.wins === 1 && titleCareer.byMode.blitz.best === 474,
      titleCareer === null || titleCareer === undefined ? 'no career' : `standard ${JSON.stringify(titleCareer.byMode.standard)}, blitz ${JSON.stringify(titleCareer.byMode.blitz)}`);

    // v3.5 (Phase A): the mode cards are clickable — BLITZ card centre
    // (880,215) switches to Blitz and stays on the title screen;
    // STANDARD card centre (400,215) switches back.
    await cdp.click(880, 215);
    await sleep(300);
    check('clicking the BLITZ card switches mode', (await cdp.eval('window.__wordmarket.mode')) === 'blitz'
      && (await cdp.eval('window.__wordmarket.screen')) === 'title');
    await cdp.click(400, 215);
    await sleep(300);
    check('clicking the STANDARD card switches back', (await cdp.eval('window.__wordmarket.mode')) === 'standard'
      && (await cdp.eval('window.__wordmarket.screen')) === 'title');

    await cdp.tapKey('Space', ' ');
    await sleep(300);
    check('Space starts the game', (await cdp.eval('window.__wordmarket.screen')) === 'play');

    // v3.3 (Tier 3 portraits): all 8 load from the local server (poll
    // — the load is fast locally, but the check must not race it).
    let portraitsLoaded = 0;
    for (let i = 0; i < 25; i += 1) {
      portraitsLoaded = await cdp.eval('window.__wordmarket.portraits.loaded');
      if (portraitsLoaded === 8) break;
      await sleep(200);
    }
    check('all 8 buyer portraits loaded', portraitsLoaded === 8, `${portraitsLoaded}/8`);

    const hand0 = await cdp.eval('window.__wordmarket.state.hand.slice()');
    const coins0 = await cdp.eval('window.__wordmarket.state.coins');
    const prices0 = await cdp.eval('window.__wordmarket.state.prices');
    check('opening hand spells a word', bestWordFor(hand0, prices0, WORDS) !== null, `hand ${hand0.join('')}`);
    const orders0 = await cdp.eval('window.__wordmarket.state.orders');
    check('Order Book opens with 3 live orders at ×2.00',
      orders0.length === 3 && orders0.every((o) => o.mult === 2.0),
      orders0.map((o) => `${o.buyer} ${o.kind} ×${o.mult}`).join(' | '));
    const pick0 = greedyPick(hand0, prices0, orders0, 0, 0, 1);
    check('round-1 quota is the calibrated value', pick0 !== null && pick0.meetsQuota === (pick0.payout >= QUOTAS[0]),
      `greedy pick ${pick0 === null ? '(none)' : `${pick0.word} +${pick0.payout}`}, quota flag vs config QUOTAS[0] = ${QUOTAS[0]}`);

    // Buy the greedy strategy's letter with a real mouse click: the
    // letter that unlocks the best net payout. (Buying the cheapest
    // letter instead can leave a sale below the round-1 quota — that is
    // the margin call, and the play-test plays to win.)
    const buy = bestBuyFor(hand0, prices0, orders0, 0, 0, coins0);
    check('greedy strategy names a buy that unlocks a better sale', buy !== null,
      buy === null ? 'none' : `${buy.letter} unlocks ${buy.word} (net ${buy.net})`);
    const buyLetter = buy === null ? 'A' : buy.letter;
    const centre = marketCentre(buyLetter);
    await cdp.click(centre.x, centre.y);
    await sleep(300);
    const coins1 = await cdp.eval('window.__wordmarket.state.coins');
    const hand1 = await cdp.eval('window.__wordmarket.state.hand.slice()');
    check('click buys the recommended letter', coins1 === coins0 - prices0[buyLetter] && hand1.length === hand0.length + 1,
      `${buyLetter} for ${prices0[buyLetter]}: coins ${coins0} -> ${coins1}, hand ${hand0.length} -> ${hand1.length}`);

    // --- v3.6: NO Advisor — the C and R keys open nothing, and no
    // reveal state exists. The player decides alone: the greedy pick
    // below is the reference strategy, computed in the test, never
    // shown to the player.
    await cdp.tapKey('KeyC', 'c');
    await sleep(300);
    check('C opens no Advisor (no overlay, still playing)',
      await cdp.eval('window.__wordmarket.compare') === undefined
      && await cdp.eval('window.__wordmarket.showHowto') === false
      && await cdp.eval('window.__wordmarket.screen') === 'play');
    check('no reveal state exists', await cdp.eval('window.__wordmarket.state.tagsRevealed') === undefined);
    const coinsBeforeKey = await cdp.eval('window.__wordmarket.state.coins');
    await cdp.tapKey('KeyR', 'r');
    await sleep(300);
    const coinsAfterKey = await cdp.eval('window.__wordmarket.state.coins');
    check('R costs nothing and reveals nothing', coinsAfterKey === coinsBeforeKey
      && await cdp.eval('window.__wordmarket.state.tagsRevealed') === undefined,
      `coins ${coinsBeforeKey} -> ${coinsAfterKey}`);

    // Form the greedy pick (the highest payout the hand can spell —
    // selling the best base-value word could miss the quota and
    // margin-call in round 1), by clicking its letters.
    const stateAfterBuy = await cdp.eval('({ hand: window.__wordmarket.state.hand.slice(), prices: window.__wordmarket.state.prices, orders: window.__wordmarket.state.orders, streak: window.__wordmarket.state.streak, roundCost: window.__wordmarket.state.roundCost, round: window.__wordmarket.state.round })');
    const best = greedyPick(stateAfterBuy.hand, stateAfterBuy.prices, stateAfterBuy.orders, stateAfterBuy.streak, stateAfterBuy.roundCost, stateAfterBuy.round);
    check('greedy strategy names a top pick', best !== null, best === null ? 'none' : `${best.word} +${best.payout} (quota ${QUOTAS[0]})`);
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
        `coins ${coins2} -> ${coins3}, round ${round}, history ${history}, payout ${payout} (quota ${QUOTAS[0]}), marginCalled=${marginCalled}`);
      const dropped = await cdp.eval('window.__wordmarket.state.lastSale.dropped.length');
      const risen = await cdp.eval('window.__wordmarket.state.lastSale.risen.length');
      check('the sale moved the market', dropped >= 1 && risen >= 1, `dropped ${dropped}, risen ${risen}`);
      const filled = await cdp.eval('window.__wordmarket.state.lastSale.filledOrder');
      check('the sale filled an order at ×2', filled !== null && filled.mult === 2.0,
        filled === null ? 'no order filled' : `${filled.buyer} ${filled.kind} ×${filled.mult}`);
      const ticket = await cdp.eval('window.__wordmarket.state.lastSale');
      check('the sale printed ticket data (P1)', ticket !== null
        && Array.isArray(ticket.priceMoves) && ticket.priceMoves.length >= 1
        && typeof ticket.bestPct === 'number' && ticket.bestPct >= 1 && ticket.bestPct <= 100
        && typeof ticket.profit === 'number',
        ticket === null ? 'no lastSale' : `${ticket.word} +${ticket.payout}, best ${ticket.bestPct}%, profit ${ticket.profit}, ${ticket.priceMoves.length} price moves`);

      // --- v3.3 (B3): patent via the T key, in the round after the
      // sale. The window is open (last sale round 1, round 2, no buy
      // yet): T patents the cheapest unpatented letter of HEAVIER —
      // H at 1 coin (H 3→1 after the sale).
      const coinsBeforePatent = await cdp.eval('window.__wordmarket.state.coins');
      await cdp.tapKey('KeyT', 't');
      await sleep(300);
      const patentsAfterT = await cdp.eval('window.__wordmarket.state.patents');
      const coinsAfterPatent = await cdp.eval('window.__wordmarket.state.coins');
      check('T patents the cheapest letter of the sold word for 1 coin',
        patentsAfterT.length === 1 && patentsAfterT[0].letter === 'H' && patentsAfterT[0].cost === 1
        && coinsAfterPatent === coinsBeforePatent - 1,
        `patents ${JSON.stringify(patentsAfterT)}, coins ${coinsBeforePatent} -> ${coinsAfterPatent}`);

      // --- v3.3 (B3): patent via a mouse click on the PATENT button
      // (centre 1041,628). The next cheapest unpatented letter of
      // HEAVIER is E at 1 coin.
      const coinsBeforeBtn = await cdp.eval('window.__wordmarket.state.coins');
      await cdp.click(1041, 628);
      await sleep(300);
      const patentsAfterBtn = await cdp.eval('window.__wordmarket.state.patents');
      const coinsAfterBtn = await cdp.eval('window.__wordmarket.state.coins');
      check('clicking PATENT patents the next cheapest letter',
        patentsAfterBtn.length === 2 && patentsAfterBtn[1].letter === 'E' && patentsAfterBtn[1].cost === 1
        && coinsAfterBtn === coinsBeforeBtn - 1,
        `patents ${JSON.stringify(patentsAfterBtn)}, coins ${coinsBeforeBtn} -> ${coinsAfterBtn}`);
    }

    // --- v3.6: still no Advisor in round 2. C opens nothing, and
    // clicking where the COMPARE button used to sit (480,628 — empty
    // bar between PASS and HOW TO PLAY) opens nothing either.
    await cdp.tapKey('KeyC', 'c');
    await sleep(300);
    check('round 2: C still opens nothing', await cdp.eval('window.__wordmarket.compare') === undefined
      && await cdp.eval('window.__wordmarket.showHowto') === false
      && await cdp.eval('window.__wordmarket.screen') === 'play');
    const coinsBeforeClick = await cdp.eval('window.__wordmarket.state.coins');
    await cdp.click(480, 628);
    await sleep(300);
    const coinsAfterClick = await cdp.eval('window.__wordmarket.state.coins');
    check('clicking the old COMPARE spot opens nothing and costs nothing',
      await cdp.eval('window.__wordmarket.screen') === 'play'
      && await cdp.eval('window.__wordmarket.showHowto') === false
      && coinsAfterClick === coinsBeforeClick,
      `coins ${coinsBeforeClick} -> ${coinsAfterClick}`);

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
      const shotPortraits = await cdp.eval('window.__shotPortraits');
      check(`shot ${shot.name} portraits settled 8/8 before paint`,
        shotPortraits !== null && shotPortraits !== undefined && shotPortraits.total === 8
        && shotPortraits.loaded === 8 && shotPortraits.failed.length === 0,
        shotPortraits === null || shotPortraits === undefined ? 'no __shotPortraits' : `loaded ${shotPortraits.loaded}/8, failed ${shotPortraits.failed.join(',') || 'none'}`);
      // v3.5 (Phase A): the staged career is the seed only — the how-to
      // shot's select screen shows the seed career (8 games, 5,930
      // coins), the end shot's band shows seed + session (10 games,
      // 7,777 coins, 23/24 feats, 9/12 medals). Neither reads
      // localStorage, so a fresh kit run renders the same screens.
      if (shot.name === 'howto' || shot.name === 'end') {
        const shotCareer = await cdp.eval('window.__shotCareer');
        const want = shot.name === 'howto'
          ? { games: 8, totalCoins: 5930, wins: 3, featsEarned: 22, medalsEarned: 9 }
          : { games: 10, totalCoins: 7777, wins: 5, featsEarned: 23, medalsEarned: 9 };
        check(`shot ${shot.name} career is the ${shot.name === 'howto' ? 'seed' : 'seed + session'} career`,
          shotCareer !== null && shotCareer !== undefined && shotCareer.games === want.games
          && shotCareer.totalCoins === want.totalCoins && shotCareer.wins === want.wins
          && shotCareer.featsEarned === want.featsEarned && shotCareer.medalsEarned === want.medalsEarned,
          shotCareer === null || shotCareer === undefined ? 'no __shotCareer' : `${shotCareer.games} games, ${shotCareer.totalCoins} coins, ${shotCareer.wins} wins, feats ${shotCareer.featsEarned}/24, medals ${shotCareer.medalsEarned}/12`);
      }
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
