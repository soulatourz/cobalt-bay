// ============================================================
// City jobs: work one of the city's own vehicles. In an ambulance, a fire engine or a garbage truck, press T.
//   Ambulance, paramedic calls: someone is hurt across town. Get there with the siren going; they're helped aboard,
//   then it's the hospital, fast but smooth (every knock makes them worse). Paid for speed and for how they arrive.
//   Fire engine, fire calls: a car burning in the street. Pull up close and hold E: the roof cannon puts it out
//   before it burns out (and the pay with it).
//   Garbage truck, the collection round: six bins along the streets nearby. Pull up beside each one; your crewmate
//   hops down, empties it into the back and climbs aboard again. Paid per bin, with a bonus for the round.
// An ambulance waits at the hospital, a fire engine at Fire Station 9 and a garbage truck at the sanitation yard
// (all on the map), or take one off the street.
// ============================================================
const CITY_JOBS = {
  ambulance: { kind: 'ems', title: 'Paramedic', start: 'Start paramedic calls', on: 'Calls on. Press T to stop.' },
  firetruck: { kind: 'fire', title: 'Fire Station 9', start: 'Start fire calls', on: 'Calls on. Press T to stop.' },
  garbage: { kind: 'garbage', title: 'Sanitation', start: 'Start the collection round', on: 'Round on. Press T to stop.' },
};
const CITY_JOB_KINDS = { ems: 'ambulance', fire: 'firetruck', garbage: 'garbage' };
const PATIENT_LINES = {
  hurt: ['Over here! Please!', 'My leg... I can\'t get up.', 'I think it\'s broken.', 'Help me, please.'],
  aboard: ['Thank you. It hurts so much.', 'Is it bad? Tell me it\'s not bad.', 'Please hurry.', 'I can\'t feel my fingers.'],
  rough: ['Ow! Easy!', 'Careful!', 'Are you trying to kill me?', 'Watch the bumps!'],
};
const CityJobs = {
  depots: [], spawnT: 1,
  handles(kind) { return !!CITY_JOB_KINDS[kind]; },
  // which job a vehicle does, if any
  kindFor(v) { const C = v && !v.dead && CITY_JOBS[v.type]; return C ? C.kind : null; },
  promptFor(v) { const C = v && !v.dead && CITY_JOBS[v.type]; return C ? C.start : null; },
  // ---------- where the vehicles wait ----------
  // (spots taken from the city's own parking after it's laid out, so nothing else about the city moves)
  init() {
    const P0 = City.parking, used = new Set();
    const nearest = (x, z, f, n = 1, gap = 0) => {
      const c = P0.filter(s => !s.tag && !used.has(s) && f(s)).sort((a, b) => d2(a.x, a.z, x, z) - d2(b.x, b.z, x, z));
      const out = [];
      for (const s of c) {
        if (out.length >= n) break;
        if (out.some(o => d2(o.x, o.z, s.x, s.z) < gap * gap)) continue;
        if (out.length && d2(out[0].x, out[0].z, s.x, s.z) > 30 * 30) continue;
        out.push(s);
      }
      for (const s of out) used.add(s);
      return out;
    };
    const H = City.places.hospital, taxi = City.places.taxi;
    const add = (type, name, glyph, color, desc, spots) => {
      if (!spots.length) return;
      for (const s of spots) s.tag = type;
      this.depots.push({ type, name, glyph, color, desc, spots, x: spots[0].x, z: spots[0].z });
    };
    // the ambulance bay: on the street outside the hospital's doors
    add('ambulance', 'County General', '+', '#ff6a6a', 'Hospital · an ambulance outside: press T in it for paramedic calls',
      nearest(H.x, H.z, s => s.kind === 'curb', 1));
    // a fire station on a lot in the Old Quarter, a couple of blocks from downtown (not the taxi depot's lot)
    add('firetruck', 'Fire Station 9', 'F', '#ff8a4a', 'Fire engine: press T in it for fire calls',
      nearest(700, 420, s => s.kind === 'lot' && s.d === 'O' && d2(s.x, s.z, taxi.x, taxi.z) > 70 * 70 && s.h === 0, 2, 6.5));
    // the sanitation yard: an industrial lot in the Ironworks
    add('garbage', 'Sanitation yard', 'S', '#7bd17b', 'Garbage truck: press T in it for the collection round',
      nearest(150, 520, s => s.kind === 'lot' && s.d === 'I', 1));
  },
  blips() {
    return this.depots.map(D => ({ x: D.x, z: D.z, glyph: D.glyph, color: D.color, small: true, name: D.name, desc: D.desc }));
  },
  // a vehicle waiting at each depot whenever you're not looking
  keepDepots() {
    const px = Player.x, pz = Player.z;
    for (const D of this.depots) for (const sp of D.spots) {
      const c = sp.car;
      if (c && c !== 'skip') {
        // (taken away, wrecked or gone: the spot is free again)
        if (c.removed || c.dead || c.driver || d2(c.x, c.z, sp.x, sp.z) > 20 * 20) { if (c.parkedSpot === sp) c.parkedSpot = null; sp.car = null; }
        continue;
      }
      const dd = d2(sp.x, sp.z, px, pz);
      if (dd > 220 * 220 || dd < 30 * 30) continue;
      if (dd < 120 * 120 && Traffic.visible(sp.x, sp.z, 0.5)) continue;
      if (Vehicles.list.some(o => d2(o.x, o.z, sp.x, sp.z) < 7 * 7)) continue;
      const v = Vehicles.spawn(D.type, sp.x, sp.z, sp.h, { parked: true });
      v.parkedSpot = sp; sp.car = v; v.depot = true;
    }
  },
  update(dt) {
    if ((this.spawnT -= dt) <= 0) { this.spawnT = 1.5; if (Game.state === 'play') this.keepDepots(); }
  },
  // ---------- the jobs ----------
  start(j) {
    const v = Player.vehicle, C = CITY_JOBS[CITY_JOB_KINDS[j.kind]];
    j.v = v; j.streak = 0;
    HUD.mission(C.title, '');
    HUD.toast(C.on);
    if (j.kind === 'ems') this.newPatient(j);
    else if (j.kind === 'fire') this.newFire(j);
    else this.newRound(j);
  },
  end(j) {
    const v = j.v;
    if (v && !v.removed) { v.siren = false; v.hazard = false; }
    if (j.pat && !j.pat.removed) { const p = j.pat; p.tag = null; p.anim.over = null; p.anim.overW = 0; p.fixY = undefined; p.state = 'idle'; p.timer = 2; }
    if (j.aboard && v && !v.removed) { const look = v.clearPassenger(); if (look && v.speed < 3) Peds.fromCar(v, -1, look, 'walk'); }
    if (j.car && !j.car.removed) { j.car.missionCar = false; j.car.deadT = 0; if (j.car.wreckFire > 30) j.car.wreckFire = 30; j.car.ems = false; }
    if (j.crew && !j.crew.removed) workRelease(j.crew);
    if (j.crewLook && v && !v.removed && !j.crew && v.paxLook === j.crewLook) v.clearPassenger();
    HUD.progress(null);
  },
  update2(j, dt) {
    const v = Player.vehicle;
    // back in your own vehicle within a few seconds, or the shift's over
    if (!v || v !== j.v || v.dead) {
      j.away = (j.away || 0) + dt;
      HUD.objective(j.v && !j.v.dead && !j.v.removed ? `Get back in the ${j.v.t.name.toLowerCase()}.` : 'Your vehicle is gone.');
      if (j.away > 12 || !j.v || j.v.dead || j.v.removed) Missions.endJob(false, 'Shift over');
      return;
    }
    j.away = 0;
    if (j.kind === 'ems') this.ems(j, v, dt);
    else if (j.kind === 'fire') this.fire(j, v, dt);
    else this.garbage(j, v, dt);
  },
  pay(j, amount, what) {
    amount = Math.round(amount);
    Game.addCash(amount); j.earned += amount; j.n++;
    Save.d.stats.cityJobs = (Save.d.stats.cityJobs || 0) + 1;
    HUD.toast(`${what} ${fmtMoney(amount)}${j.streak > 1 ? ` · streak ${j.streak}` : ''}`, 'money');
    Audio.cash();
  },
  // ----- paramedic calls -----
  newPatient(j) {
    const p = Missions.ringPointAround(Player.x, Player.z, 170, 430);
    const pat = Peds.spawnAt(p.x, p.z, { state: 'camp', tag: 'patient', noMind: true, h: rand(0, TAU) });
    pat.campPose = Math.random() < 0.6 ? 'tan' : 'sitSand';
    j.pat = pat; j.stage = 'to'; j.aboard = false;
    const dist = Math.abs(p.x - Player.x) + Math.abs(p.z - Player.z);
    j.left = dist / 12 + 35; j.dist0 = dist;
    j.obj = { x: p.x, z: p.z };
    Markers.add('job-drop', p.x, p.z, 0xff6a6a, 3, 3);
    HUD.objective('A call: someone is hurt. Get there.');
    HUD.say('Dispatch', pick(['Medic nine, we have a fall with injuries. Lights and siren.', 'Medic nine, someone down on the sidewalk. Respond code three.', 'Medic nine, injured pedestrian. Caller says it\'s bad.']), 4);
  },
  ems(j, v, dt) {
    if (j.stage === 'to') {
      const p = j.pat;
      v.siren = v.speed > 1.5;
      j.left -= dt;
      HUD.timer(j.left);
      if (!p || p.removed || p.dead || p.state === 'flee' || p.state === 'fly' || p.state === 'down') { HUD.toast('The patient is gone'); this.nextPatient(j); return; }
      j.obj = { x: p.x, z: p.z };
      if (j.left <= 0) { HUD.toast('Too late. Someone else got there first.'); j.streak = 0; this.nextPatient(j); return; }
      const near = d2(v.x, v.z, p.x, p.z) < 11 * 11;
      if (p.state === 'camp') {
        HUD.objective('Pull up next to the patient.');
        if (near && v.speed < 2) {
          // up, and over to the back door, slowly
          p.anim.over = null; p.anim.overW = 0; p.fixY = undefined;
          if (p.campPose === 'tan') { p.anim.playClip('getupBack'); p.state = 'getup'; } else p.state = 'idle';
          p.timer = 0.5; j.helpT = 0;
          Brain.bark(p, pick(PATIENT_LINES.hurt), 2.4, 'scared');
        }
        return;
      }
      HUD.objective('Wait while the patient gets aboard.');
      j.helpT = (j.helpT || 0) + dt;
      if (p.state !== 'getup' && p.state !== 'goto') { p.state = 'goto'; p.target = { x: v.x, z: v.z, then: 'remove', run: false }; p.speed = 0.85; }
      if (p.state === 'goto' && p.target) {
        const [dx, dz] = doorSpot(v, -1); p.target.x = dx; p.target.z = dz;
        if (d2(p.x, p.z, dx, dz) < 1.3 * 1.3 || d2(p.x, p.z, v.x, v.z) < (v.radius + 0.5) ** 2 || j.helpT > 20) {
          v.setPassenger(p.look); j.aboard = true; Audio.door(false, v.x, v.z);
          Brain.bark(p, pick(PATIENT_LINES.aboard), 2.6, 'scared');
          p.remove(); j.pat = null;
          const H = City.places.hospital;
          j.stage = 'ride'; j.cond = 100; j.hp0 = v.health;
          const dist = Math.abs(H.x - v.x) + Math.abs(H.z - v.z);
          j.left = dist / 11 + 30; j.dist1 = dist;
          j.obj = { x: H.x, z: H.z };
          Markers.remove('job-drop'); Markers.add('job-drop', H.x, H.z, 0xff6a6a, 4, 3);
          HUD.say('Dispatch', 'Medic nine, County General is expecting you.', 3);
        }
      }
      return;
    }
    if (j.stage === 'ride') {
      v.siren = v.speed > 1.5;
      j.left -= dt;
      HUD.timer(j.left);
      // every knock makes it worse
      if (v.health < j.hp0 - 1) {
        const hit = j.hp0 - v.health;
        j.cond -= Math.min(30, hit * 0.4);
        if (hit > 15 && Game.time - (j.ouchT || -9) > 4) { j.ouchT = Game.time; HUD.say('Patient', pick(PATIENT_LINES.rough), 2); }
      }
      j.hp0 = v.health;
      j.cond -= dt * (j.left < 0 ? 2.5 : 0.25);
      HUD.progress(clamp(j.cond / 100, 0, 1));
      HUD.objective('Get the patient to County General.');
      if (j.cond <= 0) {
        HUD.big('Lost the patient', 'Too rough, or too slow', 'bad');
        Audio.fail();
        v.clearPassenger(); j.aboard = false; j.streak = 0;
        this.nextPatient(j); return;
      }
      const H = City.places.hospital;
      if (d2(v.x, v.z, H.x, H.z) < 13 * 13 && v.speed < 2) {
        j.streak++;
        const k = clamp(j.cond / 100, 0.35, 1);
        this.pay(j, (90 + (j.dist0 + j.dist1) * 0.12 + Math.max(0, j.left) * 1.5) * k * (1 + Math.min(0.5, (j.streak - 1) * 0.1)), j.cond > 70 ? 'Patient delivered' : 'Patient delivered, shaken up');
        Peds.fromCar(v, -1, v.clearPassenger() || randomLook(), 'walk'); j.aboard = false;
        this.nextPatient(j);
      }
    }
  },
  nextPatient(j) {
    Markers.remove('job-drop'); HUD.timer(null); HUD.progress(null);
    if (j.pat && !j.pat.removed) { j.pat.tag = null; j.pat.state = 'idle'; j.pat.timer = 3; j.pat.anim.over = null; j.pat.fixY = undefined; }
    j.pat = null; j.stage = 'wait'; j.waitT = rand(3, 6);
    if (j.v) j.v.siren = false;
    HUD.objective('Waiting for the next call.');
    Game.later(j.waitT, () => { if (Missions.job === j && j.stage === 'wait') this.newPatient(j); });
  },
  // ----- fire calls -----
  newFire(j) {
    // (V223: some calls are building fires: 10zzzv_blaze.js)
    if (typeof Blaze !== 'undefined' && Math.random() < 0.4 && Blaze.callFor(j)) return;
    // a parked car gone up in flames, a few blocks away
    const px = Player.x, pz = Player.z;
    const spots = City.parking.filter(s => s.kind === 'curb' && !s.car && !s.tag && d2(s.x, s.z, px, pz) > 150 * 150 && d2(s.x, s.z, px, pz) < 420 * 420);
    const sp = spots.length ? pick(spots) : null;
    if (!sp) { HUD.objective('Waiting for the next call.'); Game.later(4, () => { if (Missions.job === j) this.newFire(j); }); return; }
    const car = Vehicles.spawn(pick(['sedan', 'compact', 'suv', 'van', 'pickup']), sp.x, sp.z, sp.h, { parked: true });
    car.explode();
    // (it burns until it's put out; nobody else is coming; and it isn't tidied away while you drive over)
    car.wreckFire = 9999; car.ems = true; car.missionCar = true; car.deadT = -1e6;
    j.car = car; j.stage = 'to'; j.fire = 100; j.sprayT = 0;
    const dist = Math.abs(car.x - px) + Math.abs(car.z - pz);
    j.left = dist / 11 + 45;
    j.obj = { x: car.x, z: car.z };
    Markers.add('job-drop', car.x, car.z, 0xff8a4a, 4, 3);
    HUD.objective('A car fire. Get there.');
    HUD.say('Dispatch', pick(['Engine nine, vehicle fire, fully involved.', 'Engine nine, car fire on the street. Caller reports heavy smoke.', 'Engine nine, respond to a vehicle fire.']), 4);
  },
  fire(j, v, dt) {
    if (j.blaze) { Blaze.jobTick(j, v, dt); return; }
    const car = j.car;
    if (j.stage === 'wait') return;
    if (!car || car.removed) { this.nextFire(j); return; }
    j.left -= dt;
    HUD.timer(j.left);
    HUD.progress(j.fire / 100);
    const d = Math.hypot(car.x - v.x, car.z - v.z);
    v.siren = j.stage === 'to' && v.speed > 1.5;
    if (j.left <= 0) {
      HUD.big('Burnt out', 'The car was gone before you got the fire out', 'bad'); Audio.fail();
      j.streak = 0; car.wreckFire = 25; this.nextFire(j); return;
    }
    if (d > 26) { j.stage = 'to'; HUD.objective(d > 60 ? 'Get to the fire.' : 'Pull up close to the fire.'); return; }
    j.stage = 'spray';
    HUD.objective(IS_TOUCH ? 'Hold Horn to put it out with the water cannon.' : `Hold ${'E'} to put it out with the water cannon.`);
    const on = Input.state.horn;
    if (!on) { j.sprayT = 0; return; }
    // the roof cannon: an arc of water onto the fire, steam where it lands
    j.sprayT += dt;
    const [mx, mz] = v.local(0, v.t.L * 0.18), my = v.y + 3.3;
    const tx = car.x + rand(-0.9, 0.9), tz = car.z + rand(-0.9, 0.9), ty = car.y + 0.9;
    const dd = Math.hypot(tx - mx, tz - mz), tf = Math.max(0.3, dd / 18);
    for (let k = 0; k < 4; k++) FX.smokeSys.emit(mx, my, mz, (tx - mx) / tf + rand(-0.5, 0.5), (ty - my) / tf + 0.5 * 9 * tf + rand(-0.4, 0.4), (tz - mz) / tf + rand(-0.5, 0.5), tf * 1.05, 0.16, 0.72, 0.86, 0.94, 1, 0.55, 0.15, 9);
    if (Math.random() < 0.3) FX.smoke(car.x + rand(-1, 1), car.y + 1, car.z + rand(-1, 1), 0.02, 0.8);
    if (Math.random() < dt * 3) Audio.noise(Audio.ctx ? Audio.ctx.currentTime : 0, 0.6, 0.06, 'bandpass', 2200, 0.8, 1600);
    // closer is quicker; a little each moment
    j.fire -= dt * (d < 14 ? 14 : 9);
    if (j.fire <= 0) {
      car.wreckFire = 0; car.deadT = 0; car.missionCar = false;
      FX.smoke(car.x, car.y + 1.2, car.z, 0.05, 1.6);
      j.streak++;
      this.pay(j, (120 + Math.max(0, j.left) * 2) * (1 + Math.min(0.5, (j.streak - 1) * 0.1)), 'Fire out');
      HUD.say('Dispatch', pick(['Engine nine, good work. Return to quarters.', 'Copy, fire\'s out. Nice job, nine.']), 3);
      this.nextFire(j);
    }
  },
  nextFire(j) {
    Markers.remove('job-drop'); HUD.timer(null); HUD.progress(null);
    if (j.car && !j.car.removed) { j.car.missionCar = false; j.car.deadT = 0; j.car.ems = false; }
    j.car = null; j.stage = 'wait';
    if (j.v) j.v.siren = false;
    HUD.objective('Waiting for the next call.');
    Game.later(rand(3, 6), () => { if (Missions.job === j && j.stage === 'wait') this.newFire(j); });
  },
  // ----- the collection round -----
  newRound(j) {
    const v = Player.vehicle, px = v.x, pz = v.z;
    // six bins along the streets nearby, in the order you'd drive them
    let pool = Garbage.bins().filter(s => s.alive !== false && d2(s.x, s.z, px, pz) > 25 * 25 && d2(s.x, s.z, px, pz) < 360 * 360);
    const route = [];
    let cx = px, cz = pz;
    while (route.length < 6 && pool.length) {
      let best = null, bd = 1e12;
      for (const s of pool) { const dd = Math.abs(s.x - cx) + Math.abs(s.z - cz) + (route.length ? 0 : 0); if (dd < bd && dd > 30) { bd = dd; best = s; } }
      if (!best) break;
      route.push(best); pool = pool.filter(s => s !== best && d2(s.x, s.z, best.x, best.z) > 40 * 40);
      cx = best.x; cz = best.z;
    }
    if (route.length < 3) { Missions.endJob(false, 'No bins out round here. Try another part of town.'); return; }
    let len = Math.abs(route[0].x - px) + Math.abs(route[0].z - pz);
    for (let i = 1; i < route.length; i++) len += Math.abs(route[i].x - route[i - 1].x) + Math.abs(route[i].z - route[i - 1].z);
    j.bins = route; j.bi = 0; j.left = len / 8 + route.length * 14 + 30; j.col = 0; j.stage = 'to';
    // your crewmate rides along on the passenger side
    j.crewLook = workerLook(); v.setPassenger(j.crewLook);
    HUD.toast(`${route.length} bins on the round`);
    this.showBin(j);
  },
  showBin(j) {
    const b = j.bins[j.bi];
    Markers.remove('job-drop');
    Markers.add('job-drop', b.x, b.z, 0x7bd17b, 2.2, 2);
    j.obj = { x: b.x, z: b.z };
    HUD.objective(`Bin ${j.bi + 1} of ${j.bins.length}: pull up beside it.`);
  },
  garbage(j, v, dt) {
    if (!j.bins) return;
    j.left -= dt;
    HUD.timer(j.left);
    if (j.left <= 0) {
      HUD.big('Round over', j.bi ? `${j.bi} of ${j.bins.length} bins emptied` : 'No bins emptied', 'bad');
      Missions.endJob(true); return;
    }
    const b = j.bins[j.bi];
    if (j.stage === 'to') {
      // beside the bin: within reach of the truck's side, and stopped
      const [lx, lz] = vehLocal(v, b.x, b.z);
      const beside = Math.abs(lx) < v.t.Wd / 2 + 3.2 && lz > -v.t.L / 2 - 2 && lz < v.t.L / 2 + 1;
      if (beside && v.speed < 1) {
        // the crewmate gets down and does it
        v.hazard = true;
        const p = Peds.fromCar(v, -1, j.crewLook, 'ems', { tag: 'ems', noMind: true });
        p.look.carry = null;
        p.job = { cityjob: j, ph: 'go', t: 0, st: 'ems' };
        j.crew = p; j.stage = 'collect'; j.colT = 0;
        HUD.objective('Hold here while the bin is emptied.');
      }
      return;
    }
    if (j.stage === 'collect') {
      j.colT += dt;
      const p = j.crew;
      if (!p || p.removed) {
        // back aboard: on to the next one
        j.crew = null; v.hazard = false;
        b.emptiedT = Game.time;
        j.streak++;
        this.pay(j, 30, 'Bin emptied');
        j.bi++;
        if (j.bi >= j.bins.length) {
          const bonus = Math.round(120 + Math.max(0, j.left) * 1.2);
          Game.addCash(bonus); j.earned += bonus;
          HUD.big('Round done', `+${fmtMoney(j.earned)} total`, 'good'); Audio.pass();
          Missions.endJob(true); return;
        }
        j.stage = 'to'; this.showBin(j);
      } else if (p.dead || !p.job || j.colT > 60) {
        // (hurt, run off or stuck: the round's over)
        j.crew = null; Missions.endJob(false, 'Your crewmate is gone. The round is over.');
      }
    }
  },
  // the crewmate's errand at a bin (from Emergency.ai): over to the bin, the bag out, round the back, into the
  // hopper (the packer cycles), and back aboard. The truck pulling away early leaves them to walk after it.
  crew(p, J, dt) {
    const j = J.cityjob, v = j.v, bin = j.bins && j.bins[j.bi];
    J.t += dt;
    if (!v || v.removed || v.dead || !bin || Missions.job !== j) { workRelease(p); return; }
    if (J.ph === 'go') {
      const k = 0.55 / (Math.hypot(v.x - bin.x, v.z - bin.z) || 1);
      if (Emergency.walkTo(p, bin.x + (v.x - bin.x) * k, bin.z + (v.z - bin.z) * k, 2.0, dt)) { J.ph = 'lift'; J.t = 0; }
      return;
    }
    if (J.ph === 'lift') {
      p.wantH = Math.atan2(bin.x - p.x, bin.z - p.z);
      p.crouched = J.t > 0.2 && J.t < 1.0;
      if (J.t > 1.2) { p.crouched = false; p.look.carry = 'bag'; J.ph = 'carry'; J.t = 0; }
      return;
    }
    if (J.ph === 'carry') {
      if (walkRound(p, v, 0, -v.t.L / 2 - 1.0, 1.9, dt)) { J.ph = 'tip'; J.t = 0; }
      return;
    }
    if (J.ph === 'tip') {
      p.wantH = v.h;
      if (J.t > 0.5 && p.look.carry) { p.look.carry = null; workNoise(v.x, v.z, 0.45, 0.14, 'lowpass', 700, 0.8, 200); }
      if (J.t > 1.3 && !J.packed) { J.packed = true; workNoise(v.x, v.z, 1.8, 0.1, 'bandpass', 320, 1.4, 150); }
      if (J.t > 2.0) { J.ph = 'board'; J.t = 0; }
      return;
    }
    if (J.ph === 'board') {
      const [lx, lz] = vehLocal(v, ...doorSpot(v, -1));
      if (walkRound(p, v, lx, lz, 2.1, dt) || J.t > 25) { v.setPassenger(j.crewLook); p.remove(); }
    }
  },
};
