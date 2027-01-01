// ============================================================
// People: pedestrians, drivers and passengers, the player on foot,
// fist fights, ragdolls, getting in and out of cars
// ============================================================

// ---------- sidewalk loops around each block ----------
const blockGrid = [];
function initBlockGrid() {
  for (const b of City.blocks) {
    b.rx0 = b.x0 + 2.2; b.rx1 = b.x1 - 2.2; b.rz0 = b.z0 + 2.2; b.rz1 = b.z1 - 2.2;
    b.w = b.rx1 - b.rx0; b.dd = b.rz1 - b.rz0; b.per = 2 * (b.w + b.dd);
    // (a superblock, the Central Green or the stadium: the one block in each of its cells)
    if (b.cells) { for (const [i, j] of b.cells) blockGrid[j * NX + i] = b; }
    else blockGrid[b.bj * NX + b.bi] = b;
  }
}
function blockAt(x, z) {
  const i = Math.floor(x / P), j = Math.floor(z / P);
  if (i < 0 || j < 0 || i >= NX || j >= NZ) return null;
  return blockGrid[j * NX + i] || null;
}
function ringPos(b, s, out) {
  s = ((s % b.per) + b.per) % b.per;
  if (s < b.w) { out.x = b.rx0 + s; out.z = b.rz0; out.h = Math.PI / 2; }
  else if (s < b.w + b.dd) { out.x = b.rx1; out.z = b.rz0 + (s - b.w); out.h = 0; }
  else if (s < 2 * b.w + b.dd) { out.x = b.rx1 - (s - b.w - b.dd); out.z = b.rz1; out.h = -Math.PI / 2; }
  else { out.x = b.rx0; out.z = b.rz1 - (s - 2 * b.w - b.dd); out.h = Math.PI; }
  return out;
}
function ringProject(b, x, z) {
  const cx = clamp(x, b.rx0, b.rx1), cz = clamp(z, b.rz0, b.rz1);
  const dN = Math.abs(cz - b.rz0), dS = Math.abs(cz - b.rz1), dW = Math.abs(cx - b.rx0), dE = Math.abs(cx - b.rx1);
  const m = Math.min(dN, dS, dW, dE);
  if (m === dN) return cx - b.rx0;
  if (m === dE) return b.w + (cz - b.rz0);
  if (m === dS) return b.w + b.dd + (b.rx1 - cx);
  return 2 * b.w + b.dd + (b.rz1 - cz);
}
const _rp = { x: 0, z: 0, h: 0 };
// (the squares a query hands back: Bins, one list per kind of query)
const _ccCells = [], _avCells = [], _sepCells = [], _doorShops = [];

// ---------- car seats & doors ----------
const _sa = new THREE.Vector3(), _sb = new THREE.Vector3(), _sv = new THREE.Vector3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _pv = new THREE.Vector3();
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
// root for someone sitting in a car (side 1 = driver, -1 = front passenger)
function seatRoot(out, v, side, S) {
  const s = v.model.seat;
  _m1.makeScale(S, S, S).setPosition(side * s[0], s[1], s[2]);
  return out.multiplyMatrices(v.body.matrixWorld, _m1);
}
// where you stand to use a door (side 1 = driver's door)
function doorSpot(v, side) { return v.local(side * (v.t.Wd / 2 + 0.5), v.model.door.zb - 0.22); }
// heading that faces the car from that side
const faceCarH = (v, side) => v.h - side * Math.PI / 2;
// part-way between standing at (sx,sy,sz,sh) and sitting in the seat: u = 0 standing, 1 seated
function blendRoot(out, v, side, S, sx, sy, sz, sh, u) {
  seatRoot(_m2, v, side, S).decompose(_sa, _qa, _sv);
  rootMatrix(out, sx, sy, sz, sh, S).decompose(_sb, _qb, _sv);
  _sb.lerp(_sa, u); _qb.slerp(_qa, u);
  return out.compose(_sb, _qb, _sv.set(S, S, S));
}

// ---------- shared body helpers ----------
const Body = {
  ragdoll(a, vx, vy, vz, spin = 0.6) {
    // (someone knocked down before they were ever drawn: stand their skeleton where they are first)
    const J = a.rig.pts;
    if (J[J_PEL * 3] === 0 && J[J_PEL * 3 + 1] === 0 && J[J_PEL * 3 + 2] === 0) a.rig.fk(a.anim.p, rootMatrix(a.rig.root, a.x, a.y, a.z, a.h, a.rig.S));
    if (!a.rd) a.rd = new Ragdoll(a.rig);
    a.rd.init(vx, vy, vz, spin);
    a.rd.onImpact = sp => Audio.bodyFall(a.x, a.z, Math.min(1, sp / 9));
    a.rag = true;
    if (a === Player && typeof Laundry !== 'undefined') Laundry.fell();   // (on the ground: dust and dirt on the clothes)
    const an = a.anim; an.atk = null; an.clip = null; an.freeze = 0; an.block = 0; an.guard = 0; an.r.fill(0);
    a.rig.blendT = 1;
  },
  stepRagdoll(a, dt) {
    a.rd.update(dt);
    a.rd.writeRig();
    const p = a.rd.p;
    // (V65: groundAt: lying on a road deck, on the deck)
    a.x = p[J_PEL * 3]; a.z = p[J_PEL * 3 + 2]; a.y = groundAt(a.x, a.z, p[J_PEL * 3 + 1]);
    return a.rd.settled;
  },
  getUp(a) {
    const f = a.rd.facing();
    a.x = f.x; a.z = f.z; a.h = f.h; a.y = groundAt(a.x, a.z, a.y);
    a.rag = false;
    a.rig.startBlend(0.45);
    a.anim.playClip(f.back ? 'getupBack' : 'getupFront');
    a.anim.amp = 0; a.anim.guard = 0; a.anim.hands = 0; a.anim.cower = 0; a.anim.reach = 0;
  },
  // push someone on their feet out of every car footprint; returns the car if it hit them hard,
  // true if they were only nudged aside, false if nothing touched them
  carContact(a, r) {
    let pushed = false;
    // (only the cars binned near them: Bins, rebuilt as the cars finish moving each frame)
    const cells = Bins.carsNear(a.x, a.z, Bins.carReach + 2.5, _ccCells);
    for (let ci = 0; ci < cells.length; ci++) for (const v of cells[ci]) {
      // (a friend's car: in their city, not among the people of this one, you included: V67)
      if (v.removed || v.remote) continue;
      const dx = a.x - v.cx, dz = a.z - v.cz;
      if (dx * dx + dz * dz > (v.radius + 0.8) ** 2) continue;
      if (Math.abs(a.y - v.y) > 1.6) continue;
      const sh = Math.sin(v.h), ch = Math.cos(v.h);
      const lx = dx * ch - dz * sh, lz = dx * sh + dz * ch;
      const hx = v.t.Wd / 2 + r, hz = v.t.L / 2 + r;
      if (Math.abs(lx) > hx || Math.abs(lz) > hz) continue;
      const rel = Math.hypot(v.vx - (a.vx || 0), v.vz - (a.vz || 0));
      if (v.speed > 3.2 && rel > 3.2) return v;
      let nlx = lx, nlz = lz;
      if (Math.abs(lx) / hx > Math.abs(lz) / hz) nlx = lx > 0 ? hx : -hx; else nlz = lz > 0 ? hz : -hz;
      a.x = v.cx + nlx * ch + nlz * sh; a.z = v.cz - nlx * sh + nlz * ch;
      pushed = true;
    }
    return pushed;
  },
  // knocked flying by a car
  hitByCar(a, v) {
    const sp = v.speed;
    Body.ragdoll(a, v.vx * 0.92 + rand(-0.6, 0.6), 1.2 + sp * 0.16, v.vz * 0.92 + rand(-0.6, 0.6), 1);
    Audio.thud(a.x, a.z);
    v.vx *= 0.96; v.vz *= 0.96;
    return sp;
  },
};

// ---------- fist fights ----------
const Fight = {
  facing(a, x, z) { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz) || 1; return (dx * Math.sin(a.h) + dz * Math.cos(a.h)) / d; },
  hittable(t) { return t && !t.removed && !t.rag && t.state !== 'getup' && t.state !== 'leavecar' && !(t === Player && Player.state !== 'foot'); },
  // the blow lands now: whoever is in front and within reach takes it
  strike(att) {
    const A = att.anim.atk;
    if (!A) return null;
    const fx = Math.sin(att.h), fz = Math.cos(att.h);
    const list = att === Player ? Peds.list : [Player];
    let best = null, bd = A.reach + 0.3;
    for (const t of list) {
      if (t === att || !this.hittable(t)) continue;
      const dx = t.x - att.x, dz = t.z - att.z, d = Math.hypot(dx, dz);
      if (d > bd || Math.abs(t.y - att.y) > 1.2) continue;
      if (d > 0.25 && (dx * fx + dz * fz) / d < 0.5) continue;
      best = t; bd = d;
    }
    if (best) this.land(att, best, A, fx, fz);
    return best;
  },
  land(att, vic, A, fx, fz) {
    const va = vic.anim;
    let blocked = va.block > 0.5 && this.facing(vic, att.x, att.z) > 0.3;
    // a kick smashes through a guard
    const broke = blocked && A.leg;
    if (broke) { blocked = false; vic.blocking = 0; va.block = 0; }
    // the player's punches get heavier with the strength skill, and land a little softer on them
    const str = Skills.get('strength') / 100;
    const scale = att === Player ? 0.85 + 0.5 * str : (att.cop ? 0.65 : att.tough ? 0.55 : 0.4) * (vic === Player ? 1.1 - 0.3 * str : 1);
    const dmg = A.dmg * scale * (blocked ? 0.15 : broke ? 0.6 : 1);
    if (att === Player && !blocked) Skills.add('strength', 0.2);
    att.anim.freeze = blocked ? 0.035 : 0.08; va.freeze = blocked ? 0.035 : 0.08;
    const pt = A.leg ? att.rig.toe[1] : att.rig.fist[A.side === 1 ? 1 : 0];
    if (blocked) {
      va.jolt(0.4, 0, 0, -1.6, 0, 0);
      vic.shove(fx * (0.6 + A.push * 0.3), fz * (0.6 + A.push * 0.3));
      Audio.block(pt.x, pt.z);
    } else {
      const sg = A.side === 0 ? 1 : -1;
      if (A.kind === 'head') va.jolt(-7.5, sg * 2.5, sg * 1.5, -2.4, sg * 1.2, 0);
      else if (A.kind === 'side') va.jolt(-1.5, sg * 9.5, sg * 4.5, -0.6, sg * 3.2, sg * 1.6);
      else if (A.kind === 'chin') va.jolt(-10, 0, 0, -3.8, 0, 0);
      else va.jolt(3, 0, 0, 7, 0, 0);
      vic.shove(fx * A.push, fz * A.push);
      vic.stun = Math.max(vic.stun || 0, A.kind === 'body' ? 0.6 : 0.34);
      Audio.punch(pt.x, pt.z, A.kind === 'body' ? 1 : A.dmg / 20);
      FX.impact(pt.x, pt.y, pt.z);
    }
    if (vic === Player || att === Player) FX.shake = Math.max(FX.shake, blocked ? 0.06 : 0.16 + A.dmg * 0.007);
    vic.takeHit(dmg, att, A, fx, fz, blocked);
  },
};

