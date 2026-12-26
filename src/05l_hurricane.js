// ============================================================
// V155: hurricane season. Now and then (or from Settings: "A hurricane, now") a hurricane comes in off the sea.
// The warning goes out on Flash and on your phone eight hours ahead: the sky streaks over with high cloud, the wind
// gets up, the swell builds. Then the outer bands, squalls of rain that come and go; then the core: a roaring wind
// and rain driven sideways, the palms bent over and thrashing, the sea white with spray and heaped up over the
// beach, fronds and rubbish flying down the streets (they hurt), cars pushed about, almost nobody out, lightning,
// the power going out across the city. Then the eye: the wind drops to nothing, the rain stops, a hole of sky
// overhead; then the back of it, the wind from the other way. Then it eases off and moves on, and the morning
// after there are fronds and branches all over the streets and the beach, a boat washed up on the sand, and the
// power comes back on district by district.
// ============================================================
const HURR = {
  names: ['Delphine', 'Marisol', 'Tobias', 'Corinne', 'Leopold', 'Ines', 'Rafferty', 'Odalys'],
  // (the timeline, in game hours from the warning)
  warn: 8, bands: 3, core: 2.2, eye: 0.6, core2: 1.8, ease: 3.5,
  surge: 0.62, outage: 9, after: 30, chance: 0.05,
};
WX.hurricane = { over: 1, rain: 1, storm: 0.7, wind: 2.2, p: 0, h: [99, 99] };
WX_NAMES.hurricane = 'Hurricane';
const Hurricane = {
  on: false, t: 0, name: '', k: 0, eye: 0, surge: 0, outage: 0, gust: 0, gustT: 0, dirA: 0, told: {}, debris: null, flying: [], after: 0, cat: 3,
  // (the whole thing, in order)
  get T() { const H = HURR; return { b: H.warn, c: H.warn + H.bands, e: H.warn + H.bands + H.core, c2: H.warn + H.bands + H.core + H.eye, x: H.warn + H.bands + H.core + H.eye + H.core2, end: H.warn + H.bands + H.core + H.eye + H.core2 + H.ease }; },
  init() {
    const S = Save.d.hurricane;
    if (S && S.on) { this.on = true; this.t = S.t; this.name = S.name; this.cat = S.cat || 3; this.dirA = S.dirA || 0; }
    this.after = (S && S.after) || 0;
    this.buildDebris();
    this.buildSurge();
  },
  start(o = {}) {
    if (this.on) return;
    const S = Save.d;
    S.hurriN = (S.hurriN || 0) + 1;
    this.on = true; this.t = o.at !== undefined ? o.at : 0; this.told = {};
    this.name = HURR.names[(S.hurriN - 1) % HURR.names.length]; this.cat = 2 + (Math.random() * 3 | 0);
    // (it comes in from the south-east, off the sea)
    this.dirA = rand(-0.5, 0.5) + Math.PI * 0.75;
    this.save();
    const hrs = Math.max(0, HURR.warn - this.t);
    this.alert(`Hurricane ${this.name} warning`, hrs > 1 ? `Category ${this.cat}, landfall expected in about ${Math.round(hrs)} hours. Secure your property and stay indoors once it arrives.` : `Category ${this.cat}, coming ashore now. Stay indoors.`);
    Feed.post({ by: 'cobaltbay.alerts', text: `⚠️ HURRICANE WARNING: ${this.name}, category ${this.cat}. Landfall ${hrs > 1 ? `in about ${Math.round(hrs)} hours` : 'imminent'}. Board up, stock up, stay off the beach.`, official: true });
  },
  save() { Save.d.hurricane = { on: this.on, t: this.t, name: this.name, cat: this.cat, dirA: this.dirA, after: this.after }; },
  alert(title, text) {
    HUD.say(title, text, 6);
    if (Audio.beep) { Audio.beep(true); setTimeout(() => Audio.beep(true), 260); }
  },
  phase() {
    if (!this.on) return this.after > 0 ? 'after' : 'none';
    const T = this.T, t = this.t;
    return t < T.b ? 'warning' : t < T.c ? 'bands' : t < T.e ? 'core' : t < T.c2 ? 'eye' : t < T.x ? 'core2' : 'ease';
  },
  // ---------- per frame ----------
  update(dt) {
    const gh = dt * Time.speed;
    // a live hurricane, now and then (not every season: a chance a day, through the day)
    if (!this.on && (Save.d.settings.weather || 'live') === 'live' && Math.random() < gh / 24 * HURR.chance && !storyBusy()) this.start();
    if (this.after > 0) {
      this.after = Math.max(0, this.after - gh);
      if (this.after === 0) this.clearDebris();
      else if (this.debrisAt && Math.hypot(Player.x - this.debrisAt.x, Player.z - this.debrisAt.z) > 110 && !Traffic.visible(this.debrisAt.x, this.debrisAt.z, 1)) this.scatterDebris();
    }
    // (the windows go dark with the power, and come back with it)
    if (Math.abs(this.outage - (this.outShown || 0)) > 0.03 && World.facadeLit) { this.outShown = this.outage; World.facadeLit(); }
    // (the power comes back over the hours after it's gone through)
    if (!this.on || this.k < 0.5) this.outage = Math.max(0, this.outage - gh / HURR.outage);
    if (!this.on) { this.k = 0; this.surgeTo(0, dt); this.flyTick(dt); return; }
    this.t += gh;
    const T = this.T, t = this.t, ph = this.phase();
    // how strong it is here now, 0 to 1
    let k;
    if (t < T.b) k = 0.18 * t / T.b;
    else if (t < T.c) { const f = (t - T.b) / HURR.bands; k = lerp(0.25, 0.7, f) * (0.75 + 0.25 * Math.sin(t * 9.0)); }
    else if (t < T.e) k = 1;
    else if (t < T.c2) k = 0.1;
    else if (t < T.x) k = 1;
    else k = lerp(0.65, 0, (t - T.x) / HURR.ease) * (0.8 + 0.2 * Math.sin(t * 7));
    this.k = damp(this.k, k, 0.8, dt);
    this.eye = damp(this.eye, ph === 'eye' ? 1 : 0, 0.7, dt);
    // the gusts: a roar that builds and lulls
    if ((this.gustT -= dt) <= 0) { this.gustT = rand(1.5, 5); this.gustTo = rand(0.55, 1.25); }
    this.gust = damp(this.gust, this.gustTo || 1, 1.2, dt);
    // the weather it makes: banded rain on the way in, a wall of it in the core, none in the eye
    const W = WX.hurricane, kk = this.k;
    W.over = ph === 'warning' ? 0.3 + 0.5 * (t / T.b) : ph === 'eye' ? 0.45 : Math.min(1, 0.6 + kk * 0.5);
    W.rain = ph === 'warning' ? 0 : ph === 'eye' ? 0 : ph === 'bands' || ph === 'ease' ? clamp(kk * 1.6 * (Math.sin(t * 5.3) > -0.2 ? 1 : 0.15), 0, 1) : 1;
    W.storm = kk > 0.6 ? 0.7 : 0;
    W.wind = 0.3 + kk * 2.0 * this.gust;
    if (Weather.kind !== 'hurricane' && (Save.d.settings.weather || 'live') === 'live') { Weather.kind = 'hurricane'; Weather.left = 99; }
    // the wind's direction: round from the east as it comes, from the west after the eye
    Weather.windA = this.dirA + (ph === 'core2' || ph === 'ease' ? Math.PI * 0.85 : 0);
    // the sea heaps up over the beach
    this.surgeTo(ph === 'warning' ? 0.15 * t / T.b : ph === 'eye' ? 0.85 : clamp(kk * 1.05, 0, 1), dt);
    // the power goes as the core comes over, and stays off a while
    if (kk > 0.85) this.outage = Math.min(1, this.outage + dt * 0.05);
    // the messages as it goes
    if (ph === 'bands' && !this.told.bands) { this.told.bands = true; Feed.post({ by: 'cobaltbay.alerts', text: `${this.name}'s outer bands are here. Get inside and stay there.`, official: true }); }
    if (ph === 'core' && !this.told.core) { this.told.core = true; this.alert(`Hurricane ${this.name}`, 'The eyewall is coming ashore. Shelter in place.'); Feed.post({ text: 'The windows are SCREAMING. Never heard anything like it' }); }
    if (ph === 'eye' && !this.told.eye) { this.told.eye = true; this.alert('The eye', 'It\'s calm: it isn\'t over. The other side of the eyewall is minutes away.'); Feed.post({ text: 'It just stopped. Blue sky straight up. Everybody stay inside, it\'s the eye' }); }
    if (ph === 'ease' && !this.told.ease) { this.told.ease = true; Feed.post({ by: 'cobaltbay.alerts', text: `${this.name} is moving inland and weakening. Stay off the roads: debris and downed lines everywhere.`, official: true }); }
    if (t >= T.end) this.end();
    else if ((this.saveT = (this.saveT || 0) - dt) <= 0) { this.saveT = 5; this.save(); }
    this.flyTick(dt);
    this.pushCars(dt);
  },
  end() {
    this.on = false; this.k = 0; this.after = HURR.after;
    Weather.kind = 'cloudy'; Weather.left = rand(2, 4);
    this.outage = 1;
    this.scatterDebris();
    this.alert(`${this.name} has passed`, 'Power is out across much of the city. Crews are working to restore it.');
    Feed.post({ text: `Trees down all over the place after ${this.name}. Everybody ok??` });
    this.save();
  },
  // (tests, and the setting: no hurricane)
  stop() { this.on = false; this.k = 0; this.after = 0; this.outage = 0; this.clearDebris(); Weather.force('clear'); this.save(); },
  // ---------- the wind on the cars ----------
  pushCars(dt) {
    const w = Weather.wind;
    if (w < 1.0) return;
    const wx = Math.cos(Weather.windA), wz = Math.sin(Weather.windA), F = (w - 0.9) * (w - 0.9) * 2.2;
    for (const v of Vehicles.list) {
      if (v.dead || v.asleep || v.t.air || !v.onGround || (v.t.boat && !v.t.airboat)) continue;
      if (Math.abs(v.x - Player.x) > 300 || Math.abs(v.z - Player.z) > 300) continue;
      // (side on to it, a light car feels it most)
      const side = Math.abs(wx * Math.cos(v.h) - wz * Math.sin(v.h)), a = F * (0.35 + 0.65 * side) * clamp(1600 / v.t.mass, 0.3, 2.5) * (World.indoor > 0.5 ? 0 : 1);
      v.vx += wx * a * dt; v.vz += wz * a * dt;
    }
  },
  // ---------- the surge: the sea heaped up over Sandline beach ----------
  buildSurge() {
    // (a strip of the sea's own water over the beach, raised at the shore and sloping down to the sea's level out at
    // sea, so there's no step where it meets the rest; under the sea while there's no surge)
    const x0 = -70, x1 = JX0, z0 = BEACH_Z0 - 4, z1 = BEACH_Z0 + 260, nzS = 14, g = new THREE.BufferGeometry(), P = [], I = [];
    for (let j = 0; j <= nzS; j++) for (const x of [x0, x1]) P.push(x, 0, lerp(z0, z1, j / nzS));
    for (let j = 0; j < nzS; j++) { const a = j * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    this.surgeMesh = new THREE.Mesh(g, Mats.water); this.surgeMesh.visible = false; this.surgeMesh.receiveShadow = true;
    this.surgeZ = [z0, z1]; scene.add(this.surgeMesh);
  },
  surgeTo(s, dt) {
    this.surge = damp(this.surge, s, 0.25, dt);
    if (this.surge < 0.002) this.surge = 0;
    SEA_LIFT = this.surge * HURR.surge;
    if (Atmos.U.uSurgeZ) Atmos.U.uSurgeZ.value = SEA_LIFT / (BEACH_DEPTH / (BEACH_Z1 - BEACH_Z0));
    if (Atmos.U.uSeaStorm) Atmos.U.uSeaStorm.value = clamp((Weather.wind - 0.8) / 1.4, 0, 1);
    if (!this.surgeMesh) return;
    this.surgeMesh.visible = SEA_LIFT > 0.01;
    if (!this.surgeMesh.visible) return;
    const p = this.surgeMesh.geometry.attributes.position, [z0, z1] = this.surgeZ;
    for (let k = 0; k < p.count; k++) p.setY(k, WATER_Y + seaLiftAt(p.getZ(k)) + 0.005);
    p.needsUpdate = true;
  },
  // ---------- things flying in the wind ----------
  buildDebris() {
    // a palm frond, a strip of roofing, a sign: flat cards tumbling down the street (and, after, lying all over it)
    const frond = new THREE.PlaneGeometry(0.55, 2.4, 1, 3); frond.rotateX(-Math.PI / 2);
    { const p = frond.attributes.position; for (let k = 0; k < p.count; k++) { const z = p.getZ(k); p.setY(k, 0.18 * (1 - (z / 1.2) ** 2)); p.setX(k, p.getX(k) * (0.4 + 0.6 * (1 - Math.abs(z) / 1.2))); } frond.computeVertexNormals(); }
    const m = new THREE.MeshStandardMaterial({ map: Tex.frond_dead, color: 0xd8c8a0, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
    const branch = new THREE.CylinderGeometry(0.05, 0.09, 2.6, 6); branch.rotateZ(Math.PI / 2);
    const sheet = new THREE.BoxGeometry(1.2, 0.02, 0.9);
    this.fly = { frond: new THREE.InstancedMesh(frond, m, 40), sheet: new THREE.InstancedMesh(sheet, new THREE.MeshStandardMaterial({ color: 0x8a8e90, metalness: 0.5, roughness: 0.5 }), 12) };
    this.down = { frond: new THREE.InstancedMesh(frond, m, 900), branch: new THREE.InstancedMesh(branch, new THREE.MeshStandardMaterial({ color: 0x5a4a38, roughness: 0.95 }), 320) };
    for (const M of [...Object.values(this.fly), ...Object.values(this.down)]) { M.count = 0; M.frustumCulled = false; M.castShadow = true; M.receiveShadow = true; scene.add(M); }
    if (this.after > 0) this.scatterDebris();
  },
  flyTick(dt) {
    const w = Weather.wind, F = this.fly;
    if (!F) return;
    const want = w > 1.1 && (World.indoor || 0) < 0.5 ? Math.round(clamp((w - 1.1) * 30, 0, 40)) : 0;
    const cx = camera.position.x, cz = camera.position.z, wx = Math.cos(Weather.windA), wz = Math.sin(Weather.windA), ws = w * 9 * this.gust;
    while (this.flying.length < want) {
      // (in upwind of you, low over the street)
      const side = rand(-45, 45), back = rand(30, 60), x = cx - wx * back - wz * side, z = cz - wz * back + wx * side;
      const kind = Math.random() < 0.82 ? 'frond' : 'sheet';
      this.flying.push({ kind, x, z, y: Math.max(0, groundHeight(x, z)) + rand(0.3, 4), vy: rand(-1, 2), r: [rand(0, TAU), rand(0, TAU), rand(0, TAU)], s: [rand(-4, 4), rand(-6, 6), rand(-4, 4)], t: 0, hit: false });
    }
    if (this.flying.length > want) this.flying.length = want;
    const cnt = { frond: 0, sheet: 0 }, P = Player;
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i];
      f.t += dt;
      const lift = Math.sin(f.t * 2.1 + f.r[0]) * 2.5;
      f.x += (wx * ws + Math.sin(f.t * 1.3) * 2) * dt; f.z += (wz * ws + Math.cos(f.t * 1.1) * 2) * dt;
      f.vy += (lift - 3) * dt; f.y += f.vy * dt;
      const gy = groundHeight(f.x, f.z);
      if (f.y < gy + 0.05) { f.y = gy + 0.05; f.vy = Math.abs(f.vy) * 0.5 + rand(0, 3); }
      if (f.y > gy + 9) f.vy -= 4 * dt;
      for (let a = 0; a < 3; a++) f.r[a] += f.s[a] * dt;
      // (it can hit you)
      if (!f.hit && !P.vehicle && P.state === 'foot' && Math.abs(f.x - P.x) < 0.8 && Math.abs(f.z - P.z) < 0.8 && f.y < P.y + 2 && f.y > P.y) { f.hit = true; P.hurt(f.kind === 'sheet' ? 18 : 6, 'debris'); if (P.knock && f.kind === 'sheet') P.knock(wx * 4, wz * 4, 1.2); FX.shake = Math.max(FX.shake, 0.25); }
      if (Math.hypot(f.x - cx, f.z - cz) > 80) { this.flying.splice(i, 1); continue; }
      setInst(F[f.kind], cnt[f.kind]++, f.x, f.y, f.z, f.r[1], 1, 1, 1, f.r[0], f.r[2]);
    }
    for (const k in F) { F[k].count = cnt[k]; F[k].instanceMatrix.needsUpdate = true; }
  },
  // the morning after: fronds and branches down all over the streets round you and on the sand, a boat up on the
  // beach. (The debris is laid round where you are, and laid again round where you've got to when you've moved on:
  // the same storm everywhere, the instances only where they can be seen.)
  scatterDebris() {
    const D = this.down;
    if (!D) return;
    const cx = Player.x, cz = Player.z, R = mulberry32(((Save.d.hurriN || 1) * 7919 + Math.round(cx / 200) * 31 + Math.round(cz / 200)) | 0);
    this.debrisAt = { x: cx, z: cz };
    let nf = 0, nb = 0;
    const NF = D.frond.instanceMatrix.count, NB = D.branch.instanceMatrix.count;
    const frond = (x, z) => { const y = groundHeight(x, z); if (y < -0.6 || nf >= NF) return; setInst(D.frond, nf++, x, y + 0.02, z, R() * TAU, 0.9 + R() * 0.3, 1, 0.9 + R() * 0.3, (R() - 0.5) * 0.2, (R() - 0.5) * 0.2); };
    const branch = (x, z) => { const y = groundHeight(x, z); if (y < -0.6 || nb >= NB) return; setInst(D.branch, nb++, x, y + 0.08, z, R() * TAU, 0.6 + R() * 0.8, 1, 1, 0, (R() - 0.5) * 0.3); };
    // under the trees near you, blown downwind of them
    const near = City.trees.filter(t => Math.abs(t.x - cx) < 150 && Math.abs(t.z - cz) < 150);
    for (let k = 0; k < 2600 && near.length && (nf < NF * 0.35 || nb < NB * 0.4); k++) {
      const t = near[Math.floor(R() * near.length)], d = R() * 10, a = this.dirA + (R() - 0.5) * 2.2, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
      if (!pointFree(x, z, 0.3)) continue;
      if (t.sp === 'fan' || t.sp === 'date' || t.sp === 'queen') frond(x, z); else branch(x, z);
    }
    // anywhere in the streets, blown along
    // (thickest round you: most within fifty metres, thinning out to a hundred and sixty)
    for (let k = 0; k < 2400 && (nf < NF * 0.9 || nb < NB); k++) {
      const a = R() * TAU, r = 160 * Math.pow(R(), 1.6), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (!pointFree(x, z, 0.3)) continue;
      if (R() < 0.6) frond(x, z); else branch(x, z);
    }
    // a wrack line of them along the top of the beach
    for (let k = 0; k < 400 && nf < NF; k++) { const x = -40 + R() * (JX0 - 60), z = BEACH_Z0 + 3 + R() * 10; if (Math.abs(x - cx) < 300) frond(x, z); }
    D.frond.count = nf; D.branch.count = nb;
    D.frond.instanceMatrix.needsUpdate = D.branch.instanceMatrix.needsUpdate = true;
    // a boat up on the sand, tipped over a little
    if (!this.beached) {
      const R2 = mulberry32((Save.d.hurriN || 1) * 77), x = 120 + R2() * 500, z = BEACH_Z0 + 6 + R2() * 8;
      const v = Vehicles.spawn('b_fisher', x, z, rand(0.8, 2.3), { parked: true });
      v.y = groundHeight(x, z) + 0.35; v.rollA = 0.22; v.pitchA = -0.05; v.missionCar = true; v.locked = true; v.beachedBy = this.name;
      Boat.sync(v, 0);
      this.beached = v;
    }
  },
  clearDebris() {
    const D = this.down;
    if (D) { D.frond.count = 0; D.branch.count = 0; }
    if (this.beached && !this.beached.removed && !this.beached.isPlayer) this.beached.remove();
    this.beached = null;
  },
};
// (V155) how far the sea's heaped up over the beach at z: all of it at the shore, easing off out to sea
let SEA_LIFT = 0;
function seaLiftAt(z) { return SEA_LIFT <= 0 ? 0 : SEA_LIFT * (1 - smooth01((z - BEACH_Z0 - 60) / 200)); }
