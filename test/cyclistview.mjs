// ---------- V184b: people on bikes in the traffic ----------
// node test/play.mjs cyclistview
export async function cyclistview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 11; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.HUD.say = () => {}; cb.Player.place(6 * 80 + 10, 3 * 80 + 10, 0); });
  await step(1.5);
  const a = await ev(() => {
    const cb = window.__cb, P = 80, n = [6, 3], nb = cb.nodeNeighbors(6, 3)[0];
    const h = Math.atan2(nb[0] - n[0], nb[1] - n[1]), v = cb.Vehicles.spawn('roadbike', n[0] * P + Math.sin(h) * 12, n[1] * P + Math.cos(h) * 12, h, {});
    cb.Traffic.makeTrafficAI(v, [n, nb]); v.ai.cruise = 6; v.traffic = true; window.__cy = v;
    return { nb, x: v.x | 0, z: v.z | 0 };
  });
  await step(3);
  await ev(() => { const cb = window.__cb, v = window.__cy; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x + Math.cos(v.h) * 4, v.y + 1.8, v.z - Math.sin(v.h) * 4); C.lookAt(v.x, v.y + 0.9, v.z); }; });
  await step(0.3); await shot('cyclist');
  const x0 = await ev(() => ({ x: window.__cy.x, z: window.__cy.z, ph: window.__cy.pedalPh }));
  await step(5);
  const b = await ev((x0) => { const v = window.__cy; return { d: +Math.hypot(v.x - x0.x, v.z - x0.z).toFixed(1), sp: +v.speed.toFixed(1), ph: +(v.pedalPh - x0.ph).toFixed(1), rider: !!v.drv, dead: v.dead, mode: v.ai && v.ai.mode }; }, x0);
  ok('someone on a bike out in the traffic: riding along the street at a cyclist\'s pace, pedalling', b.d > 15 && b.sp > 3 && b.sp < 9 && b.ph > 3 && b.rider && !b.dead && b.mode === 'traffic', { a, b });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