// ---------- pedestrians ----------
let pedUid = 1;
class Ped {
  constructor(x, z, opts = {}) {
    this.id = pedUid++;
    this.x = x; this.z = z; this.y = groundHeight(x, z); this.h = opts.h || 0;
    this.vx = 0; this.vz = 0; this.pvx = 0; this.pvz = 0;
    this.cop = !!opts.cop;
    this.look = fillLook(this.cop ? Object.assign({}, LOOK_COP, { skin: pick(SKIN) }) : opts.look);
    this.slot = Humans.alloc(this.look);
    this.rig = new Rig(this.look);
    this.anim = new Anim();
    this.anim.sway = this.look.fem ? 1.8 : 1;
    // (folded arms would sink into a big belly)
    if (this.anim.stance === 'folded' && this.look.shape && this.look.shape[0] > 0.45) this.anim.stance = 'pockets';
    // older people walk a little stooped, with a shorter arm swing
    const ag = this.look.age || 0;
    if (ag > 0.5) { const k = Math.min(1, (ag - 0.5) / 0.5); this.anim.slouch += 0.07 * k; this.anim.armSwing *= 1 - 0.3 * k; this.anim.headDown += 0.05 * k; }
    this.rd = null; this.rag = false;
    this.tough = !this.cop && !opts.tag && Math.random() < 0.3;
    this.maxHp = this.cop ? 120 : this.tough ? 95 : 60;
    this.hp = this.maxHp;
    this.state = opts.state || 'walk';
    this.speed = rand(1.15, 1.6) * (1 - 0.2 * (this.look.age || 0));
    this.t = 0; this.timer = 0; this.stun = 0; this.aggro = 0; this.atkCool = rand(0.4, 1); this.blocking = 0;
    this.block = null; this.s = 0; this.dir = Math.random() < 0.5 ? 1 : -1;
    this.tag = opts.tag || null;
    this.flee = { x: 0, z: 0 };
    this.target = null;
    this.gs = 0; this.wantH = this.h; this.lod = 0;
    this.dead = false; this.hostile = !!opts.hostile; this.gunType = null; this.gunSlot = -1; this.aimW = 0;
    this.curious = Math.random() < 0.55; this.glance = -99;   // some people look round at you as you pass
    // phone people take calls, text, and now and then put it away
    this.phoneMode = Math.random() < 0.62 ? 'text' : 'call'; this.phoneT = rand(8, 40);
    this.latR = 0;   // walking: how far to the right of the path (keeping right, stepping round people)
    this.group = null; this.chatLook = null;
    if (this.state === 'walk') this.attachToRing();
    Peds.list.push(this);
    if (typeof Brain !== 'undefined' && Save.d.brain && !this.cop) {
      if (!opts.noMind) Brain.adopt(this, opts);
      // (the people made to play a part at a place: the hotel, the pier, the shops and the rest: a mind too, held to
      // the part: they see and hear, duck or run, call the police, remember you, and go back to it after)
      else if (!opts.noBrain && BRAIN_SCRIPTED.has(opts.tag)) Brain.adopt(this, Object.assign({}, opts, { force: true, managed: true, scripted: true }));
    }
  }
  attachToRing() {
    const b = blockAt(this.x, this.z);
    if (!b) { this.state = 'idle'; this.timer = 9999; return; }
    this.block = b; this.s = ringProject(b, this.x, this.z);
    ringPos(b, this.s, _rp);
    if (d2(_rp.x, _rp.z, this.x, this.z) > 4) { this.state = 'goto'; this.target = { x: _rp.x, z: _rp.z, then: 'walk' }; }
    else this.state = 'walk';
    // heading somewhere: which corner of this block to make for
    if (this.nav && this.state === 'walk') Brain.navPlan(this);
  }
  shove(vx, vz) { this.pvx += vx; this.pvz += vz; }
  // stepping into the scene: drawn faint at first, filling in over a moment (Peds.update)
  fadeIn() { this.fadeK = 0; this.rig.fade = 0; }
  // knocked over by a car or a blast
  knock(vx, vz, up, byPlayer) {
    if (this.rag || this.state === 'leavecar') return;
    Body.ragdoll(this, vx, up, vz, 0.8);
    this.state = 'fly';
    this.hp -= 60;
    Peds.scare(this.x, this.z, 30, 6);
    if (this.tag && Missions.onPedHurt) Missions.onPedHurt(this);
  }
  // ----- guns -----
  arm(k, o = {}) {
    Holster.set(this, k);
    const W = WEAPONS[k];
    this.mag = W.mag; this.reloadT = 0;
    this.acc = o.acc || 1; this.dmgScale = o.dmg || 0.42; this.reactT = o.react || rand(0.5, 0.85);
    this.burstN = 0; this.fireCool = rand(0.2, 0.7); this.aimT = 0; this.aimW = 0; this.losT = 0; this.los = false;
    this.coverChance = o.cover !== undefined ? o.cover : 0.55; this.coverT = rand(0.5, 2); this.prefMul = o.pref || rand(0.8, 1.2);
    this.anim.gun = W.two ? 2 : 1;
    return this;
  }
  disarm() { Holster.drop(this); this.anim.gun = 0; this.aimW = 0; }
  // hit by a bullet. returns true if it killed them
  shot(dmg, part, joint, dx, dy, dz, shooter, W) {
    if (this.removed) return false;
    const byPlayer = shooter === Player;
    if (this.dead) { if (this.rag && this.rd) { this.rd.settled = false; this.rd.calm = 0; this.rd.push(joint, dx * 2.2, 0.4, dz * 2.2); } return false; }
    this.hp -= dmg;
    this.lastShotBy = shooter;
    // a paramedic or a firefighter under fire: the whole crew gets out of there
    if (this.job && this.job.C && !this.job.C.done) Emergency.end(this.job.C, true);
    // shooting back at someone who is shooting at you isn't something the police chase you for
    // (V179: nor is a gang beef: the turf crews are fair game)
    const fair = this.hostile && !this.cop || this.fairGame || (this.lastShotAtPlayer !== undefined && Game.time - this.lastShotAtPlayer < 10 && !this.cop);
    if (byPlayer && !fair) Police.crime(this.cop ? 'shootCop' : 'shootPed', this.x, this.z);
    if (this.hp <= 0) {
      this.die(dx, dy, dz, joint, W ? W.dmg * (W.pellets || 1) : 30);
      if (byPlayer) { if (!fair) Police.crime(this.cop ? 'killCop' : 'killPed', this.x, this.z); Game.stat('kills'); }
      return true;
    }
    if (this.rag) { if (this.rd) { this.rd.settled = false; this.rd.calm = 0; this.rd.push(joint, dx * 2, 0.3, dz * 2); } return false; }
    const a = this.anim, sg = Math.random() < 0.5 ? 1 : -1;
    if (part === 'head') a.jolt(-7, sg * 3, sg * 2, -2, 0, 0);
    else if (part === 'torso') a.jolt(-2, sg * 1.5, 0, 4.5, sg * 3, sg * 1.5);
    else a.jolt(-1, 0, 0, 1.5, sg * 2.5, 0);
    this.stun = Math.max(this.stun, 0.3);
    this.shove(dx * 0.7, dz * 0.7);
    // a bullet in the leg can drop someone
    if (part === 'leg' && Math.random() < 0.3 && this.state !== 'leavecar') { Body.ragdoll(this, dx * 1.2, 0.3, dz * 1.2, 0.4); this.state = 'fly'; this.timer = 0; }
    if (this.cop) { this.aggro = 30; if (byPlayer) this.drawGun(); }
    else if (this.hostile || this.gunType) { this.aggro = 30; this.aimT = Math.max(this.aimT || 0, 0.3); }
    else if (this.tag === 'mission') { if (this.state === 'wait') this.crouched = true; }
    else if (this.state !== 'fly') { this.state = 'flee'; this.timer = rand(8, 12); this.flee.x = shooter ? shooter.x : this.x; this.flee.z = shooter ? shooter.z : this.z; this.panic = true; this.hands = false; }
    if (this.tag && Missions.onPedHurt) Missions.onPedHurt(this);
    return false;
  }
  die(dx, dy, dz, joint, power) {
    if (this.dead) return;
    this.dead = true; this.hp = 0; this.hostile = false; this.aggro = 0; this.deadT = 0;
    if (this.gunType) { Pickups.drop(this.x, this.z, this.gunType, Math.max(this.mag || 0, WEAPONS[this.gunType].box)); this.disarm(); }
    if (!this.rag) Body.ragdoll(this, dx * 0.5, 0, dz * 0.5, 0.2);
    const k = clamp(power / 32, 0.6, 2.4);
    this.rd.push(joint, dx * 3 * k, dy * 2 * k + 0.2, dz * 3 * k);
    // the knees give way
    this.rd.push(J_KNL, dx * 0.6, -0.8, dz * 0.6); this.rd.push(J_KNR, dx * 0.6, -0.8, dz * 0.6);
    this.state = 'dead';
    Peds.scare(this.x, this.z, 30, 8);
    if (this.tag && Missions.onPedHurt) Missions.onPedHurt(this);
  }
  drawGun() {
    if (this.gunType || !this.cop) return;
    const lvl = Police.heatLevel;
    this.arm(lvl >= 4 ? pick(['pistol', 'shotgun', 'rifle', 'smg']) : 'pistol', { acc: 1, dmg: 0.4, cover: 0.5 });
  }
  takeHit(dmg, att, A, fx, fz, blocked) {
    this.hp -= dmg;
    // a fighter who eats two in a row covers up and looks for a counter
    if (!blocked) {
      this.hitStreak = this.t - (this.lastHitT || -9) < 1.4 ? (this.hitStreak || 0) + 1 : 1;
      this.lastHitT = this.t;
      if (this.hitStreak >= 2 && (this.tough || this.cop) && Math.random() < 0.55) { this.blocking = 0.95; this.atkCool = Math.min(this.atkCool, 0.15); }
    }
    // (a thief you're stopping, or someone who came at you first: fair game, nobody calls that in)
    if (att === Player && !this.fairGame) {
      if (this.mind) Brain.struck(this);
      Police.crime(this.cop ? 'punchCop' : 'punch', this.x, this.z);
      Peds.scare(this.x, this.z, 16, 6, this);
    }
    if (this.hp <= 0) {
      const k = 2.2 + A.push;
      Body.ragdoll(this, fx * k, 0.6, fz * k, A.kind === 'body' ? 0.5 : -0.4);
      if (A.kind !== 'body') this.rd.push(J_HEAD, fx * 4, 1, fz * 4); else this.rd.push(J_NECK, fx * 3, 0, fz * 3);
      this.state = 'fly'; this.ko = true;
      if (!this.cop) this.aggro = 0;
      if (att === Player) Game.stat('kos');
      if (this.tag && Missions.onPedHurt) Missions.onPedHurt(this);
      return;
    }
    if (this.cop) { this.aggro = 12; return; }
    if (this.job && this.job.C && !this.job.C.done) Emergency.end(this.job.C, true);
    if (this.tag && this.tag !== 'shop' && this.tag !== 'life') return;
    if (this.mind) { this.mind.react = null; this.calling = false; }
    if (this.tough && this.hp > this.maxHp * 0.3) { this.state = 'fight'; this.aggro = 20; if (this.mind && Math.random() < 0.6) Brain.bark(this, pick(['Big mistake.', 'Oh, you\'re done.', 'Come on then!', 'You\'ll regret that.']), 2, 'angry'); }
    else if (this.state !== 'fight' || this.hp < this.maxHp * 0.3) { this.state = 'flee'; this.timer = rand(6, 10); this.flee.x = att.x; this.flee.z = att.z; this.hands = Math.random() < 0.3; }
  }
  update(dt, lodSkip) {
    this.t += dt;
    const a = this.anim;
    const px = this.x, pz = this.z;
    if (this.rag) {
      const done = Body.stepRagdoll(this, dt);
      if (this.dead) { this.deadT += dt; return; }
      if (this.gunType) Holster.place(this, true);
      if (this.state === 'fly' && done) { this.state = 'down'; this.timer = this.ko ? rand(6, 10) : rand(2.5, 5); }
      if (this.state === 'down') {
        this.timer -= dt;
        if (this.timer <= 0) {
          Body.getUp(this); this.state = 'getup';
          this.hp = Math.max(this.hp, this.maxHp * 0.4); this.ko = false;
        }
      }
      return;
    }
    this.stun = Math.max(0, this.stun - dt);
    this.aggro = Math.max(0, this.aggro - dt);
    if (this.bench && this.state !== 'sit') this.standUp();
    let moving = false, run = 0, want = 0;
    switch (this.state) {
      case 'party': this.wantH = this.partyH; break;
      case 'walk': {
        const b = this.block;
        if (!b) { this.state = 'idle'; break; }
        const prev = this.s;
        this.s += this.dir * this.speed * (this.hurry || 1) * dt;
        const corners = [0, b.w, b.w + b.dd, 2 * b.w + b.dd, b.per];
        for (let c = 0; c < corners.length; c++) {
          const cs = corners[c];
          if ((prev - cs) * (this.s - cs) < 0 || (this.dir > 0 && prev < cs && this.s >= cs)) {
            if (this.nav) { const ax = Brain.navCorner(this, c % 4); if (ax) this.tryCross(c % 4, ax); }
            else if (Math.random() < 0.32) this.tryCross(c % 4);
            break;
          }
        }
        if (this.state !== 'walk') break;
        this.s = ((this.s % b.per) + b.per) % b.per;
        if (this.nav) { Brain.navStep(this); if (this.state !== 'walk') break; }
        ringPos(b, this.s, _rp);
        this.wantH = _rp.h + (this.dir < 0 ? Math.PI : 0);
        this.avoid(dt);
        {
          // the path's offset swings round at corners: ease onto it rather than jump
          const tx = _rp.x - Math.cos(this.wantH) * this.latR, tz = _rp.z + Math.sin(this.wantH) * this.latR;
          const ex = tx - this.x, ez = tz - this.z;
          if (ex * ex + ez * ez > 4) { this.x = tx; this.z = tz; }
          else { const k = 1 - Math.exp(-10 * dt); this.x += ex * k; this.z += ez * k; }
        }
        if (!this.jogger && !this.nav && !this.beat && Math.random() < dt * 0.02) { this.state = 'idle'; this.timer = rand(2, 6); }
        break;
      }
      case 'idle':
        this.timer -= dt;
        if (this.timer <= 0) { if (this.block) this.state = 'walk'; else this.attachToRing(); }
        break;
      case 'sit': {
        // on a bench (Peds.trySit put them there)
        const B = this.bench;
        if (!B || !B.s.alive) { this.standUp(); break; }
        this.x = B.x; this.z = B.z; this.wantH = B.h;
        break;
      }
      case 'xwait': {
        // waiting at the curb for the cross traffic to stop
        const W = this.xwait;
        if (!W) { this.attachToRing(); break; }
        W.t += dt;
        this.wantH = Math.atan2(W.plan.x - this.x, W.plan.z - this.z);
        const go = Signals.state(W.n, W.conflict) === 2 && Signals.state(W.n, W.conflict, Game.time + 8) === 2;
        if (go || W.t > 45) { this.state = 'cross'; this.target = W.plan; this.xwait = null; }
        break;
      }
      case 'chat': {
        // standing in a little group on the sidewalk, facing the middle (Peds.updateGroups runs the talk)
        const G = this.group;
        if (!G) { this.leaveChat(); break; }
        this.wantH = Math.atan2(G.cx - this.x, G.cz - this.z);
        break;
      }
      case 'goto':
      case 'cross': {
        const tg = this.target;
        const dx = tg.x - this.x, dz = tg.z - this.z, dd = Math.hypot(dx, dz);
        const sp = this.state === 'cross' ? this.speed * 1.25 : this.speed * (tg.run ? 3.2 : 1);
        if (dd < 0.3) {
          if (tg.next) { this.target = tg.next; this.lastDD = undefined; this.stuckT = 0; }
          else if (tg.then === 'walk') { this.attachToRing(); this.state = 'walk'; }
          else if (tg.then === 'done') this.state = 'wait';
          else if (tg.then === 'stand') this.state = 'stand';
          else if (tg.then === 'remove') { this.remove(); return; }
          else if (tg.then === 'bathe') this.state = 'bathe';
          else if (tg.then === 'brain') { this.state = 'idle'; this.timer = 1e9; Brain.arrived(this); }
          else { this.state = 'idle'; this.timer = 2; }
        } else {
          if (this.lastDD !== undefined && this.lastDD - dd < sp * dt * 0.3) this.stuckT = (this.stuckT || 0) + dt; else this.stuckT = 0;
          this.lastDD = dd;
          let mx = dx / dd, mz = dz / dd;
          if (this.stuckT > 0.4) { const side = (this.id % 2 ? 1 : -1); mx = mx * 0.3 - dz / dd * side; mz = mz * 0.3 + dx / dd * side; }
          this.x += mx * Math.min(dd, sp * dt); this.z += mz * Math.min(dd, sp * dt);
          this.wantH = Math.atan2(mx, mz);
        }
        break;
      }
      case 'flee': {
        this.timer -= dt;
        let dx = this.x - this.flee.x, dz = this.z - this.flee.z;
        const dd = Math.hypot(dx, dz) || 1;
        dx /= dd; dz /= dd;
        const wob = Math.sin(this.t * 1.3 + this.id) * 0.4;
        const fx = dx * Math.cos(wob) - dz * Math.sin(wob), fz = dx * Math.sin(wob) + dz * Math.cos(wob);
        const sp = this.stun > 0 ? 1.5 : 5.4;
        this.x += fx * sp * dt; this.z += fz * sp * dt;
        this.wantH = Math.atan2(fx, fz);
        if (this.timer <= 0) { if (this.post && Brain.goBack(this)) break; this.attachToRing(); if (this.state === 'flee') this.state = 'walk'; }
        break;
      }
      // running after the car you took from them, shouting; they give up once it's away (and call it in), and if
      // you get out close by, the tough ones come for you
      case 'chase': {
        this.timer -= dt;
        const v = this.chaseV;
        if (!v || v.removed || v.dead) this.timer = Math.min(this.timer, 0);
        else {
          const dx = v.x - this.x, dz = v.z - this.z, d = Math.hypot(dx, dz) || 1;
          if (!Player.vehicle && !Player.rag && this.tough && d2(Player.x, Player.z, this.x, this.z) < 12 * 12) { this.chaseV = null; this.chaseCall = null; this.state = 'fight'; this.aggro = 20; if (this.mind) this.mind.react = null; break; }
          if (d > 2.8) { const sp = this.stun > 0 ? 1.5 : 5.6; this.x += dx / d * sp * dt; this.z += dz / d * sp * dt; this.wantH = Math.atan2(dx, dz); }
          else this.wantH = Math.atan2(dx, dz);
          if (d > 40) this.timer = Math.min(this.timer, 0);
          if (this.mind && Game.time - (this.mind.saidT || 0) > 3.5 && Math.random() < dt * 0.6) { this.mind.saidT = Game.time; Brain.bark(this, pick(['Stop!', 'Get back here!', 'Thief!', 'That\'s my car!']), 1.8, 'angry'); }
        }
        if (this.timer <= 0) Brain.chaseOver(this);
        break;
      }
      case 'wait':
        this.wantH = Math.atan2(Player.x - this.x, Player.z - this.z);
        break;
      // curled up where they are, hands over the head; then they run
      case 'cower':
        this.timer -= dt; this.crouched = true;
        if (this.timer <= 0) {
          this.crouched = false;
          // (whoever ducked down at their post gets up and gets on with it)
          if (this.post && this.post.staff && Brain.goBack(this)) break;
          this.state = 'flee'; this.timer = rand(5, 9); this.flee.x = Player.x; this.flee.z = Player.z;
        }
        break;
      // a gun on them: hands up, facing it, until it's gone (the brain keeps the timer up while it's on them)
      case 'handsup':
        this.timer -= dt; this.handsUpT = Math.max(this.handsUpT || 0, 0.3);
        this.wantH = Math.atan2(Player.x - this.x, Player.z - this.z);
        if (this.timer <= 0) { this.state = 'flee'; this.timer = rand(6, 9); this.flee.x = Player.x; this.flee.z = Player.z; }
        break;
      // filming it on the phone, or just standing watching
      case 'film': case 'watch':
        this.timer -= dt;
        if (this.filmAt) this.wantH = Math.atan2(this.filmAt.x - this.x, this.filmAt.z - this.z);
        if (this.timer <= 0) Brain.done(this);
        break;
      // on the phone to the police (Brain.updateCalls runs the call)
      case 'call':
        this.timer -= dt;
        if (this.timer <= -3) { if (Brain.calls.some(C => C.p === this)) this.timer = -2; else Brain.endCall(this); }
        break;
      // standing in a line or waiting somewhere, facing the way they were told
      case 'stand': if (this.standH !== undefined) this.wantH = this.standH; break;
      case 'fight': this.fightAI(dt); break;
      case 'cop': this.copAI(dt); break;
      case 'gunfight': this.gunAI(dt); break;
      case 'getup':
        // (somewhere to go once they're up: off the beach at the end of the day)
        if (!a.clip && this.afterGetup) { this.state = 'goto'; this.target = this.afterGetup; this.afterGetup = null; break; }
        // (a crew member at work, knocked over: back on the job)
        if (!a.clip && this.job && this.tag && !(this.job.C && this.job.C.done)) { this.state = this.job.st || 'ems'; break; }
        // (pulled out of their car: panic and run, or go after it)
        if (!a.clip && this.jacked && Game.time - this.jacked.t < 40) { Brain.afterJacked(this); break; }
        // (a paramedic call's patient, helped up: they wait for the ambulance's door, they don't run off)
        if (!a.clip) { this.state = this.tag === 'mission' ? 'wait' : this.tag === 'patient' ? 'idle' : this.cop ? 'cop' : this.gunType && (this.hostile || this.aggro > 0) ? 'gunfight' : this.tough && this.aggro > 0 && !Player.vehicle ? 'fight' : 'flee'; this.timer = rand(5, 8); this.flee.x = Player.x; this.flee.z = Player.z; }
        break;
      case 'leavecar': this.leaveCar(dt); return;
      case 'bathe': Beach.ai(this, dt); break;
      case 'ems': Emergency.ai(this, dt); break;
      case 'camp': Camps.ai(this, dt); break;
      // (a bodyguard and a busker are run from their own modules: hold still here)
      case 'guard': break;
      case 'busk': this.wantH = this.h; break;
      // out on a date with you (10zq_dating.js walks them)
      case 'date': Dating.ai(this, dt); if (this.removed) return; break;
      // a friend playing with you, where they are in their own game (10zx_coop.js)
      case 'remote': Coop.pedAi(this, dt); if (this.removed) return; break;
      // (V69: playing beach volleyball: 10zz_volley.js)
      case 'vb': Volley.pedAi(this, dt); break;
      // (V187: tennis in Mirador Park: 10zzu_tennis.js)
      case 'tennis': Tennis.pedAi(this, dt); break;
      // (V70: in the band on the stage at Eastgate Stadium: 10zz_concert.js)
      case 'gig': Concert.pedAi(this, dt); break;
      // (V71: in the sky with you: 10zz_skydive.js moves them)
      case 'sky': break;
      // (V72: pickup basketball: 10zz_hoops.js)
      case 'hoop': Hoops.pedAi(this, dt); break;
      // (V73: at the food festival in the park: 10zz_fest.js)
      case 'fest': Fest.pedAi(this, dt); if (this.removed) return; break;
      case 'show': Carshow.pedAi(this, dt); break;
      case 'thrill': Thrill.pedAi(this, dt); break;
      // (V80: in the Beach Run: 10zz_run.js)
      case 'beachrun': BeachRun.pedAi(this, dt); break;
      // walking up to you to ask something (10zr_people.js)
      case 'approach': People.ai(this, dt); if (this.removed) return; break;
      case 'work': Construction.ai(this, dt); break;
    }
    // turned to face you while they talk to you
    if (this.faceT > 0) { this.faceT -= dt; if (this.state === 'stand' || this.state === 'idle') this.wantH = Math.atan2(Player.x - this.x, Player.z - this.z); }
    if (this.waveT > 0) this.waveT -= dt;
    // shoves from hits
    if (this.pvx || this.pvz) {
      this.x += this.pvx * dt; this.z += this.pvz * dt;
      const k = Math.exp(-7 * dt); this.pvx *= k; this.pvz *= k;
      if (Math.abs(this.pvx) + Math.abs(this.pvz) < 0.05) this.pvx = this.pvz = 0;
    }
    // scenery (not on the way in or out through an office lobby's doors, which the walls' collision doesn't have)
    if (this.state !== 'walk' && this.state !== 'wait' && this.state !== 'idle' && this.state !== 'chat' && this.state !== 'sit' && this.state !== 'xwait' && this.state !== 'bathe' && this.state !== 'camp' && this.state !== 'busk' && this.state !== 'remote' && this.state !== 'gig' && this.state !== 'sky' && !(this.state === 'goto' && this.target && this.target.ghost)) {
      const st = Vehicles._st; st.x = this.x; st.z = this.z;
      if (resolveCircle(st, 0.32, this.y, null)) { this.x = st.x; this.z = st.z; }
    }
    // (at the beach or the pool: lying on a towel, up in the lifeguard tower, swimming)
    if ((this.state === 'bathe' || this.state === 'camp' || this.state === 'gig' || this.state === 'sky') && this.fixY !== undefined) this.y = damp(this.y, this.fixY, 12, dt);
    else if (this.state === 'sit' && this.sitY !== undefined) this.y = damp(this.y, this.sitY, 12, dt);
    // (a friend: at their own height, on a deck, up the stairs or in the water)
    else if (this.state === 'remote' && this.ry !== undefined) this.y = damp(this.y, this.ry, 20, dt);
    // (on the basketball court: the jump is the game's, straight off the floor and back)
    else if (this.state === 'hoop' && this.hp) this.y = groundHeight(this.x, this.z) + (this.hp.jy || 0);
    else if (this.onSlabs) this.y = damp(this.y, Math.max(groundHeight(this.x, this.z), floorAt(this.x, this.z, this.y + 0.3)), 20, dt);
    else this.y = damp(this.y, groundHeight(this.x, this.z), 20, dt);
    if (this.state !== 'bathe' && this.state !== 'camp' && !this.keepOver && this.anim.overW) { this.anim.overW = 0; this.anim.swim = 0; }
    if (this.state !== 'getup') this.h = dampAngle(this.h, this.wantH, this.state === 'fight' || this.state === 'cop' || this.state === 'gunfight' || this.state === 'hoop' ? 12 : 9, dt);
    // overlays
    a.guard = damp(a.guard, !this.gunType && (this.state === 'fight' || (this.state === 'cop' && this.aggro > 0)) ? 1 : 0, 8, dt);
    a.crouch = damp(a.crouch, this.crouched ? 1 : 0, 7, dt);
    a.dance = damp(a.dance, this.state === 'party' && this.dancer ? 1 : 0, 3, dt);
    if (this.state !== 'gunfight' && this.state !== 'hoop' && !(this.state === 'cop' && this.gunType)) { a.legYaw = damp(a.legYaw, 0, 8, dt); a.back = false; if (this.gunType) this.aimW = damp(this.aimW, 0.1, 6, dt); }
    a.block = damp(a.block, this.blocking > 0 ? 1 : 0, 16, dt);
    if (this.handsUpT > 0) this.handsUpT -= dt;
    a.hands = damp(a.hands, (this.state === 'flee' && this.hands && Police.heatLevel > 0) || this.handsUpT > 0 ? 1 : 0, 6, dt);
    a.cower = damp(a.cower, this.state === 'cower' ? 1 : this.state === 'flee' && !this.hands && this.timer > 4 && this.panic ? 0.7 : 0, 5, dt);
    a.wave = damp(a.wave, (this.state === 'wait' && !this.crouched && d2(this.x, this.z, Player.x, Player.z) < 60 * 60) || this.waveT > 0 ? 1 : 0, 4, dt);
    a.reach = damp(a.reach, this.state === 'cop' && this.cuffing ? 1 : this.keys && this.state === 'sit' ? this.keys + 0.06 * Math.sin(a.t * 2.3 + this.id) : 0, 8, dt);
    const calm = this.look.phone && !this.gunType && !(a.umbW > 0.3) && (this.state === 'walk' || this.state === 'idle' || this.state === 'sit' || this.state === 'xwait');
    if (this.look.phone) {
      this.phoneT -= dt;
      if (this.phoneT <= 0) {
        const m = this.phoneMode;
        this.phoneMode = m === 'none' ? (Math.random() < 0.6 ? 'text' : 'call') : 'none';
        this.phoneT = this.phoneMode === 'none' ? rand(6, 25) : rand(12, 45);
      }
    }
    a.phone = damp(a.phone, calm && this.phoneMode === 'text' && this.state !== 'film' ? 1 : 0, 4, dt);
    a.call = damp(a.call, (calm && this.phoneMode === 'call') || (this.calling && (this.state === 'call' || this.state === 'flee')) ? 1 : 0, 3.5, dt);
    a.film = damp(a.film || 0, this.state === 'film' ? 1 : 0, 4, dt);
    a.benchW = damp(a.benchW, this.state === 'sit' ? 1 : 0, 6, dt);
    const carrying = !this.gunType && this.state !== 'fight' && this.state !== 'flee' && this.state !== 'party' && this.state !== 'cower' && this.state !== 'handsup' && !(a.film > 0.2) && !(this.calling);
    a.cupW = damp(a.cupW, this.look.carry === 'cup' && carrying && this.state !== 'sit' ? 1 : 0, 5, dt);
    a.bagW = damp(a.bagW, this.look.carry === 'bag' && carrying && this.state !== 'sit' ? 1 : 0, 5, dt);
    // rain: most people put up an umbrella (out on the street, not at a café table or behind a counter, and never
    // under a roof: indoors, under a canopy or a stand's roof, down in the metro); the rest hurry along
    if (Weather.rain > 0.15 && (this.covT = (this.covT || 0) - dt) <= 0) { this.covT = 0.5 + Math.random() * 0.4; this.covered = coveredAt(this.x, this.y, this.z); }
    const rainy = Weather.rain > 0.15 && !this.covered && !this.cop && !this.jogger && this.tag !== 'shop' && this.tag !== 'beach' && this.state !== 'bathe';
    if (rainy && this.umb === undefined) this.umb = Math.random() < 0.62;
    a.umbW = damp(a.umbW || 0, rainy && this.umb && carrying && this.state !== 'sit' && this.state !== 'leavecar' ? 1 : 0, 3, dt);
    this.hurry = rainy && !this.umb ? 1.3 : 1;
    // walking with a friend: take turns talking; it ends if either of us stops walking or we drift apart
    const pt = this.partner;
    if (pt) {
      const together = !pt.removed && !pt.dead && !pt.rag && (pt.partner === this) && (pt.state === 'walk' || pt.state === 'cross' || pt.state === 'xwait') &&
        (this.state === 'walk' || this.state === 'cross' || this.state === 'xwait') && d2(this.x, this.z, pt.x, pt.z) < 36;
      if (!together) { this.partner = null; this.pairTalk = false; a.talk = false; if (pt.partner === this) { pt.partner = null; pt.pairTalk = false; pt.anim.talk = false; } }
      else {
        if (this.id < pt.id) {
          this.pairT -= dt;
          if (this.pairT <= 0) {
            this.pairT = rand(2.5, 6.5);
            const r = Math.random();
            this.pairTalk = r < 0.42; pt.pairTalk = r >= 0.42 && r < 0.84;
          }
        }
        a.talk = !!this.pairTalk;
      }
    }
    if (this.state !== 'chat') a.gest = damp(a.gest, this.state === 'party' && a.talk && !this.dancer ? 0.85 : this.partner && this.pairTalk ? 0.4 : (this.state === 'stand' || this.state === 'sit') && this.busyGest ? this.busyGest : 0, 3, dt);
    // where the head turns: a chat partner, or a glance at the player walking by
    let lx = null, lz = 0, ly = 0;
    if (this.annoyT > 0) {
      this.annoyT -= dt;
      a.face = this.annoyT > 0 ? [0, 0.08, -0.85] : null;
      if (!Player.vehicle) { lx = Player.x; lz = Player.z; ly = Player.y + 1.5; }
    }
    if (lx !== null) { /* staring after whoever barged into them */ }
    // talking to you (one of the residents): eyes on you
    else if (this.faceT > 0) { lx = Player.x; lz = Player.z; ly = Player.y + 1.5; }
    else if ((this.state === 'film' || this.state === 'watch') && this.filmAt) { lx = this.filmAt.x; lz = this.filmAt.z; ly = this.y + 1.2; }
    else if (this.state === 'chat' && this.chatLook && !this.chatLook.removed) { lx = this.chatLook.x; lz = this.chatLook.z; ly = this.chatLook.y + 1.5; }
    else if (this.partner && (this.partner.pairTalk || (this.pairTalk && (this.t % 4.2) < 1.6))) { const q = this.partner; lx = q.x; lz = q.z; ly = q.y + 1.5; }
    else if (this.curious && !this.jogger && !Player.vehicle && a.phone < 0.5 && a.call < 0.5 && (this.state === 'walk' || this.state === 'idle' || this.state === 'wait' || this.state === 'sit' || this.state === 'xwait' || (this.state === 'party' && !this.dancer))) {
      const ex = Player.x - this.x, ez = Player.z - this.z;
      this.glance -= dt;
      if (ex * ex + ez * ez < 30) {
        if (this.glance < -4 - (this.id % 6)) this.glance = rand(1.2, 3.2);
        if (this.glance > 0) { lx = Player.x; lz = Player.z; ly = Player.y + 1.5; }
      }
    }
    if (lx !== null) {
      const rel = wrapAngle(Math.atan2(lx - this.x, lz - this.z) - this.h);
      const on = Math.abs(rel) < 2.0;
      if (on) {
        a.lookYaw = damp(a.lookYaw, clamp(rel, -1.25, 1.25), 6, dt);
        a.lookPitch = damp(a.lookPitch, clamp(-Math.atan2(ly - (this.y + 1.55 * this.rig.S), Math.max(Math.hypot(lx - this.x, lz - this.z), 0.4)), -0.45, 0.45), 6, dt);
      }
      a.lookW = damp(a.lookW, on ? 1 : 0, on ? 5 : 3, dt);
    } else a.lookW = damp(a.lookW, 0, 3, dt);
    const sp = Math.hypot(this.x - px, this.z - pz) / Math.max(dt, 1e-4);
    this.gs = damp(this.gs, Math.min(sp, 9), 12, dt);
    this.adt = (this.adt || 0) + dt;
    if (lodSkip) return;
    const adt = Math.min(this.adt, 0.1); this.adt = 0;
    if (this.gunType) {
      const g = Holster.ik(this);
      a.aimW = this.aimW; g.aim = this.aimW;
      const tx = this.aimX !== undefined ? this.aimX : this.x + Math.sin(this.h) * 10, ty = this.aimY !== undefined ? this.aimY : this.y + 1.3, tz = this.aimZ !== undefined ? this.aimZ : this.z + Math.cos(this.h) * 10;
      let dx = tx - this.x, dy = ty - (this.y + 1.45 * this.rig.S), dz = tz - this.z;
      const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      // never aim behind your own back
      if (dx * Math.sin(this.h) + dz * Math.cos(this.h) < 0.3) { dx = Math.sin(this.h); dz = Math.cos(this.h); dy = 0; }
      g.dx = dx; g.dy = dy; g.dz = dz; g.tx = tx; g.ty = ty; g.tz = tz;
      a.aimPitch = Math.asin(clamp(dy, -1, 1));
      this.rec = Math.max(0, (this.rec || 0) - adt * 7); g.rec = this.rec;
      g.reload = this.reloadT > 0 ? 1 - this.reloadT / (WEAPONS[this.gunType].reload * 1.3) : -1;
      g.sway = Math.sin(a.ph) * 0.05 * a.amp; g.seat = false; g.left = false;
    }
    const foot = a.update(adt, this.gs, this.rig.S);
    if (foot && this.gs > 3 && d2(this.x, this.z, camera.position.x, camera.position.z) < 18 * 18) Audio.footstep(this.x, this.z, 0.5);
    this.rig.fk(a.p, rootMatrix(this.rig.root, this.x, this.y, this.z, this.h, this.rig.S));
    this.rig.stepBlend(adt);
    if (this.gunType) Holster.place(this, false);
  }
  // ----- a gunfight with the player -----
  gunAI(dt) {
    const P = Player, W = WEAPONS[this.gunType], a = this.anim;
    if (!W) { this.state = 'flee'; return; }
    const pv = P.vehicle;
    const tx = pv ? pv.cx : P.x, tz = pv ? pv.cz : P.z;
    // a crouching player (or one ducked behind cover) is a lower target, and often a hidden one
    const ty = pv ? pv.y + 1.05 : P.rag ? P.y + 0.35 : P.y + 1.2 - 0.5 * (P.anim.crouch || 0);
    const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d;
    this.aimX = tx; this.aimY = ty; this.aimZ = tz;
    if (Game.over || (!this.hostile && !this.cop && this.aggro <= 0)) { this.aimW = damp(this.aimW, 0.1, 5, dt); this.crouched = false; if (!this.cop) { this.state = 'flee'; this.timer = rand(4, 7); this.flee.x = P.x; this.flee.z = P.z; } return; }
    // can we see them?
    this.losT -= dt;
    const eyeY = this.y + (this.crouched ? 1.05 : 1.55);
    if (this.losT <= 0) {
      this.losT = rand(0.2, 0.32);
      this.los = d < W.range + 15 && Shots.clear(this.x, eyeY, this.z, tx, ty, tz);
      // officers act on what the force as a whole can see
      if (this.cop && Police.heatLevel > 0 && !Police.seen) this.los = false;
      if (this.los) { this.seenX = tx; this.seenZ = tz; this.seenT = this.t; }
    }
    // cover behind a car now and then
    this.coverT -= dt;
    if (this.coverT <= 0) {
      this.coverT = rand(3, 5);
      this.cover = !pv && d < W.range && Math.random() < this.coverChance ? Peds.findCover(this, tx, tz) : null;
      this.peekT = rand(0.8, 1.6); this.peek = false;
    }
    if (this.cover && ((this.cover.v && (this.cover.v.removed || this.cover.v.speed > 1.5)) || d2(this.cover.x, this.cover.z, tx, tz) > d2(this.x, this.z, tx, tz) + 30)) this.cover = null;
    let mx = 0, mz = 0, sp = 0;
    const pref = W.pref * (this.prefMul || 1);
    this.crouched = false;
    if (this.stun > 0) { /* staggering */ }
    else if (this.blockPost && pv) {
      // a roadblock officer stays behind the cars and fires at the oncoming car
      const ex = this.blockPost.x - this.x, ez = this.blockPost.z - this.z, ed = Math.hypot(ex, ez);
      if (ed > 0.6) { mx = ex / ed; mz = ez / ed; sp = 2.2; }
    }
    else if (this.cover) {
      const c = this.cover, ex = c.x - this.x, ez = c.z - this.z, ed = Math.hypot(ex, ez);
      if (ed > 0.5) { mx = ex / ed; mz = ez / ed; sp = ed > 4 ? 4.4 : 2.2; this.peek = true; }
      else {
        // behind it: duck, then pop up to shoot
        this.peekT -= dt;
        if (this.peekT <= 0) { this.peek = !this.peek; this.peekT = this.peek ? rand(1.2, 2.2) : rand(1, 2.2); }
        this.crouched = !this.peek || this.reloadT > 0;
      }
    } else if (!this.los) {
      let gx = this.seenT !== undefined && this.t - this.seenT < 8 ? this.seenX : tx, gz = this.seenT !== undefined && this.t - this.seenT < 8 ? this.seenZ : tz;
      if (this.cop && Police.heatLevel > 0 && !Police.seen) { const q = Police.searchPoint(this.id, this.searchAt || (this.searchAt = {})); gx = q.x; gz = q.z; }
      const ex = gx - this.x, ez = gz - this.z, ed = Math.hypot(ex, ez);
      if (ed > 2) { mx = ex / ed; mz = ez / ed; } else { mx = nx; mz = nz; }
      sp = ed > 10 ? 4.6 : 2.6;
    } else if (d > pref + 5) { mx = nx; mz = nz; sp = d > pref + 20 ? 4.4 : 2.1; }
    else if (d < pref * 0.4 && d > 1.2) { mx = -nx; mz = -nz; sp = 1.9; }
    else {
      const side = Math.sin(this.t * 0.55 + this.id * 1.7);
      if (Math.abs(side) > 0.6) { const sg = Math.sign(side); mx = -nz * sg; mz = nx * sg; sp = 1.5; }
    }
    // shoved into a wall? slide sideways
    if (sp > 0) {
      if (this.lastPos && Math.hypot(this.x - this.lastPos[0], this.z - this.lastPos[1]) < sp * dt * 0.25) this.stuckT = (this.stuckT || 0) + dt; else this.stuckT = 0;
      this.lastPos = [this.x, this.z];
      if (this.stuckT > 0.5) { const sg = this.id % 2 ? 1 : -1; const ox = mx; mx = mx * 0.2 - mz * sg; mz = mz * 0.2 + ox * sg; }
      this.x += mx * sp * dt; this.z += mz * sp * dt;
    }
    // face the target when it's in sight; otherwise where we're running
    const running = sp > 3.5 && !this.los;
    this.wantH = running ? Math.atan2(mx, mz) : Math.atan2(dx, dz);
    let ly = 0, back = false;
    if (!running && sp > 0) {
      const rel = wrapAngle(Math.atan2(mx, mz) - this.h);
      if (Math.abs(rel) < 1.9) ly = clamp(rel, -1.15, 1.15); else { back = true; ly = clamp(wrapAngle(rel - Math.PI), -1.15, 1.15); }
    }
    a.legYaw = damp(a.legYaw, ly, 8, dt); a.back = back;
    const canShoot = this.los && d < W.range && !P.rag && !this.crouched && this.stun <= 0 && !running && !(typeof Shield !== 'undefined' && Shield.holdFire(this));
    this.aimW = damp(this.aimW, this.reloadT > 0 ? 0.4 : canShoot || (this.los && d < W.range + 20) ? 1 : 0.15, 9, dt);
    // reloading
    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) this.mag = W.mag;
      return;
    }
    this.fireCool -= dt;
    if (!canShoot || this.aimW < 0.8) { this.aimT = Math.max(0, this.aimT - dt * 1.5); return; }
    this.aimT += dt;
    if (this.aimT < this.reactT || this.fireCool > 0) return;
    // the first shots go wide; they settle in the longer they track you
    const tv = pv ? pv.speed : Math.hypot(P.vx, P.vz);
    const settle = this.aimT < 2.5 ? 1.7 - this.aimT * 0.28 : 1;
    const spread = (W.aimSpread * 1.5 + 0.024) * this.acc * settle * (1 + tv * 0.05) * (pv ? 1.15 : 1);
    const m = this.muzzle;
    Shots.fire(this, W, m.x, m.y, m.z, tx, ty + rand(-0.15, 0.2), tz, spread, { dmgScale: this.dmgScale });
    this.lastShotAtPlayer = Game.time; Player.lastFiredAt = Game.time;
    this.rec = Math.min(1.2, (this.rec || 0) + 0.8);
    this.mag--;
    if (this.mag <= 0) { this.reloadT = W.reload * 1.3; this.burstN = 0; return; }
    if (--this.burstN > 0) this.fireCool = W.auto ? W.rate * 1.2 : W.rate * rand(1.8, 3);
    else { this.burstN = W.auto ? randi(3, 7) : randi(1, 3); this.fireCool = rand(0.8, 1.6); }
  }
  // squaring up to the player
  fightAI(dt) {
    const P = Player;
    const dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz) || 1;
    if (Player.state === 'car' || Player.state === 'entering' || d > 26 || Game.over || this.aggro <= 0) {
      if (!this.anim.atk) { this.state = 'flee'; this.timer = rand(3, 6); this.flee.x = P.x; this.flee.z = P.z; }
      return;
    }
    this.wantH = Math.atan2(dx, dz);
    this.combat(dt, d, dx, dz);
  }
  copAI(dt) {
    const P = Player;
    const dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz) || 1;
    this.cuffing = false;
    const u = this.unit && !this.unit.removed && !this.unit.dead ? this.unit : null;
    if (Police.heatLevel === 0) this.offDuty = true;
    // officers at a roadblock hold their post behind the cars
    if (this.blockPost && !this.offDuty && (P.state === 'car' || d > 40)) {
      if (Police.lethal() && d < 85 && !Game.over) { this.drawGun(); this.hostile = true; this.gunAI(dt); return; }
      const ex = this.blockPost.x - this.x, ez = this.blockPost.z - this.z, ed = Math.hypot(ex, ez);
      if (ed > 0.5) { const sp = Math.min(3, ed * 2); this.x += ex / ed * sp * dt; this.z += ez / ed * sp * dt; }
      this.wantH = Math.atan2(dx, dz);
      return;
    }
    // nobody can see the suspect: go and look round where they were last seen
    if (!this.offDuty && Police.heatLevel > 0 && !Police.seen && !Game.over && P.state !== 'car') {
      if (this.gunType && !Police.lethal()) this.disarm();
      const sp0 = Police.searchPoint(this.id, this.searchAt || (this.searchAt = {}));
      const ex = sp0.x - this.x, ez = sp0.z - this.z, ed = Math.hypot(ex, ez);
      this.crouched = false; this.hostile = false;
      if (ed > 2) { const sp = ed > 15 ? 4.4 : 1.6; this.x += ex / ed * sp * dt; this.z += ez / ed * sp * dt; this.wantH = Math.atan2(ex, ez); }
      else this.wantH += dt * 0.9;
      if (this.gunType) this.aimW = damp(this.aimW, 0.55, 5, dt);
      return;
    }
    // armed suspects get shot at; everyone else gets cuffed
    if (!this.offDuty && Police.lethal() && d < 70 && !Game.over) { this.drawGun(); this.hostile = true; this.gunAI(dt); return; }
    this.hostile = false;
    if (this.gunType) this.disarm();
    this.crouched = false;
    // back to the patrol car when the chase moves on
    if (this.offDuty || P.state === 'car' || P.state === 'entering' || P.state === 'exiting') {
      if (u && d2(this.x, this.z, u.x, u.z) < 70 * 70 && u.speed < 1) {
        const side = this.unitSide || 1;
        const [sx, sz] = doorSpot(u, side);
        const ex = sx - this.x, ez = sz - this.z, ed = Math.hypot(ex, ez) || 1;
        if (ed < 0.6) {
          if (side === 1) { u.hideDriver = false; if (u.ai) u.ai.dropped = false; if (u.doorTarget === 0) { u.openDoor(true); u.closeDoorIn(0.7); } }
          this.remove(); return;
        }
        const sp = ed > 3 ? 4.8 : 2.2;
        this.x += ex / ed * sp * dt; this.z += ez / ed * sp * dt; this.wantH = Math.atan2(ex, ez);
        return;
      }
      if (this.offDuty) { this.attachToRing(); if (this.state === 'cop') this.state = 'walk'; return; }
      this.wantH = Math.atan2(dx, dz);
      if (d > 45) this.remove();
      return;
    }
    this.wantH = Math.atan2(dx, dz);
    if (this.aggro > 0 && !P.rag) { this.combat(dt, d, dx, dz); return; }
    if (this.stun > 0) return;
    // (V129: someone running from them, unarmed: the taser. Down for a few seconds, long enough to be cuffed)
    if (!P.rag && P.state === 'foot' && !P.vehicle && d > 2.4 && d < 9 && P.speed > 2.6 && Game.time > (this.taseCool || 0) && Police.heatLevel >= 1 && !Game.over) {
      this.taseCool = Game.time + rand(5, 9);
      if (lineOfSight(this.x, this.z, P.x, P.z)) { Police.tase(this, d); if (P.rag) return; }
    }
    if (d > 1.05) { const sp = d > 4 ? 5.6 : 2.2; this.x += dx / d * sp * dt; this.z += dz / d * sp * dt; }
    else this.cuffing = true;
  }
  // footwork, attacks and blocks while fighting the player
  combat(dt, d, dx, dz) {
    const a = this.anim, P = Player;
    if (this.blocking > 0) this.blocking -= dt;
    if (a.atk && !this.atkHit && a.atkT >= a.atk.hit) { this.atkHit = true; if (!Fight.strike(this)) Audio.whoosh(this.x, this.z); }
    // step in with the blow
    if (a.atk && a.atkT < a.atk.hit && d > a.atk.close && !P.rag) { const l = Math.min(d - a.atk.close, 5.5 * dt); this.x += dx / d * l; this.z += dz / d * l; }
    if (this.stun > 0 || a.atk) return;
    const want = 1.0;
    let mv = 0;
    if (d > want + 0.2) mv = d > 3.5 ? 4.8 : 1.8;
    else if (d < want - 0.35) mv = -1.3;
    const side = d < 2.4 ? Math.sin(this.t * 0.9 + this.id) * 0.8 : 0;
    const nx = dx / d, nz = dz / d;
    this.x += (nx * mv - nz * side) * dt; this.z += (nz * mv + nx * side) * dt;
    // see a swing coming
    const pa = P.anim;
    if (pa.atk && pa.atkT < pa.atk.hit && d < 2 && this.sawSwing !== P.swingId) { this.sawSwing = P.swingId; if (Math.random() < (this.cop ? 0.3 : this.tough ? 0.25 : 0.1)) this.blocking = 0.4; }
    this.atkCool -= dt;
    if (d < want + 0.5 && this.atkCool <= 0 && this.blocking <= 0 && !P.rag) {
      const opts = this.cop ? ['jab', 'cross', 'jab', 'shove'] : this.tough ? ['jab', 'cross', 'hook', 'jab', 'kick'] : ['jab', 'shove', 'cross'];
      a.attack(pick(opts)); this.atkHit = false;
      this.atkCool = rand(0.75, 1.6) * (this.tough || this.cop ? 0.85 : 1.2);
    }
  }
  // getting out of a car: door opens, slide out, then go about their business
  leaveCar(dt) {
    const q = this.exitSeq, v = q.v, a = this.anim;
    q.t += dt;
    if (!v || v.removed) { this.state = q.then; return; }
    const [sx, sz] = doorSpot(v, q.side);
    if (q.t < 0.3) { if (q.t > 0.05 && q.side === 1 && v.doorTarget === 0) { v.openDoor(true); Audio.door(true, v.x, v.z); } a.seat = 1; }
    const u = q.t < 0.3 ? 1 : 1 - smooth01((q.t - 0.3) / 0.55);
    a.seat = u; a.steer = 0;
    a.update(dt, 0, this.rig.S);
    blendRoot(this.rig.root, v, q.side, this.rig.S, sx, groundHeight(sx, sz), sz, v.h + q.side * Math.PI / 2, u);
    this.rig.fk(a.p, this.rig.root);
    this.x = sx; this.z = sz; this.y = groundHeight(sx, sz); this.h = v.h + q.side * Math.PI / 2; this.wantH = this.h;
    if (q.t > 0.85) {
      a.seat = 0;
      if (q.side === 1 && !v.isPlayer) v.closeDoorIn(0.5);
      this.state = q.then;
      if (q.then === 'flee') { this.timer = rand(6, 10); this.flee.x = Player.x; this.flee.z = Player.z; }
    }
  }
  tryCross(corner, axis) {
    const b = this.block;
    const cx = corner === 0 || corner === 3 ? b.rx0 : b.rx1;
    const cz = corner === 0 || corner === 1 ? b.rz0 : b.rz1;
    const ox = corner === 0 || corner === 3 ? -1 : 1, oz = corner === 0 || corner === 1 ? -1 : 1;
    const span = 2 * (HR + 2.2);
    const [tx, tz] = axis === 'x' ? [cx + ox * span, cz] : axis === 'z' ? [cx, cz + oz * span] : pick([[cx + ox * span, cz], [cx, cz + oz * span]]);
    const nb = blockAt(tx, tz);
    if (!nb || nb === b) return;
    // at a signal most people wait at the curb for the walk phase (a few just go)
    const n = Signals.control(Math.round(cx / P), Math.round(cz / P));
    const w = n && n.type === 'signal' && !this.jogger && Math.random() > 0.12 ? { n, conflict: tx !== cx ? 'z' : 'x' } : null;
    this.x = cx; this.z = cz;
    this.startCross({ x: tx, z: tz, then: 'walk' }, w);
    // someone walking with me comes too, a step to the side
    const pt = this.partner;
    if (pt && !pt.removed && pt.state === 'walk' && pt.block === b) {
      const sx = tx !== cx ? 0 : 0.6, sz = tx !== cx ? 0.6 : 0;
      pt.x = cx + sx; pt.z = cz + sz;
      pt.startCross({ x: tx + sx, z: tz + sz, then: 'walk' }, w);
    }
  }
  startCross(plan, w) {
    if (w) {
      this.xwait = { plan, n: w.n, conflict: w.conflict, t: 0 };
      this.state = 'xwait';
      this.wantH = Math.atan2(plan.x - this.x, plan.z - this.z);
    } else { this.state = 'cross'; this.target = plan; }
  }
  // walking the sidewalk: keep a little to the right, and step round anyone standing or coming the other
  // way (and the player), slowing for a moment if it's tight
  avoid(dt) {
    const h = this.wantH, fx = Math.sin(h), fz = Math.cos(h), rx = -Math.cos(h), rz = Math.sin(h);
    const bx = _rp.x, bz = _rp.z;
    // walking with someone: side by side, keeping pace
    const pt = this.partner && !this.partner.removed && this.partner.state === 'walk' && this.partner.block === this.block && this.partner.dir === this.dir ? this.partner : null;
    let want = pt ? 0.3 + this.pairSide * 0.34 : 0.3, close = 9;
    if (pt) {
      let gap = (pt.s - this.s) * this.dir;
      const per = this.block.per;
      if (gap > per / 2) gap -= per; else if (gap < -per / 2) gap += per;
      this.s += this.dir * clamp(gap, -0.6, 0.6) * dt * 0.9;
    }
    const look = (ox, oz, oLat, wide) => {
      const dx = ox - bx, dz = oz - bz;
      const ahead = dx * fx + dz * fz;
      if (ahead < -0.3 || ahead > 2.4) return;
      const side = dx * rx + dz * rz;     // across the path, + to my right
      if (Math.abs(side - want) > wide) return;
      // pass on whichever side is nearer, but not off the sidewalk
      want = side > want - 0.05 ? side - wide : side + wide;
      if (ahead > 0 && ahead < close) close = ahead;
    };
    const P = Player;
    if (!P.vehicle && !P.rag) look(P.x, P.z, 0, 0.72);
    const cells = Bins.pedsNear(this.x, this.z, 2.9, _avCells);
    for (let ci = 0; ci < cells.length; ci++) for (const q of cells[ci]) {
      if (q === this || q.rag || q.removed || q === pt) continue;
      const dd = (q.x - this.x) ** 2 + (q.z - this.z) ** 2;
      if (dd > 7) continue;
      // someone walking the same way: in the way only if they're slower (then I overtake), or right on top of
      // me (then we spread out side by side, each to our own side)
      if (q.state === 'walk' && q.block === this.block && q.dir === this.dir && q.speed >= this.speed - 0.05) {
        if (dd < 0.36) want += this.id < q.id ? -0.34 : 0.34;
        continue;
      }
      look(q.x, q.z, 0, q.state === 'walk' ? 0.58 : 0.66);
    }
    want = clamp(want, -1.0, 1.0);
    this.latR = damp(this.latR, want, 3.2, dt);
    // squeezing past: a moment slower
    if (close < 0.9) this.s -= this.dir * this.speed * dt * 0.5;
  }
  // off the bench: a step forward as they rise
  standUp() {
    const B = this.bench;
    if (!B) return;
    this.bench = null;
    B.s.sitters = Math.max(0, (B.s.sitters || 1) - 1);
    this.x += Math.sin(B.h) * 0.45; this.z += Math.cos(B.h) * 0.45;
    if (this.state === 'sit') this.attachToRing();
  }
  leaveChat() {
    const a = this.anim;
    a.talk = false; a.face = null; this.chatLook = null; this.group = null;
    if (this.state === 'chat') this.attachToRing();
  }
  remove() {
    if (this.bench) { this.bench.s.sitters = Math.max(0, (this.bench.s.sitters || 1) - 1); this.bench = null; }
    Humans.release(this.slot); this.slot = -1;
    Holster.drop(this);
    const i = Peds.list.indexOf(this);
    if (i >= 0) Peds.list.splice(i, 1);
    this.removed = true;
  }
}

