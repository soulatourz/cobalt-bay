// ---------- V123: what the police know (the suspect profile), outlined bars, the search area, the sixth bar ----------
// node test/play.mjs wanted2
export async function wanted2({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Peds.clear(); cb.Time.hour = 14; cb.Time.speed = 0; cb.Weather.force('clear'); });
  const P0 = [3 * 80 + 40, 4 * 80 + 9.2];
  await ev(([x, z]) => { window.__cb.Player.place(x, z, Math.PI / 2); }, P0);
  await step(0.5);
  const st = () => ev(() => { const cb = window.__cb, Po = cb.Police, F = Po.prof, el = document.getElementById('suspect'), h = document.getElementById('heat');
    return { lvl: Po.heatLevel, face: Po.knowFace, outfit: F.outfitDesc, car: F.carDesc, gun: F.gun, fit: +Po.match().toFixed(2), seen: Po.seen, card: el && !el.hidden ? el.textContent : null, unid: h.classList.contains('unid'), bars: h.querySelectorAll('i.on').length }; });

  // 1. seen doing it, face bare: identified, and they know the clothes
  await ev(() => window.__cb.Police.addHeat(2, 2));
  await step(0.3);
  let s = await st();
  ok('seen bare-faced: identified, the clothes noted, the card says so, solid bars', s.face && s.outfit.length > 5 && /IDENTIFIED/.test(s.card || '') && !s.unid && s.bars === 2, s);
  // a different outfit: with a known face they'd only know you close up
  await ev(() => { const cb = window.__cb, P = cb.Player; P._lk = P.look; P.look = Object.assign({}, P.look, { shirt: '#2a62c9', pants: '#c9c0a8', jacket: false, hoodie: false }); });
  s = await st();
  ok('known face, other clothes: they need to be close (fit under half)', s.fit > 0 && s.fit < 0.5, s);
  await ev(() => { const cb = window.__cb; cb.Player.look = cb.Player._lk; cb.Police.reset(); });

  // 2. masked: an unidentified (masked) suspect, outlined bars
  await ev(() => { const cb = window.__cb; cb.Save.d.items = cb.Save.d.items || {}; cb.Save.d.items.mask = true; cb.Player.look = Object.assign({}, cb.Player.look, { mask: '#16171a' }); cb.Police.addHeat(2, 2, null, true); });
  await step(0.3);
  s = await st();
  ok('masked: not identified, outlined bars, a masked suspect', !s.face && s.unid && /MASKED SUSPECT/.test(s.card || ''), s);
  await ev(() => { const cb = window.__cb; cb.Player.look = Object.assign({}, cb.Player.look, { mask: null }); cb.Police.reset(); });

  // 3. a witness's description: the clothes, not the face (the caller saw a masked robber); change clothes and
  // you no longer fit
  await ev(([x, z]) => { window.__cb.Police.report('mugging', x, z, 1, 1, true); }, P0);
  await step(0.3);
  s = await st();
  ok('reported (masked): the clothes described, the face not; you fit in those clothes', !s.face && s.outfit && s.fit >= 0.79 && s.lvl === 1, s);
  await ev(() => { const cb = window.__cb; cb.Player.look = Object.assign({}, cb.Player.look, { shirt: '#1f8a4c', pants: '#2b2b2b' }); });
  await step(0.2);
  s = await st();
  ok('changed clothes: you no longer fit what they are looking for', s.fit === 0 && /no longer|don't fit/i.test(s.card || ''), s);
  // the trail goes cold faster now: the evade bar runs at twice the time
  const ev0 = await ev(() => { const Po = window.__cb.Police; return [Po.evadeT, Po.unseenT]; });
  await step(2);
  const ev1 = await ev(() => { const Po = window.__cb.Police; return [Po.evadeT, Po.unseenT]; });
  ok('not fitting the description: the trail goes cold faster than the clock', (ev1[0] - ev0[0]) > (ev1[1] - ev0[1]) * 1.3, { ev0, ev1 });
  await ev(() => window.__cb.Police.reset());

  // 4. the car and its paint: in the car they saw, you fit; resprayed, you don't (face unknown)
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sedan', P.x + 3, P.z, Math.PI / 2); cb.Game.enterVehicle ? cb.Game.enterVehicle(v) : (P.enter && P.enter(v)); window.__wv = v; });
  await step(1);
  const inCar = await ev(() => !!window.__cb.Player.vehicle);
  if (!inCar) { await press('KeyF'); await step(1.5); }
  await ev(() => { const cb = window.__cb; cb.Player.look = Object.assign({}, cb.Player.look, { mask: '#16171a' }); cb.Police.addHeat(1, 1, null, true); cb.Player.look = Object.assign({}, cb.Player.look, { mask: null }); });
  await step(0.3);
  s = await st();
  ok('in the car they saw: noted (colour and model), you fit', !!s.car && s.fit === 1, s);
  await ev(() => { const v = window.__cb.Player.vehicle; if (v) v.respray(); });
  s = await st();
  ok('resprayed: the car no longer fits, nor (unknown face, in a car) do you', s.fit === 0, s);
  await ev(() => { const cb = window.__cb; cb.Police.reset(); if (cb.Player.vehicle) cb.Game.exitVehicle(true); });
  await step(1);

  // 5. the search area grows while they can't see you; you're out of it soon after you move away
  await ev(([x, z]) => { window.__cb.Police.addHeat(2, 2, { x, z }); }, P0);
  const r0 = await ev(() => window.__cb.Police.searchR());
  await step(3);
  const r1 = await ev(() => window.__cb.Police.searchR());
  ok('unseen: the search area spreads out from the last sighting', r1 > r0 + 5, { r0, r1 });
  await shot('search-area');
  await ev(() => window.__cb.Police.reset());

  // 6. six bars: the army comes in
  await ev(() => { const cb = window.__cb; cb.Police.addHeat(6.5, 0); });
  await step(0.5);
  s = await st();
  const types = await ev(() => { const Po = window.__cb.Police, t = {}; for (let i = 0; i < 80; i++) { const k = Po.unitType(); t[k] = (t[k] || 0) + 1; } return t; });
  ok('a sixth bar: six lit, the army\'s eight-wheelers among the units', s.lvl === 6 && s.bars === 6 && types.apc8 > 5 && /ARMY/.test(s.card || ''), { s, types });
  for (let i = 0; i < 4; i++) await step(1.5);
  const units = await ev(() => window.__cb.Police.units().map(v => v.type));
  ok('units answer at six bars', units.length >= 2, units);
  await shot('six-bars');
  await ev(() => window.__cb.Police.reset());
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
