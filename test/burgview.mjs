// ---------- V216: burglary in Northridge ----------
// node test/play.mjs burgview
export async function burgview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); window.__toasts = []; window.__bigs = []; const ot = cb.HUD.toast.bind(cb.HUD); cb.HUD.toast = (t, k) => { window.__toasts.push(t); ot(t, k); }; const ob = cb.HUD.big.bind(cb.HUD); cb.HUD.big = (a, b, c) => { window.__bigs.push(a + ' | ' + b); ob(a, b, c); }; cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 13; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; if (cb.Bikers) cb.Bikers.t = 9999; cb.Hitch.t = 1e9; cb.IceCream.t = 1e9; cb.Save.d.cash = 2000;
    // (a camera of the test's own, put back after each picture)
    window.__cam = (x, y, z, lx, ly, lz) => { cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update; cb.CameraRig.update = () => { const C = cb.camera; C.position.set(x, y, z); C.lookAt(lx, ly, lz); C.updateMatrixWorld(); }; };
    window.__camOff = () => { if (cb.CameraRig._u) cb.CameraRig.update = cb.CameraRig._u; };
    window.__hud = on => { const h = document.getElementById('hud'); if (h) h.style.display = on ? '' : 'none'; };
    const B = cb.Burglary;
    // (stand at a house's way in, outside, facing it; or inside it at a local spot)
    window.__at = (C, kind) => { const en = B.plan(C).entries.find(e => e.kind === kind), [x, z] = B.W(C, en.out[0], en.out[1]); cb.Player.place(x, z, B.H(C, -en.dout[0], -en.dout[1])); cb.CameraRig.yaw = cb.Player.h + Math.PI; return en; };
    window.__in = (C, u, v, du, dv) => { const [x, z] = B.W(C, u, v); cb.Player.place(x, z, B.H(C, du, dv)); cb.CameraRig.yaw = cb.Player.h + Math.PI; cb.CameraRig.init = false; };
    // (the camera in a corner of a room, looking across it)
    window.__room = (C, r) => { const [x, z] = B.W(C, r.u0 + 0.35, r.v0 + 0.35), [lx, lz] = B.W(C, r.u1 - 0.3, r.v1 - 0.3); window.__cam(x, C.y + Math.min(2.3, C.plan.ceil - 0.25), z, lx, C.y + 0.5, lz); };
    // (in front of something worth taking: out from it into the room)
    window.__by = (C, Lt, k = 0.85) => { const u = Lt.u + Lt.dir[0] * k, v = Lt.v + Lt.dir[1] * k; window.__in(C, u, v, -Lt.dir[0], -Lt.dir[1]); };
  });
  // ---------- by day: nothing ----------
  await step(0.6);
  const d0 = await ev(() => { const cb = window.__cb, B = cb.Burglary; return { all: B.all.length, cands: B.cands.length, blips: B.blips().length, night: B.isNight() }; });
  ok('by day: no house worth a look, nothing on the map', d0.all > 40 && d0.cands === 0 && d0.blips === 0 && !d0.night, d0);
  // ---------- at night: a few, spread out across Northridge ----------
  await ev(() => { window.__cb.Time.hour = 23.5; });
  await step(0.6);
  const n0 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, L = B.cands;
    let sep = 1e9; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) sep = Math.min(sep, Math.hypot(L[i].cx - L[j].cx, L[i].cz - L[j].cz));
    return { n: L.length, of: B.all.length, d: [...new Set(L.map(C => cb.districtAt(C.cx, C.cz)))], sep: Math.round(sep), blips: B.blips().filter(b => b.house).length, home: L.filter(C => C.home).length, alarm: L.filter(C => C.alarm).length, rich: L.filter(C => C.rich).length, night: B.nightId };
  });
  ok('at night: a handful of Northridge houses, far apart, each a small house on the map', n0.n >= 4 && n0.n <= 8 && n0.d.length === 1 && n0.d[0] === 'N' && n0.sep >= 240 && n0.blips === n0.n, n0);
  // the houses for the test: one each for the lock, the alarm turned off, the alarm going off, the dawn
  const pickH = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, L = B.cands.slice();
    const good = C => { const Pn = B.plan(C); return Pn.entries.find(e => e.kind === 'back') && Pn.loot.find(l => l.kind === 'tv') && Pn.loot.find(l => !l.big && !l.search) && Pn.loot.find(l => l.search && l.jewels && l.jewels.length); };
    const H1 = L.find(good) || L[0];
    const rest = L.filter(C => C !== H1);
    const H2 = rest.find(C => B.plan(C).entries.find(e => e.kind === 'win')) || rest[0], H3 = rest.find(C => C !== H2), H4 = rest.find(C => C !== H2 && C !== H3);
    window.__H = [H1, H2, H3, H4];
    // (how each is tonight: the test sets it)
    const set = (C, o) => { Object.assign(C, o); C.st.alarm = C.alarm ? 'set' : 'none'; };
    set(H1, { home: true, alarm: false, armed: false, tough: false, sleep: 1.0 });
    set(H2, { home: false, alarm: true, armed: false, tough: false, sleep: 1.3 });
    set(H3, { home: false, alarm: true, armed: false, tough: false, sleep: 1.3 });
    set(H4, { home: true, alarm: false, armed: true, tough: false, sleep: 1.3 });
    return window.__H.map(C => C && { i: C.i, two: C.two, rich: C.rich, W: +C.W.toFixed(1), D: +C.D.toFixed(1), rooms: C.plan && C.plan.rooms.map(r => r.kind).join(','), loot: C.plan && C.plan.loot.map(l => l.kind).join(','), entries: C.plan && C.plan.entries.map(e => e.kind).join(',') });
  });
  console.log('houses', JSON.stringify(pickH));
  // ---------- casing: what you can tell from the street ----------
  await ev(() => { const cb = window.__cb, C = window.__H[0], [x, z] = cb.Burglary.W(C, C.W / 2, -60); cb.Player.place(x, z, 0); });
  await step(1.5);
  await ev(() => { window.__at(window.__H[0], 'front'); });
  await step(0.6);
  const cs = await ev(() => { const cb = window.__cb, B = cb.Burglary, el = document.getElementById('burgChip'); return { cas: B.casing() === window.__H[0], hidden: el.hidden, title: el.firstChild.textContent, sub: el.lastChild.textContent, car: !!(window.__H[0].drive && window.__H[0].drive.car && !window.__H[0].drive.car.removed), drive: !!window.__H[0].drive }; });
  ok('casing from the street: dark or not, a car in the drive or not, an alarm box or not', cs.cas && !cs.hidden && /Casing/.test(cs.title) && /Lights out|light on/.test(cs.sub) && /drive/.test(cs.sub) && /alarm box/.test(cs.sub) && (!cs.drive || cs.car === /A car in the drive/.test(cs.sub)), cs);
  await ev(() => { const cb = window.__cb, C = window.__H[0], [x, z] = cb.Burglary.W(C, C.W / 2, -7), [lx, lz] = cb.Burglary.W(C, C.W / 2, C.D / 2); window.__cam(x, C.y + 2.2, z, lx, C.y + 2.2, lz); });
  // (the headline the game opens with, and the story text, out of the picture)
  await ev(() => { const b = document.getElementById('big'); if (b) b.hidden = true; for (const id of ['reply', 'hint']) { const e = document.getElementById(id); if (e) e.hidden = true; } });
  await step(0.3); await shot('casing');
  await ev(() => window.__camOff());
  // ---------- in by the back door: picking the lock (a slip scrapes) ----------
  await ev(() => window.__at(window.__H[0], 'back'));
  await step(0.3);
  const p0 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, pr = B.promptE(k => k), r = B.interact(), items = (cb.HUD.shopItems || []).map(i => i.id);
    cb.HUD.buy(cb.HUD.shopItems.find(i => i.id === 'pick'));
    return { pr, r, items };
  });
  await step(0.15);
  await shot('lockpick');
  const p1 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, M = B.mini, C = window.__H[0], n0 = C.st.noise;
    if (!M) return { mini: false };
    // a slip: the pick out of the green
    M.pos = M.zone[0] > 0.4 ? 0.02 : 0.98; B.key('Space');
    const miss = { noise: +(C.st.noise - n0).toFixed(1), msg: M.msg, missN: M.miss };
    const pins = M.pins; let set = 0;
    for (let i = 0; i < pins; i++) { const Mq = B.mini; if (!Mq) break; Mq.pos = (Mq.zone[0] + Mq.zone[1]) / 2; B.key('Space'); set++; }
    return { mini: true, kind: M.kind, miss, pins, set, inside: B.inside, cur: B.cur === C, noise: +C.st.noise.toFixed(1), hold: cb.Game.holdControls };
  });
  ok('E at the back door: pick it or force it; picking is a timing game, a slip scrapes (noise), the pins set and you\'re in', /Back door: pick it or force it/.test(p0.pr || '') && p0.r && p0.items.join() === 'pick,force' && p1.mini && p1.kind === 'pick' && p1.miss.noise >= 9 && /slips/.test(p1.miss.msg) && p1.inside && p1.cur && !p1.hold && p1.noise < 20, { p0, p1 });
  await step(0.8);
  const b0 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, C = window.__H[0], r = B.room, Pn = C.plan, Pl = cb.Player, [u, v] = B.L(C, Pl.x, Pl.z);
    const ctr = (q) => B.W(C, (q.u0 + q.u1) / 2, (q.v0 + q.v1) / 2);
    const wall = Pn.walls.find(w => w.u1 - w.u0 > 3 && w.v1 - w.v0 < 0.3 && !w.y0 && w.v0 > 1), [wx, wz] = wall ? B.W(C, (wall.u0 + wall.u1) / 2, (wall.v0 + wall.v1) / 2) : [0, 0];
    const freeSpot = (q) => { for (let a = 0; a < 1; a += 0.1) for (let b = 0; b < 1; b += 0.1) { const [x, z] = B.W(C, q.u0 + 0.5 + a * (q.u1 - q.u0 - 1), q.v0 + 0.5 + b * (q.v1 - q.v0 - 1)); if (cb.pointFree(x, z, 0.35)) return true; } return false; };
    return { meshes: r.meshes.length, boxes: r.boxes.length, loot: r.loot.length, rooms: Pn.rooms.map(q => q.kind), hbDead: C.h.box.dead, inU: u > 0 && u < C.W && v > 0 && v < C.D, wallSolid: !!wall && !cb.pointFree(wx, wz, 0.1), roomsFree: Pn.rooms.filter(q => q.kind !== 'garage').every(freeSpot), indoor: +cb.World.indoor.toFixed(2), cine: cb.World.cine ? +cb.World.cine.k.toFixed(2) : 0, lights: C.st.lightK, kinds: [...new Set(Pn.pieces.map(p => p.kind))].join(','), wins: Pn.wins.length, chip: document.getElementById('burgChip').firstChild.textContent };
  });
  ok('inside: a home built within the house\'s own walls (a hall, a living room, a kitchen, a bedroom), the house\'s own box out of the way, walls solid, floor free, the lights off and the sky shut out', b0.meshes >= 6 && b0.boxes > 10 && b0.loot >= 3 && ['hall', 'living', 'kitchen', 'bedroom'].every(k => b0.rooms.includes(k)) && b0.hbDead && b0.inU && b0.wallSolid && b0.roomsFree && b0.indoor > 0.9 && b0.cine > 0.9 && b0.lights < 0.1 && /sofa/.test(b0.kinds) && /bed/.test(b0.kinds) && /counter/.test(b0.kinds) && b0.wins >= 2 && /Noise/.test(b0.chip), b0);
  // the pictures: the rooms by moonlight, and what you see
  await ev(() => window.__hud(false));
  for (const k of ['living', 'kitchen', 'bedroom']) { await ev(k => { const C = window.__H[0]; window.__room(C, C.plan[k]); }, k); await step(0.3); await shot('inside-' + k); }
  await ev(() => { window.__camOff(); window.__hud(true); });
  await step(0.4); await shot('inside-player');
  // ---------- the noise meter: creeping (crouched) next to nothing, walking about adds up ----------
  const walk = async (crouch) => {
    await ev(([crouch]) => { const cb = window.__cb, C = window.__H[0], L = C.plan.living, long = L.u1 - L.u0 > L.v1 - L.v0; window.__in(C, long ? L.u0 + 0.7 : (L.u0 + L.u1) / 2, long ? (L.v0 + L.v1) / 2 : L.v0 + 0.7, long ? 1 : 0, long ? 0 : 1); cb.Player.crouch = crouch; C.st.noise = 0; }, [crouch]);
    await step(1.0, ['KeyW']);
    return ev(() => { const cb = window.__cb, C = window.__H[0]; return { noise: +C.st.noise.toFixed(1), crouch: cb.Player.crouch, woke: C.st.woke }; });
  };
  const nc = await walk(true), nw = await walk(false);
  ok('the noise meter: a second creeping crouched makes next to none, a second walking about a good deal more', nc.crouch && nc.noise < 1.5 && nw.noise > 2.5 && nw.noise > nc.noise * 3 && !nw.woke, { nc, nw });
  await ev(() => { window.__H[0].st.noise = 0; });
  // ---------- small things: into your pockets; the drawers ----------
  const s0 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, C = window.__H[0], S = B.S(), r = B.room;
    const Lt = r.loot.find(l => !l.big && !l.search), D = r.loot.find(l => l.search && l.jewels && l.jewels.length);
    window.__by(C, Lt, Lt.kind === 'laptop' && Lt.room.kind === 'kitchen' ? 0.95 : 0.85);
    const pr = B.promptE(k => k), n0 = S.pockets.length, nz = C.st.noise, ok1 = B.interact();
    const got = { pr, ok: ok1, kind: Lt.kind, pockets: S.pockets.length - n0, mesh: !Lt.mesh, taken: Lt.src.taken, noise: +(C.st.noise - nz).toFixed(1) };
    let srch = null;
    if (D) { window.__by(C, D, 0.85); const c0 = cb.Save.d.cash, j0 = S.pockets.length; srch = { pr: B.promptE(k => k), ok: B.interact(), cash: cb.Save.d.cash - c0, jewels: S.pockets.length - j0, toast: window.__toasts.slice(-1)[0] }; }
    return { got, srch, haul: C.st.haul, houses: S.houses };
  });
  ok('small things go in your pockets (E: "Take the ..."), the drawers give up cash and jewellery', /Take the/.test(s0.got.pr || '') && s0.got.ok && s0.got.pockets === 1 && s0.got.mesh && s0.got.taken && s0.srch && /Search|Check|Open/.test(s0.srch.pr || '') && s0.srch.ok && s0.srch.cash >= 0 && s0.srch.jewels >= 1 && /In the/.test(s0.srch.toast || '') && s0.haul > 0 && s0.houses >= 1, s0);
  // ---------- the TV: both hands, slowly, out the back to a car ----------
  const t0 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, C = window.__H[0], r = B.room, Lt = r.loot.find(l => l.kind === 'tv');
    window.__by(C, Lt, 1.0);
    const pr = B.promptE(k => k), ok1 = B.interact();
    // (then turned to face the middle of the room, to walk)
    const L = C.plan.living, [cx, cz] = B.W(C, (L.u0 + L.u1) / 2, (L.v0 + L.v1) / 2), Pl = cb.Player;
    Pl.h = Math.atan2(cx - Pl.x, cz - Pl.z); cb.CameraRig.yaw = Pl.h + Math.PI;
    return { pr, ok: ok1, carry: B.carry && B.carry.g.kind, big: B.carry && B.carry.g.big };
  });
  await step(0.8, ['KeyW']);
  const t1 = await ev(() => { const cb = window.__cb, B = cb.Burglary, Pl = cb.Player, m = B.carry && B.carry.mesh; return { sp: +Math.hypot(Pl.vx, Pl.vz).toFixed(2), reach: +Pl.anim.reach.toFixed(2), near: m ? +Math.hypot(m.position.x - Pl.x, m.position.z - Pl.z).toFixed(2) : -1, y: m ? +(m.position.y - Pl.y).toFixed(2) : -1 }; });
  // (the picture: from in front of you, a little to one side)
  await ev(() => { const cb = window.__cb, Pl = cb.Player, C = window.__H[0], B = cb.Burglary, a = Pl.h + 0.5, [u, v] = B.L(C, Pl.x + Math.sin(a) * 2.4, Pl.z + Math.cos(a) * 2.4), cl = (q, lo, hi) => Math.max(lo, Math.min(hi, q)), [x, z] = B.W(C, cl(u, 0.4, C.W - 0.4), cl(v, 0.4, C.D - 0.4)); window.__cam(x, Pl.y + 1.7, z, Pl.x, Pl.y + 1.0, Pl.z); window.__hud(false); });
  await step(0.1); await shot('carry-tv');
  await ev(() => { window.__camOff(); window.__hud(true); });
  ok('the TV: "Pick up the TV (both hands)", carried in front of you, arms out, at a walk (no running)', /Pick up the TV/.test(t0.pr || '') && t0.ok && t0.carry === 'tv' && t0.big && t1.sp > 0.5 && t1.sp <= 2.25 && t1.reach > 0.5 && t1.near >= 0 && t1.near < 0.9 && t1.y > 0.2 && t1.y < 1.4, { t0, t1 });
  const o0 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, C = window.__H[0], en = C.plan.entries.find(e => e.kind === 'back');
    window.__in(C, en.in[0], en.in[1], 0, 1);
    const pr = B.promptE(k => k), ok1 = B.interact(), Pl = cb.Player, [u, v] = B.L(C, Pl.x, Pl.z);
    const [hx, hz] = B.W(C, C.W / 2, C.D / 2);
    return { pr, ok: ok1, inside: B.inside, room: !!B.room, hbDead: C.h.box.dead, solid: !cb.pointFree(hx, hz, 0.2), outside: v > C.D, carry: B.carry && B.carry.g.kind };
  });
  await step(0.5);
  const o1 = await ev(() => { const cb = window.__cb; return { indoor: +cb.World.indoor.toFixed(2), cine: cb.World.cine ? +cb.World.cine.k.toFixed(2) : 0 }; });
  ok('out the back door: the inside taken down, the house solid again, the lights as outside, still carrying the TV', /Out the back door/.test(o0.pr || '') && o0.ok && !o0.inside && !o0.room && !o0.hbDead && o0.solid && o0.outside && o0.carry === 'tv' && o1.indoor < 0.2 && o1.cine < 0.1, { o0, o1 });
  const c0 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, Pl = cb.Player, C = window.__H[0], [x, z] = B.W(C, C.W / 2, C.D + 6);
    const v = cb.Vehicles.spawn('sedan', x, z, B.H(C, 1, 0), { parked: true, exactType: true }); window.__car = v; v.missionCar = true;
    const [tx, tz] = v.local(0, -v.t.L / 2 - 0.7); Pl.place(tx, tz, v.h); cb.CameraRig.yaw = Pl.h + Math.PI;
    const pr = B.promptE(k => k), ok1 = B.interact(), inCar = (v.burg || []).map(g => g.kind);
    const pr2 = B.promptE(k => k), ok2 = B.interact(), inCar2 = (v.burg || []).map(g => g.kind), bag = B.S().pockets.filter(g => g.bulk > 0).length;
    const used = (v.burg || []).reduce((a, g) => a + g.bulk, 0);
    return { pr, ok: ok1, inCar, carry: !!B.carry, reach: Pl.anim.reach, pr2, ok2, inCar2, bag, cap: B.cap(v), capVan: B.cap({ t: cb.VTYPES.van }), space: B.space(v), used };
  });
  ok('E at a car\'s trunk: the TV goes in (a sedan takes 6, a van 16), then the small things from your bag', /Load the TV into the Meridian's trunk/.test(c0.pr || '') && c0.ok && c0.inCar.includes('tv') && !c0.carry && c0.reach === 0 && /Stash the/.test(c0.pr2 || '') && c0.ok2 && c0.inCar2.length === 2 && c0.bag === 0 && c0.cap === 6 && c0.capVan === 16 && c0.space === c0.cap - c0.used && c0.used >= 5, c0);
  // ---------- back in, masked: the noise wakes them; a light, a flashlight, they find you and call the police ----------
  await ev(() => { const cb = window.__cb; cb.Police.reset(); cb.Save.d.items = cb.Save.d.items || {}; cb.Save.d.items.mask = true; cb.Mask.set(true, true); window.__at(window.__H[0], 'back'); });
  await step(0.3);
  const w0 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, C = window.__H[0], pr = B.promptE(k => k), ok1 = B.interact();
    // (into the hall: the middle of the house, then far too much noise)
    const Pn = C.plan; window.__in(C, (Pn.hall.u0 + Pn.hall.u1) / 2, Math.max(1.0, Pn.vs * 0.45), 0, 1);
    cb.Brain.barkLog.length = 0;
    B.noise(C, 150);
    const Rs = C.res, p = Rs && Rs.p;
    // (for the picture of them with the flashlight: they don't look your way yet)
    if (Rs) Rs.seeT = 1e9;
    return { pr, ok: ok1, inside: B.inside, woke: C.st.woke, res: !!p, tag: p && p.tag, torch: !!(Rs && Rs.torch), lights: C.st.lights, barks: cb.Brain.barkLog.map(b => b.text), wakeLine: cb.Brain.barkLog.some(b => cb.BURGLARY.lines.wake.includes(b.text)) };
  });
  await step(1.6);
  const w1 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, C = window.__H[0], Rs = C.res, p = Rs && Rs.p, T = Rs && Rs.torch;
    return { mode: Rs && Rs.mode, st: p && p.state, torch: !!(T && T.g.visible && T.beam.visible), beamLen: T ? +T.beam.scale.z.toFixed(2) : 0, spot: !!(T && T.spot.visible), lightK: +C.st.lightK.toFixed(2), lamps: !!(B.room && B.room.lamps && B.room.lamps.visible), chip: document.getElementById('burgChip').firstChild.textContent };
  });
  ok('too much noise: someone wakes, a light goes on, down they come with a flashlight (a beam in the air, a pool of light on the floor), saying so', w0.ok && /go back in/.test(w0.pr || '') && w0.inside && w0.woke && w0.res && w0.tag === 'burglary' && w0.torch && w0.lights > 0.3 && w0.wakeLine && w1.torch && w1.beamLen > 0.5 && /Someone's up/.test(w1.chip), { w0, w1 });
  // the picture: the resident with the flashlight, seen from across the room
  await ev(() => {
    // (from across the room they're in, ahead of them and a little to one side)
    const cb = window.__cb, C = window.__H[0], p = C.res.p, B = cb.Burglary, [u, v] = B.L(C, p.x, p.z), r = B.roomAt(C, u, v), cl = (a, b, c) => Math.max(b, Math.min(c, a));
    const [fu, fv] = B.L(C, p.x + Math.sin(p.h + 0.35) * 3.4, p.z + Math.cos(p.h + 0.35) * 3.4), [qx, qz] = B.W(C, cl(fu, r.u0 + 0.3, r.u1 - 0.3), cl(fv, r.v0 + 0.3, r.v1 - 0.3));
    window.__cam(qx, C.y + 1.85, qz, p.x, C.y + 1.0, p.z); window.__hud(false);
  });
  await step(0.2); await shot('resident-flashlight');
  await ev(() => { window.__camOff(); window.__hud(true); });
  // (stand in the beam, two and a half metres in front of them)
  await ev(() => { const cb = window.__cb, C = window.__H[0], p = C.res.p, B = cb.Burglary; C.res.seeT = 0; cb.Player.crouch = false; const x = p.x + Math.sin(p.h) * 2.4, z = p.z + Math.cos(p.h) * 2.4; cb.Player.place(x, z, p.h + Math.PI); cb.CameraRig.yaw = cb.Player.h + Math.PI; void B; });
  await step(0.6);
  const w2 = await ev(() => { const cb = window.__cb, C = window.__H[0], Rs = C.res; return { mode: Rs && Rs.mode, seen: C.st.seen, masked: C.st.maskedSeen, callT: +C.st.callT.toFixed(1), barks: cb.Brain.barkLog.map(b => b.text).slice(-3) }; });
  await step(5);
  const w3 = await ev(() => { const cb = window.__cb, C = window.__H[0]; return { heat: cb.Police.heatLevel, reported: C.st.reported, face: cb.Police.knowFace, toasts: window.__toasts.slice(-6), barks: cb.Brain.barkLog.map(b => b.text).slice(-4) }; });
  ok('they find you: "Get out of my house!", they phone it in: two bars, and with the mask on they can\'t describe your face', w2.mode === 'spotted' && w2.seen && w2.masked && w3.heat >= 2 && w3.reported && !w3.face && w3.toasts.some(t => /called the police/.test(t)) && w3.barks.some(t => /Police\?|break-in/.test(t)), { w2, w3 });
  await ev(() => { const cb = window.__cb, B = cb.Burglary, C = window.__H[0]; B.out(C, C.plan.entries.find(e => e.kind === 'back')); cb.Police.reset(); cb.Mask.set(false, true); });
  await step(0.3);
  // ---------- forcing it is loud; the alarm: twenty seconds to the panel, the code, off ----------
  await ev(() => { const C = window.__H[1], hasWin = window.__cb.Burglary.plan(C).entries.find(e => e.kind === 'win'); window.__at(C, hasWin ? 'win' : 'back'); });
  await step(0.3);
  const f0 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, C = window.__H[1], pr = B.promptE(k => k), ok1 = B.interact(), items = (cb.HUD.shopItems || []).map(i => i.id);
    const n0 = C.st.noise; cb.HUD.buy(cb.HUD.shopItems.find(i => i.id === 'force'));
    return { pr, ok: ok1, items, noise: +(C.st.noise - n0).toFixed(1), inside: B.inside, cur: B.cur === C, alarm: C.st.alarm, alarmT: +C.st.alarmT.toFixed(1), big: window.__bigs.slice(-1)[0], led: B.room && B.room.led && B.room.led.material.color.getHexString() };
  });
  ok('forced (the window smashed, or the door kicked in): in at once, and loud (many times a picked lock\'s noise)', /pick it or force it/.test(f0.pr || '') && f0.ok && f0.items.includes('force') && f0.inside && f0.cur && f0.noise >= 45 && f0.noise > 3 * p1.miss.noise, { f0, picked: p1.noise });
  ok('the alarm: beeping, twenty seconds to the panel by the front door (a red light on it)', f0.alarm === 'count' && f0.alarmT > 19 && /alarm/i.test(f0.big || '') && f0.led === 'ff2a1a', f0);
  const a0 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, C = window.__H[1], Pn = C.plan; window.__in(C, Pn.panel.use[0], Pn.panel.use[1], 0, -1);
    const pr = B.promptE(k => k), ok1 = B.interact(); return { pr, ok: ok1, mini: B.mini && B.mini.kind, phase: B.mini && B.mini.phase };
  });
  await step(0.9);
  await shot('alarm-panel');
  await step(2.2);
  const a1 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, C = window.__H[1], M = B.mini; if (!M) return { mini: false };
    const phase = M.phase, code = M.code.slice();
    for (const d of code) B.key('Digit' + d);
    return { phase, code: code.length, mini: !!B.mini, alarm: C.st.alarm, left: +C.st.alarmT.toFixed(1), led: B.room.led.material.color.getHexString(), heat: cb.Police.heatLevel, toast: window.__toasts.slice(-1)[0] };
  });
  ok('E at the panel: it flashes its code, you key it back in, the alarm\'s off (a green light), no police', /Alarm panel/.test(a0.pr || '') && a0.ok && a0.mini === 'pad' && a0.phase === 'show' && a1.phase === 'type' && a1.code === 4 && !a1.mini && a1.alarm === 'off' && a1.left > 0 && a1.led === '2aff5a' && a1.heat === 0 && /alarm's off/.test(a1.toast || ''), { a0, a1 });
  await ev(() => { const cb = window.__cb, B = cb.Burglary, C = window.__H[1]; B.out(C, C.plan.entries.find(e => e.kind === 'back')); });
  await step(0.3);
  // ---------- one that goes off: the siren, and the alarm company calls it in ----------
  await ev(() => { const cb = window.__cb; cb.Police.reset(); window.__at(window.__H[2], 'back'); });
  await step(0.3);
  const r0 = await ev(() => { const cb = window.__cb, B = cb.Burglary, C = window.__H[2]; B.interact(); cb.HUD.buy(cb.HUD.shopItems.find(i => i.id === 'force')); return { inside: B.inside, alarm: C.st.alarm }; });
  await step(21);
  const r1 = await ev(() => { const cb = window.__cb, C = window.__H[2]; return { alarm: C.st.alarm, ring: +C.st.ringT.toFixed(0), heat: cb.Police.heatLevel, face: cb.Police.knowFace, reported: C.st.reported, big: window.__bigs.slice(-1)[0], toasts: window.__toasts.slice(-4), led: C.ext && C.ext.led ? 1 : 0 }; });
  ok('not keyed in within twenty seconds: it goes off (the siren, the box flashing), the alarm company calls it in: two bars (they never saw your face)', r0.inside && r0.alarm === 'count' && r1.alarm === 'ring' && r1.ring > 40 && r1.heat >= 2 && !r1.face && r1.reported && /Alarm!/.test(r1.big || '') && r1.toasts.some(t => /alarm company/.test(t)), { r0, r1 });
  await ev(() => { const cb = window.__cb, B = cb.Burglary, C = window.__H[2]; B.out(C, C.plan.entries.find(e => e.kind === 'back')); cb.Police.reset(); });
  await step(0.3);
  // ---------- dawn: still inside at half past five, the house wakes up ----------
  await ev(() => { window.__at(window.__H[3], 'back'); });
  await step(0.3);
  await ev(() => { const cb = window.__cb; cb.Burglary.interact(); cb.HUD.buy(cb.HUD.shopItems.find(i => i.id === 'pick')); });
  await step(0.15);
  const n1 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, C = window.__H[3];
    const M = B.mini; if (M) for (let i = 0; i < M.pins; i++) { const Mq = B.mini; if (!Mq) break; Mq.pos = (Mq.zone[0] + Mq.zone[1]) / 2; B.key('Space'); }
    cb.Player.crouch = true;
    return { inside: B.inside, res: !!C.res };
  });
  await ev(() => { window.__cb.Time.hour = 5.55; });
  await step(0.6);
  const n2 = await ev(() => { const cb = window.__cb, B = cb.Burglary, C = window.__H[3], Rs = C.res; return { dawn: C.st.dawn, woke: C.st.woke, res: !!Rs, lights: C.st.lights, toast: window.__toasts.filter(t => /waking up/.test(t)).length, barks: cb.Brain.barkLog.map(b => b.text).slice(-2) }; });
  ok('half past five and still inside: the house wakes up anyway (lights on, someone up)', n1.inside && !n1.res && n2.dawn && n2.woke && n2.res && n2.lights === 1 && n2.toast >= 1, { n1, n2 });
  // (and this one keeps a gun in the nightstand: found, they come at you with it)
  await ev(() => { const cb = window.__cb, C = window.__H[3], p = C.res.p; cb.Player.crouch = false; cb.Player.place(p.x + Math.sin(p.h) * 2.4, p.z + Math.cos(p.h) * 2.4, p.h + Math.PI); cb.CameraRig.yaw = cb.Player.h + Math.PI; });
  await step(0.5);
  const g0 = await ev(() => { const cb = window.__cb, C = window.__H[3], Rs = C.res, p = Rs && Rs.p; return { mode: Rs && Rs.mode, gun: p && p.gunType, hostile: p && p.hostile, st: p && p.state, barks: cb.Brain.barkLog.map(b => b.text).slice(-2) }; });
  ok('a few of them are armed: found, they draw a gun on you ("Don\'t move! I have a gun!")', g0.mode === 'spotted' && g0.gun === 'pistol' && g0.hostile && g0.st === 'gunfight' && g0.barks.some(t => /gun|shoot/.test(t)), g0);
  await ev(() => { const cb = window.__cb, B = cb.Burglary, C = window.__H[3]; B.out(C, C.plan.entries.find(e => e.kind === 'back')); cb.Police.reset(); cb.Player.health = cb.Player.maxHealth || 100; });
  await step(0.3);
  // ---------- fencing: the pawn shop by day (the car outside), its door after hours ----------
  const f1 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, S = B.S(), Pl = cb.Player;
    cb.Save.d.day = (cb.Save.d.day || 0) + 1; cb.Time.hour = 12;
    const L = cb.Shops.list.filter(s => s.name === 'PAWN SHOP' && cb.Shops.open(s)).sort((a, b) => Math.hypot(a.door.x - Pl.x, a.door.z - Pl.z) - Math.hypot(b.door.x - Pl.x, b.door.z - Pl.z)), s = L[0];
    if (!s) return { shop: false };
    // the car at the curb outside, the goods in it; something hot in your pockets
    const v = window.__car, dx = s.door.x - s.inn.x, dz = s.door.z - s.inn.z, l = Math.hypot(dx, dz) || 1;
    v.x = s.door.x + dx / l * 5; v.z = s.door.z + dz / l * 5; v.vx = v.vz = 0;
    S.pockets.push({ kind: 'jewel', name: 'gold watch', v: 1000, bulk: 0, big: false, t: B.hours() - 1, from: 'Northridge' });
    for (const g of v.burg) g.t = B.hours() - 20;
    window.__pawn = s;
    Pl.place(s.inn.x, s.inn.z, s.face);
    return { shop: true, id: s.id, inCar: v.burg.length };
  });
  await step(2);
  const f2 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, s = window.__pawn, rec = cb.Interiors.built.get(s.id);
    const sp = rec && rec.spots.find(p => typeof p.text === 'function' && /Sell the house goods/.test(p.text()));
    if (!sp) return { spot: false, texts: rec ? rec.spots.map(p => typeof p.text === 'function' ? p.text() : p.text) : null };
    cb.Player.place(sp.x, sp.z, cb.Player.h);
    return { spot: true };
  });
  await step(0.4);
  const f3 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, S = B.S(), pr = cb.Interiors.prompt(k => k), ok1 = cb.Interiors.interact(), H = cb.HUD;
    const rows = (H.shopItems || []).map(i => [i.id, i.name, i.btnText]);
    const k = cb.Crim.fenceK(), hotW = S.pockets.find(g => g.name === 'gold watch'), carG = window.__car.burg[0];
    const want = { hot: Math.round(1000 * 0.3 * k / 5) * 5, cool: Math.round(carG.v * 0.45 * k / 5) * 5 };
    const got = { hot: B.offer(hotW, false), cool: B.offer(carG, false) };
    window.__f3 = { c0: cb.Save.d.cash, take0: S.take, all: B.offerAll(B.fenceable(), false) };
    return { pr, ok: ok1, rows, want, got, all: window.__f3.all };
  });
  await shot('pawn');
  Object.assign(f3, await ev(() => {
    const cb = window.__cb, B = cb.Burglary, S = B.S(), H = cb.HUD, F = window.__f3;
    H.buy(H.shopItems.find(i => i.id === 'burgAll'));
    return { paid: cb.Save.d.cash - F.c0, take: S.take - F.take0, left: B.fenceable().length, pockets: S.pockets.length, car: window.__car.burg.length, fenced: S.fenced };
  }));
  ok('the pawn shop by day: "Sell the house goods", what\'s on you and in the car outside, hot for less (30%) than cooled off (45%); sold, paid, the take counted', /Sell the house goods/.test(f3.pr || '') && f3.ok && f3.rows[0][0] === 'burgAll' && f3.rows.some(r => r[0] === 'burgOther') && f3.got.hot === f3.want.hot && f3.got.cool === f3.want.cool && f3.paid === f3.all && f3.all > 0 && f3.take === f3.all && f3.left === 0 && f3.car === 0 && f3.fenced >= f3.all, { f1, f2, f3 });
  await ev(() => { const cb = window.__cb; if (cb.HUD.shopOpen) cb.HUD.closeShop(); });
  const k0 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, S = B.S(), s = window.__pawn;
    cb.Time.hour = 23; window.__car.missionCar = false; window.__car.remove();
    S.pockets.push({ kind: 'laptop', name: 'laptop', v: 1000, bulk: 2, big: false, t: B.hours() - 30, from: 'Northridge' });
    const [x, z] = B.doorOut(s); cb.Player.place(x, z, Math.atan2(s.inn.x - x, s.inn.z - z));
    return { open: cb.Shops.open(s) };
  });
  await step(0.4);
  const k1 = await ev(() => {
    const cb = window.__cb, B = cb.Burglary, S = B.S(), g = S.pockets.find(q => q.name === 'laptop'), pr = B.promptE(k => k), ok1 = B.interact();
    const rows = (cb.HUD.shopItems || []).map(i => [i.id, i.btnText]), night = B.offer(g, true), day = B.offer(g, false), c0 = cb.Save.d.cash;
    cb.HUD.buy(cb.HUD.shopItems.find(i => i.id === 'burgOne'));
    return { pr, ok: ok1, rows, night, day, paid: cb.Save.d.cash - c0, left: S.pockets.length };
  });
  ok('after hours: knock at the pawn shop\'s door, he buys for less (four fifths of the day price)', !k0.open && /Knock at the pawn shop/.test(k1.pr || '') && k1.ok && k1.rows.length >= 1 && k1.night < k1.day && Math.abs(k1.night - k1.day * 0.8) <= 5 && k1.paid === k1.night && k1.left === 0, { k0, k1 });
  await ev(() => { const cb = window.__cb; if (cb.HUD.shopOpen) cb.HUD.closeShop(); });
  // ---------- the stats, and by day again ----------
  const z0 = await ev(() => { const cb = window.__cb, S = cb.Burglary.S(); return { houses: S.houses, take: S.take, best: S.best, fenced: S.fenced, saved: !!cb.Save.d.burglary }; });
  ok('kept in the save: houses done, the take, the best haul', z0.saved && z0.houses >= 1 && z0.take > 0 && z0.best > 0 && z0.fenced > 0, z0);
  await ev(() => { window.__cb.Time.hour = 13; });
  await step(0.6);
  const z1 = await ev(() => { const cb = window.__cb, B = cb.Burglary; return { cands: B.cands.length, blips: B.blips().filter(b => b.house).length, inside: B.inside }; });
  ok('morning: no house worth a look any more', z1.cands === 0 && z1.blips === 0 && !z1.inside, z1);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
