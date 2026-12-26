// ============================================================
// V201: a human shield. With a gun out, walk up close behind or in front of someone and H (it's a pistol or an SMG
// for this: you switch to one if you have one): an arm round their neck, the gun
// beside their head, and they're in front of you, hands up. It's always called in (two stars), but the police
// hold their fire while you've got them: they spread out at a distance, guns on you, telling you to let them go.
// You walk, not run, and you can shoot one-handed over their shoulder. Gang members don't care who's in the way,
// and whoever you're holding takes what they fire. H again and you shove them away. Hold them too long, get hit,
// get in a car or drop your guard and they break free: an elbow, and they're gone.
// ============================================================
const SHIELD = { reach: 1.7, hold: [35, 50], fwd: 0.4, side: -0.16, top: 1.9 };
CRIMES.hostage = [1, 2, 0.95];
const Shield = {
  p: null, t: 0, barkT: 0, freed: [],
  // one-handed guns only (a rifle needs both hands)
  oneHanded(k) { return k === 'pistol' || k === 'smg'; },
  // who's in reach in front of you
  target() {
    const P = Player;
    if (this.p || P.vehicle || P.state !== 'foot' || P.rag || Game.over || !Arsenal.armed) return null;
    const fx = Math.sin(P.h), fz = Math.cos(P.h);
    let best = null, bd = SHIELD.reach;
    for (const q of Peds.list) {
      if (q.removed || q.dead || q.rag || q.cop || q.slot < 0 || q.state === 'fly' || q.state === 'down' || q.state === 'getup' || q.state === 'leavecar') continue;
      if (q.tag && q.tag !== 'life') continue;
      if (q.hostile || q.gunType || q.state === 'fight' || q.state === 'date' || q.state === 'sit') continue;
      const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz);
      if (d > bd || Math.abs(q.y - P.y) > 0.8) continue;
      if (d > 0.3 && (dx * fx + dz * fz) / d < 0.35) continue;
      best = q; bd = d;
    }
    return best;
  },
  // (while you've got someone: first in line, so it always shows)
  promptHeld(key) { return this.p ? `${key('H')} Let them go` : null; },
  prompt(key) {
    if (this.p) return `${key('H')} Let them go`;
    const q = this.target();
    if (!q) return null;
    return this.oneHanded(Arsenal.cur) || Arsenal.owned('pistol') || Arsenal.owned('smg') ? `${key('H')} Grab them as a shield` : null;
  },
  key() {
    if (this.p) { this.release('shove'); return true; }
    const q = this.target();
    if (!q) return false;
    if (!this.oneHanded(Arsenal.cur)) {
      const k = Arsenal.owned('pistol') ? 'pistol' : Arsenal.owned('smg') ? 'smg' : null;
      if (!k) { HUD.toast('You need a free hand: a pistol or an SMG'); return true; }
      Arsenal.select(k);
    }
    this.grab(q);
    return true;
  },
  grab(q) {
    const P = Player;
    this.p = q; this.t = rand(SHIELD.hold[0], SHIELD.hold[1]); this.barkT = 2.5;
    // (theirs to get back when it's over: the mind that runs them, what they were doing)
    q.shieldKeep = { mind: q.mind, tag: q.tag, curious: q.curious };
    q.mind = null; q.tag = 'shield'; q.curious = false; q.shield = true;
    q.state = 'guard'; q.vx = q.vz = 0; q.sitT = 0;
    P.h = Math.atan2(q.x - P.x, q.z - P.z);
    this.place(0);
    q.anim.jolt(-3, 0, 0, 3, 0, 0);
    Audio.thud && Audio.thud(q.x, q.z);
    Brain.bark(q, pick(['No, no, please!', 'Okay! Okay! Don\'t shoot!', 'Please, I\'ve got kids!', 'Don\'t hurt me!']), 2.4, 'scared');
    Police.crime('hostage', P.x, P.z);
    Save.d.stats.hostages = (Save.d.stats.hostages || 0) + 1;
    HUD.toast('You\'ve got a hostage: the police will hold their fire');
  },
  // in front of you and a little to the left, your gun hand free on the right
  place(dt) {
    const P = Player, q = this.p, fx = Math.sin(P.h), fz = Math.cos(P.h);
    const x = P.x + fx * SHIELD.fwd + fz * SHIELD.side, z = P.z + fz * SHIELD.fwd - fx * SHIELD.side;
    q.x = x; q.z = z; q.y = P.y; q.h = P.h; q.wantH = P.h; q.vx = P.vx || 0; q.vz = P.vz || 0;
    q.state = 'guard'; q.handsUpT = Math.max(q.handsUpT || 0, 0.3); q.crouched = false; q.stun = 0;
  },
  update(dt) {
    for (const f of this.freed) { f.t -= dt; if ((f.t <= 0 || f.q.removed || f.q.dead) && !f.q.mind) f.q.mind = f.mind; }
    this.freed = this.freed.filter(f => f.q.mind !== f.mind);
    const q = this.p, P = Player;
    if (!q) return;
    if (q.removed) { this.p = null; return; }
    // what ends it
    if (q.dead) return this.release('dead');
    if (q.rag) return this.release('fell');
    if (P.vehicle || P.state === 'entering') return this.release('shove');
    if (P.rag || P.state !== 'foot' || Game.over) return this.release('free');
    if (!Arsenal.armed) return this.release('free');
    this.t -= dt * (P.crouch ? 4 : 1);
    if (this.t <= 0) return this.release('free');
    this.place(dt);
    // a struggle now and then
    if (Math.random() < dt * 0.5) q.anim.jolt(rand(-2, 2), rand(-2, 2), 0, rand(-1.5, 1.5), rand(-2, 2), 0);
    // the police, holding off: guns on you, telling you to let them go
    this.barkT -= dt;
    if (this.barkT <= 0) {
      this.barkT = rand(3.5, 6.5);
      const cops = Peds.list.filter(c => c.cop && !c.removed && !c.dead && !c.rag && d2(c.x, c.z, P.x, P.z) < 45 * 45);
      if (cops.length) Brain.bark(pick(cops), pick(['Let them go!', 'Drop the weapon!', 'Nobody has to get hurt!', 'Hold your fire! Hold your fire!', 'Let them go and we can talk!', 'You\'re not walking out of this!']), 2.4, 'angry');
      else if (Math.random() < 0.5) Brain.bark(q, pick(['Please...', 'I won\'t say anything, I swear.', 'Just let me go.', 'You\'re hurting me!']), 2.2, 'scared');
    }
  },
  // over: shoved away, broken free, or it ended some other way
  release(how) {
    const q = this.p, P = Player;
    this.p = null; this.lastEnd = how;
    if (!q || q.removed) return;
    const K = q.shieldKeep || {};
    q.shield = false; q.shieldKeep = null; q.tag = K.tag || null; q.curious = K.curious !== undefined ? K.curious : true;
    if (q.dead || q.rag) { q.mind = K.mind || null; return; }
    // (their own mind back once they've got clear: until then, they just run)
    if (K.mind) this.freed.push({ q, mind: K.mind, t: 12 });
    const fx = Math.sin(P.h), fz = Math.cos(P.h);
    if (how === 'free') {
      // an elbow, and they're gone
      P.stun = Math.max(P.stun || 0, 0.7); P.anim.jolt(-4, 1.5, 0, -3, 1, 0);
      Audio.punch && Audio.punch(P.x, P.z, 0.8);
      HUD.toast('They break free');
      Brain.bark(q, pick(['Get off me!', 'Help! Somebody help!', 'Psycho!']), 2.2, 'scared');
    } else if (how === 'shove') { q.shove(fx * 3.2, fz * 3.2); Brain.bark(q, pick(['Oh god...', 'Thank you, thank you...', 'Help!']), 2, 'scared'); }
    q.state = 'flee'; q.timer = rand(8, 12); q.flee.x = P.x; q.flee.z = P.z;
    q.handsUpT = 0;
  },
  // (the police hold their fire while you've got one)
  holdFire(shooter) { return !!this.p && !!shooter && !!shooter.cop; },
};
