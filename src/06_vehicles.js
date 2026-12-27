// ============================================================
// Vehicles: detailed low-poly models, suspension, dents, doors, lights
// (driving forces live in carPhysics)
// ============================================================
// paint the way real traffic looks: mostly whites, greys, silvers and blacks, then a few colours
const PAINTS = ['#e9e9e6', '#f4f4f1', '#c6c9cd', '#a7abb0', '#6e737a', '#43474d', '#1c1e21', '#121315', '#1d2c4a', '#24344f', '#6b1a1d', '#8c1c1f', '#2f4a3a', '#5a5e3b', '#7b6a55', '#b8a07a', '#2d5c7a', '#c0c4c9', '#d9d6cf', '#0f1a2b'];
const CarModels = {};

const paintCache = {};
function paintMat(hexStr, matte) {
  const q = Save.d.settings.quality;
  const key = hexStr + q + (matte ? 'm' : '');
  if (!paintCache[key]) {
    // military paint is flat, not glossy
    if (matte) paintCache[key] = new THREE.MeshStandardMaterial({ color: C(hexStr), vertexColors: true, metalness: 0.12, roughness: 0.74, envMap: World.envMap, envMapIntensity: 0.55 });
    else paintCache[key] = q === 'high'
      ? new THREE.MeshPhysicalMaterial({ color: C(hexStr), vertexColors: true, metalness: 0.45, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, envMap: World.envMap, envMapIntensity: 1.0 })
      : new THREE.MeshStandardMaterial({ color: C(hexStr), vertexColors: true, metalness: 0.35, roughness: 0.38, envMap: World.envMap, envMapIntensity: 0.9 });
    // under the street lights at night
    addLampLight(paintCache[key], 0.55);
    // (dirt goes on it: 06g_dirt.js)
    paintCache[key].userData.carPaint = true;
  }
  return paintCache[key];
}

