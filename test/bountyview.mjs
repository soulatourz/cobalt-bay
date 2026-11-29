// ---------- V163: bounty hunting ----------
// node test/play.mjs bountyview
export async function bountyview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 11; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; cb.Save.d.cash = 1000; });
  // at the booth: Rosa's list; take the job
  const B = await ev(() => { const cb = window.__cb, B = cb.BOUNTY.booth; cb.Player.place(B.x, B.z - 1.6, Math.PI); return B; });
  await ev(([x, z]) => { const cb = window.__cb; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(x - 4, 2.6, z - 6); C.lookAt(x, 1.6, z); }; }, [B.x, B.z]);
  await step(1.5);
  await shot('booth');
  const t = await ev(() => { const cb = window.__cb, pr = cb.Bounty.prompt(k => k), r = cb.Bounty.interact(), J = cb.Bounty.job; return { pr, r, job: J && { name: J.name, tier: J.tier, reward: J.reward, temper: J.temper, x: J.x, z: J.z }, area: cb.Bounty.area(), blips: cb.Bounty.blips().length, rosa: !!(cb.Bounty.rosa && !cb.Bounty.rosa.removed) }; });
  ok('the bail bonds booth: Rosa at the counter, a name and a price; E takes the job, an area on the map', t.r && /Bail bonds: .+ · \$/.test(t.pr || '') && t.job && t.area && t.area.r >= 100 && t.blips === 2 && t.rosa, t);
  // near where they are: about, going about their day, not onto you yet
  await ev(() => { const cb = window.__cb, J = cb.Bounty.job; J.temper = 'run'; cb.Player.place(J.x + 70, J.z, 0); cb.CameraRig.update = cb.CameraRig._u; });
  await step(2);
  const s = await ev(() => { const J = window.__cb.Bounty.job, p = J.p; return { p: !!p && !p.removed, on: J.on, st: p && p.state }; });
  ok('close to the area: the fugitive is there, not onto you yet', s.p && !s.on, s);
  // walk up: they see you and run; bring them down (a tackle) and cuff them
  await ev(() => { const cb = window.__cb, p = cb.Bounty.job.p; cb.Player.place(p.x + 6, p.z, -Math.PI / 2); });
  await step(1.5);
  const r1 = await ev(() => { const J = window.__cb.Bounty.job, p = J.p; return { on: J.on, mode: J.mode, st: p.state, seen: J.seen }; });
  await ev(() => { const cb = window.__cb, p = cb.Bounty.job.p; cb.Player.place(p.x + 1.4, p.z, -Math.PI / 2); p.knock(-2, 0, 1.5, true); });
  await step(0.4);
  const c = await ev(() => { const cb = window.__cb, pr = cb.Bounty.prompt(k => k), r = cb.Bounty.interact(), J = cb.Bounty.job; return { pr, r, cuffed: J.cuffed }; });
  ok('they see you and run; brought down, E cuffs them', r1.on && r1.mode === 'run' && r1.st === 'flee' && /Cuff/.test(c.pr || '') && c.cuffed, { r1, c });
  // they come with you, and into the passenger seat
  await ev(() => { const cb = window.__cb, P = cb.Player; P.place(P.x + 8, P.z, 0); });
  await step(3);
  const f = await ev(() => { const cb = window.__cb, J = cb.Bounty.job, p = J.p, P = cb.Player; return { d: +Math.hypot(p.x - P.x, p.z - P.z).toFixed(1), st: p.state }; });
  await ev(() => { const cb = window.__cb, P = cb.Player, p = cb.Bounty.job.p; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(P.x - 5, 2.4, P.z - 6); C.lookAt((P.x + p.x) / 2, 1.2, (P.z + p.z) / 2); }; });
  await step(0.5); await shot('cuffed');
  await ev(() => { const cb = window.__cb, P = cb.Player, v = cb.Vehicles.spawn('sedan', P.x + 3, P.z, 0, {}); cb.Game.enterVehicle(v); cb.CameraRig.update = cb.CameraRig._u; });
  await step(2);
  const car = await ev(() => { const cb = window.__cb, J = cb.Bounty.job, v = cb.Player.vehicle; return { inCar: !!J.inCar && J.inCar === v, pax: !!(v && v.paxLook) }; });
  ok('cuffed, they walk with you, and get in beside you', f.d < 5 && car.inCar && car.pax, { f, car });
  // drive them to the booth: paid in full
  const pay = await ev(() => { const cb = window.__cb, B = cb.BOUNTY.booth, v = cb.Player.vehicle, J = cb.Bounty.job; v.x = B.x + 6; v.z = B.z - 9; v.vx = v.vz = 0; return { c0: cb.Save.d.cash, reward: J.reward }; });
  await step(2);
  const paid = await ev(() => { const cb = window.__cb; return { cash: cb.Save.d.cash, job: !!cb.Bounty.job, S: cb.Bounty.S() }; });
  ok('at the booth, Rosa takes them: the bounty paid', !paid.job && paid.cash - pay.c0 === pay.reward && paid.S.caught === 1, { pay, paid });
  // the next one carries a gun: shot down to a third of their health, they give up
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle && cb.Game.exitVehicle(); });
  await step(1);
  const g = await ev(() => { const cb = window.__cb, B = cb.BOUNTY.booth; cb.Player.place(B.x, B.z - 1.6, Math.PI); cb.Bounty.offer = null; const o = cb.Bounty.next(); cb.Bounty.interact(); const J = cb.Bounty.job; J.temper = 'gun'; cb.Player.place(J.x + 60, J.z, 0); return { name: J.name }; });
  await step(1.5);
  await ev(() => { const cb = window.__cb, p = cb.Bounty.job.p; cb.Player.place(p.x + 8, p.z, -Math.PI / 2); cb.Player.health = 1000; });
  await step(1.2);
  const g1 = await ev(() => { const J = window.__cb.Bounty.job, p = J.p; return { mode: J.mode, st: p.state, gun: p.gunType, hostile: p.hostile }; });
  await ev(() => { const p = window.__cb.Bounty.job.p; p.hp = p.maxHp * 0.3; });
  await step(0.5);
  const g2 = await ev(() => { const cb = window.__cb, J = cb.Bounty.job, p = J.p; cb.Player.place(p.x + 1.4, p.z, -Math.PI / 2); return { mode: J.mode, st: p.state, gun: p.gunType, pr: cb.Bounty.prompt(k => k) }; });
  ok('an armed one draws on you; hurt badly, they give up (hands up, gun gone)', g1.mode === 'gun' && g1.hostile && !!g1.gun && g2.mode === 'give' && g2.st === 'handsup' && !g2.gun && /Cuff/.test(g2.pr || ''), { g, g1, g2 });
  // dead: a photo, and Rosa pays a third
  await ev(() => { const cb = window.__cb, p = cb.Bounty.job.p; p.hp = 0; if (p.die) p.die(); else p.dead = true; });
  await step(0.6);
  const d = await ev(() => { const cb = window.__cb, J = cb.Bounty.job, p = J.p; cb.Player.place(p.x + 1.2, p.z, 0); const pr = cb.Bounty.prompt(k => k); cb.Bounty.interact(); const B = cb.BOUNTY.booth; cb.Player.place(B.x, B.z - 1.6, Math.PI); const pr2 = cb.Bounty.prompt(k => k), c0 = cb.Save.d.cash, reward = J.reward; cb.Bounty.interact(); return { dead: J.dead, pr, pr2, got: cb.Save.d.cash - c0, third: Math.round(reward / 3), job: !!cb.Bounty.job }; });
  ok('dead: E takes a photo, and Rosa pays a third for it', d.dead && /photo/.test(d.pr || '') && /Show Rosa the photo/.test(d.pr2 || '') && d.got === d.third && !d.job, d);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
