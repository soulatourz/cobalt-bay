// ============================================================
// People with lives. Homeless camps on the poorer streets: tents and tarps against the walls, carts loaded with
// everything someone owns, people sitting out on the sidewalk or asleep, someone pushing a cart along. The
// well-off walking with a bodyguard a step behind (who steps in if you crowd them, and draws if you go for
// them). Street musicians with a little crowd round them. Tourists photographing the sights. And the police,
// who remember how you usually get away from them and plan for it.
// ============================================================
// ---------- camps ----------
const TENT_COLS = ['#3a5a8a', '#4a6a4a', '#b8743a', '#7a7a74', '#8a3a34', '#2a6a7a', '#6a5a3a'];
function campLook(R) {
  const pick2 = a => a[Math.floor(R() * a.length)], fem = R() < 0.3;
  return fillLook({
    fem, wealth: 0, age: 0.15 + R() * 0.7, phone: false, noPhone: true, carry: null,
    shirt: pick2(['#4a4640', '#3a3e44', '#5a5048', '#2e3034', '#6a5a48', '#44503e', '#5a3a34']), pants: pick2(['#2a2b2e', '#3a3428', '#2e3440', '#4a4236']),
    jacket: R() < 0.6, jacketCol: pick2(['#3e4234', '#4a3e30', '#2a2c30', '#5a5246', '#36404a']), hoodie: R() < 0.35,
    hat: R() < 0.45 ? 'beanie' : false, beard: !fem && R() < 0.65, backpack: R() < 0.35, glasses: false, shoe: 'sneaker',
    // (clothes lived in for a long time: grimy, stained, sweated through)
    grime: 0.45 + R() * 0.4, stains: R() * 0.8, sweat: R() * 0.35, dirtSeed: R(),
  });
}
const Camps = {
  sites: null, t: 0,
  layout() {
    // a handful of places on the poorer streets and round the yards: against a wall, off the walking line
    this.sites = [];
    const R = mulberry32(4417);
    // (the blocks in the order they always came: row by row across the old city and V28's columns, a superblock once
    // for each of its cells; then V65's, so the old sites stay where they were)
    const order = [];
    for (const late of [false, true]) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if ((eraAt(i * P, j * P) === 65) === late && blockGrid[j * NX + i]) order.push(blockGrid[j * NX + i]);
    for (const b of order) {
      if (!b || (b.d !== 'L' && b.d !== 'I' && b.d !== 'K') || R() > 0.32) continue;
      const s = R() * b.per;
      ringPos(b, s, _rp);
      const ix = (b.rx0 + b.rx1) / 2 - _rp.x, iz = (b.rz0 + b.rz1) / 2 - _rp.z;
      const inx = Math.abs(Math.sin(_rp.h)) > 0.5 ? 0 : Math.sign(ix), inz = Math.abs(Math.sin(_rp.h)) > 0.5 ? Math.sign(iz) : 0;
      const tx = Math.sin(_rp.h), tz = Math.cos(_rp.h);
      const spots = [];
      for (let k = 0; k < 4; k++) {
        const x = _rp.x + inx * 2.0 + tx * k * 2.7, z = _rp.z + inz * 2.0 + tz * k * 2.7;
        if (pointFree(x, z, 1.15) && !(typeof onRoad === 'function' && onRoad(x, z))) spots.push({ x, z });
      }
      if (spots.length < 2) continue;
      // (not right in front of a shop door)
      if (Shops.list.some(sh => d2(sh.out.x, sh.out.z, spots[0].x, spots[0].z) < 6 * 6)) continue;
      this.sites.push({ i: this.sites.length, b, s, spots, h: Math.atan2(-inx, -inz), along: _rp.h, on: false, people: [], props: null, seed: Math.floor(R() * 1e6) });
      if (this.sites.length >= 10) break;
    }
  },
  update(dt) {
    if (!this.sites) this.layout();
    if ((this.t -= dt) > 0) return;
    this.t = 0.6;
    const px = Player.x, pz = Player.z;
    let budget = 1;
    for (const S of this.sites) {
      const dd = d2(S.spots[0].x, S.spots[0].z, px, pz);
      if (S.on && dd > 170 * 170) this.empty(S);
      else if (!S.on && dd < 140 * 140 && budget > 0 && Humans.free.length > 18 && CityLife.hidden(S.spots[0].x, S.spots[0].z, 45)) { this.fill(S); budget--; }
      if (S.on) S.people = S.people.filter(p => !p.removed);
    }
  },
  props(S, R) {
    const g = new THREE.Group(), gb = new GeoBuilder();
    const pick2 = a => a[Math.floor(R() * a.length)];
    S.spots.forEach((sp, k) => {
      if (k % 2 === 0 || R() < 0.5) {
        // a dome tent, faded by the sun
        const col = C(pick2(TENT_COLS)).multiplyScalar(0.85 + R() * 0.2);
        const tent = new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, Math.PI / 2);
        const m = M4(sp.x, groundHeight(sp.x, sp.z) + 0.02, sp.z, 0, S.along + R() * 0.3, 0, 1.05, 0.95 + R() * 0.15, 1.25);
        const gi = tent.toNonIndexed(); gi.applyMatrix4(m);
        const p = gi.attributes.position.array;
        for (let i = 0; i < p.length; i += 9) gb.tri([p[i], p[i + 1], p[i + 2]], [p[i + 3], p[i + 4], p[i + 5]], [p[i + 6], p[i + 7], p[i + 8]], col);
      } else {
        // a tarp strung low, a mattress and a crate under it
        const y = groundHeight(sp.x, sp.z), tx = Math.sin(S.along), tz = Math.cos(S.along), nx = Math.sin(S.h), nz = Math.cos(S.h);
        const col = C(pick2(['#2a5aa8', '#4a5a3a', '#6a5a46']));
        const a = [sp.x - tx * 1.3 - nx * 0.9, y + 1.6, sp.z - tz * 1.3 - nz * 0.9], b = [sp.x + tx * 1.3 - nx * 0.9, y + 1.6, sp.z + tz * 1.3 - nz * 0.9];
        const c = [sp.x + tx * 1.3 + nx * 1.1, y + 0.4, sp.z + tz * 1.3 + nz * 1.1], d = [sp.x - tx * 1.3 + nx * 1.1, y + 0.4, sp.z - tz * 1.3 + nz * 1.1];
        gb.quad(a, b, c, d, col); gb.quad(d, c, b, a, col);
        gb.box(sp.x - 0.45, sp.x + 0.45, y, y + 0.14, sp.z - 0.9, sp.z + 0.9, C('#8a8478'));
        gb.box(sp.x + 0.7, sp.x + 1.1, y, y + 0.35, sp.z - 0.2, sp.z + 0.2, C('#6a4a2a'));
      }
    });
    // carts heaped with bags, bags and boxes on the ground
    for (let k = 0; k < 1 + (R() < 0.6 ? 1 : 0); k++) {
      const sp = S.spots[S.spots.length - 1 - k] || S.spots[0], y = groundHeight(sp.x, sp.z);
      const tx = Math.sin(S.along), tz = Math.cos(S.along), nx = Math.sin(S.h), nz = Math.cos(S.h);
      const x = sp.x + tx * (k ? -1.7 : 1.7) + nx * 0.5, z = sp.z + tz * (k ? -1.7 : 1.7) + nz * 0.5;
      shoppingCart(gb, x, y, z, S.along + R() * 0.5, R);
    }
    for (let k = 0; k < 5; k++) {
      const sp = pick2(S.spots), x = sp.x + (R() - 0.5) * 2.4, z = sp.z + (R() - 0.5) * 2.4, y = groundHeight(x, z), s = 0.2 + R() * 0.2;
      gb.box(x - s, x + s, y, y + s * 1.3, z - s, z + s, C(pick2(['#1a1c1e', '#2a3a2a', '#5a4a3a', '#3a3a44'])));
    }
    const m = new THREE.Mesh(gb.build(), this.mat || (this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })));
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
    return g;
  },
  fill(S) {
    const R = mulberry32(S.seed + Math.floor(Brain.now() / 24) * 31);
    S.on = true; S.props = this.props(S, R); scene.add(S.props);
    const n = 1 + Math.floor(R() * 3.2);
    for (let k = 0; k < n; k++) {
      // (out in front of the tents, on the street side)
      const sp = S.spots[k % S.spots.length], nx = Math.sin(S.h), nz = Math.cos(S.h);
      const x = sp.x + nx * 1.15 + (R() - 0.5) * 0.9, z = sp.z + nz * 1.15 + (R() - 0.5) * 0.9;
      const q = R(), pose = q < 0.45 ? 'sitSand' : q < 0.65 ? 'tan' : 'stand';
      const p = Peds.spawnAt(x, z, { h: S.h + Math.PI + (R() - 0.5) * 1.2, look: campLook(R), state: 'camp', tag: 'camp', noMind: true });
      p.campPose = pose; p.camp = S; p.asks = k === 0;
      S.people.push(p);
    }
  },
  empty(S) {
    for (const p of S.people) if (!p.removed && (p.state === 'camp' || CityLife.hidden(p.x, p.z, 40))) p.remove();
    S.people = [];
    if (S.props) { scene.remove(S.props); S.props.traverse(o => { if (o.geometry) o.geometry.dispose(); }); S.props = null; }
    S.on = false;
  },
  // sitting out, asleep, or standing about; gunfire close by and they get up and go
  ai(p, dt) {
    const a = p.anim;
    // (one of them asks you for change as you go by)
    if (p.asks && !Player.vehicle && d2(p.x, p.z, Player.x, Player.z) < 3.2 * 3.2 && Game.time - (p.askT || -99) > 25) {
      p.askT = Game.time; p.faceT = 2.5;
      Brain.bark(p, pick(['Spare some change?', 'Anything helps, man.', 'Got a dollar? God bless.', 'Hey, you got any change?']), 2.4, 'calm');
    }
    if (p.campPose === 'stand') { p.fixY = undefined; a.over = null; a.overW = 0; p.wantH += Math.sin(p.t * 0.2 + p.id) * dt * 0.1; return; }
    p.fixY = groundHeight(p.x, p.z);
    a.over = POSES[p.campPose]; a.overW = damp(a.overW || 0, 1, 3, dt);
  },
  heard(kind, x, z) {
    if (kind !== 'gunshot' && kind !== 'explosion') return;
    for (const S of this.sites || []) for (const p of S.people) {
      if (p.removed || p.state !== 'camp' || d2(p.x, p.z, x, z) > 50 * 50) continue;
      p.anim.over = null; p.anim.overW = 0; p.fixY = undefined;
      if (p.campPose === 'tan') { p.anim.playClip('getupBack'); p.state = 'getup'; }
      else { p.state = 'flee'; p.timer = rand(6, 10); p.flee.x = x; p.flee.z = z; }
      p.tag = null;
    }
  },
};
// a shopping cart (wire basket on a frame, four wheels), heaped with bags
function shoppingCart(gb, x, y, z, h, R) {
  const s = Math.sin(h), c = Math.cos(h);
  const at = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  const box = (x0, x1, y0, y1, z0, z1, col) => {
    const p = [at(x0, y0, z0), at(x1, y0, z0), at(x1, y0, z1), at(x0, y0, z1), at(x0, y1, z0), at(x1, y1, z0), at(x1, y1, z1), at(x0, y1, z1)];
    gb.quad(p[4], p[7], p[6], p[5], col); gb.quad(p[0], p[1], p[5], p[4], col); gb.quad(p[1], p[2], p[6], p[5], col); gb.quad(p[2], p[3], p[7], p[6], col); gb.quad(p[3], p[0], p[4], p[7], col);
  };
  const metal = C('#9aa0a6'), dark = C('#1a1b1d');
  box(-0.28, 0.28, 0.4, 0.42, -0.45, 0.45, metal);
  for (const [lx, lz] of [[-0.27, -0.44], [0.27, -0.44], [-0.27, 0.44], [0.27, 0.44]]) { box(lx - 0.01, lx + 0.01, 0.06, 0.4, lz - 0.01, lz + 0.01, metal); box(lx - 0.02, lx + 0.02, 0, 0.08, lz - 0.04, lz + 0.04, dark); }
  for (const lz of [-0.45, 0.45]) box(-0.28, 0.28, 0.42, 0.9, lz - 0.01, lz + 0.01, metal);
  for (const lx of [-0.28, 0.28]) box(lx - 0.01, lx + 0.01, 0.42, 0.9, -0.45, 0.45, metal);
  box(-0.3, 0.3, 0.98, 1.0, -0.62, -0.58, metal);
  // the load: bags, a blanket roll, cans
  for (let k = 0; k < 5; k++) { const bx = (R() - 0.5) * 0.36, bz = (R() - 0.5) * 0.6, bs = 0.12 + R() * 0.1; box(bx - bs, bx + bs, 0.85 + R() * 0.15, 1.1 + R() * 0.2, bz - bs, bz + bs, C(['#1a1c1e', '#2a4a2a', '#6a3a2a', '#3a3a5a', '#8a7a5a'][Math.floor(R() * 5)])); }
}

