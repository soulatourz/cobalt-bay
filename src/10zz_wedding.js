// ============================================================
// V91: getting married. Buy an engagement ring at any jeweller's ($8,500: at the counter by the door). On a date
// with your partner, at the door at the end of the night, get down on one knee. If it's right (how close you are,
// how the night went) they say yes, and the wedding's set for the Saturday after, at half past five on Sandline
// beach. On the day: white chairs in rows on the sand, an aisle to an arch of flowers with the sea behind it, the
// guests in their seats, the officiant. Be there by half past five and E at the arch ($15,000 for the day): you wait
// at the arch, the music starts, everyone stands, and they come down the aisle to you. The vows, the rings, the
// kiss, confetti and cheering. Married. (And it's a Saturday: the fireworks over the bay are at half past nine.)
// Miss it and they won't be pleased; the wedding moves to the Saturday after.
// ============================================================
// holding hands at the arch, facing each other
POSES.wedHands = mkPose({ nX: 0.06, aFl0: -0.55, aAb0: 0.02, aYw0: 0.25, eFl0: -0.45, tw0: 0.6, aFl1: -0.55, aAb1: 0.02, aYw1: 0.25, eFl1: -0.45, tw1: 0.6 });
// the suit for the day (yours, and theirs if it's a suit)
const WED_SUIT = { jacket: true, jacketCol: '#16171a', shirt: '#f7f4ee', pants: '#16171a', long: true, straight: true, shorts: false, hat: false, carry: null, phone: false, backpack: false, shoe: 'dress', shoes: '#0e0e10', sole: '#0e0e10', belt: '#0e0e10' };
const WEDDING = { ring: 8500, cost: 15000, day: 5, start: 17.5, open: 15.5, close: 20, x: 385, z0: BEACH_Z0 + 2.5, z1: BEACH_Z0 + 14 };
const Wedding = {
  built: false, peds: [], cer: null,
  S() { return (Save.d.wedding = Save.d.wedding || { ring: 0 }); },
  // ---------- the ring ----------
  buyRing() {
    const W = this.S();
    if (W.ring) { HUD.toast('You\'ve already got the ring. Now you just need to ask'); return; }
    if (!Money.pay(WEDDING.ring)) { HUD.toast('Not enough money'); return; }
    Audio.cash && Audio.cash();
    W.ring = 1; Save.write();
    HUD.big('The ring', 'A diamond solitaire in a little velvet box. Ask at the door at the end of a date', 'good');
  },
  // ---------- asking ----------
  partner() { const W = this.S(); return W.pid ? Dating.S.people.find(c => c.pid === W.pid && !c.gone) || null : null; },
  canPropose(c) { const W = this.S(); return !!W.ring && c && c.stage === 'partner' && !c.engaged && !c.married && !W.pid; },
  propose(Dt, T, D, c) {
    T.said.proposed = true;
    const P = Player;
    P.anim.over = POSES.crankKneel; P.anim.overW = 1; this.kneelT = 3.2;
    Dt.you(`${c.name}... will you marry me?`, () => {
      const yes = c.rel + (D.mood || 50) * 0.3 >= 82;
      if (yes) {
        const W = this.S(); W.ring = 0; W.pid = c.pid; W.day = this.nextSaturday(); W.told = -1;
        c.engaged = true; c.rel = Math.min(100, c.rel + 12);
        Dt.say(pick(['Yes! Yes, of course yes!', 'Oh my god. Yes. Yes!', 'I thought you\'d never ask. Yes!']));
        Dt.news = [`You and ${c.name} are engaged`, `The wedding: ${this.dayName(W.day)} at half past five on Sandline beach. Don't be late`];
      } else {
        Dt.say(pick(['I... I love you, but I\'m not ready. Not yet.', 'Oh. Wow. Can we... can we talk about this another time?']));
        c.rel = Math.max(0, c.rel - 6);
      }
      Save.write(); Dt.renderTalk();
    });
  },
  nextSaturday() { const d = Save.d.day || 0; for (let k = 2; k < 10; k++) if (((d + k) % 7 + 7) % 7 === WEDDING.day) return d + k; return d + 7; },
  dayName(day) { const n = day - (Save.d.day || 0); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 7 ? `this ${WEEKDAYS[((day % 7) + 7) % 7]}` : `${WEEKDAYS[((day % 7) + 7) % 7]} week`; },
  // ---------- every frame ----------
  update(dt) {
    if (this.kneelT > 0) { this.kneelT -= dt; if (this.kneelT <= 0 && Player.anim.over === POSES.crankKneel) { Player.anim.over = null; Player.anim.overW = 0; } }
    if (this.suitOn && !this.cer && Math.hypot(Player.x - WEDDING.x, Player.z - WEDDING.z1) > 90 && !Player.vehicle) { this.dressMe(this.suitOn); this.suitOn = null; }
    const W = Save.d.wedding;
    if (!W || !W.pid || W.done) { if (this.built && !this.cer && !this.suitOn) this.clear(); return; }
    const c = this.partner();
    if (!c) { W.pid = null; return; }
    const day = Save.d.day || 0, h = Time.hour;
    // the morning of: a reminder
    if (day === W.day && h >= 8 && W.told !== day) { W.told = day; HUD.big('Your wedding day', `${c.name}, half past five on Sandline beach. The caterers want $${WEDDING.cost.toLocaleString()}`, 'good'); }
    // missed it
    if ((day > W.day || (day === W.day && h >= WEDDING.close)) && !this.cer) {
      c.rel = Math.max(0, c.rel - 25); W.day = this.nextSaturday(); W.told = -1; Save.write();
      HUD.big('You missed your wedding', `${c.name} waited at the arch. It's moved to ${this.dayName(W.day)}, if you're lucky`, 'bad');
      return;
    }
    const on = day === W.day && h >= WEDDING.open && h < WEDDING.close && Math.hypot(Player.x - WEDDING.x, Player.z - WEDDING.z1) < 350;
    if (on !== this.built) { if (on) this.build(c); else if (!this.cer) this.clear(); }
    if (this.cer) this.tick(dt);
  },
  // ---------- the setting ----------
  build(c) {
    this.built = true;
    const x = WEDDING.x, y0 = groundHeight(x, WEDDING.z1), B = new PBRBuilder(), wh = _c('#f6f3ea'), A = WEDDING.z1;
    // the arch: two posts and a curve, flowers along it
    for (const s of [-1, 1]) B.cyl(x + s * 1.3, A, 0.06, 0.06, y0, y0 + 2.6, wh, RM.wood, 6);
    for (let i = 0; i <= 12; i++) { const t = i / 12, ax = x - 1.3 + 2.6 * t, ay = y0 + 2.6 + Math.sin(t * Math.PI) * 0.6; B.box(ax - 0.12, ax + 0.12, ay - 0.06, ay + 0.06, A - 0.06, A + 0.06, wh, RM.wood); }
    const fl = ['#ffffff', '#f2b8c8', '#e8789a', '#f6e2a8'];
    for (let i = 0; i < 150; i++) { const t = Math.random(), side = Math.random() < 0.55, ax = side ? x + (Math.random() < 0.5 ? -1.3 : 1.3) : x - 1.3 + 2.6 * t, ay = side ? y0 + 1.0 + Math.random() * 1.7 : y0 + 2.6 + Math.sin(t * Math.PI) * 0.6; if (i % 3 === 0) B.geo(new THREE.SphereGeometry(0.07, 5, 4).scale(1.4, 0.5, 1.2), new THREE.Matrix4().makeRotationY(Math.random() * 3).setPosition(ax + rand(-0.12, 0.12), ay + rand(-0.1, 0.1), A + rand(-0.14, 0.14)), _c('#4a7a3a'), RM.fabric); B.geo(new THREE.SphereGeometry(0.045 + Math.random() * 0.035, 7, 5), new THREE.Matrix4().makeTranslation(ax + rand(-0.08, 0.08), ay + rand(-0.06, 0.06), A + rand(-0.1, 0.1)), _c(pick(fl)), RM.fabric); }
    // the aisle: a white runner up the sand to the arch, petals on it
    B.box(x - 0.6, x + 0.6, y0 + 0.01, y0 + 0.02, WEDDING.z0, A - 0.5, wh, RM.fabric);
    for (let i = 0; i < 60; i++) B.box(x + rand(-0.55, 0.55), x + rand(-0.55, 0.55) + 0.05, y0 + 0.021, y0 + 0.024, WEDDING.z0 + rand(0, A - 0.5 - WEDDING.z0), 0 + WEDDING.z0 + rand(0, A - 0.5 - WEDDING.z0) + 0.05, _c(pick(fl)), RM.fabric);
    // the chairs: two blocks of white folding chairs, five rows, facing the arch
    this.seats = [];
    for (let r = 0; r < 5; r++) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const cx = x + s * (1.3 + k * 0.75), cz = WEDDING.z0 + 1.6 + r * 1.5, sy = groundHeight(cx, cz);
      B.box(cx - 0.22, cx + 0.22, sy + 0.44, sy + 0.48, cz - 0.22, cz + 0.22, wh, RM.plastic);
      B.box(cx - 0.22, cx + 0.22, sy + 0.48, sy + 0.95, cz - 0.24, cz - 0.21, wh, RM.plastic);
      for (const lx of [-0.18, 0.18]) for (const lz of [-0.18, 0.18]) B.box(cx + lx - 0.02, cx + lx + 0.02, sy, sy + 0.44, cz + lz - 0.02, cz + lz + 0.02, wh, RM.plastic);
      this.seats.push({ x: cx, z: cz + 0.05, y: sy, s });
    }
    this.mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'wedding' })); this.mesh.castShadow = true; scene.add(this.mesh);
    // the guests in their seats (three in four of them), the officiant at the arch, your partner waiting at the back
    this.peds = [];
    for (const st of this.seats) {
      if (Math.random() < 0.25) continue;
      const p = Peds.spawnAt(st.x, st.z, { state: 'sky', tag: 'wedding', noMind: true, h: 0, look: fillLook({ jacket: Math.random() < 0.5, jacketCol: pick(['#23262c', '#2a3a6a', '#4a4a52', '#6a5a4a']), shirt: pick(['#f2efe6', '#e8b8c8', '#a8c8e8', '#f2e2a8', '#c8e8c8']), hat: false, carry: null, phone: false, backpack: false, wealth: 2 }) });
      if (p) { p.fixY = st.y; p.wantH = 0; p.keepOver = true; p.curious = false; p.wedSeat = st; p.anim.over = POSES.cine; p.anim.overW = 1; this.peds.push(p); }
    }
    const o = Peds.spawnAt(x, A + 0.6, { state: 'sky', tag: 'wedding', noMind: true, h: Math.PI, look: fillLook({ jacket: true, jacketCol: '#16171a', shirt: '#f2efe6', hat: false, carry: null, phone: false, backpack: false, wealth: 2 }) });
    if (o) { o.fixY = groundHeight(x, A + 0.6); o.wantH = Math.PI; o.keepOver = true; this.officiant = o; this.peds.push(o); }
    // (dressed for it: a white dress, or a dark suit)
    const look = JSON.parse(JSON.stringify(c.look));
    if (look.fem) Object.assign(look, { dress: true, skirt: 'midi', shirt: '#f7f4ee', skirtCol: '#f7f4ee', jacket: false, shorts: false, hat: false, carry: null, phone: false, backpack: false, shoe: 'flat' });
    else Object.assign(look, WED_SUIT);
    const q = Peds.spawnAt(x + 0.2, WEDDING.z0 - 1.5, { state: 'sky', tag: 'wedding', noMind: true, h: 0, look });
    if (q) { q.fixY = groundHeight(x, WEDDING.z0 - 1.5); q.wantH = 0; q.keepOver = true; this.mate = q; this.peds.push(q); }
    this.askAt = { x: x - 0.6, z: A - 1.0 };
  },
  clear() {
    this.built = false;
    for (const p of this.peds) if (!p.removed) p.remove();
    this.peds = []; this.officiant = null; this.mate = null;
    if (this.mesh) { scene.remove(this.mesh); this.mesh = null; }
  },
  atArch() { return this.built && !this.cer && !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - this.askAt.x, Player.z - this.askAt.z) < 2.2; },
  prompt(key) {
    if (!this.atArch()) return null;
    const c = this.partner();
    if (Time.hour < WEDDING.start - 0.25) return `The wedding's at half past five. ${c ? c.name : 'They'}'ll be here soon`;
    return `${key('E')} Get married ($${WEDDING.cost.toLocaleString()} for the day)`;
  },
  interact() {
    if (!this.atArch() || Time.hour < WEDDING.start - 0.25) return false;
    if (!Money.pay(WEDDING.cost)) { HUD.toast(`The caterers want paying first ($${WEDDING.cost.toLocaleString()})`); return true; }
    Audio.cash && Audio.cash();
    this.ceremony();
    return true;
  },
  // ---------- the ceremony ----------
  ceremony() {
    const c = this.partner(), x = WEDDING.x, A = WEDDING.z1, me = { x: x - 0.55, z: A - 0.4 }, them = { x: x + 0.55, z: A - 0.4 };
    const C = this.cer = { t: 0, ph: 'wait', c };
    // (into your suit, behind the dunes: the fade covers it)
    C.myLook = Player.look; this.dressMe(Object.assign({}, Player.look, WED_SUIT));
    const name = c.name, pr = Dating.pron(c);
    const say = (who, line, d) => HUD.say(who, line, d);
    Acts.start({ name: 'The wedding', smooth: true, cutIn: true, end: { x: x - 1.2, z: A - 2.5, h: Math.PI }, steps: [
      { label: 'Waiting at the arch', dur: 5, x: me.x, z: me.z, h: Math.PI, cam: 0.35, pitch: 0.12, view: { dist: 9, ty: 1.4 },
        enter: () => { C.ph = 'wait'; this.music(0); say('Officiant', 'Everyone, please rise.', 3); for (const p of this.peds) if (p.wedSeat) { p.anim.over = null; p.anim.overW = 0; } } },
      { label: 'Down the aisle', dur: 11, x: me.x, z: me.z, h: Math.PI, cam: Math.PI * 0.08, pitch: 0.08, view: { dist: 5, ty: 1.5 },
        enter: () => { C.ph = 'aisle'; this.music(1); const q = this.mate; if (q && !q.removed) { q.state = 'goto'; q.fixY = undefined; q.speed = 0.75; q.timer = 1e9; q.target = { x: C.them.x, z: C.them.z + 0.6 }; } } },
      { label: 'The vows', dur: 13, x: me.x, z: me.z, h: Math.PI / 2, cam: Math.PI - 0.25, pitch: 0.1, view: { dist: 4.6, ty: 1.5 },
        drive: (a) => { a.over = POSES.wedHands; a.overW = 1; return 0; },
        enter: () => { C.ph = 'vows'; for (const p of this.peds) if (p.wedSeat) { p.anim.over = POSES.cine; p.anim.overW = 1; }
          say('Officiant', 'We\'re gathered here, by the sea, to see these two promise themselves to each other.', 4);
          Game.later(4.2, () => this.cer && say(name, pick(['I promise to love you on the good days and the hard ones, and to always come back to you.', 'You make everything better. I promise to spend my whole life showing you that.', 'From the first time we met, I knew. I promise you everything I have.']), 4.5));
          Game.later(8.8, () => this.cer && say('You', pick(['I promise to be there, every single day. You\'re my home.', 'I promise to love you, laugh with you, and never stop choosing you.', 'Whatever comes, we face it together. I promise.']), 4)); } },
      { label: 'The kiss', dur: 5, x: me.x, z: me.z, h: Math.PI / 2, cam: Math.PI + 0.35, pitch: 0.06, view: { dist: 3.4, ty: 1.5 },
        enter: () => { C.ph = 'kiss'; say('Officiant', `By the power vested in me... I now pronounce you married! You may kiss ${pr.obj}!`, 4); Game.later(1.5, () => { if (this.cer) { this.cheer(); this.confetti(); for (const p of this.peds) if (p.wedSeat) { p.anim.over = null; p.anim.overW = 0; p.waveT = 3; } } }); },
        drive: (a) => { a.over = POSES.embrace; a.overW = 1; return 0; } },
    ], done: () => this.married() });
    C.me = me; C.them = them;
  },
  tick(dt) {
    const C = this.cer, q = this.mate, x = WEDDING.x;
    C.t += dt;
    if (!q || q.removed) return;
    // your partner: at the back, then down the aisle to you, then facing you
    if (C.ph === 'aisle') {
      // (walking down the aisle; held to it, at a wedding pace)
      if (q.state === 'goto') { q.x = lerp(q.x, x + 0.2, Math.min(1, dt * 2)); if (q.target && q.z > q.target.z - 0.2) q.state = 'sky'; }
      if (q.state !== 'goto') { q.fixY = q.y = groundHeight(q.x, q.z); q.wantH = 0; }
      q.anim.over = null; q.anim.overW = 0;
    } else if (C.ph === 'vows' || C.ph === 'kiss') {
      q.state = 'sky'; q.x = C.them.x; q.z = C.them.z; q.h = q.wantH = -Math.PI / 2; q.fixY = q.y = groundHeight(q.x, q.z);
      q.anim.over = C.ph === 'kiss' ? POSES.embrace : POSES.wedHands; q.anim.overW = 1;
    }
    if (this.officiant && !this.officiant.removed) this.officiant.anim.talk = C.ph === 'vows' || C.ph === 'kiss';
  },
  dressMe(L) { if (Player.slot >= 0) Humans.release(Player.slot); Player.look = L; Player.slot = Humans.alloc(L); },
  married() {
    const C = this.cer, c = C && C.c;
    // (back into your own clothes when you leave the beach: the suit stays on for the evening)
    if (C && C.myLook) { const L0 = C.myLook; this.suitOn = L0; }
    this.cer = null;
    const W = this.S();
    if (c) { c.married = true; c.engaged = false; c.rel = 100; }
    W.done = true; W.married = c ? c.pid : null; W.when = Save.d.day || 0;
    Save.write();
    HUD.big('Just married!', c ? `You and ${c.name}. ${Time.hour < 21 && ((Save.d.day || 0) % 7 + 7) % 7 === 5 ? 'Stay on the beach: the fireworks are at half past nine' : 'Congratulations'}` : 'Congratulations', 'good');
    Game.later(30, () => { if (!this.cer) this.clear(); });
  },
  music(part) {
    if (!Audio.ready || !Audio.ctx) return;
    const t0 = Audio.ctx.currentTime, d = Math.hypot(Player.x - WEDDING.x, Player.z - WEDDING.z1), v = clamp(1 - d / 80, 0, 1);
    // a slow, warm processional: the chords held, a simple tune over them
    const chords = part === 0 ? [[60, 64, 67], [57, 60, 64]] : [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62], [60, 64, 67]];
    const tune = part === 0 ? [72, 71] : [72, 74, 76, 74, 72, 71, 72];
    const f = m => 440 * Math.pow(2, (m - 69) / 12);
    chords.forEach((ch, i) => { for (const m of ch) Audio.tone(t0 + i * 1.5, f(m), 1.6, 0.02 * v, 'triangle', null, 0.15); Audio.tone(t0 + i * 1.5, f(tune[i % tune.length]), 1.3, 0.03 * v, 'sine', null, 0.05); });
  },
  cheer() { if (!Audio.ready || !Audio.ctx) return; const t = Audio.ctx.currentTime; Audio.noise(t, 3, 0.07, 'bandpass', 1100, 0.5); for (let i = 0; i < 40; i++) Audio.noise(t + rand(0, 3), 0.04, 0.03, 'bandpass', rand(1500, 2600), 1.2); },
  confetti() {
    const x = WEDDING.x, z = WEDDING.z1 - 0.4, y = groundHeight(x, z) + 2.6;
    const cols = [[1, 1, 1], [1, 0.72, 0.8], [1, 0.9, 0.6], [0.8, 0.9, 1]];
    for (let i = 0; i < 160; i++) { const c = pick(cols); FX.smokeSys.emit(x + rand(-2.5, 2.5), y + rand(0, 1.5), z + rand(-2.5, 1.5), rand(-0.6, 0.6), rand(0.5, 2), rand(-0.6, 0.6), rand(3, 5), 0.06, 0.06, c[0], c[1], c[2], 1, 1.5, 0.6); }
  },
};
