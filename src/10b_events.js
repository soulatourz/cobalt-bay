// ============================================================
// Random events in free roam: something happens near you, a blue blip shows where, and you can get
// involved or drive on. A bag snatch, a shop holdup, a getaway car, a cash van, a stranded driver,
// a stolen car. Rewards are small; the point is that the street keeps throwing things at you.
// ============================================================
const EV_LOOKS = {
  woman: () => fillLook({ fem: true, shirt: pick(['#c0392b', '#2f6f8f', '#d29a2b', '#6b4a8a']), pants: pick(['#2f2f35', '#3a4a6a', '#5a5048']), style: randi(0, 3) }),
  thief: () => fillLook({ shirt: '#2b2d31', arms: '#2b2d31', pants: '#3a3f47', hood: true }),
  robber: () => fillLook({ shirt: '#3d4a3a', arms: '#3d4a3a', pants: '#1f2329', beard: Math.random() < 0.5 }),
  owner: () => fillLook({ shirt: pick(['#e3d5b8', '#7f8a96', '#b5654a']), pants: '#2f2f35' }),
};
const Events = {
  cool: 45, active: null, seen: {},
  // ---- the events ----
  DEFS: {
    snatch: {
      label: 'Bag snatch',
      start(E) {
        const s = Missions.ringPointAround(Player.x, Player.z, 55, 95);
        E.victim = Peds.spawnAt(s.x, s.z, { look: EV_LOOKS.woman(), tag: 'event', state: 'idle', force: true, managed: true });
        E.victim.timer = 9999;
        E.thief = Peds.spawnAt(s.x + 1.2, s.z + 0.6, { look: EV_LOOKS.thief(), tag: 'event', state: 'idle' });
        E.thief.timer = 9999; E.x = s.x; E.z = s.z;
      },
      update(E, dt) {
        const T = E.thief, V = E.victim;
        if (!E.on) {
          if (d2(Player.x, Player.z, E.x, E.z) < 38 * 38) {
            E.on = true; T.state = 'flee'; T.timer = 60; T.flee.x = V.x; T.flee.z = V.z; V.state = 'wait';
            HUD.say('Woman', 'Hey! Stop him! He took my bag!', 4);
          }
          return null;
        }
        if (!E.bag && !E.got) {
          // knocked down or worse: he drops it
          if (T.dead || T.rag || T.removed) {
            E.bag = Pickups.spawn('item', T.x + 0.5, T.z, { label: 'Got the bag', onTake: () => { E.got = true; } });
            HUD.toast('He dropped the bag');
            return null;
          }
          T.flee.x = Player.x; T.flee.z = Player.z; T.timer = Math.max(T.timer, 20);
          if (d2(T.x, T.z, Player.x, Player.z) > 140 * 140) return 'fail:He got away with the bag.';
          return null;
        }
        if (E.bag && !E.got) return null;
        // the bag: hand it back, or walk off with it
        if (V.dead || V.removed) { Game.addCash(300); return 'pass:Nobody to give it back to. You keep what was inside: $300.'; }
        if (d2(Player.x, Player.z, V.x, V.z) < 2.6 * 2.6 && !Player.vehicle) { Game.addCash(220); HUD.say('Woman', 'You got it back! Here, take this. Really.', 4); Brain.note(V, 'helped'); Brain.raiseDanger(V.x, V.z, -0.1); return 'pass:+$220 for the good deed'; }
        if (d2(Player.x, Player.z, V.x, V.z) > 160 * 160) { Game.addCash(380); return 'pass:You kept the bag. $380 inside.'; }
        return null;
      },
      blips(E) {
        if (!E.on) return [{ x: E.x, z: E.z }];
        if (!E.bag) return [{ x: E.thief.x, z: E.thief.z, red: true }];
        if (!E.got) return [{ x: E.bag.x, z: E.bag.z }];
        return [{ x: E.victim.x, z: E.victim.z, green: true }];
      },
      obj(E) { return !E.on ? null : !E.bag ? 'Stop the thief' : !E.got ? 'Pick up the bag' : 'Give the bag back, or keep it'; },
      cleanup(E) { for (const p of [E.thief, E.victim]) if (p && !p.removed && !p.dead) { p.tag = null; if (p.mind) p.mind.managed = false; if (!p.rag) { p.attachToRing(); p.state = 'walk'; } } if (E.bag && !E.bag.taken) Pickups.remove(E.bag); },
    },
    holdup: {
      label: 'Holdup',
      start(E) {
        const s = Missions.ringPointAround(Player.x, Player.z, 60, 100);
        E.x = s.x; E.z = s.z;
        E.robber = Peds.spawnAt(s.x, s.z, { look: EV_LOOKS.robber(), tag: 'event', state: 'idle' });
        E.robber.timer = 9999;
        Crews.kit(E.robber, 'pistol', { acc: 1.4, dmg: 0.3 });
        E.robber.hostile = false;
        E.night = Time.night > 0.4;
        if (E.night) { E.victim = Peds.spawnAt(s.x + 1.4, s.z + 0.8, { look: EV_LOOKS.owner(), tag: 'event', state: 'wait' }); E.victim.panic = true; }
      },
      update(E, dt) {
        const R = E.robber;
        if (!E.on) {
          if (d2(Player.x, Player.z, E.x, E.z) < 40 * 40) {
            E.on = true;
            Audio.alarm(E.x, E.z);
            R.state = 'flee'; R.timer = 60; R.flee.x = Player.x; R.flee.z = Player.z;
            HUD.say(E.night ? 'Man' : 'Shopkeeper', E.night ? 'He\'s got a gun! He took my wallet!' : 'Somebody stop him! He cleaned out the till!', 4);
            if (E.victim) { E.victim.tag = null; E.victim.state = 'flee'; E.victim.timer = 8; E.victim.flee.x = R.x; E.victim.flee.z = R.z; }
          }
          return null;
        }
        if (R.dead || (R.rag && R.ko) || R.removed) {
          if (!E.cash) { E.cash = Pickups.spawn('cash', R.x + 0.6, R.z, { amount: E.night ? randi(15, 30) * 10 : randi(60, 100) * 10, life: 90 }); HUD.toast('The take is on the ground'); }
          return E.cash.taken ? 'pass:Holdup stopped' : !Pickups.list.includes(E.cash) ? 'fail:Somebody else picked up the cash.' : null;
        }
        // chase him and he turns and shoots
        const d = Math.hypot(R.x - Player.x, R.z - Player.z);
        if (!R.hostile && d < 20) { R.hostile = true; R.state = 'gunfight'; R.aggro = 99; }
        if (R.state === 'flee') { R.flee.x = Player.x; R.flee.z = Player.z; R.timer = Math.max(R.timer, 15); }
        if (d > 150) return 'fail:The robber got away.';
        return null;
      },
      blips(E) { return E.cash ? [{ x: E.cash.x, z: E.cash.z }] : E.on ? [{ x: E.robber.x, z: E.robber.z, red: true }] : [{ x: E.x, z: E.z }]; },
      obj(E) { return !E.on ? null : E.cash ? 'Grab the cash' : 'Stop the robber'; },
      cleanup(E) { const R = E.robber; if (R && !R.removed && !R.dead) R.remove(); if (E.victim && !E.victim.removed && E.victim.tag) E.victim.remove(); if (E.cash && !E.cash.taken) Pickups.remove(E.cash); },
    },
    getaway: {
      label: 'Getaway car',
      ok() { return !!Player.vehicle; },
      start(E) {
        const v = Crews.carFrom(pick(['sedan', 'muscle', 'ssedan']), Player.x, Player.z, 110, 'rust', ['pistol', 'smg'], '#2a2c30');
        v.hunter = false; v.evCar = true;
        const n = nearestNode(v.x, v.z), nb = nodeNeighbors(n[0], n[1]).sort((a, b) => d2(b[0] * P, b[1] * P, Player.x, Player.z) - d2(a[0] * P, a[1] * P, Player.x, Player.z))[0];
        v.ai = { mode: 'flee', route: [n, nb], path: buildLanePath([n, nb], 0), seg: 0, rev: 0, stuck: 0, off: 0, tx: v.x, tz: v.z, look: v.ai.look };
        E.car = v; E.x = v.x; E.z = v.z; E.on = true;
        HUD.toast('A getaway car just tore past. Robbers, by the look of it.');
      },
      update(E, dt) {
        const v = E.car;
        if (!v || v.removed) return 'fail:The getaway car is gone.';
        // stopped: the crew bails out and fights
        if (!E.out && (v.drvDead || v.health < 380 || v.dead)) {
          E.out = true;
          E.crew = v.dead || !v.ai ? [] : Crews.drop(v);
          v.ai = null; v.throttle = 0; v.handbrake = true;
          for (const p of E.crew) { p.tag = 'event'; p.hostile = true; }
          E.cashAt = { x: v.x, z: v.z };
        }
        if (E.out) {
          if ((E.crew || []).some(p => !p.dead && !p.removed && !(p.rag && p.ko))) return null;
          if (!E.cash) E.cash = Pickups.spawn('cash', E.cashAt.x + 1.5, E.cashAt.z, { amount: randi(90, 140) * 10, life: 120 });
          return E.cash.taken ? 'pass:Getaway stopped' : !Pickups.list.includes(E.cash) ? 'fail:Somebody else picked up the cash.' : null;
        }
        if (d2(v.x, v.z, Player.x, Player.z) > 260 * 260) return 'fail:The getaway car got away.';
        return null;
      },
      blips(E) { return E.cash ? [{ x: E.cash.x, z: E.cash.z }] : E.out ? E.crew.filter(p => !p.dead && !p.removed).map(p => ({ x: p.x, z: p.z, red: true })) : [{ x: E.car.x, z: E.car.z, red: true, car: true }]; },
      obj(E) { return E.cash ? 'Grab the cash' : E.out ? 'Deal with the robbers' : 'Stop the getaway car'; },
      cleanup(E) {
        const v = E.car;
        if (v && !v.removed && !v.isPlayer) { v.evCar = false; v.gunner = null; if (v.ai) { v.ai.mode = 'leave'; Traffic.reroute(v); } }
        for (const p of E.crew || []) if (!p.removed && !p.dead) { p.hostile = false; p.tag = null; p.disarm(); if (!p.rag) { p.state = 'flee'; p.timer = 8; p.flee.x = Player.x; p.flee.z = Player.z; } }
        if (E.cash && !E.cash.taken) Pickups.remove(E.cash);
      },
    },
    cashvan: {
      label: 'Cash van',
      ok() { return Save.d.story >= 4; },
      start(E) {
        const a = nearestNode(Player.x, Player.z);
        let to = null;
        for (let k = 0; k < 12 && !to; k++) { const n = nearestNode(Player.x + rand(-500, 500), Player.z + rand(-500, 500)); if (n && Math.abs(n[0] - a[0]) + Math.abs(n[1] - a[1]) >= 5) to = n; }
        const from = nearestNode(Player.x + rand(-160, 160), Player.z + rand(-160, 160));
        E.van = Missions.armoredVan(from, to || [a[0] + 5, a[1]], 9.5);
        E.van.missionCar = false; E.van.evCar = true;
        E.van.gunner = { side: -1, gun: 'smg', aimW: 0, tx: 0, ty: 0, tz: 0, mag: 30, cool: 2, burst: 0, acc: 1.4, dmg: 0.28 };
        E.van.paxLook = crewLook('guard');
        E.van.gunner.off = true;
        E.x = E.van.x; E.z = E.van.z; E.on = true;
        HUD.toast('A cash van is making its rounds nearby');
      },
      update(E, dt) {
        const v = E.van;
        // (V61: the cash got out of it some other way: the back pried open, or cut open at the salvage yard)
        if (E.cash && E.cash.taken) return 'pass:Cash van hit';
        if (!v || v.removed) return 'fail:The cash van is gone.';
        // (V61) taken whole, with you at the wheel: the guard beside you bails out and fights, the police are called;
        // then get it somewhere quiet and get the back open (or take it to Bayside Auto Salvage at the docks)
        if (Player.vehicle === v && !E.taken && !E.out) {
          E.taken = true; v.ai = null; v.gunner = null;
          E.guards = [];
          if (v.paxLook && !v.paxDead) { const look = v.clearPassenger() || v.paxLook; const p = Peds.fromCar(v, -1, look, 'gunfight', { tag: 'event', hostile: true }); Crews.kit(p, 'smg'); E.guards.push(p); }
          Police.setHeat(Math.max(Police.heatLevel, 2));
          HUD.hint('cashvanTaken', 'You took the whole cash van. Lose the police, then get out at the back of it and break the doors open, or drive it to Bayside Auto Salvage at the docks and they\'ll cut it open.');
        }
        if (E.taken) {
          if (v.dead) return 'fail:The van\'s burned out, and the cash with it.';
          if (E.cash) return E.cash.taken ? 'pass:Cash van hit' : !Pickups.list.includes(E.cash) ? 'fail:Somebody else picked up the cash.' : null;
          return null;
        }
        // the guards only shoot back once it's under attack
        if (v.lastPlayerHit && !E.hit) { E.hit = true; Police.crime('shootPed', v.x, v.z); }
        if (v.gunner) v.gunner.cool = E.hit ? v.gunner.cool : 9;
        if (!E.out && (v.drvDead || v.health < 430 || (v.ai && v.ai.arrived))) {
          if (v.ai && v.ai.arrived && !v.drvDead && v.health >= 430) return 'fail:The cash van finished its rounds.';
          E.out = true; v.ai = null; v.throttle = 0; v.handbrake = true;
          E.guards = [];
          if (!v.drvDead) { const p = Peds.fromCar(v, 1, v.drvLook || crewLook('guard'), 'gunfight', { tag: 'event', hide: true, hostile: true }); Crews.kit(p, 'pistol'); E.guards.push(p); }
          if (v.paxLook && !v.paxDead) { const p = Peds.fromCar(v, -1, v.paxLook, 'gunfight', { tag: 'event', hostile: true }); Crews.kit(p, 'smg'); E.guards.push(p); }
          v.gunner = null;
          Police.setHeat(Math.max(Police.heatLevel, 2));
        }
        if (E.out) {
          if (E.guards.some(p => !p.dead && !p.removed && !(p.rag && p.ko))) return null;
          if (!E.cash) { const [x, z] = v.local(0, -v.t.L / 2 - 1.3); E.cash = Pickups.spawn('cash', x, z, { amount: randi(200, 320) * 10, life: 150 }); HUD.toast('The back doors are open'); }
          return E.cash.taken ? 'pass:Cash van hit' : !Pickups.list.includes(E.cash) ? 'fail:Somebody else picked up the cash.' : null;
        }
        if (d2(v.x, v.z, Player.x, Player.z) > 320 * 320) return 'fail:The cash van left the area.';
        return null;
      },
      blips(E) { return E.cash ? [{ x: E.cash.x, z: E.cash.z }] : [{ x: E.van.x, z: E.van.z, car: true, red: !!E.hit }]; },
      obj(E) { return E.cash ? 'Grab the cash' : E.out ? 'Deal with the guards' : E.taken ? (Police.heatLevel > 0 ? 'Lose the police in the van' : 'Get the back open: at its rear doors, or at Bayside Auto Salvage') : null; },
      cleanup(E) {
        const v = E.van;
        if (v && !v.removed && !v.isPlayer) { v.evCar = false; v.gunner = null; if (!v.ai || v.ai.arrived) { /* parked where it stopped */ } }
        for (const p of E.guards || []) if (!p.removed && !p.dead) { p.hostile = false; p.tag = null; p.disarm(); if (!p.rag) { p.state = 'flee'; p.timer = 8; p.flee.x = Player.x; p.flee.z = Player.z; } }
        if (E.cash && !E.cash.taken) Pickups.remove(E.cash);
      },
    },
    stranded: {
      label: 'Stranded driver',
      ok() { return !!Player.vehicle && !Player.vehicle.paxLook && !Player.vehicle.policeUnit; },
      start(E) {
        const s = Missions.ringPointAround(Player.x, Player.z, 70, 120);
        E.x = s.x; E.z = s.z;
        E.ped = Peds.spawnAt(s.x, s.z, { look: EV_LOOKS.owner(), tag: 'event', state: 'wait' });
        E.ped.crouched = false;
        const sp = Missions.roadSpot(s.x, s.z, 3, 10);
        E.broke = Vehicles.spawn(pick(['compact', 'sedan', 'pickup']), sp.x, sp.z, sp.h, { parked: true });
        E.broke.health = 240; E.broke.evCar = true;
      },
      update(E, dt) {
        const p = E.ped, v = Player.vehicle;
        if (!E.in && (p.dead || p.removed)) return 'fail:';
        if (!E.in) {
          if (E.broke && !E.broke.removed && Math.random() < dt * 4) { const [hx, hz] = E.broke.local(0, E.broke.t.L / 2 - 0.6); FX.smoke(hx, E.broke.y + 1, hz, 0.75, 0.6); }
          if (v && d2(v.x, v.z, p.x, p.z) < 11 * 11 && v.speed < 2 && !v.paxLook) {
            E.in = true; E.on = true; E.car = v; E.hp0 = v.health;
            v.setPassenger(p.look); p.remove();
            E.dest = Missions.ringPointAround(Player.x, Player.z, 280, 520);
            Markers.add('ev-dest', E.dest.x, E.dest.z, 0x5b8cff, 4, 2.2);
            HUD.say('Driver', 'Thank you! My car died on me. Can you take me across town?', 4);
          }
          return null;
        }
        if (Player.vehicle !== E.car || !E.car.paxLook) return 'fail:Your passenger got out.';
        if (E.car.health < E.hp0 - 350) { const look = E.car.clearPassenger(); if (look) Peds.fromCar(E.car, -1, look, 'flee', {}); return 'fail:Your passenger had enough of your driving.'; }
        if (d2(E.car.x, E.car.z, E.dest.x, E.dest.z) < 8 * 8 && E.car.speed < 3) {
          const look = E.car.clearPassenger();
          if (look) { const q = Peds.fromCar(E.car, -1, look, 'walk', {}); q.tag = null; }
          const pay = randi(20, 36) * 10;
          Game.addCash(pay); Audio.cash();
          return `pass:+${fmtMoney(pay)} for the ride`;
        }
        return null;
      },
      blips(E) { return E.in ? [{ x: E.dest.x, z: E.dest.z, green: true }] : [{ x: E.ped.x, z: E.ped.z }]; },
      obj(E) { return E.in ? 'Drive your passenger home' : null; },
      cleanup(E) { Markers.remove('ev-dest'); if (E.broke && !E.broke.removed) E.broke.evCar = false; if (E.ped && !E.ped.removed && !E.ped.dead && !E.in) { E.ped.tag = null; if (!E.ped.rag) { E.ped.attachToRing(); E.ped.state = 'walk'; } } if (E.car && E.car.paxLook && !E.done) { const look = E.car.clearPassenger(); if (look) Peds.fromCar(E.car, -1, look, 'walk', {}); } },
    },
    carthief: {
      label: 'Stolen car',
      ok() { return !Player.vehicle; },
      start(E) {
        const s = Missions.ringPointAround(Player.x, Player.z, 40, 70);
        E.owner = Peds.spawnAt(s.x, s.z, { look: EV_LOOKS.owner(), tag: 'event', state: 'wait', force: true, managed: true });
        const sp = Missions.roadSpot(s.x, s.z, 4, 16);
        const v = Vehicles.spawn(pick(['coupe', 'sports', 'ssedan', 'suv']), sp.x, sp.z, sp.h);
        v.driver = 'npc'; v.evCar = true; v.drvLook = EV_LOOKS.thief();
        const n = nearestNode(v.x, v.z), nb = nodeNeighbors(n[0], n[1]).sort((a, b) => d2(b[0] * P, b[1] * P, Player.x, Player.z) - d2(a[0] * P, a[1] * P, Player.x, Player.z))[0];
        v.ai = { mode: 'idle', route: [n, nb], path: buildLanePath([n, nb], 0), seg: 0, rev: 0, stuck: 0, off: 0, tx: v.x, tz: v.z, look: v.drvLook };
        E.car = v; E.x = s.x; E.z = s.z;
      },
      update(E, dt) {
        const v = E.car, O = E.owner;
        if (!v || v.removed || v.dead) return 'fail:The car is gone.';
        if (!E.on) {
          if (d2(Player.x, Player.z, E.x, E.z) < 35 * 35) { E.on = true; v.ai.mode = 'flee'; v.asleep = false; Audio.alarm(v.x, v.z); HUD.say('Owner', 'That\'s my car! He\'s stealing my car!', 4); }
          return null;
        }
        if (v.isPlayer) {
          // got it back: return it to the owner
          if (O.dead || O.removed) return 'pass:The car is yours now.';
          if (d2(v.x, v.z, O.x, O.z) < 12 * 12 && v.speed < 1.5) { Game.exitVehicle(false); Game.addCash(300); Audio.cash(); HUD.say('Owner', 'My baby! Thank you. Here, for your trouble.', 4); Brain.note(O, 'helped'); v.evCar = false; v.missionCar = false; return 'pass:+$300 for bringing it back'; }
          if (d2(v.x, v.z, O.x, O.z) > 400 * 400) return 'pass:You kept the car.';
          return null;
        }
        if (v.ai && v.ai.mode === 'flee' && d2(v.x, v.z, Player.x, Player.z) > 260 * 260) return 'fail:The thief got away with the car.';
        return null;
      },
      blips(E) { return E.car.isPlayer ? [{ x: E.owner.x, z: E.owner.z, green: true }] : [{ x: E.car.x, z: E.car.z, car: true, red: !!E.on }]; },
      obj(E) { return !E.on ? null : E.car.isPlayer ? 'Bring the car back to its owner' : 'Get the car back'; },
      cleanup(E) { const v = E.car; if (v && !v.removed && !v.isPlayer && v.ai) { v.evCar = false; v.ai.mode = 'leave'; Traffic.reroute(v); } if (E.owner && !E.owner.removed && !E.owner.dead) { E.owner.tag = null; if (E.owner.mind) E.owner.mind.managed = false; if (!E.owner.rag) { E.owner.attachToRing(); E.owner.state = 'walk'; } } },
    },
  },
  // ---- running them ----
  update(dt) {
    const E = this.active;
    if (E) {
      E.t += dt;
      const D = this.DEFS[E.kind];
      // anything bigger takes over: a story job, a side job, being wanted (for the quiet ones)
      if (Missions.active || Missions.job || Game.over) { this.end(null); return; }
      if (!E.on && (E.t > 100 || d2(Player.x, Player.z, E.x, E.z) > 260 * 260)) { this.end(null); return; }
      let r = null;
      try { r = D.update(E, dt); } catch (err) { console.error('event', E.kind, err); r = 'fail:'; }
      const o = this.objective();
      if (o !== E.shown) { E.shown = o; HUD.mission(o ? D.label : null, o || ''); }
      if (r) {
        const ok = r.startsWith('pass:'), msg = r.slice(5);
        if (ok) { E.done = true; Audio.pass(); HUD.big(D.label, msg || 'Done', 'good'); Game.stat('events'); if (typeof HQLife !== 'undefined' && HQLife.duty) { Game.addCash(250); HUD.toast('Dispatch: good work. Department bonus $250'); } }
        else if (msg) HUD.toast(msg);
        this.end(ok);
      }
      return;
    }
    if (Missions.active || Missions.job || Game.over || Police.heatLevel > 0 || Game.state !== 'play') return;
    this.cool -= dt;
    if (this.cool > 0) return;
    this.cool = rand(55, 110);
    const keys = Object.keys(this.DEFS).filter(k => { const D = this.DEFS[k]; return (!D.ok || D.ok()) && Game.time - (this.seen[k] || -999) > 240; });
    if (!keys.length) return;
    const kind = pick(keys);
    const ev = { kind, t: 0, on: false };
    try { this.DEFS[kind].start(ev); } catch (err) { return; }
    this.seen[kind] = Game.time;
    this.active = ev;
  },
  // start one particular event now (dispatch sends the reserve officer to it)
  start(kind) {
    if (this.active || !this.DEFS[kind]) return false;
    const ev = { kind, t: 0, on: false, dispatch: true };
    try { this.DEFS[kind].start(ev); } catch (err) { return false; }
    this.seen[kind] = Game.time;
    this.active = ev;
    return true;
  },
  end(ok) {
    const E = this.active;
    if (!E) return;
    this.active = null;
    if (E.shown) HUD.mission(null);
    try { this.DEFS[E.kind].cleanup(E); } catch (err) { /* already gone */ }
    if (ok === null) this.cool = Math.max(this.cool, 30);
  },
  // map blips: blue while it's an invitation, red for who to chase, green for where to go
  blips() {
    const E = this.active;
    if (!E) return [];
    let out = [];
    try { out = this.DEFS[E.kind].blips(E) || []; } catch (err) { out = []; }
    return out.map(b => ({ x: b.x, z: b.z, glyph: '', color: b.red ? '#ff5a4f' : b.green ? '#7be093' : '#5b8cff', target: true, car: !!b.car, name: b.red ? 'Target' : b.green ? 'Drop-off' : 'Something going on' }));
  },
  objective() {
    const E = this.active;
    if (!E || !E.on && E.kind !== 'getaway' && E.kind !== 'cashvan') return null;
    try { return this.DEFS[E.kind].obj(E); } catch (err) { return null; }
  },
};
