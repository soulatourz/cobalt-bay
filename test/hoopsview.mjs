// ---------- basketball, watched up close (for looking at, frame by frame) ----------
// node test/play.mjs hoopsview
export async function hoopsview({ ev, shot, step }) {
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 16; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.HUD.say = () => {}; cb.HUD.toast = () => {};
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const C = cb.City.courts[0], cx = (C.x0 + C.x1) / 2, cz = (C.z0 + C.z1) / 2;
    P.place(C.x1 + 1.6, cz + 2, -Math.PI / 2);
    window.__hs = { good: 0, goodIn: 0, bad: 0, badIn: 0 };
    const H = cb.Hoops, r0 = H.release.bind(H), s0 = H.scored.bind(H);
    H.release = (p) => { r0(p); const B = H.ball; if (B.state === 'shot') { B.__good = B.vx !== undefined && window.__lastGood; } };
    H.scored = (t, pts, w) => { const B = H.ball; if (B.__g) window.__hs.goodIn++; else window.__hs.badIn++; return s0(t, pts, w); };
  });
  await step(3);
  // inside the fence, on the sideline level with the top of the key
  await ev(() => { const cb = window.__cb, H = cb.Hoops, G = H.court; if (!G) return; const C = cb.City.courts[0], cz = (C.z0 + C.z1) / 2, s = Math.sign(cz - G.rim.z) || 1; cb.Player.place(C.x1 - 0.7, G.rim.z + s * 3.5, -Math.PI / 2); window.__hv = { x: G.rim.x, z: G.rim.z + s * 2.5 }; });
  // look from the sideline at the half being played, a little above head height
  const frame = async (name) => { await ev(() => { const cb = window.__cb, G = cb.Hoops.court; if (!G) return; const cam = cb.camera; const T = window.__hv || { x: G.rim.x, z: G.rim.z }; cb.CameraRig.yaw = Math.atan2(cb.Player.x - T.x, cb.Player.z - T.z); cb.CameraRig.pitch = 0.1; }); await shot(name); };
  for (let i = 0; i < 8; i++) { await step(i === 0 ? 6 : 0.35); await frame('court-' + i); }
  await step(4);
  for (let i = 0; i < 6; i++) { await step(0.3); await frame('court-b' + i); }
  const s = await ev(() => { const H = window.__cb.Hoops; return { score: H.game && H.game.s, peds: H.peds.map(p => ({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), v: +Math.hypot(p.hp.vx, p.hp.vz).toFixed(1), ly: +(p.anim.legYaw || 0).toFixed(2), back: !!p.anim.back, pose: p.anim.over && Object.keys(window.__cb).length ? '' : '' })) }; });
  console.log('STATE', JSON.stringify(s));
  console.log('CHECKS 0/0');
}
