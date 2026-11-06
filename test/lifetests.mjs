// ---------- V20-V22: the working city, people with lives, the casino ----------
const mkCheck = () => {
  const results = [];
  const check = (name, ok, info) => { results.push([name, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
  const done = tag => { const f = results.filter(r => !r[1]).length; console.log(`SUMMARY ${results.length - f}/${results.length} passed${f ? ' (' + tag + ')' : ''}`); };
  return { check, done };
};
// point the camera at a spot (camera forward is (-sin yaw, -cos yaw))
const lookAt = (ev, x, z, pitch = 0.22, mode = 1) => ev(([x, z, pitch, mode]) => { const cb = window.__cb, P = cb.Player; cb.CameraRig.yaw = Math.atan2(-(x - P.x), -(z - P.z)); cb.CameraRig.pitch = pitch; cb.CameraRig.mode = mode; }, [x, z, pitch, mode]);
const reset = ev => ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; });

export async function workcity({ ev, shot, step, tp }) {
  const { check, done } = mkCheck();
  await reset(ev);
  // ---- the office towers: lobby doors under the canopies, people going in at nine ----
  await ev(() => { window.__cb.Time.hour = 8.2; });
  const D = await ev(() => {
    const O = window.__cb.Offices; if (!O.inited) O.init();
    const d = O.doors.slice().sort((a, b) => Math.hypot(a.x - 649, a.z - 430) - Math.hypot(b.x - 649, b.z - 430))[0];
    return { n: O.doors.length, d: d ? { x: d.x, z: d.z, nx: d.nx, nz: d.nz } : null };
  });
  check('the glass towers have lobby doors on their streets', D.n >= 6 && !!D.d, D);
  if (D.d) {
    await tp(D.d.x + D.d.nx * 7 + D.d.nz * 3, D.d.z + D.d.nz * 7 - D.d.nx * 3, 0);
    const s0 = await ev(() => Object.assign({}, window.__cb.Offices.stats));
    for (let i = 0; i < 80; i++) await step(0.5);
    const s1 = await ev(() => Object.assign({}, window.__cb.Offices.stats));
    const heading = await ev(() => window.__cb.Peds.list.filter(p => !p.removed && (p.office || (p.state === 'goto' && p.target && (p.target.ghost || (p.target.next && p.target.next.ghost))))).length);
    check('in the morning, people head in to work at the lobby doors', s1.in - s0.in >= 2 && heading >= 1, { in: s1.in - s0.in, heading });
    await lookAt(ev, D.d.x, D.d.z, 0.16);
    await step(0.2);
    await shot('office-morning-door');
    await ev(() => { window.__cb.Time.hour = 17.2; });
    const e0 = await ev(() => window.__cb.Offices.stats.out);
    for (let i = 0; i < 24; i++) await step(0.5);
    const e1 = await ev(() => window.__cb.Offices.stats.out);
    check('after five they pour out', e1 - e0 >= 4, e1 - e0);
    await lookAt(ev, D.d.x, D.d.z, 0.16);
    await step(0.2);
    await shot('office-evening-door');
  }
  // ---- officers on the beat downtown ----
  await ev(() => { const cb = window.__cb; cb.Time.hour = 13; cb.Police.reset(); });
  await tp(649, 430, 0);
  await ev(() => { window.__cb.BeatCops.t = 0; });
  for (let i = 0; i < 8; i++) await step(0.5);
  const cops = await ev(() => window.__cb.BeatCops.list.filter(p => !p.removed).map(p => ({ st: p.state, off: p.offDuty, partner: !!p.partner })));
  check('a pair of officers walks the beat downtown', cops.length >= 2 && cops.filter(c => c.st === 'walk' && c.off).length >= 2, cops);
  const cp = await ev(() => { const p = window.__cb.BeatCops.list.find(p => !p.removed && p.state === 'walk'); return p ? { x: p.x, z: p.z, h: p.h } : null; });
  if (cp) {
    await tp(cp.x + Math.sin(cp.h) * 6, cp.z + Math.cos(cp.h) * 6, cp.h + Math.PI);
    await lookAt(ev, cp.x, cp.z, 0.12, 0);
    await step(0.4);
    await shot('beat-cops');
    // gunfire in front of them
    await ev(() => { const cb = window.__cb; cb.Police.crime('shots', cb.Player.x, cb.Player.z); });
    for (let i = 0; i < 6; i++) await step(0.5);
    const r = await ev(() => ({ heat: window.__cb.Police.heatLevel, st: window.__cb.BeatCops.list.filter(p => !p.removed).map(p => p.state) }));
    check('they see what you do, and come after you', r.heat >= 1 && r.st.includes('cop'), r);
    await ev(() => window.__cb.Police.reset());
    for (let i = 0; i < 4; i++) await step(0.5);
  }
  // ---- a garbage truck on its round ----
  await ev(() => { const cb = window.__cb; cb.Time.hour = 8; cb.Garbage.t = 0; cb.Deliveries.t = 999; });
  await tp(649, 430, 0);
  let g = null;
  for (let i = 0; i < 260 && !(g && g.crew); i++) {
    await step(0.5);
    g = await ev(() => { const T = window.__cb.Garbage.truck; return T ? { st: T.st, crew: !!T.crew, d: +Math.hypot(T.v.x - T.bin.x, T.v.z - T.bin.z).toFixed(1), sp: +T.v.speed.toFixed(1) } : null; });
    if (process.env.DBG && i % 10 === 0) console.log('G', i, JSON.stringify(await ev(() => { const T = window.__cb.Garbage.truck; if (!T) return { t: window.__cb.Garbage.t }; const v = T.v, ai = v.ai; return { st: T.st, t: +T.t.toFixed(0), x: +v.x.toFixed(0), z: +v.z.toFixed(0), sp: +v.speed.toFixed(1), stop: [+T.stop.x.toFixed(0), +T.stop.z.toFixed(0)], A: T.stop.A, B: T.stop.B, mode: ai && ai.mode, route: ai && ai.route.map(n => n.join(',')).join(' '), arr: ai && ai.arrived, hold: ai && ai.hold, off: ai && +ai.off.toFixed(1), mid: T.mid, slowT: T.slowT && +T.slowT.toFixed(1) }; })));
  }
  check('a garbage truck comes along and a crew member gets down to the bin', !!g && g.crew, g);
  if (g && g.crew) {
    const tr = await ev(() => { const T = window.__cb.Garbage.truck; return { x: T.v.x, z: T.v.z, h: T.v.h, bx: T.bin.x, bz: T.bin.z }; });
    await tp(tr.x + Math.sin(tr.h + 2.2) * 9, tr.z + Math.cos(tr.h + 2.2) * 9, 0);
    await lookAt(ev, (tr.x + tr.bx) / 2, (tr.z + tr.bz) / 2, 0.16);
    for (let i = 0; i < 3; i++) await step(0.5);
    await shot('garbage-truck');
    let ph = null, seen = new Set();
    for (let i = 0; i < 110 && ph !== 'gone'; i++) {
      await step(0.25);
      ph = await ev(() => { const T = window.__cb.Garbage.truck; return T && T.crew && T.crew.job ? T.crew.job.ph : T ? 'gone' : 'none'; });
      seen.add(ph);
      if (ph === 'tip' && !seen.has('shot')) { seen.add('shot'); const b = await ev(() => { const T = window.__cb.Garbage.truck; const [x, z] = T.v.local(2.5, -T.v.t.L / 2 - 4.5); return { x, z, tx: T.crew.x, tz: T.crew.z }; }); await tp(b.x, b.z, 0); await lookAt(ev, b.tx, b.tz, 0.1, 0); await step(0.1); await shot('garbage-hopper'); }
    }
    check('the bag goes in the back and the crew member climbs back aboard', (seen.has('tip') || seen.has('board')) && ph === 'gone', [...seen]);
    for (let i = 0; i < 8; i++) await step(0.5);
    const on = await ev(() => { const T = window.__cb.Garbage.truck; return T ? { st: T.st, n: T.n, sp: +T.v.speed.toFixed(1), pax: !!T.v.paxLook } : null; });
    check('and the truck rolls on along the street', !!on && (on.st === 'cruise' || on.st === 'stop' || on.st === 'collect') && on.pax, on);
  }
  // ---- a delivery ----
  await ev(() => { const cb = window.__cb; cb.Time.hour = 11; cb.Deliveries.t = 0; });
  await tp(649, 430, 0);
  let dv = null;
  for (let i = 0; i < 260 && !(dv && dv.st === 'drop'); i++) { await step(0.5); dv = await ev(() => { const D2 = window.__cb.Deliveries.vans[0]; return D2 ? { st: D2.st, type: D2.v.type, hz: !!D2.v.hazard } : null; }); }
  check('a parcel van pulls up outside a shop with its hazards on', !!dv && dv.st === 'drop' && dv.hz, dv);
  if (dv && dv.st === 'drop') {
    const vp = await ev(() => { const D2 = window.__cb.Deliveries.vans[0]; return { x: D2.v.x, z: D2.v.z, h: D2.v.h, sx: D2.s.out.x, sz: D2.s.out.z }; });
    await tp(vp.x + Math.sin(vp.h + 2.4) * 8, vp.z + Math.cos(vp.h + 2.4) * 8, 0);
    await lookAt(ev, vp.x, vp.z, 0.14);
    for (let i = 0; i < 6; i++) await step(0.5);
    await shot('delivery-van');
    let st = null, inside = false;
    await ev(() => { window.__dv = window.__cb.Deliveries.vans[0]; window.__dv0 = { x: window.__dv.v.x, z: window.__dv.v.z }; });
    for (let i = 0; i < 90 && !(st && st.done); i++) {
      await step(0.5);
      st = await ev(() => { const D2 = window.__dv; return { done: !!D2.done, ph: D2.driver && D2.driver.job ? D2.driver.job.ph : null, inDoor: !!(D2.driver && D2.driver.job && D2.driver.job.inDoor), sp: +D2.v.speed.toFixed(1), hide: !!D2.v.hideDriver }; });
      if (st.inDoor) inside = true;
    }
    for (let i = 0; i < 16; i++) await step(0.5);
    st.after = await ev(() => ({ moved: +Math.hypot(window.__dv.v.x - window.__dv0.x, window.__dv.v.z - window.__dv0.z).toFixed(1), hz: !!window.__dv.v.hazard, mode: window.__dv.v.ai && window.__dv.v.ai.mode }));
    check('the driver takes the parcel in, comes back and drives off', inside && st && st.done && st.after.moved > 4 && !st.after.hz, { inside, st });
  }
  // ---- a building site ----
  await ev(() => { const cb = window.__cb; cb.Time.hour = 10; cb.Garbage.t = 999; cb.Deliveries.t = 999; });
  const site = await ev(() => { const C = window.__cb.Construction; if (!C.sites) C.layout(); const s = C.sites[0]; return s ? { n: C.sites.length, x: (s.l.x0 + s.l.x1) / 2, z: (s.l.z0 + s.l.z1) / 2, front: s.front, fz: s.front > 0 ? s.l.z1 : s.l.z0 } : { n: C.sites.length }; });
  check('there are building sites on some empty lots', site.n >= 2, site.n);
  if (site.x !== undefined) {
    // from round the corner: the crew turn up while you're not looking
    await tp(site.x + 70, site.fz + site.front * 12, Math.PI / 2);
    for (let i = 0; i < 6; i++) await step(0.5);
    const on = await ev(() => { const s = window.__cb.Construction.sites[0]; return { on: s.on, crew: s.crew.length, hammer: !!s.hammer, barrow: !!s.barrow }; });
    check('in working hours a crew is at work on the lot', on.on && on.crew === 4 && on.hammer && on.barrow, on);
    await tp(site.x + 4, site.fz + site.front * 7, 0);
    await lookAt(ev, site.x, site.fz - site.front * 9, 0.22);
    for (let i = 0; i < 6; i++) await step(0.5);
    const w = await ev(() => { const s = window.__cb.Construction.sites[0]; const j = s.crew.find(p => p.job.kind === 'jack'), b = s.crew.find(p => p.job.kind === 'barrow'); return { jackW: j ? +j.anim.jackW.toFixed(2) : 0, pushW: b ? +b.anim.pushW.toFixed(2) : 0 }; });
    check('the jackhammer going and the wheelbarrow pushed', w.jackW > 0.8 && w.pushW > 0.8, w);
    await shot('building-site');
    // a shot fired: they run
    await ev(() => { const cb = window.__cb; cb.Brain.hear('gunshot', cb.Player.x, cb.Player.z); });
    await step(0.5);
    const ran = await ev(() => { const s = window.__cb.Construction.sites[0]; return { scattered: !!s.scattered, crew: s.crew.length }; });
    check('gunfire sends the crew running', ran.scattered && ran.crew === 0, ran);
  }
  done('workcity');
}

// the work vehicles parked side by side, to look at
export async function workvans({ ev, shot, step, tp }) {
  await reset(ev);
  await ev(() => { window.__cb.Time.hour = 11; });
  await tp(649, 430, 0);
  await step(0.5);
  const at = await ev(() => {
    const cb = window.__cb, P = cb.Player, out = [];
    let k = 0;
    for (const t of ['garbage', 'parcel', 'courier']) {
      const v = cb.Vehicles.spawn(t, P.x + 6 + k * 4.2, P.z - 12, 0.35);
      v.driver = null; v.ai = null; v.hazard = t !== 'garbage';
      out.push({ x: v.x, z: v.z }); k++;
    }
    return out;
  });
  await step(0.5);
  await tp(at[1].x - 9, at[1].z + 9, 0);
  await lookAt(ev, at[1].x, at[1].z, 0.12, 0);
  await step(0.3);
  await shot('vans-front');
  await tp(at[1].x + 3, at[1].z - 13, 0);
  await lookAt(ev, at[1].x, at[1].z, 0.12, 0);
  await step(0.3);
  await shot('vans-back');
  // the garbage truck from behind, three-quarters
  const g = await ev(() => { const v = window.__cb.Vehicles.list.find(v => v.type === 'garbage' || (v.t && v.t.name === 'Garbage Truck')); if (!v) return null; const [x, z] = v.local(-4.5, -v.t.L / 2 - 6); return { x, z, vx: v.x, vz: v.z }; });
  if (g) { await tp(g.x, g.z, 0); await lookAt(ev, g.vx, g.vz, 0.1, 0); await step(0.3); await shot('garbage-rear'); }
}

// (debugging: where the work vehicles go, and the office walkers)
export async function workdbg({ ev, step, tp }) {
  await reset(ev);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 8; cb.Garbage.t = 0; cb.Deliveries.t = 999; cb.Offices.t = 999; });
  await tp(649, 430, 0);
  for (let i = 0; i < (process.env.GDBG ? 60 : 0); i++) {
    await step(0.5);
    const g = await ev(() => {
      const T = window.__cb.Garbage.truck; if (!T) return null;
      const v = T.v, ai = v.ai;
      return { st: T.st, x: +v.x.toFixed(0), z: +v.z.toFixed(0), sp: +v.speed.toFixed(1), stop: [+T.stop.x.toFixed(0), +T.stop.z.toFixed(0)], A: T.stop.A, B: T.stop.B, mode: ai && ai.mode, fixed: ai && ai.fixed, route: ai && ai.route.map(n => n.join(',')).join(' '), arrived: ai && ai.arrived, hold: ai && ai.hold, seg: ai && ai.seg };
    });
    if (i % 4 === 0) console.log('G', JSON.stringify(g));
    if (g && g.st === 'collect') {
      for (let k = 0; k < 60; k++) {
        await step(0.25);
        const c = await ev(() => { const cb = window.__cb, T = cb.Garbage.truck; if (!T || !T.crew) return { st: T && T.st }; const p = T.crew, v = T.v, J = p.job; const [rx, rz] = v.local(0, -v.t.L / 2 - 1.0); const ds = cb.doorSpot ? cb.doorSpot(v, -1) : null;
          const near = []; if (J && J.ph === 'board') { const a = []; cb.Grid.query(p.x - 1.2, p.z - 1.2, p.x + 1.2, p.z + 1.2, a); for (const o of a) near.push(o.isBox ? { box: [+o.x0.toFixed(1), +o.x1.toFixed(1), +o.z0.toFixed(1), +o.z1.toFixed(1)], h: o.h, k: o.kind } : { c: [+o.x.toFixed(1), +o.z.toFixed(1), o.r], h: o.h, k: o.kind }); }
          return { ph: J && J.ph, pst: p.state, x: +p.x.toFixed(2), z: +p.z.toFixed(2), tx: +rx.toFixed(2), tz: +rz.toFixed(2), vx: +v.x.toFixed(1), vz: +v.z.toFixed(1), vh: +v.h.toFixed(2), ds: ds && ds.map(q => +q.toFixed(1)), wk: p._wk && +p._wk.toFixed(2), wkT: p._wkT && +p._wkT.toFixed(2), near }; });
        if (k % 2 === 0) console.log('C', k, JSON.stringify(c));
      }
      break;
    }
  }
  // one commuter, traced
  await ev(() => { const cb = window.__cb; cb.Time.hour = 8.2; cb.Garbage.t = 999; cb.Offices.t = 999; });
  const ok = await ev(() => { const cb = window.__cb, O = cb.Offices, P = cb.Player; const D = O.doors.slice().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; window.__D = D; window.__p = O.commuter(D, 8.2); return !!window.__p; });
  console.log('spawned', ok);
  for (let i = 0; i < 40; i++) {
    await step(0.5);
    await ev(() => { const cb = window.__cb; cb.Offices.t = 0; cb.Offices.update(0.01); cb.Offices.t = 999; });
    if (i % 2 === 0) console.log('C', JSON.stringify(await ev(() => { const p = window.__p, D = window.__D; return { st: p.state, rem: !!p.removed, off: !!p.office, s: +p.s.toFixed(1), Ds: +D.s.toFixed(1), dir: p.dir, d: +Math.hypot(p.x - D.rx, p.z - D.rz).toFixed(1), x: +p.x.toFixed(1), z: +p.z.toFixed(1), rx: +D.rx.toFixed(1), rz: +D.rz.toFixed(1), blk: p.block === D.bk, tg: p.target ? [+p.target.x.toFixed(1), +p.target.z.toFixed(1)] : null }; })));
  }
  // the office walkers
  await ev(() => { const cb = window.__cb; cb.Time.hour = 8.2; cb.Garbage.t = 999; cb.Offices.t = 0; });
  for (let i = 0; i < 30; i++) {
    await step(0.5);
    if (i % 6 === 5) console.log('O', JSON.stringify(await ev(() => {
      const cb = window.__cb;
      return { stats: cb.Offices.stats, civ: cb.CityLife.civCount(), target: cb.Peds.target(), room: cb.CityLife.room(),
        walkers: cb.Peds.list.filter(p => p.office).slice(0, 6).map(p => ({ st: p.state, d: +Math.hypot(p.x - p.office.rx, p.z - p.office.rz).toFixed(1), sameBlock: p.block === p.office.bk, s: +p.s.toFixed(1), ds: +p.office.s.toFixed(1), dir: p.dir, per: +p.office.bk.per.toFixed(0) })) };
    })));
  }
}

