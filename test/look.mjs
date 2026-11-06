// ---------- the look: the same views at each graphics setting, for comparing renders ----------
// env: Q=low|high (forces the setting), TAG (a name for the run)
const lookAt = (ev, x, z, pitch = 0.22, mode = 1) => ev(([x, z, pitch, mode]) => { const cb = window.__cb, P = cb.Player; cb.CameraRig.yaw = Math.atan2(-(x - P.x), -(z - P.z)); cb.CameraRig.pitch = pitch; cb.CameraRig.mode = mode; }, [x, z, pitch, mode]);
export async function look({ ev, shot, step, tp }) {
  const Q = process.env.Q;
  await ev((Q) => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; if (Q) { cb.Save.d.settings.quality = Q; cb.Game.applyQuality(); } }, Q);
  const only = process.env.VIEWS ? process.env.VIEWS.split(',') : null;
  const views = [
    { name: 'downtown-day', hr: 15.5, at: [649, 430], look: [649, 520], pitch: 0.12 },
    { name: 'avenue', hr: 16.6, at: [633, 330], look: [633, 900], pitch: 0.04 },
    { name: 'oldquarter', hr: 10.5, at: [889, 290], look: [889, 120], pitch: 0.08 },
    { name: 'sandline-evening', hr: 18.3, at: [300, 690], look: [380, 700], pitch: 0.12 },
    { name: 'downtown-night', hr: 21.6, at: [649, 430], look: [649, 520], pitch: 0.1 },
  ];
  for (const V of views) {
    if (only && !only.includes(V.name)) continue;
    await ev((hr) => { window.__cb.Time.hour = hr; }, V.hr);
    await tp(V.at[0], V.at[1], 0);
    for (let i = 0; i < 6; i++) await step(0.5);
    await lookAt(ev, V.look[0], V.look[1], V.pitch, V.mode ?? 1);
    await step(0.3);
    await shot(V.name);
  }
  // a car up close
  if (!only || only.includes('car-close')) {
    await ev(() => { window.__cb.Time.hour = 15.5; });
    await tp(649, 430, 0);
    const c = await ev(() => { const cb = window.__cb, P = cb.Player; const t = cb.VTYPES.super ? 'super' : Object.keys(cb.VTYPES).find(k => cb.VTYPES[k].style === 'sports') || 'sports'; const v = cb.Vehicles.spawn(t, P.x + 4, P.z + 3, 2.4); v.driver = null; v.ai = null; return { x: v.x, z: v.z, t }; });
    for (let i = 0; i < 3; i++) await step(0.4);
    await tp(c.x - 3.5, c.z - 4.5, 0);
    await lookAt(ev, c.x, c.z, 0.12, 2);
    await step(0.3);
    await shot('car-close');
  }
  // over the city from a tower top: shadows and haze into the distance
  if (!only || only.includes('skyline')) {
    await ev(() => { const cb = window.__cb; cb.Time.hour = 16.2; cb.CameraRig.update = () => {}; cb.camera.position.set(560, 95, 330); cb.camera.lookAt(760, 10, 620); cb.camera.updateMatrixWorld(); });
    await step(1);
    await ev(() => { const cb = window.__cb; cb.camera.position.set(560, 95, 330); cb.camera.lookAt(760, 10, 620); cb.camera.updateMatrixWorld(); });
    await shot('skyline');
  }
  console.log('LOOK done', await ev(() => ({ q: window.__cb.Save.d.settings.quality, canvasPR: window.__cb.renderer.getPixelRatio(), post: [window.__cb.Post.w, window.__cb.Post.h, window.__cb.Post.full], shadows: window.__cb.renderer.shadowMap.enabled, casc: window.__cb.Cascades ? window.__cb.Cascades.list.map(c => c.R) : null })));
}

