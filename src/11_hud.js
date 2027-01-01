// ============================================================
// HUD, minimap, big map, menus, shop
// ============================================================
// (V66: out to the bigger city's east quay and its south coast, at a pixel a metre)
// (V153: west and south far enough for the Glades)
const MAP_X0 = Math.min(-440, GL.x0 - 40), MAP_Z0 = -300, MAP_W = Math.ceil(W + 280 - MAP_X0), MAP_H = Math.ceil(Math.max(H + 340, GL.z1 + 60, PK.z + 260) - MAP_Z0);
// faces for the people who talk to you (the portraits from the image shot list)
const PORTRAITS = { Dee: 'P1', Juno: 'P2', Ivo: 'P3', Hollis: 'P4', Sal: 'P5', 'Desk sergeant': 'P6', Recruiter: 'P7', Armorer: 'P8', Medic: 'P9' };
const _hv = new THREE.Vector3();
const HUD = {
  cashShown: 0, toastsEl: null, subQueue: [], subT: 0, bigT: 0, hintT: 0, hintQ: [], promptText: '', districtName: '', shopOpen: false,
  timerVal: null, gps: null, gpsT: 0, gpsKey: '', mmZoom: 0.85,
  init() {
    // the title art behind the title (the night shot when the city wakes up after dark)
    const ta = (Time.hour > 19.5 || Time.hour < 6) && ART.T2 ? ART.T2 : ART.T1 || ART.T2, te = $('title');
    if (ta && te) {
      te.style.backgroundImage = `linear-gradient(90deg, rgba(8,10,16,.9) 0%, rgba(8,10,16,.66) 34%, rgba(8,10,16,.1) 70%), linear-gradient(180deg, rgba(8,10,16,0) 55%, rgba(8,10,16,.75) 100%), url(${ta})`;
      te.style.backgroundSize = 'cover'; te.style.backgroundPosition = 'center right';
    }
    this.el = {
      cash: $('cash'), heat: $('heat'), evade: $('evade'), clock: $('clock'), district: $('district'), hp: $('hpBar'), hpWrap: $('hpWrap'),
      bank: $('bank'), marked: $('marked'), carHud: $('carHud'), carName: $('carName'), fuelWrap: $('fuelWrap'), fuelBar: $('fuelBar'), speed: $('speed'), speedUnit: $('speedUnit'), carBar: $('carBar'), carBarWrap: $('carBarWrap'), boostWrap: $('boostWrap'), boost: $('boostBar'), gear: $('gear'), rpm: $('rpmBar'),
      prompt: $('prompt'), hint: $('hint'), suspect: $('suspect'), scan: $('scan'), trackChip: $('trackChip'), sub: $('subtitle'), radio: $('radio'), arrest: $('arrest'), big: $('big'),
      mission: $('mission'), mTitle: $('mTitle'), mObj: $('mObj'), mTimer: $('mTimer'), mProg: $('mProg'), toasts: $('toasts'),
      wpnHud: $('wpnHud'), wpnName: $('wpnName'), wpnAmmo: $('wpnAmmo'), wpnNade: $('wpnNade'), wpnReload: $('wpnReload'), xhair: $('xhair'), lockMark: $('lockMark'), hitmark: $('hitmark'), dmg: $('dmgdir'), scope: $('scope'), wstrip: $('wstrip'),
      ar: $('arBar'), arWrap: $('arWrap'), fc: $('fcBar'), fcWrap: $('fcWrap'), st: $('stBar'), stWrap: $('stWrap'), br: $('brBar'), brWrap: $('brWrap'),
      skill: $('skillPop'), focusFx: $('focusFx'), wheel: $('wheel'), wheelName: $('wheelName'), wheelAmmo: $('wheelAmmo'),
      hud: $('hud'), fail: $('failMenu'), pass: $('passCard'),
    };
    // on a phone the skill plate and notices join the radio and tips in the one band
    if (IS_TOUCH) {
      $('band').append($('feed'));
      // the district and the time share a line under the minimap
      const row = document.createElement('div'); row.className = 'dline';
      $('district').before(row); row.append($('district'), $('clock'));
    }
    this.buildWheel();
    this.heatBars = [...this.el.heat.querySelectorAll('i')];
    this.cashShown = Save.d.cash;
    this.buildMapBase();
    this.mm = $('minimap');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const sz = IS_TOUCH ? 112 : 188;
    this.mmSize = sz;
    this.mm.width = sz * dpr; this.mm.height = sz * dpr;
    this.mmCtx = this.mm.getContext('2d');
    this.mmCtx.scale(dpr, dpr);
    this.mmDpr = dpr;
    this.initMenus();
  },
  // ---------- map base ----------
  buildMapBase() {
    const c = document.createElement('canvas'); c.width = MAP_W; c.height = MAP_H;
    const g = c.getContext('2d');
    g.translate(-MAP_X0, -MAP_Z0);
    this.drawCity(g);
    this.mapBase = c;
  },
  // the city in world metres: the minimap's picture at a pixel a metre, and the big map at any zoom
  drawCity(g) {
    const R = (x0, z0, x1, z1, col) => { if (col) g.fillStyle = col; g.fillRect(x0, z0, x1 - x0, z1 - z0); };
    R(MAP_X0, MAP_Z0, MAP_X0 + MAP_W, MAP_Z0 + MAP_H, '#0f2b3a');
    // (the land down to the old city's shore: V65's land south of it, east of the bay, comes with its blocks)
    R(MAP_X0, MAP_Z0, QUAY_E, SEA_Z + HR + SW, '#1a2619');
    R(-60, -60, QUAY_E, SEA_Z + HR + SW, '#15191f');
    // the estate up the hill, and its drive
    R(EST.x0, EST.z0, EST.x1, EST.z1, '#203a22');
    R(EST.dx0, EST.z1, EST.dx1, -HR, '#9aa2ae');
    R(EST.house.x0, EST.house.z0, EST.house.x1, EST.house.z1, '#5a5f6a');
    R(EST.garage.x0, EST.garage.z0, EST.garage.x1, EST.garage.z1, '#4a4f5a');
    R(EST.pool.x0, EST.pool.z0, EST.pool.x1, EST.pool.z1, '#3fb4cf');
    // the helipad: a yellow-rimmed disc with an H
    { const P = EST.pad; g.fillStyle = '#f2c230'; g.beginPath(); g.arc(P.x, P.z, P.r, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3a3d42'; g.beginPath(); g.arc(P.x, P.z, P.r - 1.6, 0, Math.PI * 2); g.fill();
      R(P.x - 2.2, P.z - 2.6, P.x - 1.0, P.z + 2.6, '#f4f2ec'); R(P.x + 1.0, P.z - 2.6, P.x + 2.2, P.z + 2.6, '#f4f2ec'); R(P.x - 1.0, P.z - 0.6, P.x + 1.0, P.z + 0.6, '#f4f2ec'); }
    R(-60, -60, W + HR + SW, -HR - SW, '#24331f');
    R(-60, -60, -HR - SW, SEA_Z + HR + SW, '#24331f');
    R(MAP_X0, SEA_Z + HR + SW, JX0, SHORE_Z, '#6a5f45');
    R(W + HR + SW, -60, QUAY_E, QUAY_S2, '#262a30');
    R(JX1, SEA_Z + HR + SW, QUAY_SX, QUAY_S, '#262a30');
    // (V66: east of the bay, the land runs on south: the quays along the bay and the south coast, the streets' grey)
    if (BAY_EAST) { R(BAY_QX, SEA_Z + HR + SW, QUAY_E, QUAY_S2, '#262a30'); R(BAY_X - HR - SW, SEA_Z, W + HR + SW, H + HR + SW, '#15191f'); }
    R(JX0, SEA_Z, JX1, JETTY_END, '#3c3c39');
    if (typeof Glades !== 'undefined') Glades.drawMap(g);
    if (typeof Ridge !== 'undefined') Ridge.drawMap(g);
    const tint = { N: '#1e291c', O: '#1c1c21', D: '#1a1d25', G: '#1f3a1d', I: '#211f1c', S: '#2b271e', K: '#1b1e24', L: '#22201e' };
    for (const b of City.blocks) R(b.x0, b.z0, b.x1, b.z1, tint[b.d]);
    g.fillStyle = '#1d4458'; g.beginPath(); g.arc(POND.x, POND.z, POND.r, 0, TAU); g.fill();
    for (const b of City.bldg) { const k = clamp(b.h / 150, 0, 1); g.fillStyle = `rgb(${50 + k * 34 | 0},${55 + k * 34 | 0},${64 + k * 38 | 0})`; g.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); }
    // Fort Arroyo: the post, its runway and buildings
    R(BASE.x0, BASE.z0, -64, BASE.z1, '#1e2a1a');
    for (const r of BASE.paved) R(r.x0, r.z0, r.x1, r.z1, r.kind === 'runway' || r.kind === 'taxi' || r.kind === 'apron' ? '#4a4c50' : '#6a6e76');
    for (const b of BASE.bldgs) R(b.x0, b.z0, b.x1, b.z1, '#5a6450');
    // Police HQ: the station and its walled lot
    R(PHQ.lot.x0, PHQ.lotZ0, PHQ.lot.x1, PHQ.lot.z1, '#2c3038');
    R(PHQ.b.x0, PHQ.b.z0, PHQ.b.x1, PHQ.b.z1, '#56607a');
    // the Gilded Tide: the casino hall, the tower over it, the canopy out front
    R(RES.hall.x0, RES.hall.z0, RES.hall.x1, RES.hall.z1, '#6e5f44'); R(RES.tower.x0, RES.tower.z0, RES.tower.x1, RES.tower.z1, '#8a7a58'); R(RES.canopy.x0, RES.canopy.z0, RES.canopy.x1, RES.canopy.z1, '#b09a62');
    // Eastgate Stadium: the bowl round its pitch
    // Harbor Fresh: the store
    for (const M of City.markets) R(M.bldg.x0, M.bldg.z0, M.bldg.x1, M.bldg.z1, '#55705a');
    // the Meridian: the cinema
    if (typeof CN !== 'undefined' && CN.seats.length) R(CN.b.x0, CN.b.z0, CN.b.x1, CN.b.z1, '#7a4a52');
    if (typeof BW !== 'undefined' && BW.lanes.length) R(BW.b.x0, BW.b.z0, BW.b.x1, BW.b.z1, '#2a6a74');
    if (typeof MARINA !== 'undefined' && MARINA.slips.length) { for (const p of MARINA.parts) R(p.x0, p.z0, p.x1, p.z1, '#8a8f96'); R(MARINA.office.x0, MARINA.office.z0, MARINA.office.x1, MARINA.office.z1, '#4a6a8a'); }
    if (typeof PIER !== 'undefined' && PIER.lamps.length) { R(PIER.ap.x0, PIER.ap.z0, PIER.ap.x1, PIER.d.z0, '#7a6448'); R(PIER.d.x0, PIER.d.z0, PIER.d.x1, PIER.d.z1, '#7a6448'); }
    if (typeof HT !== 'undefined' && HT.blk) { R(HT.t.x0, HT.t.z0, HT.t.x1, HT.t.z1, '#8a5a5a'); R(HT.pool.x0, HT.pool.z0, HT.pool.x1, HT.pool.z1, '#3aa8c8'); }
    { const S = STADIUM; g.fillStyle = '#5a6070'; g.beginPath(); for (let k = 0; k <= 64; k++) { const p = stadiumEdge(k / 64, S.depth); k ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z); } g.fill();
      g.fillStyle = '#2f6a34'; g.beginPath(); for (let k = 0; k <= 64; k++) { const p = stadiumEdge(k / 64, 0); k ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z); } g.fill(); }
    g.fillStyle = '#3e3933';
    for (const h of City.houses) g.fillRect(h.x0, h.z0, h.x1 - h.x0, h.z1 - h.z0);
    // the swimming pools
    for (const pl of City.pools) R(pl.x0, pl.z0, pl.x1, pl.z1, '#3fb4cf');
    g.fillStyle = '#2e3542';
    for (const c2 of City.containers) if (c2.y === 0) { const hl = c2.len / 2; if (c2.rot) g.fillRect(c2.x - 1.2, c2.z - hl, 2.4, c2.len); else g.fillRect(c2.x - hl, c2.z - 1.2, c2.len, 2.4); }
    // roads
    g.strokeStyle = '#9aa2ae'; g.lineWidth = 14; g.lineCap = 'square';
    g.beginPath();
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      if (!nodeValid(i, j)) continue;
      if (nodeValid(i + 1, j)) { g.moveTo(i * P, j * P); g.lineTo((i + 1) * P, j * P); }
      if (nodeValid(i, j + 1)) { g.moveTo(i * P, j * P); g.lineTo(i * P, (j + 1) * P); }
    }
    g.stroke();
    g.fillStyle = '#d9822b';
    for (const r of City.ramps) { g.save(); g.translate(r.x, r.z); g.rotate(-r.h); g.fillRect(-3, -6, 6, 12); g.restore(); }
    // (V66: the Bay Loop, a pale band over its streets: 02w_bayloop.js)
    if (typeof BayLoop !== 'undefined') BayLoop.drawMap(g);
    if (typeof Causeway !== 'undefined') Causeway.drawMap(g);
    if (typeof Freight !== 'undefined') Freight.drawMap(g);
    if (typeof Metro !== 'undefined' && Metro.path.length) {
      g.strokeStyle = '#3f7fe8'; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); Metro.path.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z))); g.stroke();
      g.fillStyle = '#ffffff';
      for (const st of Metro.stops) { g.beginPath(); g.arc(st.x, st.z, 5, 0, TAU); g.fill(); }
    }
  },
  worldToMM(x, z, px, pz, yaw, zoom, half) {
    const dx = (x - px) * zoom, dz = (z - pz) * zoom;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return [half + dx * c - dz * s, half + dx * s + dz * c];
  },
  drawGlyph(g, x, y, b, scale = 1) {
    const r = (b.big ? 9 : b.small ? 6 : 7.5) * scale;
    g.beginPath(); g.arc(x, y, r, 0, TAU);
    g.fillStyle = '#0b0f15'; g.fill();
    g.lineWidth = 2 * scale; g.strokeStyle = b.color; g.stroke();
    if (b.house) {
      const k = r * 0.55;
      g.fillStyle = b.color; g.beginPath(); g.moveTo(x, y - k * 1.05); g.lineTo(x + k, y - k * 0.1); g.lineTo(x + k * 0.72, y - k * 0.1); g.lineTo(x + k * 0.72, y + k * 0.85); g.lineTo(x - k * 0.72, y + k * 0.85); g.lineTo(x - k * 0.72, y - k * 0.1); g.lineTo(x - k, y - k * 0.1); g.closePath(); g.fill();
      g.fillStyle = '#0b0f15'; g.fillRect(x - k * 0.18, y + k * 0.25, k * 0.36, k * 0.6);
      return;
    }
    // the car dealership: a little car from the side
    if (b.car) {
      const k = r * 0.6;
      g.fillStyle = b.color;
      g.beginPath(); g.moveTo(x - k * 1.15, y + k * 0.35); g.lineTo(x - k * 1.15, y - k * 0.05); g.lineTo(x - k * 0.55, y - k * 0.2); g.lineTo(x - k * 0.25, y - k * 0.6); g.lineTo(x + k * 0.45, y - k * 0.6); g.lineTo(x + k * 0.8, y - k * 0.2); g.lineTo(x + k * 1.15, y - k * 0.1); g.lineTo(x + k * 1.15, y + k * 0.35); g.closePath(); g.fill();
      g.fillStyle = '#0b0f15'; for (const wx of [-0.62, 0.62]) { g.beginPath(); g.arc(x + k * wx, y + k * 0.38, k * 0.28, 0, TAU); g.fill(); }
      return;
    }
    // the marina: an anchor (the ring, the shank, the stock, the flukes)
    if (b.anchor) {
      const k = r * 0.62;
      g.strokeStyle = b.color; g.lineWidth = Math.max(1.3, k * 0.22); g.lineCap = 'round';
      g.beginPath(); g.arc(x, y - k * 0.85, k * 0.22, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(x, y - k * 0.62); g.lineTo(x, y + k * 0.9); g.stroke();
      g.beginPath(); g.moveTo(x - k * 0.45, y - k * 0.35); g.lineTo(x + k * 0.45, y - k * 0.35); g.stroke();
      g.beginPath(); g.arc(x, y + k * 0.15, k * 0.75, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
      g.lineCap = 'butt';
      return;
    }
    // the pier: a Ferris wheel (the rim, the spokes, the legs)
    if (b.wheel) {
      const k = r * 0.62;
      g.strokeStyle = b.color; g.lineWidth = Math.max(1.2, k * 0.2);
      g.beginPath(); g.arc(x, y - k * 0.15, k * 0.78, 0, TAU); g.stroke();
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; g.beginPath(); g.moveTo(x - Math.cos(a) * k * 0.78, y - k * 0.15 - Math.sin(a) * k * 0.78); g.lineTo(x + Math.cos(a) * k * 0.78, y - k * 0.15 + Math.sin(a) * k * 0.78); g.stroke(); }
      g.beginPath(); g.moveTo(x - k * 0.7, y + k * 0.95); g.lineTo(x, y - k * 0.15); g.lineTo(x + k * 0.7, y + k * 0.95); g.stroke();
      return;
    }
    // the hotel: a bed (a headboard, a pillow, the covers)
    if (b.bed) {
      const k = r * 0.62;
      g.fillStyle = b.color; g.fillRect(x - k * 1.05, y - k * 0.7, k * 0.28, k * 1.3); g.fillRect(x - k * 1.05, y + k * 0.05, k * 2.1, k * 0.32); g.fillRect(x + k * 0.8, y + k * 0.05, k * 0.25, k * 0.6);
      g.beginPath(); g.ellipse(x - k * 0.45, y - k * 0.12, k * 0.3, k * 0.17, 0, 0, TAU); g.fill(); g.fillRect(x - k * 0.1, y - k * 0.32, k * 0.95, k * 0.37);
      return;
    }
    // the bowling alley: a pin
    if (b.pin) {
      const k = r * 0.62;
      g.fillStyle = b.color; g.beginPath(); g.ellipse(x, y + k * 0.42, k * 0.48, k * 0.62, 0, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(x, y - k * 0.6, k * 0.28, k * 0.36, 0, 0, TAU); g.fill(); g.fillRect(x - k * 0.17, y - k * 0.5, k * 0.34, k * 0.6);
      g.fillStyle = '#0b0f15'; g.fillRect(x - k * 0.2, y - k * 0.3, k * 0.4, k * 0.09);
      return;
    }
    // the cinema: a clapperboard
    if (b.film) {
      const k = r * 0.6;
      g.fillStyle = b.color; g.fillRect(x - k, y - k * 0.2, k * 2, k * 1.1);
      g.save(); g.translate(x - k, y - k * 0.3); g.rotate(-0.32); g.fillRect(0, -k * 0.42, k * 2.05, k * 0.4); g.fillStyle = '#0b0f15'; for (let i = 0; i < 4; i++) g.fillRect(k * (0.2 + i * 0.5), -k * 0.42, k * 0.22, k * 0.4); g.restore();
      return;
    }
    // the supermarket: a shopping cart
    if (b.cart) {
      const k = r * 0.6;
      g.strokeStyle = b.color; g.fillStyle = b.color; g.lineWidth = 1.6 * scale; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x - k * 1.15, y - k * 0.75); g.lineTo(x - k * 0.75, y - k * 0.75); g.lineTo(x - k * 0.45, y + k * 0.25); g.lineTo(x + k * 0.85, y + k * 0.25); g.lineTo(x + k * 1.05, y - k * 0.45); g.lineTo(x - k * 0.6, y - k * 0.45); g.stroke();
      for (const wx of [-0.35, 0.65]) { g.beginPath(); g.arc(x + k * wx, y + k * 0.62, k * 0.2, 0, TAU); g.fill(); }
      return;
    }
    // a tyre shop: a tyre, its tread and its hub
    if (b.tyre) {
      const k = r * 0.58;
      g.strokeStyle = b.color; g.lineWidth = 2.2 * scale;
      g.beginPath(); g.arc(x, y, k, 0, TAU); g.stroke();
      g.fillStyle = b.color; g.beginPath(); g.arc(x, y, k * 0.32, 0, TAU); g.fill();
      for (let a = 0; a < 6; a++) { const c = Math.cos(a * TAU / 6), s2 = Math.sin(a * TAU / 6); g.fillRect(x + c * k * 1.02 - 0.9 * scale, y + s2 * k * 1.02 - 0.9 * scale, 1.8 * scale, 1.8 * scale); }
      return;
    }
    // a tuning garage: a spanner
    if (b.wrench) {
      const k = r * 0.62;
      g.save(); g.translate(x, y); g.rotate(-Math.PI / 4); g.fillStyle = b.color;
      g.fillRect(-k * 0.17, -k * 0.3, k * 0.34, k * 1.25);
      g.beginPath(); g.arc(0, -k * 0.52, k * 0.44, 0, TAU); g.fill();
      g.fillStyle = '#0b0f15'; g.fillRect(-k * 0.15, -k * 1.05, k * 0.3, k * 0.55);
      g.restore();
      return;
    }
    if (b.glyph) { g.fillStyle = b.color; g.font = `700 ${Math.round(r * 1.25)}px "Barlow Semi Condensed", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.glyph, x, y + 0.5); }
  },
  drawMinimap(dt) {
    const g = this.mmCtx, S = this.mmSize, half = S / 2;
    const px = Player.x, pz = Player.z;
    // turning with the camera, or north-up (a setting)
    const yaw = Save.d.settings.north ? 0 : CameraRig.yaw;
    const sp = Player.speed;
    this.mmZoom = damp(this.mmZoom, (IS_TOUCH ? 0.62 : 0.85) * clamp(1.05 - sp / 70, 0.55, 1), 2, dt);
    const zoom = this.mmZoom;
    // copy only the area around the player into a small canvas first (cheap 1:1 blit),
    // then rotate/scale that small canvas; resampling the whole city map every frame is slow
    const CR = 256;
    if (!this.crop) { this.crop = document.createElement('canvas'); this.crop.width = this.crop.height = CR * 2; this.cropCtx = this.crop.getContext('2d'); }
    const cx0 = Math.round(px - MAP_X0) - CR, cz0 = Math.round(pz - MAP_Z0) - CR;
    const cc = this.cropCtx;
    cc.fillStyle = '#0f2b3a'; cc.fillRect(0, 0, CR * 2, CR * 2);
    const csx = Math.max(0, cx0), csy = Math.max(0, cz0), cex = Math.min(MAP_W, cx0 + CR * 2), cey = Math.min(MAP_H, cz0 + CR * 2);
    if (cex > csx && cey > csy) cc.drawImage(this.mapBase, csx, csy, cex - csx, cey - csy, csx - cx0, csy - cz0, cex - csx, cey - csy);
    g.save();
    g.fillStyle = '#0f2b3a'; g.fillRect(0, 0, S, S);
    g.translate(half, half); g.rotate(yaw); g.scale(zoom, zoom);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low';
    g.drawImage(this.crop, -(px - MAP_X0 - cx0), -(pz - MAP_Z0 - cz0));
    // GPS route
    if (this.gps && this.gps.length > 1) {
      g.strokeStyle = '#ffb547'; g.lineWidth = 4.5 / zoom; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(this.gps[0].x - px, this.gps[0].z - pz);
      for (const p of this.gps) g.lineTo(p.x - px, p.z - pz);
      g.stroke();
    }
    // (V123) out of sight: the area they're searching, round where they last saw you
    if (Police.heatLevel > 0 && !Police.seen) {
      const lk = Police.lastKnown, r = Police.searchR();
      g.beginPath(); g.arc(lk.x - px, lk.z - pz, r, 0, TAU);
      g.fillStyle = 'rgba(255,70,60,0.09)'; g.fill();
      g.lineWidth = 2 / zoom; g.strokeStyle = 'rgba(255,90,80,0.65)'; g.setLineDash([6 / zoom, 5 / zoom]); g.stroke(); g.setLineDash([]);
    }
    // (V179) the gangs' turf
    if (typeof Turf !== 'undefined' && Turf.zones.length) Turf.drawMini(g, px, pz, zoom);
    // (V163) a bounty's search area: where they were last seen
    { const A = typeof Bounty !== 'undefined' && Bounty.area(); if (A) {
      g.beginPath(); g.arc(A.x - px, A.z - pz, A.r, 0, TAU);
      g.fillStyle = 'rgba(255,181,71,0.08)'; g.fill();
      g.lineWidth = 2 / zoom; g.strokeStyle = 'rgba(255,181,71,0.7)'; g.setLineDash([6 / zoom, 5 / zoom]); g.stroke(); g.setLineDash([]);
    } }
    // (V204) a repo's search area: the driveway's somewhere in here
    { const A = typeof Repo !== 'undefined' && Repo.area(); if (A) {
      g.beginPath(); g.arc(A.x - px, A.z - pz, A.r, 0, TAU);
      g.fillStyle = 'rgba(255,181,71,0.08)'; g.fill();
      g.lineWidth = 2 / zoom; g.strokeStyle = 'rgba(255,181,71,0.7)'; g.setLineDash([6 / zoom, 5 / zoom]); g.stroke(); g.setLineDash([]);
    } }
    // (V228) a bottle map's circle: somebody's cache is buried in here
    { const A = typeof Detect !== 'undefined' && Detect.area(); if (A) {
      g.beginPath(); g.arc(A.x - px, A.z - pz, A.r, 0, TAU);
      g.fillStyle = 'rgba(200,160,64,0.1)'; g.fill();
      g.lineWidth = 2 / zoom; g.strokeStyle = 'rgba(200,160,64,0.8)'; g.setLineDash([6 / zoom, 5 / zoom]); g.stroke(); g.setLineDash([]);
    } }
    if (typeof Paps !== 'undefined') Paps.drawMini(g, px, pz, zoom);
    // police sight while wanted: a cone per car and officer, the helicopter's light as a circle
    if (Police.heatLevel > 0) {
      for (const e of Police.eyes) {
        if (e.kind === 'patrol') continue;
        const ex = e.x - px, ez = e.z - pz;
        if (Math.abs(ex) > 240 || Math.abs(ez) > 240) continue;
        g.fillStyle = e.sees ? 'rgba(255,80,66,0.3)' : 'rgba(110,160,255,0.2)';
        g.beginPath();
        if (e.kind === 'heli') g.arc(ex, ez, e.r, 0, TAU);
        else { const a = Math.atan2(e.fz, e.fx), w = Math.acos(e.cos); g.moveTo(ex, ez); g.arc(ex, ez, e.range, a - w, a + w); g.closePath(); g.moveTo(ex + e.near, ez); g.arc(ex, ez, e.near, 0, TAU); }
        g.fill();
      }
    }
    g.restore();
    // blips
    const blips = Missions.blips();
    for (const b of blips) {
      let [x, y] = this.worldToMM(b.x, b.z, px, pz, yaw, zoom, half);
      const dx = x - half, dy = y - half, dd = Math.hypot(dx, dy), lim = half - 10;
      if (dd > lim) { if (!b.target && !b.big) continue; x = half + dx / dd * lim; y = half + dy / dd * lim; }
      if (b.target) {
        g.beginPath(); g.arc(x, y, b.car ? 6 : 7, 0, TAU); g.fillStyle = b.color; g.fill();
        g.lineWidth = 2; g.strokeStyle = '#0b0f15'; g.stroke();
      } else this.drawGlyph(g, x, y, b);
    }
    // police
    const flash = (Game.time * 4) % 2 < 1;
    for (const v of Vehicles.list) {
      if (!v.policeUnit || v.dead || v.isPlayer) continue;
      const chase = v.roadblock || (v.ai && v.ai.mode === 'pursuit');
      if (!chase && !(v.ai && v.ai.mode === 'patrol')) continue;
      let [x, y] = this.worldToMM(v.x, v.z, px, pz, yaw, zoom, half);
      const dx = x - half, dy = y - half, dd = Math.hypot(dx, dy), lim = half - 6;
      if (dd > lim) { if (!chase || v.roadblock) continue; x = half + dx / dd * lim; y = half + dy / dd * lim; }
      g.beginPath(); g.arc(x, y, 4.5, 0, TAU);
      g.fillStyle = chase ? (flash ? '#ff3d3d' : '#3d8bff') : '#8fb3ff'; g.fill();
    }
    // friends playing with you (10zx_coop.js)
    if (typeof Coop !== 'undefined') Coop.drawMM(g, (x, z) => this.worldToMM(x, z, px, pz, yaw, zoom, half), half);
    // helicopters
    for (const h of Heli.list) {
      if (h.dead) continue;
      let [x, y] = this.worldToMM(h.x, h.z, px, pz, yaw, zoom, half);
      const dx = x - half, dy = y - half, dd = Math.hypot(dx, dy), lim = half - 8;
      if (dd > lim) { x = half + dx / dd * lim; y = half + dy / dd * lim; }
      g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fillStyle = flash ? '#ff3d3d' : '#3d8bff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#0b0f15'; g.stroke();
      const r = Game.time * 9; g.strokeStyle = '#f2efe6'; g.lineWidth = 1.6; g.beginPath();
      g.moveTo(x - Math.cos(r) * 8, y - Math.sin(r) * 8); g.lineTo(x + Math.cos(r) * 8, y + Math.sin(r) * 8);
      g.moveTo(x - Math.sin(r) * 8, y + Math.cos(r) * 8); g.lineTo(x + Math.sin(r) * 8, y - Math.cos(r) * 8); g.stroke();
    }
    // whoever is out to get you
    for (const p of Peds.list) {
      if (!p.hostile || p.dead || p.removed) continue;
      const [x, y] = this.worldToMM(p.x, p.z, px, pz, yaw, zoom, half);
      if (Math.hypot(x - half, y - half) > half - 6) continue;
      g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fillStyle = '#ff5a4f'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#0b0f15'; g.stroke();
    }
    // witnesses on the phone to the police: get to them before the call goes through
    for (const C of Brain.calls) {
      const p = C.p;
      if (p.removed || p.dead) continue;
      let [x, y] = this.worldToMM(p.x, p.z, px, pz, yaw, zoom, half);
      const dx = x - half, dy = y - half, dd = Math.hypot(dx, dy), lim = half - 7;
      if (dd > lim) { x = half + dx / dd * lim; y = half + dy / dd * lim; }
      const pulse = 5 + 2.5 * Math.abs(Math.sin(Game.time * 5));
      g.beginPath(); g.arc(x, y, pulse, 0, TAU); g.strokeStyle = '#ff5a4f'; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fillStyle = '#f2efe6'; g.fill();
    }
    for (const v of Vehicles.list) {
      if (!v.hunter || v.dead || v.removed) continue;
      let [x, y] = this.worldToMM(v.x, v.z, px, pz, yaw, zoom, half);
      const dx = x - half, dy = y - half, dd = Math.hypot(dx, dy), lim = half - 6;
      if (dd > lim) { x = half + dx / dd * lim; y = half + dy / dd * lim; }
      g.fillStyle = '#ff5a4f'; g.fillRect(x - 4, y - 4, 8, 8); g.lineWidth = 1.2; g.strokeStyle = '#0b0f15'; g.strokeRect(x - 4, y - 4, 8, 8);
    }
    // player arrow
    const ah = Player.h;
    const fx = Math.sin(ah), fz = Math.cos(ah);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const sx = fx * c - fz * s, sy = fx * s + fz * c;
    g.save(); g.translate(half, half); g.rotate(Math.atan2(sy, sx) + Math.PI / 2);
    g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath();
    g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#0b0f15'; g.stroke();
    g.restore();
    // north tick
    const [nx, ny] = [half + (-s) * (half - 9), half + (-c) * (half - 9)];
    g.fillStyle = '#f2efe6'; g.font = '700 11px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N', nx, ny);
    // how far the GPS route has left to run
    if (this.gps && this.gps.length > 1) {
      const t = Units.dist(this.routeLen());
      g.font = `700 ${S < 150 ? 11 : 12}px "Barlow Semi Condensed", Arial, sans-serif`;
      const w = g.measureText(t).width + 12, y = S - (S < 150 ? 11 : 13);
      g.fillStyle = 'rgba(11,15,21,.88)'; g.fillRect(half - w / 2, y - 8, w, 16);
      g.fillStyle = '#ffb547'; g.fillText(t, half, y + 0.5);
    }
  },
  updateGPS(dt) {
    this.gpsT -= dt;
    // a waypoint you've reached clears itself
    const wp = Game.waypoint;
    if (wp && Game.state === 'play' && d2(Player.x, Player.z, wp.x, wp.z) < 24 * 24) { Game.waypoint = null; this.toast(wp.name ? `You've reached ${wp.name}` : 'You\'ve reached the waypoint'); }
    const obj = Missions.objective();
    if (!obj) { this.gps = null; return; }
    const key = Math.round(obj.x) + ',' + Math.round(obj.z);
    if (this.gpsT > 0 && key === this.gpsKey) {
      if (this.gps && this.gps.length) { this.gps[0] = { x: Player.x, z: Player.z }; }
      return;
    }
    this.gpsT = 0.6; this.gpsKey = key;
    const fx = Math.sin(Player.h), fz = Math.cos(Player.h);
    const look = Player.vehicle ? 18 : 4;
    const a = nearestNode(Player.x + fx * look, Player.z + fz * look), b = nearestNode(obj.x, obj.z);
    // (V66: a route that takes the Bay Loop where that's quicker, or from on it: 08b_freeway.js; else the streets)
    const fw = typeof Freeway !== 'undefined' && Freeway.ready ? Freeway.gps(a, b, obj) : null;
    if (fw) { this.gps = fw; return; }
    const route = gridRoute(a, b);
    if (!route) { this.gps = [{ x: Player.x, z: Player.z }, { x: obj.x, z: obj.z }]; return; }
    const pts = [{ x: Player.x, z: Player.z }];
    for (const n of route) pts.push({ x: n[0] * P, z: n[1] * P });
    pts.push({ x: obj.x, z: obj.z });
    // trim the first node if it's behind us
    if (pts.length > 3) {
      const p1 = pts[1], p2 = pts[2];
      if ((p2.x - p1.x) * (Player.x - p1.x) + (p2.z - p1.z) * (Player.z - p1.z) > 0) pts.splice(1, 1);
    }
    this.gps = pts;
  },
  // ---------- big map: full screen; drag or arrow keys to move, wheel / pinch / + − to zoom, click to set a waypoint ----------
  // the part of the world the map is about (it opens on you, and can't be dragged off it)
  MAPBOX: { x0: Math.min(-435, GL.x0 - 30), z0: -280, x1: W + 180, z1: Math.max(H + 280, GL.z1 + 40) },
  initBigMap() {
    const cv = $('bigmap');
    this.mapPtr = new Map();
    const loc = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => {
      const [x, y] = loc(e);
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      this.mapPtr.set(e.pointerId, { x, y });
      if (this.mapPtr.size === 1) this.mapDrag = e.button === 2 ? null : { moved: 0, touch: e.pointerType !== 'mouse' };
      else if (this.mapPtr.size === 2) { const [p, q] = [...this.mapPtr.values()]; this.mapPinch = { d: Math.hypot(p.x - q.x, p.y - q.y) || 1, s: this.mapV.s }; this.mapDrag = null; }
    });
    cv.addEventListener('pointermove', e => {
      const [x, y] = loc(e), p = this.mapPtr.get(e.pointerId);
      if (!p) { if (e.pointerType === 'mouse') this.mapHover(x, y); return; }
      const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y;
      if (this.mapPinch && this.mapPtr.size >= 2) {
        const [m, n] = [...this.mapPtr.values()], d = Math.hypot(m.x - n.x, m.y - n.y) || 1;
        this.mapPan(dx / 2, dy / 2);
        this.mapZoomAt(this.mapPinch.s * d / this.mapPinch.d / this.mapV.s, (m.x + n.x) / 2, (m.y + n.y) / 2);
        $('mapTip').hidden = true;
        return;
      }
      if (this.mapDrag) {
        this.mapDrag.moved += Math.abs(dx) + Math.abs(dy);
        if (this.mapDrag.moved > 6) { cv.classList.add('drag'); this.mapPan(dx, dy); $('mapTip').hidden = true; }
      }
    });
    const up = e => {
      const [x, y] = loc(e), D = this.mapDrag;
      this.mapPtr.delete(e.pointerId);
      cv.classList.remove('drag');
      if (this.mapPtr.size < 2) this.mapPinch = null;
      if (D && D.moved <= 6 && e.type === 'pointerup' && e.button !== 2 && !this.mapPtr.size) this.mapTap(x, y, D.touch);
      if (!this.mapPtr.size) this.mapDrag = null;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') this.mapHover(null); });
    cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = loc(e); this.mapZoomAt(Math.exp(-clamp(e.deltaY, -240, 240) * 0.0022), x, y); }, { passive: false });
    cv.addEventListener('contextmenu', e => { e.preventDefault(); this.setWaypoint(null); });
    $('mapClose').onclick = () => Game.closeMap();
    $('mapIn').onclick = () => this.mapZoomAt(1.5);
    $('mapOut').onclick = () => this.mapZoomAt(1 / 1.5);
    $('mapMe').onclick = () => this.mapCenter();
    window.addEventListener('resize', () => { if (Game.state === 'map') { this.clampView(); this.mapDirty(); } });
    const L = [['#ffb547', STORY[Save.d.story] && STORY[Save.d.story].glyph || 'D', 'Story job'], ['#5b8cff', 'R', 'Street race'], ['#5b8cff', 'C', 'Courier jobs'],
      ['#7be093', '$', 'Marlow Motors'], ['#ff7a45', 'A', 'Rook Outfitters'], ['#f2c12e', 'T', 'Taxi depot'], ['#e8d9a8', 'B', 'Bank'],
      ['#ff6a6a', '+', 'Ambulance (paramedic calls)'], ['#ff8a4a', 'F', 'Fire station'], ['#7bd17b', 'S', 'Sanitation yard'],
      ['#5b8cff', '★', 'Police HQ'], ['#8fbf6a', '⚑', 'Fort Arroyo'], ['#7be093', '⌂', 'Home'],
      ['#56d6e8', '<svg viewBox="-8 -8 16 16" width="12" height="12" style="vertical-align:-1px"><g transform="rotate(-45)" fill="currentColor"><rect x="-1.4" y="-2.2" width="2.8" height="9.6" rx="1"/><circle cy="-4" r="3.6"/><rect x="-1.2" y="-8.4" width="2.4" height="4.4" fill="#0b0f15"/></g></svg>', 'Tuning garage'],
      ['#e0c27a', '<svg viewBox="-8 -8 16 16" width="13" height="13" style="vertical-align:-1px"><path fill="currentColor" d="M-7 3V0l3-1 2-3h6l2.5 3L7 0v3z"/><circle cx="-3.6" cy="3.2" r="1.7" fill="#0b0f15"/><circle cx="3.6" cy="3.2" r="1.7" fill="#0b0f15"/></svg>', 'Car dealership']];
    $('mapLegend').innerHTML = L.map(([c, g, t]) => `<span><i style="color:${c}">${g}</i>${t}</span>`).join('') +
      '<span><i class="dot" style="color:#ffb547"></i>Where to go</span>' +
      `<span class="help">${IS_TOUCH ? 'Drag to move · pinch to zoom · tap a place to set a waypoint' : 'Drag to move · wheel to zoom · click to set a waypoint · right-click clears it · hover a place for its name'}</span>`;
  },
  mapLimits() {
    const B = this.MAPBOX, fit = Math.min(this.mapW / (B.x1 - B.x0), this.mapH / (B.z1 - B.z0));
    return [fit * 0.92, Math.max(fit * 3, 5)];
  },
  openBigMap() {
    const cv = $('bigmap');
    this.mapW = cv.clientWidth || window.innerWidth; this.mapH = cv.clientHeight || window.innerHeight;
    const [s0, s1] = this.mapLimits();
    // centred on you; the zoom you left it at, or about a kilometre across the short side
    const s = this.mapV ? this.mapV.s : Math.min(this.mapW, this.mapH) / 950;
    this.mapV = { cx: Player.x, cz: Player.z, s: clamp(s, s0, s1) };
    this.clampView();
    $('mapTip').hidden = true;
    this.drawBigMap();
  },
  clampView() {
    const V = this.mapV, B = this.MAPBOX;
    if (!V) return;
    const [s0, s1] = this.mapLimits();
    V.s = clamp(V.s, s0, s1);
    const hw = this.mapW / 2 / V.s, hh = this.mapH / 2 / V.s;
    V.cx = hw * 2 >= B.x1 - B.x0 ? (B.x0 + B.x1) / 2 : clamp(V.cx, B.x0 + hw, B.x1 - hw);
    V.cz = hh * 2 >= B.z1 - B.z0 ? (B.z0 + B.z1) / 2 : clamp(V.cz, B.z0 + hh, B.z1 - hh);
  },
  mapDirty() {
    if (this.mapRaf) return;
    this.mapRaf = requestAnimationFrame(() => { this.mapRaf = 0; if (Game.state === 'map') this.drawBigMap(); });
  },
  mapPan(dx, dy) { const V = this.mapV; V.cx -= dx / V.s; V.cz -= dy / V.s; this.clampView(); this.mapDirty(); },
  mapZoomAt(k, px, py) {
    const V = this.mapV;
    if (!V) return;
    if (px === undefined) { px = this.mapW / 2; py = this.mapH / 2; }
    // the spot under the cursor (or between the fingers) stays put
    const wx = V.cx + (px - this.mapW / 2) / V.s, wz = V.cz + (py - this.mapH / 2) / V.s;
    const [s0, s1] = this.mapLimits();
    V.s = clamp(V.s * k, s0, s1);
    V.cx = wx - (px - this.mapW / 2) / V.s; V.cz = wz - (py - this.mapH / 2) / V.s;
    this.clampView(); this.mapDirty();
  },
  mapCenter() { const V = this.mapV; V.cx = Player.x; V.cz = Player.z; this.clampView(); this.mapDirty(); },
  mapToScreen(x, z) { const V = this.mapV; return [this.mapW / 2 + (x - V.cx) * V.s, this.mapH / 2 + (z - V.cz) * V.s]; },
  screenToMap(px, py) { const V = this.mapV; return [V.cx + (px - this.mapW / 2) / V.s, V.cz + (py - this.mapH / 2) / V.s]; },
  mapKey(code) {
    if (!this.mapV) return false;
    const st = Math.min(this.mapW, this.mapH) * 0.2;
    if (code === 'ArrowLeft' || code === 'KeyA') this.mapPan(st, 0);
    else if (code === 'ArrowRight' || code === 'KeyD') this.mapPan(-st, 0);
    else if (code === 'ArrowUp' || code === 'KeyW') this.mapPan(0, st);
    else if (code === 'ArrowDown' || code === 'KeyS') this.mapPan(0, -st);
    else if (code === 'Equal' || code === 'NumpadAdd' || code === 'KeyE' || code === 'PageUp') this.mapZoomAt(1.4);
    else if (code === 'Minus' || code === 'NumpadSubtract' || code === 'KeyQ' || code === 'PageDown') this.mapZoomAt(1 / 1.4);
    else if (code === 'KeyC' || code === 'Space' || code === 'Home') this.mapCenter();
    else if (code === 'Delete' || code === 'Backspace') this.setWaypoint(null);
    else return false;
    return true;
  },
  // the named place under a point of the screen, if any
  mapBlipAt(x, y, r) {
    let best = null, bd = r * r;
    for (const m of this.mapBlips || []) { if (!m.b.name) continue; const d = (m.x - x) ** 2 + (m.y - y) ** 2; if (d < bd) { bd = d; best = m; } }
    return best;
  },
  mapTap(x, y, touch) {
    const r = touch ? 24 : 15, wp = Game.waypoint;
    if (wp) { const [wx, wy] = this.mapToScreen(wp.x, wp.z); if (Math.hypot(wx - x, wy - y) < r) { this.setWaypoint(null); return; } }
    const hit = this.mapBlipAt(x, y, r);
    if (hit) { this.setWaypoint({ x: hit.b.x, z: hit.b.z, name: hit.b.name }); if (touch) this.mapShowTip(hit, 2.6); return; }
    const [mx, mz] = this.screenToMap(x, y);
    this.setWaypoint({ x: mx, z: mz });
  },
  setWaypoint(wp) {
    Game.waypoint = wp;
    this.gpsT = 0; this.gpsKey = '';
    this.updateGPS(0);
    if (wp) Audio.ui();
    if (Game.state === 'map') { this.mapBar(); this.mapDirty(); }
  },
  mapHover(x, y) {
    const tip = $('mapTip'), cv = $('bigmap');
    const hit = x === null ? null : this.mapBlipAt(x, y, 15);
    cv.classList.toggle('over', !!hit);
    if (!hit) { tip.hidden = true; this.mapHoverB = null; return; }
    if (hit.b !== this.mapHoverB) { this.mapHoverB = hit.b; this.mapShowTip(hit); }
  },
  mapShowTip(m, dur) {
    const tip = $('mapTip'), b = m.b;
    tip.innerHTML = '';
    const n = document.createElement('b'); n.textContent = b.name; tip.append(n);
    if (b.desc) { const d = document.createElement('span'); d.textContent = b.desc; tip.append(d); }
    const far = document.createElement('small'); far.textContent = Units.dist(Math.hypot(b.x - Player.x, b.z - Player.z)) + ' away'; tip.append(far);
    tip.style.left = clamp(m.x, 120, this.mapW - 120) + 'px'; tip.style.top = m.y + 'px';
    tip.classList.toggle('below', m.y < 110);
    tip.hidden = false;
    clearTimeout(this.tipTO);
    if (dur) this.tipTO = setTimeout(() => { tip.hidden = true; }, dur * 1000);
  },
  // the GPS route's length, when it leads to the waypoint (a job's objective takes the GPS first)
  routeLen() {
    const g = this.gps;
    if (!g || g.length < 2) return 0;
    let d = 0;
    for (let i = 1; i < g.length; i++) d += Math.hypot(g[i].x - g[i - 1].x, g[i].z - g[i - 1].z);
    return d;
  },
  mapBar() {
    const el = $('mapWp'), wp = Game.waypoint;
    el.classList.toggle('dim', !wp);
    if (!wp) { el.textContent = IS_TOUCH ? 'Tap a place to set a waypoint' : 'Click a place to set a waypoint'; return; }
    const viaGps = Missions.objective() === wp, d = viaGps && this.routeLen() ? this.routeLen() : Math.hypot(wp.x - Player.x, wp.z - Player.z);
    el.textContent = `Waypoint${wp.name ? ': ' + wp.name : ''} · ${Units.dist(d)}` + (viaGps ? '' : ' (the GPS shows the job first)');
  },
  // district names, each in the middle of a solid stretch of its district (the Old Quarter rings Downtown, so its
  // name goes on its northern strip)
  mapLabels() {
    return [['NORTHRIDGE', 7 * P, 1 * P], ['OLD QUARTER', 8 * P, 3.5 * P], ['DOWNTOWN', 8.5 * P, 6 * P], ['CENTRAL GREEN', 5 * P, 5 * P],
      ['IRONWORKS', 1.5 * P, 7 * P], ['CALDER FLATS', 4.5 * P, 7.5 * P], ['SANDLINE', 6.5 * P, 10.5 * P], ['COBALT DOCKS', 12.5 * P, 9 * P],
      ['CRESCENT HILL', 16 * P, 1.2 * P], ['EASTGATE', 16 * P, 3.6 * P], ['STADIUM', 16 * P, 6 * P], ['HARBOR POINT', 15 * P, 10 * P],
      ['THE BAY', 9 * P, SEA_Z + 440], ['FORT ARROYO', -240, 520], ['HOME', EST.cx, EST.z0 - 6],
      // (V66's neighbourhoods)
      ['MIRADOR HEIGHTS', 27 * P, 1.3 * P], ['MIDTOWN', 25 * P, 3.8 * P], ['MIRADOR PARK', 25 * P, 6 * P], ['FOUNDRY ROW', 30 * P, 12 * P],
      ['PORT OF COBALT BAY', 34.5 * P, 13 * P], ['LAS PALMAS', 23 * P, 10 * P], ['BAYVIEW', 19.5 * P, 15 * P], ['SOUTHGATE', 24.5 * P, 15 * P],
      ['KEEL YARDS', 19.5 * P, 21 * P], ['MESA VERDE', 24.5 * P, 19.5 * P], ['CORAL SHORES', 27 * P, 22.5 * P]];
  },
  drawBigMap() {
    const cv = $('bigmap');
    const vw = this.mapW = cv.clientWidth || window.innerWidth, vh = this.mapH = cv.clientHeight || window.innerHeight;
    if (!this.mapV) { this.mapV = { cx: Player.x, cz: Player.z, s: 1 }; this.clampView(); }
    const V = this.mapV, dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.round(vw * dpr), bh = Math.round(vh * dpr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    const g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0f2b3a'; g.fillRect(0, 0, bw, bh);
    // the city, in metres
    g.setTransform(dpr * V.s, 0, 0, dpr * V.s, dpr * (vw / 2 - V.cx * V.s), dpr * (vh / 2 - V.cz * V.s));
    g.imageSmoothingEnabled = true;
    this.drawCity(g);
    // (V179: the gangs' turf, tinted)
    if (typeof Turf !== 'undefined' && Turf.zones.length) Turf.drawMap(g);
    if (this.gps && this.gps.length > 1) {
      g.strokeStyle = '#ffb547'; g.lineWidth = 5 / V.s; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();
      g.moveTo(this.gps[0].x, this.gps[0].z);
      for (const p of this.gps) g.lineTo(p.x, p.z);
      g.stroke();
    }
    // the rest in screen pixels, the same size at any zoom
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const S = (x, z) => [vw / 2 + (x - V.cx) * V.s, vh / 2 + (z - V.cz) * V.s];
    const fs = Math.round(clamp(10 + V.s * 7, 13, 24));
    g.font = `800 ${fs}px "Big Shoulders Display", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(8,10,16,.75)'; g.fillStyle = 'rgba(242,239,230,0.88)';
    for (const [t, x, z] of this.mapLabels()) { const [sx, sy] = S(x, z); g.strokeText(t, sx, sy); g.fillText(t, sx, sy); }
    for (const t of City.tapes) if (Save.d.tapes.includes(t.id)) { const [sx, sy] = S(t.x, t.z); g.fillStyle = '#ffb547'; g.fillRect(sx - 3, sy - 3, 6, 6); }
    // police, while they're after you
    if (Police.heatLevel > 0) for (const v of Vehicles.list) {
      if (!v.policeUnit || v.dead || v.isPlayer) continue;
      const [sx, sy] = S(v.x, v.z);
      g.beginPath(); g.arc(sx, sy, 5, 0, TAU); g.fillStyle = '#ff3d3d'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#0b0f15'; g.stroke();
    }
    const gk = IS_TOUCH ? 1.55 : 1.4;
    this.mapBlips = [];
    for (const b of Missions.blips()) {
      const [sx, sy] = S(b.x, b.z);
      if (sx < -30 || sy < -30 || sx > vw + 30 || sy > vh + 30) continue;
      this.mapBlips.push({ b, x: sx, y: sy });
    }
    // places that sit on top of each other (Dee's job at the garage) are nudged apart so both can be read and clicked
    const icons = this.mapBlips.filter(m => !m.b.target), minD = 25 * gk / 1.4;
    for (let it = 0; it < 3; it++) for (let i = 0; i < icons.length; i++) for (let j = i + 1; j < icons.length; j++) {
      const A = icons[i], B = icons[j];
      let dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
      if (d >= minD) continue;
      if (d < 0.5) { dx = 1; dy = 0; d = 1; }
      const k = (minD - d) / 2 / d;
      A.x -= dx * k; A.y -= dy * k; B.x += dx * k; B.y += dy * k;
    }
    for (const m of this.mapBlips) {
      const b = m.b;
      if (b.target) { g.beginPath(); g.arc(m.x, m.y, 8, 0, TAU); g.fillStyle = b.color; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0b0f15'; g.stroke(); }
      else this.drawGlyph(g, m.x, m.y, b, gk);
    }
    const wp = Game.waypoint;
    if (wp) {
      const [sx, sy] = S(wp.x, wp.z);
      g.lineWidth = 3; g.strokeStyle = '#0b0f15'; g.beginPath(); g.arc(sx, sy, 14, 0, TAU); g.stroke();
      g.lineWidth = 3; g.strokeStyle = '#ffb547'; g.beginPath(); g.arc(sx, sy, 12.5, 0, TAU); g.stroke();
      g.fillStyle = '#ffb547'; g.beginPath(); g.arc(sx, sy, 3.5, 0, TAU); g.fill();
    }
    // friends playing with you, with their names
    if (typeof Coop !== 'undefined') Coop.drawMap(g, S);
    // with a gamepad, the waypoint goes where the cross in the middle is
    if (Input.padSeen && !IS_TOUCH) {
      g.strokeStyle = 'rgba(242,239,230,.9)'; g.lineWidth = 2; g.beginPath();
      g.moveTo(vw / 2 - 10, vh / 2); g.lineTo(vw / 2 - 3, vh / 2); g.moveTo(vw / 2 + 3, vh / 2); g.lineTo(vw / 2 + 10, vh / 2);
      g.moveTo(vw / 2, vh / 2 - 10); g.lineTo(vw / 2, vh / 2 - 3); g.moveTo(vw / 2, vh / 2 + 3); g.lineTo(vw / 2, vh / 2 + 10); g.stroke();
    }
    // you (north is up)
    {
      const [sx, sy] = S(Player.x, Player.z);
      g.save(); g.translate(sx, sy); g.rotate(Math.PI - Math.atan2(Math.sin(Player.h), Math.cos(Player.h)));
      g.scale(IS_TOUCH ? 2 : 1.8, IS_TOUCH ? 2 : 1.8);
      g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath();
      g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#0b0f15'; g.stroke();
      g.restore();
    }
    this.mapBar();
  },
  // ---------- text & panels ----------
  // what was said and shown, to read again in the pause menu's Log
  logList: [],
  log(kind, text, who) {
    if (!text) return;
    const L = this.logList, last = L[L.length - 1];
    if (last && last.kind === kind && last.text === text && last.who === who) return;
    const hh = Math.floor(Time.hour), mm = Math.floor((Time.hour % 1) * 60);
    L.push({ kind, text, who, t: String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') });
    if (L.length > 80) L.shift();
  },
  renderLog() {
    const el = $('pLog');
    el.innerHTML = '';
    if (!this.logList.length) { const d = document.createElement('div'); d.className = 'empty'; d.textContent = 'Dialogue, tips and notices collect here, so you can read anything you missed.'; el.append(d); return; }
    for (let i = this.logList.length - 1; i >= 0; i--) {
      const L = this.logList[i], r = document.createElement('div'); r.className = 'le ' + L.kind;
      const t = document.createElement('time'); t.textContent = L.t;
      const sp = document.createElement('span');
      if (L.who) { const b = document.createElement('b'); b.textContent = L.who + ': '; sp.append(b); }
      sp.append(document.createTextNode(L.text));
      r.append(t, sp); el.append(r);
    }
  },
  toast(text, kind = '') {
    if (typeof Missions !== 'undefined' && Missions.quiet) return;
    this.log('note', text);
    const d = document.createElement('div');
    d.className = 'toast plate ' + kind;
    d.textContent = text;
    this.el.toasts.prepend(d);
    while (this.el.toasts.children.length > (IS_TOUCH ? 2 : 4)) this.el.toasts.lastChild.remove();
    setTimeout(() => d.remove(), 3800);
  },
  big(title, sub, kind = '') {
    this.log('head', title + (sub ? ' · ' + sub : ''));
    // (a tip still up steps aside for the headline, and comes back after it)
    if (this.hintT > 0 && this.hintCur) { this.hintQ.unshift([this.hintCur[0], this.hintCur[1], performance.now()]); this.hintT = 0; this.el.hint.hidden = true; }
    const b = this.el.big;
    b.hidden = false;
    b.className = 'big ' + kind;
    b.querySelector('h2').textContent = title;
    b.querySelector('p').textContent = sub || '';
    void b.offsetWidth; b.classList.add('show');
    this.bigT = 3.2;
  },
  say(who, line, dur = 5) { if (Missions.quiet) return; this.subQueue.push({ who, line, dur }); if (this.subT <= 0) this.nextSub(); },
  // after a story job: each medal goal ticked or not, and the medal
  passCard(J, time, best) {
    const el = $('passCard');
    if (!J.goals.length) { el.hidden = true; return; }
    const names = ['', 'Bronze', 'Silver', 'Gold'];
    const mm = Math.floor(time / 60), ss = String(Math.floor(time % 60)).padStart(2, '0');
    el.innerHTML = '';
    const row = (label, val, ok) => { const r = document.createElement('div'); r.className = 'row ' + (ok ? 'ok' : 'no'); const a = document.createElement('span'); a.textContent = label; const b = document.createElement('b'); b.textContent = val; r.append(a, b); el.append(r); };
    for (const g of J.goals) row(g.label, g.ok ? '✓' : '✗', g.ok);
    row('Time', `${mm}:${ss}`, true);
    const md = document.createElement('div'); md.className = 'medal m' + J.medal; md.textContent = names[J.medal] + (J.medal > best && best ? ' · new best' : '');
    el.append(md);
    el.hidden = false;
    const big = this.el.big;
    if (!big.hidden) { const p = big.querySelector('p'), h = big.querySelector('h2'), last = p.textContent ? p : h; el.style.top = (big.offsetTop + last.offsetTop + last.offsetHeight + 14) + 'px'; }
    else el.style.top = '';
    clearTimeout(this.passTO); this.passTO = setTimeout(() => { el.hidden = true; }, 6500);
  },
  nextSub() {
    const s = this.subQueue.shift();
    if (!s) { this.el.sub.hidden = true; return; }
    this.el.sub.hidden = false;
    this.el.sub.innerHTML = '';
    this.log('say', s.line, s.who);
    const est = Voices.line(s.who, s.line);
    if (est) s.dur = Math.max(s.dur, est);
    const b = document.createElement('b'); b.textContent = s.who + ': ';
    // the speaker's face, when there's a portrait of them
    const face = ART[PORTRAITS[s.who]];
    this.el.sub.classList.toggle('withFace', !!face);
    if (face) {
      const img = document.createElement('img'); img.className = 'face'; img.src = face; img.alt = '';
      const t = document.createElement('span'); t.append(b, document.createTextNode(s.line));
      this.el.sub.append(img, t);
    } else this.el.sub.append(b, document.createTextNode(s.line));
    this.subT = s.dur;
  },
  mission(title, obj) {
    if (!title) { this.el.mission.hidden = true; return; }
    this.el.mission.hidden = false;
    this.el.mTitle.textContent = title;
    this.objective(obj);
  },
  objective(text) {
    if (text == null || this.el.mObj.textContent === text) return;
    this.el.mObj.textContent = text;
    if (text) { this.log('obj', text); this.objPulse(); }
  },
  // a new objective: the sign flashes once so it's noticed
  objPulse() {
    const m = this.el.mission;
    if (m.hidden) return;
    m.classList.remove('pulse'); void m.offsetWidth; m.classList.add('pulse');
  },
  timer(sec, countUp) {
    if (sec == null) { this.el.mTimer.hidden = true; return; }
    this.el.mTimer.hidden = false;
    const s = Math.max(0, sec);
    const txt = countUp ? s.toFixed(1) + ' s' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    if (this.el.mTimer.textContent !== txt) this.el.mTimer.textContent = txt;
    this.el.mTimer.style.color = !countUp && s < 15 ? 'var(--bad)' : '';
  },
  progress(frac) {
    if (frac == null) { this.el.mProg.hidden = true; return; }
    this.el.mProg.hidden = false;
    this.el.mProg.firstChild.style.width = (clamp(frac, 0, 1) * 100).toFixed(1) + '%';
  },
  // (V123) what the police know about who they're after, under the bars while they're after you
  updateSuspect(lvl) {
    const el = this.el.suspect; if (!el) return;
    if (lvl <= 0) { if (!el.hidden) { el.hidden = true; this.suspectKey = ''; } return; }
    const F = Police.prof, masked = typeof Mask !== 'undefined' && Mask.on, fit = Police.match();
    const key = [F.ver, Police.knowFace, masked, Police.seen, fit > 0, lvl].join('|');
    if (key === this.suspectKey && !el.hidden) return;
    this.suspectKey = key; el.hidden = false;
    const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const rows = [`<b>${Police.knowFace ? 'IDENTIFIED' : masked ? 'MASKED SUSPECT' : 'UNIDENTIFIED SUSPECT'}${lvl >= 6 ? ' · ARMY' : ''}</b>`];
    if (F.outfitDesc) rows.push(`<span>Wearing: ${esc(F.outfitDesc)}</span>`);
    if (F.carDesc && Police.suspectCar) rows.push(`<span>Car: ${esc(F.carDesc)}</span>`);
    if (F.gun && WEAPONS[F.gun]) rows.push(`<span>Armed: ${esc(WEAPONS[F.gun].name.toLowerCase())}</span>`);
    if (!Police.seen) rows.push(`<em>${fit === 0 ? 'You don\'t fit the description now' : Police.knowFace ? 'They know your face: change clothes to make them look twice' : 'Change clothes, car or paint where no one sees'}</em>`);
    el.innerHTML = rows.join('');
  },
  heatPulse() { this.el.heat.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 300 }); },
  prompt(html) {
    if (html === this.promptText) return;
    this.promptText = html;
    if (!html) { this.el.prompt.hidden = true; return; }
    this.el.prompt.hidden = false;
    this.el.prompt.innerHTML = html;
  },
  hint(key, text) {
    if (Save.d.hints[key] || Save.d.settings.tips === false) return;
    // (V112) one thing at a time in the middle of the screen: a tip waits while a headline is up or another tip is
    // still being read, and comes up after (they used to land on top of each other, the first thing a new game showed)
    if (this.bigT > 0 || this.hintT > 0.6) { if (!this.hintQ.some(h => h[0] === key)) this.hintQ.push([key, text, performance.now()]); return; }
    this.showHint(key, text);
  },
  showHint(key, text) {
    Save.d.hints[key] = 1;
    this.log('tip', text);
    this.el.hint.hidden = false;
    this.el.hint.textContent = text;
    this.hintT = 7; this.hintCur = [key, text];
  },
  radio(name, sub, secs = 2.6) {
    this.el.radio.hidden = false;
    this.el.radio.innerHTML = '';
    const sp = document.createElement('span'); sp.textContent = name;
    this.el.radio.append(document.createTextNode('Radio · '), sp);
    // (V162: what's playing, or what the DJ's saying, under it)
    if (sub) { const sm = document.createElement('small'); sm.textContent = sub; this.el.radio.append(sm); secs = Math.max(secs, 4); }
    clearTimeout(this.radioTO);
    this.radioTO = setTimeout(() => { this.el.radio.hidden = true; }, secs * 1000);
  },
  // the DJ, the ads, the news, the talk show's voices: on the plate while they're said
  radioSay(text, secs) { const st = Save.d.settings.station; if (st > 0) this.radio(STATIONS[st], text, secs); },
  bankPulse() { const b = this.el && this.el.bank; if (!b) return; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); },
  // ---------- per-frame ----------
  update(dt) {
    const e = this.el;
    // cash count-up
    const target = Save.d.cash;
    if (Math.abs(target - this.cashShown) > 0.5) {
      const step = Math.max(1, Math.abs(target - this.cashShown) * dt * 4);
      this.cashShown = target > this.cashShown ? Math.min(target, this.cashShown + step) : Math.max(target, this.cashShown - step);
      e.cash.textContent = fmtMoney(this.cashShown);
    } else if (e.cash.textContent !== fmtMoney(target)) e.cash.textContent = fmtMoney(target);
    // the account, small under it
    const bt = 'BANK ' + fmtMoney(Money.bank());
    if (e.bank.textContent !== bt) e.bank.textContent = bt;
    // (V125: marked money, apart from the rest)
    const mk = Save.d.marked || 0;
    if (e.marked.hidden !== !mk) e.marked.hidden = !mk;
    if (mk) { const mt = 'MARKED ' + fmtMoney(mk); if (e.marked.textContent !== mt) e.marked.textContent = mt; }
    // heat
    const lvl = Police.heatLevel;
    this.heatBars.forEach((b, i) => b.classList.toggle('on', i < lvl));
    e.heat.classList.toggle('seen', lvl > 0 && Police.seen);
    e.heat.classList.toggle('hidden', lvl > 0 && !Police.seen);
    e.heat.classList.toggle('unid', lvl > 0 && !Police.knowFace);
    e.evade.hidden = !(lvl > 0 && !Police.seen);
    if (!e.evade.hidden) e.evade.firstChild.style.width = (clamp(Police.evadeT / Police.evadeNeeded(), 0, 1) * 100).toFixed(0) + '%';
    this.updateSuspect(lvl);
    // clock
    const hh = Math.floor(Time.hour), mm = Math.floor((Time.hour % 1) * 60);
    // (and the weather, when it isn't clear)
    const wxw = Weather.storm > 0.5 ? ' · Storm' : Weather.rain > 0.2 ? ' · Rain' : Weather.over > 0.5 ? ' · Cloudy' : '';
    const ct = Time.weekday().slice(0, 3).toUpperCase() + ' ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + wxw;
    if (e.clock.textContent !== ct) e.clock.textContent = ct;
    // district
    const dn = districtName(Player.x, Player.z);
    if (dn !== this.districtName) { this.districtName = dn; e.district.textContent = dn; }
    e.hp.style.width = Player.health + '%';
    e.hpWrap.classList.toggle('low', Player.health < 30);
    this.updateVitals(dt);
    // car
    const v = Player.vehicle;
    e.carHud.hidden = !v;
    if (v) {
      if (e.carName.textContent !== v.t.name) e.carName.textContent = v.t.name;
      const air = v.t.air;
      const kmh = String(Units.speed(air ? Math.hypot(v.vx, v.vz, v.vy) : v.fwd));
      if (e.speed.textContent !== kmh) e.speed.textContent = kmh;
      const ul = Units.speedLabel();
      if (e.speedUnit.textContent !== ul) e.speedUnit.textContent = ul;
      // in the air the small box is the height above the ground, the bar the rotors' spin or the throttle
      const gtx = air ? `${Math.max(0, Math.round(v.y - (v.floorY || 0)))}m` : v.gear === -1 ? 'R' : String(v.gear || 1);
      if (e.gear.textContent !== gtx) e.gear.textContent = gtx;
      e.rpm.style.width = ((air ? (air === 'jet' ? v.thr : v.spool) : clamp(((v.rpm || 800) - 800) / (v.t.redline - 800), 0, 1)) * 100).toFixed(1) + '%';
      e.carBar.style.width = (v.health / 10) + '%';
      // the fuel gauge (not for aircraft and boats)
      const fu = Fuel.uses(v);
      e.fuelWrap.hidden = !fu;
      if (fu) {
        const f = Fuel.ensure(v), fw = (f * 100).toFixed(0) + '%';
        if (e.fuelBar.style.width !== fw) e.fuelBar.style.width = fw;
        e.fuelWrap.classList.toggle('low', f < FUEL.low);
        e.fuelWrap.classList.toggle('crit', f < FUEL.crit);
      }
      e.carBarWrap.classList.toggle('low', v.health < 350);
      e.boostWrap.hidden = !Save.d.perks.turbo;
      if (Save.d.perks.turbo) e.boost.style.width = (Player.boostFuel * 100).toFixed(0) + '%';
    }
    // subtitles
    if (this.subT > 0) { this.subT -= dt; if (this.subT <= 0 && !Voices.busy()) this.nextSub(); else if (this.subT <= 0) this.subT = 0.05; }
    if (this.bigT > 0) { this.bigT -= dt; if (this.bigT <= 0) e.big.hidden = true; }
    const quiet = this.syncQuiet();
    if (this.hintT > 0 && !quiet) { this.hintT -= dt; if (this.hintT <= 0) e.hint.hidden = true; }
    if (this.hintQ.length && this.hintT <= 0 && this.bigT <= 0 && !quiet) {
      // (a tip that waited more than 10 s is likely stale by now, how to get in a car when you're already driving: it's
      // let go, unseen, and comes up again the next time it applies)
      const [k, t, t0] = this.hintQ.shift();
      if (Save.d.settings.tips !== false && (!t0 || performance.now() - t0 < 10000)) this.showHint(k, t);
    }
    // once the first job is done: where the map and the menu are (only when no other tip is up)
    else if (this.hintT <= 0 && !quiet && !Save.d.hints.menus && Save.d.story >= 1 && Player.vehicle && !Missions.active) this.hint('menus', IS_TOUCH ? 'Tap Map for the city map: tap a place to set a waypoint and follow the line. Pause has the settings and a log of everything said.' : 'Press M for the city map: click a place to set a waypoint and follow the line. Esc pauses, with the settings, controls and a log of everything said.');
    e.arrest.hidden = Police.arrest <= 0.02;
    if (!e.arrest.hidden) e.arrest.querySelector('b').style.width = (Police.arrest * 100).toFixed(0) + '%';
    this.updateWeapons(dt);
    this.updateGPS(dt);
    this.drawMinimap(dt);
  },
  // tips (and on a phone the whole notice band) wait while a big message, the weapon wheel, the fail menu or a job
  // card is up; the fail menu also hides the interaction prompt
  syncQuiet() {
    const e = this.el, quiet = !e.big.hidden || !!this.wheelOpen || !e.fail.hidden || !e.pass.hidden, modal = !e.fail.hidden;
    if (quiet !== this.quiet) { this.quiet = quiet; e.hud.classList.toggle('quiet', quiet); }
    if (modal !== this.modal) { this.modal = modal; e.hud.classList.toggle('modal', modal); }
    const wh = !!this.wheelOpen;
    if (wh !== this.wheelUp) { this.wheelUp = wh; e.hud.classList.toggle('wheelup', wh); }
    return quiet;
  },
  // ---------- health, armor, Focus, stamina ----------
  updateVitals(dt) {
    const e = this.el, P = Player;
    e.ar.style.width = Math.max(0, P.armor).toFixed(0) + '%';
    const f = clamp(P.focus || 0, 0, 1);
    e.fc.style.width = (f * 100).toFixed(1) + '%';
    e.fcWrap.classList.toggle('on', !!P.focusOn);
    const st = P.stamina === undefined ? 100 : P.stamina;
    const showSt = (P.state === 'foot' || P.state === 'swim') && st < 99.5;
    // breath, while swimming and short of it
    const br = P.state === 'swim' && P.sw ? P.sw.breath : 1, showBr = br < 0.995;
    if (e.brWrap.hidden === showBr) e.brWrap.hidden = !showBr;
    if (showBr) { e.br.style.width = (br * 100).toFixed(1) + '%'; e.brWrap.classList.toggle('low', br < 0.25); }
    if (e.stWrap.hidden === showSt) e.stWrap.hidden = !showSt;
    if (showSt) { e.st.style.width = st.toFixed(1) + '%'; e.stWrap.classList.toggle('tired', !!P.sprintLock); }
    // the screen edge: warm while in Focus; on the low-quality path (no post effects) a red edge when badly hurt
    const hurt = P.health > 0 && P.health < 25 && !Game.over;
    Post.grade(P.focusOn ? 1 : 0, hurt ? clamp(1.25 - P.health / 25, 0.3, 1) : 0, dt);
    const fx = P.focusOn ? 1 : (!Post.full && hurt ? 0.8 : 0);
    if (this.fxShown !== fx) { this.fxShown = fx; e.focusFx.style.opacity = Post.full && P.focusOn ? 0.35 : fx; e.focusFx.classList.toggle('hurt', !P.focusOn && hurt); }
    if (this.skillT > 0) { this.skillT -= dt; if (this.skillT <= 0) e.skill.hidden = true; }
    // the heartbeat when close to going down
    if (hurt && Game.state === 'play') { this.heartT = (this.heartT || 0) - dt; if (this.heartT <= 0) { this.heartT = lerp(0.62, 1.05, P.health / 25); Audio.heart(clamp(1.2 - P.health / 25, 0.3, 1)); } }
  },
  skillUp(name, v) {
    if (IS_TOUCH) { this.toast(`${name} ${v}%`); return; }
    const e = this.el.skill;
    e.querySelector('.sn').textContent = name;
    e.querySelector('.sv').textContent = v + '%';
    e.querySelector('b').style.width = v + '%';
    e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
    this.skillT = 3;
  },
  // ---------- weapon wheel: hold Tab, move the mouse toward a weapon, let go ----------
  buildWheel() {
    const el = this.el.wheel;
    this.wheelSegs = [];
    const n = GUN_ORDER.length, R = 148;
    GUN_ORDER.forEach((k, i) => {
      const a = i / n * TAU;
      const d = document.createElement('div');
      d.className = 'seg';
      d.style.transform = `translate(${(Math.sin(a) * R).toFixed(1)}px, ${(-Math.cos(a) * R).toFixed(1)}px)`;
      d.innerHTML = `${WEAPONS[k].name}<small></small>`;
      el.append(d);
      this.wheelSegs.push(d);
    });
    this.wheelOpen = false; this.wheelSel = -1; this.wheelX = 0; this.wheelY = 0;
  },
  openWheel() {
    if (this.wheelOpen) return;
    this.wheelOpen = true; this.wheelX = 0; this.wheelY = 0;
    // (no "get in" or "talk" prompt under the wheel)
    this.prompt(null);
    this.wheelSel = GUN_ORDER.indexOf(Arsenal.cur);
    GUN_ORDER.forEach((k, i) => {
      const d = this.wheelSegs[i], own = Arsenal.usable(k), has = Arsenal.owned(k);
      d.classList.toggle('own', own); d.classList.toggle('none', !own); d.classList.toggle('cur', k === Arsenal.cur);
      d.querySelector('small').textContent = !has ? 'not owned' : !own ? 'in the trunk' : k === 'fists' ? '' : `${Arsenal.ammo(k)} rounds${k === Arsenal.partnerGun() ? ` · ${Duo.them()}'s` : ''}`;
    });
    this.el.wheel.hidden = false;
    const k = Math.min(1, Math.min(window.innerWidth, window.innerHeight) * 0.94 / 420);
    this.el.wheel.style.transform = k < 1 ? `scale(${k.toFixed(3)})` : '';
    this.paintWheel();
  },
  wheelMove(dx, dy) {
    this.wheelX = clamp(this.wheelX + dx, -120, 120); this.wheelY = clamp(this.wheelY + dy, -120, 120);
    const l = Math.hypot(this.wheelX, this.wheelY);
    if (l > 30) {
      const n = GUN_ORDER.length, a = Math.atan2(this.wheelX, -this.wheelY);
      const i = ((Math.round(a / TAU * n) % n) + n) % n;
      if (Arsenal.usable(GUN_ORDER[i]) && i !== this.wheelSel) { this.wheelSel = i; this.paintWheel(); Audio.ui(); }
    }
  },
  wheelStep(dir) {
    const n = GUN_ORDER.length;
    for (let k = 1; k <= n; k++) { const i = ((this.wheelSel + dir * k) % n + n) % n; if (Arsenal.usable(GUN_ORDER[i])) { this.wheelSel = i; break; } }
    this.paintWheel();
  },
  paintWheel() {
    this.wheelSegs.forEach((d, i) => d.classList.toggle('on', i === this.wheelSel));
    const k = GUN_ORDER[this.wheelSel] || 'fists', W = WEAPONS[k];
    this.el.wheelName.textContent = W.name;
    this.el.wheelAmmo.textContent = k === 'fists' ? (Arsenal.owned('grenade') && Arsenal.ammo('grenade') ? `Grenades × ${Arsenal.ammo('grenade')}` : '') : `${Arsenal.mag[k] || 0} / ${Math.max(0, Arsenal.reserve(k))}`;
  },
  closeWheel(pick) {
    if (!this.wheelOpen) return;
    this.wheelOpen = false;
    this.el.wheel.hidden = true;
    const k = GUN_ORDER[this.wheelSel];
    if (pick && k && Arsenal.usable(k) && k !== Arsenal.cur) Arsenal.select(k);
  },
  // ---------- weapons ----------
  updateWeapons(dt) {
    const e = this.el, P = Player, W = Arsenal.w;
    const driveBy = P.state === 'car' && P.driveBy;
    const showPlate = (P.state !== 'car' && Arsenal.armed && !P.rag) || driveBy;
    e.wpnHud.hidden = !showPlate || Game.over;
    e.wpnHud.classList.toggle('incar', !!driveBy);
    if (showPlate) {
      if (e.wpnName.textContent !== W.name) e.wpnName.textContent = W.name;
      const mag = Arsenal.mag[W.key] || 0, res = Math.max(0, Arsenal.reserve(W.key));
      const key = mag + '/' + res;
      if (this.ammoKey !== key) { this.ammoKey = key; e.wpnAmmo.innerHTML = `${mag}<small>/ ${res}</small>`; e.wpnAmmo.classList.toggle('low', mag <= Math.ceil(W.mag * 0.25)); }
      const nades = Arsenal.owned('grenade') ? Arsenal.ammo('grenade') : 0;
      e.wpnNade.hidden = !nades;
      if (nades) { const t = `Grenades × ${nades}`; if (e.wpnNade.textContent !== t) e.wpnNade.textContent = t; }
      const rl = P.reloadT > 0;
      e.wpnReload.classList.toggle('on', rl);
      if (rl) e.wpnReload.firstChild.style.width = ((1 - P.reloadT / W.reload) * 100).toFixed(0) + '%';
    }
    // crosshair: shows while aiming or firing; the gap follows the spread
    const turretXh = P.state === 'car' && P.vehicle && (P.vehicle.turret || P.vehicle.t.air === 'jet') && !P.vehicle.dead;
    const xh = !Game.over && !P.scoped && ((P.aimW > 0.35 || driveBy) && (Arsenal.armed || driveBy) || turretXh);
    e.xhair.hidden = !xh;
    if (xh) {
      const px = Math.round(4 + (P.spreadNow || 0) * window.innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360)));
      if (px !== this.xGap) { this.xGap = px; e.xhair.style.setProperty('--g', px + 'px'); }
      e.xhair.classList.toggle('foe', !!P.aimFoe);
      e.xhair.classList.toggle('hip', !P.aiming && !driveBy);
    }
    // the aim lock: corners round whoever the aim's locked on (closing in for a moment as it takes hold)
    {
      const lk = xh && P.aiming && CameraRig.lockTo, m = e.lockMark;
      let show = false;
      if (lk) {
        const v = _hv.set(lk.x, CameraRig.lockY(lk), lk.z).project(camera);
        if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1) {
          show = true;
          const W2 = window.innerWidth, H2 = window.innerHeight, d = Math.hypot(lk.x - camera.position.x, lk.z - camera.position.z);
          const s = Math.round(clamp(260 / Math.max(d, 2), 9, 30) * (1 + 1.2 * Math.max(0, 0.25 - CameraRig.lockAge) / 0.25));
          m.style.transform = `translate(${((v.x + 1) / 2 * W2).toFixed(1)}px, ${((1 - v.y) / 2 * H2).toFixed(1)}px)`;
          if (s !== this.lockS) { this.lockS = s; m.style.setProperty('--s', s + 'px'); }
        }
      }
      if (m.hidden === show) m.hidden = !show;
    }
    e.scope.hidden = !P.scoped || Game.over;
    if (this.stripT > 0) { this.stripT -= dt; if (this.stripT <= 0) e.wstrip.hidden = true; }
    if (this.dmgT > 0) { this.dmgT -= dt; if (this.dmgT <= 0) e.dmg.classList.remove('on'); }
    if (IS_TOUCH) {
      const lbl = Player.vehicle ? 'Horn' : Arsenal.armed ? 'Shoot' : 'Punch';
      const b = $('tAct'); if (b.textContent !== lbl) b.textContent = lbl;
      const n = $('tNade'), show = !Player.vehicle && Arsenal.owned('grenade') && Arsenal.ammo('grenade') > 0;
      if (n.hidden === show) n.hidden = !show;
    }
  },
  weaponStrip() {
    const el = this.el.wstrip;
    if (!IS_TOUCH && GUN_ORDER.filter(k => Arsenal.owned(k)).length >= 3) this.hint('wheel', 'Hold Tab for the weapon wheel: time slows while you pick.');
    el.innerHTML = '';
    for (const k of GUN_ORDER) {
      if (!Arsenal.usable(k)) continue;
      const s = document.createElement('span');
      s.textContent = WEAPONS[k].name;
      if (k === Arsenal.cur) s.className = 'on';
      else if (k !== 'fists' && Arsenal.ammo(k) <= 0) s.className = 'empty';
      el.append(s);
    }
    el.hidden = false;
    this.stripT = 1.6;
  },
  hitMark(kill) {
    const h = this.el.hitmark;
    h.classList.toggle('kill', !!kill);
    h.classList.remove('on'); void h.offsetWidth; h.classList.add('on');
  },
  // a red arc round the crosshair pointing at whoever just shot you
  damageFrom(x, z) {
    const yaw = CameraRig.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const dx = x - Player.x, dz = z - Player.z;
    const a = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
    this.el.dmg.style.transform = `rotate(${a.toFixed(3)}rad)`;
    this.el.dmg.classList.add('on');
    this.dmgT = 0.45;
  },
  // ---------- shop ----------
  openShop(kind = 'garage', opts = null) {
    this.shopOpen = true;
    this.shopKind = kind;
    this.shopOpts = opts;
    Input.releasePointer();
    $('shop').hidden = false;
    $('shopTitle').textContent = opts && opts.title ? opts.title : kind === 'arms' ? 'Rook Outfitters' : kind === 'wardrobe' ? 'Wardrobe' : 'Marlow Motors';
    // whoever runs the place (Dee at the garage, Sal at the gun shop), when there's a portrait
    const owner = opts && opts.title ? null : kind === 'arms' ? ART.P5 : kind === 'wardrobe' ? null : ART.P1, ph = $('shopFace');
    if (ph) { ph.hidden = !owner; if (owner) ph.src = owner; }
    $('shopSub').textContent = opts && opts.sub ? (typeof opts.sub === 'function' ? opts.sub() : opts.sub) : kind === 'arms' ? 'Sal sells to anyone with cash and a straight face. Ammo comes in boxes; armor straps on for one bad day.' : kind === 'wardrobe' ? 'Pick something to wear.' : 'Dee works on anything you bring in. Upgrades stay with you in every car.';
    this.renderShop();
  },
  closeShop() { this.shopOpen = false; $('shop').hidden = true; Input.focusGame(); },
  shopList() {
    if (this.shopKind === 'custom' && this.shopOpts) { const it = this.shopOpts.items; return typeof it === 'function' ? it() : it || []; }
    if (this.shopKind === 'wardrobe') return Homes.wardrobeItems();
    const v = Player.vehicle;
    if (this.shopKind !== 'arms') {
      const U = Save.d.ups, wanted = Police.heatLevel > 0;
      // a tiered upgrade: the next level up, or fully done
      const tier = (id, name, prices, descs) => {
        const lvl = U[id] || 0, max = lvl >= prices.length;
        return { id, tier: true, name: max ? `${name} (maxed)` : `${name} ${['I', 'II', 'III'][lvl]}`, desc: max ? descs[descs.length - 1] : descs[lvl], price: max ? 0 : prices[lvl], owned: max };
      };
      return [
        { id: 'repair', name: 'Repair', desc: (v ? (v.burst ? `Fix up the ${v.t.name}, new tyres included` : `Fix up the ${v.t.name} you're in`) : 'Drive in to get a car fixed') + (Perks.has('repair') ? ` · free: ${Perks.who('repair')} sees to it` : ''), price: Perks.has('repair') ? 0 : 150, btnText: Perks.has('repair') ? 'Free' : undefined, owned: false, ok: !!v && (v.health < 999 || v.burst) && !v.dead },
        { id: 'respray', name: 'Respray', desc: !v ? 'Drive in to get a new paint job' : wanted && Police.seen ? 'Not while the police can see you' : wanted ? 'New paint, and the police lose track of you' : `New paint for the ${v.t.name}`, price: 100, ok: !!v && !v.dead && !(wanted && Police.seen) },
        tier('engine', 'Engine', [1500, 3000, 5000], ['+8% power in every car you drive', '+16% power', '+25% power', '+25% power, the most Dee can do']),
        tier('brakes', 'Brakes', [800, 1600, 2800], ['Stop 10% shorter', 'Stop 20% shorter', 'Stop 32% shorter', 'Stop 32% shorter, the best there is']),
        tier('armor', 'Armor plating', [1500, 3000, 5000], ['Cars you drive take 20% less damage', '35% less damage', '50% less damage', '50% less damage, as tough as they get']),
        { id: 'tyres', name: 'Run-flat tyres', desc: 'Spike strips and gunfire won\'t pop them', price: 2500, owned: U.tyres },
        { id: 'turbo', name: 'Turbo kit', desc: 'Hold Shift while driving for a burst of speed', price: 2500, owned: Save.d.perks.turbo },
      ];
    }
    const st = Save.d.story;
    const gun = (k, price, ammoPrice, desc, need, needName) => {
      const W = WEAPONS[k], own = Arsenal.owned(k), full = Arsenal.ammo(k) >= W.max;
      const lock = st < need ? `Sal will have one after "${needName}"` : null;
      return { id: k, name: own ? `${W.name} ammo` : W.name, desc: lock || (own ? (full ? 'You can\'t carry any more' : `+${W.box * 2} rounds`) : desc), lock: !!lock, price: own ? ammoPrice : price, ok: !lock && !(own && full), kind: 'gun', own };
    };
    return [
      gun('pistol', 450, 60, 'Semi-automatic, 12 rounds a magazine. Comes with 48 rounds.', 0),
      gun('smg', 1500, 120, 'Light and fast, 30 rounds a magazine. Fires from a moving car.', 4, 'House Rules'),
      gun('shotgun', 1250, 90, 'Six shells, devastating up close, useless far away.', 4, 'House Rules'),
      gun('rifle', 3800, 160, 'Accurate, automatic, 30 rounds. Reaches across a block.', 6, 'Return Fire'),
      gun('marksman', 6500, 220, 'A scoped rifle for very long shots. Five rounds.', 9, 'Heavy Metal'),
      gun('rpg', 14000, 900, 'A rocket launcher: one rocket at a time, off your shoulder, and it goes off at whatever it hits. Comes with four rockets.', 9, 'Heavy Metal'),
      ...(typeof GunMods !== 'undefined' ? GunMods.items() : []),
      ...(typeof Tags !== 'undefined' ? Tags.items() : []),
      ...[[40, 'Light vest', 160], [70, 'Standard vest', 260], [100, 'Heavy vest', 360]].map(([amt, name, price]) => ({ id: 'vest', amt, name: `${name} (${amt}%)`, desc: Player.armor >= amt ? 'You\'re already wearing at least this much' : 'Soaks up most of the damage from bullets until it\'s shot through', price, ok: Player.armor < amt })),
      (() => { const lock = st < 6; const full = Arsenal.ammo('grenade') >= WEAPONS.grenade.max; return { id: 'grenade', name: 'Grenades × 3', desc: lock ? 'Sal will have some after "Return Fire"' : full ? 'You can\'t carry any more' : 'Press G to throw. They go off a couple of seconds after landing.', lock, price: 450, ok: !lock && !full }; })(),
    ];
  },
  renderShop() {
    const rows = $('shopRows');
    rows.innerHTML = '';
    const items = this.shopList();
    items.forEach((it, i) => {
      const row = document.createElement('div'); row.className = 'row';
      const k = document.createElement('span'); k.className = 'key'; k.textContent = i + 1;
      const info = document.createElement('div');
      const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = it.name;
      const ds = document.createElement('div'); ds.className = 'ds' + (it.lock ? ' lock' : ''); ds.textContent = it.desc;
      info.append(nm, ds);
      const btn = document.createElement('button');
      btn.textContent = it.owned ? (it.ownedText || 'Installed') : (it.btnText || fmtMoney(it.price));
      btn.disabled = it.owned || !Money.can(it.price) || it.ok === false;
      btn.onclick = () => this.buy(it);
      row.append(k, info, btn);
      rows.append(row);
      it.btn = btn;
    });
    this.shopItems = items;
  },
  buy(it) {
    if (!it || it.btn.disabled) return;
    if (it.kind === 'outfit') { Homes.wear(it.idx); Audio.ui(); this.renderShop(); return; }
    if (it.custom) {
      if (!Money.pay(it.price)) return;
      it.custom(); if (it.price > 0) Audio.cash(); else Audio.ui();
      if (it.keepOpen) { this.renderShop(); if (this.shopOpts && typeof this.shopOpts.sub === 'function') $('shopSub').textContent = this.shopOpts.sub(); }
      else this.closeShop();
      return;
    }
    if (it.id === 'repair') Player.vehicle.repair();
    else if (it.id === 'respray') {
      Player.vehicle.respray();
      // (V123) the car they're after is the old colour now; if they don't know your face that was all they had
      if (Police.heatLevel > 0 && !Police.seen) {
        if (!Police.knowFace) { Police.reset(); HUD.toast('Fresh paint. The police are looking for a different car now.'); Audio.evaded(); }
        else { Police.prof.carCol = '#respray'; Police.prof.ver++; HUD.toast('Fresh paint: they\'re looking for another car. But they know your face.'); }
      }
    }
    else if (it.tier) Save.d.ups[it.id] = (Save.d.ups[it.id] || 0) + 1;
    else if (it.id === 'tyres') Save.d.ups.tyres = true;
    else if (it.kind === 'gun') { if (it.own) Arsenal.addAmmo(it.id, WEAPONS[it.id].box * 2); else { Arsenal.give(it.id, WEAPONS[it.id].box * 2); HUD.hint('guns', Player.gunHint()); } }
    else if (it.id === 'vest') Player.armor = Math.max(Player.armor, it.amt);
    else if (it.id === 'grenade') Arsenal.give('grenade', 3);
    else Save.d.perks[it.id] = true;
    Money.pay(it.price);
    Save.write();
    Audio.cash();
    this.renderShop();
  },
  // ---------- menus ----------
  controlsHTML() {
    const rows = IS_TOUCH ? [
      ['On foot', [['Left stick', 'Move'], ['Drag right side', 'Look around'], ['Car', 'Get in or out'], ['Punch', 'Punch (tap quickly for combos)'], ['Shoot', 'Fire at whoever is in front of you (hold for more)'], ['Gun', 'Switch weapons'], ['Throw', 'Throw a grenade'], ['Run', 'Sprint'], ['Jump', 'Jump']]],
      ['Driving', [['Left stick', 'Steer, gas, brake'], ['Drift', 'Handbrake'], ['Horn', 'Honk'], ['Boost', 'Turbo (after the upgrade)'], ['Cam', 'Camera: normal, far, close, hood']]],
      ['People', [['Tap the prompt', 'Talk to someone (walk up to them): chat them up, small talk, ask the way, be rude'], ['Phone', 'Call someone, ask them out, answer when they call']]],
      ['Swimming', [['Left stick', 'Swim'], ['Fast', 'A fast crawl (uses stamina)'], ['Dive', 'Go under (hold to go deeper)'], ['Up', 'Come up, or climb out at a pool edge']]],
      ['Map', [['Drag', 'Move around'], ['Pinch', 'Zoom'], ['Tap a place', 'Set a waypoint there (tap it again to clear)']]],
    ] : [
      ['On foot', [['U', 'Hands up: give yourself up when wanted (bail and time halved)'], ['W A S D', 'Move'], ['Mouse', 'Look around'], ['Shift', 'Sprint (uses stamina)'], ['Space', 'Jump, or vault over something low'], ['Ctrl', 'Crouch'], ['Click', 'Punch, or fire a gun'], ['R', 'Reload (punch when unarmed)'], ['Right-click', 'Aim (snaps to the nearest target), or block'], ['Q', 'Take cover / leave cover (kick in a fist fight)'], ['Tab (hold)', 'Weapon wheel'], ['1–6 or mouse wheel', 'Switch weapons'], ['G', 'Throw a grenade'], ['F or E', 'Get in a car'], ['B', 'Ski mask on or off (once you have one)']]],
      ['Driving', [['W / S', 'Gas, brake and reverse'], ['A / D', 'Steer'], ['Space', 'Handbrake'], ['Shift', 'Turbo (after the upgrade)'], ['Right-click + click', 'Shoot from the window (pistol or SMG)'], ['E', 'Horn'], ['H', 'Headlights: auto, high beam, off'], ['Z', 'Hydraulics, once a tuning garage fits them: tap to hop, hold with a direction to lift a corner'], ['C (hold)', 'Look behind'], ['R / Q', 'Next / previous radio station'], ['F', 'Get out']]],
      ['Swimming', [['W A S D', 'Swim (under water, the way you look)'], ['Shift', 'A fast crawl (uses stamina)'], ['Ctrl', 'Dive; hold it to go deeper'], ['Space', 'Come up, or climb out at a pool edge'], ['F', 'Climb into a boat']]],
      ['Anywhere', [['Caps Lock or X', 'Focus: slow time down (fills with headshots, near misses, drifts)'], ['Y', 'Talk to someone (walk up to them): chat them up, small talk, ask the way, swap numbers, be rude'], ['I', 'Your phone: call someone, ask them out, answer'], ['V', 'Camera: normal, far, close (and a hood view in a car)'], ['M', 'City map and waypoints'], ['T', 'Taxi fares (in a cab)'], ['Esc or P', 'Pause: settings, controls, replays, the log']]],
      ['Map', [['Drag or W A S D', 'Move around'], ['Mouse wheel or + −', 'Zoom'], ['Click', 'Set a waypoint (on a place, it snaps to it)'], ['Right-click or Delete', 'Clear the waypoint'], ['C', 'Back to where you are']]],
      ['Gamepad', [['Left stick', 'Move, steer'], ['Right stick', 'Look around'], ['RT / LT', 'Fire and aim; gas and brake in a car'], ['A', 'Jump; handbrake'], ['B', 'Kick; camera in a car'], ['X', 'Punch or reload; horn'], ['Y', 'Get in or out'], ['RB', 'Sprint; turbo'], ['LB', 'Grenade; aim from the car window'], ['D-pad ← →', 'Switch weapons'], ['D-pad ↑', 'Radio station'], ['L3 / R3', 'Crouch / look behind (both: Focus)'], ['View / Menu', 'Map / pause'], ['In the menus', 'B goes back, LB / RB change tab'], ['On the map', 'Stick moves, triggers zoom, A sets a waypoint at the cross, Y finds you']]],
    ];
    let html = '';
    for (const [h, list] of rows) { html += `<h4>${h}</h4>`; for (const [k, d] of list) html += `<div><span>${k}</span><span>${d}</span></div>`; }
    return html;
  },
  // the pause menu's tabs
  showTab(id) {
    if (!$(id)) id = 'pStats';
    this.pauseTab = id;
    for (const t of this.tabs) { const on = t.dataset.pane === id; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; $(t.dataset.pane).hidden = !on; }
    if (id === 'pauseJobs') this.renderJobs();
    if (id === 'pLog') this.renderLog();
    if (id === 'pStats') this.renderStats();
  },
  stepTab(dir) {
    const i = this.tabs.findIndex(t => t.dataset.pane === this.pauseTab);
    const t = this.tabs[(i + dir + this.tabs.length) % this.tabs.length];
    this.showTab(t.dataset.pane); t.focus();
  },
  applyText() { document.body.classList.toggle('bigtext', Save.d.settings.textSize === 'large'); },
  initMenus() {
    $('howCard').innerHTML = this.controlsHTML();
    $('pauseHelp').innerHTML = this.controlsHTML();
    $('howBtn').onclick = () => { const c = $('howCard'); c.hidden = !c.hidden; if (!c.hidden) c.scrollIntoView({ block: 'nearest' }); };
    this.tabs = [...document.querySelectorAll('#pause .tab')];
    for (const t of this.tabs) t.onclick = () => this.showTab(t.dataset.pane);
    $('resumeBtn').onclick = () => Game.resume();
    $('mapBtn').onclick = () => { Game.openMap(); };
    $('resetBtn').onclick = () => { $('resetConfirm').hidden = false; };
    $('resetNo').onclick = () => { $('resetConfirm').hidden = true; };
    $('resetYes').onclick = () => { $('resetConfirm').hidden = true; Game.resetProgress(); };
    $('shopClose').onclick = () => this.closeShop();
    $('failRetry').onclick = () => Missions.retry(false);
    $('failSkip').onclick = () => Missions.retry(true);
    $('failQuit').onclick = () => Missions.giveUp();
    this.initBigMap();
    const s = Save.d.settings;
    const q = $('optQuality'), vol = $('optVol'), mus = $('optMusic'), sens = $('optSens'), inv = $('optInvert');
    q.value = s.quality; vol.value = s.volume; mus.value = s.music; sens.value = s.sens; inv.checked = s.invertY;
    q.onchange = () => { s.quality = q.value; Game.applyQuality(); Save.write(); };
    vol.oninput = () => { s.volume = +vol.value; Audio.applyVolumes(); Save.write(); };
    mus.oninput = () => { s.music = +mus.value; Audio.applyVolumes(); Save.write(); };
    sens.oninput = () => { s.sens = +sens.value; Save.write(); };
    inv.onchange = () => { s.invertY = inv.checked; Save.write(); };
    const units = $('optUnits'), text = $('optText'), tips = $('optTips'), fov = $('optFov'), fovV = $('optFovV'), shake = $('optShake'), assist = $('optAssist'), north = $('optNorth');
    units.value = s.units === 'metric' ? 'metric' : 'imperial';
    units.onchange = () => { s.units = units.value; Save.write(); };
    text.value = s.textSize === 'large' ? 'large' : 'normal';
    text.onchange = () => { s.textSize = text.value; this.applyText(); Save.write(); };
    tips.value = s.tips === false ? '0' : '1';
    tips.onchange = () => { s.tips = tips.value === '1'; if (!s.tips) { this.hintT = 0; this.el.hint.hidden = true; } Save.write(); };
    const fovShow = () => { fovV.textContent = `${s.fov}°`; };
    fov.value = s.fov; fovShow();
    fov.oninput = () => { s.fov = +fov.value; fovShow(); Save.write(); };
    shake.value = String(s.shake === undefined ? 1 : s.shake);
    if (shake.selectedIndex < 0) shake.value = '1';
    { const q = $('optQuantum'), qi = $('quantumInfo'), say = () => { qi.textContent = Quantum.info(); }; q.value = s.quantum === false ? '0' : '1'; q.onchange = () => { s.quantum = q.value === '1'; Save.write(); say(); }; say(); setInterval(() => { if (qi.offsetParent) say(); }, 1000); }
    { const ph = $('optPhoto'), me = $('optPhotoMe'); ph.value = s.photo === false ? '0' : '1'; ph.onchange = () => { s.photo = ph.value === '1'; Save.write(); PhotoPeople.refresh(); };
      const fill = () => { const cur = PhotoPeople.meId(); me.textContent = ''; for (const [v, n] of [['', 'My own clothes and hair'], ...Object.entries(PHOTO_CAST).filter(e => e[1].me).map(e => [e[0], e[1].me])]) { const o = document.createElement('option'); o.value = v; o.textContent = n; me.append(o); } me.value = cur; };
      fill(); me.onfocus = fill; me.onpointerdown = fill; me.onchange = () => PhotoPeople.choose(me.value); PhotoPeople.fillMe = fill; }
    { const film = $('optFilm'); film.value = s.film === false ? '0' : '1'; film.onchange = () => { s.film = film.value === '1'; Save.write(); }; }
    shake.onchange = () => { s.shake = +shake.value; Save.write(); };
    assist.checked = s.aimAssist !== false;
    assist.onchange = () => { s.aimAssist = assist.checked; Save.write(); };
    north.value = s.north ? '1' : '0';
    north.onchange = () => { s.north = north.value === '1'; Save.write(); };
    const crowds = $('optCrowds');
    crowds.value = CROWD_LEVELS[s.crowds] ? s.crowds : 'busy';
    crowds.onchange = () => { s.crowds = crowds.value; Crowds.auto = 1; Save.write(); };
    const wx = $('optWeather');
    wx.value = WX[s.weather] ? s.weather : 'live';
    // (V155: a hurricane isn't an always: it comes through now, and the weather goes back to changing after)
    wx.onchange = () => { if (wx.value === 'hurricane') { s.weather = 'live'; wx.value = 'live'; Hurricane.start({ at: HURR.warn - 0.6 }); } else { s.weather = wx.value; if (Hurricane.on) Hurricane.stop(); } Save.write(); };
    const voices = $('optVoices');
    voices.value = s.voices === false ? '0' : '1';
    voices.onchange = () => { s.voices = voices.value === '1'; if (!s.voices) Voices.stop(); Save.write(); };
    const tr = $('tipsReset');
    tr.onclick = () => { Save.d.hints = {}; s.tips = true; tips.value = '1'; Save.write(); tr.textContent = 'Tips will show again'; tr.disabled = true; setTimeout(() => { tr.textContent = 'Show all tips again'; tr.disabled = false; }, 2200); };
    this.applyText();
  },
  // finished story jobs, their best medal, and a replay button
  renderJobs() {
    const el = $('pauseJobs');
    el.innerHTML = '';
    const names = ['None', 'Bronze', 'Silver', 'Gold'];
    const done = Math.min(Save.d.story, STORY.length);
    if (!done) { el.textContent = 'Finish a story job to replay it here.'; return; }
    for (let i = 0; i < done; i++) {
      const r = document.createElement('div'); r.className = 'job';
      const t = document.createElement('span'); t.textContent = STORY[i].title;
      const md = Save.d.medals[i] || 0, m = document.createElement('i'); m.className = 'm' + md; m.textContent = names[md];
      const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = 'Replay';
      b.disabled = !!Missions.active;
      b.onclick = () => { Game.resume(); Missions.replay(i); };
      r.append(t, m, b); el.append(r);
    }
  },
  renderStats() {
    const d = Save.d, st = d.stats;
    const medals = Object.values(d.races).filter(r => r.medal === 3).length;
    const items = [
      [fmtMoney(Money.bank()), 'In the bank'], [fmtMoney(d.cash), 'Cash on you'], ...(d.marked ? [[fmtMoney(d.marked), 'Marked money']] : []), [Crim.name(), 'Criminal profile'], [Duo.me(), 'Playing as'], [Physique.label(), 'Body'],
      [fmtMoney(st.earned), 'Earned'], [`${Math.min(d.story, STORY.length)} / ${STORY.length}`, 'Story jobs'], [st.stolen, 'Cars taken'],
      [st.fares, 'Taxi fares'], [`${d.jumps.length} / ${City.ramps.length}`, 'Stunt jumps'], [`${d.tapes.length} / ${City.tapes.length}`, 'Mixtapes'],
      [`${medals} / ${City.races.length}`, 'Gold medals'], [Units.long(st.km), 'Driven'], [st.cuffed, 'Times cuffed'],
    ];
    $('stats').innerHTML = items.map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('') +
      `<div class="skills">${Object.keys(SKILL_NAMES).map(k => `<div>${SKILL_NAMES[k]} ${Math.floor(d.skills[k])}%<div class="bar"><b style="width:${d.skills[k].toFixed(1)}%"></b></div></div>`).join('')}</div>`;
  },
};
