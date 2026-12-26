// ---------- at home, version 24: the gifts (a million, the helicopter, the tank and the IFV), the pad, the workout ----------
export async function homelife({ ev, shot, step, press, state, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const cam = async (name, hour, c, l) => {
    await ev(([hour, c, l]) => {
      const cb = window.__cb; cb.Time.hour = hour; cb.Time.speed = 0;
      cb.Game.frame(1 / 30); cb.Game.frame(1 / 30);
      cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld();
      cb.Sky.mesh.position.copy(cb.camera.position);
    }, [hour, c, l]);
    await shot(name);
  };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 15; cb.Time.speed = 0; });
  // ----- the gifts -----
  const g = await ev(() => { const cb = window.__cb, H = cb.Save.d.home; return { cash: cb.Save.d.cash, m1: !!(cb.Save.d.gifts && cb.Save.d.gifts.m1), cars: H.cars.map(c => c.type + '@' + c.bay) }; });
  ok('a million in the account', g.cash >= 1000000 && g.m1, g.cash);
  ok('a helicopter on the pad, a tank and an IFV in the garage', g.cars.includes('privheli@pad') && g.cars.some(c => c.startsWith('tank@')) && g.cars.some(c => c.startsWith('ifv@')), g.cars);
  await step(1.5);
  const note = await ev(() => window.__cb.HUD.el.big.querySelector('h2').textContent + ' / ' + window.__cb.HUD.el.big.querySelector('p').textContent);
  ok("the welcome note says so", /1,000,000/.test(note) && /helicopter/.test(note) && /tank/.test(note), note);
  await shot('welcome');
  // ----- they're there -----
  await step(2.5);
  const at = await ev(() => { const cb = window.__cb, out = {}; for (const [id, v] of cb.Homes.cars) out[v.type] = { x: +v.cx.toFixed(1), z: +v.cz.toFixed(1), h: +v.h.toFixed(2), owned: v.owned }; return out; });
  const E = await ev(() => window.__cb.EST);
  ok('the helicopter stands on the pad', at.privheli && Math.hypot(at.privheli.x - E.pad.x, at.privheli.z - E.pad.z) < 0.8, at.privheli);
  ok('the tank and the IFV are in the garage', at.tank && at.ifv && at.tank.x > E.garage.x0 && at.tank.x < E.garage.x1 && at.tank.z > E.garage.z0 && at.tank.z < E.garage.z1 && at.ifv.z > E.garage.z0, { tank: at.tank, ifv: at.ifv });
  const Y = E.y;
  await cam('pad-day', 15, [286, Y + 4.5, -128], [307, Y + 1.2, -150]);
  await cam('heli-close', 15.5, [298, Y + 1.8, -138], [307, Y + 1.4, -148]);
  await cam('garage-armor', 14, [326, Y + 2.4, -208], [326, Y + 1.0, -232]);
  await cam('garage-armor2', 14, [345, Y + 2.0, -212], [318, Y + 1.0, -232]);
  await cam('pad-night', 21.5, [288, Y + 5, -126], [307, Y + 0.5, -149]);
  // ----- the helicopter: your own, up and back down on the pad -----
  await ev(() => { const cb = window.__cb; cb.Time.hour = 11; });
  const hv = await ev(() => { const cb = window.__cb; const v = [...cb.Homes.cars.values()].find(v => v.type === 'privheli'); const [x, z] = v.local(1.9, 0.6); cb.Player.place(x, z, v.h - Math.PI / 2); return v.id; });
  await step(0.4);
  const p1 = await prompt();
  ok('the prompt offers to fly your helicopter', /Fly your Executive Helicopter/.test(p1), p1);
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.list.find(v => v.type === 'privheli'); cb.Game.enterVehicle(v); });
  await step(2.5);
  await ev(() => { const cb = window.__cb; const v = cb.Player.vehicle; if (v && cb.Player.state !== 'car') { cb.Player.state = 'car'; } });
  const y0 = await ev(() => window.__cb.Player.vehicle && window.__cb.Player.vehicle.y);
  await step(5, ['Space']);
  const up = await ev(() => { const v = window.__cb.Player.vehicle; return v ? { y: +v.y.toFixed(1), spool: +v.spool.toFixed(2), st: window.__cb.Player.state } : null; });
  ok('it lifts off', up && up.y > y0 + 4, { y0, up });
  await shot('heli-up');
  for (let i = 0; i < 20; i++) { await step(0.5, ['ShiftLeft']); const og = await ev(() => { const v = window.__cb.Player.vehicle; return v && v.onGround; }); if (og) break; }
  await step(1);
  await ev(() => window.__cb.Game.exitVehicle(true));
  await step(1.5);
  const back = await ev(() => { const cb = window.__cb, v = cb.Vehicles.list.find(v => v.type === 'privheli'), E = cb.EST; return { d: +Math.hypot(v.cx - E.pad.x, v.cz - E.pad.z).toFixed(1), owned: v.owned, stored: !cb.Homes.lastCar, n: cb.Save.d.home.cars.filter(c => c.bay === 'pad').length }; });
  ok('set down on the pad again, still yours', back.owned && back.d < 8 && back.n === 1, back);
  // ----- the tank: your own, no alarm when you drive it out -----
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.list.find(v => v.type === 'tank' && v.owned); cb.Player.place(v.x + 3, v.z, 0); cb.Game.frame(1 / 30); cb.Game.enterVehicle(v); });
  await step(3);
  await ev(() => { const cb = window.__cb; if (cb.Player.vehicle && cb.Player.state !== 'car') cb.Player.state = 'car'; });
  await step(5, ['KeyW']);
  const tk = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { car: v && v.type, z: v && +v.z.toFixed(1), heat: cb.Police.heatLevel, inGarage: v && v.z < cb.EST.garage.z1 }; });
  ok('the tank drives out of the garage and nobody comes for it', tk.car === 'tank' && tk.heat === 0, tk);
  await shot('tank-out');
  await ev(() => window.__cb.Game.exitVehicle(true));
  await step(0.5);
  // ----- the workout: watched -----
  await ev(() => { const cb = window.__cb, E = cb.EST; cb.Player.place(E.gym.x, E.gym.z, -Math.PI / 2); cb.Time.hour = 9; });
  await step(0.4);
  const p2 = await prompt();
  ok('the gym offers a workout', /Work out/.test(p2), p2);
  const s0 = await ev(() => ({ str: window.__cb.Save.d.skills.strength, sta: window.__cb.Save.d.skills.stamina, hr: window.__cb.Time.hour }));
  await press('KeyE');
  await step(1.2);
  const w1 = await ev(() => { const cb = window.__cb, A = cb.Acts.cur; return A ? { st: cb.Player.state, step: A.st && A.st.label, jog: cb.Player.anim.jog, y: +cb.Player.y.toFixed(2) } : null; });
  ok('on the treadmill, running', w1 && w1.st === 'act' && w1.step === 'Treadmill' && w1.jog === 1, w1);
  const p3 = await prompt();
  ok('the prompt says what and how to skip', /Treadmill/.test(p3) && /Skip/.test(p3), p3);
  await step(2);
  await shot('gym-treadmill');
  await step(6.2);
  await step(2.0);
  const w2 = await ev(() => { const cb = window.__cb, A = cb.Acts.cur, J = cb.Player.rig.pts, bb = cb.Estate.barbell.position; const hand = (k) => [J[k * 3], J[k * 3 + 1], J[k * 3 + 2]]; const wl = hand(6), wr = hand(7); return A ? { step: A.st.label, t: +A.t.toFixed(2), bar: [+bb.x.toFixed(2), +bb.y.toFixed(2), +bb.z.toFixed(2)], wl: wl.map(v => +v.toFixed(2)), wr: wr.map(v => +v.toFixed(2)), sh: [+J[2 * 3 + 1].toFixed(2), +J[3 * 3 + 1].toFixed(2)], pel: +J[8 * 3 + 1].toFixed(2) } : null; });
  ok('on the bench, pressing the bar', w2 && w2.step === 'Bench press' && Math.abs(w2.wl[1] - w2.bar[1]) < 0.12 && Math.abs(w2.wr[1] - w2.bar[1]) < 0.12, w2);
  await shot('gym-bench');
  await step(1.0);
  await shot('gym-bench-low');
  await step(7.2);
  await step(2.5);
  // (the bag is a pendulum: it passes through the middle, so take the widest swing over a couple of seconds)
  let w3 = null;
  for (let i = 0; i < 8; i++) {
    const w = await ev(() => { const cb = window.__cb, A = cb.Acts.cur; return A ? { step: A.st.label, guard: cb.Player.anim.guard, swing: +Math.hypot(cb.Estate.bagSw.x, cb.Estate.bagSw.z).toFixed(3), bar: cb.Estate.barbell.position.y.toFixed(2) } : null; });
    if (w && (!w3 || w.swing > w3.swing)) w3 = w;
    await step(0.25);
  }
  ok('at the heavy bag, the bag swinging', w3 && w3.step === 'Heavy bag' && w3.guard === 1 && w3.swing > 0.003, w3);
  await shot('gym-bag');
  await step(7.5);
  const w4 = await ev(() => { const cb = window.__cb; return { act: !!cb.Acts.cur, st: cb.Player.state, str: cb.Save.d.skills.strength, sta: cb.Save.d.skills.stamina, hr: cb.Time.hour, big: cb.HUD.el.big.querySelector('h2').textContent }; });
  ok('done: an hour later, stronger', !w4.act && w4.st === 'foot' && w4.str > s0.str && w4.sta > s0.sta && Math.abs(((w4.hr - s0.hr + 24) % 24) - 1) < 0.1 && /Workout done/.test(w4.big), { s0, w4 });
  // ----- again straight away: a rest first; then skipped -----
  await press('KeyE');
  await step(0.3);
  const rest = await ev(() => !window.__cb.Acts.cur);
  ok('muscles need a rest before the next one', rest);
  await ev(() => { window.__cb.Save.d.home.lastGym = -1e9; });
  const s1 = await ev(() => window.__cb.Save.d.skills.strength);
  await press('KeyE');
  await step(2.5);
  await press('KeyE');
  await step(1.0);
  const sk = await ev(() => { const cb = window.__cb; return { act: !!cb.Acts.cur, st: cb.Player.state, str: cb.Save.d.skills.strength, fade: document.getElementById('fade').style.opacity }; });
  ok('E skips to the end with the same result', !sk.act && sk.st === 'foot' && sk.str > s1, { s1, sk });
  await step(1);
  await shot('after-skip');
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}

