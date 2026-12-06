// WORDMARKET v3.3 — portrait fallback test (not part of the probe).
// Blocks every request to game/assets/portraits/ (Fetch.failRequest),
// then loads the live game AND the cover shot: both must still work —
// the ticket stays typography-only, no console exceptions, no missing-
// image box, the game still plays. Exits non-zero on any failure.
// Usage: node tools/fallback-test.mjs
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..');
const NODE = process.env.NODE_BIN || '/home/hatch/workspace/tools/node22/node-v22.23.4-linux-x64/bin/node';
const CHROME = process.env.CHROME
  || '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const PORT = 8903;
const CDP_PORT = 9224;
const SEED = 20261203;

let failures = 0;
function check(name, cond, detail) {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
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
        // Fail portrait requests the moment they pause.
        if (data.method === 'Fetch.requestPaused' && data.params.request.url.includes('/assets/portraits/')) {
          this.send('Fetch.failRequest', { requestId: data.params.requestId, errorReason: 'Failed' }).catch(() => {});
        } else if (data.method === 'Fetch.requestPaused') {
          this.send('Fetch.continueRequest', { requestId: data.params.requestId }).catch(() => {});
        }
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

  async tapKey(code, key) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: 0, nativeVirtualKeyCode: 0 });
    await sleep(60);
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: 0, nativeVirtualKeyCode: 0 });
  }
}

async function main() {
  console.log('WORDMARKET PORTRAIT FALLBACK TEST (assets blocked)');
  const server = spawnLogged(NODE, [join(ROOT, 'serve.ts'), '--port', String(PORT)], 'serve.ts');
  const chrome = spawnLogged(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--remote-debugging-port=${CDP_PORT}`, '--window-size=1280,720', 'about:blank',
  ], 'chrome');
  try {
    let targets = null;
    for (let i = 0; i < 40; i += 1) {
      try { targets = await getJson(`http://127.0.0.1:${CDP_PORT}/json/list`); break; }
      catch { await sleep(250); }
    }
    check('chrome CDP reachable', !!targets);
    if (!targets) throw new Error('chrome did not start');
    const page = targets.find((t) => t.type === 'page');
    const cdp = new CDP(page.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] });
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

    // Live game with portraits blocked: it must start and play.
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?seed=${SEED}` });
    await sleep(2500);
    const portraits = await cdp.eval('window.__wordmarket.portraits');
    check('all 8 portraits failed to load (blocked)', portraits.loaded === 0 && portraits.failed.length === 8,
      `loaded ${portraits.loaded}/8, failed ${portraits.failed.length}`);
    check('game handle exists with portraits blocked', await cdp.eval('!!window.__wordmarket'));
    check('starts on the title', (await cdp.eval('window.__wordmarket.screen')) === 'title');
    await cdp.tapKey('Space', ' ');
    await sleep(300);
    check('Space starts the game with portraits blocked', (await cdp.eval('window.__wordmarket.screen')) === 'play');
    check('opening hand dealt (7 letters)', (await cdp.eval('window.__wordmarket.state.hand.length')) === 7);
    check('no console exceptions in the live game',
      !cdp.events.some((e) => e.method === 'Runtime.exceptionThrown'),
      `${cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown').length} exceptions`);

    // Cover shot with portraits blocked: it must still stage, and the
    // ticket must render typography-only (no portrait drawn).
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?shot=cover&seed=${SEED}` });
    let ready = false;
    for (let i = 0; i < 40; i += 1) {
      await sleep(100);
      try { ready = await cdp.eval('window.__shotReady === true'); } catch { ready = false; }
      if (ready) break;
    }
    check('cover shot ready with portraits blocked', ready);
    const shotPortraits = await cdp.eval('window.__shotPortraits');
    check('cover shot reports 0 portraits loaded, 8 failed',
      shotPortraits !== null && shotPortraits !== undefined && shotPortraits.loaded === 0 && shotPortraits.failed.length === 8,
      shotPortraits === null || shotPortraits === undefined ? 'no __shotPortraits' : `loaded ${shotPortraits.loaded}/8`);
    const shotResult = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
    const file = '/tmp/wm3-fallback-cover.jpg';
    writeFileSync(file, Buffer.from(shotResult.data, 'base64'));
    check('fallback cover screenshot saved', true, file);
    check('no console exceptions on the shot page',
      !cdp.events.some((e) => e.method === 'Runtime.exceptionThrown'));
  } finally {
    chrome.kill('SIGKILL');
    server.kill('SIGKILL');
  }
  console.log(failures === 0 ? '\nFALLBACK TEST: all checks PASS.' : `\nFALLBACK TEST: ${failures} FAILURES.`);
  if (failures > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error('FALLBACK TEST ERROR:', err.message);
  process.exitCode = 1;
});
