// ============================================================
// Bowling physics: one lane's ball and its ten pins as rigid bodies (pure maths; 10zm_bowling.js runs it, 04v draws
// it). The lane's own frame: x across it (+ to the bowler's right), y up from its surface, z down it from the foul
// line. The ball skids through the oil on the front two thirds of the lane, and where the boards are dry it bites:
// the side turn the bowler gave it pulls it round (the hook) until it's rolling, and it comes into the pins at an
// angle. Each pin is a body of five spheres up its axis standing on a ring at its base, so it stands, rocks and
// topples like the real one, knocked about by the ball and the other pins, off the deck into the gutters and the
// pit, off the kickbacks at the sides. Real sizes and weights throughout: a 60-foot lane 41.5 inches wide,
// 15-inch pins of 3 lb 6 oz on a 12-inch triangle, a 15 lb ball 8.5 inches across.
// ============================================================
const BWP = {
  half: 0.527, gut: 0.235, gutS: 0.0476, wall: 0.776, head: 18.288, pit: 19.157, pitY: -0.30, cushion: 20.02,
  ballR: 0.1085, ballM: 6.8, ballK: 0.36,
  pinM: 1.53, comY: 0.146, baseR: 0.0258, Ip: 0.0165, Ia: 0.0021, pinH: 0.381,
  // the pin's shape: [height of the centre above the base, radius]
  pinS: [[0.048, 0.045], [0.114, 0.0605], [0.18, 0.048], [0.238, 0.0255], [0.336, 0.0345]],
  rimN: 6,
  // the lane's oil (a house shot: 40 feet, heavier down the middle), the dry back end, the deck
  oil: 12.2, muOil: 0.04, muDry: 0.2, muDeck: 0.2,
  g: 9.81, dt: 1 / 600, iters: 10,
};
// the gutter: a shallow arc across its width (its centre, its radius)
BWP.gutR = ((BWP.gut / 2) ** 2 + BWP.gutS ** 2) / (2 * BWP.gutS);
BWP.gutX = BWP.half + BWP.gut / 2; BWP.gutY = BWP.gutR - BWP.gutS;
// the ten spots: the head pin, then each row 10.39 inches further back, left to right as the bowler sees them
const PIN_SPOTS = (() => { const S = []; for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) S.push([(k - r / 2) * 0.3048, BWP.head + r * 0.26397]); return S; })();

