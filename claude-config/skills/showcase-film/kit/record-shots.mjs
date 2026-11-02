// Records the film's shots into frames/<id>/NNNN.jpg (30 fps), from whatever material there is:
//   - a live HTML prototype (shot.params): frame-exact at 3×, on a page-side clock, with scripted taps and drags;
//   - a screen recording (shot.video, optional shot.from in s): cut, cropped to the device (shot.crop) and resampled;
//   - an image (shot.image): one frame, or held for shot.dur.
// Usage: node record-shots.mjs [shotId ...]      (needs Node 22+, Chrome, ffmpeg)
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CFG = (await import(pathToFileURL(resolve(process.env.FILM_CONFIG || join(HERE, 'film.config.mjs'))).href)).default;
const FPS = 30, DPR = 3;
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const DW = CFG.device.w * DPR, DH = CFG.device.h * DPR; // every shot ends up this size

// Installed before any page script: a clock the recorder drives. In real mode it passes through; once __clock.manual()
// is called, performance.now, Date.now, timers and rAF only move when the recorder steps it, so physics, springs,
// WebGL and CSS animations all advance exactly together. (CDP virtual time doesn't: CSS ignores it and intros stall.)
const CLOCK = `(() => {
  const pn = performance.now.bind(performance), dn = Date.now, rafN = requestAnimationFrame.bind(window), caf = cancelAnimationFrame.bind(window);
  const stN = setTimeout.bind(window), ctN = clearTimeout.bind(window), siN = setInterval.bind(window), ciN = clearInterval.bind(window);
  let manual = false, now = 0; const d0 = dn() - pn();
  const v = () => manual ? now : pn();
  performance.now = v; Date.now = () => Math.round(d0 + v());
  let qid = 1e6; let raq = []; const timers = new Map();
  window.requestAnimationFrame = cb => { if (!manual) return rafN(() => cb(v())); const id = ++qid; raq.push([id, cb]); return id; };
  window.cancelAnimationFrame = id => { raq = raq.filter(r => r[0] !== id); caf(id); };
  window.setTimeout = (f, ms = 0, ...a) => { if (!manual) return stN(f, ms, ...a); const id = ++qid; timers.set(id, { at: now + (ms || 0), f, a }); return id; };
  window.clearTimeout = id => { timers.delete(id); ctN(id); };
  window.setInterval = (f, ms = 0, ...a) => { if (!manual) return siN(f, ms, ...a); const id = ++qid; timers.set(id, { at: now + ms, f, a, every: Math.max(1, ms) }); return id; };
  window.clearInterval = id => { timers.delete(id); ciN(id); };
  const t0 = new WeakMap();
  const syncCSS = () => { for (const an of document.getAnimations()) { if (!t0.has(an)) t0.set(an, now - (an.currentTime || 0)); if (an.playState !== 'paused') an.pause(); an.currentTime = Math.max(0, now - t0.get(an)); } };
  window.__clock = {
    manual() { now = pn(); manual = true; syncCSS(); },
    restartCSS() { for (const an of document.getAnimations()) { t0.set(an, now); an.pause(); an.currentTime = 0; } },
    step(ms) { const end = now + ms;
      for (;;) { const due = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0]; if (!due) break;
        const [id, t] = due; now = Math.max(now, t.at); if (t.every) t.at += t.every; else timers.delete(id); try { typeof t.f === 'function' ? t.f(...t.a) : eval(t.f); } catch (e) { console.error(e); } }
      now = end; const q = raq; raq = []; for (const [, cb] of q) { try { cb(now); } catch (e) { console.error(e); } }
      syncCSS(); }
  };
})()`;

// Injected once the page has loaded: hides what's around the device (and the device's own shadow: the film draws none),
// plus a synthetic finger for taps and drags. __touch is where the finger is, in device px; the film draws it.
const SETUP = `(() => {
  const st = document.createElement('style');
  st.textContent = ${JSON.stringify((CFG.hide || []).join(',') + '{display:none!important}' + `${CFG.device.selector}{box-shadow:none!important} html,body{background:${CFG.stage || '#f2f2f2'}!important}`)};
  document.head.append(st);
  const dev = () => document.querySelector(${JSON.stringify(CFG.device.selector)}).getBoundingClientRect();
  window.__touch = { on: false, x: 0, y: 0,
    at(sel) { const r = document.querySelector(sel).getBoundingClientRect(), d = dev(); Object.assign(this, { on: true, x: r.left + r.width / 2 - d.left, y: r.top + r.height / 2 - d.top }); } };
  window.__drag = { el: null,
    down(sel, x, y, rel) { const el = document.querySelector(sel), r = el.getBoundingClientRect(), d = dev();
      this.el = el; this.base = rel === 'device' ? [d.left, d.top] : [r.left + r.width / 2, r.top + r.height / 2]; this.fire('pointerdown', x, y); },
    move(x, y) { this.fire('pointermove', x, y); }, up() { this.fire('pointerup', this.lx, this.ly); this.el = null; },
    fire(type, x, y) { this.lx = x; this.ly = y; const d = dev(); Object.assign(__touch, { on: type !== 'pointerup', x: this.base[0] + x - d.left, y: this.base[1] + y - d.top });
      this.el.dispatchEvent(new PointerEvent(type, { clientX: this.base[0] + x, clientY: this.base[1] + y, pointerId: 7, bubbles: true, isPrimary: true, button: 0, pointerType: 'touch' })); } };
})()`;

