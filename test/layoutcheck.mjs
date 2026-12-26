// ---------- the city's layout, checked under Node in about a second (no browser) ----------
// V65, phase 0. src/*.js run together as build.mjs runs them, with the browser stubbed out: a recursive Proxy stands
// in for the page, the canvas, audio and the post-processing add-ons (three.js itself is the real one, for its
// maths), and the two big data files (the textures, the people's meshes) are left out. Then the layout steps boot()
// runs before anything is drawn: genCity, decorateCity, the garages, the dealership, the street furniture, the
// shops, the ATMs, the metro, the impound lot, parking, collision, the sidewalk loops. What it checks:
//   - pinned for good: the old city (x0 <= 14P) and V28's east side (14P < x0 <= 18P) come out exactly as on V64.
//     The same hashes test/fingerprint.mjs takes in the browser (buildings, shops, trees), and the houses. (The
//     browser's tree groups also count the far palms the backdrop adds while drawing, group "3f": not here.)
//   - always: nothing in the water, no building over a street, every crossing reachable from every other,
//     nearestNode always a valid crossing, how many blocks, buildings and houses each district has.
//   - for the phase 1 refactor: the whole layout (every list in City, the shops) and the street, district and
//     ground functions sampled across the map, identical to V64. Phase 2 changes these on purpose: record them
//     again then (--record keeps the pinned hashes and rewrites the rest).
//   - how long the layout takes (CPU time: the machine is shared, so wall time says little).
// usage: node test/layoutcheck.mjs [--record] [--json]
import { readFileSync, readdirSync, writeFileSync } from 'fs';
import * as THREE from '../node_modules/three/build/three.module.js';

const ROOT = new URL('../', import.meta.url);

// ---------- loading the game under Node ----------
// the page and everything in it: any property, call or `new` gives the stub back; as a number it's 0, as a string ''
const stubHandler = {
  get(t, k) {
    if (k === Symbol.toPrimitive) return (hint) => (hint === 'number' ? 0 : '');
    if (k === Symbol.iterator) return function* () {};
    if (k === 'then') return undefined;
    if (k === 'length') return 0;
    return STUB;
  },
  apply() { return STUB; },
  construct() { return STUB; },
  set() { return true; },
};
const STUB = new Proxy(function () {}, stubHandler);
// the browser's globals the game touches (a name the game declares itself is dropped from the list)
const BROWSER = ['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia',
  'AudioContext', 'webkitAudioContext', 'Image', 'HTMLCanvasElement', 'OffscreenCanvas', 'ImageData', 'Path2D', 'location', 'history', 'screen',
  'devicePixelRatio', 'innerWidth', 'innerHeight', 'addEventListener', 'removeEventListener', 'getComputedStyle', 'FontFace', 'createImageBitmap',
  'ResizeObserver', 'Worker', 'EffectComposer', 'RenderPass', 'UnrealBloomPass', 'ShaderPass', 'OutputPass', 'N8AOPass', 'alert', 'confirm', 'prompt',
  'speechSynthesis', 'SpeechSynthesisUtterance', 'MediaRecorder', 'Audio', 'XMLHttpRequest', 'DOMParser', 'getSelection', 'scrollTo', 'open', 'close',
  'focus', 'blur', 'Event', 'KeyboardEvent', 'MouseEvent', 'CustomEvent', 'Gamepad', 'GamepadEvent', 'PointerEvent', 'TouchEvent',
  'IntersectionObserver', 'MutationObserver', 'VideoFrame', 'indexedDB', 'caches'];