let vehicleUid = 1;
const _vm = new THREE.Matrix4();
class Vehicle {
  constructor(type, x, z, h, opts = {}) {
    this.id = vehicleUid++;
    this.type = type; this.t = VTYPES[type];
    const T = this.t;
    // physics state (see carPhysics)
    this.x = x; this.z = z; this.h = h; this.vx = 0; this.vz = 0; this.w = 0;
    this.throttle = 0; this.steer = 0; this.handbrake = false; this.boost = false;
    this.gear = 1; this.rpm = 850; this.shiftT = 0; this.axs = 0; this.ays = 0; this.onGround = true; this.inWater = 0;
    this.surfMu = 1; this.surfRoll = 0.012; this.surfBump = 0; this.surfT = 0; this.assist = false; this.tqMul = 1; this.dead = false;
    this.y = groundHeight(x, z); this.vy = 0; this.airTime = 0;
    // (V153: a boat starts afloat, not down on the bottom)
    if (this.t.boat) { const ws = Boat.water(x, z); if (ws > this.y) this.y = ws; }
    // (V65: spawned at a height, opts.y, it stands on the road deck there: 02v_highway.js)
    this.onDeck = false;
    if (opts.y !== undefined) { const dk = deckAt(x, z, opts.y); if (dk > this.y) { this.y = dk; this.onDeck = true; } }
    this.health = 1000; this.burn = 0;
    this.driver = null; this.ai = null; this.isPlayer = false; this.asleep = !!opts.parked; this.parked = !!opts.parked;
    this.lastHit = 0; this.lastDent = 0; this.siren = false; this.wheelSpin = 0; this.slip = 0; this.delta = 0;
    this.susp = { p: 0, pv: 0, r: 0, rv: 0, y: 0, yv: 0 };
    this.airPitch = 0; this.slope = 0;
    this.radius = Math.hypot(T.L, T.Wd) / 2 + 0.1;
    this.cr = T.Wd / 2;
    // collision circles down the length: three for a car, more for a long truck
    { const n = T.L / T.Wd > 3.1 ? Math.ceil(T.L / (T.Wd * 0.95)) + 1 : 3, e = T.L / 2 - T.Wd / 2; this.cOff = []; for (let i = 0; i < n; i++) this.cOff.push(lerp(e, -e, i / (n - 1))); }
    this.color = opts.color || pick(T.colors || PAINTS);
    this.tag = opts.tag || null;
    this.lastSkid = [null, null];
    this.doorT = 0; this.doorTarget = 0; this.doorGroup = null;
    this.lightState = { head: -1, drl: -1, brake: -1, ind: -1, rev: -1, sign: -1 };
    this.indicate = 0; // -1 left, 1 right
    this.drv = null; this.pax = null; this.paxLook = null; this.hideDriver = false; this.fullLock = false;
    const m = buildCarModel(type);
    this.model = m;
    // per-car geometry copies so dents and light colours are this car's own
    this.paintGeo = m.paint.clone(); this.trimGeo = m.trim.clone(); this.glassGeo = m.glass.clone(); this.litGeo = m.lit.clone();
    for (const g of [this.paintGeo, this.trimGeo, this.glassGeo, this.litGeo]) g.userData.orig = g.attributes.position.array.slice();
    this.group = new THREE.Group();
    this.body = new THREE.Group();
    this.body.position.z = T.mo;
    this.group.add(this.body);
    this.paintMesh = new THREE.Mesh(this.paintGeo, paintMat(this.color, T.mil));
    this.trimMesh = new THREE.Mesh(this.trimGeo, Mats.carTrim);
    this.glassMesh = new THREE.Mesh(this.glassGeo, Mats.carGlass);
    this.litMesh = new THREE.Mesh(this.litGeo, Mats.carLights);
    // shadows come from a coarse stand-in hull that draws nothing in the main pass
    this.shadowMesh = new THREE.Mesh(m.shadow, Mats.carShadow);
    this.shadowMesh.castShadow = true; Cascades.cap(this.shadowMesh, 'mid');
    this.body.add(this.paintMesh, this.trimMesh, this.glassMesh, this.litMesh, this.shadowMesh);
    // police lettering: decals that follow the paint (and its dents)
    if (m.decal) {
      this.decalGeo = m.decal.clone(); this.decalGeo.userData.orig = this.decalGeo.attributes.position.array.slice();
      this.decalMesh = new THREE.Mesh(this.decalGeo, Mats.carDecal);
      this.body.add(this.decalMesh);
    }
    this.beam = new THREE.Mesh(Vehicles.beamGeo, Mats.carBeam);
    this.beam.position.set(0, 0.06, T.mo + T.L / 2 + 6.4);
    this.beam.visible = false;
    this.group.add(this.beam);
    if (T.police) {
      this.barR = new THREE.MeshBasicMaterial({ color: 0x400000 });
      this.barB = new THREE.MeshBasicMaterial({ color: 0x000040 });
      for (const b of m.bars || []) Vehicles.addBar(this, b);
      this.policeUnit = true;
    } else if (T.ems) {
      // ambulances and fire engines: red and white
      this.barR = new THREE.MeshBasicMaterial({ color: 0x400000 });
      this.barB = new THREE.MeshBasicMaterial({ color: 0x303030 });
      for (const b of m.bars || []) Vehicles.addBar(this, b);
      this.emsUnit = true;
    }
    // a turret on its ring, the gun on its trunnions (tanks and the IFV)
    if (m.turret) {
      const tr = m.turret;
      this.turret = new THREE.Group(); this.turret.position.set(tr.pivot[0], tr.pivot[1], tr.pivot[2]);
      this.turretPaint = new THREE.Mesh(tr.paint, this.paintMesh.material); this.turretPaint.castShadow = true;
      const tt = new THREE.Mesh(tr.trim, Mats.carTrim); tt.castShadow = true;
      this.gunG = new THREE.Group(); this.gunG.position.set(tr.gunPivot[0], tr.gunPivot[1], tr.gunPivot[2]);
      this.gunBarrel = new THREE.Group();
      this.gunPaint = new THREE.Mesh(tr.gunPaint, this.paintMesh.material); const gt = new THREE.Mesh(tr.gunTrim, Mats.carTrim); gt.castShadow = true;
      this.gunBarrel.add(this.gunPaint, gt); this.gunG.add(this.gunBarrel);
      this.turret.add(this.turretPaint, tt, this.gunG);
      this.body.add(this.turret);
      this.turretYaw = 0; this.gunPitch = 0; this.recoil = 0; this.reloadT = 0;
    }
    // aircraft: rotors, retractable gear, flight state
    if (T.air) Aircraft.attach(this);
    // (V178: a bicycle's cranks)
    if (T.pedal) Bicycle.attach(this);
    // wheels: the model's own rim design on ordinary tyres (the tuning garages can change both)
    this.rimKind = m.rim; this.tireKind = 'std';
    this.wheelBase = Vehicles.tireSlotsK.std.alloc();
    this.rimBase = Vehicles.rimSlots[m.rim].alloc();
    // trucks with more than four wheels take a second block of slots
    this.wheelBase2 = m.wheels.length > 4 ? Vehicles.tireSlotsK.std.alloc() : -1;
    this.rimBase2 = m.wheels.length > 4 ? Vehicles.rimSlots[m.rim].alloc() : -1;
    // (V99: the artist-made model over the stand-in, 06z_realcar.js)
    if (T.real && typeof RealCar !== 'undefined') RealCar.attach(this);
    scene.add(this.group);
    Vehicles.list.push(this);
    this.updateLights(true);
    this.syncVisual(0);
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get fwd() { return this.vx * Math.sin(this.h) + this.vz * Math.cos(this.h); }
  get mass() { return this.t.mass; }
  get cx() { return this.x + Math.sin(this.h) * this.t.mo; }
  get cz() { return this.z + Math.cos(this.h) * this.t.mo; }
  // world point of a spot given in model space (x left, z forward)
  local(lx, lz) { const sh = Math.sin(this.h), ch = Math.cos(this.h), mz = lz + this.t.mo; return [this.x + lx * ch + mz * sh, this.z - lx * sh + mz * ch]; }

  step(dt) {
    if (this.asleep) return;
    // (a friend's car: where their game says it is, 10zx_coop.js)
    if (this.remote) return;
    const T = this.t;
    if (T.air) { Aircraft.step(this, T, dt); return; }
    if (T.boat) { Boat.step(this, T, dt); return; }
    this.surfT -= dt;
    if (this.surfT <= 0) {
      // (V65: up on a road deck it's the deck's asphalt, whatever the ground under it is)
      this.surfT = 0.15; const s = this.surf = this.onDeck ? SURF.road : surfaceAt(this.x, this.z);
      // shredded tyres: running on the rims, sliding and shaking
      const b = this.burst;
      // (all-terrain tyres bite on dirt, grass and sand)
      this.surfMu = s.mu * (b ? 0.6 : 1) * (s.mu > 0.9 ? Weather.gripK() : 1) * (this.tireKind === 'offroad' && s.mu < 0.9 ? 1.18 : 1) * (this.t.offroad && s.mu < 0.9 ? 1.34 : 1); this.surfRoll = s.roll + (b ? 0.045 : 0); this.surfBump = Math.max(s.bump, b ? 0.3 : 0);
      // (V208: a lifted truck on big tyres rolls through deep mud that bogs everything else down)
      if (s.mud && this.mods && this.mods.stance >= 4) this.surfRoll *= 0.4;
      if (b && this.speed > 4 && this.onGround) { const [wx, wz] = this.local(this.t.Wd / 2 - 0.2, this.t.L / 2 - 1); FX.sparks(wx, this.y + 0.1, wz, 2); }
    }
    const perks = this.isPlayer ? Save.d.perks : null;
    const boosting = !!(this.boost && perks && perks.turbo && Player.boostFuel > 0 && this.throttle > 0);
    const ups = this.isPlayer ? Save.d.ups : null;
    // (a badly beaten-up engine loses power: down to half as the car nears the end)
    this.tqMul = (ups ? [1, 1.08, 1.16, 1.25][ups.engine] : 1) * (boosting ? 1.45 : 1) * (this.health < 450 ? lerp(0.5, 1, this.health / 450) : 1) * (this.wear ? Wear.tq(this) : 1);
    if (this.t.pedal) this.tqMul = Bicycle.power(this);
    this.brakeMul = ups ? [1, 1.1, 1.2, 1.32][ups.brakes] : 1;
    this.assist = this.isPlayer;
    this.fullLock = !this.isPlayer;
    if (this.landK) this.landK = Math.max(0, this.landK - dt * 2.2);
    if (T.tracked) tankPhysics(this, T, dt); else carPhysics(this, T, dt);
    if (this.onDeck && this.onGround && this.slope && !T.tracked) this.gradePull(dt);
    this.collideStatic();
    this.followGround(dt);
    if (this.dead) { this.vx *= Math.exp(-1.2 * dt); this.vz *= Math.exp(-1.2 * dt); this.w *= Math.exp(-2 * dt); }
    if (!this.driver && !this.dead && this.speed < 0.05 && Math.abs(this.w) < 0.01 && this.onGround && this.doorT === 0 && this.doorTarget === 0) { this.vx = this.vz = this.w = 0; this.asleep = true; }
  }
  collideStatic() {
    const T = this.t, sh = Math.sin(this.h), ch = Math.cos(this.h);
    const st = Vehicles._st;
    for (let i = 0; i < this.cOff.length; i++) {
      const off = T.mo + this.cOff[i];
      st.x = this.x + sh * off; st.z = this.z + ch * off;
      const sp = this.speed;
      const hit = resolveCircle(st, this.cr, this.y, (c) => {
        if (sp < (c.kind === 'glass' ? 3.2 : 4.5) && !(c.kind === 'prop' && sp > 2)) return false;
        if (c.kind === 'lamp') { breakLamp(c.ref, this.vx, this.vz); this.vx *= 0.85; this.vz *= 0.85; FX.sparks(c.x, 1, c.z, 6); Audio.hit(0.5, c.x, c.z); this.dentAt(c.x, c.z, 0.25); return true; }
        if (c.kind === 'prop') { breakSmall(c.ref, this.vx, this.vz, 3 + sp * 0.15); this.vx *= 0.95; this.vz *= 0.95; Audio.hit(0.3, c.x, c.z); return true; }
        // a shop window: through it, in a shower of glass (it takes a bit of the speed off)
        if (c.kind === 'glass' && c.onBreak) { c.onBreak('car', this); this.vx *= 0.88; this.vz *= 0.88; this.dentAt(this.cx + Math.sin(this.h) * this.t.L * 0.45, this.cz + Math.cos(this.h) * this.t.L * 0.45, 0.12); return true; }
        return false;
      });
      if (!hit) continue;
      const pl = Math.hypot(st.px, st.pz);
      if (pl < 1e-6) continue;
      const nx = st.px / pl, nz = st.pz / pl;
      this.x += st.px; this.z += st.pz;
      const cpx = st.x - nx * this.cr, cpz = st.z - nz * this.cr;
      const rx = cpx - this.x, rz = cpz - this.z;
      const vcx = this.vx + this.w * rz, vcz = this.vz - this.w * rx;
      const vn = vcx * nx + vcz * nz;
      if (vn >= 0) continue;
      const rn = rz * nx - rx * nz;
      const k = 1 / T.mass + rn * rn / T.I;
      const j = -(1 + 0.18) * vn / k;
      this.vx += j * nx / T.mass; this.vz += j * nz / T.mass; this.w += rn * j / T.I;
      const tx = -nz, tz = nx, vt = vcx * tx + vcz * tz, rt = rz * tx - rx * tz;
      const jt = clamp(-vt / (1 / T.mass + rt * rt / T.I), -0.35 * j, 0.35 * j);
      this.vx += jt * tx / T.mass; this.vz += jt * tz / T.mass; this.w += rt * jt / T.I;
      this.w = clamp(this.w, -7, 7);
      if (-vn > 2.5) this.onImpact(-vn, cpx, cpz, null, nx, nz);
    }
  }
  // (V65) on a deck's ramp, gravity along the slope: going up it slows the car, coming down it gathers speed. A car
  // stopped on it with nothing on the pedals stays put, as it would on the brakes. Only on decks: the stunt ramps and
  // the beach drive exactly as they always have.
  gradePull(dt) {
    if (Math.abs(this.fwd) < 0.5 && !(this.gas > 0.05)) return;
    const a = GRAV * Math.sin(this.slope);   // (slope < 0 with the nose up: a pull back)
    this.vx += Math.sin(this.h) * a * dt; this.vz += Math.cos(this.h) * a * dt;
  }
  followGround(dt) {
    const T = this.t;
    // (V65: the ground is the street, or a road deck within a step of the wheels (02v_highway.js): a car on the
    // street under a viaduct never feels it, and one up on it never drops through)
    const g0 = groundHeight(this.x, this.z), dk = deckAt(this.x, this.z, this.y), gh = dk > g0 ? dk : g0;
    this.onDeck = dk > g0;
    if (this.onGround) {
      if (gh < this.y - 0.3) {
        this.onGround = false; this.airTime = 0;
        this.launch = { x: this.x, z: this.z, ramp: rampAt(this.x - Math.sin(this.h) * 3, this.z - Math.cos(this.h) * 3, 0.5) };
        this.airPitch = this.slope;
      } else {
        // kerbs and steps: the wheels hit the edge and the body jolts (harder the faster you take it)
        const step = gh - (this.lastGh === undefined ? gh : this.lastGh), sp = this.speed;
        if (Math.abs(step) > 0.06 && Math.abs(step) > sp * dt * 0.7 && sp > 2) {
          const k = Math.min(1.6, 0.4 + sp / 14);
          this.susp.yv += step * 9 * k; this.susp.pv += (this.fwd >= 0 ? -1 : 1) * Math.sign(step) * 0.5 * k; this.susp.rv += (Math.random() - 0.5) * 0.4 * k;
          if (step > 0.1 && sp > 9) { this.vx *= 0.985; this.vz *= 0.985; if (this.isPlayer) FX.shake = Math.max(FX.shake, Math.min(0.25, sp / 80)); }
          if (Math.abs(step) > 0.1 && sp > 4) Audio.hit(Math.min(0.5, 0.1 + sp / 60), this.x, this.z);
        }
        this.vy = damp(this.vy, (gh - this.y) / Math.max(dt, 1e-3), 30, dt);
        this.y = gh;
      }
    }
    this.lastGh = gh;
    if (!this.onGround) {
      // real gravity: a car off a ramp flies the arc it would in life
      this.airTime += dt;
      this.vy -= GRAV * dt;
      this.y += this.vy * dt;
      if (this.y <= gh) {
        const fall = -this.vy;
        this.y = gh; this.onGround = true;
        // the springs soak it up (and bottom out on a big one), the tyres skip for a moment
        this.susp.yv -= Math.min(fall, 14) * 0.12;
        this.susp.pv += this.airPitch * 2.4;
        this.landK = clamp((fall - 2) / 7, 0, 1);
        if (fall > 6.5 && this.isPlayer) { const [sx, sz] = this.local(0, 0); FX.sparks(sx, gh + 0.1, sz, Math.min(14, (fall - 6) * 3)); }
        if (fall > 8) { this.damage((fall - 8) * 12, null); FX.dust(this.x, gh, this.z, 10); Audio.hit(Math.min(1, fall / 15), this.x, this.z); if (this.isPlayer) FX.shake = Math.max(FX.shake, Math.min(0.6, fall / 30)); }
        else if (fall > 3) Audio.hit(fall / 25, this.x, this.z);
        this.vy = 0;
        if (this.isPlayer) Missions.onLanded(this);
      }
    }
    // slope under the car (ramps, beach; V65: and a deck's ramps, under each axle)
    if (this.onGround) {
      const sh = Math.sin(this.h), ch = Math.cos(this.h), zf = T.L / 2 - T.ohF, zr = -(T.L / 2 - T.ohR);
      const gf = groundAt(this.x + sh * (T.mo + zf), this.z + ch * (T.mo + zf), this.y), gr = groundAt(this.x + sh * (T.mo + zr), this.z + ch * (T.mo + zr), this.y);
      this.slope = damp(this.slope, -Math.atan2(gf - gr, zf - zr), 14, dt);
    }
    const ws = waterSurfaceAt(this.x, this.z);
    const depth = ws - gh;
    const wasWet = this.inWater > 0.1;
    this.inWater = depth > 0 ? depth : 0;
    if (this.inWater > 0.1 && this.speed > 3 && Math.random() < 0.5) FX.splash(this.x + rand(-1, 1), ws, this.z + rand(-1, 1), Math.min(2, this.speed / 10));
    if (this.inWater > 0.1 && !wasWet && this.speed > 6) FX.splash(this.x, ws, this.z, 3);
  }
  onImpact(impact, px, pz, other, nx, nz) {
    const now = performance.now();
    if (impact > 6 && now - this.lastHit > 120) {
      FX.sparks(px, this.y + 0.6, pz, Math.min(20, impact | 0));
      if (this.isPlayer || (other && other.isPlayer)) FX.shake = Math.max(FX.shake, Math.min(0.8, impact / 40));
    }
    if (now - this.lastHit > 160) Audio.hit(Math.min(1, impact / 22), px, pz);
    this.lastHit = now;
    const dmg = Math.max(0, impact - 4);
    const ram = this.isPlayer && other && other.ai && other.ai.mode === 'pursuit' ? [0.3, 0.4, 0.55, 0.75, 0.9, 1, 1][Police.heatLevel] : 1;
    // better drivers wreck their cars a little less
    const skill = this.isPlayer ? 1.1 - 0.3 * Skills.get('driving') / 100 : 1;
    this.damage(dmg * dmg * 0.75 * ram * skill * (other ? clamp(other.mass / this.mass, 0.6, 1.5) : 1), other);
    if (impact > 4.5) this.dentAt(px, pz, clamp((impact - 4) / 18, 0.05, 1), nx, nz);
    if (this.asleep) this.asleep = false;
    if (this.t.moto && impact > 9) Moto.crash(this, impact);
  }
  // push the bodywork in around a world-space contact point
  dentAt(px, pz, strength, nx, nz) {
    const now = performance.now();
    if (now - this.lastDent < 90) return;
    this.lastDent = now;
    const T = this.t, sh = Math.sin(this.h), ch = Math.cos(this.h);
    const dx = px - this.x, dz = pz - this.z;
    const lx = dx * ch - dz * sh, lz = dx * sh + dz * ch - T.mo;
    let dirx, dirz;
    if (nx !== undefined) { dirx = nx * ch - nz * sh; dirz = nx * sh + nz * ch; }
    else { const l = Math.hypot(lx, lz) || 1; dirx = -lx / l; dirz = -lz / l; }
    const R = 0.5 + strength * 0.9, depth = 0.04 + strength * 0.3, ly = 0.75;
    for (const geo of this.dentGeos()) {
      const pos = geo.attributes.position.array, orig = geo.userData.orig;
      let changed = false;
      for (let i = 0; i < pos.length; i += 3) {
        const ex = pos[i] - lx, ey = (pos[i + 1] - ly) * 0.9, ez = pos[i + 2] - lz;
        const dd = ex * ex + ey * ey + ez * ez;
        if (dd > R * R) continue;
        const f = 1 - Math.sqrt(dd) / R;
        const noise = 0.75 + ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 0.5;
        const push = depth * f * f * noise;
        let qx = pos[i] + dirx * push, qz = pos[i + 2] + dirz * push;
        const ox = qx - orig[i], oz = qz - orig[i + 2], ol = Math.hypot(ox, oz);
        if (ol > 0.4) { qx = orig[i] + ox / ol * 0.4; qz = orig[i + 2] + oz / ol * 0.4; }
        pos[i] = qx; pos[i + 2] = qz;
        if (pos[i + 1] > 1.0) pos[i + 1] = Math.max(orig[i + 1] - 0.18, pos[i + 1] - push * 0.25);
        changed = true;
      }
      if (changed) { geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); }
    }
  }
  dentGeos() {
    const a = this.decalGeo ? [this.paintGeo, this.trimGeo, this.glassGeo, this.litGeo, this.decalGeo] : [this.paintGeo, this.trimGeo, this.glassGeo, this.litGeo];
    // the body kit and the paintwork on top of the panels dent with them
    if (this.modGeos) for (const g of this.modGeos) if (g.userData.orig) a.push(g);
    return a;
  }
  damage(amount, src) {
    if (this.dead || amount <= 0) return;
    if (this.t.armor) amount *= this.t.armor;
    if (this.isPlayer) amount *= [1, 0.8, 0.65, 0.5][Save.d.ups.armor];
    if (this.missionTough) amount *= this.missionTough;
    if (this.mods && this.mods.armor) amount *= Mods.armorMul(this);
    this.health -= amount;
    if (this.ai && this.ai.onDamaged) this.ai.onDamaged(this, amount, src);
    if (this.health <= 0) { this.health = 0; this.burn = Math.max(this.burn, 0.01); }
  }
  explode() {
    if (this.dead) return;
    this.dead = true; this.health = 0; this.burn = 0;
    this.paintMesh.material = Mats.burnt; this.glassMesh.visible = false;
    if (this.turretPaint) { this.turretPaint.material = Mats.burnt; this.gunPaint.material = Mats.burnt; }
    if (this.decalMesh) this.decalMesh.visible = false;
    this.litMesh.visible = false; this.beam.visible = false;
    // the body kit burns with it; paintwork, plates and the glow are gone
    if (this.modGroup) this.modGroup.traverse(o => { if (o.isMesh) { if (o.renderOrder > 0 || o.material === this.modLitMat || (o.material && o.material.isMeshBasicMaterial)) o.visible = false; else o.material = Mats.burnt; } });
    if (this.modDoor) this.modDoor.visible = false;
    if (this.neonPlane) this.neonPlane.visible = false;
    this.vy = 6; this.onGround = false; this.asleep = false;
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; this.dentAt(this.cx + Math.sin(a) * 2, this.cz + Math.cos(a) * 2, 0.6); }
    FX.explosion(this.x, this.y + 0.8, this.z);
    Audio.explosion(this.x, this.z);
    Game.onExplosion(this);
    this.deadT = 0;
    // (the wreck goes on burning for a minute or two, unless the fire department gets there first)
    this.wreckFire = this.t.air || this.t.boat ? 0 : rand(70, 110);
  }
  updateFx(dt) {
    if (this.dead) {
      this.deadT += dt;
      const burning = this.wreckFire > 0;
      if (burning) this.wreckFire -= dt;
      if ((this.deadT < 12 || burning) && Math.random() < 0.3) FX.smoke(this.x, this.y + 1, this.z, 0.85, burning && this.deadT > 12 ? 0.8 : 1.0);
      if ((this.deadT < 4 && Math.random() < 0.5) || (burning && Math.random() < 0.35)) FX.fire(this.x + rand(-1, 1), this.y + 0.8, this.z + rand(-1, 1), this.deadT < 4 ? 1.4 : 1.0);
      return;
    }
    const skidding = this.onGround && this.speed > 3 && (this.slip > 3.2 || this.wheelspin);
    if (skidding) {
      for (let k = 0; k < 2; k++) {
        const [wx, wz] = this.local(k ? -(this.t.Wd / 2 - 0.14) : this.t.Wd / 2 - 0.14, -(this.t.L / 2 - this.t.ohR));
        const prev = this.lastSkid[k];
        if (prev) FX.skid(prev[0], prev[1], wx, wz, this.y);
        this.lastSkid[k] = [wx, wz];
        if ((this.isPlayer || Math.random() < 0.25) && Math.random() < (this.wheelspin ? 0.8 : 0.45)) FX.tire(wx, this.y, wz, this.smokeCol);
      }
    } else { this.lastSkid[0] = null; this.lastSkid[1] = null; }
    const [hx, hz] = this.local(0, this.t.L / 2 - 0.9);
    if (this.health < 380 && Math.random() < (this.health < 200 ? 0.35 : 0.18)) FX.smoke(hx, this.y + 1.0, hz, this.health < 200 ? 0.75 : 0.2, 0.7);
    if (this.health <= 160 && this.burn === 0) this.burn = 0.01;
    if (this.burn > 0) {
      this.burn += dt;
      if (Math.random() < 0.6) FX.fire(hx, this.y + 1.0, hz);
      if (this.burn > 5.5) this.explode();
    }
  }
  // ---------- people inside ----------
  setPassenger(look) { this.paxLook = look; }
  clearPassenger() { const l = this.paxLook; this.paxLook = null; this.paxDead = false; if (this.gunner && this.gunner.side < 0) this.gunner = null; if (this.pax) { Holster.drop(this.pax); Humans.release(this.pax.slot); this.pax = null; } return l; }
  // body shop: straighten every panel
  repair() {
    for (const geo of this.dentGeos()) { geo.attributes.position.array.set(geo.userData.orig); geo.attributes.position.needsUpdate = true; if (geo !== this.decalGeo) geo.computeVertexNormals(); }
    this.health = 1000; this.burn = 0; this.burst = false; this.surfT = 0;
  }
  // new paint: the police are looking for a different car
  respray() {
    const opts = (this.t.colors || PAINTS).filter(c => c !== this.color);
    this.color = opts.length ? pick(opts) : pick(PAINTS);
    // (fresh paint goes on a clean car)
    this.dirt = 0; this.mud = 0;
    // a tuned car keeps its finish and everything else, in the new colour
    if (this.mods) { this.mods.paint = this.color; Mods.apply(this, this.mods); return; }
    this.paintMesh.material = paintMat(this.color, this.t.mil);
    if (this.turretPaint) { this.turretPaint.material = this.paintMesh.material; this.gunPaint.material = this.paintMesh.material; }
  }
  // ---------- lights ----------
  setLightGroup(name, r, g, b) {
    const parts = this.model.lightParts[name];
    if (!parts) return;
    const col = this.litGeo.attributes.color;
    for (const [s, e] of parts) for (let i = s; i < e; i++) col.setXYZ(i, r, g, b);
    col.needsUpdate = true;
  }
  updateLights(force) {
    const n = Weather.lightsK(), L = this.lightState;
    const lit = !this.dead && (this.driver || this.ai);
    // the player's own car follows their headlight setting (auto, high beam, off)
    const pm = this.isPlayer ? (Player.lightMode || 0) : 0;
    const head = !lit || pm === 2 ? 0 : pm === 1 ? 2 : (n > 0.3 ? 2 : 1);
    const brake = this.dead ? 0 : (this.brakeIn > 0.1 && this.speed > 0.5) || (this.handbrake && this.driver) ? 2 : lit && n > 0.3 ? 1 : 0;
    const ind = this.hazard ? 2 : this.indicate;   // (2: the hazards, both sides)
    const blinkOn = ind !== 0 && (Game.time * 1.6) % 1 < 0.5 ? ind : 0;
    const rev = lit && this.gear === -1 && this.fwd < -0.2 ? 1 : 0;
    const sign = lit ? (n > 0.3 ? 2 : 1) : 0;
    // (xenon, yellow or ice-blue bulbs tint the headlights; smoked lenses darken the tail lights)
    const hc = this.headCol || [1, 0.97, 0.9], hm = this.headCol ? Math.max(...hc) : 1, tk = this.tailSmoke ? 0.55 : 1;
    if (force || L.head !== head) {
      L.head = head; const v = [0.2, 0.75, 2.6][head]; this.setLightGroup('head', v * hc[0], v * hc[1], v * hc[2]);
      if (this.modLitMat) this.modLitMat.color.setRGB(head ? 2.4 * hc[0] : 0.25, head ? 2.4 * hc[1] : 0.25, head ? 2.4 * hc[2] : 0.25);
    }
    if (force || L.drl !== (lit ? 1 : 0)) {
      L.drl = lit ? 1 : 0; const v = lit ? 2.2 : 0.42;
      if (this.headCol) this.setLightGroup('drl', v * hc[0] / hm, v * hc[1] / hm, v * hc[2] / hm); else this.setLightGroup('drl', v, v, v * 0.97);
    }
    if (force || L.brake !== brake) { L.brake = brake; const v = [this.tailSmoke ? 0.12 : 0.4, 1.1, 3.0][brake] * (brake ? tk : 1); this.setLightGroup('tail', v * 0.88, v * 0.08, v * 0.05); }
    if (force || L.ind !== blinkOn) {
      L.ind = blinkOn;
      const bl = blinkOn === -1 || blinkOn === 2, br = blinkOn === 1 || blinkOn === 2;
      this.setLightGroup('indL', bl ? 2.6 : 0.3, bl ? 1.4 : 0.16, bl ? 0.15 : 0.02);
      this.setLightGroup('indR', br ? 2.6 : 0.3, br ? 1.4 : 0.16, br ? 0.15 : 0.02);
    }
    if (force || L.rev !== rev) { L.rev = rev; const v = rev ? 2.4 : 0.22; this.setLightGroup('rev', v, v, v); }
    if (this.t.taxi && (force || L.sign !== sign)) { L.sign = sign; const v = [0.5, 1.0, 2.2][sign]; this.setLightGroup('sign', v, v * 0.9, v * 0.6); }
    if (this.real) RealCar.lights(this, force);
  }
  // ---------- driver's door ----------
  openDoor(open) {
    this.doorTarget = open ? 1 : 0;
    this.doorCloseT = 0;
    if (open && !this.doorGroup) this.buildDoor();
    this.asleep = false;
  }
  // swing the door shut after a moment (game time)
  closeDoorIn(t) { this.doorCloseT = t; this.asleep = false; }
  buildDoor() {
    const m = this.model, d = m.door;
    const g = new THREE.Group();
    g.position.set(d.x, 0, d.za);
    // (the artist-made car: an empty hinge whose swing its own door copies, 06z_realcar.js)
    if (this.real) { this.body.add(g); this.doorGroup = g; return; }
    // copy the door's faces (the tail of each index buffer) into their own mesh, and stop drawing them on the body
    const part = (geo, start, mat) => {
      const idx = geo.index, end = idx.count;
      if (end <= start) return;
      const P = geo.attributes.position.array, N = geo.attributes.normal.array, Cc = geo.attributes.color.array, Ar = geo.attributes.aArch ? geo.attributes.aArch.array : null;
      const map = new Map(), pos = [], nor = [], col = [], arch = [], ind = [];
      for (let k = start; k < end; k++) {
        const vi = idx.getX(k);
        let ni = map.get(vi);
        if (ni === undefined) { ni = pos.length / 3; map.set(vi, ni); pos.push(P[vi * 3] - d.x, P[vi * 3 + 1], P[vi * 3 + 2] - d.za); nor.push(N[vi * 3], N[vi * 3 + 1], N[vi * 3 + 2]); col.push(Cc[vi * 3], Cc[vi * 3 + 1], Cc[vi * 3 + 2]); arch.push(Ar ? Ar[vi] : 0); }
        ind.push(ni);
      }
      const ng = new THREE.BufferGeometry();
      ng.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      ng.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      ng.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      ng.setAttribute('aArch', new THREE.Float32BufferAttribute(arch, 1));
      ng.setIndex(ind);
      geo.setDrawRange(0, start);
      const mesh = new THREE.Mesh(ng, mat); mesh.castShadow = mat !== Mats.carGlass;
      if (mat === Mats.carGlass && this.glassOut) mesh.visible = false;
      g.add(mesh);
    };
    part(this.paintGeo, m.doorStart.paint, this.paintMesh.material);
    part(this.trimGeo, m.doorStart.trim, Mats.carTrim);
    part(this.glassGeo, m.doorStart.glass, Mats.carGlass);
    // stripes and numbers painted across the door swing with it
    if (this.modDoor) { if (this.modDoor.parent) this.modDoor.parent.remove(this.modDoor); this.modDoor.position.set(-d.x, 0, -d.za); g.add(this.modDoor); }
    this.body.add(g);
    this.doorGroup = g;
  }
  removeDoor() {
    if (!this.doorGroup) return;
    if (this.modDoor && this.modDoor.parent === this.doorGroup) { this.doorGroup.remove(this.modDoor); this.modDoor.position.set(0, 0, 0); if (this.modGroup) this.modGroup.add(this.modDoor); }
    this.body.remove(this.doorGroup);
    for (const c of this.doorGroup.children) if (c.geometry) c.geometry.dispose();
    this.doorGroup = null;
    for (const geo of [this.paintGeo, this.trimGeo, this.glassGeo]) geo.setDrawRange(0, Infinity);
  }
  updateDoor(dt) {
    if (this.doorCloseT > 0) { this.doorCloseT -= dt; if (this.doorCloseT <= 0) { this.doorCloseT = 0; this.doorTarget = 0; } }
    if (this.doorT === this.doorTarget) { if (this.doorT === 0 && this.doorGroup) this.removeDoor(); return; }
    const sp = this.doorTarget > this.doorT ? 3.2 : 4.2;
    this.doorT = this.doorTarget > this.doorT ? Math.min(this.doorTarget, this.doorT + sp * dt) : Math.max(this.doorTarget, this.doorT - sp * dt);
    if (this.doorGroup) this.doorGroup.rotation.y = -smooth01(this.doorT) * 1.1;
    if (this.doorT === 0 && this.doorTarget === 0) { this.removeDoor(); Audio.door(false, this.x, this.z); }
  }
  // ---------- visuals ----------
  // distant cars swap to the type's plain shared body (dents and the open door only matter up close)
  updateLod(dt) {
    this.lodT = (this.lodT || 0) - dt;
    if (this.lodT > 0) return;
    this.lodT = 0.25 + Math.random() * 0.1;
    const far = this.model.hiQ && CarModels[this.type + '@far'];
    const d2c = (this.x - camera.position.x) ** 2 + (this.z - camera.position.z) ** 2;
    const want = !!far && !this.isPlayer && this.doorT === 0 && (this.lod ? d2c > 52 * 52 : d2c > 64 * 64);
    if (want === !!this.lod) return;
    this.lod = want;
    this.paintMesh.geometry = want ? far.paint : this.paintGeo;
    this.trimMesh.geometry = want ? far.trim : this.trimGeo;
    this.glassMesh.geometry = want ? far.glass : this.glassGeo;
    if (this.modGroup) this.modGroup.visible = !want;
  }
  syncVisual(dt) {
    const T = this.t, s = this.susp;
    const d = Math.min(dt || 0, 0.05);
    if (T.air) { Aircraft.sync(this, d); if (d > 0) this.updateDoor(d); return; }
    if (T.boat) { Boat.sync(this, d); if (d > 0) { this.updateLights(false); this.updateDoor(d); } return; }
    this.updateLod(d);
    if (this.real) RealCar.sync(this);
    // a parked car that hasn't moved since it was last placed: nothing to redo but its lights and doors (and a
    // full pass every eighth frame, for anything else that may have changed on it)
    if (this.asleep && d > 0 && this._syX === this.x && this._syZ === this.z && this._syY === this.y && this._syH === this.h && ((Vehicles.frameN + this.id) & 7) !== 0 &&
      !this.turret && !this.policeUnit && !this.emsUnit && !this.hydro && !T.moto && Math.abs(s.pv) + Math.abs(s.rv) + Math.abs(s.yv) < 0.002) {
      this.updateLights(false); this.updateDoor(d);
      return;
    }
    this._syX = this.x; this._syZ = this.z; this._syY = this.y; this._syH = this.h;
    if (d > 0) {
      // body pitch & roll on springs driven by acceleration
      // (taller, top-heavy cars dive, squat and lean more)
      const hk = clamp(T.hcg / 0.52, 0.8, 1.6), pT = clamp(-this.axs * 0.011 * hk, -0.09, 0.09), rT = clamp(-this.ays * 0.0095 * hk, -0.11, 0.11);
      s.pv += (140 * (pT - s.p) - 15 * s.pv) * d; s.p += s.pv * d;
      s.rv += (140 * (rT - s.r) - 15 * s.rv) * d; s.r += s.rv * d;
      s.yv += (220 * (0 - s.y) - 20 * s.yv) * d; s.y += s.yv * d;
      if (this.onGround && this.surfBump > 0 && this.speed > 2) { s.yv += (Math.random() - 0.5) * this.surfBump * this.speed * 0.012; s.rv += (Math.random() - 0.5) * this.surfBump * 0.06; }
      if (!this.onGround) this.airPitch = damp(this.airPitch, clamp(-Math.atan2(this.vy, Math.max(Math.abs(this.fwd), 6)) * 0.7, -0.6, 0.6), 1.5, d);
      else this.airPitch = damp(this.airPitch, 0, 6, d);
    }
    const g = this.group;
    // (V220: a hop in the hop pit: the nose up off the ground, pivoting on the back wheels: 10zzzs_lowride.js)
    g.position.set(this.x, this.y + (this.hopY || 0), this.z);
    if (T.moto) Moto.sync(this, d);
    g.rotation.set((this.onGround ? this.slope : this.airPitch) - (this.hopP || 0), this.h, T.moto ? this.lean : 0, 'YXZ');
    // (ride height from the springs or a lift kit, and the hydraulics' rams)
    const hy = this.hydro;
    const sg = this.wear && this.wear.sag ? Wear.sag(this) : null;
    this.body.position.y = s.y + (this.onGround ? 0 : 0.06) + (this.stanceY || 0) + (hy ? hy.y : 0) + (sg ? sg[0] : 0);
    this.body.rotation.set((T.moto ? s.p * 0.4 : s.p) + (hy ? hy.p : 0) + (sg ? sg[1] : 0), 0, (T.moto ? 0 : s.r) + (hy ? hy.r : 0) + (sg ? sg[2] : 0));
    if (this.turret) {
      this.turret.rotation.y = this.turretYaw; this.gunG.rotation.x = -this.gunPitch;
      this.recoil = Math.max(0, this.recoil - d * 1.6); this.gunBarrel.position.z = -this.recoil;
    }
    g.updateMatrixWorld();
    this.wheelSpin += (this.fwd / T.wr) * d * (this.handbrake && this.onGround ? 0 : 1) + (this.wheelspin ? 30 * d : 0);
    Vehicles.writeWheels(this);
    const night = Weather.lightsK() > 0.25 && (this.driver || this.ai) && !this.dead;
    this.beam.visible = !!night;
    if (this.policeUnit && this.barR) {
      // red then blue, each a quick double flash
      const on = this.siren && !this.dead, t = Game.time + (this.id % 7) * 0.13;
      const half = (t * 1.6) % 1 < 0.5, burst = Math.floor(t * 13) % 3 !== 2;
      this.barR.color.setRGB(on && half && burst ? 3.2 : 0.22, 0.02, 0.02);
      this.barB.color.setRGB(0.02, 0.05, on && !half && burst ? 3.4 : 0.22);
    } else if (this.emsUnit && this.barR) {
      // red and white, alternating (still flashing while they work at the scene)
      const on = (this.siren || this.lightsOn) && !this.dead, t = Game.time + (this.id % 7) * 0.11;
      const half = (t * 1.9) % 1 < 0.5, burst = Math.floor(t * 11) % 3 !== 2;
      this.barR.color.setRGB(on && half && burst ? 3.3 : 0.22, 0.02, 0.02);
      const w = on && !half && burst ? 3 : 0.2;
      this.barB.color.setRGB(w, w, w * 0.95);
    }
    if (d > 0) { this.updateLights(false); this.updateDoor(d); }
  }
  remove() {
    scene.remove(this.group);
    if (this.t.moto) Moto.remove(this);
    const ts = Vehicles.tireSlotsK[this.tireKind || 'std'], rs = Vehicles.rimSlots[this.rimKind || this.model.rim];
    ts.release(this.wheelBase); rs.release(this.rimBase);
    if (this.wheelBase2 >= 0) ts.release(this.wheelBase2);
    if (this.rimBase2 >= 0) rs.release(this.rimBase2);
    if (this.modGroup || this.neonPlane) Mods.clearParts(this);
    for (const geo of this.dentGeos()) geo.dispose();
    if (this.doorGroup) for (const c of this.doorGroup.children) if (c.geometry) c.geometry.dispose();
    if (this.drv) { Holster.drop(this.drv); Humans.release(this.drv.slot); this.drv = null; }
    if (this.pax) { Holster.drop(this.pax); Humans.release(this.pax.slot); this.pax = null; }
    const i = Vehicles.list.indexOf(this);
    if (i >= 0) Vehicles.list.splice(i, 1);
    this.removed = true;
  }
}

