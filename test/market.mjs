// ---------- V47: groceries (Harbor Fresh) ----------
export async function marketlook({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 11.5; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  const M = await ev(() => { const M = window.__cb.City.markets[0]; return M && { B: M.bldg, I: M.inner, V: M.vest, doorX: M.doorX, x0: M.x0, z0: M.z0, aisles: M.aisles.map(a => [a.cx, a.z0, a.z1]), lanes: M.lanes.map(l => [l.lx, l.z0, l.z1]), cor: M.corral }; });
  console.log('MARKET', JSON.stringify(M));
  if (!M) return;
  const cam = (p, t) => ev(([p, t]) => { const c = window.__cb.camera; c.position.set(...p); c.lookAt(...t); }, [p, t]);
  await ev(([x, z]) => { window.__cb.Player.place(x, z, 0); }, [M.doorX + 6, M.V.z1 + 4]);
  await step(1.0);
  const B = M.B, x0 = M.x0, z0 = M.z0;
  await cam([B.x1 + 22, 24, B.z1 + 40], [(B.x0 + B.x1) / 2, 2, B.z1]); await shot('overview');
  await cam([M.doorX - 9, 2.0, B.z1 + 14], [M.doorX, 4, B.z1]); await shot('front');
  await cam([M.doorX + 2.5, 1.7, M.V.z1 + 2.2], [M.doorX - 1, 1.4, B.z1 - 3]); await shot('doors');
  // inside
  await ev(([x, z]) => { window.__cb.Player.place(x, z, 0); }, [M.doorX, B.z1 - 2]);
  await step(1.0);
  const A = M.aisles;
  await cam([A[2][0], 1.65, A[2][2] + 1.5], [A[2][0], 1.2, A[2][1] + 2]); await shot('aisle3');
  await cam([A[4][0], 1.65, A[4][2] + 1.2], [A[4][0], 1.1, A[4][1] + 2]); await shot('frozen');
  await cam([A[0][0] + 1.2, 1.6, A[0][1] + 6], [A[0][0] - 0.6, 1.0, A[0][1] + 3]); await shot('shelf-close');
  await cam([x0 + 24, 2.2, z0 + 33], [x0 + 8, 1.0, z0 + 27]); await shot('checkouts');
  await cam([x0 + 34, 2.0, z0 + 25], [x0 + 46, 0.8, z0 + 12]); await shot('produce');
  await cam([x0 + 43, 1.2, z0 + 11.8], [x0 + 42, 0.8, z0 + 10]); await shot('produce-close');
  await cam([x0 + 20, 1.7, z0 + 6.5], [x0 + 12, 1.2, z0 + 2.5]); await shot('dairy');
  await cam([x0 + 33, 1.7, z0 + 6.5], [x0 + 40, 1.2, z0 + 2.5]); await shot('cold');
  await cam([x0 + 50, 1.7, z0 + 9.5], [x0 + 51, 1.2, z0 + 4]); await shot('bakery');
  await cam([x0 + 29, 1.7, z0 + 31], [x0 + 34, 0.8, z0 + 32.5]); await shot('carts');
  await cam([x0 + 4, 4.5, z0 + 30], [x0 + 30, 1.0, z0 + 10]); await shot('wide');
  // night
  await ev(() => { window.__cb.Time.hour = 21.5; });
  await ev(([x, z]) => { window.__cb.Player.place(x, z, 0); }, [M.doorX + 6, M.V.z1 + 4]);
  await step(1.5);
  await cam([M.doorX - 14, 3.0, B.z1 + 26], [M.doorX, 4, B.z1]); await shot('night-front');
  const st = await ev(() => { const cb = window.__cb; return { glow: cb.MarketGfx.uGlow.value, inside: cb.MarketGfx.list[0].inside.visible, tris: cb.renderer.info.render.triangles, calls: cb.renderer.info.render.calls }; });
  console.log('STATS', JSON.stringify(st));
}
// ---------- the whole shop: a cart, the aisles, the checkout, the trunk, home, the fridge, a meal ----------
export async function market({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 12.2; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.cash = 0; cb.Save.d.bank = 900; cb.Player.health = 40; cb.Save.d.groc = { stock: { steak: 2, potatoes: 8, eggs: 6, bread: 10 } }; });
  const M = await ev(() => { const cb = window.__cb, M = cb.City.markets[0]; return M && { key: M.key, B: M.bldg, I: M.inner, V: M.vest, doorX: M.doorX, x0: M.x0, z0: M.z0, row: M.cartRow, cor: M.corral, lanes: M.lanes.map(L => ({ i: L.i, lx: L.lx, z0: L.z0, entry: L.entry, unload: L.unload, pay: L.pay })), aisles: M.aisles.map(a => ({ k: a.k, cx: a.cx, x0: a.x0, x1: a.x1, z0: a.z0, z1: a.z1, cat: a.cat })), coolers: M.coolers.map(c => ({ x0: c.x0, x1: c.x1, z1: c.z1, cat: c.cat })), ground: cb.City.blockGround[M.bj * cb.NX + M.bi], doors: M.doors.length, stalls: M.stalls.length, grocs: Object.keys(cb.GROC || {}).length }; });
  ok('Harbor Fresh on its block: the building, seven aisles, four lanes, the doors, its lot', M && M.key === '14,9' && M.aisles.length === 7 && M.lanes.length === 4 && M.doors === 2 && M.ground === 11 && M.stalls > 25, M && { key: M.key, ground: M.ground, stalls: M.stalls });
  if (!M) { done(); return; }
  const cam = (p, t) => ev(([p, t]) => { const c = window.__cb.camera; c.position.set(...p); c.lookAt(...t); }, [p, t]);
  const put = (x, z, h) => ev(([x, z, h]) => { const cb = window.__cb, P = cb.Player, C = cb.Market.cart; P.place(x, z, h); if (C && C.held) { const [cx, cz] = cb.Market.cartAt(x, z, h); C.x = cx; C.z = cz; C.h = h; } cb.CameraRig.yaw = h + Math.PI; }, [x, z, h]);
  // ----- the staff and the doors -----
  await put(M.doorX + 3, M.V.z1 + 3.5, Math.PI);
  await step(1.0);
  const st0 = await ev(() => { const cb = window.__cb, Mk = cb.Market; return { staff: Mk.staff.map(s => s.role), shoppers: Mk.shoppers.length, lanes: cb.MarketGfx.list[0].lanes.map(l => l.open), rowIn: cb.MarketGfx.rowCount(cb.City.markets[0], 'in'), rowOut: cb.MarketGfx.rowCount(cb.City.markets[0], 'out') }; });
  ok('open at noon: two cashiers at lanes 1 and 2 (lit), the baker, someone stocking shelves, shoppers about', st0.staff.filter(r => r === 'cashier').length === 2 && st0.staff.includes('baker') && st0.staff.includes('stock') && st0.lanes[0] && st0.lanes[1] && !st0.lanes[2] && st0.shoppers >= 3 && st0.rowIn === 7 && st0.rowOut === 8, st0);
  await put(M.doorX, M.V.z1 + 1.6, Math.PI);
  await step(1.2);
  const dOpen = await ev(() => window.__cb.City.markets[0].doors.map(d => +d.open.toFixed(2)));
  await cam([M.doorX + 3.2, 1.8, M.V.z1 + 4.5], [M.doorX - 0.5, 1.3, M.B.z1]); await shot('doors-open');
  ok('the sliding doors open as you come up to them', dOpen[0] > 0.9, dOpen);
  // ----- a cart from the line by the doors -----
  await put(M.row.x - 0.4, M.row.z, -Math.PI / 2);
  await step(0.3);
  const pr1 = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await press('KeyE'); await step(0.3);
  const c1 = await ev(() => { const cb = window.__cb, C = cb.Market.cart; return { held: !!(C && C.held), rowIn: cb.MarketGfx.rowCount(cb.City.markets[0], 'in'), push: +cb.Player.anim.pushW.toFixed(2) }; });
  ok('E at the carts: "Take a cart", one comes out of the line and you push it', /Take a cart/.test(pr1) && c1.held && c1.rowIn === 6 && c1.push > 0.5, { pr1, c1 });
  // push it west along the front: walking pace, the cart in front
  const before = await ev(() => [window.__cb.Player.x, window.__cb.Player.z]);
  await ev(() => { window.__cb.CameraRig.yaw = Math.PI / 2; });
  await step(2.5, ['KeyW']);
  const pushed = await ev(() => { const cb = window.__cb, P = cb.Player, C = cb.Market.cart; return { x: P.x, z: P.z, sp: Math.hypot(P.vx, P.vz), cart: [C.x, C.z], d: Math.hypot(C.x - P.x, C.z - P.z) }; });
  await cam([pushed.x + 1.5, 1.9, pushed.z + 3.2], [pushed.x - 1.2, 0.9, pushed.z]); await shot('pushing');
  ok('pushing it: walking pace (no faster than a walk), the cart a step ahead', pushed.x < before[0] - 1.5 && Math.abs(pushed.d - 0.98) < 0.05, { moved: +(before[0] - pushed.x).toFixed(2), d: +pushed.d.toFixed(3) });
  // run it into the end of a gondola: you stop, it doesn't go through
  const A2 = M.aisles[2];
  await put(A2.x1 + 0.2, A2.z1 + 2.6, Math.PI);
  await step(3, ['KeyW'].concat([]));
  await ev(() => { window.__cb.CameraRig.yaw = 0; });
  await step(3, ['KeyW']);
  const bump = await ev(() => { const cb = window.__cb, C = cb.Market.cart; return { free: cb.pointFree(C.x + Math.sin(C.h) * 0.4, C.z + Math.cos(C.h) * 0.4, 0.15, cb.CURB || 0.15), cz: C.z }; });
  ok('a cart doesn\'t go through the shelving: you stop when it bumps', bump.free, bump);
  // ----- shopping: the snacks aisle, a shelf's list, two bags of chips and the cookies -----
  await put(A2.cx + 0.4, (A2.z0 + A2.z1) / 2 + 2.5, 0);
  await step(0.3);
  const pr2 = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await press('KeyE'); await step(0.3);
  const panel = await ev(() => { const cb = window.__cb; return { open: cb.HUD.shopOpen, items: (cb.HUD.shopItems || []).map(i => i.name) }; });
  await ev(() => { const H = window.__cb.HUD; H.buy(H.shopItems[0]); });
  await step(0.4);
  const reach = await ev(() => +window.__cb.Player.anim.reach.toFixed(2));
  await shot('shelf-list');
  await step(0.6);
  await ev(() => { const H = window.__cb.HUD; H.buy(H.shopItems[0]); H.buy(H.shopItems[2]); });
  await step(1.0);
  const cartN = await ev(() => window.__cb.Market.count());
  await ev(() => window.__cb.HUD.closeShop());
  ok('E at a shelf: "Shop: aisle 3", its list (name, size, price), Add puts one in the cart with a reach for it', /Shop: Aisle 3/i.test(pr2) && panel.open && panel.items.length >= 7 && /\$/.test(panel.items[0]) && cartN === 3 && reach > 0.3, { pr2, items: panel.items.slice(0, 3), cartN, reach });
  // the rest of the store: the dairy, the butcher's, the produce, the bakery (straight in)
  const zones = await ev(() => { const cb = window.__cb, Mk = cb.Market, M = cb.City.markets[0], Z = (x, z) => { const r = Mk.zoneAt(M, x, z); return r && r.cat; }; const c = M.coolers, K = M.bakery.case, T = M.produce[0]; return { dairy: Z((c[0].x0 + c[0].x1) / 2, c[0].z1 + 0.7), meat: Z((c[1].x0 + c[1].x1) / 2, c[1].z1 + 0.7), cold: Z((c[2].x0 + c[2].x1) / 2, c[2].z1 + 0.7), bakery: Z((K.x0 + K.x1) / 2, K.z1 + 0.7), produce: Z((T.x0 + T.x1) / 2, T.z1 + 0.6), frozen: Z(M.aisles[4].cx, (M.aisles[4].z0 + M.aisles[4].z1) / 2 + 3) }; });
  ok('the departments: the dairy, the butcher\'s and the cold drinks cases, the bakery, the produce, the frozen aisle', zones.dairy === 'dairy' && zones.meat === 'meat' && zones.cold === 'cold' && zones.bakery === 'bakery' && zones.produce === 'produce' && zones.frozen === 'frozen', zones);
  await ev(() => { const Mk = window.__cb.Market; for (const id of ['milk', 'eggs', 'chicken', 'rice', 'apples', 'baguette', 'pizza', 'beer']) Mk.add(id); });
  const t0 = await ev(() => ({ n: window.__cb.Market.count(), total: window.__cb.Market.total() }));
  await put(A2.cx, A2.z1 - 1, 0); await step(0.2);
  await cam([A2.cx + 1.4, 1.7, A2.z1 + 1.2], [A2.cx, 0.8, A2.z1 - 0.2]); await shot('cart-full');
  // ----- the checkout: lane 1 -----
  const L = M.lanes[0];
  await put(L.entry.x, L.entry.z - 1.3, 0);
  await step(0.4);
  const pr3 = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const bank0 = await ev(() => window.__cb.Save.d.bank);
  await press('KeyE');
  const stations = [];
  let shotUnload = false, shotScan = false, shotPay = false, beeps = 0;
  for (let k = 0; k < 60; k++) {
    await step(0.5);
    const s = await ev(() => { const cb = window.__cb, A = cb.Acts.cur; return A && A.st ? { l: A.st.label, belt: cb.Market.co ? cb.Market.co.belt.length : -1, run: cb.Market.co ? cb.Market.co.running : 0, scanned: cb.Market.co ? cb.Market.co.scanned : 0 } : null; });
    if (!s) break;
    if (!stations.includes(s.l)) stations.push(s.l);
    if (s.l === 'Onto the belt' && !shotUnload && k > 3) { shotUnload = true; await cam([L.lx + 2.4, 1.9, L.z0 + 0.2], [L.lx + 0.4, 0.9, L.z0 + 1.4]); await shot('unloading'); }
    if (s.l === 'Ringing it up' && !shotScan && s.scanned >= 2) { shotScan = true; await cam([L.lx + 1.8, 1.8, L.z0 + 2.2], [L.lx - 0.4, 1.0, L.z0 + 3.2]); await shot('scanning'); }
    if (s.l === 'Paying' && !shotPay) { shotPay = true; await cam([L.lx + 2.2, 1.7, L.z0 + 4.6], [L.lx + 0.6, 1.1, L.z0 + 3.4]); await shot('paying'); }
    beeps = Math.max(beeps, s.scanned);
  }
  const co = await ev(() => { const cb = window.__cb, C = cb.Market.cart, P = cb.Player; return { bank: cb.Save.d.bank, paid: C && C.paid, bags: C && C.bags, held: C && C.held, items: C && C.items.length, bagItems: C && C.bagItems && C.bagItems.length, at: [P.x, P.z], st: P.state }; });
  ok(`checkout: "Check out at lane 1", onto the belt, scanned through, paid by card (${t0.total}), the bags in the cart`, /Check out at lane 1/.test(pr3) && stations.includes('Onto the belt') && stations.includes('Ringing it up') && stations.includes('Paying') && Math.abs(bank0 - co.bank - t0.total) < 0.02 && co.paid && co.bags >= 2 && co.held && co.items === 0 && co.bagItems > 5 && beeps >= 3, { pr3, stations, spent: +(bank0 - co.bank).toFixed(2), co, beeps });
  await cam([co.at[0] + 1.5, 1.8, co.at[1] + 3], [co.at[0], 0.8, co.at[1] + 1]); await shot('bags-in-cart');
  // ----- out to the car: the bags in the trunk -----
  const car = await ev(([x, z]) => { const cb = window.__cb, v = cb.Vehicles.spawn('sedan', x, z, Math.PI, { color: '#5a6a7a' }); v.vx = v.vz = 0; v.mkTest = true; return { x: v.x, z: v.z, h: v.h, L: v.t.L }; }, [M.doorX + 6, M.z0 + 39]);
  await step(0.3);
  const ts = await ev(() => { const cb = window.__cb, v = cb.Vehicles.list.find(q => q.mkTest); const S = cb.Market.trunkSpot(v); return { stand: S.stand, h: v.h }; });
  await put(ts.stand[0], ts.stand[1], ts.h);
  await step(0.3);
  const pr4 = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await press('KeyE');
  for (let k = 0; k < 12; k++) { await step(0.5); if (k === 3) { await cam([ts.stand[0] + 2.5, 1.8, ts.stand[1] - 2.5], [ts.stand[0], 1.0, ts.stand[1] + 0.8]); await shot('trunk'); } if (!(await ev(() => !!window.__cb.Acts.cur))) break; }
  const tr = await ev(() => { const cb = window.__cb, v = cb.Vehicles.list.find(q => q.mkTest); return { groc: v.groc && v.groc.bags, items: v.groc && v.groc.items.length, cart: !!cb.Market.cart, loose: cb.Market.loose.length }; });
  ok('at the trunk: "Put the bags in the trunk", one by one out of the cart and in; the cart left beside the car', /bags in the trunk/i.test(pr4) && tr.groc >= 2 && tr.items > 5 && !tr.cart && tr.loose >= 1, { pr4, tr });
  // the cart back to the corral
  await ev(() => { const cb = window.__cb, Mk = cb.Market, C = Mk.loose[Mk.loose.length - 1]; Mk.takeCart(C); });
  await put(M.cor.x - 3.6, M.cor.z, Math.PI / 2); await step(0.3);
  const out0 = await ev(() => window.__cb.MarketGfx.rowCount(window.__cb.City.markets[0], 'out'));
  const pr5 = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await press('KeyE'); await step(0.3);
  const rc = await ev(() => ({ out: window.__cb.MarketGfx.rowCount(window.__cb.City.markets[0], 'out'), cart: !!window.__cb.Market.cart }));
  ok('the cart back in the corral: "Put the cart back", one more in the line', /Put the cart back/.test(pr5) && rc.out === out0 + 1 && !rc.cart, { pr5, out0, rc });
  // ----- home: the bags out of the trunk, into the kitchen, into the fridge -----
  await ev(() => { const cb = window.__cb, v = cb.Vehicles.list.find(q => q.mkTest), E = cb.EST; cb.Game.enterVehicle(v); v.x = E.bays[4][0]; v.z = E.bays[4][1]; v.h = 0; v.vx = v.vz = 0; v.y = E.y; });
  await step(0.5);
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); });
  await step(1.5);
  const hv = await ev(() => { const cb = window.__cb, v = cb.Vehicles.list.find(q => q.mkTest); const S = cb.Market.trunkSpot(v); return { stand: S.stand, h: v.h, bags: v.groc && v.groc.bags }; });
  await put(hv.stand[0], hv.stand[1], hv.h); await step(0.3);
  const pr6 = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  await press('KeyE');
  for (let k = 0; k < 12; k++) { await step(0.5); if (!(await ev(() => !!window.__cb.Acts.cur))) break; }
  const cy = await ev(() => { const cb = window.__cb; return { carry: cb.Market.carry && cb.Market.carry.bags, meshes: cb.Market.carry && cb.Market.carry.meshes.length, bagW: +cb.Player.anim.bagW.toFixed(2) }; });
  await step(0.5);
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.camera.position.set(P.x + 2.2, P.y + 1.6, P.z + 2.2); cb.camera.lookAt(P.x, P.y + 0.8, P.z); });
  await shot('carrying');
  ok('at home: "Take the shopping out of the trunk", the bags in your hands', /Take the shopping out/.test(pr6) && cy.carry >= 2 && cy.meshes >= 2 && cy.bagW > 0.5, { pr6, cy });
  await ev(() => { const cb = window.__cb, K = cb.KITCHEN.stand, P = cb.Player; P.place(K.x, K.z, Math.PI, cb.EST.floorY); cb.CameraRig.yaw = 0; });
  await step(0.4);
  const pr7 = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const s0 = await ev(() => Object.assign({}, window.__cb.Market.stock()));
  await press('KeyE');
  for (let k = 0; k < 16; k++) { await step(0.5); if (k === 4) { await cam([288.6, 13.9, -190.6], [287.1, 13.3, -192.8]); await shot('putting-away'); } if (!(await ev(() => !!window.__cb.Acts.cur))) break; }
  const s1 = await ev(() => Object.assign({}, window.__cb.Market.stock()));
  ok('"Put the groceries away" at the fridge: the doors open, it all goes in, the bags are gone, the stock\'s up', /Put the groceries away/.test(pr7) && (s1.milk || 0) >= 12 && (s1.chicken || 0) >= 3 && (s1.steak || 0) === 2 && !(await ev(() => !!window.__cb.Market.carry)), { pr7, milk: s1.milk, chicken: s1.chicken, pizza: s1.pizza });
  // the fridge open, what's in it on the shelves
  await press('KeyE'); await step(1.2);
  const fr = await ev(() => { const cb = window.__cb; return { open: +cb.KitchenGfx.open.toFixed(2), n: cb.KitchenGfx.contents.children.length, items: (cb.HUD.shopItems || []).map(i => i.name) }; });
  await cam([288.4, 13.95, -190.5], [287.1, 13.25, -192.9]); await shot('fridge-open');
  ok('"Open the fridge": the doors swing open on a lit inside with the shopping on its shelves, and what you can make', fr.open > 0.9 && fr.n >= 6 && fr.items.some(n => /Chicken and rice/.test(n)) && fr.items.some(n => /Steak and potatoes/.test(n)), fr);
  // ----- cook: chicken and rice, on the stove, then eaten at the table -----
  const hp0 = await ev(() => window.__cb.Player.health);
  await ev(() => { const H = window.__cb.HUD; const it = H.shopItems.find(i => /Chicken and rice/.test(i.name)); H.buy(it); });
  const cookSt = [];
  let shotStove = false, shotEat = false;
  for (let k = 0; k < 70; k++) {
    await step(0.5);
    // (an activity still starting, in its dip to black, counts as going on)
    const s = await ev(() => { const cb = window.__cb, A = cb.Acts.cur; return A ? { l: A.st ? A.st.label : '(starting)', n: A.def.name } : null; });
    if (!s) { if (k > 4) break; continue; }
    if (!cookSt.includes(s.l)) cookSt.push(s.l);
    if (s.l === 'Cooking' && !shotStove && k > 6) { shotStove = true; await cam([277.6, 14.0, -190.5], [276.3, 13.3, -192.5]); await shot('cooking'); }
    if (s.l === 'Eating' && !shotEat && k > 2) { shotEat = true; await ev(() => { const cb = window.__cb, P = cb.Player; cb.camera.position.set(P.x + Math.sin(P.h) * 1.4 + 0.8, P.y + 1.5, P.z + Math.cos(P.h) * 1.4); cb.camera.lookAt(P.x + Math.sin(P.h) * 0.3, P.y + 0.85, P.z + Math.cos(P.h) * 0.3); }); await shot('eating'); }
  }
  const after = await ev(() => { const cb = window.__cb; return { hp: cb.Player.health, chicken: cb.Market.stock().chicken, rice: cb.Market.stock().rice }; });
  ok('cooking: to the fridge, the pan on the stove sizzling, then sat down at the table to eat it (+50 health, a chicken and a rice used)', cookSt.includes('Getting it out of the fridge') && cookSt.includes('Cooking') && cookSt.includes('Eating') && after.hp >= hp0 + 49 && after.chicken === (s1.chicken - 1) && after.rice === (s1.rice - 1), { cookSt, hp0, after });
  // ----- a basket instead, and out the door without paying -----
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Player.health = 100; });
  await put(M.aisles[1].cx, M.aisles[1].z1 - 2, 0); await step(0.3);
  await ev(() => { window.__cb.Market.add('spaghetti'); window.__cb.Market.add('sauce'); });
  await step(0.3);
  const bk = await ev(() => { const Mk = window.__cb.Market; return { basket: !!Mk.basket, n: Mk.count(), vis: !!(Mk.basket && Mk.basket.g && Mk.basket.g.visible) }; });
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.camera.position.set(P.x - 1.6, P.y + 1.6, P.z + 1.4); cb.camera.lookAt(P.x, P.y + 0.8, P.z); });
  await shot('basket');
  ok('no cart: things go in a basket on your arm', bk.basket && bk.n === 2 && bk.vis, bk);
  await put(M.doorX, M.B.z1 - 1.5, 0);
  await step(0.2);
  await step(4, ['KeyW']);
  const sl = await ev(() => ({ heat: window.__cb.Police.heatLevel, z: window.__cb.Player.z, alarmed: window.__cb.Market.alarmed }));
  ok('walking out with it unpaid: the alarm at the doors, and the police are called', sl.heat >= 1 && sl.alarmed, sl);
  // ----- the shoppers: round the aisles and through a checkout -----
  await ev(() => { const cb = window.__cb; cb.Police.reset(); const Mk = cb.Market; if (Mk.basket) { cb.MarketGfx.dropBasket(Mk.basket); Mk.basket = null; } });
  await put(M.doorX + 3, M.B.z1 - 3, 0);
  const phases = {};
  for (let k = 0; k < 40; k++) { await step(2); const ph = await ev(() => window.__cb.Market.shoppers.map(p => p.job && p.job.ph)); for (const p of ph) phases[p] = (phases[p] || 0) + 1; }
  await cam([M.x0 + 12, 2.6, M.z0 + 23.5], [M.x0 + 9, 0.8, M.z0 + 28]); await shot('shoppers');
  ok('shoppers: in through the doors, round the shelves stopping to shop, through a checkout and out', phases.browse && phases.shop && (phases.scan || phases.pay || phases.atLane) , phases);
  // ----- after hours: locked -----
  await ev(() => { window.__cb.Time.hour = 23.5; });
  await put(M.doorX, M.V.z1 + 3, Math.PI);
  await step(1.5);
  const nt = await ev(() => { const cb = window.__cb, M = cb.City.markets[0]; return { dead: M.doors.map(d => d.dead), open: M.doors.map(d => +d.open.toFixed(2)), staff: cb.Market.staff.length, glow: +cb.MarketGfx.uGlow.value.toFixed(2) }; });
  await cam([M.doorX - 8, 2.2, M.V.z1 + 12], [M.doorX, 2.5, M.B.z1]); await shot('closed-night');
  ok('closed at 11: the doors locked, the staff gone home, the lights down', !nt.dead[0] && nt.open[0] < 0.1 && nt.staff === 0 && nt.glow < 0.3, nt);
  // the stock in the save
  const sv = await ev(() => { const cb = window.__cb; cb.Save.write(); const d = JSON.parse(localStorage.getItem(cb.Save.key || 'cobaltbay.save') || 'null'); return { has: !!(cb.Save.d.groc && cb.Save.d.groc.stock), milk: cb.Save.d.groc.stock.milk }; });
  ok('the fridge\'s contents in the save', sv.has && sv.milk >= 12, sv);
  const errs = await ev(() => (window.__errs || []).length);
  done();
}
