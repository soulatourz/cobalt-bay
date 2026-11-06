// ============================================================
// The tuning garages at work (laid out in 02l_garages.js, drawn in 04p_garages.js). Drive into one of the six shops
// and stop on its turntable: the roll-up door comes down behind you, the turntable swings the car round to face the
// door, the studio lights come up and the menu opens on the left: paint, liveries, wheels, body kits, lights and glass,
// plates, stance and hydraulics, performance and horns. Moving through the options tries each one on the car;
// Enter (or a click) buys it. Each shop takes a quarter off its own specialty. When you're done, the door rolls up
// and you drive out. What you fit to a car you own stays with it. Show cars wait up on the lifts.
// ============================================================
const GARAGE_RUN = { near: 130, far: 260, doorUp: 0.62, doorDn: 0.6, inT: 1.1, turnT: 3.2, repair: 250, detail: 60 };
// the house specialties that aren't whole sections: which options count as lowrider work, or off-road
const MOD_TAGS = {
  lowrider: { finish: ['candy', 'flake'], rim: ['wire', 'dish'], tyre: ['white'], livery: ['pin', 'flames'], front: ['chrome'], stance: [2, 3], hydro: [true], plate: ['classic'], horn: ['melody'] },
  offroad: { stance: [4, 5], tyre: ['offroad'], rim: ['beadlock', 'steel'], front: ['bullbar'], roof: ['rack', 'lightbar'], armor: [1, 2, 3], bpTyres: [true] },
};
const MS_SECTIONS = [
  { id: 'paint', name: 'Paint', desc: 'Colour, finish, pearl and a second colour', cam: 'hero' },
  { id: 'livery', name: 'Livery & stripes', desc: 'Stripes, two-tones, a race number, flames', cam: 'top' },
  { id: 'wheels', name: 'Wheels & tyres', desc: 'Rims and their colour, tyres, tyre smoke', cam: 'wheel' },
  { id: 'body', name: 'Body kit', desc: 'Spoilers, bumpers, skirts, fenders, hood, roof, exhaust', cam: 'rear' },
  { id: 'lights', name: 'Lights & glass', desc: 'Headlights, underglow, tail lights, window tint', cam: 'front' },
  { id: 'plates', name: 'Plates', desc: 'The plate style, and your own text on it', cam: 'plate' },
  { id: 'stance', name: 'Stance & hydraulics', desc: 'Lowered, slammed, lifted; hydraulics', cam: 'side' },
  { id: 'perf', name: 'Performance', desc: 'Engine, gearbox, brakes, suspension, armor', cam: 'front' },
  { id: 'horn', name: 'Horn', desc: 'How it sounds when you lean on it', cam: 'front', one: true },
];
// where the camera goes for each kind of work: [yaw from the car's nose, pitch, distance, look point along the car
// (+ toward the nose), look height]
const MS_CAMS = {
  hero: [0.62, 0.2, 7.0, 0.1, 0.62],
  front: [0.3, 0.1, 6.4, 0.9, 0.62],
  rear: [Math.PI - 0.5, 0.16, 6.4, -0.9, 0.75],
  side: [Math.PI / 2, 0.07, 6.8, 0, 0.55],
  wheel: [Math.PI / 2 - 0.5, 0.04, 3.4, 1.3, 0.4],
  low: [Math.PI / 2 + 0.35, -0.02, 5.6, 0, 0.25],
  top: [0.5, 0.68, 6.6, 0, 0.5],
  plate: [Math.PI - 0.1, 0.12, 4.4, -1.7, 0.55],
  hood: [0.18, 0.5, 5.4, 1.1, 0.8],
};
const MS_BODY_CAM = { spoiler: 'rear', front: 'front', skirts: 'side', rear: 'rear', fenders: 'hero', hood: 'hood', roof: 'top', mirrors: 'front', exhaust: 'rear' };
const msClone = o => JSON.parse(JSON.stringify(o || {}));
const msEq = (a, b) => { a = a === undefined ? null : a; b = b === undefined ? null : b; if (typeof a === 'string' && typeof b === 'string') return a.toLowerCase() === b.toLowerCase(); return a === b; };

