// ---------- game night at Eastgate Stadium: the calendar, the crowd, the match, a goal, a ticket and a seat ----------
export async function match({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const cam = async (name, c, l) => {
    await ev(([c, l]) => { const cb = window.__cb; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [c, l]);
    await shot(name);
  };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  // ----- the calendar: midnight turns the day -----
  const cal = await ev(() => { const cb = window.__cb; cb.Save.d.day = 4; cb.Time.hour = 23.97; cb.Time.speed = 1 / 60; return { d0: cb.Save.d.day, wd0: cb.Time.weekday() }; });
  for (let i = 0; i < 6; i++) await step(1);
  const cal2 = await ev(() => { const cb = window.__cb; return { d1: cb.Save.d.day, wd1: cb.Time.weekday(), hour: +cb.Time.hour.toFixed(3), clock: document.getElementById('clock').textContent }; });
  ok('a day passes at midnight, and the clock says which', cal2.d1 === cal.d0 + 1 && cal2.wd1 === 'Saturday' && /^SAT \d\d:\d\d/.test(cal2.clock), { cal, cal2 });
  // (a sound with a broken volume: where from)
  await ev(() => { const A = window.__cb.Audio; for (const k of ['tone', 'synthTo', 'noise']) { const f = A[k]; A[k] = function (...a) { if (a.some(v => typeof v === 'number' && !isFinite(v))) { if (!window.__nan) { const cb = window.__cb, bad = cb.Peds.list.filter(p => !isFinite(p.x) || !isFinite(p.z)).map(p => ({ tag: p.tag, st: p.state, m: !!p.match, fan: !!p.fan, rag: !!p.rag })).slice(0, 5); window.__nan = k + ' h=' + cb.Time.hour.toFixed(3) + ' cam=' + [cb.camera.position.x, cb.camera.position.z].map(v => v.toFixed(1)) + ' bad=' + JSON.stringify(bad) + ' ball=' + JSON.stringify(cb.Match.sim ? [cb.Match.sim.ball.x, cb.Match.sim.ball.z] : null) + ' ' + new Error().stack.split('\n').slice(2, 5).join(' | '); } return; } return f.apply(this, a); }; } });
  // (who goes off the map first, and from what)
  await ev(() => { const cb = window.__cb, proto = Object.getPrototypeOf(cb.Peds.list[0] || cb.Player); const P0 = cb.Peds.list[0] ? Object.getPrototypeOf(cb.Peds.list[0]) : null; if (!P0) return; const up = P0.update; P0.update = function (dt, skip) { const st = this.state, tg = this.target ? JSON.stringify(this.target).slice(0, 200) : null, x0 = this.x, z0 = this.z, h0 = this.h, wh = this.wantH; const r = up.call(this, dt, skip); if (!window.__pedNan && (!isFinite(this.x) || !isFinite(this.z))) window.__pedNan = { st, st2: this.state, tg, x0, z0, h0, wh, tag: this.tag, fan: !!this.fan, dt, skip, speed: this.speed, rag: !!this.rag }; return r; }; });
  // ----- a game night: Saturday, the fans coming in -----
  const S = await ev(() => { const S = window.__cb.STADIUM; return { cx: S.cx, cz: S.cz, hz: S.in.hz, hx: S.in.hx, depth: S.depth }; });
  await ev(([S]) => { const cb = window.__cb; cb.Time.hour = 19.2; cb.Time.speed = 1 / 60; cb.Player.place(S.cx + 30, S.cz + S.hz + S.depth + 14, Math.PI); }, [S]);
  for (let i = 0; i < 16; i++) await step(0.5);
  const pre = await ev(() => { const cb = window.__cb, M = cb.Match; return { ph: M.phase().ph, fill: +M.crowdU.uFill.value.toFixed(2), vis: M.crowd.visible, fans: M.fans.length, n: M.seats.length }; });
  ok('before kick-off the stands fill and fans head for the gates', pre.ph === 'pre' && pre.fill > 0.3 && pre.vis && pre.fans >= 3, pre);
  await shot('fans-arriving');
  // ----- the ticket, at the south gate -----
  await ev(([S]) => { const cb = window.__cb; cb.Player.place(S.cx, S.cz + S.hz + S.depth + 2.5, Math.PI); }, [S]);
  await step(0.5);
  const p1 = await prompt();
  const cash0 = await ev(() => window.__cb.Save.d.cash);
  await press('KeyE'); await step(0.5);
  const p2 = await prompt();
  const cash1 = await ev(() => window.__cb.Save.d.cash);
  ok('a ticket from the stewards at the gate', /ticket/i.test(p1) && cash0 - cash1 === 35 && /seat/i.test(p2), { p1, p2, paid: cash0 - cash1 });
  // ----- kick-off: the teams, the referee, the ball -----
  await ev(() => { const cb = window.__cb; cb.Time.hour = 20.02; });
  for (let i = 0; i < 6; i++) await step(0.5);
  const k0 = await ev(() => { const cb = window.__cb, M = cb.Match, s = M.sim; return s ? { players: s.players.length, ref: !!s.ref, ball: M.ballMesh.visible, bx: +s.ball.x.toFixed(1), bz: +s.ball.z.toFixed(1), mode: s.mode } : null; });
  for (let i = 0; i < 16; i++) await step(0.5);
  const k1 = await ev(() => { const cb = window.__cb, M = cb.Match, s = M.sim; return s ? { bx: +s.ball.x.toFixed(1), bz: +s.ball.z.toFixed(1), mode: s.mode, owner: s.ball.owner ? s.ball.owner.match.side : -1, board: M.boardKey } : null; });
  ok('22 players, a referee and a ball in play', k0 && k0.players === 22 && k0.ref && k0.ball && k1 && k1.mode === 'play' && Math.hypot(k1.bx - k0.bx, k1.bz - k0.bz) > 3, { k0, k1 });
  // ----- the seat: in the stands, the camera on the pitch -----
  await ev(([S]) => { const cb = window.__cb; cb.Player.place(S.cx, S.cz + S.hz + S.depth + 2.5, Math.PI); }, [S]);
  await step(0.3);
  await press('KeyE');
  for (let i = 0; i < 6; i++) await step(0.5);
  const st = await ev(() => { const cb = window.__cb, P = cb.Player; return { act: cb.Acts.cur ? cb.Acts.cur.def.name : null, y: +P.y.toFixed(2), seat: cb.Meals.seat ? cb.Meals.seat.kind : null }; });
  ok('find your seat: sat in the stands', st.act && st.seat === 'stadium' && st.y > 3, st);
  await shot('seat-view');
  // ----- a goal: one due now goes in -----
  const g0 = await ev(() => { const cb = window.__cb, M = cb.Match, s = M.sim, P = M.phase(); M._plan = { day: cb.Save.d.day, goals: [{ side: 0, min: Math.floor(P.min) + 5 }] }; s.done = new Set(); s.attack = null; return { min: +P.min.toFixed(1), score: s.score.slice() }; });
  let g1 = null;
  for (let i = 0; i < 30; i++) { await step(0.5); g1 = await ev(() => { const cb = window.__cb, M = cb.Match; return { score: M.sim.score.slice(), min: +M.phase().min.toFixed(1), board: M.boardKey, mode: M.sim.mode, cheer: +M.crowdU.uCheer.value.toFixed(2) }; }); if (g1.score[0] > g0.score[0]) break; }
  ok('a goal on the plan goes in, the board and the crowd go up', g1.score[0] === g0.score[0] + 1 && g1.board.includes(g1.score[0] + '-' + g1.score[1]), { g0, g1 });
  await shot('after-goal-seat');
  // stand up: back outside the gate
  await press('KeyE');
  for (let i = 0; i < 4; i++) await step(0.5);
  const up = await ev(([S]) => { const cb = window.__cb, P = cb.Player; return { act: cb.Acts.cur ? cb.Acts.cur.def.name : null, x: +P.x.toFixed(1), z: +P.z.toFixed(1), out: P.z > S.cz + S.hz + S.depth }; }, [S]);
  ok('stand up: back out at the gate', !up.act && up.out, up);
  // ----- the stewards: no ticket, no way in -----
  await ev(([S]) => { const cb = window.__cb; cb.Match.ticketDay = -1; cb.Player.place(S.cx, S.cz + S.hz + S.depth - 2, Math.PI); }, [S]);
  let zmin = 1e9;
  for (let i = 0; i < 12; i++) { await step(0.5, ['KeyW']); zmin = Math.min(zmin, await ev(() => window.__cb.Player.z)); }
  const gate = await ev(([S, zmin]) => { const cb = window.__cb, P = cb.Player; return { z: +P.z.toFixed(1), zmin: +zmin.toFixed(1), deepest: S.cz + S.hz + S.depth - 6 }; }, [S, zmin]);
  ok('without a ticket the stewards turn you back', gate.zmin > gate.deepest, gate);
  // ----- pictures: the match from the pitch side, the stands, from the air, at night -----
  await ev(() => { window.__cb.Match.ticketDay = window.__cb.Save.d.day; });
  await ev(([S]) => { const cb = window.__cb; cb.Player.place(S.cx - 20, S.cz + S.hz - 2, 0); }, [S]);
  for (let i = 0; i < 4; i++) await step(0.5);
  await cam('pitch-side', [S.cx - 16, 1.7, S.cz + S.hz - 1], [S.cx + 4, 1.2, S.cz]);
  await cam('stands', [S.cx, 1.7, S.cz], [S.cx, 12, S.cz - S.hz - 12]);
  await cam('air', [S.cx + 50, 90, S.cz + 110], [S.cx, 0, S.cz]);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 21.3; });
  for (let i = 0; i < 4; i++) await step(0.5);
  await cam('night-match', [S.cx - 34, 2.4, S.cz + S.hz - 4], [S.cx + 5, 1.2, S.cz - 2]);
  const night = await ev(() => { const cb = window.__cb, M = cb.Match; return { ph: M.phase().ph, sim: !!M.sim, board: M.boardKey }; });
  ok('second half under the lights', night.ph === 'second' && night.sim, night);
  // ----- after the final whistle: the players go, the crowd leaves -----
  await ev(() => { const cb = window.__cb; cb.Time.hour = 21.9; });
  for (let i = 0; i < 20; i++) await step(0.5);
  const ft = await ev(() => { const cb = window.__cb, M = cb.Match; return { ph: M.phase().ph, fill: +M.crowdU.uFill.value.toFixed(2), sim: !!M.sim, board: M.boardKey, out: M.fans.length }; });
  ok('full time: the board says so and the stands start to empty', ft.ph === 'full' && /FULL TIME/.test(ft.board) && ft.fill < 0.93, ft);
  // ----- a day off: no game, the board says when the next one is -----
  await ev(() => { const cb = window.__cb; cb.Save.d.day = 7; cb.Time.hour = 10.5; cb.Match.drawBoard(true); });
  await step(0.5);
  const off = await ev(() => { const cb = window.__cb, M = cb.Match; return { ph: M.phase().ph, board: M.boardKey, vis: M.crowd.visible }; });
  // (V70: Mondays are concert nights: the board says who's playing tonight instead)
  ok('a Monday: no game; the board has the next game, or tonight\'s concert', off.ph === 'off' && (/NEXT GAME WEDNESDAY/.test(off.board) || /^gig\|/.test(off.board)) && !off.vis, off);
  const perf = await ev(() => { const cb = window.__cb; cb.Save.d.day = 5; cb.Time.hour = 20.3; return true; });
  for (let i = 0; i < 6; i++) await step(0.5);
  const cost = await ev(() => { const cb = window.__cb, t0 = performance.now(); for (let i = 0; i < 30; i++) cb.Game.frame(1 / 60); const sim = (performance.now() - t0) / 30; const t1 = performance.now(); cb.draw(); return { simMs: +sim.toFixed(2), drawMs: +(performance.now() - t1).toFixed(1), tris: cb.renderer.info.render.triangles }; });
  console.log('COST', JSON.stringify(cost));
  console.log('NAN', await ev(() => window.__nan || 'none'));
  console.log('PEDNAN', await ev(() => JSON.stringify(window.__pedNan || 'none')));
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