export async function lives({ ev, shot, step, tp }) {
  const { check, done } = mkCheck();
  await reset(ev);
  await ev(() => { window.__cb.Time.hour = 14; });
  // a camp
  const S = await ev(() => { const C = window.__cb.Camps; if (!C.sites) C.layout(); const s = C.sites[0]; return { n: C.sites.length, s: s ? { x: s.spots[0].x, z: s.spots[0].z, h: s.h } : null }; });
  check('there are homeless camps on the poorer streets', S.n >= 3, S.n);
  if (S.s) {
    // (the camp is there before you come round the corner)
    await tp(S.s.x + Math.sin(S.s.h) * 70, S.s.z + Math.cos(S.s.h) * 70, S.s.h);
    for (let i = 0; i < 4; i++) await step(0.5);
    await tp(S.s.x + Math.sin(S.s.h) * 7, S.s.z + Math.cos(S.s.h) * 7, S.s.h + Math.PI);
    for (let i = 0; i < 6; i++) await step(0.5);
    const c = await ev(() => { const s = window.__cb.Camps.sites[0]; return { on: s.on, people: s.people.length, poses: s.people.map(p => p.campPose) }; });
    check('tents, carts and people in them', c.on && c.people >= 1, c);
    await lookAt(ev, S.s.x, S.s.z, 0.25);
    await step(0.3);
    await shot('camp');
  }
  // a bodyguard
  await tp(649, 430, 0);
  await ev(() => { const B = window.__cb.Bodyguards; B.t = 0; });
  for (let i = 0; i < 6; i++) await step(0.5);
  const bg = await ev(() => { const G = window.__cb.Bodyguards.pairs[0]; return G ? { vx: G.vip.x, vz: G.vip.z, gd: Math.hypot(G.guard.x - G.vip.x, G.guard.z - G.vip.z) } : null; });
  check('someone well-off walks by with a bodyguard a step behind', !!bg && bg.gd < 3.5, bg);
  if (bg) {
    await tp(bg.vx + 1.2, bg.vz + 1.2, 0);
    for (let i = 0; i < 4; i++) await step(0.5);
    const between = await ev(() => { const cb = window.__cb, G = cb.Bodyguards.pairs[0], P = cb.Player; if (!G) return null; const dv = Math.hypot(P.x - G.vip.x, P.z - G.vip.z), dg = Math.hypot(P.x - G.guard.x, P.z - G.guard.z); return { dv: +dv.toFixed(1), dg: +dg.toFixed(1) }; });
    check('crowd them and the bodyguard steps in between', between && between.dg < between.dv + 0.3, between);
    await lookAt(ev, bg.vx, bg.vz, 0.15, 0);
    await shot('bodyguard');
  }
  // a busker
  await ev(() => { window.__cb.Time.hour = 15; });
  const bk = await ev(() => { const B = window.__cb.Buskers; if (!B.spots) B.update(0); const s = B.spots[0]; return s ? { x: s.x, z: s.z, h: s.h } : null; });
  if (bk) {
    await tp(bk.x + Math.sin(bk.h) * 60, bk.z + Math.cos(bk.h) * 60, bk.h);
    for (let i = 0; i < 6; i++) await step(0.5);
    await tp(bk.x + Math.sin(bk.h) * 4, bk.z + Math.cos(bk.h) * 4, bk.h + Math.PI);
    for (let i = 0; i < 6; i++) await step(0.5);
    const b = await ev(() => { const s = window.__cb.Buskers.spots[0]; return { playing: !!(s.p && s.p.state === 'busk'), guitar: !!s.guitar, bar: s.bar }; });
    check('a street musician playing guitar', b.playing && b.guitar, b);
    await lookAt(ev, bk.x, bk.z, 0.12, 0);
    await shot('busker');
  }
  // the police learn: three escapes on foot
  const pm = await ev(() => { const cb = window.__cb, M = cb.PoliceMemory; cb.Save.d.copsKnow = null; for (let i = 0; i < 3; i++) M.escaped(); return { habit: M.habit(), heli: M.heliLevel(3), k9: M.k9Chance(0.32) }; });
  check('after three escapes on foot, the police plan for it (dogs and the helicopter sooner)', pm.habit === 'foot' && pm.heli === 2 && pm.k9 > 0.32, pm);
  done('lives');
}

