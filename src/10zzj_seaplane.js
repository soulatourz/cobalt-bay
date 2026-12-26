// ============================================================
// V175: fly the floatplane yourself. Palm Key Air keep a second Bayhopper tied up off the end of Lighthouse
// Marina's long pier: hire it at their self-fly desk there ($350, 7 in the morning till 7 at night) and she's yours
// till you hand her back. W opens the throttle; across the water past 60 mph, look up and she lifts off. In the air
// she flies where you look. Land on any water deep enough (the bay, the open sea, Palm Key's lagoon, the Glades'
// lakes) slow and level and gently: there are no wheels, and on land the floats just scrape. While she's out with
// you, Palm Key Air give you charters: two guests out to the island's jetty, two more back to the marina, $450 a
// leg (a hard landing and they want half of it back).
// ============================================================
const SEAPLANE = {
  price: 350, wreck: 2500, fetch: 150, fare: 450, hours: [7, 19],
  desk: { x: 1033.4, z: 1058.5 }, moor: { x: 1036.2, z: 1055, h: 0 },
};
const Seaplane = {
  v: null, rent: null, charter: null, staff: null, airT: 0, lastTouch: 0, sign: null,
  S() { return Save.d.seaplane || (Save.d.seaplane = { hires: 0, charters: 0, landings: 0 }); },
  open() { const h = Time.hour; return h >= SEAPLANE.hours[0] && h < SEAPLANE.hours[1] && !(typeof Weather !== 'undefined' && Weather.rain > 0.6); },
  init() {
    // the desk's sign on its post, on the long pier
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const g = c.getContext('2d'); g.fillStyle = '#f2efe6'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#1aa8a0'; g.fillRect(0, 0, 512, 18); g.fillRect(0, 142, 512, 18);
    g.fillStyle = '#16323a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 46px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('PALM KEY AIR · SELF-FLY', 256, 58, 490);
    g.font = '600 28px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(`FLY THE BAYHOPPER YOURSELF · $${SEAPLANE.price}`, 256, 106, 490);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const grp = this.sign = new THREE.Group(), D = SEAPLANE.desk, y = (typeof MARINA !== 'undefined' ? MARINA.y : -0.32);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.0, 0.09), new THREE.MeshStandardMaterial({ color: 0x2a3238, roughness: 0.6 }));
    post.position.set(0, 1.0, 0); grp.add(post);
    for (const s of [-1, 1]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 })); sg.position.set(0, 2.05, s * 0.05); sg.rotation.y = s > 0 ? 0 : Math.PI; grp.add(sg); }
    grp.position.set(D.x + 0.4, y, D.z + 0.7); grp.rotation.y = Math.PI / 2; scene.add(grp);
  },
  atDesk() { const D = SEAPLANE.desk; return !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - D.x, Player.z - D.z) < 2.0; },
  // ---------- every frame ----------
  update(dt) {
    const P = Player, M = SEAPLANE.moor, near = d2(P.x, P.z, M.x, M.z) < 350 * 350;
    // the plane at her mooring while she isn't out with you; the woman at the desk
    if (!this.rent) {
      if (near && (!this.v || this.v.removed || this.v.dead)) this.spawn();
      else if (!near && this.v && !this.v.removed && !this.v.isPlayer) { this.v.remove(); this.v = null; }
    }
    if (near && (!this.staff || this.staff.removed)) this.spawnStaff();
    else if (!near && this.staff) { if (!this.staff.removed) this.staff.remove(); this.staff = null; }
    if (this.rent) this.rentTick(dt);
    if (this.charter) this.charterTick(dt);
    // water landings (after a real flight, not a hop)
    const v = P.vehicle;
    if (v && v.t.floats && !v.dead) {
      if (!v.onGround) this.airT += dt;
      if (v.touchT && v.touchT !== this.lastTouch) {
        this.lastTouch = v.touchT;
        if (this.airT > 4) this.landed(v);
        this.airT = 0;
      }
    } else this.airT = 0;
  },
  spawn() {
    const M = SEAPLANE.moor;
    const v = this.v = Vehicles.spawn('seaplane', M.x, M.z, M.h, { y: WATER_Y - 0.22, parked: true });
    if (!v) return;
    v.missionCar = true; v.locked = true; v.alarm = false; v.rental = true; v.onGround = true; v.onWater = true; v.y = v.floorY = WATER_Y - 0.22;
  },
  spawnStaff() {
    const D = SEAPLANE.desk, y = typeof MARINA !== 'undefined' ? MARINA.y : -0.32;
    const p = Peds.spawnAt(D.x + 0.9, D.z + 0.2, { state: 'sky', tag: 'seaplane', noMind: true, h: -Math.PI / 2, look: fillLook({ shirt: '#f2efe6', pants: '#16323a', hat: 'cap', jacket: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
    if (!p) return;
    p.fixY = y + 0.0; p.wantH = -Math.PI / 2; p.keepOver = true; p.curious = false;
    this.staff = p;
  },
  // ---------- the desk ----------
  prompt(key) {
    if (!this.atDesk()) return null;
    if (this.rent) return `${key('E')} Hand the Bayhopper back${this.planeHome() ? '' : ` (she's not at the pier: ${fmtMoney(SEAPLANE.fetch)} to fetch her)`}`;
    if (!this.open()) return 'Palm Key Air self-fly: 7 in the morning till 7 at night, in decent weather';
    const S = this.S();
    return `${key('E')} Fly the Bayhopper floatplane yourself · ${fmtMoney(SEAPLANE.price)} · yours till you hand her back${S.charters ? ` · ${S.charters} charter${S.charters > 1 ? 's' : ''} flown` : ''}`;
  },
  interact() {
    if (!this.atDesk()) return false;
    if (this.rent) { this.endRent(); return true; }
    if (!this.open()) { HUD.toast('Self-fly hire is 7 in the morning till 7 at night, in decent weather'); return true; }
    if (!Money.can(SEAPLANE.price)) { HUD.toast(`The Bayhopper is ${fmtMoney(SEAPLANE.price)}: you don't have it`); return true; }
    if (!this.v || this.v.removed || this.v.dead) this.spawn();
    const v = this.v; if (!v) return true;
    Money.pay(SEAPLANE.price); Audio.cash && Audio.cash();
    this.S().hires++;
    this.rent = { v, away: 0, hp0: v.health };
    v.locked = false; v.parked = false; v.asleep = false;
    Game.enterVehicle(v);
    HUD.say('Palm Key Air', pick([
      'Fuel\'s full. Taxi out past the pier, open her up, and once she\'s on the step look up and she\'ll fly.',
      'She lands on the water, nothing else. Slow, nose level, and let her settle.',
      'Mind the boats on the way out. And if you\'re up for it, I\'ve two guests waiting to go out to the island.',
    ]), 6);
    if (this.open()) this.startCharter(0);
    return true;
  },
  planeHome() { const R = this.rent, M = SEAPLANE.moor; return R && R.v && !R.v.removed && d2(R.v.x, R.v.z, M.x, M.z) < 60 * 60; },
  rentTick(dt) {
    const R = this.rent, v = R.v;
    if (v.removed) { this.rent = null; this.endCharter(); return; }
    if (v.dead) {
      Money.take(SEAPLANE.wreck); HUD.toast(`You wrecked Palm Key Air's floatplane: ${fmtMoney(SEAPLANE.wreck)} for her`);
      this.rent = null; this.endCharter(); this.v = null; return;
    }
    // (left somewhere far off: they send someone out for her, and bill you)
    const far = Player.vehicle !== v && d2(Player.x, Player.z, v.x, v.z) > 300 * 300;
    R.away = far ? R.away + dt : 0;
    if (R.away > 25) this.endRent(true);
  },
  endRent(fetched) {
    const R = this.rent; if (!R) return;
    const home = this.planeHome();
    this.rent = null; this.endCharter();
    const v = R.v;
    if (!home || fetched) { Money.take(SEAPLANE.fetch); HUD.toast(`Palm Key Air fetched their plane back: ${fmtMoney(SEAPLANE.fetch)}`); }
    else HUD.toast('Bayhopper handed back. Fly with us again', 'money');
    if (v.removed || v.dead) return;
    if (Player.vehicle === v) Game.exitVehicle(true);
    if (Player.vehicle === v) return;
    const M = SEAPLANE.moor;
    v.x = M.x; v.z = M.z; v.h = M.h; v.hD = M.h; v.vx = v.vz = v.vy = 0; v.airSpeed = 0; v.thr = 0; v.fp = 0; v.y = v.floorY = WATER_Y - 0.22;
    v.onGround = true; v.onWater = true; v.locked = true; v.parked = true; v.missionCar = true;
  },
  // ---------- charters ----------
  dest(leg) {
    if (leg % 2 === 0) return { x: PK.jetty.x + 8, z: PK.float.z0 + 4, name: 'Palm Key', where: 'Palm Key\'s jetty, off the north beach' };
    const M = SEAPLANE.moor; return { x: M.x, z: M.z, name: 'Lighthouse Marina', where: 'Lighthouse Marina\'s long pier' };
  },
  startCharter(leg) {
    const D = this.dest(leg);
    this.charter = { leg, rough: false, hp0: this.rent ? this.rent.v.health : 0, left: 0, t0: Game.time };
    Markers.add('seaplane-dest', D.x, D.z, 0x7fc8ff, 9, 3);
    HUD.toast(`Charter: two guests aboard for ${D.name}`);
    this.missionText();
  },
  missionText() {
    const C = this.charter; if (!C) return;
    const D = this.dest(C.leg);
    HUD.mission('Palm Key Air charter', `Two guests for ${D.name}: land on the water and taxi up to ${D.where} · ${fmtMoney(SEAPLANE.fare)}${C.rough ? ' · they\'re shaken: half the fare' : ''}`);
  },
  charterTick(dt) {
    const C = this.charter, R = this.rent;
    if (!R) { this.endCharter(); return; }
    const v = R.v;
    // (out of the plane and away from it: they've given up on you)
    if (Player.vehicle !== v) { C.left += dt; if (C.left > 45) { HUD.toast('Your charter guests got another ride'); this.endCharter(); } return; }
    C.left = 0;
    // a hard landing, or a real knock: they'll want half of it back
    if (!C.rough && ((v.touchT > C.t0 && v.touchVS > 3) || C.hp0 - v.health > 120)) {
      C.rough = true; this.missionText();
      HUD.say('Your guests', pick(['Is it meant to bounce like that?!', 'My drink went everywhere.', 'I think I left my stomach back there.']), 4);
    }
    const D = this.dest(C.leg), sp = Math.hypot(v.vx, v.vz);
    if (v.onGround && v.onWater && sp < 3 && d2(v.x, v.z, D.x, D.z) < 15 * 15) this.arrive();
  },
  arrive() {
    const C = this.charter, D = this.dest(C.leg), pay = Math.round(SEAPLANE.fare * (C.rough ? 0.5 : 1));
    Game.addCash(pay); Audio.cash && Audio.cash();
    const S = this.S(); S.charters++;
    HUD.big('Charter flown', `${D.name}: the guests are off${C.rough ? ', a bit green' : ', all smiles'} · +${fmtMoney(pay)}`, 'good');
    if (typeof Feed !== 'undefined' && Feed.post && S.charters === 1) Feed.post({ mine: true, text: 'Flew my first charter today ✈️🌴 landed on the water and everything', likes: 140 });
    Markers.remove('seaplane-dest'); this.charter = null; HUD.mission(null);
    // (another two waiting to go the other way, while the day's flights are on)
    if (this.open()) setTimeout(() => { if (this.rent && !this.charter && Game.state === 'play') this.startCharter(C.leg + 1); }, 2500);
  },
  endCharter() { if (!this.charter) return; this.charter = null; Markers.remove('seaplane-dest'); HUD.mission(null); },
  landed(v) {
    if (!v.touchWater) return;
    const S = this.S(); S.landings++;
    const soft = v.touchVS < 1.2;
    if (S.landings <= 3 || soft) HUD.toast(soft ? 'Greaser: a lovely soft water landing' : 'Water landing');
    if (typeof Live !== 'undefined' && Live.on && soft) { Live.say(pick(['butter landing', 'so smooth', 'pilot of the year']), null); Live.hype = Math.min(1.6, Live.hype + 0.15); }
  },
  blips() {
    const D = SEAPLANE.desk, out = [{ x: D.x, z: D.z, glyph: '✈', color: '#1aa8a0', small: true, name: 'Palm Key Air · self-fly', desc: `Hire the Bayhopper floatplane and fly her yourself (${fmtMoney(SEAPLANE.price)}, 7 am to 7 pm): charters to Palm Key while she's yours` }];
    if (this.charter) { const T = this.dest(this.charter.leg); out.push({ x: T.x, z: T.z, glyph: '', color: '#7fc8ff', target: true, name: `Charter: ${T.name}` }); }
    return out;
  },
};
