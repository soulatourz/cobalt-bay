// ---------- V206: stealth takedowns ----------
// node test/play.mjs tdview
export async function tdview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 14; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9; cb.RoadRage.ambT = 1e9;
    cb.Arsenal.give('pistol', 30); cb.Arsenal.select('fists');
    const G = cb.SUPERS.find(q => q.id === 'park'); let x = G.cx, z = G.cz - 20;
    for (let k = 0; k < 40 && !(cb.pointFree(x, z, 2) && cb.pointFree(x, z + 2, 1)); k++) { x = G.cx + (k % 8 - 4) * 9; z = G.cz - 40 + Math.floor(k / 8) * 14; }
    window.__spot = { x, z };
    window.__clear = () => { const s = window.__spot; for (const p of [...cb.Peds.list]) if (Math.hypot(p.x - s.x, p.z - s.z) < 30 && !p.tdKeep) p.remove(); };
    window.__clear();
    window.__mkv = (h) => { const s = window.__spot; const q = cb.Peds.spawnAt(s.x, s.z + 1, { h, state: 'idle', look: cb.fillLook({ fem: false }) }); q.timer = 1e9; q.h = h; q.wantH = h; return q; };
    window.__v = window.__mkv(0);
    cb.Player.place(x, z, 0); cb.Player.crouch = true;
  });
  await step(0.3);
  const a = await ev(() => { const cb = window.__cb, T = cb.Takedown, q = window.__v; cb.Player.crouch = true; return { tgt: T.target() === q, pr: T.prompt(k => k) }; });
  // facing you: no
  const a2 = await ev(() => { const cb = window.__cb, q = window.__v; q.h = Math.PI; q.wantH = Math.PI; const t = cb.Takedown.target(); q.h = 0; q.wantH = 0; return { facing: !!t }; });
  // a gun out: that's the shield, not this
  const a3 = await ev(() => { const cb = window.__cb; cb.Arsenal.select('pistol'); const t = cb.Takedown.target(); cb.Arsenal.select('fists'); cb.Player.crouch = true; return { armed: !!t }; });
  ok('crouched, fists, close behind someone with their back to you: H takes them down (not face on, not with a gun out)', a.tgt && /Take them down quietly/.test(a.pr || '') && !a2.facing && !a3.armed, { a, a2, a3 });
  const b = await ev(() => { const cb = window.__cb, r = cb.Takedown.key(); return { r, act: cb.Acts.cur && cb.Acts.cur.def.name, st: window.__v.state }; });
  await step(1.0);
  const b2 = await ev(() => { const cb = window.__cb, P = cb.Player, q = window.__v; return { gap: +Math.hypot(q.x - P.x, q.z - P.z).toFixed(2), over: q.anim.overW, pst: P.state }; });
  await ev(() => { const cb = window.__cb, P = cb.Player, fx = Math.sin(P.h), fz = Math.cos(P.h); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(P.x + fx * 2.6 + fz * 1.6, P.y + 1.5, P.z + fz * 2.6 - fx * 1.6); C.lookAt(P.x + fx * 0.3, P.y + 1.1, P.z + fz * 0.3); C.updateMatrixWorld(); }; });
  await step(0.05); await shot('takedown');
  await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  ok('an arm round their neck from behind: you\'re locked together, they struggle', b.r && b.act === 'takedown' && b.st === 'guard' && b2.gap < 0.6 && b2.over > 0.5 && b2.pst === 'act', { b, b2 });
  await step(2.2);
  const c = await ev(() => { const cb = window.__cb, q = window.__v; return { act: !!cb.Acts.cur, pst: cb.Player.state, st: q.state, ko: q.ko, rag: q.rag, heat: cb.Police.heatLevel, toast: window.__toasts.slice(-1)[0], seen: cb.Takedown.lastSeen }; });
  ok('they go limp and slide to the ground: quiet, nobody saw, no police', !c.act && c.pst === 'foot' && c.rag && c.ko && c.heat === 0 && !c.seen && /Nobody saw/.test(c.toast || ''), c);
  for (let k = 0; k < 10; k++) await step(0.5);
  const d = await ev(() => { const q = window.__v; return { st: q.state, timer: Math.round(q.timer) }; });
  ok('out for a minute', d.st === 'down' && d.timer > 45, d);
  // with someone watching
  await ev(() => { const cb = window.__cb, s = window.__spot; window.__v.remove(); window.__v = window.__mkv(0); cb.Player.place(s.x, s.z, 0); cb.Player.crouch = true; const w = cb.Peds.spawnAt(s.x + 1, s.z + 9, { h: Math.PI, state: 'idle' }); w.timer = 1e9; w.h = Math.PI; w.wantH = Math.PI; window.__w = w; });
  await step(0.3);
  await ev(() => { const cb = window.__cb; cb.Player.crouch = true; cb.Takedown.key(); });
  await step(3);
  const e = await ev(() => { const cb = window.__cb; return { seen: cb.Takedown.lastSeen, toast: window.__toasts.slice(-2).join(' | '), ko: window.__v.ko }; });
  ok('with someone looking: they saw it, and it\'s called in', e.seen && e.ko && /Someone saw that/.test(e.toast), e);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
