// ---------- V99 trial: the artist-made Solenne GT beside the code-built supercar ----------
// node test/play.mjs realcar
export async function realcar({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 12.5; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.HUD.say = () => {}; cb.HUD.toast = () => {}; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  let ready = false;
  for (let i = 0; i < 40 && !ready; i++) { await step(0.5); ready = await ev(() => window.__cb.RealCar.ready || window.__cb.RealCar.failed); }
  const st = await ev(() => { const R = window.__cb.RealCar, t = window.__cb.VTYPES.solenne; return { ready: R.ready, failed: R.failed, L: t.L, Wd: t.Wd, wr: t.wr, ohF: t.ohF, ohR: t.ohR, mo: +t.mo.toFixed(2) }; });
  ok('the model loads and the car is sized from it', st.ready && st.L > 3.5 && st.L < 6 && st.wr > 0.25 && st.wr < 0.6, st);
  const gift = await ev(() => { const cb = window.__cb; return { garage: cb.Save.d.home.cars.filter(c => c.type === 'solenne').length, dealer: (cb.DEALER.inside || []).some(c => c.type === 'solenne'), price: cb.DEALER.prices.solenne }; });
  ok('one in your garage at home, and one in the showroom for sale', gift.garage === 1 && gift.dealer && gift.price > 0, gift);
  const x0 = 716.8, z0 = 480;
  await ev(([x0, z0]) => {
    const cb = window.__cb, P = cb.Player;
    if (P.vehicle) cb.Game.exitVehicle(true);
    for (const v of [...cb.Vehicles.list]) if (Math.abs(v.x - x0) < 40 && Math.abs(v.z - z0 - 20) < 60) v.remove();
    window.__rc = {};
    [['solenne', '#8e0f1c'], ['super', '#b0161a']].forEach(([k, col], i) => { const T = cb.VTYPES[k]; window.__rc[k] = cb.Vehicles.spawn(k, x0, z0 + i * 9 - T.mo, 0, { parked: true, color: col }); });
    P.place(x0 - 14, z0 + 14, Math.PI / 2);
  }, [x0, z0]);
  await step(1);
  const on = await ev(() => { const v = window.__rc.solenne; return { real: !!v.real, on: !!(v.real && v.real.on), paint: v.paintMesh.visible, parts: v.real ? v.real.paint.length + '/' + v.real.head.length + '/' + v.real.brake.length : 0 }; });
  ok('close up, the model shows and the stand-in is hidden', on.real && on.on && !on.paint, on);
  const gr = await ev(() => { const cb = window.__cb, v = window.__rc.solenne, THREE = cb.THREE; v.group.updateMatrixWorld(true); const out = {}; for (const k of ['FrontL', 'RearR']) { const b = new THREE.Box3().setFromObject(v.real.w[k][0]); out[k] = [+b.min.y.toFixed(3), +((b.max.y - b.min.y) / 2).toFixed(3)]; } const body = new THREE.Box3().setFromObject(v.real.g); out.body = [+body.min.y.toFixed(3), +body.max.y.toFixed(3)]; out.ground = +cb.groundHeight(v.x, v.z).toFixed(3); out.vy = +v.y.toFixed(3); out.bodyY = +v.body.position.y.toFixed(3); return out; });
  ok('its wheels stand on the road', Math.abs(gr.FrontL[0] - gr.ground) < 0.06 && Math.abs(gr.RearR[0] - gr.ground) < 0.06, gr);
  const views = [['front34', 0.75, 1.3, 5.6], ['side', Math.PI / 2, 1.0, 6.2], ['rear34', Math.PI - 0.7, 1.3, 5.8], ['low', 0.45, 0.45, 4.2]];
  // (each on the same spot in turn, so the light is the same: the before and the after)
  for (const k of ['solenne', 'super']) {
    await ev(([k, x0, z0]) => { const cb = window.__cb; for (const o of Object.values(window.__rc)) o.remove(); const T = cb.VTYPES[k]; window.__rc = { [k]: cb.Vehicles.spawn(k, x0, z0 - T.mo, 0, { parked: true, color: '#8e0f1c' }) }; }, [k, x0, z0]);
    await step(0.5);
    for (const [name, yaw, y, d] of views) {
      await ev(([k, yaw, y, d]) => { const cb = window.__cb, v = window.__rc[k], h = v.h + yaw; cb.camera.position.set(v.cx + Math.sin(h) * d, y, v.cz + Math.cos(h) * d); cb.camera.lookAt(v.cx, 0.6, v.cz); cb.camera.updateMatrixWorld(); }, [k, yaw, y, d]);
      await shot(`${k}-${name}`);
    }
  }
  await ev(([x0, z0]) => { const cb = window.__cb; for (const o of Object.values(window.__rc)) o.remove(); const T = cb.VTYPES.solenne; window.__rc = { solenne: cb.Vehicles.spawn('solenne', x0, z0 - T.mo, 0, { parked: true, color: '#8e0f1c' }) }; }, [x0, z0]);
  await step(0.5);
  // (V108) all five artist-made cars, each on the same spot: loaded, four wheels of their own on the road, and a look
  const keys = ['solenne', 'goblin', 'gourami', 'coupeo', 'wedge', 'buggy', 'toyama', 'ridgeway', 'ace', 'fairheaven', 'kiri', 'lct', 'phoenix', 'shvan', 'cab', 'copcar', 'copsuv', 'copfast', 'copk9'];
  for (let i = 0; i < 60 && !(await ev(() => window.__cb.RealCar.pl && window.__cb.RealCar.lazyDone)); i++) await step(0.5);
  for (const k of keys) {
    const st = await ev(([k, x0, z0]) => {
      const cb = window.__cb, THREE = cb.THREE; for (const o of Object.values(window.__rc)) o.remove();
      if (!cb.RealCar.has(k)) return { k, loaded: false };
      const T = cb.VTYPES[k], v = cb.Vehicles.spawn(k, x0, z0 - T.mo, 0, { parked: true }); window.__rc = { [k]: v };
      v.group.updateMatrixWorld(true);
      const w = Object.keys(v.real.w).length, mins = Object.values(v.real.w).map(([p]) => +new THREE.Box3().setFromObject(p).min.y.toFixed(2));
      return { k, loaded: true, type: v.type, wheels: w, mins, L: T.L, Wd: T.Wd, wr: T.wr, sign: !!v.real.sign, taxi: !!T.taxi, col: v.color, police: !!v.policeUnit, bar: v.real.bars ? v.real.bars.filter(B => B.b.kind === 'roof').map(B => +B.grp.position.y.toFixed(2)) : null, roof: cb.RealCar.tpls[k].userData.roof ? +cb.RealCar.tpls[k].userData.roof[0].toFixed(2) : null, tones: !!cb.RealCar.tpls[k].userData.police };
    }, [k, x0, z0]);
    ok(`${k}: its model loads, four wheels of its own on the road`, st.loaded && st.type === k && st.wheels === 4 && st.mins.every(m => Math.abs(m) < 0.08), st);
    if (!st.loaded) continue;
    if (k === 'cab') ok('the cab is a taxi (fares and all), in cab yellow, with its TAXI sign on the roof', st.sign && st.taxi && /^#f2c12e$/i.test(st.col), st);
    await step(0.3);
    if (k === 'copcar' || k === 'copsuv' || k === 'copfast' || k === 'copk9') {
      // (the bar goes up onto the model's roof once the model shows: read after a moment)
      const pb = await ev((k) => { const v = window.__rc[k]; return { on: v.real.on, bar: v.real.bars ? v.real.bars.filter(B => B.b.kind === 'roof').map(B => +B.grp.position.y.toFixed(2)) : null }; }, k);
      Object.assign(st, pb);
      ok((k === 'copsuv' ? 'the patrol SUV' : k === 'copfast' ? 'the interceptor' : k === 'copk9' ? 'the K-9 unit' : 'the cruiser') + ' is a police car in black and white, its light bar on the model roof', st.police && st.tones && st.on && st.bar && st.bar.length === 1 && Math.abs(st.bar[0] - st.roof) < 0.05, st);
    }
    for (const [name, yaw, y, d] of [['front34', 0.75, 1.3, 5.8], ['rear34', Math.PI - 0.7, 1.3, 5.8], ['side', Math.PI / 2, 1.0, 6.4]]) {
      await ev(([k, yaw, y, d]) => { const cb = window.__cb, v = window.__rc[k], h = v.h + yaw; cb.camera.position.set(v.cx + Math.sin(h) * d, y, v.cz + Math.cos(h) * d); cb.camera.lookAt(v.cx, 0.6, v.cz); cb.camera.updateMatrixWorld(); }, [k, yaw, y, d]);
      await shot(`five-${k}-${name}`);
    }
  }
  await ev(([x0, z0]) => { const cb = window.__cb; for (const o of Object.values(window.__rc)) o.remove(); const T = cb.VTYPES.solenne; window.__rc = { solenne: cb.Vehicles.spawn('solenne', x0, z0 - T.mo, 0, { parked: true, color: '#8e0f1c' }) }; }, [x0, z0]);
  await step(0.5);
  // far off: the stand-in again
  await ev(() => { const cb = window.__cb, v = window.__rc.solenne; cb.camera.position.set(v.cx + 70, 6, v.cz + 10); cb.camera.lookAt(v.cx, 0.6, v.cz); cb.camera.updateMatrixWorld(); cb.Player.place(v.cx + 70, v.cz + 10, 0); });
  await step(1);
  const far = await ev(() => { const v = window.__rc.solenne; return { on: v.real.on, paint: v.paintMesh.visible }; });
  ok('far off, the stand-in draws instead', !far.on && far.paint, far);
  // at night, lights on
  await ev(() => { const cb = window.__cb, P = cb.Player, v = window.__rc.solenne; P.place(v.cx - 10, v.cz, 0); cb.Time.hour = 21.5; v.driver = 'npc'; v.hideDriver = true; v.handbrake = true; v.updateLights(true); });
  await step(1);
  for (const [nm, yaw] of [['night-front', 0.6], ['night-rear', Math.PI - 0.6]]) {
    await ev((yaw) => { const cb = window.__cb, v = window.__rc.solenne, h = v.h + yaw; cb.camera.position.set(v.cx + Math.sin(h) * 6, 1.3, v.cz + Math.cos(h) * 6); cb.camera.lookAt(v.cx, 0.6, v.cz); cb.camera.updateMatrixWorld(); }, yaw);
    await shot('solenne-' + nm);
  }
  // drive it
  await ev(() => {
    const cb = window.__cb, P = cb.Player; cb.Time.hour = 12.5;
    cb.TrafficStops.reset(); cb.Police.reset(); cb.Game.holdControls = false;
    for (const o of [...cb.Vehicles.list]) if ((o.policeUnit && !o.isPlayer) || (Math.abs(o.x - 716.8) < 6 && o.z > 400 && o.z < 640)) o.remove();
    const T = cb.VTYPES.solenne, v = cb.Vehicles.spawn('solenne', 716.8, 440 - T.mo, 0, { parked: true, color: '#1c2c4a' });
    cb.Game.enterVehicle(v); cb.CameraRig.yaw = v.h + Math.PI;
  });
  await step(1.5);
  await shot('solenne-door');
  let top = 0;
  for (let i = 0; i < 10; i++) { await step(0.5, ['KeyW']); top = Math.max(top, await ev(() => window.__cb.Player.vehicle.speed)); }
  await shot('solenne-driving');
  for (let i = 0; i < 3; i++) await step(0.4, ['KeyW', 'KeyA']);
  await shot('solenne-turning');
  const r = await ev(() => { const v = window.__cb.Player.vehicle; return { y: +v.y.toFixed(2), hp: Math.round(v.health), on: v.real.on }; });
  for (let i = 0; i < 8; i++) await step(0.5, ['KeyS']);
  ok('drives (5 s of throttle), stays on its wheels, model shown', top > 18 && r.y < 1 && r.on, { top: +top.toFixed(1), r });
  await ev(() => { window.__cb.Player.vehicle.health = 400; });
  await step(0.6);
  const wr = await ev(() => { const v = window.__cb.Player.vehicle; const a = v.real.on; v.health = 1000; return { smashedOn: a, paint: v.paintMesh.visible }; });
  await step(0.6);
  const fx = await ev(() => window.__cb.Player.vehicle.real.on);
  ok('badly smashed it shows the dented code-built car; repaired, the model again', !wr.smashedOn && wr.paint && fx, { wr, fx });
  // garage work: a respray and an engine keep the model (in the new colour); a body kit brings the code-built car
  // back so the kit shows; taken back to stock, the model again
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; cb.Mods.apply(v, { paint: '#2a6fd0', engine: 2 }); });
  await step(0.5);
  const md1 = await ev(() => { const v = window.__cb.Player.vehicle; const m = v.real.paint[0][0]; return { on: v.real.on, col: '#' + m.color.getHexString() }; });
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; cb.Mods.apply(v, { paint: '#2a6fd0', spoiler: 'gt', rim: 'stock', neon: '#40c0ff' }); });
  await step(0.5);
  const md2 = await ev(() => { const v = window.__cb.Player.vehicle; return { on: v.real.on, paint: v.paintMesh.visible, kit: !!(v.modGroup && v.modGroup.visible && v.modGroup.children.length) }; });
  await shot('solenne-modded');
  await ev(() => { const cb = window.__cb, v = cb.Player.vehicle; cb.Mods.apply(v, {}); });
  await step(0.5);
  const md3 = await ev(() => window.__cb.Player.vehicle.real.on);
  ok('a respray keeps the model in the new colour; a body kit shows on the code-built car; stock again, the model', md1.on && md1.col !== '000000' && !md2.on && md2.paint && md2.kit && md3, { md1, md2, md3 });
  await ev(() => { const h = document.getElementById('hud'); if (h) h.style.display = ''; });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
