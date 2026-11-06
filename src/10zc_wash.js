// ============================================================
// The car wash. Every gas station has an automatic bay along its south edge: pull up to the pay station at its
// mouth, press T and pick a wash. The car's taken in and the gantry goes over it pass by pass: the foam (three
// colours of it for the ultimate), the brushes (the side ones press in along the flanks and swing round the ends,
// the top one rides up the windscreen, over the roof and down the back), the rinse with the underbody blast for
// the mud, the hot wax, the dryer. You watch from the ends of the bay (E skips to the end), then drive out clean
// and wet, the water running off as you go. The bay is in 02j_stations.js, drawn in 04n_stations.js; the dirt
// itself in 06g_dirt.js.
// ============================================================
const WASH = {
  pkgs: [
    { id: 'basic', name: 'Basic', price: 10, desc: 'Soap, the soft-touch brushes and a rinse. Shifts the road grime; caked-on mud needs the underbody blast.', passes: ['foam', 'brush', 'rinse'] },
    { id: 'deluxe', name: 'Deluxe', price: 15, desc: 'The basic, plus the underbody blast for the mud, a spot-free rinse and the dryer.', passes: ['foam', 'brush', 'rinse', 'dry'] },
    { id: 'ultimate', name: 'Ultimate', price: 22, desc: 'Triple foam, the brushes, the underbody blast, hot wax and the dryer. The wax keeps it cleaner for two days.', passes: ['tri', 'brush', 'rinse', 'wax', 'dry'] },
  ],
  // the gantry's speed (m/s), the glide in, the pause between passes
  speed: 1.8, inT: 3.4, gap: 0.55,
  // what fits: length, width and height (m)
  maxL: 6.2, maxW: 2.2, maxH: 2.6,
};
const PASS_NAME = { foam: 'Foam', tri: 'Triple foam', brush: 'Brushes', rinse: 'Rinse and underbody', wax: 'Hot wax', dry: 'Dryer' };
const Wash = {
  run: null, snd: false,
  // a car stopped at a wash's pay station, facing in (west)
  at(v) {
    if (!v || Player.state !== 'car' || v.speed > 1.2 || v.dead) return null;
    for (const st of City.stations) {
      const W = st.wash; if (!W) continue;
      if (Math.abs(v.cz - W.z) > 1.6 || v.cx < W.x1 + 0.5 || v.cx > W.x1 + 8.5) continue;
      if (Math.abs(wrapAngle(v.h + Math.PI / 2)) > 0.55) continue;
      return st;
    }
    return null;
  },
  fits(v) {
    const T = v.t;
    if (T.moto) return 'cars only, not bikes';
    if (T.bus || T.mil || T.tracked || T.air || T.boat || v.turret || T.L > WASH.maxL || T.Wd > WASH.maxW || (v.model.roofY || 0) > WASH.maxH) return 'too big for the bay';
    return null;
  },
  prompt(key) {
    const R = this.run;
    if (R) {
      if (R.ph === 'in') return `${R.pkg.name} wash · pulling in`;
      if (R.ph === 'wash' && R.pass) return `${R.pkg.name} wash · ${PASS_NAME[R.pass.kind]} (${R.i + 1} of ${R.pkg.passes.length}) &nbsp; ${key('E')} Skip`;
      return null;
    }
    const v = Player.vehicle, st = this.at(v);
    if (!st) return null;
    const why = this.fits(v);
    if (why) return `Car wash: ${why}`;
    if (Police.heatLevel > 0) return 'Car wash: not with the police after you';
    return `${key('T')} Car wash · from $${WASH.pkgs[0].price}`;
  },
  // T at the pay station: the menu
  tryStart() {
    const v = Player.vehicle, st = this.at(v);
    if (!st || this.run || this.fits(v) || Police.heatLevel > 0 || Game.over || Acts.cur) return false;
    HUD.openShop('custom', {
      title: `${FUEL_BRANDS[st.brand].name} Car Wash`,
      sub: () => `${Dirt.words(v)} Soft-touch automatic: pick a wash and the gantry does the rest.`,
      items: () => WASH.pkgs.map(p => ({ id: p.id, name: p.name, desc: p.desc, price: p.price, custom: () => this.start(st, v, p) })),
    });
    return true;
  },
  start(st, v, pkg) {
    // (still at the pay station? the money back if not)
    if (this.run || Player.vehicle !== v || v.dead || this.at(v) !== st) { Game.addCash(pkg.price); HUD.toast('Pull up to the pay station first'); return; }
    const W = st.wash, L = v.t.L;
    // the gantry's run: from just past the nose (the top brush clear of it) to just past the tail (the side brushes)
    const xa = W.stop - L / 2 - 1.0, xb = W.stop + L / 2 + 1.1;
    this.run = { st, v, pkg, ph: 'in', t: 0, cx0: v.cx, cz0: v.cz, h0: v.h, i: -1, pass: null, xa, xb, d0: v.dirt || 0, m0: v.mud || 0, shot: -1, cut: true, cam: { pos: new THREE.Vector3(), look: new THREE.Vector3() } };
    W.busy = true;
    v.throttle = 0; v.steer = 0; v.handbrake = true; v.boost = false;
    const L2 = Dirt.live(v);
    // (not dried yet, whichever way the dryer will go)
    L2.uW.z = 99 * (this.dryWest(this.run) ? -1 : 1);
    StationsGfx.washMsg(st, 0);
    Save.d.stats.washes = (Save.d.stats.washes || 0) + 1;
  },
  // the car where the wash has it (the point is the middle of the car)
  place(v, cx, cz, h) { v.h = h; v.x = cx - Math.sin(h) * v.t.mo; v.z = cz - Math.cos(h) * v.t.mo; },
  // ---------- every frame (before the cars move) ----------
  update(dt) {
    const R = this.run;
    for (const st of City.stations) if (st.washGfx && (!R || R.st !== st)) this.idle(st, dt);
    if (!R) { if (this.snd) { Audio.washTick && Audio.washTick(0, 0, 0); this.snd = false; } return; }
    const v = R.v, W = R.st.wash;
    if (v.removed || v.dead || Player.vehicle !== v || Player.state !== 'car' || Game.over) { this.end(); return; }
    R.t += dt;
    v.vx = v.vz = v.w = 0; v.throttle = 0; v.asleep = true; v.handbrake = true;
    if (R.ph === 'in') {
      // rolling in to the stop mark, straightening up
      const k = smooth01(Math.min(1, R.t / WASH.inT)), h = R.h0 + wrapAngle(-Math.PI / 2 - R.h0) * k;
      const cx = lerp(R.cx0, W.stop, k), cz = lerp(R.cz0, W.z, k), d = Math.hypot(cx - v.cx, cz - v.cz);
      this.place(v, cx, cz, h);
      v.wheelSpin = (v.wheelSpin || 0) + d / v.t.wr;
      if (R.t > WASH.inT - 0.7) StationsGfx.washMsg(R.st, 1);
      if (R.t >= WASH.inT) { R.ph = 'wash'; R.t = 0; StationsGfx.washMsg(R.st, 2); this.nextPass(R); }
    } else if (R.ph === 'wash') {
      this.place(v, W.stop, W.z, -Math.PI / 2);
      this.tickPass(R, dt);
    }
    if (this.run === R) { this.pose(R, dt); this.fx(R, dt); }
  },
  // on to the next pass: east (toward the entrance) on the odd ones, back west on the even
  nextPass(R) {
    R.i++;
    const kinds = R.pkg.passes;
    if (R.i >= kinds.length) { this.finish(R, false); return; }
    const F = R.st.washGfx, east = R.i % 2 === 0, to = east ? R.xb : R.xa;
    R.pass = { kind: kinds[R.i], from: F.gx, to, east, t: -WASH.gap, dur: Math.max(0.5, Math.abs(to - F.gx) / WASH.speed) };
    R.shot = -1;
  },
  // the dryer's pass goes whichever way the count has it; the shader's told which (w: 2 when it's westward)
  dryWest(R) { const i = R.pkg.passes.indexOf('dry'); return i >= 0 && i % 2 === 1; },
  tickPass(R, dt) {
    const P = R.pass, F = R.st.washGfx, v = R.v, L = v.washLive;
    P.t += dt;
    const k = clamp(P.t / P.dur, 0, 1), e = 0.7 * k + 0.3 * smooth01(k);
    F.gx = lerp(P.from, P.to, e);
    if (!L) { if (P.t >= P.dur) this.nextPass(R); return; }
    // (a point along the bay in the car's own z: it faces west, its nose toward the exit)
    const zOf = x => v.cx - x, dir = this.dryWest(R) ? -1 : 1, U = L.uD, Wf = L.uW;
    const deluxe = R.pkg.id !== 'basic', tri = R.pkg.passes[0] === 'tri' ? 1 : 0;
    Wf.w = tri + (dir < 0 ? 2 : 0);
    const kind = P.kind, run = P.t > 0;
    if (kind === 'foam' || kind === 'tri') {
      // the soap from the trailing arch: wet and foamed behind it
      U.z = 1; U.w = 1;
      Wf.x = run ? zOf(F.gx + WASH_G.arches[0]) : 99;
      if (k >= 1) Wf.x = -99;
    } else if (kind === 'brush') {
      // under the foam the brushes take the grime off (and some of the mud)
      U.x = lerp(R.d0, R.pkg.id === 'basic' ? Math.min(R.d0, 0.04) : 0, k);
      U.y = lerp(R.m0, R.m0 * (deluxe ? 0.6 : 0.3), k);
    } else if (kind === 'rinse') {
      // the trailing arch rinses the foam off; the underbody blast takes the rest of the mud
      Wf.y = run ? zOf(F.gx + WASH_G.arches[0]) : 99;
      if (k >= 1) Wf.y = -99;
      if (deluxe) U.y = lerp(R.m0 * 0.6, 0, k);
    } else if (kind === 'dry') {
      // the dryer blows the water off behind it
      Wf.z = run ? zOf(F.gx + WASH_G.dry) : 99 * dir;
      if (k >= 1) Wf.z = -99 * dir;
    }
    if (P.t >= P.dur) this.nextPass(R);
  },
  // the brushes: the side ones in against the flanks while they're alongside, round the ends past them; the top
  // one riding the car's profile (each looking a little ahead, so it's clear of the car before it gets there)
  pose(R, dt) {
    const F = R.st.washGfx, v = R.v, P = R.pass, T = v.t;
    const brushing = R.ph === 'wash' && P && P.kind === 'brush' && P.t > 0 && P.t < P.dur;
    let zs = WASH_G.sOut, yt = WASH_G.tUp;
    if (brushing) {
      const half = T.L / 2, ahead = P.east ? -0.7 : 0.7;
      const zb = v.cx - (F.gx + WASH_G.sx), along = Math.min(Math.abs(zb), Math.abs(zb + ahead)) < half + 0.4;
      zs = along ? T.Wd / 2 + WASH_G.sr - 0.13 : 0.62;
      const zt = v.cx - (F.gx + WASH_G.tx);
      yt = Math.max(this.topAt(v, zt), this.topAt(v, zt + ahead)) + WASH_G.tr - 0.1 + ((v.y || CURB) - CURB);
    }
    F.zl = damp(F.zl, zs, brushing ? 6 : 3, dt); F.zr = F.zl;
    F.yt = damp(F.yt, Math.min(WASH_G.tUp, yt), brushing ? 7 : 3, dt);
    F.spin = damp(F.spin, brushing ? 5.5 : 0, 2.2, dt);
    StationsGfx.washPose(R.st, dt);
  },
  // the height of the car's top at a point along it (its own z), past its ends down to the bumper
  topAt(v, z) {
    const top = v.model.top, L = v.t.L;
    if (!top) return 1.5;
    const s = u => { const f = clamp(u, 0, 1) * 24, i = Math.min(23, Math.floor(f)); return lerp(top[i], top[i + 1], f - i); };
    const u = z / L + 0.5, du = WASH_G.tr / L;
    let y = Math.max(s(u - du), s(u), s(u + du));
    if (u < -du || u > 1 + du) y = Math.min(y, 0.85);
    return y;
  },
  // ---------- the spray, the foam, the water; the noise ----------
  fx(R, dt) {
    const F = R.st.washGfx, W = R.st.wash, P = R.pass, v = R.v, S = FX.smokeSys;
    let spray = 0, brush = 0, dry = 0;
    if (R.ph === 'wash' && P && P.t > 0 && P.t < P.dur && S) {
      const kind = P.kind, ax = F.gx + WASH_G.arches[0], n = Math.round(clamp(dt * 60, 0.5, 3) * (kind === 'rinse' ? 9 : 6));
      const emitArch = (x, col, a, sz, sp, life, grav) => {
        for (let i = 0; i < n; i++) {
          const top = Math.random() < 0.35, sd = Math.random() < 0.5 ? -1 : 1;
          const z = top ? rand(-1.5, 1.5) : sd * WASH_G.pipe, y = top ? 3.42 : rand(0.4, 3.2);
          const vz = top ? rand(-0.4, 0.4) : -sd * sp * rand(0.6, 1), vy = top ? -sp * rand(0.6, 1) : rand(-0.6, 0.4);
          S.emit(x + rand(-0.05, 0.05), CURB + y, W.z + z, rand(-0.3, 0.3), vy, vz, life, sz * 0.35, sz, col[0], col[1], col[2], a, 1.2, grav);
        }
      };
      if (kind === 'foam' || kind === 'tri') {
        const C = kind === 'tri' ? pick([[0.98, 0.62, 0.82], [0.55, 0.75, 1.0], [1.0, 0.9, 0.55]]) : [0.95, 0.96, 0.98];
        emitArch(ax, C, 0.75, 0.5, 2.6, rand(0.5, 0.8), 4); spray = 0.6;
      } else if (kind === 'rinse') {
        emitArch(ax, [0.86, 0.93, 1.0], 0.42, 0.22, 5.5, rand(0.3, 0.5), 9); spray = 1;
        // the underbody blast from the floor
        if (R.pkg.id !== 'basic') for (let i = 0; i < 3; i++) S.emit(ax + rand(-0.2, 0.2), CURB + 0.08, W.z + rand(-1.0, 1.0), rand(-0.4, 0.4), rand(3, 5.5), rand(-0.6, 0.6), rand(0.2, 0.32), 0.1, 0.3, 0.86, 0.92, 1.0, 0.4, 1.2, 9);
      } else if (kind === 'wax') {
        emitArch(ax, [1.0, 0.86, 0.6], 0.3, 0.45, 2.0, rand(0.5, 0.8), 2); spray = 0.45;
      } else if (kind === 'brush') {
        // water flung off the brushes
        brush = 1; spray = 0.35;
        for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) S.emit(F.gx + WASH_G.sx + rand(-0.4, 0.4), CURB + rand(0.4, 2.3), W.z + sd * F.zl + sd * rand(0.3, 0.5), rand(-1.5, 1.5), rand(0, 1.5), sd * rand(1, 2.5), rand(0.25, 0.45), 0.08, 0.22, 0.88, 0.93, 1.0, 0.45, 1.2, 9);
        S.emit(F.gx + WASH_G.tx + rand(-0.3, 0.3), CURB + F.yt + rand(0.1, 0.4), W.z + rand(-1.4, 1.4), rand(-2, 2), rand(0.5, 2), rand(-0.6, 0.6), rand(0.3, 0.5), 0.08, 0.22, 0.88, 0.93, 1.0, 0.45, 1.2, 9);
      } else if (kind === 'dry') {
        dry = 1;
        for (let i = 0; i < 3; i++) S.emit(F.gx + WASH_G.dry + rand(-0.1, 0.1), CURB + 2.95, W.z + rand(-1.2, 1.2), (P.east ? -1 : 1) * rand(1, 3), rand(-4, -2), rand(-0.5, 0.5), rand(0.3, 0.5), 0.12, 0.5, 0.9, 0.94, 1.0, 0.18, 2.2, 1);
      }
    }
    if (Audio.washTick) { Audio.washTick(spray, brush, dry); this.snd = true; }
  },
  // ---------- the camera: from the ends of the bay ----------
  shots(W) {
    const x0 = W.x0, x1 = W.x1, z = W.z, Y = CURB, s = W.stop;
    return {
      front: [[x0 + 0.55, Y + 1.15, z - 1.95], [s - 0.6, Y + 0.95, z + 0.25]],
      front2: [[x0 + 0.55, Y + 1.55, z + 1.95], [s - 0.2, Y + 0.85, z - 0.3]],
      rear: [[x1 - 0.45, Y + 2.7, z + 2.05], [s - 0.6, Y + 0.85, z]],
      over: [[x0 + 0.45, Y + 3.45, z - 0.45], [s + 0.6, Y + 0.55, z]],
      inn: [[x1 + 9.5, Y + 2.6, z - 2.7], [s + 0.4, Y + 1.0, z]],
    };
  },
  // which shot for which pass (two halves on the longer ones)
  shotFor(R) {
    if (R.ph !== 'wash' || !R.pass) return 'inn';
    const k = clamp(R.pass.t / R.pass.dur, 0, 1);
    const plan = { foam: ['rear', 'front2'], tri: ['rear', 'front2'], brush: ['rear', 'over'], rinse: ['front', 'front'], wax: ['over', 'over'], dry: ['front2', 'rear'] }[R.pass.kind] || ['rear', 'rear'];
    return plan[k < 0.5 ? 0 : 1];
  },
  camera(dt) {
    const R = this.run; if (!R) return false;
    const W = R.st.wash, name = this.shotFor(R), sh = this.shots(W)[name], C = R.cam;
    if (R.shot !== name) {
      // a cut (or, coming in, an ease from where the chase camera was)
      if (R.shot === -1 && R.ph === 'in') { C.pos.copy(camera.position); C.look.set(R.v.cx, CURB + 1, R.v.cz); }
      else { C.pos.set(...sh[0]); C.look.set(...sh[1]); }
      R.shot = name; R.shotT = 0;
    }
    R.shotT = (R.shotT || 0) + dt;
    // a slow drift within the shot
    const drift = Math.sin(R.shotT * 0.35) * 0.25;
    const tp = _v3.set(sh[0][0], sh[0][1] + drift * 0.3, sh[0][2] + drift), k = R.ph === 'in' ? 2.2 : 3;
    C.pos.x = damp(C.pos.x, tp.x, k, dt); C.pos.y = damp(C.pos.y, tp.y, k, dt); C.pos.z = damp(C.pos.z, tp.z, k, dt);
    C.look.x = damp(C.look.x, sh[1][0], k, dt); C.look.y = damp(C.look.y, sh[1][1], k, dt); C.look.z = damp(C.look.z, sh[1][2], k, dt);
    camera.position.copy(C.pos);
    camera.lookAt(C.look);
    const fov = 60;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, 5, dt); camera.updateProjectionMatrix(); FX.resize(); }
    CameraRig.tx = R.v.cx; CameraRig.ty = CURB + 1.2; CameraRig.tz = R.v.cz;
    return true;
  },
  // E: straight to the end
  skip() {
    const R = this.run;
    if (!R || R.skipping || R.ph === 'in' && R.t < 0.4) return;
    R.skipping = true;
    Acts.fade(1);
    Game.later(0.55, () => {
      if (this.run !== R) { Acts.fade(0); return; }
      const F = R.st.washGfx;
      F.gx = R.pkg.passes.length % 2 ? R.xb : R.xa; F.zl = F.zr = WASH_G.sOut; F.yt = WASH_G.tUp; F.spin = 0;
      StationsGfx.washPose(R.st, 0);
      this.place(R.v, R.st.wash.stop, R.st.wash.z, -Math.PI / 2);
      this.finish(R, true);
      Game.later(0.15, () => Acts.fade(0));
    });
  },
  // done: clean (and waxed), wet; the board says drive out, the controls are yours again
  finish(R, skipped) {
    const v = R.v, pkg = R.pkg, W = R.st.wash, L = v.washLive, deluxe = pkg.id !== 'basic';
    v.dirt = pkg.id === 'basic' ? Math.min(R.d0, 0.04) : 0;
    v.mud = deluxe ? 0 : R.m0 * 0.3;
    if (pkg.id === 'ultimate') v.waxTill = Dirt.hours() + 48;
    const dried = pkg.passes.includes('dry');
    if (L) { L.uD.set(v.dirt, v.mud, 0, 1); L.uW.set(99, 99, 99, 0); }
    Dirt.dripping(v, dried ? 30 : 60, dried ? 0.35 : 0.85);
    StationsGfx.washMsg(R.st, 3);
    R.st.washOut = 8;
    this.run = null; W.busy = false;
    v.asleep = false; v.handbrake = false;
    CameraRig.yaw = v.h + Math.PI; CameraRig.pitch = 0.2; CameraRig.lookT = 9;
    if (Audio.washTick) Audio.washTick(0, 0, 0);
    if (v.owned) { const c = Save.d.home.cars.find(k => k.id === v.owned); if (c) Dirt.store(v, c); }
    const muddy = !deluxe && R.m0 > 0.25;
    HUD.toast(pkg.id === 'ultimate' ? 'Spotless, and waxed: it\'ll stay cleaner for two days. Drive out.' : muddy ? 'Clean up top; the mud underneath needs the deluxe. Drive out.' : dried ? 'Clean and dry. Drive out.' : 'Clean. Drive out.');
    Save.write();
  },
  // pulled out of it (the car wrecked, the player out of it): put everything back
  end() {
    const R = this.run; if (!R) return;
    this.run = null; R.st.wash.busy = false;
    const v = R.v;
    if (!v.removed && !v.dead) { v.asleep = false; v.handbrake = false; Dirt.unlive(v); }
    StationsGfx.washMsg(R.st, 0);
    if (Audio.washTick) Audio.washTick(0, 0, 0);
  },
  // a bay nobody's using: the gantry goes home once it's clear, the board back to "pull forward"
  idle(st, dt) {
    const F = st.washGfx, W = st.wash;
    if (st.washOut > 0) st.washOut -= dt;
    const home = Math.abs(F.gx - F.park) < 0.01 && F.state === 0 && F.spin === 0 && Math.abs(F.zl - WASH_G.sOut) < 0.01 && Math.abs(F.yt - WASH_G.tUp) < 0.01;
    if (home) return;
    const inBay = Vehicles.list.some(o => !o.dead && o.cx > W.x0 - 1 && o.cx < W.x1 + 0.5 && Math.abs(o.cz - W.z) < W.hw);
    if (!inBay) {
      F.gx = F.gx > F.park ? Math.max(F.park, F.gx - 0.9 * dt) : F.park;
      if (!(st.washOut > 0)) StationsGfx.washMsg(st, 0);
    }
    F.zl = F.zr = damp(F.zl, WASH_G.sOut, 3, dt); if (Math.abs(F.zl - WASH_G.sOut) < 0.005) F.zl = F.zr = WASH_G.sOut;
    F.yt = damp(F.yt, WASH_G.tUp, 3, dt); if (Math.abs(F.yt - WASH_G.tUp) < 0.005) F.yt = WASH_G.tUp;
    F.spin = F.spin > 0.05 ? damp(F.spin, 0, 2, dt) : 0;
    StationsGfx.washPose(st, dt);
  },
};
