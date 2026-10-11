// ============================================================
// Audio: synthesized engine, sirens, impacts and two procedural radio stations
// ============================================================
const STATIONS = ['Off', 'Bayline FM', 'Dock 9 Radio'];
const Audio = {
  ctx: null, ready: false,
  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = this.ctx = new AC();
      this.master = ctx.createGain(); this.master.connect(ctx.destination);
      this.sfx = ctx.createGain(); this.sfx.connect(this.master);
      this.music = ctx.createGain(); this.music.gain.value = 0; this.music.connect(this.master);
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
      this.musicIn = ctx.createGain(); this.musicIn.connect(comp); comp.connect(this.music);
      // noise buffers
      const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
      const cb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const cd = cb.getChannelData(0); for (let i = 0; i < cd.length; i++) cd[i] = (Math.random() < 0.0006 ? (Math.random() * 2 - 1) * 0.9 : 0) + (Math.random() * 2 - 1) * 0.012;
      this.crackleBuf = cb;
      // engine
      const e = this.eng = {};
      e.o1 = ctx.createOscillator(); e.o1.type = 'sawtooth';
      e.o2 = ctx.createOscillator(); e.o2.type = 'square';
      e.o3 = ctx.createOscillator(); e.o3.type = 'sine';
      e.f = ctx.createBiquadFilter(); e.f.type = 'lowpass'; e.f.frequency.value = 600; e.f.Q.value = 2;
      e.g = ctx.createGain(); e.g.gain.value = 0;
      const g2 = ctx.createGain(); g2.gain.value = 0.5;
      e.o1.connect(e.f); e.o2.connect(g2); g2.connect(e.f); e.o3.connect(e.f); e.f.connect(e.g); e.g.connect(this.sfx);
      e.o1.start(); e.o2.start(); e.o3.start();
      // tyres
      const sk = this.skid = {};
      sk.src = ctx.createBufferSource(); sk.src.buffer = nb; sk.src.loop = true;
      sk.f = ctx.createBiquadFilter(); sk.f.type = 'bandpass'; sk.f.frequency.value = 950; sk.f.Q.value = 1.4;
      sk.g = ctx.createGain(); sk.g.gain.value = 0;
      sk.src.connect(sk.f); sk.f.connect(sk.g); sk.g.connect(this.sfx); sk.src.start();
      // siren
      const si = this.siren = {};
      si.o = ctx.createOscillator(); si.o.type = 'sawtooth'; si.o.frequency.value = 700;
      si.f = ctx.createBiquadFilter(); si.f.type = 'lowpass'; si.f.frequency.value = 2200;
      si.g = ctx.createGain(); si.g.gain.value = 0;
      si.o.connect(si.f); si.f.connect(si.g); si.g.connect(this.sfx); si.o.start();
      // horn (player)
      const h = this.hornN = {};
      h.o1 = ctx.createOscillator(); h.o1.type = 'square'; h.o1.frequency.value = 349;
      h.o2 = ctx.createOscillator(); h.o2.type = 'square'; h.o2.frequency.value = 440;
      h.f = ctx.createBiquadFilter(); h.f.type = 'lowpass'; h.f.frequency.value = 1800;
      h.g = ctx.createGain(); h.g.gain.value = 0;
      h.o1.connect(h.f); h.o2.connect(h.f); h.f.connect(h.g); h.g.connect(this.sfx); h.o1.start(); h.o2.start();
      this.ready = true;
      this.applyVolumes();
      this.radioInit();
    } catch (err) { this.ready = false; }
  },
  resume() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); },
  applyVolumes() {
    if (!this.ready) return;
    this.master.gain.value = 1;
    this.sfx.gain.value = Save.d.settings.volume * 0.9;
    this.musicVol = Save.d.settings.music;
  },
  att(x, z) { if (x === undefined) return 1; const d = Math.hypot(x - camera.position.x, z - camera.position.z); return clamp(1 - d / 150, 0, 1) ** 2; },
  noise(t, dur, vol, type, freq, q = 1, to = null, dest = null) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfx);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  },
  tone(t, freq, dur, vol, type = 'sine', dest = null, attack = 0.005, toFreq = null) {
    const c = this.ctx, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + dur + 0.05);
  },
  hit(strength, x, z) {
    if (!this.ready) return;
    const v = clamp(strength, 0, 1) * this.att(x, z);
    if (v < 0.01) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.18 + v * 0.3, 0.5 * v, 'lowpass', 900 + v * 2600, 0.7);
    this.tone(t, 90, 0.25, 0.6 * v, 'sine', null, 0.003, 40);
    if (v > 0.45) this.noise(t + 0.02, 0.35, 0.18 * v, 'highpass', 3000, 0.6);
  },
  thud(x, z) { if (!this.ready) return; const v = this.att(x, z), t = this.ctx.currentTime; this.tone(t, 110, 0.18, 0.5 * v, 'sine', null, 0.002, 50); this.noise(t, 0.12, 0.25 * v, 'lowpass', 700); },
  punch(x, z) { if (!this.ready) return; const t = this.ctx.currentTime; this.tone(t, 140, 0.12, 0.45, 'sine', null, 0.002, 60); this.noise(t, 0.08, 0.3, 'bandpass', 1400, 1.2); },
  whoosh() { if (!this.ready) return; this.noise(this.ctx.currentTime, 0.16, 0.06, 'bandpass', 500, 1.5, 2200); },
  explosion(x, z) {
    if (!this.ready) return;
    const v = Math.max(0.15, this.att(x, z)), t = this.ctx.currentTime;
    this.noise(t, 1.8, 0.9 * v, 'lowpass', 1600, 0.8, 120);
    this.tone(t, 60, 1.2, 0.8 * v, 'sine', null, 0.005, 28);
  },
  horn(x, z, dur = 0.4) {
    if (!this.ready) return;
    const v = this.att(x, z) * 0.35, t = this.ctx.currentTime;
    if (v < 0.01) return;
    const f = 300 + Math.random() * 140;
    this.tone(t, f, dur, v * 0.5, 'square', null, 0.01); this.tone(t, f * 1.26, dur, v * 0.4, 'square', null, 0.01);
  },
  alarm(x, z) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 16; i++) this.tone(t + i * 0.25, i % 2 ? 660 : 880, 0.22, 0.12, 'square', null, 0.005);
  },
  cash() { if (!this.ready) return; const t = this.ctx.currentTime; this.tone(t, 1046, 0.12, 0.18, 'triangle'); this.tone(t + 0.07, 1568, 0.22, 0.16, 'triangle'); },
  pass() { if (!this.ready) return; const t = this.ctx.currentTime; [523, 659, 784, 1046].forEach((f, i) => this.tone(t + i * 0.09, f, 0.5, 0.16, 'triangle')); },
  fail() { if (!this.ready) return; const t = this.ctx.currentTime; [392, 330, 262].forEach((f, i) => this.tone(t + i * 0.14, f, 0.45, 0.16, 'triangle')); },
  heatUp() { if (!this.ready) return; const t = this.ctx.currentTime; this.tone(t, 700, 0.25, 0.08, 'sawtooth', null, 0.01, 1300); this.tone(t + 0.25, 1300, 0.25, 0.08, 'sawtooth', null, 0.01, 700); },
  evaded() { if (!this.ready) return; const t = this.ctx.currentTime; [440, 554, 659].forEach((f, i) => this.tone(t + i * 0.08, f, 0.4, 0.12, 'sine')); },
  beep(go) { if (!this.ready) return; this.tone(this.ctx.currentTime, go ? 990 : 660, go ? 0.5 : 0.18, 0.2, 'sine'); },
  missionStart() { if (!this.ready) return; const t = this.ctx.currentTime; this.tone(t, 587, 0.2, 0.12, 'triangle'); this.tone(t + 0.12, 880, 0.35, 0.12, 'triangle'); },
  update(dt) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const v = Player.vehicle;
    const e = this.eng;
    const playing = Game.state === 'play';
    if (v && !v.dead && playing) {
      const s = clamp(Math.abs(v.fwd) / v.t.top, 0, 1.1);
      const gears = [0, 0.16, 0.33, 0.52, 0.74, 1.15];
      let g = 0; while (g < 4 && s > gears[g + 1]) g++;
      const r = (s - gears[g]) / (gears[g + 1] - gears[g]);
      const rpm = v.speed < 0.5 && Math.abs(v.throttle) < 0.1 ? 0.12 : 0.22 + r * 0.78;
      const base = (v.t.police || v.type === 'sports' || v.type === 'muscle' ? 34 : 40) + rpm * 105 + g * 4;
      e.o1.frequency.setTargetAtTime(base, t, 0.05);
      e.o2.frequency.setTargetAtTime(base * 0.5, t, 0.05);
      e.o3.frequency.setTargetAtTime(base * 0.25, t, 0.05);
      const thr = Math.abs(v.throttle);
      e.f.frequency.setTargetAtTime(380 + rpm * 900 + thr * 700, t, 0.08);
      e.g.gain.setTargetAtTime(0.045 + thr * 0.05, t, 0.08);
      const slip = v.onGround && v.speed > 3 ? clamp((v.slip - 2.5) / 7, 0, 1) : 0;
      this.skid.g.gain.setTargetAtTime(slip * 0.16, t, 0.05);
      const hornOn = Input.state.horn && playing;
      this.hornN.g.gain.setTargetAtTime(hornOn ? 0.07 : 0, t, 0.02);
    } else {
      e.g.gain.setTargetAtTime(0, t, 0.1);
      this.skid.g.gain.setTargetAtTime(0, t, 0.05);
      this.hornN.g.gain.setTargetAtTime(0, t, 0.03);
    }
    // sirens: loudness from the nearest unit with lights on
    let near = Infinity;
    for (const u of Vehicles.list) if (u.siren && !u.dead) near = Math.min(near, Math.hypot(u.x - camera.position.x, u.z - camera.position.z));
    const sv = playing && near < 220 ? (1 - near / 220) ** 1.5 * 0.07 : 0;
    const ph = (Game.time * 0.45) % 1, tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
    this.siren.o.frequency.setTargetAtTime(640 + tri * 520, t, 0.03);
    this.siren.g.gain.setTargetAtTime(sv, t, 0.1);
    // radio only plays in a vehicle
    const radioOn = playing && v && Save.d.settings.station > 0;
    this.music.gain.setTargetAtTime(radioOn ? this.musicVol * 0.55 : 0, t, 0.25);
    this.radioTick(radioOn);
  },
  // ---------- radio ----------
  radioInit() {
    this.rad = { step: 0, next: 0, station: -1, bar: 0, crackle: null, seed: 1 };
  },
  nextStation() {
    const s = Save.d.settings;
    s.station = (s.station + 1) % STATIONS.length;
    Save.write();
    HUD.radio(STATIONS[s.station]);
    if (this.rad) this.rad.next = 0;
  },
  radioTick(on) {
    if (!this.ready || !this.rad) return;
    const R = this.rad, c = this.ctx;
    const st = Save.d.settings.station;
    if (!on) { if (R.crackle) { try { R.crackle.stop(); } catch (e) { /* ignore */ } R.crackle = null; } R.next = 0; return; }
    if (st !== R.station) { R.station = st; R.step = 0; R.bar = 0; R.next = 0; if (R.crackle) { try { R.crackle.stop(); } catch (e) { /* ignore */ } R.crackle = null; } }
    if (st === 2 && !R.crackle) {
      const s = c.createBufferSource(); s.buffer = this.crackleBuf; s.loop = true;
      const g = c.createGain(); g.gain.value = 0.5; s.connect(g); g.connect(this.musicIn); s.start(); R.crackle = s;
    }
    const now = c.currentTime;
    if (R.next < now) R.next = now + 0.05;
    const bpm = st === 1 ? 100 : 82;
    const sixteenth = 60 / bpm / 4;
    while (R.next < now + 0.25) {
      if (st === 1) this.synthwaveStep(R, R.next, sixteenth);
      else this.lofiStep(R, R.next, sixteenth);
      R.step++;
      if (R.step % 16 === 0) R.bar++;
      R.next += sixteenth;
    }
  },
  mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); },
  drum(kind, t, v = 1) {
    const out = this.musicIn;
    if (kind === 'kick') { this.tone(t, 130, 0.32, 0.9 * v, 'sine', out, 0.002, 42); }
    if (kind === 'snare') { this.noise(t, 0.2, 0.32 * v, 'bandpass', 1800, 0.8, null, out); this.tone(t, 190, 0.12, 0.25 * v, 'triangle', out); }
    if (kind === 'hat') { this.noise(t, 0.05, 0.12 * v, 'highpass', 7000, 0.7, null, out); }
    if (kind === 'clap') { for (let i = 0; i < 3; i++) this.noise(t + i * 0.012, 0.12, 0.18 * v, 'bandpass', 1300, 1.2, null, out); }
  },
  synth(t, midi, dur, vol, type, cutoff, detune = 0, attack = 0.01) {
    const c = this.ctx, out = this.musicIn;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 3;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    f.connect(g); g.connect(out);
    const o = c.createOscillator(); o.type = type; o.frequency.value = this.mtof(midi); o.detune.value = detune;
    o.connect(f); o.start(t); o.stop(t + dur + 0.05);
  },
  // an original synth-pop loop in A minor: Am - F - C - G
  synthwaveStep(R, t, sx) {
    const st = R.step % 16, chord = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]][R.bar % 4];
    if (st % 4 === 0) this.drum('kick', t);
    if (st === 4 || st === 12) this.drum('snare', t);
    if (st % 2 === 0) this.drum('hat', t + sx * 0.5, st % 4 === 2 ? 1 : 0.5);
    const root = chord[0] - 24;
    if (st % 2 === 0) this.synth(t, root + (st % 4 === 2 ? 12 : 0), sx * 1.8, 0.22, 'sawtooth', 420);
    const arp = chord[(st * 2 + (st >> 2)) % 3] + 12 + (st % 8 >= 4 ? 12 : 0);
    this.synth(t, arp, sx * 0.9, 0.045, 'square', 2400);
    if (st === 0) for (const n of chord) { this.synth(t, n, sx * 15, 0.05, 'sawtooth', 1100, -7, 0.3); this.synth(t, n, sx * 15, 0.05, 'sawtooth', 1100, 7, 0.3); }
    // lead phrase every other bar, notes picked from the A minor pentatonic with a seeded walk
    if (R.bar % 2 === 1 && st % 3 === 0) {
      const scale = [69, 72, 74, 76, 79, 81];
      const r = mulberry32(R.bar * 977 + st)();
      if (r < 0.7) this.synth(t, scale[(r * 60 | 0) % scale.length], sx * 2.6, 0.06, 'triangle', 3000, 0, 0.02);
    }
  },
  // an original lo-fi loop: Dm9 - G7 - Cmaj9 - Am7, swung sixteenths
  lofiStep(R, t, sx) {
    const st = R.step % 16;
    const swing = st % 2 === 1 ? sx * 0.28 : 0;
    const tt = t + swing;
    const chords = [[50, 53, 57, 60, 64], [43, 53, 59, 62, 65], [48, 52, 55, 59, 62], [45, 52, 55, 60, 64]];
    const ch = chords[R.bar % 4];
    if (st === 0 || st === 10) this.drum('kick', tt, 0.8);
    if (st === 4 || st === 12) this.drum('clap', tt, 0.7);
    if (st % 2 === 0) this.drum('hat', tt, st % 4 === 0 ? 0.35 : 0.6);
    if (st === 0 || st === 7) { for (const n of ch.slice(1)) { this.synth(tt, n, sx * 7, 0.04, 'sine', 2200, 0, 0.02); this.synth(tt, n + 12, sx * 5, 0.012, 'triangle', 1800, 4, 0.02); } }
    if (st === 0 || st === 8 || st === 11) this.synth(tt, ch[0] - 12, sx * 5, 0.22, 'sine', 600, 0, 0.01);
    if (st % 4 === 2) {
      const r = mulberry32(R.bar * 131 + st)();
      if (r < 0.45) this.synth(tt, ch[1 + (r * 40 | 0) % 4] + 12, sx * 3, 0.03, 'triangle', 2600, 0, 0.01);
    }
  },
};
