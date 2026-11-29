// ============================================================
// V206: stealth takedowns. Crouch, creep up behind someone who hasn't seen you coming, fists out, and H: an arm round
// their neck from behind, a few seconds of struggling, and they go limp and slide to the ground, out for a minute.
// Quiet: nobody calls anything in unless somebody saw it happen (or it was a police officer and another one saw).
// It works on a guard who's standing about on a job, too, which is the point: one less gun when it starts.
// (With a gun out, H is still the human shield, V201.)
// ============================================================
POSES.chokeHold = mkPose({ nX: 0.08, bodyPitch: 0.08, aFl0: -1.25, aAb0: 0.1, aYw0: 0.85, eFl0: -1.75, tw0: 0.2, aFl1: -1.25, aAb1: 0.1, aYw1: 0.85, eFl1: -1.75, tw1: 0.2, kFl0: 0.18, kFl1: 0.18 });
POSES.chokeHeld = mkPose({ nX: -0.25, bodyPitch: -0.12, aFl0: -0.95, aAb0: 0.3, aYw0: 0.55, eFl0: -2.15, aFl1: -0.95, aAb1: 0.3, aYw1: 0.55, eFl1: -2.15, kFl0: 0.12, kFl1: 0.12 });
const TAKEDOWN = { reach: 1.4, dur: 2.6, out: 60, seen: 18 };
const Takedown = {
  cur: null, outs: [],
  // who's in front of you, close, with their back to you, and doing nothing that has them on their guard
  target() {
    const P = Player;
    if (this.cur || P.vehicle || P.state !== 'foot' || P.rag || Game.over || Arsenal.armed || !P.crouch || Acts.cur) return null;
    const fx = Math.sin(P.h), fz = Math.cos(P.h);
    let best = null, bd = TAKEDOWN.reach;
    for (const q of Peds.list) {
      if (q.removed || q.dead || q.rag || q.slot < 0 || q.shield || q.remote || q.state === 'leavecar' || q.state === 'fly' || q.state === 'down' || q.state === 'getup') continue;
      if (!/^(walk|idle|stand|wait|xwait|chat|film|watch|guard|busk|goto)$/.test(q.state)) continue;
      if (q.tag === 'fights' || q.tag === 'rage' || q.tag === 'hopp' || q.tag === 'repo' || q.tag === 'patient') continue;
      if (q.hostile && q.state !== 'idle') continue;
      const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz);
      if (d > bd || Math.abs(q.y - P.y) > 0.8) continue;
      // you facing them, them facing away from you
      if (d > 0.3 && (dx * fx + dz * fz) / d < 0.4) continue;
      if ((-(dx) * Math.sin(q.h) - dz * Math.cos(q.h)) / (d || 1) > -0.35) continue;
      best = q; bd = d;
    }
    return best;
  },
  prompt(key) {
    if (this.cur) return null;
    const q = this.target(); if (!q) return null;
    const pp = typeof Pickpocket !== 'undefined' ? Pickpocket.prompt(key) : null;
    return `${key('H')} Take them down quietly${pp ? ` &nbsp; ${pp}` : ''}`;
  },
  key() {
    const q = this.target();
    if (!q) return false;
    this.start(q);
    return true;
  },
  start(q) {
    const P = Player, h = q.h;
    // (in behind them, facing the way they face)
    const x = q.x - Math.sin(h) * 0.42, z = q.z - Math.cos(h) * 0.42;
    const keep = { mind: q.mind, tag: q.tag };
    q.mind = null; q.state = 'guard'; q.vx = q.vz = 0; q.keepOver = true; q.noSep = true; q.tdKeep = keep;
    this.cur = { q, t: 0, h, x, z };
    const self = this;
    Acts.start({
      name: 'takedown', smooth: true,
      steps: [{ label: 'Takedown', dur: TAKEDOWN.dur, x, z, h, ease: 0.2,
        noSkip: () => true,
        drive(a, dt) { a.over = POSES.chokeHold; a.overW = 1; a.crouch = 0; self.hold(dt); return 0; },
      }],
      end: null,
      done: () => self.drop(),
      cancel: () => self.drop(true),
    });
    if (!Acts.cur) { this.release(q, true); this.cur = null; return; }
    Audio.thud && Audio.thud(q.x, q.z);
    q.anim.jolt(-4, 0, 0, -3, 0, 0);
  },
  // the struggle: held up against you, hands at your arm
  hold(dt) {
    const C = this.cur; if (!C) return;
    const q = C.q;
    C.t += dt;
    q.x = C.x + Math.sin(C.h) * 0.42; q.z = C.z + Math.cos(C.h) * 0.42; q.h = C.h; q.wantH = C.h; q.state = 'guard';
    q.anim.over = POSES.chokeHeld; q.anim.overW = 1;
    if (Math.random() < dt * 9 * Math.max(0.15, 1 - C.t / TAKEDOWN.dur)) q.anim.jolt(rand(-2.5, 2.5), rand(-2, 2), rand(-1, 1), rand(-2, 2), rand(-1.5, 1.5), 0);
  },
  // limp: down they go, out for a minute; and was anyone watching?
  drop(cancelled) {
    const C = this.cur; this.cur = null;
    if (!C) return;
    const q = C.q;
    if (q.removed || q.dead) return;
    q.anim.over = null; q.anim.overW = 0; q.keepOver = false; q.noSep = false;
    const K = q.tdKeep || {}; q.tdKeep = null; q.mind = K.mind || null;
    if (cancelled) { this.release(q); return; }
    Body.ragdoll(q, Math.sin(C.h) * 0.4, 0.15, Math.cos(C.h) * 0.4, -0.5);
    q.state = 'fly'; q.ko = true; q.aggro = 0; q.hostile = false;
    this.outs.push({ q, set: false });
    Save.d.stats.takedowns = (Save.d.stats.takedowns || 0) + 1;
    if (q.tag && Missions.onPedHurt) Missions.onPedHurt(q);
    // witnesses: anyone looking this way, near enough
    const P = Player;
    let seen = null;
    for (const w of Peds.list) {
      if (w === q || w.removed || w.dead || w.rag || w.slot < 0 || w.state === 'fly' || w.state === 'down') continue;
      const d = Math.hypot(w.x - P.x, w.z - P.z);
      if (d > TAKEDOWN.seen) continue;
      const fx = Math.sin(w.h), fz = Math.cos(w.h);
      if (d > 2.5 && ((P.x - w.x) * fx + (P.z - w.z) * fz) / d < 0.45) continue;
      if (!lineOfSight(w.x, w.z, P.x, P.z)) continue;
      if (q.cop && !w.cop) { seen = seen || w; continue; }
      seen = w; break;
    }
    this.lastSeen = !!seen;
    if (seen) {
      if (seen.mind) Brain.bark(seen, pick(['Oh my God!', 'Hey! What are you doing?!', 'Somebody call the police!']), 2.4, 'scared');
      Police.crime(q.cop ? 'punchCop' : 'punch', P.x, P.z);
      HUD.toast('Someone saw that');
    } else HUD.toast('Out cold. Nobody saw a thing.');
  },
  release(q, quiet) {
    if (!q || q.removed) return;
    const K = q.tdKeep || {}; q.tdKeep = null;
    if (K.mind) q.mind = K.mind;
    q.keepOver = false; q.noSep = false; q.anim.over = null; q.anim.overW = 0;
    if (!quiet) { q.state = 'flee'; q.timer = rand(6, 9); q.flee.x = Player.x; q.flee.z = Player.z; }
    else q.state = 'idle';
  },
  update(dt) {
    // (a long minute on the ground: longer than an ordinary knockout)
    for (const o of this.outs) if (!o.set && !o.q.removed && o.q.state === 'down') { o.q.timer = TAKEDOWN.out; o.set = true; }
    this.outs = this.outs.filter(o => !o.set && !o.q.removed);
  },
};
