// ---------- V134: gulls over the coast, pigeons on the sidewalks that go up when something startles them ----------
// node test/play.mjs birds
export async function birds({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const cam = (f) => ev((f) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = new Function('cb', 'c', f).bind(null, cb, cb.camera); }, f);
  // 1. the beach at one in the afternoon: gulls over it
  await ev(() => { const cb = window.__cb; cb.Player.place(430, (cb.BEACH_Z0 || 950) - 6, Math.PI); });
  await step(2);
  const g = await ev(() => { const B = window.__cb.Birds, L = B.list.filter(b => b.gull && b.on); return { n: L.length, alt: L.map(b => Math.round(b.y)).slice(0, 8), drawn: B.im.count }; });
  ok('over the beach: gulls wheeling, at all heights', g.n >= 8 && g.alt.every(a => a > 3 && a < 60) && g.drawn >= g.n, g);
  await cam("const P = cb.Player; c.position.set(P.x, P.y + 1.7, P.z); c.lookAt(P.x, P.y + 14, P.z + 40);");
  await step(0.5); await shot('gulls');
  // 2. pigeons on a downtown sidewalk
  await ev(() => { const cb = window.__cb; cb.CameraRig.update = cb.CameraRig._u; cb.Player.place(3 * 80 + 40, 4 * 80 + 9.2, Math.PI / 2); });
  let grp = null;
  for (let i = 0; i < 12 && !grp; i++) { await step(0.5); grp = await ev(() => { const B = window.__cb.Birds, G = B.groups.find(G => G.members.length >= 5 && !G.flying); return G ? { x: G.x, z: G.z, n: G.members.length, st: G.members.map(b => b.st) } : null; }); }
  ok('on the sidewalks round you: a group of pigeons on the ground', grp && grp.st.every(s => s === 'ground'), grp);
  if (grp) {
    await cam(`c.position.set(${grp.x} + 3.2, 1.3, ${grp.z} + 2.2); c.lookAt(${grp.x}, 0.15, ${grp.z});`);
    await step(1.2); await shot('pigeons');
    // 3. a shot: up they go
    await ev(([x, z]) => { const cb = window.__cb, P = cb.Player; cb.Shots.fire(P, cb.WEAPONS.pistol, x + 6, 1.4, z, x + 6, 1.4, z + 20, 0.01); }, [grp.x, grp.z]);
    await step(1.6);
    const up = await ev(() => { const B = window.__cb.Birds, G = B.groups.find(G => G.flying); return G ? { flying: true, y: G.members.map(b => +b.y.toFixed(1)), flap: G.members.map(b => b.flap) } : null; });
    await shot('pigeons-up');
    ok('a shot nearby: they burst up together, wings going', up && up.y.filter(y => y > 2).length >= up.y.length * 0.7 && up.flap.every(f => f > 0.4), up);
    for (let i = 0; i < 12; i++) await step(1);
    const down = await ev(() => { const B = window.__cb.Birds; return B.groups.map(G => ({ flying: G.flying, ground: G.members.filter(b => b.st === 'ground').length, n: G.members.length })); });
    ok('a while later they come down again along the street', down.length && down.some(G => !G.flying && G.ground === G.n), down);
  }
  // 4. night: no gulls, no pigeons coming out
  await ev(() => { const cb = window.__cb; cb.Time.hour = 23.5; cb.Player.place(430, (cb.BEACH_Z0 || 950) - 6, Math.PI); });
  await step(2);
  const night = await ev(() => window.__cb.Birds.list.filter(b => b.gull && b.on).length);
  ok('at night the gulls are gone (roosting)', night === 0, night);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
