// ---------- V53: the amusement pier ----------
const setup = (hour, speed = 0) => ({ ev }) => ev(([hour, speed]) => {
  const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = hour; cb.Time.speed = speed;
  cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
}, [hour, speed]);
const camAt = (ev, p, t, fov = 55) => ev(([p, t, fov]) => { const c = window.__cb.camera; c.position.set(p[0], p[1], p[2]); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(t[0], t[1], t[2]); }, [p, t, fov]);

// a first look: does it boot, is it all there, what it looks like from about
export async function pierdbg({ ev, shot, step, tp }) {
  await setup(15.5)({ ev });
  const I = await ev(() => {
    const cb = window.__cb, P = cb.PIER;
    return { built: cb.PierArt.built, place: cb.City.places.funpier, deck: cb.pierDeckY(830, 1040), ramp: +cb.pierDeckY(831, 995).toFixed(2), sand: cb.pierDeckY(815, 995), lamps: P.lamps.length, benches: P.benches.length,
      sea: cb.City.boxes.filter(b => b.sea).map(b => [b.x0, b.x1, b.z0]), moor: cb.CityLife && cb.CityLife.moorings ? cb.CityLife.moorings.map(m => m.x) : null };
  });
  console.log('INFO', JSON.stringify(I));
  await ev(() => { document.getElementById('hud').hidden = true; });
  await tp(831.5, 985, Math.PI); await step(3);
  const E = await ev(() => { const cb = window.__cb; try { for (let i = 0; i < 90; i++) cb.Game.frame(1 / 30); return 'ok'; } catch (e) { return e.stack; } });
  console.log('STEP', E);
  await camAt(ev, [831, 3.5, 972], [831, 6, 1030], 60); await shot('promenade');
  await camAt(ev, [760, 60, 960], [831, 5, 1045], 50); await shot('aerial-nw');
  await camAt(ev, [905, 30, 1110], [831, 10, 1045], 50); await shot('aerial-se');
  await camAt(ev, [831, 140, 1046], [831, 0, 1045.5], 45); await shot('top');
  await tp(831.5, 1012, Math.PI); await step(3);
  const S = await ev(() => { const cb = window.__cb, Pr = cb.Pier; return { staff: Pr.staff.map(s => s.role), crowd: Pr.crowd.length, sitters: Pr.sitters.length, riders: Pr.riders.map(r => r.kind), fish: Pr.fishers.length, peds: cb.Peds.list.length, W: Pr.W.ph, C: Pr.C.ph, S: Pr.S.ph }; });
  console.log('PEOPLE', JSON.stringify(S));
  await step(6);
  await camAt(ev, [831, 2.8, 1009], [826, 3, 1050], 64); await shot('midway');
  await camAt(ev, [822, 2.6, 1030], [806, 2.2, 1031], 64); await shot('booths');
  await camAt(ev, [828, 2.6, 1030], [846, 3.5, 1036], 64); await shot('carousel');
  await camAt(ev, [834, 2.6, 1050], [848, 6, 1060], 64); await shot('swings');
  await camAt(ev, [831.5, 3.0, 1048], [831.5, 16, 1070], 64); await shot('wheel');
  await camAt(ev, [822, 2.5, 1046], [806, 4, 1043], 62); await shot('striker');
  await camAt(ev, [830, 2.4, 1008.5], [808, 2.5, 1012], 62); await shot('stand-corndog');
  await camAt(ev, [831, 2.0, 1080], [831, 4, 1066], 62); await shot('wheel-back');
  // the night
  await setup(21.5)({ ev });
  await step(4);
  await camAt(ev, [831, 3.5, 972], [831, 8, 1030], 60); await shot('promenade-night');
  await camAt(ev, [760, 40, 950], [831, 12, 1050], 50); await shot('aerial-night');
  await camAt(ev, [831, 2.8, 1009], [826, 3, 1050], 64); await shot('midway-night');
  await camAt(ev, [831.5, 3.0, 1045], [831.5, 16, 1070], 64); await shot('wheel-night');
}

