// ---------- V54: the marina ----------
const setup = (hour, speed = 0) => ({ ev }) => ev(([hour, speed]) => {
  const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = hour; cb.Time.speed = speed;
  cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
}, [hour, speed]);
const camAt = (ev, p, t, fov = 55) => ev(([p, t, fov]) => { const c = window.__cb.camera; c.position.set(p[0], p[1], p[2]); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(t[0], t[1], t[2]); }, [p, t, fov]);
const hud = (ev, on) => ev(on => { document.getElementById('hud').hidden = !on; }, on);

// a first look: the boats' bodies, the pontoons, the office, the Belle
export async function marinadbg({ ev, shot, step, tp }) {
  await setup(15.5)({ ev });
  const I = await ev(() => {
    const cb = window.__cb, M = cb.MARINA;
    const models = {}; for (const k of ['b_fisher', 'b_sail', 'b_cruiser', 'b_yacht']) { const m = cb.CarModels[k]; models[k] = m ? [m.paint.index.count, m.trim.index.count, m.glass.index.count] : null; }
    return { built: cb.MarinaArt.built, slips: M.slips.length, parts: M.parts.length, place: cb.City.places.marina, deck: cb.marinaDeckY(930, 1009), gang: +cb.marinaDeckY(926.3, 1003).toFixed(2), water: cb.inMarinaWater(940, 1030), floor: [cb.Boat.floor(940, 1030), cb.Boat.floor(930, 1009), cb.Boat.floor(869, 1050), cb.Boat.floor(1100, 1300)], models, moored: M.moored.length };
  });
  console.log('INFO', JSON.stringify(I));
  await hud(ev, false);
  await tp(925.7, 995, Math.PI); await step(4);
  await camAt(ev, [905, 9, 1050], [950, 0, 1015], 60); await shot('pontoons');
  await camAt(ev, [900, 2.2, 994], [901, 1.8, 985], 60); await shot('office');
  await camAt(ev, [926.3, 1.8, 994], [927, 0, 1015], 60); await shot('gangway');
  await camAt(ev, [895, 1.2, 1009.3], [905, 0.5, 1020], 62); await shot('slips');
  await camAt(ev, [1040, 4, 1000], [1035, 0, 1040], 60); await shot('longpier');
  await camAt(ev, [1060, 30, 980], [960, 0, 1030], 50); await shot('aerial');
  // each boat close up
  const B = await ev(() => window.__cb.MARINA.moored.filter(b => b.slip !== undefined).slice(0, 3).map(b => [b.type, b.x, b.z]));
  for (const [t, x, z] of B) { await camAt(ev, [x - 6, 3, z + 7], [x, 0.5, z], 55); await shot('boat-' + t); }
  await camAt(ev, [1018, 5, 1015], [1028, 1, 1027], 55); await shot('yacht');
  await camAt(ev, [1046, 4, 1046], [1037.4, 1, 1036], 55); await shot('belle');
  await setup(21.5)({ ev }); await step(3);
  await camAt(ev, [905, 9, 1050], [950, 0, 1015], 60); await shot('pontoons-night');
}

