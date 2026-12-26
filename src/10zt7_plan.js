// ============================================================
// V131: planning a bank job. In your phone (I), "Plan a job": pick one of the banks near you and work through the
// board before you go in:
//  - Scout it: walk past and take a picture of its front with the camera (L). You learn when the cash comes in: the
//    vault holds a quarter more on the day.
//  - The vault code ($12,000, from a teller who owes the wrong people): no manager needed, the vault opens to the code.
//  - Cut the alarm line: the phone-line box on the bank's front wall, E (a few quiet seconds). The silent alarm takes
//    twenty-five seconds longer to get through.
//  - A clean car ($2,500): fresh plates, parked a block or two away, unlocked, on your map. The police lose a car they
//    have nothing on faster.
// Then go in (a gun up in the lobby, as ever). Your partner (V126) still covers the guard. The board clears once the job's
// done or the bank's been hit.
// ============================================================
const PLAN = { code: 12000, car: 2500, scoutR: 45, cutT: 4, vaultK: 1.25, alarmPlus: 25 };
const JobPlan = {
  boxes: new Map(), cut: null,
  S() { return Save.d.plan || null; },
  bank() { const S = this.S(); return S ? Banks.list.find(b => b.id === S.bank) || null : null; },
  start(s) {
    Save.d.plan = { bank: s.id, scouted: false, code: false, wire: false, car: false };
    Save.write();
    HUD.toast(`The job: ${s.bankName}. The board's in your phone.`);
    HUD.hint('plan', 'Scout it with the camera (L), buy the vault code, cut the alarm line on its front wall, get a clean car. Then go in.');
  },
  drop() { const v = this.carV(); if (v && !v.isPlayer && Player.vehicle !== v) v.remove(); this.removeBox(); Save.d.plan = null; Save.write(); },
  // the line box on the bank's front wall: a step along from the door, just off the wall
  boxAt(s) {
    const tx = s.W.tx, tz = s.W.tz, ox = s.out.x - s.door.x, oz = s.out.z - s.door.z, ol = Math.hypot(ox, oz) || 1;
    return { x: s.door.x + tx * 3.2 + ox / ol * 0.25, z: s.door.z + tz * 3.2 + oz / ol * 0.25, h: Math.atan2(ox, oz) };
  },
  showBox(s) {
    if (this.boxes.has(s.id)) return;
    const b = this.boxAt(s), g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.22), new THREE.MeshStandardMaterial({ color: 0x6f7a72, roughness: 0.7, metalness: 0.3 }));
    body.position.y = 1.05; g.add(body);
    const lbl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.01), new THREE.MeshStandardMaterial({ color: 0xe8c84a, roughness: 0.6 }));
    lbl.position.set(0, 1.3, 0.115); g.add(lbl);
    g.position.set(b.x, groundHeight(b.x, b.z), b.z); g.rotation.y = b.h;
    scene.add(g); this.boxes.set(s.id, g);
  },
  removeBox() { for (const [, g] of this.boxes) scene.remove(g); this.boxes.clear(); },
  carV() { const S = this.S(); if (!S || !S.car) return null; return Vehicles.list.find(v => v.planCar && !v.removed && !v.dead) || null; },
  // ---------- the camera: scouting ----------
  onPhoto() {
    const S = this.S(), s = this.bank(); if (!S || !s || S.scouted) return false;
    const P = Player, d = Math.hypot(s.door.x - P.x, s.door.z - P.z);
    if (d > PLAN.scoutR) return false;
    // (the lens on its front: the camera looking at the door)
    const cx = camera.position.x, cz = camera.position.z, fx = s.door.x - cx, fz = s.door.z - cz, fl = Math.hypot(fx, fz) || 1;
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    if ((dir.x * fx + dir.z * fz) / (fl * (Math.hypot(dir.x, dir.z) || 1)) < 0.75) return false;
    S.scouted = true; Save.write();
    HUD.toast(`Scouted: the cash comes in Thursday mornings, the guard takes his break at eleven. The vault will hold a quarter more.`);
    return true;
  },
  // ---------- the job itself (Banks.start / tick read these) ----------
  forBank(s) { const S = this.S(); return S && S.bank === s.id ? S : null; },
  onStart(J) {
    const S = this.forBank(J.s); if (!S) return;
    J.plan = S;
    if (S.scouted) J.vaultCash = Math.round(J.vaultCash * PLAN.vaultK / 100) * 100;
    if (S.wire) J.alarm += PLAN.alarmPlus;
    const bits = [S.scouted && 'scouted', S.code && 'the code', S.wire && 'the alarm line cut', S.car && 'a clean car round the corner'].filter(Boolean);
    if (bits.length) Game.later(1.6, () => HUD.toast(`The plan: ${bits.join(', ')}.`));
  },
  // the vault door's keypad: with the code, step up to it and it opens
  codeTick(J) {
    const S = J.plan; if (!S || !S.code || J.vault !== 'shut') return;
    const s = J.s, lx = Banks.local(s, Player.x, Player.z);
    if (lx && Math.hypot(lx[0] - s.plan.vx - 0.55, lx[1] - s.plan.vz - 0.5) < 2.2) { J.vault = 'opening'; J.openT = 0; HUD.toast('You punch in the code. The bolts draw back.'); }
  },
  onFinish(J) {
    if (!J.plan) return;
    if (J.emptied || J.take > 0) { HUD.toast(J.plan.car ? 'The job\'s done. The clean car\'s round the corner.' : 'The job\'s done.'); const v = this.carV(); this.removeBox(); Save.d.plan = null; if (v) v.planCar = 'used'; Save.write(); }
  },
  // ---------- E: the line box ----------
  nearBox() {
    const S = this.S(), s = this.bank(); if (!S || !s || S.wire || Player.vehicle || Player.state !== 'foot') return null;
    const b = this.boxAt(s); return d2(b.x, b.z, Player.x, Player.z) < 1.6 * 1.6 ? b : null;
  },
  prompt(key) { if (this.cut) return `Cutting the alarm line…`; return this.nearBox() ? `${key('E')} Cut the alarm line` : null; },
  interact() { if (this.cut || !this.nearBox()) return false; this.cut = { t: 0, x: Player.x, z: Player.z }; Audio.click && Audio.click(); return true; },
  update(dt) {
    if (Game.state !== 'play' || !Game.started) return;
    const S = this.S(), s = this.bank();
    if (S && !s) { this.drop(); return; }
    if (S && s && !S.wire && d2(s.door.x, s.door.z, Player.x, Player.z) < 200 * 200) this.showBox(s); else if (this.boxes.size && (!S || S.wire)) this.removeBox();
    const C = this.cut;
    if (C) {
      if (Math.hypot(Player.x - C.x, Player.z - C.z) > 1 || Player.state !== 'foot') { this.cut = null; HUD.progress(null); return; }
      C.t += dt; HUD.progress(C.t / PLAN.cutT);
      if (C.t >= PLAN.cutT) {
        this.cut = null; HUD.progress(null);
        S.wire = true; Save.write();
        HUD.toast('Line cut. Their silent alarm will take a while to get through.');
        // (anyone who saw that thinks it's odd, and the street remembers)
        if (Police.witnessed(Player.x, Player.z)) Police.addHeat(1, 1, null, Mask.on);
      }
    }
  },
  // the police lose a clean car faster (Police.update reads this)
  evadeK() { const v = Player.vehicle; return v && v.planCar ? 1.5 : 1; },
  // ---------- the board (the phone) ----------
  phoneRow(D, P, opt) { const s = this.bank(); opt({ text: s ? `The job: ${s.bankName}` : 'Plan a job', fn: () => { P.view = 'plan'; D.renderPhone(); } }, s ? this.progressText() : 'A bank, worked out before you go in'); },
  progressText() { const S = this.S(); if (!S) return ''; const n = [S.scouted, S.code, S.wire, S.car].filter(Boolean).length; return `${n} of 4 ready`; },
  phoneView(D, P, add, opt) {
    const S = this.S(), s = this.bank();
    if (!S || !s) {
      add('phH', 'Plan a job');
      add('phDs', 'Pick a bank. Work out the job before you go in.');
      const near = Banks.list.filter(b => !Banks.closed(b)).map(b => ({ b, d: Math.hypot(b.door.x - Player.x, b.door.z - Player.z) })).sort((a, c) => a.d - c.d).slice(0, 3);
      for (const { b, d } of near) opt({ text: b.bankName, fn: () => { this.start(b); D.renderPhone(); } }, `${Units.long(d / 1000)} away`);
      opt({ text: 'Back', fn: () => D.phBack() });
      return;
    }
    add('phH', s.bankName);
    add('phDs', `The board. ${this.progressText()}.`);
    const mark = b => (b ? '✓ ' : '○ ');
    opt({ text: mark(S.scouted) + 'Scout it', fn: () => { this.gps(s); D.closePhone(); }, dis: S.scouted }, S.scouted ? 'Done: the vault holds a quarter more on the day' : 'Take a picture of its front with the camera (L). GPS there');
    opt({ text: mark(S.code) + `The vault code (${fmtMoney(PLAN.code)})`, fn: () => { if (!Money.pay(PLAN.code)) { HUD.toast('Not enough money for the code.'); return; } S.code = true; Save.write(); HUD.toast('"Six digits. Don\'t write it down." The vault opens without the manager.'); D.renderPhone(); }, dis: S.code || !Money.can(PLAN.code) }, S.code ? 'Bought: step up to the vault door' : 'From a teller who owes the wrong people');
    opt({ text: mark(S.wire) + 'Cut the alarm line', fn: () => { this.gps(s); D.closePhone(); }, dis: S.wire }, S.wire ? 'Cut: the silent alarm will be slow' : 'The grey box on its front wall, by the door. GPS there');
    opt({ text: mark(S.car) + `A clean car (${fmtMoney(PLAN.car)})`, fn: () => { if (this.placeCar(s)) D.closePhone(); }, dis: S.car || !Money.can(PLAN.car) }, S.car ? 'Waiting round the corner, on your map' : 'Fresh plates, parked a block or two away');
    opt({ text: 'Call it off', fn: () => { this.drop(); D.renderPhone(); } }, 'Forget this one');
    opt({ text: 'Back', fn: () => D.phBack() });
  },
  gps(s) { HUD.setWaypoint({ x: s.out.x, z: s.out.z, name: s.bankName }); },
  placeCar(s) {
    const S = this.S();
    let q = null;
    for (let k = 0; k < 20 && !q; k++) { const c = Missions.ringPointAround(s.out.x, s.out.z, 55, 110); if (c && c.b) q = c; }
    if (!q) { HUD.toast('Nowhere to leave it near there right now. Try again.'); return false; }
    if (!Money.pay(PLAN.car)) return false;
    const v = Vehicles.spawn(pick(['sedan', 'compact', 'suv']), q.x, q.z, q.h || 0, { parked: true });
    v.planCar = true; v.sec = 'modern'; v.locked = false; v.alarm = false; v.tracker = false; v.owned = false;
    S.car = true; Save.write();
    HUD.toast(`A ${v.t.name} with fresh plates, a block or two from the bank. Unlocked.`);
    return true;
  },
  blips() {
    const out = [], s = this.bank(), v = this.carV(), S = this.S();
    if (s) out.push({ x: s.out.x, z: s.out.z, glyph: '!', color: '#ff7a5a', name: `The job: ${s.bankName}`, desc: this.progressText() });
    if (s && S && !S.wire) { const b = this.boxAt(s); out.push({ x: b.x, z: b.z, color: '#e8c84a', small: true, name: 'The alarm line', desc: 'E at the box to cut it' }); }
    if (v) out.push({ x: v.cx, z: v.cz, car: true, color: '#9ae8b0', small: true, name: 'The clean car', desc: 'Fresh plates: the police know nothing about it' });
    return out;
  },
};
