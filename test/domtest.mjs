import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'fs';
import http from 'http';
import path from 'path';
const root = new URL('../dist/', import.meta.url).pathname;
const threeSrc = readFileSync(new URL('../node_modules/three/build/three.module.min.js', import.meta.url));
const server = http.createServer((req, res) => { const p = path.join(root, req.url.split('?')[0]); try { res.writeHead(200, {'content-type': p.endsWith('.html')?'text/html':'application/octet-stream'}); res.end(readFileSync(p)); } catch(e){ res.writeHead(404); res.end(); } });
await new Promise(r => server.listen(0, r));
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: threeSrc, headers: { 'content-type': 'application/javascript', 'access-control-allow-origin': '*' } }));
await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, body: '', headers: { 'content-type': 'text/css' } }));
await page.route('https://fonts.gstatic.com/**', r => r.abort());
await page.goto('http://localhost:' + server.address().port + '/test.html');
await page.waitForFunction(() => window.__cbReady === true, null, { timeout: 60000 });
await page.evaluate(() => { window.__cb.Audio.init = () => {}; window.__cb.Input.requestLock = () => {}; });
const count = async (ms) => page.evaluate((ms) => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(f); else res((n / ((performance.now() - t0) / 1000)).toFixed(2)); }; requestAnimationFrame(f); }), ms);
await page.evaluate(() => { window.__cbManual = true; });
console.log('title manual', await count(2500));
await page.click('#playBtn');
console.log('play manual (no lock, no audio)', await count(2500));
for (const sel of ['#hint', '#minimap', '.hud-tr', '.hud-bl', '#mission', '#subtitle', '#flash', '#fade', '#hud', '#touch', '#app canvas']) {
  await page.evaluate((sel) => { document.querySelectorAll(sel).forEach(e => e.style.display = 'none'); }, sel);
  console.log('hide ' + sel, await count(2500));
}
await browser.close(); server.close();
