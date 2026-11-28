// ---------- what a frame costs, by what's drawn: hide each new system in turn and see what it saves ----------
// node test/play.mjs drawsplit
export async function drawsplit({ ev, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 13; cb.Weather.force('clear'); const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  await ev(() => { const cb = window.__cb, v = [3 * 80 + 30, 1.7, 4 * 80 + 2.2, 3 * 80 + 140, 1.5, 4 * 80 + 1]; cb.Player.place(v[0], v[2] + 6, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(v[0], v[1], v[2]); c.lookAt(v[3], v[4], v[5]); }; });
  await step(1.5);
  const res = await ev(() => {
    const cb = window.__cb, I = cb.renderer.info;
    // (the shadow maps aren't all redrawn every frame: averaged over twelve frames, after four to settle)
    const measure = () => { for (let i = 0; i < 4; i++) cb.draw(); I.autoReset = false; I.reset(); for (let i = 0; i < 12; i++) cb.draw(); const o = { calls: Math.round(I.render.calls / 12), tris: Math.round(I.render.triangles / 12) }; I.autoReset = true; return o; };
    const base = measure(), out = { base, base2: measure(), base3: measure() };
    const groups = {
      balconies: (() => { const ms = [cb.Balconies.slabMesh && cb.Balconies.slabMesh.material, cb.Balconies.railMesh && cb.Balconies.railMesh.material]; const L = []; cb.scene.traverse(o => { if (o.isMesh && ms.includes(o.material)) L.push(o); }); return L; })(),
      balconyLife: Object.values(cb.Balconies.lifeIm || {}),
      clutter: Object.values(cb.Clutter.near || {}),
      realProps: Object.values(cb.RealProp.near || {}),
      birds: [cb.Birds.im], cones: [cb.LightCones.im, cb.LightCones.beams], litter: [cb.Litter.im],
      sky: [cb.SkyLife.im, cb.SkyLife.trails, cb.SkyLife.planePts, cb.SkyLife.beaconPts],
    };
    groups.clutterAgain = groups.clutter;
    for (const [k, list] of Object.entries(groups)) {
      const L = list.filter(Boolean), was = L.map(m => m.visible);
      L.forEach(m => m.visible = false);
      const m = measure(); out[k] = { calls: base.calls - m.calls, tris: base.tris - m.tris, abs: m };
      L.forEach((m, i) => m.visible = was[i]);
    }
    // the biggest single meshes in the scene by triangles (for whatever else is heavy)
    const big = [];
    cb.scene.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry) return; const g = o.geometry, n = (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3 * (o.isInstancedMesh ? o.count : 1); if (n > 150000) big.push([o.name || o.material.type + (o.material.name ? ':' + o.material.name : ''), Math.round(n), o.isInstancedMesh ? 'inst' + o.count : '', o.castShadow ? 'shadow' : '']); });
    big.sort((a, b) => b[1] - a[1]); out.big = big.slice(0, 15);
    return out;
  });
  for (const [k, v] of Object.entries(res)) console.log('SPLIT', k, JSON.stringify(v));
  console.log('CHECKS done');
}
