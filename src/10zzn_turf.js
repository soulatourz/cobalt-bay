// ============================================================
// V179: gang turf. The Rust Line hold the Ironworks, Calder Flats and Foundry Row; the Tidewater boys hold the old
// docks, the Port and the Keel Yards (the map shows whose is whose). Walk their streets and you'll find them on the
// corners, three or four at a time. Leave them be and they leave you be, mostly: come up on them with a gun out and
// they'll draw on you. Drop three of them on their own turf and it's a turf war: they come for you in waves, on foot
// and by car. Hold out through three waves and the turf is yours: your own crew on its corners, and it pays you every
// morning. Now and then they'll try to take it back while you're there; if you leave them to it, it's theirs again.
// The police stay out of it: a gang beef isn't something anyone calls in.
// ============================================================
const TURF = {
  gangs: {
    rust: { name: 'the Rust Line', color: '#d0682c', fill: 'rgba(208,104,44,0.22)' },
    tide: { name: 'the Tidewater boys', color: '#2f8ad8', fill: 'rgba(47,138,216,0.22)' },
    you: { name: 'your crew', color: '#a35cff', fill: 'rgba(163,92,255,0.26)' },
  },
  // the zones, in blocks of the street grid: [id, name, gang, i0, i1, j0, j1]
  zones: [
    ['iron', 'Ironworks', 'rust', 0, 2, 2, 8], ['calder', 'Calder Flats', 'rust', 3, 5, 6, 8],
    ['foundryN', 'Foundry Row North', 'rust', 28, 31, 3, 11], ['foundryS', 'Foundry Row South', 'rust', 28, 31, 12, 20],
    ['docks', 'Cobalt Docks', 'tide', 11, 17, 8, 11], ['portN', 'Port North', 'tide', 33, 35, 4, 13],
    ['portS', 'Port South', 'tide', 33, 35, 14, 23], ['keel', 'Keel Yards', 'tide', 18, 20, 18, 23],
  ],
  pay: 200,            // a zone of yours, every morning
  waves: [[3, 0], [2, 1], [2, 2]],   // on foot, cars of three
  provokeR: 10,        // a gun out this close and they draw on you
};
const Turf = {
  zones: [], hang: [], war: null, peds: [], hangT: 0, attackT: 0,
  S() { return Save.d.turf || (Save.d.turf = { own: {}, taken: 0, lost: 0, wars: 0, earned: 0, lastPay: Save.d.day || 0 }); },
  init() {
    this.zones = TURF.zones.map(([id, name, gang, i0, i1, j0, j1]) => ({ id, name, gang0: gang, x0: i0 * P, x1: (i1 + 1) * P, z0: j0 * P, z1: (j1 + 1) * P, i0, i1, j0, j1 }));
  },
  owner(Z) { return this.S().own[Z.id] || Z.gang0; },
  zoneAt(x, z) { for (const Z of this.zones) if (x >= Z.x0 && x < Z.x1 && z >= Z.z0 && z < Z.z1) return Z; return null; },
  near(Z, x, z, m) { return x > Z.x0 - m && x < Z.x1 + m && z > Z.z0 - m && z < Z.z1 + m; },
  update(dt) {
    if (Game.state !== 'play' || !this.zones.length) return;
    const P0 = Player, v = P0.vehicle, px = v ? v.x : P0.x, pz = v ? v.z : P0.z;
    this.payDay();
    if (this.war) { this.warTick(dt); return; }
    // the corner crews: one or two hangouts round you, in whoever's zone you're in
    const Z = this.zoneAt(px, pz);
    for (let i = this.hang.length - 1; i >= 0; i--) {
      const H = this.hang[i], alive = H.peds.filter(p => !p.removed);
      if (!alive.length || d2(H.x, H.z, px, pz) > 170 * 170) { for (const p of alive) if (!p.dead) p.remove(); this.hang.splice(i, 1); continue; }
      this.hangTick(H, dt);
      if (this.war) return;
    }
    if ((this.hangT -= dt) <= 0) { this.hangT = 3; if (Z && this.hang.length < 2 && !Missions.active) this.spawnHang(Z, px, pz); }
    // (now and then, on your own turf: they try to take it back)
    if (Z && this.owner(Z) === 'you' && !Missions.active && Police.heatLevel === 0) {
      this.attackT += dt;
      if (this.attackT > 240 && Math.random() < dt / 120) { this.attackT = 0; this.startWar(Z, Z.gang0, true); }
    }
  },
  // a hangout on a corner of the block you're in (or the next one), on the sidewalk, out of the way
  spawnHang(Z, px, pz) {
    const g = this.owner(Z);
    for (let k = 0; k < 10; k++) {
      const bi = clamp(Math.floor(px / P) + randi(-1, 1), Z.i0, Z.i1), bj = clamp(Math.floor(pz / P) + randi(-1, 1), Z.j0, Z.j1);
      const ci = bi + (Math.random() < 0.5 ? 0 : 1), cj = bj + (Math.random() < 0.5 ? 0 : 1);
      const sx = ci === bi ? 1 : -1, sz = cj === bj ? 1 : -1;
      const x = ci * P + sx * (HR + 2.6), z = cj * P + sz * (HR + 2.6);
      const d = Math.hypot(x - px, z - pz);
      if (d < 28 || d > 120 || !landAt(x, z) || !pointFree(x, z, 1.2) || this.hang.some(H => d2(H.x, H.z, x, z) < 30 * 30)) continue;
      const n = randi(3, 4), H = { x, z, gang: g, peds: [], hostile: false, kills: 0, Z };
      for (let j = 0; j < n; j++) {
        const a = j / n * TAU, hx = x + Math.cos(a) * 1.3, hz = z + Math.sin(a) * 1.3;
        const p = Peds.spawnAt(hx, hz, { look: g === 'you' ? this.myLook() : crewLook(g), tag: 'turf', h: Math.atan2(x - hx, z - hz), force: true, noMind: true });
        if (!p) continue;
        p.state = 'idle'; p.timer = 9999; p.turf = g; p.fairGame = true; p.curious = false;
        if (g !== 'you' && Math.random() < 0.7) p.turfGun = pick(['pistol', 'pistol', 'smg']);
        H.peds.push(p);
      }
      if (H.peds.length) this.hang.push(H);
      return;
    }
  },
  myLook() { return fillLook({ shirt: '#5a2a8a', arms: '#5a2a8a', pants: '#1f1f26', chain: 3, chainMetal: 0, watch: 1, watchMetal: 5 }); },
  // a hangout's turn: provoked (a gun out close by, or one of them hurt), three of them down: war
  hangTick(H, dt) {
    if (H.gang === 'you') { for (const p of H.peds) if (!p.dead && !p.removed && Math.random() < dt * 0.05) p.waveT = 1.2; return; }
    const P0 = Player, armed = Arsenal.armed && !P0.vehicle, alive = H.peds.filter(p => !p.dead && !p.removed);
    const close = alive.some(p => d2(p.x, p.z, P0.x, P0.z) < TURF.provokeR * TURF.provokeR);
    const hurt = H.peds.some(p => !p.removed && (p.dead || p.hp < (p.maxHp || 100) - 1));
    if (!H.hostile && ((armed && close) || hurt)) this.provoke(H);
    // (how many of them you've dropped)
    const down = H.peds.filter(p => p.dead && !p.counted).length;
    if (down) { for (const p of H.peds) if (p.dead) p.counted = true; H.kills += down; this.zoneKills(H.Z, H.gang, down); }
  },
  provoke(H) {
    H.hostile = true;
    for (const p of H.peds) {
      if (p.dead || p.removed) continue;
      Crews.kit(p, p.turfGun || null, { acc: 1.15, dmg: 0.3, hp: 90 });
      p.turf = H.gang; p.fairGame = true; p.tag = 'enemy';
      if (!p.turfGun) { p.state = 'fight'; p.aggro = 999; } else p.state = 'gunfight';
    }
    const p0 = H.peds.find(p => !p.dead && !p.removed);
    if (p0 && Voices.street) Voices.street(p0, pick(['Wrong neighbourhood.', 'You lost? You\'re about to be.', 'This is our block.', 'Get him!']), 'angry');
  },
  zoneKills(Z, gang, n) {
    if (!Z || this.owner(Z) !== gang) return;
    Z.kills = (Z.kills || 0) + n;
    if (Z.kills >= 3 && !this.war) { Z.kills = 0; this.startWar(Z, gang, false); }
  },
  // ---------- a turf war ----------
  startWar(Z, gang, defend) {
    const G = TURF.gangs[gang];
    this.war = { Z, gang, defend, wave: 0, peds: [], cars: [], gap: 2, out: 0, t: 0, waves: defend ? TURF.waves.slice(0, 2) : TURF.waves };
    this.S().wars++;
    if (defend) HUD.big('Your turf\'s under attack', `${G.name[0].toUpperCase() + G.name.slice(1)} are hitting ${Z.name}: hold it`, 'bad');
    else HUD.big('Turf war', `${Z.name}: ${G.name} are coming for you. Hold out through three waves`, 'bad');
    Audio.heatUp && Audio.heatUp();
    this.mission();
  },
  mission() {
    const W = this.war; if (!W) return;
    const left = W.peds.filter(p => !p.dead && !p.removed).length + W.cars.filter(v => !v.removed && !v.dead && !v.ai?.dropped).length * 3;
    HUD.mission(W.defend ? 'Defend your turf' : 'Turf war', `${W.Z.name} · wave ${Math.min(W.wave, W.waves.length)}/${W.waves.length}${W.wave ? ` · ${left} left` : ''}`);
  },
  warTick(dt) {
    const W = this.war, P0 = Player;
    W.t += dt;
    if (Game.over || P0.dead) { this.endWar(false, 'You went down'); return; }
    // (out of the zone for long: you've given it up)
    const v = P0.vehicle, px = v ? v.x : P0.x, pz = v ? v.z : P0.z;
    W.out = this.near(W.Z, px, pz, 40) ? 0 : W.out + dt;
    if (W.out > 10) { this.endWar(false, W.defend ? 'You left your turf to them' : 'You left the fight'); return; }
    const alive = W.peds.filter(p => !p.dead && !p.removed), carsLive = W.cars.filter(c => !c.removed && !c.dead && c.ai && !c.ai.dropped && !c.drvDead);
    // (the cars' crews, once they're out, join the wave)
    for (const c of W.cars) if (c.dropOut) { for (const p of c.dropOut) if (!W.peds.includes(p)) { p.turf = W.gang; p.fairGame = true; W.peds.push(p); } c.dropOut = null; }
    if (!alive.length && !carsLive.length) {
      if (W.wave >= W.waves.length) { this.endWar(true); return; }
      if ((W.gap -= dt) <= 0) { this.spawnWave(W); W.gap = 4; }
    }
    if ((W.hud = (W.hud || 0) - dt) <= 0) { W.hud = 0.5; this.mission(); }
  },
  // a wave: on foot from the crossings round you, and cars that come hunting
  spawnWave(W) {
    const [foot, cars] = W.waves[W.wave]; W.wave++;
    const P0 = Player, guns = ['pistol', 'pistol', 'smg', 'shotgun'];
    for (let k = 0; k < foot + W.wave - 1; k++) {
      let spot = null;
      for (let t = 0; t < 16 && !spot; t++) {
        const a = Math.random() * TAU, r = rand(38, 60), x = P0.x + Math.cos(a) * r, z = P0.z + Math.sin(a) * r;
        if (landAt(x, z) && pointFree(x, z, 0.8)) spot = [x, z];
      }
      if (!spot) continue;
      const p = Crews.enemy(spot[0], spot[1], { crew: W.gang, gun: pick(guns), acc: 1.2, dmg: 0.3, hp: 90 });
      if (p) { p.turf = W.gang; p.fairGame = true; W.peds.push(p); }
    }
    for (let k = 0; k < cars; k++) {
      const v = Crews.carFrom(pick(['sedan', 'muscle', 'suv']), P0.x, P0.z, 120, W.gang, ['pistol', 'smg', 'pistol'], W.gang === 'rust' ? '#6b3a2a' : '#1f3f5a');
      if (v) { v.turfWar = true; W.cars.push(v); }
    }
    HUD.toast(W.wave === 1 ? 'Here they come' : W.wave === W.waves.length ? 'Last wave' : `Wave ${W.wave}`);
    this.mission();
  },
  endWar(won, msg) {
    const W = this.war; if (!W) return;
    this.war = null; HUD.mission(null);
    const S = this.S(), Z = W.Z;
    if (won) {
      if (!W.defend) { S.own[Z.id] = 'you'; S.taken++; }
      HUD.big(W.defend ? 'Turf held' : 'Turf taken', W.defend ? `${Z.name} is still yours` : `${Z.name} is yours now: it pays ${fmtMoney(TURF.pay)} every morning`, 'good');
      Audio.pass && Audio.pass();
      if (typeof Feed !== 'undefined' && Feed.post && !W.defend) Feed.post({ mine: false, who: '@cobaltbay_scanner', text: `Shots fired for twenty minutes in ${Z.name} last night. Residents say the corners have changed hands.`, likes: 320 });
      if (typeof Live !== 'undefined' && Live.on) { Live.say(pick(['he took the whole block', 'turf secured', 'new management in ' + Z.name]), null); Live.hype = Math.min(1.6, Live.hype + 0.4); }
    } else {
      if (W.defend && S.own[Z.id] === 'you') { delete S.own[Z.id]; S.lost++; }
      HUD.big(W.defend ? 'Turf lost' : 'Turf war lost', msg || '', 'bad');
    }
    // (whoever's left drifts off once you're clear of them)
    for (const p of W.peds) if (!p.dead && !p.removed) { p.timer = 20; }
    for (const H of this.hang) if (H.Z === Z) for (const p of H.peds) if (!p.dead && !p.removed) p.remove();
    this.hang = this.hang.filter(H => H.Z !== Z);
    Save.write && Save.write();
  },
  // every morning: what your turf brought in
  payDay() {
    const S = this.S(), day = Save.d.day || 0;
    if (day === S.lastPay) return;
    S.lastPay = day;
    const n = Object.values(S.own).filter(g => g === 'you').length;
    if (!n) return;
    const amt = n * TURF.pay;
    Game.addCash(amt); S.earned += amt;
    HUD.toast(`Your turf brought in ${fmtMoney(amt)} overnight (${n} zone${n > 1 ? 's' : ''})`, 'money');
  },
  // the map: whose is whose, tinted
  drawMap(g) {
    for (const Z of this.zones) {
      const G = TURF.gangs[this.owner(Z)];
      g.fillStyle = G.fill; g.fillRect(Z.x0, Z.z0, Z.x1 - Z.x0, Z.z1 - Z.z0);
      g.strokeStyle = G.color; g.lineWidth = 3; g.globalAlpha = 0.55; g.strokeRect(Z.x0 + 1.5, Z.z0 + 1.5, Z.x1 - Z.x0 - 3, Z.z1 - Z.z0 - 3); g.globalAlpha = 1;
    }
  },
  drawMini(g, px, pz, zoom) {
    for (const Z of this.zones) {
      if (Z.x1 < px - 300 || Z.x0 > px + 300 || Z.z1 < pz - 300 || Z.z0 > pz + 300) continue;
      const G = TURF.gangs[this.owner(Z)];
      g.fillStyle = G.fill; g.fillRect(Z.x0 - px, Z.z0 - pz, Z.x1 - Z.x0, Z.z1 - Z.z0);
      g.strokeStyle = G.color; g.lineWidth = 2 / zoom; g.globalAlpha = 0.5; g.strokeRect(Z.x0 - px, Z.z0 - pz, Z.x1 - Z.x0, Z.z1 - Z.z0); g.globalAlpha = 1;
    }
  },
  blips() {
    const out = [];
    for (const Z of this.zones) {
      const o = this.owner(Z), G = TURF.gangs[o];
      out.push({ x: (Z.x0 + Z.x1) / 2, z: (Z.z0 + Z.z1) / 2, glyph: o === 'you' ? '♛' : '✶', color: G.color, small: true, name: `${Z.name}: ${o === 'you' ? 'your turf' : G.name}`, desc: o === 'you' ? `Yours: ${fmtMoney(TURF.pay)} every morning. They may try to take it back` : `Their corners. Drop three of them here and it's a turf war` });
    }
    return out;
  },
};
