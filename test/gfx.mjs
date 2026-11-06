// ---------- graphics close-ups: tower lobbies, office windows, shopfronts and streets, by day and by night ----------
// env: VIEWS=a,b (only these), HOURS=day,night
export async function gfx2({ ev, shot, step, tp }) {
  const only = process.env.VIEWS ? process.env.VIEWS.split(',') : null;
  const want = (n) => !only || only.some(o => n.startsWith(o));
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; document.getElementById('hud').hidden = true; });
  // the camera put somewhere by hand (two frames first: what's set in update shows a frame later)
  const cam = async (name, hour, c, l, fov = 60) => {
    if (!want(name)) return;
    await ev(([hour, c, l, fov]) => { const cb = window.__cb; cb.Time.hour = hour; const dx = l[0] - c[0], dz = l[2] - c[2], dl = Math.hypot(dx, dz) || 1; cb.Player.place(c[0] - dx / dl * 4, c[2] - dz / dl * 4, 0); cb.Game.frame(1 / 30); cb.Game.frame(1 / 30); cb.camera.fov = fov; cb.camera.updateProjectionMatrix(); cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [hour, c, l, fov]);
    // (a few frames so the streamed-in chunks and the shadows catch up, then the camera again)
    for (let i = 0; i < 3; i++) await step(0.3);
    await ev(([c, l, fov]) => { const cb = window.__cb; cb.camera.fov = fov; cb.camera.updateProjectionMatrix(); cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [c, l, fov]);
    await shot(name);
  };
  // the glass tower nearest downtown's centre with a long street face: its lobby, face on, from across the pavement
  const T = await ev(() => {
    const cb = window.__cb, C = cb.City;
    let best = null, bd = 1e9;
    for (const b of C.bldg) {
      if (b.mat !== 'glass') continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, d = Math.hypot(cx - 660, cz - 470);
      if (d < bd && b.x1 - b.x0 > 20) { bd = d; best = b; }
    }
    return { x0: best.x0, x1: best.x1, z0: best.z0, z1: best.z1, h: best.h };
  });
  console.log('TOWER', JSON.stringify(T));
  const mx = (T.x0 + T.x1) / 2, fz = T.z1;   // its south face
  for (const [tag, hr] of [['day', 15.5], ['night', 21.6]]) {
    await cam('lobby-' + tag, hr, [mx - 4, 1.7, fz + 11], [mx + 2, 3.2, fz]);
    await cam('lobby-angle-' + tag, hr, [mx - 18, 1.7, fz + 6], [mx + 6, 3.0, fz]);
    await cam('office-' + tag, hr, [mx - 6, 1.7, fz + 16], [mx, 30, fz]);
  }
  // shopfronts and the pavement at night: the old quarter, the avenue
  await cam('shops-night', 21.4, [889, 1.7, 300], [889, 2.5, 200]);
  await cam('shops-day', 15.5, [889, 1.7, 300], [889, 2.5, 200]);
  await cam('street-night', 21.6, [633, 1.7, 330], [633, 1.0, 420]);
  await cam('street-dusk', 19.9, [633, 1.7, 330], [633, 1.0, 420]);
  await cam('overhead-night', 22, [600, 60, 380], [660, 0, 470]);
  if (want('overhead-night')) {
    // (what's near the camera and drawn see-through: anything that could fog the view)
    const near = await ev(() => {
      const cb = window.__cb, C = cb.camera, out = [];
      cb.scene.traverseVisible(o => {
        if (!(o.isMesh || o.isPoints || o.isSprite)) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!m || !(m.transparent || m.blending === 2)) return;
        const g = o.geometry; if (!g) return;
        if (!g.boundingSphere) g.computeBoundingSphere();
        const s = g.boundingSphere.clone().applyMatrix4(o.matrixWorld);
        const d = s.center.distanceTo(C.position) - s.radius;
        if (d < 80) out.push({ name: o.name || o.type, mat: m.type + (m.name ? ':' + m.name : ''), add: m.blending === 2, d: Math.round(d), r: Math.round(s.radius), c: [Math.round(s.center.x), Math.round(s.center.y), Math.round(s.center.z)] });
      });
      return out.slice(0, 30);
    });
    console.log('NEAR', JSON.stringify(near));
    const keep = await ev(() => { const cb = window.__cb; window.__draw0 = cb.draw; cb.draw = () => { cb.renderer.setRenderTarget(null); cb.renderer.render(cb.scene, cb.camera); }; return true; });
    await shot('overhead-night-raw');
    await ev(() => { window.__cb.draw = window.__draw0; });
  }
  console.log('GFX2 done');
}

