const { BWP, BowlPhys } = require('./load.js');
const L = BowlPhys.lane();
const s = BowlPhys.spin(25, 0, 0, 1, 0);
BowlPhys.release(L, { x: 0, y: BWP.ballR, z: 0.35, vx: 0, vz: 8, ...s });
const sub = BowlPhys.sub.bind(BowlPhys);
const hist = L.pins.map(() => []);
let done = new Set();
BowlPhys.sub = function (L, h) {
  sub(L, h);
  L.pins.forEach((p, i) => {
    const cs = []; for (let k = 0; k < L.nc; k++) { const c = L.C[k]; if ((c.a === p || c.b === p) && c.jn > 0.001) cs.push(`k${c.kind}${c.b ? (c.b === p ? '<-' + c.a.kind + c.a.i : '->' + c.b.kind + c.b.i) : ''} n(${c.nx.toFixed(2)},${c.ny.toFixed(2)},${c.nz.toFixed(2)}) pen${(c.pen * 1000).toFixed(1)} jn${c.jn.toFixed(3)} tgt${c.tgt.toFixed(2)}`); }
    hist[i].push(`t=${L.t.toFixed(4)} pos(${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}) v(${p.vx.toFixed(2)},${p.vy.toFixed(2)},${p.vz.toFixed(2)}) w(${p.wx.toFixed(1)},${p.wy.toFixed(1)},${p.wz.toFixed(1)}) ax${p.R[4].toFixed(2)} | ${cs.join(' ; ')}`);
    if (hist[i].length > 40) hist[i].shift();
    if (p.vy > 3 && !done.has(i)) { done.add(i); console.log('=== pin', i + 1); console.log(hist[i].join('\n')); }
  });
};
let t = 0; while (t < 5 && done.size < 2) { BowlPhys.step(L, 1 / 60); t += 1 / 60; }
