// Playtest scenarios driven by test/play.mjs
export async function smoke({ ev, shot, step, press, state, tp }) {
  await step(1.5, ['KeyW']);
  await state('walked');
  await shot('walked');
  // walk to the starter car and get in
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.nearestEnterable(cb.Player.x, cb.Player.z, 40); cb.Player.place(v.x + Math.cos(v.h) * 2.4, v.z - Math.sin(v.h) * 2.4, v.h); });
  await press('KeyF');
  await step(1.5);
  await state('entered');
  await shot('in-car');
  for (let i = 0; i < 4; i++) { await step(1, ['KeyW']); await state('drive ' + i); }
  await shot('driving');
  await step(1.0, ['KeyW', 'KeyD']);
  await state('turn right');
  await step(1.5, ['KeyW']);
  await state('after turn');
  await shot('after-turn');
  await step(1.2, ['KeyW', 'Space', 'KeyA']);
  await state('handbrake');
  await shot('drift');
  await step(2, ['KeyS']);
  await state('braked');
  await press('KeyF');
  await step(1);
  await state('exited');
  await shot('exited');
}

export async function mission0({ ev, shot, step, press, state, tp }) {
  await step(2.5);
  await state('mission start');
  await shot('mission-sign');
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.nearestEnterable(cb.Player.x, cb.Player.z, 40); cb.Player.place(v.x + Math.cos(v.h) * 2.4, v.z - Math.sin(v.h) * 2.4, v.h); });
  await press('KeyF');
  await step(1.5);
  await state('in car');
  await shot('gps');
  // drive to the garage by teleporting near it, then stop
  const g = await ev(() => window.__cb.City.places.garage);
  await tp(g.x, g.z + 3, Math.PI);
  await step(1.0);
  await state('at garage');
  await step(3);
  await state('after');
  await shot('job-done');
}

export async function chase({ ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.nearestEnterable(cb.Player.x, cb.Player.z, 40); cb.Player.place(v.x + Math.cos(v.h) * 2.4, v.z - Math.sin(v.h) * 2.4, v.h); });
  await press('KeyF');
  await step(1);
  await ev(() => window.__cb.Police.setHeat(3));
  for (let i = 0; i < 8; i++) { await step(1.5, i % 3 === 2 ? ['KeyW', 'KeyA'] : ['KeyW']); await state('chase ' + i); }
  await shot('chase');
  // stop and see if they box us in
  await step(6, ['KeyS']);
  await state('stopped');
  await shot('stopped');
  await step(4);
  await state('later');
  await shot('cuffed?');
}

export async function night({ ev, shot, step, state }) {
  await ev(() => { window.__cb.Time.hour = 22.5; });
  await step(0.2);
  await shot('night-street');
  await ev(() => { const cb = window.__cb; cb.CameraRig.mode = 1; cb.CameraRig.pitch = 0.45; });
  await step(0.3);
  await shot('night-wide');
  await ev(() => { window.__cb.Time.hour = 12.5; });
  await step(0.2);
  await shot('noon');
  await ev(() => { window.__cb.Time.hour = 19.2; });
  await step(0.2);
  await shot('sunset');
}

export async function tour({ ev, shot, step, state, tp }) {
  const spots = [
    ['downtown', 8 * 80 - 10, 4 * 80 + 3.2, Math.PI / 2],
    ['park', 5 * 80 - 30, 5 * 80 - 20, Math.PI / 2],
    ['beach', 3 * 80, 12 * 80 + 25, Math.PI / 2],
    ['docks', 12 * 80 + 40, 9 * 80 + 3.2, Math.PI / 2],
    ['northridge', 6 * 80 + 40, 1 * 80 + 3.2, Math.PI / 2],
    ['ironworks', 1 * 80 + 3.2, 7 * 80, 0],
    ['jetty', 869, 1040, 0],
  ];
  for (const [n, x, z, h] of spots) { await tp(x, z, h); await step(0.6); await state(n); await shot(n); }
}

export async function mobile({ ev, shot, step, state }) {
  await step(1);
  await shot('mobile-foot');
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.nearestEnterable(cb.Player.x, cb.Player.z, 40); cb.Player.place(v.x + Math.cos(v.h) * 2.4, v.z - Math.sin(v.h) * 2.4, v.h); cb.Game.tryEnter(); });
  await step(1.5);
  await state('mobile car');
  await shot('mobile-car');
}

export async function jump({ ev, shot, step, state, tp }) {
  // line up behind the park ramp and floor it
  const r = await ev(() => window.__cb.City.ramps.find(r => r.id === 'park'));
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.spawn('sports', 0, 0, 0); cb.Game.enterVehicle(v); });
  await tp(r.x - Math.sin(r.h) * 60, r.z - Math.cos(r.h) * 60, r.h);
  for (let i = 0; i < 6; i++) { await step(0.5, ['KeyW']); await state('run ' + i); }
  await shot('air');
  await step(2, ['KeyW']);
  await state('landed');
  await shot('landed');
}

export async function pools({ ev, shot, step, state }) {
  await ev(() => { window.__cb.Time.hour = 23; });
  await step(0.3);
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = () => {}; cb.camera.position.set(cb.Player.x - 30, 35, cb.Player.z + 25); cb.camera.lookAt(cb.Player.x, 0, cb.Player.z); });
  await shot('pools-above');
  const info = await ev(() => { const cb = window.__cb; const m = cb.scene.children.find(o => o.isInstancedMesh && o.material.blending === 2); return { found: !!m, count: m && m.count, opacity: m && m.material.opacity, visible: m && m.visible, color: m && m.material.color.getHexString() }; });
  console.log('pool mesh', JSON.stringify(info));
}

// drive the story through with shortcuts to check every step's logic
export async function finale(a) { return story(a, 4); }
export async function story({ ev, shot, step, press, state, tp }, startAt = 1) {
  await ev((n) => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Save.d.story = n; cb.Missions.refreshGivers(); }, startAt);
  const pier = await ev(() => window.__cb.City.places.pier);
  const juno = await ev(() => window.__cb.City.places.juno);
  if (startAt === 1) {
  await step(0.5);
  const g = await ev(() => { const d = window.__cb.City.places.garage; return { x: d.x, z: d.z - 5 }; });
  await tp(g.x, g.z, 0);
  await step(1);
  await state('repo start');
  await step(1);
  const car = await ev(() => { const m = window.__cb.Missions.active; return m && m.target ? { x: m.target.x, z: m.target.z, h: m.target.h } : null; });
  console.log('target', JSON.stringify(car));
  await tp(car.x + Math.cos(car.h) * 2.4, car.z - Math.sin(car.h) * 2.4, car.h);
  await press('KeyF');
  await step(2);
  await state('stole vireo');
  await shot('vireo');
  await ev(() => window.__cb.Police.reset());
  await step(0.5);
  await state('heat cleared');
  const gar = await ev(() => window.__cb.City.places.garage);
  await tp(gar.x, gar.z + 2, Math.PI);
  await step(2);
  await state('delivered');
  await step(6);
  await state('repo done');
  // mission 2: Ivo
  const ivo = await ev(() => window.__cb.City.places.ivo);
  await tp(ivo.x, ivo.z, Math.PI / 2);
  await step(2);
  await state('ivo start');
  const van = await ev(() => { const m = window.__cb.Missions.active; return m && m.target ? { x: m.target.x, z: m.target.z, h: m.target.h } : null; });
  await tp(van.x + Math.cos(van.h) * 2.6, van.z - Math.sin(van.h) * 2.6, van.h);
  await press('KeyF');
  await step(2);
  await state('in van');
  await shot('cargo');
  await tp(pier.x, pier.z + 2, 0);
  await step(2);
  await state('fragile done');
  await step(5);
  // mission 3: Juno scrap
  await ev(() => { const cb = window.__cb; if (cb.Player.vehicle) cb.Game.exitVehicle(true); });
  await tp(juno.x, juno.z, Math.PI / 2);
  await step(2);
  await state('scrap start');
  const tgt = await ev(() => { const m = window.__cb.Missions.active; return m && m.target ? { x: m.target.x, z: m.target.z } : null; });
  console.log('scrap target', JSON.stringify(tgt));
  await tp(tgt.x - 30, tgt.z, Math.PI / 2);
  await step(3);
  await state('flee?');
  await ev(() => { const m = window.__cb.Missions.active; m.target.damage(5000, null); });
  await step(7);
  await state('scrap done');
  await shot('scrap');
  }
  // mission 4: finale
  await tp(juno.x, juno.z, Math.PI / 2);
  await step(2);
  await state('finale start');
  await ev((j) => { const cb = window.__cb; const v = cb.Vehicles.spawn('muscle', j.x + 0, j.z - 3.5, Math.PI / 2); cb.Game.enterVehicle(v); }, juno);
  await step(1);
  await ev(() => { const cb = window.__cb; const pl = cb.City.places.juno; const v = cb.Player.vehicle; v.x = pl.x + 3; v.z = pl.z - 4; v.vx = v.vz = 0; });
  await step(4);
  await state('juno pickup');
  const jw = await ev(() => window.__cb.City.places.jewel);
  await tp(jw.x - 3, jw.z, 0);
  await step(2);
  await state('at jewelers');
  await step(16);
  await state('after wait');
  await step(4);
  await state('juno back?');
  await ev(() => window.__cb.Police.reset());
  await step(1);
  await tp(pier.x, pier.z + 2, 0);
  await step(3);
  await state('finale');
  await step(3);
  await shot('finale');
}

export async function jobs({ ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Save.d.story = 1; cb.Missions.refreshGivers(); const v = cb.Vehicles.spawn('taxi', cb.Player.x + 3, cb.Player.z, Math.PI / 2); cb.Game.enterVehicle(v); });
  await step(1);
  await press('KeyT');
  await step(1);
  await state('taxi on');
  const fare = await ev(() => { const j = window.__cb.Missions.job; return j && j.fare ? { x: j.fare.x, z: j.fare.z } : null; });
  console.log('fare at', JSON.stringify(fare));
  await tp(fare.x + 4, fare.z, 0);
  await step(4);
  await state('boarding');
  const dest = await ev(() => { const j = window.__cb.Missions.job; return j && j.dest ? { x: j.dest.x, z: j.dest.z } : null; });
  console.log('dest', JSON.stringify(dest));
  if (dest) { await tp(dest.x + 3, dest.z, 0); await step(2); }
  await state('fare paid?');
  await shot('taxi');
  await press('KeyT');
  await step(1);
  await state('taxi off');
  // courier
  const c = await ev(() => window.__cb.City.places.courier);
  await ev(() => { const cb = window.__cb; if (cb.Player.vehicle) cb.Game.exitVehicle(true); });
  await tp(c.x, c.z, Math.PI / 2);
  await step(2);
  await state('courier');
  for (let i = 0; i < 3; i++) {
    const o = await ev(() => { const j = window.__cb.Missions.job; return j && j.obj ? { x: j.obj.x, z: j.obj.z } : null; });
    if (!o) break;
    await tp(o.x, o.z, 0);
    await step(1);
    await state('drop ' + i);
  }
  await step(3);
  // race
  const r0 = await ev(() => { const r = window.__cb.City.races[0]; return { x: r.nodes[0][0] * 80 + 3.2, z: r.nodes[0][1] * 80 + 3.2 }; });
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.spawn('sports', 0, 0, 0); cb.Game.enterVehicle(v); });
  await tp(r0.x, r0.z, Math.PI / 2);
  await step(1);
  await state('race start');
  await step(4);
  await state('race go');
  await shot('race');
  for (let i = 0; i < 12; i++) {
    const o = await ev(() => { const j = window.__cb.Missions.job; return j && j.obj ? { x: j.obj.x, z: j.obj.z } : null; });
    if (!o) break;
    await tp(o.x, o.z, 0);
    await step(0.4);
  }
  await state('race end');
  await step(2);
  await shot('race-end');
  // export to Dee
  const g = await ev(() => window.__cb.City.places.garage);
  await ev(() => { const cb = window.__cb; const want = cb.Save.d.exportWanted; if (cb.Player.vehicle) cb.Game.exitVehicle(true); const v = cb.Vehicles.spawn(want, 0, 0, 0); cb.Game.enterVehicle(v); });
  await tp(g.x - 12, g.z + 4, 0);
  await step(1.5);
  await state('export');
  // shop
  await ev(() => { const cb = window.__cb; if (cb.Player.vehicle) cb.Game.exitVehicle(true); });
  await tp(g.x + 12, g.z - 2, 0);
  await step(1);
  await shot('shop');
  console.log('shop open', await ev(() => window.__cb.HUD.shopOpen));
}

export async function junodbg({ ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Save.d.story = 4; cb.Missions.refreshGivers(); });
  const juno = await ev(() => window.__cb.City.places.juno);
  await tp(juno.x, juno.z, Math.PI / 2);
  await step(2);
  await ev((j) => { const cb = window.__cb; const v = cb.Vehicles.spawn('muscle', j.x, j.z - 3.5, Math.PI / 2); cb.Game.enterVehicle(v); v.x = j.x + 3; v.z = j.z - 4; }, juno);
  await step(4);
  const jw = await ev(() => window.__cb.City.places.jewel);
  await tp(jw.x - 3, jw.z, 0);
  await step(2);
  // skip the wait
  await ev(() => { const m = window.__cb.Missions.active; if (m.s.t === 'wait') m.st.left = 0.01; });
  for (let i = 0; i < 10; i++) {
    await step(0.5);
    const j = await ev(() => { const m = window.__cb.Missions.active; const p = m && m.juno; const v = window.__cb.Player.vehicle; return { step: m && m.step, t: m && m.s.t, juno: p ? { x: p.x.toFixed(1), z: p.z.toFixed(1), st: p.state, rem: !!p.removed, tg: p.target && [p.target.x.toFixed(1), p.target.z.toFixed(1), p.target.then] } : null, car: v && [v.x.toFixed(1), v.z.toFixed(1), v.speed.toFixed(2)] }; });
    console.log(JSON.stringify(j));
  }
  await shot('juno');
}

export async function menus({ page, ev, shot, step, press, state }) {
  await step(1);
  await ev(() => { window.__cb.Game.openMap(); });
  await page.waitForTimeout(300);
  await shot('map');
  await ev(() => { window.__cb.Game.closeMap(); window.__cb.Game.pause(); });
  await page.waitForTimeout(300);
  await shot('pause');
  await page.click('#helpBtn');
  await page.waitForTimeout(200);
  await shot('pause-help');
  await ev(() => { window.__cb.Game.resume(); });
}

export async function perf({ ev, step, state, tp }) {
  await tp(8 * 80 + 3.2, 4 * 80 + 40, 0);
  await step(6);
  await state('downtown busy');
  const r = await ev(() => {
    const cb = window.__cb; const t = []; 
    for (let i = 0; i < 240; i++) { const t0 = performance.now(); cb.Game.frame(1 / 60); t.push(performance.now() - t0); }
    t.sort((a, b) => a - b);
    const avg = t.reduce((a, b) => a + b, 0) / t.length;
    const parts = {};
    const time = (name, fn) => { const t0 = performance.now(); for (let i = 0; i < 60; i++) fn(); parts[name] = ((performance.now() - t0) / 60).toFixed(2); };
    time('traffic', () => cb.Traffic.update(1 / 60));
    time('vehicles', () => cb.Vehicles.update(1 / 60));
    time('peds', () => cb.Peds.update(1 / 60));
    time('police', () => cb.Police.update(1 / 60));
    time('hud', () => cb.HUD.update(1 / 60));
    time('camera', () => cb.CameraRig.update(1 / 60));
    time('fx', () => cb.FX.update(1 / 60));
    time('missions', () => cb.Missions.update(1 / 60));
    return { avg: avg.toFixed(2), p50: t[120].toFixed(2), p95: t[228].toFixed(2), max: t[239].toFixed(2), parts, cars: cb.Vehicles.list.length, peds: cb.Peds.list.length };
  });
  console.log('frame ms', JSON.stringify(r));
  const g = await ev(() => { const cb = window.__cb; const gl = cb.renderer.getContext(); cb.renderer.render(cb.scene, cb.camera); gl.finish(); const t0 = performance.now(); for (let i = 0; i < 3; i++) { cb.renderer.render(cb.scene, cb.camera); gl.finish(); } return { ms: ((performance.now() - t0) / 3).toFixed(1), calls: cb.renderer.info.render.calls, tris: cb.renderer.info.render.triangles, programs: cb.renderer.info.programs.length, geos: cb.renderer.info.memory.geometries, tex: cb.renderer.info.memory.textures }; });
  console.log('render (swiftshader)', JSON.stringify(g));
}

export async function busted({ ev, shot, step, state }) {
  await ev(() => window.__cb.Police.setHeat(2));
  for (let i = 0; i < 12; i++) { await step(1.5); const s = await state('wait ' + i); if (s.st !== 'foot' && i > 3) break; }
  await shot('foot-cops');
  await step(6);
  await state('after');
  await shot('after');
}

export async function nightdrive({ ev, shot, step, press, state, tp }) {
  await ev(() => { window.__cb.Time.hour = 22.3; });
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.spawn('muscle', cb.Player.x + 3, cb.Player.z - 2, Math.PI / 2); cb.Game.enterVehicle(v); });
  await tp(6 * 80 + 3.2, 4 * 80 + 60, Math.PI);
  await step(2.5, ['KeyW']);
  await shot('night-drive');
  await tp(8 * 80 - 3.2, 6 * 80 + 40, 0);
  await step(2, ['KeyW']);
  await shot('night-downtown');
}

export async function trafficstats({ ev, shot, step, state, tp }) {
  await tp(6 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { window.__cb.Player.health = 1e9; });
  for (let k = 0; k < 4; k++) {
    await step(15);
    const s = await ev(() => {
      const cb = window.__cb; const L = cb.Vehicles.list.filter(v => v.ai && v.ai.mode === 'traffic');
      const hp = L.map(v => v.health);
      return {
        n: L.length, avgHp: (hp.reduce((a, b) => a + b, 0) / (hp.length || 1)) | 0, damaged: hp.filter(h => h < 900).length, dead: cb.Vehicles.list.filter(v => v.dead).length,
        stuck: L.filter(v => v.ai.stuckCount > 0).length, off: L.filter(v => v.ai.off > 6).length, slow: L.filter(v => v.speed < 0.5).length,
        avgSpeed: (L.reduce((a, v) => a + v.speed, 0) / (L.length || 1)).toFixed(1),
        peds: cb.Peds.list.length, pedsInBldg: cb.Peds.list.filter(p => { for (const b of cb.City.bldg) if (p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) return true; return false; }).length,
        pedsDown: cb.Peds.list.filter(p => p.state === 'down' || p.state === 'fly').length,
      };
    });
    console.log('t+' + (k + 1) * 15 + 's', JSON.stringify(s));
  }
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = () => {}; cb.camera.position.set(6 * 80 + 40, 60, 6 * 80 + 60); cb.camera.lookAt(6 * 80, 0, 6 * 80); });
  await shot('traffic-overview');
}

export async function radio({ page, ev, step, press, state }) {
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.spawn('sedan', cb.Player.x + 3, cb.Player.z - 2, Math.PI / 2); cb.Game.enterVehicle(v); });
  await step(0.5);
  for (const st of [1, 2, 0, 1]) {
    await ev((st) => { window.__cb.Save.d.settings.station = st; }, st);
    for (let i = 0; i < 6; i++) { await step(0.5, ['KeyW']); await page.waitForTimeout(150); }
    const a = await ev(() => { const A = window.__cb.Audio; return { ready: A.ready, state: A.ctx && A.ctx.state, t: A.ctx && A.ctx.currentTime.toFixed(2), next: A.rad && A.rad.next.toFixed(2), station: A.rad && A.rad.station }; });
    console.log('station', st, JSON.stringify(a));
  }
  await press('KeyR');
  await step(0.3);
  console.log('radio label', await ev(() => document.getElementById('radio').textContent));
}

export async function persist({ page, ev, step, state }) {
  await ev(() => { const cb = window.__cb; cb.Game.addCash(1234); cb.Save.d.story = 2; cb.Save.write(); });
  await page.reload();
  await page.waitForFunction(() => window.__cbReady === true, null, { timeout: 90000 });
  const s = await ev(() => ({ cash: window.__cb.Save.d.cash, story: window.__cb.Save.d.story, btn: document.getElementById('playBtn').textContent }));
  console.log('after reload', JSON.stringify(s));
  // the title screen renders the whole city every frame: headless software GL needs a while for one, long enough that
  // the button never holds still for the click. Frames by hand from here.
  await ev(() => { window.__cbManual = true; });
  await page.click('#howBtn', { timeout: 90000 });
  await page.waitForTimeout(300);
  await ev(() => { window.__cb.draw(); });
  await page.screenshot({ path: '/tmp/claude-0/shots/persist/title-how.png', timeout: 120000 });
  await ev(() => { localStorage.clear(); });
}

// ----- realism pass -----
const sideShot = async (ev, shot, name, other = '__foe', d = 3.4) => {
  await ev(([other, d]) => {
    const cb = window.__cb, P = cb.Player, f = window[other] || P;
    const mx = (P.x + f.x) / 2, mz = (P.z + f.z) / 2, dx = f.x - P.x, dz = f.z - P.z, l = Math.hypot(dx, dz) || 1;
    cb.camera.position.set(mx - dz / l * d, 1.45, mz + dx / l * d); cb.camera.lookAt(mx, 0.95, mz);
  }, [other, d]);
  await shot(name);
};
export async function fight({ ev, shot, step, press, state }) {
  await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const x = P.x + Math.sin(P.h) * 1.5, z = P.z + Math.cos(P.h) * 1.5;
    const p = cb.Peds.spawnAt(x, z, { h: P.h + Math.PI });
    p.state = 'idle'; p.timer = 99; p.tough = true; p.maxHp = p.hp = 95; window.__foe = p;
    cb.CameraRig.yaw = P.h + Math.PI * 0.72; cb.CameraRig.lookT = 0;
  });
  await step(0.4);
  await shot('squared-up');
  await press('KeyJ'); await step(0.07); await sideShot(ev, shot, 'jab');
  await step(0.25);
  await press('KeyJ'); await step(0.1); await sideShot(ev, shot, 'cross');
  await step(0.3);
  await press('KeyJ'); await step(0.14); await sideShot(ev, shot, 'hook');
  await step(0.4);
  await press('KeyQ'); await step(0.27); await sideShot(ev, shot, 'kick');
  console.log('foe', JSON.stringify(await ev(() => { const f = window.__foe; return { hp: f.hp, state: f.state, guard: +f.anim.guard.toFixed(2) }; })));
  await step(1.6);
  await shot('foe-fights-back');
  console.log('player hp', await ev(() => window.__cb.Player.health));
  for (let i = 0; i < 6; i++) { await step(0.35, ['KeyK']); }
  console.log('after blocking hp', await ev(() => window.__cb.Player.health));
  for (let i = 0; i < 14; i++) { await press(i % 4 === 3 ? 'KeyQ' : 'KeyJ'); await step(0.28); }
  await state('after combo');
  console.log('foe', JSON.stringify(await ev(() => { const f = window.__foe; return { hp: f.hp, state: f.state, rag: f.rag }; })));
  await shot('ko');
  await sideShot(ev, shot, 'ko-side');
  await step(2.5);
  await shot('ko-settled');
  await step(9);
  console.log('foe later', JSON.stringify(await ev(() => { const f = window.__foe; return { hp: f.hp, state: f.state, rag: f.rag, removed: f.removed }; })));
  await shot('foe-up');
}

