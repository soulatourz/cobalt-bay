// ---------- which objects a frame draws most (calls and triangles by object, one frame) ----------
export async function drawwho({ ev, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 13; cb.Weather.force('clear'); const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  await ev(() => { const cb = window.__cb, v = [3 * 80 + 30, 1.7, 4 * 80 + 2.2, 3 * 80 + 140, 1.5, 4 * 80 + 1]; cb.Player.place(v[0], v[2] + 6, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(v[0], v[1], v[2]); c.lookAt(v[3], v[4], v[5]); }; });
  await step(1.5);
  const r = await ev(() => {
    const cb = window.__cb, R = cb.renderer, orig = R.renderBufferDirect.bind(R), by = new Map();
    const clutterSet = new Set(Object.values(cb.Clutter.near));
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const key = object.uuid;
      let e = by.get(key); if (!e) { e = { name: (clutterSet.has(object) ? 'CLUTTER:' : '') + (object.name || object.type) + '/' + (material.type || '') + (material.name ? ':' + material.name : ''), calls: 0, n: object.isInstancedMesh ? object.count : 1, cams: new Set() }; by.set(key, e); }
      e.calls++; e.cams.add(camera.type + (camera.name || ''));
      return orig(camera, scene, geometry, material, object, group);
    };
    const trace = () => { for (let i = 0; i < 4; i++) cb.draw(); by.clear(); cb.draw(); const m = new Map(); for (const [k, e] of by) m.set(k, { ...e }); return m; };
    const A = trace();
    const hide = Object.values(cb.Clutter.near); hide.forEach(m => m.visible = false);
    const B = trace();
    hide.forEach(m => m.visible = true);
    R.renderBufferDirect = orig;
    // what draws less with the clutter hidden
    const diff = new Map();
    for (const [k, e] of A) { const b = B.get(k), d = e.calls - (b ? b.calls : 0); if (d) { const nm = e.name + ' [' + [...e.cams].join(',') + ']'; const o = diff.get(nm) || { name: nm, objs: 0, calls: 0 }; o.objs++; o.calls += d; diff.set(nm, o); } }
    window.__diff = [...diff.values()].sort((a, b) => b.calls - a.calls).slice(0, 20);
    window.__AB = [[...A.values()].reduce((s, e) => s + e.calls, 0), [...B.values()].reduce((s, e) => s + e.calls, 0)];
    by.clear(); for (const [k, e] of A) by.set(k, e);
    const L = [...by.values()].map(e => ({ name: e.name, calls: e.calls, n: e.n, cams: [...e.cams].join(',') })).sort((a, b) => b.calls - a.calls);
    const tot = L.reduce((s, e) => s + e.calls, 0);
    const clutter = L.filter(e => e.name.startsWith('CLUTTER'));
    return { tot, objects: L.length, top: L.slice(0, 5), clutter: [], diff: window.__diff, AB: window.__AB };
  });
  console.log('WHO tot', r.tot, 'objects', r.objects, 'visible/hidden', JSON.stringify(r.AB));
  for (const e of r.diff) console.log('WHOD', JSON.stringify(e));
  for (const e of r.top) console.log('WHO', JSON.stringify(e));
  for (const e of r.clutter) console.log('WHOC', JSON.stringify(e));
  console.log('CHECKS done');
}
