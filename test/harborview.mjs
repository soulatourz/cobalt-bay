// ---------- V218: the harbor patrol ----------
// node test/play.mjs harborview
export async function harborview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Time.hour = 14; cb.Weather.force('clear');
    window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.Save.d.settings.tips = false;
    window.__busted = 0; window.__b0 = cb.Game.busted; cb.Game.busted = () => { window.__busted++; cb.Police.reset(); };
    // a speedboat out in the deep water south of Palm Key, and you at the wheel
    const H = cb.Harbor; let x = 560, z = 3560;
    for (let k = 0; k < 40 && !(H.deep(x, z, 4) && H.deep(x + 40, z, 3) && H.deep(x - 40, z, 3) && H.deep(x, z + 40, 3) && H.deep(x, z - 40, 3)); k++) { x = 560 + (Math.random() - 0.5) * 300; z = 3560 + (Math.random() - 0.5) * 300; }
    const v = cb.Vehicles.spawn('speedboat', x, z, 0, {}); v.y = cb.WATER_Y ?? -0.8;
    cb.Player.place(x + 2, z, 0); cb.Game.enterVehicle(v); window.__boat = v; window.__at = [x, z];
  });
  await step(1);
  // wanted on the water: a patrol boat comes out
  const a = await ev(() => { const cb = window.__cb, H = cb.Harbor; H.boats = []; H.spawnT = 0; cb.Police.setHeat(2); return { afloat: H.afloat(), car: cb.Player.vehicle && cb.Player.vehicle.type }; });
  await step(1);
  const a2 = await ev(() => { const cb = window.__cb, H = cb.Harbor, v = window.__boat, B = H.boats; return { a: window.__a, n: B.length, type: B[0] && B[0].type, siren: B[0] && B[0].siren, cop: !!(B[0] && B[0].drvLook && B[0].drvLook.cop), d: B[0] && Math.round(Math.hypot(B[0].x - v.x, B[0].z - v.z)), deep: B[0] && H.deep(B[0].x, B[0].z, 2), toast: window.__toasts.slice(-1)[0] }; });
  ok('wanted on the water (two stars): the harbor patrol comes out for you, one boat, lights going, from out of sight', a.afloat && a.car === 'speedboat' && a2.n === 1 && a2.type === 'pboat' && a2.siren && a2.d > 150 && a2.d < 300 && a2.deep && /harbor patrol/.test(a2.toast || ''), { a, a2 });
  // it comes for you round the water, never over land
  const path = [];
  for (let k = 0; k < 30; k++) {
    await step(1);
    const s = await ev(() => { const cb = window.__cb, H = cb.Harbor, b = H.boats[0], v = window.__boat; if (!b) return null; cb.Police.setHeat(2); return [Math.round(Math.hypot(b.x - v.x, b.z - v.z)), H.deep(b.x, b.z, 0.6), +b.speed.toFixed(1)]; });
    if (s) path.push(s);
    if (s && s[0] < 22) break;
  }
  ok('the patrol boat closes on you across the water, never running aground', path.length > 3 && path[path.length - 1][0] < 30 && path.every(p => p[1]) && Math.max(...path.map(p => p[2])) > 8, path.filter((p, i) => i % 3 === 0 || i === path.length - 1));
  await shot('harbor-alongside');
  // seen from the boat: the chase stays on with nobody on land
  const c = await ev(() => { const cb = window.__cb, Po = cb.Police; return { saw: Po.saw, seen: Po.seen, eyes: Po.eyes.filter(e => e.kind === 'boat').map(e => e.sees), units: Po.units().length }; });
  ok('the boat\'s crew can see you across the water: it keeps the chase on', c.saw && c.seen && c.eyes.some(Boolean), c);
  // dawdle alongside and they board you
  const d0 = await ev(() => window.__busted);
  for (let k = 0; k < 12; k++) { await step(0.5); if (await ev(() => window.__busted > 0)) break; }
  const d = await ev(() => ({ busted: window.__busted, toast: window.__toasts.filter(t => /Boarded/.test(t)).slice(-1)[0] }));
  ok('let them come alongside while you sit still and they board you (cuffed)', d0 === 0 && d.busted === 1 && /Boarded by the harbor patrol/.test(d.toast || ''), d);
  // three stars: two boats, an officer in the stern with a gun; flat out, they can't board
  await ev(() => { const cb = window.__cb, H = cb.Harbor; for (const b of H.boats) b.remove(); H.boats = []; H.spawnT = 0; cb.Police.setHeat(3); });
  await step(6.5);
  const e = await ev(() => { const cb = window.__cb, H = cb.Harbor; cb.Police.setHeat(3); return { n: H.boats.length, guns: H.boats.map(b => b.gunner && b.gunner.gun), pax: H.boats.every(b => !!b.paxLook) }; });
  ok('three stars: two boats, each with an officer in the stern with a gun', e.n === 2 && e.guns.every(g => g === 'smg' || g === 'rifle') && e.pax, e);
  await ev(() => { const cb = window.__cb, H = cb.Harbor, v = window.__boat; const b = H.boats[0]; b.x = v.x + 10; b.z = v.z - 4; b.vx = b.vz = 0; b.h = v.h; for (const o of H.boats.slice(1)) { o.x = v.x - 120; o.z = v.z; } window.__bb = window.__busted; cb.Player.health = 100; });
  for (let k = 0; k < 8; k++) { await step(0.5, ['KeyW']); await ev(() => { window.__cb.Player.health = 100; window.__cb.Police.setHeat(3); }); }
  const f = await ev(() => { const v = window.__boat; return { busted: window.__busted - window.__bb, speed: +v.speed.toFixed(1) }; });
  ok('flat out, they can\'t board you', f.busted === 0 && f.speed > 6, f);
  // the heat's off: they head back out to sea, and are gone
  await ev(() => { const cb = window.__cb; cb.Police.reset(); });
  await step(1);
  const g1 = await ev(() => { const H = window.__cb.Harbor; return H.boats.map(b => [b.harborLeave, b.siren, !!b.gunner]); });
  for (let k = 0; k < 45; k++) { await step(1); if (await ev(() => window.__cb.Harbor.boats.length === 0)) break; }
  const g2 = await ev(() => window.__cb.Harbor.boats.length);
  ok('lose the heat and they switch off and head back out to sea, then they\'re gone', g1.length === 2 && g1.every(x => x[0] && !x[1] && !x[2]) && g2 === 0, { g1, g2 });
  // swimming for it: hauled out of the water
  await ev(() => { const cb = window.__cb, v = window.__boat; cb.Game.exitVehicle(true); const P = cb.Player; P.place(v.x + 8, v.z + 8, 0); });
  await step(1.5);
  const h0 = await ev(() => { const cb = window.__cb, H = cb.Harbor; H.spawnT = 0; cb.Police.setHeat(1); window.__bb = window.__busted; return { st: cb.Player.state, afloat: H.afloat() }; });
  await step(1);
  await ev(() => { const cb = window.__cb, H = cb.Harbor, P = cb.Player, b = H.boats[0]; if (b) { b.x = P.x + 5; b.z = P.z; b.vx = b.vz = 0; } });
  for (let k = 0; k < 10; k++) { await step(0.5); await ev(() => { window.__cb.Police.setHeat(1); }); if (await ev(() => window.__busted > window.__bb)) break; }
  const h = await ev(() => ({ n: window.__busted - window.__bb, toast: window.__toasts.filter(t => /Hauled/.test(t)).slice(-1)[0] }));
  ok('swim for it and they haul you out of the water', h0.st === 'swim' && h0.afloat && h.n === 1 && /Hauled out/.test(h.toast || ''), { h0, h });
  // ashore: none come out
  const i = await ev(() => { const cb = window.__cb, H = cb.Harbor; for (const b of H.boats) b.remove(); H.boats = []; cb.Police.reset(); cb.Player.place(1040, 300, 0); H.spawnT = 0; cb.Police.setHeat(2); return { afloat: H.afloat() }; });
  await step(2);
  const i2 = await ev(() => { const cb = window.__cb; const n = cb.Harbor.boats.length; cb.Police.reset(); cb.Game.busted = window.__b0; return n; });
  ok('wanted on dry land: no boats come out', !i.afloat && i2 === 0, { i, i2 });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