// acts → timed JS calls. A tap: the finger lands 0.25 s before the click and lifts 0.15 s after. A drag eases in and out.
function expand(acts = []) {
  const out = [];
  for (const a of acts) {
    if (a.tap) out.push({ at: a.at - 0.25, js: `__touch.at(${JSON.stringify(a.tap)})` }, { at: a.at, js: `document.querySelector(${JSON.stringify(a.tap)}).click()` }, { at: a.at + 0.15, js: `__touch.on = false` });
    else if (a.drag) {
      const n = Math.round((a.dur || 0.5) * FPS), [fx, fy] = a.from, [tx, ty] = a.to;
      out.push({ at: a.at, js: `__drag.down(${JSON.stringify(a.drag)}, ${fx}, ${fy}, ${JSON.stringify(a.relative || '')})` });
      for (let i = 1; i <= n; i++) { const k = i / n, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        out.push({ at: a.at + i / FPS, js: `__drag.move(${(fx + (tx - fx) * e).toFixed(1)}, ${(fy + (ty - fy) * e).toFixed(1)})` }); }
      out.push({ at: a.at + (n + 1) / FPS, js: `__drag.up()` });
    } else if (a.js) out.push({ at: a.at, js: a.js });
  }
  return out.sort((p, q) => p.at - q.at);
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function browser(port) { // one fresh headless Chrome per shot: each page loads on the normal clock first
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${join(HERE, 'frames', '.chrome-' + port)}`, '--hide-scrollbars', `--window-size=${CFG.viewport.w},${CFG.viewport.h}`, 'about:blank'], { stdio: 'ignore' });
  let ws; for (let i = 0; i < 80; i++) { try { const j = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = j.find(t => t.type === 'page'); if (p) { ws = p.webSocketDebuggerUrl; break; } } catch {} await sleep(200); }
  if (!ws) throw new Error('Chrome did not start (set CHROME=/path/to/chrome)');
  const sock = new WebSocket(ws); await new Promise(r => sock.onopen = r);
  let id = 0; const pending = new Map();
  sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 80) + ' → ' + JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: CFG.viewport.w, height: CFG.viewport.h, deviceScaleFactor: DPR, mobile: false });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
  return { send, ev, close: () => { sock.close(); chrome.kill(); } };
}

async function fromPrototype(shot, dir, port) {
  const { send, ev, close } = await browser(port);
  await send('Page.navigate', { url: CFG.prototype + (shot.params || '') });
  await sleep(shot.wait ?? 3000);
  await ev(SETUP); await ev(`document.fonts.ready.then(() => true)`);
  const r = await ev(`(() => { const b = document.querySelector(${JSON.stringify(CFG.device.selector)}).getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })()`);
  await ev(`__clock.manual()`);
  await ev(shot.start ?? `__clock.restartCSS()`);
  const acts = expand(shot.acts), n = Math.max(1, Math.round(shot.dur * FPS)), touch = [];
  for (let f = 0; f < n; f++) {
    const t = f / FPS;
    while (acts.length && acts[0].at <= t + 1e-6) await ev(acts.shift().js);
    touch.push(await ev(`__touch.on ? [Math.round(__touch.x), Math.round(__touch.y)] : 0`));
    const img = await send('Page.captureScreenshot', { format: 'jpeg', quality: 93, clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
    writeFileSync(join(dir, String(f).padStart(4, '0') + '.jpg'), Buffer.from(img.result.data, 'base64'));
    await ev(`__clock.step(${1000 / FPS / 2}); __clock.step(${1000 / FPS / 2})`);
  }
  if (touch.some(Boolean)) writeFileSync(join(dir, 'touch.json'), JSON.stringify(touch));
  close(); await sleep(400);
  return n;
}

function fromFile(shot, dir) { // a screen recording or an image; crop: [x, y, w, h] in source px around the device
  const src = resolve(HERE, shot.video || shot.image), n = Math.max(1, Math.round(shot.dur * FPS));
  const vf = [shot.crop ? `crop=${shot.crop.join(':')}` : null, `scale=${DW}:${DH}:force_original_aspect_ratio=decrease:flags=lanczos`, `pad=${DW}:${DH}:(ow-iw)/2:(oh-ih)/2:color=${(CFG.stage || '#f2f2f2').replace('#', '0x')}`];
  if (shot.video) execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(shot.from || 0), '-t', String(shot.dur), '-i', src, '-vf', [...vf.filter(Boolean), `fps=${FPS}`].join(','), '-frames:v', String(n), '-q:v', '2', '-start_number', '0', join(dir, '%04d.jpg')]);
  else execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vf', vf.filter(Boolean).join(','), '-frames:v', '1', '-q:v', '2', join(dir, '0000.jpg')]);
  return readdirSync(dir).filter(f => f.endsWith('.jpg')).length;
}

const only = process.argv.slice(2);
const shots = only.length ? CFG.shots.filter(s => only.includes(s.id)) : CFG.shots;
if (only.length && shots.length !== only.length) throw new Error('unknown shot id in: ' + only.join(' '));
// frames/index.json: how many frames each shot really has (an image is 1 frame however long it's held)
const IDX = join(HERE, 'frames', 'index.json');
const index = existsSync(IDX) ? JSON.parse(readFileSync(IDX, 'utf8')) : {};
let port = 9350;
for (const shot of shots) {
  const dir = join(HERE, 'frames', shot.id); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const n = shot.video || shot.image ? fromFile(shot, dir) : await fromPrototype(shot, dir, port++);
  index[shot.id] = n; writeFileSync(IDX, JSON.stringify(index));
  console.log(shot.id, n, 'frames');
}
