// ---------- V133: the clutter (deliveries by the shop fronts, the yards round the warehouses): placed, loaded, drawn as the model close by ----------
// node test/play.mjs clutterview
export async function clutterview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 11; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const info = await ev(() => { const C = window.__cb.Clutter; return { counts: C.counts, loaded: Object.keys(C.near), H: Object.fromEntries(Object.entries(C.H).map(([k, v]) => [k, +v.toFixed(2)])) }; });
  ok('placed: deliveries outside the shops and yards round the warehouses', info.counts && info.counts.shop > 200 && info.counts.shop < 900 && info.counts.yard > 40, info.counts);
  ok('all ten models loaded, at believable sizes', info.loaded.length === 10 && info.H.barrel > 0.7 && info.H.barrel < 1.1 && info.H.barrier > 0.6 && info.H.barrier < 1.2 && info.H.cbox > 0.2 && info.H.cbox < 0.8, info);
  // look at a few: the first item of a set, from 4.5 m out and a little up
  const look = async (name, pred) => {
    const at = await ev((pred) => {
      const cb = window.__cb, C = cb.Clutter, f = new Function('it', 'return ' + pred);
      const L = C.items.filter(f); if (!L.length) return null;
      const it = L[Math.floor(L.length * 0.37)];
      // (out from the wall: the set's turn, near enough)
      const nx = Math.sin(it.rot), nz = Math.cos(it.rot);
      cb.Player.place(it.x + nx * 7, it.z + nz * 7, 0);
      cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update;
      cb.CameraRig.update = () => { const c = cb.camera; c.position.set(it.x + nx * 4.2 + nz * 1.2, it.g + 1.7, it.z + nz * 4.2 - nx * 1.2); c.lookAt(it.x, it.g + 0.5, it.z); };
      return { x: +it.x.toFixed(1), z: +it.z.toFixed(1), kind: it.kind };
    }, pred);
    await step(1.2);
    const drawn = await ev(() => Object.fromEntries(Object.entries(window.__cb.Clutter.near).map(([k, im]) => [k, im.count])));
    await shot(name);
    return { at, drawn };
  };
  const a = await look('delivery', "it.kind === 'cbox' && it.under.length === 1");
  ok('close to a delivery: the boxes drawn as the model', a.at && a.drawn.cbox > 0, a);
  const b = await look('yard', "it.kind === 'wcrate'");
  ok('close to a yard: the pallet, the crate and the drums drawn', b.at && b.drawn.pallet > 0 && b.drawn.wcrate > 0 && b.drawn.barrel > 0, b);
  const c = await look('barriers', "it.kind === 'barrier'");
  ok('concrete barriers along a wall', c.at && c.drawn.barrier > 0, c);
  const d = await look('drums', "it.kind === 'tyre' && it.tilt");
  ok('drums and a tyre lying flat', d.at && d.drawn.tyre > 0, d);
  // walking into one stops you
  const solid = await ev(() => { const cb = window.__cb, C = cb.Clutter, it = C.items.find(i => i.kind === 'barrel'); const hit = cb.City.boxes.filter(b => b.clutter && it.x > b.x0 && it.x < b.x1 && it.z > b.z0 && it.z < b.z1).length; return hit; });
  ok('solid: a set stands in a box you walk into', solid > 0, solid);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
