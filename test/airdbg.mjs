// debug: the airboats at the camp dock, and the driver on one
export async function airdbg({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; cb.Time.hour = 11; cb.Player.place(-405, 1606, Math.PI); });
  await step(2);
  const r = await ev(() => { const cb = window.__cb, St = cb.Glades.sites[0]; return St.list.map(v => ({ x: +v.x.toFixed(1), y: +v.y.toFixed(2), z: +v.z.toFixed(1), vis: v.group.visible, inScene: !!v.group.parent, asleep: v.asleep, parked: v.parked, kids: v.group.children.length, bodyVis: v.body.visible, onG: v.onGround })); });
  console.log('BOATS', JSON.stringify(r));
  const cam = async (px, py, pz, lx, ly, lz, s = 1) => { await ev(([a, b, c, d, e, f]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(a, b, c); C.lookAt(d, e, f); }; }, [px, py, pz, lx, ly, lz]); await step(s); };
  await cam(-400, 3, 1652, -410, 0, 1641); await shot('dock-boats');
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; cb.Save.d.cash = 999; cb.Player.place(-405, 1604, Math.PI); });
  await step(0.5);
  await ev(() => { const cb = window.__cb; cb.Glades.interact(); });
  await step(2);
  const d = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, P = cb.Player; return { inV: !!v, state: P.state, px: +P.x.toFixed(1), py: +P.y.toFixed(2), vx: v && +v.x.toFixed(1), vy: v && +v.y.toFixed(2) }; });
  console.log('DRIVER', JSON.stringify(d));
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x + Math.cos(v.h) * 5, v.y + 2.6, v.z - Math.sin(v.h) * 5); C.lookAt(v.x, v.y + 1.3, v.z); }; });
  await step(0.6); await shot('driver-side');
  console.log('CHECKS 0/0');
}
