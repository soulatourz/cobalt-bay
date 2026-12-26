// ---------- V78: Cars & Coffee on a Sunday morning ----------
// node test/play.mjs carshow
export async function carshow({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const m = await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 10; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.day = 6; cb.Save.d.show = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const M = cb.StreetRace.meets[0], q = cb.StreetRace.at(M, 40, 9);
    P.place(q.x, q.z, M.h); cb.CameraRig.yaw = M.h + Math.PI + 0.5; cb.CameraRig.pitch = 0.15;
    return { sx: M.sx, sz: M.sz };
  });
  await step(3);
  const s0 = await ev(() => { const C = window.__cb.Carshow; return { built: C.built, cars: C.cars.length, peds: C.peds.length, truck: !!C.truck }; });
  ok('a Sunday morning: a dozen cars done up along the street, their owners and people looking, the coffee truck', s0.built && s0.cars >= 10 && s0.peds >= 20 && s0.truck, s0);
  await shot('cars-and-coffee');
  // a coffee
  await ev(() => { const cb = window.__cb, C = cb.Carshow; cb.Player.place(C.coffeeAt.x, C.coffeeAt.z, 0); });
  await step(0.5);
  const c0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }));
  await ev(() => window.__cb.Carshow.interact());
  const c1 = await ev(() => window.__cb.Save.d.cash);
  ok('the coffee truck: a coffee, $4', /coffee/.test(c0.prompt) && c1 === c0.cash - 4, [c0, c1]);
  // your car: a hypercar in chrome, clean, to the entry table
  await ev(() => {
    const cb = window.__cb, C = cb.Carshow, e = C.entry, M = C.meet;
    const v = cb.Vehicles.spawn('hyper', e.x, e.z, M.h, {});
    cb.Mods.apply(v, { paint: '#c4121b', finish: 'chrome', livery: 'twin', rim: cb.MOD_RIMS ? cb.MOD_RIMS[2].id : 1, spoiler: 'stock', stance: 2, neon: '#3ad8ff', tint: 2 });
    v.dirt = 0; v.mud = 0; v.health = 1000;
    cb.Game.enterVehicle(v); window.__myShow = v;
  });
  await step(0.6);
  const e0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }));
  await ev(() => window.__cb.Carshow.tryT());
  await step(1.5);
  const e1 = await ev(() => { const cb = window.__cb, C = cb.Carshow, v = window.__myShow; return { mine: C.mine === v, inCar: cb.Player.vehicle === v, parked: Math.hypot(v.x - C.mySpot.p.x, v.z - C.mySpot.p.z) < 1, cash: cb.Save.d.cash, score: C.score(v) }; });
  ok('at the entry table: "T Enter your car" ($20), and it\'s parked in the line', /Enter your/.test(e0.prompt) && e1.mine && !e1.inCar && e1.parked && e1.cash === e0.cash - 20, [e0.prompt, e1]);
  await shot('in-the-line');
  // noon: the judges
  await ev(() => { window.__cb.Time.hour = 12.02; });
  await step(1);
  const j0 = await ev(() => { const cb = window.__cb; return { show: cb.Save.d.show, cash: cb.Save.d.cash, big: document.getElementById('bigTitle') ? document.getElementById('bigTitle').textContent : '' }; });
  ok('noon: the judging, and the chrome hypercar takes Best in Show ($1,000)', j0.show && j0.show.wins === 1 && j0.cash === e1.cash + 1000, j0);
  // a weekday
  await ev(() => { const cb = window.__cb; cb.Save.d.day = 8; cb.Time.hour = 10; });
  await step(1);
  const w0 = await ev(() => ({ built: window.__cb.Carshow.built }));
  ok('on a Tuesday: no show', !w0.built, w0);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
