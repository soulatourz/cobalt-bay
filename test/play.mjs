// Deterministic playtest: the harness steps the game itself (headless rendering is too slow for real time).
// usage: node test/play.mjs <scenario> [width] [height]
import { chromium } from 'playwright';
import { tmpdir } from 'os';
import { readFileSync, mkdirSync } from 'fs';
import http from 'http';
import path from 'path';

const root = new URL('../dist/', import.meta.url).pathname;
const threeSrc = readFileSync(new URL('../node_modules/three/build/three.module.min.js', import.meta.url));
const scenario = process.argv[2] || 'smoke';
const W = Number(process.argv[3] || 960), H = Number(process.argv[4] || 540);
const out = (process.env.SHOTS || path.join(tmpdir(), 'cobalt-bay-shots')) + '/' + scenario + (process.argv[3] ? '-' + W + 'x' + H : '') + (process.env.TAG ? '-' + process.env.TAG : '');
mkdirSync(out, { recursive: true });
// (each file with its type: the version to share loads its code as a module and its pictures as files, PAGE=share/test.html)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.json': 'application/json', '.txt': 'text/plain' };
const server = http.createServer((req, res) => { const p = path.join(root, req.url.split('?')[0]); try { const body = readFileSync(p); res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(body); } catch (e) { res.writeHead(404); res.end(); } });
await new Promise(r => server.listen(0, r));
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const mobile = scenario.startsWith('mobile');
const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: mobile || !!process.env.TOUCH, isMobile: mobile || !!process.env.TOUCH, deviceScaleFactor: Number(process.env.DPR || 1) });
const page = await ctx.newPage();
const logs = [];
// (not the driver's note on the shots' own read-back of the frame: see shot)
page.on('console', m => { const t = m.type(); if ((t === 'error' || t === 'warning') && !/GPU stall due to ReadPixels/.test(m.text())) logs.push(`[${t}] ${m.text().slice(0, 400)}`); });
page.on('pageerror', e => logs.push('[pageerror] ' + e.message + ' | ' + (e.stack || '').split('\n').slice(1, 4).join(' | ')));
await page.route('https://cdn.jsdelivr.net/**', r => {
  const u = r.request().url();
  const m = u.match(/three@0\.160\.0\/(.*)$/);
  let body = threeSrc;
  if (m && m[1].startsWith('examples/')) { try { body = readFileSync(new URL('../node_modules/three/' + m[1], import.meta.url)); } catch (e) { return r.fulfill({ status: 404, body: '' }); } }
  r.fulfill({ status: 200, body, headers: { 'content-type': 'application/javascript', 'access-control-allow-origin': '*' } });
});
await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, body: '', headers: { 'content-type': 'text/css' } }));
await page.route('https://fonts.gstatic.com/**', r => r.abort());
// (the harness drives every frame: the title screen's own frames run at a high resolution and take many seconds each
// in the software renderer, long enough to stall screenshots and clicks)
await page.addInitScript(() => { window.__cbManual = true; });
// (INITJS: a script of your own before the page's, e.g. debug flags read as it starts)
if (process.env.INITJS) await page.addInitScript({ content: process.env.INITJS });
// (the co-op tests: a stand-in for the page's live connection, which only the claude.ai viewer gives a page)
if (/^coop/.test(scenario)) await page.addInitScript({ path: new URL('./mockclaude.js', import.meta.url).pathname });
await page.goto('http://localhost:' + server.address().port + '/' + (process.env.PAGE || 'test.html'));
await page.waitForFunction(() => window.__cbReady === true, null, { timeout: 90000 });

