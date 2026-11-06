// ---------- V48: the barber's (new cuts, fades and beards on people; the barbershop; a cut in the chair) ----------
const LOOKS_ALL = [
  { skin: '#8a5a3b', hairStyle: 'short', fade: 3, fadeSkin: true, lineup: 1, beard: true, beardStyle: 'full', beardAmt: 1 },
  { skin: '#c68c62', hairStyle: 'crop', fade: 2, lineup: 0.8, beardStyle: 'short', beardAmt: 0.9 },
  { skin: '#f1c9a5', hairStyle: 'quiff', fade: 4, fadeSkin: true, beardStyle: 'clean', beardAmt: 0.04, hair: '#6b4a2c' },
  { skin: '#5f3f2c', hairStyle: 'waves', fade: 1, lineup: 1, beardStyle: 'goatee', beardAmt: 0.9 },
  { skin: '#4a3020', hairStyle: 'locs', beardStyle: 'moustache', beardAmt: 0.9 },
  { skin: '#e0ac83', hairStyle: 'slick', fade: 0, beardStyle: 'stubble', beardAmt: 0.3, hair: '#2a1e16' },
  { skin: '#a8714a', hairStyle: 'sidepart', fade: 3, hairDesign: 1, beardStyle: 'chinstrap', beardAmt: 0.85 },
  { skin: '#5f3f2c', hairStyle: 'cornrows', beardStyle: 'short', beardAmt: 0.85 },
  { skin: '#d8a882', hairStyle: 'manbun', fade: 2, beardStyle: 'full', beardAmt: 1, hair: '#4a3322' },
  { skin: '#c68c62', hairStyle: 'long', beardStyle: 'stubble', beardAmt: 0.35, hair: '#3a2a1e' },
  { fem: true, skin: '#5f3f2c', hairStyle: 'braids' },
  { fem: true, skin: '#f1c9a5', hairStyle: 'lob', hair: '#a8844a' },
  { fem: true, skin: '#e0ac83', hairStyle: 'bangs', hair: '#2a1e16' },
  { fem: true, skin: '#8a5a3b', hairStyle: 'puff' },
  { fem: true, skin: '#c68c62', hairStyle: 'buzz', hair: '#e6dcc4' },
  { fem: true, skin: '#4a3020', hairStyle: 'locs', hairTip: '#c9a35a', hairTipAmt: 0.9 },
  { fem: true, skin: '#6a4430', hairStyle: 'cornrows' },
  { fem: true, skin: '#f1c9a5', hairStyle: 'long', hair: '#3a2a1e', hairTip: '#e6dcc4', hairTipAmt: 0.85 },
];
export async function hairlook({ ev, shot, step, tp }) {
  await tp(4 * 80 + 40, 6 * 80 + 9.2, Math.PI / 2);
  await ev(() => { const cb = window.__cb; cb.Peds.clear(); cb.Time.hour = 13; cb.Time.speed = 0; document.getElementById('hud').hidden = true; for (const v of [...cb.Vehicles.list]) v.remove(); cb.Traffic.target = () => 0; });
  // (LOOKJSON: looks of your own to try instead of the list above)
  const LOOKS = process.env.LOOKJSON ? JSON.parse(process.env.LOOKJSON) : LOOKS_ALL;
  const sel = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : LOOKS.map((_, i) => i);
  await ev(([looks]) => {
    const cb = window.__cb, P = cb.Player;
    window.__gp = looks.map((L, i) => {
      const look = cb.fillLook(Object.assign({ fem: false, jacket: false, hat: false, glasses: false, phone: false, carry: null, backpack: false, hoodie: false, age: 0.1, shirt: '#e8e4dc', long: false }, L));
      const x = P.x + 6, z = P.z - 8 + i * 1.0;
      const p = cb.Peds.spawnAt(x, z, { look, state: 'idle', h: -Math.PI / 2, noMind: true });
      p.timer = 1e9; p.speed = 0; p.anim.stance = null;
      return p;
    });
    P.x -= 30;
  }, [sel.map(i => LOOKS[i])]);
  // (everyone in their detailed meshes, however far the game's own camera is)
  await ev(() => { const H = window.__cb.Humans; H.nearIn = 1e4; H.nearOut = 1e4; });
  if (process.env.LOOKDUMP) console.log('LOOKS ' + JSON.stringify(await ev(() => window.__gp.map(p => p.look))));
  await step(0.6);
  const n = sel.length;
  const cam = (i, ang, dist, hgt, look) => ev(([i, ang, dist, hgt, look]) => {
    const cb = window.__cb, p = window.__gp[i], c = cb.camera;
    const a = p.h + ang; c.position.set(p.x + Math.sin(a) * dist, p.y + hgt, p.z + Math.cos(a) * dist); c.fov = 36; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + look, p.z);
  }, [i, ang, dist, hgt, look]);
  const fa = process.env.CAMA !== undefined ? +process.env.CAMA : 0.55;
  for (let i = 0; i < n; i++) {
    const tag = sel[i] + '-' + (LOOKS[sel[i]].hairStyle);
    await cam(i, fa, 0.95, 1.74, 1.64); await shot('face-' + tag);
    // (SERIES=n: n more shots a moment apart, the idle moving the head; with the expression and the gaze)
    for (let k = 0; k < +(process.env.SERIES || 0); k++) {
      await step(0.35); await cam(i, fa, 0.95, 1.74, 1.64);
      console.log('series', k, JSON.stringify(await ev((i) => { const p = window.__gp[i], r = p.rig; return { expr: r.expr, gaze: r.gaze, h: +p.h.toFixed(3) }; }, i)));
      await shot('face-' + tag + '-s' + k);
    }
    if (!process.env.FRONT) { await cam(i, 2.5, 0.95, 1.76, 1.62); await shot('back-' + tag); }
  }
}

