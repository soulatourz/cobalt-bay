import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'fs';
import http from 'http';
import path from 'path';
const root = new URL('../dist/', import.meta.url).pathname;
const threeSrc = readFileSync(new URL('../node_modules/three/build/three.module.min.js', import.meta.url));
const server = http.createServer((req, res) => { const p = path.join(root, req.url.split('?')[0]); try { res.writeHead(200, {'content-type': p.endsWith('.html')?'text/html':'application/octet-stream'}); res.end(readFileSync(p)); } catch(e){ res.writeHead(404); res.end(); } });
await new Promise(r => server.listen(8773, r));
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: threeSrc, headers: { 'content-type': 'application/javascript', 'access-control-allow-origin': '*' } }));
await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, body: '', headers: { 'content-type': 'text/css' } }));
await page.route('https://fonts.gstatic.com/**', r => r.abort());
await page.goto('http://localhost:8773/test.html');
await page.waitForFunction(() => window.__cbReady === true, null, { timeout: 60000 });
const count = async (ms) => page.evaluate((ms) => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(f); else res((n / ((performance.now() - t0) / 1000)).toFixed(2)); }; requestAnimationFrame(f); }), ms);
await page.evaluate(() => { window.__cb.renderer.render = () => {}; });
await page.evaluate(() => document.getElementById('playBtn').click());
await page.waitForTimeout(2000);
console.log('play no render', await count(4000));
const parts = ['Input', 'HUD', 'Audio', 'Missions', 'Peds', 'Traffic', 'Police', 'Vehicles', 'Player', 'FX', 'CameraRig'];
for (const p of parts) {
  await page.evaluate((p) => { const o = window.__cb[p]; o.update = () => {}; }, p);
  await page.waitForTimeout(300);
  console.log('disable ' + p, await count(3000));
}
await browser.close(); server.close();