// ---------- someone pushing a cart along ----------
const CartPushers = {
  list: [], t: 10,
  update(dt) {
    for (const C2 of this.list) {
      const p = C2.p;
      if (p.removed || p.dead || p.rag || p.state === 'flee') { scene.remove(C2.m); C2.done = true; if (!p.removed && !p.dead) p.anim.pushW = 0; continue; }
      // the cart rolls along in front of them, their hands on the handle
      const fx = Math.sin(p.h), fz = Math.cos(p.h);
      C2.m.position.set(p.x + fx * 0.85, groundHeight(p.x, p.z), p.z + fz * 0.85); C2.m.rotation.y = p.h;
      p.anim.pushW = 1; p.speed = 0.62;
    }
    this.list = this.list.filter(C2 => !C2.done);
    if ((this.t -= dt) > 0) return;
    this.t = rand(30, 60);
    const d = districtAt(Player.x, Player.z);
    if (this.list.length >= 2 || !(d === 'L' || d === 'I' || d === 'K' || d === 'O') || !CityLife.room()) return;
    for (let k = 0; k < 6; k++) {
      const a = rand(0, TAU), r = rand(45, 90), x = Player.x + Math.cos(a) * r, z = Player.z + Math.sin(a) * r;
      const b = blockAt(x, z);
      if (!b) continue;
      const s = ringProject(b, x, z); ringPos(b, s, _rp);
      if (!CityLife.hidden(_rp.x, _rp.z, 40)) continue;
      const R = Math.random, p = new Ped(_rp.x, _rp.z, { h: _rp.h, look: campLook(R), managed: true });
      p.block = b; p.s = s; p.state = 'walk'; p.speed = 0.62;
      const gb = new GeoBuilder(); shoppingCart(gb, 0, 0, 0, 0, R);
      const m = new THREE.Mesh(gb.build(), Camps.mat || (Camps.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })));
      m.castShadow = true; scene.add(m);
      this.list.push({ p, m });
      return;
    }
  },
};

