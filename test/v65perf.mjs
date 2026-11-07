// ---------- V65 phase 3: the performance groundwork, measured (node test/play.mjs v65perf) ----------
// One run does it all, so two builds can be compared with few browser runs:
//  - the boot, stage by stage (window.__cbBootT), the city's counts and the old city's fingerprints;
//  - the indices checked against going through everything (Shops.near, Parking.near, floorAt, neighbourHeight);
//  - pinned views with the people, cars and particles hidden (the same picture from both builds, to compare pixel
//    by pixel): what each costs to draw (draw calls and triangles, exact; the time of a frame, noisy) and, where
//    the build has it, the same frame drawn with every tile and with only the view's (they must match exactly);
//  - the frame time of the game's own update at the perf spot, and what Cull.view costs while the view turns;
//  - a lamp knocked over: redrawing the street-light map, and (with patches) the patch against a whole redraw.
// ONLY=downtown,night limits the views; SHOTS=0 skips the screenshots.
// memprobe (test/v66.mjs, as the builder measures it) first, then all of the above, in one run
export async function v65all(a) {
  const { memprobe } = await import('./v66.mjs');
  await memprobe(a);
  await v65perf(a);
}
export async function v65perf({ ev, shot, step, tp }) {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const shots = process.env.SHOTS !== '0';
  // ----- the boot, the city, the fingerprints -----
  const probe = await ev(() => {
    const cb = window.__cb, S = cb.scene, C = cb.City, P = 80, out = { inst: [], merged: [] };
    const tri = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
    const key = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; let k = ''; try { k = m.customProgramCacheKey ? String(m.customProgramCacheKey()) : ''; } catch (e) { /* */ } return (o.name || '') + '|' + m.type.replace('Material', '') + '|' + k.slice(0, 32); };
    const b = new cb.THREE.Box3(), v = new cb.THREE.Vector3();
    S.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || /^(shadow|view)-/.test(o.name)) return;
      if (o.isInstancedMesh) {
        if (o.count < 50) return;
        b.makeEmpty(); const a = o.instanceMatrix.array;
        for (let i = 0; i < o.count; i++) b.expandByPoint(v.set(a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14]));
        const ext = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
        if (ext < 300) return;
        out.inst.push({ name: key(o), n: o.count, tri: tri(o.geometry), fc: o.frustumCulled, vis: o.visible, ext: Math.round(ext) });
      } else {
        if (o.geometry.isInstancedBufferGeometry) return;
        b.setFromObject(o);
        const ext = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
        if (ext < 300 || !isFinite(ext)) return;
        out.merged.push({ name: key(o), tri: Math.round(tri(o.geometry)), ext: Math.round(ext), vis: o.visible });
      }
    });
    out.inst.sort((p, q) => q.n * q.tri - p.n * p.tri);
    out.merged.sort((p, q) => q.tri - p.tri);
    const counts = { instTris: out.inst.reduce((s, m) => s + m.n * m.tri, 0), mergedTris: out.merged.reduce((s, m) => s + m.tri, 0), buildingMeshes: (cb.World.buildingMeshes || []).length,
      blocks: C.blocks.length, bldg: C.bldg.length, houses: C.houses.length, trees: C.trees.length, lamps: C.lamps.length, signals: cb.Signals.list.length, small: C.small.length,
      slabs: C.slabs.length, parking: C.parking.length, shops: cb.Shops.list.length, sceneChildren: S.children.length };
    // fingerprint.mjs (the old city), and what eastside.mjs and gas.mjs print
    let h = 0, n = 0;
    for (const bb of C.bldg) { if (bb.x0 > 14 * P) continue; n++; h = (h * 31 + Math.round(bb.x0 * 10) * 7 + Math.round(bb.z1 * 10) * 13 + Math.round(bb.h * 10)) % 1000000007; }
    const shops = cb.Shops.list.filter(s => (s.b ? s.b.x0 : 0) <= 14 * P).map(s => s.kind).join(',');
    let sh = 0; for (let i = 0; i < shops.length; i++) sh = (sh * 31 + shops.charCodeAt(i)) % 1000000007;
    const groups = {};
    for (const t of C.trees) { if (t.x > 14 * P) continue; const k = t.kind + (t.far ? 'f' : ''); (groups[k] = groups[k] || []).push(Math.round(t.x) + ':' + Math.round(t.z)); }
    const tg = {};
    for (const k in groups) { const L = groups[k].sort(); let g = 0; for (const s of L) for (let i = 0; i < s.length; i++) g = (g * 31 + s.charCodeAt(i)) % 1000000007; tg[k] = L.length + '/' + g; }
    const fp = { n, h, shopsHash: sh, nShops: cb.Shops.list.length, trees: tg, sample: (groups['2'] || []).slice(0, 4) };
    const east = { n, h, shops: cb.Shops.list.length, blocks: C.blocks.length, east: C.blocks.filter(bb => bb.east).length, eastBldg: C.bldg.filter(bb => bb.x0 > 14 * P).length };
    // (the street-side things whose places come from the shared streams: the utility poles' runs)
    const util = (cb.Street && cb.Street.util) || (window.__cbStreet && window.__cbStreet.util);
    return { out, counts, fp, east, boot: window.__cbBootT || null };
  });
  console.log('BOOT', JSON.stringify(probe.boot));
  console.log('COUNTS', JSON.stringify(probe.counts));
  console.log('FINGERPRINT', JSON.stringify(probe.fp));
  console.log('EASTSIDE-FP', JSON.stringify(probe.east));
  for (const m of probe.out.inst) console.log('INST', JSON.stringify(m));
  for (const m of probe.out.merged) console.log('MERGED', JSON.stringify(m));

  // ----- the indices against going through everything -----
  const eq = await ev(() => {
    const cb = window.__cb, C = cb.City, R = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    const d2 = (a, b, c, d) => (a - c) * (a - c) + (b - d) * (b - d);
    const pts = []; for (let i = 0; i < 400; i++) pts.push([R() * 3000 - 60, R() * 2050 - 60]);
    const out = {};
    if (cb.Shops.near) {
      let bad = 0, n = 0;
      for (const [x, z] of pts) for (const r of [16, 110, 140, 260]) { const a = cb.Shops.near(x, z, r, []), b = cb.Shops.list.filter(s => d2(x, z, s.door.x, s.door.z) < r * r); n += b.length; if (a.length !== b.length || a.some((s, i) => s !== b[i])) bad++; }
      out.shopsNear = { bad, found: n };
    }
    if (cb.Parking.near) {
      let bad = 0, n = 0;
      for (const [x, z] of pts) for (const r of [41, 71, 165]) { const a = cb.Parking.near(x, z, r, []), b = C.parking.filter(s => d2(x, z, s.x, s.z) < r * r); n += b.length; if (a.length !== b.length || a.some((s, i) => s !== b[i])) bad++; }
      out.parkingNear = { bad, found: n };
    }
    {
      // floorAt at points on every slab and round about, at a few heights, against the plain loop (with the game's
      // lerp, a + (b - a) t: three.js's rounds differently)
      const plain = (x, z, y) => { let best = -Infinity; for (const s of C.slabs) { if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue; const f = s.axis === 'x' ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0), top = s.axis ? s.ya + (s.yb - s.ya) * f : s.y; if (top <= y + 0.5 && top > best) best = top; } return best; };
      const fa = cb.floorAt;
      if (fa) {
        let bad = 0, n = 0, hit = 0;
        const q = [];
        for (const s of C.slabs) for (let k = 0; k < 6; k++) q.push([s.x0 + (s.x1 - s.x0) * R(), s.z0 + (s.z1 - s.z0) * R()]);
        for (const p of pts) q.push(p);
        for (const [x, z] of q) for (const y of [0, 3, 6.5, 9, 14, 40]) { n++; const a = fa(x, z, y), b = plain(x, z, y); if (a > -Infinity) hit++; if (a !== b) bad++; }
        out.floorAt = { bad, n, hit };
      }
    }
    {
      const nh = cb.neighbourHeight;
      if (nh) {
        let bad = 0, n = 0, hit = 0;
        const plain = (b, x, z) => {
          let best = 0; for (const o of C.bldg) { if (o === b) continue; if (x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) best = Math.max(best, o.h); }
          if (cb.Garages.at(x, z)) best = Math.max(best, cb.GAR.H + 0.6);
          if (cb.Dealer.spots.length && cb.Dealer.at(x, z)) best = Math.max(best, cb.DEALER.H + 0.2);
          return best;
        };
        for (let i = 0; i < 3000; i++) {
          const b = C.bldg[(R() * C.bldg.length) | 0], x = b.x0 - 2 + (b.x1 - b.x0 + 4) * R(), z = b.z0 - 2 + (b.z1 - b.z0 + 4) * R();
          n++; const a = nh(b, x, z); if (a !== plain(b, x, z)) bad++; if (a > 0) hit++;
        }
        out.neighbourHeight = { bad, n, hit };
      }
    }
    return out;
  });
  console.log('EQUIV', JSON.stringify(eq));

  // ----- pinned views -----
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; document.getElementById('hud').hidden = true;
  });
  const spots = [
    { name: 'downtown', hour: 15, focus: [643, 380], cam: [641, 4.5, 470], at: [641, 10, 250] },
    { name: 'signal', hour: 15, focus: [643, 380], cam: [643.2, 2.2, 362], at: [640, 5.6, 318] },
    { name: 'park', hour: 15, focus: [470, 470], cam: [478, 3.5, 478], at: [380, 3, 380] },
    { name: 'beach', hour: 16.5, focus: [430, 980], cam: [420, 2.6, 984], at: [900, 3, 1010] },
    { name: 'aerial', hour: 15, focus: [420, 820], cam: [-250, 330, 1250], at: [700, 0, 400] },
    { name: 'hills', hour: 11, focus: [700, 120], cam: [380, 120, -150], at: [900, 0, 600] },
    { name: 'east-street', hour: 15, focus: [1830, 410], cam: [1830, 4.5, 403.2], at: [2700, 6, 403.2] },
    { name: 'long', hour: 15, focus: [1500, 900], cam: [700, 420, 1950], at: [2000, 0, 700] },
    { name: 'night', hour: 22.5, focus: [300, 800], cam: [260, 5.5, 803.2], at: [700, 3, 803.2] },
    { name: 'night-aerial', hour: 22.5, focus: [640, 700], cam: [640, 260, 1100], at: [640, 0, 420] },
    { name: 'bay-night', hour: 22.5, focus: [1500, 1300], cam: [1300, 30, 1500], at: [2000, 0, 1000] },
  ].filter(s => !only || only.includes(s.name));
  for (const s of spots) {
    await ev((h) => { window.__cb.Time.hour = h; }, s.hour);
    await tp(s.focus[0], s.focus[1], 0);
    // (two frames only: the hour, the lights and the shadows follow; the city's life hardly moves)
    await ev(() => { const cb = window.__cb; cb.Game.frame(1 / 30); cb.Game.frame(1 / 30); });
    const r = await ev(([c, a]) => {
      const cb = window.__cb, cam = cb.camera, R = cb.renderer, gl = R.getContext(), Cu = cb.Cull;
      cam.position.set(c[0], c[1], c[2]); cam.lookAt(a[0], a[1], a[2]); cam.updateMatrixWorld();
      for (const k of cb.Cascades.list) k.light.shadow.needsUpdate = true;
      cb.Cascades.update({ x: c[0], y: 0, z: c[2] }, cb.Time.dirVec);
      for (const v of cb.Vehicles.list) if (v.group) v.group.visible = false;
      for (const o of [cb.FX.smokeSys && cb.FX.smokeSys.points, cb.FX.glowSys && cb.FX.glowSys.points, cb.FX.skids]) if (o) o.visible = false;
      const H = cb.Humans; if (!H._cull0) H._cull0 = H.cull;
      H.cull = function () { for (const P of this.partList || []) P.mesh.visible = false; };
      if (cb.CityLife && cb.CityLife.walkers) for (const w of cb.CityLife.walkers) { if (w.dog && w.dog.g) w.dog.g.visible = false; if (w.leash) w.leash.visible = false; }
      const count = () => { R.info.autoReset = false; R.info.reset(); cb.draw(); gl.finish(); const o = { calls: R.info.render.calls, tris: R.info.render.triangles }; R.info.autoReset = true; return o; };
      // the main view alone (as Post.render draws it, before its passes)
      const main = () => { if (Cu.view) Cu.view(cam); else Cu.reset(); const sm = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.info.autoReset = false; R.info.reset(); R.setRenderTarget(null); R.render(cb.scene, cam); gl.finish(); const o = { calls: R.info.render.calls, tris: R.info.render.triangles }; R.info.autoReset = true; R.shadowMap.autoUpdate = sm; return o; };
      for (const k of cb.Cascades.list) k.light.shadow.needsUpdate = true;
      // (where a frame's draw calls go: each shadow map's calls, and what it has to draw, by kind, before the map's own
      // frustum test)
      const bld = new Set(cb.World.buildingMeshes || []), P0 = Cu.pass, maps = [];
      Cu.pass = function (sc) {
        P0.call(this, sc);
        const by = {}; let n = 0;
        cb.scene.traverse(o => {
          if (!o.isMesh || !o.visible || !o.castShadow) return;
          let p = o.parent; while (p && p.visible) p = p.parent; if (p) return;
          const mk = o.material && !Array.isArray(o.material) && o.material.customProgramCacheKey ? String(o.material.customProgramCacheKey()).slice(0, 14) : (o.material && o.material.type) || '?';
          const k = o.name ? o.name : bld.has(o) ? 'building' : (o.isInstancedMesh ? 'inst:' : 'mesh:') + mk;
          by[k] = (by[k] || 0) + 1; n++;
        });
        maps.push({ role: sc.userData.role, at: R.info.render.calls, n, top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 7) });
      };
      // (and each renderer.render of the frame: the scene, with its shadow maps first, then the post passes)
      // (and what each shadow map actually draws, object by object)
      const drawn = {}, seq = []; let cur = null;
      const RB = R.renderBufferDirect;
      R.renderBufferDirect = function (c, f, g, mtl, o, grp) {
        if (cur === 'far' && seq.length < 14) seq.push([o.name || o.type, o.visible, o.castShadow, cb.scene.children.indexOf(o), o.parent === cb.scene]);
        if (cur) { const mk = o.material && !Array.isArray(o.material) && o.material.customProgramCacheKey ? String(o.material.customProgramCacheKey()).slice(0, 14) : '?'; const k = (o.name || (bld.has(o) ? 'building' : (o.isInstancedMesh ? 'inst:' : 'mesh:') + mk)) + (o.castShadow ? '' : '(no cast)') + (o.visible ? '' : '(hidden)'); const D = drawn[cur] || (drawn[cur] = {}); D[k] = (D[k] || 0) + 1; }
        return RB.call(this, c, f, g, mtl, o, grp);
      };
      const P1 = Cu.pass; Cu.pass = function (sc) { P1.call(this, sc); cur = sc.userData.role || '?'; };
      const renders = [], RR = R.render, SM = R.shadowMap, SR = SM.render;
      R.render = function (sc, cm) { const a = R.info.render.calls; RR.call(this, sc, cm); renders.push([sc === cb.scene ? 'scene' : (sc && sc.isScene ? 'pass' : '?'), R.info.render.calls - a]); };
      SM.render = function (...x) { const a = R.info.render.calls; SR.apply(this, x); cur = null; renders.push(['shadows', R.info.render.calls - a]); };
      const all = count();
      R.render = RR; SM.render = SR; R.renderBufferDirect = RB; Cu.pass = P1;
      for (const k in drawn) drawn[k] = Object.entries(drawn[k]).sort((p, q) => q[1] - p[1]).slice(0, 10);
      const m = main();
      Cu.pass = P0;
      for (let i = 0; i < maps.length; i++) maps[i].calls = (i + 1 < maps.length ? maps[i + 1].at : null);
      let fog = null;
      if (Cu.REACH) { const was = Cu.REACH; Cu.REACH = 'fog'; Cu.bldT = -1e9; fog = main(); fog.stats = Cu.stats(); Cu.REACH = was; Cu.bldT = -1e9; main(); }
      // the time of a whole frame drawn (median of 3)
      const t = [];
      for (let i = 0; i < 3; i++) { const t0 = performance.now(); cb.draw(); gl.finish(); t.push(performance.now() - t0); }
      t.sort((p, q) => p - q);
      // the same frame with every tile and with only the view's: pixel for pixel (and the view's twice: the floor)
      let exact = null;
      if (Cu.full) {
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, read = () => { const b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
        const diff = (a, b) => { let n = 0, mx = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d) { n++; if (d > mx) mx = d; } } return { px: n, max: mx }; };
        const draw = (full) => { if (full) { const v = Cu.view; Cu.view = () => Cu.full(true); cb.draw(); Cu.view = v; } else cb.draw(); return read(); };
        const v1 = draw(false), v2 = draw(false), f = draw(true);
        Cu.full(false); Cu.view(cam);
        exact = { floor: diff(v1, v2), fullVsView: diff(v1, f) };
      }
      return { all, main: m, fog, ms: +t[1].toFixed(1), stats: Cu.stats ? Cu.stats() : null, exact, maps, renders: renders.slice(0, 3), drawn, seq, sentinelAt: cb.scene.children.indexOf(Cu.sentinel), lost: gl.isContextLost() };
    }, [s.cam, s.at]);
    console.log('VIEW', s.name, JSON.stringify(r));
    if (shots) await shot(s.name);
    await ev(() => { const cb = window.__cb; for (const v of cb.Vehicles.list) if (v.group) v.group.visible = true; for (const o of [cb.FX.smokeSys && cb.FX.smokeSys.points, cb.FX.glowSys && cb.FX.glowSys.points, cb.FX.skids]) if (o) o.visible = true; if (cb.Humans._cull0) cb.Humans.cull = cb.Humans._cull0; if (cb.CityLife && cb.CityLife.walkers) for (const w of cb.CityLife.walkers) { if (w.dog && w.dog.g) w.dog.g.visible = true; if (w.leash) w.leash.visible = true; } });
  }
  // ----- memory, once every view has been drawn: geometry by kind (what's in JS, and what went to the GPU), the
  // textures (and the canvases still held for them), the JS heap -----
  const mem = await ev(() => {
    const cb = window.__cb, MB = 1048576, out = { geo: {}, tex: { n: 0, gpuMB: 0, canvasMB: 0, canvases: 0 } };
    const bld = new Set(cb.World.buildingMeshes || []), seen = new Set();
    const kind = o => o.name === 'view-region' ? 'regions' : o.name === 'view-tiles' ? 'viewTiles' : /^shadow-/.test(o.name) ? 'shadowCopies' : bld.has(o) ? 'buildings' : o.isInstancedMesh ? 'instanced' : 'other';
    const add = (k, bytes, live) => { const G = out.geo[k] || (out.geo[k] = { jsMB: 0, gpuMB: 0 }); G.gpuMB += bytes / MB; if (live) G.jsMB += bytes / MB; };
    // (a buffer let go after upload counted at 4 bytes a number, as they all are)
    const bytes = a => a.array ? a.array.byteLength : (a.goneBytes || a.count * a.itemSize * 4);
    const texs = new Set(), pick = v => { if (v && v.isTexture) texs.add(v); };
    cb.scene.traverse(o => {
      for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) { for (const k in m) pick(m[k]); if (m.uniforms) for (const k in m.uniforms) pick(m.uniforms[k] && m.uniforms[k].value); }
      if (!o.geometry) return;
      const k = kind(o);
      if (o.isInstancedMesh) for (const a of [o.instanceMatrix, o.instanceColor]) if (a && !seen.has(a)) { seen.add(a); add(k, a.array.byteLength, true); }
      const g = o.geometry; if (seen.has(g)) return; seen.add(g);
      for (const n in g.attributes) { const a = g.attributes[n].isInterleavedBufferAttribute ? g.attributes[n].data : g.attributes[n]; if (seen.has(a)) continue; seen.add(a); add(k, bytes(a), !!a.array); }
      if (g.index) add(k, bytes(g.index), !!g.index.array);
    });
    for (const u of [cb.World.lampU, cb.World.aoU]) if (u) for (const k in u) pick(u[k].value);
    for (const t of texs) {
      const im = t.image; if (!im || !im.width) continue;
      const [tw, th] = t.userData && t.userData.gpuSize && cb.GpuOnly && im === cb.GpuOnly.stub ? t.userData.gpuSize : [im.width, im.height];
      const b = tw * th * 4 * (t.generateMipmaps !== false && t.minFilter !== cb.THREE.LinearFilter && t.minFilter !== cb.THREE.NearestFilter ? 4 / 3 : 1);
      out.tex.n++; out.tex.gpuMB += b / MB;
      if (typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement && !(cb.GpuOnly && im === cb.GpuOnly.stub)) { out.tex.canvases++; out.tex.canvasMB += im.width * im.height * 4 / MB; }
    }
    for (const k in out.geo) { out.geo[k].jsMB = +out.geo[k].jsMB.toFixed(1); out.geo[k].gpuMB = +out.geo[k].gpuMB.toFixed(1); }
    for (const k of ['gpuMB', 'canvasMB']) out.tex[k] = +out.tex[k].toFixed(1);
    const G = cb.GpuOnly; if (G) out.gpuOnly = { buffers: G.n, jsMBletGo: +(G.bytes / MB).toFixed(1), canvasMBletGo: +(G.canvasBytes / MB).toFixed(1) };
    if (performance.memory) out.heapMB = { used: Math.round(performance.memory.usedJSHeapSize / MB), total: Math.round(performance.memory.totalJSHeapSize / MB) };
    const I = cb.renderer.info.memory; out.three = { geometries: I.geometries, textures: I.textures };
    return out;
  });
  console.log('MEM', JSON.stringify(mem));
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
    for (let i = 0; i < 3; i++) { const t0 = performance.now(); cb.draw(); gl.finish(); d.push(performance.now() - t0); }
    d.sort((a, b) => a - b);
    // what Cull.view costs a frame: standing still, and turning right round in two seconds
    let cull = null;
    if (cb.Cull.view) {
      const cam = cb.camera, yaw0 = cb.CameraRig.yaw, n = 120, still = [], turn = [];
      for (let i = 0; i < n; i++) { const t0 = performance.now(); cb.Cull.view(cam); still.push(performance.now() - t0); }
      for (let i = 0; i < n; i++) { cam.rotation.set(0, yaw0 + i / n * Math.PI * 2, 0, 'YXZ'); cam.updateMatrixWorld(); const t0 = performance.now(); cb.Cull.view(cam); turn.push(performance.now() - t0); }
      const st = a => { a.sort((p, q) => p - q); return { avg: +(a.reduce((p, q) => p + q, 0) / a.length).toFixed(3), p50: +a[a.length >> 1].toFixed(3), max: +a[a.length - 1].toFixed(3) }; };
      cull = { still: st(still), turn: st(turn) };
      cb.CameraRig.update(1 / 60);
    }
    return { avg: +avg.toFixed(2), p50: +t[120].toFixed(2), p95: +t[228].toFixed(2), draw: +d[1].toFixed(1), all, cull, cars: cb.Vehicles.list.length, peds: cb.Peds.list.length, lost: gl.isContextLost() };
  });
  console.log('FRAME', JSON.stringify(f));

  // ----- a lamp knocked over: redrawing the street-light map, and the next frame (its upload) -----
  const lm = await ev(() => {
    const cb = window.__cb, R = cb.renderer, gl = R.getContext(), L = cb.LampMap;
    const lamp = cb.City.lamps.find(l => !l.globe && !l.low && Math.abs(l.x - 640) < 200 && Math.abs(l.z - 400) < 200);
    const out = { runs: [] };
    for (let k = 0; k < 2; k++) {
      cb.draw(); gl.finish();
      const t0 = performance.now();
      if (L.patch) L.patch(lamp.x, lamp.z); else L.draw();
      const t1 = performance.now();
      cb.draw(); gl.finish();
      const t2 = performance.now();
      out.runs.push({ redraw: +(t1 - t0).toFixed(1), frameAfter: +(t2 - t1).toFixed(1) });
    }
    // (the patch against the whole map drawn again: lamp off, then on again)
    if (L.paint) {
      // (the patch drawn on its own, against the same pixels of the whole map drawn)
      // (on the 8-pixel blocks the game's patches use)
      const k = L.k, x0 = Math.floor((lamp.x - 24 - L.x0) * k / 8) * 8, z0 = Math.floor((lamp.z - 24 - L.z0) * k / 8) * 8, w = 48, h = 48;
      const cmp = () => { const a = L.paint(x0, z0, w, h).getContext('2d').getImageData(0, 0, w, h).data, b = L.paint(0, 0, L.rw, L.rh).getContext('2d').getImageData(x0, z0, w, h).data; let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
      lamp.broken = true; const off = cmp();
      lamp.broken = false; const on = cmp();
      out.patchVsWhole = { off, on, size: [w, h], map: [L.rw, L.rh] };
    } else out.map = [L.res, L.res];
    out.lost = gl.isContextLost();
    return out;
  });
  console.log('LAMPMAP', JSON.stringify(lm));
}