// ---------- the functional test: a day out on the pier ----------
export async function pier({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const money = () => ev(() => window.__cb.Money.total());
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e && !e.hidden ? e.textContent : ''; });
  await setup(15.5)({ ev });
  await ev(() => { const cb = window.__cb; cb.Save.d.cash = Math.max(cb.Save.d.cash, 500); cb.Player.health = 60; });
  // ----- the pier itself -----
  const B0 = await ev(() => {
    const cb = window.__cb, P = cb.PIER;
    return { built: cb.PierArt.built, place: !!cb.City.places.funpier, deck: cb.pierDeckY(830, 1040), ramp: cb.pierDeckY(831.5, 995), off: cb.pierDeckY(815, 995) === undefined, ground: cb.groundBase ? null : null,
      sea: cb.City.boxes.filter(b => b.sea).length, blip: cb.Pier.blips().length, moor: cb.CityLife.moorings.every(m => m.x < 800 || m.x > 860), towels: cb.Beach.spots.filter(s => s.x > P.ap.x0 - 2 && s.x < P.ap.x1 + 2).length,
      lamps: P.lamps.length, benches: P.benches.length, wheel: cb.PierArt.gonM.count, horses: cb.PierArt.horseM.count, chairs: cb.PierArt.chairM.count };
  });
  ok('Beacon Pier off the beach by the jetty: the deck out over the water, up a ramp from the promenade, on the map', B0.built && B0.place && B0.deck === 1 && B0.ramp > 0.4 && B0.ramp < 0.8 && B0.off && B0.blip === 1 && B0.wheel === 20 && B0.horses === 18 && B0.chairs === 24, B0);
  ok('the boats moored off the beach moved along, no towels under the way on', B0.moor && B0.towels === 0, { moor: B0.moor, towels: B0.towels });
  // ----- walking out onto it from the promenade -----
  await tp(831.5, 984, 0); await step(1);
  await step(7.5, ['KeyW']);
  const W1 = await ev(() => { const P = window.__cb.Player; return { x: +P.x.toFixed(1), z: +P.z.toFixed(1), y: +P.y.toFixed(2), st: P.state }; });
  ok('walking out from the promenade: up the ramp and onto the deck', W1.z > 1004 && Math.abs(W1.y - 1.0) < 0.12, W1);
  await tp(806, 1062, -Math.PI / 2); await step(1); await step(3, ['KeyW']);
  const W2 = await ev(() => { const P = window.__cb.Player; return { x: +P.x.toFixed(2), y: +P.y.toFixed(2), st: P.state }; });
  ok('the rails keep you on the deck', W2.x > 804.15 && Math.abs(W2.y - 1.0) < 0.1 && W2.st === 'foot', W2);
  // ----- the people -----
  await tp(831.5, 1016, Math.PI); await step(8);
  const C1 = await ev(() => {
    const cb = window.__cb, Pr = cb.Pier, L = cb.PIER.places;
    const atPost = Pr.staff.filter(s => Math.hypot(s.p.x - L[s.role].x, s.p.z - L[s.role].z) < 1.0).length;
    return { staff: Pr.staff.length, atPost, crowd: Pr.crowd.length, sit: Pr.sitters.length, riders: { wheel: Pr.riders.filter(r => r.kind === 'wheel').length, carousel: Pr.riders.filter(r => r.kind === 'carousel').length, swings: Pr.riders.filter(r => r.kind === 'swings').length }, fish: Pr.fishers.length,
      onDeck: Pr.crowd.filter(c => cb.onPier(c.p.x, c.p.z)).length };
  });
  ok('the afternoon: the operators, the booth attendants and the vendors at their posts; a crowd about; riders on the rides; people fishing off the end', C1.staff === 9 && C1.atPost >= 8 && C1.crowd >= 4 && C1.riders.wheel >= 2 && C1.riders.carousel >= 2 && C1.riders.swings >= 2 && C1.fish >= 2, C1);
  // ----- the wheel -----
  await tp(831.5, 1064.6, 0); await step(0.5);
  const pw = await prompt(), m0 = await money();
  await press('KeyE'); await step(1.5);
  const R0 = await ev(() => { const cb = window.__cb, P = cb.Player, Pr = cb.Pier; return { act: cb.Acts && cb.Acts.cur ? cb.Acts.cur.def.name : (window.__cb.Player.state), ride: Pr.ride && Pr.ride.kind, y: +P.y.toFixed(2), k: Pr.ride && Pr.ride.k }; });
  const m1 = await money();
  ok('the Beacon Wheel: $10 to the operator and you step into the car at the platform', /Beacon Wheel/.test(pw) && m0 - m1 === 10 && R0.ride === 'wheel' && R0.y > 1.0 && R0.y < 2.0, { pw, paid: m0 - m1, R0 });
  await step(30);
  const R1 = await ev(() => { const cb = window.__cb, P = cb.Player; return { y: +P.y.toFixed(1), x: +P.x.toFixed(1), z: +P.z.toFixed(1), ph: cb.Pier.W.ph }; });
  await ev(() => { document.getElementById('hud').hidden = true; });
  await shot('wheel-top');
  await ev(() => { document.getElementById('hud').hidden = false; });
  ok('round to the top: thirty metres up over the bay, the wheel stopped there a while', R1.y > 29 && Math.abs(R1.x - 831.5) < 1, R1);
  await step(36);
  const R2 = await ev(() => { const cb = window.__cb, P = cb.Player; return { y: +P.y.toFixed(2), st: P.state, rides: cb.Save.d.pier.rides.wheel, ride: !!cb.Pier.ride, ph: cb.Pier.W.ph }; });
  ok('back down and off at the gate', R2.st === 'foot' && Math.abs(R2.y - 1.0) < 0.15 && R2.rides === 1 && !R2.ride && R2.ph === 'load', R2);
  // ----- the carousel -----
  await tp(836.8, 1036, Math.PI / 2); await step(0.5);
  const pc = await prompt();
  await press('KeyE'); await step(12);
  const K1 = await ev(() => { const cb = window.__cb, P = cb.Player, Pr = cb.Pier, C = cb.PIER.carousel; return { ride: Pr.ride && Pr.ride.kind, w: +Pr.C.w.toFixed(2), r: +Math.hypot(P.x - C.x, P.z - C.z).toFixed(2), y: +P.y.toFixed(2), over: P.anim.over === window.__cb.POSES_horse }; });
  await ev(() => { document.getElementById('hud').hidden = true; });
  await shot('carousel-ride');
  await ev(() => { document.getElementById('hud').hidden = false; });
  const K1b = await ev(() => { const P = window.__cb.Player; return [+P.x.toFixed(2), +P.z.toFixed(2)]; });
  await step(2);
  const K1c = await ev(() => { const P = window.__cb.Player; return [+P.x.toFixed(2), +P.z.toFixed(2)]; });
  ok('the carousel: $5, up on a horse on the outer ring, going round', /carousel/.test(pc) && K1.ride === 'carousel' && K1.w > 0.35 && Math.abs(K1.r - 6.0) < 0.3 && Math.hypot(K1b[0] - K1c[0], K1b[1] - K1c[1]) > 2, { pc, K1, moved: Math.hypot(K1b[0] - K1c[0], K1b[1] - K1c[1]).toFixed(1) });
  await press('KeyE'); await step(2);
  const K2 = await ev(() => { const cb = window.__cb, P = cb.Player; return { st: P.state, y: +P.y.toFixed(2), ride: !!cb.Pier.ride, n: cb.Save.d.pier.rides.carousel, x: +P.x.toFixed(1) }; });
  ok('E gets you off at the gate', K2.st === 'foot' && !K2.ride && Math.abs(K2.y - 1) < 0.15 && K2.n === 1 && K2.x < 837.4, K2);
  // ----- the swings -----
  await tp(838.8, 1058.5, Math.PI / 2); await step(0.5);
  await press('KeyE'); await step(18);
  const S1 = await ev(() => { const cb = window.__cb, P = cb.Player, Pr = cb.Pier, W = cb.PIER.swings; return { ride: Pr.ride && Pr.ride.kind, tilt: +Pr.S.tilt.toFixed(2), lift: +Pr.S.lift.toFixed(1), r: +Math.hypot(P.x - W.x, P.z - W.z).toFixed(1), y: +P.y.toFixed(1) }; });
  await ev(() => { document.getElementById('hud').hidden = true; });
  await shot('swings-ride');
  await camAt(ev, [835, 3, 1045], [848.5, 7, 1058.5], 60); await shot('swings-from-deck');
  await ev(() => { document.getElementById('hud').hidden = false; });
  ok('the Sea Swings: spun up, the chairs out on their chains, the crown up the tower, you with them', S1.ride === 'swings' && S1.tilt > 0.7 && S1.lift > 4 && S1.r > 7 && S1.y > 6, S1);
  await step(40);
  const S2 = await ev(() => { const cb = window.__cb, P = cb.Player; return { st: P.state, y: +P.y.toFixed(2), n: cb.Save.d.pier.rides.swings }; });
  ok('and down again at the end, off at the gate', S2.st === 'foot' && Math.abs(S2.y - 1) < 0.15 && S2.n === 1, S2);
  // ----- the games -----
  const game = async (k, at, vs) => {
    await tp(at[0], at[1], at[2]); await step(0.5);
    const pr = await prompt(), m0 = await money();
    await press('KeyE'); await step(0.6);
    const shown = await ev(() => { const e = document.getElementById('prMeter'); return !!(e && !e.hidden); });
    for (const v of vs) {
      await ev(([v]) => { const G = window.__cb.Pier.game; G.v = v; G.dir = 0; }, [v]);
      await press('KeyE'); await step(k === 'striker' ? 3.2 : 2.9);
    }
    const r = await ev(() => { const cb = window.__cb, Pr = cb.Pier; return { made: Pr.game ? Pr.game.made : null, won: Pr.game ? Pr.game.won : null, prize: Pr.prize, games: cb.Save.d.pier.games }; });
    await step(3);
    const after = await ev(() => { const cb = window.__cb, Pr = cb.Pier; return { prize: Pr.prize, held: cb.PierArt.held.visible, st: cb.Player.state, game: !!Pr.game, wins: cb.Save.d.pier.wins, prizes: Object.assign({}, cb.Save.d.pier.prizes) }; });
    return { pr, paid: m0 - (await money()), shown, r, after };
  };
  const L = await ev(() => { const L = window.__cb.PIER.places; return { rings: [L.rings.x, L.rings.z, L.rings.h], hoops: [L.hoops.x, L.hoops.z, L.hoops.h], striker: [L.striker.x, L.striker.z, L.striker.h] }; });
  const G1 = await game('rings', L.rings, [0.62, 0.2, 0.95]);
  ok('ring toss: $5, the meter, one ring on a bottle wins a little plush crab, carried off under your arm', /Ring toss/.test(G1.pr) && G1.paid === 5 && G1.shown && G1.after.prize === 'small' && G1.after.held && G1.after.st === 'foot' && G1.after.prizes.small === 1, G1);
  const G2 = await game('hoops', L.hoops, [0.55, 0.55, 0.55]);
  ok('hoops: three swishes win the giant bear', /Hoops/.test(G2.pr) && G2.paid === 5 && G2.after.prize === 'large' && G2.after.prizes.large === 1, G2);
  await ev(() => { document.getElementById('hud').hidden = true; });
  await camAt(ev, [815, 2.6, 1036.5], [811.6, 1.6, 1036], 55); await shot('the-bear');
  await ev(() => { document.getElementById('hud').hidden = false; });
  const G3 = await game('hoops', L.hoops, [0.08, 0.95, 0.2]);
  ok('a bad round at hoops: nothing, and the bear still with you', G3.after.prize === 'large' && G3.after.prizes.medium === 0 && G3.after.wins === 2, G3);
  const G4 = await game('striker', L.striker, [0.99]);
  const bell = await ev(() => { const cb = window.__cb; return { lit: cb.Pier.puck ? cb.Pier.puck.rang : null }; });
  ok('the high striker: $3, swing the mallet, the puck to the top, the bell, a plush dolphin', /strength|striker/i.test(G4.pr) && G4.paid === 3 && G4.after.prize === 'medium' && G4.after.prizes.medium === 1, { G4, bell });
  // ----- the food -----
  await tp(812.0, 1012.5, -Math.PI / 2); await step(0.5);
  const pf = await prompt();
  await press('KeyE'); await step(0.3);
  const F1 = await ev(() => { const cb = window.__cb; return { open: cb.HUD.shopOpen, items: (cb.HUD.shopItems || []).map(i => i.name) }; });
  const hp0 = await ev(() => window.__cb.Player.health), mf0 = await money();
  await press('Digit1'); await step(9);
  const F2 = await ev(() => { const cb = window.__cb, P = cb.Player; return { hp: P.health | 0, st: P.state, ate: cb.Save.d.pier.ate }; });
  ok('the corn dog stand: the menu, a corn dog for $6, eaten on the pier', /Corn Dogs/.test(pf) && F1.open && F1.items.length === 3 && mf0 - (await money()) === 6 && F2.hp > hp0 && F2.ate === 1, { pf, F1, hp0, F2 });
  await step(6);
  // ----- the lights at night; closed after midnight -----
  await setup(21.5)({ ev }); await tp(831.5, 1016, Math.PI); await step(5);
  const N1 = await ev(() => { const cb = window.__cb, U = cb.PierArt.U; return { on: +U.uOn.value.toFixed(2), lamp: +(cb.World.lampOn || 0).toFixed(2), mode: U.uMode.value, open: cb.Pier.open() }; });
  ok('at night the lights are on: the wheel\'s light show, the bulbs, the globes; still open', N1.on > 0.8 && N1.open, N1);
  await setup(0.6)({ ev }); await step(4);
  await tp(831.5, 1064.6, 0); await step(1);
  const pz = await prompt(), mz0 = await money();
  await press('KeyE'); await step(0.5);
  const Z1 = await ev(() => { const cb = window.__cb, Pr = cb.Pier; return { ride: !!Pr.ride, W: Pr.W.ph, open: Pr.open() }; });
  ok('after midnight: closed, the wheel stopped, no rides', /Closed/.test(pz) && !Z1.ride && !Z1.open && mz0 === (await money()), { pz, Z1 });
  // ----- going home with your prize -----
  await setup(16)({ ev });
  await tp(700, 975, 0); await step(1.5);
  const H1 = await ev(() => { const cb = window.__cb; return { prize: cb.Pier.prize, held: cb.PierArt.held.visible, prizes: cb.Save.d.pier.prizes }; });
  ok('off the pier, the prize goes home with you and the save keeps the count', !H1.prize && !H1.held && H1.prizes.small === 1 && H1.prizes.large === 1 && H1.prizes.medium === 1, H1);
  const errs = await ev(() => (window.__errs || []).length);
  console.log(`PIER ${checks.filter(c => c[1]).length}/${checks.length} passed`, errs ? `errors ${errs}` : '');
}