// ---------- the well-off, and their bodyguards ----------
const Bodyguards = {
  pairs: [], t: 6,
  update(dt) {
    for (const G of this.pairs) this.run(G, dt);
    this.pairs = this.pairs.filter(G => !G.done);
    if ((this.t -= dt) > 0) return;
    this.t = 4;
    const h = Time.hour, d = districtAt(Player.x, Player.z), rich = (d === 'N' && Player.z < 2 * P) || d === 'D' || d === 'S';
    if (!rich || h < 9 || h > 23.5 || this.pairs.length >= 1 || Humans.free.length < 18 || Weather.rain > 0.3 || storyBusy()) return;
    for (let k = 0; k < 6; k++) {
      const a = rand(0, TAU), r = rand(45, 95), x = Player.x + Math.cos(a) * r, z = Player.z + Math.sin(a) * r;
      const b = blockAt(x, z);
      if (!b) continue;
      const s = ringProject(b, x, z); ringPos(b, s, _rp);
      if (!CityLife.hidden(_rp.x, _rp.z, 40)) continue;
      const fem = Math.random() < 0.5;
      const vip = new Ped(_rp.x, _rp.z, { h: _rp.h, look: { wealth: 2, fem, glasses: true, carry: Math.random() < 0.4 ? 'bag' : null, bagCol: '#e8e0d0' }, managed: true });
      vip.block = b; vip.s = s; vip.state = 'walk'; vip.speed = 1.1;
      const guard = new Ped(_rp.x - Math.sin(_rp.h) * 1.6, _rp.z - Math.cos(_rp.h) * 1.6, { h: _rp.h, state: 'guard', tag: 'guard', noMind: true,
        look: { fem: false, wealth: 2, jacket: true, jacketCol: '#141518', shirt: '#f2f2ee', pants: '#141518', glasses: true, hat: false, carry: null, phone: false, noPhone: true, shoe: 'dress', height: 1.07, shape: [0.35, 0.5, 0.2] } });
      guard.maxHp = guard.hp = 150; guard.tough = true; guard.guarding = vip;
      this.pairs.push({ vip, guard, said: -99, drew: false });
      return;
    }
  },
  run(G, dt) {
    const v = G.vip, g = G.guard;
    if (g.removed || g.dead || (v.removed && g.state === 'guard')) { if (!g.removed && !g.dead && g.state === 'guard') { g.state = 'walk'; g.tag = null; g.attachToRing(); } G.done = true; return; }
    if (g.state !== 'guard') return;
    const P = Player, dpv = Math.hypot(P.x - v.x, P.z - v.z);
    // the principal hurt, or a gun pointed their way: the guard draws and the principal runs
    const threat = v.dead || v.rag || v.hp < v.maxHp || (P.raised && Arsenal.cur !== 'fists' && dpv < 15);
    if (threat && !G.drew) {
      G.drew = true;
      g.arm('pistol', { acc: 1.1, dmg: 0.45, cover: 0.5 });
      g.hostile = true; g.aggro = 30; g.state = 'gunfight';
      if (!v.dead && !v.rag) { v.state = 'flee'; v.timer = rand(8, 12); v.flee.x = P.x; v.flee.z = P.z; v.panic = true; }
      Brain.bark(g, pick(['Get down!', 'Drop it! Now!', 'Go, go, go!']), 2, 'alarm');
      return;
    }
    // too close: step in between
    let tx, tz;
    if (dpv < 2.4 && !P.vehicle) {
      const ux = (P.x - v.x) / (dpv || 1), uz = (P.z - v.z) / (dpv || 1);
      tx = v.x + ux * 1.0; tz = v.z + uz * 1.0;
      if (Game.time - G.said > 9) { G.said = Game.time; g.faceT = 2; Brain.bark(g, pick(['Step back, please.', 'That\'s close enough.', 'Keep moving, sir.']), 2.2, 'angry'); }
    } else {
      // a step behind and to the side
      const fx = Math.sin(v.h), fz = Math.cos(v.h);
      tx = v.x - fx * 1.6 - fz * 0.55; tz = v.z - fz * 1.6 + fx * 0.55;
    }
    const dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz);
    if (d > 0.15) { const sp = Math.min(d * 1.8, d > 4 ? 3.2 : 1.6); g.x += dx / d * sp * dt; g.z += dz / d * sp * dt; g.wantH = d > 0.6 ? Math.atan2(dx, dz) : v.h; }
    else g.wantH = dpv < 6 ? Math.atan2(P.x - g.x, P.z - g.z) : v.h;
    // (the pair leaves the picture together)
    if (d2(v.x, v.z, P.x, P.z) > 180 * 180 && CityLife.hidden(v.x, v.z, 120)) { v.remove(); g.remove(); G.done = true; }
  },
};