export async function carjack({ ev, shot, step, press, state }) {
  await step(4);
  const ok = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const v = cb.Vehicles.list.filter(v => v.ai && v.ai.mode === 'traffic' && !v.dead).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
    if (!v) return false;
    v.vx = v.vz = 0; v.ai.hold = 6;
    for (const o of [...cb.Vehicles.list]) if (o !== v && Math.hypot(o.x - v.x, o.z - v.z) < 70) o.remove();
    cb.Traffic.target = () => 0;
    const [x, z] = v.local(v.t.Wd / 2 + 2.2, -0.5);
    P.place(x, z, v.h - Math.PI / 2);
    cb.CameraRig.yaw = v.h + Math.PI * 0.8; cb.CameraRig.lookT = 0;
    window.__jv = v; return v.t.name;
  });
  console.log('target car', ok);
  await step(0.2);
  await shot('beside-car');
  await press('KeyF');
  await step(0.55); await shot('door-open');
  await step(0.35); await shot('pull-out');
  await step(0.9); await state('jacked'); await shot('jacked');
  await step(1.5); await shot('victim');
  console.log('heat', await ev(() => window.__cb.Police.heatLevel));
  await ev(() => window.__cb.Police.reset());
  for (let i = 0; i < 3; i++) { await step(1, ['KeyW']); await state('drive ' + i); }
  await shot('driving-off');
  await step(2.5, ['KeyS']);
  await step(1.0);
  await state('stopped');
  await press('KeyF');
  await step(0.3); await shot('exit-door');
  await step(0.6); await shot('exit-out');
  await step(1); await state('out'); await shot('out');
}
export async function fightdbg({ ev, shot, step, press, state }) {
  await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const x = P.x + Math.sin(P.h) * 1.5, z = P.z + Math.cos(P.h) * 1.5;
    const p = cb.Peds.spawnAt(x, z, { h: P.h + Math.PI });
    p.state = 'idle'; p.timer = 99; p.tough = true; p.maxHp = p.hp = 95; window.__foe = p;
  });
  await press('KeyJ');
  for (let i = 0; i < 30; i++) {
    await step(0.1);
    console.log(JSON.stringify(await ev(() => { const f = window.__foe, P = window.__cb.Player; return { st: f.state, hp: f.hp | 0, stun: +f.stun.toFixed(2), cool: +f.atkCool.toFixed(2), d: +Math.hypot(f.x - P.x, f.z - P.z).toFixed(2), atk: f.anim.atk ? f.anim.atkName + '@' + f.anim.atkT.toFixed(2) : null, blk: +f.blocking.toFixed(2), php: P.health | 0, aggro: f.aggro | 0, fr: f.anim.freeze }; })));
  }
}
export async function people({ ev, shot, step, state }) {
  await step(6);
  await state('crowd');
  // follow a walker with a side camera
  for (const [i, sp] of [[0, 'walk'], [1, 'walk']]) {
    const ok = await ev(() => { const cb = window.__cb; const p = cb.Peds.list.find(p => p.state === 'walk' && !p.rag); window.__foe = p; return !!p; });
    if (!ok) break;
    await step(0.3);
    await ev(() => { const cb = window.__cb, p = window.__foe; const fx = Math.sin(p.h), fz = Math.cos(p.h); cb.camera.position.set(p.x + fz * 3.2 + fx * 1.2, 1.3, p.z - fx * 3.2 + fz * 1.2); cb.camera.lookAt(p.x, 0.9, p.z); });
    await shot('walker-' + i);
  }
  // scare everyone: runners
  await ev(() => { const cb = window.__cb; cb.Peds.scare(cb.Player.x, cb.Player.z, 60, 6); });
  await step(0.6);
  await ev(() => { const cb = window.__cb; const p = cb.Peds.list.find(p => p.state === 'flee' && !p.rag); window.__foe = p; });
  await ev(() => { const cb = window.__cb, p = window.__foe; if (!p) return; const fx = Math.sin(p.h), fz = Math.cos(p.h); cb.camera.position.set(p.x + fz * 3.5 + fx * 2, 1.3, p.z - fx * 3.5 + fz * 2); cb.camera.lookAt(p.x, 0.9, p.z); });
  await shot('runner');
  // player run/sprint and idle
  await step(1.2, ['KeyW', 'ShiftLeft']);
  await ev(() => { const cb = window.__cb, p = cb.Player; const fx = Math.sin(p.h), fz = Math.cos(p.h); cb.camera.position.set(p.x + fz * 3.6, 1.4, p.z - fx * 3.6); cb.camera.lookAt(p.x, 0.95, p.z); });
  await shot('player-sprint');
  await step(1.5);
  await ev(() => { const cb = window.__cb, p = cb.Player; const fx = Math.sin(p.h), fz = Math.cos(p.h); cb.camera.position.set(p.x + fz * 2.4 + fx * 2.2, 1.5, p.z - fx * 2.4 + fz * 2.2); cb.camera.lookAt(p.x, 1.0, p.z); });
  await shot('player-idle');
  // a car hits a pedestrian
  await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const p = cb.Peds.spawnAt(P.x + 30, P.z, { h: 0 }); p.state = 'idle'; p.timer = 99; window.__foe = p;
    const v = cb.Vehicles.spawn('sedan', P.x + 30 - 25, P.z, Math.PI / 2); v.vx = 15; v.throttle = 0; window.__hv = v;
  });
  await step(1.55);
  await ev(() => { const cb = window.__cb, p = window.__foe; cb.camera.position.set(p.x - 2, 2.2, p.z + 7); cb.camera.lookAt(p.x, 0.8, p.z); });
  await shot('car-hit-1');
  await step(0.25);
  await ev(() => { const cb = window.__cb, p = window.__foe; cb.camera.position.set(p.x - 2, 2.2, p.z + 7); cb.camera.lookAt(p.x, 0.8, p.z); });
  await shot('car-hit-2');
  await step(2.5);
  await ev(() => { const cb = window.__cb, p = window.__foe; cb.camera.position.set(p.x - 2, 2.2, p.z + 6); cb.camera.lookAt(p.x, 0.4, p.z); });
  await shot('car-hit-3');
  console.log('ped', JSON.stringify(await ev(() => { const p = window.__foe; return { st: p.state, hp: p.hp | 0, rag: p.rag }; })));
}
export async function chasedbg({ ev, shot, step, press, state }) {
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.nearestEnterable(cb.Player.x, cb.Player.z, 40); cb.Game.enterVehicle(v); });
  await step(0.5);
  await ev(() => window.__cb.Police.setHeat(3));
  for (let i = 0; i < 16; i++) {
    await step(1);
    console.log(JSON.stringify(await ev(() => { const cb = window.__cb, P = cb.Player; return cb.Police.units().map(v => ({ d: Math.hypot(v.x - P.x, v.z - P.z) | 0, sp: (v.speed * 3.6) | 0, thr: +v.throttle.toFixed(2), st: +v.steer.toFixed(2), g: v.gear, rpm: v.rpm | 0, los: v.ai.los, rev: +(v.ai.rev || 0).toFixed(1), stuck: +(v.ai.stuck || 0).toFixed(1), n: v.ai.stuckN || 0, hb: v.handbrake, path: !!v.ai.path, asleep: v.asleep })); })));
  }
  await shot('units');
}
export async function chasedbg2({ ev, shot, step, press, state }) {
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.nearestEnterable(cb.Player.x, cb.Player.z, 40); cb.Game.enterVehicle(v); });
  await step(1);
  await ev(() => window.__cb.Police.setHeat(3));
  for (let i = 0; i < 8; i++) { await step(1.5, i % 3 === 2 ? ['KeyW', 'KeyA'] : ['KeyW']); }
  for (let i = 0; i < 10; i++) {
    await step(1, i < 6 ? ['KeyS'] : []);
    console.log(JSON.stringify(await ev(() => { const cb = window.__cb, P = cb.Player, v = P.vehicle; return { me: { sp: (v.speed * 3.6) | 0, fwd: (v.fwd * 3.6) | 0, g: v.gear, thr: v.throttle, hb: v.handbrake }, arrest: +cb.Police.arrest.toFixed(2), units: cb.Police.units().map(u => ({ d: Math.hypot(u.x - P.x, u.z - P.z) | 0, sp: (u.speed * 3.6) | 0 })) }; })));
  }
}
export async function getup({ ev, shot, step, state }) {
  const cam = async (name, d = 3.2) => { await ev((d) => { const cb = window.__cb, P = cb.Player; cb.camera.position.set(P.x + d * 0.8, 1.6, P.z + d * 0.6); cb.camera.lookAt(P.x, 0.5, P.z); }, d); await shot(name); };
  await ev(() => { const cb = window.__cb; cb.Player.knock(3, 1, 2.5); });
  await step(0.3); await cam('flying');
  for (let i = 0; i < 12; i++) { await step(0.25); const s = await ev(() => window.__cb.Player.state); if (s === 'getup') break; }
  await cam('getup-0');
  await step(0.45); await cam('getup-1');
  await step(0.45); await cam('getup-2');
  await step(0.45); await cam('getup-3');
  await step(0.6); await cam('stood');
  await state('after');
  // and a forward fall
  await ev(() => { const cb = window.__cb, P = cb.Player; P.knock(Math.sin(P.h) * 5, Math.cos(P.h) * 5, 1); P.rd.push(10, Math.sin(P.h) * 6, 0, Math.cos(P.h) * 6); });
  for (let i = 0; i < 16; i++) { await step(0.25); const s = await ev(() => window.__cb.Player.state); if (s === 'getup') break; }
  console.log('facing', await ev(() => window.__cb.Player.anim.clip && window.__cb.Player.anim.clip.dur));
  await cam('front-0');
  await step(0.5); await cam('front-1');
  await step(0.5); await cam('front-2');
  await step(0.8); await cam('front-3');
}
export async function beauty({ ev, shot, step, state }) {
  await step(5);
  const carShot = async (name, hour) => {
    await ev((hour) => { window.__cb.Time.hour = hour; }, hour);
    await step(0.3);
    await ev(() => {
      const cb = window.__cb, P = cb.Player;
      const v = cb.Vehicles.list.filter(v => !v.dead).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
      const fx = Math.sin(v.h), fz = Math.cos(v.h);
      cb.camera.position.set(v.cx + fx * 4.2 + fz * 3.4, 1.55, v.cz + fz * 4.2 - fx * 3.4); cb.camera.lookAt(v.cx, 0.8, v.cz);
    });
    await shot(name);
  };
  await carShot('car-noon', 13);
  await carShot('car-sunset', 18.9);
  await carShot('car-night', 22.5);
  await ev(() => { window.__cb.Time.hour = 14; });
  await step(0.3);
  await ev(() => { const cb = window.__cb; cb.camera.position.set(8 * 80 + 4, 3, 4 * 80 + 60); cb.camera.lookAt(8 * 80 + 40, 40, 4 * 80 - 40); });
  await shot('towers');
}

// ---------------- guns ----------------
const giveAll = (ev) => ev(() => { const cb = window.__cb; for (const k of ['pistol', 'smg', 'shotgun', 'rifle', 'marksman']) cb.Arsenal.give(k, 200); cb.Arsenal.give('grenade', 6); cb.Player.armor = 100; });
const faceTo = (ev, x, z) => ev(([x, z]) => { const cb = window.__cb, P = cb.Player; const h = Math.atan2(x - P.x, z - P.z); P.h = h; cb.CameraRig.yaw = h + Math.PI; cb.CameraRig.pitch = 0.12; }, [x, z]);
const gunState = (ev, label) => ev((label) => {
  const cb = window.__cb, P = cb.Player, A = cb.Arsenal;
  const s = { w: A.cur, mag: A.mag[A.cur], ammo: A.armed ? A.ammo(A.cur) : null, aimW: +(P.aimW || 0).toFixed(2), rel: +(P.reloadT || 0).toFixed(2), hp: P.health | 0, ar: P.armor | 0, heat: cb.Police.heatLevel,
    dead: cb.Peds.list.filter(p => p.dead).length, hostile: cb.Peds.list.filter(p => p.hostile && !p.dead).length, st: P.state, kills: cb.Save.d.stats.kills || 0 };
  return label + ' ' + JSON.stringify(s);
}, label).then(t => console.log(t));

export async function guns({ ev, shot, step, press, state, tp }) {
  await giveAll(ev);
  // an open stretch of sidewalk in the Old Quarter
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 13; });
  await step(0.3);
  // a few people standing ahead
  await ev(() => { const cb = window.__cb, P = cb.Player; for (let i = 0; i < 3; i++) { const p = cb.Peds.spawnAt(P.x + 9 + i * 2.5, P.z + (i - 1) * 1.6, { state: 'idle' }); p.state = 'idle'; p.timer = 99; } });
  await ev(() => window.__cb.Arsenal.select('pistol'));
  await step(0.4);
  await shot('pistol-low');
  await faceTo(ev, (4 * 80 + 40) + 9, 6 * 80 + 9.2);
  await step(0.6, ['KeyK']);
  await gunState(ev, 'aiming');
  await shot('pistol-aim');
  for (let i = 0; i < 4; i++) { await page_press_hold(ev, step, press); }
  await gunState(ev, 'after pistol');
  await shot('pistol-fired');
  for (const w of ['smg', 'shotgun', 'rifle', 'marksman']) {
    await ev((w) => window.__cb.Arsenal.select(w), w);
    await step(0.5);
    await shot(w + '-low');
    await step(0.5, ['KeyK']);
    await shot(w + '-aim');
    await gunState(ev, w);
  }
  // fire the rifle on full auto
  await ev(() => window.__cb.Arsenal.select('rifle'));
  await step(0.4, ['KeyK']);
  await step(0.8, ['KeyK', 'KeyJ']);
  await gunState(ev, 'rifle burst');
  await shot('rifle-burst');
  await step(0.1);
  // reload
  await press('KeyR');
  await step(0.6);
  await shot('reloading');
  await step(1.6);
  await gunState(ev, 'reloaded');
  // grenade at a parked car
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.Vehicles.spawn('sedan', P.x + 12, P.z + 0.5, 0, { parked: true }); });
  await press('KeyG');
  await step(0.5);
  await shot('throw');
  await step(2.6);
  await shot('boom');
  await gunState(ev, 'after grenade');
  await state('end');
}
// step frame by frame, turning the camera so the crosshair sits on the nearest live hostile's chest
async function aimedStep(page, ev, sec, keys) {
  for (const k of keys) await page.keyboard.down(k);
  await ev((sec) => {
    const cb = window.__cb, P = cb.Player, c = cb.camera;
    for (let n = Math.round(sec * 30), i = 0; i < n; i++) {
      const e = cb.Peds.list.filter(p => p.hostile && !p.dead && !p.removed).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
      if (e) {
        const J = e.rig.pts, tx = J[8 * 3], ty = J[8 * 3 + 1] + 0.25, tz = J[8 * 3 + 2];
        const dx = tx - c.position.x, dy = ty - c.position.y, dz = tz - c.position.z, d = Math.hypot(dx, dy, dz);
        cb.CameraRig.yaw = Math.atan2(-dx, -dz); cb.CameraRig.pitch = Math.asin(-dy / d);
      }
      cb.Game.frame(1 / 30);
    }
  }, sec);
  for (const k of keys) await page.keyboard.up(k);
}
async function page_press_hold(ev, step, press) { await ev(() => {}); await press('KeyJ'); await step(0.25, ['KeyK']); }

export async function gunfight({ ev, shot, step, press, state, tp, page }) {
  await giveAll(ev);
  await tp(7 * 80 + 40, 8 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 15; cb.Arsenal.select('rifle'); });
  // three gunmen up the street
  await ev(() => {
    const cb = window.__cb, P = cb.Player;
    for (let i = 0; i < 3; i++) {
      const p = cb.Peds.spawnAt(P.x + 22 + i * 3, P.z + (i - 1) * 2.5, { hostile: true, tag: 'enemy', look: { shirt: '#3a3f47', pants: '#1f2329' } });
      p.arm(['pistol', 'smg', 'shotgun'][i]); p.state = 'gunfight'; p.aggro = 99;
    }
    cb.Vehicles.spawn('van', P.x + 16, P.z + 4.5, 0, { parked: true });
  });
  for (let i = 0; i < 6; i++) { await step(1); await gunState(ev, 't' + i); }
  await shot('under-fire');
  await faceTo(ev, (7 * 80 + 40) + 22, 8 * 80 + 9.2);
  await step(0.4, ['KeyK']);
  for (let i = 0; i < 6; i++) {
    await aimedStep(page, ev, 0.6, ['KeyK', 'KeyJ']);
    await gunState(ev, 'fight ' + i);
  }
  await shot('return-fire');
  await step(2);
  await gunState(ev, 'end');
  await state('end');
}

export async function driveby({ ev, shot, step, press, state, tp, page }) {
  await giveAll(ev);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 16; });
  await ev(() => { const cb = window.__cb; const v = cb.Vehicles.nearestEnterable(cb.Player.x, cb.Player.z, 40); cb.Player.place(v.x + Math.cos(v.h) * 2.4, v.z - Math.sin(v.h) * 2.4, v.h); });
  await press('KeyF');
  await step(1.5);
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; for (let i = 0; i < 2; i++) { const p = cb.Peds.spawnAt(v.x + Math.cos(v.h) * 8 + Math.sin(v.h) * (6 + i * 3), v.z - Math.sin(v.h) * 8 + Math.cos(v.h) * (6 + i * 3), { hostile: true, tag: 'enemy' }); p.arm('pistol'); p.state = 'gunfight'; p.aggro = 99; } cb.CameraRig.yaw = v.h + Math.PI / 2 + Math.PI * 0.85; cb.CameraRig.pitch = 0.1; });
  await step(0.5, ['KeyK']);
  await shot('driveby-aim');
  await page.keyboard.down('KeyK');
  for (let i = 0; i < 4; i++) { await press('KeyJ'); await step(0.3); }
  await page.keyboard.up('KeyK');
  await gunState(ev, 'driveby');
  await shot('driveby-fire');
  await step(3);
  await gunState(ev, 'later');
  await state('end');
}

export async function xhdebug({ ev, shot, step, press, state, tp }) {
  await giveAll(ev);
  await ev(() => window.__cb.Arsenal.select('pistol'));
  await step(0.5, ['KeyK']);
  const r = await ev(() => { const e = document.getElementById('xhair'); const cs = getComputedStyle(e); const P = window.__cb.Player; return { hidden: e.hidden, disp: cs.display, rect: JSON.stringify(e.getBoundingClientRect()), aimW: P.aimW, aiming: P.aiming, scoped: P.scoped, raised: P.raised, hud: document.getElementById('hud').hidden }; });
  console.log(JSON.stringify(r));
  await shot('xh');
}

// close-ups of the gun poses from the side and front
export async function gunposes({ ev, shot, step, press, state, tp, page }) {
  await giveAll(ev);
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 13; document.getElementById('hud').hidden = true; });
  const cam = (ang, dist, hgt) => ev(([ang, dist, hgt]) => { const cb = window.__cb, P = cb.Player, c = cb.camera; const a = P.h + ang; c.position.set(P.x + Math.sin(a) * dist, P.y + hgt, P.z + Math.cos(a) * dist); c.fov = 45; c.updateProjectionMatrix(); c.lookAt(P.x, P.y + 1.15, P.z); }, [ang, dist, hgt]);
  for (const w of ['pistol', 'rifle', 'shotgun', 'smg']) {
    await ev((w) => { window.__cb.Arsenal.select(w); }, w);
    await step(0.6);
    await cam(1.2, 3.2, 1.4); await shot(w + '-low-side');
    await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = cb.Player.h + Math.PI; cb.CameraRig.pitch = 0.05; });
    await step(0.6, ['KeyK']);
    await cam(1.5, 3.0, 1.5); await shot(w + '-aim-side');
    await cam(0.5, 3.0, 1.6); await shot(w + '-aim-front');
    await cam(-1.3, 2.6, 1.7); await shot(w + '-aim-left');
  }
  // walking while aiming: strafe right, then backward
  await ev(() => window.__cb.Arsenal.select('rifle'));
  await step(0.4, ['KeyK', 'KeyD']);
  await cam(0.9, 3.4, 1.4); await shot('strafe');
  await step(0.6, ['KeyK', 'KeyS']);
  await cam(0.9, 3.4, 1.4); await shot('backpedal');
  // reload mid-way
  await press('KeyR');
  await step(0.8);
  await cam(1.2, 2.8, 1.4); await shot('reload-rifle');
  await step(1.4);
  await ev(() => window.__cb.Arsenal.select('pistol'));
  await step(0.4);
  await press('KeyR');
  await ev(() => { window.__cb.Arsenal.mag.pistol = 3; });
  await press('KeyR');
  await step(0.6);
  await cam(1.2, 2.8, 1.4); await shot('reload-pistol');
  // throw
  await step(1.4);
  await press('KeyG');
  await step(0.2);
  await cam(1.4, 3.2, 1.5); await shot('throw-wind');
  await step(0.18);
  await cam(1.4, 3.2, 1.5); await shot('throw-release');
}

export async function shotdebug({ ev, shot, step, press, state, tp, page }) {
  await giveAll(ev);
  await tp(7 * 80 + 40, 8 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 15; cb.Arsenal.select('rifle'); const P = cb.Player; const p = cb.Peds.spawnAt(P.x + 15, P.z, { hostile: true, tag: 'enemy' }); p.state = 'idle'; p.timer = 999; });
  await step(0.3);
  await aimedStep(page, ev, 0.6, ['KeyK']);
  const r = await ev(() => {
    const cb = window.__cb, P = cb.Player, e = cb.Peds.list.find(p => p.hostile);
    const c = cb.camera.position, fwd = new c.constructor(0, 0, -1).applyQuaternion(cb.camera.quaternion);
    const R = cb.Shots.cast(c.x, c.y, c.z, fwd.x, fwd.y, fwd.z, 200, P, null);
    const J = e.rig.pts;
    return { cam: [c.x, c.y, c.z].map(v => +v.toFixed(2)), fwd: [fwd.x, fwd.y, fwd.z].map(v => +v.toFixed(3)), hit: R.kind, t: +R.t.toFixed(2), pt: [R.x, R.y, R.z].map(v => +v.toFixed(2)),
      aimPt: [P.aimPt.x, P.aimPt.y, P.aimPt.z].map(v => +v.toFixed(2)), muzzle: [P.muzzle.x, P.muzzle.y, P.muzzle.z].map(v => +v.toFixed(2)), pel: [J[24], J[25], J[26]].map(v => +v.toFixed(2)), head: [J[0], J[1], J[2]].map(v => +v.toFixed(2)), ex: e.x, ey: e.y, slot: e.slot, removed: e.removed, spread: P.spreadNow };
  });
  console.log(JSON.stringify(r));
  await page.keyboard.down('KeyK');
  await press('KeyJ');
  await page.keyboard.up('KeyK');
  const r2 = await ev(() => { const cb = window.__cb, e = cb.Peds.list.find(p => p.hostile || p.dead); return { hp: e && e.hp, dead: e && e.dead, mag: cb.Arsenal.mag.rifle, res: cb.Shots.res.kind }; });
  console.log(JSON.stringify(r2));
}

export async function copfight({ ev, shot, step, press, state, tp, page }) {
  await giveAll(ev);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 11; cb.Arsenal.select('pistol'); cb.Police.setHeat(3); });
  for (let i = 0; i < 10; i++) { await step(1); await gunState(ev, 't' + i); }
  await shot('cops-arrive');
  const info = await ev(() => { const cb = window.__cb; return cb.Peds.list.filter(p => p.cop).map(p => `${p.state}:${p.gunType}:${p.hostile ? 'H' : ''}:${p.dead ? 'D' : ''}:${Math.hypot(p.x - cb.Player.x, p.z - cb.Player.z).toFixed(0)}`).join(' ') + ' | units ' + cb.Vehicles.list.filter(v => v.ai && v.ai.mode === 'pursuit').map(v => `${(Math.hypot(v.x - cb.Player.x, v.z - cb.Player.z)).toFixed(0)}m g:${v.gunner ? v.gunner.gun : '-'}`).join(' '); });
  console.log(info);
  for (let i = 0; i < 4; i++) { await aimedStep2(page, ev, 1, ['KeyK', 'KeyJ']); await gunState(ev, 'fire ' + i); }
  await shot('shootout');
  for (let i = 0; i < 6; i++) { await step(1); await gunState(ev, 'after ' + i); }
  await state('end');
  await shot('end');
}
// like aimedStep, but at the nearest cop
async function aimedStep2(page, ev, sec, keys) {
  for (const k of keys) await page.keyboard.down(k);
  await ev((sec) => {
    const cb = window.__cb, P = cb.Player, c = cb.camera;
    for (let n = Math.round(sec * 30), i = 0; i < n; i++) {
      const e = cb.Peds.list.filter(p => (p.hostile || p.cop) && !p.dead && !p.removed && !p.rag).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
      if (e) { const J = e.rig.pts, tx = J[24], ty = J[25] + 0.25, tz = J[26]; const dx = tx - c.position.x, dy = ty - c.position.y, dz = tz - c.position.z, d = Math.hypot(dx, dy, dz); cb.CameraRig.yaw = Math.atan2(-dx, -dz); cb.CameraRig.pitch = Math.asin(-dy / d); }
      cb.Game.frame(1 / 30);
    }
  }, sec);
  for (const k of keys) await page.keyboard.up(k);
}

export async function places({ ev, shot, step, state, tp }) {
  const r = await ev(() => {
    const cb = window.__cb, out = {};
    for (const k of ['tireshop', 'gunshop', 'bank', 'bankBay', 'lockup', 'depot', 'juno', 'garage', 'ivo', 'jewel']) {
      const p = cb.City.places[k];
      out[k] = { x: +p.x.toFixed(1), z: +p.z.toFixed(1), free: [0.5, 1.5, 3].map(r => pointFree(p.x, p.z, r)), dist: districtAt(p.x, p.z), road: onRoad(p.x, p.z) };
    }
    return out;
  });
  for (const k in r) console.log(k.padEnd(10), JSON.stringify(r[k]));
  for (const k of ['tireshop', 'gunshop', 'bank', 'bankBay', 'lockup', 'depot']) {
    const p = await ev((k) => window.__cb.City.places[k], k);
    await tp(p.x, p.z, p.h || 0);
    await ev(() => { window.__cb.Time.hour = 12; });
    await step(0.3);
    await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + Math.sin(P.h) * 14, 6, P.z + Math.cos(P.h) * 14); c.lookAt(P.x, 1.5, P.z); });
    await shot(k);
  }
}

// ---------------- a bot that plays the story through, step by step ----------------
const BOT = () => {
  const cb = window.__cb, P = cb.Player, M = cb.Missions;
  const place = (x, z, h = 0) => { if (P.vehicle) { const v = P.vehicle; v.x = x; v.z = z; v.h = h; v.vx = v.vz = 0; v.w = 0; } else P.place(x, z, h); cb.CameraRig.yaw = h + Math.PI; };
  const near = (x, z, d = 3) => { const a = Math.random() * 6.28; place(x + Math.cos(a) * d, z + Math.sin(a) * d, 0); };
  const getCar = () => {
    if (P.vehicle) return;
    // spawn a car right here and hop in
    const v = cb.Vehicles.spawn('sedan', P.x + 3, P.z + 3, 0, {});
    cb.Game.enterVehicle(v); P.state = 'car';
  };
  const killAll = (list) => { for (const e of list) { if (e.dead || e.removed) continue; if (e.rag && e.state !== 'fly') continue; e.shot(500, 'torso', 8, 0, 0, 1, P, cb.WEAPONS.rifle); } };
  window.__bot = () => {
    const m = M.active;
    if (!m || !m.s) return 'idle';
    const s = m.s;
    const t = s.t;
    switch (t) {
      case 'enterAny': getCar(); break;
      case 'enterTarget': { const v = m.target; if (v && P.vehicle !== v) { if (P.vehicle) cb.Game.exitVehicle(true); P.state = 'foot'; for (const e of m.enemies || []) if (!e.dead) killAll([e]); cb.Game.enterVehicle(v); P.state = 'car'; } break; }
      case 'goto': { const p = s.pos(m); if (s.vehicle || s.needTarget) { if (s.needTarget && P.vehicle !== m.target) { if (P.vehicle) cb.Game.exitVehicle(true); cb.Game.enterVehicle(m.target); P.state = 'car'; } else if (!P.vehicle) getCar(); } place(p.x, p.z + 0.5, 0); break; }
      case 'loseHeat': cb.Police.reset(); break;
      case 'wait': { const p = s.pos(m); if (s.foot && P.vehicle) cb.Game.exitVehicle(true); if (!s.foot) getCar(); if (Math.hypot(P.x - p.x, P.z - p.z) > s.r * 0.5) place(p.x, p.z, 0); break; }
      case 'pickup': { const ped = m[s.ped]; if (ped) { getCar(); const v = P.vehicle; if (Math.hypot(v.x - ped.x, v.z - ped.z) > 7) place(ped.x + 4, ped.z - 4, Math.PI / 2); } break; }
      case 'fight': killAll(M.liveEnemies(m).filter(e => !e.t || !e.hunter)); for (const v of m.hunters || []) if (!v.removed && !v.dead && !(v.ai && v.ai.dropped)) { if (v.ai) { v.ai.dropped = false; cb.Missions.liveEnemies; } place(v.x + 20, v.z, 0); } break;
      case 'defend': { const p = s.pos(m); if (P.vehicle) cb.Game.exitVehicle(true); if (Math.hypot(P.x - p.x, P.z - p.z) > 10) place(p.x, p.z, 0); killAll((m.enemies || []).filter(e => !e.dead && Math.random() < 0.1)); break; }
      case 'collect': { const it = m.st.item; if (it) { if (P.vehicle) cb.Game.exitVehicle(true); place(it.x + 0.3, it.z, 0); } break; }
      case 'escape': for (const v of m.hunters || []) if (!v.removed && !v.dead) v.explode(); killAll(m.enemies || []); break;
      case 'follow': { const v = m.target; if (v) { getCar(); const pv = P.vehicle; const bx = v.x - Math.sin(v.h) * 45, bz = v.z - Math.cos(v.h) * 45; if (Math.hypot(pv.x - v.x, pv.z - v.z) > 80 || Math.hypot(pv.x - v.x, pv.z - v.z) < 20) place(bx, bz, v.h); } break; }
      case 'stopTarget': { const v = m.target; if (v && !v.drvDead) cb.Game.riderShot(v, 'drv', P, 1, 0, 0, 500); break; }
      case 'destroyTarget': { const v = m.target; killAll(m.enemies || []); if (v && !v.dead) v.explode(); break; }
    }
    return t + '#' + m.step;
  };
};
export async function storybot({ ev, shot, step, press, state, tp, page }) {
  const from = +(process.env.FROM || 3), to = +(process.env.TO || 10);
  await ev(BOT);
  await ev(() => { const cb = window.__cb; for (const k of ['pistol', 'smg']) cb.Arsenal.give(k, 200); cb.Player.armor = 100; cb.Police.reset(); });
  // the bot tests the jobs' flow, not its own survival: it can't see a burning car about to go up next to it or a
  // shotgun at close range, so no single hit takes more than 20 health off it (it's topped up below 60 every frame)
  await ev(() => { const P = window.__cb.Player; if (!P.__capped) { const h = P.hurt; P.hurt = function (a, c) { return h.call(this, Math.min(a, 20), c); }; P.__capped = true; } });
  for (let i = from; i <= to; i++) {
    await ev((i) => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Missions.giverLatch = false; cb.Save.d.story = i; cb.Police.reset(); if (cb.Player.vehicle) cb.Game.exitVehicle(true); const g = cb.STORY[i].giver(); cb.Player.place(g.x + 0.5, g.z + 0.5, 0); cb.Player.health = 100; }, i);
    await step(1);
    const title = await ev(() => window.__cb.Missions.active ? window.__cb.Missions.active.def.title : 'NOT STARTED');
    console.log('=== story', i, title);
    let last = '', n = 0, fails = 0;
    for (; n < 400; n++) {
      const r = await ev(() => { const s = window.__bot(); const cb = window.__cb; for (let k = 0; k < 15; k++) { if (cb.Player.health < 60) cb.Player.health = 100; cb.Game.frame(1 / 30); } return s; });
      if (r !== last) { const st = await ev(() => { const cb = window.__cb; return { obj: document.getElementById('mObj').textContent, big: document.querySelector('#big h2').textContent, story: cb.Save.d.story, hp: cb.Player.health | 0, enemies: (cb.Missions.active && cb.Missions.liveEnemies(cb.Missions.active).length) }; }); console.log('  ', r.padEnd(18), JSON.stringify(st)); last = r; }
      if (r === 'idle') break;
    }
    const end = await ev(() => { const cb = window.__cb; return { story: cb.Save.d.story, big: document.querySelector('#big h2').textContent + ' / ' + document.querySelector('#big p').textContent }; });
    console.log('  -> after', n, 'ticks', JSON.stringify(end));
    // (stuck: where the ones still standing are)
    if (n >= 400) console.log('  STUCK', JSON.stringify(await ev(() => { const cb = window.__cb, m = cb.Missions.active, P = cb.Player; if (!m) return null; return { step: m.step, wave: m.st && m.st.wave, enemies: cb.Missions.liveEnemies(m).map(e => ({ x: +e.x.toFixed(1), z: +e.z.toFixed(1), y: +e.y.toFixed(1), st: e.state, d: +Math.hypot(e.x - P.x, e.z - P.z).toFixed(1), shop: cb.Shops.at(e.x, e.z) ? cb.Shops.at(e.x, e.z).kind : null, free: cb.pointFree(e.x, e.z, 0.35), car: !!e.vehicle, hp: e.hp, rag: !!e.rag })), player: { x: +P.x.toFixed(1), z: +P.z.toFixed(1) } }; })));
    await shot('story-' + i);
    if (end.story !== i + 1) console.log('  !!! story', i, 'did not complete');
    await step(2);
  }
}

