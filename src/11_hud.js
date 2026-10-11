// ============================================================
// HUD, minimap, big map, menus, shop
// ============================================================
const MAP_X0 = -200, MAP_Z0 = -200, MAP_W = 1600, MAP_H = 1500;
const HUD = {
  cashShown: 0, toastsEl: null, subQueue: [], subT: 0, bigT: 0, hintT: 0, promptText: '', districtName: '', shopOpen: false,
  timerVal: null, gps: null, gpsT: 0, gpsKey: '', mmZoom: 0.85,
  init() {
    this.el = {
      cash: $('cash'), heat: $('heat'), evade: $('evade'), clock: $('clock'), district: $('district'), hp: $('hpBar'), hpWrap: $('hpWrap'),
      carHud: $('carHud'), carName: $('carName'), speed: $('speed'), carBar: $('carBar'), carBarWrap: $('carBarWrap'), boostWrap: $('boostWrap'), boost: $('boostBar'),
      prompt: $('prompt'), hint: $('hint'), sub: $('subtitle'), radio: $('radio'), arrest: $('arrest'), big: $('big'),
      mission: $('mission'), mTitle: $('mTitle'), mObj: $('mObj'), mTimer: $('mTimer'), mProg: $('mProg'), toasts: $('toasts'),
    };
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
    const R = (x0, z0, x1, z1, col) => { g.fillStyle = col; g.fillRect(x0 - MAP_X0, z0 - MAP_Z0, x1 - x0, z1 - z0); };
    R(MAP_X0, MAP_Z0, MAP_X0 + MAP_W, MAP_Z0 + MAP_H, '#0f2b3a');
    R(MAP_X0, MAP_Z0, QUAY_E, H + HR + SW, '#1a2619');
    R(-60, -60, QUAY_E, H + HR + SW, '#15191f');
    R(-60, -60, W + HR + SW, -HR - SW, '#24331f');
    R(-60, -60, -HR - SW, H + HR + SW, '#24331f');
    R(MAP_X0, H + HR + SW, JX0, SHORE_Z, '#6a5f45');
    R(W + HR + SW, -60, QUAY_E, QUAY_S, '#262a30');
    R(JX1, H + HR + SW, QUAY_E, QUAY_S, '#262a30');
    R(JX0, H, JX1, JETTY_END, '#3c3c39');
    const tint = { N: '#1e291c', O: '#1c1c21', D: '#1a1d25', G: '#1f3a1d', I: '#211f1c', S: '#2b271e', K: '#1b1e24' };
    for (const b of City.blocks) R(b.x0, b.z0, b.x1, b.z1, tint[b.d]);
    g.fillStyle = '#1d4458'; g.beginPath(); g.arc(POND.x - MAP_X0, POND.z - MAP_Z0, POND.r, 0, TAU); g.fill();
    for (const b of City.bldg) { const k = clamp(b.h / 150, 0, 1); g.fillStyle = `rgb(${50 + k * 34 | 0},${55 + k * 34 | 0},${64 + k * 38 | 0})`; g.fillRect(b.x0 - MAP_X0, b.z0 - MAP_Z0, b.x1 - b.x0, b.z1 - b.z0); }
    g.fillStyle = '#3e3933';
    for (const h of City.houses) g.fillRect(h.x0 - MAP_X0, h.z0 - MAP_Z0, h.x1 - h.x0, h.z1 - h.z0);
    g.fillStyle = '#2e3542';
    for (const c2 of City.containers) if (c2.y === 0) { const hl = c2.len / 2; if (c2.rot) g.fillRect(c2.x - 1.2 - MAP_X0, c2.z - hl - MAP_Z0, 2.4, c2.len); else g.fillRect(c2.x - hl - MAP_X0, c2.z - 1.2 - MAP_Z0, c2.len, 2.4); }
    // roads
    g.strokeStyle = '#9aa2ae'; g.lineWidth = 14; g.lineCap = 'square';
    g.beginPath();
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      if (!nodeValid(i, j)) continue;
      if (nodeValid(i + 1, j)) { g.moveTo(i * P - MAP_X0, j * P - MAP_Z0); g.lineTo((i + 1) * P - MAP_X0, j * P - MAP_Z0); }
      if (nodeValid(i, j + 1)) { g.moveTo(i * P - MAP_X0, j * P - MAP_Z0); g.lineTo(i * P - MAP_X0, (j + 1) * P - MAP_Z0); }
    }
    g.stroke();
    g.fillStyle = '#d9822b';
    for (const r of City.ramps) { g.save(); g.translate(r.x - MAP_X0, r.z - MAP_Z0); g.rotate(-r.h); g.fillRect(-3, -6, 6, 12); g.restore(); }
    this.mapBase = c;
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
    if (b.glyph) { g.fillStyle = b.color; g.font = `700 ${Math.round(r * 1.25)}px "Barlow Semi Condensed", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.glyph, x, y + 0.5); }
  },
  drawMinimap(dt) {
    const g = this.mmCtx, S = this.mmSize, half = S / 2;
    const px = Player.x, pz = Player.z;
    const yaw = CameraRig.yaw;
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
      if (!v.policeUnit || v.dead) continue;
      if (!(v.ai && (v.ai.mode === 'pursuit' || v.ai.mode === 'patrol'))) continue;
      let [x, y] = this.worldToMM(v.x, v.z, px, pz, yaw, zoom, half);
      const dx = x - half, dy = y - half, dd = Math.hypot(dx, dy), lim = half - 6;
      if (dd > lim) { if (v.ai.mode !== 'pursuit') continue; x = half + dx / dd * lim; y = half + dy / dd * lim; }
      g.beginPath(); g.arc(x, y, 4.5, 0, TAU);
      g.fillStyle = v.ai.mode === 'pursuit' ? (flash ? '#ff3d3d' : '#3d8bff') : '#8fb3ff'; g.fill();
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
  },
  updateGPS(dt) {
    this.gpsT -= dt;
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
  // ---------- big map ----------
  drawBigMap() {
    const cv = $('bigmap');
    const vw = Math.min(window.innerWidth - 32, 1000), vh = Math.min(window.innerHeight - 90, 900);
    const scale = Math.min(vw / 1400, vh / 1300);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = (1400 * scale) + 'px'; cv.style.height = (1300 * scale) + 'px';
    cv.width = 1400 * scale * dpr; cv.height = 1300 * scale * dpr;
    const g = cv.getContext('2d');
    g.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    const ox = -100, oz = -100; // world origin of the view
    this.bigView = { ox, oz, scale };
    g.drawImage(this.mapBase, -(ox - MAP_X0), -(oz - MAP_Z0));
    g.fillStyle = 'rgba(242,239,230,0.85)'; g.font = '800 36px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center';
    const labels = [['NORTHRIDGE', 7 * P, 1.5 * P], ['IRONWORKS', 1.5 * P, 7.5 * P], ['OLD QUARTER', 4.5 * P, 7.3 * P], ['DOWNTOWN', 8.5 * P, 4.6 * P], ['CENTRAL GREEN', 5 * P, 5 * P + 4], ['SANDLINE', 6.5 * P, 10.6 * P], ['COBALT DOCKS', 12.6 * P, 9.6 * P], ['THE BAY', 7 * P, H + 150]];
    for (const [t, x, z] of labels) { g.fillText(t, x - ox, z - oz); }
    if (this.gps && this.gps.length > 1) {
      g.strokeStyle = '#ffb547'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath();
      g.moveTo(this.gps[0].x - ox, this.gps[0].z - oz);
      for (const p of this.gps) g.lineTo(p.x - ox, p.z - oz);
      g.stroke();
    }
    for (const b of Missions.blips()) {
      if (b.target) { g.beginPath(); g.arc(b.x - ox, b.z - oz, 9, 0, TAU); g.fillStyle = b.color; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0b0f15'; g.stroke(); }
      else this.drawGlyph(g, b.x - ox, b.z - oz, b, 1.7);
    }
    for (const t of City.tapes) if (Save.d.tapes.includes(t.id)) { g.fillStyle = '#ffb547'; g.fillRect(t.x - ox - 3, t.z - oz - 3, 6, 6); }
    if (Game.waypoint) { g.strokeStyle = '#ffb547'; g.lineWidth = 3; g.beginPath(); g.arc(Game.waypoint.x - ox, Game.waypoint.z - oz, 12, 0, TAU); g.stroke(); }
    g.save(); g.translate(Player.x - ox, Player.z - oz); g.rotate(Math.atan2(Math.cos(Player.h), -Math.sin(Player.h)) * -1 + Math.PI);
    g.restore();
    // player arrow (north-up)
    g.save(); g.translate(Player.x - ox, Player.z - oz); g.rotate(Math.atan2(Math.sin(Player.h), Math.cos(Player.h)) * -1 + Math.PI);
    g.scale(1.8, 1.8);
    g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath();
    g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#0b0f15'; g.stroke();
    g.restore();
  },
  bigMapClick(ev) {
    const cv = $('bigmap');
    const r = cv.getBoundingClientRect();
    const v = this.bigView;
    const x = (ev.clientX - r.left) / v.scale + v.ox, z = (ev.clientY - r.top) / v.scale + v.oz;
    if (Game.waypoint && d2(x, z, Game.waypoint.x, Game.waypoint.z) < 30 * 30) Game.waypoint = null;
    else Game.waypoint = { x, z };
    this.gpsT = 0;
    this.updateGPS(0);
    this.drawBigMap();
  },
  // ---------- text & panels ----------
  toast(text, kind = '') {
    const d = document.createElement('div');
    d.className = 'toast plate ' + kind;
    d.textContent = text;
    this.el.toasts.prepend(d);
    while (this.el.toasts.children.length > 4) this.el.toasts.lastChild.remove();
    setTimeout(() => d.remove(), 3800);
  },
  big(title, sub, kind = '') {
    const b = this.el.big;
    b.hidden = false;
    b.className = 'big ' + kind;
    b.querySelector('h2').textContent = title;
    b.querySelector('p').textContent = sub || '';
    void b.offsetWidth; b.classList.add('show');
    this.bigT = 3.2;
  },
  say(who, line, dur = 5) { this.subQueue.push({ who, line, dur }); if (this.subT <= 0) this.nextSub(); },
  nextSub() {
    const s = this.subQueue.shift();
    if (!s) { this.el.sub.hidden = true; return; }
    this.el.sub.hidden = false;
    this.el.sub.innerHTML = '';
    const b = document.createElement('b'); b.textContent = s.who + ': ';
    this.el.sub.append(b, document.createTextNode(s.line));
    this.subT = s.dur;
  },
  mission(title, obj) {
    if (!title) { this.el.mission.hidden = true; return; }
    this.el.mission.hidden = false;
    this.el.mTitle.textContent = title;
    this.objective(obj);
  },
  objective(text) { if (text != null && this.el.mObj.textContent !== text) this.el.mObj.textContent = text; },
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
  heatPulse() { this.el.heat.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 300 }); },
  prompt(html) {
    if (html === this.promptText) return;
    this.promptText = html;
    if (!html) { this.el.prompt.hidden = true; return; }
    this.el.prompt.hidden = false;
    this.el.prompt.innerHTML = html;
  },
  hint(key, text) {
    if (Save.d.hints[key]) return;
    Save.d.hints[key] = 1;
    this.el.hint.hidden = false;
    this.el.hint.textContent = text;
    this.hintT = 7;
  },
  radio(name) {
    this.el.radio.hidden = false;
    this.el.radio.innerHTML = '';
    const sp = document.createElement('span'); sp.textContent = name;
    this.el.radio.append(document.createTextNode('Radio · '), sp);
    clearTimeout(this.radioTO);
    this.radioTO = setTimeout(() => { this.el.radio.hidden = true; }, 2600);
  },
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
    // heat
    const lvl = Police.heatLevel;
    this.heatBars.forEach((b, i) => b.classList.toggle('on', i < lvl));
    e.heat.classList.toggle('seen', lvl > 0 && Police.seen);
    e.heat.classList.toggle('hidden', lvl > 0 && !Police.seen);
    e.evade.hidden = !(lvl > 0 && !Police.seen);
    if (!e.evade.hidden) e.evade.firstChild.style.width = (clamp(Police.unseenT / Police.evadeNeeded(), 0, 1) * 100).toFixed(0) + '%';
    // clock
    const hh = Math.floor(Time.hour), mm = Math.floor((Time.hour % 1) * 60);
    const ct = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    if (e.clock.textContent !== ct) e.clock.textContent = ct;
    // district
    const dn = (DIST[districtAt(Player.x, Player.z)] || DIST.O).name;
    if (dn !== this.districtName) { this.districtName = dn; e.district.textContent = dn; }
    e.hp.style.width = Player.health + '%';
    e.hpWrap.classList.toggle('low', Player.health < 30);
    // car
    const v = Player.vehicle;
    e.carHud.hidden = !v;
    if (v) {
      if (e.carName.textContent !== v.t.name) e.carName.textContent = v.t.name;
      const kmh = String(Math.round(Math.abs(v.fwd) * 3.6));
      if (e.speed.textContent !== kmh) e.speed.textContent = kmh;
      e.carBar.style.width = (v.health / 10) + '%';
      e.carBarWrap.classList.toggle('low', v.health < 350);
      e.boostWrap.hidden = !Save.d.perks.turbo;
      if (Save.d.perks.turbo) e.boost.style.width = (Player.boostFuel * 100).toFixed(0) + '%';
    }
    // subtitles
    if (this.subT > 0) { this.subT -= dt; if (this.subT <= 0) this.nextSub(); }
    if (this.bigT > 0) { this.bigT -= dt; if (this.bigT <= 0) e.big.hidden = true; }
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) e.hint.hidden = true; }
    e.arrest.hidden = Police.arrest <= 0.02;
    if (!e.arrest.hidden) e.arrest.querySelector('b').style.width = (Police.arrest * 100).toFixed(0) + '%';
    this.updateGPS(dt);
    this.drawMinimap(dt);
  },
  // ---------- shop ----------
  openShop() {
    this.shopOpen = true;
    Input.releasePointer();
    $('shop').hidden = false;
    this.renderShop();
  },
  closeShop() { this.shopOpen = false; $('shop').hidden = true; Input.focusGame(); },
  renderShop() {
    const rows = $('shopRows');
    rows.innerHTML = '';
    const v = Player.vehicle;
    const items = [
      { id: 'repair', name: 'Repair', desc: v ? `Fix up the ${v.t.name} you're in` : 'Drive in to get a car fixed', price: 150, owned: false, ok: !!v && v.health < 999 && !v.dead },
      { id: 'turbo', name: 'Turbo kit', desc: 'Hold Shift while driving for a burst of speed', price: 2500, owned: Save.d.perks.turbo },
      { id: 'engine', name: 'Engine tune', desc: '+15% acceleration and +10% top speed', price: 3000, owned: Save.d.perks.engine },
      { id: 'armor', name: 'Armor plating', desc: 'Cars you drive take 45% less damage', price: 4000, owned: Save.d.perks.armor },
    ];
    items.forEach((it, i) => {
      const row = document.createElement('div'); row.className = 'row';
      const k = document.createElement('span'); k.className = 'key'; k.textContent = i + 1;
      const info = document.createElement('div');
      const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = it.name;
      const ds = document.createElement('div'); ds.className = 'ds'; ds.textContent = it.desc;
      info.append(nm, ds);
      const btn = document.createElement('button');
      btn.textContent = it.owned ? 'Installed' : fmtMoney(it.price);
      btn.disabled = it.owned || Save.d.cash < it.price || (it.id === 'repair' && !it.ok);
      btn.onclick = () => this.buy(it);
      row.append(k, info, btn);
      rows.append(row);
      it.btn = btn;
    });
    this.shopItems = items;
  },
  buy(it) {
    if (!it || it.btn.disabled) return;
    if (it.id === 'repair') { const v = Player.vehicle; v.health = 1000; v.burn = 0; }
    else Save.d.perks[it.id] = true;
    Game.addCash(-it.price);
    Save.write();
    Audio.cash();
    this.renderShop();
  },
  // ---------- menus ----------
  controlsHTML() {
    const rows = IS_TOUCH ? [
      ['On foot', [['Left stick', 'Move'], ['Drag right side', 'Look around'], ['Car', 'Get in or out'], ['Punch', 'Punch'], ['Run', 'Sprint'], ['Jump', 'Jump']]],
      ['Driving', [['Left stick', 'Steer, gas, brake'], ['Drift', 'Handbrake'], ['Horn', 'Honk'], ['Boost', 'Turbo (after the upgrade)']]],
    ] : [
      ['On foot', [['W A S D', 'Move'], ['Mouse', 'Look around'], ['Shift', 'Sprint'], ['Space', 'Jump'], ['Click or J', 'Punch'], ['F', 'Get in a car']]],
      ['Driving', [['W / S', 'Gas, brake and reverse'], ['A / D', 'Steer'], ['Space', 'Handbrake'], ['Shift', 'Turbo (after the upgrade)'], ['H', 'Horn'], ['F', 'Get out']]],
      ['Anywhere', [['M', 'City map and waypoints'], ['R', 'Change radio station'], ['C', 'Camera distance'], ['T', 'Taxi fares (in a cab)'], ['Esc', 'Pause']]],
    ];
    let html = '';
    for (const [h, list] of rows) { html += `<h4>${h}</h4>`; for (const [k, d] of list) html += `<div><span>${k}</span><span>${d}</span></div>`; }
    return html;
  },
  initMenus() {
    $('howCard').innerHTML = this.controlsHTML();
    $('pauseHelp').innerHTML = this.controlsHTML();
    $('howBtn').onclick = () => { $('howCard').hidden = !$('howCard').hidden; };
    $('helpBtn').onclick = () => { $('pauseHelp').hidden = !$('pauseHelp').hidden; };
    $('resumeBtn').onclick = () => Game.resume();
    $('mapBtn').onclick = () => { Game.openMap(); };
    $('resetBtn').onclick = () => { $('resetConfirm').hidden = false; };
    $('resetNo').onclick = () => { $('resetConfirm').hidden = true; };
    $('resetYes').onclick = () => { $('resetConfirm').hidden = true; Game.resetProgress(); };
    $('shopClose').onclick = () => this.closeShop();
    $('bigmap').addEventListener('click', ev => this.bigMapClick(ev));
    $('mapScreen').addEventListener('click', ev => { if (ev.target.id === 'mapScreen') Game.closeMap(); });
    const s = Save.d.settings;
    const q = $('optQuality'), vol = $('optVol'), mus = $('optMusic'), sens = $('optSens'), inv = $('optInvert');
    q.value = s.quality; vol.value = s.volume; mus.value = s.music; sens.value = s.sens; inv.checked = s.invertY;
    q.onchange = () => { s.quality = q.value; Game.applyQuality(); Save.write(); };
    vol.oninput = () => { s.volume = +vol.value; Audio.applyVolumes(); Save.write(); };
    mus.oninput = () => { s.music = +mus.value; Audio.applyVolumes(); Save.write(); };
    sens.oninput = () => { s.sens = +sens.value; Save.write(); };
    inv.onchange = () => { s.invertY = inv.checked; Save.write(); };
    $('mapLegend').innerHTML = [['#ffb547', 'Story job'], ['#5b8cff', 'Races & couriers'], ['#7be093', 'Marlow Motors'], ['#f2c12e', 'Taxi depot'], ['#ff3d3d', 'Police']].map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('') + '<span>Click the map to set a waypoint</span>';
  },
  renderStats() {
    const d = Save.d, st = d.stats;
    const medals = Object.values(d.races).filter(r => r.medal === 3).length;
    const items = [
      [fmtMoney(st.earned), 'Earned'], [`${Math.min(d.story, STORY.length)} / ${STORY.length}`, 'Story jobs'], [st.stolen, 'Cars taken'],
      [st.fares, 'Taxi fares'], [`${d.jumps.length} / ${City.ramps.length}`, 'Stunt jumps'], [`${d.tapes.length} / ${City.tapes.length}`, 'Mixtapes'],
      [`${medals} / ${City.races.length}`, 'Gold medals'], [Math.round(st.km) + ' km', 'Driven'], [st.cuffed, 'Times cuffed'],
    ];
    $('stats').innerHTML = items.map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('');
  },
};
