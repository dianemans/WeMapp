// Renders film.html to an MP4, frame by frame: render(t) for t = 0, 1/30, … DURATION, screenshot, then ffmpeg.
// Usage: node render-film.mjs [fromSec] [toSec]          (needs the folder served at config.film, Node 22+, Chrome, ffmpeg)
//   FMT=story → 1080×1920 (Instagram story)   FMT=tv → 1920×1080 (TV-safe encode)   default → 1080×1080
//   STILLS=1.5,9,16 → only those moments as JPGs in frames/_film/ (for the storyboard)   INFO=1 → print the timeline
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CFG_PATH = resolve(process.env.FILM_CONFIG || join(HERE, 'film.config.mjs'));
const CFG = (await import(pathToFileURL(CFG_PATH).href)).default;
const FMT = process.env.FMT || '';
const OUTDIR = resolve(HERE, CFG.out || 'out'); mkdirSync(OUTDIR, { recursive: true });
const OUT = join(OUTDIR, `${CFG.name || 'film'}${FMT ? '-' + FMT : ''}.mp4`);
const FROM = parseFloat(process.argv[2] || '0'), TO = process.argv[3] ? parseFloat(process.argv[3]) : null;
const FPS = 30, WIDTH = FMT === 'tv' ? 1920 : 1080, HEIGHT = FMT === 'story' ? 1920 : 1080, SCALE = 2; // rendered at 2×, downscaled for crisp edges
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const DIR = join(HERE, 'frames', '_film'); rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9399', `--user-data-dir=${join(HERE, 'frames', '.chrome-film')}`, '--hide-scrollbars', `--window-size=${WIDTH},${HEIGHT}`, 'about:blank'], { stdio: 'ignore' });
let ws; for (let i = 0; i < 80; i++) { try { const j = await (await fetch('http://127.0.0.1:9399/json/list')).json(); const p = j.find(t => t.type === 'page'); if (p) { ws = p.webSocketDebuggerUrl; break; } } catch {} await sleep(200); }
if (!ws) throw new Error('Chrome did not start (set CHROME=/path/to/chrome)');
const sock = new WebSocket(ws); await new Promise(r => sock.onopen = r);
let id = 0; const pending = new Map();
sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text)); return r.result.result.value; };
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: SCALE, mobile: false });
const cfgParam = process.env.FILM_CONFIG ? '&config=' + encodeURIComponent(process.env.FILM_CONFIG) : '';
await send('Page.navigate', { url: `${CFG.film}?t=0${FMT ? '&fmt=' + FMT : ''}${cfgParam}` });
for (let i = 0; i < 100 && !(await ev(`typeof ready !== 'undefined'`)); i++) await sleep(200); // the page's module sets it once the config is in
await ev('ready');
const DUR = await ev('DURATION');
const done = () => { sock.close(); chrome.kill(); };
if (process.env.INFO) {
  console.log(`duration ${DUR.toFixed(2)}s`);
  console.log(await ev('JSON.stringify(T)'));
  for (const s of await ev('TL.map(s => [s.name, +s.start.toFixed(2), +(s.start + s.len).toFixed(2), s.items.map(i => i.id + "@" + (s.start + i.start).toFixed(2))])')) console.log(s[0], s[1], '→', s[2], s[3].join(' '));
  done(); process.exit(0);
}
if (process.env.STILLS) {
  for (const t of process.env.STILLS.split(',').map(Number)) {
    await ev(`render(${t})`);
    const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85, clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 0.5 } });
    writeFileSync(join(DIR, `still-${t}.jpg`), Buffer.from(s.result.data, 'base64'));
  }
  console.log('stills in', DIR); done(); process.exit(0);
}
const end = TO ?? DUR, n0 = Math.round(FROM * FPS), n1 = Math.round(end * FPS);
console.log(`duration ${DUR.toFixed(2)}s · frames ${n0}–${n1}`);
for (let f = n0; f < n1; f++) {
  await ev(`render(${(f / FPS).toFixed(5)})`);
  const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95, clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 } });
  writeFileSync(join(DIR, String(f - n0).padStart(5, '0') + '.jpg'), Buffer.from(s.result.data, 'base64'));
  if (f % 150 === 0) console.log('frame', f);
}
done();
const tv = FMT === 'tv'; // TVs and USB players: H.264 High 4.2, BT.709, capped bitrate, and a silent audio track
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(DIR, '%05d.jpg'),
  ...(tv ? ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest', '-c:a', 'aac', '-b:a', '128k'] : []),
  '-vf', `scale=${WIDTH}:${HEIGHT}:flags=lanczos${tv ? ':out_color_matrix=bt709' : ''}`,
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p',
  ...(tv ? ['-profile:v', 'high', '-level:v', '4.2', '-maxrate', '20M', '-bufsize', '40M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'] : []),
  '-movflags', '+faststart', OUT]);
console.log('wrote', OUT);
