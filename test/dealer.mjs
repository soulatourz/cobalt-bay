// ---------- V38: Larkspur Motor Gallery: the cars on show, looking one over, colours, buying into the garage, selling ----------
export async function dealer({ page, ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const cam = async (name, c, l) => {
    await ev(([c, l]) => { const cb = window.__cb; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [c, l]);
    await shot(name);
  };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 14; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; const d = cb.Save.d; d.bank = 2000000; window.__homeCars = JSON.parse(JSON.stringify(d.home.cars)); window.__nextId = d.home.nextId; });
  // ----- from the street -----
  await ev(() => { const P = window.__cb.Player; if (P.vehicle) window.__cb.Game.exitVehicle(true); P.place(1415.5, 311.6, Math.PI); });
  await step(2);
  const L = await ev(() => { const D = window.__cb.Dealer; return { n: D.cars.length, inside: D.cars.filter(c => c.s.in).map(c => c.v.type + ':' + c.v.y.toFixed(2)), outside: D.cars.filter(c => !c.s.in).map(c => c.v.type), staff: D.staffL.length }; });
  ok('thirteen cars on show (five inside on podiums, eight on the lot) and people on the floor', L.n === 13 && L.inside.length === 5 && L.inside.every(s => +s.split(':')[1] > 0.2) && L.staff >= 2, L);
  await cam('street', [1408, 4.2, 330], [1416, 2.6, 296]);
  await cam('corner', [1446, 3.4, 322], [1418, 2.2, 297]);
  await cam('lot', [1404, 2.0, 314.5], [1420, 0.8, 303]);
  await cam('inside', [1414.5, 2.1, 298.0], [1415.5, 0.8, 285]);
  // ----- walk up to the Ombra inside -----
  await ev(() => { const P = window.__cb.Player; P.place(1425.8 - Math.sin(-0.42) * -3.6 * 0, 297.6, Math.PI); });
  await ev(() => { const P = window.__cb.Player; P.place(1425.0, 297.4, Math.PI); });
  await step(0.6);
  const p0 = await prompt();
  ok('by a car on show: look at it, with its price', /Look at the Ombra Taglio \(\$460,000\)/.test(p0), { p0 });
  await press('KeyE'); await step(0.8);
  const s0 = await ev(() => { const D = window.__cb.Dealer, S = D.session; return S ? { type: S.type, view: S.view, panel: !document.getElementById('carShop').hidden, rows: D.rows().map(r => r.name) } : null; });
  ok('E opens the panel on it: buy, test drive, colour, sell, leave', s0 && s0.type === 'ombra' && s0.panel && s0.rows.length === 5, s0);
  await step(1.2);
  await shot('panel');
  // ----- a colour, tried on as you move to it -----
  await press('ArrowDown'); await press('ArrowDown'); await press('Enter'); await step(0.3);
  const target = await ev(() => window.__cb.MOD_COLORS.findIndex(c => c[0] === 'Electric Purple'));
  const cur = await ev(() => window.__cb.Dealer.session.sel);
  for (let k = 0; k < Math.abs(target - cur); k++) await press(target > cur ? 'ArrowRight' : 'ArrowLeft');
  await step(0.3);
  const tried = await ev(() => { const D = window.__cb.Dealer, v = D.session.c.v; return { color: v.color, sel: D.session.sel }; });
  await shot('colour');
  await press('Enter'); await step(0.2);
  const picked = await ev(() => ({ col: window.__cb.Dealer.session.col, view: window.__cb.Dealer.session.view }));
  ok('colours go on the car as you choose them; Enter picks one', tried.color === '#8a3cf0' && picked.col === '#8a3cf0' && picked.view === 'car', { tried, picked });
  // ----- buy it -----
  const b0 = await ev(() => ({ bank: window.__cb.Save.d.bank, n: window.__cb.Save.d.home.cars.length }));
  await ev(() => { window.__cb.Dealer.session.sel = 0; });
  await press('Enter'); await step(0.6);
  const b1 = await ev(() => {
    const cb = window.__cb, H = cb.Save.d.home, c = H.cars[H.cars.length - 1], w = cb.Dealer.waiting[cb.Dealer.waiting.length - 1];
    return { bank: cb.Save.d.bank, n: H.cars.length, c, waiting: w ? { type: w.v.type, owned: w.v.owned, color: w.v.color, x: +w.v.x.toFixed(1), z: +w.v.z.toFixed(1) } : null, info: document.getElementById('csInfo').textContent };
  });
  ok('bought: paid from the bank, on the garage list in purple, waiting at the curb, yours', b0.bank - b1.bank === 460000 && b1.n === b0.n + 1 && b1.c.type === 'ombra' && b1.c.color === '#8a3cf0' && b1.c.bay >= 0 && b1.waiting && b1.waiting.owned === b1.c.id, { b0, b1 });
  // ----- garage full: sell one to make room -----
  const full = await ev(() => { const cb = window.__cb, H = cb.Save.d.home; let k = 0; while (cb.Homes.giftBay() >= 0 && k++ < 10) H.cars.push({ id: H.nextId++, type: 'sedan', color: '#c2c6cb', bay: cb.Homes.giftBay() }); return { free: cb.Homes.giftBay(), n: H.cars.length }; });
  await press('Enter'); await step(0.3);
  const fullInfo = await ev(() => document.getElementById('csInfo').textContent);
  ok('garage full: no sale', full.free < 0 && /full/.test(fullInfo), { full, fullInfo });
  await ev(() => { window.__cb.Dealer.session.sel = 3; });
  await press('Enter'); await step(0.3);
  const sellRows = await ev(() => window.__cb.Dealer.rows().map(r => r.name + ' ' + (r.right || '')));
  const sb0 = await ev(() => window.__cb.Save.d.bank);
  // (the last one that isn't the car just bought)
  await ev(id => { const D = window.__cb.Dealer, R = D.rows(); let k = R.length - 1; while (k > 0 && (!R[k].car || R[k].car.id === id || R[k].no)) k--; D.session.sel = k; }, b1.c.id);
  await press('Enter'); await step(0.3);
  const sb1 = await ev(() => ({ bank: window.__cb.Save.d.bank, free: window.__cb.Homes.giftBay() }));
  ok('sell one of yours: paid into the account, a bay free', sb1.bank > sb0 && sb1.free >= 0, { sellRows: sellRows.slice(-3), sb0, sb1 });
  await press('Escape'); await step(0.2);
  // ----- not enough money -----
  await ev(() => { const d = window.__cb.Save.d; window.__bk = d.bank; d.bank = 0; d.cash = 50; window.__cb.Dealer.session.sel = 0; });
  await press('Enter'); await step(0.3);
  const poor = await ev(() => ({ info: document.getElementById('csInfo').textContent, n: window.__cb.Save.d.home.cars.length }));
  await ev(() => { window.__cb.Save.d.bank = window.__bk; });
  ok("not enough money: nothing sold", /Not enough/.test(poor.info), poor);
  // ----- leave: the car on show back in its own colour -----
  await press('Escape'); await step(0.6);
  const left = await ev(() => { const D = window.__cb.Dealer, c = D.cars.find(c => c.s.type === 'ombra'); return { open: !!D.session, panel: !document.getElementById('carShop').hidden, color: c.v.color, col: c.col }; });
  ok('Esc leaves; the one on show back in its colour', !left.open && !left.panel && left.color === left.col, left);
  await cam('handover', [1400, 2.4, 322], [1408, 0.8, 314.6]);
  // ----- the bought car drives -----
  const drive = await ev(() => { const cb = window.__cb, w = cb.Dealer.waiting[0]; cb.Player.place(w.v.x - 2, w.v.z, 0); cb.Game.enterVehicle(w.v); return w.v.type; });
  for (let i = 0; i < 3; i++) await step(0.5, ['KeyW']);
  const dr = await ev(() => { const v = window.__cb.Player.vehicle; return { type: v.type, sp: +v.speed.toFixed(1), owned: v.owned }; });
  ok('and it drives away, yours', dr.type === 'ombra' && dr.sp > 5 && dr.owned, dr);
  await ev(() => { window.__cb.Game.exitVehicle(true); });
  // ----- a test drive: the sports car off the lot -----
  const byLot = async type => ev(t => { const cb = window.__cb, c = cb.Dealer.cars.find(c => c.s.type === t), v = c.v, d = v.t.L / 2 + 1.0; cb.Player.place(v.cx + Math.sin(v.h) * d, v.cz + Math.cos(v.h) * d, v.h + Math.PI); }, type);
  await ev(() => window.__cb.Police.reset());
  await byLot('sports'); await step(0.5);
  const p1 = await prompt();
  await press('KeyE'); await step(0.5);
  // (a witness calling in something from the drive just now would get a test drive refused: not what this checks)
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Dealer.session.sel = 1; });
  await press('Enter'); await step(0.5);
  const td0 = await ev(() => { const cb = window.__cb, D = cb.Dealer.drive; return D ? { type: D.type, test: D.v.testDrive, panel: !document.getElementById('carShop').hidden, x: +D.v.cx.toFixed(1), z: +D.v.cz.toFixed(1), spot: D.spot } : { info: document.getElementById('csInfo').textContent, heat: cb.Police.heatLevel, session: !!cb.Dealer.session }; });
  ok('test drive: the car brought round to the curb, the panel closed', /Look at the/.test(p1) && td0 && td0.type === 'sports' && td0.test && !td0.panel && Math.abs(td0.z - 314.6) < 1.5, { p1, td0 });
  if (!td0 || !td0.type) { console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length); return; }
  await ev(() => { const cb = window.__cb, v = cb.Dealer.drive.v; cb.Player.place(v.cx, v.cz + 2.2, Math.PI); cb.Game.enterVehicle(v); });
  for (let i = 0; i < 4; i++) await step(0.5, ['KeyW']);
  const td1 = await ev(() => { const cb = window.__cb, D = cb.Dealer.drive, c = document.getElementById('tdChip'); return { on: D && D.on, chip: !c.hidden, time: document.getElementById('tdTime').textContent, obj: document.getElementById('tdObj').textContent, sp: +cb.Player.vehicle.speed.toFixed(1) }; });
  await shot('testdrive');
  // (a long way off: the way back on the GPS)
  await ev(() => { const cb = window.__cb, v = cb.Dealer.drive.v; v.x -= 70; v.vx = v.vz = 0; });
  await step(0.6);
  const td1b = await ev(() => { const cb = window.__cb; return { wp: cb.Game.waypoint && cb.Game.waypoint.name, obj: document.getElementById('tdObj').textContent }; });
  ok('on the test drive: the time left by the clock, the way back on the GPS once away', td1.on && td1.chip && /^\d:\d\d$/.test(td1.time) && td1.sp > 3 && /Larkspur/.test(td1b.wp || '') && /Bring it back/.test(td1b.obj), { td1, td1b });
  // (back at the curb, a scrape on it)
  const bank0 = await ev(() => window.__cb.Money.total());
  await ev(() => { const cb = window.__cb, D = cb.Dealer.drive, v = D.v; v.health -= 100; v.x = D.spot.x - Math.sin(v.h) * v.t.mo; v.z = D.spot.z - Math.cos(v.h) * v.t.mo; v.vx = v.vz = 0; v.w = 0; cb.Game.exitVehicle(true); });
  await step(0.6);
  const td2 = await ev(() => { const cb = window.__cb, v = cb.Vehicles.list.find(v => v.type === 'sports' && v.lifted && !v.display); return { drive: !!cb.Dealer.drive, locked: !!v, bank: cb.Money.total(), chip: !document.getElementById('tdChip').hidden, wp: !!cb.Game.waypoint }; });
  ok('handed back at the curb: drive over, the car locked, the scrape paid for', !td2.drive && td2.locked && td2.bank < bank0 && !td2.chip && !td2.wp, { bank0, td2 });
  // ----- out of time while still driving it: reported stolen -----
  await byLot('sports'); await step(0.4);
  await press('KeyE'); await step(0.4);
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Dealer.session.sel = 1; });
  await press('Enter'); await step(0.4);
  await ev(() => { const cb = window.__cb, v = cb.Dealer.drive.v; cb.Player.place(v.cx, v.cz + 2.2, Math.PI); cb.Game.enterVehicle(v); });
  await step(0.3);
  await ev(() => { const D = window.__cb.Dealer; D.drive.t = D.TEST_DRIVE - 0.05; });
  await step(0.4);
  const td3 = await ev(() => { const cb = window.__cb; return { drive: !!cb.Dealer.drive, heat: cb.Police.heatLevel, mine: !!cb.Player.vehicle && !cb.Player.vehicle.testDrive }; });
  ok('kept past the time: reported stolen', !td3.drive && td3.heat >= 1 && td3.mine, td3);
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Game.exitVehicle(true); });
  // ----- at night -----
  await ev(() => { window.__cb.Time.hour = 21.5; });
  await step(1);
  await cam('night', [1408, 4.2, 330], [1416, 2.6, 296]);
  await ev(() => { const d = window.__cb.Save.d; d.home.cars = window.__homeCars; d.home.nextId = window.__nextId; });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
