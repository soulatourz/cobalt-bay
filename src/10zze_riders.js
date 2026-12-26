// ============================================================
// V167: dirt bikes on Coyote Ridge. Ridge Riders, a trailer at the foot of the trail by the landing: three
// Ridgeback 250s for hire ($60, yours till you leave it; $400 if you wreck it). Light, tall and on knobblies, they
// grip on the grass, the dirt and the sand where a road bike slides. And the Ridge Run: ride through the start gate
// at the foot of the trail on one and you're against the clock, up the zigzags through the checkpoints to the
// lookout. Gold, silver and bronze times, cash for a medal, your best time kept.
// ============================================================
const RIDERS = {
  price: 60, wreck: 400,
  pay: [0, 150, 300, 600],          // bronze, silver, gold
  gap: 26,                          // trail points between checkpoints (the trail's points are 3 m apart)
  cpR: 9,                           // how near a checkpoint counts
};
const Riders = {
  site: null, bikes: [], built: false, rent: null, run: null, staff: null,
  S() { return Save.d.riders || (Save.d.riders = { best: null, medal: 0, runs: 0 }); },
  // ---------- the place: beside the trail a little way up from the landing ----------
  layout() {
    const T = RIDGE.trail, a = T[6], b = T[9], fx = b.x - a.x, fz = b.z - a.z, l = Math.hypot(fx, fz) || 1, rx = -fz / l, rz = fx / l;
    const x = a.x + rx * 9, z = a.z + rz * 9;
    this.site = { x, z, h: Math.atan2(-rx, -rz), rx, rz, fx: fx / l, fz: fz / l };
    // the checkpoints: up the trail every so often, the lookout last
    const cps = [];
    for (let i = 8 + RIDERS.gap; i < T.length - 6; i += RIDERS.gap) cps.push({ x: T[i].x, z: T[i].z });
    cps.push({ x: RIDGE.lookout.x, z: RIDGE.lookout.z });
    this.cps = cps;
    this.start = { x: T[8].x, z: T[8].z };
    let len = 0; for (let i = 9; i < T.length; i++) len += Math.hypot(T[i].x - T[i - 1].x, T[i].z - T[i - 1].z);
    // (medal times from the trail's length: gold for a fast rider, bronze for anyone who keeps going)
    this.medals = [0, len / 7, len / 9.5, len / 12].map(t => Math.round(t));
    City.boxes.push({ x0: x - 1.3, x1: x + 1.3, z0: z - 1.3, z1: z + 1.3, h: ridgeGround(x, z) + 2.6, kind: 'solid' });
    // (clear of the scrub, the oaks and the boulders round the trailer and the bikes)
    const clear = (o) => Math.hypot(o.x - (x + this.site.fx * 4), o.z - (z + this.site.fz * 4)) > 9;
    for (const L of [City.trees, City.circles, RIDGE.rocks, RIDGE.trees]) for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; if (o && o.x > RIDGE.x0 && o.x < RIDGE.x1 && o.z > RIDGE.z0 && o.z < RIDGE.z1 && !clear(o)) L.splice(i, 1); }
  },
  init() {
    const s = this.site, y = ridgeGround(s.x, s.z), g = new THREE.Group();
    // the trailer: a box with a stripe, an awning, the sign
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.4), new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.6 })); body.position.y = 1.3; g.add(body);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.25, 2.42), new THREE.MeshStandardMaterial({ color: 0xe8701c, roughness: 0.6 })); stripe.position.y = 1.6; g.add(stripe);
    const awn = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.06, 1.4), new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.7 })); awn.position.set(0, 2.45, 1.8); awn.rotation.x = 0.15; g.add(awn);
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#1d1f24'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#e8701c'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '800 54px "Barlow Semi Condensed", Arial, sans-serif'; x.fillText('RIDGE RIDERS', 256, 48, 490);
    x.fillStyle = '#f2efe6'; x.font = '600 28px "Barlow Semi Condensed", Arial, sans-serif'; x.fillText('RIDERS BIKES · THE RIDGE RUN', 256, 98, 490);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.58), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); sg.position.set(0, 2.0, 1.215); g.add(sg);
    g.position.set(s.x, y, s.z); g.rotation.y = s.h; scene.add(g);
    // the start gate: two posts and a banner across the trail
    const st = this.start, sy = ridgeGround(st.x, st.z), G2 = new THREE.Group(), pm = new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.4, roughness: 0.5 });
    for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 8), pm); p.position.set(sd * 4.2, 1.7, 0); G2.add(p); }
    const bn = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.5, 0.06), new THREE.MeshStandardMaterial({ color: 0xe8701c, roughness: 0.6 })); bn.position.y = 3.2; G2.add(bn);
    G2.position.set(st.x, sy, st.z); G2.rotation.y = Math.atan2(this.site.fx, this.site.fz); scene.add(G2);
  },
  // ---------- the bikes, while you're near ----------
  update(dt) {
    const s = this.site;
    if (!s) return;
    const d = d2(Player.x, Player.z, s.x, s.z);
    if (!this.built && d < 280 * 280) this.build();
    else if (this.built && d > 360 * 360) this.unbuild();
    if (this.rent) this.rentTick(dt);
    this.runTick(dt);
  },
  build() {
    this.built = true; this.bikes = [];
    const s = this.site;
    for (let k = 0; k < 3; k++) {
      // (nose to tail along the trail, with room between: they're 2.15 m long)
      const x = s.x + s.fx * (3 + k * 2.5) + s.rx * 2.2, z = s.z + s.fz * (3 + k * 2.5) + s.rz * 2.2;
      const v = Vehicles.spawn('dirtbike', x, z, s.h + Math.PI / 2, { parked: true });
      v.missionCar = true; v.alarm = false; v.locked = true; v.rental = true; v.dirtHome = { x, z, h: s.h + Math.PI / 2 };
      this.bikes.push(v);
    }
    this.staff = Peds.spawnAt(s.x + s.rx * 1.6 + s.fx * 0.6, s.z + s.rz * 1.6 + s.fz * 0.6, { tag: 'dirt', state: 'idle', force: true, managed: true, h: s.h, look: fillLook({ shirt: '#e8701c', pants: '#2a2c30', hat: 'cap', seed: 7071 }) });
    if (this.staff) { this.staff.timer = 9999; this.staff.keepOver = true; }
  },
  unbuild() {
    this.built = false;
    for (const v of this.bikes) if (!v.removed && !v.isPlayer && v !== (this.rent && this.rent.v)) v.remove();
    this.bikes = [];
    if (this.staff && !this.staff.removed) this.staff.remove();
    this.staff = null;
  },
  atDesk() { const s = this.site; return this.built && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - (s.x + s.rx * 2.2), Player.z - (s.z + s.rz * 2.2)) < 2.6; },
  prompt(key) {
    if (!this.atDesk()) return null;
    if (this.rent) return `${key('E')} Hand the bike back`;
    const S = this.S();
    return `${key('E')} Hire a dirt bike · ${fmtMoney(RIDERS.price)} · yours till you leave it${S.best ? ` · your best Ridge Run ${this.fmt(S.best)}` : ''}`;
  },
  interact() {
    if (!this.atDesk()) return false;
    if (this.rent) { this.endRent(true); return true; }
    if (!Money.can(RIDERS.price)) { HUD.toast(`A bike is ${fmtMoney(RIDERS.price)}: you don't have it`); return true; }
    const v = this.bikes.find(b => !b.removed && !b.dead && !b.isPlayer);
    if (!v) { HUD.toast('They\'re all out: try again in a bit'); return true; }
    Money.pay(RIDERS.price); Audio.cash();
    this.rent = { v, away: 0 };
    v.locked = false; v.missionCar = false; v.parked = false; v.asleep = false;
    Game.enterVehicle(v);
    HUD.say('Ridge Riders', pick(['Helmet\'s on the seat. Ride through the gate and you\'re on the clock.', 'Stay on the trail if you want a time. Off it, mind the boulders and the boar.', 'She\'ll climb anything. Keep your weight forward on the steep bits.']), 4);
    return true;
  },
  rentTick(dt) {
    const R = this.rent, v = R.v;
    if (v.removed) { this.rent = null; return; }
    if (v.dead) { Money.take(RIDERS.wreck); HUD.toast(`You wrecked the bike: ${fmtMoney(RIDERS.wreck)} for the damage`); this.rent = null; return; }
    const far = Player.vehicle !== v && d2(Player.x, Player.z, v.x, v.z) > 250 * 250;
    R.away = far ? R.away + dt : 0;
    if (R.away > 20) this.endRent(true, true);
  },
  endRent(ok, fetched) {
    const R = this.rent;
    if (!R) return;
    this.rent = null;
    const v = R.v;
    HUD.toast(fetched ? 'Ridge Riders fetched their bike back' : 'Bike handed back. Come ride again', 'money');
    if (v.removed || v.dead) return;
    if (Player.vehicle === v) Game.exitVehicle(true);
    const H = v.dirtHome;
    if (H) { v.x = H.x; v.z = H.z; v.h = H.h; v.vx = v.vz = 0; v.y = ridgeGround(H.x, H.z); v.locked = true; v.parked = true; v.missionCar = true; }
  },
  // ---------- the Ridge Run ----------
  onBike() { const v = Player.vehicle; return v && v.t.dirt && !v.dead ? v : null; },
  runTick(dt) {
    const v = this.onBike(), R = this.run;
    if (!R) {
      // (through the gate on a dirt bike, heading up: you're off)
      if (v && !Missions.active && d2(v.x, v.z, this.start.x, this.start.z) < 6 * 6 && v.vx * this.site.fx + v.vz * this.site.fz > 2) this.begin();
      return;
    }
    R.t += dt;
    if (!v || Missions.active) { this.stop('Ridge Run abandoned'); return; }
    const cp = this.cps[R.i];
    if (d2(v.x, v.z, cp.x, cp.z) < RIDERS.cpR * RIDERS.cpR) {
      R.i++; Audio.click && Audio.click(1.6, 0.5);
      if (R.i >= this.cps.length) { this.finish(R.t); return; }
      this.mark();
    }
    if ((R.hud -= dt) <= 0) { R.hud = 0.1; HUD.mission('Ridge Run', `Checkpoint ${R.i + 1}/${this.cps.length} · ${this.fmt(R.t)} · gold ${this.fmt(this.medals[3])}`); }
    if (R.t > this.medals[1] * 2.5) this.stop('Out of time');
  },
  begin() {
    this.run = { t: 0, i: 0, hud: 0 };
    HUD.big('Ridge Run', `Up to the lookout · gold ${this.fmt(this.medals[3])} · silver ${this.fmt(this.medals[2])} · bronze ${this.fmt(this.medals[1])}`, 'good');
    Audio.click && Audio.click(1.2, 0.7);
    this.mark();
  },
  mark() { const cp = this.cps[this.run.i], last = this.run.i === this.cps.length - 1; Markers.add('dirt-cp', cp.x, cp.z, last ? 0x7be093 : 0xe8701c, last ? 5 : 4, 3); },
  stop(msg) { this.run = null; Markers.remove('dirt-cp'); HUD.mission(null); if (msg) HUD.toast(msg); },
  finish(t) {
    const S = this.S(), M = this.medals, medal = t <= M[3] ? 3 : t <= M[2] ? 2 : t <= M[1] ? 1 : 0;
    const pb = !S.best || t < S.best;
    if (pb) S.best = +t.toFixed(2);
    S.runs++;
    // (paid for a better medal than you've had: the difference)
    const gain = medal > S.medal ? RIDERS.pay[medal] - RIDERS.pay[S.medal] : 0;
    if (gain) { Game.addCash(gain); S.medal = medal; Audio.cash && Audio.cash(); }
    this.stop(null);
    HUD.big('Ridge Run', `${this.fmt(t)}${medal ? ` · ${['', 'bronze', 'silver', 'gold'][medal]}` : ''}${pb ? ' · your best' : ''}${gain ? ` · +${fmtMoney(gain)}` : ''}`, medal ? 'good' : 'bad');
    if (typeof Live !== 'undefined' && Live.on) { Live.say(pick(['SEND IT', 'full send up the ridge', 'that line was clean']), null); Live.hype = Math.min(1.6, Live.hype + 0.3); }
  },
  fmt(t) { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`; },
  blips() {
    const s = this.site; if (!s) return [];
    const out = [{ x: s.x, z: s.z, glyph: '▲', color: '#e8701c', small: true, name: 'Ridge Riders', desc: `Dirt bikes for hire, and the Ridge Run up to the lookout${this.S().best ? ` · your best ${this.fmt(this.S().best)}` : ''}` }];
    if (this.run) { const cp = this.cps[this.run.i]; out.push({ x: cp.x, z: cp.z, glyph: '', color: '#e8701c', target: true, name: 'Checkpoint' }); }
    return out;
  },
};
