// ---------- V71: skydiving over Sandline beach ----------
// node test/play.mjs skydive
// The drop zone (the tent, the target, the windsock, the offer), paying and the climb, sitting in the helicopter's
// door at 1,500 m, the jump, freefall at terminal speed with the others falling beside you, tracking, the ripcord,
// the canopy, steering for the target and the flare, the landing scored, the video; the automatic opener; closed
// hours.
export async function skydive({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 11; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.sky = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.Skydive.askAt; P.place(A.x, A.z + 1, Math.PI); cb.CameraRig.yaw = Math.PI + 0.4; cb.CameraRig.pitch = 0.15;
  });
  await step(2);
  const z0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, staff: !!window.__cb.Skydive.staff }));
  ok('the drop zone: someone at the counter, "Make a skydive"', /Make a skydive/.test(z0.prompt) && z0.staff, z0);
  await shot('dropzone');
  await ev(() => { const cb = window.__cb, T = cb.SKY.target; cb.Player.place(T.x - 16, T.z - 4, Math.PI / 2); cb.CameraRig.yaw = -Math.PI / 2 + 0.25; cb.CameraRig.pitch = 0.4; });
  await step(1);
  await shot('target');
  // pay, up in the helicopter
  await ev(() => { const cb = window.__cb, A = cb.Skydive.askAt; cb.Player.place(A.x, A.z, Math.PI); });
  await step(0.6);
  const h0 = await ev(() => window.__cb.Time.hour);
  await ev(() => { window.__cb.Skydive.interact(); });
  await step(2);
  const d0 = await ev(() => { const cb = window.__cb, R = cb.Skydive.run, P = cb.Player; return { cash: cb.Save.d.cash, phase: R && R.phase, act: !!cb.Acts.cur, alt: Math.round(P.y), heli: !!(R && R.v && !R.v.removed), heliY: R && R.v ? Math.round(R.v.y) : null, others: R ? R.peds.length : 0, hour: cb.Time.hour, prompt: document.getElementById('prompt').textContent }; });
  ok('$249: half an hour later, sitting in the helicopter\'s door at 1,500 m with two others, "Jump"', d0.cash === 5000 - 249 && d0.phase === 'door' && d0.act && d0.alt > 1400 && d0.heli && Math.abs(d0.heliY - d0.alt) < 3 && d0.others === 2 && d0.hour - h0 > 0.45 && /Jump/.test(d0.prompt), Object.assign({ h0 }, d0));
  await shot('door');
  // out
  await ev(() => { window.__cb.Acts.skip(); });
  await step(1);
  await step(9);
  const f0 = await ev(() => { const cb = window.__cb, P = cb.Player, R = cb.Skydive.run; return { phase: R.phase, vy: +P.vy.toFixed(1), y: Math.round(P.y), ff: P.freefall, chute: !!P.chute, others: R.peds.map(p => +Math.hypot(p.x - P.x, p.y - P.y, p.z - P.z).toFixed(1)) }; });
  ok('out of the door: falling flat out at about 190 km/h (no canopy yet), the instructor and the camera flyer with you', f0.phase === 'free' && f0.ff && !f0.chute && f0.vy < -45 && f0.vy > -60 && f0.others.every(d => d < 9), f0);
  await shot('freefall');
  // tracking across the sky
  const x0 = await ev(() => { const P = window.__cb.Player; return { x: P.x, z: P.z }; });
  await step(3, ['KeyW']);
  const x1 = await ev(() => { const P = window.__cb.Player; return { x: P.x, z: P.z, h: Math.hypot(P.vx, P.vz) }; });
  ok('W tracks you forward across the sky', Math.hypot(x1.x - x0.x, x1.z - x0.z) > 15 && x1.h > 8, { moved: +Math.hypot(x1.x - x0.x, x1.z - x0.z).toFixed(1), speed: +x1.h.toFixed(1) });
  // the ripcord
  await ev(() => { const cb = window.__cb, P = cb.Player; P.y = 950; });
  await step(0.4);
  await step(0.3, ['Space']);
  await step(3);
  const c0 = await ev(() => { const cb = window.__cb, P = cb.Player, R = cb.Skydive.run; return { phase: R.phase, chute: !!P.chute, vy: +P.vy.toFixed(1), y: Math.round(P.y), signalled: R.signal }; });
  ok('Space at 950 m: the canopy opens, down to a few metres a second', c0.phase === 'canopy' && c0.chute && c0.vy > -9 && c0.signalled, c0);
  await shot('canopy');
  // steering for the target: put over it, low, and flare
  await ev(() => { const cb = window.__cb, P = cb.Player, T = cb.SKY.target; P.x = T.x - 6; P.z = T.z - 1; P.y = cb.groundHeight(T.x, T.z) + 18; P.vx = 2; P.vz = 0; P.vy = -4.6; });
  await step(2);
  await step(4, ['Space']);
  await step(2);
  const l0 = await ev(() => { const cb = window.__cb, S = cb.Save.d.sky, R = cb.Skydive.run, T = cb.SKY.target, P = cb.Player; return { phase: R && R.phase, jumps: S.jumps, best: S.best, pending: S.pending, onGround: P.onGround, d: +Math.hypot(P.x - T.x, P.z - T.z).toFixed(1), hp: P.health, big: document.getElementById('bigTitle') ? document.getElementById('bigTitle').textContent : '' }; });
  ok('flaring onto the target: down soft on your feet, scored, the jump counted', l0.phase === 'down' && l0.onGround && l0.jumps === 1 && l0.best !== null && l0.best < 7 && l0.pending && l0.hp >= 95, l0);
  await shot('landed');
  await step(6);
  const o0 = await ev(() => { const R = window.__cb.Skydive.run; return R ? R.peds.map(p => ({ landed: !!(p.sky && p.sky.landed), y: +p.y.toFixed(1) })) : null; });
  // the video
  await ev(() => { const cb = window.__cb, A = cb.Skydive.askAt; cb.Player.place(A.x, A.z, Math.PI); });
  await step(0.6);
  const v0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }));
  await ev(() => { window.__cb.Skydive.interact(); });
  const v1 = await ev(() => ({ cash: window.__cb.Save.d.cash, videos: window.__cb.Save.d.sky.videos }));
  ok('back at the counter: your jump video, $60', /jump video/.test(v0.prompt) && v1.cash === v0.cash - 60 && v1.videos === 1, [v0, v1, o0]);
  // the automatic opener
  await ev(() => { const cb = window.__cb; cb.Skydive.cleanup(); cb.Skydive.board(); });
  await step(1.5);
  await ev(() => { window.__cb.Acts.skip(); });
  await step(0.5);
  await ev(() => { const cb = window.__cb, P = cb.Player; P.y = cb.groundHeight(P.x, P.z) + 300; P.vy = -54; });
  await step(3);
  const a0 = await ev(() => { const cb = window.__cb, P = cb.Player, R = cb.Skydive.run; return { phase: R && R.phase, chute: !!P.chute, agl: Math.round(P.y - cb.groundHeight(P.x, P.z)) }; });
  ok('never pulling: at 220 m the automatic opener fires it for you', a0.phase === 'canopy' && a0.chute && a0.agl > 120, a0);
  await ev(() => { const cb = window.__cb, P = cb.Player; P.y = cb.groundHeight(P.x, P.z) + 3; });
  await step(4);
  await ev(() => { window.__cb.Skydive.cleanup(); });
  // ---------- the bungee tower ----------
  await ev(() => { const cb = window.__cb, A = cb.Bungee.askAt; cb.Time.hour = 12; cb.Player.place(A.x, A.z, 0); cb.CameraRig.yaw = Math.PI * 0.8; cb.CameraRig.pitch = -0.2; });
  await step(1);
  const bg0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }));
  await shot('bungee-tower');
  await ev(() => { window.__cb.Bungee.interact(); });
  await step(1.5);
  const bg1 = await ev(() => { const cb = window.__cb, P = cb.Player; return { cash: cb.Save.d.cash, act: cb.Acts.cur && cb.Acts.cur.def.name, y: +(P.y - cb.Bungee.y0).toFixed(1), prompt: document.getElementById('prompt').textContent }; });
  ok('the bungee booth ($89): up on the platform, 50 m over the sand, "Jump"', /bungee jump/.test(bg0.prompt) && bg1.cash === bg0.cash - 89 && bg1.act === 'Bungee' && bg1.y > 49 && /Jump/.test(bg1.prompt), [bg0.prompt, bg1]);
  await shot('bungee-edge');
  await ev(() => { window.__cb.Acts.skip(); });
  await step(2.2);
  await shot('bungee-fall');
  const trace = await ev(async () => {
    const cb = window.__cb, P = cb.Player, y0 = cb.Bungee.y0, out = [];
    for (let f = 0; f < 30 * 30; f++) { cb.Game.frame(1 / 30); if (f % 15 === 0) out.push(+(P.y - y0).toFixed(1)); if (f === 52) window.__low = P.y; if (!cb.Acts.cur) break; }
    return { out, low: Math.min(...out), act: !!cb.Acts.cur, jumps: cb.Save.d.sky.bungee, end: +(P.y - y0).toFixed(1), state: P.state };
  });
  const ups = trace.out.filter((y, i, a) => i > 0 && i < a.length - 1 && y > a[i - 1] && y >= a[i + 1]).length;
  const fallLow = Math.min(...trace.out.slice(0, 10));
  ok('E: the dive, the cord catching you a few metres over the airbag, bouncing back up, lowered down and unhooked', fallLow > 3 && fallLow < 16 && ups >= 2 && !trace.act && trace.jumps === 1 && trace.state === 'foot' && trace.end < 1, Object.assign({ ups, fallLow }, trace));
  // after six
  await ev(() => { const cb = window.__cb, A = cb.Skydive.askAt; cb.Time.hour = 19; cb.Save.d.sky.pending = false; cb.Player.place(A.x, A.z, Math.PI); });
  await step(1);
  const n0 = await ev(() => document.getElementById('prompt').textContent);
  ok('after six: closed', /9 till 6/.test(n0), n0);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