export async function casino({ ev, shot, step, tp }) {
  const { check, done } = mkCheck();
  await reset(ev);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 21; cb.Save.d.cash = 5000; cb.Save.d.chips = 0; cb.Save.d.casinoBar = 0; });
  const s = await ev(() => { const C = window.__cb.Casino; return C.s ? { x: C.s.out.x, z: C.s.out.z, nx: C.s.W.nx, nz: C.s.W.nz, inn: C.s.inn } : null; });
  check('the Gilded Tide is open', !!s, s);
  if (!s) { done('casino'); return; }
  // in street clothes: turned away
  await ev(() => { window.__cb.Homes.wear ? window.__cb.Homes.wear(0, true) : (window.__cb.Save.d.home.outfit = 0); });
  await tp(s.x + s.nx * 2, s.z + s.nz * 2, Math.atan2(-s.nx, -s.nz));
  for (let i = 0; i < 4; i++) await step(0.5);
  const turned = await ev(() => ({ blocked: !window.__cb.Casino.blockBox.dead }));
  check('in street clothes the door stays shut to you', turned.blocked, turned);
  await lookAt(ev, s.x, s.z, 0.1, 1);
  await shot('casino-door');
  // in the suit: in
  await ev(() => { window.__cb.Homes.wear ? window.__cb.Homes.wear(1, true) : (window.__cb.Save.d.home.outfit = 1); });
  await step(0.5);
  const open = await ev(() => window.__cb.Casino.blockBox.dead);
  check('in the suit, the doorman lets you in', open, open);
  await tp(s.inn.x - s.nx * 2, s.inn.z - s.nz * 2, Math.atan2(-s.nx, -s.nz));
  for (let i = 0; i < 8; i++) await step(0.5);
  const inside = await ev(() => { const cb = window.__cb; return { inside: cb.Casino.inside(), peds: cb.ResortLife.people.filter(p => !p.removed).map(p => p.staff || p.state) }; });
  check('inside: dealers, a cashier, security and people playing', inside.inside && inside.peds.includes('dealer') && inside.peds.includes('cashier') && inside.peds.includes('guard'), inside);
  await shot('casino-floor');
  // the games
  const g = await ev(async () => {
    const cb = window.__cb, C = cb.Casino, wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
    C.openGame('cashier'); const btn = t => [...document.querySelectorAll('#cBtns button')].find(b => b.textContent.startsWith(t));
    btn('Buy 500').click(); out.chips = cb.Save.d.chips; out.cash = cb.Save.d.cash;
    C.close(); C.openGame('slots'); btn('Bet 25').click(); btn('Spin').click(); await wait(2600); out.slot = document.getElementById('cMsg').textContent; out.afterSlots = cb.Save.d.chips;
    C.close(); C.openGame('blackjack'); btn('Bet 50').click(); btn('Deal').click(); await wait(100); const st = btn('Stand'); if (st) st.click(); await wait(100); out.bj = document.getElementById('cMsg').textContent;
    C.close(); C.openGame('roulette'); btn('Red').click(); btn('Bet 50').click(); btn('Spin').click(); await wait(3800); out.rl = document.getElementById('cMsg').textContent; out.end = cb.Save.d.chips;
    return out;
  });
  check('buying chips at the cage', g.chips === 500 && g.cash === 4500, g);
  check('slots, blackjack and roulette all play out', g.slot.length > 0 && g.bj.length > 0 && /red|black|green/.test(g.rl), g);
  await ev(() => { const C = window.__cb.Casino; C.openGame('roulette'); });
  await shot('casino-roulette');
  await ev(() => window.__cb.Casino.close());
  done('casino');
}

