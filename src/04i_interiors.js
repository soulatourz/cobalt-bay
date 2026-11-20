// ============================================================
// Inside the shops. When you come near a shop that's open, its room is built for real behind the glass (the
// facade stops painting that window), with the right fit-out for the business on the sign, its staff and its
// customers, a door that swings open as people come and go, and things to do at the counter. Rooms further off
// are taken down again. Every room is laid out in the shop's own frame: x along the street front (0..W), z out
// from the building (0 at the facade, -D at the back wall), y up from the street.
// ============================================================
const IN_F = CURB + 0.01, IN_C = 3.25, IN_WIN0 = 0.45, IN_WIN1 = 3.08, IN_TRANSOM = 2.6, IN_DOOR_W = 1.15;
const _ic = (h) => new THREE.Color(h);

const Interiors = {
  built: new Map(),          // shop id -> { shop, group, peds, spots, door }
  U: { uIntL: { value: 0.32 }, uPulse: { value: 0 } },
  mats: null,
  cutDirty: true,
  t: 0,
  init() {
    const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso; if (rep) t.repeat.set(rep, rep); return t; };
    const wood = makeWoodTexture(); wood.repeat.set(0.5, 0.5);
    this.atlas = makeInteriorAtlas();
    const self = this;
    const mk = (key, map, extra = {}) => {
      const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 1, metalness: 1, map: map || null }, extra));
      m.userData.noWet = true;
      m.onBeforeCompile = sh => {
        Atmos.inject(sh, m);
        sh.uniforms.uIntL = self.U.uIntL;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRM; varying vec2 vRM;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvRM = aRM;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM; uniform float uIntL;')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vRM.x;')
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vRM.y;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.94, 0.86) * uIntL;');
      };
      m.customProgramCacheKey = () => 'int-' + key;
      return m;
    };
    this.mk = mk; this.tex = tex;
    this.mats = {
      solid: mk('solid'),
      wood: mk('wood', wood),
      tile: mk('tile', tex(makeTileCanvas('checker'), 1)),
      terra: mk('terra', tex(makeTileCanvas('terrazzo'), 0.5)),
      carpet: mk('carpet', tex(makeTileCanvas('carpet'), 0.5)),
      plain: mk('plain', tex(makeTileCanvas('plain'), 0.5)),
      rubber: mk('rubber', tex(makeTileCanvas('rubber'), 0.5)),
      conc: mk('conc', (() => { const t = Tex.concrete_c.clone(); t.repeat.set(1 / 3, 1 / 3); t.needsUpdate = true; return t; })()),
      art: mk('art', this.atlas),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }),
      menu: new THREE.MeshBasicMaterial({ map: this.atlas, vertexColors: true }),
      glass: new THREE.MeshStandardMaterial({ color: 0x9ab0b8, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.2, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide }),
      mirror: new THREE.MeshStandardMaterial({ color: 0xd8dde0, roughness: 0.03, metalness: 1.0, envMapIntensity: 1.6 }),
    };
  },
  // ---- which rooms exist right now ----
  update(dt) {
    if (!this.mats) return;
    this.t += dt;
    const night = Time.night || 0;
    this.U.uIntL.value = 0.3 + 0.12 * night;
    this.U.uPulse.value = 0.5 + 0.5 * Math.sin(this.t * 13.1);   // the club's beat (124 bpm or so)
    this.scanT = (this.scanT || 0) - dt;
    const px = Player.x, pz = Player.z;
    const inside = Shops.at(px, pz);
    this.inside = inside;
    if (this.scanT <= 0) {
      this.scanT = 0.3;
      // the nearest open shops (and the one you're in) get rooms; the rest are taken down
      const want = [];
      for (const s of Shops.list) {
        // doors: shut and locked when the shop is (unless you're inside), open otherwise; kept up for every shop,
        // near or far, since people come and go through all of them
        s.doorBox.dead = Shops.open(s) || s === inside;
        const d = Math.hypot(s.door.x - px, s.door.z - pz);
        if (d > 34 && s !== inside) continue;
        if (!Shops.open(s) && s !== inside && !this.built.has(s.id)) continue;
        want.push({ s, d: s === inside ? -1 : d });
      }
      want.sort((a, b) => a.d - b.d);
      const keep = new Set(want.slice(0, 6).map(w => w.s.id));
      for (const [id, rec] of this.built) if (!keep.has(id)) this.release(rec);
      // build at most one room a scan (no hitch from building several at once)
      for (const w of want.slice(0, 6)) if (!this.built.has(w.s.id)) { this.build(w.s); break; }
      this.cutDirty = true;
    }
    if (this.cutDirty && Facade.U) {
      this.cutDirty = false;
      let n = 0;
      for (const [, rec] of this.built) { if (n >= 8) break; const c = rec.shop.cut; Facade.U.uShopCut.value[n++].set(c.x0, c.z0, c.x1, c.z1); }
      Facade.U.uShopCutN.value = n;
    }
    if (Facade.U) Facade.U.uHour.value = Time.hour;
    // people: the nearest few rooms are busy, the others stand empty until you come closer
    let lived = 0;
    for (const [, rec] of this.built) if (rec.populated) lived++;
    for (const [, rec] of this.built) {
      const s = rec.shop, d = Math.hypot(s.door.x - px, s.door.z - pz);
      if (!rec.populated && (s === inside || (d < 20 && lived < 3))) { rec.populated = true; lived++; this.populate(rec); }
      else if (rec.populated && s !== inside && d > 28) { rec.populated = false; lived--; if (rec.fit.depopulate) rec.fit.depopulate(rec); for (const p of rec.peds) if (!p.removed) p.remove(); rec.peds.length = 0; }
    }
    // (the fits that run themselves: a barbershop's chairs)
    for (const [, rec] of this.built) if (rec.fit.tick) rec.fit.tick(rec, dt);
    // a hold-up: point a gun at whoever is behind the counter and they empty the till
    if (inside && Player.raised && !Player.vehicle && inside.kind !== 'bank' && inside.kind !== 'casino') {
      const rec = this.built.get(inside.id);
      const fx = -Math.sin(CameraRig.yaw), fz = -Math.cos(CameraRig.yaw);
      let tgt = null;
      if (rec) for (const p of rec.peds) {
        if (!p.staff || p.dead || p.removed || p.staff === 'guard' || p.staff === 'dj') continue;
        const dx = p.x - Player.x, dz = p.z - Player.z, d = Math.hypot(dx, dz) || 1;
        if (d < 9 && (dx * fx + dz * fz) / d > 0.8) tgt = p;
      }
      if (tgt && !(inside.robbedAt > (Game.time || 0) - 600)) {
        if (!this.robT) { Peds.scare(Player.x, Player.z, 14, 8, tgt); HUD.toast('"Okay, okay! Don\'t shoot!"'); }
        this.robT = (this.robT || 0) + dt;
        tgt.handsUpT = 2; tgt.state = 'idle'; tgt.timer = 1e9;
        if (this.robT > 2.4) {
          const base = { jewelry: [900, 2400], office: [300, 1100], club: [300, 700], bar: [150, 420], store: [120, 380] }[inside.kind] || [70, 240];
          const cash = Math.round(rand(base[0], base[1]) / 5) * 5;
          Game.addCash(cash); Audio.cash && Audio.cash();
          HUD.toast(`The clerk empties the till into a bag: $${cash}. Get out before the police arrive.`);
          Police.addHeat(1.2, 2, null, Mask.on);
          Game.stat && Game.stat('robberies');
          inside.robbedAt = Game.time || 0; this.robT = 0;
          tgt.handsUpT = 6;
          // they'll remember your face; so will the street
          Brain.note(tgt, 'robbed'); if (!Mask.on) Brain.raiseDanger(tgt.x, tgt.z, 0.35);
        }
      } else this.robT = Math.max(0, (this.robT || 0) - dt);
    } else this.robT = 0;
    // doors swing open for anyone close
    for (const [, rec] of this.built) {
      const s = rec.shop, d = rec.door;
      if (!d) continue;
      let near = d2(Player.x, Player.z, s.door.x, s.door.z) < 2.2 * 2.2;
      if (!near) for (const p of Peds.list) if (!p.dead && d2(p.x, p.z, s.door.x, s.door.z) < 1.8 * 1.8) { near = true; break; }
      const want = near && s.doorBox.dead ? 1 : 0;
      d.open += (want - d.open) * (1 - Math.exp(-dt * 6));
      d.pivot.rotation.y = d.open * 1.45;
      if (rec.club) rec.club.forEach(m => { m.material.opacity = 0.25 + 0.5 * this.U.uPulse.value; });
    }
  },
  // ---- the room: shell, fit-out, people ----
  build(s) {
    const W = s.ru1 - s.ru0, D = s.D;
    const R = mulberry32(s.h);
    const B = { pb: new PBRBuilder(), fl: new PBRBuilder(), gl: new PBRBuilder(), gs: new PBRBuilder(), mn: new PBRBuilder(), ar: new PBRBuilder(), mr: new PBRBuilder(), cl: new PBRBuilder() };
    const fit = { spots: [], staff: [], seats: [], stands: [], dancers: [], floor: 'wood', wall: '#e8e2d6', ceil: '#f2f0ea', lights: 'panel' };
    const kindFit = INTERIOR_FITS[s.kind] || INTERIOR_FITS.store;
    kindFit(B, W, D, R, s, fit);
    roomShell(B, W, D, R, s, fit);
    const group = new THREE.Group();
    const th = Math.atan2(-s.W.tz, s.W.tx);
    const O = [s.W.ax + s.W.tx * s.ru0, s.W.az + s.W.tz * s.ru0];
    group.position.set(O[0], 0, O[1]); group.rotation.y = th;
    const add = (pb, mat, shadow = true, order = 0) => {
      if (!pb.p.length) return null;
      const m = new THREE.Mesh(pb.build(), mat);
      m.receiveShadow = true; m.castShadow = shadow; m.renderOrder = order;
      group.add(m);
      return m;
    };
    add(B.pb, this.mats.solid);
    add(B.fl, this.mats[fit.floor] || this.mats.wood, false);
    add(B.gl, this.mats.glow, false);
    add(B.mn, this.mats.menu, false);
    add(B.ar, this.mats.art, false);
    add(B.mr, this.mats.mirror, false);
    const glass = add(B.gs, this.mats.glass, false, 2);
    // the club's coloured light pools pulse with the beat
    let club = null;
    if (B.cl.p.length) {
      const m = new THREE.Mesh(B.cl.build(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.renderOrder = 3; group.add(m); club = [m];
    }
    // the door: a glass leaf in a frame, hinged on the far side from the corner
    const door = { open: 0, pivot: new THREE.Group() };
    {
      const dp = new PBRBuilder(), dg = new PBRBuilder();
      const fr = _ic(fit.doorFrame || '#202226'), w = IN_DOOR_W - 0.08, h = IN_TRANSOM - IN_F - 0.04;
      dp.box(0, 0.06, 0, h, -0.03, 0.03, fr, RM.metal); dp.box(w - 0.06, w, 0, h, -0.03, 0.03, fr, RM.metal);
      dp.box(0, w, 0, 0.12, -0.03, 0.03, fr, RM.metal); dp.box(0, w, h - 0.06, h, -0.03, 0.03, fr, RM.metal);
      dp.box(w - 0.2, w - 0.16, 0.95, 1.25, 0.03, 0.09, _ic('#b8bcc0'), RM.metal); dp.box(w - 0.2, w - 0.16, 0.95, 1.25, -0.09, -0.03, _ic('#b8bcc0'), RM.metal);
      dg.quad([0.06, 0.12, 0], [w - 0.06, 0.12, 0], [w - 0.06, h - 0.06, 0], [0.06, h - 0.06, 0], _ic('#ffffff'), [0.05, 0]);
      const dm = new THREE.Mesh(dp.build(), this.mats.solid); dm.castShadow = true;
      const gm = new THREE.Mesh(dg.build(), this.mats.glass); gm.renderOrder = 2;
      door.pivot.add(dm, gm);
      door.pivot.position.set(W - IN_DOOR_W + 0.04, IN_F + 0.02, -0.14);
      group.add(door.pivot);
    }
    scene.add(group);
    group.updateMatrixWorld(true);
    // local -> world for the spots and the people
    const toW = (x, z) => [O[0] + s.W.tx * x + s.W.nx * z, O[1] + s.W.tz * x + s.W.nz * z];
    const rec = { shop: s, group, door, club, peds: [], spots: [], th, toW, fit };
    for (const sp of fit.spots) { const [x, z] = toW(sp.x, sp.z); rec.spots.push(Object.assign({}, sp, { x, z })); }
    this.built.set(s.id, rec);
    if (fit.after) fit.after(rec);
  },
  release(rec) {
    if (rec.fit && rec.fit.release) rec.fit.release(rec);
    scene.remove(rec.group);
    rec.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.userData && o.material.userData.own) o.material.dispose(); });
    for (const p of rec.peds) if (!p.removed && !p.dead) p.remove();
    this.built.delete(rec.shop.id);
    this.cutDirty = true;
  },
  // staff behind the counter, customers at the tables and the shelves, a crowd on the dance floor
  populate(rec) {
    const s = rec.shop, f = rec.fit, hr = Time.hour;
    if (!Shops.open(s)) return;
    const busy = shopBusyness(s.kind, hr);
    const wl = s.wealth;
    const spawn = (lx, lz, lh, look, state, reg) => {
      const [x, z] = rec.toW(lx, lz);
      const p = Peds.spawnAt(x, z, { h: lh + rec.th, look, state: state || 'idle', tag: 'shop', reg });
      p.timer = 1e9; p.speed = 0; p.curious = true; p.anim.stance = null; p.shop = s;
      rec.peds.push(p);
      return p;
    };
    f.staff.forEach((st, k) => {
      const reg = 'st:' + s.id + ':' + k;
      if (Brain.reservedBy('staff', reg) || Brain.liveReg(reg)) return;      // (a named character works this post)
      const p = spawn(st.x, st.z, st.h, Brain.regLook(reg, Object.assign({ wealth: 1, phone: false, carry: null, backpack: false, hat: false }, st.look || {})), null, reg);
      p.staff = st.role || 'clerk';
      if (st.role === 'dj') { p.state = 'party'; p.partyH = st.h + rec.th; p.dancer = true; }
      if (st.role === 'barber') p.anim.gest = 0.6;
    });
    // (a laundromat's chairs are for the people waiting on their wash: 10zj_laundry.js seats those)
    const seats = f.seats.filter(sp => !sp.laundry).sort(() => Math.random() - 0.5);
    const nSit = Math.round(seats.length * busy * (0.5 + 0.5 * Math.random()));
    for (let i = 0; i < Math.min(nSit, 7); i++) {
      const sp = seats[i];
      const lx = sp.x - Math.sin(sp.h) * 0.06, lz = sp.z - Math.cos(sp.h) * 0.06;
      const p = spawn(lx, lz, sp.h, { wealth: wl, carry: null }, 'sit');
      const [x, z] = rec.toW(lx, lz);
      p.bench = { s: { alive: true, sitters: 1 }, x, z, h: sp.h + rec.th }; p.anim.benchW = 1;
      if (sp.talk) p.anim.gest = 0.3;
      // their food and drink on the table in front of them
      if (sp.tbl && (s.kind === 'restaurant' || s.kind === 'cafe' || s.kind === 'bar') && typeof MealProps !== 'undefined' && Math.random() < 0.85) {
        const g = MealProps.setting(s.kind, s.name), d = clamp(sp.tbl - 0.11, 0.33, 0.48);
        g.position.set(lx + Math.sin(sp.h) * d, IN_F + (sp.ty || 0.75), lz + Math.cos(sp.h) * d); g.rotation.y = sp.h;
        rec.group.add(g);
      }
    }
    const stands = f.stands.slice().sort(() => Math.random() - 0.5);
    const nStand = Math.round(stands.length * busy * (0.4 + 0.6 * Math.random()));
    for (let i = 0; i < Math.min(nStand, 5); i++) { const sp = stands[i]; spawn(sp.x, sp.z, sp.h, { wealth: wl }); }
    const nDance = Math.round(f.dancers.length * busy);
    for (let i = 0; i < Math.min(nDance, 12); i++) {
      const sp = f.dancers[i];
      const p = spawn(sp.x, sp.z, sp.h, { wealth: wl === 0 ? 1 : wl, phone: false, carry: null, backpack: false });
      p.state = 'party'; p.partyH = sp.h + rec.th; p.dancer = true;
    }
    // (and whatever the fit runs itself: the barbers' customers)
    if (f.populate) f.populate(rec, spawn, busy);
  },
  // ---- things to do inside: the nearest counter you're standing at ----
  spot() {
    if (!this.inside || Player.vehicle) return null;
    const rec = this.built.get(this.inside.id);
    if (!rec) return null;
    let best = null, bd = 1e9;
    for (const sp of rec.spots) { const d = d2(sp.x, sp.z, Player.x, Player.z); if (d < sp.r * sp.r && d < bd) { bd = d; best = sp; } }
    if (best) best.rec = rec;
    return best;
  },
  prompt(key) { const s = this.spot(); return s ? `${key('E')} ${typeof s.text === 'function' ? s.text() : s.text}` : null; },
  interact() {
    const s = this.spot();
    if (!s) return false;
    if (Brain.on && !Brain.serve(this.inside)) return true;
    s.fn(s, this.inside);
    return true;
  },
  // the camera stays in the room with you
  clampCamera(cam) {
    const s = this.inside;
    if (!s) return;
    const r = s.rect, m = 0.22;
    cam.position.x = clamp(cam.position.x, r.x0 + m, r.x1 - m);
    cam.position.z = clamp(cam.position.z, r.z0 + m, r.z1 - m);
    cam.position.y = clamp(cam.position.y, IN_F + 0.5, IN_C - 0.18);
  },
};

