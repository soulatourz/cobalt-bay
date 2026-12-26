// ============================================================
// Weapons: guns and grenades, bullets and what they hit, pickups
// ============================================================
// rate: seconds between shots; spread: radians of cone (aimed / from the hip); kick: camera recoil
const WEAPONS = {
  fists: { key: 'fists', name: 'Fists', slot: 0 },
  pistol: { key: 'pistol', name: 'Pistol', slot: 1, two: false, dmg: 34, rate: 0.19, auto: false, mag: 12, aimSpread: 0.006, hipSpread: 0.035, bloom: 0.012, range: 90, kick: 0.022, reload: 1.25, pellets: 1, max: 240, box: 24, muzzle: [0, 0.075, 0.175], sound: 'pistol', driveBy: true, pref: 11 },
  smg: { key: 'smg', name: 'SMG', slot: 2, two: true, dmg: 21, rate: 0.07, auto: true, mag: 30, aimSpread: 0.016, hipSpread: 0.05, bloom: 0.006, range: 70, kick: 0.011, reload: 1.6, pellets: 1, max: 480, box: 60, muzzle: [0, 0.065, 0.305], sound: 'smg', driveBy: true, pref: 9 },
  shotgun: { key: 'shotgun', name: 'Shotgun', slot: 3, two: true, dmg: 16, rate: 0.85, auto: false, mag: 6, aimSpread: 0.05, hipSpread: 0.075, bloom: 0.02, range: 36, kick: 0.07, reload: 2.3, pellets: 8, max: 96, box: 12, muzzle: [0, 0.07, 0.67], sound: 'shotgun', pref: 6 },
  rifle: { key: 'rifle', name: 'Rifle', slot: 4, two: true, dmg: 31, rate: 0.1, auto: true, mag: 30, aimSpread: 0.005, hipSpread: 0.04, bloom: 0.007, range: 150, kick: 0.016, reload: 1.9, pellets: 1, max: 480, box: 60, muzzle: [0, 0.055, 0.57], sound: 'rifle', pref: 16 },
  marksman: { key: 'marksman', name: 'Marksman', slot: 5, two: true, dmg: 125, rate: 1.0, auto: false, mag: 5, aimSpread: 0.0006, hipSpread: 0.08, bloom: 0.03, range: 420, kick: 0.075, reload: 2.4, pellets: 1, max: 60, box: 10, muzzle: [0, 0.055, 0.83], sound: 'marksman', scope: true, pref: 30 },
  grenade: { key: 'grenade', name: 'Grenades', slot: 6, throw: true, max: 10, box: 3 },
  // (V182: shoulder-fired, one rocket at a time: 07g_mods.js)
  rpg: { key: 'rpg', name: 'Rocket Launcher', slot: 7, two: true, dmg: 0, rate: 1.4, auto: false, mag: 1, aimSpread: 0.002, hipSpread: 0.03, bloom: 0, range: 320, kick: 0.09, reload: 2.6, pellets: 1, max: 12, box: 2, muzzle: [0, 0.085, 0.8], sound: 'shotgun', rocket: true, pref: 0 },
};
const GUN_ORDER = ['fists', 'pistol', 'smg', 'shotgun', 'rifle', 'marksman', 'rpg'];

// ---------- the player's weapons (saved with the game) ----------
const Arsenal = {
  cur: 'fists', mag: {},
  init() {
    const A = Save.d.arms || (Save.d.arms = {});
    for (const k of Object.keys(WEAPONS)) if (k !== 'fists' && !A[k]) A[k] = { own: false, ammo: 0 };
    for (const k of Object.keys(WEAPONS)) if (WEAPONS[k].mag) this.mag[k] = Math.min(GunMods.mag(k), A[k].ammo);
    if (!this.owned(this.cur)) this.cur = 'fists';
  },
  owned(k) { return k === 'fists' || !!(Save.d.arms[k] && Save.d.arms[k].own); },
  ammo(k) { return Save.d.arms[k] ? Save.d.arms[k].ammo : 0; },
  reserve(k) { return this.ammo(k) - (this.mag[k] || 0); },
  get w() { return typeof GunMods !== 'undefined' ? GunMods.of(this.cur) : WEAPONS[this.cur]; },
  get armed() { return this.cur !== 'fists'; },
  // returns true the first time a weapon is acquired
  give(k, ammo = 0) {
    const a = Save.d.arms[k], first = !a.own;
    a.own = true;
    // (V129: a new long gun goes on your back; the one that was there goes in the trunk)
    if (first && this.long(k)) { const old = this.slung(); Save.d.carry = k; if (old && old !== k && typeof HUD !== 'undefined' && Game.started) HUD.toast(`The ${WEAPONS[k].name.toLowerCase()} goes on your back; the ${WEAPONS[old].name.toLowerCase()} goes in the trunk of your car.`); }
    this.addAmmo(k, ammo);
    if (first && WEAPONS[k].mag) this.mag[k] = Math.min(GunMods.mag(k), a.ammo);
    if (first && !WEAPONS[k].throw && (!this.armed || WEAPONS[k].slot > this.w.slot)) this.select(k);
    return first;
  },
  addAmmo(k, n) {
    const a = Save.d.arms[k], W = WEAPONS[k];
    a.ammo = Math.min(a.ammo + n, W.max || 999);
    if (W.mag && !this.mag[k]) this.mag[k] = Math.min(W.mag, a.ammo);
  },
  spend(k) { this.mag[k] = Math.max(0, (this.mag[k] || 0) - 1); Save.d.arms[k].ammo = Math.max(0, Save.d.arms[k].ammo - 1); },
  reload(k) { this.mag[k] = Math.min(GunMods.mag(k), this.ammo(k)); },
  // ---------- V129: what you can carry. A pistol and an SMG fit under a jacket or in a bag, grenades in a pocket; of
  // the long guns (shotgun, rifle, marksman) you carry one, slung. The rest wait in the trunk of your car (in it or
  // beside it, any of them come out) or the gun safe at home; your partner (V126) carries one of their own, and
  // hands it over when you ask.
  LONG: ['shotgun', 'rifle', 'marksman', 'rpg'],
  long(k) { return this.LONG.includes(k); },
  slung() { const c = Save.d.carry; if (c && this.owned(c)) return c; return (Save.d.carry = (this.long(this.cur) && this.owned(this.cur) ? this.cur : this.LONG.slice().reverse().find(q => this.owned(q))) || null); },
  partnerGun() { if (Save.d.carry2 === undefined) { const mine = this.slung(); Save.d.carry2 = this.LONG.slice().reverse().find(q => q !== mine && this.owned(q)) || null; } const c = Save.d.carry2; return c && c !== this.slung() && this.owned(c) && typeof Duo !== 'undefined' && Duo.withYou() ? c : null; },
  stash() {
    const P = Player, v = P.vehicle;
    if (v && v.owned) return 'trunk';
    if (!v) for (const q of Vehicles.list) if (q.owned && !q.dead && !q.t.air && !q.t.boat && d2(q.cx, q.cz, P.x, P.z) < 4.5 * 4.5) return 'trunk';
    if (typeof inEstate === 'function' && inEstate(P.x, P.z)) return 'home';
    return null;
  },
  usable(k) { if (!this.owned(k)) return false; if (!this.long(k)) return true; return k === this.slung() || k === this.partnerGun() || !!this.stash(); },
  // (holding something you can't carry now: the slung one, or the pistol)
  fix() { if (this.usable(this.cur)) return; const k = this.slung() || (this.owned('pistol') ? 'pistol' : 'fists'); this.cur = k; Player.onSwitch(); HUD.weaponStrip(); },
  select(k) {
    if (!this.owned(k) || k === this.cur || WEAPONS[k].throw) return;
    if (this.long(k) && k !== this.slung()) {
      const old = this.slung(), n = WEAPONS[k].name.toLowerCase(), on = old ? WEAPONS[old].name.toLowerCase() : '';
      if (k === this.partnerGun()) { Save.d.carry2 = old; Save.d.carry = k; HUD.toast(`${Duo.them()} hands you the ${n}${old ? ` and takes the ${on}` : ''}.`); }
      else if (this.stash()) { const st = this.stash(); Save.d.carry = k; HUD.toast(`The ${n} out of the ${st === 'home' ? 'gun safe' : 'trunk'}${old ? `; the ${on} goes in` : ''}.`); }
      else { HUD.toast(`The ${n}'s in the trunk of your car or at home: on foot you carry one long gun${old ? ` (the ${on})` : ''}.`); Audio.dry && Audio.dry(); return; }
    }
    this.cur = k;
    Player.onSwitch();
    HUD.weaponStrip();
  },
  cycle(dir) {
    const list = GUN_ORDER.filter(k => this.usable(k));
    const i = list.indexOf(this.cur);
    this.select(list[(i + dir + list.length) % list.length]);
  },
};

