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
  await page.click('#howBtn');
  await page.waitForTimeout(300);
  await page.screenshot({ path: '/tmp/claude-0/shots/persist/title-how.png' });
  await ev(() => { localStorage.clear(); });
}
