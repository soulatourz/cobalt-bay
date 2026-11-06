// ---------- V36: every car the tuning garages take, with three different builds on it: no errors, and a look at each ----------
export async function modcars({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 12.5; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  // a quiet stretch of road to line them up on
  const types = await ev(() => {
    const cb = window.__cb, out = [];
    for (const k of Object.keys(cb.VTYPES)) {
      const T = cb.VTYPES[k];
      const fake = { t: T, dead: false };
      if (cb.modable(fake)) out.push(k);
    }
    return out;
  });
  console.log('modable types', types.length, types.join(' '));
  const BUILDS = {
    street: { paint: '#c4121b', finish: 'metallic', livery: 'twin', paint2: '#0c0d0f', rim: 'split', rimCol: '#141517', tyre: 'low', stance: 2, spoiler: 'gt', front: 'splitter', skirts: 'carbon', rear: 'diff', fenders: 'wide', hood: 'vents', mirrors: 'carbon', exhaust: 'quad', neon: '#20f0ff', head: 'xenon', tint: 2, plate: 'race', plateText: 'FAST 1' },
    lowrider: { paint: '#560b17', finish: 'candy', livery: 'pin', paint2: '#e0b84a', rim: 'wire', rimCol: '#f2f5f8', tyre: 'white', stance: 3, hydro: true, front: 'chrome', plate: 'classic', plateText: 'LO LOW', tail: 'smoked' },
    offroad: { paint: '#4b5232', finish: 'satin', rim: 'beadlock', rimCol: '#141517', tyre: 'offroad', stance: 5, front: 'bullbar', roof: 'lightbar', armor: 2, livery: 'number', num: 42 },
  };
  const errs = [];
  for (const [bname, mods] of Object.entries(BUILDS)) {
    const r = await ev(([types, mods]) => {
      const cb = window.__cb, P = cb.Player, res = [];
      if (P.vehicle) cb.Game.exitVehicle(true);
      // a row along a downtown street, 7 m apart
      const x0 = 716.8, z0 = 470;
      for (const v of [...cb.Vehicles.list]) if (Math.abs(v.x - x0) < 40 && v.z > z0 - 20 && v.z < z0 + types.length * 7 + 20) v.remove();
      window.__mc = [];
      types.forEach((k, i) => {
        try {
          const T = cb.VTYPES[k], v = cb.Vehicles.spawn(k, x0, z0 + i * 7 - T.mo, 0, { parked: true });
          const t0 = performance.now();
          cb.Mods.apply(v, JSON.parse(JSON.stringify(mods)));
          const ms = performance.now() - t0;
          window.__mc.push(v);
          res.push({ k, ok: !!v.modGroup, parts: v.modGroup ? v.modGroup.children.length : 0, rim: v.rimKind, tyre: v.tireKind, ms: +ms.toFixed(1), top: +(v.t.top || 0).toFixed(1) });
        } catch (e) { res.push({ k, err: e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | ') }); }
      });
      P.place(x0 - 12, z0 + types.length * 3.5, Math.PI / 2);
      return res;
    }, [types, mods]);
    for (const x of r) if (x.err || !x.ok) errs.push(bname + ':' + x.k + ' ' + (x.err || 'no parts'));
    console.log(bname, JSON.stringify(r.map(x => x.err ? x.k + '!' : `${x.k}:${x.parts}p ${x.ms}ms`)));
    await step(0.6);
    // the row, in a few camera passes
    const n = types.length;
    for (let s = 0; s < n; s += 3) {
      const zc = 470 + (s + 1) * 7;
      await ev(([zc]) => { const cb = window.__cb; cb.camera.position.set(716.8 - 10.5, 2.4, zc - 1.5); cb.camera.lookAt(716.8, 0.7, zc); cb.camera.updateMatrixWorld(); }, [zc]);
      await shot(`${bname}-${String(s).padStart(2, '0')}`);
    }
    // close up of the first and a sports car from the front three-quarter
    await ev(() => { const cb = window.__cb, v = window.__mc.find(v => v.type === 'sports') || window.__mc[0]; cb.camera.position.set(v.cx - 4.2, 1.5, v.cz + 4.4); cb.camera.lookAt(v.cx, 0.6, v.cz); cb.camera.updateMatrixWorld(); });
    await shot(`${bname}-close`);
    await ev(() => { for (const v of window.__mc) v.remove(); window.__mc = []; });
  }
  ok('every tuneable car takes all three builds without an error', errs.length === 0, errs);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
