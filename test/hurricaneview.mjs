// ---------- V155: a hurricane: the warning, the bands, the core, the eye, the aftermath ----------
// node test/play.mjs hurricaneview
export async function hurricaneview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.toast = () => {}; window.__says = []; cb.HUD.say = (a, b) => window.__says.push(a + ': ' + b); cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  await ev(() => { const cb = window.__cb; cb.Time.hour = 13.5; cb.Player.place(420, 975, Math.PI); });
  await step(1);
  // the warning
  const w = await ev(() => { const cb = window.__cb; cb.Hurricane.start({ at: 0 }); return { on: cb.Hurricane.on, name: cb.Hurricane.name, ph: cb.Hurricane.phase(), says: window.__says.slice(), post: cb.Save.d.feed && cb.Save.d.feed.posts[0] ? cb.Save.d.feed.posts[0].text : null }; });
  ok('a hurricane warning goes out (on screen and on Flash)', w.on && w.ph === 'warning' && w.says.length > 0 && /HURRICANE/.test(w.post || ''), w);
  // into the core
  await ev(() => { const cb = window.__cb, H = cb.HURR; cb.Hurricane.t = H.warn + H.bands + 0.4; });
  await step(14);
  const c = await ev(() => { const cb = window.__cb, W = cb.Weather; return { kind: W.kind, wind: +W.wind.toFixed(2), rain: +W.rain.toFixed(2), over: +W.over.toFixed(2), k: +cb.Hurricane.k.toFixed(2), lift: +cb.seaLiftAt(1000).toFixed(2), ws: +(cb.waterSurfaceAt ? cb.waterSurfaceAt(400, 1000) : 0).toFixed(2), flying: cb.Hurricane.flying.length, peds: cb.CityLife ? +cb.CityLife.pedK.toFixed(2) : null }; });
  ok('in the core: a roaring wind, rain driven sideways, the sea up over the beach, things flying, nobody out', c.kind === 'hurricane' && c.wind > 1.5 && c.rain > 0.6 && c.lift > 0.35 && c.peds < 0.2 && c.flying > 8, c);
  const cam = async (px, py, pz, lx, ly, lz, s = 1) => { await ev(([a, b, cc, d, e, f]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(a, b, cc); C.lookAt(d, e, f); }; }, [px, py, pz, lx, ly, lz]); await step(s); };
  await cam(420, 3, 960, 420, 0, 1060, 1.5); await shot('core-beach');
  await cam(400, 1.6, 992, 560, 0.5, 1010, 1); await shot('core-surge');
  await cam(470, 3, 950, 380, 9, 972, 1); await shot('core-palms');
  await cam(380, 2, 900, 470, 6, 880, 1.2); await shot('core-street');
  await cam(600, 40, 700, 600, 0, 900, 1); await shot('core-sea');
  // the eye: calm, a hole of sky
  await ev(() => { const cb = window.__cb, H = cb.HURR; cb.Hurricane.t = H.warn + H.bands + H.core + 0.25; });
  await step(16);
  const e = await ev(() => { const cb = window.__cb, W = cb.Weather; return { ph: cb.Hurricane.phase(), wind: +W.wind.toFixed(2), rain: +W.rain.toFixed(2) }; });
  ok('the eye: the wind drops and the rain stops', e.ph === 'eye' && e.wind < 0.9 && e.rain < 0.3, e);
  await cam(400, 2, 940, 430, 60, 1000, 0.5); await shot('eye');
  // after: it's gone; branches and fronds down, a boat on the sand, the power out at night
  await ev(() => { const cb = window.__cb, H = cb.HURR; cb.Hurricane.t = H.warn + H.bands + H.core + H.eye + H.core2 + H.ease + 0.01; });
  await step(2);
  const a = await ev(() => { const cb = window.__cb, Hc = cb.Hurricane; return { on: Hc.on, ph: Hc.phase(), fronds: Hc.down.frond.count, branches: Hc.down.branch.count, boat: !!(Hc.beached && !Hc.beached.removed), out: +Hc.outage.toFixed(2), bx: Hc.beached && Math.round(Hc.beached.x) }; });
  ok('afterwards: fronds and branches all over, a boat washed up on the beach, the power out', !a.on && a.ph === 'after' && a.fronds > 300 && a.branches > 100 && a.boat && a.out > 0.5, a);
  await ev(() => { const cb = window.__cb; cb.Weather.force('cloudy'); cb.Time.hour = 9; });
  await step(2);
  const dbg = await ev(() => { const cb = window.__cb, D = cb.Hurricane.down, m = new cb.THREE.Matrix4(), p = new cb.THREE.Vector3(); let n = 0; for (let i = 0; i < D.frond.count; i++) { D.frond.getMatrixAt(i, m); p.setFromMatrixPosition(m); if (Math.hypot(p.x - cb.Player.x, p.z - cb.Player.z) < 50) n++; } return { near: n, px: Math.round(cb.Player.x), pz: Math.round(cb.Player.z) }; });
  console.log('DEBRIS', JSON.stringify(dbg));
  await cam(dbg.px - 14, 2.0, dbg.pz - 30, dbg.px + 10, 0.2, dbg.pz - 50, 1); await shot('after-street');
  const bx = a.bx || 400;
  await cam(bx + 12, 3, 985, bx, 0, 998, 1); await shot('after-beach');
  await ev(() => { const cb = window.__cb; cb.Time.hour = 22; });
  await step(2);
  const n = await ev(() => { const cb = window.__cb; return { lamp: +cb.World.lampOn.toFixed(2) }; });
  ok('at night with the power still out the street lights are dark', n.lamp < 0.3, n);
  await cam(380, 2.2, 905, 440, 1, 880, 1); await shot('after-dark');
  console.log('CHECKS', checks.filter(c2 => c2[1]).length + '/' + checks.length);
}
