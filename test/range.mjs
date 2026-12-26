// ---------- V76: the zip line and the driving range ----------
// node test/play.mjs range
export async function range({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 12; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false; cb.Save.d.cash = 5000; cb.Save.d.golf = null;
    const P = cb.Player; if (P.vehicle) cb.Game.exitVehicle(true);
    const A = cb.Zipline.askAt; P.place(A.x, A.z, 0); cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.1;
  });
  await step(1);
  const z0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, cash: window.__cb.Save.d.cash }));
  await ev(() => window.__cb.Zipline.interact());
  await step(1.5);
  const z1 = await ev(() => { const cb = window.__cb; return { act: cb.Acts.cur && cb.Acts.cur.def.name, y: +(cb.Player.y - cb.Zipline.y0).toFixed(1), cash: cb.Save.d.cash }; });
  ok('the zip line ($35): up the tower and clipped on, 50 m up', /zip line/.test(z0.prompt) && z1.act === 'Zip line' && z1.y > 45 && z1.cash === z0.cash - 35, [z0.prompt, z1]);
  await ev(() => window.__cb.Acts.skip());
  await step(4);
  const z2 = await ev(() => { const Z = window.__cb.Zipline; return { u: +Z.r.u.toFixed(2), v: +Z.r.v.toFixed(1) }; });
  await shot('zipline');
  const z3 = await ev(async () => { const cb = window.__cb; for (let f = 0; f < 30 * 40 && cb.Acts.cur; f++) cb.Game.frame(1 / 30); const Z = cb.Zipline; return { act: !!cb.Acts.cur, max: +Z.r.max.toFixed(1), onDeck: cb.Player.state === 'foot' && Math.abs(cb.Player.x - (cb.ZIP.x1 + 9.2)) < 1.5, zips: cb.Save.d.sky && cb.Save.d.sky.zips }; });
  ok('E: down the cable, quicker and quicker, braked at the deck, unclipped and down the steps', z2.u > 0.1 && z2.v > 8 && !z3.act && z3.max > 15 && z3.max < 30 && z3.onDeck && z3.zips >= 1, [z2, z3]);
  // the range
  await ev(() => { const cb = window.__cb, A = cb.Golf.askAt; cb.Player.place(A.x, A.z, Math.PI); });
  await step(1);
  const g0 = await ev(() => ({ prompt: document.getElementById('prompt').textContent, staff: !!window.__cb.Golf.staff, cash: window.__cb.Save.d.cash }));
  await ev(() => window.__cb.Golf.interact());
  const g1 = await ev(() => ({ balls: window.__cb.Golf.balls, cash: window.__cb.Save.d.cash }));
  ok('the Seaside Range hut: a bucket of 20 balls ($15)', /bucket/.test(g0.prompt) && g0.staff && g1.balls === 20 && g1.cash === g0.cash - 15, [g0, g1]);
  // on a mat, aimed out to sea, a full swing
  await ev(() => { const cb = window.__cb, m = cb.Golf.mats[2]; cb.Player.place(m.x, m.z, 0); cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.15; });
  await step(0.5);
  const p0 = await ev(() => document.getElementById('prompt').textContent);
  await ev(() => { window.__cb.Golf.interact(); window.__cb.Input.keys.add('KeyE'); });
  await step(0.15);
  await shot('golf-address');
  await step(0.9);
  await shot('golf-backswing');
  // (from in front, face on: the same swing)
  await ev(() => { window.__cb.CameraRig.yaw = -Math.PI / 2; window.__cb.CameraRig.pitch = 0.05; });
  await step(0.02);
  await shot('golf-top-faceon');
  await ev(() => { window.__cb.Input.keys.delete('KeyE'); });
  await step(0.3);
  await shot('golf-through-faceon');
  await step(0.4);
  await shot('golf-finish-faceon');
  await ev(() => { window.__cb.CameraRig.yaw = Math.PI; window.__cb.CameraRig.pitch = 0.15; });
  await step(0.5);
  await shot('golf-flight');
  await step(6);
  const g2 = await ev(() => { const G = window.__cb.Golf; return { balls: G.balls, last: G.last && { done: G.last.done, carry: Math.round(Math.hypot(G.last.x - G.last.sx, G.last.z - G.last.sz)), z: Math.round(G.last.z - G.last.sz) }, best: window.__cb.Save.d.golf.best }; });
  ok('hold E and let go at the top: a full drive out over the sea, 150 m or more', /Hold/.test(p0) && g2.balls === 19 && g2.last && g2.last.done && g2.last.carry > 140 && g2.last.z > 120, [p0, g2]);
  // a soft one onto the 50 green
  const g3 = await ev(async () => {
    const cb = window.__cb, G = cb.Golf, m = G.mats[2], gr = G.greens[0];
    cb.CameraRig.yaw = Math.atan2(gr.x - m.x, gr.z - m.z) + Math.PI;
    let landed = null;
    for (let pw = 0.12; pw < 0.5 && !landed; pw += 0.02) {
      G.hit(m, pw); const b = G.last; b.vx = Math.sin(Math.atan2(gr.x - m.x, gr.z - m.z)) * Math.hypot(b.vx, b.vz); b.vz = Math.cos(Math.atan2(gr.x - m.x, gr.z - m.z)) * Math.hypot(b.vx, b.vz);
      for (let f = 0; f < 30 * 8 && !b.done; f++) cb.Game.frame(1 / 30);
      if (Math.hypot(b.x - gr.x, b.z - gr.z) < gr.r && b.y > -0.6) landed = { pw: +pw.toFixed(2), carry: Math.round(Math.hypot(b.x - b.sx, b.z - b.sz)) };
    }
    return { landed, greens: cb.Save.d.golf.greens };
  });
  ok('a softer swing, and it can land on the 50 green', g3.landed && g3.greens >= 1, g3);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