// ---------- quick look: the workout stations through the game camera, the helicopter up close ----------
export async function homegym({ ev, shot, step, press }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 10; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  await step(2);
  const Y = await ev(() => window.__cb.EST.y);
  await ev(([Y]) => { const cb = window.__cb; cb.Game.frame(1 / 30); cb.camera.position.set(298.5, Y + 1.9, -141.5); cb.camera.lookAt(307, Y + 1.3, -147.5); cb.camera.updateMatrixWorld(); }, [Y]);
  await shot('heli-side');
  await ev(([Y]) => { const cb = window.__cb; cb.camera.position.set(314, Y + 2.6, -136); cb.camera.lookAt(307, Y + 1.2, -147); cb.camera.updateMatrixWorld(); }, [Y]);
  await shot('heli-front');
  await ev(() => { const cb = window.__cb, E = cb.EST; cb.Player.place(E.gym.x, E.gym.z, -Math.PI / 2); });
  await step(0.3);
  await press('KeyE');
  await step(3);
  await shot('treadmill');
  await step(6.5);
  await shot('bench-unrack');
  await step(1.2);
  await shot('bench-top');
  await step(1.1);
  await shot('bench-low');
  await step(6.9);
  await step(1.6);
  await shot('bag-1');
  await step(0.5);
  await shot('bag-2');
  await step(7);
  await shot('done');
}