// ---------- weapon models (grip at the origin, barrel along +Z) ----------
function gunGeos() {
  const B = (x0, x1, y0, y1, z0, z1, col, rx = 0) => ({ geo: new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat: M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, rx), col: C(col) });
  const Cy = (r, z0, z1, y, col, seg = 8) => ({ geo: new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(Math.PI / 2), mat: M4(0, y, (z0 + z1) / 2), col: C(col) });
  const dark = 0x232427, black = 0x141516, metal = 0x4a4d52, wood = 0x6b4527, olive = 0x3e4a2c;
  const g = {};
  g.pistol = mergeGeos([B(-0.014, 0.014, -0.05, 0.045, -0.022, 0.02, black, 0.22), B(-0.014, 0.014, 0.04, 0.06, -0.012, 0.13, dark), B(-0.016, 0.016, 0.058, 0.092, -0.03, 0.172, metal), B(-0.003, 0.003, 0.02, 0.042, 0.02, 0.035, black)]);
  g.smg = mergeGeos([B(-0.016, 0.016, -0.06, 0.03, -0.02, 0.02, black, 0.25), B(-0.026, 0.026, 0.02, 0.095, -0.1, 0.2, dark), Cy(0.011, 0.2, 0.3, 0.065, black), B(-0.014, 0.014, -0.15, 0.02, 0.05, 0.09, black), B(-0.008, 0.008, 0.035, 0.07, -0.33, -0.1, metal), B(-0.02, 0.02, -0.01, 0.085, -0.345, -0.32, black)]);
  g.shotgun = mergeGeos([B(-0.017, 0.017, -0.045, 0.05, -0.04, 0.04, wood, 0.2), B(-0.022, 0.022, 0.03, 0.09, -0.03, 0.16, black), Cy(0.015, 0.16, 0.66, 0.07, metal), Cy(0.012, 0.16, 0.56, 0.042, dark), Cy(0.023, 0.3, 0.45, 0.044, wood), B(-0.02, 0.02, -0.065, 0.06, -0.43, -0.04, wood, -0.12)]);
  g.rifle = mergeGeos([B(-0.016, 0.016, -0.07, 0.02, -0.02, 0.02, black, 0.3), B(-0.025, 0.025, 0.015, 0.09, -0.12, 0.2, dark), B(-0.028, 0.028, 0.02, 0.085, 0.2, 0.43, black), Cy(0.01, 0.43, 0.57, 0.055, metal), B(-0.014, 0.014, -0.16, 0.02, 0.06, 0.115, black, -0.18), B(-0.02, 0.02, -0.025, 0.075, -0.4, -0.12, black), B(-0.01, 0.01, 0.09, 0.12, -0.05, 0.15, metal)]);
  g.marksman = mergeGeos([B(-0.016, 0.016, -0.07, 0.02, -0.02, 0.02, black, 0.3), B(-0.025, 0.025, 0.015, 0.09, -0.12, 0.22, olive), Cy(0.011, 0.22, 0.83, 0.055, metal), Cy(0.022, -0.06, 0.24, 0.13, black, 10), B(-0.008, 0.008, 0.09, 0.11, -0.02, 0.02, black), B(-0.008, 0.008, 0.09, 0.11, 0.16, 0.2, black), B(-0.014, 0.014, -0.1, 0.02, 0.05, 0.1, black), B(-0.022, 0.022, -0.04, 0.08, -0.46, -0.12, olive)]);
  // (V182) the rocket launcher: a long tube with its grips, a sight, the warhead out the front; and the attachments:
  // a suppressor (its back end at the muzzle), a scope (centred over the receiver)
  g.rpg = mergeGeos([B(-0.016, 0.016, -0.08, 0.02, -0.02, 0.02, black, 0.25), B(-0.016, 0.016, -0.08, 0.02, 0.3, 0.34, black, 0.2), Cy(0.048, -0.55, 0.62, 0.085, olive, 12), Cy(0.055, -0.62, -0.55, 0.085, dark, 12), Cy(0.052, 0.55, 0.62, 0.085, dark, 12), B(-0.012, 0.012, 0.13, 0.2, 0.05, 0.16, black), { geo: new THREE.ConeGeometry(0.058, 0.2, 10).rotateX(Math.PI / 2), mat: M4(0, 0.085, 0.72), col: C(0x6a6e3a) }]);
  g.sup = mergeGeos([Cy(0.017, 0, 0.17, 0, black, 10)]);
  g.scope = mergeGeos([Cy(0.017, -0.11, 0.11, 0, black, 10), Cy(0.022, 0.08, 0.13, 0, black, 10), Cy(0.02, -0.13, -0.09, 0, black, 10), B(-0.006, 0.006, -0.035, 0, -0.04, -0.02, black), B(-0.006, 0.006, -0.035, 0, 0.04, 0.06, black)]);
  g.grenade = mergeGeos([{ geo: new THREE.SphereGeometry(0.042, 8, 6), mat: M4(0, 0, 0), col: C(olive) }, B(-0.008, 0.008, 0.035, 0.06, -0.01, 0.03, metal)]);
  return g;
}
const GunMeshes = {
  max: 40, meshes: {}, free: {},
  init() {
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.42, envMap: World.envMap, envMapIntensity: 0.9 });
    this.geos = gunGeos();
    for (const k of Object.keys(this.geos)) {
      const m = new THREE.InstancedMesh(this.geos[k], this.mat, this.max);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.instanceMatrix.array.fill(0);
      m.frustumCulled = false; m.castShadow = true; Cascades.cap(m, 'near');
      scene.add(m);
      this.meshes[k] = m; this.free[k] = [];
      for (let i = this.max - 1; i >= 0; i--) this.free[k].push(i);
    }
  },
  alloc(k) { const f = this.free[k]; return f && f.length ? f.pop() : -1; },
  release(k, i) {
    if (i < 0 || !this.meshes[k]) return;
    this.meshes[k].instanceMatrix.array.fill(0, i * 16, i * 16 + 16);
    this.meshes[k].instanceMatrix.needsUpdate = true;
    this.free[k].push(i);
  },
  write(k, i, m) { if (i < 0) return; this.meshes[k].instanceMatrix.array.set(m.elements, i * 16); this.meshes[k].instanceMatrix.needsUpdate = true; },
};
// someone carrying a gun: the model rides in the hand that solveGunIK put on the grip
const Holster = {
  set(a, k) {
    k = k && WEAPONS[k] && !WEAPONS[k].throw && k !== 'fists' ? k : null;
    if (!a.muzzle) a.muzzle = new THREE.Vector3();
    if (a.gunType === k) return;
    if (a.gunType && a.gunSlot >= 0) GunMeshes.release(a.gunType, a.gunSlot);
    a.gunType = k;
    a.gunSlot = k ? GunMeshes.alloc(k) : -1;
    if (!k) a.rig.ik = null;
  },
  // the IK spec for this actor's rig (created on demand)
  ik(a) {
    if (!a.rig.ik) a.rig.ik = { two: false, aim: 0, dx: 0, dy: 0, dz: 1, rec: 0, reload: -1, seat: false, left: false, sway: 0, gx: 0, gy: 0, gz: 0, bx: 0, by: 0, bz: 1 };
    const g = a.rig.ik;
    g.two = !!(a.gunType && WEAPONS[a.gunType].two);
    return g;
  },
  // after the rig's FK/IK pass: put the model on the grip, pointing down the barrel
  place(a, hide) {
    const k = a.gunType, g = a.rig.ik;
    if (!k || a.gunSlot < 0) return;
    if (hide || !g) { _gm.makeScale(0, 0, 0); GunMeshes.write(k, a.gunSlot, _gm); if (a === Player && typeof GunMods !== 'undefined') GunMods.place(a, null, null); return; }
    _ge.set(g.gx, g.gy, g.gz);
    _gt.set(g.gx + g.bx, g.gy + g.by, g.gz + g.bz);
    _gm.lookAt(_gt, _ge, _gu);
    _gm.setPosition(_ge);
    const m = (a === Player && typeof GunMods !== 'undefined' ? GunMods.of(k) : WEAPONS[k]).muzzle;
    a.muzzle.set(m[0], m[1], m[2]).applyMatrix4(_gm);
    GunMeshes.write(k, a.gunSlot, _gm);
    // (V182: your attachments on it)
    if (a === Player && typeof GunMods !== 'undefined') GunMods.place(a, k, _gm);
  },
  drop(a) { this.set(a, null); },
};
const _gm = new THREE.Matrix4(), _ge = new THREE.Vector3(), _gt = new THREE.Vector3(), _gu = new THREE.Vector3(0, 1, 0);