// ---------- what a frame costs: draw calls and triangles for the main view and the sun's shadow ----------
export async function gfxprobe({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.Time.hour = 15.5; });
  await tp(649, 430, 0);
  for (let i = 0; i < 8; i++) await step(0.5);
  await lookAt(ev, 649, 520, 0.12, 1);
  await step(0.3);
  await shot('probe');
  const r = await ev(() => {
    const cb = window.__cb, R = cb.renderer, S = cb.scene, C = cb.camera;
    const out = {};
    const run = (label) => { if (cb.Cull) cb.Cull.reset(); R.info.autoReset = false; R.info.reset(); const t0 = performance.now(); R.render(S, C); R.getContext().finish(); out[label] = { calls: R.info.render.calls, tris: R.info.render.triangles, ms: +(performance.now() - t0).toFixed(1) }; R.info.autoReset = true; };
    R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false;
    run('main');
    R.shadowMap.autoUpdate = true;
    if (cb.Cascades) for (const c of cb.Cascades.list) c.light.shadow.needsUpdate = true;
    run('main+shadow(all cascades)');
    if (cb.Cascades) cb.Cascades.list.forEach((c, i) => { cb.Cascades.list.forEach((d, j) => { d.light.shadow.needsUpdate = i === j; d.light.shadow.autoUpdate = false; }); run('main+cascade' + i + '(R' + c.R + ')'); });
    if (cb.Cascades) cb.Cascades.setup();
    // which programs use the facade's sun term
    const gl = R.getContext();
    const p = R.properties.get(cb.Facade.mat);
    out.facadeProgram = !!(p && p.currentProgram);
    if (p && p.currentProgram) {
      const sh = gl.getAttachedShaders(p.currentProgram.program);
      const fs = sh.map(s => gl.getShaderSource(s)).find(s => s.includes('gl_FragColor') || s.includes('pc_fragColor'));
      out.facadeSun = fs ? fs.includes('directLight.color *= fSun') : null;
    }
    out.lights = []; S.traverse(o => { if (o.isLight) out.lights.push(o.type + (o.castShadow ? '*' : '')); });
    out.programs = R.info.programs.length;
    out.pr = R.getPixelRatio();
    return out;
  });
  console.log('PROBE', JSON.stringify(r));
}

// ---------- where the triangles are: the biggest meshes in view and in the sun's shadow ----------
export async function triprobe({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.Time.hour = 15.5; });
  await tp(649, 430, 0);
  for (let i = 0; i < 8; i++) await step(0.5);
  await lookAt(ev, 649, 520, 0.12, 1);
  await step(0.3);
  await shot('probe');
  const r = await ev(() => {
    const cb = window.__cb, THREE = cb.THREE, S = cb.scene, C = cb.camera;
    C.updateMatrixWorld(); const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
    const rows = [];
    const visibleUp = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    S.traverse(o => {
      if (!(o.isMesh || o.isPoints || o.isLine) || !visibleUp(o)) return;
      const g = o.geometry; if (!g || !g.attributes.position) return;
      let n = (g.index ? g.index.count : g.attributes.position.count);
      if (g.drawRange && g.drawRange.count !== Infinity) n = Math.min(n, g.drawRange.count);
      const tris = n / 3 * (o.isInstancedMesh ? o.count : 1) * (g.isInstancedBufferGeometry ? (g.instanceCount === Infinity ? 1 : g.instanceCount) : 1);
      let inView = true;
      if (o.frustumCulled) { if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere.clone().applyMatrix4(o.matrixWorld); inView = fr.intersectsSphere(s); }
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      let path = []; for (let p = o; p && p !== S; p = p.parent) path.push(p.name || p.type); 
      const fi = cb.Flora.sets.indexOf(o);
      const label = fi >= 0 ? 'flora' + fi + (m && m.map && m.map.image ? ':' + (m.map.image.width || '') : '') : g.attributes.instPerson ? 'human' : o.isInstancedMesh ? 'inst:' + (m && m.color ? m.color.getHexString() : '') + ':v' + g.attributes.position.count : (m && m.name) || '';
      rows.push({ label, tris: Math.round(tris), inView, cast: o.castShadow, inst: o.isInstancedMesh ? o.count : 0, fc: o.frustumCulled, mat: m ? (m.type + (m.name ? ':' + m.name : '')) : '?', path: path.slice(0, 3).join('<'), pos: [Math.round(o.matrixWorld.elements[12]), Math.round(o.matrixWorld.elements[14])], verts: g.attributes.position.count });
    });
    const sum = (f) => rows.filter(f).reduce((a, r) => a + r.tris, 0);
    const top = rows.filter(r => r.inView).sort((a, b) => b.tris - a.tris).slice(0, 30);
    const topCast = rows.filter(r => r.cast).sort((a, b) => b.tris - a.tris).slice(0, 25);
    return { meshes: rows.length, inViewTris: sum(r => r.inView), castTris: sum(r => r.cast), top, topCast };
  });
  console.log('TRIS', JSON.stringify({ meshes: r.meshes, inViewTris: r.inViewTris, castTris: r.castTris }));
  console.log('TOP IN VIEW'); for (const x of r.top) console.log(' ', JSON.stringify(x));
  console.log('TOP CASTERS'); for (const x of r.topCast) console.log(' ', JSON.stringify(x));
}

