// ============================================================
// V198: speed traps. Eight cameras on poles on the city's long straight avenues (and one out on the causeway), each
// with a line across the road. Go through one in anything and it flashes: your speed on it, against the camera's
// bronze, silver and gold. Your best on each is kept, and shows on the map; a camera's first medal of each kind pays,
// and gold on every one of them is $2,500 and a post that gets noticed. Nobody sends you a ticket: these are the
// city's own boy-racer league.
// ============================================================
const TRAPS = { medals: [25, 34, 43], pay: [0, 150, 300, 600], all: 2500, n: 8, lat: 9 };
const SpeedTraps = {
  spots: [], mesh: null,
  S() { return Save.d.traps || (Save.d.traps = { best: {}, medals: {}, all: false }); },
  init() {
    // the long straights: four blocks or more in a row with nothing turning them, a camera in the middle one
    const cand = [];
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) {
      if (!nodeValid(i, j)) continue;
      for (const [di, dj] of [[1, 0], [0, 1]]) {
        let n = 0, a = i, b = j;
        while (n < 6 && nodeNeighbors(a, b).some(([p, q]) => p === a + di && q === b + dj)) { a += di; b += dj; n++; }
        if (n >= 5) cand.push({ i, j, di, dj, n });
      }
    }
    const R = mulberry32(4242);
    for (let k = cand.length - 1; k > 0; k--) { const q = Math.floor(R() * (k + 1)); [cand[k], cand[q]] = [cand[q], cand[k]]; }
    for (const c of cand) {
      if (this.spots.length >= TRAPS.n - 1) break;
      const m = Math.floor(c.n / 2), x = (c.i + c.di * (m + 0.5)) * P, z = (c.j + c.dj * (m + 0.5)) * P;
      if (this.spots.some(s => d2(s.x, s.z, x, z) < 520 * 520) || !landAt(x, z)) continue;
      this.spots.push({ id: `t${this.spots.length}`, x, z, dx: c.di, dz: c.dj, y: groundHeight(x, z), name: `${districtName(x, z) || 'The city'} ${c.di ? 'east-west' : 'north-south'}` });
    }
    // (out on the causeway, the long run to Palm Key)
    if (typeof CW !== 'undefined') { const z = CW.z0 + CW.up + 260; this.spots.push({ id: 'cw', x: CW.x, z, dx: 0, dz: 1, y: CW.top, name: 'The Palm Key Causeway', deck: true }); }
    this.spots.forEach((s, k) => { s.id = s.deck ? 'cw' : `t${k}`; });
    // the poles: one at the roadside, an arm out over the road, the camera box on it and its flash
    const B = new PBRBuilder(), grey = _c('#8a8e92'), dark = _c('#2a2c30'), yel = _c('#f2c12e');
    for (const s of this.spots) {
      const off = s.deck ? CW.w / 2 + 0.3 : HR + 1.2, px = s.x + s.dz * off, pz = s.z - s.dx * off, py = s.deck ? CW.top : groundHeight(px, pz);
      s.pole = { x: px, z: pz, y: py };
      B.cyl(px, pz, 0.09, 0.07, py, py + 5.6, grey, RM.metal, 8);
      const ax0 = Math.min(px, px - s.dz * 3.2), ax1 = Math.max(px, px - s.dz * 3.2), az0 = Math.min(pz, pz + s.dx * 3.2), az1 = Math.max(pz, pz + s.dx * 3.2);
      B.box(ax0 - 0.05, ax1 + 0.05, py + 5.45, py + 5.55, az0 - 0.05, az1 + 0.05, grey, RM.metal);
      const cx = px - s.dz * 3.0, cz = pz + s.dx * 3.0;
      B.box(cx - 0.22, cx + 0.22, py + 5.0, py + 5.45, cz - 0.22, cz + 0.22, yel, RM.paint);
      B.box(cx - 0.12, cx + 0.12, py + 5.05, py + 5.2, cz - 0.12, cz + 0.12, dark, RM.metal);
      s.cam = { x: cx, y: py + 5.12, z: cz };
      // (and a white line across the road under it)
      const L = s.deck ? CW.w / 2 : HR - 0.3, ry = (s.deck ? CW.top : s.y) + 0.025;
      if (s.dx) B.box(s.x - 0.15, s.x + 0.15, ry, ry + 0.01, s.z - L, s.z + L, _c('#e8e8e2'), RM.paint);
      else B.box(s.x - L, s.x + L, ry, ry + 0.01, s.z - 0.15, s.z + 0.15, _c('#e8e8e2'), RM.paint);
    }
    if (this.spots.length) { const m = this.mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'traps' })); m.castShadow = true; scene.add(m); }
    // the flash: a burst of white at the camera (a glow, not a light: no cost to the rest of the scene)
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    this.flash.scale.set(6, 6, 1); this.flash.visible = false; scene.add(this.flash); this.flashT = 0;
  },
  update(dt) {
    if (!this.mesh) return;
    if (this.flashT > 0) { this.flashT -= dt; this.flash.material.opacity = Math.max(0, this.flashT / 0.25); this.flash.visible = this.flashT > 0; }
    const v = Player.vehicle;
    if (!v || v.dead) { this.last = null; return; }
    const cur = {};
    for (const s of this.spots) {
      if (d2(v.x, v.z, s.x, s.z) > 60 * 60) continue;
      const along = (v.x - s.x) * s.dx + (v.z - s.z) * s.dz, lat = Math.abs((v.x - s.x) * s.dz - (v.z - s.z) * s.dx);
      cur[s.id] = along;
      const prev = this.last && this.last[s.id];
      if (prev !== undefined && Math.sign(prev) !== Math.sign(along) && lat < (s.deck ? CW.w / 2 + 1 : TRAPS.lat) && Math.abs(v.y - (s.deck ? CW.top : s.y)) < 3) this.snap(s, v);
    }
    this.last = cur;
  },
  // the flash, the speed, the medal
  snap(s, v) {
    const S = this.S(), sp = Math.abs(v.speed), M = TRAPS.medals, medal = sp >= M[2] ? 3 : sp >= M[1] ? 2 : sp >= M[0] ? 1 : 0;
    this.flash.position.set(s.cam.x, s.cam.y - 0.1, s.cam.z); this.flashT = 0.25; this.flash.visible = true; this.flash.material.opacity = 1;
    Audio.click && Audio.click(0.5, 1.6);
    const prevBest = S.best[s.id] || 0, prevMed = S.medals[s.id] || 0;
    if (sp > prevBest) S.best[s.id] = +sp.toFixed(1);
    let pay = 0;
    if (medal > prevMed) { pay = TRAPS.pay[medal] - TRAPS.pay[prevMed]; S.medals[s.id] = medal; Game.addCash(pay); }
    const u = (x) => `${Units.speed(x)} ${Units.speedLabel().toLowerCase()}`;
    HUD.toast(`Speed trap, ${s.name}: ${u(sp)}${medal ? ` · ${['', 'bronze', 'silver', 'gold'][medal]}` : ` · bronze is ${u(M[0])}`}${sp > prevBest && prevBest ? ' · a new best' : ''}${pay ? ` · +${fmtMoney(pay)}` : ''}`, pay ? 'money' : undefined);
    if (!S.all && this.spots.every(q => (S.medals[q.id] || 0) >= 3)) {
      S.all = true; Game.addCash(TRAPS.all);
      HUD.big('Every speed trap: gold', `The fastest thing in Cobalt Bay · +${fmtMoney(TRAPS.all)}`, 'good');
      if (typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: 'Gold on every speed trap in the city 📸💨 catch me if you can', likes: 260 });
    }
  },
  blips() {
    if (!this.mesh) return [];
    const S = this.S(), P = Player;
    return this.spots.filter(s => d2(P.x, P.z, s.x, s.z) < 900 * 900).map(s => { const m = S.medals[s.id] || 0; return { x: s.x, z: s.z, glyph: '📸', color: ['#9a9aa8', '#c8834a', '#c0c4cc', '#f2c12e'][m], small: true, name: `Speed trap: ${s.name}`, desc: S.best[s.id] ? `Your best: ${Units.speed(S.best[s.id])} ${Units.speedLabel().toLowerCase()} (${['no medal', 'bronze', 'silver', 'gold'][m]})` : `Gold at ${Units.speed(TRAPS.medals[2])} ${Units.speedLabel().toLowerCase()}` }; });
  },
};
