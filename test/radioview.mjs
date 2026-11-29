// ---------- V162: the radio ----------
// node test/play.mjs radioview
export async function radioview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 20.2; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999;
    // (what the radio says, as it's said: the voices may be missing here)
    window.__said = []; const V = cb.Voices; V._speak = V._speak || V.speak; V.speak = (t, a, b, c) => { window.__said.push(t); return V.SS ? V._speak.call(V, t, a, b, c) : { }; };
    if (!cb.Audio.ready && cb.Audio.init) cb.Audio.init();
  });
  // in a car, on Ritmo 104: the station and the song on the plate, the music playing
  await ev(() => { const cb = window.__cb, v = cb.Vehicles.spawn('sedan', 1210, 410, 0, {}); cb.Player.place(1210, 408, 0); cb.Game.enterVehicle(v); cb.Save.d.settings.station = 3; });
  await step(2.5);
  const a = await ev(() => { const cb = window.__cb, R = cb.Audio.rad, el = document.getElementById('radio'); return { ready: !!cb.Audio.ready, st: R && R.station, title: R && R.title, artist: R && R.artist, bar: R && R.bar, step: R && R.step, plate: el && !el.hidden ? el.textContent : null, stations: cb.STATIONS.length }; });
  await shot('tuned');
  ok('seven stations; tuned to Ritmo 104 the plate shows the station and the song', a.stations === 7 && a.st === 3 && a.title && a.artist && a.plate && /Ritmo 104/.test(a.plate) && a.plate.includes(a.title), a);
  // the song ends: the next one in its own key; every couple of songs the DJ comes in over the music
  await ev(() => { const cb = window.__cb, R = cb.Audio.rad; R.songEnd = R.bar + 1; cb.Radio.songs = 1; window.__said = []; cb.Radio.heard = []; });
  await step(1);
  // (the radio runs on the audio clock, in real time: give it a few seconds)
  for (let k = 0; k < 20; k++) { await new Promise(r => setTimeout(r, 500)); if (await ev(() => window.__cb.Radio.heard.length > 0)) break; }
  const b = await ev(() => { const cb = window.__cb, R = cb.Audio.rad, el = document.getElementById('radio'); return { title: R.title, heard: cb.Radio.heard.slice(), said: window.__said.slice(), duck: cb.Radio.duck(), plate: el && !el.hidden ? el.textContent : null }; });
  ok('a new song, then the DJ over the music (it dips), the line on the plate', b.title && b.title !== a.title && b.heard.length >= 1 && b.duck < 1 && b.plate && b.plate.includes(b.heard[0].slice(0, 20)), b);
  // the news knows what's going on: a chase, and where
  const n = await ev(() => { const cb = window.__cb; cb.Police.heatLevel = 2; const r = cb.Radio.newsLine(); cb.Police.heatLevel = 0; const d = cb.districtName(cb.Player.x, cb.Player.z); return { r, d }; });
  ok('the news: a chase on, it leads with it, and where', n.r && n.r.urgent && n.r.text.includes(n.d) && /Police are chasing/.test(n.r.text), n);
  // every station plays: trap, house, the talk show (the host, then the callers)
  const steps = {};
  for (const st of [4, 5]) {
    await ev((s) => { window.__cb.Save.d.settings.station = s; }, st);
    await step(2);
    steps[st] = await ev(() => { const R = window.__cb.Audio.rad; return { st: R.station, step: R.step, title: R.title }; });
  }
  await ev(() => { const cb = window.__cb; cb.Save.d.settings.station = 6; cb.Radio.heard = []; cb.Radio.until = 0; cb.Radio.u = null; cb.Radio.talk.next = 0; });
  await step(3);
  // (the host's lines take a while: move it along)
  for (let k = 0; k < 4; k++) { await ev(() => { const cb = window.__cb; cb.Radio.until = 0; cb.Radio.u = null; cb.Radio.talk.next = 0; }); await step(0.4); }
  const t = await ev(() => ({ heard: window.__cb.Radio.heard.slice(), step: window.__cb.Radio.talk.step }));
  await shot('talk');
  ok('The Heat and Pulse 88 play their own songs; Tidewater Talk: the host, then a caller', steps[4].st === 4 && steps[4].step > 4 && steps[5].st === 5 && steps[5].step > 4 && steps[4].title !== steps[5].title && t.heard.length >= 3 && /Tidewater Talk with Morgan Reyes/.test(t.heard[0]), { steps, t });
  // Q goes back a station, R forward; out of the car the radio stops talking
  const q = await ev(() => { const cb = window.__cb; cb.Audio.nextStation(-1); const back = cb.Save.d.settings.station; cb.Audio.nextStation(1); const fwd = cb.Save.d.settings.station; cb.Audio.nextStation(1); const wrap = cb.Save.d.settings.station; return { back, fwd, wrap }; });
  await ev(() => { const cb = window.__cb; cb.Save.d.settings.station = 1; cb.Radio.say('A test line from the DJ.', 'dj1', true, null); cb.Game.exitVehicle && cb.Game.exitVehicle(); });
  await step(1);
  const o = await ev(() => { const cb = window.__cb; return { duck: cb.Radio.duck(), listening: cb.Radio.listening, inCar: !!cb.Player.vehicle }; });
  ok('Q back, R forward (round to Off); out of the car the radio stops', q.back === 5 && q.fwd === 6 && q.wrap === 0 && !o.inCar && !o.listening && o.duck === 1, { q, o });
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