// (debugging: who is on the street near a spot, by kind)
export async function popdbg({ ev, step, tp }) {
  await reset(ev);
  await ev(() => { window.__cb.Time.hour = 12.6; });
  await tp(5 * 80 + 40, 6 * 80 - 7, 0);
  for (const t of [5, 10, 20]) {
    await step(t === 5 ? 5 : 5);
    console.log('POP', t, JSON.stringify(await ev(() => {
      const cb = window.__cb, P = cb.Player, out = {};
      for (const p of cb.Peds.list) {
        if (p.dead || p.removed || Math.hypot(p.x - P.x, p.z - P.z) > 70) continue;
        const k = (p.cop ? 'cop' : p.tag ? 'tag:' + p.tag : p.mind ? (p.mind.managed ? 'managed:' + p.mind.managed : 'free') : 'nomind') + '/' + p.state + (p.office ? '/office' : '') + (p.officeOut ? '/out' : '') + (p.onBreak ? '/break' : '') + (p.listen ? '/listen' : '') + (p.partner ? '/pair' : '') + (p.jogger ? '/jog' : '');
        out[k] = (out[k] || 0) + 1;
      }
      return { civ: cb.CityLife.civCount(), target: cb.Peds.target(), free: cb.Humans.free.length, out };
    })));
  }
}

