// the metro, close up: the platform people, a train in from beside it, getting off
export async function metrodbg({ ev, shot, step, press }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  // on the Old Quarter platform, facing along it
  const st = await ev(() => { const cb = window.__cb, M = cb.Metro, st = M.stops[4], P = cb.Player; const x = st.x + st.fx * -6 + st.rx * 5.5, z = st.z + st.fz * -6 + st.rz * 5.5; P.place(x, z, Math.atan2(st.fx, st.fz), cb.METRO.floor); cb.CameraRig.yaw = P.h + Math.PI; return { x: st.x, z: st.z, fx: st.fx, fz: st.fz, rx: st.rx, rz: st.rz, i: st.i }; });
  for (let i = 0; i < 4; i++) await step(0.5);
  const a = await ev(() => { const cb = window.__cb, R = cb.MetroRun, P = cb.Player; const L = R.plat.get(4); return { py: +P.y.toFixed(2), L: L ? L.length : null, peds: cb.Peds.list.filter(p => p.tag === 'metro').map(p => ({ y: +p.y.toFixed(2), st: p.state, rm: p.removed, slot: p.slot })), free: cb.Humans.free.length }; });
  console.log('A', JSON.stringify(a));
  for (let i = 0; i < 30; i++) await step(0.5);
  const b = await ev(() => { const cb = window.__cb, R = cb.MetroRun; const L = R.plat.get(4); return { L: L ? L.length : null, peds: cb.Peds.list.filter(p => p.tag === 'metro').map(p => ({ y: +p.y.toFixed(2), st: p.state, rm: p.removed, slot: p.slot, x: +p.x.toFixed(1), z: +p.z.toFixed(1) })), free: cb.Humans.free.length, seen: R.seen(0, 0) }; });
  console.log('B', JSON.stringify(b));
  await shot('platform-people');
  // a train in on this side, seen from the platform at standing height, broadside
  await ev(() => { window.__cb.MetroRun.fastForward(window.__cb.Metro.stops[4], 1); });
  for (let i = 0; i < 6; i++) await step(0.5);
  await ev(([st]) => { const cb = window.__cb; const c = [st.x + st.fx * -2 + st.rx * 6.6, 10.4, st.z + st.fz * -2 + st.rz * 6.6]; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(st.x + st.fx * 4 + st.rx * 2, 9.8, st.z + st.fz * 4 + st.rz * 2); cb.camera.updateMatrixWorld(); }, [st]);
  await shot('train-broadside');
  await ev(([st]) => { const cb = window.__cb; const c = [st.x + st.fx * -14 + st.rx * 4.6, 10.5, st.z + st.fz * -14 + st.rz * 4.6]; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(st.x + st.fx * 6 + st.rx * 3.2, 9.8, st.z + st.fz * 6 + st.rz * 3.2); cb.camera.updateMatrixWorld(); }, [st]);
  await shot('along-the-train');
  // from the street below
  await ev(([st]) => { const cb = window.__cb; const c = [st.x + st.fx * 10 + st.rx * 9, 1.7, st.z + st.fz * 10 + st.rz * 9]; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(st.x - st.fx * 10, 7.5, st.z - st.fz * 10); cb.camera.updateMatrixWorld(); }, [st]);
  await shot('station-from-street');
  // the stairs, from the sidewalk
  await ev(([st]) => { const cb = window.__cb, S = cb.Metro.stops[4].stairR; const c = [S.bottom[0] + st.fx * 8 + st.rx * 4, 1.7, S.bottom[1] + st.fz * 8 + st.rz * 4]; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(S.top[0], 5, S.top[1]); cb.camera.updateMatrixWorld(); }, [st]);
  await shot('stairs');
  // night: the station lit
  await ev(() => { window.__cb.Time.hour = 22; });
  for (let i = 0; i < 4; i++) await step(0.5);
  await ev(([st]) => { const cb = window.__cb; const c = [st.x + st.fx * -15 + st.rx * 6, 10.6, st.z + st.fz * -15 + st.rz * 6]; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(st.x + st.fx * 8 + st.rx * 3, 9.8, st.z + st.fz * 8 + st.rz * 3); cb.camera.updateMatrixWorld(); }, [st]);
  await shot('night-platform');
  await ev(([st]) => { const cb = window.__cb; const c = [st.x + st.fx * 30 + st.rx * 10, 2.0, st.z + st.fz * 30 + st.rz * 10]; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(st.x, 8, st.z); cb.camera.updateMatrixWorld(); }, [st]);
  await shot('night-from-street');
}
