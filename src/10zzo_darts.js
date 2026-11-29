// ============================================================
// V180: darts in the bars. Every PUB and SPORTS BAR has a board on its back wall and a line on the floor in front
// of it. Step up to the line and E: 301 against one of the regulars, $20 a game, the winner takes $40. Three darts a
// turn: the board comes up in front of you, your aim drifts with your hand (more after a drink or two), WASD
// steers it and E or Space throws. Count down from 301 to exactly nothing: go under and you've bust, back to where
// your turn started. Treble twenty is sixty; the bull is fifty. Q walks away.
// ============================================================
const DARTS = { stake: 20, start: 301, y: 1.73, oche: 2.37, sway: 0.016, spread: 0.0075, steer: 0.16 };
// round the board from the top, clockwise
const DART_SEG = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const DART_R = { bull: 0.00635, outer: 0.0159, t0: 0.099, t1: 0.107, d0: 0.162, d1: 0.170 };
// where a dart lands (metres from the bull, x to the right, y up): the score and what to call it
function dartScore(x, y) {
  const r = Math.hypot(x, y);
  if (r < DART_R.bull) return { pts: 50, name: 'Bull' };
  if (r < DART_R.outer) return { pts: 25, name: '25' };
  if (r >= DART_R.d1) return { pts: 0, name: 'Miss' };
  let a = Math.atan2(x, y); if (a < 0) a += TAU;
  const n = DART_SEG[Math.floor(((a + Math.PI / 20) % TAU) / (TAU / 20))];
  if (r >= DART_R.t0 && r < DART_R.t1) return { pts: n * 3, name: 'Treble ' + n };
  if (r >= DART_R.d0) return { pts: n * 2, name: 'Double ' + n };
  return { pts: n, name: String(n) };
}
// the middle of a target on the board: a number's single (s), double (d) or treble (t); 25; the bull
function dartAim(kind, n) {
  if (kind === 'bull') return [0, 0];
  if (kind === '25') return [0, 0.012];
  const i = DART_SEG.indexOf(n), a = i * TAU / 20, r = kind === 't' ? 0.103 : kind === 'd' ? 0.166 : 0.135;
  return [Math.sin(a) * r, Math.cos(a) * r];
}
const _dg = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const Darts = {
  game: null, el: null, tex: null,
  // the board's picture (the 3D board on the wall and the close-up when you throw)
  paint(g, R) {
    const c = R;
    g.save(); g.translate(c, c);
    const k = c / 0.225;
    g.fillStyle = '#141414'; g.beginPath(); g.arc(0, 0, c, 0, TAU); g.fill();
    for (let i = 0; i < 20; i++) {
      const a0 = (i - 0.5) * TAU / 20 - Math.PI / 2, a1 = (i + 0.5) * TAU / 20 - Math.PI / 2, odd = i % 2;
      const ring = (r0, r1, col) => { g.fillStyle = col; g.beginPath(); g.arc(0, 0, r1 * k, a0, a1); g.arc(0, 0, r0 * k, a1, a0, true); g.closePath(); g.fill(); };
      ring(DART_R.outer, DART_R.t0, odd ? '#efe6cf' : '#1a1a1a'); ring(DART_R.t1, DART_R.d0, odd ? '#efe6cf' : '#1a1a1a');
      ring(DART_R.t0, DART_R.t1, odd ? '#2a8a4a' : '#c8262a'); ring(DART_R.d0, DART_R.d1, odd ? '#2a8a4a' : '#c8262a');
      g.fillStyle = '#e8e4da'; g.font = `700 ${Math.round(c * 0.11)}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const am = i * TAU / 20 - Math.PI / 2; g.fillText(String(DART_SEG[i]), Math.cos(am) * 0.196 * k, Math.sin(am) * 0.196 * k);
    }
    g.fillStyle = '#2a8a4a'; g.beginPath(); g.arc(0, 0, DART_R.outer * k, 0, TAU); g.fill();
    g.fillStyle = '#c8262a'; g.beginPath(); g.arc(0, 0, DART_R.bull * k, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(200,200,200,0.5)'; g.lineWidth = Math.max(1, c / 300);
    for (const r of [DART_R.outer, DART_R.t0, DART_R.t1, DART_R.d0, DART_R.d1]) { g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.stroke(); }
    g.restore();
  },
  texture() {
    if (this.tex) return this.tex;
    const c = document.createElement('canvas'); c.width = c.height = 512; this.paint(c.getContext('2d'), 256);
    const t = this.tex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  },
  // (from the bar's fit-out: the board on the back wall, the line on the floor; local metres in the room)
  fit(B, W, D, f) {
    const bx = Math.max(2.4, Math.min(W - 1.6, W * 0.58)), bz = -D + 0.03, oz = bz + DARTS.oche;
    f.darts = { bx, bz, oz };
    B.pb.box(bx - 0.36, bx + 0.36, IN_F + DARTS.y - 0.36, IN_F + DARTS.y + 0.36, -D + 0.005, -D + 0.02, _ic('#2a1a10'), [0.5, 0]);
    B.pb.box(bx - 0.4, bx + 0.4, IN_F + 0.005, IN_F + 0.012, oz - 0.02, oz + 0.02, _ic('#d8d2c4'), [0.6, 0]);
    f.spots.push({ x: bx, z: oz + 0.35, r: 0.9, text: () => `Play darts: ${DARTS.start} against a regular ($${DARTS.stake}, winner takes $${DARTS.stake * 2})`, fn: sp => Darts.start(sp) });
    const prev = f.after;
    f.after = rec => { if (prev) prev(rec); this.mount(rec); };
  },
  mount(rec) {
    const F = rec.fit.darts; if (!F) return;
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.225, 48), new THREE.MeshStandardMaterial({ map: this.texture(), roughness: 0.85 }));
    m.position.set(F.bx, IN_F + DARTS.y, F.bz + 0.008); rec.group.add(m); F.mesh = m;
  },
  // ---------- a game ----------
  start(sp) {
    const rec = sp && sp.rec, F = rec && rec.fit.darts;
    if (!F || this.game) return;
    if (!Money.can(DARTS.stake)) { HUD.toast(`It's $${DARTS.stake} a game: you don't have it`); return; }
    const [ox, oz] = rec.toW(F.bx, F.oz + 0.1), [bx, bz] = rec.toW(F.bx, F.bz), h = Math.atan2(bx - ox, bz - oz);
    const name = pick(['Mick', 'Dolores', 'Big Ray', 'Sully', 'Connie', 'Tomasz', 'Bev', 'Hector']);
    const G = { rec, F, ox, oz, h, name, me: DARTS.start, them: DARTS.start, turn: 'me', n: 0, start0: DARTS.start, aim: [0, 0.1], t: 0, darts: [], log: [], wait: 0, done: false, ai: rand(0.024, 0.034), sticks: [] };
    if (!Acts.start({
      name: 'Darts', smooth: true,
      steps: [{ label: 'Darts', dur: 1e9, x: ox, z: oz, h, y: IN_F, cam: h + Math.PI, pitch: 0.12, noSkip: () => true, drive: (anim, dt) => { this.tick(dt); return 0; }, prompt: k => `${k('E')} Throw · WASD aim · ${k('Q')} Walk away` }],
      done: () => this.end(),
    })) return;
    Money.pay(DARTS.stake);
    this.game = G;
    this.ui(true);
    HUD.toast(`${name} chalks up the board: ${DARTS.start}, you throw first`);
    HUD.hint('darts', IS_TOUCH ? 'Darts: drag to aim, tap to throw. Count down from 301 to exactly nothing.' : 'Darts: WASD steers your aim (it drifts with your hand), E or Space throws. Count down from 301 to exactly nothing; go under and you\'ve bust.');
    this.mission();
  },
  mission() {
    const G = this.game; if (!G) return;
    HUD.mission(`Darts: you ${G.me} · ${G.name} ${G.them}`, G.done ? '' : G.turn === 'me' ? `Your throw · dart ${G.n + 1} of 3${G.log.length ? ` · ${G.log.join(', ')}` : ''}` : `${G.name} is throwing${G.log.length ? ` · ${G.log.join(', ')}` : ''}`);
  },
  key(code) {
    const G = this.game; if (!G || !Acts.cur) return false;
    if (code === 'KeyQ') { Acts.finish(false); return true; }
    if ((code === 'KeyE' || code === 'Space') && G.turn === 'me' && G.wait <= 0 && !G.done) { this.throwMine(); return true; }
    return false;
  },
  tick(dt) {
    const G = this.game; if (!G) return;
    G.t += dt; G.wait = Math.max(0, G.wait - dt);
    // your aim: steered by WASD, drifting with your hand (more after a drink)
    if (G.turn === 'me' && !G.done) {
      const S = Input.state, tip = Player.tipsy || 0;
      G.aim[0] = clamp(G.aim[0] + S.moveX * DARTS.steer * dt, -0.2, 0.2); G.aim[1] = clamp(G.aim[1] + S.moveY * DARTS.steer * dt, -0.2, 0.2);
      const sw = DARTS.sway * (1 + tip * 2.5);
      G.sway = [Math.sin(G.t * 1.7) * sw + Math.sin(G.t * 3.1 + 1) * sw * 0.45, Math.cos(G.t * 1.3) * sw * 0.8 + Math.sin(G.t * 2.7) * sw * 0.4];
    } else if (G.turn === 'them' && !G.done && G.wait <= 0) this.throwTheirs();
    else if (G.done && G.wait <= 0) { Acts.finish(false); return; }
    this.draw();
  },
  throwMine() {
    const G = this.game, s = G.sway || [0, 0];
    const x = G.aim[0] + s[0] + _dg() * DARTS.spread, y = G.aim[1] + s[1] + _dg() * DARTS.spread;
    this.land(x, y, 'me');
  },
  // the regular: treble twenty while it's a long way off, then whatever finishes it exactly
  throwTheirs() {
    const G = this.game, rem = G.them;
    let t = ['t', 20];
    if (rem <= 60) {
      if (rem === 50) t = ['bull'];
      else if (rem === 25) t = ['25'];
      else if (rem <= 20) t = ['s', rem];
      else if (rem <= 40 && rem % 2 === 0) t = ['d', rem / 2];
      else if (rem % 3 === 0 && rem / 3 <= 20) t = ['t', rem / 3];
      else t = ['s', Math.min(20, rem - 20 > 0 ? rem - 20 : 1)];
    }
    const [ax, ay] = dartAim(t[0], t[1]);
    this.land(ax + _dg() * G.ai, ay + _dg() * G.ai, 'them');
  },
  land(x, y, who) {
    const G = this.game, sc = dartScore(x, y), F = G.F;
    G.n++; G.log.push(sc.name === 'Miss' ? 'miss' : sc.name.toLowerCase());
    G.darts.push({ x, y, who });
    Audio.click && Audio.click(0.9, 0.7);
    // (the dart in the board)
    if (F.mesh) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.0015, 0.12, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: who === 'me' ? 0x2f5dff : 0xe8323a, roughness: 0.4 }));
      d.position.set(F.bx + x, IN_F + DARTS.y + y, F.bz + 0.07); G.rec.group.add(d); G.sticks.push(d);
    }
    const key = who === 'me' ? 'me' : 'them', left = G[key] - sc.pts;
    if (left === 0) { G[key] = 0; this.win(who); return; }
    if (left < 0) {
      G[key] = G.start0; HUD.toast(who === 'me' ? 'Bust: back to where you started the turn' : `${G.name} busts`);
      this.nextTurn(); return;
    }
    G[key] = left;
    if (G.n >= 3) this.nextTurn(); else G.wait = who === 'me' ? 0.25 : 0.9;
    this.mission();
  },
  nextTurn() {
    const G = this.game;
    G.turn = G.turn === 'me' ? 'them' : 'me'; G.n = 0; G.log = []; G.start0 = G[G.turn === 'me' ? 'me' : 'them'];
    G.wait = 1.4;
    // (the darts come out of the board for the next player)
    for (const d of G.sticks) G.rec.group.remove(d); G.sticks = []; G.darts = [];
    this.mission();
  },
  win(who) {
    const G = this.game; G.done = true; G.wait = 2.5;
    const S = Save.d.darts || (Save.d.darts = { played: 0, won: 0 });
    S.played++;
    if (who === 'me') {
      S.won++; Game.addCash(DARTS.stake * 2); Audio.cash && Audio.cash();
      HUD.big('Game shot', `You checked out: +${fmtMoney(DARTS.stake * 2)}`, 'good');
    } else HUD.big(`${G.name} wins`, `${G.name} checked out with you on ${G.me}`, 'bad');
    HUD.mission(`Darts: you ${G.me} · ${G.name} ${G.them}`, '');
  },
  end() {
    const G = this.game; if (!G) return;
    for (const d of G.sticks) G.rec.group.remove(d);
    this.game = null; this.ui(false); HUD.mission(null);
  },
  // ---------- the close-up of the board ----------
  ui(on) {
    if (!this.el) {
      const c = this.el = document.createElement('canvas'); c.width = c.height = 440;
      c.style.cssText = 'position:fixed;left:50%;top:41%;transform:translate(-50%,-50%);width:min(50vmin,400px);height:min(50vmin,400px);pointer-events:none;z-index:24;display:none;filter:drop-shadow(0 8px 24px rgba(0,0,0,.55))';
      document.body.appendChild(c);
      this.boardImg = document.createElement('canvas'); this.boardImg.width = this.boardImg.height = 440; this.paint(this.boardImg.getContext('2d'), 220);
    }
    this.el.style.display = on ? 'block' : 'none';
  },
  draw() {
    const G = this.game; if (!G || !this.el) return;
    const g = this.el.getContext('2d'), R = 220, k = R / 0.225;
    g.clearRect(0, 0, 440, 440); g.drawImage(this.boardImg, 0, 0);
    for (const d of G.darts) { const px = R + d.x * k, py = R - d.y * k; g.fillStyle = d.who === 'me' ? '#2f5dff' : '#e8323a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 6, 0, TAU); g.fill(); g.stroke(); }
    if (G.turn === 'me' && !G.done) {
      const s = G.sway || [0, 0], px = R + (G.aim[0] + s[0]) * k, py = R - (G.aim[1] + s[1]) * k;
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2.5; g.beginPath(); g.arc(px, py, 11, 0, TAU); g.moveTo(px - 18, py); g.lineTo(px - 6, py); g.moveTo(px + 6, py); g.lineTo(px + 18, py); g.moveTo(px, py - 18); g.lineTo(px, py - 6); g.moveTo(px, py + 6); g.lineTo(px, py + 18); g.stroke();
    }
  },
};
