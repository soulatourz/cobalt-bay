// ============================================================
// Banks. Six branches round town (in what were offices: the check casher, the dentist, the optician), each a
// lobby, a teller counter behind glass and a vault. Raise a gun inside one in business hours and it's a robbery:
//  - everyone puts their hands up (or runs); the guard draws on you unless you cover him first;
//  - keep your gun on a teller and they fill a bag from their drawer;
//  - make the manager open the vault, step in and clear the shelves (the big money);
//  - a teller hits the silent alarm the moment it starts: about half a minute later the police are on their
//    way, three stars of them;
//  - get out. A robbed branch closes for a couple of days.
// The ski mask (Mask) decides what the staff and the police know about you afterwards.
// ============================================================
const BANK_NAMES = ['COBALT SAVINGS', 'BAYLINE TRUST', 'HARBOR CREDIT UNION', 'CALDER & STONE', 'PALM ROW BANK', 'MERIDIAN BAY BANK'];
// and on the east side
const EAST_BANKS = ['EASTGATE TRUST', 'CRESCENT PRIVATE BANK'];
// and in V66's neighbourhoods
const V66_BANKS = ['MIRADOR NATIONAL', 'SOUTHGATE SAVINGS', 'FOUNDRY FEDERAL'];
const Banks = {
  list: [], job: null,
  // ---- which offices become banks: big enough for a lobby, a counter and a vault, spread across town ----
  layout(shops) {
    // (the old city's offices, then V28's: V65's come after, with names of their own, so neither list changes)
    const era = s => eraAt((s.b.x0 + s.b.x1) / 2, (s.b.z0 + s.b.z1) / 2);
    const pick = this.pick(shops.filter(s => era(s) === 'old'), BANK_NAMES.length, []);
    const east = this.pick(shops.filter(s => era(s) === 28), EAST_BANKS.length, pick);
    const v66 = this.pick(shops.filter(s => era(s) === 65), V66_BANKS.length, pick.concat(east));
    const picked = pick.concat(east, v66);
    this.list = picked;
    picked.forEach((s, i) => {
      s.kind = 'bank'; s.bankName = i < pick.length ? BANK_NAMES[i] : i < pick.length + east.length ? EAST_BANKS[i - pick.length] : V66_BANKS[i - pick.length - east.length];
      this.collide(s);
    });
  },
  // n of the biggest offices, spread out (at least 160 m from each other and from those already picked)
  pick(shops, n, already) {
    const cands = shops.filter(s => s.kind === 'office' && s.ru1 - s.ru0 >= 5.4 && s.D >= 7.2);
    cands.sort((a, b) => (b.ru1 - b.ru0) * b.D - (a.ru1 - a.ru0) * a.D || a.id - b.id);
    const picked = [];
    while (picked.length < n && cands.length) {
      let best = null, bd = -1;
      for (const s of cands) {
        if (picked.includes(s)) continue;
        const near = picked.concat(already);
        let dmin = near.length ? Infinity : 0;
        for (const q of near) dmin = Math.min(dmin, Math.hypot(s.door.x - q.door.x, s.door.z - q.door.z));
        if (near.length && dmin < 160) continue;
        const sc = picked.length ? dmin : (s.ru1 - s.ru0) * s.D;
        if (sc > bd) { bd = sc; best = s; }
      }
      if (!best) break;
      picked.push(best);
    }
    return picked;
  },
  // the counter, the vault wall and the vault door (shut, and solid, unless it's open)
  collide(s) {
    const W = s.ru1 - s.ru0, Q = bankPlan(W, s.D), Wf = s.W;
    const P = (x, z) => [Wf.ax + Wf.tx * (s.ru0 + x) + Wf.nx * z, Wf.az + Wf.tz * (s.ru0 + x) + Wf.nz * z];
    const wb = (x0, x1, z0, z1, y0, y1, kind = 'bldg') => {
      const a = P(x0, z0), c = P(x1, z1);
      const box = { x0: Math.min(a[0], c[0]), x1: Math.max(a[0], c[0]), z0: Math.min(a[1], c[1]), z1: Math.max(a[1], c[1]), h: y1, kind };
      if (y0 > 0) box.y0 = y0;
      City.boxes.push(box);
      return box;
    };
    wb(Q.cx0, Q.cx1, Q.cz0, Q.cz1, 0, IN_F + 1.1, 'prop');
    wb(0, Q.vx0, Q.vz - 0.15, Q.vz + 0.15, 0, IN_C);
    wb(Q.vx1, W, Q.vz - 0.15, Q.vz + 0.15, 0, IN_C);
    const vt = IN_F + 0.02 + (Q.vx1 - Q.vx0);
    wb(Q.vx0, Q.vx1, Q.vz - 0.15, Q.vz + 0.15, vt, IN_C, 'over');
    s.vaultBox = wb(Q.vx0, Q.vx1, Q.vz - 0.15, Q.vz + 0.15, 0, vt, 'door');
    s.vaultBox.dead = false;
    s.plan = Q;
    s.toW = P;
  },
  // ---- signs over the doors (over the old business's painted sign) ----
  init() {
    const D = Save.d;
    D.banks = D.banks || {};
    for (const s of this.list) this.sign(s);
  },
  sign(s) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const draw = () => {
      const g = c.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 0, 128); grd.addColorStop(0, '#16284a'); grd.addColorStop(1, '#0e1b33');
      g.fillStyle = grd; g.fillRect(0, 0, 1024, 128);
      g.strokeStyle = '#c9b27a'; g.lineWidth = 5; g.strokeRect(10, 10, 1004, 108);
      g.fillStyle = '#e8d9a8'; g.font = '600 66px "Big Shoulders Display", Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(s.bankName, 512, 68, 940);
    };
    draw();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
    const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 }), edge = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.5, metalness: 0.6 });
    const W = s.ru1 - s.ru0 + 0.1, Wf = s.W;
    const m = new THREE.Mesh(new THREE.BoxGeometry(W, 1.1, 0.08), [edge, edge, edge, edge, face, edge]);
    const cx = Wf.ax + Wf.tx * (s.ru0 + (s.ru1 - s.ru0) / 2) + Wf.nx * 0.06, cz = Wf.az + Wf.tz * (s.ru0 + (s.ru1 - s.ru0) / 2) + Wf.nz * 0.06;
    m.position.set(cx, 4.5 - 0.81, cz);
    m.rotation.y = Math.atan2(Wf.nx, Wf.nz);
    m.castShadow = true;
    scene.add(m);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); tex.needsUpdate = true; }).catch(() => {});
  },
  blips() { return this.list.map(s => ({ x: s.out.x, z: s.out.z, glyph: 'B', color: this.closed(s) ? '#8a8680' : '#e8d9a8', small: true, name: s.bankName, desc: this.closed(s) ? 'Closed for now (robbed lately)' : 'Bank' })); },
  // robbed lately: shut for a couple of days while the police go over it
  closed(s) { const r = Save.d.banks && Save.d.banks[s.id]; return !!r && Brain.now() - r.robbedAt < 48; },
  // ---- the room's moving parts: the vault door and the cash on the shelves ----
  dress(rec) {
    const s = rec.shop, Q = s.plan, F = IN_F;
    const pb = new PBRBuilder(), steel = _ic('#c8ccd0'), dark = _ic('#5a5e64');
    // a round door 1.25 m across, 0.24 thick, a wheel of spokes and a ring of bolts on its face, hinged at its
    // left edge (built lying flat, thickness along y, then stood up)
    const r = (Q.vx1 - Q.vx0) / 2 - 0.03, cy = F + 0.02 + (Q.vx1 - Q.vx0) / 2;
    pb.cyl(r, 0, r, r, -0.12, 0.12, steel, RM.metal, 28);
    pb.cyl(r, 0, 0.13, 0.13, 0.12, 0.2, dark, RM.metal, 14);
    for (let k = 0; k < 3; k++) pb.obox(r, 0, 0.66, 0.045, 0.2, 0.245, k / 3 * Math.PI, dark, RM.metal);
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; pb.cyl(r + Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.03, 0.03, 0.12, 0.155, dark, RM.metal, 8); }
    const geo = pb.build();
    geo.rotateX(Math.PI / 2); geo.translate(0, cy, 0);
    const door = new THREE.Group();
    const dm = new THREE.Mesh(geo, Interiors.mats.solid); dm.castShadow = true;
    door.add(dm);
    // (in the room's frame: the hinge at the opening's left edge, the door's face toward the lobby)
    door.position.set(Q.vx0 + 0.03, 0, Q.vz + 0.12);
    rec.group.add(door);
    // the cash: bricks of notes on the three shelves
    const cash = new PBRBuilder(), W = s.ru1 - s.ru0, R = mulberry32(s.id * 31 + 7);
    for (let k = 0; k < 3; k++) for (let x = 0.55; x < W - 0.55; x += 0.18) for (let z = -s.D + 0.12; z < -s.D + 0.5; z += 0.13) {
      if (R() < 0.2) continue;
      const n = 1 + Math.floor(R() * 3), y0 = F + 0.38 + k * 0.62;
      for (let q = 0; q < n; q++) cash.box(x, x + 0.15, y0 + q * 0.07, y0 + q * 0.07 + 0.065, z, z + 0.1, _ic(R() < 0.8 ? '#5f7a52' : '#e8e2cc'), [0.8, 0]);
    }
    const cm = new THREE.Mesh(cash.build(), Interiors.mats.solid);
    rec.group.add(cm);
    rec.vault = { door, cash: cm, open: s.vaultOpen ? 1 : 0 };
    door.rotation.y = -rec.vault.open * 1.6;
    cm.visible = !(Save.d.banks[s.id] && Save.d.banks[s.id].emptied && this.closed(s));
  },
  // ---- the robbery ----
  update(dt) {
    // the vault door swings (whether or not anything's going on)
    for (const s of this.list) {
      const rec = Interiors.built.get(s.id);
      if (!rec || !rec.vault) continue;
      const want = s.vaultOpen ? 1 : 0, V = rec.vault;
      if (V.open !== want) { V.open = want > V.open ? Math.min(1, V.open + dt * 0.45) : Math.max(0, V.open - dt * 0.6); V.door.rotation.y = -smooth01(V.open) * 1.6; }
    }
    const J = this.job;
    if (J) { this.tick(J, dt); return; }
    const s = Interiors.inside;
    if (s && s.kind === 'bank' && Shops.open(s) && !this.closed(s) && Player.raised && Arsenal.armed && !Player.vehicle) this.start(s);
  },
  start(s) {
    const rec = Interiors.built.get(s.id);
    if (!rec) return;
    const staff = k => rec.peds.filter(p => p.staff === k && !p.dead && !p.removed);
    const R = Math.random, wk = [0.75, 1, 1.4][s.wealth] || 1;
    const J = this.job = {
      s, rec, t: 0, masked: Mask.on, alarm: 26 + R() * 10, alarmed: false, take: 0, left: false,
      tellers: staff('teller').map(p => ({ p, t: 0, done: false, cash: Math.round((1200 + R() * 1300) * wk / 10) * 10 })),
      manager: staff('manager')[0] || null, guard: staff('guard')[0] || null, guardT: 0, guardDone: false,
      vault: 'shut', mgrT: 0, grabT: 0, vaultCash: Math.round((9000 + R() * 9000) * wk / 100) * 100,
    };
    Game.stat && Game.stat('robberies');
    // everyone behind the counter freezes with their hands up
    for (const T of J.tellers) this.handsUp(T.p, 120);
    if (J.manager) this.handsUp(J.manager, 120);
    // the lobby sees it (their reactions are their own; no calls: the silent alarm does that)
    Brain.witness('holdup', Player.x, Player.z, false);
    // (V126: your partner in on it: the guard's covered from the start, and an eye on the manager's hands slows the
    // alarm)
    if (Duo.withYou()) {
      J.guardT = 1; J.alarm += 12; J.crew = true;
      Game.later(1.4, () => { if (this.job === J) HUD.toast(`${Duo.them()} has the guard covered and an eye on the manager's hands: the alarm will take longer.`); });
    }
    // (V131: the plan, if this is the bank on the board)
    JobPlan.onStart(J);
    HUD.big('Bank robbery', s.bankName, 'bad');
    Audio.heatUp();
    if (!Missions.active && !Missions.job) HUD.mission('Bank robbery', '');
    this.objective(J);
  },
  handsUp(p, t) {
    if (!p || p.dead || p.removed) return;
    if (p.mind) { p.mind.react = { kind: 'handsup', t0: Game.time, until: Game.time + t, x: Player.x, z: Player.z }; p.calling = false; }
    p.nav = null; p.state = 'handsup'; p.timer = t; p.handsUpT = 1; p.faceT = 2;
  },
  // how squarely the gun is on this person (0 if it isn't): the crosshair on them, or near enough
  aimScore(p) {
    const P = Player;
    if (!P.raised || !p || p.dead || p.removed || p.rag) return 0;
    if (P.aimFoe === p) return 2;
    const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz), ad = P.aimDir;
    if (d > 11 || !ad) return 0;
    const c = (dx * ad.x + dz * ad.z) / (d * (Math.hypot(ad.x, ad.z) || 1));
    return c > (d < 3 ? 0.88 : d < 6 ? 0.95 : 0.975) ? c : 0;
  },
  aimedAt(p) { return this.aimScore(p) > 0; },
  // of everyone who works here, the one the gun is on
  target(J) {
    let best = null, bs = 0;
    for (const p of [J.guard, J.manager, ...J.tellers.map(T => T.p)]) { const s = this.aimScore(p); if (s > bs) { bs = s; best = p; } }
    return best;
  },
  tick(J, dt) {
    const s = J.s, rec = Interiors.built.get(s.id), P = Player;
    J.t += dt;
    // the silent alarm
    if (!J.alarmed) {
      J.alarm -= dt;
      if (J.alarm <= 0) {
        J.alarmed = true;
        Police.report('bankrob', s.door.x, s.door.z, 3, 3, J.masked);
        HUD.toast('The silent alarm went through: the police are on their way');
        Audio.alarm(s.door.x, s.door.z);
      }
    }
    const inside = Interiors.inside === s;
    if (!inside) { this.finish(J); return; }
    if (!rec) return;
    // the guard: cover him straight away and he gives up; leave it and he draws on you
    const G = J.guard, aim = this.target(J);
    if (G && !J.guardDone && !G.dead && !G.removed && !G.rag) {
      if (aim === G) J.guardT += dt;
      if (J.guardT > 0.7) {
        J.guardDone = true; this.handsUp(G, 200);
        Brain.bark(G, pick(['Okay! Okay! I don\'t get paid enough for this.', 'Easy! I\'m putting it down!', 'Don\'t shoot!']), 2.6, 'alarm');
      } else if (J.t > 1.9) {
        J.guardDone = true;
        if (G.mind) G.mind.react = null;
        G.arm('pistol', { acc: 0.6, dmg: 0.3, cover: 0.3 });
        G.hostile = true; G.tag = 'enemy'; G.state = 'gunfight'; G.aggro = 99;
        Brain.bark(G, pick(['Drop the gun!', 'Security! Drop it!', 'Get down, everybody down!']), 2.4, 'angry');
      }
    }
    // the tellers: a gun on one and they empty the drawer into a bag
    for (const T of J.tellers) {
      const p = T.p;
      if (T.done || p.dead || p.removed || p.rag) continue;
      if (p.state !== 'handsup') this.handsUp(p, 120);
      if (aim === p) {
        T.t += dt; p.handsUpT = 1; p.faceT = 1;
        if (T.t > 2.2) {
          T.done = true; J.take += T.cash; StoreRob.pay(T.cash, 0.3);
          HUD.toast(`The teller fills a bag from the drawer: ${fmtMoney(T.cash)}`);
          Brain.note(p, 'robbed');
          Brain.bark(p, pick(['Here, take it!', 'That\'s all of it, I swear!', 'Please, don\'t hurt anyone.']), 2.4, 'alarm');
        }
      }
    }
    // (V131: the vault code)
    JobPlan.codeTick(J);
    // the manager: a gun on him and he opens the vault
    const M = J.manager;
    if (J.vault === 'shut' && M && !M.dead && !M.removed && !M.rag) {
      if (aim === M) J.mgrT += dt;
      if (J.mgrT > 1.4) {
        J.vault = 'walk';
        Brain.bark(M, pick(['Okay, okay, the vault! I\'ll open it!', 'All right! It\'s this way!', 'The vault, yes, I\'m going!']), 2.6, 'alarm');
        const [x, z] = rec.toW(s.plan.vx + 0.55, s.plan.vz + 0.5);
        M.mind && (M.mind.react = null);
        M.speed = 1.3; M.state = 'goto'; M.target = { x, z, then: 'idle' }; M.timer = 1e9;
      }
    }
    if (J.vault === 'walk') {
      if (!M || M.dead || M.removed || M.rag) J.vault = 'shut';
      else if (M.state !== 'goto') { J.vault = 'opening'; J.openT = 0; M.state = 'idle'; M.timer = 1e9; M.wantH = rec.th + Math.PI; M.handsUpT = 0; }
    }
    if (J.vault === 'opening') {
      J.openT += dt;
      if (J.openT > 1.4 && !s.vaultOpen) { s.vaultOpen = true; s.vaultBox.dead = true; Audio.door(true, s.door.x, s.door.z); HUD.toast('The vault swings open'); if (M && !M.dead) this.handsUp(M, 120); }
      if (J.openT > 3.2) { J.vault = 'open'; Audio.alarm(s.door.x, s.door.z); }
    }
    // in the vault: clear the shelves (a few seconds, standing in there)
    if (s.vaultOpen && !J.emptied) {
      const lx = this.local(s, P.x, P.z);
      const inVault = lx && lx[1] < s.plan.vz - 0.1;
      if (inVault) {
        J.grabT += dt;
        HUD.progress(J.grabT / 5);
        if (J.grabT >= 5) {
          J.emptied = true; J.take += J.vaultCash; StoreRob.pay(J.vaultCash, 0.6); Feed.news(`BREAKING: armed robbery at the ${s.bankName || 'bank'}. Police say the vault was emptied.`);
          if (rec.vault) rec.vault.cash.visible = false;
          HUD.progress(null);
          HUD.big(`+${fmtMoney(J.vaultCash)}`, 'The vault is empty. Get out!', 'good');
        }
      } else if (J.grabT > 0 && !J.emptied) HUD.progress(J.grabT / 5);
    }
    this.objective(J);
  },
  local(s, x, z) {
    // world -> the room's frame
    const Wf = s.W, dx = x - (Wf.ax + Wf.tx * s.ru0), dz = z - (Wf.az + Wf.tz * s.ru0);
    return [dx * Wf.tx + dz * Wf.tz, dx * Wf.nx + dz * Wf.nz];
  },
  objective(J) {
    if (Missions.active || Missions.job) return;
    const left = J.tellers.filter(T => !T.done && !T.p.dead && !T.p.removed).length;
    const mgr = J.manager && !J.manager.dead && !J.manager.removed;
    let o;
    if (J.vault === 'walk' || J.vault === 'opening') o = 'The manager is opening the vault';
    else if (J.s.vaultOpen && !J.emptied) o = 'Step into the vault and clear the shelves';
    else if (J.vault === 'shut' && mgr) o = left ? `Gun on the tellers (${left} left), or on the manager for the vault` : 'Point your gun at the manager: he\'ll open the vault';
    else if (left) o = `Keep your gun on the tellers (${left} left)`;
    else o = 'Get out of the bank!';
    HUD.objective(`${o} · Take ${fmtMoney(J.take)}`);
    HUD.timer(J.alarmed ? null : J.alarm);
  },
  finish(J) {
    this.job = null;
    JobPlan.onFinish(J);
    const s = J.s;
    if (!J.alarmed) { Police.report('bankrob', s.door.x, s.door.z, 3, 3, J.masked); HUD.toast('The alarm is ringing: the police are coming'); Audio.alarm(s.door.x, s.door.z); }
    Save.d.banks[s.id] = { robbedAt: +Brain.now().toFixed(2), emptied: !!J.emptied };
    s.vaultOpen = false; s.vaultBox.dead = false;
    if (!Missions.active && !Missions.job) { HUD.mission(null); HUD.timer(null); HUD.progress(null); }
    if (J.take > 0) HUD.big('Bank robbed', `${fmtMoney(J.take)} from ${s.bankName}`, 'good');
    else HUD.toast('You walked out with nothing');
    // the staff remember (or remember a mask)
    for (const T of J.tellers) if (!T.done && T.p.mind && !T.p.dead) Brain.note(T.p, 'threatened');
    if (!J.masked) Brain.raiseDanger(s.door.x, s.door.z, 0.6);
    Save.write();
  },
};
