// ============================================================
// Swimming. Anywhere the water is deeper than your chest (the sea off Sandline beach, the pools, the pond in
// Central Green, the infinity pool at home) you swim: tread water when you stop, a steady breaststroke, a fast
// crawl with Shift (it costs stamina). Ctrl dives and holding it takes you deeper; Space brings you up. Under
// water a breath meter runs down, and with no air left you start to drown. At a pool's edge, swim at it and
// press Space to climb out; at the beach, swim in until your feet touch. No fists or guns in the water; F next
// to a boat climbs aboard.
// ============================================================
const SWIM = {
  chest: 1.25,      // water deeper than this (times your height) and you're swimming
  stand: 1.05,      // shallower than this and your feet are back on the bottom
  slow: 1.35, fast: 2.5, under: 1.7,   // metres a second: breaststroke, crawl, under water
  air: 30,          // seconds of breath (more with the stamina skill)
  tread: 0.5, flat: 0.16,              // how far under the surface the hips ride: upright treading, flat out swimming
  seaOut: 170,      // how far past the shelf you can swim out to sea before the current turns you back
};
// where the water is and what kind (the infinity pool's far side spills over the terrace: no climbing out there)
function swimWater(x, z) {
  const ws = waterSurfaceAt(x, z);
  if (ws < -50) return null;
  const E = EST.pool;
  const est = x > E.x0 && x < E.x1 && z > E.z0 && z < E.z1;
  return { ws, floor: groundHeight(x, z), sea: x < JX0 && z > BEACH_Z0, pool: est ? E : poolAt(x, z), est, deck: est ? EST.y : CURB };
}
const _swimSt = { x: 0, z: 0 };
const Swim = {
  seaWalls: null,
  seaWallsOff(off) { if (!this.seaWalls) this.seaWalls = City.boxes.filter(b => b.sea); for (const w of this.seaWalls) w.dead = off; },
  // on foot: has the water got deep enough to swim? (called once the step has been taken)
  check(P, ws, gh) {
    if (ws < -50 || P.vehicle || P.state !== 'foot') return false;
    const S = P.rig.S;
    if (ws - gh < SWIM.chest * S) return false;
    // (still in the air over it: wait until we're in)
    if (P.y > ws - 0.55 * S) return false;
    this.enter(P, ws, -P.vy);
    return true;
  },
  enter(P, ws, fall) {
    const S = P.rig.S, old = P.sw;
    if (P.chute) Chute.close(P);
    P.leaveCover(); P.crouch = false; P.vault = null; P.jumpT = 0; P.landT = 0; P.cover = null; P.coverGo = null;
    P.state = 'swim';
    // in fast from a height: under for a moment before you come up
    const plunge = clamp((fall - 2) / 8, 0, 1);
    P.sw = { under: plunge > 0.2, dive: 0.4 + plunge * 1.8, breath: old ? old.breath : 1, sp: Math.hypot(P.vx, P.vz) * 0.5, climb: null, push: 0, gasp: 0, splashT: 0, strokeT: 0, pelvis: P.y + 0.96 * S };
    P.vy = 0; P.onGround = false;
    // no guns in the water: the weapon goes away until you're out
    if (Arsenal.cur !== 'fists') { P.swimGun = Arsenal.cur; Arsenal.select('fists'); }
    const a = P.anim; a.guard = 0; a.block = 0; a.atk = null; a.crouch = 0; a.dance = 0; a.legYaw = 0;
    FX.splash(P.x, ws, P.z, 0.7 + plunge * 2.5);
    Audio.splash(P.x, P.z, 0.5 + plunge);
    Input.setTouchLabels(false, true);
    HUD.hint('swim', IS_TOUCH ? 'Swimming: push the stick to swim, Run for a fast crawl. Dive goes under (hold it to go deeper), Up brings you back up. Watch your breath.' : 'Swimming: Shift for a fast crawl, Ctrl to dive (hold it to go deeper), Space to come up or climb out at a pool edge. Watch your breath under water.');
  },
  // back on your feet: walked out at the beach, stood up in the shallow end, or climbed out onto the deck
  leave(P) {
    P.state = 'foot';
    P.sw.under = false; P.sw.climb = null;
    P.onGround = true; P.vy = 0;
    P.y = groundHeight(P.x, P.z);
    P.anim.swim = 0; P.anim.swimUnder = 0;
    P.rig.startBlend(0.3);
    if (P.swimGun && Arsenal.owned(P.swimGun)) Arsenal.select(P.swimGun);
    P.swimGun = null;
    Input.setTouchLabels(false, false);
    Underwater.set(false);
  },
  update(P, dt) {
    const inp = Input.state, a = P.anim, S = P.rig.S, sw = P.sw;
    P.hurtT = Math.max(0, P.hurtT - dt);
    const W = swimWater(P.x, P.z);
    if (!W) { this.leave(P); return; }
    if (sw.climb) { this.climbStep(P, dt, W); return; }
    const can = !Game.over && !Game.holdControls;
    // the sea moves: a slow swell
    let ws = W.ws;
    if (W.sea) ws += Math.sin(Game.time * 0.9 + P.x * 0.05) * 0.1 + Math.sin(Game.time * 1.6 + P.z * 0.07) * 0.045;
    const yaw = CameraRig.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
    let wx = 0, wz = 0;
    if (can) { wx = fx * inp.moveY + rx * inp.moveX; wz = fz * inp.moveY + rz * inp.moveX; }
    let wl = Math.hypot(wx, wz);
    if (wl > 1) { wx /= wl; wz /= wl; wl = 1; }
    // diving, going deeper, coming up (Ctrl / Space; the Dive and Up buttons; B and A on a pad)
    const pad = Input.pad.prev || [];
    const downHeld = can && (Input.keys.has('ControlLeft') || Input.keys.has('ControlRight') || !!Input.touch.held.tAct || !!pad[1]);
    const upHeld = can && inp.handbrake;
    if (can && (inp.crouchPressed || (IS_TOUCH && Input.touch.tapped.has('tAct')) || (pad[1] && !this.padB)) && !sw.under) { sw.under = true; sw.dive = Math.max(sw.dive, 0.7); Audio.splash(P.x, P.z, 0.25); }
    this.padB = !!pad[1];
    // speed: a fast crawl costs stamina like sprinting does
    P.updateStamina(dt, can && inp.sprint && wl > 0.1 && !sw.under);
    const fast = P.sprinting && !sw.under;
    const top = sw.under ? SWIM.under * (Snorkel.gear ? 1.5 : 1) * (typeof Dive !== 'undefined' && Dive.scuba ? 1.15 : 1) : fast ? SWIM.fast : SWIM.slow;
    const tvx = wx * top, tvz = wz * top;
    const acc = wl > 0.1 ? (fast ? 2.4 : 1.8) : 1.1;
    P.vx = damp(P.vx, tvx, acc, dt); P.vz = damp(P.vz, tvz, acc, dt);
    // out at sea, past the shelf: the current pushes you back toward the beach
    if (W.sea && P.z > BEACH_Z1 + SWIM.seaOut && !nearPalmKey(P.x, P.z, 250) && !(typeof Dive !== 'undefined' && Dive.nearSite(P.x, P.z))) {
      P.vz -= dt * 2.2 * clamp((P.z - BEACH_Z1 - SWIM.seaOut) / 15, 0.2, 1.5);
      HUD.hint('current', 'The current is too strong out here. Head back toward the beach.');
    }
    P.x += P.vx * dt; P.z += P.vz * dt;
    // walls: the pool sides, the quay, the edge of the beach (but not the line boats cross out to sea)
    this.seaWallsOff(true);
    const st = _swimSt; st.x = P.x; st.z = P.z;
    if (resolveCircle(st, 0.34, P.y, null)) { P.x = st.x; P.z = st.z; }
    this.seaWallsOff(false);
    const sp = Math.hypot(P.vx, P.vz);
    sw.sp = sp;
    // facing: where you swim (slowly: water turns you round gently)
    if (wl > 0.1) P.h = dampAngle(P.h, Math.atan2(wx, wz), fast ? 3.2 : 4, dt);
    // up and down
    const W2 = swimWater(P.x, P.z) || W;
    const floorP = W2.floor + 0.42 * S;     // the lowest the hips can go
    if (sw.under) {
      // swim the way you look: looking down while moving forward takes you down
      const fwd = (P.vx * Math.sin(P.h) + P.vz * Math.cos(P.h));
      const pitch = CameraRig.pitch || 0;
      sw.dive += (Math.sin(clamp(pitch, -0.9, 0.9)) * Math.max(0, fwd) * 0.8 + (downHeld ? 1.3 : 0) - (upHeld ? 1.6 : 0)) * dt;
      // a little buoyancy: idle, you drift up slowly
      if (!downHeld && wl < 0.1) sw.dive -= 0.25 * dt;
      sw.dive = clamp(sw.dive, 0, Math.max(0.2, ws - 0.5 - floorP));
      sw.pelvis = damp(sw.pelvis, ws - 0.55 - sw.dive, 5, dt);
      if (sw.dive <= 0.02 && (upHeld || !downHeld)) this.surface(P, ws);
    } else {
      const flat = smooth01(sp / 1.1);
      sw.pelvis = damp(sw.pelvis, ws - lerp(SWIM.tread, SWIM.flat, flat) * S, 4, dt);
    }
    sw.pelvis = Math.max(sw.pelvis, floorP);
    P.y = sw.pelvis - 0.96 * S;
    // breath: it runs down under water (longer with stamina), and comes back fast at the surface
    // (V181: a scuba tank: about five minutes)
    const airSec = SWIM.air * (1 + (Save.d.skills.stamina || 0) / 100) * (typeof Dive !== 'undefined' && Dive.scuba ? DIVE.airK : Snorkel.gear ? 3 : 1);
    if (sw.under) {
      sw.breath = Math.max(0, sw.breath - dt / airSec);
      if (sw.breath <= 0) { P.hurt(dt * 9, 'drown'); if (Game.over) return; HUD.hint('drown', 'Out of air! Space to get up to the surface.'); }
      else if (sw.breath < 0.25) HUD.hint('breath', 'Running out of air: Space to come up.');
    } else sw.breath = Math.min(1, sw.breath + dt / 2.5);
    // splashes and the sound of the strokes
    sw.splashT -= dt;
    if (!sw.under && sp > 0.5 && sw.splashT <= 0) {
      sw.splashT = fast ? 0.32 : 0.6;
      const hx = P.x + Math.sin(P.h) * 0.6, hz = P.z + Math.cos(P.h) * 0.6;
      FX.spray(hx, ws, hz, fast ? 0.8 : 0.4);
      Audio.stroke(P.x, P.z, fast ? 1 : 0.6);
    }
    // at a pool's edge: Space (or keep swimming at it) climbs out
    if (!sw.under && W.pool) {
      const e = this.edgeAt(P, W);
      if (e) {
        const toward = wl > 0.1 && (wx * e.nx + wz * e.nz) > 0.6;
        sw.push = toward ? sw.push + dt : 0;
        if (can && (inp.jumpPressed || sw.push > 0.5)) { this.startClimb(P, W, e); return; }
      } else sw.push = 0;
    }
    // a boat close by: climb aboard
    if (can && inp.enterPressed) {
      const v = Vehicles.nearestEnterable(P.x, P.z, 3.5);
      if (v && v.t.boat && !v.dead) { P.state = 'foot'; this.leave(P); Game.enterVehicle(v); return; }
    }
    // shallow enough to stand: walk out
    if (!sw.under && ws - W2.floor < SWIM.stand * S) { this.leave(P); return; }
    // the animation: stroke rate follows the speed
    a.swim = damp(a.swim, 1, 6, dt);
    a.swimUnder = damp(a.swimUnder, sw.under ? 1 : 0, 3, dt);
    a.swimFast = damp(a.swimFast, fast ? 1 : 0, 4, dt);
    a.swimFins = damp(a.swimFins || 0, (typeof Snorkel !== 'undefined' && Snorkel.gear) || (typeof Dive !== 'undefined' && Dive.scuba) ? 1 : 0, 3, dt);
    a.swimSp = sp;
    a.swimPitch = damp(a.swimPitch || 0, sw.under ? clamp((sw.pelvisV || 0) * -0.6, -0.7, 0.7) : 0, 4, dt);
    sw.pelvisV = (sw.pelvis - (sw.lastPelvis === undefined ? sw.pelvis : sw.lastPelvis)) / Math.max(dt, 1e-4);
    sw.lastPelvis = sw.pelvis;
    P.rig.ik = null;
    a.update(dt, 0, S);
    P.rig.fk(a.p, rootMatrix(P.rig.root, P.x, P.y, P.z, P.h, S));
    P.rig.stepBlend(dt);
  },
  surface(P, ws) {
    const sw = P.sw;
    sw.under = false; sw.dive = 0;
    FX.splash(P.x, ws, P.z, 0.4);
    if (sw.breath < 0.6) Audio.gasp(P.x, P.z, 1 - sw.breath);
  },
  // the nearest stretch of pool edge within reach, as the outward direction and the point on the coping
  edgeAt(P, W) {
    const p = W.pool, reach = 0.75;
    let best = null, bd = reach;
    const cand = [[P.x - p.x0, -1, 0, p.x0, P.z], [p.x1 - P.x, 1, 0, p.x1, P.z], [P.z - p.z0, 0, -1, P.x, p.z0], [p.z1 - P.z, 0, 1, P.x, p.z1]];
    for (const [d, nx, nz, ex, ez] of cand) {
      if (W.est && nz === 1) continue;   // the infinity edge: nothing to climb onto
      if (d < bd) { bd = d; best = { nx, nz, ex, ez }; }
    }
    return best;
  },
  startClimb(P, W, e) {
    const sw = P.sw;
    sw.climb = { t: 0, x0: P.x, z0: P.z, y0: P.y, ex: e.ex, ez: e.ez, nx: e.nx, nz: e.nz, deck: W.deck, ws: W.ws };
    P.h = Math.atan2(e.nx, e.nz);
    P.vx = P.vz = 0;
    P.anim.playClip('climbOut');
    Audio.splash(P.x, P.z, 0.3);
  },
  climbStep(P, dt, W) {
    const c = P.sw.climb, S = P.rig.S, a = P.anim;
    c.t += dt;
    const u = clamp(c.t / CLIPS.climbOut.dur, 0, 1);
    // hands on the coping, pull up, a knee onto the deck, stand: rising and moving forward over the edge
    const yK = [[0, c.y0], [0.35, c.ws - 0.95 * S], [0.65, c.deck - 0.4 * S], [1, c.deck]];
    const oK = [[0, -0.42], [0.35, -0.25], [0.65, 0.18], [1, 0.55]];
    const key = (K) => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const [t0, v0] = K[i], [t1, v1] = K[i + 1]; return lerp(v0, v1, smooth01((u - t0) / (t1 - t0))); };
    const off = key(oK);
    P.x = c.ex + c.nx * off + (c.nz ? c.x0 - c.ex : 0);
    P.z = c.ez + c.nz * off + (c.nx ? c.z0 - c.ez : 0);
    P.y = key(yK);
    a.swim = damp(a.swim, 0, 8, dt); a.swimUnder = 0;
    P.rig.ik = null;
    a.update(dt, 0, S);
    P.rig.fk(a.p, rootMatrix(P.rig.root, P.x, P.y, P.z, P.h, S));
    P.rig.stepBlend(dt);
    if (u >= 1) { FX.splash(c.ex, c.ws, c.ez, 0.25); this.leave(P); P.y = c.deck; }
  },
};