// ---------- street musicians ----------
// the landmark tower's footprint (its first tier)
function towerFoot() { const b = City.bldg.find(b => b.name === 'Cobalt Tower'); return b ? b.tiers[0] : null; }
const BUSK_SPOTS = () => {
  const out = [], t = towerFoot();
  // (out on the plaza in front of the tower's south face, facing the street)
  if (t) out.push({ x: (t.x0 + t.x1) / 2 + 5, z: t.z1 + 4.5, h: 0 });
  for (const x of [300, 600]) out.push({ x, z: BEACH_Z0 - 5, h: 0 });
  // (just inside the park by the south gate, playing out toward the street)
  out.push({ x: PARK.cx + 4, z: PARK.z1 - 3.5, h: 0 });
  return out.filter(s => pointFree(s.x, s.z, 1.2) && !onRoad(s.x, s.z));
};
const Buskers = {
  spots: null, t: 0,
  update(dt) {
    if (!this.spots) this.spots = BUSK_SPOTS().map((s, i) => Object.assign(s, { i, p: null, crowd: [], case: null }));
    const h = Time.hour, on = h > 10 && h < 22.5 && Weather.rain < 0.15;
    for (const S of this.spots) {
      const dd = d2(S.x, S.z, Player.x, Player.z);
      if (S.p && (S.p.removed || S.p.dead)) { this.clear(S); continue; }
      if (S.p && (dd > 150 * 150 || !on) && CityLife.hidden(S.x, S.z, 35)) { this.clear(S); continue; }
      if (!S.p && on && dd < 120 * 120 && CityLife.hidden(S.x, S.z, 35) && CityLife.room()) this.start(S);
      if (S.p && S.p.state === 'busk') this.play(S, dt, dd);
    }
  },
  start(S) {
    const R = Math.random;
    S.p = Peds.spawnAt(S.x, S.z, { h: S.h, look: { wealth: 1, hat: R() < 0.4 ? 'cap' : false, glasses: R() < 0.3, carry: null, phone: false, noPhone: true }, state: 'busk', tag: 'busk', noMind: true });
    // an open guitar case on the ground for the money
    const gb = new GeoBuilder(), x = S.x + Math.sin(S.h) * 1.1, z = S.z + Math.cos(S.h) * 1.1, y = groundHeight(x, z);
    gb.box(x - 0.2, x + 0.2, y, y + 0.1, z - 0.5, z + 0.5, C('#141416')); gb.box(x - 0.17, x + 0.17, y + 0.1, y + 0.11, z - 0.47, z + 0.47, C('#7a1a24'));
    S.case = new THREE.Mesh(gb.build(), Camps.mat || (Camps.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })));
    S.case.rotation.y = 0; scene.add(S.case);
    S.guitar = Instruments.add(S.p);
    S.crowd = []; S.beat = 0; S.crowdT = 4;
  },
  clear(S) {
    if (S.p && !S.p.removed && !S.p.dead) S.p.remove();
    for (const q of S.crowd) if (!q.removed && q.listen) { q.listen = null; if (q.state === 'stand' || q.state === 'goto') q.attachToRing(); }
    if (S.case) scene.remove(S.case);
    if (S.guitar) Instruments.drop(S.guitar);
    S.p = null; S.crowd = []; S.case = null; S.guitar = null;
  },
  play(S, dt, dd) {
    // the song (only heard close by), and now and then someone stops to listen
    if (dd < 40 * 40) Audio.busk(S, dt, 1 - Math.sqrt(dd) / 40);
    S.crowd = S.crowd.filter(q => !q.removed && q.listen && q.listen.S === S);
    if ((S.crowdT -= dt) <= 0) {
      S.crowdT = rand(5, 12);
      if (S.crowd.length < 3) {
        let best = null, bd = 25 * 25;
        for (const q of Peds.list) { if (q.state !== 'walk' || q.tag || q.cop || q.partner || q.jogger || q.group || (q.mind && Brain.on)) continue; const d = d2(q.x, q.z, S.x, S.z); if (d < bd) { bd = d; best = q; } }
        if (best) {
          const a = S.h + rand(-0.9, 0.9), r = rand(2.6, 3.6);
          best.state = 'goto'; best.target = { x: S.x + Math.sin(a) * r, z: S.z + Math.cos(a) * r, then: 'stand' };
          best.standH = a + Math.PI; best.listen = { S, until: Game.time + rand(15, 40) };
          S.crowd.push(best);
        }
      }
    }
    for (const q of Peds.list) {
      if (!q.listen || q.listen.S !== S) continue;
      if (q.state === 'stand' && Game.time > q.listen.until) {
        // a coin in the case on the way past
        if (Math.random() < 0.5) Brain.bark(q, pick(['Nice!', 'Love this song.', 'Keep it up!']), 1.8, 'calm');
        q.listen = null; q.attachToRing();
      }
    }
  },
};
// guitars, held across the body (an instanced pair of meshes, placed from the rigs like the umbrellas)
const Instruments = {
  list: [],
  add(p) {
    if (!this.geo) {
      const gb = new GeoBuilder(), wood = C('#8a4a1e'), dark = C('#1a1210'), pale = C('#d8c8a0');
      gb.box(-0.19, 0.19, -0.24, 0.2, -0.05, 0.05, wood); gb.box(-0.14, 0.14, 0.2, 0.32, -0.045, 0.045, wood);
      gb.box(-0.05, 0.05, -0.02, 0.06, 0.05, 0.052, dark);
      gb.box(-0.025, 0.025, 0.32, 0.92, -0.02, 0.02, dark); gb.box(-0.04, 0.04, 0.92, 1.06, -0.02, 0.02, pale);
      this.geo = gb.build();
      this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 });
    }
    const m = new THREE.Mesh(this.geo, this.mat); m.castShadow = true; scene.add(m);
    const I = { p, m }; this.list.push(I);
    p.anim.guitarW = 1;
    return I;
  },
  drop(I) { scene.remove(I.m); this.list = this.list.filter(q => q !== I); },
  update() {
    for (const I of this.list) {
      const p = I.p;
      if (p.removed) continue;
      // across the belly, the neck up to the left
      const J = p.rig.pts, px = J[J_PEL * 3], py = J[J_PEL * 3 + 1], pz = J[J_PEL * 3 + 2], fx = Math.sin(p.h), fz = Math.cos(p.h);
      I.m.position.set(px + fx * 0.2, py + 0.22 * p.rig.S, pz + fz * 0.2);
      I.m.rotation.set(0, p.h, 0); I.m.rotateZ(-1.1); I.m.rotateY(0.15);
    }
  },
};

