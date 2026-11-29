// ---------- V175: the floatplane ----------
// node test/play.mjs seaplaneview
export async function seaplaneview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const info = () => ev(() => { const cb = window.__cb, v = cb.Player.vehicle; if (!v) return null; return { x: Math.round(v.x), z: Math.round(v.z), y: +v.y.toFixed(2), alt: +(v.y - v.floorY).toFixed(1), sp: +v.airSpeed.toFixed(1), thr: +v.thr.toFixed(2), ground: !!v.onGround, water: !!v.onWater, fp: +v.fp.toFixed(2), dead: !!v.dead, hp: v.health | 0 }; });
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 10.2; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = Math.max(cb.Save.d.cash, 5000); const D = cb.SEAPLANE.desk; cb.Player.place(D.x - 0.5, D.z - 1.2, 0, -0.32); });
  await step(1.5);
  const a = await ev(() => { const cb = window.__cb, S = cb.Seaplane, v = S.v, D = cb.SEAPLANE.desk; cb.Player.place(D.x, D.z, Math.PI / 2, -0.32); return { v: !!v && v.t.key, y: v && +v.y.toFixed(2), wy: cb.WATER_Y, water: v && v.onWater, staff: !!(S.staff && !S.staff.removed), pr: S.prompt(k => k), rotors: v && v.rotors.length, L: v && v.t.L }; });
  ok('at the end of the long pier: the Bayhopper floats at her mooring, someone at the self-fly desk, E hires her for $350', a.v === 'seaplane' && Math.abs(a.y - (a.wy - 0.22)) < 0.1 && a.water && a.staff && /Fly the Bayhopper/.test(a.pr || '') && a.rotors === 1, a);
  await ev(() => { const cb = window.__cb, v = cb.Seaplane.v; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x - 14, 3.5, v.z + 13); C.lookAt(v.x, 1, v.z); }; });
  await step(0.5); await shot('moored');
  // hire her: in the cockpit, the money gone, two guests for Palm Key
  const b = await ev(() => { const cb = window.__cb, c0 = cb.Save.d.cash, r = cb.Seaplane.interact(); cb.CameraRig.update = cb.CameraRig._u; const v = cb.Player.vehicle; cb.CameraRig.yaw = v.h + Math.PI; cb.CameraRig.pitch = 0.12; return { r, inIt: v === cb.Seaplane.v, paid: c0 - cb.Save.d.cash, charter: cb.Seaplane.charter && cb.Seaplane.charter.leg, mk: cb.Markers.list.has('seaplane-dest') }; });
  ok('E at the desk: in the cockpit, $350, and a charter: two guests for Palm Key, the jetty marked', b.r && b.inIt && b.paid === 350 && b.charter === 0 && b.mk, b);
  // throttle up and run across the water: spray off the floats, and past rotation speed, look up and she flies
  await step(2.5, ['KeyW']);
  let c = await info(); console.log('throttle', JSON.stringify(c));
  let maxWaterSp = 0, up = null, prop0 = await ev(() => window.__cb.Player.vehicle.rotors[0].spin.rotation.y);
  for (let k = 0; k < 24; k++) {
    await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; cb.CameraRig.lookT = 0; cb.CameraRig.yaw = v.h + Math.PI; cb.CameraRig.pitch = -0.22; });
    await step(1);
    c = await info(); if (c.ground && c.water) maxWaterSp = Math.max(maxWaterSp, c.sp);
    if (k === 6) await shot('taxi-spray');
    if (!c.ground && c.alt > 15) { up = c; break; }
  }
  const prop1 = await ev(() => window.__cb.Player.vehicle.rotors[0].spin.rotation.y);
  ok('on the water she gathers speed (the prop turning); past 60 mph, look up and she lifts off and climbs', maxWaterSp > 24 && up && !up.dead && prop1 !== prop0, { maxWaterSp, up });
  await step(3); await shot('climb');
  c = await info(); console.log('climb', JSON.stringify(c));
  // out to Palm Key (put her a little way off it at 120 m): no "leaving the area" out here, and she flies level
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, D = cb.Seaplane.dest(0); v.x = D.x + 40; v.z = D.z - 700; v.y = cb.WATER_Y + 120; v.h = v.hD = Math.atan2(D.x - v.x, D.z - v.z); v.fp = 0; v.airSpeed = 46; v.onGround = false; v.floorT = 0; window.__toasts = []; cb.CameraRig.lookT = 0; cb.CameraRig.yaw = v.h + Math.PI; cb.CameraRig.pitch = 0.1; });
  for (let k = 0; k < 4; k++) { await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; cb.CameraRig.lookT = 0; cb.CameraRig.yaw = v.h + Math.PI; cb.CameraRig.pitch = 0.16; }); await step(1); }
  await shot('palmkey');
  const d = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { toasts: window.__toasts.slice(), sp: +v.airSpeed.toFixed(1), alt: +(v.y - v.floorY).toFixed(0), dead: v.dead, h: +v.h.toFixed(2), hD: +v.hD.toFixed(2) }; });
  ok('over the open sea toward Palm Key: she keeps flying where you look, no "leaving the area"', !d.dead && d.alt > 60 && d.sp > 30 && !d.toasts.some(t => /Leaving/.test(t)), d);
  // a gentle landing on the water off the jetty: she settles, floats, a splash; no fuss from the guests
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, D = cb.Seaplane.dest(0); v.x = D.x; v.z = D.z - 260; v.h = v.hD = 0; v.y = cb.WATER_Y - 0.22 + 4; v.fp = -0.03; v.airSpeed = 29; v.thr = 0.15; v.onGround = false; v.floorT = 0; window.__toasts = []; cb.CameraRig.lookT = 0; cb.CameraRig.yaw = v.h + Math.PI; cb.CameraRig.pitch = 0.02; });
  let landed = null;
  for (let k = 0; k < 24; k++) { await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; cb.CameraRig.lookT = 0; cb.CameraRig.yaw = v.h + Math.PI; cb.CameraRig.pitch = 0.085; }); await step(0.5); c = await info(); if (c.ground) { landed = c; break; } }
  await step(0.3); await shot('landed');
  const e = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { vs: +(v.touchVS || 0).toFixed(2), water: v.touchWater, rough: cb.Seaplane.charter && cb.Seaplane.charter.rough, toasts: window.__toasts.slice(), landings: cb.Seaplane.S().landings }; });
  ok('a slow, level approach: she touches down on the water and floats, not a scratch, the guests happy', landed && landed.water && !landed.dead && e.water && e.vs < 3 && !e.rough && e.landings >= 1 && e.toasts.some(t => /landing/i.test(t)), { landed, e });
  // taxi up to the jetty: the guests off, $450
  const c0 = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, D = cb.Seaplane.dest(0); v.x = D.x; v.z = D.z - 6; v.vx = v.vz = 0; v.airSpeed = 1.2; v.thr = 0; return cb.Save.d.cash; });
  await step(1.5);
  const f = await ev(() => { const cb = window.__cb; return { cash: cb.Save.d.cash, charters: cb.Seaplane.S().charters, charter: !!cb.Seaplane.charter }; });
  ok('slow alongside Palm Key\'s jetty: the charter\'s flown, +$450', f.cash - c0 === 450 && f.charters === 1 && !f.charter, { c0, f });
  await wait(3200); await step(0.3);
  const g = await ev(() => { const cb = window.__cb, C = cb.Seaplane.charter; return { leg: C && C.leg, mk: cb.Markers.list.has('seaplane-dest') }; });
  ok('a couple of seconds later: two more for the trip back to the marina', g.leg === 1 && g.mk, g);
  // a hard one, in another plane: too steep and fast into the water and she's a wreck
  const h = await ev(() => { const cb = window.__cb, P = cb.Player.vehicle, v = cb.Vehicles.spawn('seaplane', P.x + 120, P.z + 60, 0, {}); v.y = cb.WATER_Y + 10; v.fp = -0.7; v.airSpeed = 42; v.onGround = false; v.floorT = 0; v.spool = 1; v.thr = 0.5; v.driver = 'npc'; window.__crash = v; return true; });
  await step(3);
  const h2 = await ev(() => { const v = window.__crash; return { dead: v.dead, y: +v.y.toFixed(1) }; });
  ok('nose-down into the water at speed: she breaks up', h && h2.dead, h2);
  // the floats on land: they scrape and stop (no wheels)
  const l = await ev(() => { const cb = window.__cb, v = cb.Vehicles.spawn('seaplane', 520, 600, 0, { parked: true }); v.spool = 1; v.thr = 1; v.driver = 'npc'; v.onGround = true; window.__land = v; return true; });
  await step(4);
  const l2 = await ev(() => { const v = window.__land; return { sp: +v.airSpeed.toFixed(1), water: !!v.onWater }; });
  ok('on dry land the floats just scrape: full throttle and she barely moves', l && l2.sp < 3 && !l2.water, l2);
  // back at the marina: off onto the pier, hand her back at the desk, no fee
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, M = cb.SEAPLANE.moor; v.x = M.x; v.z = M.z; v.h = v.hD = 0; v.vx = v.vz = 0; v.airSpeed = 0; v.thr = 0; v.floorT = 0; v.y = cb.WATER_Y - 0.22; v.onGround = true; });
  await step(0.6);
  const m = await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(); const P = cb.Player; return { out: !P.vehicle, x: +P.x.toFixed(1), z: +P.z.toFixed(1), y: +P.y.toFixed(2), swim: !!P.swimming }; });
  await step(1);
  const m2 = await ev(() => { const cb = window.__cb, D = cb.SEAPLANE.desk, c0 = cb.Save.d.cash; cb.Player.place(D.x, D.z, Math.PI / 2, -0.32); const pr = cb.Seaplane.prompt(k => k); cb.Seaplane.interact(); const v = cb.Seaplane.v; return { pr, fee: c0 - cb.Save.d.cash, rent: !!cb.Seaplane.rent, charter: !!cb.Seaplane.charter, locked: v && v.locked, at: v && Math.round(Math.hypot(v.x - cb.SEAPLANE.moor.x, v.z - cb.SEAPLANE.moor.z)) }; });
  ok('alongside the pier, F steps off onto it; at the desk E hands her back, no fee, the charter off', m.out && !m.swim && m.y > -0.6 && /Hand the Bayhopper back/.test(m2.pr || '') && m2.fee === 0 && !m2.rent && !m2.charter && m2.locked && m2.at < 2, { m, m2 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
