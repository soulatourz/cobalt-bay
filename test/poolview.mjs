// ---------- V197: pool at home ----------
// node test/play.mjs poolview
export async function poolview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 21; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Player.place(254.5, -187.9, 0, cb.EST.UY); });
  await step(2);
  const a = await ev(() => {
    const cb = window.__cb, PL = cb.Pool, P = cb.POOL, B = PL.balls;
    let overlap = 0; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (Math.hypot(B[i].x - B[j].x, B[i].z - B[j].z) < 2 * P.r * 0.99) overlap++;
    return { n: B.length, inside: B.every(b => b.x > P.X0 && b.x < P.X1 && b.z > P.Z0 && b.z < P.Z1), overlap, pr: PL.prompt(k => k), py: +cb.Player.y.toFixed(2) };
  });
  ok('the lounge\'s pool table: sixteen balls racked on the felt; E for eight-ball against your partner', a.n === 16 && a.inside && a.overlap === 0 && /Rack them up: eight-ball against/.test(a.pr || ''), a);
  const b = await ev(() => { const cb = window.__cb; cb.Pool.interact(); const G = cb.Pool.on; return { on: !!G, act: !!cb.Acts.cur, turn: G && G.turn, them: !!cb.Pool.them, line: cb.Pool.line.visible }; });
  await step(0.6); await shot('pool-aim');
  ok('E: your break, the cue lined up, the aiming line on the felt, your partner at the far end', b.on && b.act && b.turn === 'me' && b.them, b);
  // the break
  const pos0 = await ev(() => window.__cb.Pool.balls.map(q => [q.x, q.z]));
  await ev(() => { const cb = window.__cb, PL = cb.Pool, P = cb.POOL, c = PL.balls[0]; PL.strike(Math.atan2(P.X0 + (P.X1 - P.X0) * 0.73 - c.x, (P.Z0 + P.Z1) / 2 - c.z), 1); });
  await step(0.4); await shot('pool-break');
  for (let k = 0; k < 30; k++) { await step(0.5); if (!(await ev(() => window.__cb.Pool.on.rolling))) break; }
  const c = await ev((pos0) => { const cb = window.__cb, PL = cb.Pool, P = cb.POOL, G = PL.on; const moved = PL.balls.filter((q, i) => q.in || Math.hypot(q.x - pos0[i][0], q.z - pos0[i][1]) > 0.05).length; return { rolling: G.rolling, moved, ok: PL.balls.every(q => q.in || (q.x >= P.X0 && q.x <= P.X1 && q.z >= P.Z0 && q.z <= P.Z1)), turn: G.turn, msg: G.msg, potted: PL.balls.filter(q => q.in).map(q => q.n) }; }, pos0);
  ok('the break: the rack scatters off the cushions and comes to rest on the table (or down a pocket), then whose shot it is', !c.rolling && c.moved >= 8 && c.ok && (c.turn === 'me' || c.turn === 'them'), c);
  // a set-up pot: a solid on the lip of a corner pocket, the cue ball straight behind it
  const setPot = async (n) => ev((n) => {
    const cb = window.__cb, PL = cb.Pool, P = cb.POOL, G = PL.on;
    for (const q of PL.balls) if (q.n !== 0 && q.n !== n) { q.in = q.n !== 8 && q.n !== 9; if (!q.in) { q.x = (P.X0 + P.X1) / 2 + (q.n === 8 ? 0.4 : 0.6); q.z = P.Z1 - 0.2; } q.vx = q.vz = 0; }
    const t = PL.balls[n]; t.in = false; t.x = P.X0 + 0.25; t.z = P.Z0 + 0.25; t.vx = t.vz = 0;
    const cu = PL.balls[0]; cu.in = false; cu.x = P.X0 + 0.65; cu.z = P.Z0 + 0.65; cu.vx = cu.vz = 0;
    G.turn = 'me'; G.rolling = false; G.over = 0; G.breakShot = false; G.groups = { me: null, them: null };
    PL.strike(Math.atan2(t.x - cu.x, t.z - cu.z), 0.35);
  }, n);
  await setPot(3);
  for (let k = 0; k < 20; k++) { await step(0.5); if (!(await ev(() => window.__cb.Pool.on.rolling))) break; }
  const d = await ev(() => { const cb = window.__cb, G = cb.Pool.on; return { in3: cb.Pool.balls[3].in, groups: G.groups, turn: G.turn, msg: G.msg }; });
  ok('pot one: it drops, that\'s your group (solids), and it\'s still your shot', d.in3 && d.groups.me === 'solid' && d.groups.them === 'stripe' && d.turn === 'me', d);
  // the cue ball down: a scratch, their shot, the cue ball back on the spot
  await ev(() => { const cb = window.__cb, PL = cb.Pool, P = cb.POOL, cu = PL.balls[0]; cu.x = P.X0 + 0.4; cu.z = P.Z0 + 0.4; for (const q of PL.balls) if (q.n) { q.vx = q.vz = 0; } PL.on.turn = 'me'; PL.strike(Math.atan2(P.X0 - cu.x, P.Z0 - cu.z), 0.3); });
  for (let k = 0; k < 20; k++) { await step(0.5); if (!(await ev(() => window.__cb.Pool.on.rolling))) break; }
  const e = await ev(() => { const cb = window.__cb, G = cb.Pool.on, cu = cb.Pool.balls[0]; return { turn: G.turn, msg: G.msg, cueIn: cu.in, cx: +cu.x.toFixed(2) }; });
  ok('scratch (the cue ball down): a foul, it\'s their shot, the cue ball back on the spot', e.turn === 'them' && /scratch/.test(e.msg) && !e.cueIn, e);
  // their turn: they take a shot of their own
  const f0 = await ev(() => { const cb = window.__cb; return cb.Pool.balls[0].x; });
  for (let k = 0; k < 16; k++) { await step(0.5); const r = await ev(() => { const G = window.__cb.Pool.on; return G.turn === 'me' && !G.rolling; }); if (r) break; }
  const f = await ev(() => { const cb = window.__cb, G = cb.Pool.on; return { turn: G.turn, msg: G.msg }; });
  ok('their shot: they line one up and play it (and then it\'s yours, or still theirs)', (f.turn === 'me' || f.turn === 'them') && /^(.*): (still at the table|missed|foul|scratch)/.test(f.msg || ''), { f0, f });
  // the win: your group cleared, the eight down
  await ev(() => {
    const cb = window.__cb, PL = cb.Pool, P = cb.POOL, G = PL.on;
    for (const q of PL.balls) { q.vx = q.vz = 0; if (q.n >= 1 && q.n <= 7) q.in = true; }
    const e8 = PL.balls[8]; e8.in = false; e8.x = P.X1 - 0.25; e8.z = P.Z1 - 0.25;
    for (const q of PL.balls) if (q.n >= 9 && !q.in) { q.x = (P.X0 + P.X1) / 2 - 0.3 + (q.n - 9) * 0.08; q.z = P.Z0 + 0.2; }
    const cu = PL.balls[0]; cu.in = false; cu.x = P.X1 - 0.65; cu.z = P.Z1 - 0.65;
    G.groups = { me: 'solid', them: 'stripe' }; G.turn = 'me'; G.rolling = false;
    PL.strike(Math.atan2(e8.x - cu.x, e8.z - cu.z), 0.35);
  });
  for (let k = 0; k < 20; k++) { await step(0.5); if (!(await ev(() => !!window.__cb.Pool.on && window.__cb.Pool.on.rolling))) break; }
  const g = await ev(() => { const cb = window.__cb; return { big: window.__bigs.slice(-1)[0], wins: cb.Save.d.pool.wins }; });
  await step(3.5);
  const g2 = await ev(() => { const cb = window.__cb; return { on: !!cb.Pool.on, act: !!cb.Acts.cur, racked: cb.Pool.balls.every(q => !q.in), them: !!cb.Pool.them }; });
  ok('clear your group and sink the eight: you win; then the balls are racked again', /^You win/.test(g.big || '') && g.wins === 1 && !g2.on && !g2.act && g2.racked && !g2.them, { g, g2 });
  // the eight down early: you've lost
  await ev(() => { const cb = window.__cb; cb.Player.place(254.5, -187.9, 0, cb.EST.UY); });
  await step(0.5);
  await ev(() => { const cb = window.__cb, PL = cb.Pool; PL.interact(); });
  await setPot(8);
  for (let k = 0; k < 20; k++) { await step(0.5); if (!(await ev(() => !!window.__cb.Pool.on && window.__cb.Pool.on.rolling))) break; }
  const h = await ev(() => window.__bigs.slice(-1)[0]);
  ok('sink the eight before your group\'s cleared and you\'ve lost', /wins \| You sink the eight early/.test(h || ''), h);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
