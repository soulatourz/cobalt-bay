// ---------- V49: laundry (clothes that get dirty; the laundromats; the washer and dryer at home) ----------
// dirt on clothes, the laundromat, the machines at home: how they look
export async function laundrylook({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; document.getElementById('hud').hidden = true; });
  // ----- dirt on clothes: clean, sweated through, grimy, spotted, all of it (a white tee, then a dark one) -----
  if (!process.env.NODIRT) {
    await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
    await ev(() => { const cb = window.__cb; cb.Peds.clear(); for (const v of [...cb.Vehicles.list]) v.remove(); cb.Traffic.target = () => 0; });
    const LOOKS = process.env.LOOKSJSON ? JSON.parse(process.env.LOOKSJSON) : [{}, { sweat: 0.75 }, { grime: 0.75 }, { stains: 1, dirtSeed: 0.37 }, { sweat: 0.5, grime: 0.45, stains: 0.67, dirtSeed: 0.71 }];
    const SHIRTS = process.env.SHIRTS ? process.env.SHIRTS.split(',') : ['#f2efe6', '#2a4a6a'];
    const DIST = +(process.env.DIST || 1.9);
    for (const shirt of SHIRTS) {
      await ev(([looks, shirt]) => {
        const cb = window.__cb, P = cb.Player;
        if (window.__lp) for (const p of window.__lp) p.remove();
        window.__lp = looks.map((L, i) => {
          const look = cb.fillLook(Object.assign({ fem: false, jacket: false, hat: false, glasses: false, phone: false, carry: null, backpack: false, hoodie: false, age: 0.1, shirt, pants: '#3a5578', bottomKind: 0, long: false, sleeve: 0.22, topKind: 2, neck: 0.06, straight: true, shorts: false, skin: '#c68c62', beard: false, beardAmt: 0.1 }, L));
          const p = cb.Peds.spawnAt(P.x + 30 + 6, P.z - 2.4 + i * 1.2, { look, state: 'idle', h: -Math.PI / 2, noMind: true });
          p.timer = 1e9; p.speed = 0; p.anim.stance = null;
          return p;
        });
        cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4;
      }, [LOOKS, shirt]);
      await step(0.6);
      const cam = (i, ang, dist, hgt, look) => ev(([i, ang, dist, hgt, look]) => {
        const cb = window.__cb, p = window.__lp[i], c = cb.camera;
        const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = 40; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
      }, [i, ang, dist, hgt, look]);
      const who = process.env.WHO ? process.env.WHO.split(',').map(Number) : shirt === '#f2efe6' ? [1, 2, 3, 4] : [4];
      for (const i of who) {
        await cam(i, 0.15, DIST, 1.3, 1.05); await shot(`dirt-${i}-front-${shirt.slice(1)}`); await cam(i, Math.PI - 0.15, DIST, 1.3, 1.05); await shot(`dirt-${i}-back-${shirt.slice(1)}`);
        if (process.env.SIDES) { await cam(i, Math.PI / 2, DIST, 1.3, 1.05); await shot(`dirt-${i}-side-${shirt.slice(1)}`); await cam(i, Math.PI * 0.75, DIST * 0.8, 0.9, 0.9); await shot(`dirt-${i}-low-${shirt.slice(1)}`); }
      }
    }
    await ev(() => { if (window.__lp) for (const p of window.__lp) p.remove(); window.__lp = null; });
    if (process.env.DIRTONLY) return;
  }
  // ----- the laundromat -----
  const S = await ev((pk) => {
    const cb = window.__cb, P = cb.Player;
    const list = cb.Shops.list.filter(s => s.name === 'LAUNDROMAT');
    list.sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z));
    // (PICK: the nth nearest, or 'wide' for the roomiest, or 'wide2' the next)
    if (/^wide/.test(pk)) list.sort((a, b) => (b.ru1 - b.ru0) * b.D - (a.ru1 - a.ru0) * a.D);
    const s = list[/^wide/.test(pk) ? +(pk.slice(4) || 1) - 1 : +pk];
    return s ? { n: list.length, id: s.id, inn: s.inn, out: s.out, face: s.face, W: +(s.ru1 - s.ru0).toFixed(2), D: +s.D.toFixed(2), sizes: list.slice(0, 6).map(t => [+(t.ru1 - t.ru0).toFixed(1), +t.D.toFixed(1)]) } : null;
  }, String(process.env.PICK || 0));
  console.log('LAUNDROMAT', JSON.stringify(S));
  if (!S) return;
  await ev(([x, z, h]) => window.__cb.Player.place(x, z, h), [S.inn.x, S.inn.z, S.face]);
  await step(2.5);
  const R = await ev((id) => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id);
    if (!rec) return null;
    if (!rec.populated) { rec.populated = true; cb.Interiors.populate(rec); }
    const ls = cb.Laundry.shopOf(rec);
    // (a few more running, to look at)
    let k = 0;
    for (const m of ls.washers.concat(ls.dryers)) if (!m.run && (k++ % 2 === 0)) cb.Laundry.startRun(ls, m, ['#a8323a', '#f2efe6', '#2d4fa1', '#1a1a1c', '#d4892a', '#e8e2d4'], null, Math.random() * 0.7);
    const T = rec.fit.laundry.table; if (T) cb.LaundryArt.folded(rec.group, T.x, cb.IN_F + 0.92, (T.z0 + T.z1) / 2 + 0.5, ['#2d4fa1', '#f2efe6', '#1a1a1c', '#c46a8a'], 3);
    return { washers: ls.washers.length, dryers: ls.dryers.length, change: !!ls.change, counter: !!ls.counter, chairs: ls.chairs.length, spots: ls.spots.length, peds: rec.peds.length, W: rec.fit.laundry.W, D: rec.fit.laundry.D };
  }, S.id);
  console.log('ROOM', JSON.stringify(R));
  // (you, out of the way: on the pavement outside; the room stays as it is)
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z, cb.Player.h); }, [S.out.x, S.out.z]);
  await step(1.5);
  // (cameras in the room's own frame: x across from the left wall, z back from the window)
  const rc = (lx, ly, lz, tx, ty, tz) => ev(([id, lx, ly, lz, tx, ty, tz]) => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id), c = cb.camera, F = cb.IN_F;
    const [x, z] = rec.toW(lx, lz), [x2, z2] = rec.toW(tx, tz);
    c.position.set(x, F + ly, z); c.fov = 55; c.updateProjectionMatrix(); c.lookAt(x2, F + ty, z2);
  }, [S.id, lx, ly, lz, tx, ty, tz]);
  const W = R.W, D = R.D;
  await rc(W - 1.7, 1.72, -0.3, W * 0.4, 1.0, -D * 0.8); await shot('room-door');
  await rc(W * 0.5, 1.7, -D + 0.6, W * 0.5, 1.0, -1.5); await shot('room-back');
  await rc(1.6, 1.3, -1.8, 0.4, 0.6, -D * 0.6); await shot('washers');
  await rc(1.25, 0.75, -D * 0.5 + 0.2, 0.3, 0.45, -D * 0.5 - 0.6); await shot('washer-close');
  await rc(W - 1.7, 1.5, -1.9, W - 0.4, 0.9, -D * 0.6); await shot('dryers');
  await rc(W * 0.5, 1.6, -D + 1.4, W * 0.5, 0.9, -D + 0.1); await shot('back-wall');
  await rc(W * 0.5 - 1.2, 1.55, -D * 0.5, W * 0.5, 0.92, -D * 0.5 - 0.1); await shot('table');
  await rc(W * 0.5, 1.6, -2.4, 0.6, 0.5, -0.6); await shot('chairs');
  await step(20);
  await rc(W - 1.7, 1.72, -0.3, W * 0.4, 1.0, -D * 0.8); await shot('room-later');
  const st = await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); return { peds: rec.peds.length, jobs: rec.peds.map(p => p.job && p.job.laundry ? p.job.ph : p.lWait ? 'sit' : p.staff || p.state), running: rec.ls.washers.concat(rec.ls.dryers).filter(m => m.run && !m.run.done).length, calls: cb.renderer.info.render.calls, tris: cb.renderer.info.render.triangles }; }, S.id);
  console.log('LATER', JSON.stringify(st));
  // ----- at home: the washer and the dryer by the bedroom -----
  await ev(() => { const cb = window.__cb, H = cb.HOME_LAUNDRY; cb.Player.place(H.stand.x + 1.2, H.stand.z + 1.0, -Math.PI / 2); });
  await step(2.0);
  await ev(() => { const cb = window.__cb, G = cb.HomeLaundryGfx; G.init(); G.heap.visible = true; window.__hl = cb.LaundryArt.load(cb.scene, G.washer, ['#a8323a', '#f2efe6', '#2d4fa1', '#1a1a1c'], true); });
  await step(0.5);
  const hc = (x, y, z, tx, ty, tz) => ev(([x, y, z, tx, ty, tz]) => { const cb = window.__cb, c = cb.camera, FY = cb.EST.floorY; c.position.set(x, FY + y, z); c.fov = 55; c.updateProjectionMatrix(); c.lookAt(tx, FY + ty, tz); }, [x, y, z, tx, ty, tz]);
  await hc(201.6, 1.5, -181.0, 198.7, 0.7, -182.9); await shot('home-laundry');
  await hc(199.9, 0.7, -183.0, 198.7, 0.45, -183.3); await shot('home-washer-close');
}