// (a look at the cart pushers and the tourists)
export async function livesdbg({ ev, shot, step, tp }) {
  await reset(ev);
  await ev(() => { window.__cb.Time.hour = 14; });
  const S = await ev(() => { const C = window.__cb.Camps; if (!C.sites) C.layout(); const s = C.sites[1] || C.sites[0]; return { x: s.spots[0].x, z: s.spots[0].z, h: s.h }; });
  await tp(S.x + Math.sin(S.h) * 3, S.z + Math.cos(S.h) * 3, 0);
  await ev(() => { window.__cb.CartPushers.t = 0; window.__cb.CityLife.hidden = () => true; });
  for (let i = 0; i < 4; i++) await step(0.5);
  const c = await ev(() => { const L = window.__cb.CartPushers.list; const C2 = L[0]; return C2 ? { x: C2.p.x, z: C2.p.z, h: C2.p.h, n: L.length } : null; });
  console.log('CART', JSON.stringify(c));
  if (c) {
    await tp(c.x + Math.sin(c.h) * 6 + Math.cos(c.h) * 3.5, c.z + Math.cos(c.h) * 6 - Math.sin(c.h) * 3.5, 0);
    await lookAt(ev, c.x + Math.cos(c.h) * 3, c.z - Math.sin(c.h) * 3, 0.12, 1);
    for (let i = 0; i < 2; i++) await step(0.25);
    await shot('cart-pusher');
  }
  // tourists at the tower
  const T = await ev(() => { const s = window.__cb.Tourists.sights()[0]; return s; });
  await tp(T.x + 6, T.z + 8, 0);
  await ev(() => { window.__cb.Tourists.t = 0; });
  for (let i = 0; i < 4; i++) await step(0.5);
  const tr = await ev(() => window.__cb.Peds.list.filter(p => p.state === 'film' && p.filmAt).map(p => ({ x: +p.x.toFixed(1), z: +p.z.toFixed(1) })));
  console.log('TOURISTS', JSON.stringify(tr));
  if (tr.length) { await tp(tr[0].x - 4, tr[0].z + 6, 0); await lookAt(ev, tr[0].x + 3, tr[0].z, 0.12, 1); await step(0.3); await shot('tourists'); }
}

