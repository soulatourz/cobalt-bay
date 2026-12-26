// ============================================================
// Wear and tear. Tyres wear down as you drive (a lot faster spun up in a burnout or slid sideways), and worn ones
// grip less in the wet. Now and then one picks up a nail and goes down slowly; a bullet through one lets it go in
// seconds, and a curb hit hard and fast bursts one at once. A flat drags the car toward its side and slows it,
// flaps and thumps, and driven on far enough it shreds down to the rim in a shower of sparks. The spare goes on at
// the roadside: the jack under the sill, the wrench on the nuts, the flat off and the spare on (a narrow
// space-saver on most cars, good to 50 mph; a full-size one on the trucks and vans); the supercars carry a repair
// kit instead, sealant and a pump. The tuning garages fit new tyres. Engines want a service every so often: the
// light comes on, and left long enough the engine runs rough and down on power until a garage sees to it. Shoot
// out a car's tyre and its driver pulls over, gets out to look, and gets on the phone.
// Your own cars keep all of it in the save; a car taken off the street comes as it is (an old one may well have
// its service light on already).
// ============================================================
const TYRE = {
  lifeKm: 140,            // a set of tyres, driven normally
  spinWear: 0.007,        // a second of wheelspin (a burnout)
  slideWear: 0.003,       // a second sliding hard sideways
  nailKm: 70,             // a nail: one in so many km on average (more off the road and on bald tyres)
  leak: [22, 60],         // seconds a slow puncture takes to go flat
  shotLeak: [2.5, 6],     // and a bullet hole
  shredKm: 1.2,           // driven this far on a flat it's down to the rim
  curbV: 16,              // a curb hit faster than this can burst a tyre
  spareMax: 22.4,         // the space-saver: 50 mph
  spareHot: 40,           // seconds over that before it gives out
  spareKm: 90,            // it's only meant to get you somewhere
  svcKm: 220,             // a service every so many km
  price: { std: 95, sport: 190, exotic: 540 },   // a tyre fitted
  svc: { std: 180, sport: 390, exotic: 980 },    // a service
  patch: 35,              // a puncture patched at a tyre shop
};
const KIT_STYLES = ['hyper', 'super', 'wedge', 'teardrop'];
const SPORT_STYLES = ['sports', 'muscle', 'coupe', 'ssedan'];
const FULL_SPARE = ['suv', 'pickup', 'van'];
const WHEEL_NAMES = ['front left', 'front right', 'rear left', 'rear right'];
// how far down a tyre settles (share of its radius): going down, flat, and shredded to the rim
const FLAT_DROP = { low: 0.1, flat: 0.24, shred: 0.33 };
const _wq2 = new THREE.Quaternion(), _we2 = new THREE.Euler(0, 0, 0, 'YXZ'), _ws2 = new THREE.Vector3(), _wm2 = new THREE.Matrix4();
const Wear = {
  geos: {}, npcs: new Set(), saveT: 0,
  // (live: the chance parts, a car off the street as worn as it comes, a nail, a curb, a misfire, the police shooting
  // your tyres out. Off when the test harness drives the game, so the older tests run the same every time; the wear
  // test turns it on)
  live: typeof window === 'undefined' || !window.__cbManual,
  // ---------- which cars, and their state ----------
  uses(v) { const T = v.t; return !!v.model && v.model.wheels.length === 4 && !T.tracked && !T.moto && !T.air && !T.boat; },
  // armoured and army trucks run on run-flats
  runFlat(v) { return !!(v.t.armor || v.t.mil); },
  cls(v) { const s = v.t.style; return KIT_STYLES.includes(s) ? 'exotic' : SPORT_STYLES.includes(s) ? 'sport' : 'std'; },
  fresh(v) {
    const kit = KIT_STYLES.includes(v.t.style);
    return { tr: [1, 1, 1, 1], pr: [1, 1, 1, 1], leak: [0, 0, 0, 0], sh: [0, 0, 0, 0], cause: [null, null, null, null], sp: -1, spare: !kit, kit, kitUsed: false, odo: 0, svc: 0, spKm: 0, hotT: 0 };
  },
  // a car off the street: worn as it comes (the police and the dealer keep theirs right)
  seed(v) {
    if (v.wear) return v.wear;
    const W = v.wear = this.fresh(v);
    if (!this.live) { W.odo = W.svc = Math.round(rand(9000, 90000)); return W; }
    const kept = v.policeUnit || v.emsUnit || v.t.police || v.t.mil || v.display || v.testDrive || v.hqFleet || v.baseFleet;
    if (kept) { const k = rand(0.7, 1); W.tr = [k, k, k * 0.95, k * 0.95]; W.odo = rand(4000, 60000); W.svc = W.odo - rand(0, 0.6) * TYRE.svcKm; return W; }
    const rich = typeof wealthAt === 'function' ? clamp(wealthAt(v.x, v.z) / 2, 0, 1) : 0.5;
    const f = clamp(rand(0.2, 1) * (0.7 + 0.3 * rich) + rand(-0.08, 0.08), 0.12, 1), r = clamp(f + rand(-0.15, 0.1), 0.1, 1);
    W.tr = [f, f, r, r];
    W.odo = Math.round(rand(9000, 175000) * (1.2 - 0.5 * rich));
    const u = Math.random(), due = u < 0.7 ? rand(0, 0.9) : u < 0.92 ? rand(1.0, 1.4) : rand(1.55, 2.2);
    W.svc = W.odo - due * TYRE.svcKm;
    return W;
  },
  // your own cars: in the save, and back
  store(v, c) {
    const W = v.wear; if (!W) return;
    c.wear = { tr: W.tr.map(x => +x.toFixed(3)), pr: W.pr.map(x => +x.toFixed(3)), leak: W.leak.map(x => +x.toFixed(4)), sh: W.sh.map(x => +x.toFixed(3)), cause: W.cause.slice(), sp: W.sp, spare: W.spare, kit: W.kit, kitUsed: W.kitUsed, odo: +W.odo.toFixed(2), svc: +W.svc.toFixed(2), spKm: +W.spKm.toFixed(2) };
  },
  load(v, c) {
    const W = v.wear = this.fresh(v);
    if (c && c.wear) { const s = c.wear; for (const k of ['tr', 'pr', 'leak', 'sh', 'cause']) if (Array.isArray(s[k])) W[k] = s[k].slice(0, 4); W.sp = s.sp ?? -1; W.spare = s.spare ?? W.spare; W.kit = s.kit ?? W.kit; W.kitUsed = !!s.kitUsed; W.odo = s.odo || 0; W.svc = s.svc || 0; W.spKm = s.spKm || 0; }
    else if (c) { W.odo = c.odo0 !== undefined ? c.odo0 : rand(8, 40); W.svc = 0; }
    this.vis(v);
  },
  persist(v) { if (!v || !v.owned || !Save.d.home) return; const c = Save.d.home.cars.find(k => k.id === v.owned); if (c) this.store(v, c); },
  // ---------- the state of a tyre ----------
  shredded(W, i) { return W.sh[i] >= TYRE.shredKm; },
  anyFlat(W) { return W.pr.some(p => p < 0.3); },
  // the tyre that most wants seeing to (a flat, or one going down): -1 if none
  bad(W) { let b = -1; for (let i = 0; i < 4; i++) if (W.pr[i] < 0.75 && W.sp !== i && (b < 0 || W.pr[i] < W.pr[b])) b = i; return b; },
  serviceDue(W) { return W.odo - W.svc >= TYRE.svcKm; },
  overdue(W) { return (W.odo - W.svc) / TYRE.svcKm - 1; },
  // grip from the tread left (dry: the same till it's right down to the cords; wet: a lot less as it wears, the
  // grooves no longer clearing the water)
  treadK(tr, wet) { const dry = 0.95 + 0.05 * clamp(tr / 0.1, 0, 1), wt = 0.6 + 0.4 * clamp(tr / 0.55, 0, 1); return lerp(dry, Math.min(dry, wt), clamp(wet, 0, 1)); },
  // ---------- punctures ----------
  // kind: 'nail' (a slow leak), 'shot' (a fast one), 'curb' or 'spike' (gone at once)
  puncture(v, i, kind, quiet) {
    if (!this.uses(v) || this.runFlat(v) || v.dead) return false;
    const W = this.seed(v);
    if (W.pr[i] < 0.3 && kind !== 'nail') return false;
    if (kind === 'nail') { if (W.leak[i] > 0 || W.pr[i] < 0.3) return false; W.leak[i] = 1 / rand(TYRE.leak[0], TYRE.leak[1]); }
    else if (kind === 'shot') {
      if (W.leak[i] > 0.1) return false;
      W.leak[i] = 1 / rand(TYRE.shotLeak[0], TYRE.shotLeak[1]);
      if (Audio.ready) Audio.pop(Audio.ctx.currentTime);
      Audio.hiss && Audio.hiss(v.cx, v.cz, 2.5);
    } else {
      W.pr[i] = 0.05; W.leak[i] = 0;
      Audio.burst(v.cx, v.cz);
      const [x, z] = this.wheelXZ(v, i); FX.dust(x, v.y + 0.2, z, 5, [0.22, 0.22, 0.24]);
    }
    W.cause[i] = kind;
    // (the spare: done for)
    if (W.sp === i && kind !== 'nail') W.spKm = 99;
    this.vis(v);
    if (v.isPlayer && !quiet) {
      const where = WHEEL_NAMES[i];
      if (kind === 'nail') { HUD.toast(`Tyre pressure: the ${where}'s going down`); Audio.hiss && Audio.hiss(v.cx, v.cz, 1.2); }
      else if (kind === 'shot') HUD.toast(`They've shot out the ${where} tyre`, 'bad');
      else { HUD.toast(kind === 'curb' ? `That curb burst the ${where} tyre` : `The ${where} tyre's gone`, 'bad'); FX.shake = Math.max(FX.shake, 0.22); }
      HUD.hint('flat', W.kit ? 'A flat: stop somewhere safe and press T to seal it with the repair kit (supercars carry no spare). Driven on, it shreds to the rim.' : 'A flat: stop somewhere safe and press T to put the spare on. Driven on, it drags the car to that side and shreds to the rim. A tuning garage fits new tyres.');
    } else if (!v.isPlayer) this.npcFlat(v);
    return true;
  },
  // a bullet into a wheel
  shotTyre(v, i, shooter) {
    if (!this.live && v.isPlayer && shooter !== Player) return;
    if (!this.puncture(v, i, 'shot')) return;
    if (shooter === Player && v.ai && v.ai.mode === 'traffic') v.ai.panic = Math.max(v.ai.panic || 0, 4);
    if ((shooter === Player || (shooter && shooter.duo)) && v.policeUnit && v.ai && v.ai.mode === 'pursuit') Crim.onTyre();
  },
  wheelXZ(v, i) { const w = v.model.wheels[i]; return v.local(w[0], w[2]); },
  // ---------- every frame ----------
  // (a car's grip and drag, v.tfx, stay as they were last worked out: they only change with its tyres)
  update(dt) {
    const v = Player.vehicle, on = v && Player.state === 'car' && this.uses(v) && !v.dead && !Game.over;
    if (on) this.drive(v, dt);
    for (const o of this.npcs) this.npcTick(o, dt);
    this.tells(on ? v : null);
  },
  // the car you're driving
  drive(v, dt) {
    const W = this.seed(v), T = v.t, sp = v.speed, dist = sp * dt / 1000;
    if (!v.wearVis) this.vis(v);
    W.odo += dist;
    // tread: the miles, wheelspin, sliding; burning out the driven wheels
    if (dist > 0 || v.wheelspin || v.slip > 3) {
      const base = dist / TYRE.lifeKm, wsp = v.wheelspin && v.onGround ? TYRE.spinWear * dt : 0, sl = v.onGround ? clamp((v.slip - 3) / 9, 0, 1) * TYRE.slideWear * dt : 0;
      const front = T.drive !== 'R', rear = T.drive !== 'F';
      for (let i = 0; i < 4; i++) {
        const drv = i < 2 ? front : rear;
        let d = base * (i < 2 ? 1.1 : 0.9) + sl + (drv ? wsp * (T.drive === 'A' ? 0.6 : 1) : 0);
        if (W.sp === i) d *= 2.5;
        W.tr[i] = Math.max(0, W.tr[i] - d);
      }
    }
    // a nail now and then (not in the middle of a job: that's just cruel)
    if (this.live && dist > 0 && !Missions.active && Police.heatLevel === 0) {
      const S = v.surf || SURF.road, off = S === SURF.road || S === SURF.concrete ? 1 : 2.5;
      const worn = Math.min(...W.tr) < 0.15 ? 3 : 1;
      if (Math.random() < dist / TYRE.nailKm * off * worn) this.puncture(v, randi(0, 3), 'nail');
    }
    // a curb hit hard: the wheel's ground jumps under it
    if (this.live) this.curbs(v, W);
    // leaks, and a flat driven on: shredding to the rim
    let chg = this.tyres(v, W, dt, dist, true);
    // the space-saver: over 50 it heats up, and gives out
    if (W.sp >= 0) {
      W.spKm += dist;
      if (sp > TYRE.spareMax && !FULL_SPARE.includes(T.style)) { W.hotT += dt; HUD.hint('spare', `On the space-saver spare: keep it under ${Units.imp() ? '50 mph' : '80 km/h'} and get to a tuning garage for a new tyre.`); }
      else W.hotT = Math.max(0, W.hotT - dt * 0.5);
      if ((W.hotT > TYRE.spareHot || W.spKm > TYRE.spareKm) && W.pr[W.sp] >= 0.3) { W.pr[W.sp] = 0.05; chg = true; Audio.burst(v.cx, v.cz); HUD.toast('The spare\'s given out', 'bad'); }
    }
    if (chg) this.vis(v);
    // flapping, and the rim on the road
    this.noise(v, W, dt);
    // what it does to the handling and the engine
    this.fx(v, W);
    // the service: due, then overdue (rough, then worse)
    const od = this.overdue(W);
    if (od >= 0) HUD.hint('service', 'The service light\'s on: any tuning garage (the 🔧 on the map) will service it. Left too long, the engine runs rough and loses power.');
    if (this.live && od > 0.5 && v.throttle > 0.3 && sp > 2 && Math.random() < dt * (od > 1 ? 0.9 : 0.35)) {
      v.missT = rand(0.12, 0.3);
      if (Audio.ready) Audio.pop(Audio.ctx.currentTime);
      if (od > 1) { const [ex, ez] = v.local(T.Wd / 2 - 0.45, -T.L / 2 - 0.1); FX.smoke(ex, v.y + 0.35, ez, 0.35, 0.6); }
    }
    if (v.missT > 0) v.missT -= dt;
    // your own cars keep it
    if (v.owned && (this.saveT -= dt) <= 0) { this.saveT = 3; this.persist(v); }
  },
  // air going out of a leaking tyre; a flat driven on wearing down to the rim. true if any of them changed how it looks
  tyres(v, W, dt, dist, mine) {
    let chg = false;
    const sp = v.speed;
    for (let i = 0; i < 4; i++) {
      if (W.leak[i] > 0 && W.pr[i] > 0) {
        const was = W.pr[i];
        W.pr[i] = Math.max(0, W.pr[i] - W.leak[i] * dt);
        if (W.pr[i] <= 0.02) W.leak[i] = 0;
        if ((was >= 0.6) !== (W.pr[i] >= 0.6) || (was >= 0.3) !== (W.pr[i] >= 0.3)) { chg = true; if (mine && W.pr[i] < 0.3) HUD.toast(`The ${WHEEL_NAMES[i]} tyre's flat`, 'bad'); }
      }
      if (W.pr[i] < 0.3 && sp > 1 && W.sh[i] < TYRE.shredKm) {
        W.sh[i] += dist * (1 + sp / 12);
        if (W.sh[i] >= TYRE.shredKm) { chg = true; if (mine) { Audio.burst(v.cx, v.cz); HUD.toast(`The ${WHEEL_NAMES[i]} tyre's shredded: you're on the rim`, 'bad'); } }
      }
    }
    return chg;
  },
  // the engine's share of it (read in Vehicle.step): down on power when it's overdue, a misfire cutting out
  tq(v) {
    const W = v.wear; if (!W) return 1;
    const od = this.overdue(W);
    let k = od > 1 ? 0.8 : od > 0.5 ? 0.9 : 1;
    if (v.missT > 0) k *= 0.25;
    // (a car with a flat can't go at it like it could)
    if (!v.isPlayer && this.anyFlat(W)) k *= 0.65;
    return k;
  },
  // grip per axle, the drag of a flat and its pull to that side (read by carPhysics)
  fx(v, W) {
    const wet = Weather.wet || 0, T = v.t, out = v.tfx || (v.tfx = { mF: 1, mR: 1, drag: 0, yaw: 0, steer: 0 }), k = this._k || (this._k = [0, 0, 0, 0]);
    let drag = 0, yaw = 0, steer = 0;
    const load = T.mass * GRAV / 4;
    for (let i = 0; i < 4; i++) {
      let g = this.treadK(W.tr[i], wet);
      if (W.sp === i && W.pr[i] >= 0.3) g *= FULL_SPARE.includes(T.style) ? 0.97 : 0.86;
      const p = W.pr[i];
      // (and the pull: as if the wheels were steered a touch toward that side, more for a front one)
      const side = Math.sign(v.model.wheels[i][0]) || 1, pk = i < 2 ? 0.012 : 0.006;
      if (p < 0.3) {
        const shred = this.shredded(W, i);
        g *= shred ? 0.42 : 0.58;
        const dr = load * (shred ? 0.11 : 0.07);
        drag += dr; yaw += dr * v.model.wheels[i][0]; steer -= side * pk * (shred ? 1.3 : 1);
      } else if (p < 0.75) { const q = (0.75 - p) / 0.45; g *= lerp(1, 0.8, q); const dr = load * 0.025 * q; drag += dr; yaw += dr * v.model.wheels[i][0]; steer -= side * pk * 0.35 * q; }
      k[i] = g;
    }
    out.mF = (k[0] + k[1]) / 2; out.mR = (k[2] + k[3]) / 2; out.drag = drag; out.yaw = yaw; out.steer = steer;
  },
  curbs(v, W) {
    const cs = v.curbH || (v.curbH = [null, null, null, null]);
    const sp = v.speed;
    for (let i = 0; i < 4; i++) {
      const [x, z] = this.wheelXZ(v, i), g = groundHeight(x, z), was = cs[i];
      cs[i] = g;
      if (was === null || !v.onGround) continue;
      // (not two in a row: once one's gone, the others are spared for a while)
      if (g - was > 0.07 && sp > TYRE.curbV && W.pr[i] >= 0.3 && !(Game.time - (W.lastCurb || -1e9) < 90) && Math.random() < clamp((sp - TYRE.curbV) / 40, 0.03, 0.2)) { W.lastCurb = Game.time; this.puncture(v, i, 'curb'); }
    }
  },
  // a flat flaps once a turn of the wheel; on the rim it grinds and throws sparks
  noise(v, W, dt) {
    const sp = v.speed;
    for (let i = 0; i < 4; i++) {
      if (W.pr[i] >= 0.3 || sp < 0.8 || !v.onGround) continue;
      const ph = (v.flapPh || (v.flapPh = [0, 0, 0, 0]));
      ph[i] += sp / (TAU * v.t.wr) * dt;
      if (ph[i] >= 1) { ph[i] -= Math.floor(ph[i]); Audio.flap && Audio.flap(v.cx, v.cz, clamp(sp / 12, 0.3, 1), this.shredded(W, i)); }
      if (this.shredded(W, i) && sp > 3 && Math.random() < dt * 30) { const [x, z] = this.wheelXZ(v, i); FX.sparks(x, v.y + 0.05, z, 2); }
    }
  },
  // ---------- the dashboard: tyre pressure, the spare, the service light, check engine, worn tyres ----------
  tells(v) {
    const el = this.el || (this.el = $('carTells'));
    if (!el) return;
    let want = '';
    if (v && v.wear) {
      const W = v.wear, bits = [];
      const low = v.burst || W.pr.some((p, i) => (p < 0.75 || W.leak[i] > 0) && W.sp !== i) || (W.sp >= 0 && W.pr[W.sp] < 0.3);
      if (low) bits.push(`<i class="tl tpms${v.burst || W.pr.some(p => p < 0.3) ? ' bad' : ''}" title="Tyre pressure">${TELL_SVG.tpms}</i>`);
      if (W.sp >= 0 && W.pr[W.sp] >= 0.3 && !FULL_SPARE.includes(v.t.style)) bits.push(`<i class="tl spare${v.speed > TYRE.spareMax ? ' bad' : ''}" title="On the spare">${Units.imp() ? '50 MAX' : '80 MAX'}</i>`);
      const od = this.overdue(W);
      if (od >= 0) bits.push(`<i class="tl svc" title="Service due">${TELL_SVG.svc}</i>`);
      if (od > 0.5) bits.push(`<i class="tl eng${od > 1 ? ' bad' : ''}" title="Check engine">${TELL_SVG.eng}</i>`);
      if (Math.min(...W.tr) < 0.15) bits.push(`<i class="tl tread" title="Tyres worn">${TELL_SVG.tread}</i>`);
      want = bits.join('');
    }
    if (want !== this.tellHtml) { this.tellHtml = want; el.innerHTML = want; el.hidden = !want; }
  },
  // ---------- how the wheels look: flat, on the rim, the spare, jacked up, off ----------
  // (vs[i]: { dy: the wheel's height change, kind: 'low' | 'flat' | 'shred' (a squashed tyre that doesn't turn),
  // spare: the spare on it, full: a full-size spare, hide: the wheel off }; the body sags or lifts at its corners)
  vis(v) {
    const W = v.wear;
    v.wearVis = true;
    if (!W) return;
    const wr = v.t.wr, J = v.jack, vs = W.vs || (W.vs = [null, null, null, null]), corner = W.corner || (W.corner = [0, 0, 0, 0]);
    let any = false;
    for (let i = 0; i < 4; i++) {
      let s = null;
      const p = W.pr[i], lift = J && J.i === i ? J.lift : 0;
      const kind = W.sp === i && p >= 0.3 ? null : p < 0.3 ? (this.shredded(W, i) ? 'shred' : 'flat') : p < 0.6 ? 'low' : null;
      const drop = kind ? FLAT_DROP[kind] * wr : 0;
      const spare = W.sp === i && p >= 0.3, full = FULL_SPARE.includes(v.t.style);
      const sDrop = spare && !full ? wr * 0.07 : 0;
      corner[i] = -(drop + sDrop) * 0.85 + lift;
      if (kind || spare || lift || (J && (J.off === i || J.spareOn === i))) {
        // (jacked up, the wheel hangs from the body: off the ground once it's up far enough)
        s = { kind: lift > 0.02 && kind ? 'low' : kind, dy: -(lift > 0.02 ? drop * 0.4 : drop) - sDrop + lift * 0.9, spare: spare || !!(J && J.spareOn === i), full, hide: !!(J && J.off === i) };
        any = true;
      }
      vs[i] = s;
    }
    W.vis = any;
    W.sag = any ? corner : null;
    v.rimSet = false;
  },
  // the tyre squashed flat at the bottom (it doesn't turn: the rim inside it does), or torn up round the rim
  geo(kind) {
    if (this.geos[kind]) return this.geos[kind];
    const hiQ = Save.d.settings.quality === 'high';
    const g = Vehicles.buildTire('std', hiQ), pos = g.attributes.position;
    const drop = FLAT_DROP[kind], floor = -(1 - drop);
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const r = Math.hypot(y, z);
      // pressed onto the road: flat underneath, the sidewalls bulging out
      const c = Math.max(0, floor - y), near = Math.max(0, floor + 0.22 - y);
      if (c > 0) y = floor;
      x += Math.sign(x) * (0.7 * c + 0.18 * near * near / 0.22) * clamp((Math.abs(x) - 0.2) / 0.3, 0, 1);
      if (kind === 'shred' && r > 0.75) {
        // torn: the tread in ribbons, down to the rim here and there
        const a = Math.atan2(z, y), n = Math.sin(a * 7.3) * 0.5 + Math.sin(a * 17.1 + 1.3) * 0.5;
        const k = 1 - clamp(0.14 + 0.1 * n, 0.02, 0.26);
        y = Math.max(floor, y * k); z *= k;
      }
      pos.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return (this.geos[kind] = g);
  },
  mats() {
    if (this._m) return this._m;
    const tire = Vehicles.tireMeshes.std.material;
    const steel = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x4a4d52, metalness: 0.55, roughness: 0.5, side: THREE.DoubleSide });
    return (this._m = { tire, steel, rims: new Map() });
  },
  rimMat(col) {
    const M = this.mats();
    let m = M.rims.get(col);
    if (!m) { m = Mats.rim.clone(); m.color = new THREE.Color(col); M.rims.set(col, m); }
    return m;
  },
  // the car's own meshes for a wheel drawn apart from the rest: a squashed tyre, the spare
  part(v, i, what) {
    const P = v.wparts || (v.wparts = {}), key = what + i;
    if (P[key]) return P[key];
    const M = this.mats();
    let o;
    if (what === 'flat') o = new THREE.Mesh(this.geo('flat'), M.tire);
    else {
      // the spare: a tyre on a plain steel wheel
      o = new THREE.Group();
      const rim = new THREE.Mesh(Vehicles.rimMeshes.steel.geometry, M.steel);
      rim.matrixAutoUpdate = false; rim.matrix.makeScale(1, 0.94, 0.94);
      o.add(new THREE.Mesh(Vehicles.tireMeshes.std.geometry, M.tire), rim);
    }
    o.matrixAutoUpdate = false;
    o.traverse(m => { m.castShadow = true; });
    v.group.add(o);
    return (P[key] = o);
  },
  hideParts(v, i) { const P = v.wparts; if (!P) return; for (const k in P) if (i === undefined || k.endsWith(String(i))) P[k].visible = false; },
  // called from Vehicles.writeWheels for a wheel that isn't just turning on its tyre: true if it's all drawn here
  wheel(v, i, s, ti, ri, tires, rims, pos, q, tw, wr, rk, steer, flip) {
    const HIDE = this.HIDE || (this.HIDE = new THREE.Matrix4().compose(new THREE.Vector3(0, -200, 0), new THREE.Quaternion(), new THREE.Vector3(0.001, 0.001, 0.001)));
    const P = v.wparts, rimOk = v.rimBase >= 0;
    if (s.hide) { tires.setMatrixAt(ti, HIDE); if (rimOk) rims.setMatrixAt(ri, HIDE); this.hideParts(v, i); return true; }
    if (s.spare) {
      tires.setMatrixAt(ti, HIDE); if (rimOk) rims.setMatrixAt(ri, HIDE);
      if (P && P['flat' + i]) P['flat' + i].visible = false;
      const o = this.part(v, i, 'spare'), sw = s.full ? 1 : 0.62, sr = s.full ? 1 : 0.93;
      o.matrix.compose(pos, q, _ws2.set(tw * sw, wr * sr, wr * sr));
      o.visible = true;
      return true;
    }
    if (P && P['spare' + i]) P['spare' + i].visible = false;
    if (s.kind) {
      // the tyre squashed (not turning), the rim inside it turning
      tires.setMatrixAt(ti, HIDE);
      const o = this.part(v, i, 'flat'), g = this.geo(s.kind);
      if (o.geometry !== g) o.geometry = g;
      _we2.set(0, steer + (flip ? Math.PI : 0), 0, 'YXZ'); _wq2.setFromEuler(_we2);
      o.matrix.compose(pos, _wq2, _ws2.set(tw, wr, wr));
      o.visible = true;
      if (rimOk) {
        _wm2.compose(pos, q, _ws2.set(tw, wr * rk, wr * rk));
        rims.setMatrixAt(ri, _wm2.premultiply(v.group.matrixWorld));
        if (!v.rimSet) rims.setColorAt(ri, Dirt.rim(v, _col.setHex(v.rimCol)));
      }
      return true;
    }
    this.hideParts(v, i);
    return false;
  },
  // the body's lean from its corners (Vehicle.syncVisual): [height, pitch, roll]
  sag(v) {
    const c = v.wear && v.wear.sag;
    if (!c) return null;
    const T = v.t, w = v.model.wheels, track = Math.abs(w[0][0] - w[1][0]) || T.Wd, base = Math.abs(w[0][2] - w[2][2]) || T.wbase;
    const front = (c[0] + c[1]) / 2, rear = (c[2] + c[3]) / 2, left = (c[0] + c[2]) / 2, right = (c[1] + c[3]) / 2;
    return [(c[0] + c[1] + c[2] + c[3]) / 4, (rear - front) / base, (left - right) / track];
  },
};
// the dashboard's warning lights
const TELL_SVG = {
  // tyre pressure: a tyre's section with an exclamation mark
  tpms: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M6 4.5C3.6 6.6 2.5 9.3 2.5 12s1 5 2.8 6.6M18 4.5c2.4 2.1 3.5 4.8 3.5 7.5s-1 5-2.8 6.6M4.2 18.6 3 21M19.8 18.6 21 21M3 21h18"/><path fill="currentColor" d="M11 6h2v8h-2zM11 16h2v2h-2z"/></svg>',
  // service: a spanner
  svc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 6.6 18 10.2l-3.2-1-1-3.2 3.6-3.6a5.5 5.5 0 0 0-7.1 7l-7.4 7.4a2 2 0 1 0 2.8 2.8l7.4-7.4a5.5 5.5 0 0 0 7.5-6.6z"/></svg>',
  // check engine: the engine block's outline
  eng: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M4 9v7h2l2 3h8l2-3h1v-2h2v5M4 12H2M8 9V6h3M9 6h4M11 6V4M8 9h9l1 2h2v3"/></svg>',
  // tyres worn: a tread pattern
  tread: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M5 3v18M19 3v18M9 5l3 2 3-2M9 10l3 2 3-2M9 15l3 2 3-2"/></svg>',
};

