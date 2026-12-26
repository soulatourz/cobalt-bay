// ---------- V91: getting married ----------
// node test/play.mjs wedding
export async function wedding({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 14; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 40000; cb.Save.d.wedding = null; cb.Save.d.day = 1;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    P.place(cb.WEDDING.x - 2, cb.WEDDING.z0 - 6, Math.PI);
  });
  await step(2);
  // a partner: someone met, dating, now together
  const c0 = await ev(() => {
    const cb = window.__cb, D = cb.Dating, P = cb.Player;
    const p = cb.Peds.spawnAt(P.x + 3, P.z + 1, { state: 'stand', look: cb.fillLook({ fem: true }), noMind: true });
    const W = D.who(p), c = D.addContact(p, W, 70, null, null);
    c.stage = 'partner'; c.rel = 92; p.remove();
    return { name: c.name, stage: c.stage };
  });
  // the ring
  await ev(() => window.__cb.Wedding.buyRing());
  const r0 = await ev(() => ({ ring: window.__cb.Save.d.wedding.ring, cash: window.__cb.Save.d.cash }));
  ok('an engagement ring ($8,500)', r0.ring === 1 && r0.cash === 31500, r0);
  // the question, at the door at the end of a date
  const p0 = await ev(() => {
    const cb = window.__cb, D = cb.Dating, c = D.S.people.find(q => q.stage === 'partner');
    const can = cb.Wedding.canPropose(c);
    const Dt = { you: (l, then) => then(), say: (l) => { Dt.last = l; }, renderTalk: () => {}, news: null };
    cb.Wedding.propose(Dt, { said: {} }, { mood: 80 }, c);
    const W = cb.Save.d.wedding;
    return { can, said: Dt.last, engaged: c.engaged, day: W.day, pid: W.pid === c.pid, news: Dt.news };
  });
  ok('on one knee: yes! The wedding set for the Saturday after', p0.can && p0.engaged && p0.pid && p0.day > 1 && ((p0.day % 7) + 7) % 7 === 5, p0);
  // the day
  await ev((day) => { const cb = window.__cb; cb.Save.d.day = day; cb.Time.hour = 17.3; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Player.place(cb.WEDDING.x + 6, cb.WEDDING.z0 - 2, -Math.PI / 2 - 0.6); cb.CameraRig.yaw = Math.PI / 2 + 0.9; cb.CameraRig.pitch = 0.15; }, p0.day);
  await step(4);
  const w0 = await ev(() => { const cb = window.__cb, Wd = cb.Wedding; return { built: Wd.built, peds: Wd.peds.length, mate: !!Wd.mate }; });
  ok('the wedding day: chairs on the sand, the arch, the guests, your partner waiting', w0.built && w0.peds > 15 && w0.mate, w0);
  await ev(() => { const cb = window.__cb; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  await shot('wedding-setting');
  await ev(() => { const cb = window.__cb, A = cb.Wedding.askAt; cb.Player.place(A.x, A.z, Math.PI); });
  await step(1);
  const pr = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => window.__cb.Wedding.interact());
  await step(3);
  await shot('wedding-waiting');
  await step(8);
  await shot('wedding-aisle');
  await step(6);
  const w1 = await ev(() => { const cb = window.__cb, Wd = cb.Wedding; return { ph: Wd.cer && Wd.cer.ph, d: Wd.mate && +Math.hypot(Wd.mate.x - cb.Player.x, Wd.mate.z - cb.Player.z).toFixed(1) }; });
  await shot('wedding-vows');
  await step(12.5);
  await shot('wedding-kiss');
  await step(9);
  const w2 = await ev(() => { const cb = window.__cb, c = cb.Dating.S.people.find(q => q.stage === 'partner'); return { act: !!cb.Acts.cur, married: !!c.married, done: cb.Save.d.wedding.done, cash: cb.Save.d.cash }; });
  ok('the ceremony ($15,000): down the aisle, the vows, the kiss. Married', /Get married/.test(pr) && w1.ph === 'vows' && w1.d < 2 && !w2.act && w2.married && w2.done && w2.cash === 16500, { pr, ...w1, ...w2 });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
