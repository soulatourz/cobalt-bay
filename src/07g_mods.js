// ============================================================
// V182: Rook Outfitters' back room. Attachments for your guns: a suppressor (pistol, SMG, rifle: a cough instead of
// a bang, heard a few metres off, nobody calls it in unless they see it; a touch less punch), an extended magazine
// (half as many rounds again), and for the rifle a scope (look through it when you aim). And a rocket launcher:
// one rocket at a time down a tube on your shoulder, that goes where you're aiming and goes off at whatever it hits.
// ============================================================
const MODS = {
  list: {
    sup: { name: 'Suppressor', for: ['pistol', 'smg', 'rifle'], price: { pistol: 900, smg: 1400, rifle: 1800 }, desc: 'A cough instead of a bang: heard a few metres off, and nobody calls it in unless they see it. A touch less punch.' },
    ext: { name: 'Extended magazine', for: ['pistol', 'smg', 'rifle'], price: { pistol: 500, smg: 700, rifle: 900 }, desc: 'Half as many rounds again before you reload.' },
    scope: { name: 'Scope', for: ['rifle'], price: { rifle: 1600 }, desc: 'Aim and you look through it: a steady, magnified sight picture for longer shots.' },
  },
};
const GunMods = {
  cache: {},
  S() { return Save.d.mods || (Save.d.mods = {}); },
  has(k, m) { const s = this.S()[k]; return !!(s && s[m]); },
  // the weapon as you have it: its attachments folded into its numbers
  of(k) {
    const W = WEAPONS[k];
    if (!W || !W.mag) return W;
    const sup = this.has(k, 'sup'), ext = this.has(k, 'ext'), sc = this.has(k, 'scope');
    if (!sup && !ext && !sc) return W;
    const key = k + (sup ? 's' : '') + (ext ? 'e' : '') + (sc ? 'o' : '');
    if (this.cache[key]) return this.cache[key];
    const M = Object.assign({}, W);
    if (ext) M.mag = Math.round(W.mag * 1.5);
    if (sup) { M.silent = true; M.sound = 'suppressed'; M.dmg = W.dmg * 0.9; M.muzzle = [W.muzzle[0], W.muzzle[1], W.muzzle[2] + 0.17]; }
    if (sc) { M.scope = true; M.scopeFov = 26; M.aimSpread = W.aimSpread * 0.45; M.range = W.range * 1.8; }
    return (this.cache[key] = M);
  },
  mag(k) { const W = this.of(k); return W ? W.mag : 0; },
  buy(k, m) { const s = this.S(); (s[k] || (s[k] = {}))[m] = true; this.cache = {}; if (Arsenal.cur === k) HUD.weaponStrip && HUD.weaponStrip(); Save.write && Save.write(); },
  // Sal's list: what fits the guns you own
  items() {
    const out = [];
    for (const [m, D] of Object.entries(MODS.list)) for (const k of D.for) {
      if (!Arsenal.owned(k)) continue;
      const own = this.has(k, m);
      out.push({ id: `mod:${k}:${m}`, name: `${D.name} for the ${WEAPONS[k].name.toLowerCase()}`, desc: own ? 'Fitted' : D.desc, price: D.price[k], owned: own, ownedText: 'Fitted', ok: !own, keepOpen: true, custom: () => { this.buy(k, m); HUD.toast(`${D.name} fitted to your ${WEAPONS[k].name.toLowerCase()}`); } });
    }
    return out;
  },
  // ---------- on the gun: the suppressor on the muzzle, the scope on top ----------
  place(a, k, gm) {
    if (a !== Player) return;
    for (const m of ['sup', 'scope']) {
      const on = !!k && this.has(k, m) && !!gm;
      if (!on) { if (this.slot && this.slot[m] >= 0) { _mm.makeScale(0, 0, 0); GunMeshes.write(m, this.slot[m], _mm); } continue; }
      this.slot = this.slot || {};
      if (this.slot[m] === undefined || this.slot[m] < 0) this.slot[m] = GunMeshes.alloc(m);
      const W = WEAPONS[k], off = m === 'sup' ? [W.muzzle[0], W.muzzle[1], W.muzzle[2]] : [0, 0.125, 0.12];
      _mm.makeTranslation(off[0], off[1], off[2]).premultiply(gm);
      GunMeshes.write(m, this.slot[m], _mm);
    }
  },
  // ---------- the rocket launcher ----------
  rocket(P, W) {
    const m = P.muzzle, p = P.aimPt;
    let dx = p.x - m.x, dy = p.y - m.y, dz = p.z - m.z; const d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d;
    Armor.shells.push({ x: m.x + dx * 0.4, y: m.y + dy * 0.4, z: m.z + dz * 0.4, dx, dy, dz, sp: 75, t: 0, kind: 'rocket', v: P.vehicle || null, shooter: P, byPlayer: true, life: 5, trail: true });
    FX.muzzle(m.x, m.y, m.z, dx, dy, dz, 1.6);
    // (the backblast out the back of the tube)
    for (let k = 0; k < 4; k++) FX.smoke(m.x - dx * (1.2 + k * 0.4), m.y - dy, m.z - dz * (1.2 + k * 0.4), 0.8, 0.9);
    Audio.gunshot('shotgun', m.x, m.z, true);
    if (Audio.whoosh) Audio.whoosh(m.x, m.z, 1.4);
    FX.shake = Math.max(FX.shake, 0.35);
  },
};
const _mm = new THREE.Matrix4();