// ---------- the ambient occlusion on its own (white = open, dark = occluded) ----------
export async function aodebug({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.Time.hour = 15.5; });
  await tp(649, 430, 0);
  const c = await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('super', P.x + 4, P.z + 3, 2.4); v.driver = null; v.ai = null; return { x: v.x, z: v.z }; });
  for (let i = 0; i < 4; i++) await step(0.5);
  await tp(c.x - 3.5, c.z - 4.5, 0);
  await lookAt(ev, c.x, c.z, 0.12, 2);
  await step(0.3);
  await ev((o) => { const A = window.__cb.Post.ao.configuration; if (o.r) A.aoRadius = +o.r; if (o.i) A.intensity = +o.i; if (o.half) A.halfRes = o.half === '1'; if (o.f) A.distanceFalloff = +o.f; }, { r: process.env.AO_R, i: process.env.AO_I, half: process.env.AO_HALF, f: process.env.AO_F });
  for (const mode of [1, 0]) {
    await ev((m) => { window.__cb.Post.ao.configuration.renderMode = m; }, mode);
    await shot('ao-mode' + mode);
  }
  const s = await ev(() => { const A = window.__cb.Post.ao.configuration; return { r: A.aoRadius, i: A.intensity, half: A.halfRes, s: A.aoSamples }; });
  console.log('AO', JSON.stringify(s));
}