export async function perfguns({ ev, shot, step, press, state, tp, page }) {
  await giveAll(ev);
  await tp(7 * 80 + 40, 8 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 15; cb.Arsenal.select('rifle');
    const P = cb.Player;
    for (let i = 0; i < 6; i++) { const p = cb.Peds.spawnAt(P.x + 18 + i * 3, P.z + (i % 3 - 1) * 2.5, { hostile: true, tag: 'enemy' }); p.arm(['pistol', 'smg', 'shotgun', 'rifle'][i % 4]); p.state = 'gunfight'; p.aggro = 99; } });
  await step(1);
  const r = await ev(() => {
    const cb = window.__cb; const t0 = performance.now(); let worst = 0;
    for (let i = 0; i < 240; i++) { const a = performance.now(); if (cb.Player.health < 50) cb.Player.health = 100; cb.Game.frame(1 / 60); worst = Math.max(worst, performance.now() - a); }
    const sim = (performance.now() - t0) / 240;
    const t1 = performance.now(); for (let i = 0; i < 10; i++) cb.draw(); const draw = (performance.now() - t1) / 10;
    return { simMs: sim.toFixed(2), worstMs: worst.toFixed(1), drawMs: draw.toFixed(1), tris: cb.renderer.info.render.triangles, calls: cb.renderer.info.render.calls, peds: cb.Peds.list.length, cars: cb.Vehicles.list.length, tracers: cb.Shots && 0 };
  });
  console.log(JSON.stringify(r));
}

export async function houserules({ ev, shot, step, press, state, tp, page }) {
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Save.d.story = 3; cb.Missions.refreshGivers(); const g = cb.STORY[3].giver(); cb.Player.place(g.x, g.z + 0.5, 0); cb.Time.hour = 17; });
  await step(2);
  await state('given');
  await shot('given');
  // drive there (teleport) and walk up
  await ev(() => { const cb = window.__cb, s = cb.City.places.tireshop; cb.Player.place(s.x - 20, s.z - 3, Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2 + Math.PI; });
  await step(1.5, ['KeyW']);
  await state('arrived');
  await shot('arrived');
  for (let i = 0; i < 8; i++) { await aimedStep(page, ev, 0.8, ['KeyK', 'KeyJ']); await gunState(ev, 'fight ' + i); if (i === 1) await shot('fighting'); }
  await state('after wave 1');
  await shot('wave1');
  for (let i = 0; i < 20; i++) { await aimedStep(page, ev, 1, ['KeyK', 'KeyJ']); const s = await ev(() => document.getElementById('mObj').textContent + ' | ' + (window.__cb.Missions.active ? window.__cb.Missions.active.s.t : 'none')); console.log('  ', s); if (s.includes('none')) break; if (i === 4) await shot('car-crew'); }
  await state('end');
  await shot('end');
}

export async function mobileguns({ ev, shot, step, press, state, tp, page }) {
  await giveAll(ev);
  await ev(() => { const cb = window.__cb; cb.Arsenal.select('smg'); const P = cb.Player; for (let i = 0; i < 2; i++) { const p = cb.Peds.spawnAt(P.x + Math.sin(P.h) * (12 + i * 3), P.z + Math.cos(P.h) * (12 + i * 3), { hostile: true, tag: 'enemy' }); p.arm('pistol'); p.state = 'gunfight'; } });
  await step(0.5);
  await shot('mobile-armed');
  // hold the Shoot button
  const b = await page.$('#tAct'); const box = await b.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await step(0.6);
  await shot('mobile-shoot');
  await gunState(ev, 'after tap');
}

// every car model, one at a time, from three angles
export async function cargallery({ ev, shot, step, tp }) {
  const types = (process.env.TYPES || 'sedan,compact,muscle,sports,van,pickup,hyper,super,coupe,ssedan,suv,police,taxi,interceptor').split(',');
  await ev(([hr, lit]) => { const cb = window.__cb; window.__lit = lit; cb.Time.hour = hr; document.getElementById('hud').hidden = true; cb.Peds.clear(); }, [+(process.env.HOUR || 12.5), !!process.env.LIT]);
  for (const t of types) {
    await ev((t) => {
      const cb = window.__cb;
      for (const v of [...cb.Vehicles.list]) v.remove();
      const x = 5 * 80 + 40, z = 5 * 80 + 6.5;
      cb.Player.place(x, z - 30, 0);
      const v = cb.Vehicles.spawn(t, x, z, Math.PI / 2, { parked: true });
      if (window.__lit) { v.ai = { mode: 'idle' }; v.driver = 'npc'; v.asleep = false; }
      window.__gv = v;
    }, t);
    await step(0.2);
    const views = process.env.VIEWS ? JSON.parse(process.env.VIEWS) : [[0.9, 6.2, 1.5], [2.6, 6.5, 1.8], [-0.4, 7.5, 3.2]];
    let n = 0;
    for (const [a, d, hgt] of views) {
      await ev(([a, d, hgt]) => { const cb = window.__cb, v = window.__gv, c = cb.camera; const ang = v.h + a; c.position.set(v.cx + Math.sin(ang) * d, v.y + hgt, v.cz + Math.cos(ang) * d); c.fov = 40; c.updateProjectionMatrix(); c.lookAt(v.cx, v.y + 0.7, v.cz); }, [a, d, hgt]);
      await shot(t + '-' + (n++));
    }
  }
}

export async function carstats({ ev }) {
  const r = await ev((low) => {
    const cb = window.__cb, out = {};
    if (low) { cb.Save.d.settings.quality = 'low'; for (const k in cb.CarModels) delete cb.CarModels[k]; }
    for (const k of Object.keys(cb.VTYPES)) {
      const m = cb.buildCarModel(k);
      const tri = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
      out[k] = { paint: tri(m.paint), glass: tri(m.glass), trim: tri(m.trim), lit: tri(m.lit), total: tri(m.paint) + tri(m.glass) + tri(m.trim) + tri(m.lit) };
    }
    return out;
  }, !!process.env.LOWQ);
  for (const [k, v] of Object.entries(r)) console.log(k.padEnd(12), JSON.stringify(v));
}

export async function carbuildtime({ ev }) {
  const r = await ev(() => {
    const cb = window.__cb, out = {};
    for (const k of Object.keys(cb.VTYPES)) delete cb.CarModels[k];
    return out;
  });
  const t = await ev(() => {
    const cb = window.__cb, out = {};
    for (const k of Object.keys(cb.VTYPES)) { const t0 = performance.now(); cb.buildCarModel(k + ''); out[k] = (performance.now() - t0).toFixed(1); }
    return out;
  });
  console.log('build ms (cached ones are ~0)', JSON.stringify(t));
}

export async function tribreak({ ev, step, tp }) {
  await tp(8 * 80 + 3.2, 4 * 80 + 40, 0);
  await step(6);
  const r = await ev(() => {
    const cb = window.__cb, cam = cb.camera, out = {};
    const THREE = cb.THREE; const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    cb.scene.traverseVisible(o => {
      if (!o.isMesh || !o.layers.test(cam.layers)) return;
      const g = o.geometry; if (!g) return;
      if (o.frustumCulled) { if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere.clone().applyMatrix4(o.matrixWorld); if (!fr.intersectsSphere(s)) return; }
      let n = (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (g.drawRange && g.drawRange.count !== Infinity) n = Math.min(n, g.drawRange.count / 3);
      if (o.isInstancedMesh) n *= o.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      let k = (m && m.type) + (o.isInstancedMesh ? ' inst' : '');
      if (cb.Vehicles.list.some(v => v.paintMesh === o)) k = 'car paint';
      else if (cb.Vehicles.list.some(v => v.trimMesh === o)) k = 'car trim';
      else if (cb.Vehicles.list.some(v => v.glassMesh === o)) k = 'car glass';
      else if (cb.Vehicles.list.some(v => v.litMesh === o)) k = 'car lit';
      else if (o === cb.Vehicles.tires) k = 'tires'; else if (Object.values(cb.Vehicles.rimMeshes).includes(o)) k = 'rims';
      out[k] = (out[k] || 0) + n;
    });
    const far = cb.Vehicles.list.filter(v => v.lod).length;
    return { out, far, cars: cb.Vehicles.list.length };
  });
  console.log(JSON.stringify(r));
}

export async function streetlook({ ev, shot, step, tp }) {
  const spots = [[8 * 80 + 3.2, 4 * 80 + 40, 0], [10 * 80 + 40, 1 * 80 + 3.2, Math.PI / 2], [6 * 80 + 40, 9 * 80 + 3.2, -Math.PI / 2]];
  for (const hour of [13, 21.5]) {
    await ev((h) => { window.__cb.Time.hour = h; }, hour);
    for (const [x, z, h] of spots) {
      await tp(x, z, h);
      await step(1);
      // a few cars in view: parked at the kerb, and driving toward and away from the camera
      await ev(([x, z, h]) => {
        const cb = window.__cb, fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
        const at = (f, r) => [x + fx * f + rx * r, z + fz * f + rz * r];
        const kinds = ['hyper', 'super', 'ssedan', 'suv', 'coupe', 'sedan', 'sports', 'taxi'];
        let i = (Math.abs(Math.round(x + z)) % kinds.length);
        for (const [f, r, hh, drive] of [[14, -5.2, h, false], [22, -5.2, h, false], [30, 2.0, h + Math.PI, true], [42, -2.0, h, true], [55, 2.0, h + Math.PI, true]]) {
          const [px, pz] = at(f, r);
          const v = cb.Vehicles.spawn(kinds[i++ % kinds.length], px, pz, hh, { parked: !drive });
          if (drive) { v.ai = { mode: 'idle' }; v.driver = 'npc'; v.asleep = false; }
        }
      }, [x, z, h]);
      await step(4);
      await ev(() => { const cb = window.__cb, c = cb.camera; c.fov = 55; c.updateProjectionMatrix(); });
      await shot('street-' + hour + '-' + Math.round(x) + '-' + Math.round(z));
    }
  }
}

// a line-up of people for checking how bodies, faces and clothes look
export async function peoplegallery({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  if (process.env.FAR) await ev(() => { const H = window.__cb.Humans; H.nearIn = -1; H.nearOut = -1; });
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 13; document.getElementById('hud').hidden = true; for (const v of [...cb.Vehicles.list]) v.remove(); });
  const n = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const looks = [
      cb.fillLook({ fem: false, style: 1 }), cb.fillLook({ fem: true, style: 2 }), cb.fillLook({ fem: false, style: 0, build: 1.12 }),
      cb.fillLook({ fem: true, style: 3 }), cb.fillLook(Object.assign({}, cb.LOOK_COP, { skin: '#8a5a3b' })), cb.fillLook({ fem: false, style: 1, jacket: true }),
      cb.fillLook({ fem: true, style: 1, jacket: true }), cb.fillLook({ fem: false, style: 1, beard: true }),
    ];
    window.__gp = looks.map((look, i) => {
      const x = P.x + 6, z = P.z - 5.25 + i * 1.5;
      const p = cb.Peds.spawnAt(x, z, { look, state: 'idle', h: -Math.PI / 2 });
      p.timer = 9999; p.speed = 0;
      return p;
    });
    P.x -= 30;
    return looks.length;
  });
  await step(0.5);
  const cam = (i, ang, dist, hgt, look) => ev(([i, ang, dist, hgt, look]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = 40; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look]);
  // the whole line, then each person full length, then faces
  for (const d of [6, 18, 34]) {
    await ev((d) => { const cb = window.__cb, ps = window.__gp, c = cb.camera, m = ps[Math.floor(ps.length / 2)]; c.position.set(m.x - d, m.y + 1.5, m.z - 0.75); c.fov = d > 20 ? 14 : 40; c.updateProjectionMatrix(); c.lookAt(m.x, m.y + 0.95, m.z - 0.75); }, d);
    await step(0.05);
    await shot('lineup-' + d);
  }
  for (let i = 0; i < n; i++) { await cam(i, 0.35, 2.6, 1.2, 0.95); await shot('body-' + i); }
  for (let i = 0; i < n; i++) { await cam(i, 0.3, 0.75, 1.62, 1.6); await shot('face-' + i); }
}

// people moving: a walking and a running figure from the side, the player from the game camera, a driver in a car
export async function peoplemotion({ ev, shot, step, tp, press }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 13; for (const v of [...cb.Vehicles.list]) v.remove(); });
  // the player walks (game camera)
  await step(1.2, ['KeyW']);
  await shot('player-walk');
  await step(1.0, ['KeyW', 'ShiftLeft']);
  await shot('player-run');
  // side views of the player's stride
  const side = (d, hgt, look) => ev(([d, hgt, look]) => { const cb = window.__cb, P = cb.Player, c = cb.camera; const a = P.h + Math.PI / 2; c.position.set(P.x + Math.sin(a) * d, P.y + hgt, P.z + Math.cos(a) * d); c.fov = 40; c.updateProjectionMatrix(); c.lookAt(P.x, P.y + look, P.z); }, [d, hgt, look]);
  for (let i = 0; i < 3; i++) { await step(0.13, ['KeyW']); await side(3.2, 1.0, 0.9); await shot('walk-side-' + i); }
  for (let i = 0; i < 2; i++) { await step(0.11, ['KeyW', 'ShiftLeft']); await side(3.4, 1.0, 0.9); await shot('run-side-' + i); }
  // in a car
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('coupe', P.x + 4, P.z, P.h); cb.Game.enterVehicle(v); });
  await step(2.0, ['KeyW']);
  await shot('drive');
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, c = cb.camera; const a = v.h + 1.3; c.position.set(v.x + Math.sin(a) * 3.2, v.y + 1.4, v.z + Math.cos(a) * 3.2); c.fov = 45; c.updateProjectionMatrix(); c.lookAt(v.x, v.y + 0.9, v.z); });
  await shot('driver-close');
}

export async function humanstats({ ev, step, tp }) {
  await tp(8 * 80 + 3.2, 4 * 80 + 40, 0);
  await step(6);
  const r = await ev(() => {
    const cb = window.__cb, res = {};
    cb.Humans.sets.forEach((set, si) => {
      const out = {}; let per = 0, drawn = 0;
      for (const P of set) {
        const t = P.mesh.geometry.index.count / 3;
        out[P.name] = t; per += ['pelvis', 'torso', 'head', 'hairS', 'uarm', 'farm', 'handL', 'handR', 'thigh', 'shin', 'foot'].includes(P.name) ? t * P.per : 0;
        drawn += t * P.mesh.count;
      }
      res[si ? 'far' : 'near'] = { parts: out, typicalPerson: per, drawnNow: drawn };
    });
    res.people = cb.Humans.people.filter(Boolean).length; res.near = Object.assign(res.near, { count: cb.Humans.people.filter(r => r && r.set === 0).length });
    return res;
  });
  console.log(JSON.stringify(r));
}

export async function perfparts({ ev, step, tp }) {
  await giveAll(ev);
  await tp(7 * 80 + 40, 8 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 15; cb.Arsenal.select('rifle');
    const P = cb.Player;
    for (let i = 0; i < 6; i++) { const p = cb.Peds.spawnAt(P.x + 18 + i * 3, P.z + (i % 3 - 1) * 2.5, { hostile: true, tag: 'enemy' }); p.arm(['pistol', 'smg', 'shotgun', 'rifle'][i % 4]); p.state = 'gunfight'; p.aggro = 99; } });
  await step(1);
  for (let rep = 0; rep < 2; rep++) {
    const r = await ev(() => {
      const cb = window.__cb, parts = {};
      const time = (name, fn) => { const t0 = performance.now(); for (let i = 0; i < 60; i++) fn(); parts[name] = +((performance.now() - t0) / 60).toFixed(2); };
      time('frame', () => { if (cb.Player.health < 50) cb.Player.health = 100; cb.Game.frame(1 / 60); });
      time('traffic', () => cb.Traffic.update(1 / 60));
      time('vehicles', () => cb.Vehicles.update(1 / 60));
      time('peds', () => cb.Peds.update(1 / 60));
      time('player', () => cb.Player.update(1 / 60));
      time('police', () => cb.Police.update(1 / 60));
      time('shots', () => cb.Shots.update(1 / 60));
      time('hud', () => cb.HUD.update(1 / 60));
      time('fx', () => cb.FX.update(1 / 60));
      time('flush', () => { cb.Humans.dirty = true; cb.Humans.flush(); });
      const V = cb.Vehicles.list;
      time('veh.step120', () => { for (let k = 0; k < 2; k++) { for (const v of V) v.step(1 / 120); cb.Vehicles.collidePairs(); } });
      time('veh.fx', () => { for (const v of V) v.updateFx(1 / 60); });
      time('veh.sync', () => { for (const v of V) v.syncVisual(1 / 60); });
      time('veh.lod', () => { for (const v of V) { v.lodT = 0; v.updateLod(1 / 60); } });
      time('humans.write', () => { for (const p of cb.Peds.list) if (p.slot >= 0) cb.Humans.write(p.slot, p.rig); });
      return { parts, peds: cb.Peds.list.length, cars: cb.Vehicles.list.length };
    });
    console.log(JSON.stringify(r));
  }
}

// a supercar and a few people on a street at golden hour
export async function showcase({ ev, shot, step, tp }) {
  await tp(6 * 80 + 40, 4 * 80 + 3.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 18.2; document.getElementById('hud').hidden = true; });
  await step(1);
  await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const a = cb.Vehicles.spawn('hyper', P.x + 8, P.z + 2.2, Math.PI / 2 + 0.25, { parked: true, color: '#c6c9cd' });
    const b = cb.Vehicles.spawn('super', P.x + 15, P.z - 2.6, -Math.PI / 2, { parked: true, color: '#b0161a' });
    const c = cb.Vehicles.spawn('ssedan', P.x + 22, P.z + 2.4, Math.PI / 2, { parked: true });
    window.__sc = [a, b, c];
    for (let i = 0; i < 4; i++) { const p = cb.Peds.spawnAt(P.x + 10 + i * 2.2, P.z + 5.6 + (i % 2) * 0.7, { state: 'idle', h: Math.PI + 0.3 * i }); p.timer = 9999; }
    P.x -= 3;
  });
  await step(0.6);
  const cam = (px, py, pz, lx, ly, lz, fov) => ev(([px, py, pz, lx, ly, lz, fov]) => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + px, P.y + py, P.z + pz); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(P.x + lx, P.y + ly, P.z + lz); }, [px, py, pz, lx, ly, lz, fov]);
  await cam(6, 1.1, -4.5, 12, 0.7, 2.5, 50); await shot('street-1');
  await cam(14, 1.4, 6.5, 11, 0.8, 1.5, 45); await shot('street-2');
  await cam(19, 1.6, -6, 14, 0.8, -1.5, 45); await shot('street-3');
}

// ---------------- GTA-style feel: stamina, crouch, vault, cover, aim snap, weapon wheel, Focus ----------------
const feel = (ev, label) => ev((label) => {
  const cb = window.__cb, P = cb.Player;
  const s = { st: P.state, sp: +Math.hypot(P.vx, P.vz).toFixed(2), stam: +(P.stamina ?? 100).toFixed(1), lock: !!P.sprintLock, crouch: !!P.crouch, ck: +(P.anim.crouch || 0).toFixed(2),
    cover: P.cover ? { h: +P.cover.h.toFixed(2), src: P.cover.src.t ? 'car' : P.cover.src.isBox ? 'box' : 'circle', peek: P.cover.peek } : P.coverGo ? 'going' : null, vault: !!P.vault, y: +P.y.toFixed(2),
    focus: +(P.focus || 0).toFixed(3), fOn: !!P.focusOn, ts: +cb.Game.ts.toFixed(2), wheel: cb.HUD.wheelOpen, w: cb.Arsenal.cur, hp: +P.health.toFixed(1), skills: cb.Save.d.skills };
  return label.padEnd(14) + ' ' + JSON.stringify(s);
}, label).then(t => console.log(t));
export async function gtafeel({ page, ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Missions.active && cb.Missions.cleanup && cb.Missions.cleanup(cb.Missions.active); cb.Missions.active = null; cb.Peds.clear(); cb.Time.hour = 14; });
  // 1. sprinting drains stamina and runs out
  await tp(7 * 80 + 40, 8 * 80 + 9.2, Math.PI / 2);
  for (let i = 0; i < 7; i++) { await step(2, ['Shift', 'KeyW']); await feel(ev, 'sprint ' + (i * 2 + 2) + 's'); }
  await step(3); await feel(ev, 'rested 3s');
  // 2. crouch
  await tp(7 * 80 + 40, 8 * 80 + 9.2, Math.PI / 2);
  await press('Control'); await step(1, ['KeyW']); await feel(ev, 'crouch walk');
  await shot('crouch');
  await press('Control'); await step(0.5); await feel(ev, 'stood');
  // 3. vault over a parked car side-on
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.Vehicles.spawn('sedan', P.x + 1.9, P.z, 0, { parked: true }); });
  await step(0.3);
  await press('Space'); await feel(ev, 'vault start');
  await step(0.25); await shot('vault-mid'); await feel(ev, 'vault mid');
  await step(1); await feel(ev, 'vault end');
  console.log('past the car by', await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.list.filter(v => v.parked && v.type === 'sedan').sort((a, b) => Math.hypot(a.cx - P.x, a.cz - P.z) - Math.hypot(b.cx - P.x, b.cz - P.z))[0]; return (P.x - v.cx).toFixed(2); }));
  // 4. cover behind a van with gunmen up the street
  await ev(() => { const cb = window.__cb; for (const v of cb.Vehicles.list.slice()) if (v.parked && v.type === 'sedan') cb.Vehicles.remove ? cb.Vehicles.remove(v) : (v.removed = true); });
  await tp(7 * 80 + 40, 8 * 80 + 9.2, Math.PI / 2);
  await giveAll(ev);
  await ev(() => {
    const cb = window.__cb, P = cb.Player;
    cb.Arsenal.select('rifle');
    cb.Vehicles.spawn('van', P.x + 2.6, P.z, Math.PI / 2 + Math.PI / 2, { parked: true });
    for (let i = 0; i < 2; i++) { const p = cb.Peds.spawnAt(P.x + 24, P.z + (i - 0.5) * 3, { hostile: true, tag: 'enemy' }); p.arm(['pistol', 'smg'][i]); p.state = 'gunfight'; p.aggro = 99; }
  });
  await step(0.2);
  await press('KeyQ'); await step(0.6); await feel(ev, 'cover');
  await shot('cover');
  await ev(() => { window.__cb.Player.health = 100; window.__cb.Player.armor = 0; });
  await ev(() => { window.__cb.__shots = 0; const f = window.__cb.Shots.fire; window.__cb.Shots.fire = function (sh, ...a) { if (sh !== window.__cb.Player) window.__cb.__shots++; return f.call(this, sh, ...a); }; });
  await step(4); await feel(ev, 'cover 4s');
  console.log('enemy shots while in cover', await ev(() => window.__cb.__shots), 'los', await ev(() => window.__cb.Peds.list.filter(p => p.hostile).map(p => p.los + ':' + p.state).join(',')));
  // pop up and aim; the snap should land the crosshair on a gunman
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = -Math.PI / 2 + 0.09 + Math.PI; cb.CameraRig.yaw = Math.atan2(-1, 0) + 0.08; cb.CameraRig.pitch = 0.05; });
  await page.keyboard.down('KeyK');
  await step(1.2, ['KeyK']); await page.keyboard.down('KeyK');
  console.log(await ev(() => {
    const cb = window.__cb, c = cb.camera, f = new cb.THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion);
    let best = 9;
    for (const p of cb.Peds.list) { if (p.dead) continue; const d = new cb.THREE.Vector3(p.x - c.position.x, p.y + 1.25 - c.position.y, p.z - c.position.z).normalize(); best = Math.min(best, Math.acos(Math.min(1, d.dot(f)))); }
    return 'aim error after snap (deg) ' + (best * 180 / Math.PI).toFixed(2) + ' aimFoe ' + !!cb.Player.aimFoe + ' ck ' + cb.Player.anim.crouch.toFixed(2);
  }));
  await step(0.6, ['KeyK']); await page.keyboard.down('KeyK'); await ev(() => window.__cb.Game.frame(1 / 30));
  await feel(ev, 'peeking');
  await shot('cover-aim');
  await page.keyboard.up('KeyK');
  await step(0.4);
  await press('KeyQ'); await step(0.3); await feel(ev, 'left cover');
  // 5. weapon wheel: hold Tab, push the mouse toward the shotgun (slot 3 of 6, lower right), let go
  await page.keyboard.down('Tab');
  await ev(() => { const cb = window.__cb; for (let i = 0; i < 12; i++) { cb.Input.mdx = 14; cb.Input.mdy = 9; cb.Game.frame(1 / 30); } });
  await feel(ev, 'wheel open');
  await shot('wheel');
  await page.keyboard.up('Tab'); await step(0.1); await feel(ev, 'wheel closed');
  // 6. Focus
  await ev(() => { window.__cb.Player.focus = 1; });
  await press('KeyX'); await step(0.5); await feel(ev, 'focus on');
  await shot('focus');
  await step(3); await feel(ev, 'focus +3s');
  await press('KeyX'); await step(0.6); await feel(ev, 'focus off');
  await state('end');
}
export async function crouchdbg({ page, ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Missions.active = null; cb.Peds.clear(); cb.Time.hour = 14; });
  await tp(7 * 80 + 40, 8 * 80 + 9.2, Math.PI / 2);
  const rig = () => ev(() => { const P = window.__cb.Player, J = P.rig.pts; return { pel: +J[1].toFixed(2), head: +J[2 * 3 + 1].toFixed(2), y: +P.y.toFixed(2), ck: +P.anim.crouch.toFixed(2), hipY: +P.anim.p.hipY.toFixed(2), kFl0: +P.anim.p.kFl0.toFixed(2) }; });
  console.log('stand', JSON.stringify(await rig()));
  await press('Control'); await step(1);
  console.log('crouch still', JSON.stringify(await rig()));
  await shot('crouch-still');
  const side = async (name) => { await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; const sx = Math.cos(P.h), sz = -Math.sin(P.h); c.position.set(P.x + sx * 3.2 + Math.sin(P.h) * 0.8, P.y + 1.1, P.z + sz * 3.2 + Math.cos(P.h) * 0.8); c.lookAt(P.x, P.y + 0.8, P.z); c.fov = 50; c.updateProjectionMatrix(); }); await shot(name); };
  await side('side-crouch');
  await giveAll(ev); await ev(() => window.__cb.Arsenal.select('rifle'));
  await step(0.6, ['KeyK']); await page.keyboard.down('KeyK'); await ev(() => window.__cb.Game.frame(1 / 30)); await side('side-crouch-aim'); await page.keyboard.up('KeyK');
  await press('Control'); await step(0.6);
  await side('side-stand');
  await step(1, ['KeyW']);
  console.log('crouch walk', JSON.stringify(await rig()));
  await shot('crouch-walk');
}