// the barbershop: the room, the chairs and stations, the barbers at work on their customers, the waiting chairs, the
// till and the style board, the basin, the pole outside
export async function barberlook({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  const B = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const list = cb.Shops.list.filter(s => s.name === 'BARBER');
    list.sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z));
    const s = list[+(window.__barbPick || 0)];
    return { n: list.length, id: s.id, W: +(s.ru1 - s.ru0).toFixed(2), D: +s.D.toFixed(2), inn: s.inn, out: s.out, face: s.face, wealth: s.wealth };
  });
  console.log('barbershops', JSON.stringify(B));
  await tp(B.inn.x, B.inn.z, B.face);
  await step(2.5);
  const R = await ev((id) => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id);
    if (!rec) return { built: false };
    if (!rec.populated) { rec.populated = true; cb.Interiors.populate(rec); }
    return { built: true, chairs: rec.fit.barber.chairs.length, peds: rec.peds.length, staff: rec.peds.filter(p => p.staff === 'barber').length };
  }, B.id);
  console.log('room', JSON.stringify(R));
  await step(4);
  const st = await ev((id) => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id), bs = rec.bs;
    return bs ? bs.chairs.map(c => ({ barber: !!c.barber, cust: !!c.cust, step: c.job ? c.job.steps[c.job.i] : null, ph: c.barber && c.barber.job ? c.barber.job.ph : null })) : null;
  }, B.id);
  console.log('chairs', JSON.stringify(st));
  const camL = async (name, c, l) => {
    await ev(([id, c, l]) => {
      const cb = window.__cb, rec = cb.Interiors.built.get(id), s = rec.shop, T = s.W, O = rec.toW(0, 0);
      const W = (x, z) => [O[0] + T.tx * x + T.nx * z, O[1] + T.tz * x + T.nz * z];
      const [cx, cz] = W(c[0], c[2]), [lx, lz] = W(l[0], l[2]);
      cb.camera.position.set(cx, c[1], cz); cb.camera.fov = 55; cb.camera.updateProjectionMatrix(); cb.camera.lookAt(lx, l[1], lz); cb.camera.updateMatrixWorld();
    }, [B.id, c, l]);
    await shot(name);
  };
  const W = B.W, D = B.D;
  await camL('from-door', [W - 0.6, 1.75, -0.4], [W * 0.35, 1.0, -D * 0.7]);
  await camL('chairs-row', [W - 0.4, 1.6, -D + 0.6], [0.6, 1.0, -1.5]);
  await camL('stations', [2.6, 1.5, -1.6], [0.2, 1.3, -D * 0.6]);
  // the first chair from close: the barber at work
  const c0 = await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); const c = rec.fit.barber.chairs[0]; return [c.x, c.z]; }, B.id);
  await camL('chair-close', [c0[0] + 1.4, 1.55, c0[1] + 0.9], [c0[0], 1.2, c0[1]]);
  await camL('chair-mirror', [0.25, 1.45, c0[1] + 0.1], [c0[0], 1.25, c0[1]]);
  await step(3);
  await camL('chair-close2', [c0[0] + 1.2, 1.4, c0[1] - 1.0], [c0[0], 1.25, c0[1]]);
  await camL('waiting', [W * 0.5, 1.6, -2.6], [W * 0.4, 0.7, -0.6]);
  await camL('till', [1.6, 1.6, -1.8], [W, 1.4, -2.6]);
  await camL('back', [1.8, 1.7, -2.2], [W - 0.8, 1.0, -D]);
  // the pole and the front from the street
  await ev(([out, face]) => { const cb = window.__cb; const c = cb.camera; c.position.set(out.x + Math.sin(face + Math.PI) * 4 + Math.cos(face) * 2.5, 1.7, out.z + Math.cos(face + Math.PI) * 4 - Math.sin(face) * 2.5); c.lookAt(out.x, 1.9, out.z); c.updateMatrixWorld(); }, [B.out, B.face]);
  await shot('front');
}

