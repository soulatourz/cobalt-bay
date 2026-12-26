// ---------- V55.1: holding the aim keeps the crosshair on them ----------
// Three people out on the open grass of Central Green: the aim settles on the one in front, stays on her as she
// walks across the view, moves to the next one with a flick of the mouse, carries on to the next threat when the
// one it's on goes down, and lets go when the aim is let go.
export async function aimlock({ page, ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 12; cb.Time.speed = 0;
    cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.settings.aimAssist = true; cb.Save.d.settings.crowds = 'quiet';
    cb.Arsenal.give('pistol', 200); cb.Arsenal.select('pistol');
    // (nobody else wanders in: just the three of them out there)
    cb.Peds.trySpawn = () => {}; cb.Peds.spawnInView = () => null; cb.CityLife.update = () => {};
  });
  // the middle of the park, looking north (+z) (the Central Green's block, at 4,4: V65's Mirador Park is a G too)
  const spot = await ev(() => {
    const cb = window.__cb, G = cb.City.blocks.filter(b => b.d === 'G' && b.bi === 4 && b.bj === 4);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const b of G) { x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); z0 = Math.min(z0, b.z0); z1 = Math.max(z1, b.z1); }
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2 - 12 };
  });
  const people = await ev(([x, z]) => {
    const cb = window.__cb, P = cb.Player;
    P.place(x, z, 0); cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.05;
    // clear the area, then: A straight ahead, B ahead and off to the right, C ahead and off to the left
    for (const p of [...cb.Peds.list]) if (Math.hypot(p.x - x, p.z - z) < 40 && !p.removed) p.remove();
    const mk = (dx, dz, tag) => { const p = cb.Peds.spawnAt(x + dx, z + dz, { h: Math.PI, look: { wealth: 1 }, tag: 'test' }); p.state = 'idle'; p.timer = 999; p.testName = tag; return p.id; };
    return { A: mk(0, 14, 'A'), B: mk(-7, 15, 'B'), C: mk(7, 16, 'C') };
  }, [spot.x, spot.z]);
  await step(0.5);
  const find = (id) => `window.__cb.Peds.list.find(q => q.id === ${id})`;
  // how far the view is off a person (radians), and who the lock is on
  const view = () => ev(([A, B, C]) => {
    const cb = window.__cb, cam = cb.camera, f = new cb.THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const off = (id) => { const p = cb.Peds.list.find(q => q.id === id); if (!p) return null; const tx = p.x - cam.position.x, ty = p.y + 1.25 - cam.position.y, tz = p.z - cam.position.z, d = Math.hypot(tx, ty, tz); return +Math.acos(Math.max(-1, Math.min(1, (tx * f.x + ty * f.y + tz * f.z) / d))).toFixed(3); };
    const L = cb.CameraRig.lockTo;
    return { lock: L ? L.testName || L.id : null, offA: off(A), offB: off(B), offC: off(C), mark: !document.getElementById('lockMark').hidden, aiming: !!cb.Player.aiming };
  }, [people.A, people.B, people.C]);
  // ----- raise the gun: it settles on A, straight ahead -----
  await page.keyboard.down('KeyK');
  await step(0.6);
  await ev(() => window.__cb.draw());
  const v1 = await view();
  ok('holding the aim locks on whoever is nearest the crosshair, and the corners show it', v1.aiming && v1.lock === 'A' && v1.offA < 0.05 && v1.mark, v1);
  await shot('locked-A');
  // ----- A walks off to the right across the view: the aim stays on her -----
  await ev(([id]) => { const p = window.__cb.Peds.list.find(q => q.id === id); p.state = 'goto'; p.target = { x: p.x - 9, z: p.z + 3, then: 'idle' }; p.timer = 999; p.speed = 1.6; }, [people.A]);
  const track = [];
  for (let k = 0; k < 8; k++) { await step(0.5); track.push(await view()); }
  const worst = Math.max(...track.map(t => t.offA));
  ok('she walks across the view and the aim stays on her', track.every(t => t.lock === 'A') && worst < 0.08, { worst, last: track[track.length - 1] });
  // ----- a small nudge up: the aim moves up her (a head shot) and stays locked -----
  await ev(() => { window.__cb.Input.mdy = -30; });
  await step(1 / 30); await step(0.3);
  const v2 = await view();
  const nudge = await ev(() => +window.__cb.CameraRig.lockPitch.toFixed(3));
  ok('a small nudge moves the aim on her (for a head shot) without letting go', v2.lock === 'A' && nudge < -0.01 && v2.offA < 0.12, { v2, nudge });
  // ----- shots go to her -----
  const hp0 = await ev((id) => { const p = window.__cb.Peds.list.find(q => q.id === id); return p.hp; }, people.A);
  for (let k = 0; k < 3; k++) { await ev(() => { window.__cb.Input.clicked = true; window.__cb.Input.lmb = true; }); await step(1 / 30); await ev(() => { window.__cb.Input.lmb = false; }); await step(0.35); }
  const hit = await ev((id) => { const p = window.__cb.Peds.list.find(q => q.id === id); return p ? { hp: p.hp, dead: !!p.dead, rag: !!p.rag } : { gone: true }; }, people.A);
  ok('fire while locked and the shots hit her', hit.dead || hit.rag || hit.hp < hp0, { hp0, hit });
  // ----- a flick of the mouse to the left: the lock moves to the next one that way -----
  await ev(([A]) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === A); if (p && !p.dead) { p.dead = false; } }, [people.A]);
  await page.keyboard.up('KeyK'); await step(0.4);
  const freed = await view();
  ok('let go of the aim and the lock goes', !freed.aiming && freed.lock === null && !freed.mark, freed);
  // (back to facing between B and C, with A out of it)
  await ev(([A, x, z]) => {
    const cb = window.__cb, p = cb.Peds.list.find(q => q.id === A); if (p) p.remove();
    for (const q of [...cb.Peds.list]) if (!q.testName && Math.hypot(q.x - x, q.z - z) < 160 && !q.removed) q.remove();
    cb.Player.place(x, z, 0);
  }, [people.A, spot.x, spot.z]);
  // (the crosshair put on B)
  for (let k = 0; k < 3; k++) {
    await ev(([B]) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === B), c = cb.camera.position; cb.CameraRig.yaw = Math.atan2(-(p.x - c.x), -(p.z - c.z)); cb.CameraRig.pitch = Math.atan2(-(p.y + 1.25 - c.y), Math.hypot(p.x - c.x, p.z - c.z)); }, [people.B]);
    await step(1 / 30);
  }
  await step(0.3);
  await page.keyboard.down('KeyK');
  await step(0.6);
  const v3 = await view();
  const clear = () => ev(([x, z]) => { const cb = window.__cb; for (const q of [...cb.Peds.list]) if (!q.testName && Math.hypot(q.x - x, q.z - z) < 160 && !q.removed) q.remove(); }, [spot.x, spot.z]);
  await clear();
  await ev(() => { window.__cb.Input.mdx = -140; });
  await step(1 / 30); await step(0.5);
  const v4 = await view();
  ok('a flick of the mouse moves the lock to the next one that way', v3.lock && v4.lock && v3.lock !== v4.lock && (v4.lock === 'B' ? v4.offB : v4.offC) < 0.06, { v3, v4 });
  // ----- the one it's on goes down: on to the next threat in view -----
  const nxt = v4.lock === 'B' ? people.C : people.B, cur = v4.lock === 'B' ? people.B : people.C;
  await ev(([n]) => { const p = window.__cb.Peds.list.find(q => q.id === n); p.hostile = true; }, [nxt]);
  await clear();
  await ev(([c]) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === c); p.hp = 0; p.dead = true; p.state = 'down'; cb.Body.ragdoll(p, 0, 0.2, 0, 0.5); }, [cur]);
  await step(0.6);
  const v5 = await view();
  ok('when the one it\'s on is down, it moves on to the next threat in view', v5.lock === (nxt === people.B ? 'B' : 'C'), v5);
  await shot('next-threat');
  await page.keyboard.up('KeyK'); await step(0.3);
  // ----- turned right away: nobody in front, no lock, the mouse is the mouse -----
  await ev(([x, z]) => { const cb = window.__cb; for (const q of [...cb.Peds.list]) if (!q.testName && Math.hypot(q.x - x, q.z - z) < 160 && !q.removed) q.remove(); cb.CameraRig.yaw = 0; }, [spot.x, spot.z]);
  await step(0.3);
  await page.keyboard.down('KeyK');
  await step(0.5);
  const y0 = await ev(() => window.__cb.CameraRig.yaw);
  await ev(() => { window.__cb.Input.mdx = 60; }); await step(1 / 30);
  const y1 = await ev(() => window.__cb.CameraRig.yaw);
  const v6 = await view();
  await page.keyboard.up('KeyK'); await step(0.2);
  ok('aiming at nobody: no lock, and the mouse turns the view as before', v6.lock === null && Math.abs(y1 - y0) > 0.03, { v6, dy: +(y1 - y0).toFixed(3) });
  done();
}
