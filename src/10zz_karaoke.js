// ============================================================
// V74: karaoke nights in the lounges. From 8 in the evening till 2 the lounge bars put the karaoke on: a little
// stage at the back with a pink edge, the lyrics on a screen over it, a mic on a stand. People from the room get
// up and sing (some of them well), the backing track plays, the words light up as they go, and the room claps.
// You: E by the stage ($5) and pick a song; you're up next. On the stage the lyrics come up on your screen too:
// press Space as each word lights up and you sing it (on time, in tune; late, early or not at all and it's a mess).
// At the end the room lets you know how it went, and your best is kept.
// The songs are this game's own.
// ============================================================
const KARA = { hours: [20, 26], price: 5 };
const KARA_SONGS = [
  { title: 'Neon Avenue', bpm: 112, root: 52, minor: false, prog: [0, 4, 5, 3], lines: ['Driving down the neon avenue tonight', 'Every window shining gold and white', 'Turn the radio up and roll the windows down', 'We\'re the only ones awake in this whole town', 'Oh oh, Cobalt Bay', 'Take me where the night won\'t fade away', 'Oh oh, Cobalt Bay', 'Sing it loud until the break of day'] },
  { title: 'Paper Hearts', bpm: 80, root: 50, minor: true, prog: [0, 5, 2, 6], lines: ['I folded every letter into paper hearts', 'I kept them in a box, I kept them in the dark', 'You never read a single word I wrote', 'But I still know the last line by heart', 'Paper hearts, they never break', 'They only tear a little when you walk away', 'Paper hearts, so light, so thin', 'Let the rain come wash them in'] },
  { title: 'Highway Lights', bpm: 128, root: 45, minor: true, prog: [0, 6, 5, 6], lines: ['Engine running, I can\'t sleep tonight', 'Chasing down the highway lights', 'Nothing in the mirror but the past', 'Hold on tight, we\'re going fast', 'Hey! Highway lights', 'Burning through the summer night', 'Hey! Highway lights', 'Everything is gonna be alright'] },
  { title: 'Sunday Morning', bpm: 96, root: 55, minor: false, prog: [0, 3, 4, 0], lines: ['Sunday morning, coffee on the stove', 'Sunlight on the kitchen floor', 'No alarm and nowhere we need to go', 'Stay in bed a little more', 'La la la, Sunday', 'Slow and easy, come what may', 'La la la, Sunday', 'Let\'s just waste the whole day'] },
];
const Karaoke = {
  cur: null, queued: null, rec: null, npcWait: 4, screen: null, clk: 0,
  isOn() { const h = Time.hour; return h >= KARA.hours[0] || h < KARA.hours[1] - 24; },
  room() { const ins = Interiors.inside, rec = ins && Interiors.built.get(ins.id); return rec && rec.fit && rec.fit.kara ? rec : null; },
  spotText() {
    if (!this.isOn()) return 'Karaoke night: from 8 till 2';
    if (this.cur && this.cur.you) return null;
    if (this.queued) return `You're up next: "${this.queued.title}"`;
    return `Sing a song ($${KARA.price})`;
  },
  // pick a song
  ask(rec) {
    if (!this.isOn()) { HUD.toast('Karaoke\'s from 8 tonight'); return; }
    if (this.queued || (this.cur && this.cur.you)) return;
    HUD.openShop('custom', { title: 'Karaoke', sub: `Pick a song ($${KARA.price}). You'll go up next.`, items: () => KARA_SONGS.map(S => ({ name: S.title, desc: `${S.bpm < 90 ? 'Slow' : S.bpm > 120 ? 'Fast' : 'Easy'} · "${S.lines[0]}..."`, price: KARA.price, btnText: 'Sing it', custom: () => this.pick(S) })) });
  },
  pick(S) {
    this.queued = S;
    HUD.toast(`"${S.title}": you're up next`);
    if (this.cur && !this.cur.you) this.cur.endT = Math.min(this.cur.endT, this.clk + 0.5);
  },
  // ---------- the screen over the stage ----------
  ensureScreen(rec) {
    const K = rec.fit.kara.screen;
    if (!this.screen) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 400;
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      this.screen = { c, g: c.getContext('2d'), tex, m, key: '' };
    }
    const sc = this.screen;
    if (sc.rec !== rec) {
      if (sc.m.parent) sc.m.parent.remove(sc.m);
      sc.m.scale.set(K.w, Math.min(K.h, K.w * 0.39), 1); sc.m.position.set(K.x, K.y, K.z + 0.01);
      rec.group.add(sc.m); sc.rec = rec; sc.key = '';
    }
  },
  drawScreen() {
    const sc = this.screen, C = this.cur;
    if (!sc) return;
    const key = C ? C.line + '|' + C.words.filter(w => w.state).length + '|' + C.idx : this.queued ? 'q' + this.queued.title : 'idle';
    if (key === sc.key) return;
    sc.key = key;
    const g = sc.g;
    g.fillStyle = '#0a0612'; g.fillRect(0, 0, 1024, 400);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!C) {
      g.fillStyle = '#ff3aa8'; g.font = '800 72px "Big Shoulders Display", Impact, sans-serif'; g.fillText('KARAOKE NIGHT', 512, 150);
      g.fillStyle = '#e8e6f0'; g.font = '600 40px Arial, sans-serif'; g.fillText(this.queued ? `Next up: "${this.queued.title}"` : 'Pick a song at the stage', 512, 260);
    } else {
      g.fillStyle = '#7a6a9a'; g.font = '600 30px Arial, sans-serif'; g.fillText(`"${C.S.title}"`, 512, 40);
      const lineW = C.words.filter(w => w.line === C.line);
      g.font = '700 52px Arial, sans-serif';
      const parts = lineW.map(w => w.w + ' '), total = parts.reduce((a, s) => a + g.measureText(s).width, 0), sc2 = Math.min(1, 980 / total);
      g.save(); g.translate(512 - total * sc2 / 2, 190); g.scale(sc2, 1); g.textAlign = 'left';
      let x = 0;
      for (let i = 0; i < lineW.length; i++) { const w = lineW[i]; g.fillStyle = w.state === 'hit' ? '#4af08a' : w.state === 'miss' ? '#ff5a5a' : w.i === C.idx ? '#ffd23a' : '#f2efe6'; g.fillText(parts[i], x, 0); x += g.measureText(parts[i]).width; }
      g.restore();
      const next = C.S.lines[C.line + 1];
      if (next) { g.fillStyle = '#8a86a0'; g.font = '600 36px Arial, sans-serif'; g.fillText(next, 512, 300, 980); }
    }
    sc.tex.needsUpdate = true;
  },
  // ---------- a performance ----------
  start(S, you, rec) {
    // the words, a beat each (shorter for a long line), eight beats to a line, a bar's count-in
    const words = [], beat = 60 / S.bpm;
    let seed = 0; for (const ch of S.title) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
    const R = mulberry32(seed), sc = S.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    S.lines.forEach((L, li) => {
      const ws = L.split(' '), step = ws.length > 7 ? 7 / ws.length : 1, deg = S.prog[li % 4];
      let d = deg + 2;
      ws.forEach((w, k) => {
        d = clamp(d + Math.round((R() - 0.5) * 3), deg, deg + 7);
        words.push({ w, line: li, t: (4 + li * 8 + k * step) * beat, midi: S.root + 12 + sc[d % 7] + 12 * Math.floor(d / 7), state: null, i: words.length });
      });
    });
    const t0 = this.clk + 0.4;
    this.cur = { S, you, rec, t0, words, beat, line: 0, idx: 0, endT: t0 + (4 + S.lines.length * 8 + 2) * beat, hits: 0, perfect: 0, nextBeat: 0, singer: null };
    const K = rec.fit.kara, [mx, mz] = rec.toW(K.mic.x, K.mic.z);
    if (you) {
      this.queued = null;
      Acts.start({ name: 'Karaoke', smooth: true, cutIn: true, steps: [{
        label: S.title, dur: 1e9, x: mx, z: mz, h: rec.th, y: IN_F + 0.22, cam: rec.th + 0.3, pitch: 0.1,
        drive: (a) => { a.over = POSES.gigSing; a.overW = 0.9; return 0; },
        prompt: (key) => `Space on each word as it lights up · ${key('E')} Stop`,
      }], done: () => { if (this.cur && this.cur.you) this.finish(true); } });
      this.ui(true);
      HUD.hint('kara', 'Press Space as each word lights up, in time: that\'s you singing it.');
    } else {
      // someone from the room gets up
      // (held where it's put, on the riser: the same as the skydivers, 'sky' is a state nothing else moves)
      const p = Peds.spawnAt(mx, mz, { state: 'sky', tag: 'kara', noMind: true, h: rec.th, look: fillLook({ carry: null, phone: false, backpack: false, wealth: 1 }) });
      if (p) { p.wantH = rec.th; p.timer = 1e9; p.keepOver = true; p.curious = false; p.y = p.fixY = IN_F + 0.22; p.noSep = true; this.cur.singer = p; p.anim.over = POSES.gigSing; p.anim.overW = 0.85; p.karaSkill = rand(0.45, 0.95); }
    }
  },
  update(dt) {
    this.clk += dt;
    const rec = this.room();
    // the spotlight on whoever's singing (the one shared spotlight: off the street, it's free)
    this.washOn = false;
    if (this.cur && rec && rec.fit.kara && !Player.vehicle && (typeof Concert === 'undefined' || !Concert.washOn)) {
      const K = rec.fit.kara, [mx, mz] = rec.toW(K.mic.x, K.mic.z), sp = Vehicles.spot, fx = Math.sin(rec.th), fz = Math.cos(rec.th);
      sp.position.set(mx + fx * 2.2, IN_F + 2.9, mz + fz * 2.2); sp.target.position.set(mx, IN_F + 1.0, mz); sp.target.updateMatrixWorld();
      sp.angle = 0.42; sp.penumbra = 0.55; sp.distance = 9; sp.decay = 1.2; sp.color.setRGB(1, 0.86, 0.9);
      sp.intensity = damp(sp.intensity, 26, 4, dt);
      this.washOn = true;
    }
    if (!rec || !this.isOn()) {
      if (this.cur) this.stop();
      if (this.screen && this.screen.m.parent && (!rec)) { this.screen.m.parent.remove(this.screen.m); this.screen.rec = null; }
      if (!rec) this.queued = null;
      return;
    }
    this.ensureScreen(rec);
    if (!this.cur) {
      if (this.queued && Player.state === 'foot' && !Player.vehicle) this.start(this.queued, true, rec);
      else if ((this.npcWait -= dt) <= 0) { this.npcWait = rand(8, 16); this.start(pick(KARA_SONGS), false, rec); }
    }
    if (this.cur) this.tick(dt);
    this.drawScreen();
  },
  tick(dt) {
    const C = this.cur, t = this.clk - C.t0;
    // the backing track, a beat at a time
    while (C.nextBeat * C.beat <= t) { this.backing(C, C.nextBeat); C.nextBeat++; }
    // the words: the one lit now, and judging them
    let idx = C.words.length;
    for (const w of C.words) if (w.t > t - C.beat * 0.5) { idx = w.i; break; }
    C.idx = idx;
    const cw = C.words[Math.min(idx, C.words.length - 1)];
    C.line = cw ? cw.line : C.line;
    if (C.you) {
      if (Input.state.jumpPressed) {
        // the nearest word not sung yet
        let best = null, bd = 0.34;
        for (const w of C.words) if (!w.state && Math.abs(w.t - t) < bd) { bd = Math.abs(w.t - t); best = w; }
        if (best) { best.state = 'hit'; C.hits++; if (bd < 0.12) C.perfect++; this.sing(best, bd < 0.12 ? 0 : (Math.random() < 0.5 ? 1 : -1)); }
      }
      this.ui(false);
    } else {
      for (const w of C.words) if (!w.state && t >= w.t) { const p = C.singer, sk = p ? p.karaSkill : 0.7; if (Math.random() < sk) { w.state = 'hit'; this.sing(w, Math.random() < sk ? 0 : 1, 0.12); } else w.state = 'miss'; }
    }
    for (const w of C.words) if (!w.state && t > w.t + 0.34) w.state = 'miss';
    if (this.clk >= C.endT) this.finish(false);
  },
  // the backing: drums, a bass note on each beat, a chord at the start of each bar
  backing(C, b) {
    if (!Audio.ready || !Audio.ctx) return;
    const A = Audio, c = A.ctx, t = c.currentTime + 0.02;
    if (!this.bus) { this.bus = c.createGain(); this.bus.connect(A.focusF); }
    this.bus.gain.value = 0.32 * (Save.d.settings.music ?? 0.55) / 0.55;
    const out = this.bus, S = C.S, bar = Math.floor(b / 4), k = b % 4, sc = S.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    if (b * C.beat > C.endT - C.t0 - 2 * C.beat) return;
    const deg = S.prog[Math.max(0, Math.floor((bar - 1) / 2)) % 4], root = S.root - 12 + sc[deg];
    if (k === 0 || k === 2) A.tone(t, 120, 0.25, 0.7, 'sine', out, 0.002, 45);
    if (k === 1 || k === 3) A.noise(t, 0.14, 0.22, 'bandpass', 1800, 0.8, null, out);
    A.noise(t, 0.04, 0.05, 'highpass', 8000, 0.7, null, out); A.noise(t + C.beat / 2, 0.04, 0.04, 'highpass', 8000, 0.7, null, out);
    A.synthTo(out, t, root, C.beat * 0.9, 0.25, 'triangle', 500);
    if (k === 0) for (const i of [0, 2, 4]) A.synthTo(out, t, S.root + sc[(deg + i) % 7] + 12 * Math.floor((deg + i) / 7), C.beat * 3.8, 0.045, 'sawtooth', 1800);
  },
  sing(w, off, vol = 0.16) {
    if (!Audio.ready || !Audio.ctx || !this.bus) return;
    Concert.voice(Audio.ctx.currentTime + 0.01, w.midi + off, this.cur.beat * 0.85, vol, w.i, this.bus);
  },
  // the room claps (how much depends)
  applause(k) {
    if (!Audio.ready || !Audio.ctx) return;
    const t = Audio.ctx.currentTime, n = Math.round(14 + k * 60);
    for (let i = 0; i < n; i++) Audio.noise(t + Math.random() * (1.2 + k * 1.8), 0.05, 0.03 + k * 0.04, 'bandpass', 1500 + Math.random() * 1500, 1.2);
    if (k > 0.7) Audio.noise(t, 2.2, 0.06, 'bandpass', 700, 0.6);
  },
  finish(stopped) {
    const C = this.cur;
    if (!C) return;
    this.cur = null;
    const n = C.words.length, sc = Math.round(100 * (C.hits + C.perfect) / (2 * n));
    if (C.singer && !C.singer.removed) C.singer.remove();
    if (C.you) {
      this.ui(null);
      if (Acts.cur && Acts.cur.def.name === 'Karaoke') Acts.finish(true);
      if (stopped && sc < 10) { HUD.toast('You hand the mic back'); this.applause(0.1); return; }
      const R = Save.d.kara = Save.d.kara || { songs: 0, best: 0 };
      R.songs++; R.best = Math.max(R.best, sc); Save.write();
      const said = sc >= 90 ? 'The whole bar\'s on its feet!' : sc >= 70 ? 'Big applause, and someone whistles.' : sc >= 45 ? 'Polite applause.' : 'Someone at the bar winces. Brave, though.';
      HUD.big && HUD.big(`${sc}%`, `"${C.S.title}": ${said}`, sc >= 70 ? 'ok' : '');
      this.applause(sc / 100);
    } else this.applause(0.3 + Math.random() * 0.3);
    this.npcWait = rand(5, 10);
  },
  stop() {
    const C = this.cur;
    if (!C) return;
    this.cur = null;
    if (C.singer && !C.singer.removed) C.singer.remove();
    if (C.you) { this.ui(null); if (Acts.cur && Acts.cur.def.name === 'Karaoke') Acts.abort(); }
  },
  // your lyrics, at the bottom of the screen while you sing
  ui(on) {
    let el = document.getElementById('kara');
    if (on === null) { if (el) el.hidden = true; return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'kara';
      el.style.cssText = 'position:fixed;left:50%;top:13%;transform:translateX(-50%);max-width:92vw;text-align:center;font:700 clamp(18px,3.4vw,34px)/1.3 Arial,sans-serif;color:#f2efe6;text-shadow:0 2px 6px #000,0 0 2px #000;pointer-events:none;z-index:30';
      document.body.appendChild(el);
    }
    el.hidden = false;
    const C = this.cur;
    if (!C) return;
    const key = C.line + '|' + C.idx + '|' + C.hits + '|' + C.words.filter(w => w.state === 'miss').length;
    if (el.dataset.k === key) return;
    el.dataset.k = key;
    const lw = C.words.filter(w => w.line === C.line), next = C.S.lines[C.line + 1] || '';
    const esc = s => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
    el.innerHTML = lw.map(w => `<span style="color:${w.state === 'hit' ? '#4af08a' : w.state === 'miss' ? '#ff6a6a' : w.i === C.idx ? '#ffd23a' : '#f2efe6'}${w.i === C.idx && !w.state ? ';text-decoration:underline' : ''}">${esc(w.w)}</span>`).join(' ') + `<div style="font-size:0.6em;color:#b8b4c8;margin-top:6px">${esc(next)}</div>`;
  },
};
