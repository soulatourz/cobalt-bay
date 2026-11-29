// ---------- V161: the Palm Key causeway ----------
// node test/play.mjs causewayview
export async function causewayview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 10.5; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; });
  // the layout: the deck over the water, the sea under it, the pad on the island
  const L = await ev(() => {
    const cb = window.__cb, H = window.__cbHwy, CW = cb.CW, pd = cb.PKpad, a = Math.PI / 4;
    const run = H.Decks.runs.find(r => r.name === 'causeway');
    return { pieces: run ? run.pieces.length : 0, len: run ? Math.round(run.len) : 0, ramp: +H.deckAt(CW.x, CW.z0 + 50, 10).toFixed(2), north: +H.deckAt(CW.x, 2620, 10).toFixed(2),
      arc: +H.deckAt(CW.cx + Math.cos(a) * CW.r, CW.cz + Math.sin(a) * CW.r, 10).toFixed(2), west: +H.deckAt(1000, CW.zW, 10).toFixed(2),
      sea: +cb.waterSurfaceAt(1660, 2620).toFixed(2), floor: +cb.groundHeight(1660, 2620).toFixed(2), pad: +cb.groundHeight(570, 3000).toFixed(2),
      piers: H.Decks.piers.filter(q => q.piece >= run.pieces[0].id).length, lanes: [CW.S.length, CW.N.length, CW.loop.length], dist: cb.districtName(1600, 2620) };
  });
  ok('the causeway: a deck six metres over real water, from the coast road round to Palm Key', L.pieces === 11 && L.len > 1700 && Math.abs(L.north - 6) < 0.01 && Math.abs(L.arc - 6) < 0.01 && Math.abs(L.west - 6) < 0.01 && L.ramp > 2 && L.ramp < 4 && L.sea < -0.5 && L.floor < -5 && Math.abs(L.pad - 1.4) < 0.05 && L.piers > 50 && L.dist === 'Palm Key Causeway', L);
  // from above: the ramp off the coast road and out over the quay
  await ev(() => { const cb = window.__cb, CW = cb.CW; cb.Player.place(CW.x + 12, CW.z0 + 6, 0); cb.CameraRig.update = () => { const C = cb.camera; C.position.set(CW.x + 70, 45, CW.z0 - 40); C.lookAt(CW.x, 2, CW.z0 + 90); }; });
  await step(2.0); await shot('ramp');
  // drive it: from the coast road up the ramp and out over the water
  const d1 = await ev(() => { const cb = window.__cb, CW = cb.CW; cb.Player.place(CW.x - 1.9, CW.z0 - 2, 0); const v = cb.Vehicles.spawn('sedan', CW.x - 1.9, CW.z0 - 3, 0, {}); cb.Game.enterVehicle(v); cb.CameraRig.update = cb.CameraRig._u; return { id: v.id }; });
  await step(9, ['KeyW']);
  const d2 = await ev(() => { const v = window.__cb.Player.vehicle; return v ? { x: +v.x.toFixed(1), z: +v.z.toFixed(1), y: +v.y.toFixed(2), deck: !!v.onDeck, sp: +v.speed.toFixed(1) } : null; });
  await shot('driving');
  ok('drive off the coast road, up the ramp and out over the sea', d2 && d2.z > CW_Z(2040) && Math.abs(d2.y - 6) < 0.6 && Math.abs(d2.x - 1598) < 5, d2);
  // the parapets: straight on into the curve, it keeps you up on the deck
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; v.x = 1598.1; v.z = 2690; v.y = 6.1; v.h = 0; v.vx = 0; v.vz = 20; });
  await step(6, ['KeyW']);
  const d3 = await ev(() => { const v = window.__cb.Player.vehicle; return { x: +v.x.toFixed(1), z: +v.z.toFixed(1), y: +v.y.toFixed(2), hp: Math.round(v.health) }; });
  ok('the parapets keep a car up on the deck where it curves', d3.y > 5.4 && Math.abs(Math.hypot(d3.x - 1350, d3.z - 2750) - 250) < 6.5, d3);
  // the curve from above
  await ev(() => { const cb = window.__cb, CW = cb.CW; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(CW.cx + 330, 120, CW.cz - 120); C.lookAt(CW.cx + 160, 0, CW.cz + 170); }; });
  await step(1.5); await shot('curve');
  // down onto the island: the embankment, the turning circle
  await ev(() => { const cb = window.__cb, CW = cb.CW; let v = cb.Player.vehicle; if (!v) { v = cb.Vehicles.spawn('sedan', 760, CW.zW - 1.9, -Math.PI / 2, { y: 6.1 }); cb.Game.enterVehicle(v); } v.x = 760; v.z = CW.zW - 1.9; v.y = 6.1; v.h = -Math.PI / 2; v.vx = -15; v.vz = 0; v.health = 1000; cb.CameraRig.update = cb.CameraRig._u; });
  await step(5.5, ['KeyW']);
  await step(1.5, ['Space']);
  const d4 = await ev(() => { const v = window.__cb.Player.vehicle, pd = window.__cb.PKpad; return { x: +v.x.toFixed(1), z: +v.z.toFixed(1), y: +v.y.toFixed(2), onPad: v.x > pd.x0 - 4 && v.x < pd.x1 + 12 && v.z > pd.z0 && v.z < pd.z1 }; });
  await shot('island');
  ok('down the embankment onto Palm Key\'s turning circle', d4.onPad && Math.abs(d4.y - 1.4) < 0.7, d4);
  // the island end from above
  await ev(() => { const cb = window.__cb, pd = cb.PKpad; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(pd.x1 + 90, 40, pd.z0 - 50); C.lookAt(pd.x0 + 10, 1, (pd.z0 + pd.z1) / 2); }; });
  await step(1.5); await shot('pad');
  // its traffic: out on the deck, cars come and go along it
  await ev(() => { const cb = window.__cb; let v = cb.Player.vehicle; if (!v) { v = cb.Vehicles.spawn('sedan', 1598.1, 2620, 0, { y: 6.1 }); cb.Game.enterVehicle(v); } v.x = 1598.1; v.z = 2620; v.y = 6.1; v.h = 0; v.vx = 0; v.vz = 0; cb.CameraRig.update = cb.CameraRig._u; });
  await step(10, ['Space']);
  const t1 = await ev(() => { const cb = window.__cb, L = cb.Vehicles.list.filter(o => o.ai && o.ai.mode === 'cway' && !o.dead); return { n: L.length, moving: L.filter(o => o.speed > 8).length, up: L.filter(o => o.y > 5).length, ys: L.map(o => +o.y.toFixed(1)) }; });
  await step(4, ['Space']);
  await ev(() => { const cb = window.__cb, P = cb.Player.vehicle; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(P.x + 14, P.y + 9, P.z - 26); C.lookAt(P.x, P.y, P.z + 60); }; });
  await step(0.5); await shot('traffic');
  ok('its own traffic: cars out along the causeway, up on the deck and moving', t1.n >= 2 && t1.moving >= 1 && t1.up === t1.n, t1);
  // off the side: into the sea, swimming
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle && cb.Game.exitVehicle(); cb.Player.place(1660, 2620, 0); cb.CameraRig.update = cb.CameraRig._u; });
  await step(2.5);
  const sw = await ev(() => { const P = window.__cb.Player; return { state: P.state, y: +P.y.toFixed(2) }; });
  ok('the sea beside it is water: you swim there', sw.state === 'swim' || sw.y < -0.3, sw);
  // night
  await ev(() => { const cb = window.__cb, CW = cb.CW; cb.Time.hour = 21.5; cb.Player.place(CW.x + 12, CW.z0 + 6, 0); cb.CameraRig.update = () => { const C = cb.camera; C.position.set(CW.x + 30, 16, 2600); C.lookAt(CW.x - 60, 4, 2860); }; });
  await step(2.5); await shot('night');
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
function CW_Z(z) { return z; }
