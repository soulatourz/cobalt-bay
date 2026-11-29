// ---------- V190: tagging over the gangs' tags ----------
// node test/play.mjs tagsview
export async function tagsview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 15; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Save.d.cash = 1000; });
  const a = await ev(() => {
    const cb = window.__cb, T = cb.Tags, by = {};
    for (const s of T.spots) by[s.Z.id] = (by[s.Z.id] || 0) + 1;
    const inZone = T.spots.every(s => s.x >= s.Z.x0 - 1 && s.x <= s.Z.x1 + 1 && s.z >= s.Z.z0 - 1 && s.z <= s.Z.z1 + 1);
    const open = T.spots.every(s => cb.pointFree(s.x + s.nx * 1.6, s.z + s.nz * 1.6, 0.5));
    return { n: T.spots.length, by, inZone, open, gangs: [...new Set(T.spots.map(s => s.gang))] };
  });
  ok('the gangs\' tags: four to a zone in all eight zones, on walls facing open ground, orange for the Rust Line, blue for Tidewater', a.n >= 28 && Object.keys(a.by).length === 8 && a.inZone && a.open && a.gangs.length === 2, a);
  // up to one with no paint
  const go = async (i) => ev((i) => { const cb = window.__cb, s = cb.Tags.spots[i]; cb.Player.place(s.x + s.nx * 1.2, s.z + s.nz * 1.2, Math.atan2(-s.nx, -s.nz)); cb.CameraRig.yaw = Math.atan2(-s.nx, -s.nz) + Math.PI + 0.4; return { id: s.id, gang: s.gang }; }, i);
  const s0 = await go(0);
  await step(1);
  await shot('tag-theirs');
  const b = await ev(() => { const cb = window.__cb, T = cb.Tags; const pr = T.prompt(k => k); const r = T.interact(); return { pr, r, act: !!cb.Acts.cur, toast: window.__toasts.slice(-1)[0], blips: T.blips().length }; });
  ok('up to one without paint: it tells you Rook Outfitters sells it; nothing on the map yet', /Spray paint at Rook Outfitters/.test(b.pr || '') && b.r && !b.act && /You need spray paint/.test(b.toast || '') && b.blips === 0, { s0, b });
  // buy paint at the arms counter
  const c = await ev(() => { const cb = window.__cb, T = cb.Tags, it = T.items()[0], c0 = cb.Save.d.cash; cb.Money.pay(it.price); it.custom(); return { name: it.name, paid: c0 - cb.Save.d.cash, cans: cb.Save.d.tags.cans, blips: T.blips().length, pr: T.prompt(k => k) }; });
  ok('spray paint at Rook Outfitters ($30, six cans): their tags show on the map', c.paid === 30 && c.cans === 6 && c.blips >= 4 && /Spray over the (Rust Line|Tidewater boys)'s tag/.test(c.pr || ''), c);
  // E: over it with yours
  const c0 = await ev(() => window.__cb.Save.d.cash);
  await ev(() => window.__cb.Tags.interact());
  await step(1.2); await shot('tag-spraying');
  await step(1.8);
  const d = await ev(() => { const cb = window.__cb, T = cb.Tags, s = T.spots[0]; return { done: !!cb.Save.d.tags.done[s.id], cans: cb.Save.d.tags.cans, mine: s.mesh.material.map === T.tex.you, act: !!cb.Acts.cur, toast: window.__toasts.slice(-1)[0], cash: cb.Save.d.cash }; });
  await shot('tag-yours');
  ok('E: a couple of seconds with the can and it\'s your tag over theirs (a can used, $150)', d.done && d.cans === 5 && d.mine && !d.act && d.cash === c0 + 150 && /Tagged over/.test(d.toast || ''), d);
  // stop part way: theirs is still there
  await go(1); await step(0.4);
  await ev(() => window.__cb.Tags.interact());
  await step(1);
  await ev(() => window.__cb.Acts.skip());
  await step(0.5);
  const e = await ev(() => { const cb = window.__cb, T = cb.Tags, s = T.spots[1]; return { done: !!cb.Save.d.tags.done[s.id], cans: cb.Save.d.tags.cans, theirs: s.mesh.material.map === T.tex[s.gang], op: s.mesh.material.opacity }; });
  ok('stop part way (E) and their tag\'s still there, the can not used up', !e.done && e.cans === 5 && e.theirs && e.op === 1, e);
  // with their crew on the corner: they come for you
  const f0 = await ev(() => {
    const cb = window.__cb, T = cb.Tags, s = T.spots[2], Tu = cb.Turf;
    const H = { x: s.x + s.nx * 8, z: s.z + s.nz * 8, gang: s.gang, peds: [], hostile: false, kills: 0, Z: s.Z };
    for (let k = 0; k < 3; k++) { const p = cb.Peds.spawnAt(H.x + k, H.z, { tag: 'turf', noMind: false }); if (p) H.peds.push(p); }
    Tu.hang.push(H); window.__H = H; return { peds: H.peds.length };
  });
  await go(2); await step(0.3);
  await ev(() => window.__cb.Tags.interact());
  await step(3.2);
  const f = await ev(() => ({ hostile: window.__H.hostile, toast: window.__toasts.slice(-3) }));
  ok('do it with their crew on the corner and they come for you', f0.peds > 0 && f.hostile && f.toast.some(t => /Their crew saw that/.test(t)), { f0, f });
  await ev(() => { const cb = window.__cb; for (const p of window.__H.peds) if (!p.removed) p.remove(); cb.Turf.hang.length = 0; cb.Player.health = 100; });
  // the last one: the lot
  const g0 = await ev(() => { const cb = window.__cb, T = cb.Tags, S = cb.Save.d.tags; for (const s of T.spots.slice(0, -1)) S.done[s.id] = true; S.cans = 2; return { c: cb.Save.d.cash }; });
  await go(a.n - 1); await step(0.3);
  await ev(() => window.__cb.Tags.interact());
  await step(3.2);
  const g = await ev(() => { const cb = window.__cb; return { all: cb.Save.d.tags.all, cash: cb.Save.d.cash, big: window.__bigs.slice(-1)[0], blips: cb.Tags.blips().length }; });
  ok('the last one: every gang tag in the city under yours, $5,000, and the news wants to know who you are', g.all && g.cash === g0.c + 150 + 5000 && /All their tags/.test(g.big || '') && g.blips === 0, { g0, g });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
