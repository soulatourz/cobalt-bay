// ---------- V57: the party life ----------
// A party at your place (most of the guests women dressed for a night out, swimwear by the pool), talking to one
// of them (what she's into, money, a drink, her number, upstairs: the night, the morning, the party long over);
// money talk on the street; answering your date as you drive; the sunset cruise as a party you can mingle on, and
// one of the guests coming back to your place after.
export async function party({ page, ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  const until = async (fn, max = 20, dt = 0.25) => { for (let t = 0; t < max; t += dt) { const r = await ev(fn); if (r) return r; await step(dt); } return await ev(fn); };
  const hud = (on) => ev(on => { document.getElementById('hud').hidden = !on; }, on);
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 21.5; cb.Time.speed = 0;
    cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    window.__rnd = Math.random;
  });
  // ----- the party -----
  const E = await ev(() => { const E = window.__cb.EST; return { x: (E.dance.x0 + E.dance.x1) / 2, z: (E.dance.z0 + E.dance.z1) / 2 }; });
  await tp(E.x, E.z + 5, Math.PI);
  await step(1.5);
  await ev(() => window.__cb.Homes.startParty());
  await step(1.5);
  const G = await ev(() => {
    const cb = window.__cb, L = cb.Homes.party.guests;
    const f = L.filter(g => g.look.fem);
    return { n: L.length, fem: f.length, curvy: +Math.min(...f.map(g => g.look.curvy || 0)).toFixed(2), minAge: +Math.min(...L.map(g => g.look.age || 0)).toFixed(2), maxAge: +Math.max(...L.map(g => g.look.age || 0)).toFixed(2), swim: f.filter(g => g.look.shoe === 'none').length, mingle: L.every(g => g.mingle === 'party') };
  });
  ok('throw a party: two dozen guests, most of them women dressed for a night out (swimwear by the pool), all grown-ups', G.n === 24 && G.fem >= 14 && G.curvy >= 0.5 && G.minAge >= 0.05 && G.maxAge <= 0.42 && G.mingle, G);
  await hud(false); await shot('party'); await hud(true);
  // walk up to one of the women on the dance floor
  const gid = await ev(() => {
    const cb = window.__cb, P = cb.Player, L = cb.Homes.party.guests.filter(g => g.look.fem && g.dancer && !g.removed);
    const g = L[0];
    const h = Math.atan2(g.x - P.x, g.z - P.z);
    cb.Player.place(g.x - Math.sin(g.partyH) * 1.4, g.z - Math.cos(g.partyH) * 1.4, g.partyH);
    cb.CameraRig.yaw = g.partyH + Math.PI;
    for (const q of cb.Homes.party.guests) if (q !== g && Math.hypot(q.x - g.x, q.z - g.z) < 2.2) { q.x += 3; }
    return g.id;
  });
  await step(0.5);
  const pr = await ev(() => { const cb = window.__cb, p = cb.Dating.near(); return { near: p && p.id, prompt: document.getElementById('prompt').textContent }; });
  ok('a guest at your party: Y to chat her up', pr.near === gid && /Chat her up/.test(pr.prompt), { pr, gid });
  await press('KeyY');
  await step(0.8);
  const T0 = await ev(() => { const T = window.__cb.Dating.talk; return T && { mode: T.mode, rap: Math.round(T.rap), opts: T.opts.map(o => o.text), line: T.line }; });
  ok('the talk at a party: more to talk about, money, a drink', T0 && T0.mode === 'party' && T0.opts.length === 9 && T0.opts.some(o => /rich/.test(o)) && T0.opts.some(o => /drink/.test(o)) && T0.opts.some(o => /yourself/.test(o)) && T0.opts.includes('Flirt'), T0);
  await shot('party-talk');
  const opt = (re) => ev(re => window.__cb.Dating.talk.opts.findIndex(o => new RegExp(re).test(o.text)) + 1, re);
  // what she's into: name, then work, then where she's from, then what she does for fun
  for (let k = 0; k < 4; k++) { await press('Digit3'); await step(1.4); }
  const T1 = await ev(() => { const T = window.__cb.Dating.talk; return { line: T.line, you: T.you, know: T.knowName, n: T.n }; });
  ok('getting to know her: four questions in, what she does for fun', T1.know && /fun|into/.test(T1.you) && T1.n === 4, T1);
  // she's at your house: money works
  const r0 = await ev(() => window.__cb.Dating.talk.rap);
  await press('Digit' + await opt('rich')); await step(1.4);
  const r1 = await ev(() => { const T = window.__cb.Dating.talk; return { rap: T.rap, line: T.line, you: T.you }; });
  ok('tell her you\'re rich (at your own party): she likes that', r1.rap >= r0 + 20, { r0, r1 });
  await press('Digit' + await opt('drink')); await step(1.4);
  const r2 = await ev(() => window.__cb.Dating.talk.rap);
  ok('get her a drink: she likes that too', r2 >= r1.rap + 8, { r1: r1.rap, r2 });
  await ev(() => { window.__cb.Dating.talk.rap = Math.max(window.__cb.Dating.talk.rap, 80); });
  await press('Digit' + await opt('number')); await step(1.4);
  const T2 = await ev(() => { const cb = window.__cb, T = cb.Dating.talk; return T && { talk: true, n: cb.Dating.people.length, opts: T.opts.map(o => o.text) }; });
  ok('her number, and the night\'s not over: the option to show her the house', T2 && T2.n === 1 && T2.opts.some(o => /rest of the house/.test(o)), T2);
  const day0 = await ev(() => window.__cb.Save.d.day || 0);
  await press('Digit' + await opt('rest of the house')); await step(1.4); await step(2.2); await step(1.6); await step(1.6);
  const M = await ev(() => { const cb = window.__cb, c = cb.Dating.people[0], P = cb.Player, E = cb.EST; return { party: !!cb.Homes.party, date: !!cb.Dating.date, nights: c.nights, stage: c.stage, day: cb.Save.d.day, hour: +cb.Time.hour.toFixed(1), bed: +Math.hypot(P.x - E.bed.x, P.z - E.bed.z).toFixed(1), y: +P.y.toFixed(2), big: document.getElementById('big').textContent }; });
  ok('"Want to see the rest of the house?": it fades to black, the next morning by your bed, the party long over', !M.party && !M.date && M.nights === 1 && M.day === day0 + 1 && M.bed < 2.5 && /next morning/i.test(M.big), M);
  await step(2);
  // ----- money talk on the street -----
  const spot = await ev(() => { const cb = window.__cb, H = cb.CityLife.houses[60], dx = H.front > 0 ? H.x0 + H.doorU : H.x1 - H.doorU, dz = H.front > 0 ? H.z1 : H.z0; return { x: dx + 6, z: dz + H.front * 3.2, h: Math.PI / 2 }; });
  const sid = await ev(([x, z, h]) => {
    const cb = window.__cb, P = cb.Player;
    cb.Time.hour = 14; P.place(x, z, h); cb.CameraRig.yaw = h + Math.PI;
    cb.Peds.trySpawn = () => {}; cb.Peds.spawnInView = () => null; cb.CityLife.update = () => {};
    for (const p of [...cb.Peds.list]) if (Math.hypot(p.x - x, p.z - z) < 60 && !p.removed) p.remove();
    const p = cb.Peds.spawnAt(x + Math.sin(h) * 1.7, z + Math.cos(h) * 1.7, { h: h + Math.PI, look: { fem: true, age: 0.15, wealth: 1, carry: null, phone: false } });
    p.state = 'idle'; p.timer = 999; if (p.mind) p.mind.role = 'worker';
    return p.id;
  }, [spot.x, spot.z, spot.h]);
  await step(0.5);
  await press('KeyY'); await step(0.8);
  // (V59: eight things to say, and More ▸)
  const s0 = await ev(() => { const T = window.__cb.Dating.talk; return T && { mode: T.mode, rap: T.rap, n: T.opts.length }; });
  await ev(() => { Math.random = () => 0.2; });
  await press('Digit' + await opt('rich')); await step(1.4);
  await ev(() => { Math.random = window.__rnd; });
  const s1 = await ev(() => { const T = window.__cb.Dating.talk; return T && { rap: T.rap, line: T.line }; });
  ok('on the street, with a million in the bank: tell her you\'re rich and she warms right up', s0 && s0.mode === 'street' && s0.n === 9 && s1 && s1.rap >= s0.rap + 15, { s0, s1 });
  await press('Escape'); await step(1);
  // ----- answering your date in the car -----
  await ev(() => {
    const cb = window.__cb, c = cb.Dating.people[0], P = cb.Player;
    c.lastDate = -99; cb.Time.hour = 19; cb.Dating.start(c, 'drive');
    const D = cb.Dating.date;
    const v = cb.Vehicles.spawn('sports', P.x + 3, P.z, 0); cb.Game.enterVehicle(v); v.health = 1000;
    v.setPassenger(JSON.parse(JSON.stringify(c.look))); D.car = v; D.her = 'car'; D.ph = 'with'; D.dest = 'drive'; D.carH = 1000; D.mood = 60;
    D.chatT = 0;
  });
  await step(0.4); await step(1.6);
  const rp = await ev(() => { const el = document.getElementById('reply'); return { open: !el.hidden, opts: [...el.querySelectorAll('.rpOpt')].map(b => b.textContent) }; });
  ok('she says something in the car: you can answer (something sweet, a joke, ask about her)', rp.open && rp.opts.length === 3, rp);
  await shot('reply');
  const m0 = await ev(() => window.__cb.Dating.date.mood);
  await ev(() => { Math.random = () => 0.05; });
  await press('Digit1'); await step(2.4);
  await ev(() => { Math.random = window.__rnd; });
  const m1 = await ev(() => ({ mood: window.__cb.Dating.date.mood, sub: document.getElementById('subtitle').textContent, open: !document.getElementById('reply').hidden }));
  ok('say something sweet: she likes it', m1.mood > m0 && !m1.open, { m0, m1 });
  await ev(() => { const cb = window.__cb; cb.Dating.endDate('cancel'); const v = cb.Player.vehicle; if (v) cb.Game.exitVehicle(true); });
  await step(1.5);
  // ----- the sunset cruise: a party on the water -----
  await ev(() => { const cb = window.__cb; cb.Peds.trySpawn = () => {}; });
  await tp(1033.4, 1036, Math.PI / 2); await step(2);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 17.6; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  await step(1);
  await press('KeyE'); await step(30);
  const C0 = await ev(() => { const cb = window.__cb, R = cb.Marina.ride; if (!R) return null; const L = R.pax.filter(q => !q.sp.captain).map(q => q.p); return { n: L.length, fem: L.filter(p => p.look.fem).length, mingle: L.every(p => p.mingle === 'cruise') }; });
  ok('the sunset cruise is a party now: ten guests on deck, most of them women', C0 && C0.n === 10 && C0.fem >= 5 && C0.mingle, C0);
  // look along the deck at one of the women
  const target = await ev(() => {
    const cb = window.__cb, R = cb.Marina.ride, cam = cb.camera, P = cb.Player;
    const q = R.pax.find(q => !q.sp.captain && q.p.look.fem && q.sp.pose === 'stand') || R.pax.find(q => !q.sp.captain);
    window.__cq = q.p.id;
    return q.p.id;
  });
  // (aim the view at her for a few frames)
  for (let k = 0; k < 6; k++) {
    await ev(() => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === window.__cq), c = cb.camera.position; cb.CameraRig.yaw = Math.atan2(-(p.x - c.x), -(p.z - c.z)); cb.CameraRig.pitch = 0.15; });
    await step(1 / 30);
  }
  const cp = await ev(() => { const cb = window.__cb, p = cb.Dating.near(); return { near: p && p.id, prompt: document.getElementById('prompt').textContent }; });
  ok('on deck: look at someone and Y to go over and talk to her', cp.near && /talk to/.test(cp.prompt), cp);
  await press('KeyY'); await step(1.2);
  const C1 = await ev(() => { const cb = window.__cb, T = cb.Dating.talk, R = cb.Marina.ride, P = cb.Player; return T && { mode: T.mode, moved: !!R.seat, d: +Math.hypot(T.p.x - P.x, T.p.z - P.z).toFixed(2), opts: T.opts.map(o => o.text) }; });
  ok('you go over to her on deck: the talk, with champagne', C1 && C1.mode === 'cruise' && C1.moved && C1.d < 1.6 && C1.opts.some(o => /champagne/.test(o)), C1);
  await shot('cruise-talk');
  await ev(() => { window.__cb.Dating.talk.rap = 85; });
  await press('Digit' + await opt('number')); await step(1.4);
  await press('Digit' + await opt('my place')); await step(1.4); await step(2.4);
  const C2 = await ev(() => { const cb = window.__cb; return { pend: !!cb.Dating.pendingCruise, talk: !!cb.Dating.talk, ride: !!cb.Marina.ride, n: cb.Dating.people.length }; });
  ok('"Come back to my place after?": she\'s coming home with you when the boat\'s in', C2.pend && !C2.talk && C2.ride && C2.n === 2, C2);
  // skip to the end of the cruise
  await press('KeyE'); await step(2.5);
  const C3 = await ev(() => { const cb = window.__cb, D = cb.Dating.date, P = cb.Player; return D && { ph: D.ph, dest: D.dest, her: !!D.p, d: D.p ? +Math.hypot(D.p.x - P.x, D.p.z - P.z).toFixed(1) : null, card: document.getElementById('dcObj').textContent, st: P.state }; });
  ok('off the boat together: she walks with you, and it\'s back to your place', C3 && C3.ph === 'with' && C3.dest === 'mine' && C3.her && C3.d < 4 && /your place/.test(C3.card) && C3.st === 'foot', C3);
  await shot('off-the-boat');
  done();
}