// ---------- bullets ----------
// body parts as capsules between joints: [a, b, radius, damage multiplier, part name]
const HIT_PARTS = [
  [J_HEAD, J_HEAD, 0.115, 2.6, 'head'], [J_PEL, J_NECK, 0.16, 1, 'torso'],
  [J_SHL, J_ELL, 0.055, 0.6, 'arm'], [J_ELL, J_WRL, 0.05, 0.6, 'arm'], [J_SHR, J_ELR, 0.055, 0.6, 'arm'], [J_ELR, J_WRR, 0.05, 0.6, 'arm'],
  [J_HIL, J_KNL, 0.078, 0.7, 'leg'], [J_KNL, J_ANL, 0.062, 0.7, 'leg'], [J_HIR, J_KNR, 0.078, 0.7, 'leg'], [J_KNR, J_ANR, 0.062, 0.7, 'leg'],
];
// distance along a unit ray to a capsule, or -1
function rayCapsule(ox, oy, oz, dx, dy, dz, ax, ay, az, bx, by, bz, r, maxT) {
  const vx = bx - ax, vy = by - ay, vz = bz - az, wx = ox - ax, wy = oy - ay, wz = oz - az;
  const b = dx * vx + dy * vy + dz * vz, c = vx * vx + vy * vy + vz * vz, d = dx * wx + dy * wy + dz * wz, e = vx * wx + vy * wy + vz * wz;
  const den = c - b * b;
  let s = den > 1e-9 ? (e - d * b) / den : 0;
  s = s < 0 ? 0 : s > 1 ? 1 : s;
  let t = s * b - d;
  if (t < 0) t = 0;
  const px = ox + dx * t - (ax + vx * s), py = oy + dy * t - (ay + vy * s), pz = oz + dz * t - (az + vz * s);
  const dd = px * px + py * py + pz * pz;
  if (dd > r * r || t > maxT) return -1;
  return Math.max(0, t - Math.sqrt(r * r - dd));
}
// a car as two boxes in its own frame: the body (stops bullets) and the cabin (glass, lets them through)
function carBoxes(v) {
  if (v.model.boxes) return v.model.boxes;
  const T = v.t, top = v.model.top;
  let low = 9; for (let i = 3; i < top.length - 3; i++) low = Math.min(low, top[i]);
  let z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < top.length; i++) if (top[i] > low + 0.25) { const z = -T.L / 2 + T.L * i / (top.length - 1); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  v.model.boxes = [[-T.Wd / 2, T.Wd / 2, 0.28, low + 0.04, -T.L / 2, T.L / 2], [-T.Wd * 0.43, T.Wd * 0.43, low, v.model.roofY, z0, z1]];
  return v.model.boxes;
}
function rayBox(ox, oy, oz, dx, dy, dz, b, maxT) {
  let t0 = 0, t1 = maxT;
  const o = [ox, oy, oz], d = [dx, dy, dz];
  for (let i = 0; i < 3; i++) {
    const lo = b[i * 2], hi = b[i * 2 + 1];
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo || o[i] > hi) return -1; continue; }
    let ta = (lo - o[i]) / d[i], tb = (hi - o[i]) / d[i];
    if (ta > tb) { const q = ta; ta = tb; tb = q; }
    if (ta > t0) t0 = ta; if (tb < t1) t1 = tb;
    if (t0 > t1) return -1;
  }
  return t0;
}
const _cand2 = [];
const Shots = {
  res: { t: 0, kind: null, who: null, car: null, part: null, x: 0, y: 0, z: 0, glass: null },
  // what a ray hits first. opts: skip (actor), skipCar, world only
  cast(ox, oy, oz, dx, dy, dz, maxT, skip = null, skipCar = null, worldOnly = false) {
    const R = this.res;
    R.t = maxT; R.kind = null; R.who = null; R.car = null; R.part = null; R.glass = null; R.heli = null; R.box = null; R.tyre = -1;
    // buildings, posts, trees: walk the ray in short chunks so a long shot only looks at nearby cells
    for (let c0 = 0; c0 < R.t; c0 += 24) {
      const c1 = Math.min(R.t, c0 + 24);
      const sx = ox + dx * c0, sz = oz + dz * c0, ex = ox + dx * c1, ez = oz + dz * c1;
      Grid.query(Math.min(sx, ex) - 1, Math.min(sz, ez) - 1, Math.max(sx, ex) + 1, Math.max(sz, ez) + 1, _cand2);
      for (const c of _cand2) {
        if (c.dead) continue;
        if (c.isBox) {
          let t0 = 0, t1 = R.t, nx = 0, nz = 0;
          if (Math.abs(dx) < 1e-9) { if (ox < c.x0 || ox > c.x1) continue; }
          else { let ta = (c.x0 - ox) / dx, tb = (c.x1 - ox) / dx, n = -1; if (ta > tb) { const q = ta; ta = tb; tb = q; n = 1; } if (ta > t0) { t0 = ta; nx = n; nz = 0; } if (tb < t1) t1 = tb; if (t0 > t1) continue; }
          if (Math.abs(dz) < 1e-9) { if (oz < c.z0 || oz > c.z1) continue; }
          else { let ta = (c.z0 - oz) / dz, tb = (c.z1 - oz) / dz, n = -1; if (ta > tb) { const q = ta; ta = tb; tb = q; n = 1; } if (ta > t0) { t0 = ta; nz = n; nx = 0; } if (tb < t1) t1 = tb; if (t0 > t1) continue; }
          let y = oy + dy * t0;
          if (c.y0 !== undefined && y < c.y0) {
            // under a box with a bottom (the floors over a shop): it's hit only if the shot rises into it
            if (dy <= 0) continue; const tt = (c.y0 - oy) / dy; if (tt < t0 || tt > t1) continue; t0 = tt; nx = 0; nz = 0; y = c.y0;
          }
          if (y > c.h) { if (dy >= 0) continue; const tt = (c.h - oy) / dy; if (tt < t0 || tt > t1) continue; t0 = tt; nx = 0; nz = 0; y = c.h; }
          if (y < -0.5) continue;
          if (t0 < R.t) { R.t = t0; R.kind = c.kind === 'house' || c.kind === 'bldg' ? 'wall' : 'solid'; R.nx = nx; R.ny = nx || nz ? 0 : 1; R.nz = nz; R.box = c; }
        } else if (c.kind !== 'prop' || c.h > 0.9) {
          const fx = ox - c.x, fz = oz - c.z, a = dx * dx + dz * dz;
          if (a < 1e-9) continue;
          const bq = fx * dx + fz * dz, cq = fx * fx + fz * fz - c.r * c.r, disc = bq * bq - a * cq;
          if (disc < 0) continue;
          const t = (-bq - Math.sqrt(disc)) / a;
          if (t < 0 || t > R.t) continue;
          const y = oy + dy * t;
          if (y < 0 || y > c.h) continue;
          R.t = t; R.kind = c.kind === 'tree' ? 'wood' : 'solid'; R.box = null;
          const hx = ox + dx * t - c.x, hz = oz + dz * t - c.z, hl = Math.hypot(hx, hz) || 1;
          R.nx = hx / hl; R.ny = 0; R.nz = hz / hl;
        }
      }
      if (R.kind && R.t <= c1) break;
    }
    // a jeweller's glass cases (when you're in one)
    if (!worldOnly && typeof Heist !== 'undefined') Heist.ray(ox, oy, oz, dx, dy, dz, R);
    // the ground
    if (dy < -1e-4) {
      let t = (oy - 0) / -dy;
      if (t < R.t) { const g = groundHeight(ox + dx * t, oz + dz * t); t = (oy - g) / -dy; }
      if (t > 0 && t < R.t) { R.t = t; R.kind = 'ground'; R.nx = 0; R.ny = 1; R.nz = 0; }
    }
    if (!worldOnly) {
      // cars: the body stops bullets, the glass doesn't
      for (const v of Vehicles.list) {
        if (v === skipCar || v.removed) continue;
        const cx = v.cx, cz = v.cz;
        const qx = cx - ox, qz = cz - oz, along = qx * dx + qz * dz;
        if (along < -4 || along > R.t + 4) continue;
        const px = qx - dx * along, pz = qz - dz * along;
        if (px * px + pz * pz > (v.radius + 0.5) ** 2) continue;
        // ray into the car's frame (x left, z forward)
        const sh = Math.sin(v.h), ch = Math.cos(v.h);
        const lx = (ox - cx) * ch - (oz - cz) * sh, lz = (ox - cx) * sh + (oz - cz) * ch, ly = oy - v.y;
        const ldx = dx * ch - dz * sh, ldz = dx * sh + dz * ch;
        const bx = carBoxes(v);
        const t = rayBox(lx, ly, lz, ldx, dy, ldz, bx[0], R.t);
        if (t >= 0 && t < R.t) { R.t = t; R.kind = 'car'; R.car = v; R.tyre = -1; R.nx = -dx; R.ny = -dy; R.nz = -dz; }
        // a tyre: low down at a corner (just inside the body's box at the sides, and under it)
        if (v.wheelBase >= 0 && Wear.uses(v) && !Wear.runFlat(v)) {
          const WL = v.model.wheels, tw = v.t.tireW || 0.24, wr = v.t.wr;
          // (low at the front or back, under the bumper: the tyre behind it can take it, V126)
          const past = R.car === v ? (ly + dy * R.t < wr * 2 ? 1.3 : 0.25) : 0;
          for (let wi = 0; wi < 4; wi++) {
            const wp = WL[wi], tt = rayBox(lx, ly, lz, ldx, dy, ldz, [wp[0] - tw / 2 - 0.02, wp[0] + tw / 2 + 0.02, 0, wr * 1.9, wp[2] - wr * 0.95, wp[2] + wr * 0.95], R.t + Math.max(past, 0.3));
            if (tt >= 0 && (R.car === v ? tt < R.t + past : tt < R.t)) { R.t = Math.min(R.t, tt); R.kind = 'car'; R.car = v; R.tyre = wi; R.nx = -dx; R.ny = -dy; R.nz = -dz; break; }
          }
        }
        const tg = rayBox(lx, ly, lz, ldx, dy, ldz, bx[1], R.t);
        if (tg >= 0 && tg < R.t && (!R.glass || tg < R.gt)) { R.glass = v; R.gt = tg; R.glx = ox + dx * tg; R.gly = oy + dy * tg; R.glz = oz + dz * tg; }
      }
      // helicopters: the cabin as a sphere
      for (const h of Heli.list) {
        if (h.dead || (skip && skip.heli === h)) continue;
        const cx = h.x - ox, cy = h.y + 1.6 - oy, cz = h.z - oz, b = cx * dx + cy * dy + cz * dz;
        if (b < 0 || b - 2 > R.t) continue;
        const q = cx * cx + cy * cy + cz * cz - b * b;
        if (q > 1.7 * 1.7) continue;
        const t = b - Math.sqrt(1.7 * 1.7 - q);
        if (t > 0 && t < R.t) { R.t = t; R.kind = 'heli'; R.heli = h; R.nx = -dx; R.ny = -dy; R.nz = -dz; }
      }
      // people (and whoever sits in a car)
      const test = (rig, who) => {
        const J = rig.pts, S = rig.S;
        const px = J[J_PEL * 3] - ox, py = J[J_PEL * 3 + 1] - oy, pz = J[J_PEL * 3 + 2] - oz;
        const along = px * dx + py * dy + pz * dz;
        if (along < -1.5 || along > R.t + 1.5) return;
        const qx = px - dx * along, qy = py - dy * along, qz = pz - dz * along;
        if (qx * qx + qy * qy + qz * qz > 1.6 * 1.6) return;
        for (const H of HIT_PARTS) {
          const a = H[0] * 3, b = H[1] * 3;
          let ay = J[a + 1], by = J[b + 1];
          const t = rayCapsule(ox, oy, oz, dx, dy, dz, J[a], ay, J[a + 2], J[b], by, J[b + 2], H[2] * S, R.t);
          if (t >= 0 && t < R.t) { R.t = t; R.kind = 'body'; R.who = who; R.part = H[4]; R.mul = H[3]; R.joint = H[1]; R.car = null; }
        }
      };
      for (const p of Peds.list) if (p !== skip && !p.removed && p.slot >= 0 && !(p.shield && skip === Player)) test(p.rig, p);
      if (skip !== Player) test(Player.rig, Player);
      for (const v of Vehicles.list) {
        if (v.drv && v !== skipCar) test(v.drv.rig, { rider: v, seat: 'drv', rig: v.drv.rig });
        if (v.pax && v !== skipCar) test(v.pax.rig, { rider: v, seat: 'pax', rig: v.pax.rig });
      }
    }
    R.x = ox + dx * R.t; R.y = oy + dy * R.t; R.z = oz + dz * R.t;
    return R;
  },
  // can a shooter at a see b? (scenery only)
  clear(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1;
    return this.cast(ax, ay, az, dx / l, dy / l, dz / l, l, null, null, true).kind === null;
  },
  // fire one shot (all pellets) from the muzzle toward (tx,ty,tz)
  fire(shooter, W, mx, my, mz, tx, ty, tz, spread, opts = {}) {
    // (V134: a shot sends the pigeons up)
    if (typeof Birds !== 'undefined' && !W.silent) Birds.scare(mx, mz, 45);
    if (typeof Waders !== 'undefined' && !W.silent) Waders.scare(mx, mz, 110);
    if (typeof Wild !== 'undefined' && !W.silent) Wild.scare(mx, mz, 230);
    if (shooter === Player && typeof Live !== 'undefined') Live.shot();
    // (V169: where you last fired from, and where at: the Rust Saints notice a shot near them)
    if (shooter === Player) this.lastPlayerShot = { x: (mx + tx) / 2, z: (mz + tz) / 2, t: Game.time };
    let dx = tx - mx, dy = ty - my, dz = tz - mz;
    const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    // two axes perpendicular to the shot for the spread cone
    let ux = -dz, uz = dx, ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const vx = dy * uz, vy = dz * ux - dx * uz, vz = -dy * ux;
    let hitSomeone = false, killed = false, head = false;
    for (let p = 0; p < W.pellets; p++) {
      const a = Math.random() * TAU, r = spread * Math.sqrt(Math.random());
      const ca = Math.cos(a) * r, sa = Math.sin(a) * r;
      let ex = dx + ux * ca + vx * sa, ey = dy + vy * sa, ez = dz + uz * ca + vz * sa;
      const el = Math.hypot(ex, ey, ez); ex /= el; ey /= el; ez /= el;
      const R = this.cast(mx, my, mz, ex, ey, ez, W.range, shooter, opts.fromCar || null);
      // (V191: a target on the gun club's range)
      if (typeof GunClub !== 'undefined' && GunClub.on && shooter === Player) {
        const A = GunClub.ray(mx, my, mz, ex, ey, ez, R.t);
        if (A) { GunClub.hit(A); hitSomeone = true; if (p < 2 || Math.random() < 0.3) Tracers.add(mx + ex * 0.6, my + ey * 0.6, mz + ez * 0.6, mx + ex * A.t, my + ey * A.t, mz + ez * A.t, W.pellets > 1 ? 0.018 : 0.028); continue; }
      }
      // (V156: a deer, a boar, a coyote in the way)
      if (typeof Wild !== 'undefined' && Wild.list.length) {
        const A = Wild.ray(mx, my, mz, ex, ey, ez, R.t);
        if (A) {
          const out = Wild.shot(A.a, W.dmg * (shooter === Player ? 1 : 0.5));
          hitSomeone = true; if (out === 2) killed = true;
          if (p < 2 || Math.random() < 0.3) Tracers.add(mx + ex * 0.6, my + ey * 0.6, mz + ez * 0.6, mx + ex * A.t, my + ey * A.t, mz + ez * A.t, W.pellets > 1 ? 0.018 : 0.028);
          continue;
        }
      }
      // (V168: a shark in the way)
      if (typeof Sharks !== 'undefined' && Sharks.list.length) {
        const A = Sharks.ray(mx, my, mz, ex, ey, ez, R.t);
        if (A) {
          const out = Sharks.shot(A.s, W.dmg * (shooter === Player ? 1 : 0.5));
          hitSomeone = true; if (out === 2) killed = true;
          if (p < 2 || Math.random() < 0.3) Tracers.add(mx + ex * 0.6, my + ey * 0.6, mz + ez * 0.6, mx + ex * A.t, my + ey * A.t, mz + ez * A.t, W.pellets > 1 ? 0.018 : 0.028);
          continue;
        }
      }
      // (V154: an alligator in the way)
      if (typeof Gators !== 'undefined' && Gators.list.length) {
        const A = Gators.ray(mx, my, mz, ex, ey, ez, R.t);
        if (A) {
          const out = Gators.shot(A.g, W.dmg * (shooter === Player ? 1 : 0.5), shooter);
          hitSomeone = true; if (out === 2) killed = true;
          if (p < 2 || Math.random() < 0.3) Tracers.add(mx + ex * 0.6, my + ey * 0.6, mz + ez * 0.6, mx + ex * A.t, my + ey * A.t, mz + ez * A.t, W.pellets > 1 ? 0.018 : 0.028);
          continue;
        }
      }
      const out = this.apply(R, shooter, W, ex, ey, ez, opts);
      if (out) { hitSomeone = true; if (out === 2) killed = true; if (R.part === 'head') head = true; }
      if (p < 2 || Math.random() < 0.3) Tracers.add(mx + ex * 0.6, my + ey * 0.6, mz + ez * 0.6, R.x, R.y, R.z, W.pellets > 1 ? 0.018 : 0.028);
      // a near miss whistles past the player's head
      if (shooter !== Player && R.who !== Player && !Player.vehicle) {
        const hx = Player.x - mx, hy = Player.y + 1.6 - my, hz = Player.z - mz, al = hx * ex + hy * ey + hz * ez;
        if (al > 2 && al < R.t) { const qx = hx - ex * al, qy = hy - ey * al, qz = hz - ez * al; if (qx * qx + qy * qy + qz * qz < 1.8 * 1.8) Audio.whiz(); }
      }
    }
    FX.muzzle(mx, my, mz, dx, dy, dz, W.pellets > 1 ? 1.4 : W.key === 'marksman' ? 1.3 : 1);
    Shots.flash(mx, my, mz);
    Audio.gunshot(W.sound, mx, mz, shooter === Player);
    if (shooter === Player && hitSomeone) { HUD.hitMark(killed); Game.onPlayerHit(killed, head); }
    if (shooter === Player && Missions.active) { const S = Missions.active.stats; S.shots++; if (hitSomeone) S.hits++; if (head) S.heads++; }
  },
  // what a bullet does to what it hit. returns 1 if a person was hit, 2 if killed
  apply(R, shooter, W, dx, dy, dz, opts) {
    const dmg = W.dmg * (shooter === Player ? 1 : (opts.dmgScale || 0.35));
    if (R.glass && R.gt <= R.t) {
      const gv = R.glass;
      FX.glass(R.glx, R.gly, R.glz);
      if (!gv.glassOut) { Audio.tink(R.glx, R.glz, 0.6); gv.glassHits = (gv.glassHits || 0) + 1; if (gv.glassHits >= 3 && gv.glassMesh) { gv.glassOut = true; gv.glassMesh.visible = false; FX.glass(R.glx, R.gly, R.glz); } }
    }
    if (R.kind === 'body') {
      const w = R.who;
      FX.bodyHit(R.x, R.y, R.z, dx, dz);
      if (w.rider) {
        const v = w.rider;
        if (w.seat === 'drv' && v.isPlayer) { Player.shot(dmg * Math.min(R.mul, 1.3) * 0.6, R.part, dx, dz, shooter); return 1; }
        return Game.riderShot(v, w.seat, shooter, dx, dy, dz, dmg * R.mul) ? 2 : 1;
      }
      if (w === Player) { Player.shot(dmg * (shooter === Player ? R.mul : Math.min(R.mul, 1.3)), R.part, dx, dz, shooter); return 1; }
      return w.shot(dmg * R.mul, R.part, R.joint, dx, dy, dz, shooter, W) ? 2 : 1;
    }
    if (R.kind === 'car') {
      const v = R.car;
      FX.sparks(R.x, R.y, R.z, 4);
      Audio.tink(R.x, R.z);
      v.damage(W.dmg * 0.9 * (shooter === Player ? 1 : 0.6), shooter === Player ? Player.vehicle || { isPlayer: true } : null);
      // (a tyre shot out)
      if (R.tyre >= 0) Wear.shotTyre(v, R.tyre, shooter);
      if (Math.random() < 0.4) v.dentAt(R.x, R.z, 0.06, -dx, -dz);
      v.asleep = false;
      if (shooter === Player && v.driver === 'npc' && v.ai && v.ai.mode === 'traffic') { v.ai.panic = 9; v.ai.cruise = 22; }
      if (shooter === Player) { v.lastPlayerHit = Game.time; if (v.policeUnit && !v.dead && (!this.unitCrimeT || Game.time - this.unitCrimeT > 2)) { this.unitCrimeT = Game.time; Police.crime('shootUnit', v.x, v.z); } }
      return 0;
    }
    if (R.kind === 'heli') {
      FX.sparks(R.x, R.y, R.z, 5); Audio.tink(R.x, R.z, 0.8);
      Heli.damage(R.heli, W.dmg * (shooter === Player ? 1 : 0.5), shooter);
      return 0;
    }
    if (R.kind === 'ground' && waterSurfaceAt(R.x, R.z) > R.y - 0.05) { FX.splash(R.x, waterSurfaceAt(R.x, R.z), R.z, 0.3); return 0; }
    if (R.kind === 'case') { Heist.smash(R.caseRef, shooter); return 0; }
    // a shop window: one shot and the pane comes down
    if (R.kind === 'solid' && R.box && R.box.kind === 'glass' && R.box.onBreak) { R.box.onBreak('shot', shooter, R.x, R.y, R.z); return 0; }
    if (R.kind) FX.bulletHole(R.x, R.y, R.z, R.nx || 0, R.ny || 0, R.nz || 0, R.kind);
    return 0;
  },
  // (no real light for the muzzle flash: one extra light would make every surface in the city more expensive to draw)
  init() { Tracers.init(); },
  flash() {},
  update(dt) { Tracers.update(dt); },
};

