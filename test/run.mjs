// Headless playtest harness: node test/run.mjs <scenario> [outdir]
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync, mkdirSync } from 'fs';
import http from 'http';
import path from 'path';

const root = new URL('../dist/', import.meta.url).pathname;
const threeSrc = readFileSync(new URL('../node_modules/three/build/three.module.min.js', import.meta.url));
const scenario = process.argv[2] || 'smoke';
const out = process.argv[3] || '/tmp/claude-0/shots';
mkdirSync(out, { recursive: true });

const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  try { const data = readFileSync(p); res.writeHead(200, { 'content-type': p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); res.end(data); }
  catch (e) { res.writeHead(404); res.end('nf'); }
});
await new Promise(r => server.listen(8765, r));

const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const vw = scenario.startsWith('mobile') ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const ctx = await browser.newContext({ viewport: vw, deviceScaleFactor: 1, hasTouch: scenario.startsWith('mobile'), isMobile: scenario.startsWith('mobile') });
const page = await ctx.newPage();
const logs = [];
page.on('console', m => { const t = m.type(); if (t === 'error' || t === 'warning') logs.push(`[${t}] ${m.text()}`); });
page.on('pageerror', e => logs.push('[pageerror] ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: threeSrc, headers: { 'content-type': 'application/javascript', 'access-control-allow-origin': '*' } }));
await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, body: '', headers: { 'content-type': 'text/css' } }));
await page.route('https://fonts.gstatic.com/**', r => r.abort());

const t0 = Date.now();
await page.goto('http://localhost:8765/test.html');
await page.waitForFunction(() => window.__cbReady === true, null, { timeout: 120000 });
console.log('ready in', Date.now() - t0, 'ms');
const shot = async (name) => { await page.screenshot({ path: `${out}/${name}.png` }); console.log('shot', name); };
const wait = ms => page.waitForTimeout(ms);
const ev = (fn, arg) => page.evaluate(fn, arg);

async function fps(ms = 3000) {
  return ev(async (ms) => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(f); else res(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); }), ms);
}
async function hold(key, ms) { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); }

try {
  await wait(1500);
  await shot('00-title');
  if (scenario !== 'title') {
    await page.click('#playBtn');
    await wait(2500);
    console.log('fps on foot', (await fps(2500)).toFixed(1));
    await shot('01-foot');
    const st = await ev(() => ({ p: [__cb.Player.x, __cb.Player.z], v: __cb.Vehicles.list.length, peds: __cb.Peds.list.length, mission: __cb.Missions.active && __cb.Missions.active.def.title, state: __cb.Game.state }));
    console.log('state', JSON.stringify(st));
  }
  if (scenario === 'smoke' || scenario === 'drive') {
    // walk forward a bit
    await hold('KeyW', 1200);
    await shot('02-walked');
    // get in the starter car
    const near = await ev(() => { const v = __cb.Vehicles.nearestEnterable(__cb.Player.x, __cb.Player.z, 40); return v ? [v.x, v.z, v.t.name] : null; });
    console.log('nearest car', near);
    await ev(() => { const v = __cb.Vehicles.nearestEnterable(__cb.Player.x, __cb.Player.z, 40); __cb.Player.place(v.x + Math.cos(v.h) * 2.2, v.z - Math.sin(v.h) * 2.2, v.h); });
    await wait(300);
    await page.keyboard.press('KeyF');
    await wait(1500);
    console.log('in car?', await ev(() => !!__cb.Player.vehicle));
    await shot('03-in-car');
    await page.keyboard.down('KeyW');
    for (let i = 0; i < 6; i++) {
      await wait(700);
      const s = await ev(() => { const v = __cb.Player.vehicle; return v ? { x: v.x.toFixed(1), z: v.z.toFixed(1), h: v.h.toFixed(2), sp: (v.speed * 3.6).toFixed(0), hp: v.health.toFixed(0) } : null; });
      console.log('drive', JSON.stringify(s));
    }
    await shot('04-driving');
    await page.keyboard.down('KeyD');
    await wait(900);
    await page.keyboard.up('KeyD');
    await wait(800);
    await shot('05-turned');
    await page.keyboard.up('KeyW');
    console.log('fps driving', (await fps(2500)).toFixed(1));
    const st = await ev(() => ({ v: __cb.Vehicles.list.length, traffic: __cb.Vehicles.list.filter(v => v.ai).length, peds: __cb.Peds.list.length, heat: __cb.Police.heatLevel, mission: __cb.Missions.active && __cb.Missions.active.def.title, step: __cb.Missions.active && __cb.Missions.active.step, calls: __cb.renderer.info.render.calls, tris: __cb.renderer.info.render.triangles }));
    console.log('state', JSON.stringify(st));
  }
  if (scenario === 'night') {
    await ev(() => { __cb.Time.hour = 22.5; });
    await wait(1500);
    await shot('10-night-foot');
    await ev(() => { __cb.Time.hour = 12; });
    await wait(1200);
    await shot('11-noon');
    await ev(() => { __cb.Time.hour = 6.6; });
    await wait(1200);
    await shot('12-dawn');
  }
}
catch (e) { console.log('SCENARIO ERROR', e.message); }
console.log('--- console ---\n' + logs.slice(0, 40).join('\n'));
await browser.close();
server.close();
