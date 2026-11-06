// ---------- V19: weather (rain, storms, wet streets, umbrellas) and the emergency services ----------
const mkCheck = () => {
  const results = [];
  const check = (name, ok, info) => { results.push([name, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
  const done = tag => { const f = results.filter(r => !r[1]).length; console.log(`SUMMARY ${results.length - f}/${results.length} passed${f ? ' (' + tag + ')' : ''}`); };
  return { check, done };
};
// point the camera at a spot (camera forward is (-sin yaw, -cos yaw))
const lookAt = (ev, x, z, pitch = 0.22, mode = 1) => ev(([x, z, pitch, mode]) => { const cb = window.__cb, P = cb.Player; cb.CameraRig.yaw = Math.atan2(-(x - P.x), -(z - P.z)); cb.CameraRig.pitch = pitch; cb.CameraRig.mode = mode; }, [x, z, pitch, mode]);

export async function weather({ ev, shot, step, tp }) {
  const { check, done } = mkCheck();
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Weather.force('clear'); });
  // downtown, on a sidewalk
  await tp(649, 430, 0);
  for (let i = 0; i < 10; i++) await step(0.5);
  const dry = await ev(() => { const cb = window.__cb; return { ped: cb.Peds.list.filter(p => !p.tag && !p.cop && !p.dead).length, pedK: +cb.CityLife.pedK.toFixed(2), sun: +cb.World.sun.intensity.toFixed(2) }; });
  await lookAt(ev, 649, 470, 0.18);
  await step(0.3);
  await shot('clear-street');
  // it starts raining
  await ev(() => { window.__cb.Weather.force('rain'); });
  for (let i = 0; i < 16; i++) await step(0.5);
  const wet = await ev(() => {
    const cb = window.__cb, W = cb.Weather, A = cb.Atmos.U;
    const peds = cb.Peds.list.filter(p => !p.tag && !p.cop && !p.dead && p.slot >= 0);
    return {
      wet: +A.uWet.value.toFixed(2), rain: +A.uRain.value.toFixed(2), streaks: W.rainMesh.visible, umb: cb.Umbrellas.canopy.count,
      umbPeds: peds.filter(p => p.anim.umbW > 0.5).length, peds: peds.length, hurry: peds.filter(p => p.hurry > 1).length,
      pedK: +cb.CityLife.pedK.toFixed(2), sun: +cb.World.sun.intensity.toFixed(2), grip: +W.gripK().toFixed(2), lights: +W.lightsK().toFixed(2),
      clock: document.getElementById('clock').textContent,
    };
  });
  console.log('RAIN', JSON.stringify(wet), 'DRY', JSON.stringify(dry));
  check('rain wets the streets and falls in streaks', wet.wet > 0.9 && wet.rain > 0.4 && wet.streaks, wet);
  check('people put up umbrellas (and the rest hurry)', wet.umb >= 2 && wet.umbPeds >= 2 && wet.umbPeds < wet.peds, { umb: wet.umb, of: wet.peds, hurry: wet.hurry });
  check('fewer people stay out in the rain', wet.pedK < dry.pedK * 0.7, { dry: dry.pedK, wet: wet.pedK });
  check('the sun goes in under the cloud', wet.sun < dry.sun * 0.35, { dry: dry.sun, wet: wet.sun });
  check('the roads get slippery and the headlights go on', wet.grip < 0.85 && wet.lights > 0.25, { grip: wet.grip, lights: wet.lights });
  check('the clock shows the weather', /Rain/.test(wet.clock), wet.clock);
  await lookAt(ev, 649, 470, 0.18);
  await step(0.3);
  await shot('rain-street');
  // close to someone with an umbrella
  const u = await ev(() => { const cb = window.__cb; const p = cb.Peds.list.find(p => p.anim.umbW > 0.8 && !p.tag && cb.Player && Math.hypot(p.x - cb.Player.x, p.z - cb.Player.z) < 60); return p ? { x: p.x, z: p.z, h: p.h } : null; });
  if (u) {
    await tp(u.x - Math.sin(u.h) * 4 + 1.2, u.z - Math.cos(u.h) * 4, u.h);
    await lookAt(ev, u.x, u.z, 0.12, 0);
    await step(0.2);
    await shot('umbrella');
  }
  // a car on the wet road at night, then a thunderstorm
  await tp(649, 430, 0);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 21.5; });
  for (let i = 0; i < 6; i++) await step(0.5);
  await lookAt(ev, 642, 480, 0.12);
  await step(0.3);
  await shot('rain-night');
  await ev(() => { const cb = window.__cb; cb.Time.hour = 16; cb.Weather.force('storm'); });
  for (let i = 0; i < 6; i++) await step(0.5);
  const flash = await ev(() => { const W = window.__cb.Weather; W.strike(); const f = []; for (let i = 0; i < 4; i++) { window.__cb.Game.frame(1 / 30); f.push(+W.flash.toFixed(2)); } return { f, bolt: !!(W.bolt && W.bolt.visible), thunderIn: +W.thunderT.toFixed(2) }; });
  await lookAt(ev, 649, 300, -0.15);
  await shot('storm-flash');
  check('lightning flashes, and the thunder follows', Math.max(...flash.f) > 0.3 && flash.thunderIn > 0.5, flash);
  // the setting: always clear
  await ev(() => { const cb = window.__cb; cb.Save.d.settings.weather = 'clear'; });
  for (let i = 0; i < 40; i++) await step(0.5);
  const clr = await ev(() => { const W = window.__cb.Weather; return { mode: W.mode(), over: +W.over.toFixed(2), rain: +W.rain.toFixed(2), wet: +W.wet.toFixed(2) }; });
  check('"Always clear" clears the sky (and the streets start to dry)', clr.mode === 'clear' && clr.over < 0.6 && clr.rain < 0.05 && clr.wet < 1, clr);
  await ev(() => { const cb = window.__cb; cb.Save.d.settings.weather = 'live'; cb.Weather.force('clear'); cb.Weather.wet = 0; });
  // the schedule moves on by itself
  const sched = await ev(() => { const W = window.__cb.Weather; const seen = new Set(); for (let i = 0; i < 400; i++) { W.kind = W.next(); seen.add(W.kind); } W.force('clear'); return [...seen]; });
  check('the weather changes by itself through the day', sched.length >= 3, sched);
  done('weather');
}

