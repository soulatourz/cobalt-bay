// ============================================================
// V156: wildlife on Coyote Ridge, and hunting. Mule deer in little herds (the bucks with antlers), wild boar rooting
// in the gullies, coyotes in pairs (howling after dark), jackrabbits bolting out of the grass. They graze and
// wander, lift their heads when something's not right and run when it is: they see you coming (less if you crouch
// or walk slowly), smell you if you're upwind of them, hear a shot a long way off. A boar shot and not killed, or
// cornered, comes for you. Shoot one and E by it to field-dress it; Gator Hole Camp buys what you bring in (a
// licence from them first), a gator's hide too. A clean one-shot kill is worth more.
// Drawn as instanced parts of one four-legged rig (body, neck, head, ears, tail, antlers, tusks, upper and lower
// legs), each kind its own sizes and colours on the instances.
// ============================================================
const WILD_KINDS = {
  deer: { name: 'Mule deer', body: [0.2, 0.26, 0.62], legL: 0.84, neck: [0.07, 0.48], head: [0.09, 0.1, 0.2], ears: 0.13, tail: 0.12, col: '#8a6e52', head2: '#7a624a', leg: '#5a4a3a', walk: 1.2, run: 11, hp: 70, value: [140, 320], herd: [2, 5], sight: 55, kg: [45, 95] },
  boar: { name: 'Wild boar', body: [0.25, 0.3, 0.55], legL: 0.42, neck: [0.16, 0.12], head: [0.13, 0.14, 0.26], ears: 0.08, tail: 0.1, col: '#3e342c', head2: '#352c26', leg: '#2a2420', walk: 0.9, run: 8.5, hp: 120, value: [90, 200], herd: [1, 4], sight: 32, kg: [55, 120], tusks: true, charge: true },
  coyote: { name: 'Coyote', body: [0.13, 0.16, 0.4], legL: 0.46, neck: [0.07, 0.2], head: [0.08, 0.08, 0.17], ears: 0.09, tail: 0.32, col: '#9a8668', head2: '#a08c6e', leg: '#7a6a54', walk: 1.4, run: 12, hp: 40, value: [40, 80], herd: [1, 3], sight: 45, kg: [10, 18] },
  // (V189: a mountain lion: alone, rare, more about after dark; it stalks you rather than running: see think())
  cougar: { name: 'Mountain lion', body: [0.17, 0.2, 0.6], legL: 0.5, legW: 1.35, neck: [0.085, 0.14], head: [0.1, 0.09, 0.12], ears: 0.05, tail: 0.78, tailW: 0.32, tailUp: -0.3, col: '#b48c5e', head2: '#a8835a', leg: '#a07a52', walk: 1.1, run: 14, hp: 150, value: [650, 1200], herd: [1, 1], sight: 70, kg: [40, 70], predator: true },
  // (V157: the city's animals, 05n_pets.js: dogs out on a lead, cats, squirrels in the park, rats at night)
  dog: { name: 'Dog', body: [0.14, 0.18, 0.38], legL: 0.4, neck: [0.07, 0.16], head: [0.08, 0.085, 0.17], ears: 0.08, tail: 0.26, tailUp: 0.9, col: '#c8a060', head2: '#c8a060', leg: '#b89058', walk: 1.4, run: 6.5, hp: 60, value: [0, 0], herd: [1, 1], sight: 0, kg: [10, 35], city: true },
  cat: { name: 'Cat', body: [0.075, 0.095, 0.2], legL: 0.19, neck: [0.04, 0.05], head: [0.055, 0.055, 0.065], ears: 0.045, tail: 0.27, tailUp: 1.4, col: '#c87a3a', head2: '#c87a3a', leg: '#b86e34', walk: 0.6, run: 6, hp: 20, value: [0, 0], herd: [1, 1], sight: 0, kg: [3, 6], city: true },
  squirrel: { name: 'Squirrel', body: [0.04, 0.05, 0.085], legL: 0.06, neck: [0.025, 0.03], head: [0.028, 0.03, 0.04], ears: 0.022, tail: 0.17, tailUp: 2.1, col: '#8a6a50', head2: '#8a6a50', leg: '#7a5a42', walk: 1.2, run: 5, hp: 5, value: [0, 0], herd: [1, 1], sight: 0, kg: [0.4, 0.6], city: true, hop: true },
  rat: { name: 'Rat', body: [0.035, 0.035, 0.09], legL: 0.035, neck: [0.02, 0.02], head: [0.025, 0.025, 0.045], ears: 0.015, tail: 0.17, col: '#4a4440', head2: '#4a4440', leg: '#6a5a58', walk: 1.0, run: 4.5, hp: 3, value: [0, 0], herd: [1, 1], sight: 0, kg: [0.2, 0.4], city: true },
  rabbit: { name: 'Jackrabbit', body: [0.07, 0.08, 0.17], legL: 0.13, neck: [0.04, 0.05], head: [0.05, 0.055, 0.08], ears: 0.14, tail: 0.04, col: '#9a8466', head2: '#a08a6a', leg: '#8a765a', walk: 0.8, run: 13, hp: 8, value: [10, 25], herd: [1, 1], sight: 18, kg: [2, 4], hop: true },
};
const WILD = { N: 20, R: 260, mix: [['deer', 0.45], ['boar', 0.22], ['coyote', 0.18], ['rabbit', 0.15]], licence: 120 };
const Wild = {
  list: [], parts: null, spawnT: 0, t: 0, cols: {},
  init() {
    if (typeof RIDGE === 'undefined') return;
    this.build();
    for (const [k, K] of Object.entries(WILD_KINDS)) this.cols[k] = { body: new THREE.Color(K.col), head: new THREE.Color(K.head2), leg: new THREE.Color(K.leg), ant: new THREE.Color('#d8cbb0'), tusk: new THREE.Color('#efe6cc'), ear: new THREE.Color(K.head2).multiplyScalar(0.85), tail: new THREE.Color(k === 'deer' ? '#e8e0d0' : K.col) };
  },
  // ---------- the rig's parts (unit sizes, scaled per animal) ----------
  build() {
    const body = new THREE.SphereGeometry(1, 16, 12);
    { const p = body.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), z = p.getZ(k); p.setY(k, (y < 0 ? y * 0.85 : y) + 0.08 * Math.max(0, z) * (y > 0 ? 1 : 0)); } body.computeVertexNormals(); }
    const neck = new THREE.CylinderGeometry(0.85, 1, 1, 8, 1); neck.translate(0, 0.5, 0);
    const head = new THREE.SphereGeometry(1, 12, 10); { const p = head.attributes.position; for (let k = 0; k < p.count; k++) { const z = p.getZ(k); if (z > 0) { p.setX(k, p.getX(k) * (1 - z * 0.45)); p.setY(k, p.getY(k) * (1 - z * 0.35) - z * 0.12); } } head.computeVertexNormals(); }
    const ear = new THREE.ConeGeometry(0.35, 1, 6); ear.translate(0, 0.5, 0);
    const tail = new THREE.ConeGeometry(0.3, 1, 6); tail.translate(0, -0.5, 0);
    const legU = new THREE.CylinderGeometry(0.7, 1, 1, 7); legU.translate(0, -0.5, 0);
    const legL = new THREE.CylinderGeometry(0.45, 0.6, 1, 6); legL.translate(0, -0.5, 0);
    // antlers: a mule deer's forked tines, both sides (for a 1 m spread)
    const ant = (() => {
      const P = [], parts = [];
      const seg = (a, b, r) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); const g = new THREE.CylinderGeometry(r * 0.7, r, L, 5); g.translate(0, L / 2, 0); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...a), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)), new THREE.Vector3(1, 1, 1))); parts.push(g); };
      for (const s of [-1, 1]) {
        const b0 = [s * 0.05, 0, 0], b1 = [s * 0.22, 0.2, -0.05], b2 = [s * 0.42, 0.38, -0.02], b3 = [s * 0.36, 0.6, 0.06], b4 = [s * 0.55, 0.55, -0.08], b5 = [s * 0.2, 0.42, 0.1], b6 = [s * 0.26, 0.62, 0.16];
        seg(b0, b1, 0.03); seg(b1, b2, 0.025); seg(b2, b3, 0.018); seg(b2, b4, 0.018); seg(b1, b5, 0.02); seg(b5, b6, 0.015);
      }
      void P; return wMergeGeos(parts);
    })();
    const tusk = (() => { const parts = []; for (const s of [-1, 1]) { const g = new THREE.ConeGeometry(0.025, 0.12, 5); g.rotateX(-0.9); g.rotateZ(s * 0.5); g.translate(s * 0.07, -0.02, 0.18); parts.push(g); } return wMergeGeos(parts); })();
    const mat = (rough) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, metalness: 0 });
    // (room for the city's animals too: V157, 05n_pets.js)
    const N = WILD.N + 34;
    const mk = (g, n, rough = 0.88) => { if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); const m = new THREE.InstancedMesh(g, mat(rough), n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.setColorAt(0, _col.setRGB(1, 1, 1)); scene.add(m); return m; };
    this.parts = { body: mk(body, N), neck: mk(neck, N), head: mk(head, N), ear: mk(ear, N * 2), tail: mk(tail, N), legU: mk(legU, N * 4), legL: mk(legL, N * 4), ant: mk(ant, N, 0.6), tusk: mk(tusk, N, 0.4) };
  },
  // ---------- the animals ----------
  pickKind() {
    // (V189: now and then a mountain lion, more often after dark; only ever one about)
    const hr = Time.hour, dark = hr >= 20 || hr < 6;
    if (Math.random() < (dark ? 0.12 : 0.04) && !this.list.some(a => a.kind === 'cougar' && !a.dead)) return 'cougar';
    let r = Math.random(); for (const [k, w] of WILD.mix) { if ((r -= w) < 0) return k; } return 'deer';
  },
  okGround(x, z) { if (!nearRidge(x, z, -25)) return false; const y = groundHeight(x, z); return y > WATER_Y + 1.4; },
  spawn() {
    const P = Player, k = this.pickKind(), K = WILD_KINDS[k];
    for (let t = 0; t < 14; t++) {
      const x = RIDGE.x0 + 30 + Math.random() * (RIDGE.x1 - RIDGE.x0 - 60), z = RIDGE.z0 + 30 + Math.random() * (RIDGE.z1 - RIDGE.z0 - 80), d = Math.hypot(x - P.x, z - P.z);
      if (d < 70 || d > WILD.R || !this.okGround(x, z)) continue;
      if (d < 160 && Traffic.visible(x, z, 1.5)) continue;
      const n = K.herd[0] + Math.floor(Math.random() * (K.herd[1] - K.herd[0] + 1)), lead = null;
      let first = null;
      for (let i = 0; i < n && this.list.length < WILD.N; i++) {
        const ax = x + (i ? rand(-6, 6) : 0), az = z + (i ? rand(-6, 6) : 0);
        if (!this.okGround(ax, az)) continue;
        const sz = rand(0.85, 1.15), a = { kind: k, x: ax, z: az, y: groundHeight(ax, az), h: rand(0, TAU), sz, state: 'graze', t: rand(0, 5), next: rand(3, 9), speed: 0, want: 0, ph: rand(0, 1), neck: 1, alert: 0, hp: K.hp * sz, dead: false, lead: first, buck: k === 'deer' && Math.random() < 0.45, tailF: 0, roll: 0, pitch: 0, wantH: 0, shots: 0, scared: null };
        a.wantH = a.h; if (!first) first = a;
        this.list.push(a);
      }
      void lead;
      return;
    }
  },
  update(dt) {
    if (!this.parts) return;
    this.t += dt;
    const P = Player, near = nearRidge(P.x, P.z, 300);
    if (near && (this.spawnT -= dt) <= 0) { this.spawnT = 1.5; if (this.list.filter(a => !a.dead).length < WILD.N - 3) this.spawn(); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i], d = Math.hypot(a.x - P.x, a.z - P.z);
      if (!near || (d > WILD.R + 80 && !Traffic.visible(a.x, a.z, 1.5)) || (a.dead && a.t > 600)) { this.list.splice(i, 1); continue; }
      this.think(a, dt, d);
    }
    // coyotes howl after dark, now and then
    if (near && Time.night > 0.5 && Math.random() < dt / 25) { const c = this.list.find(a => a.kind === 'coyote' && !a.dead); if (c && Audio.howl) Audio.howl(c.x, c.z); }
    this.draw();
  },
  // a gunshot: everything that hears it runs
  scare(x, z, r) { for (const a of this.list) if (!a.dead && Math.hypot(a.x - x, a.z - z) < r) this.flee(a, x, z); },
  flee(a, fx, fz) {
    if (a.dead) return;
    const K = WILD_KINDS[a.kind];
    // (V189: a mountain lion you've hit but not killed: half the time it comes for you)
    if (K.predator && a.shots > 0 && !a.hitBack && !Player.vehicle && Math.hypot(Player.x - a.x, Player.z - a.z) < 45) { a.hitBack = true; if (Math.random() < 0.5) { a.state = 'pounce'; a.t = 0; a.struck = false; return; } }
    if (K.charge && a.shots > 0 && Math.hypot(Player.x - a.x, Player.z - a.z) < (Math.random() < 0.6 ? 40 : 25)) { a.state = 'charge'; a.t = 0; return; }
    a.state = 'flee'; a.t = 0; a.next = rand(6, 11);
    a.wantH = Math.atan2(a.x - fx, a.z - fz) + rand(-0.4, 0.4);
    if (a.lead === null) for (const b of this.list) if (b.lead === a) { b.state = 'flee'; b.t = 0; b.next = a.next; b.wantH = a.wantH + rand(-0.3, 0.3); }
  },
  think(a, dt, dP) {
    const K = WILD_KINDS[a.kind], P = Player;
    a.t += dt;
    if (a.dead) { a.speed = damp(a.speed, 0, 4, dt); a.roll = damp(a.roll, 1.45, 3, dt); a.neck = damp(a.neck, 0.6, 2, dt); a.y = damp(a.y, groundHeight(a.x, a.z), 5, dt); return; }
    // does it notice you? seen (close, moving fast, standing tall), smelt (you're upwind of it), or a vehicle's racket
    const pv = P.vehicle, onFoot = !pv;
    const crouch = onFoot && P.crouch ? 0.5 : 1, fast = onFoot ? clamp(Math.hypot(P.vx || 0, P.vz || 0) / 5, 0.4, 1.4) : 1.6;
    const wx = Math.cos(Weather.windA), wz = Math.sin(Weather.windA), dx = (a.x - P.x) / (dP || 1), dz = (a.z - P.z) / (dP || 1);
    const downwind = dx * wx + dz * wz > 0.6;
    const range = K.sight * crouch * fast * (Time.night > 0.6 ? 0.6 : 1);
    const notice = dP < range || (downwind && dP < 85) || (pv && dP < 90);
    if (K.predator && this.prowl(a, dt, dP, notice)) return;
    if (a.state !== 'flee' && a.state !== 'charge') {
      if (notice) { a.alert = Math.min(1, a.alert + dt * (dP < range * 0.6 ? 2.5 : 0.8)); a.wantH = a.state === 'alert' ? Math.atan2(P.x - a.x, P.z - a.z) : a.wantH; if (a.state !== 'alert') { a.state = 'alert'; a.t = 0; } }
      else a.alert = Math.max(0, a.alert - dt * 0.3);
      if (a.state === 'alert' && a.alert >= 1) {
        if (K.charge && dP < 9 && Math.random() < 0.5) { a.state = 'charge'; a.t = 0; } else this.flee(a, P.x, P.z);
      } else if (a.state === 'alert' && a.alert <= 0) { a.state = 'graze'; a.t = 0; }
    }
    let want = 0;
    if (a.state === 'graze') {
      a.neck = damp(a.neck, a.kind === 'rabbit' ? 0.3 : 1, 2, dt);
      if (a.t > a.next) { a.state = 'walk'; a.t = 0; a.next = rand(3, 8); a.wantH = a.h + rand(-1.2, 1.2); }
    } else if (a.state === 'walk') {
      want = K.walk; a.neck = damp(a.neck, 0.35, 2, dt);
      // (herds keep together)
      if (a.lead && !a.lead.dead) { const lx = a.lead.x - a.x, lz = a.lead.z - a.z; if (Math.hypot(lx, lz) > 8) a.wantH = Math.atan2(lx, lz); }
      if (a.t > a.next) { a.state = 'graze'; a.t = 0; a.next = rand(4, 14); }
    } else if (a.state === 'alert') {
      a.neck = damp(a.neck, -0.25, 4, dt);
    } else if (a.state === 'flee') {
      want = K.run; a.neck = damp(a.neck, 0.15, 4, dt);
      if (a.t > a.next && dP > 60) { a.state = 'walk'; a.t = 0; a.next = rand(2, 5); a.alert = 0.5; }
    } else if (a.state === 'charge') {
      // a boar coming for you: head down, flat out; a gore if it reaches you, then it breaks off
      want = K.run * 0.95; a.neck = damp(a.neck, 0.45, 4, dt); a.wantH = Math.atan2(P.x - a.x, P.z - a.z);
      if (dP < 1.4 && !a.gored) { a.gored = true; if (onFoot) { P.hurt(rand(22, 32), 'boar'); if (P.knock) P.knock(Math.sin(a.h) * 5, Math.cos(a.h) * 5, 2); FX.shake = Math.max(FX.shake, 0.45); } }
      if (a.gored || a.t > 7) { a.gored = false; a.shots = 0; this.flee(a, P.x, P.z); }
    }
    // keep to the ridge: turn back from the shore and the edges
    const ax = a.x + Math.sin(a.wantH) * 6, az = a.z + Math.cos(a.wantH) * 6;
    if (want > 0 && !this.okGround(ax, az)) { const cx = (RIDGE.x0 + RIDGE.x1) / 2, cz = (RIDGE.z0 + RIDGE.z1) / 2 - 60; a.wantH = Math.atan2(cx - a.x, cz - a.z) + rand(-0.5, 0.5); }
    const dh = wrapAngle(a.wantH - a.h), turn = want > 4 ? 2.5 : 1.6;
    a.h = wrapAngle(a.h + clamp(dh, -turn * dt, turn * dt));
    a.speed = damp(a.speed, want, want > a.speed ? 3 : 4, dt);
    const nx2 = a.x + Math.sin(a.h) * a.speed * dt, nz2 = a.z + Math.cos(a.h) * a.speed * dt;
    if (this.okGround(nx2, nz2) || !this.okGround(a.x, a.z)) { a.x = nx2; a.z = nz2; }
    // its gait: a walk's four beats, a gallop's bounds; a jackrabbit hops
    const stride = K.legL * (a.speed > 4 ? 2.6 : 1.4) * a.sz;
    a.ph = (a.ph + a.speed * dt / Math.max(0.2, stride)) % 1;
    const gy = groundHeight(a.x, a.z), L2 = K.body[2] * a.sz * 0.8;
    const gf = groundHeight(a.x + Math.sin(a.h) * L2, a.z + Math.cos(a.h) * L2), gb = groundHeight(a.x - Math.sin(a.h) * L2, a.z - Math.cos(a.h) * L2);
    a.pitch = damp(a.pitch, Math.atan2(gb - gf, 2 * L2) * 0.8, 5, dt);
    a.y = gy;
    a.tailF = a.state === 'flee' && a.kind === 'deer' ? 1 : damp(a.tailF, 0, 2, dt);
  },
  // (V189) a mountain lion's way with you: noticed on foot, it doesn't run, it stalks: low to the ground, slow,
  // straight at you from the brush, and from a dozen metres it springs. Face it and stand tall (don't crouch, don't
  // run) and after a few seconds it loses its nerve and slinks off; turn your back on it and it comes. A car scares
  // it off. Shot and not killed: half the time it runs, half the time it comes for you.
  prowl(a, dt, dP, notice) {
    const K = WILD_KINDS[a.kind], P = Player, onFoot = !P.vehicle;
    if (a.state === 'flee' || a.state === 'charge') return false;
    if (!onFoot && dP < 60 && a.state !== 'graze' && a.state !== 'walk') { this.flee(a, P.x, P.z); a.state = 'flee'; return false; }
    if ((a.state === 'graze' || a.state === 'walk' || a.state === 'alert') && notice && onFoot && dP < K.sight && !P.dead) {
      a.state = 'stalk'; a.t = 0; a.nerve = 0;
      if (!this.warned || Game.time - this.warned > 120) { this.warned = Game.time; HUD.toast('Something in the brush is watching you. A mountain lion: face it and stand tall, don\'t run'); }
    }
    if (a.state === 'stalk' || a.state === 'pounce' || a.state === 'retreat') {
      let want = 0;
      const toP = Math.atan2(P.x - a.x, P.z - a.z);
      a.low = damp(a.low || 0, a.state === 'stalk' ? 1 : 0, 3, dt);
      if (a.state === 'stalk') {
        want = dP > 30 ? 2.2 : 1.3; a.neck = damp(a.neck, 0.05, 3, dt); a.wantH = toP;
        // you, facing it, upright and still: it's not so sure (and after a while it gives up on you)
        const look = Math.cos(wrapAngle(Math.atan2(a.x - P.x, a.z - P.z) - P.h)), still = Math.hypot(P.vx || 0, P.vz || 0) < 1.2 && !P.crouch;
        if (look > 0.85 && still && dP < 40) { a.nerve += dt; want *= 0.3; } else a.nerve = Math.max(0, a.nerve - dt * 0.5);
        if (a.nerve > 4.5) { a.state = 'stareDown'; this.flee(a, P.x, P.z); a.state = 'flee'; HUD.toast('It loses its nerve and slinks off into the brush'); return true; }
        if (dP < 13 && (look < 0.6 || !still || Math.random() < dt * 0.25)) { a.state = 'pounce'; a.t = 0; }
        if (!onFoot || a.t > 60) { this.flee(a, P.x, P.z); return true; }
      } else if (a.state === 'pounce') {
        want = K.run; a.neck = damp(a.neck, 0.4, 5, dt); a.wantH = toP;
        if (dP < 1.6 && !a.struck) {
          a.struck = true;
          if (onFoot) { P.hurt(rand(30, 42), 'mountain lion'); if (P.knock) P.knock(Math.sin(a.h) * 6, Math.cos(a.h) * 6, 2.5); FX.shake = Math.max(FX.shake, 0.6); }
          a.state = 'retreat'; a.t = 0; a.wantH = toP + Math.PI + rand(-0.6, 0.6);
        }
        if (a.t > 6) { a.state = 'stalk'; a.t = 0; }
      } else {
        // (off a little way after it's struck, then round again)
        want = K.run * 0.5; a.neck = damp(a.neck, 0.3, 3, dt);
        if (a.t > 3.5) { a.struck = false; a.state = 'stalk'; a.t = 0; a.nerve = 0; }
      }
      this.move(a, K, want, dt);
      return true;
    }
    a.low = damp(a.low || 0, 0, 3, dt);
    return false;
  },
  // its feet on the ground: turn toward where it wants to go, at its pace, staying on the ridge
  move(a, K, want, dt) {
    const dh = wrapAngle(a.wantH - a.h), turn = want > 4 ? 3 : 1.8;
    a.h = wrapAngle(a.h + clamp(dh, -turn * dt, turn * dt));
    a.speed = damp(a.speed, want, want > a.speed ? 3.5 : 4, dt);
    const nx2 = a.x + Math.sin(a.h) * a.speed * dt, nz2 = a.z + Math.cos(a.h) * a.speed * dt;
    if (this.okGround(nx2, nz2) || !this.okGround(a.x, a.z)) { a.x = nx2; a.z = nz2; }
    const stride = K.legL * (a.speed > 4 ? 2.6 : 1.4) * a.sz;
    a.ph = (a.ph + a.speed * dt / Math.max(0.2, stride)) % 1;
    a.y = groundHeight(a.x, a.z);
  },
  // ---------- posing ----------
  draw() {
    const M = this.parts, cnt = { body: 0, neck: 0, head: 0, ear: 0, tail: 0, legU: 0, legL: 0, ant: 0, tusk: 0 };
    const put = (k, m, c) => { const i = cnt[k]++; if (i >= M[k].instanceMatrix.count) return; M[k].setMatrixAt(i, m); M[k].setColorAt(i, c); };
    const all = typeof Pets !== 'undefined' && Pets.list.length ? this.list.concat(Pets.list) : this.list;
    for (const a of all) {
      if (a.hidden) continue;
      const K = WILD_KINDS[a.kind], C = a.col || this.cols[a.kind], s = a.sz, run = a.speed > 4, gallop = clamp((a.speed - 3) / 4, 0, 1);
      // (V157: sitting up on its haunches, or lying down, the tail wagging)
      const sit = a.sit || 0, lie = a.lie || 0;
      const hop = K.hop && a.speed > 0.5 ? Math.abs(Math.sin(a.ph * Math.PI)) * 0.25 : 0;
      const bob = (run ? Math.abs(Math.sin(a.ph * TAU)) * 0.08 : Math.sin(a.ph * TAU * 2) * 0.012) * K.legL + hop;
      // (sitting: up on its haunches, the body tipped up, its rear on the ground)
      const bh = lerp((K.legL * s * 0.97 * (1 - 0.32 * (a.low || 0)) + K.body[1] * s * 0.45 + bob * s) * (1 - 0.5 * lie), K.body[2] * s * 0.62, sit) + (a.climb || 0);
      _wE.set(a.pitch - 0.95 * sit - (a.climb ? 1.35 : 0) + (run ? -Math.sin(a.ph * TAU) * 0.06 * gallop : 0), a.h, a.roll, 'YXZ'); _wQ.setFromEuler(_wE);
      // (dead, it lies on its side on the ground)
      _wV.set(a.x, a.y + (a.dead ? K.body[0] * s * 0.9 : bh), a.z); _wS.set(1, 1, 1); _wB.compose(_wV, _wQ, _wS);
      _wM.makeScale(K.body[0] * s, K.body[1] * s, K.body[2] * s); _wT.multiplyMatrices(_wB, _wM); put('body', _wT, C.body);
      // the neck from the top of the chest: up and forward, down to graze, out straight to run
      const nx = K.neck[0] * s, nl = K.neck[1] * s, np = lerp(-0.55, 1.75, clamp(a.neck, -0.3, 1.2)) + (a.neck > 0.9 ? 0.15 : 0);
      _wM.makeRotationX(np); _wM.setPosition(0, K.body[1] * s * 0.35, K.body[2] * s * 0.78); _wN1.multiplyMatrices(_wB, _wM);
      _wM2.makeScale(nx, nl, nx); _wT.multiplyMatrices(_wN1, _wM2); put('neck', _wT, C.body);
      // the head on the end of it, level-ish, the muzzle down when grazing
      _wM.makeRotationX(-np + 0.25 + (a.neck > 0.8 ? 0.6 : 0) - a.pitch); _wM.setPosition(0, nl, 0); _wH.multiplyMatrices(_wN1, _wM);
      _wM2.makeScale(K.head[0] * s, K.head[1] * s, K.head[2] * s); _wT.multiplyMatrices(_wH, _wM2); _wT.multiply(_wM.makeTranslation(0, 0, 0.45)); put('head', _wT, C.head);
      // ears: up and turned forward when it's alert
      for (const sd of [-1, 1]) { _wE.set(-0.3 - a.alert * 0.3, 0, sd * (K.hop ? 0.15 : 0.55)); _wQ.setFromEuler(_wE); _wV.set(sd * K.head[0] * s * 0.6, K.head[1] * s * 0.7, K.head[2] * s * 0.1); _wS.set(K.ears * s * 0.5, K.ears * s, K.ears * s * 0.3); _wM.compose(_wV, _wQ, _wS); _wT.multiplyMatrices(_wH, _wM); put('ear', _wT, C.ear); }
      if (a.kind === 'deer' && a.buck) { _wM.makeScale(s * 0.9, s * 0.9, s * 0.9); _wM.setPosition(0, K.head[1] * s * 0.8, K.head[2] * s * 0.15); _wT.multiplyMatrices(_wH, _wM); put('ant', _wT, C.ant); }
      if (K.tusks) { _wM.makeScale(s * 1.4, s * 1.4, s * 1.4); _wM.setPosition(0, 0, K.head[2] * s * 0.6); _wT.multiplyMatrices(_wH, _wM); put('tusk', _wT, C.tusk); }
      // the tail: a deer's flips up white as it runs
      _wE.set(-0.5 - a.tailF * 1.6 + (K.tailUp || 0) + (a.kind === 'coyote' ? 0.6 : 0), (a.wag || 0) * Math.sin(this.t * 15) * 0.7, 0, 'YXZ'); _wQ.setFromEuler(_wE); _wV.set(0, K.body[1] * s * 0.3, -K.body[2] * s * 0.95); _wS.set(K.tail * s * 0.6 * (K.tailW || 1), K.tail * s, K.tail * s * 0.6 * (K.tailW || 1)); _wM.compose(_wV, _wQ, _wS); _wT.multiplyMatrices(_wB, _wM); put('tail', _wT, C.tail);
      // the legs: hips and shoulders under the body; each swings through its stride, the knee folding as it lifts
      const lu = K.legL * s * 0.5, ll = K.legL * s * 0.52, ox = K.body[0] * s * 0.55;
      const offs = run ? [0, 0.08, 0.5, 0.58] : [0, 0.5, 0.25, 0.75];
      const L4 = [[ox, K.body[2] * s * 0.62, offs[0]], [-ox, K.body[2] * s * 0.62, offs[1]], [ox, -K.body[2] * s * 0.62, offs[2]], [-ox, -K.body[2] * s * 0.62, offs[3]]];
      for (let k = 0; k < 4; k++) {
        const L = L4[k], ph = (a.ph + L[2]) * TAU, mv = a.dead ? 0 : Math.min(1, a.speed / 1.2);
        const swing = Math.sin(ph) * (run ? 0.75 : 0.32) * mv + (a.dead ? (k < 2 ? 0.6 : -0.5) : 0) + (k < 2 ? 0.95 * sit + 1.3 * lie : -1.7 * sit - 1.3 * lie);
        const lift = Math.max(0, Math.cos(ph)) * (run ? 1.1 : 0.55) * mv;
        const front = k < 2;
        _wM.makeRotationX(swing); _wM.setPosition(L[0], -K.body[1] * s * 0.35, L[1]); _wN2.multiplyMatrices(_wB, _wM);
        _wM2.makeScale(0.06 * s * (K.legW || (a.kind === 'boar' ? 1.6 : 1)) * (front ? 1 : 1.25), lu, 0.06 * s * (K.legW || (a.kind === 'boar' ? 1.6 : 1)) * (front ? 1 : 1.3)); _wT.multiplyMatrices(_wN2, _wM2); put('legU', _wT, C.body);
        _wM.makeRotationX(front ? -lift : lift); _wM.setPosition(0, -lu, 0); _wH.multiplyMatrices(_wN2, _wM);
        _wM2.makeScale(0.045 * s * (K.legW || (a.kind === 'boar' ? 1.6 : 1)), ll, 0.045 * s * (K.legW || (a.kind === 'boar' ? 1.6 : 1))); _wT.multiplyMatrices(_wH, _wM2); put('legL', _wT, C.leg);
      }
    }
    for (const [k, m] of Object.entries(M)) { m.count = Math.min(cnt[k], m.instanceMatrix.count); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  },
  // ---------- hunting ----------
  ray(ox, oy, oz, dx, dy, dz, maxT) {
    let best = null, bt = maxT;
    for (const a of this.list) {
      if (a.dead) continue;
      const K = WILD_KINDS[a.kind], s = a.sz, hx = Math.sin(a.h), hz = Math.cos(a.h), L = K.body[2] * s, cy = a.y + K.legL * s * 0.97 + K.body[1] * s * 0.4;
      const t = rayCapsule(ox, oy, oz, dx, dy, dz, a.x - hx * L * 0.8, cy, a.z - hz * L * 0.8, a.x + hx * (L + K.neck[1] * s * 0.6), cy + K.neck[1] * s * 0.4, a.z + hz * (L + K.neck[1] * s * 0.6), Math.max(K.body[0], K.body[1]) * s, bt);
      if (t >= 0 && t < bt) { bt = t; best = a; }
    }
    return best ? { a: best, t: bt } : null;
  },
  shot(a, dmg) {
    a.hp -= dmg; a.shots++;
    FX.bodyHit && FX.bodyHit(a.x, a.y + 0.6, a.z, 0, 0);
    if (a.hp <= 0 && !a.dead) { a.dead = true; a.state = 'dead'; a.t = 0; a.clean = a.shots === 1; return 2; }
    this.flee(a, Player.x, Player.z);
    return 1;
  },
  // field-dressing what you shot: the nearest dead animal (or gator) within reach
  carcass() {
    if (Player.vehicle || Player.state !== 'foot') return null;
    let best = null, bd = 2.8 * 2.8;
    for (const a of this.list) if (a.dead && !a.taken) { const d = d2(a.x, a.z, Player.x, Player.z); if (d < bd) { bd = d; best = { a, kind: a.kind }; } }
    if (typeof Gators !== 'undefined') for (const g of Gators.list) if (g.dead && !g.taken) { const d = d2(g.x, g.z, Player.x, Player.z); if (d < bd * 1.6) { bd = d; best = { a: g, kind: 'gator' }; } }
    return best;
  },
  prompt(key) {
    const c = this.carcass();
    if (!c) return null;
    return `${key('E')} Field-dress the ${c.kind === 'gator' ? 'alligator' : WILD_KINDS[c.kind].name.toLowerCase()}`;
  },
  interact() {
    const c = this.carcass();
    if (!c) return false;
    const a = c.a, H = Save.d.hunt || (Save.d.hunt = { lic: false, bag: [], sold: 0, best: 0 });
    let item;
    if (c.kind === 'gator') { const kg = Math.round(a.L * a.L * 9); item = { k: 'gator', name: 'Alligator hide', kg, v: Math.round(60 + a.L * 75), stars: 2 }; }
    else {
      const K = WILD_KINDS[c.kind], kg = Math.round(lerp(K.kg[0], K.kg[1], clamp((a.sz - 0.85) / 0.3, 0, 1))), stars = a.clean ? 3 : a.shots <= 2 ? 2 : 1;
      const v = Math.round(lerp(K.value[0], K.value[1], clamp((a.sz - 0.85) / 0.3, 0, 1)) * [0, 0.6, 0.85, 1.15][stars] * (a.buck ? 1.4 : 1));
      item = { k: c.kind, name: K.name + (a.buck ? ' buck' : ''), kg, v, stars };
      if (a.buck) H.best = Math.max(H.best || 0, kg);
    }
    a.taken = true; a.t = 590;
    H.bag.push(item);
    Acts.fade(0.6); setTimeout(() => Acts.fade(0), 500);
    HUD.toast(`${item.name}, ${item.kg} kg, ${'★'.repeat(item.stars)}${'☆'.repeat(3 - item.stars)}: Gator Hole Camp buys it`);
    Audio.equip && Audio.equip();
    return true;
  },
  bagValue() { const H = Save.d.hunt; return H && H.bag.length ? H.bag.reduce((s, i) => s + i.v, 0) : 0; },
};