// ---------- the functional test: buying a boat, taking her out, selling, the café, the sunset cruise ----------
export async function marina({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const money = () => ev(() => window.__cb.Money.total());
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e && !e.hidden ? e.textContent : ''; });
  const shopRow = re => ev(re => { const L = window.__cb.HUD.shopItems || []; return L.findIndex(i => new RegExp(re).test(i.name)); }, re);
  await setup(15.5)({ ev });
  await ev(() => { const cb = window.__cb; cb.Save.d.bank = Math.max(cb.Save.d.bank || 0, 3000000); cb.Save.d.marina = { boats: [], nextId: 1, cruises: 0 }; });
  const B0 = await ev(() => {
    const cb = window.__cb, M = cb.MARINA, models = ['b_fisher', 'b_sail', 'b_cruiser', 'b_yacht'].every(k => cb.CarModels[k] && cb.CarModels[k].paint.index.count > 300);
    const cut = cb.City.boxes.filter(b => b.kind === 'wall' && b.z0 === 1000 && b.z1 === 1004 && !b.sea).map(b => [b.x0, b.x1]);
    return { built: cb.MarinaArt.built, place: !!cb.City.places.marina, slips: M.slips.length, models, cut, blip: cb.Marina.blips().length };
  });
  ok('Lighthouse Marina east of the jetty: the office, the gangway, the pontoons with their slips, on the map; the new boats built', B0.built && B0.place && B0.slips === 15 && B0.models && B0.cut.length === 2 && B0.blip === 1, B0);
  // ----- down the gangway onto the pontoons -----
  await tp(925.7, 995.5, 0); await ev(() => { window.__cb.CameraRig.yaw = Math.PI; }); await step(1);
  await step(6, ['KeyW']);
  const W1 = await ev(() => { const P = window.__cb.Player; return { x: +P.x.toFixed(1), z: +P.z.toFixed(1), y: +P.y.toFixed(2), on: window.__cb.onMarina(P.x, P.z) }; });
  ok('down the gangway from the quay onto the pontoons', W1.on && W1.z > 1008 && Math.abs(W1.y - (-0.32)) < 0.08, W1);
  await tp(922, 1018, Math.PI / 2); await ev(() => { window.__cb.CameraRig.yaw = -Math.PI / 2; }); await step(1); await step(3, ['KeyW']);
  const W2 = await ev(() => { const P = window.__cb.Player; return { x: +P.x.toFixed(2), y: +P.y.toFixed(2), on: window.__cb.onMarina(P.x, P.z) }; });
  // (and jumping or vaulting at the edge doesn't put you on the water either)
  await step(0.2, ['KeyW', 'Space']); await step(1.5, ['KeyW']); await press('Space'); await step(1.5, ['KeyW']);
  const W3 = await ev(() => { const P = window.__cb.Player; return { x: +P.x.toFixed(2), y: +P.y.toFixed(2), on: window.__cb.onMarina(P.x, P.z) }; });
  ok('the edges keep you on the pontoon (no walking, jumping or vaulting onto the water)', W2.on && W2.x < 922.85 && W3.on && W3.x < 922.85 && Math.abs(W3.y + 0.32) < 0.1, { W2, W3 });
  // (a car can't drive down the gangway: the post at its head)
  const C1 = await ev(() => {
    const cb = window.__cb, v = cb.Vehicles.spawn('sedan', 926.3, 994, 0, {}); v.asleep = false; v.vz = 8;
    for (let i = 0; i < 90; i++) { v.step(1 / 30); }
    const r = { z: +v.z.toFixed(1) }; v.remove(); return r;
  });
  ok('a car can\'t go down the gangway (the post at its head stops it)', C1.z < 1000, C1);
  // ----- the harbormaster: the boats for sale -----
  await tp(901, 986.75, Math.PI); await step(3);
  const pw = await prompt();
  await press('KeyE'); await step(0.3);
  const S1 = await ev(() => { const cb = window.__cb; return { open: cb.HUD.shopOpen, items: (cb.HUD.shopItems || []).map(i => i.name + ' ' + i.price), staff: cb.Marina.staff.map(s => s.role), master: (() => { const s = cb.Marina.staff.find(q => q.role === 'master'); return s ? [+s.p.x.toFixed(1), +s.p.z.toFixed(1)] : null; })() }; });
  ok('the harbormaster in his hatch: four boats for sale with their prices', /harbormaster/i.test(pw) && S1.open && S1.items.length === 4 && S1.master && Math.abs(S1.master[1] - 985.15) < 0.4, { pw, S1 });
  const m0 = await money();
  await press('Digit1'); await step(1.5);
  const S2 = await ev(() => { const cb = window.__cb, M = cb.Marina, rec = cb.Save.d.marina.boats[0], e = M.boats.find(b => b.rec === rec), B = rec && M.berthOf(rec); return { rec, v: e ? { type: e.v.type || e.v.t.key, x: +e.v.x.toFixed(1), z: +e.v.z.toFixed(1), y: +e.v.y.toFixed(2) } : null, B }; });
  ok('buying the Brackwater 24 ($68,000): she\'s yours, waiting in slip 5 at the foot of the gangway', m0 - (await money()) === 68000 && S2.rec && S2.rec.type === 'b_fisher' && S2.v && Math.hypot(S2.v.x - S2.B.x, S2.v.z - S2.B.z) < 0.5, S2);
  await ev(() => { window.__cb.HUD.closeShop && window.__cb.HUD.closeShop(); });
  // ----- aboard, out and back -----
  await ev(() => { const cb = window.__cb, B = cb.Marina.berthOf(cb.Save.d.marina.boats[0]); cb.Player.place(B.x - 3.9, B.z - 1.5, Math.PI / 2, -0.32); });
  await step(0.5); await press('KeyF'); await step(3);
  const D1 = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { st: cb.Player.state, kind: v && v.t.boatKind, my: v && v.myBoat }; });
  ok('climbing aboard her from the finger (F)', D1.kind === 'fisher' && D1.my === 1, D1);
  await ev(() => { window.__cb.CameraRig.yaw = 0; });
  await step(6, ['KeyS']);
  const D2 = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, B = cb.Marina.berthOf(cb.Save.d.marina.boats[0]); return { d: +Math.hypot(v.x - B.x, v.z - B.z).toFixed(1), sp: +v.speed.toFixed(1), wet: v.inWater, y: +v.y.toFixed(2) }; });
  await hud(ev, false); await shot('out-on-the-bay'); await hud(ev, true);
  ok('backing her out of the slip: she floats and goes (the port is water to a boat)', D2.d > 8 && D2.wet === 1 && Math.abs(D2.y + 0.8) < 0.3, D2);
  // (out in the port, off the pontoons: nowhere to get off; she drives there)
  await ev(() => { const v = window.__cb.Player.vehicle; v.x = 980; v.z = 1100; v.vx = v.vz = 0; });
  await step(4, ['KeyW']);
  const D3a = await ev(() => { const v = window.__cb.Player.vehicle; return { sp: +v.speed.toFixed(1), wet: v.inWater }; });
  await step(2); await press('KeyF'); await step(1);
  const D3 = await ev(() => { const cb = window.__cb; return { inBoat: !!cb.Player.vehicle }; });
  ok('out in the port she makes way, and you can\'t step off onto the water', D3a.sp > 3 && D3a.wet === 1 && D3.inBoat, { D3a, D3 });
  // (back by her slip: off onto the finger, and she settles into her berth)
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, B = cb.Marina.berthOf(cb.Save.d.marina.boats[0]); v.x = B.x + 0.8; v.z = B.z + 2.5; v.h = Math.PI + 0.2; v.vx = v.vz = 0; });
  await step(0.5); await press('KeyF'); await step(6);
  const D4 = await ev(() => { const cb = window.__cb, P = cb.Player, M = cb.Marina, rec = cb.Save.d.marina.boats[0], e = M.boats.find(b => b.rec === rec), B = M.berthOf(rec); return { on: cb.onMarina(P.x, P.z), y: +P.y.toFixed(2), st: P.state, d: e ? +Math.hypot(e.v.x - B.x, e.v.z - B.z).toFixed(2) : null, docked: e && e.docked }; });
  ok('back in: you step off onto the pontoon and she\'s made fast in her slip', D4.on && D4.st === 'foot' && D4.d !== null && D4.d < 0.6, D4);
  // ----- leave her out and go off: the yard brings her home -----
  await ev(() => { const cb = window.__cb, M = cb.Marina, e = M.boats[0]; e.v.x = 760; e.v.z = 1060; e.docked = false; });
  await step(1);
  await tp(300, 300, 0); await step(3);
  await tp(925.7, 995, Math.PI); await step(3);
  const D5 = await ev(() => { const cb = window.__cb, M = cb.Marina, rec = cb.Save.d.marina.boats[0], e = M.boats.find(b => b.rec === rec), B = M.berthOf(rec); return { d: e ? +Math.hypot(e.v.x - B.x, e.v.z - B.z).toFixed(2) : null, at: rec.at }; });
  ok('left out in the bay and gone off: back in her slip when you come back', D5.d !== null && D5.d < 0.5 && !D5.at, D5);
  // ----- the yacht: alongside the long pier; only one -----
  await tp(1031.6, 1026.8, Math.PI / 2); await step(1);
  const py = await prompt();
  await press('KeyE'); await step(0.3);
  const m1 = await money();
  await press('Digit1'); await step(1.5);
  const Y1 = await ev(() => { const cb = window.__cb, S = cb.Save.d.marina, rec = S.boats.find(b => b.type === 'b_yacht'), e = rec && cb.Marina.boats.find(b => b.rec === rec); return { berth: rec && rec.berth, v: e ? [+e.v.x.toFixed(1), +e.v.z.toFixed(1), +e.v.h.toFixed(2)] : null }; });
  await ev(() => { window.__cb.HUD.closeShop && window.__cb.HUD.closeShop(); });
  await press('KeyE'); await step(0.3);
  const Y2 = await ev(() => { const cb = window.__cb; return (cb.HUD.shopItems || []).map(i => i.price + ' ' + i.desc.slice(-40)); });
  await ev(() => { window.__cb.HUD.closeShop && window.__cb.HUD.closeShop(); });
  ok('the Solenne 58 from her FOR SALE board ($1,650,000): she lies alongside the long pier, bow to the sea; a second one isn\'t on offer', /Solenne/.test(py) && m1 - (await money()) === 1650000 && Y1.berth === 'yacht' && Y1.v && Math.abs(Y1.v[2]) < 0.1 && Y2.length === 1 && /yacht already/.test(Y2[0]), { py, Y1, Y2 });
  await hud(ev, false); await camAt(ev, [1018, 6, 1062], [1028, 1, 1046.5], 55); await shot('your-yacht'); await hud(ev, true);
  // ----- selling the fishing boat back -----
  await tp(901, 986.75, Math.PI); await step(1);
  await press('KeyE'); await step(0.3);
  const si = await shopRow('^Sell the Brackwater'), m2 = await money();
  if (si >= 0) await press('Digit' + (si + 1));
  await step(1);
  const SL = await ev(() => { const cb = window.__cb; return { n: cb.Save.d.marina.boats.length, types: cb.Save.d.marina.boats.map(b => b.type), live: cb.Marina.boats.length }; });
  ok('selling the Brackwater back to the harbormaster: 70% ($47,600) into the account, her slip free', si >= 0 && (await money()) - m2 === 47600 && SL.n === 1 && SL.types[0] === 'b_yacht', { si, SL });
  await ev(() => { window.__cb.HUD.closeShop && window.__cb.HUD.closeShop(); });
  // ----- the café's hatch -----
  await tp(915, 986.75, Math.PI); await step(2);
  const pf = await prompt();
  await press('KeyE'); await step(0.3);
  const F1 = await ev(() => { const cb = window.__cb; return { open: cb.HUD.shopOpen, items: (cb.HUD.shopItems || []).length, barista: cb.Marina.staff.some(s => s.role === 'barista') }; });
  const m3 = await money();
  await press('Digit1'); await step(1);
  const F2 = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name }; });
  ok('the Dockside Café\'s hatch: a coffee for $4, drunk on the quay', /Dockside/.test(pf) && F1.open && F1.items === 4 && m3 - (await money()) === 4 && F2.act === 'Meal', { pf, F1, F2 });
  await press('KeyE'); await step(3);
  // ----- the sunset cruise -----
  await tp(1033.4, 1036, Math.PI / 2); await step(1);
  const pc0 = await prompt();
  await setup(17.6)({ ev }); await step(2);
  const pc = await prompt(), mc0 = await money();
  await press('KeyE'); await step(40);
  const K1 = await ev(() => { const cb = window.__cb, g = cb.MarinaArt.cruise, P = cb.Player, R = cb.Marina.ride; return { ride: !!R, d: +Math.hypot(g.position.x - 1037.4, g.position.z - 1036).toFixed(0), onBoard: +Math.hypot(P.x - g.position.x, P.z - g.position.z).toFixed(1), y: +P.y.toFixed(2), pax: R ? R.pax.length : 0 }; });
  await hud(ev, false); await shot('on-the-cruise'); await hud(ev, true);
  ok('the sunset cruise: out of hours it says when; from five, $25 and you\'re aboard the Bay Belle with the other passengers, out round the bay', /five/.test(pc0) && /sunset cruise/.test(pc) && mc0 - (await money()) === 25 && K1.ride && K1.d > 100 && K1.onBoard < 12 && K1.pax >= 2, { pc0, pc, K1 });
  await press('KeyE'); await step(2);
  const K2 = await ev(() => { const cb = window.__cb, g = cb.MarinaArt.cruise, P = cb.Player; return { st: P.state, on: cb.onMarina(P.x, P.z), belle: +Math.hypot(g.position.x - 1037.4, g.position.z - 1036).toFixed(1), n: cb.Save.d.marina.cruises }; });
  ok('E to skip: back alongside, you on the long pier', K2.st === 'foot' && K2.on && K2.belle < 1 && K2.n === 1, K2);
  // (her way round keeps clear of the amusement pier, the jetty, the old boat by it, the pontoons and your yacht)
  const RT = await ev(() => {
    const cb = window.__cb, R = cb.Marina.route(), Y = cb.MARINA.berths.yacht;
    const rects = [['pier', 804, 859, 990, 1084], ['jetty', 861, 877, 990, 1094], ['finale', 878, 882, 1058, 1070], ['yacht', Y.x - 2.45, Y.x + 2.45, Y.z - 8.75, Y.z + 8.75]].concat(cb.MARINA.parts.map((p, i) => ['part' + i, p.x0, p.x1, p.z0, p.z1]));
    let worst = { d: 1e9 };
    for (let i = 0; i <= 600; i++) {
      const u = i / 600; if (u < 0.04 || u > 0.96) continue;
      const p = R.curve.getPointAt(u), t = R.curve.getTangentAt(u);
      for (const s of [-9.8, -5, 0, 5, 9.8]) {
        const x = p.x + t.x * s, z = p.z + t.z * s;
        for (const [n, x0, x1, z0, z1] of rects) { const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1), d = Math.hypot(dx, dz) - 2.75; if (d < worst.d) worst = { d: +d.toFixed(1), n, u: +u.toFixed(3) }; }
      }
    }
    return { worst, len: Math.round(R.len) };
  });
  ok('the Belle\'s way round keeps clear of the amusement pier, the jetty, the pontoons and the boats alongside (3 m or more)', RT.worst.d >= 3, RT);
  // ----- the cruiser on the mooring goes out round the bay and comes back -----
  await tp(990, 1009.3, Math.PI); await step(1);
  await ev(() => { window.__cb.Marina.vis = { ph: 'moored', t: 0, s: 0 }; });
  await step(12);
  const vinfo = () => ev(() => { const cb = window.__cb, M = cb.Marina, g = cb.MarinaArt.visitor, b = cb.MARINA.moored.find(m => m.visitor); return { ph: M.vis.ph, d: +Math.hypot(g.position.x - b.x, g.position.z - b.z).toFixed(1), vis: g.visible, skip: !!(M.skipper && !M.skipper.removed), dead: b.circles.every(c => c.dead), alive: b.circles.every(c => !c.dead) }; });
  const V1 = await vinfo();
  await hud(ev, false); await shot('cruiser-going-out'); await hud(ev, true);
  await ev(() => { const cb = window.__cb, M = cb.Marina; M.vis.ph = 'gone'; M.vis.t = 0; cb.MarinaArt.visitor.visible = false; });
  await step(1);
  await ev(() => { const M = window.__cb.Marina; M.vis.s = M._vr.in.len - 6; });
  await step(11);
  const V2 = await vinfo();
  ok('the cruiser on the mooring: her skipper takes her out round the bay (her hull out of the way) and brings her back onto the mooring', V1.ph === 'out' && V1.d > 8 && V1.skip && V1.dead && V2.ph === 'moored' && V2.d < 0.5 && V2.vis && V2.alive && !V2.skip, { V1, V2 });
  // ----- the people -----
  await tp(915, 994, 0); await step(8);
  const P1 = await ev(() => { const M = window.__cb.Marina; return { staff: M.staff.map(s => s.role), cafe: M.people.filter(c => c.kind === 'cafe').length, fish: M.people.filter(c => c.kind === 'fish').length, walk: M.people.filter(c => c.kind === 'walk').length }; });
  ok('people: the harbormaster, the barista, the Belle\'s deckhand, people at the café\'s tables, about the pontoons', P1.staff.includes('master') && P1.staff.includes('deck') && P1.staff.includes('barista') && P1.cafe >= 1, P1);
  const errs = await ev(() => (window.__errs || []).length);
  console.log(`MARINA ${checks.filter(c => c[1]).length}/${checks.length} passed`, errs ? `errors ${errs}` : '');
}