export async function emergency({ ev, shot, step, tp }) {
  const { check, done } = mkCheck();
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 12; cb.Weather.force('clear'); cb.Weather.wet = 0; });
  await tp(651, 452, 0);
  for (let i = 0; i < 4; i++) await step(0.5);
  // someone dead on the sidewalk
  await ev(() => { const cb = window.__cb, P = cb.Player; window.__vic = cb.Peds.spawnAt(P.x + 0.8, P.z + 7, { h: 0, noMind: true }); });
  await step(0.2); await ev(() => window.__vic.die(0, 0, 1, 8, 30));
  for (let i = 0; i < 16; i++) await step(0.5);
  let c = await ev(() => { const E = window.__cb.Emergency; const C = E.calls.find(C => C.kind === 'medic'); if (C) C.wait = 0; return C ? { st: C.st, n: C.victims.length } : null; });
  check('someone dead in the street gets an ambulance called', !!c, c);
  // the ambulance comes
  let st = null;
  for (let i = 0; i < 90 && st !== 'work'; i++) {
    await step(0.5);
    st = await ev(() => { const C = window.__cb.Emergency.calls.find(C => C.kind === 'medic'); return C ? C.st : 'gone'; });
    if (i === 6) {
      const u = await ev(() => { const C = window.__cb.Emergency.calls.find(C => C.kind === 'medic'); const v = C && C.unit; return v ? { x: v.x, z: v.z, siren: v.siren, type: v.type, d: +Math.hypot(v.x - window.__cb.Player.x, v.z - window.__cb.Player.z).toFixed(0) } : null; });
      console.log('UNIT', JSON.stringify(u));
    }
  }
  const arr = await ev(() => { const C = window.__cb.Emergency.calls.find(C => C.kind === 'medic'); const v = C && C.unit; return v ? { type: v.type, lights: !!v.lightsOn, crew: C.crew.length, d: +Math.hypot(v.x - C.x, v.z - C.z).toFixed(1) } : null; });
  check('an ambulance pulls up with its lights on and two paramedics get out', st === 'work' && arr && arr.type === 'ambulance' && arr.lights && arr.crew === 2, arr);
  const vic = await ev(() => { const p = window.__vic; const J = p.rig.pts; return { x: J[8 * 3], z: J[8 * 3 + 2] }; });
  await lookAt(ev, vic.x, vic.z, 0.3, 1);
  await step(0.2);
  await shot('ambulance-arrives');
  // at work: compressions, the radio
  let treat = null;
  for (let i = 0; i < 50; i++) {
    await step(0.5);
    treat = await ev(() => { const C = window.__cb.Emergency.calls.find(C => C.kind === 'medic'); return C ? C.crew.map(p => ({ ph: p.job.ph, jt: +(p.job.t || 0).toFixed(1), cpr: +(p.anim.cprW || 0).toFixed(2), crouch: p.crouched, d: +Math.hypot(p.x - window.__vic.x, p.z - window.__vic.z).toFixed(1) })) : null; });
    if (treat && treat.length === 2 && treat.every(q => q.ph === 'treat' && q.jt > 2.5)) break;
  }
  check('they kneel by the victim and start work', treat && treat.some(q => q.ph === 'treat' && q.cpr > 0.5) && treat.every(q => q.crouch), treat);
  await lookAt(ev, vic.x, vic.z, 0.35, 0);
  await shot('medics-at-work');
  // covered, onto the stretcher, into the back, and away
  let g = null;
  for (let i = 0; i < 40; i++) {
    await step(0.5);
    g = await ev(() => { const E = window.__cb.Emergency, C = E.calls.find(C => C.kind === 'medic'); return { gurneys: E.gurneys.length, victimGone: window.__vic.removed, ph: C ? C.crew.map(p => p.job.ph) : null }; });
    if (g.gurneys > 0 && g.ph && g.ph.includes('wheel')) { for (let k = 0; k < 3; k++) await step(0.5); break; }
  }
  check('the victim goes onto a stretcher', g.victimGone && (g.gurneys > 0 || (g.ph && g.ph.every(p => p === 'board'))), g);
  await shot('stretcher');
  let fin = null;
  for (let i = 0; i < 80 && !fin; i++) {
    await step(0.5);
    fin = await ev(() => { const E = window.__cb.Emergency; return E.calls.some(C => C.kind === 'medic') ? null : { gurneys: E.gurneys.length }; });
  }
  const left = await ev(() => { const v = window.__cb.Vehicles.list.find(v => v.type === 'ambulance'); return v ? { mode: v.ai && v.ai.mode, traffic: !!v.traffic, siren: !!v.siren } : null; });
  check('they load up and drive off', !!fin && left && left.mode === 'traffic', { fin, left });
  await shot('ambulance-leaves');
  // ---------- a car fire ----------
  await tp(651, 452, 0);
  await step(0.5);
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sedan', P.x - 5.5, P.z + 14, 0); v.explode(); window.__wreck = v; });
  for (let i = 0; i < 6; i++) await step(0.5);
  c = await ev(() => { const E = window.__cb.Emergency; const C = E.calls.find(C => C.kind === 'fire'); if (C) C.wait = 0; return C ? { st: C.st, burning: +window.__wreck.wreckFire.toFixed(0) } : null; });
  check('a burning wreck brings the fire department', !!c && c.burning > 20, c);
  st = null;
  for (let i = 0; i < 100 && st !== 'work'; i++) {
    await step(0.5);
    st = await ev(() => { const C = window.__cb.Emergency.calls.find(C => C.kind === 'fire'); return C ? C.st : 'gone'; });
  }
  let fire = null;
  for (let i = 0; i < 30; i++) {
    await step(0.5);
    fire = await ev(() => { const C = window.__cb.Emergency.calls.find(C => C.kind === 'fire'); return C ? { type: C.unit.type, crew: C.crew.length, ph: C.crew.map(p => p.job.ph), hose: C.crew.map(p => +(p.anim.hoseW || 0).toFixed(2)), hoses: (C.hoses || []).length, fire: +window.__wreck.wreckFire.toFixed(0) } : null; });
    if (fire && fire.ph.filter(q => q === 'spray').length >= 2 && fire.hose.some(h => h > 0.6)) break;
  }
  check('a fire engine comes and the crew get water on it', st === 'work' && fire && fire.type === 'firetruck' && fire.ph.includes('spray') && fire.hoses > 0, fire);
  const w = await ev(() => ({ x: window.__wreck.x, z: window.__wreck.z }));
  await lookAt(ev, w.x, w.z, 0.25, 1);
  await step(0.2);
  await shot('firefighters');
  let out = null;
  for (let i = 0; i < 60 && !out; i++) { await step(0.5); out = await ev(() => window.__wreck.wreckFire <= 0 ? { t: window.__cb.Game.time } : null); }
  check('they put the fire out', !!out, out);
  fin = null;
  for (let i = 0; i < 80 && !fin; i++) { await step(0.5); fin = await ev(() => window.__cb.Emergency.calls.some(C => C.kind === 'fire') ? null : true); }
  check('then pack up and go', !!fin, fin);
  // shooting near a scene sends the crew running
  await ev(() => { const cb = window.__cb, P = cb.Player; window.__vic2 = cb.Peds.spawnAt(P.x + 0.8, P.z + 7, { h: 0, noMind: true }); });
  await step(0.2); await ev(() => window.__vic2.die(0, 0, 1, 8, 30));
  for (let i = 0; i < 14; i++) await step(0.5);
  await ev(() => { const C = window.__cb.Emergency.calls.find(C => C.kind === 'medic'); if (C) C.wait = 0; });
  st = null;
  for (let i = 0; i < 90 && st !== 'work'; i++) { await step(0.5); st = await ev(() => { const C = window.__cb.Emergency.calls.find(C => C.kind === 'medic'); return C ? C.st : 'gone'; }); }
  for (let i = 0; i < 30; i++) { await step(0.5); const ok = await ev(() => { const C = window.__cb.Emergency.calls.find(C => C.kind === 'medic'); return !!C && C.crew.some(p => p.job && p.job.ph === 'treat'); }); if (ok) break; }
  const run = await ev(() => { const cb = window.__cb, E = cb.Emergency, C = E.calls.find(C => C.kind === 'medic'); const crew = C ? C.crew.slice() : []; cb.Brain.hear('gunshot', cb.Player.x, cb.Player.z, { by: cb.Player }); return crew.map(p => p.state); });
  await step(0.5);
  const fled = await ev(() => { const E = window.__cb.Emergency; return { calls: E.calls.filter(C => C.kind === 'medic').length }; });
  check('gunfire at a scene sends the crew running', run.length === 2 && fled.calls === 0, { before: run, fled });
  done('emergency');
}