// how full a place is at this hour (0..1)
function shopBusyness(kind, hr) {
  const bump = (c, w) => Math.exp(-((hr - c) * (hr - c)) / (2 * w * w));
  if (kind === 'restaurant') return clamp(0.25 + 0.7 * Math.max(bump(12.8, 1.2), bump(19.3, 1.6)), 0, 1);
  if (kind === 'cafe') return clamp(0.3 + 0.65 * Math.max(bump(8.5, 1.4), bump(15, 1.5)), 0, 1);
  if (kind === 'bar') return clamp(0.2 + 0.8 * bump(21.5, 2.2) + 0.3 * bump(18, 1), 0, 1);
  if (kind === 'club') return clamp(0.3 + 0.7 * Math.max(bump(24.5, 1.8), bump(0.5, 1.8)), 0, 1);
  if (kind === 'laundry') return clamp(0.3 + 0.5 * Math.max(bump(10.5, 2), bump(19, 2.2)), 0, 1);
  if (kind === 'casino') return clamp(0.45 + 0.55 * Math.max(bump(22.5, 3), bump(1, 2)), 0, 1);
  if (kind === 'gym') return clamp(0.3 + 0.6 * Math.max(bump(7, 1.2), bump(18.5, 1.6)), 0, 1);
  return clamp(0.35 + 0.4 * bump(14, 3), 0, 1);
}

