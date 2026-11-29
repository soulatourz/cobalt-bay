// ---------- V169: the Rust Saints MC ----------
// node test/play.mjs bikerview
export async function bikerview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 17.5; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.CameraRig._u = cb.CameraRig.update; cb.Player.place(1210, 408, 0); });
  await step(1.5);
  // a pack turns up: three to five choppers, single file, the same way
  let pk = null;
  for (let k = 0; k < 6 && !pk; k++) { pk = await ev(() => { const cb = window.__cb, p = cb.Bikers.spawn(); return p ? { n: p.bikes.length, types: p.bikes.map(v => v.t.key), where: p.where } : null; }); if (!pk) await step(1); }
  if (!pk) { ok('a Rust Saints pack turns up', false, 'no pack could be placed'); console.log(`CHECKS 0/1`); return; }
  await step(4);
  const r = await ev(() => { const cb = window.__cb, p = cb.Bikers.packs[0], B = p.bikes; let gap = 0; for (let i = 1; i < B.length; i++) gap = Math.max(gap, Math.hypot(B[i].x - B[i - 1].x, B[i].z - B[i - 1].z)); return { moving: B.filter(v => v.speed > 5).length, gap: +gap.toFixed(1), cruise: B[0].ai.cruise, news: cb.Radio.newsLine() }; });
  await ev(() => { const cb = window.__cb, B = cb.Bikers.packs[0].bikes, v = B[0]; cb.CameraRig.update = () => { const C = cb.camera, L = B[B.length - 1]; C.position.set(L.x - Math.sin(L.h) * 9 + Math.cos(L.h) * 4, L.y + 3.2, L.z - Math.cos(L.h) * 9 - Math.sin(L.h) * 4); C.lookAt(v.x, v.y + 1, v.z); }; });
  await step(1); await shot('pack');
  ok('a Rust Saints pack: three to five choppers riding single file at their steady pace; on the radio\'s news', pk && pk.n >= 3 && pk.n <= 5 && pk.types.every(t => t === 'chopper') && r.moving >= pk.n - 1 && r.gap < 45 && r.cruise === 12.5 && r.news && /Rust Saints/.test(r.news.text), { pk, r });
  // hit one: the whole pack gets off and comes for you, guns out
  const h = await ev(() => { const cb = window.__cb, p = cb.Bikers.packs[0]; p.bikes[1].damage(40, cb.Player); return { hostile: p.hostile, peds: p.peds.length, armed: p.peds.filter(q => q.gunType && q.hostile).length, bikes: p.bikes.length }; });
  await step(1.5);
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; });
  await step(0.5); await shot('off');
  ok('hit one and the whole pack gets off the bikes and comes for you, armed', h.hostile && h.peds === h.bikes && h.armed === h.peds, h);
  // down they go: the bikes are yours
  const d = await ev(() => { const cb = window.__cb, p = cb.Bikers.packs[0]; for (const q of p.peds) if (!q.dead) q.die(1, 1, 0, 8, 60); return 1; });
  await step(1);
  const e = await ev(() => { const cb = window.__cb, p = cb.Bikers.packs[0]; return { beaten: !!(p && p.beaten), toast: window.__toasts.some(t => /Rust Saints are down/.test(t)), free: p ? p.bikes.filter(v => !v.removed && !v.dead && (!v.ai || v.ai.mode === 'idle') && !v.driver).length : 0 }; });
  ok('take them down: the pack\'s beaten, their bikes left standing', d && e.beaten && e.toast && e.free >= 2, e);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