// (a look at the rides from the inside: the wheel's car at the top from beside it, the boards round the carousel)
export async function pierride({ ev, shot, step, press, tp }) {
  await setup(15.5)({ ev });
  await ev(() => { const cb = window.__cb; cb.Save.d.cash = Math.max(cb.Save.d.cash, 500); });
  await tp(831.5, 1064.6, 0); await step(0.5); await press('KeyE'); await step(31);
  const P = await ev(() => { const cb = window.__cb, P = cb.Player; return { x: P.x, y: P.y, z: P.z, h: P.h, st: P.state, vis: cb.Humans && cb.Humans.list ? null : null, cam: [cb.camera.position.x, cb.camera.position.y, cb.camera.position.z] }; });
  console.log('TOP', JSON.stringify(P));
  await ev(() => { document.getElementById('hud').hidden = true; });
  await shot('top-own');
  await camAt(ev, [P.x + 3.5, P.y + 1.8, P.z + 2.5], [P.x, P.y + 1.0, P.z], 55); await shot('top-side');
  await camAt(ev, [P.x, P.y + 1.3, P.z + 0.1], [P.x, P.y + 0.6, P.z - 30], 70); await shot('top-pov');
  await press('KeyE'); await step(2);
  await camAt(ev, [836, 4.5, 1030], [846, 5.2, 1036], 60); await shot('carousel-out');
  await camAt(ev, [846, 2.6, 1036.5], [838, 5.0, 1036], 70); await shot('carousel-in');
  await camAt(ev, [838, 6, 1052], [848.5, 6.0, 1058.5], 60); await shot('swings-band');
}

