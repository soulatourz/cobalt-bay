// ---------- V158: going live on Flash ----------
// node test/play.mjs liveview
export async function liveview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__says = []; cb.HUD.say = (a, b) => window.__says.push(a + ': ' + b); cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; cb.Time.hour = 17.8; });
  // in a fast car on a long street
  await ev(() => { const cb = window.__cb; cb.Player.place(400, 880, Math.PI / 2); const v = cb.Vehicles.spawn('sports', 404, 880, Math.PI / 2, {}); cb.Game.enterVehicle(v); window.__v = v; cb.Save.d.cash = 100; const F = cb.Feed.S(); F.followers = 800; window.__f0 = F.followers; });
  await step(2);
  const s0 = await ev(() => { const cb = window.__cb; cb.Live.start(); return { on: cb.Live.on, v: cb.Live.viewers, card: getComputedStyle(document.getElementById('liveCard')).display }; });
  ok('Shift+L: you\'re live, the LIVE card up with who\'s watching', s0.on && s0.v >= 1 && s0.card === 'block', s0);
  await step(6);
  const v1 = await ev(() => window.__cb.Live.viewers);
  // a dare from the chat: hit a hundred
  await ev(() => { const cb = window.__cb, L = cb.Live; L.dare = { D: cb.LIVE_DARES.find(d => d.id === 'speed'), left: 90 }; });
  await step(0.3);
  await ev(() => { const v = window.__v; v.vx = 47 * Math.sin(v.h); v.vz = 47 * Math.cos(v.h); });
  await step(0.5);
  const d1 = await ev(() => { const L = window.__cb.Live; return { dare: !!L.dare, tips: Math.round(L.tips), mph: Math.round(L.S.mph), hype: +L.hype.toFixed(2) }; });
  ok('the chat dares you to hit 100 mph: do it and the tips come in', !d1.dare && d1.tips >= 20, d1);
  // a crash: they pile in
  const pre = await ev(() => window.__cb.Live.hype);
  await ev(() => { const v = window.__v; v.health -= 300; });
  await step(4);
  const c1 = await ev(() => { const L = window.__cb.Live; return { hype: +L.hype.toFixed(2), viewers: L.viewers, chat: [...document.querySelectorAll('#liveChat > div')].map(d => d.textContent).slice(-4) }; });
  ok('a crash on stream: the chat reacts and more come to watch', c1.hype > pre && c1.chat.length >= 3, { pre, c1, v1 });
  await ev(() => { const cb = window.__cb, v = window.__v; cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(v.x - Math.sin(v.h) * 8, v.y + 3, v.z - Math.cos(v.h) * 8); C.lookAt(v.x, v.y + 1, v.z); }; });
  await step(0.5); await shot('live');
  // end it: the tips, new followers, the replay on your feed
  await step(12);
  const e = await ev(() => { const cb = window.__cb, L = cb.Live, tips = Math.round(L.tips), c0 = cb.Save.d.cash; L.stop(); const F = cb.Feed.S(); return { tips, cash: cb.Save.d.cash - c0, fol: F.followers - window.__f0, post: F.posts[0] && F.posts[0].text, on: L.on, peak: L.peak }; });
  ok('end it: the tips are yours, new followers, the replay on your feed', !e.on && e.cash === e.tips && e.tips > 0 && e.fol > 0 && /Was live/.test(e.post || ''), e);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
