const { BWP, BowlPhys, PIN_SPOTS } = require('./load.js');
function shot(o) {
  const L = BowlPhys.lane();
  const s = BowlPhys.spin(o.rev, o.rot, o.tilt || 0, 1, o.dir);
  BowlPhys.release(L, { x: o.x, y: BWP.ballR, z: 0.35, vx: Math.sin(o.dir) * o.v, vz: Math.cos(o.dir) * o.v, ...s });
  let t = 0; const maxY = new Array(10).fill(0), fellT = new Array(10).fill(-1), first = new Array(10).fill(-1);
  let atHead = null;
  while (t < 8) {
    BowlPhys.step(L, 1 / 60); t += 1 / 60;
    L.pins.forEach((p, i) => { if (p.y > maxY[i]) maxY[i] = p.y; if (fellT[i] < 0 && p.R[4] < 0.7) fellT[i] = +t.toFixed(2); if (first[i] < 0 && !p.sleep) first[i] = +t.toFixed(2); });
    const B = L.ball; if (!atHead && B.z > BWP.head - 0.25) atHead = { x: +B.x.toFixed(3), ang: +(Math.atan2(B.vx, B.vz) * 180 / Math.PI).toFixed(1), v: +Math.hypot(B.vx, B.vz).toFixed(2), t: +t.toFixed(2) };
    if (BowlPhys.settled(L)) break;
  }
  console.log('at head', JSON.stringify(atHead), 'settled', BowlPhys.settled(L), 't', t.toFixed(2));
  L.pins.forEach((p, i) => console.log(`pin ${i + 1}: woke ${first[i]} fell ${fellT[i]} maxY ${maxY[i].toFixed(2)} end (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}) up ${BowlPhys.standing(p)} sleep ${p.sleep} out ${p.out} v ${Math.hypot(p.vx, p.vy, p.vz).toFixed(2)} w ${Math.hypot(p.wx, p.wy, p.wz).toFixed(2)}`));
  return L;
}
shot({ x: 0, dir: 0, v: 8, rev: 25, rot: 0 });