// ---------------- the wanted system: sight cones, helicopter, roadblock + spikes, search and evasion ----------------
const copState = (ev, label) => ev((label) => {
  const cb = window.__cb, Po = cb.Police, P = cb.Player, v = P.vehicle;
  const s = { lvl: Po.heatLevel, seen: Po.seen, unseen: +Po.unseenT.toFixed(1), need: Po.evadeNeeded(), units: Po.units().length, eyes: Po.eyes.length, seeing: Po.eyes.filter(e => e.sees).length,
    heli: cb.Heli.list.map(h => `${h.x.toFixed(0)},${h.y.toFixed(0)},${h.z.toFixed(0)} hp${h.hp | 0}${h.dead ? ' dead' : ''}${h.leaving ? ' leaving' : ''}`).join('|'),
    blocks: Po.blocks.map(b => `${b.x.toFixed(0)},${b.z.toFixed(0)} cops${b.cops.filter(c => !c.dead && !c.removed).length}${b.done ? ' done' : ''}`).join('|'),
    p: [P.x.toFixed(0), P.z.toFixed(0)], car: v ? `${(v.speed * 3.6) | 0}km/h hp${v.health | 0}${v.burst ? ' BURST' : ''}` : null, hp: P.health | 0, st: P.state };
  return label.padEnd(12) + ' ' + JSON.stringify(s);
}, label).then(t => console.log(t));
export async function wanted({ page, ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Missions.active = null; cb.Peds.clear(); cb.Time.hour = 22.5; });
  // a car on a long east-west road
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sports', 2 * 80, 7 * 80 + 3.2, Math.PI / 2); P.place(v.x + Math.cos(v.h) * 2.4, v.z - Math.sin(v.h) * 2.4, v.h); });
  await press('KeyF'); await step(1.5);
  await copState(ev, 'in car');
  await ev(() => window.__cb.Police.setHeat(3));
  for (let i = 0; i < 6; i++) { await step(1.5, ['KeyW']); await copState(ev, 'drive ' + i); }
  await shot('chase-3star');
  // look at the helicopter
  await ev(() => { const cb = window.__cb, h = cb.Heli.list[0]; if (h) { const c = cb.camera; c.position.set(cb.Player.x, cb.Player.y + 3, cb.Player.z); c.lookAt(h.x, h.y, h.z); } });
  await shot('heli');
  // keep driving until the roadblock
  for (let i = 0; i < 8; i++) { await step(1.5, ['KeyW']); await copState(ev, 'block ' + i); if (await ev(() => !!window.__cb.Player.vehicle && window.__cb.Player.vehicle.burst)) break; }
  await shot('roadblock');
  await step(2); await copState(ev, 'after');
  await shot('after-spikes');
  // hide: far away, out of every cone
  await ev(() => { const cb = window.__cb, P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true); P.place(11 * 80 + 30, 2 * 80 + 30, 0); });
  for (let i = 0; i < 12; i++) { await step(3); await copState(ev, 'hide ' + i); if (await ev(() => window.__cb.Police.heatLevel === 0)) break; }
  await shot('lost');
}
export async function heligallery({ page, ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Missions.active = null; cb.Peds.clear(); });
  await ev((hour) => { window.__cb.Time.hour = hour; }, +(process.env.HOUR || 15));
  await tp(7 * 80 + 40, 8 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb, h = cb.Heli.spawn(); h.x = cb.Player.x + 14; h.z = cb.Player.z; h.y = 9; h.yaw = 0.6; h.leaving = false; });
  await ev(() => { const cb = window.__cb; cb.Heli.update = ((orig) => function (dt, lvl) { for (const h of this.list) { h.vx = h.vz = 0; } const keep = this.list.map(h => [h.x, h.y, h.z, h.yaw]); orig.call(this, dt, 3); this.list.forEach((h, i) => { [h.x, h.y, h.z] = keep[i]; h.yaw = keep[i][3]; h.pitch = 0; h.bank = 0; h.m.g.position.set(h.x, h.y, h.z); h.m.g.rotation.set(0, h.yaw, 0); }); })(cb.Heli.update); });
  await step(0.2);
  const view = async (name, ox, oy, oz) => { await ev(([ox, oy, oz]) => { const cb = window.__cb, h = cb.Heli.list[0], c = cb.camera; c.position.set(h.x + ox, h.y + oy, h.z + oz); c.lookAt(h.x, h.y + 1.6, h.z - 1.5); c.fov = 50; c.updateProjectionMatrix(); }, [ox, oy, oz]); await shot(name); };
  await view('heli-side', 9, 2, -1);
  await view('heli-front', 4, 1.5, 9);
  if (!process.env.QUICK) { await view('heli-rear', -6, 3, -10); await view('heli-below', 3, -6, 3); }
  // a roadblock seen from an approaching car
  await ev(() => { const cb = window.__cb; cb.Heli.list.forEach(h => { h.y = 300; }); });
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sports', 3 * 80, 7 * 80 + 3.2, Math.PI / 2); P.place(v.x + Math.cos(v.h) * 2.4, v.z - Math.sin(v.h) * 2.4, v.h); });
  await press('KeyF'); await step(2.5);
  await state('entered?');
  await ev(() => { const cb = window.__cb; cb.Police.setHeat(3); cb.Police.blockT = 0; if (cb.Player.vehicle) cb.Player.vehicle.vx = 14; });
  await step(0.3, ['KeyW']);
  const blk = await ev(() => { const b = window.__cb.Police.blocks[0]; return b ? [b.x, b.z, b.sx, b.sz] : null; });
  console.log('block', JSON.stringify(blk));
  if (blk) {
    await ev(([bx, bz]) => { const cb = window.__cb, c = cb.camera; c.position.set(bx - 40, 2.2, bz + 3); c.lookAt(bx, 1, bz); c.fov = 45; c.updateProjectionMatrix(); }, blk);
    await shot('block-approach');
    await ev(([bx, bz]) => { const cb = window.__cb, c = cb.camera; c.position.set(bx - 12, 9, bz - 12); c.lookAt(bx - 5, 0, bz); c.fov = 50; c.updateProjectionMatrix(); }, blk);
    await shot('block-above');
  }
}

// ---------------- missions: death -> retry from checkpoint, skip after three fails, medals, fast-forward, replay ----------------
const mState = (ev, label) => ev((label) => {
  const cb = window.__cb, M = cb.Missions, m = M.active, P = cb.Player;
  const s = { gs: cb.Game.state, over: cb.Game.over, m: m ? `${m.def.title}#${m.step}:${m.s && m.s.t}${m.replay ? ' replay' : ''}` : null, ff: m ? m.ff : null, cp: m && m.cp ? m.cp.step : null,
    enemies: m ? (m.enemies || []).filter(e => !e.dead && !e.removed).length : 0, hunters: m ? (m.hunters || []).filter(v => !v.removed && !v.dead).length : 0,
    p: [P.x.toFixed(0), P.z.toFixed(0)], st: P.state, hp: P.health | 0, ar: P.armor | 0, car: P.vehicle ? P.vehicle.t.name + (P.vehicle.pax ? '+pax' : '') : null, heat: cb.Police.heatLevel,
    fail: !document.getElementById('failMenu').hidden, skip: !document.getElementById('failSkip').hidden, story: cb.Save.d.story, medals: JSON.stringify(cb.Save.d.medals), obj: document.getElementById('mObj').textContent.slice(0, 50) };
  return label.padEnd(14) + ' ' + JSON.stringify(s);
}, label).then(t => console.log(t));
export async function retrytest({ page, ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Save.d.story = 3; cb.Peds.clear(); cb.Time.hour = 15; cb.Save.d.fails = {}; });
  await step(0.5);
  await ev(() => { const cb = window.__cb; cb.Missions.startStory(3); });
  await step(1); await mState(ev, 'started');
  // get to the tire shop (teleport), let the fight start
  await ev(() => { const cb = window.__cb, s = cb.City.places.tireshop; cb.Player.place(s.x - 12, s.z + 6, Math.PI / 2); });
  await step(8); await mState(ev, 'at fight');
  // die
  await ev(() => window.__cb.Player.hurt(999, 'test'));
  await step(2.5); await mState(ev, 'died');
  await shot('fail-menu');
  await press('Enter'); await step(1.5); await mState(ev, 'retried');
  await shot('retried');
  // fail twice more at the same checkpoint: the skip appears
  for (let k = 0; k < 2; k++) { await ev(() => window.__cb.Player.hurt(999, 'test')); await step(2.5); await mState(ev, 'died ' + (k + 2)); if (k === 0) { await press('Enter'); await step(1.5); } }
  await shot('skip-offered');
  await page.keyboard.down('KeyS'); await ev(() => window.__cb.Game.frame(1 / 30)); await page.keyboard.up('KeyS');
  await step(1.5); await mState(ev, 'skipped');
  // finish it: wipe the second wave
  await ev(() => { const cb = window.__cb, m = cb.Missions.active; for (const e of m.enemies || []) e.removed || e.remove(); for (const v of m.hunters || []) v.removed || v.remove(); m.enemies = []; m.hunters = []; });
  await step(10); await mState(ev, 'passed');
  await shot('pass-card');
  // fast-forward chains on the later jobs
  await ev(() => { const cb = window.__cb; cb.Save.d.story = 10; cb.Missions.startStory(8, { ff: 7 }); });
  await step(1); await mState(ev, 'HM ff loseHeat');
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Missions.clearStage(); });
  await ev(() => { const cb = window.__cb; cb.Missions.startStory(10, { ff: 9 }); });
  await step(1); await mState(ev, 'HX ff escape');
  await shot('hx-escape');
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Missions.clearStage(); });
  await ev(() => { const cb = window.__cb; cb.Missions.startStory(5, { ff: 6 }); });
  await step(1); await mState(ev, 'RF ff escape');
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Missions.clearStage(); });
  await ev(() => { const cb = window.__cb; cb.Missions.startStory(6, { ff: 6 }); });
  await step(1); await mState(ev, 'EV ff follow');
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Missions.clearStage(); });
  await ev(() => { const cb = window.__cb; cb.Missions.startStory(7, { ff: 7 }); });
  await step(1); await mState(ev, 'GW ff van');
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Missions.clearStage(); });
  await ev(() => { const cb = window.__cb; cb.Missions.startStory(9, { ff: 8 }); });
  await step(1); await mState(ev, 'WS ff pickup2');
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Missions.clearStage(); });
  // replay from the pause menu, fail it, give up: back where we were
  await ev(() => { const cb = window.__cb; cb.Player.place(400, 400 + 3.2, 0); });
  await ev(() => window.__cb.Missions.replay(2));
  await step(1.5); await mState(ev, 'replay');
  await ev(() => { const cb = window.__cb, m = cb.Missions.active; m.target.explode(); });
  await step(3); await mState(ev, 'replay fail');
  await page.keyboard.down('Escape'); await ev(() => window.__cb.Game.frame(1 / 30)); await page.keyboard.up('Escape');
  await step(1.5); await mState(ev, 'gave up');
}
export async function hxdbg({ page, ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Save.d.story = 10; cb.Peds.clear(); });
  await ev(() => { const cb = window.__cb; cb.Missions.startStory(10, { ff: 9 }); });
  console.log(await ev(() => { const m = window.__cb.Missions.active; return JSON.stringify({ step: m.step, h: (m.hunters || []).map(v => ({ rem: v.removed, dead: v.dead, x: v.x | 0, z: v.z | 0, mode: v.ai && v.ai.mode })) }); }));
  await step(1);
  console.log(await ev(() => { const m = window.__cb.Missions.active; return JSON.stringify({ step: m.step, h: (m.hunters || []).map(v => ({ rem: v.removed, dead: v.dead, x: v.x | 0, z: v.z | 0, mode: v.ai && v.ai.mode })) }); }));
}

// ---------------- random events ----------------
const evState = (ev, label) => ev((label) => {
  const cb = window.__cb, E = cb.Events.active, P = cb.Player;
  return label.padEnd(16) + ' ' + JSON.stringify({ ev: E ? E.kind + (E.on ? ' on' : '') : null, obj: document.getElementById('mission').hidden ? null : document.getElementById('mObj').textContent, cash: cb.Save.d.cash, heat: cb.Police.heatLevel, p: [P.x | 0, P.z | 0], car: P.vehicle ? P.vehicle.t.name + (P.vehicle.paxLook ? '+pax' : '') : null, big: document.getElementById('big').hidden ? null : document.querySelector('#big p').textContent, blips: cb.Events.blips().length });
}, label).then(t => console.log(t));
const forceEvent = (ev, kind) => ev((kind) => { const cb = window.__cb, E = cb.Events; E.end(null); const e = { kind, t: 0, on: false }; E.DEFS[kind].start(e); E.active = e; E.seen[kind] = cb.Game.time; }, kind);
const killPed = (ev, which) => ev((which) => { const cb = window.__cb, E = cb.Events.active; const list = [].concat(E[which] || []); for (const p of list) if (p && !p.dead && !p.removed) { p.hp = 0; p.die(1, 0.6, 0, 8, 60); } }, which);
const goTo = (ev, fn) => ev((src) => { const cb = window.__cb, E = cb.Events.active, P = cb.Player; if (!E) return; const t = (new Function('E', 'cb', 'return ' + src))(E, cb); if (P.vehicle) { const v = P.vehicle; v.x = t.x; v.z = t.z; v.vx = v.vz = 0; } else P.place(t.x, t.z, 0); }, fn);
export async function events({ page, ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Save.d.story = 5; cb.Time.hour = 14; cb.Events.cool = 9999; });
  await tp(7 * 80 + 40, 8 * 80 + 9.2, Math.PI / 2);
  // bag snatch
  await forceEvent(ev, 'snatch'); await evState(ev, 'snatch spawned');
  await goTo(ev, '({ x: E.x + 20, z: E.z })'); await step(1); await evState(ev, 'snatch on');
  await shot('snatch');
  await killPed(ev, 'thief'); await step(1); await evState(ev, 'thief down');
  await goTo(ev, '({ x: E.bag.x, z: E.bag.z })'); await step(0.5); await evState(ev, 'got bag');
  await goTo(ev, '({ x: E.victim.x + 1, z: E.victim.z })'); await step(0.5); await evState(ev, 'returned');
  // holdup
  await forceEvent(ev, 'holdup'); await goTo(ev, '({ x: E.x + 25, z: E.z })'); await step(1.5); await evState(ev, 'holdup on');
  await shot('holdup');
  await killPed(ev, 'robber'); await step(0.5); await goTo(ev, '({ x: E.cash.x, z: E.cash.z })'); await step(0.5); await evState(ev, 'holdup done');
  // getaway car (needs a car)
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sports', 2 * 80, 7 * 80 + 3.2, Math.PI / 2); P.place(v.x, v.z, v.h); cb.Game.enterVehicle(v); });
  await forceEvent(ev, 'getaway'); await step(2); await evState(ev, 'getaway');
  await ev(() => { const v = window.__cb.Events.active.car; v.drvDead = true; }); await step(0.5); await evState(ev, 'getaway stopped');
  await killPed(ev, 'crew'); await step(0.5); await goTo(ev, '({ x: E.cash.x, z: E.cash.z })'); await step(0.5); await evState(ev, 'getaway done');
  // stranded driver
  await forceEvent(ev, 'stranded'); await goTo(ev, '({ x: E.ped.x + 4, z: E.ped.z })'); await step(1); await evState(ev, 'picked up');
  await shot('stranded');
  await goTo(ev, '({ x: E.dest.x, z: E.dest.z })'); await step(1); await evState(ev, 'dropped off');
  // cash van
  await forceEvent(ev, 'cashvan'); await step(1); await evState(ev, 'cashvan');
  await ev(() => { const cb = window.__cb, v = cb.Events.active.van; v.lastPlayerHit = cb.Game.time; }); await step(0.3);
  await ev(() => { const v = window.__cb.Events.active.van; v.drvDead = true; }); await step(0.5); await evState(ev, 'van stopped');
  await killPed(ev, 'guards'); await step(0.5); await goTo(ev, '({ x: E.cash.x, z: E.cash.z })'); await step(0.5); await evState(ev, 'van done');
  await ev(() => window.__cb.Police.reset());
  // stolen car (on foot)
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); });
  await forceEvent(ev, 'carthief'); await goTo(ev, '({ x: E.x + 10, z: E.z })'); await step(1.5); await evState(ev, 'thief driving');
  await ev(() => { const cb = window.__cb, v = cb.Events.active.car; cb.Peds.ejectDriver(v); v.driver = null; cb.Player.place(v.x, v.z, v.h); cb.Game.enterVehicle(v); });
  await goTo(ev, '({ x: E.owner.x + 6, z: E.owner.z })'); await step(1.5); await evState(ev, 'returned car');
  await state('end');
}
export async function strandeddbg({ page, ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Save.d.story = 5; cb.Time.hour = 14; cb.Events.cool = 9999; });
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sports', 2 * 80, 7 * 80 + 3.2, Math.PI / 2); P.place(v.x, v.z, v.h); cb.Game.enterVehicle(v); });
  await step(0.5);
  await forceEvent(ev, 'stranded');
  console.log(await ev(() => { const E = window.__cb.Events.active; return JSON.stringify({ k: E && E.kind, ped: E && E.ped && [E.ped.x | 0, E.ped.z | 0, E.ped.removed, E.ped.dead, E.ped.state], x: E && E.x | 0 }); }));
  await step(0.1);
  console.log(await ev(() => { const E = window.__cb.Events.active; return JSON.stringify({ k: E && E.kind, ped: E && E.ped && [E.ped.x | 0, E.ped.z | 0, E.ped.removed, E.ped.dead, E.ped.state] }); }));
  await goTo(ev, '({ x: E.ped.x + 4, z: E.ped.z })');
  await step(1); await evState(ev, 'picked up');
}
export async function uishots({ page, ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Save.d.story = 6; cb.Save.d.medals = { 1: 3, 2: 2, 3: 1, 4: 3 }; cb.Save.d.cash = 12000; cb.Time.hour = 15; cb.Player.armor = 60; cb.Player.focus = 0.55; cb.Save.d.skills.shooting = 37.5; });
  await tp(7 * 80 + 40, 8 * 80 + 9.2, Math.PI / 2);
  await step(5, ['Shift', 'KeyW']);
  await step(0.3);
  await shot('hud-vitals');
  await ev(() => window.__cb.Game.pause());
  await page.click('#jobsBtn');
  await shot('pause-jobs');
  await ev(() => window.__cb.Game.resume());
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sports', P.x + 3, P.z, 0); P.place(v.x, v.z, v.h); cb.Game.enterVehicle(v); v.health = 600; cb.HUD.openShop('garage'); });
  await step(0.2);
  await shot('garage');
  await ev(() => { const cb = window.__cb; cb.HUD.closeShop(); cb.HUD.openShop('arms'); });
  await shot('arms');
}

// Los Angeles look: fixed viewpoints at several times of day
export async function la({ ev, shot, step }) {
  const view = async (name, hour, px, pz, cam, look) => {
    const t = await ev(([hour, px, pz, cam, look]) => {
      const cb = window.__cb;
      cb.Time.hour = hour; cb.Time.speed = 0;
      cb.Player.place(px, pz, 0);
      cb.Game.frame(1 / 30); cb.Game.frame(1 / 30);
      cb.camera.position.set(cam[0], cam[1], cam[2]); cb.camera.lookAt(look[0], look[1], look[2]); cb.camera.updateMatrixWorld();
      cb.Sky.mesh.position.copy(cb.camera.position);
      const t0 = performance.now(); cb.draw(); return performance.now() - t0;
    }, [hour, px, pz, cam, look]);
    console.log(name, 'render ms', t.toFixed(0));
    await shot(name);
  };
  const P = 80, HR = 7;
  await view('dt-golden', 18.5, 8 * P + 4, 560, [8 * P + 3.5, 1.7, 600], [8 * P - 2, 22, 380]);
  await view('oq-noon', 12.5, 4 * P, 690, [4 * P - 3.2, 1.7, 700], [4 * P - 1, 4, 880]);
  await view('hills-afternoon', 16.2, 400, 90, [300, 1.7, 80 + 3.2], [520, 3, 80]);
  await view('beach', 17.8, 200, 960 + 22, [180, 2.2, 960 + 20], [420, 3, 960 + 40]);
  await view('aerial-golden', 18.3, 600, 500, [-120, 240, 1150], [560, 0, 420]);
  await view('dt-night', 21.5, 8 * P + 4, 560, [8 * P + 3.5, 1.7, 600], [8 * P - 2, 22, 380]);
  await view('aerial-night', 22.0, 600, 500, [-120, 240, 1150], [560, 0, 420]);
}

// triangle budget by mesh kind
export async function tribudget({ ev }) {
  const r = await ev(() => {
    const cb = window.__cb, out = {};
    cb.scene.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, tris = (g.index ? g.index.count : g.attributes.position.count) / 3;
      const n = o.isInstancedMesh ? o.count : 1;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      let key = m ? m.type : "?";
      try { const k = m.customProgramCacheKey(); if (k && k.length < 40) key = k; } catch (e) { }
      if (o.isInstancedMesh) key += ' (inst)';
      out[key] = out[key] || { meshes: 0, tris: 0 };
      out[key].meshes++; out[key].tris += tris * n;
    });
    return Object.entries(out).sort((a, b) => b[1].tris - a[1].tris).slice(0, 30).map(([k, v]) => `${k.padEnd(34)} ${String(v.meshes).padStart(5)} ${Math.round(v.tris).toString().padStart(9)}`).join('\n');
  }).catch(e => 'ERR ' + e.message);
  console.log(r);
}

// the mansion: views, interactions, party, dog, garage
export async function home({ ev, shot, step, press, state }) {
  const cam = async (name, hour, cam, look) => {
    await ev(([hour, cam, look]) => {
      const cb = window.__cb; cb.Time.hour = hour; cb.Time.speed = 0;
      cb.Game.frame(1 / 30); cb.Game.frame(1 / 30);
      cb.camera.position.set(cam[0], cam[1], cam[2]); cb.camera.lookAt(look[0], look[1], look[2]); cb.camera.updateMatrixWorld();
      cb.Sky.mesh.position.copy(cb.camera.position);
    }, [hour, cam, look]);
    await shot(name);
  };
  await state('spawned');
  await step(1);
  await shot('arrive-inside');
  const E = await ev(() => window.__cb.EST);
  await cam('terrace-golden', 18.4, [200, E.floorY + 1.7, -150], [330, 0, 400]);
  await cam('house-from-pool', 17.8, [262, E.y + 1.7, -134], [235, E.y + 3, -178]);
  await cam('living-room', 15.5, [262, E.floorY + 1.7, -165], [225, E.floorY + 1.2, -180]);
  await cam('estate-aerial', 18.2, [390, 70, -60], [250, 10, -190]);
  await cam('drive-from-street', 17.6, [331, 1.7, 10], [331, 8, -130]);
  await cam('garage', 14, [325, E.y + 2.2, -210], [318, E.y + 1, -244]);
  await cam('gym', 14, [306, E.y + 1.7, -232], [296, E.y + 1, -244]);
  await cam('city-night-view', 22, [240, E.y + 1.7, -150], [500, 0, 420]);
  // interactions: wardrobe, workout, party, dance, dog
  const r = await ev(() => {
    const cb = window.__cb, H = cb.Homes, P = cb.Player, E = cb.EST;
    const out = {};
    P.place(E.wardrobe.x, E.wardrobe.z, 0); cb.Game.frame(1 / 30);
    out.wardrobeSpot = H.nearSpot && H.nearSpot.text;
    H.wear(1); out.outfit = cb.Save.d.home.outfit;
    P.place(E.gym.x, E.gym.z, 0); cb.Game.frame(1 / 30);
    out.gymSpot = H.nearSpot && H.nearSpot.text;
    const st0 = cb.Save.d.skills.strength; H.workout(); out.strength = [st0, cb.Save.d.skills.strength];
    P.place(E.dj.x, E.dj.z + 1.5, 0); cb.Game.frame(1 / 30);
    out.djSpot = H.nearSpot && H.nearSpot.text;
    H.startParty(); out.guests = H.party.guests.length;
    return out;
  });
  console.log('interactions', JSON.stringify(r));
  await step(2);
  await cam('party', 21.5, [256, 12.25 + 2.2, -164], [246, 12.25 + 1, -180]);
  await ev(() => { const cb = window.__cb; cb.Player.place(248, -176, 0); cb.Player.dancing = true; });
  await step(1.5);
  await cam('party-dance', 21.5, [252, 12.25 + 2.0, -170], [248, 12.25 + 1, -177]);
  // the dog comes along, and rides in the car
  const d = await ev(() => {
    const cb = window.__cb, H = cb.Homes, P = cb.Player, D = cb.Dog;
    H.endParty(true); P.dancing = false;
    D.placeNear(P.x + 1, P.z + 1); P.place(D.x + 1.2, D.z, 0); cb.Game.frame(1 / 30);
    const spot = H.nearSpot && H.nearSpot.text;
    D.toggle();
    return { spot, state: D.state };
  });
  console.log('dog', JSON.stringify(d));
  await ev(() => { const cb = window.__cb; cb.Player.place(300, -176, 1.57); });
  for (let i = 0; i < 3; i++) { await step(1, ['KeyW']); }
  await state('walked with dog');
  const dd = await ev(() => { const cb = window.__cb; return { dog: [cb.Dog.x.toFixed(1), cb.Dog.z.toFixed(1)], player: [cb.Player.x.toFixed(1), cb.Player.z.toFixed(1)], st: cb.Dog.state }; });
  console.log('dog follow', JSON.stringify(dd));
  await shot('dog-follow');
  // into a garage car with the dog, drive out, come back and park
  const g = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const v = [...cb.Homes.cars.values()].find(v => !v.removed);
    if (!v) return 'no car';
    P.place(v.x + Math.cos(v.h) * 2.4, v.z - Math.sin(v.h) * 2.4, v.h);
    cb.Dog.placeNear(P.x + 1, P.z);
    return v.t.name + ' owned ' + v.owned;
  });
  console.log('garage car', g);
  await press('KeyF');
  await step(2);
  await state('in garage car');
  const dc = await ev(() => window.__cb.Dog.state);
  console.log('dog in car?', dc);
  await shot('car-with-dog');
  for (let i = 0; i < 4; i++) await step(1, ['KeyW']);
  await state('drove out');
  await shot('drove-out');
}