// people at work behind the office windows: in the morning, at midday, after hours
export async function offices({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; });
  const t = await ev(() => {
    const cb = window.__cb;
    let best = null, bd = Infinity;
    for (const b of cb.City.bldg) { if (b.mat !== 'glass' || b.h < 40) continue; const t0 = b.tiers[0], d = Math.hypot((t0.x0 + t0.x1) / 2 - 640, t0.z1 - 400); if (d < bd) { bd = d; best = t0; } }
    return best ? { x: (best.x0 + best.x1) / 2, z: best.z1 } : null;
  });
  console.log('TOWER', JSON.stringify(t));
  if (!t) return;
  for (const [hr, name] of [[10.5, 'office-morning'], [12.5, 'office-lunch'], [20.5, 'office-evening']]) {
    await ev(([hr]) => { window.__cb.Time.hour = hr; }, [hr]);
    await tp(t.x + 3, t.z + 24, Math.PI);
    await ev(([x, z]) => { const cb = window.__cb, P = cb.Player; cb.CameraRig.yaw = Math.atan2(-(x - P.x), -(z - P.z)); cb.CameraRig.pitch = -0.32; cb.CameraRig.mode = 0; }, [t.x, t.z]);
    await step(0.6);
    await shot(name);
  }
  const w = await ev(() => { const F = window.__cb.Facade; return F && F.U ? +F.U.uWork.value.toFixed(2) : null; });
  console.log('WORK', w);
}