// ---------- people shooting from cars: police ride-alongs, crews hunting the player ----------
const CarGuns = {
  update(dt) {
    const P = Player, pv = P.vehicle;
    for (const v of Vehicles.list) {
      const g = v.gunner;
      if (!g || v.dead || v.removed || g.mine) continue;
      if ((g.side > 0 && (v.drvDead || v.hideDriver || v.driver !== 'npc')) || (g.side < 0 && (v.paxDead || !v.paxLook))) { g.aimW = 0; continue; }
      const tx = pv ? pv.cx : P.x, tz = pv ? pv.cz : P.z, ty = pv ? pv.y + 1.0 : P.y + 1.2;
      const d = Math.hypot(tx - v.cx, tz - v.cz);
      g.losT = (g.losT || 0) - dt;
      if (g.losT <= 0) { g.losT = rand(0.25, 0.4); g.los = d < 48 && d > 3 && !P.rag && !Game.over && Shots.clear(v.cx, v.y + 1.3, v.cz, tx, ty, tz); }
      g.tx = tx; g.ty = ty; g.tz = tz;
      g.aimW = damp(g.aimW, g.los ? 1 : 0, 5, dt);
      g.cool -= dt;
      if (!g.los || g.aimW < 0.8 || g.cool > 0) continue;
      const W = WEAPONS[g.gun];
      if (g.mag <= 0) { g.mag = W.mag; g.cool = W.reload * 1.6; continue; }
      let mx, my, mz;
      const rider = g.side > 0 ? v.drv : v.pax;
      if (rider && rider.gunType && g.muzzle) { mx = g.muzzle.x; my = g.muzzle.y; mz = g.muzzle.z; }
      else { const w = v.local(g.side * (v.t.Wd / 2 + 0.3), v.model.seat[2] + 0.3); mx = w[0]; my = v.y + 1.2; mz = w[1]; }
      const spread = (0.045 + v.speed * 0.004) * (g.acc || 1) * (pv ? 1.1 : 1);
      Shots.fire({ x: v.cx, z: v.cz, car: v }, W, mx, my, mz, tx, ty, tz, spread, { dmgScale: g.dmg || 0.32, fromCar: v });
      if (rider) rider.rec = Math.min(1.2, (rider.rec || 0) + 0.8);
      g.mag--;
      if (--g.burst > 0) g.cool = W.auto ? W.rate * 1.3 : W.rate * 2.6;
      else { g.burst = W.auto ? randi(3, 6) : randi(2, 3); g.cool = rand(1.3, 2.6); }
    }
  },
};

