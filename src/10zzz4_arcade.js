// ============================================================
// V196: an arcade on Beacon Pier. Three cabinets against the east rail by the funnel-cake stand, their screens
// running the attract loop: BAY BLASTER. E at one ($1) and the game comes up on the screen in front of you: your
// little ship along the bottom (A and D, or the arrows; Space fires), the drones coming down the screen in their
// rows, swinging out and diving at you, their shots coming back. Clear a wave and the next is quicker. Three ships;
// lose them all and it's GAME OVER, your score against the cabinet's high scores (three initials of the city's
// best, and you). Q walks away.
// ============================================================
const ARC = { price: 1, W: 240, H: 320, lives: 3, x: 857.6, zs: [1017.2, 1018.5, 1019.8] };
POSES.arcade = mkPose({ aFl0: -0.75, eFl0: -0.95, aAb0: 0.1, aFl1: -0.75, eFl1: -0.95, aAb1: 0.1, bodyPitch: 0.12, nX: 0.15 });
const ARC_TOP = [['ZEK', 18450], ['MRL', 12200], ['DEE', 9800], ['ACE', 7400], ['VEX', 5100]];
const Arcade = {
  on: null, el: null, auto: false, cabs: [],
  S() { return Save.d.arcade || (Save.d.arcade = { plays: 0, best: 0 }); },
  init() {
    if (typeof PIER === 'undefined') return;
    const y = PIER.y, B = new PBRBuilder(), body = _c('#1a1a2e'), trim = _c('#ff3aa8'), dark = _c('#0c0c14');
    for (const z of ARC.zs) {
      const x = ARC.x;
      B.box(x - 0.35, x + 0.35, y, y + 1.0, z - 0.42, z + 0.42, body, RM.paint);          // the base and the control panel
      B.box(x - 0.75, x - 0.35, y + 0.85, y + 0.95, z - 0.42, z + 0.42, dark, RM.paint);
      B.box(x - 0.3, x + 0.35, y + 1.0, y + 1.85, z - 0.42, z + 0.42, body, RM.paint);    // the screen housing
      B.box(x - 0.35, x + 0.35, y + 1.85, y + 2.1, z - 0.44, z + 0.44, trim, RM.paint);   // the marquee
      for (const s of [-1, 1]) B.box(x - 0.36, x + 0.36, y, y + 2.1, z + s * 0.43 - 0.012, z + s * 0.43 + 0.012, trim, RM.paint);
      const o = { x0: x - 0.4, x1: x + 0.4, z0: z - 0.45, z1: z + 0.45, h: y + 2.1, kind: 'solid', isBox: true }; City.boxes.push(o); Grid.add(o, o.x0, o.z0, o.x1, o.z1);
      this.cabs.push({ x, z, sx: x - 1.25, sz: z });
    }
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'arcade' })); m.castShadow = true; scene.add(m);
    // the screens (the attract loop, drawn now and then) and the marquee's name
    this.attract = document.createElement('canvas'); this.attract.width = 120; this.attract.height = 160;
    this.attractTex = new THREE.CanvasTexture(this.attract); this.attractTex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.MeshBasicMaterial({ map: this.attractTex });
    const mq = document.createElement('canvas'); mq.width = 256; mq.height = 64; const g = mq.getContext('2d');
    g.fillStyle = '#0c0c14'; g.fillRect(0, 0, 256, 64); g.font = '900 34px "Bungee", "Arial Black", Impact'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#3ad8ff'; g.fillText('BAY BLASTER', 128, 34);
    const mt = new THREE.CanvasTexture(mq); mt.colorSpace = THREE.SRGBColorSpace;
    for (const c of this.cabs) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), scr); s.position.set(c.x - 0.31, y + 1.42, c.z); s.rotation.set(0, -Math.PI / 2, 0); s.rotateX(-0.18); scene.add(s);
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.2), new THREE.MeshBasicMaterial({ map: mt })); q.position.set(c.x - 0.36, y + 1.975, c.z); q.rotation.y = -Math.PI / 2; scene.add(q);
    }
    this.aT = 0; this.drawAttract(0);
  },
  drawAttract(t) {
    const g = this.attract.getContext('2d');
    g.fillStyle = '#05050c'; g.fillRect(0, 0, 120, 160);
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect((i * 37) % 120, (i * 53 + t * 40) % 160, 1, 1); }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { g.fillStyle = ['#ff3aa8', '#ffb547', '#7be093'][r]; g.fillRect(20 + c * 18 + Math.sin(t * 2) * 6, 26 + r * 14, 10, 6); }
    g.fillStyle = '#3ad8ff'; g.fillRect(54 + Math.sin(t * 1.3) * 30, 140, 12, 6);
    g.fillStyle = '#fff'; g.font = '700 10px monospace'; g.textAlign = 'center'; if ((t * 1.5) % 2 < 1.3) g.fillText('INSERT COIN', 60, 100);
    this.attractTex.needsUpdate = true;
  },
  near() { const P = Player; if (this.on || P.vehicle || P.state !== 'foot' || Acts.cur) return null; return this.cabs.find(c => d2(P.x, P.z, c.sx, c.sz) < 1.3 * 1.3) || null; },
  prompt(key) { const c = this.near(); return c ? `${key('E')} Play BAY BLASTER ($${ARC.price}) · high score ${Math.max(ARC_TOP[0][1], this.S().best).toLocaleString()}` : null; },
  interact() {
    const c = this.near(); if (!c) return false;
    if (!Money.pay(ARC.price)) { HUD.toast('You need a dollar for the machine'); return true; }
    Audio.cash && Audio.cash();
    if (!Acts.start({ name: 'Arcade', smooth: true, steps: [{ label: 'BAY BLASTER', dur: 1e9, x: c.sx, z: c.sz, h: Math.PI / 2, y: PIER.y, cam: Math.PI / 2 + Math.PI, pitch: 0.12, noSkip: () => true,
      drive: (a, dt) => { a.over = POSES.arcade; a.overW = 0.8; this.tick(dt); return 0; },
      prompt: (k) => `${k('A')}/${k('D')} Move · ${k('Space')} Fire · ${k('Q')} Walk away` }], done: () => this.stop() })) return true;
    this.start();
    return true;
  },
  start() {
    this.S().plays++;
    this.on = { score: 0, lives: ARC.lives, wave: 0, x: ARC.W / 2, shots: [], bombs: [], foes: [], cool: 0, t: 0, over: 0, dead: 0, stars: Array.from({ length: 40 }, () => [Math.random() * ARC.W, Math.random() * ARC.H, rand(10, 40)]) };
    this.nextWave();
    this.ui(true);
  },
  nextWave() {
    const G = this.on; G.wave++;
    G.foes = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) G.foes.push({ hx: 30 + c * 30, hy: 40 + r * 22, x: 30 + c * 30, y: -20 - r * 22, row: r, dive: null, pts: [50, 30, 20, 10][r] });
    G.form = 0; G.diveT = rand(2.5, 3.5);
  },
  key(code) {
    if (!this.on) return false;
    if (code === 'KeyQ') { if (Acts.cur) Acts.finish(false); return true; }
    if (code === 'Space' || code === 'KeyE') { this.fire(); return true; }
    if (/^(Arrow(Left|Right)|Key[AD])$/.test(code)) return true;
    return false;
  },
  fire() { const G = this.on; if (!G || G.over || G.dead > 0 || G.cool > 0 || G.shots.length >= 3) return; G.shots.push({ x: G.x, y: ARC.H - 24 }); G.cool = 0.22; Audio.beep && Audio.beep(false); },
  tick(dt) {
    const G = this.on; if (!G) return;
    G.t += dt; G.cool -= dt;
    if (G.over) { G.over += dt; if (G.over > 3.5 && Acts.cur) { Acts.finish(false); return; } this.draw(); return; }
    const K = Input.keys, sp = 140;
    // you: along the bottom (or the game playing itself, under the nearest one)
    if (G.dead > 0) { G.dead -= dt; if (G.dead <= 0) G.x = ARC.W / 2; }
    else if (this.auto) {
      const f = G.foes.reduce((b, q) => (!b || Math.abs(q.x - G.x) < Math.abs(b.x - G.x) ? q : b), null);
      const dodge = G.bombs.find(b => b.y > ARC.H - 130 && Math.abs(b.x - G.x) < 16) || G.foes.find(q => q.dive && q.y > ARC.H - 110 && Math.abs(q.x - G.x) < 22);
      const tx = dodge ? G.x + (dodge.x < G.x ? 40 : -40) : f ? f.x : ARC.W / 2;
      G.x += clamp(tx - G.x, -sp * dt, sp * dt);
      if (f && Math.abs(f.x - G.x) < 10) this.fire();
    } else G.x += ((K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0)) * sp * dt;
    G.x = clamp(G.x, 10, ARC.W - 10);
    // the formation: sliding in, swaying; now and then one swings out and dives (quicker each wave)
    G.form += dt;
    const sway = Math.sin(G.form * 0.9) * 18, quick = 1 + (G.wave - 1) * 0.18;
    if ((G.diveT -= dt) <= 0) { G.diveT = rand(1.4, 2.8) / quick; const cand = G.foes.filter(q => !q.dive); if (cand.length) { const q = pick(cand); q.dive = { t: 0, x0: q.x, side: Math.random() < 0.5 ? -1 : 1 }; } }
    for (const q of G.foes) {
      if (!q.dive) { q.x = damp(q.x, q.hx + sway, 4, dt); q.y = damp(q.y, q.hy, 3, dt); }
      else {
        const D = q.dive; D.t += dt * quick;
        q.x = D.x0 + Math.sin(D.t * 2.2) * 60 * D.side + (G.x - D.x0) * Math.min(1, D.t / 2.2) * 0.6; q.y += (55 + 30 * quick) * dt;
        if (q.y < ARC.H - 90 && Math.random() < dt * 0.7 * quick) G.bombs.push({ x: q.x, y: q.y + 6, vy: 100 + 15 * quick });
        if (q.y > ARC.H + 10) { q.y = -10; q.dive = null; }
      }
    }
    // the shots up, the bombs down, what they hit
    for (const s of G.shots) s.y -= 300 * dt;
    G.shots = G.shots.filter(s => s.y > -10);
    for (const b of G.bombs) b.y += b.vy * dt;
    G.bombs = G.bombs.filter(b => b.y < ARC.H + 10);
    for (const s of G.shots) for (const q of G.foes) if (!q.hit && Math.abs(s.x - q.x) < 8 && Math.abs(s.y - q.y) < 7) { q.hit = true; s.y = -99; G.score += q.dive ? q.pts * 2 : q.pts; Audio.hit && Audio.hit(0.04, Player.x, Player.z); }
    G.foes = G.foes.filter(q => !q.hit);
    if (G.dead <= 0) {
      const hitMe = G.bombs.some(b => Math.abs(b.x - G.x) < 8 && Math.abs(b.y - (ARC.H - 16)) < 7) || G.foes.some(q => Math.abs(q.x - G.x) < 10 && Math.abs(q.y - (ARC.H - 16)) < 9);
      if (hitMe) { G.lives--; G.dead = 1.5; G.bombs = []; for (const q of G.foes) if (q.dive && q.y > ARC.H - 60) { q.y = -10; q.dive = null; } Audio.fail && Audio.fail(); if (G.lives <= 0) this.gameOver(); }
    }
    if (!G.foes.length && !G.over) { G.score += 100 * G.wave; this.nextWave(); }
    this.draw();
  },
  gameOver() {
    const G = this.on, S = this.S(); G.over = 0.001;
    const best = G.score > S.best; if (best) S.best = G.score;
    const rank = ARC_TOP.filter(([, s]) => s > G.score).length + 1;
    HUD.toast(`GAME OVER: ${G.score.toLocaleString()}${rank <= 5 ? ` · number ${rank} on the cabinet` : ''}${best ? ' · your best' : ''}`);
    if (rank === 1 && typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: `Top score on BAY BLASTER at Beacon Pier: ${G.score.toLocaleString()} 👾🕹️`, likes: 80 });
  },
  stop() { this.on = null; this.ui(false); },
  // ---------- the screen in front of you ----------
  ui(on) {
    if (!this.el) {
      const c = this.el = document.createElement('canvas'); c.width = ARC.W * 2; c.height = ARC.H * 2;
      c.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-52%);height:min(78vh,640px);width:auto;image-rendering:pixelated;z-index:24;display:none;border:6px solid #1a1a2e;border-radius:8px;box-shadow:0 0 0 2px #ff3aa8,0 10px 40px rgba(0,0,0,.6)';
      document.body.appendChild(c);
    }
    this.el.style.display = on ? 'block' : 'none';
  },
  draw() {
    const G = this.on; if (!G || !this.el) return;
    const g = this.el.getContext('2d'), W = ARC.W, H = ARC.H;
    g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
    g.fillStyle = '#05050c'; g.fillRect(0, 0, W, H);
    for (const s of G.stars) { s[1] = (s[1] + s[2] * 0.016) % H; g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(s[0] | 0, s[1] | 0, 1, 1); }
    const cols = ['#ff3aa8', '#ffb547', '#7be093', '#3ad8ff'];
    for (const q of G.foes) { g.fillStyle = cols[q.row]; g.fillRect(q.x - 7, q.y - 4, 14, 8); g.fillRect(q.x - 9, q.y - 1, 2, 5); g.fillRect(q.x + 7, q.y - 1, 2, 5); g.fillStyle = '#05050c'; g.fillRect(q.x - 3, q.y - 2, 2, 2); g.fillRect(q.x + 1, q.y - 2, 2, 2); }
    g.fillStyle = '#fff'; for (const s of G.shots) g.fillRect(s.x - 1, s.y - 4, 2, 6);
    g.fillStyle = '#ff5a4a'; for (const b of G.bombs) g.fillRect(b.x - 1, b.y - 3, 3, 6);
    if (G.dead <= 0 && !G.over) { g.fillStyle = '#3ad8ff'; g.fillRect(G.x - 8, H - 14, 16, 5); g.fillRect(G.x - 2, H - 20, 4, 6); }
    else if (G.dead > 0 && !G.over) { g.fillStyle = `rgba(255,180,70,${G.dead / 1.5})`; g.fillRect(G.x - 10, H - 20, 20, 12); }
    g.font = '700 10px monospace'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText(`SCORE ${G.score}`, 6, 12);
    g.textAlign = 'right'; g.fillText(`HI ${Math.max(ARC_TOP[0][1], this.S().best)}`, W - 6, 12);
    g.textAlign = 'left'; g.fillStyle = '#3ad8ff'; for (let i = 0; i < G.lives - (G.dead > 0 ? 0 : 1); i++) g.fillRect(6 + i * 12, H - 6, 8, 3);
    g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,0.45)'; g.font = '700 7px monospace'; g.fillText(IS_TOUCH ? 'DRAG MOVE · TAP FIRE' : 'A/D MOVE · SPACE FIRE · Q QUIT', W - 6, H - 4); g.font = '700 10px monospace';
    g.textAlign = 'center'; g.fillStyle = '#ffb547'; if (G.t < 1.5 || (G.foes.length === 28 && G.form < 1.2)) g.fillText(`WAVE ${G.wave}`, W / 2, H / 2);
    if (G.over) { g.fillStyle = '#ff3aa8'; g.font = '900 18px monospace'; g.fillText('GAME OVER', W / 2, H / 2 - 10); g.font = '700 10px monospace'; g.fillStyle = '#fff'; g.fillText(`${G.score}`, W / 2, H / 2 + 8); }
  },
  update(dt) {
    if (!this.attract) return;
    // (the screens' attract loop, a few frames a second when you're about)
    if (d2(Player.x, Player.z, ARC.x, ARC.zs[1]) < 60 * 60 && (this.aT += dt) > 0.12) { this.aT = 0; this.drawAttract(Game.time || 0); }
  },
};