// how much the pier costs a frame (the crowd, the rides, the lights)
export async function pierprof({ ev, step, tp }) {
  await setup(20.5)({ ev });
  const mods = ['Peds', 'Vehicles', 'Traffic', 'HUD', 'Pier', 'PierArt', 'Beach', 'Hotel', 'Player', 'CityLife', 'Brain'];
  const prof = (label) => ev(([mods, label]) => {
    const cb = window.__cb, T = {}, saved = [];
    for (const m of mods) { const o = cb[m]; if (!o || typeof o.update !== 'function') continue; const f = o.update; saved.push([o, f]); T[m] = 0; o.update = function (...a) { const t0 = performance.now(); const r = f.apply(this, a); T[m] += performance.now() - t0; return r; }; }
    let tot = 0; const n = 150;
    for (let i = 0; i < n; i++) { const t0 = performance.now(); cb.Game.frame(1 / 30); tot += performance.now() - t0; }
    for (const [o, f] of saved) o.update = f;
    let d = 0; for (let i = 0; i < 3; i++) { const t0 = performance.now(); cb.draw(); d += performance.now() - t0; }
    return { label, frameMs: +(tot / n).toFixed(2), drawMs: +(d / 3).toFixed(0), calls: cb.renderer.info.render.calls, tris: cb.renderer.info.render.triangles, peds: cb.Peds.list.length, pier: cb.Pier.crowd.length + cb.Pier.riders.length + cb.Pier.staff.length + cb.Pier.sitters.length + cb.Pier.fishers.length, top: Object.entries(T).map(([k, v]) => [k, +(v / n).toFixed(2)]).sort((a, b) => b[1] - a[1]).slice(0, 6) };
  }, [mods, label]);
  await tp(831.5, 1016, Math.PI); await step(10);
  console.log('PROF', JSON.stringify(await prof('midway')));
  await tp(831.5, 975, 0); await step(5);
  console.log('PROF', JSON.stringify(await prof('promenade')));
  await tp(760, 960, 0); await step(5);
  console.log('PROF', JSON.stringify(await prof('hotel front')));
  await tp(300, 300, 0); await step(5);
  console.log('PROF', JSON.stringify(await prof('away')));
}

