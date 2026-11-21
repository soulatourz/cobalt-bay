// ============================================================
// V128: your body shows how you live. What you eat goes on (a drive-thru combo more than a bowl of noodles); running,
// swimming and the gym take it off, and a little goes every hour anyway. The gym's strength builds muscle you can
// see. Carrying weight costs you: sprinting runs you out of breath sooner. Each of the two of you (V126) has their
// own body; the pause menu says where you're at.
// ============================================================
const BODY = { start: 0.2, perHour: 0.003, sprint: 0.00004, swim: 0.00006, walk: 0.000004, gym: 0.03, step: 0.05 };
const BODY_FOOD = { fast: 0.04, burger: 0.035, tacos: 0.03, bowl: 0.018, plate: 0.015, coffee: 0.012, drink: 0.01, snack: 0.012 };
const Physique = {
  lastX: 0, lastZ: 0, lastH: null, checkT: 0, tier: null,
  st() {
    const H = Save.d.home, S = H.style || (H.style = {});
    // (the first time: from the body as it is, so nothing jumps)
    if (S.fat === undefined && Player.look) {
      const sh = Player.look.shape || [0, 0, 0.55];
      S.fat = clamp(sh[0] > 0.01 ? 0.25 + sh[0] / 1.1 * 0.45 : sh[1] > 0.01 ? 0.14 - sh[1] / 0.7 * 0.14 : BODY.start, 0, 1);
      S.mBase = clamp((sh[2] || 0.35) - clamp(Skills.get('strength'), 0, 100) / 100 * 0.75, 0, 0.8);
    }
    return S;
  },
  fat() { const f = this.st().fat; return f === undefined ? BODY.start : f; },
  setFat(f) { this.st().fat = clamp(f, 0, 1); },
  ate(kind) { this.setFat(this.fat() + (BODY_FOOD[kind] || 0.015)); this.checkT = 0; },
  burn(n) { this.setFat(this.fat() - n); },
  // the shape the body takes: heavy, slim, muscle (the body morphs)
  shape() {
    const f = this.fat(), str = Skills.get('strength');
    return [+(clamp((f - 0.25) / 0.45, 0, 1) * 1.1).toFixed(2), +(clamp((0.14 - f) / 0.14, 0, 1) * 0.7).toFixed(2), +((this.st().mBase !== undefined ? this.st().mBase : 0.35) + clamp(str, 0, 100) / 100 * 0.75).toFixed(2)];
  },
  // sprinting with weight on you: out of breath sooner
  breath() { return 1 + Math.max(0, this.fat() - 0.35) * 1.6; },
  label() {
    const f = this.fat(), m = Skills.get('strength');
    const w = f < 0.1 ? 'Lean' : f < 0.3 ? 'Fit' : f < 0.5 ? 'Soft round the middle' : f < 0.7 ? 'Heavy' : 'Very heavy';
    return w + (m > 60 ? ', strong' : m > 30 ? ', toned' : '');
  },
  update(dt) {
    if (Game.state !== 'play' || !Game.started) return;
    const P = Player;
    // (what moving burns)
    const d = Math.hypot(P.x - this.lastX, P.z - this.lastZ);
    this.lastX = P.x; this.lastZ = P.z;
    if (d < 3 && !P.vehicle) this.burn(d * (P.state === 'swim' ? BODY.swim : P.sprinting ? BODY.sprint : P.state === 'foot' ? BODY.walk : 0));
    // (and the hours)
    const h = Heist.hours();
    if (this.lastH !== null && h > this.lastH) this.burn(Math.min(h - this.lastH, 24) * BODY.perHour);
    this.lastH = h;
    if ((this.checkT -= dt) > 0) return;
    this.checkT = 4;
    // the body catches up with it, now and then (not mid-scene)
    const want = this.shape(), L = P.look, cur = (L && L.shape) || [0, 0, 0];
    if (L && !Acts.cur && !Outfitter.session && !Barber.session && want.some((v, i) => Math.abs(v - (cur[i] || 0)) > BODY.step)) {
      this.st().shape = want;
      if (P.slot >= 0) Humans.release(P.slot);
      P.look = Object.assign({}, L, { shape: want });
      P.slot = Humans.alloc(P.look);
    }
    const t = this.fat() < 0.12 ? 'lean' : this.fat() > 0.5 ? 'heavy' : this.fat() > 0.32 ? 'soft' : 'fit';
    if (this.tier && t !== this.tier) HUD.toast({ lean: 'You\'re looking lean.', fit: 'You\'re back in shape.', soft: 'All those burgers: it\'s starting to show.', heavy: 'You\'re carrying a lot more weight now. Running\'s harder.' }[t]);
    this.tier = t;
  },
};