// ---------- what each shadow map draws: the biggest objects by triangles ----------
export async function shadowprobe({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.Time.hour = 15.5; });
  if (process.env.Q) await ev((Q) => { const cb = window.__cb; cb.Save.d.settings.quality = Q; cb.Game.applyQuality(); }, process.env.Q);
  await tp(649, 430, 0);
  for (let i = 0; i < 8; i++) await step(0.5);
  await lookAt(ev, 649, 520, 0.12, 1);
  await step(0.3);
  const r = await ev(() => {
    const cb = window.__cb, R = cb.renderer, S = cb.scene, C = cb.camera;
    const label = (o, g) => { const fi = cb.Flora.sets.indexOf(o); if (fi >= 0) return 'flora' + fi; if (o.name) return o.name + (o.geometry && o.geometry.attributes.position ? ':v' + o.geometry.attributes.position.count : ''); if (g.attributes.instPerson) return 'human'; const m = Array.isArray(o.material) ? o.material[0] : o.material; const bi = cb.World.buildingMeshes.indexOf(o); const si = cb.scene.children.indexOf(o); return (o.isInstancedMesh ? 'inst' : 'mesh') + ':' + (m && m.color ? m.color.getHexString() : '') + ':v' + g.attributes.position.count + (o.isInstancedMesh ? ':n' + o.count : '') + (bi >= 0 ? ':bld' : '') + ':s' + si + ':' + (m ? m.type.replace('Material', '') : '') + (m && m.map && m.map.image ? ':map' + m.map.image.width : '') + ':' + Object.keys(g.attributes).join('/') + (o.isInstancedMesh ? '' : (g.computeBoundingBox(), ':bb' + [g.boundingBox.min.x, g.boundingBox.max.x, g.boundingBox.min.y, g.boundingBox.max.y, g.boundingBox.min.z, g.boundingBox.max.z].map(v => Math.round(v)).join(','))); };
    const orig = R.renderBufferDirect;
    const out = {};
    cb.Cascades.list.forEach((c, ci) => {
      const acc = {};
      R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
        if (camera.isOrthographicCamera) {
          let n = geometry.index ? geometry.index.count : geometry.attributes.position.count;
          if (geometry.drawRange.count !== Infinity) n = Math.min(n, geometry.drawRange.count);
          const k = object.isInstancedMesh ? object.count : geometry.isInstancedBufferGeometry ? geometry.instanceCount : 1;
          const l = label(object, geometry); const a = acc[l] || (acc[l] = { tris: 0, calls: 0 }); a.tris += n / 3 * k; a.calls++;
        }
        return orig.apply(this, arguments);
      };
      cb.Cascades.list.forEach((d, j) => { d.light.shadow.needsUpdate = ci === j; d.light.shadow.autoUpdate = false; });
      cb.Cull.reset(); R.render(S, C);
      const rows = Object.entries(acc).sort((a, b) => b[1].tris - a[1].tris);
      out['c' + ci + '(R' + c.R + ')'] = { total: Math.round(rows.reduce((s, x) => s + x[1].tris, 0)), calls: rows.reduce((s, x) => s + x[1].calls, 0), top: rows.slice(0, 14).map(([l, a]) => l + ' ' + Math.round(a.tris / 1000) + 'k/' + a.calls) };
    });
    R.renderBufferDirect = orig; cb.Cascades.setup();
    return out;
  });
  for (const [k, v] of Object.entries(r)) { console.log(k, 'total', v.total, 'calls', v.calls); for (const t of v.top) console.log('   ', t); }
}