// a cut in the chair: the till, the chair and the cape, the menu tried on in the mirror, the cut step by step (the
// fade climbing, the old hair going, the beard), the hand mirror, paying and the tip; waiting your turn; a colour
// rinsed at the basin; the cut kept in the save
export async function barber({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.cash = 0; cb.Save.d.bank = 5000; });
  // ----- the shops -----
  const B = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const list = cb.Shops.list.filter(s => s.name === 'BARBER');
    list.sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z));
    const s = list[0];
    return { n: list.length, id: s.id, inn: s.inn, out: s.out, face: s.face, open13: cb.Shops.open(s, 13), open22: cb.Shops.open(s, 22) };
  });
  ok('barbershops round town (the BARBER signs), open nine till eight', B.n > 10 && B.open13 && !B.open22, { n: B.n, open13: B.open13, open22: B.open22 });
  await ev(([x, z, h]) => { const cb = window.__cb; cb.Player.place(x, z, h); }, [B.inn.x, B.inn.z, B.face]);
  await step(2.5);
  const R0 = await ev((id) => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id);
    if (!rec) return null;
    if (!rec.populated) { rec.populated = true; cb.Interiors.populate(rec); }
    const f = rec.fit, L = f.barber;
    return { chairs: L.chairs.length, waits: L.waits.length, wash: !!L.wash, name: L.name, staff: rec.peds.filter(p => p.staff === 'barber').length, clips: (f.clips || []).length, pole: !!f.poleMesh, spots: rec.spots.map(s => typeof s.text === 'function' ? s.text() : s.text) };
  }, B.id);
  ok('the room: chairs with their stations, a barber to each, waiting chairs, a basin, the pole, "Get a haircut" at the till', R0 && R0.chairs >= 1 && R0.staff === R0.chairs && R0.waits >= 2 && R0.pole && R0.spots.includes('Get a haircut'), R0);
  await step(5);
  const W1 = await ev((id) => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id), bs = rec.bs;
    return bs.chairs.map(c => ({ barber: !!c.barber, ph: c.barber && c.barber.job ? c.barber.job.ph : null, cust: !!c.cust, cape: !!(c.cust && c.cust.cape), tools: c.barber && c.barber.toolList ? c.barber.toolList.length : 0, ik: !!(c.barber && c.barber.ikHook) }));
  }, B.id);
  ok('the barbers at work: at their chairs, a customer under a cape, clippers or scissors in hand', W1.every(c => c.barber) && W1.some(c => c.cust && c.cape), W1);
  // ----- your turn: a free chair -----
  await ev((id) => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id), bs = rec.bs;
    for (const c of bs.chairs) if (c.cust) cb.Barber.npcDone(c);
    const sp = rec.spots[0]; cb.Player.place(sp.x, sp.z, cb.Player.h);
  }, B.id);
  await step(1.5);
  const pr = await ev(() => document.getElementById('prompt') ? document.getElementById('prompt').textContent : '');
  ok('"Get a haircut" at the till', /Get a haircut/.test(pr), pr);
  const look0 = await ev(() => { const L = window.__cb.Player.look; return { hs: window.__cb.hairStyleOf(L), fade: L.fade || 0, beard: L.beardStyle, amt: L.beardAmt, hair: L.hair }; });
  await press('KeyE');
  await step(4.2);
  const M1 = await ev(() => {
    const cb = window.__cb, S = cb.Barber.session;
    return S ? { phase: S.phase, menu: !!S.menu, seated: cb.Player.state === 'act', cape: !!cb.Player.cape, act: cb.Acts.cur && cb.Acts.cur.def.name, panel: !document.getElementById('clothShop').hidden, rows: cb.Barber.rows().map(r => r.name) } : null;
  });
  ok('E: shown to a chair, sat down, the cape on, the menu open beside the mirror', M1 && M1.menu && M1.seated && M1.cape && M1.panel && M1.rows.includes('The cut'), M1);
  await shot('menu');
  // try on: the cut, the sides, the beard
  await ev(() => window.__cb.Barber.go('cut'));
  await step(0.2);
  const tries = await ev(() => { const cb = window.__cb, rows = cb.Barber.rows(); return rows.map(r => r.name); });
  // (move down to the textured crop: it goes on to look at)
  const ci = tries.indexOf('Textured crop');
  await ev((i) => window.__cb.Barber.hover(i), ci);
  await step(0.5);
  const tried = await ev(() => window.__cb.hairStyleOf(window.__cb.Player.look));
  ok('a cut moved to goes on, to see it in the mirror', tried === 'crop', { tried, rows: tries.length });
  await shot('try-crop');
  await press('Enter');
  await step(0.2);
  await ev(() => window.__cb.Barber.go('fade'));
  await ev(() => { const cb = window.__cb, rows = cb.Barber.rows(); cb.Barber.hover(rows.findIndex(r => r.name === 'Mid fade')); });
  await step(0.5);
  await shot('try-midfade');
  await press('Enter');
  await ev(() => { const cb = window.__cb; cb.Barber.go('fade'); const rows = cb.Barber.rows(); rows.find(r => /skin/i.test(r.name)).act(); cb.Barber.back(); });
  await ev(() => { const cb = window.__cb; cb.Barber.go('beard'); const rows = cb.Barber.rows(); cb.Barber.hover(rows.findIndex(r => r.name === 'Short and boxed')); });
  await step(0.4);
  await press('Enter');
  await ev(() => { const cb = window.__cb; cb.Barber.go('extras'); const rows = cb.Barber.rows(); const r = rows.find(r => /Line-up/.test(r.name)); if (!/yes/.test(r.name)) r.act(); cb.Barber.back(); });
  await step(0.3);
  const Q = await ev(() => { const cb = window.__cb, S = cb.Barber.session; return { plan: S.plan, q: cb.Barber.quote(S), rows: cb.Barber.rows().map(r => r.name + ' ' + (r.right || '')) }; });
  ok('the plan and its price: the crop, a mid skin fade, the beard short and boxed, a line-up', Q.plan.hairStyle === 'crop' && Q.plan.fade === 3 && Q.plan.fadeSkin && Q.plan.beardStyle === 'short' && Q.q.$ >= 50, Q);
  await shot('plan');
  const money0 = await ev(() => window.__cb.Money.total());
  // go ahead
  await ev(() => { const cb = window.__cb, rows = cb.Barber.rows(); rows.find(r => r.go).act(); });
  await step(0.3);
  const C1 = await ev(() => { const cb = window.__cb, S = cb.Barber.session; return S ? { phase: S.phase, steps: S.steps, panel: !document.getElementById('clothShop').hidden, prev: cb.Player.look.hairPrev, cutK: cb.Player.look.cutK } : null; });
  ok('the cut starts: the panel away, the steps laid out (clippers up the sides and back, scissors on top, the line-up, the beard)', C1 && C1.phase === 'cut' && !C1.panel && C1.steps.includes('clipL') && C1.steps.includes('top') && C1.steps.includes('beard') && C1.prev === look0.hs, C1);
  // follow it: shots at the clippers, the back, the top, the beard
  const seen = {};
  for (let k = 0; k < 220; k++) {
    await step(0.5);
    const s = await ev(() => { const cb = window.__cb, S = cb.Barber.session; if (!S) return null; const A = cb.Acts.cur; const L = cb.Player.look; return { name: S.stepName, work: S.work, fade: +(L.fade || 0).toFixed(2), cutK: +(L.cutK === undefined ? 1 : L.cutK).toFixed(2), beardK: +(L.beardK === undefined ? 1 : L.beardK).toFixed(2), foam: +(L.foam || 0).toFixed(2), clip: +(S.ch.clip).toFixed(2), tools: S.ch.barber && S.ch.barber.toolList ? S.ch.barber.toolList.map(t => t[1].geometry === cb.BarberArt.tools().clippers ? 'clippers' : t[0]) : [], stepT: +S.stepT.toFixed(1), label: A && A.st && A.st.label }; });
    if (!s) break;
    if (!seen[s.name]) { seen[s.name] = s; console.log('  step', JSON.stringify(s)); }
    if (s.name === 'clipL' && s.stepT > 3 && !seen.shotL) { seen.shotL = s; await shot('clippers-left'); }
    if (s.name === 'clipB' && s.stepT > 3 && !seen.shotB) { seen.shotB = s; await shot('clippers-back'); }
    if (s.name === 'clipR' && s.stepT > 3 && !seen.shotR) { seen.shotR = s; seen.fadeMid = s.fade; await shot('clippers-right'); }
    if (s.name === 'top' && s.stepT > 4 && !seen.shotT) { seen.shotT = s; await shot('scissors-top'); }
    if (s.name === 'beard' && s.stepT > 3 && !seen.shotBd) { seen.shotBd = s; await shot('beard'); }
    if (s.name === 'razor' && s.stepT > 2 && !seen.shotRz) { seen.shotRz = s; await shot('razor'); }
    if (s.name === 'mirror' && s.stepT > 2 && !seen.shotM) { seen.shotM = s; await shot('hand-mirror'); }
  }
  ok('the fade climbs while the clippers go round (between none and mid on the right side)', seen.fadeMid !== undefined && seen.fadeMid > 1.5 && seen.fadeMid <= 3, { fadeMid: seen.fadeMid });
  ok('the clippings pile up round the chair', (seen.top && seen.top.clip > 0.1) || (seen.lineup && seen.lineup.clip > 0.1), { top: seen.top && seen.top.clip });
  ok('lather on for the razor, wiped off by it', seen.razor && seen.razor.foam > 0.5, seen.razor);
  await step(1.2);
  const E1 = await ev(() => {
    const cb = window.__cb, L = cb.Player.look, st = cb.Save.d.home.style || {};
    return { state: cb.Player.state, hs: cb.hairStyleOf(L), fade: L.fade, skin: L.fadeSkin, beard: L.beardStyle, amt: L.beardAmt, prev: L.hairPrev, saved: { hs: st.hairStyle, fade: st.fade, beard: st.beardStyle }, cape: !!cb.Player.cape, money: cb.Money.total(), tip: cb.HUD.shopOpen ? cb.HUD.shopItems.map(i => i.name) : null, cuts: cb.Save.d.stats.haircuts };
  });
  ok('done: up out of the chair, the cape off, the new cut on you (the crop, a mid skin fade, the beard short) and in the save', E1.state === 'foot' && !E1.cape && E1.hs === 'crop' && E1.fade === 3 && E1.skin && E1.beard === 'short' && !E1.prev && E1.saved.hs === 'crop' && E1.saved.fade === 3 && E1.cuts >= 1, E1);
  ok('paid for it, and asked about a tip', money0 - E1.money >= 50 && E1.tip && E1.tip.length === 4, { paid: money0 - E1.money, tip: E1.tip });
  await ev(() => { const cb = window.__cb; const it = cb.HUD.shopOpen && cb.HUD.shopItems ? cb.HUD.shopItems.find(i => /20%/.test(i.name)) : null; if (it) cb.HUD.buy(it); });
  await step(0.5);
  await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + Math.sin(P.h + 0.6) * 0.9, P.y + 1.72, P.z + Math.cos(P.h + 0.6) * 0.9); c.lookAt(P.x, P.y + 1.62, P.z); });
  await shot('result');
  // ----- waiting your turn: every chair busy -----
  const Wt = await ev((id) => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id), bs = rec.bs;
    for (const ch of bs.chairs) if (!ch.cust) { const L = cb.fillLook({ wealth: 1, fem: false, phone: false }); const p = cb.Peds.spawnAt(ch.x, ch.z, { look: L, state: 'sit', tag: 'shop' }); rec.peds.push(p); cb.Barber.seat(p, ch); ch.cust = p; p.barbCust = { ch, ph: 'chair' }; cb.Barber.capeOn(p); ch.job = cb.Barber.npcJob(ch, 0.3); }
    const sp = rec.spots[0]; cb.Player.place(sp.x, sp.z, cb.Player.h);
    return bs.chairs.map(c => !!c.cust);
  }, B.id);
  await step(0.5);
  await press('KeyE');
  await step(1.5);
  const W2 = await ev(() => { const cb = window.__cb, S = cb.Barber.session; return S ? { waiting: S.waiting, act: cb.Acts.cur && cb.Acts.cur.def.name, prompt: document.getElementById('prompt').textContent } : null; });
  ok('every chair busy: you wait your turn by the window (E skips the wait)', W2 && W2.waiting && /Waiting/.test(W2.act || '') && /Skip the wait/.test(W2.prompt), { W2, Wt });
  await shot('waiting');
  const h0 = await ev(() => window.__cb.Time.hour);
  await press('KeyE');
  await step(5.5);
  const W3 = await ev(() => { const cb = window.__cb, S = cb.Barber.session; return S ? { waiting: S.waiting, menu: !!S.menu, phase: S.phase, hour: cb.Time.hour } : null; });
  ok('the wait skipped: time goes by, the chair in front of you frees up and you\'re in it', W3 && W3.menu && W3.hour > h0, { W3, h0 });
  // ----- a colour, rinsed at the basin -----
  await ev(() => { const cb = window.__cb; cb.Barber.go('colour'); const rows = cb.Barber.rows(); rows.find(r => r.name === 'Platinum').act(); });
  await step(0.3);
  await ev(() => { const cb = window.__cb, rows = cb.Barber.rows(); rows.find(r => r.go).act(); });
  const seen2 = {};
  for (let k = 0; k < 160; k++) {
    await step(0.5);
    const s = await ev(() => { const cb = window.__cb, S = cb.Barber.session; if (!S) return null; return { name: S.stepName, atWash: !!S.atWash, hair: cb.Player.look.hair, x: +cb.Player.x.toFixed(2), z: +cb.Player.z.toFixed(2) }; });
    if (!s) break;
    if (!seen2[s.name]) { seen2[s.name] = s; console.log('  step', JSON.stringify(s)); }
    if (s.name === 'rinse' && !seen2.shot) { seen2.shot = true; await step(2); await shot('rinse'); }
  }
  const E2 = await ev(() => { const cb = window.__cb; return { hair: cb.Player.look.hair, saved: (cb.Save.d.home.style || {}).hair, natural: cb.Save.d.home.naturalHair, state: cb.Player.state }; });
  ok('a colour: on with a brush, left to take, rinsed at the basin, and yours', seen2.colour && seen2.rinse && seen2.rinse.atWash && E2.hair === '#e6dcc4' && E2.saved === '#e6dcc4' && !!E2.natural, { E2, steps: Object.keys(seen2) });
  await ev(() => { const cb = window.__cb; if (cb.HUD.shopOpen) cb.HUD.closeShop(); const P = cb.Player, c = cb.camera; c.position.set(P.x + Math.sin(P.h + 0.6) * 0.9, P.y + 1.72, P.z + Math.cos(P.h + 0.6) * 0.9); c.lookAt(P.x, P.y + 1.62, P.z); });
  await shot('result-colour');
  // ----- people about town: the new cuts, fades and beard styles -----
  const pop = await ev(() => {
    const cb = window.__cb; let men = 0, fades = 0, beards = {}, cuts = {}, women = 0, braids = 0;
    for (let i = 0; i < 3000; i++) {
      const L = cb.fillLook(null), hs = cb.hairStyleOf(L);
      cuts[hs] = (cuts[hs] || 0) + 1;
      if (L.fem) { women++; if (hs === 'braids' || hs === 'locs') braids++; continue; }
      men++; if (L.fade) fades++; beards[L.beardStyle] = (beards[L.beardStyle] || 0) + 1;
    }
    return { fades: +(fades / men).toFixed(2), beards, cuts, braids: +(braids / women).toFixed(3) };
  });
  ok('about town: fades on a good share of men, the new cuts and every beard style about', pop.fades > 0.2 && pop.fades < 0.55 && pop.cuts.crop > 0 && pop.cuts.waves > 0 && pop.cuts.locs > 0 && pop.cuts.braids > 0 && Object.keys(pop.beards).length >= 6, pop);
  const n = checks.filter(c => c[1]).length;
  console.log(`BARBER CHECKS ${n}/${checks.length}`);
}

