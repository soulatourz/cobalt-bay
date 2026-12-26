// ============================================================
// V212: street oddities, the city's viral moments. Every few minutes of free roam (no mission or job on, nobody
// after you) something odd happens somewhere just ahead of you, in plain view, and never the same thing twice running:
//  - an alligator wanders out across a street and lies down in the middle of it. The traffic stops both ways, people
//    film from a safe way off, and after a while it ambles back the way it came. Leave it be and it leaves you be;
//    walk right up to it and it hisses, and then it snaps;
//  - a man on a ride-on lawnmower puttering down the curb lane at walking pace, the traffic crawling behind him; at
//    the end of the street he leaves it at the curb and strolls off;
//  - Sunny, a giant foam orange with a face, dancing on the corner beside a juice bar's sign;
//  - a street preacher in a sandwich board (THE END IS NEAR, ish) with a lot to say about shopping carts;
//  - a man walking his pet pig on a lead, stopping whenever the pig wants a sniff;
//  - a shirtless man on a unicycle, weaving up and down the sidewalk with his arms out;
//  - two neighbours in their slippers shouting at each other across the street about a casserole dish;
//  - an old couple dancing at the bus stop to a boom box.
// Each draws a little crowd: people stop to film it, some just watch, a few say something. A minute or two later it
// ends of its own accord (they walk off, the gator goes home) and whatever's left is tidied away once you're not
// looking. Film it yourself with the phone camera (L) while it's on, with it in the picture, and the post does far
// better than usual: a lot more likes, and a caption that says what it was ("Only in Cobalt Bay: a man is mowing
// Del Mar Ave"). Everyone's posting it, so the first picture you post of each does best.
// ============================================================
const ODD = { first: [75, 130], every: [150, 260], retry: 15, near: [22, 40], dur: [70, 100], viral: 260, shotD: 45, gone: 150, tidy: 50 };
const ODD_KINDS = ['gator', 'mower', 'mascot', 'preacher', 'pig', 'uni', 'argue', 'dance'];
// (when each can happen: the hours it's out; past 24 runs on past midnight)
const ODD_HOURS = { gator: [0, 24], mower: [8, 19.5], mascot: [9, 19], preacher: [8, 21], pig: [7, 20.5], uni: [8, 20], argue: [8, 25.5], dance: [7, 27] };
const ODD_NAME = { gator: 'A gator in the road', mower: 'A man mowing the street', mascot: 'A dancing orange', preacher: 'A street preacher', pig: 'A man walking his pig', uni: 'A unicyclist', argue: 'A shouting match', dance: 'Dancing at the bus stop' };
const ODD_WHAT = {
  gator: st => `a gator just stopped the traffic on ${st} 🐊`,
  mower: st => `a man is mowing ${st} 🌴`,
  mascot: st => `a giant orange is dancing on ${st} 🍊`,
  preacher: st => `the end is near (ish), says the prophet of ${st}`,
  pig: st => `a man walking his pig down ${st} 🐷`,
  uni: st => `a shirtless man on a unicycle, ${st}, rush hour`,
  argue: st => `two neighbours vs. one casserole dish, across ${st}`,
  dance: st => `a dance party at the bus stop on ${st} 💃`,
};
const ODD_SAY = {
  crowd: ['Only in Cobalt Bay.', 'I\'m posting this.', 'Is this real right now?', 'My mom is not going to believe this.', 'Somebody call the news.', 'This is going on my story.', 'Best day of my life.', 'I love this city.'],
  gator: ['Nobody move. Nobody.', 'That is a DINOSAUR.', 'Stay in your car, buddy!', 'He\'s just vibing.', 'Is that... is that a gator?', 'Somebody call animal control!'],
  mower: ['Is he... mowing the road?', 'Sir, that\'s a street!', 'Respect the hustle.', 'He\'s got his blinker on!', 'Lawn guy\'s doing laps.'],
  mowerMan: ['Lost my license. Didn\'t lose my mower.', 'Coming through!', 'She does eight miles an hour, flat out!', 'Wave if you love grass!'],
  mascot: ['Sunny! SUNNY!', 'Look at him go!', 'That orange has MOVES.', 'He\'s been out here since nine.', 'Somebody hug that orange.'],
  mascotSay: ['Mmmf! Mmf mmf!', '(muffled) FRESH JUICE!', 'Hmmf! Hmmf!', '(muffled) Get SQUEEZED!'],
  preacher: ['He\'s not wrong about the carts.', 'Every Tuesday, this guy.', 'Amen? I guess?', 'Preach! I think.'],
  preach: ['The end is near! Probably Thursday!', 'Repent! And return your shopping carts!', 'The pelicans KNOW something!', 'Hydrate! The end is coming and it is HUMID!', 'I have seen the signs! Mostly parking signs!', 'Turn from your ways! Especially that left on red!', 'The tide is rising! Slowly! Bring a towel!', 'Brothers! Sisters! Use your turn signals!'],
  preachEnd: ['Same time next week! If there IS a next week!', 'I\'ll be back! Unless it ends! Then I won\'t!'],
  pig: ['Is that a PIG?', 'He\'s so cute!', 'Can I pet him?', 'That pig is better dressed than me.', 'What\'s his name?!'],
  pigMan: ['His name is Pancake. No autographs.', 'Pancake, leave it. LEAVE IT.', 'Yes, he\'s a pig. Yes, he\'s friendly.', 'He\'s training for a marathon.'],
  uni: ['Watch out, he\'s coming back!', 'How is he not falling?!', 'Sir, put a shirt on!', 'The confidence, though.', 'This guy\'s a legend.'],
  uniSay: ['Coming through! Coming THROUGH!', 'Don\'t look at me, I\'ll lose it!', 'Training for the circus!', 'Look, one wheel!', 'On your left!'],
  argueA: ['You took my parking space AGAIN, Duane!', 'Who gives back a casserole dish EMPTY?!', 'Your rooster woke up the whole block!', 'You said you\'d water my plants!', 'That is MY recycling bin!'],
  argueB: ['It\'s a PUBLIC STREET, Gloria!', 'It was a LOVELY casserole!', 'He\'s not a rooster, he\'s an ARTIST!', 'Your plants are FINE!', 'Prove it!'],
  argueEnd: [['I\'m telling Mom!', 'She\'s MY mom too, Gloria!'], ['This isn\'t over, Duane!', 'It never is, Gloria!']],
  argue: ['Oh, here we go again.', 'Gloria is not letting this go.', 'Team Duane.', 'Team Gloria. Obviously.', 'This is better than TV.'],
  dance: ['Look at them go!', 'Couple goals, honestly.', 'Is the bus even coming?', 'They do this every day.', 'Somebody turn it up!'],
  danceSay: ['Bus is late! Might as well!', 'This is our song!', 'Spin me! SPIN ME!', 'Forty-one years, baby!'],
};
// the people in them (all invented)
const ODD_LOOKS = {
  mower: () => ({ fem: false, age: 0.55, shirt: '#e8c03a', pattern: 0, sleeve: 0.22, pants: '#6b5a44', shorts: true, bottomKind: 1, hat: 'cap', hatCol: '#c4301f', glasses: true, beard: true, beardAmt: 0.8, carry: null, phone: false, noPhone: true, backpack: false, jacket: false, hoodie: false, shoe: 'boot', shoes: '#5a3d24' }),
  mascot: () => ({ fem: false, shirt: '#f08a1c', long: true, pattern: 0, collar: false, pants: '#2f8a3a', bottomKind: 0, straight: false, shorts: false, shoe: 'sneaker', shoes: '#f2f0ea', sole: '#f2f0ea', hat: false, glasses: false, jacket: false, hoodie: false, carry: null, phone: false, noPhone: true, backpack: false, beard: false, beardAmt: 0, hairStyle: 'buzz' }),
  preacher: () => ({ fem: false, age: 0.8, shirt: '#e8e2d0', collar: true, topKind: 1, neck: 3.08, pattern: 0, pants: '#3a3d42', beard: true, beardAmt: 1, hair: '#cfcac2', hat: false, glasses: false, jacket: false, hoodie: false, carry: null, phone: false, noPhone: true, backpack: false, shoe: 'dress', shoes: '#3a2a20' }),
  pig: () => ({ fem: false, age: 0.3, shirt: '#f0a3b2', collar: true, topKind: 1, neck: 3.08, pattern: 0, pants: '#c8b99a', shorts: true, bottomKind: 1, hat: 'cap', hatCol: '#f2efe6', glasses: true, jacket: false, hoodie: false, carry: null, phone: false, noPhone: true, backpack: false, shoe: 'sneaker' }),
  uni: () => ({ fem: false, age: 0.12, topKind: 3, sleeve: -0.12, neck: 0.06, hemY: 1.85, shirt: '#1f5fb8', pants: '#1f5fb8', pattern: 0, collar: false, shorts: true, bottomKind: 1, pantLen: 0.34, looseShorts: true, straight: false, long: false, hat: false, glasses: true, jacket: false, hoodie: false, dress: false, skirt: null, carry: null, phone: false, noPhone: true, backpack: false, shoe: 'sneaker', build: 1.02 }),
  argueA: () => ({ fem: true, age: 0.7, shirt: '#e8a0c0', long: true, pattern: 0, pants: '#e8a0c0', bottomKind: 0, skirt: null, dress: false, hair: '#c9c4bc', hairStyle: 'bun', shoe: 'flat', shoes: '#f2d0dc', carry: null, phone: false, noPhone: true, backpack: false, jacket: false, hoodie: false, glasses: true, hat: false }),
  argueB: () => ({ fem: false, age: 0.6, shirt: '#f2efe6', sleeve: -0.12, neck: 0.25, pattern: 0, pants: '#3a5578', shorts: true, bottomKind: 1, hairStyle: 'bald', beardAmt: 0.35, shoe: 'sneaker', shoes: '#f2f0ea', carry: null, phone: false, noPhone: true, backpack: false, jacket: false, hoodie: false, glasses: false, hat: false }),
  danceA: () => ({ fem: false, age: 0.78, shirt: '#f2c12e', collar: true, topKind: 1, neck: 3.08, pattern: 0, pants: '#f2efe6', hat: 'cap', hatCol: '#f2efe6', glasses: false, jacket: false, hoodie: false, carry: null, phone: false, noPhone: true, backpack: false, shoe: 'dress', shoes: '#3a2a20' }),
  danceB: () => ({ fem: true, age: 0.75, dress: true, skirt: 'knee', shirt: '#d83a7a', topKind: 2, sleeve: 0.22, neck: 1.3, hemY: 0.9, pantLen: -1, skirtKind: 2, hair: '#d9d4c8', hairStyle: 'bob', glasses: true, hat: false, jacket: false, carry: null, phone: false, noPhone: true, backpack: false, shoe: 'flat' }),
};
const _oddV = new THREE.Vector3(), _oddM4 = new THREE.Matrix4(), _oddMats = {};
// a plain painted material, shared (never disposed)
function oddMat(col, o) { const k = col + (o ? JSON.stringify(o) : ''); return _oddMats[k] || (_oddMats[k] = new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.7, metalness: 0 }, o || {}))); }
const Oddities = {
  S: null, last: null, t: rand(ODD.first[0], ODD.first[1]), n: 0, gator: null, stats: { staged: 0, viral: 0, posted: 0 },
  // ---------- when: free roam only ----------
  free() {
    const P = Player, pv = P.vehicle;
    if (Game.state !== 'play' || Game.over || !Game.started) return false;
    if (Missions.active || Missions.job || Police.heatLevel > 0) return false;
    if (typeof Paps !== 'undefined' && (Paps.job || Paps.busy())) return false;
    if (typeof Interiors !== 'undefined' && Interiors.inside) return false;
    if ((pv && (pv.t.boat || pv.t.air)) || P.state === 'swim') return false;
    return !!blockAt(P.x, P.z) && landAt(P.x, P.z) && !nearGlades(P.x, P.z, 120);
  },
  update(dt) {
    const S = this.S;
    if (S) { this.tick(S, dt); return; }
    if (!this.free()) return;
    if ((this.t -= dt) > 0) return;
    this.t = ODD.retry;
    // (not on top of the city's other goings-on)
    if ((typeof Events !== 'undefined' && Events.active) || (typeof RoadRage !== 'undefined' && (RoadRage.scene || RoadRage.inc))) return;
    if (this.stage()) this.t = rand(ODD.every[0], ODD.every[1]);
  },
  // which one: any that's out at this hour, never the last one again
  pick() {
    const h = Time.hour, open = ([a, b]) => b <= 24 ? h >= a && h < b : h >= a || h < b - 24;
    const ok = ODD_KINDS.filter(k => k !== this.last && open(ODD_HOURS[k]));
    return ok.length ? pick(ok) : null;
  },
  stage(kind, o = {}) {
    if (this.S) return false;
    const tried = new Set(), P = Player;
    for (let k = 0; k < 6; k++) {
      const kd = kind || this.pick();
      if (!kd || tried.has(kd)) { if (kind) return false; continue; }
      tried.add(kd);
      const S = { id: ++this.n, kind: kd, t: 0, st: 'on', endT: 0, dur: rand(ODD.dur[0], ODD.dur[1]), peds: [], crowd: [], objs: [], disp: [], at: { x: P.x, z: P.z }, remT: rand(3, 5), sayT: rand(1, 2.5), shots: 0, posted: 0, feedT: rand(14, 22) };
      const sp = kd === 'dance' ? this.benchSpot() || this.sideSpot() : this.sideSpot(kd === 'gator' || kd === 'mower' ? 0.42 : 0.5);
      if (!sp) { if (kind) return false; continue; }
      S.sp = sp;
      S.where = sp.street || this.street(sp);
      let ok = false;
      try { ok = this[kd + 'Start'](S); } catch (e) { console.error('oddity', kd, e); ok = false; }
      if (!ok) { this.clearS(S); if (kind) return false; continue; }
      this.S = S; this.last = kd; this.stats.staged++;
      HUD.hint('oddities', 'Something odd is going on just ahead. Film it with your phone camera (L) while it lasts and the post could go viral.');
      return true;
    }
    return false;
  },
  // ---------- where: a stretch of sidewalk ahead, in plain view ----------
  camFw() { const f = _oddV.set(0, 0, -1).applyQuaternion(camera.quaternion), l = Math.hypot(f.x, f.z) || 1; return [f.x / l, f.z / l]; },
  sideSpot(spread = 0.5) {
    const P = Player, pv = P.vehicle, px = pv ? pv.x : P.x, pz = pv ? pv.z : P.z, C = camera.position, [fx, fz] = this.camFw(), a0 = Math.atan2(fx, fz);
    // (driving along: further up the road, so it's there when you get there)
    const N = pv && pv.speed > 6 ? [ODD.near[0] * 1.8, ODD.near[1] * 1.8] : ODD.near;
    for (let k = 0; k < 70; k++) {
      const a = a0 + rand(-spread, spread), r = rand(N[0], N[1]);
      const b = blockAt(px + Math.sin(a) * r, pz + Math.cos(a) * r);
      if (!b || b.d === 'G') continue;
      const s = ringProject(b, px + Math.sin(a) * r, pz + Math.cos(a) * r);
      ringPos(b, s, _rp);
      const x = _rp.x, z = _rp.z, h = _rp.h, d = Math.hypot(x - px, z - pz);
      if (d < 16 || d > N[1] + 10 || !landAt(x, z) || !pointFree(x, z, 0.7)) continue;
      // (along a straight run of it, well clear of the corners)
      const side = this.ringSide(b, s);
      if (s - side[0] < 9 || side[1] - s < 9) continue;
      if (!Traffic.visible(x, z, 0.55) || raycastStatic(C.x, C.y, C.z, x, groundHeight(x, z) + 1.2, z) < 0.97) continue;
      return { b, s, x, z, h, nx: Math.cos(h), nz: -Math.sin(h), side };
    }
    return null;
  },
  // a bus bench in view (for the dancers)
  benchSpot() {
    if (!Peds.benches) Peds.benches = City.small.filter(s => s.kind === 'bench');
    const P = Player, px = P.vehicle ? P.vehicle.x : P.x, pz = P.vehicle ? P.vehicle.z : P.z, C = camera.position;
    const L = Peds.benches.filter(b => b.alive && !b.pier && d2(b.x, b.z, px, pz) > 18 * 18 && d2(b.x, b.z, px, pz) < 45 * 45);
    for (const B of L.sort(() => Math.random() - 0.5)) {
      const fx = Math.sin(B.rot), fz = Math.cos(B.rot), x = B.x + fx * 1.5, z = B.z + fz * 1.5;
      if (!Traffic.visible(x, z, 0.55) || raycastStatic(C.x, C.y, C.z, x, groundHeight(x, z) + 1.2, z) < 0.97 || !pointFree(x, z, 0.8)) continue;
      const b = blockAt(x, z); if (!b) continue;
      const s = ringProject(b, x, z), side = this.ringSide(b, s);
      ringPos(b, s, _rp);
      return { b, s, x, z, h: _rp.h, nx: Math.cos(_rp.h), nz: -Math.sin(_rp.h), side, bench: B };
    }
    return null;
  },
  // the straight run of a block's sidewalk ring that s is on
  ringSide(b, s) { const e = [0, b.w, b.w + b.dd, 2 * b.w + b.dd, b.per]; for (let i = 0; i < 4; i++) if (s >= e[i] && s < e[i + 1]) return [e[i], e[i + 1]]; return [0, b.w]; },
  // the middle of the street beside a sidewalk spot, and the same spot on the far sidewalk
  roadC(sp) { if (Math.abs(sp.nz) > 0.5) return { x: sp.x, z: Math.round(sp.z / P) * P }; return { x: Math.round(sp.x / P) * P, z: sp.z }; },
  across(sp) { const c = this.roadC(sp), x = 2 * c.x - sp.x, z = 2 * c.z - sp.z; return landAt(x, z) && pointFree(x, z, 0.5) ? { x, z } : null; },
  street(sp) {
    const i = Math.round(sp.x / P), j = Math.round(sp.z / P);
    const nm = Math.abs(sp.nz) > 0.5 ? STREET_NAMES_Z[j] : STREET_NAMES_X[i];
    return nm || districtName(sp.x, sp.z) || 'Cobalt Bay';
  },
  // further along the sidewalk, the way away from you: a chain of goto targets round the corners
  awayDir(S) { const b = S.sp.b, P = Player; ringPos(b, S.sp.s + 15, _rp); const a = d2(_rp.x, _rp.z, P.x, P.z); ringPos(b, S.sp.s - 15, _rp); return a > d2(_rp.x, _rp.z, P.x, P.z) ? 1 : -1; },
  ringRoute(b, s0, dir, dist, then) {
    let s = s0, left = dist, head = null, tail = null;
    while (left > 0.5) {
      const side = this.ringSide(b, ((s % b.per) + b.per) % b.per), base = s - (((s % b.per) + b.per) % b.per);
      const end = dir > 0 ? base + side[1] : base + side[0] - 0.001, step = Math.min(left, Math.max(0.5, Math.abs(end - s)));
      s += dir * step; left -= step;
      ringPos(b, s, _rp);
      const t = { x: _rp.x, z: _rp.z };
      if (!head) head = t; else tail.next = t;
      tail = t;
    }
    if (tail) tail.then = then || 'stand';
    return head;
  },
  ringPt(b, s) { ringPos(b, s, _rp); return { x: _rp.x, z: _rp.z, h: _rp.h }; },
  // ---------- the players in it ----------
  actor(S, x, z, look, h, state, props) {
    const p = Peds.spawnAt(x, z, { look, tag: 'odd', noMind: true, state: state || 'stand', h });
    // (a heading to dance or stand facing from the first frame: the 'party' state reads partyH)
    p.timer = 1e9; p.standH = p.partyH = h; p.maxHp = p.hp = 80; p.oddProps = props || [];
    if (Traffic.visible(x, z, 0.3)) p.fadeIn();
    S.peds.push(p);
    return p;
  },
  // the little crowd: a few stop to film it, some watch; they come along the sidewalk to a spot with a view
  crowd(S, n, rmin, rmax, o = {}) {
    const sp = S.sp, fx = o.fx !== undefined ? o.fx : S.at.x, fz = o.fz !== undefined ? o.fz : S.at.z;
    const spots = [];
    for (let k = 0; k < 60 && spots.length < n; k++) {
      const far = !o.nearOnly && Math.random() < 0.3, sg = Math.random() < 0.5 ? 1 : -1;
      const b = far ? blockAt(2 * this.roadC(sp).x - sp.x, 2 * this.roadC(sp).z - sp.z) : sp.b;
      if (!b) continue;
      const s0 = far ? ringProject(b, 2 * this.roadC(sp).x - sp.x, 2 * this.roadC(sp).z - sp.z) : sp.s;
      const s = s0 + sg * rand(rmin * 0.6, rmax);
      ringPos(b, s, _rp);
      // (to one side of the sidewalk where someone's riding or walking up and down it)
      const onTrack = o.track && b === o.track[0] && s >= o.track[1] - 3 && s <= o.track[2] + 3;
      const lat = onTrack ? (Math.random() < 0.5 ? 1 : -1) * rand(1.45, 1.85) : rand(-0.6, 1.4), nx = Math.cos(_rp.h), nz = -Math.sin(_rp.h), x = _rp.x + nx * lat, z = _rp.z + nz * lat, d = Math.hypot(x - fx, z - fz);
      if (d < rmin || d > rmax || !landAt(x, z) || onRoad(x, z) || !pointFree(x, z, 0.45) || !lineOfSight(x, z, fx, fz)) continue;
      if (spots.some(q => d2(q.x, q.z, x, z) < 1.3 * 1.3) || d2(x, z, Player.x, Player.z) < 2.5 * 2.5) continue;
      // (they come from further along, away from it)
      const s1 = s + sg * rand(2.5, 4.5);
      ringPos(b, s1, _rp);
      spots.push({ x, z, sx: _rp.x + nx * lat * 0.5, sz: _rp.z + nz * lat * 0.5 });
    }
    spots.forEach((q, i) => {
      const p = Peds.spawnAt(q.sx, q.sz, { look: { wealth: wealthAt(q.x, q.z), phone: true }, noMind: true, state: 'goto', h: Math.atan2(q.x - q.sx, q.z - q.sz) });
      p.target = { x: q.x, z: q.z, then: 'stand' }; p.timer = 1e9; p.standH = Math.atan2(fx - q.x, fz - q.z);
      p.oddFilm = i < Math.ceil(n * 0.6) || Math.random() < 0.3;
      if (Traffic.visible(q.sx, q.sz, 0.3)) p.fadeIn();
      S.crowd.push(p);
    });
    return spots.length;
  },
  crowdTick(S, dt) {
    for (const p of S.crowd) {
      if (p.removed || p.dead || p.rag) continue;
      // (held up getting there: they film it from where they are)
      if (S.st === 'on' && p.state === 'goto' && S.t > 8 && p.target && !p.target.next && d2(p.x, p.z, p.target.x, p.target.z) < 5 * 5) p.state = 'stand';
      if (S.st === 'on' && p.state === 'stand') { p.state = p.oddFilm ? 'film' : 'watch'; p.filmAt = S.at; p.timer = 1e9; }
    }
    if (S.st !== 'on' || (S.remT -= dt) > 0) return;
    S.remT = rand(4, 7);
    const L = S.crowd.filter(p => !p.removed && !p.dead && (p.state === 'film' || p.state === 'watch'));
    if (L.length) Brain.bark(pick(L), pick(Math.random() < 0.65 && ODD_SAY[S.kind] ? ODD_SAY[S.kind] : ODD_SAY.crowd), 2.4, 'calm');
  },
  // the city's drivers stop for it: anyone with it ahead of them, close by
  hold(x, z, r, lat) {
    let first = null, fd = 1e9;
    for (const v of Vehicles.list) {
      if (!v.ai || v.isPlayer || v.dead || v.removed || v.missionCar || v.policeUnit || v.driver !== 'npc') continue;
      const dx = x - v.x, dz = z - v.z, d = Math.hypot(dx, dz);
      if (d > r) continue;
      const fx = Math.sin(v.h), fz = Math.cos(v.h), ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
      if (ahead < -1 || side > lat) continue;
      v.ai.hold = Math.max(v.ai.hold || 0, 0.7);
      if (d < fd) { fd = d; first = v; }
    }
    return first;
  },
  // ---------- each frame ----------
  tick(S, dt) {
    S.t += dt;
    const P = Player, px = P.vehicle ? P.vehicle.x : P.x, pz = P.vehicle ? P.vehicle.z : P.z;
    // you've gone: it all goes
    if (d2(px, pz, S.at.x, S.at.z) > ODD.gone * ODD.gone) { this.clear(); return; }
    // something bigger: a mission, a job, the police: it breaks up
    if (S.st === 'on' && (Missions.active || Missions.job || Police.heatLevel > 0 || Game.over || (typeof Paps !== 'undefined' && Paps.job))) this.end(true);
    // one of them knocked down: the show's over
    if (S.st === 'on' && S.peds.some(p => p.removed || p.dead || p.rag)) this.end(true);
    if (S.st === 'on' && S.t > S.dur && !S.ownEnd) this.end(false);
    try { this[S.kind + 'Tick'](S, dt); } catch (e) { console.error('oddity', S.kind, e); this.clear(); return; }
    if (!this.S) return;
    this.crowdTick(S, dt);
    // somebody's posted it
    if (S.st === 'on' && (S.feedT -= dt) <= 0 && !S.fed) {
      S.fed = true;
      const w = ODD_WHAT[S.kind](S.where), by = Feed.handle(), text = `${w.charAt(0).toUpperCase() + w.slice(1)}. ${pick(['Not making this up', 'Only in Cobalt Bay', 'I can\'t with this city', 'You had to be there'])}`;
      Feed.post({ by, text, clip: true, target: randi(300, 1400) });
      Feed.ping(by, text);
    }
    if (S.st === 'end') { S.endT += dt; this.tidy(S); }
  },
  // over: they go on their way (abort: in a hurry)
  end(abort) {
    const S = this.S; if (!S || S.st === 'end') return;
    S.st = 'end'; S.endT = 0; S.abort = !!abort;
    // the crowd drifts off
    for (const p of S.crowd) {
      if (p.removed || p.dead) continue;
      if ((p.state === 'film' || p.state === 'watch') && p.filmAt === S.at) p.timer = rand(0.5, abort ? 1.5 : 6);
      else if (p.state === 'goto' && p.target) p.target.then = 'walk';
      else if (p.state === 'stand') { p.state = 'idle'; p.timer = rand(0.5, 3); }
    }
    try { this[S.kind + 'End'](S, abort); } catch (e) { console.error('oddity', S.kind, e); }
  },
  // somewhere you can't see it from
  hidden(x, y, z) {
    const C = camera.position;
    return d2(x, z, C.x, C.z) > 75 * 75 || !Traffic.visible(x, z, 0.3) || raycastStatic(C.x, C.y, C.z, x, y, z) < 0.97;
  },
  // after it's over: everyone with something of theirs to take away goes once you're not looking (or not long after)
  tidy(S) {
    const late = S.endT > (S.abort ? 12 : ODD.tidy);
    for (const p of S.peds) {
      if (p.removed || p.oddReleased) continue;
      if (S.endT > 1.5 && (late || this.hidden(p.x, p.y + 1.2, p.z))) this.dropPed(p);
    }
    for (const o of S.objs) {
      if (!o.parent || o.userData.owner) continue;
      if (S.endT > 1.5 && (late || this.hidden(o.position.x, o.position.y + 0.5, o.position.z))) this.dropObj(o);
    }
    if (this.gator === S.g && S.g && S.endT > 1.5 && S.gst !== 'lie' && (late || this.hidden(S.g.x, S.g.y + 0.3, S.g.z))) this.gator = null;
    const left = S.peds.some(p => !p.removed && !p.oddReleased) || S.objs.some(o => o.parent && !o.userData.owner) || (S.g && this.gator === S.g);
    if (!left) this.clear();
  },
  dropPed(p) { for (const o of p.oddProps || []) this.dropObj(o); p.oddProps = []; if (!p.removed) p.remove(); },
  dropObj(o) { if (o.parent) o.parent.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); },
  // a performer let go into the city: just someone walking down the street now
  release(p) { if (!p || p.removed) return; p.tag = null; p.oddReleased = true; p.busyGest = 0; p.dancer = false; if (!p.rag && !p.dead) { p.attachToRing(); if (p.state === 'idle') p.timer = rand(0.5, 2); } },
  // gone: whatever's left, at once
  clear() { const S = this.S; this.S = null; if (S) this.clearS(S); },
  clearS(S) {
    for (const p of S.peds) if (!p.removed && !p.oddReleased) this.dropPed(p);
    for (const o of S.objs) this.dropObj(o);
    for (const d of S.disp) d.dispose();
    if (S.leash) { S.leash.parent && S.leash.parent.remove(S.leash); S.leash.geometry.dispose(); }
    if (S.g && this.gator === S.g) this.gator = null;
    for (const p of S.crowd) {
      if (p.removed || p.dead) continue;
      if (p.filmAt === S.at && (p.state === 'film' || p.state === 'watch') && p.timer > 6) p.timer = rand(0.5, 4);
      else if (p.state === 'goto' && p.target) p.target.then = 'walk';
      else if (p.state === 'stand') { p.state = 'idle'; p.timer = rand(0.5, 3); }
    }
  },
  // ---------- the props ----------
  add(S, obj, owner) { obj.userData.owner = owner || null; scene.add(obj); S.objs.push(obj); if (owner) owner.oddProps.push(obj); obj.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return obj; },
  mesh(geo, col, x, y, z, parent, rx = 0, ry = 0, rz = 0, mo) { const m = new THREE.Mesh(geo, typeof col === 'string' ? oddMat(col, mo) : col); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; },
  // a painted sign: lines of text on a board (its own texture, let go with the scene)
  signMat(S, w, h, bg, lines) {
    const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w);
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.strokeRect(5, 5, c.width - 10, c.height - 10);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = lines.length;
    lines.forEach((L, i) => { g.fillStyle = L[2] || '#141414'; g.font = `${L[1] || 800} ${L[0]}px "Barlow Semi Condensed", Arial, sans-serif`; g.fillText(L[3], c.width / 2, c.height * (i + 0.75) / (n + 0.5)); });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
    S.disp.push(tex, m);
    return m;
  },
  // a part carried on someone's body: placed in the frame of their chest (Rig.w[1]) every frame
  onChest(obj, p) { obj.matrixAutoUpdate = false; obj.userData.chest = p; },
  follow(S) {
    for (const o of S.objs) {
      const p = o.userData.chest;
      if (!p || !o.parent || p.removed) continue;
      o.matrix.copy(p.rig.w[1]); o.matrixWorldNeedsUpdate = true;
    }
  },
  // ============================================================
  // the gator
  // ============================================================
  gatorStart(S) {
    if (!Gators.parts) return false;
    const sp = S.sp, far = this.across(sp), c = this.roadC(sp);
    if (!far || !onRoad(c.x, c.z)) return false;
    const C = camera.position;
    if (raycastStatic(C.x, C.y, C.z, c.x, groundHeight(c.x, c.z) + 0.4, c.z) < 0.97) return false;
    const L = rand(2.4, 3.2);
    S.g = { x: far.x, z: far.z, y: groundHeight(far.x, far.z), h: Math.atan2(c.x - far.x, c.z - far.z), L, sc: L / GATOR.Lref, state: 'odd', t: 0, sub: 0, jaw: 0, jawW: 0, gape: false, ph: rand(0, TAU), walk: 0, speed: 0, tuck: 0, curl: rand(-0.4, 0.4), headY: 0, wantH: 0, pitch: 0, roll: 0, dead: false, hp: 200 };
    S.gst = 'in'; S.home = far; S.lie = { x: c.x, z: c.z }; S.ownEnd = false;
    S.at.x = S.g.x; S.at.z = S.g.z;
    this.gator = S.g;
    S.honkT = rand(3, 6);
    // (well back from it: the near sidewalk only)
    this.crowd(S, randi(4, 6), 11, 19, { fx: c.x, fz: c.z, nearOnly: true });
    return true;
  },
  gatorTick(S, dt) {
    const g = S.g, P = Player, pv = P.vehicle;
    if (!g || this.gator !== g) return;
    g.t += dt;
    let tx = g.x, tz = g.z, want = 0;
    if (S.gst === 'in') { tx = S.lie.x; tz = S.lie.z; want = 0.75; if (d2(g.x, g.z, tx, tz) < 0.5 * 0.5) { S.gst = 'lie'; g.wantH = g.h + rand(-0.6, 0.6); } }
    else if (S.gst === 'lie') {
      // lying out on the warm asphalt, the jaws open now and then to cool off
      if (Math.random() < dt * 0.08) g.gape = !g.gape;
      g.jawW = g.gape ? 0.55 : 0; g.headY = Math.sin(g.t * 0.3) * 0.15;
      if (S.st === 'end') S.gst = 'home';
    } else if (S.gst === 'home') { tx = S.home.x; tz = S.home.z; want = S.abort || S.hurry ? 2.2 : 0.9; if (d2(g.x, g.z, tx, tz) < 0.8 * 0.8) { S.gst = 'away'; const b = blockAt(S.home.x, S.home.z); S.awayB = b; S.awayS = b ? ringProject(b, S.home.x, S.home.z) : 0; S.awayDir = -this.awayDir(S); } }
    else if (S.gst === 'away') {
      // off down the far sidewalk and back to whatever canal it came out of
      want = S.abort || S.hurry ? 2.2 : 1.0;
      if (S.awayB) { S.awayS += S.awayDir * want * dt * 1.1; ringPos(S.awayB, S.awayS + S.awayDir * 3, _rp); tx = _rp.x; tz = _rp.z; }
    }
    // you, right up to it on foot: a hiss, and then a snap
    const dP = Math.hypot(P.x - g.x, P.z - g.z);
    if (!pv && dP < 3.4 && !P.rag) {
      if (S.hiss === undefined) { S.hiss = 0; Audio.hiss && Audio.hiss(g.x, g.z); }
      S.hiss += dt; g.jawW = 1; want = 0; g.wantH = Math.atan2(P.x - g.x, P.z - g.z); g.headY = 0;
      // (the snap: a lunge at you, the length of its head)
      if (S.hiss > 1.3 && dP < 3.0 && !S.bit) {
        S.bit = true; Audio.hit && Audio.hit(0.5, g.x, g.z); g.x += Math.sin(g.h) * 0.35; g.z += Math.cos(g.h) * 0.35;
        P.hurt(16, 'gator'); FX.shake = Math.max(FX.shake, 0.35);
        if (P.knock) P.knock(Math.sin(g.h) * 2.5, Math.cos(g.h) * 2.5, 1.2);
        HUD.toast('It bit you. Give the gator some room');
        S.hurry = true; if (S.st === 'on') this.end(false);
      }
    } else if (S.hiss !== undefined && dP > 5) { S.hiss = undefined; S.bit = false; }
    // a car nosing up to it: it's had enough
    if (pv && Math.hypot(pv.x - g.x, pv.z - g.z) < 5 && pv.speed > 1.5 && !S.hurry) { S.hurry = true; Audio.hiss && Audio.hiss(g.x, g.z); g.jawW = 1; if (S.st === 'on') this.end(false); }
    // move (as Gators.think does)
    if (want > 0 || S.gst === 'in') g.wantH = Math.atan2(tx - g.x, tz - g.z);
    g.h = wrapAngle(g.h + clamp(wrapAngle(g.wantH - g.h), -1.4 * dt, 1.4 * dt));
    g.speed = damp(g.speed, want, want > g.speed ? 3 : 2, dt);
    g.x += Math.sin(g.h) * g.speed * dt; g.z += Math.cos(g.h) * g.speed * dt;
    g.ph += dt * (0.8 + g.speed * 2.2);
    g.walk = damp(g.walk, g.speed > 0.15 ? 1 : 0, 4, dt);
    g.jaw = damp(g.jaw, g.jawW, g.jawW > g.jaw ? 9 : 4, dt);
    if (S.gst !== 'lie') g.jawW = 0;
    g.y = damp(g.y, groundHeight(g.x, g.z), 8, dt);
    S.at.x = g.x; S.at.z = g.z;
    // the traffic stops both ways; somebody leans on the horn now and then
    if (S.gst !== 'away') {
      const v = this.hold(g.x, g.z, 26, 6);
      if (v && (S.honkT -= dt) <= 0) { S.honkT = rand(5, 10); Audio.horn && Audio.horn(v.x, v.z, 0.5); }
    }
    // anyone who wanders into it jumps back
    for (const p of Peds.list) {
      if (p.removed || p.dead || p.rag || p.tag || p.state === 'flee' || d2(p.x, p.z, g.x, g.z) > 4 * 4) continue;
      p.state = 'flee'; p.timer = rand(2, 4); p.flee.x = g.x; p.flee.z = g.z; p.panic = true;
      if (Math.random() < 0.5) Brain.bark(p, pick(['WHOA! GATOR!', 'Nope. Nope. NOPE.', 'Is that a GATOR?!']), 2, 'alarm');
    }
  },
  gatorEnd(S) { if (S.gst === 'lie' || S.gst === 'in') S.gst = 'home'; },
  // ============================================================
  // the lawnmower man
  // ============================================================
  mowerStart(S) {
    const sp = S.sp, c = this.roadC(sp), dx = -sp.nz, dz = sp.nx, lane = 4.7;
    // the curb lane on this side of the street (the way the traffic in it goes)
    const lx = c.x - sp.nx * lane, lz = c.z - sp.nz * lane;
    let back = 0, fwd = 0;
    while (back < 34 && onRoad(lx - dx * (back + 2), lz - dz * (back + 2))) back += 2;
    while (fwd < 100 && onRoad(lx + dx * (fwd + 2), lz + dz * (fwd + 2))) fwd += 2;
    fwd -= 8;
    // (he putters in from a way off, not out of thin air beside you)
    const Pl = Player, qx = Pl.vehicle ? Pl.vehicle.x : Pl.x, qz = Pl.vehicle ? Pl.vehicle.z : Pl.z;
    while (back > 6 && d2(lx - dx * back, lz - dz * back, qx, qz) < 18 * 18) back -= 2;
    if (back + fwd < 55 || back < 6 || d2(lx - dx * back, lz - dz * back, qx, qz) < 18 * 18) return false;
    const C = camera.position;
    if (raycastStatic(C.x, C.y, C.z, lx, groundHeight(lx, lz) + 1, lz) < 0.97) return false;
    S.path = { ax: lx - dx * back, az: lz - dz * back, dx, dz, len: back + fwd }; S.u = 0; S.ownEnd = true; S.dur = 999;
    S.mh = Math.atan2(dx, dz);
    const p = S.rider = this.actor(S, S.path.ax, S.path.az, ODD_LOOKS.mower(), S.mh, 'sky');
    // (his while he's on it: if he goes, it goes)
    const m = S.mower = this.add(S, this.mowerMesh(), p);
    p.anim.over = mkPose(Object.assign({}, POSES.seat, { aFl0: -0.85, aFl1: -0.85, eFl0: -0.9, eFl1: -0.9, aAb0: 0.3, aAb1: 0.3, aYw0: 0.5, aYw1: 0.5, lAb0: 0.18, lAb1: 0.18 }));
    p.anim.overW = 1; p.keepOver = true;
    this.mowerPlace(S);
    m.position.set(S.mx, groundHeight(S.mx, S.mz), S.mz); m.rotation.y = S.mh;
    S.at.x = S.mx; S.at.z = S.mz;
    this.crowd(S, randi(4, 5), 6, 16, { fx: lx, fz: lz });
    S.honkT = rand(4, 7);
    return true;
  },
  mowerPlace(S) {
    const Pp = S.path, u = Math.min(S.u, Pp.len), x = Pp.ax + Pp.dx * u, z = Pp.az + Pp.dz * u, p = S.rider;
    S.mx = x; S.mz = z;
    if (p && !p.removed && !p.oddReleased) { p.x = x - Pp.dx * 0.33; p.z = z - Pp.dz * 0.33; p.fixY = groundHeight(x, z) + 0.72; p.h = p.wantH = S.mh; if (S.t < 0.1) p.y = p.fixY; }
  },
  mowerTick(S, dt) {
    const m = S.mower, p = S.rider, Pp = S.path;
    if (!m.parent) return;
    // (the mower where its rider was posed this frame, then on for the next)
    const gy = groundHeight(S.mx, S.mz);
    m.position.set(S.mx, gy + Math.abs(Math.sin(S.t * 31)) * 0.008, S.mz); m.rotation.y = S.mh;
    if (S.mst !== 'parked') {
      const sp = S.abort ? 3.2 : 2.4;
      S.u += sp * dt;
      for (const w of m.userData.wheels) w.g.rotation.x += sp * dt / w.r;
      if (m.userData.blade) m.userData.blade.rotation.y += dt * 40;
      this.mowerPlace(S);
      // the traffic stuck behind him (and anyone crossing in front)
      const v = this.hold(S.mx, S.mz, 20, 2.4);
      if (v && (S.honkT -= dt) <= 0) { S.honkT = rand(6, 11); Audio.horn && Audio.horn(v.x, v.z, 0.35); }
      if (p && !p.removed && (S.sayT -= dt) <= 0) { S.sayT = rand(7, 11); Brain.bark(p, pick(ODD_SAY.mowerMan), 2.4, 'calm'); }
      // the end of the street: he leaves it at the curb and walks off
      if (S.u >= Pp.len) {
        S.mst = 'parked';
        if (p && !p.removed && !p.rag) {
          p.anim.overW = 0; p.keepOver = false; p.anim.over = null;
          m.userData.owner = null; p.oddProps = [];
          const sx = S.mx - S.sp.nx * 4.4, sz = S.mz - S.sp.nz * 4.4;
          p.x = S.mx - S.sp.nx * 0.9; p.z = S.mz - S.sp.nz * 0.9; p.y = groundHeight(p.x, p.z);
          this.release(p); p.state = 'goto'; p.target = { x: sx, z: sz, then: 'walk' };
          Brain.bark(p, 'Same time tomorrow!', 2.2, 'calm');
        }
        if (S.st === 'on') this.end(false);
      }
    }
    S.at.x = S.mx; S.at.z = S.mz;
  },
  mowerEnd() {},
  mowerMesh() {
    const g = new THREE.Group(), M = (geo, col, x, y, z, par, rx, ry, rz, mo) => this.mesh(geo, col, x, y, z, par || g, rx, ry, rz, mo);
    const green = '#c4301f', dark = '#7a1a12', yel = '#ece4d0', blk = '#1a1a1c', grey = '#4a4e54';
    M(new THREE.BoxGeometry(1.0, 0.1, 0.66), grey, 0, 0.2, 0.02);                     // the cutting deck
    M(new THREE.BoxGeometry(1.04, 0.05, 0.06), yel, 0, 0.27, 0.36);
    const blade = new THREE.Group(); blade.position.set(0, 0.16, 0.02); g.add(blade); M(new THREE.BoxGeometry(0.8, 0.01, 0.06), '#9aa0a8', 0, 0, 0, blade);
    M(new THREE.BoxGeometry(0.6, 0.32, 0.6), green, 0, 0.5, 0.5);                      // the hood
    M(new THREE.BoxGeometry(0.58, 0.08, 0.52), green, 0, 0.69, 0.44, null, -0.12);
    M(new THREE.BoxGeometry(0.5, 0.2, 0.02), '#18241a', 0, 0.48, 0.81);                // the grille
    for (const s of [-1, 1]) M(new THREE.BoxGeometry(0.1, 0.06, 0.02), '#fff6d0', s * 0.17, 0.62, 0.81, null, 0, 0, 0, { emissive: '#fff2c0', emissiveIntensity: 0.5 });
    M(new THREE.BoxGeometry(0.94, 0.12, 0.8), green, 0, 0.55, -0.32);                  // the rear body and the fenders
    M(new THREE.BoxGeometry(0.96, 0.03, 0.82), dark, 0, 0.62, -0.32);
    M(new THREE.BoxGeometry(0.8, 0.04, 0.34), blk, 0, 0.33, 0.06);                     // the footboards
    M(new THREE.BoxGeometry(0.46, 0.08, 0.38), blk, 0, 0.67, -0.36);                   // the seat
    M(new THREE.BoxGeometry(0.46, 0.34, 0.07), blk, 0, 0.88, -0.57, null, 0.18);
    M(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), grey, 0, 0.83, 0.16, null, -0.45);  // the column and the wheel
    M(new THREE.TorusGeometry(0.15, 0.022, 6, 18), blk, 0, 1.02, 0.08, null, -1.0);
    M(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), '#2a2a2a', 0.2, 0.84, 0.66);    // the exhaust
    const wheels = [];
    for (const [x, y, z, r, w] of [[0.52, 0.3, -0.38, 0.3, 0.2], [-0.52, 0.3, -0.38, 0.3, 0.2], [0.36, 0.17, 0.62, 0.17, 0.12], [-0.36, 0.17, 0.62, 0.17, 0.12]]) {
      const wg = new THREE.Group(); wg.position.set(x, y, z); g.add(wg);
      M(new THREE.CylinderGeometry(r, r, w, 16), blk, 0, 0, 0, wg, 0, 0, Math.PI / 2);
      M(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.01, 10), yel, 0, 0, 0, wg, 0, 0, Math.PI / 2);
      M(new THREE.BoxGeometry(w + 0.02, r * 0.9, 0.04), '#b8b0a0', 0, 0, 0, wg);
      wheels.push({ g: wg, r });
    }
    g.userData.wheels = wheels; g.userData.blade = blade;
    return g;
  },
  // ============================================================
  // Sunny the orange
  // ============================================================
  mascotStart(S) {
    const sp = S.sp, x = sp.x + sp.nx * 1.1, z = sp.z + sp.nz * 1.1, face = Math.atan2(sp.nx, sp.nz);
    if (!pointFree(x, z, 0.5)) return false;
    S.face = face;
    const p = S.m = this.actor(S, x, z, ODD_LOOKS.mascot(), face, 'party');
    p.dancer = true; p.partyH = face; p.anim.danceStyle = 0;
    this.onChest(this.add(S, this.costume(p), p), p);
    S.gloves = [0, 1].map(() => this.add(S, (() => { const gl = new THREE.Group(); this.mesh(new THREE.SphereGeometry(0.075, 10, 8), '#f6f4ee', 0, 0, 0, gl); return gl; })(), p));
    // the sign on the sidewalk beside him
    const ax = -sp.nz, az = sp.nx, sx = x + ax * 1.7 - sp.nx * 0.3, sz = z + az * 1.7 - sp.nz * 0.3;
    if (pointFree(sx, sz, 0.4)) {
      const sg = new THREE.Group(), mt = this.signMat(S, 0.62, 0.9, '#ffb13a', [[44, 900, '#c8401a', 'SUNNY'], [44, 900, '#c8401a', 'SQUEEZE'], [26, 700, '#1d4a1d', 'FRESH JUICE'], [26, 800, '#141414', 'GRAND OPENING →']]);
      for (const s of [-1, 1]) this.mesh(new THREE.BoxGeometry(0.62, 0.9, 0.025), [oddMat('#f2efe6'), oddMat('#f2efe6'), oddMat('#f2efe6'), oddMat('#f2efe6'), mt, mt], 0, 0.44, s * 0.17, sg, s * -0.2);
      sg.position.set(sx, groundHeight(sx, sz), sz); sg.rotation.y = face;
      this.add(S, sg);
    }
    S.at.x = x; S.at.z = z;
    this.crowd(S, randi(4, 6), 6, 14);
    return true;
  },
  // the foam suit: a big orange with a face, a leaf on top; worn over the body, the arms and legs out of it
  costume(p) {
    const g = new THREE.Group(), r = p.rig, y0 = -0.3, y1 = r.nY + 0.34, cy = (y0 + y1) / 2, ry = (y1 - y0) / 2, rx = Math.max(r.shX + 0.2, ry * 0.86), rz = ry * 0.82;
    const body = this.mesh(new THREE.SphereGeometry(1, 28, 20), '#f28a1a', 0, cy, 0.03, g, 0, 0, 0, { roughness: 0.92 }); body.scale.set(rx, ry, rz);
    // (a dimpled peel: a slightly darker band round the middle)
    const band = this.mesh(new THREE.SphereGeometry(1, 28, 6, 0, TAU, Math.PI * 0.46, Math.PI * 0.08), '#e47a12', 0, cy, 0.03, g, 0, 0, 0, { roughness: 0.95 }); band.scale.set(rx * 1.005, ry * 1.005, rz * 1.005);
    const leaf = this.mesh(new THREE.SphereGeometry(1, 12, 8), '#3f9a3a', 0.08, y1 + 0.02, 0, g, 0, 0.5, 0.35); leaf.scale.set(0.2, 0.035, 0.09);
    this.mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.09, 6), '#5a3d24', 0, y1 + 0.02, 0, g);
    // the face on the front of it
    const surf = (x, y) => rz * Math.sqrt(Math.max(0.02, 1 - (x / rx) ** 2 - ((y - cy) / ry) ** 2)) + 0.03;
    for (const s of [-1, 1]) {
      const ex = s * rx * 0.3, ey = cy + ry * 0.32, ez = surf(ex, ey);
      const eye = this.mesh(new THREE.SphereGeometry(1, 14, 10), '#fbfaf5', ex, ey, ez - 0.02, g, 0, 0, 0, { roughness: 0.4 }); eye.scale.set(0.1, 0.13, 0.05);
      this.mesh(new THREE.SphereGeometry(0.05, 10, 8), '#141414', ex + s * -0.015, ey - 0.02, ez + 0.025, g, 0, 0, 0, { roughness: 0.3 });
      const ck = this.mesh(new THREE.SphereGeometry(1, 10, 8), '#f06a5a', s * rx * 0.55, cy + ry * 0.02, surf(s * rx * 0.55, cy + ry * 0.02) - 0.03, g); ck.scale.set(0.08, 0.05, 0.03);
    }
    const sy = cy - ry * 0.02;
    this.mesh(new THREE.TorusGeometry(rx * 0.32, 0.028, 6, 18, Math.PI), '#7a1a10', 0, sy + 0.02, surf(0, sy) - 0.01, g, 0, 0, Math.PI);
    return g;
  },
  mascotTick(S, dt) {
    const p = S.m;
    this.follow(S);
    if (p && !p.removed) {
      const J = p.rig;
      S.gloves.forEach((gl, i) => { if (gl.parent) gl.position.copy(J.fist[1 - i]); });
      if (S.st === 'on' && !p.rag) {
        p.state = 'party'; p.dancer = true;
        p.partyH = S.face + Math.sin(S.t * 0.45) * 1.25;
        p.anim.danceStyle = Math.floor(S.t / 7) % 3;
        if ((S.sayT -= dt) <= 0) { S.sayT = rand(6, 10); Brain.bark(p, pick(ODD_SAY.mascotSay), 2.2, 'calm'); }
      }
    }
  },
  mascotEnd(S, abort) {
    const p = S.m; if (!p || p.removed || p.rag) return;
    p.dancer = false; p.state = 'goto'; p.speed = abort ? 3 : 1.1;
    if (!abort) Brain.bark(p, '(muffled) Stay juicy!', 2.2, 'calm');
    p.target = this.ringRoute(S.sp.b, S.sp.s, this.awayDir(S), 60, 'stand');
  },
  // ============================================================
  // the street preacher
  // ============================================================
  preacherStart(S) {
    const sp = S.sp, x = sp.x + sp.nx * 0.5, z = sp.z + sp.nz * 0.5, face = Math.atan2(sp.nx, sp.nz);
    const p = S.m = this.actor(S, x, z, ODD_LOOKS.preacher(), face, 'stand');
    p.busyGest = 1; S.face = face;
    this.onChest(this.add(S, this.board(S, p), p), p);
    S.at.x = x; S.at.z = z; S.sayT = 0.8;
    this.crowd(S, randi(4, 5), 5, 13);
    return true;
  },
  // the sandwich board, front and back, on straps over the shoulders
  board(S, p) {
    const g = new THREE.Group(), r = p.rig, cy = r.shY - 0.34, w = 0.58, h = 0.76, white = oddMat('#f4f1e8');
    const front = this.signMat(S, w, h, '#f4f1e8', [[46, 900, '#141414', 'THE END'], [46, 900, '#141414', 'IS NEAR'], [30, 700, '#b8231a', '(ish)']]);
    const back = this.signMat(S, w, h, '#f4f1e8', [[34, 900, '#b8231a', 'RETURN'], [34, 900, '#141414', 'YOUR'], [34, 900, '#141414', 'SHOPPING'], [34, 900, '#141414', 'CARTS']]);
    this.mesh(new THREE.BoxGeometry(w, h, 0.016), [white, white, white, white, front, white], 0, cy, 0.19, g, -0.04);
    this.mesh(new THREE.BoxGeometry(w, h, 0.016), [white, white, white, white, white, back], 0, cy, -0.17, g, 0.04);
    for (const s of [-1, 1]) this.mesh(new THREE.BoxGeometry(0.035, 0.012, 0.38), '#3a2a20', s * 0.15, r.shY + 0.06, 0.01, g);
    return g;
  },
  preacherTick(S, dt) {
    const p = S.m;
    this.follow(S);
    if (!p || p.removed || p.rag || S.st !== 'on') return;
    p.state = 'stand';
    // preaching at whoever's nearest: you, mostly
    const C = camera.position, toC = Math.atan2(C.x - p.x, C.z - p.z);
    p.standH = Math.sin(S.t * 0.25) > -0.2 ? toC + Math.sin(S.t * 0.7) * 0.3 : S.face;
    if ((S.sayT -= dt) <= 0) { S.sayT = rand(3.2, 4.6); Brain.bark(p, pick(ODD_SAY.preach), 2.8, 'alarm'); p.anim.jolt(-1.5, rand(-1.5, 1.5), 0, 2.2, 0, 0); }
  },
  preacherEnd(S, abort) {
    const p = S.m; if (!p || p.removed || p.rag) return;
    if (!abort) Brain.bark(p, pick(ODD_SAY.preachEnd), 2.8, 'alarm');
    p.busyGest = 0; p.state = 'goto'; p.speed = abort ? 3 : 1.05;
    p.target = this.ringRoute(S.sp.b, S.sp.s, this.awayDir(S), 60, 'stand');
  },
  // ============================================================
  // the man and his pig
  // ============================================================
  pigStart(S) {
    const sp = S.sp, side = sp.side, sA = Math.max(side[0] + 5, sp.s - 15), sB = Math.min(side[1] - 5, sp.s + 15);
    if (sB - sA < 14) return false;
    const st = this.ringPt(sp.b, sp.s + 4);
    const p = S.m = this.actor(S, st.x, st.z, ODD_LOOKS.pig(), st.h + Math.PI, 'stand');
    p.speed = 0.8; S.sA = sA; S.sB = sB; S.dirP = -1; S.walkT = 0; S.stopT = 1.5;
    const pig = S.pig = { g: this.add(S, this.pigMesh(), p), x: st.x - Math.sin(st.h) * 1.4, z: st.z - Math.cos(st.h) * 1.4, h: st.h + Math.PI, ph: 0, t: 0, sniff: 0 };
    pig.g.position.set(pig.x, groundHeight(pig.x, pig.z), pig.z);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
    S.leash = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xc8302a })); S.leash.frustumCulled = false; scene.add(S.leash); S.disp.push(S.leash.material);
    S.at.x = st.x; S.at.z = st.z;
    this.crowd(S, randi(4, 5), 5, 13, { track: [sp.b, sA, sB] });
    return true;
  },
  pigTick(S, dt) {
    const p = S.m, pig = S.pig;
    if (!pig.g.parent || !p || p.removed) { if (S.leash) S.leash.visible = false; return; }
    if (S.st === 'on' && !p.rag) {
      // up and down the block, stopping whenever the pig wants a sniff
      if (p.state === 'stand') {
        if ((S.stopT -= dt) <= 0) {
          const to = S.dirP > 0 ? S.sB : S.sA, cur = ringProject(S.sp.b, p.x, p.z);
          const nx = Math.abs(to - cur) < 3 ? (S.dirP = -S.dirP, S.dirP > 0 ? S.sB : S.sA) : cur + S.dirP * Math.min(Math.abs(to - cur), rand(6, 12));
          const q = this.ringPt(S.sp.b, nx); p.state = 'goto'; p.target = { x: q.x, z: q.z, then: 'stand' };
        }
      } else if (p.state === 'goto' && p.target && !p.target.next) S.stopT = rand(2.5, 5);
      if (p.state === 'stand') p.standH = Math.atan2(pig.x - p.x, pig.z - p.z);
      if ((S.sayT -= dt) <= 0) { S.sayT = rand(6, 10); Brain.bark(p, pick(ODD_SAY.pigMan), 2.6, 'calm'); }
    }
    // the pig: trotting along behind, nose down when he stops
    const moving = p.state === 'goto' || p.state === 'walk' || p.state === 'flee';
    const fx = Math.sin(p.h), fz = Math.cos(p.h), rx = -Math.cos(p.h), rz = Math.sin(p.h);
    const tx = p.x + (moving ? fx * 1.3 : fx * 0.9) + rx * 0.4, tz = p.z + (moving ? fz * 1.3 : fz * 0.9) + rz * 0.4;
    this.pigStep(pig, dt, tx, tz, moving ? p.speed || 1 : 0);
    S.at.x = (p.x + pig.x) / 2; S.at.z = (p.z + pig.z) / 2;
    // the lead: hand to collar
    const J = p.rig.pts, hi = J_WRR * 3, s = pig.g.scale.x, cy = groundHeight(pig.x, pig.z) + 0.42 * s;
    const arr = S.leash.geometry.attributes.position.array;
    arr[0] = J[hi]; arr[1] = J[hi + 1]; arr[2] = J[hi + 2];
    arr[3] = pig.x + Math.sin(pig.h) * 0.22 * s; arr[4] = cy; arr[5] = pig.z + Math.cos(pig.h) * 0.22 * s;
    S.leash.geometry.attributes.position.needsUpdate = true; S.leash.visible = true;
  },
  pigStep(pig, dt, tx, tz, walkSp) {
    const dx = tx - pig.x, dz = tz - pig.z, d = Math.hypot(dx, dz), U = pig.g.userData;
    pig.t += dt; pig.sniff -= dt;
    if (pig.sniff < -rand(5, 10)) pig.sniff = rand(1.5, 3);
    let sp = 0;
    if (d > 0.05) { sp = Math.min(d * 2.5, walkSp * 1.5 + 0.35); if (pig.sniff > 0 && d < 1.8) sp *= 0.15; const k = Math.min(1, sp * dt / d); pig.x += dx * k; pig.z += dz * k; if (d > 0.15) pig.h = dampAngle(pig.h, Math.atan2(dx, dz), 6, dt); }
    pig.ph += dt * (sp / 0.42) * TAU;
    const amp = smooth01(sp / 0.3) * 0.5;
    U.legs.forEach((L, i) => { L.rotation.x = Math.sin(pig.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * amp; });
    U.body.position.y = Math.abs(Math.sin(pig.ph)) * 0.02 * amp;
    U.head.rotation.x = (pig.sniff > 0 && sp < 0.5 ? 0.5 : 0) + Math.sin(pig.t * 0.8) * 0.06;
    U.tail.rotation.z = Math.sin(pig.t * 9) * 0.5;
    pig.g.position.set(pig.x, groundHeight(pig.x, pig.z), pig.z); pig.g.rotation.y = pig.h;
  },
  pigMesh() {
    const g = new THREE.Group(), body = new THREE.Group(), pink = '#f2a6b4', dk = '#d9839a';
    g.add(body); g.scale.setScalar(1.15);
    const M = (geo, col, x, y, z, par, rx, ry, rz, mo) => this.mesh(geo, col, x, y, z, par || body, rx, ry, rz, mo);
    M(new THREE.SphereGeometry(1, 18, 12), pink, 0, 0.36, 0, null, 0, 0, 0, { roughness: 0.75 }).scale.set(0.21, 0.19, 0.33);
    const head = new THREE.Group(); head.position.set(0, 0.42, 0.28); body.add(head);
    M(new THREE.SphereGeometry(1, 14, 10), pink, 0, 0, 0.06, head).scale.set(0.15, 0.14, 0.14);
    M(new THREE.CylinderGeometry(0.07, 0.075, 0.08, 14), dk, 0, -0.03, 0.2, head, Math.PI / 2);
    for (const s of [-1, 1]) {
      M(new THREE.SphereGeometry(0.014, 6, 5), '#5a2a32', s * 0.022, -0.03, 0.242, head);
      M(new THREE.SphereGeometry(0.019, 8, 6), '#141414', s * 0.07, 0.05, 0.15, head);
      M(new THREE.ConeGeometry(0.055, 0.1, 6), dk, s * 0.085, 0.12, 0.02, head, 0.7, 0, s * -0.45);
    }
    M(new THREE.TorusGeometry(0.135, 0.02, 6, 16), '#c8302a', 0, 0.4, 0.2, null);
    const tail = new THREE.Group(); tail.position.set(0, 0.42, -0.33); body.add(tail);
    M(new THREE.TorusGeometry(0.03, 0.009, 4, 10, Math.PI * 1.6), dk, 0, 0.02, -0.01, tail, 0, Math.PI / 2, 0);
    const legs = [];
    for (const [x, z] of [[0.1, 0.2], [-0.1, 0.2], [0.1, -0.2], [-0.1, -0.2]]) {
      const lg = new THREE.Group(); lg.position.set(x, 0.26, z); body.add(lg);
      M(new THREE.CylinderGeometry(0.045, 0.038, 0.24, 8), pink, 0, -0.12, 0, lg);
      M(new THREE.CylinderGeometry(0.039, 0.04, 0.03, 8), '#4a3a36', 0, -0.245, 0, lg);
      legs.push(lg);
    }
    g.userData = { legs, body, head, tail };
    return g;
  },
  pigEnd(S, abort) {
    const p = S.m; if (!p || p.removed || p.rag) return;
    if (!abort) Brain.bark(p, 'Come on, Pancake. Snack time.', 2.4, 'calm');
    p.state = 'goto'; p.speed = abort ? 2.2 : 0.95;
    p.target = this.ringRoute(S.sp.b, ringProject(S.sp.b, p.x, p.z), this.awayDir(S), 60, 'stand');
  },
  // ============================================================
  // the unicyclist
  // ============================================================
  uniStart(S) {
    const sp = S.sp, side = sp.side, sA = Math.max(side[0] + 4, sp.s - 20), sB = Math.min(side[1] - 4, sp.s + 20);
    if (sB - sA < 18) return false;
    S.sA = sA; S.sB = sB; S.us = sp.s + (Math.random() < 0.5 ? -8 : 8); S.udir = S.us < sp.s ? 1 : -1; S.wh = 0; S.uh = 0;
    const st = this.ringPt(sp.b, S.us);
    const p = S.m = this.actor(S, st.x, st.z, ODD_LOOKS.uni(), st.h, 'sky');
    S.pose = mkPose({ ground: 0, hipY: 0 });
    p.anim.over = S.pose; p.anim.overW = 1; p.keepOver = true;
    S.uni = this.add(S, this.uniMesh(), p);
    this.uniMove(S, 0);
    p.y = p.fixY; p.h = p.wantH = S.uh;
    S.at.x = sp.x; S.at.z = sp.z;
    this.crowd(S, randi(4, 5), 5, 14, { track: [sp.b, sA, sB] });
    return true;
  },
  uniMove(S, dt) {
    const p = S.m, sp = S.sp, v = S.abort ? 4 : 2.6;
    S.us += S.udir * v * dt;
    if (S.st === 'on') { if (S.us > S.sB) { S.us = S.sB; S.udir = -1; } else if (S.us < S.sA) { S.us = S.sA; S.udir = 1; } }
    const q = this.ringPt(sp.b, S.us), nx = Math.cos(q.h), nz = -Math.sin(q.h), lat = Math.sin(S.t * 1.6) * 0.65;
    const x = q.x + nx * lat, z = q.z + nz * lat, dl = Math.cos(S.t * 1.6) * 1.6 * 0.65;
    S.uh = q.h + (S.udir < 0 ? Math.PI - Math.atan2(dl, v) : Math.atan2(dl, v));
    S.wh += v * dt / 0.3;
    p.x = x; p.z = z; p.wantH = S.uh; p.fixY = groundHeight(x, z) + 0.93;
  },
  uniTick(S, dt) {
    const p = S.m, U = S.uni;
    if (!p || p.removed) return;
    // (the unicycle where he was posed this frame)
    if (U.parent) {
      U.position.set(p.x, groundHeight(p.x, p.z), p.z); U.rotation.set(0, p.h, Math.sin(S.t * 2.1) * 0.07);
      U.userData.wheel.rotation.x = S.wh; U.userData.crank.rotation.x = S.wh;
    }
    if (p.rag) return;
    // pedalling: each foot on its pedal (a two-bone reach), arms out for balance, a wobble
    const Pz = S.pose, Sc = p.rig.S, a = 0.44 * Sc, b = 0.42 * Sc;
    for (let i = 0; i < 2; i++) {
      const th = S.wh + (i ? Math.PI : 0), dz = -0.14 * Math.sin(th), dy = (0.3 - 0.14 * Math.cos(th)) - (0.93 - 0.03 * Sc);
      const D = clamp(Math.hypot(dz, dy), 0.2, a + b - 0.01), ph = Math.atan2(dz, -dy);
      const A = Math.acos(clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1)), Cc = Math.acos(clamp((a * a + b * b - D * D) / (2 * a * b), -1, 1));
      Pz['lFl' + i] = -(ph + A); Pz['kFl' + i] = Math.PI - Cc; Pz['fFl' + i] = 0.1; Pz['lAb' + i] = 0.06;
      Pz['aAb' + i] = 1.25 + Math.sin(S.t * 3.1 + i * 2) * 0.25; Pz['aFl' + i] = -0.15 + Math.sin(S.t * 2.3 + i) * 0.2; Pz['eFl' + i] = -0.3;
    }
    Pz.bodyRoll = Math.sin(S.t * 2.1) * 0.07; Pz.sX = 0.08; Pz.nX = -0.05; Pz.sZ = -Math.sin(S.t * 2.1) * 0.05;
    this.uniMove(S, dt);
    if (S.st === 'on' && (S.sayT -= dt) <= 0) { S.sayT = rand(5, 8); Brain.bark(p, pick(ODD_SAY.uniSay), 2.2, 'calm'); }
    S.at.x = p.x; S.at.z = p.z;
  },
  uniEnd(S) {
    // off round the corner, away from you
    S.udir = this.awayDir(S);
    S.us = clamp(S.us, S.sA, S.sB);
  },
  uniMesh() {
    const g = new THREE.Group(), M = (geo, col, x, y, z, par, rx, ry, rz, mo) => this.mesh(geo, col, x, y, z, par || g, rx, ry, rz, mo);
    const blk = '#141416', red = '#d8263a', alu = '#b8bcc2';
    const wheel = new THREE.Group(); wheel.position.set(0, 0.3, 0); g.add(wheel);
    M(new THREE.TorusGeometry(0.27, 0.035, 8, 28), blk, 0, 0, 0, wheel, 0, Math.PI / 2, 0, { roughness: 0.9 });
    M(new THREE.TorusGeometry(0.24, 0.012, 6, 28), alu, 0, 0, 0, wheel, 0, Math.PI / 2, 0, { metalness: 0.6, roughness: 0.35 });
    for (let k = 0; k < 8; k++) M(new THREE.BoxGeometry(0.006, 0.48, 0.006), alu, 0, 0, 0, wheel, k / 8 * Math.PI, 0, 0);
    M(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10), alu, 0, 0, 0, wheel, 0, 0, Math.PI / 2);
    const crank = new THREE.Group(); crank.position.set(0, 0.3, 0); g.add(crank);
    for (const s of [-1, 1]) {
      M(new THREE.BoxGeometry(0.02, 0.15, 0.03), alu, s * 0.075, s * -0.07, 0, crank);
      M(new THREE.BoxGeometry(0.1, 0.022, 0.06), blk, s * 0.12, s * -0.14, 0, crank);
    }
    for (const s of [-1, 1]) M(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 8), red, s * 0.05, 0.48, -0.005, null, 0, 0, s * 0.06);
    M(new THREE.BoxGeometry(0.14, 0.04, 0.05), red, 0, 0.66, -0.01);
    M(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 8), alu, 0, 0.77, -0.015);
    M(new THREE.BoxGeometry(0.13, 0.05, 0.28), blk, 0, 0.895, -0.02, null, 0, 0, 0, { roughness: 0.6 });
    g.userData.wheel = wheel; g.userData.crank = crank;
    return g;
  },
  // ============================================================
  // two neighbours across the street
  // ============================================================
  argueStart(S) {
    const sp = S.sp, far = this.across(sp);
    if (!far) return false;
    const C = camera.position;
    if (raycastStatic(C.x, C.y, C.z, far.x, groundHeight(far.x, far.z) + 1.4, far.z) < 0.97 || !lineOfSight(sp.x, sp.z, far.x, far.z)) return false;
    const ax = sp.x + sp.nx * 0.6, az = sp.z + sp.nz * 0.6, bx = far.x - sp.nx * 0.6, bz = far.z - sp.nz * 0.6;
    const A = S.a = this.actor(S, ax, az, ODD_LOOKS.argueA(), Math.atan2(bx - ax, bz - az), 'stand');
    const B = S.b = this.actor(S, bx, bz, ODD_LOOKS.argueB(), Math.atan2(ax - bx, az - bz), 'stand');
    A.busyGest = B.busyGest = 0.9;
    S.line = randi(0, 4); S.turn = 0; S.sayT = 0.6;
    S.at.x = (ax + bx) / 2; S.at.z = (az + bz) / 2;
    S.focusPts = () => [A, B];
    this.crowd(S, randi(4, 5), 7, 16, { fx: ax, fz: az });
    return true;
  },
  argueTick(S, dt) {
    const A = S.a, B = S.b;
    if (S.st !== 'on') {
      // the parting shots, then off they go
      if (S.parting !== undefined && (S.sayT -= dt) <= 0 && S.parting < 2) {
        const w = S.parting === 0 ? A : B; if (w && !w.removed && !w.oddReleased) Brain.bark(w, S.endLines[S.parting], 2.6, 'angry');
        S.parting++; S.sayT = 1.6;
        if (S.parting === 2) { this.release(A); this.release(B); }
      }
      return;
    }
    for (const [p, q] of [[A, B], [B, A]]) if (p && !p.removed && !p.rag && p.state === 'stand') p.standH = Math.atan2(q.x - p.x, q.z - p.z);
    if ((S.sayT -= dt) <= 0) {
      const who = S.turn % 2 === 0 ? A : B, L = S.turn % 2 === 0 ? ODD_SAY.argueA : ODD_SAY.argueB;
      if (who && !who.removed && !who.rag) { Brain.bark(who, L[S.line % L.length], 2.6, 'angry'); who.anim.jolt(-1.5, rand(-2, 2), 0, 2.4, rand(-1.5, 1.5), 0); }
      S.turn++; if (S.turn % 2 === 0) S.line++;
      S.sayT = S.turn % 2 ? rand(2, 2.8) : rand(3, 4);
    }
  },
  argueEnd(S, abort) {
    if (abort) { this.release(S.a); this.release(S.b); return; }
    S.endLines = pick(ODD_SAY.argueEnd); S.parting = 0; S.sayT = 0.3;
  },
  // ============================================================
  // dancing at the bus stop
  // ============================================================
  danceStart(S) {
    const sp = S.sp, B = sp.bench, fx = B ? Math.sin(B.rot) : sp.nx, fz = B ? Math.cos(B.rot) : sp.nz, ax = -fz, az = fx;
    const cx = sp.x, cz = sp.z;
    const xa = cx + ax * 0.55, za = cz + az * 0.55, xb = cx - ax * 0.55, zb = cz - az * 0.55;
    if (!pointFree(xa, za, 0.4) || !pointFree(xb, zb, 0.4)) return false;
    const A = S.a = this.actor(S, xa, za, ODD_LOOKS.danceA(), Math.atan2(xb - xa, zb - za), 'party');
    const Bp = S.b = this.actor(S, xb, zb, ODD_LOOKS.danceB(), Math.atan2(xa - xb, za - zb), 'party');
    A.dancer = Bp.dancer = true; A.anim.danceStyle = 1; Bp.anim.danceStyle = 0; A.anim.danceT = 0; Bp.anim.danceT = 0.12;
    // the boom box: on the bench if there is one, on the sidewalk if not
    const bb = S.box = this.add(S, this.boomMesh());
    if (B) { bb.position.set(B.x + Math.cos(B.rot) * 0.4, groundHeight(B.x, B.z) + 0.46, B.z - Math.sin(B.rot) * 0.4); bb.rotation.y = B.rot; }
    else { const x = cx - fx * 0.35 + ax * 1.35, z = cz - fz * 0.35 + az * 1.35; bb.position.set(x, groundHeight(x, z), z); bb.rotation.y = Math.atan2(fx, fz); }
    S.cx = cx; S.cz = cz; S.ax = ax; S.az = az; S.face = Math.atan2(fx, fz);
    S.at.x = cx; S.at.z = cz;
    if (!B) S.where = sp.street || this.street(sp);
    S.focusPts = () => [A, Bp];
    this.crowd(S, randi(4, 5), 5, 13);
    return true;
  },
  danceTick(S, dt) {
    const A = S.a, B = S.b, bb = S.box;
    // carried off at the end: in his hand
    if (S.carry && bb.parent && A && !A.removed) { bb.position.copy(A.rig.fist[1]); bb.position.y -= 0.28; bb.rotation.y = A.h; }
    if (S.st !== 'on') return;
    // facing each other, turning round each other slowly; a twirl now and then
    const spin = S.t * 0.35, ox = Math.cos(spin) * S.ax - Math.sin(spin) * S.az, oz = Math.sin(spin) * S.ax + Math.cos(spin) * S.az;
    [[A, 1], [B, -1]].forEach(([p, s]) => {
      if (!p || p.removed || p.rag) return;
      const tx = S.cx + ox * 0.55 * s, tz = S.cz + oz * 0.55 * s;
      p.x = damp(p.x, tx, 2, dt); p.z = damp(p.z, tz, 2, dt);
      p.state = 'party'; p.dancer = true; p.partyH = Math.atan2(S.cx - p.x, S.cz - p.z) + (p === B && (S.t % 9) < 1.2 ? (S.t % 9) / 1.2 * TAU : 0);
    });
    if ((S.sayT -= dt) <= 0) { S.sayT = rand(6, 9); const w = Math.random() < 0.5 ? A : B; if (w && !w.removed) Brain.bark(w, pick(ODD_SAY.danceSay), 2.4, 'calm'); }
  },
  danceEnd(S, abort) {
    const A = S.a, B = S.b, dir = this.awayDir(S), s0 = ringProject(S.sp.b, S.cx, S.cz);
    if (A && !A.removed && !A.rag && S.box.parent) { S.carry = true; S.box.userData.owner = A; A.oddProps.push(S.box); }
    [A, B].forEach((p, i) => {
      if (!p || p.removed || p.rag) return;
      p.dancer = false; p.state = 'goto'; p.speed = abort ? 2.4 : 0.95;
      p.target = this.ringRoute(S.sp.b, s0 - dir * i * 0.9, dir, 60, 'stand');
    });
    if (!abort && B && !B.removed) Brain.bark(B, 'Same time tomorrow, handsome.', 2.4, 'calm');
  },
  boomMesh() {
    const g = new THREE.Group(), M = (geo, col, x, y, z, rx, ry, rz, mo) => this.mesh(geo, col, x, y, z, g, rx, ry, rz, mo);
    M(new THREE.BoxGeometry(0.5, 0.26, 0.14), '#2a2b30', 0, 0.13, 0, 0, 0, 0, { roughness: 0.5, metalness: 0.3 });
    for (const s of [-1, 1]) {
      M(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 18), '#9aa0a8', s * 0.14, 0.12, 0.07, Math.PI / 2, 0, 0, { metalness: 0.6, roughness: 0.3 });
      M(new THREE.CylinderGeometry(0.07, 0.07, 0.024, 18), '#111214', s * 0.14, 0.12, 0.072, Math.PI / 2);
      M(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), '#c9ccd1', s * 0.14, 0.12, 0.078, Math.PI / 2);
    }
    M(new THREE.BoxGeometry(0.11, 0.07, 0.012), '#5b5f66', 0, 0.15, 0.072);
    M(new THREE.BoxGeometry(0.08, 0.02, 0.01), '#e8402a', 0, 0.225, 0.071, 0, 0, 0, { emissive: '#e8402a', emissiveIntensity: 0.6 });
    M(new THREE.BoxGeometry(0.38, 0.025, 0.03), '#c9ccd1', 0, 0.33, 0, 0, 0, 0, { metalness: 0.7, roughness: 0.3 });
    for (const s of [-1, 1]) M(new THREE.BoxGeometry(0.025, 0.07, 0.025), '#c9ccd1', s * 0.18, 0.29, 0, 0, 0, 0, { metalness: 0.7, roughness: 0.3 });
    return g;
  },
  // ============================================================
  // the picture: is it in it?
  // ============================================================
  // the points worth having in the picture: the people in it (their chests), the animal, the machine
  focus(S) {
    const out = [], P = (x, y, z) => out.push({ x, y, z });
    if (S.g && this.gator === S.g) P(S.g.x, S.g.y + 0.3, S.g.z);
    if (S.mower && S.mower.parent) P(S.mx, groundHeight(S.mx, S.mz) + 0.8, S.mz);
    if (S.pig && S.pig.g.parent) P(S.pig.x, groundHeight(S.pig.x, S.pig.z) + 0.4, S.pig.z);
    for (const p of S.focusPts ? S.focusPts() : S.m ? [S.m] : []) if (p && !p.removed) P(p.x, p.y + 1.2 * (p.rig ? p.rig.S : 1), p.z);
    return out;
  },
  inShot(S, cam = camera) {
    cam.updateMatrixWorld();
    const C = cam.position;
    let best = null;
    for (const q of this.focus(S)) {
      const v = _oddV.set(q.x, q.y, q.z).project(cam), d = Math.hypot(q.x - C.x, q.y - C.y, q.z - C.z);
      if (!(v.z > -1 && v.z < 1 && Math.abs(v.x) < 0.88 && Math.abs(v.y) < 0.88) || d > ODD.shotD) continue;
      if (raycastStatic(C.x, C.y, C.z, q.x, q.y, q.z) < 0.97) continue;
      // (closer and nearer the middle: better)
      const k = clamp(1.35 - d / 50, 0.55, 1.3) * (1 - 0.25 * Math.max(Math.abs(v.x), Math.abs(v.y)));
      if (!best || k > best.k) best = { d: +d.toFixed(1), k: +k.toFixed(3) };
    }
    return best;
  },
  // (Photo.take, 10zt5_feed.js) a picture taken: the oddity in it and it'll do far better, with a caption to match
  onPhoto(ph) {
    const S = this.S, sh = ph.shot;
    if (!S || !sh || (S.st !== 'on' && !(S.st === 'end' && S.endT < 8))) return;
    const V = this.inShot(S);
    if (!V) return;
    S.shots++;
    const f = Feed.S().followers, fresh = S.posted ? 0.3 : 1;
    sh.target = Math.round(sh.target * 2 + ODD.viral * fresh * V.k * (1 + f / 90) * rand(0.85, 1.25));
    sh.caption = `Only in Cobalt Bay: ${ODD_WHAT[S.kind](S.where)} #OnlyInCobaltBay`;
    sh.odd = S.id; S.lastShot = V;
    const el = ph.el && ph.el.querySelector('.phPrev');
    if (el) {
      const p = el.querySelector('p'); if (p) p.textContent = sh.caption;
      const dv = document.createElement('div'); dv.className = 'oddV';
      dv.style.cssText = 'margin:0 2px 10px;font-size:14px;font-weight:700;color:#7be093';
      dv.textContent = S.posted ? 'Everyone\'s posted this one already, but it\'ll still do well' : 'This one could go viral: post it while it\'s hot';
      el.insertBefore(dv, el.querySelector('.phBtns'));
    }
  },
  // (Photo.postIt) posted: the next picture of the same one does less well
  posted(sh) { const S = this.S; this.stats.posted++; if (S && S.id === sh.odd) { if (!S.posted) this.stats.viral++; S.posted++; } },
  // ---------- the map ----------
  blips() { const S = this.S; return S && S.st === 'on' ? [{ x: S.at.x, z: S.at.z, glyph: '!', color: '#3fd0c9', small: true, name: ODD_NAME[S.kind], desc: 'Film it with your phone (L): it could go viral' }] : []; },
};
// the city's gator is drawn with the Glades' gators (05j_gators.js), for as long as it's out
{
  const gd = Gators.draw;
  Gators.draw = function () {
    const g = Oddities.gator;
    if (!g || this.list.length >= GATOR.N) return gd.call(this);
    this.list.push(g);
    try { gd.call(this); } finally { const i = this.list.indexOf(g); if (i >= 0) this.list.splice(i, 1); }
  };
}
// posting a picture of one (Photo.postIt, 10zt5_feed.js)
{
  const pi = Photo.postIt;
  Photo.postIt = function () { const sh = this.shot; if (sh && sh.odd) Oddities.posted(sh); return pi.apply(this, arguments); };
}
