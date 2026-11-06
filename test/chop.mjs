// ---------- V61: where stolen cars go ----------
// Bayside Auto Salvage at the docks (the chop: what it's worth less $100,000, or a fifth for the cheaper ones, cash;
// not with the police on you; not the cars they don't touch), new papers (a tenth of its price, two days, then clean
// and Larkspur will buy it), and export orders at the open container on the quay (the model on the list, in good
// shape, 90% of its price, 105% in the colour asked; the ship sails, new orders).
export async function chop({ ev, shot, step, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  const panel = () => ev(() => { const cb = window.__cb; return cb.HUD.shopOpen ? { title: document.getElementById('shopTitle').textContent, sub: document.getElementById('shopSub').textContent, rows: cb.HUD.shopItems.map(i => `${i.name} | ${i.btnText || ('$' + Number(i.price).toLocaleString('en-US'))} | ${i.desc}${i.ok === false ? ' (off)' : ''}`) } : null; });
  const pickRow = async (re) => { const i = await ev((re) => { const cb = window.__cb; return cb.HUD.shopOpen ? cb.HUD.shopItems.findIndex(i => new RegExp(re).test(i.name)) : -1; }, re); if (i < 0) return false; await ev(i => window.__cb.HUD.buy(window.__cb.HUD.shopItems[i]), i); await step(0.4); return true; };
  const toast = () => ev(() => { const t = window.__cb.HUD.el.toasts.firstChild; return t ? t.textContent : ''; });
  const money = () => ev(() => ({ cash: window.__cb.Save.d.cash, bank: window.__cb.Save.d.bank || 0 }));
  // a car, you in it, stopped at (x, z) facing h
  const drive = async (type, x, z, h, o = {}) => {
    const id = await ev(([type, x, z, h, o]) => {
      const cb = window.__cb, P = cb.Player;
      if (P.vehicle) cb.Game.exitVehicle(true);
      for (const q of [...cb.Vehicles.list]) if (!q.isPlayer && Math.hypot(q.cx - x, q.cz - z) < 9) q.remove();
      P.place(x - Math.sin(h) * 3, z - Math.cos(h) * 3, h);
      const v = cb.Vehicles.spawn(type, x, z, h, o.color ? { color: o.color } : {});
      if (o.ownId) { const c = cb.Save.d.home.cars.find(k => k.id === o.ownId); if (c) cb.Homes.own(v, c); }
      cb.Game.enterVehicle(v);
      v.health = o.health || 1000;
      // (the police: only when the check wants them)
      if (o.heat) cb.Police.setHeat(o.heat); else cb.Police.reset();
      cb.Chop.latch = false; cb.Chop.boxLatch = false; cb.HUD.closeShop();
      cb.CameraRig.yaw = h + Math.PI; cb.CameraRig.pitch = 0.18;
      return v.id || cb.Vehicles.list.indexOf(v);
    }, [type, x, z, h, o]);
    await step(1.2);
    await ev((o) => { const cb = window.__cb, v = cb.Player.vehicle; if (v) { v.speed = 0; } if (o.heat) cb.Police.setHeat(o.heat); else cb.Police.reset(); }, o);
    await step(0.6);
    return id;
  };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.People.off = true;
    const S = cb.Save.d; S.cash = 20000; S.bank = 100000; S.exp = null;
    cb.Chop.reset();
  });
  const Y = await ev(() => window.__cb.CHOP.yard), B = await ev(() => window.__cb.CHOP.box);
  // ===== A. on the map =====
  await tp(Y.x - 6, Y.z - 6, 0);
  await step(2);
  const mp = await ev(() => { const cb = window.__cb, L = cb.Missions.blips(); const y = L.find(b => b.name === 'Bayside Auto Salvage'), x = L.find(b => b.name === 'Export container'); return { y: y && y.desc, x: x && x.desc, n: cb.Save.d.exp.list.length, sail: cb.Save.d.exp.sail - cb.Chop.now() }; });
  ok('on the map: Bayside Auto Salvage at the docks, and the export container with what the next ship wants and when it sails', /less \$100,000/.test(mp.y || '') && /Ship sails .* at 6 am · wanted: /.test(mp.x || '') && mp.n === 3 && mp.sail >= 12 && mp.sail <= 60, mp);
  // ===== B. the chop =====
  // (the police on you: the door stays down)
  await drive('super', Y.x, Y.z, Math.PI / 2, { heat: 1 });
  const hp = { panel: await panel(), toast: await toast() };
  ok('with the police on you, the door stays down', !hp.panel && /Not with the police/.test(hp.toast), hp);
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Chop.latch = false; });
  await step(0.4);
  const p1 = await panel();
  await shot('yard');
  const m0 = await money();
  ok('stop a stolen Super at the door: chop it ($280,000 less $100,000), new papers ($28,000), or drive off', p1 && p1.title === 'Bayside Auto Salvage' && /^Chop the .* \| \$180,000 \| It's worth \$280,000: they pay that less \$100,000/.test(p1.rows[0]) && /^New papers \| \$28,000/.test(p1.rows[1]) && /^Drive off/.test(p1.rows[2]), p1);
  await pickRow('^Chop');
  await step(1);
  const c1 = await ev(() => { const cb = window.__cb, P = cb.Player; return { st: P.state, veh: !!P.vehicle, cash: cb.Save.d.cash, chopped: cb.Save.d.stats.chopped, d: Math.hypot(P.x - cb.CHOP.yard.x, P.z - cb.CHOP.yard.z) }; });
  ok('chopped: $180,000 in cash, the car gone, you on the sidewalk by the door', c1.st === 'foot' && !c1.veh && c1.cash - m0.cash === 180000 && c1.chopped >= 1 && c1.d < 6, { m0, c1 });
  await shot('chopped');
  // (dented: what it's worth goes down; a cheap one: a fifth)
  const w = await ev(() => { const cb = window.__cb, C = cb.Chop; return { dent: C.chopPay({ type: 'super', health: 500 }), cheap: C.chopPay({ type: 'sports', health: 1000 }), mid: C.chopPay({ type: 'ssedan', health: 1000 }), top: C.chopPay({ type: 'orafo', health: 1000 }) }; });
  ok('what it\'s worth: less with the dents ($224,000 → $124,000); cheaper cars a fifth (a Sports $14,400, a $96,000 sedan $19,200); the Orafo $1,150,000', w.dent === 124000 && w.cheap === 14400 && w.mid === 19200 && w.top === 1150000, w);
  // (a police car: no)
  await drive('police', Y.x, Y.z, Math.PI / 2);
  const pc = await panel();
  ok('a police car: "We don\'t touch those."', pc && /don't touch those/.test(pc.rows[0]), pc);
  await ev(() => { const cb = window.__cb; cb.HUD.closeShop(); cb.Game.exitVehicle(true); for (const q of [...cb.Vehicles.list]) if (q.policeUnit || q.t.name === 'Police') q.remove(); });
  await step(0.5);
  // ===== C. new papers for one off Larkspur's lot, kept in your garage =====
  const rec = await ev(() => { const cb = window.__cb, H = cb.Save.d.home; const c = { id: H.nextId++, type: 'coupe', color: '#0f1a2b', bay: cb.Homes.freeBay(cb.EST.cx, cb.EST.cz), stolen: 'larkspur' }; H.cars.push(c); return c.id; });
  await drive('coupe', Y.x, Y.z, Math.PI / 2, { ownId: rec });
  const p2 = await panel();
  const m1 = await money();
  ok('one of Larkspur\'s, kept in your garage: chop ($85,000), or new papers ($18,500)', p2 && /\| \$85,000 \|/.test(p2.rows[0]) && /^New papers \| \$18,500/.test(p2.rows[1]), p2);
  await pickRow('^New papers');
  await step(1);
  const pa = await ev((id) => { const cb = window.__cb, c = cb.Save.d.home.cars.find(k => k.id === id), now = cb.Chop.now(); return { papers: c && c.papers ? c.papers - now : null, stolen: c && c.stolen, spawned: cb.Homes.cars.has(id), veh: !!cb.Player.vehicle, cash: cb.Save.d.cash, bank: cb.Save.d.bank }; }, rec);
  ok('new papers: paid, the car stays with them, back in your garage in two days', pa.papers === 48 && pa.stolen === 'larkspur' && !pa.spawned && !pa.veh && (m1.cash + m1.bank) - (pa.cash + pa.bank) === 18500, { m1, pa });
  await ev(() => { window.__cb.Save.d.day = (window.__cb.Save.d.day || 0) + 2; });
  await step(2.6);
  const pb = await ev((id) => { const cb = window.__cb, c = cb.Save.d.home.cars.find(k => k.id === id); return { papers: c.papers, stolen: c.stolen, clean: c.clean, trade: cb.Dealer.tradeIn(c), toast: cb.HUD.el.toasts.firstChild && cb.HUD.el.toasts.firstChild.textContent }; }, rec);
  ok('two days on: home with new papers, clean, and Larkspur will buy it now', !pb.papers && !pb.stolen && pb.clean && pb.trade > 0 && /new papers/.test(pb.toast || ''), pb);
  // ===== D. export =====
  await ev(() => { const cb = window.__cb, now = cb.Chop.now(); cb.Save.d.exp = { sail: now + 20, list: [{ type: 'coupe', col: '#c4121b', colName: 'Racing Red' }, { type: 'muscle', col: null, colName: null }], shipped: 0 }; cb.Chop.boxLatch = false; });
  await tp(B.stop.x - 8, B.z + 4, Math.PI / 2);
  await step(2);
  // (not on the list)
  await drive('sedan', B.stop.x, B.z, Math.PI / 2);
  const nl = { toast: await toast(), car: await ev(() => !!window.__cb.Player.vehicle) };
  ok('a car that isn\'t on the list: "This sailing they want: ..."', /isn't on the list/.test(nl.toast) && /Halden Aurel in Racing Red/.test(nl.toast) && nl.car, nl);
  // (on the list, but in a state)
  await ev(() => { window.__cb.Chop.boxLatch = false; });
  await drive('muscle', B.stop.x, B.z, Math.PI / 2, { health: 600 });
  const bd = { toast: await toast(), car: await ev(() => !!window.__cb.Player.vehicle), n: await ev(() => window.__cb.Save.d.exp.list.length) };
  ok('on the list but banged up: "The buyer wants it in good shape"', /good shape/.test(bd.toast) && bd.car && bd.n === 2, bd);
  await ev(() => { window.__cb.Chop.boxLatch = false; });
  const m2 = await money();
  await drive('coupe', B.stop.x, B.z, Math.PI / 2, { color: '#c4121b' });
  await step(0.6);
  const ex = await ev(() => { const cb = window.__cb, E = cb.Save.d.exp; return { bank: cb.Save.d.bank, list: E.list.map(o => o.type), shipped: E.shipped, veh: !!cb.Player.vehicle, st: cb.Player.state, big: document.getElementById('big').textContent }; });
  ok('the Halden Aurel (a coupe) in Racing Red, as asked: loaded, 105% of its price wired to your account, off the list', ex.bank - m2.bank === 194250 && ex.list.join() === 'muscle' && ex.shipped === 1 && !ex.veh && ex.st === 'foot' && /Loaded for export/.test(ex.big), { m2, ex });
  await shot('loaded');
  // (the ship sails: new orders)
  await ev(() => { const cb = window.__cb; cb.Save.d.exp.sail = cb.Chop.now() - 0.1; });
  await step(0.5);
  const ns = await ev(() => { const cb = window.__cb, E = cb.Save.d.exp; return { n: E.list.length, sail: E.sail - cb.Chop.now(), toast: cb.HUD.el.toasts.firstChild && cb.HUD.el.toasts.firstChild.textContent }; });
  ok('the ship sails: three new orders, the next sailing, and word of it', ns.n === 3 && ns.sail >= 12 && /New export orders on the quay/.test(ns.toast || ''), ns);
  // ===== E. a cash van, taken whole =====
  const van = async () => {
    // (no story job running: a job ends any street event; the story done, so nothing new starts)
    await ev(() => { const cb = window.__cb; if (cb.Events.active) cb.Events.end(null); cb.Missions.abortAll(null); cb.Save.d.story = Math.max(cb.Save.d.story || 0, cb.STORY.length); cb.Missions.refreshGivers(); cb.Police.reset(); if (cb.Player.vehicle) cb.Game.exitVehicle(true); });
    await step(0.5);
    const r = await ev(() => {
      const cb = window.__cb, P = cb.Player, E = { kind: 'cashvan', t: 0, on: false };
      cb.Events.DEFS.cashvan.start(E);
      cb.Events.active = E; cb.Events.seen.cashvan = cb.Game.time;
      const v = E.van;
      // (you at its driver's door)
      const [x, z] = v.local(1.6, 0.6);
      P.place(x, z, v.h);
      return { pax: !!v.paxLook, armored: !!v.armored, type: v.type };
    });
    await ev(() => { const cb = window.__cb; cb.Game.enterVehicle(cb.Events.active.van); });
    for (let k = 0; k < 16; k++) { await step(0.25); if (await ev(() => window.__cb.Player.vehicle === (window.__cb.Events.active && window.__cb.Events.active.van) && window.__cb.Player.state === 'car')) break; }
    await step(0.5);
    return r;
  };
  const V1 = await van();
  const tk = await ev(() => { const cb = window.__cb, E = cb.Events.active; return E ? { taken: !!E.taken, heat: cb.Police.heatLevel, guards: (E.guards || []).filter(p => !p.removed).length, pax: !!E.van.paxLook, obj: cb.Events.objective(), inVan: cb.Player.vehicle === E.van } : null; });
  ok('take the cash van whole: the guard beside you bails out with his gun, the police are called, "Lose the police in the van"', tk && tk.taken && tk.inVan && tk.heat >= 2 && !tk.pax && (tk.guards >= 1 || !V1.pax) && /Lose the police/.test(tk.obj || ''), { V1, tk });
  // (lost them; out at its back doors)
  await ev(() => { const cb = window.__cb, E = cb.Events.active; cb.Police.reset(); for (const p of E.guards || []) if (!p.removed) p.remove(); for (const q of [...cb.Peds.list]) if (q.cop) q.remove(); cb.Game.exitVehicle(true); });
  await step(0.6);
  await ev(() => { const cb = window.__cb, v = cb.Events.active.van, [x, z] = v.local(0, -v.t.L / 2 - 1.0); cb.Player.place(x, z, v.h); cb.CameraRig.yaw = v.h + 0.6; cb.CameraRig.pitch = 0.2; });
  await step(0.5);
  const vp = { prompt: await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; }), obj: await ev(() => window.__cb.Events.objective()) };
  const c3 = await ev(() => window.__cb.Save.d.cash);
  await ev(() => window.__cb.Chop.vanInteract());
  await step(1.2);
  const pk = await ev(() => { const cb = window.__cb, E = cb.Events.active; return E && E.cash ? { x: E.cash.x, z: E.cash.z, amt: E.cash.amount || E.cash.amt } : null; });
  if (pk) { await ev((pk) => { window.__cb.Player.place(pk.x, pk.z, 0); }, pk); await step(1.2); }
  const vd = await ev(() => { const cb = window.__cb; return { active: !!cb.Events.active, cash: cb.Save.d.cash }; });
  // (standing at the doors, the bag lands at your feet: it may be in your hands already)
  ok('at its back doors: "Break open the back doors", the cash on the ground, picked up, the job done', /Break open the back doors/.test(vp.prompt) && /Get the back open/.test(vp.obj || '') && !vd.active && vd.cash - c3 >= 2000, { vp, pk, c3, vd });
  // (or drive it to the salvage yard and they cut it open)
  const V2 = await van();
  await ev(() => { const cb = window.__cb, E = cb.Events.active; cb.Police.reset(); for (const p of E.guards || []) if (!p.removed) p.remove(); for (const q of [...cb.Peds.list]) if (q.cop) q.remove(); });
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle, Y = cb.CHOP.yard; for (const q of [...cb.Vehicles.list]) if (q !== v && Math.hypot(q.cx - Y.x, q.cz - Y.z) < 9) q.remove(); v.x = Y.x; v.z = Y.z; v.h = Math.PI / 2; v.vx = v.vz = 0; v.speed = 0; cb.Chop.latch = false; cb.Police.reset(); });
  await step(1.2);
  const p4 = await panel();
  const c4 = await ev(() => window.__cb.Save.d.cash);
  await pickRow('^Cut the back');
  await step(0.8);
  const cv = await ev(() => { const cb = window.__cb; return { active: !!cb.Events.active, cash: cb.Save.d.cash, veh: !!cb.Player.vehicle }; });
  ok('or drive it to Bayside Auto Salvage: "Cut the back open", the cash is yours and they keep the van', p4 && /^Cut the back open/.test(p4.rows[0]) && !cv.active && cv.cash - c4 >= 2000 && !cv.veh, { p4, c4, cv });
  // a look at the container from the road
  await ev(() => { const cb = window.__cb, P = cb.Player, B = cb.CHOP.box; P.place(B.stop.x - 9, B.z - 7, Math.atan2(9, 7)); cb.CameraRig.yaw = P.h + Math.PI; cb.CameraRig.pitch = 0.12; document.getElementById('hud').hidden = true; });
  await step(1);
  await shot('container');
  done();
}
