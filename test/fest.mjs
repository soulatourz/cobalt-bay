// ---------- V73: Taste of Cobalt Bay, the food festival in the Central Green ----------
// node test/play.mjs fest
// A Saturday: the stalls, the people, buying at a stall (the stamp card, the free gelato after five), a seat at a
// picnic table, the lights at dusk, and nothing of it on a weekday.
export async function fest({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.day = 5; cb.Save.d.fest = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    P.place(cb.PARK ? cb.PARK.cx : 400, 400, Math.PI / 2);
    const F = cb.Fest; P.place(F.dj.x - 8, F.dj.z - 6.5, Math.PI / 2); cb.CameraRig.yaw = -Math.PI / 2; cb.CameraRig.pitch = 0.12; cb.Player.health = 50;
  });
  await step(8);
  const f0 = await ev(() => { const F = window.__cb.Fest; return { built: F.built, stalls: F.spots.length, vendors: F.vendors.filter(p => !p.removed).length, people: F.peds.length, tables: F.tables.length, blip: (F.blips()[0] || {}).desc }; });
  ok('a Saturday afternoon: the stalls up along the path, someone at each, people about, picnic tables', f0.built && f0.stalls >= 10 && f0.vendors === f0.stalls && f0.people >= 10 && f0.tables >= 8 && /festival/.test(f0.blip || ''), f0);
  await shot('festival');
  // buying
  const tried = [];
  for (let k = 0; k < 5; k++) {
    const r = await ev((k) => { const cb = window.__cb, F = cb.Fest, S = F.spots.filter(s => s.def.name !== 'GELATO')[k], P = cb.Player; P.place(S.ask.x, S.ask.z, S.h + Math.PI); return S.def.name; }, k);
    await step(0.4);
    const p = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash, hp: window.__cb.Player.health }));
    await ev(() => { window.__cb.Fest.interact(); });
    const q = await ev(() => ({ cash: window.__cb.Save.d.cash, hp: window.__cb.Player.health, card: window.__cb.Save.d.fest.tried.length }));
    tried.push({ stall: r, prompt: p.prompt, paid: p.cash - q.cash, hp: q.hp - p.hp, card: q.card });
    if (k === 0) await shot('stall');
  }
  ok('five stalls: each one\'s food, paid for, doing you good, a stamp each', tried.every(t => t.paid > 0 && /\(\$\d+\)/.test(t.prompt)) && tried[0].hp > 0 && tried[4].card === 5, tried);
  const g = await ev(() => { const cb = window.__cb, F = cb.Fest, S = F.spots.find(s => s.def.name === 'GELATO'); cb.Player.place(S.ask.x, S.ask.z, S.h + Math.PI); return null; });
  await step(0.4);
  const g0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }));
  await ev(() => { window.__cb.Fest.interact(); });
  const g1 = await ev(() => window.__cb.Save.d.cash);
  ok('with five stamps the gelato\'s free', /\(\$0\)/.test(g0.prompt) && g1 === g0.cash, [g0, g1, g]);
  // a picnic table
  await ev(() => { const cb = window.__cb, T = cb.Fest.tables[0]; cb.Player.place(T.x + 1.3, T.z, -Math.PI / 2); });
  await step(0.5);
  const s0 = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => { window.__cb.Meals.interact(); });
  await step(2);
  const s1 = await ev(() => ({ act: !!window.__cb.Acts.cur, seat: window.__cb.Meals.seat && window.__cb.Meals.seat.kind }));
  ok('a picnic table: "Sit down"', /Sit down/.test(s0) && s1.act, [s0, s1]);
  await ev(() => { window.__cb.Acts.skip && window.__cb.Acts.skip(); });
  await step(2);
  // dusk
  await ev(() => { const cb = window.__cb, F = cb.Fest; cb.Time.hour = 20.5; cb.Player.place(F.dj.x - 6, F.dj.z - 6.5, Math.PI / 2); cb.CameraRig.yaw = -Math.PI / 2; cb.CameraRig.pitch = 0.1; });
  await step(3);
  const l0 = await ev(() => ({ op: +window.__cb.Fest.bulbMat.opacity.toFixed(2) }));
  ok('at dusk the strings of lights come on', l0.op > 0.6, l0);
  await shot('dusk');
  // a weekday
  await ev(() => { const cb = window.__cb; cb.Save.d.day = 8; cb.Time.hour = 13; });
  await step(1);
  const w0 = await ev(() => ({ built: window.__cb.Fest.built, boxes: window.__cb.Fest.boxes[0].h }));
  ok('on a Tuesday: no festival', !w0.built && w0.boxes < 0, w0);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