// ---------- is anything drawn twice over the same wall? (the speckle behind tower glass) ----------
export async function fdup({ ev, shot, step }) {
  const r = await ev(() => {
    const cb = window.__cb, C = cb.City, out = {};
    let T = null, bd = 1e9;
    for (const b of C.bldg) {
      if (b.mat !== 'glass') continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, d = Math.hypot(cx - 660, cz - 470);
      if (d < bd && b.x1 - b.x0 > 20) { bd = d; T = b; }
    }
    out.tower = { x0: T.x0, x1: T.x1, z0: T.z0, z1: T.z1, h: T.h, tiers: T.tiers.map(t => [t.x0, t.x1, t.z0, t.z1, t.y0, t.y1]) };
    out.overlapping = C.bldg.filter(b => b !== T && b.x0 < T.x1 && b.x1 > T.x0 && b.z0 < T.z1 && b.z1 > T.z0).map(b => ({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, h: b.h, mat: b.mat }));
    // exact duplicate footprints anywhere in the city
    const seen = new Map(); let dups = 0;
    for (const b of C.bldg) { const k = [b.x0, b.x1, b.z0, b.z1].map(v => Math.round(v * 10)).join(','); if (seen.has(k)) dups++; else seen.set(k, b); }
    out.dupFootprints = dups;
    // facade triangles lying in the tower's south wall plane
    const zf = T.z1, tris = [];
    cb.scene.traverse(o => {
      if (!o.isMesh || o.material !== cb.Facade.mat) return;
      const pos = o.geometry.attributes.position, idx = o.geometry.index, e = o.matrixWorld.elements;
      const n = idx ? idx.count : pos.count;
      const P = (i) => { const k = idx ? idx.getX(i) : i; const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k); return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };
      for (let i = 0; i < n; i += 3) {
        const a = P(i), b = P(i + 1), c = P(i + 2);
        if (Math.abs(a[2] - zf) < 0.05 && Math.abs(b[2] - zf) < 0.05 && Math.abs(c[2] - zf) < 0.05) {
          const xs = [a[0], b[0], c[0]], ys = [a[1], b[1], c[1]];
          if (Math.max(...xs) > T.x0 - 1 && Math.min(...xs) < T.x1 + 1) tris.push({ mesh: o.uuid.slice(0, 6), x: [Math.min(...xs), Math.max(...xs)].map(v => +v.toFixed(1)), y: [Math.min(...ys), Math.max(...ys)].map(v => +v.toFixed(1)) });
        }
      }
    });
    out.southTris = tris.length; out.tris = tris.slice(0, 40);
    return out;
  });
  console.log('FDUP', JSON.stringify(r, null, 1));
}

// ---------- the lobby close-up with parts of the facade's shading switched off ----------
export async function fdbg({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; document.getElementById('hud').hidden = true; });
  const T = { x0: 661, x1: 699, z1: 459 }, mx = (T.x0 + T.x1) / 2, fz = T.z1;
  const c = [mx - 4, 1.7, fz + 11], l = [mx + 2, 3.2, fz];
  for (const hr of [15.5]) {
    await ev(([hr, c]) => { const cb = window.__cb; cb.Time.hour = hr; cb.Player.place(c[0] - 2, c[2] + 4, 0); }, [hr, c]);
    for (let i = 0; i < 4; i++) await step(0.3);
    for (const d of (process.env.DBG || '0,1,2,3').split(',').map(Number)) {
      await ev(([c, l, d]) => { const cb = window.__cb; cb.Facade.U.uDbg.value = d; cb.camera.fov = 60; cb.camera.updateProjectionMatrix(); cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); window.__draw0 = window.__draw0 || cb.draw; cb.draw = () => { cb.renderer.setRenderTarget(null); cb.renderer.render(cb.scene, cb.camera); }; }, [c, l, d]);
      await shot('dbg' + d + '-' + hr);
    }
  }
}

