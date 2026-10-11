// Deterministic playtest: the harness steps the game itself (headless rendering is too slow for real time).
// usage: node test/play.mjs <scenario> [width] [height]
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync, mkdirSync } from 'fs';
import http from 'http';
import path from 'path';

const root = new URL('../dist/', import.meta.url).pathname;
const threeSrc = readFileSync(new URL('../node_modules/three/build/three.module.min.js', import.meta.url));
const scenario = process.argv[2] || 'smoke';
const W = Number(process.argv[3] || 960), H = Number(process.argv[4] || 540);
const out = '/tmp/claude-0/shots/' + scenario + (process.argv[3] ? '-' + W + 'x' + H : '');
mkdirSync(out, { recursive: true });
const server = http.createServer((req, res) => { const p = path.join(root, req.url.split('?')[0]); try { res.writeHead(200, { 'content-type': p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); res.end(readFileSync(p)); } catch (e) { res.writeHead(404); res.end(); } });
await new Promise(r => server.listen(0, r));
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const mobile = scenario.startsWith('mobile');
const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: mobile, isMobile: mobile });
const page = await ctx.newPage();
const logs = [];
page.on('console', m => { const t = m.type(); if (t === 'error' || t === 'warning') logs.push(`[${t}] ${m.text().slice(0, 400)}`); });
page.on('pageerror', e => logs.push('[pageerror] ' + e.message + ' | ' + (e.stack || '').split('\n').slice(1, 4).join(' | ')));
await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: threeSrc, headers: { 'content-type': 'application/javascript', 'access-control-allow-origin': '*' } }));
await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, body: '', headers: { 'content-type': 'text/css' } }));
await page.route('https://fonts.gstatic.com/**', r => r.abort());
await page.goto('http://localhost:' + server.address().port + '/test.html');
await page.waitForFunction(() => window.__cbReady === true, null, { timeout: 90000 });

const ev = (fn, arg) => page.evaluate(fn, arg);
let shotN = 0;
const shot = async (name) => {
  await ev(() => { const cb = window.__cb; cb.renderer.render(cb.scene, cb.camera); });
  const f = `${out}/${String(shotN++).padStart(2, '0')}-${name}.png`;
  await page.screenshot({ path: f });
  console.log('shot', f);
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
  await page.click('#playBtn');
  await ev(() => { window.__cbManual = true; });
  await step(0.5);
  await shot('start');
  await state('start');
  const S = await import('./scenarios.mjs');
  await S[scenario]({ page, ev, shot, step, press, state, tp });
} catch (e) { console.log('SCENARIO ERROR', e.stack || e.message); try { await shot('error'); } catch (e2) { /* */ } }
console.log('--- console (' + logs.length + ') ---\n' + logs.slice(0, 30).join('\n'));
await browser.close();
server.close();