// the realistic people: a varied line-up close up, faces, backs, at noon and at night, and walking
export async function people2({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 11.5; document.getElementById('hud').hidden = true; for (const v of [...cb.Vehicles.list]) v.remove(); });
  const n = await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const looks = [
      F({ fem: false, skin: '#e0ac83', hairStyle: 'short', shirt: '#2d4fa1', pants: '#26324a', bottomKind: 0, shoe: 'sneaker', shorts: false, jacket: false, glasses: false, hat: false, beardAmt: 0.3 }),
      F({ fem: true, skin: '#c68c62', hairStyle: 'long', hair: '#3a2a1e', dress: true, skirt: 'knee', shirt: '#7a1a22', topKind: 3, sleeve: -0.12, neck: 2.3, hemY: 0.9, pantLen: -1, skirtKind: 3, shoe: 'flat', jacket: false, glasses: false }),
      F({ fem: false, skin: '#5f3f2c', hairStyle: 'afro', shirt: '#f2efe6', pants: '#3a3f47', bottomKind: 1, shoe: 'boot', jacket: true, jacketCol: '#3b2a20', glasses: false, hat: false, beardAmt: 0.85 }),
      F({ fem: true, skin: '#f1c9a5', hairStyle: 'ponytail', hair: '#c9a35a', shirt: '#f2efe6', sleeve: -0.12, neck: 2.3, pants: '#2f4a6b', shorts: true, bottomKind: 0, shoe: 'sneaker', glasses: true, jacket: false }),
      F(Object.assign({}, cb.LOOK_COP, { skin: '#8a5a3b' })),
      F({ fem: true, skin: '#a8714a', hairStyle: 'bob', hair: '#1b1612', shirt: '#e0d6c2', skirt: 'mini', skirtCol: '#1a1a1e', pantLen: -1, hemY: 1.0, shoe: 'boot', jacket: true, jacketCol: '#141414', glasses: false }),
      F({ fem: false, skin: '#f1c9a5', hairStyle: 'medium', hair: '#5a3d24', shirt: '#e9e2d0', collar: true, neck: 3.08, topKind: 1, pants: '#b9ae96', bottomKind: 1, shorts: true, shoe: 'dress', jacket: false, hat: 'cap', hatCol: '#2a3a5a', glasses: true, beardAmt: 0.1 }),
      F({ fem: true, skin: '#8a5a3b', hairStyle: 'afro', hair: '#1b1612', shirt: '#d4892a', pants: '#1a1a1e', bottomKind: 2, shoe: 'sneaker', jacket: false, glasses: false }),
      F({ fem: false, skin: '#c68c62', hairStyle: 'buzz', shirt: '#141416', sleeve: -0.12, neck: 0.25, pants: '#1f2329', bottomKind: 2, shoe: 'sneaker', shorts: true, jacket: false, glasses: false, beardAmt: 0.0, shape: [0, 0, 1.0] }),
      F({ fem: true, skin: '#e0ac83', hairStyle: 'bun', hair: '#5a3d24', shirt: '#4a7ab8', long: true, pants: '#26324a', bottomKind: 0, shoe: 'flat', jacket: false, glasses: false }),
    ];
    window.__gp = looks.map((look, i) => {
      const x = P.x - 3, z = P.z - 6.75 + i * 1.5;
      const p = cb.Peds.spawnAt(x, z, { look, state: 'idle', h: -Math.PI / 2 });
      p.timer = 9999; p.speed = 0;
      return p;
    });
    P.x -= 30;
    // everyone close up gets the detailed meshes
    if (!window.__cbFar) { cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; }
    return looks.length;
  });
  await step(0.6);
  const cam = (i, ang, dist, hgt, look, fov = 40) => ev(([i, ang, dist, hgt, look, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look, fov]);
  const lineup = async (name) => {
    await ev(() => { const cb = window.__cb, ps = window.__gp, c = cb.camera, m = ps[Math.floor(ps.length / 2)]; c.position.set(m.x - 11, m.y + 1.6, m.z - 0.75); c.fov = 55; c.updateProjectionMatrix(); c.lookAt(m.x, m.y + 0.95, m.z - 0.75); });
    await shot(name);
  };
  await lineup('lineup-noon');
  for (const i of [0, 1, 2, 5, 6]) { await cam(i, 0.4, 2.6, 1.15, 0.95); await shot('body-' + i); }
  for (const i of [0, 1, 2, 3, 5, 7]) { await cam(i, 0.25, 0.7, 1.62, 1.58, 35); await shot('face-' + i); }
  for (const i of [1, 3, 9]) { await cam(i, Math.PI - 0.5, 1.4, 1.6, 1.4); await shot('back-' + i); }
  await ev(() => { window.__cb.Time.hour = 20.6; });
  await step(0.3);
  await lineup('lineup-dusk');
  await cam(1, 0.3, 1.0, 1.55, 1.45, 40); await shot('face-dusk-1');
  // walking
  await ev(() => { for (const p of window.__gp) { p.state = 'walk'; p.timer = 9999; p.speed = 1.3; p.h = Math.PI; } window.__cb.Time.hour = 13; });
  await step(1.5);
  await ev(() => { const cb = window.__cb, ps = window.__gp, c = cb.camera, m = ps[4]; c.position.set(m.x - 7, m.y + 1.7, m.z - 3); c.fov = 45; c.updateProjectionMatrix(); c.lookAt(m.x, m.y + 0.9, m.z); });
  await shot('walking');
  const r = await ev(() => { const H = window.__cb.Humans; let tri = 0, calls = 0; for (const [k, pp] of Object.entries(H.parts)) for (const P of pp) if (P && P.n) { calls++; tri += P.n * P.geo.index.count / 3; } return { tri, calls, people: H.people.filter(Boolean).length }; });
  console.log('people stats', JSON.stringify(r));
}

export async function nandbg({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 13; document.getElementById('hud').hidden = true; for (const v of [...cb.Vehicles.list]) v.remove();
    if (cb.Post.bloom) cb.Post.bloom.enabled = false;
    window.__cbNaN = true;
    for (const pp of Object.values(cb.Humans.parts)) for (const P of pp) if (P) P.mesh.material.needsUpdate = true; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const looks = [F({ fem: false, hairStyle: 'short', jacket: false, glasses: false, hat: false, skirt: null }), F({ fem: true, hairStyle: 'long', jacket: false, glasses: false, skirt: null }), F({ fem: false, hairStyle: 'buzz', jacket: true, glasses: false, hat: false })];
    window.__gp = looks.map((look, i) => { const p = cb.Peds.spawnAt(P.x + 4, P.z - 1.5 + i * 1.5, { look, state: 'idle', h: -Math.PI / 2 }); p.timer = 9999; p.speed = 0; return p; });
    P.x -= 30;
  });
  await step(0.4);
  await ev(() => { const cb = window.__cb, m = window.__gp[1], c = cb.camera; c.position.set(m.x - 4, m.y + 1.4, m.z); c.fov = 45; c.updateProjectionMatrix(); c.lookAt(m.x, m.y + 1.0, m.z); });
  await shot('nan');
}

export async function skindbg({ ev, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await step(0.3);
  const r = await ev(() => {
    const cb = window.__cb, H = cb.Humans, THREE = cb.THREE;
    const s = cb.Player.slot, rec = H.people[s];
    const P = rec.on[0][0], g = P.geo;
    const out = { slot: s, part: P.name, n: P.n, inst: Array.from(P.inst.array.slice(0, P.n)), attrs: Object.keys(g.attributes) };
    const D = H.data, W = 84;
    const bone = (i) => new THREE.Matrix4().fromArray(Array.from(D.slice((s * W + i * 4) * 4, (s * W + i * 4) * 4 + 16)));
    const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const res = [];
    for (const vi of [0, 100, 1000, 2000, 3000, 4000, 5000]) {
      const p = new THREE.Vector3().fromBufferAttribute(pos, vi);
      const acc = new THREE.Vector3();
      const idx = [si.getX(vi), si.getY(vi), si.getZ(vi), si.getW(vi)], wt = [sw.getX(vi), sw.getY(vi), sw.getZ(vi), sw.getW(vi)];
      for (let k = 0; k < 4; k++) if (wt[k] > 0) acc.addScaledVector(p.clone().applyMatrix4(bone(idx[k])), wt[k]);
      res.push({ vi, bind: p.toArray().map(v => +v.toFixed(3)), idx, wt: wt.map(v => +v.toFixed(2)), world: acc.toArray().map(v => +v.toFixed(2)) });
    }
    out.res = res;
    out.player = [cb.Player.x, cb.Player.y, cb.Player.z].map(v => +v.toFixed(2));
    const look = Array.from(D.slice((s * W + 68) * 4, (s * W + 84) * 4)).map(v => +v.toFixed(3));
    out.look = look;
    out.w0 = Array.from(cb.Player.rig.w[0].elements).map(v => +v.toFixed(3));
    out.bone0 = Array.from(D.slice((s * W) * 4, (s * W) * 4 + 16)).map(v => +v.toFixed(3));
    return out;
  });
  console.log(JSON.stringify(r, null, 0));
}

// faces only, quickly
export async function faces({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 10.5; document.getElementById('hud').hidden = true; for (const v of [...cb.Vehicles.list]) v.remove(); cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const looks = [
      F({ fem: false, skin: '#e0ac83', hairStyle: 'short', hair: '#3a2a1e', shirt: '#2d4fa1', glasses: false, hat: false, beardAmt: 0.3, sleeve: 0.22, neck: 0.06, topKind: 2 }),
      F({ fem: true, skin: '#c68c62', hairStyle: 'long', hair: '#3a2a1e', shirt: '#7a1a22', glasses: false }),
      F({ fem: false, skin: '#5f3f2c', hairStyle: 'afro', hair: '#1b1612', beardAmt: 0.85, glasses: false, hat: false }),
      F({ fem: true, skin: '#f1c9a5', hairStyle: 'ponytail', hair: '#c9a35a', glasses: false }),
      F({ fem: false, skin: '#a8714a', hairStyle: 'medium', hair: '#1b1612', beardAmt: 0.0, glasses: false, hat: false }),
      F({ fem: true, skin: '#8a5a3b', hairStyle: 'bob', hair: '#1b1612', glasses: false }),
    ];
    window.__gp = looks.map((look, i) => { const p = cb.Peds.spawnAt(P.x - 3, P.z - 4 + i * 1.6, { look, state: 'idle', h: -Math.PI / 2 }); p.timer = 9999; p.speed = 0; return p; });
    P.x -= 30;
  });
  await step(0.5);
  const cam = (i, ang, dist, hgt, look, fov = 35) => ev(([i, ang, dist, hgt, look, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look, fov]);
  for (let i = 0; i < 6; i++) { await cam(i, 0.3, 0.95, 1.62, 1.56, 32); await shot('face-' + i); }
  for (const i of [1, 3]) { await cam(i, Math.PI - 0.6, 1.2, 1.6, 1.42); await shot('back-' + i); }
  await cam(0, 0.5, 2.4, 1.2, 0.95, 40); await shot('body-0');
}

// expressions, blinking, phones and summer tops, close up
export async function expr({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 10.5; document.getElementById('hud').hidden = true; for (const v of [...cb.Vehicles.list]) v.remove(); cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const base = { glasses: false, hat: false, phone: false, jacket: false };
    const looks = [
      F(Object.assign({}, base, { fem: false, skin: '#e0ac83', hairStyle: 'short', hair: '#3a2a1e', beardAmt: 0.2, mood: 0, glasses: true })),
      F(Object.assign({}, base, { fem: true, skin: '#c68c62', hairStyle: 'long', hair: '#3a2a1e' })),
      F(Object.assign({}, base, { fem: false, skin: '#5f3f2c', hairStyle: 'buzz', hair: '#1b1612', beardAmt: 0.6 })),
      F(Object.assign({}, base, { fem: true, skin: '#f1c9a5', hairStyle: 'ponytail', hair: '#c9a35a' })),
      F(Object.assign({}, base, { fem: false, skin: '#a8714a', hairStyle: 'medium', hair: '#1b1612', beardAmt: 0.0 })),
      F(Object.assign({}, base, { fem: true, skin: '#8a5a3b', hairStyle: 'bob', hair: '#1b1612' })),
      // phones, a crop top and a tank top
      F(Object.assign({}, base, { fem: false, skin: '#c68c62', hairStyle: 'short', shirt: '#3d5a3a', pants: '#26324a', phone: true })),
      F(Object.assign({}, base, { fem: true, skin: '#e0ac83', hairStyle: 'long', hair: '#5a3d24', shirt: '#f2efe6', hemY: 1.15, sleeve: 0.22, topEase: 0.25, topKind: 2, pants: '#2f4a6b', bottomKind: 0, skirt: null, shorts: false, phone: true })),
      F(Object.assign({}, base, { fem: false, skin: '#8a5a3b', hairStyle: 'buzz', shirt: '#141416', sleeve: -0.12, neck: 0.25, pants: '#3a3f47', shorts: true, bottomKind: 1 })),
      F(Object.assign({}, base, { fem: true, skin: '#a8714a', hairStyle: 'bun', hair: '#1b1612', shirt: '#c43c3c', sleeve: -0.12, neck: 2.3, pants: '#1a1a1e', bottomKind: 2, skirt: null, shorts: false })),
    ];
    const faces = [null, [0.9, 0.08, 0.15], [0, 0.05, -1], [0, 0.45, 1], null, null];
    window.__gp = looks.map((look, i) => {
      const p = cb.Peds.spawnAt(P.x - 3, P.z - 7 + i * 1.6, { look, state: 'idle', h: -Math.PI / 2 });
      p.timer = 9999; p.speed = 0;
      if (faces[i]) p.anim.face = faces[i];
      if (i === 4) p.anim.talk = true;
      return p;
    });
    P.x -= 30;
  });
  await step(1.2);
  const cam = (i, ang, dist, hgt, look, fov = 35) => ev(([i, ang, dist, hgt, look, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look, fov]);
  for (let i = 0; i < 5; i++) { await cam(i, 0.3, 0.95, 1.62, 1.56, 32); await shot('face-' + i); }
  for (const i of [1, 3, 5]) { await cam(i, Math.PI - 0.4, 0.9, 1.6, 1.45, 35); await shot('hair-back-' + i); }
  await ev(() => { window.__cb.Humans.forceBlink = 1; });
  await step(0.1);
  await cam(5, 0.3, 0.95, 1.62, 1.56, 32); await shot('face-5-blink');
  await ev(() => { delete window.__cb.Humans.forceBlink; });
  // the phones
  await cam(6, 0.6, 2.2, 1.45, 1.2, 40); await shot('phone-front');
  await cam(6, Math.PI - 0.5, 1.1, 1.75, 1.3, 40); await shot('phone-shoulder');
  await cam(7, 0.5, 2.6, 1.2, 0.95, 40); await shot('croptop');
  await cam(8, 0.4, 2.6, 1.2, 0.95, 40); await shot('tank-m');
  await cam(9, 0.4, 2.6, 1.2, 0.95, 40); await shot('tank-f');
  // walking with the phone, and at night
  await ev(() => { for (const p of window.__gp.slice(6, 8)) { p.state = 'walk'; p.timer = 9999; p.speed = 1.2; p.h = Math.PI; } });
  await step(1.5);
  await cam(6, 0.5, 3.0, 1.5, 1.0, 45); await shot('phone-walk');
  await ev(() => { window.__cb.Time.hour = 21.5; });
  await step(0.4);
  await cam(7, Math.PI - 0.5, 1.3, 1.75, 1.3, 40); await shot('phone-night');
  const r = await ev(() => { const H = window.__cb.Humans; return Object.entries(H.parts).filter(([k]) => k.startsWith('phone')).map(([k, pp]) => k + ':' + pp.map(P => P ? P.n : '-').join('/')); });
  console.log('phone parts', JSON.stringify(r));
}

// street life: a group chatting on the sidewalk, and people glancing at the player
export async function street({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 15; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  const g = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    for (const [dx, dz] of [[6, 0], [10, 0], [-6, 0], [0, 6], [0, -6], [14, 2], [-12, 2]]) {
      const G = cb.Peds.groupAt(P.x + dx, P.z + dz, 3);
      if (G) { window.__G = G; return { n: G.m.length, cx: G.cx, cz: G.cz, px: P.x, pz: P.z }; }
    }
    return null;
  });
  console.log('group', JSON.stringify(g));
  if (!g) return;
  await step(2.5);
  const camG = (ang, dist, hgt, fov = 40) => ev(([ang, dist, hgt, fov]) => {
    const cb = window.__cb, G = window.__G, c = cb.camera;
    c.position.set(G.cx + Math.sin(ang) * dist, cb.Player.y + hgt, G.cz + Math.cos(ang) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(G.cx, cb.Player.y + 1.2, G.cz);
  }, [ang, dist, hgt, fov]);
  await camG(0.6, 3.6, 1.7); await shot('group-a');
  await step(3.0);
  await camG(2.4, 3.2, 1.6); await shot('group-b');
  await step(2.0);
  await camG(4.2, 2.6, 1.65, 45); await shot('group-c');
  const st = await ev(() => window.__G.m.map(p => ({ st: p.state, talk: !!p.anim.talk, gest: +p.anim.gest.toFixed(2), look: +p.anim.lookW.toFixed(2), yaw: +p.anim.lookYaw.toFixed(2) })));
  console.log('members', JSON.stringify(st));
  // a passer-by glances at the player
  await ev(() => {
    const cb = window.__cb, P = cb.Player;
    for (const p of [...cb.Peds.list]) if (!window.__G.m.includes(p)) p.remove();
    const p = cb.Peds.spawnAt(P.x + 2.2, P.z + 1.2, { state: 'idle', h: P.h + 0.9, look: cb.fillLook({ phone: false }) });
    p.timer = 9999; p.curious = true; p.glance = -99; window.__gl = p;
  });
  await step(1.6);
  await ev(() => { const cb = window.__cb, p = window.__gl, P = cb.Player, c = cb.camera; c.position.set(P.x - Math.sin(P.h) * 1.2 + 0.4, P.y + 1.75, P.z - Math.cos(P.h) * 1.2); c.fov = 45; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + 1.4, p.z); });
  await shot('glance');
  console.log('glance', JSON.stringify(await ev(() => { const a = window.__gl.anim; return { w: a.lookW, yaw: a.lookYaw, pitch: a.lookPitch, g: window.__gl.glance }; })));
}

// people on a bus bench
export async function bench({ ev, shot, step, tp }) {
  const b = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const benches = cb.City.small.filter(s => s.kind === 'bench' && s.alive);
    benches.sort((a, b) => ((a.x - P.x) ** 2 + (a.z - P.z) ** 2) - ((b.x - P.x) ** 2 + (b.z - P.z) ** 2));
    const s = benches[0];
    return s ? { x: s.x, z: s.z, rot: s.rot, n: benches.length } : null;
  });
  console.log('bench', JSON.stringify(b));
  if (!b) return;
  await tp(b.x + Math.sin(b.rot) * 4, b.z + Math.cos(b.rot) * 4, b.rot + Math.PI);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 16; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  const n = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const s = cb.City.small.filter(s => s.kind === 'bench' && s.alive).sort((a, b) => ((a.x - P.x) ** 2 + (a.z - P.z) ** 2) - ((b.x - P.x) ** 2 + (b.z - P.z) ** 2))[0];
    s.sitters = 0;
    const out = cb.Peds.trySit(P.x, P.z, s) || [];
    window.__bs = out; window.__bench = s;
    P.x += Math.sin(s.rot) * 8; P.z += Math.cos(s.rot) * 8;
    return out.length;
  });
  console.log('sitters', n);
  await step(1.5);
  const cam = (ang, dist, hgt, fov = 42) => ev(([ang, dist, hgt, fov]) => {
    const cb = window.__cb, s = window.__bench, c = cb.camera, a = s.rot + ang;
    c.position.set(s.x + Math.sin(a) * dist, cb.Player.y + hgt, s.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(s.x, cb.Player.y + 0.7, s.z);
  }, [ang, dist, hgt, fov]);
  await cam(0.35, 3.4, 1.5); await shot('bench-front');
  await cam(1.4, 3.0, 1.3); await shot('bench-side');
  // a scare: they get up and run
  await ev(() => { const cb = window.__cb, s = window.__bench; cb.Peds.scare(s.x, s.z, 10, 5); });
  await step(0.8);
  await cam(0.35, 4.4, 1.6); await shot('bench-scared');
  console.log('after', JSON.stringify(await ev(() => window.__bs.map(p => ({ st: p.state, bench: !!p.bench, sitters: window.__bench.sitters })))));
}

// ages and face shapes: the same person at 25, 45 and 64, and a spread of random faces
export async function ages({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 11; document.getElementById('hud').hidden = true; for (const v of [...cb.Vehicles.list]) v.remove(); cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const base = { glasses: false, hat: false, phone: false, jacket: false, mood: 0.1 };
    const looks = [];
    for (const age of [0, 0.5, 1]) looks.push(F(Object.assign({}, base, { fem: false, skin: '#e0ac83', hairStyle: 'short', hair: age > 0.6 ? '#b5b0a8' : '#5a3d24', beardAmt: 0.25, age, face: [0, 0, 0, 0, 0], shirt: '#2d4fa1', pants: '#26324a' })));
    for (const age of [0, 0.5, 1]) looks.push(F(Object.assign({}, base, { fem: true, skin: '#c68c62', hairStyle: 'bob', hair: age > 0.6 ? '#a8a29a' : '#2a1e16', age, face: [0.2, 0, 0, 0, 0], shirt: '#7a1a22', pants: '#1a1a1e', skirt: null })));
    for (let i = 0; i < 4; i++) looks.push(F(Object.assign({}, base, { fem: i % 2 === 1 })));
    window.__gp = looks.map((look, i) => {
      const p = cb.Peds.spawnAt(P.x - 3, P.z - 7 + i * 1.4, { look, state: 'idle', h: -Math.PI / 2 });
      p.timer = 9999; p.speed = 0; p.curious = false;
      return p;
    });
    P.x -= 30;
  });
  await step(0.8);
  const cam = (i, ang, dist, hgt, look, fov = 35) => ev(([i, ang, dist, hgt, look, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look, fov]);
  for (let i = 0; i < 10; i++) { await cam(i, 0.25, 0.95, 1.6, 1.53, 32); await shot('face-' + i); }
  for (const i of [0, 2, 3, 5]) { await cam(i, 0.4, 2.7, 1.2, 0.9, 40); await shot('body-' + i); }
  console.log('looks', JSON.stringify(await ev(() => window.__gp.map(p => ({ fem: p.look.fem, age: +(p.look.age || 0).toFixed(2), face: p.look.face.map(v => +v.toFixed(2)), hair: p.look.hair, hs: p.look.hairStyle })))));
}

// faces very close: eyes, lashes, brows, lips, skin
export async function closeup({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 10; document.getElementById('hud').hidden = true; for (const v of [...cb.Vehicles.list]) v.remove(); cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const base = { glasses: false, hat: false, phone: false, jacket: false, mood: 0.1, height: 1, age: 0 };
    const looks = [
      F(Object.assign({}, base, { fem: false, skin: '#e0ac83', hairStyle: 'short', hair: '#3a2a1e', beardAmt: 0.2, face: [0, 0, 0, 0, 0], shirt: '#2d4fa1', sleeve: 0.22, neck: 0.06, topKind: 2 })),
      F(Object.assign({}, base, { fem: true, skin: '#c68c62', hairStyle: 'long', hair: '#2a1e16', face: [0.3, 0, 0, 0, 0], shirt: '#7a1a22', sleeve: 0.22, neck: 0.06, topKind: 2, skirt: null })),
      F(Object.assign({}, base, { fem: false, skin: '#8a5a3b', hairStyle: 'buzz', hair: '#1b1612', beardAmt: 0.7, face: [0.7, 0, 0.3, 0, 0], shirt: '#f2efe6', sleeve: 0.22, neck: 0.06, topKind: 2 })),
    ];
    window.__gp = looks.map((look, i) => { const p = cb.Peds.spawnAt(P.x - 3, P.z - 3 + i * 2, { look, state: 'idle', h: -Math.PI / 2 }); p.timer = 9999; p.speed = 0; p.curious = false; return p; });
    P.x -= 30;
  });
  await step(0.6);
  const cam = (i, ang, dist, dy, fov = 30) => ev(([i, ang, dist, dy, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera, e = p.rig.w[2].elements;
    // the eyes: about 0.155 above the neck joint, a little forward
    const hx = e[12] + e[4] * 0.155 + e[8] * 0.06, hy = e[13] + e[5] * 0.155 + e[9] * 0.06, hz = e[14] + e[6] * 0.155 + e[10] * 0.06;
    const a = p.h + ang; c.position.set(hx + Math.sin(a) * dist, hy + dy, hz + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(hx, hy - 0.02, hz);
  }, [i, ang, dist, dy, fov]);
  for (let i = 0; i < 3; i++) { await cam(i, 0.2, 0.5, 0.01); await shot('close-' + i); await cam(i, 0.9, 0.42, 0.0, 22); await shot('eye-' + i); }
  // the eyes turned: left, right, down
  for (const [nm, gz] of [['left', [0.4, 0]], ['right', [-0.4, 0]], ['down', [0, 0.35]]]) {
    await ev((gz) => { for (const p of window.__gp) p.rig.gazeForce = gz; }, gz);
    await step(0.15);
    await cam(1, 0.0, 0.5, 0.01); await shot('gaze-' + nm);
  }
}

// more street life: a phone call, a jogger, two walkers passing each other, a barge
export async function life2({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 8; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  // a call
  await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const p = cb.Peds.spawnAt(P.x + 2.5, P.z + 1, { state: 'idle', h: P.h + Math.PI + 0.6, look: cb.fillLook({ phone: true, fem: true, hairStyle: 'ponytail', jacket: false }) });
    p.timer = 9999; p.phoneMode = 'call'; p.phoneT = 999; p.curious = false; window.__c = p;
  });
  await step(1.5);
  const camP = (p, ang, dist, hgt, look, fov = 40) => ev(([ang, dist, hgt, look, fov, nm]) => {
    const cb = window.__cb, p = window[nm], c = cb.camera, a = p.h + ang;
    c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [ang, dist, hgt, look, fov, p]);
  await camP('__c', 0.5, 2.2, 1.6, 1.35); await shot('call-front');
  await camP('__c', -1.2, 1.6, 1.65, 1.45); await shot('call-side');
  // two walkers coming toward each other on the same sidewalk
  const w = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    cb.Peds.clear();
    const a = cb.Peds.spawnAt(P.x + 6, P.z, { state: 'walk' }), b = cb.Peds.spawnAt(P.x + 6, P.z, { state: 'walk' });
    if (!a.block) return null;
    a.dir = 1; b.dir = -1; b.s = a.s + 9; a.speed = 1.3; b.speed = 1.3; a.curious = b.curious = false;
    window.__wa = a; window.__wb = b; window.__minD = 99;
    return { s: a.s, per: a.block.per };
  });
  console.log('walkers', JSON.stringify(w));
  if (w) {
    for (let k = 0; k < 16; k++) {
      await step(0.25);
      await ev(() => { const a = window.__wa, b = window.__wb; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < window.__minD) window.__minD = d; });
    }
    console.log('closest pass', await ev(() => window.__minD.toFixed(2)));
  }
  // a jogger
  await ev(() => {
    const cb = window.__cb, P = cb.Player;
    cb.Peds.clear();
    const look = cb.fillLook({ fem: false, jacket: false, phone: false, topKind: 2, sleeve: -0.12, neck: 0.25, shirt: '#c43c3c', shorts: true, bottomKind: 2, pants: '#141416', shoe: 'sneaker' });
    const p = cb.Peds.spawnAt(P.x + 6, P.z, { state: 'walk', look });
    p.jogger = true; p.speed = 2.9; p.anim.jog = 1; p.curious = false; window.__j = p;
  });
  await step(1.2);
  await camP('__j', 1.2, 4.5, 1.4, 0.9, 45); await shot('jogger');
  console.log('jogger', JSON.stringify(await ev(() => { const p = window.__j; return { st: p.state, run: +p.anim.run.toFixed(2), gs: +p.gs.toFixed(2) }; })));
  // barging into someone
  const bg = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    cb.Peds.clear();
    const p = cb.Peds.spawnAt(P.x + Math.sin(P.h) * 0.45, P.z + Math.cos(P.h) * 0.45, { state: 'idle', h: P.h });
    p.timer = 9999; window.__bp = p;
    P.vx = Math.sin(P.h) * 5; P.vz = Math.cos(P.h) * 5;
    cb.Peds.separate();
    return { annoy: p.annoyT || 0 };
  });
  console.log('barge', JSON.stringify(bg));
  await step(0.6);
  await ev(() => { const cb = window.__cb, p = window.__bp, P = cb.Player, c = cb.camera; c.position.set(P.x - Math.sin(P.h) * 1.0 + 0.3, P.y + 1.7, P.z - Math.cos(P.h) * 1.0); c.fov = 45; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + 1.45, p.z); });
  await shot('barge');
}