// ---------- Fast setting: are the sun's shadows there? ----------
export async function fastdbg({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.Time.hour = 15.5; });
  if (process.env.Q) await ev((Q) => { const cb = window.__cb; cb.Save.d.settings.quality = Q; cb.Game.applyQuality(); }, process.env.Q);
  await tp(649, 430, 0);
  for (let i = 0; i < 4; i++) await step(0.5);
  await shot('fast');
  await ev(() => { window.__cb.Atmos.U.uCascDbg.value = 1; });
  await shot('fast-tint');
  await ev(() => { window.__cb.Atmos.U.uCascDbg.value = 0; });
  const r = await ev(() => {
    const cb = window.__cb, R = cb.renderer, gl = R.getContext();
    const out = { enabled: R.shadowMap.enabled, type: R.shadowMap.type, casc: cb.Cascades.list.map(c => ({ R: c.R, cast: c.light.castShadow, map: !!c.light.shadow.map, size: c.light.shadow.mapSize.x, inScene: !!c.light.parent, role: c.light.shadow.camera.userData.role, int: c.light.intensity })) };
    const p = R.properties.get(cb.Facade.mat);
    if (p && p.currentProgram) { const sh = gl.getAttachedShaders(p.currentProgram.program); const fs = sh.map(s => gl.getShaderSource(s)).find(s => s.includes('fogApply')); out.defs = (fs.match(/#define NUM_DIR_LIGHT\w* \d+/g) || []).join(' '); out.useShadow = fs.includes('#define USE_SHADOWMAP'); out.casc = fs.includes('cascShadow()'); out.dbg = fs.includes('uCascDbg > 0.5'); const i = fs.indexOf('directionalLights[ 0 ]'); out.snip = fs.slice(i - 300, i + 900); }
    out.lights = []; cb.scene.traverse(o => { if (o.isLight) out.lights.push(o.type + (o.castShadow ? '*' : '') + (o.visible ? '' : '(hidden)')); });
    return out;
  });
  console.log('FAST', JSON.stringify(r));
}

// ---------- where a ground point falls in each shadow map ----------
export async function cascdbg({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.Time.hour = 16.6; });
  if (process.env.Q) await ev((Q) => { const cb = window.__cb; cb.Save.d.settings.quality = Q; cb.Game.applyQuality(); }, process.env.Q);
  await tp(633, 330, 0);
  for (let i = 0; i < 6; i++) await step(0.5);
  await lookAt(ev, 633, 900, 0.04, 1);
  await step(0.3);
  await shot('cascdbg');
  await ev(() => { window.__cb.Atmos.U.uCascDbg.value = 1; });
  await shot('cascdbg-tint');
  await ev(() => { window.__cb.Atmos.U.uCascDbg.value = 0; });
  const r = await ev(() => {
    const cb = window.__cb, THREE = cb.THREE;
    const pts = [[625, 0.15, 335], [625, 0.15, 350], [625, 0.15, 365], [625, 0.15, 380], [625, 0.15, 400], [625, 0.15, 420]];
    return cb.Cascades.list.map(c => {
      const sh = c.light.shadow, m = sh.matrix;
      return { R: c.R, role: sh.camera.userData.role, near: sh.camera.near, far: Math.round(sh.camera.far), D: Math.round(sh.camera.userData.D), target: c.light.target.position.toArray().map(Math.round), lightPos: c.light.position.toArray().map(Math.round), pts: pts.map(p => { const v = new THREE.Vector4(p[0], p[1], p[2], 1).applyMatrix4(m); return [v.x / v.w, v.y / v.w, v.z / v.w].map(x => +x.toFixed(3)); }) };
    });
  });
  console.log('CASC', JSON.stringify(r));
  // screen points down onto the ground: where they are, and what the near map holds there
  const sp = await ev(() => {
    const cb = window.__cb, THREE = cb.THREE, C = cb.camera, R = cb.renderer;
    const out = [];
    const sh = cb.Cascades.list[0].light.shadow, rt = sh.map, N = rt.width, px = new Uint8Array(4);
    for (const [sx, sy] of [[900, 450], [1000, 470], [800, 430], [640, 600], [300, 600]]) {
      const ndc = new THREE.Vector3(sx / 1280 * 2 - 1, -(sy / 720 * 2 - 1), 0.5).unproject(C);
      const dir = ndc.sub(C.position).normalize();
      const t = (0.15 - C.position.y) / dir.y;
      const p = C.position.clone().addScaledVector(dir, t);
      const v = new THREE.Vector4(p.x, p.y, p.z, 1).applyMatrix4(sh.matrix);
      const u = v.x / v.w, w = v.y / v.w, z = v.z / v.w;
      let stored = null;
      if (u > 0 && u < 1 && w > 0 && w < 1) { R.readRenderTargetPixels(rt, Math.floor(u * N), Math.floor(w * N), 1, 1, px); stored = (px[0] / 255 / 16777216 + px[1] / 255 / 65536 + px[2] / 255 / 256 + px[3] / 255) * (255 / 256); }
      out.push({ s: [sx, sy], world: [p.x, p.z].map(x => +x.toFixed(1)), c0: [u, w, z].map(x => +x.toFixed(3)), stored: stored && +stored.toFixed(3), shadowed: stored !== null && z + sh.bias > stored });
    }
    return out;
  });
  for (const x of sp) console.log('SP', JSON.stringify(x));
  const blk = await ev(() => {
    const cb = window.__cb, C = cb.Cull, out = [];
    const sc = cb.Cascades.list[0].light.shadow.camera;
    sc.updateMatrixWorld();
    const M = sc.matrixWorldInverse.elements, D = sc.userData.D, sinEl = sc.userData.sinEl, R = sc.right;
    for (const s of C.sets) if (s.kind === 'block') for (const c of s.chunks) {
      const b = c.geometry.boundingSphere, x = b.center.x, y = b.center.y, z = b.center.z, r = b.radius;
      const u = M[0] * x + M[4] * y + M[8] * z + M[12], v = M[1] * x + M[5] * y + M[9] * z + M[13], w = M[2] * x + M[6] * y + M[10] * z + M[14];
      const reach = 200 / sinEl + R * 1.2 + 10;
      out.push({ c: [x, y, z].map(Math.round), r: Math.round(r), u: Math.round(u), v: Math.round(v), dw: Math.round(D + w - r), reach: Math.round(reach), on: Math.abs(u) < R + r && Math.abs(v) < R + r + 200 && D + w - r < reach });
    }
    return out.filter(o => Math.abs(o.c[0] - 633) < 400 && Math.abs(o.c[2] - 400) < 400);
  });
  for (const b of blk) console.log('BLK', JSON.stringify(b));
  const f = await ev(() => { const cb = window.__cb; return { focus: [cb.Player.x, cb.Player.z].map(Math.round), cam: cb.camera.position.toArray().map(Math.round) }; });
  console.log('FOCUS', JSON.stringify(f));
}

// ---------- the near shadow map itself, as a picture (white = far from the sun, dark = close) ----------
export async function shadowmap({ ev, shot, step, tp, page }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.Time.hour = 16.6; });
  if (process.env.Q) await ev((Q) => { const cb = window.__cb; cb.Save.d.settings.quality = Q; cb.Game.applyQuality(); }, process.env.Q);
  await tp(633, 330, 0);
  for (let i = 0; i < 6; i++) await step(0.5);
  await lookAt(ev, 633, 900, 0.04, 1);
  await step(0.3);
  await shot('view');
  const ci = Number(process.env.CI || 0);
  const url = await ev((ci) => {
    const cb = window.__cb, R = cb.renderer, sh = cb.Cascades.list[ci].light.shadow, rt = sh.map, N = rt.width;
    const buf = new Uint8Array(N * N * 4);
    R.readRenderTargetPixels(rt, 0, 0, N, N, buf);
    const S = 512, k = N / S, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const cx = cv.getContext('2d'), img = cx.createImageData(S, S);
    let mn = 1, mx = 0; const dv = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = ((Math.floor(y * k)) * N + Math.floor(x * k)) * 4;
      // three packs depth into RGBA (unpackRGBAToDepth)
      const d = buf[i] / 255 / (256 * 256 * 256) * 255 / 255 * 0 + (buf[i] / 255) * (1 / (256 * 256 * 256)) * 0;
      const v = buf[i] / 255 * (255 / 256) / (256 * 256 * 256) * 0 + (buf[i + 0] / 255 / 16777216 + buf[i + 1] / 255 / 65536 + buf[i + 2] / 255 / 256 + buf[i + 3] / 255) * (255 / 256);
      dv[y * S + x] = v; if (v < 0.999) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
    }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = dv[(S - 1 - y) * S + x], g = v >= 0.999 ? 255 : Math.round(30 + 200 * (v - mn) / Math.max(1e-6, mx - mn));
      const j = (y * S + x) * 4; img.data[j] = img.data[j + 1] = img.data[j + 2] = g; img.data[j + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    return cv.toDataURL('image/png');
  }, ci);
  const fs = await import('fs');
  const out = `/tmp/claude-0/shots/shadowmap-c${ci}${process.env.Q ? '-' + process.env.Q : ''}.png`;
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log('MAP', out);
}
