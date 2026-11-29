// ============================================================
// V193: pickpocketing. Come up behind someone in the street (close, at their back, not running) and E lifts their
// wallet: a quick hand into the pocket and away. Crouched, they're less likely to feel it. Most of the time it works:
// a few dollars to a lot more, by how well off they look, and now and then they notice a few seconds later and shout
// for the police. Fumble it and they turn round on you: most run off yelling (someone calls it in), the tough ones
// swing at you. Once each: they keep a hand on their pocket after that.
// ============================================================
POSES.pickReach = mkPose({ bodyPitch: 0.22, kFl0: 0.28, kFl1: 0.28, lFl0: -0.2, lFl1: -0.2, aFl1: -0.85, aAb1: -0.18, eFl1: -0.25, aFl0: -0.2, eFl0: -0.6, nX: 0.2 });
const PICK = { reach: 1.25, base: 0.66, crouch: 0.18, late: [0.3, 0.12] };
const Pickpocket = {
  poseT: 0, pend: [],
  S() { return Save.d.pick || (Save.d.pick = { tries: 0, lifted: 0, take: 0, caught: 0 }); },
  roll() { return Math.random(); },
  // someone close in front of you with their back to you, going about their business
  target() {
    const P = Player;
    if (P.vehicle || P.state !== 'foot' || P.aiming || Acts.cur || Game.over) return null;
    if (Math.hypot(P.vx || 0, P.vz || 0) > 4.2) return null;
    let best = null, bd = PICK.reach * PICK.reach;
    for (const p of Peds.list) {
      if (p.removed || p.dead || p.rag || p.cop || p.tag || p.picked || p.hostile || p.fairGame) continue;
      if (/^(flee|fight|fly|getup|down|leavecar|gunfight|sit|bathe)$/.test(p.state || '')) continue;
      const dx = P.x - p.x, dz = P.z - p.z, d = dx * dx + dz * dz;
      if (d > bd || Math.abs((p.y || 0) - P.y) > 1) continue;
      // (behind them: you're on the far side of their back)
      const L = Math.sqrt(d) || 1, back = (dx * Math.sin(p.h) + dz * Math.cos(p.h)) / L;
      if (back > -0.35) continue;
      bd = d; best = p;
    }
    return best;
  },
  prompt(key) { const p = this.target(); return p ? `${key('E')} Lift their wallet${Player.crouch ? '' : ' (crouch and they\'re less likely to feel it)'}` : null; },
  interact() {
    const p = this.target(); if (!p) return false;
    const P = Player, S = this.S();
    S.tries++; p.picked = true;
    this.poseT = 0.55; P.h = Math.atan2(p.x - P.x, p.z - P.z);
    const chance = PICK.base + (P.crouch ? PICK.crouch : 0) - (Math.hypot(p.vx || 0, p.vz || 0) > 1.6 ? 0.12 : 0);
    if (this.roll() < chance) {
      const wl = p.look && p.look.wealth !== undefined ? p.look.wealth : 1, cash = Math.max(4, Math.round(rand(10, 55) * (0.5 + wl)));
      Game.addCash(cash); S.lifted++; S.take += cash;
      HUD.toast(`Lifted: ${fmtMoney(cash)} from a ${pick(['leather wallet', 'card holder', 'money clip', 'purse', 'back pocket'])}`, 'money');
      Audio.cash && Audio.cash();
      // (now and then they feel for it a few seconds later)
      if (this.roll() < PICK.late[P.crouch ? 1 : 0]) this.pend.push({ p, at: Game.time + rand(2, 5) });
    } else this.caught(p, true);
    return true;
  },
  // they've noticed: a shout, most run (and someone calls it in), the tough ones come for you
  caught(p, now) {
    if (p.removed || p.dead) return;
    const S = this.S(); S.caught++;
    const line = now ? pick(['Hey! Get your hand out of my pocket!', 'Thief! THIEF!', 'Whoa, whoa! What are you doing?']) : pick(['My wallet! Someone took my wallet!', 'Hey! That guy took my wallet!', 'Where\'s my... THIEF!']);
    if (p.mind && typeof Brain !== 'undefined' && Brain.bark) Brain.bark(p, line, 2.4, 'angry'); else if (typeof Voices !== 'undefined' && Voices.street) Voices.street(p, line, 'angry');
    HUD.toast(now ? 'They felt it' : 'They\'ve noticed their wallet\'s gone');
    if (p.tough && now) { p.state = 'fight'; p.aggro = 20; p.fairGame = false; }
    else { p.state = 'flee'; p.timer = rand(6, 10); p.flee.x = Player.x; p.flee.z = Player.z; if (p.mind && typeof Brain !== 'undefined' && Brain.struck) Brain.struck(p); }
    if (d2(p.x, p.z, Player.x, Player.z) < 40 * 40) Police.crime('theft', p.x, p.z);
  },
  update(dt) {
    if (this.poseT > 0) { this.poseT -= dt; Player.anim.over = POSES.pickReach; Player.anim.overW = clamp(this.poseT / 0.15, 0, 1); if (this.poseT <= 0) Player.anim.overW = 0; }
    for (let i = this.pend.length - 1; i >= 0; i--) { const q = this.pend[i]; if (Game.time >= q.at) { this.pend.splice(i, 1); this.caught(q.p, false); } }
  },
};
