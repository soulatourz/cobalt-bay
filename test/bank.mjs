// ---------------- V15: banks and the ski mask ----------------
// node test/play.mjs bank        ONLY=mask,masked,unmasked,shop,face to pick sections
export async function bank({ page, ev, shot, step, press, state, tp }) {
  const only = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const results = [];
  const check = (name, ok, info) => { results.push([name, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
  const cam = (x, y, z, lx, ly, lz, fov = 50) => ev(([x, y, z, lx, ly, lz, fov]) => { const c = window.__cb.camera; c.position.set(x, y, z); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(lx, ly, lz); }, [x, y, z, lx, ly, lz, fov]);
  const T0 = Date.now(), lap = k => console.log(`-- ${k} done at ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active && cb.Missions.cleanup) cb.Missions.cleanup(cb.Missions.active);
    cb.Missions.active = null; cb.Police.reset();
    cb.Arsenal.give('pistol', 120);
    cb.Save.d.cash = 500;
  });
  const banks = await ev(() => window.__cb.Banks.list.map(s => ({ id: s.id, name: s.bankName, x: +s.out.x.toFixed(1), z: +s.out.z.toFixed(1), face: +s.face.toFixed(2), W: +(s.ru1 - s.ru0).toFixed(1), D: +s.D.toFixed(1), wealth: s.wealth, open: window.__cb.Shops.open(s, 11) })));
  console.log('banks', JSON.stringify(banks));
  check('five or six bank branches, spread out', banks.length >= 5, banks.length);

  // walk into a bank: in at the door, then stand in the lobby facing the counter
  const enter = async (b) => {
    await ev(() => { window.__cb.Time.hour = 11; });
    await tp(b.x, b.z, b.face);
    await step(1.5);
    await step(1.3, ['KeyW']);
    await step(0.6);
    // a couple of steps into the lobby
    await ev((id) => { const cb = window.__cb, s = cb.Shops.list[id], rec = cb.Interiors.built.get(id); if (!rec) return; const [x, z] = rec.toW((s.ru1 - s.ru0) * 0.62, s.plan.cz1 + 1.3); cb.Player.x = x; cb.Player.z = z; }, b.id);
    await step(0.3);
    return ev((id) => { const cb = window.__cb, I = cb.Interiors; return { inside: I.inside ? I.inside.id : null, built: I.built.has(id), staff: I.built.get(id) ? I.built.get(id).peds.filter(p => p.staff).map(p => p.staff) : [] }; }, b.id);
  };
  // point the camera (and so the gun) at someone
  const aimAt = (pred) => ev((pred) => {
    const cb = window.__cb, P = cb.Player, J = cb.Banks.job, rec = cb.Interiors.built.get(cb.Interiors.inside.id);
    const p = rec.peds.find(q => !q.dead && !q.removed && new Function('q', 'return ' + pred)(q));
    if (!p) return null;
    // the crosshair sits over the right shoulder: aim from there so it lands on them
    let yaw = Math.atan2(-(p.x - P.x), -(p.z - P.z));
    for (let k = 0; k < 4; k++) { const ox = P.x + Math.cos(yaw) * 0.68, oz = P.z - Math.sin(yaw) * 0.68; yaw = Math.atan2(-(p.x - ox), -(p.z - oz)); }
    cb.CameraRig.yaw = yaw; cb.CameraRig.pitch = 0.08; P.h = yaw + Math.PI;
    return { staff: p.staff, d: +Math.hypot(p.x - P.x, p.z - P.z).toFixed(1) };
  }, pred);

  // ---------- the mask itself ----------
  if (want('mask') || want('masked')) {
    const shopOk = await ev(() => {
      const cb = window.__cb, P = cb.Player;
      const s = cb.Shops.list.filter(s => s.kind === 'clothes' && (s.ru1 - s.ru0) > 4).sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z))[0];
      return s && { id: s.id, x: s.out.x, z: s.out.z, face: s.face };
    });
    await ev(() => { window.__cb.Time.hour = 13; });
    await tp(shopOk.x, shopOk.z, shopOk.face); await step(1.5); await step(1.3, ['KeyW']); await step(0.4);
    const sp = await ev((id) => { const I = window.__cb.Interiors, rec = I.built.get(id); const s = rec && rec.spots.find(s => typeof s.text === 'function'); return s && { x: s.x, z: s.z }; }, shopOk.id);
    let bought = false;
    if (sp) {
      await ev(([x, z]) => { const P = window.__cb.Player; P.x = x; P.z = z; }, [sp.x, sp.z]);
      await step(0.3);
      const pr = await ev(() => document.getElementById('prompt').textContent);
      const c0 = await ev(() => window.__cb.Save.d.cash);
      await press('KeyE'); await step(0.3);
      const c1 = await ev(() => ({ cash: window.__cb.Save.d.cash, owned: window.__cb.Mask.owned }));
      console.log('mask shop', pr, c0, JSON.stringify(c1));
      bought = c1.owned && c1.cash === c0 - 40;
    }
    check('buy a ski mask at a clothes shop', bought);
    if (!bought) await ev(() => { window.__cb.Save.d.items = { mask: true }; });
    await step(1.0, ['KeyS']);
    await ev(() => window.__cb.Arsenal.select('fists'));
    await press('KeyB'); await step(1.0);
    const m = await ev(() => { const cb = window.__cb, P = cb.Player; return { on: cb.Mask.on, look: P.look.mask, dress: cb.Humans.dress(P.look).filter(n => /hair|hat|glasses/.test(n)) }; });
    console.log('mask on', JSON.stringify(m));
    check('B pulls it on (no hair or hat over it)', m.on && m.dress.length === 0, m);
    // a close look at the face
    await ev(() => { const cb = window.__cb, P = cb.Player; cb.Time.hour = 13; P.h = 0; });
    await step(0.2);
    const pp = await ev(() => { const P = window.__cb.Player; return { x: P.x, y: P.y, z: P.z, h: P.h }; });
    await cam(pp.x + Math.sin(pp.h) * 1.1, pp.y + 1.65, pp.z + Math.cos(pp.h) * 1.1, pp.x, pp.y + 1.6, pp.z, 35); await shot('mask-face');
    await cam(pp.x + Math.sin(pp.h + 0.9) * 2.6, pp.y + 1.4, pp.z + Math.cos(pp.h + 0.9) * 2.6, pp.x, pp.y + 1.1, pp.z, 45); await shot('mask-body');
    if (!want('masked')) { await press('KeyB'); await step(1); }
    lap('mask');
  }

  // ---------- a masked robbery ----------
  if (want('masked')) {
    await ev(() => { const cb = window.__cb; cb.Save.d.items = { mask: true }; if (!cb.Mask.on) cb.Mask.set(true, true); cb.Brain.calls.length = 0; cb.Police.reset(); cb.Arsenal.select('pistol'); });
    const b = banks[0];
    await ev(() => { const P = window.__cb.Police; let v = P.knowFace; window.__kf = []; Object.defineProperty(P, 'knowFace', { get() { return v; }, set(x) { if (x && !v) window.__kf.push((new Error().stack || '').split('\n').slice(1, 5).join(' | ') + ' mask=' + window.__cb.Mask.on); v = x; }, configurable: true }); });
    const e = await enter(b);
    console.log('entered', JSON.stringify(e));
    check('walk into the bank: tellers, a manager, a guard', e.inside === b.id && e.staff.includes('teller') && e.staff.includes('manager') && e.staff.includes('guard'), e);
    await shot('bank-lobby');
    // cover the guard first
    const g = await aimAt("q.staff === 'guard'");
    await step(0.25);
    await step(1.2, ['KeyK']);
    const s1 = await ev(() => { const J = window.__cb.Banks.job; return J && { guard: J.guard && J.guard.state, guardHostile: J.guard && J.guard.hostile, tellers: J.tellers.map(T => T.p.state) }; });
    console.log('guard', JSON.stringify(g), JSON.stringify(s1));
    check('a gun out in the bank starts the robbery; covered, the guard gives up', s1 && s1.guard === 'handsup' && !s1.guardHostile, s1);
    await shot('bank-guard');
    // each teller in turn
    let tellers = await ev(() => window.__cb.Banks.job.tellers.length);
    const aimDbg = (label) => ev((label) => {
      const cb = window.__cb, P = cb.Player, J = cb.Banks.job;
      const all = J.tellers.map(T => T.p).concat([J.manager, J.guard]).filter(Boolean);
      return label + ' ' + JSON.stringify({ raised: P.raised, foe: P.aimFoe ? P.aimFoe.staff || 'ped' : null, yaw: +cb.CameraRig.yaw.toFixed(2), cam: [+cb.camera.position.x.toFixed(1), +cb.camera.position.z.toFixed(1)], P: [+P.x.toFixed(1), +P.z.toFixed(1)], ad: P.aimDir ? [+P.aimDir.x.toFixed(2), +P.aimDir.z.toFixed(2)] : null, list: all.map(p => { const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz); return p.staff + ':' + d.toFixed(1) + ':' + ((dx * P.aimDir.x + dz * P.aimDir.z) / (d * Math.hypot(P.aimDir.x, P.aimDir.z))).toFixed(3) + ':' + cb.Banks.aimedAt(p); }), tT: J.tellers.map(T => T.t.toFixed(1)), mgrT: J.mgrT.toFixed(1) });
    }, label);
    for (let i = 0; i < tellers; i++) {
      await aimAt(`q.staff === 'teller' && !window.__cb.Banks.job.tellers.find(T => T.p === q).done`);
      await step(0.25);
      await step(1.0, ['KeyK']);
      console.log(await aimDbg('teller' + i));
      await step(1.6, ['KeyK']);
    }
    const s2 = await ev(() => { const J = window.__cb.Banks.job; return { take: J.take, done: J.tellers.filter(T => T.done).length, n: J.tellers.length, cash: window.__cb.Save.d.cash }; });
    console.log('tellers', JSON.stringify(s2));
    check('a gun on each teller: they fill a bag', s2.done === s2.n && s2.take > 1000, s2);
    await shot('bank-tellers');
    // the manager opens the vault
    await aimAt("q.staff === 'manager'");
    await step(0.25);
    await step(0.8, ['KeyK']);
    console.log(await aimDbg('manager'));
    await step(1.0, ['KeyK']);
    let v = null;
    for (let k = 0; k < 10; k++) { await step(1); v = await ev(() => { const J = window.__cb.Banks.job; return J ? { vault: J.vault, open: J.s.vaultOpen, hp: window.__cb.Player.health } : { gone: true, hp: window.__cb.Player.health }; }); if (v.open || v.gone) break; }
    await step(2);
    console.log('vault', JSON.stringify(v));
    check('the manager opens the vault', v && v.open, v);
    // into the vault, clear the shelves
    const vin = await ev(() => { const s = window.__cb.Banks.list[0], rec = window.__cb.Interiors.built.get(s.id); if (!rec) return null; const [x, z] = rec.toW(s.plan.vx, -s.D + 0.75); return { x, z }; });
    if (!vin) { check('still in the bank', false); return; }
    await ev(([x, z]) => { const P = window.__cb.Player; P.x = x; P.z = z; }, [vin.x, vin.z]);
    await shot('bank-vault');
    await step(5.6);
    const s3 = await ev(() => { const J = window.__cb.Banks.job; return J ? { take: J.take, emptied: !!J.emptied, alarmed: J.alarmed } : { gone: true }; });
    console.log('vault cash', JSON.stringify(s3));
    check('clear the vault: the big money', s3.emptied && s3.take > 9000, s3);
    // out the door
    await tp(b.x, b.z, b.face + Math.PI); await step(1.5);
    const s4 = await ev(() => { const cb = window.__cb; return { job: !!cb.Banks.job, heat: cb.Police.heatLevel, face: cb.Police.knowFace, closed: cb.Banks.closed(cb.Banks.list[0]), cash: cb.Save.d.cash }; });
    console.log('out', JSON.stringify(s4));
    console.log('knowFace set by', JSON.stringify(await ev(() => window.__kf)));
    check('out of the bank: three stars, but they want a masked suspect', !s4.job && s4.heat >= 3 && !s4.face, s4);
    check('the branch closes for a couple of days', s4.closed);
    // the staff remember a robbery, not you
    const mem = await ev((id) => { const R = window.__cb.Save.d.brain.regs; return Object.keys(R).filter(k => k.startsWith('st:' + id + ':')).map(k => ({ k, op: R[k].op, inc: R[k].inc })); }, b.id);
    console.log('staff memory', JSON.stringify(mem));
    check('the tellers remember being robbed, but not who by', mem.length > 0 && mem.every(m => m.op > -0.2 && m.inc.some(i => i[0] === 'robbed' || i[0] === 'threatened')), mem);
    // get clear, the mask comes off where nobody can see, and the police can't find who they're after
    const hide = await ev(() => { const cb = window.__cb; for (const v of cb.Vehicles.list.slice()) if (v.policeUnit && !v.isPlayer) v.remove(); for (const p of cb.Peds.list.slice()) if (p.cop) p.remove(); cb.Police.saw = false; cb.Police.seen = false; cb.Police.grace = 0; return true; });
    await tp(b.x + 260, b.z + 120, 0);
    await step(1.0);
    await press('KeyB'); await step(1.2);
    const s5 = await ev(() => { const cb = window.__cb; return { mask: cb.Mask.on, face: cb.Police.knowFace, heat: cb.Police.heatLevel }; });
    let lost = false;
    for (let k = 0; k < 14 && !lost; k++) { await step(3); lost = await ev(() => window.__cb.Police.heatLevel === 0); }
    const s6 = await ev(() => ({ heat: window.__cb.Police.heatLevel, face: window.__cb.Police.knowFace }));
    console.log('unmasked', JSON.stringify(s5), JSON.stringify(s6), hide);
    check('mask off out of sight: the police have lost their suspect', !s5.mask && !s5.face && lost, { s5, s6 });
    lap('masked');
  }

  // ---------- the same, without the mask: they know your face ----------
  if (want('unmasked')) {
    await ev(() => { const cb = window.__cb; if (cb.Mask.on) cb.Mask.set(false, true); cb.Police.reset(); cb.Arsenal.select('pistol'); });
    const b = banks[1];
    const e = await enter(b);
    console.log('entered', JSON.stringify(e));
    await aimAt("q.staff === 'teller'");
    await step(0.25);
    await step(2.8, ['KeyK']);
    const s1 = await ev(() => { const J = window.__cb.Banks.job; return J && { take: J.take }; });
    await tp(b.x, b.z, b.face + Math.PI); await step(1.5);
    for (let k = 0; k < 14; k++) { await step(3); if (await ev(() => window.__cb.Police.heatLevel >= 3)) break; }
    const s2 = await ev((id) => { const cb = window.__cb, R = cb.Save.d.brain.regs; return { heat: cb.Police.heatLevel, face: cb.Police.knowFace, staff: Object.keys(R).filter(k => k.startsWith('st:' + id + ':')).map(k => R[k].op) }; }, b.id);
    console.log('unmasked robbery', JSON.stringify(s1), JSON.stringify(s2));
    check('without the mask: the police know your face', s2.heat >= 3 && s2.face, s2);
    check('and the teller you robbed thinks the worst of you', s2.staff.some(op => op <= -0.5), s2.staff);
    await ev(() => window.__cb.Police.reset());
    lap('unmasked');
  }

  // ---------- nobody serves a mask ----------
  if (want('shop')) {
    await ev(() => { const cb = window.__cb; cb.Save.d.items = { mask: true }; cb.Police.reset(); cb.Arsenal.select('fists'); cb.Time.hour = 13; });
    const s = await ev(() => { const cb = window.__cb, P = cb.Player; const sh = cb.Shops.list.filter(s => s.kind === 'restaurant' && s.D > 6 && (s.ru1 - s.ru0) > 4.6).sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z))[0]; return { id: sh.id, x: sh.out.x, z: sh.out.z, face: sh.face }; });
    await tp(s.x, s.z, s.face); await step(1.5); await step(1.3, ['KeyW']);
    const sp = await ev((id) => { const rec = window.__cb.Interiors.built.get(id); return rec.spots[0] && { x: rec.spots[0].x, z: rec.spots[0].z }; }, s.id);
    await ev(([x, z]) => { const P = window.__cb.Player; P.x = x; P.z = z; P.health = 40; }, [sp.x, sp.z]);
    await step(0.3);
    await ev(() => window.__cb.Mask.set(true, true)); await step(0.2);
    const c0 = await ev(() => window.__cb.Save.d.cash);
    await press('KeyE'); await step(0.3);
    const c1 = await ev(() => ({ cash: window.__cb.Save.d.cash, bark: window.__cb.Brain.barkLog.slice(-1)[0] }));
    await ev(() => window.__cb.Mask.set(false, true)); await step(0.2);
    await press('KeyE'); await step(0.3);
    const c2 = await ev(() => window.__cb.Save.d.cash);
    console.log('shop', c0, JSON.stringify(c1), c2);
    check('masked: the shop won\'t serve you; unmasked, it does', c1.cash === c0 && c2 < c0, { c0, c1, c2 });
    await step(1, ['KeyS']);
    lap('shop');
  }

  // ---------- taking it off in front of a witness ----------
  if (want('face')) {
    await ev(() => { const cb = window.__cb; cb.Save.d.items = { mask: true }; cb.Police.reset(); cb.Arsenal.select('pistol'); cb.Time.hour = 13; cb.Peds.clear(); });
    await tp(6 * 80, 7 * 80, Math.PI / 2);
    await step(0.5);
    await ev(() => { const cb = window.__cb; if (!cb.Mask.on) cb.Mask.set(true, true); });
    // fire into the air, masked, in front of someone
    const w = await ev(() => {
      const cb = window.__cb, P = cb.Player;
      const p = cb.Peds.spawnAt(P.x + 9, P.z + 0.4, { h: -Math.PI / 2, state: 'idle', pers: { brave: 0.95, temper: 0.1, curious: 0.2, chatty: 0.5 } });
      p.timer = 1e9; p.mind.managed = 'test'; window.__w = p;
      cb.CameraRig.yaw = Math.atan2(-1, -1); cb.CameraRig.pitch = 0.05;
      return { op: p.mind.op };
    });
    await step(0.3); await step(0.3, ['KeyK', 'KeyJ']); await step(1.0);
    const w1 = await ev(() => { const M = window.__w.mind; return { op: +M.op.toFixed(2), knows: !!M.knows, maskSaw: !!M.maskSaw, face: window.__cb.Police.knowFace }; });
    await ev(() => { const cb = window.__cb, p = window.__w; cb.Arsenal.select('fists'); p.mind.react = null; p.state = 'idle'; p.timer = 1e9; p.h = p.wantH = -Math.PI / 2; cb.Brain.calls.length = 0; });
    await step(0.3);
    await press('KeyB'); await step(1.2);
    const w2 = await ev(() => { const M = window.__w.mind; return { op: +M.op.toFixed(2), knows: !!M.knows, calls: window.__cb.Brain.calls.map(C => ({ masked: C.masked })), bark: window.__cb.Brain.barkLog.slice(-2).map(b => b.text) }; });
    console.log('witness', JSON.stringify(w), JSON.stringify(w1), JSON.stringify(w2));
    check('masked: the witness saw "someone in a mask"', w1.maskSaw && !w1.knows && w1.op > -0.1, w1);
    check('the mask comes off in front of them: they know it was you', w2.knows && w2.op < -0.2, w2);
    lap('face');
  }
  const pass = results.filter(r => r[1]).length;
  console.log(`SUMMARY ${pass}/${results.length} passed${pass < results.length ? '; failed: ' + results.filter(r => !r[1]).map(r => r[0]).join(' | ') : ''}`);
}