// ---------- a flat on somebody else's car: they pull over, get out to look, and get on the phone ----------
const FLAT_LINES = {
  look: ['Oh, come on.', 'Great. Just great.', 'You have got to be kidding me.', 'Flat. Of course it is.', 'That\'s not a nail, that\'s a hole.'],
  call: ['Yeah, hi, I\'ve got a flat. Can you send somebody?', 'Babe, I\'m gonna be late. Flat tyre.', 'Roadside assistance? Yeah, I\'ll hold.', 'No, I don\'t know how to change it. That\'s why I\'m calling.'],
};
Object.assign(Wear, {
  npcFlat(v) {
    const W = v.wear;
    this.fx(v, W);
    this.npcs.add(v);
    // (traffic pulls over; the police and anyone on a job carry on as best they can)
    if (v.ai && v.ai.mode === 'traffic' && !v.policeUnit && !v.emsUnit && !v.flatStop) v.flatStop = { st: 'pull', t: 0 };
  },
  npcTick(v, dt) {
    if (v.removed || v.dead || v.isPlayer) { this.npcDone(v, v.isPlayer); return; }
    const W = v.wear;
    if (!W || (!this.anyFlat(W) && !W.leak.some(l => l > 0))) { this.npcDone(v); return; }
    if (this.tyres(v, W, dt, v.speed * dt / 1000, false)) this.vis(v);
    this.fx(v, W);
    if (d2(v.x, v.z, Player.x, Player.z) < 90 * 90) this.noise(v, W, dt);
    const F = v.flatStop, ai = v.ai;
    if (F && ai && ai.mode === 'traffic') {
      F.t += dt;
      // (running from you first, if it was you that shot it: not far on a flat)
      if (this.anyFlat(W) && ai.panic > 2.5) ai.panic = 2.5;
      if (!(ai.panic > 0)) {
        if (F.st === 'pull') {
          ai.yieldT = 1.6; v.hazard = true; ai.cruise = Math.min(ai.cruise, 9);
          F.slow = (F.slow || 0) + dt;
          if (F.slow > 3.5 || (F.slow > 1.5 && v.speed < 2)) { F.st = 'stop'; ai.hold = 1e9; }
        } else if (F.st === 'stop' && v.speed < 0.4) {
          ai.hold = 1e9;
          const look = (v.drv && v.drv.look) || (ai.look && fillLook(ai.look)) || v.drvLook || fillLook(null);
          const p = Peds.fromCar(v, 1, look, 'ems', { tag: 'ems', noMind: true, hide: true });
          p.look.phone = true;
          const bad = W.pr.findIndex(x => x < 0.3);
          p.job = { roadside: v, i: bad < 0 ? 0 : bad, ph: 'go', t: 0, st: 'ems' };
          F.p = p; F.st = 'out';
        }
      }
    }
    // (well away: a car pulled over with a flat has been seen to; anything else is just left as it is)
    if ((v.flatT = (v.flatT || 0) + dt) > 20 && d2(v.x, v.z, Player.x, Player.z) > 220 * 220) {
      if (F && !v.owned && !v.missionCar) { if (F.p && !F.p.removed) F.p.remove(); v.remove(); }
      this.npcDone(v);
    }
  },
  npcDone(v, keep) {
    this.npcs.delete(v);
    const F = v.flatStop;
    if (F && F.p && !F.p.removed && !F.p.dead) { F.p.anim.call = 0; workRelease(F.p); }
    v.flatStop = null;
    if (!keep && v.ai) v.ai.hold = 0;
  },
  // the driver of a car with a flat (run from Emergency.ai, like the other people at work in the street)
  crew(p, J, dt) {
    const v = J.roadside, a = p.anim;
    J.t += dt;
    if (v.removed || v.dead || v.isPlayer || v.driver === 'player') { a.call = 0; workRelease(p); return; }
    const w = v.model.wheels[J.i], side = Math.sign(w[0]) || 1;
    if (J.ph === 'go') {
      p.crouched = false;
      // (out of the driver's door: round the front for a front wheel, the back for a back one, if it's the other side)
      if (!J.path) {
        const [lx0] = vehLocal(v, p.x, p.z), hw = v.t.Wd / 2 + 0.75, hl = v.t.L / 2 + 0.8, front = J.i < 2, s0 = Math.sign(lx0) || -side;
        const tgt = [side * hw, w[2] + (front ? 0.35 : -0.35)];
        J.path = s0 === side ? [tgt] : [[s0 * hw, front ? hl : -hl], [side * hw, front ? hl : -hl], tgt];
      }
      const q = J.path[0], [tx, tz] = v.local(q[0], q[1]);
      if (Emergency.walkTo(p, tx, tz, 1.3, dt)) { J.path.shift(); if (!J.path.length) { J.ph = 'look'; J.t = 0; } }
      return;
    }
    const [wx, wz] = v.local(w[0], w[2]);
    if (J.ph === 'look') {
      p.wantH = Math.atan2(wx - p.x, wz - p.z);
      p.crouched = J.t > 0.5 && J.t < 4.4;
      if (J.t > 1.4 && !J.said) { J.said = true; Brain.bark(p, pick(FLAT_LINES.look), 2.4); }
      if (J.t > 5) { J.ph = 'call'; J.t = 0; }
      return;
    }
    p.crouched = false;
    if (J.ph === 'call') {
      // on the phone, pacing a step or two by the car
      a.call = 1;
      if (J.t > 0.8 && !J.said2) { J.said2 = true; Brain.bark(p, pick(FLAT_LINES.call), 3.2, 'call'); }
      const k = Math.sin(J.t * 0.35);
      const [tx, tz] = v.local(side * (v.t.Wd / 2 + 1.1), w[2] + k * 1.2);
      if (Emergency.walkTo(p, tx, tz, 0.7, dt)) p.wantH = Math.atan2(wx - p.x, wz - p.z);
      if (J.t > 45) { J.ph = 'wait'; J.t = 0; }
      return;
    }
    // waiting for whoever's coming, by the car
    a.call = 0;
    p.wantH = Math.atan2(wx - p.x, wz - p.z);
  },
});

