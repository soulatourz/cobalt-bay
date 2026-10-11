import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'fs';
import http from 'http';
import path from 'path';
const root = new URL('../dist/', import.meta.url).pathname;
const threeSrc = readFileSync(new URL('../node_modules/three/build/three.module.min.js', import.meta.url));
const server = http.createServer((req, res) => { const p = path.join(root, req.url.split('?')[0]); try { res.writeHead(200, {'content-type': p.endsWith('.html')?'text/html':'application/octet-stream'}); res.end(readFileSync(p)); } catch(e){ res.writeHead(404); res.end(); } });
await new Promise(r => server.listen(8768, r));
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(process.argv[2]||320), height: Number(process.argv[3]||180) } });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: threeSrc, headers: { 'content-type': 'application/javascript', 'access-control-allow-origin': '*' } }));
await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, body: '', headers: { 'content-type': 'text/css' } }));
await page.route('https://fonts.gstatic.com/**', r => r.abort());
await page.goto('http://localhost:8768/test.html');
await page.waitForFunction(() => window.__cbReady === true, null, { timeout: 60000 });
const count = async (ms) => page.evaluate((ms) => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(f); else res({ fps: n / ((performance.now() - t0) / 1000), prog: window.__cb.renderer.info.programs.length, calls: window.__cb.renderer.info.render.calls }); }; requestAnimationFrame(f); }), ms);
console.log('title', JSON.stringify(await count(3000)));
await page.evaluate(() => document.getElementById('playBtn').click());
for (let i = 0; i < 5; i++) console.log('play', JSON.stringify(await count(4000)));
const mode = process.argv[4] || '';
if (mode) {
  await page.evaluate((mode) => {
    const cb = window.__cb;
    if (mode.includes('noshadow')) { cb.Save.d.settings.quality = 'low'; cb.Game.applyQuality(); }
    if (mode.includes('nopool')) cb.scene.traverse(o => { if (o.material && o.material.blending === 2) o.visible = false; });
  }, mode);
  for (let i = 0; i < 4; i++) console.log('after ' + mode, JSON.stringify(await count(4000)));
}
await browser.close(); server.close();
