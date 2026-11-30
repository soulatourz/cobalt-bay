// ============================================================
// V223: building fires. Now and then a shop goes up: flames in its front windows, black smoke pouring up the face of
// the building and over the roofs (you see the column from blocks away, and it's on the map). The people inside come
// running out; a crowd gathers across the street with their phones out. Engine nine comes in with its siren going,
// pulls up outside, and the crew run out hoses and knock it down; the smoke goes white, and they pack up and go.
// The shopfront's left black with soot for a few days.
// On the fire job yourself (a fire engine, T), some calls are building fires: pull up outside and hold E to put the
// roof cannon on the windows. It's harder than a car (more fire, and it spreads if you're slow), and pays more.
// ============================================================
const BLAZE = { gap: [1500, 2700], r: [120, 300], fire: 100, grow: 1.2, crewRate: 2.2, cannon: 10, soot: 3, engineAt: [25, 45], pay: 320 };
const Blaze = {
  J: null, next: 900, soots: [],
  S() { return Save.d.blaze || (Save.d.blaze = { seen: 0, out: 0, burnt: {} }); },
  busy() { return !!(Missions.active || (Missions.job && Missions.job.kind !== 'fire') || Police.heatLevel > 0 || Interiors.inside); },
  // the shopfront: points along its windows (P(u, o): u along the front, o out from it)
  front(s, u, o) { const W = s.W; return [W.ax + W.tx * u + W.nx * o, W.az + W.tz * u + W.nz * o]; },
  pickShop(x, z, r0, r1) {
    const S = this.S(), day = Save.d.day || 0;
    const L = Shops.list.filter(s => s.door && s.W && s.kind !== 'bank' && !(S.burnt[s.id] > day) && (Interiors.inside !== s) && Math.hypot(s.door.x - x, s.door.z - z) > r0 && Math.hypot(s.door.x - x, s.door.z - z) < r1 && Emergency.stopPoint(s.door.x, s.door.z));
    return L.length ? pick(L) : null;
  },
  // ---------- it starts ----------
  start(s, o = {}) {
    if (this.J || !s) return null;
    const J = this.J = { s, fire: BLAZE.fire, t: 0, ph: 'burn', crowd: [], out: [], crew: [], engine: null, job: o.job || null, engineT: o.job ? 1e9 : rand(...BLAZE.engineAt), y: groundHeight(s.door.x, s.door.z) };
    const st = Emergency.stopPoint(s.door.x, s.door.z);
    J.st = st;
    // the room inside ablaze: an orange glow behind the glass, flickering
    {
      const w = s.ru1 - s.ru0, [x, z] = this.front(s, (s.ru0 + s.ru1) / 2, -0.35);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.7), new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.position.set(x, J.y + CURB + 1.75, z); m.rotation.y = Math.atan2(s.W.nx, s.W.nz); m.renderOrder = 4;
      scene.add(m); J.glow = m;
    }
    // the people inside run out
    for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) {
      const p = Peds.spawnAt(s.out.x + rand(-0.6, 0.6), s.out.z + rand(-0.6, 0.6), { look: { wealth: 1 } });
      if (p) { p.state = 'flee'; p.timer = rand(5, 8); p.flee.x = s.door.x; p.flee.z = s.door.z; p.panic = true; J.out.push(p); }
    }
    // a crowd across the street, phones out
    const ns = st.A[0] === st.B[0], cx = ns ? st.A[0] * P : s.door.x, cz = ns ? s.door.z : st.A[1] * P, side = ns ? Math.sign(cx - s.door.x) : Math.sign(cz - s.door.z);
    for (let k = 0; k < 7; k++) {
      const along = (k - 3) * 1.6 + rand(-0.4, 0.4), off = HR + 2 + rand(0, 1.5);
      const x = ns ? cx + side * off : cx + along, z = ns ? cz + along : cz + side * off;
      if (!pointFree(x, z, 0.4)) continue;
      const p = Peds.spawnAt(x, z, { state: 'stand', tag: 'blaze', noMind: true, force: true, h: Math.atan2(s.door.x - x, s.door.z - z) });
      if (!p) continue;
      p.standH = Math.atan2(s.door.x - x, s.door.z - z); p.wantH = p.standH; p.curious = false;
      if (Math.random() < 0.5) { p.state = 'film'; p.filmAt = { x: s.door.x, z: s.door.z }; p.timer = 1e9; }
      J.crowd.push(p);
    }
    this.S().seen++;
    if (!o.job && d2(Player.x, Player.z, s.door.x, s.door.z) < 320 * 320) HUD.toast(`Smoke over ${districtName(s.door.x, s.door.z) || 'the rooftops'}: a building's on fire`);
    return J;
  },
  // ---------- every frame ----------
  update(dt) {
    if (Game.state !== 'play') return;
    this.sootTick();
    const J = this.J;
    if (!J) {
      if (Game.time < this.next) return;
      this.next = Game.time + 20;
      if (this.busy() || (Missions.job && Missions.job.kind === 'fire')) return;
      const s = this.pickShop(Player.x, Player.z, ...BLAZE.r);
      if (s && this.start(s)) this.next = Game.time + rand(...BLAZE.gap);
      return;
    }
    J.t += dt;
    // (you quit the fire job with a building still burning: engine nine takes it)
    if (J.job && Missions.job !== J.job) { J.job = null; J.engineT = 10; }
    const s = J.s, PL = Player, far = d2(PL.x, PL.z, s.door.x, s.door.z) > 420 * 420;
    // the fire: in the windows and up the front; it grows while nobody's on it
    if (J.fire > 0 && J.ph !== 'out') J.fire = Math.min(BLAZE.fire * 1.5, J.fire + dt * BLAZE.grow * (J.wet > 0 ? 0 : 1));
    J.wet = Math.max(0, (J.wet || 0) - dt);
    if (!far) this.draw(J, dt);
    // engine nine (unless that's you)
    if (!J.job) this.engine(J, dt);
    if (J.ph === 'out') { J.outT = (J.outT || 0) + dt; if (J.outT > 40 && !J.engine) this.end(); }
    if (far && J.t > 30) this.end(true);
  },
  // flames in the windows, smoke up the front, embers; white steam once it's out
  draw(J, dt) {
    const s = J.s, k = clamp(J.fire / BLAZE.fire, 0, 1.5), y0 = J.y + CURB;
    if (J.ph !== 'out') {
      if (J.glow) J.glow.material.opacity = clamp(0.35 + 0.45 * k, 0, 0.95) * (0.75 + 0.25 * Math.sin(Game.time * 23) * Math.sin(Game.time * 7.3));
      // flames in the windows and licking out over the top of them
      J.fAcc = (J.fAcc || 0) + dt * 45 * k;
      for (; J.fAcc >= 1; J.fAcc--) { const top = Math.random() < 0.35, [x, z] = this.front(s, rand(s.ru0 + 0.3, s.ru1 - 0.3), top ? 0.5 : 0.1); FX.fire(x, y0 + (top ? rand(2.6, 3.4) : rand(0.4, 2.6)), z, 1.1 + k * 0.9); }
      // thick smoke out of the tops of the windows, and a black column up over the roofs, leaning with the wind
      J.sAcc = (J.sAcc || 0) + dt * 10 * k;
      for (; J.sAcc >= 1; J.sAcc--) { const [x, z] = this.front(s, rand(s.ru0, s.ru1), 0.7), c = rand(0.07, 0.15); FX.smokeSys.emit(x, y0 + rand(2.6, 3.4), z, rand(-0.5, 0.5), rand(1.6, 2.8), rand(-0.5, 0.5), rand(2, 3.2), 1.2, 4.5 + k * 2, c, c, c, 0.8, 0.5, -0.6); }
      J.cAcc = (J.cAcc || 0) + dt * 11 * Math.min(1, k + 0.2);
      for (; J.cAcc >= 1; J.cAcc--) { const [x, z] = this.front(s, rand(s.ru0, s.ru1), rand(0.5, 2)), c = rand(0.05, 0.12); FX.smokeSys.emit(x, y0 + rand(3, 5), z, rand(-0.4, 0.4) + 0.9, rand(3.2, 5.2), rand(-0.4, 0.4) + 0.4, rand(7, 10), 3, 13, c, c * 0.95, c * 0.9, 0.85, 0.25, -0.5); }
      if (Math.random() < dt * 1.5 * k) { const [x, z] = this.front(s, rand(s.ru0, s.ru1), 0.3); FX.sparks(x, y0 + rand(1, 3), z, 5); }
      if (Math.random() < dt * 0.6) Audio.noise && Audio.ctx && d2(Player.x, Player.z, s.door.x, s.door.z) < 60 * 60 && Audio.noise(Audio.ctx.currentTime, 0.8, 0.04 * k, 'lowpass', 600, 0.6, 400);
    } else if (J.outT < 25 && Math.random() < dt * 6) { const [x, z] = this.front(s, rand(s.ru0, s.ru1), 0.5); FX.smoke(x, y0 + rand(1.5, 3.5), z, 0.05, 1.2); }
    if (J.ph === 'out' && J.glow) this.unglow(J);
  },
  // ---------- the fire department ----------
  engine(J, dt) {
    const s = J.s, st = J.st;
    if (!J.engine) {
      if (J.ph === 'out' || (J.engineT -= dt) > 0) return;
      J.engineT = 5;
      const v = this.dispatch(J);
      if (v) { J.engine = v; J.eph = 'drive'; J.et = 0; }
      return;
    }
    const v = J.engine;
    J.et += dt;
    if (v.removed || v.dead) { J.engine = null; return; }
    if (J.eph === 'drive') {
      const ai = v.ai;
      if (ai && !ai.arrived) {
        // (held up behind something: down the middle of the road for a bit, as fire engines do)
        J.slowT = v.speed < 0.6 ? (J.slowT || 0) + dt : 0;
        if (J.slowT > 3 && !J.mid) { J.mid = 6; ai.offset = 0.6; ai.path = buildLanePath(ai.route, 0.6); }
        if (J.mid && (J.mid -= dt) <= 0) { J.mid = 0; ai.offset = 2.75; ai.path = buildLanePath(ai.route, 2.75); }
        const ns = st.A[0] === st.B[0], onBlock = ns ? Math.abs(v.x - st.A[0] * P) < HR + 1 : Math.abs(v.z - st.A[1] * P) < HR + 1;
        // (badly held up, out of sight: it comes round onto the block)
        if (J.et > 70 && !J.hop && d2(v.x, v.z, st.x, st.z) > 45 * 45 && !Traffic.visible(v.x, v.z, 0.3)) {
          J.hop = true;
          const R = ai.route, a = R[R.length - 2], b = R[R.length - 1], dx = b[0] - a[0], dz = b[1] - a[1], rx = -dz, rz = dx;
          v.x = a[0] * P + dx * (HR + 8) + rx * 2.75; v.z = a[1] * P + dz * (HR + 8) + rz * 2.75; v.h = Math.atan2(dx, dz); v.vx = v.vz = 0; v.w = 0;
          ai.route = [a, b]; ai.path = buildLanePath(ai.route, 2.75); ai.seg = 0;
        }
        if ((onBlock && d2(v.x, v.z, st.x, st.z) < 22 * 22) || J.et > 150) ai.arrived = true;
      }
      if (ai && ai.arrived && v.speed < 0.6) {
        v.siren = false; v.lightsOn = true; J.eph = 'work'; J.et = 0;
        // the crew: out of the cab, hoses on the windows from the street
        const looks = [fireLook(), fireLook(), fireLook()];
        for (let k = 0; k < 3; k++) {
          const p = k < 2 ? Peds.fromCar(v, k ? -1 : 1, looks[k], 'goto', { tag: 'blaze', noMind: true, hide: k === 0 }) : Peds.spawnAt(...v.local(-1.6, -v.t.L / 2 + 0.6), { state: 'goto', tag: 'blaze', noMind: true, force: true, look: looks[k] });
          if (!p) continue;
          const [x, z] = this.front(s, lerp(s.ru0, s.ru1, (k + 0.5) / 3), 6 + k % 2);
          p.target = { x, z, then: 'stand', run: true }; p.fireman = true;
          J.crew.push(p);
        }
      }
      return;
    }
    if (J.eph === 'work') {
      J.crew = J.crew.filter(p => !p.removed && !p.dead);
      let on = 0;
      for (const p of J.crew) {
        // (held up getting there: they work it from where they are, if they're in reach of the front)
        if (p.state === 'goto' && J.et > 9) { const [fx, fz] = this.front(s, (s.ru0 + s.ru1) / 2, 0); if (d2(p.x, p.z, fx, fz) < 32 * 32) { p.state = 'stand'; p.target = null; } }
        if (p.state !== 'stand') continue;
        // the hose: an arc of water into the windows, spray where it hits
        const [tx, tz] = this.front(s, lerp(s.ru0, s.ru1, rand(0.15, 0.85)), 0.2);
        p.standH = Math.atan2(tx - p.x, tz - p.z); p.wantH = p.standH;
        if (J.fire > 0 && d2(Player.x, Player.z, p.x, p.z) < 180 * 180 && Math.random() < 0.7) this.water(p.x + Math.sin(p.standH) * 0.6, J.y + 1.2, p.z + Math.cos(p.standH) * 0.6, tx, J.y + CURB + 1.8, tz);
        on++;
      }
      if (J.fire > 0 && on) { J.fire -= dt * BLAZE.crewRate * on; J.wet = 1; if (J.fire <= 0) this.knocked(J); }
      if (J.ph === 'out' && J.outT > 18) {
        // pack up: back to the engine and away
        for (const p of J.crew) { const [dx, dz] = doorSpot(v, -1); p.state = 'goto'; p.target = { x: dx, z: dz, then: 'stand' }; }
        J.eph = 'pack'; J.et = 0;
      }
      return;
    }
    if (J.eph === 'pack') {
      const [dx, dz] = doorSpot(v, -1);
      for (const p of J.crew) if (!p.removed && (d2(p.x, p.z, dx, dz) < 1.4 * 1.4 || J.et > 25)) p.remove();
      J.crew = J.crew.filter(p => !p.removed);
      if (!J.crew.length) {
        v.hideDriver = false; v.lightsOn = false;
        Traffic.makeTrafficAI(v, [st.A, st.B]); Traffic.reroute(v); v.traffic = true; v.blazeEngine = false;
        J.engine = null; J.eph = 'gone';
      }
    }
  },
  dispatch(J) {
    const st = J.st, PL = Player;
    for (let k = 0; k < 16; k++) {
      const a = rand(0, TAU), r = rand(130, 220), n = nearestNode(st.x + Math.cos(a) * r, st.z + Math.sin(a) * r);
      if (!n) continue;
      const x = n[0] * P, z = n[1] * P, dp = d2(x, z, PL.x, PL.z);
      if (dp < 90 * 90 || dp > 260 * 260) continue;
      if (Traffic.visible(x, z, 0.35) && lineOfSight(camera.position.x, camera.position.z, x, z)) continue;
      if (Vehicles.list.some(o => d2(o.x, o.z, x, z) < 14 * 14)) continue;
      const ra = gridRoute(n, st.A), rb = gridRoute(n, st.B);
      let route = null;
      if (ra && (!rb || ra.length <= rb.length)) route = ra.concat([st.B]); else if (rb) route = rb.concat([st.A]);
      if (!route || route.length < 2) continue;
      const m = route.length;
      if (m >= 3 && route[m - 3][0] === route[m - 1][0] && route[m - 3][1] === route[m - 1][1]) continue;
      const v = Vehicles.spawn('firetruck', x, z, Math.atan2(route[1][0] * P - x, route[1][1] * P - z));
      Traffic.makeRouteAI(v, route, 13, fireLook());
      v.siren = true; v.blazeEngine = true; v.paxLook = fireLook(); v.towJob = true;
      return v;
    }
    return null;
  },
  water(x, y, z, tx, ty, tz) {
    const dd = Math.hypot(tx - x, tz - z), tf = Math.max(0.3, dd / 14);
    FX.smokeSys.emit(x, y, z, (tx - x) / tf + rand(-0.3, 0.3), (ty - y) / tf + 0.5 * 9 * tf + rand(-0.3, 0.3), (tz - z) / tf + rand(-0.3, 0.3), tf * 1.05, 0.1, 0.5, 0.86, 0.94, 1, 0.5, 0.15, 9);
    if (Math.random() < 0.3) FX.smoke(tx, ty, tz, 0.05, 0.6);
  },
  unglow(J) { if (!J.glow) return; scene.remove(J.glow); J.glow.geometry.dispose(); J.glow.material.dispose(); J.glow = null; },
  // the fire's out: steam, soot on the front for a few days
  knocked(J) {
    J.fire = 0; J.ph = 'out'; J.outT = 0;
    const S = this.S(); S.burnt[J.s.id] = (Save.d.day || 0) + BLAZE.soot;
    this.soot(J.s);
    if (d2(Player.x, Player.z, J.s.door.x, J.s.door.z) < 200 * 200 && !J.job) HUD.toast('The fire\'s out');
  },
  // ---------- the soot on a burnt-out front ----------
  soot(s) {
    if (this.soots.some(o => o.s === s)) return;
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, 'rgba(10,8,6,0.55)'); gr.addColorStop(0.6, 'rgba(14,12,10,0.8)'); gr.addColorStop(1, 'rgba(20,18,16,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 64);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(0,0,0,${0.1 + Math.random() * 0.3})`; g.beginPath(); g.arc(Math.random() * 128, Math.random() * 40, 4 + Math.random() * 10, 0, TAU); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const w = s.ru1 - s.ru0, [x, z] = this.front(s, (s.ru0 + s.ru1) / 2, 0.06);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 4.4), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    m.position.set(x, groundHeight(x, z) + CURB + 2.3, z); m.rotation.y = Math.atan2(s.W.nx, s.W.nz); m.renderOrder = 2;
    scene.add(m); this.soots.push({ s, m });
  },
  sootTick() {
    this.sootT = (this.sootT || 0) - 1;
    if (this.sootT > 0) return;
    this.sootT = 120;
    const S = this.S(), day = Save.d.day || 0;
    for (const o of this.soots.slice()) if (!(S.burnt[o.s.id] > day)) { scene.remove(o.m); o.m.geometry.dispose(); o.m.material.map.dispose(); o.m.material.dispose(); this.soots = this.soots.filter(q => q !== o); }
    for (const id in S.burnt) { if (S.burnt[id] <= day) { delete S.burnt[id]; continue; } const s = Shops.list[+id]; if (s && s.id === +id && !this.soots.some(o => o.s === s)) this.soot(s); }
  },
  end(quiet) {
    const J = this.J; if (!J) return;
    this.unglow(J);
    for (const p of [...J.crowd, ...J.crew]) if (!p.removed && !p.dead) p.remove();
    if (J.engine && !J.engine.removed) { J.engine.siren = false; J.engine.hideDriver = false; Traffic.makeTrafficAI(J.engine, [J.st.A, J.st.B]); Traffic.reroute(J.engine); J.engine.traffic = true; J.engine.blazeEngine = false; J.engine.towJob = false; }
    if (quiet && J.fire > 0) { this.S().burnt[J.s.id] = (Save.d.day || 0) + BLAZE.soot; this.soot(J.s); }
    this.J = null;
  },
  // ---------- the fire job: some calls are buildings (10p_cityjobs.js) ----------
  callFor(j) {
    if (this.J) return false;
    const s = this.pickShop(Player.x, Player.z, 150, 420);
    if (!s) return false;
    const J = this.start(s, { job: j });
    if (!J) return false;
    J.fire = BLAZE.fire * 1.2;
    j.blaze = J; j.car = null; j.stage = 'to'; j.sprayT = 0;
    j.left = (Math.abs(s.door.x - Player.x) + Math.abs(s.door.z - Player.z)) / 11 + 70;
    j.obj = { x: s.door.x, z: s.door.z };
    Markers.add('job-drop', s.out.x, s.out.z, 0xff8a4a, 4, 3);
    HUD.objective('A building fire. Get there.');
    HUD.say('Dispatch', pick(['Engine nine, structure fire, smoke showing from the front.', 'Engine nine, commercial building on fire, people evacuated.', 'Engine nine, respond to a building fire. Multiple callers.']), 4);
    return true;
  },
  jobTick(j, v, dt) {
    const J = j.blaze;
    if (!J || this.J !== J) { j.blaze = null; CityJobs.nextFire(j); return; }
    const s = J.s;
    j.left -= dt; HUD.timer(j.left); HUD.progress(Math.min(1, J.fire / (BLAZE.fire * 1.5)));
    const [tx0, tz0] = this.front(s, (s.ru0 + s.ru1) / 2, 0.2), d = Math.hypot(tx0 - v.x, tz0 - v.z);
    v.siren = j.stage === 'to' && v.speed > 1.5;
    if (j.left <= 0 || J.fire >= BLAZE.fire * 1.5) {
      HUD.big('Burnt out', 'The building was gutted before you got the fire out', 'bad'); Audio.fail && Audio.fail();
      j.streak = 0; this.S().burnt[s.id] = (Save.d.day || 0) + BLAZE.soot; this.soot(s); this.end(); j.blaze = null; CityJobs.nextFire(j); return;
    }
    if (d > 28) { j.stage = 'to'; HUD.objective(d > 60 ? 'Get to the fire.' : 'Pull up outside the building.'); return; }
    j.stage = 'spray';
    HUD.objective(IS_TOUCH ? 'Hold Horn to put the cannon on the windows.' : 'Hold E to put the cannon on the windows.');
    if (!Input.state.horn) return;
    const [mx, mz] = v.local(0, v.t.L * 0.18), my = v.y + 3.3, [tx, tz] = this.front(s, lerp(s.ru0, s.ru1, rand(0.1, 0.9)), 0.2);
    for (let k = 0; k < 3; k++) this.water(mx, my, mz, tx, J.y + CURB + rand(1, 3), tz);
    J.fire -= dt * (d < 16 ? BLAZE.cannon : BLAZE.cannon * 0.6); J.wet = 1;
    if (J.fire <= 0) {
      this.knocked(J);
      j.streak = (j.streak || 0) + 1;
      CityJobs.pay(j, (BLAZE.pay + Math.max(0, j.left) * 2.5) * (1 + Math.min(0.5, (j.streak - 1) * 0.1)), 'Building fire out');
      HUD.say('Dispatch', pick(['Engine nine, knockdown confirmed. Good work.', 'Copy nine, fire\'s out. Stay on scene a minute, then return.']), 3);
      this.S().out++;
      j.blaze = null; CityJobs.nextFire(j);
      Game.later(20, () => { if (this.J === J) this.end(); });
    }
  },
  blips() {
    const J = this.J;
    if (!J || J.ph === 'out') return [];
    return [{ x: J.s.door.x, z: J.s.door.z, glyph: '🔥', color: '#ff7a30', small: !J.job, name: 'Building fire', desc: J.engine ? 'Engine nine is on it' : 'The fire department is on its way' }];
  },
};