const Peds = {
  list: [], spawnT: 0, frame: 0, groups: [], benches: null, benchT: 0,
  // passers-by past goneR2 go when out of sight, and past goneR in any case
  goneR: 150, goneR2: 100,
  // passers-by about: the base number, the hour's rhythm (CityLife.pedK) and the Crowds setting
  target() { return Math.round((Save.d.settings.quality === 'high' ? 38 : 24) * (typeof CityLife !== 'undefined' ? CityLife.pedK : 1) * Crowds.pedK()); },
  // and how many there should be round here (the district's own share)
  want(x = Player.x, z = Player.z) { return this.target() * (DIST[districtAt(x, z)] || DIST.O).peds + 4; },
  update(dt) {
    this.frame++;
    this.spawnT -= dt;
    const px = Player.x, pz = Player.z;
    let civ = 0, dead = 0;
    for (const p of this.list) { if (p.dead) dead++; else if (!p.cop && !p.tag) civ++; }
    // (well short of the number: out they come quickly, so a street fills in as you arrive; CityLife.thin takes
    // the extra ones off when there are too many)
    const want = this.want(px, pz);
    if (this.spawnT <= 0 && Humans.free.length > 6 && civ < want) { const short = want - civ; this.spawnT = short > 30 ? 0.03 : short > 10 ? 0.07 : 0.15; this.trySpawn(px, pz); }
    // the street in front of the camera: with everyone else about but few there, someone out of sight far off goes
    // and someone comes out of a door there (or round a corner out of sight) instead
    this.viewT = (this.viewT || 0) - dt;
    if (this.viewT <= 0) {
      this.viewT = 0.35;
      if (civ >= want - 3 && Humans.free.length > 12) {
        const cx = camera.position.x, cz = camera.position.z, fw = _v3.set(0, 0, -1).applyQuaternion(camera.quaternion), fl = Math.hypot(fw.x, fw.z) || 1;
        let near = 0, far = null, fd = 70 * 70;
        for (const p of this.list) {
          if (p.dead || p.cop || p.removed) continue;
          const ex = p.x - cx, ez = p.z - cz, dd = ex * ex + ez * ez, dot = (ex * fw.x + ez * fw.z) / (Math.sqrt(dd) * fl || 1);
          // (near: on the street ahead, within 45 m and 20 m either side of the line of sight)
          if (dd < 45 * 45 && dot > 0.3 && Math.abs(ex * fw.z - ez * fw.x) / fl < 20) near++;
          else if (dd > fd && dot < 0.2 && !p.tag && !p.partner && !p.group && !p.departing && !p.bench && (p.state === 'walk' || p.state === 'idle') && !(p.mind && (p.mind.reg || p.mind.managed || p.mind.react))) { fd = dd; far = p; }
        }
        if (near < want * 0.13 && far && this.spawnInView(px, pz)) far.remove();
      }
    }
    this.benchT -= dt;
    if (this.benchT <= 0) { this.benchT = 1.2; if (Humans.free.length > 6) this.trySit(px, pz); }
    const cx = camera.position.x, cz = camera.position.z;
    Bins.peds();
    const fw = _v3.set(0, 0, -1).applyQuaternion(camera.quaternion), fx = fw.x, fz = fw.z, fl = Math.hypot(fx, fz) || 1;
    const slow = dt > 0.024, lodA = (slow ? 35 : 25) ** 2, lodB = (slow ? 60 : 45) ** 2, lodC = (slow ? 90 : 70) ** 2;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      if (p.fadeK !== undefined) { p.fadeK += dt / 0.8; if (p.fadeK >= 1) { p.fadeK = undefined; p.rig.fade = undefined; } else p.rig.fade = p.fadeK; }
      const dd = d2(p.x, p.z, px, pz);
      // passers-by go once they're well behind the crowd round the player (sooner out of sight)
      if (!p.tag && !p.cop && dd > this.goneR2 * this.goneR2) {
        const ex = p.x - cx, ez = p.z - cz, el = Math.hypot(ex, ez) * fl || 1;
        if (dd > this.goneR * this.goneR || (ex * fx + ez * fz) / el < 0.35) { p.remove(); continue; }
      }
      if (p.cop && dd > 220 * 220) { p.remove(); continue; }
      // bodies are cleared away once nobody is looking, and never pile up
      // (not while the paramedics are on their way to them)
      if (p.dead && (dd > 110 * 110 || (!p.emsHold && ((p.deadT > 50 && !Traffic.visible(p.x, p.z, 0.3)) || (dead > 14 && p.deadT > 8 && !Traffic.visible(p.x, p.z, 0.5)))))) { p.remove(); dead--; continue; }
      // nobody to draw them with (every figure taken): a passer-by just goes, anyone else waits for a figure
      if (p.slot < 0) { if (!p.tag && !p.cop) { p.remove(); continue; } if ((this.frame + p.id) % 20 === 0) p.slot = Humans.alloc(p.look); }
      // the farther from the camera, the less often the body is posed: every frame up close, every second one
      // past 25 m, every third past 45 m and every fourth past 70 m (they still walk every frame; at a low frame
      // rate the steps are 35, 60 and 90 m)
      const dc = d2(p.x, p.z, cx, cz), every = p.rag || dc < lodA ? 1 : dc < lodB ? 2 : dc < lodC ? 3 : 4;
      const skip = every > 1 && (this.frame + p.id) % every !== 0;
      p.update(dt, skip);
      if (p.removed) continue;
      if (!skip) { if (p.ikHook && !p.rag && !p.dead) { p.ikHook(p.rig, dt); p.rig.updatePoints(); } handCurl(p.rig, p.anim, dt); Humans.write(p.slot, p.rig); }
    }
    // (where everyone ended up, for the pushing apart, and for the drivers next frame)
    Bins.peds();
    this.hitByCars();
    this.separate();
    this.updateRiders(dt);
    this.updateGroups(dt);
  },
  // little groups talking on the sidewalk: one speaks with their hands while the others listen and nod,
  // sometimes they all laugh, and after a while they go their ways
  makeGroup(b, s, n) {
    ringPos(b, s, _rp);
    const ix = (b.rx0 + b.rx1) / 2 - _rp.x, iz = (b.rz0 + b.rz1) / 2 - _rp.z, il = Math.hypot(ix, iz) || 1;
    // a step toward the buildings, out of the way of people walking past
    const along = _rp.h, inx = Math.abs(Math.sin(along)) > 0.5 ? 0 : Math.sign(ix), inz = Math.abs(Math.sin(along)) > 0.5 ? Math.sign(iz) : 0;
    const cx = _rp.x + inx * 0.9, cz = _rp.z + inz * 0.9;
    if (!pointFree(cx, cz, 0.9)) return null;
    const G = { m: [], cx, cz, spk: 0, swapT: rand(2, 5), t: rand(25, 70), laugh: 0 };
    const a0 = Math.random() * TAU, r = n === 2 ? 0.52 : 0.6;
    for (let k = 0; k < n; k++) {
      const ang = a0 + k / n * TAU + rand(-0.25, 0.25), x = cx + Math.sin(ang) * r, z = cz + Math.cos(ang) * r;
      const p = new Ped(x, z, { h: ang + Math.PI, state: 'chat', look: { phone: false } });
      p.block = b; p.s = s; p.group = G; p.timer = 9999; p.wantH = p.h;
      G.m.push(p);
    }
    this.groups.push(G);
    return G;
  },
  // people sitting on the bus benches, out of sight of the camera when they arrive
  trySit(px, pz, force) {
    if (!this.benches) this.benches = City.small.filter(s => s.kind === 'bench');
    const B = this.benches;
    if (!B.length) return null;
    let sitting = 0;
    for (const p of this.list) if (p.state === 'sit') sitting++;
    if (sitting >= 10 && !force) return null;
    const fw = _v3.set(0, 0, -1).applyQuaternion(camera.quaternion);
    for (let k = 0; k < 8; k++) {
      const s = force || B[Math.floor(Math.random() * B.length)];
      if (!s.alive || (s.sitters || 0) >= 2 || (s.pier && !force)) { if (force) return null; continue; }
      const dd = Math.sqrt(d2(s.x, s.z, px, pz));
      if (!force) {
        if (dd < 35 || dd > 130) continue;
        const cdx = s.x - camera.position.x, cdz = s.z - camera.position.z;
        if (dd < 95 && (cdx * fw.x + cdz * fw.z) / Math.hypot(cdx, cdz) > 0.5) continue;
      }
      const n = force ? 2 : Math.random() < 0.3 ? 2 : 1, h = s.rot;
      const out = [];
      for (let i = 0; i < n && (s.sitters || 0) < 2; i++) {
        const side = (s.sitters || 0) === 0 ? (Math.random() < 0.5 ? -1 : 1) * (n === 1 ? 0.25 : 1) : -(s.lastSide || 1);
        s.lastSide = Math.sign(side) || 1;
        // seat slots along the bench; the hips sit a little back from the front edge
        const lx = side * 0.45, lz = -0.06;
        const x = s.x + Math.cos(h) * lx + Math.sin(h) * lz, z = s.z - Math.sin(h) * lx + Math.cos(h) * lz;
        const p = new Ped(x, z, { h, state: 'sit' });
        p.bench = { s, x, z, h }; p.timer = 9999; p.anim.benchW = 1;
        s.sitters = (s.sitters || 0) + 1;
        out.push(p);
      }
      return out;
    }
    return null;
  },
  groupAt(x, z, n = 2) { const b = blockAt(x, z); return b ? this.makeGroup(b, ringProject(b, x, z), n) : null; },
  updateGroups(dt) {
    for (let i = this.groups.length - 1; i >= 0; i--) {
      const G = this.groups[i];
      G.m = G.m.filter(p => !p.removed && !p.dead && !p.rag && p.state === 'chat' && p.group === G);
      G.t -= dt;
      if (G.m.length < 2 || G.t <= 0) { for (const p of G.m) p.leaveChat(); this.groups.splice(i, 1); continue; }
      G.swapT -= dt;
      if (G.swapT <= 0) {
        G.spk = (G.spk + 1 + (G.m.length > 2 && Math.random() < 0.4 ? 1 : 0)) % G.m.length;
        G.swapT = rand(2.5, 6.5);
        if (Math.random() < 0.22) G.laugh = rand(0.9, 1.6);
        else SmallTalk.next(G, G.m[G.spk % G.m.length]);
      }
      G.laugh = Math.max(0, G.laugh - dt);
      const spk = G.m[G.spk % G.m.length];
      for (let k = 0; k < G.m.length; k++) {
        const p = G.m[k], a = p.anim, talking = p === spk;
        a.talk = talking && G.laugh <= 0;
        a.gest = damp(a.gest, talking && G.laugh <= 0 ? 1 : 0, 2.5, dt);
        // listeners watch the speaker; the speaker looks from one to another
        p.chatLook = talking ? G.m[(k + 1 + (Math.floor(p.t / 2.7) % (G.m.length - 1))) % G.m.length] : spk;
        if (!talking && Math.random() < dt * 0.3) a.nod = 1;
        a.face = G.laugh > 0 ? [0.95, 0.22 + 0.12 * Math.abs(Math.sin(p.t * 13 + k)), 0.25] : null;
      }
    }
  },
  // one more passer-by round the player: on the sidewalk nearest a random spot 15 to 95 m away, or (half the
  // time) one along the street the camera's looking down, 30 to 98 m off, so the street you see fills up too.
  // Whoever comes out where the camera can see fades in over a moment (a dither, Humans.write), never closer
  // than 35 m; nearer than that only where a building hides the spot.
  trySpawn(px, pz) {
    const n0 = this.list.length;
    this.spawnOne(px, pz);
    for (let i = n0; i < this.list.length; i++) this.list[i].fadeIn();
  },
  spawnOne(px, pz) {
    let x, z;
    if (Math.random() < 0.55) {
      // (just in from the curb either side of the line of sight: the sidewalks of the street you're looking down,
      // when you are; anywhere ahead when you're not)
      const fw = _v3.set(0, 0, -1).applyQuaternion(camera.quaternion), fl = Math.hypot(fw.x, fw.z) || 1, fx = fw.x / fl, fz = fw.z / fl;
      const r = rand(30, 98), lat = (Math.random() < 0.5 ? -1 : 1) * rand(HR + 3, HR + 10);
      x = camera.position.x + fx * r - fz * lat; z = camera.position.z + fz * r + fx * lat;
    } else {
      const a = Math.random() * TAU, r = rand(15, 95);
      x = px + Math.cos(a) * r; z = pz + Math.sin(a) * r;
    }
    const b = blockAt(x, z);
    if (!b) return;
    if (Math.random() > (DIST[b.d] || DIST.O).peds) return;
    const s = (ringProject(b, x, z) + rand(-6, 6) + b.per) % b.per;
    ringPos(b, s, _rp);
    if (d2(_rp.x, _rp.z, px, pz) < 18 * 18) return;
    const cdx = _rp.x - camera.position.x, cdz = _rp.z - camera.position.z, cd = Math.hypot(cdx, cdz) || 1;
    const fw = _v3.set(0, 0, -1).applyQuaternion(camera.quaternion), fl = Math.hypot(fw.x, fw.z) || 1;
    // (right in view and close: someone comes out of a door near there instead, if there's one)
    if (cd < 35 && (cdx * fw.x + cdz * fw.z) / (cd * fl) > 0.45 && (cd < 20 || lineOfSight(camera.position.x, camera.position.z, _rp.x, _rp.z))) { this.doorSpawn(_rp.x, _rp.z); return; }
    if (Math.random() < 0.06 && this.groups.length < 5) { if (this.makeGroup(b, s, Math.random() < 0.6 ? 2 : 3)) return; }
    // now and then someone out for a run (mornings and evenings most)
    const hr = Time.hour, runHour = (hr > 6 && hr < 10) || (hr > 16.5 && hr < 20);
    if (Math.random() < (runHour ? 0.09 : 0.03) && Time.night < 0.3) {
      const fem = Math.random() < 0.5;
      const look = fillLook({ fem, jacket: false, phone: false, backpack: false, skirt: null, glasses: Math.random() < 0.35, topKind: 2, sleeve: pick([-0.12, 0.22]), neck: fem ? 2.3 : 0.25,
        shirt: pick(['#141416', '#f2efe6', '#2d4fa1', '#c43c3c', '#3d5a3a', '#d4892a', '#7a3a8a', '#1f6a8a']),
        shorts: !fem || Math.random() < 0.4, bottomKind: 2, pants: pick(['#141416', '#1a1a1e', '#2a2b30', '#26324a']), shoe: 'sneaker', age: rand(0, 0.45) });
      const ped = new Ped(_rp.x, _rp.z, { h: _rp.h, look });
      ped.block = b; ped.s = s; ped.state = 'walk'; ped.jogger = true; ped.speed = rand(2.5, 3.2); ped.anim.jog = 1;
      return;
    }
    // two people walking together, chatting
    if (Math.random() < 0.1) {
      const sp = rand(1.05, 1.4), dir = Math.random() < 0.5 ? 1 : -1;
      const wl = wealthAt(_rp.x, _rp.z);
      const a = new Ped(_rp.x, _rp.z, { h: _rp.h, look: { wealth: wl } }), c = new Ped(_rp.x, _rp.z, { h: _rp.h, look: { wealth: wl } });
      for (const [p, side] of [[a, -1], [c, 1]]) { p.block = b; p.s = s; p.state = 'walk'; p.dir = dir; p.speed = sp; p.pairSide = side; p.latR = 0.3 + side * 0.34; }
      a.partner = c; c.partner = a; a.pairT = rand(1, 3);
      return;
    }
    const ped = new Ped(_rp.x, _rp.z, { h: _rp.h, look: { wealth: wealthAt(_rp.x, _rp.z) } });
    ped.block = b; ped.s = s; ped.state = 'walk';
    if (Math.random() < 0.08) { ped.state = 'idle'; ped.timer = rand(3, 10); }
  },
  spawnAt(x, z, opts) { return new Ped(x, z, opts); },
  // someone on the sidewalks of the street the camera's looking down, 12 to 42 m off: out of a door there if the
  // spot's in plain view, or just walking (fading in) if a building hides it
  spawnInView(px, pz) {
    const fw = _v3.set(0, 0, -1).applyQuaternion(camera.quaternion), fl = Math.hypot(fw.x, fw.z) || 1, fx = fw.x / fl, fz = fw.z / fl;
    const r = rand(12, 42), lat = (Math.random() < 0.5 ? -1 : 1) * rand(HR + 3, HR + 10);
    const x = camera.position.x + fx * r - fz * lat, z = camera.position.z + fz * r + fx * lat;
    const b = blockAt(x, z);
    if (!b || Math.random() > (DIST[b.d] || DIST.O).peds) return null;
    const s = ringProject(b, x, z);
    ringPos(b, s, _rp);
    if (lineOfSight(camera.position.x, camera.position.z, _rp.x, _rp.z)) return this.doorSpawn(_rp.x, _rp.z);
    if (d2(_rp.x, _rp.z, px, pz) < 14 * 14) return null;
    const p = new Ped(_rp.x, _rp.z, { h: _rp.h, look: { wealth: wealthAt(_rp.x, _rp.z) } });
    p.block = b; p.s = s; p.state = 'walk'; p.fadeIn();
    return p;
  },
  // someone coming out of a door near (x, z) onto the sidewalk: an open shop's, or an office tower's in office hours
  // (out through the door, so nobody appears out of thin air even right in front of the camera)
  doorSpawn(x, z) {
    const cx = camera.position.x, cz = camera.position.z, hr = Time.hour;
    let best = null, bd = 16 * 16;
    for (const S of Shops.near(x, z, 16, _doorShops)) {
      if (S.kind === 'office' || (typeof Interiors !== 'undefined' && S === Interiors.inside) || !Shops.open(S)) continue;
      const d = d2(S.out.x, S.out.z, x, z);
      if (d < bd) { bd = d; best = { ix: S.inn.x, iz: S.inn.z, ox: S.out.x, oz: S.out.z, h: S.face + Math.PI }; }
    }
    if (hr > 7 && hr < 20 && typeof Offices !== 'undefined') for (const D of Offices.doors) {
      const d = d2(D.rx, D.rz, x, z);
      if (d < bd) { bd = d; best = { ix: D.inn.x, iz: D.inn.z, ox: D.rx, oz: D.rz, h: D.h }; }
    }
    if (!best || d2(best.ox, best.oz, cx, cz) < 9 * 9 || Humans.free.length < 12) return null;
    const p = new Ped(best.ix, best.iz, { h: best.h, look: { wealth: wealthAt(best.ox, best.oz) } });
    p.state = 'goto'; p.target = { x: best.ox, z: best.oz, then: 'walk' };
    return p;
  },
  // somewhere to crouch: the far side of a parked car from the target
  findCover(p, tx, tz) {
    let best = null, bs = 13 * 13;
    // a stopped car between them and the target
    for (const v of Vehicles.list) {
      if (v.removed || v.dead || v.speed > 1 || v.isPlayer) continue;
      const dd = d2(v.cx, v.cz, p.x, p.z);
      if (dd > bs) continue;
      const ax = v.cx - tx, az = v.cz - tz, al = Math.hypot(ax, az) || 1;
      if (al < 6) continue;
      const off = v.t.Wd / 2 + 0.85;
      const cx = v.cx + ax / al * off, cz = v.cz + az / al * off;
      if (!pointFree(cx, cz, 0.35)) continue;
      bs = dd; best = { v, x: cx, z: cz };
    }
    // anything solid: a spot nearby where a crouch is hidden from the target but standing up gives a clear shot
    const ty = (Player.vehicle ? Player.vehicle.y + 1 : Player.y + 1.3);
    for (let i = 0; i < 9; i++) {
      const ang = i / 9 * TAU + p.id * 0.7, r = 2 + (i % 3) * 2.6;
      const x = p.x + Math.sin(ang) * r, z = p.z + Math.cos(ang) * r;
      const dd = r * r + 6;
      if (dd >= bs || d2(x, z, tx, tz) < 49) continue;
      if (!pointFree(x, z, 0.36)) continue;
      const gy = groundHeight(x, z);
      if (Shots.clear(tx, ty, tz, x, gy + 0.75, z)) continue;
      if (!Shots.clear(tx, ty, tz, x, gy + 1.5, z)) continue;
      bs = dd; best = { x, z };
    }
    return best;
  },
  // someone climbs out of a car and then does `then`
  fromCar(v, side, look, then, opts = {}) {
    const p = new Ped(v.x, v.z, Object.assign({ look, h: v.h, state: 'leavecar' }, opts));
    p.exitSeq = { v, side, t: 0, then };
    p.state = 'leavecar';
    if (side === 1) { if (opts.hide) v.hideDriver = true; } else v.clearPassenger();
    return p;
  },
  // (own: the player's gunfire, which the brain hears for itself)
  scare(x, z, radius, time, except, own) {
    if (typeof Brain !== 'undefined' && Brain.on && !own) Brain.scare(x, z, radius, time, except);
    for (const p of this.list) {
      if (p.mind && Brain.on) continue;
      if (p === except || p.cop || (p.tag && p.tag !== 'shop' && p.tag !== 'life') || p.rag || p.state === 'getup' || p.state === 'wait' || p.state === 'fight' || p.state === 'leavecar') continue;
      if (d2(p.x, p.z, x, z) < radius * radius) { p.state = 'flee'; p.timer = time + rand(0, 3); p.flee.x = x; p.flee.z = z; p.hands = Math.random() < 0.3; p.panic = Math.random() < 0.5; }
    }
  },
  hitByCars() {
    for (const p of this.list) {
      // (a friend's figure: whatever hits them here happens in their own city, not this one)
      if (p.rag || p.removed || p.state === 'leavecar' || p.remote) continue;
      const v = Body.carContact(p, 0.3);
      if (!v) continue;
      if (v === true) { if (p.state === 'walk' && p.block) p.s = ringProject(p.block, p.x, p.z); continue; }
      const sp = Body.hitByCar(p, v);
      p.state = 'fly'; p.hp -= sp * 6; if (p.hp <= 0) p.ko = true;
      Peds.scare(p.x, p.z, 30, 6);
      if (p.tag && Missions.onPedHurt) Missions.onPedHurt(p);
      if (v.isPlayer) { Police.crime(p.cop ? 'hitCop' : 'hitPed', p.x, p.z); Game.stat('peds'); }
    }
  },
  separate() {
    const L = this.list;
    for (let i = 0; i < L.length; i++) L[i]._li = i;
    for (let i = 0; i < L.length; i++) {
      const a = L[i];
      if (a.rag || a.shield) continue;
      // (each pair once: only those binned near, and later in the list)
      const cells = Bins.pedsNear(a.x, a.z, 0.7, _sepCells);
      for (let ci = 0; ci < cells.length; ci++) for (const b of cells[ci]) {
        if (b._li <= i || b.removed || L[b._li] !== b) continue;
        if (b.rag || b.shield) continue;
        // (a barber close round the chair, and whoever's in it, keep their places)
        if (a.noSep && b.noSep) continue;
        const dx = b.x - a.x, dz = b.z - a.z, dd = dx * dx + dz * dz;
        if (dd > 0.36 || dd < 1e-6) continue;
        const d = Math.sqrt(dd), push = (0.6 - d) * 0.5;
        if (a.state !== 'walk' && a.state !== 'sit' && a.state !== 'remote') { a.x -= dx / d * push; a.z -= dz / d * push; }
        if (b.state !== 'walk' && b.state !== 'sit' && b.state !== 'remote') { b.x += dx / d * push; b.z += dz / d * push; }
      }
      // keep people out of the player
      if (!Player.vehicle && !Player.rag && !(a.noSep && Player.state === 'act')) {
        const dx = a.x - Player.x, dz = a.z - Player.z, dd = dx * dx + dz * dz;
        if (dd < 0.42 && dd > 1e-6) {
          const d = Math.sqrt(dd), k = (0.65 - d);
          if (a.state !== 'walk' && a.state !== 'sit' && a.state !== 'remote') { a.x += dx / d * k * 0.6; a.z += dz / d * k * 0.6; }
          if (a.state !== 'walk') { Player.x -= dx / d * k * 0.4; Player.z -= dz / d * k * 0.4; }
          // barged into: a stumble and a dirty look
          if (Math.hypot(Player.vx || 0, Player.vz || 0) > 2.4 && !(a.annoyT > 0) && !a.cop && !a.tag && a.state !== 'fight') {
            a.annoyT = rand(2, 3.5);
            a.anim.jolt(-2.5, 0, 0, 2.5, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2);
            a.shove(dx / d * 1.2, dz / d * 1.2);
            if (a.mind) Brain.bumped(a);
          }
        }
      }
    }
  },
  // drivers and passengers sitting in cars near the camera
  updateRiders(dt) {
    const cx = camera.position.x, cz = camera.position.z;
    for (const v of Vehicles.list) {
      const near = !v.removed && d2(v.cx, v.cz, cx, cz) < 78 * 78;
      const wantD = near && v.driver === 'npc' && !v.dead && !v.hideDriver;
      if (wantD) {
        if (!v.drv) {
          if (v.ai && v.ai.look) v.ai.look = fillLook(v.ai.look);
          const look = (v.ai && v.ai.look) || v.drvLook || (v.drvLook = fillLook(v.policeUnit ? LOOK_COP : null));
          const slot = Humans.alloc(look);
          if (slot >= 0) v.drv = { slot, rig: new Rig(look), anim: new Anim(), look };
        }
        if (v.drv) this.seat(v, v.drv, 1, dt);
      } else if (v.drv) { Holster.drop(v.drv); Humans.release(v.drv.slot); v.drv = null; }
      const wantP = near && v.paxLook && !v.dead;
      if (wantP) {
        if (!v.pax) { const slot = Humans.alloc(v.paxLook); if (slot >= 0) v.pax = { slot, rig: new Rig(v.paxLook), anim: new Anim(), look: v.paxLook }; }
        if (v.pax) this.seat(v, v.pax, -1, dt);
      } else if (v.pax) { Holster.drop(v.pax); Humans.release(v.pax.slot); v.pax = null; }
    }
  },
  seat(v, r, side, dt) {
    const a = r.anim;
    const dead = side > 0 ? v.drvDead : v.paxDead;
    a.seat = 1; a.steer = damp(a.steer, side > 0 && !dead ? v.steer : 0, 8, dt);
    a.slump = damp(a.slump, dead ? 1 : 0, 5, dt);
    if (side < 0) { a.p.aFl0 = 0; }
    // someone leaning out of the window with a gun
    const gn = v.gunner && v.gunner.side === side && !dead ? v.gunner : null;
    if (gn) {
      Holster.set(r, gn.gun);
      const g = Holster.ik(r);
      const sx = r.rig.pts[J_NECK * 3], sy = r.rig.pts[J_NECK * 3 + 1], sz = r.rig.pts[J_NECK * 3 + 2];
      let dx = gn.tx - sx, dy = gn.ty - sy, dz = gn.tz - sz;
      const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      g.seat = true; g.two = false; g.aim = gn.aimW; g.dx = dx; g.dy = dy; g.dz = dz; g.tx = gn.tx; g.ty = gn.ty; g.tz = gn.tz;
      g.left = side > 0 ? dx * Math.cos(v.h) - dz * Math.sin(v.h) > 0.2 : false;
      r.rec = Math.max(0, (r.rec || 0) - dt * 7); g.rec = r.rec; g.reload = -1; g.sway = 0;
      if (gn.aimW < 0.05) r.rig.ik = null;
    } else if (r.gunType) Holster.drop(r);
    a.update(dt, 0, r.rig.S);
    if (v.t.pedal && side > 0 && !dead) Bicycle.pose(a.p, v);
    if (v.t.scoot && side > 0 && !dead) Scooters.pose(a.p, v);
    if (v.t.quad && side > 0 && !dead) Quads.pose(a.p, v);
    if (side < 0 && !dead) { a.p.aFl0 = -0.4; a.p.aFl1 = -0.4; a.p.eFl0 = -1.3; a.p.eFl1 = -1.3; a.p.aYw0 = 0.5; a.p.aYw1 = 0.5; a.p.nY = 0.25 * Math.sin(a.t * 0.3); }
    if (v.policeUnit && v.siren && !dead) a.p.nY += 0.2 * Math.sin(a.t * 2.1);
    if (gn && gn.aimW > 0.3) a.p.nY = clamp(wrapAngle(Math.atan2(gn.tx - v.x, gn.tz - v.z) - v.h), -1.2, 1.2) * 0.7;
    r.rig.fk(a.p, seatRoot(r.rig.root, v, side, r.rig.S));
    if (r.gunType) { Holster.place(r, !r.rig.ik); if (gn) gn.muzzle = r.muzzle; }
    handCurl(r.rig, a, dt);
    Humans.write(r.slot, r.rig);
    if (v.t.moto && !v.t.pedal && !v.t.scoot && side > 0 && !dead) Moto.helmet(v, r.rig);
  },
  // the player drags a driver out of the seat
  ejectDriver(v) {
    const look = (v.drv && v.drv.look) || (v.ai && v.ai.look && fillLook(v.ai.look)) || v.drvLook || fillLook(v.policeUnit ? LOOK_COP : null);
    const p = new Ped(v.x, v.z, { look, h: v.h, state: 'fly', cop: false });
    if (v.policeUnit) { p.cop = true; p.look = look; }
    // start from the seated pose so the body comes out of the door
    p.anim.seat = 1; p.anim.update(0.016, 0, p.rig.S);
    p.rig.fk(p.anim.p, seatRoot(p.rig.root, v, 1, p.rig.S));
    if (v.drv) { Holster.drop(v.drv); Humans.release(v.drv.slot); v.drv = null; }
    if (v.drvDead) {
      v.drvDead = false;
      Body.ragdoll(p, Math.cos(v.h) * 1.5, 0.5, -Math.sin(v.h) * 1.5, 0.2);
      p.rd.ignoreCar = v; p.rd.ignoreT = 0.5;
      p.dead = true; p.hp = 0; p.state = 'dead'; p.deadT = 0;
      p.x = p.rd.p[J_PEL * 3]; p.z = p.rd.p[J_PEL * 3 + 2];
      return p;
    }
    const sh = Math.sin(v.h), ch = Math.cos(v.h);
    Body.ragdoll(p, ch * 3.4 - sh * 0.8, 2.2, -sh * 3.4 - ch * 0.8, 0.3);
    p.rd.ignoreCar = v; p.rd.ignoreT = 0.5;
    p.rd.push(J_PEL, ch * 1.2, 0.5, -sh * 1.2);
    p.state = 'fly'; p.hp = p.maxHp * 0.7;
    p.x = p.rd.p[J_PEL * 3]; p.z = p.rd.p[J_PEL * 3 + 2];
    if (p.tough && !p.cop) p.aggro = 25;
    // (whoever you pulled out: what they do once they're up is Brain.afterJacked's)
    if (!p.cop) p.jacked = { v, t: Game.time };
    return p;
  },
  clear() { for (const p of [...this.list]) p.remove(); this.groups = []; },
};

