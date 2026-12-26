// ---------- the street furniture up close (for looking at): the nearest hydrant and trash can, by day ----------
// node test/play.mjs propview
export async function propview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 11; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const st = await ev(() => { const cb = window.__cb, R = cb.RealProp; return { hydrant: !!R.geo.hydrant, bin: !!R.geo.bin, nH: cb.City.small.filter(s => s.kind === 'hydrant').length, nB: cb.City.small.filter(s => s.kind === 'bin').length, hH: R.geo.hydrant ? +(R.geo.hydrant.boundingBox.max.y).toFixed(2) : 0, hB: R.geo.bin ? +(R.geo.bin.boundingBox.max.y).toFixed(2) : 0 }; });
  ok('the hydrant and trash can models load, at a real size', st.hydrant && st.bin && st.hH > 0.5 && st.hH < 1.2 && st.hB > 0.6 && st.hB < 1.3, st);
  const pl = await ev(() => { const cb = window.__cb, R = cb.RealProp, n = k => cb.City.small.filter(s => s.kind === k).length; return { placed: R.placedN, onWalls: R.wallN, ac: n('ac'), acOld: n('acOld'), ubox: n('ubox'), geo: ['ac', 'acOld', 'ubox'].map(k => !!R.geo[k]) }; });
  ok('air-conditioners by the houses and utility cabinets on the sidewalks are placed, and their models load', pl.ac > 200 && pl.ubox > 40 && pl.onWalls > 300 && pl.geo.every(Boolean), pl);
  for (const kind of ['hydrant', 'bin', 'ac', 'acOld', 'ubox']) {
    const at = await ev((kind) => { const cb = window.__cb; const s = cb.City.small.filter(q => q.kind === kind && q.alive !== false).sort((a, b) => Math.hypot(a.x - 700, a.z - 450) - Math.hypot(b.x - 700, b.z - 450))[0]; if (!s) return null; cb.Player.place(s.x + 3, s.z + 3, 0); cb.camera.position.set(s.x + 3, s.base + 1.6, s.z + 3); return [s.x, s.z]; }, kind);
    if (!at) continue;
    await step(1.5);
    const shown = await ev(([kind, x, z]) => { const cb = window.__cb, R = cb.RealProp; const s = cb.City.small.find(q => q.kind === kind && q.x === x && q.z === z); const a = s.mesh.instanceMatrix.array; return { n: R.near[kind] ? R.near[kind].count : -1, hidden: Math.abs(a[s.i * 16]) + Math.abs(a[s.i * 16 + 5]) < 1e-6, inSet: R.shown[kind].has(s), others: cb.City.small.filter(q => Math.hypot(q.x - x, q.z - z) < 1.5).map(q => q.kind) }; }, [kind, at[0], at[1]]);
    ok(`close by, ${kind}s are drawn as the model (the code-built one hidden)`, shown.n > 0 && shown.n <= 48 && shown.hidden && shown.inSet, shown);
    for (const [nm, d, y] of [['near', 1.6, 0.9], ['street', 5, 1.6]]) {
      await ev(([x, z, d, y]) => { const cb = window.__cb, c = cb.camera; cb.CameraRig.update = () => {}; const g = cb.groundHeight(x, z); c.position.set(x + d * 0.8, g + y, z + d * 0.6); c.lookAt(x, g + 0.45, z); c.updateMatrixWorld(); }, [at[0], at[1], d, y]);
      await shot(`${kind}-${nm}`);
    }
  }
  // an apartment wall with air-conditioners under its windows, from across the street
  const wa = await ev(() => { const cb = window.__cb; const all = cb.City.small.filter(q => q.wall && (q.kind === 'ac' || q.kind === 'acOld'));
    // (one low on a wall that faces a street: the camera out in the road, across from it)
    const ws = all.filter(q => q.base < 9 && cb.onRoad(q.x + Math.sin(q.rot) * 13, q.z + Math.cos(q.rot) * 13)).sort((a, b) => Math.hypot(a.x - 700, a.z - 700) - Math.hypot(b.x - 700, b.z - 700)); const s = ws[0]; if (!s) return null; const nx = Math.sin(s.rot), nz = Math.cos(s.rot); const cx = s.x + nx * 13 + nz * 5, cz = s.z + nz * 13 - nx * 5; cb.Player.place(cx, cz, 0); const c = cb.camera; c.position.set(cx, cb.groundHeight(cx, cz) + 1.7, cz); c.lookAt(s.x, s.base + 0.5, s.z); c.updateMatrixWorld(); return { x: +s.x.toFixed(1), z: +s.z.toFixed(1), y: +s.base.toFixed(2), n: all.length }; });
  if (wa) { await step(1.5); await shot('ac-on-wall'); ok('air-conditioners hang on the apartment walls', wa.y > 2 && wa.n > 300, wa); }
  await ev(() => { const h = document.getElementById('hud'); if (h) h.style.display = ''; });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