export async function emdbg({ ev, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 12; cb.Weather.force('clear'); });
  await tp(651, 452, 0);
  for (let i = 0; i < 4; i++) await step(0.5);
  console.log('PRE', JSON.stringify(await ev(() => ({ free: window.__cb.Humans.free.length, peds: window.__cb.Peds.list.length, state: window.__cb.Game.state }))));
  await ev(() => { const cb = window.__cb, P = cb.Player; window.__vic = cb.Peds.spawnAt(P.x + 0.8, P.z + 7, { h: 0, noMind: true }); });
  await step(0.2); await ev(() => window.__vic.die(0, 0, 1, 8, 30));
  for (let i = 0; i < 20; i++) {
    await step(0.5);
    const r = await ev(() => { const p = window.__vic, E = window.__cb.Emergency; return { slot: p.slot, removed: !!p.removed, dead: p.dead, rag: p.rag, deadT: +(p.deadT || 0).toFixed(1), ems: !!p.ems, x: +p.x.toFixed(1), z: +p.z.toFixed(1), calls: E.calls.map(C => C.kind + ':' + C.st) }; });
    console.log('T' + i, JSON.stringify(r));
  }
}

export async function emdbg2({ ev, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 12; cb.Weather.force('clear'); });
  await tp(651, 452, 0);
  for (let i = 0; i < 4; i++) await step(0.5);
  await ev(() => { const cb = window.__cb, P = cb.Player; window.__vic = cb.Peds.spawnAt(P.x + 0.8, P.z + 7, { h: 0, noMind: true }); });
  await step(0.2); await ev(() => window.__vic.die(0, 0, 1, 8, 30));
  for (let i = 0; i < 14; i++) await step(0.5);
  await ev(() => { const C = window.__cb.Emergency.calls.find(C => C.kind === 'medic'); if (C) C.wait = 0; });
  for (let i = 0; i < 80; i++) {
    await step(0.5);
    const r = await ev(() => {
      const E = window.__cb.Emergency, C = E.calls.find(C => C.kind === 'medic');
      if (!C) return 'nocall';
      const v = C.unit;
      return { st: C.st, t: +(C.t || 0).toFixed(1), done: !!C.done, stop: C.stop ? [C.stop.x, C.stop.z, C.stop.A, C.stop.B] : null,
        v: v ? { x: +v.x.toFixed(1), z: +v.z.toFixed(1), sp: +v.speed.toFixed(1), mode: v.ai && v.ai.mode, arr: v.ai && v.ai.arrived, route: v.ai && v.ai.route && v.ai.route.map(n => n.join(',')).join(' '), lights: !!v.lightsOn, removed: !!v.removed } : null,
        crew: C.crew.map(p => ({ st: p.state, ph: p.job && p.job.ph, rm: !!p.removed, slot: p.slot, x: +p.x.toFixed(1), z: +p.z.toFixed(1) })) };
    });
    console.log('T' + i, JSON.stringify(r));
    if (r === 'nocall') break;
  }
}

