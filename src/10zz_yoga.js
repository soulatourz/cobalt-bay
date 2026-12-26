// ============================================================
// V82: sunrise yoga on Sandline beach, every morning from 7 till 8 (dry days). A dozen mats in rows on the sand
// facing the sea, the instructor on hers at the front, a little speaker playing something slow. The class moves
// together through the poses (mountain, a forward fold, warrior, tree, a side stretch, and back), the instructor
// calling them. E on a free mat ($10, pay the instructor) and you join in for the rest of the hour: the poses with
// everyone, the sea and the sunrise, and you feel better for it (health, and the night before wears off).
// ============================================================
const YOGA = { x: 352, z: BEACH_Z0 + 5, hours: [7, 8], price: 10, rows: 3, cols: 5 };
POSES.yMountain = mkPose({ aFl0: -2.9, aAb0: 0.15, eFl0: -0.05, aFl1: -2.9, aAb1: 0.15, eFl1: -0.05, nX: -0.25 });
POSES.yFold = mkPose({ bodyPitch: 1.45, nX: 0.2, aFl0: -1.35, eFl0: 0, aFl1: -1.35, eFl1: 0, hipY: -0.04 });
POSES.yWarrior = mkPose({ hipY: -0.2, lFl0: -0.75, kFl0: 0.85, lFl1: 0.5, kFl1: 0.05, lAb0: 0.3, lAb1: 0.3, aFl0: -0.15, aAb0: 1.55, eFl0: 0, aFl1: -0.15, aAb1: 1.55, eFl1: 0 });
POSES.yTree = mkPose({ lFl1: -0.9, lAb1: 1.0, kFl1: 2.0, aFl0: -2.8, aAb0: -0.1, eFl0: -0.5, aFl1: -2.8, aAb1: -0.1, eFl1: -0.5 });
POSES.ySide = mkPose({ aFl0: -2.9, aAb0: 0.4, eFl0: -0.1, aFl1: -0.3, aAb1: 0.35, eFl1: -0.2, bodyRoll: 0.35, nX: -0.1 });
const YOGA_FLOW = [['yMountain', 'Breathe in, arms up: mountain'], ['yFold', 'And fold forward, let the head hang'], ['yWarrior', 'Step back: warrior. Strong legs'], ['yTree', 'Tree pose. Find a point and hold it'], ['ySide', 'Reach up and over: a side stretch'], ['yMountain', 'Back to mountain. Breathe']];
const Yoga = {
  built: false, peds: [], mats: [], me: null, step: 0, stepT: 0,
  isOn() { const h = Time.hour; return h >= YOGA.hours[0] && h < YOGA.hours[1] && Weather.rain < 0.2; },
  init() {
    const y0 = groundHeight(YOGA.x, YOGA.z), B = new PBRBuilder();
    const cols = ['#7ab8a8', '#c87aa8', '#e8b84a', '#6a8ac8', '#d86a5a', '#8ac87a'];
    this.mats = [];
    for (let r = 0; r < YOGA.rows; r++) for (let c = 0; c < YOGA.cols; c++) {
      const x = YOGA.x + (c - (YOGA.cols - 1) / 2) * 2.2, z = YOGA.z + 1.6 - r * 2.6;
      B.box(x - 0.32, x + 0.32, groundHeight(x, z) + 0.005, groundHeight(x, z) + 0.02, z - 0.9, z + 0.9, _c(cols[(r * 5 + c) % cols.length]), RM.fabric);
      this.mats.push({ x, z, h: 0, free: r === YOGA.rows - 1 && c === 1 });
    }
    // the instructor's mat at the front, facing the class, and a little speaker
    const ix = YOGA.x, iz = YOGA.z + 5;
    B.box(ix - 0.32, ix + 0.32, y0 + 0.005, y0 + 0.02, iz - 0.9, iz + 0.9, _c('#f2efe6'), RM.fabric);
    B.box(ix + 1.2, ix + 1.45, y0, y0 + 0.4, iz - 0.15, iz + 0.15, _c('#2a2c30'), RM.plastic);
    this.inst = { x: ix, z: iz };
    this.mesh = new THREE.Mesh(B.build(), pbrMaterial({ key: 'yoga' })); this.mesh.receiveShadow = true; this.mesh.visible = false; scene.add(this.mesh);
  },
  update(dt) {
    if (!this.mesh) return;
    const near = Math.hypot(Player.x - YOGA.x, Player.z - YOGA.z) < 220, on = (near && this.isOn()) || !!this.me;
    if (on !== this.built) { this.built = on; this.mesh.visible = on; if (on) this.build(); else this.clear(); }
    if (!this.built) return;
    // the flow: a pose every six seconds, everyone together
    this.stepT -= dt;
    if (this.stepT <= 0) {
      this.stepT = 6; this.step = (this.step + 1) % YOGA_FLOW.length;
      if (this.me || Math.hypot(Player.x - YOGA.x, Player.z - YOGA.z) < 25) {
        // (her next call, now: not queued up behind the last one)
        HUD.subQueue = HUD.subQueue.filter(s => s.who !== 'Instructor');
        if (HUD.subT > 0 && /^Instructor/.test(HUD.el.sub.textContent)) HUD.subT = 0.01;
        HUD.say('Instructor', YOGA_FLOW[this.step][1], 4.5);
      }
    }
    const pose = POSES[YOGA_FLOW[this.step][0]], k = clamp((6 - this.stepT) / 1.2, 0, 1);
    for (const p of this.peds) if (!p.removed) { p.anim.over = pose; p.anim.overW = 0.35 + 0.65 * k; }
  },
  build() {
    this.peds = [];
    const L = fillLook({ fem: true, shirt: '#f2efe6', pants: '#2a2c30', jacket: false, hat: false, carry: null, phone: false, backpack: false, wealth: 1 });
    const t = Peds.spawnAt(this.inst.x, this.inst.z, { state: 'stand', tag: 'yoga', noMind: true, h: Math.PI, look: L });
    if (t) { t.standH = Math.PI; t.timer = 1e9; t.keepOver = true; t.curious = false; this.peds.push(t); }
    for (const m of this.mats) {
      if (m.free || Math.random() < 0.15) continue;
      const p = Peds.spawnAt(m.x, m.z, { state: 'stand', tag: 'yoga', noMind: true, h: 0, look: fillLook({ shirt: pick(['#f2efe6', '#7ab8a8', '#c87aa8', '#2a2c30', '#e8b84a']), pants: pick(['#2a2c30', '#16171a', '#5a5f66']), shorts: Math.random() < 0.3, jacket: false, hat: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
      if (p) { p.standH = 0; p.timer = 1e9; p.keepOver = true; p.curious = false; this.peds.push(p); }
    }
  },
  clear() { for (const p of this.peds) if (!p.removed) p.remove(); this.peds = []; },
  freeMat() { return this.mats.find(m => m.free); },
  atMat() { const m = this.freeMat(); return this.built && !this.me && !Player.vehicle && Player.state === 'foot' && m && Math.hypot(Player.x - m.x, Player.z - m.z) < 1.6; },
  prompt(key) { return this.atMat() ? `${key('E')} Join the sunrise yoga class ($${YOGA.price})` : null; },
  interact() {
    if (!this.atMat()) return false;
    if (!Money.pay(YOGA.price)) { HUD.toast('Not enough money'); return true; }
    Audio.cash && Audio.cash();
    const m = this.freeMat();
    this.me = { t: 0 };
    // (into something to stretch in: a fitted top, leggings or shorts, bare feet on the mat)
    Kit.on('yoga', Player.look && Player.look.fem ? { shirt: '#2a3a4a', pants: '#16171a', long: true, straight: true, shorts: false, shoe: 'none', sleeve: -0.12, neck: 1.2 } : { shirt: '#5a7a8a', pants: '#2a2c30', shorts: true, pantLen: 0.3, looseShorts: true, long: false, straight: false, shoe: 'none' });
    Acts.start({ name: 'Yoga', smooth: true, steps: [{
      label: 'Sunrise yoga', dur: 1e9, x: m.x, z: m.z, h: 0, cam: Math.PI * 0.82, pitch: 0.12,
      drive: (a, dt) => { this.me.t += dt; const pose = POSES[YOGA_FLOW[this.step][0]], k = clamp((6 - this.stepT) / 1.2, 0, 1); a.over = pose; a.overW = 0.35 + 0.65 * k; Time.addHours(dt / 60 * 0.8); if (!this.isOn() && this.me.t > 4) Acts.cur.endAt = 0; return 0; },
      prompt: (key) => `Sunrise yoga · ${YOGA_FLOW[this.step][1]} &nbsp; ${key('E')} Roll up your mat`,
    }], done: () => { Kit.off('yoga'); this.done(); } });
    HUD.say('Instructor', 'Welcome! Grab that mat, just follow along.', 3.5);
    return true;
  },
  done() {
    const M = this.me; this.me = null;
    const mins = Math.round((M ? M.t : 0) * 0.8);
    Player.health = Math.min(Player.maxHealth || 100, Player.health + 10 + Math.min(20, mins));
    Player.tipsy = 0;
    const Y = Save.d.yoga = (Save.d.yoga || 0) + 1; Save.write();
    HUD.toast(mins > 3 ? `${mins} minutes of yoga with the sea in front of you. Loose, awake, calm` : 'You roll up your mat');
    void Y;
  },
};
