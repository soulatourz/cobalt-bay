// ============================================================
// V161: the Palm Key Causeway. A two-lane bridge two kilometres out over the open sea from the south coast road to
// Palm Key: off the coast road at i = 20 (between the Bay Loop's piers), up a ramp over the quay and out on single
// columns six metres over the water, south for 800 m, round a long curve (250 m radius) to the west, and west along
// the island's latitude to its east beach, down an embankment onto a turning circle with parking cut into the
// hillside. A lane each way, a double yellow down the middle; the deck is the Decks system's (02v_highway.js), drawn
// by HighwayArt (04v_highway.js, kind 'causeway'). Its own traffic: cars out to the island, round the turning circle
// and back, handed to the streets' driving at the coast road (Causeway.drive). The sea under it is real water now
// (03_collision.js: south of the south coast's quay, deep water instead of the quay's floor).
// ============================================================
const CW = {
  x: 20 * P,                  // the cross street it leaves the coast road from (1600)
  z0: H + HR,                 // where it leaves: the coast road's south edge (1927)
  up: 105,                    // the ramp's length, up to the deck
  zS: 2750, r: 250,           // the north leg's end, the curve's radius
  zW: 3000,                   // the west leg, along Palm Key's middle
  xDown: 700,                 // where the west leg starts down to the island
  top: 6, w: 13, lane: 1.9, edge: 3.95,
  v: 24, ready: false, run: null, S: [], N: [], loop: [], ends: null, signs: [],
};
CW.cx = CW.x - CW.r; CW.cz = CW.zS;
// whether (x, z) is on or by the causeway (m metres either side)
function cwNear(x, z, m = 0) {
  const hw = CW.w / 2 + m;
  if (Math.abs(x - CW.x) < hw && z > CW.z0 - m && z < CW.zS) return true;
  if (x >= CW.cx && z >= CW.cz && Math.abs(Math.hypot(x - CW.cx, z - CW.cz) - CW.r) < hw) return true;
  return Math.abs(z - CW.zW) < hw && x < CW.cx && x > PK.pad.x1 - m;
}
// the road's height along the centre line: up the ramp from the street, level out over the water, down to the pad
function cwY(x, z) {
  if (z < CW.z0 + CW.up && Math.abs(x - CW.x) < 20) return CW.top * clamp((z - CW.z0) / CW.up, 0, 1);
  // (V165: down across Pelican Key)
  const K = PELICAN.road;
  if (Math.abs(x - CW.x) < 20 && z > K.z0 - 76 && z < K.z1 + 76) return z < K.z0 ? lerp(CW.top, PELICAN.y, (z - (K.z0 - 76)) / 76) : z > K.z1 ? lerp(PELICAN.y, CW.top, (z - K.z1) / 76) : PELICAN.y;
  if (x < CW.xDown && Math.abs(z - CW.zW) < 20) return lerp(PK.pad.y, CW.top, clamp((x - PK.pad.x1) / (CW.xDown - PK.pad.x1), 0, 1));
  return CW.top;
}
// a single column under the middle, its cap across the deck in three short boxes (square to the map: on the curve,
// none sticks far out of it)
function cwPier(x, z, ax, az, top, id) {
  const caps = [], half = CW.w / 2 - 1.5;
  for (let k = -1; k <= 1; k++) {
    const cx = x + ax * k * (half + 1) * 2 / 3, cz = z + az * k * (half + 1) * 2 / 3, e = (half + 1) / 3 + DECK.capW / 2;
    caps.push({ x0: cx - Math.abs(ax) * e - 0.35, x1: cx + Math.abs(ax) * e + 0.35, z0: cz - Math.abs(az) * e - 0.35, z1: cz + Math.abs(az) * e + 0.35 });
  }
  Decks.piers.push({ x, z, top, ax, az, half: 0, r: 0.55, capH: 0.7, caps, piece: id });
  const c = { x, z, r: 0.55, h: top, kind: 'solid', ref: null }; City.circles.push(c); Decks.pierCircles.add(c);
  for (const b of caps) City.boxes.push(Object.assign({}, b, { h: top, y0: top - 0.7, kind: 'deck', deck: id }));
}

