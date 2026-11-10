// ---------- V74: karaoke night at a lounge ----------
// node test/play.mjs karaoke
// A lounge after 8: the stage and its screen, someone from the room singing, picking a song, singing it yourself
// (Space on the words), the score, and no karaoke in the afternoon.
export async function karaoke({ ev, shot, step, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT); cb.Missions.autoT = true; cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 21; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; });
  const L = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const list = cb.Shops.list.filter(s => s.name === 'LOUNGE' && (s.ru1 - s.ru0) >= 4.6 && s.D >= 6);
    list.sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z));
    const s = list[0];
    return s ? { n: list.length, id: s.id, inn: s.inn, face: s.face } : { n: 0 };
  });
  ok('the city has lounges with room for a stage', L.n > 0, L);
  if (!L.n) { console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length); return; }
  await tp(L.inn.x, L.inn.z, L.face);
  await step(3);
  const r0 = await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); return { inside: !!cb.Interiors.inside, kara: !!(rec && rec.fit.kara), screen: !!(cb.Karaoke.screen && cb.Karaoke.screen.m.parent) }; }, L.id);
  ok('inside a lounge after 8: the stage, the screen over it', r0.inside && r0.kara && r0.screen, r0);
  await step(14);
  const r1 = await ev(() => { const K = window.__cb.Karaoke, C = K.cur; return { singing: !!C, you: C && C.you, singer: !!(C && C.singer && !C.singer.removed), sung: C ? C.words.filter(w => w.state).length : 0 }; });
  ok('someone from the room gets up and sings, the words going by', r1.singing && !r1.you && r1.singer && r1.sung > 2, r1);
  // look at the stage
  await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id), K = rec.fit.kara, [x, z] = rec.toW(K.mic.x, K.mic.z + 3.2); cb.Player.place(x, z, rec.th + Math.PI); cb.CameraRig.yaw = rec.th; cb.CameraRig.pitch = 0.05; }, L.id);
  await step(1);
  await shot('karaoke-npc');
  // pick a song
  const sp = await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id), s = rec.spots.find(s => typeof s.text === 'function'); cb.Player.place(s.x, s.z, rec.th + Math.PI); return { text: s.text() }; }, L.id);
  await step(0.4);
  const p0 = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => { window.__cb.Interiors.interact(); });
  await step(0.3);
  const shop = await ev(() => ({ open: window.__cb.HUD.shopOpen, rows: document.querySelectorAll('#shopRows .row').length }));
  await ev(() => { const H = window.__cb.HUD; H.buy(H.shopItems[0]); });
  await step(0.3);
  const q = await ev(() => ({ queued: window.__cb.Karaoke.queued && window.__cb.Karaoke.queued.title, cash: window.__cb.Save.d.cash }));
  ok('by the stage: "Sing a song", pick one ($5), you\'re up next', /Sing a song/.test(p0) && shop.open && shop.rows === 4 && q.queued === 'Neon Avenue' && q.cash === 4995, [p0, shop, q]);
  await step(3);
  const y0 = await ev(() => { const cb = window.__cb, K = cb.Karaoke, C = K.cur; return { you: C && C.you, act: cb.Acts.cur && cb.Acts.cur.def.name, ui: !!document.getElementById('kara') && !document.getElementById('kara').hidden }; });
  ok('your turn: up on the stage, the lyrics on your screen', y0.you && y0.act === 'Karaoke' && y0.ui, y0);
  // sing it: Space on each word as it comes (put right on time, as a good singer would)
  const res = await ev(async () => {
    const cb = window.__cb, K = cb.Karaoke, C = K.cur;
    let shot = false;
    for (let f = 0; f < 30 * 70 && K.cur === C; f++) {
      const t = K.clk - C.t0, w = C.words.find(w => !w.state && Math.abs(w.t - t) < 0.03);
      cb.Input.state.jumpPressed = !!w;
      if (w) { cb.Input.pressed.add('Space'); }
      cb.Game.frame(1 / 30);
      cb.Input.pressed.delete('Space');
      if (!shot && C.line === 2) { shot = true; window.__karaShot = true; break; }
    }
    return { line: C.line, hits: C.hits };
  });
  await shot('karaoke-you');
  const res2 = await ev(async () => {
    const cb = window.__cb, K = cb.Karaoke, C = K.cur;
    for (let f = 0; f < 30 * 70 && K.cur === C; f++) {
      const t = K.clk - C.t0, w = C.words.find(w => !w.state && Math.abs(w.t - t) < 0.03);
      if (w) cb.Input.pressed.add('Space');
      cb.Game.frame(1 / 30);
      cb.Input.pressed.delete('Space');
    }
    return { over: !K.cur, best: cb.Save.d.kara && cb.Save.d.kara.best, songs: cb.Save.d.kara && cb.Save.d.kara.songs, act: !!cb.Acts.cur, big: (document.getElementById('bigTitle') || {}).textContent };
  });
  ok('singing it on time: the words go green, the song ends, a good score, the room cheers', res.hits > 5 && res2.over && res2.best >= 70 && res2.songs === 1 && !res2.act, [res, res2]);
  // the afternoon
  await ev(() => { window.__cb.Time.hour = 15; });
  await step(1);
  const a0 = await ev(() => ({ cur: !!window.__cb.Karaoke.cur, text: window.__cb.Karaoke.spotText() }));
  ok('in the afternoon: no karaoke till 8', !a0.cur && /from 8/.test(a0.text), a0);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
