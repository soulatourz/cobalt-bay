// ---------- V69: a day at the beach ----------
// node test/play.mjs beach
// Lying out on a towel on Sandline beach (the towel, the pose, the clock running on, getting up), and a jet ski
// rented at the hut: the hut and its skis in the shallows, paying, riding it out on the water, bringing it back,
// and being late with it.
export async function beach({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    P.place(360, cb.BEACHDAY.hut.z + 4, Math.PI); cb.CameraRig.yaw = 0.6;
  });
  await step(1.5);
  const p1 = await ev(() => document.getElementById('prompt').textContent);
  ok('on the sand: lie in the sun', /Lie in the sun/.test(p1), p1);
  const h0 = await ev(() => { const cb = window.__cb; cb.Meals.interact(); return cb.Time.hour; });
  await step(10);
  const l1 = await ev(() => { const cb = window.__cb, B = cb.Beachday; return { act: !!cb.Acts.cur, kind: cb.Meals.seat && cb.Meals.seat.kind, towel: !!(B.towelMesh && B.towelMesh.visible), hour: +cb.Time.hour.toFixed(2), state: cb.Player.state }; });
  ok('down on a towel, and the afternoon goes by (an hour in ten seconds)', l1.act && l1.kind === 'towel' && l1.towel && l1.hour - h0 > 0.9 && l1.hour - h0 < 1.6, Object.assign({ h0 }, l1));
  await shot('sunbathing');
  await ev(() => { window.__cb.Acts.skip ? window.__cb.Acts.skip() : null; });
  await step(2);
  const l2 = await ev(() => { const cb = window.__cb, B = cb.Beachday; return { act: !!cb.Acts.cur, towel: !!(B.towelMesh && B.towelMesh.visible), state: cb.Player.state }; });
  ok('E: up again, the towel picked up', !l2.act && !l2.towel && l2.state === 'foot', l2);
  // ---------- beach volleyball ----------
  await ev(() => { const cb = window.__cb; cb.Time.hour = 13; cb.Player.place(cb.VB.x - 4, cb.VB.z + cb.VB.hw + 3, Math.PI / 2); cb.CameraRig.yaw = -Math.PI / 2 - 0.4; window.__vbTouches = 0; const t0 = cb.Volley.touch.bind(cb.Volley); cb.Volley.touch = (w, x, z) => { window.__vbTouches++; if (w === cb.Player) window.__vbMine = (window.__vbMine || 0) + 1; return t0(w, x, z); }; });
  await step(2);
  const v0 = await ev(() => { const V = window.__cb.Volley; return { built: V.built, peds: V.peds.length, game: !!V.game }; });
  ok('the court in the daytime: four playing two on two', v0.built && v0.peds === 4 && v0.game, v0);
  await step(20);
  const v1 = await ev(() => { const V = window.__cb.Volley; return { touches: window.__vbTouches, score: V.game ? [V.game.a, V.game.b] : null, ball: !!V.ball }; });
  ok('they play: serves, passes, sets and hits, and points', v1.touches >= 4 && v1.score && v1.score[0] + v1.score[1] >= 1, v1);
  await shot('volleyball');
  // you join: onto the court, E
  await ev(() => { const cb = window.__cb; cb.Player.place(cb.VB.x - 4, cb.VB.z, Math.PI / 2); });
  await step(0.5);
  const j0 = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => { window.__cb.Volley.interact(); });
  await step(0.5);
  const j1 = await ev(() => { const V = window.__cb.Volley; return { me: V.me, out: V.peds.filter(p => p.vb.out).length, mission: document.getElementById('mTitle').textContent }; });
  ok('on the court: "Join the game", and you\'re in (one of the near side steps out)', /Join the game/.test(j0) && j1.me && j1.out === 1 && /volleyball/i.test(j1.mission), [j0, j1]);
  // you play: to the ring when it's yours, E when it's in reach (put there, as a quick player would be)
  const myPlays = await ev(async () => {
    const cb = window.__cb, V = cb.Volley, P = cb.Player;
    let n = 0;
    for (let f = 0; f < 30 * 40; f++) {
      if (V.ring.visible) { const r = V.ring.position, cl = (v) => Math.max(-0.18, Math.min(0.18, v)); P.x += cl(r.x - P.x); P.z += cl(r.z - P.z); }
      if (V.inReach()) { if (V.interact()) n++; }
      cb.Game.frame(1 / 30);
      if (!V.me) break;
    }
    return { n, mine: window.__vbMine || 0, score: [V.game.a, V.game.b], me: V.me };
  });
  ok('your ball: the ring shows where, E plays it (a few touches in 40 s), and the score goes on', myPlays.mine >= 2 && myPlays.me && myPlays.score[0] + myPlays.score[1] >= 1, myPlays);
  await shot('volleyball-you');
  await ev(() => { const cb = window.__cb; cb.Player.place(cb.VB.x - 4, cb.VB.z + cb.VB.hw + 6, 0); });
  await step(0.5);
  const j2 = await ev(() => { const V = window.__cb.Volley; return { me: V.me, out: V.peds.filter(p => p.vb.out).length }; });
  ok('off the court: you\'ve left the game, and your place is filled again', !j2.me && j2.out === 0, j2);
  // the jet ski hut
  await ev(() => { const cb = window.__cb, A = cb.Beachday.askAt; cb.Player.place(A.x, A.z, Math.PI); cb.CameraRig.yaw = 0.3; });
  await step(1.5);
  const r0 = await ev(() => { const cb = window.__cb, B = cb.Beachday; return { built: B.built, skis: B.skis.map(v => ({ t: v.type, x: +v.x.toFixed(1), z: +v.z.toFixed(1), water: v.inWater })), staff: !!B.staff, prompt: document.getElementById('prompt').textContent }; });
  ok('the hut: three jet skis in the shallows, someone at the counter, the offer', r0.built && r0.skis.length === 3 && r0.skis.every(s => s.t === 'jetski') && r0.staff && /Rent a jet ski/.test(r0.prompt), r0);
  await shot('hut');
  const c0 = await ev(() => window.__cb.Save.d.cash);
  await ev(() => { window.__cb.Beachday.interact(); });
  await step(1.2);
  const r1 = await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; return { cash: cb.Save.d.cash, on: v ? v.type : null, rent: !!cb.Beachday.rent }; });
  ok('E: $60, and you\'re on one', r1.cash === c0 - 60 && r1.on === 'jetski' && r1.rent, r1);
  await step(6, ['KeyW']);
  const r2 = await ev(() => { const v = window.__cb.Player.vehicle; return { sp: +v.speed.toFixed(1), water: v.inWater, y: +v.y.toFixed(2), z: +v.z.toFixed(1) }; });
  ok('out on the water: quick, afloat', r2.sp > 10 && r2.water === 1 && r2.z > 1030, r2);
  await step(2, ['KeyW', 'KeyA']);
  await shot('jetski');
  // back in, time's up: handed back
  await ev(() => { const cb = window.__cb, R = cb.Beachday.rent, v = R.v; v.x = R.home.x + 3; v.z = R.home.z + 4; v.vx = v.vz = 0; R.left = 0; R.out = true; });
  await step(1.5);
  const r3 = await ev(() => { const cb = window.__cb, v = cb.Beachday.skis[0]; return { rent: !!cb.Beachday.rent, on: cb.Player.vehicle ? cb.Player.vehicle.type : null, cash: cb.Save.d.cash }; });
  ok('brought back in when the time\'s up: handed back, no charge', !r3.rent && !r3.on && r3.cash === c0 - 60, r3);
  // late
  await ev(() => { const cb = window.__cb, A = cb.Beachday.askAt; cb.Player.place(A.x, A.z, Math.PI); });
  await step(2.5);
  await ev(() => { window.__cb.Beachday.interact(); });
  await step(1.2);
  await ev(() => { const cb = window.__cb, R = cb.Beachday.rent, v = R.v; v.x = R.home.x + 150; v.z = R.home.z + 60; R.left = 0; R.over = 89; });
  await step(2);
  const r4 = await ev(() => { const cb = window.__cb; return { rent: !!cb.Beachday.rent, on: cb.Player.vehicle ? cb.Player.vehicle.type : null, cash: cb.Save.d.cash }; });
  // (you ride it into the shallows along the beach and get off there, and look away: it's fetched)
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; v.x = 470; v.z = 1011; v.vx = v.vz = 0; });
  await step(0.5);
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); cb.Player.place(470, 1000, Math.PI); cb.CameraRig.yaw = 0; });
  await step(1);
  const r5 = await ev(() => { const cb = window.__cb, v = cb.Beachday.skis.find(s => !s.removed && cb.Player.vehicle !== s && Math.hypot(s.x - 604, s.z - 1017) > 30); return { far: !!v, back: !cb.Beachday.back }; });
  ok('late with it: the $200 deposit gone; once you\'re off it, it\'s fetched back', !r4.rent && r4.cash === c0 - 60 - 60 - 200 && r5.back && !r5.far, [r4, r5]);
  // after hours
  await ev(() => { const cb = window.__cb, A = cb.Beachday.askAt; cb.Time.hour = 21; cb.Player.place(A.x, A.z, Math.PI); });
  await step(1);
  const p5 = await ev(() => document.getElementById('prompt').textContent);
  ok('after seven: closed', /open 9 till 7/.test(p5), p5);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
