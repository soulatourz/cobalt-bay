import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'fs';
import http from 'http';
import path from 'path';
const root = new URL('../dist/', import.meta.url).pathname;
const threeSrc = readFileSync(new URL('../node_modules/three/build/three.module.min.js', import.meta.url));
const server = http.createServer((req, res) => { const p = path.join(root, req.url.split('?')[0]); try { res.writeHead(200, {'content-type': p.endsWith('.html')?'text/html':'application/octet-stream'}); res.end(readFileSync(p)); } catch(e){ res.writeHead(404); res.end(); } });
await new Promise(r => server.listen(8767, r));
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(process.argv[2]||640), height: Number(process.argv[3]||360) } });
page.on('pageerror', e => console.log('[pageerror]', e.message));
page.on('console', m => { if (m.type()==='error' || m.type()==='log') console.log('['+m.type()+']', m.text()); });
await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: threeSrc, headers: { 'content-type': 'application/javascript', 'access-control-allow-origin': '*' } }));
await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, body: '', headers: { 'content-type': 'text/css' } }));
await page.route('https://fonts.gstatic.com/**', r => r.abort());
await page.goto('http://localhost:8767/test.html');
await page.waitForFunction(() => window.__cbReady === true, null, { timeout: 60000 });
await page.evaluate(() => {
  const cb = window.__cb; window.__perf = { upd: 0, ren: 0, n: 0 };
  const G = cb.Game, R = cb.renderer;
  const oF = G.frame.bind(G); G.frame = (dt) => { const t = performance.now(); oF(dt); window.__perf.upd += performance.now() - t; window.__perf.n++; };
  const oR = R.render.bind(R); R.render = (s, c) => { const t = performance.now(); oR(s, c); window.__perf.ren += performance.now() - t; };
});
await page.waitForTimeout(2000);
console.log('title perf', JSON.stringify(await page.evaluate(() => window.__perf)));
await page.evaluate(() => { window.__perf = { upd: 0, ren: 0, n: 0 }; document.getElementById('playBtn').click(); });
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(3000);
  const r = await Promise.race([page.evaluate(() => JSON.stringify(window.__perf)), new Promise(r => setTimeout(() => r('TIMEOUT'), 20000))]);
  console.log('play perf', r);
}
await browser.close(); server.close();