// ---------- the look: the marina by day and by night, close up ----------
export async function marinalook({ ev, shot, step, tp }) {
  await setup(16.5)({ ev });
  await ev(() => { const cb = window.__cb; cb.Save.d.bank = Math.max(cb.Save.d.bank || 0, 3000000); cb.Save.d.marina = { boats: [{ id: 1, type: 'b_cruiser', color: '#f3f3ef', berth: 0, at: null }, { id: 2, type: 'b_yacht', color: '#f3f3ef', berth: 'yacht', at: null }], nextId: 3, cruises: 0 }; });
  await tp(912, 992, Math.PI); await step(10);
  await hud(ev, false);
  await camAt(ev, [906, 2.0, 993], [904, 1.5, 985], 55); await shot('a-hatch');
  await camAt(ev, [916.2, 1.8, 996.5], [914, 1.2, 986], 55); await shot('b-cafe');
  await camAt(ev, [930, 3.5, 990], [930, 0, 1020], 60); await shot('c-down');
  await camAt(ev, [940, 1.7, 1009.5], [960, 0.3, 1016], 60); await shot('d-walkway');
  await camAt(ev, [1046, 5, 1070], [1030, 0, 1040], 55); await shot('e-longpier');
  await camAt(ev, [990, 14, 1090], [960, 0, 1030], 50); await shot('f-from-sea');
  await setup(20.6)({ ev }); await step(6);
  await camAt(ev, [990, 14, 1090], [960, 0, 1030], 50); await shot('g-dusk');
  await setup(22.5)({ ev }); await step(6);
  await camAt(ev, [906, 2.0, 993], [904, 1.5, 985], 55); await shot('h-hatch-night');
  await camAt(ev, [940, 1.7, 1009.5], [960, 0.3, 1016], 60); await shot('i-walkway-night');
}

// (just the café's hatch)
export async function marinacafe({ ev, shot, step, press, tp }) {
  await setup(15.5)({ ev });
  await tp(915, 986.75, Math.PI); await step(2);
  const r0 = await ev(() => { const cb = window.__cb, e = document.getElementById('prompt'); return { prompt: e && !e.hidden ? e.textContent : '', money: cb.Money.total(), st: cb.Player.state }; });
  await press('KeyE'); await step(0.3);
  const r1 = await ev(() => { const cb = window.__cb; return { open: cb.HUD.shopOpen, items: (cb.HUD.shopItems || []).map(i => i.name + ' ' + i.price) }; });
  await press('Digit1'); await step(0.2);
  const r2 = await ev(() => { const cb = window.__cb; return { money: cb.Money.total(), act: cb.Acts.cur && cb.Acts.cur.def.name, open: cb.HUD.shopOpen, toast: (document.getElementById('toast') || {}).textContent, st: cb.Player.state }; });
  await step(1);
  const r3 = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name, st: cb.Player.state, open: cb.HUD.shopOpen }; });
  console.log('CAFE', JSON.stringify({ r0, r1, r2, r3 }));
  await shot('cafe');
}