// ---------- the whole thing: clothes getting dirty and people noticing, the hamper, a wash at home, a wash at a
// laundromat (change, a washer, a dryer, folding), the wash and fold, the laundromat's own customers ----------
export async function laundry({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 1 / 60; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.bank = 5000; cb.Homes.wear(0, true); cb.Save.d.home.dirt = {}; });
  const rec = () => ev(() => { const cb = window.__cb, r = cb.Laundry.rec(), L = cb.Player.look, D = cb.Humans.data, o = (cb.Player.slot * cb.PD_W + cb.PD_LOOK + 25) * 4; return { sweat: +r.sweat.toFixed(2), stale: +r.stale.toFixed(3), grime: +r.grime.toFixed(2), stains: +r.stains.toFixed(2), worn: +r.worn.toFixed(3), look: [+(L.sweat || 0).toFixed(2), +(L.grime || 0).toFixed(2), +(L.stains || 0).toFixed(2)], gpu: [+D[o].toFixed(2), +D[o + 1].toFixed(2), +D[o + 2].toFixed(2)], state: cb.Laundry.state(r) }; });
  // ----- a run in the sun: sweat soaking through -----
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; for (const v of [...cb.Vehicles.list]) v.remove(); cb.Traffic.target = () => 0; });
  for (let i = 0; i < 6; i++) await step(3, ['KeyW', 'ShiftLeft']);
  const R1 = await rec();
  ok('a run: the shirt sweated through (and it shows on you)', R1.sweat > 0.3 && R1.look[0] > 0.25 && R1.gpu[0] > 0.25, R1);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + Math.sin(P.h + Math.PI) * 1.7, P.y + 1.5, P.z + Math.cos(P.h + Math.PI) * 1.7); c.lookAt(P.x, P.y + 1.25, P.z); });
  await shot('sweaty-back');
  // it dries off, into the cloth
  await step(30);
  const R2 = await rec();
  ok('it dries off slowly (the shirt\'s been worn now)', R2.sweat < R1.sweat && R2.stale > R1.stale, { R1, R2 });
  // ----- knocked down: dust and dirt -----
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.Body.ragdoll(P, 2, 1.5, 0, 0.6); });
  await step(4);
  const R3 = await rec();
  ok('knocked down: dust and dirt on the clothes', R3.grime > 0.1 && R3.look[1] > 0.1, R3);
  // ----- a drip at lunch -----
  await ev(() => { const cb = window.__cb; for (let i = 0; i < 3; i++) cb.Laundry.spill(1); });
  await step(0.5);
  const R4 = await rec();
  ok('a spill at lunch: a spot down the front', R4.stains > 0.3 && R4.gpu[2] > 0.3, R4);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + Math.sin(P.h + 0.4) * 1.3, P.y + 1.45, P.z + Math.cos(P.h + 0.4) * 1.3); c.lookAt(P.x, P.y + 1.2, P.z); });
  await shot('dirty-front');
  // ----- people notice -----
  const B0 = await ev(() => window.__cb.Brain.barkLog.length);
  await ev(() => {
    const cb = window.__cb, P = cb.Player, r = cb.Laundry.rec();
    r.stale = 0.8; r.worn = 1.5;
    const p = cb.Peds.spawnAt(P.x + Math.sin(P.h) * 1.4, P.z + Math.cos(P.h) * 1.4, { h: P.h + Math.PI, state: 'idle' });
    p.timer = 1e9; cb.Laundry.barkT = 0;
  });
  let said = null;
  for (let i = 0; i < 20 && !said; i++) { await step(0.5); said = await ev((n) => { const cb = window.__cb, L = cb.Brain.barkLog.slice(n).map(b => b.text), all = Object.values(cb.LAUNDRY_LINES || {}).flat(); return L.find(t => all.includes(t)) || null; }, B0); if (!said) await ev(() => { window.__cb.Laundry.barkT = 0; }); }
  ok('people notice: a word from somebody close', !!said, said);
  const casino = await ev(() => { const cb = window.__cb; return { grubby: cb.Casino.grubby(), dressed: cb.Casino.dressed() }; });
  ok('the casino won\'t let you in like that', casino.grubby && !casino.dressed, casino);
  // ----- home: change, and what came off goes in the hamper -----
  const W1 = await ev(() => {
    const cb = window.__cb; cb.Homes.wear(1);
    return { hamper: cb.Laundry.hamper(), items: cb.Homes.wardrobeItems().map(i => i.name + ': ' + i.desc), look: [cb.Player.look.sweat || 0, cb.Player.look.grime || 0] };
  });
  ok('change at home: the dirty clothes go in the hamper (the wardrobe says so), the suit\'s clean', W1.hamper.includes('0') && W1.items.some(t => /Street:.*hamper/.test(t)) && W1.look[0] < 0.05 && W1.look[1] < 0.05, W1);
  // ----- do the laundry at home -----
  await ev(() => { const cb = window.__cb, H = cb.HOME_LAUNDRY; cb.Player.place(H.stand.x, H.stand.z, H.stand.h, cb.EST.floorY); cb.Time.hour = 14; });
  await step(1.5);
  const hp = await ev(() => document.getElementById('prompt') ? document.getElementById('prompt').textContent : '');
  ok('"Do the laundry" by the washer at home', /Do the laundry/.test(hp), hp);
  await ev(() => { const cb = window.__cb; cb.Market.stock(); if (cb.Save.d.home.soap === undefined) cb.Save.d.home.soap = 12; });
  const soap0 = await ev(() => window.__cb.Laundry.soap());
  const h0 = await ev(() => window.__cb.Time.hour + (window.__cb.Save.d.day || 0) * 24);
  await press('KeyE');
  const seenH = {};
  for (let k = 0; k < 120; k++) {
    await step(0.5);
    const s = await ev(() => { const cb = window.__cb, A = cb.Acts.cur, S = cb.Laundry.homeRun; return A ? { label: A.st && A.st.label, run: S && S.run ? +(S.run.t / S.run.dur).toFixed(2) : null, load: !!(S && S.L), heap: cb.HomeLaundryGfx.heap && cb.HomeLaundryGfx.heap.visible } : null; });
    if (!s) break;
    if (!seenH[s.label]) { seenH[s.label] = s; console.log('  home', JSON.stringify(s)); }
    if (s.label === 'The wash' && !seenH.shotW) { seenH.shotW = true; await step(2); await ev(() => { const cb = window.__cb, c = cb.camera, FY = cb.EST.floorY; c.position.set(200.6, FY + 1.0, -182.2); c.lookAt(198.7, FY + 0.45, -183.3); }); await shot('home-wash'); await press('KeyE'); }
    if (s.label === 'The dryer' && !seenH.shotD) { seenH.shotD = true; await step(2); await press('KeyE'); }
    if (s.label === 'Folding' && !seenH.shotF) { seenH.shotF = true; await step(2.5); await ev(() => { const cb = window.__cb, c = cb.camera, FY = cb.EST.floorY; c.position.set(201.2, FY + 1.7, -186.6); c.lookAt(203.5, FY + 0.6, -188.2); }); await shot('home-fold'); }
  }
  const HW = await ev(() => { const cb = window.__cb; return { hamper: cb.Laundry.hamper(), street: cb.Laundry.state(cb.Laundry.rec('0')), soap: cb.Save.d.home.soap, hours: cb.Time.hour + (cb.Save.d.day || 0) * 24 }; });
  ok('the laundry at home: the hamper, the washer (it turns), the wait, the dryer, folding on the bed, put away: clean', seenH['The hamper'] && seenH['Loading the washer'] && seenH['The wash'] && seenH['The wash'].load && seenH['Into the dryer'] && seenH['Folding'] && HW.hamper.length === 0 && HW.street === 'clean', { steps: Object.keys(seenH), HW });
  ok('it took the time a wash takes, and a load\'s worth of detergent', HW.hours - h0 > 0.6 && HW.soap === soap0 - 1, { took: +(HW.hours - h0).toFixed(2), soap0, soap: HW.soap });
  // ----- dirty again, and off to a laundromat -----
  await ev(() => { const cb = window.__cb; cb.Homes.wear(0); const r = cb.Laundry.rec(); r.grime = 0.6; r.sweat = 0.6; r.stains = 0.5; cb.Homes.wear(3); });
  const S = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const list = cb.Shops.list.filter(s => s.name === 'LAUNDROMAT' && cb.Shops.open(s, 14));
    list.sort((a, b) => Math.hypot(a.door.x - 360, a.door.z - 480) - Math.hypot(b.door.x - 360, b.door.z - 480));
    const s = list[0];
    return { n: list.length, id: s.id, inn: s.inn, face: s.face, open23: cb.Shops.open(s, 22.5), open3: cb.Shops.open(s, 3) };
  });
  ok('laundromats round town (the LAUNDROMAT signs), open six till eleven', S.n >= 3 && S.open23 && !S.open3, S);
  await ev(([x, z, h]) => window.__cb.Player.place(x, z, h), [S.inn.x, S.inn.z, S.face]);
  await step(3);
  const R0 = await ev((id) => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id); if (!rec) return null;
    if (!rec.populated) { rec.populated = true; cb.Interiors.populate(rec); }
    const ls = cb.Laundry.shopOf(rec);
    return { washers: ls.washers.length, dryers: ls.dryers.length, change: !!ls.change, chairs: ls.chairs.length, table: ls.spots.length, peds: rec.peds.filter(p => !p.staff).length, attendant: rec.peds.some(p => p.staff === 'attendant'), running: ls.washers.concat(ls.dryers).filter(m => m.run).length };
  }, S.id);
  ok('the room: washers down one wall, dryers stacked down the other, the change machine, chairs, the folding table, people at it', R0 && R0.washers >= 4 && R0.dryers >= 4 && R0.change && R0.chairs >= 2 && R0.peds >= 1 && R0.running >= 1, R0);
  // (watch them a while: loads going in, machines finishing, things moved to the dryers, folding, people leaving)
  const phases = {};
  for (let k = 0; k < 24; k++) {
    await step(2.5);
    const st = await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); return rec ? rec.peds.map(p => p.job && p.job.laundry ? p.job.ph : p.lWait ? 'sitting' : null).filter(Boolean) : []; }, S.id);
    for (const ph of st) phases[ph] = (phases[ph] || 0) + 1;
  }
  ok('the customers do their wash: loading, waiting, moving loads to the dryers, folding', (phases.loadW || phases.toW || phases.in) && phases.sitting && (phases.unloadW || phases.toUnloadW || phases.loadD || phases.toD || phases.fold || phases.unloadD), phases);
  // ----- your own: the change machine, a washer, the wait, a dryer, the wait, folding -----
  const sp = await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id), ls = rec.ls; const m = ls.washers[Math.floor(ls.washers.length / 2)]; return { x: m.stand.x, z: m.stand.z }; }, S.id);
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z, cb.Player.h); }, [sp.x, sp.z]);
  await step(1.0);
  const pr = await ev(() => document.getElementById('prompt') ? document.getElementById('prompt').textContent : '');
  ok('"Wash your laundry" by the washers', /Wash your laundry/.test(pr), pr);
  const money0 = await ev(() => window.__cb.Money.total()), t0 = await ev(() => window.__cb.Time.hour + (window.__cb.Save.d.day || 0) * 24);
  await press('KeyE');
  const seen = {};
  for (let k = 0; k < 140; k++) {
    await step(0.5);
    const s = await ev(() => { const cb = window.__cb, A = cb.Acts.cur, S = cb.Laundry.session; return A && S ? { label: A.st && A.st.label, w: S.w.run ? +(S.w.run.t / S.w.run.dur).toFixed(2) : null, d: S.d.run ? +(S.d.run.t / S.d.run.dur).toFixed(2) : null, wl: !!(S.w.run && S.w.run.L), dl: !!(S.d.run && S.d.run.L) } : null; });
    if (!s) break;
    if (!seen[s.label]) { seen[s.label] = s; console.log('  shop', JSON.stringify(s)); }
    if (s.label === 'The wash' && !seen.shotW) { seen.shotW = true; await step(3); await shot('my-wash'); await press('KeyE'); }
    if (s.label === 'The dryer' && !seen.shotD) { seen.shotD = true; await step(3); await shot('my-dryer'); await press('KeyE'); }
    if (s.label === 'Folding' && !seen.shotF) { seen.shotF = true; await step(2.5); await shot('my-folding'); }
  }
  const E = await ev(() => { const cb = window.__cb; return { hamper: cb.Laundry.hamper(), st: cb.Laundry.state(cb.Laundry.rec('0')), money: cb.Money.total(), hours: cb.Time.hour + (cb.Save.d.day || 0) * 24, state: cb.Player.state }; });
  // (folding at the table, where the room has one)
  ok('your wash: change from the machine, the washer, the wait, a dryer, the wait, folding; clean, and paid for', seen['Change from the machine'] && seen['Loading the washer'] && seen['The wash'] && seen['The wash'].wl && seen['Into a dryer'] && seen['The dryer'] && seen['The dryer'].dl && (seen['Folding'] || !R0.table) && E.hamper.length === 0 && E.st === 'clean' && money0 - E.money > 5 && E.state === 'foot', { steps: Object.keys(seen), table: R0.table, E, paid: +(money0 - E.money).toFixed(2) });
  ok('the time goes by (skipping the waits)', E.hours - t0 > 0.6, { took: +(E.hours - t0).toFixed(2) });
  // ----- wash and fold: dropped off at the counter, home by tonight -----
  const hasCounter = await ev((id) => !!window.__cb.Interiors.built.get(id).ls.counter, S.id);
  if (hasCounter) {
    await ev(() => { const cb = window.__cb; cb.Homes.wear(0); const r = cb.Laundry.rec(); r.grime = 0.7; cb.Homes.wear(1); });
    const cs = await ev((id) => { const c = window.__cb.Interiors.built.get(id).ls.counter; return { x: c.x, z: c.z, h: c.h }; }, S.id);
    await ev(([x, z, h]) => window.__cb.Player.place(x, z, h), [cs.x, cs.z, cs.h]);
    await step(1.0);
    const pc = await ev(() => document.getElementById('prompt') ? document.getElementById('prompt').textContent : '');
    await press('KeyE');
    await step(0.5);
    const F1 = await ev(() => ({ drop: window.__cb.Save.d.home.dropOff, hamper: window.__cb.Laundry.hamper() }));
    await ev(() => window.__cb.Time.addHours(4.5));
    await step(1.5);
    const F2 = await ev(() => ({ drop: window.__cb.Save.d.home.dropOff, hamper: window.__cb.Laundry.hamper(), st: window.__cb.Laundry.state(window.__cb.Laundry.rec('0')) }));
    ok('wash and fold at the counter: dropped off, and back clean a few hours later', /Wash and fold/.test(pc) && F1.drop && F1.drop.keys.includes('0') && !F2.drop && F2.st === 'clean', { pc, F1, F2 });
  } else ok('wash and fold at the counter (this one has none)', true);
  // ----- everyone else: some people's clothes are worn and dirty too -----
  const pop = await ev(() => {
    // (in the afternoon, when more of them are sweating)
    const cb = window.__cb; cb.Time.hour = 14; let sw = 0, gr = 0, stn = 0, n = 2000;
    for (let i = 0; i < n; i++) { const L = cb.fillLook(null); if (L.sweat) sw++; if (L.grime) gr++; if (L.stains) stn++; }
    return { sweat: +(sw / n).toFixed(3), grime: +(gr / n).toFixed(3), stains: +(stn / n).toFixed(3) };
  });
  ok('about town: most people clean, some sweaty, grimy or spotted', pop.sweat > 0.03 && pop.grime > 0.03 && pop.stains > 0.02 && pop.sweat + pop.grime + pop.stains < 0.3, pop);
  // ----- and it's all in the save -----
  const sv = await ev(() => { const cb = window.__cb; cb.Save.write(); const d = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /cobalt/i.test(k)) || '') || '{}'); return { dirt: !!(d.home && d.home.dirt), soap: d.home && d.home.soap }; });
  ok('kept in the save: how dirty each outfit is, the detergent', sv.dirt && sv.soap !== undefined, sv);
  const n = checks.filter(c => c[1]).length;
  console.log(`LAUNDRY CHECKS ${n}/${checks.length}`);
}

