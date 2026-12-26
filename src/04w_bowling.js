// ============================================================
// Orbit Bowl's moving parts, drawn (04v draws the building; 10zm runs it): the pins (white with the two red stripes
// at the neck, lit up on the decks, glowing under the black lights), the balls (the house balls on the racks in
// their colours by weight, the ones in play, on the returns and in people's hands: marbled, glossy, three holes),
// the pinsetters' sweep bars and tables, the score monitors over the lanes, the consoles' screens, and the line you
// aim along. The lanes, the pins and the balls reflect the room itself (a stand-in for it captured once, its lights
// up or down for cosmic bowling), not the sky outside.
// Lane coordinates (10zl) are x across, y up, z down the lane; in the world z runs the other way (the pins are to
// the north), so a pin's rotation comes over mirrored: (-qx, -qy, qz, qw).
// ============================================================
const BowlGfx = {
  A: null, built: false, nRack: 96, nDyn: 64, monitors: [], sheets: [],
  _m: new THREE.Matrix4(), _p: new THREE.Vector3(), _q: new THREE.Quaternion(), _s: new THREE.Vector3(1, 1, 1), _c: new THREE.Color(),
  init(A) {
    this.A = A; this.built = true;
    this.makeEnvs();
    this.pins(); this.balls(); this.machines(); this.monitorsBuild(); this.consoles(); this.aimGuide();
    this.setEnv(false);
  },
  // ---------- the room as the lanes see it ----------
  makeEnv(cosmic) {
    const es = new THREE.Scene(), disp = [], A = this.A;
    const mat = (c, map) => { const m = new THREE.MeshBasicMaterial({ color: c, map: map || null, side: THREE.DoubleSide }); disp.push(m); return m; };
    // the room: dark walls and ceiling, the floor a little lighter (the camera at the middle of the lanes)
    const room = new THREE.Mesh(new THREE.BoxGeometry(24, 5, 42), mat(cosmic ? new THREE.Color(0.012, 0.008, 0.03) : new THREE.Color(0.05, 0.05, 0.06))); room.position.set(0, 1.8, -2); es.add(room); disp.push(room.geometry);
    // the masking units across the far end: the painted band, bright
    const mk = A.maskM && A.maskM.map;
    const band = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.9), mat(cosmic ? new THREE.Color(1.6, 1.4, 2.2) : new THREE.Color(2.3, 2.3, 2.3), mk)); band.position.set(0, 1.25, -11.2); es.add(band); disp.push(band.geometry);
    // the pin decks under it, lit up white, and the dark pits
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(22, 0.35), mat(cosmic ? new THREE.Color(0.6, 0.55, 1.4) : new THREE.Color(1.8, 1.75, 1.6))); deck.position.set(0, 0.1, -11.1); es.add(deck); disp.push(deck.geometry);
    // the lights in the ceiling: strips across (or the black lights' purple tubes)
    for (const z of [-7, -1, 5, 9.5]) {
      const st = new THREE.Mesh(new THREE.PlaneGeometry(22, 0.25), mat(cosmic ? new THREE.Color(0.9, 0.3, 2.4) : new THREE.Color(5, 5, 5.2)));
      st.rotation.x = Math.PI / 2; st.position.set(0, 4.2, z); es.add(st); disp.push(st.geometry);
    }
    // the concourse behind: warm light, the colour of the carpet and the settees
    const back = new THREE.Mesh(new THREE.PlaneGeometry(22, 3), mat(cosmic ? new THREE.Color(0.5, 0.15, 0.9) : new THREE.Color(0.9, 0.62, 0.4))); back.position.set(0, 1.4, 18.5); back.rotation.y = Math.PI; es.add(back); disp.push(back.geometry);
    // the mural down the east side, the bar's glow to the west
    const mu = new THREE.Mesh(new THREE.PlaneGeometry(30, 3.2), mat(cosmic ? new THREE.Color(0.7, 0.5, 1.3) : new THREE.Color(0.45, 0.4, 0.75), A.mural && A.mural.map)); mu.position.set(11.8, 2.6, -2); mu.rotation.y = -Math.PI / 2; es.add(mu); disp.push(mu.geometry);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.5), mat(cosmic ? new THREE.Color(0.9, 0.2, 0.6) : new THREE.Color(0.8, 0.5, 0.3))); bar.position.set(-11.8, 2, 2); bar.rotation.y = Math.PI / 2; es.add(bar); disp.push(bar.geometry);
    const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
    const cam = new THREE.CubeCamera(0.1, 80, rt); cam.position.set(0, 0.6, 0);
    cam.update(renderer, es);
    const out = World.pmrem.fromCubemap(rt.texture);
    rt.dispose(); for (const d of disp) d.dispose();
    return out.texture;
  },
  makeEnvs() {
    try { this.envN = this.makeEnv(false); this.envC = this.makeEnv(true); }
    catch (e) { this.envN = this.envC = World.envMap; }
  },
  setEnv(cosmic) {
    const e = cosmic ? this.envC : this.envN;
    if (this.envNow === e) return;
    this.envNow = e;
    for (const m of [this.A.laneMat, this.pinMat, this.ballMat]) if (m) { m.envMap = e; m.needsUpdate = m.needsUpdate || false; }
  },
  // ---------- pins ----------
  pins() {
    const U = this.A.U, pts = BW_PIN_PROFILE.map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(pts, 20);
    const m = this.pinMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.2, metalness: 0, envMapIntensity: 1.0 });
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m); sh.uniforms.uRoom = U.uRoom; sh.uniforms.uUV = U.uUV;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPY; varying vec3 vWPp;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPY = position.y;
        { vec4 wp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
          vWPp = (modelMatrix * wp).xyz; }`);
      sh.fragmentShader = '#define OWN_ENV\n' + sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRoom, uUV; varying float vPY; varying vec3 vWPp;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nbool stripe = (vPY > 0.2485 && vPY < 0.2595) || (vPY > 0.2705 && vPY < 0.2815);\nif (stripe) diffuseColor.rgb = vec3(0.72, 0.04, 0.08);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // (the pin decks are lit from the masking units overhead; out on the lane they're in the room's light)
        float deck = 1.0 - smoothstep(${(BW.mask.z - 0.3).toFixed(2)}, ${(BW.mask.z + 1.4).toFixed(2)}, vWPp.z);
        totalEmissiveRadiance += diffuseColor.rgb * (uRoom * (0.22 + 0.62 * deck) + uUV * (stripe ? 0.5 : 1.25) * vec3(0.75, 0.82, 1.0));`);
    };
    m.customProgramCacheKey = () => 'bw-pin';
    const n = BW.n * 10, mesh = this.pinMesh = new THREE.InstancedMesh(g, m, n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
    this.A.inside.add(mesh);
    const zero = this._m.makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) mesh.setMatrixAt(i, zero);
  },
  // a pin of lane i (k 0-9) from its body in the lane's frame (the body's position is its centre of mass)
  setPin(i, k, b, show) {
    const idx = i * 10 + k, M = this._m;
    if (!show) { M.makeScale(0, 0, 0); this.pinMesh.setMatrixAt(idx, M); return; }
    const R = b.R, c = BWP.comY, x = b.x - R[1] * c, y = b.y - R[4] * c, z = b.z - R[7] * c;
    this._p.set(bwLaneX(i) + x, BW.FY + y, BW.foul - z); this._q.set(-b.qx, -b.qy, b.qz, b.qw);
    M.compose(this._p, this._q, this._s); this.pinMesh.setMatrixAt(idx, M);
  },
  // a pin hanging from a table, or set upright somewhere (lane coordinates of its base)
  setPinAt(i, k, x, y, z, show = true) {
    const idx = i * 10 + k, M = this._m;
    if (!show) M.makeScale(0, 0, 0); else M.makeTranslation(bwLaneX(i) + x, BW.FY + y, BW.foul - z);
    this.pinMesh.setMatrixAt(idx, M);
  },
  // ---------- balls ----------
  balls() {
    const U = this.A.U, g = new THREE.SphereGeometry(BWP.ballR, 28, 18), n = this.nRack + this.nDyn;
    const c1 = new Float32Array(n * 3), c2 = new Float32Array(n * 3), sd = new Float32Array(n);
    g.setAttribute('aC1', new THREE.InstancedBufferAttribute(c1, 3)); g.setAttribute('aC2', new THREE.InstancedBufferAttribute(c2, 3)); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(sd, 1));
    this.ballC1 = g.attributes.aC1; this.ballC2 = g.attributes.aC2; this.ballSeed = g.attributes.aSeed;
    const m = this.ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0.05, envMapIntensity: 1.1 });
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m); sh.uniforms.uRoom = U.uRoom; sh.uniforms.uUV = U.uUV;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC1, aC2; attribute float aSeed; varying vec3 vC1, vC2, vOP; varying float vSeed;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC1 = aC1; vC2 = aC2; vSeed = aSeed; vOP = position / 0.1085;');
      sh.fragmentShader = '#define OWN_ENV\n' + sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uRoom, uUV; varying vec3 vC1, vC2, vOP; varying float vSeed;
        float bh3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float bn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(bh3(i), bh3(i + vec3(1, 0, 0)), f.x), mix(bh3(i + vec3(0, 1, 0)), bh3(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(bh3(i + vec3(0, 0, 1)), bh3(i + vec3(1, 0, 1)), f.x), mix(bh3(i + vec3(0, 1, 1)), bh3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
        float bwHole;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 p = normalize(vOP);
          // the marbling: two colours swirled through each other
          vec3 q = p * 2.4 + vSeed * 7.0;
          float w = bn3(q + vec3(bn3(q * 1.7), bn3(q * 1.7 + 3.1), bn3(q * 1.7 + 6.3)) * 2.2);
          vec3 c = mix(vC1, vC2, smoothstep(0.42, 0.62, w));
          c = mix(c, vC1 * 0.7, smoothstep(0.7, 0.85, bn3(q * 3.0 + 9.0)) * 0.5);
          // the three holes: the thumb and two fingers
          vec3 th = normalize(vec3(0.0, 0.55, 0.835)), f1 = normalize(vec3(-0.17, 0.83, -0.53)), f2 = normalize(vec3(0.17, 0.83, -0.53));
          float h = max(max(smoothstep(0.988, 0.992, dot(p, th)), smoothstep(0.991, 0.9945, dot(p, f1))), smoothstep(0.991, 0.9945, dot(p, f2)));
          bwHole = h;
          diffuseColor.rgb = mix(c, vec3(0.012), h);
        }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, bwHole);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * (uRoom * 0.3 + uUV * 0.8 * (1.0 - bwHole));`);
    };
    m.customProgramCacheKey = () => 'bw-ball';
    const mesh = this.ballMesh = new THREE.InstancedMesh(g, m, n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
    this.A.inside.add(mesh);
    // the house balls on the racks: by weight along each rack, 8 lb to 16 lb, two tiers
    const S = BW, Rn = mulberry32(77), rz = (S.racks.z0 + S.racks.z1) / 2, M = this._m;
    let k = 0;
    for (let r = 0; r < S.n / 2; r++) {
      const ra = S.gaps[r] + 0.75;
      for (const ty of [0.45, 0.89]) for (let j = 0; j < 8; j++) {
        const lb = clamp(8 + Math.round(j * 8 / 7 + (Rn() - 0.5) * 1.2), 8, 16), col = BW_BALL_COLS[lb];
        this.setBallCols(k, col[0], col[1], Rn());
        this._q.setFromEuler(new THREE.Euler(Rn() * 6, Rn() * 6, Rn() * 6));
        this._p.set(ra + 0.12 + j * 0.235, S.FY + ty + 0.083, rz); M.compose(this._p, this._q, this._s); mesh.setMatrixAt(k, M);
        k++;
      }
    }
    for (; k < n; k++) { M.makeScale(0, 0, 0); mesh.setMatrixAt(k, M); }
    this.ballC1.needsUpdate = this.ballC2.needsUpdate = this.ballSeed.needsUpdate = true;
  },
  setBallCols(k, a, b, seed) {
    const C = this._c;
    C.set(a); this.ballC1.setXYZ(k, C.r, C.g, C.b); C.set(b); this.ballC2.setXYZ(k, C.r, C.g, C.b); this.ballSeed.setX(k, seed);
  },
  // the balls in play (rolling, on the returns, in hands) from the game's list: { x, y, z (world), q, c1, c2, seed, show }
  syncBalls(list) {
    const mesh = this.ballMesh, M = this._m, base = this.nRack;
    let colors = false;
    for (let j = 0; j < this.nDyn; j++) {
      const b = list[j], idx = base + j;
      if (!b || !b.show) { M.makeScale(0, 0, 0); mesh.setMatrixAt(idx, M); continue; }
      if (b._gfx !== idx || b._cv !== b.c1) { this.setBallCols(idx, b.c1, b.c2, b.seed || 0); b._gfx = idx; b._cv = b.c1; colors = true; }
      this._p.set(b.x, b.y, b.z); this._q.set(b.qx || 0, b.qy || 0, b.qz || 0, b.qw === undefined ? 1 : b.qw);
      M.compose(this._p, this._q, this._s); mesh.setMatrixAt(idx, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (colors) { this.ballC1.needsUpdate = this.ballC2.needsUpdate = this.ballSeed.needsUpdate = true; }
  },
  // ---------- the pinsetters: a sweep bar across each lane, and the table that lifts and sets the pins ----------
  machines() {
    const mat = this.A.roomMat('Mach', {}, 0.6);
    const sb = new PBRBuilder(), dark = C(0x24262a), stripe = C(0xe8742a);
    sb.box(-0.79, 0.79, 0, 0.13, -0.025, 0.025, dark, [0.5, 0.4]); sb.box(-0.79, 0.79, 0.05, 0.08, 0.026, 0.03, stripe, [0.5, 0]);
    for (const s of [-1, 1]) sb.box(s * 0.79 - 0.02, s * 0.79 + 0.02, 0, 0.5, -0.03, 0.03, dark, [0.5, 0.4]);
    this.sweepMesh = new THREE.InstancedMesh(sb.build(), mat, BW.n);
    const tb = new PBRBuilder();
    tb.box(-0.6, 0.6, 0, 0.06, -0.62, 0.62, C(0x3a3e44), [0.5, 0.5], true);
    for (const [x, z] of PIN_SPOTS) tb.cyl(x, z - 18.684, 0.05, 0.05, -0.02, 0.0, C(0x18191c), [0.6, 0.3], 8);
    this.tableMesh = new THREE.InstancedMesh(tb.build(), mat, BW.n);
    for (const m of [this.sweepMesh, this.tableMesh]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; this.A.inside.add(m); }
    for (let i = 0; i < BW.n; i++) { this.setSweep(i, 17.35, 0.98); this.setTable(i, 1.05); }
  },
  // the sweep at z down lane i, its foot y above the lane; the table's underside y above the lane (over the pins)
  setSweep(i, z, y) { this._m.makeTranslation(bwLaneX(i), BW.FY + y, BW.foul - z); this.sweepMesh.setMatrixAt(i, this._m); this.sweepMesh.instanceMatrix.needsUpdate = true; },
  setTable(i, y) { this._m.makeTranslation(bwLaneX(i), BW.FY + y, BW.foul - 18.684); this.tableMesh.setMatrixAt(i, this._m); this.tableMesh.instanceMatrix.needsUpdate = true; },
  // ---------- the monitors: a screen over each lane with its scores ----------
  monitorsBuild() {
    const FY = BW.FY;
    for (let i = 0; i < BW.n; i++) {
      const [c, g] = this.A.canvas(1024, 512), tex = this.A.tex(c);
      const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: true });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.64), m);
      q.position.set(bwLaneX(i), FY + 3.07, 678.38 + 0.045); q.matrixAutoUpdate = false; q.updateMatrix();
      this.A.inside.add(q);
      this.monitors.push({ c, g, tex, mesh: q, key: '' });
      this.drawMonitor(i, null);
    }
  },
  // sheet: { bowlers: [{ name, marks: [[..] x10], totals: [x10], total, active }], frame, flash, sub }
  drawMonitor(i, sh) {
    const M = this.monitors[i]; if (!M) return;
    const key = JSON.stringify(sh);
    if (key === M.key) return; M.key = key;
    const g = M.g, W = 1024, H = 512;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#101a4a'); bg.addColorStop(1, '#070a20');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // the header: the lane's number, the name
    g.fillStyle = '#16a59c'; g.fillRect(0, 0, W, 64);
    g.font = `400 40px ${BW_FONT}`; g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('LANE ' + (i + 1), 22, 34);
    g.font = `400 38px ${BW_SCRIPT}`; g.textAlign = 'right'; g.fillStyle = '#ffd23a'; g.fillText('Orbit Bowl', W - 24, 30);
    if (!sh || !sh.bowlers || !sh.bowlers.length) {
      g.textAlign = 'center'; g.font = `400 64px ${BW_FONT}`; g.fillStyle = '#2af0e0'; g.fillText(sh && sh.idle ? sh.idle : 'OPEN', W / 2, 250);
      g.font = `700 34px ${BW_COND}`; g.fillStyle = '#c8d0f0'; g.fillText('Ask at the desk for a lane', W / 2, 330);
      M.tex.needsUpdate = true; return;
    }
    // the sheet: a row a bowler, ten frames and the total
    const n = sh.bowlers.length, top = 82, rowH = Math.min(84, (H - top - 18) / n), x0 = 196, fw = 70, tw = W - x0 - fw * 10 - 18;
    sh.bowlers.forEach((b, r) => {
      const y = top + r * rowH;
      g.fillStyle = b.active ? 'rgba(255,210,58,0.18)' : 'rgba(255,255,255,0.05)'; g.fillRect(12, y, W - 24, rowH - 6);
      g.textAlign = 'left'; g.font = `700 ${Math.round(rowH * 0.42)}px ${BW_COND}`; g.fillStyle = b.active ? '#ffd23a' : '#f4f2ea';
      g.fillText(b.name.slice(0, 10), 24, y + rowH * 0.44);
      for (let f = 0; f < 10; f++) {
        const fx = x0 + f * fw, mk = b.marks[f] || [], last = f === 9, bw = last ? fw / 3 : fw / 2;
        g.strokeStyle = 'rgba(200,210,255,0.35)'; g.lineWidth = 2; g.strokeRect(fx, y + 2, fw, rowH - 10);
        for (let k = 0; k < (last ? 3 : 2); k++) {
          const bx = fx + fw - (last ? 3 - k : 2 - k) * bw, m = mk[k];
          if (k > 0 || last) { g.strokeRect(bx, y + 2, bw, rowH * 0.42); }
          if (m === undefined || m === null) continue;
          g.textAlign = 'center'; g.font = `700 ${Math.round(rowH * 0.34)}px ${BW_COND}`;
          g.fillStyle = m === 'X' ? '#ff3ea5' : m === '/' ? '#2af0e0' : typeof m === 'string' && m[0] === 's' ? '#ff7a2a' : '#f4f2ea';
          const txt = typeof m === 'string' && m[0] === 's' ? m.slice(1) : String(m);
          g.fillText(txt, bx + bw / 2, y + 2 + rowH * 0.22);
          if (typeof m === 'string' && m[0] === 's') { g.strokeStyle = '#ff7a2a'; g.beginPath(); g.arc(bx + bw / 2, y + 2 + rowH * 0.22, rowH * 0.18, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(200,210,255,0.35)'; }
        }
        const t = b.totals[f];
        if (t !== undefined && t !== null) { g.textAlign = 'center'; g.font = `700 ${Math.round(rowH * 0.36)}px ${BW_COND}`; g.fillStyle = '#ffffff'; g.fillText(String(t), fx + fw / 2, y + rowH * 0.7); }
      }
      g.textAlign = 'center'; g.font = `400 ${Math.round(rowH * 0.5)}px ${BW_FONT}`; g.fillStyle = '#ffd23a';
      g.fillText(String(b.total || 0), x0 + fw * 10 + tw / 2 + 4, y + rowH * 0.46);
    });
    // a strike, a spare, a split: across the screen for a moment
    if (sh.flash) {
      g.fillStyle = 'rgba(5,6,20,0.72)'; g.fillRect(0, 64, W, H - 64);
      const col = { STRIKE: '#ff3ea5', SPARE: '#2af0e0', SPLIT: '#ff7a2a', GUTTER: '#c8d0f0', TURKEY: '#ffd23a' }[sh.flash.split(' ')[0].replace('!', '')] || '#ffd23a';
      g.textAlign = 'center'; g.font = `400 120px ${BW_FONT}`; g.lineWidth = 10; g.strokeStyle = '#05061a'; g.strokeText(sh.flash, W / 2, 280); g.fillStyle = col; g.fillText(sh.flash, W / 2, 280);
      if (sh.sub) { g.font = `700 40px ${BW_COND}`; g.fillStyle = '#ffffff'; g.fillText(sh.sub, W / 2, 380); }
    }
    M.tex.needsUpdate = true;
  },
  // the consoles' little screens at the settees (lit)
  consoles() {
    const [c, g] = this.A.canvas(256, 160);
    const bg = g.createLinearGradient(0, 0, 0, 160); bg.addColorStop(0, '#1a3a8a'); bg.addColorStop(1, '#0a1440'); g.fillStyle = bg; g.fillRect(0, 0, 256, 160);
    g.font = `400 34px ${BW_SCRIPT}`; g.fillStyle = '#ffd23a'; g.textAlign = 'center'; g.fillText('Orbit Bowl', 128, 58);
    g.font = `700 26px ${BW_COND}`; g.fillStyle = '#ffffff'; g.fillText('ENTER BOWLERS', 128, 110);
    g.fillStyle = '#2af0e0'; for (let k = 0; k < 4; k++) g.fillRect(40 + k * 48, 128, 36, 14);
    const tex = this.A.tex(c), mat = new THREE.MeshBasicMaterial({ map: tex });
    const B = new PBRBuilder(), w = C(0xffffff), FY = BW.FY;
    for (const P of BW.pairs) {
      const x = P.x, z = BW.console, y0 = FY + 0.84, y1 = FY + 1.06;
      B.quad([x - 0.19, y0, z + 0.06], [x + 0.19, y0, z + 0.06], [x + 0.19, y1, z - 0.1], [x - 0.19, y1, z - 0.1], w, [0.5, 0], [0, 0], [1, 0], [1, 1], [0, 1]);
    }
    this.A.add(B, mat, false, this.A.inside);
  },
  // ---------- aiming: a line on the lane from where you'll let go through the arrow you're aiming at ----------
  aimGuide() {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5);
    const m = new THREE.MeshBasicMaterial({ color: 0x2af0e0, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending });
    this.aim = new THREE.Mesh(g, m); this.aim.visible = false; this.aim.renderOrder = 3; this.A.inside.add(this.aim);
    const tg = new THREE.RingGeometry(0.03, 0.05, 20).rotateX(-Math.PI / 2);
    this.aimMark = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.9, depthWrite: false })); this.aimMark.visible = false; this.aimMark.renderOrder = 3; this.A.inside.add(this.aimMark);
  },
  // from (x0, z0) to (x1, z1) in lane i's coordinates, or hidden
  showAim(i, x0, z0, x1, z1) {
    if (i < 0) { this.aim.visible = this.aimMark.visible = false; return; }
    const ax = bwLaneX(i) + x0, az = BW.foul - z0, bx = bwLaneX(i) + x1, bz = BW.foul - z1, len = Math.hypot(bx - ax, bz - az);
    this.aim.visible = true; this.aim.position.set(ax, BW.FY + 0.004, az); this.aim.rotation.set(0, Math.atan2(-(bx - ax), -(bz - az)), 0); this.aim.scale.set(0.018, 1, len);
    this.aimMark.visible = true; this.aimMark.position.set(bx, BW.FY + 0.005, bz);
  },
  update(dt) {
    if (!this.built) return;
    this.setEnv(this.A.U.uUV.value > 0.5);
    this.pinMesh.instanceMatrix.needsUpdate = true;
  },
};
