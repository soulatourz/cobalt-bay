// ---------- V184: dancing to the beat ----------
// node test/play.mjs danceview
export async function danceview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 23.5; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; const s = cb.Shops.list.find(q => q.kind === 'club' && q.D >= 6); window.__club = s; cb.Player.place(s.inn.x, s.inn.z, s.face); });
  await step(2);
  const a = await ev(() => {
    const cb = window.__cb, s = window.__club, rec = cb.Interiors.built.get(s.id), sp = rec && rec.spots.find(q => (typeof q.text === 'function' ? q.text() : q.text) === 'Dance');
    if (sp) { cb.Player.place(sp.x, sp.z, s.face); }
    return { inside: cb.Interiors.inside && cb.Interiors.inside.id === s.id, dancers: rec ? rec.peds.filter(p => p.dancer && !p.removed).length : 0, sp: !!sp };
  });
  await step(0.6);
  const b = await ev(() => { const cb = window.__cb, s = window.__club, rec = cb.Interiors.built.get(s.id), sp = rec.spots.find(q => q.text === 'Dance'); sp.fn(sp, s); return { dancing: cb.Player.dancing }; });
  await step(0.6);
  const b2 = await ev(() => { const cb = window.__cb, D = cb.DanceOff; return { on: D.on, ui: D.el && D.el.style.display, notes: D.notes.length }; });
  ok('in a nightclub at night, on the dance floor: dance, and the beat comes up with arrows dropping down the lanes', a.inside && a.dancers > 0 && a.sp && b.dancing && b2.on && b2.ui === 'block' && b2.notes > 0, { a, b, b2 });
  // the arrow keys don't walk you off the floor
  const x0 = await ev(() => ({ x: window.__cb.Player.x, z: window.__cb.Player.z }));
  await step(0.8, ['ArrowUp']);
  const c = await ev(() => { const P = window.__cb.Player; return { dancing: P.dancing, moved: +Math.hypot(P.x - window.__x0.x, P.z - window.__x0.z).toFixed(2) }; }).catch(() => null);
  const c2 = await ev((x0) => { const P = window.__cb.Player; return { dancing: P.dancing, moved: +Math.hypot(P.x - x0.x, P.z - x0.z).toFixed(2), combo: window.__cb.DanceOff.combo }; }, x0);
  ok('the arrows are the lanes now: you stay on the floor, dancing (a wrong press breaks the combo)', c2.dancing && c2.moved < 0.3, { c, c2 });
  // hit them on the beat: the combo, the vibe, the crowd, someone dancing over, the floor
  let shotTaken = false;
  for (let k = 0; k < 330; k++) {
    await step(0.08);
    await ev(() => { const D = window.__cb.DanceOff; for (const n of D.notes) if (!n.hit && !n.miss && Math.abs(D.t - n.at) < 0.05) D.key(window.__cb.DANCE.lanes[n.lane]); });
    if (k === 120 && !shotTaken) { shotTaken = true; await shot('dance'); }
    const done = await ev(() => window.__cb.DanceOff.peak && !!window.__cb.DanceOff.partner);
    if (done) break;
  }
  const d = await ev(() => { const cb = window.__cb, D = cb.DanceOff, q = D.partner, P = cb.Player; return { combo: D.combo, vibe: Math.round(D.vibe), peak: D.peak, partner: !!q, pd: q ? +Math.hypot(q.x - P.x, q.z - P.z).toFixed(2) : null, best: D.S().best, floors: D.S().floors, big: window.__bigs.slice(-1)[0], style: P.anim.danceStyle }; });
  await shot('dance-peak');
  ok('on the beat: the combo builds, the vibe climbs, someone dances their way over, and the floor\'s yours', d.combo >= 20 && d.peak && d.partner && d.pd < 2.5 && d.best >= 20 && d.floors === 1 && /floor's yours/.test(d.big || '') && d.style === 2, d);
  // stop hitting them: the combo's gone
  await step(3);
  const e = await ev(() => ({ combo: window.__cb.DanceOff.combo }));
  ok('let the arrows go by and the combo\'s gone', e.combo === 0, e);
  // Q: stop
  await ev(() => window.__cb.DanceOff.key('KeyQ'));
  await step(0.4);
  const f = await ev(() => { const cb = window.__cb; return { dancing: cb.Player.dancing, on: cb.DanceOff.on, ui: cb.DanceOff.el.style.display }; });
  ok('Q and you stop dancing; the lanes go', !f.dancing && !f.on && f.ui === 'none', f);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
