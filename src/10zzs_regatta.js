// ============================================================
// V185: the Bay Regatta. By day, a start line of buoys off Lighthouse Marina: bring a boat (anything that floats and
// goes: your own, a rental, a jet ski), stop on the line and T, $250 in. Three rivals in speedboats line up beside you
// and it's a lap of the bay through seven gates of buoys (the next pair lit green) and back across the line. First
// takes $1,500, second $700, third $300. Miss a gate and you have to come round for it.
// ============================================================
const REGATTA = {
  start: { x: 960, z: 1150 }, w: 18, entry: 250, prize: [1500, 700, 300], hours: [9, 18.5],
  gates: [[1250, 1220], [1380, 1480], [1250, 1760], [950, 1850], [650, 1720], [600, 1420], [760, 1180]],
  names: ['Reef Runner', 'Salt Dog', 'Blue Comet', 'Wavecutter', 'Mako', 'Sea Biscuit'],
};
const Regatta = {
  race: null, near: false, mesh: null,
  S() { return Save.d.regatta || (Save.d.regatta = { races: 0, wins: 0, best: null, earned: 0 }); },
  open() { const h = Time.hour; return h >= REGATTA.hours[0] && h < REGATTA.hours[1]; },
  init() {
    // the gates: the start/finish line last; each faces the way in from the one before
    const G = REGATTA.gates.concat([[REGATTA.start.x, REGATTA.start.z]]);
    this.gates = G.map(([x, z], i) => { const [px, pz] = i ? G[i - 1] : G[G.length - 1], dx = x - px, dz = z - pz, L = Math.hypot(dx, dz); return { x, z, nx: dx / L, nz: dz / L }; });
    // the buoys: big inflatable race marks (a fat column with a cone and a ball on top), two to a gate
    const geo = wMergeGeos ? wMergeGeos([new THREE.CylinderGeometry(0.75, 1.0, 2.9, 14).translate(0, 0.85, 0), new THREE.ConeGeometry(0.75, 0.8, 14).translate(0, 2.7, 0), new THREE.SphereGeometry(0.28, 10, 8).translate(0, 3.2, 0)].map(g => g.toNonIndexed())) : new THREE.CylinderGeometry(0.75, 1.0, 2.9, 14);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), this.gates.length * 2);
    this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
    const C = new THREE.Color();
    for (let i = 0; i < this.mesh.count; i++) this.mesh.setColorAt(i, C.set('#ff7a2a'));
    this.t = 0;
  },
  boat() { const v = Player.vehicle; return v && v.t.boat && !v.dead && !v.t.airboat ? v : null; },
  update(dt) {
    if (!this.mesh) return;
    const v = this.boat(), P = Player, px = v ? v.x : P.x, pz = v ? v.z : P.z;
    this.t += dt;
    const show = !!this.race || (this.open() && d2(px, pz, REGATTA.start.x, REGATTA.start.z) < 900 * 900 && !!v);
    this.mesh.visible = show;
    if (show) this.drawBuoys();
    this.near = !this.race && !!v && this.open() && d2(v.x, v.z, REGATTA.start.x, REGATTA.start.z) < 20 * 20 && v.speed < 3 && !Missions.active && !Missions.job;
    if (this.race) this.tick(dt);
  },
  drawBuoys() {
    const M = this.M || (this.M = new THREE.Matrix4()), C = this.C || (this.C = new THREE.Color()), R = this.race;
    let k = 0;
    this.gates.forEach((g, i) => {
      for (const sd of [-1, 1]) {
        const x = g.x + g.nz * sd * REGATTA.w / 2, z = g.z - g.nx * sd * REGATTA.w / 2, y = WATER_Y - 0.35 + Math.sin(this.t * 1.6 + i + sd) * 0.08;
        M.makeTranslation(x, y, z); this.mesh.setMatrixAt(k, M);
        const next = R && R.me.gate === i, start = i === this.gates.length - 1;
        this.mesh.setColorAt(k, C.set(next ? '#3aff7a' : start ? '#f2f2f2' : '#ff7a2a'));
        k++;
      }
    });
    this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  },
  prompt(key) {
    if (!this.near) return null;
    return `${key('T')} The Bay Regatta: a lap of the bay against three speedboats · ${fmtMoney(REGATTA.entry)} in, ${fmtMoney(REGATTA.prize[0])} to the winner`;
  },
  tryT() {
    if (!this.near || this.race) return false;
    if (!Money.can(REGATTA.entry)) { HUD.toast(`It's ${fmtMoney(REGATTA.entry)} to enter: you don't have it`); return true; }
    Money.pay(REGATTA.entry);
    this.start(this.boat());
    return true;
  },
  start(v) {
    const S0 = REGATTA.start, g0 = this.gates[0], h = Math.atan2(g0.x - S0.x, g0.z - S0.z), rx = Math.cos(h), rz = -Math.sin(h);
    // (lined up abreast on the line, you on the end)
    v.x = S0.x; v.z = S0.z; v.h = h; v.vx = v.vz = 0;
    const names = REGATTA.names.slice().sort(() => Math.random() - 0.5), lanes = [-5, 0, 5].sort(() => Math.random() - 0.5);
    const rivals = [];
    for (let k = 1; k <= 3; k++) {
      const r = Vehicles.spawn('speedboat', S0.x + rx * k * 7, S0.z + rz * k * 7, h, { color: pick(['#c0392b', '#1d2c4a', '#e8a33a', '#2a8a7a', '#f2efe6']) });
      r.ai = { mode: 'regatta' }; r.driver = 'npc'; r.missionCar = true; r.y = WATER_Y; r.vx = r.vz = 0;
      rivals.push({ v: r, name: names[k - 1], gate: 0, fin: null, max: rand(0.88, 0.98), off: lanes[k - 1] + rand(-1, 1), s: null });
    }
    this.race = { v, me: { v, name: 'You', gate: 0, fin: null, s: null }, rivals, t: -3.01, done: false, place: 0, order: [], endT: 0, hud: 0 };
    HUD.mission('Bay Regatta', 'Three, two, one...');
  },
  all() { const R = this.race; return [R.me, ...R.rivals]; },
  tick(dt) {
    const R = this.race, v = R.v;
    if (v.removed || v.dead || Player.vehicle !== v) { this.end('Out of the race'); return; }
    const t0 = R.t; R.t += dt;
    if (t0 < 0) {
      const c0 = Math.ceil(-t0), c1 = Math.ceil(-R.t);
      if (c1 !== c0) { if (R.t < 0) { HUD.big(String(c1), 'Bay Regatta', ''); Audio.beep && Audio.beep(false); } else { HUD.big('GO', 'Seven gates and back across the line', 'good'); Audio.beep && Audio.beep(true); } }
      // (everyone holds on the line)
      v.vx *= 0.8; v.vz *= 0.8;
      for (const r of R.rivals) { r.v.throttle = 0; r.v.steer = 0; r.v.vx *= 0.8; r.v.vz *= 0.8; }
      return;
    }
    // the rivals: flat out at the next gate (a little to one side of its middle)
    for (const r of R.rivals) {
      const b = r.v; if (b.removed || b.dead) continue;
      if (r.fin !== null) { b.throttle = 0.2; b.steer = 0; continue; }
      const g = this.gates[r.gate], tx = g.x + g.nz * r.off + g.nx * 6, tz = g.z - g.nx * r.off + g.nz * 6;
      const dh = wrapAngle(Math.atan2(tx - b.x, tz - b.z) - b.h);
      b.steer = clamp(-dh * 2.2, -1, 1); b.throttle = Math.abs(dh) > 1.2 ? 0.5 : r.max; b.boost = Math.abs(dh) < 0.3;
    }
    // through the gates: from the near side of the line to the far, between the buoys
    for (const e of this.all()) {
      const b = e.v; if (e.fin !== null || b.removed) continue;
      const g = this.gates[e.gate], s = (b.x - g.x) * g.nx + (b.z - g.z) * g.nz, lat = Math.abs((b.x - g.x) * g.nz - (b.z - g.z) * g.nx);
      if (e.s !== null && e.s < 0 && s >= 0) {
        if (lat < REGATTA.w / 2 + 2) { e.gate++; if (e === R.me) { Audio.pass && Audio.pass(); if (e.gate < this.gates.length) HUD.toast(`Gate ${e.gate}/${this.gates.length - 1}`); } if (e.gate >= this.gates.length) { e.fin = R.t; R.order.push(e); if (e === R.me) { this.finish(); return; } } }
        else if (e === R.me && lat < 80) HUD.toast('Missed the gate: come round for it');
      }
      e.s = e.fin === null && e.gate < this.gates.length ? (b.x - this.gates[e.gate].x) * this.gates[e.gate].nx + (b.z - this.gates[e.gate].z) * this.gates[e.gate].nz : null;
    }
    if ((R.hud -= dt) <= 0) { R.hud = 0.15; HUD.mission('Bay Regatta', `${R.me.gate < this.gates.length - 1 ? `Gate ${R.me.gate + 1}/${this.gates.length - 1}` : 'Back across the line'} · ${this.ordinal(this.place())} · ${Riders.fmt(R.t)}`); }
    if (R.t > 360) this.end('Too slow: the race is over');
  },
  // where you are now: by gates passed, then how close to the next one
  place() {
    const R = this.race, prog = e => e.fin !== null ? 1e9 - e.fin : e.gate * 1e5 - Math.hypot(e.v.x - this.gates[Math.min(e.gate, this.gates.length - 1)].x, e.v.z - this.gates[Math.min(e.gate, this.gates.length - 1)].z);
    const me = prog(R.me);
    return 1 + R.rivals.filter(r => prog(r) > me).length;
  },
  ordinal(n) { return ['', '1st', '2nd', '3rd', '4th'][n]; },
  finish() {
    const R = this.race, S = this.S(), place = R.order.indexOf(R.me) + 1, prize = REGATTA.prize[place - 1] || 0;
    S.races++; if (place === 1) S.wins++;
    if (!S.best || R.t < S.best) S.best = +R.t.toFixed(1);
    if (prize) { Game.addCash(prize); S.earned += prize; Audio.cash && Audio.cash(); }
    HUD.big(place === 1 ? 'You win the Regatta' : `${this.ordinal(place)} place`, `${Riders.fmt(R.t)}${prize ? ` · +${fmtMoney(prize)}` : ''}`, place <= 3 ? 'good' : 'bad');
    if (place === 1 && typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: `Won the Bay Regatta 🚤🏆 ${Riders.fmt(R.t)}`, likes: 220 });
    this.end(null);
  },
  end(msg) {
    const R = this.race; if (!R) return;
    this.race = null; HUD.mission(null);
    if (msg) HUD.toast(msg);
    // (the rivals head off and are gone)
    for (const r of R.rivals) { const b = r.v; if (b.removed) continue; b.throttle = 0.6; b.steer = 0.3; setTimeout(() => { if (!b.removed && !b.isPlayer) b.remove(); }, 9000); }
  },
  blips() {
    const out = [];
    if (this.open()) out.push({ x: REGATTA.start.x, z: REGATTA.start.z, glyph: '⛵', color: '#3ab8d8', small: true, name: 'Bay Regatta', desc: `By day: bring a boat to the start line off Lighthouse Marina, T to race (${fmtMoney(REGATTA.entry)} in)` });
    const R = this.race;
    if (R && R.t > 0 && R.me.gate < this.gates.length) { const g = this.gates[R.me.gate]; out.push({ x: g.x, z: g.z, glyph: '', color: '#3aff7a', target: true, name: `Gate ${R.me.gate + 1}` }); }
    return out;
  },
};
