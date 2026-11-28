// ---------- V154: alligators and wading birds in the Glades ----------
// node test/play.mjs gatorview
export async function gatorview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  await ev(() => { const cb = window.__cb; cb.Time.hour = 10.5; cb.Player.place(-405, 1604, 0); });
  await step(8);
  const pop = await ev(() => { const cb = window.__cb; return { gators: cb.Gators.list.length, banks: cb.Gators.banks.length, waters: cb.Gators.waters.length, birds: cb.Waders.list.length, spots: cb.Waders.spots.length, states: cb.Gators.list.map(g => g.state) }; });
  ok('out in the Glades there are gators about, on the banks and in the water, and wading birds', pop.gators >= 6 && pop.birds >= 8 && pop.banks > 100 && pop.waters > 100, pop);
  // a close look: put one basking on a bank by the camera, jaws open; one cruising in the channel; birds in the shallows
  const set = await ev(() => {
    const cb = window.__cb, G = cb.Gators, W = cb.Waders, P = cb.Player;
    let best = null, bd = 1e9; for (const b of G.banks) { const d = Math.hypot(b.x - (-470), b.z - 1660); if (d < bd) { bd = d; best = b; } }
    G.list.length = 0;
    const mk = (x, z, h, state) => ({ x, z, h, y: cb.groundHeight(x, z), L: 3.4, sc: 3.4 / 3.2, state, t: 0, sub: state === 'swim' ? 0.35 : 0, jaw: 0, jawW: 0, gape: true, ph: 0, walk: 0, speed: 0, tuck: state === 'swim' ? 1 : 0, hp: 150, curl: 0.3, headY: 0, wantH: h, cool: 0, pitch: 0, roll: 0, dead: false });
    G.list.push(mk(best.x, best.z, best.h + Math.PI, 'bask'));
    let ch = null; bd = 1e9; for (const w of G.waters) { const d = Math.hypot(w.x - (best.x - 30), w.z - (best.z + 20)); if (d < bd) { bd = d; ch = w; } }
    G.list.push(mk(ch.x, ch.z, 1.2, 'swim'));
    window.__g0 = G.list[0]; window.__g1 = G.list[1];
    W.list.length = 0;
    let sp = null; bd = 1e9; for (const s of W.spots) { const d = Math.hypot(s.x - (best.x + 12), s.z - (best.z + 8)); if (d < bd) { bd = d; sp = s; } }
    [0, 1, 2, 3, 4].forEach((k, i) => W.list.push({ k, x: sp.x + (i - 2) * 2.2, z: sp.z + (i % 2) * 1.8, y: cb.groundHeight(sp.x, sp.z), h: 1.5 + i * 0.5, s: cb.WADER_KINDS[k].h, state: i === 1 ? 'stalk' : 'stand', t: 0, next: 99, ph: 0, neck: i === 1 ? 0.7 : 0, strike: 0, walk: 0, wing: 0 }));
    P.place(best.x + 40, best.z + 40, 0);
    G.spawnT = 999; W.spawnT = 999;
    return { bank: best, ch, sp };
  });
  const cam = async (px, py, pz, lx, ly, lz, s = 1) => { await ev(([a, b, c, d, e, f]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(a, b, c); C.lookAt(d, e, f); }; }, [px, py, pz, lx, ly, lz]); await step(s); };
  const B = set.bank;
  const gy = await ev(([x, z]) => window.__cb.groundHeight(x, z), [B.x, B.z]);
  await cam(B.x + Math.cos(B.h) * 4.2 + Math.sin(B.h) * 1.5, gy + 1.5, B.z - Math.sin(B.h) * 4.2 + Math.cos(B.h) * 1.5, B.x - Math.sin(B.h) * 0.6, gy + 0.2, B.z - Math.cos(B.h) * 0.6, 1.5); await shot('gator-bank');
  await cam(B.x - Math.sin(B.h) * 4.6 + Math.cos(B.h) * 0.8, gy + 0.9, B.z - Math.cos(B.h) * 4.6 - Math.sin(B.h) * 0.8, B.x + Math.sin(B.h) * 0.4, gy + 0.2, B.z + Math.cos(B.h) * 0.4, 0.5); await shot('gator-face');
  await cam(set.ch.x + 6, -0.1, set.ch.z + 3, set.ch.x, -0.75, set.ch.z); await shot('gator-swim');
  await cam(set.sp.x + 4.5, 0.4, set.sp.z + 4.5, set.sp.x, -0.2, set.sp.z); await shot('waders');
  // walk up on the basking one: it slides off into the water
  await ev(([x, z]) => { const cb = window.__cb; cb.Player.place(x, z, 0); }, [B.x + Math.sin(B.h + Math.PI) * 8, B.z + Math.cos(B.h + Math.PI) * 8]);
  await step(2.5);
  const sl = await ev(() => { const g = window.__g0; return { state: g.state, speed: +g.speed.toFixed(2) }; });
  ok('walk up on a basking gator and it makes for the water', sl.state === 'slide' || sl.state === 'swim', sl);
  // corner one: it hisses and bites
  const bite = await ev(() => { const cb = window.__cb, G = cb.Gators, g = window.__g0, P = cb.Player; if (!G.list.includes(g)) G.list.push(g); g.state = 'bask'; g.cool = 0; g.x = P.x + 2.6; g.z = P.z; g.h = -Math.PI / 2; g.wantH = g.h; window.__h0 = P.health; return { h0: P.health }; });
  await step(2.5);
  const bit = await ev(() => { const cb = window.__cb; return { h1: cb.Player.health, h0: window.__h0, st: window.__g0.state }; });
  ok('get right up close and it hisses and lunges, and it hurts', bit.h1 < bit.h0 - 10, { bite, bit });
  await ev(() => { const cb = window.__cb; cb.Player.health = 100; });
  // shoot it: it takes a few, then it's dead
  const sh = await ev(() => { const cb = window.__cb, g = window.__g1, P = cb.Player; if (!cb.Gators.list.includes(g)) cb.Gators.list.push(g); g.sink = 0; g.sub = 0.35; P.place(g.x + 8, g.z + 2, 0); const W = cb.WEAPONS ? cb.WEAPONS.pistol || Object.values(cb.WEAPONS)[0] : null; let n = 0; for (let k = 0; k < 20 && !g.dead; k++) { cb.Shots.fire(P, W, P.x, P.y + 1.4, P.z, g.x, g.y + 0.15, g.z, 0, {}); n++; } return { dead: g.dead, n, hp: Math.round(g.hp) }; });
  ok('shoot one and after a few it\'s dead', sh.dead && sh.n > 1, sh);
  // the birds go up when you come close
  const fl = await ev(() => { const cb = window.__cb, b = cb.Waders.list[0]; cb.Player.place(b.x + 6, b.z, 0); return true; });
  await step(1.2);
  const fl2 = await ev(() => { const cb = window.__cb; return cb.Waders.list.map(b => b.state); });
  ok('walk up on the wading birds and they lift off', fl && fl2.filter(s => s === 'fly').length >= 3, fl2);
  await ev(() => { const cb = window.__cb, b = cb.Waders.list[0]; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(b.x - 9, b.y + 3, b.z - 9); C.lookAt(b.x, b.y + 0.5, b.z); }; });
  await step(0.4); await shot('waders-flying');
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
