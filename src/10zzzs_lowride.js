// ============================================================
// V220: lowrider night. Saturdays from seven till midnight the lowrider clubs take over the nearest big car park to
// Slow Roll Customs (a burger drive-in's lot in the Old Quarter): a dozen lowriders parked nose out in candy paint and metal flake, wire wheels and whitewalls, some
// sitting three-wheel on their hydraulics, people about filming, a couple dancing to the music from someone's trunk.
// Every so often one of the clubs' cars rolls into the hop pit and hops, and the caller calls the height.
// The hop-off: roll into the pit in anything with hydraulics (Slow Roll fits them) and T: twenty seconds to get it as
// high as you can. Tap Z just as the wheels come back down and each hop goes higher; tap too soon or too late and the
// rhythm's gone. The night's best (in inches) to beat; beat it and it's $1,500 and the trophy, and your best is kept.
// ============================================================
const LOWRIDE = { day: 'Saturday', hours: [19, 24], near: 170, far: 280, entry: 100, prize: 1500, time: 20, pit: { w: 4.2, l: 8 }, g: 9.8, v0: 2.4, dv: 0.42, vmax: 5.6, win: 0.32, cars: 11 };
const LOWRIDE_CLUBS = ['Bay Royals', 'Calder Kings', 'Low & Slow', 'Candy Coast', 'Westside Classics'];
const LOWRIDE_NAMES = ['Big Mike', 'Lupe', 'Tavo', 'Nena', 'Chuy', 'Ramon', 'Dee', 'Santos', 'Yesi', 'Mando'];
const Lowride = {
  site: null, built: false, cars: [], crowd: [], props: [], hop: null, npc: null, npcT: 8, best: null,
  S() { return Save.d.lowride || (Save.d.lowride = { best: 0, wins: 0, tries: 0, earned: 0 }); },
  on() { const h = Time.hour; return Time.weekday() === LOWRIDE.day && h >= LOWRIDE.hours[0] && h < LOWRIDE.hours[1]; },
  // ---------- the lot: the nearest proper car park to Slow Roll Customs with two rows and an aisle ----------
  init() {
    const home = { x: 459, z: 578 }, groups = new Map();
    const inMarket = (x, z) => (City.markets || []).some(M => x > M.x0 - 4 && x < M.x1 + 4 && z > M.z0 - 4 && z < M.z1 + 4);
    for (const s of City.parking) {
      if (s.kind !== 'lot' || s.tag || inMarket(s.x, s.z)) continue;
      const k = Math.floor(s.x / P) + ',' + Math.floor(s.z / P);
      (groups.get(k) || groups.set(k, []).get(k)).push(s);
    }
    const fy = typeof FightNight !== 'undefined' && FightNight.site;
    let best = null, bd = Infinity;
    for (const L of groups.values()) {
      if (L.length < 10) continue;
      if (fy && L.some(s => d2(s.x, s.z, fy.x, fy.z) < 40 * 40)) continue;
      const cx = L.reduce((a, s) => a + s.x, 0) / L.length, cz = L.reduce((a, s) => a + s.z, 0) / L.length;
      const pit = this.findPit(L, cx, cz);
      if (!pit) continue;
      const d = d2(cx, cz, home.x, home.z);
      if (d < bd) { bd = d; best = { x: cx, z: cz, spots: L, pit }; }
    }
    if (!best) return;
    const s = this.site = best;
    s.y = groundHeight(s.pit.x, s.pit.z);
    // the pit: a box sprayed on the asphalt, HOP PIT along its end
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
    g.strokeStyle = 'rgba(244,214,96,0.9)'; g.lineWidth = 10; g.strokeRect(8, 8, 240, 496);
    g.fillStyle = 'rgba(244,214,96,0.9)'; g.font = '900 44px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(128, 470); g.fillText('HOP PIT', 0, 0); g.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(LOWRIDE.pit.w, LOWRIDE.pit.l).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.y = s.pit.h; m.position.set(s.pit.x, s.y + 0.03, s.pit.z); m.visible = false; scene.add(m); this.props.push(m);
  },
  // a clear stretch of the aisle, lined up with the rows, away from every stall
  findPit(L, cx, cz) {
    const h = L[0].h, ax = Math.cos(h), az = -Math.sin(h);
    for (const off of [0, 6, -6, 12, -12]) {
      const x = cx + ax * off, z = cz + az * off;
      if (L.some(s => d2(s.x, s.z, x, z) < 5 * 5)) continue;
      let ok = true;
      for (const u of [-1, 0, 1]) for (const w of [-1, 1]) { const px = x + Math.sin(h) * u * 4 + ax * w * 2.2, pz = z + Math.cos(h) * u * 4 + az * w * 2.2; if (!pointFree(px, pz, 0.6)) ok = false; }
      if (ok) return { x, z, h };
    }
    return null;
  },
  inPit(v) {
    const p = this.site && this.site.pit; if (!p || !v) return false;
    const dx = v.x - p.x, dz = v.z - p.z, fx = Math.sin(p.h), fz = Math.cos(p.h);
    return Math.abs(dx * fx + dz * fz) < LOWRIDE.pit.l / 2 && Math.abs(dx * fz - dz * fx) < LOWRIDE.pit.w / 2 + 0.3;
  },
  // ---------- the scene ----------
  build() {
    const s = this.site; this.built = true;
    for (const p of this.props) p.visible = true;
    const R = mulberry32(((Save.d.day || 0) + 11) * 613);
    // the lot's own parked cars make way
    for (const sp of s.spots) { if (sp.car && sp.car.remove && !sp.car.isPlayer) sp.car.remove(); sp.car = null; sp.tag = 'lowride'; }
    for (const o of [...Vehicles.list]) if (!o.isPlayer && o.parked && d2(o.x, o.z, s.x, s.z) < 30 * 30) o.remove();
    // the clubs' cars, nose out, every other stall
    const spots = s.spots.filter((sp, i) => i % 2 === 0).slice(0, LOWRIDE.cars);
    const types = ['sedan', 'muscle', 'coupe', 'sedan', 'compact', 'ssedan', 'pickup'];
    spots.forEach((sp, i) => {
      const type = types[i % types.length], v = Vehicles.spawn(type, sp.x, sp.z, sp.h + Math.PI, { parked: true });
      const col = MOD_COLORS[Math.floor(R() * MOD_COLORS.length)][1], col2 = MOD_COLORS[Math.floor(R() * MOD_COLORS.length)][1];
      Mods.apply(v, { paint: col, finish: R() < 0.6 ? 'candy' : 'flake', paint2: col2, livery: ['pin', 'flames', 'pin', 'roof', 'lower'][Math.floor(R() * 5)], rim: R() < 0.7 ? 'wire' : 'dish', rimCol: R() < 0.6 ? '#f2f5f8' : '#c8a040', tyre: 'white', front: 'chrome', stance: R() < 0.5 ? 2 : 3, hydro: true, plate: 'classic', neon: R() < 0.4 ? MOD_NEON[1 + Math.floor(R() * (MOD_NEON.length - 1))][1] : null, tint: 2 });
      v.alarm = false; v.lowride = true; v.driver = 'idle'; v.updateLights(true);
      // (some sit three-wheel, a corner up on the rams)
      if (v.hydro && R() < 0.35) { v.hydro.y = 0.06; v.hydro.r = (R() < 0.5 ? -1 : 1) * 0.08; v.hydro.p = -0.05; v.syncVisual(0); }
      v.club = LOWRIDE_CLUBS[i % LOWRIDE_CLUBS.length]; v.owner = LOWRIDE_NAMES[i % LOWRIDE_NAMES.length];
      this.cars.push(v);
    });
    // people about: among the cars, filming the pit, a couple dancing
    const p0 = s.pit, fx = Math.sin(p0.h), fz = Math.cos(p0.h);
    for (let k = 0; k < 18; k++) {
      const a = R() * TAU, r = 6.5 + R() * 6, x = p0.x + Math.cos(a) * r, z = p0.z + Math.sin(a) * r;
      if (!pointFree(x, z, 0.4) || Math.abs((x - p0.x) * fz - (z - p0.z) * fx) < 3.2) continue;
      const p = Peds.spawnAt(x, z, { state: 'stand', tag: 'lowride', noMind: true, force: true, h: Math.atan2(p0.x - x, p0.z - z), look: { wealth: R() < 0.8 ? 0 : 1 } });
      if (!p) continue;
      p.standH = Math.atan2(p0.x - x, p0.z - z); p.wantH = p.standH; p.curious = false; p.home = { x, z };
      if (k < 3) { p.state = 'party'; p.partyH = p.standH + (R() - 0.5); p.dancer = true; }
      else if (R() < 0.3) { p.state = 'film'; p.filmAt = { x: p0.x, z: p0.z }; p.timer = 1e9; }
      this.crowd.push(p);
    }
    this.best = this.best && this.best.day === (Save.d.day || 0) ? this.best : { day: Save.d.day || 0, inches: 0, who: null };
    this.npcT = 6;
  },
  unbuild() {
    this.built = false;
    for (const p of this.props) p.visible = false;
    for (const sp of this.site.spots) if (sp.tag === 'lowride') sp.tag = null;
    for (const o of [...this.cars, ...this.crowd]) if (o && !o.removed && o !== Player.vehicle) o.remove();
    this.cars = []; this.crowd = []; this.npc = null;
  },
  // ---------- every frame ----------
  update(dt) {
    const s = this.site;
    if (!s || Game.state !== 'play') return;
    const PL = Player, v = PL.vehicle, px = v ? v.x : PL.x, pz = v ? v.z : PL.z, dd = d2(px, pz, s.pit.x, s.pit.z);
    if (!this.built && this.on() && dd < LOWRIDE.near * LOWRIDE.near && !Missions.active) this.build();
    else if (this.built && !this.hop && (dd > LOWRIDE.far * LOWRIDE.far || (!this.on() && dd > 90 * 90))) this.unbuild();
    if (!this.built) return;
    // the clubs take turns in the pit while you're not in it
    if (this.hop) this.tick(dt);
    else this.npcTick(dt);
  },
  // one of theirs: out of its stall into the pit (the body only: the car stays put), a few hops, the caller calls it
  npcTick(dt) {
    const N = this.npc;
    if (!N) {
      if ((this.npcT -= dt) > 0 || !this.cars.length) return;
      const v = this.cars[Math.floor(Math.random() * this.cars.length)];
      if (!v || v.removed || !v.hydro) { this.npcT = 4; return; }
      this.npc = { v, t: 0, taps: 0, combo: 0, best: 0, skill: rand(0.55, 0.85), H: v.hydro, land: Game.time, hy: 0, vy: 0 };
      return;
    }
    N.t += dt;
    const H = N.H;
    this.fly(H, dt, N);
    // (their timing: good most of the time)
    if (N.hy <= 0.001 && Game.time - N.land > 0.08 && Game.time - N.land < LOWRIDE.win && !N.tapped) { N.tapped = true; this.kick(H, N, Math.random() < N.skill); }
    N.v.syncVisual(0);
    if (N.t > 9) {
      const inches = Math.round(N.best * 39.37);
      this.rest(N); N.v.syncVisual(0);
      if (inches > this.best.inches) { this.best.inches = inches; this.best.who = `${N.v.owner}, ${N.v.club}`; }
      if (d2(Player.x, Player.z, this.site.pit.x, this.site.pit.z) < 60 * 60) HUD.toast(`Hop pit: ${N.v.owner} (${N.v.club}) ${inches} inches${inches >= this.best.inches ? ': tonight\'s best' : ''}`);
      this.npc = null; this.npcT = rand(14, 26);
    }
  },
  // the front in the air: the rams fire it up, gravity brings it down, and it pivots on the back wheels (the
  // height is the front wheels' off the ground)
  fly(H, dt, st) {
    st.vy -= LOWRIDE.g * dt; st.hy += st.vy * dt;
    if (st.hy <= 0) {
      if (st.vy < -0.6) { st.land = Game.time; st.tapped = false; Audio.hydro && Audio.hydro(st.v.x, st.v.z, 0.5); }
      st.hy = 0; st.vy = 0;
    }
    const v = st.v, T = v.t, wb = (T.a || 1.4) + (T.b || 1.4), th = Math.asin(clamp(st.hy / wb, 0, 0.62));
    v.hopP = th; v.hopY = (T.b || 1.4) * Math.sin(th);
    H.y = st.hy > 0 ? 0.05 : 0; H.p = 0; H.r = 0; H.vy = 0;
    st.best = Math.max(st.best, st.hy);
  },
  rest(st) { const H = st.H; st.hy = 0; st.vy = 0; H.y = 0; H.vy = 0; H.p = 0; H.r = 0; st.v.hopP = 0; st.v.hopY = 0; },
  // a tap of the switch: right on the landing and the next one goes higher; off the beat and it's back to small hops
  kick(H, st, good) {
    if (st.hy > 0.02) { st.combo = Math.max(0, st.combo - 2); return false; }
    st.combo = good ? st.combo + 1 : 0;
    st.vy = Math.min(LOWRIDE.vmax, LOWRIDE.v0 + LOWRIDE.dv * st.combo);
    st.taps++;
    Audio.hydro && Audio.hydro(st.v ? st.v.x : Player.x, st.v ? st.v.z : Player.z, 1);
    return true;
  },
  // ---------- you in the pit ----------
  canHop() { const v = Player.vehicle; return !!(this.built && v && Player.state === 'car' && !this.hop && !this.npc && this.inPit(v) && v.speed < 0.6); },
  prompt(key) {
    if (!this.canHop()) return null;
    const v = Player.vehicle;
    if (!v.hydro) return 'No hydraulics, no hop: Slow Roll Customs can fit them';
    return `${key('T')} Hop-off: ${fmtMoney(LOWRIDE.entry)} · tonight's best ${this.best.inches ? `${this.best.inches} in` : 'nobody yet'}`;
  },
  tryT() {
    if (!this.canHop()) return false;
    const v = Player.vehicle;
    if (!v.hydro) { HUD.toast('No hydraulics, no hop: Slow Roll Customs in Calder Flats can fit them'); return true; }
    if (!Money.can(LOWRIDE.entry)) { HUD.toast(`It's ${fmtMoney(LOWRIDE.entry)} to hop`); return true; }
    Money.pay(LOWRIDE.entry); this.S().tries++;
    this.hop = { v, H: v.hydro, t: 0, taps: 0, combo: 0, best: 0, land: Game.time - 0.1, hy: 0, vy: 0 };
    this.rest(this.hop);
    HUD.toast('Twenty seconds: tap Z as the wheels touch down');
    return true;
  },
  // (Mods.update leaves your rams alone while you're hopping: 06f_mods.js)
  tap() { const J = this.hop; if (!J) return; const good = Game.time - J.land < LOWRIDE.win; this.kick(J.H, J, good); },
  tick(dt) {
    const J = this.hop, v = J.v;
    if (v.removed || Player.vehicle !== v || !this.inPit(v) || v.speed > 2) { this.finish('You left the pit'); return; }
    J.t += dt;
    if (Input.pressed.has('KeyZ') || (Input.touch && Input.touch.tapped && Input.touch.tapped.has('tHydro'))) this.tap();
    this.fly(J.H, dt, J);
    const now = Math.round(J.best * 39.37);
    HUD.mission('Hop-off', `${Math.max(0, Math.ceil(LOWRIDE.time - J.t))} s · best ${now} in · tonight's best ${this.best.inches} in${this.best.who ? ` (${this.best.who})` : ''}`);
    if (J.t >= LOWRIDE.time) this.finish();
  },
  finish(why) {
    const J = this.hop; this.hop = null; HUD.mission(null);
    if (!J) return;
    this.rest(J);
    if (why) { HUD.toast(why); return; }
    const S = this.S(), inches = Math.round(J.best * 39.37), beat = inches > this.best.inches;
    S.best = Math.max(S.best, inches);
    if (beat) {
      this.best.inches = inches; this.best.who = 'You';
      S.wins++; S.earned += LOWRIDE.prize; Game.addCash(LOWRIDE.prize); Audio.cash && Audio.cash();
      HUD.big('Hop-off', `${inches} inches: tonight's best · +${fmtMoney(LOWRIDE.prize)} and the trophy`, 'good');
      if (typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: `${inches} inches at the hop pit tonight 🏆 Calder Flats stand up`, likes: 120 + inches * 6 });
      for (const p of this.crowd) if (!p.removed && Math.random() < 0.6) p.waveT = 3;
    } else HUD.big('Hop-off', `${inches} inches · tonight's best is ${this.best.inches} (${this.best.who})`);
    return inches;
  },
  blips() {
    const s = this.site;
    if (!s || !this.on()) return [];
    return [{ x: s.pit.x, z: s.pit.z, glyph: '⬆', color: '#e0b84a', small: true, name: 'Lowrider night', desc: 'Saturdays 7 pm to midnight: the hop pit' }];
  },
};
