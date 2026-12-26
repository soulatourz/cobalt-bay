// ---------- V41: jewellery on people (chains, pendants, watches, earrings), and the jewellers selling it ----------
export async function jeweller({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const cam = async (name, c, l) => {
    await ev(([c, l]) => { const cb = window.__cb; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [c, l]);
    await shot(name);
  };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.bank = 50000; });
  // ----- who wears what -----
  const pop = await ev(() => {
    const cb = window.__cb; let n = 0, w = 0, c = 0, fem = 0, eF = 0, eM = 0, men = 0, rg = 0, rich = 0, pg = 0, poor = 0, pend = 0;
    for (let i = 0; i < 3000; i++) {
      const wl = i % 3, L = cb.fillLook({ wealth: wl }); n++;
      if (L.watch) w++; if (L.chain) { c++; if (L.pendant) pend++; }
      if (L.fem) { fem++; if (L.ears) eF++; } else { men++; if (L.ears) eM++; }
      if (wl === 2) { rich++; if (L.watch && L.watchMetal === 0) rg++; }
      if (wl === 0) { poor++; if (L.watch && L.watchMetal === 0) pg++; }
    }
    let cops = 0, copW = 0;
    for (let i = 0; i < 300; i++) { const L = cb.fillLook({ cop: true, long: true }); if (L.chain || L.ears) cops++; if (L.watch) copW++; }
    const r = x => +x.toFixed(3);
    return { watch: r(w / n), chain: r(c / n), pendants: r(pend / Math.max(1, c)), earsWomen: r(eF / fem), earsMen: r(eM / men), goldRich: r(rg / rich), goldPoor: r(pg / poor), copChains: cops, copWatches: copW };
  });
  ok('a watch on about four in ten, a chain on about one in six, earrings on most women and a few men; gold watches where the money is; police: a watch at most', pop.watch > 0.3 && pop.watch < 0.55 && pop.chain > 0.1 && pop.chain < 0.25 && pop.earsWomen > 0.45 && pop.earsMen < 0.15 && pop.goldRich > pop.goldPoor * 2 && pop.copChains === 0 && pop.copWatches > 0, pop);
  // ----- up close: five people with their jewellery on, across the range of skin -----
  const P0 = await ev(() => { const P = window.__cb.Player; return { x: P.x, z: P.z }; });
  const cast = await ev(([x0, z0]) => {
    const cb = window.__cb, out = [];
    const people = [
      { skin: '#5f3f2c', fem: false, sleeve: -0.12, neck: 0.25, shirt: '#f2efe6', chain: 3, chainMetal: 0, pendant: 2, pendantMetal: 0, watch: 5, watchMetal: 0, strap: 0, ears: 2, earMetal: 1, age: 0.15 },
      { skin: '#f1c9a5', fem: true, sleeve: 0.22, neck: 2.3, shirt: '#4a7ab8', chain: 1, chainMetal: 1, pendant: 1, pendantMetal: 1, watch: 4, watchMetal: 2, strap: 2, ears: 1, earMetal: 0, hairStyle: 'ponytail', skirt: null, age: 0.1 },
      { skin: '#c68c62', fem: false, sleeve: 0.22, neck: 0.06, shirt: '#16171a', chain: 2, chainMetal: 3, pendant: 0, watch: 2, watchMetal: 4, strap: 0, ears: 0, age: 0.3 },
      { skin: '#8a5a3b', fem: false, sleeve: 1.02, long: true, neck: 0.06, shirt: '#8a8d92', chain: 1, chainMetal: 0, pendant: 3, pendantMetal: 3, watch: 3, watchMetal: 4, strap: 0, ears: 1, earMetal: 3, age: 0.4 },
      { skin: '#a8714a', fem: true, dress: true, skirt: 'knee', shirt: '#1d2433', topKind: 3, sleeve: -0.12, neck: 2.35, hemY: 0.9, pantLen: -1, skirtKind: 3, chain: 4, chainMetal: 1, pendant: 0, watch: 6, watchMetal: 6, strap: 1, ears: 2, earMetal: 6, hairStyle: 'bob', age: 0.2 },
    ];
    // (a clear row near where the player stands, on open ground, and no traffic through it)
    let bx = x0 + 4, bz = z0 + 3;
    find: for (let r = 2; r < 40; r += 2) for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, cx = x0 + Math.cos(a) * r, cz = z0 + Math.sin(a) * r;
      let okRow = true;
      for (let i = -1; i <= people.length; i++) if (!cb.pointFree(cx + i * 2.2, cz, 0.6) || !cb.pointFree(cx + i * 2.2, cz - 1.6, 0.4) || !cb.pointFree(cx + i * 2.2, cz + 1.6, 0.4)) { okRow = false; break; }
      if (okRow) { bx = cx; bz = cz; break find; }
    }
    for (const v of [...cb.Vehicles.list]) if (!v.isPlayer && Math.hypot(v.x - bx, v.z - bz) < 60) v.remove();
    cb.Traffic.target = () => 0;
    people.forEach((L, i) => {
      const x = bx + i * 2.2, z = bz;
      const p = cb.Peds.spawnAt(x, z, { h: Math.PI, look: Object.assign({ jacket: false, long: false, hat: false, glasses: false, phone: false, carry: null, backpack: false, shorts: false, hoodie: false, tat: null }, L), state: 'idle', noMind: true, tag: 'jeweltest' });
      p.timer = 1e9; p.anim.stance = null; p.anim.gest = 0;
      out.push({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), slot: p.slot, pack: cb.Jewels.pack(p.look), fem: !!p.look.fem, id: p.id });
    });
    return out;
  }, [P0.x, P0.z]);
  await step(1.2);
  const row = await ev(s => { const cb = window.__cb, D = cb.Humans.data, W = cb.PD_W * 4, o = (cb.PD_LOOK + 20) * 4; return s.map(k => Array.from(D.slice(k * W + o, k * W + o + 4))); }, cast.map(c => c.slot));
  ok('each person\'s jewellery in their row of the people texture', row.every((r, i) => r[0] === cast[i].pack[0] && r[1] === cast[i].pack[1] && r[2] === cast[i].pack[2]), { row, pack: cast.map(c => c.pack) });
  // (where things are on each: a bind-pose point carried by its segment; facing -z, a person's left is world -x)
  const spots = await ev(ids => {
    const cb = window.__cb, out = [];
    for (const id of ids) {
      const p = cb.Peds.list.find(q => q.id === id); if (!p) { out.push(null); continue; }
      const g = p.look.fem ? 'f' : 'm', B = cb.PeopleData.bodies[g].bindInv, R = p.rig;
      const at = (seg, x, y, z) => { const m = new cb.THREE.Matrix4().multiplyMatrices(R.w[seg], B[seg]); const v = new cb.THREE.Vector3(x, y, z).applyMatrix4(m); return [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]; };
      const wr = new cb.THREE.Vector3(); R.jp(cb.J_WRL, wr);
      out.push({ chest: at(1, 0, 1.4, 0.12), ear: at(2, g === 'f' ? 0.0755 : 0.0745, g === 'f' ? 1.637 : 1.622, g === 'f' ? 0.059 : 0.051), wrist: [+wr.x.toFixed(3), +wr.y.toFixed(3), +wr.z.toFixed(3)] });
    }
    return out;
  }, cast.map(c => c.id));
  const mid = cast[2];
  await cam('line-up', [mid.x, 1.5, mid.z - 4.8], [mid.x, 1.15, mid.z]);
  for (const [i, c] of cast.entries()) {
    const S = spots[i]; if (!S) continue;
    await cam(`p${i}-chain`, [S.chest[0], S.chest[1] + 0.05, S.chest[2] - 0.55], S.chest);
    await cam(`p${i}-watch`, [S.wrist[0] - 0.42, S.wrist[1] + 0.12, S.wrist[2] - 0.2], S.wrist);
    // (the camera's near plane is 30 cm out: keep half a metre off)
    await cam(`p${i}-ear`, [S.ear[0] - 0.5, S.ear[1] + 0.03, S.ear[2] - 0.12], S.ear);
  }
  const errs = await ev(() => { const cb = window.__cb, r = cb.renderer; const progs = r.info.programs || []; return { programs: progs.length, bad: progs.filter(p => p.diagnostics && !p.diagnostics.runnable).map(p => p.name) }; });
  ok('the people shaders compile with the jewellery in them', errs.bad.length === 0, errs);
  await ev(() => { const cb = window.__cb; cb.Peds.list.filter(p => p.tag === 'jeweltest').forEach(p => p.remove()); });
  // ----- the jewellers: in town, and the case where they show you -----
  const s = await ev(() => {
    const cb = window.__cb, L = cb.Shops.list.filter(s => s.kind === 'jewelry' && s.D > 5.5 && (s.ru1 - s.ru0) > 4.4);
    const sh = L[0];
    return sh && { id: sh.id, name: sh.name, x: sh.inn.x, z: sh.inn.z, face: sh.face, n: L.length };
  });
  ok('jewellers in town', s && s.n > 0, s);
  if (!s) { console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length); return; }
  await tp(s.x, s.z, s.face);
  await step(1.6);
  const sp = await ev(id => { const cb = window.__cb, rec = cb.Interiors.built.get(id), p = rec && rec.spots.find(p => /jewellery/.test(typeof p.text === 'string' ? p.text : '')); if (!p) return null; cb.Player.place(p.x, p.z, cb.Player.h); return { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }; }, s.id);
  await step(0.6);
  const p0 = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  ok('at the back case: shop for jewellery', /Shop for jewellery/.test(p0), { sp, p0 });
  await press('KeyE'); await step(0.8);
  const o0 = await ev(() => { const O = window.__cb.Outfitter, S = O.session; return S ? { name: S.name, rows: O.rows().map(r => r.name), title: document.getElementById('clCar').textContent } : null; });
  ok('E opens the jeweller\'s: chains, pendants, watches, earrings, leave', o0 && o0.rows.join('|') === 'Chains|Pendants|Watches|Earrings|Leave' && o0.title === 'Jewellery', o0);
  // ----- chains: each one on you as you move down them -----
  await press('Enter'); await step(0.5);
  const tried = [];
  for (let k = 0; k < 3; k++) { await press('ArrowDown'); await step(0.35); tried.push(await ev(() => { const L = window.__cb.Player.look; return { chain: L.chain, metal: L.chainMetal }; })); }
  ok('moving down the chains tries each one on you', tried.map(t => t.chain).join(',') === '2,3,4', tried);
  await step(1.0);
  await shot('chains');
  // the Cuban link: silver costs less than gold; buy it in gold
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'cuban'); });
  await press('Enter'); await step(0.4);
  const pr = await ev(() => { const cb = window.__cb, O = cb.Outfitter, S = O.session; const hex = n => cb.METALS.find(m => m[0] === n)[1]; return { gold: O.price('cuban', S, hex('Yellow gold')), silver: O.price('cuban', S, hex('Silver')), rows: O.rows().map(r => r.name) }; });
  ok('a Cuban link in silver costs less than in gold', pr.silver < pr.gold && pr.gold === 9800, pr);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.name === 'Yellow gold'); O.hoverTry(); });
  await step(0.3);
  const b0 = await ev(() => window.__cb.Money.total());
  await press('Enter'); await step(0.5);
  const b1 = await ev(() => { const cb = window.__cb, H = cb.Save.d.home, L = cb.Player.look; return { paid: 0, bank: cb.Money.total(), style: { chain: H.style && H.style.chain, metal: H.style && H.style.chainMetal }, on: L.chain, owned: !!(H.jewels && H.jewels['cuban:0']), info: document.getElementById('clInfo').textContent }; });
  b1.paid = b0 - b1.bank;
  ok('the gold Cuban bought: paid, on you, yours to keep', b1.paid === 9800 && b1.style.chain === 3 && b1.style.metal === 0 && b1.on === 3 && b1.owned, b1);
  await step(0.8);
  await shot('cuban');
  // ----- a medallion on it -----
  await press('Escape'); await step(0.2);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.slot === 'pendant'); });
  await press('Enter'); await step(0.3);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'medallion'); });
  await press('Enter'); await step(0.3);
  await press('Enter'); await step(0.6);
  const m1 = await ev(() => { const L = window.__cb.Player.look; return { chain: L.chain, pendant: L.pendant, pm: L.pendantMetal }; });
  ok('a medallion goes on the chain you have', m1.chain === 3 && m1.pendant === 2, m1);
  await step(0.6);
  await shot('medallion');
  // ----- a watch: you hold your wrist up to see it -----
  await press('Escape'); await step(0.2);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.slot === 'watch'); });
  await press('Enter'); await step(1.4);
  const w0 = await ev(() => { const cb = window.__cb, a = cb.Player.anim, wr = new cb.THREE.Vector3(); cb.Player.rig.jp(cb.J_WRL, wr); const c = cb.camera.position; return { pose: a.over === cb.POSES.checkWatch, w: +(a.overW || 0).toFixed(2), wristY: +(wr.y - cb.Player.y).toFixed(2), camToWrist: +c.distanceTo(wr).toFixed(2), on: cb.Player.look.watch }; });
  ok('at the watches your wrist comes up, the camera in close on it', w0.pose && w0.w > 0.6 && w0.wristY > 1.0 && w0.camToWrist < 1.2 && w0.on === 1, w0);
  await shot('watch-try');
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'diver'); });
  await press('Enter'); await step(0.3);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.name === 'Steel'); O.hoverTry(); });
  await step(0.3);
  const b2 = await ev(() => window.__cb.Money.total());
  await press('Enter'); await step(0.8);
  const w1 = await ev(() => { const cb = window.__cb, L = cb.Player.look, H = cb.Save.d.home; return { bank: cb.Money.total(), watch: L.watch, metal: L.watchMetal, style: H.style.watch }; });
  ok('a steel diver bought for 7,800', b2 - w1.bank === 7800 && w1.watch === 2 && w1.metal === 4 && w1.style === 2, { paid: b2 - w1.bank, w1 });
  await shot('watch');
  // too dear: a tourbillon, with a hundred thousand to spend
  const cash0 = await ev(() => { const d = window.__cb.Save.d, c = d.cash; d.cash = 0; d.bank = 100000; return c; });
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'tourbillon'); });
  await press('Enter'); await step(0.3); await press('Enter'); await step(0.4);
  const poor = await ev(() => ({ info: document.getElementById('clInfo').textContent, watch: window.__cb.Save.d.home.style.watch }));
  ok('a tourbillon is more than the account holds: nothing bought', /Not enough/.test(poor.info) && poor.watch === 2, poor);
  await ev(c => { window.__cb.Save.d.cash = c; }, cash0);
  // ----- earrings, from the side -----
  await press('Escape'); await step(0.2); await press('Escape'); await step(0.2);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.slot === 'ears'); });
  await press('Enter'); await step(0.3);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'diamondStuds'); });
  await press('Enter'); await step(0.3); await press('Enter'); await step(1.4);
  const e1 = await ev(() => { const cb = window.__cb; return { ears: cb.Player.look.ears, pose: cb.Player.anim.over === cb.POSES.checkWatch }; });
  ok('diamond studs in, the wrist back down', e1.ears === 2 && !e1.pose, e1);
  await shot('ears');
  // ----- out of the shop: it all stays on, through a change of clothes -----
  await press('Escape'); await step(0.2); await press('Escape'); await step(0.6);
  const out = await ev(() => { const cb = window.__cb, L0 = cb.Player.look; const a = { chain: L0.chain, watch: L0.watch, ears: L0.ears }; cb.Homes.wear(1, true); const L1 = cb.Player.look; const b = { chain: L1.chain, watch: L1.watch, ears: L1.ears, suit: !!L1.jacket }; cb.Homes.wear(0, true); return { a, b, open: !!cb.Outfitter.session, d: cb.Jewels.describe(cb.Player.look) }; });
  ok('out of the shop with all of it on, and still on after changing into the suit', !out.open && out.a.chain === 3 && out.a.watch === 2 && out.a.ears === 2 && out.b.suit && out.b.chain === 3 && out.b.watch === 2 && out.b.ears === 2, out);
  // ----- what's yours goes back on for nothing -----
  await press('KeyE'); await step(0.6);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.slot === 'chain'); });
  await press('Enter'); await step(0.3);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'noChain'); });
  await press('Enter'); await step(0.4);
  const off = await ev(() => window.__cb.Player.look.chain);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'cuban'); });
  await press('Enter'); await step(0.3);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.name === 'Yellow gold'); O.hoverTry(); });
  await step(0.3);
  const b3 = await ev(() => window.__cb.Money.total());
  await press('Enter'); await step(0.4);
  const again = await ev(() => { const cb = window.__cb; return { bank: cb.Money.total(), chain: cb.Player.look.chain }; });
  ok('taken off, then put back on for nothing: it\'s yours', off === 0 && again.chain === 3 && again.bank === b3, { off, b3, again });
  await press('Escape'); await step(0.2); await press('Escape'); await step(0.4);
  // ----- a mugger takes the cash, the chain and the watch (and leaves the earrings) -----
  const mg = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const p = cb.Peds.spawnAt(P.x + 1.5, P.z, { tag: 'mugger', look: cb.fillLook({ wealth: 0 }) });
    cb.Save.d.cash = 500;
    cb.Money.mug = { p, ph: 'demand', t: 0, said: false, bling: cb.Money.bling() >= 1000 };
    const prompt = cb.Money.promptMug(k => k), worth = cb.Money.bling();
    cb.Money.interactMug();
    const H = cb.Save.d.home, L = cb.Player.look;
    const out = { prompt, worth, cash: cb.Save.d.cash, chain: L.chain, watch: L.watch, ears: L.ears, ownCuban: !!(H.jewels && H.jewels['cuban:0']), ownDiver: !!(H.jewels && H.jewels['diver:4']), ownStuds: !!(H.jewels && H.jewels['diamondStuds:1']), lost: cb.Save.d.stats.jewelsLost };
    if (cb.Money.mug && cb.Money.mug.p && !cb.Money.mug.p.removed) cb.Money.mug.p.remove();
    cb.Money.mug = null;
    return out;
  });
  ok('a mugger takes the cash, the chain and the watch (not the earrings), gone for good', /jewellery/.test(mg.prompt) && mg.cash === 0 && mg.chain === 0 && mg.watch === 0 && mg.ears === 2 && !mg.ownCuban && !mg.ownDiver && mg.ownStuds && mg.lost === mg.worth, mg);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
