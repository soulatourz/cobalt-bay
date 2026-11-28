// ---------- V153: the Glades: the marsh, its channels and tree islands, Gator Hole Camp, the airboats ----------
// node test/play.mjs gladesview
export async function gladesview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  // the ground: marsh, channels, tree islands, mangrove fringe
  const g = await ev(() => {
    const cb = window.__cb, G = cb.GL, W = cb.WATER_Y;
    let marsh = 0, deep = 0, isl = 0, wet = 0, n = 0;
    for (let k = 0; k < G.h.length; k += 7) { const y = G.h[k]; n++; if (y > W + 0.45) isl++; else if (y > W - 0.45) { marsh++; if (y < W) wet++; } else deep++; }
    const kinds = {}; for (const t of G.trees) kinds[t.kind] = (kinds[t.kind] || 0) + 1;
    const main = G.chans[0].line, mid = main[Math.floor(main.length / 2)];
    return { nx: G.nx, nz: G.nz, marsh: +(marsh / n).toFixed(2), wetOfMarsh: +(wet / Math.max(1, marsh)).toFixed(2), isl: +(isl / n).toFixed(2), deep: +(deep / n).toFixed(2), trees: G.trees.length, kinds, chanMid: +(cb.groundHeight(mid.x, mid.z)).toFixed(2), camp: +(cb.groundHeight(-405, 1604)).toFixed(2), deck: +(cb.groundHeight(-405, 1630)).toFixed(2), seaOut: +(cb.groundHeight(-1700, 2500)).toFixed(2) };
  });
  ok('the Glades: mostly sawgrass flats (half of them under a little water), tree islands, channels deep enough for boats, a camp on dry ground', g.marsh > 0.35 && g.wetOfMarsh > 0.2 && g.wetOfMarsh < 0.8 && g.isl > 0.02 && g.chanMid < -2.5 && g.camp > -0.3 && g.deck > -0.4 && g.trees > 800, g);
  // fly over it at sunset-ish afternoon light
  await ev(() => { const cb = window.__cb; cb.Time.hour = 16.5; cb.Player.place(-405, 1606, 0); });
  await step(1);
  const cam = async (px, py, pz, lx, ly, lz, s = 1.5) => { await ev(([a, b, c, d, e, f]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(a, b, c); C.lookAt(d, e, f); }; }, [px, py, pz, lx, ly, lz]); await step(s); };
  await cam(-250, 160, 1450, -700, 0, 1900, 2); await shot('aerial');
  await cam(-380, 4, 1660, -560, 1.5, 1720); await shot('channel');
  await cam(-560, 2.2, 1760, -760, 1, 1640); await shot('sawgrass');
  const gr = await ev(() => { const cb = window.__cb; return cb.Glades.grass.map(G => G.mesh.visible); });
  ok('the sawgrass is drawn out there', gr.every(Boolean), gr);
  await cam(-390, 3.5, 1650, -405, 1.5, 1600); await shot('camp');
  // an airboat: hire one at the camp, and skim over the grass where a boat can't go
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; cb.Player.place(-405, 1604, Math.PI); cb.Time.hour = 11; });
  await step(2);
  const hire = await ev(() => { const cb = window.__cb, St = cb.Glades.sites[0]; cb.Save.d.cash = Math.max(cb.Save.d.cash || 0, 500); const pr = cb.Glades.prompt(k => k); const r = cb.Glades.interact(); return { built: St.built, boats: St.list.length, staff: !!St.staff, pr, r, rent: !!cb.Glades.rent }; });
  await step(1.5);
  const on = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { inBoat: !!(v && v.t.airboat), x: v && Math.round(v.x), z: v && Math.round(v.z) }; });
  ok('hire an airboat at Gator Hole Camp and you\'re on it', hire.built && hire.boats === 3 && hire.r && hire.rent && on.inBoat, { hire, on });
  // drive it: full throttle west along the marsh (off the channel)
  const run = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; v.x = -560; v.z = 1760; v.h = -Math.PI / 2 - 0.3; v.vx = v.vz = 0; v.y = 0; const g0 = cb.groundHeight(v.x, v.z); window.__gl0 = { x: v.x, z: v.z }; return { g0: +g0.toFixed(2) }; });
  await step(6, ['KeyW']);
  const after = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { d: Math.round(Math.hypot(v.x - window.__gl0.x, v.z - window.__gl0.z)), sp: +(Math.hypot(v.vx, v.vz)).toFixed(1), y: +v.y.toFixed(2), g: +cb.groundHeight(v.x, v.z).toFixed(2), prop: !!v.prop }; });
  ok('the airboat runs over the sawgrass flats', after.d > 40 && after.sp > 6 && after.prop, { run, after });
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x - Math.sin(v.h) * 9 + Math.cos(v.h) * 3, v.y + 3.2, v.z - Math.cos(v.h) * 9 - Math.sin(v.h) * 3); C.lookAt(v.x + Math.sin(v.h) * 4, v.y + 1.2, v.z + Math.cos(v.h) * 4); }; });
  await step(0.6, ['KeyW']); await shot('airboat-run');
  // a boat can't: a speedboat in the same grass is aground
  const sb = await ev(() => { const cb = window.__cb, v = cb.Vehicles.spawn('speedboat', -600, 1770, 0, {}); v.throttle = 0; return { id: v.id }; });
  await step(1);
  const sb2 = await ev(() => { const cb = window.__cb, v = cb.Vehicles.list.find(q => q.t.name === 'Speedboat' && Math.abs(q.x + 600) < 20); return v ? { ground: v.onGround, depth: +(cb.Boat.water(v.x, v.z) - cb.Boat.floor(v.x, v.z)).toFixed(2) } : null; });
  ok('a speedboat in the grass is aground (boats keep to the channels)', sb2 && sb2.ground, sb2);
  // and on the map
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; cb.Game.openMap && cb.Game.openMap(); });
  await step(0.5);
  await ev(() => { const cb = window.__cb; if (cb.HUD.mapV) { cb.HUD.mapV.cx = -700; cb.HUD.mapV.cz = 1800; cb.HUD.mapV.s = 0.6; cb.HUD.clampView(); cb.HUD.drawBigMap(); } });
  await shot('map');
  await ev(() => { const cb = window.__cb; cb.Game.closeMap && cb.Game.closeMap(); });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
