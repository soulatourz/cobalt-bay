// ---------- V196: BAY BLASTER on Beacon Pier ----------
// node test/play.mjs arcadeview
export async function arcadeview({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 20; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 50; const c = cb.Arcade.cabs[1]; cb.Player.place(c.sx - 0.3, c.sz, Math.PI / 2, cb.PIER.y); cb.CameraRig.yaw = Math.PI * 1.5 - 0.5; });
  await step(1.5);
  await shot('arcade-cabinets');
  const a = await ev(() => { const cb = window.__cb, A = cb.Arcade; return { cabs: A.cabs.length, pr: A.prompt(k => k) }; });
  ok('three BAY BLASTER cabinets on Beacon Pier: E to play ($1)', a.cabs === 3 && /Play BAY BLASTER \(\$1\)/.test(a.pr || ''), a);
  const b = await ev(() => { const cb = window.__cb, A = cb.Arcade, c0 = cb.Save.d.cash; A.interact(); return { paid: c0 - cb.Save.d.cash, on: !!A.on, act: !!cb.Acts.cur, ui: A.el && A.el.style.display, foes: A.on && A.on.foes.length }; });
  ok('a dollar in: the game up on the screen in front of you, the first wave coming in', b.paid === 1 && b.on && b.act && b.ui === 'block' && b.foes === 28, b);
  // your ship: A and D, Space fires
  const x0 = await ev(() => window.__cb.Arcade.on.x);
  await step(0.5, ['KeyD']);
  const x1 = await ev(() => window.__cb.Arcade.on.x);
  await press('Space');
  const sh = await ev(() => window.__cb.Arcade.on.shots.length);
  ok('D moves your ship, Space fires', x1 > x0 + 30 && sh === 1, { x0, x1, sh });
  // let it play itself a while: drones down, points, waves
  await ev(() => { window.__cb.Arcade.auto = true; });
  let mid = null;
  let best = null;
  for (let k = 0; k < 30; k++) { await step(1); const g = await ev(() => { const G = window.__cb.Arcade.on; return G && !G.over ? { score: G.score, wave: G.wave, foes: G.foes.length, lives: G.lives } : null; }); if (g) best = g; if (k === 6) { mid = g; await shot('arcade-play'); } if (!g || g.wave >= 2) break; }
  const c = await ev(() => { const G = window.__cb.Arcade.on; return G && !G.over ? { score: G.score, wave: G.wave, lives: G.lives } : null; });
  ok('shoot them down for points (more for one that\'s diving); clear a wave and the next comes', best && best.score >= 250 && (best.wave >= 2 || best.foes < 28), { mid, best });
  // lose your ships: GAME OVER, against the high scores
  if (!c) { await step(4); await ev(() => window.__cb.Arcade.interact()); await step(0.5); }
  await ev(() => { const cb = window.__cb, G = cb.Arcade.on; cb.Arcade.auto = false; G.lives = 1; G.bombs.push({ x: G.x, y: 320 - 20, vy: 50 }); });
  await step(0.5);
  const d = await ev(() => { const cb = window.__cb; return { over: !!(cb.Arcade.on && cb.Arcade.on.over), toast: window.__toasts.slice(-1)[0], best: cb.Save.d.arcade.best }; });
  await step(4);
  const e = await ev(() => { const cb = window.__cb; return { on: !!cb.Arcade.on, act: !!cb.Acts.cur, ui: cb.Arcade.el.style.display, plays: cb.Save.d.arcade.plays }; });
  ok('lose your last ship: GAME OVER, your score against the cabinet\'s, your best kept; then you step back', d.over && /GAME OVER/.test(d.toast || '') && d.best > 0 && !e.on && !e.act && e.ui === 'none' && e.plays >= 1, { d, e });
  // Q walks away mid-game
  await ev(() => window.__cb.Arcade.interact());
  await step(0.5);
  await press('KeyQ');
  await step(0.5);
  const f = await ev(() => ({ on: !!window.__cb.Arcade.on, act: !!window.__cb.Acts.cur }));
  ok('Q walks away mid-game', !f.on && !f.act, f);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