// ---------- textures ----------
function makeTileCanvas(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), R = mulberry32(kind.length * 97 + 3);
  if (kind === 'checker') {
    // 30 cm black and white tiles (the canvas is one metre... repeat 1 per metre would be 0.3; use 2 m per tile set)
    const n = 8, s = 512 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const w = (i + j) % 2; g.fillStyle = w ? '#e8e6e0' : '#1d1e20'; g.fillRect(i * s, j * s, s, s); }
    g.strokeStyle = 'rgba(80,80,80,0.5)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
  } else if (kind === 'terrazzo') {
    g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 2600; k++) { const cs = ['#8a8478', '#b8a890', '#f2eee6', '#6a6a70', '#c87a5a', '#5a7a8a']; g.fillStyle = cs[Math.floor(R() * cs.length)]; const r = 1 + R() * 4; g.beginPath(); g.ellipse(R() * 512, R() * 512, r, r * (0.5 + R() * 0.5), R() * 3, 0, TAU); g.fill(); }
  } else if (kind === 'carpet') {
    g.fillStyle = '#16121e'; g.fillRect(0, 0, 512, 512);
    // arcade carpet: neon squiggles, stars and circles on near-black
    const cs = ['#ff3aa8', '#3ad8ff', '#ffe23a', '#7a5aff', '#3aff8a'];
    for (let k = 0; k < 140; k++) {
      g.strokeStyle = cs[Math.floor(R() * cs.length)]; g.lineWidth = 3 + R() * 3;
      const x = R() * 512, y = R() * 512, t = R();
      g.beginPath();
      if (t < 0.4) { g.moveTo(x, y); for (let i = 1; i < 5; i++) g.lineTo(x + i * 10, y + (i % 2 ? -10 : 10)); }
      else if (t < 0.7) g.arc(x, y, 6 + R() * 10, 0, TAU);
      else { g.moveTo(x - 8, y); g.lineTo(x + 8, y); g.moveTo(x, y - 8); g.lineTo(x, y + 8); }
      g.stroke();
    }
  } else if (kind === 'plain') {
    // office carpet tiles: grey-blue with a faint weave
    g.fillStyle = '#5a6068'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 9000; k++) { g.fillStyle = R() < 0.5 ? 'rgba(120,128,140,0.35)' : 'rgba(30,34,40,0.35)'; g.fillRect(R() * 512, R() * 512, 2, 1); }
    g.strokeStyle = 'rgba(30,32,36,0.5)'; g.lineWidth = 2; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 256); g.lineTo(512, i * 256); g.stroke(); }
  } else if (kind === 'vct') {
    // institutional vinyl tiles: off-white squares with grey speckle, a few darker ones
    const n = 4, s = 512 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const t = R(); g.fillStyle = t < 0.12 ? '#b8bcbc' : t < 0.3 ? '#d4d6d2' : '#e2e2dc'; g.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 260; k++) { g.fillStyle = R() < 0.5 ? 'rgba(120,124,126,0.45)' : 'rgba(250,250,246,0.5)'; g.fillRect(i * s + R() * s, j * s + R() * s, 1 + R() * 3, 1 + R() * 2); }
    }
    g.strokeStyle = 'rgba(90,92,94,0.35)'; g.lineWidth = 1.5; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
  } else if (kind === 'ceil') {
    // a suspended ceiling: 60 cm tiles in a white grid, fissured
    g.fillStyle = '#ecece6'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 7000; k++) { g.fillStyle = R() < 0.6 ? 'rgba(160,160,150,0.35)' : 'rgba(255,255,255,0.5)'; g.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1); }
    g.strokeStyle = '#f8f8f4'; g.lineWidth = 7; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 256); g.lineTo(512, i * 256); g.stroke(); }
    g.strokeStyle = 'rgba(120,120,116,0.5)'; g.lineWidth = 1; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 256 + 4, 0); g.lineTo(i * 256 + 4, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 256 + 4); g.lineTo(512, i * 256 + 4); g.stroke(); }
  } else if (kind === 'rubber') {
    g.fillStyle = '#26282b'; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 5000; k++) { g.fillStyle = R() < 0.5 ? 'rgba(90,90,96,0.6)' : 'rgba(10,10,12,0.6)'; g.fillRect(R() * 512, R() * 512, 2, 2); }
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  }
  return c;
}
// menus, art, screens: one atlas of 4 x 4 cells (512 x 256 each)
const ATLAS_CELL = { menuFood: 0, menuCafe: 1, menuBar: 2, menuTaco: 3, art0: 4, art1: 5, art2: 6, art3: 7, tvSport: 8, tvNews: 9, arcade0: 10, arcade1: 11, flash: 12, poster: 13, mirrorBar: 14, chalk: 15 };
function makeInteriorAtlas() {
  const cw = 512, ch = 256;
  const c = document.createElement('canvas'); c.width = cw * 4; c.height = ch * 4;
  const g = c.getContext('2d'), R = mulberry32(4242);
  const cell = i => [(i % 4) * cw, Math.floor(i / 4) * ch];
  const menu = (i, title, items, bg, fg, accent) => {
    const [x, y] = cell(i);
    g.fillStyle = bg; g.fillRect(x, y, cw, ch);
    g.fillStyle = accent; g.font = '700 34px "Oswald", Arial, sans-serif'; g.textAlign = 'center'; g.fillText(title, x + cw / 2, y + 42);
    g.font = '600 19px "Barlow Semi Condensed", Arial, sans-serif';
    items.forEach((it, k) => {
      const col = k < Math.ceil(items.length / 2) ? 0 : 1, row = col ? k - Math.ceil(items.length / 2) : k;
      const ix = x + 24 + col * cw / 2, iy = y + 82 + row * 30;
      g.textAlign = 'left'; g.fillStyle = fg; g.fillText(it[0], ix, iy);
      g.textAlign = 'right'; g.fillStyle = accent; g.fillText('$' + it[1], ix + cw / 2 - 44, iy);
    });
  };
  menu(0, 'MENU', [['Cheeseburger', '7.50'], ['Double stack', '9.95'], ['Fries', '3.50'], ['Onion rings', '4.25'], ['Chicken sandwich', '8.50'], ['Shake', '4.95'], ['Soda', '2.25'], ['Combo meal', '11.95']], '#151515', '#f2efe6', '#f5c542');
  menu(1, 'COFFEE & BAKERY', [['Espresso', '3.00'], ['Cappuccino', '4.50'], ['Latte', '4.75'], ['Cold brew', '4.25'], ['Croissant', '3.75'], ['Muffin', '3.25'], ['Bagel', '2.95'], ['Tea', '3.00']], '#2a2620', '#efe6d6', '#e8b46a');
  menu(2, 'ON TAP', [['House lager', '6'], ['Pale ale', '7'], ['Stout', '7'], ['Cider', '7'], ['Well drinks', '8'], ['Margarita', '10'], ['Wings', '12'], ['Nachos', '11']], '#101418', '#e8ecf0', '#ff7a45');
  menu(3, 'TACOS · BURRITOS', [['Asada taco', '2.75'], ['Al pastor', '2.75'], ['Carnitas', '2.75'], ['Burrito', '9.50'], ['Quesadilla', '7.50'], ['Pupusa', '3.25'], ['Horchata', '3.00'], ['Elote', '4.00']], '#1a3a2a', '#fff6e0', '#ffd166');
  // art: abstract canvases
  for (let k = 0; k < 4; k++) {
    const [x, y] = cell(4 + k);
    if (artDraw(g, ['S3', 'S4', 'S5', 'S6'][k], x, y, cw, ch)) continue;   // a picture made for the walls
    const bg = ['#efe8da', '#1d2433', '#e8c8a8', '#d8e2e8'][k];
    g.fillStyle = bg; g.fillRect(x, y, cw, ch);
    for (let n = 0; n < 9; n++) {
      g.fillStyle = ['#c8402e', '#1d3a6a', '#e8b23a', '#2a6a5a', '#141414', '#f2efe6', '#a85a8a'][Math.floor(R() * 7)];
      g.globalAlpha = 0.85;
      if (R() < 0.5) g.fillRect(x + R() * cw * 0.8, y + R() * ch * 0.8, 30 + R() * 160, 20 + R() * 120);
      else { g.beginPath(); g.arc(x + R() * cw, y + R() * ch, 15 + R() * 70, 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  // a game on the TV: a green pitch, players, a score bug; and the news
  {
    const [x, y] = cell(8);
    // the broadcast (stretched to the cell: the screens it shows on are wider than 2:1 squashes back)
    if (!artDraw(g, 'S2', x, y, cw, ch, 'fill')) {
      const grd = g.createLinearGradient(x, y, x, y + ch); grd.addColorStop(0, '#2a7a3a'); grd.addColorStop(1, '#1f5a2a'); g.fillStyle = grd; g.fillRect(x, y, cw, ch);
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; g.strokeRect(x + 30, y + 40, cw - 60, ch - 70); g.beginPath(); g.moveTo(x + cw / 2, y + 40); g.lineTo(x + cw / 2, y + ch - 30); g.stroke();
      for (let n = 0; n < 14; n++) { g.fillStyle = n < 7 ? '#e8402e' : '#f2f2f2'; g.fillRect(x + 50 + R() * (cw - 100), y + 60 + R() * (ch - 110), 7, 14); }
    }
    g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(x + 16, y + 10, 190, 26); g.fillStyle = '#fff'; g.font = '700 18px Arial'; g.textAlign = 'left'; g.fillText('CBY 2  -  1  LKS', x + 26, y + 29);
  }
  {
    const [x, y] = cell(9);
    const anchor = artDraw(g, 'S1', x, y, cw, ch, 'fill');
    if (!anchor) { g.fillStyle = '#20304a'; g.fillRect(x, y, cw, ch); }
    g.fillStyle = '#c8302a'; g.fillRect(x, y + ch - 56, cw, 34); g.fillStyle = '#fff'; g.font = '700 20px Arial'; g.textAlign = 'left'; g.fillText('BREAKING: HEAT WAVE ROLLS INTO COBALT BAY', x + 14, y + ch - 33);
    if (!anchor) { g.fillStyle = '#d8b090'; g.beginPath(); g.arc(x + 150, y + 105, 42, 0, TAU); g.fill(); g.fillStyle = '#3a3a48'; g.fillRect(x + 92, y + 145, 116, 60); }
  }
  // arcade screens
  for (let k = 0; k < 2; k++) {
    const [x, y] = cell(10 + k);
    g.fillStyle = '#05060a'; g.fillRect(x, y, cw, ch);
    for (let n = 0; n < 60; n++) { g.fillStyle = ['#ff3aa8', '#3ad8ff', '#ffe23a', '#3aff8a'][Math.floor(R() * 4)]; g.fillRect(x + R() * cw, y + R() * ch, 6 + R() * 18, 6 + R() * 10); }
    g.fillStyle = '#fff'; g.font = '700 26px "Bungee", Arial'; g.textAlign = 'center'; g.fillText(k ? 'HI 48120' : 'INSERT COIN', x + cw / 2, y + 40);
  }
  // tattoo flash sheet
  {
    const [x, y] = cell(12);
    g.fillStyle = '#efe6d2'; g.fillRect(x, y, cw, ch);
    for (let n = 0; n < 8; n++) {
      const cx = x + 60 + (n % 4) * 125, cy = y + 70 + Math.floor(n / 4) * 120;
      g.strokeStyle = '#141414'; g.lineWidth = 4; g.fillStyle = ['#c8302a', '#1d6a3a', '#e8b23a', '#2a4a8a'][n % 4];
      g.beginPath();
      if (n % 3 === 0) { g.moveTo(cx, cy - 34); for (let i = 1; i <= 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 14 : 34; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }
      else if (n % 3 === 1) { g.moveTo(cx, cy + 30); g.bezierCurveTo(cx - 50, cy - 10, cx - 20, cy - 45, cx, cy - 18); g.bezierCurveTo(cx + 20, cy - 45, cx + 50, cy - 10, cx, cy + 30); }
      else g.arc(cx, cy, 30, 0, TAU);
      g.closePath(); g.fill(); g.stroke();
    }
  }
  // a gig poster, the mirror behind a bar, a chalk board
  {
    const [x, y] = cell(13);
    if (artDraw(g, 'S7', x, y, cw, ch, 'fill')) {
      // the band's banner art, its name in the empty sky on the left
      g.fillStyle = '#fff6e0'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 8; g.textAlign = 'left';
      g.font = '900 52px "Bungee", Arial Black'; g.fillText('LIVE', x + 26, y + 92);
      g.font = '700 22px Arial'; g.fillText('THE SALT FLATS', x + 28, y + 134); g.fillText('FRIDAY', x + 28, y + 162);
      g.shadowBlur = 0; g.shadowColor = 'transparent';
    } else { g.fillStyle = '#e8402e'; g.fillRect(x, y, cw, ch); g.fillStyle = '#141414'; g.font = '900 64px "Bungee", Arial Black'; g.textAlign = 'center'; g.fillText('LIVE', x + cw / 2, y + 100); g.font = '700 26px Arial'; g.fillText('THE SALT FLATS · FRIDAY', x + cw / 2, y + 160); }
  }
  { const [x, y] = cell(14); const grd = g.createLinearGradient(x, y, x + cw, y + ch); grd.addColorStop(0, '#3a3228'); grd.addColorStop(1, '#14100c'); g.fillStyle = grd; g.fillRect(x, y, cw, ch); }
  { const [x, y] = cell(15); g.fillStyle = '#1e2420'; g.fillRect(x, y, cw, ch); g.fillStyle = '#f2efe6'; g.font = '600 28px "Pacifico", cursive'; g.textAlign = 'center'; g.fillText("Today's special", x + cw / 2, y + 70); g.font = '600 22px Arial'; g.fillText('Ask us what is fresh', x + cw / 2, y + 130); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  return t;
}
// the uv rectangle of an atlas cell (the canvas is flipped: row 0 is at the top)
function atlasUV(i) {
  const u0 = (i % 4) / 4, v1 = 1 - Math.floor(i / 4) / 4;
  return [u0, v1 - 0.25, u0 + 0.25, v1];
}
// a flat picture on a wall: (x, y, z) is its centre, facing f ('+z', '-z', '+x', '-x')
function wallPic(pb, cellI, x, y, z, w, h, f, col = _ic('#ffffff')) {
  const [u0, v0, u1, v1] = atlasUV(cellI);
  const hw = w / 2, hh = h / 2;
  let a, b, c, d;
  if (f === '+z') { a = [x - hw, y - hh, z]; b = [x + hw, y - hh, z]; c = [x + hw, y + hh, z]; d = [x - hw, y + hh, z]; }
  else if (f === '-z') { a = [x + hw, y - hh, z]; b = [x - hw, y - hh, z]; c = [x - hw, y + hh, z]; d = [x + hw, y + hh, z]; }
  else if (f === '+x') { a = [x, y - hh, z + hw]; b = [x, y - hh, z - hw]; c = [x, y + hh, z - hw]; d = [x, y + hh, z + hw]; }
  else { a = [x, y - hh, z - hw]; b = [x, y - hh, z + hw]; c = [x, y + hh, z + hw]; d = [x, y + hh, z - hw]; }
  pb.quad(a, b, c, d, col, [0.6, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
}

// ---------- the room shell: floor, walls, ceiling and lights, and the shop front seen from both sides ----------
function roomShell(B, W, D, R, s, fit) {
  const F = IN_F, C = IN_C, pb = B.pb;
  const wallC = _ic(fit.wall), ceilC = _ic(fit.ceil);
  // floor and ceiling
  B.fl.quad([0, F, 0], [W, F, 0], [W, F, -D], [0, F, -D], _ic(fit.floorTint || '#ffffff'), fit.floor === 'wood' ? [0.42, 0] : fit.floor === 'conc' ? [0.35, 0] : [0.55, 0], [0, 0], [W, 0], [W, D], [0, D]);
  pb.quad([0, C, -D], [W, C, -D], [W, C, 0], [0, C, 0], ceilC, [0.9, 0]);
  // walls, facing in
  pb.quad([0, F, -D], [W, F, -D], [W, C, -D], [0, C, -D], wallC, [0.85, 0]);
  pb.quad([0, F, 0], [0, F, -D], [0, C, -D], [0, C, 0], wallC.clone().multiplyScalar(0.94), [0.85, 0]);
  pb.quad([W, F, -D], [W, F, 0], [W, C, 0], [W, C, -D], wallC.clone().multiplyScalar(0.94), [0.85, 0]);
  // the inside of the front wall: under the window, over it, over the door
  const zi = -0.25;
  pb.box(0, W - IN_DOOR_W, 0, IN_WIN0, zi, 0, _ic(fit.kick || '#2a2b2e'), [0.5, 0.3]);
  pb.quad([0, IN_WIN1, zi], [W, IN_WIN1, zi], [W, C, zi], [0, C, zi], wallC, [0.85, 0]);
  // baseboards
  const bb = _ic(fit.base || '#3a3632');
  pb.box(0, W, F, F + 0.1, -D, -D + 0.02, bb, [0.6, 0]); pb.box(0, 0.02, F, F + 0.1, -D, -0.3, bb, [0.6, 0]); pb.box(W - 0.02, W, F, F + 0.1, -D, -0.3, bb, [0.6, 0]);
  // the shop front: frame and mullions in the glass line, the door's frame and transom, the reveals
  const fr = _ic(fit.frame || '#1e2024'), zg = -0.14;
  const mb = (x0, x1, y0, y1) => pb.box(x0, x1, y0, y1, zg - 0.06, zg + 0.06, fr, RM.metal);
  mb(0, W, IN_WIN0, IN_WIN0 + 0.06); mb(0, W, IN_WIN1 - 0.06, IN_WIN1); mb(0, 0.06, IN_WIN0, IN_WIN1);
  const xd = W - IN_DOOR_W;
  mb(xd - 0.03, xd + 0.04, 0, IN_WIN1); mb(W - 0.06, W, 0, IN_WIN1); mb(xd, W, IN_TRANSOM - 0.05, IN_TRANSOM + 0.02);
  for (let x = 1.6; x < xd - 0.5; x += 1.6) mb(x - 0.025, x + 0.025, IN_WIN0, IN_WIN1);
  pb.box(xd, W, 0, F, zg - 0.3, 0.02, _ic('#8a8c8e'), RM.metal);                                  // the threshold
  pb.quad([0, 0, 0], [0, IN_WIN1, 0], [0, IN_WIN1, zg], [0, 0, zg], _ic('#9a968e'), [0.8, 0]);   // left reveal
  pb.quad([W, IN_WIN1, 0], [W, 0, 0], [W, 0, zg], [W, IN_WIN1, zg], _ic('#9a968e'), [0.8, 0]);   // right reveal
  pb.quad([0, IN_WIN1, 0], [W, IN_WIN1, 0], [W, IN_WIN1, zg], [0, IN_WIN1, zg], _ic('#8a8680'), [0.8, 0]);
  B.gs.quad([0.06, IN_WIN0 + 0.06, zg], [xd - 0.03, IN_WIN0 + 0.06, zg], [xd - 0.03, IN_WIN1 - 0.06, zg], [0.06, IN_WIN1 - 0.06, zg], _ic('#ffffff'), [0.05, 0]);
  B.gs.quad([xd + 0.04, IN_TRANSOM + 0.02, zg], [W - 0.06, IN_TRANSOM + 0.02, zg], [W - 0.06, IN_WIN1 - 0.06, zg], [xd + 0.04, IN_TRANSOM + 0.02, zg], _ic('#ffffff'), [0.05, 0]);
  // lights
  const lc = _ic(fit.lightCol || '#fff4e0').multiplyScalar(fit.lightK || 2.2);
  if (fit.lights === 'panel') {
    for (let x = 1.2; x < W - 0.6; x += 2.4) for (let z = -1.4; z > -D + 0.6; z -= 2.2) B.gl.box(x - 0.3, x + 0.3, C - 0.03, C - 0.01, z - 0.3, z + 0.3, lc, [1, 0], true);
  } else if (fit.lights === 'pendant') {
    for (const [x, z] of fit.pendants || []) {
      pb.box(x - 0.005, x + 0.005, C - 0.42, C, z - 0.005, z + 0.005, _ic('#111'), [0.5, 0]);
      pb.cyl(x, z, 0.2, 0.06, C - 0.56, C - 0.4, _ic(fit.shade || '#1c1c1e'), RM.metal, 12, false);
      B.gl.cyl(x, z, 0.07, 0.07, C - 0.57, C - 0.5, lc, [1, 0], 8);
    }
  } else if (fit.lights === 'track') {
    pb.box(0.4, W - 0.4, C - 0.06, C - 0.02, -D * 0.4 - 0.03, -D * 0.4 + 0.03, _ic('#1a1a1a'), RM.metal);
    for (let x = 0.8; x < W - 0.6; x += 1.1) { pb.box(x - 0.06, x + 0.06, C - 0.22, C - 0.06, -D * 0.4 - 0.06, -D * 0.4 + 0.06, _ic('#151515'), RM.metal); B.gl.box(x - 0.05, x + 0.05, C - 0.235, C - 0.225, -D * 0.4 - 0.05, -D * 0.4 + 0.05, lc, [1, 0], true); }
  }
}

// ---------- furniture ----------
const FK = {
  // a box turned by heading h about (cx, cz) in the room frame
  ob(pb, cx, cz, w, d, y0, y1, h, col, rm = [0.7, 0]) { pb.obox(cx, cz, w, d, y0, y1, h, typeof col === 'string' ? _ic(col) : col, rm); },
  table(pb, cx, cz, w, d, top, leg, round = false, h = 0.75) {
    const F = IN_F;
    if (round) { pb.cyl(cx, cz, w / 2, w / 2, F + h - 0.04, F + h, _ic(top), [0.4, 0], 16); pb.cyl(cx, cz, 0.04, 0.04, F, F + h - 0.04, _ic(leg), RM.metal, 8); pb.cyl(cx, cz, 0.22, 0.22, F, F + 0.03, _ic(leg), RM.metal, 12); }
    else {
      pb.box(cx - w / 2, cx + w / 2, F + h - 0.04, F + h, cz - d / 2, cz + d / 2, _ic(top), [0.45, 0]);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pb.box(cx + a * (w / 2 - 0.06) - 0.025, cx + a * (w / 2 - 0.06) + 0.025, F, F + h - 0.04, cz + b * (d / 2 - 0.06) - 0.025, cz + b * (d / 2 - 0.06) + 0.025, _ic(leg), RM.metal);
    }
  },
  chair(pb, cx, cz, h, col, leg = '#1a1a1a') {
    const F = IN_F, s = Math.sin(h), c = Math.cos(h);
    const at = (a, b) => [cx + a * c + b * s, cz - a * s + b * c];
    pb.obox(cx, cz, 0.44, 0.44, F + 0.44, F + 0.48, h, _ic(col), [0.6, 0]);
    const [bx, bz] = at(0, -0.2); pb.obox(bx, bz, 0.42, 0.04, F + 0.48, F + 0.9, h, _ic(col), [0.6, 0]);
    for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) { const [x, z] = at(a, b); pb.box(x - 0.018, x + 0.018, F, F + 0.44, z - 0.018, z + 0.018, _ic(leg), RM.metal); }
  },
  stool(pb, cx, cz, h, seat = '#1a1a1a', y = 0.75) {
    const F = IN_F;
    pb.cyl(cx, cz, 0.19, 0.19, F + y - 0.06, F + y, _ic(seat), [0.5, 0], 12);
    pb.cyl(cx, cz, 0.03, 0.03, F, F + y - 0.06, _ic('#9a9ea2'), RM.metal, 6);
    pb.cyl(cx, cz, 0.2, 0.2, F + 0.28, F + 0.3, _ic('#9a9ea2'), RM.metal, 10, false);
    pb.cyl(cx, cz, 0.18, 0.18, F, F + 0.025, _ic('#9a9ea2'), RM.metal, 10);
  },
  // a booth: a bench seat with a tall upholstered back, facing h
  booth(pb, cx, cz, len, h, col) {
    const F = IN_F, s = Math.sin(h), c = Math.cos(h);
    const at = (a, b) => [cx + a * c + b * s, cz - a * s + b * c];
    pb.obox(cx, cz, len, 0.5, F, F + 0.45, h, _ic(col).multiplyScalar(0.7), [0.8, 0]);
    pb.obox(cx, cz, len, 0.5, F + 0.45, F + 0.52, h, _ic(col), [0.7, 0]);
    const [bx, bz] = at(0, -0.28); pb.obox(bx, bz, len, 0.14, F + 0.45, F + 1.15, h, _ic(col), [0.7, 0]);
  },
  // a counter along x from x0 to x1, between z0 and z1, with a top and a front panel
  counter(pb, x0, x1, z0, z1, h, front, top) {
    const F = IN_F;
    pb.box(x0, x1, F, F + h - 0.04, z0, z1, _ic(front), [0.6, 0]);
    pb.box(x0 - 0.03, x1 + 0.03, F + h - 0.04, F + h, z0 - 0.04, z1 + 0.04, _ic(top), [0.3, 0]);
    pb.box(x0, x1, F, F + 0.1, z1 - 0.02, z1 + 0.01, _ic('#151515'), [0.6, 0]);
  },
  // shelving: a run of shelves along x (or z if alongZ), stocked with goods
  shelves(pb, x0, x1, z0, z1, h, R, goods = 'mixed', alongZ = false) {
    const F = IN_F, frame = _ic('#d8d8d4'), back = _ic('#b8b8b4');
    pb.box(x0, x1, F, F + 0.12, z0, z1, _ic('#7a7a7a'), [0.6, 0]);
    if (alongZ) pb.box(x0 + (x1 - x0) / 2 - 0.02, x0 + (x1 - x0) / 2 + 0.02, F, F + h, z0, z1, back, [0.7, 0]);
    else pb.box(x0, x1, F, F + h, z0 + (z1 - z0) / 2 - 0.02, z0 + (z1 - z0) / 2 + 0.02, back, [0.7, 0]);
    const rows = Math.max(3, Math.round(h / 0.4));
    for (let r = 0; r < rows; r++) {
      const y = F + 0.12 + r * (h - 0.15) / rows;
      pb.box(x0, x1, y, y + 0.025, z0, z1, frame, RM.metal);
      // goods (V104): stocked the way a real shelf is, in facings (the same product two to six times side by side),
      // packaging mostly pale with a coloured label band rather than toy-bright blocks; books in muted cloth and
      // leather colours, some with a title band near the top; bottles with their labels
      const L = alongZ ? z1 - z0 : x1 - x0;
      const ins = 0.03;
      const put = (u0, u1, ya, yb, col, rm, bulge = 0) => {
        if (alongZ) pb.box(x0 + ins - bulge, x1 - ins + bulge, ya, yb, z0 + u0, z0 + u1, col, rm);
        else pb.box(x0 + u0, x0 + u1, ya, yb, z0 + ins - bulge, z1 - ins + bulge, col, rm);
      };
      const MIX = ['#f2efe6', '#ece8de', '#e2ddd0', '#f4f2ec', '#c43a2a', '#2a5aa8', '#e8c23a', '#2a8a4a', '#1c1c1c', '#7a4a2a', '#a8c8e0', '#e87a3a'];
      const ACC = ['#c43a2a', '#2a5aa8', '#e8a23a', '#2a8a4a', '#7a3a8a', '#1c1c1c', '#d85a7a', '#3aa8c8'];
      const BOOK = ['#5a2424', '#24304f', '#2a4a34', '#8a6a3a', '#1e1e1e', '#d8d0bc', '#4a2e48', '#6a5a4a', '#2e4a5a', '#7a3a2a'];
      let u = 0.03;
      while (u < L - 0.05) {
        if (R() < 0.06) { u += 0.06 + R() * 0.08; continue; }
        if (goods === 'books') {
          const w = 0.025 + R() * 0.03, gh = 0.19 + R() * 0.11, dark = R() < 0.75;
          const c = _ic(BOOK[Math.floor(R() * BOOK.length)]);
          put(u, u + w * 0.94, y + 0.025, y + 0.025 + gh, c, [0.7, 0]);
          if (R() < 0.45) put(u, u + w * 0.94, y + 0.025 + gh * 0.76, y + 0.025 + gh * 0.84, _ic(dark ? '#d8c890' : '#3a3a3a'), [0.5, 0.2], 0.002);
          u += w;
          continue;
        }
        const bot = goods === 'bottles';
        const w = bot ? 0.07 + R() * 0.03 : 0.06 + R() * 0.12;
        const gh = bot ? 0.24 + R() * 0.1 : 0.08 + R() * 0.24;
        const n = 2 + Math.floor(R() * (bot ? 3 : 5));
        const body = bot ? _ic(['#2a4a24', '#5a2e14', '#c8c0a0', '#162016', '#6a1e1e', '#d8d4c8'][Math.floor(R() * 6)]) : _ic(MIX[Math.floor(R() * MIX.length)]);
        const light = body.r + body.g + body.b > 2.2;
        const lab = bot ? _ic(['#f2ecdc', '#e8d8b0', '#1c1c1c', '#c8a050'][Math.floor(R() * 4)]) : _ic(light ? ACC[Math.floor(R() * ACC.length)] : '#f2efe6');
        const rm = bot ? [0.12, 0.1] : [0.5, 0];
        for (let k = 0; k < n && u < L - 0.05; k++) {
          put(u, u + w * 0.92, y + 0.025, y + 0.025 + gh, body, rm);
          put(u, u + w * 0.92, y + 0.025 + gh * (bot ? 0.25 : 0.32), y + 0.025 + gh * (bot ? 0.55 : 0.62), lab, [0.45, 0], 0.003);
          u += w;
        }
      }
    }
  },
  // a drinks fridge with glass doors and a lit inside, against the wall at z (facing +z)
  fridge(B, x0, x1, z, h = 2.0) {
    const F = IN_F, R = mulberry32(Math.floor(x0 * 100));
    B.pb.box(x0, x1, F, F + h, z, z + 0.7, _ic('#e8e8e4'), [0.4, 0.3]);
    B.gl.box(x0 + 0.05, x1 - 0.05, F + h - 0.12, F + h - 0.08, z + 0.69, z + 0.71, _ic('#ffffff').multiplyScalar(1.6), [1, 0]);
    for (let r = 0; r < 4; r++) {
      const y = F + 0.25 + r * 0.42;
      for (let x = x0 + 0.08; x < x1 - 0.08; x += 0.09) B.pb.box(x, x + 0.07, y, y + 0.25, z + 0.45, z + 0.55, _ic(['#d82a2a', '#2a6ad8', '#f2d23a', '#2ab85a', '#f2efe6', '#e86a2a', '#1a1a1a'][Math.floor(R() * 7)]), [0.2, 0.1]);
    }
    B.gs.quad([x0 + 0.04, F + 0.12, z + 0.71], [x1 - 0.04, F + 0.12, z + 0.71], [x1 - 0.04, F + h - 0.06, z + 0.71], [x0 + 0.04, F + h - 0.06, z + 0.71], _ic('#ffffff'), [0.05, 0]);
    for (let x = x0; x <= x1 + 1e-3; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 0.75))) B.pb.box(x - 0.03, x + 0.03, F + 0.1, F + h, z + 0.68, z + 0.74, _ic('#bfc2c4'), RM.metal);
  },
  // a clothes rail along x with garments hanging, mostly neutrals
  rack(pb, x0, x1, cz, R, y = 1.55) {
    const F = IN_F, steel = _ic('#b8bcc0');
    pb.box(x0, x1, F + y - 0.02, F + y + 0.02, cz - 0.02, cz + 0.02, steel, RM.metal);
    for (const x of [x0, x1]) pb.box(x - 0.02, x + 0.02, F, F + y, cz - 0.02, cz + 0.02, steel, RM.metal);
    for (let x = x0 + 0.06; x < x1 - 0.04; x += 0.07 + R() * 0.03) {
      const col = _ic(R() < 0.55 ? ['#1a1a1c', '#f2efe6', '#5b5f66', '#1d2433', '#b9a888'][Math.floor(R() * 5)] : ['#a8323a', '#2d4fa1', '#d4892a', '#3a5578', '#c46a8a', '#4a5238'][Math.floor(R() * 6)]);
      const len = 0.6 + R() * 0.45;
      pb.box(x, x + 0.03, F + y - len, F + y - 0.03, cz - 0.22, cz + 0.22, col, RM.fabric);
    }
  },
  mannequin(pb, cx, cz, h, col) {
    const F = IN_F, c = _ic(col), skin = _ic('#e8e2d8');
    pb.cyl(cx, cz, 0.18, 0.18, F, F + 0.03, _ic('#222'), RM.metal, 10); pb.cyl(cx, cz, 0.015, 0.015, F, F + 0.9, _ic('#888'), RM.metal, 6);
    pb.obox(cx, cz, 0.36, 0.22, F + 0.9, F + 1.5, h, c, RM.fabric); pb.obox(cx, cz, 0.3, 0.2, F + 0.62, F + 0.9, h, _ic('#2a2c30'), RM.fabric);
    pb.cyl(cx, cz, 0.05, 0.05, F + 1.5, F + 1.6, skin, [0.5, 0], 8); pb.cyl(cx, cz, 0.1, 0.1, F + 1.6, F + 1.82, skin, [0.4, 0], 10);
  },
  plant(pb, cx, cz, s = 1) {
    const F = IN_F, R = mulberry32(Math.floor(cx * 977 + cz * 131));
    pb.cyl(cx, cz, 0.2 * s, 0.16 * s, F, F + 0.4 * s, _ic(R() < 0.5 ? '#c8c2b4' : '#2a2c30'), [0.6, 0], 10);
    for (let k = 0; k < 7; k++) { const a = R() * TAU, r = 0.12 * s * R(); pb.obox(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 0.22 * s, 0.05 * s, F + 0.4 * s, F + (0.8 + R() * 0.8) * s, a, _ic('#2f5a2a').multiplyScalar(0.8 + R() * 0.5), [0.7, 0]); }
  },
  // a screen (TV, arcade, menu) facing f, in the glowing atlas material
  screen(B, cellI, x, y, z, w, h, f, frame = true) {
    if (frame) { const t = 0.05; if (f === '+z' || f === '-z') B.pb.box(x - w / 2 - t, x + w / 2 + t, y - h / 2 - t, y + h / 2 + t, z - (f === '+z' ? 0.04 : -0.0), z + (f === '+z' ? 0.0 : 0.04), _ic('#0d0d0f'), [0.4, 0.2]); else B.pb.box(x - (f === '+x' ? 0.04 : 0), x + (f === '+x' ? 0 : 0.04), y - h / 2 - t, y + h / 2 + t, z - w / 2 - t, z + w / 2 + t, _ic('#0d0d0f'), [0.4, 0.2]); }
    const off = f === '+z' ? 0.005 : f === '-z' ? -0.005 : 0, offx = f === '+x' ? 0.005 : f === '-x' ? -0.005 : 0;
    wallPic(B.mn, cellI, x + offx, y, z + off, w, h, f, _ic('#ffffff').multiplyScalar(1.2));
  },
};

// ---------- the fit-outs, by kind of business ----------
const INTERIOR_FITS = {
  restaurant(B, W, D, R, s, f) {
    const name = s.name, mex = /TACO|BURRITO|PUPUSA|MEXICAN|TAQUERIA/.test(name), asian = /THAI|PHO|SUSHI|RAMEN|NOODLE|DIM SUM|KOREAN/.test(name), diner = /DINER|BURGER|PIZZA|DELI/.test(name);
    f.floor = diner ? 'tile' : mex ? 'terra' : 'wood';
    f.wall = mex ? '#e8b878' : asian ? '#e8e0d0' : diner ? '#e8e4dc' : '#d8ccb8';
    f.lights = 'pendant'; f.shade = asian ? '#c8402e' : diner ? '#c8c8c8' : '#1c1c1e';
    const pb = B.pb;
    // the counter across the back, the kitchen pass behind it, the menu over it
    const cz0 = -D + 0.9, cz1 = -D + 1.5;
    FK.counter(pb, 0.4, W - 0.4, cz0, cz1, 1.05, diner ? '#a83a2a' : mex ? '#2a6a4a' : '#3a2c22', diner ? '#e8e6e0' : '#6a5a48');
    pb.box(W * 0.25, W * 0.75, IN_F + 0.9, IN_F + 2.1, -D, -D + 0.05, _ic('#8a8c8e'), RM.metal);   // the pass to the kitchen
    FK.screen(B, mex ? ATLAS_CELL.menuTaco : ATLAS_CELL.menuFood, W / 2, 2.55, -D + 0.04, Math.min(2.6, W * 0.6), 0.9, '+z');
    pb.box(W - 1.0, W - 0.6, IN_F + 1.05, IN_F + 1.3, cz0 + 0.1, cz0 + 0.45, _ic('#2a2a2c'), [0.4, 0.3]);   // the register
    f.staff.push({ x: W * 0.55, z: -D + 0.45, h: 0, role: 'cashier', look: { shirt: diner ? '#c83a2a' : '#141416', hat: diner ? 'cap' : false, hatCol: '#c83a2a' } });
    if (R() < 0.7) f.staff.push({ x: W * 0.3, z: -D + 0.35, h: 0, role: 'cook', look: { shirt: '#f2efe6' } });
    f.spots.push({ x: W * 0.55, z: cz1 + 0.5, r: 1.4, text: mex ? 'Order tacos ($8)' : asian ? 'Order a bowl ($8)' : 'Order a burger ($8)', fn: sp => Meals.order(sp, sp && sp.rec, mex ? 'tacos' : asian ? 'bowl' : 'burger', 8) });
    f.stands.push({ x: W * 0.4, z: cz1 + 0.6, h: Math.PI }, { x: W * 0.4 + 0.2, z: cz1 + 1.3, h: Math.PI });
    // tables in the room: booths down the left wall, two-tops by the window
    const zA = cz1 + 1.6;
    if (diner && W > 4.6) {
      for (let z = zA + 0.5; z < -0.9; z += 1.9) {
        FK.booth(pb, 0.55, z - 0.62, 1.1, 0, '#a83a2a'); FK.booth(pb, 0.55, z + 0.62, 1.1, Math.PI, '#a83a2a');
        FK.table(pb, 0.55, z, 1.1, 0.7, '#e8e6e0', '#9a9ea2');
        f.seats.push({ x: 0.55, z: z - 0.52, h: 0, talk: true, tbl: 0.52 }, { x: 0.55, z: z + 0.52, h: Math.PI, tbl: 0.52 });
      }
    }
    const x0 = diner && W > 4.6 ? 1.7 : 0.8;
    for (let z = zA + 0.6; z < -1.0; z += 1.7) for (let x = x0 + 0.5; x < W - 1.4; x += 1.8) {
      FK.table(pb, x, z, 0.7, 0.7, asian ? '#3a2a20' : '#6a5038', '#1a1a1a', R() < 0.4);
      FK.chair(pb, x - 0.55, z, Math.PI / 2, asian ? '#2a1a14' : '#3a2c22'); FK.chair(pb, x + 0.55, z, -Math.PI / 2, asian ? '#2a1a14' : '#3a2c22');
      f.seats.push({ x: x - 0.55, z, h: Math.PI / 2, tbl: 0.55 }, { x: x + 0.55, z, h: -Math.PI / 2, tbl: 0.55 });
      f.pendants = f.pendants || []; f.pendants.push([x, z]);
    }
    f.pendants = f.pendants || []; f.pendants.push([W * 0.35, cz1 + 0.2], [W * 0.7, cz1 + 0.2]);
    if (R() < 0.7) FK.plant(pb, 0.4, -0.7, 1.1);
    wallPic(B.ar, ATLAS_CELL.art0 + Math.floor(R() * 4), 0.02, 1.9, (zA - 1) / 2 - 0.5, 1.2, 0.6, '+x');
  },
  cafe(B, W, D, R, s, f) {
    const pb = B.pb;
    f.floor = R() < 0.5 ? 'wood' : 'terra'; f.wall = ['#f2ece2', '#e8dccb', '#d8e2dc', '#2f3a36'][Math.floor(R() * 4)]; f.lights = 'pendant'; f.shade = '#e8e4dc';
    const dark = f.wall === '#2f3a36';
    // the counter along the left wall, a glass case of pastries in it, the espresso machine behind
    const cx0 = 0.35, cx1 = 1.0;
    pb.box(cx0, cx1, IN_F, IN_F + 1.0, -D + 0.4, -1.4, _ic('#5a4030'), [0.6, 0]);
    pb.box(cx0 - 0.03, cx1 + 0.05, IN_F + 1.0, IN_F + 1.04, -D + 0.37, -1.37, _ic('#e8e4dc'), [0.3, 0]);
    // pastry case: glass over lit trays
    const pz0 = -D + 1.2, pz1 = Math.min(-2.0, -D + 2.6);
    pb.box(cx0 + 0.02, cx1 + 0.02, IN_F + 0.98, IN_F + 1.02, pz0, pz1, _ic('#d8d4cc'), [0.4, 0]);
    for (let z = pz0 + 0.1; z < pz1 - 0.08; z += 0.16) for (let x = cx0 + 0.1; x < cx1 - 0.05; x += 0.16) pb.cyl(x, z, 0.055, 0.05, IN_F + 1.02, IN_F + 1.07, _ic(['#c8904a', '#8a5a2a', '#e8c88a', '#f2e6d0', '#6a3a1a'][Math.floor(R() * 5)]), [0.7, 0], 8);
    B.gl.box(cx0 + 0.04, cx1, IN_F + 1.38, IN_F + 1.4, pz0, pz1, _ic('#fff4e0').multiplyScalar(1.4), [1, 0]);
    B.gs.quad([cx1 + 0.05, IN_F + 1.04, pz0], [cx1 + 0.05, IN_F + 1.04, pz1], [cx1 + 0.05, IN_F + 1.4, pz1], [cx1 + 0.05, IN_F + 1.4, pz0], _ic('#ffffff'), [0.05, 0]);
    // the back bar: espresso machine, grinder, cups
    pb.box(0.02, 0.32, IN_F, IN_F + 0.95, -D + 0.4, -1.4, _ic('#3a2c22'), [0.6, 0]);
    pb.box(0.04, 0.3, IN_F + 0.95, IN_F + 1.32, -D + 1.0, -D + 1.7, _ic('#b8bcc0'), [0.25, 0.9]);
    pb.box(0.06, 0.28, IN_F + 1.32, IN_F + 1.36, -D + 1.0, -D + 1.7, _ic('#1a1a1a'), [0.4, 0.4]);
    for (let z = -D + 2.0; z < Math.min(-1.6, -D + 3.2); z += 0.12) pb.cyl(0.18, z, 0.04, 0.035, IN_F + 0.95, IN_F + 1.05, _ic('#f2efe6'), [0.3, 0], 8);
    FK.screen(B, ATLAS_CELL.menuCafe, 0.03, 2.45, (-D + 0.4 - 1.4) / 2, Math.min(2.4, D - 2.4), 0.85, '+x');
    f.staff.push({ x: 0.35 - 0.0 + 0.0, z: (-D + 1.6), h: Math.PI / 2, role: 'barista', look: { shirt: '#141416', fem: R() < 0.6 } });
    f.staff[f.staff.length - 1].x = 0.18;
    f.spots.push({ x: 1.6, z: (-D + 1.6), r: 1.4, text: 'Coffee and a croissant ($4)', fn: sp => Meals.order(sp, sp && sp.rec, 'coffee', 4) });
    f.stands.push({ x: 1.55, z: -D + 2.3, h: -Math.PI / 2 }, { x: 1.6, z: -D + 3.1, h: -Math.PI / 2 });
    // small round tables, a bench seat along the right wall, a bar of stools in the window
    for (let z = -D + 1.3; z < -2.2; z += 1.5) {
      if (W < 4.2) break;
      const x = W - 0.75;
      FK.table(pb, x, z, 0.6, 0.6, '#e8e4dc', '#1a1a1a', true);
      FK.chair(pb, x - 0.55, z, Math.PI / 2, dark ? '#c8a878' : '#2a2a2c'); f.seats.push({ x: x - 0.55, z, h: Math.PI / 2, talk: true, tbl: 0.55 });
      pb.box(W - 0.35, W - 0.02, IN_F, IN_F + 0.46, z - 0.6, z + 0.6, _ic(dark ? '#c8a878' : '#5a6a5a'), RM.fabric); f.seats.push({ x: W - 0.3, z, h: -Math.PI / 2, tbl: 0.45 });
    }
    pb.box(0.2, W - IN_DOOR_W - 0.25, IN_F + 1.02, IN_F + 1.06, -0.75, -0.42, _ic('#6a5038'), [0.4, 0]);
    f.stools = [];
    for (let x = 0.55; x < W - IN_DOOR_W - 0.4; x += 0.7) { FK.stool(pb, x, -1.05, 0, '#1a1a1a', 0.74); f.stools.push({ x, z: -1.05, h: 0, y: 0.74, tbl: 0.48, ty: 1.06 }); }
    f.pendants = [];
    for (let x = 1.6; x < W - 0.8; x += 1.6) f.pendants.push([x, -D * 0.5]);
    FK.plant(pb, W - 0.4, -0.6, 1.0);
    if (R() < 0.6) wallPic(B.ar, ATLAS_CELL.art0 + Math.floor(R() * 4), W - 0.02, 2.0, -D * 0.5, 1.1, 0.55, '-x');
  },
  bar(B, W, D, R, s, f) {
    const pb = B.pb, sports = /SPORTS/.test(s.name), lounge = /LOUNGE/.test(s.name);
    f.floor = 'wood'; f.floorTint = '#6a5a4a'; f.wall = lounge ? '#2a1a24' : '#2a2420'; f.ceil = '#141210'; f.lights = 'pendant'; f.shade = '#2a2018'; f.lightCol = '#ffb878'; f.lightK = 1.6; f.kick = '#141210';
    // the bar down the left side, the back bar with lit bottles and a mirror
    const bx0 = 1.0, bx1 = 1.55;
    pb.box(bx0, bx1, IN_F, IN_F + 1.05, -D + 0.5, -1.6, _ic('#4a2a18'), [0.5, 0]);
    pb.box(bx0 - 0.08, bx1 + 0.06, IN_F + 1.05, IN_F + 1.1, -D + 0.45, -1.55, _ic('#2a1810'), [0.25, 0]);
    pb.box(bx1, bx1 + 0.03, IN_F + 0.2, IN_F + 0.26, -D + 0.5, -1.6, _ic('#b89a5a'), RM.metal);   // foot rail
    pb.box(0.02, 0.45, IN_F, IN_F + 0.9, -D + 0.5, -1.6, _ic('#3a2214'), [0.6, 0]);
    wallPic(B.mr, ATLAS_CELL.mirrorBar, 0.021, 1.75, (-D - 1.1) / 2, D - 2.4, 0.7, '+x');
    for (let k = 0; k < 2; k++) {
      const y = IN_F + 1.25 + k * 0.42;
      pb.box(0.02, 0.32, y - 0.02, y, -D + 0.6, -1.7, _ic('#6a4a2a'), [0.5, 0]);
      for (let z = -D + 0.7; z < -1.8; z += 0.09) pb.cyl(0.16, z, 0.035, 0.03, y, y + 0.24 + R() * 0.08, _ic(['#3a5a2a', '#6a3a1a', '#c8c0a0', '#1a2a1a', '#8a2a2a', '#d8b860'][Math.floor(R() * 6)]), [0.12, 0.1], 6);
      B.gl.box(0.03, 0.06, y - 0.03, y - 0.02, -D + 0.6, -1.7, _ic('#ffb878').multiplyScalar(1.8), [1, 0]);
    }
    f.stools = [];
    for (let z = -D + 1.0; z < -1.8; z += 0.75) { FK.stool(pb, bx1 + 0.45, z, 0, '#5a1a1a', 0.76); f.stools.push({ x: bx1 + 0.45, z, h: -Math.PI / 2, y: 0.76, tbl: 0.58, ty: 1.1 }); }
    f.staff.push({ x: 0.7, z: -D * 0.55, h: Math.PI / 2, role: 'bartender', look: { shirt: '#141416' } });
    f.spots.push({ x: bx1 + 0.6, z: -D * 0.55, r: 1.6, text: 'Order a drink ($6)', fn: sp => Meals.order(sp, sp && sp.rec, 'drink', 6) });
    for (let z = -D + 1.4; z < -2.0; z += 1.5) f.stands.push({ x: bx1 + 0.42, z, h: -Math.PI / 2 });
    // TVs over the bar, booths or high tables on the right, a neon sign
    if (sports || R() < 0.5) { FK.screen(B, ATLAS_CELL.tvSport, W - 0.05, 2.35, -D * 0.35, 1.3, 0.75, '-x'); FK.screen(B, R() < 0.5 ? ATLAS_CELL.tvSport : ATLAS_CELL.tvNews, W - 0.05, 2.35, -D * 0.72, 1.3, 0.75, '-x'); }
    for (let z = -D + 1.2; z < -1.4; z += 1.9) {
      if (W < 4.4) break;
      FK.booth(pb, W - 0.55, z - 0.6, 1.0, -Math.PI / 2 + Math.PI / 2, lounge ? '#5a1a3a' : '#5a2a1a');
      FK.booth(pb, W - 0.55, z + 0.6, 1.0, Math.PI, lounge ? '#5a1a3a' : '#5a2a1a');
      FK.table(pb, W - 0.55, z, 0.9, 0.7, '#2a1810', '#111');
      f.seats.push({ x: W - 0.55, z: z - 0.5, h: 0, talk: true, tbl: 0.5 }, { x: W - 0.55, z: z + 0.5, h: Math.PI, tbl: 0.5 });
    }
    B.gl.box(W - 0.06, W - 0.03, 2.75, 2.8, -D + 0.5, -1.0, _ic(lounge ? '#ff3aa8' : '#ff7a2a').multiplyScalar(2.5), [1, 0]);
    f.pendants = [[bx1 + 0.3, -D * 0.3], [bx1 + 0.3, -D * 0.6], [W - 0.6, -D * 0.5]];
    // (V74: a lounge has karaoke nights: a little stage at the back, a screen over it, a mic on a stand)
    if (lounge && W >= 4.6 && D >= 6) {
      const sx0 = 2.6, sx1 = W - 1.2, sz0 = -D + 0.12, sz1 = -D + 1.35, mx = (sx0 + sx1) / 2;
      pb.box(sx0, sx1, IN_F, IN_F + 0.22, sz0, sz1, _ic('#1a1418'), [0.6, 0]);
      B.gl.box(sx0, sx1, IN_F + 0.2, IN_F + 0.22, sz1 - 0.02, sz1 + 0.005, _ic('#ff3aa8').multiplyScalar(1.8), [1, 0]);
      pb.box(mx - (sx1 - sx0) / 2 + 0.1, mx + (sx1 - sx0) / 2 - 0.1, IN_F + 1.15, IN_F + 2.35, -D + 0.02, -D + 0.07, _ic('#0a0a0c'), [0.5, 0]);
      pb.cyl(mx, sz1 - 0.35, 0.11, 0.11, IN_F + 0.22, IN_F + 0.24, _ic('#141416'), RM.metal, 8);
      pb.cyl(mx, sz1 - 0.35, 0.012, 0.012, IN_F + 0.22, IN_F + 1.6, _ic('#141416'), RM.metal, 5);
      // (a pink neon frame round the screen, a pair of spot cans on a bar over the front of the stage, little uplights
      // along its back)
      const nx0 = mx - (sx1 - sx0) / 2 + 0.05, nx1 = mx + (sx1 - sx0) / 2 - 0.05, neon = _ic('#ff3aa8').multiplyScalar(2.2);
      for (const [a0, a1, b0, b1] of [[nx0, nx1, IN_F + 2.37, IN_F + 2.41], [nx0, nx1, IN_F + 1.09, IN_F + 1.13], [nx0, nx0 + 0.04, IN_F + 1.09, IN_F + 2.41], [nx1 - 0.04, nx1, IN_F + 1.09, IN_F + 2.41]]) B.gl.box(a0, a1, b0, b1, -D + 0.07, -D + 0.09, neon, [1, 0]);
      pb.box(sx0 + 0.2, sx1 - 0.2, IN_C - 0.3, IN_C - 0.26, sz1 + 0.25, sz1 + 0.29, _ic('#141416'), RM.metal);
      for (const ox of [-0.7, 0.7]) { pb.cyl(mx + ox, sz1 + 0.27, 0.09, 0.11, IN_C - 0.55, IN_C - 0.3, _ic('#141416'), RM.metal, 10); B.gl.cyl(mx + ox, sz1 + 0.27, 0.07, 0.07, IN_C - 0.57, IN_C - 0.55, _ic('#fff0d8').multiplyScalar(2.4), [1, 0], 10); }
      for (let x = sx0 + 0.3; x < sx1 - 0.2; x += 0.6) B.gl.box(x - 0.04, x + 0.04, IN_F + 0.22, IN_F + 0.27, sz0 + 0.06, sz0 + 0.12, _ic(['#ff3aa8', '#8a3aff', '#3ab8ff'][Math.round(x * 3) % 3]).multiplyScalar(1.6), [1, 0]);
      f.kara = { x0: sx0, x1: sx1, z0: sz0, z1: sz1, mic: { x: mx, z: sz1 - 0.55 }, screen: { x: mx, y: IN_F + 1.75, z: -D + 0.08, w: (sx1 - sx0) - 0.3, h: 1.1 } };
      f.spots.push({ x: mx, z: sz1 + 0.9, r: 1.5, text: () => Karaoke.spotText(), fn: sp => Karaoke.ask(sp && sp.rec) });
    }
    wallPic(B.ar, ATLAS_CELL.poster, W - 0.02, 1.7, -0.9, 0.8, 0.45, '-x');
  },
  club(B, W, D, R, s, f) {
    const pb = B.pb;
    f.floor = 'conc'; f.floorTint = '#3a3a40'; f.wall = '#0e0c12'; f.ceil = '#08070a'; f.lights = 'none'; f.kick = '#0a0a0c';
    // the dance floor: lit squares in the middle; the DJ at the back on a riser; a bar down the left
    const fx0 = Math.max(1.6, W * 0.3), fx1 = W - 0.5, fz0 = -D + 2.2, fz1 = -1.2;
    for (let x = fx0; x < fx1 - 0.55; x += 0.6) for (let z = fz0; z < fz1 - 0.55; z += 0.6) {
      const col = _ic(['#ff2a8a', '#2a8aff', '#8a2aff', '#2affb0', '#ffa020'][Math.floor(R() * 5)]).multiplyScalar(0.55 + 0.5 * R());
      B.gl.box(x + 0.02, x + 0.58, IN_F + 0.005, IN_F + 0.015, z + 0.02, z + 0.58, col, [1, 0]);
    }
    pb.box(fx0 - 0.3, fx1, IN_F, IN_F + 0.4, -D + 0.2, -D + 1.6, _ic('#141418'), [0.5, 0.2]);
    pb.box((fx0 + fx1) / 2 - 0.9, (fx0 + fx1) / 2 + 0.9, IN_F + 0.4, IN_F + 1.4, -D + 1.1, -D + 1.5, _ic('#1a1a20'), [0.4, 0.3]);
    B.gl.box((fx0 + fx1) / 2 - 0.85, (fx0 + fx1) / 2 + 0.85, IN_F + 1.4, IN_F + 1.42, -D + 1.15, -D + 1.45, _ic('#3ad8ff').multiplyScalar(1.5), [1, 0]);
    for (const sx of [fx0 - 0.1, fx1 - 0.6]) { pb.box(sx, sx + 0.6, IN_F + 0.4, IN_F + 2.1, -D + 0.25, -D + 0.85, _ic('#0c0c0e'), [0.5, 0]); B.gl.cyl(sx + 0.3, -D + 0.86, 0.18, 0.18, IN_F + 0.9, IN_F + 0.92, _ic('#222'), [1, 0], 10); }
    f.staff.push({ x: (fx0 + fx1) / 2, z: -D + 0.8, h: 0, role: 'dj', look: { shirt: '#141416', glasses: true } });
    // the bar
    pb.box(0.4, 0.95, IN_F, IN_F + 1.05, -D + 0.6, -1.8, _ic('#18141c'), [0.4, 0.2]);
    B.gl.box(0.94, 0.97, IN_F + 0.05, IN_F + 0.1, -D + 0.6, -1.8, _ic('#ff3aa8').multiplyScalar(2.2), [1, 0]);
    pb.box(0.02, 0.3, IN_F + 1.2, IN_F + 2.2, -D + 0.7, -1.9, _ic('#141018'), [0.5, 0]);
    for (let z = -D + 0.8; z < -2.0; z += 0.1) pb.cyl(0.16, z, 0.035, 0.03, IN_F + 1.3, IN_F + 1.58, _ic(['#3a8aff', '#ff3aa8', '#c8c0a0', '#2affb0'][Math.floor(R() * 4)]), [0.1, 0.1], 6);
    B.gl.box(0.03, 0.05, IN_F + 1.25, IN_F + 1.27, -D + 0.7, -1.9, _ic('#8a5aff').multiplyScalar(2), [1, 0]);
    f.staff.push({ x: 0.2, z: -D * 0.5, h: Math.PI / 2, role: 'bartender', look: { shirt: '#141416' } });
    f.spots.push({ x: 1.4, z: -D * 0.5, r: 1.5, text: 'Order a drink ($8)', fn: sp => Meals.order(sp, sp && sp.rec, 'drink', 8) });
    f.spots.push({ x: (fx0 + fx1) / 2, z: (fz0 + fz1) / 2, r: 2.6, text: 'Dance', fn: () => { Player.dancing = !Player.dancing; } });
    // neon strips round the ceiling and pools of coloured light that pulse with the beat
    for (const [x0, x1, z0, z1] of [[0, W, -D, -D + 0.04], [0, 0.04, -D, -0.3], [W - 0.04, W, -D, -0.3]]) B.gl.box(x0, x1, IN_C - 0.08, IN_C - 0.04, z0, z1, _ic('#ff2a8a').multiplyScalar(2.2), [1, 0], true);
    for (let k = 0; k < 5; k++) {
      const x = lerp(fx0 + 0.4, fx1 - 0.4, R()), z = lerp(fz0 + 0.4, fz1 - 0.4, R()), r = 0.7 + R() * 0.6;
      const col = _ic(['#ff2a8a', '#2a8aff', '#8a2aff', '#2affb0'][k % 4]).multiplyScalar(0.8);
      B.cl.quad([x - r, IN_F + 0.03, z + r], [x + r, IN_F + 0.03, z + r], [x + r, IN_F + 0.03, z - r], [x - r, IN_F + 0.03, z - r], col, [1, 0]);
    }
    for (let x = fx0 + 0.3; x < fx1 - 0.3; x += 0.75) for (let z = fz0 + 0.3; z < fz1 - 0.3; z += 0.85) f.dancers.push({ x: x + (R() - 0.5) * 0.3, z: z + (R() - 0.5) * 0.3, h: R() * TAU });
    f.dancers.sort(() => R() - 0.5);
    for (let z = -D + 1.0; z < -2.0; z += 1.2) f.stands.push({ x: 1.35, z, h: -Math.PI / 2 });
  },
  salon(B, W, D, R, s, f) {
    const pb = B.pb, name = s.name;
    // (a barbershop is fitted out in full by 04s_barber.js)
    if (name === 'BARBER' && typeof BarberArt !== 'undefined') { BarberArt.fit(B, W, D, R, s, f); return; }
    const barber = name === 'BARBER', nails = name === 'NAILS', tattoo = name === 'TATTOO', massage = name === 'MASSAGE';
    f.floor = barber ? 'tile' : 'wood'; f.wall = barber ? '#e8e6e0' : tattoo ? '#1e1c22' : nails ? '#f2e2e6' : '#e8e0d4'; f.lights = 'panel';
    if (barber || tattoo) {
      // chairs facing the mirrors on the left wall
      wallPic(B.mr, ATLAS_CELL.mirrorBar, 0.021, 1.55, (-D * 0.5 - 0.6), D - 2.6, 1.0, '+x');
      let i = 0;
      for (let z = -D + 1.2; z < -1.6; z += 1.5, i++) {
        pb.box(0.02, 0.5, IN_F + 0.85, IN_F + 0.9, z - 0.6, z + 0.6, _ic('#e8e6e0'), [0.4, 0]);   // the counter under the mirror
        // the chair: a pump base, the seat, the back and headrest, arm rests
        const cx = 1.15;
        pb.cyl(cx, z, 0.26, 0.26, IN_F, IN_F + 0.04, _ic('#b8bcc0'), RM.metal, 12); pb.cyl(cx, z, 0.07, 0.07, IN_F + 0.04, IN_F + 0.38, _ic('#b8bcc0'), RM.metal, 8);
        pb.box(cx - 0.28, cx + 0.28, IN_F + 0.38, IN_F + 0.55, z - 0.27, z + 0.27, _ic(tattoo ? '#141414' : '#7a1a1a'), [0.35, 0]);
        pb.box(cx + 0.22, cx + 0.3, IN_F + 0.55, IN_F + 1.25, z - 0.25, z + 0.25, _ic(tattoo ? '#141414' : '#7a1a1a'), [0.35, 0]);
        pb.box(cx + 0.22, cx + 0.28, IN_F + 1.3, IN_F + 1.45, z - 0.12, z + 0.12, _ic('#141414'), [0.35, 0]);
        if (i < 3) { f.staff.push({ x: cx + 0.6, z: z + 0.35, h: -Math.PI / 2 - 0.4, role: tattoo ? 'artist' : 'barber', look: { shirt: tattoo ? '#141416' : '#f2efe6' } }); f.seats.push({ x: cx + 0.05, z, h: -Math.PI / 2 }); }
      }
      // waiting chairs by the window, a barber pole stripe, a flash sheet
      for (let x = 0.6; x < W - IN_DOOR_W - 0.4; x += 0.6) { FK.chair(pb, x, -0.8, Math.PI, '#2a2a2c'); f.seats.push({ x, z: -0.8, h: Math.PI, talk: true }); }
      if (tattoo) { wallPic(B.ar, ATLAS_CELL.flash, W - 0.02, 1.8, -D * 0.4, 1.4, 0.7, '-x'); wallPic(B.ar, ATLAS_CELL.flash, W - 0.02, 1.8, -D * 0.75, 1.4, 0.7, '-x'); }
      else for (let k = 0; k < 6; k++) B.gl.box(W - 0.08, W - 0.04, IN_F + 1.0 + k * 0.22, IN_F + 1.1 + k * 0.22, -D + 0.5, -D + 0.62, _ic(k % 2 ? '#d8202a' : '#2a40d8').multiplyScalar(1.4), [1, 0]);
      f.spots.push(barber ? { x: 1.8, z: -D + 1.2, r: 1.7, text: 'Get a haircut ($25)', fn: () => openBarber() } : { x: 1.8, z: -D + 1.2, r: 1.7, text: 'Get a tattoo (from $120)', fn: () => openTattoo() });
    } else {
      // nail tables or massage beds in a row, a reception desk by the door
      for (let z = -D + 1.0; z < -2.2; z += 1.4) {
        if (nails) { FK.table(pb, W * 0.45, z, 1.0, 0.5, '#f2f0ea', '#c8c8c8'); B.gl.box(W * 0.45 - 0.1, W * 0.45 + 0.1, IN_F + 1.05, IN_F + 1.08, z - 0.05, z + 0.05, _ic('#ffffff').multiplyScalar(2), [1, 0]); FK.chair(pb, W * 0.45 - 0.75, z, Math.PI / 2, '#c87a8a'); FK.chair(pb, W * 0.45 + 0.75, z, -Math.PI / 2, '#3a3a3c'); f.seats.push({ x: W * 0.45 - 0.75, z, h: Math.PI / 2 }); f.staff.push({ x: W * 0.45 + 0.75, z, h: -Math.PI / 2, role: 'tech', look: { fem: true, shirt: '#f2efe6' } }); }
        else { pb.box(W * 0.3, W * 0.3 + 0.75, IN_F, IN_F + 0.7, z - 0.95, z + 0.95, _ic('#f2efe6'), RM.fabric); pb.box(W * 0.3 + 0.8, W * 0.3 + 0.82, IN_F, IN_F + 2.1, z - 0.7, z + 0.7, _ic('#c8b8a0'), RM.fabric); }
      }
      FK.counter(pb, W - 1.7, W - 0.3, -D + 0.4, -D + 0.95, 1.05, '#e8e2d6', '#c8bca8');
      f.staff.push({ x: W - 1.0, z: -D + 0.3, h: 0, role: 'reception', look: { fem: R() < 0.7, shirt: '#141416' } });
      f.spots.push({ x: W - 1.0, z: -D + 1.5, r: 1.6, text: nails ? 'Get your nails done ($30)' : 'Book a massage ($45)', fn: () => buyService(nails ? 30 : 45, nails ? 'A fresh set. They look great.' : 'An hour later you can barely remember what you were worried about.', nails ? 0 : 30) });
      FK.plant(pb, 0.4, -0.7, 1.2);
    }
  },
  laundry(B, W, D, R, s, f) {
    // (V49: a working laundromat, 04t_laundry.js)
    if (typeof LaundryArt !== 'undefined') {
      LaundryArt.fit(B, W, D, R, s, f);
      f.populate = (rec, spawn, busy) => Laundry.populate(rec, spawn, busy);
      f.depopulate = rec => Laundry.depopulate(rec);
      f.release = rec => Laundry.release(rec);
      return;
    }
    const pb = B.pb;
    f.floor = 'tile'; f.wall = '#e8ece8'; f.lights = 'panel'; f.lightCol = '#f0f6ff';
    // washers along the left wall, dryers stacked along the right; a folding table down the middle; chairs
    for (let z = -D + 0.5; z < -1.2; z += 0.72) {
      pb.box(0.02, 0.7, IN_F, IN_F + 0.95, z, z + 0.68, _ic('#e8e8e6'), [0.35, 0.1]);
      pb.cyl(0.7, z + 0.34, 0.22, 0.22, IN_F + 0.48, IN_F + 0.5, _ic('#9aa0a6'), RM.metal, 14);
      B.pb.box(0.705, 0.71, IN_F + 0.32, IN_F + 0.64, z + 0.2, z + 0.48, _ic('#1a2a3a'), [0.1, 0.2]);
      if (W > 4.2) for (const y of [0, 0.95]) { pb.box(W - 0.72, W - 0.02, IN_F + y, IN_F + y + 0.92, z, z + 0.68, _ic('#d8dade'), [0.35, 0.1]); pb.box(W - 0.73, W - 0.72, IN_F + y + 0.3, IN_F + y + 0.66, z + 0.18, z + 0.5, _ic('#2a2c30'), [0.2, 0.3]); }
    }
    if (W > 4.6) { FK.table(pb, W / 2, -D / 2 - 0.4, 0.6, Math.min(2.4, D * 0.35), '#e8e4dc', '#9a9ea2', false, 0.9); f.stands.push({ x: W / 2 + 0.5, z: -D / 2 - 0.4, h: -Math.PI / 2 }); }
    for (let x = 0.9; x < W - IN_DOOR_W - 0.3; x += 0.55) { FK.chair(pb, x, -0.75, Math.PI, '#e8a03a', '#8a8c8e'); f.seats.push({ x, z: -0.75, h: Math.PI, talk: true }); }
    f.staff.push({ x: W / 2, z: -D + 0.4, h: 0, role: 'attendant', look: {} });
    pb.box(W / 2 - 0.7, W / 2 + 0.7, IN_F, IN_F + 1.0, -D + 0.75, -D + 1.1, _ic('#9aa0a6'), [0.5, 0.2]);
    f.spots.push({ x: 1.3, z: -D / 2, r: 1.6, text: 'Wash your clothes ($4)', fn: () => buyService(4, 'Forty minutes, one load. Your clothes smell like nothing at all.') });
  },
  gym(B, W, D, R, s, f) {
    const pb = B.pb, yoga = s.name === 'YOGA';
    f.floor = yoga ? 'wood' : 'rubber'; f.wall = yoga ? '#f2ece2' : '#2a2c30'; f.lights = 'panel';
    wallPic(B.mr, ATLAS_CELL.mirrorBar, 0.021, 1.45, -D * 0.5 - 0.4, D - 1.8, 2.0, '+x');
    if (yoga) {
      for (let z = -D + 1.0; z < -1.4; z += 1.0) for (let x = 0.9; x < W - 0.6; x += 1.0) { pb.box(x - 0.3, x + 0.3, IN_F, IN_F + 0.01, z - 0.9, z + 0.0, _ic(['#5a8a7a', '#8a5a8a', '#c8905a', '#3a5a8a'][Math.floor(R() * 4)]), RM.fabric); f.stands.push({ x, z: z - 0.45, h: -Math.PI / 2 }); }
    } else {
      // treadmills by the window, a rack of weights, benches
      for (let x = 0.5; x < W - IN_DOOR_W - 0.6; x += 0.9) {
        pb.box(x - 0.35, x + 0.35, IN_F, IN_F + 0.22, -2.6, -0.8, _ic('#1a1a1c'), [0.5, 0.2]); pb.box(x - 0.3, x + 0.3, IN_F + 0.22, IN_F + 0.24, -2.4, -0.9, _ic('#333'), [0.8, 0]);
        pb.box(x - 0.35, x - 0.3, IN_F + 0.22, IN_F + 1.3, -0.9, -0.84, _ic('#888'), RM.metal); pb.box(x + 0.3, x + 0.35, IN_F + 0.22, IN_F + 1.3, -0.9, -0.84, _ic('#888'), RM.metal); pb.box(x - 0.35, x + 0.35, IN_F + 1.3, IN_F + 1.45, -0.95, -0.82, _ic('#222'), [0.4, 0.2]);
        f.stands.push({ x, z: -1.7, h: Math.PI });
      }
      pb.box(0.1, 0.5, IN_F, IN_F + 1.1, -D + 0.6, -D + 2.6, _ic('#1a1a1c'), RM.metal);
      for (let z = -D + 0.75; z < -D + 2.5; z += 0.22) pb.cyl(0.32, z, 0.09, 0.09, IN_F + 0.6, IN_F + 0.75, _ic('#2a2a2c'), RM.metal, 10);
      for (let z = -D + 1.0; z < -3.2; z += 1.6) { pb.box(W * 0.5 - 0.15, W * 0.5 + 0.15, IN_F, IN_F + 0.45, z - 0.6, z + 0.6, _ic('#1a1a1c'), [0.5, 0]); pb.box(W * 0.5 - 0.7, W * 0.5 + 0.7, IN_F + 1.05, IN_F + 1.08, z + 0.5, z + 0.53, _ic('#b8bcc0'), RM.metal); }
    }
    FK.counter(pb, W - 1.8, W - 0.3, -D + 0.4, -D + 0.9, 1.05, '#2a2c30', '#e8e6e0');
    f.staff.push({ x: W - 1.0, z: -D + 0.3, h: 0, role: 'trainer', look: { shirt: '#141416', topKind: 2 } });
    f.spots.push({ x: W - 1.0, z: -D + 1.5, r: 1.7, text: yoga ? 'Join a class ($15)' : 'Work out ($10)', fn: sp => gymSession(yoga ? 15 : 10, sp && sp.rec, yoga) });
  },
  store(B, W, D, R, s, f) {
    const pb = B.pb, name = s.name;
    const books = /BOOKS|COMICS|RECORDS/.test(name), drink = /LIQUOR|WINE/.test(name), pharm = name === 'PHARMACY', flowers = name === 'FLOWERS', pawn = name === 'PAWN SHOP', phones = name === 'CELL PHONES';
    f.floor = books ? 'wood' : 'tile'; f.floorTint = books ? '#ffffff' : '#c8c8c8'; f.wall = books ? '#e8dcc8' : '#f2f0ea'; f.lights = 'panel'; f.lightCol = '#f4f8ff';
    // the checkout by the door, stock on every wall, a gondola or two down the middle
    FK.counter(pb, W - IN_DOOR_W - 1.6, W - IN_DOOR_W - 0.2, -1.9, -1.35, 1.0, '#3a3c40', '#d8d4cc');
    pb.box(W - IN_DOOR_W - 0.9, W - IN_DOOR_W - 0.5, IN_F + 1.0, IN_F + 1.25, -1.85, -1.55, _ic('#1a1a1c'), [0.4, 0.3]);
    f.staff.push({ x: W - IN_DOOR_W - 0.9, z: -2.45, h: 0, role: 'cashier', look: {} });
    const goods = books ? 'books' : drink ? 'bottles' : 'mixed';
    FK.shelves(pb, 0.02, 0.5, -D + 0.3, -0.6, 2.0, R, goods, true);
    if (drink || /MARKET|MART|LIQUOR|SMOKE/.test(name)) FK.fridge(B, 0.6, W - 0.4, -D + 0.02);
    else FK.shelves(pb, 0.5, W - 0.4, -D + 0.02, -D + 0.5, 2.0, R, goods);
    if (W > 4.4) for (let x = 1.6; x < W - 1.4; x += 1.9) FK.shelves(pb, x - 0.45, x + 0.45, -D + 1.4, -2.9, 1.4, R, flowers ? 'mixed' : goods, true);
    if (flowers) for (let k = 0; k < 10; k++) { const x = 0.8 + R() * (W - 2.4), z = -1.0 - R() * 1.2; pb.cyl(x, z, 0.14, 0.12, IN_F, IN_F + 0.35, _ic('#4a5a6a'), RM.metal, 8); for (let j = 0; j < 6; j++) pb.obox(x + (R() - 0.5) * 0.2, z + (R() - 0.5) * 0.2, 0.08, 0.08, IN_F + 0.35, IN_F + 0.7 + R() * 0.2, R() * 3, _ic(['#e83a5a', '#f2d23a', '#f2efe6', '#e86a2a', '#c84ae8'][Math.floor(R() * 5)]), RM.fabric); }
    if (pawn) { for (let k = 0; k < 4; k++) pb.obox(W - 0.06, -D + 1.2 + k * 0.6, 0.04, 0.35, IN_F + 1.3, IN_F + 2.2, 0, _ic(['#8a4a1a', '#1a1a1a', '#c8a050'][k % 3]), [0.3, 0]); }
    if (phones) for (let x = 1.0; x < W - 1.4; x += 1.3) { FK.table(pb, x, -D / 2, 0.9, 0.6, '#f2f0ea', '#c8c8c8'); for (let k = 0; k < 4; k++) B.gl.box(x - 0.35 + k * 0.22, x - 0.25 + k * 0.22, IN_F + 0.76, IN_F + 0.77, -D / 2 - 0.08, -D / 2 + 0.08, _ic('#7ab8ff').multiplyScalar(1.3), [1, 0]); }
    for (let z = -D + 1.6; z < -2.6; z += 1.6) f.stands.push({ x: 0.85, z, h: -Math.PI / 2 }, { x: W * 0.5, z: z - 0.4, h: Math.PI / 2 });
    const snack = /MARKET|MART|LIQUOR|SMOKE|WINE/.test(name);
    // a gas station's mart: a coffee bar by the front window, with the cups and the lids
    if (name === 'MINI MART') {
      FK.counter(pb, 0.6, 2.6, -0.95, -0.45, 0.95, '#5a4a3a', '#d8d2c4');
      for (let k = 0; k < 3; k++) { pb.box(0.75 + k * 0.6, 1.15 + k * 0.6, IN_F + 0.95, IN_F + 1.5, -0.9, -0.55, _ic(k === 1 ? '#c8302a' : '#2a2c30'), [0.35, 0.4]); B.gl.box(0.85 + k * 0.6, 1.05 + k * 0.6, IN_F + 1.32, IN_F + 1.4, -0.549, -0.545, _ic('#ff5a3a').multiplyScalar(1.3), [1, 0]); }
      for (let k = 0; k < 4; k++) pb.cyl(2.25, -0.75 + (k % 2) * 0.12, 0.045, 0.05, IN_F + 0.95, IN_F + 1.15 + k * 0.05, _ic('#f2efe6'), [0.6, 0], 8);
      f.spots.push({ x: 1.6, z: -1.6, r: 1.2, text: 'Buy a coffee ($2)', fn: buyFood(2, 6, 'A hot coffee in a paper cup.') });
      // an ATM inside the door
      pb.box(W - IN_DOOR_W - 0.62, W - IN_DOOR_W - 0.02, IN_F, IN_F + 1.55, -0.95, -0.5, _ic('#4a5058'), [0.45, 0.6]);
      B.gl.box(W - IN_DOOR_W - 0.52, W - IN_DOOR_W - 0.12, IN_F + 1.05, IN_F + 1.3, -0.501, -0.495, _ic('#7ec8ff'), [1, 0]);
      f.spots.push({ x: W - IN_DOOR_W - 0.32, z: -0.2, r: 0.55, text: `Use the ATM ($${MONEY.fee} fee)`, fn: () => Money.open(true) });
      // gas cans on a low shelf by the back wall, for anyone who ran dry down the road
      FK.counter(pb, W - 1.7, W - 0.45, -D + 0.75, -D + 1.25, 0.45, '#6a6e72', '#8a8e92');
      for (let k = 0; k < 3; k++) pb.box(W - 1.6 + k * 0.4, W - 1.32 + k * 0.4, IN_F + 0.45, IN_F + 0.8, -D + 0.85, -D + 1.15, _ic('#c8261e'), [0.45, 0.05]);
      f.spots.push({ x: W - 1.1, z: -D + 2.0, r: 1.0, text: () => `Buy a gas can ($${FUEL.canPrice})${Save.d.gasCans ? ` (you have ${Save.d.gasCans})` : ''}`, fn: () => { if (!payOr(FUEL.canPrice)) return; Save.d.gasCans = (Save.d.gasCans || 0) + 1; HUD.toast(`A full gas can: ${FUEL.canGal} gallons for when you run dry. Press T in the empty car.`); } });
    }
    f.spots.push(pharm ? { x: W - IN_DOOR_W - 0.9, z: -0.9, r: 1.5, text: 'Buy first aid ($30)', fn: () => buyHeal(30, 100, 'A first-aid kit. You patch yourself up.') }
      : snack ? { x: W - IN_DOOR_W - 0.9, z: -0.9, r: 1.5, text: 'Buy a snack ($3)', fn: buyFood(3, 12, 'A soda and a bag of chips.') }
      : pawn ? { x: W - IN_DOOR_W - 0.9, z: -0.9, r: 1.5, text: () => Loot.pawnText(), fn: () => Loot.pawnOpen() }
      : name === 'HARDWARE' ? { x: W - IN_DOOR_W - 0.9, z: -0.9, r: 1.5, text: () => CarTheft.has('slimjim') ? 'Browse' : `Buy a slim jim ($${THEFT.slimjim})`, fn: () => CarTheft.openTools('hardware') }
      : { x: W - IN_DOOR_W - 0.9, z: -0.9, r: 1.5, text: 'Browse', fn: () => HUD.toast(['Nothing you need today.', 'You look around for a while.', 'The clerk nods at you.'][Math.floor(Math.random() * 3)]) });
  },
  clothes(B, W, D, R, s, f) {
    const pb = B.pb;
    f.floor = R() < 0.5 ? 'wood' : 'conc'; f.wall = ['#f2f0ea', '#e8e2d6', '#2a2c30'][Math.floor(R() * 3)]; f.lights = 'track'; f.lightCol = '#fff2dc';
    // (the floor plan, for the camera when you try things on: the rails, the counter, the people, the stands)
    const bl = f.blocks = [];
    for (let z = -D + 0.6; z < -1.0; z += 1.2) { FK.rack(pb, 0.12, 0.13, z, R); bl.push([0, 0.3, z - 0.1, z + 0.1]); }
    // (the back rail stops short of the fitting room in the corner)
    const bx1 = Math.max(1.2, W - 1.6);
    FK.rack(pb, 0.2, bx1, -D + 0.35, R, 1.7); bl.push([0.2, bx1, -D + 0.1, -D + 0.6]);
    for (let z = -D + 1.6; z < -2.4; z += 1.3) { FK.rack(pb, W * 0.35, W * 0.7, z, R); bl.push([W * 0.35, W * 0.7, z - 0.24, z + 0.24]); }
    FK.mannequin(pb, 0.7, -0.9, Math.PI, ['#a8323a', '#1d2433', '#f2efe6'][Math.floor(R() * 3)]); bl.push([0.45, 0.95, -1.15, -0.65]);
    if (W > 5) { FK.mannequin(pb, 1.5, -1.0, Math.PI, ['#c46a8a', '#4a5238', '#d4892a'][Math.floor(R() * 3)]); bl.push([1.25, 1.75, -1.25, -0.75]); }
    // a fitting room curtain in the back corner (where you stand to try things on), the till
    pb.box(W - 1.4, W - 0.02, IN_F, IN_F + 2.1, -D + 0.02, -D + 0.05, _ic('#5a2a2a'), RM.fabric);
    pb.box(W - 1.42, W - 0.02, IN_F + 2.1, IN_F + 2.14, -D + 0.04, -D + 0.08, _ic('#b8bcc0'), RM.metal);
    f.fitting = { x: W - 0.72, z: -D + 0.78 };
    FK.counter(pb, W - IN_DOOR_W - 1.4, W - IN_DOOR_W - 0.2, -2.4, -1.9, 1.0, '#e8e2d6', '#3a2c22'); bl.push([W - IN_DOOR_W - 1.4, W - IN_DOOR_W - 0.2, -2.4, -1.9]);
    f.staff.push({ x: W - IN_DOOR_W - 0.8, z: -2.9, h: 0, role: 'clerk', look: { fem: R() < 0.6 } }); bl.push([W - IN_DOOR_W - 1.1, W - IN_DOOR_W - 0.5, -3.2, -2.6]);
    for (let z = -D + 1.6; z < -2.6; z += 1.4) { f.stands.push({ x: W * 0.52, z: z + 0.55, h: Math.PI }); bl.push([W * 0.52 - 0.3, W * 0.52 + 0.3, z + 0.25, z + 0.85]); }
    f.spots.push({ x: W - IN_DOOR_W - 0.8, z: -1.3, r: 1.6, text: 'Shop for clothes', fn: (sp, shop) => Outfitter.open(shop) });
    // a basket of knit ski masks by the till
    pb.box(0.55, 1.05, IN_F, IN_F + 0.75, -2.0, -1.6, _ic('#3a2c22'), RM.wood); bl.push([0.55, 1.05, -2.0, -1.6]);
    for (let k = 0; k < 7; k++) pb.box(0.6 + (k % 4) * 0.11, 0.69 + (k % 4) * 0.11, IN_F + 0.75, IN_F + 0.8 + (k % 3) * 0.02, -1.95 + Math.floor(k / 4) * 0.16, -1.8 + Math.floor(k / 4) * 0.16, _ic(k % 3 ? '#16171a' : '#2a2c3a'), RM.fabric);
    f.spots.push({ x: 0.8, z: -1.35, r: 1.1, text: () => (Mask.owned ? 'Ski masks (you have one)' : `Buy a ski mask ($${Mask.price})`), fn: () => Mask.buy() });
  },
  office(B, W, D, R, s, f) {
    const pb = B.pb, checks = s.name === 'CHECKS CASHED', optical = s.name === 'OPTICAL';
    f.floor = checks ? 'tile' : 'plain'; f.floorTint = checks ? '#d0ccc4' : '#ffffff'; f.wall = '#ece8e0'; f.lights = 'panel';
    // a counter across the room (behind glass at the check casher), waiting chairs, a poster or two
    FK.counter(pb, 0.3, W - 0.3, -D + 1.2, -D + 1.75, 1.05, checks ? '#2a3a5a' : '#e8e2d6', '#c8bca8');
    if (checks) B.gs.quad([0.3, IN_F + 1.05, -D + 1.5], [W - 0.3, IN_F + 1.05, -D + 1.5], [W - 0.3, IN_F + 2.3, -D + 1.5], [0.3, IN_F + 2.3, -D + 1.5], _ic('#ffffff'), [0.05, 0]);
    f.staff.push({ x: W * 0.5, z: -D + 0.7, h: 0, role: 'clerk', look: { shirt: '#f2efe6' } });
    for (let x = 0.6; x < W - IN_DOOR_W - 0.3; x += 0.6) { FK.chair(pb, x, -0.8, Math.PI, '#3a4a6a'); f.seats.push({ x, z: -0.8, h: Math.PI }); }
    if (optical) for (let z = -D + 2.2; z < -1.8; z += 0.3) for (let k = 0; k < 3; k++) pb.box(0.02, 0.08, IN_F + 1.0 + k * 0.3, IN_F + 1.04 + k * 0.3, z, z + 0.16, _ic(['#1a1a1a', '#8a4a2a', '#c8a050'][Math.floor(R() * 3)]), [0.2, 0.3]);
    wallPic(B.ar, ATLAS_CELL.art0 + Math.floor(R() * 4), W - 0.02, 1.8, -D * 0.5, 1.0, 0.55, '-x');
    FK.plant(pb, 0.4, -D + 2.2, 1.2);
    f.spots.push({ x: W * 0.5, z: -D + 2.4, r: 1.6, text: checks ? 'Cash a check' : 'Ask at the desk', fn: () => HUD.toast(checks ? 'The clerk counts out your money. A fee goes with it.' : 'They can fit you in next Tuesday.') });
  },
  arcade(B, W, D, R, s, f) {
    const pb = B.pb;
    f.floor = 'carpet'; f.wall = '#141018'; f.ceil = '#0a080c'; f.lights = 'none'; f.kick = '#0a0a0c';
    // rows of cabinets with glowing screens, a prize counter at the back
    const cab = (x, z, h) => {
      pb.obox(x, z, 0.72, 0.8, IN_F, IN_F + 1.85, h, _ic(['#2a1a5a', '#5a1a2a', '#1a3a5a', '#1a1a1a'][Math.floor(R() * 4)]), [0.5, 0.1]);
      const s2 = Math.sin(h), c2 = Math.cos(h), sx = x + s2 * 0.41, sz = z + c2 * 0.41;
      B.gl.obox(sx, sz, 0.56, 0.02, IN_F + 1.15, IN_F + 1.6, h, _ic(['#ff3aa8', '#3ad8ff', '#ffe23a', '#3aff8a'][Math.floor(R() * 4)]).multiplyScalar(1.1), [1, 0]);
      B.gl.obox(x + s2 * 0.35, z + c2 * 0.35, 0.6, 0.02, IN_F + 1.7, IN_F + 1.82, h, _ic('#ffffff').multiplyScalar(1.4), [1, 0]);
    };
    for (let z = -D + 1.6; z < -1.0; z += 0.8) { cab(0.45, z, Math.PI / 2); if (W > 4.6) cab(W - 0.45, z, -Math.PI / 2); }
    if (W > 6) for (let z = -D + 1.8; z < -2.0; z += 0.8) cab(W * 0.5, z, Math.PI / 2);
    FK.counter(pb, 0.6, W - 0.6, -D + 0.5, -D + 1.0, 1.0, '#1a1a2a', '#3a3a5a');
    for (let x = 0.8; x < W - 0.8; x += 0.18) pb.box(x, x + 0.14, IN_F + 1.4, IN_F + 1.6, -D + 0.05, -D + 0.25, _ic(['#ff3aa8', '#3ad8ff', '#ffe23a', '#3aff8a', '#f2efe6'][Math.floor(R() * 5)]), RM.fabric);
    f.staff.push({ x: W * 0.5, z: -D + 0.3, h: 0, role: 'clerk', look: {} });
    for (let z = -D + 1.6; z < -1.2; z += 1.6) f.stands.push({ x: 1.05, z, h: -Math.PI / 2 });
    for (const [x0, x1, z0, z1] of [[0, W, -D, -D + 0.04], [0, 0.04, -D, -0.3], [W - 0.04, W, -D, -0.3]]) B.gl.box(x0, x1, IN_C - 0.08, IN_C - 0.04, z0, z1, _ic('#3ad8ff').multiplyScalar(2), [1, 0], true);
    f.spots.push({ x: 1.1, z: -D * 0.5, r: 1.4, text: 'Play a game ($1)', fn: playArcade });
  },
  gallery(B, W, D, R, s, f) {
    const pb = B.pb, furn = s.name === 'FURNITURE';
    f.floor = furn ? 'wood' : 'conc'; f.wall = '#f6f4f0'; f.lights = 'track';
    if (furn) {
      for (let z = -D + 1.2; z < -1.4; z += 2.2) {
        const col = ['#5a6a7a', '#c8a878', '#2a2c30', '#8a5a4a'][Math.floor(R() * 4)];
        pb.box(0.5, 2.4, IN_F, IN_F + 0.42, z - 0.45, z + 0.45, _ic(col), RM.fabric); pb.box(0.5, 2.4, IN_F + 0.42, IN_F + 0.85, z - 0.45, z - 0.25, _ic(col), RM.fabric);
        if (W > 4.6) FK.table(pb, W * 0.62, z, 1.2, 0.7, '#6a5038', '#1a1a1a', false, 0.45);
      }
    } else {
      for (let k = 0; k < 3; k++) { wallPic(B.ar, ATLAS_CELL.art0 + ((k + Math.floor(R() * 4)) % 4), 0.02, 1.7, -D * (0.25 + k * 0.25), 1.4, 0.7, '+x'); wallPic(B.ar, ATLAS_CELL.art0 + ((k + 2) % 4), W - 0.02, 1.7, -D * (0.25 + k * 0.25), 1.4, 0.7, '-x'); }
      wallPic(B.ar, ATLAS_CELL.art2, W * 0.5, 1.7, -D + 0.02, 2.0, 1.1, '+z');
      if (W > 4.4) pb.box(W * 0.5 - 0.4, W * 0.5 + 0.4, IN_F, IN_F + 0.9, -D * 0.5 - 0.4, -D * 0.5 + 0.4, _ic('#f2f0ea'), [0.6, 0]);
    }
    f.staff.push({ x: W - 1.0, z: -D + 0.6, h: 0, role: 'clerk', look: { jacket: true } });
    for (let z = -D + 1.5; z < -1.5; z += 2.0) f.stands.push({ x: 1.3, z, h: -Math.PI / 2 });
    f.spots.push({ x: W * 0.5, z: -D * 0.5, r: 2.2, text: 'Look around', fn: () => HUD.toast(furn ? 'A sofa costs more than your car.' : 'You stand in front of the big one for a while. Hard to say what it means.') });
  },
  jewelry(B, W, D, R, s, f) {
    const pb = B.pb;
    f.floor = 'plain'; f.floorTint = '#6a4a5a'; f.wall = '#2a2026'; f.lights = 'track'; f.lightCol = '#fff8ec';
    // glass cases round the room, rings and watches sparkling under them. Each case in sections, each section its own
    // glass and its own stock (10zb_heist.js: smash one and what's in it is yours)
    f.cases = [];
    const kase = (x0, x1, z0, z1) => {
      pb.box(x0, x1, IN_F, IN_F + 0.9, z0, z1, _ic('#1a1418'), [0.4, 0.1]);
      const along = x1 - x0 > z1 - z0, len = along ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(len / 0.95));
      for (let k = 0; k < n; k++) {
        const a = (along ? x0 : z0) + len * k / n, b = (along ? x0 : z0) + len * (k + 1) / n;
        const cx0 = along ? a : x0, cx1 = along ? b : x1, cz0 = along ? z0 : a, cz1 = along ? z1 : b;
        const items = new PBRBuilder(), lid = new PBRBuilder();
        for (let x = cx0 + 0.08; x < cx1 - 0.05; x += 0.14) for (let z = cz0 + 0.1; z < cz1 - 0.05; z += 0.16) items.box(x, x + 0.04, IN_F + 0.92, IN_F + 0.95, z, z + 0.04, _ic(R() < 0.6 ? '#ffe6a8' : '#e8f4ff').multiplyScalar(1.6), [1, 0]);
        lid.quad([cx0, IN_F + 1.15, cz0], [cx1, IN_F + 1.15, cz0], [cx1, IN_F + 1.15, cz1], [cx0, IN_F + 1.15, cz1], _ic('#ffffff'), [0.05, 0]);
        // (and the glass on its front, toward the room)
        if (along) lid.quad([cx0, IN_F + 0.9, cz1], [cx1, IN_F + 0.9, cz1], [cx1, IN_F + 1.15, cz1], [cx0, IN_F + 1.15, cz1], _ic('#ffffff'), [0.05, 0]);
        else lid.quad([cx1, IN_F + 0.9, cz0], [cx1, IN_F + 0.9, cz1], [cx1, IN_F + 1.15, cz1], [cx1, IN_F + 1.15, cz0], _ic('#ffffff'), [0.05, 0]);
        f.cases.push({ x0: cx0, x1: cx1, z0: cz0, z1: cz1, items, lid, value: Math.round(rand(9, 26)) * 1000 });
      }
    };
    kase(0.3, 0.9, -D + 0.6, -1.4); kase(1.2, W - 0.6, -D + 0.6, -D + 1.2);
    f.after = rec => { if (typeof Heist !== 'undefined') Heist.built(rec); };
    f.staff.push({ x: W * 0.55, z: -D + 0.3, h: 0, role: 'clerk', look: { jacket: true, watch: 4, watchMetal: 0, strap: 2 } }, { x: W - 0.5, z: -0.9, h: Math.PI, role: 'guard', look: { shirt: '#22325c', pants: '#1a2440' } });
    f.stands.push({ x: 1.35, z: -D * 0.5, h: -Math.PI / 2 });
    // (the floor plan, for the camera when you try things on: the cases, the guard, whoever's at the side case)
    f.blocks = [[0.2, 1.0, -D + 0.5, -1.3], [1.1, W - 0.5, -D + 0.5, -D + 1.3], [W - 0.8, W - 0.2, -1.2, -0.6], [1.05, 1.65, -D * 0.5 - 0.3, -D * 0.5 + 0.3]];
    // a tall mirror on the wall beside the back case, where you see how it looks
    pb.box(W - 0.05, W - 0.02, IN_F + 0.25, IN_F + 2.05, -D + 1.55, -D + 2.35, _ic('#8a6a3a'), RM.metal);
    B.mr.box(W - 0.06, W - 0.05, IN_F + 0.3, IN_F + 2.0, -D + 1.6, -D + 2.3, _ic('#ffffff'), [0.03, 1]);
    f.fitting = { x: W * 0.55, z: -D + 1.85 };
    f.spots.push({ x: W * 0.55, z: -D + 1.9, r: 1.6, text: 'Shop for jewellery', fn: (sp, shop) => Outfitter.open(shop) });
    // (V91: the engagement rings, in the case by the door)
    f.spots.push({ x: 1.3, z: -1.0, r: 0.9, text: 'An engagement ring ($8,500)', fn: () => Wedding.buyRing() });
  },
};

// ---------- a bank branch: lobby, teller counter behind glass, the vault ----------
// (the same plan the collision and the robbery use; room frame: x along the front, z out of the building, -D at the back)
function bankPlan(W, D) {
  const vz = -D + 1.5, cz0 = vz + 1.55, cz1 = cz0 + 0.6;
  const vx = clamp(W * 0.38, 1.6, W - 2.4), vw = 1.9;
  const nT = W >= 7 ? 3 : 2, tellers = [];
  for (let k = 0; k < nT; k++) tellers.push(1.25 + (W - 1.5) * (k + 0.5) / nT);
  return { vz, cz0, cz1, vx, vx0: vx - vw / 2, vx1: vx + vw / 2, tellers, gate: [0.25, 1.25], cx0: 1.25, cx1: W - 0.25 };
}
INTERIOR_FITS.bank = function (B, W, D, R, s, f) {
  const pb = B.pb, Q = bankPlan(W, D), F = IN_F;
  f.floor = 'terra'; f.floorTint = '#efe9df'; f.wall = '#ece8e0'; f.ceil = '#f4f2ee'; f.lights = 'panel'; f.lightK = 2.4; f.kick = '#2c2e32'; f.base = '#3a2c22';
  const wood = '#5a3e2a', marble = '#d9d3c8', steel = _ic('#9aa0a6'), dark = _ic('#2a2c30');
  // wood panelling round the lobby, under a rail
  pb.box(0.02, 0.06, F, F + 1.1, Q.cz1 + 0.05, -0.3, _ic(wood), RM.wood); pb.box(W - 0.06, W - 0.02, F, F + 1.1, Q.cz1 + 0.05, -0.3, _ic(wood), RM.wood);
  // the teller counter, glass above it, a little gate at the end for the staff
  FK.counter(pb, Q.cx0, Q.cx1, Q.cz0, Q.cz1, 1.1, wood, marble);
  const gz = (Q.cz0 + Q.cz1) / 2;
  B.gs.quad([Q.cx0, F + 1.12, gz], [Q.cx1, F + 1.12, gz], [Q.cx1, F + 2.45, gz], [Q.cx0, F + 2.45, gz], _ic('#ffffff'), [0.05, 0]);
  pb.box(Q.cx0, Q.cx1, F + 2.45, F + 2.55, gz - 0.04, gz + 0.04, steel, RM.metal);
  for (let k = 0; k <= Q.tellers.length; k++) { const x = k === 0 ? Q.cx0 : k === Q.tellers.length ? Q.cx1 : (Q.tellers[k - 1] + Q.tellers[k]) / 2; pb.box(x - 0.03, x + 0.03, F + 1.1, F + 2.5, gz - 0.04, gz + 0.04, steel, RM.metal); }
  pb.box(Q.gate[0] + 0.1, Q.gate[1] - 0.05, F, F + 0.95, Q.cz0 + 0.25, Q.cz0 + 0.29, _ic(wood), RM.wood);
  // at each window: a screen, a cash drawer, a pen on a chain, and the window number over it
  Q.tellers.forEach((x, i) => {
    pb.box(x - 0.22, x + 0.22, F + 1.1, F + 1.42, Q.cz0 + 0.08, Q.cz0 + 0.12, dark, RM.dark);
    B.gl.box(x - 0.2, x + 0.2, F + 1.12, F + 1.4, Q.cz0 + 0.125, Q.cz0 + 0.13, _ic('#9ad0ff').multiplyScalar(0.9), [1, 0]);
    pb.box(x - 0.25, x + 0.25, F + 0.86, F + 1.0, Q.cz0 - 0.02, Q.cz0 + 0.3, _ic('#3a3c40'), RM.metal);
    pb.box(x + 0.25, x + 0.29, F + 1.1, F + 1.12, gz + 0.06, gz + 0.12, _ic('#1a1a1a'), RM.plastic);
    pb.box(x - 0.12, x + 0.12, F + 2.6, F + 2.78, gz - 0.02, gz + 0.02, _ic('#1d2c4a'), RM.paint);
    B.gl.box(x - 0.03, x + 0.03, F + 2.64, F + 2.74, gz + 0.02, gz + 0.025, _ic('#ffffff').multiplyScalar(1.4), [1, 0]);
  });
  // the vault wall: brushed steel facing, a heavy square frame round the door (the door itself swings: Banks)
  const vz = Q.vz;
  const vh = Q.vx1 - Q.vx0, vc = F + 0.02 + vh / 2;     // the opening is square, the door round
  pb.box(0, Q.vx0, F, IN_C, vz - 0.15, vz + 0.15, _ic('#b4b8bc'), RM.metal);
  pb.box(Q.vx1, W, F, IN_C, vz - 0.15, vz + 0.15, _ic('#b4b8bc'), RM.metal);
  pb.box(Q.vx0, Q.vx1, F + 0.02 + vh, IN_C, vz - 0.15, vz + 0.15, _ic('#b4b8bc'), RM.metal);
  // a heavy steel collar round the round doorway (a square plate with a round hole, both faces)
  {
    const col = _ic('#6a6e74'), cxm = (Q.vx0 + Q.vx1) / 2, rr = vh / 2 - 0.01, hs = vh / 2 + 0.12, N = 32;
    const sq = a => { const c = Math.cos(a), s = Math.sin(a), k = hs / Math.max(Math.abs(c), Math.abs(s)); return [c * k, s * k]; };
    for (const [zf, nz] of [[vz + 0.2, 1], [vz - 0.2, -1]]) for (let i = 0; i < N; i++) {
      const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, [ox0, oy0] = sq(a0), [ox1, oy1] = sq(a1);
      const A = [cxm + Math.cos(a0) * rr, vc + Math.sin(a0) * rr, zf], B2 = [cxm + Math.cos(a1) * rr, vc + Math.sin(a1) * rr, zf], C2 = [cxm + ox1, vc + oy1, zf], D2 = [cxm + ox0, vc + oy0, zf];
      pb.quadOut(A, B2, C2, D2, col, RM.metal, [0, 0, nz]);
    }
    for (let i = 0; i < N; i++) { const a0 = i / N * TAU, a1 = (i + 1) / N * TAU; pb.quadOut([cxm + Math.cos(a0) * rr, vc + Math.sin(a0) * rr, vz - 0.2], [cxm + Math.cos(a1) * rr, vc + Math.sin(a1) * rr, vz - 0.2], [cxm + Math.cos(a1) * rr, vc + Math.sin(a1) * rr, vz + 0.2], [cxm + Math.cos(a0) * rr, vc + Math.sin(a0) * rr, vz + 0.2], _ic('#8a8e94'), RM.metal, [-Math.cos((a0 + a1) / 2), -Math.sin((a0 + a1) / 2), 0]); }
  }
  // in the vault: deposit boxes on the side walls, shelves at the back (the cash on them is Banks')
  const vb = -D, va = vz - 0.15;
  for (const x0 of [0.02, W - 0.32]) for (let y = F + 0.3; y < F + 2.3; y += 0.24) for (let z = vb + 0.1; z < va - 0.15; z += 0.3) pb.box(x0, x0 + 0.3, y, y + 0.2, z, z + 0.26, _ic('#a8acb2'), RM.metal);
  for (let k = 0; k < 3; k++) pb.box(0.45, W - 0.45, F + 0.35 + k * 0.62, F + 0.38 + k * 0.62, vb + 0.05, vb + 0.55, steel, RM.metal);
  // the lobby: a waiting bench, a plant, posts and rope for the line, a clock, the ATM by the door
  pb.box(0.15, 0.6, F, F + 0.45, -2.6, -1.2, _ic('#3a3c40'), RM.fabric);
  FK.plant(pb, 0.45, -0.75, 1.1);
  for (let k = 0; k < 4; k++) { const x = 1.5 + k * 0.9, z = Q.cz1 + 1.4; if (x > W - 1.8) break; pb.cyl(x, z, 0.04, 0.04, F, F + 0.95, steel, RM.metal, 8); pb.cyl(x, z, 0.14, 0.14, F, F + 0.03, steel, RM.metal, 10); if (k) pb.box(x - 0.86, x - 0.04, F + 0.82, F + 0.86, z - 0.015, z + 0.015, _ic('#7a1a22'), RM.fabric); }
  pb.cyl(W * 0.5, Q.cz1 + 0.02, 0.22, 0.22, F + 2.75, F + 2.79, _ic('#f2f0ea'), RM.paint, 16);
  pb.box(W - 0.32, W - 0.02, F, F + 1.6, -2.6, -2.0, _ic('#3a3e44'), RM.metal);
  B.gl.box(W - 0.33, W - 0.325, F + 1.05, F + 1.35, -2.5, -2.1, _ic('#7ac8ff').multiplyScalar(0.9), [1, 0]);
  // who works here: a teller at each window, the manager by the vault, a guard by the door
  Q.tellers.forEach(x => f.staff.push({ x, z: Q.cz0 - 0.5, h: 0, role: 'teller', look: { shirt: R() < 0.5 ? '#e8e6e0' : '#c8d4e4', collar: true, neck: 3.08, topKind: 1, jacket: R() < 0.35, jacketCol: '#2a3550', fem: R() < 0.55 } }));
  f.staff.push({ x: clamp(Q.vx + 1.05, 0.6, W - 0.5), z: Q.vz + 0.6, h: 0, role: 'manager', look: { jacket: true, jacketCol: '#23262c', shirt: '#f2f0ea', collar: true, neck: 3.08, topKind: 1, pants: '#23262c', long: true, shoe: 'dress', shoes: '#141414' } });
  f.staff.push({ x: W - 1.75, z: -1.15, h: Math.PI, role: 'guard', look: { shirt: '#22325c', pants: '#1a2440', collar: true, neck: 3.08, topKind: 1, hat: 'cap', hatCol: '#1a2440', fem: false } });
  Q.tellers.forEach(x => f.stands.push({ x, z: Q.cz1 + 0.55, h: Math.PI }));
  f.stands.push({ x: 2.0, z: Q.cz1 + 1.9, h: Math.PI }, { x: 2.9, z: Q.cz1 + 1.95, h: Math.PI });
  f.seats.push({ x: 0.38, z: -1.6, h: Math.PI / 2 }, { x: 0.38, z: -2.2, h: Math.PI / 2 });
  f.spots.push({ x: Q.tellers[0], z: Q.cz1 + 0.6, r: 1.2, text: 'Ask about a loan', fn: () => HUD.toast(pick(['They look at your shoes, then at you. Fill in the form and they\'ll call.', 'The rates are good. For other people.', 'They can see you in three weeks.'])) });
  f.spots.push({ x: W - 0.7, z: -2.3, r: 1.0, text: 'Use the ATM', fn: () => Money.open(false) });
  f.after = rec => Banks.dress(rec);
};

// ---------- what the counters do ----------
function payOr(price) {
  if (!Money.pay(price)) { HUD.toast('You can\'t afford that.'); Audio.ui && Audio.ui(); return false; }
  Audio.cash && Audio.cash();
  return true;
}
function buyFood(price, heal, text, prop) {
  return () => {
    if (!payOr(price)) return;
    Player.health = Math.min(Player.maxHealth, Player.health + heal);
    HUD.toast(text + (heal ? `  +${heal} health` : ''));
    Game.stat && Game.stat('meals');
  };
}
function buyHeal(price, heal, text) { return () => { if (!payOr(price)) return; Player.health = Math.min(Player.maxHealth, Player.health + heal); HUD.toast(text); }; }
function buyDrink(price) {
  return () => {
    if (!payOr(price)) return;
    Player.health = Math.min(Player.maxHealth, Player.health + 5);
    Player.tipsy = Math.min(1, (Player.tipsy || 0) + 0.34);
    HUD.toast(Player.tipsy > 0.9 ? 'Maybe that one was a mistake.' : 'Cold, and it goes down easy.');
  };
}
function buyService(price, text, heal = 0) { if (!payOr(price)) return; if (heal) Player.health = Math.min(Player.maxHealth, Player.health + heal); HUD.toast(text); }
// a session at a gym in town: a run on the first treadmill by the window (yoga: a class, an hour on the mat)
function gymSession(price, rec, yoga) {
  const why = Homes.trainBlock();
  if (why) { HUD.toast(why); return; }
  if (!payOr(price)) return;
  if (yoga || !rec) { Game.fade(0.8); Homes.trained(yoga ? 'An hour of yoga' : 'An hour in the gym'); return; }
  const [x, z] = rec.toW(0.5, -1.55), h = rec.th;
  const P = Player, back = { x: P.x, z: P.z, h: P.h };
  Kit.on('gym', GYM_KIT(Player.look));
  Acts.start({
    name: 'Workout', end: back, cancel: () => Kit.off('gym'), done: () => { Kit.off('gym'); Homes.trained('An hour in the gym'); },
    steps: [{ label: 'Treadmill', dur: 9, x, z, h, y: IN_F + 0.24, drive(a) { a.jog = 1; a.face = [0.05, 0.14, -0.15]; return 3.3; }, step(p) { Audio.footstep(p.x, p.z, 0.3); } }],
  });
}
function playArcade() {
  if (!payOr(1)) return;
  const score = Math.floor(2000 + Math.random() * 46000) * 10;
  HUD.toast(score > 400000 ? `New high score: ${score.toLocaleString()}! The kid next to you is impressed.` : `Game over. ${score.toLocaleString()} points.`);
}
function openBarber() {
  HUD.openShop('custom', {
    title: 'Barber', sub: 'Sit down. What are we doing today?',
    items: () => {
      const L = Player.look || {}, fem = !!L.fem, cur = hairStyleOf(L);
      const styles = fem ? [['long', 'Long'], ['bob', 'Bob'], ['pixie', 'Pixie cut'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['wavy', 'Waves'], ['curly', 'Curls']] : [['short', 'Short back and sides'], ['buzz', 'Buzz cut'], ['medium', 'Grown out'], ['curly', 'Curls'], ['bald', 'Shaved clean']];
      const out = styles.map(([id, name]) => ({ id: 'hair:' + id, name, desc: cur === id ? 'What you have now' : 'A fresh cut', price: 25, owned: cur === id, custom: () => setPlayerLook({ hairStyle: id }) }));
      if (!fem) out.push({ id: 'beard', name: L.beard ? 'Shave the beard' : 'Grow it out (a beard)', desc: 'Takes a minute in the chair', price: 15, custom: () => setPlayerLook({ beard: !L.beard, beardAmt: L.beard ? 0.04 : 0.9 }) });
      return out;
    },
  });
}
// the tattoo parlour: where it goes first, then what (or the laser for what's there). Ink stays with you through
// any change of clothes; what shows depends on what you wear (07e_tattoos.js has the designs)
const TAT_SPOTS = [
  { id: 'lf', name: 'Left forearm', arm: 0, part: 'f', kind: 'piece', price: 150 },
  { id: 'rf', name: 'Right forearm', arm: 1, part: 'f', kind: 'piece', price: 150 },
  { id: 'lu', name: 'Left upper arm', arm: 0, part: 'u', kind: 'piece', price: 180 },
  { id: 'ru', name: 'Right upper arm', arm: 1, part: 'u', kind: 'piece', price: 180 },
  { id: 'ls', name: 'Left sleeve, the whole arm', arm: 0, part: 's', kind: 'sleeve', price: 900 },
  { id: 'rs', name: 'Right sleeve, the whole arm', arm: 1, part: 's', kind: 'sleeve', price: 900 },
  { id: 'lc', name: 'Left calf', leg: 'legA', part: 'l', kind: 'piece', price: 150 },
  { id: 'rc', name: 'Right calf', leg: 'legB', part: 'l', kind: 'piece', price: 150 },
  { id: 'nk', name: 'Neck', part: 'n', kind: 'small', price: 120 },
  { id: 'hd', name: 'The backs of both hands', part: 'h', kind: 'small', price: 140 },
  { id: 'ch', name: 'Chest', part: 'c', kind: 'chest', price: 400 },
  { id: 'bk', name: 'Upper back', part: 'b', kind: 'piece', price: 500 },
];
// the design at a spot (0: nothing), and the same tattoos with a spot changed (pickTattoos in 07a_body.js has the
// packing); a sleeve takes in whatever pieces were on that arm
function tatGet(t, sp) {
  if (!t) return 0;
  if (sp.part === 'n') return TAT.get(t[2], 'neck');
  if (sp.part === 'h') return TAT.get(t[2], 'hand');
  if (sp.part === 'l') return TAT.get(t[2], sp.leg);
  if (sp.part === 'c') return t[4] || 0;
  if (sp.part === 'b') return t[5] || 0;
  const a = t[sp.arm] || 0;
  return sp.part === 's' ? Math.floor(a / 100) : sp.part === 'u' ? Math.floor(a / 10) % 10 : a % 10;
}
function tatSet(t, sp, code) {
  t = (t || [0, 0, 0, 0]).slice();
  while (t.length < 6) t.push(0);
  if (sp.part === 'c') t[4] = code;
  else if (sp.part === 'b') t[5] = code;
  else if (sp.part === 'n') t[2] = TAT.set(t[2], 'neck', code);
  else if (sp.part === 'h') t[2] = TAT.set(TAT.set(t[2], 'hand', code), 'hands', code ? 3 : 0);
  else if (sp.part === 'l') t[2] = TAT.set(t[2], sp.leg, code);
  else {
    const a = t[sp.arm] || 0;
    let s = Math.floor(a / 100), u = Math.floor(a / 10) % 10, f = a % 10;
    if (sp.part === 's') { s = code; if (code) u = f = 0; }
    else if (sp.part === 'u') u = code;
    else f = code;
    t[sp.arm] = s * 100 + u * 10 + f;
  }
  return t;
}
function openTattoo() {
  const st = { sp: null }, cur = () => (Player.look && Player.look.tat) || null;
  const names = sp => (sp.kind === 'sleeve' ? TAT.sleeves : sp.kind === 'small' ? TAT.smalls : sp.kind === 'chest' ? TAT.chests : TAT.pieces);
  HUD.openShop('custom', {
    title: 'Tattoo',
    sub: () => (st.sp ? `${st.sp.name}: pick a design.` : 'Original flash on the walls. Where do you want it?'),
    items: () => {
      const t = cur();
      if (!st.sp) return TAT_SPOTS.map(sp => {
        const c = tatGet(t, sp), covered = (sp.part === 'u' || sp.part === 'f') && tatGet(t, { arm: sp.arm, part: 's' }) > 0;
        return { id: 'tat:' + sp.id, name: sp.name, desc: covered ? 'Your sleeve covers the whole arm' : c ? `Now: ${names(sp)[c - 1]}` : 'Nothing there yet', price: 0, btnText: 'Choose', ok: !covered, keepOpen: true, custom: () => { st.sp = sp; } };
      });
      const sp = st.sp, c = tatGet(t, sp);
      const out = names(sp).map((n, i) => ({
        id: 'tat:' + sp.id + ':' + (i + 1), name: n, desc: sp.kind === 'sleeve' ? 'All afternoon in the chair. Takes in anything already on that arm.' : 'An hour or two in the chair', price: sp.price, owned: c === i + 1, ownedText: 'Yours',
        custom: () => setPlayerLook({ tat: tatSet(cur(), sp, i + 1) }, 'Fresh ink. Keep it out of the sun for a couple of weeks.'),
      }));
      if (c) out.push({ id: 'tat:' + sp.id + ':0', name: 'Laser it off', desc: 'A few sessions, and it\'s as if it was never there', price: 300, custom: () => setPlayerLook({ tat: tatSet(cur(), sp, 0) }, 'Gone, near enough.') });
      out.push({ id: 'tat:back', name: 'Somewhere else', desc: 'Back to where it goes', price: 0, btnText: 'Back', keepOpen: true, custom: () => { st.sp = null; } });
      return out;
    },
  });
}
// change the player's look and rebuild their meshes (a haircut stays with you, through outfit changes too)
function setPlayerLook(patch, msg = 'Looking sharp.') {
  if (!Player.look) return;
  Save.d.home.style = Object.assign({}, Save.d.home.style || {}, patch);
  const L = Object.assign({}, Player.look, patch);
  Game.fade(0.9);
  Game.later(0.4, () => {
    if (Player.slot >= 0) Humans.release(Player.slot);
    Player.look = L;
    Player.slot = Humans.alloc(L);
    Save.write();
    HUD.toast(msg);
  });
}