Object.assign(Garages, {
  session: null, hornT: 0, zoom: 0,
  init() {
    for (const g of this.list) { g.want = 1; g.open = 1; g.showV = null; g.showGone = false; g.cool = false; g.toldT = 0; g.refused = null; }
    const el = $('modShop'); if (!el) return;
    this.el = { box: el, name: $('msName'), spec: $('msSpec'), car: $('msCar'), cash: $('msCash'), crumb: $('msCrumb'), rows: $('msRows'), info: $('msInfo'), keys: $('msKeys'), back: $('msBack') };
    this.el.back.onclick = () => this.back();
    el.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  },
  // ---------- each frame ----------
  update(dt) {
    if (!this.list.length) return;
    this.hornT = Math.max(0, this.hornT - dt);
    const S = this.session, P = Player, v = P.state === 'car' ? P.vehicle : null;
    for (const g of this.list) {
      const dd = d2(P.x, P.z, g.tt[0], g.tt[1]);
      this.showCar(g, dd);
      this.staff(g, dd);
      // the door: up, unless a car's being worked on in here or someone's being turned away
      const busy = S && S.g === g && S.ph !== 'in' && S.ph !== 'open';
      g.want = busy || (g.refused && dd < 45 * 45) ? 0 : 1;
      const was = g.open;
      if (g.open < g.want) g.open = Math.min(g.want, g.open + GARAGE_RUN.doorUp * dt);
      else if (g.open > g.want) g.open = Math.max(g.want, g.open - GARAGE_RUN.doorDn * dt);
      if ((g.open - was) * (g.lastDir || 0) <= 0 && g.open !== was) { g.lastDir = Math.sign(g.open - was); Audio.rollDoor && Audio.rollDoor(g.doorPt[0], g.doorPt[1], g.open > was); }
      if (g.open === g.want) g.lastDir = 0;
      g.doorBox.dead = g.open > 0.92;
      g.toldT = Math.max(0, g.toldT - dt);
      // turned away: why, once as they pull up; the door opens again when that's sorted (or they've gone)
      if (v && !S && dd < 40 * 40) {
        const why = this.refusal(v), front = this.inFront(g, v.cx, v.cz, 18);
        // (said once as they pull up to the door, not to everyone driving past)
        if (why && front && v.speed < 7 && this.inFront(g, v.cx, v.cz, 11) && g.toldT <= 0) { g.toldT = 9; HUD.toast(`${g.name}: ${why}`); }
        g.refused = why && (front || this.inside(g, v.cx, v.cz, 0)) && !/work on/.test(why) ? why : null;
      } else if (dd > 45 * 45 || !v) g.refused = null;
      // after a visit, the turntable doesn't start another until the car has left the bay
      if (g.cool && (!v || !this.inside(g, v.cx, v.cz, 1.5))) g.cool = false;
      // in on the turntable and stopped: start
      if (v && !S && !g.cool && !g.refused && this.inside(g, v.cx, v.cz, 0) && v.speed < 1.2 && !Game.over && !Acts.cur && Game.state === 'play') {
        const why = this.refusal(v);
        if (why) { g.cool = true; HUD.toast(`${g.name}: ${why}`); }
        else this.start(g, v);
      }
    }
    if (S) this.tick(S, dt);
  },
  // why a shop won't take this car (or this driver) right now
  refusal(v) {
    if (!modable(v)) return v.t.moto ? 'they don\'t work on bikes' : 'they only work on cars and pickups';
    if (Police.heatLevel > 0 && Police.seen) return 'not with the police on your tail';
    if (typeof Mask !== 'undefined' && Mask.on) return 'lose the mask first';
    if (v.dead) return 'that one\'s past saving';
    if (v.testDrive) return 'it\'s on a test drive: not yours to change';
    return null;
  },
  // in the drive-in bay (m: a margin round it)
  inside(g, x, z, m) { const r = g.bayRect; return x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m; },
  // out on the street in front of the door, within r metres
  inFront(g, x, z, r) {
    const dx = x - g.doorPt[0], dz = z - g.doorPt[1], o = dx * g.W.nx + dz * g.W.nz, u = dx * g.W.tx + dz * g.W.tz;
    return o > 0 && o < r && Math.abs(u) < r * 0.7;
  },
  // ---------- the show cars up on the lifts ----------
  showCar(g, dd) {
    if (g.home) return;
    const sv = g.showV;
    if (sv && (sv.removed || sv.dead || sv.isPlayer)) { g.showV = null; g.showGone = true; }
    if (dd > GARAGE_RUN.far * GARAGE_RUN.far) {
      if (g.showV) { g.showV.remove(); g.showV = null; }
      g.showGone = false;
      return;
    }
    if (!g.showV && !g.showGone && dd < GARAGE_RUN.near * GARAGE_RUN.near && Game.state === 'play') {
      const T = VTYPES[g.site.show.type]; if (!T) return;
      const h = g.out, x = g.lift[0] - Math.sin(h) * T.mo, z = g.lift[1] - Math.cos(h) * T.mo;
      const nv = Vehicles.spawn(g.site.show.type, x, z, h, { parked: true });
      nv.alarm = false; nv.missionCar = false; nv.showCar = g.id; nv.lifted = true;
      Mods.apply(nv, msClone(g.site.show.mods));
      // sitting on the lift's pads by its sills
      const pg = nv.paintMesh && nv.paintMesh.geometry;
      if (pg && !pg.boundingBox) pg.computeBoundingBox();
      nv.bodyBottom = pg && pg.boundingBox && isFinite(pg.boundingBox.min.y) ? clamp(pg.boundingBox.min.y, 0.08, 0.5) : 0.2;
      g.showV = nv;
    }
    const s = g.showV;
    if (s) { s.y = CURB + 1.86 - (s.bodyBottom || 0.2); s.vx = s.vz = s.w = 0; s.asleep = true; }
  },
  // ---------- the people who work there: one under the car on the lift, one by the tool chests in the bay ----------
  staff(g, dd) {
    if (g.home) return;
    const L = g.staffL || (g.staffL = []);
    if (dd > 105 * 105) { for (const p of L) if (!p.removed) p.remove(); L.length = 0; g.staffed = false; return; }
    if (g.staffed || dd > 75 * 75) return;
    g.staffed = true;
    const S = g.site, cov = S.accent === '#f2efe6' ? '#3a3f46' : S.accent;
    const a0 = Math.min(...g.bayA), b0 = Math.min(...g.bayB), b1 = Math.max(...g.bayB), lo = -g.D * 0.55, lc = (b0 + b1) / 2;
    for (const [u, o, k] of [[lc + 1.3, lo + 1.6, 'lift'], [a0 + 0.95, -g.D + 1.35, 'bay']]) {
      const [x, z] = g.P(u, o), face = k === 'lift' ? g.lift : g.tt;
      const look = fillLook({ shirt: cov, pants: cov, jacket: false, hat: false, fem: Math.random() < 0.2 });
      const p = Peds.spawnAt(x, z, { h: Math.atan2(face[0] - x, face[1] - z), look, state: 'idle', tag: 'garage', noMind: true });
      p.timer = 1e9; p.curious = true; p.anim.gest = k === 'lift' ? 0.6 : 0.2; p.garageStaff = g.id;
      L.push(p);
    }
  },
  // ---------- a visit ----------
  start(g, v) {
    const cp = camera.position, lk = this.lookAt(v, 0, 0.62), dx = cp.x - lk[0], dz = cp.z - lk[2], dist = Math.max(2.5, Math.hypot(dx, dz, cp.y - lk[1]));
    // (it turns round to face the door; backed in, already facing out, it stays as it is)
    const hIn = g.out + Math.PI, inFace = Math.abs(wrapAngle(v.h - hIn)) < Math.PI / 2;
    const S = this.session = {
      g, v, ph: 'in', t: 0, cx0: v.cx, cz0: v.cz, h0: v.h, hIn: inFace ? hIn : g.out, hOut: g.out, turn: inFace ? Math.PI : 0,
      ttRot: g.gfx ? g.gfx.tt.rotation.y : 0, color0: (v.mods && v.mods.color0) || v.color, orig: msClone(v.mods), stack: [{ t: 'root', sel: 0 }], spent: 0, n: 0,
      cam: { yaw: Math.atan2(dx, dz), pitch: Math.asin(clamp((cp.y - lk[1]) / dist, -0.9, 0.9)), dist, free: 0, look: lk.slice() },
      pend: null, pendT: 0, flash: null,
    };
    S.cur = msClone(S.orig);
    v.throttle = 0; v.steer = 0; v.handbrake = true; v.boost = false;
    Input.releasePointer();
    if (HUD.wheelOpen) HUD.closeWheel(false);
    document.body.classList.add('tuning');
    Save.d.stats.tuneVisits = (Save.d.stats.tuneVisits || 0) + 1;
  },
  tick(S, dt) {
    const v = S.v, g = S.g;
    if (v.removed || v.dead || Player.vehicle !== v || Player.state !== 'car' || Game.over) { this.end(true); return; }
    S.t += dt;
    v.vx = v.vz = v.w = 0; v.throttle = 0; v.asleep = true;
    if (S.ph === 'in') {
      // gliding onto the middle of the turntable, lined up with it
      const k = smooth01(S.t / GARAGE_RUN.inT), h = S.h0 + wrapAngle(S.hIn - S.h0) * k;
      this.place(v, lerp(S.cx0, g.tt[0], k), lerp(S.cz0, g.tt[1], k), h);
      if (S.t >= GARAGE_RUN.inT) { S.ph = 'shut'; S.t = 0; this.studio(true); }
    } else if (S.ph === 'shut') {
      if (g.open <= 0.001) { S.ph = 'turn'; S.t = 0; if (S.turn) Audio.turntable && Audio.turntable(GARAGE_RUN.turnT); }
    } else if (S.ph === 'turn') {
      const T = S.turn ? GARAGE_RUN.turnT : 0.3, k = smooth01(S.t / T);
      const h = S.hIn + S.turn * k;
      this.place(v, g.tt[0], g.tt[1], h);
      if (g.gfx) g.gfx.tt.rotation.y = S.ttRot + S.turn * k;
      if (S.t >= T) { S.ph = 'menu'; S.t = 0; S.ttRot += S.turn; this.open(); }
    } else if (S.ph === 'menu') {
      this.place(v, g.tt[0], g.tt[1], S.hOut);
      // a try-on waits for the selection to settle (arrowing through 49 colours shouldn't rebuild the car 49 times)
      if (S.pend && (S.pendT -= dt) <= 0) { const m = S.pend; S.pend = null; this.applyNow(m); }
      if (this.el && (S.cashT = (S.cashT || 0) - dt) <= 0) { S.cashT = 0.25; this.el.cash.textContent = fmtMoney(Money.total()); }
    } else if (S.ph === 'open') {
      this.place(v, g.tt[0], g.tt[1], S.hOut);
      if (g.open >= 0.95) this.end(false);
    }
  },
  // the car where the turntable has it (the point is the middle of the car)
  place(v, cx, cz, h) { v.h = h; v.x = cx - Math.sin(h) * v.t.mo; v.z = cz - Math.cos(h) * v.t.mo; },
  open() {
    const S = this.session, g = S.g, e = this.el;
    if (!e) return;
    e.box.style.setProperty('--ms-accent', g.site.signBg);
    e.box.style.setProperty('--ms-fg', g.site.signFg);
    e.box.style.setProperty('--ms-hi', g.site.signFg === '#ffffff' ? '#ffb547' : g.site.signFg);
    e.name.textContent = g.name;
    e.spec.textContent = g.home ? `${Household.mechName()} works at cost: a quarter off everything, repairs and washing free` : `House specialty: ${g.site.specName}, 25% off`;
    e.car.textContent = S.v.t.name;
    e.cash.textContent = fmtMoney(Money.total());
    e.box.hidden = false;
    this.render();
  },
  // drive out: the menu goes, the door rolls up, the camera swings round behind the car
  leave() {
    const S = this.session; if (!S || S.ph !== 'menu') return;
    if (S.pend) S.pend = null;
    this.applyNow(S.cur);
    S.ph = 'open'; S.t = 0;
    if (this.el) this.el.box.hidden = true;
    if (S.spent > 0) HUD.toast(`${S.g.name}: ${S.n} job${S.n === 1 ? '' : 's'}, ${fmtMoney(S.spent)}`);
  },
  end(abort) {
    const S = this.session; if (!S) return;
    this.session = null;
    const v = S.v, g = S.g;
    if (!v.removed && !v.dead) { if (abort && S.ph === 'menu') this.applyNow(S.cur); v.asleep = false; v.handbrake = false; }
    this.studio(false);
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    if (this.el) this.el.box.hidden = true;
    document.body.classList.remove('tuning');
    g.cool = true;
    // the chase camera takes over from where this one is
    const C = S.cam;
    CameraRig.yaw = C.yaw; CameraRig.pitch = clamp(C.pitch, 0.05, 0.6); CameraRig.lookT = 9;
    // (work done, and they hand it back washed)
    if (S.spent > 0 && !v.removed && !v.dead) Dirt.clean(v);
    this.persist(v);
    Save.write();
    Input.focusGame();
  },
  // ---------- the menu ----------
  top() { const S = this.session; return S.stack[S.stack.length - 1]; },
  // everything that can be changed on this car, given what's on it now
  slots() {
    const S = this.session, v = S.v, cur = S.cur, CS = carSurf(v.type);
    const L = [], cols = (price, first) => [first, ...MOD_COLORS.map(([n, h]) => ({ name: n, val: h, price, sw: h }))];
    L.push({ id: 'paint', sec: 'paint', name: 'Colour', kind: 'grid', cols: 7, k: 'paint', def: S.color0, cam: 'hero', opts: cols(400, { name: 'Factory colour', val: S.color0, price: 0, sw: S.color0 }) });
    L.push({ id: 'finish', sec: 'paint', name: 'Finish', kind: 'list', k: 'finish', def: 'stock', cam: 'hero', opts: MOD_FINISH.map(f => ({ name: f.name, val: f.id, price: f.price, desc: f.desc })) });
    if (cur.finish === 'pearl' || cur.finish === 'chameleon') L.push({ id: 'pearl', sec: 'paint', name: cur.finish === 'chameleon' ? 'Flip colour' : 'Pearl colour', kind: 'grid', cols: 7, k: 'pearl', def: null, cam: 'hero', desc: cur.finish === 'chameleon' ? 'The colour it shifts to as you walk round it' : 'The shimmer that shows at an angle', opts: cols(350, { name: 'House pearl', val: null, price: 0, sw: cur.finish === 'chameleon' ? '#3a8cff' : '#e8f0ff' }) });
    L.push({ id: 'paint2', sec: 'paint', name: 'Second colour', kind: 'grid', cols: 7, k: 'paint2', def: null, cam: 'top', desc: 'For stripes, two-tones and the race number', opts: cols(300, { name: 'White', val: null, price: 0, sw: '#f2f2ee' }) });
    L.push({ id: 'livery', sec: 'livery', name: 'Livery', kind: 'list', k: 'livery', def: 'none', cam: 'top', opts: MOD_LIVERY.map(o => ({ name: o.name, val: o.id, price: o.price, desc: o.desc })) });
    if (cur.livery === 'number') L.push({ id: 'num', sec: 'livery', name: 'Race number', kind: 'grid', cols: 10, k: 'num', def: (v.id * 7 + 13) % 100, cam: 'side', opts: Array.from({ length: 100 }, (_, i) => ({ name: `Number ${i}`, val: i, price: 0, label: String(i) })) });
    L.push({ id: 'rim', sec: 'wheels', name: 'Rims', kind: 'list', k: 'rim', def: 'stock', cam: 'wheel', opts: MOD_RIMS.map(o => ({ name: o.name, val: o.id, price: o.price, desc: o.desc })) });
    L.push({ id: 'rimCol', sec: 'wheels', name: 'Rim colour', kind: 'grid', cols: 7, k: 'rimCol', def: null, cam: 'wheel', opts: [{ name: 'Factory finish', val: null, price: 0, sw: '#b8bcc2' }, ...MOD_RIMCOL.map(([n, h]) => ({ name: n, val: h, price: 250, sw: h === 'body' ? (cur.paint || S.color0) : h }))] });
    L.push({ id: 'tyre', sec: 'wheels', name: 'Tyres', kind: 'list', k: 'tyre', def: 'std', cam: 'wheel', opts: MOD_TYRES.map(o => ({ name: o.name, val: o.id, price: o.price, desc: o.desc })) });
    L.push({ id: 'smoke', sec: 'wheels', name: 'Tyre smoke', kind: 'grid', cols: 9, k: 'smoke', def: null, cam: 'rear', desc: 'The colour of the smoke when you light up the tyres', opts: MOD_SMOKE.map(([n, h]) => ({ name: n, val: h, price: h ? 500 : 0, sw: h || '#f4f4f4' })) });
    L.push({ id: 'bpTyres', sec: 'wheels', name: 'Bulletproof tyres', kind: 'list', k: 'bpTyres', def: false, cam: 'wheel', opts: [{ name: 'Ordinary tyres', val: false, price: 0 }, { name: 'Bulletproof', val: true, price: 3000, desc: 'Spike strips and bullets won\'t pop them' }] });
    for (const key in MOD_BODY) {
      const B = MOD_BODY[key], opts = B.opts.filter(o => !o.ok || o.ok(CS));
      if (opts.length > 1) L.push({ id: key, sec: 'body', name: B.name, kind: 'list', k: key, def: 'stock', cam: MS_BODY_CAM[key] || 'hero', opts: opts.map(o => ({ name: o.name, val: o.id, price: o.price, desc: o.desc })) });
    }
    L.push({ id: 'head', sec: 'lights', name: 'Headlights', kind: 'list', k: 'head', def: 'stock', cam: 'front', lights: true, opts: MOD_HEAD.map(o => ({ name: o.name, val: o.id, price: o.price, desc: o.desc })) });
    L.push({ id: 'neon', sec: 'lights', name: 'Underglow', kind: 'grid', cols: 10, k: 'neon', def: null, cam: 'low', desc: 'Neon under the sills, brightest at night', opts: MOD_NEON.map(([n, h]) => ({ name: n, val: h, price: h ? 1200 : 0, sw: h || '#2a2c30' })) });
    L.push({ id: 'tail', sec: 'lights', name: 'Tail lights', kind: 'list', k: 'tail', def: null, cam: 'rear', lights: true, opts: [{ name: 'Factory', val: null, price: 0 }, { name: 'Smoked', val: 'smoked', price: 350, desc: 'Darkened lenses' }] });
    L.push({ id: 'tint', sec: 'lights', name: 'Window tint', kind: 'list', k: 'tint', def: 0, cam: 'side', opts: MOD_TINT.map(o => ({ name: o.name, val: o.id, price: o.price })) });
    L.push({ id: 'plate', sec: 'plates', name: 'Plate style', kind: 'list', k: 'plate', def: 'stock', cam: 'plate', opts: MOD_PLATE.map(o => ({ name: o.name, val: o.id, price: o.price, desc: o.desc })) });
    if (cur.plate && cur.plate !== 'stock') L.push({ id: 'plateText', sec: 'plates', name: 'Plate text', kind: 'text', k: 'plateText', def: null, cam: 'plate', price: 150, desc: 'Up to 8 letters and numbers' });
    L.push({ id: 'stance', sec: 'stance', name: 'Ride height', kind: 'list', k: 'stance', def: 0, cam: 'side', opts: MOD_STANCE.map(o => ({ name: o.name, val: o.id, price: o.price })) });
    L.push({ id: 'hydro', sec: 'stance', name: 'Hydraulics', kind: 'list', k: 'hydro', def: false, cam: 'side', opts: [{ name: 'None', val: false, price: 0 }, { name: 'Hydraulics', val: true, price: 4500, desc: 'Z hops the car; hold Z with a direction to lift a corner' }] });
    for (const key of ['engine', 'trans', 'brakes', 'susp', 'armor']) {
      const D = MOD_PERF[key];
      L.push({ id: key, sec: 'perf', name: D.name, kind: 'list', k: key, def: 0, cam: key === 'brakes' ? 'wheel' : key === 'susp' ? 'side' : key === 'armor' ? 'hero' : 'hood', opts: D.tiers.map(([n, p], i) => ({ name: n, val: i, price: p, desc: D.desc[i] })) });
    }
    L.push({ id: 'horn', sec: 'horn', name: 'Horn', kind: 'list', k: 'horn', def: 'stock', cam: 'front', horn: true, opts: MOD_HORN.map(o => ({ name: o.name, val: o.id, price: o.price })) });
    return L;
  },
  slot(id) { return this.slots().find(s => s.id === id) || null; },
  // what's on the car now in this slot
  curVal(slot) { const c = this.session.cur[slot.k]; return c === undefined || c === null ? slot.def : c; },
  fitted(slot, val) { return msEq(this.curVal(slot), val === undefined || val === null ? slot.def : val); },
  // a quarter off the house specialty
  disc(slot, val) {
    const sp = this.session.g.site.spec;
    if (sp.sections && sp.sections.includes(slot.sec)) return true;
    for (const t of sp.tags || []) { const L = MOD_TAGS[t] && MOD_TAGS[t][slot.k]; if (L && L.some(x => msEq(x, val))) return true; }
    return false;
  },
  price(slot, opt) { const p = opt.price || 0; return p > 0 && this.disc(slot, opt.val) ? Math.round(p * 0.75 / 5) * 5 : p; },
  // the car's mods with this slot set to val (back to stock: the key goes)
  patched(slot, val) {
    const m = msClone(this.session.cur);
    if (val === undefined || val === null || msEq(val, slot.def)) delete m[slot.k]; else m[slot.k] = val;
    return m;
  },
  // the rows on screen now
  rows() {
    const S = this.session, T = this.top(), v = S.v, R = [];
    if (T.t === 'root') {
      if (v.health < 999 || v.burst) R.push({ name: v.burst ? 'Repair (and new tyres)' : 'Repair the bodywork', right: Perks.has('repair') || S.g.home ? 'Free' : fmtMoney(GARAGE_RUN.repair), desc: `Dents out, ${v.burst ? 'tyres replaced, ' : ''}good as new`, act: () => this.repair(), cam: 'hero' });
      // tyres and a service (10zg_wear.js)
      for (const r of Wear.garageRows(v, this)) R.push(r);
      // a hand wash and wax (06g_dirt.js)
      const dirty = (v.dirt || 0) > 0.03 || (v.mud || 0) > 0.03;
      if (dirty || !Dirt.waxed(v)) R.push({ name: 'Hand wash and wax', right: S.g.home ? 'Free' : fmtMoney(GARAGE_RUN.detail), desc: dirty ? 'Washed by hand, dried and waxed: it stays cleaner for three days' : 'A fresh coat of wax: it stays cleaner for three days', act: () => this.detail(), cam: 'hero' });
      const all = this.slots();
      for (const sec of MS_SECTIONS) {
        const sl = all.filter(s => s.sec === sec.id), n = sl.filter(s => !msEq(this.curVal(s), s.def) && s.id !== 'num').length;
        const sp = this.session.g.site.spec, house = (sp.sections || []).includes(sec.id);
        // (a section that only ever has one thing in it opens straight onto that)
        const only = sec.one && sl.length === 1 ? sl[0] : null;
        const act = only ? () => this.push({ t: 'slot', id: only.id, sel: only.kind === 'text' ? 0 : Math.max(0, only.opts.findIndex(x => msEq(x.val, this.curVal(only)))) }) : () => this.push({ t: 'sec', id: sec.id, sel: 0 });
        R.push({ name: sec.name, right: n ? `${n} fitted` : '', house, arrow: true, desc: sec.desc + (house ? ' · 25% off here' : ''), act, cam: sec.cam });
      }
      R.push({ name: 'Drive out', right: '', desc: S.spent ? `Spent ${fmtMoney(S.spent)} here` : 'The door rolls up and the car is yours again', act: () => this.leave(), cam: 'hero', leave: true });
    } else if (T.t === 'sec') {
      const sec = MS_SECTIONS.find(s => s.id === T.id);
      for (const sl of this.slots().filter(s => s.sec === T.id)) {
        const cv = this.curVal(sl), o = sl.kind === 'text' ? null : sl.opts.find(x => msEq(x.val, cv));
        const right = sl.kind === 'text' ? (S.cur.plateText || '') : o ? (sl.id === 'num' ? String(cv) : o.name) : '';
        R.push({ name: sl.name, right, arrow: true, sub: true, desc: sl.desc || sec.desc, act: () => this.push({ t: 'slot', id: sl.id, sel: sl.kind === 'text' ? 0 : Math.max(0, sl.opts.findIndex(x => msEq(x.val, cv))) }), cam: sl.cam });
      }
    } else {
      const sl = this.slot(T.id);
      if (!sl) return R;
      if (sl.kind === 'text') { R.push({ text: true, slot: sl, desc: sl.desc, cam: sl.cam }); return R; }
      for (const o of sl.opts) {
        const fit = this.fitted(sl, o.val), p = this.price(sl, o), d = p < (o.price || 0);
        R.push({ name: o.name, opt: o, slot: sl, fit, price: p, full: o.price || 0, house: d, sw: o.sw, label: o.label, desc: o.desc || sl.desc || '', act: () => this.buy(sl, o), cam: sl.cam });
      }
    }
    return R;
  },
  push(level) { this.session.stack.push(level); this.session.cam.free = 0; Audio.ui(); this.render(); this.onSel(); },
  back() {
    const S = this.session; if (!S || S.ph !== 'menu') return;
    if (S.stack.length <= 1) { this.leave(); return; }
    const was = S.stack.pop();
    if (was.t === 'slot') { S.pend = null; this.applyNow(S.cur); }
    S.cam.free = 0;
    Audio.ui();
    this.render(); this.onSel();
  },
  move(d) {
    const T = this.top(), n = this.rows().length;
    if (!n) return;
    const s = clamp(T.sel + d, 0, n - 1);
    if (s === T.sel) return;
    T.sel = s; Audio.click(0.35, 1.6);
    this.mark(true); this.onSel();
  },
  // the highlight follows the selection (without rebuilding the list)
  mark(scroll) {
    const e = this.el; if (!e || !this.session) return;
    const T = this.top(), grid = e.rows.querySelector('.msGrid'), kids = grid ? grid.children : e.rows.children;
    for (let i = 0; i < kids.length; i++) kids[i].classList.toggle('sel', i === T.sel);
    const k = kids[T.sel];
    if (scroll && k && k.scrollIntoView) k.scrollIntoView({ block: 'nearest' });
    this.renderInfo();
  },
  activate() { const r = this.rows()[this.top().sel]; if (r && r.act) r.act(); },
  // the selection moved: the camera turns to the part, the option goes on the car
  onSel() {
    const S = this.session, T = this.top(), r = this.rows()[T.sel];
    if (!r) return;
    S.cam.free = 0; S.focus = r.cam || 'hero';
    if (r.opt) {
      S.pend = this.patched(r.slot, r.opt.val); S.pendT = 0.07;
      if (r.slot.horn) this.hornT = 1.0;
    }
  },
  applyNow(mods) {
    const S = this.session; if (!S) return;
    const v = S.v;
    v.color = S.color0;
    Mods.apply(v, msClone(mods));
    if (S.ph !== 'in') this.studio(true);
  },
  buy(slot, opt) {
    const S = this.session;
    if (this.fitted(slot, opt.val)) { this.flash('Already on the car', ''); Audio.ui(); return; }
    const p = this.price(slot, opt);
    if (p > 0 && !Money.can(p)) { this.flash(`Not enough money (${fmtMoney(p)})`, 'bad'); Audio.dry(); return; }
    if (p > 0) Money.pay(p);
    const next = this.patched(slot, opt.val);
    if (slot.k === 'paint') next.color0 = S.color0;
    this.commit(next, p, slot);
    // (new tyres of another kind are new tyres: full tread, no flats, the spare back in the trunk)
    if (slot.k === 'tyre' && p > 0) Wear.newSet(S.v);
    this.flash(p > 0 ? `${opt.name}: fitted · ${fmtMoney(p)}` : `${opt.name}: done`, 'ok');
    // (a new section can open up: a pearl colour once the finish is pearl, the number once it's a number livery)
    this.render();
  },
  commit(next, p, slot) {
    const S = this.session;
    S.cur = next; S.spent += p; S.n++; S.pend = null;
    this.applyNow(S.cur);
    if (p > 0) Audio.cash();
    if (slot.sec === 'paint' || slot.sec === 'livery') Audio.spray && Audio.spray(); else Audio.wrench && Audio.wrench();
    if (next.hydro && !S.orig.hydro) HUD.hint('hydro', 'Hydraulics fitted: tap Z to make the car hop, hold Z with a direction to lift a corner.');
    // a different-looking car while they're looking for you (they can't see in here)
    if (Police.heatLevel > 0 && (slot.sec === 'paint' || slot.sec === 'livery' || slot.sec === 'plates')) { Police.reset(); HUD.toast('A new look: the police are looking for a different car now.'); Audio.evaded && Audio.evaded(); }
    this.persist(S.v);
  },
  detail() {
    const S = this.session, p = S.g.home ? 0 : GARAGE_RUN.detail;
    if (!Money.can(p)) { this.flash(`Not enough money (${fmtMoney(p)})`, 'bad'); Audio.dry(); return; }
    Money.pay(p);
    Dirt.clean(S.v); S.v.waxTill = Dirt.hours() + 72;
    // (the clean paint in the studio's light too)
    this.studio(true);
    S.spent += p; S.n++;
    Audio.cash();
    this.flash(`Washed and waxed · ${fmtMoney(p)}`, 'ok');
    this.top().sel = 0;
    this.render();
  },
  repair() {
    // (going out with a mechanic: they won't take your money)
    const S = this.session, p = Perks.has('repair') || S.g.home ? 0 : GARAGE_RUN.repair;
    if (!Money.can(p)) { this.flash(`Not enough money (${fmtMoney(p)})`, 'bad'); Audio.dry(); return; }
    Money.pay(p);
    // (tyres shredded on a spike strip: a new set comes with it)
    const shredded = S.v.burst;
    S.v.repair();
    if (shredded) Wear.newSet(S.v);
    S.spent += p; S.n++;
    this.applyNow(S.cur);
    Audio.cash(); Audio.wrench && Audio.wrench();
    this.flash(p ? `Repaired · ${fmtMoney(p)}` : `Repaired · free (${S.g.home ? Household.mechName() : Perks.who('repair')} did it)`, 'ok');
    this.top().sel = 0;
    this.render();
  },
  // plate text: typed into the row, bought with Enter
  buyText(slot, raw) {
    const S = this.session, t = String(raw || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, 8);
    if (!t) { this.flash('Type something for the plate', 'bad'); return; }
    if (t === (S.cur.plateText || '')) { this.flash('That\'s what it says now', ''); return; }
    const p = this.price(slot, { price: slot.price, val: t });
    if (!Money.can(p)) { this.flash(`Not enough money (${fmtMoney(p)})`, 'bad'); Audio.dry(); return; }
    Money.pay(p);
    const next = msClone(S.cur); next.plateText = t;
    this.commit(next, p, slot);
    this.flash(`New plates: ${t} · ${fmtMoney(p)}`, 'ok');
    this.render();
  },
  persist(v) {
    if (!v || !v.owned || !Save.d.home) return;
    const c = Save.d.home.cars.find(k => k.id === v.owned);
    if (c) { c.mods = msClone(v.mods); c.color = (v.mods && v.mods.color0) || v.color; }
  },
  flash(text, cls) { const S = this.session; if (!S) return; S.flash = { text, cls, t: performance.now() }; this.renderInfo(); },
  // ---------- drawing the menu ----------
  render() {
    const S = this.session, e = this.el; if (!S || !e) return;
    const T = this.top(), rows = this.rows();
    T.sel = clamp(T.sel, 0, Math.max(0, rows.length - 1));
    const path = [];
    for (const L of S.stack.slice(1)) path.push(L.t === 'sec' ? MS_SECTIONS.find(s => s.id === L.id).name : (this.slot(L.id) || {}).name);
    e.crumb.querySelector('span').textContent = path.length ? path.join(' › ') : 'Choose the work';
    e.back.textContent = S.stack.length > 1 ? '‹ Back' : '‹ Drive out';
    e.rows.innerHTML = '';
    const sl = T.t === 'slot' ? this.slot(T.id) : null;
    if (sl && sl.kind === 'grid') {
      const grid = document.createElement('div'); grid.className = 'msGrid'; grid.style.gridTemplateColumns = `repeat(${sl.cols || 8}, 1fr)`;
      rows.forEach((r, i) => {
        const c = document.createElement('div');
        c.className = 'msSw' + (i === T.sel ? ' sel' : '') + (r.fit ? ' fit' : '') + (r.label ? ' num' : '');
        if (r.sw) c.style.background = r.sw;
        if (r.label) c.textContent = r.label;
        c.title = r.name;
        c.onmouseenter = () => this.hover(i);
        c.onclick = () => { this.hover(i); r.act(); };
        grid.append(c);
      });
      e.rows.append(grid);
    } else if (sl && sl.kind === 'text') {
      const row = document.createElement('div'); row.className = 'msRow sel msTextRow';
      const inp = document.createElement('input'); inp.className = 'msText'; inp.maxLength = 8; inp.spellcheck = false; inp.value = S.cur.plateText || ''; inp.placeholder = 'YOUR TEXT';
      inp.oninput = () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''); const m = msClone(S.cur); m.plateText = inp.value.trim() || S.cur.plateText; S.pend = m; S.pendT = 0.25; };
      inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); this.buyText(sl, inp.value); } };
      const b = document.createElement('button'); b.className = 'msBuy'; b.textContent = fmtMoney(this.price(sl, { price: sl.price, val: '' }));
      b.onclick = () => this.buyText(sl, inp.value);
      row.append(inp, b); e.rows.append(row);
      setTimeout(() => { if (this.session && this.top() === T) { inp.focus(); inp.select(); } }, 30);
    } else {
      rows.forEach((r, i) => {
        const row = document.createElement('div');
        row.className = 'msRow' + (i === T.sel ? ' sel' : '') + (r.leave ? ' leave' : '');
        const sw = document.createElement('i'); sw.className = r.sw ? 'sw' : 'nosw'; if (r.sw) sw.style.background = r.sw;
        const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name;
        if (r.house && !r.opt) { const h = document.createElement('b'); h.className = 'house'; h.textContent = '−25%'; nm.append(h); }
        const pr = document.createElement('span'); pr.className = 'p';
        if (r.opt) {
          if (r.fit) { pr.textContent = 'Fitted ✓'; pr.classList.add('fit'); }
          else if (!r.price) pr.textContent = r.full ? '' : 'Free';
          else { if (r.house) { const s = document.createElement('s'); s.textContent = fmtMoney(r.full); pr.append(s); } pr.append(fmtMoney(r.price)); if (!Money.can(r.price)) pr.classList.add('no'); }
        } else pr.textContent = r.right || '';
        if (r.arrow) { const a = document.createElement('span'); a.className = 'arrow'; a.textContent = '›'; pr.append(a); }
        row.append(sw, nm, pr);
        row.onmouseenter = () => this.hover(i);
        row.onclick = () => { this.hover(i); r.act(); };
        e.rows.append(row);
      });
    }
    // keep the selection in view
    const selEl = e.rows.querySelector('.sel'); if (selEl && selEl.scrollIntoView) selEl.scrollIntoView({ block: 'nearest' });
    e.keys.innerHTML = sl && sl.kind === 'grid' ? '<span><span class="key">↑↓←→</span> choose</span><span><span class="key">Enter</span> buy</span><span><span class="key">Esc</span> back</span><span>drag: look round</span>'
      : sl && sl.kind === 'text' ? '<span>type the text</span><span><span class="key">Enter</span> buy</span><span><span class="key">Esc</span> back</span>'
      : `<span><span class="key">↑↓</span> choose</span><span><span class="key">Enter</span> ${T.t === 'slot' ? 'buy' : 'open'}</span><span><span class="key">Esc</span> ${S.stack.length > 1 ? 'back' : 'drive out'}</span><span><span class="key">A D</span> or drag: turn</span>`;
    this.renderInfo();
  },
  hover(i) { const T = this.top(); if (T.sel === i) return; T.sel = i; this.mark(false); this.onSel(); },
  renderInfo() {
    const S = this.session, e = this.el; if (!S || !e) return;
    const r = this.rows()[this.top().sel];
    const f = S.flash && performance.now() - S.flash.t < 2600 ? S.flash : null;
    let h = '';
    if (f) h = `<div class="${f.cls}">${f.text}</div>`;
    else if (r) h = `<div>${r.text ? r.slot.name : r.name}</div>`;
    if (r && r.desc) h += `<div class="d">${r.desc}</div>`;
    if (r && r.opt && r.house && r.price) h += `<div class="d hs">${S.g.name}'s specialty: a quarter off</div>`;
    e.info.innerHTML = h;
    if (f) { clearTimeout(this._fT); this._fT = setTimeout(() => { if (this.session) this.renderInfo(); }, 2700); }
  },
  // ---------- keys (from Game.onKey while a visit is on): true if used ----------
  key(code, e) {
    const S = this.session;
    if (!S) return false;
    if (S.ph !== 'menu') return code !== 'KeyP';
    const T = this.top(), sl = T.t === 'slot' ? this.slot(T.id) : null, grid = sl && sl.kind === 'grid' ? (sl.cols || 8) : 0;
    if (code === 'Escape' || code === 'Backspace') { this.back(); return true; }
    if (sl && sl.kind === 'text') return code !== 'KeyP';
    if (code === 'ArrowUp' || code === 'KeyW') { this.move(grid ? -grid : -1); return true; }
    if (code === 'ArrowDown' || code === 'KeyS') { this.move(grid ? grid : 1); return true; }
    if (grid && (code === 'ArrowLeft' || code === 'KeyA')) { this.move(-1); return true; }
    if (grid && (code === 'ArrowRight' || code === 'KeyD')) { this.move(1); return true; }
    if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space' || code === 'KeyE') { if (!e || !e.repeat) this.activate(); return true; }
    if (code === 'ArrowRight' && T.t !== 'slot') { this.activate(); return true; }
    if (code === 'ArrowLeft' && S.stack.length > 1) { this.back(); return true; }
    if (code === 'KeyH') return false;
    return code !== 'KeyP';
  },
  // what the rest of the game shouldn't see while you're in here
  scrub(s) {
    if (!this.session) return;
    s.fire = s.firePressed = s.aim = s.attackPressed = s.kickPressed = s.grenadePressed = s.reloadPressed = false;
    s.wheelHeld = false; s.focusPressed = false; s.maskPressed = false; s.camPressed = false; s.lookBehind = false;
    s.coverPressed = s.crouchPressed = false; s.horn = false; s.enterPressed = false; s.jumpPressed = false; s.boost = false;
    if (s.weaponDelta) { this.zoom += s.weaponDelta; s.weaponDelta = 0; }
    s.weaponSlot = -1;
  },
  hidden() { const S = this.session; return !!S && S.ph !== 'in' && S.ph !== 'open'; },
  hornOn() { return this.hornT > 0; },
  // ---------- the camera: an orbit round the car that stays inside the room ----------
  lookAt(v, along, y) { return [v.cx + Math.sin(v.h) * along, v.y + y, v.cz + Math.cos(v.h) * along]; },
  camera(dt) {
    const S = this.session; if (!S) return false;
    const v = S.v, g = S.g, C = S.cam;
    // the view: the menu's choice (or the hero shot coming in, and back behind the car going out)
    let pre = MS_CAMS[S.ph === 'menu' ? (S.focus || 'hero') : 'hero'], yawT, pitT, distT, lk;
    if (S.ph === 'open') { yawT = v.h + Math.PI; pitT = 0.19; distT = v.t.L + 3.2; lk = this.lookAt(v, 0, 1.3); }
    else { yawT = v.h + pre[0]; pitT = pre[1]; distT = pre[2]; lk = this.lookAt(v, pre[3], pre[4]); }
    // (while the turntable turns, the camera waits where the car will end up facing, and the car swings round into it)
    if (S.ph === 'turn' || S.ph === 'shut') { yawT = S.hOut + pre[0]; lk = [v.cx, v.y + pre[4], v.cz]; }
    if (S.ph === 'menu') {
      const mx = Input.mdx, my = Input.mdy;
      if (Math.abs(mx) + Math.abs(my) > 0.3) { C.yaw -= mx * 0.0045; C.pitch = clamp(C.pitch + my * 0.0035, -0.04, 1.0); C.free = 1; }
      const T = this.top(), sl = T.t === 'slot' ? this.slot(T.id) : null, turn = !(sl && (sl.kind === 'grid' || sl.kind === 'text'));
      if (turn && (Input.keys.has('KeyA') || Input.keys.has('ArrowLeft'))) { C.yaw += 1.5 * dt; C.free = 1; }
      if (turn && (Input.keys.has('KeyD') || (Input.keys.has('ArrowRight') && T.t === 'slot'))) { C.yaw -= 1.5 * dt; C.free = 1; }
      if (this.zoom) { C.dist = clamp(C.dist * Math.pow(1.12, this.zoom), 2.4, 9.5); this.zoom = 0; C.free = 1; }
    } else this.zoom = 0;
    if (!C.free) {
      const k = S.ph === 'turn' ? 1.2 : 2.6;
      C.yaw = dampAngle(C.yaw, yawT, k, dt); C.pitch = damp(C.pitch, pitT, k, dt); C.dist = damp(C.dist, distT, k, dt);
    }
    for (let i = 0; i < 3; i++) C.look[i] = damp(C.look[i], lk[i], 4, dt);
    // out along the view, but no further than the walls (and under the ceiling)
    const cp = Math.cos(C.pitch), dx = Math.sin(C.yaw) * cp, dy = Math.sin(C.pitch), dz = Math.cos(C.yaw) * cp;
    const r = g.bayRect, m = 0.32;
    let d = C.dist;
    if (r) {
      const L = C.look;
      if (dx > 1e-4) d = Math.min(d, (r.x1 - m - L[0]) / dx); else if (dx < -1e-4) d = Math.min(d, (r.x0 + m - L[0]) / dx);
      if (dz > 1e-4) d = Math.min(d, (r.z1 - m - L[2]) / dz); else if (dz < -1e-4) d = Math.min(d, (r.z0 + m - L[2]) / dz);
      d = Math.max(1.2, d);
    }
    // (your workshop at home stands on the estate's terrace, its ceiling under the gallery's roof)
    const fy = g.home ? EST.y : CURB, cl = g.home ? EST.gallery.h - 0.3 : GAR.CL;
    const x = C.look[0] + dx * d, y = clamp(C.look[1] + dy * d, fy + 0.3, fy + cl - 0.3), z = C.look[2] + dz * d;
    camera.position.set(x, y, z);
    camera.lookAt(C.look[0], C.look[1], C.look[2]);
    // the car in the clear part of the screen beside the menu (a lens shift, so the verticals stay vertical)
    const W = renderer.domElement.clientWidth || innerWidth, Hh = renderer.domElement.clientHeight || innerHeight;
    const pr = S.ph === 'menu' && this.el && !this.el.box.hidden ? this.el.box.getBoundingClientRect().right : 0;
    S.shift = damp(S.shift || 0, Math.min(pr, W * 0.45) * 0.5, 5, dt);
    if (S.shift > 0.5) camera.setViewOffset(W, Hh, -S.shift, 0, W, Hh); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
    const fov = S.ph === 'open' ? (Save.d.settings.fov || 62) : 56;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, 3, dt); camera.updateProjectionMatrix(); FX.resize(); }
    CameraRig.tx = C.look[0]; CameraRig.ty = C.look[1]; CameraRig.tz = C.look[2];
    if (typeof updateFoliage === 'function') updateFoliage(x, y, z, v.cx, v.cz);
    return true;
  },
  // the light over the turntable (the player's headlight spot, borrowed while the door's down)
  keyLight(sp) {
    const S = this.session; if (!S || S.ph === 'in' || S.ph === 'open') return false;
    const g = S.g;
    const fy = g.home ? EST.y : CURB, cl = g.home ? EST.gallery.h - 0.3 : GAR.CL;
    sp.position.set(g.tt[0], fy + cl - 0.25, g.tt[1]);
    sp.target.position.set(g.tt[0], fy, g.tt[1]); sp.target.updateMatrixWorld();
    sp.angle = 1.05; sp.penumbra = 0.85; sp.distance = 16; sp.decay = 1.2;
    sp.intensity = damp(sp.intensity, 34, 3, Game.rawDt || 1 / 60);
    return true;
  },
  // ---------- a studio's reflections on the car: dark walls, big soft lights overhead and down the sides ----------
  studioEnv() {
    if (this._env) return this._env;
    const es = new THREE.Scene(), disp = [];
    const mat = c => { const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }); disp.push(m); return m; };
    const room = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 18), mat(new THREE.Color(0.075, 0.08, 0.09))); room.position.y = 2.4; es.add(room); disp.push(room.geometry);
    const flo = new THREE.Mesh(new THREE.PlaneGeometry(14, 18).rotateX(-Math.PI / 2), mat(new THREE.Color(0.16, 0.16, 0.17))); flo.position.y = -0.55; es.add(flo); disp.push(flo.geometry);
    const panel = (w, h, x, y, z, rx, ry, c) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(c)); p.position.set(x, y, z); p.rotation.set(rx, ry, 0, 'YXZ'); es.add(p); disp.push(p.geometry); };
    panel(3.4, 7.5, 0, 5.2, 0, Math.PI / 2, 0, new THREE.Color(6, 6, 6.2));
    panel(0.45, 13, -3.0, 5.1, 0, Math.PI / 2, 0, new THREE.Color(3.6, 3.7, 4));
    panel(0.45, 13, 3.0, 5.1, 0, Math.PI / 2, 0, new THREE.Color(3.6, 3.7, 4));
    panel(9, 0.5, 0, 2.6, -8.9, 0, 0, new THREE.Color(2.8, 2.8, 2.9));
    panel(9, 0.5, 0, 2.6, 8.9, 0, Math.PI, new THREE.Color(2.6, 2.3, 1.9));
    panel(0.5, 3.6, 6.9, 2.6, -2.5, 0, -Math.PI / 2, new THREE.Color(2.4, 2.5, 2.8));
    panel(0.5, 3.6, -6.9, 2.6, 2.5, 0, Math.PI / 2, new THREE.Color(2.4, 2.5, 2.8));
    const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
    const cam = new THREE.CubeCamera(0.1, 60, rt); cam.position.set(0, 0.9, 0);
    cam.update(renderer, es);
    this._envRT = World.pmrem.fromCubemap(rt.texture);
    this._env = this._envRT.texture;
    rt.dispose(); for (const d of disp) d.dispose();
    return this._env;
  },
  // on: the car (and its wheels) reflect the studio; off: everything goes back to the sky
  studio(on) {
    this._sw = this._sw || new Set();
    if (!on) { for (const m of this._sw) m.envMap = World.envMap; this._sw.clear(); return; }
    const S = this.session; if (!S) return;
    const env = this.studioEnv();
    const swap = m => { if (m && m.envMap && m.envMap !== env) { m.envMap = env; this._sw.add(m); } };
    const visit = o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(swap); };
    S.v.group.traverse(visit);
    if (S.g.showV && !S.g.showV.removed) S.g.showV.group.traverse(visit);
    for (const k in Vehicles.rimMeshes) visit(Vehicles.rimMeshes[k]);
    for (const k in Vehicles.tireMeshes) visit(Vehicles.tireMeshes[k]);
  },
  // ---------- in a car out front: what to do ----------
  prompt(key) {
    if (this.session || Player.state !== 'car') return null;
    const v = Player.vehicle;
    for (const g of this.list) {
      if (d2(v.cx, v.cz, g.doorPt[0], g.doorPt[1]) > 30 * 30) continue;
      if (g.refused) return `${g.name}: ${g.refused}`;
      if (this.inside(g, v.cx, v.cz, 0)) return g.cool ? null : 'Stop on the turntable';
      if (this.inFront(g, v.cx, v.cz, 14) && modable(v)) return `${g.name}: drive in through the open door`;
    }
    return null;
  },
  blips() {
    return this.list.map(g => ({ x: g.mouth[0], z: g.mouth[1], wrench: true, color: '#56d6e8', small: true, name: g.name, desc: `Tuning garage · ${g.site.specName}: 25% off` }));
  },
});