// ---------- tracer streaks: camera-facing quads ----------
const Tracers = {
  max: 64, list: [],
  init() {
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.max * 4 * 3); this.col = new Float32Array(this.max * 4 * 3);
    const idx = [];
    for (let i = 0; i < this.max; i++) { const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
    scene.add(this.mesh);
  },
  add(ax, ay, az, bx, by, bz, w, life = 0.07) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ ax, ay, az, bx, by, bz, w, t: life, life });
  },
  update(dt) {
    const cam = camera.position, P = this.pos, Cc = this.col;
    let n = 0;
    for (let i = this.list.length - 1; i >= 0; i--) { const s = this.list[i]; s.t -= dt; if (s.t <= 0) this.list.splice(i, 1); }
    for (const s of this.list) {
      // the streak runs ahead of the bullet: show its leading part
      const k = 1 - s.t / s.life;
      const sx = lerp(s.ax, s.bx, k * 0.6), sy = lerp(s.ay, s.by, k * 0.6), sz = lerp(s.az, s.bz, k * 0.6);
      const dx = s.bx - sx, dy = s.by - sy, dz = s.bz - sz;
      const mx = (sx + s.bx) / 2 - cam.x, my = (sy + s.by) / 2 - cam.y, mz = (sz + s.bz) / 2 - cam.z;
      let wx = dy * mz - dz * my, wy = dz * mx - dx * mz, wz = dx * my - dy * mx;
      const wl = Math.hypot(wx, wy, wz) || 1, w = s.w * (1 + Math.hypot(mx, my, mz) * 0.02);
      wx = wx / wl * w; wy = wy / wl * w; wz = wz / wl * w;
      const o = n * 12, a = s.t / s.life;
      P[o] = sx - wx; P[o + 1] = sy - wy; P[o + 2] = sz - wz;
      P[o + 3] = sx + wx; P[o + 4] = sy + wy; P[o + 5] = sz + wz;
      P[o + 6] = s.bx + wx; P[o + 7] = s.by + wy; P[o + 8] = s.bz + wz;
      P[o + 9] = s.bx - wx; P[o + 10] = s.by - wy; P[o + 11] = s.bz - wz;
      for (let v = 0; v < 4; v++) { const f = v < 2 ? 0.25 : 1; Cc[o + v * 3] = 1.6 * a * f; Cc[o + v * 3 + 1] = 1.25 * a * f; Cc[o + v * 3 + 2] = 0.7 * a * f; }
      n++;
    }
    this.mesh.geometry.setDrawRange(0, n * 6);
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.color.needsUpdate = true;
  },
};

