const { BWP, BowlPhys, PIN_SPOTS } = require('./load.js');
// one shot: release at x0 (board), aim angle, speed, rev, axis rotation
function shot(o, verbose) {
  const L = BowlPhys.lane();
  const dir = o.dir, v = o.v;
  const s = BowlPhys.spin(o.rev, o.rot, o.tilt || 0, 1, dir);
  BowlPhys.release(L, { x: o.x, y: BWP.ballR, z: 0.35, vx: Math.sin(dir) * v, vz: Math.cos(dir) * v, ...s });
  let t = 0, path = [], atHead = null;
  const t0 = Date.now();
  while (!BowlPhys.settled(L) && t < 15) {
    BowlPhys.step(L, 1 / 60); t += 1 / 60;
    const B = L.ball;
    if (verbose && Math.round(t * 60) % 15 === 0) path.push(`${t.toFixed(2)} z=${B.z.toFixed(2)} x=${B.x.toFixed(3)} v=${Math.hypot(B.vx, B.vz).toFixed(2)} slip=${Math.hypot(B.vx + BWP.ballR * B.wz, B.vz - BWP.ballR * B.wx).toFixed(2)} st=${B.st}`);
    if (!atHead && B.z > BWP.head - 0.25) atHead = { x: B.x, ang: Math.atan2(B.vx, B.vz) * 180 / Math.PI, v: Math.hypot(B.vx, B.vz), t };
  }
  const ms = Date.now() - t0;
  const up = BowlPhys.up(L);
  const left = up.map((u, i) => u ? i + 1 : 0).filter(Boolean);
  if (verbose) console.log(path.join('\n'));
  return { left, atHead, t: t.toFixed(1), ms };
}
const r = shot({ x: 0, dir: 0, v: 8, rev: 25, rot: 0 }, true);
console.log('straight at the head pin:', JSON.stringify(r));
const r2 = shot({ x: 0.3, dir: -0.012, v: 8.3, rev: 32, rot: 0.8 }, true);
console.log('hook:', JSON.stringify(r2));