// what the checks read back out of the game (undefined where a name doesn't exist in this version)
const WANT = ['City', 'genCity', 'decorateCity', 'Garages', 'Dealer', 'Street', 'Shops', 'Money', 'Metro', 'impoundLayout', 'Parking', 'buildCollision',
  'initBlockGrid', 'blockAt', 'P', 'HR', 'SW', 'NX', 'NZ', 'W', 'H', 'OLD_NX', 'OLD_NZ', 'V28_NX', 'SEA_Z', 'BAY_X', 'BAY_QX', 'QUAY_S', 'QUAY_S2', 'QUAY_E',
  'JX0', 'JX1', 'JETTY_END', 'BEACH_Z0', 'SHORE_Z', 'DMAP', 'DIST', 'PARK', 'STAD', 'SUPERS', 'nodeValid', 'nodeNeighbors', 'nearestNode', 'gridRoute', 'onRoad',
  'districtAt', 'districtName', 'wealthAt', 'groundHeight', 'surfaceAt', 'waterSurfaceAt', 'landAt', 'SURF', 'Banks', 'Camps',
  'Highway', 'BayLoop', 'BAYLOOP', 'Decks', 'DECK', 'deckAt', 'floorAt', 'resolveCircle', 'raycastStatic', 'Freeway', 'LANE', 'Traffic', 'buildLanePath', 'pathFollow'];
export function loadGame(root = ROOT) {
  const dir = new URL('src/', root);
  let js = '';
  for (const f of readdirSync(dir).filter(f => f.endsWith('.js')).sort()) {
    if (f === '03b_assets.js') { js += 'const ASSETS = __stub;\n'; continue; }
    if (f === '03c_people.js') { js += 'const PEOPLE_MANIFEST = __stub, PEOPLE_BLOB = "", PEOPLE_TEX = __stub;\n'; continue; }
    js += readFileSync(new URL(f, dir), 'utf8') + '\n';
  }
  // (no imports: THREE comes in as a parameter, the add-ons are stubs; and no boot)
  js = js.replace(/^import .*$/gm, '').replace(/^window\.claude\?\.hot\?\.ready \?.*$/m, '');
  const body = '"use strict";\n' + js + '\nreturn {' + WANT.map(n => `${n}: typeof ${n} === 'undefined' ? undefined : ${n}`).join(', ') + '};';
  const names = [...BROWSER];
  for (;;) {
    try { return new Function('THREE', '__stub', ...names, body)(THREE, STUB, ...names.map(() => STUB)); } catch (e) {
      const m = /Identifier '(\w+)' has already been declared/.exec(e.message);
      if (m && names.includes(m[1])) { names.splice(names.indexOf(m[1]), 1); continue; }
      throw e;
    }
  }
}
// the layout steps boot() runs, in its order (14_main.js)
export function runLayout(g) {
  const steps = [['genCity', () => g.genCity()], ['decorateCity', () => g.decorateCity()], ['Garages', () => g.Garages.layout()], ['Dealer', () => g.Dealer.layout()],
    ['Street', () => g.Street.layout()], ['Shops', () => g.Shops.layout()], ['Money', () => g.Money.layout()], ['Metro', () => g.Metro.layout()],
    ['impound', () => g.impoundLayout()], ['Parking', () => g.Parking.layout()],
    // (V66: the freeway's decks, as boot() lays them out, before the collision is indexed)
    ['Highway', () => g.Highway && g.Highway.layout()], ['collision', () => g.buildCollision()], ['blockGrid', () => g.initBlockGrid()]];
  const ms = {};
  for (const [n, f] of steps) { const c = process.cpuUsage(); f(); const d = process.cpuUsage(c); ms[n] = Math.round((d.user + d.system) / 1000); }
  return ms;
}

// ---------- hashing ----------
const h32 = (h, s) => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const hex = h => h.toString(16).padStart(8, '0');
// a thing as text: its own fields, sorted, numbers to the millimetre; references to other things (a circle's ref, a
// shop's building) and scratch fields (_s, the collision grid's stamp) left out, and the fields phase 1 adds (era)
const SKIP = new Set(['ref', 'col', 'box', 'b', 'shop', 'era', 'cells', 'isBox']);
function canon(v, depth = 0) {
  if (v === null || v === undefined) return '~';
  const t = typeof v;
  if (t === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000);
  if (t === 'string') return JSON.stringify(v);
  if (t === 'boolean') return v ? 'T' : 'F';
  if (t !== 'object') return t;
  if (depth >= 3) return '#';
  if (Array.isArray(v) || ArrayBuffer.isView(v)) return '[' + Array.from(v, e => canon(e, depth + 1)).join(',') + ']';
  return '{' + Object.keys(v).filter(k => !SKIP.has(k) && k[0] !== '_').sort().map(k => k + ':' + canon(v[k], depth + 1)).join(',') + '}';
}
const listHash = L => { let h = 2166136261; for (const o of L) h = h32(h, canon(o) + ';'); return L.length + '/' + hex(h); };
// a function sampled over a grid of points
function mapHash(f, x0, x1, z0, z1, step) {
  let h = 2166136261, n = 0;
  for (let z = z0; z <= z1; z += step) { let row = ''; for (let x = x0; x <= x1; x += step) { row += f(x, z) + ','; n++; } h = h32(h, row); }
  return n + '/' + hex(h);
}