// ---------- changing a wheel at the roadside ----------
// down on one knee (the right), the left foot planted, leaning in to the wheel; and further over, for the jack's
// crank down by the sill (the arms are placed by IK)
POSES.tyreKneel = mkPose({ ground: 0, hipY: 0.5, bodyPitch: 0.7, sX: 0.12, nX: 0.05, lFl0: -2.13, lAb0: 0.16, kFl0: 1.55, fFl0: 0.1, lFl1: -1.03, lAb1: 0.06, kFl1: 1.9, fFl1: 0.5, aFl0: -0.9, aAb0: 0.2, eFl0: -0.7, aFl1: -0.9, aAb1: 0.2, eFl1: -0.7 });
POSES.crankKneel = mkPose({ ground: 0, hipY: 0.48, bodyPitch: 0.95, sX: 0.18, nX: 0.0, lFl0: -2.38, lAb0: 0.18, kFl0: 1.55, fFl0: 0.1, lFl1: -1.28, lAb1: 0.08, kFl1: 1.9, fFl1: 0.5, aFl0: -1.0, aAb0: 0.2, eFl0: -0.5, aFl1: -1.0, aAb1: 0.2, eFl1: -0.5 });
const _wb = { o: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), p: new THREE.Vector3() };
Object.assign(Wear, {
  // the jack, the wrench, the wheel coming off and the spare going on (one set, shown while you work)
  props() {
    if (this._props) return this._props;
    const red = new THREE.MeshStandardMaterial({ color: 0x8a1f1a, metalness: 0.35, roughness: 0.55 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x3c3f44, metalness: 0.75, roughness: 0.38 });
    const grip = new THREE.MeshStandardMaterial({ color: 0x151517, metalness: 0.1, roughness: 0.8 });
    const P = {};
    // a scissor jack (its own frame: x out from the car along the screw, y up, standing on the ground)
    const J = P.jack = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.022, 0.1), red); base.position.y = 0.011;
    const sad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.075), red);
    const arms = []; for (let k = 0; k < 4; k++) arms.push(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.07), red));
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 6).rotateZ(Math.PI / 2), steel);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6).rotateZ(Math.PI / 2), steel);
    const crank = new THREE.Group();
    const cArm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), steel); cArm.position.y = 0.07;
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.09, 8).rotateZ(Math.PI / 2), grip); knob.position.set(0.045, 0.14, 0);
    crank.add(cArm, knob);
    J.add(base, sad, ...arms, screw, rod, crank);
    Object.assign(J.userData, { sad, arms, screw, rod, crank });
    // a lug wrench (its frame: the socket on the nut at the origin, the leg out from the wheel along z, the bar along x)
    const Wr = P.wrench = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.4, 6).rotateZ(Math.PI / 2), steel); bar.position.set(0.2, 0, 0.075);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.08, 6).rotateX(Math.PI / 2), steel); leg.position.set(0, 0, 0.04);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.045, 8).rotateX(Math.PI / 2), steel);
    Wr.add(bar, leg, sock);
    // a wheel off the car (its tyre and rim), and the spare
    const M = this.mats();
    P.old = new THREE.Group(); P.old.add(new THREE.Mesh(Vehicles.tireMeshes.std.geometry, M.tire), new THREE.Mesh(Vehicles.rimMeshes.sport.geometry, Mats.rim));
    P.spare = new THREE.Group(); P.spare.add(new THREE.Mesh(Vehicles.tireMeshes.std.geometry, M.tire), new THREE.Mesh(Vehicles.rimMeshes.steel.geometry, M.steel));
    // the repair kit: a little compressor, and its hose to the valve
    const K = P.kit = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.14), new THREE.MeshStandardMaterial({ color: 0x1d1f23, roughness: 0.6 })); box.position.y = 0.06;
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 12), new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.4 })); dial.position.set(0.04, 0.125, 0);
    K.add(box, dial);
    P.hose = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 5), grip);
    for (const o of [J, Wr, P.old, P.spare, K, P.hose]) { o.visible = false; o.traverse(m => { m.castShadow = true; }); scene.add(o); }
    for (const o of [P.old, P.spare]) o.matrixAutoUpdate = false;
    return (this._props = P);
  },
  hideProps() { const P = this._props; if (!P) return; for (const k of ['jack', 'wrench', 'old', 'spare', 'kit', 'hose']) P[k].visible = false; },
  // the jack opened up to height h (base to saddle), its crank turned to angle a: where the knob is, in its frame
  setJack(h, a) {
    const J = this.props().jack, U = J.userData, y0 = 0.022, La = 0.14, hh = clamp(h, 0.05, 0.26), w = Math.sqrt(Math.max(0.0004, La * La - hh * hh / 4)), ym = y0 + hh / 2;
    U.sad.position.set(0, y0 + hh + 0.012, 0);
    let k = 0;
    for (const by of [y0, y0 + hh]) for (const sx of [-w, w]) {
      const m = U.arms[k++];
      m.position.set(sx / 2, (by + ym) / 2, 0); m.rotation.set(0, 0, Math.atan2(ym - by, sx));
    }
    U.screw.scale.set(1, 2 * w + 0.08, 1); U.screw.position.set(0.01, ym, 0);
    U.rod.position.set(w + 0.05 + 0.21, ym, 0);
    U.crank.position.set(w + 0.05 + 0.42, ym, 0); U.crank.rotation.set(a, 0, 0);
    return [w + 0.05 + 0.42 + 0.045, ym + 0.14 * Math.cos(a), 0.14 * Math.sin(a)];
  },
  // an object placed by an origin and its x and y axes (z made from them)
  place(o, ox, oy, oz, x, y) {
    _wb.x.copy(x).normalize(); _wb.z.crossVectors(_wb.x, y).normalize(); _wb.y.crossVectors(_wb.z, _wb.x);
    o.matrixAutoUpdate = false;
    o.matrix.makeBasis(_wb.x, _wb.y, _wb.z).setPosition(ox, oy, oz);
    o.matrixWorldNeedsUpdate = true;
  },
  // a wheel prop (tyre and rim) placed with its axle along ax, scaled like a wheel of the car
  placeWheel(o, x, y, z, ax, up, tw, wr) {
    this.place(o, x, y, z, ax, up);
    o.matrix.scale(_wb.p.set(tw, wr, wr));
    o.visible = true;
  },
  // the car's frame in the world: its left and its nose
  frame(v) { const sh = Math.sin(v.h), ch = Math.cos(v.h); return { L: new THREE.Vector3(ch, 0, -sh), F: new THREE.Vector3(sh, 0, ch), U: new THREE.Vector3(0, 1, 0) }; },
  sill(v) { const s = v.t.style; return FULL_SPARE.includes(s) ? 0.3 : KIT_STYLES.includes(s) || SPORT_STYLES.includes(s) ? 0.17 : 0.21; },
  // what's on offer for this car now: the spare on, or the kit; null if nothing wants doing
  fixFor(v) {
    if (!v || !this.uses(v) || v.dead || !v.wear) return null;
    const W = v.wear, i = this.bad(W);
    if (i < 0) return null;
    if (W.kit) {
      if (W.kitUsed) return { i, no: 'The repair kit\'s used up: get it to a tuning garage' };
      if (this.shredded(W, i) || W.cause[i] === 'curb' || W.cause[i] === 'spike') return { i, no: 'The kit won\'t fix that: the tyre\'s torn. Get it to a tuning garage' };
      return { i, kit: true };
    }
    if (!W.spare) return { i, no: W.sp >= 0 ? 'The spare\'s already on: get to a tuning garage' : 'No spare left: get to a tuning garage' };
    return { i, spare: true };
  },
  carPrompt(key) {
    const v = Player.vehicle;
    if (!v || Player.state !== 'car' || v.speed > 0.6 || Acts.cur) return null;
    const ts = this.shopAt(v);
    if (ts) return Shops.open(ts) ? `${key('T')} Tyre shop: new tyres, punctures fixed` : 'The tyre shop\'s shut (eight till seven)';
    const f = this.fixFor(v);
    if (!f) return null;
    if (f.no) return f.no;
    return f.kit ? `${key('T')} Seal the ${WHEEL_NAMES[f.i]} with the repair kit` : `${key('T')} Put the spare on (${WHEEL_NAMES[f.i]})`;
  },
  tryT() {
    const v = Player.vehicle;
    if (!v || Player.state !== 'car' || v.speed > 0.6 || Acts.cur || Game.over || Game.holdControls) return false;
    const ts = this.shopAt(v);
    if (ts) { this.shopMenu(v, ts); return true; }
    const f = this.fixFor(v);
    if (!f) return false;
    if (f.no) { HUD.toast(f.no); return true; }
    this.begin(v, f, true);
    return true;
  },
  // on foot beside a car's flat wheel: E
  near() {
    const P = Player;
    if (P.vehicle || P.state !== 'foot' || Acts.cur) return null;
    let best = null, bd = 1.7 * 1.7;
    for (const v of Vehicles.list) {
      if (!v.wear || v.dead || v.removed || (v.driver === 'npc' && !v.hideDriver) || d2(v.x, v.z, P.x, P.z) > 64) continue;
      const W = v.wear;
      for (let i = 0; i < 4; i++) {
        if (W.pr[i] >= 0.75 || W.sp === i) continue;
        const w = v.model.wheels[i], [x, z] = v.local(w[0] + Math.sign(w[0]) * 0.55, w[2]), dd = d2(x, z, P.x, P.z);
        if (dd < bd) { bd = dd; best = { v, i }; }
      }
    }
    return best;
  },
  prompt(key) {
    const n = this.near(); if (!n) return null;
    const f = this.fixFor(n.v); if (!f) return null;
    if (f.no) return f.no;
    return f.kit ? `${key('E')} Seal the tyre with the repair kit` : `${key('E')} Change the wheel (the spare's in the trunk)`;
  },
  interact() {
    const n = this.near(); if (!n) return false;
    const f = this.fixFor(n.v); if (!f) return false;
    if (f.no) { HUD.toast(f.no); return true; }
    f.i = n.i;
    this.begin(n.v, f, false);
    return true;
  },
  begin(v, f, fromCar) {
    const go = () => { v.handbrake = true; v.vx = v.vz = v.w = 0; if (f.kit) this.runSeal(v, f.i, fromCar); else this.runChange(v, f.i, fromCar); };
    if (!fromCar) { go(); return; }
    Game.holdControls = true; v.handbrake = true;
    Acts.fade(1);
    Game.later(0.62, () => {
      Game.holdControls = false;
      if (Player.vehicle !== v || v.dead) { Acts.fade(0); return; }
      Game.exitVehicle(true);
      go();
    });
  },
  // the spots round the car for a wheel (in the car's frame: x left, z forward): where you kneel to work on it,
  // where the jack goes under the sill and where you kneel to crank it, the trunk and the corner on the way round
  spots(v, i) {
    const T = v.t, w = v.model.wheels[i], side = Math.sign(w[0]) || 1, hw = T.Wd / 2;
    const jz = w[2] + (i < 2 ? -0.66 : 0.66);
    return { side, w, jz, kneel: [side * (hw + 0.74), w[2] + (i < 2 ? -0.16 : 0.16)], jackAt: [side * (hw - 0.24), jz], crank: [side * (hw + 0.98), jz], boot: [0, -T.L / 2 - 0.72], corner: [side * (hw + 0.7), -T.L / 2 - 0.55],
      // (the spare laid down behind you, and the flat beside it, both out of the way of the camera)
      spareAt: [side * (hw + 1.0), w[2] + (i < 2 ? -1.05 : 1.05)], oldAt: [side * (hw + 0.38), w[2] + (i < 2 ? -1.55 : 1.55)] };
  },
  // facing from a spot (car frame) toward another
  faceTo(v, a, b) { const [ax, az] = v.local(a[0], a[1]), [bx, bz] = v.local(b[0], b[1]); return Math.atan2(bx - ax, bz - az); },
  // the camera for working at a wheel: outside, a little ahead of it (or behind, for a back one), looking down
  camAt(v, i, lz) {
    const S = this.spots(v, i), F = this.frame(v);
    const d = F.L.clone().multiplyScalar(S.side * 0.55).addScaledVector(F.F, i < 2 ? 0.84 : -0.84);
    const [ax, az] = v.local(S.side * (v.t.Wd / 2 + 0.45), lz);
    return { cam: Math.atan2(d.x, d.z), pitch: 0.2, view: { dist: 2.8, ty: 0.55, side: 0, at: [ax, az] } };
  },
  runChange(v, i, fromCar) {
    const W = v.wear, T = v.t, S = this.spots(v, i), F = this.frame(v), P = this.props(), wr = T.wr, tw = T.tireW || 0.24;
    const full = FULL_SPARE.includes(T.style), sw = full ? 1 : 0.62, sr = full ? 1 : 0.93;
    const L = (a) => v.local(a[0], a[1]);
    const gy = () => groundHeight(v.x, v.z);
    // the hub, where the wheel is drawn now (out: along the axle, outward)
    const hub = (out = 0) => { const s = W.vs && W.vs[i], [x, z] = v.local(S.w[0] + S.side * out, S.w[2]); return [x, v.y + S.w[1] + (s ? s.dy : 0), z]; };
    const lift = 0.1, sill = this.sill(v);
    const J = v.jack = { i, lift: 0, off: -1, spareOn: -1 };
    P.old.children[1].geometry = Vehicles.rimMeshes[v.rimKind || v.model.rim].geometry; P.old.children[1].material = this.rimMat(v.rimCol || 0xc9cdd2);
    let oldDown = null, spareDown = null;
    const o = F.L.clone().multiplyScalar(S.side);
    // the jack under the sill at the height the car's up to, its crank at angle a: the knob's place in the world
    const jackPose = (a) => {
      const [x, z] = L(S.jackAt), k = this.setJack(sill + J.lift - 0.046, a);
      this.place(P.jack, x, gy(), z, o, F.U);
      P.jack.visible = true;
      return _wb.p.set(k[0], k[1], k[2]).applyMatrix4(P.jack.matrix).clone();
    };
    // the wrench on nut n, its bar swung to angle a in the wheel's plane: where the hands go
    const wrenchPose = (n, a) => {
      const [hx, hy, hz] = hub(tw / 2 + 0.03), ang = n * TAU / 5 + 0.3, r = 0.1 * wr / 0.35;
      const ox = hx + F.F.x * Math.cos(ang) * r, oy = hy + Math.sin(ang) * r, oz = hz + F.F.z * Math.cos(ang) * r;
      const bx = F.F.clone().multiplyScalar(Math.cos(a) * (i < 2 ? -1 : 1)).addScaledVector(F.U, Math.sin(a)).normalize();
      const y = new THREE.Vector3().crossVectors(o, bx);
      P.wrench.matrixAutoUpdate = false;
      P.wrench.matrix.makeBasis(bx, y.normalize(), o).setPosition(ox, oy, oz);
      P.wrench.matrixWorldNeedsUpdate = true; P.wrench.visible = true;
      return _wb.p.set(0.36, 0, 0.075).applyMatrix4(P.wrench.matrix).clone();
    };
    const hands = (rig, x, y, z, k = 0.6) => {
      rig.armIK(0, x, y + 0.02, z, o.x * k, -0.5, o.z * k);
      rig.armIK(1, x - F.F.x * 0.06, y, z - F.F.z * 0.06, o.x * k, -0.5, o.z * k);
    };
    const steps = [];
    const view0 = this.camAt(v, i, S.w[2]), cv = this.camAt(v, i, S.jz);
    // 1. the spare out of the trunk
    steps.push({ label: 'Getting the spare and the jack out of the trunk', dur: 2.6, x: L(S.boot)[0], z: L(S.boot)[1], h: v.h, cam: v.h + Math.PI + 0.5 * S.side, pitch: 0.24, view: { dist: 4.2, ty: 1.0, side: 0, at: L([0, -T.L / 2]) },
      drive: (a, dt, A) => { a.reach = A.t < 1.7 ? smooth01(clamp(Math.min(A.t / 0.5, (1.9 - A.t) / 0.4), 0, 1)) : 0; a.reachArm = 2; a.gripW = A.t > 1.5 ? 1 : 0; return 0; },
      ik: (rig, A) => { if (A.t > 1.6) this.carry(rig, P.spare, tw * sw, wr * sr); },
      leave: () => { Player.anim.reach = 0; } });
    // 2. round the back to the wheel, carrying it
    const path = [S.boot, S.corner, S.crank].map(L), segs = [];
    let tot = 0; for (let k = 1; k < path.length; k++) { const d = Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); segs.push(d); tot += d; }
    const walkDur = Math.max(1.6, tot / 1.3);
    steps.push({ label: 'Round to the wheel', dur: walkDur, cam: v.h + Math.PI + 0.9 * S.side, pitch: 0.22,
      drive: (a, dt, A) => {
        const P0 = Player;
        let d = clamp(A.t / walkDur, 0, 1) * tot, k = 0;
        while (k < segs.length - 1 && d > segs[k]) { d -= segs[k]; k++; }
        const u = clamp(d / (segs[k] || 1), 0, 1), x = lerp(path[k][0], path[k + 1][0], u), z = lerp(path[k][1], path[k + 1][1], u);
        P0.x = x; P0.z = z; P0.y = groundHeight(x, z); P0.h = dampAngle(P0.h, Math.atan2(path[k + 1][0] - path[k][0], path[k + 1][1] - path[k][1]), 10, dt);
        a.gripW = 1;
        return A.t < walkDur - 0.15 ? 1.3 : 0;
      },
      ik: (rig) => this.carry(rig, P.spare, tw * sw, wr * sr) });
    // 3. the spare down, the jack under the sill, cranked up till the wheel's clear of the ground
    steps.push(Object.assign({ label: 'Jacking it up', dur: 6, x: L(S.crank)[0], z: L(S.crank)[1], h: this.faceTo(v, S.crank, S.jackAt), ease: 0.6,
      enter: () => {
        const [sx, sz] = L(S.spareAt);
        spareDown = [sx, sz]; this.placeWheel(P.spare, sx, gy() + tw * sw / 2, sz, F.U, F.F, tw * sw, wr * sr);
        Audio.clank && Audio.clank(sx, sz);
      },
      drive: (a, dt, A) => {
        a.over = POSES.crankKneel; a.overW = 1; a.gripW = 1;
        const k = clamp((A.t - 0.8) / 4.6, 0, 1);
        if (J.lift !== k * lift) { J.lift = k * lift; this.vis(v); }
        if (A.t > 0.8 && A.t < 5.4 && Math.floor(A.t * 3) !== Math.floor((A.t - dt) * 3)) Audio.ratchet && Audio.ratchet(v.cx, v.cz);
        return 0;
      },
      ik: (rig, A) => {
        const kn = jackPose(A.t > 0.8 ? (A.t - 0.8) * 6 : 0), hand = S.side > 0 ? 1 : 0;
        rig.armIK(hand, kn.x, kn.y, kn.z, o.x * 0.5, -0.6, o.z * 0.5);
        rig.armIK(1 - hand, kn.x + F.F.x * 0.12 * (i < 2 ? 1 : -1), kn.y + 0.05, kn.z + F.F.z * 0.12 * (i < 2 ? 1 : -1), o.x * 0.5, -0.6, o.z * 0.5);
      } }, cv));
    // 4. the nuts off, the flat off and down on the ground
    steps.push(Object.assign({ label: 'Taking the flat off', dur: 6.5, x: L(S.kneel)[0], z: L(S.kneel)[1], h: this.faceTo(v, S.kneel, [S.w[0], S.w[2]]), ease: 0.6,
      drive: (a, dt, A) => {
        a.over = POSES.tyreKneel; a.overW = 1; a.gripW = 1;
        if (A.t < 4 && (A.t % 0.8) < dt) Audio.wrenchTurn && Audio.wrenchTurn(v.cx, v.cz);
        if (A.t >= 4.2 && J.off !== i) { J.off = i; this.vis(v); }
        return 0;
      },
      ik: (rig, A) => {
        jackPose(27.6);
        if (A.t < 4) {
          const n = Math.floor(A.t / 0.8), u = (A.t % 0.8) / 0.8, a = u < 0.6 ? -0.15 - 0.75 * smooth01(u / 0.6) : -0.9 + 0.75 * smooth01((u - 0.6) / 0.4);
          const g = wrenchPose(n, a);
          hands(rig, g.x, g.y, g.z);
          return;
        }
        P.wrench.visible = false;
        // pulled straight off the studs, then laid down flat on the ground
        const k = smooth01(clamp((A.t - 4.2) / 1.0, 0, 1)), k2 = smooth01(clamp((A.t - 5.3) / 1.0, 0, 1));
        const [hx, hy, hz] = hub(0);
        let x = hx + o.x * 0.32 * k, y = hy, z = hz + o.z * 0.32 * k;
        const od = L(S.oldAt), dn = [od[0], gy() + tw / 2, od[1]];
        if (k2 > 0) { x = lerp(x, dn[0], k2); y = lerp(y, dn[1], k2); z = lerp(z, dn[2], k2); oldDown = dn; }
        const ax = o.clone().lerp(F.U, k2).normalize(), up = F.U.clone().lerp(F.F.clone().multiplyScalar(-1), k2).normalize();
        P.old.children[0].geometry = this.geo(W.pr[i] < 0.3 ? (this.shredded(W, i) ? 'shred' : 'flat') : 'low');
        this.placeWheel(P.old, x, y, z, ax, up, tw, wr);
        // (hands on the tyre either side till it's on its way down)
        if (k2 < 0.45) {
          const fl = F.F.clone().multiplyScalar(wr * 0.85);
          rig.armIK(0, x + fl.x, y + 0.05, z + fl.z, o.x * 0.5, -0.5, o.z * 0.5);
          rig.armIK(1, x - fl.x, y + 0.05, z - fl.z, o.x * 0.5, -0.5, o.z * 0.5);
        }
      } }, view0));
    // 5. the spare up onto the studs, the nuts on
    steps.push(Object.assign({ label: 'Putting the spare on', dur: 6, ease: 0.4,
      drive: (a, dt, A) => {
        a.over = POSES.tyreKneel; a.overW = 1; a.gripW = 1;
        if (A.t >= 1.8 && J.spareOn !== i) { J.spareOn = i; J.off = -1; this.vis(v); P.spare.visible = false; Audio.clank && Audio.clank(v.cx, v.cz); }
        if (A.t > 2 && ((A.t - 2) % 0.8) < dt) Audio.wrenchTurn && Audio.wrenchTurn(v.cx, v.cz);
        return 0;
      },
      ik: (rig, A) => {
        jackPose(27.6);
        if (oldDown) this.placeWheel(P.old, oldDown[0], oldDown[1], oldDown[2], F.U, F.F.clone().multiplyScalar(-1), tw, wr);
        if (A.t < 1.8) {
          // up off the ground and onto the hub
          const k = smooth01(A.t / 1.8), [hx, hy, hz] = hub(0.3 * (1 - k));
          const sx = lerp(spareDown[0], hx, k), sy = lerp(gy() + tw * sw / 2, hy, k), sz = lerp(spareDown[1], hz, k);
          const ax = F.U.clone().lerp(o, k).normalize(), up = F.F.clone().lerp(F.U, k).normalize();
          this.placeWheel(P.spare, sx, sy, sz, ax, up, tw * sw, wr * sr);
          const fl = F.F.clone().multiplyScalar(wr * sr * 0.85);
          rig.armIK(0, sx + fl.x, sy + 0.05, sz + fl.z, o.x * 0.5, -0.5, o.z * 0.5);
          rig.armIK(1, sx - fl.x, sy + 0.05, sz - fl.z, o.x * 0.5, -0.5, o.z * 0.5);
          return;
        }
        const t = A.t - 2, n = Math.floor(t / 0.8), u = (t % 0.8) / 0.8, a = u < 0.6 ? 0.15 + 0.75 * smooth01(u / 0.6) : 0.9 - 0.75 * smooth01((u - 0.6) / 0.4);
        const g = wrenchPose(n, a);
        hands(rig, g.x, g.y, g.z);
      } }, view0));
    // 6. down off the jack
    steps.push(Object.assign({ label: 'Letting it down', dur: 4.5, x: L(S.crank)[0], z: L(S.crank)[1], h: this.faceTo(v, S.crank, S.jackAt), ease: 0.6,
      enter: () => { P.wrench.visible = false; },
      drive: (a, dt, A) => {
        a.over = POSES.crankKneel; a.overW = 1; a.gripW = 1;
        const k = 1 - clamp((A.t - 0.4) / 3.2, 0, 1);
        if (J.lift !== k * lift) { J.lift = k * lift; this.vis(v); }
        if (A.t > 0.4 && A.t < 3.6 && Math.floor(A.t * 3) !== Math.floor((A.t - dt) * 3)) Audio.ratchet && Audio.ratchet(v.cx, v.cz);
        return 0;
      },
      ik: (rig, A) => {
        if (oldDown) this.placeWheel(P.old, oldDown[0], oldDown[1], oldDown[2], F.U, F.F.clone().multiplyScalar(-1), tw, wr);
        const kn = jackPose(-A.t * 6);
        rig.armIK(S.side > 0 ? 1 : 0, kn.x, kn.y, kn.z, o.x * 0.5, -0.6, o.z * 0.5);
      } }, cv));
    // the flat in the trunk, the spare on (however much of it you watched)
    const end = () => {
      W.flatIn = { tr: W.tr[i], pr: W.pr[i], sh: W.sh[i], cause: W.cause[i] };
      W.tr[i] = full ? 0.9 : 0.95; W.pr[i] = 1; W.leak[i] = 0; W.sh[i] = 0; W.cause[i] = null;
      W.sp = i; W.spare = false; W.spKm = 0; W.hotT = 0;
      v.jack = null; this.vis(v); this.fx(v, W); this.hideProps();
      this.persist(v);
      Save.d.stats.spares = (Save.d.stats.spares || 0) + 1;
    };
    const ok = Acts.start({
      name: 'Changing the wheel', smooth: true, cutIn: !fromCar, steps, end: { x: L(S.crank)[0], z: L(S.crank)[1], h: this.faceTo(v, S.crank, [0, S.jz]) },
      done: () => {
        end();
        HUD.toast(full ? 'The spare\'s on. Get a new tyre at a tuning garage.' : `The spare's on: keep it under ${Units.imp() ? '50 mph' : '80 km/h'} and get to a tuning garage for a new tyre.`);
        if (fromCar) this.backIn(v);
      },
      cancel: () => { v.jack = null; this.vis(v); this.hideProps(); },
    });
    if (!ok) { v.jack = null; this.vis(v); this.hideProps(); Acts.fade(0); if (fromCar && !Player.vehicle) Game.enterVehicle(v); }
    else if (fromCar) Acts.fade(0);
  },
  // the wheel held in front of you in both hands, upright
  carry(rig, o, tw, wr) {
    const P = Player, fx = Math.sin(P.h), fz = Math.cos(P.h), lx = Math.cos(P.h), lz = -Math.sin(P.h);
    const J = rig.pts, cy = (J[J_SHL * 3 + 1] + J[J_SHR * 3 + 1]) / 2 - 0.42, cx = P.x + fx * 0.42, cz = P.z + fz * 0.42;
    this.placeWheel(o, cx, cy, cz, _wb.o.set(fx, 0, fz), _wb.y.set(0, 1, 0), tw, wr);
    rig.armIK(0, cx + lx * (wr - 0.02), cy + 0.06, cz + lz * (wr - 0.02), lx * 0.6, -0.6, lz * 0.6);
    rig.armIK(1, cx - lx * (wr - 0.02), cy + 0.06, cz - lz * (wr - 0.02), -lx * 0.6, -0.6, -lz * 0.6);
  },
  backIn(v) {
    if (v.removed || v.dead || Player.vehicle) return;
    Acts.fade(1);
    Game.later(0.45, () => { if (!v.removed && !v.dead && !Player.vehicle && Player.state === 'foot') { Game.enterVehicle(v); v.handbrake = false; CameraRig.yaw = v.h + Math.PI; CameraRig.init = false; } Acts.fade(0); });
  },
  // the supercars' repair kit: the sealant in through the valve, the compressor pumping it back up
  runSeal(v, i, fromCar) {
    const W = v.wear, T = v.t, S = this.spots(v, i), F = this.frame(v), P = this.props(), wr = T.wr, tw = T.tireW || 0.24;
    const L = (a) => v.local(a[0], a[1]), o = F.L.clone().multiplyScalar(S.side);
    const view = this.camAt(v, i, S.w[2]);
    const p0 = W.pr[i];
    // the valve: on the wheel's face, low on the side toward you
    const valve = () => { const s = W.vs && W.vs[i], [x, z] = v.local(S.w[0] + S.side * tw / 2, S.w[2] + (i < 2 ? -1 : 1) * wr * 0.45); return [x, v.y + S.w[1] + (s ? s.dy : 0) - wr * 0.3, z]; };
    const [bx, bz] = L([S.side * (T.Wd / 2 + 0.95), S.w[2] + (i < 2 ? -0.5 : 0.5)]);
    const steps = [
      Object.assign({ label: 'Sealant in through the valve', dur: 4, x: L(S.kneel)[0], z: L(S.kneel)[1], h: this.faceTo(v, S.kneel, [S.w[0], S.w[2]]),
        drive: (a) => { a.over = POSES.tyreKneel; a.overW = 1; a.gripW = 1; return 0; },
        ik: (rig) => { const [x, y, z] = valve(); rig.armIK(0, x + o.x * 0.05, y + 0.02, z + o.z * 0.05, o.x * 0.5, -0.6, o.z * 0.5); rig.armIK(1, x + o.x * 0.08 - F.F.x * 0.05, y + 0.06, z + o.z * 0.08 - F.F.z * 0.05, o.x * 0.5, -0.6, o.z * 0.5); } }, view),
      Object.assign({ label: 'Pumping it back up', dur: 7,
        enter: () => { this.place(P.kit, bx, groundHeight(bx, bz), bz, F.F, F.U); P.kit.visible = true; },
        drive: (a, dt, A) => {
          a.over = POSES.tyreKneel; a.overW = 1; a.gripW = 0.4;
          const k = clamp((A.t - 0.6) / 5.8, 0, 1), pr = lerp(p0, 1, k), was = W.pr[i];
          W.pr[i] = pr;
          if ((was < 0.3) !== (pr < 0.3) || (was < 0.6) !== (pr < 0.6)) this.vis(v);
          if (A.t > 0.6 && A.t < 6.4 && (A.t % 0.25) < dt) Audio.compressor && Audio.compressor(v.cx, v.cz);
          return 0;
        },
        ik: (rig) => {
          // the hose from the compressor to the valve
          const [x, y, z] = valve(), H = P.hose, a = _wb.o.set(bx, groundHeight(bx, bz) + 0.08, bz), b = _wb.p.set(x, y, z), len = a.distanceTo(b);
          H.position.copy(a).add(b).multiplyScalar(0.5); H.scale.set(1, len, 1); H.quaternion.setFromUnitVectors(_wb.y.set(0, 1, 0), _wb.z.copy(b).sub(a).normalize()); H.visible = true;
          rig.armIK(0, x + o.x * 0.05, y + 0.02, z + o.z * 0.05, o.x * 0.5, -0.6, o.z * 0.5);
        } }, view),
    ];
    const end = () => { W.pr[i] = 1; W.leak[i] = 0; W.sh[i] = 0; W.kitUsed = true; W.sealed = i; this.vis(v); this.fx(v, W); this.hideProps(); this.persist(v); };
    const ok = Acts.start({
      name: 'The repair kit', smooth: true, cutIn: !fromCar, steps, end: { x: L(S.kneel)[0], z: L(S.kneel)[1], h: this.faceTo(v, S.kneel, [S.w[0], S.w[2]]) },
      done: () => { end(); HUD.toast('Sealed and pumped up. It\'ll get you to a tuning garage for a new tyre.'); if (fromCar) this.backIn(v); },
      cancel: () => { this.hideProps(); },
    });
    if (!ok) { this.hideProps(); Acts.fade(0); if (fromCar && !Player.vehicle) Game.enterVehicle(v); }
    else if (fromCar) Acts.fade(0);
  },
});

