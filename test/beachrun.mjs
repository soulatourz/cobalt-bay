// ---------- V80: the Sandline Beach Run ----------
// node test/play.mjs beachrun
export async function beachrun({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 7.6; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.day = 5; cb.Save.d.runs = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.BeachRun.askAt; P.place(A.x, A.z, Math.PI / 2); cb.CameraRig.yaw = -Math.PI / 2 + 0.6; cb.CameraRig.pitch = 0.15;
  });
  await step(8);
  const r0 = await ev(() => { const B = window.__cb.BeachRun; return { built: B.built, runners: B.runners.length, prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }; });
  ok('Saturday before 8: the arch, the table, runners gathering', r0.built && r0.runners >= 20 && /bib/.test(r0.prompt), r0);
  await ev(() => window.__cb.BeachRun.interact());
  const r1 = await ev(() => ({ bib: window.__cb.BeachRun.bibDay === window.__cb.Save.d.day, cash: window.__cb.Save.d.cash }));
  ok('a bib ($15)', r1.bib && r1.cash === r0.cash - 15, r1);
  await ev(() => { const cb = window.__cb; cb.Player.place(cb.RUN.x0 + 1, cb.RUN.z, Math.PI / 2); cb.CameraRig.yaw = -Math.PI / 2 - 0.3; });
  await step(1);
  await shot('start-line');
  await ev(() => { window.__cb.Time.hour = 8.01; });
  await step(6);
  const r2 = await ev(() => { const cb = window.__cb, B = cb.BeachRun; return { race: !!B.race, me: !!(B.race && B.race.me), slow: cb.Time.slow, lead: Math.round(Math.max(...B.runners.map(p => p.x)) - cb.RUN.x0), mission: document.getElementById('mTitle').textContent }; });
  ok('8 o\'clock: the horn, they\'re off and you with them, the clock slowed for you', r2.race && r2.me && r2.slow < 0.2 && r2.lead > 12 && /Beach Run/.test(r2.mission), r2);
  await shot('running');
  // run it (along the wet sand, the way a runner would)
  const f = await ev(async () => {
    const cb = window.__cb, P = cb.Player, B = cb.BeachRun;
    for (let k = 0; k < 30 * 400 && B.race && B.race.me && !B.race.me.done; k++) {
      const me = B.race.me, tx = me.leg === 0 ? cb.RUN.x1 + 3 : cb.RUN.x0 - 3;
      const dx = tx - P.x, dz = cb.RUN.z - P.z, dl = Math.hypot(dx, dz);
      P.x += dx / dl * 5.2 / 30; P.z += dz / dl * 5.2 / 30;
      cb.Game.frame(1 / 30);
    }
    const S = cb.Save.d.runs;
    return { done: B.race && B.race.me && B.race.me.done, runs: S && S.runs, best: S && S.best, finishers: B.race ? B.race.finishers.length : 0, slow: cb.Time.slow };
  });
  ok('out round the flag and back under the arch: a time, a place and a medal', f.done && f.runs === 1 && f.best > 200 && f.best < 400 && f.slow === 1, f);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
