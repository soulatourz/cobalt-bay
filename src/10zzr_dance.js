// ============================================================
// V184: dancing for real. On a club's dance floor (or at a party at your place), dancing brings up the beat: arrows
// drop down four lanes in time with the music, and you hit them as they reach the line (the arrow keys, or W A S D).
// On the beat it's Perfect, near it Good; miss and the combo's gone. Keep it going and the vibe climbs: the people
// round you cheer you on, someone dances their way over to you, and at the top the floor's yours (it goes on your
// feed). Your best combo is kept. Q, or E again, and you stop.
// ============================================================
const DANCE = { bpm: 124, travel: 2, perfect: 0.075, good: 0.15, lanes: ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'], alt: ['KeyA', 'KeyS', 'KeyW', 'KeyD'], glyph: ['◀', '▼', '▲', '▶'], cols: ['#ff3aa8', '#3ad8ff', '#7be093', '#ffb547'] };
const DanceOff = {
  on: false, el: null, notes: [], t: 0, beat: 0, combo: 0, vibe: 0, flash: null, partner: null, peak: false,
  S() { return Save.d.dance || (Save.d.dance = { best: 0, floors: 0 }); },
  where() {
    if (Interiors.inside && Interiors.inside.kind === 'club') return 'club';
    if (typeof Homes !== 'undefined' && Homes.party) return 'party';
    return null;
  },
  update(dt) {
    const want = Player.dancing && Player.state === 'foot' && !Player.vehicle && !!this.where() && Game.state === 'play';
    if (want !== this.on) { if (want) this.start(); else this.stop(); }
    if (!this.on) return;
    const spb = 60 / DANCE.bpm;
    this.t += dt;
    // (a note on most beats, on the half beats too once you're on a roll)
    while (this.beat * spb < this.t + DANCE.travel * spb) {
      const at = this.beat * spb + DANCE.travel * spb;
      if (Math.random() < 0.72) this.notes.push({ lane: Math.floor(Math.random() * 4), at, hit: false });
      if (this.combo >= 16 && Math.random() < 0.35) this.notes.push({ lane: Math.floor(Math.random() * 4), at: at + spb / 2, hit: false });
      this.beat++;
    }
    // (past the line unhit: a miss)
    for (const n of this.notes) if (!n.hit && !n.miss && this.t - n.at > DANCE.good) { n.miss = true; this.miss(); }
    this.notes = this.notes.filter(n => this.t - n.at < 0.6);
    this.vibe = Math.max(0, this.vibe - dt * 1.2);
    this.crowd(dt);
    this.draw();
  },
  start() {
    this.on = true; this.t = 0; this.beat = 0; this.notes = []; this.combo = 0; this.vibe = 0; this.peak = false; this.partner = null;
    this.ui(true);
    HUD.hint('danceoff', IS_TOUCH ? 'Tap the lanes as the arrows reach the line.' : 'Hit the arrows as they reach the line: the arrow keys, or W A S D. Q stops.');
  },
  stop() {
    this.on = false; this.ui(false);
    if (this.partner && !this.partner.removed) this.partner.danceWith = false;
    this.partner = null;
  },
  key(code) {
    if (!this.on) return false;
    if (code === 'KeyQ') { Player.dancing = false; return true; }
    let lane = DANCE.lanes.indexOf(code); if (lane < 0) lane = DANCE.alt.indexOf(code);
    if (lane < 0) return false;
    // the nearest unhit arrow in that lane
    let best = null, bd = 1e9;
    for (const n of this.notes) if (!n.hit && !n.miss && n.lane === lane) { const d = Math.abs(this.t - n.at); if (d < bd) { bd = d; best = n; } }
    if (best && bd <= DANCE.good) { best.hit = true; this.score(bd <= DANCE.perfect ? 2 : 1, lane); }
    else this.miss();
    return true;
  },
  score(k, lane) {
    this.combo++; this.vibe = Math.min(100, this.vibe + (k === 2 ? 4.5 : 2.5));
    this.flash = { text: k === 2 ? 'Perfect' : 'Good', col: DANCE.cols[lane], t: this.t };
    const S = this.S(); if (this.combo > S.best) S.best = this.combo;
    // (the dance gets bigger as you go)
    Player.anim.danceStyle = this.combo >= 24 ? 2 : this.combo >= 10 ? 1 : 0;
    if (this.vibe >= 100 && !this.peak) {
      this.peak = true; S.floors++;
      HUD.big('The floor\'s yours', `${this.combo} in a row: everyone's watching you`, 'good');
      if (typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: this.where() === 'club' ? 'Owned the dance floor tonight 🕺💃' : 'Best party ever and I didn\'t stop dancing 🕺', likes: 120 + this.combo * 3 });
      if (typeof Live !== 'undefined' && Live.on) { Live.say(pick(['THE MOVES', 'dance floor king', 'okay he can actually dance']), null); Live.hype = Math.min(1.6, Live.hype + 0.3); }
    }
  },
  miss() { if (this.combo >= 8) this.flash = { text: 'Miss', col: '#9a9aa8', t: this.t }; this.combo = 0; this.vibe = Math.max(0, this.vibe - 6); },
  // the people round you: cheering once you're good, one of them coming over to dance with you
  crowd(dt) {
    const P = Player, list = Peds.list.filter(p => !p.removed && !p.dead && p.dancer && d2(p.x, p.z, P.x, P.z) < 8 * 8);
    if (this.vibe > 30) for (const p of list) if (Math.random() < dt * 0.25) p.waveT = 1.2;
    if (this.vibe > 60 && !this.partner && list.length) {
      const p = list.sort((a, b) => d2(a.x, a.z, P.x, P.z) - d2(b.x, b.z, P.x, P.z))[0];
      this.partner = p; p.danceWith = true;
      HUD.toast('Someone dances their way over to you');
    }
    const q = this.partner;
    if (q && !q.removed) {
      const fx = P.x + Math.sin(P.h) * 1.05, fz = P.z + Math.cos(P.h) * 1.05;
      q.x = damp(q.x, fx, 1.5, dt); q.z = damp(q.z, fz, 1.5, dt);
      q.partyH = Math.atan2(P.x - q.x, P.z - q.z); q.wantH = q.partyH;
    }
  },
  // ---------- the lanes on screen ----------
  ui(on) {
    if (!this.el) {
      const c = this.el = document.createElement('canvas'); c.width = 360; c.height = 300;
      c.style.cssText = 'position:fixed;left:50%;bottom:120px;transform:translateX(-50%);width:min(52vw,360px);height:auto;pointer-events:none;z-index:24;display:none';
      document.body.appendChild(c);
    }
    this.el.style.display = on ? 'block' : 'none';
  },
  draw() {
    const g = this.el.getContext('2d'), W = 360, H = 300, lineY = 240, spb = 60 / DANCE.bpm, lw = 70, x0 = (W - lw * 4) / 2;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(8,8,16,0.45)'; g.fillRect(x0 - 6, 0, lw * 4 + 12, H);
    // the line, pulsing on the beat
    const pulse = 1 - ((this.t / spb) % 1);
    g.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * pulse})`; g.fillRect(x0 - 6, lineY - 2, lw * 4 + 12, 4);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let l = 0; l < 4; l++) { g.font = '700 30px Arial'; g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillText(DANCE.glyph[l], x0 + lw * l + lw / 2, lineY); }
    for (const n of this.notes) {
      if (n.hit) continue;
      const y = lineY - (n.at - this.t) / (DANCE.travel * spb) * lineY;
      if (y < -20 || y > H + 20) continue;
      g.font = '800 34px Arial'; g.fillStyle = n.miss ? 'rgba(150,150,160,0.5)' : DANCE.cols[n.lane];
      g.fillText(DANCE.glyph[n.lane], x0 + lw * n.lane + lw / 2, y);
    }
    // the vibe meter, the combo, the last call
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x0, H - 22, lw * 4, 8);
    g.fillStyle = this.vibe >= 100 ? '#ffb547' : '#ff3aa8'; g.fillRect(x0, H - 22, lw * 4 * this.vibe / 100, 8);
    g.font = '800 18px "Barlow Semi Condensed", Arial'; g.fillStyle = '#fff';
    if (this.combo > 1) g.fillText(`${this.combo} combo`, W / 2, H - 40);
    if (this.flash && this.t - this.flash.t < 0.5) { g.font = '800 24px "Barlow Semi Condensed", Arial'; g.fillStyle = this.flash.col; g.fillText(this.flash.text, W / 2, lineY - 40); }
  },
};
