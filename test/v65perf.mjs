// ---------- V65 phase 3: the performance groundwork, measured (node test/play.mjs v65perf) ----------
// One run does everything, so two builds can be compared without many browser runs:
//  - what the city-wide meshes are (instanced and merged), and how the boot went (window.__cbBootT);
//  - pinned views with the people and cars hidden (the same picture from both builds, to compare pixel by pixel),
//    with what each view costs to draw: draw calls and triangles (exact) and the time of a frame drawn (noisy);
//  - the frame time of the game's own update at the perf spot (as `perf` does), people and cars about;
//  - a lamp knocked over: what redrawing the street-light map costs.
// ONLY=downtown,night limits the views; SHOTS=0 skips the screenshots.
export async function v65perf({ ev, shot, step, tp }) {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const shots = process.env.SHOTS !== '0';
  // ----- the boot, and the city-wide meshes -----
  const probe = await ev(() => {
    const cb = window.__cb, S = cb.scene, out = { inst: [], merged: [], boot: window.__cbBootT || null };
    const tri = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
    const key = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; let k = ''; try { k = m.customProgramCacheKey ? String(m.customProgramCacheKey()) : ''; } catch (e) { /* */ } return (o.name || '') + '|' + m.type.replace('Material', '') + '|' + k.slice(0, 32); };
    const b = new cb.THREE.Box3();
    S.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.isInstancedMesh) {
        if (o.count < 50) return;
        b.makeEmpty(); const a = o.instanceMatrix.array;
        for (let i = 0; i < o.count; i++) b.expandByPoint(new cb.THREE.Vector3(a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14]));
        const ext = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
        if (ext < 300) return;
        out.inst.push({ name: key(o), n: o.count, tri: tri(o.geometry), fc: o.frustumCulled, vis: o.visible, cast: o.castShadow, ext: Math.round(ext) });
      } else {
        if (o.geometry.isInstancedBufferGeometry) return;
        b.setFromObject(o);
        const ext = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
        if (ext < 300 || !isFinite(ext)) return;
        out.merged.push({ name: key(o), tri: Math.round(tri(o.geometry)), ext: Math.round(ext), cast: o.castShadow, vis: o.visible, fc: o.frustumCulled });
      }
    });
    out.inst.sort((p, q) => q.n * q.tri - p.n * p.tri);
    out.merged.sort((p, q) => q.tri - p.tri);
    out.instTris = out.inst.reduce((s, m) => s + m.n * m.tri, 0);
    out.mergedTris = out.merged.reduce((s, m) => s + m.tri, 0);
    out.buildingMeshes = (cb.World.buildingMeshes || []).length;
    out.slabs = cb.City.slabs.length; out.parking = cb.City.parking.length; out.shops = cb.Shops.list.length; out.lamps = cb.City.lamps.length; out.signals = cb.Signals.list.length;
    return out;
  });
  console.log('BOOT', JSON.stringify(probe.boot));
  console.log('PROBE', JSON.stringify({ instTris: probe.instTris, mergedTris: probe.mergedTris, buildingMeshes: probe.buildingMeshes, slabs: probe.slabs, parking: probe.parking, shops: probe.shops, lamps: probe.lamps, signals: probe.signals }));
  for (const m of probe.inst) console.log('INST', JSON.stringify(m));
  for (const m of probe.merged) console.log('MERGED', JSON.stringify(m));

  // ----- pinned views -----
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; document.getElementById('hud').hidden = true; });
  const spots = [
    { name: 'downtown', hour: 15, focus: [643, 380], cam: [641, 4.5, 470], at: [641, 10, 250] },
    { name: 'park', hour: 15, focus: [470, 470], cam: [478, 3.5, 478], at: [380, 3, 380] },
    { name: 'beach', hour: 16.5, focus: [430, 980], cam: [420, 2.6, 984], at: [900, 3, 1010] },
    { name: 'aerial', hour: 15, focus: [420, 820], cam: [-250, 330, 1250], at: [700, 0, 400] },
    { name: 'hills', hour: 11, focus: [700, 120], cam: [380, 120, -150], at: [900, 0, 600] },
    { name: 'night', hour: 22.5, focus: [300, 800], cam: [260, 5.5, 803.2], at: [700, 3, 803.2] },
    { name: 'night-aerial', hour: 22.5, focus: [640, 700], cam: [640, 260, 1100], at: [640, 0, 420] },
  ].filter(s => !only || only.includes(s.name));
  for (const s of spots) {
    await ev((h) => { window.__cb.Time.hour = h; }, s.hour);
    await tp(s.focus[0], s.focus[1], 0);
    await step(2);
    // the camera where we want it; every shadow map placed round it; the people and cars out of the picture
    const r = await ev(([c, a]) => {
      const cb = window.__cb, cam = cb.camera, R = cb.renderer, gl = R.getContext();
      cam.position.set(c[0], c[1], c[2]); cam.lookAt(a[0], a[1], a[2]); cam.updateMatrixWorld();
      for (const k of cb.Cascades.list) k.light.shadow.needsUpdate = true;
      cb.Cascades.update({ x: c[0], y: 0, z: c[2] }, cb.Time.dirVec);
      for (const v of cb.Vehicles.list) if (v.group) v.group.visible = false;
      const H = cb.Humans; if (!H._cull0) H._cull0 = H.cull;
      H.cull = function () { for (const P of this.partList || []) P.mesh.visible = false; };
      // everything drawn in a frame (shadow maps, the view, the post passes)
      R.info.autoReset = false; R.info.reset(); cb.draw(); gl.finish();
      const all = { calls: R.info.render.calls, tris: R.info.render.triangles };
      R.info.autoReset = true;
      // the main view alone
      if (cb.Cull.view) cb.Cull.view(cam); else cb.Cull.reset();
      R.setRenderTarget(null); R.render(cb.scene, cam); gl.finish();
      const main = { calls: R.info.render.calls, tris: R.info.render.triangles };
      // the time of a whole frame drawn (median of 7)
      const t = [];
      for (let i = 0; i < 7; i++) { const t0 = performance.now(); cb.draw(); gl.finish(); t.push(performance.now() - t0); }
      t.sort((p, q) => p - q);
      const stats = cb.Cull.stats ? cb.Cull.stats() : null;
      return { all, main, ms: +t[3].toFixed(1), msMin: +t[0].toFixed(1), stats };
    }, [s.cam, s.at]);
    console.log('VIEW', s.name, JSON.stringify(r));
    if (shots) await shot(s.name);
    await ev(() => { const cb = window.__cb; for (const v of cb.Vehicles.list) if (v.group) v.group.visible = true; if (cb.Humans._cull0) cb.Humans.cull = cb.Humans._cull0; });
  }
  if (process.env.VIEWS_ONLY) return;

  // ----- the frame time at the perf spot (the game's own update), people and cars about -----
  await ev(() => { const cb = window.__cb; cb.Time.hour = 15; cb.Time.speed = 1 / 60; });
  await tp(8 * 80 + 3.2, 4 * 80 + 40, 0);
  await step(6);
  const f = await ev(() => {
    const cb = window.__cb, R = cb.renderer, gl = R.getContext(), t = [];
    for (let i = 0; i < 240; i++) { const t0 = performance.now(); cb.Game.frame(1 / 60); t.push(performance.now() - t0); }
    t.sort((a, b) => a - b);
    const avg = t.reduce((a, b) => a + b, 0) / t.length;
    const d = [];
    R.info.autoReset = false; R.info.reset(); cb.draw(); gl.finish(); const all = { calls: R.info.render.calls, tris: R.info.render.triangles }; R.info.autoReset = true;
    for (let i = 0; i < 7; i++) { const t0 = performance.now(); cb.draw(); gl.finish(); d.push(performance.now() - t0); }
    d.sort((a, b) => a - b);
    return { avg: +avg.toFixed(2), p50: +t[120].toFixed(2), p95: +t[228].toFixed(2), draw: +d[3].toFixed(1), all, cars: cb.Vehicles.list.length, peds: cb.Peds.list.length };
  });
  console.log('FRAME', JSON.stringify(f));

  // ----- a lamp knocked over: redrawing the street-light map (and its upload with the next frame) -----
  const lm = await ev(() => {
    const cb = window.__cb, R = cb.renderer, gl = R.getContext(), L = cb.LampMap;
    const lamp = cb.City.lamps.find(l => !l.globe && !l.low && Math.abs(l.x - 640) < 200 && Math.abs(l.z - 400) < 200);
    const out = [];
    for (let k = 0; k < 4; k++) {
      cb.draw(); gl.finish();
      const t0 = performance.now();
      if (L.patch) L.patch(lamp.x, lamp.z); else L.draw();
      const t1 = performance.now();
      cb.draw(); gl.finish();
      const t2 = performance.now();
      cb.draw(); gl.finish();
      const t3 = performance.now();
      out.push({ redraw: +(t1 - t0).toFixed(1), frameAfter: +(t2 - t1).toFixed(1), frameNext: +(t3 - t2).toFixed(1) });
    }
    return out;
  });
  console.log('LAMPMAP', JSON.stringify(lm));
}