const Causeway = {
  // ---------- at boot, with the freeway (Highway.layout), before the static collision is indexed ----------
  layout() {
    const hw = CW.w / 2, o = { kind: 'causeway', pier: 'single', pierOk: (x, z) => z > QUAY_S2 + 6 };
    const run = CW.run = Highway.newRun('causeway', hw);
    const zU = CW.z0 + CW.up, pd = PK.pad;
    // the north leg: up off the coast road over the quay, then out over the water; down onto Pelican Key and across
    // it at ground level (02vd_pelican.js), and up again
    const K = PELICAN.road, dn = 76;
    Highway.piece(CW.x, CW.z0, CW.x, zU, 0, CW.top, hw, run, o);
    Highway.piece(CW.x, zU, CW.x, K.z0 - dn, CW.top, CW.top, hw, run, o);
    Highway.piece(CW.x, K.z0 - dn, CW.x, K.z0, CW.top, PELICAN.y, hw, run, o);
    Highway.piece(CW.x, K.z1, CW.x, K.z1 + dn, PELICAN.y, CW.top, hw, run, o);
    Highway.piece(CW.x, K.z1 + dn, CW.x, CW.zS, CW.top, CW.top, hw, run, o);
    // the curve round to the west, in four pieces (each its own run of boxes), on columns about 27 m apart
    const arcs = 4;
    for (let k = 0; k < arcs; k++) {
      const t0 = Math.PI / 2 * k / arcs, t1 = Math.PI / 2 * (k + 1) / arcs, p = Highway.arcPiece(CW.cx, CW.cz, CW.r, t0, t1, CW.top, hw, run, { kind: 'causeway' });
      const n = Math.max(1, Math.round(CW.r * (t1 - t0) / DECK.pierEvery));
      for (let m = 0; m < n; m++) { const t = t0 + (t1 - t0) * (m + 0.5) / n, ax = Math.cos(t), az = Math.sin(t); cwPier(CW.cx + ax * CW.r, CW.cz + az * CW.r, ax, az, CW.top - p.thick, p.id); }
    }
    // the west leg, out along the island's middle, and down an embankment onto the turning circle
    Highway.piece(CW.cx, CW.zW, CW.xDown, CW.zW, CW.top, CW.top, hw, run, o);
    Highway.piece(CW.xDown, CW.zW, pd.x1, CW.zW, CW.top, pd.y, hw, run, o);
    // the south quay's wall stands aside for it (the ramp's fill and its parapets keep you on it)
    const i = City.boxes.findIndex(b => b.kind === 'wall' && b.z0 === QUAY_S2 && b.x0 < CW.x && b.x1 > CW.x);
    if (i >= 0) {
      const b = City.boxes[i];
      City.boxes.splice(i, 1, Object.assign({}, b, { x1: CW.x - hw }), Object.assign({}, b, { x0: CW.x + hw }));
    }
    this.lanes();
    CW.ready = true;
  },
  // ---------- the lanes its traffic follows: out to the island, round the turning circle, back ----------
  lanes() {
    // the centre line, a point every 4 m, with the way it runs
    const C = [], pd = PK.pad;
    for (let z = CW.z0; z < CW.zS; z += 4) C.push({ x: CW.x, z, fx: 0, fz: 1 });
    const na = Math.ceil(CW.r * Math.PI / 2 / 4);
    for (let k = 0; k < na; k++) { const t = Math.PI / 2 * k / na; C.push({ x: CW.cx + Math.cos(t) * CW.r, z: CW.cz + Math.sin(t) * CW.r, fx: -Math.sin(t), fz: Math.cos(t) }); }
    for (let x = CW.cx; x > pd.x1 + 0.5; x -= 4) C.push({ x, z: CW.zW, fx: -1, fz: 0 });
    C.push({ x: pd.x1, z: CW.zW, fx: -1, fz: 0 });
    CW.C = C;
    const at = (c, side) => { const x = c.x + -c.fz * CW.lane * side, z = c.z + c.fx * CW.lane * side; return { x, z, y: cwY(c.x, c.z), v: CW.v }; };
    // out (on the right of the way out) and back (on the right of the way back)
    CW.S = C.map(c => at(c, 1));
    CW.N = C.slice().reverse().map(c => at(c, -1));
    // (slow off the ramp's foot at the coast road, into the turn)
    for (let k = 0; k < 7; k++) { CW.N[CW.N.length - 1 - k].v = 7 + k * 1.5; CW.S[k].v = 9 + k * 2; }
    // the turning circle on the pad: off the way out to the north side, round a circle of 9 m, back along the south
    const cx = pd.x0 + 14, cz = CW.zW - 7.1, R = 9, L = [];
    L.push({ x: pd.x1 - 6, z: CW.zW - CW.lane - 1.5, y: pd.y, v: 7 });
    L.push({ x: cx + 5, z: cz - R + 1.2, y: pd.y, v: 6 });
    for (let k = 0; k <= 14; k++) { const a = -Math.PI / 2 - Math.PI * k / 14; L.push({ x: cx + Math.cos(a) * R, z: cz + Math.sin(a) * R, y: pd.y, v: 6 }); }
    L.push({ x: cx + 8, z: CW.zW + CW.lane, y: pd.y, v: 7 });
    CW.loop = L;
    for (let k = 0; k < 6; k++) { CW.S[CW.S.length - 1 - k].v = Math.min(CW.S[CW.S.length - 1 - k].v, 8 + k * 2); CW.N[k].v = Math.min(CW.N[k].v, 8 + k * 2); }
    // (where each lane's points are: for finding the nearest)
    CW.ends = { n: CW.N[CW.N.length - 1], s: CW.S[0] };
  },
  // the nearest lane point to (x, z): { lane: 'S' | 'N', i, d }
  nearest(x, z) {
    let best = { lane: null, i: 0, d: Infinity };
    for (const [nm, L] of [['S', CW.S], ['N', CW.N]]) for (let i = 0; i < L.length; i += 2) { const d = Math.hypot(L[i].x - x, L[i].z - z); if (d < best.d) best = { lane: nm, i, d }; }
    return best;
  },
  // the path from lane point i on: out to the island and back, or back to the city
  pathFrom(lane, i) { return lane === 'S' ? CW.S.slice(i).concat(CW.loop, CW.N) : CW.N.slice(i); },
  // ---------- the art beyond the deck: the signs, the turning circle's asphalt and its lines ----------
  init() {
    if (!CW.ready) return;
    const pd = PK.pad;
    // the turning circle and the parking: asphalt over the cut, white bays along its south side
    const B = new PBRBuilder(), road = _c('#55585c'), white = _c('#e8e8e2'), y = pd.y + 0.03, UP = [0, 1, 0];
    B.quadOut([pd.x0, y, pd.z0], [pd.x0, y, pd.z1], [pd.x1, y, pd.z1], [pd.x1, y, pd.z0], road, [0.9, 0], UP);
    for (let x = pd.x0 + 2; x <= pd.x1 - 4; x += 3) B.quadOut([x, y + 0.01, pd.z1 - 6], [x, y + 0.01, pd.z1 - 1], [x + 0.12, y + 0.01, pd.z1 - 1], [x + 0.12, y + 0.01, pd.z1 - 6], white, [0.6, 0], UP);
    B.quadOut([pd.x0 + 2, y + 0.01, pd.z1 - 6.12], [pd.x0 + 2, y + 0.01, pd.z1 - 6], [pd.x1 - 3.9, y + 0.01, pd.z1 - 6], [pd.x1 - 3.9, y + 0.01, pd.z1 - 6.12], white, [0.6, 0], UP);
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'cwPad' })); m.receiveShadow = true; scene.add(m);
    // lamp posts on the parapets every 64 m, either side in turn, an arm out over the road; lit with the city's
    const pole = new PBRBuilder(), head = new PBRBuilder(), cPole = _c('#9aa0a6'), hw = CW.w / 2;
    CW.C.forEach((c, k) => {
      if (k % 16 !== 8 || c.x < CW.xDown - 40 && Math.abs(c.z - CW.zW) < 20) return;
      const sd = (k >> 4) % 2 ? 1 : -1, rx = -c.fz * sd, rz = c.fx * sd, y = cwY(c.x, c.z);
      if (y < CW.top - 0.01) return;
      const px = c.x + rx * (hw - 0.25), pz = c.z + rz * (hw - 0.25), ex = c.x + rx * (hw - 2.6), ez = c.z + rz * (hw - 2.6);
      pole.cyl(px, pz, 0.12, 0.09, y + DECK.rail, y + 9.2, cPole, RM.metal, 8);
      pole.box(Math.min(px, ex) - 0.06, Math.max(px, ex) + 0.06, y + 9.0, y + 9.15, Math.min(pz, ez) - 0.06, Math.max(pz, ez) + 0.06, cPole, RM.metal);
      head.box(ex - 0.32, ex + 0.32, y + 8.8, y + 9.0, ez - 0.32, ez + 0.32, _c('#ffffff'), [1, 0]);
    });
    const pm = new THREE.Mesh(pole.build(), pbrMaterial({ key: 'cwPole' })); pm.castShadow = true; scene.add(pm);
    scene.add(new THREE.Mesh(head.build(), Mats.lampHead));
    // the signs: green at the coast road, Palm Key's welcome at the island end (the city's way home on its back)
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d'), F = '"Barlow Semi Condensed", Arial, sans-serif';
    const panel = (x0, y0, w, h, bg, fg) => { g.fillStyle = fg; g.fillRect(x0, y0, w, h); g.fillStyle = bg; g.fillRect(x0 + 8, y0 + 8, w - 16, h - 16); };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    panel(0, 0, 512, 256, '#1f6b3e', '#f2f2ea');
    g.fillStyle = '#f2f2ea'; g.font = `800 64px ${F}`; g.fillText('PALM KEY', 256, 78, 470); g.font = `600 34px ${F}`; g.fillText('CAUSEWAY  ·  2 km', 256, 140, 470);
    g.beginPath(); g.moveTo(256, 170); g.lineTo(226, 206); g.lineTo(246, 206); g.lineTo(246, 236); g.lineTo(266, 236); g.lineTo(266, 206); g.lineTo(286, 206); g.closePath(); g.fill();
    panel(512, 0, 512, 256, '#1aa8a0', '#f2efe6');
    g.fillStyle = '#f2efe6'; g.font = `600 36px ${F}`; g.fillText('WELCOME TO', 768, 70, 470); g.font = `800 76px ${F}`; g.fillText('PALM KEY', 768, 140, 470); g.font = `600 28px ${F}`; g.fillText('THE LODGE · THE BEACH · THE LAGOON', 768, 205, 470);
    panel(0, 256, 512, 256, '#1f6b3e', '#f2f2ea');
    g.fillStyle = '#f2f2ea'; g.font = `800 58px ${F}`; g.fillText('COBALT BAY', 256, 340, 470); g.font = `600 34px ${F}`; g.fillText('CITY  ·  2 km', 256, 410, 470);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0x555555, roughness: 0.6 });
    const face = (u0, v0, u1, v1, w, h) => { const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0); return new THREE.Mesh(geo, mat); };
    const postMat = new THREE.MeshStandardMaterial({ color: 0x8a8e92, metalness: 0.6, roughness: 0.45 });
    const sign = (x, z, h, faces) => {
      const gy = groundHeight(x, z), G = new THREE.Group();
      for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 8), postMat); post.position.set(s * 1.7, 2.2, -0.08); G.add(post); }
      for (const [fc, back] of faces) { if (back) { fc.rotation.y = Math.PI; fc.position.z = -0.12; } fc.position.y = 3.3; G.add(fc); }
      G.position.set(x, gy, z); G.rotation.y = h; scene.add(G); CW.signs.push(G);
    };
    // (a face's uvs: canvas y runs down, the texture's up)
    sign(CW.x + CW.w / 2 + 4, CW.z0 + 9, Math.PI, [[face(0, 0.5, 0.5, 1, 4.4, 2.2), false]]);
    sign(pd.x1 + 6, CW.zW - CW.w / 2 - 4, Math.PI / 2, [[face(0.5, 0.5, 1, 1, 4.4, 2.2), false], [face(0, 0, 0.5, 0.5, 4.4, 2.2), true]]);
  },
  // ---------- the traffic ----------
  // whether the player's out by it (its traffic, rather than the streets', starts round them)
  near() {
    if (!CW.ready) return false;
    const pv = Player.vehicle, x = pv ? pv.x : Player.x, z = pv ? pv.z : Player.z;
    return z > QUAY_S2 + 30 && cwNear(x, z, 220);
  },
  count() { let n = 0; for (const v of Vehicles.list) if (v.ai && v.ai.mode === 'cway' && !v.dead) n++; return n; },
  // a car on a lane 110 to 190 m ahead of or behind the player along it, not on the turning circle
  trySpawn() {
    if (this.count() >= 9 || (typeof Drags !== 'undefined' && Drags.race)) return false;
    const pv = Player.vehicle, px = pv ? pv.x : Player.x, pz = pv ? pv.z : Player.z;
    const q = this.nearest(px, pz), lane = Math.random() < 0.5 ? 'S' : 'N', L = lane === 'S' ? CW.S : CW.N;
    const qi = q.lane === lane ? q.i : L.length - 1 - q.i, i = qi + Math.round((Math.random() < 0.5 ? -1 : 1) * rand(110, 190) / 4);
    if (i < 8 || i > L.length - 10) return false;
    const p = L[i], nx = L[i + 1];
    const dist = Math.hypot(p.x - px, p.z - pz);
    if (dist < 95) return false;
    for (const o of Vehicles.list) if (d2(o.x, o.z, p.x, p.z) < 26 * 26 && Math.abs(o.y - p.y) < 3) return false;
    let type = Traffic.pickType('S');
    if (type === 'bus' || type === 'truck') type = 'sedan';
    const h = Math.atan2(nx.x - p.x, nx.z - p.z), v = Vehicles.spawn(type, p.x, p.z, h, { y: p.y });
    const sp = rand(17, 22); v.vx = Math.sin(h) * sp; v.vz = Math.cos(h) * sp;
    this.start(v, lane, i + 1);
    v.traffic = true;
    return true;
  },
  start(v, lane, i, old) {
    v.ai = { mode: 'cway', lane, path: this.pathFrom(lane, i), seg: 0, cruise: rand(20, 25.5), stuck: 0, rev: 0, honk: 0, wait: 0, panic: 0, off: 0, tx: v.x, tz: v.z,
      look: (old && old.look) || randomLook(), onDamaged: Freeway.onDamaged };
    v.driver = 'npc'; v.asleep = false;
    return v.ai;
  },
  drive(v, ai, dt) {
    if (v.dead) { v.throttle = 0; v.handbrake = true; return; }
    if (ai.hold > 0 || v.hideDriver) { ai.hold = Math.max(0, (ai.hold || 0) - dt); speedControl(v, 0); v.steer *= 0.9; return; }
    pathFollow(v, ai, 6 + Math.abs(v.fwd) * 0.45);
    // back at the coast road: the streets' driving takes over, left or right along it
    if (ai.seg >= ai.path.length - 3) {
      const n = [CW.x / P, H / P], nbs = nodeNeighbors(n[0], n[1]).filter(b => b[1] === n[1]), look = ai.look;
      if (nbs.length) { Traffic.makeTrafficAI(v, [n, pick(nbs)]); v.ai.look = look; } else { v.ai = { mode: 'idle', look }; }
      return;
    }
    // knocked off its lane: back onto the nearest one if it's still up there, else it gives up
    if (ai.off > 12) {
      const q = this.nearest(v.x, v.z), L = q.lane === 'S' ? CW.S : CW.N;
      if (q.d < 8 && Math.abs(L[q.i].y - v.y) < 2) { ai.path = this.pathFrom(q.lane, Math.min(L.length - 3, q.i + 2)); ai.seg = 0; ai.lane = q.lane; }
      else { v.ai = { mode: 'idle', look: ai.look }; return; }
    }
    ai.panic = Math.max(0, ai.panic - dt);
    if (ai.rev > 0) { ai.rev -= dt; v.throttle = -0.6; v.handbrake = false; v.steer = -steerToward(v, ai.tx, ai.tz).steer; return; }
    const st = steerToward(v, ai.tx, ai.tz, 2.0);
    v.steer = st.steer;
    let target = Math.min(Freeway.pathSpeed(ai, v, ai.panic > 0 ? 1.15 : 1), ai.cruise * (1 - 0.12 * Weather.wet));
    if (Math.abs(st.diff) > 0.6) target = Math.min(target, 7);
    const dl = Math.hypot(ai.tx - v.x, ai.tz - v.z) || 1, dx = (ai.tx - v.x) / dl, dz = (ai.tz - v.z) / dl;
    const ob = obstacleAhead(v, dx, dz, 10 + v.speed * 1.8);
    let blocked = false;
    if (ob) {
      target = Math.min(target, Math.max(0, (ob.d - 7) * 0.75));
      blocked = ob.d < 10;
      if (blocked && (ob.o === Player || ob.o.isPlayer)) { ai.honk += dt; if (ai.honk > 1.2) { ai.honk = -rand(1.5, 4); Audio.horn(v.x, v.z, 0.35); } }
    }
    if (ai.honk < 0 && !blocked) ai.honk = Math.min(0, ai.honk + dt);
    speedControl(v, target);
    if (target > 2 && v.speed < 0.4 && !blocked) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt);
    if (ai.stuck > 2.5) { ai.rev = 1.0; ai.stuck = 0; ai.stuckCount = (ai.stuckCount || 0) + 1; }
  },
  // ---------- the map: the island, and the causeway out to it ----------
  drawMap(g) {
    if (!CW.ready) return;
    // Palm Key: the lagoon's pale water, the sand, the green
    g.fillStyle = '#1d5866'; g.beginPath(); for (let k = 0; k <= 72; k++) { const th = k / 72 * TAU, r = pkCoast(th) + 60; g.lineTo(PK.x + Math.cos(th) * r, PK.z + Math.sin(th) * r); } g.fill();
    g.fillStyle = '#b9ad86'; g.beginPath(); for (let k = 0; k <= 72; k++) { const th = k / 72 * TAU, r = pkCoast(th); g.lineTo(PK.x + Math.cos(th) * r, PK.z + Math.sin(th) * r); } g.fill();
    g.fillStyle = '#2f5a2a'; g.beginPath(); for (let k = 0; k <= 72; k++) { const th = k / 72 * TAU, r = pkCoast(th) - 28; g.lineTo(PK.x + Math.cos(th) * r, PK.z + Math.sin(th) * r); } g.fill();
    const pd = PK.pad; g.fillStyle = '#6a6e76'; g.fillRect(pd.x0, pd.z0, pd.x1 - pd.x0, pd.z1 - pd.z0);
    // Pelican Key, halfway
    const PE = PELICAN;
    g.fillStyle = '#1d5866'; g.beginPath(); g.ellipse(PE.x, PE.z, PE.rx * 1.3, PE.rz * 1.25, 0, 0, TAU); g.fill();
    g.fillStyle = '#b9ad86'; g.beginPath(); g.ellipse(PE.x, PE.z, PE.rx, PE.rz, 0, 0, TAU); g.fill();
    g.fillStyle = '#2f5a2a'; g.beginPath(); g.ellipse(PE.x, PE.z, PE.rx * 0.68, PE.rz * 0.68, 0, 0, TAU); g.fill();
    g.fillStyle = '#6a6e76'; g.fillRect(PE.lot.x0, PE.lot.z0, PE.lot.x1 - PE.lot.x0, PE.lot.z1 - PE.lot.z0);
    // the road out (as the Bay Loop's: a dark edge, the pale road)
    const line = () => { g.beginPath(); g.moveTo(CW.x, CW.z0); g.lineTo(CW.x, CW.zS); g.arc(CW.cx, CW.cz, CW.r, 0, Math.PI / 2); g.lineTo(pd.x1, CW.zW); };
    g.lineJoin = 'round'; g.lineCap = 'butt';
    g.strokeStyle = '#3a3f47'; g.lineWidth = CW.w + 4; line(); g.stroke();
    g.strokeStyle = '#d9d2bf'; g.lineWidth = CW.w; line(); g.stroke();
  },
};
