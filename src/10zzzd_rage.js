// ============================================================
// V205: road rage, and the city's own fender-benders. Bump into someone's car at city speeds and they don't all just
// drive off any more:
//  - some put their hazards on, get out and come to your window shouting. Stay in the car and they bang on the
//    glass and give up; get out and they want money for the damage (E pays it, and that's the end of it); drive
//    off and they get your plate. The tough ones, if you won't pay, take a swing at you;
//  - some lose it altogether: they put their foot down and come after you, ramming, till they've had enough.
// And now and then, somewhere ahead of you, two cars nose to tail with their hazards on and the drivers out in the
// road arguing. They sort it out, or it gets physical; get out and break it up (E) and they'll thank you for it.
// ============================================================
const RAGE = { cool: 45, flee: 0.35, confront: 0.4, maxImpact: 16, ambient: [150, 300] };
const RAGE_SAY = {
  out: ['Are you BLIND?!', 'Hey! HEY! You hit my car!', 'What is wrong with you?!', 'Did you even look?!', 'Unbelievable. UNBELIEVABLE.'],
  window: ['Get out of the car!', 'Look at me when I\'m talking to you!', 'Roll the window down!', 'I know you can hear me!'],
  demand: ['That bumper\'s coming out of your pocket.', 'You\'re paying for that.', 'Cash. Now. Or I call my insurance AND the cops.'],
  paid: ['...Fine. Watch where you\'re going.', 'Yeah. Don\'t let it happen again.', 'Whatever. Learn to drive.'],
  plate: ['I got your plate! I GOT YOUR PLATE!', 'Yeah, run! I\'ve got your plate!'],
  swing: ['Right. That\'s it.', 'You want to do this? Let\'s do this.'],
  giveup: ['Forget it. FORGET IT.', 'Unbelievable.', 'Idiot.'],
  chase: ['YOU\'RE DEAD!', 'Come back here!'],
  argue: ['You stopped dead in the road!', 'You were on your phone!', 'It was a yellow light!', 'Look at my car!', 'I\'m not paying for that!', 'Who taught you to drive?!', 'You came out of nowhere!', 'Back off!'],
  thanks: ['...You\'re right. It\'s just a car.', 'Okay. Okay. Let\'s just swap insurance.', 'Thanks. I was about to lose it.'],
};
const RoadRage = {
  inc: null, cool: 0, ambT: 120,
  // the driver of an ordinary car in traffic you've just hit, gently enough
  hit(v, amount, src) {
    if (this.inc || this.cool > 0 || !src || !src.isPlayer || !v.ai || v.ai.mode !== 'traffic' || v.driver !== 'npc' || v.hideDriver || v.dead) return false;
    if (v.policeUnit || v.t.bus || v.t.taxi || v.t.boat || v.t.air || v.t.moto || v.missionCar || v.counted) return false;
    if (Police.heatLevel > 0 || Missions.active || Game.over || !Player.vehicle || Player.vehicle.speed > RAGE.maxImpact || v.health < 500) return false;
    const r = Math.random();
    if (r < RAGE.flee) return false;
    this.cool = RAGE.cool;
    if (r < RAGE.flee + RAGE.confront) this.confront(v);
    else this.chase(v);
    return true;
  },
  // out of the car and over to you
  confront(v) {
    v.hazard = true; v.ai.hold = 1e9; v.ai.panic = 0;
    this.inc = { kind: 'confront', v, t: 0, st: 'stop', look: v.ai.look || randomLook(), tough: Math.random() < 0.5, fee: Math.round(rand(150, 450) / 10) * 10 };
  },
  chase(v) {
    v.hazard = false; v.honkT = 0;
    v.ai = Object.assign({}, v.ai, { mode: 'hunt', route: null, path: null, seg: 0, repath: 0, rev: 0, stuck: 0, off: 0, dropped: false, onDamaged: null });
    v.noBail = true;
    this.inc = { kind: 'chase', v, t: 0 };
    Audio.horn && Audio.horn(v.x, v.z, 1.2);
    HUD.toast('The other driver\'s lost it: they\'re coming after you');
  },
  update(dt) {
    this.cool = Math.max(0, this.cool - dt);
    if (this.inc) this.tick(dt);
    else if (this.scene) this.tickScene(dt);
    else this.ambient(dt);
  },
  tick(dt) {
    const I = this.inc, v = I.v, P = Player, pv = P.vehicle;
    I.t += dt;
    if (v.removed || v.dead) return this.done();
    if (Missions.active || Police.heatLevel > 1) return this.done(true);
    const px = pv ? pv.x : P.x, pz = pv ? pv.z : P.z;
    if (I.kind === 'chase') {
      if (I.t > 1 && Math.random() < dt * 0.3) { Audio.horn && Audio.horn(v.x, v.z, 0.8); }
      const far = d2(v.x, v.z, px, pz) > 200 * 200;
      if (I.t > rand(35, 50) || far || !pv) { if (v.ai) { v.ai.mode = 'leave'; Traffic.reroute(v); } if (far) HUD.toast('You lost them'); return this.done(); }
      return;
    }
    // confront
    const p = I.p;
    if (I.st === 'stop') {
      if (I.t > 1.2 && v.speed < 1) { I.p = Peds.fromCar(v, 1, I.look, 'idle', { hide: true, tag: 'rage', noMind: true }); I.p.fairGame = true; I.p.timer = 1e9; I.st = 'out'; I.t = 0; }
      else if (I.t > 6) return this.release();
      return;
    }
    if (!p || p.removed || p.dead) return this.release();
    if (p.rag || p.state === 'fly' || p.state === 'down' || p.state === 'getup') { if (p.ko || p.dead) { I.st = 'beaten'; } return; }
    if (I.st === 'beaten') { if (I.t > 1) this.back(); return; }
    const d = Math.hypot(p.x - px, p.z - pz);
    if (I.st === 'out') {
      if (p.state === 'leavecar') return;
      Brain.bark(p, pick(RAGE_SAY.out), 2.4, 'angry'); I.st = 'walk'; I.t = 0;
    }
    if (I.st === 'walk' || I.st === 'window') {
      // gone: they get your plate
      if (d > 30) { Brain.bark(p, pick(RAGE_SAY.plate), 2.6, 'angry'); return this.back(); }
      if (pv) {
        const [dx, dz] = doorSpot(pv, 1), w = Math.hypot(dx - p.x, dz - p.z);
        if (w > 0.9) { p.state = 'goto'; p.target = { x: dx, z: dz, run: true, then: 'stand' }; }
        else {
          if (I.st !== 'window') { I.st = 'window'; I.t = 0; }
          p.state = 'stand'; p.standH = Math.atan2(pv.x - p.x, pv.z - p.z);
          if ((I.bang = (I.bang || 0) - dt) <= 0) { I.bang = rand(1.4, 2.4); p.anim.jolt(-2, 0, 0, 3, 0, 0); Audio.thud && Audio.thud(pv.x, pv.z); FX.shake = Math.max(FX.shake, 0.05); if (Math.random() < 0.6) Brain.bark(p, pick(RAGE_SAY.window), 2.2, 'angry'); }
          if (I.st === 'window' && I.t > 9) { Brain.bark(p, pick(RAGE_SAY.giveup), 2, 'angry'); return this.back(); }
        }
      } else {
        // you got out: face to face, and they want paying
        if (d > 1.6) { p.state = 'goto'; p.target = { x: P.x, z: P.z, run: d > 6, then: 'stand' }; }
        else { I.st = 'demand'; I.t = 0; p.state = 'stand'; p.standH = Math.atan2(P.x - p.x, P.z - p.z); Brain.bark(p, `${pick(RAGE_SAY.demand)} ${fmtMoney(I.fee)}.`, 3, 'angry'); }
      }
      return;
    }
    if (I.st === 'demand') {
      p.standH = Math.atan2(P.x - p.x, P.z - p.z);
      if (pv || d > 14) { Brain.bark(p, pick(RAGE_SAY.plate), 2.6, 'angry'); return this.back(); }
      if (I.t > 12) {
        if (I.tough) { Brain.bark(p, pick(RAGE_SAY.swing), 2.2, 'angry'); p.tough = true; p.state = 'fight'; p.aggro = 40; I.st = 'fight'; I.t = 0; }
        else { Brain.bark(p, pick(RAGE_SAY.giveup), 2, 'angry'); this.back(); }
      }
      return;
    }
    if (I.st === 'fight') {
      if (I.t > 30 || d > 25 || pv) { p.aggro = 0; this.back(); }
      else p.aggro = Math.max(p.aggro, 5);
      return;
    }
    if (I.st === 'back') {
      const [dx, dz] = doorSpot(v, 1);
      if (d2(p.x, p.z, dx, dz) < 1.6 * 1.6 || I.t > 12) return this.release();
      if (p.state !== 'goto') { p.state = 'goto'; p.target = { x: dx, z: dz, then: 'stand' }; }
      p.target.x = dx; p.target.z = dz;
    }
  },
  // back to their car (and on their way)
  back() { const I = this.inc; if (!I) return; I.st = 'back'; I.t = 0; if (I.p && !I.p.removed) { I.p.aggro = 0; I.p.state = 'goto'; } },
  release() {
    const I = this.inc; if (!I) return;
    if (I.p && !I.p.removed) I.p.remove();
    const v = I.v;
    if (v && !v.removed && !v.dead) { v.hideDriver = false; v.hazard = false; if (v.ai) { v.ai.hold = 0; v.ai.panic = 0; } }
    this.done();
  },
  done(quiet) {
    const I = this.inc; this.inc = null;
    if (quiet && I && I.p && !I.p.removed) { I.p.aggro = 0; I.p.state = 'flee'; I.p.timer = 6; I.p.flee.x = Player.x; I.p.flee.z = Player.z; }
  },
  promptE(key) {
    const I = this.inc;
    if (I && I.st === 'demand' && !Player.vehicle) return `${key('E')} Pay for the damage (${fmtMoney(I.fee)})`;
    const S = this.scene;
    if (S && S.st === 'argue' && !Player.vehicle && S.ps.some(p => p && !p.removed && d2(p.x, p.z, Player.x, Player.z) < 3.5 * 3.5)) return `${key('E')} Break it up`;
    return null;
  },
  interact() {
    const I = this.inc;
    if (I && I.st === 'demand' && !Player.vehicle) {
      if (!Money.can(I.fee)) { HUD.toast(`You don't have ${fmtMoney(I.fee)}`); return true; }
      Money.pay(I.fee); Audio.cash && Audio.cash();
      Brain.bark(I.p, pick(RAGE_SAY.paid), 2.4, 'calm');
      HUD.toast(`You paid ${fmtMoney(I.fee)} for the damage`);
      this.back();
      return true;
    }
    const S = this.scene;
    if (S && S.st === 'argue' && this.promptE(k => k)) {
      for (const p of S.ps) if (p && !p.removed) { p.state = 'stand'; }
      Brain.bark(S.ps[0], pick(RAGE_SAY.thanks), 2.6, 'calm');
      S.st = 'part'; S.t = 0; S.broke = true;
      HUD.toast('You calm them down');
      return true;
    }
    return false;
  },
  // ---------- the city's own: a fender-bender somewhere ahead ----------
  ambient(dt) {
    const P = Player, pv = P.vehicle;
    if (!pv || Missions.active || Police.heatLevel > 0 || Game.over) return;
    this.ambT -= dt;
    if (this.ambT > 0) return;
    this.ambT = rand(RAGE.ambient[0], RAGE.ambient[1]);
    this.stage();
  },
  stage() {
    const P = Player, pv = P.vehicle, fx = pv ? Math.sin(pv.h) : Math.sin(P.h), fz = pv ? Math.cos(pv.h) : Math.cos(P.h), px = pv ? pv.x : P.x, pz = pv ? pv.z : P.z;
    let a = null, best = Infinity;
    for (const v of Vehicles.list) {
      if (!v.ai || v.ai.mode !== 'traffic' || v.driver !== 'npc' || v.hideDriver || v.dead || v.isPlayer || v.policeUnit || v.t.bus || v.t.moto || v.missionCar || v.onDeck) continue;
      const dx = v.x - px, dz = v.z - pz, d = Math.hypot(dx, dz);
      if (d < 60 || d > 170 || (dx * fx + dz * fz) / d < 0.6) continue;
      if (Math.abs(d - 110) < best) { best = Math.abs(d - 110); a = v; }
    }
    if (!a) return false;
    // the one behind it, into its back
    const type = pick(['sedan', 'compact', 'suv', 'pickup', 'sedan']), T = VTYPES[type];
    const [bx, bz] = a.local(0, -(a.t.L / 2 + T.L / 2 + 0.25));
    if (!pointFree(bx, bz, 1.2) || !onRoad(bx, bz)) return false;
    for (const o of Vehicles.list) if (o !== a && d2(o.x, o.z, bx, bz) < 4 * 4) return false;
    const b = Vehicles.spawn(type, bx, bz, a.h + rand(-0.12, 0.12));
    Traffic.makeTrafficAI && Traffic.makeTrafficAI(b, [nearestNode(b.x, b.z), nearestNode(a.x + Math.sin(a.h) * 60, a.z + Math.cos(a.h) * 60)]);
    for (const v of [a, b]) { v.ai.hold = 1e9; v.ai.panic = 0; v.hazard = true; v.vx = v.vz = 0; }
    a.damage(90, null); b.damage(110, null);
    this.scene = { a, b, t: 0, st: 'stop', ps: [], looks: [a.ai.look || randomLook(), b.ai && b.ai.look || randomLook()] };
    return true;
  },
  tickScene(dt) {
    const S = this.scene, P = Player;
    S.t += dt;
    const px = P.vehicle ? P.vehicle.x : P.x, pz = P.vehicle ? P.vehicle.z : P.z;
    const gone = [S.a, S.b].some(v => v.removed || v.dead);
    if (gone || Missions.active || d2(px, pz, S.a.x, S.a.z) > 320 * 320) return this.endScene(true);
    if (S.st === 'stop') {
      if (S.t < 1) return;
      // out, and at it between the cars
      const [mx, mz] = S.a.local(-(S.a.t.Wd / 2 + 1.2), -S.a.t.L / 2);
      [S.a, S.b].forEach((v, i) => { const p = Peds.fromCar(v, 1, S.looks[i], 'idle', { hide: true, tag: 'rage', noMind: true }); p.timer = 1e9; p.fairGame = true; p.home = { x: mx + (i ? -0.7 : 0.7) * Math.sin(S.a.h), z: mz + (i ? -0.7 : 0.7) * Math.cos(S.a.h) }; S.ps.push(p); });
      S.st = 'argue'; S.t = 0; S.end = rand(40, 60); S.rough = Math.random() < 0.3;
      return;
    }
    const [p0, p1] = S.ps;
    if (S.st === 'argue') {
      for (const [p, q] of [[p0, p1], [p1, p0]]) {
        if (!p || p.removed || p.rag || p.state === 'leavecar') continue;
        if (d2(p.x, p.z, p.home.x, p.home.z) > 0.5 * 0.5 && p.state !== 'goto') { p.state = 'goto'; p.target = { x: p.home.x, z: p.home.z, then: 'stand' }; }
        if (p.state === 'stand' && q && !q.removed) p.standH = Math.atan2(q.x - p.x, q.z - p.z);
      }
      if ((S.barkT = (S.barkT || 0) - dt) <= 0) {
        S.barkT = rand(2, 3.5);
        const p = Math.random() < 0.5 ? p0 : p1;
        if (p && !p.removed && !p.rag) { Brain.bark(p, pick(RAGE_SAY.argue), 2.2, 'angry'); p.anim.jolt(-1.5, rand(-2, 2), 0, 2, rand(-1.5, 1.5), 0); }
        // (getting physical: a shove)
        if (S.rough && S.t > 15 && Math.random() < 0.45 && p0 && p1 && !p0.removed && !p1.removed && !p0.rag && !p1.rag) {
          const [s, o] = Math.random() < 0.5 ? [p0, p1] : [p1, p0], dx = o.x - s.x, dz = o.z - s.z, l = Math.hypot(dx, dz) || 1;
          s.anim.attack('shove'); o.shove(dx / l * 2.2, dz / l * 2.2); o.anim.jolt(-3, 0, 0, -4, 0, 0); Audio.thud && Audio.thud(o.x, o.z);
        }
      }
      if (S.t > S.end) { S.st = 'part'; S.t = 0; }
      return;
    }
    if (S.st === 'part') {
      // back to the cars and away
      let inN = 0;
      [S.a, S.b].forEach((v, i) => {
        const p = S.ps[i];
        if (!p || p.removed) { inN++; return; }
        const [dx, dz] = doorSpot(v, 1);
        if (d2(p.x, p.z, dx, dz) < 1.6 * 1.6 || S.t > 14) { p.remove(); v.hideDriver = false; v.hazard = false; if (v.ai) { v.ai.hold = 0; v.ai.panic = 0; } inN++; }
        else if (p.state !== 'goto' && !p.rag) { p.state = 'goto'; p.target = { x: dx, z: dz, then: 'stand' }; }
      });
      if (inN === 2) this.endScene(false);
    }
  },
  endScene(now) {
    const S = this.scene; this.scene = null;
    if (!S) return;
    for (const p of S.ps) if (p && !p.removed) { if (now) p.remove(); }
    for (const v of [S.a, S.b]) if (v && !v.removed && !v.dead) { v.hideDriver = false; v.hazard = false; if (v.ai) { v.ai.hold = 0; v.ai.panic = 0; } }
  },
  blips() { const S = this.scene; return S && S.st !== 'stop' && S.st !== 'part' ? [{ x: S.a.x, z: S.a.z, glyph: '!', color: '#ffb547', small: true, name: 'Fender-bender', desc: 'Two drivers arguing in the road' }] : []; },
};
// (hit someone's car and they might not just drive off: Traffic's own reaction only if RoadRage doesn't take it)
{
  const od = Traffic.onDamaged;
  Traffic.onDamaged = function (v, amount, src) { if (RoadRage.hit(v, amount, src)) return; return od.call(this, v, amount, src); };
}