// ---------- the swimming animation: treading water, breaststroke, the crawl, and swimming under water ----------
const _swT = newPose(), _swM = newPose();
// 0..1 as q moves through [a, b] (eased), for piecewise strokes
const swSeg = (q, a, b) => smooth01(clamp((q - a) / (b - a), 0, 1));
function swimPose(an, out) {
  const t = an.t, sp = an.swimSp || 0, under = an.swimUnder || 0, fast = an.swimFast || 0;
  // ---- idle: treading water upright, arms sculling at the surface, legs cycling (an eggbeater) ----
  const T = poseCopy(_swT, POSES_NEUTRAL);
  T.ground = 0; T.hipY = 0.96;
  const w = t * 3.3;
  T.bodyPitch = 0.14 + 0.26 * under; T.sX = 0.06; T.nX = -0.12 - 0.15 * under;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, A = AK[i], L = LK[i], ph = i * Math.PI;
    T[A[0]] = -0.4 + 0.22 * Math.sin(w + ph * 0.0); T[A[1]] = 0.9; T[A[2]] = 0.25 + 0.4 * Math.sin(w + 1.2) * s * s; T[A[3]] = -0.75; T[A[5]] = 0.3 * Math.sin(w + 1.2);
    T[L[0]] = -0.9 + 0.35 * Math.sin(w * 1.05 + ph); T[L[3]] = 1.35 + 0.45 * Math.sin(w * 1.05 + ph + 1.6); T[L[1]] = 0.32; T[L[2]] = 0.35; T[L[4]] = 0.45;
  }
  // (under water, hanging still isn't upright: you lie flat in the water, finning slowly, hands out in front sculling)
  if (under > 0.01) {
    const hv = t * 1.6;
    T.bodyPitch = lerp(T.bodyPitch, 1.2 + 0.05 * Math.sin(hv * 0.5), under); T.nX = lerp(T.nX, -0.55, under); T.sX = lerp(T.sX, 0.02, under);
    for (let i = 0; i < 2; i++) {
      const A = AK[i], L = LK[i], fl = Math.sin(hv + (i ? Math.PI : 0));
      T[A[0]] = lerp(T[A[0]], -2.2 + 0.15 * Math.sin(hv + i), under); T[A[1]] = lerp(T[A[1]], 0.35, under); T[A[2]] = lerp(T[A[2]], 0.1, under); T[A[3]] = lerp(T[A[3]], -0.5, under); T[A[5]] = lerp(T[A[5]], 0.25 * Math.sin(hv * 1.3 + i), under);
      T[L[0]] = lerp(T[L[0]], 0.15 * fl, under); T[L[3]] = lerp(T[L[3]], 0.2 + 0.15 * Math.max(0, fl), under); T[L[1]] = lerp(T[L[1]], 0.06, under); T[L[2]] = lerp(T[L[2]], 0, under); T[L[4]] = lerp(T[L[4]], 0.9, under);
    }
  }
  // ---- moving ----
  const M = poseCopy(_swM, POSES_NEUTRAL);
  M.ground = 0; M.hipY = 0.96;
  const q = an.swimPh % TAU;
  // breaststroke (also the stroke under water): glide, sweep out and pull in to the chest, shoot forward; the frog
  // kick comes as the arms go forward
  const pull = swSeg(q, 0.35, 1.7) * (1 - swSeg(q, 2.2, 3.3));       // arms out and back
  const tuck = swSeg(q, 1.4, 2.2) * (1 - swSeg(q, 2.7, 3.4));        // hands at the chest, knees drawn up
  const kick = swSeg(q, 2.6, 3.1) * (1 - swSeg(q, 3.3, 4.2));
  const bF = -3.05 + 1.3 * pull + 0.3 * tuck, bA = 0.12 + 0.75 * pull - 0.5 * tuck, bE = -0.05 - 1.55 * Math.max(pull * 0.6, tuck);
  const legF = -1.05 * tuck + 0.08 * kick, legK = 2.1 * tuck + 0.06, legA = 0.06 + 0.45 * tuck + 0.35 * kick, legY = -0.55 * tuck;
  // the crawl: each arm pulls under the body to the hip, then swings out wide and over and back in front; the body
  // rolls with the stroke, the head turns to breathe, the legs flutter six beats to a stroke
  for (let i = 0; i < 2; i++) {
    const A = AK[i], L = LK[i];
    const u = ((q / TAU + (i ? 0.5 : 0)) % 1);
    let F, Ab, E;
    if (u < 0.6) { const k = u / 0.6; F = -Math.PI + Math.PI * smooth01(k); Ab = 0.14 + 0.08 * Math.sin(Math.PI * k); E = -0.2 - 1.15 * Math.sin(Math.PI * k); }
    else { const k = (u - 0.6) / 0.4; F = -Math.PI * smooth01(k); Ab = 0.22 + 1.2 * Math.sin(Math.PI * k); E = -0.3 - 1.35 * Math.sin(Math.PI * k); }
    const cF = F, cA = Ab, cE = E;
    // breaststroke vs crawl
    const k = fast * (1 - under);
    M[A[0]] = lerp(bF, cF, k); M[A[1]] = lerp(bA, cA, k); M[A[3]] = lerp(bE, cE, k); M[A[2]] = lerp(0.1 + 0.3 * tuck, 0.05, k); M[A[5]] = lerp(-0.4 * pull, 0.2, k);
    const fl = Math.sin(q * 3 + (i ? Math.PI : 0));
    M[L[0]] = lerp(legF, 0.28 * fl, k); M[L[3]] = lerp(legK, 0.12 + 0.22 * Math.max(0, Math.sin(q * 3 + (i ? Math.PI : 0) + 0.9)), k);
    M[L[1]] = lerp(legA, 0.04, k); M[L[2]] = lerp(legY, 0, k); M[L[4]] = lerp(0.9 + 0.3 * kick, 1.15, k);
  }
  // (with fins on, under water: arms back along your sides, a long slow flutter kick from the hips)
  const fin = (an.swimFins || 0) * under;
  if (fin > 0.01) for (let i = 0; i < 2; i++) {
    const A = AK[i], L = LK[i], fl = Math.sin(q * 1.5 + (i ? Math.PI : 0));
    M[A[0]] = lerp(M[A[0]], 0.15, fin); M[A[1]] = lerp(M[A[1]], 0.12, fin); M[A[2]] = lerp(M[A[2]], 0, fin); M[A[3]] = lerp(M[A[3]], -0.15, fin); M[A[5]] = lerp(M[A[5]], 0, fin);
    M[L[0]] = lerp(M[L[0]], 0.4 * fl, fin); M[L[3]] = lerp(M[L[3]], 0.15 + 0.35 * Math.max(0, Math.sin(q * 1.5 + (i ? Math.PI : 0) + 0.8)), fin); M[L[1]] = lerp(M[L[1]], 0.04, fin); M[L[2]] = lerp(M[L[2]], 0, fin); M[L[4]] = lerp(M[L[4]], 1.2, fin);
  }
  const kc = fast * (1 - under);
  M.bodyPitch = lerp(1.36 + 0.08 * Math.sin(q) + (an.swimPitch || 0), 1.45, kc) + 0.1 * under;
  M.sY = 0.5 * Math.sin(q - 0.6) * kc;
  M.nX = lerp(-0.5 + 0.3 * pull - 0.25 * tuck, -0.25, kc) + 0.45 * under;
  M.nY = 0.75 * Math.pow(Math.max(0, Math.sin(q * 0.5)), 6) * kc;
  M.sX = lerp(0.1 * tuck, 0.04, kc);
  // idle -> moving
  const mv = smooth01(sp / 0.75);
  poseLerp(out, T, M, mv);
  return out;
}
CLIPS.climbOut = { dur: 1.15, keys: [
  [0, mkPose({ ground: 0, hipY: 0.96, bodyPitch: 0.1, aFl0: -2.45, aAb0: 0.25, eFl0: -0.6, aFl1: -2.45, aAb1: 0.25, eFl1: -0.6, nX: -0.2, lFl0: -0.2, lFl1: 0.1, kFl0: 0.3, kFl1: 0.2 })],
  [0.4, mkPose({ ground: 0, hipY: 0.96, bodyPitch: 0.45, sX: 0.3, aFl0: -0.55, aAb0: 0.2, eFl0: -1.7, aFl1: -0.55, aAb1: 0.2, eFl1: -1.7, nX: -0.1, lFl0: -0.3, kFl0: 0.5, lFl1: 0.15, kFl1: 0.25 })],
  [0.75, mkPose({ ground: 0, hipY: 0.96, bodyPitch: 0.55, sX: 0.25, aFl0: -0.3, aAb0: 0.15, eFl0: -0.25, aFl1: -0.3, aAb1: 0.15, eFl1: -0.25, lFl0: -1.75, kFl0: 2.2, fFl0: 0.3, lFl1: 0.12, kFl1: 0.1 })],
  [1.15, newPose()],
] };

