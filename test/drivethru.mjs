// ---------- V45: the drive-thru (Comet Burger) ----------
export async function drivethru({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 12.6; cb.Time.speed = 0; cb.Save.d.day = 2; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.cash = 0; cb.Save.d.bank = 500; });
  await step(0.5);
  // ----- where it is: the lot, the lane, the restaurant, its shop -----
  const L = await ev(() => {
    const cb = window.__cb, D = cb.City.driveThrus[0];
    if (!D) return null;
    return { key: D.key, zl: D.zl, B: D.bldg, win: D.win, board: D.board, drives: cb.City.drives.length, mine: D.drives.length, shop: D.shop && { name: D.shop.name, kind: D.shop.kind, open: cb.Shops.open(D.shop, 12.6), closed: !cb.Shops.open(D.shop, 3) }, stalls: D.stalls.length, ground: cb.City.blockGround[D.bj * cb.NX + D.bi] };
  });
  ok('a drive-thru on its block: the lane, the restaurant, its dining room a shop (six till one), the driveways, its parking', L && L.key === '9,3' && L.mine === 4 && L.drives >= 12 && L.shop && L.shop.name === 'COMET BURGER' && L.shop.kind === 'restaurant' && L.shop.open && L.shop.closed && L.stalls > 30 && L.ground === 10, L);
  if (!L) { done(); return; }
  const cam = (p, t) => ev(([p, t]) => { const c = window.__cb.camera; c.position.set(...p); c.lookAt(...t); }, [p, t]);
  const D0 = L;
  // the views: from over the corner, the front, the lane with the board, the window
  await ev(([x, z]) => { window.__cb.Player.place(x, z, 0); }, [D0.B.x0 - 30, D0.zl + 40]);
  await step(0.6);
  await cam([D0.B.x1 + 34, 26, D0.B.z1 + 30], [(D0.B.x0 + D0.B.x1) / 2, 0, D0.zl + 6]); await shot('overview');
  await cam([D0.B.x0 - 6, 2.2, D0.B.z1 + 14], [(D0.B.x0 + D0.B.x1) / 2, 3, D0.B.z1]); await shot('front');
  await cam([D0.board.x + 14, 2.1, D0.zl - 1.2], [D0.win.x, 1.6, D0.zl + 1.5]); await shot('lane');
  await cam([D0.win.x - 3.5, 1.7, D0.zl - 2.2], [D0.win.x, 1.5, D0.win.z]); await shot('window');
  // ----- the line at lunch: cars come in, order at the board, pick up at the window, drive off -----
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z, 0); cb.camera.position.set(x, 60, z + 300); }, [D0.B.x0 - 25, D0.zl + 45]);
  const qs = { states: {} };
  // (four cars in: one turns in whenever the entry's clear of the last, which a long van takes a while to do)
  let arrived = 0, rel = 0;
  const sample = async () => {
    const q = await ev(() => window.__cb.DriveThru.q.map(c => c.st));
    for (const s of q) qs.states[s] = (qs.states[s] || 0) + 1;
    qs.max = Math.max(qs.max || 0, q.length);
    if (q.includes('win') && !qs.shot) { qs.shot = true; await cam([D0.board.x + 10, 3.2, D0.zl - 6], [D0.win.x + 4, 1.2, D0.zl]); await shot('lunch-line'); }
    if (q.includes('out')) qs.out = true;
    // (driven off into traffic: counted as they go, not just whoever's still about at the end)
    rel = Math.max(rel, await ev(() => window.__cb.Vehicles.list.filter(v => v.dtCar && v.ai && v.ai.mode === 'traffic').length));
  };
  for (let t = 0; t < 30 && arrived < 4; t += 1) {
    arrived += await ev(() => { const cb = window.__cb, D = cb.City.driveThrus[0], n = cb.DriveThru.q.length; cb.camera.position.set(D.x0, 80, D.z1 + 400); cb.DriveThru.arrive(D); return cb.DriveThru.q.length > n ? 1 : 0; });
    await step(1); await sample();
  }
  for (let t = 0; t < 70; t += 1) { await step(1); await sample(); }
  qs.arrived = arrived;
  ok('the lunch line: cars come in, stop at the board, roll up to the window, and drive off into traffic', arrived >= 4 && qs.max >= 3 && qs.states.board && qs.states.win && qs.out && rel >= 1, Object.assign(qs, { rel }));
  // ----- your turn: order at the board -----
  await ev(() => { const cb = window.__cb; for (const c of cb.DriveThru.q) c.v.remove(); cb.DriveThru.q = []; cb.DriveThru.spawnT = 1e9; });
  const put = (where) => ev(([where]) => {
    const cb = window.__cb, D = cb.City.driveThrus[0], P0 = cb.Player;
    let v = P0.vehicle;
    if (!v) { v = cb.Vehicles.spawn('sedan', D.x1 - 4, D.zl, -Math.PI / 2, { color: '#3a4a5a' }); cb.Game.enterVehicle(v); }
    const x = where === 'board' ? D.board.x : where === 'win' ? D.win.x : where, h = -Math.PI / 2, cx = x + v.model.seat[2];
    v.h = h; v.x = cx - Math.sin(h) * v.t.mo; v.z = D.zl - Math.cos(h) * v.t.mo; v.vx = v.vz = v.w = 0;
    return { cx: +v.cx.toFixed(2) };
  }, [where]);
  await put('board');
  await step(0.6);
  const pr = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await ev(() => { const cb = window.__cb, c = cb.camera, v = cb.Player.vehicle, [x, z] = v.local(2.4, 1.8); c.position.set(x, 1.7, z); c.lookAt(cb.City.driveThrus[0].board.x, 1.4, cb.City.driveThrus[0].board.z); });
  await shot('at-the-board');
  await press('KeyT'); await step(0.2);
  const panel = await ev(() => { const cb = window.__cb; return { open: cb.HUD.shopOpen, items: (cb.HUD.shopItems || []).map(i => i.name) }; });
  await shot('the-menu');
  await press('Digit1'); await step(0.4);
  const ord = await ev(() => { const o = window.__cb.DriveThru.order; return o && { name: o.it.name, price: o.it.price }; });
  ok('stopped at the board: "T Order at the speaker", the menu, and the order\'s read back', /Order at the speaker/.test(pr) && panel.open && panel.items.length === 7 && ord && ord.price === 11.49, { pr, panel, ord });
  // ----- at the window: pay, the bag comes out to you -----
  await ev(() => { window.__cb.Player.health = 40; });
  const bank0 = await ev(() => window.__cb.Save.d.bank);
  await put('win');
  let hand = null;
  for (let t = 0; t < 4; t += 0.25) { await step(0.25); hand = await ev(() => { const H = window.__cb.DriveThru.hand; return H && { ph: H.ph, t: +H.t.toFixed(2) }; }); if (hand && hand.t > 0.5 && hand.t < 1.0) { await ev(() => { const cb = window.__cb, c = cb.camera, D = cb.City.driveThrus[0]; c.position.set(D.win.x - 3, 2.4, D.zl - 3.4); c.lookAt(D.win.x, 1.3, D.zl); }); await shot('the-bag'); break; } }
  await step(2.5);
  const got = await ev(() => { const cb = window.__cb, B = cb.DriveThru.bag, v = cb.Player.vehicle; return { bag: B && B.it.name, onSeat: !!(B && B.mesh && B.mesh.parent === v.body), bank: cb.Save.d.bank, order: !!cb.DriveThru.order }; });
  ok('at the window: paid ($11.49 from the account), the bag handed out and on the passenger seat', got.bag === '#1 Comet Burger combo' && got.onSeat && Math.abs(bank0 - got.bank - 11.49) < 0.01 && !got.order, { bank0, got });
  // ----- and eat it in the car -----
  await put(L.B.x0 - 12);
  await step(0.6);
  const pe = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await press('KeyT'); await step(1.2);
  let bites = 0;
  const snaps = {};
  for (let t = 0; t < 16; t += 0.1) {
    await step(0.1);
    const E = await ev(() => { const E = window.__cb.DriveThru.eat; return E && { t: +E.t.toFixed(2), bites: E.bites, face: E.face }; });
    if (!E) break;
    bites = E.bites;
    // (at a bite: the food at the mouth; and later a sip)
    if (E.t > 1.15 && !snaps.a) { snaps.a = 1; await shot('eating-bite'); }
    if (E.t > 8.35 && !snaps.b) { snaps.b = 1; await shot('eating-bite-2'); }
    if (E.t > 6.0 && !snaps.c) { snaps.c = 1; await shot('eating-sip'); }
  }
  const ate = await ev(() => { const cb = window.__cb; return { eat: !!cb.DriveThru.eat, bag: !!cb.DriveThru.bag, hp: cb.Player.health }; });
  ok('stopped somewhere with the bag: "T Eat in the car", bites through the windscreen, and the meal does its good', /Eat in the car/.test(pe) && bites >= 3 && !ate.eat && !ate.bag && ate.hp >= 85, { pe, bites, ate });
  // ----- walk in: the dining room, the counter -----
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; if (v) { cb.Game.exitVehicle(true); v.remove(); } const s = cb.City.driveThrus[0].shop; cb.Player.place(s.inn.x, s.inn.z, s.face); });
  await step(1.5);
  const room = await ev(() => { const cb = window.__cb, s = cb.City.driveThrus[0].shop, R = cb.Interiors.built.get(s.id); return { built: !!R, inside: cb.Interiors.inside && cb.Interiors.inside.id === s.id, staff: R && R.staff ? R.staff.length : null }; });
  await ev(() => { const cb = window.__cb, s = cb.City.driveThrus[0].shop, c = cb.camera, W = s.W, u = (s.ru0 + s.ru1) / 2; c.position.set(W.ax + W.tx * (s.ru1 - 1) - W.nx * 1.2, 1.75, W.az + W.tz * (s.ru1 - 1) - W.nz * 1.2); c.lookAt(W.ax + W.tx * u - W.nx * (s.D - 1), 1.3, W.az + W.tz * u - W.nz * (s.D - 1)); });
  await shot('dining-room');
  ok('walk in: the dining room\'s built, with its counter and staff', room.built && room.inside, room);
  // ----- at night -----
  await ev(() => { const cb = window.__cb; cb.Time.hour = 21.5; });
  await step(1);
  await cam([D0.B.x1 + 26, 7, D0.B.z1 + 26], [(D0.B.x0 + D0.B.x1) / 2, 2, D0.zl + 4]); await shot('night');
  await cam([D0.board.x + 9, 2.0, D0.zl - 1.0], [D0.win.x, 1.6, D0.zl + 1.5]); await shot('night-lane');
  done();
}