// what's drawn inside the garage that shouldn't be: every mesh whose world box reaches into a region of it
export async function homeprobe({ ev, step }) {
  await step(2);
  const r = await ev(() => {
    const cb = window.__cb, T = cb.THREE, out = [];
    const reg = new T.Box3(new T.Vector3(327, 12.1, -222), new T.Vector3(347, 15, -207));
    const bb = new T.Box3();
    cb.scene.traverse(o => {
      if (!o.isMesh || !o.visible) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      if (!bb.intersectsBox(reg)) return;
      const sz = bb.getSize(new T.Vector3());
      out.push({ name: o.name || o.parent && o.parent.name || '', type: o.type, inst: !!o.isInstancedMesh, count: o.count, mat: o.material && (o.material.name || o.material.type), col: o.material && o.material.color && o.material.color.getHexString(), cw: o.material && o.material.colorWrite, size: [sz.x.toFixed(0), sz.y.toFixed(0), sz.z.toFixed(0)], tris: o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3, ud: Object.keys(o.userData || {}).join(',') });
    });
    return out;
  });
  for (const m of r) console.log(JSON.stringify(m));
}

// ---------- upstairs: the stairs up, the upper storey, the roof terrace and the hot tub, and back down ----------
export async function homeup({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const where = () => ev(() => { const P = window.__cb.Player; return { x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), st: P.state }; });
  const cam = async (name, hour, c, l) => {
    await ev(([hour, c, l]) => { const cb = window.__cb; cb.Time.hour = hour; cb.Game.frame(1 / 30); cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [hour, c, l]);
    await shot(name);
  };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 15; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  await step(1);
  const E = await ev(() => { const E = window.__cb.EST; return { UY: E.UY, FY: E.floorY, S: E.stair, U: E.up, T: E.tub }; });
  // ----- up the stairs -----
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z, Math.PI); cb.CameraRig.yaw = 0; }, [264, E.S.zLo + 1.2]);
  await step(0.3);
  await shot('stairs-foot');
  for (let i = 0; i < 12; i++) { await step(0.5, ['KeyW']); const w = await where(); if (w.z < E.S.zHi - 1.2) break; }
  const w1 = await where();
  ok('walked up the stairs to the upper floor', Math.abs(w1.y - E.UY) < 0.15 && w1.z < E.S.zHi, w1);
  await shot('stairs-top');
  // ----- the upper storey -----
  await cam('up-lounge', 15, [262, E.UY + 2.6, -179.5], [242, E.UY + 1.0, -188]);
  await cam('up-bedroom', 15, [266, E.UY + 2.4, -179.5], [282, E.UY + 0.6, -192]);
  await cam('up-from-terrace', 17.5, [226, E.UY + 1.8, -158], [262, E.UY + 2.0, -185]);
  await cam('house-front', 18.2, [300, E.FY + 3, -128], [255, E.UY + 1.5, -175]);
  await cam('roof-tub', 17.0, [204, E.UY + 2.8, -160], [213, E.UY + 0.4, -171]);
  await cam('stair-well', 14.5, [258, E.FY + 1.7, -172], [264, E.FY + 3.5, -186]);
  // ----- the bed upstairs: the spots know which floor you're on -----
  await ev(([x, z, y]) => { window.__cb.Player.place(x, z, 0, y); }, [278, -189.0, E.UY]);
  await step(0.4);
  const p1 = await prompt(), w2 = await where();
  ok('the master bed offers sleep, upstairs', /Sleep/.test(p1) && Math.abs(w2.y - E.UY) < 0.15, { p1, w2 });
  await ev(([x, z]) => { window.__cb.Player.place(x, z, 0); }, [257, -190.4]);
  await step(0.4);
  const p2 = await prompt();
  ok('the bar downstairs still offers a drink', /Pour a drink/.test(p2), p2);
  await ev(([x, z, y]) => { window.__cb.Player.place(x, z, 0, y); }, [257, -190.4, E.UY]);
  await step(0.4);
  const p3 = await prompt();
  ok('but not to someone standing upstairs over it', !/Pour a drink/.test(p3), p3);
  // ----- the cinema -----
  await ev(([y]) => { const cb = window.__cb, C = cb.EST.cinema; cb.Player.place(C.x, C.z, -Math.PI / 2, y); }, [E.UY]);
  await step(0.4);
  const p4 = await prompt();
  await press('KeyE');
  await step(1.2);
  const c1 = await ev(() => { const cb = window.__cb; return { movie: !!cb.Estate.movie, act: cb.Acts.cur && cb.Acts.cur.def.name, seat: cb.Meals.seat && cb.Meals.seat.kind, y: +cb.Player.y.toFixed(2) }; });
  ok('watch a movie: on the sofa, the screen on', /Watch a movie/.test(p4) && c1.movie && c1.seat === 'cinema', { p4, c1 });
  await shot('cinema');
  await press('KeyE');
  await step(0.8);
  const w3 = await where();
  ok('up from the sofa, still upstairs', w3.st === 'foot' && Math.abs(w3.y - E.UY) < 0.15, w3);
  // ----- the hot tub -----
  await ev(([x, z, y]) => { window.__cb.Player.place(x, z, Math.PI, y); }, [E.T.x, E.T.z + E.T.r + 0.7, E.UY]);
  await step(0.4);
  const p5 = await prompt();
  await press('KeyE');
  await step(1.2);
  const t1 = await ev(() => { const cb = window.__cb; return { seat: cb.Meals.seat && cb.Meals.seat.kind, y: +cb.Player.y.toFixed(2) }; });
  ok('into the hot tub', /hot tub/.test(p5) && t1.seat === 'tub', { p5, t1 });
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + 2.5, P.y + 1.8, P.z + 1.5); c.lookAt(P.x, P.y + 0.6, P.z); c.updateMatrixWorld(); });
  await shot('hot-tub');
  await press('KeyE');
  await step(0.8);
  const w4 = await where();
  ok('out of the tub, on the terrace', w4.st === 'foot' && Math.abs(w4.y - E.UY) < 0.15, w4);
  // ----- back down the stairs -----
  await ev(([x, z, y]) => { const cb = window.__cb; cb.Player.place(x, z, 0, y); cb.CameraRig.yaw = Math.PI; }, [264, E.S.zHi - 1.0, E.UY]);
  await step(0.3);
  for (let i = 0; i < 12; i++) { await step(0.5, ['KeyW']); const w = await where(); if (w.z > E.S.zLo + 0.8) break; }
  const w5 = await where();
  ok('walked back down to the ground floor', Math.abs(w5.y - E.FY) < 0.15 && w5.z > E.S.zLo, w5);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