// ---------- under water: the light goes green-blue and thick, the surface glints overhead, sound is muffled ----------
const Underwater = {
  on: false, k: 0,
  init() {
    // the underside of the sea, seen from below
    const m = new THREE.MeshBasicMaterial({ color: 0x6fb8c4, transparent: true, opacity: 0.88, side: THREE.BackSide, depthWrite: false });
    m.onBeforeCompile = sh => Atmos.inject(sh, m);
    const g = new THREE.PlaneGeometry(2400, 1200).rotateX(-Math.PI / 2);
    this.ceiling = new THREE.Mesh(g, m);
    this.ceiling.position.set((JX0 - 60) / 2, WATER_Y - 0.03, BEACH_Z0 + 600);
    this.ceiling.visible = false;
    scene.add(this.ceiling);
    this.fog = new THREE.Color(0x1d5a63); this.fogPool = new THREE.Color(0x3a9ab0);
  },
  set(on) {
    if (on === this.on) return;
    this.on = on;
    if (!this.ceiling) this.init();
    // the haze's shape is kept aside while under water and put back after (the time of day only sets its density)
    const F = Atmos.U.uFogP.value;
    if (on) this.savedFog = F.clone();
    else if (this.savedFog) { F.y = this.savedFog.y; F.z = this.savedFog.z; F.w = this.savedFog.w; }
    this.ceiling.visible = on && this.sea;
    const el = $('underwater'); if (el) el.hidden = !on;
    if (Audio.under) Audio.under(on);
  },
  // is the camera itself below the water it's in?
  update(P) {
    if (!this.ceiling) this.init();
    const cp = camera.position, W = swimWater(cp.x, cp.z);
    const below = !!W && cp.y < W.ws - 0.04 && cp.y > W.floor - 0.5;
    this.sea = !!(W && W.sea) || (typeof Dive !== 'undefined' && !!Dive.site && !!W);
    // (Palm Key's lagoon is clear like a pool: light and blue-green, and you see a long way)
    this.pool = !!(W && W.pool) || (this.sea && nearPalmKey(cp.x, cp.z, 120));
    this.set(below);
    if (this.on) this.ceiling.visible = this.sea;
  },
  // after the time of day has set the haze: thick water haze while under
  apply() {
    if (!this.on) return;
    const U = Atmos.U;
    U.uFogP.value.set(this.pool ? 0.045 : 0.075, 0.0, 1, 1);
    if (scene.fog) scene.fog.color.copy(this.pool ? this.fogPool : this.fog);
    U.uFogSunCol.value.copy(this.pool ? this.fogPool : this.fog);
  },
};
