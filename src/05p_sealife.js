// ============================================================
// V173: sea life. Dolphins out on the open water: pods of three to six, surfacing to breathe, now and then a leap;
// run a boat past them at speed and they come over and ride your bow wave, leaping alongside. And manatees in the
// Glades' channels and lakes: big slow grey backs at the surface, a nose up for air, that sink away from a boat.
// ============================================================
const SEALIFE = { pods: 2, podR: 260, follow: 70, manatees: 6 };
function sealifeGeo(parts) {
  const out = [];
  for (const [g, col, x, y, z, rx = 0, ry = 0, rz = 0] of parts) {
    g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z);
    const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); out.push(g.toNonIndexed());
  }
  return wMergeGeos(out);
}
const SeaLife = {
  pods: [], manatees: [], dM: null, mM: null,
  init() {
    // a dolphin: a sleek grey body, a pale belly, the beak, the dorsal fin, the flukes, the flippers
    this.dM = new THREE.InstancedMesh(sealifeGeo([
      [new THREE.SphereGeometry(0.26, 14, 10).scale(1, 0.95, 4.2), '#7a8590', 0, 0, 0],
      [new THREE.SphereGeometry(0.23, 12, 8).scale(0.9, 0.6, 3.6), '#cfd4d8', 0, -0.1, 0.1],
      [new THREE.ConeGeometry(0.07, 0.4, 8), '#6e7884', 0, -0.02, 1.2, Math.PI / 2],
      [new THREE.ConeGeometry(0.16, 0.42, 4).scale(0.22, 1, 1.5), '#6a7480', 0, 0.36, -0.05, -0.5],
      [new THREE.BoxGeometry(0.7, 0.04, 0.24), '#6a7480', 0, 0, -1.15],
      [new THREE.ConeGeometry(0.08, 0.36, 4).scale(1.4, 0.15, 1), '#6a7480', 0.26, -0.12, 0.45, 0, 0, 1.2],
      [new THREE.ConeGeometry(0.08, 0.36, 4).scale(1.4, 0.15, 1), '#6a7480', -0.26, -0.12, 0.45, 0, 0, -1.2],
    ]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), 30);
    this.dM.count = 0; this.dM.frustumCulled = false; scene.add(this.dM);
    // a manatee: a big rounded grey body, a paddle tail, a whiskery snout
    this.mM = new THREE.InstancedMesh(sealifeGeo([
      [new THREE.SphereGeometry(0.5, 14, 10).scale(1, 0.75, 2.4), '#6e706a', 0, 0, 0],
      [new THREE.SphereGeometry(0.32, 12, 8).scale(1, 0.85, 1.1), '#74766e', 0, 0.02, 1.25],
      [new THREE.CylinderGeometry(0.55, 0.55, 0.06, 16).scale(1, 1, 0.8), '#66685f', 0, -0.05, -1.45],
      [new THREE.ConeGeometry(0.1, 0.4, 5).scale(1.3, 0.2, 1), '#66685f', 0.42, -0.2, 0.6, 0, 0, 1.3],
      [new THREE.ConeGeometry(0.1, 0.4, 5).scale(1.3, 0.2, 1), '#66685f', -0.42, -0.2, 0.6, 0, 0, -1.3],
    ]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), SEALIFE.manatees);
    this.mM.count = 0; this.mM.frustumCulled = false; scene.add(this.mM);
  },
  // open sea, deep enough for a pod: past the beach's shelf or out past the coast
  open(x, z) {
    const ws = waterSurfaceAt(x, z);
    if (ws < -50) { if (!(typeof Boat !== 'undefined' && Boat.water(x, z) > -50)) return false; }
    if (typeof nearGlades === 'function' && nearGlades(x, z, 60)) return false;
    return (typeof Boat !== 'undefined' ? Boat.floor(x, z) : groundHeight(x, z)) < -5;
  },
  update(dt) {
    if (!this.dM) return;
    const P = Player, v = P.vehicle, px = v ? v.x : P.x, pz = v ? v.z : P.z;
    // ---------- dolphins ----------
    for (let i = this.pods.length - 1; i >= 0; i--) if (d2(this.pods[i].x, this.pods[i].z, px, pz) > (SEALIFE.podR + 120) ** 2) this.pods.splice(i, 1);
    if (this.pods.length < SEALIFE.pods && Math.random() < dt * 0.15) {
      for (let k = 0; k < 8; k++) {
        const a = Math.random() * TAU, r = rand(90, SEALIFE.podR), x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
        if (!this.open(x, z)) continue;
        const n = randi(3, 6), m = [];
        for (let j = 0; j < n; j++) m.push({ dx: rand(-6, 6), dz: rand(-8, 8), ph: Math.random() * TAU, leap: 0, x, z, y: WATER_Y - 1, h: 0 });
        this.pods.push({ x, z, h: Math.random() * TAU, sp: 2.5, m, turnT: 0, follow: false });
        break;
      }
    }
    const boat = v && v.t.boat && !v.dead ? v : null, bsp = boat ? Math.hypot(boat.vx, boat.vz) : 0;
    for (const pod of this.pods) {
      const db = boat ? Math.hypot(boat.x - pod.x, boat.z - pod.z) : 1e9;
      pod.follow = boat && bsp > 6 && db < SEALIFE.follow;
      if (pod.follow) {
        // alongside your bow, matching you
        // (off the bow on the right, clear of the hull)
        const tx = boat.x + Math.sin(boat.h) * 7 + Math.cos(boat.h) * 4, tz = boat.z + Math.cos(boat.h) * 7 - Math.sin(boat.h) * 4;
        pod.h = dampAngle(pod.h, Math.atan2(tx - pod.x, tz - pod.z), 3, dt); pod.sp = damp(pod.sp, Math.min(bsp * 1.08, 16), 1.5, dt);
      } else {
        if ((pod.turnT -= dt) <= 0) { pod.turnT = rand(5, 12); pod.wantH = pod.h + rand(-1, 1); }
        pod.h = dampAngle(pod.h, pod.wantH ?? pod.h, 0.6, dt); pod.sp = damp(pod.sp, 2.5, 0.8, dt);
      }
      const nx = pod.x + Math.sin(pod.h) * pod.sp * dt, nz = pod.z + Math.cos(pod.h) * pod.sp * dt;
      if (this.open(nx, nz)) { pod.x = nx; pod.z = nz; } else { pod.h += Math.PI * 0.6; pod.wantH = pod.h; }
      const ch = Math.cos(pod.h), sh = Math.sin(pod.h);
      for (const d of pod.m) {
        // (each on its own rhythm: under, up for a breath, a leap now and then: often, alongside a boat)
        d.ph += dt * (pod.follow ? 2.4 : 1.2);
        const ddx = pod.follow ? Math.abs(d.dx) + 1 : d.dx, tx = pod.x + ddx * ch + d.dz * sh, tz = pod.z - ddx * sh + d.dz * ch;
        d.x = damp(d.x, tx, 2, dt); d.z = damp(d.z, tz, 2, dt); d.h = pod.h;
        const s = Math.sin(d.ph);
        if (s < -0.98 && d.leap <= 0 && Math.random() < (pod.follow ? 0.6 : 0.15)) d.leap = 1;
        if (d.leap > 0) { d.leap -= dt * 0.9; const k = 1 - d.leap; d.y = WATER_Y - 0.3 + Math.sin(k * Math.PI) * 1.9; d.pitch = Math.cos(k * Math.PI) * 0.7; if (d.leap <= 0 && FX.splash) FX.splash(d.x, WATER_Y, d.z, 0.35); }
        else { d.y = WATER_Y - 0.55 + Math.max(0, s) * 0.42; d.pitch = -Math.cos(d.ph) * 0.25; }
      }
    }
    // ---------- manatees, in the Glades ----------
    const inGlades = typeof nearGlades === 'function' && nearGlades(px, pz, 150);
    if (!inGlades) this.manatees.length = 0;
    else if (this.manatees.length < SEALIFE.manatees && Math.random() < dt * 0.4) {
      for (let k = 0; k < 6; k++) {
        const a = Math.random() * TAU, r = rand(40, 200), x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r, ws = waterSurfaceAt(x, z);
        if (ws < -50 || ws - groundHeight(x, z) < 1.3) continue;
        this.manatees.push({ x, z, h: Math.random() * TAU, ph: Math.random() * TAU, sink: 0 });
        break;
      }
    }
    for (let i = this.manatees.length - 1; i >= 0; i--) {
      const m = this.manatees[i];
      if (d2(m.x, m.z, px, pz) > 260 * 260) { this.manatees.splice(i, 1); continue; }
      m.ph += dt * 0.5;
      if (boat && bsp > 4 && Math.hypot(boat.x - m.x, boat.z - m.z) < 25) m.sink = 8;
      m.sink = Math.max(0, m.sink - dt);
      const nx = m.x + Math.sin(m.h) * 0.4 * dt, nz = m.z + Math.cos(m.h) * 0.4 * dt, ws = waterSurfaceAt(nx, nz);
      if (ws > -50 && ws - groundHeight(nx, nz) > 1.1) { m.x = nx; m.z = nz; } else m.h += 1.2 * dt;
      m.y = WATER_Y - (m.sink > 0 ? 1.4 : 0.42 + Math.sin(m.ph) * 0.12);
    }
    this.draw();
  },
  draw() {
    let n = 0;
    for (const pod of this.pods) for (const d of pod.m) { if (n >= 30) break; _slQ.setFromEuler(_slE.set(d.pitch || 0, d.h, 0, 'YXZ')); this.dM.setMatrixAt(n++, _slM.compose(_slV.set(d.x, d.y, d.z), _slQ, _slS.set(1, 1, 1))); }
    this.dM.count = n; this.dM.instanceMatrix.needsUpdate = true;
    let k = 0;
    for (const m of this.manatees) { _slQ.setFromEuler(_slE.set(Math.sin(m.ph) * 0.05, m.h, 0, 'YXZ')); this.mM.setMatrixAt(k++, _slM.compose(_slV.set(m.x, m.y, m.z), _slQ, _slS.set(1, 1, 1))); }
    this.mM.count = k; this.mM.instanceMatrix.needsUpdate = true;
  },
};
const _slQ = new THREE.Quaternion(), _slE = new THREE.Euler(), _slM = new THREE.Matrix4(), _slV = new THREE.Vector3(), _slS = new THREE.Vector3();
