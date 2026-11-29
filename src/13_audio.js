// ============================================================
// Audio: synthesized engine, sirens, impacts and the radio's procedural stations (V162: 13c_radio.js)
// ============================================================
// (V162: six stations and a talk station: 13c_radio.js)
const STATIONS = ['Off', 'Bayline FM', 'Dock 9 Radio', 'Ritmo 104', 'The Heat 97.3', 'Pulse 88', 'Tidewater Talk'];
const Audio = {
  ctx: null, ready: false,
  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = this.ctx = new AC();
      this.master = ctx.createGain(); this.master.connect(ctx.destination);
      // a limiter on the effects bus so a burst of gunfire can't clip
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.12;
      // Focus and big crashes muffle everything through this filter
      this.focusF = ctx.createBiquadFilter(); this.focusF.type = 'lowpass'; this.focusF.frequency.value = 20000; this.focusF.Q.value = 0.8;
      this.focusF.connect(this.master);
      lim.connect(this.focusF);
      this.sfx = ctx.createGain(); this.sfx.connect(lim);
      this.music = ctx.createGain(); this.music.gain.value = 0; this.music.connect(this.focusF);
      // the score that plays under a police chase, on its own bus
      this.score = ctx.createGain(); this.score.gain.value = 0; this.score.connect(this.focusF);
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
      this.musicIn = ctx.createGain(); this.musicIn.connect(comp); comp.connect(this.music);
      // noise buffers
      const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
      const cb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const cd = cb.getChannelData(0); for (let i = 0; i < cd.length; i++) cd[i] = (Math.random() < 0.0006 ? (Math.random() * 2 - 1) * 0.9 : 0) + (Math.random() * 2 - 1) * 0.012;
      this.crackleBuf = cb;
      // engine: oscillators at the firing frequency (rpm x cylinders), soft-clipped and filtered by load
      const osc = (type) => { const o = ctx.createOscillator(); o.type = type; o.start(); return o; };
      const gn = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
      const e = this.eng = {};
      e.o1 = osc('sawtooth'); e.o2 = osc('square'); e.o3 = osc('sawtooth');
      e.g1 = gn(0.55); e.g2 = gn(0.3); e.g3 = gn(0.14);
      e.sh = ctx.createWaveShaper();
      const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 2.2); }
      e.sh.curve = curve;
      e.f = ctx.createBiquadFilter(); e.f.type = 'lowpass'; e.f.frequency.value = 600; e.f.Q.value = 1.6;
      e.body = ctx.createBiquadFilter(); e.body.type = 'peaking'; e.body.frequency.value = 160; e.body.Q.value = 1.2; e.body.gain.value = 7;
      e.g = gn(0); e.dip = gn(1);
      e.o1.connect(e.g1); e.o2.connect(e.g2); e.o3.connect(e.g3);
      for (const g of [e.g1, e.g2, e.g3]) g.connect(e.sh);
      e.sh.connect(e.body); e.body.connect(e.f); e.f.connect(e.dip); e.dip.connect(e.g); e.g.connect(this.sfx);
      // intake / exhaust roar
      e.ns = ctx.createBufferSource(); e.ns.buffer = nb; e.ns.loop = true;
      e.nf = ctx.createBiquadFilter(); e.nf.type = 'bandpass'; e.nf.Q.value = 1.1; e.nf.frequency.value = 300;
      e.ng = gn(0); e.ns.connect(e.nf); e.nf.connect(e.ng); e.ng.connect(e.dip); e.ns.start();
      // another car's engine nearby
      const n2 = this.npcEng = {};
      n2.o1 = osc('sawtooth'); n2.o2 = osc('square'); n2.f = ctx.createBiquadFilter(); n2.f.type = 'lowpass'; n2.f.frequency.value = 500; n2.g = gn(0);
      const n2b = gn(0.4); n2.o1.connect(n2.f); n2.o2.connect(n2b); n2b.connect(n2.f); n2.f.connect(n2.g); n2.g.connect(this.sfx);
      // tyres: hiss plus a tonal squeal
      const sk = this.skid = {};
      sk.src = ctx.createBufferSource(); sk.src.buffer = nb; sk.src.loop = true;
      sk.f = ctx.createBiquadFilter(); sk.f.type = 'bandpass'; sk.f.frequency.value = 1100; sk.f.Q.value = 1.6;
      sk.g = gn(0);
      sk.src.connect(sk.f); sk.f.connect(sk.g); sk.g.connect(this.sfx); sk.src.start();
      sk.o = osc('triangle'); sk.o.frequency.value = 760; sk.lfo = osc('sine'); sk.lfo.frequency.value = 7; const lg = gn(28); sk.lfo.connect(lg); lg.connect(sk.o.frequency);
      sk.og = gn(0); sk.o.connect(sk.og); sk.og.connect(this.sfx);
      // wind and gravel rumble
      const wn = this.wind = {};
      wn.src = ctx.createBufferSource(); wn.src.buffer = nb; wn.src.loop = true;
      wn.f = ctx.createBiquadFilter(); wn.f.type = 'lowpass'; wn.f.frequency.value = 700;
      wn.g = gn(0); wn.src.connect(wn.f); wn.f.connect(wn.g); wn.g.connect(this.sfx); wn.src.start();
      wn.rf = ctx.createBiquadFilter(); wn.rf.type = 'lowpass'; wn.rf.frequency.value = 220; wn.rg = gn(0); wn.src.connect(wn.rf); wn.rf.connect(wn.rg); wn.rg.connect(this.sfx);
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
      // the street itself: the low rumble of engines and the roar of tyres on asphalt all round, as loud as
      // the traffic near is heavy
      const am = this.amb = { lvl: 0, t: 0 };
      am.src = ctx.createBufferSource(); am.src.buffer = nb; am.src.loop = true; am.src.playbackRate.value = 0.83;
      am.lp = ctx.createBiquadFilter(); am.lp.type = 'lowpass'; am.lp.frequency.value = 170; am.lp.Q.value = 0.5;
      am.bp = ctx.createBiquadFilter(); am.bp.type = 'bandpass'; am.bp.frequency.value = 560; am.bp.Q.value = 0.55;
      am.g1 = gn(0); am.g2 = gn(0);
      am.src.connect(am.lp); am.lp.connect(am.g1); am.g1.connect(this.sfx);
      am.src.connect(am.bp); am.bp.connect(am.g2); am.g2.connect(this.sfx);
      am.src.start();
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
    if (!this.ctx) return;
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfx);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  },
  tone(t, freq, dur, vol, type = 'sine', dest = null, attack = 0.005, toFreq = null) {
    if (!this.ctx) return;
    const c = this.ctx, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + dur + 0.05);
  },
  // slowed time: a deep thump going in, everything muffled while it lasts, a rush coming out
  focus(on) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, f = this.focusF.frequency;
    f.cancelScheduledValues(t); f.setValueAtTime(f.value, t);
    if (on) {
      f.exponentialRampToValueAtTime(900, t + 0.25);
      this.tone(t, 70, 0.9, 0.55, 'sine', this.sfx, 0.004, 32);
      this.noise(t, 0.6, 0.16, 'lowpass', 1600, 0.7, 200, this.sfx);
    } else {
      f.exponentialRampToValueAtTime(20000, t + 0.35);
      this.noise(t, 0.45, 0.12, 'bandpass', 300, 0.8, 3600, this.sfx);
    }
  },
  // a short muffle when the screen slows for a crash or a kill
  muffle(sec) {
    if (!this.ready || Player.focusOn) return;
    const t = this.ctx.currentTime, f = this.focusF.frequency;
    f.cancelScheduledValues(t); f.setValueAtTime(Math.min(f.value, 20000), t);
    f.exponentialRampToValueAtTime(1400, t + 0.05); f.setValueAtTime(1400, t + sec); f.exponentialRampToValueAtTime(20000, t + sec + 0.4);
  },
  // something fast went past close: a doppler swish
  nearMiss(x, z, k = 1) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.42, 0.22 * k, 'bandpass', 1800, 2.2, 380);
    this.tone(t, 260, 0.35, 0.05 * k, 'sawtooth', null, 0.02, 120);
  },
  ui() { if (!this.ready) return; this.tone(this.ctx.currentTime, 1250, 0.035, 0.035, 'square'); },
  // ----- water -----
  splash(x, z, k = 1) {
    if (!this.ready) return;
    const v = this.att(x, z) * clamp(k, 0.1, 2); if (v < 0.01) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.3 + 0.3 * k, 0.3 * v, 'lowpass', 2800, 0.6, 450);
    this.noise(t + 0.03, 0.22, 0.16 * v, 'bandpass', 1500, 1.2, 600);
    if (k > 1) this.tone(t, 70, 0.3, 0.3 * v, 'sine', null, 0.004, 40);
  },
  stroke(x, z, k = 1) { if (!this.ready) return; const v = this.att(x, z) * k; if (v < 0.01) return; this.noise(this.ctx.currentTime, 0.24, 0.08 * v, 'bandpass', 800 + Math.random() * 500, 1.3, 380); },
  gasp(x, z, k = 1) { if (!this.ready) return; this.noise(this.ctx.currentTime, 0.45, 0.1 * clamp(k, 0.3, 1), 'bandpass', 1100, 1.8, 2400); },
  // rain: a steady hiss, with a low wash in a downpour; it drums on the roof in a car and goes dull indoors
  rain(k, inside, inCar) {
    if (!this.ready) return;
    if (!this.rainN && k < 0.01) return;
    const R = this.rainN || (this.rainN = this.makeRain());
    const t = this.ctx.currentTime, v = k * (Game.state === 'play' ? 1 : 0) * (inside ? 0.3 : 1);
    R.g.gain.setTargetAtTime(0.15 * v * (inCar ? 0.55 : 1), t, 0.35);
    R.lg.gain.setTargetAtTime(0.13 * v * k * (inCar ? 2 : 1), t, 0.35);
    R.f.frequency.setTargetAtTime(inside ? 900 : inCar ? 2600 : 5200, t, 0.3);
  },
  // (V155) a gale: a howling, rising and falling roar, its pitch with the gusts; muffled indoors and in a car
  gale(w, gust, inside, inCar) {
    if (!this.ready) return;
    if (!this.galeN && w < 0.9) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.galeN) {
      const G = this.galeN = {};
      G.src = c.createBufferSource(); G.src.buffer = this.noiseBuf; G.src.loop = true;
      G.bp = c.createBiquadFilter(); G.bp.type = 'bandpass'; G.bp.frequency.value = 420; G.bp.Q.value = 2.2;
      G.bp2 = c.createBiquadFilter(); G.bp2.type = 'bandpass'; G.bp2.frequency.value = 900; G.bp2.Q.value = 5;
      G.lp = c.createBiquadFilter(); G.lp.type = 'lowpass'; G.lp.frequency.value = 2400;
      G.g = c.createGain(); G.g.gain.value = 0; G.g2 = c.createGain(); G.g2.gain.value = 0;
      G.src.connect(G.bp); G.bp.connect(G.lp); G.lp.connect(G.g); G.g.connect(this.sfx);
      G.src.connect(G.bp2); G.bp2.connect(G.g2); G.g2.connect(this.sfx);
      G.src.start(t);
    }
    const G = this.galeN, k = clamp((w - 0.9) / 1.4, 0, 1) * (Game.state === 'play' ? 1 : 0) * (inside ? 0.25 : inCar ? 0.5 : 1);
    G.g.gain.setTargetAtTime(0.5 * k, t, 0.5);
    G.g2.gain.setTargetAtTime(0.16 * k * clamp(gust - 0.7, 0, 1), t, 0.4);
    G.bp.frequency.setTargetAtTime(260 + gust * 380, t, 0.6);
    G.bp2.frequency.setTargetAtTime(600 + gust * 900, t, 0.5);
    G.lp.frequency.setTargetAtTime(inside ? 600 : inCar ? 1100 : 2600, t, 0.3);
  },
  makeRain() {
    const c = this.ctx, R = {};
    R.src = c.createBufferSource(); R.src.buffer = this.noiseBuf; R.src.loop = true;
    R.hp = c.createBiquadFilter(); R.hp.type = 'highpass'; R.hp.frequency.value = 650;
    R.f = c.createBiquadFilter(); R.f.type = 'lowpass'; R.f.frequency.value = 5200;
    R.g = c.createGain(); R.g.gain.value = 0;
    R.src.connect(R.hp); R.hp.connect(R.f); R.f.connect(R.g); R.g.connect(this.sfx);
    R.lf = c.createBiquadFilter(); R.lf.type = 'lowpass'; R.lf.frequency.value = 360;
    R.lg = c.createGain(); R.lg.gain.value = 0;
    R.src.connect(R.lf); R.lf.connect(R.lg); R.lg.connect(this.sfx);
    R.src.start();
    return R;
  },
  // a street musician's song: a strummed chord progression (four chords round and round), the volume by how close
  busk(S, dt, k) {
    if (!this.ready || Game.state !== 'play') return;
    S.beat = (S.beat || 0) - dt;
    if (S.beat > 0) return;
    S.beat = 0.5;
    S.bar = ((S.bar || 0) + 1) % 16;
    const prog = [[57, 61, 64], [52, 56, 59], [54, 57, 61], [50, 54, 57]][Math.floor(S.bar / 4)];
    const t = this.ctx.currentTime, v = 0.05 * clamp(k, 0, 1) * (S.bar % 2 ? 0.7 : 1);
    prog.forEach((m, i) => this.tone(t + i * 0.018, 440 * Math.pow(2, (m - 69) / 12), 0.7, v, 'triangle', null, 0.004));
    if (S.bar % 4 === 0) this.tone(t, 440 * Math.pow(2, (prog[0] - 12 - 69) / 12), 0.9, v * 0.9, 'sine', null, 0.004);
  },
  // thunder: a crack when it's close, then the long rolling rumble (k: how close, 0..1)
  thunder(k) {
    if (!this.ready || Game.state !== 'play') return;
    const c = this.ctx, t = c.currentTime;
    const roll = (t0, dur, vol, f0, f1) => {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur); f.Q.value = 0.9;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.08 + Math.random() * 0.2);
      g.gain.setTargetAtTime(vol * 0.55, t0 + 0.4, 0.5); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.1);
    };
    if (k > 0.7) this.noise(t, 0.45, 0.32 * k, 'highpass', 1800, 0.7, 600);
    roll(t + 0.03, 3.6 + k * 2.2, 0.55 * k, 320, 45);
    roll(t + 0.5 + Math.random() * 0.7, 2.8, 0.32 * k, 200, 40);
    roll(t + 1.5 + Math.random(), 2.4, 0.2 * k, 150, 36);
  },
  // the world goes muffled under water
  under(on) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, f = this.focusF.frequency;
    f.cancelScheduledValues(t); f.setValueAtTime(Math.min(f.value, 20000), t);
    f.exponentialRampToValueAtTime(on ? 600 : 20000, t + 0.18);
  },
  // a heartbeat while health is low
  heart(k) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.tone(t, 58, 0.16, 0.4 * k, 'sine', this.sfx, 0.004, 38);
    this.tone(t + 0.2, 52, 0.18, 0.3 * k, 'sine', this.sfx, 0.004, 34);
  },
  hit(strength, x, z) {
    if (strength > 0.4) Brain.hear('crash', x, z, { sev: clamp(strength * 0.4, 0.12, 0.45) });
    if (!this.ready) return;
    const v = clamp(strength, 0, 1) * this.att(x, z);
    if (v < 0.01) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.18 + v * 0.3, 0.5 * v, 'lowpass', 900 + v * 2600, 0.7);
    this.tone(t, 90, 0.25, 0.6 * v, 'sine', null, 0.003, 40);
    if (v > 0.45) this.noise(t + 0.02, 0.35, 0.18 * v, 'highpass', 3000, 0.6);
  },
  thud(x, z) { if (!this.ready) return; const v = this.att(x, z), t = this.ctx.currentTime; this.tone(t, 110, 0.18, 0.5 * v, 'sine', null, 0.002, 50); this.noise(t, 0.12, 0.25 * v, 'lowpass', 700); },
  punch(x, z, k = 1) {
    if (!this.ready) return;
    const v = Math.max(0.25, this.att(x, z)) * clamp(k, 0.5, 1.3), t = this.ctx.currentTime;
    this.tone(t, 120 + Math.random() * 30, 0.14, 0.55 * v, 'sine', null, 0.002, 50);
    this.noise(t, 0.07, 0.42 * v, 'bandpass', 900 + Math.random() * 500, 1.0);
    this.noise(t, 0.03, 0.25 * v, 'highpass', 2500, 0.7);
  },
  block(x, z) { if (!this.ready) return; const v = Math.max(0.25, this.att(x, z)), t = this.ctx.currentTime; this.tone(t, 180, 0.08, 0.3 * v, 'sine', null, 0.002, 110); this.noise(t, 0.06, 0.18 * v, 'lowpass', 900, 0.8); },
  whoosh(x, z, k = 1) { if (!this.ready) return; const v = Math.max(0.3, this.att(x, z)); this.noise(this.ctx.currentTime, 0.14 * k, 0.07 * v * k, 'bandpass', 420, 1.6, 2400); },
  bodyFall(x, z, k = 1) { if (!this.ready) return; const v = this.att(x, z) * clamp(k, 0.2, 1); if (v < 0.02) return; const t = this.ctx.currentTime; this.tone(t, 85, 0.22, 0.5 * v, 'sine', null, 0.004, 42); this.noise(t, 0.16, 0.3 * v, 'lowpass', 480, 0.7); },
  footstep(x, z, k = 0.4) {
    if (!this.ready) return;
    const v = this.att(x, z) * k; if (v < 0.015) return;
    const t = this.ctx.currentTime, soft = surfaceAt(x, z).mu < 0.9;
    this.noise(t, 0.05, (soft ? 0.12 : 0.18) * v, soft ? 'lowpass' : 'bandpass', soft ? 700 : 1300 + Math.random() * 700, 1.1);
    this.tone(t, 95 + Math.random() * 20, 0.06, 0.2 * v, 'sine', null, 0.002, 60);
  },
  door(open, x, z) {
    if (!this.ready) return;
    const v = Math.max(0.2, this.att(x, z)), t = this.ctx.currentTime;
    if (open) { this.noise(t, 0.04, 0.2 * v, 'highpass', 2200, 0.8); this.tone(t + 0.02, 420, 0.06, 0.06 * v, 'square', null, 0.002, 300); }
    else { this.tone(t, 95, 0.2, 0.55 * v, 'sine', null, 0.003, 55); this.noise(t, 0.14, 0.28 * v, 'lowpass', 650, 0.8); this.noise(t + 0.01, 0.03, 0.18 * v, 'highpass', 2600, 0.8); }
  },
  pop(t) { if (!this.ready) return; this.noise(t, 0.06, 0.25, 'bandpass', 380, 1.5); this.tone(t, 70, 0.08, 0.25, 'sine', null, 0.002, 40); },
  explosion(x, z) {
    Brain.hear('explosion', x, z);
    if (!this.ready) return;
    const v = Math.max(0.15, this.att(x, z)), t = this.ctx.currentTime;
    this.noise(t, 1.8, 0.9 * v, 'lowpass', 1600, 0.8, 120);
    this.tone(t, 60, 1.2, 0.8 * v, 'sine', null, 0.005, 28);
  },
  // hydraulics: the rams' hiss and the clunk of the body landing on them
  hydro(x, z, k = 1) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, a = this.att(x, z) * k;
    if (a < 0.01) return;
    this.noise(t, 0.32, 0.08 * a, 'highpass', 2600, 0.8);
    this.tone(t + 0.03, 72, 0.2, 0.12 * a, 'sine', null, 0.004, 44);
  },
  // a roll-up door: the slats rattling round the drum over the motor's hum, a clunk at the end
  rollDoor(x, z, up) {
    if (!this.ready) return;
    const v = Math.max(0.12, this.att(x, z)), t = this.ctx.currentTime, dur = 1.65;
    if (v < 0.13 && d2(x, z, camera.position.x, camera.position.z) > 60 * 60) return;
    this.tone(t, up ? 88 : 74, dur, 0.05 * v, 'sawtooth', null, 0.08, up ? 100 : 66);
    for (let i = 0; i < 24; i++) this.noise(t + i * 0.066 + Math.random() * 0.02, 0.035, (0.045 + Math.random() * 0.035) * v, 'bandpass', 1400 + Math.random() * 900, 2.2);
    this.tone(t + dur, 120, 0.14, 0.12 * v, 'sine', null, 0.003, 58);
  },
  // the turntable's motor
  turntable(dur) { if (!this.ready) return; const t = this.ctx.currentTime; this.tone(t, 56, dur, 0.06, 'triangle', null, 0.4, 61); this.noise(t, dur, 0.015, 'lowpass', 300, 0.7); },
  // the car wash: the spray's hiss, the brushes' motor and the slap of their strips, the dryer's roar (each 0..1,
  // set every frame while a car's in the bay)
  washTick(spray, brush, dry) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.wsh) {
      if (spray + brush + dry < 0.01) return;
      const bus = c.createGain(); bus.gain.value = 1; bus.connect(this.sfx);
      const W = this.wsh = { bus, next: 0 };
      const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1700;
      W.sg = c.createGain(); W.sg.gain.value = 0; src.connect(hp); hp.connect(W.sg); W.sg.connect(bus);
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.8;
      W.bg = c.createGain(); W.bg.gain.value = 0; src.connect(bp); bp.connect(W.bg); W.bg.connect(bus);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      W.dg = c.createGain(); W.dg.gain.value = 0; src.connect(lp); lp.connect(W.dg); W.dg.connect(bus);
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 52;
      const of = c.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 170;
      W.og = c.createGain(); W.og.gain.value = 0; o.connect(of); of.connect(W.og); W.og.connect(bus);
      src.start(t); o.start(t);
    }
    const W = this.wsh;
    W.sg.gain.setTargetAtTime(spray * 0.11, t, 0.15);
    W.bg.gain.setTargetAtTime(brush * 0.12, t, 0.2);
    W.dg.gain.setTargetAtTime(dry * 0.2, t, 0.3);
    W.og.gain.setTargetAtTime(brush * 0.06 + dry * 0.04, t, 0.3);
    // the strips slapping the panels
    if (brush > 0.3 && t > W.next) { W.next = t + rand(0.09, 0.14); this.noise(t, 0.05, 0.05 * brush, 'bandpass', rand(500, 900), 1.2, null, W.bus); }
  },
  // a spray gun laying a coat on
  spray() { if (!this.ready) return; const t = this.ctx.currentTime; this.noise(t, 0.85, 0.08, 'highpass', 3200, 0.6); this.noise(t + 0.92, 0.45, 0.055, 'highpass', 3600, 0.6); },
  // an impact wrench: two short bursts
  wrench() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (let b = 0; b < 2; b++) for (let i = 0; i < 9; i++) this.noise(t + b * 0.42 + i * 0.03, 0.022, 0.11, 'bandpass', 1900 + i * 30, 1.6);
    this.tone(t, 180, 0.3, 0.035, 'square', null, 0.01, 150);
  },
  horn(x, z, dur = 0.4) {
    if (dur > 0.3) Brain.hear('horn', x, z);
    if (!this.ready) return;
    const v = this.att(x, z) * 0.35, t = this.ctx.currentTime;
    if (v < 0.01) return;
    const f = 300 + Math.random() * 140;
    this.tone(t, f, dur, v * 0.5, 'square', null, 0.01); this.tone(t, f * 1.26, dur, v * 0.4, 'square', null, 0.01);
  },
  alarm(x, z) {
    Brain.hear('alarm', x, z);
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 16; i++) this.tone(t + i * 0.25, i % 2 ? 660 : 880, 0.22, 0.12, 'square', null, 0.005);
  },
  cash() { if (!this.ready) return; const t = this.ctx.currentTime; this.tone(t, 1046, 0.12, 0.18, 'triangle'); this.tone(t + 0.07, 1568, 0.22, 0.16, 'triangle'); },
  pass() { if (!this.ready) return; const t = this.ctx.currentTime; [523, 659, 784, 1046].forEach((f, i) => this.tone(t + i * 0.09, f, 0.5, 0.16, 'triangle')); },
  fail() { if (!this.ready) return; const t = this.ctx.currentTime; [392, 330, 262].forEach((f, i) => this.tone(t + i * 0.14, f, 0.45, 0.16, 'triangle')); },
  heatUp() { if (!this.ready) return; const t = this.ctx.currentTime; this.tone(t, 700, 0.25, 0.08, 'sawtooth', null, 0.01, 1300); this.tone(t + 0.25, 1300, 0.25, 0.08, 'sawtooth', null, 0.01, 700); },
  // an officer has eyes on you again: a burst of radio squelch
  spotted() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.09, 0.08, 'bandpass', 2400, 1.4);
    this.tone(t + 0.02, 1650, 0.07, 0.035, 'square');
    this.noise(t + 0.1, 0.3, 0.05, 'bandpass', 1800, 2.2);
  },
  // tyres going over a spike strip: a hiss and a slap
  // a flat tyre going round: a rubbery slap once a turn (on the rim, a scrape and a clank)
  flap(x, z, k = 1, rim = false) {
    if (!this.ready) return;
    const v = this.att(x, z) * k, t = this.ctx.currentTime;
    if (v < 0.01) return;
    if (rim) { this.noise(t, 0.09, 0.09 * v, 'bandpass', 2600, 2.5); this.tone(t, 420, 0.05, 0.03 * v, 'square', null, 0.002, 300); return; }
    this.noise(t, 0.07, 0.16 * v, 'lowpass', 420, 0.8);
    this.tone(t, 70, 0.08, 0.12 * v, 'sine', null, 0.003, 48);
  },
  // air out of a tyre
  hiss(x, z, dur = 1) { if (!this.ready) return; const v = Math.max(0.25, this.att(x, z)), t = this.ctx.currentTime; this.noise(t, dur, 0.06 * v, 'highpass', 4200, 0.7, 2600); },
  // a jack's ratchet going round
  ratchet(x, z) { if (!this.ready) return; const v = Math.max(0.3, this.att(x, z)), t = this.ctx.currentTime; for (let i = 0; i < 3; i++) this.noise(t + i * 0.045, 0.02, 0.07 * v, 'bandpass', 3100 + i * 120, 3); },
  // a lug nut cracked loose (or snugged up) with the wrench
  wrenchTurn(x, z) { if (!this.ready) return; const v = Math.max(0.3, this.att(x, z)), t = this.ctx.currentTime; this.noise(t, 0.05, 0.1 * v, 'bandpass', 1400, 2.2); this.tone(t, 900, 0.06, 0.035 * v, 'triangle', null, 0.002, 700); },
  // a wheel set down on the road
  clank(x, z) { if (!this.ready) return; const v = Math.max(0.3, this.att(x, z)), t = this.ctx.currentTime; this.tone(t, 140, 0.14, 0.12 * v, 'sine', null, 0.002, 90); this.noise(t, 0.08, 0.08 * v, 'lowpass', 900, 0.8); },
  // the repair kit's little compressor chugging
  compressor(x, z) { if (!this.ready) return; const v = Math.max(0.3, this.att(x, z)), t = this.ctx.currentTime; this.tone(t, 118, 0.24, 0.05 * v, 'sawtooth', null, 0.01, 112); this.noise(t, 0.22, 0.03 * v, 'bandpass', 700, 1.4); },
  burst(x, z) {
    if (!this.ready) return;
    const v = Math.max(0.3, this.att(x, z)), t = this.ctx.currentTime;
    this.noise(t, 0.6, 0.35 * v, 'highpass', 1800, 0.7);
    this.tone(t, 160, 0.12, 0.3 * v, 'square', null, 0.002, 70);
    this.tone(t + 0.09, 150, 0.12, 0.25 * v, 'square', null, 0.002, 60);
  },
  // helicopters: chopped noise, the chop rate and loudness from the nearest one
  heliTick(list) {
    if (!this.ready) return;
    if (!this.heliN) {
      const c = this.ctx, n = this.heliN = {};
      n.src = c.createBufferSource(); n.src.buffer = this.noiseBuf; n.src.loop = true;
      n.f = c.createBiquadFilter(); n.f.type = 'lowpass'; n.f.frequency.value = 380; n.f.Q.value = 0.9;
      n.chop = c.createGain(); n.chop.gain.value = 0.5;
      n.lfo = c.createOscillator(); n.lfo.type = 'sawtooth'; n.lfo.frequency.value = 17;
      const lg = c.createGain(); lg.gain.value = 0.5; n.lfo.connect(lg); lg.connect(n.chop.gain);
      n.g = c.createGain(); n.g.gain.value = 0;
      n.src.connect(n.f); n.f.connect(n.chop); n.chop.connect(n.g); n.g.connect(this.sfx);
      n.src.start(); n.lfo.start();
    }
    let best = Infinity;
    for (const h of list) best = Math.min(best, Math.hypot(h.x - camera.position.x, h.y - camera.position.y, h.z - camera.position.z));
    const t = this.ctx.currentTime;
    const v = Game.state === 'play' && best < 400 ? (1 - best / 400) ** 1.6 * 0.5 : 0;
    this.heliN.g.gain.setTargetAtTime(v, t, 0.3);
  },
  evaded() { if (!this.ready) return; const t = this.ctx.currentTime; [440, 554, 659].forEach((f, i) => this.tone(t + i * 0.08, f, 0.4, 0.12, 'sine')); },
  beep(go) { if (!this.ready) return; this.tone(this.ctx.currentTime, go ? 990 : 660, go ? 0.5 : 0.18, 0.2, 'sine'); },
  missionStart() { if (!this.ready) return; const t = this.ctx.currentTime; this.tone(t, 587, 0.2, 0.12, 'triangle'); this.tone(t + 0.12, 880, 0.35, 0.12, 'triangle'); },
  // ----- guns -----
  // crack: the supersonic snap; body: the blast; thump: the low punch; tail: the echo off the buildings
  GUNS: {
    pistol: { crack: 0.42, cf: 2600, body: 0.55, bd: 0.09, lp: 3200, thump: 120, tv: 0.55, td: 0.12, tail: 0.13, tl: 0.55 },
    smg: { crack: 0.3, cf: 3000, body: 0.42, bd: 0.06, lp: 3600, thump: 140, tv: 0.38, td: 0.08, tail: 0.08, tl: 0.38 },
    shotgun: { crack: 0.38, cf: 1800, body: 0.75, bd: 0.18, lp: 2000, thump: 75, tv: 0.85, td: 0.22, tail: 0.18, tl: 0.85 },
    rifle: { crack: 0.55, cf: 3400, body: 0.55, bd: 0.08, lp: 3800, thump: 100, tv: 0.55, td: 0.12, tail: 0.14, tl: 0.6 },
    marksman: { crack: 0.65, cf: 3000, body: 0.7, bd: 0.14, lp: 3000, thump: 70, tv: 0.85, td: 0.24, tail: 0.2, tl: 1.2 },
  },
  gunshot(kind, x, z, mine) {
    // (V182: suppressed: a cough and the action cycling, heard a few metres off)
    if (kind === 'suppressed') {
      Brain.hear('suppressed', x, z, { by: mine ? Player : null, sev: 0.3 });
      if (!this.ready) return;
      const v = mine ? 1 : clamp(1 - Math.hypot(x - camera.position.x, z - camera.position.z) / 60, 0, 1) ** 1.5; if (v < 0.01) return;
      const t = this.ctx.currentTime;
      this.noise(t, 0.05, 0.22 * v, 'bandpass', 1100, 0.9); this.tone(t, 150, 0.06, 0.18 * v, 'sine', null, 0.001, 70); this.noise(t + 0.03, 0.03, 0.08 * v, 'highpass', 3000, 0.7);
      return;
    }
    Brain.hear(kind === 'marksman' ? 'marksman' : 'gunshot', x, z, { by: mine ? Player : null });
    if (!this.ready) return;
    const G = this.GUNS[kind] || this.GUNS.pistol;
    const dist = mine ? 0 : Math.hypot(x - camera.position.x, z - camera.position.z);
    const att = mine ? 1 : clamp(1 - dist / 420, 0, 1) ** 1.6;
    if (att < 0.01) return;
    const t = this.ctx.currentTime, far = clamp(dist / 140, 0, 1), v = att * (mine ? 1 : 0.85);
    this.noise(t, 0.035, G.crack * v * (1 - far * 0.75), 'highpass', G.cf * (1 - far * 0.6), 0.6);
    this.noise(t, G.bd + far * 0.05, G.body * v, 'lowpass', lerp(G.lp, 700, far), 0.8);
    this.tone(t, G.thump, G.td, G.tv * v, 'sine', null, 0.001, G.thump * 0.4);
    this.noise(t + 0.025 + far * 0.1, G.tl, G.tail * v, 'lowpass', lerp(900, 420, far), 0.6);
  },
  // fabric dragged over the head (the ski mask)
  cloth() { if (!this.ready) return; const t = this.ctx.currentTime; this.noise(t, 0.22, 0.09, 'bandpass', 1800, 0.7, 900); this.noise(t + 0.12, 0.16, 0.06, 'bandpass', 2600, 0.8, 1400); },
  whiz() { if (!this.ready) return; const t = this.ctx.currentTime; this.noise(t, 0.13, 0.16, 'bandpass', 3200, 2.2, 700); },
  tink(x, z, k = 1) {
    if (!this.ready) return;
    const v = Math.max(0.15, this.att(x, z)) * k, t = this.ctx.currentTime;
    this.tone(t, 1900 + Math.random() * 1400, 0.09, 0.1 * v, 'triangle', null, 0.001);
    this.noise(t, 0.04, 0.14 * v, 'highpass', 3500, 0.7);
  },
  // a big pane of glass coming down: the crack, the crash, then the pieces raining on the floor
  shatter(x, z, k = 1) {
    Brain.hear('crash', x, z, { sev: 0.4 });
    if (!this.ready) return;
    const v = Math.max(0.2, this.att(x, z)) * k, t = this.ctx.currentTime;
    this.noise(t, 0.05, 0.5 * v, 'highpass', 2200, 0.8);
    this.noise(t + 0.01, 0.45, 0.32 * v, 'bandpass', 5200, 0.9, 2600);
    this.tone(t, 140, 0.18, 0.35 * v, 'sine', null, 0.002, 60);
    for (let i = 0; i < 14; i++) { const tt = t + 0.12 + Math.random() * 0.9; this.tone(tt, 2200 + Math.random() * 2800, 0.06 + Math.random() * 0.05, (0.05 + Math.random() * 0.06) * v, 'triangle', null, 0.001); }
    this.noise(t + 0.2, 0.8, 0.12 * v, 'highpass', 4500, 0.6);
  },
  pickup() { if (!this.ready) return; const t = this.ctx.currentTime; this.tone(t, 660, 0.08, 0.12, 'triangle'); this.tone(t + 0.06, 990, 0.14, 0.12, 'triangle'); this.noise(t, 0.05, 0.08, 'highpass', 2500, 0.8); },
  click(k = 1, f = 1) { if (!this.ready) return; const t = this.ctx.currentTime; this.noise(t, 0.025, 0.22 * k, 'bandpass', 2600 * f, 1.4); this.tone(t, 700 * f, 0.03, 0.08 * k, 'square', null, 0.001, 300 * f); },
  dry() { this.click(0.7, 1.4); },
  equip() { if (!this.ready) return; const t = this.ctx.currentTime; this.noise(t, 0.06, 0.1, 'bandpass', 1400, 1); this.click(0.5, 0.9); },
  reloadSound(kind, phase) {
    if (!this.ready) return;
    if (phase === 'out') this.click(0.6, 0.7);
    else if (phase === 'in') this.click(0.9, 1);
    else if (phase === 'rack') { const t = this.ctx.currentTime; this.click(1, 0.8); setTimeout(() => this.click(1, 1.1), 110); this.noise(t, 0.12, 0.08, 'bandpass', 900, 1); }
    else if (phase === 'shell') this.click(0.7, 0.85);
  },
  shellDrop() { if (!this.ready) return; const t = this.ctx.currentTime + 0.35 + Math.random() * 0.15; this.tone(t, 3200 + Math.random() * 900, 0.05, 0.025, 'sine', null, 0.001); this.tone(t + 0.07, 2900 + Math.random() * 900, 0.04, 0.015, 'sine', null, 0.001); },
  update(dt) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const v = Player.vehicle;
    const e = this.eng;
    const playing = Game.state === 'play';
    if (v && !v.dead && playing && Player.state === 'car') {
      const T = v.t, cyl = T.cyl || 4;
      const rpm = v.rpm || 850, rn = clamp(rpm / T.redline, 0, 1.05);
      const gas = v.gas || 0;
      const fire = rpm / 60 * cyl / 2;
      e.o1.frequency.setTargetAtTime(fire, t, 0.025);
      e.o2.frequency.setTargetAtTime(fire / 2, t, 0.025);
      e.o3.frequency.setTargetAtTime(fire * 2.01, t, 0.025);
      e.f.frequency.setTargetAtTime(220 + gas * 1500 + rn * 1700, t, 0.05);
      e.body.frequency.setTargetAtTime(90 + rn * 160, t, 0.08);
      let lvl = 0.03 + gas * 0.045 + rn * 0.035;
      if (rpm >= T.redline * 0.985 && gas > 0.5) lvl *= (Game.time * 28) % 1 < 0.5 ? 1 : 0.35;
      // (V153: an airboat is loud: the aero engine, and the propeller's roar on top of it)
      if (T.airboat) lvl *= 1.45;
      if (T.prop) lvl *= 1.3;
      // (V178: a bicycle has no engine)
      if (T.pedal) lvl = 0;
      // (V192: an e-scooter: a quiet whine)
      if (T.scoot) lvl *= 0.16;
      // out of gas: the engine's dead; nearly out, it coughs
      if (Fuel.dead(v)) lvl = 0; else if (Fuel.sput > 0) lvl *= 0.3;
      e.g.gain.setTargetAtTime(lvl, t, 0.04);
      e.nf.frequency.setTargetAtTime(fire * 3 + 200, t, 0.05);
      e.ng.gain.setTargetAtTime(Fuel.dead(v) ? 0 : (T.airboat ? 0.12 + gas * 0.9 : gas * rn * 0.5), t, 0.06);
      // a tuning garage's race build: the turbo whistles as it spools, and sighs when you lift
      if (v.mods && v.mods.engine === 3 && !Fuel.dead(v)) {
        if (!this.turbo) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sine'; o.frequency.value = 1800; g.gain.value = 0; o.connect(g); g.connect(this.sfx); o.start(t); this.turbo = { o, g, gas: 0 }; }
        const TB = this.turbo, boost = gas * smooth01((rn - 0.25) / 0.5);
        TB.o.frequency.setTargetAtTime(1700 + rn * 2900, t, 0.12);
        TB.g.gain.setTargetAtTime(boost * 0.016, t, boost > TB.gas ? 0.25 : 0.06);
        if (TB.gas > 0.6 && gas < 0.15 && rn > 0.45) this.noise(t, 0.32, 0.07, 'highpass', 2600, 0.7, 5200);
        TB.gas = gas;
      } else if (this.turbo) this.turbo.g.gain.setTargetAtTime(0, t, 0.05);
      if (v.shifted) {
        e.dip.gain.cancelScheduledValues(t); e.dip.gain.setValueAtTime(0.35, t); e.dip.gain.linearRampToValueAtTime(1, t + 0.16);
        if (v.shifted > 0 && cyl >= 6 && rn > 0.6) this.pop(t + 0.02);
        v.shifted = 0;
      }
      const slip = v.onGround && v.speed > 3 ? clamp((v.slip - 2.8) / 7, 0, 1) : 0;
      const soft = v.surfMu < 0.9;
      this.skid.g.gain.setTargetAtTime(slip * (soft ? 0.06 : 0.12), t, 0.05);
      this.skid.og.gain.setTargetAtTime(soft ? 0 : slip * slip * 0.035, t, 0.05);
      this.skid.o.frequency.setTargetAtTime(620 + Math.min(v.speed, 30) * 9, t, 0.1);
      const sp = v.speed;
      this.wind.g.gain.setTargetAtTime(clamp(sp / 55, 0, 1) ** 2 * 0.07, t, 0.2);
      this.wind.rg.gain.setTargetAtTime(v.onGround && v.surfBump > 0 ? clamp(sp / 20, 0, 1) * v.surfBump * 0.12 : 0, t, 0.1);
      const hornOn = ((Input.state.horn && !Wash.run) || Garages.hornOn()) && playing;
      // the horn a garage fitted: its own pitch and tone; a melody horn plays its tune while it's held
      const hs = v.mods && v.mods.horn && v.mods.horn !== 'stock' && typeof MOD_HORN !== 'undefined' ? MOD_HORN.find(h => h.id === v.mods.horn) || null : null;
      if (hs !== this.hornStyle) {
        this.hornStyle = hs;
        const H = hs || { f: [349, 440], wave: 'square' };
        this.hornN.o1.type = this.hornN.o2.type = H.wave;
        this.hornN.o1.frequency.setValueAtTime(H.f[0], t); this.hornN.o2.frequency.setValueAtTime(H.f[1], t);
      }
      if (hs && hs.tune) {
        // (the tune starts over each time it's pressed, or when the horn's just been changed to this one)
        if (hornOn && (!this.hornWas || this.hornTune !== hs || !(this.hornT0 <= t))) { this.hornT0 = t; this.hornTune = hs; }
        if (hornOn) { const f = hs.tune[Math.floor((t - this.hornT0) / 0.17) % hs.tune.length]; if (f > 0) { this.hornN.o1.frequency.setTargetAtTime(f, t, 0.004); this.hornN.o2.frequency.setTargetAtTime(f * 1.5, t, 0.004); } }
      }
      this.hornWas = hornOn;
      this.hornN.g.gain.setTargetAtTime(hornOn ? 0.07 : 0, t, 0.02);
    } else {
      e.g.gain.setTargetAtTime(0, t, 0.1);
      e.ng.gain.setTargetAtTime(0, t, 0.1);
      this.skid.g.gain.setTargetAtTime(0, t, 0.05);
      this.skid.og.gain.setTargetAtTime(0, t, 0.05);
      this.wind.g.gain.setTargetAtTime(0, t, 0.2);
      this.wind.rg.gain.setTargetAtTime(0, t, 0.1);
      this.hornN.g.gain.setTargetAtTime(0, t, 0.03);
      if (this.turbo) this.turbo.g.gain.setTargetAtTime(0, t, 0.05);
    }
    // the street's own sound: how many cars are moving near, and how fast
    {
      const am = this.amb;
      am.t -= dt;
      if (am.t <= 0) {
        am.t = 0.25;
        let L = 0;
        const cx = camera.position.x, cz = camera.position.z;
        for (const o of Vehicles.list) {
          if (o.dead || o.asleep || o.isPlayer || !o.driver || o.t.air || o.t.boat) continue;
          const dd = d2(o.x, o.z, cx, cz);
          if (dd > 90 * 90) continue;
          L += (1 - Math.sqrt(dd) / 90) ** 2 * (0.25 + Math.min(1, o.speed / 13));
        }
        am.lvl = L;
      }
      const shut = (World.indoor || 0) > 0.5 || (typeof Underwater !== 'undefined' && Underwater.on);
      const k = playing && !shut ? Math.min(1, am.lvl / 5) : 0, inCar = !!(v && Player.state === 'car');
      am.g1.gain.setTargetAtTime(k * (inCar ? 0.12 : 0.2), t, 0.5);
      am.g2.gain.setTargetAtTime(k * (inCar ? 0.025 : 0.06), t, 0.5);
    }
    // the loudest other engine within earshot
    {
      let best = null, bd = 32 * 32;
      for (const o of Vehicles.list) {
        if (o === v || o.dead || o.asleep || !o.driver) continue;
        const dd = d2(o.x, o.z, camera.position.x, camera.position.z);
        if (dd < bd) { bd = dd; best = o; }
      }
      const n2 = this.npcEng;
      if (best && playing) {
        const fire = (best.rpm || 850) / 60 * (best.t.cyl || 4) / 2;
        n2.o1.frequency.setTargetAtTime(fire, t, 0.05); n2.o2.frequency.setTargetAtTime(fire / 2, t, 0.05);
        n2.f.frequency.setTargetAtTime(250 + (best.gas || 0) * 900, t, 0.08);
        n2.g.gain.setTargetAtTime((1 - Math.sqrt(bd) / 32) ** 2 * (0.02 + (best.gas || 0) * 0.03), t, 0.1);
      } else n2.g.gain.setTargetAtTime(0, t, 0.2);
    }
    // sirens: loudness from the nearest unit with lights on
    let near = Infinity;
    for (const u of Vehicles.list) if (u.siren && !u.dead && !u.quietSiren) near = Math.min(near, Math.hypot(u.x - camera.position.x, u.z - camera.position.z));
    const sv = playing && near < 220 ? (1 - near / 220) ** 1.5 * 0.07 : 0;
    const ph = (Game.time * 0.45) % 1, tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
    this.siren.o.frequency.setTargetAtTime(640 + tri * 520, t, 0.03);
    this.siren.g.gain.setTargetAtTime(sv, t, 0.1);
    // radio only plays in a vehicle
    const radioOn = playing && v && Save.d.settings.station > 0;
    // (V162: under the DJ's voice, a dip)
    this.music.gain.setTargetAtTime(radioOn ? this.musicVol * 0.55 * Radio.duck() : 0, t, 0.25);
    this.radioTick(radioOn);
    this.partyTick(this.partyOn && Game.state === 'play' ? (this.partyLevel || 0) : 0);
    this.loungeTick(playing ? (this.loungeLevel || 0) : 0);
    this.crowdTick(playing ? (this.crowdLevel || 0) : 0, this.crowdExcite || 0);
    // a tense score under a chase when there's no radio
    const lvl = Police.heatLevel;
    const scoreOn = playing && lvl > 0 && !radioOn && !Game.over;
    this.score.gain.setTargetAtTime(scoreOn ? this.musicVol * (0.32 + lvl * 0.05) * (Police.seen ? 1 : 0.6) : 0, t, scoreOn ? 0.6 : 1.2);
    this.scoreTick(scoreOn, lvl);
  },
  // ---------- chase score: a pulse, a low drone, hats that pick up with the heat ----------
  scoreTick(on, lvl) {
    const c = this.ctx, t = c.currentTime;
    if (!this.sc) this.sc = { next: 0, step: 0 };
    const S = this.sc;
    if (!on) { S.next = 0; return; }
    if (S.next < t) S.next = t + 0.05;
    const bpm = 112 + lvl * 6, st = 60 / bpm / 4;
    // root note moves every two bars through a minor figure
    const roots = [55, 55, 49, 52], bar = Math.floor(S.step / 32) % 4, root = roots[bar];
    while (S.next < t + 0.25) {
      const k = S.step % 16, tt = S.next;
      if (k % 4 === 0) { this.tone(tt, root * 2, 0.18, 0.22, 'sawtooth', this.score, 0.004, root * 1.9); this.tone(tt, root, 0.3, 0.3, 'sine', this.score, 0.004); }
      if (k === 6 || k === 14) this.tone(tt, root * 2, 0.12, 0.12, 'sawtooth', this.score, 0.004);
      if (lvl >= 2 && k % 2 === 1) this.noise(tt, 0.04, 0.05, 'highpass', 7000, 0.7, null, this.score);
      if (lvl >= 3 && (k === 4 || k === 12)) this.noise(tt, 0.16, 0.16, 'bandpass', 1600, 0.9, 500, this.score);
      if (lvl >= 4 && k === 0) this.tone(tt, root * 3, 0.5, 0.06, 'square', this.score, 0.02, root * 3.02);
      S.step++; S.next += st;
    }
  },
  // (V154) an alligator's hiss: a long breathy rasp; a wading bird's harsh croak as it lifts off
  hiss(x, z) { if (!this.ready) return; const v = Math.max(0.15, this.att(x, z)), t = this.ctx.currentTime; this.noise(t, 1.1, 0.32 * v, 'bandpass', 3200, 0.6, 2400); this.noise(t + 0.05, 0.95, 0.14 * v, 'highpass', 5200, 0.7); },
  howl(x, z) { if (!this.ready) return; const v = Math.max(0.08, this.att(x, z) * 2), t = this.ctx.currentTime; for (let i = 0; i < 3; i++) { const tt = t + i * 0.55 + Math.random() * 0.2, f = 520 + Math.random() * 160; this.tone(tt, f * 0.8, 0.9, 0.05 * v, 'sine', null, 0.15, f * 1.25); this.tone(tt + 0.6, f * 1.2, 0.5, 0.035 * v, 'sine', null, 0.05, f * 0.7); } },
  croak(x, z, size = 1) { if (!this.ready) return; const v = this.att(x, z); if (v < 0.02) return; const t = this.ctx.currentTime, f = 240 / size; this.tone(t, f, 0.24, 0.1 * v, 'sawtooth', null, 0.01, f * 0.7); this.noise(t, 0.22, 0.1 * v, 'bandpass', 900 / size, 2); },
  bark(x, z) {
    if (!this.ready) return;
    const v = Math.max(0.12, this.att(x, z)), t = this.ctx.currentTime;
    const n = Math.random() < 0.5 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const tt = t + i * 0.24, f = 380 + Math.random() * 80;
      this.tone(tt, f, 0.12, 0.22 * v, 'sawtooth', null, 0.004, f * 0.5);
      this.noise(tt, 0.1, 0.2 * v, 'bandpass', 950, 1.5);
    }
  },
  // ---------- the house-party track: an original four-on-the-floor groove at 124 bpm ----------
  partyTick(level) {
    if (!this.ready) return;
    const c = this.ctx;
    if (!this.partyBus) { this.partyBus = c.createGain(); this.partyBus.gain.value = 0; this.partyBus.connect(this.focusF); this.pp = { step: 0, next: 0, bar: 0 }; }
    this.partyBus.gain.setTargetAtTime(level * 0.55 * (Save.d.settings.music ?? 0.55) / 0.55, c.currentTime, 0.4);
    if (level <= 0.002) { this.pp.next = 0; return; }
    const R = this.pp, now = c.currentTime;
    if (R.next < now) R.next = now + 0.05;
    const sx = 60 / 124 / 4;
    while (R.next < now + 0.25) { this.houseStep(R, R.next, sx); R.step++; if (R.step % 16 === 0) R.bar++; R.next += sx; }
  },
  // the pianist at the Gilded Tide: slow lounge jazz (a chord in the left hand on one and three, a lazy swung line
  // in the right), and somewhere on the floor now and then a slot machine paying out
  loungeTick(level) {
    if (!this.ready) return;
    const c = this.ctx;
    if (!this.loungeBus) { this.loungeBus = c.createGain(); this.loungeBus.gain.value = 0; this.loungeBus.connect(this.focusF); this.lp = { step: 0, next: 0, bar: 0, i: 10 }; }
    this.loungeBus.gain.setTargetAtTime(level * 0.5 * (Save.d.settings.music ?? 0.55) / 0.55, c.currentTime, 0.5);
    if (level <= 0.002) { this.lp.next = 0; return; }
    const R = this.lp, now = c.currentTime, sx = 60 / 84 / 2;
    if (R.next < now) R.next = now + 0.05;
    while (R.next < now + 0.3) { this.loungeStep(R, R.next, sx); R.step++; if (R.step % 8 === 0) R.bar++; R.next += sx; }
  },
  // ---------- the crowd at the stadium: a bed of voices that swells when the home side attacks, songs and
  // clapping now and then, a roar for a goal; the referee's whistle; the thump of a kick ----------
  // the elevated trains: a low rumble and the wheels' beat over the rail joints, louder as one passes
  metroTick(level, speed, dt) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.metroBus) {
      const bus = this.metroBus = c.createGain(); bus.gain.value = 0; bus.connect(this.sfx);
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 0.7;
      s.connect(lp); lp.connect(bus); s.start(t, Math.random());
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 62;
      const of = c.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 180;
      const og = c.createGain(); og.gain.value = 0.25;
      o.connect(of); of.connect(og); og.connect(bus); o.start(t);
      this.mt = { o, next: 0 };
    }
    this.metroBus.gain.setTargetAtTime(level * 0.16, t, 0.3);
    this.mt.o.frequency.setTargetAtTime(45 + speed * 3.2, t, 0.3);
    if (level > 0.05 && speed > 2 && t > this.mt.next) {
      const gap = 14 / speed;
      this.mt.next = t + gap;
      this.noise(t, 0.05, 0.06 * level, 'bandpass', 380, 1.4, null, this.metroBus);
      this.noise(t + 0.11, 0.05, 0.05 * level, 'bandpass', 420, 1.4, null, this.metroBus);
    }
  },
  // the doors' two-note chime at a station
  metroChime(x, z) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, d = Math.hypot(x - camera.position.x, z - camera.position.z), v = clamp(1 - d / 110, 0, 1) * 0.07;
    if (v <= 0) return;
    this.tone(t, 988, 0.35, v, 'sine', null, 0.01); this.tone(t + 0.38, 784, 0.5, v, 'sine', null, 0.01);
  },
  crowdTick(level, excite) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.crowdBus) {
      const bus = this.crowdBus = c.createGain(); bus.gain.value = 0; bus.connect(this.sfx);
      // two bands of noise: the low murmur of thousands and the brighter edge of nearer voices
      for (const [f, q, v] of [[520, 0.55, 1], [1500, 0.9, 0.45]]) {
        const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
        const g = c.createGain(); g.gain.value = v;
        s.connect(bp); bp.connect(g); g.connect(bus); s.start(t, Math.random());
      }
      this.cr = { boost: 0, next: 0, chant: 0 };
    }
    const R = this.cr;
    R.boost = Math.max(0, R.boost - 0.016 * 0.35);
    const swell = 0.55 + 0.45 * Math.sin(t * 0.37) * Math.sin(t * 0.13 + 1.0);
    const v = level * 0.11 * (0.45 + 0.35 * swell + 0.6 * clamp(excite, 0, 1) + 1.4 * R.boost);
    this.crowdBus.gain.setTargetAtTime(v, t, 0.35);
    if (level < 0.02) return;
    // now and then a song goes round, with clapping on the beat
    if (t > R.next) {
      R.next = t + 9 + Math.random() * 14;
      const beat = 0.42;
      for (let k = 0; k < 12; k++) {
        const tk = t + k * beat;
        if (k % 4 !== 3) this.noise(tk, 0.09, 0.05 * level, 'bandpass', 1900, 0.9, null, this.crowdBus);
        if (k % 2 === 0) this.noise(tk + 0.02, 0.36, 0.035 * level, 'bandpass', 640 + (k % 4) * 90, 3.5, 760 + (k % 4) * 60, this.crowdBus);
      }
    }
  },
  // a goal: the whole ground on its feet (k: how much of it)
  roar(k = 1) {
    if (!this.ready || !this.crowdBus) return;
    this.cr.boost = Math.max(this.cr.boost, k);
    const t = this.ctx.currentTime, lv = this.crowdLevel || 0;
    if (lv < 0.02) return;
    this.noise(t, 3.2, 0.12 * lv * k, 'bandpass', 700, 0.5, 1100, this.crowdBus);
    this.noise(t + 0.1, 2.6, 0.06 * lv * k, 'bandpass', 1800, 0.7, 2400, this.crowdBus);
  },
  // the referee: n blasts
  whistle(n = 1) {
    if (!this.ready) return;
    const lv = this.crowdLevel || 0;
    if (lv < 0.05) return;
    const t = this.ctx.currentTime;
    for (let k = 0; k < n; k++) {
      const tk = t + k * 0.55, d = k === n - 1 && n > 1 ? 0.7 : 0.32;
      this.tone(tk, 2930, d, 0.07 * lv, 'sine', null, 0.01);
      this.tone(tk, 2990, d, 0.035 * lv, 'square', null, 0.01);
    }
  },
  kick(x, z) {
    if (!this.ready) return;
    const v = this.att(x, z);
    if (v < 0.02) return;
    const t = this.ctx.currentTime;
    this.tone(t, 150, 0.08, 0.22 * v, 'sine', null, 0.002, 70);
    this.noise(t, 0.04, 0.1 * v, 'bandpass', 1200, 1.2);
  },
  piano(out, t, midi, dur, vol) { this.synthTo(out, t, midi, dur, vol, 'triangle', 2600); this.synthTo(out, t, midi + 12, dur * 0.45, vol * 0.22, 'sine', 4000); },
  loungeStep(R, t, sx) {
    const st = R.step % 8, out = this.loungeBus;
    // Cmaj7, Am7, Dm7, G7 and round again
    const prog = [[48, 52, 55, 59], [45, 52, 55, 60], [50, 53, 57, 60], [43, 53, 55, 59]][R.bar % 4];
    if (st === 0) { this.piano(out, t, prog[0], sx * 6, 0.15); for (const n of prog.slice(1)) this.piano(out, t + 0.025, n + 12, sx * 3.5, 0.055); }
    if (st === 4) for (const n of prog.slice(1)) this.piano(out, t, n + 12, sx * 3, 0.045);
    // the right hand walks up and down the scale, landing on a note of the chord on the beat
    const SC = [0, 2, 4, 5, 7, 9, 11], mid = i => 60 + 12 * Math.floor(i / 7) + SC[((i % 7) + 7) % 7];
    if (Math.random() < (st % 2 ? 0.3 : 0.72)) {
      R.i = clamp(R.i + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)], 7, 17);
      if (st % 2 === 0) { const pcs = prog.slice(1).map(n => n % 12); for (let d = 0; d < 3; d++) { if (pcs.includes(mid(R.i + d) % 12)) { R.i += d; break; } if (pcs.includes(mid(R.i - d) % 12)) { R.i -= d; break; } } }
      this.piano(out, t + (st % 2 ? sx * 0.3 : 0), mid(R.i), sx * 2.4, 0.07);
    }
    if (Math.random() < 0.01) for (let k = 0; k < 6; k++) this.tone(t + k * 0.075, this.mtof(84 + [0, 4, 7, 12, 7, 12][k]), 0.14, 0.012, 'sine', out);
  },
  synthTo(out, t, midi, dur, vol, type, cutoff) {
    const c = this.ctx;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 2;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    f.connect(g); g.connect(out);
    const o = c.createOscillator(); o.type = type; o.frequency.value = this.mtof(midi);
    o.connect(f); o.start(t); o.stop(t + dur + 0.05);
  },
  houseStep(R, t, sx) {
    const st = R.step % 16, out = this.partyBus;
    if (st % 4 === 0) this.tone(t, 118, 0.3, 0.95, 'sine', out, 0.002, 44);
    if (st % 4 === 2) this.noise(t, 0.12, 0.14, 'highpass', 8000, 0.7, null, out);
    if (st % 2 === 1) this.noise(t, 0.03, 0.05, 'highpass', 9500, 0.7, null, out);
    if (st === 4 || st === 12) for (let i = 0; i < 3; i++) this.noise(t + i * 0.011, 0.14, 0.2, 'bandpass', 1400, 1.1, null, out);
    // Fm7 - Dbmaj7 - Abmaj7 - Eb: bass on the off-beats, chord stabs, a riff every other bar
    const prog = [[41, 56, 60, 63], [37, 53, 56, 60], [44, 55, 60, 63], [39, 55, 58, 63]][R.bar % 4];
    if (st % 4 === 2) this.synthTo(out, t, prog[0], sx * 1.6, 0.32, 'sawtooth', 320);
    if (st % 8 === 3 || st % 8 === 6) for (const n of prog.slice(1)) this.synthTo(out, t, n, sx * 1.3, 0.05, 'square', 1900);
    if (R.bar % 2 === 0 && (st === 0 || st === 3 || st === 6 || st === 10)) for (const n of prog.slice(1)) this.synthTo(out, t, n + 12, sx * 2.2, 0.03, 'triangle', 3200);
  },
  // ---------- radio ----------
  radioInit() {
    this.rad = { step: 0, next: 0, station: -1, bar: 0, crackle: null, seed: 1 };
  },
  nextStation(dir = 1) {
    const s = Save.d.settings;
    s.station = ((s.station || 0) + dir + STATIONS.length) % STATIONS.length;
    Save.write();
    // (the song that's on: shown with the station's name, once its first bar has picked one)
    const R = this.rad;
    HUD.radio(STATIONS[s.station], R && R.station === s.station && R.title && s.station !== 6 ? `${R.title} — ${R.artist}` : null);
    if (R) R.next = 0;
  },
  radioTick(on) {
    if (!this.ready || !this.rad) return;
    const R = this.rad, c = this.ctx;
    const st = Save.d.settings.station;
    if (!on) { if (R.crackle) { try { R.crackle.stop(); } catch (e) { /* ignore */ } R.crackle = null; } R.next = 0; Radio.tick(false); return; }
    if (st !== R.station) { R.station = st; R.step = 0; R.bar = 0; R.next = 0; if (R.crackle) { try { R.crackle.stop(); } catch (e) { /* ignore */ } R.crackle = null; } Radio.newSong(R, st, true); R.genre = RADIO.st[st] && RADIO.st[st].genre; HUD.radio(STATIONS[st], st !== 6 && R.title ? `${R.title} — ${R.artist}` : null); }
    Radio.tick(true, st);
    if (st === 2 && !R.crackle) {
      const s = c.createBufferSource(); s.buffer = this.crackleBuf; s.loop = true;
      const g = c.createGain(); g.gain.value = 0.5; s.connect(g); g.connect(this.musicIn); s.start(); R.crackle = s;
    }
    const now = c.currentTime;
    if (R.next < now) R.next = now + 0.05;
    const S = RADIO.st[st] || RADIO.st[1], bpm = S.bpm * (R.tempo || 1);
    const sixteenth = 60 / bpm / 4;
    while (R.next < now + 0.25) {
      // (each song in its own key)
      this.tr = R.key || 0;
      const g = S.genre;
      if (g === 'synth') this.synthwaveStep(R, R.next, sixteenth);
      else if (g === 'lofi') this.lofiStep(R, R.next, sixteenth);
      else if (g === 'dembow') this.dembowStep(R, R.next, sixteenth);
      else if (g === 'trap') this.trapStep(R, R.next, sixteenth);
      else if (g === 'house') this.houseStep(R, R.next, sixteenth);
      else this.talkStep(R, R.next, sixteenth);
      this.tr = 0;
      R.step++;
      if (R.step % 16 === 0) { R.bar++; Radio.onBar(R, st); }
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
    const o = c.createOscillator(); o.type = type; o.frequency.value = this.mtof(midi + (this.tr || 0)); o.detune.value = detune;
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
