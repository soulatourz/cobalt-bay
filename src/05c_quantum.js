// ============================================================
// V230: quantum choices. The weather and what people do next are decided the way a quantum system is measured.
//
// What's quantum about it:
//  - A choice is a state: every option has an amplitude (a complex number), all of them open at once, and the chance of
//    each is the square of its amplitude's size. Looking (the moment they act) leaves one.
//  - Two sides of a person feed the same choice (what they need and what they fancy; the calm and the frightened), and
//    the AMPLITUDES are added, not the chances: they can back each other up or cancel out. How they meet depends on an
//    angle of the person's own that turns with time, so the same person in the same spot needn't do the same thing.
//  - Two friends who've stopped to talk, or are walking together, share one state: the first to act settles it for both.
// What isn't: this is the maths of it, worked out on an ordinary computer. The luck that picks the outcome comes from
// real quantum numbers if a file of them is packed in (assets/quantum.txt: see build.mjs), otherwise from the player's
// own device (its secure random generator), and Settings says which.
// ============================================================
const Quantum = {
  n: 0, buf: null, i: 1e9, real: null, pos: 0, counts: { weather: 0, plans: 0, reactions: 0, pairs: 0 },
  on() { return Save.d.settings.quantum !== false; },
  init() {
    if (this.ready) return; this.ready = true;
    if (typeof QUANTUM_NUMBERS === 'string' && QUANTUM_NUMBERS.length > 400) {
      const s = atob(QUANTUM_NUMBERS), b = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) b[k] = s.charCodeAt(k);
      this.real = b;
      // (each game starts somewhere else in the file, and carries on from there)
      const u = new Uint32Array(1); try { crypto.getRandomValues(u); } catch (e) { u[0] = Math.random() * 4294967296; } this.pos = u[0] % b.length;
    }
  },
  // one number from 0 up to 1
  luck() {
    if (!this.on()) return Math.random();
    this.init();
    if (this.real) { const b = this.real, L = b.length, p = this.pos; this.pos = (p + 4) % L; return (b[p] * 16777216 + b[(p + 1) % L] * 65536 + b[(p + 2) % L] * 256 + b[(p + 3) % L]) / 4294967296; }
    if (this.i >= 1024) { this.buf = this.buf || new Uint32Array(1024); try { crypto.getRandomValues(this.buf); } catch (e) { for (let k = 0; k < 1024; k++) this.buf[k] = Math.random() * 4294967296; } this.i = 0; }
    return this.buf[this.i++] / 4294967296;
  },
  // the chances, from two sides of a mind: a and b are how much each side wants each option, m how much say b has
  // (0..1), th the angle the two meet at
  chances(a, b, m, th) {
    const n = a.length, out = new Array(n), sa = a.reduce((x, y) => x + y, 0) || 1, sb = b ? b.reduce((x, y) => x + y, 0) || 1 : 1, c = Math.cos(th || 0), s = Math.sin(th || 0);
    let t = 0;
    for (let k = 0; k < n; k++) {
      const A = Math.sqrt(a[k] / sa * (b ? 1 - m : 1)), B = b ? Math.sqrt(b[k] / sb * m) : 0;
      const re = A + B * c, im = B * s;
      t += out[k] = re * re + im * im;
    }
    for (let k = 0; k < n; k++) out[k] = t > 0 ? out[k] / t : 1 / n;
    return out;
  },
  // look: one option is left
  measure(p) {
    this.n++;
    let r = this.luck();
    for (let k = 0; k < p.length; k++) { r -= p[k]; if (r < 0 && p[k] > 0) return k; }
    let best = 0; for (let k = 1; k < p.length; k++) if (p[k] > p[best]) best = k; return best;
  },
  // a person's own angle, turning at their own pace
  angle(M) { if (M.qa === undefined) { M.qa = this.luck() * TAU; M.qw = 0.02 + 0.06 * this.luck(); } return M.qa + (Game.time || 0) * M.qw; },
  // ---------- what someone does next ----------
  // list: [{kind, score, spot}]. Only what's nearly as good as the best is open to them (nobody walks past lunch, starving)
  plan(M, list) {
    let top = 0; for (const o of list) top = Math.max(top, o.score);
    const L = list.filter(o => o.score >= top * 0.6).sort((x, y) => y.score - x.score).slice(0, 8);
    if (L.length < 2) return L[0] || list[0];
    const need = L.map(o => (o.score / top) ** 7), whim = L.map(o => (o.score / top) ** 2);
    this.counts.plans++;
    return L[this.measure(this.chances(need, whim, 0.08 + 0.2 * M.pers.curious, this.angle(M)))];
  },
  // ---------- how someone takes what they've just seen ----------
  // can: which of cower/flee/film/watch are open; fear 0..1.4
  reaction(p, M, S, fear, can) {
    const K = ['cower', 'flee', 'film', 'watch'], P = M.pers;
    // walking or talking with a friend: one state between the two of them
    const Q = p.partner || (p.group && p.group.friends && p.group.m.find(q => q !== p)), E = Q && Q.mind && Q.mind.qLast;
    if (E && E.src === S && can[E.r]) { this.counts.pairs++; return E.r; }
    const calm = [0, 0.03, can.film ? 0.25 + 1.6 * P.curious : 0, 0.7], scared = [can.cower ? Math.max(0, 1.3 - 2.6 * P.brave) : 0, 1, can.film ? 0.02 : 0, 0.03];
    const m = 1 / (1 + Math.exp(-(fear - 0.42) / 0.05));
    // (frightened enough, there's only one side left)
    const r = K[this.measure(this.chances(calm, scared, m, this.angle(M)))];
    this.counts.reactions++;
    M.qLast = { src: S, r };
    return r;
  },
  // ---------- the weather ----------
  // the same odds as ever, as one state measured when the sky turns
  weather(odds) {
    const K = Object.keys(odds); this.counts.weather++;
    return K[this.measure(this.chances(K.map(k => odds[k])))];
  },
  info() {
    if (!this.on()) return 'Off: ordinary computer luck.';
    this.init();
    return `${this.n.toLocaleString('en-US')} choices so far. ` + (this.real ? 'Luck: real quantum numbers.' : 'Luck: your device\'s own random numbers.');
  },
};
