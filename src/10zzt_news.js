// ============================================================
// V186: you're on the news. Get three bars and keep them a few seconds out in the open and Cobalt Bay News sends up
// SkyCam 6: their helicopter (blue and white, the channel's 6 on its side) comes over and hangs off to one side of
// you, its camera on you. The broadcast comes up in the corner of the screen, live: what their camera sees, zoomed
// right in on you (the picture's theirs: they lose you behind a tower like anyone would), the LIVE bug, BREAKING NEWS
// and the headline (a police chase in whichever district you're in, a manhunt once you're on foot, a chase on the
// bay in a boat), and a ticker along the bottom with what they know: what you're driving, how many units are on you,
// how fast, how long they've been on air. The anchor talks over it now and then. When it ends the chyron says how
// (the suspect gets away, is in custody, the chase ends) and the picture goes; the story goes up on the feed, and the
// radio news has it for a while after.
// ============================================================
const NEWS = { minLevel: 3, delay: 6, alt: 105, r: 125, rtW: 448, rtH: 252, outFor: 4.5 };
const News = {
  chase: null, heli: null, last: null, live: false, el: null, rt: null, cam: null, frame: 0, frames: 0, hot: 0, list: [],
  aim: new THREE.Vector3(), fov: 20,
  S() { return Save.d.news || (Save.d.news = { chases: 0, air: 0, longest: 0, escaped: 0 }); },
  init() {
    if (this.rt) return;
    this.rt = new THREE.WebGLRenderTarget(NEWS.rtW, NEWS.rtH, { type: THREE.HalfFloatType });
    this.cam = new THREE.PerspectiveCamera(20, 16 / 9, 0.5, 3000);
    // the picture onto the screen: a quad drawn into the corner after the frame, in the same tone as the main view
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { uFeed: { value: this.rt.texture }, uT: { value: 0 }, uFade: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D uFeed; uniform float uT, uFade; varying vec2 vUv;
void main() {
  gl_FragColor = vec4(texture2D(uFeed, vUv).rgb * 1.05, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // (a broadcast off a helicopter: a little grain, faint lines, the corners a touch dark)
  float n = fract(sin(dot(vUv * vec2(443.0, 371.0) + uT, vec2(12.9898, 78.233))) * 43758.5453);
  vec2 q = vUv - 0.5;
  gl_FragColor.rgb = (gl_FragColor.rgb * (0.95 + 0.05 * sin(vUv.y * 760.0)) + (n - 0.5) * 0.05) * (1.0 - dot(q, q) * 0.45) * uFade;
}`,
      depthTest: false, depthWrite: false,
    }));
    this.quad.frustumCulled = false;
    this.qScene = new THREE.Scene(); this.qScene.add(this.quad);
    this.qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // (after every frame, wherever it's drawn from)
    const R0 = Post.render.bind(Post);
    Post.render = (dt) => { R0(dt); this.blit(); };
  },
  // ---------- the chase ----------
  update(dt) {
    if (!this.rt) return;
    const lvl = Police.heatLevel, outside = (World.indoor || 0) < 0.5 && !Interiors.inside;
    // (a new chase: from nothing, or again while they're still about from the last one)
    if (!this.chase || this.chase.result) {
      this.hot = lvl >= NEWS.minLevel && Game.state === 'play' && !Game.over && outside ? this.hot + dt : 0;
      if (this.hot > NEWS.delay) this.begin();
    }
    if (this.chase) {
      const C = this.chase;
      if (!C.result) {
        C.t += dt;
        const P0 = Player, v = P0.vehicle, where = this.where();
        if (where && C.places[C.places.length - 1] !== where) C.places.push(where);
        if (v && !v.t.air) C.top = Math.max(C.top, v.speed || 0);
        C.units = Police.units().length;
        // (the anchor, now and then)
        if ((C.sayT -= dt) <= 0) { C.sayT = rand(24, 36); this.anchor(); }
        if (lvl === 0 && !Game.over) this.ended('escaped');
        // (gone inside: they hold on the building)
        C.lost = !outside;
      } else if ((C.outT += dt) > NEWS.outFor) {
        this.live = false;
        if (!this.heli.leaving) this.heli.leaving = true;
      }
    }
    this.fly(dt);
    this.ui(dt);
  },
  where() { return districtName(Player.x, Player.z) || (Player.vehicle && Player.vehicle.t.boat ? 'the bay' : 'Cobalt Bay'); },
  begin() {
    const P0 = Player, h = this.ensureHeli(), a = Math.random() * TAU;
    // (in from a way off; or, still about from the last one, straight back round)
    if (!h.m.g.visible) { h.x = P0.x + Math.cos(a) * 600; h.z = P0.z + Math.sin(a) * 600; h.y = groundHeight(h.x, h.z) + NEWS.alt + 40; h.vx = h.vz = 0; h.a = a; }
    else h.a = Math.atan2(h.z - P0.z, h.x - P0.x);
    h.cx = P0.x; h.cz = P0.z; h.leaving = false;
    h.m.g.visible = true;
    this.chase = { t: 0, places: [], top: 0, units: 0, result: null, outT: 0, sayT: 0, lost: false, at: Game.time };
    this.live = true; this.hot = 0; this.stale = true;
    this.aim.set(P0.x, P0.y, P0.z); this.fov = 30;
    this.S().chases++;
    HUD.toast('Cobalt Bay News has their helicopter on you: you\'re live on Channel 6');
    if (typeof Live !== 'undefined' && Live.on) { Live.say(pick(['YOURE ON THE NEWS', 'channel 6 is filming this lmao', 'bro is on actual tv']), null); Live.hype = Math.min(1.6, Live.hype + 0.25); }
  },
  // the anchor over the pictures
  anchor() {
    const C = this.chase, P0 = Player, v = P0.vehicle, w = this.where();
    const car = v && v.t && v.t.name ? (v.t.boat ? `a ${v.t.name.toLowerCase()}` : `a ${v.color ? colName(v.color) + ' ' : ''}${v.t.name}`) : null;
    const lines = C.t < 5
      ? [`This is Channel 6, live from SkyCam 6 over ${w}, where police are chasing ${car || 'a suspect on foot'}.`, `We're breaking in with pictures from SkyCam 6: a police chase in ${w}${car ? `, the suspect in ${car}` : ''}.`]
      : [car ? `The suspect's still going, now in ${w}.` : `The suspect's out of the car and on foot in ${w}.`, C.top > 25 ? `Speeds well over ${Units.speed(C.top)} ${Units.imp() ? 'miles an hour' : 'kilometres an hour'} at times here.` : `Police have ${C.units || 'several'} units on this now.`, `You can see the patrol cars there trying to box the suspect in.`, `If you're in ${w}, stay well clear.`];
    HUD.say('Channel 6', pick(lines), 4);
  },
  // how it ended: 'escaped', 'custody' (cuffed) or 'down' (out cold)
  ended(how) {
    const C = this.chase; if (!C || C.result) return;
    C.result = how; C.outT = 0;
    const S = this.S(), mins = Math.round(C.t / 60), len = mins < 1 ? 'short' : `${mins}-minute`, w = C.places[C.places.length - 1] || this.where();
    S.air += C.t; S.longest = Math.max(S.longest, C.t); if (how === 'escaped') S.escaped++;
    const route = C.places.length > 1 ? `${C.places.slice(0, -1).slice(-3).join(', ')} and ${w}` : w;
    const sp = C.top > 20 ? `, speeds up to ${Units.speed(C.top)} ${Units.speedLabel().toLowerCase()}` : '';
    const text = how === 'escaped' ? `SkyCam 6 was over a ${len} police chase through ${route}${sp}. The suspect got away. Police are asking anyone who knows anything to come forward.`
      : how === 'custody' ? `SkyCam 6 was over a ${len} police chase through ${route}${sp}. It ended with the suspect in custody in ${w}.`
      : `SkyCam 6 was over a ${len} police chase through ${route}${sp}. It ended in ${w}; the suspect was taken to hospital.`;
    Feed.news(text);
    this.last = { at: Game.time, how, radio: how === 'escaped' ? `Police are still looking for the suspect in a chase through ${route} earlier. Our helicopter had it live.` : how === 'custody' ? `A police chase through ${route} ended with an arrest in ${w}. Our helicopter had it live.` : `A police chase through ${route} ended in ${w}, the suspect taken to hospital.` };
  },
  // ---------- SkyCam 6 ----------
  ensureHeli() {
    if (this.heli) return this.heli;
    const m = Heli.build(), M = Heli.mats();
    const blue = new THREE.MeshStandardMaterial({ color: 0x14306e, roughness: 0.3, metalness: 0.3 }), white = new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.32, metalness: 0.2 });
    m.g.traverse(o => {
      if (!o.isMesh) return;
      if (Array.isArray(o.material)) o.material = o.material.map(q => q === M.body ? white : q === M.white ? blue : q);
      else if (o.material === M.body) o.material = white; else if (o.material === M.white) o.material = blue;
    });
    // (the channel's 6 on both sides)
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#14306e'; g.beginPath(); g.arc(64, 64, 56, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.font = '800 92px "Barlow Semi Condensed", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('6', 64, 70);
    g.fillStyle = '#14306e'; g.font = '800 40px "Barlow Semi Condensed", Arial'; g.textAlign = 'left'; g.fillText('NEWS', 128, 66);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const lm = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.65), lm); p.position.set(sd * 0.845, 1.5, -0.4); p.rotation.y = sd * Math.PI / 2; m.g.add(p); }
    m.beam.visible = m.pool.visible = false; scene.remove(m.beam, m.pool);
    m.g.visible = false; scene.add(m.g);
    this.heli = { m, x: 0, y: 200, z: 0, vx: 0, vz: 0, yaw: 0, bank: 0, rot: 0, a: 0, cx: 0, cz: 0, t: 0, leaving: false };
    return this.heli;
  },
  fly(dt) {
    const h = this.heli; this.list.length = 0;
    if (!h || !h.m.g.visible) return;
    const P0 = Player, pv = P0.vehicle, tx = pv ? pv.x : P0.x, tz = pv ? pv.z : P0.z;
    h.t += dt;
    let gx, gz, gy;
    if (h.leaving) {
      // (off back to the station, climbing, and gone once it's well away)
      const dx = h.x - tx, dz = h.z - tz, L = Math.hypot(dx, dz) || 1;
      gx = h.x + dx / L * 200; gz = h.z + dz / L * 200; gy = h.y + 20;
      if (L > 1100) { h.m.g.visible = false; this.chase = null; return; }
    } else {
      // a slow circle off to one side of you, its centre trailing after you
      // (when a tower or the freeway's in the way of the picture, round quicker till they've got you again)
      if ((h.losT = (h.losT || 0) - dt) <= 0) { const c = this.cam.position; h.losT = 0.4; h.blocked = raycastStatic(c.x, c.y, c.z, tx, (pv ? pv.y + 0.8 : P0.y + 1), tz) < 0.98; }
      h.cx = damp(h.cx, tx, 0.9, dt); h.cz = damp(h.cz, tz, 0.9, dt); h.a += dt * (h.blocked ? 0.45 : 0.12);
      gx = h.cx + Math.cos(h.a) * NEWS.r; gz = h.cz + Math.sin(h.a) * NEWS.r;
      gy = Math.max(groundHeight(gx, gz), Heli.ceiling(gx, gz)) + NEWS.alt;
    }
    const dx = gx - h.x, dz = gz - h.z, L = Math.hypot(dx, dz), sp = Math.min(68, L * 0.7);
    const wvx = L > 0.1 ? dx / L * sp : 0, wvz = L > 0.1 ? dz / L * sp : 0;
    const ax = (wvx - h.vx), az = (wvz - h.vz);
    h.vx = damp(h.vx, wvx, 1.4, dt); h.vz = damp(h.vz, wvz, 1.4, dt);
    h.x += h.vx * dt; h.z += h.vz * dt; h.y = damp(h.y, gy, 0.8, dt);
    // (nose into the way it's going when it's going somewhere, else round toward you; leaning into it)
    const spd = Math.hypot(h.vx, h.vz), want = spd > 8 ? Math.atan2(h.vx, h.vz) : Math.atan2(tx - h.x, tz - h.z);
    h.yaw = dampAngle(h.yaw, want, 1.2, dt);
    const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw);
    const pitch = clamp((ax * fx + az * fz) * 0.02 + spd * 0.004, -0.25, 0.3), bank = clamp((ax * fz - az * fx) * 0.02, -0.35, 0.35);
    h.bank = damp(h.bank, bank, 2, dt);
    const m = h.m;
    m.g.position.set(h.x, h.y + Math.sin(h.t * 0.5) * 1.2, h.z); m.g.rotation.set(pitch, h.yaw, h.bank, 'YXZ');
    h.rot += dt * 26; m.rotor.rotation.y = h.rot; m.tail.rotation.x = h.rot * 1.6;
    m.red.visible = (h.t * 1.1) % 1 < 0.5; m.strobe.visible = (h.t * 1.7) % 1 < 0.08;
    this.list.push(h);
    // (its beat goes in with the police's own helicopters: 09_police.js; when they're not up, its own)
    if (!Police.heatLevel && typeof Audio !== 'undefined' && Audio.heliTick) Audio.heliTick(this.list.concat(typeof SkyHeli !== 'undefined' ? SkyHeli.list : []));
    // the camera: under the chin, on you, zoomed so you're a good size in the picture (with a hand-held wobble)
    const ty = (pv ? pv.y + 0.8 : P0.y + 1);
    this.aim.x = damp(this.aim.x, tx, 3.5, dt); this.aim.y = damp(this.aim.y, ty, 3.5, dt); this.aim.z = damp(this.aim.z, tz, 3.5, dt);
    const cx = h.x + fx * 1.9, cy = h.y + 0.5, cz = h.z + fz * 1.9, d = Math.hypot(this.aim.x - cx, this.aim.y - cy, this.aim.z - cz);
    this.fov = damp(this.fov, clamp(2 * Math.atan(15 / d) * 180 / Math.PI, 4, 32), 1.2, dt);
    const c = this.cam, wob = 0.25 + Math.min(1, spd / 40) * 0.35;
    c.position.set(cx, cy, cz);
    c.lookAt(this.aim.x + Math.sin(h.t * 0.9) * wob, this.aim.y + Math.sin(h.t * 1.3) * wob * 0.6, this.aim.z + Math.cos(h.t * 0.7) * wob);
    if (Math.abs(c.fov - this.fov) > 0.01) { c.fov = this.fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
  },
  // the picture: called from Post.render with the other cameras (04a_atmos.js)
  // (every third frame: twenty-odd pictures a second is plenty for a helicopter's feed, and the main view only pays
  // for drawing the whole city on those frames)
  due() { return this.live && (this.stale || this.frame % 3 === 0); },
  render() {
    if (!this.live || GpuOnly.lost) return;
    const r = renderer, prev = r.getRenderTarget(), sm = r.shadowMap.autoUpdate, h = this.heli;
    const vis = h.m.g.visible; h.m.g.visible = false;
    Cull.reset && Cull.reset();
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, this.cam);
    r.setRenderTarget(prev); r.shadowMap.autoUpdate = sm;
    h.m.g.visible = vis;
    this.frames++; this.stale = false;
  },
  // ...and into the box in the corner, after the frame
  blit() {
    this.frame++;
    if (!this.live || !this.el || !this.frames || GpuOnly.lost) return;
    const box = this.vid.getBoundingClientRect(); if (box.width < 4) return;
    const r = renderer, cv = r.domElement, sz = r.getSize(this._sz || (this._sz = new THREE.Vector2()));
    const kx = sz.x / (cv.clientWidth || innerWidth), ky = sz.y / (cv.clientHeight || innerHeight);
    const x = box.left * kx, y = (cv.clientHeight - box.bottom) * ky, w = box.width * kx, hh = box.height * ky;
    this.quad.material.uniforms.uT.value = (Game.time || 0) % 100;
    this.quad.material.uniforms.uFade.value = this.chase && this.chase.result ? clamp((NEWS.outFor - this.chase.outT) / 0.6, 0, 1) : 1;
    const ac = r.autoClear; r.autoClear = false;
    r.setRenderTarget(null); r.setViewport(x, y, w, hh); r.setScissor(x, y, w, hh); r.setScissorTest(true);
    r.render(this.qScene, this.qCam);
    r.setScissorTest(false); r.setViewport(0, 0, sz.x, sz.y); r.autoClear = ac;
  },
  // ---------- the broadcast's box ----------
  build() {
    const el = this.el = document.createElement('div');
    el.style.cssText = 'position:fixed;right:16px;top:178px;width:min(30vw,320px);z-index:30;display:none;font-family:"Barlow Semi Condensed",Arial,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,0.45);border:2px solid rgba(255,255,255,0.9);background:transparent;pointer-events:none;transition:opacity .5s';
    el.innerHTML = `<div class="nv" style="position:relative;aspect-ratio:16/9;width:100%">
      <div style="position:absolute;left:7px;top:6px;background:#c8102e;color:#fff;font-weight:800;font-size:12px;letter-spacing:.06em;padding:1px 6px 1px 5px;border-radius:2px"><span class="nd" style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#fff;margin-right:4px;vertical-align:1px"></span>LIVE</div>
      <div style="position:absolute;right:7px;top:6px;color:#fff;font-weight:800;font-size:13px;text-shadow:0 1px 3px rgba(0,0,0,.7)"><span style="display:inline-block;background:#14306e;border-radius:50%;width:20px;height:20px;text-align:center;line-height:20px;margin-right:3px">6</span>NEWS</div>
      <div class="nc" style="position:absolute;left:7px;bottom:5px;color:#fff;font-weight:700;font-size:11px;letter-spacing:.08em;text-shadow:0 1px 3px rgba(0,0,0,.8)">SKYCAM 6</div>
    </div>
    <div class="nb" style="position:absolute;left:0;margin-top:-17px;background:#c8102e;color:#fff;font-weight:800;font-size:11px;letter-spacing:.05em;padding:1px 7px;white-space:nowrap">BREAKING NEWS</div>
    <div class="nh" style="background:#fff;color:#0c1530;font-weight:800;font-size:15px;line-height:20px;padding:1px 7px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>
    <div style="background:#0d1b3d;color:#fff;font-size:12px;font-weight:600;height:19px;overflow:hidden;white-space:nowrap;position:relative"><span class="nt" style="position:absolute;left:0;top:2px"></span></div>`;
    document.body.appendChild(el);
    this.vid = el.querySelector('.nv'); this.hd = el.querySelector('.nh'); this.bk = el.querySelector('.nb'); this.tk = el.querySelector('.nt'); this.dot = el.querySelector('.nd');
    this.tx = 0;
  },
  headline() {
    const C = this.chase, v = Player.vehicle, w = this.where();
    if (C.result === 'escaped') return 'The suspect gets away';
    if (C.result === 'custody') return `Suspect in custody in ${w}`;
    if (C.result === 'down') return `The chase ends in ${w}`;
    if (C.lost) return `Suspect goes inside in ${w}`;
    if (!v) return `Manhunt in ${w}`;
    if (v.t.boat) return `Police chase on the bay`;
    if (v.t.air) return `Stolen aircraft over ${w}`;
    return `Police chase in ${w}`;
  },
  ticker() {
    const C = this.chase, v = Player.vehicle, out = [];
    if (v && v.t && v.t.name) out.push(v.t.boat ? `The suspect is in a ${v.t.name.toLowerCase()}` : v.t.air ? `The suspect is flying a ${v.t.name}` : `The suspect is driving a ${v.color ? colName(v.color) + ' ' : ''}${v.t.name}`);
    else out.push('The suspect is on foot');
    out.push(`${C.units} police unit${C.units === 1 ? '' : 's'} in pursuit`);
    if (C.top > 20) out.push(`Speeds topping ${Units.speed(C.top)} ${Units.speedLabel().toLowerCase()}`);
    if (Heli.list.length) out.push(`${Heli.list.length} police helicopter${Heli.list.length > 1 ? 's' : ''} overhead`);
    out.push(`Drivers: avoid ${this.where()}`);
    const m = Math.floor(C.t / 60), s = Math.floor(C.t % 60);
    out.push(`On air ${m}:${String(s).padStart(2, '0')}`);
    return out.join('     •     ');
  },
  ui(dt) {
    const show = this.live && !!this.chase && Game.state === 'play';
    if (!this.el) { if (!show) return; this.build(); }
    this.el.style.display = show ? 'block' : 'none';
    if (!show) return;
    const C = this.chase;
    this.el.style.opacity = C.result ? String(clamp((NEWS.outFor - C.outT) / 0.6, 0, 1)) : '1';
    const hd = this.headline(); if (this.hd.textContent !== hd) this.hd.textContent = hd;
    const bk = C.result ? 'UPDATE' : 'BREAKING NEWS'; if (this.bk.textContent !== bk) this.bk.textContent = bk;
    this.dot.style.opacity = (Game.time % 1) < 0.6 ? '1' : '0.25';
    // (the ticker runs right to left; a fresh line each time round)
    const W = this.el.clientWidth || 300;
    this.tx -= dt * 55;
    if (!this.tk.textContent || this.tx < -(this.tk.offsetWidth || 400)) { this.tk.textContent = this.ticker(); this.tx = W; }
    this.tk.style.transform = `translateX(${this.tx.toFixed(1)}px)`;
  },
};
