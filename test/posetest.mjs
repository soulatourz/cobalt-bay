// Renders a gallery of body poses (no game) so the rig can be checked by eye.
// usage: node test/posetest.mjs [view]
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync, mkdirSync } from 'fs';
const src = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const threeSrc = readFileSync(new URL('../node_modules/three/build/three.module.min.js', import.meta.url), 'utf8');
const core = src('01_core.js').replace(/^import .*$/m, '');
const body = src('07a_body.js');
const out = '/tmp/claude-0/shots/poses';
mkdirSync(out, { recursive: true });
const gallery = `
const TAU2 = Math.PI * 2;
renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(1400, 700); document.body.appendChild(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
scene = new THREE.Scene(); scene.background = new THREE.Color(0x8fa6bd);
camera = new THREE.PerspectiveCamera(30, 2, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xcde0f7, 0x4d4a3a, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(5, 10, 7); scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshLambertMaterial({ color: 0x777777 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const grid = new THREE.GridHelper(60, 60, 0x333333, 0x555555); grid.position.y = 0.002; scene.add(grid);
Humans.init();
const list = [];
const add = (name, fn) => list.push({ name, fn });
const A = () => new Anim();
add('neutral', a => { a.amp = 0; a.update(0.0001, 0, 1); });
add('walk0', a => { a.ph = 0; a.amp = 1; a.run = 0; a.update(0.0001, 1.4, 1); a.ph = 0; a.update(0.00001, 1.4, 1); });
add('walk90', a => { a.ph = Math.PI / 2; a.amp = 1; a.update(0.00001, 1.4, 1); });
add('run0', a => { a.ph = 0; a.amp = 1; a.run = 1; a.update(0.00001, 6, 1); });
add('run90', a => { a.ph = Math.PI / 2; a.amp = 1; a.run = 1; a.update(0.00001, 6, 1); });
add('guard', a => { a.guard = 1; a.update(0.0001, 0, 1); });
for (const k of ['jab', 'cross', 'hook', 'upper', 'kick']) add(k, a => { a.guard = 1; a.attack(k); a.atkT = a.atk.hit; a.update(0.00001, 0, 1); });
add('kickWind', a => { a.guard = 1; a.attack('kick'); a.atkT = a.atk.hit * 0.5; a.update(0.00001, 0, 1); });
add('block', a => { a.guard = 1; a.block = 1; a.update(0.0001, 0, 1); });
add('hands', a => { a.hands = 1; a.update(0.0001, 0, 1); });
add('cower', a => { a.cower = 1; a.amp = 1; a.run = 1; a.update(0.0001, 5, 1); });
add('wave', a => { a.wave = 1; a.update(0.0001, 0, 1); });
add('seat', a => { a.seat = 1; a.update(0.0001, 0, 1); });
add('air', a => { a.air = 1; a.update(0.0001, 0, 1); });
add('lieBack', a => { a.playClip('getupBack'); a.update(0.0001, 0, 1); });
for (const t of [0.42, 0.92, 1.4]) add('gB' + t, a => { a.playClip('getupBack'); a.clipT = t; a.update(0.00001, 0, 1); });
add('lieFront', a => { a.playClip('getupFront'); a.update(0.0001, 0, 1); });
for (const t of [0.4, 0.85, 1.28]) add('gF' + t, a => { a.playClip('getupFront'); a.clipT = t; a.update(0.00001, 0, 1); });
const per = 9;
window.people = list.map((e, i) => {
  const look = fillLook({ fem: i % 3 === 1 });
  const rig = new Rig(look), a = A(), slot = Humans.alloc(look);
  e.fn(a);
  const x = i * 10, z = 0;
  rig.fk(a.p, rootMatrix(new THREE.Matrix4(), x, 0, z, ${process.argv[2] === 'side' ? 'Math.PI / 2' : '0'}, rig.S));
  Humans.write(slot, rig);
  return { name: e.name, x, z, rig };
});
Humans.flush();
// a ragdoll dropped from a run
{
  const look = fillLook({}); const rig = new Rig(look), slot = Humans.alloc(look), a = A();
  a.ph = 1; a.amp = 1; a.run = 1; a.update(0.00001, 6, 1);
  rig.fk(a.p, rootMatrix(new THREE.Matrix4(), 9, 0, 1.5, -1.2, 1));
  const rd = new Ragdoll(rig); rd.init(-3, 2, 1, 1);
  for (let i = 0; i < 150; i++) rd.step(1 / 60);
  rd.writeRig(); Humans.write(slot, rig); Humans.flush();
  window.rdInfo = { settled: rd.settled, t: rd.t, facing: rd.facing() };
}
window.shootGrid = (yaw, only) => {
  const sel = only ? window.people.filter(p => only.includes(p.name)) : window.people;
  const W = 1400, H = 700, cols = only ? Math.min(sel.length, 4) : 9, rows = Math.ceil(sel.length / cols), cw = W / cols, ch = H / rows;
  renderer.setScissorTest(true);
  renderer.setClearColor(0x8fa6bd);
  camera.aspect = cw / ch; camera.fov = 34; camera.updateProjectionMatrix();
  sel.forEach((pp, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    renderer.setViewport(c * cw, H - (r + 1) * ch, cw, ch); renderer.setScissor(c * cw, H - (r + 1) * ch, cw, ch);
    const d = only ? 3.0 : 4.2;
    camera.position.set(pp.x + Math.sin(yaw) * d, 1.5, pp.z + Math.cos(yaw) * d); camera.lookAt(pp.x, 0.75, pp.z);
    renderer.render(scene, camera);
  });
  renderer.setScissorTest(false);
};
window.shoot = (view) => {
  if (view.startsWith('grid')) { window.shootGrid(Number(view.slice(4)) * Math.PI / 180); return; }
  if (view.startsWith('pick:')) { const [names, yaw] = view.slice(5).split('@'); window.shootGrid(Number(yaw) * Math.PI / 180, names.split(',')); return; }
  if (view === 'front') { camera.position.set(0, 3.2, 14); camera.lookAt(0, 0.6, -3.6); }
  if (view === 'side') { camera.position.set(0, 3.2, 14); camera.lookAt(0, 0.6, -3.6); }
  if (view === 'top') { camera.position.set(2, 10, 8); camera.lookAt(0, 0, -3.6); }
  if (view === 'close') { camera.position.set(-5.2, 1.6, 4.2); camera.lookAt(-5.2, 0.9, 0); }
  renderer.render(scene, camera);
};
window.ready = true;
`;
const stubs = `
let renderer, scene, camera; const World = { envMap: null }; const _col = new THREE.Color();
const groundHeight = () => 0, waterSurfaceAt = () => -99, resolveCircle = () => false; const Vehicles = { _st: {}, list: [] };
`;
const html = `<!doctype html><html><head><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/three.js"}}</script></head><body style="margin:0">
<script type="module">import * as THREE from 'three';
${core}
${stubs}
${body}
${gallery}
</script></body></html>`;
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 700 } });
const logs = [];
page.on('console', m => logs.push(m.type() + ': ' + m.text()));
page.on('pageerror', e => logs.push('pageerror: ' + e.message));
await page.route('http://local/three.js', r => r.fulfill({ status: 200, body: threeSrc, headers: { 'content-type': 'application/javascript' } }));
await page.route('http://local/', r => r.fulfill({ status: 200, body: html, headers: { 'content-type': 'text/html' } }));
await page.goto('http://local/');
try { await page.waitForFunction(() => window.ready === true, null, { timeout: 30000 }); } catch (e) { console.log(logs.join('\n')); process.exit(1); }
for (const v of process.argv.slice(3).length ? process.argv.slice(3) : ['front']) {
  await page.evaluate(v => window.shoot(v), v);
  const fn = `${out}/${process.argv[2] || "front"}-${v.replace(/[^a-z0-9@-]/gi, "_").slice(0, 24)}${v.split("@")[1] || ""}.png`;
  await page.screenshot({ path: fn });
  console.log('shot', fn);
}
console.log(JSON.stringify(await page.evaluate(() => ({ rd: window.rdInfo, names: window.people.map(p => p.name) }))));
console.log(logs.slice(0, 20).join('\n'));
await browser.close();
