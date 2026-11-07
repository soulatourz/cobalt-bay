// ---------- V66: the city three times the land, with the bay ----------
// node test/play.mjs v66
// Every new neighbourhood is built and lived in; the bay is water (to a boat) and the new land is land; the streets
// round the bay all join up; the map knows the new names. Pictures from the air and from the street.
export async function v66({ ev, shot, step, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });

  // ===== the layout =====
  const L = await ev(() => {
    const cb = window.__cb, P = cb.P, names = {};
    for (const b of cb.City.bldg) { const n = cb.districtName((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); if (n) names[n] = (names[n] || 0) + 1; }
    return { NX: cb.NX, NZ: cb.NZ, W: cb.W, H: cb.H, blocks: cb.City.blocks.length, bldg: cb.City.bldg.length, houses: cb.City.houses ? cb.City.houses.length : null, names };
  });
  const want = ['Mirador Heights', 'Midtown', 'Foundry Row', 'Port Avenue', 'Port of Cobalt Bay', 'Las Palmas', 'Bayview', 'Southgate', 'Keel Yards', 'Mesa Verde', 'Coral Shores'];
  ok('the grid is 36 × 24 blocks (2.9 × 1.9 km)', L.NX === 36 && L.NZ === 24 && L.W === 2880 && L.H === 1920, { NX: L.NX, NZ: L.NZ, W: L.W, H: L.H, blocks: L.blocks, bldg: L.bldg });
  ok('every new neighbourhood has buildings (Mirador Heights is houses)', want.filter(n => n !== 'Mirador Heights').every(n => (L.names[n] || 0) > 3), L.names);
  const water = await ev(() => {
    const cb = window.__cb, B = cb.Boat, at = (x, z) => ({ land: cb.landAt(x, z), boat: B ? B.water(x, z) : null });
    return { bay: at(600, 1500), bayEast: at(1300, 1700), newLand: at(2000, 1500), coastSea: at(2000, 2100), oldCity: at(600, 500) };
  });
  ok('the bay is water to a boat, the new land is land, the sea beyond the south coast is water', !water.bay.land && water.bay.boat > -50 && !water.bayEast.land && water.newLand.land && water.newLand.boat < -50 && water.coastSea.boat > -50 && water.oldCity.land, water);
  const roads = await ev(() => {
    const cb = window.__cb, P = cb.P;
    const nn = cb.nearestNode(600, 1500);
    const r = cb.gridRoute([3, 3], [30, 23]);
    return { nn, route: r ? r.length : null, ok: !!(nn && cb.nodeValid(nn[0], nn[1])) };
  });
  ok('from the middle of the bay the nearest crossing is on land; a route from the Old Quarter to Coral Shores', roads.ok && roads.route > 20, roads);
  const labels = await ev(() => window.__cb.HUD.mapLabels().map(l => l[0]));
  ok('the map names the new neighbourhoods', ['MIDTOWN', 'MIRADOR PARK', 'PORT OF COBALT BAY', 'CORAL SHORES', 'LAS PALMAS'].every(n => labels.includes(n)), labels.slice(-12));

  // ===== life in the new districts =====
  const live = async (name, x, z) => {
    await tp(x, z, 0); await step(6);
    return ev(([x, z]) => { const cb = window.__cb; return { peds: cb.Peds.list.filter(p => !p.removed && Math.hypot(p.x - x, p.z - z) < 120).length, cars: cb.Vehicles.list.filter(v => !v.removed && Math.hypot(v.x - x, v.z - z) < 160).length, name: cb.districtName(x, z) }; }, [x, z]);
  };
  const mid = await live('Midtown', 23 * 80 + 40, 4 * 80 + 9.5);
  ok('Midtown: people about and traffic', mid.peds > 4 && mid.cars > 2 && mid.name === 'Midtown', mid);
  await shot('midtown-street');
  const cor = await live('Coral Shores', 26 * 80 + 40, 22 * 80 + 9.5);
  ok('Coral Shores: people about and traffic', cor.peds > 2 && cor.cars > 1 && cor.name === 'Coral Shores', cor);
  await shot('coral-shores-street');

  // ===== from the air =====
  const air = async (name, c, l) => {
    await ev(() => { document.getElementById('hud').hidden = true; });
    await ev(([c, l]) => { const cb = window.__cb; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); if (cb.Sky && cb.Sky.mesh) cb.Sky.mesh.position.copy(cb.camera.position); }, [c, l]);
    await shot(name);
    await ev(() => { document.getElementById('hud').hidden = false; });
  };
  await tp(25 * 80, 6 * 80, 0); await step(2);
  await air('air-mirador-park', [25 * 80 + 160, 140, 6 * 80 + 220], [25 * 80, 0, 6 * 80]);
  await air('air-whole-new-city', [3200, 900, 2600], [1800, 0, 900]);
  await tp(19 * 80, 14 * 80, 0); await step(2);
  await air('air-bay-from-bayview', [1500, 60, 1250], [700, 0, 1050]);
  await tp(34 * 80, 9 * 80, 0); await step(2);
  await air('air-port', [3100, 120, 900], [2700, 0, 600]);
  done();
}