// (debugging the chair: positions and wide shots at a few steps)
export async function barbdbg({ ev, shot, step, press }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.bank = 5000; document.getElementById('hud').hidden = true; });
  const B = await ev(() => { const cb = window.__cb, P = cb.Player; const list = cb.Shops.list.filter(s => s.name === 'BARBER'); list.sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z)); const s = list[0]; return { id: s.id, inn: s.inn, face: s.face }; });
  await ev(([x, z, h]) => window.__cb.Player.place(x, z, h), [B.inn.x, B.inn.z, B.face]);
  await step(2.5);
  await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); if (!rec.populated) { rec.populated = true; cb.Interiors.populate(rec); } }, B.id);
  await step(2);
  await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id), bs = rec.bs; for (const c of bs.chairs) if (c.cust) cb.Barber.npcDone(c); const sp = rec.spots[0]; cb.Player.place(sp.x, sp.z, cb.Player.h); }, B.id);
  await step(1);
  await press('KeyE');
  await step(4.2);
  await ev(() => { const cb = window.__cb; cb.Barber.go('cut'); const rows = cb.Barber.rows(); rows.find(r => r.name === 'Textured crop').act(); cb.Barber.go('fade'); cb.Barber.rows().find(r => r.name === 'Mid fade').act(); cb.Barber.rows().find(r => r.go).act(); });
  const dump = (tag) => ev((tag) => {
    const cb = window.__cb, S = cb.Barber.session, P = cb.Player, ch = S.ch, b = ch.barber, V = new cb.THREE.Vector3();
    const r3 = v => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)];
    const out = { tag, step: S.stepName, ch: [+ch.x.toFixed(2), +ch.z.toFixed(2), +ch.h.toFixed(2)], P: [+P.x.toFixed(2), +P.y.toFixed(2), +P.z.toFixed(2), +P.h.toFixed(2)], head: r3(P.rig.jp(0, V)), cam: r3(cb.camera.position) };
    if (b) { out.b = [+b.x.toFixed(2), +b.z.toFixed(2), +b.h.toFixed(2)]; out.bSh = [r3(b.rig.jp(2, V)), r3(b.rig.jp(3, V))]; out.bEl = [r3(b.rig.jp(4, V)), r3(b.rig.jp(5, V))]; out.bWr = [r3(b.rig.jp(6, V)), r3(b.rig.jp(7, V))]; }
    return out;
  }, tag);
  const wide = async (name) => {
    await ev(() => { const cb = window.__cb, S = cb.Barber.session, ch = S.ch; const c = cb.camera; const lx = Math.cos(ch.h), lz = -Math.sin(ch.h), fx = Math.sin(ch.h), fz = Math.cos(ch.h); c.position.set(ch.x + lx * 1.9 - fx * 0.8, 1.75, ch.z + lz * 1.9 - fz * 0.8); c.lookAt(ch.x, 1.2, ch.z); c.updateMatrixWorld(); S.noCam = true; });
    await shot(name);
  };
  for (const want of ['clipL', 'top', 'mirror']) {
    for (let k = 0; k < 60; k++) { await step(0.5); const n = await ev(() => { const S = window.__cb.Barber.session; return S && S.stepName; }); if (n === want) break; if (!n) break; }
    await step(2.5);
    console.log(JSON.stringify(await dump(want)));
    await shot(want + '-game');
    await wide(want + '-wide');
  }
}

