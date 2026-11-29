// ---------- V157: animals in the city: dog walkers, cats, squirrels, rats ----------
// node test/play.mjs petsview
export async function petsview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__says = []; cb.HUD.say = (a, b) => window.__says.push(b); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  // a spot in each kind of place: a sidewalk in Northridge, the park, downtown
  const spots = await ev(() => {
    const cb = window.__cb, out = {};
    for (let z = 30; z < 940; z += 23) for (let x = 30; x < 2860; x += 29) {
      const d = cb.districtAt(x, z); if (out[d]) continue;
      if (cb.onRoad(x, z) || !cb.pointFree(x, z, 1.2)) continue;
      if ((d === 'N' || d === 'G' || d === 'D') && cb.onRoad(x + 8, z) ) out[d] = { x, z };
    }
    return out;
  });
  console.log('SPOTS', JSON.stringify(spots));
  const N = spots.N || { x: 200, z: 100 };
  await ev(([x, z]) => { const cb = window.__cb; cb.Time.hour = 8; cb.Player.place(x, z, 0); }, [N.x, N.z]);
  await step(12);
  const pop = await ev(() => { const cb = window.__cb, k = {}; for (const a of cb.Pets.list) k[a.kind] = (k[a.kind] || 0) + 1; return { k, peds: cb.Peds.list.length }; });
  ok('out in Northridge in the morning: a cat or two about', (pop.k.cat || 0) >= 1, pop);
  // a close look: a dog walker and a cat by the camera
  const set = await ev(([x, z]) => {
    const cb = window.__cb, P = cb.Pets, L = cb.CityLife;
    // (a walker: wait for one, or call one up)
    for (let k = 0; k < 40 && !(L.walkers || []).some(w => !w.gone); k++) { const r = Math.random; let q = k * 0.0241 % 1; Math.random = () => (q = (q * 9301 + 0.0497) % 1) * 0.1; try { L.spawnWalker(); } finally { Math.random = r; } }
    const w = (L.walkers || []).find(w2 => !w2.gone);
    if (!w) return null;
    w.p.x = x + 4; w.p.z = z + 2; w.dog.x = x + 4.8; w.dog.z = z + 2.5; w.p.state = 'idle'; w.p.timer = 30;
    window.__walker = w;
    window.__cat = P.mk('cat', x - 2.5, z + 3, { col: P.coat([['#c87a3a', '#d08444', '#a86430']]), state: 'sit', next: 99 });
    return { px: w.p.x, pz: w.p.z };
  }, [N.x, N.z]);
  await step(1.5);
  const cam = async (px, py, pz, lx, ly, lz, s = 1) => { await ev(([a, b, c, d, e, f]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(a, b, c); C.lookAt(d, e, f); }; }, [px, py, pz, lx, ly, lz]); await step(s); };
  const ct = await ev(() => { const a = window.__cat; return { x: a.x, z: a.z, y: a.y }; });
  await cam(ct.x + 1.6, ct.y + 0.8, ct.z + 1.2, ct.x, ct.y + 0.15, ct.z, 0.5); await shot('cat');
  if (set) {
    const dg = await ev(() => { const d = window.__walker.dog; return { x: d.x, z: d.z, y: window.__cb.groundHeight(d.x, d.z) }; });
    await cam(dg.x + 3, dg.y + 1.5, dg.z + 2.5, dg.x, dg.y + 0.5, dg.z, 0.5); await shot('dog-walker');
    // pet the dog
    await ev(() => { const cb = window.__cb, d = window.__walker.dog; cb.CameraRig.update = cb.CameraRig._u; cb.Player.place(d.x + 1.0, d.z, 0); });
    await step(0.1);
    const pet = await ev(() => { const cb = window.__cb; const pr = cb.Pets.prompt(k => k); const r = cb.Pets.interact(); return { pr, r, t: window.__toasts.slice(-1)[0], wag: +window.__walker.dog.wag.toFixed(2) }; });
    ok('E by a dog out on its walk: you pet it, its tail going', pet.r && /Pet the dog/.test(pet.pr || '') && pet.wag > 1, pet);
  } else ok('a dog walker to meet', false, 'no walker');
  // rush the cat: it bolts
  await ev(() => { const cb = window.__cb, a = window.__cat; a.trust = false; cb.CameraRig.update = cb.CameraRig._u; cb.Player.place(a.x + 0.7, a.z, 0); });
  await step(0.6);
  const cf = await ev(() => ({ st: window.__cat.state }));
  ok('crowd a cat and it bolts', cf.st === 'flee', cf);
  // the park: a squirrel goes up a tree when you come near
  const G = spots.G || { x: 1200, z: 400 };
  const sq = await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z, 0); const a = cb.Pets.mk('squirrel', x + 12, z, { state: 'forage', next: 99 }); window.__sq = a; return true; }, [G.x, G.z]);
  await step(0.5);
  const sqp = await ev(() => { const a = window.__sq; return { x: a.x, z: a.z, y: a.y }; });
  await cam(sqp.x + 1.5, sqp.y + 0.7, sqp.z + 1.0, sqp.x, sqp.y + 0.05, sqp.z, 0.4); await shot('squirrel');
  await ev(() => { const cb = window.__cb, a = window.__sq; cb.CameraRig.update = cb.CameraRig._u; cb.Player.place(a.x + 3, a.z, 0); });
  await step(3);
  const sq2 = await ev(() => { const cb = window.__cb, a = window.__sq; return { st: a.state, climb: a.climb || 0, gone: !cb.Pets.list.includes(a) }; });
  ok('a squirrel in the park runs up a tree when you come near', sq && (sq2.st === 'climb' || sq2.st === 'dash' || sq2.gone), sq2);
  // downtown after dark: rats along the walls
  const D = spots.D || { x: 900, z: 300 };
  await ev(([x, z]) => { const cb = window.__cb; cb.Time.hour = 23.5; cb.Player.place(x, z, 0); }, [D.x, D.z]);
  await step(10);
  const rats = await ev(() => window.__cb.Pets.list.filter(a => a.kind === 'rat').length);
  ok('downtown after dark there are rats about', rats >= 1, { rats });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
