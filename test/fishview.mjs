// ---------- V160: fishing ----------
// node test/play.mjs fishview
export async function fishview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; cb.Time.hour = 18.2; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; });
  // a rod from the bait & tackle stand by the pier
  const S = await ev(() => { const cb = window.__cb, S = cb.FISHING.stands[0]; cb.Player.place(S.x, S.z + 1.4, Math.PI); cb.Save.d.cash = 500; return S; });
  await step(0.5);
  const b = await ev(() => { const cb = window.__cb; const pr = cb.Fishing.prompt(k => k); const r = cb.Fishing.interact(); return { pr, r, rod: cb.Fishing.S().rod, cash: cb.Save.d.cash }; });
  ok('buy a rod at the bait & tackle stand', b.r && b.rod && b.cash === 455 && /Buy a fishing rod/.test(b.pr || ''), b);
  await ev(([x, z]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(x + 4, 2.4, z + 4); C.lookAt(x, 1.2, z); }; }, [S.x, S.z]);
  await step(0.6); await shot('stand');
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; });
  // out at the end of the pier, looking out to sea: cast
  await ev(() => { const cb = window.__cb; cb.Player.place(831, 1081.5, 0); });
  await step(1);
  const c = await ev(() => { const cb = window.__cb; const pr = cb.Fishing.prompt(k => k); const r = cb.Fishing.interact(); return { pr, r, ph: cb.Fishing.st && cb.Fishing.st.ph, kind: cb.Fishing.st && cb.Fishing.st.W.kind }; });
  ok('at the end of the pier: E casts a line out to sea', c.r && /Cast a line/.test(c.pr || '') && c.ph === 'cast' && c.kind === 'sea', c);
  await step(1.5);
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(P.x + 4.5, P.y + 2.2, P.z - 2.5); C.lookAt(P.x, P.y + 1.2, P.z + 4); }; });
  await step(0.4); await shot('fishing');
  // a bite: strike, then the fight
  await ev(() => { const cb = window.__cb, s = cb.Fishing.st; s.bite = 0; });
  await step(0.3);
  const bt = await ev(() => window.__cb.Fishing.st && window.__cb.Fishing.st.ph);
  await ev(() => { const cb = window.__cb, s = cb.Fishing.st; if (s) s.fish = { name: 'Red snapper', kg: 2.4, v: 19, k: 0.4 }; });
  for (let k = 0; k < 14; k++) {
    const st = await ev(() => { const s = window.__cb.Fishing.st; return s ? { ph: s.ph, tension: s.tension, D: s.D } : null; });
    if (!st) break;
    if (st.ph === 'reel' && k === 2) await shot('reeling');
    await step(st.tension > 0.7 ? 0.5 : 0.8, st.tension > 0.7 ? [] : ['KeyE']);
  }
  const f = await ev(() => { const cb = window.__cb, F = cb.Fishing.S(); return { cooler: F.cooler.slice(), st: !!cb.Fishing.st, toasts: window.__toasts.slice(-3) }; });
  ok('a bite, strike, play it in without snapping the line: a fish in the cooler', bt === 'bite' && f.cooler.length === 1 && !f.st, { bt, f });
  // sell it
  await ev(() => { const cb = window.__cb, S = cb.FISHING.stands[0]; cb.CameraRig.update = cb.CameraRig._u; cb.Player.place(S.x, S.z + 1.4, Math.PI); });
  await step(0.4);
  const sl = await ev(() => { const cb = window.__cb, c0 = cb.Save.d.cash; const pr = cb.Fishing.prompt(k => k); const r = cb.Fishing.interact(); return { pr, r, got: cb.Save.d.cash - c0, left: cb.Fishing.S().cooler.length }; });
  ok('sell the catch at the stand', sl.r && sl.got === 19 && sl.left === 0, sl);
  console.log('CHECKS', checks.filter(c2 => c2[1]).length + '/' + checks.length);
}
