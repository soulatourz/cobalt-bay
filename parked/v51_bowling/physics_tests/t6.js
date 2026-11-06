const { BWP, BowlPhys } = require('./load.js');
for (let rep = 0; rep < 3; rep++) {
  const L = BowlPhys.lane();
  const dir = 0.0115 + (Math.random() - 0.5) * 0.002;
  const s = BowlPhys.spin(30, 0.45, 0, 1, dir);
  BowlPhys.release(L, { x: 0.22, y: BWP.ballR, z: 0.35, vx: Math.sin(dir) * 8.6, vz: Math.cos(dir) * 8.6, ...s });
  let n = 0;
  while (n < 600 * 10) { BowlPhys.sub(L, BWP.dt); n++; if (L.hitT > 0 && Math.abs(L.t - L.hitT - 3) < 1e-3 || Math.abs(L.t - L.hitT - 5) < 1e-3) {
    console.log(`rep ${rep} t-hit=${(L.t - L.hitT).toFixed(1)} ball ${L.ball.st}`);
    L.pins.forEach((p, i) => { if (!p.sleep && !p.out) console.log(`  pin ${i + 1} (${p.x.toFixed(2)},${p.y.toFixed(3)},${p.z.toFixed(2)}) v ${Math.hypot(p.vx, p.vy, p.vz).toFixed(3)} w ${Math.hypot(p.wx, p.wy, p.wz).toFixed(2)} ax ${p.R[4].toFixed(2)} still ${p.still.toFixed(2)}`); });
  } if (BowlPhys.settled(L)) { console.log(`rep ${rep} settled at t-hit ${(L.t - L.hitT).toFixed(1)}`); break; } }
}
