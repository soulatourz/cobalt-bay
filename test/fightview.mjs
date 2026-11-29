// ---------- V200: fight night ----------
// node test/play.mjs fightview
export async function fightview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; cb.HUD.toast = (t) => window.__toasts.push(t); const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 23; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9; cb.Save.d.cash = 20000;
    const s = cb.FightNight.site; cb.Player.place(s.x - 30, s.z - 25, 0);
  });
  await step(1.5);
  const a = await ev(() => { const cb = window.__cb, F = cb.FightNight, s = F.site; return { site: s && [Math.round(s.x), Math.round(s.z)], dist: s && cb.districtName(s.x, s.z), built: F.built, crowd: F.crowd.filter(p => !p.removed).length, bookie: !!F.bookie, cars: F.cars.length, lit: F.cars.every(v => v.lightState && v.lightState.head > 0), blip: F.blips().length, spots: s.spots.every(q => q.tag === 'fights') }; });
  ok('at night an Ironworks yard has fight night on: the crowd round the ring, the bookie, two cars with their lights on it', a.built && a.crowd >= 12 && a.bookie && a.cars === 2 && a.lit && a.blip === 1 && a.spots && /Ironworks/.test(a.dist || ''), a);
  // the bookie
  const b = await ev(() => {
    const cb = window.__cb, F = cb.FightNight, bk = F.bookie, s = F.site;
    cb.Player.place(bk.x + (s.x - bk.x) * 0.15, bk.z + (s.z - bk.z) * 0.15, 0);
    const pr = F.promptE(k => k), r = F.interact(), items = cb.HUD.shopItems.map(i => i.name);
    const c0 = cb.Save.d.cash; cb.HUD.buy(cb.HUD.shopItems[0]);
    return { pr, r, items, paid: c0 - cb.Save.d.cash, bout: F.bout && F.bout.i, fists: cb.Arsenal.cur, bars: F.el.style.display };
  });
  ok('E at the bookie: the card so far (the first fighter), the stake paid and you\'re in the ring, fists only', /Fight night/.test(b.pr || '') && b.r && b.items.length === 1 && b.paid === 100 && b.bout === 0 && b.fists === 'fists' && b.bars === 'flex', b);
  // fight: throw punches at him till he's down
  await step(2.5);
  const live = await ev(() => { const B = window.__cb.FightNight.bout; return { live: B && B.live, st: B && B.p.state }; });
  let w = null, shotDone = false;
  for (let k = 0; k < 160; k++) {
    await ev(() => { const cb = window.__cb, P = cb.Player, B = cb.FightNight.bout; if (!B) return; const p = B.p; P.h = Math.atan2(p.x - P.x, p.z - P.z); if (Math.hypot(p.x - P.x, p.z - P.z) < 1.6) { P.queued = 'punch'; P.queuedT = 0.45; } P.health = Math.max(P.health, 60); });
    await step(0.15, ['KeyW']);
    if (!shotDone && k === 14) {
      const st = await ev(() => { const cb = window.__cb, B = cb.FightNight.bout, P = cb.Player; if (!B) return null; const p = B.p, dx = p.x - P.x, dz = p.z - P.z, l = Math.hypot(dx, dz) || 1; return { x: (P.x + p.x) / 2, z: (P.z + p.z) / 2, y: P.y, nx: -dz / l, nz: dx / l }; });
      if (st) {
        await ev(([x, y, z, nx, nz]) => { const cb = window.__cb; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(x + nx * 4.6, y + 1.9, z + nz * 4.6); C.lookAt(x, y + 1.15, z); C.updateMatrixWorld(); }; }, [st.x, st.y, st.z, st.nx, st.nz]);
        await step(0.05); await shot('fight-night'); shotDone = true;
        await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
      }
    }
    w = await ev(() => ({ bout: !!window.__cb.FightNight.bout, big: window.__bigs.slice(-1)[0] }));
    if (!w.bout) break;
  }
  const w2 = await ev(() => { const cb = window.__cb; return { cash: cb.Save.d.cash, S: JSON.parse(JSON.stringify(cb.FightNight.S())), bars: cb.FightNight.el.style.display }; });
  ok('throw punches till he\'s down: knockout, double the stake, next on the card', live.live && live.st === 'fight' && !w.bout && /Knockout/.test(w.big || '') && w2.cash === 20000 - 100 + 200 && w2.S.beat === 1 && w2.S.wins === 1 && w2.bars === 'none', { live, w, w2 });
  // a lost one: no hospital
  await step(3);
  const l0 = await ev(() => { const cb = window.__cb, F = cb.FightNight; F.start(1); cb.Money.pay(250); cb.Player.health = 9; return { bout: F.bout && F.bout.f.nick, cash: cb.Save.d.cash }; });
  let l = null;
  for (let k = 0; k < 60; k++) { await step(0.5); l = await ev(() => ({ bout: !!window.__cb.FightNight.bout, big: window.__bigs.slice(-1)[0], over: window.__cb.Game.over })); if (!l.bout) break; }
  await step(8);
  const l2 = await ev(() => { const cb = window.__cb, P = cb.Player, s = cb.FightNight.site; return { hp: P.health, st: P.state, over: cb.Game.over, d: Math.round(Math.hypot(P.x - s.x, P.z - s.z)), losses: cb.FightNight.S().losses, toast: window.__toasts.slice(-1)[0] }; });
  ok('stand there and take it: knocked down, the stake\'s gone, picked up off the ground (no hospital)', l0.bout === 'Brick' && !l.bout && /Knocked down/.test(l.big || '') && !l.over && !l2.over && l2.hp >= 30 && l2.d < 12 && l2.losses === 1 && /hauls you up/.test(l2.toast || ''), { l0, l, l2 });
  // walking out of the ring
  await ev(() => { const cb = window.__cb; cb.FightNight.start(0); });
  await step(3);
  await ev(() => { const cb = window.__cb, s = cb.FightNight.site; cb.Player.place(s.x - 9, s.z, 0); });
  await step(3.5);
  const o = await ev(() => ({ bout: !!window.__cb.FightNight.bout, big: window.__bigs.slice(-1)[0] }));
  ok('walk out of the ring and you\'ve lost it', !o.bout && /Out of the ring/.test(o.big || ''), o);
  // the champion
  await step(2);
  await ev(() => { const cb = window.__cb, F = cb.FightNight; F.S().beat = 5; cb.Player.health = 100; F.start(5); cb.Money.pay(5000); });
  await step(2.6);
  await ev(() => { const B = window.__cb.FightNight.bout; B.p.hp = 4; });
  let c = null;
  for (let k = 0; k < 80; k++) {
    await ev(() => { const cb = window.__cb, P = cb.Player, B = cb.FightNight.bout; if (!B) return; const p = B.p; P.h = Math.atan2(p.x - P.x, p.z - P.z); if (Math.hypot(p.x - P.x, p.z - P.z) < 1.6) { P.queued = 'punch'; P.queuedT = 0.45; } P.health = Math.max(P.health, 60); });
    await step(0.15, ['KeyW']);
    c = await ev(() => ({ bout: !!window.__cb.FightNight.bout }));
    if (!c.bout) break;
  }
  await step(3);
  const c2 = await ev(() => { const cb = window.__cb, S = cb.FightNight.S(); return { champ: S.champ, beat: S.beat, bigs: window.__bigs.slice(-2), blip: cb.FightNight.blips()[0].desc }; });
  ok('put the champion down: $10,000 on top, the yard\'s yours', !c.bout && c2.champ && c2.beat === 6 && c2.bigs.some(x => /Champion of the yard/.test(x)) && /champion/.test(c2.blip), c2);
  // the yard from the street
  await ev(() => { const cb = window.__cb, s = cb.FightNight.site; cb.Player.place(s.x - 14, s.z - 10, Math.atan2(14, 10)); cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(s.x - 13, s.y + 4.5, s.z - 11); C.lookAt(s.x, s.y + 1, s.z); C.updateMatrixWorld(); }; });
  await step(0.1); await shot('fight-yard');
  await ev(() => { const cb = window.__cb; if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
