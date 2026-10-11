// ============================================================
// People: instanced low-poly humans, pedestrians, the player on foot
// ============================================================
const SKIN = ['#f1c9a5', '#e0ac83', '#c68c62', '#a8714a', '#8a5a3b', '#5f3f2c'];
const SHIRT = ['#c0392b', '#2d4fa1', '#e0d6c2', '#3d5a3a', '#7a2a5a', '#d4892a', '#1f6f78', '#f2efe6', '#5b5f66', '#9a6a3a', '#2f2f35', '#b8a03a', '#4a7ab8', '#c46a8a'];
const PANTS = ['#26324a', '#3a3f47', '#1f2329', '#6b5a44', '#2f4a6b', '#4b4a42', '#5a3a2a'];
const HAIR = ['#1b1612', '#3a2a1e', '#5a3d24', '#8a6a3a', '#c9a35a', '#6b6b6b', '#d9d4c8', '#7a2e1e'];
const LOOK_PLAYER = { shirt: '#e8a33a', pants: '#23304a', skin: '#c68c62', hair: '#1b1612', arms: '#e8a33a' };
const LOOK_COP = { shirt: '#22325c', pants: '#1a2440', skin: null, hair: '#141a2a', arms: '#22325c' };

const Humans = {
  max: 80, free: [], parts: {},
  init() {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const mk = (geo, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.frustumCulled = false; scene.add(m); for (let i = 0; i < n; i++) setInst(m, i, 0, -300, 0, 0, 0.001, 0.001, 0.001); m.setColorAt(0, _col.set(1, 1, 1)); return m; };
    this.parts.leg = mk(new THREE.BoxGeometry(0.17, 0.86, 0.2).translate(0, -0.43, 0), this.max * 2);
    this.parts.torso = mk(new THREE.BoxGeometry(0.48, 0.62, 0.27).translate(0, 0.31, 0), this.max);
    this.parts.arm = mk(new THREE.BoxGeometry(0.13, 0.66, 0.15).translate(0, -0.31, 0), this.max * 2);
    this.parts.head = mk(new THREE.BoxGeometry(0.25, 0.27, 0.25).translate(0, 0.135, 0), this.max);
    this.parts.hair = mk(new THREE.BoxGeometry(0.27, 0.1, 0.27).translate(0, 0.05, 0), this.max);
    for (let i = this.max - 1; i >= 0; i--) this.free.push(i);
  },
  alloc(look) {
    if (!this.free.length) return -1;
    const s = this.free.pop();
    const P = this.parts;
    P.leg.setColorAt(s * 2, _col.set(look.pants)); P.leg.setColorAt(s * 2 + 1, _col.set(look.pants));
    P.torso.setColorAt(s, _col.set(look.shirt));
    P.arm.setColorAt(s * 2, _col.set(look.arms || look.shirt)); P.arm.setColorAt(s * 2 + 1, _col.set(look.arms || look.shirt));
    P.head.setColorAt(s, _col.set(look.skin));
    P.hair.setColorAt(s, _col.set(look.hair));
    for (const k of Object.keys(P)) P[k].instanceColor.needsUpdate = true;
    return s;
  },
  hide(s) {
    if (s < 0) return;
    const P = this.parts;
    for (const [k, mul] of [['leg', 2], ['torso', 1], ['arm', 2], ['head', 1], ['hair', 1]]) for (let i = 0; i < mul; i++) { setInst(P[k], s * mul + i, 0, -300, 0, 0, 0.001, 0.001, 0.001); P[k].instanceMatrix.needsUpdate = true; }
  },
  release(s) { if (s < 0) return; this.hide(s); this.free.push(s); },
  _root: new THREE.Matrix4(), _t: new THREE.Matrix4(), _r: new THREE.Matrix4(), _torso: new THREE.Matrix4(), _o: new THREE.Matrix4(), _head: new THREE.Matrix4(),
  write(s, p) {
    if (s < 0) return;
    const P = this.parts, R = this._root, T = this._t, Rm = this._r, O = this._o;
    const bob = Math.abs(Math.sin(p.walk)) * 0.05 * p.amp * (1 - p.lie);
    R.makeRotationY(p.h).setPosition(p.x, p.y + bob, p.z);
    if (p.tumble) {
      T.makeTranslation(0, 0.9, 0); R.multiply(T);
      Rm.makeRotationFromQuaternion(p.tumble); R.multiply(Rm);
      T.makeTranslation(0, -0.9, 0); R.multiply(T);
    }
    if (p.lie > 0) {
      T.makeTranslation(0, 0.15 * p.lie, 0); R.multiply(T);
      Rm.makeRotationX(-Math.PI / 2 * p.lie); R.multiply(Rm);
    }
    const swing = Math.sin(p.walk) * (0.5 + 0.35 * p.run) * p.amp;
    const sit = p.sit || 0;
    // legs
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1;
      O.copy(R); T.makeTranslation(0.11 * sd, 0.9 - sit * 0.4, 0); O.multiply(T);
      Rm.makeRotationX(sd * swing - sit * 1.5 + (p.jump || 0) * 0.5); O.multiply(Rm);
      P.leg.setMatrixAt(s * 2 + i, O);
    }
    const Tm = this._torso;
    Tm.copy(R); T.makeTranslation(0, 0.88 - sit * 0.4, 0); Tm.multiply(T);
    Rm.makeRotationX(p.lean || 0); Tm.multiply(Rm);
    P.torso.setMatrixAt(s, Tm);
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1;
      O.copy(Tm); T.makeTranslation(0.31 * sd, 0.6, 0); O.multiply(T);
      let a = -sd * swing * 0.9;
      if (i === 1 && p.punch > 0) a = lerp(a, -1.55, p.punch);
      if (i === 0 && p.wave > 0) a = lerp(a, -2.7 + Math.sin(Game.time * 9) * 0.25, p.wave);
      if (p.hands > 0) a = lerp(a, -1.3, p.hands);
      Rm.makeRotationX(a); O.multiply(Rm);
      Rm.makeRotationZ(sd * (0.06 + (p.hands || 0) * 0.25)); O.multiply(Rm);
      P.arm.setMatrixAt(s * 2 + i, O);
    }
    const Hm = this._head;
    Hm.copy(Tm); T.makeTranslation(0, 0.62, 0); Hm.multiply(T);
    P.head.setMatrixAt(s, Hm);
    O.copy(Hm); T.makeTranslation(0, 0.235, 0); O.multiply(T);
    P.hair.setMatrixAt(s, O);
  },
  flush() { for (const k of Object.keys(this.parts)) this.parts[k].instanceMatrix.needsUpdate = true; },
};
function newPose() { return { x: 0, y: 0, z: 0, h: 0, walk: 0, amp: 0, run: 0, lean: 0, punch: 0, wave: 0, lie: 0, tumble: null, jump: 0, hands: 0, sit: 0 }; }
function randomLook() { const sh = pick(SHIRT); return { shirt: sh, arms: Math.random() < 0.5 ? sh : pick(SKIN), pants: pick(PANTS), skin: pick(SKIN), hair: pick(HAIR) }; }