// the scenarios that touch what V65 perf changed, one after another in one run (the city boots once): the traffic
// stops at the signals (the lenses are drawn on the GPU now), parking (Parking.near), the driver (Staff.callDriver)
export async function v65checks(a) {
  const run = async (name, file) => {
    console.log('=== ' + name);
    try { const m = await import(file); await m[name](a); } catch (e) { console.log('SCENARIO ERROR in ' + name + ': ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); }
    await a.ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); });
  };
  await run('tstop', './tstop.mjs');
  await run('parking', './parking.mjs');
  await run('staff', './staff.mjs');
}

// the shopfront views (scenarios.mjs shops) probed: what's round the camera, and the frame drawn as it is, with the
// cars hidden, and with every tile of the city-wide meshes (a dark frame: a car round the camera, or the culling?)
export async function shopsdbg({ ev, shot, step, tp }) {
  const probe = (name) => ev((name) => {
    const cb = window.__cb, R = cb.renderer, gl = R.getContext(), cam = cb.camera;
    const dark = () => { cb.draw(); gl.finish(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); let n = 0; for (let i = 0; i < b.length; i += 4) if (b[i] < 16 && b[i + 1] < 16 && b[i + 2] < 24) n++; return +(100 * n / (w * h)).toFixed(1); };
    const p = cam.position, near = [];
    for (const v of cb.Vehicles.list) { const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < 9) near.push({ t: v.type || v.kind || '?', parked: !!v.parkedSpot, player: !!v.isPlayer, d: +d.toFixed(1), y: +(v.y || 0).toFixed(1), shown: v.group ? v.group.visible : null }); }
    const out = { name, cam: [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)], near, asIs: dark() };
    const shown = []; for (const v of cb.Vehicles.list) if (v.group && v.group.visible) { shown.push(v); v.group.visible = false; }
    out.noCars = dark();
    for (const v of shown) v.group.visible = true;
    if (cb.Cull.full) { cb.Cull.full(true); out.allTiles = dark(); cb.Cull.full(false); }
    out.lost = gl.isContextLost();
    return out;
  }, name);
  console.log('PROBE', JSON.stringify(await probe('start')));
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 11; document.getElementById('hud').hidden = true; });
  await step(0.5);
  const look = (yaw, hour) => ev(([yaw, hour]) => {
    const cb = window.__cb, P = cb.Player, c = cb.camera;
    cb.Time.hour = hour;
    c.position.set(P.x, P.y + 1.6, P.z); c.fov = 60; c.updateProjectionMatrix();
    c.lookAt(P.x + Math.sin(yaw) * 10, P.y + 1.4, P.z + Math.cos(yaw) * 10);
  }, [yaw, hour]);
  for (const [hour, tag] of [[11, 'day'], [21.5, 'night']]) {
    if (hour !== 11) { await ev((h) => { window.__cb.Time.hour = h; }, hour); await step(1.0); }
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      await look(yaw, hour);
      const name = tag + '-' + Math.round(yaw * 57.3);
      console.log('PROBE', JSON.stringify(await probe(name)));
      await look(yaw, hour); await shot(name);
    }
  }
}
