// ---------- V220: lowrider night and the hop-off ----------
// node test/play.mjs lowview
export async function lowview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear');
    window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); };
    cb.Save.d.settings.tips = false; cb.Save.d.day = 5; cb.Time.hour = 20.5; cb.Save.d.lowride = null; cb.Save.d.cash = 5000;
  });
  const a = await ev(() => { const cb = window.__cb, L = cb.Lowride, s = L.site; if (!s) return null; const p = s.pit; cb.Player.place(p.x + Math.cos(p.h) * 9, p.z - Math.sin(p.h) * 9, p.h); return { pit: [Math.round(p.x), Math.round(p.z)], spots: s.spots.length, d: Math.round(Math.hypot(p.x - 459, p.z - 578)), day: cb.Time.weekday(), on: L.on(), blip: L.blips().map(b => b.name) }; });
  await step(1.5);
  const b = await ev(() => { const cb = window.__cb, L = cb.Lowride; return { built: L.built, cars: L.cars.length, hydro: L.cars.filter(v => v.hydro).length, low: L.cars.filter(v => v.mods && /candy|flake/.test(v.mods.finish) && /wire|dish/.test(v.mods.rim) && v.mods.tyre === 'white').length, crowd: L.crowd.length, dance: L.crowd.filter(p => p.state === 'party').length, pit: L.props[0].visible }; });
  ok('Saturday night: the lowrider clubs\' lot (the nearest big one to Slow Roll Customs), a dozen lowriders on hydraulics, a crowd, a couple dancing, the hop pit', a && a.on && a.day === 'Saturday' && a.blip.includes('Lowrider night') && a.d < 700 && b.built && b.cars >= 8 && b.hydro === b.cars && b.low === b.cars && b.crowd >= 10 && b.dance >= 1 && b.pit, { a, b });
  await shot('lowride-lot');
  // one of theirs hops, and the caller calls it
  await ev(() => { const L = window.__cb.Lowride; L.npc = null; L.npcT = 0; L.best.inches = 0; });
  let peak = 0;
  for (let k = 0; k < 22; k++) { await step(0.5); const y = await ev(() => { const N = window.__cb.Lowride.npc; return N ? N.hy : 0; }); if (y > peak) { peak = y; if (y > 0.5) await shot('lowride-npc-hop'); } }
  const c = await ev(() => { const L = window.__cb.Lowride; return { best: L.best.inches, who: L.best.who, toast: window.__toasts.filter(t => /Hop pit/.test(t)).slice(-1)[0], npc: !!L.npc }; });
  ok('one of the clubs\' cars hops in the pit (the body up off the wheels), and the height\'s called', peak > 0.25 && c.best > 10 && /Hop pit: .* inches/.test(c.toast || '') && !c.npc, { peak: +peak.toFixed(2), c });
  // no hydraulics, no hop
  const d = await ev(() => {
    const cb = window.__cb, L = cb.Lowride, p = L.site.pit, key = k => '[' + k + ']';
    L.npcT = 1e9;
    const v = cb.Vehicles.spawn('sedan', p.x, p.z, p.h, {}); window.__plain = v; cb.Player.place(p.x + 3, p.z, 0); cb.Game.enterVehicle(v);
    return null;
  });
  await step(0.6);
  const d2 = await ev(() => { const cb = window.__cb, L = cb.Lowride, key = k => '[' + k + ']'; const pr = L.prompt(key); const t = L.tryT(); return { pr, t, hop: !!L.hop }; });
  ok('roll into the pit with no hydraulics and you\'re turned away (Slow Roll can fit them)', /No hydraulics/.test(d2.pr || '') && d2.t && !d2.hop, d2);
  // your hop-off: a perfect rhythm
  await ev(() => { const cb = window.__cb, L = cb.Lowride, v = window.__plain, p = L.site.pit; cb.Game.exitVehicle(true); v.remove(); const w = cb.Vehicles.spawn('sedan', p.x, p.z, p.h, {}); cb.Mods.apply(w, { paint: '#560b17', finish: 'candy', rim: 'wire', tyre: 'white', stance: 2, hydro: true }); window.__low = w; cb.Player.place(p.x + 3, p.z, 0); cb.Game.enterVehicle(w); });
  await step(0.6);
  const e0 = await ev(() => {
    const cb = window.__cb, L = cb.Lowride, key = k => '[' + k + ']';
    L.best.inches = 30; L.best.who = 'Big Mike, Bay Royals';
    const pr = L.prompt(key), c0 = cb.Save.d.cash, t = L.tryT(); window.__c1 = cb.Save.d.cash;
    // (the switch tapped just as the wheels touch down, every time)
    window.__t0 = L.tick; L.tick = function (dt) { const J = this.hop; if (J && J.hy === 0 && cb.Game.time - J.land > 0.03 && cb.Game.time - J.land < 0.2 && !J.tt) { J.tt = true; this.tap(); } if (J && J.hy > 0) J.tt = false; return window.__t0.call(this, dt); };
    return { pr, t, hop: !!L.hop, paid: c0 - cb.Save.d.cash, c1: cb.Save.d.cash };
  });
  let top = 0;
  for (let k = 0; k < 44; k++) { await step(0.5); const y = await ev(() => { const L = window.__cb.Lowride; return L.hop ? L.hop.hy : -1; }); if (y < 0) break; if (y > top) { top = y; if (y > 1.1) await shot('lowride-your-hop'); } }
  const e = await ev(() => { const cb = window.__cb, L = cb.Lowride, S = L.S(); L.tick = window.__t0; return { hop: !!L.hop, best: L.best, S, big: window.__bigs.slice(-1)[0], got: cb.Save.d.cash - window.__c1 }; });
  ok('the hop-off ($100): tap Z right as the wheels touch down and each hop goes higher; beat the night\'s best for $1,500 and the trophy', /Hop-off/.test(e0.pr || '') && e0.t && e0.hop && e0.paid === 100 && !e.hop && top > 1.2 && e.best.who === 'You' && e.best.inches > 50 && e.S.wins === 1 && e.S.best === e.best.inches && e.got === 1500 && /tonight's best/.test(e.big || ''), { e0, top: +top.toFixed(2), e });
  // off the beat: small hops
  await ev(() => {
    const cb = window.__cb, L = cb.Lowride; cb.Save.d.cash = 5000; L.tryT();
    window.__t0 = L.tick; L.tick = function (dt) { const J = this.hop; if (J && J.hy > 0.15 && J.H.vy < 0 && !J.tt) { J.tt = true; this.tap(); } if (J && J.hy === 0 && cb.Game.time - J.land > 0.45 && !J.tt2) { J.tt2 = true; this.tap(); } if (J && J.hy > 0.3) { J.tt = false; } if (J && J.hy > 0) J.tt2 = false; return window.__t0.call(this, dt); };
  });
  for (let k = 0; k < 44; k++) { await step(0.5); if (await ev(() => !window.__cb.Lowride.hop)) break; }
  const f = await ev(() => { const cb = window.__cb, L = cb.Lowride; L.tick = window.__t0; return { big: window.__bigs.slice(-1)[0], wins: L.S().wins, tries: L.S().tries }; });
  ok('tap off the beat (in the air, or late) and the rhythm\'s gone: small hops, no prize', /Hop-off \| (\d+) inches · tonight's best/.test(f.big || '') && +(f.big.match(/\| (\d+) inches/) || [0, 99])[1] < 25 && f.wins === 1 && f.tries === 2, f);
  // drive out of the pit mid-hop: it's off
  await ev(() => { const cb = window.__cb, L = cb.Lowride; L.tryT(); });
  await step(0.3);
  await ev(() => { const cb = window.__cb, v = window.__low, L = cb.Lowride, p = L.site.pit; v.x += Math.sin(p.h) * 9; v.z += Math.cos(p.h) * 9; });
  await step(0.3);
  const g = await ev(() => { const L = window.__cb.Lowride; return { hop: !!L.hop, toast: window.__toasts.slice(-1)[0] }; });
  ok('leave the pit and the hop-off\'s over', !g.hop && /left the pit/.test(g.toast || ''), g);
  // only on Saturday nights
  const h = await ev(() => { const cb = window.__cb, L = cb.Lowride, r = {}; cb.Save.d.day = 4; cb.Time.hour = 20.5; r.friday = L.on(); cb.Save.d.day = 5; cb.Time.hour = 15; r.afternoon = L.on(); cb.Time.hour = 23.5; r.late = L.on(); return r; });
  ok('Saturdays only, from seven till midnight', !h.friday && !h.afternoon && h.late, h);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
