// ============================================================
// V69: a day at the beach. Sandline beach had its people (10k_beach.js); now there are things to do there yourself:
// lie out on a towel anywhere on the dry sand and watch the afternoon go by (the clock runs on while you're down),
// rent a jet ski from the hut near the east end and take it out on the bay, and (10zz_volley.js) a game of beach
// volleyball on the court by the middle of the beach.
// ============================================================
const BEACHDAY = {
  hut: { x: 606, z: BEACH_Z0 + 4.5 },          // the jet ski hut on the sand, its counter facing the water
  skis: [598, 604, 610],                         // where the rental jet skis sit in the shallows (x)
  skiZ: BEACH_Z0 + 27,                           // (deep enough to float: half a metre or so)
  open: [9, 19],                                 // the hut's hours
  price: 60, deposit: 200, rentFor: 240,         // dollars; how long a rental lasts (seconds)
};
const Beachday = {
  built: false, skis: [], rent: null, towel: null,
  init() {
    // the hut: a counter under a striped awning, a rack of life jackets, a sign board
    const H = BEACHDAY.hut, B = new PBRBuilder(), y0 = groundHeight(H.x, H.z);
    const wood = _c('#c8a878'), white = _c('#f2efe6'), red = _c('#d8263a'), blue = _c('#1f5fb8'), orange = _c('#ff7a3a'), rm = RM.paint;
    B.box(H.x - 2.2, H.x + 2.2, y0, y0 + 1.05, H.z - 0.5, H.z + 0.5, wood, rm);                 // the counter
    B.box(H.x - 2.3, H.x + 2.3, y0 + 1.05, y0 + 1.12, H.z - 0.6, H.z + 0.6, white, rm);
    B.box(H.x - 2.2, H.x + 2.2, y0, y0 + 2.6, H.z - 2.2, H.z - 2.0, wood, rm);                   // the back wall
    for (const sx of [-2.15, 2.15]) for (const sz of [-2.1, 0.45]) B.box(H.x + sx - 0.07, H.x + sx + 0.07, y0, y0 + 2.7, H.z + sz - 0.07, H.z + sz + 0.07, white, rm);
    for (let k = 0; k < 8; k++) B.box(H.x - 2.4 + k * 0.6, H.x - 1.8 + k * 0.6, y0 + 2.7, y0 + 2.82, H.z - 2.3, H.z + 0.9, k % 2 ? white : red, rm);   // the awning
    for (let k = 0; k < 4; k++) B.box(H.x - 1.8 + k * 0.5, H.x - 1.45 + k * 0.5, y0 + 1.3, y0 + 1.9, H.z - 1.95, H.z - 1.75, orange, rm);         // life jackets on the wall
    B.box(H.x - 1.6, H.x + 1.6, y0 + 2.9, y0 + 3.6, H.z - 0.1, H.z, blue, rm);                     // the sign board
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'beachday' }));
    m.castShadow = true; m.receiveShadow = true; scene.add(m);
    // the sign's words
    const c = document.createElement('canvas'); c.width = 512; c.height = 112;
    const g = c.getContext('2d'); g.fillStyle = '#1f5fb8'; g.fillRect(0, 0, 512, 112); g.fillStyle = '#f2efe6'; g.font = '700 54px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('JET SKI RENTALS', 256, 60);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.66), new THREE.MeshBasicMaterial({ map: tex }));
    sign.position.set(H.x, y0 + 3.25, H.z + 0.02); scene.add(sign);
    // (solid: in the collision grid too, built before this)
    for (const b of [{ x0: H.x - 2.2, x1: H.x + 2.2, z0: H.z - 0.5, z1: H.z + 0.5, h: y0 + 1.12, kind: 'solid' }, { x0: H.x - 2.2, x1: H.x + 2.2, z0: H.z - 2.2, z1: H.z - 2.0, h: y0 + 2.6, kind: 'solid' }]) { b.isBox = true; City.boxes.push(b); Grid.add(b, b.x0, b.z0, b.x1, b.z1); }
    // where the person renting them out stands (behind the counter) and where you stand to ask
    this.staffAt = { x: H.x, z: H.z - 1.1, h: 0 };
    this.askAt = { x: H.x, z: H.z + 1.2 };
  },
  isOpen() { const h = Time.hour; return h >= BEACHDAY.open[0] && h < BEACHDAY.open[1] && Weather.rain < 0.3; },
  // ---------- per frame ----------
  update(dt) {
    const H = BEACHDAY.hut, dd = d2(Player.x, Player.z, H.x, H.z);
    // the jet skis in the shallows and the one who rents them, there while you're near in the day
    if (!this.built && dd < 220 * 220 && this.isOpen()) this.build();
    else if (this.built && (dd > 280 * 280 || (!this.isOpen() && !this.rent && dd > 70 * 70))) this.unbuild();
    if (this.rent) this.rentTick(dt);
    // (fetched back once you're off it: at once at the hut, else when it's out of your sight)
    if (this.back && (this.back.t -= dt) <= 0) {
      const { v, home } = this.back;
      if (v.removed || v.dead) this.back = null;
      else if (!v.isPlayer && (d2(v.x, v.z, home.x, home.z) < 30 * 30 || !Traffic.visible(v.x, v.z, 0.2))) {
        this.back = null;
        v.x = home.x; v.z = home.z; v.h = 0; v.vx = v.vz = v.w = 0; v.locked = true; v.missionCar = true; v.parked = true;
      }
    }
    // lying out: the afternoon goes by
    if (Meals.seat && Meals.seat.kind === 'towel' && Acts.cur) {
      Time.addHours(dt * 0.12);
      Player.health = Math.min(100, Player.health + dt * 2);
      HUD.hint('sunbathe', 'Lying in the sun: the clock runs on while you\'re down. E to get up.');
    }
  },
  build() {
    this.built = true;
    this.skis = [];
    for (const x of BEACHDAY.skis) {
      const v = Vehicles.spawn('jetski', x, BEACHDAY.skiZ, 0, { parked: true });
      v.missionCar = true; v.alarm = false; v.locked = true; v.rental = true;
      this.skis.push(v);
    }
    const S = this.staffAt;
    this.staff = Peds.spawnAt(S.x, S.z, { state: 'stand', tag: 'beachday', noMind: true, h: S.h, look: beachLook(Math.random, Math.random() < 0.5) });
    this.staff.standH = S.h;
  },
  unbuild() {
    this.built = false;
    for (const v of this.skis) if (!v.removed && !v.isPlayer && v !== (this.rent && this.rent.v)) v.remove();
    this.skis = [];
    if (this.staff && !this.staff.removed) this.staff.remove();
    this.staff = null;
  },
  // at the counter
  atCounter() { const A = this.askAt; return !Player.vehicle && Player.state === 'foot' && d2(Player.x, Player.z, A.x, A.z) < 2.2 * 2.2; },
  prompt(key) {
    if (!this.atCounter()) return null;
    if (!this.isOpen() || !this.staff) return 'Jet ski rentals: open 9 till 7, fine weather only';
    if (this.rent) return `${key('E')} Hand the jet ski back`;
    return `${key('E')} Rent a jet ski · ${fmtMoney(BEACHDAY.price)} for ${Math.round(BEACHDAY.rentFor / 60)} minutes`;
  },
  interact() {
    if (!this.atCounter() || !this.isOpen() || !this.staff) return false;
    if (this.rent) { this.endRent(true); return true; }
    if (!Money.can(BEACHDAY.price)) { HUD.toast(`A jet ski is ${fmtMoney(BEACHDAY.price)}: you don't have it`); return true; }
    const v = this.skis.find(s => !s.removed && !s.dead && !s.isPlayer);
    if (!v) { HUD.toast('They\'re all out: try again in a bit'); return true; }
    Money.pay(BEACHDAY.price); Audio.cash();
    this.rent = { v, left: BEACHDAY.rentFor, over: 0, home: { x: v.x, z: v.z }, boardT: 0.45, out: false };
    v.locked = false; v.missionCar = false; v.parked = false; v.asleep = false;
    HUD.say('Rentals', pick(['She\'s all yours. Stay out past the swimmers and bring her back in one piece.', 'Life jacket\'s on the seat. Keep clear of the swimmers, have fun.', 'Four minutes. Don\'t go chasing the ferries.']), 4);
    // (a dip to black and you're on it, in the shallows: rentTick)
    Acts.fade(1);
    return true;
  },
  rentTick(dt) {
    const R = this.rent, v = R.v;
    if (v.removed || v.dead) { this.endRent(false, v.dead ? 'wrecked' : 'gone'); return; }
    if (R.boardT > 0) {
      R.boardT -= dt;
      if (R.boardT <= 0) { if (!Player.vehicle) { Game.enterVehicle(v); CameraRig.yaw = v.h + Math.PI; } Acts.fade(0); }
      return;
    }
    // (out past the hut's bit of water at least once: from then on, back in by the hut is bringing it back)
    if (!R.out && d2(v.x, v.z, R.home.x, R.home.z) > 25 * 25) R.out = true;
    R.left -= dt;
    if (R.left > 0) { if (Player.vehicle === v) HUD.timer(R.left); }
    else {
      // time's up: bring it back (or it's taken back, with the deposit)
      R.over += dt;
      if (!R.told) { R.told = true; HUD.toast('Your jet ski time\'s up: bring it back to the hut'); Audio.beep(false); }
      if (Player.vehicle === v) HUD.timer(Math.max(0, 90 - R.over));
      if (R.over > 90) { this.endRent(false, 'late'); return; }
    }
    // brought back: in by the hut, slow, or you've got off nearby
    const near = d2(v.x, v.z, R.home.x, R.home.z) < 14 * 14;
    if (near && v.speed < 2 && (R.out || R.left <= 0) && (Player.vehicle !== v || R.left <= 0)) this.endRent(true);
  },
  endRent(ok, why) {
    const R = this.rent;
    if (!R) return;
    this.rent = null;
    HUD.timer(null);
    const v = R.v;
    if (ok) HUD.toast('Jet ski back. Thanks, come again!', 'money');
    else if (why === 'wrecked') { Money.take(BEACHDAY.deposit); HUD.toast(`You wrecked the jet ski: ${fmtMoney(BEACHDAY.deposit)} for the damage`); }
    else { Money.take(BEACHDAY.deposit); HUD.toast(`Late with the jet ski: ${fmtMoney(BEACHDAY.deposit)} off your deposit. Leave it anywhere, they'll fetch it`); }
    if (v.removed || v.dead) return;
    // (handed back at the hut: you step off; late, out on the water: you keep riding it till you get off)
    if (Player.vehicle === v && ok) Game.exitVehicle(true);
    // back to its place in the shallows (someone from the hut swims it over)
    this.back = { v, home: R.home, t: ok ? 1.5 : 0 };
  },
  // ---------- lying out on the sand ----------
  // on the dry sand of Sandline beach, clear of the towers and the hut: a towel where you stand, facing the water
  onSand(x, z) { return x > -40 && x < JX0 - 26 && z > BEACH_Z0 + 1.2 && z < SHORE_Z - 1.6 && !(x > PIER.ap.x0 - 3 && x < PIER.ap.x1 + 3); },
  towelSeat(px, pz) {
    if (!this.onSand(px, pz) || Player.vehicle) return [];
    const H = BEACHDAY.hut;
    if (d2(px, pz, H.x, H.z) < 5 * 5 || BEACH_TOWERS.some(x => Math.abs(x - px) < 3.5 && pz < BEACH_Z0 + 9)) return [];
    if (typeof Volley !== 'undefined' && Volley.onCourt(px, pz)) return [];
    // (V76: not on the range's mats or at its hut, not by the zip line's deck, the drop zone's tent or the bungee tower)
    if (typeof GOLF !== 'undefined' && px > GOLF.x - 8 && px < GOLF.x + GOLF.mats * GOLF.gap + 1 && pz < GOLF.z + 2.5) return [];
    if (typeof ZIP !== 'undefined' && Math.abs(px - ZIP.x1 - 3) < 9) return [];
    if (typeof YOGA !== 'undefined' && Math.abs(px - YOGA.x) < 6.5 && pz < YOGA.z + 6.5) return [];
    if (typeof HORSE !== 'undefined' && Math.abs(px - HORSE.x) < 14 && pz < HORSE.z + 8) return [];
    if (typeof PARASAIL !== 'undefined' && Math.abs(px - PARASAIL.x - 1) < 4.5 && pz < PARASAIL.z + 3.5) return [];
    if (typeof WEDDING !== 'undefined' && Math.abs(px - WEDDING.x) < 6.5 && pz < WEDDING.z1 + 2) return [];
    if (typeof SKY !== 'undefined' && Math.abs(px - SKY.hut.x) < 5) return [];
    if (typeof BUNGEE !== 'undefined' && Math.abs(px - BUNGEE.x) < 8) return [];
    // (head up the beach, feet to the water, as everyone else on the sand: 10k_beach.js)
    return [{ x: px, z: pz, h: 0, y: groundHeight(px, pz) + 0.02, pose: 'tan', kind: 'towel' }];
  },
  // the towel under you while you lie there
  showTowel(s) {
    if (!this.towelMesh) { this.towelMesh = new THREE.Mesh(Beach.towelGeo, Beach.towelMats[0]); this.towelMesh.receiveShadow = true; scene.add(this.towelMesh); }
    const t = this.towelMesh;
    t.material = Beach.towelMats[Math.floor(Math.random() * Beach.towelMats.length)];
    t.position.set(s.x, s.y + 0.01, s.z); t.rotation.y = s.h; t.visible = true;
  },
  hideTowel() { if (this.towelMesh) this.towelMesh.visible = false; },
};