// ---------- debug: long hair on people sitting with their phones (the laundromat's chairs) ----------
export async function hairsit({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; document.getElementById('hud').hidden = true; });
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); for (const v of [...cb.Vehicles.list]) v.remove(); cb.Traffic.target = () => 0; });
  const STY = (process.env.STY || 'long,waves,fringe,lob,braids,locs,curls,ponytail').split(',');
  await ev(([sty, phone]) => {
    const cb = window.__cb, P = cb.Player;
    window.__lp = sty.map((hs, i) => {
      const look = cb.fillLook({ fem: true, hairStyle: hs, hair: '#3a2416', jacket: false, hat: false, glasses: false, phone, carry: null, backpack: false, skirt: null, shirt: '#2d4fa1', pants: '#1d2433' });
      const p = cb.Peds.spawnAt(P.x + 30 + 6, P.z - 4.2 + i * 1.2, { look, state: 'idle', h: -Math.PI / 2, noMind: true });
      p.state = 'sit'; p.bench = { s: { alive: true, sitters: 1 }, x: p.x, z: p.z, h: p.h }; p.anim.benchW = 1; p.timer = 1e9; p.speed = 0;
      return p;
    });
    cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4;
  }, [STY, !process.env.NOPHONE]);
  await step(1.5);
  const cam = (i, ang, dist, hgt, look) => ev(([i, ang, dist, hgt, look]) => {
    const cb = window.__cb, p = window.__lp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = 40; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look]);
  for (let i = 0; i < STY.length; i++) { await cam(i, 0.5, 1.6, 1.2, 0.9); await shot(`sit-${STY[i]}-front`); await cam(i, Math.PI * 0.85, 1.6, 1.3, 0.9); await shot(`sit-${STY[i]}-back`); }
  const info = await ev(() => window.__lp.map(p => ({ st: p.state, hs: p.look.hairStyle, y: +p.y.toFixed(2), sit: p.anim.benchW })));
  console.log('PEOPLE', JSON.stringify(info));
}