// ---------- pedestrians ----------
const blockGrid = [];
function initBlockGrid() {
  for (const b of City.blocks) {
    b.rx0 = b.x0 + 2.2; b.rx1 = b.x1 - 2.2; b.rz0 = b.z0 + 2.2; b.rz1 = b.z1 - 2.2;
    b.w = b.rx1 - b.rx0; b.dd = b.rz1 - b.rz0; b.per = 2 * (b.w + b.dd);
    if (b.d === 'G') { for (const [i, j] of [[4, 4], [5, 4], [4, 5], [5, 5]]) blockGrid[j * NX + i] = b; }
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

class Ped {
  constructor(x, z, opts = {}) {
    this.x = x; this.z = z; this.y = groundHeight(x, z); this.h = opts.h || 0;
    this.vx = 0; this.vz = 0; this.vy = 0;
    this.look = opts.look || randomLook();
    if (opts.cop) { this.look = Object.assign({}, LOOK_COP, { skin: pick(SKIN) }); }
    this.slot = Humans.alloc(this.look);
    this.pose = newPose();
    this.cop = !!opts.cop;
    this.hp = this.cop ? 120 : 60;
    this.state = opts.state || 'walk';
    this.speed = rand(1.15, 1.6);
    this.t = 0; this.timer = 0;
    this.block = null; this.s = 0; this.dir = Math.random() < 0.5 ? 1 : -1;
    this.tag = opts.tag || null;
    this.flee = { x: 0, z: 0 };
    this.target = null;
    if (this.state === 'walk') this.attachToRing();
    Peds.list.push(this);
  }
  attachToRing() {
    const b = blockAt(this.x, this.z);
    if (!b) { this.state = 'idle'; this.timer = 9999; return; }
    this.block = b; this.s = ringProject(b, this.x, this.z);
    ringPos(b, this.s, _rp);
    if (d2(_rp.x, _rp.z, this.x, this.z) > 4) { this.state = 'goto'; this.target = { x: _rp.x, z: _rp.z, then: 'walk' }; }
    else this.state = 'walk';
  }
  knock(vx, vz, up, byPlayer) {
    if (this.state === 'fly' || this.state === 'down') return;
    this.state = 'fly';
    this.vx = vx; this.vz = vz; this.vy = up; this.y += 0.2;
    this.spinAxis = new THREE.Vector3(rand(-1, 1), rand(-0.3, 0.3), rand(-1, 1)).normalize();
    this.spin = rand(6, 11); this.tumbleA = 0;
    this.pose.tumble = new THREE.Quaternion();
    this.hp -= 60;
    Peds.scare(this.x, this.z, 30, 6);
    if (this.tag && Missions.onPedHurt) Missions.onPedHurt(this);
  }
  update(dt) {
    this.t += dt;
    const p = this.pose;
    let moving = false, run = 0;
    switch (this.state) {
      case 'walk': {
        const b = this.block;
        if (!b) { this.state = 'idle'; break; }
        const prev = this.s;
        this.s += this.dir * this.speed * dt;
        // corner check
        const corners = [0, b.w, b.w + b.dd, 2 * b.w + b.dd, b.per];
        for (let c = 0; c < corners.length; c++) {
          const cs = corners[c];
          if ((prev - cs) * (this.s - cs) < 0 || (this.dir > 0 && prev < cs && this.s >= cs)) {
            if (Math.random() < 0.32) this.tryCross(c % 4);
            break;
          }
        }
        if (this.state !== 'walk') break;
        this.s = ((this.s % b.per) + b.per) % b.per;
        ringPos(b, this.s, _rp);
        this.x = _rp.x; this.z = _rp.z;
        this.h = dampAngle(this.h, _rp.h + (this.dir < 0 ? Math.PI : 0), 10, dt);
        moving = true;
        if (Math.random() < dt * 0.02) { this.state = 'idle'; this.timer = rand(2, 6); }
        break;
      }
      case 'idle':
        this.timer -= dt;
        if (this.timer <= 0) { if (this.block) this.state = 'walk'; else this.attachToRing(); }
        break;
      case 'goto':
      case 'cross': {
        const tg = this.target;
        const dx = tg.x - this.x, dz = tg.z - this.z, dd = Math.hypot(dx, dz);
        const sp = this.state === 'cross' ? this.speed * 1.25 : this.speed * (tg.run ? 3.2 : 1);
        if (dd < 0.3) {
          if (tg.then === 'walk') { this.attachToRing(); this.state = 'walk'; }
          else if (tg.then === 'done') { this.state = 'wait'; }
          else if (tg.then === 'remove') { this.remove(); return; }
          else { this.state = 'idle'; this.timer = 2; }
        } else {
          // step around anything we've been stuck against for a moment
          if (this.lastDD !== undefined && this.lastDD - dd < sp * dt * 0.3) this.stuckT = (this.stuckT || 0) + dt; else this.stuckT = 0;
          this.lastDD = dd;
          let mx = dx / dd, mz = dz / dd;
          if (this.stuckT > 0.4) { const side = (this.slot % 2 ? 1 : -1); mx = mx * 0.3 - dz / dd * side; mz = mz * 0.3 + dx / dd * side; }
          this.x += mx * Math.min(dd, sp * dt); this.z += mz * Math.min(dd, sp * dt);
          this.h = dampAngle(this.h, Math.atan2(mx, mz), 10, dt);
          moving = true; run = tg.run ? 1 : 0;
        }
        break;
      }
      case 'flee': {
        this.timer -= dt;
        let dx = this.x - this.flee.x, dz = this.z - this.flee.z;
        const dd = Math.hypot(dx, dz) || 1;
        dx /= dd; dz /= dd;
        const wob = Math.sin(this.t * 1.3 + this.slot) * 0.4;
        const fx = dx * Math.cos(wob) - dz * Math.sin(wob), fz = dx * Math.sin(wob) + dz * Math.cos(wob);
        this.x += fx * 5.2 * dt; this.z += fz * 5.2 * dt;
        this.h = dampAngle(this.h, Math.atan2(fx, fz), 8, dt);
        moving = true; run = 1;
        if (this.timer <= 0) { this.attachToRing(); if (this.state === 'flee') this.state = 'walk'; }
        break;
      }
      case 'fly': {
        this.vy -= 18 * dt;
        this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;
        this.tumbleA += this.spin * dt;
        p.tumble.setFromAxisAngle(this.spinAxis, this.tumbleA);
        const gh = groundHeight(this.x, this.z);
        if (this.y <= gh && this.vy < 0) {
          this.y = gh;
          if (Math.abs(this.vy) > 4) { this.vy = -this.vy * 0.3; this.vx *= 0.5; this.vz *= 0.5; FX.dust(this.x, gh, this.z, 4); }
          else { this.state = 'down'; this.timer = rand(4, 7); p.tumble = null; p.lie = 1; this.h = Math.atan2(this.vx, this.vz) + Math.PI; }
        }
        break;
      }
      case 'down':
        this.timer -= dt;
        p.lie = 1;
        if (this.timer <= 0) { this.state = 'getup'; this.timer = 0.9; }
        break;
      case 'getup':
        this.timer -= dt;
        p.lie = clamp(this.timer / 0.9, 0, 1);
        if (this.timer <= 0) { p.lie = 0; this.hp = Math.max(this.hp, 30); this.state = 'flee'; this.timer = rand(5, 9); this.flee.x = Player.x; this.flee.z = Player.z; }
        break;
      case 'wait':
        this.h = dampAngle(this.h, Math.atan2(Player.x - this.x, Player.z - this.z), 3, dt);
        p.wave = damp(p.wave, d2(this.x, this.z, Player.x, Player.z) < 60 * 60 ? 1 : 0, 4, dt);
        break;
      case 'cop':
        Police.copPedUpdate(this, dt);
        moving = this.moving; run = 1;
        break;
    }
    if (this.state !== 'wait') p.wave = damp(p.wave, 0, 6, dt);
    // collide with buildings while off the sidewalk loop
    if (this.state === 'flee' || this.state === 'cop' || this.state === 'fly' || this.state === 'goto') {
      const st = Vehicles._st; st.x = this.x; st.z = this.z;
      if (resolveCircle(st, 0.32, this.y, null)) { this.x = st.x; this.z = st.z; if (this.state === 'fly') { this.vx *= -0.3; this.vz *= -0.3; } }
    }
    if (this.state !== 'fly') this.y = damp(this.y, groundHeight(this.x, this.z), 20, dt);
    // pose
    const sp = moving ? (run ? 5 : this.speed) : 0;
    p.walk += sp * dt * (run ? 2.4 : 3.6);
    p.amp = damp(p.amp, moving ? 1 : 0, 8, dt);
    p.run = damp(p.run, run, 6, dt);
    p.lean = damp(p.lean, run ? 0.2 : 0, 6, dt);
    if (this.state !== 'down' && this.state !== 'getup' && this.state !== 'fly') p.lie = damp(p.lie, 0, 6, dt);
    p.hands = damp(p.hands, this.state === 'flee' && Police.heatLevel > 0 && this.cop === false && this.hands ? 1 : 0, 6, dt);
    p.x = this.x; p.y = this.y; p.z = this.z; p.h = this.h;
  }
  tryCross(corner) {
    const b = this.block;
    const cx = corner === 0 || corner === 3 ? b.rx0 : b.rx1;
    const cz = corner === 0 || corner === 1 ? b.rz0 : b.rz1;
    const opts = [];
    const ox = corner === 0 || corner === 3 ? -1 : 1, oz = corner === 0 || corner === 1 ? -1 : 1;
    const span = 2 * (HR + 2.2);
    opts.push([cx + ox * span, cz], [cx, cz + oz * span]);
    const [tx, tz] = pick(opts);
    const nb = blockAt(tx, tz);
    if (!nb || nb === b) return;
    this.state = 'cross';
    this.x = cx; this.z = cz;
    this.target = { x: tx, z: tz, then: 'walk' };
  }
  remove() {
    Humans.release(this.slot); this.slot = -1;
    const i = Peds.list.indexOf(this);
    if (i >= 0) Peds.list.splice(i, 1);
    this.removed = true;
  }
}

const Peds = {
  list: [], spawnT: 0,
  target() { return Save.d.settings.quality === 'high' ? 38 : 24; },
  update(dt) {
    // spawn / despawn around the player
    this.spawnT -= dt;
    const px = Player.x, pz = Player.z;
    const civ = this.list.filter(p => !p.cop && !p.tag);
    if (this.spawnT <= 0 && civ.length < this.target() * (DIST[districtAt(px, pz)] || DIST.O).peds + 4) {
      this.spawnT = 0.15;
      this.trySpawn(px, pz);
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      if (!p.tag && !p.cop && d2(p.x, p.z, px, pz) > 175 * 175) { p.remove(); continue; }
      if (p.cop && d2(p.x, p.z, px, pz) > 220 * 220) { p.remove(); continue; }
      p.update(dt);
    }
    this.hitByCars();
    this.separate();
    for (const p of this.list) Humans.write(p.slot, p.pose);
  },
  trySpawn(px, pz) {
    const a = Math.random() * TAU, r = rand(45, 135);
    const x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
    const b = blockAt(x, z);
    if (!b) return;
    const dch = b.d;
    if (Math.random() > (DIST[dch] || DIST.O).peds) return;
    // avoid popping in right in front of the camera
    const cdx = x - camera.position.x, cdz = z - camera.position.z;
    const fw = _v3.set(0, 0, -1).applyQuaternion(camera.quaternion);
    if (r < 90 && (cdx * fw.x + cdz * fw.z) / Math.hypot(cdx, cdz) > 0.55) return;
    const s = Math.random() * b.per;
    ringPos(b, s, _rp);
    const ped = new Ped(_rp.x, _rp.z, { h: _rp.h });
    ped.block = b; ped.s = s; ped.state = 'walk';
    if (Math.random() < 0.08) { ped.state = 'idle'; ped.timer = rand(3, 10); }
  },
  spawnAt(x, z, opts) { return new Ped(x, z, opts); },
  scare(x, z, radius, time) {
    for (const p of this.list) {
      if (p.cop || p.tag || p.state === 'fly' || p.state === 'down' || p.state === 'getup' || p.state === 'wait') continue;
      if (d2(p.x, p.z, x, z) < radius * radius) { p.state = 'flee'; p.timer = time + rand(0, 3); p.flee.x = x; p.flee.z = z; p.hands = Math.random() < 0.3; }
    }
  },
  hitByCars() {
    for (const p of this.list) {
      if (p.state === 'fly' || p.removed) continue;
      for (const v of Vehicles.list) {
        const dx = p.x - v.x, dz = p.z - v.z;
        if (dx * dx + dz * dz > (v.radius + 0.6) ** 2) continue;
        if (Math.abs(p.y - v.y) > 1.6) continue;
        const sh = Math.sin(v.h), ch = Math.cos(v.h);
        const lx = -dx * ch + dz * sh, lz = dx * sh + dz * ch;
        const hx = v.t.Wd / 2 + 0.3, hz = v.t.L / 2 + 0.3;
        if (Math.abs(lx) > hx || Math.abs(lz) > hz) continue;
        const sp = v.speed;
        if (sp > 3.2 && p.state !== 'down') {
          p.knock(v.vx * 0.75 + rand(-1, 1), v.vz * 0.75 + rand(-1, 1), 3 + sp * 0.25, v.isPlayer);
          Audio.thud(p.x, p.z);
          v.vx *= 0.96; v.vz *= 0.96;
          if (v.isPlayer) { Police.crime(p.cop ? 'hitCop' : 'hitPed', p.x, p.z); Game.stat('peds'); }
        } else {
          // push the person out of the car's footprint
          const pushX = Math.abs(lx) / hx > Math.abs(lz) / hz;
          let nlx = lx, nlz = lz;
          if (pushX) nlx = Math.sign(lx || 1) * hx; else nlz = Math.sign(lz || 1) * hz;
          p.x = v.x - nlx * ch + nlz * sh; p.z = v.z + nlx * sh + nlz * ch;
          if (p.state === 'walk' && p.block) p.s = ringProject(p.block, p.x, p.z);
        }
      }
    }
  },
  separate() {
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const a = L[i];
      if (a.state === 'fly' || a.state === 'down') continue;
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j];
        if (b.state === 'fly' || b.state === 'down') continue;
        const dx = b.x - a.x, dz = b.z - a.z, dd = dx * dx + dz * dz;
        if (dd > 0.36 || dd < 1e-6) continue;
        const d = Math.sqrt(dd), push = (0.6 - d) * 0.5;
        if (a.state !== 'walk') { a.x -= dx / d * push; a.z -= dz / d * push; }
        if (b.state !== 'walk') { b.x += dx / d * push; b.z += dz / d * push; }
      }
    }
  },
  clear() { for (const p of [...this.list]) p.remove(); },
};