// the casino robbery: a gun on the cashier, the money, four stars; and security walking you out for a fight
export async function casinorob({ ev, shot, step, tp }) {
  const { check, done } = mkCheck();
  await reset(ev);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 22; cb.Save.d.cash = 1000; cb.Save.d.chips = 0; cb.Save.d.casinoBar = 0; cb.Homes.wear(1, true); });
  const s = await ev(() => { const cb = window.__cb, C = cb.Casino, sp = cb.Resort.cageSpots[0]; return { x: sp.x, z: sp.z + 0.6, cx: sp.x, cz: cb.RES.cage.z1 - 0.75, out: C.s.out, inn: C.s.inn, nx: C.s.W.nx, nz: C.s.W.nz }; });
  await tp(s.inn.x - s.nx * 2, s.inn.z - s.nz * 2, Math.atan2(-s.nx, -s.nz));
  for (let i = 0; i < 6; i++) await step(0.5);
  await tp(s.x, s.z, Math.atan2(s.cx - s.x, s.cz - s.z));
  await ev(() => { const cb = window.__cb; cb.Arsenal.give('pistol', 60); cb.Arsenal.select('pistol'); });
  for (let i = 0; i < 3; i++) await step(0.5);
  const cash0 = await ev(() => window.__cb.Save.d.cash);
  for (let i = 0; i < 6; i++) await step(0.5, ['KeyK']);
  const r1 = await ev(() => { const cb = window.__cb, C = cb.Casino; return { job: !!C.job, inside: C.inside(), guards: cb.ResortLife.people.filter(p => p.staff === 'guard').map(p => p.state), heat: cb.Police.heatLevel }; });
  check('a gun out at the cage: it is a robbery, and security draws', r1.job && r1.guards.includes('gunfight'), r1);
  await shot('casino-robbery');
  for (let i = 0; i < 8; i++) await step(0.5, ['KeyK']);
  const r2 = await ev(() => ({ cash: window.__cb.Save.d.cash, heat: window.__cb.Police.heatLevel, bar: window.__cb.Save.d.casinoBar > 0 }));
  check('the cashier hands over a bag of money, and the police come in force', r2.cash - cash0 >= 8000 && r2.heat >= 4 && r2.bar, { got: r2.cash - cash0, heat: r2.heat, barred: r2.bar });
  done('casinorob');
}
