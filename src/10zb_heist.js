// ============================================================
// The jewellery store job. At a JEWELRY store, smash a glass case (a punch, a kick, a bullet) and what was in it
// is in your bag. The first case sets off the alarm: two stars at once, more with every case after it; the guard
// draws on you, the staff get down, customers run. Fence the bag at a PAWN SHOP for a third of what it's worth,
// once the police have lost you; get caught or knocked out and it's gone. The cases are filled again two days on.
// (V60: what's in a case is pieces now, each at its shop price: 10zs_loot.js has what else you can do with them)
// (The cases are built in 04i_interiors.js, in sections; each section here has its own glass and its own stock.)
// ============================================================
const HEIST = { fence: 0.35, refill: 48 };
const Heist = {
  init() { this.el = { chip: $('lootChip'), val: $('lootVal') }; this.el.note = this.el.chip && this.el.chip.querySelector('small'); },
  bag() { return Save.d.loot || 0; },
  hours() { return (Save.d.day || 0) * 24 + Time.hour; },
  // a store's cases, built: meshes of their own (so one at a time can go), smashed again if they were lately
  built(rec) {
    const f = rec.fit, s = rec.shop;
    rec.cases = [];
    for (const c of f.cases || []) {
      if (!c.items.p.length || !c.lid.p.length) continue;
      const items = new THREE.Mesh(c.items.build(), Interiors.mats.glow), lid = new THREE.Mesh(c.lid.build(), Interiors.mats.glass);
      lid.renderOrder = 2;
      rec.group.add(items, lid);
      rec.cases.push({ x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, value: c.value, items, lid, smashed: false, rec, i: rec.cases.length });
    }
    // (V60: what's in each one, piece by piece; its worth is theirs added up)
    for (const c of rec.cases) Loot.stock(c, s);
    const st = this.state(s);
    if (st) for (const i of st.smashed) { const c = rec.cases[i]; if (c) { c.smashed = true; c.items.visible = c.lid.visible = false; } }
    // (and the ones a stray shot broke: the glass gone, the stock still in them)
    if (st && st.open) for (const i of st.open) { const c = rec.cases[i]; if (c && !c.smashed) { c.open = true; c.lid.visible = false; } }
  },
  // which of a store's cases are smashed (until they're filled again)
  state(s) {
    const H = Save.d.heists || (Save.d.heists = {}), st = H[s.id];
    if (st && this.hours() - st.at > HEIST.refill) { delete H[s.id]; return null; }
    return st || null;
  },
  // the store you're in, if it's a jeweller's with its cases built
  here() {
    const s = Interiors.inside; if (!s || s.kind !== 'jewelry') return null;
    const rec = Interiors.built.get(s.id);
    return rec && rec.cases ? rec : null;
  },
  // a point in the room's own frame (x along the front, z out to the street)
  local(rec, x, z) { const s = rec.shop, T = s.W, O = rec.toW(0, 0); return [(x - O[0]) * T.tx + (z - O[1]) * T.tz, (x - O[0]) * T.nx + (z - O[1]) * T.nz]; },
  // a fist or a foot on the glass: the case it lands on goes (true if it was one)
  hit(x, y, z, who) {
    const rec = this.here(); if (!rec) return false;
    const [lx, lz] = this.local(rec, x, z), ly = y - IN_F, m = 0.12;
    if (ly < 0.5 || ly > 1.7) return false;
    for (const c of rec.cases) if (!c.smashed && lx > c.x0 - m && lx < c.x1 + m && lz > c.z0 - m && lz < c.z1 + m) { this.smash(c, who); return true; }
    return false;
  },
  // a bullet's path through the room: the first case it meets (the shot stops there)
  ray(ox, oy, oz, dx, dy, dz, R) {
    const rec = this.here(); if (!rec) return;
    const s = rec.shop, T = s.W, O = rec.toW(0, 0);
    const lx = (ox - O[0]) * T.tx + (oz - O[1]) * T.tz, lz = (ox - O[0]) * T.nx + (oz - O[1]) * T.nz;
    const ldx = dx * T.tx + dz * T.tz, ldz = dx * T.nx + dz * T.nz, y0 = IN_F + 0.88, y1 = IN_F + 1.17;
    for (const c of rec.cases) {
      if (c.smashed) continue;
      let t0 = 0, t1 = R.t;
      for (const [o, d, a, b] of [[lx, ldx, c.x0, c.x1], [oy, dy, y0, y1], [lz, ldz, c.z0, c.z1]]) {
        if (Math.abs(d) < 1e-9) { if (o < a || o > b) { t0 = 1; t1 = 0; } continue; }
        let ta = (a - o) / d, tb = (b - o) / d; if (ta > tb) { const q = ta; ta = tb; tb = q; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      }
      if (t0 <= t1 && t0 < R.t) { R.t = t0; R.kind = 'case'; R.caseRef = c; R.box = null; R.nx = -dx; R.ny = -dy; R.nz = -dz; }
    }
  },
  // the glass in, the stock grabbed (someone else's stray shot only breaks the glass: what's in it stays, there
  // for the taking)
  smash(c, who) {
    if (c.smashed) return;
    const rec = c.rec, s = rec.shop;
    const [wx, wz] = rec.toW((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2);
    if (!c.open) {
      for (let k = 0; k < 5; k++) { const [gx, gz] = rec.toW(lerp(c.x0, c.x1, rand(0.1, 0.9)), lerp(c.z0, c.z1, rand(0.1, 0.9))); FX.glass(gx, IN_F + 1.1, gz); }
      Audio.shatter(wx, wz, 0.7);
    }
    c.lid.visible = false;
    // (remembered, so the store comes back like this until it's restocked)
    const H = Save.d.heists || (Save.d.heists = {});
    const st = H[s.id] || (H[s.id] = { at: this.hours(), smashed: [] });
    if (who !== Player) {
      c.open = true;
      const o = st.open || (st.open = []);
      if (!o.includes(c.i)) o.push(c.i);
      return;
    }
    c.smashed = true; c.items.visible = false;
    if (!st.smashed.includes(c.i)) st.smashed.push(c.i);
    const pcs = Loot.take(c, rec);
    Save.d.stats.jewelsTaken = (Save.d.stats.jewelsTaken || 0) + c.value;
    Audio.cash();
    HUD.toast(`Grabbed: ${Loot.list(pcs)} (${fmtMoney(c.value)}). In the bag: ${fmtMoney(Save.d.loot)}.`);
    this.alarm(rec, wx, wz);
    HUD.hint('heist', 'Jewellery in your bag: fence it at a PAWN SHOP (on the map) once the police have lost you: a third of what it\'s worth while it\'s hot, half once it\'s cooled off. Or put it in the safe at home. Get caught or knocked out with it on you and it\'s gone.');
  },
  // the first case: the alarm, the guard, everyone down; every case after it, more police
  alarm(rec, x, z) {
    const masked = typeof Mask !== 'undefined' && Mask.on;
    if (!rec.alarmed) {
      rec.alarmed = true;
      Police.addHeat(2, 2, { x, z }, masked);
      Audio.alarm(x, z);
      for (const p of rec.peds) {
        if (p.dead || p.removed) continue;
        if (p.staff === 'guard') { Crews.kit(p, 'pistol', { hp: 110, acc: 0.75, dmg: 0.35 }); p.state = 'gunfight'; p.timer = 1e9; if (Brain.bark) Brain.bark(p, pick(['Drop it! Now!', 'Hands where I can see them!', 'Freeze!']), 2); }
        else if (p.staff) { p.handsUpT = 12; p.state = 'idle'; p.timer = 1e9; if (Brain.bark) Brain.bark(p, pick(['Please! Take it, take it!', 'Don\'t hurt anyone!']), 2.4); }
      }
      Peds.scare(x, z, 16, 10);
      Game.stat && Game.stat('robberies');
      if (!masked && typeof Brain !== 'undefined' && Brain.raiseDanger) Brain.raiseDanger(x, z, 0.4);
    } else Police.addHeat(0.35, 0, null, masked);
  },
  // ---------- the fence ----------
  fenceSpot() {
    const s = Interiors.inside;
    return !!(s && s.name === 'PAWN SHOP' && this.bag() > 0);
  },
  fence() {
    const v = this.bag(); if (!v) { HUD.toast('Nothing to sell.'); return; }
    if (Police.heatLevel > 0) { HUD.toast('"Not with the police after you. Come back when it\'s quiet."'); Audio.dry(); return; }
    Loot.fix();
    const pay = Loot.offerAll(Loot.bag(), 'pawn');
    Loot.bag().length = 0; Save.d.loot = 0;
    Game.addCash(pay); Audio.cash();
    Save.d.stats.fenced = (Save.d.stats.fenced || 0) + pay;
    HUD.toast(`The man at the counter weighs it all, and counts out ${fmtMoney(pay)}. "Nice doing business."`);
    Save.write();
  },
  // with something in the bag: the pawn shops on the map
  blips() { return this.bag() > 0 ? Shops.list.filter(s => s.name === 'PAWN SHOP').map(s => ({ x: s.door.x, z: s.door.z, glyph: '$', color: '#e0c27a', small: true, name: 'Pawn shop', desc: 'Fences jewellery: a third of what it\'s worth while it\'s hot, half once it\'s cold' })) : []; },
  // caught or knocked out: the bag goes with it
  lose() { if (this.bag() > 0) { HUD.toast(`The jewellery's gone: ${fmtMoney(this.bag())} of it.`); Save.d.loot = 0; Loot.bag().length = 0; } },
  update() {
    // (a gun out in a jeweller's: how it's done)
    if (Player.raised && !Player.vehicle) { const rec = this.here(); if (rec && rec.cases.some(c => !c.smashed)) HUD.hint('jewelcase', 'Smash a glass case (shoot it, or punch or kick it) and what\'s inside goes in your bag. The alarm goes with the first one.'); }
    const e = this.el; if (!e || !e.chip) return;
    const v = this.bag();
    if (!v) { if (!e.chip.hidden) e.chip.hidden = true; return; }
    e.chip.hidden = false;
    const t = fmtMoney(v);
    if (e.val.textContent !== t) e.val.textContent = t;
    const n = Loot.chipNote();
    if (e.note && n && e.note.textContent !== n) e.note.textContent = n;
  },
};
