const { BWP, BowlPhys } = require('./load.js');
const L = BowlPhys.lane();
const s = BowlPhys.spin(25, 0, 0, 1, 0);
BowlPhys.release(L, { x: 0, y: BWP.ballR, z: 0.35, vx: 0, vz: 8, ...s });
// wrap sub to detect big vertical velocity jumps
const sub = BowlPhys.sub.bind(BowlPhys);
let n = 0, reported = 0;
BowlPhys.sub = function (L, h) {
  const before = L.pins.map(p => [p.vy, p.wx, p.wy, p.wz, p.sleep]);
  sub(L, h); n++;
  L.pins.forEach((p, i) => {
    const dv = p.vy - before[i][0];
    if (!p.sleep && dv > 2.5 && reported < 6) {
      reported++;
      console.log(`t=${L.t.toFixed(4)} pin ${i + 1} vy ${before[i][0].toFixed(2)} -> ${p.vy.toFixed(2)} pos (${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}) axisY ${p.R[4].toFixed(2)} wasSleep ${before[i][4]}`);
      for (let k = 0; k < L.nc; k++) { const c = L.C[k]; if (c.a === p || c.b === p) console.log(`   contact kind ${c.kind} a=${c.a.kind}${c.a.i} b=${c.b ? c.b.kind + c.b.i : 'static'} n=(${c.nx.toFixed(2)},${c.ny.toFixed(2)},${c.nz.toFixed(2)}) pen=${c.pen.toFixed(4)} jn=${c.jn.toFixed(3)} tgt=${c.tgt.toFixed(2)} p=(${c.px.toFixed(3)},${c.py.toFixed(3)},${c.pz.toFixed(3)})`); }
    }
  });
};
let t = 0; while (t < 4) { BowlPhys.step(L, 1 / 60); t += 1 / 60; }
