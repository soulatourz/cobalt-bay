// ============================================================
// V168: sharks, out in the deep water: south of the coast and round the keys, where the bottom drops away. A few
// bull sharks cruise there, a fin breaking the surface now and then. Swim out there and one comes to look: it
// circles closer, then comes in fast and bites (get out of the water: a boat, the beach, the causeway's piers won't
// do). Shoot one and it bleeds and goes deep; enough and it's gone. They're also on the end of a line sometimes
// (10zz_fishing.js: fishing from your boat out here).
// ============================================================
const SHARK = { N: 4, R: 170, Lmin: 2.4, Lmax: 3.4, hp: 140 };
// deep water out at sea, where they live: past the shelf, off the city's south coast and round the keys
function sharkWater(x, z) {
  if (z < 1700) return false;
  const ws = waterSurfaceAt(x, z);
  if (ws < -50) return false;
  return groundHeight(x, z) < -5.5;
}
const Sharks = {
  list: [], mesh: null, cap: 6,
  init() {
    // a body (long and thick in the middle), the dorsal fin, the tail, the pectorals: one grey mesh, white belly
    const parts = [], add = (g, col, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g.toNonIndexed()); };
    add(new THREE.SphereGeometry(0.3, 14, 10).scale(1, 0.85, 3.4), '#6a7480', 0, 0, 0);
    add(new THREE.SphereGeometry(0.27, 12, 8).scale(0.9, 0.5, 3.0), '#d8dad6', 0, -0.12, 0.05);
    add(new THREE.ConeGeometry(0.24, 0.78, 4).scale(0.25, 1, 1.4), '#5a636e', 0, 0.55, 0.05, -0.35);
    add(new THREE.ConeGeometry(0.16, 0.7, 4).scale(0.2, 1, 1.2), '#5a636e', 0, 0.22, -1.25, -0.9);
    add(new THREE.ConeGeometry(0.13, 0.5, 4).scale(0.2, 1, 1.2), '#5a636e', 0, -0.16, -1.15, -2.2);
    for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.12, 0.6, 4).scale(1.4, 0.15, 1), '#5a636e', s * 0.42, -0.14, 0.35, 0, 0, s * 1.35);
    const geo = wMergeGeos(parts);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), this.cap);
    this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
  },
  // somewhere out here: deep water near you but not on top of you
  spot(px, pz) {
    for (let k = 0; k < 12; k++) {
      const a = Math.random() * TAU, r = rand(60, SHARK.R - 20), x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
      if (sharkWater(x, z)) return { x, z };
    }
    return null;
  },
  update(dt) {
    if (!this.mesh) return;
    const P = Player, px = P.x, pz = P.z;
    // (only round you, when you're out over deep water)
    const out = sharkWater(px, pz) || (P.vehicle && P.vehicle.t.boat && sharkWater(P.vehicle.x, P.vehicle.z));
    for (let i = this.list.length - 1; i >= 0; i--) { const s = this.list[i]; if ((s.dead && s.t > 8) || d2(s.x, s.z, px, pz) > (SHARK.R + 60) ** 2) this.list.splice(i, 1); }
    if (out && this.list.filter(s => !s.dead).length < SHARK.N && Math.random() < dt * 0.5) {
      const p = this.spot(px, pz);
      if (p) this.list.push({ x: p.x, z: p.z, y: WATER_Y - 0.9, h: Math.random() * TAU, sp: 1.6, L: rand(SHARK.Lmin, SHARK.Lmax), hp: SHARK.hp, state: 'cruise', t: 0, turn: 0, dead: false, cool: 0, ang: Math.random() * TAU, bled: 0 });
    }
    const swimming = P.state === 'swim', T = Game.time;
    for (const s of this.list) {
      s.t += dt; s.cool = Math.max(0, s.cool - dt);
      if (s.dead) { s.y -= dt * 0.6; s.h += dt * 0.3; continue; }
      const dx = px - s.x, dz = pz - s.z, d = Math.hypot(dx, dz);
      let wantH = s.h, want = 1.6;
      if (s.state === 'cruise') {
        if ((s.turn -= dt) <= 0) { s.turn = rand(4, 9); s.wantH = s.h + rand(-1.2, 1.2); }
        wantH = s.wantH ?? s.h;
        // (a swimmer in its water: it comes to look)
        if (swimming && d < 60 && s.cool <= 0) { s.state = 'circle'; s.t = 0; s.ang = Math.atan2(s.x - px, s.z - pz); s.r = Math.min(18, d); }
      } else if (s.state === 'circle') {
        // round you, closer every lap; then in
        s.r = Math.max(5, s.r - dt * 1.4); s.ang += dt * 3.2 / s.r;
        const tx = px + Math.sin(s.ang) * s.r, tz = pz + Math.cos(s.ang) * s.r;
        wantH = Math.atan2(tx - s.x, tz - s.z); want = 3.2;
        if (!swimming) { s.state = 'cruise'; s.cool = 6; }
        else if (s.t > 5 && s.r <= 6) { s.state = 'charge'; s.t = 0; }
      } else if (s.state === 'charge') {
        wantH = Math.atan2(dx, dz); want = 7.5;
        if (d < 1.6 + s.L * 0.4 && !s.bit) {
          s.bit = true; Audio.hit && Audio.hit(0.7, s.x, s.z); Audio.splash && Audio.splash(s.x, s.z, 0.5);
          if (swimming) { P.hurt(rand(28, 40), 'shark'); FX.shake = Math.max(FX.shake, 0.5); if (FX.bodyHit) FX.bodyHit(P.x, WATER_Y + 0.2, P.z, 0, 0); }
        }
        if (s.t > 1.6 || !swimming) { s.state = swimming ? 'circle' : 'cruise'; s.r = 14; s.t = 0; s.bit = false; s.cool = 3; }
      } else if (s.state === 'flee') {
        wantH = Math.atan2(-dx, -dz); want = 6; s.y = Math.max(WATER_Y - 3.5, s.y - dt);
        if (s.t > 6) { s.state = 'cruise'; s.cool = 15; }
      }
      // turning and swimming, keeping to deep water
      let dh = wrapAngle(wantH - s.h); s.h = wrapAngle(s.h + clamp(dh, -1.6 * dt, 1.6 * dt));
      s.sp = damp(s.sp, want, 1.5, dt);
      const nx = s.x + Math.sin(s.h) * s.sp * dt, nz = s.z + Math.cos(s.h) * s.sp * dt;
      if (sharkWater(nx, nz) || s.state === 'charge') { s.x = nx; s.z = nz; } else { s.h = wrapAngle(s.h + Math.PI * 0.7); s.wantH = s.h; }
      // (near the surface, the fin out, when it's hunting; a little deeper cruising)
      const yT = s.state === 'flee' ? WATER_Y - 3 : s.state === 'cruise' ? WATER_Y - 0.62 + Math.sin(T * 0.4 + s.ang) * 0.18 : WATER_Y - 0.38;
      s.y = damp(s.y, yT, 1.2, dt);
      if (s.bled > 0) { s.bled -= dt; if (Math.random() < dt * 3 && FX.bodyHit) FX.bodyHit(s.x, WATER_Y + 0.1, s.z, 0, 0); }
    }
    this.draw();
  },
  draw() {
    const M = this.mesh, Q = _shkQ, V = _shkV, S = _shkS;
    let n = 0;
    for (const s of this.list) {
      if (n >= this.cap) break;
      const k = s.L / 3, roll = s.dead ? Math.PI : Math.sin(Game.time * 3 + s.ang) * 0.04;
      Q.setFromEuler(_shkE.set(0, s.h, roll, 'YXZ'));
      V.set(s.x, s.y, s.z); S.set(k, k, k);
      // (a swish of the tail: the whole fish, a little)
      M.setMatrixAt(n++, _shkM.compose(V, Q, S));
    }
    M.count = n; M.instanceMatrix.needsUpdate = true;
  },
  // ---------- shot ----------
  ray(ox, oy, oz, dx, dy, dz, maxT) {
    let best = null, bt = maxT;
    for (const s of this.list) {
      if (s.dead) continue;
      const hx = Math.sin(s.h), hz = Math.cos(s.h), L = s.L / 2;
      const t = rayCapsule(ox, oy, oz, dx, dy, dz, s.x - hx * L, s.y, s.z - hz * L, s.x + hx * L, s.y, s.z + hz * L, 0.35 * s.L / 3, bt);
      if (t >= 0 && t < bt) { bt = t; best = s; }
    }
    return best ? { s: best, t: bt } : null;
  },
  shot(s, dmg) {
    s.hp -= dmg; s.bled = 6;
    if (FX.bodyHit) FX.bodyHit(s.x, s.y + 0.3, s.z, 0, 0);
    if (s.hp <= 0 && !s.dead) { s.dead = true; s.t = 0; Audio.splash && Audio.splash(s.x, s.z, 0.8); return 2; }
    s.state = 'flee'; s.t = 0;
    return 1;
  },
};
const _shkQ = new THREE.Quaternion(), _shkV = new THREE.Vector3(), _shkS = new THREE.Vector3(), _shkE = new THREE.Euler(), _shkM = new THREE.Matrix4();
