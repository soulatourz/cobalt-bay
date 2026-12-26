// ---------- the Gilded Tide: the resort from outside, the dress code at the doors, the room full of people, and
// playing: a stool at the slots and at blackjack, the roulette wheel, the cage, a drink at the bar, the lounge ----------
export async function resort({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const act = () => ev(() => { const cb = window.__cb, A = cb.Acts.cur, P = cb.Player; return { st: P.state, act: A ? A.def.name : null, seat: cb.Meals.seat ? cb.Meals.seat.kind : null, open: cb.Casino.open, kind: cb.Casino.kind, y: +P.y.toFixed(2), x: +P.x.toFixed(2), z: +P.z.toFixed(2) }; });
  const cam = async (name, hour, c, l) => {
    await ev(([hour, c, l]) => { const cb = window.__cb; cb.Time.hour = hour; cb.Game.frame(1 / 30); cb.Game.frame(1 / 30); cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [hour, c, l]);
    await shot(name);
  };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 16; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.cash = 20000; cb.Save.d.chips = 0; cb.Save.d.casinoBar = 0; });
  const R = await ev(() => { const R = window.__cb.RES; return { FY: R.FY, CY: R.CY, hall: R.hall, out: R.out, inn: R.inn, bar: R.bar, bj: R.bj, rl: R.rl, rows: R.slotRows, runs: R.slotRuns }; });
  // ----- outside, in street clothes: the ropes are up -----
  await ev(() => { window.__cb.Homes.wear(0, true); });
  await tp(520, 939.5, Math.PI);
  for (let i = 0; i < 6; i++) await step(0.5);
  const d1 = await ev(() => { const cb = window.__cb; return { blocked: !cb.Casino.blockBox.dead, ropes: cb.Resort.ropesOn, people: cb.ResortLife.people.length }; });
  ok('in street clothes the ropes are up across the doors', d1.blocked && d1.ropes, d1);
  ok('the place is full of people as you walk up', d1.people >= 20, d1);
  await cam('front-day', 16, [520, 8, 985], [520, 18, 925]);
  await cam('doors-ropes', 16, [527, 3.2, 941], [517, 1.6, 932]);
  // walking at the doors gets you nowhere
  await tp(515.4, 935.6, Math.PI);
  for (let i = 0; i < 6; i++) await step(0.5, ['KeyW']);
  const w1 = await act();
  ok('the rope stops you at the door', w1.z > R.hall.z1, w1);
  // ----- in the suit: the ropes come down, in through the doors -----
  await ev(() => { window.__cb.Homes.wear(1, true); });
  await step(0.5);
  const d2 = await ev(() => { const cb = window.__cb; return { open: cb.Casino.blockBox.dead, ropes: cb.Resort.ropesOn }; });
  ok('in the suit the ropes come down', d2.open && !d2.ropes, d2);
  await tp(515.4, 935.6, Math.PI);
  for (let i = 0; i < 8; i++) { await step(0.5, ['KeyW']); const a = await act(); if (a.z < R.hall.z1 - 3) break; }
  const w2 = await act();
  ok('and you walk straight in', w2.z < R.hall.z1 - 1, w2);
  // ----- the room: who's working, who's playing -----
  const pop = await ev(() => { const cb = window.__cb, L = cb.ResortLife.people.filter(p => !p.removed), n = k => L.filter(p => p.staff === k).length; return { dealer: n('dealer'), cashier: n('cashier'), bartender: n('bartender'), guard: n('guard'), pianist: n('pianist'), waitress: n('waitress'), guests: L.filter(p => !p.staff).length, sitting: L.filter(p => p.state === 'sit').length, inside: cb.Casino.inside() }; });
  ok('dealers at all seven tables, three cashiers, two bartenders, security, a pianist', pop.dealer === 7 && pop.cashier === 3 && pop.bartender === 2 && pop.guard === 3 && pop.pianist === 1, pop);
  ok('guests at the tables, the slots and the bar', pop.guests >= 10 && pop.sitting >= 8 && pop.inside, pop);
  const pi = await ev(() => { const cb = window.__cb, p = cb.ResortLife.people.find(p => p.staff === 'pianist'); return p ? { st: p.state, y: +p.y.toFixed(2), reach: +p.anim.reach.toFixed(2) } : null; });
  ok('the pianist sits at the piano, up on the stage, hands on the keys', pi && pi.st === 'sit' && Math.abs(pi.y - (R.FY + 0.42)) < 0.08 && pi.reach > 0.3, pi);
  await cam('floor-foyer', 21, [520, R.FY + 3.4, 930.5], [516, R.FY + 1.2, 905]);
  await cam('floor-slots', 21, [512.5, R.FY + 2.6, 926], [499, R.FY + 1.2, 902]);
  await cam('floor-pit', 21, [531, R.FY + 2.8, 927], [519, R.FY + 0.8, 905]);
  await cam('bar-stage', 21, [526, R.FY + 2.6, 921], [541, R.FY + 1.2, 902]);
  // ----- the slots: a stool at the machine, the reels -----
  await tp(R.rows[0] + 1.95, 900.2, -Math.PI / 2);
  await step(0.4);
  const p1 = await prompt();
  await press('KeyE');
  await step(1.4);
  const a1 = await act();
  ok('at a slot machine: you take the stool and the reels open', /Play the slots/.test(p1) && a1.open && a1.kind === 'slots' && a1.seat === 'slot' && a1.st === 'act', { p1, a1 });
  await ev(() => { document.getElementById('casinoUI').style.opacity = '0.55'; });
  await shot('slots-seated');
  await ev(() => { document.getElementById('casinoUI').style.opacity = ''; });
  await press('Escape');
  await step(1.2);
  const a2 = await act();
  ok('leave the machine and you get up off the stool', !a2.open && a2.st === 'foot' && !a2.act, a2);
  // ----- blackjack: a stool at the table -----
  await ev(() => { window.__cb.Save.d.chips = 500; });
  await tp(R.bj[0][0] + 0.4, R.bj[0][1] + 1.9, Math.PI);
  await step(0.4);
  const p2 = await prompt();
  await press('KeyE');
  await step(1.4);
  const a3 = await act();
  ok('at a blackjack table: a stool and the cards', /Play blackjack/.test(p2) && a3.open && a3.kind === 'blackjack' && a3.seat === 'bj', { p2, a3 });
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; cb.Game.frame(1 / 30); c.position.set(P.x + 1.6, P.y + 1.9, P.z + 2.2); c.lookAt(P.x - 0.4, P.y + 0.8, P.z - 1.2); c.updateMatrixWorld(); document.getElementById('casinoUI').hidden = true; });
  await shot('blackjack-seated');
  await ev(() => { document.getElementById('casinoUI').hidden = false; });
  await press('Escape');
  await step(1.2);
  // ----- roulette and the cage -----
  await tp(R.rl[0][0] - 0.3, R.rl[0][1] + 1.6, Math.PI);
  await step(0.4);
  const p3 = await prompt();
  await press('KeyE');
  await step(0.6);
  const a4 = await act();
  ok('at a roulette wheel', /Play roulette/.test(p3) && a4.open && a4.kind === 'roulette', { p3, a4 });
  await press('Escape');
  await step(0.6);
  const cs = await ev(() => { const s = window.__cb.Resort.cageSpots[2]; return { x: s.x, z: s.z }; });
  await tp(cs.x, cs.z + 0.4, Math.PI);
  await step(0.4);
  const p4 = await prompt();
  await press('KeyE');
  await step(0.6);
  const a5 = await act();
  ok('at a window of the cage', /Cashier/.test(p4) && a5.open && a5.kind === 'cashier', { p4, a5 });
  await press('Escape');
  await step(0.6);
  // ----- a drink at the round bar: onto a stool, glass in hand -----
  await tp(R.bar.x - 4.9, R.bar.z - 0.4, Math.PI / 2);
  await step(0.4);
  const p5 = await prompt();
  const cash0 = await ev(() => window.__cb.Save.d.cash);
  await press('KeyE');
  await step(3.5);
  const a6 = await act();
  const cash1 = await ev(() => window.__cb.Save.d.cash);
  ok('order a drink at the bar: a stool, a glass, $9', /Order a drink/.test(p5) && a6.act === 'Meal' && (a6.seat === 'stool' || a6.seat === null) && cash0 - cash1 === 9, { p5, a6, paid: cash0 - cash1 });
  await shot('bar-drink');
  await press('KeyE');
  await step(1.0);
  await press('KeyE');
  await step(1.0);
  // ----- the lounge: sit down anywhere -----
  const lc = await ev(() => { const s = window.__cb.ResortLife.seatsOf('chair').find(s => window.__cb.Seats.free(s)); return s ? { x: s.x, z: s.z, h: s.h } : null; });
  if (lc) {
    // (behind the chair: they face their low table)
    await tp(lc.x - Math.sin(lc.h) * 1.0, lc.z - Math.cos(lc.h) * 1.0, lc.h);
    await step(0.4);
    const p6 = await prompt();
    await press('KeyE');
    await step(1.4);
    const a7 = await act();
    ok('sit down in the lounge', /Sit down/.test(p6) && a7.act === 'Sitting' && a7.seat === 'chair', { p6, a7 });
    await shot('lounge-seated');
    await press('KeyE');
    await step(0.8);
  } else ok('sit down in the lounge', false, 'no free chair');
  // ----- trouble: a punch thrown and security walks you out, barred for the day -----
  await tp(522, 912, 0);
  await step(0.3);
  await press('KeyR');
  for (let i = 0; i < 6; i++) await step(0.5);
  const ej = await ev(() => { const cb = window.__cb; return { inside: cb.Casino.inside(), barred: !!cb.Casino.barred(), z: +cb.Player.z.toFixed(1) }; });
  ok('throw a punch inside and security walks you out, barred', !ej.inside && ej.barred, ej);
  await ev(() => { window.__cb.Save.d.casinoBar = 0; });
  // ----- the place at night -----
  await cam('front-night', 22, [520, 9, 990], [520, 16, 925]);
  await cam('tower-night', 22.5, [470, 30, 990], [520, 45, 905]);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