// ---------- tourists ----------
// Two or three at a time near the sights (the tower, the jetty, the park), stopping to take pictures on their
// phones, then on to the next thing.
const Tourists = {
  t: 12, groups: [],
  sights() {
    const out = [];
    const t = towerFoot();
    // (on the plaza under the tower, the promenade by the jetty, the lawn inside the park's south gate)
    if (t) out.push({ x: (t.x0 + t.x1) / 2, z: t.z1 + 3.5, look: { x: (t.x0 + t.x1) / 2, z: (t.z0 + t.z1) / 2 } });
    out.push({ x: (JX0 + JX1) / 2, z: BEACH_Z0 - 4, look: { x: (JX0 + JX1) / 2, z: JETTY_END } });
    out.push({ x: PARK.cx, z: PARK.z1 - 6, look: { x: PARK.cx, z: PARK.cz } });
    // (and on the boulevard, in front of the Gilded Tide)
    if (typeof RES !== 'undefined' && RES.ropes) out.push({ x: 508, z: 951.4, look: { x: 520, z: 912 } });
    return out;
  },
  update(dt) {
    if ((this.t -= dt) > 0) return;
    this.t = rand(20, 40);
    const h = Time.hour;
    if (h < 9 || h > 19 || Weather.rain > 0.2 || !CityLife.room()) return;
    const S = this.sights().find(s => d2(s.x, s.z, Player.x, Player.z) < 110 * 110);
    if (!S) return;
    const n = Math.random() < 0.5 ? 2 : 3, a0 = rand(0, TAU);
    for (let k = 0; k < n; k++) {
      const a = a0 + rand(-0.5, 0.5), r = rand(1.5, 5), x = S.x + Math.cos(a) * r + k * 0.8, z = S.z + Math.sin(a) * r;
      if (!pointFree(x, z, 0.4) || onRoad(x, z) || !CityLife.hidden(x, z, 25)) continue;
      const R = Math.random;
      const p = Peds.spawnAt(x, z, { h: Math.atan2(S.look.x - x, S.look.z - z), look: { wealth: 1, hat: R() < 0.5 ? (R() < 0.5 ? 'sunhat' : 'cap') : false, backpack: R() < 0.6, glasses: R() < 0.5, phone: true, carry: null }, state: 'film', managed: true });
      p.filmAt = { x: S.look.x, z: S.look.z }; p.timer = rand(6, 14);
    }
  },
};

