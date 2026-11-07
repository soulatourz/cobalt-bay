// ---------- the bigger city: four new columns to the east (Crescent Hill, Eastgate and its stadium, Harbor Point,
// the new docks), and the old city unchanged ----------
export async function eastside({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const cam = async (name, hour, c, l) => {
    await ev(([hour, c, l]) => { const cb = window.__cb; cb.Time.hour = hour; cb.Game.frame(1 / 30); cb.Game.frame(1 / 30); cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [hour, c, l]);
    await shot(name);
  };
  const where = () => ev(() => { const P = window.__cb.Player; return { x: +P.x.toFixed(1), z: +P.z.toFixed(1), st: P.state }; });
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 15; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  // ----- the old city: the same buildings in the same places (a fingerprint to compare with the last version) -----
  const fp = await ev(() => {
    const cb = window.__cb, C = cb.City, P = 80;
    let h = 0, n = 0;
    for (const b of C.bldg) { if (b.x0 > 14 * P) continue; n++; h = (h * 31 + Math.round(b.x0 * 10) * 7 + Math.round(b.z1 * 10) * 13 + Math.round(b.h * 10)) % 1000000007; }
    const shops = cb.Shops.list.filter(s => s.x0 === undefined || true).length;
    return { n, h, shops, blocks: C.blocks.length, east: C.blocks.filter(b => b.east).length, eastBldg: C.bldg.filter(b => b.x0 > 14 * P).length };
  });
  console.log('FINGERPRINT', JSON.stringify(fp));
  ok('four new columns of blocks with buildings in them', fp.east >= 40 && fp.eastBldg >= 50, fp);
  // ----- the map -----
  await ev(() => { window.__cb.Game.openMap(); });
  await step(0.3);
  await shot('map');
  await ev(() => { window.__cb.Game.closeMap ? window.__cb.Game.closeMap() : (window.__cb.Game.state = 'play'); });
  await step(0.3);
  // ----- Eastgate: the street, the district's name on the HUD -----
  await tp(16 * 80 - 10, 3.5 * 80, 0);
  for (let i = 0; i < 6; i++) await step(0.5);
  const dn = await ev(() => document.querySelector('#district, .district') ? document.querySelector('#district, .district').textContent : window.__cb.HUD.lastDistrict || '');
  let life = null;
  for (let i = 0; i < 12; i++) {
    life = await ev(() => { const cb = window.__cb, P = cb.Player; let peds = 0, cars = 0; for (const p of cb.Peds.list) if (!p.removed && Math.hypot(p.x - P.x, p.z - P.z) < 90) peds++; for (const v of cb.Vehicles.list) if (!v.removed && Math.hypot(v.x - P.x, v.z - P.z) < 150) cars++; return { peds, cars, name: cb.districtName ? cb.districtName(P.x, P.z) : null }; });
    if (life.peds >= 4 && life.cars >= 2) break;
    await step(1);
  }
  ok('people and traffic in Eastgate', life.peds >= 4 && life.cars >= 2, { life, dn });
  await shot('eastgate-street');
  await cam('eastgate-skyline', 16.5, [1095, 40, 330], [1300, 60, 250]);
  // ----- the stadium: from outside, in through the south tunnel, out on the pitch -----
  const S = await ev(() => { const S = window.__cb.STADIUM; return { cx: S.cx, cz: S.cz, hz: S.in.hz, depth: S.depth }; });
  await cam('stadium-air', 15, [S.cx + 40, 230, S.cz + 95], [S.cx, 0, S.cz]);
  await cam('stadium-south', 17, [S.cx + 18, 4, S.cz + S.hz + S.depth + 24], [S.cx, 10, S.cz]);
  await cam('stadium-tunnel', 17, [S.cx + 1, 1.7, S.cz + S.hz + S.depth + 12], [S.cx, 1.5, S.cz]);
  await tp(S.cx, S.cz + S.hz + S.depth + 6, Math.PI);
  for (let i = 0; i < 16; i++) { await step(0.5, ['KeyW']); const w = await where(); if (w.z < S.cz + 5) break; }
  const w1 = await where();
  ok('walk in through the south tunnel and out onto the pitch', w1.z < S.cz + S.hz - 2 && Math.abs(w1.x - S.cx) < 6, w1);
  await cam('stadium-inside', 15.5, [S.cx - 30, 3, S.cz + 18], [S.cx + 10, 8, S.cz - 25]);
  await cam('stadium-night', 21.5, [S.cx + 25, 12, S.cz + 30], [S.cx - 10, 6, S.cz - 10]);
  // can't walk through the stands
  await tp(S.cx + 20, S.cz + S.hz + S.depth + 6, Math.PI);
  for (let i = 0; i < 8; i++) await step(0.5, ['KeyW']);
  const w2 = await where();
  ok('the stands are solid outside the tunnels', w2.z > S.cz + S.hz + 2, w2);
  // ----- Crescent Hill, Harbor Point, the new quay -----
  await cam('crescent-hill', 16, [15.2 * 80, 30, 2.8 * 80], [16.2 * 80, 0, 1 * 80]);
  await cam('harbor-point', 17.5, [14.6 * 80, 22, 11.8 * 80], [15.2 * 80, 4, 9.6 * 80]);
  // (V66: the east quay moved out with the grid; this looks at it where it is now)
  const cbW = await ev(() => window.__cb.W);
  await cam('new-quay', 17.5, [cbW + 60, 30, 10.5 * 80], [cbW + 10, 5, 9 * 80]);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
