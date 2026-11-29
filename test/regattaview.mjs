// ---------- V185: the Bay Regatta ----------
// node test/play.mjs regattaview
export async function regattaview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 12; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 5000; const S = cb.REGATTA.start, v = cb.Vehicles.spawn('speedboat', S.x - 30, S.z - 20, 0.6, {}); v.y = cb.WATER_Y; cb.Player.place(S.x - 30, S.z - 20, 0.6); cb.Game.enterVehicle(v); window.__rb = v; });
  await step(1.5);
  // the course: every leg over open water, deep enough, clear of the jetty and the marina, the buoys on the water
  const a = await ev(() => {
    const cb = window.__cb, R = cb.Regatta, G = R.gates, B = cb.Boat, bad = [];
    let prev = G[G.length - 1];
    for (const g of G) {
      const L = Math.hypot(g.x - prev.x, g.z - prev.z);
      for (let d = 0; d <= L; d += 8) for (const w of [-12, 0, 12]) {
        const x = prev.x + (g.x - prev.x) * d / L + g.nz * w, z = prev.z + (g.z - prev.z) * d / L - g.nx * w;
        const wy = B.water(x, z), fl = B.floor(x, z);
        if (!(wy > -50) || wy - fl < 1.6) bad.push([Math.round(x), Math.round(z), +(wy - fl).toFixed(1)]);
      }
      prev = g;
    }
    return { gates: G.length, bad: bad.slice(0, 12), nbad: bad.length, blip: R.blips().map(b => b.name) };
  });
  ok('the Bay Regatta: seven gates and the line, every leg over open water deep enough to race on (and on the map by day)', a.gates === 8 && a.nbad === 0 && a.blip.includes('Bay Regatta'), a);
  // onto the line, slow: the prompt (not at night)
  await ev(() => { const cb = window.__cb, v = window.__rb, S = cb.REGATTA.start; v.x = S.x + 3; v.z = S.z; v.vx = v.vz = 0; });
  await step(0.5);
  const b = await ev(() => { const cb = window.__cb, R = cb.Regatta; const day = R.prompt(k => k); cb.Time.hour = 22; R.update(0.016); const night = R.prompt(k => k); cb.Time.hour = 12; R.update(0.016); return { day, night, vis: R.mesh.visible }; });
  ok('stop on the start line in a boat by day: T to race ($250 in); after dark there\'s no regatta', /Bay Regatta/.test(b.day || '') && !b.night && b.vis, b);
  // T: the entry, three rivals abreast, the countdown
  const c = await ev(() => { const cb = window.__cb, R = cb.Regatta, c0 = cb.Save.d.cash; const t = R.tryT(); const r = R.race; return { t, paid: c0 - cb.Save.d.cash, rivals: r && r.rivals.length, abreast: r && r.rivals.map(q => +Math.hypot(q.v.x - r.v.x, q.v.z - r.v.z).toFixed(0)), boats: r && r.rivals.every(q => q.v.t.boat) }; });
  await step(1.2); await shot('regatta-lineup');
  await step(2.2);
  const c2 = await ev(() => { const R = window.__cb.Regatta.race; return { t: R && +R.t.toFixed(1), bigs: window.__bigs.slice(-4) }; });
  ok('T: $250 in, three rival speedboats line up abreast, three-two-one, GO', c.t && c.paid === 250 && c.rivals === 3 && c.abreast.every(d => d > 4 && d < 25) && c.boats && c2.t > 0 && c2.bigs.some(s => /^GO/.test(s)), { c, c2 });
  // a missed gate doesn't count: across its line well wide of the buoys
  const m = await ev(() => { const cb = window.__cb, R = cb.Regatta, v = window.__rb, g = R.gates[0], w = 30; v.x = g.x - g.nx * 6 + g.nz * w; v.z = g.z - g.nz * 6 - g.nx * w; v.vx = v.vz = 0; R.race.me.s = null; R.update(0.016); v.x = g.x + g.nx * 4 + g.nz * w; v.z = g.z + g.nz * 4 - g.nx * w; R.update(0.016); const S = cb.REGATTA.start; v.x = S.x; v.z = S.z; v.h = Math.atan2(g.x - S.x, g.z - S.z); R.race.me.s = null; return { gate: R.race.me.gate, toast: window.__toasts.slice(-1)[0] }; });
  ok('across a gate\'s line but wide of its buoys: it doesn\'t count ("come round for it")', m.gate === 0 && /Missed the gate/.test(m.toast || ''), m);
  // race it: an autopilot steers at the middle of the next gate, flat out
  await ev(() => {
    const cb = window.__cb, R = cb.Regatta, F0 = cb.Fuel.throttle.bind(cb.Fuel);
    cb.Fuel.throttle = (v, t) => {
      const r = R.race; if (!r || v !== r.v || r.me.fin !== null) return F0(v, t);
      const g = R.gates[Math.min(r.me.gate, R.gates.length - 1)], tx = g.x + g.nx * 8, tz = g.z + g.nz * 8;
      const d = Math.atan2(tx - v.x, tz - v.z) - v.h, w = Math.atan2(Math.sin(d), Math.cos(d));
      cb.Input.state.steer = Math.max(-1, Math.min(1, -w * 2.2)); cb.Input.state.boost = Math.abs(w) < 0.3; return Math.abs(w) > 1.2 ? 0.55 : 1;
    };
  });
  let mid = null, fin = null, last = null;
  for (let k = 0; k < 200; k++) {
    await step(1);
    const s = await ev(() => { const R = window.__cb.Regatta.race; return R ? { gate: R.me.gate, t: +R.t.toFixed(1), riv: R.rivals.map(q => q.gate), sep: +Math.min(...R.rivals.flatMap((a, i) => R.rivals.slice(i + 1).map(b => Math.hypot(a.v.x - b.v.x, a.v.z - b.v.z)))).toFixed(1), fin: R.me.fin } : { over: true, S: window.__cb.Save.d.regatta, bigs: window.__bigs.slice(-2) }; });
    if (!mid && s.gate >= 3) { mid = s; await shot('regatta-race'); }
    if (s.over) { fin = s; break; }
    last = s;
  }
  ok('round the bay: through the gates in order, the rivals racing the same course (and spread across it, not on top of each other)', mid && last && last.riv.every(g => g >= 5) && mid.sep > 3, { mid, last });
  const place = fin && fin.bigs && fin.bigs.map(s => s.match(/^(You win|2nd|3rd|4th)/)).find(Boolean);
  const want = place ? { 'You win': 1500, '2nd': 700, '3rd': 300, '4th': 0 }[place[1]] : -1;
  const cash = await ev(() => window.__cb.Save.d.cash);
  ok('back across the line: placed, paid by place (1st $1,500 · 2nd $700 · 3rd $300), the time kept', fin && fin.S && fin.S.races === 1 && fin.S.best > 30 && place && cash === 5000 - 250 + want && fin.S.earned === want, { fin, place: place && place[1], cash });
  await step(0.5); await shot('regatta-finish');
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