// ---------- the player ----------
const Player = {
  x: 0, z: 0, y: 0, h: 0, vx: 0, vz: 0, vy: 0, onGround: true,
  health: 100, maxHealth: 100, vehicle: null, slot: -1, pose: null, state: 'foot',
  boostFuel: 1, punchT: 0, punchHit: false, flyT: 0, enterT: 0, enterCar: null, hurtT: 0,
  init() {
    this.slot = Humans.alloc(LOOK_PLAYER);
    this.pose = newPose();
  },
  place(x, z, h) {
    this.x = x; this.z = z; this.h = h; this.y = groundHeight(x, z); this.vx = this.vz = this.vy = 0;
    this.state = 'foot'; this.vehicle = null; this.pose.lie = 0; this.pose.tumble = null;
  },
  get inCar() { return !!this.vehicle; },
  get speed() { return this.vehicle ? this.vehicle.speed : Math.hypot(this.vx, this.vz); },
  hurt(amount, cause) {
    if (Game.over) return;
    this.health = Math.max(0, this.health - amount);
    this.hurtT = 0.5; this.lastHurt = Game.time;
    $('flash').style.opacity = 1; setTimeout(() => { $('flash').style.opacity = 0; }, 160);
    if (this.health <= 0) Game.knockedOut(cause);
  },
  update(dt) {
    if (this.vehicle) {
      const v = this.vehicle;
      this.x = v.x; this.z = v.z; this.y = v.y; this.h = v.h;
      Humans.hide(this.slot);
      return;
    }
    const p = this.pose;
    const inp = Input.state;
    this.punchT = Math.max(0, this.punchT - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    if (this.state === 'fly') {
      this.flyT += dt;
      this.vy -= 18 * dt;
      this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;
      this.tumbleA += this.spin * dt;
      p.tumble.setFromAxisAngle(this.spinAxis, this.tumbleA);
      const gh = groundHeight(this.x, this.z);
      const st = Vehicles._st; st.x = this.x; st.z = this.z;
      if (resolveCircle(st, 0.32, this.y, null)) { this.x = st.x; this.z = st.z; this.vx *= -0.3; this.vz *= -0.3; }
      if (this.y <= gh && this.vy < 0) {
        this.y = gh;
        if (Math.abs(this.vy) > 4) { this.vy = -this.vy * 0.3; this.vx *= 0.5; this.vz *= 0.5; FX.dust(this.x, gh, this.z, 5); }
        else { this.state = 'down'; this.downT = 1.2; p.tumble = null; p.lie = 1; this.vx = this.vz = 0; }
      }
    } else if (this.state === 'down') {
      this.downT -= dt;
      p.lie = this.downT > 0.6 ? 1 : clamp(this.downT / 0.6, 0, 1);
      if (this.downT <= 0) { this.state = 'foot'; p.lie = 0; }
    } else if (this.state === 'entering') {
      const v = this.enterCar;
      this.enterT += dt;
      if (!v || v.removed || v.dead) { this.state = 'foot'; }
      else {
        const sh = Math.sin(v.h), ch = Math.cos(v.h);
        const doorX = v.x - (-ch) * (v.t.Wd / 2 + 0.55) + sh * 0.4, doorZ = v.z - sh * (v.t.Wd / 2 + 0.55) + ch * 0.4;
        const dx = doorX - this.x, dz = doorZ - this.z, dd = Math.hypot(dx, dz);
        if (dd > 0.25 && this.enterT < 1.2 && v.speed < 6) {
          const sp = Math.min(dd, 6 * dt);
          this.x += dx / dd * sp; this.z += dz / dd * sp;
          this.h = dampAngle(this.h, Math.atan2(dx, dz), 12, dt);
          p.walk += dt * 14; p.amp = 1; p.run = 1;
        } else {
          Game.enterVehicle(v);
          return;
        }
      }
    } else {
      // on foot
      const sprint = inp.sprint;
      const spd = sprint ? 7.0 : 4.2;
      const mx = inp.moveX, my = inp.moveY;
      const yaw = CameraRig.yaw;
      // camera-relative movement: forward = away from the camera
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
      let wx = fx * my + rx * mx, wz = fz * my + rz * mx;
      const wl = Math.hypot(wx, wz);
      if (wl > 1) { wx /= wl; wz /= wl; }
      const tvx = wx * spd, tvz = wz * spd;
      const k = this.onGround ? 12 : 2;
      this.vx = damp(this.vx, tvx, k, dt); this.vz = damp(this.vz, tvz, k, dt);
      if (wl > 0.1) this.h = dampAngle(this.h, Math.atan2(wx, wz), 12, dt);
      if (inp.jumpPressed && this.onGround) { this.vy = 5.4; this.onGround = false; }
      this.vy -= 18 * dt;
      this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;
      const gh = groundHeight(this.x, this.z);
      if (this.y <= gh) { if (!this.onGround && this.vy < -9) this.hurt((-this.vy - 9) * 6, 'fall'); this.y = gh; this.vy = 0; this.onGround = true; }
      else if (this.y > gh + 0.35) this.onGround = false;
      else if (this.onGround) this.y = gh;
      const st = Vehicles._st; st.x = this.x; st.z = this.z;
      if (resolveCircle(st, 0.34, this.y, null)) { this.x = st.x; this.z = st.z; }
      // don't wade into deep water
      const ws = waterSurfaceAt(this.x, this.z);
      if (ws - gh > 1.0) { this.x -= this.vx * dt * 1.5; this.z -= this.vz * dt * 1.5; }
      // cars
      this.collideCars(dt);
      // punching
      if (inp.attackPressed && this.punchT <= 0) { this.punchT = 0.42; this.punchHit = false; Audio.whoosh(); }
      if (this.punchT > 0 && this.punchT < 0.28 && !this.punchHit) { this.punchHit = true; this.doPunch(); }
      const moving = Math.hypot(this.vx, this.vz);
      p.walk += moving * dt * (sprint ? 2.0 : 2.6);
      p.amp = damp(p.amp, clamp(moving / 3, 0, 1), 10, dt);
      p.run = damp(p.run, moving > 5 ? 1 : moving > 3 ? 0.6 : 0, 6, dt);
      p.lean = damp(p.lean, moving > 5 ? 0.22 : 0.05, 6, dt);
      p.jump = damp(p.jump, this.onGround ? 0 : 1, 10, dt);
      p.punch = this.punchT > 0 ? Math.sin((1 - this.punchT / 0.42) * Math.PI) : 0;
    }
    p.x = this.x; p.y = this.y; p.z = this.z; p.h = this.h;
    Humans.write(this.slot, p);
    // boost refills while on foot too
    this.boostFuel = Math.min(1, this.boostFuel + dt * 0.08);
  },
  collideCars(dt) {
    for (const v of Vehicles.list) {
      const dx = this.x - v.x, dz = this.z - v.z;
      if (dx * dx + dz * dz > (v.radius + 0.6) ** 2) continue;
      if (this.y > v.y + 1.4) continue;
      const sh = Math.sin(v.h), ch = Math.cos(v.h);
      const lx = -dx * ch + dz * sh, lz = dx * sh + dz * ch;
      const hx = v.t.Wd / 2 + 0.32, hz = v.t.L / 2 + 0.32;
      if (Math.abs(lx) > hx || Math.abs(lz) > hz) continue;
      const rel = Math.hypot(v.vx - this.vx, v.vz - this.vz);
      if (v.speed > 5 && rel > 5 && this.state === 'foot') {
        this.knock(v.vx * 0.7, v.vz * 0.7, 3 + v.speed * 0.2);
        this.hurt(Math.min(70, v.speed * 2.6), 'car');
        Audio.thud(this.x, this.z);
        return;
      }
      // push out through the nearest side of the car's footprint
      let nlx = lx, nlz = lz;
      if (Math.abs(lx) / hx > Math.abs(lz) / hz) nlx = lx > 0 ? hx : -hx;
      else nlz = lz > 0 ? hz : -hz;
      this.x = v.x - nlx * ch + nlz * sh; this.z = v.z + nlx * sh + nlz * ch;
    }
  },
  knock(vx, vz, up) {
    if (this.state === 'fly') return;
    this.state = 'fly'; this.flyT = 0;
    this.vx = vx; this.vz = vz; this.vy = up; this.y += 0.2;
    this.spinAxis = new THREE.Vector3(rand(-1, 1), rand(-0.3, 0.3), rand(-1, 1)).normalize();
    this.spin = rand(5, 9); this.tumbleA = 0;
    this.pose.tumble = new THREE.Quaternion();
  },
  doPunch() {
    const fx = Math.sin(this.h), fz = Math.cos(this.h);
    let hit = false;
    for (const p of Peds.list) {
      if (p.state === 'fly' || p.state === 'down') continue;
      const dx = p.x - this.x, dz = p.z - this.z, dd = Math.hypot(dx, dz);
      if (dd > 1.5 || (dx * fx + dz * fz) / (dd || 1) < 0.35) continue;
      hit = true;
      p.hp -= 34;
      Audio.punch(this.x, this.z);
      if (p.hp <= 0) { p.knock(fx * 4, fz * 4, 2.5, true); }
      else { p.x += fx * 0.6; p.z += fz * 0.6; if (!p.cop && !p.tag) { p.state = 'flee'; p.timer = rand(5, 9); p.flee.x = this.x; p.flee.z = this.z; } }
      Police.crime(p.cop ? 'punchCop' : 'punch', p.x, p.z);
      Peds.scare(this.x, this.z, 18, 6);
      break;
    }
    if (!hit) {
      for (const v of Vehicles.list) if (!v.dead && d2(v.x, v.z, this.x + fx, this.z + fz) < (v.radius * 0.8) ** 2) { Audio.hit(0.15, this.x, this.z); break; }
    }
  },
};
