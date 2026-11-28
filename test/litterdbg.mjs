export async function litterdbg({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 12; cb.Weather.force('clear'); const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const x = 3 * 80 + 30, z = 4 * 80 + 2.2;
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z + 9.5, 0); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(x, 1.6, z); c.lookAt(x + 7, 0, z + 2); }; }, [x, z]);
  await step(1.5);
  const info = await ev(() => { const cb = window.__cb, L = cb.Litter, c = cb.camera.position; return { cam: [c.x, c.y, c.z], im: { count: L.im.count, vis: L.im.visible, inScene: !!L.im.parent, layers: L.im.layers.mask }, items: L.list.slice(0, 8).map(i => ({ k: i.K.k, x: +i.x.toFixed(1), y: +i.y.toFixed(2), z: +i.z.toFixed(1), g: +cb.groundHeight(i.x, i.z).toFixed(2) })) }; });
  console.log('INFO', JSON.stringify(info));
  // look straight down at one from 1.5 m
  await ev(() => { const cb = window.__cb, L = cb.Litter, it = L.list.find(i => i.K.k === 'paper'); window.__it = it; cb.CameraRig.update = () => { const c = cb.camera; c.position.set(it.x + 0.6, it.y + 1.4, it.z + 0.6); c.lookAt(it.x, it.y, it.z); }; });
  await step(0.3); await shot('down');
  const m = await ev(() => { const L = window.__cb.Litter, a = new window.__cb.THREE.Matrix4(); L.im.getMatrixAt(0, a); return a.elements.map(v => +v.toFixed(2)); });
  console.log('M0', JSON.stringify(m));
  console.log('CHECKS done');
}
