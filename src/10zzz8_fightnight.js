// ============================================================
// V200: fight night. From ten at night till four, bare-knuckle fights in an Ironworks truck yard: a ring sprayed on
// the asphalt, a crowd round it, two old cars with their headlights on it and a fire going in an oil drum. The
// bookie by his crate runs the card: six fighters, each tougher than the last. Put your stake down and you're in:
// fists only, stay in the ring, first one down loses (or it goes to the judges after two and a half minutes). Win
// and it pays double; beat the champion and the yard's yours: $10,000 on top and a post that gets round. Lose and
// you're picked up off the ground, sore and short the stake, but nobody calls an ambulance.
// ============================================================
const FIGHTS = {
  hours: [22, 4], ringR: 4.2, limit: 150, champ: 10000, near: 160, far: 230,
  // hp: how much they take; cool: how quick they throw (lower is quicker); block: extra chance to cover up when you
  // swing; dmg: how hard they hit you
  ladder: [
    { name: "Pauly 'Pockets' Sands", nick: 'Pockets', hp: 70, cool: 1.15, block: 0, dmg: 0.8, stake: 100, look: { fem: false, shirt: '#c8c2b4', shape: [0.45, 0, 0.1], hat: 'beanie', hatCol: '#3a3d42' } },
    { name: "Dee 'Brick' Okafor", nick: 'Brick', hp: 95, cool: 1.0, block: 0.05, dmg: 0.95, stake: 250, look: { fem: false, shirt: '#7a1f2a', shape: [0.2, 0, 0.6], hat: false } },
    { name: "Marco 'The Mule' Vance", nick: 'The Mule', hp: 125, cool: 0.95, block: 0.1, dmg: 1.05, stake: 500, look: { fem: false, shirt: '#3d5a3a', shape: [0.35, 0, 0.7], hat: false } },
    { name: "Rosa 'Razor' Quintero", nick: 'Razor', hp: 110, cool: 0.7, block: 0.2, dmg: 1.0, stake: 1000, look: { fem: true, shirt: '#16171a', shape: [0, 0.2, 0.45], hat: false } },
    { name: "Gunnar 'Tank' Halvorsen", nick: 'Tank', hp: 175, cool: 1.0, block: 0.12, dmg: 1.4, stake: 2500, look: { fem: false, shirt: '#e6e0d4', shape: [0.5, 0, 0.95], hat: false } },
    { name: 'Bishop', nick: 'Bishop', hp: 200, cool: 0.7, block: 0.3, dmg: 1.3, stake: 5000, look: { fem: false, shirt: '#1d2c4a', shape: [0.1, 0, 0.95], hat: false } },
  ],
};
const FightNight = {
  site: null, built: false, crowd: [], props: [], cars: [], bookie: null, bout: null, el: null, after: [],
  S() { return Save.d.fights || (Save.d.fights = { beat: 0, wins: 0, losses: 0, champ: false, earned: 0 }); },
  on() { const h = Time.hour; return h >= FIGHTS.hours[0] || h < FIGHTS.hours[1]; },
  // ---------- the yard: an Ironworks truck yard near the middle of the district, not the impound's or a garage's ----------
  init() {
    const cand = new Map();
    for (const s of City.parking) if (s.kind === 'lot' && s.d === 'I' && !s.tag) { const k = Math.floor(s.x / P) + ',' + Math.floor(s.z / P); (cand.get(k) || cand.set(k, []).get(k)).push(s); }
    const imp = typeof IMPOUND !== 'undefined' && IMPOUND.lot ? IMPOUND.lot : null;
    const garageIn = (bi, bj) => typeof Garages !== 'undefined' && Garages.list.some(g => g.x1 > bi * P && g.x0 < (bi + 1) * P && g.z1 > bj * P && g.z0 < (bj + 1) * P);
    let best = null, bd = Infinity;
    for (const [k, L] of cand) {
      if (L.length < 4) continue;
      const [bi, bj] = k.split(',').map(Number);
      if (imp && imp.bi === bi && imp.bj === bj) continue;
      if (garageIn(bi, bj)) continue;
      const xs = L.map(s => s.x), x = (Math.min(...xs) + Math.max(...xs)) / 2, z = L[0].z;
      // (room all round: nothing standing within the ring and its crowd)
      let free = true;
      for (let a = 0; a < 16 && free; a++) for (const r of [0, 3, 6, 8]) if (!pointFree(x + Math.cos(a / 16 * TAU) * r, z + Math.sin(a / 16 * TAU) * r, 0.5)) { free = false; break; }
      if (!free) continue;
      const d = d2(x, z, 130, 660);
      if (d < bd) { bd = d; best = { x, z, spots: L }; }
    }
    if (!best) return;
    const s = this.site = { x: best.x, z: best.z, y: groundHeight(best.x, best.z), spots: best.spots };
    // the ring sprayed on the ground, and the light the two cars throw on it
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.strokeStyle = 'rgba(240,236,226,0.85)'; g.lineWidth = 7; g.setLineDash([26, 7]);
    g.beginPath(); g.arc(128, 128, 116, 0, TAU); g.stroke();
    g.setLineDash([]); g.lineWidth = 5;
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(128 + sd * 40, 112); g.lineTo(128 + sd * 40, 144); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const R = FIGHTS.ringR / (116 / 128);
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
    ring.position.set(s.x, s.y + 0.03, s.z); ring.receiveShadow = true; ring.visible = false; scene.add(ring); this.props.push(ring);
    const c2 = document.createElement('canvas'); c2.width = c2.height = 128; const g2 = c2.getContext('2d'), gr = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,236,190,0.13)'); gr.addColorStop(0.5, 'rgba(255,228,170,0.05)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    pool.position.set(s.x, s.y + 0.04, s.z); pool.visible = false; scene.add(pool); this.props.push(pool);
    // the oil drum and the bookie's crate
    const B = new PBRBuilder(), rust = _c('#6a3a22'), wood = _c('#8a6a44');
    const dx = s.x + 7.4, dz = s.z + 3.2; s.drum = { x: dx, z: dz };
    B.cyl(dx, dz, 0.3, 0.3, s.y, s.y + 0.88, rust, RM.metal, 12);
    const bx = s.x - 7.6, bz = s.z - 1.2; s.crate = { x: bx, z: bz };
    B.box(bx - 0.45, bx + 0.45, s.y, s.y + 0.75, bz - 0.35, bz + 0.35, wood, RM.wood || RM.paint);
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'fights' })); m.castShadow = true; m.visible = false; scene.add(m); this.props.push(m);
    s.bookie = { x: bx - 0.2, z: bz + 0.95 };
    // the HUD: you and him
    const el = this.el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);display:none;gap:22px;align-items:center;font:700 15px "Barlow Semi Condensed",Arial,sans-serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none;z-index:24';
    document.body.appendChild(el);
  },
  // ---------- the crowd, the cars and the bookie, while you're near on a fight night ----------
  build() {
    const s = this.site; this.built = true;
    for (const p of this.props) p.visible = true;
    // (the trucks parked in the yard go, and nothing else parks there)
    for (const sp of s.spots) { if (sp.car && sp.car.remove && !sp.car.isPlayer) sp.car.remove(); sp.car = null; sp.tag = 'fights'; }
    for (const o of [...Vehicles.list]) if (!o.isPlayer && d2(o.x, o.z, s.x, s.z) < 12 * 12) o.remove();
    // two old cars nosed in at the ring, lights on it
    for (const [a, type, col] of [[0.55, 'sedan', '#5a4a3a'], [2.35, 'pickup', '#3a4048']]) {
      const x = s.x + Math.sin(a) * 9.5, z = s.z + Math.cos(a) * 9.5;
      const v = Vehicles.spawn(type, x, z, a + Math.PI, { parked: true, color: col });
      // (lights on, nobody in it: 'idle' isn't anyone to pull out)
      v.alarm = false; v.fightCar = true; v.driver = 'idle'; v.updateLights(true); this.cars.push(v);
    }
    // the crowd round the ring
    const R = mulberry32(((Save.d.day || 0) + 7) * 977);
    for (let k = 0; k < 16; k++) {
      let a = k / 16 * TAU + (R() - 0.5) * 0.25;
      // (not in front of the cars' lights, the bookie's crate or the drum)
      if (Math.abs(wrapAngle(a - 0.55)) < 0.22 || Math.abs(wrapAngle(a - 2.35)) < 0.22) a += 0.3;
      const r = 5.7 + R() * 1.5, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r;
      if (d2(x, z, s.crate.x, s.crate.z) < 2.2 * 2.2 || d2(x, z, s.drum.x, s.drum.z) < 1.6 * 1.6) continue;
      const p = Peds.spawnAt(x, z, { state: 'stand', tag: 'fights', noMind: true, force: true, h: a + Math.PI, look: { wealth: R() < 0.7 ? 0 : 1 } });
      if (!p) continue;
      p.standH = Math.atan2(s.x - x, s.z - z); p.wantH = p.standH; p.curious = false; p.home = { x, z };
      if (R() < 0.25) { p.state = 'film'; p.filmAt = { x: s.x, z: s.z }; p.timer = 1e9; }
      this.crowd.push(p);
    }
    const bk = this.bookie = Peds.spawnAt(s.bookie.x, s.bookie.z, { state: 'stand', tag: 'fights', noMind: true, force: true, look: fillLook({ fem: false, jacket: true, jacketCol: '#2a2622', hat: 'cap', hatCol: '#1a1a1e', wealth: 1, glasses: false }) });
    if (bk) { bk.standH = Math.atan2(s.x - bk.x, s.z - bk.z); bk.wantH = bk.standH; bk.curious = false; }
  },
  unbuild() {
    this.built = false;
    for (const p of this.props) p.visible = false;
    for (const sp of this.site.spots) if (sp.tag === 'fights') sp.tag = null;
    for (const o of [...this.crowd, ...this.after, this.bookie, ...this.cars]) if (o && !o.removed && o !== Player.vehicle) o.remove();
    this.crowd = []; this.after = []; this.cars = []; this.bookie = null;
  },
  // (things a moment later, in game time)
  soon(t, fn) { (this.later || (this.later = [])).push({ t: Game.time + t, fn }); },
  update(dt) {
    const s = this.site;
    if (!s || Game.state !== 'play') return;
    if (this.later && this.later.length) { const due = this.later.filter(q => Game.time >= q.t); this.later = this.later.filter(q => Game.time < q.t); for (const q of due) q.fn(); }
    const P = Player, px = P.vehicle ? P.vehicle.x : P.x, pz = P.vehicle ? P.vehicle.z : P.z, dd = d2(px, pz, s.x, s.z);
    if (!this.built && this.on() && dd < FIGHTS.near * FIGHTS.near && !Missions.active) this.build();
    else if (this.built && !this.bout && (dd > FIGHTS.far * FIGHTS.far || (!this.on() && dd > 90 * 90))) this.unbuild();
    if (!this.built) return;
    // the fire in the drum, the cars' lights on
    if (dd < 120 * 120 && Math.random() < dt * 14) FX.fire(s.drum.x + rand(-0.15, 0.15), s.y + 0.95, s.drum.z + rand(-0.15, 0.15), 0.55);
    if (this.bout) this.tick(dt);
    // the beaten man (or the winner) walks off and joins the crowd, and goes a while later
    for (const p of this.after) {
      if (p.removed) continue;
      if (p.state === 'flee' || p.state === 'fight' || p.state === 'idle') { const a = Math.atan2(p.x - s.x, p.z - s.z), x = s.x + Math.sin(a) * 7.8, z = s.z + Math.cos(a) * 7.8; p.aggro = 0; p.state = 'goto'; p.target = { x, z, then: 'stand' }; p.standH = Math.atan2(s.x - x, s.z - z); }
      p.afterT = (p.afterT || 0) + dt; if (p.afterT > 60 && d2(p.x, p.z, P.x, P.z) > 30 * 30) p.remove();
    }
    this.after = this.after.filter(p => !p.removed);
  },
  // ---------- the bookie ----------
  atBookie() { const b = this.bookie, P = Player; return this.built && !this.bout && b && !b.removed && !P.vehicle && P.state === 'foot' && d2(b.x, b.z, P.x, P.z) < 2.2 * 2.2; },
  promptE(key) { return this.atBookie() ? `${key('E')} Fight night: the bookie` : null; },
  interact() {
    if (!this.atBookie()) return false;
    if (Police.heatLevel > 0) { HUD.toast('"Not with the cops after you. Beat it."'); return true; }
    const S = this.S(), L = FIGHTS.ladder;
    HUD.openShop('custom', {
      title: 'Fight night', sub: S.champ ? '"Champ. Who do you want?"' : `"Six on the card. You're on ${L[Math.min(S.beat, L.length - 1)].nick} next."`,
      items: () => L.map((f, i) => i > S.beat ? null : ({
        id: 'fight' + i, name: `${i + 1}. ${f.name}${i < S.beat ? ' (beaten)' : ''}`, price: f.stake, keepOpen: false,
        desc: `Stake ${fmtMoney(f.stake)}, pays ${fmtMoney(f.stake * 2)}${i === L.length - 1 && !S.champ ? `, and ${fmtMoney(FIGHTS.champ)} to whoever puts the champion down` : ''}. ${['Soft hands, all talk.', 'Hits harder than he looks.', 'Slow, but he just keeps coming.', 'Fast. Watch her hands.', 'Built like a fridge. Don\'t let him land.', 'The champion. Covers up and counters.'][i]}`,
        custom: () => this.start(i),
      })).filter(Boolean),
    });
    return true;
  },
  // ---------- a bout ----------
  start(i) {
    const s = this.site, f = FIGHTS.ladder[i], P = Player, ax = 0, az = 1;
    Arsenal.select('fists');
    // your corner and his, across the ring from each other
    P.place(s.x - ax * 3.0, s.z - az * 3.0, 0);
    const p = Peds.spawnAt(s.x + ax * 3.0, s.z + az * 3.0, { state: 'stand', tag: 'fights', noMind: true, force: true, h: Math.PI, look: fillLook(Object.assign({ sleeve: -0.12, neck: 0.25, shorts: true, glasses: false, phone: false, backpack: false, carry: null, jacket: false }, f.look)) });
    if (!p) return;
    p.tough = true; p.maxHp = p.hp = f.hp; p.fairGame = true; p.curious = false; p.standH = Math.PI; p.wantH = Math.PI;
    this.bout = { i, f, p, t: 0, live: false, out: 0, myHp: P.health, hisHp: p.hp, saw: -1 };
    HUD.big(`Bout ${i + 1}: ${f.nick}`, `${f.name} · stake ${fmtMoney(f.stake)}, pays ${fmtMoney(f.stake * 2)} · fists only, stay in the ring`, 'good');
    this.bell(1);
    this.bars(true);
  },
  tick(dt) {
    const B = this.bout, s = this.site, P = Player, p = B.p;
    B.t += dt;
    if (!B.live && B.t > 2.2) { B.live = true; p.state = 'fight'; p.aggro = 99; this.bell(3); HUD.toast('FIGHT'); }
    if (B.live && !p.ko && !p.rag) {
      p.aggro = 99;
      if (p.state !== 'fight' && p.state !== 'getup') p.state = 'fight';
      // (quicker hands up the card: the gap between his punches)
      if (p.anim.atk) { if (!B.cut) { B.cut = true; p.atkCool *= B.f.cool; } } else B.cut = false;
      // (and covering up when you swing)
      if (P.anim.atk && P.swingId !== B.saw && d2(p.x, p.z, P.x, P.z) < 2.3 * 2.3) { B.saw = P.swingId; if (Math.random() < B.f.block) p.blocking = 0.45; }
      // (he keeps to the ring)
      const pr = Math.hypot(p.x - s.x, p.z - s.z);
      if (pr > FIGHTS.ringR - 0.3) { const k = (pr - FIGHTS.ringR + 0.3) / pr; p.x -= (p.x - s.x) * k; p.z -= (p.z - s.z) * k; }
    }
    // the crowd: a cheer when one lands
    if (p.hp < B.hisHp - 4 || P.health < B.myHp - 4) this.cheer(p.hp < B.hisHp - 4 ? 1 : 0.7);
    B.hisHp = p.hp; B.myHp = P.health;
    this.bars();
    // how it ends
    if (p.removed) return this.end('void');
    if (p.ko || p.hp <= 0) return this.end('won');
    if (Arsenal.armed) return this.end('weapon');
    if (P.vehicle || P.state === 'dead' || Game.over || Missions.active) return this.end('void');
    const pr = Math.hypot(P.x - s.x, P.z - s.z);
    if (!P.rag && pr > FIGHTS.ringR + 1.2) { B.out += dt; if (B.out > 2.5) return this.end('left'); } else B.out = 0;
    if (B.live && B.t > FIGHTS.limit + 2.2) return this.end(P.health / P.maxHealth >= p.hp / p.maxHp ? 'points' : 'pointsLost');
  },
  end(how) {
    const B = this.bout, S = this.S(), f = B.f, p = B.p, P = Player;
    this.bout = null; this.bars(false);
    if (p && !p.removed) { p.aggro = 0; p.blocking = 0; if (!p.rag) { p.state = 'idle'; p.timer = 1; } this.after.push(p); }
    if (how === 'won' || how === 'points') {
      const pay = f.stake * 2; Game.addCash(pay); S.wins++; S.earned += pay;
      if (B.i >= S.beat) S.beat = Math.min(FIGHTS.ladder.length, B.i + 1);
      this.bell(3); this.cheer(1.4, true);
      HUD.big(how === 'won' ? 'Knockout' : 'On points', `${f.nick} ${how === 'won' ? 'is down' : 'loses it to the judges'} after ${Math.round(B.t - 2.2)} s · +${fmtMoney(pay)}`, 'good');
      if (B.i === FIGHTS.ladder.length - 1 && !S.champ) {
        S.champ = true; Game.addCash(FIGHTS.champ); S.earned += FIGHTS.champ;
        this.soon(2.6, () => HUD.big('Champion of the yard', `Bishop's down and the yard's yours · +${fmtMoney(FIGHTS.champ)}`, 'good'));
        if (typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: 'Put the champ down at fight night 🥊 the yard is mine now', likes: 420 });
        if (typeof Live !== 'undefined' && Live.on && Live.say) Live.say('THE CHAMP IS DOWN', null);
      }
    } else if (how === 'lost' || how === 'pointsLost') {
      S.losses++;
      HUD.big(how === 'lost' ? 'Knocked down' : 'On points', `${f.nick} takes it · your ${fmtMoney(f.stake)}'s gone`, 'bad');
      if (p && !p.removed) p.waveT = 2;
      this.cheer(1);
      // (picked up off the ground, not carted off)
      const wake = () => { if (P.state === 'down' || P.state === 'fly' || P.state === 'getup') return this.soon(0.4, wake); P.health = Math.max(P.health, 30); HUD.toast('Somebody hauls you up off the ground'); };
      this.soon(1.5, wake);
    } else if (how === 'left') { S.losses++; HUD.big('Out of the ring', `You walked out · the ${fmtMoney(f.stake)}'s gone`, 'bad'); }
    else if (how === 'weapon') {
      HUD.big('Fight night\'s over', 'A weapon in the ring: everyone scatters', 'bad');
      for (const q of [...this.crowd, this.bookie, p]) if (q && !q.removed && !q.rag) { q.state = 'flee'; q.timer = rand(6, 10); q.flee.x = P.x; q.flee.z = P.z; }
      this.crowd = []; this.bookie = null;
    }
  },
  // the lost bout: the damage he'd have finished you with knocks you down instead (Player.takeHit, below)
  down(A, fx, fz) {
    const P = Player, k = 2.5 + (A ? A.push : 1);
    P.health = 1; P.knock(fx * k, fz * k, 0.8);
    this.end('lost');
  },
  bell(n) {
    if (!Audio.ready) return;
    const t = Audio.ctx.currentTime;
    for (let k = 0; k < n; k++) { Audio.tone(t + k * 0.28, 1480, 0.7, 0.09, 'sine', null, 0.002); Audio.tone(t + k * 0.28, 2960, 0.35, 0.03, 'sine', null, 0.002); }
  },
  cheer(k = 1, big) {
    const s = this.site, now = Game.time;
    if (!big && this.lastCheer && now - this.lastCheer < 0.6) return;
    this.lastCheer = now;
    for (const p of this.crowd) if (!p.removed && Math.random() < (big ? 0.9 : 0.45) * k) p.waveT = big ? 2.4 : 1.2;
    if (Audio.ready) {
      const t = Audio.ctx.currentTime, d = Math.hypot(s.x - camera.position.x, s.z - camera.position.z), v = clamp(1 - d / 90, 0, 1) * 0.05 * k;
      if (v > 0.002) { Audio.noise(t, big ? 2.2 : 0.8, v, 'bandpass', 900, 0.7, 1400); Audio.noise(t + 0.05, big ? 1.6 : 0.6, v * 0.6, 'bandpass', 2100, 1.1, 2600); }
    }
  },
  bars(show) {
    const el = this.el; if (!el) return;
    if (show === false) { el.style.display = 'none'; return; }
    const B = this.bout; if (!B) return;
    if (show) el.style.display = 'flex';
    const P = Player, p = B.p, bar = (k, col, right) => `<div style="width:min(28vw,220px);height:10px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.35);${right ? 'transform:scaleX(-1)' : ''}"><div style="height:100%;width:${Math.round(clamp(k, 0, 1) * 100)}%;background:${col}"></div></div>`;
    const left = Math.max(0, Math.ceil(FIGHTS.limit - Math.max(0, B.t - 2.2)));
    el.innerHTML = `<div style="text-align:right">YOU${bar(P.health / P.maxHealth, '#5fd17a', true)}</div><div style="font-size:20px;min-width:42px;text-align:center">${B.live ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'VS'}</div><div>${B.f.nick.toUpperCase()}${bar(p.hp / p.maxHp, '#e0524a')}</div>`;
  },
  blips() {
    const s = this.site;
    if (!s || !this.on()) return [];
    const S = this.S();
    return [{ x: s.x, z: s.z, glyph: '🥊', color: '#e0524a', small: true, name: 'Fight night', desc: S.champ ? 'The Ironworks yard: you\'re the champion. The bookie\'s there till four.' : `Bare-knuckle fights in an Ironworks yard, 10 at night till 4. See the bookie. Next up: ${FIGHTS.ladder[Math.min(S.beat, 5)].nick}` }];
  },
};
// (the punch that would put you out in a bout puts you on the ground instead: no hospital, just the lost stake)
{
  const orig = Player.takeHit;
  Player.takeHit = function (dmg, att, A, fx, fz, blocked) {
    const B = FightNight.bout;
    if (B && att === B.p) {
      dmg *= B.f.dmg;
      if (!blocked && this.health - dmg <= 0) { FightNight.down(A, fx, fz); return; }
    }
    return orig.call(this, dmg, att, A, fx, fz, blocked);
  };
}
