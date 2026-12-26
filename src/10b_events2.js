// ============================================================
// V159: more of the street throwing things at you (random events, as in 10b_events.js: a blue blip shows where,
// get involved or don't).
//  - A fender-bender: two cars stopped nose to tail with their hazards on, the drivers out and shouting at each
//    other. Step in (E) and calm them down; leave it and it turns into a fight.
//  - Someone's collapsed on the sidewalk, a bystander shouting for help. Kneel and do CPR (hold E) till they come
//    round: they'll find you to say thank you.
//  - A lost dog: its owner's out calling for it. Find it (somewhere round the block, running loose), E to get hold
//    of it, and it follows you back.
//  - A driver trapped in a smoking wreck: get the door open and pull them out (E) before it goes up.
//  - A foot chase: a police officer running after someone; bring the runner down and the officer's grateful.
// ============================================================
const EV2_LINES = {
  fbA: ['You just backed right into me!', 'Are you blind? You ran the light!', 'Look at my bumper! LOOK at it!', 'You were on your phone, I saw you!'],
  fbB: ['You stopped dead in the middle of the road!', 'I had the green! Everybody saw!', 'It\'s a scratch, calm down!', 'Don\'t you point at me!'],
  calm: ['Alright, alright. Let\'s just swap insurance.', 'Fine. You\'re right, it\'s just a car.', 'Okay. Okay. Thanks, I needed someone to say that.'],
  help: ['Somebody help! He just went down!', 'Is anyone a doctor? Please!', 'She\'s not breathing! Help!'],
  dog: ['Have you seen my dog? Biscuit! He slipped his collar!', 'Please, my dog ran off: he\'s round here somewhere!', 'My dog! Has anyone seen my dog?'],
  trapped: ['Help! I can\'t get the door open!', 'Get me out! It\'s smoking!', 'Please! I\'m stuck!'],
  cop: ['Stop! Police!', 'Somebody stop him!', 'Hold it right there!'],
};
Object.assign(Events.DEFS, {
  fenderbender: {
    label: 'Fender-bender',
    ok() { return !Player.vehicle || Player.vehicle.speed < 25; },
    start(E) {
      const s = Missions.ringPointAround(Player.x, Player.z, 60, 110), sp = Missions.roadSpot(s.x, s.z, 3, 12);
      const fx = Math.sin(sp.h), fz = Math.cos(sp.h);
      E.a = Vehicles.spawn(pick(['compact', 'sedan', 'suv', 'pickup']), sp.x, sp.z, sp.h, { parked: true });
      E.b = Vehicles.spawn(pick(['compact', 'sedan', 'van', 'coupe']), sp.x - fx * 5.2, sp.z - fz * 5.2, sp.h, { parked: true });
      for (const v of [E.a, E.b]) { v.hazard = true; v.evCar = true; v.lightsOn = true; }
      E.a.dentAt(E.a.x - fx * 2.2, E.a.z - fz * 2.2, 0.12, -fx, -fz); E.b.dentAt(E.b.x + fx * 2.2, E.b.z + fz * 2.2, 0.12, fx, fz);
      const rx = Math.cos(sp.h), rz = -Math.sin(sp.h), mx = sp.x - fx * 2.6 + rx * 2.6, mz = sp.z - fz * 2.6 + rz * 2.6;
      E.pa = Peds.spawnAt(mx + fx * 0.8, mz + fz * 0.8, { look: EV_LOOKS.owner(), tag: 'event', state: 'wait', force: true, managed: true });
      E.pb = Peds.spawnAt(mx - fx * 0.8, mz - fz * 0.8, { look: EV_LOOKS.owner(), tag: 'event', state: 'wait', force: true, managed: true });
      for (const p of [E.pa, E.pb]) p.timer = 9999;
      E.x = mx; E.z = mz; E.lineT = 0; E.turn = 0;
    },
    update(E, dt) {
      const A = E.pa, B = E.pb;
      if (A.dead || B.dead || A.removed || B.removed) return 'fail:';
      // (they face each other and go at it)
      A.wantH = Math.atan2(B.x - A.x, B.z - A.z); B.wantH = Math.atan2(A.x - B.x, A.z - B.z);
      const dP = Math.hypot(Player.x - E.x, Player.z - E.z);
      if (!E.on && dP < 30) { E.on = true; E.onT = 0; }
      if (!E.on) return null;
      E.onT += dt;
      if ((E.lineT -= dt) <= 0 && dP < 40) { E.lineT = 3.2; E.turn ^= 1; HUD.say(E.turn ? 'Driver' : 'Other driver', pick(E.turn ? EV2_LINES.fbA : EV2_LINES.fbB), 2.8); }
      if (E.calmed) { E.calmT -= dt; if (E.calmT <= 0) { Game.addCash(60); Brain.note && Brain.note(A, 'helped'); return 'pass:+$60: they swapped insurance details and went their ways'; } return null; }
      // left alone too long: it comes to blows
      if (E.onT > 40 && !E.fight) { E.fight = true; HUD.toast('It\'s turned into a fight'); A.aggro = 20; B.aggro = 20; if (A.attack) A.attack(B); if (B.attack) B.attack(A); }
      if (E.fight && E.onT > 70) return 'fail:The police turned up and sorted it out.';
      return null;
    },
    near(E) { return !Player.vehicle && !E.calmed && Math.hypot(Player.x - E.x, Player.z - E.z) < 3.5; },
    prompt(E, key) { return this.near(E) ? `${key('E')} Calm them down` : null; },
    interact(E) { if (!this.near(E)) return false; E.calmed = true; E.calmT = 3; HUD.say('Driver', pick(EV2_LINES.calm), 3); return true; },
    blips(E) { return [{ x: E.x, z: E.z }]; },
    obj(E) { return E.on && !E.calmed ? 'Calm the two drivers down' : null; },
    cleanup(E) { for (const v of [E.a, E.b]) if (v && !v.removed) { v.hazard = false; v.evCar = false; } for (const p of [E.pa, E.pb]) if (p && !p.removed && !p.dead) { p.tag = null; if (p.mind) p.mind.managed = false; if (!p.rag) { p.attachToRing(); p.state = 'walk'; } } },
  },
  collapse: {
    label: 'Someone\'s collapsed',
    ok() { return !Player.vehicle || Player.vehicle.speed < 20; },
    start(E) {
      const s = Missions.ringPointAround(Player.x, Player.z, 50, 95);
      E.v = Peds.spawnAt(s.x, s.z, { look: EV_LOOKS.owner(), tag: 'event', state: 'idle', force: true, managed: true });
      Body.ragdoll(E.v, 0.4, 0.2, 0.3, 0.3); E.v.state = 'fly'; E.v.ko = true; E.v.timer = 999;
      E.by = Peds.spawnAt(s.x + 1.6, s.z + 0.8, { look: EV_LOOKS.woman(), tag: 'event', state: 'wait', force: true, managed: true }); E.by.timer = 9999;
      E.x = s.x; E.z = s.z; E.cpr = 0; E.lineT = 0;
    },
    update(E, dt) {
      const V = E.v, P = Player;
      if (V.removed || V.dead) return 'fail:';
      if (V.state === 'down') V.timer = 999;
      E.by.wantH = Math.atan2(V.x - E.by.x, V.z - E.by.z);
      const dP = Math.hypot(P.x - V.x, P.z - V.z);
      if (!E.on && dP < 35) { E.on = true; }
      if (!E.on) return null;
      if ((E.lineT -= dt) <= 0 && E.cpr < 0.05 && dP > 3) { E.lineT = 5; HUD.say('Bystander', pick(EV2_LINES.help), 3); }
      // CPR: kneeling, hold E: a few seconds of compressions and they come round
      const doing = this.near(E) && Input.keys.has('KeyE');
      P.anim && (P.anim.cprW = damp(P.anim.cprW || 0, doing ? 1 : 0, 6, dt));
      if (doing) { E.cpr += dt / 7; HUD.timer && HUD.timer(null); }
      if (E.cpr >= 1 && !E.saved) {
        E.saved = true; V.timer = 0.6; V.ko = false; P.anim && (P.anim.cprW = 0);
        Game.addCash(150); Audio.pass && Audio.pass();
        HUD.say('Bystander', 'Oh thank God. You saved him. Thank you!', 4);
        return 'pass:+$150: they came round. The ambulance is on its way.';
      }
      if (E.t > 140) return 'fail:The ambulance got there first.';
      return null;
    },
    near(E) { return !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - E.v.x, Player.z - E.v.z) < 2.2; },
    prompt(E, key) { return this.near(E) && !E.saved ? `Hold ${key('E')} Do CPR · ${Math.round(E.cpr * 100)}%` : null; },
    interact(E) { return this.near(E); },
    blips(E) { return [{ x: E.x, z: E.z }]; },
    obj(E) { return E.on && !E.saved ? 'Help the person who collapsed' : null; },
    cleanup(E) { if (Player.anim) Player.anim.cprW = 0; for (const p of [E.v, E.by]) if (p && !p.removed && !p.dead) { p.tag = null; if (p.mind) p.mind.managed = false; if (p.rag && p.state === 'down') p.timer = 0.5; else if (!p.rag) { p.attachToRing(); p.state = 'walk'; } } },
  },
  lostdog: {
    label: 'Lost dog',
    ok() { return !Player.vehicle && Time.night < 0.7 && typeof NpcDog !== 'undefined'; },
    start(E) {
      const s = Missions.ringPointAround(Player.x, Player.z, 40, 80);
      E.owner = Peds.spawnAt(s.x, s.z, { look: EV_LOOKS.woman(), tag: 'event', state: 'wait', force: true, managed: true }); E.owner.timer = 9999;
      const d = Missions.ringPointAround(s.x, s.z, 70, 140);
      E.dog = new NpcDog(d.x, d.z, rand(0, TAU)); E.dog.wag = 1;
      E.x = s.x; E.z = s.z; E.lineT = 0; E.dt = { x: d.x, z: d.z }; E.roam = 0;
    },
    update(E, dt) {
      const O = E.owner, D = E.dog, P = Player;
      if (O.dead || O.removed) return 'fail:';
      const dO = Math.hypot(P.x - O.x, P.z - O.z);
      if (!E.on && dO < 30) { E.on = true; HUD.say('Owner', pick(EV2_LINES.dog), 4); }
      if (!E.on) { D.update(dt, D.x, D.z, 0); return null; }
      if (!E.got) {
        // loose: trotting about the block, now and then off somewhere else
        if ((E.roam -= dt) <= 0) { E.roam = rand(4, 9); const t = Missions.ringPointAround(D.x, D.z, 8, 25); E.dt = { x: t.x, z: t.z }; }
        D.update(dt, E.dt.x, E.dt.z, 1.6);
        if (Math.hypot(P.x - D.x, P.z - D.z) > 240) return 'fail:The dog\'s gone.';
        return null;
      }
      // got him: he follows at your heel back to his owner
      const bx = P.x - Math.sin(P.h) * 1.2, bz = P.z - Math.cos(P.h) * 1.2;
      D.update(dt, bx, bz, Math.max(1.5, Math.hypot(P.vx || 0, P.vz || 0)));
      if (Math.hypot(D.x - O.x, D.z - O.z) < 3) { Game.addCash(150); Audio.bark && Audio.bark(D.x, D.z); HUD.say('Owner', 'Biscuit! Oh, you bad boy. Thank you so much: here, please.', 4); return 'pass:+$150: Biscuit\'s home'; }
      return null;
    },
    near(E) { return !Player.vehicle && !E.got && E.on && Math.hypot(Player.x - E.dog.x, Player.z - E.dog.z) < 2.2; },
    prompt(E, key) { return this.near(E) ? `${key('E')} Get hold of the dog` : null; },
    interact(E) { if (!this.near(E)) return false; E.got = true; HUD.toast('Got him. He\'ll follow you back'); Audio.bark && Audio.bark(E.dog.x, E.dog.z); return true; },
    blips(E) { return !E.on ? [{ x: E.x, z: E.z }] : E.got ? [{ x: E.owner.x, z: E.owner.z, green: true }] : [{ x: E.dog.x + (hash2(Math.floor(E.t / 6), 1) - 0.5) * 30, z: E.dog.z + (hash2(1, Math.floor(E.t / 6)) - 0.5) * 30 }]; },
    obj(E) { return !E.on ? null : E.got ? 'Take the dog back to its owner' : 'Find the lost dog (somewhere round the blip)'; },
    cleanup(E) { if (E.dog) E.dog.remove(); const p = E.owner; if (p && !p.removed && !p.dead) { p.tag = null; if (p.mind) p.mind.managed = false; if (!p.rag) { p.attachToRing(); p.state = 'walk'; } } },
  },
  wreck: {
    label: 'Driver trapped',
    ok() { return true; },
    start(E) {
      const s = Missions.ringPointAround(Player.x, Player.z, 70, 120), sp = Missions.roadSpot(s.x, s.z, 3, 12);
      E.car = Vehicles.spawn(pick(['compact', 'sedan', 'coupe', 'suv']), sp.x, sp.z, sp.h + rand(-0.5, 0.5), { parked: true });
      E.car.health = 160; E.car.evCar = true; E.car.hazard = true; E.car.dentAt(E.car.x + Math.sin(E.car.h) * 2, E.car.z + Math.cos(E.car.h) * 2, 0.25, Math.sin(E.car.h), Math.cos(E.car.h));
      E.car.drvLook = EV_LOOKS.owner(); E.car.driver = 'npc'; E.car.ai = null;
      E.x = sp.x; E.z = sp.z; E.fire = 45; E.lineT = 0;
    },
    update(E, dt) {
      const v = E.car, P = Player;
      if (!v || v.removed) return 'fail:';
      if (v.dead) return E.out ? 'pass:+$250: you got them out just in time' : 'fail:It went up before anyone got to them.';
      const dP = Math.hypot(P.x - v.x, P.z - v.z);
      if (!E.on && dP < 40) { E.on = true; }
      // smoke from under the bonnet, thicker as it goes; then flames
      const [hx, hz] = v.local(0, v.t.L / 2 - 0.6);
      if (Math.random() < dt * (E.on ? 8 : 3)) FX.smoke(hx, v.y + 0.9, hz, 0.8 + (45 - E.fire) / 30, 0.7);
      if (!E.on) return null;
      E.fire -= dt;
      if ((E.lineT -= dt) <= 0 && !E.out && dP < 45) { E.lineT = 4; HUD.say('Driver', pick(EV2_LINES.trapped), 3); }
      if (E.fire <= 0 && !E.lit) { E.lit = true; v.burn = Math.max(v.burn || 0, 0.01); v.health = Math.min(v.health, 40); }
      if (E.out && !E.paid) { E.paid = true; Game.addCash(250); Audio.cash(); return 'pass:+$250: you pulled them out'; }
      if (E.lit && E.fire < -25) return E.out ? 'pass:' : 'fail:It burned before anyone got them out.';
      return null;
    },
    near(E) { const v = E.car; if (Player.vehicle || E.out || !v || v.removed) return false; const [dx, dz] = v.local(v.t.Wd / 2 + 0.6, 0); return Math.hypot(Player.x - dx, Player.z - dz) < 1.8; },
    prompt(E, key) { return this.near(E) ? `${key('E')} Pull the driver out` : null; },
    interact(E) {
      if (!this.near(E)) return false;
      const v = E.car; E.out = true; v.openDoor && v.openDoor(true);
      const look = v.drvLook; v.driver = null; v.drvLook = null; v.hideDriver = true;
      const [ex, ez] = v.local(v.t.Wd / 2 + 1.6, 0);
      const p = Peds.spawnAt(ex, ez, { look, tag: 'event', state: 'idle', force: true }); Body.ragdoll(p, 0, 0.1, 0, 0.2); p.state = 'fly'; p.timer = 4;
      E.rescued = p;
      HUD.say('Driver', 'Thank you... thank you. I couldn\'t get my belt off.', 3.5);
      return true;
    },
    blips(E) { return [{ x: E.x, z: E.z, red: !!E.on }]; },
    obj(E) { return E.on && !E.out ? `Get the driver out before it catches fire${E.fire > 0 ? ` · ${Math.ceil(E.fire)}s` : ''}` : null; },
    cleanup(E) { const v = E.car; if (v && !v.removed) { v.evCar = false; v.hazard = false; } const p = E.rescued; if (p && !p.removed && !p.dead) { p.tag = null; if (p.state === 'down') p.timer = 0.5; } },
  },
  footchase: {
    label: 'Foot chase',
    ok() { return !Player.vehicle && Police.heatLevel === 0; },
    start(E) {
      const s = Missions.ringPointAround(Player.x, Player.z, 45, 70);
      E.run = Peds.spawnAt(s.x, s.z, { look: EV_LOOKS.thief(), tag: 'event', state: 'idle', force: true }); E.run.timer = 9999;
      const c = Missions.ringPointAround(s.x, s.z, 8, 12);
      E.cop = Peds.spawnAt(c.x, c.z, { look: typeof HQLife !== 'undefined' && HQLife.copLook ? HQLife.copLook() : EV_LOOKS.robber(), tag: 'event', state: 'idle', force: true, managed: true }); E.cop.timer = 9999; E.cop.cop = true;
      E.x = s.x; E.z = s.z; E.lineT = 0;
    },
    update(E, dt) {
      const R = E.run, C = E.cop, P = Player;
      if (C.dead || C.removed) return 'fail:';
      const dP = Math.hypot(P.x - R.x, P.z - R.z);
      if (!E.on && dP < 40) { E.on = true; R.state = 'flee'; R.timer = 60; HUD.say('Officer', pick(EV2_LINES.cop), 3); }
      if (!E.on) return null;
      // the runner away from the officer (and from you); the officer after him
      if (!R.rag && !R.dead && !R.removed) { R.flee.x = (C.x + P.x) / 2; R.flee.z = (C.z + P.z) / 2; R.timer = Math.max(R.timer, 20); }
      if (!C.rag) { C.state = 'goto'; C.target = { x: R.x, z: R.z, run: true }; C.speed = Math.max(C.speed || 1.4, 1.6); }
      if ((E.lineT -= dt) <= 0) { E.lineT = 5; if (Math.hypot(P.x - C.x, P.z - C.z) < 50) HUD.say('Officer', pick(EV2_LINES.cop), 2.5); }
      // brought down (by you, or he's caught)
      if (R.dead || R.rag || R.removed) {
        if (R.dead) return 'fail:That wasn\'t what the officer had in mind.';
        Game.addCash(120); Audio.cash();
        HUD.say('Officer', 'Nice takedown. I\'ll take it from here: thanks.', 3.5);
        return 'pass:+$120: the officer thanks you';
      }
      if (Math.hypot(R.x - C.x, R.z - C.z) > 160 || E.t > 120) return 'fail:He got away.';
      return null;
    },
    blips(E) { return E.on ? [{ x: E.run.x, z: E.run.z, red: true }] : [{ x: E.x, z: E.z }]; },
    obj(E) { return E.on ? 'Stop the runner' : null; },
    cleanup(E) { for (const p of [E.run, E.cop]) if (p && !p.removed && !p.dead) { p.tag = null; if (p === E.cop) p.cop = false; if (p.mind) p.mind.managed = false; if (!p.rag) { p.attachToRing(); p.state = 'walk'; } } },
  },
});
// (V159: the events that want a key press: the prompt line and E)
Events.prompt = function (key) { const E = this.active, D = E && this.DEFS[E.kind]; if (!D || !D.prompt) return null; try { return D.prompt(E, key); } catch (err) { return null; } };
Events.interact = function () { const E = this.active, D = E && this.DEFS[E.kind]; if (!D || !D.interact) return false; try { return D.interact(E); } catch (err) { return false; } };
