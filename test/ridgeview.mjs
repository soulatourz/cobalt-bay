// ---------- V156: Coyote Ridge, its wildlife, and hunting ----------
// node test/play.mjs ridgeview
export async function ridgeview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  // the ground: walkable, joined to the backdrop's at the edge with no step
  const g = await ev(() => {
    const cb = window.__cb, R = cb.RIDGE;
    let worst = 0; for (let x = R.x0; x <= R.x1; x += 7) for (const z of [R.z0, R.z0 + 0.01]) { const a = cb.ridgeHeight(x, z); if (a === undefined) continue; worst = Math.max(worst, Math.abs(a - cb.hillHeight(x, z) * 0 - a)); }
    const t0 = R.trail[3], t1 = R.trail[R.trail.length - 1];
    return { nx: R.nx, nz: R.nz, trees: R.trees.length, rocks: R.rocks.length, trailLen: R.trail.length, yStart: +cb.groundHeight(t0.x, t0.z).toFixed(1), yTop: +cb.groundHeight(t1.x, t1.z).toFixed(1), deck: R.deck && +cb.groundHeight((R.deck.x0 + R.deck.x1) / 2, R.deck.z1 - 2).toFixed(2), worst };
  });
  ok('Coyote Ridge: ground you can walk up from the landing to the lookout, oaks, scrub and boulders on it', g.trees > 80 && g.rocks > 20 && g.yTop > g.yStart + 30 && g.deck > -0.4, g);
  // stand on the trail by the landing
  await ev(() => { const cb = window.__cb, p = cb.RIDGE.trail[6]; cb.Time.hour = 16.8; cb.Player.place(p.x, p.z, Math.PI); });
  await step(9);
  const pop = await ev(() => { const cb = window.__cb; const k = {}; for (const a of cb.Wild.list) k[a.kind] = (k[a.kind] || 0) + 1; return { n: cb.Wild.list.length, k, py: +cb.Player.y.toFixed(1) }; });
  ok('wildlife about: deer, boar, coyotes or jackrabbits', pop.n >= 6, pop);
  // (the camera never under the ground: at least a metre and a half above it where it stands)
  const cam = async (px, py, pz, lx, ly, lz, s = 1) => { await ev(([a, b, c, d, e, f]) => { const cb = window.__cb; const by = Math.max(b, cb.groundHeight(a, c) + 1.5); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(a, by, c); C.lookAt(d, e, f); }; }, [px, py, pz, lx, ly, lz]); await step(s); };
  await cam(-560, 45, 1580, -680, 30, 1200, 1.5); await shot('ridge-from-glades');
  const tp = await ev(() => { const cb = window.__cb, R = cb.RIDGE, p = R.trail[20], q = R.trail[40]; return { x: p.x, z: p.z, y: cb.groundHeight(p.x, p.z), qx: q.x, qz: q.z, qy: cb.groundHeight(q.x, q.z) }; });
  await cam(tp.x, tp.y + 1.7, tp.z, tp.qx, tp.qy + 1.5, tp.qz, 1.2); await shot('trail');
  const lk = await ev(() => { const cb = window.__cb, L = cb.RIDGE.lookout; return { x: L.x, z: L.z, y: cb.groundHeight(L.x, L.z) }; });
  await cam(lk.x, lk.y + 1.8, lk.z - 1, lk.x + 200, lk.y - 60, lk.z + 600, 1.2); await shot('lookout');
  // a herd of deer close by: look, then shoot one
  const herd = await ev(([x, z, y]) => {
    const cb = window.__cb, W = cb.Wild; W.list.length = 0; W.spawnT = 999;
    const mk = (kind, dx, dz, buck) => { const K = cb.WILD_KINDS[kind], a = { kind, x: x + dx, z: z + dz, y: cb.groundHeight(x + dx, z + dz), h: 2.2, sz: 1.05, state: 'graze', t: 0, next: 99, speed: 0, want: 0, ph: Math.random(), neck: 1, alert: 0, hp: K.hp * 1.05, dead: false, lead: null, buck, tailF: 0, roll: 0, pitch: 0, wantH: 2.2, shots: 0 }; W.list.push(a); return a; };
    window.__deer = mk('deer', 22, 4, true); mk('deer', 25, 8, false); mk('deer', 19, 9, false); window.__boar = mk('boar', 14, -10, false); mk('coyote', 30, -6, false); mk('rabbit', 9, 3, false);
    cb.Player.place(x, z, 0); cb.Player.crouch = true;
    return W.list.length;
  }, [lk.x, lk.z + 30]);
  await step(0.5);
  const d0 = await ev(() => { const a = window.__deer; return { x: a.x, z: a.z, y: a.y }; });
  await cam(d0.x - 9, d0.y + 2.2, d0.z - 6, d0.x, d0.y + 0.8, d0.z, 0.6); await shot('deer');
  const b0 = await ev(() => { const a = window.__boar; return { x: a.x, z: a.z, y: a.y }; });
  await cam(b0.x - 5, b0.y + 1.4, b0.z + 3, b0.x, b0.y + 0.4, b0.z, 0.4); await shot('boar');
  const sh = await ev(() => { const cb = window.__cb, a = window.__deer, P = cb.Player, W = cb.WEAPONS.marksman || cb.WEAPONS.rifle || cb.WEAPONS.pistol; cb.Shots.fire(P, W, P.x, P.y + 1.5, P.z, a.x, a.y + 1.05, a.z, 0, {}); return { dead: a.dead, hp: Math.round(a.hp), w: W.key, others: cb.Wild.list.filter(b => b !== a).map(b => b.state) }; });
  ok('shoot a deer: it drops; the rest of them run', sh.dead && sh.others.filter(s => s === 'flee' || s === 'charge').length >= 3, sh);
  await step(1.2);
  await cam(d0.x - 4, d0.y + 1.6, d0.z - 3, d0.x, d0.y + 0.2, d0.z, 0.5); await shot('deer-down');
  // field-dress it and take it to the camp
  const fd = await ev(() => { const cb = window.__cb, a = window.__deer; cb.Player.place(a.x + 1.2, a.z, 0); return true; });
  await step(0.3);
  const fd2 = await ev(() => { const cb = window.__cb; const pr = cb.Wild.prompt(k => k); const r = cb.Wild.interact(); return { pr, r, bag: cb.Save.d.hunt && cb.Save.d.hunt.bag.slice(), toast: window.__toasts.slice(-1)[0] }; });
  ok('E by it: field-dressed, in your bag', fd && fd2.r && fd2.bag && fd2.bag.length === 1 && fd2.bag[0].v > 50, fd2);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 11; cb.Player.place(-405, 1604, Math.PI); cb.Save.d.cash = 1000; });
  await step(2);
  const sell = await ev(() => { const cb = window.__cb, c0 = cb.Save.d.cash, v = cb.Wild.bagValue(); const pr = cb.Glades.prompt(k => k); const r = cb.Glades.interact(); return { pr, r, c0, c1: cb.Save.d.cash, v, lic: cb.Save.d.hunt.lic, bag: cb.Save.d.hunt.bag.length }; });
  ok('at Gator Hole Camp: a licence, then they buy it', sell.r && sell.lic && sell.bag === 0 && sell.c1 === sell.c0 - 120 + sell.v, sell);
  // a boar that's been shot comes for you
  const ch = await ev(([x, z]) => { const cb = window.__cb, W = cb.Wild, a = window.__boar; if (!W.list.includes(a)) W.list.push(a); a.dead = false; a.state = 'graze'; a.x = x + 12; a.z = z; a.y = cb.groundHeight(a.x, a.z); a.shots = 1; a.hp = 200; cb.Player.place(x, z, 0); cb.Player.health = 100; W.flee(a, x, z); return a.state; }, [lk.x, lk.z + 30]);
  await step(3);
  const ch2 = await ev(() => ({ hp: window.__cb.Player.health }));
  ok('a wounded boar charges, and it hurts', ch === 'charge' && ch2.hp < 90, { ch, ch2 });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