// ---------- the look: day, dusk and night ----------
export async function pierlook({ ev, shot, step, tp }) {
  await setup(15.0)({ ev });
  await ev(() => { document.getElementById('hud').hidden = true; });
  await tp(831.5, 1016, Math.PI); await step(14);
  await camAt(ev, [831.5, 3.2, 970], [831.5, 7, 1030], 58); await shot('promenade');
  await camAt(ev, [775, 55, 975], [833, 6, 1048], 48); await shot('aerial');
  await camAt(ev, [826, 2.4, 1012], [827, 3.2, 1050], 66); await shot('midway');
  await camAt(ev, [817.5, 2.3, 1031], [808, 2.0, 1031], 62); await shot('booths');
  await ev(() => { const P = window.__cb.Pier; P.C.ph = 'run'; P.C.t = 10; P.S.ph = 'run'; P.S.t = 14; }); await step(2);
  await camAt(ev, [834.5, 2.6, 1031], [846, 3.0, 1036], 60); await shot('carousel');
  await camAt(ev, [833, 2.5, 1047], [848.5, 7.5, 1058.5], 60); await shot('swings');
  await camAt(ev, [826, 2.0, 1052], [831.5, 17, 1070], 66); await shot('wheel-up');
  await camAt(ev, [812.5, 2.4, 1012.6], [807, 2.4, 1012.5], 62); await shot('stand');
  await camAt(ev, [828, 2.4, 1081], [858, 2.0, 1083], 60); await shot('end-of-the-pier');
  // dusk: from the top of the wheel, and the lights coming on
  await setup(19.3)({ ev }); await step(3);
  const G = await ev(() => { const cb = window.__cb, A = cb.PierArt; let best = 0; for (let k = 0; k < 20; k++) if (A.gondola(k).y > A.gondola(best).y) best = k; const g = A.gondola(best); return [g.x, g.y, g.z]; });
  await camAt(ev, [G[0], G[1] - 0.9, G[2] + 0.6], [G[0] - 20, G[1] - 14, G[2] - 60], 66); await shot('wheel-top-dusk');
  await camAt(ev, [800, 1.6, 1001], [831, 10, 1050], 58); await shot('beach-dusk');
  // the night
  await setup(21.6)({ ev }); await step(4);
  await camAt(ev, [831.5, 3.2, 970], [831.5, 8, 1030], 58); await shot('promenade-night');
  await camAt(ev, [826, 2.4, 1012], [827, 4.5, 1050], 66); await shot('midway-night');
  await camAt(ev, [834.5, 2.6, 1031], [846, 3.0, 1036], 60); await shot('carousel-night');
  await camAt(ev, [826, 2.0, 1052], [831.5, 17, 1070], 66); await shot('wheel-night');
  await camAt(ev, [775, 55, 975], [833, 8, 1048], 48); await shot('aerial-night');
  await camAt(ev, [767, 42.5, 942.5], [831, 12, 1060], 62); await shot('from-your-balcony');
  await camAt(ev, [905, 6, 1050], [831.5, 14, 1060], 55); await shot('from-the-jetty');
}