const BowlPhys = {
  body(kind) {
    return { kind, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, qx: 0, qy: 0, qz: 0, qw: 1, wx: 0, wy: 0, wz: 0,
      m: 0, im: 0, R: new Float64Array(9), Iw: new Float64Array(9), sleep: false, still: 0, out: false, i: 0, floorT: 0 };
  },
  // a lane: the ball, the ten pins, a pool of contacts
  lane() {
    const L = { ball: this.body('ball'), pins: [], C: [], nc: 0, acc: 0, t: 0, ev: [], st: 'idle', hitT: -1, onDeck: false };
    const B = L.ball; B.m = BWP.ballM; B.im = 1 / B.m; B.st = 'idle';
    const ib = 1 / (BWP.ballK * B.m * BWP.ballR * BWP.ballR); B.Iw[0] = B.Iw[4] = B.Iw[8] = ib; B.R[0] = B.R[4] = B.R[8] = 1;
    for (let i = 0; i < 10; i++) { const p = this.body('pin'); p.i = i; p.m = BWP.pinM; p.im = 1 / p.m; L.pins.push(p); }
    for (let i = 0; i < 260; i++) L.C.push({ a: null, b: null, nx: 0, ny: 0, nz: 0, px: 0, py: 0, pz: 0, pen: 0, mu: 0, e: 0, jn: 0, j1: 0, j2: 0, t1x: 0, t1y: 0, t1z: 0, t2x: 0, t2y: 0, t2z: 0, kn: 0, k1: 0, k2: 0, tgt: 0, rax: 0, ray: 0, raz: 0, rbx: 0, rby: 0, rbz: 0, kind: 0 });
    this.rack(L);
    return L;
  },
  // the pins set: all ten on their spots, or the ones still standing (`keep`: [[x, z, yaw], ...] by pin) where they stood
  rack(L, keep) {
    L.pins.forEach((p, i) => {
      const k = keep ? keep[i] : [PIN_SPOTS[i][0], PIN_SPOTS[i][1], 0];
      p.out = !k;
      if (!k) { p.sleep = true; p.x = 0; p.y = -5; p.z = BWP.pit + 0.5; return; }
      p.x = k[0]; p.z = k[1]; p.y = BWP.comY; p.vx = p.vy = p.vz = p.wx = p.wy = p.wz = 0;
      const a = (k[2] || 0) / 2; p.qx = 0; p.qy = Math.sin(a); p.qz = 0; p.qw = Math.cos(a);
      p.sleep = true; p.still = 0; p.floorT = 0;
      this.orient(p);
    });
    L.st = 'idle'; L.hitT = -1; L.t = 0;
  },
  orient(b) {
    const { qx: x, qy: y, qz: z, qw: w } = b, R = b.R;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w);
    R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w);
    R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y);
    if (b.kind !== 'pin') return;
    // the inverse inertia in the world: R diag(1/Ip, 1/Ia, 1/Ip) R^T
    const d0 = 1 / BWP.Ip, d1 = 1 / BWP.Ia, I = b.Iw;
    for (let i = 0; i < 3; i++) for (let j = i; j < 3; j++) { const v = R[i * 3] * R[j * 3] * d0 + R[i * 3 + 1] * R[j * 3 + 1] * d1 + R[i * 3 + 2] * R[j * 3 + 2] * d0; I[i * 3 + j] = v; I[j * 3 + i] = v; }
  },
  // the ball let go: where (x across, y up, z down the lane), how fast and which way, and how it's spinning
  release(L, o) {
    const B = L.ball;
    B.x = o.x; B.y = o.y !== undefined ? o.y : BWP.ballR; B.z = o.z; B.vx = o.vx; B.vy = o.vy || 0; B.vz = o.vz;
    B.wx = o.wx; B.wy = o.wy; B.wz = o.wz; B.qx = B.qy = B.qz = 0; B.qw = 1; this.orient(B);
    B.st = 'lane'; B.sleep = false; B.gutT = 0; B.pitT = 0; B.wentGutter = false;
    L.st = 'rolling'; L.hitT = -1; L.t = 0; L.acc = 0; L.ev.length = 0; L.minZ = 1e9;
  },
  // the spin for a delivery: `rev` rad/s, the axis turned `rot` (0 straight end over end, toward pi/2 all side
  // turn) and tilted `tilt`, for the bowler's hand (+1 right: hooks to the left), heading `dir` (rad from straight)
  spin(rev, rot, tilt, hand, dir) {
    const cr = Math.cos(rot), sr = Math.sin(rot) * hand, ct = Math.cos(tilt), st = Math.sin(tilt);
    const ax = Math.cos(dir), az = -Math.sin(dir), dx = Math.sin(dir), dz = Math.cos(dir);
    return { wx: rev * ct * (cr * ax + sr * dx), wy: rev * st, wz: rev * ct * (cr * az + sr * dz) };
  },
  mu(x, z) {
    // (the oil: heaviest down the middle, thinner toward the edges; it runs out over a couple of feet)
    if (z > BWP.head - 0.45) return BWP.muDeck;
    const ax = Math.abs(x), edge = smooth01((ax - 0.26) / 0.2);
    const oil = BWP.muOil + 0.035 * edge, dry = BWP.muDry;
    const end = BWP.oil - 1.2 * edge;
    return z < end - 0.6 ? oil : z > end + 0.6 ? dry : lerp(oil, dry, smooth01((z - end + 0.6) / 1.2));
  },
  // ---------- one fixed step at a time ----------
  step(L, dt) {
    if (L.st === 'idle') return;
    L.acc += Math.min(dt, 0.1);
    const h = BWP.dt;
    while (L.acc >= h) { L.acc -= h; this.sub(L, h); }
  },
  // run on to the end (a shot nobody's watching)
  finish(L, maxT = 12) { let n = 0; while (!this.settled(L) && n < maxT * 600) { this.sub(L, BWP.dt); n++; } },
  sub(L, h) {
    L.t += h;
    const B = L.ball, P = L.pins, g = BWP.g;
    // gravity for whatever's moving
    for (const p of P) if (!p.sleep && !p.out) p.vy -= g * h;
    if (B.st === 'lane' || B.st === 'pit' || B.st === 'gutter') this.ballLane(L, B, h);
    // contacts: the ball and the pins, the pins and each other, the pins and the deck, the gutters, the walls
    L.nc = 0;
    if (B.st === 'lane' || B.st === 'pit' || B.st === 'gutter') for (const p of P) if (!p.out) this.ballPin(L, B, p);
    for (let i = 0; i < 10; i++) {
      const a = P[i]; if (a.out) continue;
      for (let j = i + 1; j < 10; j++) { const b = P[j]; if (b.out || (a.sleep && b.sleep)) continue; this.pinPin(L, a, b); }
      if (!a.sleep) this.pinFloor(L, a);
    }
    // the solver: sequential impulses, the contacts pushed apart, the friction on them
    this.prep(L, h);
    for (let it = 0; it < BWP.iters; it++) for (let k = 0; k < L.nc; k++) this.solve(L.C[k]);
    // move
    for (const p of P) if (!p.sleep && !p.out) this.integrate(p, h);
    if (B.st !== 'idle' && B.st !== 'gone') this.integrate(B, h);
    if (B.st === 'lane' || B.st === 'gutter') { if (B.y < BWP.ballR + (B.st === 'gutter' ? -BWP.gutS * 0.9 : 0)) { B.y = BWP.ballR + (B.st === 'gutter' ? -BWP.gutS * 0.9 : 0); if (B.vy < 0) B.vy = 0; } }
    // pins at rest go to sleep (and stay put); pins fallen off into the pit and still are out of it
    for (const p of P) {
      if (p.sleep || p.out) continue;
      const v2 = p.vx * p.vx + p.vy * p.vy + p.vz * p.vz, w2 = p.wx * p.wx + p.wy * p.wy + p.wz * p.wz;
      p.still = v2 < 0.0016 && w2 < 0.12 ? p.still + h : 0;
      if (p.still > 0.35) { p.sleep = true; p.vx = p.vy = p.vz = p.wx = p.wy = p.wz = 0; }
      // (down in the pit and slowing: it's out of it, left where it lies till the sweep)
      if (p.y < BWP.pitY - 0.5 || (p.z > BWP.pit + 0.03 && p.y < -0.1 && v2 < 0.04 && w2 < 4)) { p.out = true; p.sleep = true; }
    }
    if (L.hitT < 0 && B.z > BWP.head - 0.4) L.hitT = L.t;
  },
  // the ball on the lane: friction where it's slipping (skid, hook, roll), the gutter, the drop into the pit
  ballLane(L, B, h) {
    const R = BWP.ballR, m = B.m, I = BWP.ballK * m * R * R;
    if (B.st === 'lane') {
      if (B.z > BWP.pit) { B.st = 'pit'; }
      else if (Math.abs(B.x) > BWP.half + 0.004) {
        // over the edge: into the gutter, and down it to the pit
        B.st = 'gutter'; B.gx = Math.sign(B.x) * BWP.gutX; B.wentGutter = true;
        L.ev.push({ k: 'gutter', v: 1, x: B.x, z: B.z });
      }
    }
    if (B.st === 'gutter') {
      B.x += (B.gx - B.x) * Math.min(1, h * 9); B.vx = 0;
      if (B.z > BWP.pit) B.st = 'pit';
    }
    const onLane = B.st === 'lane' && B.y <= R + 0.002;
    if (B.st === 'lane' && B.y > R + 0.002) B.vy -= BWP.g * h;
    if (B.st === 'gutter' && B.y > R - BWP.gutS * 0.9 + 0.002) B.vy -= BWP.g * h;
    if (onLane || B.st === 'gutter') {
      // the slip at the contact point, and friction against it (mu m g), no more than stops it
      const ux = B.vx + R * B.wz, uz = B.vz - R * B.wx, u = Math.hypot(ux, uz);
      const mu = B.st === 'gutter' ? 0.15 : this.mu(B.x, B.z);
      if (u > 1e-5) {
        const Jstop = u / (1 / m + R * R / I), J = Math.min(Jstop, mu * m * BWP.g * h);
        const fx = -ux / u * J, fz = -uz / u * J;
        B.vx += fx / m; B.vz += fz / m; B.wz += R * fx / I; B.wx += -R * fz / I;
      }
      // (a little rolling resistance; the spin about the vertical dies away slowly)
      const rr = 1 - 0.012 * h; B.vx *= rr; B.vz *= rr; B.wx *= rr; B.wz *= rr; B.wy *= 1 - 0.25 * h;
    }
    if (B.st === 'pit') {
      B.vy -= BWP.g * h;
      // (the tail plank's edge, then the pit floor and the curtain at the back)
      const floor = BWP.pitY + R;
      if (B.y < floor) { if (B.vy < -1) L.ev.push({ k: 'pitball', v: -B.vy, x: B.x, z: B.z }); B.y = floor; B.vy = -B.vy * 0.15; B.vx *= 0.9; B.vz *= 0.97; }
      if (B.z > BWP.cushion - R) { if (B.vz > 0.5) L.ev.push({ k: 'cushion', v: B.vz, x: B.x, z: B.z }); B.z = BWP.cushion - R; B.vz = -B.vz * 0.08; B.vx *= 0.5; }
      if (Math.abs(B.x) > 0.84 - R) { B.x = Math.sign(B.x) * (0.84 - R); B.vx = -B.vx * 0.2; }
      B.pitT += h;
      if (B.pitT > 1.2 && Math.hypot(B.vx, B.vz) < 0.3) B.st = 'gone';
    }
  },
  // ---------- contacts ----------
  add(L, a, b, nx, ny, nz, px, py, pz, pen, mu, e, kind) {
    if (L.nc >= L.C.length) return null;
    const c = L.C[L.nc++];
    c.a = a; c.b = b; c.nx = nx; c.ny = ny; c.nz = nz; c.px = px; c.py = py; c.pz = pz; c.pen = pen; c.mu = mu; c.e = e; c.kind = kind;
    if (b && b.sleep && !a.sleep) this.wake(b);
    if (a.sleep && b && !b.sleep) this.wake(a);
    return c;
  },
  wake(p) { p.sleep = false; p.still = 0; },
  pinSphere(p, k, out) {
    const s = BWP.pinS[k], d = s[0] - BWP.comY, R = p.R;
    out[0] = p.x + R[1] * d; out[1] = p.y + R[4] * d; out[2] = p.z + R[7] * d; out[3] = s[1];
    return out;
  },
  _sa: new Float64Array(4), _sb: new Float64Array(4),
  ballPin(L, B, p) {
    const R = p.R, cx = p.x + R[1] * (0.19 - BWP.comY), cy = p.y + R[4] * (0.19 - BWP.comY), cz = p.z + R[7] * (0.19 - BWP.comY);
    const dx = B.x - cx, dy = B.y - cy, dz = B.z - cz, rr = BWP.ballR + 0.2;
    if (dx * dx + dy * dy + dz * dz > rr * rr) return;
    for (let k = 0; k < 5; k++) {
      const s = this.pinSphere(p, k, this._sa);
      const ex = B.x - s[0], ey = B.y - s[1], ez = B.z - s[2], d = Math.sqrt(ex * ex + ey * ey + ez * ez), pen = BWP.ballR + s[3] - d;
      if (pen < -0.003 || d < 1e-6) continue;
      const nx = ex / d, ny = ey / d, nz = ez / d;
      this.add(L, B, p, nx, ny, nz, s[0] + nx * s[3], s[1] + ny * s[3], s[2] + nz * s[3], pen, 0.12, 0.68, 1);
      if (L.hitT < 0) L.hitT = L.t;
    }
  },
  pinPin(L, a, b) {
    const ra = a.R, rb = b.R, o = 0.19 - BWP.comY;
    const dx = a.x + ra[1] * o - b.x - rb[1] * o, dy = a.y + ra[4] * o - b.y - rb[4] * o, dz = a.z + ra[7] * o - b.z - rb[7] * o;
    if (dx * dx + dy * dy + dz * dz > 0.42 * 0.42) return;
    for (let i = 0; i < 5; i++) {
      const s = this.pinSphere(a, i, this._sa);
      for (let j = 0; j < 5; j++) {
        const t = this.pinSphere(b, j, this._sb);
        const ex = s[0] - t[0], ey = s[1] - t[1], ez = s[2] - t[2], d2 = ex * ex + ey * ey + ez * ez, rs = s[3] + t[3] + 0.003;
        if (d2 > rs * rs || d2 < 1e-12) continue;
        const d = Math.sqrt(d2), nx = ex / d, ny = ey / d, nz = ez / d;
        this.add(L, a, b, nx, ny, nz, t[0] + nx * t[3], t[1] + ny * t[3], t[2] + nz * t[3], s[3] + t[3] - d, 0.16, 0.55, 2);
      }
    }
  },
  // the pin and what's under and round it: the deck (by its spheres and the ring of its base), the gutters' arc, the
  // kickbacks at the sides, the edge of the deck at the pit, the pit's floor and the curtain behind it
  _rp: new Float64Array(3),
  pinFloor(L, p) {
    const R = p.R;
    for (let k = 0; k < 5; k++) { const s = this.pinSphere(p, k, this._sa); this.floor(L, p, s[0], s[1], s[2], s[3]); }
    // (the base: a ring of points, which is what it stands on)
    const n = BWP.rimN, r = BWP.baseR, c = BWP.comY;
    const bx = p.x - R[1] * c, by = p.y - R[4] * c, bz = p.z - R[7] * c;
    if (by - r > 0.02 && R[4] > 0.5) return;
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU, ca = Math.cos(a) * r, sa = Math.sin(a) * r;
      this.floor(L, p, bx + R[0] * ca + R[2] * sa, by + R[3] * ca + R[5] * sa, bz + R[6] * ca + R[8] * sa, 0);
    }
  },
  floor(L, p, x, y, z, r) {
    const ax = Math.abs(x), H = BWP;
    // the side walls (the kickbacks along the deck, the caps beyond the gutters)
    if (r > 0 && ax + r > H.wall) this.add(L, p, null, -Math.sign(x), 0, 0, Math.sign(x) * H.wall, y, z, ax + r - H.wall, 0.2, 0.45, 4);
    if (z <= H.pit && y < -0.012 && r > 0) {
      // (under the deck's level: in the pit, against the tail plank's face)
      this.add(L, p, null, 0, 0, 1, x, y, H.pit, H.pit + r - z, 0.2, 0.15, 6);
    } else if (z <= H.pit) {
      if (ax <= H.half) {
        const pen = r - y;
        if (pen > -0.002) this.add(L, p, null, 0, 1, 0, x, y - r, z, pen, z > H.head - 0.5 ? 0.24 : 0.2, 0.22, 3);
      } else if (ax < H.half + H.gut) {
        const gx = Math.sign(x) * H.gutX, dx = x - gx, dy = y - H.gutY, d = Math.hypot(dx, dy) || 1e-6, pen = d + r - H.gutR;
        if (pen > -0.002 && dy < 0) this.add(L, p, null, -dx / d, -dy / d, 0, x + dx / d * r, y + dy / d * r, z, pen, 0.22, 0.2, 5);
      } else { const pen = r - y; if (pen > -0.002) this.add(L, p, null, 0, 1, 0, x, y - r, z, pen, 0.25, 0.2, 3); }
    } else {
      // the tail plank's edge, and its face below
      const dz = z - H.pit;
      if (r > 0 && dz < r && ax < H.half + H.gut) {
        if (y > 0) { const d = Math.hypot(dz, y); if (d < r) this.add(L, p, null, 0, y / d, dz / d, x, 0, H.pit, r - d, 0.2, 0.2, 3); }
        else this.add(L, p, null, 0, 0, 1, x, y, H.pit, r - dz, 0.2, 0.2, 3);
      }
      const pen = H.pitY + r - y;
      if (pen > -0.002) this.add(L, p, null, 0, 1, 0, x, y - r, z, pen, 0.45, 0.12, 6);
      if (r > 0 && z + r > H.cushion) this.add(L, p, null, 0, 0, -1, x, y, H.cushion, z + r - H.cushion, 0.6, 0.04, 6);
    }
  },
  // ---------- the solver ----------
  prep(L, h) {
    for (let k = 0; k < L.nc; k++) {
      const c = L.C[k], a = c.a, b = c.b;
      c.rax = c.px - a.x; c.ray = c.py - a.y; c.raz = c.pz - a.z;
      if (b) { c.rbx = c.px - b.x; c.rby = c.py - b.y; c.rbz = c.pz - b.z; }
      const v = this.relVel(c, this._rv);
      const vn = v[0] * c.nx + v[1] * c.ny + v[2] * c.nz;
      // the tangents: along the sliding, and across it
      let tx = v[0] - vn * c.nx, ty = v[1] - vn * c.ny, tz = v[2] - vn * c.nz, tl = Math.hypot(tx, ty, tz);
      if (tl < 1e-6) { if (Math.abs(c.nx) < 0.9) { tx = 0; ty = c.nz; tz = -c.ny; } else { tx = -c.nz; ty = 0; tz = c.nx; } tl = Math.hypot(tx, ty, tz); }
      c.t1x = tx / tl; c.t1y = ty / tl; c.t1z = tz / tl;
      c.t2x = c.ny * c.t1z - c.nz * c.t1y; c.t2y = c.nz * c.t1x - c.nx * c.t1z; c.t2z = c.nx * c.t1y - c.ny * c.t1x;
      c.kn = 1 / this.kEff(c, c.nx, c.ny, c.nz); c.k1 = 1 / this.kEff(c, c.t1x, c.t1y, c.t1z); c.k2 = 1 / this.kEff(c, c.t2x, c.t2y, c.t2z);
      // the speed it wants to part at: a bounce if it came in fast enough, a push out of any overlap, or (still apart)
      // no faster closing than the gap allows
      if (c.pen < 0) c.tgt = c.pen / h;
      else c.tgt = Math.max(vn < -0.3 ? -c.e * vn : 0, Math.min(1.5, Math.max(0, c.pen - 0.0006) * 0.2 / h));
      c.jn = 0; c.j1 = 0; c.j2 = 0;
      if (vn < -0.6 && c.pen >= 0) L.ev.push({ k: c.kind, v: -vn, x: c.px, z: c.pz, a: a.i, b: b ? b.i : -1 });
    }
  },
  _rv: new Float64Array(3),
  relVel(c, out) {
    const a = c.a, b = c.b;
    let vx = a.vx + a.wy * c.raz - a.wz * c.ray, vy = a.vy + a.wz * c.rax - a.wx * c.raz, vz = a.vz + a.wx * c.ray - a.wy * c.rax;
    if (b && !b.sleep) { vx -= b.vx + b.wy * c.rbz - b.wz * c.rby; vy -= b.vy + b.wz * c.rbx - b.wx * c.rbz; vz -= b.vz + b.wx * c.rby - b.wy * c.rbx; }
    out[0] = vx; out[1] = vy; out[2] = vz; return out;
  },
  // 1 / the effective mass along a direction at the contact
  kEff(c, nx, ny, nz) {
    let k = c.a.im + this.angK(c.a, c.rax, c.ray, c.raz, nx, ny, nz);
    if (c.b && !c.b.sleep) k += c.b.im + this.angK(c.b, c.rbx, c.rby, c.rbz, nx, ny, nz);
    return k;
  },
  angK(b, rx, ry, rz, nx, ny, nz) {
    const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx, I = b.Iw;
    const ix = I[0] * cx + I[1] * cy + I[2] * cz, iy = I[3] * cx + I[4] * cy + I[5] * cz, iz = I[6] * cx + I[7] * cy + I[8] * cz;
    return cx * ix + cy * iy + cz * iz;
  },
  impulse(b, rx, ry, rz, px, py, pz) {
    b.vx += px * b.im; b.vy += py * b.im; b.vz += pz * b.im;
    const cx = ry * pz - rz * py, cy = rz * px - rx * pz, cz = rx * py - ry * px, I = b.Iw;
    b.wx += I[0] * cx + I[1] * cy + I[2] * cz; b.wy += I[3] * cx + I[4] * cy + I[5] * cz; b.wz += I[6] * cx + I[7] * cy + I[8] * cz;
  },
  apply(c, nx, ny, nz, j) {
    this.impulse(c.a, c.rax, c.ray, c.raz, nx * j, ny * j, nz * j);
    if (c.b && !c.b.sleep) this.impulse(c.b, c.rbx, c.rby, c.rbz, -nx * j, -ny * j, -nz * j);
  },
  solve(c) {
    const v = this.relVel(c, this._rv);
    const vn = v[0] * c.nx + v[1] * c.ny + v[2] * c.nz;
    let j = (c.tgt - vn) * c.kn;
    const jn = Math.max(0, c.jn + j); j = jn - c.jn; c.jn = jn;
    if (j !== 0) this.apply(c, c.nx, c.ny, c.nz, j);
    // friction: no more than mu times the push
    const v2 = this.relVel(c, this._rv), lim = c.mu * c.jn;
    let a1 = c.j1 - (v2[0] * c.t1x + v2[1] * c.t1y + v2[2] * c.t1z) * c.k1, a2 = c.j2 - (v2[0] * c.t2x + v2[1] * c.t2y + v2[2] * c.t2z) * c.k2;
    const al = Math.hypot(a1, a2); if (al > lim) { a1 *= lim / al; a2 *= lim / al; }
    const d1 = a1 - c.j1, d2 = a2 - c.j2; c.j1 = a1; c.j2 = a2;
    if (d1 !== 0) this.apply(c, c.t1x, c.t1y, c.t1z, d1);
    if (d2 !== 0) this.apply(c, c.t2x, c.t2y, c.t2z, d2);
  },
  integrate(b, h) {
    b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
    const ax = b.wx, ay = b.wy, az = b.wz, { qx, qy, qz, qw } = b, k = 0.5 * h;
    b.qx += k * (ax * qw + ay * qz - az * qy); b.qy += k * (ay * qw + az * qx - ax * qz); b.qz += k * (az * qw + ax * qy - ay * qx); b.qw += k * (-ax * qx - ay * qy - az * qz);
    const n = 1 / Math.hypot(b.qx, b.qy, b.qz, b.qw); b.qx *= n; b.qy *= n; b.qz *= n; b.qw *= n;
    if (b.kind === 'pin') {
      // (a little air drag, and more rolling about once it's down on the deck)
      const dv = 1 - 0.08 * h; b.vx *= dv; b.vz *= dv;
      const dw = 1 - (b.y < 0.08 ? 1.6 : 0.15) * h; b.wx *= dw; b.wy *= dw; b.wz *= dw;
    }
    this.orient(b);
  },
  // ---------- what it comes to ----------
  standing(p) { return !p.out && p.R[4] > 0.9 && Math.abs(p.y - BWP.comY) < 0.03 && p.z < BWP.pit - 0.01 && Math.abs(p.x) < BWP.half + 0.01; },
  up(L) { return L.pins.map(p => this.standing(p)); },
  count(L) { let n = 0; for (const p of L.pins) if (this.standing(p)) n++; return n; },
  // everything stopped: the ball gone into the pit, every pin still
  settled(L) {
    const B = L.ball;
    if (B.st === 'lane' || B.st === 'gutter') return false;
    if (B.st === 'pit' && L.t < 30) return false;
    for (const p of L.pins) if (!p.sleep && !p.out) return false;
    return true;
  },
};
