// ---------- V231: the photo people ----------
// node test/play.mjs photoview 1280 720      ONLY=line,street,... to pick
export async function photoview({ ev, shot, step }) {
  const only = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !only.length || only.includes(k), ok = (n, c, x) => console.log(c ? 'ok  ' : 'FAIL', n, x === undefined ? '' : x);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  await ev(() => { const cb = window.__cb; window.__crU = cb.CameraRig.update; }); const t0 = Date.now(); let st;
  for (let i = 0; i < 120; i++) { st = await ev(() => { const P = window.__cb.PhotoPeople; return [P.ready.length, P.list ? P.list.length : 0]; }); if (st[1] && st[0] === (process.env.FAST ? 16 : st[1])) break; await new Promise(r => setTimeout(r, 1000)); }
  ok('all the people load', st[0] === (process.env.FAST ? 16 : 34), st.join('/') + ' in ' + (Date.now() - t0) / 1000 + ' s');
  ok('you wear the photo look', await ev(() => { const cb = window.__cb; return cb.PhotoPeople.wears(cb.Player.look); }), await ev(() => { const cb = window.__cb, P = cb.PhotoPeople; return JSON.stringify([!!P.home, P.home === cb.Player.look, cb.Save.d.settings.photoMe, cb.Player.look.photo, P.meId()]); }));
  const line = async (ids, name, o = {}) => {
    await ev(([ids, o]) => {
      const cb = window.__cb; for (const p of cb.Peds.list.slice()) p.remove(); window.__ln = []; cb.Time.hour = o.hour || 13; cb.Weather.force(o.rain ? 'rain' : 'clear');
      const x = 5 * 80 + 14, z = 5 * 80 + 40; cb.Player.place(x - 12, z - 30, 0);
      ids.forEach((id, i) => { const L = cb.fillLook({ fem: /Female/.test(id), height: 1 }); cb.PhotoPeople.give(L, id, Math.random, !o.tint); const p = cb.Peds.spawnAt(x + (i - (ids.length - 1) / 2) * (o.gap || 0.85), z, { look: L, state: 'ems', tag: 'test', h: o.h || 0, noMind: true, force: true, managed: true }); window.__ln.push(p); });
      window.__crU = window.__crU || cb.CameraRig.update; window.__cam = [x + (o.cx || 0), (o.y || 1.25), z + (o.d || 5.2), x + (o.cx || 0), (o.ty || 1.0), z, o.fov || 42];
    }, [ids, o]);
    await step(0.8);
    await ev(([o]) => { const cb = window.__cb, c = cb.camera, k = window.__cam; if (o.pose) for (const p of window.__ln) Object.assign(p.anim, o.pose); window.__ln.forEach(p => { p.h = p.wantH = o.h || 0; }); cb.CameraRig.update = () => { c.position.set(k[0], k[1] + cb.groundHeight(k[0], k[2]), k[2]); c.fov = k[6]; c.updateProjectionMatrix(); c.lookAt(k[3], k[4] + cb.groundHeight(k[3], k[5]), k[5]); }; }, [o]);
    await step(1.2); await ev(() => { const cb = window.__cb; cb.draw(); cb.Game.frame(1 / 60); cb.draw(); }); await shot(name);
  };
  const ids = await ev(() => window.__cb.PhotoPeople.list.map(p => p.id));
  const F = ids.filter(i => /Female/.test(i)), M = ids.filter(i => !/Female/.test(i));
  if (want('line')) { await line(M.slice(0, 7), 'men1'); await line(F.slice(0, 7), 'women1'); }
  if (want('line2')) { await line(M.slice(7, 17), 'men2', { d: 7.5 }); await line(F.slice(7, 17), 'women2', { d: 7.5 }); }
  if (want('face')) { await line(['Male_Adult_07', 'Female_Adult_15'], 'faces', { d: 1.5, y: 1.62, ty: 1.6, gap: 0.6, fov: 36 }); await line(['Female_Party_02', 'Male_Adult_12'], 'faces2', { d: 1.5, y: 1.62, ty: 1.6, gap: 0.6, fov: 36, hour: 18.3 }); }
  if (want('hands')) await line(['Male_Adult_08', 'Female_Adult_17'], 'hands', { d: 1.6, y: 1.0, ty: 0.95, gap: 0.7, fov: 36 });
  if (want('street')) for (const [n, hr, rain] of [['day', 14], ['evening', 18.6], ['night', 22], ['rain', 21.5, 1]]) {
    await ev(([hr, rain]) => { const cb = window.__cb; for (const p of cb.Peds.list.slice()) p.remove(); cb.Time.hour = hr; cb.Weather.force(rain ? 'rain' : 'clear'); cb.Player.place(8 * 80 + 9, 8 * 80 + 30, 0); if (window.__crU) cb.CameraRig.update = window.__crU; cb.CameraRig.yaw = 0.05; cb.CameraRig.pitch = 0.06; cb.camera.fov = 60; }, [hr, rain]);
    await step(rain ? 14 : 8); await ev(() => { const cb = window.__cb; cb.draw(); cb.Game.frame(1 / 60); cb.draw(); }); await shot('street-' + n);
    console.log(n, await ev(() => { const cb = window.__cb, L = cb.Humans.people.filter(Boolean); return JSON.stringify({ people: L.length, photo: L.filter(r => cb.PhotoPeople.wears(r.look)).length, near: L.filter(r => r.set === 0).length, plain: L.filter(r => r.look.plainRoll).length, calls: cb.renderer.info.render.calls }); }));
  }
  if (want('acts')) {
    await ev(() => { const cb = window.__cb; for (const p of cb.Peds.list.slice()) p.remove(); window.__ln = []; cb.Time.hour = 15.5; cb.Weather.force('clear'); const x = 5 * 80 + 14, z = 5 * 80 + 40; window.__ax = [x, z]; cb.Player.place(x, z, 0);
      const mk = (id, dx, dz, h, st) => { const L = cb.fillLook({ fem: /Female/.test(id) }); cb.PhotoPeople.give(L, id); const p = cb.Peds.spawnAt(x + dx, z + dz, { look: L, state: st, tag: 'test', h, noMind: true, force: true, managed: true }); window.__ln.push(p); return p; };
      mk('Female_Adult_08', 1.3, 0.4, 0, 'sit'); mk('Male_Adult_18', 2.4, 0.2, 0, 'ems'); mk('Female_Party_01', -1.3, 0, 0, 'ems'); window.__rag = mk('Male_Adult_14', -2.6, 0.6, 0, 'ems');
      const f = cb.Arsenal; f.owned && f.give && f.give('pistol'); });
    const cam = async (x0, y0, z0, tx, ty, tz, fov, n) => { await ev(([a]) => { const cb = window.__cb, c = cb.camera, [X, Z] = window.__ax; cb.CameraRig.update = () => { const g = cb.groundHeight(X, Z); c.position.set(X + a[0], g + a[1], Z + a[2]); c.fov = a[6]; c.updateProjectionMatrix(); c.lookAt(X + a[3], g + a[4], Z + a[5]); }; }, [[x0, y0, z0, tx, ty, tz, fov]]); await step(0.15); await ev(() => { const cb = window.__cb; cb.draw(); cb.Game.frame(1 / 60); cb.draw(); }); await shot(n); };
    await step(1.5); await ev(() => { const r = window.__rag; window.__cb.Body.ragdoll(r, 1.5, 2.5, 1, 0.8); }); await step(1.2);
    await cam(0, 1.5, 5, 0, 0.8, 0, 45, 'sit-lie');
    await ev(() => { const cb = window.__cb; cb.Player.place(window.__ax[0], window.__ax[1] - 14, 0); cb.Input.keys.add('KeyW'); cb.Input.keys.add('ShiftLeft'); });
    await step(1.1); const at = await ev(() => { const cb = window.__cb; return [cb.Player.x - window.__ax[0], cb.Player.z - window.__ax[1]]; });
    await cam(at[0] + 3.4, 1.3, at[1] + 1.2, at[0], 0.95, at[1] + 0.4, 50, 'run');
    await ev(() => { const cb = window.__cb; cb.Input.keys.clear(); cb.Player.place(window.__ax[0], window.__ax[1] - 14, 0); cb.Arsenal.select && cb.Arsenal.select('pistol'); const o = cb.Input.sample || null; cb.Player.aiming = true; });
    await step(0.4); await cam(1.6, 1.5, -12.2, 0, 1.25, -14, 45, 'stand');
    await ev(() => { const cb = window.__cb, v = cb.Vehicles.spawn('muscle' in cb.VTYPES ? 'muscle' : 'super', window.__ax[0], window.__ax[1] - 24, 0, {}); cb.Game.enterVehicle(v); window.__v = v; }); await step(1);
    await cam(3.2, 1.5, -21.5, 0, 0.9, -24, 40, 'drive');
  }
  if (want('crowd')) {
    await ev(() => { const cb = window.__cb; if (cb.Player.vehicle) { cb.Player.vehicle.driver = null; cb.Player.vehicle = null; cb.Player.state = 'foot'; } for (const p of cb.Peds.list.slice()) p.remove(); cb.CameraRig.update = window.__crU; cb.Time.hour = 15.5; cb.Weather.force('clear'); const x = 5 * 80 + 14, z = 5 * 80 + 40; cb.Player.place(x, z, 0); cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.1;
      for (let i = 0; i < 16; i++) cb.Peds.spawnAt(x + (Math.random() - 0.5) * 9, z - 2 - Math.random() * 12, { state: 'ems', tag: 'test', h: (Math.random() - 0.5) * 2, noMind: true, force: true, managed: true }); });
    await step(2); await ev(() => { const cb = window.__cb; cb.draw(); cb.Game.frame(1 / 60); cb.draw(); }); await shot('crowd');
    await ev(() => { const cb = window.__cb; cb.Save.d.settings.photo = false; cb.PhotoPeople.refresh(); }); await step(0.2); await ev(() => { const cb = window.__cb; cb.draw(); cb.Game.frame(1 / 60); cb.draw(); }); await shot('crowd-old');
    ok('the setting turns it off', await ev(() => { const cb = window.__cb; return cb.Humans.people.filter(r => r && cb.PhotoPeople.wears(r.look)).length === 0; })); await ev(() => { const cb = window.__cb; cb.Save.d.settings.photo = true; cb.PhotoPeople.refresh(); });
  }
  if (want('compare')) {
    await line(['Male_Adult_06', 'Female_Adult_08', 'Male_Adult_12', 'Female_Adult_15', 'Male_Adult_03', 'Female_Adult_03'], 'after', { d: 4.3, y: 1.3, ty: 0.98, gap: 0.8 });
    await ev(() => { const cb = window.__cb; cb.Save.d.settings.photo = false; for (let s = 0; s < cb.Humans.max; s++) if (cb.Humans.people[s]) cb.PhotoPeople.redress(s); }); await step(0.1); await ev(() => { const cb = window.__cb; cb.draw(); cb.Game.frame(1 / 60); cb.draw(); }); await shot('before');
    await ev(() => { const cb = window.__cb; cb.Save.d.settings.photo = true; cb.PhotoPeople.refresh(); });
  }
  if (want('cost')) {
    await ev(() => { const cb = window.__cb; cb.Time.hour = 13; cb.Weather.force('clear'); if (window.__crU) cb.CameraRig.update = window.__crU; cb.Player.place(8 * 80 + 9, 8 * 80 + 30, 0); cb.CameraRig.yaw = 0.05; }); await step(6);
    const m = () => ev(() => { const cb = window.__cb, R = cb.renderer, I = R.info; cb.draw(); I.autoReset = false; I.reset(); cb.draw(); const o = { calls: I.render.calls, tris: I.render.triangles }; I.autoReset = true; return o; });
    const a = await m(); await ev(() => { const cb = window.__cb; cb.Save.d.settings.photo = false; for (let s = 0; s < cb.Humans.max; s++) if (cb.Humans.people[s]) cb.PhotoPeople.redress(s); }); const b = await m(); console.log('photo', JSON.stringify(a), 'drawn', JSON.stringify(b));
    await ev(() => { const cb = window.__cb; cb.Save.d.settings.photo = true; for (let s = 0; s < cb.Humans.max; s++) if (cb.Humans.people[s]) cb.PhotoPeople.redress(s); });
  }
  if (want('dressed')) ok('and in the drawn look everybody is dressed', await ev(() => { const cb = window.__cb; let bad = 0; for (let i = 0; i < 3000; i++) { const L = cb.fillLook(null); if (!L.photo) bad++; else if (!L.skirt && !L.dress && !(L.pantLen >= 0.4)) bad++; } return bad === 0; }));
  if (want('own')) {
    console.log('look', await ev(() => { const cb = window.__cb, P = cb.PhotoPeople, L = cb.Player.look, H = P.home, o = {}; for (const k of new Set([...Object.keys(L), ...Object.keys(H)])) if (JSON.stringify(L[k]) !== JSON.stringify(H[k])) o[k] = [L[k], H[k]]; return JSON.stringify([L === H, cb.Player.state, o]); }));
    await ev(() => { const cb = window.__cb; cb.PhotoPeople.choose(''); }); await step(0.1); ok('your own clothes', await ev(() => !window.__cb.PhotoPeople.wears(window.__cb.Player.look)));
    await ev(() => { const cb = window.__cb; return cb.PhotoPeople.choose('Male_Adult_09'); }); await step(0.1); ok('another photo look', await ev(() => window.__cb.Player.look.photo === 'Male_Adult_09' && window.__cb.PhotoPeople.wears(window.__cb.Player.look)));
    await ev(() => { const cb = window.__cb; cb.Homes.wear(1, true); }); await step(0.1); ok('changing clothes at home shows your own', await ev(() => !window.__cb.PhotoPeople.wears(window.__cb.Player.look)));
    await ev(() => { const cb = window.__cb; cb.PhotoPeople.choose('Male_Adult_07'); cb.Kit.on('gym', { shirt: '#ff0000', shorts: true }); }); await step(0.1); ok('gym kit shows', await ev(() => !window.__cb.PhotoPeople.wears(window.__cb.Player.look)));
  }
  if (want('tint')) await line(['Male_Adult_08', 'Male_Adult_08', 'Male_Adult_08', 'Female_Adult_17', 'Female_Adult_17', 'Female_Adult_17', 'Business_Male_02'], 'tints', { tint: 1 });
  if (want('back')) await line(M.slice(0, 4).concat(F.slice(0, 3)), 'backs', { h: Math.PI });
}