export async function emdbg3({ ev, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 12; cb.Weather.force('clear'); });
  await tp(651, 452, 0);
  for (let i = 0; i < 4; i++) await step(0.5);
  const kind = process.env.EMK || 'medic';
  if (kind === 'fire') await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sedan', P.x - 5.5, P.z + 14, 0); v.explode(); window.__wreck = v; });
  else await ev(() => { const cb = window.__cb, P = cb.Player; const p = cb.Peds.spawnAt(P.x + 0.8, P.z + 7, { h: 0, noMind: true }); window.__vic = p; });
  if (kind !== 'fire') { await step(0.2); await ev(() => window.__vic.die(0, 0, 1, 8, 30)); }
  for (let i = 0; i < 14; i++) await step(0.5);
  await ev(([k]) => { const C = window.__cb.Emergency.calls.find(C => C.kind === k); if (C) C.wait = 0; }, [kind]);
  for (let i = 0; i < 160; i++) {
    await step(0.5);
    const r = await ev(([k]) => {
      const E = window.__cb.Emergency, C = E.calls.find(C => C.kind === k);
      if (!C) return 'nocall';
      const v = C.unit;
      return { st: C.st, t: +(C.t || 0).toFixed(1), fire: C.car ? +C.car.wreckFire.toFixed(0) : null, v: v ? { sp: +v.speed.toFixed(1), arr: v.ai && v.ai.arrived, d: +Math.hypot(v.x - C.x, v.z - C.z).toFixed(1) } : null, g: E.gurneys.length,
        crew: C.crew.map(p => ({ st: p.state, ph: p.job && p.job.ph, jt: p.job ? +(p.job.t || 0).toFixed(1) : null, rm: !!p.removed, d: +Math.hypot(p.x - C.x, p.z - C.z).toFixed(1) })) };
    }, [kind]);
    if (i % 4 === 0 || r === 'nocall') console.log('T' + i, JSON.stringify(r));
    if (r === 'nocall') break;
  }
}

