// ---------- V125: robbing a shop (the till, the safe, the silent alarm), marked notes, cash lost, the criminal profile ----------
// node test/play.mjs robbery
export async function dbgrob({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear');
    cb.Arsenal.give('pistol', 120); cb.Arsenal.select('pistol');
    cb.Save.d.cash = 0; cb.Save.d.bank = 5000; cb.Save.d.marked = 0; cb.Save.d.crim = { care: 0, wild: 0, shattered: false };
    cb.Save.d.items = Object.assign(cb.Save.d.items || {}, { mask: true });
  });
  // a corner shop near the middle of town, open now
  const s = await ev(() => { const cb = window.__cb, P = cb.Player; const sh = cb.Shops.list.filter(s => s.kind === 'store' && s.D > 6 && (s.ru1 - s.ru0) > 4.6 && cb.Shops.open(s, 13) && !/PAWN|HARDWARE|LAUNDROMAT/.test(s.name || '')).sort((a, b) => Math.hypot(a.door.x - 600, a.door.z - 600) - Math.hypot(b.door.x - 600, b.door.z - 600))[0]; return { id: sh.id, name: sh.name, x: sh.out.x, z: sh.out.z, face: sh.face }; });
  await tp(s.x, s.z, s.face); await step(1.5); await step(1.3, ['KeyW']); await step(0.4);
  // just you and the clerk (no customers to call it in, no police about)
  const room = await ev((id) => {
    const cb = window.__cb, I = cb.Interiors, rec = I.built.get(id), P = cb.Player;
    if (!rec) return null;
    for (const p of rec.peds.slice()) if (!p.staff) p.remove();
    for (const p of cb.Peds.list.slice()) if (p.cop) p.remove();
    for (const v of cb.Vehicles.list.slice()) if (v.policeUnit && !v.isPlayer) v.remove();
    const c = rec.peds.find(p => p.staff && p.staff !== 'guard' && !p.dead);
    if (!c) return { inside: !!I.inside, staff: rec.peds.map(p => p.staff) };
    // stand in front of the counter, three metres off, and face them
    const dx = Math.sin(c.h), dz = Math.cos(c.h);
    P.x = c.x + dx * 2.6; P.z = c.z + dz * 2.6;
    window.__clerk = c;
    return { inside: I.inside && I.inside.id === id, staff: c.staff };
  }, s.id);
  console.log('shop', s.name, JSON.stringify(room));
  const aim = () => ev(() => {
    const cb = window.__cb, P = cb.Player, p = window.__clerk;
    let yaw = Math.atan2(-(p.x - P.x), -(p.z - P.z));
    for (let k = 0; k < 4; k++) { const ox = P.x + Math.cos(yaw) * 0.68, oz = P.z - Math.sin(yaw) * 0.68; yaw = Math.atan2(-(p.x - ox), -(p.z - oz)); }
    cb.CameraRig.yaw = yaw; cb.CameraRig.pitch = 0.08; P.h = yaw + Math.PI;
  });
  const st = () => ev(() => { const cb = window.__cb, J = cb.StoreRob.job, el = document.getElementById('scan'), mk = document.getElementById('marked');
    return { cash: cb.Save.d.cash, marked: cb.Save.d.marked || 0, heat: cb.Police.heatLevel, face: cb.Police.knowFace, job: J ? { safe: +J.safe.toFixed(1), done: J.safeDone, alarmed: J.alarmed, safeCash: J.safeCash } : null, scan: el && !el.hidden ? el.textContent : null, mkHud: mk && !mk.hidden ? mk.textContent : null, crim: cb.Crim.tier() }; });

  // debug: what the hold-up sees
  await ev(() => window.__cb.Mask.set(true, true)); await step(0.3);
  await aim(); await step(0.2);
  for (let i = 0; i < 8; i++) {
    await step(0.4, ['KeyK']);
    console.log('DBG', JSON.stringify(await ev(() => { const cb = window.__cb, P = cb.Player, R = cb.StoreRob, I = cb.Interiors, c = window.__clerk, rec = I.inside && I.built.get(I.inside.id);
      const fx = -Math.sin(cb.CameraRig.yaw), fz = -Math.cos(cb.CameraRig.yaw), dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz);
      return { raised: P.raised, aiming: P.aiming, armed: cb.Arsenal.armed, cur: cb.Arsenal.cur, robT: +R.robT.toFixed(2), job: !!R.job, inside: I.inside ? I.inside.name + ':' + I.inside.kind : null, inRec: rec ? rec.peds.includes(c) : null, tgt: rec ? (R.target(rec) === c) : null, d: +d.toFixed(2), cone: +((dx * fx + dz * fz) / d).toFixed(3), cst: c.state, cdead: c.dead, crem: c.removed, cash: cb.Save.d.cash, robbed: I.inside && I.inside.robbedAt, toasts: [...document.querySelectorAll('#toasts > *')].map(e => e.textContent).slice(-3) }; })));
  }
}