// ---------- the player ----------
const _coverCand = [];
const Player = {
  x: 0, z: 0, y: 0, h: 0, vx: 0, vz: 0, vy: 0, onGround: true,
  health: 100, maxHealth: 100, vehicle: null, slot: -1, state: 'foot',
  boostFuel: 1, hurtT: 0, stun: 0, rag: false, rd: null, seq: null,
  comboI: 0, comboWin: 0, queued: null, queuedT: 0, guardT: 0, lock: null, atkHit: false, gs: 0, turnRate: 0,
  init() {
    this.look = PhotoPeople.home = fillLook(Object.assign({}, LOOK_PLAYER, OUTFITS[0].look));
    this.slot = Humans.alloc(this.look);
    this.rig = new Rig(this.look);
    this.anim = new Anim();
    // the player stands and walks neutrally (no borrowed habits)
    this.anim.stance = null; this.anim.armSwing = 1; this.anim.slouch = 0; this.anim.headDown = 0;
    this.aimPt = new THREE.Vector3(); this.aimDir = new THREE.Vector3(0, 0, 1);
    Holster.set(this, Arsenal.cur);
  },
  // (y: the level to put you on where there are floors above the ground; the ground otherwise)
  place(x, z, h, y) {
    if (typeof Acts !== 'undefined' && Acts.cur) Acts.abort();
    if (this.chute) Chute.close(this);
    this.chuteOK = false;
    this.x = x; this.z = z; this.h = h; this.y = y !== undefined ? Math.max(groundHeight(x, z), floorAt(x, z, y + 0.3)) : groundHeight(x, z); this.vx = this.vz = this.vy = 0;
    this.state = 'foot'; this.vehicle = null; this.rag = false; this.seq = null; this.stun = 0; this.cover = null; this.coverGo = null; this.crouch = false; this.vault = null; this.jumpT = 0; this.landT = 0;
    const a = this.anim; a.clip = null; a.atk = null; a.seat = 0; a.guard = 0; a.block = 0; a.r.fill(0); a.reach = 0; a.legYaw = 0; a.slump = 0; a.swim = 0; a.swimUnder = 0;
    if (this.sw) { this.sw.under = false; this.sw.climb = null; this.sw.breath = 1; }
    if (this.swimGun && Arsenal.owned(this.swimGun)) Arsenal.select(this.swimGun);
    this.swimGun = null; this.wadeDepth = 0;
    if (typeof Underwater !== 'undefined') Underwater.set(false);
    this.rig.blendT = 1;
    this.reloadT = 0; this.aimW = 0; this.fireHold = 0; this.autoT = 0; this.driveBy = false; this.aiming = false; this.scoped = false; this.rec = 0;
  },
  get inCar() { return !!this.vehicle; },
  get speed() { return this.vehicle ? this.vehicle.speed : Math.hypot(this.vx, this.vz); },
  hurt(amount, cause) {
    if (Game.over) return;
    this.health = Math.max(0, this.health - amount);
    this.hurtT = 0.5; this.lastHurt = Game.time;
    $('flash').style.opacity = 1; setTimeout(() => { $('flash').style.opacity = 0; }, 160);
    if (this.health <= 0) {
      if (this.state === 'foot' || this.state === 'getup') this.knock(rand(-1, 1), rand(-1, 1), 0.5);
      Game.knockedOut(cause);
    }
  },
  shove(vx, vz) { this.vx += vx; this.vz += vz; },
  takeHit(dmg, att, A, fx, fz, blocked) {
    this.stun = blocked ? 0.1 : Math.max(this.stun, A.kind === 'body' ? 0.5 : 0.3);
    if (!blocked && this.health - dmg <= 0) {
      this.health = 0;
      const k = 2.5 + A.push;
      this.knock(fx * k, fz * k, 0.8);
      if (A.kind !== 'body') this.rd.push(J_HEAD, fx * 4, 1, fz * 4);
      Game.knockedOut('fight');
      return;
    }
    this.hurt(dmg, 'fight');
  },
  update(dt) {
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.updateFocus();
    if (this.state !== 'foot' && this.state !== 'getup') { this.leaveCover(); this.crouch = false; this.vault = null; }
    switch (this.state) {
      case 'car': this.updateSeated(dt); break;
      case 'entering': case 'exiting': this.updateSeq(dt); break;
      case 'fly': case 'down': this.updateRagdoll(dt); break;
      case 'swim': Swim.update(this, dt); break;
      case 'act': this.updateAct(dt); break;
      case 'skate': Skate.ride(dt); break;   // (V224: on a skateboard, 10zzzw_skate.js)
      default: this.updateFoot(dt);
    }
    // pulling the ski mask on or off: both hands up to the head and down again
    if (this.maskT > 0) { this.maskT = Math.max(0, this.maskT - dt); this.anim.cower = Math.sin(clamp(1 - this.maskT / 0.75, 0, 1) * Math.PI) * 0.8; }
    else if (this.anim.cower) this.anim.cower = 0;
    handCurl(this.rig, this.anim, dt);
    Humans.write(this.slot, this.rig);
    if (!this.vehicle) this.boostFuel = Math.min(1, this.boostFuel + dt * 0.08);
  },
  // ----- doing something on the spot (Acts, in 10q_acts.js): held where the activity puts you, the body driven by it -----
  updateAct(dt) {
    const a = this.anim;
    if (!Acts.cur) { this.state = 'foot'; return; }
    Acts.update(dt);
    const A = Acts.cur;
    if (!A || this.state !== 'act') return;
    const st = A.st;
    this.vx = this.vz = this.vy = 0; this.onGround = true; this.aimW = 0; this.raised = false; this.aiming = false;
    this.rig.ik = null; a.gun = 0; a.aimW = 0;
    const speed = st && st.drive ? st.drive(a, dt, A) || 0 : 0;
    const foot = a.update(dt, speed, this.rig.S);
    if (foot && st && st.step) st.step(this);
    this.rig.fk(a.p, rootMatrix(this.rig.root, this.x, this.y, this.z, this.h, this.rig.S));
    if (st && st.ik) { st.ik(this.rig, A); this.rig.updatePoints(); }
    this.rig.stepBlend(dt);
    Holster.place(this, true);
  },
  // ----- on foot -----
  updateFoot(dt) {
    const inp = Input.state, a = this.anim;
    if (this.state === 'getup' && !a.clip) this.state = 'foot';
    this.stun = Math.max(0, this.stun - dt);
    const can = this.state === 'foot' && this.stun <= 0 && !Game.over && !Game.holdControls;
    const pushing = typeof Market !== 'undefined' && Market.pushing();
    // vaulting over something: a short hop that ignores collisions
    if (this.vault) { this.updateVault(dt); return; }
    const yaw = CameraRig.yaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
    let wx = 0, wz = 0;
    if (can) { wx = fx * inp.moveY + rx * inp.moveX; wz = fz * inp.moveY + rz * inp.moveX; }
    let wl = Math.hypot(wx, wz);
    if (wl > 1) { wx /= wl; wz /= wl; wl = 1; }
    // weapons: switching, and whether the gun is up
    if (this.state === 'foot' && !Game.over) this.switchWeapons(inp);
    const armed = Arsenal.armed;
    const throwing = !!(a.atk && a.atkName === 'throw');
    if (this.wasThrowing && !throwing && armed) this.rig.startBlend(0.22);
    this.wasThrowing = throwing;
    // fighting stance (fists only)
    const foe = armed ? null : this.nearestFoe(5);
    const blocking = can && !armed && inp.block && !a.atk;
    if (!armed && (a.atk || blocking || foe)) this.guardT = 2.2; else this.guardT = Math.max(0, this.guardT - dt);
    a.guard = damp(a.guard, this.guardT > 0 ? 1 : 0, 9, dt);
    a.block = damp(a.block, blocking ? 1 : 0, 18, dt);
    // Q: a kick when squared up in a fist fight, otherwise into or out of cover
    if (can && inp.coverPressed && pushing) { Market.letGo(); inp.coverPressed = false; }
    if (can && inp.coverPressed) {
      if (!armed && foe && (a.guard > 0.5 || blocking)) inp.kickPressed = true;
      else if (this.cover || this.coverGo) this.leaveCover();
      else {
        const c = this.findCoverSpot();
        if (c) { this.coverGo = c; this.crouch = false; this.coverGoT = 0; }
        else HUD.toast('Nothing to take cover behind here');
      }
    }
    // Ctrl: crouch and creep
    if (can && inp.crouchPressed && !this.cover && !this.coverGo) { this.crouch = !this.crouch; if (this.crouch) HUD.hint('crouch', 'Crouched: slower, quieter and harder to spot. Ctrl again to stand.'); }
    // sprinting costs stamina
    this.updateStamina(dt, can && inp.sprint && wl > 0.1 && !this.cover && !this.coverGo);
    const sprint = this.sprinting;
    if (sprint) this.crouch = false;
    if (can && armed && (inp.fire || inp.firePressed)) this.fireHold = 0.7; else this.fireHold = Math.max(0, (this.fireHold || 0) - dt);
    this.aiming = can && armed && inp.aim && !throwing;
    const raised = can && armed && !throwing && (this.aiming || this.fireHold > 0 || this.autoT > 0);
    this.raised = raised;
    // firing from cover without aiming: blind, over the top
    this.blind = !!(this.cover && raised && !this.aiming);
    this.scoped = this.aiming && Arsenal.w.scope && this.aimW > 0.8;
    // (V63: quicker on your feet: a 5.4 m/s run, a 9 m/s sprint)
    let top = sprint ? 9.0 : 5.4;
    if (this.crouch) top = 1.8;
    if (a.guard > 0.5 && !sprint) top = 2.6;
    if (blocking) top = 1.3;
    if (raised) top = this.aiming ? (this.crouch ? 1.5 : 2.4) : 3.4;
    if (a.atk) top = throwing ? 1.6 : 0.5;
    if (this.state === 'getup') top = 0;
    if (pushing) top = Math.min(top, Market.pushBack ? MKT.backTop : MKT.cartTop);
    else if (typeof Market !== 'undefined' && Market.carry) top = Math.min(top, 3.6);
    if (typeof Burglary !== 'undefined' && Burglary.carry) top = Math.min(top, BURGLARY.carryTop);
    // wading: the deeper the water, the slower the going
    const wd = this.wadeDepth || 0;
    if (wd > 0.3) top *= 1 - 0.55 * clamp((wd - 0.3) / 0.9, 0, 1);
    // (V201: someone held in front of you: a walk)
    if (typeof Shield !== 'undefined' && Shield.p) top = Math.min(top, SHIELD.top);
    let tvx = wx * top, tvz = wz * top;
    if (this.coverGo || this.cover) { const cv = this.coverMove(dt, wx, wz, wl, can); if (cv) { tvx = cv[0]; tvz = cv[1]; } }
    if (this.chute) {
      // (V71: a sport canopy flies faster, drifts with the wind and slows right down in a flare)
      const cs = this.skyChute ? (this.skyFlare ? 3.0 : 9.5) : 7, wv = this.skyChute ? SKY.wind : null;
      tvx = wx * cs + (wv ? wv.x : 0); tvz = wz * cs + (wv ? wv.z : 0); this.vx = damp(this.vx, tvx, 1.1, dt); this.vz = damp(this.vz, tvz, 1.1, dt);
    }
    // (V71: in freefall, the movement keys track you across the sky)
    else if (this.freefall) { this.vx = damp(this.vx, wx * 14, 0.7, dt); this.vz = damp(this.vz, wz * 14, 0.7, dt); }
    // in the air you go where your jump sent you (only the slightest push)
    else if (!this.onGround) { this.vx = damp(this.vx, tvx, 0.35, dt); this.vz = damp(this.vz, tvz, 0.35, dt); }
    // gun up, in cover, mid-swing or squared up: short quick steps
    else if (raised || this.cover || this.coverGo || a.atk || blocking || this.state === 'getup' || (a.guard > 0.5 && !sprint)) {
      const acc = wl > 0.1 || this.cover || this.coverGo ? 11 : 16;
      this.vx = damp(this.vx, tvx, acc, dt); this.vz = damp(this.vz, tvz, acc, dt);
    } else this.runMomentum(dt, tvx, tvz);
    // facing: toward where we move, square up to whoever we're fighting, down the sights, or at the cover
    let wantH = null;
    if (raised || throwing) wantH = this.autoTarget && this.autoT > 0 ? Math.atan2(this.autoTarget.x - this.x, this.autoTarget.z - this.z) : yaw + Math.PI;
    else if (this.cover) wantH = Math.atan2(-this.cover.nx, -this.cover.nz);
    else if (this.coverGo) wantH = Math.atan2(this.coverGo.x - this.x, this.coverGo.z - this.z);
    else if (a.atk && this.lock && !this.lock.removed && !this.lock.rag) wantH = Math.atan2(this.lock.x - this.x, this.lock.z - this.z);
    else if (a.guard > 0.5 && foe && !sprint) wantH = Math.atan2(foe.x - this.x, foe.z - this.z);
    else if (wl > 0.1) wantH = Math.atan2(wx, wz);
    const before = this.h;
    if (pushing) Market.pushTurn(this, wx, wz, wl, dt);
    else if (wantH !== null && this.state === 'foot') this.h = dampAngle(this.h, wantH, raised ? 22 : a.atk ? 16 : sprint ? 7 : 11, dt);
    this.turnRate = damp(this.turnRate, wrapAngle(this.h - before) / Math.max(dt, 1e-4), 10, dt);
    const gsp = Math.hypot(this.vx, this.vz);
    a.lean = damp(a.lean, raised ? 0 : clamp(-this.turnRate * gsp * 0.02, -0.2, 0.2), 6, dt);
    // crouched: on purpose, or down behind low cover until popping up to aim
    const low = this.cover && this.cover.h < 1.75;
    let ck = 0;
    if (this.cover) ck = low ? (this.aiming ? 0 : this.blind ? 0.4 : 1) : (this.aiming ? 0 : 0.35);
    else if (this.crouch) ck = raised ? 0.55 : 1;
    a.crouch = damp(a.crouch, ck, 10, dt);
    a.dance = damp(a.dance, this.dancing ? 1 : 0, 3, dt);
    // strafing with the gun up: hips toward the feet, or step backward
    let ly = 0, back = false;
    if (raised && gsp > 0.4 && !this.cover) {
      const rel = wrapAngle(Math.atan2(this.vx, this.vz) - this.h);
      if (Math.abs(rel) < 1.9) ly = clamp(rel, -1.15, 1.15);
      else { back = true; ly = clamp(wrapAngle(rel - Math.PI), -1.15, 1.15); }
    }
    a.back = pushing ? Market.pushBack : back;
    a.legYaw = damp(a.legYaw, ly, 10, dt);
    // close the distance during a swing
    let lunge = 0;
    if (a.atk && this.lock && !this.lock.rag && a.atkT < a.atk.hit + 0.02) {
      const dx = this.lock.x - this.x, dz = this.lock.z - this.z, d = Math.hypot(dx, dz);
      const want = a.atk.close;
      if (d > want && d < 3.4) { lunge = Math.min(d - want, 6.5 * dt); this.x += dx / d * lunge; this.z += dz / d * lunge; }
    }
    // Space: vault anything low in front, otherwise jump: a quick dip at the knees, then up, about half a metre
    if (can && inp.jumpPressed && this.onGround && !pushing && !a.atk && !blocking && !this.cover && !this.coverGo && !(this.jumpT > 0) && !(this.landT > 0.15)) {
      const vt = this.findVault(wl > 0.1 ? wx : Math.sin(this.h), wl > 0.1 ? wz : Math.cos(this.h));
      if (vt) { this.startVault(vt); return; }
      this.jumpT = 0.1; this.crouch = false; a.land = Math.max(a.land, 0.45);
    }
    if (this.jumpT > 0) {
      this.jumpT -= dt;
      if (this.jumpT <= 0 && this.onGround) {
        const run = Math.hypot(this.vx, this.vz);
        this.vy = 3.05 + Math.min(0.35, run * 0.05); this.onGround = false; Audio.footstep(this.x, this.z, 0.6);
        // (a take-off costs some of a flat-out sprint: a running jump carries four or five metres, not seven)
        if (run > 7) { const k = (7 + (run - 7) * 0.35) / run; this.vx *= k; this.vz *= k; }
        // a tired runner doesn't jump as well
        if (this.stamina !== undefined && this.stamina < 15) this.vy *= 0.88;
      }
    }
    this.landT = Math.max(0, (this.landT || 0) - dt);
    this.vy -= GRAV * dt;
    // out of an aircraft: the parachute opens by itself a moment into the fall and lets you down at a walk
    if (this.chuteOK && !this.onGround && !this.chute && this.vy < -5 && this.y - groundHeight(this.x, this.z) > 7) Chute.open(this);
    if (this.chute) this.vy = damp(this.vy, this.skyVy !== undefined ? this.skyVy : -4.4, 3.5, dt);
    // (V71: falling flat and stable, the air holds you at about 190 km/h)
    else if (this.freefall && this.vy < 0) this.vy += GRAV * (this.vy * this.vy) / (SKY.term * SKY.term) * dt;
    this.px0 = this.x; this.pz0 = this.z;
    this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;
    // (the ground, or a floor above it: upstairs, on the stairs)
    const gh = Math.max(groundHeight(this.x, this.z), floorAt(this.x, this.z, this.y));
    if (this.chute && this.y <= gh + 0.05) Chute.close(this);
    if (this.y <= gh) {
      if (!this.onGround) this.landed(-this.vy);
      this.y = gh; this.vy = 0; this.onGround = true;
      if (this.state !== 'foot' && this.state !== 'getup') return;
    } else if (this.y > gh + 0.35) this.onGround = false;
    else if (this.onGround) this.y = gh;
    const st = Vehicles._st; st.x = this.x; st.z = this.z;
    // (wading out into the sea: the line that stops cars at the water's edge doesn't stop a swimmer)
    const wading = (this.wadeDepth || 0) > 0.3;
    if (wading) Swim.seaWallsOff(true);
    if (resolveCircle(st, 0.34, this.y, null)) { this.x = st.x; this.z = st.z; }
    if (wading) Swim.seaWallsOff(false);
    if (pushing) Market.pushCollide(this);
    // deep enough to swim? (the swimming takes over from here); otherwise wading, kicking up spray
    const ws = waterSurfaceAt(this.x, this.z);
    this.wadeDepth = ws > -50 ? Math.max(0, ws - this.y) : 0;
    if (Swim.check(this, ws, groundHeight(this.x, this.z))) return;
    if (this.wadeDepth > 0.15 && this.onGround && Math.hypot(this.vx, this.vz) > 1 && Math.random() < dt * 6) FX.spray(this.x + rand(-0.3, 0.3), ws, this.z + rand(-0.3, 0.3), 0.3 + this.wadeDepth * 0.5);
    const hitCar = Body.carContact(this, 0.32);
    if (hitCar && hitCar !== true && this.state === 'foot') {
      const sp = Body.hitByCar(this, hitCar);
      this.leaveCover();
      this.state = 'fly';
      this.hurt(Math.min(70, sp * 2.6), 'car');
      return;
    }
    if (can && !pushing) this.attacks(inp, dt);
    else if (a.atk && !this.atkHit && a.atkT >= a.atk.hit) { this.atkHit = true; if (a.atkName === 'throw') this.releaseGrenade(); }
    a.air = damp(a.air, this.onGround ? 0 : 1, 9, dt);
    // the gun: where the crosshair points, how far up it is
    this.reloadT = Math.max(0, (this.reloadT || 0) - (can || this.state === 'foot' ? dt : 0));
    if (armed) this.aimAt(raised, dt, inp);
    else { this.aimW = 0; this.aimFoe = null; this.spreadNow = 0; }
    a.gun = armed && !throwing ? (Arsenal.w.two ? 2 : 1) : 0;
    a.aimW = this.aimW; a.aimPitch = this.aimPitch || 0;
    const g = armed && !throwing ? Holster.ik(this) : null;
    if (g) {
      g.aim = this.aimW; g.dx = this.aimDir.x; g.dy = this.aimDir.y; g.dz = this.aimDir.z;
      g.tx = this.aimPt.x; g.ty = this.aimPt.y; g.tz = this.aimPt.z;
      this.rec = Math.max(0, (this.rec || 0) - dt * 7); g.rec = this.rec;
      g.reload = this.reloadT > 0 ? 1 - this.reloadT / Arsenal.w.reload : -1;
      g.seat = false; g.left = false; g.sway = Math.sin(a.ph) * 0.05 * a.amp;
    } else this.rig.ik = null;
    const foot = a.update(dt, gsp + lunge / Math.max(dt, 1e-4) * 0.3, this.rig.S);
    if (foot && this.onGround) Audio.footstep(this.x, this.z, gsp > 5 ? 0.55 : this.crouch ? 0.16 : 0.32);
    this.rig.fk(a.p, rootMatrix(this.rig.root, this.x, this.y, this.z, this.h, this.rig.S));
    this.rig.stepBlend(dt);
    Holster.place(this, !g || this.scoped);
    if (armed && !throwing) this.triggers(inp, dt, can, raised);
  },
  // ----- running with weight: speeding up and slowing down take a moment, and a runner can't turn on a dime -----
  runMomentum(dt, tvx, tvz) {
    const sp = Math.hypot(this.vx, this.vz), ts = Math.hypot(tvx, tvz);
    const up = 10.5, down = 11.5;
    if (ts < 0.05) {
      // stopping: a few strides from a sprint
      const ns = Math.max(0, sp - down * dt);
      if (sp > 1e-4) { this.vx *= ns / sp; this.vz *= ns / sp; }
      return;
    }
    const dx = tvx / ts, dz = tvz / ts;
    if (sp < 0.6) { const ns = Math.min(ts, sp + up * dt); this.vx = dx * ns; this.vz = dz * ns; return; }
    let cx = this.vx / sp, cz = this.vz / sp;
    const ang = Math.atan2(cx * dz - cz * dx, cx * dx + cz * dz);
    let ns = sp;
    if (Math.abs(ang) > 1.9 && sp > 2.4) {
      // doubling back at speed: plant a foot and stop first
      ns = Math.max(0, sp - (down + 4) * dt);
      if (ns < 2.4) { cx = dx; cz = dz; }
    } else {
      // how hard you can turn: a runner leans into it, so the faster you go the wider the arc
      const wmax = clamp(15 / sp, 2.2, 14), turn = clamp(ang, -wmax * dt, wmax * dt);
      const c = Math.cos(turn), sn = Math.sin(turn), nx = cx * c - cz * sn, nz = cx * sn + cz * c;
      cx = nx; cz = nz;
      // a tight turn costs some pace
      const want = ts * (Math.abs(ang) > 0.9 ? 0.8 : 1);
      ns = want > sp ? Math.min(want, sp + up * dt) : Math.max(want, sp - down * dt);
    }
    this.vx = cx * ns; this.vz = cz * ns;
  },
  // ----- coming down: soft landings bend the knees, harder ones cost pace and balance, real falls hurt -----
  landed(v) {
    const a = this.anim;
    a.land = clamp(v / 7, 0.2, 1);
    Audio.footstep(this.x, this.z, Math.min(1, 0.5 + v / 12));
    this.landT = 0.25;
    if (v > 5.2) {
      // more than about a metre and a half: the legs take it, and you stagger a step
      const k = clamp((v - 5.2) / 6, 0, 0.75);
      this.vx *= 1 - k; this.vz *= 1 - k;
      this.stun = Math.max(this.stun, 0.1 + k * 0.5);
      this.landT = 0.25 + k * 0.6;
    }
    // from two metres up it hurts; ten metres is usually the end
    if (v > 6.3) this.hurt((v - 6.3) * (v - 6.3) * 2.3, 'fall');
    // from about six metres you go down
    if (v > 10.8 && this.state === 'foot' && this.health > 0) { this.leaveCover(); this.knock(this.vx * 0.4, this.vz * 0.4, 0.3); }
  },
  // ----- stamina -----
  updateStamina(dt, want) {
    const sk = Save.d.skills;
    if (this.stamina === undefined) this.stamina = 100;
    if (want && this.stamina <= 0.5 && !this.sprintLock) { this.sprintLock = true; HUD.toast('Out of breath'); }
    if (this.sprintLock && this.stamina >= 30) this.sprintLock = false;
    this.sprinting = want && !this.sprintLock;
    if (this.sprinting) {
      this.stamina = Math.max(0, this.stamina - dt * 6.5 * (1 - sk.stamina / 100) * (this === Player ? Physique.breath() : 1));
      this.staminaT = 0;
      this.sprintRun = (this.sprintRun || 0) + Math.hypot(this.vx, this.vz) * dt;
      if (this.sprintRun > 150) { this.sprintRun = 0; Skills.add('stamina', 1); }
    } else {
      this.staminaT = (this.staminaT || 0) + dt;
      if (this.staminaT > 0.8) this.stamina = Math.min(100, this.stamina + dt * 20);
    }
  },
  // ----- cover -----
  // the nearest point on something solid, with the way out from it: boxes, round things, and stopped cars
  coverSurface(src, x, z) {
    if (src instanceof Vehicle) {
      const v = src, sh = Math.sin(v.h), ch = Math.cos(v.h), dx = x - v.cx, dz = z - v.cz;
      const lx = dx * ch - dz * sh, lz = dx * sh + dz * ch, hw = v.t.Wd / 2, hl = v.t.L / 2;
      const qlx = clamp(lx, -hw, hw), qlz = clamp(lz, -hl, hl);
      let nlx = lx - qlx, nlz = lz - qlz; const l = Math.hypot(nlx, nlz);
      if (l < 1e-4) return null;
      nlx /= l; nlz /= l;
      // how tall the car is around that point (hood, roof or tailgate)
      const top = v.model.top, L = v.t.L;
      let h = 0;
      for (let k = -1; k <= 1; k++) { const f = clamp(((qlz + k * 0.35) / L + 0.5) * 24, 0, 24), i = Math.min(23, Math.floor(f)); h = Math.max(h, lerp(top[i], top[i + 1], f - i)); }
      return { x: v.cx + qlx * ch + qlz * sh, z: v.cz - qlx * sh + qlz * ch, nx: nlx * ch + nlz * sh, nz: -nlx * sh + nlz * ch, d: l, h };
    }
    if (src.isBox) {
      const qx = clamp(x, src.x0, src.x1), qz = clamp(z, src.z0, src.z1);
      let nx = x - qx, nz = z - qz; const l = Math.hypot(nx, nz);
      if (l < 1e-4) return null;
      return { x: qx, z: qz, nx: nx / l, nz: nz / l, d: l };
    }
    let nx = x - src.x, nz = z - src.z; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    return { x: src.x + nx * src.r, z: src.z + nz * src.r, nx, nz, d: Math.max(0, l - src.r) };
  },
  coverHeight(src, q) { return q && q.h !== undefined ? q.h : src.h - groundHeight(src.isBox ? (src.x0 + src.x1) / 2 : src.x, src.isBox ? (src.z0 + src.z1) / 2 : src.z); },
  // pick cover: close by, and preferably in the direction the camera faces
  findCoverSpot() {
    const yaw = CameraRig.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), px = this.x, pz = this.z;
    let best = null, bs = Infinity;
    const consider = src => {
      const q = this.coverSurface(src, px, pz);
      if (!q || q.d > 4.2) return;
      const tx = q.x - px, tz = q.z - pz, d = Math.hypot(tx, tz) || 1;
      const score = q.d - (tx * fx + tz * fz) / d * 1.6;
      if (score >= bs) return;
      const x = q.x + q.nx * 0.42, z = q.z + q.nz * 0.42;
      if (!pointFree(x, z, 0.2)) return;
      bs = score; best = { x, z, nx: q.nx, nz: q.nz, h: this.coverHeight(src, q), src };
    };
    Grid.query(px - 4.5, pz - 4.5, px + 4.5, pz + 4.5, _coverCand);
    for (const c of _coverCand) {
      if (c.dead || c.h < 0.8 || (c.y0 !== undefined && c.y0 > 1.2)) continue;
      if (!c.isBox && c.r < 0.22) continue;   // posts and poles hide nobody
      consider(c);
    }
    for (const v of Vehicles.list) {
      if (v.dead || v.removed || v.speed > 1.5 || v.isPlayer) continue;
      if (d2(v.cx, v.cz, px, pz) < 7 * 7) consider(v);
    }
    return best;
  },
  leaveCover() { this.cover = null; this.coverGo = null; },
  // in cover: run to the spot, then slide along it with A/D; pushing away or Q leaves
  coverMove(dt, wx, wz, wl, can) {
    if (this.coverGo) {
      const c = this.coverGo, dx = c.x - this.x, dz = c.z - this.z, d = Math.hypot(dx, dz);
      this.coverGoT += dt;
      if (!can || d > 7 || this.coverGoT > 2.5) { this.coverGo = null; return null; }
      if (d < 0.2) {
        this.cover = c; this.coverGo = null; Audio.footstep(this.x, this.z, 0.7);
        HUD.hint('cover', 'In cover. A / D slide along it, right-click pops up to aim, clicking without aiming fires blind. Q or walking away leaves.');
        return [0, 0];
      }
      return [dx / d * 5.2, dz / d * 5.2];
    }
    const c = this.cover, src = c.src;
    if (src instanceof Vehicle && (src.removed || src.dead || src.speed > 1.5)) { this.leaveCover(); return null; }
    if (src.dead) { this.leaveCover(); return null; }
    const away = wx * c.nx + wz * c.nz;
    if (wl > 0.5 && away > 0.7) { this.coverAwayT = (this.coverAwayT || 0) + dt; if (this.coverAwayT > 0.22) { this.leaveCover(); return null; } }
    else this.coverAwayT = 0;
    const tx = -c.nz, tz = c.nx;
    let along = wx * tx + wz * tz;
    if (Math.abs(along) < 0.3 || this.aiming) along = 0;
    if (along) {
      const nx = this.x + tx * along * 1.9 * dt, nz = this.z + tz * along * 1.9 * dt;
      const q = this.coverSurface(src, nx, nz);
      // past the end of it: stay at the edge
      if (q && q.d < 0.9) { c.nx = q.nx; c.nz = q.nz; c.x = q.x + q.nx * 0.42; c.z = q.z + q.nz * 0.42; if (q.h !== undefined) c.h = q.h; }
    }
    let gx = c.x, gz = c.z;
    // tall cover: aiming slides to the nearest edge (if it's close) and leans out past it
    if (this.aiming && c.h >= 1.75) {
      if (c.peek === undefined) {
        c.peek = 0;
        const pref = CameraRig.side >= 0 ? 1 : -1, cr = Math.cos(CameraRig.yaw), cz2 = -Math.sin(CameraRig.yaw);
        const order = (tx * cr + tz * cz2) * pref >= 0 ? [1, -1] : [-1, 1];
        let bestD = 9;
        for (const sg of order) {
          for (let d = 0.3; d <= 4.51 && d < bestD; d += 0.3) {
            const q = this.coverSurface(src, c.x + tx * sg * d, c.z + tz * sg * d);
            if (q && q.d > 0.5) {
              // only an edge with room to lean out past it
              const m = Math.max(0, d - 0.45) + 0.85;
              if (pointFree(c.x + tx * sg * m, c.z + tz * sg * m, 0.3)) { bestD = d; c.peek = sg; }
              break;
            }
          }
        }
        // settle at the corner, so letting go of aim leaves you there
        if (c.peek) { const m = Math.max(0, bestD - 0.45); c.x += tx * c.peek * m; c.z += tz * c.peek * m; }
      }
      if (c.peek) {
        gx = c.x + tx * c.peek * 0.85; gz = c.z + tz * c.peek * 0.85;
        // out past the corner: let aim assist pick up whoever is there
        if (!c.peekOut && d2(this.x, this.z, gx, gz) < 0.2 * 0.2) { c.peekOut = true; CameraRig.snapRequest = true; }
      }
      else { gx += c.nx * 0.35; gz += c.nz * 0.35; }
    } else { c.peek = undefined; c.peekOut = false; }
    let mvx = (gx - this.x) * 12, mvz = (gz - this.z) * 12;
    const ml = Math.hypot(mvx, mvz);
    if (ml > 4.5) { mvx *= 4.5 / ml; mvz *= 4.5 / ml; }
    return [mvx, mvz];
  },
  // ----- vaulting -----
  // how tall the thing at a point is: walls and props, or the car body (its hood, roof or trunk)
  obstacleAt(x, z) {
    Grid.query(x - 0.05, z - 0.05, x + 0.05, z + 0.05, _coverCand);
    for (const c of _coverCand) {
      if (c.dead || (c.y0 !== undefined && c.y0 > 1.2)) continue;
      if (c.isBox ? (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) : d2(x, z, c.x, c.z) < c.r * c.r) return { h: c.h };
    }
    for (const v of Vehicles.list) {
      if (v.dead || v.removed || v.isPlayer) continue;
      const sh = Math.sin(v.h), ch = Math.cos(v.h), dx = x - v.cx, dz = z - v.cz;
      const lx = dx * ch - dz * sh, lz = dx * sh + dz * ch;
      if (Math.abs(lx) > v.t.Wd / 2 || Math.abs(lz) > v.t.L / 2) continue;
      const top = v.model.top, f = clamp((lz / v.t.L + 0.5) * 24, 0, 24), i = Math.min(23, Math.floor(f));
      return { h: lerp(top[i], top[i + 1], f - i), car: v };
    }
    return null;
  },
  findVault(dx, dz) {
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    let hitAt = -1, h = 0;
    for (let s = 0.35; s <= 1.15; s += 0.1) { const o = this.obstacleAt(this.x + dx * s, this.z + dz * s); if (o) { hitAt = s; h = o.h; break; } }
    if (hitAt < 0 || h > 1.7 || h < 0.3) return null;
    for (let s = hitAt + 0.15; s <= hitAt + 2.6; s += 0.1) {
      const x = this.x + dx * s, z = this.z + dz * s, o = this.obstacleAt(x, z);
      if (o) { h = Math.max(h, o.h); if (h > 1.7) return null; continue; }
      if (pointFree(x, z, 0.32) && !this.obstacleAt(x + dx * 0.3, z + dz * 0.3)) return { x: x + dx * 0.3, z: z + dz * 0.3, h };
    }
    return null;
  },
  startVault(vt) {
    const d = Math.hypot(vt.x - this.x, vt.z - this.z);
    this.vault = { t: 0, dur: 0.32 + d * 0.11 + vt.h * 0.1, x0: this.x, z0: this.z, y0: this.y, x1: vt.x, z1: vt.z, h: vt.h };
    this.crouch = false; this.leaveCover();
    Audio.whoosh(this.x, this.z, 0.7);
  },
  updateVault(dt) {
    const V = this.vault, a = this.anim;
    V.t += dt;
    const u = clamp(V.t / V.dur, 0, 1), e = smooth01(u);
    this.x = lerp(V.x0, V.x1, e); this.z = lerp(V.z0, V.z1, e);
    this.y = lerp(V.y0, groundHeight(this.x, this.z), e) + Math.sin(Math.PI * u) * Math.max(0.2, V.h - 0.25);
    this.h = dampAngle(this.h, Math.atan2(V.x1 - V.x0, V.z1 - V.z0), 16, dt);
    a.air = Math.sin(Math.PI * u); a.crouch = 0.35 * Math.sin(Math.PI * u);
    a.update(dt, 3.5, this.rig.S);
    this.rig.fk(a.p, rootMatrix(this.rig.root, this.x, this.y, this.z, this.h, this.rig.S));
    Holster.place(this, true);
    if (u >= 1) {
      this.vault = null; this.onGround = true; this.vy = 0;
      this.vx = Math.sin(this.h) * 3; this.vz = Math.cos(this.h) * 3;
      a.land = 0.35; Audio.footstep(this.x, this.z, 0.7);
    }
  },
  // ----- Focus: slow motion on Caps Lock, filled by headshots, near misses and drifts -----
  focusMax() { return 10 + 20 * Save.d.skills.shooting / 100; },
  updateFocus() {
    const raw = Game.rawDt;
    if (this.focus === undefined) this.focus = 0.6;
    if (Input.state.focusPressed && !Game.over && Game.state === 'play') {
      if (this.focusOn) this.setFocus(false);
      else if (this.focus > 0.08) this.setFocus(true);
      else HUD.toast('Focus is empty. Headshots, near misses and drifts fill it.');
    }
    if (this.focusOn) {
      this.focus -= raw / this.focusMax();
      if (this.focus <= 0 || Game.over) { this.focus = Math.max(0, this.focus); this.setFocus(false); }
    } else this.focus = Math.min(1, this.focus + raw * 0.004);
  },
  setFocus(on) { if (this.focusOn === on) return; this.focusOn = on; Audio.focus(on); },
  addFocus(f) {
    if (this.focusOn) return;
    this.focus = Math.min(1, (this.focus || 0) + f);
    if (this.focus > 0.5 && !IS_TOUCH) HUD.hint('focus', 'Focus is charged (the yellow bar). Press Caps Lock or X to slow time down.');
  },
  // ----- guns -----
  get armor() { return Save.d.armor || 0; },
  set armor(v) { Save.d.armor = clamp(v, 0, 100); },
  gunHint() { return IS_TOUCH ? 'Tap Shoot to fire at whoever is in front of you; hold it to keep firing. Gun switches weapons.' : 'Hold right-click to aim: it locks on whoever is nearest the crosshair and stays on them while you hold it (flick the mouse to move to the next one). Click to fire, R to reload. Q takes cover. Hold Tab for the weapon wheel.'; },
  onSwitch() {
    Holster.set(this, Arsenal.cur);
    this.reloadT = 0; this.fireT = Math.max(this.fireT || 0, 0.2); this.bloom = 0;
    if (this.rig) this.rig.startBlend(0.18);
    Audio.equip();
  },
  switchWeapons(inp) {
    if (inp.weaponSlot >= 0) { const k = GUN_ORDER[inp.weaponSlot]; if (k && Arsenal.owned(k)) { if (k !== Arsenal.cur) Arsenal.select(k); else HUD.weaponStrip(); } }
    if (inp.weaponDelta) Arsenal.cycle(inp.weaponDelta);
  },
  // work out the aim point: straight down the camera, or onto a target for pads and touch
  aimAt(raised, dt, inp) {
    const W = Arsenal.w;
    if (!this.aimPt) { this.aimPt = new THREE.Vector3(); this.aimDir = new THREE.Vector3(0, 0, 1); }
    this.aimW = damp(this.aimW || 0, raised ? (this.reloadT > 0 ? 0.45 : 1) : 0, raised ? 16 : 9, dt);
    // touch: a tap picks a target in front of you and turns to it
    this.autoT = Math.max(0, (this.autoT || 0) - dt);
    if (IS_TOUCH && !inp.aim && (inp.firePressed || inp.touchFire)) {
      if (inp.firePressed || !this.autoTarget || !this.validTarget(this.autoTarget, W.range)) this.autoTarget = this.findTarget(Math.sin(this.h), Math.cos(this.h), 0.55, W.range * 0.85);
      this.autoT = 0.8;
    }
    // gun down and nothing to aim at: skip the ray test
    if (!raised && this.aimW < 0.04 && this.autoT <= 0) {
      this.aimPt.set(this.x + Math.sin(this.h) * 20, this.y + 1.3, this.z + Math.cos(this.h) * 20);
      this.aimDir.set(Math.sin(this.h), 0, Math.cos(this.h)); this.aimPitch = 0; this.aimFoe = null;
      this.bloom = Math.max(0, (this.bloom || 0) - dt * W.bloom * 8); this.spreadNow = W.hipSpread;
      return;
    }
    const cam = camera.position, fwd = _pv.set(0, 0, -1).applyQuaternion(camera.quaternion);
    let ox = cam.x, oy = cam.y, oz = cam.z;
    // start the ray level with the player so nothing behind them gets in the way
    const sk = Math.max(0, (this.x - cam.x) * fwd.x + (this.y + 1.4 - cam.y) * fwd.y + (this.z - cam.z) * fwd.z);
    ox += fwd.x * sk; oy += fwd.y * sk; oz += fwd.z * sk;
    let tgt = null;
    if (this.autoT > 0 && this.autoTarget && this.validTarget(this.autoTarget, W.range)) tgt = this.autoTarget;
    else if (inp.padAim && raised) {
      // a gamepad's aim trigger settles on whoever is nearest the crosshair
      if (!this.padLock || !this.validTarget(this.padLock, W.range)) this.padLock = this.findTarget(fwd.x, fwd.z, 0.93, W.range, true);
      tgt = this.padLock;
      if (tgt) { const tx = tgt.x - cam.x, tz = tgt.z - cam.z; CameraRig.yaw = dampAngle(CameraRig.yaw, Math.atan2(-tx, -tz), 9, dt); }
    } else this.padLock = null;
    if (tgt) {
      const ty = tgt.rag ? tgt.y + 0.3 : tgt.y + 1.25;
      this.aimPt.set(tgt.x, ty, tgt.z);
      this.aimFoe = tgt;
    } else {
      const R = Shots.cast(ox, oy, oz, fwd.x, fwd.y, fwd.z, W.range + 40, this, this.vehicle);
      this.aimPt.set(R.x, R.y, R.z);
      this.aimFoe = R.kind === 'body' && R.who && !R.who.rider && !R.who.dead ? R.who : R.kind === 'body' && R.who && R.who.rider ? R.who.rider : null;
      // (locked on: the shots go to them even while the view is still catching up with a quick mover)
      const lk = raised && CameraRig.lockTo;
      if (lk && this.aimFoe !== lk) { this.aimPt.set(lk.x, CameraRig.lockY(lk), lk.z); this.aimFoe = lk; }
    }
    const nx = this.x, ny = this.y + 1.45 * this.rig.S, nz = this.z;
    this.aimDir.set(this.aimPt.x - nx, this.aimPt.y - ny, this.aimPt.z - nz);
    const hl = Math.hypot(this.aimDir.x, this.aimDir.z);
    if (hl < 0.6) this.aimDir.set(Math.sin(this.h), 0, Math.cos(this.h));
    this.aimDir.normalize();
    this.aimPitch = Math.asin(clamp(this.aimDir.y, -1, 1));
    // how wide the shots scatter right now
    this.bloom = Math.max(0, (this.bloom || 0) - dt * W.bloom * 8);
    const sp = Math.hypot(this.vx, this.vz);
    // steadier with practice, crouched or braced in cover; wild when firing blind over the top
    const skill = 1.15 - 0.35 * Skills.get('shooting') / 100;
    this.spreadNow = ((this.aiming ? W.aimSpread : W.hipSpread) + this.bloom) * (1 + sp * 0.12) * (this.onGround ? 1 : 1.8) * skill * (this.crouch ? 0.8 : 1) * (this.blind ? 2.6 : 1);
  },
  validTarget(t, range) { return t && !t.removed && !t.dead && !(t.rag && t.state !== 'fly' && t.state !== 'down') && d2(t.x, t.z, this.x, this.z) < range * range; },
  // the best person to shoot along a direction: hostile ones first, then anyone, nearest the line of fire
  findTarget(dx, dz, minDot, range, fromCam) {
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const ox = fromCam ? camera.position.x : this.x, oz = fromCam ? camera.position.z : this.z;
    let best = null, bs = -Infinity;
    for (const p of Peds.list) {
      if (p.dead || p.removed || p.state === 'leavecar') continue;
      const px = p.x - ox, pz = p.z - oz, d = Math.hypot(px, pz);
      if (d < 0.5 || d2(p.x, p.z, this.x, this.z) > range * range) continue;
      const dot = (px * dx + pz * dz) / d;
      if (dot < minDot) continue;
      const threat = p.hostile || (p.cop && Police.heatLevel > 0) || p.state === 'fight' || p.state === 'gunfight' ? 1.2 : 0;
      const score = dot * 3 - d * 0.03 + threat;
      if (score <= bs) continue;
      if (!Shots.clear(this.x, this.y + 1.5, this.z, p.x, p.y + 1.3, p.z)) continue;
      bs = score; best = p;
    }
    return best;
  },
  // pulling the trigger, reloading, grenades
  triggers(inp, dt, can, raised) {
    const W = Arsenal.w, k = W.key, a = this.anim;
    this.fireT = (this.fireT || 0) - dt;
    if (this.reloadT > 0) {
      const ph = 1 - this.reloadT / W.reload;
      if (!this.relIn && ph > 0.58) { this.relIn = true; Audio.reloadSound(k, k === 'shotgun' ? 'shell' : 'in'); }
      if (this.reloadT <= dt * 1.01) { Arsenal.reload(k); this.reloadT = 0; if (W.two) Audio.reloadSound(k, 'rack'); }
      return;
    }
    if (!can) return;
    const mag = Arsenal.mag[k] || 0, reserve = Arsenal.reserve(k);
    if (inp.reloadPressed && mag < W.mag && reserve > 0) { this.startReload(); return; }
    const touchHold = inp.touchFire && this.autoT > 0;
    const pull = W.auto || touchHold ? inp.fire : inp.firePressed;
    if (inp.firePressed) this.shotQ = 0.25; else this.shotQ = Math.max(0, (this.shotQ || 0) - dt);
    if (!(pull || this.shotQ > 0) || this.fireT > 0) return;
    if (this.aimW < 0.55) return; // still bringing the gun up; the queued shot goes when it's there
    this.shotQ = 0;
    if (mag <= 0) {
      if (reserve > 0) this.startReload();
      else if (inp.firePressed) { Audio.dry(); this.fireT = 0.25; HUD.toast(`Out of ${W.name} ammo`); const next = GUN_ORDER.slice().reverse().find(g => g !== 'fists' && Arsenal.usable(g) && Arsenal.ammo(g) > 0); Arsenal.select(next || 'fists'); }
      return;
    }
    this.shoot(W);
    if (Arsenal.mag[k] <= 0 && Arsenal.reserve(k) > 0) this.startReload();
  },
  startReload() {
    const W = Arsenal.w;
    if (this.reloadT > 0 || !Arsenal.armed) return;
    this.reloadT = W.reload; this.relIn = false;
    Audio.reloadSound(W.key, 'out');
  },
  shoot(W) {
    const k = W.key;
    Arsenal.spend(k);
    this.fireT = W.rate;
    const m = this.muzzle, p = this.aimPt;
    const spread = this.spreadNow || W.hipSpread;
    this.bloom = Math.min((this.bloom || 0) + W.bloom, W.bloom * 4);
    // (V182: the rocket launcher fires a rocket; everything else, bullets)
    if (W.rocket) GunMods.rocket(this, W);
    else Shots.fire(Player, W, m.x, m.y, m.z, p.x, p.y, p.z, spread, { fromCar: this.vehicle || null });
    this.rec = Math.min(1.2, (this.rec || 0) + (W.two ? 0.7 : 1));
    this.anim.jolt(-0.6 * W.kick * 30, 0, 0, -0.25 * W.kick * 30, 0, 0);
    CameraRig.kick(W.kick * (this.aiming ? 0.8 : 1.1) * (1.1 - 0.35 * Skills.get('shooting') / 100) * (this.crouch || this.cover ? 0.8 : 1));
    // spent brass out of the right side
    const g = this.rig.ik;
    if (g && W.key !== 'shotgun' && !W.rocket) { FX.casing(m.x - g.bx * 0.3, m.y - g.by * 0.3 + 0.03, m.z - g.bz * 0.3, -g.bz, g.bx); Audio.shellDrop(); }
    // gunfire empties the street and brings the police
    this.lastShot = Game.time;
    // (V182: suppressed, it's a cough: only someone close by notices, and it isn't called in unless it's seen)
    if (W.silent) { if (!this.scareT || Game.time - this.scareT > 0.8) { this.scareT = Game.time; Peds.scare(this.x, this.z, 8, 6, null, true); } return; }
    // (V191: on the gun club's line, shooting is what you're there for)
    if (typeof GunClub !== 'undefined' && GunClub.on) return;
    if (!this.crimeT || Game.time - this.crimeT > 3) { this.crimeT = Game.time; Police.crime('shots', this.x, this.z); }
    if (!this.scareT || Game.time - this.scareT > 0.8) { this.scareT = Game.time; Peds.scare(this.x, this.z, W.key === 'marksman' || W.rocket ? 70 : 45, 8, null, true); }
  },
  releaseGrenade() {
    if (Arsenal.ammo('grenade') <= 0) return;
    Arsenal.spend('grenade');
    const f = this.rig.fist[1];
    const fwd = _pv.set(0, 0, -1).applyQuaternion(camera.quaternion);
    let dx = Math.sin(this.h), dz = Math.cos(this.h);
    const up = clamp(-fwd.y + 0.38, 0.12, 0.9);
    const sp = 14;
    Grenades.throw(this, f.x, f.y, f.z, dx * sp * (1 - up * 0.3) + this.vx * 0.5, sp * up + 1.5, dz * sp * (1 - up * 0.3) + this.vz * 0.5);
    Audio.whoosh(this.x, this.z, 1.2);
    if (Arsenal.ammo('grenade') <= 0) HUD.toast('That was your last grenade');
  },
  // hit by a bullet
  shot(dmg, part, dx, dz, shooter) {
    if (Game.over || this.state === 'fly' || this.state === 'down') return;
    if (this.armor > 0) { const soak = Math.min(this.armor, dmg * 0.7); this.armor -= soak; dmg -= soak; }
    const a = this.anim;
    if (part === 'head') a.jolt(-4, rand(-2, 2), rand(-2, 2), -1, 0, 0); else a.jolt(-1, rand(-1, 1), 0, 2.2, rand(-1.5, 1.5), 0);
    FX.shake = Math.max(FX.shake, 0.1);
    if (shooter && shooter.x !== undefined) HUD.damageFrom(shooter.x, shooter.z);
    if (this.health - dmg <= 0 && (this.state === 'foot' || this.state === 'getup')) { this.knock(dx * 1.6, dz * 1.6, 0.3); this.rd.push(part === 'head' ? J_HEAD : J_NECK, dx * 3, 0.4, dz * 3); }
    this.hurt(dmg, 'shot');
  },
  nearestFoe(r) {
    let best = null, bd = r * r;
    for (const p of Peds.list) {
      if (p.rag || !((p.state === 'fight') || (p.cop && p.state === 'cop' && p.aggro > 0))) continue;
      const dd = d2(p.x, p.z, this.x, this.z);
      if (dd < bd) { bd = dd; best = p; }
    }
    return best;
  },
  // whoever is most in line with where we're aiming
  pickTarget(dirx, dirz) {
    let best = null, bs = -1;
    for (const p of Peds.list) {
      if (!Fight.hittable(p)) continue;
      const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz);
      if (d > 3.2 || d < 0.05) continue;
      const dot = (dx * dirx + dz * dirz) / d;
      if (dot < 0.25) continue;
      const score = dot * 1.5 - d * 0.4 + (p.state === 'fight' || p.aggro > 0 ? 0.6 : 0);
      if (score > bs) { bs = score; best = p; }
    }
    return best;
  },
  attacks(inp, dt) {
    const a = this.anim, armed = Arsenal.armed;
    if (inp.attackPressed && !armed) { this.queued = 'punch'; this.queuedT = 0.45; }
    if (inp.kickPressed) { this.queued = 'kick'; this.queuedT = 0.45; }
    if (inp.grenadePressed) {
      if (Arsenal.ammo('grenade') > 0) { this.queued = 'throw'; this.queuedT = 0.45; }
      else if (!this.nadeNag || Game.time - this.nadeNag > 3) { this.nadeNag = Game.time; HUD.toast('No grenades. Rook Outfitters sells them.'); }
    }
    this.queuedT -= dt;
    if (this.queuedT <= 0) this.queued = null;
    if (a.atk && !this.atkHit && a.atkT >= a.atk.hit) {
      this.atkHit = true;
      if (a.atkName === 'throw') this.releaseGrenade();
      else if (!Fight.strike(this)) this.hitScenery(a.atk);
    }
    if (this.queued && (!a.atk || a.atkT >= a.atk.cancel) && a.block < 0.3 && !(this.reloadT > 0 && this.queued === 'throw')) {
      let name;
      if (this.queued === 'throw') { a.attack('throw'); this.atkHit = false; this.queued = null; this.reloadT = 0; this.lock = null; return; }
      if (this.queued === 'kick') name = 'kick';
      else { this.comboI = (a.atk || this.comboWin > 0) ? (this.comboI + 1) % 4 : 0; name = ['jab', 'cross', 'hook', 'upper'][this.comboI]; }
      // aim: stick direction if held, else where we face
      const yaw = CameraRig.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      let dx = fx * inp.moveY - fz * inp.moveX, dz = fz * inp.moveY + fx * inp.moveX;
      if (Math.hypot(dx, dz) < 0.2) { dx = Math.sin(this.h); dz = Math.cos(this.h); }
      this.lock = this.pickTarget(dx, dz) || this.nearestFoe(2.6);
      a.attack(name); this.atkHit = false; this.queued = null; this.swingId = (this.swingId || 0) + 1;
      Audio.whoosh(this.x, this.z, name === 'kick' ? 1.3 : 1);
    }
    if (a.atk) this.comboWin = 0.5; else this.comboWin = Math.max(0, this.comboWin - dt);
  },
  // punching or kicking a car instead of a person
  hitScenery(A) {
    const pt = A.leg ? this.rig.toe[1] : this.rig.fist[A.side === 1 ? 1 : 0];
    // (a jeweller's glass case: in it goes)
    if (typeof Heist !== 'undefined' && Heist.hit(pt.x, pt.y, pt.z, this)) { this.anim.freeze = 0.05; FX.shake = Math.max(FX.shake, 0.08); return; }
    for (const v of Vehicles.list) {
      if (v.dead) continue;
      const dx = pt.x - v.cx, dz = pt.z - v.cz, sh = Math.sin(v.h), ch = Math.cos(v.h);
      const lx = dx * ch - dz * sh, lz = dx * sh + dz * ch;
      if (Math.abs(lx) > v.t.Wd / 2 + 0.15 || Math.abs(lz) > v.t.L / 2 + 0.15) continue;
      Audio.hit(0.22, pt.x, pt.z);
      this.anim.freeze = 0.05; FX.shake = Math.max(FX.shake, 0.08);
      v.dentAt(pt.x, pt.z, A.leg ? 0.12 : 0.06);
      v.asleep = false; v.vx += Math.sin(this.h) * 0.15; v.vz += Math.cos(this.h) * 0.15;
      if (v.parked && v.alarm && !v.alarmed) { v.alarmed = true; Audio.alarm(v.x, v.z); Police.crime('alarm', v.x, v.z); }
      return;
    }
  },
  knock(vx, vz, up) {
    if (this.rag) return;
    if (this.vehicle) return;
    Body.ragdoll(this, vx, up, vz, 0.7);
    this.state = 'fly'; this.seq = null;
  },
  updateRagdoll(dt) {
    this.aiming = false; this.scoped = false; this.aimW = 0; this.driveBy = false;
    Holster.place(this, true);
    const done = Body.stepRagdoll(this, dt);
    this.vx = 0; this.vz = 0;
    if (this.state === 'fly' && done) { this.state = 'down'; this.downT = this.tasedT > Game.time ? 2.8 : 0.7; }
    if (this.state === 'down' && !Game.over) {
      this.downT -= dt;
      if (this.downT <= 0) { Body.getUp(this); this.state = 'getup'; }
    }
  },
  // ----- cars -----
  beginEnter(v) {
    const left = doorSpot(v, 1);
    const side = pointFree(left[0], left[1], 0.3) ? 1 : -1;
    this.state = 'entering';
    this.seq = { v, side, phase: 'go', t: 0, total: 0, jack: v.driver === 'npc' && !v.dead };
    if (v.ai) v.ai.hold = 3;
    this.vx = this.vz = 0;
  },
  beginExit() {
    const v = this.vehicle;
    const spot = doorSpot(v, 1);
    // (V65: exitFree: up on a road deck, only a door that opens onto the deck)
    const side = exitFree(v, spot[0], spot[1], 0.3) ? 1 : (exitFree(v, ...doorSpot(v, -1), 0.3) ? -1 : 0);
    if (side === 0) { Game.exitVehicle(true); return; }
    this.state = 'exiting';
    this.seq = { v, side, phase: 'open', t: 0 };
  },
  updateSeq(dt) {
    const q = this.seq, v = q.v, a = this.anim, S = this.rig.S;
    q.t += dt; q.total += dt;
    if (!v || v.removed || (v.dead && this.state === 'entering')) { this.state = 'foot'; this.seq = null; return; }
    const [sx, sz] = doorSpot(v, q.side);
    // (V65: groundAt: by a car up on a road deck, the deck)
    const sy = groundAt(sx, sz, v.y);
    const face = faceCarH(v, q.side);
    a.guard = 0; a.block = 0;
    if (this.state === 'entering') {
      // pushing the stick walks away instead
      const mv = Math.hypot(Input.state.moveX, Input.state.moveY);
      if (mv > 0.5 && q.total > 0.3 && (q.phase === 'go' || (q.phase === 'open' && !q.jack))) {
        this.state = 'foot'; this.seq = null; a.reach = 0;
        if (v.ai) v.ai.hold = 0;
        if (v.doorTarget === 1 && !v.isPlayer) v.closeDoorIn(0.25);
        return;
      }
      if (q.phase === 'go') {
        const dx = sx - this.x, dz = sz - this.z, d = Math.hypot(dx, dz);
        if (q.total > 4.5 || v.speed > 7 || d > 9) { this.state = 'foot'; this.seq = null; if (v.ai) v.ai.hold = 0; return; }
        if (d < 0.18 || (q.total > 2.5 && d < 0.6)) { q.phase = 'open'; q.t = 0; }
        else {
          const sp = Math.min(d, (d > 2.5 ? 5.5 : 3.2) * dt);
          this.x += dx / d * sp; this.z += dz / d * sp;
          this.h = dampAngle(this.h, d > 0.6 ? Math.atan2(dx, dz) : face, 12, dt);
          const st = Vehicles._st; st.x = this.x; st.z = this.z;
          if (resolveCircle(st, 0.3, this.y, null)) { this.x = st.x; this.z = st.z; }
          this.y = groundAt(this.x, this.z, this.y);
          const foot = a.update(dt, sp / dt, S);
          if (foot) Audio.footstep(this.x, this.z, 0.4);
          this.rig.fk(a.p, rootMatrix(this.rig.root, this.x, this.y, this.z, this.h, S));
          return;
        }
      }
      if (q.phase === 'open') {
        this.x = damp(this.x, sx, 12, dt); this.z = damp(this.z, sz, 12, dt); this.y = sy;
        this.h = dampAngle(this.h, face, 14, dt);
        a.reach = q.side === 1 ? smooth01(Math.min(q.t, 0.45 - q.t) * 6) : 0; a.reachArm = 1;
        if (q.t > 0.18 && q.side === 1 && v.doorTarget === 0) {
          v.openDoor(true); Audio.door(true, v.x, v.z);
          if (v.parked && v.alarm && !v.missionCar && !v.alarmed) { v.alarmed = true; Audio.alarm(v.x, v.z); Police.crime('alarm', v.x, v.z); }
        }
        if (q.t > 0.45) { q.phase = q.jack ? 'jack' : 'in'; q.t = 0; }
      } else if (q.phase === 'jack') {
        this.h = dampAngle(this.h, face, 14, dt);
        a.reach = smooth01(Math.min(q.t * 5, (0.7 - q.t) * 4)); a.reachArm = 2;
        if (q.t > 0.32 && !q.pulled) {
          q.pulled = true;
          if (v.driver === 'npc') {
            Peds.ejectDriver(v);
            // pulling a car thief out of the car he stole isn't a crime anyone reports
            if (!v.evCar) Police.crime(v.policeUnit ? 'stealCop' : 'carjack', v.x, v.z);
            Audio.thud(v.x, v.z);
            v.driver = null;
          }
        }
        if (q.t > 0.7) { q.phase = 'in'; q.t = 0; }
      } else if (q.phase === 'in') {
        a.reach = 0;
        const u = smooth01(q.t / 0.62);
        a.seat = u; a.steer = 0;
        a.update(dt, 0, S);
        blendRoot(this.rig.root, v, q.side, S, sx, sy, sz, face + q.side * Math.PI * 0.35 * u, u);
        this.rig.fk(a.p, this.rig.root);
        this.x = lerp(sx, v.cx, u); this.z = lerp(sz, v.cz, u);
        if (q.t >= 0.62) {
          Game.enterVehicle(v);
          if (q.side === 1) v.closeDoorIn(0.12);
        }
        return;
      }
      a.update(dt, 0, S);
      this.rig.fk(a.p, rootMatrix(this.rig.root, this.x, this.y, this.z, this.h, S));
      return;
    }
    // ----- getting out -----
    if (q.phase === 'open') {
      a.seat = 1; a.steer = damp(a.steer, 0, 8, dt);
      a.reach = q.side === 1 ? smooth01(Math.min(q.t * 5, 1)) * 0.6 : 0; a.reachArm = 0;
      if (q.t > 0.06 && q.side === 1 && v.doorTarget === 0) { v.openDoor(true); Audio.door(true, v.x, v.z); }
      a.update(dt, 0, S);
      this.rig.fk(a.p, seatRoot(this.rig.root, v, q.side, S));
      this.x = v.cx; this.z = v.cz;
      if (q.t > 0.32 || q.side !== 1) { q.phase = 'out'; q.t = 0; }
      return;
    }
    const u = 1 - smooth01(q.t / 0.58);
    a.seat = u; a.reach = 0;
    a.update(dt, 0, S);
    const out = v.h + q.side * Math.PI / 2;
    blendRoot(this.rig.root, v, q.side, S, sx, sy, sz, out, u);
    this.rig.fk(a.p, this.rig.root);
    this.x = lerp(sx, v.cx, u); this.z = lerp(sz, v.cz, u);
    if (q.t >= 0.58) {
      Game.finishExit(v, sx, sz, out);
      if (q.side === 1) v.closeDoorIn(0.35);
    }
  },
  updateSeated(dt) {
    const v = this.vehicle, a = this.anim, inp = Input.state;
    this.x = v.cx; this.z = v.cz; this.y = v.y; this.h = v.h;
    a.seat = 1; a.reach = 0; a.guard = 0; a.block = 0; a.atk = null; a.legYaw = 0; a.gun = 0;
    a.steer = damp(a.steer, v.steer, 10, dt);
    // shooting out of the window: pistols and SMGs only
    let db = false;
    if (!Game.over && !Game.holdControls && !v.dead) {
      if (inp.weaponSlot >= 0 || inp.weaponDelta) this.switchWeapons(inp);
      if (inp.aim && !v.turret && !v.t.air) {
        if (!(Arsenal.armed && Arsenal.w.driveBy)) {
          const k = ['smg', 'pistol'].find(g => Arsenal.owned(g) && Arsenal.ammo(g) > 0);
          if (k) Arsenal.select(k);
          else if (!this.dbNag || Game.time - this.dbNag > 6) { this.dbNag = Game.time; HUD.toast('You need a pistol or SMG to shoot from a car'); }
        }
        db = Arsenal.armed && Arsenal.w.driveBy;
      }
    }
    if (db && !this.driveBy && !IS_TOUCH) HUD.hint('driveby', 'Keep holding right-click and click to shoot from the window.');
    this.driveBy = db; this.aiming = db; this.scoped = false;
    this.reloadT = Math.max(0, (this.reloadT || 0) - dt);
    if (db) {
      this.aimAt(true, dt, inp);
      const g = Holster.ik(this), D = this.aimDir;
      g.seat = true; g.two = false; g.aim = this.aimW;
      g.left = D.x * Math.cos(v.h) - D.z * Math.sin(v.h) > 0.25;
      g.dx = D.x; g.dy = D.y; g.dz = D.z; g.tx = this.aimPt.x; g.ty = this.aimPt.y; g.tz = this.aimPt.z;
      this.rec = Math.max(0, (this.rec || 0) - dt * 7); g.rec = this.rec; g.reload = -1; g.sway = 0;
    } else { this.aimW = 0; this.rig.ik = null; }
    // eating in the car (10zf_drivethru.js): the face chews, the hands are placed after the pose
    const eat = typeof DriveThru !== 'undefined' && DriveThru.eat && DriveThru.eat.v === v;
    if (eat) { a.face = DriveThru.eat.face || null; a.gripW = 1; this._dtFace = true; } else if (this._dtFace) { a.face = null; a.gripW = 0; this._dtFace = false; }
    a.update(dt, 0, this.rig.S);
    if (v.t.pedal && !v.dead) Bicycle.pose(a.p, v);
    if (v.t.scoot && !v.dead) Scooters.pose(a.p, v);
    if (v.t.quad && !v.dead) Quads.pose(a.p, v);
    if (db) { a.p.nY += clamp(wrapAngle(Math.atan2(this.aimDir.x, this.aimDir.z) - v.h), -1.2, 1.2) * 0.6; }
    this.rig.fk(a.p, seatRoot(this.rig.root, v, 1, this.rig.S));
    if (eat) DriveThru.eatIK(this, v, dt);
    this.rig.blendT = 1;
    if (v.t.moto && !v.t.pedal && !v.t.scoot && !v.dead) Moto.helmet(v, this.rig);
    Holster.place(this, !db);
    if (db) this.triggers(inp, dt, true, true);
  },
};
