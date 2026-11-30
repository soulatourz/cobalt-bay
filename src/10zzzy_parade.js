// ============================================================
// V226: the Cobalt Bay Day parade. Sunday afternoons a parade comes down the beach boulevard in Sandline, past the
// Coral Crown: a patrol car leading, two people with the banner, the marching band in its navy and white (drums and
// horns you hear blocks off), floats on trucks (a giant pink flamingo, a sun with its rays, a leaping marlin) with
// confetti flying, a string of candy-painted lowriders, the dancers, and a patrol car at the back. The road's closed:
// barriers across the side streets, the traffic sent round, people lining both curbs, cheering and filming. It goes
// the length of the boulevard at a walk and turns off at the end, and the crowd drifts away.
// ============================================================
const PARADE = { day: 'Sunday', hours: [12, 16], j: 12, iMid: 10, segs: 5, speed: 1.25, start: [110, 480], crowd: 46, conf: 14 };
const PARADE_FLOATS = [
  { type: 'pickup', col: '#f6c8d8', kind: 'flamingo' },
  { type: 'van', col: '#f2c21c', kind: 'sun' },
  { type: 'pickup', col: '#2c5af8', kind: 'marlin' },
];
const Parade = {
  route: null, run: null, closed: null, doneDay: -1,
  // ---------- the route: the boulevard's longest straight run through the middle ----------
  init() {
    const j = PARADE.j, mid = Math.floor(PARADE.iMid);
    if (!nodeValid(mid, j)) return;
    let a = mid, b = mid;
    const linked = (i0, i1) => nodeNeighbors(i0, j).some(n => n[0] === i1 && n[1] === j);
    // (west from the Coral Crown along the beach first, then east if it runs out)
    while (b - a < PARADE.segs && nodeValid(a - 1, j) && linked(a - 1, a)) a--;
    while (b - a < PARADE.segs && nodeValid(b + 1, j) && linked(b, b + 1)) b++;
    if (b - a < 2) return;
    // (west along it: from the east end to the west, the band on the hotel's side of the road)
    const pts = [];
    for (let i = b; i >= a; i--) pts.push({ x: i * P, z: j * P });
    let L = 0; for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z);
    this.route = { a, b, j, pts, L, h: -Math.PI / 2 };
  },
  // a point along the route, s metres from its start, `lat` metres to the marchers' right
  // (all of it in the westbound lane: clear of anything down the middle of the road)
  at(s, lat = 0) {
    const R = this.route, x = R.pts[0].x - s, z = R.pts[0].z;
    return { x: x, z: z - lat - 3.0, h: R.h };
  },
  on() { const h = Time.hour; return Time.weekday() === PARADE.day && h >= PARADE.hours[0] && h < PARADE.hours[1]; },
  // (the traffic doesn't turn onto the boulevard while it's closed: 08_traffic.js chooseNext)
  closedEdge(a, b) {
    const C = this.closed; if (!C) return false;
    return (a[1] === C.j && b[1] === C.j && Math.min(a[0], b[0]) >= C.a && Math.max(a[0], b[0]) <= C.b) || (b[1] === C.j && b[0] > C.a && b[0] < C.b && a[1] !== C.j);
  },
  // ---------- it starts (out of sight, a little way off) ----------
  update(dt) {
    if (!this.route || Game.state !== 'play') return;
    const R = this.route, PL = Player, mx = (R.a + R.b) / 2 * P, mz = R.j * P, d = Math.hypot(PL.x - mx, PL.z - mz);
    if (!this.run) {
      if (this.on() && this.doneDay !== (Save.d.day || 0) && d > PARADE.start[0] && d < PARADE.start[1] && !Missions.active && Police.heatLevel === 0) this.start();
      return;
    }
    this.tick(dt);
  },
  start() {
    const R = this.route, U = [], self = this;
    this.closed = { a: R.a, b: R.b, j: R.j };
    // (and nobody parks along it)
    this.spots = City.parking.filter(sp => !sp.tag && Math.abs(sp.z - R.j * P) < HR + 4 && sp.x > R.a * P - 10 && sp.x < R.b * P + 10);
    for (const sp of this.spots) { if (sp.car && sp.car !== 'skip' && sp.car.remove && !sp.car.isPlayer) sp.car.remove(); sp.car = null; sp.tag = 'parade'; }
    // the boulevard cleared: its traffic sent round, its parked cars towed for the day
    for (const v of [...Vehicles.list]) {
      if (v.isPlayer || v.remote || v.missionCar) continue;
      if (Math.abs(v.z - R.j * P) < HR + 3 && v.x > R.a * P - 10 && v.x < R.b * P + 10) { if (v.parkedSpot) v.parkedSpot.car = null; v.remove(); }
      else if (v.ai && v.ai.route && v.ai.route.some((n, k) => k && this.closedEdge(v.ai.route[k - 1], n))) Traffic.reroute(v);
    }
    let off = 0;
    const car = (type, o) => {
      const v = Vehicles.spawn(type, R.pts[0].x, R.pts[0].z, R.h, Object.assign({}, o || {}));
      v.remote = this; v.staffCar = true; v.missionCar = true; v.traffic = false; v.ai = null; v.locked = true; v.alarm = false; v.parked = false; v.counted = true; v.asleep = false;
      v.driver = 'npc'; v.drvLook = v.drvLook || fillLook({ wealth: 1 }); v.paradeCar = true;
      return v;
    };
    const walker = (look) => { const p = Peds.spawnAt(R.pts[0].x, R.pts[0].z, { state: 'goto', tag: 'parade', noMind: true, force: true, h: R.h, look }); if (p) { p.speed = PARADE.speed; p.curious = false; p.target = { x: p.x, z: p.z, then: 'stand' }; } return p; };
    // the patrol car out front, lights going
    { const v = car('police'); v.drvLook = fillLook(Object.assign({}, LOOK_COP)); v.siren = false; v.lightsOn = true; U.push({ v, off, lat: 0 }); off += 12; }
    // the banner
    { const pa = walker(fillLook({ shirt: '#f2efe6', pants: '#1d2433' })), pb = walker(fillLook({ shirt: '#f2efe6', pants: '#1d2433' })); U.push({ p: pa, off, lat: 2.2 }, { p: pb, off, lat: -2.2 }); this.banner(); U.push({ banner: true, a: pa, b: pb }); off += 6; }
    // the band: four rows of three
    const band = () => fillLook({ jacket: true, jacketCol: '#1d2c4a', shirt: '#1d2c4a', pants: '#f2efe6', bottomKind: 1, long: true, shoe: 'dress', shoes: '#141414', hat: 'cap', hatCol: '#f2efe6', carry: null, phone: false });
    for (let r = 0; r < 4; r++) { for (let c = -1; c <= 1; c++) { const p = walker(band()); if (p) U.push({ p, off, lat: c * 1.6, band: true }); } off += 1.8; }
    this.bandOff = off - 4; off += 8;
    // the floats, the lowriders, the dancers
    PARADE_FLOATS.forEach((F, k) => {
      const v = car(F.type, { color: F.col }); this.dress(v, F.kind); U.push({ v, off, lat: 0, float: F.kind }); off += 16;
      if (k === 0) { for (let n = 0; n < 6; n++) { const p = walker(fillLook({ fem: n % 2 === 0, shirt: pick(['#ff4898', '#f2c21c', '#30ff50', '#2c6cff', '#ff7a10']), shorts: true, wealth: 1 })); if (p) U.push({ p, off: off + (n >> 1) * 1.6, lat: (n % 2 ? 1 : -1) * 2, dancer: true }); } off += 8; }
      if (k === 1) { for (let n = 0; n < 3; n++) { const v2 = car(pick(['sedan', 'muscle', 'coupe'])); Mods.apply(v2, { paint: pick(MOD_COLORS)[1], finish: 'candy', rim: 'wire', rimCol: '#f2f5f8', tyre: 'white', front: 'chrome', stance: 3, hydro: true, livery: 'pin', paint2: '#e0b84a' }); U.push({ v: v2, off, lat: 0, low: true, hop: rand(2, 6) }); off += 9; } off += 4; }
    });
    // the patrol car at the back
    { const v = car('police'); v.drvLook = fillLook(Object.assign({}, LOOK_COP)); v.siren = false; v.lightsOn = true; U.push({ v, off, lat: 0 }); }
    this.run = { U, head: off + 2, len: off + 2, t: 0, crowd: [], beat: 0, conf: 0, sweep: 0 };
    // the crowd along both curbs, and barriers across the side streets
    this.crowdUp();
    this.barriers(true);
    self.place(0);
  },
  // the floats' decorations, on the truck's bed or roof
  dress(v, kind) {
    const g = new THREE.Group(), y = v.model.roofY || 1.9, M = (c, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: e });
    // a skirt of bunting round it
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(v.t.Wd + 0.1, 0.5, v.t.L - 0.2), M(0xffffff)); skirt.position.set(0, 0.55, v.t.mo); g.add(skirt);
    const cols = [0xff4898, 0xf2c21c, 0x30c0ff, 0x30ff50];
    for (let k = 0; k < 10; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 3), M(cols[k % 4])); f.rotation.x = Math.PI; f.position.set((k % 2 ? 1 : -1) * (v.t.Wd / 2 + 0.06), 0.62, v.t.mo - v.t.L / 2 + 0.6 + (k >> 1) * (v.t.L - 1.2) / 4); g.add(f); }
    const top = y + 0.1;
    if (kind === 'flamingo') {
      const pink = M(0xf27aa8, 0.15);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), pink); body.scale.set(0.8, 0.7, 1.3); body.position.set(0, top + 1.2, v.t.mo - 0.6); g.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.8, 8), pink); neck.position.set(0, top + 2.3, v.t.mo + 0.4); neck.rotation.x = -0.35; g.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), pink); head.position.set(0, top + 3.15, v.t.mo + 0.75); g.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 8), M(0x1a1a1a)); beak.rotation.x = Math.PI / 2 + 0.6; beak.position.set(0, top + 3.0, v.t.mo + 1.05); g.add(beak);
      for (const sx of [-0.2, 0.2]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), pink); leg.position.set(sx, top + 0.4, v.t.mo - 0.6); g.add(leg); }
    } else if (kind === 'sun') {
      const sun = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.25, 24), M(0xffc21c, 0.35)); sun.rotation.x = Math.PI / 2; sun.position.set(0, top + 1.5, v.t.mo); g.add(sun);
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, r = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.8, 4), M(0xff8a10, 0.3)); r.position.set(Math.cos(a) * 1.5, top + 1.5 + Math.sin(a) * 1.5, v.t.mo); r.rotation.z = a - Math.PI / 2; g.add(r); }
      g.userData.spin = sun;
    } else {
      const blue = M(0x2c5af8, 0.1);
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), blue); fish.scale.set(0.6, 0.9, 2.2); fish.position.set(0, top + 1.6, v.t.mo); fish.rotation.x = -0.5; g.add(fish);
      const bill = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.4, 8), M(0x18389c)); bill.rotation.x = Math.PI / 2 - 0.5; bill.position.set(0, top + 2.5, v.t.mo + 1.6); g.add(bill);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.9, 3), blue); tail.rotation.x = -Math.PI / 2 - 0.5; tail.position.set(0, top + 0.8, v.t.mo - 1.5); g.add(tail);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.0, 3), M(0x18389c)); fin.position.set(0, top + 2.3, v.t.mo - 0.2); g.add(fin);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    v.body.add(g); v.paradeDeco = g;
  },
  banner() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = '#18389c'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#f2c21c'; x.fillRect(0, 6, 512, 6); x.fillRect(0, 84, 512, 6);
    x.fillStyle = '#f2efe6'; x.font = '900 52px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('COBALT BAY DAY', 256, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 }));
    scene.add(this.bannerMesh);
  },
  crowdUp() {
    const R = this.route, run = this.run;
    for (let k = 0; k < PARADE.crowd; k++) {
      const side = k % 2 ? 1 : -1, s = rand(10, R.L - 10), x = R.pts[0].x - s, z = R.j * P + side * (HR + rand(0.8, 2.6));
      if (!pointFree(x, z, 0.4)) continue;
      const p = Peds.spawnAt(x, z, { state: 'stand', tag: 'parade', noMind: true, force: true, h: side > 0 ? Math.PI : 0, look: { wealth: Math.random() < 0.7 ? 0 : 1 } });
      if (!p) continue;
      p.standH = side > 0 ? Math.PI : 0; p.wantH = p.standH; p.curious = false;
      if (Math.random() < 0.3) { p.state = 'film'; p.filmAt = { x, z: R.j * P }; p.timer = 1e9; }
      run.crowd.push(p);
    }
  },
  barriers(on) {
    if (!on) { if (this.bar) { scene.remove(this.bar); this.bar.geometry.dispose(); this.bar = null; } return; }
    const R = this.route, geos = [];
    const one = (x, z, rot) => { const g = new THREE.BoxGeometry(3.2, 0.25, 0.12); g.rotateY(rot); g.translate(x, 1.0, z); geos.push(g); for (const e of [-1.3, 1.3]) { const l = new THREE.BoxGeometry(0.1, 1.0, 0.5); l.translate(e, 0, 0); l.rotateY(rot); l.translate(x, 0.5, z); geos.push(l); } };
    for (let i = R.a; i <= R.b; i++) for (const sd of [-1, 1]) {
      if (!nodeValid(i, R.j + sd)) continue;
      for (const lx of [-3.5, 0, 3.5]) one(i * P + lx, R.j * P + sd * (HR + 2), 0);
    }
    for (const i of [R.a, R.b]) for (const lz of [-3.5, 0, 3.5]) one(i * P + (i === R.a ? -1 : 1) * (HR + 2), R.j * P + lz, Math.PI / 2);
    const g = mergeGeos(geos.map(geo => ({ geo, mat: M4(0, 0, 0), col: C(0xf2efe6) })));
    this.bar = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(this.bar);
    geos.forEach(o => o.dispose());
  },
  // ---------- along the boulevard at a walk ----------
  place(dt) {
    const run = this.run, R = this.route;
    for (const u of run.U) {
      if (u.banner) continue;
      const s = run.head - u.off;
      if (s > R.L + 8) { if (u.v && !u.v.removed) u.v.remove(); if (u.p && !u.p.removed) u.p.remove(); u.gone = true; continue; }
      const q = this.at(Math.max(0, s), u.lat);
      if (u.v && !u.v.removed) {
        const v = u.v, ds = Math.hypot(q.x - v.x, q.z - v.z);
        v.x = q.x; v.z = q.z; v.h = q.h; v.y = groundHeight(q.x, q.z); v.vx = Math.sin(q.h) * PARADE.speed; v.vz = Math.cos(q.h) * PARADE.speed;
        v.wheelSpin = (v.wheelSpin || 0) + ds / v.t.wr;
        if (v.paradeDeco && v.paradeDeco.userData.spin) v.paradeDeco.userData.spin.rotation.y += dt * 0.6;
        // (now and then a lowrider hops for the crowd)
        if (u.low && v.hydro) { if ((u.hop -= dt) <= 0) { u.hop = rand(3, 7); u.vy = rand(1.6, 2.6); } u.y = Math.max(0, (u.y || 0) + (u.vy || 0) * dt); u.vy = (u.vy || 0) - 9.8 * dt; if (u.y <= 0) { u.y = 0; u.vy = 0; } v.hopP = Math.asin(clamp(u.y / (v.t.wbase || 2.7), 0, 0.5)); v.hopY = (v.t.b || 1.3) * Math.sin(v.hopP); }
      } else if (u.p && !u.p.removed && !u.p.dead && !u.p.rag) {
        const p = u.p, a = this.at(Math.max(0, s + 0.9), u.lat);
        // (in their places from the start)
        if (!u.init) { u.init = true; const q0 = this.at(Math.max(0, s), u.lat); p.x = q0.x; p.z = q0.z; p.h = p.wantH = q0.h; }
        // (keeping their places: a touch quicker when they've dropped behind, a touch slower when they're ahead)
        const q0 = this.at(Math.max(0, s), u.lat), lag = (p.x - q0.x) * Math.sin(R.h) * -1 + (p.z - q0.z) * Math.cos(R.h) * -1;
        if (p.state === 'goto' || p.state === 'stand' || p.state === 'flee' || p.state === 'idle' || p.state === 'wait') { p.state = 'goto'; p.panic = false; p.target = { x: a.x, z: a.z, then: 'stand' }; p.speed = PARADE.speed * clamp(1 + lag * 0.45, 0.6, 2.0); }
      }
    }
    // the banner between its two bearers
    const B = run.U.find(u => u.banner);
    if (B && this.bannerMesh) { const a = B.a, b = B.b; if (a && b && !a.removed && !b.removed) { this.bannerMesh.visible = true; this.bannerMesh.position.set((a.x + b.x) / 2, groundHeight(a.x, a.z) + 2.0, (a.z + b.z) / 2); this.bannerMesh.rotation.y = R.h + Math.PI; } else this.bannerMesh.visible = false; }
  },
  tick(dt) {
    const run = this.run, R = this.route, PL = Player;
    run.t += dt;
    // (anything that's found its way onto the closed stretch: gone if nobody's looking, else it waits)
    if ((run.sweep = (run.sweep || 0) - dt) <= 0) {
      run.sweep = 0.5;
      // (the stretch the parade's on: nothing in it at all; the rest of the closed road: sent off it)
      const x1 = this.at(Math.max(0, run.head + 12)).x, x0 = this.at(Math.max(0, run.head - run.len - 12)).x;
      for (const v of [...Vehicles.list]) {
        if (v.isPlayer || v.paradeCar || v.remote || v.dead || v === Player.vehicle) continue;
        if (Math.abs(v.z - R.j * P) > HR + 1 || v.x < R.a * P - 4 || v.x > R.b * P + 4) continue;
        if ((v.x > Math.min(x0, x1) && v.x < Math.max(x0, x1)) || !Traffic.visible(v.x, v.z, 0.3)) { if (v.missionCar) continue; if (v.parkedSpot) v.parkedSpot.car = null; v.remove(); }
        else if (v.ai && v.ai.mode === 'traffic' && !v.paradeSent) { v.paradeSent = true; Traffic.reroute(v); }
      }
    }
    run.head += PARADE.speed * dt;
    this.place(dt);
    const band = this.at(Math.max(0, run.head - this.bandOff)), near = d2(PL.x, PL.z, band.x, band.z) < 220 * 220;
    // the band: a marching cadence, the bass drum on the one and three, the horns over the top
    if (near && Audio.ready) {
      run.beat += dt;
      if (run.beat >= 0.5) {
        run.beat -= 0.5; run.n = (run.n || 0) + 1;
        const t = Audio.ctx.currentTime, k = Audio.att(band.x, band.z) * 0.7;
        Audio.noise(t, 0.08, 0.16 * k, 'bandpass', 1800, 0.9);
        if (run.n % 2) Audio.tone(t, 62, 0.22, 0.35 * k, 'sine');
        const tune = [392, 392, 523, 494, 440, 392, 330, 392];
        if (run.n % 8 < 6) Audio.tone(t, tune[run.n % tune.length], 0.42, 0.06 * k, 'sawtooth');
      }
    }
    // confetti off the floats, cheering as they pass
    for (const u of run.U) {
      if (!u.float || !u.v || u.v.removed) continue;
      if (near && Math.random() < dt * PARADE.conf) for (let n = 0; n < 3; n++) FX.smokeSys.emit(u.v.x + rand(-1, 1), (u.v.y || 0) + 3.5, u.v.z + rand(-1, 1), rand(-2, 2), rand(1, 3), rand(-2, 2), rand(1.8, 3), 0.12, 0.12, ...pick([[1, 0.3, 0.6], [1, 0.8, 0.1], [0.2, 0.7, 1], [0.3, 1, 0.4]]), 1, 0.8, 1.6);
      for (const p of run.crowd) if (!p.removed && Math.abs(p.x - u.v.x) < 6 && Math.random() < dt * 0.8) p.waveT = 2.5;
    }
    // the tail's off the end: the road reopens, the crowd drifts away
    if (run.U.every(u => u.banner || u.gone)) this.finish();
  },
  finish() {
    const run = this.run;
    for (const p of run.crowd) if (!p.removed) { p.tag = null; p.state = 'idle'; p.timer = rand(2, 8); }
    for (const u of run.U) { if (u.v && !u.v.removed) u.v.remove(); if (u.p && !u.p.removed) u.p.remove(); }
    if (this.bannerMesh) { scene.remove(this.bannerMesh); this.bannerMesh = null; }
    this.barriers(false);
    for (const sp of this.spots || []) if (sp.tag === 'parade') sp.tag = null;
    this.spots = null;
    this.closed = null; this.run = null; this.doneDay = Save.d.day || 0;
  },
  blips() {
    const R = this.route;
    if (!R || !(this.run || this.on())) return [];
    const q = this.run ? this.at(Math.min(R.L, Math.max(0, this.run.head - this.bandOff))) : this.at(0);
    return [{ x: q.x, z: q.z, glyph: '🎺', color: '#f2c21c', small: !this.run, name: 'The Cobalt Bay Day parade', desc: this.run ? 'Coming down the boulevard now' : 'Sunday afternoons on the beach boulevard' }];
  },
};