// ---------- grenades ----------
const Grenades = {
  list: [],
  init() { this.geo = GunMeshes.geos.grenade; },
  throw(owner, x, y, z, vx, vy, vz) {
    const m = new THREE.Mesh(this.geo, GunMeshes.mat);
    m.castShadow = true; scene.add(m);
    this.list.push({ owner, x, y, z, vx, vy, vz, t: 2.4, mesh: m, spin: rand(4, 9), a: 0 });
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const g = this.list[i];
      g.t -= dt;
      g.vy -= 9.81 * dt;
      g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
      const gh = groundHeight(g.x, g.z);
      if (g.y < gh + 0.045) {
        g.y = gh + 0.045;
        if (Math.abs(g.vy) > 1.5) Audio.tink(g.x, g.z, 0.5);
        g.vy = -g.vy * 0.32; g.vx *= 0.6; g.vz *= 0.6;
      }
      const st = Vehicles._st; st.x = g.x; st.z = g.z;
      if (resolveCircle(st, 0.06, g.y, null)) { const nx = st.px, nz = st.pz, nl = Math.hypot(nx, nz) || 1; const vn = (g.vx * nx + g.vz * nz) / nl; g.vx -= 1.6 * vn * nx / nl; g.vz -= 1.6 * vn * nz / nl; g.x = st.x; g.z = st.z; }
      for (const v of Vehicles.list) {
        const dx = g.x - v.cx, dz = g.z - v.cz;
        if (dx * dx + dz * dz > v.radius * v.radius) continue;
        const sh = Math.sin(v.h), ch = Math.cos(v.h), lx = dx * ch - dz * sh, lz = dx * sh + dz * ch;
        if (Math.abs(lx) < v.t.Wd / 2 && Math.abs(lz) < v.t.L / 2 && g.y < v.y + v.model.roofY) { g.y = v.y + v.model.roofY + 0.05; g.vy = Math.abs(g.vy) * 0.3; g.vx *= 0.5; g.vz *= 0.5; }
      }
      g.a += g.spin * dt * Math.min(1, Math.hypot(g.vx, g.vz));
      g.mesh.position.set(g.x, g.y, g.z); g.mesh.rotation.set(g.a, g.a * 0.7, 0);
      if (g.t <= 0) {
        scene.remove(g.mesh);
        this.list.splice(i, 1);
        Game.blast(g.x, g.y, g.z, 7.5, 1, g.owner);
      }
    }
  },
};