// the fingerprint test/fingerprint.mjs takes in the browser, for the buildings with lo < x0 <= hi
function fingerprint(g, lo, hi) {
  const C = g.City;
  let h = 0, n = 0;
  for (const b of C.bldg) { if (!(b.x0 > lo && b.x0 <= hi)) continue; n++; h = (h * 31 + Math.round(b.x0 * 10) * 7 + Math.round(b.z1 * 10) * 13 + Math.round(b.h * 10)) % 1000000007; }
  const shops = g.Shops.list.filter(s => { const x = s.b ? s.b.x0 : 0; return x > lo && x <= hi; }).map(s => s.kind).join(',');
  let sh = 0; for (let i = 0; i < shops.length; i++) sh = (sh * 31 + shops.charCodeAt(i)) % 1000000007;
  const groups = {};
  for (const t of C.trees) { if (!(t.x > lo && t.x <= hi)) continue; const k = t.kind + (t.far ? 'f' : ''); (groups[k] = groups[k] || []).push(Math.round(t.x) + ':' + Math.round(t.z)); }
  const tg = {};
  for (const k of Object.keys(groups).sort()) { const L = groups[k].sort(); let gh = 0; for (const s of L) for (let i = 0; i < s.length; i++) gh = (gh * 31 + s.charCodeAt(i)) % 1000000007; tg[k] = L.length + '/' + gh; }
  const houses = listHash(C.houses.filter(o => o.x0 > lo && o.x0 <= hi));
  return { n, h, shopsHash: sh, trees: tg, houses };
}

