// ---------- V186: on the news (SkyCam 6) ----------
// node test/play.mjs newsview
export async function newsview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__says = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = (w, l) => window.__says.push(w + ': ' + l); cb.Save.d.settings.tips = false; cb.Time.hour = 12; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999;
    const n = cb.nearestNode(600, 400), x = n[0] * 80 - 3.2, z = n[1] * 80 + 30;
    cb.Player.place(x, z, 0); const v = cb.Vehicles.spawn('sports', x, z, 0); cb.Game.enterVehicle(v); v.health = 5000; v.owned = true; window.__nv = v;
    cb.CameraRig.yaw = Math.PI; cb.Police.setHeat(3);
  });
  const hold = () => ev(() => { const cb = window.__cb; if (cb.Police.heatLevel < 3) cb.Police.setHeat(3); const v = window.__nv; if (v && !v.dead) v.health = 5000; cb.Player.health = 100; });
  await step(2); await hold();
  const a = await ev(() => { const N = window.__cb.News; return { hot: +N.hot.toFixed(1), live: N.live }; });
  for (let k = 0; k < 4; k++) { await step(2); await hold(); }
  const b = await ev(() => {
    const cb = window.__cb, N = cb.News, C = N.chase, el = N.el;
    return { live: N.live, chase: !!C, heli: !!(N.heli && N.heli.m.g.visible), box: el && el.style.display, head: N.hd && N.hd.textContent, brk: N.bk && N.bk.textContent, tick: N.ticker && C ? N.ticker() : null, toast: window.__toasts.find(t => /Channel 6/.test(t)), says: window.__says.filter(s => /^Channel 6/.test(s)) };
  });
  ok('three bars and a few seconds out in the open: Cobalt Bay News is on you, live (the box comes up in the corner, BREAKING NEWS, the headline, the ticker, the anchor)', !a.live && a.hot > 1 && b.live && b.chase && b.heli && b.box === 'block' && /^Police chase in /.test(b.head || '') && b.brk === 'BREAKING NEWS' && /driving a .*sports|driving a /i.test(b.tick || '') && /police unit/.test(b.tick || '') && b.toast && b.says.length > 0, { a, b });
  for (let k = 0; k < 4; k++) { await step(2); await hold(); }
  const c = await ev(() => {
    const cb = window.__cb, N = cb.News, h = N.heli, P = cb.Player, v = P.vehicle, T = cb.THREE;
    const tx = v ? v.x : P.x, tz = v ? v.z : P.z, ty = v ? v.y + 0.8 : P.y + 1;
    const fwd = N.cam.getWorldDirection(new T.Vector3()), to = new T.Vector3(tx - N.cam.position.x, ty - N.cam.position.y, tz - N.cam.position.z).normalize();
    const vb = N.vid.getBoundingClientRect();
    return { dist: Math.round(Math.hypot(h.x - tx, h.z - tz)), up: Math.round(h.y - cb.groundHeight(h.x, h.z)), aim: +(Math.acos(Math.min(1, fwd.dot(to))) * 180 / Math.PI).toFixed(2), fov: +N.cam.fov.toFixed(1), frames: N.frames, box: [Math.round(vb.width), Math.round(vb.height)] };
  });
  await shot('news-live');
  c.frames = await ev(() => window.__cb.News.frames);
  ok('SkyCam 6 circles off to one side, high up, its camera on you and zoomed in; the picture goes into the box', c.dist > 40 && c.dist < 320 && c.up > 60 && c.aim < 4 && c.fov < 32 && c.frames > 0 && c.box[0] > 150 && Math.abs(c.box[0] / c.box[1] - 16 / 9) < 0.05, c);
  // out of the car: a manhunt
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(); });
  await step(1.5); await hold();
  const d = await ev(() => ({ head: window.__cb.News.hd.textContent, tick: window.__cb.News.ticker() }));
  ok('out of the car, the story changes: a manhunt, the suspect on foot', /^Manhunt in /.test(d.head) && /on foot/.test(d.tick), d);
  // you lose them: the update, the story on the feed, the radio has it
  await ev(() => { const cb = window.__cb; cb.Police.reset(); });
  await step(1);
  const e = await ev(() => {
    const cb = window.__cb, N = cb.News, posts = cb.Feed.S().posts, p = posts.find(q => /SkyCam 6/.test(q.text || ''));
    return { result: N.chase && N.chase.result, head: N.hd.textContent, brk: N.bk.textContent, post: p && p.text, by: p && p.by, S: cb.Save.d.news, radio: (cb.Radio.newsLine() || {}).text };
  });
  await shot('news-update');
  ok('lose the cops: the chyron says the suspect got away, the story goes on the feed and on the radio news', e.result === 'escaped' && /gets away/i.test(e.head) && e.brk === 'UPDATE' && /got away/.test(e.post || '') && e.by === '@cobaltbaynews' && e.S.chases === 1 && e.S.escaped === 1 && /helicopter had it live/.test(e.radio || ''), e);
  await step(5);
  const f = await ev(() => { const N = window.__cb.News; return { box: N.el.style.display, live: N.live, leaving: N.heli.leaving }; });
  ok('a few seconds later the picture goes and the helicopter heads off', f.box === 'none' && !f.live && f.leaving, f);
  // another chase, and this time they get you
  await ev(() => { const cb = window.__cb, P = cb.Player, v = window.__nv; P.place(v.x + 2, v.z, 0); cb.Game.enterVehicle(v); cb.Police.setHeat(3); });
  for (let k = 0; k < 4; k++) { await step(2); await hold(); }
  const g0 = await ev(() => ({ live: window.__cb.News.live, chases: window.__cb.Save.d.news.chases }));
  await ev(() => window.__cb.Game.busted());
  await step(0.6);
  const g = await ev(() => { const cb = window.__cb, N = cb.News, posts = cb.Feed.S().posts; return { result: N.chase && N.chase.result, head: N.hd.textContent, post: (posts.find(q => /in custody/.test(q.text || '')) || {}).text }; });
  ok('back on the news (they come straight back round), and cuffed: suspect in custody, on the feed', g0.live && g0.chases === 2 && g.result === 'custody' && /custody/i.test(g.head) && !!g.post, { g0, g });
  await step(4);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
