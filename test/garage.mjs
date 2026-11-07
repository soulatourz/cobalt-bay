// ---------- V36: the tuning garages: six shops, drive in, the door and the turntable, the menu, buying, driving out ----------
export async function garage({ page, ev, shot, step, press, state }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const cam = async (name, c, l) => {
    await ev(([c, l]) => { const cb = window.__cb; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [c, l]);
    await shot(name);
  };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.cash = Math.max(cb.Save.d.cash, 200000); });
  // ----- the six shops: where they are, nothing left standing in them -----
  const L = await ev(() => {
    const cb = window.__cb, G = cb.Garages;
    const inR = (x, z, g, m = 0) => x > g.x0 - m && x < g.x1 + m && z > g.z0 - m && z < g.z1 + m;
    // (the six in town: your own workshop at home, V64, has its own test, test/mansion.mjs)
    return G.list.filter(g => !g.home).map(g => ({
      id: g.id, len: +g.len.toFixed(1), D: +g.D.toFixed(1), tt: g.tt.map(v => +v.toFixed(1)), out: +g.out.toFixed(2),
      bldg: cb.City.bldg.filter(b => b.x0 < g.x1 - 0.2 && b.x1 > g.x0 + 0.2 && b.z0 < g.z1 - 0.2 && b.z1 > g.z0 + 0.2).length,
      trees: cb.City.trees.filter(t => inR(t.x, t.z, g)).length, lamps: cb.City.lamps.filter(l => inR(l.x, l.z, g)).length,
      door: !!g.doorBox, gfx: !!(g.gfx && g.gfx.door && g.gfx.tt),
    }));
  });
  ok('six tuning garages laid out and built, nothing left standing inside', L.length === 6 && L.every(g => g.bldg === 0 && g.trees === 0 && g.lamps === 0 && g.door && g.gfx), L);
  // ----- from the street: each one -----
  const G = await ev(() => window.__cb.Garages.list.filter(g => !g.home).map(g => ({ id: g.id, door: g.doorPt, nx: g.W.nx, nz: g.W.nz, tx: g.W.tx, tz: g.W.tz, tt: g.tt, lift: g.lift, mouth: g.mouth })));
  for (const g of G) {
    await ev(([g]) => { const P = window.__cb.Player; if (P.vehicle) window.__cb.Game.exitVehicle(true); P.place(g.mouth[0] + g.nx * 8, g.mouth[1] + g.nz * 8, 0); }, [g]);
    await step(1.2);
    await cam('front-' + g.id, [g.door[0] + g.nx * 17 + g.tx * 7, 5.2, g.door[1] + g.nz * 17 + g.tz * 7], [g.door[0] - g.tx * 2, 3.2, g.door[1] - g.tz * 2]);
  }
  // ----- Slow Roll Customs: the show car up on the lift, inside -----
  const g0 = G[0];
  await ev(([g]) => { const P = window.__cb.Player; P.place(g.mouth[0] + g.nx * 6, g.mouth[1] + g.nz * 6, 0); }, [g0]);
  await step(1.5);
  const show = await ev(() => { const g = window.__cb.Garages.list[0], v = g.showV; return v ? { type: v.type, y: +v.y.toFixed(2), lifted: !!v.lifted, mods: Object.keys(v.mods || {}).length, d: +Math.hypot(v.cx - g.lift[0], v.cz - g.lift[1]).toFixed(2) } : null; });
  ok('a show car up on the lift, tuned', show && show.lifted && show.y > 1.5 && show.mods > 3 && show.d < 0.5, show);
  const liftCam = g => { const of = (g.door[0] - g.lift[0]) * g.nx + (g.door[1] - g.lift[1]) * g.nz + 3.2; return [[g.lift[0] + g.nx * of, 2.5, g.lift[1] + g.nz * of], [g.lift[0], 1.7, g.lift[1]]]; };
  await cam('inside-lift', ...liftCam(g0));
  // ----- in a car: drive in through the door, stop on the turntable -----
  const car = await ev(([g]) => {
    const cb = window.__cb, P = cb.Player;
    const h = Math.atan2(-g.nx, -g.nz), T = cb.VTYPES.sedan;
    const x = g.mouth[0] + g.nx * 9, z = g.mouth[1] + g.nz * 9;
    for (const o of [...cb.Vehicles.list]) if (!o.showCar && Math.hypot(o.x - x, o.z - z) < 14) o.remove();
    const v = cb.Vehicles.spawn('sedan', x - Math.sin(h) * T.mo, z - Math.cos(h) * T.mo, h, { color: '#2a6f73' });
    cb.Game.enterVehicle(v);
    // (one of yours: what's fitted gets saved with it)
    const H = cb.Save.d.home; H.cars.push({ id: 9901, type: 'sedan', color: v.color, bay: 'test' }); v.owned = 9901;
    window.__gv = v;
    return { h: +h.toFixed(2), cash: cb.Save.d.cash };
  }, [g0]);
  await step(0.6);
  let inside = null;
  const where = () => ev(() => { const cb = window.__cb, v = window.__gv, g = cb.Garages.list[0]; return { in: cb.Garages.inside(g, v.cx, v.cz, 0), sp: +v.speed.toFixed(1), d: +Math.hypot(v.cx - g.tt[0], v.cz - g.tt[1]).toFixed(1), s: !!cb.Garages.session, prompt: document.getElementById('prompt').hidden ? '' : document.getElementById('prompt').textContent }; });
  let outPrompt = '';
  for (let i = 0; i < 28; i++) {
    await step(0.25, ['KeyW']);
    inside = await where();
    if (!inside.in && inside.prompt) outPrompt = inside.prompt;
    if (inside.in && inside.d < 6.5) break;
  }
  // brake to a stop in the bay
  for (let i = 0; i < 16; i++) { await step(0.2, ['KeyS']); const w = await where(); if (w.s || w.sp < 0.6) break; }
  for (let i = 0; i < 12; i++) { await step(0.25); const s = await ev(() => !!window.__cb.Garages.session); if (s) break; }
  console.log('out front, the prompt said:', outPrompt);
  const s0 = await ev(() => { const cb = window.__cb, S = cb.Garages.session; return S ? { ph: S.ph, g: S.g.id } : null; });
  ok('drive in and stop on the turntable: a visit starts', s0 && s0.g === 'slowroll', { inside, s0 });
  await shot('rolling-in');
  // the door comes down, the turntable turns the car to face out, the menu opens
  let s1 = null, shotTurn = false;
  for (let i = 0; i < 30; i++) { await step(0.25); s1 = await ev(() => { const cb = window.__cb, S = cb.Garages.session, g = cb.Garages.list[0]; return S ? { ph: S.ph, open: +g.open.toFixed(2), dead: g.doorBox.dead, h: +S.v.h.toFixed(2), out: +g.out.toFixed(2), panel: !document.getElementById('modShop').hidden } : null; }); if (s1 && s1.ph === 'menu') break; if (s1 && s1.ph === 'turn' && !shotTurn) { shotTurn = true; await shot('turntable'); } }
  ok('the door rolls down, the car turns round to face it, the menu opens', s1 && s1.ph === 'menu' && s1.open < 0.02 && !s1.dead && Math.abs(Math.atan2(Math.sin(s1.h - s1.out), Math.cos(s1.h - s1.out))) < 0.05 && s1.panel, s1);
  await step(1.5);
  await shot('menu-root');
  // ----- the menu: helpers -----
  const rows = () => ev(() => { const G = window.__cb.Garages; return { names: G.rows().map(r => r.text ? 'TEXT' : r.name), sel: G.top().sel, t: G.top().t, id: G.top().id }; });
  const pick = async (name, enter = true) => {
    const R = await rows(), i = R.names.indexOf(name);
    if (i < 0) { console.log('no row', name, JSON.stringify(R)); return false; }
    const grid = await ev(() => { const G = window.__cb.Garages, T = G.top(), s = T.t === 'slot' ? G.slot(T.id) : null; return s && s.kind === 'grid' ? (s.cols || 8) : 0; });
    let d = i - R.sel;
    if (grid) { const dy = Math.floor(i / grid) - Math.floor(R.sel / grid), dx = (i % grid) - (R.sel % grid); for (let k = 0; k < Math.abs(dy); k++) await press(dy > 0 ? 'ArrowDown' : 'ArrowUp'); for (let k = 0; k < Math.abs(dx); k++) await press(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); }
    else for (let k = 0; k < Math.abs(d); k++) await press(d > 0 ? 'ArrowDown' : 'ArrowUp');
    await step(0.2);
    if (enter) await press('Enter');
    return true;
  };
  const cash = () => ev(() => Math.round(window.__cb.Save.d.cash));
  const mods = () => ev(() => JSON.parse(JSON.stringify(window.__gv.mods || {})));
  const R0 = await rows();
  ok('the menu: paint, livery, wheels, body, lights, plates, stance, performance, horn, drive out', ['Paint', 'Livery & stripes', 'Wheels & tyres', 'Body kit', 'Lights & glass', 'Plates', 'Stance & hydraulics', 'Performance', 'Horn', 'Drive out'].every(n => R0.names.includes(n)), R0);
  // ----- paint: a colour (try-on, then buy), then a candy finish (a quarter off here: lowrider work) -----
  await pick('Paint'); await pick('Colour');
  const c0 = await cash();
  await pick('Royal Blue', false); await step(0.4);
  const tryOn = await ev(() => ({ color: window.__gv.color, cur: window.__cb.Garages.session.cur.paint || null }));
  await shot('paint-tryon');
  await press('Enter'); await step(0.3);
  const c1 = await cash(), m1 = await mods();
  ok('a colour goes on as you choose it, and Enter buys it ($400)', tryOn.color === '#18389c' && !tryOn.cur && m1.paint === '#18389c' && c0 - c1 === 400, { tryOn, m1: m1.paint, spent: c0 - c1 });
  await press('Escape'); await pick('Finish'); await pick('Candy');
  await step(0.3);
  const c2 = await cash(), m2 = await mods();
  ok('candy paint, a quarter off at a lowrider shop', m2.finish === 'candy' && c1 - c2 === 1425, { finish: m2.finish, spent: c1 - c2 });
  await press('Escape'); await press('Escape');
  // ----- wheels: wire spokes and whitewalls -----
  await pick('Wheels & tyres'); await pick('Rims'); await pick('Wire Spoke');
  await press('Escape'); await pick('Tyres'); await pick('Whitewalls');
  await step(1.2);
  await shot('wheels');
  const m3 = await mods();
  ok('wire wheels and whitewalls on', m3.rim === 'wire' && m3.tyre === 'white' && (await ev(() => window.__gv.rimKind)) === 'wire', { rim: m3.rim, tyre: m3.tyre });
  await press('Escape'); await press('Escape');
  // ----- body: a wing; lights: purple underglow; plates: classic, own text -----
  await pick('Body kit');
  const bodyRows = (await rows()).names;
  await pick('Spoiler');
  const wing = (await rows()).names.includes('GT wing') ? 'GT wing' : 'Ducktail lip';
  await pick(wing); await step(1.2);
  await shot('body-wing');
  await press('Escape'); await press('Escape');
  await pick('Lights & glass'); await pick('Underglow'); await pick('Purple');
  await step(1.0);
  await shot('underglow');
  await press('Escape'); await press('Escape');
  await pick('Plates'); await pick('Plate style'); await pick('Classic');
  await press('Escape'); await pick('Plate text');
  await step(0.3); await page.waitForTimeout(150);
  await page.keyboard.press('Control+A'); await page.keyboard.type('COBALT'); await page.keyboard.press('Enter');
  await step(1.0);
  await shot('plates');
  const m4 = await mods();
  ok('body kit, underglow and custom plates fitted', m4.spoiler && m4.neon === '#a030ff' && m4.plate === 'classic' && m4.plateText === 'COBALT', { bodyRows, spoiler: m4.spoiler, neon: m4.neon, plate: m4.plate, text: m4.plateText });
  await press('Escape'); await press('Escape');
  // ----- stance: slammed, hydraulics; performance: the race build -----
  await pick('Stance & hydraulics'); await pick('Ride height'); await pick('Slammed (-9 cm, camber)');
  await press('Escape'); await pick('Hydraulics'); await pick('Hydraulics');
  await press('Escape'); await press('Escape');
  await pick('Performance'); await pick('Engine');
  const tq0 = await ev(() => window.__gv.t.tq);
  await pick('Race build');
  const tq1 = await ev(() => window.__gv.t.tq);
  await press('Escape'); await press('Escape');
  await pick('Horn'); await pick('Melody', false); await step(0.1);
  const horn = await ev(() => ({ t: window.__cb.Garages.hornT, on: window.__cb.Garages.hornOn() }));
  await press('Enter'); await press('Escape');
  const m5 = await mods();
  ok('slammed on hydraulics, a race engine (more torque), a melody horn (heard as you choose it)', m5.stance === 3 && m5.hydro === true && m5.engine === 3 && tq1 > tq0 * 1.15 && m5.horn === 'melody' && horn.on, { stance: m5.stance, hydro: m5.hydro, engine: m5.engine, tq0, tq1, horn });
  // ----- not enough money -----
  const poor = await ev(() => { const cb = window.__cb, d = cb.Save.d; window.__cashKeep = d.cash; d.cash = 50; d.bank = 0; return true; });
  await pick('Performance'); await pick('Armor'); await pick('Heavy plating');
  // (it's on the car to look at, but not bought)
  const poorM = await ev(() => { const S = window.__cb.Garages.session; return { cur: S.cur.armor || 0, onCar: (window.__gv.mods || {}).armor || 0, cash: window.__cb.Save.d.cash }; }), poorInfo = await ev(() => document.getElementById('msInfo').textContent);
  await ev(() => { window.__cb.Save.d.cash = window.__cashKeep; });
  ok("can't buy what you can't pay for (it's only tried on)", !poorM.cur && poorM.onCar === 3 && poorM.cash === 50 && /Not enough money/.test(poorInfo), { poorM, poorInfo });
  await press('Escape'); await press('Escape');
  // ----- saved with the car (it's one of yours) -----
  const saved = await ev(() => { const c = window.__cb.Save.d.home.cars.find(k => k.id === 9901); return c && c.mods ? { paint: c.mods.paint, finish: c.mods.finish, rim: c.mods.rim, text: c.mods.plateText, color0: c.mods.color0 } : null; });
  ok('the work is saved with your car', saved && saved.paint === '#18389c' && saved.finish === 'candy' && saved.rim === 'wire' && saved.text === 'COBALT' && saved.color0 === '#2a6f73', saved);
  await shot('menu-done');
  const ms = await ev(() => { const cb = window.__cb, v = window.__gv, t = performance.now(); for (let i = 0; i < 5; i++) cb.Mods.apply(v, JSON.parse(JSON.stringify(v.mods))); return (performance.now() - t) / 5; });
  console.log('Mods.apply ms', ms.toFixed(1));
  // ----- drive out: Esc from the top, the door rolls up, control comes back -----
  await press('Escape');
  let s2 = null;
  for (let i = 0; i < 20; i++) { await step(0.25); s2 = await ev(() => { const cb = window.__cb, g = cb.Garages.list[0]; return { s: !!cb.Garages.session, open: +g.open.toFixed(2), dead: g.doorBox.dead, tuning: document.body.classList.contains('tuning'), panel: !document.getElementById('modShop').hidden }; }); if (!s2.s) break; }
  ok('Esc at the top: the door rolls up and you can drive off', s2 && !s2.s && s2.open > 0.85 && s2.dead && !s2.tuning && !s2.panel, s2);
  for (let i = 0; i < 12; i++) await step(0.25, ['KeyW']);
  const out = await ev(() => { const cb = window.__cb, v = window.__gv, g = cb.Garages.list[0]; return { inBay: cb.Garages.inside(g, v.cx, v.cz, 0), d: +Math.hypot(v.cx - g.tt[0], v.cz - g.tt[1]).toFixed(1), sp: +v.speed.toFixed(1), s: !!cb.Garages.session }; });
  ok('out of the door and onto the street, no second visit', !out.inBay && out.d > 9 && !out.s, out);
  await step(0.6);
  await cam('driven-out', [g0.mouth[0] + g0.nx * 12 + g0.tx * 5, 2.4, g0.mouth[1] + g0.nz * 12 + g0.tz * 5], [g0.mouth[0], 1, g0.mouth[1]]);
  // ----- turned away: wanted and seen, the door stays down -----
  const g1 = G[1];
  const ref = await ev(([g]) => {
    const cb = window.__cb, v = window.__gv;
    const h = Math.atan2(-g.nx, -g.nz); v.h = h; v.x = g.mouth[0] + g.nx * 8 - Math.sin(h) * v.t.mo; v.z = g.mouth[1] + g.nz * 8 - Math.cos(h) * v.t.mo; v.vx = v.vz = 0;
    cb.Police.setHeat(1);
    return true;
  }, [g1]);
  for (let i = 0; i < 12; i++) { await step(0.25); await ev(() => { const P = window.__cb.Police; P.seen = true; P.saw = true; P.grace = 2; }); }
  const r1 = await ev(() => { const cb = window.__cb, g = cb.Garages.list[1]; return { refused: g.refused, want: g.want, open: +g.open.toFixed(2), prompt: document.getElementById('prompt').hidden ? '' : document.getElementById('prompt').textContent }; });
  await ev(() => { window.__cb.Police.reset(); });
  ok('wanted and seen: the shop keeps its door down', r1.refused && r1.want === 0 && r1.open < 0.9, r1);
  // ----- the work stays on: back in the garage at home, put back from the save -----
  const back = await ev(() => {
    const cb = window.__cb, c = cb.Save.d.home.cars.find(k => k.id === 9901), v = cb.Vehicles.spawn('sedan', 0, 0, 0, { parked: true, color: c.color });
    cb.Mods.apply(v, JSON.parse(JSON.stringify(c.mods)));
    const r = { color: v.color, rim: v.rimKind, tyre: v.tireKind, hydro: !!v.hydro, parts: !!v.modGroup };
    v.remove();
    cb.Save.d.home.cars = cb.Save.d.home.cars.filter(k => k.id !== 9901);
    return r;
  });
  ok('rebuilt from the save: the same car', back.color === '#18389c' && back.rim === 'wire' && back.tyre === 'white' && back.hydro && back.parts, back);
  // ----- each shop inside, and the sign at night -----
  await ev(() => { window.__cb.Time.hour = 21.5; });
  await step(1.0);
  await cam('night-front', [g0.door[0] + g0.nx * 16 + g0.tx * 6, 4.5, g0.door[1] + g0.nz * 16 + g0.tz * 6], [g0.door[0] - g0.tx * 2, 3.4, g0.door[1] - g0.tz * 2]);
  await ev(() => { window.__cb.Time.hour = 13; });
  for (const g of G.slice(1)) {
    await ev(([g]) => { const P = window.__cb.Player; if (P.vehicle) window.__cb.Game.exitVehicle(true); P.place(g.mouth[0] + g.nx * 4, g.mouth[1] + g.nz * 4, 0); }, [g]);
    await step(1.2);
    await cam('lift-' + g.id, ...liftCam(g));
  }
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
