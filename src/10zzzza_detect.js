// ============================================================
// V228: metal detecting on Sandline beach. The Beachcomber's cart at the top of the sand rents nothing and sells one
// thing: a metal detector ($120). Out on the dry sand, N gets it out: you sweep it in front of you, and as you come
// near something buried it starts to tick, faster and higher the closer you get, the needle climbing; right over it
// the tone holds steady, and E digs (on your knees, sand flying). Most of it's junk (bottle caps, pull tabs, a
// spoon), some is loose change, now and then a ring or a watch someone lost, very rarely an old gold coin. Now and
// then, a bottle with a scrap of a map in it: somebody's cache, buried out on the sand, marked on your map until you
// find it. Valuables go in your pocket and the Beachcomber buys them at the cart. A fresh lot under the sand every
// day.
// ============================================================
const DETECT = { price: 120, n: 28, reach: 6.5, pin: 0.9, dig: 1.6, cache: 8000 };
// [name, value, weight, kind]: kind 'cash' pays at once, 'item' goes in your pocket for the cart, 'junk' nothing
const DETECT_FINDS = [
  ['a bottle cap', 0, 26, 'junk'], ['a ring pull', 0, 18, 'junk'], ['a bent spoon', 0, 8, 'junk'], ['a rusty key', 0, 6, 'junk'], ['a toy car', 0, 4, 'junk'],
  ['some loose change', 3, 14, 'cash'], ['a handful of quarters', 7, 8, 'cash'], ['a folded twenty in a money clip', 20, 3, 'cash'],
  ['a silver ring', 140, 4, 'item'], ['a diver\'s watch', 220, 3, 'item'], ['a gold chain', 380, 2, 'item'], ['a wedding band', 450, 1.6, 'item'],
  ['an old Spanish-style gold coin', 1500, 0.6, 'item'], ['a bottle with a map in it', 0, 1.4, 'map'],
];
const Detect = {
  out: false, finds: [], day: -1, cart: null, sig: 0, beepT: 0, digging: null,
  S() { return Save.d.detect || (Save.d.detect = { has: false, dug: 0, junk: 0, pocket: [], earned: 0, best: null, cache: null, caches: 0 }); },
  // ---------- the beach and the cart ----------
  init() {
    const z = BEACH_Z0 + 2.6;
    for (let k = 0; k < 40; k++) { const x = 560 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 3; if (pointFree(x, z, 1.4)) { this.cart = { x, z }; break; } }
    if (!this.cart) return;
    const g = new THREE.Group(), C = this.cart, y = groundHeight(C.x, C.z);
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a46, roughness: 0.85 }), can = new THREE.MeshStandardMaterial({ color: 0x2c8a9a, roughness: 0.7 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.1), wood); box.position.y = 0.75; g.add(box);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 14).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x222222 })); w.position.set(sx * 1.15, 0.32, 0); g.add(w); }
    for (const [px, pz] of [[-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4), wood); p.position.set(px, 1.9, pz); g.add(p); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 1.4), can); roof.position.y = 2.6; g.add(roof);
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x2 = c.getContext('2d');
    x2.fillStyle = '#f2e8cc'; x2.fillRect(0, 0, 512, 96); x2.fillStyle = '#1d4a52'; x2.font = '900 46px "Arial Black", Impact, sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText('BEACHCOMBER', 256, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.38), new THREE.MeshBasicMaterial({ map: t })); sign.position.set(0, 1.0, -0.56); sign.rotation.y = Math.PI; g.add(sign);
    // a detector propped on it
    const dm = this.makeDetector(); dm.position.set(0.6, 1.2, 0.2); dm.rotation.set(0.3, 0.4, 0.9); g.add(dm);
    g.position.set(C.x, y, C.z); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g);
    const b = { x0: C.x - 1.2, x1: C.x + 1.2, z0: C.z - 0.6, z1: C.z + 0.6, h: y + 1.2, kind: 'solid', isBox: true }; City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1);
    // yours, in your hands
    this.held = this.makeDetector(); this.held.visible = false; scene.add(this.held);
  },
  makeDetector() {
    const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.5 }), yel = new THREE.MeshStandardMaterial({ color: 0xe0b020, roughness: 0.5 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.25, 6), dark); shaft.position.y = -0.62; g.add(shaft);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.16), yel); box.position.set(0, -0.12, 0.05); g.add(box);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 6, 18).rotateX(Math.PI / 2), yel); coil.position.set(0, -1.25, 0.05); coil.rotation.x = 0.85; g.add(coil);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16).rotateX(-Math.PI / 2), dark); pad.position.copy(coil.position); pad.rotation.x = 0.85; g.add(pad);
    return g;
  },
  // dry sand on Sandline beach (not the pier, not the water)
  sand(x, z) { return x > -50 && x < 795 && z > BEACH_Z0 + 1.5 && z < SHORE_Z - 1.5; },
  // ---------- today's finds, under the sand ----------
  bury() {
    const day = Save.d.day || 0;
    if (this.day === day) return;
    this.day = day;
    const R = mulberry32((day + 3) * 7919), W = DETECT_FINDS.reduce((a, f) => a + f[2], 0);
    this.finds = [];
    for (let k = 0; k < DETECT.n * 3 && this.finds.length < DETECT.n; k++) {
      const x = -40 + R() * 820, z = BEACH_Z0 + 3 + R() * (SHORE_Z - BEACH_Z0 - 5);
      if (!this.sand(x, z) || !pointFree(x, z, 0.8)) continue;
      let r = R() * W, f = DETECT_FINDS[0];
      for (const F of DETECT_FINDS) { r -= F[2]; if (r <= 0) { f = F; break; } }
      this.finds.push({ x, z, f, dug: false, id: day * 100 + k });
    }
    const S = this.S(); if (S.cache && S.cache.day < day - 6) S.cache = null;
  },
  // ---------- the cart ----------
  atCart() { const C = this.cart, PL = Player; return !!(C && !PL.vehicle && PL.state === 'foot' && d2(PL.x, PL.z, C.x, C.z) < 2.6 * 2.6); },
  promptE(key) {
    if (this.atCart()) {
      const S = this.S(), worth = S.pocket.reduce((a, b) => a + b[1], 0);
      if (!S.has) return `${key('E')} Beachcomber: a metal detector · ${fmtMoney(DETECT.price)}`;
      if (S.pocket.length) return `${key('E')} Beachcomber: sell your finds (${S.pocket.length}) · ${fmtMoney(Math.round(worth * 0.7))}`;
      return 'Beachcomber: "Find anything good, bring it here."';
    }
    if (this.out && this.sig >= 0.92 && !this.digging) return `${key('E')} Dig here`;
    return null;
  },
  interact() {
    if (this.atCart()) {
      const S = this.S();
      if (!S.has) { if (!Money.can(DETECT.price)) { HUD.toast(`It's ${fmtMoney(DETECT.price)}`); return true; } Money.pay(DETECT.price); S.has = true; HUD.toast('A metal detector: N to get it out on the dry sand'); return true; }
      if (S.pocket.length) { const pay = Math.round(S.pocket.reduce((a, b) => a + b[1], 0) * 0.7); Game.addCash(pay); S.earned += pay; HUD.toast(`The Beachcomber gives you ${fmtMoney(pay)} for ${S.pocket.length === 1 ? S.pocket[0][0] : `${S.pocket.length} finds`}`, 'money'); S.pocket = []; Audio.cash && Audio.cash(); return true; }
      return true;
    }
    if (this.out && this.sig >= 0.92 && !this.digging) { this.dig(); return true; }
    return false;
  },
  key(code) {
    if (code !== 'KeyN' || !this.S().has || Player.vehicle || Player.state !== 'foot') return false;
    this.out = !this.out;
    if (this.out && !this.sand(Player.x, Player.z) && !this.atCache(Player.x, Player.z, 40)) HUD.toast('Nothing to find off the sand');
    return true;
  },
  atCache(x, z, r = 0) { const c = this.S().cache; return !!(c && d2(x, z, c.x, c.z) < (c.r + r) ** 2); },
  // ---------- every frame ----------
  update(dt) {
    if (!this.cart || Game.state !== 'play') return;
    this.bury();
    const PL = Player;
    if (this.out && (PL.vehicle || (PL.state !== 'foot' && PL.state !== 'act') || PL.state === 'swim')) this.out = false;
    this.held.visible = this.out;
    const panel = !Missions.active && !Missions.job;
    if (!this.out) { this.sig = 0; if (this.shown) { this.shown = false; if (panel) HUD.mission(null); } return; }
    // in the right hand, the coil swept from side to side just over the sand
    const w = PL.rig ? PL.rig.jp(J_WRR, _dtV) : null, sw = Math.sin((Game.time || performance.now() / 1000) * 2.6) * 0.45;
    if (w) { this.held.position.set(w.x, w.y, w.z); this.held.rotation.set(-0.85, PL.h + sw * 0.6, 0, 'YXZ'); }
    if (this.digging) return;
    // the signal: from the nearest find (or the cache) just ahead of you, where the coil is
    const cx = PL.x + Math.sin(PL.h) * 0.8, cz = PL.z + Math.cos(PL.h) * 0.8;
    let best = null, bd = Infinity;
    for (const f of this.finds) { if (f.dug) continue; const d = Math.hypot(f.x - cx, f.z - cz); if (d < bd) { bd = d; best = f; } }
    const S = this.S();
    if (S.cache && !S.cache.found) { const d = Math.hypot(S.cache.sx - cx, S.cache.sz - cz); if (d < bd) { bd = d; best = S.cache; } }
    this.near = best; this.bd = bd; this.sig = best ? clamp(1 - bd / DETECT.reach, 0, 1) : 0;
    if (best && bd < DETECT.pin) this.sig = 1;
    // (the needle wavers a little as the coil swings across it)
    if (this.sig > 0 && this.sig < 0.92) this.sig = clamp(this.sig + sw * 0.06, 0, 0.91);
    // the ticking: faster and higher as you close in, a steady tone right over it
    if (this.sig > 0 && Audio.ready) {
      this.beepT -= dt;
      if (this.sig >= 0.92) { if (this.beepT <= 0) { this.beepT = 0.22; Audio.tone(Audio.ctx.currentTime, 1250, 0.2, 0.05, 'square'); } }
      else if (this.beepT <= 0) { this.beepT = lerp(0.9, 0.12, this.sig); Audio.tone(Audio.ctx.currentTime, lerp(500, 1100, this.sig), 0.05, 0.04, 'square'); }
    }
    if (panel) {
      const n = Math.round(this.sig * 10);
      HUD.mission('Metal detector', `${'▮'.repeat(n)}${'▯'.repeat(10 - n)}  ${this.sig >= 0.92 ? 'Right here: E to dig' : this.sig > 0 ? 'Something nearby' : this.sand(PL.x, PL.z) ? 'Nothing yet: sweep the sand' : 'Off the sand'} · N to put it away`);
      this.shown = true;
    }
  },
  // on your knees, digging
  dig() {
    const f = this.near; if (!f) return;
    const PL = Player, self = this;
    this.digging = f;
    const ok = Acts.start({
      name: 'Digging', smooth: true,
      steps: [{ label: 'Digging', dur: DETECT.dig, x: PL.x, z: PL.z, h: PL.h, ease: 0.25, noSkip: () => true, prompt: () => 'Digging…',
        drive(a, dt) { a.crouch = 1; if (Math.random() < dt * 10) FX.dust(PL.x + Math.sin(PL.h) * 0.6, groundHeight(PL.x, PL.z), PL.z + Math.cos(PL.h) * 0.6, 3, [0.86, 0.78, 0.6]); return 0; } }],
      end: null,
      done: () => self.found(f),
      cancel: () => { self.digging = null; },
    });
    if (!ok) { this.found(f); }
  },
  found(f) {
    this.digging = null;
    const S = this.S();
    S.dug++;
    if (f.chest) {
      f.found = true; S.caches++;
      Game.addCash(DETECT.cache); S.earned += DETECT.cache; Audio.cash && Audio.cash();
      HUD.big('Buried treasure', `A rotted chest full of old coins: ${fmtMoney(DETECT.cache)}`, 'good');
      S.cache = null;
      return;
    }
    f.dug = true;
    const [name, val, , kind] = f.f;
    if (kind === 'junk') { S.junk++; HUD.toast(`You dig up ${name}. Junk`); return; }
    if (kind === 'cash') { Game.addCash(val); S.earned += val; HUD.toast(`You dig up ${name}: +${fmtMoney(val)}`, 'money'); return; }
    if (kind === 'map') { this.mapCache(); return; }
    S.pocket.push([name, val]);
    if (!S.best || val > S.best[1]) S.best = [name, val];
    HUD.toast(`You dig up ${name}! (worth about ${fmtMoney(val)}: the Beachcomber will buy it)`);
  },
  // a scrap of a map: a cache somewhere out on the sand, within a circle on your map
  mapCache() {
    const S = this.S(), R = Math.random;
    for (let k = 0; k < 40; k++) {
      const x = -30 + R() * 800, z = BEACH_Z0 + 4 + R() * (SHORE_Z - BEACH_Z0 - 7);
      if (!this.sand(x, z) || !pointFree(x, z, 1)) continue;
      const a = R() * TAU, r = 18 * Math.sqrt(R());
      S.cache = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, sx: x, sz: z, r: 24, day: Save.d.day || 0, chest: true };
      HUD.big('A bottle with a map in it', 'A scrap of a hand-drawn map: something\'s buried in the circle on your map', 'good');
      return;
    }
  },
  blips() {
    const out = [];
    if (this.cart) out.push({ x: this.cart.x, z: this.cart.z, glyph: '⌖', color: '#2c8a9a', small: true, name: 'The Beachcomber', desc: 'A metal detector, and someone to buy what you find' });
    const c = this.S().cache;
    if (c) out.push({ x: c.x, z: c.z, glyph: '✕', color: '#c8a040', name: 'Somebody\'s buried cache', desc: 'Somewhere in the circle' });
    return out;
  },
  area() { const c = this.S().cache; return c ? { x: c.x, z: c.z, r: c.r, color: 'rgba(200,160,64,0.25)' } : null; },
};
const _dtV = new THREE.Vector3();
