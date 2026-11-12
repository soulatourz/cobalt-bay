// ---------- football, watched up close at pitch level (for looking at: tackles, dribbles, the keeper) ----------
export async function matchview({ ev, shot, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Save.d.day = 5; cb.Time.hour = 20.02; cb.Time.speed = 1 / 60; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; const S = cb.STADIUM; cb.Player.place(S.cx, S.cz + S.in.hz + S.depth + 14, Math.PI); window.__tk = 0; const M = cb.Match, g = M.gesture.bind(M); M.gesture = (p, pose, t) => { if (pose === cb.POSES.fbTackle || pose === cb.POSES.fbSlide) window.__tk++; return g(p, pose, t); }; });
  for (let i = 0; i < 20; i++) await step(0.5);
  // (the camera down by the ball, at head height, following it)
  const follow = async () => ev(() => { const cb = window.__cb, M = cb.Match, s = M.sim; if (!s) return null; const b = s.ball, S = cb.STADIUM; const P = cb.Player; P.x = b.x + 9; P.z = b.z + 9; P.y = M.Y || P.y; cb.CameraRig.yaw = Math.atan2(P.x - b.x, P.z - b.z); cb.CameraRig.pitch = 0.12; return { tk: window.__tk }; });
  for (let i = 0; i < 10; i++) { await follow(); await step(0.4); await follow(); await shot('pitch-' + i); }
  // wait for a tackle and catch it
  for (let i = 0; i < 80; i++) { const r = await follow(); await step(0.1); if (r && r.tk > 0) { await follow(); await shot('tackle'); break; } }
  const r = await ev(() => ({ tk: window.__tk }));
  console.log('STATE', JSON.stringify(r));
  console.log('CHECKS 0/0');
}