// ---------- the checks ----------
export function measure(g, ms) {
  const { City: C, P, HR, NX, NZ, W, H } = g;
  const SEA_Z = g.SEA_Z ?? H, BAY_X = g.BAY_X ?? W;
  const out = { pinned: {}, now: {}, checks: [] };
  const ok = (name, cond, info) => out.checks.push([name, !!cond, info]);
  // ----- pinned: the old city and V28's east side -----
  out.pinned.old = fingerprint(g, -Infinity, 14 * P);
  out.pinned.v28 = fingerprint(g, 14 * P, 18 * P);
  // ----- now: everything the layout made, and the functions sampled over the map -----
  const lists = {};
  for (const k of Object.keys(C).sort()) if (Array.isArray(C[k])) lists[k] = listHash(C[k]);
  lists.places = listHash(Object.keys(C.places).sort().map(k => [k, C.places[k]]));
  lists.shops = listHash(g.Shops.list);
  lists.atms = listHash(g.Money.atms || []);
  // (the camps: laid out the first time they're wanted, in the game; here, after the rest)
  if (g.Camps) { g.Camps.layout(); lists.camps = listHash(g.Camps.sites.map(c => ({ i: c.i, bi: c.b.bi, bj: c.b.bj, s: c.s, spots: c.spots, h: c.h, along: c.along, seed: c.seed }))); }
  out.now.lists = lists;
  const fx0 = -200, fx1 = W + 200, fz0 = -200, fz1 = H + 200;
  const nn = (x, z) => { const n = g.nearestNode(x, z); return n ? n[0] + ':' + n[1] : '-'; };
  out.now.maps = {
    onRoad: mapHash((x, z) => g.onRoad(x, z) ? 1 : 0, -70, W + 70, -70, H + 70, 1),
    nearestNode: mapHash(nn, fx0 + 1, fx1, fz0 + 1, fz1, 2),
    districtAt: mapHash(g.districtAt, fx0 + 1, fx1, fz0 + 1, fz1, 2),
    districtName: mapHash(g.districtName, fx0 + 1, fx1, fz0 + 1, fz1, 2),
    wealthAt: mapHash(g.wealthAt, fx0 + 1, fx1, fz0 + 1, fz1, 2),
    blockAt: mapHash((x, z) => C.blocks.indexOf(g.blockAt(x, z)), -21, W + 20, -21, H + 20, 2),
    groundHeight: mapHash((x, z) => Math.round(g.groundHeight(x, z) * 1000), -101, W + 100, -101, H + 200, 2),
    surfaceAt: mapHash((x, z) => { const s = g.surfaceAt(x, z); return Object.keys(g.SURF).find(k => g.SURF[k] === s) || '?'; }, -101, W + 100, -101, H + 200, 2),
    waterSurfaceAt: mapHash((x, z) => g.waterSurfaceAt(x, z), -101, W + 100, H - 101, H + 300, 2),
  };
  let nodes = '';
  for (let j = -2; j <= NZ + 2; j++) for (let i = -2; i <= NX + 2; i++) nodes += g.nodeValid(i, j) ? (g.nodeValid(i, j) && g.nodeNeighbors(i, j).map(n => n.join(':')).join('|')) + ';' : '.;';
  out.now.maps.nodes = hex(h32(2166136261, nodes));
  const pairs = [[[0, 0], [NX, NZ]], [[NX, 0], [0, NZ]], [[0, 5], [NX, 6]], [[4, 4], [6, 6]], [[5, 4], [5, 6]], [[15, 5], [17, 7]], [[16, 5], [16, 7]], [[2, 11], [13, 1]]];
  out.now.maps.routes = hex(h32(2166136261, pairs.map(([a, b]) => (g.gridRoute(a, b) || []).map(n => n.join(':')).join('>')).join(';')));
  // ----- per district: blocks, buildings and houses -----
  const per = {};
  const inBlk = (x, z) => C.blocks.find(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
  for (const b of C.blocks) { const e = per[b.d] = per[b.d] || [0, 0, 0]; e[0]++; }
  for (const o of C.bldg) { const b = inBlk((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2); if (b) per[b.d][1]++; }
  for (const o of C.houses) { const b = inBlk((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2); if (b) per[b.d][2]++; }
  out.now.districts = Object.fromEntries(Object.keys(per).sort().map(k => [k, per[k].join('/')]));
  out.now.counts = { blocks: C.blocks.length, bldg: C.bldg.length, houses: C.houses.length, boxes: C.boxes.length, circles: C.circles.length, lamps: C.lamps.length,
    trees: C.trees.length, small: C.small.length, parking: C.parking.length, shrubs: C.shrubs.length, shops: g.Shops.list.length };
  // ----- invariants -----
  // the land: a cell is water where DMAP has '~' (none before V65); a point is in the water if it's off the grid's
  // land (in a water cell, or out past the edge streets) and not on a street
  const cellLand = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && g.DMAP[j][i] !== '~';
  ok('every block on a land cell', C.blocks.every(b => cellLand(Math.floor((b.x0 + b.x1) / 2 / P), Math.floor((b.z0 + b.z1) / 2 / P))));
  const homeless = [...C.bldg, ...C.houses].filter(o => !inBlk((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2));
  ok('every building and house stands in a block', !homeless.length, homeless.slice(0, 5).map(o => [o.x0, o.z0]));
  const wet = [...C.bldg, ...C.houses].filter(o => { for (const [x, z] of [[o.x0, o.z0], [o.x1, o.z0], [o.x0, o.z1], [o.x1, o.z1]]) if (!cellLand(Math.floor(x / P), Math.floor(z / P))) return true; return false; });
  ok('nothing in the water (every corner of every building on a land cell)', !wet.length, wet.slice(0, 5).map(o => [o.x0, o.z0]));
  // the streets, from the crossings: a crossing's square, and the street between two linked crossings
  const roads = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    if (!g.nodeValid(i, j)) continue;
    roads.push([i * P - HR, i * P + HR, j * P - HR, j * P + HR]);
    for (const [a, b] of g.nodeNeighbors(i, j)) if (a > i || b > j) roads.push(a > i ? [i * P, a * P, j * P - HR, j * P + HR] : [i * P - HR, i * P + HR, j * P, b * P]);
  }
  const over = [...C.bldg, ...C.houses].filter(o => roads.some(r => o.x0 < r[1] && o.x1 > r[0] && o.z0 < r[3] && o.z1 > r[2]));
  ok('no building over a street', !over.length, over.slice(0, 5).map(o => [o.x0, o.z0, o.name]));
  const valid = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) if (g.nodeValid(i, j)) valid.push(i + ',' + j);
  const seen = new Set([valid[0]]), q = [valid[0].split(',').map(Number)];
  while (q.length) { const [i, j] = q.pop(); for (const n of g.nodeNeighbors(i, j)) { const k = n.join(','); if (!seen.has(k)) { seen.add(k); q.push(n); } } }
  ok('every crossing reachable from every other', seen.size === valid.length, { valid: valid.length, reached: seen.size });
  let bad = 0, first = null;
  for (let z = -300; z <= H + 300; z += 3) for (let x = -300; x <= W + 300; x += 3) { const n = g.nearestNode(x, z); if (!n || !g.nodeValid(n[0], n[1])) { bad++; first = first || [x, z, n]; } }
  ok('nearestNode always a valid crossing', !bad, { bad, first });
  const cpu = Object.values(ms).reduce((a, b) => a + b, 0);
  out.now.ms = ms;
  out.cpu = cpu;
  return out;
}

// ---------- what V64 gave (node test/layoutcheck.mjs --record rewrites this block) ----------
// EXPECT-BEGIN
const EXPECT = {"pinned":{"old":{"n":417, "h":363080766, "shopsHash":67343461, "trees":{"0":"446/928865340", "1":"251/837415506", "2":"83/913605930", "3":"597/39869748", "4":"121/983861115", "3f":"10/824156164"}, "houses":"182/42c49700"}, "v28":{"n":58, "h":995193764, "shopsHash":562430077, "trees":{"0":"106/686737020", "1":"53/305897982", "2":"15/571396171", "3":"176/847190558", "4":"41/681037443"}, "houses":"46/10f40b6b"}}, "now":{"lists":{"beacons":"69/77c1c322", "bldg":"1527/700cbb51", "blockGround":"864/0c34fe8a", "blocks":"639/4e703dc9", "bougs":"261/3736580d", "boxes":"46736/19a74905", "chimneys":"37/b0255ebf", "circles":"18461/d1d3ab96", "containers":"1606/947d831d", "courts":"10/5ff5fc52", "cranes":"25/0ab2b295", "cyls":"439/e31bf898", "details":"2736/bfcbc6c8", "driveThrus":"1/098f5434", "drives":"22/30eb3032", "fences":"1422/199f4abf", "gardenWalls":"180/ae2e31a7", "gates":"279/a629dabe", "houses":"712/44f82815", "junk":"266/c0039a8d", "lamps":"5378/749e8330", "lots":"37/60896f92", "markets":"1/2eb3385c", "parking":"5303/1f320284", "poles":"0/811c9dc5", "pools":"295/5bd7617d", "races":"3/8648beb9", "ramps":"8/5aeefe6c", "richShrubs":"1793/52020b41", "shrubs":"5294/0d7b460c", "slabs":"321/6f5a83ad", "small":"4840/45743e7e", "stations":"7/3ff7dd99", "tanks":"56/37e8c272", "tapes":"12/c1373525", "trees":"4126/fbb98c0b", "places":"28/db8c68f5", "shops":"6539/37d882ae", "atms":"32/c8ac8366", "camps":"10/77af2b1a"}, "maps":{"onRoad":"6226281/d5671bb9", "nearestNode":"1902400/53d0483d", "districtAt":"1902400/4ba5b525", "districtName":"1902400/85f65efe", "wealthAt":"1902400/ca64fd45", "blockAt":"1433241/b519ff85", "groundHeight":"1712051/5d108daa", "surfaceAt":"1712051/68c6d1c5", "waterSurfaceAt":"309741/dd54ed20", "nodes":"9872ebe5", "routes":"161aad78"}, "districts":{"D":"52/112/0", "G":"2/0/0", "I":"98/98/0", "K":"101/101/0", "L":"71/217/261", "N":"107/0/451", "O":"121/876/0", "S":"87/123/0"}, "counts":{"blocks":639, "bldg":1527, "houses":712, "boxes":46736, "circles":18461, "lamps":5378, "trees":4126, "small":4840, "parking":5303, "shrubs":5294, "shops":6539}}, "cpu":1613};
// EXPECT-END

// ---------- run ----------
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const t0 = performance.now(), c0 = process.cpuUsage();
  const g = loadGame();
  const tLoad = performance.now() - t0;
  const ms = runLayout(g);
  const r = measure(g, ms);
  const cTot = process.cpuUsage(c0), wall = performance.now() - t0;
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  for (const [name, cond, info] of r.checks) ok(name, cond, info);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const diff = (a, b, path = '') => {
    const o = [];
    if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o.push(...diff(a[k], b[k], path + '.' + k)); return o; }
    return same(a, b) ? [] : [path + ': ' + JSON.stringify(b) + ' -> ' + JSON.stringify(a)];
  };
  if (args.includes('--record')) {
    // (the block between the two marker lines, each a whole line of its own)
    const file = new URL(import.meta.url).pathname, text = readFileSync(file, 'utf8');
    const keep = EXPECT && EXPECT.pinned && !args.includes('--record-pinned') ? EXPECT.pinned : r.pinned;
    const rec = { pinned: keep, now: { ...r.now, ms: undefined }, cpu: r.cpu };
    const B = '// EXPECT-' + 'BEGIN', E = '// EXPECT-' + 'END';
    const at = text.indexOf('\n' + B + '\n'), end = text.indexOf('\n' + E + '\n');
    if (at < 0 || end < at) throw new Error('layoutcheck: the EXPECT markers are missing');
    const block = '\nconst EXPECT = ' + JSON.stringify(rec).replace(/,"/g, ', "') + ';';
    writeFileSync(file, text.slice(0, at + B.length + 1) + block + text.slice(end));
    console.log('recorded' + (keep === r.pinned ? ' (the pinned hashes too)' : ' (the pinned hashes kept)'));
  } else if (EXPECT) {
    // (the time is compared, not pinned: more than twice V64's layout CPU time is a failure)
    ok('the old city as on V64 (x0 <= 14P)', same(r.pinned.old, EXPECT.pinned.old), diff(r.pinned.old, EXPECT.pinned.old));
    ok("V28's east side as on V64 (14P < x0 <= 18P)", same(r.pinned.v28, EXPECT.pinned.v28), diff(r.pinned.v28, EXPECT.pinned.v28));
    ok('the whole layout as recorded (every list)', same(r.now.lists, EXPECT.now.lists), diff(r.now.lists, EXPECT.now.lists));
    ok('streets, districts and ground as recorded (sampled over the map)', same(r.now.maps, EXPECT.now.maps), diff(r.now.maps, EXPECT.now.maps));
    ok('blocks, buildings and houses per district as recorded', same(r.now.districts, EXPECT.now.districts), diff(r.now.districts, EXPECT.now.districts));
    ok('counts as recorded', same(r.now.counts, EXPECT.now.counts), diff(r.now.counts, EXPECT.now.counts));
    ok('layout time within twice the recorded', r.cpu < EXPECT.cpu * 2 + 200, { cpu: r.cpu, recorded: EXPECT.cpu });
  } else console.log('(nothing recorded yet: node test/layoutcheck.mjs --record)');
  if (args.includes('--json')) console.log(JSON.stringify(r, null, 1));
  console.log('LAYOUT', JSON.stringify({ steps: r.now.ms, layoutCpu: r.cpu, loadMs: Math.round(tLoad), totalCpu: Math.round((cTot.user + cTot.system) / 1000), wallMs: Math.round(wall) }));
  console.log('FINGERPRINT', JSON.stringify({ n: r.pinned.old.n, h: r.pinned.old.h, shopsHash: r.pinned.old.shopsHash, trees: r.pinned.old.trees }));
  console.log('FINGERPRINT28', JSON.stringify({ n: r.pinned.v28.n, h: r.pinned.v28.h, shopsHash: r.pinned.v28.shopsHash, trees: r.pinned.v28.trees }));
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  process.exitCode = checks.every(c => c[1]) ? 0 : 1;
}