export async function raindbg({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Weather.force('rain'); });
  await tp(649, 430, 0);
  for (let i = 0; i < 4; i++) await step(0.5);
  const info = await ev(() => { const W = window.__cb.Weather, m = W.rainMesh; return { vis: m.visible, inScene: !!m.parent, ic: m.geometry.instanceCount, max: m.geometry._maxInstanceCount, amt: W.rainU.uAmt.value, a: W.rainU.uA.value, cam: m.material.uniforms.uCam.value.toArray().map(v => +v.toFixed(1)), prog: !!m.material.program }; });
  console.log('RAIN', JSON.stringify(info));
  await shot('rain-normal');
  await ev(() => { const W = window.__cb.Weather; W.rainU.uA.value = 1; W.rainU.uCol.value.setRGB(3, 0, 0); W.rainMesh.material.vertexShader = W.rainMesh.material.vertexShader.replace('* s * 0.011', '* s * 0.08'); W.rainMesh.material.needsUpdate = true; W.updateRainOff = true; });
  await ev(() => { const W = window.__cb.Weather; W._upd = W.updateRain; W.updateRain = function () { this._upd(); this.rainU.uA.value = 1; this.rainU.uCol.value.setRGB(3, 0, 0); }; });
  await step(0.2);
  await shot('rain-red');
  const errs = await ev(() => { const gl = window.__cb.renderer.getContext(); return gl.getError(); });
  console.log('GLERR', errs);
}

export async function raindbg2({ ev, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Weather.force('rain'); });
  await tp(649, 430, 0);
  for (let i = 0; i < 4; i++) await step(0.5);
  const r = await ev(() => {
    const cb = window.__cb, W = cb.Weather, m = W.rainMesh, R = cb.renderer;
    cb.draw();
    const pr = R.properties.get(m.material);
    const prog = pr.currentProgram;
    const out = { hasProg: !!prog, keys: Object.keys(pr), diag: prog && prog.diagnostics ? JSON.stringify(prog.diagnostics).slice(0, 600) : null, layers: m.layers.mask, camLayers: cb.camera.layers.mask, pos: m.position.toArray(), matVis: m.material.visible, count: m.geometry.index.count, drawRange: [m.geometry.drawRange.start, m.geometry.drawRange.count] };
    // where does the first drop land on screen?
    const U = W.rainU, d = m.geometry.attributes.aDrop.array, BOX = [46, 28, 46];
    const T = U.uT.value, sp = 8.5 + d[3] * 3.5, p = [d[0] * BOX[0], d[1] * BOX[1] - T * sp, d[2] * BOX[2]];
    const cam = U.uCam.value.toArray(), w = p.map((v, k) => cam[k] + (((v - cam[k] + BOX[k] / 2) % BOX[k]) + BOX[k]) % BOX[k] - BOX[k] / 2);
    const v3 = new cb.THREE.Vector3(...w).project(cb.camera);
    out.drop0 = { w: w.map(v => +v.toFixed(1)), ndc: v3.toArray().map(v => +v.toFixed(2)), T: +T.toFixed(1) };
    out.inScene = cb.scene.children.includes(m);
    out.rinfo = R.info.render.calls;
    return out;
  });
  console.log('DBG', JSON.stringify(r));
}

