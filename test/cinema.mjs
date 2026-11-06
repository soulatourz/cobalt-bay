// ---------- V50: the cinema (the Meridian, downtown) ----------
const setup = (hour, speed = 0) => ({ ev }) => ev(([hour, speed]) => {
  const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = hour; cb.Time.speed = speed;
  cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
}, [hour, speed]);
// a still camera: from (x, y, z) at (tx, ty, tz)
const camAt = (ev, p, t, fov = 55) => ev(([p, t, fov]) => { const c = window.__cb.camera; c.position.set(p[0], p[1], p[2]); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(t[0], t[1], t[2]); }, [p, t, fov]);
// the time a number of minutes into a show (by its index)
const showAt = (ev, i, m) => ev(([i, m]) => { const cb = window.__cb, S = cb.CN_SHOWS[i]; let h = S[0] + m / 60; cb.Time.hour = ((h % 24) + 24) % 24; return cb.Time.hour; }, [i, m]);

export async function cinemalook({ ev, shot, step, tp }) {
  await setup(20.6)({ ev });
  await ev(() => { document.getElementById('hud').hidden = true; });
  const FY = 0.16;
  // ----- outside at night: the front from across the avenue, the blade sign up the corner, the marquee close -----
  await tp(805, 446, -Math.PI / 2);
  await step(2);
  await camAt(ev, [816, 2.2, 446], [781, 8.5, 440], 60); await shot('front-night');
  await camAt(ev, [806, 2.2, 413], [781, 12, 429], 55); await shot('blade-night');
  await camAt(ev, [790.5, 1.7, 449], [781, 5.2, 437], 62); await shot('marquee-under');
  await camAt(ev, [791, 1.6, 435], [784.5, 1.6, 440.2], 55); await shot('box-office');
  // ----- by day -----
  await ev(() => { window.__cb.Time.hour = 13.4; }); await step(1.5);
  await camAt(ev, [818, 2.0, 450], [781, 8.5, 440], 62); await shot('front-day');
  await camAt(ev, [740, 40, 380], [760, 6, 440], 50); await shot('roofs-day');
  // ----- the lobby (lit, seating for the 7:15) -----
  await showAt(ev, 3, -20);
  await tp(774, 440, -Math.PI / 2); await step(2.5);
  await camAt(ev, [778.6, 1.75, 446], [760, 2.6, 436], 62); await shot('lobby');
  await camAt(ev, [766.5, 1.7, 443.5], [760.4, 1.6, 438.5], 55); await shot('concession');
  await camAt(ev, [770, 1.5, 437], [769.5, 6.3, 440.5], 70); await shot('ceiling');
  await camAt(ev, [765, 1.7, 434], [758.5, 1.7, 428], 60); await shot('usher');
  await camAt(ev, [756.5, 1.7, 428.0], [740, 1.5, 428.4], 60); await shot('corridor');
  // ----- the auditorium, the lights up: from the top, from the front -----
  await tp(757.5, 440.8, -Math.PI / 2); await step(3);
  await camAt(ev, [758.6, FY + 4.5 + 1.65, 444], [738, 4.6, 438], 62); await shot('aud-top');
  await camAt(ev, [740.5, 1.7, 433], [752, 3.8, 442], 66); await shot('aud-front');
  await camAt(ev, [745.6, FY + 0.45 * 1 + 1.2, 440], [752, FY + 2.5, 440.2], 60); await shot('aisle');
  // ----- the show on: the film on the screen, the room dark, the beam -----
  await showAt(ev, 3, 30);
  await tp(774, 440, -Math.PI / 2); await step(1.5);
  await tp(757.5, 440.8, -Math.PI / 2); await step(9);
  const F = await ev(() => { const cb = window.__cb, U = cb.CinemaScreen.U; return { on: cb.CinemaScreen.on, film: U.uFilm.value, house: +cb.CinemaArt.uHouse.value.toFixed(3), cine: cb.World.cine ? +cb.World.cine.k.toFixed(2) : null, ibl: +cb.Atmos.U.uIBLdim.value.toFixed(2), pats: cb.Cinema.pats.length, curtain: +cb.CinemaArt.curtainOpen.toFixed(2) }; });
  console.log('FILM', JSON.stringify(F));
  await camAt(ev, [758.6, FY + 4.5 + 1.65, 444], [738, 4.6, 438], 62); await shot('film-top');
  await camAt(ev, [751.5, FY + 3.15 + 1.25, 437], [737.6, 5.1, 440], 58); await shot('film-seat');
  await camAt(ev, [742, 2.2, 446], [757, 5.5, 438], 66); await shot('film-faces');
  await camAt(ev, [745, 7.5, 431], [759, 8.6, 440], 60); await shot('beam');
  // ----- the trailers, the curtain opening -----
  await showAt(ev, 3, 0.4); await step(3);
  await camAt(ev, [752, FY + 3.6 + 1.25, 440], [737.6, 5.1, 440], 62); await shot('curtain-opening');
  await showAt(ev, 3, 5); await step(4);
  await camAt(ev, [752, FY + 3.6 + 1.25, 440], [737.6, 5.1, 440], 62); await shot('trailer');
}

