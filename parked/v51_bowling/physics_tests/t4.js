const { BWP, BowlPhys } = require('./load.js');
const L = BowlPhys.lane();
const s = BowlPhys.spin(25, 0, 0, 1, 0);
BowlPhys.release(L, { x: 0, y: BWP.ballR, z: 0.35, vx: 0, vz: 8, ...s });
const sub = BowlPhys.sub.bind(BowlPhys);
let last = -1;
BowlPhys.sub = function (L, h) {
  const p = L.pins[9], vy0 = p.vy, y0 = p.y;
  sub(L, h);
  if (L.t > 3.0 && L.t < 3.3 && Math.floor(L.t * 200) !== last) {
    last = Math.floor(L.t * 200);
    const cs = []; for (let k = 0; k < L.nc; k++) { const c = L.C[k]; if (c.a === p || c.b === p) cs.push(`k${c.kind}${c.b ? (c.b === p ? '<-' + c.a.kind + c.a.i : '->' + c.b.kind + c.b.i) : ''} n(${c.nx.toFixed(1)},${c.ny.toFixed(1)},${c.nz.toFixed(1)}) pen${(c.pen * 1000).toFixed(1)} jn${c.jn.toFixed(2)}`); }
    console.log(`t=${L.t.toFixed(3)} y=${p.y.toFixed(3)} vy=${p.vy.toFixed(2)} v=(${p.vx.toFixed(2)},${p.vz.toFixed(2)}) w=${Math.hypot(p.wx, p.wy, p.wz).toFixed(1)} ax=${p.R[4].toFixed(2)} | ${cs.join(' ; ')}`);
  }
};
let t = 0; while (t < 3.4) { BowlPhys.step(L, 1 / 60); t += 1 / 60; }
