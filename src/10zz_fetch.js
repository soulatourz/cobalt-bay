// ============================================================
// V94: fetch with Rocco. When he's out with you and you're somewhere with room to run (the beach, the parks, Palm
// Key's sand), E throws his ball where you're looking: he's off after it flat out, grabs it, trots back with it in
// his mouth, tail going, and drops it at your feet. Again!
// ============================================================
const Fetch = {
  ball: null, mesh: null, n: 0,
  init() {
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd8f23a, roughness: 0.6 }));
    this.mesh.castShadow = true; this.mesh.visible = false; scene.add(this.mesh);
  },
  // room to run: on the sand, in the parks, on the island
  roomy(x, z) {
    if (z > BEACH_Z0 && z < SHORE_Z + 2 && x > -50 && x < JX0 - 5) return true;
    for (const S of SUPERS) if (S.d === 'G' && x > S.x0 && x < S.x1 && z > S.z0 && z < S.z1) return true;
    if (typeof PK !== 'undefined' && nearPalmKey(x, z)) { const h = palmKeyHeight(x, z); if (h !== undefined && h > WATER_Y + 0.1 && pkDeckAt(x, z) === undefined) return true; }
    return false;
  },
  can() { const P = Player; return !this.ball && Dog.mesh && Dog.state === 'follow' && !P.vehicle && P.state === 'foot' && !Acts.cur && Math.hypot(Dog.x - P.x, Dog.z - P.z) < 7 && this.roomy(P.x, P.z) && this.roomy(Dog.x, Dog.z); },
  // (close by him, T still sends him home)
  prompt(key) { if (!this.can()) return null; const near = Math.hypot(Dog.x - Player.x, Dog.z - Player.z) < 2; return `${key('E')} Throw the ball for Rocco${near ? `  ·  ${key('T')} Send him home` : ''}`; },
  tryT() { if (!this.can() || Math.hypot(Dog.x - Player.x, Dog.z - Player.z) >= 2) return false; Dog.toggle(); return true; },
  interact() {
    if (!this.can()) return false;
    const P = Player, yaw = CameraRig.yaw + Math.PI, d = rand(14, 22), dir = yaw + rand(-0.08, 0.08);
    let tx = P.x + Math.sin(dir) * d, tz = P.z + Math.cos(dir) * d;
    // (not into the sea, not out of the park)
    for (let k = 0; k < 12 && !this.roomy(tx, tz); k++) { tx = P.x + (tx - P.x) * 0.8; tz = P.z + (tz - P.z) * 0.8; }
    const y0 = P.y + 1.6;
    this.ball = { ph: 'air', t: 0, T: 1.1, x0: P.x, z0: P.z, y0, tx, tz, x: P.x, y: y0, z: P.z };
    this.mesh.visible = true;
    Dog.state = 'fetch'; Dog.wag = 1;
    P.anim.over = POSES.prShot || null; P.anim.overW = POSES.prShot ? 1 : 0; this.throwT = 0.5;
    if (this.n < 2) HUD.toast('Go on then! Fetch!');
    return true;
  },
  // where Rocco wants to be while he fetches, and how fast (Dog.update asks)
  target(D) {
    const B = this.ball, P = Player;
    if (!B) { D.state = 'follow'; return { x: D.x, z: D.z, v: 0 }; }
    if (B.ph === 'air' || B.ph === 'down') return { x: B.tx, z: B.tz, v: 10 };
    if (B.ph === 'mouth') return { x: P.x + Math.sin(P.h) * 0.9, z: P.z + Math.cos(P.h) * 0.9, v: Math.min(5.5, 1.2 + Math.hypot(D.x - P.x, D.z - P.z) * 0.8) };
    return { x: D.x, z: D.z, v: 0 };
  },
  update(dt) {
    if (this.throwT > 0) { this.throwT -= dt; if (this.throwT <= 0 && !Acts.cur) { Player.anim.over = null; Player.anim.overW = 0; } }
    const B = this.ball;
    if (!B) return;
    const D = Dog, P = Player;
    B.t += dt;
    if (D.state !== 'fetch' || !Save.d.home.dogWith) { this.drop(); return; }
    if (B.ph === 'air') {
      const k = Math.min(1, B.t / B.T), gy = groundHeight(B.tx, B.tz) + 0.06;
      B.x = lerp(B.x0, B.tx, k); B.z = lerp(B.z0, B.tz, k); B.y = lerp(B.y0, gy, k) + Math.sin(k * Math.PI) * 4.5;
      if (k >= 1) { B.ph = 'down'; B.t = 0; if (Audio.ready && Audio.ctx) Audio.noise(Audio.ctx.currentTime, 0.05, 0.03, 'lowpass', 400, 1); }
    } else if (B.ph === 'down') {
      // (bouncing to a stop where it fell, until he gets there)
      B.y = groundHeight(B.x, B.z) + 0.06 + Math.abs(Math.sin(B.t * 9)) * 0.3 * Math.max(0, 1 - B.t * 1.6);
      if (Math.hypot(D.x - B.x, D.z - B.z) < 0.6) { B.ph = 'mouth'; B.t = 0; Audio.bark && Math.random() < 0.3 && Audio.bark(D.x, D.z); }
    } else if (B.ph === 'mouth') {
      // in his mouth, back to you
      const f = { x: Math.sin(D.h), z: Math.cos(D.h) };
      B.x = D.x + f.x * 0.48; B.z = D.z + f.z * 0.48; B.y = D.y + 0.66;
      if (Math.hypot(D.x - P.x, D.z - P.z) < 1.5) {
        B.ph = 'dropped'; B.t = 0; B.x = P.x + Math.sin(P.h) * 0.6; B.z = P.z + Math.cos(P.h) * 0.6; B.y = groundHeight(B.x, B.z) + 0.06;
        D.state = 'follow'; D.wag = 1; D.sit = 1;
        this.n++; Save.d.fetch = (Save.d.fetch || 0) + 1; Save.write();
        if (this.n === 1 || this.n % 5 === 0) HUD.toast(pick(['Good boy, Rocco!', 'He drops it at your feet and looks up. Again?', 'Rocco, tail going: again, again!']));
      }
    } else if (B.ph === 'dropped') {
      if (B.t > 2.5) this.drop();
    }
    this.mesh.position.set(B.x, B.y, B.z);
  },
  drop() { this.ball = null; this.mesh.visible = false; if (Dog.state === 'fetch') Dog.state = Save.d.home.dogWith ? 'follow' : 'home'; },
};