// backpacks
export async function bag({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 12; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const looks = [F({ fem: false, backpack: true, bagCol: '#2a4a6a', jacket: false, phone: false, shirt: '#e9e2d0', topKind: 2, sleeve: 0.22, neck: 0.06 }),
                   F({ fem: true, backpack: true, bagCol: '#16171a', jacket: false, phone: false, shirt: '#c46a8a', topKind: 2, sleeve: -0.12, neck: 2.3, skirt: null })];
    window.__gp = looks.map((look, i) => { const p = cb.Peds.spawnAt(P.x - 3, P.z - 1 + i * 2, { look, state: 'idle', h: -Math.PI / 2 }); p.timer = 9999; p.speed = 0; p.curious = false; return p; });
    P.x -= 30;
  });
  await step(0.6);
  const cam = (i, ang, dist, hgt, look, fov = 40) => ev(([i, ang, dist, hgt, look, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look, fov]);
  for (const i of [0, 1]) {
    await cam(i, Math.PI - 0.4, 2.2, 1.5, 1.15); await shot('back-' + i);
    await cam(i, 1.5, 2.0, 1.4, 1.15); await shot('side-' + i);
    await cam(i, 0.4, 2.2, 1.5, 1.15); await shot('front-' + i);
  }
  // walking
  await ev(() => { for (const p of window.__gp) { p.state = 'walk'; p.attachToRing(); p.speed = 1.3; } });
  await step(1.2);
  await cam(0, Math.PI - 0.8, 3.0, 1.6, 1.1); await shot('walk');
}

// people waiting at a signalled crossing, then crossing when the cross traffic stops
export async function xwalk({ ev, shot, step, tp }) {
  const n = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    let best = null, bd = 1e9;
    for (const n of cb.Signals.nodes.values()) {
      if (n.type !== 'signal') continue;
      const d = (n.i * 80 - P.x) ** 2 + (n.j * 80 - P.z) ** 2;
      if (d < bd) { bd = d; best = n; }
    }
    return best ? { i: best.i, j: best.j } : null;
  });
  console.log('node', JSON.stringify(n));
  if (!n) return;
  await tp(n.i * 80 + 14, n.j * 80 + 14, Math.PI * 1.25);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 15; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  const r = await ev(([ni, nj]) => {
    const cb = window.__cb, out = [];
    // the block to the south-east of the node; its corner 0 is nearest the node
    for (let k = 0; k < 5; k++) {
      const p = cb.Peds.spawnAt(ni * 80 + 9 + k * 0.6, nj * 80 + 9, { state: 'walk' });
      if (!p.block) continue;
      p.curious = false;
      p.tryCross(0);
      out.push(p);
    }
    window.__xw = out;
    return out.map(p => p.state);
  }, [n.i, n.j]);
  console.log('after tryCross', JSON.stringify(r));
  const states = [];
  for (let k = 0; k < 12; k++) {
    await step(2);
    states.push(await ev(() => window.__xw.map(p => p.state[0]).join('') + ' z' + window.__cb.Signals.state(window.__xw[0].xwait ? window.__xw[0].xwait.n : window.__cb.Signals.control(Math.round(window.__xw[0].x / 80), Math.round(window.__xw[0].z / 80)) || { off: 0 }, 'z')));
    if (k === 1) {
      await ev(([ni, nj]) => { const cb = window.__cb, c = cb.camera; c.position.set(ni * 80 + 16, cb.Player.y + 2.2, nj * 80 + 16); c.fov = 50; c.updateProjectionMatrix(); c.lookAt(ni * 80 + 9, cb.Player.y + 1, nj * 80 + 9); }, [n.i, n.j]);
      await shot('waiting');
    }
  }
  console.log('states', JSON.stringify(states));
}

// new clothes and hair: straight trousers, T-shirt sleeves, curly and wavy hair, standing habits
export async function clothes2({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 11; document.getElementById('hud').hidden = true; for (const v of [...cb.Vehicles.list]) v.remove(); cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const base = { glasses: false, hat: false, phone: false, jacket: false, backpack: false, age: 0.05 };
    const looks = [
      F(Object.assign({}, base, { fem: false, hairStyle: 'curly', hair: '#2a1e16', skin: '#a8714a', shirt: '#2d4fa1', topKind: 2, sleeve: 0.22, neck: 0.06, pants: '#26324a', bottomKind: 0, straight: true, shorts: false })),
      F(Object.assign({}, base, { fem: true, hairStyle: 'curly', hair: '#1b1612', skin: '#8a5a3b', shirt: '#f2efe6', topKind: 2, sleeve: 0.22, neck: 0.06, pants: '#3a3f47', bottomKind: 1, straight: true, skirt: null, shorts: false })),
      F(Object.assign({}, base, { fem: true, hairStyle: 'wavy', hair: '#5a3d24', skin: '#e0ac83', shirt: '#7a1a22', topKind: 2, sleeve: 0.22, neck: 1.35, pants: '#2f4a6b', bottomKind: 0, straight: false, skirt: null, shorts: false })),
      F(Object.assign({}, base, { fem: false, hairStyle: 'short', hair: '#3a2a1e', skin: '#f1c9a5', shirt: '#d4892a', topKind: 1, collar: true, neck: 3.08, sleeve: 0.22, pants: '#b9ae96', bottomKind: 1, straight: true, shorts: false })),
    ];
    window.__gp = looks.map((look, i) => {
      const p = cb.Peds.spawnAt(P.x - 3, P.z - 3 + i * 2, { look, state: 'idle', h: -Math.PI / 2 });
      p.timer = 9999; p.speed = 0; p.curious = false;
      p.anim.stance = ['pockets', 'behind', 'hips', null][i]; p.anim.stanceW = 1;
      return p;
    });
    P.x -= 30;
  });
  await step(1.0);
  const cam = (i, ang, dist, hgt, look, fov = 40) => ev(([i, ang, dist, hgt, look, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look, fov]);
  for (let i = 0; i < 4; i++) { await cam(i, 0.4, 2.6, 1.3, 0.95); await shot('front-' + i); await cam(i, Math.PI - 0.5, 2.4, 1.4, 1.1); await shot('back-' + i); }
  await cam(0, 0.25, 1.0, 1.6, 1.55, 35); await shot('curly-m-face');
  await cam(1, 0.25, 1.0, 1.6, 1.5, 35); await shot('curly-f-face');
  // walking: trousers and sleeves in motion
  await ev(() => { for (const p of window.__gp) { p.state = 'walk'; p.attachToRing(); p.speed = 1.35; } });
  await step(1.4);
  await cam(0, 1.2, 3.2, 1.3, 0.9, 45); await shot('walk-0');
  await cam(3, 1.2, 3.2, 1.3, 0.9, 45); await shot('walk-3');
}

// the player's wardrobe, each outfit on the player
export async function outfits({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 12; document.getElementById('hud').hidden = true; });
  const n = await ev(() => window.__cb.Homes.shopItems ? 6 : 6);
  for (let i = 0; i < n; i++) {
    await ev((i) => { window.__cb.Homes.wear(i, true); }, i);
    await step(0.3);
    await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; const a = P.h + 0.5; c.position.set(P.x + Math.sin(a) * 2.6, P.y + 1.3, P.z + Math.cos(a) * 2.6); c.fov = 40; c.updateProjectionMatrix(); c.lookAt(P.x, P.y + 0.95, P.z); });
    await shot('outfit-' + i);
  }
}

// hoodies and loose shorts
export async function hoodies({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 16; document.getElementById('hud').hidden = true; for (const v of [...cb.Vehicles.list]) v.remove(); cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const base = { glasses: false, hat: false, phone: false, jacket: false, backpack: false, age: 0.05, mood: 0.1 };
    const hoodie = { hoodie: true, topKind: 2, sleeve: 1.02, long: true, neck: 0.06, hemY: 0.9, pattern: 6 };
    const looks = [
      F(Object.assign({}, base, hoodie, { fem: false, shirt: '#3a3d42', pants: '#26324a', bottomKind: 0, straight: true, shorts: false, hairStyle: 'short' })),
      F(Object.assign({}, base, hoodie, { fem: true, shirt: '#5a1a24', pants: '#1a1a1e', bottomKind: 2, skirt: null, shorts: false, hairStyle: 'ponytail' })),
      F(Object.assign({}, base, { fem: false, shirt: '#2d4fa1', topKind: 2, sleeve: 0.22, neck: 0.06, pants: '#c9b896', bottomKind: 1, shorts: true, looseShorts: true, hairStyle: 'buzz' })),
      F(Object.assign({}, base, hoodie, { fem: false, shirt: '#8a8f96', pants: '#3a3f47', bottomKind: 1, shorts: true, looseShorts: true, hairStyle: 'curly', backpack: true, bagCol: '#16171a' })),
    ];
    window.__gp = looks.map((look, i) => { const p = cb.Peds.spawnAt(P.x - 3, P.z - 3 + i * 2, { look, state: 'idle', h: -Math.PI / 2 }); p.timer = 9999; p.speed = 0; p.curious = false; p.anim.stance = null; return p; });
    P.x -= 30;
  });
  await step(0.8);
  const cam = (i, ang, dist, hgt, look, fov = 40) => ev(([i, ang, dist, hgt, look, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look, fov]);
  for (let i = 0; i < 4; i++) { await cam(i, 0.4, 2.5, 1.3, 1.0); await shot('front-' + i); await cam(i, Math.PI - 0.5, 2.3, 1.45, 1.15); await shot('back-' + i); }
}

// two friends walking side by side, chatting
export async function pairs({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 17; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  const r = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const a = cb.Peds.spawnAt(P.x + 5, P.z, { state: 'walk' }), c = cb.Peds.spawnAt(P.x + 5, P.z, { state: 'walk' });
    if (!a.block) return null;
    c.block = a.block; c.s = a.s; c.state = 'walk';
    for (const [p, side] of [[a, -1], [c, 1]]) { p.dir = 1; p.speed = 1.25; p.pairSide = side; p.latR = 0.3 + side * 0.34; p.curious = false; }
    a.partner = c; c.partner = a; a.pairT = 0.5;
    window.__pa = [a, c];
    return true;
  });
  if (!r) { console.log('no block'); return; }
  const log = [];
  for (let k = 0; k < 6; k++) {
    await step(1.2);
    log.push(await ev(() => { const [a, c] = window.__pa; return { d: +Math.hypot(a.x - c.x, a.z - c.z).toFixed(2), talk: [!!a.pairTalk, !!c.pairTalk], st: [a.state, c.state], pair: !!a.partner }; }));
    if (k === 3) {
      await ev(() => { const cb = window.__cb, [a, c] = window.__pa, cam = cb.camera; const mx = (a.x + c.x) / 2, mz = (a.z + c.z) / 2, h = a.h; cam.position.set(mx + Math.sin(h + 0.7) * 4.2, a.y + 1.6, mz + Math.cos(h + 0.7) * 4.2); cam.fov = 45; cam.updateProjectionMatrix(); cam.lookAt(mx, a.y + 1.1, mz); });
      await shot('pair');
    }
  }
  console.log('pair log', JSON.stringify(log));
}

// one walk cycle, frame by frame from the side (men and women)
export async function walkseq({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 12; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  const ok = await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const mk = (fem, dz) => { const p = cb.Peds.spawnAt(P.x + 6, P.z + dz, { state: 'walk', look: F({ fem, phone: false, backpack: false, jacket: false, shirt: '#2d4fa1', pants: '#26324a', topKind: 2, sleeve: 0.22, neck: 0.06, skirt: null, shorts: false, age: 0.1, hat: false, glasses: false }) }); p.dir = 1; p.speed = 1.35; p.curious = false; p.anim.stance = null; p.anim.armSwing = 1; p.anim.slouch = 0.02; p.anim.headDown = 0; return p; };
    const a = mk(false, 0), b = mk(true, 0.01);
    if (!a.block) return false;
    b.block = a.block; b.s = a.s + 3; b.state = 'walk';
    window.__ws = [a, b];
    return true;
  });
  if (!ok) return;
  await step(2.0);
  for (const i of [0, 1]) {
    for (let k = 0; k < 8; k++) {
      await step(0.1);
      await ev((i) => { const cb = window.__cb, p = window.__ws[i], c = cb.camera, h = p.h; c.position.set(p.x + Math.sin(h - Math.PI / 2) * 3.2, p.y + 1.0, p.z + Math.cos(h - Math.PI / 2) * 3.2); c.fov = 45; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + 0.95, p.z); }, i);
      await shot('w' + i + '-' + k);
    }
  }
}

// carrying: an iced coffee, a shopping bag, standing and walking
export async function carry({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 10; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const base = { phone: false, backpack: false, jacket: false, hat: false, glasses: false };
    const looks = [F(Object.assign({}, base, { fem: true, carry: 'cup', skirt: null })), F(Object.assign({}, base, { fem: false, carry: 'bag', bagCol: '#b8956a' })), F(Object.assign({}, base, { fem: true, carry: 'bag', bagCol: '#c46a8a', skirt: null })), F(Object.assign({}, base, { fem: false, carry: 'cup', phone: true }))];
    window.__gp = looks.map((look, i) => { const p = cb.Peds.spawnAt(P.x - 3, P.z - 3 + i * 2, { look, state: 'idle', h: -Math.PI / 2 }); p.timer = 9999; p.speed = 0; p.curious = false; p.anim.stance = null; if (i === 3) { p.phoneMode = 'text'; p.phoneT = 999; } return p; });
    P.x -= 30;
  });
  await step(1.0);
  const cam = (i, ang, dist, hgt, look, fov = 40) => ev(([i, ang, dist, hgt, look, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look, fov]);
  for (let i = 0; i < 4; i++) { await cam(i, 0.5, 2.4, 1.3, 1.0); await shot('stand-' + i); }
  await ev(() => { for (const p of window.__gp) { p.state = 'walk'; p.attachToRing(); p.speed = 1.3; } });
  await step(1.5);
  await cam(1, 1.4, 3.0, 1.3, 0.9, 45); await shot('walk-bag');
  await cam(0, 1.0, 2.8, 1.3, 0.9, 45); await shot('walk-cup');
}

// hats: knit beanies and straw sun hats next to the caps, near and far
export async function hats({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 10; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const base = { phone: false, backpack: false, jacket: false, glasses: false, carry: null };
    const looks = [
      F(Object.assign({}, base, { fem: false, hat: 'beanie', hatCol: '#7a1f2a', hairStyle: 'short' })),
      F(Object.assign({}, base, { fem: true, hat: 'beanie', hatCol: '#e6e0d4', hairStyle: 'long', skirt: null })),
      F(Object.assign({}, base, { fem: true, hat: 'sunhat', hatCol: '#d8c49a', hairStyle: 'wavy', skirt: null })),
      F(Object.assign({}, base, { fem: true, hat: 'sunhat', hatCol: '#2a2622', hairStyle: 'bun', skirt: null })),
      F(Object.assign({}, base, { fem: false, hat: 'cap', hatCol: '#2a3a5a', hairStyle: 'curly' })),
      F(Object.assign({}, base, { fem: true, hat: 'beanie', hatCol: '#b88a2a', hairStyle: 'curly', skirt: null }))];
    window.__gp = looks.map((look, i) => { const p = cb.Peds.spawnAt(P.x - 3, P.z - 5 + i * 1.6, { look, state: 'idle', h: -Math.PI / 2 }); p.timer = 9999; p.speed = 0; p.curious = false; p.anim.stance = null; return p; });
    P.x -= 30;
  });
  await step(1.0);
  const cam = (i, ang, dist, hgt, look, fov = 40) => ev(([i, ang, dist, hgt, look, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look, fov]);
  for (let i = 0; i < 6; i++) { await cam(i, 0.5, 1.1, 1.65, 1.55); await shot('head-' + i); }
  await cam(1, 2.6, 1.2, 1.7, 1.5); await shot('back-1');
  await cam(2, 2.4, 1.3, 1.7, 1.5); await shot('back-2');
  await cam(2, 0.3, 3.0, 1.4, 1.0, 45); await shot('full-2');
  // far: the whole row from across the street, on the far meshes
  await ev(() => { const cb = window.__cb; cb.Humans.nearIn = 0.5; cb.Humans.nearOut = 0.6; });
  await step(0.3);
  await cam(2, 0.0, 9.0, 1.6, 1.0, 45); await shot('far');
}

// resting mouths: how far the lips part at rest (an expression override per step)
export async function mouthtest({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 10; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const base = { phone: false, backpack: false, jacket: false, glasses: false, carry: null, hat: false, age: 0.1 };
    const looks = [F(Object.assign({}, base, { fem: false, hairStyle: 'short', skin: '#e0ac83' })), F(Object.assign({}, base, { fem: true, hairStyle: 'ponytail', skin: '#c68c62', skirt: null }))];
    window.__gp = looks.map((look, i) => { const p = cb.Peds.spawnAt(P.x - 3, P.z - 1 + i * 2, { look, state: 'idle', h: -Math.PI / 2 }); p.timer = 9999; p.speed = 0; p.curious = false; p.anim.stance = null; return p; });
    P.x -= 30;
  });
  const cam = (i) => ev((i) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + 0.25; c.position.set(p.x + Math.sin(a) * 0.62, p.y + 1.62, p.z + Math.cos(a) * 0.62); c.fov = 30; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + 1.6, p.z);
    p.rig && (p.rig.gazeForce = [0, 0]);
  }, i);
  for (const m of [0, -0.12, -0.25]) {
    await ev((m) => { for (const p of window.__gp) { p.anim.face = [0.08, m, 0]; if (p.rig) p.rig.gazeForce = [0, 0]; } }, m);
    await step(0.6);
    for (let i = 0; i < 2; i++) { await cam(i); await shot('m' + Math.round(-m * 100) + '-' + i); }
  }
}

// shopfronts: what's behind the glass, by day and by night, head-on and at an angle
export async function shops({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 11; document.getElementById('hud').hidden = true; });
  await step(0.5);
  const look = (yaw, hour, dx = 0, dz = 0) => ev(([yaw, hour, dx, dz]) => {
    const cb = window.__cb, P = cb.Player, c = cb.camera;
    cb.Time.hour = hour;
    c.position.set(P.x + dx, P.y + 1.6, P.z + dz); c.fov = 60; c.updateProjectionMatrix();
    c.lookAt(P.x + dx + Math.sin(yaw) * 10, P.y + 1.4, P.z + dz + Math.cos(yaw) * 10);
  }, [yaw, hour, dx, dz]);
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { await look(yaw, 11); await shot('day-' + Math.round(yaw * 57.3)); }
  await ev(() => { window.__cb.Time.hour = 21.5; });
  await step(1.0);
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { await look(yaw, 21.5); await shot('night-' + Math.round(yaw * 57.3)); }
}

// one shopfront view (for quick shader checks)
export async function shops1({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 11; document.getElementById('hud').hidden = true; });
  await step(0.3);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x, P.y + 1.6, P.z); c.fov = 60; c.updateProjectionMatrix(); c.lookAt(P.x, P.y + 1.4, P.z + 10); });
  await shot('day-0');
}

// standing about: arms folded, and the weight shifting from one leg to the other
export async function idle2({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 10; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const base = { phone: false, backpack: false, jacket: false, glasses: false, carry: null, hat: false, shape: [0.1, 0, 0.3] };
    const looks = [F(Object.assign({}, base, { fem: false })), F(Object.assign({}, base, { fem: true, skirt: null })), F(Object.assign({}, base, { fem: false })), F(Object.assign({}, base, { fem: true, skirt: null }))];
    window.__gp = looks.map((look, i) => { const p = cb.Peds.spawnAt(P.x - 3, P.z - 3 + i * 2, { look, state: 'idle', h: -Math.PI / 2 }); p.timer = 9999; p.speed = 0; p.curious = false; p.anim.stance = i < 2 ? 'folded' : null; p.anim.seed = i * 1.7 + 0.3; return p; });
    P.x -= 30;
  });
  await step(2.5);
  const cam = (i, ang, dist, hgt, look, fov = 40) => ev(([i, ang, dist, hgt, look, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look, fov]);
  await cam(0, 0.2, 2.2, 1.3, 1.1); await shot('folded-m');
  await cam(0, 1.2, 2.2, 1.3, 1.1); await shot('folded-m-side');
  await cam(1, 0.2, 2.2, 1.3, 1.1); await shot('folded-f');
  await cam(1, -0.9, 2.2, 1.3, 1.1); await shot('folded-f-side');
  for (let k = 0; k < 3; k++) {
    await cam(2, 0.0, 3.0, 1.1, 0.9); await shot('weight-m-' + k);
    await cam(3, 0.0, 3.0, 1.1, 0.9); await shot('weight-f-' + k);
    await step(4.0);
  }
}

// on a call: the phone stays at the ear while the head moves about
export async function calls({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 10; document.getElementById('hud').hidden = true; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  await ev(() => {
    const cb = window.__cb, P = cb.Player, F = cb.fillLook;
    const base = { phone: true, backpack: false, jacket: false, glasses: false, carry: null, hat: false };
    const looks = [F(Object.assign({}, base, { fem: false })), F(Object.assign({}, base, { fem: true, skirt: null }))];
    window.__gp = looks.map((look, i) => { const p = cb.Peds.spawnAt(P.x - 3, P.z - 1 + i * 2.5, { look, state: 'idle', h: -Math.PI / 2 }); p.timer = 9999; p.speed = 0; p.curious = true; p.phoneMode = 'call'; p.phoneT = 999; return p; });
    P.x -= 30;
  });
  await step(2.0);
  const cam = (i, ang, dist, hgt, look, fov = 40) => ev(([i, ang, dist, hgt, look, fov]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look, fov]);
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 2; i++) { await cam(i, 0.3, 0.9, 1.6, 1.52); await shot('call-' + i + '-' + k); }
    await step(3.5);
  }
  await cam(0, -1.2, 0.9, 1.6, 1.52); await shot('call-0-right');
  await cam(1, 1.3, 0.9, 1.6, 1.52); await shot('call-1-left');
}

// the neighbourhoods: Calder Flats (hard up) and the top of Northridge (money), from the street and from above
export async function hoods({ ev, shot, step, tp }) {
  const view = (x, y, z, lx, ly, lz, fov = 55) => ev(([x, y, z, lx, ly, lz, fov]) => { const c = window.__cb.camera; c.position.set(x, y, z); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(lx, ly, lz); }, [x, y, z, lx, ly, lz, fov]);
  const P = 80, HR = 7;
  await tp(3 * P + 50, 7 * P + HR + 2.5, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 11; document.getElementById('hud').hidden = true; });
  await step(2.0);
  await view(3 * P + 30, 1.7, 7 * P + HR + 2.5, 4 * P + 60, 1.4, 7 * P + 2); await shot('flats-street');
  await view(4 * P + 40, 1.7, 7 * P + HR + 1.5, 4 * P + 40, 1.0, 7 * P + 30); await shot('flats-yard');
  await view(3 * P - 20, 70, 6 * P - 30, 4 * P + 40, 0, 7 * P + 40, 50); await shot('flats-air');
  await view(5 * P + 60, 45, 9 * P + 10, 4 * P + 20, 0, 7 * P + 20, 55); await shot('flats-air2');
  await tp(5 * P + 30, 1 * P + HR + 2.5, Math.PI / 2);
  await step(2.0);
  await view(5 * P + 10, 1.7, 1 * P + HR + 2.5, 6 * P + 40, 1.4, 1 * P + 2); await shot('rich-street');
  await view(6 * P + 40, 1.7, 1 * P + HR + 1.5, 6 * P + 40, 1.4, 1 * P + 30); await shot('rich-front');
  await view(4 * P, 70, 0 - 20, 6 * P, 0, 1 * P + 20, 50); await shot('rich-air');
  await ev(() => { window.__cb.Time.hour = 21.5; });
  await step(1.0);
  await tp(3 * P + 50, 7 * P + HR + 2.5, Math.PI / 2);
  await step(1.0);
  await view(3 * P + 30, 1.7, 7 * P + HR + 2.5, 4 * P + 60, 1.4, 7 * P + 2); await shot('flats-night');
}

// walk-in shops: one of each kind of business, from inside and from the street
export async function shopin({ ev, shot, step, tp }) {
  const kinds = ['restaurant', 'cafe', 'bar', 'club', 'salon', 'laundry', 'gym', 'store', 'clothes', 'office', 'arcade', 'gallery', 'jewelry'];
  const info = await ev(() => { const S = window.__cb.Shops; return { n: S.list.length, kinds: S.list.reduce((m, s) => { m[s.kind] = (m[s.kind] || 0) + 1; return m; }, {}) }; });
  console.log('shops', JSON.stringify(info));
  await ev(() => { document.getElementById('hud').hidden = true; });
  for (const k of kinds) {
    const s = await ev((k) => {
      const cb = window.__cb, S = cb.Shops;
      const list = S.list.filter(s => s.kind === k && s.D > 5.5 && (s.ru1 - s.ru0) > 4.4);
      const s = list[0] || S.list.find(s => s.kind === k);
      if (!s) return null;
      cb.Time.hour = k === 'club' ? 23.5 : k === 'bar' ? 21 : 13;
      return { id: s.id, name: s.name, kind: s.kind, x: s.inn.x, z: s.inn.z, face: s.face, W: s.ru1 - s.ru0, D: s.D };
    }, k);
    if (!s) { console.log('no shop of kind', k); continue; }
    console.log('shop', JSON.stringify(s));
    await tp(s.x, s.z, s.face);
    await step(1.6);
    const cam = (lx, ly, lz, tx, ty, tz) => ev(([id, lx, ly, lz, tx, ty, tz]) => {
      const cb = window.__cb, s = cb.Shops.list[id], W = s.W, c = cb.camera;
      const P = (u, o) => [W.ax + W.tx * (s.ru0 + u) + W.nx * o, W.az + W.tz * (s.ru0 + u) + W.nz * o];
      const a = P(lx, lz), b = P(tx, tz);
      c.position.set(a[0], ly, a[1]); c.fov = 70; c.updateProjectionMatrix(); c.lookAt(b[0], ty, b[1]);
    }, [s.id, lx, ly, lz, tx, ty, tz]);
    await cam(s.W - 0.4, 2.1, -0.5, s.W * 0.35, 1.0, -s.D * 0.85); await shot(k + '-in');
    await cam(s.W * 0.5, 1.7, 6.0, s.W * 0.5, 1.4, -s.D * 0.5); await shot(k + '-out');
    const prompt = await ev(() => document.getElementById('prompt') ? document.getElementById('prompt').textContent : '');
    console.log('prompt', k, prompt);
  }
}

