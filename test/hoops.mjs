// ---------- V72: pickup basketball on the neighbourhood courts ----------
// node test/play.mjs hoops
// Four playing two on two on a half court (passes, shots, points), joining, your shot and your pass, calling for
// it, leaving, and nobody there at night.
export async function hoops({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const c = await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 16; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const C = cb.City.courts[0]; if (!C) return null;
    const cx = (C.x0 + C.x1) / 2, cz = (C.z0 + C.z1) / 2;
    P.place(C.x1 + 3, cz + 6, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2 - 0.5; cb.CameraRig.pitch = 0.2;
    window.__hp = { shots: 0, makes: 0, passes: 0, steals: 0, rebounds: 0, rim: 0, board: 0, drives: 0, legs: 0, backs: 0, jumps: 0 };
    const H = cb.Hoops, r0 = H.release.bind(H), p0 = H.pass.bind(H), s0 = H.scored.bind(H), g0 = H.gain.bind(H), c0 = H.clank.bind(H), b0 = H.board.bind(H), d0 = H.startDrive.bind(H), j0 = H.jump.bind(H);
    H.release = (p) => { window.__hp.shots++; return r0(p); };
    H.pass = (a, b) => { window.__hp.passes++; return p0(a, b); };
    H.scored = (t, pts, w) => { window.__hp.makes++; return s0(t, pts, w); };
    H.gain = (p, how) => { if (how === 'steal') window.__hp.steals++; if (how === 'rebound') window.__hp.rebounds++; return g0(p, how); };
    H.clank = (k) => { window.__hp.rim++; return c0(k); };
    H.board = (k) => { window.__hp.board++; return b0(k); };
    H.startDrive = (p) => { window.__hp.drives++; return d0(p); };
    H.jump = (p, v) => { window.__hp.jumps++; return j0(p, v); };
    // (are the legs going the way they move? sample it)
    window.__hpLeg = setInterval(() => { for (const q of H.peds) { if (!q.hp || q.hp.out) continue; const sp = Math.hypot(q.hp.vx, q.hp.vz); if (sp > 1) { if (Math.abs(q.anim.legYaw || 0) > 0.2) window.__hp.legs++; if (q.anim.back) window.__hp.backs++; } } }, 200);
    return { n: cb.City.courts.length, cx, cz };
  });
  ok('the city has courts', c && c.n > 0, c);
  if (!c) { console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length); return; }
  await step(3);
  const g0 = await ev(() => { const H = window.__cb.Hoops; return { court: !!H.court, peds: H.peds.length, ball: !!H.ball }; });
  ok('four of them on the nearest court in the afternoon, with a ball', g0.court && g0.peds === 4 && g0.ball, g0);
  // the hoop up close: rim, net, board
  await ev(() => { const cb = window.__cb, G = cb.Hoops.court; cb.Player.place(G.rim.x + 2.5, G.rim.z - 4.5, 0); cb.CameraRig.yaw = Math.atan2(cb.Player.x - G.rim.x, cb.Player.z - G.rim.z); cb.CameraRig.pitch = -0.15; });
  await step(1);
  await shot('hoop-closeup');
  await ev(() => { const cb = window.__cb, C = cb.City.courts[0], cz = (C.z0 + C.z1) / 2; cb.Player.place(C.x1 + 3, cz + 6, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2 - 0.5; cb.CameraRig.pitch = 0.2; });
  await step(12);
  await shot('hoops-play-1');
  await step(0.6);
  await shot('hoops-play-2');
  await step(0.6);
  await shot('hoops-play-3');
  await step(50);
  const g1 = await ev(() => { const H = window.__cb.Hoops; return Object.assign({ score: H.game ? H.game.s.slice() : null }, window.__hp); });
  ok('they play: passes, drives, shots, baskets', g1.passes >= 3 && g1.drives >= 2 && g1.shots >= 5 && g1.makes >= 2, g1);
  ok('the defence: steals and picked-off passes, contests (jumps)', g1.steals >= 1 && g1.jumps >= 4, g1);
  ok('the ball off the rim and the board; rebounds fought for', g1.rim >= 2 && g1.rebounds >= 1, g1);
  ok('running right: the legs go the way they move, backpedalling on defence', g1.legs >= 10 && g1.backs >= 2, g1);
  await shot('hoops');
  // join
  await ev(() => { const cb = window.__cb, G = cb.Hoops.court; cb.Player.place(G.cx + 2, G.cz + 3, 0); cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.25; });
  await step(0.6);
  const j0 = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => { window.__cb.Hoops.interact(); });
  await step(0.5);
  const j1 = await ev(() => { const H = window.__cb.Hoops; return { me: H.me, out: H.peds.filter(p => p.hp.out).length, title: document.getElementById('mTitle').textContent }; });
  ok('on the half court: "Join the game", and you\'re in (one of them steps off)', /Join the game/.test(j0) && j1.me && j1.out === 1 && /basketball/i.test(j1.title), [j0, j1]);
  // the ball to you, a shot
  await ev(() => { const cb = window.__cb, H = cb.Hoops, G = H.court; cb.Player.place(G.rim.x + 1, G.rim.z - 3.5, 0); H.gain(cb.Player); H.game.clear = true; H.game.wait = 3; });
  await step(0.3);
  const s0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, shots: window.__hp.shots }));
  await ev(() => { window.__cb.Hoops.interact(); });
  await step(0.3);
  await shot('you-shoot');
  await step(1.5);
  const s1 = await ev(() => ({ shots: window.__hp.shots, state: window.__cb.Hoops.ball.state }));
  ok('with the ball: "Shoot", E, and it\'s up', /Shoot/.test(s0.prompt) && s1.shots === s0.shots + 1, [s0, s1]);
  // a pass
  await ev(() => { const cb = window.__cb, H = cb.Hoops; H.gain(cb.Player); H.game.clear = true; });
  const p0 = await ev(() => window.__hp.passes);
  await step(0.3, ['KeyT']);
  await step(1.2);
  const p1 = await ev(() => { const H = window.__cb.Hoops; return { passes: window.__hp.passes, owner: H.ball.owner === window.__cb.Player ? 'you' : H.ball.owner ? 'npc' : null }; });
  ok('T passes to your teammate', p1.passes === p0 + 1, p1);
  // calling for it
  await ev(() => { const cb = window.__cb, H = cb.Hoops, mate = H.players().find(q => q !== cb.Player && H.teamOf(q) === H.team); H.gain(mate); H.game.wait = 5; cb.Player.place(mate.x + 3, mate.z, 0); });
  await step(0.3);
  const k0 = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => { window.__cb.Hoops.interact(); });
  await step(1.4);
  const k1 = await ev(() => { const H = window.__cb.Hoops; return H.ball.owner === window.__cb.Player; });
  ok('E calls for it, and your teammate gives it to you', /Call for it/.test(k0) && k1, [k0, k1]);
  // off the court
  await ev(() => { const cb = window.__cb, G = cb.Hoops.court; cb.Player.place(G.half.x1 + 6, G.cz, 0); });
  await step(1);
  const l0 = await ev(() => { const H = window.__cb.Hoops; return { me: H.me, out: H.peds.filter(p => p.hp.out).length }; });
  ok('walk off the court: you\'ve left, and they play on four', !l0.me && l0.out === 0, l0);
  // at night
  await ev(() => { window.__cb.Time.hour = 22.5; });
  await step(2);
  const n0 = await ev(() => ({ court: !!window.__cb.Hoops.court }));
  ok('late at night: nobody playing', !n0.court, n0);
  await ev(() => clearInterval(window.__hpLeg));
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
