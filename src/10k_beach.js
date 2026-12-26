// ============================================================
// Beach and pool life. On a sunny day Sandline beach fills up: people lying out on towels under umbrellas, sitting
// up to look at the water, swimming and floating beyond the surf, a lifeguard up in each tower. The hotel pools
// have people doing lengths and others stretched out on the loungers; now and then someone is in a pool behind
// one of the big houses in Northridge. Busiest from late morning to late afternoon, empty at night. Gunfire or
// an explosion close by clears them out: swimmers head for the shore, everyone runs.
// Everything here is spawned near the player and cleared away behind them.
// ============================================================
POSES.sitSand = mkPose({ ground: 0, hipY: 0.13, bodyPitch: -0.32, sX: 0.12, nX: 0.18, lFl0: -1.45, lAb0: 0.12, kFl0: 0.25, fFl0: 0.5, lFl1: -1.2, lAb1: 0.05, kFl1: 1.25, fFl1: 0.35,
  aFl0: 0.55, aAb0: 0.25, aYw0: -0.2, eFl0: -0.05, aFl1: 0.55, aAb1: 0.25, aYw1: -0.2, eFl1: -0.05 });
// sunbathing on the back: arms out a little, one knee up
POSES.tan = mkPose({ ground: 0, hipY: 0.11, bodyPitch: -1.5708, aAb0: 0.55, aAb1: 0.5, aFl0: 0.1, aFl1: 0.05, eFl0: -0.2, eFl1: -0.3, nX: -0.05, nY: 0.2, kFl0: 0.05, kFl1: 0.85, lFl1: -0.6, lAb0: 0.08, lAb1: 0.05, fFl0: 0.6, fFl1: 0.2 });
// on the front, head on the folded arms
POSES.tanFront = mkPose({ ground: 0, hipY: 0.12, bodyPitch: 1.5708, aFl0: -2.6, aAb0: 0.55, aYw0: 0.5, eFl0: -2.2, aFl1: -2.6, aAb1: 0.55, aYw1: 0.5, eFl1: -2.2, nX: -0.15, nY: 0.9, lAb0: 0.08, lAb1: 0.1, fFl0: 1.3, fFl1: 1.25 });
// on a lounger: back raised, legs out
POSES.recline = mkPose({ ground: 0, hipY: 0.11, bodyPitch: -1.18, sX: -0.1, nX: 0.32, aAb0: 0.3, aAb1: 0.28, aFl0: 0.15, aFl1: 0.1, eFl0: -0.35, eFl1: -0.4, lFl0: -0.4, lFl1: -0.25, kFl0: 0.1, kFl1: 0.5, fFl0: 0.5, fFl1: 0.4 });
// the lifeguard: standing at the rail, arms folded or a hand shading the eyes
POSES.watch = mkPose({ aFl1: -2.0, aAb1: 0.35, aYw1: 0.85, eFl1: -2.3, wr1: -0.3, nX: 0.06 });

