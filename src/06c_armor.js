// ============================================================
// Armor: turrets that follow your aim, the main gun (a shell with a fiery trail that bursts where it lands) and
// the IFV's quick-firing cannon. The turret turns at its own pace (no snapping round), the gun can only elevate
// so far, and the main gun has to be reloaded between shots.
// ============================================================
const _arA = new THREE.Vector3(), _arB = new THREE.Vector3(), _arQ = new THREE.Quaternion(), _arM = new THREE.Matrix4();
const Armor = {
  shells: [], aim: { x: 0, y: 0, z: 0, ok: false },
  // where the crosshair (the middle of the screen) points: the first thing a ray from the camera meets
  aimPoint(v) {
    const cp = camera.position;
    camera.getWorldDirection(_arA);
    const R = Shots.cast(cp.x, cp.y, cp.z, _arA.x, _arA.y, _arA.z, 700, Player, v);
    this.aim.x = R.x; this.aim.y = R.y; this.aim.z = R.z; this.aim.ok = true;
    return this.aim;
  },
  // the player in a turret vehicle: the turret follows the crosshair, the left button fires
  control(v, dt, hold) {
    const T = v.model.turret;
    if (!T || v.dead) return;
    v.reloadT = Math.max(0, (v.reloadT || 0) - dt);
    const A = this.aimPoint(v);
    this.steerTurret(v, A.x, A.y, A.z, dt);
    if (hold) return;
    const S = Input.state, auto = T.kind === 'ifv' || T.kind === 'chin';
    if ((auto ? S.fire : S.firePressed) && v.reloadT <= 0) this.fire(v, true);
  },
  // turn the turret and lift the gun toward a world point, at the turret's own rates
  steerTurret(v, x, y, z, dt) {
    const T = v.model.turret;
    // the turret pivot in the world
    v.turret.updateMatrixWorld();
    _arB.setFromMatrixPosition(v.turret.matrixWorld);
    const dx = x - _arB.x, dz = z - _arB.z, dy = y - (_arB.y + T.gunPivot[1]);
    const want = wrapAngle(Math.atan2(dx, dz) - v.h);
    const d = wrapAngle(want - v.turretYaw), rate = T.traverse * dt;
    v.turretYaw = wrapAngle(v.turretYaw + clamp(d, -rate, rate));
    const el = clamp(Math.atan2(dy, Math.hypot(dx, dz)) + (v.slope || 0) * Math.cos(v.turretYaw), T.elev[0], T.elev[1]);
    v.gunPitch += clamp(el - v.gunPitch, -0.6 * dt, 0.6 * dt);
  },
  muzzle(v, out, dir) {
    const T = v.model.turret;
    v.gunG.updateMatrixWorld(true);
    out.set(0, 0, T.muzzle).applyMatrix4(v.gunG.matrixWorld);
    v.gunG.getWorldQuaternion(_arQ);
    dir.set(0, 0, 1).applyQuaternion(_arQ).normalize();
    return out;
  },
  fire(v, byPlayer) {
    const T = v.model.turret, mbt = T.kind === 'mbt' || T.kind === 'spg';
    v.reloadT = T.reload;
    const m = new THREE.Vector3(), dir = new THREE.Vector3();
    this.muzzle(v, m, dir);
    // the rocket launcher: a ripple of six from the pod, a quarter of a second apart
    if (T.kind === 'mlrs') {
      const A = byPlayer ? this.aimPoint(v) : { x: m.x + dir.x * 300, y: m.y + dir.y * 300, z: m.z + dir.z * 300 };
      v.gunG.updateMatrixWorld(true);
      for (let k = 0; k < 6; k++) {
        const p = new THREE.Vector3(-0.85 + (k % 6) * 0.34, 0.25 + (k % 2) * 0.38, T.muzzle).applyMatrix4(v.gunG.matrixWorld);
        const dx = A.x - p.x + rand(-4, 4), dy = A.y - p.y + rand(-1, 3), dz = A.z - p.z + rand(-4, 4), d = Math.hypot(dx, dy, dz) || 1;
        this.shells.push({ x: p.x, y: p.y, z: p.z, dx: dx / d, dy: dy / d, dz: dz / d, sp: 120, t: 0, kind: 'rocketL', v, byPlayer, life: 6, delay: k * 0.25 });
      }
      if (byPlayer) { FX.shake = Math.max(FX.shake, 0.25); Player.lastFiredAt = Game.time; Police.crime('shots', v.x, v.z); }
      return;
    }
    // a little spread on the cannon, none on the main gun
    if (!mbt) { dir.x += rand(-0.008, 0.008); dir.y += rand(-0.006, 0.006); dir.z += rand(-0.008, 0.008); dir.normalize(); }
    FX.muzzle(m.x, m.y, m.z, dir.x, dir.y, dir.z, mbt ? 4 : 1.4);
    if (mbt) { for (let k = 0; k < 10; k++) FX.smoke(m.x + rand(-1, 1), m.y + rand(-0.4, 0.6), m.z + rand(-1, 1), 0.55, 1.4); FX.dust(v.x, v.y + 0.2, v.z, 14); }
    v.recoil = mbt ? 0.55 : 0.08;
    if (byPlayer) { FX.shake = Math.max(FX.shake, mbt ? (T.kind === 'spg' ? 0.6 : 0.45) : 0.06); Player.lastFiredAt = Game.time; Police.crime('shots', v.x, v.z); }
    if (mbt) { Audio.explosion(m.x, m.z); Audio.gunshot('marksman', m.x, m.z, byPlayer); } else Audio.gunshot('rifle', m.x, m.z, byPlayer);
    // the round: a fast shell (main gun) or a tracer burst, travelling for real so you see it go
    this.shells.push({ x: m.x, y: m.y, z: m.z, dx: dir.x, dy: dir.y, dz: dir.z, sp: mbt ? 420 : 300, t: 0, mbt, spg: T.kind === 'spg', v, byPlayer, life: mbt ? (T.kind === 'spg' ? 3 : 1.6) : 1.3 });
    // the hull rocks back
    if (mbt) { v.susp.pv -= Math.cos(v.turretYaw) * 0.9; v.susp.rv += Math.sin(v.turretYaw) * 0.9; v.asleep = false; }
  },
  update(dt) {
    if (!this.mesh) {
      this.mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd8a0 }), 24);
      this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
    }
    let n = 0;
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i], step = s.sp * dt;
      // a rocket waiting its turn in the ripple; when it goes, a flash and smoke at the tube
      if (s.delay > 0) { s.delay -= dt; if (s.delay <= 0) { FX.muzzle(s.x, s.y, s.z, s.dx, s.dy, s.dz, 1.6); FX.smoke(s.x, s.y, s.z, 1.2, 1.2); Audio.gunshot('shotgun', s.x, s.z, s.byPlayer); } continue; }
      s.t += dt;
      // a missile steers for its target and goes off when it gets close
      let prox = false;
      if (s.kind === 'missile' && s.target && s.t > 0.25) {
        const tg = s.target, h = tg.heli;
        if ((h && h.dead) || (!h && (tg.dead || tg.removed))) s.target = null;
        else {
          const tx = h ? h.x : tg.cx, ty = h ? h.y + 1.5 : tg.y + 1, tz = h ? h.z : tg.cz;
          const dx = tx - s.x, dy = ty - s.y, dz = tz - s.z, d = Math.hypot(dx, dy, dz) || 1;
          if (d < 5) prox = true;
          const k = Math.min(1, 3.2 * dt);
          s.dx += (dx / d - s.dx) * k; s.dy += (dy / d - s.dy) * k; s.dz += (dz / d - s.dz) * k;
          const l = Math.hypot(s.dx, s.dy, s.dz) || 1; s.dx /= l; s.dy /= l; s.dz /= l;
        }
      }
      const R = Shots.cast(s.x, s.y, s.z, s.dx, s.dy, s.dz, step, s.shooter || null, s.v);
      if (R.kind || s.t > s.life || prox) {
        const hx = R.kind ? R.x : s.x + s.dx * step, hy = R.kind ? R.y : s.y + s.dy * step, hz = R.kind ? R.z : s.z + s.dz * step;
        const by = s.byPlayer ? Player : null;
        if (s.mbt || s.kind === 'missile') Game.blast(hx, hy + 0.3, hz, s.spg ? 12 : s.kind === 'missile' ? 10 : 9, s.spg ? 1.7 : 1.4, by, null);
        else if (s.kind === 'rocket') Game.blast(hx, hy + 0.2, hz, 6.5, 1.0, by, null);
        else if (s.kind === 'rocketL') Game.blast(hx, hy + 0.2, hz, 9, 1.3, by, null);
        else {
          const cannon = s.kind === 'cannon';
          if (R.kind === 'car' && R.car) R.car.damage(cannon ? 55 : 70, s.byPlayer ? { isPlayer: true } : null);
          if (R.kind === 'body' && R.who && R.who.shot) R.who.shot(60, R.part, R.joint, s.dx, s.dy, s.dz, by, WEAPONS.rifle);
          if (R.kind === 'heli' && R.heli) Heli.damage(R.heli, cannon ? 45 : 60, by);
          FX.impact(hx, hy, hz); FX.sparks(hx, hy, hz, 5);
          if (Math.random() < (cannon ? 0.12 : 0.35)) Game.blast(hx, hy, hz, 2.2, 0.35, by, null);
        }
        // a shot from the air that hits one of the post's aircraft, or a wanted man's
        if (s.kind && s.kind !== 'cannon' && R.kind === 'car' && R.car && R.car.t.air) R.car.damage(400, null);
        this.shells.splice(i, 1);
        continue;
      }
      s.x += s.dx * step; s.y += s.dy * step; s.z += s.dz * step;
      if ((s.mbt && Math.random() < 0.7) || s.kind === 'rocket' || s.kind === 'missile' || s.kind === 'rocketL') FX.smoke(s.x - s.dx * 1.5, s.y - s.dy * 1.5, s.z - s.dz * 1.5, s.kind ? 1.1 : 0.7, s.kind ? 0.8 : 0.5);
      if (n < 24) { const len = s.mbt ? 2.6 : s.kind === 'rocket' || s.kind === 'missile' ? 1.4 : 3.4; setInst(this.mesh, n, s.x - s.dx * 1.2, s.y - s.dy * 1.2, s.z - s.dz * 1.2, Math.atan2(s.dx, s.dz), 1, 1, len, -Math.asin(clamp(s.dy, -1, 1))); n++; }
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true;
    // parked armor: turrets settle back to the front
    for (const v of Vehicles.list) {
      if (!v.turret || v.isPlayer || v.removed) continue;
      if (Math.abs(v.turretYaw) > 0.001 || Math.abs(v.gunPitch) > 0.001) { v.turretYaw = damp(v.turretYaw, 0, 0.4, dt); v.gunPitch = damp(v.gunPitch, 0, 0.6, dt); }
      v.reloadT = Math.max(0, (v.reloadT || 0) - dt);
    }
  },
};
