// ============================================================
// Doing something where you stand. While an activity plays out the player is held in the 'act' state: each of
// its stations puts you somewhere (a spot, a heading, a height), drives the body every frame (and can reach the
// hands for something with IK after the pose is built), and lasts a while; between stations the screen dips to
// black and you're moved on (or, for sitting down and getting up, the body eases from one to the next). E skips
// (to the end, or to the station a station names), with the same result. The workout at home was the first.
// ============================================================
// lying on a flat bench, the feet planted either side of it on the floor (the arms are placed by IK)
POSES.benchLie = mkPose({ ground: 0, hipY: 0.1, bodyPitch: -1.5708, nX: -0.04, lFl0: 0.18, lFl1: 0.18, lAb0: 0.34, lAb1: 0.34, lYw0: 0.2, lYw1: 0.2, kFl0: 1.38, kFl1: 1.38, fFl0: 0.02, fFl1: 0.02, aFl0: -1.2, aFl1: -1.2, aAb0: 0.6, aAb1: 0.6, eFl0: -1.2, eFl1: -1.2 });
const Acts = {
  cur: null,
  // def: { name, smooth, steps: [{ label, dur, x, z, h, y, cam, pitch, view, ease, enter(A), drive(anim, dt, A) -> speed,
  //   ik(rig, A), step(player), done(A, skipped), leave(A), skipTo, prompt(key, A) }], end: { x, z, h }, done(skipped), cancel() }
  // smooth: no dips to black; the body eases from one place and pose to the next (sitting down, getting up)
  start(def) {
    const P = Player;
    if (this.cur || P.vehicle || P.state !== 'foot' || Game.over) return false;
    this.prevGun = Arsenal.cur !== 'fists' ? Arsenal.cur : null;
    if (this.prevGun) Arsenal.select('fists');
    P.state = 'act'; P.dancing = false; P.vx = P.vz = P.vy = 0; P.crouch = false;
    // (cutIn: even a smooth activity can open with a dip to black, to move you somewhere first)
    const cut = !def.smooth || !!def.cutIn;
    this.cur = { def, i: -1, t: 0, st: null, dark: cut, endAt: cut ? 0.62 : 0 };
    if (cut) this.fade(1);
    return true;
  },
  fade(o) { const f = $('fade'); if (f) f.style.opacity = o; },
  // on to the next station (or station `to`): in the dark, or eased into for a smooth activity
  next(to) {
    const A = this.cur, D = A.def, P = Player;
    if (A.st) { if (A.st.done) A.st.done(A, !!A.skipping); if (A.st.leave) A.st.leave(A); }
    A.skipping = false; A.st = null;
    A.i = to !== undefined ? to : A.i + 1; A.t = 0;
    if (A.i >= D.steps.length) { this.finish(false); return; }
    const st = A.st = D.steps[A.i], dark = A.dark;
    this.loose(P.anim);
    if (dark) P.rig.blendT = 1; else P.rig.startBlend(st.ease || 0.5);
    if (st.x !== undefined) { P.x = st.x; P.z = st.z; P.h = st.h; P.y = st.y !== undefined ? st.y : groundHeight(st.x, st.z); }
    if (st.cam !== undefined) { CameraRig.yaw = st.cam; CameraRig.pitch = st.pitch !== undefined ? st.pitch : 0.22; CameraRig.lookT = 0; }
    if (st.enter) st.enter(A);
    A.endAt = st.dur;
    if (dark) { A.dark = false; Game.later(0.12, () => { if (this.cur === A && !A.dark) this.fade(0); }); }
  },
  // everything an activity might have left set on the body
  loose(a) {
    a.jog = 0; a.guard = 0; a.block = 0; a.over = null; a.overW = 0; a.atk = null; a.clip = null; a.benchW = 0; a.seat = 0;
    a.dance = 0; a.crouch = 0; a.reach = 0; a.legYaw = 0; a.back = false; a.lean = 0; a.r.fill(0); a.gripW = 0; a.face = null; a.cupW = 0;
    a.tilt = null;
  },
  // called from the player's update, before the pose is built: the clock, the dips to black, the end
  update(dt) {
    const A = this.cur;
    if (!A) return;
    A.t += dt;
    if (!A.def.smooth && !A.dark && A.t > A.endAt - 0.62) { A.dark = true; this.fade(1); }
    if (A.t >= A.endAt) {
      if (A.skip) {
        A.skip = false;
        const to = A.st && A.st.skipTo;
        if (to !== undefined) { A.skipping = true; this.next(to); } else this.finish(true);
      } else this.next();
    }
  },
  // E: on to the station this one skips to, or the end
  skip() {
    const A = this.cur;
    if (!A || A.skip || A.i < 0) return;
    if (A.st && A.st.noSkip && A.st.noSkip(A)) return;
    A.skip = true;
    if (A.def.smooth) { A.endAt = A.t; return; }
    if (!A.dark) { A.dark = true; this.fade(1); A.endAt = A.t + 0.62; }
    else A.endAt = Math.min(A.endAt, A.t + 0.62);
  },
  finish(skipped) {
    const A = this.cur;
    if (!A) return;
    if (A.st) { if (A.st.done) A.st.done(A, skipped); if (A.st.leave) A.st.leave(A); A.st = null; }
    this.cur = null;
    const P = Player, e = A.def.end, smooth = A.def.smooth;
    this.loose(P.anim);
    if (e) { P.place(e.x, e.z, e.h, e.y); if (!smooth) { CameraRig.yaw = e.h + Math.PI; CameraRig.pitch = 0.22; } }
    else P.state = 'foot';
    if (smooth) P.rig.startBlend(0.45);
    if (this.prevGun && Arsenal.owned(this.prevGun)) Arsenal.select(this.prevGun);
    this.prevGun = null;
    if (A.def.done) A.def.done(skipped);
    if (!smooth || A.dark) Game.later(0.15, () => this.fade(0));
  },
  // pulled out of it (knocked out, a teleport, a new game): tidy up without the result
  abort() {
    const A = this.cur;
    if (!A) return;
    this.cur = null;
    if (A.st && A.st.leave) A.st.leave(A);
    if (A.def.cancel) A.def.cancel();
    this.loose(Player.anim);
    if (Player.state === 'act') Player.state = 'foot';
    if (!A.def.smooth || A.dark) this.fade(0);
  },
  prompt(key) {
    const A = this.cur;
    if (!A || !A.st) return null;
    if (A.st.prompt) return A.st.prompt(key, A);
    const n = A.def.steps.length;
    return `${A.def.name}: ${A.st.label}${n > 1 ? ` (${A.i + 1} of ${n})` : ''} &nbsp; ${key('E')} Skip`;
  },
};