// ---------- pickups: weapons, ammo, armor, health, mission items ----------
const Pickups = {
  list: [],
  // fixed stashes around the city: [block i, block j, position round the sidewalk (0-1), kind, weapon]
  STASH: [[4, 7, 0.62, 'weapon', 'pistol'], [2, 5, 0.1, 'weapon', 'smg'], [12, 9, 0.35, 'weapon', 'rifle'], [8, 10, 0.8, 'weapon', 'shotgun'], [10, 1, 0.45, 'weapon', 'marksman'], [6, 3, 0.3, 'armor'], [9, 7, 0.55, 'armor'], [3, 9, 0.2, 'health'], [11, 4, 0.7, 'health'], [7, 8, 0.4, 'grenade'],
    [1, 2, 0.5, 'health'], [5, 10, 0.25, 'health'], [13, 6, 0.6, 'health'], [7, 1, 0.15, 'health'], [9, 4, 0.85, 'health'], [2, 7, 0.4, 'health'], [12, 11, 0.5, 'health'], [4, 3, 0.75, 'armor'], [10, 9, 0.3, 'armor']],
  init() {
    this.ringGeo = new THREE.RingGeometry(0.5, 0.62, 24).rotateX(-Math.PI / 2);
    this.ringMat = { weapon: 0xffb547, armor: 0x5b8cff, health: 0x7be093, cash: 0x7be093, grenade: 0xffb547, item: 0xffb547 };
    const box = (w, h, d, col, y = 0) => ({ geo: new THREE.BoxGeometry(w, h, d), mat: M4(0, y, 0), col: C(col) });
    this.geos = {
      armor: mergeGeos([box(0.42, 0.5, 0.18, 0x2b3c5c), box(0.3, 0.12, 0.2, 0x1d2840, 0.2)]),
      health: mergeGeos([box(0.36, 0.26, 0.2, 0xf2efe6), box(0.06, 0.18, 0.205, 0xc0392b), box(0.18, 0.06, 0.205, 0xc0392b)]),
      cash: mergeGeos([{ geo: new THREE.SphereGeometry(0.22, 8, 6), mat: M4(0, 0, 0, 0, 0, 0, 1, 0.8, 1), col: C(0x8a6a3a) }, box(0.1, 0.08, 0.1, 0x6b5030, 0.2)]),
      item: mergeGeos([box(0.62, 0.32, 0.36, 0x3e4a2c), box(0.64, 0.05, 0.38, 0x2a3220, 0.16)]),
    };
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (const [i, j, f, kind, weapon] of this.STASH) {
      const b = blockGrid[j * NX + i];
      if (!b) continue;
      ringPos(b, f * b.per, _rp);
      this.spawn(kind, _rp.x, _rp.z, { weapon, respawn: 240 });
    }
  },
  spawn(kind, x, z, o = {}) {
    const p = Object.assign({ kind, x, z, y: groundHeight(x, z), t: 0, taken: false, life: 0, respawn: 0, ammo: 0 }, o);
    const geo = kind === 'weapon' ? GunMeshes.geos[p.weapon] : kind === 'grenade' ? GunMeshes.geos.grenade : this.geos[kind];
    p.mesh = new THREE.Mesh(geo, kind === 'weapon' || kind === 'grenade' ? GunMeshes.mat : this.mat);
    p.mesh.scale.setScalar(kind === 'weapon' ? 1.5 : kind === 'grenade' ? 2.2 : 1);
    p.ring = new THREE.Mesh(this.ringGeo, Markers.mat(this.ringMat[kind] || 0xffb547).ring);
    p.ring.position.set(x, p.y + 0.04, z);
    scene.add(p.mesh, p.ring);
    this.list.push(p);
    return p;
  },
  // something a fallen fighter leaves behind
  drop(x, z, weapon, ammo) {
    if (!weapon || weapon === 'fists') return;
    const p = this.spawn('weapon', x + rand(-0.4, 0.4), z + rand(-0.4, 0.4), { weapon, ammo: ammo || WEAPONS[weapon].box, life: 75 });
    return p;
  },
  remove(p) { scene.remove(p.mesh, p.ring); const i = this.list.indexOf(p); if (i >= 0) this.list.splice(i, 1); },
  update(dt) {
    const px = Player.x, pz = Player.z, inCar = !!Player.vehicle;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt;
      if (p.taken) {
        if (p.respawn && p.t > p.respawn && d2(p.x, p.z, px, pz) > 60 * 60) { p.taken = false; p.mesh.visible = p.ring.visible = true; }
        continue;
      }
      if (p.life && p.t > p.life) { this.remove(p); continue; }
      p.mesh.position.set(p.x, p.y + 0.55 + Math.sin(p.t * 2.5) * 0.08, p.z);
      p.mesh.rotation.set(p.kind === 'weapon' ? 0.15 : 0, p.t * 1.6, 0);
      const r = inCar ? 2.6 : 1.3;
      if (Player.state !== 'car' && Player.state !== 'foot') continue;
      if (d2(p.x, p.z, px, pz) < r * r && Math.abs(Player.y - p.y) < 2) this.collect(p);
    }
  },
  collect(p) {
    let msg = '';
    if (p.kind === 'weapon') {
      const W = WEAPONS[p.weapon], first = Arsenal.give(p.weapon, p.ammo || W.box * 2);
      msg = first ? `Picked up a ${W.name}` : `+${p.ammo || W.box * 2} ${W.name} rounds`;
      if (first) HUD.hint('guns', IS_TOUCH ? 'Tap Shoot to fire at whoever is in front of you. Gun switches weapons.' : 'Hold right-click to aim (it locks onto whoever is nearest the crosshair), click to fire, R to reload. Hold Tab for the weapon wheel.');
    } else if (p.kind === 'grenade') { Arsenal.give('grenade', p.ammo || 3); msg = `+${p.ammo || 3} grenades (G to throw)`; }
    else if (p.kind === 'armor') { if (Player.armor >= 100) return; Player.armor = 100; msg = 'Body armor'; }
    else if (p.kind === 'health') { if (Player.health >= 100) return; Player.health = 100; msg = 'Patched up'; }
    else if (p.kind === 'cash') { Game.addCash(p.amount || 100); msg = `+${fmtMoney(p.amount || 100)}`; }
    else if (p.kind === 'item') msg = p.label || 'Got it';
    p.taken = true; p.t = 0;
    p.mesh.visible = p.ring.visible = false;
    if (!p.respawn) this.remove(p);
    if (p.onTake) p.onTake(p);
    Audio.pickup();
    if (msg) HUD.toast(msg, p.kind === 'cash' ? 'money' : '');
    Save.write();
  },
};