const ev = (fn, arg) => page.evaluate(fn, arg);
// (the graphics context lost and given back, as the software renderer can under memory pressure: in the console list,
// with the time, so a black screenshot can be put down to it or not)
await ev(() => { const c = window.__cb && window.__cb.renderer && window.__cb.renderer.domElement; if (!c) return; c.addEventListener('webglcontextlost', () => console.error('[gl] context lost at ' + Math.round(performance.now()) + ' ms')); c.addEventListener('webglcontextrestored', () => console.error('[gl] context restored at ' + Math.round(performance.now()) + ' ms')); });
let shotN = 0;
const shot = async (name) => {
  // (and what the frame drawn looks like inside the page, read back straight after it's drawn: the mean of nine points
  // on a 4 x 4 grid, 0 to 255. A screenshot that comes out black while this isn't is the capture's fault, not the game's)
  const px = await ev(() => {
    window.__cb.draw();
    try {
      const gl = window.__cb.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(4);
      if (gl.isContextLost()) return -2;
      let s = 0; for (let i = 1; i < 4; i++) for (let j = 1; j < 4; j++) { gl.readPixels(Math.floor(w * i / 4), Math.floor(h * j / 4), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); s += b[0] + b[1] + b[2]; }
      return Math.round(s / 27);
    } catch (e) { return -1; }
  });
  const f = `${out}/${String(shotN++).padStart(2, '0')}-${name}.png`;
  await page.screenshot({ path: f, timeout: 120000 });
  console.log('shot', f, 'px', px);
  // (a black frame where there shouldn't be one: what the camera and the renderer say, a second draw, and one drawn
  // straight to the screen without the post passes, each read back, to see which part of the drawing is black)
  if (px >= 0 && px < 3 && name !== 'title') {
    const d = await ev(() => {
      const cb = window.__cb, c = cb.camera, R = cb.renderer, gl = R.getContext(), Po = cb.Post;
      const read = () => { const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(4); let s = 0; for (let i = 1; i < 4; i++) for (let j = 1; j < 4; j++) { gl.readPixels(Math.floor(w * i / 4), Math.floor(h * j / 4), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); s += b[0] + b[1] + b[2]; } return Math.round(s / 27); };
      const fin = a => a.every(Number.isFinite);
      const o = { cam: [c.position.x, c.position.y, c.position.z].map(v => +v.toFixed(2)), camOk: fin([c.position.x, c.position.y, c.position.z, c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w]), near: c.near, far: c.far, fov: c.fov, aspect: +c.aspect.toFixed(3), err: gl.getError(), lost: gl.isContextLost(), post: Po.on, full: Po.full, beauty: Po.beauty ? [Po.beauty.width, Po.beauty.height] : null, buf: [gl.drawingBufferWidth, gl.drawingBufferHeight], night: +cb.Time.night.toFixed(2), hour: +cb.Time.hour.toFixed(2) };
      cb.draw(); o.again = read();
      const on = Po.on; Po.on = false; try { cb.draw(); o.noPost = read(); } finally { Po.on = on; }
      cb.draw(); o.after = read();
      return o;
    });
    console.log('BLACK', name, JSON.stringify(d));
  }
};
// advance the simulation by `sec` seconds at 30 Hz, holding the given keys
const step = async (sec, keys = []) => {
  for (const k of keys) await page.keyboard.down(k);
  await ev(([sec]) => { const cb = window.__cb; const n = Math.round(sec * 30); for (let i = 0; i < n; i++) cb.Game.frame(1 / 30); }, [sec]);
  for (const k of keys) await page.keyboard.up(k);
};
const press = async (k) => { await page.keyboard.down(k); await ev(() => window.__cb.Game.frame(1 / 30)); await page.keyboard.up(k); await ev(() => window.__cb.Game.frame(1 / 30)); };
const state = async (label) => {
  const s = await ev(() => {
    const cb = window.__cb, P = cb.Player, v = P.vehicle;
    return {
      p: [P.x.toFixed(1), P.z.toFixed(1)], st: P.state, hp: P.health | 0, car: v ? `${v.t.name} ${(v.speed * 3.6) | 0}km/h hp${v.health | 0} h${v.h.toFixed(2)}` : null,
      heat: cb.Police.heatLevel, seen: cb.Police.seen, cash: cb.Save.d.cash, story: cb.Save.d.story,
      mission: cb.Missions.active ? cb.Missions.active.def.title + '#' + cb.Missions.active.step : (cb.Missions.job ? 'job:' + cb.Missions.job.kind : null),
      obj: document.getElementById('mObj').textContent, cars: cb.Vehicles.list.length, ai: cb.Vehicles.list.filter(v => v.ai).length, peds: cb.Peds.list.length,
      units: cb.Police.units().length, hour: cb.Time.hour.toFixed(2),
    };
  });
  console.log((label || '').padEnd(16), JSON.stringify(s));
  return s;
};
const tp = (x, z, h = 0) => ev(([x, z, h]) => { const P = window.__cb.Player; if (P.vehicle) { const v = P.vehicle; v.x = x; v.z = z; v.h = h; v.vx = v.vz = 0; } else P.place(x, z, h); window.__cb.CameraRig.yaw = h + Math.PI; }, [x, z, h]);

try {
  await shot('title');
  // pointer lock stalls headless Chrome's compositor; real browsers are fine
  await ev(() => { window.__cb.Input.requestLock = () => {}; });
  await ev((sc) => { window.__cbNoHome = !/^(home|mansion)/.test(sc); }, scenario);
  // (the harness drives the frames from here on: the title screen's own frames are slow headless, and a click that
  // lands in one times out)
  await ev(() => { window.__cbManual = true; });
  // (clicked from inside the page: a real click waits for the page to sit still for two frames, and the software
  // renderer can be busy with the first frame's shaders for longer than that allows)
  await ev(() => document.getElementById('playBtn').click());
  await step(0.5);
  await shot('start');
  // (the older tests count money in cash: put the bank account back in the pocket, except for the money test)
  if (!/^money/.test(scenario)) await ev(() => { const d = window.__cb.Save.d; d.cash += d.bank || 0; d.bank = 0; });
  await state('start');
  const S = await import('./scenarios.mjs');
  await S[scenario]({ page, ev, shot, step, press, state, tp });
} catch (e) { console.log('SCENARIO ERROR', e.stack || e.message); try { await shot('error'); } catch (e2) { /* */ } }
console.log('--- console (' + logs.length + ') ---\n' + logs.slice(0, 30).join('\n'));
await browser.close();
server.close();
