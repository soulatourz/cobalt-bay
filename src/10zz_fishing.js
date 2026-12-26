// ============================================================
// V160: fishing. Buy a rod at the bait & tackle stand by the pier or the bait fridge on Gator Hole Camp's dock, then
// anywhere you're standing at the water's edge looking out over water deep enough (the pier's rail, the docks, the
// marina, the camp's landing stage, the ridge's jetty, the shore), E casts. The float sits out there bobbing; a bite
// pulls it under (E, quick, to strike); then it's a fight: hold E to reel it in, ease off when the line's about to
// go, let it run when it pulls hard. Sea fish off the city's piers and the beach (snapper, mackerel, grouper,
// barracuda, a tarpon if you're lucky), freshwater ones in the Glades (bass, catfish, gar, snook). Dawn and dusk
// bite best. Sell your catch at either stand.
// ============================================================
const FISH_KINDS = {
  sea: [['Red snapper', 1, 6, 8, 3], ['Spanish mackerel', 0.8, 3, 6, 3], ['Grouper', 3, 18, 9, 2], ['Barracuda', 2, 12, 6, 2], ['Bonefish', 1, 5, 10, 2], ['Tarpon', 12, 45, 5, 0.6]],
  glades: [['Largemouth bass', 0.8, 5, 9, 3], ['Channel catfish', 1, 10, 5, 3], ['Spotted gar', 1.5, 8, 4, 2], ['Snook', 2, 10, 12, 2], ['Peacock bass', 1, 4, 11, 1]],
  pond: [['Bluegill', 0.2, 0.8, 12, 3], ['Carp', 1, 8, 3, 2]],
  // (V168: out in the deep water, from your boat)
  deep: [['Mahi-mahi', 3, 18, 9, 3], ['King mackerel', 4, 20, 7, 3], ['Yellowfin tuna', 8, 60, 10, 2], ['Sailfish', 20, 50, 8, 0.8], ['Bull shark', 40, 180, 3, 0.6], ['Blue marlin', 60, 300, 6, 0.25]],
};
const FISHING = { rod: 45, stands: [{ key: 'pier', x: 817.5, z: 994.5, name: 'Bait & Tackle' }, { key: 'camp', x: -399.5, z: 1620.5, name: 'Bait fridge' }] };
const Fishing = {
  st: null, t: 0, el: null, rodM: null,
  S() { return Save.d.fishing || (Save.d.fishing = { rod: false, cooler: [], best: {} }); },
  init() {
    // the stands: a little striped kiosk by the pier, a chest freezer on the camp's dock
    const B = new PBRBuilder();
    for (const S of FISHING.stands) {
      const y = groundHeight(S.x, S.z);
      if (S.key === 'pier') {
        B.box(S.x - 1.4, S.x + 1.4, y, y + 1.0, S.z - 0.6, S.z + 0.6, _c('#2a6ab8'), RM.paint);
        B.box(S.x - 1.5, S.x + 1.5, y + 1.0, y + 1.06, S.z - 0.7, S.z + 0.7, _c('#f2efe6'), RM.paint);
        for (const sx of [-1.35, 1.35]) B.box(S.x + sx - 0.05, S.x + sx + 0.05, y + 1.06, y + 2.4, S.z - 0.05, S.z + 0.05, _c('#f2efe6'), RM.paint);
        for (let k = 0; k < 6; k++) B.box(S.x - 1.6 + k * 0.53, S.x - 1.07 + k * 0.53, y + 2.4, y + 2.5, S.z - 0.9, S.z + 0.9, k % 2 ? _c('#f2efe6') : _c('#2a6ab8'), RM.fabric);
        // (rods in a rack at the end)
        for (let k = 0; k < 5; k++) B.cyl(S.x + 1.2 - k * 0.08, S.z - 0.62, 0.008, 0.012, y + 0.2, y + 2.3, _c('#2a2a30'), RM.plastic, 5);
      } else {
        B.box(S.x - 0.55, S.x + 0.55, y, y + 0.9, S.z - 0.35, S.z + 0.35, _c('#e8e6e0'), RM.plastic);
        B.box(S.x - 0.56, S.x + 0.56, y + 0.9, y + 0.96, S.z - 0.36, S.z + 0.36, _c('#d8d6d0'), RM.plastic);
      }
    }
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'fishing' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    for (const S of FISHING.stands) if (S.key === 'pier') {
      const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
      g.fillStyle = '#2a6ab8'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#f2efe6'; g.font = '800 52px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BAIT & TACKLE', 256, 50);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const y = groundHeight(S.x, S.z), sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); sg.position.set(S.x, y + 2.15, S.z + 0.08); scene.add(sg);
    }
    // the rod, the line and the float (yours)
    const g = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.016, 2.6, 5).translate(0, 1.3, 0), new THREE.MeshStandardMaterial({ color: 0x24262c, roughness: 0.35 }));
    g.add(rod); g.visible = false; scene.add(g); this.rodM = g; this.rodStick = rod;
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    this.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xe8e8e8 })); this.line.frustumCulled = false; this.line.visible = false; scene.add(this.line);
    this.float = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe8302a, roughness: 0.5 })); this.float.visible = false; scene.add(this.float);
    // the fight's bar
    const el = this.el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;bottom:22%;transform:translateX(-50%);width:260px;font:600 13px "Barlow Semi Condensed",Arial,sans-serif;color:#fff;text-align:center;display:none;z-index:30;pointer-events:none;text-shadow:0 1px 2px #000';
    el.innerHTML = '<div id="fishTx" style="margin-bottom:4px"></div><div style="height:10px;background:rgba(0,0,0,.5);border-radius:5px;overflow:hidden"><div id="fishBar" style="height:100%;width:0;background:#5be07a"></div></div>';
    document.body.appendChild(el);
  },
  // the water you'd be fishing: in front of you, deep enough, and which kind
  water() {
    const P = Player;
    if (P.vehicle || P.state !== 'foot') return null;
    const fx = Math.sin(P.h), fz = Math.cos(P.h);
    const at = (d) => { const x = P.x + fx * d, z = P.z + fz * d, ws = waterSurfaceAt(x, z); return ws > -50 ? { x, z, ws, dep: ws - groundHeight(x, z) } : null; };
    // (you're not in it: dry where you stand)
    // (V165: up on a deck over it, the causeway's rail, you can: the line drops to the water)
    const here = waterSurfaceAt(P.x, P.z); if (here > -50 && here - groundHeight(P.x, P.z) > 0.05 && P.y < here + 1.5) return null;
    const a = at(3), b = at(9);
    if (!a || !b || b.dep < 0.7) return null;
    const kind = typeof nearGlades === 'function' && nearGlades(b.x, b.z) ? 'glades' : Math.hypot(b.x - POND.x, b.z - POND.z) < POND.r ? 'pond' : 'sea';
    return { x: b.x, z: b.z, ws: b.ws, kind };
  },
  // (V168: from a boat, stopped: over the side, the right-hand side, ten metres out)
  boatOK() { const v = Player.vehicle; return !!(v && v.t.boat && !v.t.airboat && !v.t.jetski && !v.dead && v.speed < 1.5 && this.S().rod); },
  boatWater() {
    const v = Player.vehicle; if (!v) return null;
    const rx = Math.cos(v.h), rz = -Math.sin(v.h), x = v.x + rx * 10, z = v.z + rz * 10, ws = Boat.water(x, z);
    if (ws < -50 || ws - Boat.floor(x, z) < 0.7) return null;
    const kind = typeof sharkWater === 'function' && sharkWater(x, z) ? 'deep' : typeof nearGlades === 'function' && nearGlades(x, z) ? 'glades' : 'sea';
    return { x, z, ws, kind };
  },
  boatPrompt(key) { if (this.st || !this.boatOK()) return null; const W = this.boatWater(); return W ? `${key('E')} Cast a line over the side${W.kind === 'deep' ? ' · deep water: big fish' : ''}` : null; },
  // (E is the horn in a boat: not while it's for the rod)
  holdE() { return !!(this.st && this.st.boat) || (this.boatOK() && !!this.boatWater()); },
  boatCheck() { if (Input.pressed.has('KeyE') && this.boatOK()) { const W = this.boatWater(); if (W) this.cast(W, true); } },
  stand() { for (const S of FISHING.stands) if (!Player.vehicle && d2(Player.x, Player.z, S.x, S.z) < 2.4 * 2.4) return S; return null; },
  value() { return this.S().cooler.reduce((s, f) => s + f.v, 0); },
  prompt(key) {
    if (this.st) return null;
    const S = this.stand(), F = this.S();
    if (S) {
      if (F.cooler.length) return `${key('E')} Sell your catch (${F.cooler.length}) · ${fmtMoney(this.value())}`;
      if (!F.rod) return `${key('E')} Buy a fishing rod · ${fmtMoney(FISHING.rod)}`;
      return null;
    }
    if (F.rod && this.water()) return `${key('E')} Cast a line`;
    return null;
  },
  interact() {
    if (this.st) { if (this.st.ph === 'wait') { this.stop('You reel in'); return true; } return this.st.ph === 'bite' || this.st.ph === 'reel'; }
    const S = this.stand(), F = this.S();
    if (S) {
      if (F.cooler.length) { const v = this.value(); Game.addCash(v); Audio.cash(); HUD.toast(`Sold your catch: ${fmtMoney(v)}`, 'money'); F.cooler = []; return true; }
      if (!F.rod) { if (!Money.can(FISHING.rod)) { HUD.toast(`A rod is ${fmtMoney(FISHING.rod)}`); return true; } Money.pay(FISHING.rod); Audio.cash(); F.rod = true; HUD.toast('A rod and a box of bait: E at the water\'s edge to cast'); return true; }
      return false;
    }
    if (!F.rod) return false;
    const W = this.water();
    if (!W) return false;
    this.cast(W);
    return true;
  },
  cast(W, boat) {
    const P = Player, o = boat ? P.vehicle : P;
    W.D0 = Math.hypot(W.x - o.x, W.z - o.z);
    this.st = { ph: 'cast', t: 0, W, fx: W.x, fz: W.z, D: W.D0, tension: 0, bite: rand(6, 22) * this.biteK(W), fish: null, pull: 0.4, pullT: 0, boat: !!boat };
    if (!boat) { P.anim.over = POSES.fishHold; P.anim.overW = 1; P.keepOver = true; }
    Audio.whoosh ? Audio.whoosh(P.x, P.z) : Audio.click && Audio.click(0.5, 0.6);
  },
  // (dawn and dusk bite best; the Glades are full of fish)
  biteK(W) { const h = Time.hour, golden = (h > 5.5 && h < 8.5) || (h > 17.5 && h < 20.5); return (golden ? 0.6 : 1) * (W.kind === 'glades' ? 0.75 : 1); },
  pick(kind) {
    const L = FISH_KINDS[kind], tot = L.reduce((s, f) => s + f[4], 0);
    let r = Math.random() * tot, f = L[0]; for (const q of L) { if ((r -= q[4]) < 0) { f = q; break; } }
    const kg = +(f[1] + (f[2] - f[1]) * Math.pow(Math.random(), 2.2)).toFixed(1);
    return { name: f[0], kg, v: Math.round(kg * f[3]), k: kg / f[2] };
  },
  stop(msg) {
    const P = Player;
    this.st = null; this.el.style.display = 'none';
    this.rodM.visible = false; this.line.visible = false; this.float.visible = false;
    P.keepOver = false; P.anim.overW = 0;
    if (msg) HUD.toast(msg);
  },
  update(dt) {
    const s = this.st, P = Player;
    if (!s) { this.boatCheck(); return; }
    s.t += dt;
    // walking off, getting in something, getting hit: the rod's away (in a boat: getting under way)
    const I = Input.state, bv = s.boat ? P.vehicle : null;
    if (s.boat ? (!bv || bv.dead || !bv.t.boat || bv.speed > 3) : (P.vehicle || P.state !== 'foot' || P.rag || Math.abs(I.moveX) > 0.2 || Math.abs(I.moveY) > 0.2)) { this.stop(s.ph === 'reel' ? 'It got away' : null); return; }
    // the rod in your hands, its tip out over the water (in a boat: over the side)
    let hx, hz, hy, rh;
    if (bv) { const rx = Math.cos(bv.h), rz = -Math.sin(bv.h); hx = bv.x + rx * 0.9; hz = bv.z + rz * 0.9; hy = bv.y + 1.4; rh = bv.h + Math.PI / 2; }
    else {
      P.anim.over = POSES.fishHold; P.anim.overW = 1;
      const fx = Math.sin(P.h), fz = Math.cos(P.h), rx = Math.cos(P.h), rz = -Math.sin(P.h);
      hx = P.x + fx * 0.32 + rx * 0.08; hz = P.z + fz * 0.32 + rz * 0.08; hy = P.y + 1.05; rh = P.h;
    }
    const ox = bv ? hx : P.x, oz = bv ? hz : P.z;
    this.rodM.visible = true; this.rodM.position.set(hx, hy, hz); this.rodM.rotation.set(s.ph === 'reel' ? 0.75 + Math.sin(s.t * 9) * 0.06 * s.pull : 0.95, rh, 0, 'YXZ');
    const tip = new THREE.Vector3(0, 2.6, 0).applyEuler(this.rodM.rotation).add(this.rodM.position);
    // the float: out where it landed (drawn in as you reel), riding the swell; under when something bites
    const D = s.ph === 'reel' ? s.D : Math.hypot(s.fx - ox, s.fz - oz);
    const ax = ox + (s.fx - ox) * D / Math.max(0.1, Math.hypot(s.fx - ox, s.fz - oz)), az = oz + (s.fz - oz) * D / Math.max(0.1, Math.hypot(s.fx - ox, s.fz - oz));
    const castK = s.ph === 'cast' ? clamp(s.t / 0.8, 0, 1) : 1;
    const fy = s.W.ws + 0.03 + Math.sin(s.t * 1.7) * 0.03 - (s.ph === 'bite' ? 0.12 + Math.sin(s.t * 20) * 0.05 : 0) + (1 - castK) * Math.sin(castK * Math.PI) * 6;
    const flx = lerp(tip.x, ax, castK), flz = lerp(tip.z, az, castK);
    this.float.visible = true; this.float.position.set(flx, s.ph === 'cast' ? lerp(tip.y, fy, castK) + Math.sin(castK * Math.PI) * 3 : fy, flz);
    this.line.visible = true; const L = this.line.geometry.attributes.position; L.setXYZ(0, tip.x, tip.y, tip.z); L.setXYZ(1, this.float.position.x, this.float.position.y, this.float.position.z); L.needsUpdate = true;
    if (s.ph === 'cast') { if (s.t > 0.8) { s.ph = 'wait'; s.t = 0; Audio.splash && Audio.splash(flx, flz, 0.25); } return; }
    if (s.ph === 'wait') {
      if (s.t > s.bite) { s.ph = 'bite'; s.t = 0; s.fish = this.pick(s.W.kind); Audio.splash && Audio.splash(flx, flz, 0.4); FX.splash && FX.splash(flx, s.W.ws, flz, 0.25); HUD.toast('Bite! E to strike'); }
      return;
    }
    if (s.ph === 'bite') {
      if (Input.keys.has('KeyE') && s.t > 0.05) { s.ph = 'reel'; s.t = 0; s.tension = 0.25; this.el.style.display = 'block'; return; }
      if (s.t > 1.4) { s.ph = 'wait'; s.t = 0; s.bite = rand(6, 18) * this.biteK(s.W); HUD.toast('Missed it'); }
      return;
    }
    // the fight: hold E to reel in; the tension climbs while you do and the fish pulls; ease off before it snaps
    const k = s.fish.k, hold = Input.keys.has('KeyE');
    if ((s.pullT -= dt) <= 0) { s.pullT = rand(0.6, 1.8); s.pull = rand(0.15, 0.5 + k * 0.6); }
    if (hold) { s.D -= (2.4 - s.pull * 1.2) * dt; s.tension += (0.16 + k * 0.35 + s.pull * 0.4) * dt; }
    else { s.D += s.pull * 0.8 * dt; s.tension -= 0.9 * dt; }
    s.tension = clamp(s.tension, 0, 1.2);
    if (Math.random() < dt * 2) FX.splash && FX.splash(flx, s.W.ws, flz, 0.15 + k * 0.3);
    const bar = $('fishBar'); bar.style.width = `${Math.min(100, s.tension * 100)}%`; bar.style.background = s.tension > 0.8 ? '#ff4a3a' : s.tension > 0.55 ? '#f2c12e' : '#5be07a';
    $('fishTx').textContent = `Hold E to reel in · ${Math.max(0, s.D).toFixed(0)} m${s.tension > 0.8 ? ' · ease off!' : ''}`;
    if (s.tension >= 1.15) { this.stop('The line snapped'); Audio.click && Audio.click(1, 0.5); return; }
    if (s.D > s.W.D0 + 8 || s.D > 22) { this.stop('It got away'); return; }
    if (s.D <= 1.2) {
      const F = this.S(), f = s.fish;
      F.cooler.push({ name: f.name, kg: f.kg, v: f.v });
      const best = F.best[f.name] || 0; if (f.kg > best) F.best[f.name] = f.kg;
      this.stop(null);
      HUD.toast(`${f.name}, ${f.kg} kg${f.kg > best && best ? ': your biggest yet!' : ''}`, 'money');
      Audio.pass && Audio.pass();
      if (typeof Live !== 'undefined' && Live.on) { Live.say(pick(['FISH!!', 'what a catch', 'dinner 🐟', 'he actually caught one']), null); Live.hype = Math.min(1.6, Live.hype + 0.3); }
    }
  },
};
