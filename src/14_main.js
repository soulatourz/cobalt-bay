// ============================================================
// Camera, game flow, main loop, boot
// ============================================================
const CameraRig = {
  yaw: Math.PI, pitch: 0.3, mode: 0, lookT: 9, tx: 0, ty: 0, tz: 0, init: false, side: 0,
  // V: near, far, close, and (in a car) the hood view
  cycle() {
    const v = Player.state === 'car' ? Player.vehicle : null, hood = !!(v && this.hoodOK(v));
    this.mode = (this.mode + 1) % (hood ? 4 : 3);
    if (this.mode === 3) HUD.toast('Hood camera (V again for the chase camera)');
  },
  hoodOK(v) { return !!CAR_DESIGNS[v.t.style] && !v.t.moto && !v.t.boat && !v.t.air && !v.t.tracked && !v.t.bus; },
  // the hood camera: sitting just ahead of the windscreen, riding every bump and lean of the car; the mouse looks
  // round (and it drifts back to straight ahead)
  _hq: new THREE.Quaternion(), _hd: new THREE.Vector3(), _hp: new THREE.Vector3(),
  hoodCam(v, dt, mdx, mdy, sens) {
    if (!v.hoodPt) {
      const D = CAR_DESIGNS[v.t.style], u = clamp(D.win.ws[1] + 0.03, 0, 0.97), top = v.model.top;
      const f = u * 24, i0 = Math.min(23, Math.floor(f)), y = lerp(top[i0], top[i0 + 1], f - i0);
      v.hoodPt = [0, y + 0.3, (u - 0.5) * v.t.L];
    }
    this.hYaw = clamp(wrapAngle((this.hYaw || 0) - mdx * sens), -2.4, 2.4);
    this.hPitch = clamp((this.hPitch || 0) - mdy * sens * (Save.d.settings.invertY ? -1 : 1), -0.5, 0.35);
    if (this.lookT > 1.3) { this.hYaw = damp(this.hYaw, 0, 3, dt); this.hPitch = damp(this.hPitch, 0, 3, dt); }
    const P = this._hp.set(v.hoodPt[0], v.hoodPt[1], v.hoodPt[2]);
    v.body.localToWorld(P);
    v.body.getWorldQuaternion(this._hq);
    const cp = Math.cos(this.hPitch - 0.04);
    const d = this._hd.set(Math.sin(this.hYaw) * cp, Math.sin(this.hPitch - 0.04), Math.cos(this.hYaw) * cp).applyQuaternion(this._hq);
    camera.position.copy(P);
    // the horizon tilts with the body as it leans
    camera.up.set(0, 1, 0).applyQuaternion(this._hq); this.upSet = true;
    camera.lookAt(P.x + d.x, P.y + d.y, P.z + d.z);
    this.tx = v.cx; this.ty = v.y + 1.3; this.tz = v.cz;
    this.yaw = v.h + Math.PI; this.pitch = 0.19;
    updateFoliage(P.x, P.y, P.z, v.cx, v.cz);
    const fov = (Save.d.settings.fov || 62) + 8 + clamp((v.speed - 15) / 40, 0, 1) * 3 * this.fxK();
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, 4, dt); camera.updateProjectionMatrix(); FX.resize(); }
  },
  // the camera-shake setting: 1 full, 0.4 reduced, 0 off (speed widening of the lens goes with it)
  fxK() { const k = Save.d.settings.shake; return k === undefined ? 1 : k; },
  // recoil: the view climbs and wanders a little with each shot
  kick(k) { this.pitch -= k * rand(0.75, 1.1); this.yaw += rand(-0.4, 0.4) * k; },
  // who counts as a threat for aim assist
  threat(p) { return !!(p.hostile || (p.cop && Police.heatLevel > 0) || p.state === 'fight' || p.state === 'gunfight' || p.state === 'cop' && Police.heatLevel > 0); },
  // aim assist: raising the gun swings the crosshair onto whoever is closest to it (threats from further off).
  // skip: not them; next: only someone dangerous, anywhere in the middle of the view (the next one after a kill)
  findSnap(skip, next) {
    const W = Arsenal.w, PL = Player;
    if (!W || !W.range || W.scope) return null;
    const cp = camera.position, f = this._f || (this._f = new THREE.Vector3());
    f.set(0, 0, -1).applyQuaternion(camera.quaternion);
    let best = null, bs = Infinity;
    for (const p of Peds.list) {
      if (p === skip || p.dead || p.removed || p.rag || p.state === 'leavecar' || p.state === 'down') continue;
      if (d2(p.x, p.z, PL.x, PL.z) > W.range * W.range) continue;
      const tx = p.x - cp.x, ty = p.y + 1.25 - cp.y, tz = p.z - cp.z, d = Math.hypot(tx, ty, tz);
      if (d < 1) continue;
      const ang = Math.acos(clamp((tx * f.x + ty * f.y + tz * f.z) / d, -1, 1));
      const th = this.threat(p);
      if (next && !th) continue;
      if (ang > (th ? (next ? 0.82 : 0.21) : 0.1)) continue;
      const sc = ang - (th ? 0.1 : 0) + d * 0.0015;
      if (sc >= bs) continue;
      if (!Shots.clear(PL.x, PL.y + 1.5, PL.z, p.x, p.y + 1.3, p.z)) continue;
      bs = sc; best = p;
    }
    return best;
  },
  // ---------- holding the aim keeps the crosshair on them (aim assist, mouse and keys) ----------
  // Raising the gun settles on whoever's nearest the crosshair; for as long as the aim is held the view stays on
  // them as they move. The mouse nudges within a little room round them (up for a head shot); pushed well past
  // them, the lock moves on to the next one that way, or lets go if there's nobody. It lets go of someone out of
  // range or out of the line of fire for a moment; when they're down for good it moves to the next threat in view.
  lockTo: null, lockYaw: 0, lockPitch: 0, lockAge: 0, lockBlind: 0, lockSeeT: 0,
  // the next one along from cur, the way the mouse pushed (py, pp: the push in yaw and pitch): whoever's nearest
  // in that direction, within about 50 degrees of them
  findNext(cur, py, pp) {
    const W = Arsenal.w, PL = Player;
    if (!W || !W.range) return null;
    const cp = camera.position;
    const yc = Math.atan2(-(cur.x - cp.x), -(cur.z - cp.z)), pc = Math.atan2(-(this.lockY(cur) - cp.y), Math.hypot(cur.x - cp.x, cur.z - cp.z));
    const pl = Math.hypot(py, pp) || 1, ux = py / pl, uy = pp / pl;
    let best = null, bs = Infinity;
    for (const p of Peds.list) {
      if (p === cur || p.dead || p.removed || p.rag || p.state === 'leavecar' || p.state === 'down') continue;
      if (d2(p.x, p.z, PL.x, PL.z) > W.range * W.range) continue;
      const tx = p.x - cp.x, tz = p.z - cp.z, hd = Math.hypot(tx, tz);
      if (hd < 1) continue;
      const dy = wrapAngle(Math.atan2(-tx, -tz) - yc), dp = Math.atan2(-(p.y + 1.25 - cp.y), hd) - pc, dist = Math.hypot(dy, dp);
      if (dist > 0.9 || dist < 0.01) continue;
      // (how squarely they lie the way it was pushed)
      const along = (dy * ux + dp * uy) / dist;
      if (along < 0.7) continue;
      const sc = dist * (1.6 - along) - (this.threat(p) ? 0.1 : 0);
      if (sc >= bs) continue;
      if (!Shots.clear(PL.x, PL.y + 1.5, PL.z, p.x, p.y + 1.3, p.z)) continue;
      bs = sc; best = p;
    }
    return best;
  },
  lock(p) { this.lockTo = p || null; this.lockYaw = 0; this.lockPitch = 0; this.lockAge = 0; this.lockBlind = 0; this.lockSeeT = 0; },
  // where on them the crosshair rests (lower when they're on the ground)
  lockY(p) { return p.rag || p.state === 'down' ? p.y + 0.35 : p.y + 1.25; },
  lockValid(p, dt) {
    const W = Arsenal.w, PL = Player;
    if (!p || p.dead || p.removed || !W || !W.range || W.scope) return false;
    if (d2(p.x, p.z, PL.x, PL.z) > (W.range * 1.2) ** 2) return false;
    this.lockSeeT -= dt;
    if (this.lockSeeT <= 0) {
      this.lockSeeT = 0.2;
      this.lockBlind = Shots.clear(PL.x, PL.y + 1.5, PL.z, p.x, this.lockY(p), p.z) ? 0 : this.lockBlind + 0.2;
    }
    return this.lockBlind < 1.0;
  },
  update(dt) {
    const PL = Player;
    const aimOn = PL.aiming && PL.state === 'foot';
    this.aimK = damp(this.aimK || 0, aimOn ? 1 : 0, aimOn ? 12 : 8, dt);
    let sens = 0.0026 * Save.d.settings.sens * lerp(1, 0.6, this.aimK) * (PL.scoped ? 0.32 : 1) * (PL.driveBy ? 0.8 : 1);
    const assist = Save.d.settings.aimAssist !== false;
    // aim friction: the crosshair drags a little while it is over someone dangerous
    if (assist && aimOn && PL.aimFoe && this.threat(PL.aimFoe) && !this.lockTo) sens *= 0.55;
    const inv = Save.d.settings.invertY ? -1 : 1;
    let mdx = Input.mdx, mdy = Input.mdy;
    if (HUD.wheelOpen) { mdx = 0; mdy = 0; }
    if (Math.abs(mdx) + Math.abs(mdy) > 0.5 || PL.driveBy) this.lookT = 0; else this.lookT += dt;
    if (this.upSet) { camera.up.set(0, 1, 0); this.upSet = false; }
    // in a tuning garage: the showroom camera
    if (Garages.session && Garages.camera(dt)) return;
    if (Dealer.session && Dealer.camera(dt)) return;
    if (Outfitter.session && Outfitter.camera(dt)) return;
    if (Barber.session && Barber.camera(dt)) return;
    if (Bowling.session && Bowling.camera(dt)) return;
    if (Wash.run && Wash.camera(dt)) return;
    if (Concert.watching && Concert.camera(dt)) return;
    if (Skydive.run && Skydive.camera(dt)) return;
    if (Fireworks.watch && Fireworks.camera(dt)) return;
    if (Karting.race && Karting.camera(dt)) return;
    if (Thrill.ride && Thrill.camera(dt)) return;
    if (PalmKey.flight && PalmKey.camera(dt)) return;
    if (Parasail.ride && Parasail.camera(dt)) return;
    if (WaterSki.ride && WaterSki.camera(dt)) return;
    if (Pool.on && Pool.camera(dt)) return;
    if (Horses.ride && Horses.camera(dt)) return;
    if (Blimp.ride && Blimp.camera(dt)) return;
    if (DriveThru.eat && PL.vehicle && DriveThru.camera(dt)) return;
    {
      const hv = PL.state === 'car' ? PL.vehicle : null;
      if (this.mode === 3 && hv && this.hoodOK(hv) && !PL.driveBy) { this.hoodCam(hv, dt, mdx, mdy, sens); return; }
    }
    // (the hood view only exists in a car: anywhere else it's the near view)
    const mode = this.mode === 3 ? 0 : this.mode;
    const flying = PL.vehicle && PL.vehicle.t.air;
    const pMin = flying ? (PL.vehicle.t.air === 'jet' ? -1.3 : -0.9) : lerp(-0.3, -1.0, Math.max(this.aimK, PL.driveBy || (PL.vehicle && PL.vehicle.turret) ? 0.6 : 0)), pMax = flying ? 1.35 : 1.15;
    // the aim lock (aim assist; not through a scope or out of a car window): on a fresh aim, and when popping up
    // or leaning out of cover
    if (!(aimOn && assist && !IS_TOUCH && !PL.scoped && !PL.driveBy)) this.lockTo = null;
    else if (!this.wasAim || this.snapRequest) this.lock(this.findSnap());
    this.snapRequest = false;
    this.wasAim = aimOn;
    if (this.lockTo && !this.lockValid(this.lockTo, dt)) this.lock(this.lockTo.dead ? this.findSnap(this.lockTo, true) : null);
    if (this.lockTo) {
      // the mouse: a nudge within the room round them, or pushed past it, on to the next one that way (or free)
      this.lockYaw -= mdx * sens; this.lockPitch += mdy * sens * inv;
      if (Math.abs(this.lockYaw) > 0.17 || Math.abs(this.lockPitch) > 0.17) {
        const oy = this.lockYaw, op = this.lockPitch, next = this.findNext(this.lockTo, oy, op);
        this.lock(next);
        // (nobody that way: the view carries on from where it was pushed)
        if (!next) { this.yaw = wrapAngle(this.yaw + oy); this.pitch = clamp(this.pitch + op, pMin, pMax); }
      }
    }
    if (this.lockTo) {
      const p = this.lockTo, cp = camera.position, tx = p.x - cp.x, ty = this.lockY(p) - cp.y, tz = p.z - cp.z, hd = Math.hypot(tx, tz);
      const k = this.lockAge < 0.25 ? 26 : 16;
      this.yaw = dampAngle(this.yaw, wrapAngle(Math.atan2(-tx, -tz) + this.lockYaw), k, dt);
      this.pitch = clamp(damp(this.pitch, clamp(Math.atan2(-ty, hd), -0.9, 0.9) + this.lockPitch, k, dt), pMin, pMax);
      this.lockAge += dt;
    } else {
      this.yaw = wrapAngle(this.yaw - mdx * sens);
      this.pitch = clamp(this.pitch + mdy * sens * inv, pMin, pMax);
    }
    // looking through a scope: from the shooter's eye
    if (PL.scoped && PL.state === 'foot') {
      const J = PL.rig.pts, cp = Math.cos(this.pitch);
      const fx = -Math.sin(this.yaw) * cp, fy = -Math.sin(this.pitch), fz = -Math.cos(this.yaw) * cp;
      camera.position.set(J[J_HEAD * 3] + fx * 0.12, J[J_HEAD * 3 + 1] + 0.05 + fy * 0.12, J[J_HEAD * 3 + 2] + fz * 0.12);
      camera.lookAt(camera.position.x + fx, camera.position.y + fy, camera.position.z + fz);
      this.tx = PL.x; this.ty = PL.y + 1.6; this.tz = PL.z;
      const sf = Arsenal.w.scopeFov || 14; if (Math.abs(camera.fov - sf) > 0.05) { camera.fov = sf; camera.updateProjectionMatrix(); FX.resize(); }
      return;
    }
    let tx, ty, tz, dist, fovAdd = 0, side = 0;
    const v = Player.state === 'car' ? Player.vehicle : null;
    if (v && v.t.air) {
      // aircraft: further back; a helicopter is followed from behind, the jet goes where the camera looks
      const sp = Math.hypot(v.vx, v.vz, v.vy), jet = v.t.air === 'jet';
      const follow = !jet || v.onGround;
      if (follow && this.lookT > 1.3 && (sp > 1.5 || this.lookT > 3.5) && !(v.turret && Input.state.aim)) {
        this.yaw = dampAngle(this.yaw, v.h + Math.PI, clamp(sp / 8, 1.2, 4), dt);
        this.pitch = damp(this.pitch, jet ? 0.12 : 0.3, 1.4, dt);
      }
      dist = (jet ? 16 : v.t.L * 0.62 + 7.5) * [1, 1.4, 0.75][mode];
      tx = v.cx + v.vx * 0.03; ty = v.y + (jet ? 4.2 : (v.model.roofY || 2.5) + 0.8); tz = v.cz + v.vz * 0.03;
      fovAdd = (clamp((sp - 30) / 140, 0, 1) * 10 + (v.ab ? 5 : 0)) * this.fxK();
    } else if (v) {
      const sp = v.speed;
      // when the car slides, swing round toward where it is actually going so drifts read on screen
      let follow = v.h;
      if (sp > 4 && v.fwd > 0) follow = v.h + clamp(wrapAngle(Math.atan2(v.vx, v.vz) - v.h), -0.9, 0.9) * 0.55;
      if (this.lookT > 1.3 && (sp > 1.5 || this.lookT > 3.5) && !v.turret) {
        this.yaw = dampAngle(this.yaw, follow + Math.PI, clamp(sp / 6, 1.6, 5.5), dt);
        this.pitch = damp(this.pitch, mode === 1 ? 0.32 : 0.19, 1.6, dt);
      }
      const L = v.t.L;
      dist = [L + 3.2, L + 7.5, L + 1.3][mode] + clamp(sp / 45, 0, 1) * 1.1;
      tx = v.cx + v.vx * 0.05; ty = v.y + 1.3 + (mode === 1 ? 0.9 : 0) + Math.max(0, v.model.roofY - 1.45) * 0.7; tz = v.cz + v.vz * 0.05;
      const boosting = v.boost && Save.d.perks.turbo && Player.boostFuel > 0 && v.throttle > 0;
      // a touch of widening at speed, no more (a real lens doesn't zoom out when you go faster)
      fovAdd = (clamp((sp - 12) / 40, 0, 1) * 5 + (boosting ? 4 : 0)) * this.fxK();
    } else {
      dist = [4.3, 7.0, 2.9][mode];
      const a = Player.anim;
      if (a && a.guard > 0.4) dist += 0.7 * a.guard;
      // in a fight, drift round to a three-quarter view so both fighters stay in frame
      const foe = Player.state === 'foot' && a.guard > 0.5 ? Player.nearestFoe(4) : null;
      if (foe && this.lookT > 0.8) {
        const fh = Math.atan2(foe.x - Player.x, foe.z - Player.z);
        const opts = [fh + Math.PI + 0.62, fh + Math.PI - 0.62];
        const pickH = Math.abs(wrapAngle(opts[0] - this.yaw)) < Math.abs(wrapAngle(opts[1] - this.yaw)) ? opts[0] : opts[1];
        this.yaw = dampAngle(this.yaw, pickH, 2.2, dt);
        this.pitch = damp(this.pitch, 0.24, 2, dt);
      }
      tx = Player.x; ty = Player.y + 1.55 - 0.5 * (a ? a.crouch : 0); tz = Player.z;
      // swimming: on the head at the surface, on the body under water
      if (Player.state === 'swim' && Player.sw) { const sw = Player.sw; ty = sw.climb ? Player.y + 1.4 : sw.pelvis + (sw.under ? 0.35 : 0.62); }
      // under a parachute: back far enough to see the canopy
      if (Player.chute) { dist = 10; ty = Player.y + 3.2; }
      side = Player.rag || Player.state === 'entering' || Player.state === 'exiting' ? 0 : mode === 1 ? 0.25 : 0.42;
      if (Player.rag) ty = Player.y + 0.9;
      if (Player.state === 'exiting' || Player.state === 'entering') ty = Player.y + 1.4;
      // doing something on the spot: the activity frames it (how far back, how high, what to look at)
      if (Player.state === 'act' && Acts.cur && Acts.cur.st && Acts.cur.st.view) {
        const V = Acts.cur.st.view;
        dist = V.dist; ty = Player.y + V.ty; side = V.side || 0;
        if (V.at) { tx = V.at[0]; tz = V.at[1]; }
      }
      fovAdd = Player.sprinting && Player.speed > 5 && !Player.raised ? 4 * this.fxK() : 0;
      // in cover: pulled in a little, over whichever shoulder the player last slid toward
      if (Player.cover) {
        const c = Player.cover, tgx = -c.nz, tgz = c.nx, rx0 = Math.cos(this.yaw), rz0 = -Math.sin(this.yaw);
        if (c.peek) this.coverSide = Math.sign(c.peek * (tgx * rx0 + tgz * rz0)) || 1;
        else if (Math.abs(Player.vx * tgx + Player.vz * tgz) > 0.4) this.coverSide = Math.sign((Player.vx * tgx + Player.vz * tgz) * (tgx * rx0 + tgz * rz0)) || 1;
        dist = Math.min(dist, 3.6); side = 0.62 * (this.coverSide || 1);
      }
      // over the shoulder while aiming
      const k = this.aimK;
      if (k > 0.001) { dist = lerp(dist, 2.3, k); side = lerp(side, 0.68 * (Player.cover ? (this.coverSide || 1) : 1), k); ty = lerp(ty, Player.y + 1.74 - (Player.crouch ? 0.32 : 0), k); fovAdd -= 12 * k; }
    }
    if (v && PL.driveBy) fovAdd -= 6;
    this.side = damp(this.side, side, 6, dt);
    if (!this.init) { this.tx = tx; this.ty = ty; this.tz = tz; this.init = true; }
    const k = v ? 18 : 20;
    this.tx = damp(this.tx, tx, k, dt); this.ty = damp(this.ty, ty, k * (this.aimK > 0.5 ? 1 : 0.6), dt); this.tz = damp(this.tz, tz, k, dt);
    // over-the-shoulder: shift the look point to the camera's right
    const back = Input.state.lookBehind && (this.aimK || 0) < 0.3 && !PL.driveBy && Game.state === 'play';
    this.backK = damp(this.backK || 0, back ? 1 : 0, 14, dt);
    const yawV = this.yaw + Math.PI * smooth01(this.backK), pitV = lerp(this.pitch, 0.16, this.backK);
    const rx = Math.cos(yawV), rz = -Math.sin(yawV);
    tx = this.tx + rx * this.side; ty = this.ty; tz = this.tz + rz * this.side;
    const cp = Math.cos(pitV), sp2 = Math.sin(pitV);
    let cx = tx + Math.sin(yawV) * cp * dist, cy = ty + sp2 * dist, cz = tz + Math.cos(yawV) * cp * dist;
    const hit = raycastStatic(this.tx, ty, this.tz, cx, cy, cz);
    if (hit < 1) {
      // pull in front of walls, but never inside the car we're following
      const minK = v ? Math.min(1, (v.t.L / 2 + 1.4) / dist) : 0.12;
      const kk = Math.max(minK, hit - 0.05);
      cx = tx + (cx - tx) * kk; cy = ty + (cy - ty) * kk; cz = tz + (cz - tz) * kk;
      if (v && kk <= minK + 0.01) cy = Math.max(cy, ty + 1.1);
    }
    const gh = Math.max(groundHeight(cx, cz), floorAt(cx, cz, cy));
    if (cy < gh + 0.45) cy = gh + 0.45;
    // swimming at the surface (or standing at the water's edge): the camera stays out of the water
    // (and diving, it stays under with you)
    if (!v) {
      const cws = waterSurfaceAt(cx, cz), diving = Player.state === 'swim' && Player.sw && Player.sw.under;
      if (cws > -50) { if (!diving && cy < cws + 0.3) cy = cws + 0.3; else if (diving && cy > cws - 0.25) cy = cws - 0.25; }
    }
    camera.position.set(cx, cy, cz);
    // inside a shop the camera stays in the room
    if (!v && Interiors.inside) Interiors.clampCamera(camera);
    if (!v && Burglary.inside) Burglary.clampCam(camera);
    // inside the station: the camera stays under the ceiling
    if (!v && inPHQBuilding(Player.x, Player.z) && inPHQBuilding(camera.position.x, camera.position.z)) camera.position.y = Math.min(camera.position.y, PHQ.CY - 0.15);
    // and in the post's buildings
    if (!v) Hotel.clampCam(camera);
    if (!v && inBaseArea(Player.x, Player.z)) for (const b of BASE.bldgs) if (b.walk && b.ceilY && Player.x > b.x0 && Player.x < b.x1 && Player.z > b.z0 && Player.z < b.z1) { camera.position.y = Math.min(camera.position.y, b.ceilY - 0.15); camera.position.x = clamp(camera.position.x, b.x0 + 0.5, b.x1 - 0.5); camera.position.z = clamp(camera.position.z, b.z0 + 0.5, b.z1 - 0.5); break; }
    // speed and road buzz
    let shake = FX.shake * 0.3;
    if (v) shake += (clamp((v.speed - 28) / 40, 0, 1) * 0.008 + (v.onGround ? v.surfBump * v.speed * 0.0015 : 0)) * (1 - 0.75 * (v.t.prem || 0));
    shake *= this.fxK();
    if (shake > 0) { camera.position.x += rand(-shake, shake); camera.position.y += rand(-shake, shake) * 0.6; camera.position.z += rand(-shake, shake); }
    // jammed right up against the player (a wall behind them in a small room): look the way the camera faces rather
    // than at the back of their head, so the crosshair still points where they aim
    {
      const jd = Math.hypot(camera.position.x - tx, camera.position.z - tz), fk = v ? 0 : 1 - smooth01((jd - 0.7) / 1.1);
      let lx = tx, ly = ty + 0.25 * (1 - this.aimK), lz = tz;
      if (fk > 0.001) { lx = lerp(lx, camera.position.x - Math.sin(yawV) * cp * 8, fk); ly = lerp(ly, camera.position.y - sp2 * 8, fk); lz = lerp(lz, camera.position.z - Math.cos(yawV) * cp * 8, fk); }
      camera.lookAt(lx, ly, lz);
    }
    // a few drinks in: the world sways a little, and it wears off over a couple of minutes
    if (PL.tipsy > 0.01) {
      const t = Game.time || 0, k = PL.tipsy;
      camera.rotation.z += Math.sin(t * 0.9) * 0.045 * k;
      camera.position.x += Math.sin(t * 0.63) * 0.12 * k; camera.position.y += Math.sin(t * 0.81) * 0.05 * k;
      PL.tipsy = Math.max(0, PL.tipsy - dt * 0.008);
    }
    updateFoliage(camera.position.x, camera.position.y, camera.position.z, this.tx, this.tz);
    const fov = (Save.d.settings.fov || 62) + fovAdd;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, this.aimK > 0.03 || PL.driveBy ? 11 : 4, dt); camera.updateProjectionMatrix(); FX.resize(); }
  },
  title(t) {
    const cx = 8 * P, cz = 5 * P;
    const a = t * 0.035 + 2.2;
    camera.position.set(cx + Math.cos(a) * 300, 120, cz + Math.sin(a) * 300);
    camera.lookAt(cx, 55, cz);
  },
};

