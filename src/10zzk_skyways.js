// ============================================================
// V176: Skyways, Palm Key Air's air race for the Bayhopper floatplane. From the start buoy off Lighthouse Marina:
// take off, nine rings in the sky out over the bay, over Pelican Key, along the causeway and right round Palm Key,
// then put her down on the water off the island's north shore and taxi across the finish buoy. The clock runs from
// buoy to buoy. Gold, silver and bronze times, cash for a better medal than you've had, your best time kept. Through a
// ring and it chimes; miss one and you have to come round for it.
// ============================================================
const SKYWAYS = {
  start: { x: 1040, z: 1112 }, r: 11, pay: [0, 300, 600, 1200],
  rings: [[1060, 1400, 26], [1250, 1800, 46], [1606, 2360, 72], [1520, 2780, 44], [1150, 3090, 32], [660, 3170, 26], [430, 3260, 22], [215, 3060, 32], [230, 2600, 20]],
  finish: { x: 560, z: 2690 }, medals: [0, 180, 145, 120],
};
const Skyways = {
  run: null, meshes: [], startOn: false, wasIn: false,
  S() { return Save.d.skyways || (Save.d.skyways = { best: null, medal: 0, runs: 0 }); },
  init() {
    // the rings: built once, shown during a run (the next one bright, the one after faint)
    const geo = new THREE.TorusGeometry(SKYWAYS.r, 0.55, 8, 44);
    for (let i = 0; i < SKYWAYS.rings.length; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, opacity: 0.9, depthWrite: false }));
      m.visible = false; m.renderOrder = 3; scene.add(m); this.meshes.push(m);
    }
    this.place();
  },
  // each ring faces the way in from the one before it
  place() {
    const R = SKYWAYS.rings;
    this.rings = R.map(([x, z, a], i) => {
      const [px, pz] = i ? R[i - 1] : [SKYWAYS.start.x, SKYWAYS.start.z], dx = x - px, dz = z - pz, L = Math.hypot(dx, dz);
      return { x, z, y: WATER_Y + a, nx: dx / L, nz: dz / L };
    });
    this.rings.forEach((g, i) => { const m = this.meshes[i]; m.position.set(g.x, g.y, g.z); m.rotation.set(0, Math.atan2(g.nx, g.nz), 0); });
  },
  finishAt() { return SKYWAYS.finish; },
  plane() { const v = Player.vehicle; return v && v.t.floats && !v.dead ? v : null; },
  update(dt) {
    const v = this.plane(), R = this.run;
    // the start buoy: shown when you're in a floatplane round the marina
    const near = !R && v && d2(v.x, v.z, SKYWAYS.start.x, SKYWAYS.start.z) < 700 * 700;
    if (near !== this.startOn) { this.startOn = near; if (near) Markers.add('sky-start', SKYWAYS.start.x, SKYWAYS.start.z, 0xffb547, 7, 3); else Markers.remove('sky-start'); }
    if (!R) {
      // (onto the buoy, slow, on the water: the countdown)
      const inB = near && v.onGround && v.onWater && d2(v.x, v.z, SKYWAYS.start.x, SKYWAYS.start.z) < 9 * 9 && Math.hypot(v.vx, v.vz) < 5;
      if (inB && !this.wasIn && !Missions.active) this.begin(v);
      this.wasIn = inB;
      return;
    }
    if (!v || v !== R.v || Missions.active) { this.stop('Skyways abandoned'); return; }
    if (R.count > 0) {
      const c0 = Math.ceil(R.count); R.count -= dt; const c1 = Math.ceil(R.count);
      if (c1 !== c0) { if (c1 > 0) { HUD.big(String(c1), 'Skyways', ''); Audio.beep && Audio.beep(false); } else { HUD.big('GO', 'Nine rings, then down on the water at the finish buoy', 'good'); Audio.beep && Audio.beep(true); } }
      return;
    }
    R.t += dt;
    // through the next ring: from its near side to its far side, inside it
    if (R.i < this.rings.length) {
      const g = this.rings[R.i], s = (v.x - g.x) * g.nx + (v.z - g.z) * g.nz;
      const lat = Math.hypot((v.x - g.x) - s * g.nx, (v.z - g.z) - s * g.nz), dy = v.y + 1.6 - g.y;
      if (R.s !== null && R.s < 0 && s >= 0) {
        if (lat * lat + dy * dy < (SKYWAYS.r + 1) * (SKYWAYS.r + 1)) this.through();
        else if (Math.abs(lat) < 120 && Math.abs(dy) < 120) HUD.toast('Missed the ring: come round for it');
      }
      R.s = R.i < this.rings.length ? (v.x - this.rings[R.i].x) * this.rings[R.i].nx + (v.z - this.rings[R.i].z) * this.rings[R.i].nz : null;
    } else {
      // all nine: down on the water, across the finish buoy (slow: on the water, not skimming it)
      const F = this.finishAt();
      if (v.onGround && v.onWater && Math.hypot(v.vx, v.vz) < 8 && d2(v.x, v.z, F.x, F.z) < 30 * 30) { this.finish(R.t); return; }
    }
    if ((R.hud -= dt) <= 0) { R.hud = 0.1; HUD.mission('Skyways', `${R.i < this.rings.length ? `Ring ${R.i + 1}/${this.rings.length}` : 'Land on the water and taxi across the finish buoy'} · ${Riders.fmt(R.t)} · gold ${Riders.fmt(SKYWAYS.medals[3])}`); }
    if (R.t > SKYWAYS.medals[1] * 2.5) this.stop('Out of time');
  },
  begin(v) {
    Markers.remove('sky-start'); this.startOn = false;
    this.run = { v, t: 0, i: 0, s: null, hud: 0, count: 3.01 };
    const M = SKYWAYS.medals;
    HUD.mission('Skyways', `Gold ${Riders.fmt(M[3])} · silver ${Riders.fmt(M[2])} · bronze ${Riders.fmt(M[1])}${this.S().best ? ` · your best ${Riders.fmt(this.S().best)}` : ''}`);
    this.show();
  },
  show() {
    const i = this.run ? this.run.i : -1;
    this.meshes.forEach((m, k) => { m.visible = this.run && (k === i || k === i + 1); m.material.opacity = k === i ? 0.95 : 0.3; m.material.color.setHex(k === i ? 0xffb547 : 0xffffff); });
    Markers.remove('sky-fin');
    if (this.run && i >= this.rings.length) { const F = this.finishAt(); Markers.add('sky-fin', F.x, F.z, 0x7be093, 14, 3); }
  },
  through() {
    const R = this.run; R.i++; Audio.pass && Audio.pass();
    if (R.i < this.rings.length) HUD.toast(`Ring ${R.i}/${this.rings.length}`);
    else HUD.toast('All nine: now put her down on the water and taxi across the finish buoy');
    this.show();
  },
  stop(msg) { this.run = null; this.show(); Markers.remove('sky-fin'); HUD.mission(null); if (msg) HUD.toast(msg); },
  finish(t) {
    const S = this.S(), M = SKYWAYS.medals, medal = t <= M[3] ? 3 : t <= M[2] ? 2 : t <= M[1] ? 1 : 0;
    const pb = !S.best || t < S.best;
    if (pb) S.best = +t.toFixed(2);
    S.runs++;
    const gain = medal > S.medal ? SKYWAYS.pay[medal] - SKYWAYS.pay[S.medal] : 0;
    if (gain) { Game.addCash(gain); S.medal = medal; Audio.cash && Audio.cash(); }
    this.stop(null);
    HUD.big('Skyways', `${Riders.fmt(t)}${medal ? ` · ${['', 'bronze', 'silver', 'gold'][medal]}` : ''}${pb ? ' · your best' : ''}${gain ? ` · +${fmtMoney(gain)}` : ''}`, medal ? 'good' : 'bad');
    if (typeof Live !== 'undefined' && Live.on) { Live.say(pick(['top gun', 'threaded every ring', 'that landing tho']), null); Live.hype = Math.min(1.6, Live.hype + 0.3); }
    if (medal === 3 && typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: `Gold on Skyways: ${Riders.fmt(t)} round Palm Key ✈️🥇`, likes: 260 });
  },
  blips() {
    const out = [{ x: SKYWAYS.start.x, z: SKYWAYS.start.z, glyph: '◎', color: '#ffb547', small: true, name: 'Skyways air race', desc: `In the Bayhopper floatplane: onto the buoy off the marina, nine rings, then down on the water at the finish off Palm Key${this.S().best ? ` · your best ${Riders.fmt(this.S().best)}` : ''}` }];
    const R = this.run;
    if (R && R.count <= 0) { const g = R.i < this.rings.length ? this.rings[R.i] : this.finishAt(); out.push({ x: g.x, z: g.z, glyph: '', color: '#ffb547', target: true, name: R.i < this.rings.length ? `Ring ${R.i + 1}` : 'Finish buoy' }); }
    return out;
  },
};