export async function cinema({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await setup(18.6, 1 / 60)({ ev });
  // ----- the building -----
  const B = await ev(() => { const cb = window.__cb, C = cb.CN; return { seats: C.seats.length, place: cb.City.places.cinema, built: cb.CinemaArt.built, boxes: cb.City.boxes.filter(b => b.x0 >= C.b.x0 - 0.5 && b.x1 <= C.b.x1 + 6 && b.z0 >= C.b.z0 - 0.5 && b.z1 <= C.b.z1 + 0.5).length, slabs: cb.City.slabs.filter(s => s.cinema).length, open: cb.Cinema.isOpen(), shows: cb.Cinema.shows().map(s => [s.t, s.F.title]) }; });
  ok('the Meridian is downtown: 280 seats, its walls and floors, open in the evening', B.seats === 280 && B.built && B.boxes > 30 && B.slabs === 13 && B.open && B.place, B);
  // ----- the box office -----
  await tp(786.4, 440, -Math.PI / 2); await step(1.5);
  const p1 = await ev(() => document.getElementById('prompt') ? document.getElementById('prompt').textContent : window.__cb.Cinema.prompt(k => k));
  ok('at the box office window: "Buy a ticket"', /Buy a ticket/.test(p1 || ''), p1);
  const T = await ev(() => {
    const cb = window.__cb, C = cb.Cinema;
    C.interact();
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const it = items.find(i => /7:15/.test(i.name));
    const cash0 = cb.Save.d.cash;
    if (it) cb.HUD.buy(it);
    return { open: !!items.length, items: items.map(i => i.name + ' | ' + i.desc), ticket: C.ticket && { title: C.ticket.title, seat: C.seatName(C.ticket.seat) }, paid: +(cash0 - cb.Save.d.cash).toFixed(2), shopOpen: cb.HUD.shopOpen };
  });
  ok('a ticket for the 7:15 (The Long Tide), a seat on it, paid for', T.ticket && T.ticket.title === 'THE LONG TIDE' && /Row [A-J], seat \d+/.test(T.ticket.seat) && T.paid > 9, T);
  // ----- the usher: not too early (seating starts half an hour before), and not without a ticket -----
  await ev(() => { window.__cb.Time.hour = 18.55; });
  await tp(761.2, 428.0, -Math.PI / 2); await step(0.2); await step(1.2, ['KeyW']);
  const U2 = await ev(() => { const P = window.__cb.Player; return { x: +P.x.toFixed(2) }; });
  ok('too early for the show: the usher turns you back', U2.x > 759.4, U2);
  await ev(() => { const cb = window.__cb, C = cb.Cinema; window.__tk = C.ticket; C.ticket = null; cb.Time.hour = 18.95; });
  await tp(761.2, 428.0, -Math.PI / 2); await step(0.2); await step(1.2, ['KeyW']);
  const U1 = await ev(() => { const P = window.__cb.Player; return { x: +P.x.toFixed(2), z: +P.z.toFixed(2) }; });
  ok('without a ticket the usher turns you back at the corridor', U1.x > 759.4, U1);
  await ev(() => { window.__cb.Cinema.ticket = window.__tk; });
  // ----- the counter: popcorn and a drink -----
  await tp(762.9, 440, -Math.PI / 2); await step(1.5);
  const C1 = await ev(() => {
    const cb = window.__cb, C = cb.Cinema, pr = C.prompt(k => k);
    C.interact();
    const items = cb.HUD.shopOpen ? cb.HUD.shopItems || [] : [];
    const pop = items.find(i => /Large popcorn/.test(i.name));
    if (pop) cb.HUD.buy(pop);
    const dr3 = (cb.HUD.shopItems || []).find(i => /Medium soda/.test(i.name)); if (dr3) cb.HUD.buy(dr3);
    cb.HUD.closeShop();
    return { pr, items: items.length, snacks: C.snackList(), staff: C.staff.map(s => s.role) };
  });
  await step(1);
  const C2 = await ev(() => { const cb = window.__cb, H = cb.Cinema.held; return { pop: !!(H && H.pop && H.pop.parent), cup: !!(H && H.cup && H.cup.parent), bagW: +cb.Player.anim.bagW.toFixed(2), cupW: +cb.Player.anim.cupW.toFixed(2) }; });
  ok('the counter: large popcorn and a soda, carried in your hands', /large popcorn/.test(C1.snacks) && /soda/.test(C1.snacks) && C2.pop && C2.cup && C2.cupW > 0.5, { C1, C2 });
  await camAt(ev, [764.4, 1.75, 441.2], [762.9, 1.0, 440], 55); await shot('carrying');
  // ----- people coming in for the show -----
  await tp(774, 446, -Math.PI / 2); await step(12);
  const A1 = await ev(() => { const cb = window.__cb, C = cb.Cinema; return { pats: C.pats.length, walking: C.pats.filter(p => p.state === 'ems').length, seated: C.pats.filter(p => p.state === 'sit').length, staff: C.staff.length }; });
  ok('people arriving for the 7:15: some in their seats, some on their way, the staff at work', A1.pats > 6 && A1.staff >= 4, A1);
  await camAt(ev, [778.8, 1.8, 438], [765, 1.4, 433], 64); await shot('arrivals');
  // ----- through the usher to your seat -----
  await tp(761.2, 428.0, -Math.PI / 2); await step(0.2); await step(1.2, ['KeyW']);
  const U3 = await ev(() => { const cb = window.__cb, P = cb.Player; return { x: +P.x.toFixed(2), torn: cb.Cinema.ticket.torn }; });
  ok('with your ticket the usher lets you through (and tears it)', U3.x < 759.4 && U3.torn, U3);
  const seat = await ev(() => { const cb = window.__cb, C = cb.Cinema, s = cb.CN.seats[C.ticket.seat]; return { x: s.x, z: s.z, y: s.y, r: s.r, xr: cb.CN.row0 + s.r * cb.CN.rowD + 0.3 }; });
  await ev(([x, z, y]) => { const P = window.__cb.Player; P.place(x, z, Math.PI / 2, y); }, [seat.xr, seat.z, seat.y]);
  await step(1.2);
  const p2 = await ev(() => window.__cb.Cinema.prompt(k => k));
  ok('at your row: "Take your seat (Row .., seat ..)"', /Take your seat/.test(p2 || ''), p2);
  await ev(() => window.__cb.Cinema.interact());
  await step(2);
  const S1 = await ev(() => { const cb = window.__cb, P = cb.Player, A = cb.Acts.cur; return { st: P.state, act: A && A.def.name, step: A && A.st && A.st.label, y: +P.y.toFixed(2), pr: cb.Acts.prompt(k => k) }; });
  ok('sat down in your seat, waiting for it to start', S1.st === 'act' && S1.act === 'Cinema' && Math.abs(S1.y - seat.y) < 0.1, S1);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x - 1.0, P.y + 1.3, P.z + 0.9); c.lookAt(P.x, P.y + 0.75, P.z); });
  await shot('seated-snacks');
  // ----- the show: the lights down, the curtain, the trailers, the feature -----
  await showAt(ev, 3, -0.3); await step(4);
  const H1 = await ev(() => { const cb = window.__cb, A = cb.Acts.cur; return { house: +cb.CinemaArt.uHouse.value.toFixed(3), curtain: +cb.CinemaArt.curtainOpen.toFixed(2), step: A && A.st && A.st.label, cine: cb.World.cine ? +cb.World.cine.k.toFixed(2) : 0, ibl: +cb.Atmos.U.uIBLdim.value.toFixed(2) }; });
  ok('the lights go down and the curtain opens (the room dark: no sky light in it)', H1.house < 0.3 && H1.curtain > 0.5 && H1.ibl > 0.8, H1);
  await press('KeyE'); await step(1);
  const H2 = await ev(() => { const cb = window.__cb, A = cb.Acts.cur, S = cb.Cinema.showNow(); return { step: A && A.st && A.st.label, m: +cb.Cinema.minute(S).toFixed(1), film: cb.CinemaScreen.U.uFilm.value, card: +cb.CinemaScreen.U.uCard.value.toFixed(2), on: cb.CinemaScreen.on }; });
  ok('E: on past the trailers to the feature', /Watching/.test(H2.step || '') && H2.m >= 14, H2);
  await step(6);
  const H3 = await ev(() => { const cb = window.__cb, A = cb.Acts.cur, S = cb.Cinema.showNow(); return { step: A && A.st && A.st.label, m: +cb.Cinema.minute(S).toFixed(1), film: cb.CinemaScreen.U.uFilm.value, on: cb.CinemaScreen.on, house: +cb.CinemaArt.uHouse.value.toFixed(3), pats: cb.Cinema.pats.filter(p => p.state === 'sit').length }; });
  ok('the feature: the film playing on the screen, the house dark, people in their seats', /Watching/.test(H3.step || '') && H3.film > 0.5 && H3.on && H3.pats > 5, H3);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + 1.6, P.y + 1.6, P.z - 0.4); c.lookAt(737.6, 5.1, 440); });
  await shot('watching');
  // eating through it
  await step(8);
  const E1 = await ev(() => { const cb = window.__cb, A = cb.Acts.cur; return { bites: A ? A.lastBite : null, sips: A ? A.lastSip : null }; });
  ok('popcorn by the handful, a sip now and then', E1.bites !== undefined && E1.bites !== null, E1);
  // ----- E: two hours later -----
  const hp0 = await ev(() => { const P = window.__cb.Player; P.health = 60; return P.health; });
  await press('KeyE'); await step(2);
  const H4 = await ev(() => { const cb = window.__cb, A = cb.Acts.cur, S = cb.Cinema.showNow(); return { step: A && A.st && A.st.label, m: S ? +cb.Cinema.minute(S).toFixed(1) : null, hour: +cb.Time.hour.toFixed(2), hp: cb.Player.health, movies: cb.Save.d.stats.movies }; });
  ok('E skips to the end of the film: two hours go by, it did you good', H4.hour > 21 && H4.hp > hp0 && H4.movies >= 1, H4);
  await press('KeyE'); await step(6);
  const H5 = await ev(() => { const cb = window.__cb, A = cb.Acts.cur; return { step: A && A.st && A.st.label, house: +cb.CinemaArt.uHouse.value.toFixed(2), leaving: cb.Cinema.pats.filter(p => p.state === 'ems').length, seated: cb.Cinema.pats.filter(p => p.state === 'sit').length }; });
  ok('the lights come up and everyone files out', H5.house > 0.25 && H5.leaving > 0, H5);
  await ev(() => { const cb = window.__cb, c = cb.camera; c.position.set(741, 2.4, 446); c.lookAt(752, 3.5, 438); });
  await shot('filing-out');
  await press('KeyE'); await step(1.5);
  const H6 = await ev(() => { const cb = window.__cb, P = cb.Player; return { st: P.state, snacks: cb.Cinema.snacks, held: !!cb.Cinema.held }; });
  ok('stood up again (the popcorn eaten)', H6.st === 'foot' && !H6.snacks && !H6.held, H6);
  // ----- the doors shut after closing -----
  await ev(() => { window.__cb.Time.hour = 3.2; });
  await tp(790, 433, -Math.PI / 2); await step(4);
  const D1 = await ev(() => { const cb = window.__cb; return { open: cb.Cinema.isOpen(), shut: cb.CN.doorBoxes.every(b => !b.dead), staff: cb.Cinema.staff.length }; });
  ok('closed at three in the morning: the doors shut, nobody working', !D1.open && D1.shut && D1.staff === 0, D1);
  const n = checks.filter(c => c[1]).length;
  console.log(`CINEMA CHECKS ${n}/${checks.length}`);
}

