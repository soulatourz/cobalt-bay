// ============================================================
// V157: animals in the city. The dog walkers' dogs (10f_life.js) you can stop and pet now (E: the tail going like
// mad); and cats on the front steps and the sidewalks of the
// neighbourhoods (sitting, lying in the sun, wandering, and off like a shot if you rush them; some let you stroke
// them), squirrels foraging in Central Green that run up a tree when you come near, and after dark the rats along
// the walls downtown and down at the docks. Drawn with the wild animals' rig (05m_wild.js).
// ============================================================
const PETS = { cats: 5, squirrels: 4, rats: 5 };
const PET_CAT_COATS = [['#c87a3a', '#d08444', '#a86430'], ['#1a1a1a', '#202020', '#141414'], ['#7a7a78', '#8a8a86', '#5e5e5c'], ['#e8e4dc', '#efece6', '#d0ccc4'], ['#6a5a48', '#e8e0d0', '#4a4034']];
const Pets = {
  list: [], spawnT: 0, leash: null,
  init() { this.ready = true; },
  coat(L) { const c = L[Math.floor(Math.random() * L.length)]; return { body: new THREE.Color(c[0]), head: new THREE.Color(c[1]), leg: new THREE.Color(c[2]), ant: new THREE.Color(1, 1, 1), tusk: new THREE.Color(1, 1, 1), ear: new THREE.Color(c[1]).multiplyScalar(0.8), tail: new THREE.Color(c[0]) }; },
  mk(kind, x, z, o = {}) {
    const a = Object.assign({ kind, x, z, y: groundHeight(x, z), h: rand(0, TAU), sz: 1, state: 'idle', t: 0, next: rand(2, 8), speed: 0, ph: Math.random(), neck: 0.2, alert: 0, hp: 10, dead: false, lead: null, tailF: 0, roll: 0, pitch: 0, wantH: 0, shots: 0, sit: 0, lie: 0, wag: 0, pet: true }, o);
    a.wantH = a.h; this.list.push(a); return a;
  },
  // ---------- per frame ----------
  update(dt) {
    if (!this.ready) return;
    const P = Player, d0 = districtAt(P.x, P.z), night = Time.night > 0.6, wet = Weather.rain > 0.3 || (typeof Hurricane !== 'undefined' && Hurricane.k > 0.1);
    const inCity = P.x > -40 && P.x < W + 40 && P.z > -40 && P.z < SEA_Z + 60 && (World.indoor || 0) < 0.5;
    if (inCity && (this.spawnT -= dt) <= 0) {
      this.spawnT = 1.1;
      const n = k => this.list.filter(a => a.kind === k).length;
      const r = Math.random();
      if (r < 0.5 && !wet && (d0 === 'N' || d0 === 'L' || d0 === 'O' || d0 === 'S') && n('cat') < PETS.cats) this.spawnCat();
      else if (r < 0.8 && !wet && !night && d0 === 'G' && n('squirrel') < PETS.squirrels) this.spawnSquirrel();
      else if (night && (d0 === 'D' || d0 === 'I' || d0 === 'K' || d0 === 'O') && n('rat') < PETS.rats) this.spawnRat();
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i], d = Math.hypot(a.x - P.x, a.z - P.z);
      const gone = a.gone || (d > 140 && !Traffic.visible(a.x, a.z, 0.5)) || (!inCity && d > 60);
      if (gone && (a.gone !== 'now' || !Traffic.visible(a.x, a.z, 0.5) || d > 70)) { this.list.splice(i, 1); continue; }
      a.t += dt;
      if (a.kind === 'cat') this.catTick(a, dt, d); else if (a.kind === 'squirrel') this.squirrelTick(a, dt, d); else this.ratTick(a, dt, d);
      this.move(a, dt);
    }
  },
  // where you can't see something appear: off to the side or behind, or round a corner
  hiddenSpot(test, rMin = 30, rMax = 110) {
    const P = Player;
    for (let k = 0; k < 14; k++) {
      const a = rand(0, TAU), r = rand(rMin, rMax), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
      if (r < 70 && Traffic.visible(x, z, 0.4)) continue;
      const q = test(x, z); if (q) return q;
    }
    return null;
  },
  // ---------- cats ----------
  spawnCat() {
    const q = this.hiddenSpot((x, z) => {
      const d = districtAt(x, z); if (d !== 'N' && d !== 'L' && d !== 'O' && d !== 'S') return null;
      if (onRoad(x, z) || !pointFree(x, z, 0.4) || groundHeight(x, z) > 0.4 || groundHeight(x, z) < -0.1) return null;
      return { x, z };
    }, 25, 90);
    if (q) this.mk('cat', q.x, q.z, { col: this.coat(PET_CAT_COATS), sz: rand(0.85, 1.1), state: Math.random() < 0.5 ? 'sit' : 'loaf', next: rand(6, 20) });
  },
  catTick(a, dt, dP) {
    const P = Player, pv = P.vehicle;
    const rush = (!pv && dP < 3.2 && Math.hypot(P.vx || 0, P.vz || 0) > 3) || (!pv && dP < 1.0 && !a.trust) || (pv && dP < 9 && Math.hypot(pv.vx, pv.vz) > 3);
    if (a.state !== 'flee' && rush) { a.state = 'flee'; a.t = 0; a.wantH = Math.atan2(a.x - P.x, a.z - P.z) + rand(-0.6, 0.6); }
    a.want = 0;
    if (a.state === 'sit') { a.sit = damp(a.sit, 1, 3, dt); a.lie = damp(a.lie, 0, 3, dt); a.neck = damp(a.neck, 0.74, 2, dt); }
    else if (a.state === 'loaf') { a.lie = damp(a.lie, 1, 2, dt); a.sit = damp(a.sit, 0, 3, dt); a.neck = damp(a.neck, 0.4, 2, dt); }
    else if (a.state === 'walk') { a.sit = damp(a.sit, 0, 4, dt); a.lie = damp(a.lie, 0, 4, dt); a.want = 0.6; a.neck = damp(a.neck, 0.35, 2, dt); }
    else if (a.state === 'flee') { a.sit = 0; a.lie = 0; a.want = 6; a.neck = 0.1; if (a.t > 4) a.gone = 'now'; }
    if (a.state !== 'flee' && a.t > a.next) { a.t = 0; a.next = rand(5, 18); const r = Math.random(); a.state = r < 0.35 ? 'sit' : r < 0.7 ? 'loaf' : 'walk'; if (a.state === 'walk') a.wantH = a.h + rand(-1.5, 1.5); }
    a.wag = 0; a.tailF = 0;
  },
  // ---------- squirrels ----------
  spawnSquirrel() {
    const q = this.hiddenSpot((x, z) => { if (districtAt(x, z) !== 'G' || onRoad(x, z) || !pointFree(x, z, 0.3)) return null; return { x, z }; }, 18, 70);
    if (q) this.mk('squirrel', q.x, q.z, { sz: rand(0.9, 1.1), state: 'forage', next: rand(1, 3) });
  },
  squirrelTick(a, dt, dP) {
    const P = Player;
    if (a.state !== 'climb' && a.state !== 'dash' && dP < 7 && !P.vehicle) {
      // off to the nearest tree, and up it
      let best = null, bd = 400; for (const t of City.trees) { const d = d2(t.x, t.z, a.x, a.z); if (d < bd) { bd = d; best = t; } }
      if (best) { a.tree = best; a.state = 'dash'; a.t = 0; } else { a.state = 'flee'; a.gone = 'now'; }
    }
    a.want = 0;
    if (a.state === 'forage') { a.neck = damp(a.neck, 1, 4, dt); if (a.t > a.next) { a.t = 0; a.next = rand(0.6, 2.5); a.state = 'hop'; a.wantH = a.h + rand(-2, 2); } }
    else if (a.state === 'hop') { a.want = 1.6; a.neck = 0.2; if (a.t > 0.5) { a.state = 'forage'; a.t = 0; } }
    else if (a.state === 'dash') { const T = a.tree; a.wantH = Math.atan2(T.x - a.x, T.z - a.z); a.want = 5; if (Math.hypot(T.x - a.x, T.z - a.z) < 0.5 || a.t > 5) { a.state = 'climb'; a.t = 0; a.x = T.x + Math.sin(a.h + Math.PI) * 0.25; a.z = T.z + Math.cos(a.h + Math.PI) * 0.25; } }
    else if (a.state === 'climb') { a.climb = Math.min(5, (a.climb || 0) + dt * 2.6); a.ph += dt * 3; if (a.climb >= 5) a.gone = 'now'; }
  },
  // ---------- rats ----------
  spawnRat() {
    const q = this.hiddenSpot((x, z) => { if (onRoad(x, z) || !pointFree(x, z, 0.2) || pointFree(x + 1.2, z, 0.2) && pointFree(x - 1.2, z, 0.2) && pointFree(x, z + 1.2, 0.2) && pointFree(x, z - 1.2, 0.2)) return null; return { x, z }; }, 14, 55);
    if (q) this.mk('rat', q.x, q.z, { sz: rand(0.9, 1.2), state: 'scurry', next: rand(0.3, 1.2) });
  },
  ratTick(a, dt, dP) {
    a.want = 0;
    if (dP < 5 && a.state !== 'flee') { a.state = 'flee'; a.t = 0; a.wantH = Math.atan2(a.x - Player.x, a.z - Player.z); }
    if (a.state === 'scurry') { if (a.t > a.next) { a.t = 0; a.next = rand(0.3, 1.5); a.state = 'pause'; } else a.want = 3; }
    else if (a.state === 'pause') { a.neck = 0.6; if (a.t > a.next) { a.t = 0; a.next = rand(0.4, 1.6); a.state = 'scurry'; a.wantH = a.h + rand(-1.2, 1.2); } }
    else if (a.state === 'flee') { a.want = 4.5; if (a.t > 3) a.gone = 'now'; }
  },
  // ---------- moving ----------
  move(a, dt) {
    const K = WILD_KINDS[a.kind], dh = wrapAngle(a.wantH - a.h), turn = a.want > 3 ? 5 : 3;
    a.h = wrapAngle(a.h + clamp(dh, -turn * dt, turn * dt));
    a.speed = damp(a.speed, a.want || 0, (a.want || 0) > a.speed ? 5 : 6, dt);
    if (a.state === 'climb') return;
    const nx = a.x + Math.sin(a.h) * a.speed * dt, nz = a.z + Math.cos(a.h) * a.speed * dt;
    // (round things, not through them; a dog on a lead goes where its walker goes)
    if (a.owner || pointFree(nx, nz, 0.15)) { a.x = nx; a.z = nz; } else { a.wantH = a.h + (Math.random() < 0.5 ? 1.4 : -1.4); a.speed *= 0.3; }
    const stride = Math.max(0.12, K.legL * a.sz * (a.speed > 4 ? 2.6 : 1.4));
    a.ph = (a.ph + a.speed * dt / stride) % 1;
    a.y = damp(a.y, groundHeight(a.x, a.z), 10, dt);
  },
  // ---------- petting ----------
  near() {
    if (Player.vehicle || Player.state !== 'foot') return null;
    let best = null, bd = 1.9 * 1.9;
    for (const a of this.list) if (a.kind === 'cat' && (a.state === 'sit' || a.state === 'loaf')) { const d = d2(a.x, a.z, Player.x, Player.z); if (d < bd) { bd = d; best = a; } }
    // (the dog walkers' dogs)
    if (typeof CityLife !== 'undefined' && CityLife.walkers) for (const w of CityLife.walkers) if (!w.gone && w.dog) { const d = d2(w.dog.x, w.dog.z, Player.x, Player.z); if (d < bd * 1.3) { bd = d; best = { kind: 'dog', w }; } }
    return best;
  },
  prompt(key) { const a = this.near(); return a ? `${key('E')} Pet the ${a.kind}` : null; },
  interact() {
    const a = this.near();
    if (!a) return false;
    if (a.kind === 'dog') {
      const dg = a.w.dog; dg.wag = 1.6; dg.petT = 4; dg.sniff = 2.5;
      if (typeof Live !== 'undefined') Live.petted();
      HUD.toast(pick(['Good dog.', 'A very good dog.', 'It leans into your hand.', 'Tail going like a propeller.']));
      if (Math.random() < 0.6) HUD.say('', pick(['Aw, he likes you!', 'She\'s friendly, don\'t worry.', 'Say hi! He loves everyone.', 'Careful, she\'ll want to come home with you.']), 2.5);
    } else if (Math.random() < 0.6 || a.trust) {
      a.trust = true; a.state = 'sit'; a.t = 0; a.next = rand(8, 16);
      HUD.toast(pick(['It purrs and pushes its head into your hand.', 'It allows it. Briefly.', 'A slow blink. You\'re approved.']));
    } else { a.state = 'flee'; a.t = 0; a.wantH = Math.atan2(a.x - Player.x, a.z - Player.z); HUD.toast('It\'s not having it. Off it goes.'); }
    return true;
  },
};
