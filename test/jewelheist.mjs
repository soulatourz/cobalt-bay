// ---------- V42: the jewellery store job: smash the cases, the alarm and the guard, the bag, the fence ----------
export async function jewelheist({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 14; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.loot = 0; cb.Save.d.heists = {}; });
  // ----- a jeweller's, and its cases in sections -----
  const s = await ev(() => {
    const cb = window.__cb, L = cb.Shops.list.filter(s => s.kind === 'jewelry' && s.D > 5.5 && (s.ru1 - s.ru0) > 4.4);
    const sh = L[1] || L[0];
    return sh && { id: sh.id, x: sh.inn.x, z: sh.inn.z, face: sh.face };
  });
  ok('a jeweller\'s in town', !!s, s);
  if (!s) { console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length); return; }
  await tp(s.x, s.z, s.face);
  await step(2);
  const c0 = await ev(id => { const cb = window.__cb, rec = cb.Interiors.built.get(id); return rec && rec.cases ? { n: rec.cases.length, lids: rec.cases.filter(c => c.lid.visible).length, worth: rec.cases.reduce((a, c) => a + c.value, 0), inside: cb.Interiors.inside && cb.Interiors.inside.id === id } : null; }, s.id);
  ok('its glass cases in sections, each with its own glass and stock', c0 && c0.n >= 4 && c0.lids === c0.n && c0.worth > 40000 && c0.inside, c0);
  // (stand at a section of the back case, facing it)
  const at = i => ev(([id, i]) => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id), back = rec.cases.filter(c => c.x1 - c.x0 > c.z1 - c.z0), c = i === null ? back.find(c => !c.smashed) : back[i]; if (!c) return null;
    const [x, z] = rec.toW((c.x0 + c.x1) / 2, c.z1 + 0.42), [tx, tz] = rec.toW((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2);
    cb.Player.place(x, z, Math.atan2(tx - x, tz - z));
    cb.CameraRig.yaw = cb.Player.h + Math.PI;
    return { i: rec.cases.indexOf(c), x: +x.toFixed(2), z: +z.toFixed(2), tx: +tx.toFixed(2), tz: +tz.toFixed(2) };
  }, [s.id, i]);
  const a0 = await at(0);
  await ev(() => { const cb = window.__cb; cb.Arsenal.select('fists'); });
  await step(0.4);
  await shot('case');
  // ----- a punch through the glass -----
  // (who broke which: the guard shoots back from the first case on, and a stray of his can break another case)
  await ev(() => { const cb = window.__cb, H = cb.Heist; if (H.smash.tagged) return; const f = H.smash; H.smash = function (c, who) { if (!c.smashed) c.by = who === cb.Player ? 'you' : (who && who.staff) || 'other'; return f.call(this, c, who); }; H.smash.tagged = true; });
  for (let k = 0; k < 3; k++) { await press('KeyR'); await step(0.45); }
  // (the punch goes where you swing it: at the case in front, or the next one along if you turn to the clerk)
  // (the one punched open and emptied: what's in the bag is its stock; a stray shot from the guard may have broken
  // another, its stock still in it)
  const h1 = await ev(id => { const cb = window.__cb, rec = cb.Interiors.built.get(id), S = rec.cases.filter(c => c.smashed), M = S.filter(c => c.by === 'you'), c = M[0] || S[0], g = rec.peds.find(p => p.staff === 'guard'); return { n: S.length, by: S.map(c => c.i + ':' + c.by), mine: M.length, mineWorth: M.reduce((a, c) => a + c.value, 0), empty: S.every(c => !c.items.visible && !c.lid.visible), i: c ? c.i : -1, value: c ? c.value : 0, loot: cb.Save.d.loot || 0, heat: cb.Police.heatLevel, guard: g ? { state: g.state, hostile: !!g.hostile } : null, chip: !document.getElementById('lootChip').hidden, val: document.getElementById('lootVal').textContent }; }, s.id);
  ok('a punch through the glass: the case empty, its stock in your bag (only what you broke), the alarm (two stars), the guard drawing', h1.mine >= 1 && h1.empty && h1.loot === h1.mineWorth && h1.heat >= 2 && h1.guard && h1.guard.hostile && h1.chip && /\$/.test(h1.val), { a0, h1 });
  await shot('smashed');
  // (the guard taken out of it, so the test isn't a gunfight)
  await ev(id => { const cb = window.__cb, rec = cb.Interiors.built.get(id); for (const p of rec.peds) if (p.staff === 'guard' && !p.removed) p.remove(); cb.Player.health = 100; }, s.id);
  // ----- a bullet through the next one -----
  const a1 = await at(null);
  const b0 = await ev(() => ({ loot: window.__cb.Save.d.loot, heat: window.__cb.Police.heat }));
  await ev(a => { const cb = window.__cb; cb.Arsenal.give('pistol', 30); cb.Arsenal.select('pistol'); const P = cb.Player; cb.Shots.fire(P, cb.WEAPONS.pistol, P.x, cb.IN_F + 1.45, P.z, a.tx, cb.IN_F + 1.0, a.tz, 0); }, a1);
  await step(0.4);
  const h2 = await ev(([id, i]) => { const cb = window.__cb, rec = cb.Interiors.built.get(id), c = rec.cases[i]; return { smashed: c.smashed, loot: cb.Save.d.loot, heat: cb.Police.heat }; }, [s.id, a1.i]);
  ok('a shot through the next: smashed and grabbed, the police hotter', h2.smashed && h2.loot > b0.loot && h2.heat > b0.heat, { a1, b0, h2 });
  // ----- someone else's stray shot only breaks the glass: the stock stays in the case -----
  const so = await ev(id => { const cb = window.__cb, rec = cb.Interiors.built.get(id), c = rec.cases.find(c => !c.smashed && !c.open); if (!c) return null; const l0 = cb.Save.d.loot; cb.Heist.smash(c, { staff: 'guard' }); return { i: c.i, smashed: c.smashed, open: !!c.open, lid: c.lid.visible, items: c.items.visible, dLoot: cb.Save.d.loot - l0 }; }, s.id);
  ok('a stray shot that isn\'t yours (the guard\'s) only breaks the glass: the stock stays in the case', so && !so.smashed && so.open && !so.lid && so.items && so.dLoot === 0, so);
  // ----- remembered: away and back, and it's as you left it, till the cases are filled again -----
  const leftFull = await ev(id => window.__cb.Interiors.built.get(id).cases.filter(c => !c.smashed).length, s.id);
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Player.place(cb.Player.x + 300, cb.Player.z, 0); });
  await step(2.5);
  const gone = await ev(id => !window.__cb.Interiors.built.has(id), s.id);
  await tp(s.x, s.z, s.face);
  await step(2);
  const back = await ev(([id, i, j, k]) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); if (!rec || !rec.cases) return null; const o = k >= 0 ? rec.cases[k] : null; return { a: rec.cases[i].smashed && !rec.cases[i].lid.visible, b: rec.cases[j].smashed, o: !o || (!!o.open && !o.smashed && !o.lid.visible && o.items.visible), others: rec.cases.filter(c => !c.smashed).length }; }, [s.id, h1.i, a1.i, so ? so.i : -1]);
  ok('the store taken down and built again: the two cases still smashed, the broken one still open with its stock, the rest full', gone && back && back.a && back.b && back.o && back.others === leftFull && leftFull <= c0.n - 2, { gone, back, leftFull });
  // ----- and a hand in through the broken glass takes what's in it -----
  if (so) {
    const gr = await ev(([id, i]) => { const cb = window.__cb, rec = cb.Interiors.built.get(id), c = rec.cases[i], l0 = cb.Save.d.loot; const [x, z] = rec.toW((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2); const hit = cb.Heist.hit(x, cb.IN_F + 1.0, z, cb.Player); const r = { hit, smashed: c.smashed, items: c.items.visible, d: cb.Save.d.loot - l0, value: c.value }; cb.Police.reset(); for (const p of rec.peds) if (p.staff === 'guard' && !p.removed) p.remove(); return r; }, [s.id, so.i]);
    ok('a hand in through the broken glass takes the stock', gr.hit && gr.smashed && !gr.items && gr.d === gr.value, gr);
  }
  // ----- the fence: not with the police after you; then a third of what it's worth -----
  const pawn = await ev(() => { const cb = window.__cb, P = cb.Player, L = cb.Shops.list.filter(s => s.name === 'PAWN SHOP' && cb.Shops.open(s)).sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z)); const p = L[0]; return p && { id: p.id, x: p.inn.x, z: p.inn.z, face: p.face, blips: cb.Heist.blips().length }; });
  ok('pawn shops on the map while there\'s something in the bag', pawn && pawn.blips > 0, pawn);
  if (!pawn) { console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length); return; }
  await tp(pawn.x, pawn.z, pawn.face);
  await step(2);
  const spot = await ev(id => { const cb = window.__cb, rec = cb.Interiors.built.get(id), sp = rec && rec.spots.find(p => typeof p.text === 'function' && /Fence|Browse/.test(p.text())); if (!sp) return null; cb.Player.place(sp.x, sp.z, cb.Player.h); return true; }, pawn.id);
  await step(0.5);
  const pr = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await ev(() => { window.__cb.Police.setHeat(1); });
  const loot0 = await ev(() => ({ loot: window.__cb.Save.d.loot, cash: window.__cb.Save.d.cash }));
  await press('KeyE'); await step(0.4);
  const f0 = await ev(() => ({ loot: window.__cb.Save.d.loot, cash: window.__cb.Save.d.cash }));
  await ev(() => { window.__cb.Police.reset(); });
  await press('KeyE'); await step(0.4);
  // (V60: the counter's panel, piece by piece; the first row sells the lot)
  const pan = await ev(() => window.__cb.HUD.shopOpen ? window.__cb.HUD.shopItems.map(i => i.name) : null);
  await press('Digit1'); await step(0.4);
  const f1 = await ev(() => ({ loot: window.__cb.Save.d.loot, cash: window.__cb.Save.d.cash, chip: !document.getElementById('lootChip').hidden }));
  const want = Math.round(loot0.loot * 0.35 / 50) * 50;
  ok('the fence: refused while they\'re after you; then a third of its worth in cash, the bag empty', spot && /Fence the jewellery/.test(pr) && !!pan && f0.loot === loot0.loot && f1.loot === 0 && f1.cash - loot0.cash === want && !f1.chip, { pr, pan, loot0, f0, f1, want });
  // ----- caught with it: gone -----
  await ev(() => { const cb = window.__cb; cb.Save.d.loot = 12000; cb.Heist.lose(); });
  const lost = await ev(() => window.__cb.Save.d.loot);
  ok('caught or knocked out with it: the bag\'s gone', lost === 0, { lost });
  // ----- two days on, the cases are full again -----
  await ev(() => { const cb = window.__cb; cb.Save.d.day = (cb.Save.d.day || 0) + 3; cb.Player.place(cb.Player.x + 300, cb.Player.z, 0); });
  await step(2.5);
  await tp(s.x, s.z, s.face);
  await step(2);
  const refill = await ev(id => { const cb = window.__cb, rec = cb.Interiors.built.get(id); return rec && rec.cases ? rec.cases.filter(c => c.smashed).length : null; }, s.id);
  ok('two days on, the cases are full again', refill === 0, { refill });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