// walking into a restaurant through its door, ordering at the counter, then holding up the till
export async function shopwalk({ ev, shot, step, press, state, tp }) {
  await ev(() => { document.getElementById('hud').hidden = false; });
  const s = await ev(() => {
    const cb = window.__cb; cb.Time.hour = 13;
    const P = cb.Player, S = cb.Shops;
    const sh = S.list.filter(s => s.kind === 'restaurant' && s.D > 6 && (s.ru1 - s.ru0) > 4.6).sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z))[0];
    return sh && { id: sh.id, name: sh.name, ox: sh.out.x, oz: sh.out.z, face: sh.face };
  });
  console.log('target', JSON.stringify(s));
  await tp(s.ox, s.oz, s.face);
  await step(1.2);
  await shot('at-door');
  await step(1.4, ['KeyW']);
  const inside = await ev(() => { const I = window.__cb.Interiors; return I.inside ? I.inside.id : null; });
  console.log('walked in', inside === s.id, inside);
  await shot('walked-in');
  const sp = await ev((id) => { const I = window.__cb.Interiors, rec = I.built.get(id); return rec && rec.spots[0] && { x: rec.spots[0].x, z: rec.spots[0].z, text: rec.spots[0].text }; }, s.id);
  console.log('spot', JSON.stringify(sp));
  if (sp) {
    await ev(([x, z]) => { const P = window.__cb.Player; P.x = x; P.z = z; P.health = 40; }, [sp.x, sp.z]);
    await step(0.4);
    await state('at counter');
    const pr = await ev(() => document.getElementById('prompt').textContent);
    console.log('prompt', pr);
    await press('KeyE');
    await step(0.3);
    await state('after order');
    await shot('ordered');
    // the hold-up: a pistol, aimed at the cashier
    await ev(() => { const cb = window.__cb; cb.Arsenal.give('pistol', 48); cb.Arsenal.select('pistol'); });
    await step(0.5);
    const tgt = await ev((id) => {
      const cb = window.__cb, rec = cb.Interiors.built.get(id), P = cb.Player;
      const st = rec.peds.find(p => p.staff === 'cashier') || rec.peds.find(p => p.staff);
      if (!st) return null;
      cb.CameraRig.yaw = Math.atan2(P.x - st.x, P.z - st.z);
      return { x: st.x, z: st.z, role: st.staff };
    }, s.id);
    console.log('staff', JSON.stringify(tgt));
    await step(3.2, ['KeyK']);
    await state('after holdup');
    await shot('holdup');
  }
}

// ---------------- Police HQ: outside, the lobby, the rooms, the lot and the fleet ----------------
export async function hq({ ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Time.hour = +(window.__hour || 11); });
  const cam = (x, y, z, lx, ly, lz, fov = 60) => ev(([x, y, z, lx, ly, lz, fov]) => { const c = window.__cb.camera; c.position.set(x, y, z); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(lx, ly, lz); }, [x, y, z, lx, ly, lz, fov]);
  await tp(280, 406, Math.PI);
  await step(3);
  await state('front');
  const info = await ev(() => { const cb = window.__cb, H = cb.HQLife; return { fleet: H.fleet.filter(r => r.v).length, staff: H.staff.length, rooms: cb.PHQ.rooms.length, walls: cb.PHQ.walls.length }; });
  console.log('hq', JSON.stringify(info));
  await cam(280, 2.2, 392, 280, 6, 420, 62); await shot('front');
  await cam(258, 1.8, 396, 285, 5, 425, 62); await shot('front-angle');
  await cam(330, 12, 470, 290, 2, 450, 60); await shot('lot-high');
  // walk in
  await tp(280, 412.5, 0); await step(1.5, ['KeyW']); await step(0.5);
  await state('lobby');
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = 0; });
  await step(0.3); await shot('lobby-player');
  await cam(272.5, 1.75, 415.2, 284, 1.6, 421, 70); await shot('lobby');
  await cam(287.5, 2.0, 415.5, 275, 1.2, 418, 70); await shot('lobby-2');
  await cam(253.5, 2.2, 415.2, 266, 1.0, 421, 70); await shot('detectives');
  await cam(256.5, 2.2, 426.8, 253, 1.0, 436, 70); await shot('cells');
  await cam(269.5, 1.7, 427, 270, 1.4, 436, 70); await shot('observation');
  await cam(275.5, 2.6, 426.6, 282, 1.0, 438, 70); await shot('rollcall');
  await cam(292, 2.2, 426.2, 292, 1.0, 434, 70); await shot('lockers');
  await cam(297.3, 1.8, 426.4, 297.3, 1.2, 436, 70); await shot('armory');
  await cam(302.4, 2.0, 431.8, 306, 1.0, 427, 70); await shot('break');
  await cam(263, 2.5, 425, 285, 1.6, 425, 70); await shot('corridor');
  await cam(299, 2.0, 415.2, 300.4, 1.0, 421, 70); await shot('captain');
  // the lot
  await cam(258, 2.4, 449, 300, 1.0, 447, 70); await shot('lot-row');
  await cam(268, 3.5, 450, 290, 1.0, 463, 70); await shot('carport');
  await cam(256, 2.4, 451, 260, 1.4, 462, 70); await shot('garage');
  await cam(318, 2, 451, 300, 1, 451, 60); await shot('gate');
  // trespass: stand in the corridor
  await tp(285, 424.3, 0); await step(18);
  await state('trespass');
}

// ---------------- Fort Arroyo: the gate, the post, its buildings, enlisting, a tank, trespassing ----------------
export async function base({ ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Time.hour = +(window.__hour || 9); document.getElementById('hud').hidden = false; });
  const cam = (x, y, z, lx, ly, lz, fov = 62) => ev(([x, y, z, lx, ly, lz, fov]) => { const c = window.__cb.camera; c.position.set(x, y, z); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(lx, ly, lz); }, [x, y, z, lx, ly, lz, fov]);
  const only = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  await tp(-40, 560, -Math.PI / 2);
  await step(3);
  await state('outside gate');
  const info = await ev(() => { const cb = window.__cb, B = cb.BaseLife, A = cb.BASE; return { fleet: B.fleet.filter(r => r.v).length, fleetAll: B.fleet.length, staff: B.staff.length, pop: B.pop, bldgs: A.bldgs.length, ready: cb.FortArroyo.ready, ground: [-40, -70, -86, -100].map(x => +cb.groundHeight(x, 560).toFixed(2)) }; });
  console.log('base', JSON.stringify(info));
  // let the motor pool fill (one vehicle a frame)
  await step(3);
  if (want('out')) {
    await cam(-28, 2.6, 560, -100, 2.5, 560, 60); await shot('approach');
    await cam(-68, 2.2, 549, -90, 1.6, 562, 62); await shot('gate');
    await cam(-60, 95, 720, -210, 0, 600, 60); await shot('overview');
    await cam(-110, 70, 430, -270, 0, 520, 60); await shot('airfield');
    await cam(-340, 6, 300, -370, 0, 620, 60); await shot('runway');
    await cam(-160, 3.2, 628, -176, 1.0, 603, 62); await shot('parade');
    await cam(-150, 3.5, 880, -150, 1.0, 930, 62); await shot('range');
    const rows = await ev(() => { const o = {}; for (const r of window.__cb.BaseLife.fleet) { if (!r.v) continue; const k = r.bay.row || 'x'; (o[k] = o[k] || { n: 0, x: 0, z: 0, types: [] }); o[k].n++; o[k].x += r.bay.x; o[k].z += r.bay.z; if (!o[k].types.includes(r.v.t.name)) o[k].types.push(r.v.t.name); } for (const k in o) { o[k].x /= o[k].n; o[k].z /= o[k].n; } return o; });
    console.log('rows', JSON.stringify(rows));
    for (const [k, r] of Object.entries(rows)) { await cam(r.x + 22, 9, r.z + 18, r.x, 0.5, r.z, 60); await shot('row-' + k); }
  }
  if (want('in')) {
    const ins = [['vcc', -95, 2.0, 543, -104, 1.2, 526], ['vcc-2', -102, 1.8, 527.6, -102, 1.0, 543], ['hq-lobby', -157.5, 1.7, 545.2, -163, 1.3, 538], ['hq-corridor', -142, 1.8, 536, -180, 1.4, 536], ['hq-ops', -155, 2.2, 532.5, -163, 1.2, 516], ['hq-cdr', -171.4, 1.9, 522.6, -178, 1.0, 515], ['hq-conf', -168.4, 2.0, 545, -180, 1.0, 541], ['armory', -116.5, 2.0, 537.5, -126, 1.2, 520], ['barracks', -149, 2.0, 668, -195, 1.0, 668], ['dfac', -137, 2.2, 689, -112, 1.0, 664], ['px', -137.5, 2.0, 748, -110, 1.0, 734], ['gym', -101, 2.6, 615.5, -76, 1.0, 648], ['motor', -294, 4, 642, -318, 1, 616], ['hangar', -248, 5.5, 436, -225, 1.5, 413], ['clinic', -138.6, 1.9, 720.8, -135.5, 1.0, 704.5], ['clinic-exam', -125.6, 2.0, 711.2, -128.2, 0.9, 704], ['clinic-ward', -113.2, 2.1, 711.2, -117.5, 0.7, 703], ['fire', -282.5, 3.2, 574.5, -294, 1.2, 563], ['artillery', -290, 6, 755, -308, 1, 741]];
    for (const [k, x, y, z, lx, ly, lz] of ins) {
      await tp(x, z, 0); await step(0.2);
      await cam(x, y, z, lx, ly, lz, 70); await shot('in-' + k);
    }
  }
  if (want('enlist')) {
    await tp(-102, 531.2, Math.PI); await step(0.6);
    let pr = await ev(() => document.getElementById('prompt').textContent);
    console.log('prompt at recruiter', pr);
    await press('KeyE'); await step(0.6);
    const after = await ev(() => { const cb = window.__cb; return { enlisted: cb.Save.d.army.enlisted, pattern: cb.Player.look.pattern, hat: cb.Player.look.hat, zone: cb.baseZone(cb.Player.x, cb.Player.z) }; });
    console.log('enlisted', JSON.stringify(after));
    await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = 0; });
    await step(1.2); await shot('enlisted');
    await tp(-123.5, 529.8, Math.PI); await step(0.5);
    pr = await ev(() => document.getElementById('prompt').textContent);
    console.log('prompt at arms', pr);
    await press('KeyE'); await step(0.3);
    const g = await ev(() => { const cb = window.__cb; return { rifle: cb.Arsenal.ammo('rifle'), nades: cb.Arsenal.ammo('grenade'), armor: cb.Player.armor }; });
    console.log('arms', JSON.stringify(g));
    await tp(-135.3, 745.2, -Math.PI / 2); await step(0.5);
    pr = await ev(() => document.getElementById('prompt').textContent);
    console.log('prompt at px', pr);
    await press('KeyE'); await step(0.2);
    const shop = await ev(() => ({ open: window.__cb.HUD.shopOpen, rows: [...document.querySelectorAll('#shopRows .nm')].map(e => e.textContent) }));
    console.log('px', JSON.stringify(shop));
    await shot('px-shop');
    await ev(() => window.__cb.HUD.closeShop());
    await state('enlisted');
  }
  if (want('tank')) {
    const t = await ev(() => {
      const cb = window.__cb, r = cb.BaseLife.fleet.find(r => r.v && r.v.t.tracked && r.v.t.turret === 'mbt');
      if (!r) return null;
      const v = r.v; cb.Game.enterVehicle(v); cb.CameraRig.yaw = v.h + Math.PI;
      return { x: v.x, z: v.z, h: v.h, name: v.t.name };
    });
    console.log('tank', JSON.stringify(t));
    if (t) {
      await step(1.0);
      await shot('tank-in');
      await step(3, ['KeyW']);
      await state('tank drove');
      await step(2, ['KeyW', 'KeyA']);
      await state('tank turned');
      await shot('tank-moving');
      const f = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; if (!v || !v.turret) return null; v.reloadT = 0; cb.Armor.fire(v, true); return { yaw: v.turretYaw, pitch: v.gunPitch, shells: cb.Armor.shells.length }; });
      console.log('fired', JSON.stringify(f));
      await step(0.1); await shot('tank-fire');
      await step(1.2); await shot('tank-after');
      await state('after fire');
      await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); cb.Police.reset(); });
      await step(0.5);
    }
  }
  if (want('trespass')) {
    await ev(() => { const cb = window.__cb; cb.Save.d.army.enlisted = false; cb.Police.reset(); cb.BaseLife.alarm = false; cb.BaseLife.tres.t = 0; cb.BaseLife.tres.stage = 0; });
    await tp(-200, 640, 0);
    await step(1.0);
    await state('trespass 1s');
    await step(13);
    await state('trespass 14s');
    await step(8);
    await state('trespass 22s');
    const g = await ev(() => { const cb = window.__cb, B = cb.BaseLife; return { alarm: B.alarm, guards: B.staff.filter(p => p.state === 'cop').length }; });
    console.log('alarm', JSON.stringify(g));
    await shot('trespass');
  }
}

// ---------------- aircraft: the helicopters and the jet, flown ----------------
export async function air({ ev, shot, step, press, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Time.hour = +(window.__hour || 10); document.getElementById('hud').hidden = false; cb.Peds.clear && cb.Peds.clear(); });
  const cam = (x, y, z, lx, ly, lz, fov = 60) => ev(([x, y, z, lx, ly, lz, fov]) => { const c = window.__cb.camera; c.position.set(x, y, z); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(lx, ly, lz); }, [x, y, z, lx, ly, lz, fov]);
  const only = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const info = () => ev(() => { const cb = window.__cb, v = cb.Player.vehicle; if (!v) return { foot: [cb.Player.x.toFixed(1), cb.Player.y.toFixed(1), cb.Player.z.toFixed(1)], chute: !!cb.Player.chute, hp: cb.Player.health | 0 }; return { t: v.type, x: +v.x.toFixed(1), y: +v.y.toFixed(1), z: +v.z.toFixed(1), h: +v.h.toFixed(2), sp: +(Math.hypot(v.vx, v.vz, v.vy) * 3.6).toFixed(0), vy: +v.vy.toFixed(1), spool: +(v.spool || 0).toFixed(2), thr: +(v.thr || 0).toFixed(2), gnd: v.onGround, hp: v.health | 0, dead: v.dead, floor: +(v.floorY || 0).toFixed(1), pitch: +(v.pitchA || 0).toFixed(2), roll: +(v.rollA || 0).toFixed(2) }; });
  // the gallery: each type on open ground
  if (want('gallery')) {
    for (const t of (process.env.TYPES || 'uh,ah,ch,fj,pheli').split(',')) {
      await ev((t) => { const cb = window.__cb; for (const v of [...cb.Vehicles.list]) if (v.galleryAir) v.remove(); const v = cb.Vehicles.spawn(t, -300, 600, Math.PI / 2, { parked: true }); v.galleryAir = true; window.__gv = v; cb.Player.place(-300, 640, 0); }, t);
      await step(0.3);
      const L = await ev(() => window.__gv.t.L);
      let n = 0;
      for (const [a, d, hgt] of [[0.75, 1.05, 0.32], [2.4, 1.05, 0.45], [-1.57, 0.95, 0.12], [3.14, 1.1, 0.5]]) {
        await ev(([a, d, hgt, L]) => { const cb = window.__cb, v = window.__gv, c = cb.camera; const ang = v.h + a; c.position.set(v.cx + Math.sin(ang) * d * L, v.y + 1.5 + hgt * L, v.cz + Math.cos(ang) * d * L); c.fov = 45; c.updateProjectionMatrix(); c.lookAt(v.cx, v.y + 1.6, v.cz); }, [a, d, hgt, L]);
        await shot(t + '-' + (n++));
      }
    }
    await ev(() => { for (const v of [...window.__cb.Vehicles.list]) if (v.galleryAir) v.remove(); });
  }
  // a utility helicopter: spin up, climb, fly forward, turn, then jump out
  if (want('heli')) {
    await ev(() => { const cb = window.__cb; const v = cb.Vehicles.spawn('uh', -300, 600, Math.PI / 2, { parked: true }); cb.Game.enterVehicle(v); cb.CameraRig.yaw = v.h + Math.PI; window.__hv = v; });
    await step(1); console.log('heli 1s', JSON.stringify(await info()));
    await step(4, ['Space']); console.log('heli spool+climb', JSON.stringify(await info()));
    await step(4, ['Space']); console.log('heli climbing', JSON.stringify(await info()));
    await shot('heli-climb');
    await step(6, ['KeyW']); console.log('heli forward', JSON.stringify(await info()));
    await shot('heli-forward');
    await step(3, ['KeyW', 'KeyD']); console.log('heli turning', JSON.stringify(await info()));
    await shot('heli-turn');
    await step(4, ['KeyS']); console.log('heli braking', JSON.stringify(await info()));
    await step(3); console.log('heli hover', JSON.stringify(await info()));
    await shot('heli-hover');
    // jump out
    await press('KeyF'); await step(0.3);
    console.log('bailed', JSON.stringify(await info()));
    await step(1.5); console.log('falling', JSON.stringify(await info()));
    await shot('chute');
    await step(8); console.log('chute 8s', JSON.stringify(await info()));
    await step(12); console.log('chute 20s', JSON.stringify(await info()));
    console.log('abandoned heli', JSON.stringify(await ev(() => { const v = window.__hv; return { y: +v.y.toFixed(1), dead: v.dead, spool: +v.spool.toFixed(2), gnd: v.onGround, hp: v.health | 0 }; })));
    await state('after heli');
  }
  // the jet: take off from the runway, climb, fire
  if (want('jet')) {
    await ev(() => { const cb = window.__cb; if (cb.Player.vehicle) cb.Game.exitVehicle(true); cb.Player.place(-370, 300, 0); const v = cb.Vehicles.spawn('fj', -370, 300, 0, { parked: true }); cb.Game.enterVehicle(v); cb.CameraRig.yaw = v.h + Math.PI; cb.CameraRig.pitch = 0.12; window.__jv = v; });
    await step(2.5, ['KeyW']); console.log('jet throttle', JSON.stringify(await info()));
    await step(6, ['ShiftLeft']); console.log('jet rolling', JSON.stringify(await info()));
    await shot('jet-roll');
    await ev(() => { window.__cb.CameraRig.pitch = -0.25; window.__cb.CameraRig.lookT = 0; });
    await step(4, ['ShiftLeft']); console.log('jet rotate', JSON.stringify(await info()));
    await step(4); console.log('jet climb', JSON.stringify(await info()));
    await shot('jet-climb');
    await ev(() => { window.__cb.CameraRig.pitch = 0.1; window.__cb.CameraRig.yaw += 1.2; });
    await step(4); console.log('jet turn', JSON.stringify(await info()));
    await shot('jet-turn');
    await step(1.5, ['KeyD']); await shot('jet-roll2');
    await step(2); console.log('jet level', JSON.stringify(await info()));
  }
  // the attack helicopter: chin gun and rockets at a parked truck
  if (want('ah')) {
    await ev(() => { const cb = window.__cb; if (cb.Player.vehicle) cb.Game.exitVehicle(true); cb.Player.place(-300, 640, 0); const v = cb.Vehicles.spawn('ah', -300, 640, 0, { parked: true }); v.spool = 1; cb.Game.enterVehicle(v); cb.CameraRig.yaw = v.h + Math.PI; window.__av = v; const t = cb.Vehicles.spawn('cargo6', -300, 700, 0, { parked: true }); window.__tgt = t; });
    await step(5, ['Space']); console.log('ah up', JSON.stringify(await info()));
    await ev(() => { const cb = window.__cb; cb.CameraRig.pitch = 0.32; cb.CameraRig.yaw = window.__av.h + Math.PI; cb.CameraRig.lookT = 0; });
    await step(1.5);
    await shot('ah-aim');
    await ev(() => { const cb = window.__cb, v = window.__av; for (let k = 0; k < 6; k++) cb.Aircraft.rockets(v, true); });
    await step(0.25); await shot('ah-rockets');
    await step(1.5); await shot('ah-after');
    console.log('target', JSON.stringify(await ev(() => { const t = window.__tgt; return { hp: t.health | 0, dead: t.dead }; })));
    await state('after ah');
  }
}

export async function rocketdbg({ ev, step }) {
  await ev(() => { const cb = window.__cb; cb.Player.place(-285, 455, 0); const v = cb.Vehicles.spawn('ah', -285, 455, -Math.PI / 2, { parked: true }); v.spool = 1; cb.Game.enterVehicle(v); window.__av = v; });
  await step(4, ['Space']);
  const r = await ev(() => {
    const cb = window.__cb, v = window.__av, out = [];
    cb.CameraRig.yaw = v.h + Math.PI; cb.CameraRig.pitch = 0.3; cb.CameraRig.lookT = 0;
    cb.Game.frame(1 / 30);
    const A = cb.Armor.aimPoint(v);
    out.push({ heli: [v.x.toFixed(1), v.y.toFixed(1), v.z.toFixed(1)], aim: [A.x.toFixed(1), A.y.toFixed(1), A.z.toFixed(1)] });
    cb.Aircraft.rockets(v, true);
    out.push({ n: cb.Armor.shells.length, s: cb.Armor.shells.map(s => [s.kind, s.x.toFixed(1), s.y.toFixed(1), s.z.toFixed(1), s.dx.toFixed(2), s.dy.toFixed(2), s.dz.toFixed(2)]) });
    for (let k = 0; k < 4; k++) { cb.Game.frame(1 / 30); out.push({ k, n: cb.Armor.shells.length, s: cb.Armor.shells.map(s => [s.kind, s.x.toFixed(1), s.y.toFixed(1), s.z.toFixed(1)]) }); }
    const R = cb.Shots.cast(-286.5, v.y + 0.92, 455, -0.8, -0.3, 0, 3, null, v);
    out.push({ cast: R.kind, t: R.t, who: R.who ? (R.who === cb.Player ? 'player' : 'ped') : null });
    return out;
  });
  for (const o of r) console.log(JSON.stringify(o));
}

export async function floordbg({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; cb.Time.hour = 9; });
  const cam = (x, y, z, lx, ly, lz, fov = 70) => ev(([x, y, z, lx, ly, lz, fov]) => { const c = window.__cb.camera; c.position.set(x, y, z); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(lx, ly, lz); }, [x, y, z, lx, ly, lz, fov]);
  await tp(-95, 541.5, 0); await step(0.3);
  await cam(-95, 2.0, 541.5, -104, 1.2, 526); await shot('vcc-a');
  const info = await ev(() => {
    const cb = window.__cb, out = [];
    cb.scene.traverse(o => { if (o.isMesh && o.material === cb.PoliceHQ.mats.vct) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; out.push([b.min.x.toFixed(0), b.max.x.toFixed(0), b.min.y.toFixed(2), b.max.y.toFixed(2), b.min.z.toFixed(0), b.max.z.toFixed(0), o.visible, o.geometry.attributes.position.count]); } });
    return out;
  });
  console.log('vct meshes', JSON.stringify(info));
  await cam(-95, 2.0, 541.5, -100, 0.2, 536); await shot('vcc-down');
  await cam(-102, 1.7, 534, -102, 1.2, 520); await shot('vcc-b');
  await ev(() => { const cb = window.__cb; cb.scene.traverse(o => { if (o.isMesh && o.material && o.material.map && o.material.map.image && o.geometry.attributes.position.count === 4 * 0 + 6 && false) o.visible = false; }); });
}

export async function fleetdbg({ ev, step, tp }) {
  await tp(-150, 600, 0); await step(6);
  const r = await ev(() => window.__cb.BaseLife.fleet.map(f => [f.bay.type, f.bay.row, f.bay.x, f.bay.z, !!f.v, f.gone | 0, f.v ? +f.v.x.toFixed(1) : null, f.v ? +f.v.z.toFixed(1) : null]));
  for (const x of r) console.log(JSON.stringify(x));
}

export async function hangardbg({ ev, step, tp, shot }) {
  await tp(-248, 436, 0); await step(6);
  const r = await ev(() => window.__cb.BaseLife.fleet.filter(f => f.bay.row === 'air').map(f => { const v = f.v; return [f.bay.type, f.bay.x, f.bay.z, !!v, f.gone | 0, v ? [+v.x.toFixed(1), +v.y.toFixed(2), +v.z.toFixed(1), v.dead, v.asleep, v.health | 0, v.removed] : null]; }));
  for (const x of r) console.log(JSON.stringify(x));
  await ev(() => { const c = window.__cb.camera; c.position.set(-248, 5.5, 436); c.lookAt(-225, 1.5, 413); });
  await shot('hangar');
}

