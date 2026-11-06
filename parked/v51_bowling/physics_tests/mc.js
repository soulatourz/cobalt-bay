const { BWP, BowlPhys } = require('./load.js');
// where the ball gets to at the head pin for a release (no pins: a dry run of the path)
function path(o) {
  const L = BowlPhys.lane(); L.pins.forEach(p => { p.out = true; });
  const s = BowlPhys.spin(o.rev, o.rot, 0, 1, o.dir);
  BowlPhys.release(L, { x: o.x, y: BWP.ballR, z: 0.35, vx: Math.sin(o.dir) * o.v, vz: Math.cos(o.dir) * o.v, ...s });
  for (let n = 0; n < 6000; n++) { BowlPhys.sub(L, BWP.dt); const B = L.ball; if (B.z >= BWP.head) return { x: B.x, ang: Math.atan2(B.vx, B.vz) * 180 / Math.PI, v: Math.hypot(B.vx, B.vz), st: B.st }; if (B.st !== 'lane') return { x: B.x, st: B.st }; }
}
function aim(o, target) {
  let lo = -0.08, hi = 0.08;
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2, r = path({ ...o, dir: m }); const x = r.st === 'lane' ? r.x : r.x; if (x > target) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
function shot(o) {
  const L = BowlPhys.lane();
  const s = BowlPhys.spin(o.rev, o.rot, 0, 1, o.dir);
  BowlPhys.release(L, { x: o.x, y: BWP.ballR, z: 0.35, vx: Math.sin(o.dir) * o.v, vz: Math.cos(o.dir) * o.v, ...s });
  let n = 0; while (!BowlPhys.settled(L) && n < 600 * 12) { BowlPhys.sub(L, BWP.dt); n++; }
  return { left: BowlPhys.up(L).map((u, i) => u ? i + 1 : 0).filter(Boolean), t: n / 600 };
}
const spins = { straight: { x: 0.08, rev: 24, rot: 0.08 }, medium: { x: 0.22, rev: 30, rot: 0.45 }, big: { x: 0.36, rev: 34, rot: 0.75 } };
const which = process.argv[2] || 'medium', v = +(process.argv[3] || 8.6);
const sp = spins[which];
const t0 = Date.now();
for (const tx of [-0.02, 0.02, 0.045, 0.066, 0.085, 0.11, 0.14]) {
  const dir = aim({ ...sp, v }, tx), ph = path({ ...sp, v, dir });
  const res = {}; let strikes = 0, N = 24, pins = 0, tt = 0;
  for (let k = 0; k < N; k++) {
    // a little scatter in the line (a few hundredths of a degree) and the speed
    const r = shot({ ...sp, v: v + (Math.random() - 0.5) * 0.2, dir: dir + (Math.random() - 0.5) * 0.0016 });
    const key = r.left.length ? r.left.join('-') : 'X'; res[key] = (res[key] || 0) + 1; if (!r.left.length) strikes++; pins += 10 - r.left.length; tt += r.t;
  }
  const top = Object.entries(res).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k}:${n}`).join(' ');
  console.log(`${which} v${v} target x ${tx.toFixed(3)} (dir ${(dir * 180 / Math.PI).toFixed(2)}°) entry ${ph.ang.toFixed(1)}° at ${ph.v.toFixed(2)} m/s: strikes ${strikes}/${N}, pins ${(pins / N).toFixed(1)}, settle ${(tt / N).toFixed(1)}s | ${top}`);
}
console.log('ms', Date.now() - t0);