export async function raindbg3({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Weather.force('rain'); });
  await tp(649, 430, 0);
  for (let i = 0; i < 4; i++) await step(0.5);
  // 1: the rain geometry with a minimal shader that puts every drop at a fixed spot in front of the camera
  await ev(() => {
    const cb = window.__cb, W = cb.Weather, m = W.rainMesh, T = cb.THREE;
    W.dbgMat = m.material;
    m.material = new T.ShaderMaterial({ uniforms: W.rainU, transparent: true, depthWrite: false, fog: false,
      vertexShader: 'attribute vec4 aDrop; uniform vec3 uCam; void main(){ vec3 w = uCam + vec3((aDrop.x - 0.5) * 10.0, (aDrop.y - 0.5) * 6.0 + 1.0, 8.0 + aDrop.z * 4.0) + vec3(position.x * 0.03, position.y * 0.5, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
      fragmentShader: 'void main(){ gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); }' });
  });
  await step(0.1);
  await shot('minimal');
  // 2: the real shader, but with the fade and the amount taken out
  await ev(() => {
    const cb = window.__cb, W = cb.Weather, m = W.rainMesh, T = cb.THREE;
    const vs = W.dbgMat.vertexShader.replace(/vA = .*?;/s, 'vA = 1.0;');
    m.material = new T.ShaderMaterial({ uniforms: W.rainU, transparent: true, depthWrite: false, fog: false, vertexShader: vs, fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); }' });
    window.__vs = vs;
  });
  await step(0.1);
  await shot('nofade');
  console.log('VS', await ev(() => window.__vs.slice(0, 1400)));
}

export async function raindbg4({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Weather.force('rain'); });
  await tp(649, 430, 0);
  for (let i = 0; i < 4; i++) await step(0.5);
  const r = await ev(() => {
    const cb = window.__cb, T = cb.THREE, c = cb.camera, f = new T.Vector3(0, 0, -1).applyQuaternion(c.quaternion);
    const at = c.position.clone().addScaledVector(f, 8);
    const a = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xff0000 })); a.position.copy(at).add(new T.Vector3(-1.5, 0, 0)); cb.scene.add(a);
    const b = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.0, 1.0, 0.0, 1.0); }' })); b.position.copy(at).add(new T.Vector3(1.5, 0, 0)); cb.scene.add(b);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
    const q = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.0, 0.0, 1.0, 1.0); }' }));
    q.position.copy(at).add(new T.Vector3(0, 1.2, 0)); q.frustumCulled = false; cb.scene.add(q);
    return { cam: c.position.toArray().map(v => +v.toFixed(1)), f: f.toArray().map(v => +v.toFixed(2)) };
  });
  console.log('CAM', JSON.stringify(r));
  await step(0.1);
  await shot('boxes');
}

// a close look through one office floor's windows: the camera hung outside at desk height
export async function officeclose({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Weather.wet = 0; cb.Time.hour = 10.5; });
  const t = await ev(() => {
    const cb = window.__cb;
    let best = null, bd = Infinity;
    for (const b of cb.City.bldg) { if (b.mat !== 'glass' || b.h < 40) continue; const t0 = b.tiers[0], d = Math.hypot((t0.x0 + t0.x1) / 2 - 640, t0.z1 - 400); if (d < bd) { bd = d; best = t0; } }
    return best ? { x: (best.x0 + best.x1) / 2, z: best.z1 } : null;
  });
  await tp(t.x + 3, t.z + 24, Math.PI);
  await step(0.5);
  for (const [hr, name, y] of [[10.5, 'desks-morning', 9.2], [10.5, 'desks-morning-hi', 13.0], [21, 'desks-night', 9.2]]) {
    await ev(([hr]) => { window.__cb.Time.hour = hr; }, [hr]);
    await step(0.3);
    await ev(([x, z, y]) => {
      const cb = window.__cb, c = cb.camera;
      cb.Game.holdCam = true;
      c.position.set(x + 1.5, y, z + 3.2); c.lookAt(x + 1.5, y - 0.6, z); c.updateMatrixWorld();
      cb.draw();
    }, [t.x, t.z, y]);
    await shot(name);
  }
}
