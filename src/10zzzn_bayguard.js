// ============================================================
// V215: Bayguard, cash in transit. In business hours (eight till six, Monday to Saturday) the Bayguard armored vans
// do their rounds: the banks, the jeweller's, the corner stores. When one's about it shows on the map. It pulls up
// at a stop with its hazards on, a guard climbs down with a cash bag, walks it in, and walks another one back out
// to the van; then it's off to the next stop. Three ways to take it:
//  - stick up the guard between the van and the door: cover him (aim right at him) and he drops the bag and puts
//    his hands up. Stand about with a gun out and don't cover him, and he draws on you. Then the driver either
//    floors it or climbs out shooting;
//  - stop the van: hurt it enough (it's armored: ramming does it quicker than bullets), or shoot the driver through
//    the glass, and the crew bail out shooting. Then E at the back to force the doors: two or three bags inside;
//  - or just take the van, and open it up somewhere quiet.
// The guard's radio, or the van's tracker, calls it in: three stars. After a hit Bayguard keeps its vans off the
// street for the rest of the day. A mask keeps your face out of it.
// ============================================================
const BAYGUARD = { hours: [8, 18], gap: [150, 300], cruise: 10.5, inside: [6, 10], bag: [2500, 6000], back: [3000, 8000], tough: 0.5, cover: 0.6, draw: 1.6, broken: 650, far: 300, stops: 2, van: '#3a463c' };
CRIMES.armored = [3, 3, 1];
const Bayguard = {
  J: null, next: 60, wait: 0,
  S() { return Save.d.bayguard || (Save.d.bayguard = { hits: 0, take: 0, day: -1, best: 0 }); },
  on() { const h = Time.hour; return h >= BAYGUARD.hours[0] && h < BAYGUARD.hours[1] && Time.weekday() !== 'Sunday'; },
  busy() { return !!(Missions.active || Missions.job || Interiors.inside || (typeof Hopp !== 'undefined' && Hopp.on) || Police.heatLevel > 0); },
  look(bag) { return crewLook('guard', { hat: 'cap', hatCol: '#26302a', shirt: '#4c5a4c', arms: '#4c5a4c', carry: bag ? 'bag' : null, bagCol: '#3c4436', phone: false }); },
  // ---------- the stops: banks, the jeweller's, the corner stores ----------
  stops(x, z, r0, r1, not) {
    const L = [];
    for (const s of Shops.list) {
      if (s === not || !s.door || !s.out || !(s.kind === 'bank' || s.kind === 'jewelry' || s.kind === 'store' || s.kind === 'casino')) continue;
      const d = Math.hypot(s.door.x - x, s.door.z - z);
      if (d < r0 || d > r1) continue;
      const st = Emergency.stopPoint(s.door.x, s.door.z);
      if (!st || st.d > HR + 7) continue;
      L.push({ s, st, w: (s.kind === 'bank' ? 3 : s.kind === 'jewelry' ? 2 : 1) * Math.random() });
    }
    return L.sort((a, b) => b.w - a.w);
  },
  // which way along the block: the stop's door on the van's right, the curb side
  ends(s, st) {
    const ns = st.A[0] === st.B[0];
    const right = ns ? s.door.x < st.x : s.door.z > st.z;
    return right ? [st.A, st.B] : [st.B, st.A];
  },
  // ---------- a van sets off, from out of sight, for a stop near you ----------
  start(o = {}) {
    const PL = Player, px = PL.vehicle ? PL.vehicle.x : PL.x, pz = PL.vehicle ? PL.vehicle.z : PL.z;
    for (const c of o.stop ? [o.stop] : this.stops(px, pz, 50, 260)) {
      const [first, second] = this.ends(c.s, c.st), sx = c.st.x, sz = c.st.z;
      for (let k = 0; k < 30; k++) {
        const a = rand(0, TAU), r = (o.r || rand(120, 210)) * (1 + k * 0.02);
        const n = nearestNode(sx + Math.cos(a) * r, sz + Math.sin(a) * r);
        if (!n) continue;
        const x = n[0] * P, z = n[1] * P, dp = d2(x, z, px, pz);
        if (!o.force && (dp < 95 * 95 || dp > 240 * 240)) continue;
        if (!o.force && Traffic.visible(x, z, 0.35) && lineOfSight(camera.position.x, camera.position.z, x, z)) continue;
        if (Vehicles.list.some(v => d2(v.x, v.z, x, z) < 14 * 14)) continue;
        const r0 = gridRoute(n, first);
        if (!r0) continue;
        const route = r0.concat([second]), m = route.length;
        if (m < 2 || (m >= 3 && route[m - 3][0] === route[m - 1][0] && route[m - 3][1] === route[m - 1][1])) continue;
        const v = Vehicles.spawn('van', x, z, Math.atan2(route[1][0] * P - x, route[1][1] * P - z), { color: BAYGUARD.van });
        v.bayguard = true; v.noBail = true; v.missionTough = BAYGUARD.tough; v.alarm = true;
        v.drvLook = this.look(false); v.drvHp = 110; v.setPassenger(this.look(false)); v.paxTough = true; v.paxHp = 110;
        this.dress(v);
        const J = this.J = { v, c, ph: 'drive', t: 0, h0: v.health, hurt: 0, stops: 0, guard: null, bagOn: false, crew: [], cash: [], take: 0, bags: 2 + (Math.random() < 0.5 ? 1 : 0), coverT: 0, drawT: 0 };
        this.drive(J, route);
        return J;
      }
    }
    return null;
  },
  drive(J, route) {
    const v = J.v;
    Traffic.makeRouteAI(v, route, BAYGUARD.cruise, v.drvLook);
    v.ai.onDamaged = (vv, a, src) => this.hit(J, a, src);
  },
  // the company's colours: the name down both sides and across the back, a beacon on the roof
  dress(v) {
    const g = new THREE.Group(), y = v.model.roofY || 2.3;
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#e8e2cc'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#1e2a22'; x.fillRect(0, 0, 512, 14); x.fillRect(0, 146, 512, 14);
    x.fillStyle = '#c8a040'; x.beginPath(); x.moveTo(40, 34); x.lineTo(96, 34); x.lineTo(96, 84); x.quadraticCurveTo(96, 116, 68, 130); x.quadraticCurveTo(40, 116, 40, 84); x.closePath(); x.fill();
    x.fillStyle = '#1e2a22'; x.font = '900 62px "Arial Black", Impact, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('BAYGUARD', 118, 72);
    x.font = '700 26px Arial, sans-serif'; x.fillText('CASH IN TRANSIT · ARMORED', 120, 120);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshBasicMaterial({ map: t });
    for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.72), m); p.position.set(sd * (v.t.Wd / 2 + 0.02), y - 0.85, -0.5 + v.t.mo); p.rotation.y = sd * Math.PI / 2; g.add(p); }
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.47), m); back.position.set(0, y - 0.75, v.t.mo - v.t.L / 2 - 0.02); back.rotation.y = Math.PI; g.add(back);
    const bc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0xffa020, emissive: 0x5a2c00, roughness: 0.4 }));
    bc.position.set(0, y + 0.08, v.t.mo - v.t.L / 2 + 0.5); g.add(bc); v.bgBeacon = bc;
    v.body.add(g);
  },
  // ---------- every frame ----------
  update(dt) {
    if (Game.state !== 'play') return;
    const J = this.J;
    if (!J) {
      if (Game.time < this.next || (this.wait -= dt) > 0) return;
      this.wait = 2;
      const S = this.S();
      if (!this.on() || this.busy() || S.day === (Save.d.day || 0)) return;
      if (this.start()) this.wait = 0; else this.next = Game.time + 20;
      return;
    }
    this.tick(J, dt);
  },
  tick(J, dt) {
    const v = J.v, PL = Player, px = PL.vehicle ? PL.vehicle.x : PL.x, pz = PL.vehicle ? PL.vehicle.z : PL.z;
    J.t += dt;
    J.crew = J.crew.filter(p => !p.removed);
    J.cash = J.cash.filter(p => Pickups.list.includes(p) && !p.taken);
    if (v.removed) { this.end(J); return; }
    const far = d2(v.x, v.z, px, pz) > BAYGUARD.far * BAYGUARD.far;
    if (far && (J.ph === 'leave' || J.ph === 'drive' || J.done) && !J.cash.length) { this.end(J); return; }
    if (v.bgBeacon) v.bgBeacon.material.emissiveIntensity = J.ph === 'stop' || J.ph === 'out' || J.ph === 'inside' || J.ph === 'back' || J.disabled ? (Math.sin(Game.time * 9) > 0 ? 3 : 0.4) : 1;
    // taken: you're driving it
    if (!J.stolen && (v.isPlayer || v.driver === 'player')) { J.stolen = true; J.done = true; this.alarm(J, 'The van\'s tracker went off: Bayguard has called it in'); }
    // stopped: the driver shot, or the van hurt badly enough by you
    if (!J.disabled && !J.stolen && (v.dead || v.drvDead || (J.byYou && v.health < BAYGUARD.broken))) this.disable(J);
    // the guard on foot
    if (J.guard) this.watchGuard(J, dt);
    switch (J.ph) {
      case 'drive': this.arrive(J); break;
      case 'stop': {
        if (J.t < 1.2) break;
        const s = J.c.s, g = J.guard = Peds.fromCar(v, -1, this.look(true), 'goto', { tag: 'bayguard', noMind: true });
        g.target = { x: s.out.x, z: s.out.z, next: { x: s.door.x, z: s.door.z, then: 'stand' } };
        g.bayguard = true; J.bagOn = true; J.ph = 'out'; J.t = 0;
        break;
      }
      case 'out': {
        const g = J.guard, s = J.c.s;
        // (in through the door; or, held up by something for too long, in anyway)
        if (g && !g.removed && g.state !== 'handsup' && !g.hostile && (d2(g.x, g.z, s.door.x, s.door.z) < 0.5 * 0.5 || J.t > 30)) {
          g.remove(); J.guard = null; J.bagOn = false; J.ph = 'inside'; J.t = 0; J.inT = rand(...BAYGUARD.inside);
        }
        break;
      }
      case 'inside': {
        if (J.t < J.inT) break;
        const s = J.c.s, [dx, dz] = doorSpot(v, -1);
        const g = J.guard = Peds.spawnAt(s.door.x, s.door.z, { state: 'goto', tag: 'bayguard', noMind: true, force: true, h: s.face + Math.PI, look: this.look(true) });
        g.target = { x: s.out.x, z: s.out.z, next: { x: dx, z: dz, then: 'stand' } };
        g.bayguard = true; J.bagOn = true; J.ph = 'back'; J.t = 0;
        break;
      }
      case 'back': {
        const g = J.guard, [dx, dz] = doorSpot(v, -1);
        if (g && !g.removed && g.state !== 'handsup' && !g.hostile && (d2(g.x, g.z, dx, dz) < 0.7 * 0.7 || J.t > 30)) {
          g.remove(); J.guard = null; J.bagOn = false; v.setPassenger(this.look(false)); v.paxHp = 110;
          J.ph = 'go'; J.t = 0;
        }
        break;
      }
      case 'go': {
        if (J.t < 1.5) break;
        v.hazard = false; J.stops++;
        const fx = Math.sin(v.h), fz = Math.cos(v.h), from = nearestNode(v.x + fx * 12, v.z + fz * 12);
        if (J.stops < BAYGUARD.stops && from) {
          for (const c of this.stops(v.x, v.z, 110, 380, J.c.s)) {
            const [first, second] = this.ends(c.s, c.st), r0 = gridRoute(from, first);
            if (!r0) continue;
            const route = r0.concat([second]), m = route.length;
            if (m < 2 || (m >= 3 && route[m - 3][0] === route[m - 1][0] && route[m - 3][1] === route[m - 1][1])) continue;
            J.c = c; J.ph = 'drive'; J.t = 0; this.drive(J, route);
            return;
          }
        }
        this.release(J);
        break;
      }
    }
  },
  // pull up: once it's on the stop's block and the stop is about a braking distance ahead
  arrive(J) {
    const v = J.v, ai = v.ai, s = J.c.st;
    if (!ai || ai.mode !== 'route') return;
    if (!ai.arrived) {
      // (on the stop's own block, heading along it the right way: not crossing it at a junction, not the far lane)
      const [first, second] = this.ends(J.c.s, s), dx = second[0] - first[0], dz = second[1] - first[1];
      const ns = s.A[0] === s.B[0], fx = Math.sin(v.h), fz = Math.cos(v.h), ahead = (s.x - v.x) * fx + (s.z - v.z) * fz;
      const lat = ns ? Math.abs(v.x - s.A[0] * P) : Math.abs(v.z - s.A[1] * P), lo = ns ? v.z / P : v.x / P, l0 = ns ? Math.min(s.A[1], s.B[1]) : Math.min(s.A[0], s.B[0]);
      const onBlock = lat < HR + 1 && lo > l0 - 0.05 && lo < l0 + 1.05 && fx * dx + fz * dz > 0.85;
      if ((onBlock && ahead < Math.max(3, v.speed * v.speed / 12 + 1) && ahead > -12) || J.t > 140) ai.arrived = true;
    }
    if (ai.arrived && v.speed < 0.6) { v.hazard = true; J.ph = 'stop'; J.t = 0; }
  },
  // the rounds done: back into the traffic, and out of your life
  release(J) {
    const v = J.v, s = J.c.st;
    Traffic.makeTrafficAI(v, [s.A, s.B]); Traffic.reroute(v);
    v.ai.cruise = BAYGUARD.cruise; v.ai.onDamaged = (vv, a, src) => this.hit(J, a, src);
    v.traffic = true; J.ph = 'leave'; J.t = 0;
  },
  // ---------- the guard on the sidewalk, with the bag ----------
  watchGuard(J, dt) {
    const g = J.guard, P = Player;
    if (!g || g.removed) { J.guard = null; return; }
    // down: the bag's on the ground
    if (g.dead || g.rag) {
      if (J.bagOn) { J.bagOn = false; g.look.carry = null; this.drop(J, g.x, g.z, rand(...BAYGUARD.bag), 'the guard\'s bag'); }
      if (!J.hostile) { this.alarm(J); this.crewOut(J); }
      return;
    }
    if (J.hostile || g.state === 'handsup') return;
    const armed = Arsenal.armed && !P.vehicle && P.state === 'foot', d = Math.hypot(g.x - P.x, g.z - P.z);
    if (armed && d < 12 && Banks.aimScore(g) > 0) { J.coverT += dt; if (J.coverT > BAYGUARD.cover) this.stickUp(J); return; }
    if (armed && P.raised && d < 14) { J.drawT += dt; if (J.drawT > BAYGUARD.draw) this.draws(J, g); }
    else J.drawT = Math.max(0, J.drawT - dt * 0.5);
  },
  stickUp(J) {
    const g = J.guard;
    Banks.handsUp(g, 90);
    Brain.bark(g, pick(['Okay! Okay! It\'s not my money!', 'Take it! Take the bag!', 'Easy... it\'s on the ground. Easy.']), 2.6, 'alarm');
    if (J.bagOn) { J.bagOn = false; g.look.carry = null; const fx = Math.sin(g.h), fz = Math.cos(g.h); this.drop(J, g.x + fx * 0.7, g.z + fz * 0.7, rand(...BAYGUARD.bag), 'the guard\'s bag'); }
    this.alarm(J, 'The guard keyed his radio: Bayguard has called it in');
    // the driver: floors it, or climbs out shooting
    const v = J.v;
    if (v.driver === 'npc' && !v.drvDead && !J.disabled) {
      if (Math.random() < 0.5) {
        v.hazard = false; Traffic.makeTrafficAI(v, [J.c.st.A, J.c.st.B]); Traffic.reroute(v);
        v.ai.panic = 40; v.ai.cruise = 21; v.ai.onDamaged = (vv, a, src) => this.hit(J, a, src); v.traffic = true;
        J.ph = 'leave'; J.fled = true;
        HUD.toast('The van\'s pulling away without him');
      } else this.crewOut(J, true);
    }
  },
  draws(J, g) {
    g.arm('pistol', { acc: 0.7, dmg: 0.3, cover: 0.35 });
    g.hostile = true; g.tag = 'enemy'; g.state = 'gunfight'; g.aggro = 99;
    Brain.bark(g, pick(['Bayguard! Drop it!', 'Drop the gun! Now!', 'Don\'t even think about it!']), 2.4, 'angry');
    J.crew.push(g);
    this.alarm(J); this.crewOut(J);
  },
  // the crew climb out shooting (whoever's still aboard)
  crewOut(J, driverOnly) {
    const v = J.v;
    J.hostile = true;
    if (v.removed || v.isPlayer) return;
    const arm = (p, gun) => { p.arm(gun, { acc: 0.75, dmg: 0.3, cover: 0.45 }); p.hostile = true; p.tag = 'enemy'; p.aggro = 99; p.bayguard = true; J.crew.push(p); };
    if (v.driver === 'npc' && !v.drvDead) {
      arm(Peds.fromCar(v, 1, v.drvLook || this.look(false), 'gunfight'), 'smg');
      v.ai = null; v.driver = null; v.throttle = 0; v.handbrake = true; v.hazard = true;
    }
    if (!driverOnly && v.paxLook && !v.paxDead) arm(Peds.fromCar(v, -1, v.paxLook, 'gunfight'), 'pistol');
  },
  // the van's been hit (by you): it speeds up; enough and it's stopped
  hit(J, a, src) {
    if (!src || !src.isPlayer || this.J !== J) return;
    J.byYou = true; J.hurt += a;
    const v = J.v;
    if (!J.disabled && v.ai && v.driver === 'npc' && J.ph === 'drive') { v.ai.panic = 20; v.ai.cruise = 18; }
    if (J.guard && !J.hostile && J.guard.state !== 'handsup' && !J.guard.dead) this.draws(J, J.guard);
    if (J.hurt > 40) this.alarm(J);
  },
  disable(J) {
    J.disabled = true; J.done = true;
    const v = J.v; v.hazard = true;
    this.alarm(J, 'The van\'s alarm is going: Bayguard has called it in');
    if (v.ai) { v.ai = null; v.throttle = 0; v.handbrake = true; }
    this.crewOut(J);
    if (!v.dead) HUD.toast('The van\'s stopped. The cash is in the back: E at the rear doors');
  },
  // ---------- the money ----------
  drop(J, x, z, amount, what) {
    const p = Pickups.spawn('cash', x, z, { amount: Math.round(amount / 50) * 50, life: 180, onTake: q => this.took(J, q.amount) });
    p.mesh.scale.setScalar(1.35);
    J.cash.push(p);
    return p;
  },
  took(J, amt) {
    const S = this.S();
    S.take += amt; J.take += amt;
    if (!J.counted) { J.counted = true; S.hits++; }
    S.best = Math.max(S.best, J.take);
    S.day = Save.d.day || 0;
    if (!J.cash.some(p => !p.taken && Pickups.list.includes(p))) HUD.big('Cash in transit', `${fmtMoney(J.take)} off a Bayguard van`, 'good');
  },
  alarm(J, msg) {
    if (J.alarmed) return;
    J.alarmed = true; this.S().day = Save.d.day || 0;
    const v = J.v;
    Police.report('armored', v.x, v.z, 3, 3, Mask.on);
    if (msg) HUD.toast(msg);
  },
  // ---------- the back doors ----------
  rear() { const v = this.J && this.J.v; if (!v) return null; return v.local(0, -v.t.L / 2 - 0.7); },
  atRear() {
    const J = this.J, P = Player;
    if (!J || J.opened || !(J.disabled || J.stolen) || P.vehicle || P.state !== 'foot' || J.v.removed || J.v.driver === 'npc') return false;
    const [x, z] = this.rear();
    return d2(x, z, P.x, P.z) < 2.2 * 2.2;
  },
  promptE(key) { return this.atRear() ? `${key('E')} Force the back doors` : null; },
  interact() {
    if (!this.atRear()) return false;
    const J = this.J, v = J.v;
    J.opened = true;
    Audio.door && Audio.door(true, v.x, v.z);
    for (let k = 0; k < J.bags; k++) { const [x, z] = v.local(rand(-0.6, 0.6), -v.t.L / 2 - 1.1 - k * 0.55); this.drop(J, x, z, rand(...BAYGUARD.back), 'a bag from the van'); }
    HUD.toast(`The back doors give: ${J.bags} cash bags`);
    this.alarm(J);
    return true;
  },
  end(J) {
    const v = J.v;
    for (const p of J.crew) if (!p.removed && !p.dead && d2(p.x, p.z, Player.x, Player.z) > 120 * 120) p.remove();
    if (J.guard && !J.guard.removed && !J.guard.dead) J.guard.remove();
    if (!v.removed && !v.isPlayer && v !== Player.vehicle && d2(v.x, v.z, Player.x, Player.z) > 150 * 150) v.remove();
    else { v.bayguard = false; v.missionTough = 0; }
    this.J = null; this.next = Game.time + rand(...BAYGUARD.gap);
  },
  blips() {
    const J = this.J, v = J && J.v;
    if (!v || v.removed || J.opened) return [];
    const P = Player;
    if (d2(v.x, v.z, P.x, P.z) > 320 * 320) return [];
    return [{ x: v.x, z: v.z, glyph: '$', color: '#a8c890', small: true, name: 'Bayguard armored van', desc: J.disabled || J.stolen ? 'Stopped: the cash is in the back' : J.ph === 'out' || J.ph === 'inside' || J.ph === 'back' ? 'At a stop: the guard is carrying a bag' : 'Cash in transit, doing its rounds' }];
  },
};
