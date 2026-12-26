// ============================================================
// V68: street race nights. After dark, in the new half of the city, drivers meet on a street they've taken over:
// tuned cars parked along the curbs, people standing about and dancing, someone running the races. Pull up in a car
// and you can race them through the streets for money (everyone's buy-in, less the house's cut, to the winner), or,
// once they know you, for each other's cars. The race is on the city's own streets: the traffic, the lights and,
// sometimes, the police. The time trials in the old city (10_missions.js, City.races) are still there as they were.
// ============================================================
const SRACE = {
  // when there are meets: from nine at night till half past four in the morning
  night0: 21, night1: 4.5,
  // set up within this of you, taken down beyond it (and not where you can see it happen)
  load: 260, unload: 360,
  // the buy-in, by how well they know you (Save.d.sr.rep), and what the cars are like at that level
  stakes: [500, 1500, 5000, 15000],
  rep: [0, 2, 5, 10],
  cars: [['sedan', 'muscle', 'sports', 'ssedan'], ['muscle', 'sports', 'ssedan', 'coupe'], ['sports', 'coupe', 'super', 'ssedan'], ['super', 'hyper', 'ombra', 'orafo']],
  cut: 0.1,                 // the house's cut of the pot
  len: [1400, 1800, 2300, 2800],   // how long a course is, by level (metres)
};
const SR_HOSTS = { foundry: 'Rae', keel: 'Tomás', port: 'Dmitri' };
const SR_NAMES = ['Jax', 'Marisol', 'Dev', 'Kenji', 'Lana', 'Rocco', 'Zara', 'Theo', 'Vic', 'Imani', 'Bo', 'Sasha', 'Nico', 'Paz', 'Reza', 'Gia'];