// ---------- at the tuning garages: tyres and a service ----------
Object.assign(Wear, {
  garageRows(v, G) {
    if (!v || !this.uses(v)) return [];
    // (V64: in your own workshop, at cost: a quarter off)
    const home = !!(G && G.session && G.session.g && G.session.g.home), hk = home ? 0.75 : 1;
    const W = this.seed(v), cls = this.cls(v), each = Math.round(TYRE.price[cls] * hk), R = [];
    const bad = []; for (let i = 0; i < 4; i++) if (W.pr[i] < 0.75 || W.sp === i || W.leak[i] > 0 || W.sealed === i) bad.push(i);
    const minTr = Math.min(...W.tr), worn = W.tr.filter(t => t < 0.35).length;
    const trunk = W.kit ? (W.kitUsed ? ', and a new repair kit' : '') : (!W.spare ? ', and the spare back in the trunk' : '');
    if (bad.length === 1 && worn <= 1) {
      const i = bad[0];
      R.push({ name: `A new tyre (${WHEEL_NAMES[i]})`, right: fmtMoney(each), desc: `${W.sp === i ? 'Off with the spare and on with a new tyre' : 'The punctured one replaced'}${trunk}`, act: () => this.buyTyres(G, v, [i], each), cam: 'wheel' });
    }
    if (worn || bad.length || trunk || minTr < 0.6) {
      R.push({ name: 'New tyres, all four', right: fmtMoney(each * 4), desc: `The most worn has ${Math.round(minTr * 100)}% of its tread left. A new set, balanced and fitted${trunk}`, act: () => this.buyTyres(G, v, [0, 1, 2, 3], each * 4), cam: 'wheel' });
    }
    const since = Math.max(0, W.odo - W.svc), due = since >= TYRE.svcKm;
    R.push({ name: due ? 'Service (due)' : 'Service', right: fmtMoney(Math.round(TYRE.svc[cls] * hk)), desc: `${due ? `${Units.long(since)} since the last one` : `Next one due in ${Units.long(TYRE.svcKm - since)}`}: oil and filters, plugs, the brakes looked at. ${Units.long(W.odo)} on the clock`, act: () => this.service(G, v), cam: 'front' });
    return R;
  },
  // a whole new set fitted (the tuning garages' other kinds of tyre)
  newSet(v) {
    if (!v || !this.uses(v)) return;
    const W = this.seed(v);
    for (let i = 0; i < 4; i++) { W.tr[i] = 1; W.pr[i] = 1; W.leak[i] = 0; W.sh[i] = 0; W.cause[i] = null; }
    W.sp = -1; W.sealed = undefined; W.flatIn = null; W.spKm = 0; W.hotT = 0;
    if (W.kit) W.kitUsed = false; else W.spare = true;
    this.vis(v); this.fx(v, W); this.persist(v);
  },
  buyTyres(G, v, list, p) {
    const S = G.session, W = this.seed(v);
    if (!Money.can(p)) { G.flash(`Not enough money (${fmtMoney(p)})`, 'bad'); Audio.dry(); return; }
    Money.pay(p);
    for (const i of list) { W.tr[i] = 1; W.pr[i] = 1; W.leak[i] = 0; W.sh[i] = 0; W.cause[i] = null; if (W.sp === i) W.sp = -1; if (W.sealed === i) W.sealed = undefined; }
    if (W.kit) W.kitUsed = false; else if (W.sp < 0) W.spare = true;
    W.flatIn = null; W.spKm = 0; W.hotT = 0;
    this.vis(v); this.fx(v, W); this.persist(v);
    S.spent += p; S.n++;
    Audio.cash(); Audio.wrench && Audio.wrench();
    G.flash(`${list.length === 4 ? 'New tyres' : 'A new tyre'} · ${fmtMoney(p)}`, 'ok');
    Save.d.stats.tyres = (Save.d.stats.tyres || 0) + list.length;
    G.top().sel = 0; G.render();
  },
  service(G, v) {
    const S = G.session, W = this.seed(v), p = Math.round(TYRE.svc[this.cls(v)] * (S && S.g && S.g.home ? 0.75 : 1));
    if (!Money.can(p)) { G.flash(`Not enough money (${fmtMoney(p)})`, 'bad'); Audio.dry(); return; }
    Money.pay(p);
    W.svc = W.odo; v.missT = 0;
    this.persist(v);
    S.spent += p; S.n++;
    Audio.cash(); Audio.wrench && Audio.wrench();
    G.flash(`Serviced · ${fmtMoney(p)}`, 'ok');
    Save.d.stats.services = (Save.d.stats.services || 0) + 1;
    G.top().sel = 0; G.render();
  },
});