const SWIM_COLS = ['#d8263a', '#1f5fb8', '#f2c12e', '#1a1a1e', '#2a9a6a', '#e86a9a', '#f2efe6', '#6a3ab8', '#ff7a3a', '#1aa8c8', '#b8323a', '#2a3a6a'];
const TOWEL_COLS = ['#e84a5a', '#2a8ad8', '#f2c12e', '#2ab88a', '#f2efe6', '#e88a2a', '#8a4ad8', '#1aa8c8'];
// what people wear to swim: board shorts, a one-piece or a bikini, bare feet, sometimes sunglasses or a hat
function beachLook(R, fem, wealth = 1) {
  const pick = a => a[Math.floor(R() * a.length)];
  const col = pick(SWIM_COLS), bikini = fem && R() < 0.55;
  const l = {
    fem, wealth, seed: Math.floor(R() * 1e9), jacket: false, skirt: null, dress: false, hoodie: false, backpack: false, carry: null, phone: false, noPhone: true,
    shirt: col, pants: fem ? col : pick(SWIM_COLS), pattern: 0, collar: false, shoe: 'none',
    sleeve: -0.12, neck: fem ? 2.3 : 0.06, hemY: fem ? (bikini ? 1.3 : 0.9) : 1.85, topKind: 3, bottomKind: fem ? 3 : 1,
    shorts: !fem, pantLen: fem ? 0.04 : 0.34, looseShorts: !fem, glasses: R() < 0.35, hat: fem && R() < 0.15 ? 'sunhat' : false,
  };
  return fillLook(l);
}
// where the lifeguard towers stand along the sand
const BEACH_TOWERS = [150, 430, 700];
// how much of each kind of spot fills up at the busiest time of day
const BEACH_DENS = { sun: 0.62, wade: 0.8, swim: 0.75 };
const BEACH_NEAR = 135, BEACH_FAR = 165;
const Beach = {
  list: [], towers: [], spots: [], t: 0, alarmT: -99,
  init() {
    // the lifeguard towers on the sand: a hut on stilts, a ramp, a red rescue board, a flag
    const B = new PBRBuilder(), wood = _c('#d8c8a8'), blue = _c('#3a8ad8'), white = _c('#f2efe6'), red = _c('#d8263a'), rm = RM.paint;
    for (const x of BEACH_TOWERS) {
      const z = BEACH_Z0 + 6, y0 = groundHeight(x, z), py = y0 + 1.8;
      for (const [dx, dz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) B.box(x + dx - 0.08, x + dx + 0.08, y0, py, z + dz - 0.08, z + dz + 0.08, wood, rm);
      B.box(x - 1.6, x + 1.6, py, py + 0.12, z - 1.6, z + 1.6, wood, rm);
      B.box(x - 1.2, x + 1.2, py + 0.12, py + 2.1, z - 1.3, z + 0.4, blue, rm);
      B.box(x - 1.3, x + 1.3, py + 2.1, py + 2.3, z - 1.45, z + 0.55, white, rm);
      // the rail across the front of the platform
      B.box(x - 1.6, x + 1.6, py + 0.95, py + 1.02, z + 1.52, z + 1.6, white, rm);
      for (const dx of [-1.55, 0, 1.55]) B.box(x + dx - 0.03, x + dx + 0.03, py, py + 1, z + 1.52, z + 1.6, white, rm);
      // the ramp down to the sand, and a rescue board leaning on the stilts
      B.quad([x + 1.6, py + 0.12, z - 0.6], [x + 1.6, py + 0.12, z + 0.6], [x + 4.4, y0 + 0.05, z + 0.6], [x + 4.4, y0 + 0.05, z - 0.6], wood, rm);
      B.box(x - 1.9, x - 1.75, y0, y0 + 2.4, z + 0.2, z + 0.75, red, rm);
      B.box(x - 0.02, x + 0.02, py + 2.3, py + 4.1, z - 1.2, z - 1.16, white, RM.metal);
      B.box(x + 0.02, x + 0.9, py + 3.5, py + 4.05, z - 1.2, z - 1.17, red, rm);
      this.towers.push({ x, z: z + 0.9, y: py + 0.12 });
    }
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'beach' }));
    m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // towels and umbrellas share a few geometries and materials
    this.towelGeo = new THREE.PlaneGeometry(0.95, 1.9).rotateX(-Math.PI / 2);
    this.towelMats = TOWEL_COLS.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }));
    this.poleGeo = new THREE.CylinderGeometry(0.025, 0.025, 2.3, 6).translate(0, 1.15, 0);
    this.canopyGeo = new THREE.ConeGeometry(1.25, 0.45, 10, 1, true).translate(0, 2.15, 0);
    this.poleMat = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.5, metalness: 0.3 });
    this.canopyMats = ['#e84a5a', '#f2efe6', '#2a8ad8', '#f2c12e', '#2ab88a'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide }));
    this.layout();
  },
  // The beach is laid out once, the same every day: a towel spot every few metres along the sand (a group of one to
  // three, maybe an umbrella, and how early in the day they turn up), people standing in the shallows here and
  // there, and swimmers further out. The spots near you are filled with people, so the same family is still under
  // the same umbrella when you walk back past them.
  layout() {
    const r = (i, k) => (brainHash(i * 131 + k * 7919 + 17) % 10007) / 10007;
    let x = -44, i = 0;
    for (;;) {
      i++;
      x += 3.4 + r(i, 1) * 6.2;
      if (x > JX0 - 22) break;
      if (this.towers.some(T => Math.abs(T.x - x) < 6.5)) continue;
      // (not under the pier's way on, and nobody wading under its deck)
      const underAp = x > PIER.ap.x0 - 3 && x < PIER.ap.x1 + 3, byDeck = x > PIER.d.x0 - 4 && x < PIER.d.x1 + 4;
      if (underAp) continue;
      // (V69: nobody's towel on the volleyball court, or in front of the jet ski hut)
      if (typeof VB !== 'undefined' && Math.abs(x - VB.x) < VB.hl + 3.5) continue;
      if (typeof BEACHDAY !== 'undefined' && Math.abs(x - BEACHDAY.hut.x) < 12) continue;
      // (V71: nor on the drop zone, from the tent to past the target)
      if (typeof SKY !== 'undefined' && x > SKY.hut.x - 8 && x < SKY.target.x + SKY.target.r + 16) continue;
      if (typeof BUNGEE !== 'undefined' && Math.abs(x - BUNGEE.x) < 12) continue;
      // (V76: nor under the zip line's deck, or on the driving range)
      if (typeof ZIP !== 'undefined' && x > ZIP.x1 - 6 && x < ZIP.x1 + 12) continue;
      if (typeof YOGA !== 'undefined' && Math.abs(x - YOGA.x) < 9) continue;
      if (typeof HORSE !== 'undefined' && Math.abs(x - HORSE.x) < 18) continue;
      if (typeof PARASAIL !== 'undefined' && Math.abs(x - PARASAIL.x - 1) < 6) continue;
      if (typeof WEDDING !== 'undefined' && Math.abs(x - WEDDING.x) < 9) continue;
      if (typeof SURFING !== 'undefined' && Math.abs(x - SURFING.shack.x) < 8) continue;
      if (typeof GOLF !== 'undefined' && x > GOLF.x - 10 && x < GOLF.x + GOLF.mats * GOLF.gap + 4) continue;
      if (typeof QUADS !== 'undefined' && Math.abs(x - QUADS.beach.x) < 10) continue;
      const g = r(i, 2);
      this.spots.push({ kind: 'sun', x, z: lerp(BEACH_Z0 + 2.6, SHORE_Z - 3.8, r(i, 3)), n: g < 0.36 ? 1 : g < 0.84 ? 2 : 3, umb: r(i, 4) < 0.55, at: r(i, 5), seed: i, people: [] });
      if (r(i, 6) < 0.13 && !byDeck) this.spots.push({ kind: 'wade', x: x + r(i, 7) * 4, z: SHORE_Z + 4.5 + r(i, 8) * 6, n: r(i, 9) < 0.5 ? 2 : 1, at: r(i, 10), seed: i + 5000, people: [] });
      // (the swimmers keep clear of the boats moored at the east end)
      if (r(i, 11) < 0.2 && x < 600) this.spots.push({ kind: 'swim', x: x + r(i, 12) * 5, z: SHORE_Z + 18 + r(i, 13) * 32, n: r(i, 14) < 0.25 ? 2 : 1, at: r(i, 15), seed: i + 9000, people: [] });
    }
  },
  // how busy the water is, by the hour
  dayK() {
    const h = Time.hour;
    // (nobody stays out on the sand in the rain, and fewer come on a grey day)
    const wx = (1 - clamp(Weather.rain * 4, 0, 1)) * (1 - 0.6 * Weather.over);
    return (h < 8 || h > 20 ? 0 : h < 11 ? smooth01((h - 8) / 3) : h < 16.5 ? 1 : smooth01((20 - h) / 3.5) * 0.9) * wx;
  },
  near(B) { return d2(B.x, B.z, Player.x, Player.z); },
  // someone done with the beach: away they go (or, out of sight, just gone)
  release(B) {
    const p = B.p;
    if (!p.removed && !p.dead && !p.rag) {
      if (this.near(p) > 60 * 60 || p.state === 'bathe') p.remove();
      // (still in view and on their feet: an ordinary passer-by from here on)
      else { p.tag = null; p.bather = null; }
    }
    this.dropProps(B);
  },
  update(dt) {
    if (!this.towelGeo) this.init();
    this.t += dt;
    // clear away whoever has gone, and anyone far behind us
    for (let i = this.list.length - 1; i >= 0; i--) {
      const B = this.list[i], p = B.p;
      const gone = p.removed || p.dead || p.rag || (p.state !== 'bathe' && p.state !== 'getup' && p.state !== 'flee' && p.state !== 'goto');
      if (gone || this.near(p) > BEACH_FAR * BEACH_FAR || (p.state === 'flee' && this.near(p) > 90 * 90)) {
        this.release(B);
        this.list.splice(i, 1);
        if (B.spot) B.spot.people = B.spot.people.filter(q => q !== B);
      }
    }
    if ((this.spawnT = (this.spawnT || 0) - dt) > 0) return;
    this.spawnT = 0.3;
    const k = this.dayK(), calm = Game.time - this.alarmT > 90;
    const px = Player.x, pz = Player.z;
    // the beach: fill the spots around us (a couple at a time), empty the ones left behind
    if (pz > SEA_Z - 120 && px > -150 && px < JX0 + 120) {
      let budget = 2;
      for (const S of this.spots) {
        const dd = d2(S.x, S.z, px, pz), want = S.at < k * BEACH_DENS[S.kind];
        if (S.on) {
          // left far behind: gone at once (out of sight)
          if (dd > BEACH_FAR * BEACH_FAR) this.empty(S);
          // packing up: the towels go a moment after they get up
          else if (S.leaving) {
            if (S.props.length && Game.time - S.leaveAt > 2.5) this.dropSpot(S);
            if (!S.people.length) { this.dropSpot(S); S.on = S.leaving = false; }
          }
          // the day's over for them
          else if (!want) this.leave(S);
          // everyone's gone (in the water and out again, or run off): it stays empty until we've been away
          else if (!S.people.length) { this.dropSpot(S); S.on = false; S.cleared = true; }
          continue;
        }
        if (S.cleared) { if (dd > BEACH_FAR * BEACH_FAR) S.cleared = false; continue; }
        // (turning up while we're here: they walk down from the street and lay their towels out)
        if (want && calm && budget > 0 && dd < BEACH_NEAR * BEACH_NEAR && Humans.free.length > 16) { this.fill(S, this.hereT > 5 && dd < 70 * 70 && S.kind !== 'swim'); budget--; }
      }
      this.hereT = (this.hereT || 0) + 0.3;
      for (const T of this.towers) if (!T.guard && Time.hour > 8.5 && Time.hour < 19.5 && calm && d2(T.x, T.z, px, pz) < BEACH_NEAR * BEACH_NEAR) this.spawnGuard(T);
    } else {
      this.hereT = 0;
      if (this.spots.some(S => S.on)) for (const S of this.spots) if (S.on) this.empty(S);
    }
    // the pools
    for (const pl of City.pools) {
      const cx = (pl.x0 + pl.x1) / 2, cz = (pl.z0 + pl.z1) / 2, dd = d2(cx, cz, px, pz);
      if (dd > 95 * 95) continue;
      const hotel = pl.loungers && pl.loungers.length, n = this.list.filter(B => B.pool === pl).length;
      const want = calm ? (hotel ? Math.round(5 * k) : (brainHash(cx * 7 + cz) % 10 < 4 ? Math.round(1.4 * k) : 0)) : 0;
      if (n >= want) continue;
      // (not right where the player is looking, not on top of them)
      if (dd < 8 * 8) continue;
      if (hotel && Math.random() < 0.55) this.spawnLounger(pl); else this.spawnLaps(pl);
      break;
    }
  },
  // the people of one spot: towels down, the umbrella up (walkIn: they come down the beach to it first, and the
  // towels go down when they get there)
  fill(S, walkIn = false) {
    const R = mulberry32(S.seed * 7919 + Math.floor(Brain.now() / 24) * 104729 + 11);
    S.on = true; S.leaving = false; S.people = []; S.props = []; S.hidden = walkIn;
    if (S.kind === 'sun') {
      const jit = (R() - 0.5) * 0.7;
      if (S.umb) {
        const umb = new THREE.Group();
        umb.add(new THREE.Mesh(this.poleGeo, this.poleMat), new THREE.Mesh(this.canopyGeo, this.canopyMats[Math.floor(R() * this.canopyMats.length)]));
        umb.position.set(S.x + 0.9, groundHeight(S.x + 0.9, S.z), S.z - 0.6); umb.rotation.z = (R() - 0.5) * 0.24;
        umb.children.forEach(c => { c.castShadow = true; });
        if (!walkIn) scene.add(umb);
        S.props.push(umb);
      }
      for (let i = 0; i < S.n; i++) {
        const tx = S.x + i * 1.15, tz = S.z + (R() - 0.5) * 0.3;
        const towel = new THREE.Mesh(this.towelGeo, this.towelMats[Math.floor(R() * this.towelMats.length)]);
        towel.position.set(tx, groundHeight(tx, tz) + 0.02, tz); towel.rotation.y = jit; towel.receiveShadow = true;
        if (!walkIn) scene.add(towel);
        S.props.push(towel);
        const look = beachLook(R, R() < 0.5, 1), q = R();
        const pose = q < 0.42 ? 'tan' : q < 0.68 ? 'tanFront' : 'sitSand';
        // along the towel, head toward the town and feet toward the water (sitting up, looking out to sea)
        this.arrive(tx, tz - (pose === 'sitSand' ? 0.45 : 0), (pose === 'tanFront' ? Math.PI : 0) + jit, look, 'sun', { pose, spot: S }, walkIn);
      }
    } else if (S.kind === 'wade') {
      for (let i = 0; i < S.n; i++) {
        const x = S.x + i * 0.9, z = S.z + (R() - 0.5) * 0.8;
        this.arrive(x, z, (R() - 0.5) * 0.8 + (S.n > 1 ? (i ? -0.7 : 0.7) : 0), beachLook(R, R() < 0.5, 1), 'wade', { spot: S, home: { x, z } }, walkIn);
      }
    } else {
      for (let i = 0; i < S.n; i++) {
        const x = S.x + i * 1.4, z = S.z;
        this.make(x, z, R() * TAU, beachLook(R, R() < 0.45, 1), 'swim', { spot: S, home: { x, z }, sea: true, speed: 0.5 + R() * 0.6 });
      }
    }
    if (!S.people.length) { this.dropSpot(S); S.on = false; }
  },
  // someone for a spot: there already, or walking down to it from the street
  arrive(x, z, h, look, kind, extra, walkIn) {
    if (!walkIn) return this.make(x, z, h, look, kind, extra);
    const B = this.make(x + rand(-4, 4), BEACH_Z0 - 7, Math.PI, look, kind, extra);
    if (!B) return null;
    B.h0 = h; B.p.state = 'goto'; B.p.target = { x, z, then: 'bathe' };
    return B;
  },
  // the first of them has got there: out come the towels
  showSpot(S) {
    if (!S.hidden) return;
    S.hidden = false;
    for (const o of S.props) scene.add(o);
  },
  dropSpot(S) {
    for (const o of S.props || []) scene.remove(o);
    S.props = [];
  },
  // gone, all at once (only ever out of sight)
  empty(S) {
    for (const B of S.people) { const i = this.list.indexOf(B); if (i >= 0) this.list.splice(i, 1); this.release(B); }
    S.people = []; this.dropSpot(S); S.on = false; S.leaving = false;
  },
  // the end of their day at the beach: up off the towels and away up the sand (the towels go with them)
  leave(S) {
    S.leaving = true; S.leaveAt = Game.time;
    for (const B of S.people) {
      const p = B.p;
      if (p.state !== 'bathe') continue;
      if (B.kind === 'swim') { B.done = true; continue; }
      const out = { x: p.x + rand(-6, 6), z: BEACH_Z0 - 9, then: 'remove' };
      p.anim.over = null; p.anim.overW = 0; p.fixY = undefined;
      if (B.kind === 'sun' && B.pose !== 'sitSand') { p.anim.playClip(B.pose === 'tanFront' ? 'getupFront' : 'getupBack'); p.state = 'getup'; p.afterGetup = out; }
      else { p.state = 'goto'; p.target = out; }
    }
  },
  make(x, z, h, look, kind, extra) {
    const p = Peds.spawnAt(x, z, { h, look, tag: 'beach', state: 'bathe', noMind: true });
    if (p.slot < 0) { p.remove(); return null; }
    const B = Object.assign({ p, kind, t: rand(0, 20) }, extra || {});
    p.bather = B;
    this.list.push(B);
    if (B.spot) B.spot.people.push(B);
    return B;
  },
  spawnGuard(T) {
    const R = Math.random;
    const look = beachLook(R, R() < 0.35, 1);
    look.shirt = '#d8263a'; look.pants = '#d8263a'; look.glasses = true;
    if (!look.fem) look.hemY = 1.85;
    const B = this.make(T.x, T.z, 0, fillLook(look), 'guard', { tower: T });
    if (B) T.guard = B;
  },
  // on a lounger beside a hotel pool
  spawnLounger(pl) {
    const free = pl.loungers.filter(L => !L.taken);
    if (!free.length) return;
    const L = pick(free), R = Math.random, pose = R() < 0.7 ? 'recline' : 'tanFront';
    const B = this.make(L.x, L.z, pose === 'tanFront' ? L.h + Math.PI : L.h, beachLook(R, R() < 0.5, 2), 'sun', { pool: pl, lounger: L, pose, liftY: 0.38 });
    if (B) L.taken = true;
  },
  // doing lengths of a pool
  spawnLaps(pl) {
    const R = Math.random, L = pl.long === 'x';
    const lane = rand(0.25, 0.75);
    const x = L ? lerp(pl.x0 + 1, pl.x1 - 1, R()) : lerp(pl.x0, pl.x1, lane), z = L ? lerp(pl.z0, pl.z1, lane) : lerp(pl.z0 + 1, pl.z1 - 1, R());
    this.make(x, z, L ? Math.PI / 2 : 0, beachLook(R, R() < 0.5, 2), 'lap', { pool: pl, dir: R() < 0.5 ? 1 : -1, speed: rand(0.8, 1.4), crawl: R() < 0.5 });
  },
  dropProps(B) {
    if (B.towel) scene.remove(B.towel);
    if (B.umb) scene.remove(B.umb);
    if (B.lounger) B.lounger.taken = false;
    if (B.tower && B.tower.guard === B) B.tower.guard = null;
    B.towel = B.umb = null;
  },
  // gunfire or a blast: everyone close by goes, and further off, most of them
  heard(kind, x, z) {
    if (kind !== 'gunshot' && kind !== 'explosion' && kind !== 'marksman') return;
    let any = false;
    for (const B of this.list) {
      const p = B.p, dd = d2(p.x, p.z, x, z);
      if (dd > 140 * 140 || (dd > 70 * 70 && Math.random() < 0.35)) continue;
      // (on their way down to the sand: they turn round and hurry back up to the street)
      if (p.state === 'goto' && p.target && p.target.then === 'bathe') { p.target = { x: p.x + rand(-5, 5), z: BEACH_Z0 - 9, then: 'remove', run: true }; if (B.spot) B.spot.leaving = true; any = true; continue; }
      if (p.state !== 'bathe') continue;
      B.scared = true; any = true;
    }
    if (any) this.alarmT = Game.time;
  },
  // what each of them does, from Ped.update
  ai(p, dt) {
    const B = p.bather, a = p.anim, S = p.rig.S;
    if (!B) { p.state = 'idle'; return; }
    B.t += dt;
    if (B.spot && B.spot.hidden) this.showSpot(B.spot);
    if (B.kind === 'sun') {
      p.fixY = groundHeight(p.x, p.z) + (B.liftY || 0);
      a.over = POSES[B.pose]; a.overW = damp(a.overW || 0, 1, 4, dt);
      p.wantH = B.h0 !== undefined ? B.h0 : p.h;
      if (B.scared) {
        // up and away: off the towel (or straight up, if they were sitting) and run for the street
        a.overW = 0; a.over = null; p.fixY = undefined;
        if (B.pose === 'sitSand') { p.state = 'flee'; p.timer = rand(6, 10); p.flee.x = p.x; p.flee.z = p.z + 12; return; }
        p.anim.playClip(B.pose === 'tanFront' ? 'getupFront' : 'getupBack');
        p.state = 'getup'; p.flee.x = p.x; p.flee.z = p.z - 30;
        return;
      }
      return;
    }
    if (B.kind === 'wade') {
      // standing in the shallows, looking out to sea; now and then a few steps along the water's edge
      p.fixY = undefined;
      if (B.faceH === undefined) B.faceH = B.h0 !== undefined ? B.h0 : p.h;
      if (B.scared) { p.state = 'flee'; p.timer = rand(6, 10); p.flee.x = p.x; p.flee.z = p.z + 20; return; }
      if ((B.moveT = (B.moveT === undefined ? rand(4, 14) : B.moveT) - dt) <= 0) { B.moveT = rand(9, 22); B.to = { x: B.home.x + rand(-5, 5), z: B.home.z + rand(-1.5, 1.5) }; }
      if (B.to) {
        const dx = B.to.x - p.x, dz = B.to.z - p.z, dd = Math.hypot(dx, dz);
        if (dd < 0.15) B.to = null;
        else { p.x += dx / dd * Math.min(dd, 0.85 * dt); p.z += dz / dd * Math.min(dd, 0.85 * dt); p.wantH = Math.atan2(dx, dz); }
      } else p.wantH = B.faceH;
      return;
    }
    if (B.kind === 'guard') {
      p.fixY = B.tower.y;
      a.over = POSES.watch; a.overW = damp(a.overW || 0, Math.sin(B.t * 0.1) > -0.3 ? 1 : 0, 2, dt);
      // looking along the water, side to side
      p.wantH = Math.sin(B.t * 0.15) * 0.8;
      if (B.scared) { p.fixY = undefined; a.overW = 0; p.state = 'flee'; p.timer = rand(6, 10); p.flee.x = p.x; p.flee.z = p.z + 10; }
      return;
    }
    // in the water: the sea, or a pool
    const ws = waterSurfaceAt(p.x, p.z);
    if (ws < -50) { p.fixY = undefined; a.swim = 0; p.state = 'idle'; p.timer = 3; return; }
    let sp = B.speed, h = p.h;
    if (B.kind === 'lap') {
      const pl = B.pool, L = pl.long === 'x';
      // up and down the pool, turning at each end
      const at = L ? p.x : p.z, a0 = (L ? pl.x0 : pl.z0) + 0.9, a1 = (L ? pl.x1 : pl.z1) - 0.9;
      if (at > a1) B.dir = -1; else if (at < a0) B.dir = 1;
      h = L ? (B.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (B.dir > 0 ? 0 : Math.PI);
      // a rest at the wall now and then
      if ((B.restT = (B.restT || 0) - dt) > 0) sp = 0;
      else if ((at > a1 - 0.05 || at < a0 + 0.05) && Math.random() < dt * 0.4) B.restT = rand(3, 8);
    } else {
      // out in the sea: drift about near where they went in; scared, straight for the beach
      // (scared, or the end of the day: straight for the beach)
      if (B.scared || B.done) { h = Math.PI; sp = B.scared ? 1.6 : 0.9; }
      else {
        B.turnT = (B.turnT || 0) - dt;
        if (B.turnT <= 0) { B.turnT = rand(4, 12); B.wantH = d2(p.x, p.z, B.home.x, B.home.z) > 14 * 14 ? Math.atan2(B.home.x - p.x, B.home.z - p.z) : rand(0, TAU); B.float = Math.random() < 0.3; }
        h = B.wantH === undefined ? h : B.wantH;
        if (B.float) sp = 0;
      }
      if (ws - groundHeight(p.x, p.z) < 1.0 * S) {
        // in the shallows: stand up and walk out (or run, if scared)
        p.fixY = undefined; a.swim = 0; a.swimUnder = 0;
        if (B.scared) { p.state = 'flee'; p.timer = rand(6, 10); p.flee.x = p.x; p.flee.z = p.z + 20; }
        else { p.state = 'goto'; p.target = { x: p.x + rand(-5, 5), z: BEACH_Z0 + 3, then: 'remove' }; }
        return;
      }
    }
    p.h = dampAngle(p.h, h, 2.5, dt); p.wantH = p.h;
    p.x += Math.sin(p.h) * sp * dt; p.z += Math.cos(p.h) * sp * dt;
    if (B.pool) { const pl = B.pool; p.x = clamp(p.x, pl.x0 + 0.45, pl.x1 - 0.45); p.z = clamp(p.z, pl.z0 + 0.45, pl.z1 - 0.45); }
    a.swim = damp(a.swim || 0, 1, 5, dt);
    a.swimSp = sp; a.swimFast = B.kind === 'lap' && B.crawl ? 1 : 0; a.swimUnder = 0;
    const flat = smooth01(sp / 1.1);
    p.fixY = ws - lerp(SWIM.tread, SWIM.flat, flat) * S - 0.96 * S + (B.sea ? Math.sin(Game.time * 0.9 + p.x * 0.05) * 0.1 : 0);
    if (sp > 0.4 && Math.random() < dt * 1.5 && d2(p.x, p.z, camera.position.x, camera.position.z) < 50 * 50) FX.spray(p.x + Math.sin(p.h) * 0.6, ws, p.z + Math.cos(p.h) * 0.6, 0.3);
  },
};