// ---------- the police learn ----------
// Every escape is remembered: by car or on foot, where it ended. Once a habit shows, the police plan for it (and
// word gets back to you): a driver gets roadblocks and spike strips sooner, someone who runs gets the dogs and
// the helicopter sooner, and wherever you usually lose them, they go and look first.
const PoliceMemory = {
  d() { return Save.d.copsKnow || (Save.d.copsKnow = { car: 0, foot: 0, water: 0, where: {}, told: {} }); },
  escaped() {
    const M = this.d(), P = Player, v = P.vehicle;
    if ((v && v.t.boat) || P.state === 'swim') M.water++; else if (v) M.car++; else M.foot++;
    const dn = districtAt(P.x, P.z);
    M.where[dn] = (M.where[dn] || 0) + 1;
    this.tell(M);
  },
  // a habit: at least three escapes, two in three the same way
  habit() {
    const M = this.d(), n = M.car + M.foot + M.water;
    if (n < 3) return null;
    if (M.car / n >= 0.66) return 'car';
    if (M.foot / n >= 0.66) return 'foot';
    return null;
  },
  haunt() {
    const M = this.d(); let best = null, bn = 2;
    for (const k in M.where) if (M.where[k] > bn) { bn = M.where[k]; best = k; }
    return best;
  },
  tell(M) {
    const h = this.habit(), w = this.haunt();
    if (h && !M.told[h]) {
      M.told[h] = true;
      HUD.toast(h === 'car' ? 'The police know you get away by car: roadblocks and spike strips come sooner now.' : 'The police know you get away on foot: dogs and the helicopter come sooner now.');
    }
    if (w && !M.told['w' + w]) {
      M.told['w' + w] = true;
      const name = (DIST[w] || DIST.O).name;
      HUD.toast(`The police know you like to lose them in ${name}`);
    }
  },
  // the adjustments (asked by Police); a story job's police stay as the job was set up
  blockLevel() { return this.habit() === 'car' && !storyBusy() ? 2 : 3; },
  heliLevel(base) { return this.habit() === 'foot' && !storyBusy() ? Math.max(1, base - 1) : base; },
  k9Chance(base) { return this.habit() === 'foot' && !storyBusy() ? base + 0.2 : base; },
};