// ---------- the tyre shops (the TIRES storefronts): pull up outside and they see to it while you wait ----------
Object.assign(Wear, {
  tyreShops() { return this._ts || (this._ts = Shops.list.filter(s => s.name === 'TIRES' && s.out)); },
  shopAt(v) {
    if (!v || v.speed > 0.6 || !this.uses(v)) return null;
    for (const s of this.tyreShops()) if (d2(v.cx, v.cz, s.out.x, s.out.z) < 12 * 12) return s;
    return null;
  },
  // what they can do for this car: patch a puncture, fix the flat in the trunk, a new tyre or four, a spare or a kit
  shopItems(v) {
    const W = this.seed(v), each = TYRE.price[this.cls(v)], L = [];
    const fixable = (c, sh) => (c === 'nail' || c === 'shot') && !(sh >= TYRE.shredKm);
    const reset = i => { W.tr[i] = 1; W.pr[i] = 1; W.leak[i] = 0; W.sh[i] = 0; W.cause[i] = null; if (W.sealed === i) W.sealed = undefined; };
    for (let i = 0; i < 4; i++) {
      if (W.sp === i || !(W.pr[i] < 0.75 || W.leak[i] > 0) || !fixable(W.cause[i], W.sh[i])) continue;
      L.push({ name: `Patch the puncture (${WHEEL_NAMES[i]})`, desc: 'Plugged from the inside and pumped back up', price: TYRE.patch, done: `the ${WHEEL_NAMES[i]}'s patched`, act: () => { W.pr[i] = 1; W.leak[i] = 0; W.cause[i] = null; } });
    }
    if (W.sp >= 0 && W.flatIn && fixable(W.flatIn.cause, W.flatIn.sh)) {
      const i = W.sp, F = W.flatIn;
      L.push({ name: `Fix your flat and put it back on (${WHEEL_NAMES[i]})`, desc: 'The flat out of the trunk, patched and back on; the spare back in the trunk', price: TYRE.patch, done: 'your own tyre\'s back on and the spare\'s in the trunk', act: () => { W.tr[i] = F.tr; W.pr[i] = 1; W.leak[i] = 0; W.sh[i] = 0; W.cause[i] = null; W.sp = -1; W.spare = true; W.flatIn = null; W.spKm = 0; W.hotT = 0; } });
    }
    const bad = [0, 1, 2, 3].filter(i => W.sp === i || W.pr[i] < 0.75 || W.leak[i] > 0);
    const trunk = () => { if (W.sp < 0 && !W.kit) W.spare = true; W.flatIn = null; W.spKm = 0; W.hotT = 0; };
    if (bad.length === 1) {
      const i = bad[0];
      L.push({ name: `A new tyre (${WHEEL_NAMES[i]})`, desc: W.sp === i ? 'Off with the spare (back in the trunk), on with a new tyre' : 'A new one on, balanced', price: each, done: `a new tyre on the ${WHEEL_NAMES[i]}`, act: () => { reset(i); if (W.sp === i) W.sp = -1; trunk(); } });
    }
    const mt = Math.min(...W.tr);
    L.push({ name: 'New tyres, all four', desc: mt > 0.9 ? 'A new set, balanced and fitted' : `The most worn has ${Math.round(mt * 100)}% of its tread left. A new set, balanced and fitted`, price: each * 4, done: 'four new tyres', act: () => { for (let i = 0; i < 4; i++) reset(i); W.sp = -1; trunk(); if (W.kit) W.kitUsed = false; } });
    if (W.kit && W.kitUsed) L.push({ name: 'A new repair kit', desc: 'Sealant and the little compressor, for the next one', price: 60, done: 'a new repair kit in the trunk', act: () => { W.kitUsed = false; } });
    if (!W.kit && !W.spare && W.sp < 0) L.push({ name: 'A new spare for the trunk', desc: FULL_SPARE.includes(v.t.style) ? 'A full-size spare' : 'A space-saver, good to 50 mph', price: 120, done: 'a new spare in the trunk', act: () => { W.spare = true; W.flatIn = null; } });
    return L;
  },
  shopMenu(v, s) {
    if (!Shops.open(s)) { HUD.toast('The tyre shop\'s shut: open eight till seven'); Audio.dry(); return; }
    Audio.ui && Audio.ui();
    HUD.openShop('custom', {
      title: 'Tyres', sub: '"What can we do for you?" Fitted while you wait.',
      items: () => this.shopItems(v).map((it, k) => ({ id: 'ty' + k, name: it.name, desc: it.desc, price: 0, btnText: fmtMoney(it.price), custom: () => this.shopBuy(v, it) })),
    });
  },
  // the fitter out with the impact wrench; twenty minutes later it's done
  shopBuy(v, it) {
    if (!Money.can(it.price)) { HUD.toast(`Not enough money (${fmtMoney(it.price)})`); Audio.dry(); return; }
    Money.pay(it.price);
    Game.holdControls = true; Acts.fade(1);
    Game.later(0.5, () => Audio.wrench && Audio.wrench());
    Game.later(1.5, () => Audio.wrench && Audio.wrench());
    Game.later(2.4, () => {
      it.act(); this.vis(v); this.fx(v, v.wear); this.persist(v);
      Time.addHours(1 / 3);
      Game.holdControls = false; Acts.fade(0);
      Audio.cash();
      HUD.toast(`Twenty minutes later: ${it.done}. ${fmtMoney(it.price)}`);
      Save.d.stats.tyreShop = (Save.d.stats.tyreShop || 0) + 1;
    });
  },
  // on the map while your car wants tyres
  blips() {
    const v = Player.vehicle || Homes.lastCar;
    const W = v && v.wear;
    if (!W || !(W.sp >= 0 || this.bad(W) >= 0 || Math.min(...W.tr) < 0.15 || (W.kit && W.kitUsed) || (!W.kit && !W.spare))) return [];
    // (the nearest few)
    const P = Player;
    return this.tyreShops().slice().sort((a, b) => d2(a.out.x, a.out.z, P.x, P.z) - d2(b.out.x, b.out.z, P.x, P.z)).slice(0, 4)
      .map(s => ({ x: s.out.x, z: s.out.z, tyre: true, color: '#f2a03c', small: true, name: 'Tyre shop', desc: 'New tyres, punctures fixed, while you wait (8 to 7)' }));
  },
});
