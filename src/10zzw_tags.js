// ============================================================
// V190: tags. Both gangs mark their turf: the Rust Line's orange RUST LINE pieces up on the walls of the Ironworks,
// Calder Flats and Foundry Row, the Tidewater boys' blue TIDE ones round the docks, the Port and the Keel Yards (four
// to a zone, thirty-two in all). Rook Outfitters sells spray paint ($30, six cans). With a can, walk up to one of
// their tags and E: you spray over it with your own (the BAY KING piece in purple), a can a tag, a couple of
// seconds' work. Each one pays $150 from people who like that sort of thing; all thirty-two, $5,000 and the whole
// city knows your name. Do it with their crew on the corner and they come for you. With paint on you, the tags still
// to do show on the map.
// ============================================================
const TAGS = { perZone: 4, cans: 6, price: 30, pay: 150, all: 5000, sprayT: 2.6, w: 3.0, h: 1.5, y: 1.75 };
POSES.sprayTag = mkPose({ aFl1: -1.75, aAb1: 0.1, eFl1: -0.25, aFl0: -0.4, eFl0: -0.6, bodyPitch: -0.05, nX: -0.12 });
const Tags = {
  spots: [], tex: {}, job: null,
  S() { return Save.d.tags || (Save.d.tags = { done: {}, cans: 0, n: 0, all: false }); },
  init() {
    if (typeof Turf === 'undefined' || !Turf.zones.length) return;
    this.tex = { rust: this.paint('RUST LINE', '#e2702a', '#1a1a1a', '#ffd2a0'), tide: this.paint('TIDE', '#2f8ad8', '#f2f2f2', '#0c2a4a'), you: this.paint('BAY KING', '#a35cff', '#111111', '#f2e6ff') };
    // the walls: a building's face onto the street, wide and tall enough, open ground in front of it
    for (const Z of Turf.zones) {
      const R = mulberry32(9100 + Z.i0 * 31 + Z.j0 * 7), cand = [];
      for (const b of City.boxes) {
        if (b.kind !== 'bldg' || b.h < 4.5) continue;
        const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
        if (cx < Z.x0 + 6 || cx > Z.x1 - 6 || cz < Z.z0 + 6 || cz > Z.z1 - 6) continue;
        for (const [fx, fz, nx, nz, wid] of [[cx, b.z0, 0, -1, b.x1 - b.x0], [cx, b.z1, 0, 1, b.x1 - b.x0], [b.x0, cz, -1, 0, b.z1 - b.z0], [b.x1, cz, 1, 0, b.z1 - b.z0]]) {
          if (wid < TAGS.w + 1.5) continue;
          const qx = fx + nx * 1.6, qz = fz + nz * 1.6;
          if (!pointFree(qx, qz, 0.5) || !pointFree(fx + nx * 4, fz + nz * 4, 0.8) || !landAt(qx, qz)) continue;
          cand.push({ x: fx, z: fz, nx, nz });
        }
      }
      // (four of them, spread about the zone)
      for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(R() * (k + 1)); [cand[k], cand[j]] = [cand[j], cand[k]]; }
      const got = [];
      for (const c of cand) { if (got.length >= TAGS.perZone) break; if (got.some(g => d2(g.x, g.z, c.x, c.z) < 45 * 45)) continue; got.push(c); }
      got.forEach((c, k) => this.spots.push({ id: `${Z.id}${k}`, x: c.x, z: c.z, nx: c.nx, nz: c.nz, y0: groundHeight(c.x + c.nx * 1.6, c.z + c.nz * 1.6), gang: Z.gang0, Z, mesh: null }));
    }
    const geo = new THREE.PlaneGeometry(TAGS.w, TAGS.h);
    for (const s of this.spots) {
      const m = s.mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: this.tex[this.S().done[s.id] ? 'you' : s.gang], transparent: true, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.position.set(s.x + s.nx * 0.03, s.y0 + TAGS.y, s.z + s.nz * 0.03); m.rotation.y = Math.atan2(s.nx, s.nz); m.receiveShadow = true;
      scene.add(m);
    }
    // the can in your hand while you're at it
    const can = this.can = new THREE.Group();
    can.add(new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.19, 10), new THREE.MeshStandardMaterial({ color: 0xa35cff, roughness: 0.35, metalness: 0.5 })));
    can.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.03, 8).translate(0, 0.11, 0), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 })));
    can.visible = false; scene.add(can);
  },
  // a piece: big bubble letters with an outline, a drop shadow, a few drips, a highlight
  paint(word, fill, line, hi) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    const size = word.length > 5 ? 96 : 132;
    g.font = `900 ${size}px "Bungee", "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const tw = g.measureText(word).width, sx = Math.min(1.2, 470 / tw);
    g.save(); g.translate(256, 120); g.scale(sx, 1); g.rotate(-0.05);
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillText(word, 8, 8);
    g.lineWidth = 18; g.strokeStyle = line; g.strokeText(word, 0, 0);
    g.fillStyle = fill; g.fillText(word, 0, 0);
    g.lineWidth = 3; g.strokeStyle = hi; g.globalAlpha = 0.7; g.strokeText(word, -3, -3); g.globalAlpha = 1;
    g.restore();
    // (the drips)
    const R = mulberry32(word.length * 97);
    g.fillStyle = fill;
    for (let k = 0; k < 9; k++) { const x = 60 + R() * 390, y = 150 + R() * 20, L = 12 + R() * 50; g.fillRect(x, y, 3, L); g.beginPath(); g.arc(x + 1.5, y + L, 3, 0, TAU); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  },
  // ---------- spray paint, from Rook Outfitters (11_hud.js's arms counter) ----------
  items() {
    const S = this.S();
    return [{ id: 'spray', name: `Spray paint × ${TAGS.cans}`, desc: `${S.cans ? `${S.cans} can${S.cans > 1 ? 's' : ''} on you. ` : ''}For going over the gangs' tags with your own: a can a tag`, price: TAGS.price, ok: S.cans < 30, keepOpen: true, custom: () => { S.cans += TAGS.cans; HUD.toast(`Spray paint: ${S.cans} cans. Their tags show on the map`); } }];
  },
  near() {
    const P = Player; if (P.vehicle || P.state !== 'foot' || this.job) return null;
    const S = this.S();
    for (const s of this.spots) {
      if (S.done[s.id]) continue;
      const fx = s.x + s.nx * 1.0, fz = s.z + s.nz * 1.0;
      if (d2(P.x, P.z, fx, fz) < 2.2 * 2.2 && Math.abs(P.y - s.y0) < 1.5) return s;
    }
    return null;
  },
  prompt(key) {
    const s = this.near(); if (!s) return null;
    const S = this.S(), who = TURF.gangs[s.gang].name;
    return S.cans ? `${key('E')} Spray over ${who}'s tag with your own (${S.cans} can${S.cans > 1 ? 's' : ''} left)` : `${who}'s tag. Spray paint at Rook Outfitters, and you could go over it`;
  },
  interact() {
    const s = this.near(); if (!s) return false;
    const S = this.S(); if (!S.cans) { HUD.toast('You need spray paint: Rook Outfitters sells it'); return true; }
    const h = Math.atan2(-s.nx, -s.nz), sx = s.x + s.nx * 0.85, sz = s.z + s.nz * 0.85;
    const J = this.job = { s, t: 0 };
    if (!Acts.start({ name: 'Tagging', smooth: true, steps: [{ label: 'Tagging', dur: TAGS.sprayT, x: sx, z: sz, h, cam: h + Math.PI + 0.5, pitch: 0.15,
      drive: (a, dt) => { this.spray(a, dt); return 0; },
      prompt: (key) => `Spraying over their tag… ${key('E')} Stop`,
      done: (A, skipped) => this.finish(skipped) }] })) { this.job = null; return true; }
    void J;
    return true;
  },
  // the arm up, the can hissing, the mist, their tag going under yours
  spray(a, dt) {
    const J = this.job; if (!J) return;
    J.t += dt;
    a.over = POSES.sprayTag; a.overW = 1;
    const P = Player, s = J.s, k = clamp(J.t / TAGS.sprayT, 0, 1), J2 = P.rig && P.rig.pts;
    const hx = J2 ? J2[J_WRR * 3] : P.x, hy = J2 ? J2[J_WRR * 3 + 1] : P.y + 1.5, hz = J2 ? J2[J_WRR * 3 + 2] : P.z;
    this.can.visible = true; this.can.position.set(hx, hy + 0.06, hz); this.can.rotation.set(0, Math.atan2(-s.nx, -s.nz), 0);
    // (sweeping back and forth across the wall)
    const across = Math.sin(J.t * 7) * TAGS.w * 0.4, ux = -s.nz, uz = s.nx;
    if (Math.random() < dt * 14) FX.dust(s.x + s.nx * 0.12 + ux * across, s.y0 + TAGS.y + rand(-0.5, 0.5), s.z + s.nz * 0.12 + uz * across, 2, [0.64, 0.36, 1]);
    if ((J.hiss = (J.hiss || 0) - dt) <= 0 && Audio.ready && Audio.noise) { J.hiss = 0.35; Audio.noise(Audio.ctx.currentTime, 0.35, 0.05, 'highpass', 3500, 0.7); }
    if (k > 0.55 && s.mesh.material.map !== this.tex.you) { s.mesh.material.map = this.tex.you; s.mesh.material.needsUpdate = true; }
    s.mesh.material.opacity = k < 0.55 ? 1 - k * 1.2 : 0.35 + (k - 0.55) * 1.45;
  },
  finish(skipped) {
    const J = this.job; this.job = null; this.can.visible = false;
    if (!J) return;
    const s = J.s, S = this.S();
    if (skipped && J.t < TAGS.sprayT * 0.95) {
      // (stopped part way: their tag's still there, a mess over it)
      s.mesh.material.map = this.tex[s.gang]; s.mesh.material.opacity = 1; s.mesh.material.needsUpdate = true;
      return;
    }
    s.mesh.material.map = this.tex.you; s.mesh.material.opacity = 1; s.mesh.material.needsUpdate = true;
    S.done[s.id] = true; S.cans--; S.n++;
    Game.addCash(TAGS.pay);
    const n = this.spots.filter(q => S.done[q.id]).length, total = this.spots.length;
    HUD.toast(`Tagged over ${TURF.gangs[s.gang].name}: ${n} of ${total} · +${fmtMoney(TAGS.pay)}`, 'money');
    // (their crew on the corner saw that)
    if (typeof Turf !== 'undefined') for (const H of Turf.hang) if (H.gang === s.gang && !H.hostile && d2(H.x, H.z, s.x, s.z) < 30 * 30) { Turf.provoke(H); HUD.toast('Their crew saw that'); }
    if (n >= total && !S.all) {
      S.all = true; Game.addCash(TAGS.all);
      HUD.big('All their tags', `Every one of the gangs' tags in the city has yours over it · +${fmtMoney(TAGS.all)}`, 'good');
      if (typeof Feed !== 'undefined' && Feed.post) Feed.post({ by: '@cobaltbaynews', text: 'Who is BAY KING? The purple tag has gone up over every gang mark from the Ironworks to the Keel Yards, and nobody\'s saying who.', news: true, target: 1400 });
    }
  },
  blips() {
    const S = this.S(); if (!S.cans || !this.spots.length) return [];
    const P = Player, out = [];
    for (const s of this.spots) if (!S.done[s.id] && d2(P.x, P.z, s.x, s.z) < 600 * 600) out.push({ x: s.x, z: s.z, glyph: '✎', color: TURF.gangs[s.gang].color, small: true, name: `${TURF.gangs[s.gang].name}'s tag`, desc: 'Spray over it with your own (E, a can)' });
    return out;
  },
};