// ---------- part 3 close-ups: cars, trees and people ----------
export async function gfx3({ ev, shot, step }) {
  const only = process.env.VIEWS ? process.env.VIEWS.split(',') : null;
  const want = (n) => !only || only.some(o => n.startsWith(o));
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; document.getElementById('hud').hidden = true; });
  const setCam = (c, l, fov = 50) => ev(([c, l, fov]) => { const cb = window.__cb; cb.camera.fov = fov; cb.camera.updateProjectionMatrix(); cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [c, l, fov]);
  const at = async (name, hour, c, l, fov) => {
    if (!want(name)) return;
    await ev((hour) => { const cb = window.__cb; cb.Time.hour = hour; }, hour);
    for (let i = 0; i < 2; i++) await step(0.2);
    await setCam(c, l, fov);
    await shot(name);
  };
  // cars parked along the plaza by the tower (no traffic in the way)
  const X = 640 + 5.7, Z = 425;
  await ev(([X, Z]) => {
    const cb = window.__cb, P = cb.Player;
    P.place(X + 6, Z - 14, 0);
    for (const v of [...cb.Vehicles.list]) if (Math.hypot(v.x - X, v.z - Z) < 40) v.remove();
    window.__cars = [['sedan', '#8c1c1f'], ['sports', '#2d5c7a'], ['suv', '#e9e9e6']].map(([t, col], i) => { const v = cb.Vehicles.spawn(t, X, Z + i * 7, 0, { parked: true, color: col }); return v; });
    cb.Peds.clear && cb.Peds.clear();
  }, [X, Z]);
  for (let i = 0; i < 4; i++) await step(0.3);
  const car = await ev(() => window.__cars.map(v => ({ x: v.cx, z: v.cz, h: v.h, t: v.t.name || '' })));
  console.log('CARS', JSON.stringify(car));
  for (const [tag, hr] of [['noon', 13], ['sunset', 18.9], ['night', 22]]) {
    const v = car[1];
    await at('car-front-' + tag, hr, [v.x + 3.2, 1.3, v.z + 4.6], [v.x, 0.7, v.z]);
    if (tag === 'noon') {
      await at('car-side-' + tag, hr, [v.x - 5.5, 1.2, v.z + 0.4], [v.x, 0.7, v.z]);
      await at('car-row-' + tag, hr, [X - 6, 1.6, Z - 6], [X, 0.8, Z + 8]);
    }
  }
  // a street tree: close, and from down the block
  const T = await ev(() => { const cb = window.__cb; let best = null, bd = 1e9; for (const t of cb.City.trees) { if (!['ficus', 'syc', 'jaca'].includes(t.sp)) continue; const d = Math.hypot(t.x - 640, t.z - 430); if (d < bd) { bd = d; best = t; } } return best ? { x: best.x, z: best.z, s: best.s, kind: best.kind, sp: best.sp } : null; });
  console.log('TREE', JSON.stringify(T));
  if (T) {
    await at('tree-close', 14, [T.x + 5, 1.7, T.z + 5], [T.x, 4.5, T.z]);
    await at('tree-under', 14, [T.x + 1.5, 1.6, T.z + 2], [T.x, 7, T.z - 1]);
    await at('tree-far', 14, [T.x + 4, 1.7, T.z + 30], [T.x, 4, T.z]);
  }
  // people: a few standing at the kerb, faces to the camera
  await ev(([X, Z]) => {
    const cb = window.__cb;
    window.__peds = [];
    for (let i = 0; i < 4; i++) { const p = cb.Peds.spawnAt(X + 3 + i * 0.9, Z - 6, { h: Math.PI, state: 'idle' }); p.timer = 999; p.state = 'idle'; window.__peds.push(p); }
  }, [X, Z]);
  for (let i = 0; i < 3; i++) await step(0.2);
  const pp = await ev(() => window.__peds.map(p => ({ x: p.x, z: p.z, h: p.h })));
  const m = pp[1];
  await at('people', 14, [m.x + 0.6, 1.6, m.z - 3.4], [m.x + 0.6, 1.2, m.z]);
  await at('face', 14, [m.x, 1.62, m.z - 1.1], [m.x, 1.55, m.z]);
  await at('people-evening', 18.9, [m.x + 0.6, 1.6, m.z - 3.4], [m.x + 0.6, 1.2, m.z]);
  console.log('GFX3 done');
}

// ---------- the light arc on the road: what draws it? ----------
export async function arcdbg({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; document.getElementById('hud').hidden = true; cb.Time.hour = 13; cb.Player.place(651.7, 411, 0); });
  for (let i = 0; i < 4; i++) await step(0.3);
  const cam = () => ev(() => { const cb = window.__cb; cb.camera.fov = 50; cb.camera.updateProjectionMatrix(); cb.camera.position.set(639.7, 1.6, 419); cb.camera.lookAt(645.7, 0.8, 433); cb.camera.updateMatrixWorld(); });
  await cam(); await shot('arc-normal');
  const s = await ev(() => { const cb = window.__cb; const CS = cb.Atmos.U.uCloudS.value, CP = cb.Atmos.U.uCloudP.value; return { cs: [CS.x, CS.y, CS.z, CS.w], cp: [CP.x, CP.y, CP.z, CP.w] }; });
  console.log('CLOUD', JSON.stringify(s));
  await ev(() => { window.__cb.Atmos.U.uCloudS.value.z = 0; });
  await cam(); await shot('arc-noclouds');
  await ev(() => { const cb = window.__cb; cb.Atmos.U.uCloudS.value.z = 0.5; if (cb.Post.ao) cb.Post.ao.enabled = false; });
  await cam(); await shot('arc-noao');
  // the shadow maps' layout over the ground (debug colours)
  await ev(() => { const cb = window.__cb; if (cb.Post.ao) cb.Post.ao.enabled = true; if (cb.Atmos.U.uCascDbg) cb.Atmos.U.uCascDbg.value = 1; });
  await cam(); await shot('arc-cascades');
}
