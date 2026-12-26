// ---------- V59: talking to anyone, and people who come up to you ----------
// Y on someone you can't date (small talk, asking about them, directions with the GPS, what's going on, money,
// swapping numbers as friends), the chat-up's More ▸, being rude (an insult, a shove, a threat, a robbery,
// squaring up), people coming up to you (directions, the time, change, a fan's selfie, a woman flirting, trouble,
// a tourist's photo), a bag snatched (catch him, give it back), a tip for a busker, and a night out with a friend.
export async function talkany({ page, ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  const until = async (fn, max = 20, dt = 0.25, arg) => { for (let t = 0; t < max; t += dt) { const r = await ev(fn, arg); if (r) return r; await step(dt); } return await ev(fn, arg); };
  const hud = (on) => ev(on => { document.getElementById('hud').hidden = !on; }, on);
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 14; cb.Time.speed = 0;
    cb.Save.d.cash = 5000;
    cb.People.off = true;
  });
  // downtown, on a sidewalk (out in the open: nobody comes up to you in a shop)
  await tp(6 * 80 + 9, 5 * 80 + 30, 0);
  await step(4);
  // someone to talk to: a passer-by, set up the way the check needs them (and nobody else close)
  const grab = (opts) => ev((o) => {
    const cb = window.__cb, P = cb.Player;
    const L = cb.Peds.list.filter(p => p.mind && !p.mind.managed && !p.mind.react && !p.tag && !p.partner && !p.group && !p.jogger && !p.dogWalker && !p.bench && !p.post && !p.staff && (p.state === 'walk' || p.state === 'goto' || p.state === 'idle') && !p.dead && !p.rag && !p.cop && (o.fem === undefined || !!p.look.fem === o.fem) && !(o.not || []).includes(p.id));
    L.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
    const p = L[0];
    if (!p) return null;
    p.mind.role = o.role || 'student'; p.look.age = o.age !== undefined ? o.age : 0.2;
    if (o.pers) Object.assign(p.mind.pers, o.pers);
    if (o.tough !== undefined) p.tough = o.tough;
    p.mind.op = 0; p.mind.knows = null; p.look.wealth = 1; p.mind.next = cb.Game.time + 1e6; p.mind.goal = null; p.target = null;
    // (right in front of you, facing you)
    const h = P.h, x = P.x + Math.sin(h) * (o.d || 1.6), z = P.z + Math.cos(h) * (o.d || 1.6);
    p.x = x; p.z = z; p.state = 'idle'; p.timer = 1e6; p.wantH = p.h = h + Math.PI;
    for (const q of [...cb.Peds.list]) if (q !== p && !q.tag && !q.cop && (Math.hypot(q.x - x, q.z - z) < 5 || Math.hypot(q.x - P.x, q.z - P.z) < 5)) q.remove();
    return p.id;
  }, opts);
  const talkTo = async (opts) => {
    const id = await grab(opts);
    await step(0.3);
    await press('KeyY');
    const T = await until(() => { const T = window.__cb.Dating.talk; return T && !T.wait ? { mode: T.mode, opts: T.opts.map(o => o.text), who: T.p.id } : null; }, 4, 0.2);
    if (T && T.who !== id) console.log('NOTE talking to', T.who, 'not', id);
    return { id, T };
  };
  const opts = () => ev(() => { const T = window.__cb.Dating.talk; return T ? T.opts.map(o => (o.dis ? '-' : '') + o.text) : null; });
  const choose = async (re, wait = 1.5) => {
    const i = await ev((re) => { const T = window.__cb.Dating.talk; return T ? T.opts.findIndex(o => new RegExp(re).test(o.text)) : -1; }, re);
    if (i < 0) return false;
    await press('Digit' + ((i + 1) % 10));
    await step(wait);
    return true;
  };
  const line = () => ev(() => { const T = window.__cb.Dating.talk; return T ? T.line : null; });
  const endTalk = async () => { await ev(() => { if (window.__cb.Dating.talk) window.__cb.Dating.endTalk(); }); await step(0.6); };
  const ped = (id) => ev((id) => { const p = window.__cb.Peds.list.find(q => q.id === id); return p ? { st: p.state, hp: p.hp, max: p.maxHp, op: p.mind ? +p.mind.op.toFixed(2) : null, rob: p.mind && p.mind.robbed, fair: !!p.fairGame, x: p.x, z: p.z } : null; }, id);
  const cash = () => ev(() => window.__cb.Save.d.cash);
  const calm = () => ev(() => { const cb = window.__cb; cb.Brain.calls.length = 0; if (cb.Police.pending) cb.Police.pending.length = 0; cb.Police.reset(); });
  // ===== A. talking to anyone =====
  const A = await talkTo({ role: 'student' });
  ok('Y on someone you can\'t date: a chat (small talk, ask about them, directions, what\'s going on, a joke, money, be rude)', A.T && A.T.mode === 'chat' && ['Small talk', 'directions', 'going on', 'joke', 'money', 'rude'].every(w => A.T.opts.some(o => o.includes(w))), A.T);
  await hud(true); await shot('chat');
  const r0 = await ev(() => window.__cb.Dating.talk.rap);
  await choose('Small talk', 2.6);
  const s1 = { line: await line(), rap: await ev(() => window.__cb.Dating.talk.rap) };
  ok('small talk: they tell you about their day', s1.line && s1.line.length > 3 && s1.rap >= r0, { r0, s1 });
  await choose('Ask (his|her) name', 2.4);
  const nm = await ev(() => { const T = window.__cb.Dating.talk; return { know: T.knowName, name: document.getElementById('tkName').textContent, line: T.line }; });
  ok('ask their name: they tell you', nm.know && nm.line.includes(nm.name), nm);
  await choose('directions');
  const dm = await opts();
  ok('ask the way: a list of places (and back)', dm && dm.length === 10 && dm.includes('The hospital') && dm[9].includes('Back'), dm);
  await hud(false); await shot('directions'); await hud(true);
  await ev(() => { window.__cb.Game.waypoint = null; });
  await choose('The hospital', 2.6);
  const dw = await ev(() => { const cb = window.__cb, wp = cb.Game.waypoint, H = cb.City.places.hospital; return { line: cb.Dating.talk.line, wp: wp && wp.name, d: wp ? Math.round(Math.hypot(wp.x - H.x, wp.z - H.z)) : null }; });
  ok('the hospital: which way and how far, and the GPS set for it', dw.wp && dw.d < 5 && /north|south|east|west/.test(dw.line), dw);
  await choose('going on', 2.6);
  const nw = await line();
  ok('what\'s going on round here: something true about the city', nw && nw.length > 20, nw);
  await choose('money');
  const c0 = await cash();
  await choose('\\$20', 2.6);
  const c1 = await cash();
  ok('give them $20: it\'s gone from your pocket, and they\'re surprised', c0 - c1 === 20 && (await line()).length > 3, { c0, c1, line: await line() });
  await ev(() => { window.__cb.Dating.talk.rap = 70; window.__cb.Dating.renderTalk(); });
  await choose('hang out', 2.6);
  const fr = await ev(() => { const cb = window.__cb, c = cb.Dating.people.find(q => q.kind === 'friend'); return c ? { name: c.name, stage: c.stage, foot: document.getElementById('tkFoot').textContent } : null; });
  ok('"Let\'s hang out sometime": their number, as a friend', fr && fr.stage === 'friend' && /phone/.test(fr.foot), fr);
  await press('Escape'); await step(1.2);
  const af = await ped(A.id);
  ok('Esc: bye, and they go on with their day', !(await ev(() => !!window.__cb.Dating.talk)) && af.st !== 'stand', af);
  // ===== the chat-up's More ▸ =====
  const B = await talkTo({ role: 'worker', fem: true, age: 0.2, not: [A.id] });
  const more = B.T && B.T.opts.includes('More ▸');
  await choose('More');
  const mo = await opts();
  ok('chatting someone up: More ▸ has the everyday things (directions, news, money, friends, rude)', B.T && B.T.mode === 'street' && more && mo && mo.some(o => /directions/.test(o)) && mo.some(o => /friends/.test(o)) && mo.some(o => /rude/.test(o)), { T: B.T, mo });
  await press('Escape'); await step(0.4);
  const back = await opts();
  ok('Esc in a list goes back to the conversation', back && back.includes('More ▸'), back);
  await endTalk();
  // ===== B. being rude =====
  const C = await talkTo({ role: 'student', tough: true, pers: { brave: 0.9, temper: 0.9 }, not: [A.id, B.id] });
  await choose('rude');
  const rm = await opts();
  await hud(false); await shot('rude'); await hud(true);
  await choose('Insult', 1.2);
  const il = await line();
  await step(2.5);
  const cf = await ped(C.id);
  ok('insult someone tough and hot-headed: they square up and fight', cf && cf.st === 'fight' && /say|dare|done/.test(il), { rm, il, cf });
  await ev((id) => { const p = window.__cb.Peds.list.find(q => q.id === id); if (p) { p.state = 'flee'; p.timer = 0.3; p.aggro = 0; p.flee.x = window.__cb.Player.x; p.flee.z = window.__cb.Player.z; } }, C.id);
  await step(1.5);
  const D = await talkTo({ role: 'student', tough: false, pers: { brave: 0.2, temper: 0.3 }, not: [A.id, B.id, C.id] });
  await choose('rude');
  const crimes0 = await ev(() => { const cb = window.__cb; cb.__crimes = []; if (!cb.__crimeHook) { cb.__crimeHook = true; const f = cb.Police.crime.bind(cb.Police); cb.Police.crime = (k, x, z) => { cb.__crimes.push(k); return f(k, x, z); }; } return 0; });
  await choose('Shove', 0.3);
  await step(1.6);
  const sv = await ped(D.id);
  const cr1 = await ev(() => window.__cb.__crimes.slice());
  ok('shove someone timid: they stumble back and run (and it\'s an assault, if anyone saw)', sv && sv.hp < sv.max && ['flee', 'call', 'cower'].includes(sv.st) && cr1.includes('punch'), { sv, cr1 });
  await calm();
  await step(1);
  const E = await talkTo({ role: 'student', tough: false, pers: { brave: 0.2, temper: 0.2 }, not: [A.id, B.id, C.id, D.id] });
  await choose('rude');
  await choose('Threaten', 2.2);
  await step(1.2);
  const tv = await ped(E.id);
  ok('threaten someone timid: they back off and go', tv && tv.st === 'flee', tv);
  // a robbery (a block on, where nobody's seen you up to anything)
  await ev(() => { const cb = window.__cb; cb.Arsenal.give('pistol', 40); cb.Save.d.brain.blocks = {}; });
  await tp(7 * 80 + 9, 6 * 80 + 30, 0);
  await step(3);
  const F = await talkTo({ role: 'student', pers: { brave: 0.3, temper: 0.3 }, not: [A.id, B.id, C.id, D.id, E.id] });
  await choose('rude');
  const ro = await opts();
  const rc0 = await cash();
  await calm();
  await choose('Rob', 1.0);
  const rb = await until((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id); return p && p.mind && p.mind.robbed ? { st: p.state, cash: cb.Save.d.cash, gun: cb.Arsenal.cur } : null; }, 8, 0.25, F.id) || await ev((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id), P = cb.Player; return { miss: true, st: p && p.state, aimT: p && p.mind && p.mind.aimT, raised: P.raised, ps: P.state, heat: cb.Police.heatLevel, hold: !!cb.People.hold, d: p && Math.hypot(p.x - P.x, p.z - P.z) }; }, F.id);
  ok('rob them at gunpoint: the pistol comes out, hands up, and they hand over their cash', ro.some(o => /^Rob them at gunpoint/.test(o)) && rb && !rb.miss && rb.cash > rc0 && rb.gun === 'pistol', { ro, rb, rc0 });
  await step(1);
  await ev(() => { const cb = window.__cb; cb.Arsenal.select('fists'); cb.People.hold = null; cb.Save.d.brain.blocks = {}; });
  await calm();
  await tp(5 * 80 + 9, 6 * 80 + 30, 0);
  await step(3);
  await step(1.5);
  const G = await talkTo({ role: 'student', tough: false, pers: { brave: 0.2, temper: 0.2 }, not: [A.id, B.id, C.id, D.id, E.id, F.id] });
  await choose('rude');
  await choose('Square up', 2.4);
  const sq = await line();
  ok('square up to someone who doesn\'t want it: they won\'t fight', /not|Nope|out/.test(sq) && (await ped(G.id)).st !== 'fight', sq);
  await endTalk();
  await calm();
  await ev(() => { window.__cb.Save.d.brain.blocks = {}; });
  await tp(6 * 80 + 9, 6 * 80 + 30, 0);
  await step(3);
  // ===== C. people who come up to you =====
  // (a city going on around it: if the one walking over stops to look at something else on the way, someone else)
  const meet = async (kind, o) => {
    let id = null, T = null; const tried = [];
    for (let k = 0; k < 3 && !T; k++) {
      await calm();
      id = await grab(Object.assign({ d: 9 }, o, { not: [...(o.not || []), ...tried] }));
      if (id === null || id === undefined) break;
      tried.push(id);
      await ev(([id, kind]) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id); cb.People.approach(p, kind); }, [id, kind]);
      T = await until(() => { const T = window.__cb.Dating.talk; return T && !T.wait ? { mode: T.mode, kind: T.enc && T.enc.kind, line: T.line, opts: T.opts.map(o => o.text), name: T.knowName } : null; }, 14, 0.25);
      if (!T) { console.log('MEET retry', kind, k, JSON.stringify(await ped(id))); await ev((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id); if (cb.Dating.talk) cb.Dating.endTalk(); if (p) cb.People.release(p); cb.People.enc = null; }, id); await step(1); }
    }
    return { id, T };
  };
  await ev(() => { const P = window.__cb.Player; window.__cb.CameraRig.yaw = P.h + Math.PI; });
  const M1 = await meet('directions', { role: 'worker', not: [] });
  ok('someone comes up to ask the way: they walk over and ask', M1.T && M1.T.mode === 'meet' && M1.T.kind === 'directions' && /\?/.test(M1.T.line) && M1.T.opts.includes('Point the way'), M1.T);
  await hud(true); await shot('meet-directions');
  await choose('Point the way', 3.6);
  const m1 = await ped(M1.id);
  ok('point the way: they thank you (and like you for it)', m1 && m1.op > 0 && !(await ev(() => !!window.__cb.Dating.talk)), m1);
  const M2 = await meet('time', { role: 'worker' });
  await choose('It\'s', 3.6);
  ok('"Do you have the time?": you tell them', M2.T && M2.T.kind === 'time' && M2.T.opts[0].includes(':'), M2.T);
  const M3 = await meet('change', { role: 'worker' });
  const cc0 = await cash();
  await choose('Give \\$5', 3.6);
  ok('"Spare a couple bucks?": $5, and a thank you', M3.T && M3.T.kind === 'change' && cc0 - (await cash()) === 5, { T: M3.T, cc0 });
  await ev(() => { window.__cb.Save.d.cash = 400000; });
  const M4 = await meet('fan', { role: 'worker', age: 0.15 });
  ok('once you\'re rich, a fan: "Can I get a selfie?"', M4.T && M4.T.kind === 'fan' && /selfie|picture/.test(M4.T.line), M4.T);
  await choose('Sure', 1.4);
  const sf = await until(() => { const cb = window.__cb; return cb.Acts.cur && cb.Acts.cur.def.name === 'Selfie' ? { t: cb.Acts.cur.t } : null; }, 4, 0.2);
  await step(1.6);
  await hud(false); await shot('selfie'); await hud(true);
  const fl = await ev(() => document.getElementById('camFlash').classList.contains('go'));
  await step(1.6);
  ok('the selfie: side by side, a flash, and they\'re thrilled', sf && fl && (await ev(() => window.__cb.People.stats.photos)) >= 1, { sf, fl });
  await ev(() => { window.__cb.Save.d.cash = 5000; });
  const M5 = await meet('flirt', { role: 'worker', fem: true, age: 0.15 });
  ok('a woman who likes the look of you comes over: she says hi and tells you her name (the chat-up, off to a flying start)', M5.T && M5.T.mode === 'street' && M5.T.name && /I'm/.test(M5.T.line), M5.T);
  await endTalk();
  const M6 = await meet('trouble', { role: 'worker', tough: true, pers: { temper: 0.9, brave: 0.9 } });
  ok('someone looking for trouble: "You got a problem?"', M6.T && M6.T.kind === 'trouble' && M6.T.opts.includes('Yeah, I do') && M6.T.opts.includes('Walk away'), M6.T);
  await ev(() => { window.__cb.__crimes = []; });
  await choose('Yeah, I do', 2.6);
  const tf = await ped(M6.id);
  // (hit back: self-defence isn't reported)
  await ev((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id); if (p && !p.dead) p.takeHit(8, cb.Player, { kind: 'body', push: 1, dmg: 8 }, 0, 1, false); }, M6.id);
  const cr2 = await ev(() => window.__cb.__crimes.slice());
  ok('"Yeah, I do": a fight, and since they started it, hitting back isn\'t a crime', tf && tf.st === 'fight' && tf.fair && !cr2.includes('punch'), { tf, cr2 });
  await ev((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id); if (p) p.remove(); cb.Police.reset(); }, M6.id);
  await step(1);
  // a tourist's photo (a pair of tourists, filming the sights)
  const tour = await ev(() => {
    const cb = window.__cb, P = cb.Player, h = P.h, out = [];
    for (let k = 0; k < 2; k++) {
      const x = P.x + Math.sin(h) * 8 + Math.cos(h) * (k * 0.9), z = P.z + Math.cos(h) * 8 - Math.sin(h) * (k * 0.9);
      const p = cb.Peds.spawnAt(x, z, { h: h, look: { wealth: 1, hat: 'sunhat', backpack: true, phone: true, carry: null }, state: 'film', managed: true });
      p.filmAt = { x: x + Math.sin(h) * 20, z: z + Math.cos(h) * 20 }; p.timer = 60;
      out.push(p.id);
    }
    cb.People.cool = {};
    return { out, k: cb.People.happen('photo') };
  });
  const tT = await until(() => { const T = window.__cb.Dating.talk; return T && !T.wait ? { kind: T.enc && T.enc.kind, line: T.line } : null; }, 14, 0.25);
  ok('a tourist asks you to take their picture', tour.k === 'photo' && tT && tT.kind === 'photo', { tour, tT });
  await choose('Sure', 1.4);
  const pa = await until(() => { const cb = window.__cb; return cb.Acts.cur && cb.Acts.cur.def.name === 'A photo' ? true : null; }, 4, 0.2);
  await step(1.7);
  await hud(false); await shot('tourist-photo'); await hud(true);
  await step(1.5);
  ok('the photo: the two of them together, you with their phone, the flash', pa && (await ev(() => window.__cb.People.stats.photos)) >= 2);
  // ===== a bag snatched =====
  await ev(() => { window.__cb.Police.reset(); window.__cb.CameraRig.yaw = window.__cb.Player.h + Math.PI; });
  await step(0.5);
  const th0 = await ev(() => { const cb = window.__cb; cb.__crimes = []; return cb.People.startThief(); });
  const th1 = await ev(() => { const E = window.__cb.People.thief; return E ? { st: E.th.state, card: document.getElementById('dcTitle').textContent, hp: E.th.hp } : null; });
  await step(1.2);
  await hud(true); await shot('thief');
  const th2 = await ev(() => { const cb = window.__cb, E = cb.People.thief, P = cb.Player; return E ? { d: +Math.hypot(E.th.x - E.v.x, E.th.z - E.v.z).toFixed(1), card: document.getElementById('dcTitle').textContent, obj: document.getElementById('dcObj').textContent } : null; });
  ok('"Stop, thief!": a bag snatched, the thief running, a card to catch him', th0 && th1 && th1.st === 'flee' && th2 && th2.d > th1.hp * 0 + 2 && /thief/i.test(th2.card), { th1, th2 });
  // (catch up and punch him down)
  await ev(() => { const cb = window.__cb, E = cb.People.thief, th = E.th, P = cb.Player; P.place(th.x - 1, th.z - 1, Math.atan2(1, 1)); th.hp = 6; th.takeHit(12, P, { kind: 'body', push: 2, dmg: 12 }, 0.7, 0.7, false); });
  await step(1);
  const dn = await ev(() => { const cb = window.__cb, E = cb.People.thief; return E ? { ph: E.ph, crimes: cb.__crimes.slice() } : null; });
  await ev(() => { const cb = window.__cb, E = cb.People.thief, P = cb.Player; P.place(E.th.x + 0.6, E.th.z + 0.6, 0); });
  await step(1);
  const gb = await ev(() => { const E = window.__cb.People.thief; return E ? { ph: E.ph, obj: document.getElementById('dcObj').textContent } : null; });
  ok('punch him down and grab the bag (no crime: he\'s a thief)', dn && (dn.ph === 'down' || dn.ph === 'return') && !dn.crimes.includes('punch') && gb && gb.ph === 'return' && /back/.test(gb.obj), { dn, gb });
  const rw0 = await cash();
  await ev(() => { const cb = window.__cb, E = cb.People.thief, P = cb.Player, v = E.v; P.place(v.x + Math.sin(v.h) * 1.5, v.z + Math.cos(v.h) * 1.5, v.h + Math.PI); });
  const thx = await until(() => { const T = window.__cb.Dating.talk; return T && !T.wait && T.enc && T.enc.kind === 'thanks' ? { opts: T.opts.map(o => o.text), line: T.line } : null; }, 6, 0.25);
  await choose('Take the reward', 3.6);
  const rw1 = await cash();
  ok('give it back: they\'re so grateful, and there\'s a reward', thx && rw1 > rw0 && !(await ev(() => !!window.__cb.People.thief)), { thx, rw0, rw1 });
  // ===== a busker =====
  const bk = await ev(() => {
    const cb = window.__cb, B = cb.Buskers;
    B.update(0.016);
    const S = B.spots[0];
    if (!S.p) B.start(S);
    cb.Player.place(S.x + Math.sin(S.h) * 2.2, S.z + Math.cos(S.h) * 2.2, S.h + Math.PI);
    return { x: S.x, z: S.z, p: !!S.p };
  });
  await step(0.6);
  const bp = await ev(() => document.getElementById('prompt').textContent);
  const bc0 = await cash();
  await press('KeyE');
  await step(0.6);
  ok('a street musician: E tips $5', /Tip the musician/.test(bp) && bc0 - (await cash()) === 5 && (await ev(() => window.__cb.People.stats.tips)) === 1, { bp, bk });
  // ===== a night out with a friend =====
  const fn = await ev(() => {
    const cb = window.__cb, D = cb.Dating, c = D.people.find(q => q.kind === 'friend');
    D.start(c, 'drinks');
    const card = { cls: document.getElementById('dateCard').className };
    D.card();
    card.cls = document.getElementById('dateCard').className; card.t = document.getElementById('dcTitle').textContent;
    // (at the door at the end of it)
    const Dt = D.date; Dt.ph = 'door'; Dt.her = 'door'; Dt.n = 1; Dt.mood = 80; c.rel = 66;
    const P = cb.Player;
    Dt.p = cb.Peds.spawnAt(P.x + Math.sin(P.h) * 1.4, P.z + Math.cos(P.h) * 1.4, { h: P.h + Math.PI, look: c.look, state: 'date', tag: 'date', noMind: true });
    const s = D.eSpot();
    return { card, e: s && s.text, c: c.name };
  });
  await ev(() => window.__cb.Dating.goodnight());
  await step(0.5);
  const fe = await ev(() => { const cb = window.__cb, c = cb.Dating.people.find(q => q.kind === 'friend'); return { talk: !!cb.Dating.talk, date: !!cb.Dating.date, stage: c.stage }; });
  await step(2.6);
  ok('a night out with a friend: their own card, "Say bye" at the door (no kiss), and they become a close friend', /friend/.test(fn.card.cls) && /Out with/.test(fn.card.t) && /^Say bye/.test(fn.e) && !fe.talk && !fe.date && fe.stage === 'close', { fn, fe });
  const ph = await ev(() => { const cb = window.__cb; cb.Dating.openPhone(); const t = document.getElementById('phScreen').textContent; cb.Dating.closePhone(); return t; });
  ok('your phone: friends with stars, "Close friend"', /★/.test(ph) && /Close friend/.test(ph), ph.slice(0, 200));
  // ===== the director, left to itself =====
  await calm();
  await ev(() => { const cb = window.__cb; cb.People.off = false; cb.People.cool = {}; cb.People.next = cb.Game.time + 0.5; cb.Save.d.cash = 5000; });
  await tp(5 * 80 + 9, 4 * 80 + 40, 0);
  await step(3);
  await ev(() => { const cb = window.__cb; cb.People.next = cb.Game.time + 0.2; });
  const dir = await until(() => { const cb = window.__cb; return cb.People.enc ? { kind: cb.People.enc.kind } : cb.People.thief ? { kind: 'thief' } : null; }, 30, 0.5);
  if (!dir) console.log('NOTE director', JSON.stringify(await ev(() => { const cb = window.__cb, P = cb.Player; return { why: cb.People.why(), next: +(cb.People.next - cb.Game.time).toFixed(1), kinds: cb.People.kinds().map(k => k.k), peds: cb.Peds.list.filter(p => cb.People.approachable(p) && Math.hypot(p.x - P.x, p.z - P.z) < 34).length, vis: cb.Peds.list.filter(p => cb.People.approachable(p) && Math.hypot(p.x - P.x, p.z - P.z) < 34 && !cb.CityLife.hidden(p.x, p.z, 80)).length, shop: !!cb.Shops.at(P.x, P.z), x: P.x, z: P.z }; })));
  ok('left alone, something happens within a minute or two (someone comes up, or a thief)', !!dir, dir);
  await step(3);
  await hud(true); await shot('approach');
  done();
}
