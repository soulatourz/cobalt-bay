// ---------- V70: a concert at Eastgate Stadium ----------
// node test/play.mjs concert
// A Monday night: the stage up, the board and the map, the doors and the fans coming in, no ticket no way in (and
// backstage closed), a ticket, a T-shirt and a beer outside, the support act, the headliner walking on and playing
// (the lights, the screens, the crowd, the band in their places with their instruments), watching it like the
// film, the clock slowed for the music, the slow one with the phones up, the encore break, confetti, a souvenir at
// the barrier, the fireworks, the house lights and everyone out; and nothing of it the next game night.
export async function concert({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  // the hour for a moment of the evening: segment kind (and song number), how far into it
  const hourAt = (kind, k, u) => `(() => { const s = window.__cb.GIG_SEGS.find(s => s.kind === '${kind}' && (${k} < 0 || s.k === ${k}) && (s.who === 'head' || '${kind}' === 'doors' || '${kind}' === 'change' || '${kind}' === 'after' || ${k} < -1)); return 19 + (s.a + (s.b - s.a) * ${u}) / 60; })()`;
  const setHour = async (kind, k, u) => ev(new Function(`window.__cb.Time.hour = ${hourAt(kind, k, u)};`));
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.day = 7; cb.Time.hour = 18.5;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const S = cb.STADIUM; P.place(S.cx + 3, S.cz + S.in.hz + S.depth + 9, Math.PI); cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.12;
  });
  await step(2);
  const a0 = await ev(() => { const cb = window.__cb, C = cb.Concert; return { day: C.isDay(), built: C.built, head: C.head().name, sup: C.support().name, board: cb.Match.boardKey, blip: cb.Match.blips()[0].desc, deck: C.boxes[0].h > 0 }; });
  ok('a Monday: the stage up for tonight, the board and the map say who\'s playing', a0.day && a0.built && a0.deck && /gig\|/.test(a0.board) && /Live tonight|Tonight/.test(a0.blip), a0);
  await shot('outside-before');
  // ---------- the doors ----------
  await setHour('doors', -1, 0.5);
  await step(6);
  const d0 = await ev(() => { const cb = window.__cb, C = cb.Concert; return { fans: C.fans.length, fill: +C.crowdU.uFill.value.toFixed(2), stands: +cb.Match.crowdU.uFill.value.toFixed(2), flood: C.flood, prompt: document.getElementById('prompt').textContent }; });
  ok('doors at seven: fans on their way in, the floor and the stands filling, the floodlights on', d0.fans > 0 && d0.fill > 0.2 && d0.stands > 0.15 && d0.flood > 0.4, d0);
  // no ticket: back out of the tunnel
  await ev(() => { const cb = window.__cb, S = cb.STADIUM; cb.Player.place(S.cx, S.cz + S.in.hz + 8, Math.PI); });
  await step(0.5);
  const g0 = await ev(() => { const cb = window.__cb, S = cb.STADIUM; return { z: +(cb.Player.z - S.cz).toFixed(1), outside: cb.Player.z > S.cz + S.in.hz + S.depth }; });
  ok('into the tunnel without a ticket: the stewards turn you back', g0.outside, g0);
  // the gate: a ticket
  await ev(() => { const cb = window.__cb, S = cb.STADIUM; cb.Player.place(S.cx, S.cz + S.in.hz + S.depth + 2.5, Math.PI); });
  await step(0.6);
  const t0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }));
  await ev(() => { window.__cb.Concert.interact(); });
  const t1 = await ev(() => ({ cash: window.__cb.Save.d.cash, has: window.__cb.Concert.hasTicket() }));
  ok('at the gate: "Buy a ticket" for tonight, $85', /Buy a ticket/.test(t0.prompt) && t1.has && t1.cash === t0.cash - 85, [t0, t1]);
  // backstage stays shut
  await ev(() => { const cb = window.__cb, S = cb.STADIUM; cb.Player.place(S.cx - S.in.hx - 8, S.cz, Math.PI / 2); });
  await step(0.5);
  const w0 = await ev(() => { const cb = window.__cb, S = cb.STADIUM; return { x: +(cb.Player.x - S.cx).toFixed(1), out: cb.Player.x < S.cx - S.in.hx - S.depth }; });
  ok('the west tunnel, behind the stage: crew only, even with a ticket', w0.out, w0);
  // the merch stand and the bar
  await ev(() => { const cb = window.__cb, M = cb.GIG.merch; cb.Player.place(M.x, M.z + 1.2, Math.PI); cb.CameraRig.yaw = 0; cb.CameraRig.pitch = 0.15; });
  await step(0.6);
  const m0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }));
  await ev(() => { window.__cb.Concert.interact(); });
  await step(0.5);
  const m1 = await ev(() => { const cb = window.__cb; return { cash: cb.Save.d.cash, shirt: cb.Player.look.shirt, tee: cb.Concert.head().tee, outfit: cb.Save.d.home.outfit, tees: cb.Save.d.gigs && cb.Save.d.gigs.tees }; });
  ok('the merch stand: the tour T-shirt ($35), and you\'re wearing it', /tour T-shirt/.test(m0.prompt) && m1.cash === m0.cash - 35 && m1.shirt === m1.tee && m1.outfit === 'mine', [m0.prompt, m1]);
  await shot('merch');
  await ev(() => { const cb = window.__cb, B = cb.GIG.bar; cb.Player.place(B.x, B.z + 1.2, Math.PI); });
  await step(0.6);
  const b0 = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => { window.__cb.Concert.interact(); });
  const b1 = await ev(() => ({ tipsy: window.__cb.Player.tipsy || 0 }));
  ok('the bar: a beer', /beer/.test(b0) && b1.tipsy > 0.2, [b0, b1]);
  await ev(() => { window.__cb.Player.tipsy = 0; });
  // ---------- the support act ----------
  await ev(() => { const cb = window.__cb, s = cb.GIG_SEGS.find(s => s.kind === 'song' && s.who === 'sup' && s.k === 1); cb.Time.hour = 19 + (s.a + 4) / 60; const S = cb.STADIUM; cb.Player.place(S.cx - 8, S.cz + 4, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2; cb.CameraRig.pitch = 0.08; });
  await step(14);
  const s0 = await ev(() => { const cb = window.__cb, C = cb.Concert; return { who: C.bandWho, band: C.band.length, onStage: C.band.filter(p => Math.abs(p.y - C.top) < 0.35 || Math.abs(p.y - C.top - 0.6) < 0.35).length, slow: cb.Time.slow, song: (C.songOf(C.at()) || {}).title }; });
  ok('eight o\'clock: the support act, three of them, playing their songs; the clock slows for the music in the bowl', s0.who === 'sup' && s0.band === 3 && s0.onStage === 3 && s0.slow === 0.2 && !!s0.song, s0);
  await shot('support');
  // ---------- the headliner ----------
  await setHour('intro', -2, 0.9);
  await step(1);
  await setHour('song', 0, 0.68);
  await step(14);
  const h0 = await ev(() => {
    const cb = window.__cb, C = cb.Concert, St = cb.GIG.stage;
    const placed = C.band.map(p => ({ r: p.gig.role, d: +Math.hypot(p.x - p.gig.slot.x, p.z - p.gig.slot.z).toFixed(2), y: +(p.y - C.top).toFixed(2), onDeck: p.x > St.x0 && p.x < St.x1 }));
    return { who: C.bandWho, placed, gtr: C.gtrMesh.visible, beams: C.fix.filter(f => f.beam.visible).length, flood: C.flood, wall: +C.wallU.uOn.value.toFixed(2), fill: C.crowdU.uFill.value, jump: +C.crowdU.uJump.value.toFixed(2), hands: +C.crowdU.uHands.value.toFixed(2), wash: Math.round(C.wash.intensity), cam: cb.GigCam.on, sec: C.section(C.at().u) };
  });
  ok('nine o\'clock: the headliner on stage, each at their place (the drummer up on the riser), the guitars on', h0.who === 'head' && h0.placed.length >= 4 && h0.placed.every(p => p.d < 0.6 && p.onDeck) && h0.gtr, h0.placed);
  console.log('WASHPROBE', JSON.stringify(await ev(() => { const C = window.__cb.Concert, V = window.__cb.Vehicles; return { same: C.wash === V.spot, i: C.wash.intensity, inScene: !!C.wash.parent, e: C.energy }; })));
  ok('the show: the floodlights down, the lights on the trusses moving, the wall lit, a full floor jumping with their hands up in the chorus, the band lit, the big screens on the camera', h0.flood < 0.1 && h0.beams >= 10 && h0.wall > 0.8 && h0.fill > 1 && h0.jump > 0.5 && h0.hands > 0.4 && h0.wash > 1000 && h0.cam, h0);
  await shot('show-floor');
  // flames on the big chorus
  const f0 = await ev(() => ({ pyro: window.__cb.Concert.pyroT || 0, done: window.__cb.Concert.pyroDone }));
  ok('flames along the front of the stage on the big chorus', f0.done, f0);
  // the view from the back, by the sound desk
  await ev(() => { const cb = window.__cb, S = cb.STADIUM; cb.Player.place(S.cx + 14, S.cz - 6, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2 + 0.15; cb.CameraRig.pitch = 0.05; });
  await step(1.5);
  await shot('show-back');
  // watching it like the film
  await ev(() => { const cb = window.__cb, S = cb.STADIUM; cb.Player.place(S.cx - 14, S.cz + 2, -Math.PI / 2); });
  await step(0.6);
  const v0 = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => { const C = window.__cb.Concert; C.interact(); C.shot = 0; C.shotT = 4; C.camInit = false; });
  await step(1.2);
  const v1 = await ev(() => { const cb = window.__cb, C = cb.Concert, s = C.band.find(p => p.gig.role === 'sing'); return { watching: C.watching, dancing: cb.Player.dancing, camToSinger: +Math.hypot(cb.camera.position.x - s.x, cb.camera.position.z - s.z).toFixed(1) }; });
  ok('on the floor, E: watch the show (the camera on the singer, you dancing)', /Watch the show/.test(v0) && v1.watching && v1.dancing && v1.camToSinger < 5, [v0, v1]);
  await shot('watch-singer');
  for (const [n, name] of [[2, 'watch-drums'], [3, 'watch-crowd'], [5, 'watch-wide']]) {
    await ev((n) => { const C = window.__cb.Concert; C.shot = n; C.shotT = 4; C.camInit = false; }, n);
    await step(0.8);
    await shot(name);
  }
  await step(0.3, ['KeyW']);
  const v2 = await ev(() => ({ watching: window.__cb.Concert.watching, dancing: window.__cb.Player.dancing }));
  ok('a step away: back to your own camera', !v2.watching && !v2.dancing, v2);
  // the clock, slowed for the music in the bowl and not outside
  const clk = await ev(async () => {
    const cb = window.__cb, S = cb.STADIUM;
    cb.Time.speed = 1 / 60;
    const h0 = cb.Time.hour; for (let i = 0; i < 90; i++) cb.Game.frame(1 / 30); const inside = cb.Time.hour - h0;
    cb.Player.place(S.cx, S.cz + S.in.hz + S.depth + 30, 0);
    const h1 = cb.Time.hour; for (let i = 0; i < 90; i++) cb.Game.frame(1 / 30); const outside = cb.Time.hour - h1;
    cb.Time.speed = 0;
    return { inside: +(inside * 60).toFixed(3), outside: +(outside * 60).toFixed(3) };
  });
  ok('the evening goes by slower for you in the bowl while the band plays (game minutes in 3 s)', clk.inside > 0.4 && clk.inside < 0.8 && clk.outside > 2.5, clk);
  // the slow one: phones up
  await ev(() => { const cb = window.__cb, S = cb.STADIUM; cb.Player.place(S.cx - 4, S.cz - 3, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2; cb.CameraRig.pitch = 0.05; });
  await setHour('song', 5, 0.4);
  await step(4);
  const p0 = await ev(() => { const C = window.__cb.Concert, S = C.songOf(C.at()); return { ballad: S && S.ballad, phones: +C.crowdU.uPhones.value.toFixed(2), jump: +C.crowdU.uJump.value.toFixed(2) }; });
  ok('the slow one: the phone lights up all over the floor, nobody jumping', p0.ballad && p0.phones > 0.5 && p0.jump < 0.1, p0);
  await shot('ballad');
  // the encore break
  await setHour('off', -2, 0.4);
  await step(12);
  const e0 = await ev(() => { const C = window.__cb.Concert; return { back: C.band.filter(p => Math.hypot(p.x - C.backAt.x, p.z - C.backAt.z) < 6).length, n: C.band.length, wall: +C.wallU.uOn.value.toFixed(2) }; });
  ok('after the eighth song: off to the wings, the stage dark, the phones up for more', e0.back === e0.n && e0.n > 0 && e0.wall < 0.2, e0);
  // the last song: confetti
  await setHour('song', 9, 0.4);
  await step(1.5);
  const c0 = await ev(() => ({ conf: window.__cb.Concert.confT || 0, done: window.__cb.Concert.confDone }));
  ok('the last song\'s chorus: confetti over the floor', c0.done, c0);
  await step(1);
  await shot('confetti');
  // the end: at the barrier, a souvenir; fireworks; you saw them
  await ev(() => { const cb = window.__cb, G = cb.GIG; cb.Player.place(G.barrier + 1.4, G.cz + 1, -Math.PI / 2); cb.Save.d.gigs = { seen: [], picks: 0, setlists: 0, tees: 1, n: 0 }; cb.Concert.souvenirDay = -1; cb.Concert.seenDay = -1; });
  await setHour('finale', -2, 0.25);
  await step(1);
  const z0 = await ev(() => { const g = window.__cb.Save.d.gigs; return { picks: g.picks, setlists: g.setlists, seen: g.seen, n: g.n }; });
  ok('right at the barrier at the end: a pick or the setlist comes your way, and you\'ve seen them live', z0.picks + z0.setlists === 1 && z0.seen.length === 1 && z0.n === 1, z0);
  await ev(() => { const cb = window.__cb, S = cb.STADIUM; cb.Player.place(S.cx + 5, S.cz + 8, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2 + 0.4; cb.CameraRig.pitch = -0.55; });
  await setHour('finale', -2, 0.5);
  await step(2.5);
  await shot('fireworks');
  // the house lights, everyone out
  await setHour('after', -1, 0.3);
  await step(5);
  const x0 = await ev(() => { const C = window.__cb.Concert; return { flood: C.flood, band: C.band.length, fans: C.fans.length, fill: +C.crowdU.uFill.value.toFixed(2) }; });
  ok('after: the house lights up, the band gone, the floor emptying, people heading out', x0.flood > 0.6 && x0.band === 0 && x0.fill < 0.8, x0);
  // a game night: none of it
  await ev(() => { const cb = window.__cb; cb.Save.d.day = 9; cb.Time.hour = 19.5; });
  await step(1.5);
  const n0 = await ev(() => { const cb = window.__cb, C = cb.Concert; return { day: C.isDay(), built: C.built, deck: C.boxes[0].h, board: cb.Match.boardKey, mesh: C.mesh.visible }; });
  ok('a Wednesday (a game night): no stage, no concert, the football board', !n0.day && !n0.built && n0.deck < 0 && !n0.mesh && !/gig\|/.test(n0.board), n0);
  const au = await ev(() => ({ ready: !!window.__cb.Audio.ready }));
  console.log('AUDIO', JSON.stringify(au));
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
