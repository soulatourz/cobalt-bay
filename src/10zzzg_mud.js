// ============================================================
// V208: the Mud Pit. Out past the edge of town toward the Glades, an oval of deep churned mud with flag posts round
// it. Anything that goes in sinks into it: road tyres spin and the car crawls, mud flies off the wheels and the car
// comes out brown. Knobbly tyres (and a quad) grip better, and a lifted truck (a lift kit or the monster lift) rolls
// through what bogs everything else down. On Saturdays and Sundays (ten till six) it's the Mud Club: a crowd up on
// the banks, lifted trucks churning laps of it for the fun of it, people filming. Any time, pull up at the start
// flag and T: two laps round the four flags against the clock ($50 to enter). Gold, silver and bronze times, cash
// for a medal, your best kept; get bogged down and it's over.
// ============================================================
SURF.mud = { mu: 0.38, roll: 0.2, bump: 1.1, mud: true };
const MUD = { rx: 30, rz: 19, entry: 50, laps: 2, cpR: 9, pay: [0, 200, 500, 1000], days: [5, 6], hours: [10, 18], stuck: 5 };
const MudPit = {
  site: null, mesh: null, crowd: [], trucks: [], run: null, built: false,
  S() { return Save.d.mud || (Save.d.mud = { best: null, medals: 0, runs: 0 }); },
  at(x, z) { const s = this.site; if (!s) return false; const dx = (x - s.x) / MUD.rx, dz = (z - s.z) / MUD.rz; return dx * dx + dz * dz < 1; },
  clubOn() { const d = ((Save.d.day || 0) % 7 + 7) % 7, h = Time.hour; return MUD.days.includes(d) && h >= MUD.hours[0] && h < MUD.hours[1]; },
  // ---------- the place: open, flat land out west, as near the edge of town as it can be ----------
  init() {
    let best = null, bd = Infinity;
    for (let x = -760; x <= 40; x += 20) for (let z = 640; z <= 1700; z += 20) {
      if ((typeof inBaseArea === 'function' && inBaseArea(x, z)) || (typeof nearGlades === 'function' && nearGlades(x, z, 20))) continue;
      if (typeof nearRidge === 'function' && nearRidge(x, z)) continue;
      let lo = 1e9, hi = -1e9, ok = true;
      for (let dx = -44; dx <= 44 && ok; dx += 11) for (let dz = -30; dz <= 30 && ok; dz += 10) {
        const h = groundHeight(x + dx, z + dz); lo = Math.min(lo, h); hi = Math.max(hi, h);
        if (!pointFree(x + dx, z + dz, 2) || onRoad(x + dx, z + dz) || h < WATER_Y + 0.6) ok = false;
      }
      if (!ok || hi - lo > 1.8) continue;
      // (as near the edge of town as it can be: off the road is the point, but not too far off it)
      const score = Math.hypot(x, z - 800) + (hi - lo) * 40;
      if (score < bd) { bd = score; best = { x, z }; }
    }
    if (!best) return;
    const s = this.site = { x: best.x, z: best.z };
    // the flags: round the pit, the start one nearest the road
    s.cps = [0, 1, 2, 3].map(k => { const a = k / 4 * TAU; return { x: s.x + Math.cos(a) * MUD.rx * 0.62, z: s.z + Math.sin(a) * MUD.rz * 0.62, a }; });
    let si = 0, sd = Infinity;
    s.cps.forEach((c, i) => { for (let rr = 30; rr < 140; rr += 10) for (let a = 0; a < 16; a++) if (onRoad(c.x + Math.cos(a / 16 * TAU) * rr, c.z + Math.sin(a / 16 * TAU) * rr) && rr < sd) { sd = rr; si = i; } });
    s.cps = [...s.cps.slice(si), ...s.cps.slice(0, si)];
    // laps run anticlockwise or clockwise, whichever; the length of one, for the medal times
    let len = 0; for (let i = 0; i < 4; i++) { const a = s.cps[i], b = s.cps[(i + 1) % 4]; len += Math.hypot(b.x - a.x, b.z - a.z); }
    s.len = len * MUD.laps * 1.15;
    // (through deep mud: four metres a second gets you round, seven is flying)
    this.medals = [0, s.len / 4, s.len / 5.5, s.len / 7].map(t => Math.round(t));
    this.build();
  },
  build() {
    const s = this.site;
    // the mud: a skin draped over the ground, brown and wet, ruts round it and puddles
    const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d');
    g.fillStyle = '#5a4029'; g.fillRect(0, 0, 512, 320);
    const R = mulberry32(808);
    for (let i = 0; i < 2600; i++) { const v = 40 + R() * 40; g.fillStyle = `rgba(${v + 22},${v},${v - 18},${0.25 + R() * 0.35})`; const r = 1 + R() * 5; g.beginPath(); g.ellipse(R() * 512, R() * 320, r * 1.6, r, R() * 3, 0, TAU); g.fill(); }
    // ruts round the track
    for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(30,20,12,${0.35 + R() * 0.25})`; g.lineWidth = 3 + R() * 6; g.beginPath(); g.ellipse(256 + (R() - 0.5) * 8, 160 + (R() - 0.5) * 6, 160 + (R() - 0.5) * 36, 100 + (R() - 0.5) * 24, 0, 0, TAU); g.stroke(); }
    // puddles
    for (let k = 0; k < 14; k++) { const x = R() * 512, y = R() * 320, rx = 14 + R() * 40, ry = 8 + R() * 22; const gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, 'rgba(58,46,34,0.95)'); gr.addColorStop(1, 'rgba(58,46,34,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, R() * 3, 0, TAU); g.fill(); }
    // the edge fades into the grass
    const edge = g.createRadialGradient(256, 256, 150, 256, 256, 256); edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.save(); g.scale(1, 320 / 512); g.fillStyle = edge; g.fillRect(0, 0, 512, 512); g.restore(); g.globalCompositeOperation = 'source-over';
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const W = MUD.rx * 2.3, D = MUD.rz * 2.3, geo = new THREE.PlaneGeometry(W, D, 46, 30).rotateX(-Math.PI / 2), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = s.x + pos.getX(i), z = s.z + pos.getZ(i); pos.setY(i, groundHeight(x, z) + 0.05); }
    geo.computeVertexNormals();
    const m = this.mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.38, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
    m.position.set(s.x, 0, s.z); m.receiveShadow = true; scene.add(m);
    // the four flags on poles (the start one chequered)
    const B = new PBRBuilder(), pole = _c('#d8d2c4');
    for (const [i, q] of s.cps.entries()) {
      const px = s.x + Math.cos(q.a) * MUD.rx * 1.08, pz = s.z + Math.sin(q.a) * MUD.rz * 1.08, y = groundHeight(px, pz);
      q.px = px; q.pz = pz;
      B.cyl(px, pz, 0.05, 0.05, y, y + 3.4, pole, RM.paint, 6);
      const fc = document.createElement('canvas'); fc.width = 64; fc.height = 40; const fg = fc.getContext('2d');
      if (i === 0) { for (let a = 0; a < 8; a++) for (let b = 0; b < 5; b++) { fg.fillStyle = (a + b) % 2 ? '#111' : '#f4f4f0'; fg.fillRect(a * 8, b * 8, 8, 8); } } else { fg.fillStyle = ['#e8501c', '#f2c12e', '#2f8a5a', '#2f5dff'][i]; fg.fillRect(0, 0, 64, 40); fg.fillStyle = '#fff'; fg.font = '900 28px Arial'; fg.textAlign = 'center'; fg.textBaseline = 'middle'; fg.fillText(String(i + 1), 32, 21); }
      const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.75), new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: 0.8 }));
      flag.position.set(px + 0.62, y + 3.0, pz); scene.add(flag); q.flag = flag;
    }
    const pm = new THREE.Mesh(B.build(), pbrMaterial({ key: 'mudpit' })); pm.castShadow = true; scene.add(pm);
  },
  // ---------- every frame ----------
  update(dt) {
    const s = this.site;
    if (!s || Game.state !== 'play') return;
    const P = Player, v = P.vehicle, px = v ? v.x : P.x, pz = v ? v.z : P.z, dd = d2(px, pz, s.x, s.z);
    for (const q of s.cps) if (q.flag) q.flag.rotation.y = Math.sin(Game.time * 2.1 + q.a) * 0.25;
    // mud off the wheels, and on the car
    if (dd < 200 * 200) for (const o of Vehicles.list) {
      if (o.dead || o.t.boat || o.t.air || !this.at(o.x, o.z) || (o.speed < 3 && !o.wheelspin)) continue;
      if (Math.random() < dt * (o.wheelspin ? 30 : 10)) { const [bx, bz] = o.local(rand(-0.6, 0.6), -o.t.L / 2); FX.dust(bx, groundHeight(bx, bz) + 0.3, bz, o.wheelspin ? 5 : 2, [0.19, 0.13, 0.08]); }
      if (o === v && o.mud !== undefined) { o.mud = clamp((o.mud || 0) + (o.speed + (o.wheelspin ? 4 : 0)) * dt / 70, 0, 1); }
    }
    // the club, on a weekend
    const want = this.clubOn() && dd < 260 * 260;
    if (want && !this.built) this.buildClub(); else if (!want && this.built && dd > 200 * 200) this.unbuildClub();
    if (this.built) this.club(dt, v);
    // your run
    if (this.run) this.tick(dt);
    else this.near = !!(v && !v.dead && !v.t.boat && !v.t.air && !v.t.bus && v.speed < 1.5 && d2(v.x, v.z, s.cps[0].px, s.cps[0].pz) < 10 * 10 && !Missions.active && !Missions.job);
  },
  // ---------- the Mud Club: a crowd on the banks, lifted trucks churning round ----------
  buildClub() {
    const s = this.site; this.built = true;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU + rand(-0.1, 0.1), x = s.x + Math.cos(a) * (MUD.rx + rand(6, 10)), z = s.z + Math.sin(a) * (MUD.rz + rand(6, 10));
      if (s.cps.some(q => d2(q.px, q.pz, x, z) < 3 * 3)) continue;
      const p = Peds.spawnAt(x, z, { state: 'stand', tag: 'mud', noMind: true, force: true, h: Math.atan2(s.x - x, s.z - z), look: { wealth: rand(0, 1) < 0.7 ? 0 : 1 } });
      if (!p) continue;
      p.standH = Math.atan2(s.x - x, s.z - z); p.wantH = p.standH; p.curious = false;
      if (Math.random() < 0.3) { p.state = 'film'; p.filmAt = { x: s.x, z: s.z }; p.timer = 1e9; }
      this.crowd.push(p);
    }
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU, x = s.x + Math.cos(a) * MUD.rx * 0.62, z = s.z + Math.sin(a) * MUD.rz * 0.62;
      const v = Vehicles.spawn(pick(['pickup', 'pickup', 'suv']), x, z, a + Math.PI / 2 * (k % 2 ? 1 : -1) + Math.PI, { color: pick(['#c8261e', '#1d2c4a', '#f2c21c', '#2f6a3a', '#141517', '#e8e4da']) });
      if (typeof Mods !== 'undefined' && modable(v)) Mods.apply(v, { paint: v.color, finish: pick(['gloss', 'metallic', 'satin']), rim: 'beadlock', rimCol: pick(['#141517', '#c9cdd2']), tyre: 'offroad', stance: pick([4, 5, 5]), front: 'bullbar', roof: pick(['lightbar', 'stock']) });
      v.mud = rand(0.5, 1); v.dirt = rand(0.3, 0.7); if (typeof Dirt !== 'undefined' && Dirt.sync) Dirt.sync(v);
      v.driver = 'npc'; v.drvLook = fillLook({ hat: 'cap', wealth: 0 }); v.mudTruck = true; v.missionCar = true; v.noBail = true;
      v.mudLap = { i: Math.round((a / TAU) * 4 + 1) % 4, dir: k === 1 ? -1 : 1, sp: rand(6.5, 8.5) };
      this.trucks.push(v);
    }
  },
  unbuildClub() {
    this.built = false;
    for (const o of [...this.crowd, ...this.trucks]) if (o && !o.removed && o !== Player.vehicle) o.remove();
    this.crowd = []; this.trucks = [];
  },
  club(dt, pv) {
    const s = this.site;
    // the trucks: round and round the flags, sliding about
    for (const v of this.trucks) {
      if (v.removed || v.dead || v.isPlayer || v.driver !== 'npc') continue;
      const L = v.mudLap, n = (L.i + 4) % 4, q = s.cps[n];
      const tx = s.x + Math.cos(q.a) * MUD.rx * 0.6, tz = s.z + Math.sin(q.a) * MUD.rz * 0.6;
      if (d2(v.x, v.z, tx, tz) < 8 * 8) L.i = (L.i + L.dir + 4) % 4;
      const st = steerToward(v, tx, tz, 1.6); v.steer = st.steer;
      // (and keep off whoever's in the pit with them)
      let slow = false; for (const o of Vehicles.list) if (o !== v && !o.dead && d2(o.x, o.z, v.x + Math.sin(v.h) * 7, v.z + Math.cos(v.h) * 7) < 4.5 * 4.5) slow = true;
      speedControl(v, slow ? 2 : L.sp);
    }
    // the crowd: a cheer when something comes past fast and throwing mud
    if ((this.cheerT = (this.cheerT || 0) - dt) <= 0) {
      this.cheerT = 0.5;
      for (const o of Vehicles.list) {
        if (o.dead || !this.at(o.x, o.z) || o.speed < 7) continue;
        for (const p of this.crowd) if (!p.removed && d2(p.x, p.z, o.x, o.z) < 16 * 16 && Math.random() < (o === pv ? 0.7 : 0.3)) p.waveT = 1.2;
      }
    }
  },
  // ---------- your run: two laps round the four flags ----------
  prompt(key) {
    if (this.run || !this.near) return null;
    const S = this.S();
    return `${key('T')} Mud run: two laps round the flags, ${fmtMoney(MUD.entry)}${S.best ? ` · your best ${S.best.toFixed(1)} s` : ` · gold under ${this.medals[3]} s`}`;
  },
  tryT() {
    if (this.run || !this.near) return false;
    if (!Money.can(MUD.entry)) { HUD.toast(`It's ${fmtMoney(MUD.entry)} to run`); return true; }
    Money.pay(MUD.entry);
    this.run = { t: 0, cd: 3.2, i: 1, lap: 0, stuckT: 0, v: Player.vehicle };
    HUD.mission('Mud run', `Gold ${this.medals[3]} s · silver ${this.medals[2]} s · bronze ${this.medals[1]} s`);
    this.mark();
    Audio.tone && Audio.ready && Audio.tone(Audio.ctx.currentTime, 660, 0.25, 0.08, 'square');
    return true;
  },
  mark() {
    const R = this.run, s = this.site, q = s.cps[R.i % 4];
    Markers.clearPrefix('mud');
    Markers.add('mud-cp', s.x + Math.cos(q.a) * MUD.rx * 0.62, s.z + Math.sin(q.a) * MUD.rz * 0.62, 0xffb547, 5, 3);
  },
  tick(dt) {
    const R = this.run, s = this.site, P = Player, v = P.vehicle;
    if (!v || v !== R.v || v.dead || Missions.active) return this.end(false, 'Mud run off');
    if (R.cd > 0) {
      const before = Math.ceil(R.cd); R.cd -= dt;
      v.throttle = 0; v.handbrake = true;
      if (Math.ceil(R.cd) !== before && Audio.ready) Audio.tone(Audio.ctx.currentTime, R.cd <= 0 ? 990 : 660, 0.25, 0.08, 'square');
      HUD.objective(R.cd > 0 ? `${Math.ceil(R.cd)}…` : 'GO!');
      return;
    }
    R.t += dt;
    HUD.timer(R.t);
    HUD.objective(`Lap ${R.lap + 1} of ${MUD.laps}: flag ${R.i % 4 + 1}`);
    const q = s.cps[R.i % 4], cx = s.x + Math.cos(q.a) * MUD.rx * 0.62, cz = s.z + Math.sin(q.a) * MUD.rz * 0.62;
    if (d2(v.x, v.z, cx, cz) < MUD.cpR * MUD.cpR) {
      Audio.click && Audio.click(0.6, 1.4);
      if (R.i % 4 === 0) { R.lap++; if (R.lap >= MUD.laps) return this.finish(); }
      R.i++; this.mark();
    }
    // bogged down: in the mud and getting nowhere (wheels spinning, a metre or two of slithering)
    if (R.bx === undefined || d2(v.x, v.z, R.bx, R.bz) > 3 * 3 || !this.at(v.x, v.z)) { R.bx = v.x; R.bz = v.z; R.stuckT = 0; }
    else { R.stuckT += dt; if (R.stuckT > MUD.stuck) return this.end(false, 'Bogged down: they hook you up and drag you out'); }
    if (R.t > this.medals[1] * 3) this.end(false, 'Too slow: the run\'s over');
  },
  finish() {
    const R = this.run, S = this.S(), t = R.t, M = this.medals, medal = t <= M[3] ? 3 : t <= M[2] ? 2 : t <= M[1] ? 1 : 0;
    S.runs++;
    const best = !S.best || t < S.best; if (best) S.best = +t.toFixed(1);
    let pay = 0; if (medal > S.medals) { pay = MUD.pay[medal] - MUD.pay[S.medals]; S.medals = medal; Game.addCash(pay); }
    this.end(true);
    HUD.big(medal ? ['', 'Bronze', 'Silver', 'Gold'][medal] : 'Mud run', `${t.toFixed(1)} s${best ? ' · your best' : ''}${pay ? ` · +${fmtMoney(pay)}` : ''}`, medal ? 'good' : undefined);
    if (this.built) for (const p of this.crowd) if (!p.removed) p.waveT = 2.2;
    if (medal === 3 && typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: `${t.toFixed(1)} s round the Mud Pit 🟤🛻 who's washing this`, likes: 180 });
  },
  end(ok, msg) {
    this.run = null;
    Markers.clearPrefix('mud');
    HUD.timer(null); if (!Missions.active && !Missions.job) { HUD.mission(null); HUD.objective(''); }
    if (!ok && msg) HUD.toast(msg);
    if (!ok && msg && /drag you out/.test(msg)) { const v = Player.vehicle, s = this.site, q = s.cps[0]; if (v) { const x = q.px + Math.cos(q.a) * 6, z = q.pz + Math.sin(q.a) * 6; v.x = x; v.z = z; v.y = groundHeight(x, z); v.vx = v.vz = 0; v.w = 0; v.h = Math.atan2(s.x - x, s.z - z); } }
  },
  blips() {
    const s = this.site; if (!s) return [];
    const S = this.S();
    return [{ x: s.x, z: s.z, glyph: '🛻', color: '#a8743a', small: !this.clubOn(), name: this.clubOn() ? 'The Mud Club (on now)' : 'The Mud Pit', desc: `${this.clubOn() ? 'The crowd\'s out and the trucks are in. ' : 'Saturdays and Sundays 10 till 6: the Mud Club. '}Mud runs any time: T at the chequered flag${S.best ? ` · your best ${S.best.toFixed(1)} s` : ''}` }];
  },
};
