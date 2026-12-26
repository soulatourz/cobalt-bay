// ---------- V67: co-op (playing together in one city through the page's room) ----------
// node test/play.mjs coop   (the harness puts a stand-in for the live connection in the page: test/mockclaude.js)
// A pretend friend, Andrea, is put in the room and moved about frame by frame as her own game would report her: she
// walks up the sidewalk, gets in her car, drives, honks, shoots, gives you a ride, rides with you, sets the clock and
// the weather, and leaves. What's checked is what this game makes of it.
export async function coop({ ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    if (cb.Missions.autoT && cb.Missions.autoT !== true) clearTimeout(cb.Missions.autoT);
    cb.Missions.autoT = true;
    cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Save.d.settings.tips = false;
    // (drawn at the newest state, no delay: the steps here are the friend's own)
    cb.COOP.delay = 0; cb.COOP.extra = 2000;
    // counting what's played for her
    window.__heard = { horn: 0, gun: [], muzzle: 0 };
    const h0 = cb.Audio.horn.bind(cb.Audio); cb.Audio.horn = (x, z, d) => { window.__heard.horn++; return h0(x, z, d); };
    const g0 = cb.Audio.gunshot.bind(cb.Audio); cb.Audio.gunshot = (k, x, z, m) => { window.__heard.gun.push(k); return g0(k, x, z, m); };
    const f0 = cb.FX.muzzle.bind(cb.FX); cb.FX.muzzle = (...a) => { window.__heard.muzzle++; return f0(...a); };
    // Andrea, as her own game would put her in the room: her presence, sent 15 times a second while she moves
    const P = cb.Player;
    window.__fr = {
      seq: 0, since: Date.now() - 600000, st: 'foot', x: P.x + 22, y: P.y, z: P.z, h: -Math.PI / 2, sp: 0, hn: 0, sh: 0, sw: null, sa: null, rd: null,
      hr: 13, wx: 'clear', ts: 0, hl: 0, car: null, path: null, sendT: 0,
      look: Object.assign({}, cb.Player.look, { fem: true, shirt: '#2f6fd6', pants: '#1c1e21', hairStyle: 'long', skin: '#8d5a3b', beard: false }),
      push() {
        const r2 = n => Math.round(n * 100) / 100;
        const o = { v: 1, s: ++this.seq, t: Math.round(performance.now()), since: this.since, st: this.st, p: [r2(this.x), r2(this.y), r2(this.z), r2(this.h)], sp: this.sp, hl: this.hl, hn: this.hn, sh: this.sh, rd: this.rd, hr: this.hr, ts: this.ts, wx: this.wx, nm: 'Andrea', lk: this.look, car: this.car ? Object.assign({}, this.car, { p: [r2(this.car.x), r2(this.car.y), r2(this.car.z), r2(this.car.h)] }) : null };
        if (this.sa) { o.sw = this.sw; o.sa = this.sa; }
        window.__mockRoom.addPeer('f1', o, { by: 'u_andrea', name: 'Andrea' });
      },
      // each frame: along her path (on foot, or her car with her in it), and her presence out every 1/15 s
      tick(dt) {
        const pa = this.path;
        if (pa && pa.i < pa.pts.length) {
          const t = pa.pts[pa.i], dx = t[0] - this.x, dz = t[1] - this.z, d = Math.hypot(dx, dz), step = pa.sp * dt;
          if (d <= step) { this.x = t[0]; this.z = t[1]; pa.i++; } else { this.x += dx / d * step; this.z += dz / d * step; this.h = Math.atan2(dx, dz); }
          this.sp = pa.sp;
          if (this.car && this.car.in) { this.car.x = this.x; this.car.z = this.z; this.car.h = this.h; this.car.y = cb.groundHeight(this.x, this.z); }
        } else this.sp = 0;
        this.y = this.car && this.car.in ? this.car.y : cb.groundHeight(this.x, this.z);
        this.sendT -= dt;
        if (this.sendT <= 0) { this.sendT = 1 / 15; this.push(); }
      },
    };
    const fr0 = cb.Game.frame;
    cb.Game.frame = function (dt) { if (window.__fr && window.__fr.on) window.__fr.tick(dt); return fr0.call(this, dt); };
  });
  const coop = () => ev(() => {
    const cb = window.__cb, C = cb.Coop, R = C.peers.get('f1'), P = cb.Player;
    const tag = [...document.querySelectorAll('.coopTag')].find(e => !e.hidden);
    return {
      on: C.on, n: C.peers.size, name: R ? C.label(R) : null, st: R && R.cur && R.cur.st,
      ped: R && R.ped && !R.ped.removed ? { x: +R.ped.x.toFixed(2), z: +R.ped.z.toFixed(2), gs: +R.ped.gs.toFixed(2), fem: !!R.ped.look.fem, shirt: R.ped.look.shirt, state: R.ped.state } : null,
      car: R && R.car && !R.car.removed ? { ty: R.car.type, color: R.car.color, x: +R.car.x.toFixed(2), z: +R.car.z.toFixed(2), drv: R.car.driver, hide: R.car.hideDriver, remote: !!R.car.remote, pax: !!R.car.paxLook } : null,
      fr: { x: +window.__fr.x.toFixed(2), z: +window.__fr.z.toFixed(2) },
      tag: tag ? tag.textContent : null, me: { x: +P.x.toFixed(2), z: +P.z.toFixed(2), st: P.state, car: !!P.vehicle },
    };
  });

  // ===== A. in the room: what this game sends =====
  await step(1);
  const sent = await ev(() => { const m = window.__mockRoom.mine; return { on: window.__cb.Coop.on, v: m.v, st: m.st, p: m.p, lk: !!m.lk, size: JSON.stringify(m).length, sends: window.__mockRoom.sends.n }; });
  ok('connected: this game sends where you are and how you look, well inside the 4 KiB a presence may be', sent.on && sent.v === 1 && sent.st === 'foot' && Array.isArray(sent.p) && sent.lk && sent.size < 2600 && sent.sends >= 10, sent);

  // ===== B. Andrea turns up and walks over =====
  await ev(() => { const F = window.__fr; F.on = true; F.path = { pts: [[F.x - 18, F.z]], i: 0, sp: 1.5 }; F.push(); });
  await step(0.5);
  const b0 = await coop();
  const toasts = await ev(() => [...document.querySelectorAll('#toasts > *')].map(e => e.textContent).join(' | '));
  ok('she turns up: her name, a toast saying so, and her in the street (her own look: a woman in a blue shirt)', b0.n === 1 && b0.name === 'Andrea' && /Andrea is in the city/.test(toasts) && b0.ped && b0.ped.fem && b0.ped.shirt === '#2f6fd6' && b0.ped.state === 'remote', { b0, toasts });
  await step(3);
  const b1 = await coop();
  ok('she walks up the sidewalk where her game says she is (within half a metre), on her legs, not gliding', b1.ped && Math.hypot(b1.ped.x - b1.fr.x, b1.ped.z - b1.fr.z) < 0.5 && b1.fr.x < b0.fr.x - 3, b1);
  const gait = await ev(() => { const R = window.__cb.Coop.peers.get('f1'); return R && R.ped ? +R.ped.gs.toFixed(2) : null; });
  await ev(() => { const cb = window.__cb, P = cb.Player, F = window.__fr; cb.CameraRig.yaw = Math.atan2(F.x - P.x, F.z - P.z) + Math.PI + 0.25; cb.CameraRig.pitch = 0.12; });
  await step(0.3);
  const b2 = await coop();
  ok('her name over her head', b2.tag && /Andrea/.test(b2.tag), { tag: b2.tag, gait });
  await shot('andrea-walking');
  // the minimap: her mark, with her initial
  const mm = await ev(() => {
    const cb = window.__cb, out = [];
    const g = { beginPath() {}, arc() {}, fill() {}, stroke() {}, fillText(t) { out.push(t); }, strokeText() {}, set fillStyle(v) {}, set strokeStyle(v) {}, set lineWidth(v) {}, set font(v) {}, set textAlign(v) {}, set textBaseline(v) {} };
    cb.Coop.drawMM(g, (x, z) => [60 + (x - cb.Player.x), 60 + (z - cb.Player.z)], 60);
    const out2 = []; const g2 = Object.assign({}, g, { fillText(t) { out2.push(t); } });
    cb.Coop.drawMap(g2, (x, z) => [x, z]);
    return { mm: out, map: out2 };
  });
  ok('on the minimap (her initial) and on the map (her name)', mm.mm.includes('A') && mm.map.includes('Andrea'), mm);

  // ===== C. her car: she gets in and drives off; the horn =====
  await ev(() => { const F = window.__fr; F.path = null; F.car = { ty: 'sports', c: '#c0392b', x: F.x + 1.5, y: F.y, z: F.z - 4.2, h: -Math.PI / 2, st: 0, in: 0, sir: 0, px: 0 }; });
  await step(1);
  const c0 = await coop();
  ok('her car where she left it: her model and her colour, parked, nobody at the wheel', c0.car && c0.car.ty === 'sports' && c0.car.color === '#c0392b' && c0.car.remote && c0.car.hide && c0.ped, c0);
  await ev(() => { const F = window.__fr; F.st = 'car'; F.car.in = 1; F.x = F.car.x; F.z = F.car.z; F.path = { pts: [[F.x - 60, F.z]], i: 0, sp: 9 }; });
  await step(2);
  const c1 = await coop();
  ok('in it and driving: off her feet and at the wheel, the car where her game says (within a metre)', c1.car && !c1.ped && c1.car.drv === 'npc' && !c1.car.hide && Math.hypot(c1.car.x - c1.fr.x, c1.car.z - c1.fr.z) < 1 && c1.st === 'car', c1);
  await ev(() => { window.__fr.hn = 1; });
  await step(1.2);
  await ev(() => { window.__fr.hn = 0; });
  const horns = await ev(() => window.__heard.horn);
  ok('her horn, heard here while she holds it', horns >= 2, { horns });

  // ===== D. a ride with her: she pulls up beside you, F, along with her, E to get out =====
  // (nothing else parked right by you, so the nearest car is hers)
  await ev(() => { const cb = window.__cb, P = cb.Player; for (const o of [...cb.Vehicles.list]) if (!o.remote && !o.isPlayer && Math.hypot(o.x - P.x, o.z - P.z) < 12) o.remove(); });
  await ev(() => { const cb = window.__cb, P = cb.Player, F = window.__fr; F.path = null; F.x = P.x + 2.8; F.z = P.z - 3.6; F.car.x = F.x; F.car.z = F.z; F.car.h = -Math.PI / 2; F.h = F.car.h; F.car.y = cb.groundHeight(F.x, F.z); });
  await step(0.6);
  const pr = await ev(() => document.getElementById('prompt') ? document.getElementById('prompt').textContent : '');
  ok('beside her car: F to ride with her', /Ride with Andrea/.test(pr), { prompt: pr });
  await press('KeyF');
  await step(0.6);
  const d0 = await ev(() => { const cb = window.__cb, C = cb.Coop, m = window.__mockRoom.mine; return { ride: !!C.ride, act: !!(cb.Player.state === 'act'), st: m.st, rd: m.rd, pax: !!(C.ride && C.ride.v.paxLook === cb.Player.look) }; });
  ok('riding: you in her passenger seat, and your game tells hers so (riding, with her)', d0.ride && d0.act && d0.st === 'ride' && d0.rd === 'f1' && d0.pax, d0);
  await ev(() => { const F = window.__fr; F.path = { pts: [[F.x - 70, F.z]], i: 0, sp: 10 }; });
  await step(3);
  const d1 = await coop();
  ok('and along with her: you go where her car goes', d1.car && Math.hypot(d1.me.x - d1.car.x, d1.me.z - d1.car.z) < 3, d1);
  await shot('riding-with-andrea');
  await ev(() => { window.__fr.path = null; });
  await step(0.5);
  await press('KeyE');
  await step(1);
  const d2 = await coop();
  const d2m = await ev(() => ({ st: window.__mockRoom.mine.st, ride: !!window.__cb.Coop.ride, pax: (() => { const R = window.__cb.Coop.peers.get('f1'); return R && R.car ? !!R.car.paxLook : null; })() }));
  ok('E: out on the passenger side, on your feet, the seat empty again', !d2m.ride && d2.me.st === 'foot' && d2m.st === 'foot' && d2m.pax === false && d2.car && Math.hypot(d2.me.x - d2.car.x, d2.me.z - d2.car.z) < 4, { d2, d2m });

  // ===== E. her riding with you: in your car, she says she's riding with you: in your passenger seat =====
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sedan', P.x + 3, P.z + 6, Math.PI / 2); cb.Game.enterVehicle(v); window.__myCar = v; });
  await step(1);
  await ev(() => { const F = window.__fr; F.st = 'ride'; F.rd = window.__mockRoom.myLabel; F.car.in = 0; });
  await step(0.6);
  const e0 = await ev(() => { const v = window.__myCar, R = window.__cb.Coop.peers.get('f1'); return { pax: v.paxLook === (R && R.look), ped: !!(R && R.ped), px: window.__mockRoom.mine.car && window.__mockRoom.mine.car.px }; });
  ok('her riding with you: in your passenger seat (her look), not on the street, and your car tells hers the seat is taken', e0.pax && !e0.ped && e0.px === 1, e0);
  await shot('andrea-riding-with-you');
  await ev(() => { const F = window.__fr; F.st = 'foot'; F.rd = null; F.x = window.__myCar.x - 3; F.z = window.__myCar.z; });
  await step(0.6);
  const e1 = await ev(() => { const v = window.__myCar, R = window.__cb.Coop.peers.get('f1'); return { pax: !!v.paxLook, ped: !!(R && R.ped) }; });
  ok('she gets out: the seat empty, her on the street again', !e1.pax && e1.ped, e1);
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); });
  await step(1);

  // ===== F. her shots: heard and seen where she fired =====
  await ev(() => { const F = window.__fr; F.sw = 'pistol'; F.sa = [F.x, F.y + 1.4, F.z, F.x + 10, F.y + 1.2, F.z + 2]; F.sh += 2; });
  await step(0.8);
  const f0 = await ev(() => ({ gun: window.__heard.gun.slice(), muzzle: window.__heard.muzzle }));
  ok('her gunshots: the bang and the flash, twice', f0.gun.filter(k => k === 'pistol').length === 2 && f0.muzzle >= 2, f0);

  // ===== G. untouchable here =====
  const g0 = await ev(() => { const R = window.__cb.Coop.peers.get('f1'); const p = R.ped; const before = { x: p.x, z: p.z, rag: p.rag, hp: p.hp }; p.knock(8, 0, 4, true); p.shot(200, 'head'); return { before, rag: p.rag, hp: p.hp, dead: p.dead }; });
  ok('she can\'t be knocked down or shot here (it would only be in your game)', !g0.rag && !g0.dead && g0.hp === g0.before.hp, g0);

  // ===== H. finding her: the phone, the GPS, going to her =====
  await ev(() => { const F = window.__fr; F.x += 120; F.z += 80; F.car = null; F.path = null; });
  await step(0.5);
  const h0 = await ev(() => { const cb = window.__cb, D = cb.Dating; D.openPhone(); const rows = [...document.querySelectorAll('#phScreen .phRow')].map(b => b.textContent); return rows; });
  ok('the phone has her: Friends here (1)', h0.some(t => /Friends here \(1\)/.test(t)), h0);
  const h1 = await ev(() => { const cb = window.__cb, D = cb.Dating; D.ph.view = 'coop'; D.renderPhone(); return [...document.querySelectorAll('#phScreen .phRow')].map(b => b.textContent); });
  ok('under Friends: go to her, the GPS to her, the clock and weather', h1.some(t => /Go to Andrea/.test(t)) && h1.some(t => /GPS to Andrea/.test(t)) && h1.some(t => /Clock and weather/.test(t)), h1);
  await ev(() => { const cb = window.__cb, R = cb.Coop.peers.get('f1'); cb.Coop.setFollow(R); cb.Dating.closePhone(); });
  await step(0.5);
  const wp0 = await ev(() => ({ ...window.__cb.Game.waypoint }));
  await ev(() => { const F = window.__fr; F.x += 30; });
  await step(1.5);
  const wp1 = await ev(() => ({ ...window.__cb.Game.waypoint, fx: window.__fr.x }));
  ok('the GPS to her, and it follows her as she moves', wp0.coop === 'f1' && wp0.name === 'Andrea' && Math.abs(wp1.x - wp1.fx) < 1.5 && wp1.x > wp0.x + 20, { wp0, wp1 });
  await ev(() => { const cb = window.__cb; cb.Coop.goTo(cb.Coop.peers.get('f1')); });
  await step(1.2);
  const h2 = await coop();
  ok('go to her: a moment\'s dark and you\'re beside her', Math.hypot(h2.me.x - h2.fr.x, h2.me.z - h2.fr.z) < 4.5 && h2.me.st === 'foot', h2);

  // ===== I. the clock and the weather: hers (she was here first) =====
  await ev(() => { const F = window.__fr; F.hr = 21.5; F.wx = 'rain'; });
  await step(1);
  const i0 = await ev(() => ({ hr: +window.__cb.Time.hour.toFixed(2), wx: window.__cb.Weather.kind, host: window.__cb.Coop.host && window.__cb.Coop.host.peer }));
  ok('her clock and her weather: half past nine at night, raining', i0.host === 'f1' && Math.abs(i0.hr - 21.5) < 0.05 && i0.wx === 'rain', i0);
  await shot('night-in-the-rain-with-andrea');
  await ev(() => { const cb = window.__cb; cb.Coop.shareSky = false; window.__fr.hr = 9; });
  await step(1);
  const i1 = await ev(() => ({ hr: +window.__cb.Time.hour.toFixed(2) }));
  ok('your own clock again when you turn that off on the phone', Math.abs(i1.hr - 21.5) < 0.05, i1);
  await ev(() => { window.__cb.Coop.shareSky = true; window.__fr.hr = 13; window.__fr.wx = 'clear'; });
  await step(1);

  // ===== J. nonsense in the room: nothing breaks =====
  const j0 = await ev(() => {
    const cb = window.__cb;
    try {
      window.__mockRoom.addPeer('x1', { v: 1, s: 1, t: 'soon', since: -5, st: '<b>hi</b>', p: [1e12, NaN, -1e12, 'x'], nm: '<img src=x onerror=alert(1)>Mallory', lk: { fem: 'yes', shirt: '<script>', height: 99, face: ['a', 1], hairStyle: 'spikyNonsense', skin: '#123456' }, car: { ty: 'spaceship', c: 'red', p: [0, 0, 0, 0] }, hr: 99, wx: 'lava', sh: 'many' }, { by: 'u_x1', name: '' });
      for (let i = 0; i < 30; i++) cb.Game.frame(1 / 30);
      const R = cb.Coop.peers.get('x1');
      const tag = [...document.querySelectorAll('.coopTag')].map(e => e.innerHTML).join('');
      return { ok: true, peer: !!R, car: !!(R && R.car), x: R && R.cur && R.cur.x, z: R && R.cur && R.cur.z, name: R && cb.Coop.label(R), html: /<img|<script/.test(tag), hour: cb.Time.hour, hair: R && R.look && R.look.hairStyle, skin: R && R.look && R.look.skin, shirt: R && R.look && R.look.shirt, height: R && R.look && R.look.height };
    } catch (e) { return { ok: false, err: e.message }; }
  });
  ok('someone sending nonsense: no crash, no car of a type that doesn\'t exist, numbers kept on the map, the name only ever text', j0.ok && j0.peer && !j0.car && j0.x <= 2880 + 1200 && j0.z >= -600 && !j0.html && j0.hair !== 'spikyNonsense' && j0.skin === '#123456' && j0.shirt !== '<script>' && j0.height <= 1.4, j0);
  await ev(() => window.__mockRoom.removePeer('x1'));
  // (names every object has, like 'constructor', for a car, the weather and a gun: looked up among this game's own only)
  const j1 = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    try {
      const base = { v: 1, t: performance.now(), since: Date.now() + 60000, st: 'car', p: [P.x + 30, P.y, P.z + 30, 0], nm: 'Proto', car: { ty: 'constructor', c: '#ff0000', p: [P.x + 30, P.y, P.z + 30, 0], in: 1 }, wx: 'constructor', hr: 12 };
      window.__mockRoom.addPeer('x2', Object.assign({ s: 1, sh: 0 }, base), { by: 'u_x2', name: '' });
      for (let i = 0; i < 5; i++) cb.Game.frame(1 / 30);
      window.__mockRoom.addPeer('x2', Object.assign({ s: 2, sh: 2, sw: 'constructor', sa: [P.x + 30, P.y + 1.2, P.z + 30, P.x + 40, P.y + 1, P.z + 40] }, base), { by: 'u_x2', name: '' });
      for (let i = 0; i < 30; i++) cb.Game.frame(1 / 30);
      const R = cb.Coop.peers.get('x2');
      return { ok: true, peer: !!R, car: !!(R && R.car), wx: R ? R.wx : 'no peer', sky: cb.Weather.kind };
    } catch (e) { return { ok: false, err: e.message, at: (e.stack || '').split('\n').slice(0, 3).join(' | ') }; }
  });
  ok('names every object has (\'constructor\') for a car, the weather or a gun: nothing made of them, no crash', j1.ok && j1.peer && !j1.car && j1.wx === null && j1.sky !== 'constructor', j1);
  await ev(() => window.__mockRoom.removePeer('x2'));

  // ===== L. the round trip: what this game sends, read back as a friend's (10 m to the side, so they don't touch) =====
  await ev(() => {
    const cb = window.__cb, P = cb.Player;
    window.__fr.on = false;
    window.__loop = true;
    const f0 = cb.Game.frame;
    cb.Game.frame = function (dt) {
      const r = f0.call(this, dt);
      if (window.__loop) {
        const m = JSON.parse(JSON.stringify(window.__mockRoom.mine));
        if (m.p) m.p[0] += 10;
        if (m.car && m.car.p) m.car.p[0] += 10;
        m.since = Date.now() + 1000;
        window.__mockRoom.addPeer('loop', m, { by: 'u_echo', name: 'Echo' });
      }
      return r;
    };
    if (P.vehicle) cb.Game.exitVehicle(true);
    P.h = 0; cb.CameraRig.yaw = Math.PI;
  });
  await step(2, ['KeyW']);
  await step(0.3);
  const l0 = await ev(() => { const cb = window.__cb, P = cb.Player, R = cb.Coop.peers.get('loop'); return { me: [+P.x.toFixed(2), +P.z.toFixed(2)], echo: R && R.ped ? [+R.ped.x.toFixed(2), +R.ped.z.toFixed(2)] : null, look: R && R.ped ? R.ped.look.shirt === P.look.shirt && R.ped.look.skin === P.look.skin : false, name: R && cb.Coop.label(R) }; });
  ok('round trip on foot: what this game sends puts you, in your own clothes, where you are (10 m over)', l0.echo && Math.abs(l0.echo[0] - (l0.me[0] + 10)) < 1 && Math.abs(l0.echo[1] - l0.me[1]) < 1 && l0.look && l0.name === 'Echo', l0);
  await ev(() => { const cb = window.__cb, P = cb.Player; for (const o of [...cb.Vehicles.list]) if (!o.remote && !o.isPlayer && Math.hypot(o.x - P.x, o.z - P.z) < 25) o.remove(); const v = cb.Vehicles.spawn('muscle', P.x, P.z, P.h, { color: '#1d4f9c' }); cb.Game.enterVehicle(v); window.__echoCar = v; });
  await step(1);
  await step(2, ['KeyW']);
  await step(0.3);
  const l1 = await ev(() => { const cb = window.__cb, v = window.__echoCar, R = cb.Coop.peers.get('loop'); return { mine: [+v.x.toFixed(2), +v.z.toFixed(2), v.type, v.color, +(v.speed * 3.6).toFixed(0)], echo: R && R.car ? [+R.car.x.toFixed(2), +R.car.z.toFixed(2), R.car.type, R.car.color, R.car.driver] : null, ped: !!(R && R.ped) }; });
  ok('round trip in a car: your car, same model and colour, driven, where yours is (10 m over), and you off the street', l1.echo && l1.echo[2] === 'muscle' && l1.echo[3] === '#1d4f9c' && l1.echo[4] === 'npc' && Math.abs(l1.echo[0] - (l1.mine[0] + 10)) < 2.5 && Math.abs(l1.echo[1] - l1.mine[1]) < 2.5 && !l1.ped, l1);
  await ev(() => { window.__loop = false; window.__mockRoom.removePeer('loop'); const cb = window.__cb; if (cb.Player.vehicle) cb.Game.exitVehicle(true); });
  await step(0.5);

  // ===== K. she leaves =====
  await ev(() => { window.__fr.on = false; window.__mockRoom.removePeer('f1'); });
  await step(0.6);
  const k0 = await ev(() => { const cb = window.__cb; return { n: cb.Coop.peers.size, remote: cb.Peds.list.filter(p => p.remote).length, cars: cb.Vehicles.list.filter(v => v.remote).length, toasts: [...document.querySelectorAll('#toasts > *')].map(e => e.textContent).join(' | ') }; });
  ok('she leaves: gone from the street and the map, and a toast says so', k0.n === 0 && k0.remote === 0 && k0.cars === 0 && /Andrea has left/.test(k0.toasts), k0);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}

// node test/play.mjs coopprobe   (a look at what the player's state is made of, for the presence's size)
export async function coopprobe({ ev, step }) {
  await step(1);
  const r = await ev(() => {
    const cb = window.__cb, P = cb.Player, L = P.look, js = JSON.stringify(L);
    const sizes = {}; for (const k in L) sizes[k] = JSON.stringify(L[k] === undefined ? null : L[k]).length;
    return { lookLen: js.length, keys: Object.keys(L), sizes, sample: js.slice(0, 600), coop: cb.Coop && cb.Coop.on, mine: window.__mockRoom && window.__mockRoom.mine };
  });
  console.log('PROBE', JSON.stringify(r));
}