// the rim designs: the factory ones every car on the road wears, and the tuning garages' own
const RIM_STOCK = ['sport', 'lux', 'steel', 'turbine'];
const RIM_KINDS = [...RIM_STOCK, 'mesh', 'split', 'mono', 'dish', 'wire', 'aero', 'beadlock', 'slot', 'blade', 'star'];
// instanced wheel slots, four per car; a mesh only draws up to its highest slot in use (unused instances still cost vertex work)
class WheelSlots {
  constructor(mesh, max) { this.mesh = mesh; this.free = []; this.used = new Set(); this.hi = 0; for (let i = max / 4 - 1; i >= 0; i--) this.free.push(i * 4); mesh.count = 0; mesh.visible = false; }
  alloc() {
    if (!this.free.length) return -1;
    this.free.sort((a, b) => b - a);
    const base = this.free.pop();
    this.used.add(base);
    if (base + 4 > this.hi) { this.hi = base + 4; this.mesh.count = this.hi; }
    this.mesh.visible = this.hi > 0;
    return base;
  }
  release(base) {
    if (base < 0) return;
    for (let i = 0; i < 4; i++) setInst(this.mesh, base + i, 0, -200, 0, 0, 0.001, 0.001, 0.001);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.free.push(base); this.used.delete(base);
    if (base + 4 >= this.hi) { let hi = 0; for (const b of this.used) hi = Math.max(hi, b + 4); this.hi = hi; this.mesh.count = hi; }
    // (a design nobody is wearing costs nothing to draw)
    this.mesh.visible = this.hi > 0;
  }
}
const Vehicles = {
  list: [], maxWheels: 960, halfRate: true, _st: { x: 0, z: 0, px: 0, pz: 0, hit: null },
  init() {
    Mats.carTrim = addLampLight(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.6, envMap: World.envMap, envMapIntensity: 0.5 }), 0.55);
    // tinted glass: see-through when you look straight in, mirror-like at shallow angles
    Mats.carGlass = new THREE.MeshStandardMaterial({ color: 0x1a2630, vertexColors: true, metalness: 0.1, roughness: 0.04, envMap: World.envMap, envMapIntensity: 1.6, transparent: true, opacity: 0.6 });
    Mats.carGlass.onBeforeCompile = sh => {
      // (only red is the glass's tint: green and blue carry the windscreen's shape for the dirt, 06g_dirt.js)
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.r;').replace('#include <opaque_fragment>', 'float fres = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.2);\n diffuseColor.a = mix(0.5 + (1.0 - vColor.r) * 0.5, 0.97, fres);\n#include <opaque_fragment>');
    };
    // lamp lenses: glossy clear covers (they reflect the sky) over a glow set per vertex by the light state
    Mats.carLights = new THREE.MeshStandardMaterial({ color: 0x000000, vertexColors: true, metalness: 0, roughness: 0.1, envMap: World.envMap, envMapIntensity: 1.3 });
    // (V98) a lamp that's off is a lens catching the light (clear over a silver reflector, red or amber glass), not a
    // glow: it's lit by the sun and goes dark in shadow; only a lamp that's on gives off light of its own
    Mats.carLights.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n float cbLv = max(max(vColor.r, vColor.g), vColor.b);\n diffuseColor.rgb = vColor.rgb / max(cbLv, 1e-3) * 0.24;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * smoothstep(0.3, 0.7, cbLv);');
    };
    Mats.carBeam = new THREE.MeshBasicMaterial({ map: Tex.beam, color: 0xfff0d0, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    Mats.burnt = new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.95 });
    Mats.carShadow = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.beamGeo = new THREE.PlaneGeometry(6, 12).rotateX(-Math.PI / 2);
    this.barGeos = {};
    Mats.carDecal = new THREE.MeshStandardMaterial({ map: makeLiveryAtlas(), alphaTest: 0.45, metalness: 0.1, roughness: 0.32, envMap: World.envMap, envMapIntensity: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // tyres: rounded sidewalls and a flat tread (a lathe turned to spin about x); the tuning garages add low-profile
    // tyres, whitewalls and chunky all-terrains, each its own instanced mesh
    const hiQ = Save.d.settings.quality === 'high';
    const tireMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, side: THREE.DoubleSide });
    this.tireMeshes = {};
    for (const kind of ['std', 'low', 'white', 'offroad']) this.tireMeshes[kind] = new THREE.InstancedMesh(this.buildTire(kind, hiQ), tireMat, kind === 'std' ? this.maxWheels : 64);
    this.tires = this.tireMeshes.std;
    // rims: one instanced mesh per design, the face points to +x; right-hand wheels are turned around (the factory
    // designs for every car on the road, the garages' own for a few tuned ones)
    const rimMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.26, envMap: World.envMap, envMapIntensity: 1.2, side: THREE.DoubleSide });
    Mats.rim = rimMat;
    this.rimMeshes = {};
    for (const kind of RIM_KINDS) this.rimMeshes[kind] = new THREE.InstancedMesh(this.buildRim(kind, hiQ), rimMat, RIM_STOCK.includes(kind) ? this.maxWheels : 64);
    for (const m of [...Object.values(this.tireMeshes), ...Object.values(this.rimMeshes)]) {
      m.frustumCulled = false; m.castShadow = Object.values(this.tireMeshes).includes(m);  // the rims sit inside the tyres' shadow
      if (m.castShadow) Cascades.cap(m, 'near');
      for (let i = 0; i < m.instanceMatrix.count; i++) setInst(m, i, 0, -200, 0, 0, 0.001, 0.001, 0.001);
      scene.add(m);
    }
    for (const m of Object.values(this.rimMeshes)) for (let i = 0; i < m.instanceMatrix.count; i++) m.setColorAt(i, _col.setHex(0xb8bcc2));
    // each design's rims (and each kind of tyre) get their own slots, so a mesh only draws the wheels that wear it
    this.tireSlotsK = {};
    for (const k in this.tireMeshes) this.tireSlotsK[k] = new WheelSlots(this.tireMeshes[k], this.tireMeshes[k].instanceMatrix.count);
    this.tireSlots = this.tireSlotsK.std;
    this.rimSlots = {};
    for (const k in this.rimMeshes) this.rimSlots[k] = new WheelSlots(this.rimMeshes[k], this.rimMeshes[k].instanceMatrix.count);
    // (every body is built at the boot, so a new model never stalls a frame mid-game: 14_main.js, a few at a time)
    this.spot = new THREE.SpotLight(0xfff1d6, 0, 70, 0.55, 0.6, 1.2);
    this.spot.target = new THREE.Object3D();
    scene.add(this.spot, this.spot.target);
  },
  // tyres (unit radius, width 1 across x): ordinary, low profile, whitewall and all-terrain
  buildTire(kind, hiQ) {
    const seg = hiQ ? 28 : 18;
    const prof = kind === 'low' ? [[0.76, -0.44], [0.84, -0.49], [0.93, -0.49], [0.985, -0.42], [1.0, -0.3], [1.0, 0.3], [0.985, 0.42], [0.93, 0.49], [0.84, 0.49], [0.76, 0.44]]
      : kind === 'white' ? [[0.6, -0.44], [0.655, -0.47], [0.665, -0.475], [0.785, -0.5], [0.795, -0.5], [0.92, -0.49], [0.985, -0.42], [1.0, -0.3], [1.0, 0.3], [0.985, 0.42], [0.92, 0.49], [0.795, 0.5], [0.785, 0.5], [0.665, 0.475], [0.655, 0.47], [0.6, 0.44]]
      : [[0.6, -0.44], [0.78, -0.5], [0.92, -0.49], [0.985, -0.42], [1.0, -0.3], [1.0, 0.3], [0.985, 0.42], [0.92, 0.49], [0.78, 0.5], [0.6, 0.44]];
    const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg).rotateZ(-Math.PI / 2);
    const pos = g.attributes.position, cols = new Float32Array(pos.count * 3), rub = C(0x19191a), wh = C(0xe8e6e0);
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getY(i), pos.getZ(i)), c = kind === 'white' && r > 0.66 && r < 0.79 && Math.abs(pos.getX(i)) > 0.4 ? wh : rub;
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    if (kind !== 'offroad') return g;
    // all-terrain: blocks of tread round the crown and lugs on the shoulders
    const base = g.toNonIndexed(), parts = [base];
    const n = hiQ ? 26 : 20;
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU, off = k % 2 ? 0.08 : -0.08;
      for (const [x0, x1, r0, r1] of [[-0.44 + off, -0.06 + off, 0.99, 1.07], [0.06 + off, 0.44 + off, 0.99, 1.07], [-0.5, -0.4, 0.86, 1.03], [0.4, 0.5, 0.86, 1.03]]) {
        const b = new THREE.BoxGeometry(x1 - x0, r1 - r0, 0.15).toNonIndexed();
        b.translate((x0 + x1) / 2, (r0 + r1) / 2, 0); b.rotateX(a);
        const bc = new Float32Array(b.attributes.position.count * 3);
        for (let i = 0; i < bc.length; i += 3) { bc[i] = rub.r; bc[i + 1] = rub.g; bc[i + 2] = rub.b; }
        b.setAttribute('color', new THREE.BufferAttribute(bc, 3)); b.deleteAttribute('uv');
        parts.push(b);
      }
    }
    base.deleteAttribute('uv');
    const cat = name => { const arrs = parts.map(p => p.attributes[name].array), out = new Float32Array(arrs.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out; };
    const m = new THREE.BufferGeometry();
    m.setAttribute('position', new THREE.BufferAttribute(cat('position'), 3));
    m.setAttribute('normal', new THREE.BufferAttribute(cat('normal'), 3));
    m.setAttribute('color', new THREE.BufferAttribute(cat('color'), 3));
    m.computeBoundingSphere();
    return m;
  },
  // swap a car's rims and tyres for another design (new instance slots; the old ones go back)
  setWheelKinds(v, rim, tyre) {
    if (!this.rimSlots[rim]) rim = v.model.rim;
    if (!this.tireSlotsK[tyre]) tyre = 'std';
    if (v.rimKind !== rim) {
      const nb = this.rimSlots[rim].alloc();
      if (nb >= 0) { this.rimSlots[v.rimKind].release(v.rimBase); v.rimBase = nb; v.rimKind = rim; }
    }
    if (v.tireKind !== tyre) {
      const nb = this.tireSlotsK[tyre].alloc();
      if (nb >= 0) { this.tireSlotsK[v.tireKind].release(v.wheelBase); v.wheelBase = nb; v.tireKind = tyre; }
    }
    v.rimSet = false;
  },
  // alloy wheels: barrel, polished lip, brake disc, hub and the spokes of each design (unit radius, about x)
  buildRim(kind, hiQ) {
    const gb = new GeoBuilder();
    const face = C(0xffffff), dark = C(0x26272a), mid = C(0x9a9ea4), disc = C(0x5e6166), nut = C(0x3a3c40);
    const seg = hiQ ? 26 : 16;
    const ring = (x0, x1, r0, r1, col, nrm) => { for (let i = 0; i < seg; i++) { const a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, am = (a0 + a1) / 2; gb.quadOut([x0, Math.cos(a0) * r0, Math.sin(a0) * r0], [x0, Math.cos(a1) * r0, Math.sin(a1) * r0], [x1, Math.cos(a1) * r1, Math.sin(a1) * r1], [x1, Math.cos(a0) * r1, Math.sin(a0) * r1], col, nrm(am)); } };
    ring(-0.42, 0.36, 0.62, 0.62, dark, a => [0, -Math.cos(a), -Math.sin(a)]);
    ring(0.43, 0.43, 0.595, 0.67, face, () => [1, 0, 0]);
    ring(0.34, 0.43, 0.67, 0.67, face, a => [0, Math.cos(a), Math.sin(a)]);
    ring(0.1, 0.1, 0.16, 0.5, disc, () => [1, 0, 0]);
    ring(0.1, 0.1, 0.5, 0.62, dark, () => [1, 0, 0]);
    const spoke = (a, r0, r1, w0, w1, x0, x1, th, col) => {
      const ca = Math.cos(a), sa = Math.sin(a), px = -sa, pz = ca;
      const Pt = (r, w, x) => [x, ca * r + px * w, sa * r + pz * w];
      const A = Pt(r0, w0, x0), B = Pt(r1, w1, x1), Cc = Pt(r1, -w1, x1), D = Pt(r0, -w0, x0);
      gb.quadOut(A, B, Cc, D, col, [1, 0, 0]);
      const A2 = Pt(r0, w0, x0 - th), B2 = Pt(r1, w1, x1 - th), C2 = Pt(r1, -w1, x1 - th), D2 = Pt(r0, -w0, x0 - th);
      gb.quadOut(A, A2, B2, B, col, [0, px, pz]);
      gb.quadOut(D, Cc, C2, D2, col, [0, -px, -pz]);
    };
    if (kind === 'sport') for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; spoke(a - 0.1, 0.19, 0.61, 0.03, 0.045, 0.33, 0.425, 0.12, face); spoke(a + 0.1, 0.19, 0.61, 0.03, 0.045, 0.33, 0.425, 0.12, face); }
    if (kind === 'lux') for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; spoke(a, 0.17, 0.61, 0.024, 0.032, 0.36, 0.425, 0.1, face); }
    if (kind === 'turbine') for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) { const a = i / 7 * TAU + k * 0.16; spoke(a, 0.18 + k * 0.145, 0.33 + k * 0.145, 0.05 - k * 0.006, 0.045 - k * 0.006, 0.34 + k * 0.03, 0.37 + k * 0.03, 0.1, face); }
    if (kind === 'steel') {
      ring(0.38, 0.4, 0.17, 0.6, face, () => [1, 0, 0]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26; spoke(a, 0.32, 0.46, 0.05, 0.06, 0.405, 0.405, 0.002, dark); }
    }
    // the garages' designs: a spoke from angle a0 at radius r0 to a1 at r1 (slanted, curved in pieces, laced)
    const slant = (a0, a1, r0, r1, w, x0, x1, th, col) => {
      const y0 = Math.cos(a0) * r0, z0 = Math.sin(a0) * r0, y1 = Math.cos(a1) * r1, z1 = Math.sin(a1) * r1;
      const dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dy, dz) || 1, py = -dz / l * w, pz = dy / l * w;
      const A = [x0, y0 + py, z0 + pz], B = [x1, y1 + py, z1 + pz], Cc = [x1, y1 - py, z1 - pz], D = [x0, y0 - py, z0 - pz];
      gb.quadOut(A, B, Cc, D, col, [1, 0, 0]);
      gb.quadOut(A, [A[0] - th, A[1], A[2]], [B[0] - th, B[1], B[2]], B, col, [0, py, pz]);
      gb.quadOut(D, Cc, [Cc[0] - th, Cc[1], Cc[2]], [D[0] - th, D[1], D[2]], col, [0, -py, -pz]);
    };
    if (kind === 'split') for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; spoke(a, 0.19, 0.4, 0.042, 0.036, 0.34, 0.39, 0.12, face); for (const k of [-1, 1]) slant(a, a + k * 0.17, 0.39, 0.61, 0.023, 0.39, 0.425, 0.1, face); }
    if (kind === 'mono') for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; spoke(a, 0.18, 0.61, 0.06, 0.078, 0.33, 0.42, 0.15, face); }
    if (kind === 'mesh') for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; slant(a, a + 0.42, 0.19, 0.61, 0.016, 0.365, 0.425, 0.07, face); slant(a, a - 0.42, 0.19, 0.61, 0.016, 0.358, 0.418, 0.07, face); }
    if (kind === 'blade') for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU, A = [a, a + 0.11, a + 0.24, a + 0.4], R = [0.19, 0.33, 0.47, 0.61];
      for (let k = 0; k < 3; k++) slant(A[k], A[k + 1], R[k], R[k + 1], 0.03 - k * 0.004, 0.33 + k * 0.03, 0.36 + k * 0.03, 0.11, face);
    }
    if (kind === 'star') for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; for (const k of [-1, 1]) slant(a, a + k * 0.15, 0.2, 0.61, 0.027, 0.35, 0.425, 0.1, face); }
    if (kind === 'aero') {
      ring(0.405, 0.405, 0.18, 0.6, face, () => [1, 0, 0]);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; slant(a, a + 0.08, 0.36, 0.55, 0.032, 0.407, 0.407, 0.002, dark); }
    }
    if (kind === 'dish') {
      // a wide polished lip stepping down into the dish, short spokes at the bottom of it
      ring(0.43, 0.43, 0.47, 0.67, face, () => [1, 0, 0]);
      ring(0.25, 0.43, 0.47, 0.47, face, a => [0, -Math.cos(a), -Math.sin(a)]);
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; spoke(a, 0.17, 0.47, 0.05, 0.058, 0.24, 0.26, 0.1, face); }
      ring(0.24, 0.36, 0.18, 0.18, mid, a => [0, Math.cos(a), Math.sin(a)]);
    }
    if (kind === 'wire') {
      // forty laced spokes from a deep hub out to the rim, and a two-eared spinner on the hub
      for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, k = i % 2 ? 1 : -1; slant(a, a + k * 0.55, 0.12, 0.62, 0.006, 0.18 + (i % 2) * 0.03, 0.38, 0.012, face); }
      ring(0.18, 0.36, 0.13, 0.13, face, a => [0, Math.cos(a), Math.sin(a)]);
      for (const a of [0, Math.PI]) spoke(a, 0.02, 0.24, 0.032, 0.02, 0.45, 0.44, 0.05, face);
    }
    if (kind === 'slot') {
      ring(0.4, 0.4, 0.18, 0.6, face, () => [1, 0, 0]);
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.31; spoke(a, 0.3, 0.52, 0.048, 0.055, 0.402, 0.402, 0.002, dark); }
    }
    if (kind === 'beadlock') {
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; spoke(a, 0.18, 0.58, 0.045, 0.055, 0.33, 0.4, 0.13, face); }
      // the bolted outer ring
      ring(0.45, 0.45, 0.57, 0.69, face, () => [1, 0, 0]);
      ring(0.43, 0.45, 0.69, 0.69, face, a => [0, Math.cos(a), Math.sin(a)]);
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; spoke(a, 0.62, 0.645, 0.011, 0.011, 0.47, 0.47, 0.02, nut); }
    }
    // hub with lug nuts and a centre cap
    ring(0.36, 0.36, 0.0, 0.18, mid, () => [1, 0, 0]);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; spoke(a, 0.1, 0.13, 0.018, 0.018, 0.4, 0.4, 0.04, nut); }
    ring(0.415, 0.415, 0.0, 0.07, face, () => [1, 0, 0]);
    return gb.build();
  },
  refreshMaterials() {
    for (const v of this.list) if (!v.dead && v.mods && typeof Mods !== 'undefined') Mods.apply(v, v.mods);
    for (const v of this.list) if (!v.dead && !v.mods) { v.paintMesh.material = paintMat(v.color, v.t.mil); if (v.turretPaint) { v.turretPaint.material = v.paintMesh.material; v.gunPaint.material = v.paintMesh.material; } if (v.doorGroup && v.doorGroup.children[0]) v.doorGroup.children[0].material = v.paintMesh.material; }
  },
  _wm: new THREE.Matrix4(), _wl: new THREE.Matrix4(), _wq: new THREE.Quaternion(), _we: new THREE.Euler(0, 0, 0, 'YXZ'),
  writeWheels(v) {
    if (v.wheelBase < 0) return;
    if (v.real && v.real.on) { RealCar.wheels(v); return; }
    const T = v.t, rims = this.rimMeshes[v.rimKind || v.model.rim], tires = this.tireMeshes[v.tireKind || 'std'], rb = v.rimBase;
    if (v.rimCol === undefined) v.rimCol = v.policeUnit ? 0x2a2d33 : T.rimCols ? pick(T.rimCols) : v.model.rim === 'steel' ? 0x9a9fa6 : pick([0xc9cdd2, 0xc9cdd2, 0xa9adb3, 0x3a3c40, 0x6a6d72]);
    const drop = v.onGround ? 0 : 0.1, tw = T.tireW || 0.24;
    const out = v.trackOut || 0, cam = v.camber || 0, ts = v.tyreScale || 1, wr = T.wr * ts, lift = T.wr * (ts - 1);
    // (bigger-looking rims inside low-profile tyres, smaller inside all-terrains)
    const rk = v.tireKind === 'low' ? 1.14 : v.tireKind === 'offroad' ? 0.94 : 1;
    const WV = v.wear && v.wear.vis ? v.wear : null;
    if (!WV && v.wparts) Wear.hideParts(v);
    v.model.wheels.forEach((wp, i) => {
      if (i >= 8 || (i >= 4 && v.wheelBase2 < 0)) return;
      const ti = i < 4 ? v.wheelBase + i : v.wheelBase2 + i - 4, ri = i < 4 ? rb + i : v.rimBase2 + i - 4;
      const steer = wp[3] ? v.delta * (wp[3] === 2 ? 0.55 : 1) : 0;
      const flip = wp[4] < 0;
      // (camber: the tops lean in; the right-hand wheels are turned round, so the same tilt does it both sides)
      this._we.set(flip ? -v.wheelSpin : v.wheelSpin, steer + (flip ? Math.PI : 0), cam, cam ? 'YZX' : 'YXZ');
      this._wq.setFromEuler(this._we);
      _v3.set(wp[0] + Math.sign(wp[0]) * out, wp[1] - drop + lift, wp[2] + T.mo);
      // (a wheel that isn't just a tyre turning: flat, on the rim, the spare on it, jacked up or off (10zg_wear.js))
      const ws = WV && i < 4 ? WV.vs[i] : null;
      if (ws) { _v3.y += ws.dy; if (Wear.wheel(v, i, ws, ti, ri, tires, rims, _v3, this._wq, tw, wr, rk, steer, flip)) return; }
      this._wl.compose(_v3, this._wq, _s3.set(tw * (ts > 1.05 ? 1.12 : 1), wr, wr));
      this._wm.multiplyMatrices(v.group.matrixWorld, this._wl);
      tires.setMatrixAt(ti, this._wm);
      if (rb >= 0 && (i < 4 || v.rimBase2 >= 0)) {
        if (rk !== 1) { this._wl.compose(_v3, this._wq, _s3.set(tw * (ts > 1.05 ? 1.12 : 1), wr * rk, wr * rk)); this._wm.multiplyMatrices(v.group.matrixWorld, this._wl); }
        rims.setMatrixAt(ri, this._wm); if (!v.rimSet) rims.setColorAt(ri, Dirt.rim(v, _col.setHex(v.rimCol)));
      }
    });
    if (!v.rimSet) { v.rimSet = true; rims.instanceColor.needsUpdate = true; }
    tires.instanceMatrix.needsUpdate = true; rims.instanceMatrix.needsUpdate = true;
  },
  // (V99) a car drawing its own wheels (06z_realcar.js): its slots in the shared tyres and rims drawn at nothing
  hideWheels(v) {
    if (v.wheelBase < 0) return;
    const rims = this.rimMeshes[v.rimKind || v.model.rim], tires = this.tireMeshes[v.tireKind || 'std'];
    this._wm.makeScale(0, 0, 0);
    for (let i = 0; i < 4; i++) { tires.setMatrixAt(v.wheelBase + i, this._wm); if (v.rimBase >= 0) rims.setMatrixAt(v.rimBase + i, this._wm); }
    tires.instanceMatrix.needsUpdate = true; rims.instanceMatrix.needsUpdate = true;
  },
  // a police light: a roof bar (red on the driver's side, blue on the other), lights in the push bar or grille, a deck bar, a corner pod
  addBar(v, b) {
    const key = b.kind + ':' + b.w.toFixed(2);
    let G = this.barGeos[key];
    if (!G) {
      const base = new GeoBuilder(), red = new GeoBuilder(), blue = new GeoBuilder(), w = b.w, dk = C(0x111214), lens = C(0xffffff);
      if (b.kind === 'roof') {
        // a slim LED bar on two feet: dark base, clear end caps, eight light modules a side
        base.box(-w / 2, w / 2, 0.0, 0.045, -0.15, 0.15, dk, true);
        for (const x of [-w * 0.32, w * 0.32]) base.box(x - 0.05, x + 0.05, -0.04, 0.005, -0.1, 0.1, dk);
        const n = 6, seg = (w / 2 - 0.06) / n;
        for (let k = 0; k < n; k++) {
          const x0 = 0.04 + k * seg, x1 = x0 + seg * 0.86;
          red.box(x0, x1, 0.045, 0.115, -0.14, 0.14, lens); blue.box(-x1, -x0, 0.045, 0.115, -0.14, 0.14, lens);
        }
        base.box(-0.04, 0.04, 0.045, 0.115, -0.14, 0.14, C(0xd8dce0));
        base.box(-w / 2, w / 2, 0.115, 0.13, -0.15, 0.15, dk);
      } else if (b.kind === 'pod') {
        red.box(-w / 2, w / 2, 0.0, 0.1, -0.08, 0.08, lens);
      } else {
        // small paired lamps: in the grille or push bar facing forward, the deck bar facing back
        const n = b.kind === 'deck' ? 3 : 1, lw = b.kind === 'deck' ? w / 7 : 0.11, h = b.kind === 'deck' ? 0.045 : 0.05;
        for (let k = 0; k < n; k++) {
          const x = w / 2 - lw / 2 - k * lw * 1.15;
          red.box(x - lw / 2, x + lw / 2, -h / 2, h / 2, -0.02, 0.02, lens); blue.box(-x - lw / 2, -x + lw / 2, -h / 2, h / 2, -0.02, 0.02, lens);
        }
      }
      G = this.barGeos[key] = { base: base.p.length ? base.build() : null, red: red.p.length ? red.build() : null, blue: blue.p.length ? blue.build() : null };
    }
    const grp = new THREE.Group();
    grp.position.set(b.x, b.y, b.z);
    if (G.base) { const m = new THREE.Mesh(G.base, Mats.carTrim); m.castShadow = true; grp.add(m); }
    // a corner pod takes the colour of its side
    if (G.red) grp.add(new THREE.Mesh(G.red, b.kind === 'pod' && b.x < 0 ? v.barB : v.barR));
    if (G.blue) grp.add(new THREE.Mesh(G.blue, v.barB));
    v.body.add(grp);
    (v.barGroups = v.barGroups || []).push([grp, b]);
  },
  spawn(type, x, z, h, opts) {
    // (V118: a patrol car is mostly the real-model cruiser once it's in)
    if (type === 'police' && !(opts && opts.exactType) && typeof RealCar !== 'undefined' && RealCar.has('copcar') && Math.random() < 0.85) type = 'copcar';
    else if (type === 'psuv' && !(opts && opts.exactType) && typeof RealCar !== 'undefined' && RealCar.has('copsuv') && Math.random() < 0.85) type = 'copsuv';
    else if (type === 'interceptor' && !(opts && opts.exactType) && typeof RealCar !== 'undefined' && RealCar.has('copfast') && Math.random() < 0.85) type = 'copfast';
    else if (type === 'k9' && !(opts && opts.exactType) && typeof RealCar !== 'undefined' && RealCar.has('copk9') && Math.random() < 0.85) type = 'copk9';
    // (a car whose model couldn't be had comes as the code-built one it stands in for: 06z_realcar.js)
    if (VTYPES[type] && VTYPES[type].real && !(typeof RealCar !== 'undefined' && RealCar.has(type))) type = VTYPES[type].standIn || 'super';
    const v = new Vehicle(type, x, z, h, opts); if (v.t.wrecker) Tow.equip(v); return v; },
  update(dt) {
    // 120 Hz physics for stable tyres
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / n;
    this.frameN = (this.frameN || 0) + 1;
    // traffic well away from the camera, cruising calmly on the road, runs at half the rate (60 Hz): every
    // other step, twice as long (one more short step at the end when the steps don't pair up)
    const cx = camera.position.x, cz = camera.position.z, lo = this.halfRate && n >= 2, now = performance.now();
    for (const v of this.list) v._lo = lo && !!v.ai && !v.isPlayer && v.ai.mode === 'traffic' && v.onGround && !v.dead && !(v.landK > 0) && now - (v.lastHit || -1e9) > 2500 && v.speed < 22 && d2(v.x, v.z, cx, cz) > 70 * 70;
    for (let s = 0; s < n; s++) {
      for (const v of this.list) {
        if (!v._lo) v.step(h);
        else if (s & 1) v.step(2 * h);
        else if (s === n - 1) v.step(h);
      }
      this.collidePairs();
    }
    for (const v of this.list) { v.updateFx(dt); v.syncVisual(dt); }
    Film.wheels(dt);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const v = this.list[i];
      if (v.dead && v.deadT > 30 && !v.isPlayer && d2(v.x, v.z, Player.x, Player.z) > 120 * 120) v.remove();
    }
    Mats.carBeam.opacity = Weather.lightsK() * 0.28;
    // (where every car is now, for the people's checks against them this frame)
    Bins.cars();
  },
  // every pair of cars close enough to touch. The cars are kept sorted along x (by the left edge of their
  // reach), so each one is only checked against the next few along; between steps the order hardly
  // changes, and an insertion sort puts it right in a single pass.
  _sw: [],
  collidePairs() {
    const L = this.list, S = this._sw;
    let n = 0;
    for (let i = 0; i < S.length; i++) { const v = S[i]; if (v.removed) v._inSw = false; else S[n++] = v; }
    S.length = n;
    for (let i = 0; i < L.length; i++) { const v = L[i]; if (!v._inSw) { v._inSw = true; S.push(v); } }
    n = S.length;
    for (let i = 0; i < n; i++) S[i]._sx = S[i].x - S[i].radius;
    for (let i = 1; i < n; i++) {
      const v = S[i], k = v._sx;
      let j = i - 1;
      while (j >= 0 && S[j]._sx > k) { S[j + 1] = S[j]; j--; }
      S[j + 1] = v;
    }
    for (let i = 0; i < n; i++) {
      const a = S[i], reach = a.x + a.radius + 1;
      for (let j = i + 1; j < n; j++) {
        const b = S[j];
        if (b._sx > reach) break;
        if ((a.asleep && b.asleep) || a.towed || b.towed) continue;
        // (a friend's car bumps into yours, and nothing else here: this city's traffic isn't in theirs, V67)
        if ((a.remote && !b.isPlayer) || (b.remote && !a.isPlayer)) continue;
        const dx = b.x - a.x, dz = b.z - a.z, R = a.radius + b.radius + 1;
        if (dx * dx + dz * dz > R * R) continue;
        if (Math.abs(a.y - b.y) > 1.5) continue;
        this.collide(a, b);
      }
    }
  },
  collide(a, b) {
    const sa = Math.sin(a.h), ca = Math.cos(a.h), sb = Math.sin(b.h), cb = Math.cos(b.h);
    let best = 0, bnx = 0, bnz = 0, bpx = 0, bpz = 0;
    for (let i = 0; i < a.cOff.length; i++) {
      const oa = a.t.mo + a.cOff[i];
      const ax = a.x + sa * oa, az = a.z + ca * oa;
      for (let j = 0; j < b.cOff.length; j++) {
        const ob = b.t.mo + b.cOff[j];
        const bx = b.x + sb * ob, bz = b.z + cb * ob;
        const dx = bx - ax, dz = bz - az, rr = a.cr + b.cr, dd = dx * dx + dz * dz;
        if (dd >= rr * rr) continue;
        const d = Math.sqrt(dd) || 1e-4, ov = rr - d;
        if (ov > best) { best = ov; bnx = dx / d; bnz = dz / d; bpx = (ax + bx) / 2; bpz = (az + bz) / 2; }
      }
    }
    if (best <= 0) return;
    // (a friend's car doesn't give: their game decides where it goes)
    const ia = a.remote ? 0 : 1 / a.t.mass, ib = b.remote ? 0 : 1 / b.t.mass, it = ia + ib, Ia = a.remote ? 0 : 1 / a.t.I, Ib = b.remote ? 0 : 1 / b.t.I;
    if (!it) return;
    a.x -= bnx * best * ia / it; a.z -= bnz * best * ia / it;
    b.x += bnx * best * ib / it; b.z += bnz * best * ib / it;
    const rax = bpx - a.x, raz = bpz - a.z, rbx = bpx - b.x, rbz = bpz - b.z;
    const vax = a.vx + a.w * raz, vaz = a.vz - a.w * rax, vbx = b.vx + b.w * rbz, vbz = b.vz - b.w * rbx;
    const rvx = vbx - vax, rvz = vbz - vaz, vn = rvx * bnx + rvz * bnz;
    if (vn >= 0) return;
    const rna = raz * bnx - rax * bnz, rnb = rbz * bnx - rbx * bnz;
    const k = ia + ib + rna * rna * Ia + rnb * rnb * Ib;
    const j = -(1 + 0.22) * vn / k;
    a.vx -= j * bnx * ia; a.vz -= j * bnz * ia; a.w -= rna * j * Ia;
    b.vx += j * bnx * ib; b.vz += j * bnz * ib; b.w += rnb * j * Ib;
    // sliding friction between the bodies
    const tx = -bnz, tz = bnx, vt = rvx * tx + rvz * tz;
    const rta = raz * tx - rax * tz, rtb = rbz * tx - rbx * tz;
    const jt = clamp(-vt / (ia + ib + rta * rta * Ia + rtb * rtb * Ib), -0.3 * j, 0.3 * j);
    a.vx -= jt * tx * ia; a.vz -= jt * tz * ia; a.w -= rta * jt * Ia;
    b.vx += jt * tx * ib; b.vz += jt * tz * ib; b.w += rtb * jt * Ib;
    a.w = clamp(a.w, -7, 7); b.w = clamp(b.w, -7, 7);
    a.asleep = false; b.asleep = false;
    const impact = -vn;
    if (impact > 2.5) {
      a.onImpact(impact, bpx, bpz, b, -bnx, -bnz); b.onImpact(impact, bpx, bpz, a, bnx, bnz);
      if (!a.remote && !b.remote) Game.onCarCrash(a, b, impact);
    }
  },
  nearestEnterable(x, z, maxD) {
    let best = null, bd = maxD * maxD;
    for (const v of this.list) {
      // (V62: not your driver's car: E at it is a ride)
      // (V67: nor a friend's: F at it rides with them, 10zx_coop.js)
      if (v.dead || v.isPlayer || v.removed || v.lifted || v.staffCar || v.remote) continue;
      if (Math.abs((v.y || 0) - Player.y) > 3) continue;
      const sh = Math.sin(v.h), ch = Math.cos(v.h);
      const dx = x - v.cx, dz = z - v.cz;
      const lx = dx * ch - dz * sh, lz = dx * sh + dz * ch;
      const qx = clamp(lx, -v.t.Wd / 2, v.t.Wd / 2), qz = clamp(lz, -v.t.L / 2, v.t.L / 2);
      const dd = (lx - qx) ** 2 + (lz - qz) ** 2;
      if (dd < bd) { bd = dd; best = v; }
    }
    return best;
  },
  clear() { for (const v of [...this.list]) v.remove(); },
};