// ---------------- everyday life: the day's rhythm, café tables, carts, dogs, clubs, porches, buses, flights ----------------
export async function life({ ev, shot, step, state, tp }) {
  const cam = (x, y, z, lx, ly, lz, fov = 60) => ev(([x, y, z, lx, ly, lz, fov]) => { const c = window.__cb.camera; c.position.set(x, y, z); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(lx, ly, lz); }, [x, y, z, lx, ly, lz, fov]);
  const only = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const counts = (label) => ev((label) => { const cb = window.__cb, L = cb.CityLife; return { label, hour: cb.Time.hour.toFixed(1), pedK: +L.pedK.toFixed(2), carK: +L.carK.toFixed(2), peds: cb.Peds.list.length, civ: L.civCount(), cars: cb.Vehicles.list.filter(v => v.traffic).length, life: L.peds.size, walkers: L.walkers.filter(w => !w.gone).length, terr: L.terraces.length, carts: L.carts.length, buses: cb.Vehicles.list.filter(v => v.t.bus).length, bikes: cb.Vehicles.list.filter(v => v.t.moto).length, free: cb.Humans.free.length, ghosts: cb.Peds.list.filter(p => p.slot < 0).length, stats: Object.assign({}, L.stats) }; }, label);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 13; });
  await tp(5 * 80 + 40, 6 * 80 - 7, 0);
  await step(8);
  console.log('noon', JSON.stringify(await counts('noon')));
  if (want('terrace')) {
    const t = await ev(() => { const cb = window.__cb, L = cb.CityLife, P = cb.Player; const T = L.terraces.slice().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; return T && { x: T.x, z: T.z, name: T.s.name, nx: T.s.W.nx, nz: T.s.W.nz }; });
    console.log('terrace', JSON.stringify(t));
    if (t) {
      await tp(t.x + t.nx * 6, t.z + t.nz * 6, 0); await step(5);
      const seated = await ev(() => { const L = window.__cb.CityLife; return L.terraces.reduce((n, T) => n + T.peds.filter(Boolean).length, 0); });
      console.log('seated', seated);
      await cam(t.x + t.nx * 5 + t.nz * 3, 2.2, t.z + t.nz * 5 - t.nx * 3, t.x, 0.9, t.z, 55); await shot('terrace');
    }
  }
  if (want('cart')) {
    const k = await ev(() => { const cb = window.__cb, L = cb.CityLife, P = cb.Player; const K = L.carts.slice().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; return K && { x: K.x, z: K.z, name: K.name, fx: K.front.x, fz: K.front.z }; });
    console.log('cart', JSON.stringify(k));
    if (k) {
      await tp(k.fx + 8, k.fz + 8, 0); await step(8);
      const cartState = () => ev(() => { const L = window.__cb.CityLife, P = window.__cb.Player; const K = L.carts.slice().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; const v = K.vendor; return { vendor: !!v, vst: v && v.state, vOff: v ? +Math.hypot(v.x - K.vendorAt.x, v.z - K.vendorAt.z).toFixed(2) : null, line: K.line.map(p => p.state + ':' + Math.hypot(p.x - K.front.x, p.z - K.front.z).toFixed(1)), served: L.stats.served }; });
      console.log('cart state', JSON.stringify(await cartState()));
      await cam(k.fx + 6, 2.4, k.fz + 5, k.x, 1.0, k.z, 55); await shot('cart');
      await step(20);
      console.log('cart later', JSON.stringify(await cartState()));
      await cam(k.fx + 6, 2.4, k.fz + 5, k.x, 1.0, k.z, 55); await shot('cart-later');
    }
  }
  if (want('dog')) {
    await ev(() => { const cb = window.__cb, L = cb.CityLife; cb.Time.hour = 7.5; for (let k = 0; k < 30 && L.walkers.filter(w => !w.gone).length < 2; k++) L.spawnWalker(); });
    const w = await ev(() => { const L = window.__cb.CityLife, w = L.walkers.find(w => !w.gone); return w && { x: w.p.x, z: w.p.z, h: w.p.h }; });
    console.log('dog walker', JSON.stringify(w));
    if (w) {
      await step(2);
      const w2 = await ev(() => { const L = window.__cb.CityLife, w = L.walkers.find(w => !w.gone); return w && { x: w.p.x, z: w.p.z, h: w.p.h, dx: w.dog.x, dz: w.dog.z }; });
      await cam(w2.x + Math.cos(w2.h) * 4 + Math.sin(w2.h) * 3, 1.8, w2.z - Math.sin(w2.h) * 4 + Math.cos(w2.h) * 3, w2.dx, 0.5, w2.dz, 55); await shot('dog');
    }
  }
  if (want('club')) {
    await ev(() => { window.__cb.Time.hour = 23.5; });
    const c = await ev(() => { const cb = window.__cb, P = cb.Player; const s = cb.Shops.list.filter(s => s.kind === 'club').sort((a, b) => Math.hypot(a.out.x - P.x, a.out.z - P.z) - Math.hypot(b.out.x - P.x, b.out.z - P.z))[0]; return s && { x: s.out.x, z: s.out.z, nx: s.W.nx, nz: s.W.nz, tx: s.W.tx, tz: s.W.tz, name: s.name }; });
    console.log('club', JSON.stringify(c));
    if (c) {
      await tp(c.x + c.nx * 70, c.z + c.nz * 70, 0); await step(14);
      await tp(c.x + c.nx * 14, c.z + c.nz * 14, Math.atan2(-c.nx, -c.nz)); await step(1);
      const q = await ev(() => { const L = window.__cb.CityLife; const out = []; for (const [, C2] of L.clubs) out.push({ name: C2.s.name, kind: C2.s.kind, bouncer: C2.bouncer ? C2.bouncer.state : null, line: C2.line.length, out: C2.out.length }); return out; });
      console.log('clubs', JSON.stringify(q));
      await step(25);
      console.log('club admitted', await ev(() => window.__cb.CityLife.stats.admitted));
      await cam(c.x + c.nx * 9 - c.tx * 4, 2.6, c.z + c.nz * 9 - c.tz * 4, c.x - c.tx * 2, 1.2, c.z - c.tz * 2, 55); await shot('club');
    }
    console.log('night', JSON.stringify(await counts('23:30')));
  }
  if (want('rhythm')) {
    for (const hr of [3, 8, 13, 18, 22]) { await ev((hr) => { window.__cb.Time.hour = hr; }, hr); await step(12); console.log('rhythm', JSON.stringify(await counts('h' + hr))); }
  }
  if (want('porch')) {
    await ev(() => { window.__cb.Time.hour = 18; });
    const h = await ev(() => { const cb = window.__cb, L = cb.CityLife; const hs = L.houses.filter(h => h.wealth === 0); const h = hs[Math.floor(hs.length / 2)]; const dx = h.front > 0 ? h.x0 + h.doorU : h.x1 - h.doorU, dz = h.front > 0 ? h.z1 : h.z0; return { dx, dz, f: h.front }; });
    await tp(h.dx, h.dz + h.f * 14, 0); await step(6);
    const n = await ev(() => { let k = 0; for (const [, st] of window.__cb.CityLife.porches) if (st.p) k++; return k; });
    console.log('porch sitters', n);
    const ps = await ev(() => { for (const [hs, st] of window.__cb.CityLife.porches) if (st.p) return { x: st.p.x, z: st.p.z, f: hs.front }; return null; });
    if (ps) { await cam(ps.x + 4, 1.8, ps.z + ps.f * 6, ps.x, 0.8, ps.z, 55); await shot('porch'); }
  }
  if (want('bus')) {
    await ev(() => { window.__cb.Time.hour = 9; });
    const r = await ev(() => {
      const cb = window.__cb, P = 80, Pl = cb.Player;
      const B = cb.City.small.filter(s => s.kind === 'bench' && s.alive).sort((a, b) => Math.hypot(a.x - Pl.x, a.z - Pl.z) - Math.hypot(b.x - Pl.x, b.z - Pl.z));
      for (const b of B) {
        // the bench faces the street; drive with it on the right
        const nx = Math.sin(b.rot), nz = Math.cos(b.rot);
        let h = Math.atan2(-nz, nx);
        if (-Math.cos(h) * -nx + Math.sin(h) * -nz < 0) h += Math.PI;
        const fx = Math.round(Math.sin(h)), fz = Math.round(Math.cos(h));
        // a bus-stop bench: the near lane of a street runs a few metres in front of it (not a park bench)
        const lat = fx ? b.z + nz * 6.6 : b.x + nx * 6.6, off = Math.abs(lat - Math.round(lat / P) * P);
        if (off < 2 || off > 5) continue;
        // the intersection behind the bench along the direction of travel, and how far the bench is past it
        const along = fx ? b.x : b.z, i0 = (fx || fz) > 0 ? Math.floor(along / P) : Math.ceil(along / P), gap = Math.abs(along - i0 * P);
        if (gap < 38) continue;
        const lane = fx ? Math.round(b.z / P) : Math.round(b.x / P);
        const sx = fx ? i0 * P + fx * 12 : b.x + nx * 6.6, sz = fx ? b.z + nz * 6.6 : i0 * P + fz * 12;
        const n0 = fx ? [i0, lane] : [lane, i0], n1 = fx ? [i0 + fx, lane] : [lane, i0 + fz];
        Pl.place(b.x + nx * 13, b.z + nz * 13, 0);
        for (const p of cb.Peds.list.slice()) if (Math.hypot(p.x - b.x, p.z - b.z) < 2) p.remove();
        cb.Peds.trySit(0, 0, b);
        const v = cb.Vehicles.spawn('bus', sx, sz, h);
        cb.Traffic.makeTrafficAI(v, [n0, n1]); v.traffic = true; v.ai.cruise = 9;
        window.__bus = v;
        return { b: { x: b.x, z: b.z, rot: b.rot }, sx, sz, h, n0, n1, gap };
      }
      return null;
    });
    console.log('bus spawned', JSON.stringify(r));
    const b = r && r.b;
    if (r) {
      let shotDone = false;
      for (let k = 0; k < 24; k++) {
        await step(0.75);
        const s = await ev(() => { const v = window.__bus, ai = v.ai || {}, ob = ai.lastOb; return { x: +v.x.toFixed(1), z: +v.z.toFixed(1), sp: +(v.speed * 3.6).toFixed(0), tg: +((ai.lastTarget || 0) * 3.6).toFixed(0), ob: ob ? +ob.d.toFixed(1) + ':' + (ob.o.rig ? (ob.o === window.__cb.Player ? 'player' : 'ped/' + ob.o.state + '/lat' + ((ob.o.x - v.x) * -Math.cos(v.h) + (ob.o.z - v.z) * Math.sin(v.h)).toFixed(1) + (ob.o.target ? '/tg' + ob.o.target.then + (ob.o.target.next ? '+' : '') : '') + '/st' + (ob.o.stuckT || 0).toFixed(1)) : ob.o.t.name) : null, wait: +(ai.busWait || 0).toFixed(1), stop: !!ai.busStop, last: !!ai.lastStop }; });
        console.log('bus', k, JSON.stringify(s));
        if (s.wait > 0 && (k % 3 === 0 || !shotDone)) { shotDone = true; await ev((b) => { const c = window.__cb.camera, v = window.__bus; const nx = Math.sin(b.rot), nz = Math.cos(b.rot), fx = Math.sin(v.h), fz = Math.cos(v.h); const [dx, dz] = v.local(-v.t.Wd / 2, v.t.L / 2 - 1); c.position.set(b.x + nx * 11 + fx * 11, 2.6, b.z + nz * 11 + fz * 11); c.lookAt(dx, 1.3, dz); }, b); await shot('bus-stop'); }
      }
    }
  }
  if (want('flight')) {
    await ev(() => { const cb = window.__cb; cb.Time.hour = 11; cb.Player.place(-30, 560, 0); });
    await step(5);
    for (let k = 0; k < 30; k++) {
      await ev(() => { const B = window.__cb.BaseLife; B.flightT = 0; });
      await step(0.2);
      if (!process.env.FORCE_AC) break;
      const t = await ev((ac) => { const B = window.__cb.BaseLife; const r = B.fleet.find(r => r.v && r.v.flight); if (!r) return null; if (r.v.type !== ac) { r.v.flight = false; r.v.ai = null; r.v.driver = null; return 'no'; } return r.v.type; }, process.env.FORCE_AC);
      if (t && t !== 'no') break;
    }
    const f = await ev(() => { const B = window.__cb.BaseLife; const r = B.fleet.find(r => r.v && r.v.flight); return r && { type: r.v.type, plan: r.v.ai.plan.length }; });
    console.log('flight', JSON.stringify(f));
    for (let k = 0; k < 8; k++) {
      await step(5);
      const s = await ev(() => { const B = window.__cb.BaseLife; const r = B.fleet.find(r => r.v && r.v.flight); if (!r) return null; const v = r.v; return { t: v.type, x: +v.x.toFixed(0), y: +v.y.toFixed(0), z: +v.z.toFixed(0), sp: +(Math.hypot(v.vx, v.vz) * 3.6).toFixed(0), i: v.ai ? v.ai.i : null, spool: +v.spool.toFixed(2), hp: v.health | 0 }; });
      console.log('flight', k, JSON.stringify(s));
      if (k === 4 && s) { await ev((s) => { const c = window.__cb.camera; c.position.set(s.x - 20, s.y + 6, s.z - 20); c.lookAt(s.x, s.y, s.z); }, s); await shot('flight'); }
    }
  }
}

// ---------------- motorcycles: riding, leaning into a turn, a crash ----------------
export async function moto({ ev, shot, step, state, tp }) {
  await ev(() => { const cb = window.__cb; cb.Time.hour = 12; });
  await tp(5 * 80 + 40, 7 * 80 - 3.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('pmoto', P.x, P.z, Math.PI / 2); cb.Game.enterVehicle(v); cb.CameraRig.yaw = v.h + Math.PI; window.__mv = v; });
  await step(0.5);
  await shot('moto-sit');
  await step(3, ['KeyW']);
  await state('moto run');
  await step(1.6, ['KeyW', 'KeyD']);
  const r = await ev(() => { const v = window.__mv; return { lean: +v.lean.toFixed(2), ays: +v.ays.toFixed(2), h: +v.h.toFixed(2), sp: +(v.speed * 3.6).toFixed(0) }; });
  console.log('turning right', JSON.stringify(r));
  await shot('moto-lean-right');
  await step(1.6, ['KeyW', 'KeyA']);
  const l = await ev(() => { const v = window.__mv; return { lean: +v.lean.toFixed(2), ays: +v.ays.toFixed(2) }; });
  console.log('turning left', JSON.stringify(l));
  await shot('moto-lean-left');
  // straight at a building, flat out
  await ev(() => { const cb = window.__cb, v = window.__mv; v.h = 0; v.vx = 0; v.vz = 22; cb.CameraRig.yaw = Math.PI; });
  for (let k = 0; k < 8; k++) { await step(0.5, ['KeyW']); const s = await ev(() => { const cb = window.__cb; return { st: cb.Player.state, inV: !!cb.Player.vehicle, rag: !!cb.Player.rag, hp: cb.Player.health | 0 }; }); if (!s.inV) { console.log('thrown', k, JSON.stringify(s)); break; } }
  await shot('moto-crash');
  await state('after crash');
}

// ---------------- boats: the moorings, out past the beach line, back ----------------
export async function boat({ ev, shot, step, state, tp, press }) {
  await ev(() => { window.__cb.Time.hour = 12; });
  await tp(806, 12 * 80 + 56, Math.PI);
  await step(3);
  const m = await ev(() => window.__cb.CityLife.moorings.map(m => ({ t: m.type, v: !!m.v, y: m.v ? +m.v.y.toFixed(2) : null })));
  console.log('moorings', JSON.stringify(m));
  await ev(() => { const c = window.__cb.camera; c.position.set(812, 4, 12 * 80 + 48); c.lookAt(816, 0, 12 * 80 + 60); });
  await shot('moored');
  const pr = await ev(() => document.getElementById('prompt').textContent);
  console.log('prompt', pr);
  await ev(() => { const cb = window.__cb, m = cb.CityLife.moorings[1]; cb.Game.enterVehicle(m.v); cb.CameraRig.yaw = m.v.h + Math.PI; window.__bv = m.v; });
  await step(0.5);
  const info = () => ev(() => { const v = window.__bv; return { x: +v.x.toFixed(1), z: +v.z.toFixed(1), y: +v.y.toFixed(2), h: +v.h.toFixed(2), sp: +(v.speed * 3.6).toFixed(0), afloat: !v.onGround, hp: v.health | 0 }; });
  await step(1.6, ['KeyW', 'KeyA']); console.log('boat turning', JSON.stringify(await info()));
  await step(7, ['KeyW']); console.log('boat out', JSON.stringify(await info()));
  await shot('boat-run');
  await ev(() => { const c = window.__cb.camera, v = window.__bv; const [x, z] = v.local(9, 5); c.position.set(x, 3.2, z); c.lookAt(v.x, 0.6, v.z); });
  await shot('boat-side');
  await press('KeyF'); await step(0.3);
  console.log('exit at sea', JSON.stringify(await ev(() => ({ inBoat: !!window.__cb.Player.vehicle }))));
  await step(4, ['KeyW', 'KeyD']); console.log('boat back', JSON.stringify(await info()));
  await shot('boat-turn');
  // the patrol boat, lights going
  await ev(() => { const cb = window.__cb, m = cb.CityLife.moorings[0], v = m.v; if (!v) return; cb.camera.position.set(v.x - 9, 3.5, v.z - 7); cb.camera.lookAt(v.x, 1.2, v.z); });
  await shot('patrol-boat');
  await state('boat');
}


// ---------------- a rider in traffic: seated on the bike, helmet on, leaning through the turns ----------------
export async function motonpc({ ev, shot, step, tp }) {
  await ev(() => { window.__cb.Time.hour = 12; });
  await tp(5 * 80 + 12, 7 * 80 - 30, 0);
  await step(1);
  for (const type of ['moto', 'pmoto']) {
    await ev((type) => {
      const cb = window.__cb, P = cb.Player;
      const v = cb.Vehicles.spawn(type, 5 * 80 + 3.2, 7 * 80 - 60, 0);
      cb.Traffic.makeTrafficAI(v, [[5, 6], [5, 7]]); v.traffic = true; v.ai.cruise = 11;
      if (type === 'pmoto') { v.ai.mode = 'patrol'; v.policeUnit = true; v.ai.look = cb.fillLook(Object.assign({}, cb.LOOK_COP, { skin: undefined })); }
      v.ai.look.hat = false;
      window.__mv = v; void P;
    }, type);
    for (let k = 0; k < 3; k++) {
      await step(1.2);
      const s = await ev(() => { const v = window.__mv; const c = window.__cb.camera; const [x, z] = v.local(-2.0, 1.6); c.position.set(x, 1.6, z); c.lookAt(v.x, 1.1, v.z); return { x: v.x | 0, z: v.z | 0, sp: (v.speed * 3.6) | 0, lean: +(v.lean || 0).toFixed(2), drv: !!v.drv, helmet: !!(v.helmet && v.helmet.visible) }; });
      console.log(type, k, JSON.stringify(s));
      await shot(type + '-' + k);
    }
    await ev(() => { window.__mv.remove(); });
  }
}

// ---------------- the pictures made for the game: a billboard, a portrait in the subtitles, the title art ----------------
export async function artcheck({ ev, shot, step }) {
  const ads = await ev(() => { const B = window.__cb.World.billboards || []; const by = {}; for (const b of B) by[b.ad] = (by[b.ad] || 0) + 1; return { n: B.length, by, art: Object.keys(window.__cb.Art || {}) }; });
  console.log('billboards', JSON.stringify(ads));
  const want = (process.env.ADS || 'A13').split(',');
  for (const id of want) {
    const b = await ev((id) => { const B = (window.__cb.World.billboards || []).filter(b => b.ad === id); return B[0] || null; }, id);
    if (!b) { console.log('no billboard for', id); continue; }
    await ev((b) => { const cb = window.__cb; cb.Time.hour = 13; cb.Player.place(b.x + b.nx * 30, b.z + b.nz * 30, 0); }, b);
    await step(1);
    await ev((b) => { const c = window.__cb.camera; c.position.set(b.x + b.nx * (b.L * 1.25), b.y - 1, b.z + b.nz * (b.L * 1.25)); c.lookAt(b.x, b.y, b.z); }, b);
    await shot('ad-' + id);
  }
  await ev(() => { window.__cb.HUD.say('Dee', 'Heard you can drive. Bring me a car and we can talk work.', 6); });
  await step(0.2);
  await shot('subtitle');
}

export { brain } from './brain.mjs';
export { bank } from './bank.mjs';
export { citydump, citydump2 } from './citydump.mjs';
export { realism } from './realism.mjs';
export { ux, mobileux } from './ux.mjs';
export { swim, pooldbg, beachlife, voices } from './swim.mjs';
export { weather, emergency, offices, emdbg, emdbg2, emdbg3, raindbg, raindbg2, raindbg3, raindbg4, officeclose } from './weather.mjs';
export { workcity, workvans, workdbg, lives, casino, popdbg, livesdbg, casinorob } from './lifetests.mjs';
export { look, gfxprobe, triprobe, aodebug, shadowprobe, fastdbg, cascdbg, shadowmap } from './look.mjs';
export { cityjobs, emsdbg } from './cityjobs.mjs';
export { homelife, homegym, homeprobe, homeup } from './homelife.mjs';
export { meals } from './meals.mjs';
export { resort } from './resort.mjs';
export { eastside } from './eastside.mjs';
export { fingerprint } from './fingerprint.mjs';
export { groundshots } from './groundshots.mjs';
export { fpdiff } from './fpdiff.mjs';
export { stdbg } from './stdbg.mjs';
export { gfx2, fdup, fdbg, gfx3, arcdbg } from './gfx.mjs';
export { match } from './match.mjs';
export { tstop } from './tstop.mjs';
export { gas } from './gas.mjs';
export { money } from './money.mjs';
export { metro } from './metro.mjs';
export { metrodbg } from './metrodbg.mjs';
export { garage } from './garage.mjs';
export { tstopdbg } from './tstopdbg.mjs';
export { modcars } from './modcars.mjs';
export { newcars } from './newcars.mjs';
export { orafodbg } from './orafodbg.mjs';
export { dealer } from './dealer.mjs';
export { tattoo } from './tattoo.mjs';
export { outfitter } from './outfitter.mjs';
export { jeweller } from './jeweller.mjs';
export { dealertheft } from './dealertheft.mjs';
export { jewelheist } from './jewelheist.mjs';
export { carwash } from './carwash.mjs';
export { parking } from './parking.mjs';
export { drivethru } from './drivethru.mjs';
export { wear } from './wear.mjs';
export { marketlook, market } from './market.mjs';
export { hairlook, barberlook, barber, barbdbg, barbflap } from './barber.mjs';
export { laundrylook, laundry, hairsit, laundbg } from './laundry.mjs';
export { cinemalook, cinema } from './cinema.mjs';
export { bowldbg, bowlprobe, bowlray, bowlnpc, bowling, bowlinglook, bowlfast, bowlaim, bowlcal, bowlperf, bowlprof } from './bowling.mjs';
export { hotelsite, hoteldbg, hotel, hotellook, hotelwho, hotelprof, hotelcolor, hotelout, hotelstairs, stairslook } from "./hotel.mjs";
export { pierdbg, pier, pierride, pierprof, pierlook } from './pier.mjs';


export { marinadbg, marina, marinalook, marinacafe } from "./marina.mjs";
export { minds } from "./people.mjs";
export { crowdperf, crowdprof, crowdlook, halfrate, thincheck, fadelook, spawndiag, sparediag } from "./crowd.mjs";
export { v65perf, v65all, v65checks } from "./v65perf.mjs";
export { aimlock } from "./aimlock.mjs";
export { dating } from "./dating.mjs";
export { housepaths, curvylook, curvycmp, talkdbg, talkfit, robdbg, meetdbg, jeweldbg, jewelnear, dirdbg, pawnnear, safelook, chopdbg, chopdbg2, redline, towdbg, guarddbg, staffdbg, gundbg, ridedbg, boxesnear, fistdbg, salpics, salmap, estatelook, sprintgait, mansionlook, galleryjunk, pyramid } from "./datedbg.mjs";
export { party } from "./party.mjs";
export { helidate } from "./helidate.mjs";
export { talkany } from "./talkany.mjs";
export { loot } from "./loot.mjs";
export { chop } from "./chop.mjs";
export { staff } from "./staff.mjs";
export { business } from "./business.mjs";
export { v66, v66look, memprobe } from "./v66.mjs";
export { v63 } from "./v63.mjs";
export { mansion } from "./mansion.mjs";
export { highway } from "./highway.mjs";
export { freeway } from "./freeway.mjs";
export { coop, coopprobe } from "./coop.mjs";
export { srace, sraceprobe } from "./srace.mjs";
export { beach } from "./beach.mjs";
export { concert } from './concert.mjs';
export { skydive } from './skydive.mjs';
export { hoops } from './hoops.mjs';
export { fest } from './fest.mjs';
export { karaoke } from './karaoke.mjs';
export { dmv } from './dmv.mjs';
export { range } from './range.mjs';
export { surf } from './surf.mjs';
export { carshow } from './carshow.mjs';
export { balloon } from './balloon.mjs';
export { beachrun } from './beachrun.mjs';
export { whales } from './whales.mjs';
export { yoga } from './yoga.mjs';
export { fireworks } from './fireworks.mjs';
export { karts } from './karts.mjs';
export { thrill } from './thrill.mjs';
export { palmkey } from './palmkey.mjs';
export { snorkel } from './snorkel.mjs';
export { kayak } from './kayak.mjs';
export { horses } from './horses.mjs';
export { parasail } from './parasail.mjs';
export { wedding } from './wedding.mjs';
export { minigolf } from './minigolf.mjs';
export { bonfire } from './bonfire.mjs';
export { dogfetch } from './fetch.mjs';
export { hoopsview } from './hoopsview.mjs';
export { matchview } from './matchview.mjs';
export { streetfaces } from './streetfaces.mjs';
export { realcar } from './realcar.mjs';
export { skyview } from './skyview.mjs';
export { citytour } from './citytour.mjs';
export { shelfview } from './shelfview.mjs';
export { propview } from './propview.mjs';
export { grassview } from './grassview.mjs';
export { wanted2 } from './wanted2.mjs';
export { theft } from './theft.mjs';
export { robbery } from './robbery.mjs';
export { duo } from './duo.mjs';
export { feed } from './feed.mjs';
export { body } from './body.mjs';
export { guncarry } from './carry.mjs';
export { dbgtyre } from './dbgtyre.mjs';
export { casinocrew } from './casinocrew.mjs';
export { jobplan } from './jobplan.mjs';
export { lightview } from './lightview.mjs';
export { clutterview } from './clutterview.mjs';
export { birds } from './birds.mjs';
export { balconyview } from './balconyview.mjs';
export { cloudview } from './cloudview.mjs';
export { coneview } from './coneview.mjs';
export { balconylife } from './balconyview.mjs';
export { lensview } from './lensview.mjs';
export { litterview } from './litterview.mjs';
export { treewind } from './treewind.mjs';
export { litterdbg } from './litterdbg.mjs';
export { sprayview } from './sprayview.mjs';
export { steamview } from './steamview.mjs';
export { solarview } from './solarview.mjs';
export { heatview } from './heatview.mjs';
export { speedblur } from './speedblur.mjs';
export { drawinfo } from './drawinfo.mjs';
export { drawsplit } from './drawsplit.mjs';
export { clutterdbg } from './clutterdbg.mjs';
export { drawwho } from './drawwho.mjs';
export { fogview } from './fogview.mjs';
export { heliview } from './heliview.mjs';
export { gladesview } from './gladesview.mjs';
export { gatorview } from './gatorview.mjs';
export { hurricaneview } from './hurricaneview.mjs';
export { ridgeview } from './ridgeview.mjs';
export { petsview } from './petsview.mjs';
export { liveview } from './liveview.mjs';
export { incidentview } from './incidentview.mjs';
export { fishview } from './fishview.mjs';
export { causewayview } from './causewayview.mjs';
export { radioview } from './radioview.mjs';
export { bountyview } from './bountyview.mjs';
export { stockview } from './stockview.mjs';
export { pelicanview } from './pelicanview.mjs';
export { jailview } from './jailview.mjs';
export { dirtview } from './dirtview.mjs';
export { deepview } from './deepview.mjs';
export { bikerview } from './bikerview.mjs';
export { smuggleview } from './smuggleview.mjs';
export { yachtview } from './yachtview.mjs';
export { driftview } from './driftview.mjs';
export { sealifeview } from './sealifeview.mjs';
export { surrenderview } from './surrenderview.mjs';
export { seaplaneview } from './seaplaneview.mjs';
export { skywaysview } from './skywaysview.mjs';
export { dragview } from './dragview.mjs';
export { bikeview } from './bikeview.mjs';
export { turfview } from './turfview.mjs';
export { dartsview } from './dartsview.mjs';
export { diveview } from './diveview.mjs';
export { gunmodview } from './gunmodview.mjs';
export { pokerview } from './pokerview.mjs';
export { danceview } from './danceview.mjs';
export { cyclistview } from './cyclistview.mjs';
export { regattaview } from './regattaview.mjs';
export { newsview } from './newsview.mjs';
export { tennisview } from './tennisview.mjs';
export { waterskiview } from './waterskiview.mjs';
export { cougarview } from './cougarview.mjs';
export { tagsview } from './tagsview.mjs';
export { gunclubview } from './gunclubview.mjs';
export { scooterview } from './scooterview.mjs';
export { pickview } from './pickview.mjs';
export { cabview } from './cabview.mjs';
export { hitchview } from './hitchview.mjs';
export { arcadeview } from './arcadeview.mjs';
export { poolview } from './poolview.mjs';
export { trapview } from './trapview.mjs';
export { icecreamview } from './icecreamview.mjs';
export { fightview } from './fightview.mjs';
export { shieldview } from './shieldview.mjs';
export { hoppview } from './hoppview.mjs';
export { repoview } from './repoview.mjs';
export { rageview } from './rageview.mjs';
export { tdview } from './tdview.mjs';
export { quadview } from './quadview.mjs';
export { blimpview } from './blimpview.mjs';
export { mudview } from './mudview.mjs';
export { scratchview } from './scratchview.mjs';
export { motelview } from './motelview.mjs';
export { papview } from './papview.mjs';
export { betview } from './betview.mjs';
export { courseview } from './courseview.mjs';
export { oddview } from './oddview.mjs';
export { bayview } from './bayview.mjs';
export { burgview } from './burgview.mjs';
export { harborview } from './harborview.mjs';
export { lowview } from './lowview.mjs';
export { taxiview } from './taxiview.mjs';
export { transitview } from './transitview.mjs';
export { freightview } from './freightview.mjs';
export { blazeview } from './blazeview.mjs';
export { skateview } from './skateview.mjs';
export { valetview } from './valetview.mjs';
export { paradeview } from './paradeview.mjs';
export { detectview } from './detectview.mjs';
export { filmview } from './filmview.mjs';
export { photoview } from './photoview.mjs';
export { quantumview } from './quantumview.mjs';
