// ---------- sitting down, eating and drinking: at home, in a restaurant, at a cart, on a bench ----------
export async function meals({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const act = () => ev(() => { const cb = window.__cb, A = cb.Acts.cur, P = cb.Player; return { st: P.state, act: A ? A.def.name : null, label: A && A.st ? A.st.label : null, seat: cb.Meals.seat ? cb.Meals.seat.kind : null, props: cb.Meals.props.length, hp: Math.round(P.health), y: +P.y.toFixed(2), x: +P.x.toFixed(2), z: +P.z.toFixed(2) }; });
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  await step(1);
  // ----- home: the sofa -----
  await ev(() => { const P = window.__cb.Player; P.place(229.0, -172.5, -Math.PI / 2); });
  await step(0.4);
  const p1 = await prompt();
  ok('the sofa offers a seat', /Sit down/.test(p1), p1);
  await press('KeyE');
  await step(1.2);
  const a1 = await act();
  ok('sitting on the sofa', a1.st === 'act' && a1.act === 'Sitting' && a1.seat === 'sofa', a1);
  ok('the prompt says how to get up', /Stand up/.test(await prompt()));
  await shot('sofa');
  await press('KeyE');
  await step(0.8);
  const a2 = await act();
  ok('up again', a2.st === 'foot' && !a2.act, a2);
  // ----- home: a meal at the dining table -----
  await ev(() => { const cb = window.__cb, E = cb.EST; cb.Player.place(E.kitchen.x + 0.6, E.kitchen.z + 0.4, -Math.PI / 2); cb.Player.health = 50; });
  await step(0.4);
  const p3 = await prompt();
  ok('the kitchen offers a meal', /Make something to eat/.test(p3), p3);
  await press('KeyE');
  await step(0.3);
  // (V47: it lists what it can make from what's in the fridge; the first thing, cooked, then eaten at the table)
  const kp = await ev(() => { const H = window.__cb.HUD; return { open: H.shopOpen, items: (H.shopItems || []).map(i => i.name) }; });
  ok('the kitchen lists what it can make from what\'s in', kp.open && kp.items.length >= 2, kp);
  await ev(() => { const H = window.__cb.HUD; H.buy(H.shopItems[0]); });
  for (let k = 0; k < 80; k++) { await step(0.25); const a = await act(); if (a.act === 'Meal' && a.label === 'Eating') break; }
  // (on to the same moment in the meal as before: the first bite comes 0.95 s in)
  const tA = await ev(() => { const A = window.__cb.Acts.cur; return A ? A.t : 0; });
  if (tA < 0.6) await step(0.6 - tA);
  const a3 = await act();
  ok('at the dining table, eating', a3.act === 'Meal' && a3.label === 'Eating' && a3.seat === 'dining' && a3.props >= 3, a3);
  await step(0.6);
  await shot('dine-bite');
  const hand = await ev(() => { const cb = window.__cb, J = cb.Player.rig.pts, W = cb.Player.rig.w, m = new cb.THREE.Vector3(0, 0.075, 0.1).applyMatrix4(W[2]); return +Math.hypot(J[7 * 3] - m.x, J[7 * 3 + 1] - m.y, J[7 * 3 + 2] - m.z).toFixed(2); });
  ok('the fork comes up to the mouth', hand < 0.2, hand);
  await step(2.3);
  await shot('dine-chew');
  await step(2.0);
  await shot('dine-sip');
  await press('KeyE');
  await step(0.5);
  const a4 = await act();
  ok('E finishes the meal: health up, still sitting', a4.act === 'Meal' && a4.label === 'Sitting' && a4.hp >= 90 && a4.props === 0, a4);
  await press('KeyE');
  await step(0.8);
  ok('and up from the table', (await act()).st === 'foot');
  // ----- home: a drink at the bar, on a stool -----
  await ev(() => { const cb = window.__cb, E = cb.EST; cb.Player.place(E.bar.x, E.bar.z + 0.5, Math.PI); });
  await step(0.4);
  const p5 = await prompt();
  ok('the bar offers a drink', /Pour a drink/.test(p5), p5);
  await press('KeyE');
  await step(1.3);
  const a5 = await act();
  ok('on a stool with a drink', a5.act === 'Meal' && a5.seat === 'stool' && a5.label === 'Drinking', a5);
  await shot('bar-drink');
  await step(0.6);
  await shot('bar-sip');
  await press('KeyE'); await step(0.3); await press('KeyE'); await step(0.8);
  // ----- a restaurant in town -----
  const r = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const sh = cb.Shops.list.filter(s => s.kind === 'restaurant' && s.D > 6 && (s.ru1 - s.ru0) > 4.6 && cb.Shops.open(s)).sort((a, b) => Math.hypot(a.inn.x - 640, a.inn.z - 404) - Math.hypot(b.inn.x - 640, b.inn.z - 404))[0];
    return sh && { id: sh.id, name: sh.name, x: sh.inn.x, z: sh.inn.z, face: sh.face };
  });
  console.log('restaurant', JSON.stringify(r));
  await tp(r.x, r.z, r.face);
  await step(1.8);
  const spot = await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); if (!rec) return null; const sp = rec.spots.find(s => /Order/.test(s.text)); const seats = cb.Seats.room(rec).filter(s => s.table).length; return sp && { x: sp.x, z: sp.z, text: sp.text, seats }; }, r.id);
  ok('the restaurant has a counter and tables', spot && spot.seats >= 2, spot);
  await ev(([x, z]) => { window.__cb.Player.place(x, z, 0); window.__cb.Player.health = 60; }, [spot.x, spot.z]);
  await step(0.4);
  const p6 = await prompt();
  ok('the counter takes your order', /Order/.test(p6), p6);
  const c0 = await ev(() => window.__cb.Save.d.cash);
  await press('KeyE');
  await step(1.5);
  const a6 = await act();
  const c1 = await ev(() => window.__cb.Save.d.cash);
  ok('paid, and sitting down to it', c1 === c0 - 8 && a6.act === 'Meal' && (a6.seat === 'chair' || a6.label === 'Eating'), { paid: c0 - c1, a6 });
  await step(0.8);
  await shot('restaurant-eat');
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + Math.sin(P.h) * 1.6 + Math.cos(P.h) * 0.9, P.y + 1.5, P.z + Math.cos(P.h) * 1.6 - Math.sin(P.h) * 0.9); c.lookAt(P.x, P.y + 0.95, P.z); c.updateMatrixWorld(); });
  await shot('restaurant-eat-front');
  await step(14.5);
  const a7 = await act();
  ok('the meal ends and you stay sitting', a7.label === 'Sitting' && a7.hp > 60, a7);
  await press('KeyE'); await step(0.8);
  // ----- a food cart -----
  const k = await ev(() => { const cb = window.__cb, L = cb.CityLife.carts.filter(K => cb.CityLife.cartOpen(K) && K.vendor && !K.vendor.removed); const K = L[0]; return K && { x: K.front.x, z: K.front.z, ki: K.ki, n: L.length }; });
  console.log('cart', JSON.stringify(k));
  if (k) {
    await tp(k.x + 6, k.z, 0);
    await step(1.5);
    await ev(([x, z]) => { window.__cb.Player.place(x, z, 0); }, [k.x, k.z]);
    await step(0.5);
    const p8 = await prompt();
    await press('KeyE');
    await step(1.0);
    const a8 = await act();
    ok('bought from the cart and eating it there', /Buy/.test(p8) && a8.act === 'Meal' && a8.label === 'Eating', { p8, a8 });
    await shot('cart-eat');
    await step(9);
    ok('done eating, on your feet', (await act()).st === 'foot');
  } else ok('a cart is open at lunchtime', false);
  // ----- a bus bench -----
  const b = await ev(() => { const cb = window.__cb, B = cb.Peds.benches || cb.City.small.filter(s => s.kind === 'bench'); const s = B.find(s => s.alive && Math.hypot(s.x - 640, s.z - 404) < 400); return s && { x: s.x, z: s.z, rot: s.rot }; });
  if (b) {
    await tp(b.x + Math.sin(b.rot) * 1.0, b.z + Math.cos(b.rot) * 1.0, b.rot + Math.PI);
    await step(0.8);
    const p9 = await prompt();
    await press('KeyE');
    await step(1.2);
    const a9 = await act();
    ok('sitting on a bus bench', /Sit down/.test(p9) && a9.act === 'Sitting' && a9.seat === 'bench', { p9, a9 });
    await shot('bench');
  }
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
