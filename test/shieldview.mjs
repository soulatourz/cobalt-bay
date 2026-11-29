// ---------- V201: a human shield ----------
// node test/play.mjs shieldview
export async function shieldview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 14; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9;
    cb.Arsenal.give('pistol', 90); cb.Arsenal.select('pistol');
    // out in the open: the middle of the Central Green
    const G = cb.SUPERS.find(q => q.id === 'park'); let x = G.cx, z = G.cz - 20;
    for (let k = 0; k < 40 && !(cb.pointFree(x, z, 1.5) && cb.pointFree(x, z + 16, 2) && cb.lineOfSight(x, z, x, z + 16)); k++) { x = G.cx + (k % 8 - 4) * 9; z = G.cz - 40 + Math.floor(k / 8) * 14; }
    cb.Player.place(x, z, 0);
    for (const p of [...cb.Peds.list]) if (Math.hypot(p.x - x, p.z - z) < 25) p.remove();
    const q = cb.Peds.spawnAt(x, z + 1.15, { h: Math.PI, state: 'idle', look: cb.fillLook({ fem: true }) }); q.timer = 99; window.__hq = q;
  });
  await step(0.3);
  const a = await ev(() => { const cb = window.__cb, S = cb.Shield, q = window.__hq; const pr = S.prompt(k => k), r = S.key(); return { armed: cb.Arsenal.armed, pr, r, held: S.p === q, st: q.state, shield: q.shield, mind: !!q.mind, heat: cb.Police.heatLevel, toast: window.__toasts.slice(-1)[0] }; });
  ok('a pistol out, close to someone: H and they\'re your shield, and it\'s called in (two stars)', a.armed && /Grab them as a shield/.test(a.pr || '') && a.r && a.held && a.st === 'guard' && a.shield && !a.mind && a.heat >= 2 && /hold their fire/.test(a.toast || ''), a);
  // walking with them
  const w0 = await ev(() => ({ x: window.__cb.Player.x, z: window.__cb.Player.z }));
  let vmax = 0;
  for (let k = 0; k < 10; k++) { await step(0.2, ['KeyW', 'ShiftLeft']); vmax = Math.max(vmax, await ev(() => Math.hypot(window.__cb.Player.vx, window.__cb.Player.vz))); }
  const w = await ev(([x0, z0]) => { const cb = window.__cb, P = cb.Player, q = window.__hq; const fx = Math.sin(P.h), fz = Math.cos(P.h), dx = q.x - P.x, dz = q.z - P.z; return { moved: +Math.hypot(P.x - x0, P.z - z0).toFixed(2), gap: +Math.hypot(dx, dz).toFixed(2), ahead: +((dx * fx + dz * fz)).toFixed(2), hands: +q.anim.hands.toFixed(2), held: cb.Shield.p === q }; }, [w0.x, w0.z]);
  ok('you walk (no running), and they stay in front of you, hands up', w.held && w.moved > 1 && vmax < 2.1 && w.gap < 0.6 && w.ahead > 0.3 && w.hands > 0.8, { w, vmax: +vmax.toFixed(2) });
  // the police, holding their fire
  await ev(() => {
    const cb = window.__cb, P = cb.Player, fx = Math.sin(P.h), fz = Math.cos(P.h);
    window.__cops = [];
    for (const [r, s] of [[12, -2], [13, 2.5]]) { const c = cb.Peds.spawnAt(P.x + fx * r + fz * s, P.z + fz * r - fx * s, { cop: true, state: 'cop', h: P.h + Math.PI }); window.__cops.push(c); }
    window.__hp0 = P.health; P.lastFiredAt = -99; cb.Brain.barkLog.length = 0;
  });
  for (let k = 0; k < 16; k++) await step(0.5, ['KeyK']);
  const c = await ev(() => { const cb = window.__cb, P = cb.Player; return { seen: cb.Police.seen, eyes: cb.Police.eyes.filter(e => e.kind === 'foot').map(e => [e.sees, Math.round(Math.hypot(e.x - P.x, e.z - P.z)), cb.lineOfSight(e.x, e.z, P.x, P.z)]), off: window.__cops.map(c => c.offDuty), states: window.__cops.map(c => c.state), guns: window.__cops.map(c => c.gunType), fired: P.lastFiredAt > 0, hp: P.health - window.__hp0, barks: cb.Brain.barkLog.map(b => b.text), held: cb.Shield.p === window.__hq, end: cb.Shield.lastEnd, hq: [window.__hq.state, window.__hq.dead, window.__hq.rag], cars: cb.Vehicles.list.filter(v => v.policeUnit).map(v => [Math.round(Math.hypot(v.x - P.x, v.z - P.z)), +v.speed.toFixed(1)]), lethal: cb.Police.lethal() }; });
  ok('the police draw on you but hold their fire, and tell you to let them go', c.held && c.lethal && c.guns.every(g => g) && !c.fired && c.hp === 0 && c.barks.some(t => /Let them go|Drop the weapon|Nobody has to|Hold your fire|walking out/.test(t)), c);
  // a picture of it
  await ev(() => { const cb = window.__cb, P = cb.Player, fx = Math.sin(P.h), fz = Math.cos(P.h); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(P.x + fx * 3.2 - fz * 1.6, P.y + 1.75, P.z + fz * 3.2 + fx * 1.6); C.lookAt(P.x, P.y + 1.35, P.z); C.updateMatrixWorld(); }; });
  await step(0.05, ['KeyK']); await shot('human-shield');
  await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  // your own shots go past them
  const s = await ev(() => { const cb = window.__cb, P = cb.Player, q = window.__hq, dx = q.x - P.x, dz = q.z - P.z, l = Math.hypot(dx, dz); const R = cb.Shots.cast(P.x, P.y + 1.45, P.z, dx / l, -0.01, dz / l, 30, P); return { who: R.who === q ? 'hostage' : R.who ? (R.who.cop ? 'cop' : 'other') : null }; });
  ok('you can shoot over their shoulder: your shots don\'t hit them', s.who !== 'hostage', s);
  // let go
  const r = await ev(() => { const cb = window.__cb, q = window.__hq; cb.Shield.key(); return { held: !!cb.Shield.p, st: q.state, freed: cb.Shield.freed.some(f => f.q === q), shield: q.shield, hold: window.__cops.some(c => cb.Shield.holdFire(c)) }; });
  ok('H again: you shove them away and they run (and the police are free to shoot)', !r.held && r.st === 'flee' && r.freed && !r.shield && !r.hold, r);
  // holding on too long: they break free
  await ev(() => { const cb = window.__cb, P = cb.Player; for (const c of window.__cops) c.remove(); cb.Police.reset(); const q = cb.Peds.spawnAt(P.x + Math.sin(P.h) * 1.1, P.z + Math.cos(P.h) * 1.1, { h: P.h + Math.PI, state: 'idle' }); q.timer = 99; window.__hq2 = q; });
  await step(0.3);
  const g2 = await ev(() => { const cb = window.__cb, P = cb.Player, q = window.__hq2; P.h = Math.atan2(q.x - P.x, q.z - P.z); const r = cb.Shield.key(); cb.Shield.t = 0.2; return { r, held: cb.Shield.p === q, d: +Math.hypot(q.x - P.x, q.z - P.z).toFixed(2), st: q.state }; });
  const sts = [];
  for (let k = 0; k < 6; k++) { await step(0.1, ['KeyK']); sts.push(await ev(() => { const q = window.__hq2; return q.state + (q.mind && q.mind.react ? ':' + (q.mind.react.kind || q.mind.react.type || '?') : ''); })); }
  const f = await ev(() => { const cb = window.__cb, q = window.__hq2; return { held: !!cb.Shield.p, st: q.state, end: cb.Shield.lastEnd, toast: window.__toasts.slice(-1)[0] }; });
  f.sts = sts; f.g2 = g2;
  ok('hold them too long and they break free', !f.held && f.st === 'flee' && /break free/.test(f.toast || ''), f);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
