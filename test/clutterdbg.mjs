export async function clutterdbg({ ev, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 13; cb.Weather.force('clear'); });
  await ev(() => { const cb = window.__cb, v = [3 * 80 + 30, 1.7, 4 * 80 + 2.2, 3 * 80 + 140, 1.5, 4 * 80 + 1]; cb.Player.place(v[0], v[2] + 6, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(v[0], v[1], v[2]); c.lookAt(v[3], v[4], v[5]); }; });
  await step(1.5);
  const r = await ev(() => {
    const cb = window.__cb, out = {};
    for (const [k, im] of Object.entries(cb.Clutter.near)) { const g = im.geometry; out[k] = { count: im.count, groups: g.groups.length, mats: Array.isArray(im.material) ? im.material.length : 1, tris: (g.index ? g.index.count : g.attributes.position.count) / 3, shadow: im.castShadow }; }
    for (const [k, im] of Object.entries(cb.RealProp.near)) { const g = im.geometry; out['rp_' + k] = { count: im.count, groups: g.groups.length, mats: Array.isArray(im.material) ? im.material.length : 1, tris: (g.index ? g.index.count : g.attributes.position.count) / 3 }; }
    return out;
  });
  for (const [k, v] of Object.entries(r)) console.log('CL', k, JSON.stringify(v));
  console.log('CHECKS done');
}