// ---------- the new neighbourhoods at street level, one picture each (13:00, clear) ----------
// node test/play.mjs v66look   (with the machine to itself: CB_EXCLUSIVE=1 through the gate)
export async function v66look({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  const P = 80, E = Math.PI / 2;
  // [name, x, z, heading]: on a sidewalk (9.5 m off a street's middle), looking along the street or into the place
  const spots = [
    ['mirador-heights', 26 * P + 40, 1 * P + 9.5, E], ['midtown', 23 * P + 40, 4 * P + 9.5, E],
    ['mirador-park', 25 * P, 5 * P - 9.5, 0], ['foundry-row', 29 * P + 40, 10 * P + 9.5, E],
    ['port-avenue', 32 * P + 9.5, 12 * P + 40, 0], ['port-of-cobalt-bay', 34 * P + 40, 15 * P + 9.5, E],
    ['las-palmas', 22 * P + 40, 9 * P + 9.5, E], ['bayview', 19 * P + 40, 14 * P + 9.5, -E],
    ['southgate', 24 * P + 40, 14 * P + 9.5, E], ['keel-yards', 19 * P + 40, 20 * P + 9.5, -E],
    ['mesa-verde', 24 * P + 40, 19 * P + 9.5, E], ['coral-shores', 27 * P + 40, 22 * P + 9.5, E],
    ['coral-shores-promenade', 26 * P, 24 * P + 8 + 3 + 13 + 1, E],
  ];
  for (const [name, x, z, h] of spots) {
    await tp(x, z, h); await step(4);
    const d = await ev(([x, z]) => { const cb = window.__cb; return { name: cb.districtName(x, z), land: cb.landAt(x, z), peds: cb.Peds.list.filter(p => !p.removed && Math.hypot(p.x - x, p.z - z) < 80).length, cars: cb.Vehicles.list.filter(v => !v.removed && Math.hypot(v.x - x, v.z - z) < 120).length }; }, [x, z]);
    console.log('SPOT', name, JSON.stringify(d));
    await shot(name);
  }
}

// ---------- how much the city holds in memory: geometry (vertices, indices) by kind of mesh, textures, the JS heap ----------
// node test/play.mjs memprobe   (run it with the machine to itself: CB_EXCLUSIVE=1 through the gate)
export async function memprobe({ ev, step }) {
  await step(2);
  const m = await ev(() => {
    const cb = window.__cb, R = cb.renderer, by = {};
    let verts = 0, idx = 0, meshes = 0, inst = 0, bytes = 0, gone = 0;
    const seen = new Set();
    cb.scene.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      meshes++; if (o.isInstancedMesh) inst += o.count;
      const g = o.geometry; if (seen.has(g)) return; seen.add(g);
      const v = g.attributes.position ? g.attributes.position.count : 0, i = g.index ? g.index.count : 0;
      // (a buffer kept on the GPU only, V65 perf's GpuOnly, has no array left: counted apart, as gpuOnlyMB)
      let b = 0; for (const A of [...Object.values(g.attributes), ...(g.index ? [g.index] : [])]) { if (A.array) b += A.array.byteLength; else gone += A.goneBytes || 0; }
      if (o.isInstancedMesh && o.instanceMatrix) b += o.instanceMatrix.array.byteLength;
      verts += v; idx += i; bytes += b;
      const key = (o.material && (o.material.name || (o.material.customProgramCacheKey && o.material.customProgramCacheKey()) || o.material.type)) || '?';
      const e = by[key] || (by[key] = { n: 0, mb: 0 }); e.n++; e.mb += b / 1048576;
    });
    const top = Object.entries(by).sort((a, b) => b[1].mb - a[1].mb).slice(0, 14).map(([k, e]) => `${k}: ${e.n} geo, ${e.mb.toFixed(1)} MB`);
    const pm = performance.memory || {};
    return { NX: cb.NX, meshes, inst, uniqueGeo: seen.size, verts, idx, geoMB: +(bytes / 1048576).toFixed(1), gpuOnlyMB: +(gone / 1048576).toFixed(1), info: R.info.memory, render: R.info.render, heapMB: pm.usedJSHeapSize ? +(pm.usedJSHeapSize / 1048576).toFixed(0) : null, top };
  });
  console.log('MEM', JSON.stringify(m));
}