const StreetRace = {
  meets: [], cur: null, near: null,
  init() {
    // the freeway's columns (each pier's one or two), which a car taking a corner wide can find: no turn at a crossing
    // with one near it, and the others steer round them
    this.cols = [];
    if (typeof Decks !== 'undefined') for (const q of Decks.piers) for (const sd of (q.half ? [-1, 1] : [0])) this.cols.push({ x: q.x + q.ax * q.half * sd, z: q.z + q.az * q.half * sd, r: (q.r || 1) + 0.4 });
    // three meets, each on a straight street in the new half of the city, chosen the same way every time: among
    // Foundry Row's warehouses, by the Keel Yards' slipways and up Port Avenue
    const areas = [['foundry', 'Foundry Row', 28, 31, 5, 17], ['keel', 'Keel Yards', 18, 20, 18, 22], ['port', 'Port Avenue', 32, 33, 6, 18]];
    for (const [id, name, i0, i1, j0, j1] of areas) {
      const m = this.findMeet(i0, i1, j0, j1);
      if (m) this.meets.push(Object.assign(m, { id, name, host: SR_HOSTS[id], built: false, cars: [], peds: [] }));
    }
  },
  // a crossing with a straight run of three blocks or more ahead of it, on land, not the edge of the map
  findMeet(i0, i1, j0, j1) {
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (!nodeValid(i, j)) continue;
      for (const [di, dj] of NODE_DIRS) {
        let ok = true;
        for (let k = 0; k < 3 && ok; k++) ok = streetTo(i + di * k, j + dj * k, di, dj);
        if (!ok) continue;
        const sx = i * P, sz = j * P, h = headingTo(di, dj);
        return { node: [i, j], d: [di, dj], sx, sz, h, rx: -dj, rz: di };
      }
    }
    return null;
  },
  colNear(x, z, r) { for (const c of this.cols) if (d2(x, z, c.x, c.z) < r * r) return true; return false; },
  // a column in the way ahead (along fx, fz within reach, inside the car's width plus a margin): its side, or 0
  colAhead(v, fx, fz, reach) {
    const rx = -fz, rz = fx, hw = v.t.Wd / 2 + 0.35;
    for (const c of this.cols) {
      const dx = c.x - v.x, dz = c.z - v.z, a = dx * fx + dz * fz;
      if (a < 1 || a > reach) continue;
      const lat = dx * rx + dz * rz;
      if (Math.abs(lat) < hw + c.r) return { d: a, side: Math.sign(lat) || 1, lat };
    }
    return null;
  },
  // a point along the meet's street: u metres on from its crossing, lat to the right
  at(m, u, lat) { return { x: m.sx + m.d[0] * u + m.rx * lat, z: m.sz + m.d[1] * u + m.rz * lat }; },
  isNight() { const h = Time.hour; return h >= SRACE.night0 || h < SRACE.night1; },
  sr() { return Save.d.sr || (Save.d.sr = { rep: 0, wins: 0, races: 0, earned: 0, slips: 0 }); },
  level() { const r = this.sr().rep; let L = 0; for (let k = 0; k < SRACE.rep.length; k++) if (r >= SRACE.rep[k]) L = k; return L; },
  // tonight's offer at a meet: a race for the pot, or, once they know you (two wins), now and then pink slips
  offer(m) {
    const L = this.level(), S = this.sr();
    const seed = (Save.d.day * 7 + m.id.length * 13 + (Time.hour < 12 ? -1 : 0)) % 3;
    const slip = S.wins >= 2 && seed === 0;
    return { level: L, stake: SRACE.stakes[L], slip, n: slip ? 1 : 3 };
  },
  // ---------- the meet: built when you're near at night, taken down when you're gone or it's day ----------
  build(m) {
    m.built = true;
    const L = this.level(), types = SRACE.cars[Math.min(3, L + 1)] || SRACE.cars[L];
    // the cars along both curbs, nose to tail, some with their lights on
    const spots = [[12, 5.3, 0], [21, 5.3, 0], [62, 5.3, Math.PI], [71, 5.3, Math.PI], [14, -5.3, Math.PI], [66, -5.3, 0]];
    for (const [u, lat, turn] of spots) {
      const p = this.at(m, u, lat);
      const v = Vehicles.spawn(pick(types), p.x, p.z, m.h + turn, { parked: true });
      v.missionCar = true; v.alarm = false; v.srMeet = m.id;
      Mods.apply(v, this.kit(v));
      v.lightsOn = Math.random() < 0.6;
      m.cars.push(v);
      // its driver, beside it
      const q = this.at(m, u + rand(-1.5, 1.5), lat + Math.sign(lat) * 2.6);
      const d = Peds.spawnAt(q.x, q.z, { state: 'stand', tag: 'srace', noMind: true, h: m.h + (lat > 0 ? -Math.PI / 2 : Math.PI / 2) });
      d.standH = d.h; d.srName = pick(SR_NAMES);
      m.peds.push(d);
    }
    // the crowd, on both sidewalks between the cars, facing the street; some dance to whatever's playing
    const n = 12 + Math.floor(Math.random() * 6);
    for (let k = 0; k < n; k++) {
      const side = k % 2 ? 1 : -1, u = rand(24, 58), p = this.at(m, u, side * rand(8.2, 10.2));
      const g = Peds.spawnAt(p.x, p.z, { state: 'party', tag: 'srace', noMind: true, h: m.h - side * Math.PI / 2 });
      g.partyH = m.h - side * Math.PI / 2 + rand(-0.5, 0.5); g.dancer = Math.random() < 0.4; g.srCrowd = true;
      m.peds.push(g);
    }
    // the one who runs it, on the curb where you pull up
    const hp = this.at(m, 30, 8.4);
    m.hostPed = Peds.spawnAt(hp.x, hp.z, { state: 'stand', tag: 'srace', noMind: true, h: m.h - Math.PI / 2 });
    m.hostPed.standH = m.h - Math.PI / 2;
    m.peds.push(m.hostPed);
    const mk = this.at(m, 30, LANE + 0.6);
    m.mark = mk;
    Markers.add('srace-' + m.id, mk.x, mk.z, 0xff3d7f, 3.2, 2.4);
  },
  unbuild(m) {
    m.built = false;
    for (const v of m.cars) if (!v.removed && !v.isPlayer && !v.srRacer && !v.srWon) v.remove();
    for (const p of m.peds) if (!p.removed) p.remove();
    m.cars = []; m.peds = []; m.hostPed = null;
    Markers.remove('srace-' + m.id);
  },
  // a street racer's look: a colour and finish, stripes or a number, a wing, a lower stance, sometimes underglow
  kit(v) {
    const CS = carSurf(v.type), opt = key => { const B = MOD_BODY[key]; return B ? pick(B.opts.filter(o => !o.ok || o.ok(CS))).id : 'stock'; };
    const mods = {
      paint: pick(MOD_COLORS)[1], finish: pick(['gloss', 'metallic', 'candy', 'pearl', 'matte', 'satin', 'flake']),
      livery: pick(['none', 'twin', 'offset', 'number', 'checker', 'shoulder', 'rocker', 'flames']), num: 1 + Math.floor(Math.random() * 98),
      paint2: pick(MOD_COLORS)[1], spoiler: opt('spoiler'), front: opt('front'), skirts: opt('skirts'),
      rim: pick(MOD_RIMS).id, stance: pick([0, 1, 2, 2, 3]), tint: 1 + Math.floor(Math.random() * 2),
      engine: 1 + Math.floor(Math.random() * 3), trans: 1 + Math.floor(Math.random() * 2), susp: 1 + Math.floor(Math.random() * 2),
    };
    if (Math.random() < 0.45) mods.neon = pick(MOD_NEON.slice(1))[1];
    return mods;
  },
  // ---------- per frame (the meets; the race itself runs as a job: update2) ----------
  update(dt) {
    if (!this.meets.length) return;
    const night = this.isNight(), racing = !!this.cur;
    this.near = null;
    // the music at a meet: someone's car stereo, the house party's groove (13_audio.js), loud near it
    let lvl = 0;
    for (const m of this.meets) if (m.built) { const d = Math.sqrt(d2(Player.x, Player.z, m.sx + m.d[0] * 40, m.sz + m.d[1] * 40)); lvl = Math.max(lvl, clamp(1 - (d - 25) / 110, 0, 1) * 0.8); }
    if (lvl > 0) { Audio.partyOn = true; Audio.partyLevel = lvl; this.music = true; }
    else if (this.music) { this.music = false; Audio.partyLevel = 0; Audio.partyOn = false; }
    for (const m of this.meets) {
      const dd = d2(Player.x, Player.z, m.sx, m.sz);
      if (!m.built) { if (night && !racing && dd < SRACE.load * SRACE.load) this.build(m); continue; }
      if (this.cur && this.cur.meet === m) continue;
      const out = dd > SRACE.unload * SRACE.unload, gone = !night && dd > 90 * 90;
      if (out || gone) { this.unbuild(m); continue; }
      // the crowd: a wave now and then
      for (const p of m.peds) if (p.srCrowd && !p.removed && Math.random() < dt * 0.04) p.waveT = 1.2;
      // pulled up beside the one who runs it
      const v = Player.vehicle;
      if (v && night && !Missions.active && !Missions.job && d2(v.x, v.z, m.mark.x, m.mark.z) < 7 * 7 && v.speed < 3) this.near = m;
    }
  },
  // what you can do here, on the line at the bottom of the screen (T, as at the pumps and the car wash)
  prompt(key) {
    const m = this.near, v = Player.vehicle;
    if (!m || !v) return null;
    const o = this.offer(m);
    if (!this.carOk(v)) return `${m.host}: "Not in that. Come back in something with an engine."`;
    if (o.slip) {
      const rival = this.rivalFor(m);
      return `${key('T')} Pink slips with ${rival.name}: your ${v.t.name} against ${rival.her ? 'her' : 'his'} ${VTYPES[rival.type].name}`;
    }
    return `${key('T')} Race ${o.n} drivers · ${fmtMoney(o.stake)} buy-in, winner takes ${fmtMoney(o.stake * (o.n + 1) * (1 - SRACE.cut))}`;
  },
  carOk(v) { return !v.dead && !v.t.air && !v.t.boat && !v.t.tracked && !v.policeUnit && !v.t.police && !v.t.bus && v.t.mass < 2600 && !v.missionCar; },
  // tonight's pink-slip rival at a meet: the same one all night
  rivalFor(m) {
    const key = Save.d.day + ':' + m.id;
    if (!m.rival || m.rival.key !== key) {
      const L = Math.max(2, this.level());
      m.rival = { key, name: pick(SR_NAMES), her: Math.random() < 0.4, type: pick(SRACE.cars[L]) };
    }
    return m.rival;
  },
  tryT() {
    const m = this.near, v = Player.vehicle;
    if (!m || !v || Missions.active || Missions.job) return false;
    if (!this.carOk(v)) { HUD.toast(`${m.host} shakes their head at the ${v.t.name}`); return true; }
    const o = this.offer(m);
    if (!o.slip) {
      if (!Money.can(o.stake)) { HUD.toast(`The buy-in is ${fmtMoney(o.stake)}: you don't have it`); return true; }
      Money.pay(o.stake);
    }
    Missions.startJob('srace', { meet: m, stake: o.slip ? 0 : o.stake, slip: o.slip, level: o.level, n: o.n, car: v });
    return true;
  },
  handles(kind) { return kind === 'srace'; },
  // ---------- the course: through the streets from the meet, turning now and then, ending at a crossing ----------
  course(m, len) {
    const S = m.node, d0 = m.d;
    for (let tries = 0; tries < 30; tries++) {
      const nodes = [S.slice(), [S[0] + d0[0], S[1] + d0[1]]], seen = new Set(nodes.map(n => n.join(',')));
      let dir = d0.slice(), total = P, run = 1;
      while (total < len) {
        const cur = nodes[nodes.length - 1];
        const straight = streetTo(cur[0], cur[1], dir[0], dir[1]) && !seen.has((cur[0] + dir[0]) + ',' + (cur[1] + dir[1]));
        const turns = this.colNear(cur[0] * P, cur[1] * P, 26) ? [] : [[-dir[1], dir[0]], [dir[1], -dir[0]]].filter(t => streetTo(cur[0], cur[1], t[0], t[1]) && !seen.has((cur[0] + t[0]) + ',' + (cur[1] + t[1])));
        // a few blocks straight, then a turn (the first one or two blocks after the start stay straight)
        let go = null;
        if (straight && (run < 2 || Math.random() < 0.55 || !turns.length)) go = dir;
        else if (turns.length) { go = pick(turns); run = 0; }
        if (!go) break;
        dir = go.slice();
        const nx = cur[0] + go[0], nz = cur[1] + go[1];
        if (!nodeValid(nx, nz)) break;
        nodes.push([nx, nz]); seen.add(nx + ',' + nz); total += P; run++;
      }
      if (total >= len * 0.85) return nodes;
    }
    return null;
  },
  // ---------- the race (Missions.startJob('srace')) ----------
  start(j) {
    const m = j.meet, v = j.car;
    const nodes = this.course(m, SRACE.len[j.level] * (j.slip ? 0.8 : 1));
    if (!nodes) { if (!j.slip) Game.addCash(j.stake); HUD.toast(`${m.host}: "Streets are no good tonight. Here's your money back."`); Missions.endJob(true); return; }
    const R = this.cur = { j, meet: m, nodes, t: 0, phase: 'fade', fadeT: 0, countdown: 0, racers: [], done: [], cpI: 1, away: 0, prog: 0, place: 0 };
    // the line along the course: from the meet's crossing, through every crossing, to the finish
    R.line = nodes.map(n => ({ x: n[0] * P, z: n[1] * P }));
    R.cum = [0];
    for (let k = 1; k < R.line.length; k++) R.cum.push(R.cum[k - 1] + Math.hypot(R.line[k].x - R.line[k - 1].x, R.line[k].z - R.line[k - 1].z));
    R.len = R.cum[R.cum.length - 1];
    // the checkpoints: every crossing where the course turns, and the finish
    R.cps = [];
    for (let k = 1; k < nodes.length; k++) {
      const a = nodes[k - 1], b = nodes[k], c = nodes[k + 1];
      if (!c || (c[0] - b[0]) !== (b[0] - a[0]) || (c[1] - b[1]) !== (b[1] - a[1])) R.cps.push(k);
    }
    // the start: everything goes dark for a moment, and you're on the line with the others
    Acts.fade(1);
    Game.holdControls = true;
    HUD.mission(j.slip ? 'Pink slips · ' + m.name : 'Street race · ' + m.name, j.slip ? `Winner keeps both cars` : `${fmtMoney(j.stake * (j.n + 1) * (1 - SRACE.cut))} to the winner`);
    this.sr().races++;
  },
  // put everyone on the grid (in the dark)
  grid(R) {
    const m = R.meet, j = R.j, v = j.car;
    const slots = [[46, 2.1], [46, -2.1], [37, 2.1], [37, -2.1]];
    // you: in the second row unless it's one on one
    const mine = j.n === 1 ? slots[0] : pick(slots);
    const others = slots.filter(s => s !== mine).slice(0, j.n);
    // the street's cleared for it: the city's own traffic near the line goes elsewhere
    for (const o of [...Vehicles.list]) if (o !== v && !o.isPlayer && o.ai && !o.srRacer && !o.policeUnit && d2(o.x, o.z, m.sx + m.d[0] * 40, m.sz + m.d[1] * 40) < 90 * 90) o.remove();
    const place = (car, s) => { const p = this.at(m, s[0], s[1]); car.x = p.x; car.z = p.z; car.h = m.h; car.vx = car.vz = car.w = 0; };
    place(v, mine);
    CameraRig.yaw = m.h + Math.PI;
    const L = j.level;
    // the other drivers: the meet's own cars where there are enough of them, else ones brought round
    const pool = m.cars.filter(c => !c.removed && !c.dead && !c.srRacer);
    for (let k = 0; k < others.length; k++) {
      let c = j.slip ? null : pool[k];
      if (!c) {
        const type = j.slip ? this.rivalFor(m).type : pick(SRACE.cars[L]);
        const p = this.at(m, others[k][0], others[k][1]);
        c = Vehicles.spawn(type, p.x, p.z, m.h, {});
        Mods.apply(c, this.kit(c));
        m.cars.push(c);
      }
      place(c, others[k]);
      c.parked = false; c.parkedSpot = null; c.missionCar = true; c.srRacer = true; c.alarm = false; c.lightsOn = true; c.asleep = false;
      const skill = clamp(0.84 + L * 0.03 + rand(-0.04, 0.05), 0.8, 0.99);
      const name = j.slip ? this.rivalFor(m).name : pick(SR_NAMES);
      c.ai = { mode: 'srace', hold: 0, look: randomLook(), route: R.nodes, lat: others[k][1] > 0 ? 1.6 : -1.6, latNow: 0, seg: 0, off: 0, tx: c.x, tz: c.z, skill, name, prog: 0, stuck: 0, rev: 0, panic: 0, cruise: 0, wait: 0, honk: 0 };
      c.ai.latNow = c.ai.lat; c.ai.path = buildLanePath(R.nodes, c.ai.lat);
      c.driver = 'npc'; c.hideDriver = false;
      R.racers.push(c);
      // (their driver, standing by the car till now, is in it)
      const dp = m.peds.find(p => !p.removed && !p.srCrowd && p !== m.hostPed && d2(p.x, p.z, c.x, c.z) < 40 * 40 && !p.srTaken);
      if (dp) { dp.srTaken = true; dp.remove(); }
    }
    // the one who runs it steps out in front of the line to start it
    if (m.hostPed && !m.hostPed.removed) { const p = this.at(m, 54, 0); m.hostPed.x = p.x; m.hostPed.z = p.z; m.hostPed.standH = m.h + Math.PI; m.hostPed.h = m.h + Math.PI; }
    // the crowd turns to watch
    for (const p of m.peds) if (p.srCrowd && !p.removed) { p.partyH = Math.atan2(m.sx + m.d[0] * 44 - p.x, m.sz + m.d[1] * 44 - p.z); p.dancer = false; }
    this.showCps(R);
  },
  showCps(R) {
    Markers.clearPrefix('job-cp');
    const a = R.cps[R.cpI - 1], b = R.cps[R.cpI];
    const pa = a !== undefined ? R.line[a] : null, pb = b !== undefined ? R.line[b] : null;
    const last = R.cpI - 1 === R.cps.length - 1;
    if (pa) Markers.add('job-cp', pa.x, pa.z, last ? 0xf2efe6 : 0xffb547, 8, 5);
    if (pb) Markers.add('job-cp2', pb.x, pb.z, 0x5b8cff, 5, 3);
    R.j.obj = pa ? { x: pa.x, z: pa.z } : null;
  },
  // how far along the course a car is (metres), searching on from where it was
  progress(R, x, z, k0, maxK) {
    let best = Infinity, bk = k0, bt = 0;
    for (let k = Math.max(0, k0 - 1); k < Math.min(R.line.length - 1, maxK); k++) {
      const a = R.line[k], b = R.line[k + 1], abx = b.x - a.x, abz = b.z - a.z, l2 = abx * abx + abz * abz || 1;
      const t = clamp(((x - a.x) * abx + (z - a.z) * abz) / l2, 0, 1);
      const dd = d2(x, z, a.x + abx * t, a.z + abz * t);
      if (dd < best) { best = dd; bk = k; bt = t; }
    }
    return { k: bk, s: R.cum[bk] + (R.cum[bk + 1] - R.cum[bk]) * bt, off: Math.sqrt(best) };
  },
  update2(j, dt) {
    const R = this.cur;
    if (!R) { Missions.endJob(true); return; }
    R.t += dt;
    const v = j.car;
    if (R.phase === 'fade') {
      R.fadeT += dt;
      if (R.fadeT > 0.45 && !R.gridded) { R.gridded = true; this.grid(R); }
      if (R.fadeT > 1.0) { Acts.fade(0); R.phase = 'count'; R.countdown = 4.2; }
      return;
    }
    if (R.phase === 'count') {
      const before = Math.ceil(R.countdown);
      R.countdown -= dt;
      const now = Math.ceil(R.countdown);
      for (const c of R.racers) { c.throttle = 0; c.handbrake = true; }
      if (now !== before && now > 0 && now <= 3) { HUD.big(String(now), '', 'good'); Audio.beep(false); }
      if (R.countdown <= 0) {
        R.phase = 'race'; Game.holdControls = false;
        HUD.big('Go', '', 'good'); Audio.beep(true);
        const m = R.meet;
        if (m.hostPed && !m.hostPed.removed) { m.hostPed.waveT = 1.5; const p = this.at(m, 52, 8.6); m.hostPed.state = 'goto'; m.hostPed.target = { x: p.x, z: p.z, then: 'stand' }; }
        for (const p of m.peds) if (p.srCrowd && !p.removed) p.waveT = 2.5;
        // now and then someone's called it in: the police turn up partway
        if (Math.random() < 0.25 + j.level * 0.08) R.copsAt = rand(25, 70);
      }
      return;
    }
    if (R.phase === 'over') { R.overT -= dt; if (R.overT <= 0) Missions.endJob(true); return; }
    // ----- racing -----
    if (Game.over) { Missions.endJob(true); return; }
    // out of your car, or it's wrecked: a few seconds, then you're out of the race
    if (Player.vehicle !== v || v.dead) {
      R.away += dt;
      HUD.objective(v.dead ? 'Your car is wrecked.' : 'Get back in your car.');
      if (R.away > (v.dead ? 2 : 8)) { this.finish(R, 0); return; }
    } else R.away = 0;
    // the police, tipped off
    if (R.copsAt !== undefined && R.t > R.copsAt) { R.copsAt = undefined; if (Police.heatLevel < 1) { Police.setHeat(1); HUD.toast('Someone called it in: the police are on their way'); } }
    // where everyone is
    const me = this.progress(R, v.x, v.z, R.myK || 0, (R.cps[R.cpI - 1] || R.line.length - 1) + 1);
    R.myK = me.k; R.prog = Math.min(me.s, R.cum[R.cps[R.cpI - 1]] + 2);
    for (const c of R.racers) {
      if (c.removed || c.dead) { c.ai && (c.ai.prog = -1); continue; }
      const q = this.progress(R, c.x, c.z, c.ai.k || 0, R.line.length);
      c.ai.k = q.k; c.ai.prog = q.s;
      if (!c.ai.done && q.s >= R.len - 10) { c.ai.done = true; R.done.push(c); c.ai.finishT = R.t; if (R.done.length === 1 && !R.place) HUD.toast(`${c.ai.name} is first over the line`); }
    }
    // the next checkpoint
    const cp = R.line[R.cps[R.cpI - 1]];
    if (cp && d2(v.x, v.z, cp.x, cp.z) < 16 * 16) {
      if (R.cpI >= R.cps.length) { this.finish(R, 1 + R.done.length); return; }
      R.cpI++; Audio.beep(false); this.showCps(R);
    }
    // the finish crowd, there before the first car is
    const lead = Math.max(R.prog, ...R.racers.map(c => c.ai ? c.ai.prog : 0));
    if (!R.finishCrowd && R.len - lead < 420) this.finishCrowd(R);
    // the sign: where you are, the checkpoint, the clock
    R.hudT = (R.hudT || 0) - dt;
    if (R.hudT <= 0) {
      R.hudT = 0.25;
      const ahead = R.racers.filter(c => c.ai && (c.ai.done || c.ai.prog > R.prog)).length;
      R.pos = ahead + 1;
      HUD.objective(`${ordinal(R.pos)} of ${R.racers.length + 1} · checkpoint ${Math.min(R.cpI, R.cps.length)} of ${R.cps.length}`);
      HUD.progress(R.prog / R.len);
    }
    HUD.timer(R.t, true);
    // everyone else has finished and you're nowhere near: it's over
    if (R.done.length === R.racers.length && R.len - R.prog > 600) this.finish(R, R.racers.length + 1);
  },
  finishCrowd(R) {
    R.finishCrowd = [];
    const n = R.nodes, e = n[n.length - 1], f = n[n.length - 2], dx = e[0] - f[0], dz = e[1] - f[1];
    for (let k = 0; k < 10; k++) {
      const side = k % 2 ? 1 : -1, u = rand(-30, -8), lat = side * rand(8.4, 10.4);
      const x = e[0] * P + dx * u + -dz * lat, z = e[1] * P + dz * u + dx * lat;
      const g = Peds.spawnAt(x, z, { state: 'party', tag: 'srace', noMind: true });
      g.partyH = Math.atan2(e[0] * P - x, e[1] * P - z); g.srCrowd = true;
      R.finishCrowd.push(g);
    }
  },
  // over: place 0 = out of it
  finish(R, place) {
    if (R.phase === 'over') return;
    R.phase = 'over'; R.overT = 5; R.place = place;
    const j = R.j, S = this.sr(), m = R.meet, v = j.car;
    Markers.clearPrefix('job-cp'); j.obj = null; HUD.timer(null); HUD.progress(null);
    if (R.finishCrowd) for (const g of R.finishCrowd) if (!g.removed) g.waveT = 3;
    const won = place === 1;
    if (j.slip) {
      const rc = R.racers[0];
      if (won && rc && !rc.removed && !rc.dead) {
        // theirs is yours: they get out, hand over the keys and walk
        S.wins++; S.rep += 2; S.slips++;
        rc.ai = null; rc.srRacer = false; rc.missionCar = false; rc.counted = true; rc.alarm = false; rc.srWon = true; rc.driver = null;
        Peds.fromCar(rc, 1, randomLook(), 'walk');
        HUD.big('Pink slip won', `${VTYPES[rc.type].name}: it's yours. Drive it home to keep it.`, 'good'); Audio.pass();
      } else {
        // yours is theirs
        const H = Save.d.home;
        if (v.owned && H && H.cars) { const c = H.cars.find(k => k.id === v.owned); if (c) H.cars.splice(H.cars.indexOf(c), 1); if (typeof Homes !== 'undefined') Homes.cars.delete(v.owned); v.owned = null; }
        if (Player.vehicle === v) Game.exitVehicle(true);
        if (!v.removed && !v.dead && !v.isPlayer) this.release(v);
        HUD.big(place ? 'Pink slip lost' : 'Out of the race', `${rc && rc.ai ? rc.ai.name : 'They'} drive${rc && rc.ai ? 's' : ''} off in your ${v.t.name}`, 'bad'); Audio.fail();
      }
    } else if (won) {
      const pot = Math.round(j.stake * (j.n + 1) * (1 - SRACE.cut));
      Game.addCash(pot); S.wins++; S.rep += 1 + (j.level >= 2 ? 1 : 0); S.earned += pot - j.stake;
      HUD.big('1st', `${fmtMoney(pot)} · ${R.t.toFixed(1)} s`, 'good'); Audio.pass(); Audio.cash();
    } else HUD.big(place ? ordinal(place) : 'Out of the race', place ? `${R.t.toFixed(1)} s · the ${fmtMoney(j.stake)} buy-in is gone` : `The ${fmtMoney(j.stake)} buy-in is gone`, 'bad'), Audio.fail();
    Save.write();
  },
  // a racer's car back to being the city's: driven off into the traffic (and gone once out of sight)
  release(c, look) {
    c.srRacer = false; c.missionCar = false; c.traffic = true; c.driver = 'npc'; c.hideDriver = false;
    const n = nearestNode(c.x, c.z), nb = n && nodeNeighbors(n[0], n[1])[0];
    if (!n || !nb) { c.ai = null; return; }
    Traffic.makeTrafficAI(c, [n, nb]);
    if (look) c.ai.look = look;
    c.ai.mode = 'leave'; Traffic.reroute(c);
  },
  // the job's over (finished, abandoned or cut short): the racers drive off into the city's traffic
  end(j) {
    const R = this.cur;
    Game.holdControls = false;
    Acts.fade(0);
    Markers.clearPrefix('job-cp');
    if (!R) return;
    this.cur = null;
    for (const c of R.racers) {
      if (c.removed) continue;
      if (c.dead || !c.ai || c.ai.mode !== 'srace') { c.srRacer = false; c.missionCar = false; c.traffic = true; continue; }
      this.release(c, c.ai.look);
    }
    if (R.finishCrowd) setTimeout(() => { for (const g of R.finishCrowd) if (!g.removed && d2(g.x, g.z, Player.x, Player.z) > 60 * 60) g.remove(); }, 30000);
    // the meet goes on (or packs up, if it's late or you've gone)
    const m = R.meet;
    if (m.built) { m.cars = m.cars.filter(c => !c.removed && !c.srRacer && c.ai == null); }
  },
  // ---------- the other drivers ----------
  drive(v, ai, dt) {
    const R = this.cur;
    if (!R || (R.phase !== 'race' && R.phase !== 'over') || v.dead) { v.throttle = 0; v.handbrake = true; v.steer = 0; return; }
    if (ai.done) {
      // over the line: slow down and pull over
      speedControl(v, R.t - ai.finishT < 4 ? 8 : 0); pathFollow(v, ai, 8); v.steer = steerToward(v, ai.tx, ai.tz).steer; return;
    }
    // something in the way ahead: the other side of the road (and off the gas if both are blocked)
    const fx = Math.sin(v.h), fz = Math.cos(v.h);
    ai.obT = (ai.obT || 0) - dt; ai.shiftT = (ai.shiftT || 0) - dt;
    if (ai.obT <= 0) {
      ai.obT = 0.12;
      ai.ob = obstacleAhead(v, fx, fz, 8 + Math.max(0, v.fwd) * 1.2);
      // (only past something slower: two racers side by side at the same speed stay where they are)
      const o = ai.ob && ai.ob.o, slower = o && (!o.t || (o.vx * fx + o.vz * fz) < v.fwd - 3 || ai.ob.d < 4);
      if (slower && ai.shiftT <= 0 && ai.ob.d < 5 + Math.max(0, v.fwd) * 0.9) { ai.lat = ai.lat > 0 ? -2.4 : 2.4; ai.shiftT = 2.2; }
      // (a column ahead: to the side away from it; if it's right ahead and close, slow)
      ai.col = this.colAhead(v, fx, fz, 6 + Math.max(0, v.fwd) * 1.1);
      // (the freeway's piers stand in the parking lanes, 5 m and more from the middle: in towards the middle of the
      // road; one nearer the middle than that (a ramp's): the other side)
      if (ai.col) { const cl = ai.latNow + ai.col.lat; ai.lat = Math.abs(cl) > 3.5 ? Math.sign(cl) * 1.0 : (cl > 0 ? -2.4 : 2.4); ai.shiftT = 1.5; }
    }
    if (Math.abs(ai.latNow - ai.lat) > 0.05) {
      ai.latNow += clamp(ai.lat - ai.latNow, -dt * 3.2, dt * 3.2);
      ai.path = buildLanePath(R.nodes, ai.latNow);
    }
    // (well off its line, past a turn it missed: where on the whole course it's nearest, not just the next bit)
    if (ai.off > 10) { let bd = Infinity, bs = ai.seg; for (let k = 0; k < ai.path.length - 1; k++) { const a = ai.path[k]; const dd = d2(v.x, v.z, a.x, a.z); if (dd < bd) { bd = dd; bs = k; } } ai.seg = Math.max(0, bs - 1); }
    pathFollow(v, ai, clamp(5 + Math.max(0, v.fwd) * 0.35, 5, 22));
    // into a corner from the outside of it (the inside is the sidewalk's corner, with its posts and poles)
    if (ai.turnType && ai.turnDist < 45 && ai.shiftT <= 0) ai.lat = ai.turnType === 1 ? -2.4 : 2.4;
    if (ai.rev > 0) { ai.rev -= dt; v.throttle = -0.8; v.handbrake = false; v.steer = -steerToward(v, ai.tx, ai.tz).steer; return; }
    // (the faster it goes, the less lock: full lock at 30 m/s spins it)
    const lock = clamp(9 / Math.max(1, v.fwd), 0.25, 1), st = steerToward(v, ai.tx, ai.tz, 2.5);
    v.steer = clamp(st.steer, -lock, lock);
    // how fast: flat out on the straights, braking in time for each corner; a little faster when well behind you,
    // a little slower when well ahead (so a race stays a race)
    const gap = (ai.prog || 0) - R.prog;
    const band = gap < -220 ? 1.1 : gap > 220 ? 0.92 : 1;
    let target = 58 * ai.skill * band;
    // (round a corner at what the tyres will hold, braking for it in time: about 11 m/s for a right angle)
    const vc = (6.8 + ai.skill * 1.6) * band;
    if (ai.turnType) target = Math.min(target, Math.sqrt(vc * vc + 2 * 4.5 * Math.max(0, ai.turnDist - 12)));
    // (and not on the gas while still pointing the wrong way: out of a corner, or back onto the course)
    target = Math.min(target, vc + 40 * Math.max(0, 0.7 - Math.abs(st.diff)));
    if (ai.col && ai.col.d < 4 + Math.max(0, v.fwd) * 0.5) target = Math.min(target, 6);
    if (ai.ob && ai.ob.d < 3 + Math.max(0, v.fwd) * 0.45) target = Math.min(target, ai.ob.o && ai.ob.o.speed !== undefined ? Math.max(3, ai.ob.o.speed * 0.9) : 4);
    const err = target - v.fwd;
    v.handbrake = false;
    v.throttle = err > 0.8 ? 1 : err < -0.8 ? clamp(err * 0.45, -1, -0.3) : 0.35;
    // (the others drive like people who know their cars: no sliding sideways, no spinning; a little help from the
    // game, which nobody watching would see as anything but good driving)
    const L0 = Math.cos(v.h), L1 = -Math.sin(v.h), vlat = v.vx * L0 + v.vz * L1, k = Math.min(1, dt * 5);
    v.vx -= L0 * vlat * k; v.vz -= L1 * vlat * k;
    if (Math.abs(st.diff) < 0.15) v.w *= 1 - Math.min(1, dt * 2.5);
    // getting nowhere (against a wall, a car, a corner it missed): back off and go round
    ai.chkT = (ai.chkT || 0) - dt;
    if (ai.chkT <= 0) {
      if (R.t > 4 && ai.lastP !== undefined && (ai.prog || 0) - ai.lastP < 3) { ai.rev = 1.2; ai.lat = -ai.lat; ai.stuckN = (ai.stuckN || 0) + 1; }
      else if ((ai.prog || 0) - (ai.lastP || 0) > 10) ai.stuckN = 0;
      ai.lastP = ai.prog || 0; ai.chkT = 1.5;
    }
    // lost (off the course, or stuck a while) where you can't see it: put back on the course a little further on
    ai.lostT = ai.off > 10 || (ai.stuckN || 0) >= 3 ? (ai.lostT || 0) + dt : 0;
    // (or stuck fast for a good while, even in view: better that than sitting there for the rest of the race)
    if (ai.lostT > 2 && (d2(v.x, v.z, Player.x, Player.z) > 140 * 140 || !Traffic.visible(v.x, v.z, 0.2) || (ai.stuckN || 0) >= 5)) {
      ai.lostT = 0; ai.stuckN = 0;
      // (the first crossing ahead that's out of your sight)
      for (let k = Math.min(ai.k + 1, R.line.length - 2); k < Math.min(ai.k + 5, R.line.length - 1); k++) {
        const p = R.line[k], q = R.line[k + 1];
        const h = headingTo(q.x - p.x, q.z - p.z), x = p.x + Math.cos(h) * ai.latNow * -1, z = p.z + Math.sin(h) * ai.latNow;
        if (!Traffic.visible(x, z, 0.2)) { v.x = x; v.z = z; v.h = h; v.vx = Math.sin(h) * 8; v.vz = Math.cos(h) * 8; v.w = 0; ai.seg = k; break; }
      }
    }
  },
  blips() {
    const out = [];
    if (Missions.active || Missions.job) return out;
    const night = this.isNight();
    for (const m of this.meets) {
      const o = this.offer(m);
      out.push({ x: m.sx + m.d[0] * 30, z: m.sz + m.d[1] * 30, glyph: 'R', color: night ? '#ff3d7f' : '#7a4a5e', small: !night, name: `Street race meet · ${m.name}`,
        desc: night ? (o.slip ? `Tonight: pink slips, one on one. Ask for ${m.host}.` : `Tonight: ${fmtMoney(o.stake)} buy-in, ${o.n} drivers. Ask for ${m.host}.`) : 'Meets after 9 at night' });
    }
    return out;
  },
};
const ordinal = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