const _blastCand = [];
window.pointFree = pointFree; window.districtAt = districtAt; window.onRoad = onRoad;
const Game = {
  state: 'loading', time: 0, over: false, waypoint: null, holdControls: false, saveT: 0, started: false,
  addCash(n) {
    Save.d.cash = Math.max(0, Save.d.cash + n);
    if (n > 0) { Save.d.stats.earned += n; const c = $('cash'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  },
  stat(name) { Save.d.stats[name] = (Save.d.stats[name] || 0) + 1; },
  // ---------- flow ----------
  start() {
    if (this.state !== 'title') return;
    Audio.init(); Audio.resume();
    $('title').hidden = true; $('hud').hidden = false;
    this.state = 'play';
    if (!IS_TOUCH) Input.requestLock();
    Input.focusGame();
    CameraRig.yaw = Player.h + Math.PI; CameraRig.init = false;
    if (!this.started) {
      this.started = true;
      if (!window.__cbNoHome) Homes.spawnAtHome();
      const gift = this.giftNote();
      if (Save.d.story === 0) setTimeout(() => { if (!Missions.active && Save.d.story === 0) Missions.startStory(0); }, gift ? 7000 : 1800);
      else Missions.refreshGivers();
      HUD.hint('move', IS_TOUCH ? 'Left stick to move, drag on the right to look. Tap Car next to a car to get in.' : 'WASD to move, Shift to sprint, Space to jump or vault, Ctrl to crouch. Press F next to a car to get in.');
    }
  },
  // what came with this version, said once when play starts: the money counts up in the corner
  giftNote() {
    const gift = Save.giftNote, bank = Save.bankNote, cars = Save.carsNote;
    if (!gift && !bank && !(cars && cars.length)) return false;
    Save.giftNote = false; Save.bankNote = false; Save.carsNote = null;
    setTimeout(() => {
      if (gift) {
        HUD.big('$1,000,000 in your account', 'And at home: a helicopter on the pad, and a garage full of cars, the Solenne GT among them', 'good');
        HUD.bigT = 6;
        Audio.cash && Audio.cash();
      } else if (bank) {
        HUD.big('Your money is in the bank', `${fmtMoney(Money.bank())} in your account, ${fmtMoney(Save.d.cash)} in cash. Pay by card anywhere; ATMs at the banks and gas stations.`, 'good');
        HUD.bigT = 7;
      } else {
        HUD.big(cars.length > 1 ? 'Two new cars in your garage' : 'A new car in your garage', `${cars.join(' and ')}, at home with the rest`, 'good');
        HUD.bigT = 6;
        Audio.cash && Audio.cash();
      }
    }, 900);
    return true;
  },
  pause() {
    if (this.state !== 'play') return;
    this.state = 'pause';
    Input.releasePointer();
    $('pause').hidden = false; $('resetConfirm').hidden = true;
    HUD.showTab(HUD.pauseTab || 'pStats');
    Voices.pause(true);
    if (Audio.ctx) Audio.ctx.suspend().catch(() => {});
    Save.write();
  },
  resume() {
    if (this.state !== 'pause') return;
    $('pause').hidden = true;
    this.state = 'play';
    Audio.resume();
    Voices.pause(false);
    if (!IS_TOUCH && !Garages.session && !Dealer.session && !Outfitter.session) Input.requestLock();
    Input.focusGame();
  },
  openMap() {
    if (this.state !== 'play' && this.state !== 'pause') return;
    $('pause').hidden = true;
    this.state = 'map';
    Input.releasePointer();
    $('mapScreen').hidden = false;
    HUD.updateGPS(0);
    HUD.openBigMap();
  },
  closeMap() {
    if (this.state !== 'map') return;
    $('mapScreen').hidden = true;
    this.state = 'play';
    Audio.resume();
    if (!IS_TOUCH) Input.requestLock();
    Input.focusGame();
  },
  onKey(code, e) {
    if (this.state === 'failmenu') {
      if (e && e.repeat) return;
      if (code === 'Enter' || code === 'KeyR') Missions.retry(false);
      else if (code === 'Escape' || code === 'KeyQ') Missions.giveUp();
      else if (code === 'KeyS' && !$('failSkip').hidden) Missions.retry(true);
      return;
    }
    if (Garages.session && Garages.key(code, e)) return;
    if (Dealer.session && Dealer.key(code, e)) return;
    if (Outfitter.session && Outfitter.key(code, e)) return;
    if (Barber.session && Barber.session.menu && Barber.key(code, e)) return;
    if (Bowling.session && !HUD.shopOpen && this.state === 'play' && Bowling.key(code, e)) return;
    if (Pier.game && !HUD.shopOpen && this.state === 'play' && Pier.key(code, e)) return;
    if (Darts.game && !HUD.shopOpen && this.state === 'play' && Darts.key(code, e)) return;
    if (Tennis.m && !HUD.shopOpen && this.state === 'play' && Tennis.key(code)) return;
    if (WaterSki.ride && this.state === 'play' && WaterSki.key(code)) return;
    if (Arcade.on && this.state === 'play' && Arcade.key(code)) return;
    if (Pool.on && this.state === 'play' && Pool.key(code)) return;
    if (DanceOff.on && !HUD.shopOpen && this.state === 'play' && DanceOff.key(code)) return;
    if (MiniGolf.round && !HUD.shopOpen && this.state === 'play' && MiniGolf.key(code, e)) return;
    if (Course.round && !HUD.shopOpen && this.state === 'play' && Course.key(code, e)) return;
    if (Casino.open) { Casino.key(code); return; }
    if (Scratch.on) { if (!(e && e.repeat)) Scratch.key(code); return; }
    if (Skate.key(code, e)) return;
    if (this.state === 'play' && !HUD.shopOpen && !(e && e.repeat) && Detect.key(code)) return;
    if (Burglary.mini) { if (!(e && e.repeat)) Burglary.key(code); return; }
    if (Photo.on) { if (!(e && e.repeat)) Photo.key(code); return; }
    if (Dating.key(code, e)) return;
    // (V126: O switches who you play)
    if (code === 'KeyO' && this.state === 'play' && !HUD.shopOpen && !(e && e.repeat)) { Duo.switchKey(); return; }
    // (V174: hands up)
    if (code === 'KeyU' && this.state === 'play' && !HUD.shopOpen && !(e && e.repeat)) { Surrender.toggle(); return; }
    // (V201: H on foot: grab someone as a shield, or let them go; in a car it's still the lights)
    if (code === 'KeyH' && this.state === 'play' && !HUD.shopOpen && !(e && e.repeat) && !Player.vehicle && (Shield.key() || Takedown.key())) return;
    // (V127: L, the camera)
    // (V158: Shift+L, going live)
    if (code === 'KeyL' && e && e.shiftKey && this.state === 'play' && !HUD.shopOpen && !e.repeat) { Live.toggle(); return; }
    if (code === 'KeyL' && this.state === 'play' && !HUD.shopOpen && !(e && e.repeat)) { Photo.open(); return; }
    if (HUD.shopOpen) {
      if (code === 'Escape') HUD.closeShop();
      const n = /^Digit[1-9]$/.test(code) ? +code.slice(5) - 1 : undefined;
      // (and the key's spent: it doesn't pick a weapon too once the panel's shut)
      if (n !== undefined && HUD.shopItems) { HUD.buy(HUD.shopItems[n]); Input.pressed.delete(code); }
      return;
    }
    // the map: pan, zoom, centre, clear the waypoint
    if (this.state === 'map' && HUD.mapKey(code)) return;
    // the pause menu: step through the tabs
    if (this.state === 'pause' && (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyQ' || code === 'KeyE')) { HUD.stepTab(code === 'ArrowLeft' || code === 'KeyQ' ? -1 : 1); return; }
    if (code === 'Escape' || code === 'KeyP') {
      if (this.state === 'map') this.closeMap();
      else if (this.state === 'play') this.pause();
      else if (this.state === 'pause') this.resume();
      return;
    }
    if (code === 'KeyM') { if (this.state === 'play') this.openMap(); else if (this.state === 'map') this.closeMap(); return; }
    if (this.state !== 'play') return;
    if ((code === 'KeyR' || code === 'KeyQ') && Player.vehicle && !Player.driveBy) Audio.nextStation(code === 'KeyQ' ? -1 : 1);
    if (code === 'KeyT' && !Wash.run && !Hopp.tryT() && !MudPit.tryT() && !Lowride.tryT() && !Transit.tryT() && !StreetRace.tryT() && !Drags.tryT() && !Regatta.tryT() && !WaterSki.tryT() && !Carshow.tryT() && !Skydive.tryNo(code) && !Hoops.tryT(code) && !Fetch.tryT() && !Wash.tryStart() && !Fuel.tryFill() && !DriveThru.tryT() && !Wear.tryT()) this.toggleTaxi();
  },
  toggleTaxi() {
    const v = Player.vehicle;
    if (Missions.job && Missions.job.kind === 'taxi') { Missions.endJob(false, 'Fares stopped'); return; }
    if (Missions.job && CityJobs.handles(Missions.job.kind)) { Missions.endJob(false, 'Off duty'); return; }
    if (v && v.t.taxi && !Missions.active && !Missions.job) Missions.startJob('taxi');
    else if (v && CityJobs.kindFor(v) && !Missions.active && !Missions.job && v.driver === 'player') Missions.startJob(CityJobs.kindFor(v));
  },
  // ---------- vehicles ----------
  tryEnter() {
    if (Player.state !== 'foot' || (!Player.onGround && Player.chuteOK)) return;
    const v = Vehicles.nearestEnterable(Player.x, Player.z, 3.2);
    if (!v || v.dead) return;
    // a boat: you step straight aboard from the pontoon, the jetty or the shallows (there's no door to walk round to,
    // and her side is out over the water)
    if (v.t.boat) { Player.vx = Player.vz = 0; this.enterVehicle(v); return; }
    // (V175: a floatplane on the water: step onto the float and in, once it's yours to take)
    if (v.t.floats && v.onWater && !v.locked) { Player.vx = Player.vz = 0; this.enterVehicle(v); return; }
    // (V124: a locked parked car: the slim jim, the key cloner or the window first, 10zt2_theft.js)
    if (CarTheft.gate(v)) return;
    Player.beginEnter(v);
  },
  // the player has sat down: the car is theirs
  enterVehicle(v) {
    const pl = Player;
    const stolen = !v.counted && !v.missionCar, wasParked = !!v.parked;
    if (stolen && wasParked && v.tracker) { v.stolenAt = Game.time; v.trackSlow = 0; HUD.hint('tracker', 'This car has a GPS tracker. Drive slowly and it tells the police where it is: keep it moving, or have it pulled at Bayside Auto Salvage.'); }
    if (!v.counted && !v.missionCar) { v.counted = true; this.stat('stolen'); }
    v.ai = null; v.driver = 'player'; v.isPlayer = true; v.asleep = false; v.parked = false; v.traffic = false; v.hideDriver = false; v.indicate = 0;
    if (v.policeUnit) { v.siren = false; }
    if (v.hqFleet || v.t.policeBoat || (v.t.police && v.t.moto && v.parked)) HQLife.onEnter(v);
    if (v.baseFleet || (v.t.mil && !v.milChecked)) { v.milChecked = true; BaseLife.onEnter(v); }
    v.roadblock = false; v.quietSiren = false;
    if (v.parkedSpot) { v.parkedSpot.car = null; v.parkedSpot = null; }
    if (v.drv) { Humans.release(v.drv.slot); v.drv = null; }
    pl.vehicle = v; pl.state = 'car'; pl.seq = null;
    // a parked car taken where people can see: some call it in; now and then its owner is close by
    if (stolen && v.parked !== undefined && wasParked && !v.policeUnit && !v.t.boat && !v.t.air && !v.t.mil && !v.owned && !v.myBoat && !v.display && !v.dealerStolen && !v.hqFleet && !v.baseFleet) {
      if (!v.alarmed) Police.crime('theft', v.x, v.z);
      if (Math.random() < 0.3) Brain.carOwner(v);
    }
    CameraRig.lookT = 9;
    Input.setTouchLabels(true);
    if (v.t.air === 'heli') HUD.hint('heli', IS_TOUCH ? 'Hold Drift to climb, Run to come down. The stick leans forward and back and turns. The rotors take a few seconds to spin up.' : 'Space climbs, Shift comes down. W and S lean forward and back, A and D turn. The rotors take a few seconds to spin up.' + (v.t.rockets ? ' Click fires the chin gun, right-click the rockets.' : ''));
    else if (v.t.boat) HUD.hint('boat', IS_TOUCH ? 'Push the stick up for the throttle, steer left and right. You can only get off near the shore.' : 'W for the throttle, S to back off, A and D steer. Shift opens it up. You can only get off near the shore or the jetty.');
    else if (v.t.floats) HUD.hint('seaplane', IS_TOUCH ? 'Push the stick up for throttle and steer on the water. Drag to look: in the air she flies where you look. Past ' + (Units.imp() ? '60 mph' : '97 km/h') + ' on the water, look up and she lifts off. Land on the water: slow, level, gently.' : 'W and S set the throttle; A and D steer on the water. In the air she flies where you look. Past ' + (Units.imp() ? '60 mph' : '97 km/h') + ' on the water, look up and she lifts off. Land on the water, slow and level and gently: there are no wheels.');
    else if (v.t.air === 'jet') HUD.hint('jet', IS_TOUCH ? 'Push the stick up for throttle. Drag to look: the jet flies where you look. Past ' + (Units.imp() ? '150 mph' : '245 km/h') + ' on the runway, look up to take off.' : 'W and S set the throttle, Shift is the afterburner. The jet flies where you look: past ' + (Units.imp() ? '150 mph' : '245 km/h') + ' on the runway, look up to take off. Click fires the cannon, right-click a missile. Space brakes on the ground.');
    else HUD.hint('drive', IS_TOUCH ? 'Push the stick up to drive, down to brake. Hold Drift for the handbrake.' : 'W to drive, S to brake and reverse, Space for the handbrake. E horn, H headlights, C looks behind, R or Q changes the radio.');
  },
  releaseCar(v, sp) {
    v.isPlayer = false; v.driver = null; v.throttle = 0; v.steer = 0; v.boost = false; v.handbrake = sp < 9;
  },
  finishExit(v, x, z, h) {
    this.releaseCar(v, v.speed);
    Player.vehicle = null;
    // (V65: out of a car up on a road deck, onto the deck)
    Player.place(x, z, h, v.onDeck ? v.y : undefined);
    Input.setTouchLabels(false);
  },
  exitVehicle(force) {
    const v = Player.vehicle;
    if (!v) return;
    const sp = v.speed;
    // off a boat: onto the nearest dry land, if there is any close enough
    if (v.t.boat) {
      const spot = Boat.landing(v);
      // (V181: with a scuba kit, out at sea and stopped: over the side)
      if (!spot && typeof Dive !== 'undefined' && Dive.overSide(v)) return;
      if (!spot) { HUD.toast(Dive.scuba ? 'Stop the boat first, then over the side' : 'Too far from shore to get off'); return; }
      this.releaseCar(v, 0);
      Player.vehicle = null;
      Player.place(spot[0], spot[1], v.h);
      Input.setTouchLabels(false);
      return;
    }
    // (V175: off the floatplane on the water: onto the float and across to the pier or the beach, as off a boat)
    if (v.t.floats && v.onGround && v.onWater) {
      const spot = Boat.landing(v);
      if (!spot) { HUD.toast('Too far from a jetty or the shore to get off: taxi up to one'); return; }
      this.releaseCar(v, 0);
      Player.vehicle = null;
      Player.place(spot[0], spot[1], v.h);
      Input.setTouchLabels(false);
      return;
    }
    if (v.t.air && (!v.onGround || v.y - (v.floorY || 0) > 1.5)) {
      const [ex, ez] = doorSpot(v, 1);
      this.releaseCar(v, sp);
      Player.vehicle = null;
      Player.place(ex, ez, v.h);
      Player.y = v.y + 1.2; Player.vx = v.vx * 0.6; Player.vz = v.vz * 0.6; Player.vy = Math.max(0, v.vy * 0.5); Player.onGround = false;
      Player.chuteOK = true;
      Input.setTouchLabels(false);
      HUD.hint('chute', 'Your parachute opens on its own. Steer it with the movement keys.');
      return;
    }
    if (!force && sp <= 9) { if (Player.state === 'car') Player.beginExit(); return; }
    const cands = [doorSpot(v, 1), doorSpot(v, -1), v.local(0, v.t.L / 2 + 1), v.local(0, -v.t.L / 2 - 1)];
    let [ex, ez] = cands[0];
    // (V65: exitFree: up on a road deck, a spot on the deck, not out over the parapet)
    for (const [x, z] of cands) if (exitFree(v, x, z, 0.4)) { ex = x; ez = z; break; }
    this.releaseCar(v, sp);
    Player.vehicle = null;
    Player.place(ex, ez, v.h);
    Player.y = Math.max(v.y, groundHeight(ex, ez));
    Input.setTouchLabels(false);
    if (sp > 9 && !force) {
      // diving out of a moving car
      const sh = Math.sin(v.h), ch = Math.cos(v.h), S = Player.rig.S;
      Player.anim.seat = 0; Player.anim.update(0.016, 0, S);
      Player.rig.fk(Player.anim.p, rootMatrix(Player.rig.root, ex, Player.y, ez, v.h, S));
      Player.knock(v.vx * 0.6 + ch * 3, v.vz * 0.6 - sh * 3, 2.5);
      Player.rd.ignoreCar = v; Player.rd.ignoreT = 0.5;
      Player.hurt(Math.min(35, sp * 0.7), 'bail');
    }
  },
  npcBail(v) {
    if (v.noBail || v.driver !== 'npc' || v.isPlayer) return;
    const look = (v.drv && v.drv.look) || (v.ai && v.ai.look) || randomLook();
    if (v.speed < 4) Peds.fromCar(v, 1, look, 'flee');
    else {
      const [x, z] = doorSpot(v, 1);
      const p = Peds.spawnAt(x, z, { look, h: v.h });
      p.state = 'flee'; p.timer = rand(6, 10); p.flee.x = Player.x; p.flee.z = Player.z;
    }
    v.ai = null; v.driver = null; v.throttle = 0; v.handbrake = true;
  },
  // near misses, drifts and miles at speed: Focus and driving skill
  driveExtras(v, dt) {
    if (!v.onGround) return;
    const sp = v.speed;
    if (sp > 15) Skills.add('driving', sp * dt / 1500);
    if (sp > 10 && v.slip > 5) { Player.addFocus(dt * 0.012); Skills.add('driving', dt * 0.05); }
    const now = performance.now();
    for (const o of Vehicles.list) {
      if (o === v || o.dead || o.removed) continue;
      const dx = o.cx - v.cx, dz = o.cz - v.cz;
      if (dx * dx + dz * dz > 9 * 9) { o.nmAlong = undefined; continue; }
      const rvx = v.vx - o.vx, rvz = v.vz - o.vz, rs = Math.hypot(rvx, rvz);
      if (rs < 16) { o.nmAlong = undefined; continue; }
      const along = (dx * rvx + dz * rvz) / rs, lat = Math.abs(dx * rvz - dz * rvx) / rs;
      const prev = o.nmAlong;
      o.nmAlong = along;
      if (prev === undefined || prev <= 0 || along > 0) continue;
      // just went past it, close but without touching
      if (lat < (v.t.Wd + o.t.Wd) / 2 + 1.0 && now - v.lastHit > 900 && this.time - (o.nmT || -9) > 4) {
        o.nmT = this.time;
        Audio.nearMiss(o.cx, o.cz, clamp(rs / 30, 0.5, 1.2));
        Player.addFocus(0.03);
        Skills.add('driving', 0.3);
      }
    }
  },
  onCarCrash(a, b, impact) {
    for (const [me, other] of [[a, b], [b, a]]) {
      if (!me.isPlayer) continue;
      other.lastPlayerHit = this.time;
      // only count it when the player drove into the unit, not when a unit rammed the player
      const toOther = (other.x - me.x) * me.vx + (other.z - me.z) * me.vz;
      if (other.policeUnit && !other.dead && impact > 4 && me.speed > 5 && me.speed > other.speed && toOther > 0) Police.crime('crashCop', other.x, other.z);
      if (other.ai && other.ai.mode === 'traffic' && impact > 6 && Math.random() < 0.5) Audio.horn(other.x, other.z, 0.6);
    }
  },
  onExplosion(v) {
    const x = v.x, z = v.z;
    const byPlayer = !!(v.lastPlayerHit && this.time - v.lastPlayerHit < 12);
    if ((v.driver === 'npc' && !v.isPlayer) || v.drvDead) {
      v.drvDead = false;
      const p = Peds.ejectDriver(v);
      if (!p.dead) p.die(rand(-1, 1), 1, rand(-1, 1), J_PEL, 60);
      p.rd.push(J_PEL, rand(-2, 2), 5, rand(-2, 2));
      v.driver = null;
      if (byPlayer) Police.crime(v.policeUnit ? 'killCop' : 'killPed', x, z);
    }
    if (v.paxLook && !v.isPlayer) {
      const look = v.clearPassenger();
      const p = new Ped(v.x, v.z, { look, h: v.h, state: 'fly' });
      p.anim.seat = 1; p.anim.update(0.016, 0, p.rig.S);
      p.rig.fk(p.anim.p, seatRoot(p.rig.root, v, -1, p.rig.S));
      p.die(-Math.cos(v.h), 1, Math.sin(v.h), J_PEL, 60);
      p.rd.ignoreCar = v; p.rd.ignoreT = 0.5;
    }
    if (v.isPlayer && v.paxLook && Missions.onPaxKilled) Missions.onPaxKilled(v);
    v.gunner = null;
    if (Player.vehicle === v) {
      v.clearPassenger();
      this.exitVehicle(true);
      Player.knock(rand(-4, 4), rand(-4, 4), 6);
      Player.hurt(55, 'explosion');
    }
    this.blast(x, v.y + 0.8, z, 9, 0.9, byPlayer ? Player : null, v);
    if (byPlayer) Police.crime(v.policeUnit ? 'wreckCop' : 'explosion', x, z);
  },
  // a bang: grenades and burning cars. Hurts and throws people, damages cars, flattens street furniture
  blast(x, y, z, r = 7.5, power = 1, owner = null, skip = null) {
    Birds.scare(x, z, 90); Waders.scare(x, z, 160);
    if (owner === Player) StoreRob.onBlast(x, y, z);
    if (!skip) { FX.explosion(x, y, z); Audio.explosion(x, z); }
    const cd = Math.hypot(camera.position.x - x, camera.position.z - z);
    FX.shake = Math.max(FX.shake, clamp(1.3 - cd / 35, 0, 1));
    for (const p of [...Peds.list]) {
      if (p.removed || p.state === 'leavecar') continue;
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
      if (d > r) continue;
      const k = 1 - d / r, nx = dx / (d || 1), nz = dz / (d || 1);
      if (p.dead) { if (p.rd) { p.rd.settled = false; p.rd.calm = 0; p.rd.push(J_PEL, nx * 9 * k, 5 * k, nz * 9 * k); } continue; }
      p.hp -= 230 * k * power;
      if (p.hp <= 0) {
        p.die(nx, 0.6, nz, J_PEL, 90);
        p.rd.push(J_PEL, nx * 10 * k, 4 + 4 * k, nz * 10 * k); p.rd.push(J_HEAD, nx * 6 * k, 3 * k, nz * 6 * k);
        if (owner === Player) { Police.crime(p.cop ? 'killCop' : 'killPed', p.x, p.z); this.stat('kills'); }
      } else if (!p.rag) {
        Body.ragdoll(p, nx * 9 * k, 3 + 4 * k, nz * 9 * k, 0.8);
        p.state = 'fly'; p.timer = 0;
        if (p.tag && Missions.onPedHurt) Missions.onPedHurt(p);
      }
    }
    if (!Player.vehicle && !Player.rag && !this.over && Math.abs(Player.y + 1 - y) < r + 2) {
      const dx = Player.x - x, dz = Player.z - z, d = Math.hypot(dx, dz);
      if (d < r) { const k = 1 - d / r; Player.knock(dx / (d || 1) * 8 * k, dz / (d || 1) * 8 * k, 4 * k + 2); Player.hurt(Math.max(0, 95 * k * power - Player.armor * 0.3 * k), 'explosion'); }
    }
    for (const o of [...Vehicles.list]) {
      if (o === skip || o.removed) continue;
      const dx = o.cx - x, dz = o.cz - z, d = Math.hypot(dx, dz);
      if (d > r + 2.5 || Math.abs(o.y + 1 - y) > r + 3) continue;
      const k = clamp(1 - d / (r + 2.5), 0, 1);
      o.damage(650 * k * power, owner === Player ? { isPlayer: true } : null);
      if (owner === Player) o.lastPlayerHit = this.time;
      o.vx += dx / (d || 1) * 7 * k; o.vz += dz / (d || 1) * 7 * k; o.w += rand(-1.5, 1.5) * k; o.asleep = false;
      if (k > 0.62 && !o.dead && !skip) o.explode();
    }
    for (const h of Heli.list) {
      if (h.dead) continue;
      const d = Math.hypot(h.x - x, h.y + 1.6 - y, h.z - z);
      if (d < r + 3) Heli.damage(h, 900 * (1 - d / (r + 3)) * power, owner);
    }
    Grid.query(x - r, z - r, x + r, z + r, _blastCand);
    for (const c of _blastCand) {
      if (c.dead || c.isBox || !c.ref) continue;
      const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz);
      if (d > r * 0.7) continue;
      if (c.kind === 'lamp') breakLamp(c.ref, dx * 3, dz * 3);
      else if (c.kind === 'prop') breakSmall(c.ref, dx / (d || 1) * 8, dz / (d || 1) * 8, 7);
    }
    Peds.scare(x, z, 55, 9);
    if (owner === Player) Police.crime('explosion', x, z);
  },
  // someone sitting in a car got shot. returns true if it killed them
  riderShot(v, seat, shooter, dx, dy, dz, dmg) {
    const byPlayer = shooter === Player;
    if (seat === 'pax') {
      if (v.isPlayer || v.paxTough) {
        v.paxHp = (v.paxHp === undefined ? 100 : v.paxHp) - dmg;
        if (v.paxHp > 0) { if (!this.paxOwT || this.time - this.paxOwT > 4) { this.paxOwT = this.time; HUD.toast('Your passenger was hit'); } return false; }
      }
      if (v.paxDead) return false;
      v.paxDead = true;
      if (v.gunner && v.gunner.side < 0) v.gunner = null;
      if (Missions.onPaxKilled) Missions.onPaxKilled(v);
    } else {
      if (v.drvDead) return false;
      v.drvHp = (v.drvHp === undefined ? 60 : v.drvHp) - dmg;
      if (v.drvHp > 0) { if (v.ai) { v.ai.panic = 9; v.ai.cruise = 24; } return false; }
      v.drvDead = true;
      if (v.gunner && v.gunner.side > 0) v.gunner = null;
      v.ai = null; v.driver = null; v.throttle = 0; v.handbrake = false; v.boost = false; v.steer = rand(-0.5, 0.5); v.siren = false;
      if (Missions.onDriverKilled) Missions.onDriverKilled(v);
    }
    if (byPlayer) { Police.crime(v.policeUnit ? 'killCop' : 'killPed', v.x, v.z); this.stat('kills'); }
    return true;
  },
  // ---------- failure states ----------
  busted() {
    if (this.over) return;
    // (going out with a police officer: they have a word at the station)
    const cop = Perks.who('cuffed');
    // (V166: out in the city, not on a story job: booked into a cell at Police HQ; bail, time, or the slim jim)
    const sm = Missions.active;
    if (!cop && !(sm && !sm.def.auto) && typeof Jail !== 'undefined') {
      Save.d.stats.cuffed++;
      Loot.cuffed();
      Dating.abort('ko');
      const gave = typeof Surrender !== 'undefined' && Surrender.on; if (gave) Surrender.stop();
      const lost = this.loseCash(true, 0), spot = Jail.book(Police.heatLevel, gave);
      this.endRun('Cuffed', `Booked at Police HQ${lost ? ` · they kept the ${fmtMoney(lost)} you were carrying` : ''}`, spot, 0);
      return;
    }
    const fine = cop ? 0 : Math.min(Money.total(), Math.round(150 + Math.min(Money.total(), 50000) * 0.08));
    Save.d.stats.cuffed++;
    Loot.cuffed();
    Dating.abort('ko');
    // (V125: the cash on you is evidence: they keep it, marked notes and all)
    const lost = this.loseCash(!cop, fine);
    this.endRun('Cuffed', (cop ? `No fine: ${cop} had a word at the station` : `Fined ${fmtMoney(fine)}`) + (lost ? ` · they kept the ${fmtMoney(lost)} you were carrying` : '') + ' · back on the street outside Police HQ', City.places.police, fine);
  },
  knockedOut(cause) {
    if (this.over) return;
    // (going out with a nurse: they look after you)
    const nurse = Perks.who('hospital');
    const bill = nurse ? 0 : Math.min(Money.total(), Math.round(120 + Math.min(Money.total(), 50000) * 0.06));
    Save.d.stats.ko++;
    Dating.abort('ko');
    // (V125: someone went through your pockets while you were out)
    const lost = this.loseCash(!nurse, bill);
    const billTxt = (nurse ? `No bill: ${nurse} looked after you` : `Hospital bill ${fmtMoney(bill)}`) + (lost ? ` · the ${fmtMoney(lost)} you were carrying is gone` : '');
    this.endRun(cause === 'drown' ? 'Pulled out' : 'Out cold', cause === 'drown' ? `Someone dragged you out of the water · ${billTxt.replace(/^H/, 'h').replace(/^N/, 'n')}` : billTxt, City.places.hospital, bill);
  },
  // V125: what you lose (cash, and marked notes) when cuffed or knocked out; it goes once the fade's over
  loseCash(yes, cost) {
    this.loss = yes;
    return yes ? Math.max(0, Save.d.cash - cost) + (Save.d.marked || 0) : 0;
  },
  endRun(title, sub, place, cost, fromMenu) {
    const m = Missions.active;
    // (V186: on the news, it goes out how it ended)
    if (typeof News !== 'undefined') News.ended(title === 'Cuffed' ? 'custody' : 'down');
    if (!fromMenu && m && !m.def.auto) {
      // in a story job: no hospital yet, the retry screen comes up first
      this.over = true;
      HUD.big(title, 'Job failed', 'bad');
      Audio.fail();
      Missions.abortAll(title === 'Cuffed' ? 'You got cuffed.' : 'You were knocked out.', { title, sub, place, cost });
      return;
    }
    this.over = true;
    Missions.abortAll(null);
    HUD.big(title, sub, 'bad');
    Audio.fail();
    setTimeout(() => { $('fade').style.opacity = 1; }, 1800);
    setTimeout(() => {
      if (Player.vehicle) this.exitVehicle(true);
      Police.reset(); TrafficStops.reset(); Fuel.reset(); Money.reset(); MetroRun.reset(); Heist.lose();
      Money.take(cost);
      if (this.loss) { Game.addCash(-Save.d.cash); Save.d.marked = 0; this.loss = false; HUD.hint('bankit', 'Cash on you is lost when you\'re cuffed or knocked out. Bank it at an ATM.'); }
      Player.place(place.x, place.z, place.h);
      Player.health = 100;
      CameraRig.yaw = place.h + Math.PI; CameraRig.init = false;
      for (const p of [...Peds.list]) if (p.cop) p.remove();
      Save.write();
      $('fade').style.opacity = 0;
      this.over = false;
      Missions.refreshGivers();
    }, 2600);
  },
  finale() {
    Audio.pass();
    this.holdControls = true;
    $('fade').style.opacity = 1;
    setTimeout(() => {
      if (Player.vehicle) Player.vehicle.clearPassenger();
      HUD.big('The boat slips out', 'Juno and Ivo ride the tide out of Cobalt Bay. Your cut: $15,000. The city is still yours to run.', 'good');
      HUD.bigT = 7;
      $('fade').style.opacity = 0;
      this.holdControls = false;
      setTimeout(() => HUD.toast('Story complete. Races, fares, exports and stunt jumps are still open.'), 7000);
    }, 1600);
  },
  resetProgress() {
    if (Acts.cur) Acts.abort();
    Dating.reset();
    People.reset();
    Loot.reset();
    Chop.reset();
    Staff.reset();
    Duo.reset();
    Household.reset();
    Biz.reset();
    Save.reset();
    Homes.resetSave();
    Arsenal.cur = 'fists'; Arsenal.mag = {}; Arsenal.init(); Player.onSwitch();
    Missions.abortAll(null);
    Police.reset(); TrafficStops.reset();
    if (Player.vehicle) this.exitVehicle(true);
    const s = City.places.safehouse;
    Player.place(s.x, s.z, s.h); Player.health = 100;
    for (const t of City.tapes) Tapes.meshes[t.id].visible = true;
    HUD.cashShown = Save.d.cash;
    this.started = false;
    $('pause').hidden = true;
    this.state = 'play';
    this.started = true;
    const gift = this.giftNote();
    setTimeout(() => { if (!Missions.active && Save.d.story === 0) Missions.startStory(0); }, gift ? 7000 : 1500);
    if (!IS_TOUCH) Input.requestLock();
  },
  applyQuality() {
    const q = Save.d.settings.quality;
    const sh = q === 'high';
    // both settings keep the sun's shadows (Fast has fewer, coarser maps)
    if (!renderer.shadowMap.enabled) {
      renderer.shadowMap.enabled = true;
      scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
    }
    Cascades.setup();
    DynRes.scale = 1; DynRes.reset(3);
    Post.apply();
    FX.resize();
    Humans.setQuality();
    // car bodies are built for one detail level; rebuild them for the new one (cars already out keep theirs)
    let stale = false;
    for (const k in CarModels) if (!k.endsWith('@far') && CarModels[k].hiQ !== sh) { delete CarModels[k]; stale = true; }
    if (stale) for (const k of Object.keys(VTYPES)) { buildCarModel(k); if (sh) buildCarModel(k, true); }
  },
  // ---------- time: slow motion for Focus, the weapon wheel, big crashes and the instant a shot kills ----------
  ts: 1, slowT: 0, hitStopT: 0, rawDt: 1 / 60,
  timeScale(raw) {
    let t = 1, rec = 4.5;
    if (Player.focusOn) t = 0.38;
    if (HUD.wheelOpen) t = Math.min(t, 0.22);
    if (this.slowT > 0) { this.slowT -= raw; t = Math.min(t, 0.3); }
    // a kill's hit-stop is a blink, so it snaps back quickly
    if (this.hitStopT > 0) { this.hitStopT -= raw; t = Math.min(t, 0.12); this.fastRec = 0.3; }
    if (this.fastRec > 0) { this.fastRec -= raw; rec = 16; }
    this.ts = t < this.ts ? damp(this.ts, t, 45, raw) : damp(this.ts, t, rec, raw);
    if (this.ts > 0.995) this.ts = 1;
    return this.ts;
  },
  hitStop(sec) { this.hitStopT = Math.max(this.hitStopT, sec); },
  // run something a little later, on the game's own clock (real seconds, but only while the game runs)
  timers: [],
  later(sec, fn) { this.timers.push({ t: sec, fn }); },
  // a quick fade to black and back (sleeping, working out, a haircut)
  fade(sec = 0.8) {
    const f = $('fade'); if (!f) return;
    f.style.opacity = 1;
    this.later(Math.max(0.45, sec), () => { f.style.opacity = 0; });
  },
  slowMo(sec) { this.slowT = Math.max(this.slowT, sec); if (!Player.focusOn) Audio.muffle(sec); },
  // the player's bullets landed: shooting skill, Focus for headshots and kills, a blink of hit-stop on a kill
  onPlayerHit(killed, head) {
    Skills.add('shooting', killed ? (head ? 0.6 : 0.35) : 0.08);
    if (head) Player.addFocus(killed ? 0.12 : 0.04);
    else if (killed) Player.addFocus(0.06);
    if (killed && !Player.focusOn && Player.state === 'foot') this.hitStop(0.045);
  },
  // ---------- per frame ----------
  update(rawDt) {
    const dt = rawDt * this.timeScale(rawDt);
    this.rawDt = rawDt;
    this.time += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) { const T = this.timers[i]; T.t -= rawDt; if (T.t <= 0) { this.timers.splice(i, 1); T.fn(); } }
    Input.update(rawDt);
    const S = Input.state;
    // (in a tuning garage the keys work the menu)
    Garages.scrub(S); Dealer.scrub(S); Outfitter.scrub(S); Barber.scrub(S);
    // (the number keys pick from an open shop panel, not a weapon)
    if (HUD.shopOpen || Dating.panelOpen()) { S.weaponSlot = -1; S.weaponDelta = 0; }
    // Tab: the weapon wheel slows things down while you choose
    const wheelOk = this.state === 'play' && !this.over && !this.holdControls && !Garages.session && !Wash.run && (Player.state === 'foot' || Player.state === 'car') && !Player.rag;
    if (S.wheelHeld && wheelOk) { if (!HUD.wheelOpen) HUD.openWheel(); }
    else if (HUD.wheelOpen) HUD.closeWheel(wheelOk);
    if (HUD.wheelOpen) {
      HUD.wheelMove(Input.mdx, Input.mdy);
      if (S.weaponDelta) HUD.wheelStep(S.weaponDelta);
      S.weaponDelta = 0; S.weaponSlot = -1; S.fire = false; S.firePressed = false; S.attackPressed = false;
    }
    // player -> vehicle controls
    const v = Player.vehicle;
    if (v && Player.state !== 'car') { v.throttle = 0; v.steer = 0; v.handbrake = true; v.boost = false; }
    else if (v) {
      const hold = this.holdControls || this.over || !!Garages.session || !!Wash.run;
      v.throttle = hold ? 0 : Fuel.throttle(v, S.throttle);
      v.steer = hold ? 0 : S.steer;
      v.handbrake = hold ? true : S.handbrake;
      v.boost = !hold && S.boost;
      if (v.boost && Save.d.perks.turbo && v.throttle > 0 && Player.boostFuel > 0 && !v.t.air) {
        Player.boostFuel = Math.max(0, Player.boostFuel - dt * 0.32);
        if (Math.random() < 0.6) { const [bx, bz] = v.local(v.t.Wd / 2 - 0.45, -v.t.L / 2 - 0.15); FX.fire(bx, v.y + 0.3, bz, 0.5); }
      } else Player.boostFuel = Math.min(1, Player.boostFuel + dt * 0.1);
      if (Wash.run && (S.enterPressed || Input.pressed.has('KeyE'))) Wash.skip();
      else if (S.enterPressed && !this.over && !this.holdControls) this.exitVehicle(false);
      Save.d.stats.km += v.speed * dt / 1000;
      // H: headlights auto, high beam, off
      if (S.lightsPressed && !this.over) {
        Player.lightMode = ((Player.lightMode || 0) + 1) % 3;
        HUD.toast(['Headlights: auto', 'Headlights: high beam', 'Headlights: off'][Player.lightMode]);
        v.updateLights(true);
      }
      this.driveExtras(v, dt);
      if (v.t.air) Aircraft.control(v, dt, hold);
      if (v.turret) Armor.control(v, dt, hold);
      if (Police.heatLevel > 0) HUD.hint('heat', 'The police are after you. Stay out of their sight cones (on the map) until the bar under HEAT fills. A respray at Marlow Motors works too, if nobody is watching.');
    } else if (!this.over) {
      if (S.enterPressed && Acts.cur && !Casino.open) Acts.skip();
      else if (S.enterPressed && !Jail.interact() && !Coop.interact() && !JobPlan.interact() && !Pickpocket.interact() && !Dating.interact() && !Money.interactMug() && !Biz.interact() && !Fetch.interact() && !Homes.interact() && !Interiors.interact() && !HQLife.interact() && !BaseLife.interact() && !ResortLife.interact() && !Concert.interact() && !Match.interact() && !Money.interact() && !MetroRun.interact() && !Dealer.interact() && !Parking.interact() && !Tow.interact() && !Cinema.interact() && !Bowling.interact() && !Hotel.interact() && !Pier.interact() && !Volley.interact() && !Skydive.interact() && !Bungee.interact() && !Wedding.interact() && !Hoops.interact() && !Fest.interact() && !DrivingTest.interact() && !Zipline.interact() && !Golf.interact() && !Surf.interact() && !Carshow.interact() && !Balloon.interact() && !BeachRun.interact() && !Yoga.interact() && !Fireworks.interact() && !Karting.interact() && !Thrill.interact() && !PalmKey.interact() && !Seaplane.interact() && !Tennis.interact() && !Tags.interact() && !GunClub.interact() && !Smuggle.interact() && !Pelican.interact() && !Riders.interact() && !Bounty.interact() && !Fishing.interact() && !Events.interact() && !Wild.interact() && !Pets.interact() && !Glades.interact() && !Snorkel.interact() && !Kayak.interact() && !Horses.interact() && !Parasail.interact() && !MiniGolf.interact() && !Bonfire.interact() && !Beachday.interact() && !Marina.interact() && !Market.interact() && !Wear.interact() && !Chop.vanInteract() && !Staff.interact() && !Cabs.interact() && !Arcade.interact() && !Pool.interact() && !IceCream.interact() && !FightNight.interact() && !Blimp.interact() && !Motels.interact() && !Course.interact() && !Quads.interact() && !Freight.interact() && !RoadRage.interact() && !Bayguard.interact() && !Valet.interact() && !Detect.interact() && !Skate.interact() && !Burglary.interact() && !WaterTaxi.interact() && !Household.interact() && !People.interact() && !Brain.interact() && !Meals.interact()) this.tryEnter();
      if (Player.anim.guard > 0.6 && Player.state === 'foot') HUD.hint('fight', IS_TOUCH ? 'Tap Punch quickly for combos.' : 'Click or R to punch, keep pressing for combos. Q kicks. Hold right-click to block.');
    }
    if (S.maskPressed && !this.over) Mask.toggle();
    // (friends: where they are, before the cars move)
    Coop.update(dt);
    Traffic.update(dt);
    Police.update(dt);
    Garages.update(dt);
    Dealer.update(dt);
    Outfitter.update(dt);
    Heist.update(dt);
    Wash.update(dt);
    StreetRace.update(dt);
    Vehicles.update(dt);
    Tow.update(dt);
    Parking.update(dt);
    DriveThru.update(dt);
    Wear.update(dt);
    Market.update(dt);
    Barber.update(dt);
    Laundry.update(dt);
    Cinema.update(dt);
    Bowling.update(dt);
    Hotel.update(dt);
    Pier.update(dt);
    Marina.update(dt);
    Mods.update(dt);
    MetroRun.update(dt);
    Player.update(dt);
    Peds.update(dt);
    CarGuns.update(dt);
    Armor.update(dt);
    Aircraft.update(dt);
    Chute.update(dt);
    Grenades.update(dt);
    Pickups.update(dt);
    Humans.flush();
    Missions.update(dt);
    Homes.update(dt);
    Interiors.update(dt);
    HQLife.update(dt);
    BaseLife.update(dt);
    ResortLife.update(dt);
    CityLife.update(dt);
    Beach.update(dt);
    Beachday.update(dt);
    Volley.update(dt);
    Concert.update(dt);
    Skydive.update(dt);
    Hoops.update(dt);
    Fest.update(dt);
    Karaoke.update(dt);
    DrivingTest.update(dt);
    Golf.update(dt);
    Surf.update(dt);
    Carshow.update(dt);
    Balloon.update(dt);
    BeachRun.update(dt);
    Whales.update(dt);
    Yoga.update(dt);
    Fireworks.update(dt);
    Karting.update(dt);
    Thrill.update(dt);
    PalmKey.update(dt);
    Glades.update(dt); Gators.update(dt); Waders.update(dt);
    Hurricane.update(dt);
    Ridge.update(); Pets.update(dt); Wild.update(dt); Live.update(dt); Fishing.update(dt); Bounty.update(dt); Stocks.update(); Pelican.update(); Jail.update(dt); Riders.update(dt); Sharks.update(dt); Bikers.update(dt); Smuggle.update(dt); Yacht.update(dt); Drift.update(dt); SeaLife.update(dt); Surrender.update(dt); Seaplane.update(dt); Skyways.update(dt); Drags.update(dt); BikeShop.update(); Turf.update(dt); Dive.update(dt); DanceOff.update(dt); Regatta.update(dt); News.update(dt); Tennis.update(dt); GunClub.update(dt); Scooters.update(dt); Pickpocket.update(dt); Cabs.update(dt); Hitch.update(dt); Arcade.update(dt); SpeedTraps.update(dt); IceCream.update(dt); FightNight.update(dt); Shield.update(dt); Hopp.update(dt); Quads.update(dt); Repo.update(dt); RoadRage.update(dt); Takedown.update(dt); Blimp.update(dt); Motels.update(dt); Paps.update(dt); Oddities.update(dt); Course.update(dt); Sportsbook.update(dt); MudPit.update(dt); Scratch.update(dt); Bayguard.update(dt); Harbor.update(dt); Lowride.update(dt); WaterTaxi.update(dt); Transit.update(dt); Freight.update(dt); Blaze.update(dt); Skate.update(dt); Valet.update(dt); Parade.update(dt); Detect.update(dt); Burglary.update(dt);
    Snorkel.update(dt);
    Horses.update(dt);
    Parasail.update(dt);
    Wedding.update(dt);
    MiniGolf.update(dt);
    Bonfire.update(dt);
    Swimwear.update(dt);
    RealProp.update(dt);
    Clutter.update(dt);
    Birds.update(dt); LightCones.update(dt); Balconies.updateLife(dt); Litter.update(dt); Flora.windTick(); RoadSpray.update(dt); SkyLife.update(dt); SkyHeli.update(dt); Steam.update(dt);
    RealCar.tick();
    StoreRob.tick(dt);
    CarTheft.update(dt);
    Fetch.update(dt);
    Emergency.update(dt);
    Camps.update(dt);
    CartPushers.update(dt);
    Bodyguards.update(dt);
    Buskers.update(dt);
    Tourists.update(dt);
    Offices.update(dt);
    BeatCops.update(dt);
    Garbage.update(dt);
    CityJobs.update(dt);
    Deliveries.update(dt);
    Construction.update(dt);
    Brain.update(dt);
    Dating.update(dt);
    People.update(dt);
    Loot.update(dt);
    Chop.update(dt);
    Duo.update(dt);
    Feed.update(dt);
    Physique.update(dt);
    JobPlan.update(dt);
    Staff.update(dt);
    Household.update(dt);
    Biz.update(dt);
    Mask.update(dt);
    Banks.update(dt);
    Casino.update(dt);
    Stadium.update();
    Match.update(dt);
    TrafficStops.update(dt);
    Fuel.update(dt);
    Dirt.update(dt);
    StationsGfx.update();
    DriveGfx.update();
    Money.update(dt);
    MetroGfx.update();
    GarageGfx.update(dt);
    DealerGfx.update(dt);
    MarketGfx.update(dt);
    CinemaArt.update(dt);
    BowlArt.update(dt);
    HotelArt.update(dt);
    PierArt.update(dt);
    MarinaArt.update(dt);
    FX.update(dt);
    updateBrokenProps(dt, Player.x, Player.z);
    CameraRig.update(rawDt);
    Underwater.update(Player);
    Shots.update(dt);
    Weather.update(dt);
    Instruments.update();
    Tools.update(dt);
    updateTimeOfDay(dt, Player);
    Fireworks.light();
    Underwater.apply();
    updateWorldFx(this.time);
    this.updateHeadlight();
    // context prompt
    let prompt = null;
    const key = k => (IS_TOUCH ? '' : `<span class="key">${k}</span>`);
    if (Acts.cur) { prompt = Casino.open ? null : Acts.prompt(key); if (prompt && Dating.onCruise() && !Dating.talk) { const dp = Dating.prompt(key); if (dp) prompt = `${prompt} &nbsp; ${dp}`; } }
    else if (!Player.vehicle && Player.state === 'foot' && !this.over && (Player.onGround || !Player.chuteOK)) {
      const nv = Vehicles.nearestEnterable(Player.x, Player.z, 3.2);
      const pp = Parking.prompt(key);
      const cp = Jail.prompt(key) || Coop.prompt(key), hp = cp || Shield.promptHeld(key) || JobPlan.prompt(key) || Takedown.prompt(key) || Pickpocket.prompt(key) || Dating.promptE(key) || Money.promptMug(key) || Biz.prompt(key) || Fetch.prompt(key) || Homes.prompt(key) || Interiors.prompt(key) || HQLife.prompt(key) || BaseLife.prompt(key) || ResortLife.prompt(key) || Concert.prompt(key) || Match.prompt(key) || Money.prompt(key) || MetroRun.prompt(key) || Dealer.prompt(key) || pp || Tow.prompt(key) || Cinema.prompt(key) || Bowling.prompt(key) || Hotel.prompt(key) || Pier.prompt(key) || Volley.prompt(key) || Skydive.prompt(key) || Bungee.prompt(key) || Wedding.prompt(key) || Hoops.prompt(key) || Fest.prompt(key) || DrivingTest.prompt(key) || Zipline.prompt(key) || Golf.prompt(key) || Surf.prompt(key) || Carshow.prompt(key) || Balloon.prompt(key) || BeachRun.prompt(key) || Yoga.prompt(key) || Fireworks.prompt(key) || Karting.prompt(key) || Thrill.prompt(key) || Snorkel.prompt(key) || Kayak.prompt(key) || Horses.prompt(key) || Parasail.prompt(key) || MiniGolf.prompt(key) || Bonfire.prompt(key) || PalmKey.prompt(key) || Seaplane.prompt(key) || Tennis.prompt(key) || Tags.prompt(key) || GunClub.prompt(key) || Yacht.prompt(key) || Smuggle.prompt(key) || Pelican.prompt(key) || Riders.prompt(key) || Bounty.prompt(key) || Fishing.prompt(key) || Events.prompt(key) || Wild.prompt(key) || Pets.prompt(key) || Glades.prompt(key) || Beachday.prompt(key) || Marina.prompt(key) || Market.prompt(key) || Wear.prompt(key) || Chop.vanPrompt(key) || Staff.promptE(key) || Cabs.promptE(key) || Arcade.prompt(key) || Pool.prompt(key) || IceCream.promptE(key) || FightNight.promptE(key) || Blimp.promptE(key) || Motels.promptE(key) || Course.promptE(key) || Quads.promptE(key) || Freight.promptE(key) || RoadRage.promptE(key) || Bayguard.promptE(key) || Valet.promptE(key) || Detect.promptE(key) || Skate.promptE(key) || Burglary.promptE(key) || WaterTaxi.promptE(key) || Household.promptE(key) || People.promptE(key) || Brain.prompt(key) || Meals.prompt(key) || Shield.prompt(key);
      // (a car on show at the dealer's: its own line, with the steal in it)
      if (hp && (cp || !(nv && !nv.dead && !nv.display && d2(nv.x, nv.z, Player.x, Player.z) < 2.2 * 2.2 && !(Homes.nearSpot && Homes.nearSpot.dog)))) prompt = hp;
      else if (nv && !nv.dead) {
        prompt = nv.rental && nv.t.scoot ? `${key('F')} Ride the ${nv.t.name}: ${Scooters.price()}` : `${key('F')} ${CarTheft.verb(nv) || (nv.driver === 'npc' ? 'Take the' : nv.owned ? (nv.t.air ? 'Fly your' : 'Drive your') : 'Get in the')} ${nv.t.name}`;
        // (at the meter beside your car: both)
        if (pp && hp === pp) prompt = `${pp} &nbsp; ${prompt}`;
      }
    } else if (Player.vehicle && Hopp.prompt(key)) prompt = Hopp.prompt(key);
    else if (Player.vehicle && MudPit.prompt(key)) prompt = MudPit.prompt(key);
    else if (Player.vehicle && Lowride.prompt(key)) prompt = Lowride.prompt(key);
    else if (Player.vehicle && Transit.prompt(key)) prompt = Transit.prompt(key);
    else if (Player.vehicle && StreetRace.prompt(key)) prompt = StreetRace.prompt(key);
    else if (Player.vehicle && Drags.prompt(key)) prompt = Drags.prompt(key);
    else if (Player.vehicle && Regatta.prompt(key)) prompt = Regatta.prompt(key);
    else if (Player.vehicle && Carshow.prompt(key)) prompt = Carshow.prompt(key);
    else if (Player.vehicle && Wash.prompt(key)) prompt = Wash.prompt(key);
    else if (Player.vehicle && Garages.prompt(key)) prompt = Garages.prompt(key);
    else if (Player.vehicle && Fuel.prompt(key)) prompt = Fuel.prompt(key);
    else if (Player.vehicle && DriveThru.prompt(key)) prompt = DriveThru.prompt(key);
    else if (Player.vehicle && Wear.carPrompt(key)) prompt = Wear.carPrompt(key);
    else if (Player.vehicle && Parking.carPrompt()) prompt = Parking.carPrompt();
    else if (Player.vehicle && Fishing.boatPrompt(key)) prompt = Fishing.boatPrompt(key);
    else if (Player.vehicle && Player.vehicle.t.taxi && !Missions.job && !Missions.active) prompt = `${key('T')} Start taxi fares`;
    else if (Player.vehicle && CityJobs.promptFor(Player.vehicle) && !Missions.job && !Missions.active) prompt = `${key('T')} ${CityJobs.promptFor(Player.vehicle)}`;
    if (IS_TOUCH && Player.vehicle && Player.vehicle.t.taxi && !Missions.job && !Missions.active) prompt = 'Tap here to start taxi fares';
    if (IS_TOUCH && Player.vehicle && CityJobs.promptFor(Player.vehicle) && !Missions.job && !Missions.active) prompt = 'Tap here: ' + CityJobs.promptFor(Player.vehicle).toLowerCase();
    // (someone to chat up: Y, beside whatever E does here)
    if (!Acts.cur && !Player.vehicle && Player.state === 'foot' && !this.over) { const dp = Dating.prompt(key); if (dp) prompt = prompt && !IS_TOUCH ? `${prompt} &nbsp; ${dp}` : prompt || dp; }
    // (not under the weapon wheel, or over the tuning garage's menu)
    if (Garages.session || Dealer.session || Outfitter.session || (Barber.session && Barber.session.menu) || HUD.wheelOpen) prompt = null;
    HUD.prompt(prompt);
    HUD.update(rawDt);
    Audio.update(rawDt);
    Save.d.stats.time += dt;
    // health only comes back on its own up to half, a few seconds after the last hit; faster while still or in cover.
    // past that it takes a first-aid kit
    {
      const P = Player;
      if (P.health > 0 && P.health < 50 && this.time - (P.lastHurt || -99) > 5 && !this.over) {
        const still = P.vehicle ? P.vehicle.speed < 22 : (P.speed < 0.8 || P.cover || P.crouch);
        P.health = Math.min(50, P.health + dt * (still ? 2.6 : 1.2));
      }
    }
    this.saveT += dt;
    if (this.saveT > 20) { this.saveT = 0; Save.write(); }
    Input.endFrame();
  },
  updateHeadlight() {
    const sp = Vehicles.spot, v = Player.vehicle;
    // (in a tuning garage it's the light over the turntable)
    if (Garages.keyLight(sp)) return;
    // (V70: at a concert, on foot, it's the wash on the band)
    if (typeof Concert !== 'undefined' && Concert.washOn) return;
    // (V95: at karaoke, the spot on the singer)
    if (typeof Karaoke !== 'undefined' && Karaoke.washOn) return;
    if (typeof Bonfire !== 'undefined' && Bonfire.washOn) return;
    if (sp.angle !== 0.55) { sp.angle = 0.55; sp.penumbra = 0.6; sp.decay = 1.2; }
    const mode = Player.lightMode || 0;
    if (v && !v.dead && mode !== 2 && (Time.night > 0.2 || mode === 1)) {
      const fx = Math.sin(v.h), fz = Math.cos(v.h), hi = mode === 1;
      sp.position.set(v.cx + fx * (v.t.L / 2), v.y + 0.9, v.cz + fz * (v.t.L / 2));
      sp.target.position.set(v.cx + fx * (hi ? 45 : 28), v.y + (hi ? 0.6 : 0), v.cz + fz * (hi ? 45 : 28));
      sp.target.updateMatrixWorld();
      sp.intensity = 55 * Math.max(Time.night, hi ? 0.35 : 0) * (hi ? 1.9 : 1);
      sp.distance = hi ? 110 : 70;
    } else sp.intensity = 0;
  },
  frame(dt) {
    // (if something throws mid-frame, the key presses are still cleared: a stuck E would throw every frame after)
    if (this.state === 'play') { try { this.update(dt); } catch (e) { Input.endFrame(); throw e; } }
    else if (this.state === 'title') {
      this.time += dt;
      CameraRig.title(this.time);
      updateTimeOfDay(0, { x: 8 * P, z: 5 * P });
      updateWorldFx(this.time);
      FX.update(dt);
      Vehicles.update(dt * 0);
    } else if (this.state === 'photo') {
      // (V127: the camera: the city holds still, the lens moves)
      Photo.update(dt);
      Input.endFrame();
    } else {
      // paused / map: keep the picture alive but frozen (a gamepad can still work the menus)
      Input.padMenus(dt);
      Input.endFrame();
    }
  },
};

// ---------- how long the boot takes, stage by stage ----------
// Every stage is timed, in ms, into window.__cbBootT (the perf tests read it): `stages` one by one, `total`, and
// `longest`, the longest the page went without handing the main thread back to the browser (a frozen page).
const Boot = {
  t0: 0, t: 0, free: 0, acc: 0, times: null,
  start() { this.times = window.__cbBootT = { stages: {}, total: 0, longest: 0 }; this.t0 = this.t = this.free = performance.now(); this.acc = 0; },
  // (a stage's time is its own work, the breaths it took in the middle left out)
  mark(name) { const t = performance.now(), T = Boot.times; T.stages[name] = (T.stages[name] || 0) + Math.round(Boot.acc + t - Boot.t); Boot.acc = 0; Boot.t = t; T.total = Math.round(t - Boot.t0); },
  // around each await of the boot: the stretch since the last one, then the clock restarts after it
  pause() { const T = Boot.times, t = performance.now(); T.longest = Math.max(T.longest, Math.round(t - Boot.free)); Boot.acc += t - Boot.t; },
  resume() { Boot.free = Boot.t = performance.now(); },
  // the main thread handed back to the browser for a moment, once it has been held a quarter of a second, so the
  // page never freezes for long while the city is built (scheduler.yield, or a message to itself: unlike a timer,
  // neither is slowed down in a tab in the background)
  async breathe() {
    if (!Boot.times || performance.now() - Boot.free < 250) return;
    Boot.pause();
    if (typeof scheduler !== 'undefined' && scheduler.yield) await scheduler.yield();
    else await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
    Boot.resume();
  },
  // a part of the build done: its time, then a breath if one's due
  async step(name) { Boot.mark(name); await Boot.breathe(); },
};

// ---------- boot ----------
async function boot(hotData) {
  window.__cbBoot = true;
  Boot.start();
  // (each stage timed, then a breath if one's due: Boot.step)
  const T = Boot.step;
  // building the city takes a few seconds: say how far along it is (a short pause lets the button repaint)
  const loadBtn = $('playBtn');
  const loading = async (label, pct) => { if (loadBtn) loadBtn.textContent = `${label}… ${pct}%`; Boot.pause(); await new Promise(r => setTimeout(r, 16)); Boot.resume(); };
  try {
    Save.load(hotData && hotData.save);
    if (hotData && typeof hotData.hour === 'number') Time.hour = hotData.hour; else Time.hour = 18.4;
    initRenderer(); await T('initRenderer');
    await loading('Laying out the streets', 5);
    genCity(); await T('genCity');
    PalmKey.layout();
    Pelican.layout();
    Yacht.layout();
    Glades.layout(); await T('Glades.layout');
    Ridge.layout(); await T('Ridge.layout');
    Riders.layout();
    decorateCity(); await T('decorateCity');
    Garages.layout(); await T('Garages.layout');
    Dealer.layout(); await T('Dealer.layout');
    Street.layout(); await T('Street.layout');
    Shops.layout(); await T('Shops.layout');
    Money.layout(); await T('Money.layout');
    Metro.layout(); await T('Metro.layout');
    impoundLayout(); Parking.layout(); await T('Parking.layout');
    // (V65: raised road decks, their boxes, piers and walkable slabs, before the collision is indexed: 02v_highway.js)
    Highway.layout(); await T('Highway.layout');
    Freight.layout(); await T('Freight.layout');
    buildCollision(); await T('buildCollision');
    initBlockGrid(); await T('initBlockGrid');
    await loading('Loading the art', 25);
    PhotoPeople.load();// (V231: the photo people's meshes)
    RealProp.load();  // (V109: the photo-scanned street furniture, fetched while the art loads)
    Boot.pause(); await Assets.load(); Boot.resume(); await T('Assets.load');
    await loading('Raising the buildings', 40);
    initSky(); await T('initSky');
    initEnvironment(); await T('initEnvironment');
    await RealProp.wait(12000); await T('RealProp');
    await buildWorld(); await T('buildWorld');
    HighwayArt.init(); await T('HighwayArt.init');
    await loading('Fuelling the cars', 70);
    FX.init(); await T('FX.init');
    Post.init(); await T('Post.init');
    Vehicles.init(); await T('Vehicles.init');
    RealCar.load();  // (V99: the artist-made car's model, fetched while the rest loads)
    // every car's body, built now so a new model never stalls a frame mid-game (30-70 ms each)
    // (V100: the artist-made car's model in before any car is made; past 20 s the start goes on without it)
    await RealCar.wait(20000); await T('RealCar');
    for (const k of Object.keys(VTYPES)) { buildCarModel(k); if (Save.d.settings.quality === 'high') buildCarModel(k, true); await Boot.breathe(); }
    await T('car models');
    MetroRun.init(); await T('MetroRun.init');
    await loading('Waking the city', 85);
    Humans.init(); await T('Humans.init');
    GunMeshes.init();
    Shots.init();
    Grenades.init();
    Arsenal.init();
    Player.init(); await T('weapons and player');
    PhotoPeople.start();   // (V231: their pictures, one after another; nothing waits for them)
    const s = City.places.safehouse;
    if (hotData && hotData.player) Player.place(hotData.player.x, hotData.player.z, hotData.player.h);
    else Player.place(s.x, s.z, s.h);
    // a car waiting outside the safehouse
    const starter = Vehicles.spawn('compact', s.x + 9, 7 * P + 6.0, Math.PI / 2, { parked: true, color: '#2a6f73' });
    starter.missionCar = false; starter.fuel = 0.8;
    // (V124: your own first car's unlocked, the key in it)
    starter.sec = 'modern'; starter.locked = false; starter.alarm = false; starter.tracker = false;
    Missions.init(); await Boot.breathe();
    CityJobs.init(); await Boot.breathe();
    Homes.init(); await Boot.breathe();
    HQLife.init(); await Boot.breathe();
    BaseLife.init(); await Boot.breathe();
    CityLife.init(); await Boot.breathe();
    Brain.init(); await Boot.breathe();
    Banks.init(); await Boot.breathe();
    Casino.init(); await Boot.breathe();
    Garages.init(); await Boot.breathe();
    Dealer.init(); await Boot.breathe();
    Outfitter.init(); await Boot.breathe();
    Heist.init(); await Boot.breathe();
    Loot.init(); await Boot.breathe();
    Chop.init(); await Boot.breathe();
    Staff.init(); await Boot.breathe();
    Household.init(); await Boot.breathe();
    Biz.init(); await Boot.breathe();
    // (playing together: connects in the background, if the page can)
    Coop.init();
    StreetRace.init();
    Beachday.init();
    Volley.init();
    Concert.init();
    Skydive.init();
    Bungee.init();
    Zipline.init();
    Golf.init();
    Surf.init();
    Balloon.init();
    BeachRun.init();
    Yoga.init();
    Fireworks.init();
    Karting.init();
    Thrill.init();
    PalmKey.init();
    Glades.init(); await T('Glades.init');
    Gators.init(); Waders.init(); await T('Gators+Waders.init');
    Hurricane.init(); await T('Hurricane.init');
    Ridge.init(); Wild.init(); await T('Ridge+Wild.init');
    Pets.init(); Live.init(); Fishing.init(); Causeway.init(); Bounty.init(); Pelican.init(); Riders.init(); Sharks.init(); Smuggle.init(); Yacht.init(); Drift.init(); SeaLife.init(); Seaplane.init(); Skyways.init(); Drags.init(); Turf.init(); Dive.init(); Regatta.init(); News.init(); Tennis.init(); WaterSki.init(); Tags.init(); GunClub.init(); Scooters.init(); Arcade.init(); Pool.init(); SpeedTraps.init(); FightNight.init(); Quads.init(); Blimp.init(); Motels.init(); Course.init(); MudPit.init(); Burglary.init(); Lowride.init(); WaterTaxi.init(); Freight.init(); Skate.init(); Parade.init(); Detect.init();
    Snorkel.init();
    Kayak.init();
    Horses.init();
    Parasail.init();
    MiniGolf.init();
    Bonfire.init();
    Fetch.init();
    Hoops.init();
    Fest.init();
    DrivingTest.init();
    Pickups.init(); await T('missions and city life');
    // shadow casting by area for the city-wide merged meshes (04ab_light)
    await Cull.scan(); await T('Cull.scan');
    HUD.init();
    Input.init();
    Voices.init(); await T('HUD and input');
    Boot.pause();
    window.claude?.hot?.snapshot?.(() => ({ save: Save.d, player: { x: Player.x, z: Player.z, h: Player.h }, hour: Time.hour }));
    Game.state = 'title';
    window.__cbReady = true;
    const btn = $('playBtn');
    btn.disabled = false;
    const returning = Save.d.story > 0 || Save.d.stats.time > 30;
    btn.textContent = returning ? 'Continue' : 'Play';
    btn.onclick = () => Game.start();
    window.addEventListener('keydown', e => { if (Game.state === 'title' && (e.code === 'Enter' || e.code === 'Space') && !btn.disabled) { e.preventDefault(); Game.start(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden && Game.state === 'play') Game.pause(); });
    // Ctrl crouches, and Ctrl+W closes a browser tab: save, and ask before leaving mid-game
    window.addEventListener('beforeunload', e => {
      Save.write();
      if (Game.started && (Game.state === 'play' || Game.state === 'failmenu')) { e.preventDefault(); e.returnValue = ''; }
    });
    $('prompt').addEventListener('click', () => {
      if (IS_TOUCH && Player.vehicle && (Player.vehicle.t.taxi || CityJobs.kindFor(Player.vehicle))) Game.toggleTaxi();
      else if (IS_TOUCH && !Player.vehicle) { const p = Dating.near(); if (p) Dating.startTalk(p); else { const s = Loot.salNear(); if (s) Loot.talkSal(s); else { const sg = Staff.gNear(); if (sg) Staff.talk(sg); else { const hh = Household.near(); if (hh) Household.talk(hh); else { const q = People.near(); if (q) People.startChat(q); } } } } }
    });
    // a returning player sees where they left off
    const played = Save.d.stats.time || 0, hrs = Math.floor(played / 3600), mins = Math.floor(played / 60) % 60;
    $('loadMsg').textContent = returning
      ? `Saved game: ${Save.d.story >= STORY.length ? 'story complete' : `story job ${Save.d.story + 1} of ${STORY.length}`} · ${fmtMoney(Money.total())} · ${hrs ? hrs + ' h ' : ''}${mins} min played`
      : 'Progress saves in this browser. ' + (IS_TOUCH ? 'Touch controls appear in game.' : 'Best with a keyboard and mouse; a gamepad works too.');
    let last = performance.now();
    const frame = (now) => {
      requestAnimationFrame(frame);
      let dt = (now - last) / 1000; last = now;
      if (window.__cbManual) return; // test harness drives frames itself
      if (!(dt > 0)) dt = 0.001;
      const rawDt = dt;
      if (dt > 0.1) dt = 0.1;
      const t0 = performance.now();
      Game.frame(dt);
      const sim = (performance.now() - t0) / 1000;
      Post.render(dt);
      // the render resolution follows the frame rate while playing
      if (Game.state === 'play') DynRes.frame(rawDt, sim); else DynRes.reset(1.5);
    };
    requestAnimationFrame(frame);
    window.__cb = { Game, Player, Vehicles, Peds, Police, Missions, City, Save, Time, Traffic, StreetRace, SRACE, Beachday, BEACHDAY, Volley, VB, Concert, GIG, GIG_ACTS, GIG_SEGS, GigCam, Skydive, SKY, Bungee, BUNGEE, Hoops, HOOPS, Fest, FEST, Karaoke, KARA, KARA_SONGS, DrivingTest, DMV, Zipline, ZIP, Golf, GOLF, Surf, SURFING, Carshow, SHOW, Balloon, BALLOON, BeachRun, RUN, Whales, MARINA_WHALE, Yoga, YOGA, Fireworks, FWK, Karting, KART, Thrill, THRILL, PalmKey, PK, PKAIR, Snorkel, SNORKEL, Kayak, KAYAK, Horses, HORSE, Parasail, PARASAIL, Wedding, WEDDING, Dating, MiniGolf, MGOLF, MG_HOLES, Bonfire, BONFIRE, Fetch, Swimwear, Kit, RealCar, RealProp, Grass, CarTheft, StoreRob, Crim, Duo, DUO, Feed, Photo, FEED, Physique, BODY, JobPlan, PLAN, Clutter, CLUTTER_SETS, Balconies, BALC, LightCones, CONES, Litter, LITTER, RoadSpray, SPRAY, SkyLife, SKYL, SkyHeli, Steam, STEAM, DIST, SolarStats, Glades, GL, GLADES, gladesHeight, nearGlades, Gators, GATOR, Waders, WADE, WADER_KINDS, Hurricane, HURR, seaLiftAt, waterSurfaceAt, Ridge, RIDGE, Wild, WILD, WILD_KINDS, ridgeHeight, Pets, PETS, Live, LIVE_DARES, Fishing, FISHING, FISH_KINDS, hillHeight, WATER_Y, Causeway, CW, cwNear, PKpad: PK.pad, Radio, RADIO, RADIO_LINES, STATIONS, colorWord, Bounty, BOUNTY, Stocks, STOCKS, Pelican, PELICAN, pelicanHeight, Jail, JAIL, Riders, RIDERS, Sharks, SHARK, sharkWater, Bikers, BIKERS, Smuggle, SMUGGLE, Yacht, YACHT, yachtHeight, Drift, DRIFT, SeaLife, SEALIFE, Surrender, Seaplane, SEAPLANE, Skyways, SKYWAYS, Drags, DRAG, Bicycle, BikeShop, BIKESHOP, Turf, TURF, Crews, Darts, DARTS, dartScore, Dive, DIVE, Swim, resolveCircle, GunMods, MODS, Poker, POKER, pkEval5, pkBest, DanceOff, DANCE, Regatta, REGATTA, News, NEWS, Tennis, TENNIS, TN_RIVALS, WaterSki, WSKI, Tags, TAGS, GunClub, GUNCLUB, Scooters, SCOOT, Pickpocket, PICK, Cabs, CAB, Hitch, HITCH, Arcade, ARC, Pool, POOL, SpeedTraps, TRAPS, IceCream, FROSTY, FightNight, FIGHTS, Blimp, BLIMP, BLIMP_TOUR, BLIMP_LOOP, Motels, MOTELS, Paps, PAPS, Oddities, ODD, Course, Sportsbook, BETS, Shield, SHIELD, Hopp, HOPP, Quads, QUADS, Repo, REPO, RoadRage, RAGE, Takedown, TAKEDOWN, MudPit, MUD, Scratch, SCRATCH, Bayguard, BAYGUARD, Harbor, HARBOR, Lowride, LOWRIDE, WaterTaxi, WTAXI, WTAXI_STOPS, WTAXI_SEATS, Transit, TRANSIT, Freight, FREIGHT, FRT_KINDS, Blaze, BLAZE, Skate, SKATE, SK_PARK, SK_BOARDS, SK_CHALLENGES, skParkH, Valet, VALET, Parade, PARADE, Film, Quantum, PhotoPeople, PHOTO_CAST, Detect, DETECT, DETECT_FINDS, chooseNext, Burglary, BURGLARY, Birds, BIRDS, BEACH_Z0, pkAt, palmKeyHeight, camera, renderer, scene, Input, HUD, CameraRig, Audio, FX, Humans, Bins, Crowds, Fight, Body, Post, World, Arsenal, WEAPONS, Shots, Pickups, Grenades, Holster, CarGuns, STORY, VTYPES, buildCarModel, CarModels, THREE, fillLook, LOOK_COP, Skills, Grid, pointFree, Heli, Spikes, Events, Sky, Atmos, Signals, LampMap, Flora, Facade, World, Homes, Dog, Estate, EST, Shops, Interiors, PHQ, PoliceHQ, HQLife, BASE, FortArroyo, BaseLife, Armor, Aircraft, Chute, CityLife, Brain, Mask, Banks, Beach, Swim, Voices, Underwater, SmallTalk, Weather, Umbrellas, Emergency, Casino, Resort, ResortLife, RES, Seats, Stadium, STADIUM, STAD, districtName, districtAt, Match, MATCH, WEEKDAYS, TrafficStops, TSTOP, nearestNode, nodeNeighbors, Signals, LOOK_COP_ref: LOOK_COP, Fuel, FUEL, StationsGfx, STN, FUEL_BRANDS, FUEL_PRICE, stationDriveAt, Money, MONEY, Metro, METRO, MetroRun, MetroGfx, Garages, GarageGfx, GAR, GARAGE_SITES, Dealer, DealerGfx, DEALER, Outfitter, Heist, HEIST, IN_F, Dirt, DIRT, Wash, WASH, WASH_G, Parking, PARKING, Tow, TOW, IMPOUND, DriveThru, DRIVE_MENU, DTH, DriveGfx, DRIVE_SITES, Wear, TYRE, Market, MarketGfx, MK, MarketArt, inMarket, KITCHEN, KitchenGfx, GROC, GROCERY, RECIPES, CURB, Barber, BarberArt, BARB, CUTS_M, CUTS_F, BEARDS, DYES, FADES, HAIR_SHADE, BEARD_CODE, HEAD_C, FADE_OK, pickCut, hatHair, hairStyleOf, BWORK, HP, SURF, surfaceAt, onRoad, Jewels, METALS, JEWEL_ITEMS, pickJewels, PD_W, PD_LOOK, J_WRL, CLOTH_ITEMS, CLOTH_SHOPS, CLOTH_COLS, OUTFITS, Tattoos, TAT, PeopleData, openTattoo, TAT_SPOTS, tatGet, tatSet, pickTattoos, Mods, MOD_BODY, MOD_COLORS, MOD_FINISH, modable, carSurf, Camps, CartPushers, Bodyguards, Buskers, Tourists, PoliceMemory, Instruments, Offices, BeatCops, Garbage, Deliveries, Construction, Tools, WorkCity, lineOfSight, blockAt, doorSpot, baseZone, groundHeight, inBaseArea, Art, ART, draw: () => Post.render(1 / 60), Cascades, DynRes, Cull, GpuOnly: typeof GpuOnly !== 'undefined' ? GpuOnly : null, floorAt, neighbourHeight, CityJobs, Acts, POSES, Meals, Seats, MEALS, Laundry, LaundryArt, LAUN, HOME_LAUNDRY, HomeLaundryGfx, LAUNDRY_PRICE, LAUNDRY_LINES, Cinema, CinemaArt, CinemaScreen, CinemaFilm, CN, CN_SHOWS, CN_FILMS, CN_PH, FILM_SHOTS, inCinema, inAuditorium, Bowling, BowlArt, BowlGfx, BowlPhys, BowlScore, BowlAim, BowlHUD, BowlSound, BW, BWP, PIN_SPOTS, BW_HOOKS, inBowl, bwLaneX, BW_RELEASE, BW_DELIVER_T, bwDeliverDist, bwDeliverPose, Hotel, HotelArt, HT, htFloorY, Pier, PierArt, PIER, pierDeckY, onPier, nearPier, Marina, MarinaArt, MARINA, marinaDeckY, onMarina, inMarinaWater, MARINA_BOATS, Boat, PIER_FOOD, PIER_PRIZES, PIER_GAMES, MealProps, Seats, Meals, htFloorAt, inHotel, inHotelTower, htSouthRoom, HOTEL_MINIBAR, HOTEL_ROOMSVC, HOTEL_BAR, Dating, People, PEOPLE_LINES, PEOPLE_DIRS, GUN_ORDER, Loot, LOOT, LOOT_SAL, LootSafeGfx, Chop, CHOP, Staff, STAFF, Household, HOUSE_STAFF, Mansion, EST, DATE_ACTS, DATE_ORDER, DATE_JOBS, Perks, Markers, Biz, BIZ, BIZ_ECON, BIZ_BIG, BIZ_UPS, BIZ_IDEAS, BIZ_EVENTS, P, NX, NZ, W, H, SEA_Z, BAY_X, BAY_QX, OLD_NX, OLD_NZ, V28_NX, SUPERS, landAt, eraAt, gridRoute, nodeValid, Coop, COOP };
  } catch (err) {
    console.error(err);
    const m = $('loadMsg'); if (m) m.textContent = 'Something went wrong while building the city: ' + (err && err.message ? err.message : err);
    const b = $('playBtn'); if (b) b.textContent = 'Could not start';
    window.__cbReady = true;
  }
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
