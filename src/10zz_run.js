// ============================================================
// V80: the Sandline Beach Run, Saturday mornings at 8. A 1.5 km race along the wet sand at the water's edge,
// from the start arch near the bungee tower out to a turn flag short of the pier and back. From 7 the runners
// gather at the arch in their bibs; at 8 the horn goes and thirty of them set off, the quick ones at the front.
// You: a bib from the registration table by the arch before the start ($15), then line up. Run (Shift's quicker
// but costs breath). Round the flag and back under the arch: your time, your place, a finisher's medal, and your
// best kept. While you're racing the clock goes by slower, so it's a morning's run and not the whole day.
// ============================================================
const RUN = { day: 5, start: 8, open: 7, x0: 56, x1: 790, z: SHORE_Z - 1.5, price: 15, n: 30, slow: 0.12 };
const BeachRun = {
  built: false, runners: [], race: null, bibDay: -1,
  isDay() { return ((Save.d.day || 0) % 7 + 7) % 7 === RUN.day; },
  init() {
    const y0 = groundHeight(RUN.x0, RUN.z), B = new PBRBuilder();
    const blue = _c('#1f5fb8'), white = _c('#f2efe6'), orange = _c('#f07a1a');
    // the arch across the course, the registration table beside it, the turn flag out by the pier
    for (const s of [-1, 1]) B.box(RUN.x0 - 0.2, RUN.x0 + 0.2, y0, y0 + 4, RUN.z + s * 4 - 0.2, RUN.z + s * 4 + 0.2, blue, RM.fabric);
    B.box(RUN.x0 - 0.18, RUN.x0 + 0.18, y0 + 3.4, y0 + 4.4, RUN.z - 4.2, RUN.z + 4.2, blue, RM.fabric);
    const tx = RUN.x0 - 6, tz = RUN.z - 6;
    B.box(tx - 1.2, tx + 1.2, y0, y0 + 0.8, tz - 0.4, tz + 0.4, white, RM.plastic);
    const fy = groundHeight(RUN.x1, RUN.z);
    B.cyl(RUN.x1, RUN.z, 0.04, 0.04, fy, fy + 3, white, RM.metal, 6);
    B.box(RUN.x1 + 0.04, RUN.x1 + 0.06, fy + 2.2, fy + 3, RUN.z, RUN.z + 1.1, orange, RM.fabric);
    const m = this.mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'beachrun' })); m.castShadow = true; m.visible = false; scene.add(m);
    const c = document.createElement('canvas'); c.width = 512; c.height = 64;
    const g = c.getContext('2d'); g.fillStyle = '#1f5fb8'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#f2efe6'; g.font = '800 40px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SANDLINE BEACH RUN  ·  START / FINISH', 256, 34, 500);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.sign = new THREE.Group();
    for (const s of [-1, 1]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.0), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 })); sg.position.set(RUN.x0 + s * 0.2, y0 + 3.9, RUN.z); sg.rotation.y = s * Math.PI / 2; this.sign.add(sg); }
    this.sign.visible = false; scene.add(this.sign);
    this.askAt = { x: tx, z: tz - 1.3 };
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.mesh) return;
    const h = Time.hour, P = Player, near = Math.hypot(P.x - (RUN.x0 + RUN.x1) / 2, P.z - RUN.z) < 700;
    const on = this.isDay() && h >= RUN.open && h < 10 && near;
    if (on !== this.built) { this.built = on; this.mesh.visible = on; this.sign.visible = on; if (!on) this.clear(); }
    // (out of the running kit once it's all over, or you've driven off)
    if (this.kitSaved && (P.vehicle || !near || (this.race && this.race.me && this.race.me.done && this.race.t - (this.race.me.t || this.race.t) > 25) || (!on && !this.race))) this.kitOff();
    if (!this.built) return;
    const R = this.race;
    // the field gathering at the arch
    if (!R && h < RUN.start && this.runners.length < RUN.n && Humans.free.length > 20) this.spawnRunner();
    // the horn
    if (!R && h >= RUN.start && h < RUN.start + 1.5 && this.runners.length) this.go();
    if (R) this.tick(dt);
  },
  spawnRunner() {
    const i = this.runners.length, row = Math.floor(i / 6), col = i % 6;
    const x = RUN.x0 + 1.5 + row * 1.1, z = RUN.z - 3 + col * 1.2;
    const look = fillLook({ shirt: pick(['#f2efe6', '#e8323a', '#1f5fb8', '#2a8a4a', '#f2c12e', '#16171a', '#ff7ab8']), shorts: true, jacket: false, hat: Math.random() < 0.2 ? 'cap' : false, carry: null, phone: false, backpack: false, shoe: 'sneaker', wealth: 1 });
    const p = Peds.spawnAt(x, z, { state: 'beachrun', tag: 'run', noMind: true, h: Math.PI / 2, look });
    if (!p) return;
    p.run = { pace: rand(2.6, 4.4) * (i < 4 ? 1.12 : 1), leg: 0, lane: rand(-2.5, 2.5), done: false, t: 0, bob: rand(0, 6) };
    p.keepOver = true; p.curious = false;
    this.runners.push(p);
  },
  clear() {
    for (const p of this.runners) if (!p.removed) p.remove();
    this.runners = []; this.race = null; Time.slow = 1;
    HUD.timer && HUD.timer(null);
  },
  go() {
    this.race = { t: 0, finishers: [], me: this.bibDay === (Save.d.day || 0) && Math.abs(Player.x - RUN.x0) < 14 && Math.abs(Player.z - RUN.z) < 8 ? { leg: 0, done: false } : null };
    if (Audio.ready && Audio.ctx) { const t = Audio.ctx.currentTime; Audio.tone(t, 440, 1.2, 0.2, 'square', null, 0.01, 430); }
    if (Math.abs(Player.x - RUN.x0) < 120) HUD.toast('The horn! They\'re off');
    if (this.race.me) { HUD.mission('Sandline Beach Run', 'Out to the flag by the pier and back under the arch'); HUD.hint('run', 'Shift runs harder, but it costs breath. Round the orange flag and back to the arch.'); }
  },
  tick(dt) {
    const R = this.race;
    R.t += dt;
    const me = R.me, P = Player;
    // you: the leg (out to the flag, back), the clock slowed while you race
    if (me && !me.done) {
      Time.slow = RUN.slow;
      HUD.timer && HUD.timer(R.t, true);
      if (me.leg === 0 && P.x > RUN.x1 - 2) { me.leg = 1; HUD.toast('Round the flag: back to the arch'); }
      if (me.leg === 1 && P.x < RUN.x0 && Math.abs(P.z - RUN.z) < 6) this.finish();
      if (Math.abs(P.z - RUN.z) > 40 || P.vehicle) { me.done = true; HUD.mission(null); HUD.timer && HUD.timer(null); HUD.toast('You\'ve dropped out of the race'); Time.slow = 1; }
    } else Time.slow = 1;
    if (R.t > 900) this.clear();
  },
  finish() {
    const R = this.race, me = R.me;
    me.done = true; me.t = R.t;
    const place = R.finishers.length + 1;
    R.finishers.push('you');
    Time.slow = 1;
    HUD.mission(null); HUD.timer && HUD.timer(null);
    const S = Save.d.runs = Save.d.runs || { runs: 0, best: 0, medals: 0 };
    S.runs++; S.medals++; if (!S.best || R.t < S.best) S.best = +R.t.toFixed(1);
    Save.write();
    const mm = Math.floor(R.t / 60), ss = Math.round(R.t % 60);
    HUD.big && HUD.big(`${place}${place === 1 ? 'st' : place === 2 ? 'nd' : place === 3 ? 'rd' : 'th'} of ${this.runners.length + 1}`, `${mm}:${String(ss).padStart(2, '0')} for the 1.5 km. A finisher's medal round your neck`, place <= 3 ? 'ok' : '');
  },
  // the runners
  pedAi(p, dt) {
    const r = p.run, R = this.race;
    if (!r) { p.state = 'idle'; return; }
    if (!R) { p.wantH = Math.PI / 2; p.anim.overW = 0; return; }
    if (r.done) { // walking about after, getting their breath back
      p.wantH = Math.atan2(RUN.x0 - 8 - p.x, RUN.z - 6 - p.z);
      const dx = RUN.x0 - 8 - p.x, dz = RUN.z - 6 - p.z, dl = Math.hypot(dx, dz);
      if (dl > 2) { p.x += dx / dl * 1.1 * dt; p.z += dz / dl * 1.1 * dt; }
      return;
    }
    // out to the flag, round it, back; a little slower toward the end for most
    const tired = r.leg === 1 ? 0.92 : 1, sp = r.pace * tired * (0.97 + 0.03 * Math.sin(R.t * 0.3 + r.bob));
    const tx = r.leg === 0 ? RUN.x1 + 1.5 : RUN.x0 - 3, tz = RUN.z + r.lane * (r.leg === 0 ? 1 : -1) * 0.8;
    const dx = tx - p.x, dz = tz - p.z, dl = Math.hypot(dx, dz);
    p.x += dx / dl * sp * dt; p.z += dz / dl * sp * dt; p.wantH = Math.atan2(dx, dz);
    p.runSpeed = sp;
    if (r.leg === 0 && p.x > RUN.x1) r.leg = 1;
    if (r.leg === 1 && p.x < RUN.x0) { r.done = true; R.finishers.push(p); }
  },
  // the bib table
  atTable() { return this.built && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - this.askAt.x, Player.z - this.askAt.z) < 2; },
  prompt(key) {
    if (!this.atTable()) return null;
    if (this.race || Time.hour >= RUN.start) return 'The Beach Run\'s started: next Saturday at 8';
    if (this.bibDay === (Save.d.day || 0)) return 'Your bib\'s on. Line up at the arch for 8';
    return `${key('E')} A bib for the 8 o'clock Beach Run, 1.5 km ($${RUN.price})`;
  },
  interact() {
    if (!this.atTable() || this.race || Time.hour >= RUN.start || this.bibDay === (Save.d.day || 0)) return false;
    if (!Money.pay(RUN.price)) { HUD.toast('Not enough money'); return true; }
    this.bibDay = Save.d.day || 0;
    Audio.cash && Audio.cash();
    HUD.toast('Into your running kit behind the tent, number 214 pinned on. Line up under the arch for the start at 8');
    this.kitOn();
    return true;
  },
  // your running kit: a bright tech T-shirt, black running shorts, trainers (your own clothes back after)
  kitOn() {
    if (this.kitSaved || !Player.look) return;
    this.kitSaved = Player.look;
    const L = Object.assign({}, Player.look, { jacket: false, hoodie: false, skirt: null, dress: false, shirt: '#ff5a2a', pattern: 0, collar: false, shorts: true, pantLen: 0.3, looseShorts: true, pants: '#16171a', long: false, straight: false, shoe: 'sneaker', carry: null, backpack: false, phone: false, hat: 'cap', hatCol: '#f2efe6' });
    if (Player.slot >= 0) Humans.release(Player.slot); Player.look = L; Player.slot = Humans.alloc(L);
  },
  kitOff() { if (!this.kitSaved) return; const L = this.kitSaved; this.kitSaved = null; if (Player.slot >= 0) Humans.release(Player.slot); Player.look = L; Player.slot = Humans.alloc(L); },
};
