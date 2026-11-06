// ---------- V41: stealing from Larkspur Motor Gallery: off the lot, out of the showroom (through the doors or the
// glass), at night through a broken door, a test drive taken too far, the safe at gunpoint; and keeping what you took ----------
export async function dealertheft({ page, ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const cam = async (name, c, l) => {
    await ev(([c, l]) => { const cb = window.__cb; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [c, l]);
    await shot(name);
  };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 14; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; const d = cb.Save.d; d.bank = 2000000; window.__homeCars = JSON.parse(JSON.stringify(d.home.cars)); window.__nextId = d.home.nextId; });
  // (stand by a car on show, at its nose)
  const byCar = type => ev(t => { const cb = window.__cb, c = cb.Dealer.cars.find(c => c.s.type === t); if (!c) return null; const v = c.v, d = v.t.L / 2 + 0.9; if (cb.Player.vehicle) cb.Game.exitVehicle(true); cb.Player.place(v.cx + Math.sin(v.h) * d, v.cz + Math.cos(v.h) * d, v.h + Math.PI); return { x: +v.cx.toFixed(1), z: +v.cz.toFixed(1) }; }, type);
  const state = () => ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { heat: cb.Police.heatLevel, suspect: !!cb.Police.suspectCar && cb.Police.suspectCar === v, inCar: v ? v.type : null, onShow: cb.Dealer.cars.map(c => c.s.type), thefts: cb.Save.d.stats.dealerThefts || 0, alarmed: v ? !!v.alarmed : null }; });
  await ev(() => { const P = window.__cb.Player; if (P.vehicle) window.__cb.Game.exitVehicle(true); P.place(1415.5, 311.6, Math.PI); });
  await step(2);
  // ----- off the lot: F at a car on show gets you in; they call the police -----
  await byCar('ssedan'); await step(0.5);
  const p0 = await prompt();
  ok('by a car on the lot: look at it (E) or steal it (F)', /Look at the/.test(p0) && /Steal it/.test(p0), { p0 });
  const v0 = await ev(() => { const c = window.__cb.Dealer.cars.find(c => c.s.type === 'ssedan'); return { x: c.v.cx, z: c.v.cz }; });
  await press('KeyF'); await step(2.4);
  const s1 = await state();
  ok('F: in at the door, the alarm, two stars and they know the car; it\'s off the lot', s1.inCar === 'ssedan' && s1.heat >= 2 && s1.suspect && !s1.onShow.includes('ssedan') && s1.thefts === 1 && s1.alarmed, s1);
  await step(1.6, ['KeyW']);
  const mv = await ev(o => { const v = window.__cb.Player.vehicle; return v ? { moved: +Math.hypot(v.cx - o.x, v.cz - o.z).toFixed(1), sp: +v.speed.toFixed(1) } : null; }, v0);
  ok('and it drives away (no longer held to its spot)', mv && mv.moved > 3, mv);
  await shot('lot-theft');
  // ----- keeping it: not into the garage at home while they're after it; once they've lost you, it's yours -----
  const g0 = await ev(() => {
    const cb = window.__cb, v = cb.Player.vehicle, bay = cb.Homes.giftBay(); if (bay < 0 || !v) return { bay };
    const b = cb.EST.bays[bay]; v.x = b[0]; v.z = b[1]; v.h = 0; v.vx = v.vz = v.w = 0; v.y = cb.groundHeight(b[0], b[1]);
    window.__keepCar = v; return { bay, n: cb.Save.d.home.cars.length };
  });
  await step(0.4);
  await ev(() => window.__cb.Game.exitVehicle(true));
  await step(0.8);
  const g1 = await ev(() => { const cb = window.__cb, v = window.__keepCar; return { owned: !!(v && v.owned), n: cb.Save.d.home.cars.length, heat: cb.Police.heatLevel }; });
  await ev(() => window.__cb.Police.reset());
  await step(0.8);
  const g2 = await ev(() => { const cb = window.__cb, v = window.__keepCar, H = cb.Save.d.home, c = v && H.cars.find(k => k.id === v.owned); return { owned: !!(v && v.owned), type: c && c.type, n: H.cars.length, kept: cb.Save.d.stats.dealerKept || 0 }; });
  ok('home with it: not stored while wanted, then stored as yours once they\'ve lost you', g0.bay >= 0 && !g1.owned && g1.heat > 0 && g2.owned && g2.type === 'ssedan' && g2.n === g0.n + 1 && g2.kept === 1, { g0, g1, g2 });
  // ----- the showroom: out through the doors in the hypercar -----
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Player.place(1415.5, 311.6, Math.PI); });
  await step(1.5);
  await byCar('hyper'); await step(0.5);
  const p1 = await prompt();
  await press('KeyE'); await step(0.6);
  const panel = await ev(() => !!window.__cb.Dealer.session);
  // (and the one you stole off their lot can't be sold back to them)
  const sb = await ev(() => {
    const cb = window.__cb, D = cb.Dealer, S = D.session; if (!S) return null;
    S.view = 'sell'; S.sel = 0; D.render();
    const R = D.rows(), k = R.findIndex(r => r.car && r.car.stolen === 'larkspur'); if (k < 0) return { rows: R.map(r => r.name + ' ' + r.right) };
    const n0 = cb.Save.d.home.cars.length, b0 = cb.Save.d.bank; S.sel = k; R[k].act();
    return { right: R[k].right, kept: cb.Save.d.home.cars.length === n0 && cb.Save.d.bank === b0, info: document.getElementById('csInfo').textContent };
  });
  ok('the car you stole can\'t be sold back to them', sb && sb.right === 'theirs' && sb.kept && /ours/.test(sb.info), sb);
  await press('Escape'); await step(0.3);
  await press('Escape'); await step(0.4);
  await press('KeyF'); await step(2.4);
  const s2 = await state();
  ok('in the showroom: E still opens the panel; F takes the hypercar, three stars', /Steal it/.test(p1) && panel && s2.inCar === 'hyper' && s2.heat >= 3 && s2.suspect, { p1, panel, s2 });
  await ev(() => { const v = window.__cb.Player.vehicle; if (v) { v.h = 0; v.w = 0; } });
  await step(1.4, ['KeyW']);
  const out = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return v ? { z: +v.cz.toFixed(1), x: +v.cx.toFixed(1), broken: cb.DEALER.panes.filter(P => P.box.dead).length } : null; });
  ok('out through the open doors (no glass broken)', out && out.z > 299.5 && out.broken === 0, out);
  await cam('doors', [1408, 3.2, 316], [1415.5, 1.0, 300]);
  // ----- through the glass: the one on the turning podium, straight at the front -----
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); cb.Police.reset(); });
  await byCar('orafo'); await step(0.4);
  await press('KeyF'); await step(2.4);
  const s3 = await state();
  await ev(() => { const v = window.__cb.Player.vehicle; if (v) { v.h = 0; v.w = 0; v.vx = v.vz = 0; } });
  await step(1.3, ['KeyW']);
  const gl = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, G = cb.DealerGfx; const br = cb.DEALER.panes.map((P, i) => P.box.dead ? i : -1).filter(i => i >= 0); return { z: v ? +v.cz.toFixed(1) : null, broken: br, hidden: br.every(i => !G.paneMeshes[i].visible), heat: cb.Police.heatLevel, ring: cb.Dealer.ring > 0 }; });
  ok('through the front glass: the pane comes down, the alarm rings', s3.inCar === 'orafo' && gl.broken.length >= 1 && gl.hidden && gl.z > 299.5 && gl.ring, { s3, gl });
  await cam('glass', [1398, 2.6, 312], [1405, 1.2, 298]);
  // ----- after hours: the doors locked, nobody in; a bullet through the door, the alarm, and the pick of the showroom -----
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); cb.Police.reset(); cb.Time.hour = 23; cb.Player.place(1415.5, 560, Math.PI); });
  await step(3);
  // (the glaziers came while you were away; the doors shut at closing time)
  await ev(() => { const cb = window.__cb; cb.Player.place(1415.5, 312, Math.PI); });
  await step(1.5);
  const n0 = await ev(() => { const cb = window.__cb, D = cb.Dealer; return { shut: !cb.DEALER.doorBox.dead, doors: cb.DealerGfx.doorGlass.visible, staff: D.staffL.length, panes: cb.DEALER.panes.filter(P => P.box.dead).length, which: cb.DEALER.panes.map((P, i) => P.box.dead ? i : -1).filter(i => i >= 0), broken: D.broken, cars: D.cars.length }; });
  await byCar('suv'); await step(0.4);
  const p2 = await prompt();
  ok('after hours: the doors shut, nobody in, the glass mended, the cars back; "Larkspur\'s closed"', n0.shut && n0.doors && n0.staff === 0 && n0.panes === 0 && n0.cars === 13 && /closed/.test(p2), { n0, p2 });
  await cam('night-doors', [1415.5, 2.0, 309], [1415.5, 1.2, 298]);
  await ev(() => { const cb = window.__cb; cb.Arsenal.give('pistol', 30); cb.Arsenal.select('pistol'); cb.Player.place(1415.5, 300.6, Math.PI); });
  await step(0.3);
  await ev(() => { const cb = window.__cb; cb.Shots.fire(cb.Player, cb.WEAPONS.pistol, 1415.5, 1.3, 300.3, 1415.3, 1.2, 296, 0); });
  await step(0.6);
  const n1 = await ev(() => { const cb = window.__cb, D = cb.Dealer; return { open: cb.DEALER.doorBox.dead, broken: D.doorBroken, doors: cb.DealerGfx.doorGlass.visible, heat: cb.Police.heatLevel, ring: D.ring > 0 }; });
  ok('a shot through the locked door: it shatters, the alarm, two stars', n1.open && n1.broken && !n1.doors && n1.heat >= 2 && n1.ring, n1);
  await shot('night-door-shot');
  await byCar('super'); await step(0.4);
  await press('KeyF'); await step(2.4);
  const s4 = await state();
  ok('in through the broken door: the red supercar taken, three stars, nobody there to see', s4.inCar === 'super' && s4.heat >= 3, s4);
  // ----- a test drive taken across town: they track it and report it stolen -----
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); cb.Police.reset(); cb.Time.hour = 14; cb.Player.place(1415.5, 400, Math.PI); });
  await step(3);
  await ev(() => { const cb = window.__cb; cb.Player.place(1415.5, 311.6, Math.PI); });
  await step(1.5);
  await byCar('sports'); await step(0.4);
  await press('KeyE'); await step(0.4);
  await ev(() => { const cb = window.__cb; cb.Police.reset(); if (cb.Dealer.session) cb.Dealer.session.sel = 1; });
  await press('Enter'); await step(0.5);
  const td = await ev(() => { const cb = window.__cb, D = cb.Dealer.drive; if (!D) return null; const v = D.v; cb.Player.place(v.cx, v.cz + 2.2, Math.PI); cb.Game.enterVehicle(v); return { type: D.type }; });
  await step(0.4);
  await ev(() => { const cb = window.__cb, D = cb.Dealer.drive; if (!D) return; const v = D.v; v.x -= cb.Dealer.TOO_FAR + 50; v.vx = v.vz = 0; });
  await step(0.5);
  const s5 = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { drive: !!cb.Dealer.drive, heat: cb.Police.heatLevel, test: v && v.testDrive, stolen: v && v.dealerStolen, suspect: cb.Police.suspectCar === v }; });
  ok('a test drive taken across town: reported stolen, and it\'s yours to lose them in', td && !s5.drive && s5.heat >= 2 && !s5.test && s5.stolen && s5.suspect, { td, s5 });
  // ----- the safe at gunpoint -----
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); cb.Police.reset(); cb.Player.place(1415.5, 400, Math.PI); });
  await step(3);
  await ev(() => { const cb = window.__cb; cb.Player.place(1415.5, 311.6, Math.PI); });
  await step(1.5);
  const r0 = await ev(() => {
    const cb = window.__cb, P = cb.Player, D = cb.Dealer, p = D.staffL.find(q => q.dealerStaff === 'desk' && !q.removed);
    if (!p) return null;
    P.place(p.x - 3.2, p.z + 2.6, 0);
    cb.Arsenal.give('pistol', 30); cb.Arsenal.select('pistol');
    let yaw = Math.atan2(-(p.x - P.x), -(p.z - P.z));
    for (let k = 0; k < 4; k++) { const ox = P.x + Math.cos(yaw) * 0.68, oz = P.z - Math.sin(yaw) * 0.68; yaw = Math.atan2(-(p.x - ox), -(p.z - oz)); }
    cb.CameraRig.yaw = yaw; cb.CameraRig.pitch = 0.08; P.h = yaw + Math.PI;
    return { cash: cb.Save.d.cash };
  });
  await step(3.4, ['KeyK']);
  const r1 = await ev(() => { const cb = window.__cb; return { cash: cb.Save.d.cash, heat: cb.Police.heatLevel }; });
  ok('a gun on the desk: the safe emptied into a bag, two stars', r0 && r1.cash - r0.cash >= 3000 && r1.heat >= 2, { r0, r1 });
  await shot('holdup');
  // (put the garage back as it was)
  await ev(() => { const cb = window.__cb, d = cb.Save.d; cb.Police.reset(); d.home.cars = window.__homeCars; d.home.nextId = window.__nextId; });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
