// ============================================================
// V177: drags on the causeway. Late at night (10 till 3) the street-racing crowd takes over the top of the Palm Key
// Causeway's ramp: people along the rails, someone to start it. Pull up on the line in the southbound lane, stop, and
// T: a rival rolls up alongside in the other lane in something about as quick as yours, and it's an eighth of a mile
// flat out to the line painted across the deck. The starter's countdown; go on GO (before it and you've jumped the
// start: the money's theirs). Your reaction time, your time, your speed through the line. Win and you take the pot;
// a run of wins and they start bringing quicker cars and bigger money.
// ============================================================
const DRAG = { hours: [22, 3], len: 201, stakes: [1000, 2000, 4000, 8000], count: 3 };
const DRAG_NAMES = ['Nico', 'Paz', 'Reza', 'Gia', 'Jax', 'Marisol', 'Dev', 'Kenji', 'Lana', 'Rocco', 'Zara', 'Theo'];
const Drags = {
  crowd: [], built: false, race: null, near: false, lineM: null,
  S() { return Save.d.drags || (Save.d.drags = { wins: 0, races: 0, best: null, bestRT: null, earned: 0, streak: 0 }); },
  on() { const h = Time.hour; return h >= DRAG.hours[0] || h < DRAG.hours[1]; },
  // the line, just past the top of the ramp; the finish an eighth of a mile on; the two lanes
  L() { const z = CW.z0 + CW.up + 4; return { x: CW.x, z, fin: z + DRAG.len, me: CW.x - CW.lane, them: CW.x + CW.lane, y: CW.top }; },
  level() { const w = this.S().streak; return w >= 6 ? 3 : w >= 3 ? 2 : w >= 1 ? 1 : 0; },
  init() {
    // the start and finish lines painted across the deck (white, chequered at the finish)
    const L = this.L(), mk = (z, chq) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d');
      g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 256, 32);
      if (chq) { g.fillStyle = '#111'; for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) g.fillRect(i * 16, j * 16, 16, 16); }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(CW.lane * 4 + 0.4, chq ? 1.2 : 0.45), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, transparent: true, opacity: 0.92, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.rotation.x = -Math.PI / 2; m.position.set(L.x, cwY(L.x, z) + 0.03, z); m.receiveShadow = true; scene.add(m); return m;
    };
    this.lineM = [mk(L.z, false), mk(L.fin, true)];
    for (const m of this.lineM) m.visible = false;
  },
  update(dt) {
    if (typeof CW === 'undefined' || !CW.ready) return;
    const L = this.L(), P = Player, v = P.vehicle, px = v ? v.x : P.x, pz = v ? v.z : P.z;
    const near = this.on() && Math.abs(px - L.x) < 300 && pz > L.z - 300 && pz < L.fin + 300;
    if (near !== this.built) { if (near) this.build(); else if (!this.race) this.unbuild(); }
    this.near = false;
    if (this.race) { this.tick(dt); return; }
    if (!this.built || !v) return;
    // on the line in the southbound lane, stopped
    if (this.carOk(v) && Math.abs(v.x - L.me) < 1.6 && v.z > L.z - 7 && v.z < L.z + 0.5 && v.speed < 1 && Math.abs(wrapAngle(v.h)) < 0.3 && !Missions.active && !Missions.job) this.near = true;
  },
  carOk(v) { return v && !v.dead && !v.t.air && !v.t.boat && !v.t.moto && !v.t.tracked && !v.t.bus && !v.t.police && !v.policeUnit && v.t.mass < 2600; },
  build() {
    this.built = true;
    for (const m of this.lineM) m.visible = true;
    const L = this.L(), look = () => randomLook();
    // along the rails both sides of the line, and the starter on the right-hand side a few metres up
    const spots = [[-5.2, -6], [-5.4, -2], [-5.1, 3], [5.2, -5], [5.4, -1], [5.3, 4], [-5.3, 9], [5.2, 10]];
    for (const [ox, oz] of spots) {
      const p = Peds.spawnAt(L.x + ox, L.z + oz, { state: 'sky', tag: 'drag', noMind: true, h: ox < 0 ? Math.PI / 2 : -Math.PI / 2, look: look() });
      if (!p) continue;
      p.fixY = cwY(L.x, L.z + oz); p.wantH = p.h; p.keepOver = true; p.curious = false; p.srCrowd = true; this.crowd.push(p);
    }
    const st = Peds.spawnAt(L.x + 4.8, L.z + 7, { state: 'sky', tag: 'drag', noMind: true, h: -Math.PI / 2 - 0.6, look: fillLook({ jacket: false, hat: 'cap', carry: null, phone: false, backpack: false, wealth: 1, shirt: '#ff4f6e' }) });
    if (st) { st.fixY = cwY(L.x, L.z + 7); st.wantH = st.h; st.keepOver = true; st.curious = false; this.starter = st; this.crowd.push(st); }
  },
  unbuild() {
    this.built = false;
    for (const m of this.lineM) m.visible = false;
    for (const p of this.crowd) if (!p.removed) p.remove();
    this.crowd = []; this.starter = null;
  },
  // tonight's rival: about as quick as yours (power to weight), a bit quicker as your streak grows
  rivalType(v) {
    const pw = t => (t.tq || 300) / (t.mass || 1500), mine = pw(v.t) * (1 + this.level() * 0.04);
    const keys = ['compact', 'sedan', 'pickup', 'suv', 'muscle', 'sports', 'coupe', 'ssedan', 'super', 'ombra', 'hyper', 'orafo'].filter(k => VTYPES[k]);
    keys.sort((a, b) => Math.abs(pw(VTYPES[a]) - mine) - Math.abs(pw(VTYPES[b]) - mine));
    return pick(keys.slice(0, 4));
  },
  prompt(key) {
    if (!this.near || this.race) return null;
    const st = DRAG.stakes[this.level()];
    return `${key('T')} Drag race: an eighth of a mile, ${fmtMoney(st)} each, winner takes ${fmtMoney(st * 2)}${this.S().best ? ` · your best ${this.S().best.toFixed(2)} s` : ''}`;
  },
  tryT() {
    if (!this.near || this.race) return false;
    const v = Player.vehicle, st = DRAG.stakes[this.level()];
    if (!Money.can(st)) { HUD.toast(`It's ${fmtMoney(st)} to race: you don't have it`); return true; }
    Money.pay(st);
    const L = this.L(), type = this.rivalType(v);
    // (the strip cleared: nobody else on the causeway's top for now)
    for (const o of [...Vehicles.list]) if (o !== v && !o.isPlayer && o.ai && o.ai.mode === 'cway' && Math.abs(o.x - CW.x) < 12 && o.z > L.z - 40 && o.z < L.fin + 260) o.remove();
    const r = Vehicles.spawn(type, L.them, v.z, 0, { y: cwY(L.x, v.z), color: pick(['#e8e8e8', '#141414', '#c41e1e', '#1e56c4', '#f2c12e', '#6a2bd1', '#2bd17a']) });
    r.ai = { mode: 'drag', look: randomLook() }; r.driver = 'npc'; r.missionCar = true; r.asleep = false; r.throttle = 0; r.handbrake = true;
    this.race = { v, r, stake: st, t: -DRAG.count, rt: null, myT: null, theirT: null, react: rand(0.18, 0.42) - this.level() * 0.03, z0: v.z, sp: 0, name: pick(DRAG_NAMES), done: false, endT: 0 };
    HUD.mission('Causeway drags', `${this.race.name} in the ${r.t.name}: go on GO, an eighth of a mile`);
    HUD.toast(`${this.race.name} pulls up alongside in the ${r.t.name}`);
    return true;
  },
  tick(dt) {
    const R = this.race, L = this.L(), v = R.v, r = R.r;
    if (v.removed || r.removed || Player.vehicle !== v) { this.end('Drag race off'); return; }
    const t0 = R.t; R.t += dt;
    // the countdown: 3, 2, 1, GO (the starter's arms come down on GO)
    if (t0 < 0) {
      const c0 = Math.ceil(-t0), c1 = Math.ceil(-R.t);
      if (c1 !== c0) {
        if (R.t < 0) { HUD.big(String(c1), 'Causeway drags', ''); Audio.beep && Audio.beep(false); }
        else { HUD.big('GO', '', 'good'); Audio.beep && Audio.beep(true); if (this.starter && !this.starter.removed) this.starter.waveT = 1.2; }
      }
      // (over the line before GO: jumped)
      if (R.t < 0 && v.z > L.z + 0.9) { this.jumped(); return; }
      r.throttle = 0; r.handbrake = true;
      return;
    }
    // your reaction: the moment you're on the gas
    if (R.rt === null && (v.throttle > 0.3 || v.z > R.z0 + 0.3)) R.rt = R.t;
    // the rival: launches on their reaction, flat out, holding the lane
    if (!r.dead) {
      if (R.t >= R.react && !R.theirT) { r.handbrake = false; r.throttle = 1; }
      else if (R.theirT) { speedControl(r, Math.max(0, r.fwd - 6)); }
      const s = steerToward(r, L.them, r.z + 25 + Math.max(0, r.fwd) * 0.6, 1.3); r.steer = s.steer;
    }
    // through the line
    if (!R.myT && v.z >= L.fin) { R.myT = R.t; R.sp = v.speed; }
    if (!R.theirT && r.z >= L.fin) R.theirT = R.t;
    if (R.myT && !R.done && (R.theirT || R.t > R.myT + 0.001)) this.result();
    if (R.done) { R.endT += dt; if (R.endT > 4) this.end(null); }
    if (!R.done && R.t > 40) this.end('Drag race abandoned');
  },
  jumped() {
    const R = this.race; R.done = true;
    this.S().races++; this.S().streak = 0;
    HUD.big('Jumped the start', `${R.name} takes the ${fmtMoney(R.stake * 2)}`, 'bad');
    Audio.fail && Audio.fail();
    this.end(null);
  },
  result() {
    const R = this.race, S = this.S(), win = !R.theirT || R.myT < R.theirT;
    R.done = true; S.races++;
    const rt = R.rt === null ? 0 : Math.max(0, R.rt), mph = Units.imp() ? `${Math.round(R.sp * 2.237)} mph` : `${Math.round(R.sp * 3.6)} km/h`;
    const pb = !S.best || R.myT < S.best; if (pb) S.best = +R.myT.toFixed(3);
    if (!S.bestRT || rt < S.bestRT) S.bestRT = +rt.toFixed(3);
    const line = `Reaction ${rt.toFixed(2)} s · ${R.myT.toFixed(2)} s · ${mph}${pb ? ' · your best' : ''}`;
    if (win) {
      S.wins++; S.streak++; S.earned += R.stake; Game.addCash(R.stake * 2); Audio.cash && Audio.cash();
      HUD.big('You win', `${line} · +${fmtMoney(R.stake * 2)}`, 'good');
      if (typeof Live !== 'undefined' && Live.on) { Live.say(pick(['smoked him', 'that launch tho', 'eighth mile king']), null); Live.hype = Math.min(1.6, Live.hype + 0.25); }
      if (S.wins === 1 && typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: `Won my first drag on the causeway 🏁 ${R.myT.toFixed(2)} s`, likes: 180 });
    } else {
      S.streak = 0;
      HUD.big(`${R.name} wins`, `${line} · ${R.name} ${R.theirT.toFixed(2)} s`, 'bad');
    }
  },
  end(msg) {
    const R = this.race; if (!R) return;
    this.race = null; HUD.mission(null);
    if (msg) HUD.toast(msg);
    // the rival cruises on south and is gone once you're clear of it
    const r = R.r;
    if (r && !r.removed && !r.dead) { r.missionCar = false; r.traffic = true; Causeway.start(r, 'S', clamp(Math.round((r.z - CW.z0) / 4) + 4, 8, CW.S.length - 4)); }
  },
  blips() { return this.on() ? [{ x: CW.x, z: this.L().z, glyph: '⚑', color: '#ff4f6e', small: true, name: 'Causeway drags', desc: 'Ten at night till three: the top of the causeway\'s ramp, an eighth of a mile against whoever pulls up alongside' }] : []; },
};
