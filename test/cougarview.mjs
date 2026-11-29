// ---------- V189: a mountain lion on Coyote Ridge ----------
// node test/play.mjs cougarview
export async function cougarview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.Save.d.settings.tips = false; cb.Time.hour = 17.5; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; const L = cb.RIDGE.lookout; cb.Player.place(L.x, L.z + 30, 0); });
  await step(2);
  // one of them at a time, rarer by day than at night
  const pk = await ev(() => {
    const cb = window.__cb, W = cb.Wild; W.list.length = 0; W.spawnT = 999;
    const count = (h) => { cb.Time.hour = h; let n = 0; for (let i = 0; i < 2000; i++) if (W.pickKind() === 'cougar') n++; return n; };
    const day = count(12), night = count(23.5);
    W.list.push({ kind: 'cougar', dead: false }); const withOne = count(23.5); W.list.length = 0; cb.Time.hour = 17.5;
    return { day, night, withOne };
  });
  ok('mountain lions: rare by day, more about at night, never two at once', pk.day > 20 && pk.day < 160 && pk.night > pk.day * 1.8 && pk.withOne === 0, pk);
  const mk = async (dx, dz) => ev(([dx, dz]) => {
    const cb = window.__cb, W = cb.Wild, P = cb.Player, K = cb.WILD_KINDS.cougar; W.list.length = 0;
    const x = P.x + dx, z = P.z + dz, a = { kind: 'cougar', x, z, y: cb.groundHeight(x, z), h: Math.atan2(P.x - x, P.z - z), sz: 1.0, state: 'graze', t: 0, next: 99, speed: 0, want: 0, ph: 0, neck: 1, alert: 0, hp: K.hp, dead: false, lead: null, buck: false, tailF: 0, roll: 0, pitch: 0, wantH: 0, shots: 0 };
    W.list.push(a); window.__cg = a; P.health = 100; P.crouch = false; return { ok: W.okGround(x, z), d: Math.round(Math.hypot(dx, dz)) };
  }, [dx, dz]);
  // it notices you and doesn't run: it stalks, low, toward you (your back to it)
  const m1 = await mk(4, 25);
  await ev(() => { const cb = window.__cb, P = cb.Player, a = window.__cg; P.h = Math.atan2(P.x - a.x, P.z - a.z); });
  await step(3);
  const a = await ev(() => { const cb = window.__cb, a = window.__cg, P = cb.Player; return { state: a.state, low: +(a.low || 0).toFixed(2), d: +Math.hypot(a.x - P.x, a.z - P.z).toFixed(1), toast: window.__toasts.find(t => /mountain lion/.test(t)) }; });
  {
    const st = await ev(() => { const a = window.__cg; return { x: a.x, y: a.y, z: a.z }; });
    await ev(([x, y, z]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(x + 4, Math.max(y + 1.4, cb.groundHeight(x + 4, z + 3) + 1.3), z + 3); C.lookAt(x, y + 0.4, z); C.updateMatrixWorld(); }; }, [st.x, st.y, st.z]);
    await step(0.1); await shot('cougar-stalk');
    await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  }
  ok('it sees you and doesn\'t run: low to the ground, it stalks toward you (and you get a warning)', m1.ok && a.state === 'stalk' && a.low > 0.5 && a.d < 25 && !!a.toast, { m1, a });
  // your back to it: from a dozen metres it springs
  let b = null;
  for (let k = 0; k < 40; k++) {
    await ev(() => { const cb = window.__cb, P = cb.Player, a = window.__cg; P.h = Math.atan2(P.x - a.x, P.z - a.z); });
    await step(0.5);
    b = await ev(() => { const cb = window.__cb, a = window.__cg, P = cb.Player; return { state: a.state, hp: Math.round(P.health), d: +Math.hypot(a.x - P.x, a.z - P.z).toFixed(1), struck: !!a.struck }; });
    if (b.hp < 100) break;
  }
  ok('turn your back and it closes in and springs: it hits you hard, then backs off to come again', b && b.hp < 75 && b.hp > 0 && (b.state === 'retreat' || b.state === 'stalk'), b);
  // face it, stand tall and still: it loses its nerve
  await mk(-6, 22);
  let c = null;
  for (let k = 0; k < 24; k++) {
    await ev(() => { const cb = window.__cb, P = cb.Player, a = window.__cg; P.h = Math.atan2(a.x - P.x, a.z - P.z); P.vx = P.vz = 0; P.crouch = false; });
    await step(0.5);
    c = await ev(() => { const cb = window.__cb, a = window.__cg, P = cb.Player; return { state: a.state, nerve: +(a.nerve || 0).toFixed(1), hp: Math.round(P.health), d: +Math.hypot(a.x - P.x, a.z - P.z).toFixed(1), toast: window.__toasts.slice(-1)[0] }; });
    if (k === 4) {
      const st = await ev(() => { const a = window.__cg; return { x: a.x, y: a.y, z: a.z, h: a.h }; });
      await ev(([x, y, z, h]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; const cx = x + Math.cos(h) * 3.2 + Math.sin(h) * 1.5, cz = z - Math.sin(h) * 3.2 + Math.cos(h) * 1.5; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(cx, Math.max(y + 1.6, cb.groundHeight(cx, cz) + 1.4), cz); C.lookAt(x, y + 0.45, z); C.updateMatrixWorld(); }; }, [st.x, st.y, st.z, st.h]);
      await step(0.05); await shot('cougar-close');
      await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
    }
    if (c.state === 'flee') break;
  }
  ok('face it and stand tall: it hesitates, then loses its nerve and slinks off', c && c.state === 'flee' && c.hp === 100 && /loses its nerve/.test(c.toast || ''), c);
  // shoot one: a trophy
  await mk(5, 28);
  const d = await ev(() => {
    const cb = window.__cb, a = window.__cg, P = cb.Player, W = cb.WEAPONS.marksman || cb.WEAPONS.rifle || cb.WEAPONS.pistol;
    for (let k = 0; k < 6 && !a.dead; k++) cb.Shots.fire(P, W, P.x, P.y + 1.5, P.z, a.x, a.y + 0.6, a.z, 0, {});
    return { dead: a.dead, shots: a.shots };
  });
  await step(1);
  const e = await ev(() => { const cb = window.__cb, a = window.__cg; cb.Player.place(a.x + 1.2, a.z, 0); return true; });
  await step(0.3);
  const f = await ev(() => { const cb = window.__cb; const pr = cb.Wild.prompt(k => k); const r = cb.Wild.interact(); const bag = cb.Save.d.hunt && cb.Save.d.hunt.bag; return { pr, r, item: bag && bag[bag.length - 1] }; });
  ok('shoot one and field-dress it: a mountain lion, worth a lot more than a deer', d.dead && e && /mountain lion/.test(f.pr || '') && f.r && f.item && f.item.k === 'cougar' && f.item.v >= 300, { d, f });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