// ---------- debug: the laundromat while your wash runs, each person near you up close ----------
export async function laundbg({ ev, shot, step, press }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 17; cb.Time.speed = 1 / 60; document.getElementById('hud').hidden = true; cb.Save.d.bank = 5000; cb.Homes.wear(0, true); cb.Save.d.home.dirt = {}; const r = cb.Laundry.rec(); r.grime = 0.6; cb.Homes.wear(3); });
  const S = await ev(() => {
    const cb = window.__cb;
    const list = cb.Shops.list.filter(s => s.name === 'LAUNDROMAT');
    list.sort((a, b) => Math.hypot(a.door.x - 360, a.door.z - 480) - Math.hypot(b.door.x - 360, b.door.z - 480));
    const s = list[0];
    return { id: s.id, inn: s.inn, face: s.face };
  });
  await ev(([x, z, h]) => window.__cb.Player.place(x, z, h), [S.inn.x, S.inn.z, S.face]);
  await step(3);
  await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); if (!rec.populated) { rec.populated = true; cb.Interiors.populate(rec); } cb.Laundry.shopOf(rec); }, S.id);
  await step(20);
  const sp = await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id), ls = rec.ls; const m = ls.washers[Math.floor(ls.washers.length / 2)]; return { x: m.stand.x, z: m.stand.z }; }, S.id);
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z, cb.Player.h); }, [sp.x, sp.z]);
  await step(1.0);
  // (a chair kept free for you: whoever's in the one nearest the washers gets up and goes)
  await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id), ls = rec.ls; for (const c of ls.chairs) { if (c.p && c.p !== 'you' && !c.p.removed) { const q = c.p; c.p = null; q.lWait = null; q.remove(); break; } } }, S.id);
  await press('KeyE');
  for (let k = 0; k < 60; k++) { await step(0.5); const l = await ev(() => window.__cb.Acts.cur && window.__cb.Acts.cur.st && window.__cb.Acts.cur.st.label); if (l === 'The wash') break; }
  for (let k = 0; k < 6; k++) { await step(1); await shot('wait-view'); }
  const near = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    return cb.Peds.list.filter(p => !p.removed && Math.hypot(p.x - P.x, p.z - P.z) < 3).map(p => ({ id: p.id, d: +Math.hypot(p.x - P.x, p.z - P.z).toFixed(2), st: p.state, ph: p.job && p.job.ph, hs: p.look && p.look.hairStyle, fem: p.look && p.look.fem, bench: p.anim.benchW, reach: p.anim.reach, crouch: p.anim.crouch, phone: p.anim.phone, over: !!p.anim.over, y: +p.y.toFixed(2), h: +p.h.toFixed(2), slot: p.slot }));
  });
  console.log('NEAR', JSON.stringify(near));
  for (const q of near) {
    await ev((id) => { const cb = window.__cb, p = cb.Peds.list.find(o => o.id === id); if (!p) return; const c = cb.camera; c.position.set(p.x + Math.sin(p.h) * 1.4, p.y + 1.5, p.z + Math.cos(p.h) * 1.4); c.fov = 50; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + 1.0, p.z); }, q.id);
    await shot(`near-${q.id}-${q.st}-${q.ph || ''}-${q.hs || ''}`);
  }
}