// (debugging the shirt after a colour: shots from behind through the colour, the basin and after, with the pose)
export async function barbflap({ ev, shot, step, press }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.bank = 5000; document.getElementById('hud').hidden = true; });
  const B = await ev(() => { const cb = window.__cb, P = cb.Player; const list = cb.Shops.list.filter(s => s.name === 'BARBER'); list.sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z)); const s = list[0]; return { id: s.id, inn: s.inn, face: s.face }; });
  await ev(([x, z, h]) => window.__cb.Player.place(x, z, h), [B.inn.x, B.inn.z, B.face]);
  await step(2.5);
  await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id); if (!rec.populated) { rec.populated = true; cb.Interiors.populate(rec); } }, B.id);
  await step(2);
  if (process.env.WAITFIRST) {
    await ev((id) => {
      const cb = window.__cb, rec = cb.Interiors.built.get(id), bs = rec.bs;
      for (const ch of bs.chairs) if (!ch.cust) { const L = cb.fillLook({ wealth: 1, fem: false, phone: false }); const p = cb.Peds.spawnAt(ch.x, ch.z, { look: L, state: 'sit', tag: 'shop' }); rec.peds.push(p); cb.Barber.seat(p, ch); ch.cust = p; p.barbCust = { ch, ph: 'chair' }; cb.Barber.capeOn(p); ch.job = cb.Barber.npcJob(ch, 0.3); }
      const sp = rec.spots[0]; cb.Player.place(sp.x, sp.z, cb.Player.h);
    }, B.id);
    await step(0.5); await press('KeyE'); await step(2.5);
    console.log(JSON.stringify(await ev(() => { const S = window.__cb.Barber.session; return { waiting: S && S.waiting }; })));
    await press('KeyE'); await step(5.5);
  } else {
    await ev((id) => { const cb = window.__cb, rec = cb.Interiors.built.get(id), bs = rec.bs; for (const c of bs.chairs) if (c.cust) cb.Barber.npcDone(c); const sp = rec.spots[0]; cb.Player.place(sp.x, sp.z, cb.Player.h); }, B.id);
    await step(1);
    await press('KeyE');
    await step(4.2);
  }
  await ev(() => { const cb = window.__cb; cb.Barber.go('colour'); cb.Barber.rows().find(r => r.name === 'Platinum').act(); });
  await step(0.3);
  await ev(() => { const cb = window.__cb; cb.Barber.rows().find(r => r.go).act(); });
  const dump = (tag) => ev((tag) => {
    const cb = window.__cb, P = cb.Player, a = P.anim, S = cb.Barber.session, V = new cb.THREE.Vector3();
    const r3 = v => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];
    const p = {}; for (const k in a.p) { const v = a.p[k]; if (typeof v === 'number' && Math.abs(v) > 0.02) p[k] = +v.toFixed(2); }
    return { tag, st: P.state, step: S && S.stepName, h: +P.h.toFixed(2), overW: a.overW, over: a.over ? Object.keys(cb.POSES || {}).find(k => cb.POSES[k] === a.over) || 'pose' : null, tilt: a.tilt, seat: a.seat, slump: a.slump, clip: !!a.clip, legYaw: a.legYaw, lookW: a.lookW, pushW: a.pushW, cape: !!P.cape, p, sh: [r3(P.rig.jp(2, V)), r3(P.rig.jp(3, V))], el: [r3(P.rig.jp(4, V)), r3(P.rig.jp(5, V))], wr: [r3(P.rig.jp(6, V)), r3(P.rig.jp(7, V))], neck: r3(P.rig.jp(1, V)), head: r3(P.rig.jp(0, V)), ik: !!P.ikHook, reach: a.reach, benchW: a.benchW, gest: a.gest, phone: a.phone, hands: a.hands, stance: a.stance, stanceW: a.stanceW, dressed: cb.Humans.people[P.slot] ? cb.Humans.dress(P.look) : null };
  }, tag);
  const back = async (name) => {
    await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera, S = cb.Barber.session; if (S) S.noCam = true; const h = P.h; c.position.set(P.x - Math.sin(h) * 1.5 + Math.cos(h) * 0.6, P.y + 1.55, P.z - Math.cos(h) * 1.5 - Math.sin(h) * 0.6); c.lookAt(P.x, P.y + 1.25, P.z); c.updateMatrixWorld(); });
    await shot(name);
  };
  const endCam = () => ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; if (cb.HUD.shopOpen) cb.HUD.closeShop(); c.position.set(P.x + Math.sin(P.h + 0.6) * 0.9, P.y + 1.72, P.z + Math.cos(P.h + 0.6) * 0.9); c.lookAt(P.x, P.y + 1.62, P.z); c.updateMatrixWorld(); });
  let last = null;
  for (let k = 0; k < 400; k++) {
    await step(0.25);
    const n = await ev(() => { const S = window.__cb.Barber.session; return S ? S.stepName || S.phase : null; });
    if (n !== last) { last = n; console.log(JSON.stringify(await dump('step ' + n))); if (n && !process.env.NOBACK) await back('b-' + n); }
    if (!n) {
      // (the moment you get up: the body easing from the chair to standing)
      for (const t of [0, 0.1, 0.2, 0.3]) { if (t) await step(0.1); await endCam(); console.log(JSON.stringify(await dump('end+' + t))); await shot('end-' + t); }
      break;
    }
  }
  await step(0.5);
  await ev(() => { const cb = window.__cb; if (cb.HUD.shopOpen) cb.HUD.closeShop(); const el = document.getElementById('shop'); if (el) el.hidden = true; for (const p of cb.Peds.list) if (p !== cb.Player && Math.hypot(p.x - cb.Player.x, p.z - cb.Player.z) < 3) { p.x += 40; p.z += 40; if (p.mesh) p.mesh.visible = false; } });
  const front = async (name) => {
    await ev(() => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + Math.sin(P.h + 0.6) * 0.9, P.y + 1.72, P.z + Math.cos(P.h + 0.6) * 0.9); c.lookAt(P.x, P.y + 1.62, P.z); c.updateMatrixWorld(); });
    await shot(name);
  };
  const side = async (name, a) => {
    await ev((a) => { const cb = window.__cb, P = cb.Player, c = cb.camera; c.position.set(P.x + Math.sin(P.h + a) * 1.6, P.y + 1.5, P.z + Math.cos(P.h + a) * 1.6); c.lookAt(P.x, P.y + 1.3, P.z); c.updateMatrixWorld(); }, a);
    await shot(name);
  };
  for (const t of [0.5, 2, 4]) { await step(t); console.log(JSON.stringify(await dump('after+' + t))); await front('after-front-' + t); await side('after-back-' + t, Math.PI); await side('after-left-' + t, Math.PI / 2); await side('after-right-' + t, -Math.PI / 2); }
}
