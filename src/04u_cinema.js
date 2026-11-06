// ============================================================
// The Meridian, drawn (02q_cinema.js has where everything is, 10zk_cinema.js runs the shows). Outside: a cream
// terracotta front in the style of the old movie palaces (fluted piers, a chevron frieze, a stepped crown with a
// sunburst over the tall middle window), a polished black base with the doors and the lit poster cases set into it,
// the marquee out over the terrazzo (the films and their times in black letters on lit boards, bulbs chasing round
// them, a soffit full of bulbs, the name in red neon on top), the blade sign up the north corner (MERIDIAN in
// lights, bulbs running up its edge), the box office out under the marquee. Inside: the lobby (a red and gold
// carpet, a coffered ceiling and a chandelier, the concession stand with its menu board and the popcorn glowing in
// its case), the corridors to the auditorium, and the auditorium itself: a blue ceiling full of stars, red seats in
// stadium rows, little lights up the aisle steps, the proscenium with its red curtains and the screen, the booth's
// windows at the back and the beam from them through the dark.
// ============================================================
const CN_FONT_DECO = '"Limelight", "Bungee", Impact, sans-serif';
const CN_FONT_MQ = '"Bungee", "Big Shoulders Display", Impact, sans-serif';
const CN_FONT_COND = '"Oswald", "Barlow Semi Condensed", Arial, sans-serif';
const CinemaArt = {
  // the lobby's lights, the house lights in the auditorium, the bulbs' chase, the signs (brighter at night), the
  // floodlights up the front, the stars, the step lights, the screen's light (its colour on the room)
  uLobby: { value: 0.55 }, uHouse: { value: 0.55 }, uChase: { value: 0 }, uSign: { value: 0.4 }, uWash: { value: 0 }, uStar: { value: 0.5 }, uStep: { value: 0.4 },
  built: false, doors: [], signMats: [], neonMats: [], houseWant: 0.55, curtainOpen: 0, curtainWant: 0, beamK: 0,
  add(B, mat, shadow, parent = scene) { const m = new THREE.Mesh(B.build(), mat); m.castShadow = !!shadow && parent === scene; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); parent.add(m); return m; },
  init() {
    if (!CN.seats.length || this.built) return;
    this.built = true;
    this.inside = new THREE.Group(); scene.add(this.inside);
    this.mats();
    this.facade(); this.marquee(); this.blade(); this.boxOffice(); this.forecourt(); this.sides();
    this.lobby(); this.concession(); this.corridors(); this.auditorium(); this.seats(); this.proscenium(); this.booth();
  },
  // ---------- materials ----------
  glow(key, o, U) { return MarketGfx.glowMat('cn' + key, o || {}, U || this.uLobby); },
  tex(c, rep) { const t = MarketGfx.tex(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / rep[0], 1 / rep[1]); } return t; },
  basic(map, o = {}) { const m = new THREE.MeshBasicMaterial(Object.assign({ map, toneMapped: true }, o)); return m; },
  mats() {
    const T = Tex;
    this.ext = pbrMaterial({ key: 'cnExt', lampLit: true });
    // the front: terracotta, washed by the floodlights on the marquee's top at night (and under the marquee, its bulbs)
    this.terra = pbrMaterial(Object.assign({ key: 'cnTerra', lampLit: true }, T.stucco_c ? { map: T.stucco_c, normalMap: T.stucco_n, ns: 0.35 } : {}));
    { const base = this.terra.onBeforeCompile, U = this.uWash;
      this.terra.onBeforeCompile = sh => { base(sh); sh.uniforms.uWash = U;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPw;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWPw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWash; varying vec3 vWPw;')
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float wFront = smoothstep(778.8, 779.9, vWPw.x);
          float wUp = smoothstep(6.6, 7.6, vWPw.y) * (1.0 - 0.6 * smoothstep(7.6, 15.5, vWPw.y));
          float wDn = (1.0 - smoothstep(4.0, 4.75, vWPw.y)) * 0.55;
          totalEmissiveRadiance += diffuseColor.rgb * uWash * wFront * (wUp * 0.9 + wDn) * vec3(1.0, 0.86, 0.66);`); };
      this.terra.customProgramCacheKey = () => 'pbr-cnTerra-w'; }
    this.brick = pbrMaterial(Object.assign({ key: 'cnBrick', lampLit: true }, T.brick_c ? { map: (() => { const t = T.brick_c.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 1.72, 1 / 1.075); t.needsUpdate = true; return t; })(), normalMap: (() => { const t = T.brick_n.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 1.72, 1 / 1.075); t.needsUpdate = true; return t; })(), ns: 0.8 } : {}));
    this.roof = pbrMaterial(Object.assign({ key: 'cnRoof' }, T.gravel_c ? { map: T.gravel_c, normalMap: T.gravel_n, ns: 0.8 } : {}));
    this.orn = this.ornAtlas(); this.post = this.postersAtlas(); this.mq = this.boardsAtlas(); this.sg = this.signsAtlas();
    this.ornMat = pbrMaterial({ key: 'cnOrn', lampLit: true, map: this.orn.tex });
    { const base = this.ornMat.onBeforeCompile, U = this.uWash;
      this.ornMat.onBeforeCompile = sh => { base(sh); sh.uniforms.uWash = U;
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWash;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uWash * 0.55 * vec3(1.0, 0.86, 0.66);'); };
      this.ornMat.customProgramCacheKey = () => 'pbr-cnOrn-w'; }
    // inside: the lobby's surfaces (lit by its lights), the auditorium's (by the house lights)
    this.lob = this.glow('Lob', {}, this.uLobby);
    this.lobCarpet = this.glow('LobC', { map: this.carpetTex() }, this.uLobby);
    this.lobOrn = this.glow('LobO', { map: this.orn.tex }, this.uLobby);
    this.aud = this.glow('Aud', {}, this.uHouse);
    this.audCarpet = this.glow('AudC', { map: this.audCarpetTex() }, this.uHouse);
    this.audOrn = this.glow('AudO', { map: this.orn.tex }, this.uHouse);
    this.seatMat = this.glow('Seat', {}, this.uHouse);
    // lights: bulbs that chase (or burn steady), plain glowing things, glowing things that dim with the house lights
    this.bulbs = this.bulbMat();
    this.glowB = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.houseB = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.stepB = new THREE.MeshBasicMaterial({ vertexColors: true });
    // the signs: the boards on the marquee, the posters, the lettering (lit from behind: brighter at night)
    this.boardMat = this.basic(this.mq.tex); this.signMats.push(this.boardMat);
    this.postMat = this.basic(this.post.tex); this.signMats.push(this.postMat);
    this.sgMat = this.basic(this.sg.tex, { transparent: true, alphaTest: 0.02 }); this.signMats.push(this.sgMat);
    this.sgLob = this.basic(this.sg.tex, { transparent: true, alphaTest: 0.02 });
    this.neon = this.basic(this.mq.tex, { transparent: true, depthWrite: false, alphaTest: 0.02 }); this.neonMats.push(this.neon);
    this.bladeMat = this.basic(this.bladeTex()); this.neonMats.push(this.bladeMat);
    this.glass = new THREE.MeshStandardMaterial({ color: 0x9ab0ba, metalness: 0.85, roughness: 0.05, transparent: true, opacity: 0.2, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide });
    this.darkGlass = new THREE.MeshStandardMaterial({ color: 0x20262a, metalness: 0.7, roughness: 0.08, envMapIntensity: 1.3 });
    // the stars overhead: the deep blue lit by the house lights, the stars burning on in the dark (and twinkling)
    this.starMat = new THREE.MeshBasicMaterial({ map: this.starTex() });
    { const U = this.uHouse, S = this.uStar;
      this.starMat.onBeforeCompile = sh => { Atmos.inject(sh, this.starMat); sh.uniforms.uHouse = U; sh.uniforms.uStar = S; sh.uniforms.uT = Atmos.U.uTime;
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHouse, uStar, uT;')
          .replace('#include <map_fragment>', `#include <map_fragment>
          vec3 sc = diffuseColor.rgb; float st = max(max(sc.r, sc.g), sc.b);
          vec2 cell = floor(vMapUv * 512.0);
          float tw = 0.65 + 0.35 * sin(uT * (1.3 + fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5) * 2.4) + cell.x * 1.7);
          diffuseColor.rgb = sc * (0.1 + 0.85 * uHouse) + max(sc - 0.3, 0.0) * 3.0 * uStar * tw;`); };
      this.starMat.customProgramCacheKey = () => 'cn-stars'; }
  },
  // bulbs: each one's phase along its run (the chase lights every third, moving on); a negative phase burns steady
  bulbMat() {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true }), U = this.uChase, S = this.uSign;
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m); sh.uniforms.uChase = U; sh.uniforms.uSign = S;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPh; varying float vPh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPh = aPh;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uChase, uSign; varying float vPh;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        float on = vPh < -0.5 ? 1.0 : step(fract((vPh - uChase) / 3.0), 0.34);
        diffuseColor.rgb *= mix(0.3, 1.0, on) * mix(0.7, 1.7, uSign) * (vPh < -0.5 ? 0.32 : 1.0);`);
    };
    m.customProgramCacheKey = () => 'cn-bulb';
    return m;
  },
  // a run of bulbs: little lumps of glass, each with its phase (k counts on along the run; steady = -1)
  bulbRun(L, pts, col, ph0 = 0, steady = false, r = 0.055) {
    pts.forEach((p, k) => {
      const ph = steady ? -1 : ph0 + k;
      const v = [[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]];
      const F = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
      for (const f of F) for (const i of f) { L.p.push(p[0] + v[i][0], p[1] + v[i][1], p[2] + v[i][2]); L.c.push(col.r, col.g, col.b); L.ph.push(ph); }
    });
  },
  bulbMesh(L, parent = scene) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(L.ph, 1));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.bulbs); m.matrixAutoUpdate = false; parent.add(m); return m;
  },
  // ---------- textures ----------
  canvas(w, h) { return MarketGfx.canvas(w, h); },
  noise(g, w, h, n, a, seed, dark = true) { const R = mulberry32(seed); for (let i = 0; i < n; i++) { const v = dark ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * R()})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } },
  // the lobby's carpet: deep red, a gold lattice, a fan at every crossing (the canvas covers 1.2 m)
  carpetTex() {
    const [c, g] = this.canvas(512, 512);
    g.fillStyle = '#6a0f16'; g.fillRect(0, 0, 512, 512);
    this.noise(g, 512, 512, 9000, 0.25, 3); this.noise(g, 512, 512, 3000, 0.08, 4, false);
    g.strokeStyle = '#c9973c'; g.lineWidth = 5;
    for (const [ax, ay, bx, by] of [[0, 256, 256, 0], [256, 0, 512, 256], [512, 256, 256, 512], [256, 512, 0, 256]]) { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
    g.strokeStyle = '#3e080c'; g.lineWidth = 2;
    for (const [ax, ay, bx, by] of [[0, 236, 236, 0], [276, 0, 512, 236], [512, 276, 276, 512], [236, 512, 0, 276]]) { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
    const fan = (x, y, rot) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#e0b45a' : '#a8742a'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 70 - k * 14, -Math.PI * 0.75, -Math.PI * 0.25); g.closePath(); g.fill(); }
      g.fillStyle = '#6a0f16'; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill();
      g.restore();
    };
    for (const [x, y, r] of [[256, 0, Math.PI], [256, 512, 0], [0, 256, Math.PI / 2], [512, 256, -Math.PI / 2]]) fan(x, y, r);
    g.fillStyle = '#d8a84a'; for (const [x, y] of [[256, 256], [128, 128], [384, 128], [128, 384], [384, 384]]) { g.beginPath(); g.arc(x, y, x === 256 ? 18 : 7, 0, TAU); g.fill(); }
    g.fillStyle = '#6a0f16'; g.beginPath(); g.arc(256, 256, 9, 0, TAU); g.fill();
    return this.tex(c, [1.2, 1.2]);
  },
  // the auditorium's: darker, a small dot (the canvas covers 0.8 m)
  audCarpetTex() {
    const [c, g] = this.canvas(256, 256);
    g.fillStyle = '#3a0a10'; g.fillRect(0, 0, 256, 256);
    this.noise(g, 256, 256, 5000, 0.3, 5);
    g.fillStyle = '#8a5a26';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 64 + (j % 2) * 32 + 16, y = j * 64 + 16; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
    return this.tex(c, [0.8, 0.8]);
  },
  // the sky overhead (the canvas covers the whole ceiling): deep blue, paler toward the edges, the stars, a few
  // wisps of cloud
  starTex() {
    const [c, g] = this.canvas(2048, 2048), R = mulberry32(77);
    const grd = g.createRadialGradient(1024, 1024, 200, 1024, 1024, 1500);
    grd.addColorStop(0, '#070f2a'); grd.addColorStop(0.7, '#0c1c44'); grd.addColorStop(1, '#1a3264');
    g.fillStyle = grd; g.fillRect(0, 0, 2048, 2048);
    for (let k = 0; k < 14; k++) { const x = R() * 2048, y = R() * 2048, r = 120 + R() * 260; const cg = g.createRadialGradient(x, y, 0, x, y, r); cg.addColorStop(0, 'rgba(70,90,140,0.13)'); cg.addColorStop(1, 'rgba(70,90,140,0)'); g.fillStyle = cg; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let k = 0; k < 2600; k++) {
      const x = R() * 2048, y = R() * 2048, b = Math.pow(R(), 3), s = 1 + b * 3.2, t = R();
      const col = t < 0.15 ? [255, 214, 170] : t < 0.3 ? [180, 210, 255] : [245, 245, 255];
      if (b > 0.4) { const sg = g.createRadialGradient(x, y, 0, x, y, s * 3); sg.addColorStop(0, `rgba(${col},${0.45 * b})`); sg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = sg; g.fillRect(x - s * 3, y - s * 3, s * 6, s * 6); }
      g.fillStyle = `rgba(${col},${0.55 + 0.45 * b})`; g.beginPath(); g.arc(x, y, s * 0.6, 0, TAU); g.fill();
    }
    const t = MarketGfx.tex(c); return t;
  },
  // the front's ornament (an atlas): the sunburst panels, the chevron frieze, the transom grilles, the big window's
  // leading, the gold frieze inside, the fan sconce
  ornAtlas() {
    const W = 2048, H = 1024, [c, g] = this.canvas(W, H), U = (x, y, w, h) => MarketGfx.uvRect(W, H, x + 2, y + 2, w - 4, h - 4), O = {};
    g.fillStyle = '#e6d8bc'; g.fillRect(0, 0, W, H);
    this.noise(g, W, H, 30000, 0.06, 8);
    // a relief: a light edge up and left, a shadow down and right
    const relief = (path, fill, lw = 6) => { g.save(); g.lineWidth = lw; g.strokeStyle = 'rgba(255,250,236,0.85)'; g.translate(-2, -2); path(); g.stroke(); g.translate(4, 4); g.strokeStyle = 'rgba(96,78,52,0.75)'; path(); g.stroke(); g.restore(); if (fill) { g.fillStyle = fill; path(); g.fill(); } };
    // the sunburst: rays fanning up from a half disc, stepped arches round it (512 x 512)
    { const x0 = 0, y0 = 0, cx = 256, cy = 470;
      g.fillStyle = '#ddcdb0'; g.fillRect(x0, y0, 512, 512);
      for (let a = 0; a < 3; a++) relief(() => { g.beginPath(); g.arc(cx, cy, 440 - a * 36, Math.PI, 0); }, null, 8);
      for (let k = 0; k <= 16; k++) { const an = Math.PI + k / 16 * Math.PI; relief(() => { g.beginPath(); g.moveTo(cx + Math.cos(an) * 80, cy + Math.sin(an) * 80); g.lineTo(cx + Math.cos(an) * 340, cy + Math.sin(an) * 340); }, null, 7); }
      relief(() => { g.beginPath(); g.arc(cx, cy, 80, Math.PI, 0); g.closePath(); }, '#e9dcc2', 8);
      relief(() => { g.beginPath(); g.rect(14, 14, 484, 484); }, null, 10);
      O.sun = U(x0, y0, 512, 512); }
    // the chevron frieze (1024 x 128)
    { const x0 = 512, y0 = 0;
      g.fillStyle = '#d8c8a8'; g.fillRect(x0, y0, 1024, 128);
      for (let k = 0; k < 16; k++) { const x = x0 + k * 64; relief(() => { g.beginPath(); g.moveTo(x, y0 + 100); g.lineTo(x + 32, y0 + 28); g.lineTo(x + 64, y0 + 100); }, null, 9); }
      relief(() => { g.beginPath(); g.moveTo(x0, y0 + 10); g.lineTo(x0 + 1024, y0 + 10); g.moveTo(x0, y0 + 118); g.lineTo(x0 + 1024, y0 + 118); }, null, 6);
      O.frieze = U(x0, y0, 1024, 128); }
    // the transom grille over the doors: gold rays on dark glass, lit from inside (512 x 256)
    { const x0 = 512, y0 = 128;
      g.save(); g.beginPath(); g.rect(x0, y0, 512, 256); g.clip();
      g.fillStyle = '#1c1a18'; g.fillRect(x0, y0, 512, 256);
      const gr = g.createRadialGradient(x0 + 256, y0 + 256, 10, x0 + 256, y0 + 256, 300); gr.addColorStop(0, 'rgba(255,214,150,0.55)'); gr.addColorStop(1, 'rgba(255,190,120,0.12)'); g.fillStyle = gr; g.fillRect(x0, y0, 512, 256);
      g.strokeStyle = '#d4a64c'; g.lineWidth = 7;
      for (let k = 0; k <= 12; k++) { const an = Math.PI + k / 12 * Math.PI; g.beginPath(); g.moveTo(x0 + 256 + Math.cos(an) * 40, y0 + 256 + Math.sin(an) * 40); g.lineTo(x0 + 256 + Math.cos(an) * 600, y0 + 256 + Math.sin(an) * 600); g.stroke(); }
      for (const r of [40, 120, 200]) { g.beginPath(); g.arc(x0 + 256, y0 + 256, r, Math.PI, 0); g.stroke(); }
      g.lineWidth = 12; g.strokeRect(x0 + 6, y0 + 6, 500, 244);
      g.restore();
      O.transom = U(x0, y0, 512, 256); }
    // the tall window's leading: dark glass in gold, a stepped deco head (256 x 512)
    { const x0 = 1024, y0 = 128;
      g.fillStyle = '#16191c'; g.fillRect(x0, y0, 256, 512);
      const gr = g.createLinearGradient(0, y0, 0, y0 + 512); gr.addColorStop(0, 'rgba(255,200,130,0.35)'); gr.addColorStop(1, 'rgba(255,200,130,0.08)'); g.fillStyle = gr; g.fillRect(x0, y0, 256, 512);
      g.strokeStyle = '#c99a44'; g.lineWidth = 6;
      for (const x of [64, 128, 192]) { g.beginPath(); g.moveTo(x0 + x, y0 + 60); g.lineTo(x0 + x, y0 + 512); g.stroke(); }
      for (let y = 140; y < 512; y += 74) { g.beginPath(); g.moveTo(x0, y0 + y); g.lineTo(x0 + 256, y0 + y); g.stroke(); }
      g.beginPath(); g.moveTo(x0, y0 + 60); g.lineTo(x0 + 64, y0 + 60); g.lineTo(x0 + 64, y0 + 30); g.lineTo(x0 + 192, y0 + 30); g.lineTo(x0 + 192, y0 + 60); g.lineTo(x0 + 256, y0 + 60); g.stroke();
      for (let k = 0; k < 7; k++) { const an = Math.PI + (k + 0.5) / 7 * Math.PI; g.beginPath(); g.moveTo(x0 + 128, y0 + 140); g.lineTo(x0 + 128 + Math.cos(an) * 70, y0 + 140 + Math.sin(an) * 70); g.stroke(); }
      g.lineWidth = 10; g.strokeRect(x0 + 5, y0 + 5, 246, 502);
      O.win = U(x0, y0, 256, 512); }
    // the gold frieze inside (on red) and the dark wall panels' fabric (1024 x 96, 512 x 256)
    { const x0 = 0, y0 = 640;
      g.fillStyle = '#5a0e14'; g.fillRect(x0, y0, 1024, 96);
      g.strokeStyle = '#d4a64c'; g.lineWidth = 5;
      for (let k = 0; k < 16; k++) { const x = x0 + k * 64; g.beginPath(); g.moveTo(x, y0 + 80); g.lineTo(x + 32, y0 + 18); g.lineTo(x + 64, y0 + 80); g.stroke(); g.beginPath(); g.arc(x + 32, y0 + 64, 8, 0, TAU); g.stroke(); }
      g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0 + 6); g.lineTo(x0 + 1024, y0 + 6); g.moveTo(x0, y0 + 90); g.lineTo(x0 + 1024, y0 + 90); g.stroke();
      O.goldFrieze = U(x0, y0, 1024, 96); }
    // the red damask on the lobby's walls (512 x 256: a pattern in a slightly deeper red)
    { const x0 = 1024, y0 = 640;
      g.fillStyle = '#7a1820'; g.fillRect(x0, y0, 512, 256);
      g.fillStyle = '#651219';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const cx = x0 + i * 128 + 64, cy = y0 + j * 128 + 64; g.beginPath(); g.moveTo(cx, cy - 50); g.quadraticCurveTo(cx + 40, cy - 10, cx, cy + 50); g.quadraticCurveTo(cx - 40, cy - 10, cx, cy - 50); g.fill(); g.beginPath(); g.arc(cx, cy, 10, 0, TAU); g.fill(); }
      this.noise(g, 512, 256, 0, 0, 1);
      O.damask = U(x0, y0, 512, 256); }
    // a fan sconce's glass (128 x 128), a wall panel of acoustic fabric (256 x 256)
    { const x0 = 1536, y0 = 640;
      g.save(); g.beginPath(); g.rect(x0, y0, 128, 128); g.clip();
      const gr = g.createLinearGradient(0, y0 + 128, 0, y0); gr.addColorStop(0, '#ffd9a0'); gr.addColorStop(1, '#fff4e0'); g.fillStyle = gr; g.fillRect(x0, y0, 128, 128);
      g.strokeStyle = '#b8862e'; g.lineWidth = 4; for (let k = 0; k <= 6; k++) { const an = Math.PI + k / 6 * Math.PI; g.beginPath(); g.moveTo(x0 + 64, y0 + 128); g.lineTo(x0 + 64 + Math.cos(an) * 140, y0 + 128 + Math.sin(an) * 140); g.stroke(); }
      g.restore();
      O.sconce = U(x0, y0, 128, 128);
      g.fillStyle = '#2a1a20'; g.fillRect(x0 + 128, y0, 256, 256); this.noise(g, 256, 256, 0, 0, 1);
      const R = mulberry32(11); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${0.3 * R()})`; g.fillRect(x0 + 128 + R() * 256, y0 + R() * 256, 1, 2); }
      O.fabric = U(x0 + 128, y0, 256, 256); }
    O.tex = MarketGfx.tex(c);
    return O;
  },
  // the posters (eight, 384 x 576 each): the three films showing, three coming, two of the house's own
  postersAtlas() {
    const PW = 384, PH = 576, W = PW * 4, H = PH * 2, [c, g] = this.canvas(W, H), O = { list: [] };
    const T = (s, x, y, size, col, font, wt = 400, align = 'center', mw) => { g.fillStyle = col; g.font = `${wt} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y, mw); };
    const credits = (x, y, col) => { g.fillStyle = col; for (let k = 0; k < 5; k++) { const w = 300 - (k % 2) * 40; g.fillRect(x + (PW - w) / 2, y + k * 9, w, 3); } };
    const films = CN_FILMS.concat(CN_SOON);
    const draw = (k, x0, y0) => {
      const F = films[k] || null;
      g.save(); g.beginPath(); g.rect(x0, y0, PW, PH); g.clip();
      const cx = x0 + PW / 2;
      if (k === 0) { // NEON COAST: a synth sunset, palms, a car
        const gr = g.createLinearGradient(0, y0, 0, y0 + PH); gr.addColorStop(0, '#0a0620'); gr.addColorStop(0.55, '#5a0f5a'); gr.addColorStop(0.7, '#e0407a'); gr.addColorStop(1, '#1a0620'); g.fillStyle = gr; g.fillRect(x0, y0, PW, PH);
        const sy = y0 + 340; g.fillStyle = '#ffb04a'; g.beginPath(); g.arc(cx, sy, 95, Math.PI, 0); g.fill();
        g.fillStyle = '#5a0f5a'; for (let i = 0; i < 6; i++) g.fillRect(x0, sy - 10 - i * 14, PW, 3 + i * 0.6);
        g.fillStyle = '#12061a'; g.fillRect(x0, sy, PW, PH);
        g.strokeStyle = '#e040c0'; g.lineWidth = 2; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(cx, sy); g.lineTo(x0 - 400 + i * 120, y0 + PH); g.stroke(); } for (let i = 1; i < 8; i++) { const yy = sy + i * i * 4; g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 + PW, yy); g.stroke(); }
        g.fillStyle = '#05020a'; for (const [px, h] of [[x0 + 50, 230], [x0 + 330, 260]]) { g.fillRect(px - 4, sy - h, 8, h); for (let f = 0; f < 7; f++) { g.save(); g.translate(px, sy - h); g.rotate(-1.4 + f * 0.47); g.beginPath(); g.ellipse(40, 0, 44, 7, 0, 0, TAU); g.fill(); g.restore(); } }
        g.fillStyle = '#05020a'; g.beginPath(); g.moveTo(cx - 110, sy + 70); g.lineTo(cx - 80, sy + 40); g.lineTo(cx + 40, sy + 36); g.lineTo(cx + 90, sy + 55); g.lineTo(cx + 115, sy + 70); g.closePath(); g.fill();
        T('NEON', cx, y0 + 70, 84, '#ff5ac8', CN_FONT_MQ, 400); T('COAST', cx, y0 + 150, 84, '#5af0ff', CN_FONT_MQ, 400);
        T('The night is just getting started.', cx, y0 + 215, 20, '#ffd0f0', CN_FONT_COND, 600);
        credits(x0, y0 + 520, 'rgba(255,200,240,0.55)'); T('R', x0 + 30, y0 + 560, 18, '#ffffff', CN_FONT_COND, 700);
      } else if (k === 1) { // THE LONG TIDE: grey sea, a lighthouse, a figure on a pier
        const gr = g.createLinearGradient(0, y0, 0, y0 + PH); gr.addColorStop(0, '#8a98a4'); gr.addColorStop(0.55, '#c8ccc8'); gr.addColorStop(0.56, '#4a5a66'); gr.addColorStop(1, '#1c2830'); g.fillStyle = gr; g.fillRect(x0, y0, PW, PH);
        g.strokeStyle = 'rgba(220,226,230,0.35)'; g.lineWidth = 1.5; for (let i = 0; i < 26; i++) { const yy = y0 + 330 + i * 9; g.beginPath(); g.moveTo(x0, yy); for (let x = 0; x <= PW; x += 16) g.lineTo(x0 + x, yy + Math.sin(x * 0.05 + i) * 2); g.stroke(); }
        g.fillStyle = '#20262a'; g.fillRect(x0 + 270, y0 + 200, 20, 120); g.beginPath(); g.moveTo(x0 + 262, y0 + 200); g.lineTo(x0 + 280, y0 + 180); g.lineTo(x0 + 298, y0 + 200); g.fill();
        g.fillStyle = 'rgba(255,240,200,0.6)'; g.beginPath(); g.moveTo(x0 + 280, y0 + 192); g.lineTo(x0 + 40, y0 + 160); g.lineTo(x0 + 40, y0 + 200); g.fill();
        g.fillStyle = '#161a1c'; g.fillRect(x0, y0 + 400, 230, 10); for (let i = 0; i < 6; i++) g.fillRect(x0 + 10 + i * 40, y0 + 410, 6, 60);
        g.fillRect(x0 + 190, y0 + 350, 12, 50); g.beginPath(); g.arc(x0 + 196, y0 + 342, 9, 0, TAU); g.fill();
        T('THE LONG TIDE', cx, y0 + 80, 50, '#f4f4f0', 'Georgia, "Times New Roman", serif', 400, 'center', PW - 30);
        T('Some things always come back.', cx, y0 + 125, 19, '#2a3036', 'Georgia, serif', 400);
        credits(x0, y0 + 515, 'rgba(230,236,240,0.5)'); T('PG-13', x0 + 40, y0 + 560, 16, '#ffffff', CN_FONT_COND, 700);
      } else if (k === 2) { // SUNDAY AT THE PIER: a sunny yellow, a ferris wheel, two people
        const gr = g.createLinearGradient(0, y0, 0, y0 + PH); gr.addColorStop(0, '#ffd23a'); gr.addColorStop(1, '#ff8a3a'); g.fillStyle = gr; g.fillRect(x0, y0, PW, PH);
        g.strokeStyle = '#fff6e0'; g.lineWidth = 5; const wx = cx + 60, wy = y0 + 300; g.beginPath(); g.arc(wx, wy, 120, 0, TAU); g.stroke(); for (let s = 0; s < 12; s++) { const a = s / 12 * TAU; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + Math.cos(a) * 120, wy + Math.sin(a) * 120); g.stroke(); g.fillStyle = s % 2 ? '#e0402a' : '#2a8ad0'; g.fillRect(wx + Math.cos(a) * 120 - 9, wy + Math.sin(a) * 120, 18, 16); }
        g.beginPath(); g.moveTo(wx - 70, y0 + 470); g.lineTo(wx, wy); g.lineTo(wx + 70, y0 + 470); g.stroke();
        g.fillStyle = '#2a4a8a'; g.fillRect(x0, y0 + 470, PW, PH);
        g.fillStyle = '#3a1a0a'; for (const px of [cx - 120, cx - 80]) { g.fillRect(px - 8, y0 + 400, 16, 70); g.beginPath(); g.arc(px, y0 + 390, 12, 0, TAU); g.fill(); }
        T('Sunday', cx, y0 + 80, 64, '#ffffff', 'Pacifico, cursive', 400); T('AT THE PIER', cx, y0 + 145, 40, '#c8202a', CN_FONT_MQ, 400);
        T('One weekend. Two strangers. No plans.', cx, y0 + 192, 17, '#5a2a0a', CN_FONT_COND, 600);
        credits(x0, y0 + 515, 'rgba(255,255,255,0.65)'); T('PG', x0 + 30, y0 + 560, 16, '#ffffff', CN_FONT_COND, 700);
      } else if (k === 3) { // PALOMAR SKY: an observatory under the stars
        const gr = g.createLinearGradient(0, y0, 0, y0 + PH); gr.addColorStop(0, '#040818'); gr.addColorStop(0.75, '#1a2a5a'); gr.addColorStop(1, '#c86a3a'); g.fillStyle = gr; g.fillRect(x0, y0, PW, PH);
        const R = mulberry32(3); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; g.fillRect(x0 + R() * PW, y0 + R() * 380, 1.5, 1.5); }
        g.fillStyle = '#0a0c12'; g.beginPath(); g.moveTo(x0, y0 + 500); g.lineTo(x0 + 120, y0 + 440); g.lineTo(x0 + 250, y0 + 470); g.lineTo(x0 + PW, y0 + 430); g.lineTo(x0 + PW, y0 + PH); g.lineTo(x0, y0 + PH); g.fill();
        g.fillStyle = '#d8dce4'; g.beginPath(); g.arc(x0 + 250, y0 + 455, 40, Math.PI, 0); g.fill(); g.fillRect(x0 + 210, y0 + 455, 80, 22); g.fillStyle = '#0a0c12'; g.fillRect(x0 + 245, y0 + 415, 10, 40);
        T('PALOMAR', cx, y0 + 90, 62, '#e8ecf4', CN_FONT_COND, 700); T('SKY', cx, y0 + 160, 80, '#e8ecf4', CN_FONT_COND, 700); T('COMING SOON', cx, y0 + 545, 22, '#ffd8a0', CN_FONT_COND, 700);
      } else if (k === 4) { // THE GLASS ORCHARD
        const gr = g.createLinearGradient(0, y0, 0, y0 + PH); gr.addColorStop(0, '#dfe8c0'); gr.addColorStop(1, '#5a7a3a'); g.fillStyle = gr; g.fillRect(x0, y0, PW, PH);
        for (let i = 0; i < 5; i++) { const tx = x0 + 40 + i * 76, ty = y0 + 300 + (i % 2) * 30; g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(tx, ty, 46, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,60,30,0.6)'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#3a4a2a'; g.fillRect(tx - 3, ty + 40, 6, 110); }
        T('THE GLASS', cx, y0 + 90, 46, '#2a3a1a', 'Georgia, serif', 400); T('ORCHARD', cx, y0 + 145, 58, '#2a3a1a', 'Georgia, serif', 400); T('THIS SPRING', cx, y0 + 545, 22, '#f4f0d8', CN_FONT_COND, 700);
      } else if (k === 5) { // LAST TRAIN TO SOLANA
        const gr = g.createLinearGradient(0, y0, 0, y0 + PH); gr.addColorStop(0, '#2a0a0a'); gr.addColorStop(0.6, '#c83a1a'); gr.addColorStop(1, '#2a0a0a'); g.fillStyle = gr; g.fillRect(x0, y0, PW, PH);
        g.fillStyle = '#0c0606'; g.fillRect(x0, y0 + 400, PW, 8); g.fillRect(x0 + 30, y0 + 340, 300, 60); g.fillRect(x0 + 60, y0 + 310, 60, 30); g.beginPath(); g.arc(x0 + 330, y0 + 370, 30, -Math.PI / 2, Math.PI / 2); g.fill();
        g.fillStyle = '#ffd890'; for (let i = 0; i < 6; i++) g.fillRect(x0 + 140 + i * 30, y0 + 352, 16, 12);
        T('LAST TRAIN', cx, y0 + 90, 64, '#ffe8d0', '"Big Shoulders Display", Impact, sans-serif', 800); T('TO SOLANA', cx, y0 + 160, 64, '#ffe8d0', '"Big Shoulders Display", Impact, sans-serif', 800); T('COMING SOON', cx, y0 + 545, 22, '#ffd8a0', CN_FONT_COND, 700);
      } else if (k === 6) { // the house: the Meridian, restored
        g.fillStyle = '#1a1416'; g.fillRect(x0, y0, PW, PH);
        g.strokeStyle = '#c99a44'; g.lineWidth = 4; g.strokeRect(x0 + 16, y0 + 16, PW - 32, PH - 32); g.strokeRect(x0 + 26, y0 + 26, PW - 52, PH - 52);
        g.fillStyle = '#c99a44'; for (let k2 = 0; k2 <= 12; k2++) { const an = Math.PI + k2 / 12 * Math.PI; g.save(); g.translate(cx, y0 + 290); g.rotate(an + Math.PI / 2); g.fillRect(-2, -150, 4, 110); g.restore(); }
        T('THE', cx, y0 + 90, 30, '#e8d8b0', CN_FONT_DECO, 400); T('MERIDIAN', cx, y0 + 150, 58, '#f0c860', CN_FONT_DECO, 400, 'center', PW - 60);
        T('A MOVIE PALACE', cx, y0 + 340, 22, '#e8d8b0', CN_FONT_COND, 600); T('SINCE 1928', cx, y0 + 372, 22, '#e8d8b0', CN_FONT_COND, 600); T('LOVINGLY RESTORED', cx, y0 + 500, 18, '#c99a44', CN_FONT_COND, 600);
      } else { // the house: midnight movies
        g.fillStyle = '#0c0c14'; g.fillRect(x0, y0, PW, PH);
        g.fillStyle = '#f4f0e8'; g.beginPath(); g.arc(cx, y0 + 240, 110, 0, TAU); g.fill(); g.fillStyle = '#0c0c14'; g.beginPath(); g.arc(cx + 45, y0 + 215, 100, 0, TAU); g.fill();
        T('MIDNIGHT', cx, y0 + 410, 54, '#f4f0e8', CN_FONT_MQ, 400); T('MOVIES', cx, y0 + 470, 54, '#e04a4a', CN_FONT_MQ, 400); T('FRIDAYS AT THE MERIDIAN', cx, y0 + 530, 18, '#c8c4bc', CN_FONT_COND, 600);
      }
      g.restore();
      O.list.push(MarketGfx.uvRect(W, H, x0, y0, PW, PH));
    };
    for (let k = 0; k < 8; k++) draw(k, (k % 4) * PW, Math.floor(k / 4) * PH);
    O.tex = MarketGfx.tex(c);
    return O;
  },
  // the marquee: the front board, the two end boards, the name in neon for the top (one atlas, 4096 x 512)
  boardsAtlas() {
    const W = 4096, H = 512, [c, g] = this.canvas(W, H), U = (x, y, w, h) => MarketGfx.uvRect(W, H, x, y, w, h), O = {};
    g.clearRect(0, 0, W, H);
    // a board: lit white, the letters black in rows (each letter on its own little card: changeable letters)
    const board = (x0, y0, w, h, lines, kx = 1) => {
      const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, '#f6f0e0'); gr.addColorStop(0.5, '#efe6d0'); gr.addColorStop(1, '#f6f0e0'); g.fillStyle = gr; g.fillRect(x0, y0, w, h);
      g.fillStyle = 'rgba(0,0,0,0.06)'; for (let y = y0 + h / lines.length; y < y0 + h - 2; y += h / lines.length) g.fillRect(x0, y - 2, w, 3);
      lines.forEach((ln, i) => {
        const ly = y0 + (i + 0.5) * h / lines.length, size = Math.round(h / lines.length * 0.74);
        g.save(); g.translate(x0 + w / 2, ly); g.scale(kx, 1);
        g.font = `400 ${size}px ${CN_FONT_MQ}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const txt = ln.toUpperCase(), tw = g.measureText(txt).width, maxW = (w - 40) / kx, sc = Math.min(1, maxW / tw);
        g.scale(sc, 1);
        let x = -tw / 2;
        for (const ch of txt) { const cw = g.measureText(ch).width; if (ch !== ' ') { g.fillStyle = ch === '★' ? '#c81e2a' : '#16100c'; g.fillText(ch, x + cw / 2, 2); } x += cw; }
        g.restore();
      });
    };
    const S = CN_SCHED;
    board(0, 0, 4096, 268, S.board.map(r => r));
    O.front = U(0, 0, 4096, 268);
    board(0, 272, 1024, 236, ['NOW SHOWING', S.board[0].split('  ')[0], 'MATINEES DAILY'], 1);
    O.endN = U(0, 272, 1024, 236);
    board(1024, 272, 1024, 236, ['COMING SOON', CN_SOON[0].title, CN_SOON[2].title], 1);
    O.endS = U(1024, 272, 1024, 236);
    // the name in red neon: the tubes, their glow (on clear, for the topper over the marquee)
    { const x0 = 2048, y0 = 272, w = 2048, h = 236;
      g.save(); g.translate(x0 + w / 2, y0 + h / 2);
      g.font = `400 150px ${CN_FONT_DECO}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = 'rgba(255,40,50,0.9)'; g.shadowBlur = 40; g.fillStyle = '#ff3a44'; g.fillText('MERIDIAN', 0, 8, w - 80);
      g.shadowBlur = 12; g.fillStyle = '#ffd0d0'; g.lineWidth = 5; g.strokeStyle = '#ffe8e8'; g.strokeText('MERIDIAN', 0, 8, w - 80);
      g.restore();
      O.neon = U(x0, y0, w, h); }
    O.tex = MarketGfx.tex(c);
    return O;
  },
  // the blade sign's faces: MERIDIAN down a dark red panel, each letter in lights on a cream disc (256 x 1600)
  bladeTex() {
    const [c, g] = this.canvas(256, 1600);
    g.fillStyle = '#4a0a10'; g.fillRect(0, 0, 256, 1600);
    g.strokeStyle = '#d4a64c'; g.lineWidth = 10; g.strokeRect(10, 10, 236, 1580);
    const L = 'MERIDIAN';
    for (let k = 0; k < 8; k++) {
      const cy = 110 + k * 184;
      g.fillStyle = '#f4e8cc'; g.beginPath(); g.arc(128, cy, 84, 0, TAU); g.fill();
      g.strokeStyle = '#b8862e'; g.lineWidth = 6; g.stroke();
      g.font = `400 120px ${CN_FONT_DECO}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = 'rgba(255,60,60,0.8)'; g.shadowBlur = 18; g.fillStyle = '#d8202a'; g.fillText(L[k], 128, cy + 8);
      g.shadowBlur = 0;
      // the lamps in the letter's strokes (a dotted line of light down them)
      g.fillStyle = 'rgba(255,230,200,0.55)'; const R = mulberry32(k + 1); for (let i = 0; i < 40; i++) { const a = R() * TAU, r = R() * 46; g.fillRect(128 + Math.cos(a) * r, cy + Math.sin(a) * r, 2, 2); }
    }
    return MarketGfx.tex(c);
  },
  // the signs and the lettering inside and out (an atlas, 2048 x 1024): EXIT, the corridor signs, BOX OFFICE,
  // POPCORN, the menu board, REFRESHMENTS, the soda's logo, the sandwich board, the candy in its case
  signsAtlas() {
    const W = 2048, H = 1024, [c, g] = this.canvas(W, H), U = (x, y, w, h) => MarketGfx.uvRect(W, H, x, y, w, h), O = {};
    const T = (s, x, y, size, col, font, wt = 400, align = 'center', mw) => { g.fillStyle = col; g.font = `${wt} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y, mw); };
    g.clearRect(0, 0, W, H);
    // EXIT (256 x 96)
    g.fillStyle = '#0c1a10'; g.fillRect(0, 0, 256, 96); T('EXIT', 128, 52, 70, '#4aff7a', CN_FONT_COND, 700); O.exit = U(0, 0, 256, 96);
    // over the corridors: THEATRE, EXIT (512 x 96 each, gold on near black)
    g.fillStyle = '#16100c'; g.fillRect(256, 0, 512, 96); g.strokeStyle = '#c99a44'; g.lineWidth = 4; g.strokeRect(262, 6, 500, 84); T('THEATRE', 512, 52, 60, '#f0c860', CN_FONT_DECO, 400, 'center', 480); O.theatre = U(256, 0, 512, 96);
    g.fillStyle = '#16100c'; g.fillRect(768, 0, 512, 96); g.strokeRect(774, 6, 500, 84); T('EXIT', 1024, 52, 60, '#f0c860', CN_FONT_DECO, 400, 'center', 480); O.exitG = U(768, 0, 512, 96);
    // BOX OFFICE (512 x 96), POPCORN (512 x 128), TICKETS (256 x 96)
    g.fillStyle = '#16100c'; g.fillRect(1280, 0, 512, 96); g.strokeRect(1286, 6, 500, 84); T('BOX OFFICE', 1536, 52, 54, '#f0c860', CN_FONT_DECO, 400, 'center', 480); O.box = U(1280, 0, 512, 96);
    g.fillStyle = '#c81e2a'; g.fillRect(1792, 0, 256, 96); T('TICKETS', 1920, 50, 48, '#fff4d8', CN_FONT_MQ, 400, 'center', 236); O.tickets = U(1792, 0, 256, 96);
    g.fillStyle = '#c81e2a'; g.fillRect(0, 96, 512, 128); g.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) g.fillRect(i * 64, 96, 32, 128);
    g.fillStyle = 'rgba(200,30,42,0.82)'; g.fillRect(0, 128, 512, 64); T('POPCORN', 256, 162, 60, '#ffe24a', CN_FONT_MQ, 400, 'center', 480); O.popcorn = U(0, 96, 512, 128);
    // REFRESHMENTS (1024 x 128) in gold
    T('REFRESHMENTS', 1024, 162, 92, '#f0c860', CN_FONT_DECO, 400, 'center', 1000); O.refresh = U(512, 96, 1024, 128);
    // the soda's logo (256 x 128)
    { const x0 = 1536, y0 = 96; const gr = g.createLinearGradient(0, y0, 0, y0 + 128); gr.addColorStop(0, '#1a6ad8'); gr.addColorStop(1, '#0a2a6a'); g.fillStyle = gr; g.fillRect(x0, y0, 256, 128); T('FIZZ', x0 + 128, y0 + 62, 76, '#ffffff', CN_FONT_MQ, 400); g.strokeStyle = '#ff4a5a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0 + 30, y0 + 104); g.quadraticCurveTo(x0 + 128, y0 + 84, x0 + 226, y0 + 104); g.stroke(); O.fizz = U(x0, y0, 256, 128); }
    // the menu board (2048 x 384): three panels, the prices
    { const x0 = 0, y0 = 224, w = 2048, h = 384;
      g.fillStyle = '#0e0c0c'; g.fillRect(x0, y0, w, h);
      g.strokeStyle = '#c99a44'; g.lineWidth = 6; g.strokeRect(x0 + 6, y0 + 6, w - 12, h - 12);
      for (const x of [690, 1360]) { g.beginPath(); g.moveTo(x0 + x, y0 + 20); g.lineTo(x0 + x, y0 + h - 20); g.stroke(); }
      const cols = [
        ['POPCORN', [['Small', '6.50'], ['Medium', '7.75'], ['Large', '8.75'], ['Butter topping', 'free']]],
        ['DRINKS', [['Small', '5.25'], ['Medium', '5.75'], ['Large', '6.25'], ['Bottled water', '4.50']]],
        ['TREATS', [['Candy', '4.75'], ['Hot dog', '6.00'], ['Nachos', '6.50'], ['Combo: large popcorn + 2 drinks', '18.00']]],
      ];
      cols.forEach(([head, items], k) => {
        const cx = x0 + 30 + k * 670;
        T(head, cx + 320, y0 + 62, 64, '#f0c860', CN_FONT_DECO, 400, 'center', 600);
        items.forEach(([n, p], i) => { const yy = y0 + 140 + i * 58; T(n, cx + 20, yy, n.length > 20 ? 30 : 42, '#f4f0e8', CN_FONT_COND, 600, 'left', 470); T(p, cx + 620, yy, 44, '#ffe9a8', CN_FONT_COND, 700, 'right'); });
      });
      // (a popcorn bucket drawn in the first panel's corner)
      O.menu = U(x0, y0, w, h); }
    // the sandwich board (512 x 512): TONIGHT and the evening's films
    { const x0 = 0, y0 = 608; g.fillStyle = '#16120e'; g.fillRect(x0, y0, 512, 416); g.strokeStyle = '#c99a44'; g.lineWidth = 8; g.strokeRect(x0 + 10, y0 + 10, 492, 396);
      T('TONIGHT', x0 + 256, y0 + 70, 70, '#f0c860', CN_FONT_DECO, 400);
      CN_SCHED.evening.forEach((s, i) => T(s, x0 + 256, y0 + 160 + i * 70, 40, '#f4f0e8', CN_FONT_COND, 600, 'center', 470));
      O.sandwich = U(x0, y0, 512, 416); }
    // the candy in its glass case (1024 x 160): rows of bright boxes
    { const x0 = 512, y0 = 608, R = mulberry32(21); g.fillStyle = '#2a1a12'; g.fillRect(x0, y0, 1024, 160);
      const names = ['CHOCO', 'GUMMY', 'MINTS', 'SOUR', 'NUTS', 'CARAMEL', 'TOFFEE', 'BEARS'];
      for (let r = 0; r < 2; r++) for (let x = 6; x < 1010;) { const w = 56 + R() * 30, hh = 60 + R() * 10, cols = ['#c81e2a', '#f2c22a', '#2a6ad8', '#2a9a4a', '#7a2a9a', '#f28a1a', '#e8e8e8', '#4a2a1a'], cl = cols[Math.floor(R() * cols.length)];
        g.fillStyle = cl; g.fillRect(x0 + x, y0 + 8 + r * 78 + (70 - hh), w, hh); g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `700 14px ${CN_FONT_COND}`; g.textAlign = 'center'; g.fillText(names[Math.floor(R() * names.length)], x0 + x + w / 2, y0 + 8 + r * 78 + 70 - hh / 2, w - 6); x += w + 4; }
      O.candy = U(x0, y0, 1024, 160); }
    // NOW SHOWING over the lobby's doors, inside (1024 x 96); a seat-row letter strip (A..J, 10 x 64)
    T('THANK YOU FOR COMING TO THE MERIDIAN', 1024 + 512, 608 + 214, 44, '#f0c860', CN_FONT_DECO, 400, 'center', 1000); O.thanks = U(1024, 608 + 166, 1024, 96);
    { const x0 = 1536, y0 = 608; for (let k = 0; k < 8; k++) { g.fillStyle = '#c99a44'; g.beginPath(); g.arc(x0 + 32 + (k % 4) * 64, y0 + 32 + Math.floor(k / 4) * 64, 26, 0, TAU); g.fill(); T('ABCDEFGHIJ'[k], x0 + 32 + (k % 4) * 64, y0 + 34 + Math.floor(k / 4) * 64, 34, '#1a1210', CN_FONT_COND, 700); }
      O.rowA = (k) => U(x0 + (k % 4) * 64, y0 + Math.floor(k / 4) * 64, 64, 64); }
    O.tex = MarketGfx.tex(c);
    return O;
  },
  // ---------- the front ----------
  facade() {
    const C = CN, B = C.b, FX = B.x1, Y = CURB, add = (b, m, s) => this.add(b, m, s);
    const tc = new PBRBuilder(), ex = new PBRBuilder(), orn = new PBRBuilder(), lt = new PBRBuilder(), gl = new PBRBuilder(), ps = new PBRBuilder();
    const cream = _c('#ffffff'), creamD = _c('#e8dcc4'), black = _c('#141316'), granite = _c('#2e2628'), brass = _c('#b8913c'), white = _c('#ffffff');
    const E = [1, 0, 0], Wv = [-1, 0, 0], UP = [0, 1, 0], DN = [0, -1, 0];
    const MY = C.marquee.y0, TOP = C.faceH, dh = C.FY + C.doorH;
    const segs = [[B.z0, C.doors[0][0]], [C.doors[0][1], C.doors[1][0]], [C.doors[1][1], B.z1]];
    // the base: polished granite to 0.9 m; black glass tile above it to the marquee, gold lines along it
    for (const [a, b] of segs) {
      ex.box(FX, FX + 0.08, 0, Y + 0.9, a, b, granite, [0.12, 0.05]);
      ex.quadOut([FX + 0.02, Y + 0.9, a], [FX + 0.02, Y + 0.9, b], [FX + 0.02, MY, b], [FX + 0.02, MY, a], black, [0.1, 0.2], E);
      for (const y of [Y + 0.92, MY - 0.2]) ex.box(FX + 0.02, FX + 0.05, y, y + 0.04, a, b, brass, RM.metal);
    }
    // the doorways: brass reveals, the transom over each (its grille lit from inside), the doors in their own meshes
    for (const [g0, g1] of C.doors) {
      ex.quadOut([FX - C.te, 0, g0], [FX, 0, g0], [FX, dh, g0], [FX - C.te, dh, g0], brass, RM.metal, [0, 0, 1]);
      ex.quadOut([FX - C.te, 0, g1], [FX, 0, g1], [FX, dh, g1], [FX - C.te, dh, g1], brass, RM.metal, [0, 0, -1]);
      ex.quadOut([FX - C.te, dh, g0], [FX, dh, g0], [FX, dh, g1], [FX - C.te, dh, g1], brass, RM.metal, DN);
      ex.box(FX - C.te, FX + 0.04, C.FY - 0.02, C.FY + 0.005, g0, g1, brass, RM.metal);
      MarketGfx.face(orn, E, [FX + 0.025, dh + 0.12, g1], g1 - g0, MY - 0.28 - dh - 0.12, white, [0.3, 0.1], this.orn.transom);
      ex.box(FX, FX + 0.06, dh, dh + 0.12, g0, g1, brass, RM.metal);
      // the center post between the pairs
      ex.box(FX - 0.25, FX - 0.12, C.FY, dh, (g0 + g1) / 2 - 0.05, (g0 + g1) / 2 + 0.05, brass, RM.metal);
      this.doorLeaves(g0, g1, dh);
    }
    // the poster cases: a brass frame proud of the tile, two posters behind glass (lit), lamps along the top
    let pk = 0;
    for (const [a, b] of C.cases) {
      const y0 = Y + 1.05, y1 = Y + 3.75;
      ex.box(FX, FX + 0.14, y0 - 0.08, y0, a - 0.08, b + 0.08, brass, RM.metal); ex.box(FX, FX + 0.14, y1, y1 + 0.08, a - 0.08, b + 0.08, brass, RM.metal);
      ex.box(FX, FX + 0.14, y0, y1, a - 0.08, a, brass, RM.metal); ex.box(FX, FX + 0.14, y0, y1, b, b + 0.08, brass, RM.metal);
      ex.box(FX, FX + 0.14, y0, y1, (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, brass, RM.metal);
      const pw = (b - a - 0.08) / 2 - 0.12, ph = Math.min(y1 - y0 - 0.2, pw * 1.5);
      for (const [za, k] of [[a + 0.1, pk], [(a + b) / 2 + 0.1, pk + 1]]) MarketGfx.face(ps, E, [FX + 0.06, y0 + (y1 - y0 - ph) / 2, za + pw], pw, ph, white, [0.5, 0], this.post.list[k % 8]);
      pk += 2;
      gl.quadOut([FX + 0.13, y0, a], [FX + 0.13, y0, b], [FX + 0.13, y1, b], [FX + 0.13, y1, a], white, [0.05, 0.9], E);
    }
    // up top: the terracotta wall, the piers (fluted, rising past the top), the bays: the tall window in the middle
    // with the sunburst over it, the sunburst panels either side, the chevron frieze, the stepped crown
    const piers = [[B.z0, B.z0 + 1.2], [434.0, 435.2], [444.8, 446.0], [B.z1 - 1.2, B.z1]];
    tc.quadOut([FX, MY, B.z0], [FX, MY, B.z1], [FX, TOP, B.z1], [FX, TOP, B.z0], cream, RM.stucco, E);
    for (const [a, b] of piers) {
      tc.box(FX, FX + 0.4, MY, TOP + 0.9, a, b, cream, RM.stucco);
      for (let k = 0; k < 3; k++) { const z = a + (b - a) * (k + 1) / 4; tc.box(FX + 0.4, FX + 0.43, MY + 0.3, TOP + 0.5, z - 0.05, z + 0.05, creamD, RM.stucco); }
      tc.box(FX - 0.05, FX + 0.5, TOP + 0.9, TOP + 1.1, a - 0.08, b + 0.08, cream, RM.stucco); tc.box(FX, FX + 0.4, TOP + 1.1, TOP + 1.5, a + 0.15, b - 0.15, cream, RM.stucco);
    }
    // the middle bay: its window (dark glass in gold leading, warm light behind it at night), the reveals
    const wz0 = 436.6, wz1 = 443.4, wy0 = 7.5, wy1 = 12.3;
    MarketGfx.face(orn, E, [FX + 0.01, wy0, wz1], wz1 - wz0, wy1 - wy0, white, [0.15, 0.3], this.orn.win);
    tc.box(FX, FX + 0.3, wy0 - 0.3, wy0, wz0 - 0.3, wz1 + 0.3, creamD, RM.stucco); tc.box(FX, FX + 0.2, wy1, wy1 + 0.25, wz0 - 0.2, wz1 + 0.2, creamD, RM.stucco);
    tc.box(FX, FX + 0.2, wy0, wy1, wz0 - 0.25, wz0, creamD, RM.stucco); tc.box(FX, FX + 0.2, wy0, wy1, wz1, wz1 + 0.25, creamD, RM.stucco);
    // the sunbursts: over the window, and the big panels in the side bays
    MarketGfx.face(orn, E, [FX + 0.02, wy1 + 0.35, wz1 - 0.6], wz1 - wz0 - 1.2, 1.6, white, RM.stucco, [this.orn.sun[0], this.orn.sun[1] + (this.orn.sun[3] - this.orn.sun[1]) * 0.45, this.orn.sun[2], this.orn.sun[3]]);
    for (const [a, b] of [[B.z0 + 1.2, 434.0], [446.0, B.z1 - 1.2]]) {
      const m = (a + b) / 2, w = Math.min(4.6, b - a - 1.2);
      MarketGfx.face(orn, E, [FX + 0.02, 7.6, m + w / 2], w, w, white, RM.stucco, this.orn.sun);
      tc.box(FX, FX + 0.12, 7.45, 7.6, m - w / 2 - 0.15, m + w / 2 + 0.15, creamD, RM.stucco); tc.box(FX, FX + 0.12, 7.6 + w, 7.75 + w, m - w / 2 - 0.15, m + w / 2 + 0.15, creamD, RM.stucco);
    }
    // the frieze along the top, a coping over it, the crown stepping up over the middle bay
    for (const [a, b] of [[B.z0 + 1.2, 434.0], [435.2, 444.8], [446.0, B.z1 - 1.2]]) {
      const n = Math.max(1, Math.round((b - a) / 3.2));
      for (let k = 0; k < n; k++) MarketGfx.face(orn, E, [FX + 0.02, TOP - 0.95, a + (k + 1) * (b - a) / n], (b - a) / n, 0.6, white, RM.stucco, this.orn.frieze);
    }
    tc.box(FX - 0.3, FX + 0.25, TOP, TOP + 0.22, B.z0, B.z1, creamD, RM.stucco);
    for (let s = 0; s < 3; s++) { const a = 435.2 + s * 1.1, b = 444.8 - s * 1.1, y = TOP + 0.22 + s * 0.6; tc.box(FX - 0.3, FX + 0.2 - s * 0.05, y, y + 0.6, a, b, s % 2 ? creamD : cream, RM.stucco); }
    { const y = TOP + 2.02; tc.box(FX - 0.3, FX + 0.1, y, y + 0.5, 438.6, 441.4, cream, RM.stucco); }
    // the back of the front, above the lobby's roof (what you see of it from the roofs around)
    tc.quadOut([FX - C.te, C.roofL, B.z0], [FX - C.te, C.roofL, B.z1], [FX - C.te, TOP, B.z1], [FX - C.te, TOP, B.z0], creamD, RM.stucco, Wv);
    tc.quadOut([FX - C.te, TOP, B.z0], [FX, TOP, B.z0], [FX, TOP, B.z1], [FX - C.te, TOP, B.z1], creamD, RM.stucco, UP);
    // floodlights on the marquee's top, aimed up the front
    for (const z of [430.5, 436, 444, 449.5]) { ex.box(FX + 0.5, FX + 0.85, C.marquee.y1, C.marquee.y1 + 0.25, z - 0.2, z + 0.2, _c('#1c1c1e'), RM.metal); lt.box(FX + 0.48, FX + 0.5, C.marquee.y1 + 0.03, C.marquee.y1 + 0.22, z - 0.17, z + 0.17, _c('#fff0d8'), [0, 0]); }
    add(tc, this.terra, true); add(ex, this.ext, true); add(orn, this.ornMat, false); add(lt, this.glowB, false);
    const gm = add(gl, this.glass, false); gm.renderOrder = 2;
    add(ps, this.postMat, false);
  },
  // the doors: brass frames round glass, hung in pairs on the jambs and the post between them; they swing in
  doorLeaves(g0, g1, dh) {
    const C = CN, FX = C.b.x1, mid = (g0 + g1) / 2, w = (g1 - g0) / 4 - 0.05, h = dh - C.FY - 0.06, brass = _c('#b8913c'), white = _c('#ffffff');
    for (const [hz, dir] of [[g0 + 0.02, 1], [mid - 0.06, -1], [mid + 0.06, 1], [g1 - 0.02, -1]]) {
      const grp = new THREE.Group(), fr = new PBRBuilder(), gl = new PBRBuilder();
      const zl = Math.min(0, dir * w), zh = Math.max(0, dir * w), b = 0.09;
      fr.box(-0.03, 0.03, 0, h, zl, zl + b, brass, RM.metal); fr.box(-0.03, 0.03, 0, h, zh - b, zh, brass, RM.metal);
      fr.box(-0.03, 0.03, 0, 0.22, zl + b, zh - b, brass, RM.metal); fr.box(-0.03, 0.03, h - b, h, zl + b, zh - b, brass, RM.metal);
      // the push bar across the middle
      fr.box(-0.07, 0.07, 1.0, 1.05, zl + 0.12, zh - 0.12, brass, RM.metal);
      gl.quadOut([0, 0.22, zl + b], [0, 0.22, zh - b], [0, h - b, zh - b], [0, h - b, zl + b], white, [0.05, 0.9], [1, 0, 0]);
      const fm = new THREE.Mesh(fr.build(), this.ext), gm = new THREE.Mesh(gl.build(), this.glass); gm.renderOrder = 2; fm.castShadow = true;
      grp.add(fm, gm);
      grp.position.set(FX - 0.16, C.FY, hz);
      scene.add(grp);
      this.doors.push({ g: grp, dir, open: 1 });
    }
  },
  // ---------- the marquee ----------
  marquee() {
    const C = CN, M = C.marquee, FX = C.b.x1, ex = new PBRBuilder(), bd = new PBRBuilder(), nb = new PBRBuilder(), L = { p: [], c: [], ph: [] };
    const brass = _c('#c89a44'), dark = _c('#1e1a18'), cream = _c('#efe2c6'), white = _c('#ffffff'), red = _c('#8a1a1e');
    const E = [1, 0, 0], N = [0, 0, -1], S = [0, 0, 1], UP = [0, 1, 0], DN = [0, -1, 0];
    // the box: dark sides, a cream soffit in a brass frame, the top
    ex.quadOut([M.x0, M.y1, M.z0], [M.x1, M.y1, M.z0], [M.x1, M.y1, M.z1], [M.x0, M.y1, M.z1], dark, RM.metal, UP);
    ex.quadOut([M.x0, M.y0, M.z0], [M.x1, M.y0, M.z0], [M.x1, M.y0, M.z1], [M.x0, M.y0, M.z1], cream, [0.5, 0], DN);
    for (const [a, b, c2, d] of [[M.x0, M.x1, M.z0, M.z0 + 0.12], [M.x0, M.x1, M.z1 - 0.12, M.z1], [M.x1 - 0.12, M.x1, M.z0, M.z1]]) ex.box(a, b, M.y0 - 0.08, M.y0, c2, d, brass, RM.metal);
    // the faces: a brass band top and bottom, the board between (front, both ends), red trim
    const yb0 = M.y0 + 0.24, yb1 = M.y1 - 0.26;
    ex.quadOut([M.x1, M.y0, M.z0], [M.x1, M.y0, M.z1], [M.x1, yb0, M.z1], [M.x1, yb0, M.z0], red, [0.4, 0.2], E);
    ex.quadOut([M.x1, yb1, M.z0], [M.x1, yb1, M.z1], [M.x1, M.y1, M.z1], [M.x1, M.y1, M.z0], red, [0.4, 0.2], E);
    for (const [z, n] of [[M.z0, N], [M.z1, S]]) {
      ex.quadOut([M.x0, M.y0, z], [M.x1, M.y0, z], [M.x1, yb0, z], [M.x0, yb0, z], red, [0.4, 0.2], n);
      ex.quadOut([M.x0, yb1, z], [M.x1, yb1, z], [M.x1, M.y1, z], [M.x0, M.y1, z], red, [0.4, 0.2], n);
    }
    for (const y of [yb0 - 0.03, yb1]) { ex.box(M.x1, M.x1 + 0.05, y, y + 0.03, M.z0, M.z1, brass, RM.metal); ex.box(M.x0, M.x1 + 0.05, y, y + 0.03, M.z0 - 0.05, M.z0, brass, RM.metal); ex.box(M.x0, M.x1 + 0.05, y, y + 0.03, M.z1, M.z1 + 0.05, brass, RM.metal); }
    MarketGfx.face(bd, E, [M.x1 + 0.005, yb0, M.z1 - 0.2], M.z1 - M.z0 - 0.4, yb1 - yb0, white, [0.5, 0], this.mq.front);
    MarketGfx.face(bd, N, [M.x1 - 0.2, yb0, M.z0 - 0.005], M.x1 - M.x0 - 0.4, yb1 - yb0, white, [0.5, 0], this.mq.endN);
    MarketGfx.face(bd, S, [M.x0 + 0.2, yb0, M.z1 + 0.005], M.x1 - M.x0 - 0.4, yb1 - yb0, white, [0.5, 0], this.mq.endS);
    // the bulbs: round the faces (top and bottom rows, chasing on round), the soffit full of steady ones
    const warm = _c('#ffe2a4'), hot = _c('#fff2d0');
    let ph = 0;
    const rowAlong = (y, out) => { const pts = []; for (let z = M.z0 + 0.15; z <= M.z1 - 0.1; z += 0.3) pts.push([M.x1 + out, y, z]); return pts; };
    const rowEnd = (y, z, out, rev) => { const pts = []; for (let x = M.x0 + 0.3; x <= M.x1 - 0.1; x += 0.3) pts.push([x, y, z + out]); return rev ? pts.reverse() : pts; };
    for (const y of [M.y0 + 0.12, M.y1 - 0.13]) {
      const a = rowEnd(y, M.z0, -0.06, false), b = rowAlong(y, 0.06), c2 = rowEnd(y, M.z1, 0.06, true);
      this.bulbRun(L, a, warm, ph); ph += a.length; this.bulbRun(L, b, warm, ph); ph += b.length; this.bulbRun(L, c2, warm, ph); ph = 0;
    }
    const soff = [];
    for (let x = M.x0 + 0.45; x < M.x1 - 0.2; x += 0.42) for (let z = M.z0 + 0.4; z < M.z1 - 0.3; z += 0.42) soff.push([x, M.y0 - 0.05, z]);
    this.bulbRun(L, soff, hot, 0, true, 0.045);
    // the topper: the name in red neon over the front, on a stepped deco crest
    const cz0 = 433.4, cz1 = 446.6, cy0 = M.y1, cy1 = M.y1 + 1.3, cx = M.x1 - 0.5;
    ex.box(cx - 0.12, cx + 0.12, cy0, cy1, cz0, cz1, red, [0.4, 0.2]); ex.box(cx - 0.14, cx + 0.14, cy1, cy1 + 0.08, cz0 - 0.05, cz1 + 0.05, brass, RM.metal);
    ex.box(cx - 0.12, cx + 0.12, cy1 + 0.08, cy1 + 0.45, 437.6, 442.4, red, [0.4, 0.2]); ex.box(cx - 0.14, cx + 0.14, cy1 + 0.45, cy1 + 0.52, 437.5, 442.5, brass, RM.metal);
    MarketGfx.face(nb, E, [cx + 0.13, cy0 + 0.1, cz1 - 0.2], cz1 - cz0 - 0.4, 1.1, white, [0.5, 0], this.mq.neon);
    MarketGfx.face(nb, [-1, 0, 0], [cx - 0.13, cy0 + 0.1, cz0 + 0.2], cz1 - cz0 - 0.4, 1.1, white, [0.5, 0], this.mq.neon);
    const cr = []; for (let z = 437.8; z <= 442.3; z += 0.3) cr.push([cx + 0.15, cy1 + 0.3, z]); this.bulbRun(L, cr, warm, 0);
    // the tie rods up to the front
    for (const z of [M.z0 + 0.4, 436.5, 443.5, M.z1 - 0.4]) MarketGfx.tube(ex, [M.x1 - 0.3, M.y1, z], [FX + 0.05, M.y1 + 3.6, z], 0.035, dark, RM.metal);
    this.add(ex, this.ext, true); this.add(bd, this.boardMat, false);
    const nm = this.add(nb, this.neon, false); nm.renderOrder = 3;
    this.bulbMesh(L);
  },
  // ---------- the blade sign ----------
  blade() {
    const C = CN, Bd = C.blade, FX = C.b.x1, ex = new PBRBuilder(), fb = new PBRBuilder(), L = { p: [], c: [], ph: [] };
    const red = _c('#5a0e14'), brass = _c('#c89a44'), dark = _c('#1e1a18'), white = _c('#ffffff');
    ex.box(Bd.x0, Bd.x1, Bd.y0, Bd.y1, Bd.z0 + 0.04, Bd.z1 - 0.04, red, [0.45, 0.2]);
    ex.box(Bd.x0, Bd.x1 + 0.06, Bd.y1, Bd.y1 + 0.1, Bd.z0 - 0.04, Bd.z1 + 0.04, brass, RM.metal);
    ex.box(Bd.x0, Bd.x1 + 0.06, Bd.y0 - 0.1, Bd.y0, Bd.z0 - 0.04, Bd.z1 + 0.04, brass, RM.metal);
    ex.box(Bd.x1, Bd.x1 + 0.06, Bd.y0, Bd.y1, Bd.z0, Bd.z1, brass, RM.metal);
    // the crest: steps up to a gold ball
    const mx = (Bd.x0 + Bd.x1) / 2, mz = (Bd.z0 + Bd.z1) / 2;
    for (let s = 0; s < 3; s++) { const hw = 1.1 - s * 0.32, y = Bd.y1 + 0.1 + s * 0.35; ex.box(mx - hw, mx + hw, y, y + 0.35, mz - 0.22 + s * 0.04, mz + 0.22 - s * 0.04, s % 2 ? brass : red, s % 2 ? RM.metal : [0.45, 0.2]); }
    { const g = new THREE.SphereGeometry(0.28, 14, 10), m = new THREE.Matrix4().makeTranslation(mx, Bd.y1 + 1.45, mz); ex.geo(g, m, brass, RM.metal); }
    // the faces, both sides
    MarketGfx.face(fb, [0, 0, -1], [Bd.x1 - 0.1, Bd.y0 + 0.15, Bd.z0], Bd.x1 - Bd.x0 - 0.2, Bd.y1 - Bd.y0 - 0.3, white, [0.5, 0], [0, 0, 1, 1]);
    MarketGfx.face(fb, [0, 0, 1], [Bd.x0 + 0.1, Bd.y0 + 0.15, Bd.z1], Bd.x1 - Bd.x0 - 0.2, Bd.y1 - Bd.y0 - 0.3, white, [0.5, 0], [0, 0, 1, 1]);
    // the arms that hold it to the front
    for (const y of [Bd.y0 + 0.6, (Bd.y0 + Bd.y1) / 2, Bd.y1 - 0.6]) { ex.box(FX, Bd.x0, y - 0.06, y + 0.06, mz - 0.06, mz + 0.06, dark, RM.metal); MarketGfx.tube(ex, [FX, y + 1.2, mz], [Bd.x0 + 0.6, y, mz], 0.03, dark, RM.metal); }
    // bulbs up the edge (two columns chasing upward), and round each face
    const warm = _c('#ffe2a4');
    for (const dz of [-0.16, 0.16]) { const pts = []; for (let y = Bd.y0 + 0.2; y <= Bd.y1 - 0.2; y += 0.28) pts.push([Bd.x1 + 0.1, y, mz + dz]); this.bulbRun(L, pts, warm, dz > 0 ? 1 : 0); }
    for (const z of [Bd.z0 - 0.04, Bd.z1 + 0.04]) {
      const pts = [];
      for (let y = Bd.y0 + 0.15; y <= Bd.y1 - 0.15; y += 0.3) pts.push([Bd.x0 + 0.08, y, z]);
      for (let x = Bd.x0 + 0.38; x <= Bd.x1 - 0.1; x += 0.3) pts.push([x, Bd.y1 - 0.1, z]);
      this.bulbRun(L, pts, warm, 0);
    }
    this.add(ex, this.ext, true);
    this.add(fb, this.bladeMat, false);
    this.bulbMesh(L);
  },
  // ---------- the box office ----------
  boxOffice() {
    const O = CN.booth2, Y = CURB, ex = new PBRBuilder(), gl = new PBRBuilder(), sg = new PBRBuilder(), lt = new PBRBuilder();
    const wood = _c('#4a2414'), brass = _c('#c89a44'), cream = _c('#efe2c6'), dark = _c('#1e1a18'), white = _c('#ffffff'), red = _c('#7a141c');
    const yC = Y + 1.05, yG = Y + 2.3, yT = Y + O.h;
    // the lower panels (polished wood, brass edges), the counter ledge out front with the ticket tray
    ex.box(O.x0, O.x1, Y, yC, O.z0, O.z1, wood, [0.25, 0]);
    for (const y of [Y + 0.12, yC - 0.06]) ex.box(O.x0 - 0.02, O.x1 + 0.02, y, y + 0.04, O.z0 - 0.02, O.z1 + 0.02, brass, RM.metal);
    ex.box(O.x1, O.x1 + 0.28, yC - 0.04, yC + 0.02, O.z0 + 0.3, O.z1 - 0.3, brass, RM.metal);
    ex.box(O.x1 + 0.02, O.x1 + 0.22, yC + 0.02, yC + 0.04, 439.6, 440.4, dark, RM.metal);
    // the glass: front and sides in brass frames, a speaking grille in the front pane
    const fx = O.x1 - 0.04;
    gl.quadOut([fx, yC, O.z0 + 0.05], [fx, yC, O.z1 - 0.05], [fx, yG, O.z1 - 0.05], [fx, yG, O.z0 + 0.05], white, [0.05, 0.9], [1, 0, 0]);
    for (const z of [O.z0 + 0.04, O.z1 - 0.04]) gl.quadOut([O.x0 + 0.1, yC, z], [O.x1 - 0.05, yC, z], [O.x1 - 0.05, yG, z], [O.x0 + 0.1, yG, z], white, [0.05, 0.9], [0, 0, z > 440 ? 1 : -1]);
    for (const z of [O.z0 + 0.02, 439.35, 440.65, O.z1 - 0.02]) ex.box(O.x1 - 0.08, O.x1, yC, yG, z - 0.035, z + 0.035, brass, RM.metal);
    for (const z of [O.z0, O.z1]) for (const x of [O.x0 + 0.05, O.x1 - 0.04]) ex.box(x - 0.035, x + 0.035, yC, yG, z - 0.035, z + 0.035, brass, RM.metal);
    ex.cyl(O.x1 - 0.03, 440, 0.11, 0.11, Y + 1.55, Y + 1.56, brass, RM.metal, 14);
    ex.box(O.x0, O.x0 + 0.12, yC, yG, O.z0, O.z1, wood, [0.25, 0]);
    // the stepped cap: cream over a brass band, BOX OFFICE across the front, TICKETS on the sides
    ex.box(O.x0 - 0.08, O.x1 + 0.08, yG, yG + 0.08, O.z0 - 0.08, O.z1 + 0.08, brass, RM.metal);
    ex.box(O.x0 - 0.05, O.x1 + 0.05, yG + 0.08, yT - 0.12, O.z0 - 0.05, O.z1 + 0.05, red, [0.4, 0.2]);
    ex.box(O.x0 + 0.2, O.x1 - 0.2, yT - 0.12, yT, O.z0 + 0.2, O.z1 - 0.2, cream, RM.stucco);
    ex.box(O.x0 + 0.5, O.x1 - 0.5, yT, yT + 0.14, O.z0 + 0.5, O.z1 - 0.5, brass, RM.metal);
    MarketGfx.face(sg, [1, 0, 0], [O.x1 + 0.055, yG + 0.1, O.z1 - 0.1], O.z1 - O.z0 - 0.2, yT - 0.12 - yG - 0.12, white, [0.5, 0], this.sg.box);
    MarketGfx.face(sg, [0, 0, -1], [O.x1 - 0.1, yG + 0.1, O.z0 - 0.055], O.x1 - O.x0 - 0.2, yT - 0.12 - yG - 0.12, white, [0.5, 0], this.sg.tickets);
    MarketGfx.face(sg, [0, 0, 1], [O.x0 + 0.1, yG + 0.1, O.z1 + 0.055], O.x1 - O.x0 - 0.2, yT - 0.12 - yG - 0.12, white, [0.5, 0], this.sg.tickets);
    // inside: the counter, the till, a lamp
    ex.box(O.x1 - 0.7, O.x1 - 0.1, Y + 0.95, Y + 1.0, O.z0 + 0.2, O.z1 - 0.2, wood, [0.4, 0]);
    ex.box(O.x1 - 0.55, O.x1 - 0.25, Y + 1.0, Y + 1.2, 440.3, 440.7, dark, [0.3, 0.2]);
    lt.box(O.x1 - 0.5, O.x1 - 0.3, Y + 1.21, Y + 1.32, 440.35, 440.65, _c('#a8d8ff'), [0, 0]);
    lt.box(O.x0 + 0.3, O.x0 + 0.5, yG - 0.12, yG - 0.08, 439.7, 440.3, _c('#fff0d0'), [0, 0]);
    this.add(ex, this.ext, true); this.add(sg, this.sgMat, false); this.add(lt, this.glowB, false);
    const gm = this.add(gl, this.glass, false); gm.renderOrder = 2;
  },
  // ---------- the terrazzo out front, the sandwich board ----------
  forecourt() {
    const C = CN, x0 = C.b.x1 + 0.08, x1 = C.lot.x1, z0 = 427.6, z1 = 452.4, Y = CURB + 0.006;
    const [c, g] = this.canvas(512, 1408), R = mulberry32(31), kx = 512 / (x1 - x0), kz = 1408 / (z1 - z0);
    g.fillStyle = '#e4dccb'; g.fillRect(0, 0, 512, 1408);
    for (let i = 0; i < 15000; i++) { const t = R(); g.fillStyle = t < 0.45 ? 'rgba(150,140,128,0.35)' : t < 0.6 ? 'rgba(150,80,64,0.3)' : t < 0.75 ? 'rgba(70,70,70,0.3)' : 'rgba(255,255,255,0.45)'; g.fillRect(R() * 512, R() * 1408, 1 + R() * 2, 1 + R() * 2); }
    // a dark border with brass strips, a band of chevrons, the compass star in the middle
    g.fillStyle = '#2a3a34'; g.fillRect(0, 0, 512, 40); g.fillRect(0, 1368, 512, 40); g.fillRect(0, 0, 30, 1408); g.fillRect(482, 0, 30, 1408);
    g.strokeStyle = '#c89a44'; g.lineWidth = 4; g.strokeRect(34, 44, 444, 1320);
    const cx = (784.6 - x0) * kx, cy = (440 - z0) * kz;
    for (let k = 0; k < 2; k++) { const r = k ? 150 : 190; g.fillStyle = k ? '#e8dfcc' : '#2a3a34'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); }
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, r = k % 2 ? 90 : 145; g.fillStyle = k % 4 === 0 ? '#c89a44' : k % 2 ? '#8a2a24' : '#3a3a3a'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - 0.2) * r * 0.35, cy + Math.sin(a - 0.2) * r * 0.35); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a + 0.2) * r * 0.35, cy + Math.sin(a + 0.2) * r * 0.35); g.closePath(); g.fill(); }
    g.strokeStyle = '#c89a44'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 150, 0, TAU); g.stroke();
    for (let y = 120; y < 1300; y += 60) if (Math.abs(y - cy) > 230) { g.strokeStyle = 'rgba(42,58,52,0.7)'; g.lineWidth = 6; g.beginPath(); g.moveTo(60, y + 20); g.lineTo(120, y); g.lineTo(180, y + 20); g.stroke(); g.beginPath(); g.moveTo(332, y + 20); g.lineTo(392, y); g.lineTo(452, y + 20); g.stroke(); }
    const t = MarketGfx.tex(c), m = this.glow('Terr', { map: t }, { value: 0 });
    const pb = new PBRBuilder();
    pb.quad([x0, Y, z1], [x1, Y, z1], [x1, Y, z0], [x0, Y, z0], _c('#ffffff'), [0.3, 0], [0, 0], [1, 0], [1, 1], [0, 1]);
    const mesh = this.add(pb, pbrMaterial({ key: 'cnTerr', lampLit: true, map: t }), false); mesh.receiveShadow = true;
    // the sandwich board: TONIGHT
    { const sb = new PBRBuilder(), ex = new PBRBuilder(), bx = 787.6, bz = 433.0, Y2 = CURB;
      const a = 0.32, h = 1.15, w = 0.62;
      const P = (s, y) => [bx + s * (a - (y - Y2) * a / h), y, bz];
      // (two faces leaning together, the board's face on each)
      sb.quad([bx + a, Y2, bz + w / 2], [bx + a, Y2, bz - w / 2], [bx + 0.02, Y2 + h, bz - w / 2], [bx + 0.02, Y2 + h, bz + w / 2], _c('#ffffff'), [0.5, 0], [0, 0], [1, 0], [1, 1], [0, 1]);
      sb.quad([bx - a, Y2, bz - w / 2], [bx - a, Y2, bz + w / 2], [bx - 0.02, Y2 + h, bz + w / 2], [bx - 0.02, Y2 + h, bz - w / 2], _c('#ffffff'), [0.5, 0], [0, 0], [1, 0], [1, 1], [0, 1]);
      const uv = this.sg.sandwich, G = sb.build(), U = G.attributes.uv;
      for (let i = 0; i < U.count; i++) U.setXY(i, uv[0] + U.getX(i) * (uv[2] - uv[0]), uv[1] + U.getY(i) * (uv[3] - uv[1]));
      const m2 = new THREE.Mesh(G, this.sgLob); m2.matrixAutoUpdate = false; scene.add(m2);
      ex.box(bx - 0.03, bx + 0.03, Y2 + h - 0.04, Y2 + h + 0.02, bz - w / 2, bz + w / 2, _c('#1e1a18'), RM.metal);
      this.add(ex, this.ext, true); void P; }
  },
  // ---------- the sides and the back: plain brick, the fire exits, the roofs ----------
  sides() {
    const C = CN, B = C.b, Y = CURB, bk = new PBRBuilder(), ex = new PBRBuilder(), rf = new PBRBuilder(), sg = new PBRBuilder(), lt = new PBRBuilder();
    const brick = _c('#c8a090'), cream = _c('#e8dcc4'), dark = _c('#2a2c30'), white = _c('#ffffff');
    const H = C.faceH - 1, N = [0, 0, -1], S = [0, 0, 1], Wv = [-1, 0, 0], E = [1, 0, 0], UP = [0, 1, 0], DN = [0, -1, 0];
    bk.quadOut([B.x0, 0, B.z0], [B.x1, 0, B.z0], [B.x1, H, B.z0], [B.x0, H, B.z0], brick, RM.stucco, N);
    bk.quadOut([B.x0, 0, B.z1], [B.x1, 0, B.z1], [B.x1, H, B.z1], [B.x0, H, B.z1], brick, RM.stucco, S);
    bk.quadOut([B.x0, 0, B.z0], [B.x0, 0, B.z1], [B.x0, H, B.z1], [B.x0, H, B.z0], brick, RM.stucco, Wv);
    // a cream base course and a coping round the top
    for (const [a, b, c2, d] of [[B.x0 - 0.06, B.x1, B.z0 - 0.06, B.z0], [B.x0 - 0.06, B.x1, B.z1, B.z1 + 0.06], [B.x0 - 0.06, B.x0, B.z0, B.z1]]) { ex.box(a, b, 0, Y + 0.6, c2, d, cream, RM.conc); ex.box(a - 0.06, b, H - 0.3, H, c2 - (d < B.z0 + 1 ? 0.06 : 0), d + (c2 > B.z1 - 1 ? 0.06 : 0), cream, RM.conc); }
    // (the parapets' insides and tops)
    for (const [z, n] of [[B.z0 + C.te, S], [B.z1 - C.te, N]]) ex.quadOut([B.x0, C.roofL, z], [B.x1 - C.te, C.roofL, z], [B.x1 - C.te, H, z], [B.x0, H, z], brick, RM.stucco, n);
    ex.quadOut([B.x0 + C.te, C.roofL, B.z0], [B.x0 + C.te, C.roofL, B.z1], [B.x0 + C.te, H, B.z1], [B.x0 + C.te, H, B.z0], brick, RM.stucco, E);
    // the fire exits: steel doors with their EXIT signs, a lamp over each
    for (const [z, n, zz] of [[B.z0, N, -0.02], [B.z1, S, 0.02]]) for (const x of [744.5, 752.5]) {
      ex.box(x - 0.95, x + 0.95, 0, Y + 2.25, z + zz * 2 - 0.02, z + zz * 2 + 0.02, _c('#5a5e62'), RM.metal);
      ex.box(x - 0.02, x + 0.02, Y + 0.1, Y + 2.2, z + zz * 3 - 0.01, z + zz * 3 + 0.01, dark, RM.metal);
      ex.box(x - 0.8, x + 0.8, Y + 1.0, Y + 1.06, z + zz * 4 - 0.02, z + zz * 4 + 0.02, _c('#a8acb0'), RM.metal);
      MarketGfx.face(sg, n, n[2] < 0 ? [x + 0.35, Y + 2.4, z + zz * 3] : [x - 0.35, Y + 2.4, z + zz * 3], 0.7, 0.26, white, [0.5, 0], this.sg.exit);
      lt.box(x - 0.12, x + 0.12, Y + 2.85, Y + 2.95, Math.min(z, z + zz * 12), Math.max(z, z + zz * 12), _c('#fff0d0'), [0, 0]);
    }
    // the roofs: gravel, the step between the lobby's and the auditorium's, the units on top
    const rA = C.roofA + 0.3, xl = C.lobby.x0;
    rf.quadOut([B.x0 + C.te, rA, B.z0 + C.te], [xl, rA, B.z0 + C.te], [xl, rA, B.z1 - C.te], [B.x0 + C.te, rA, B.z1 - C.te], _c('#9a968c'), RM.conc, UP);
    rf.quadOut([xl, C.roofL, B.z0 + C.te], [B.x1 - C.te, C.roofL, B.z0 + C.te], [B.x1 - C.te, C.roofL, B.z1 - C.te], [xl, C.roofL, B.z1 - C.te], _c('#9a968c'), RM.conc, UP);
    ex.quadOut([B.x0, rA - 0.02, B.z0], [xl, rA - 0.02, B.z0], [xl, rA - 0.02, B.z1], [B.x0, rA - 0.02, B.z1], dark, RM.conc, DN);
    ex.quadOut([xl, C.roofL - 0.02, B.z0], [B.x1, C.roofL - 0.02, B.z0], [B.x1, C.roofL - 0.02, B.z1], [xl, C.roofL - 0.02, B.z1], dark, RM.conc, DN);
    bk.quadOut([xl, C.roofL, B.z0], [xl, C.roofL, B.z1], [xl, rA, B.z1], [xl, rA, B.z0], brick, RM.stucco, E);
    for (const [cx, cz, w, d] of [[744, 434, 3.2, 2.2], [751, 446, 2.6, 2.0], [767, 433, 2.4, 1.8]]) { const y = cx < xl ? rA : C.roofL; ex.box(cx - w / 2, cx + w / 2, y, y + 1.3, cz - d / 2, cz + d / 2, _c('#b8bcc0'), RM.metal); ex.cyl(cx, cz, 0.45, 0.45, y + 1.3, y + 1.36, dark, RM.metal, 12); }
    this.add(bk, this.brick, true); this.add(ex, this.ext, true); this.add(rf, this.roof, false); this.add(sg, this.sgMat, false); this.add(lt, this.glowB, false);
    // the old painted sign on each side wall, faded and flaking: what it said when it opened
    { const [c, g] = this.canvas(1024, 320), R = mulberry32(19);
      g.clearRect(0, 0, 1024, 320);
      g.fillStyle = 'rgba(240,232,214,0.9)'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `400 150px ${CN_FONT_DECO}`; g.fillText('MERIDIAN', 512, 110, 980);
      g.font = `600 52px ${CN_FONT_COND}`; g.fillText('TALKING PICTURES  ·  COOLED BY REFRIGERATION', 512, 236, 980);
      g.fillRect(40, 186, 944, 6); g.fillRect(40, 286, 944, 6);
      // (the paint gone in places)
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${0.15 + R() * 0.6})`; g.fillRect(R() * 1024, R() * 320, 2 + R() * 9, 1 + R() * 4); }
      for (let i = 0; i < 40; i++) { const x = R() * 1024, y = R() * 320, r = 10 + R() * 40; const grd = g.createRadialGradient(x, y, 0, x, y, r); grd.addColorStop(0, 'rgba(0,0,0,0.7)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = grd; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      g.globalCompositeOperation = 'source-over';
      const t = MarketGfx.tex(c), m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.92, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      m.userData.noWet = true;
      const pb = new PBRBuilder(), wcol = _c('#ffffff');
      MarketGfx.face(pb, [0, 0, 1], [747.0, 6.4, B.z1 + 0.025], 19.0, 5.94, wcol, [0.9, 0], [0, 0, 1, 1]);
      MarketGfx.face(pb, [0, 0, -1], [766.0, 6.4, B.z0 - 0.025], 19.0, 5.94, wcol, [0.9, 0], [0, 0, 1, 1]);
      const mm = this.add(pb, m, false); mm.renderOrder = 1; }
  },
  // ---------- the lobby ----------
  lobby() {
    const C = CN, L = C.lobby, FY = C.FY, H = FY + C.lobbyH, G = this.inside;
    const fl = new PBRBuilder(), w = new PBRBuilder(), dm = new PBRBuilder(), orn = new PBRBuilder(), lt = new PBRBuilder(), sg = new PBRBuilder(), ps = new PBRBuilder(), sc = new PBRBuilder();
    const wood = _c('#3e2214'), gold = _c('#c89a44'), cream = _c('#efe4cc'), red = _c('#7a1820'), dark = _c('#1a1412'), white = _c('#ffffff');
    const UP = [0, 1, 0], DN = [0, -1, 0], S = [0, 0, 1], N = [0, 0, -1], E = [1, 0, 0], Wv = [-1, 0, 0];
    fl.quadOut([L.x0, FY + 0.004, L.z0], [L.x1, FY + 0.004, L.z0], [L.x1, FY + 0.004, L.z1], [L.x0, FY + 0.004, L.z1], white, [0.95, 0], UP);
    // (the corridors' carpet carries on in)
    for (const K of [C.corN, C.corS]) fl.quadOut([K.x0, FY + 0.004, K.z0], [K.x1, FY + 0.004, K.z0], [K.x1, FY + 0.004, K.z1], [K.x0, FY + 0.004, K.z1], white, [0.95, 0], UP);
    // a wall: dark wood to 1.1 m with a brass rail, red damask above to the gold frieze, the frieze, cream to the ceiling
    const wall = (ax, az, bx, bz, n, y0 = FY, y1 = H) => {
      const P = (x, z, y) => [x, y, z], yw = FY + 1.1, yf = FY + 5.5;
      if (y0 < yw) w.quadOut(P(ax, az, y0), P(bx, bz, y0), P(bx, bz, Math.min(yw, y1)), P(ax, az, Math.min(yw, y1)), wood, [0.35, 0], n);
      if (y1 > yw) {
        const ya = Math.max(y0, yw), yb = Math.min(y1, yf);
        if (yb > ya) {
          // (the damask is one cell of the atlas, so the wall's laid in pieces of it, along and up)
          const L2 = Math.hypot(bx - ax, bz - az), nk = Math.max(1, Math.round(L2 / 2.2)), nv = Math.max(1, Math.round((yb - ya) / 1.1));
          for (let k = 0; k < nk; k++) for (let j = 0; j < nv; j++) { const t0 = k / nk, t1 = (k + 1) / nk, y0 = lerp(ya, yb, j / nv), y1 = lerp(ya, yb, (j + 1) / nv); dm.quadOut(P(lerp(ax, bx, t0), lerp(az, bz, t0), y0), P(lerp(ax, bx, t1), lerp(az, bz, t1), y0), P(lerp(ax, bx, t1), lerp(az, bz, t1), y1), P(lerp(ax, bx, t0), lerp(az, bz, t0), y1), white, [0.85, 0], n); }
        }
        if (y1 > yf) {
          const L2 = Math.hypot(bx - ax, bz - az), nk = Math.max(1, Math.round(L2 / 3));
          for (let k = 0; k < nk; k++) { const t0 = k / nk, t1 = (k + 1) / nk; orn.quad(P(lerp(ax, bx, t0), lerp(az, bz, t0), yf), P(lerp(ax, bx, t1), lerp(az, bz, t1), yf), P(lerp(ax, bx, t1), lerp(az, bz, t1), yf + 0.5), P(lerp(ax, bx, t0), lerp(az, bz, t0), yf + 0.5), white, [0.6, 0.3], this.uvOf('goldFrieze', 0), this.uvOf('goldFrieze', 1), this.uvOf('goldFrieze', 2), this.uvOf('goldFrieze', 3)); }
          if (y1 > yf + 0.5) w.quadOut(P(ax, az, yf + 0.5), P(bx, bz, yf + 0.5), P(bx, bz, y1), P(ax, az, y1), cream, RM.stucco, n);
        }
      }
      // the rail
      const nx = n[0] * 0.03, nz = n[2] * 0.03;
      w.box(Math.min(ax, bx + nx, ax + nx), Math.max(bx, ax + nx, bx + nx), yw - 0.03, yw + 0.03, Math.min(az, bz + nz, az + nz), Math.max(bz, az + nz, bz + nz), gold, RM.metal);
    };
    // the north and south walls (pilasters on them), the front (round the doors), the back (round the corridors)
    wall(L.x0, L.z0, L.x1, L.z0, S); wall(L.x0, L.z1, L.x1, L.z1, N);
    const dh = FY + C.doorH, [[a0, a1], [b0, b1]] = C.doors;
    for (const [za, zb] of [[L.z0, a0], [a1, b0], [b1, L.z1]]) wall(L.x1, za, L.x1, zb, Wv);
    for (const [za, zb] of [[a0, a1], [b0, b1]]) w.quadOut([L.x1, dh, za], [L.x1, dh, zb], [L.x1, H, zb], [L.x1, H, za], cream, RM.stucco, Wv);
    const cN = C.corN, cS = C.corS, cH = FY + 3.2;
    wall(L.x0, cN.z1, L.x0, cS.z0, E);
    for (const K of [cN, cS]) w.quadOut([L.x0, cH, K.z0], [L.x0, cH, K.z1], [L.x0, H, K.z1], [L.x0, H, K.z0], cream, RM.stucco, E);
    // pilasters (cream, gold capitals) along the side walls, the sconces on them
    for (const x of [763.6, 767.6, 771.6, 775.6]) for (const [z, n] of [[L.z0, 1], [L.z1, -1]]) {
      const z1 = z + n * 0.14, zl = Math.min(z, z1), zh = Math.max(z, z1);
      w.box(x - 0.25, x + 0.25, FY, H - 0.7, zl, zh, cream, RM.stucco); w.box(x - 0.3, x + 0.3, H - 0.7, H - 0.5, Math.min(z, z + n * 0.2), Math.max(z, z + n * 0.2), gold, RM.metal);
      // a fan of glass on a brass bracket
      const sz = z + n * 0.15;
      w.box(x - 0.05, x + 0.05, FY + 2.85, FY + 3.0, Math.min(sz, sz + n * 0.15), Math.max(sz, sz + n * 0.15), gold, RM.metal);
      MarketGfx.face(sc, [0, 0, n], [x - n * 0.32, FY + 2.95, sz + n * 0.17], 0.64, 0.42, white, [0, 0], this.orn.sconce);
    }
    // the ceiling: coffers in gold-edged cream, a cove of light round its edge, the chandelier in the middle
    const cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2;
    w.quadOut([L.x0, H, L.z0], [L.x1, H, L.z0], [L.x1, H, L.z1], [L.x0, H, L.z1], cream, RM.stucco, DN);
    for (let x = L.x0 + 3.3; x < L.x1 - 1; x += 3.3) w.box(x - 0.15, x + 0.15, H - 0.38, H, L.z0, L.z1, cream, RM.stucco);
    for (let z = L.z0 + 3.4; z < L.z1 - 1; z += 3.4) w.box(L.x0, L.x1, H - 0.38, H, z - 0.15, z + 0.15, cream, RM.stucco);
    for (let x = L.x0 + 3.3; x < L.x1 - 1; x += 3.3) w.box(x - 0.17, x + 0.17, H - 0.42, H - 0.38, L.z0, L.z1, gold, RM.metal);
    for (let z = L.z0 + 3.4; z < L.z1 - 1; z += 3.4) w.box(L.x0, L.x1, H - 0.42, H - 0.38, z - 0.17, z + 0.17, gold, RM.metal);
    for (const [a, b, c2, d] of [[L.x0, L.x1, L.z0, L.z0 + 0.06], [L.x0, L.x1, L.z1 - 0.06, L.z1], [L.x0, L.x0 + 0.06, L.z0, L.z1], [L.x1 - 0.06, L.x1, L.z0, L.z1]]) lt.box(a, b, H - 0.62, H - 0.56, c2, d, _c('#ffdcae'), [0, 0]);
    // the chandelier: tiers of glowing glass in brass rings, hung on a rod
    w.box(cx - 0.03, cx + 0.03, FY + 4.9, H - 0.4, cz - 0.03, cz + 0.03, gold, RM.metal);
    [[1.1, 4.0, 4.35], [0.82, 4.35, 4.65], [0.55, 4.65, 4.92]].forEach(([r, y0, y1]) => {
      lt.cyl(cx, cz, r, r * 0.92, FY + y0, FY + y1, _c('#ffe6b8'), [0, 0], 20);
      for (let k = 0; k < 20; k++) { const a0 = k / 20 * TAU, a1 = (k + 1) / 20 * TAU; lt.tri([cx, FY + y0, cz], [cx + Math.cos(a0) * r, FY + y0, cz + Math.sin(a0) * r], [cx + Math.cos(a1) * r, FY + y0, cz + Math.sin(a1) * r], _c('#fff0d0'), [0, 0]); }
      w.cyl(cx, cz, r + 0.03, r + 0.03, FY + y0 - 0.04, FY + y0, gold, RM.metal, 20); w.cyl(cx, cz, r * 0.92 + 0.03, r * 0.92 + 0.03, FY + y1, FY + y1 + 0.04, gold, RM.metal, 20);
    });
    lt.cyl(cx, cz, 0.35, 0.05, FY + 3.6, FY + 4.0, _c('#ffe6b8'), [0, 0], 16);
    // over the corridors' mouths: THEATRE (the way in), EXIT (the way out)
    MarketGfx.face(sg, E, [L.x0 + 0.02, cH + 0.35, cN.z1 - 0.2], cN.z1 - cN.z0 - 0.4, 0.62, white, [0.5, 0], this.sg.theatre);
    MarketGfx.face(sg, E, [L.x0 + 0.02, cH + 0.35, cS.z1 - 0.2], cS.z1 - cS.z0 - 0.4, 0.62, white, [0.5, 0], this.sg.exitG);
    for (const K of [cN, cS]) { w.box(L.x0, L.x0 + 0.2, FY, cH, K.z0 - 0.15, K.z0, gold, RM.metal); w.box(L.x0, L.x0 + 0.2, FY, cH, K.z1, K.z1 + 0.15, gold, RM.metal); w.box(L.x0, L.x0 + 0.2, cH - 0.15, cH, K.z0 - 0.15, K.z1 + 0.15, gold, RM.metal); }
    // over the doors inside: THANK YOU FOR COMING
    MarketGfx.face(sg, Wv, [L.x1 - 0.02, FY + 3.55, 435.4], 9.2, 0.8, white, [0.5, 0], this.sg.thanks);
    // posters on the side walls between the pilasters, framed in brass
    let k = 3;
    for (const x of [765.6, 769.6, 773.6, 777.6]) for (const [z, n] of [[L.z0, 1], [L.z1, -1]]) {
      if (Math.abs(x - 771.5) < 1.5) continue;
      const pw = 1.15, ph = 1.72, zz = z + n * 0.03, y0 = FY + 1.45;
      w.box(x - pw / 2 - 0.07, x + pw / 2 + 0.07, y0 - 0.07, y0 + ph + 0.07, Math.min(z, zz + n * 0.02), Math.max(z, zz + n * 0.02), gold, RM.metal);
      MarketGfx.face(ps, [0, 0, n], [x - n * pw / 2, y0, zz + n * 0.025], pw, ph, white, [0.5, 0], this.post.list[k++ % 8]);
    }
    // the benches (red velvet on dark wood) and the standees (posters cut out and stood up)
    for (const [bx, bz, rot] of C.benches) {
      const s = rot ? -1 : 1, z0 = bz - 0.3, z1 = bz + 0.3;
      w.box(bx - 1.1, bx + 1.1, FY, FY + 0.38, z0, z1, wood, [0.3, 0]); w.box(bx - 1.08, bx + 1.08, FY + 0.38, FY + 0.48, z0 + 0.02, z1 - 0.02, red, RM.fabric);
      w.box(bx - 1.1, bx + 1.1, FY + 0.48, FY + 0.95, s > 0 ? z0 - 0.02 : z1 - 0.1, s > 0 ? z0 + 0.1 : z1 + 0.02, red, RM.fabric);
    }
    for (const [sx, sz, pk] of [[772.6, 437.6, 0], [772.6, 442.4, 1]]) {
      w.box(sx - 0.25, sx + 0.25, FY, FY + 0.03, sz - 0.25, sz + 0.25, dark, RM.metal);
      MarketGfx.face(ps, E, [sx + 0.02, FY + 0.05, sz + 0.62], 1.24, 1.86, white, [0.5, 0], this.post.list[pk]);
      MarketGfx.face(ps, Wv, [sx - 0.02, FY + 0.05, sz - 0.62], 1.24, 1.86, white, [0.5, 0], this.post.list[pk]);
    }
    // the usher's podium: dark wood, a brass band, a little lamp
    { const P = C.podium; w.box(P.x - 0.3, P.x + 0.3, FY, FY + 1.05, P.z - 0.35, P.z + 0.35, wood, [0.3, 0]); w.box(P.x - 0.34, P.x + 0.34, FY + 1.05, FY + 1.12, P.z - 0.39, P.z + 0.39, gold, RM.metal); lt.box(P.x - 0.1, P.x + 0.1, FY + 1.12, FY + 1.16, P.z - 0.05, P.z + 0.05, _c('#fff0d0'), [0, 0]); }
    this.add(fl, this.lobCarpet, false, G); this.add(w, this.lob, false, G); this.add(orn, this.lobOrn, false, G); this.add(lt, this.glowB, false, G); this.add(sg, this.sgLob, false, G); this.add(ps, this.postMat, false, G);
    this.sconceLob = this.basic(this.orn.tex); this.add(sc, this.sconceLob, false, G);
    // (the damask's uv: each piece one cell of the atlas)
    { const m = this.add(dm, this.lobOrn, false, G), U = m.geometry.attributes.uv, uv = this.orn.damask; for (let i = 0; i < U.count; i += 6) { for (let j = 0; j < 6; j++) { const q = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]][j]; U.setXY(i + j, lerp(uv[0], uv[2], q[0]), lerp(uv[1], uv[3], q[1])); } } U.needsUpdate = true; }
  },
  uvOf(key, corner) { const u = this.orn[key]; return [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]][corner]; },
  // ---------- the concession stand ----------
  concession() {
    const C = CN, K = C.counter, Bk = C.back, FY = C.FY, G = this.inside;
    const w = new PBRBuilder(), lt = new PBRBuilder(), sg = new PBRBuilder(), gl = new PBRBuilder(), cd = new PBRBuilder();
    const wood = _c('#3e2214'), gold = _c('#c89a44'), granite = _c('#1e1a1c'), steel = _c('#b8bcc0'), red = _c('#b81e26'), dark = _c('#141212'), white = _c('#ffffff');
    const yT = FY + K.h;
    // the counter: a dark base, the candy case's glass front (the candy behind it on its shelves), granite on top
    w.box(K.x0, K.x1, FY, FY + 0.16, K.z0, K.z1, dark, [0.4, 0]);
    w.box(K.x0, K.x0 + 0.12, FY, yT - 0.05, K.z0, K.z1, wood, [0.3, 0]);
    for (const z of [K.z0, K.z1]) w.box(K.x0, K.x1, FY, yT - 0.05, z - (z === K.z0 ? 0 : 0.08), z + (z === K.z0 ? 0.08 : 0), wood, [0.3, 0]);
    w.box(K.x0 - 0.05, K.x1 + 0.06, yT - 0.05, yT, K.z0 - 0.05, K.z1 + 0.05, granite, [0.12, 0.05]);
    for (const y of [FY + 0.42, FY + 0.7]) w.box(K.x0 + 0.12, K.x1 - 0.04, y, y + 0.015, K.z0 + 0.08, K.z1 - 0.08, _c('#e8e8e8'), RM.metal);
    for (const [y0, y1] of [[FY + 0.18, FY + 0.42], [FY + 0.44, FY + 0.7]]) {
      const n = Math.round((K.z1 - K.z0) / 2.6);
      for (let k = 0; k < n; k++) { const z0 = K.z0 + 0.1 + k * (K.z1 - K.z0 - 0.2) / n, z1 = z0 + (K.z1 - K.z0 - 0.2) / n; MarketGfx.face(cd, [1, 0, 0], [K.x1 - 0.2, y0, z1], z1 - z0, y1 - y0, white, [0.5, 0], this.sg.candy); }
    }
    gl.quadOut([K.x1 - 0.01, FY + 0.16, K.z0 + 0.08], [K.x1 - 0.01, FY + 0.16, K.z1 - 0.08], [K.x1 - 0.01, yT - 0.06, K.z1 - 0.08], [K.x1 - 0.01, yT - 0.06, K.z0 + 0.08], white, [0.05, 0.9], [1, 0, 0]);
    lt.box(K.x1 - 0.18, K.x1 - 0.1, yT - 0.1, yT - 0.06, K.z0 + 0.1, K.z1 - 0.1, _c('#fff4e0'), [0, 0]);
    // the popcorn machine on the north end: a red-framed glass case full of light and popcorn, its kettle, its sign
    { const x0 = K.x0 + 0.08, x1 = K.x1 - 0.08, z0 = K.z0 + 0.15, z1 = z0 + 0.95, y0 = yT, y1 = yT + 0.95;
      w.box(x0, x1, y0, y0 + 0.12, z0, z1, red, [0.3, 0.2]); w.box(x0, x1, y1 - 0.1, y1, z0, z1, red, [0.3, 0.2]);
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) w.box(x - 0.025, x + 0.025, y0, y1, z - 0.025, z + 0.025, red, [0.3, 0.2]);
      gl.quadOut([x1, y0 + 0.12, z0], [x1, y0 + 0.12, z1], [x1, y1 - 0.1, z1], [x1, y1 - 0.1, z0], white, [0.05, 0.9], [1, 0, 0]);
      for (const z of [z0, z1]) gl.quadOut([x0, y0 + 0.12, z], [x1, y0 + 0.12, z], [x1, y1 - 0.1, z], [x0, y1 - 0.1, z], white, [0.05, 0.9], [0, 0, z === z0 ? -1 : 1]);
      // the popcorn: a heap of puffs
      const R = mulberry32(41); const pg = new THREE.IcosahedronGeometry(0.03, 0);
      for (let i = 0; i < 260; i++) { const u = R(), v = R(), x = lerp(x0 + 0.05, x1 - 0.05, u), z = lerp(z0 + 0.05, z1 - 0.05, v), hh = 0.32 * (1 - Math.pow(Math.abs(u - 0.5) * 2, 2)) * (1 - Math.pow(Math.abs(v - 0.5) * 2, 3)), y = y0 + 0.12 + R() * hh;
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 3, R() * 3, R() * 3)), new THREE.Vector3(1 + R() * 0.6, 0.8 + R() * 0.4, 1 + R() * 0.5));
        lt.geo(pg, m, _c(R() < 0.2 ? '#ffe08a' : '#fff4d8'), [0, 0]); }
      w.cyl((x0 + x1) / 2, (z0 + z1) / 2, 0.16, 0.14, y1 - 0.32, y1 - 0.14, steel, RM.metal, 14);
      w.box((x0 + x1) / 2 - 0.01, (x0 + x1) / 2 + 0.01, y1 - 0.14, y1 - 0.1, (z0 + z1) / 2 - 0.01, (z0 + z1) / 2 + 0.01, steel, RM.metal);
      lt.box(x0 + 0.05, x1 - 0.05, y1 - 0.13, y1 - 0.11, z0 + 0.05, z1 - 0.05, _c('#fff0c0'), [0, 0]);
      MarketGfx.face(sg, [1, 0, 0], [x1 + 0.01, y1, z1 + 0.05], z1 - z0 + 0.1, 0.3, white, [0.5, 0], this.sg.popcorn);
      w.box(x0, x1, y1, y1 + 0.3, z0 - 0.05, z1 + 0.05, red, [0.3, 0.2]); }
    // the tills, the napkins and straws
    for (const z of [437.0, 440.0]) { w.box(K.x0 + 0.25, K.x0 + 0.55, yT, yT + 0.08, z - 0.2, z + 0.2, dark, [0.3, 0.2]); w.box(K.x0 + 0.38, K.x0 + 0.42, yT + 0.08, yT + 0.36, z - 0.02, z + 0.02, dark, RM.metal);
      w.box(K.x0 + 0.33, K.x0 + 0.45, yT + 0.32, yT + 0.58, z - 0.2, z + 0.2, dark, [0.3, 0.2]); lt.box(K.x0 + 0.455, K.x0 + 0.46, yT + 0.35, yT + 0.55, z - 0.18, z + 0.18, _c('#9ad0ff'), [0, 0]); }
    for (const z of [443.4, 444.6]) { w.box(K.x1 - 0.35, K.x1 - 0.15, yT, yT + 0.22, z - 0.12, z + 0.12, steel, RM.metal); }
    // the back counter: the soda fountain (its lit logo, the taps), the hot dog roller, stacks of cups and buckets
    const bT = FY + 0.95;
    w.box(Bk.x0, Bk.x1, FY, bT, K.z0 - 0.4, K.z1 + 0.4, wood, [0.3, 0]); w.box(Bk.x0, Bk.x1 + 0.04, bT, bT + 0.04, K.z0 - 0.42, K.z1 + 0.42, granite, [0.12, 0.05]);
    { const z0 = 441.6, z1 = 443.2, y0 = bT + 0.04, y1 = y0 + 0.8;
      w.box(Bk.x0, Bk.x1, y0, y1, z0, z1, steel, RM.metal);
      MarketGfx.face(sg, [1, 0, 0], [Bk.x1 + 0.005, y0 + 0.38, z1 - 0.05], z1 - z0 - 0.1, 0.38, white, [0.5, 0], this.sg.fizz);
      for (let k = 0; k < 6; k++) { const z = z0 + 0.15 + k * 0.26; w.box(Bk.x1, Bk.x1 + 0.06, y0 + 0.24, y0 + 0.32, z - 0.04, z + 0.04, dark, RM.metal); }
      w.box(Bk.x1 - 0.02, Bk.x1 + 0.12, y0, y0 + 0.03, z0 + 0.05, z1 - 0.05, dark, RM.metal); }
    { const z0 = 437.4, z1 = 438.6, y0 = bT + 0.04;
      w.box(Bk.x0 + 0.05, Bk.x1, y0, y0 + 0.08, z0, z1, steel, RM.metal);
      for (let k = 0; k < 8; k++) { const x = Bk.x0 + 0.12 + (k % 4) * 0.09; lt.cyl(x, (z0 + z1) / 2 - 0.2 + Math.floor(k / 4) * 0.4, 0.022, 0.022, y0 + 0.08, y0 + 0.12, _c('#d8784a'), [0, 0], 8); }
      w.box(Bk.x0 + 0.05, Bk.x1, y0 + 0.35, y0 + 0.4, z0, z1, steel, RM.metal); }
    for (let k = 0; k < 5; k++) { const z = 435.0 + k * 0.32, y0 = bT + 0.04, big = k < 2; w.cyl(Bk.x0 + 0.27, z, big ? 0.12 : 0.05, big ? 0.09 : 0.04, y0, y0 + (big ? 0.45 : 0.5), big ? red : _c('#e8e8e8'), RM.plastic, 12); }
    for (let k = 0; k < 3; k++) w.cyl(Bk.x0 + 0.27, 444.0 + k * 0.3, 0.05, 0.04, bT + 0.04, bT + 0.55, _c('#1a6ad8'), RM.plastic, 12);
    // the menu board over it all, REFRESHMENTS over the board
    const wx = C.lobby.x0 + 0.03;
    w.box(wx - 0.03, wx + 0.05, FY + 2.05, FY + 4.52, K.z0 - 0.65, K.z1 + 0.65, _c('#0e0c0c'), [0.4, 0]);
    MarketGfx.face(sg, [1, 0, 0], [wx + 0.06, FY + 2.15, K.z1 + 0.6], K.z1 - K.z0 + 1.2, 2.32, white, [0.5, 0], this.sg.menu);
    MarketGfx.face(sg, [1, 0, 0], [wx + 0.02, FY + 4.62, 446.0], 12.0, 1.5, white, [0.5, 0], this.sg.refresh);
    w.box(wx, wx + 0.1, FY + 2.0, FY + 2.07, K.z0 - 0.68, K.z1 + 0.68, gold, RM.metal); w.box(wx, wx + 0.1, FY + 4.5, FY + 4.57, K.z0 - 0.68, K.z1 + 0.68, gold, RM.metal);
    this.add(w, this.lob, false, G); this.add(lt, this.glowB, false, G); this.add(sg, this.sgLob, false, G); this.add(cd, this.sgLob, false, G);
    const gm = this.add(gl, this.glass, false, G); gm.renderOrder = 2;
  },
  // ---------- the corridors ----------
  corridors() {
    const C = CN, FY = C.FY, G = this.inside, w = new PBRBuilder(), lt = new PBRBuilder(), sg = new PBRBuilder(), ps = new PBRBuilder(), au = new PBRBuilder(), sc = new PBRBuilder();
    const wood = _c('#3e2214'), red = _c('#7a1820'), cream = _c('#efe4cc'), gold = _c('#c89a44'), white = _c('#ffffff'), velvet = _c('#6a0c14');
    const cH = FY + 3.2, A = C.aud, [d0, d1] = C.corDoor;
    for (const [K, outerZ, n] of [[C.corN, C.corN.z0, 1], [C.corS, C.corS.z1, -1]]) {
      const innerZ = n > 0 ? A.z0 - C.ti : A.z1 + C.ti;
      // the ceiling, the end wall, both side walls (the inner one with the way into the auditorium)
      w.quadOut([K.x0, cH, K.z0], [K.x1, cH, K.z0], [K.x1, cH, K.z1], [K.x0, cH, K.z1], cream, RM.stucco, [0, -1, 0]);
      w.quadOut([K.x0, FY, K.z0], [K.x0, FY, K.z1], [K.x0, cH, K.z1], [K.x0, cH, K.z0], red, RM.fabric, [1, 0, 0]);
      const side = (z, nn, gaps) => {
        let x = K.x0;
        for (const [g0, g1] of gaps.concat([[K.x1, K.x1]])) {
          if (g0 > x) { w.quadOut([x, FY, z], [g0, FY, z], [g0, FY + 1.1, z], [x, FY + 1.1, z], wood, [0.35, 0], [0, 0, nn]); w.quadOut([x, FY + 1.1, z], [g0, FY + 1.1, z], [g0, cH, z], [x, cH, z], red, RM.fabric, [0, 0, nn]); }
          if (g1 > g0) w.quadOut([g0, FY + 2.6, z], [g1, FY + 2.6, z], [g1, cH, z], [g0, cH, z], red, RM.fabric, [0, 0, nn]);
          x = g1;
        }
        w.box(K.x0, K.x1, FY + 1.08, FY + 1.13, Math.min(z, z + nn * 0.03), Math.max(z, z + nn * 0.03), gold, RM.metal);
      };
      side(outerZ, n, []); side(innerZ, -n, [[d0, d1]]);
      // the way in: the opening's frame, velvet curtains tied back either side of it
      w.box(d0 - 0.12, d0, FY, FY + 2.7, Math.min(innerZ, innerZ - n * 0.1), Math.max(innerZ, innerZ - n * 0.1), gold, RM.metal);
      w.box(d1, d1 + 0.12, FY, FY + 2.7, Math.min(innerZ, innerZ - n * 0.1), Math.max(innerZ, innerZ - n * 0.1), gold, RM.metal);
      w.box(d0 - 0.12, d1 + 0.12, FY + 2.6, FY + 2.72, Math.min(innerZ, innerZ - n * 0.1), Math.max(innerZ, innerZ - n * 0.1), gold, RM.metal);
      for (const [x0, x1] of [[d0, d0 + 0.35], [d1 - 0.35, d1]]) w.box(x0, x1, FY, FY + 2.6, Math.min(innerZ - n * 0.12, innerZ - n * 0.3), Math.max(innerZ - n * 0.12, innerZ - n * 0.3), velvet, RM.fabric);
      // (and the opening's sides through the wall)
      for (const x of [d0, d1]) au.quadOut([x, FY, A.z0 - C.ti], [x, FY, A.z0], [x, FY + 2.6, A.z0], [x, FY + 2.6, A.z0 - C.ti], _c('#2a1a1e'), RM.fabric, [x === d0 ? 1 : -1, 0, 0]);
      // sconces along both walls, posters along the outer one
      for (let x = K.x0 + 2.5; x < K.x1 - 1; x += 4) for (const [z, nn] of [[outerZ, n], [innerZ, -n]]) {
        if (z === innerZ && x > d0 - 1 && x < d1 + 1) continue;
        MarketGfx.face(sc, [0, 0, nn], [x - nn * 0.25, FY + 2.2, z + nn * 0.12], 0.5, 0.34, white, [0, 0], this.orn.sconce);
        w.box(x - 0.04, x + 0.04, FY + 2.1, FY + 2.25, Math.min(z, z + nn * 0.12), Math.max(z, z + nn * 0.12), gold, RM.metal);
      }
      let k = n > 0 ? 3 : 5;
      for (let x = K.x0 + 4.5; x < K.x1 - 2; x += 4) { MarketGfx.face(ps, [0, 0, n], [x - n * 0.55, FY + 1.3, outerZ + n * 0.03], 1.1, 1.65, white, [0.5, 0], this.post.list[k++ % 8]); }
    }
    this.add(w, this.lob, false, G); this.add(lt, this.glowB, false, G); this.add(sg, this.sgLob, false, G); this.add(ps, this.postMat, false, G); this.add(au, this.aud, false, G); this.add(sc, this.sconceLob, false, G);
  },
  // ---------- the auditorium ----------
  auditorium() {
    const C = CN, A = C.aud, FY = C.FY, G = this.inside, R = C.rows, top = FY + R * C.rise, CL = 11.8;
    const fl = new PBRBuilder(), w = new PBRBuilder(), fb = new PBRBuilder(), lt = new PBRBuilder(), st = new PBRBuilder(), sg = new PBRBuilder(), ceil = new PBRBuilder(), orn = new PBRBuilder();
    const dark = _c('#2a1a1e'), black = _c('#0c0a0a'), gold = _c('#b8913c'), white = _c('#ffffff'), carpet = _c('#ffffff'), wood = _c('#3e2214');
    const UP = [0, 1, 0], DN = [0, -1, 0], E = [1, 0, 0], Wv = [-1, 0, 0], S = [0, 0, 1], N = [0, 0, -1];
    const xr = r => C.row0 + r * C.rowD, yr = r => FY + r * C.rise;
    // the floor in front of the rows (to the stage), the tiers (the seats' blocks), the top behind the last row
    fl.quadOut([A.x0, FY + 0.004, A.z0], [C.row0, FY + 0.004, A.z0], [C.row0, FY + 0.004, A.z1], [A.x0, FY + 0.004, A.z1], carpet, [0.95, 0], UP);
    const blocks = [[A.z0, C.aisles[0][0]], [C.aisles[0][1], C.aisles[1][0]], [C.aisles[1][1], C.aisles[2][0]], [C.aisles[2][1], A.z1]];
    const seatBlocks = [[C.aisles[0][1], C.aisles[1][0]], [C.aisles[1][1], C.aisles[2][0]]];
    for (let r = 0; r < R; r++) {
      const x0 = xr(r), x1 = xr(r + 1), y = yr(r) + 0.004;
      for (const [z0, z1] of seatBlocks) fl.quadOut([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], carpet, [0.95, 0], UP);
      // (the strips between the side aisles and the walls: the seats' blocks don't reach them; a plain tier)
      for (const [z0, z1] of [blocks[0], blocks[3]]) fl.quadOut([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], carpet, [0.95, 0], UP);
      // its riser at the front (in the blocks: the aisles have their own steps)
      if (r > 0) for (const [z0, z1] of seatBlocks.concat([blocks[0], blocks[3]])) w.quadOut([x0, yr(r - 1), z0], [x0, yr(r - 1), z1], [x0, yr(r), z1], [x0, yr(r), z0], dark, RM.fabric, Wv);
    }
    fl.quadOut([xr(R), top + 0.004, A.z0], [A.x1, top + 0.004, A.z0], [A.x1, top + 0.004, A.z1], [xr(R), top + 0.004, A.z1], carpet, [0.95, 0], UP);
    for (const [z0, z1] of seatBlocks.concat([blocks[0], blocks[3]])) w.quadOut([xr(R), yr(R - 1), z0], [xr(R), yr(R - 1), z1], [xr(R), top, z1], [xr(R), top, z0], dark, RM.fabric, Wv);
    // the aisles: two steps a row, a light at each end of every step's nose
    const stepY = C.rise / 2, stepX = C.rowD / 2;
    for (const [z0, z1] of C.aisles) {
      for (let r = 0; r < R; r++) for (let s = 0; s < 2; s++) {
        const x0 = xr(r) + s * stepX, x1 = x0 + stepX, y = yr(r) + s * stepY;
        fl.quadOut([x0, y + 0.006, z0], [x1, y + 0.006, z0], [x1, y + 0.006, z1], [x0, y + 0.006, z1], carpet, [0.95, 0], UP);
        if (r + s > 0) { w.quadOut([x0, y - stepY, z0], [x0, y - stepY, z1], [x0, y, z1], [x0, y, z0], dark, RM.fabric, Wv);
          st.box(x0 - 0.012, x0 + 0.004, y - 0.03, y - 0.01, z0 + 0.04, z0 + 0.16, _c('#ffc870'), [0, 0]); st.box(x0 - 0.012, x0 + 0.004, y - 0.03, y - 0.01, z1 - 0.16, z1 - 0.04, _c('#ffc870'), [0, 0]); }
        // (where a step stands higher than the tier beside it: its side)
        if (s === 1) for (const z of [z0, z1]) w.quadOut([x0, yr(r), z], [x1, yr(r), z], [x1, y, z], [x0, y, z], dark, RM.fabric, [0, 0, z === z0 ? -1 : 1]);
      }
      // the nosing strips (brass) on the steps
      for (let r = 0; r < R; r++) for (let s = 0; s < 2; s++) { if (r + s === 0) continue; const x0 = xr(r) + s * stepX, y = yr(r) + s * stepY; w.box(x0 - 0.01, x0 + 0.05, y, y + 0.008, z0, z1, gold, RM.metal); }
    }
    // the walls: dark fabric panels between thin gold strips, a gold cornice, the cove up to the ceiling; the way in
    // from each corridor; the back wall with the booth's windows
    const panelWall = (z, n, gaps) => {
      let x = A.x0;
      for (const [g0, g1, gh] of gaps.concat([[A.x1, A.x1, 0]])) {
        if (g0 > x) fb.quadOut([x, FY, z], [g0, FY, z], [g0, 9.8, z], [x, 9.8, z], white, RM.fabric, [0, 0, n]);
        if (g1 > g0) fb.quadOut([g0, gh, z], [g1, gh, z], [g1, 9.8, z], [g0, 9.8, z], white, RM.fabric, [0, 0, n]);
        x = g1;
      }
      for (let px = A.x0 + 1.4; px < A.x1; px += 1.4) w.box(px - 0.02, px + 0.02, FY, 9.8, Math.min(z, z + n * 0.02), Math.max(z, z + n * 0.02), gold, RM.metal);
      w.box(A.x0, A.x1, 9.8, 10.1, Math.min(z, z + n * 0.18), Math.max(z, z + n * 0.18), gold, RM.metal);
      w.quadOut([A.x0, 10.1, z + n * 0.18], [A.x1, 10.1, z + n * 0.18], [A.x1, CL, z + n * 1.2], [A.x0, CL, z + n * 1.2], _c('#1c2a4a'), RM.stucco, [0, -0.6, n]);
      lt.box(A.x0, A.x1, 10.1, 10.14, Math.min(z + n * 0.05, z + n * 0.16), Math.max(z + n * 0.05, z + n * 0.16), _c('#8ab0ff'), [0, 0]);
    };
    panelWall(A.z0, 1, [[C.corDoor[0], C.corDoor[1], FY + 2.6]]); panelWall(A.z1, -1, [[C.corDoor[0], C.corDoor[1], FY + 2.6]]);
    // the back wall (above the top's floor), the booth's three windows, the cove
    { const x = A.x1, B2 = C.booth;
      const ports = [[437.6, 438.4, 8.3, 8.9], [439.4, 440.6, 8.2, 9.0], [441.6, 442.4, 8.3, 8.9]];
      fb.quadOut([x, top, A.z0], [x, top, A.z1], [x, 8.2, A.z1], [x, 8.2, A.z0], white, RM.fabric, Wv);
      fb.quadOut([x, 9.0, A.z0], [x, 9.0, A.z1], [x, 9.8, A.z1], [x, 9.8, A.z0], white, RM.fabric, Wv);
      let z = A.z0;
      for (const [z0, z1, y0, y1] of ports) { fb.quadOut([x, 8.2, z], [x, 8.2, z0], [x, 9.0, z0], [x, 9.0, z], white, RM.fabric, Wv); if (y0 > 8.2) fb.quadOut([x, 8.2, z0], [x, 8.2, z1], [x, y0, z1], [x, y0, z0], white, RM.fabric, Wv); if (y1 < 9.0) fb.quadOut([x, y1, z0], [x, y1, z1], [x, 9.0, z1], [x, 9.0, z0], white, RM.fabric, Wv); w.quadOut([x + 0.3, y0, z0], [x + 0.3, y0, z1], [x + 0.3, y1, z1], [x + 0.3, y1, z0], black, [0.6, 0], Wv); for (const zz of [z0, z1]) w.quadOut([x, y0, zz], [x + 0.3, y0, zz], [x + 0.3, y1, zz], [x, y1, zz], black, [0.6, 0], [0, 0, zz === z0 ? 1 : -1]); z = z1; }
      fb.quadOut([x, 8.2, z], [x, 8.2, A.z1], [x, 9.0, A.z1], [x, 9.0, z], white, RM.fabric, Wv);
      w.box(x - 0.18, x, 9.8, 10.1, A.z0, A.z1, gold, RM.metal);
      w.quadOut([x - 0.18, 10.1, A.z0], [x - 0.18, 10.1, A.z1], [x - 1.2, CL, A.z1], [x - 1.2, CL, A.z0], _c('#1c2a4a'), RM.stucco, [-1, -0.6, 0]);
      for (let pz = A.z0 + 1.4; pz < A.z1; pz += 1.4) w.box(x - 0.02, x, top, 9.8, pz - 0.02, pz + 0.02, gold, RM.metal);
      void B2; }
    // the screen end: the wall behind it all, black
    w.quadOut([A.x0, FY, A.z0], [A.x0, FY, A.z1], [A.x0, CL, A.z1], [A.x0, CL, A.z0], black, [0.9, 0], E);
    w.quadOut([A.x0, 10.1, A.z0], [A.x0, 10.1, A.z1], [A.x0 + 1.2, CL, A.z1], [A.x0 + 1.2, CL, A.z0], _c('#1c2a4a'), RM.stucco, [1, -0.6, 0]);
    // sconces up the side walls (fans of light, dimmed with the house lights), the speakers, EXIT over the ways in
    for (const x of [746.0, 750.5, 755.0]) for (const [z, n] of [[A.z0, 1], [A.z1, -1]]) {
      const y = 6.6;
      w.box(x - 0.06, x + 0.06, y - 0.4, y, Math.min(z, z + n * 0.12), Math.max(z, z + n * 0.12), gold, RM.metal);
      MarketGfx.face(orn, [0, 0, n], [x - n * 0.45, y - 0.2, z + n * 0.13], 0.9, 0.62, white, [0, 0], this.orn.sconce);
    }
    for (const x of [745.5, 749.5, 753.5, 757.5]) for (const [z, n] of [[A.z0, 1], [A.z1, -1]]) w.box(x - 0.22, x + 0.22, 8.4, 9.05, Math.min(z, z + n * 0.3), Math.max(z, z + n * 0.3), _c('#141416'), [0.6, 0.1]);
    for (const [z, n] of [[A.z0, 1], [A.z1, -1]]) MarketGfx.face(sg, [0, 0, n], [(C.corDoor[0] + C.corDoor[1]) / 2 - n * 0.35, FY + 2.8, z + n * 0.03], 0.7, 0.26, white, [0.5, 0], this.sg.exit);
    // row letters on the seat ends along the middle aisle
    for (let r = 0; r < Math.min(R, 8); r++) for (const z of [C.aisles[1][0] - 0.02, C.aisles[1][1] + 0.02]) { const x = xr(r) + 0.66, y = yr(r) + 0.72; MarketGfx.face(sg, [0, 0, z < 440 ? 1 : -1], [x + (z < 440 ? -0.07 : 0.07), y, z], 0.14, 0.14, white, [0.5, 0], this.sg.rowA(r)); }
    // the ceiling: the night sky
    ceil.quadOut([A.x0 + 1.2, CL, A.z0 + 1.2], [A.x1 - 1.2, CL, A.z0 + 1.2], [A.x1 - 1.2, CL, A.z1 - 1.2], [A.x0 + 1.2, CL, A.z1 - 1.2], white, [0.9, 0], DN);
    { const g = ceil.build(), U = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < U.count; i++) U.setXY(i, (P.getX(i) - A.x0) / (A.x1 - A.x0), (P.getZ(i) - A.z0) / (A.z1 - A.z0)); const m = new THREE.Mesh(g, this.starMat); m.matrixAutoUpdate = false; G.add(m); }
    this.add(fl, this.audCarpet, false, G); this.add(w, this.aud, false, G); this.add(lt, this.houseB, false, G); this.add(st, this.stepB, false, G); this.add(sg, this.sgLob, false, G);
    // (the panels: the fabric's colour, the gold strips between them)
    const fm = this.add(fb, this.aud, false, G); { const C2 = fm.geometry.attributes.color; for (let i = 0; i < C2.count; i++) C2.setXYZ(i, 0.11, 0.045, 0.06); C2.needsUpdate = true; }
    // the sconces' fans: lit glass, dimmed with the house lights
    this.sconceMat = this.basic(this.orn.tex); this.add(orn, this.sconceMat, false, G);
  },
  // ---------- the seats ----------
  seats() {
    const C = CN, G = this.inside, red = _c('#8a1622'), redD = _c('#6a0e18'), shell = _c('#1c1a1c'), black = _c('#121212');
    // one seat (facing -x, on the floor at its middle): the cushion, the back leaning back, a rounded top
    const sb = new PBRBuilder();
    sb.box(-0.26, 0.2, 0.36, 0.44, -0.24, 0.24, shell, [0.5, 0.1]);
    sb.box(-0.25, 0.19, 0.44, 0.52, -0.23, 0.23, red, RM.fabric);
    sb.box(-0.27, -0.2, 0.42, 0.5, -0.235, 0.235, redD, RM.fabric);
    { const m = new THREE.Matrix4().makeRotationZ(-0.2).setPosition(0.26, 0.5, 0);
      const bx = new THREE.BoxGeometry(0.1, 0.62, 0.48).translate(0, 0.31, 0), sh = new THREE.BoxGeometry(0.05, 0.64, 0.5).translate(0.07, 0.31, 0);
      sb.geo(bx.toNonIndexed(), m, red, RM.fabric); sb.geo(sh.toNonIndexed(), m, shell, [0.5, 0.1]);
      const cap = new THREE.CylinderGeometry(0.075, 0.075, 0.5, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0.02, 0.62, 0);
      sb.geo(cap.toNonIndexed(), m, red, RM.fabric); }
    const sg = sb.build();
    const seat = new THREE.InstancedMesh(sg, this.seatMat, C.seats.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), One = new THREE.Vector3(1, 1, 1);
    C.seats.forEach((s, i) => { M.compose(V.set(s.x - 0.03, s.y, s.z), Q.identity(), One); seat.setMatrixAt(i, M); });
    seat.receiveShadow = true; G.add(seat);
    // the armrests between them (a standard to the floor, the rest on top, a cup holder at the front)
    const ab = new PBRBuilder();
    ab.box(-0.16, 0.3, 0, 0.58, -0.025, 0.025, shell, [0.5, 0.1]);
    ab.box(-0.3, 0.3, 0.58, 0.64, -0.045, 0.045, black, [0.35, 0.05]);
    ab.cyl(-0.36, 0, 0.05, 0.05, 0.54, 0.64, black, [0.35, 0.05], 10, false);
    ab.cyl(-0.36, 0, 0.04, 0.04, 0.56, 0.635, _c('#050505'), [0.5, 0], 10, true);
    const ag = ab.build(), pts = [];
    for (let r = 0; r < C.rows; r++) for (const [z0, z1] of C.blocks) for (let k = 0; k <= 14; k++) pts.push([C.row0 + r * C.rowD + 0.75, C.FY + r * C.rise, z0 + k * C.seatW]);
    const arms = new THREE.InstancedMesh(ag, this.seatMat, pts.length);
    pts.forEach((p, i) => { M.compose(V.set(p[0], p[1], p[2]), Q.identity(), One); arms.setMatrixAt(i, M); });
    arms.receiveShadow = true; G.add(arms);
    this.seatMesh = seat; this.armMesh = arms;
  },
  // ---------- the proscenium, the curtains, the screen ----------
  proscenium() {
    const C = CN, A = C.aud, Sc = C.screen, FY = C.FY, G = this.inside, w = new PBRBuilder(), orn = new PBRBuilder(), lt = new PBRBuilder();
    const cream = _c('#e8d8b4'), gold = _c('#c89a44'), black = _c('#060606'), white = _c('#ffffff'), E = [1, 0, 0];
    const fx = 738.45, oz0 = 431.2, oz1 = 448.8, oy0 = FY + 0.5, oy1 = 9.4;
    // the stage: black, a gold nosing
    w.box(A.x0, 738.5, FY, FY + 0.5, Sc.z0 - 0.5, Sc.z1 + 0.5, black, [0.7, 0]);
    w.box(738.45, 738.55, FY + 0.46, FY + 0.5, Sc.z0 - 0.5, Sc.z1 + 0.5, gold, RM.metal);
    // the frame round the opening: three steps back toward it, cream with gold edges, the sunburst crest on top
    const frame = (d, inset, col) => {
      const x = fx - d, z0 = oz0 - inset, z1 = oz1 + inset, y1 = oy1 + inset;
      w.box(x - 0.15, x, oy0 - 0.5, y1, z0 - 0.5, z0, col, RM.stucco); w.box(x - 0.15, x, oy0 - 0.5, y1, z1, z1 + 0.5, col, RM.stucco); w.box(x - 0.15, x, y1 - 0.5, y1, z0, z1, col, RM.stucco);
    };
    frame(0, 0.9, cream); frame(0.15, 0.5, gold); frame(0.3, 0.1, cream);
    // (the frame's outer flanks back to the side walls)
    w.box(fx - 0.6, fx, FY, 10.2, A.z0, oz0 - 0.9 - 0.5, cream, RM.stucco); w.box(fx - 0.6, fx, FY, 10.2, oz1 + 0.9 + 0.5, A.z1, cream, RM.stucco);
    w.box(fx - 0.6, fx, oy1 + 0.9, 10.2, oz0 - 1.4, oz1 + 1.4, cream, RM.stucco);
    MarketGfx.face(orn, E, [fx + 0.01, 9.55, 443.0], 6.0, 0.62, white, RM.stucco, this.orn.frieze);
    // the masking round the screen (black velvet), the screen itself (its own mesh: it plays the film)
    w.quadOut([Sc.x - 0.02, 1.2, oz0], [Sc.x - 0.02, 1.2, oz1], [Sc.x - 0.02, oy1, oz1], [Sc.x - 0.02, oy1, oz0], black, [1, 0], E);
    // the valance: a swagged red pelmet across the top of the opening, gold fringe
    const velvet = _c('#7a0c16');
    for (let k = 0; k < 6; k++) { const z0 = oz0 + k * (oz1 - oz0) / 6, z1 = z0 + (oz1 - oz0) / 6, zm = (z0 + z1) / 2;
      w.quadOut([fx - 0.4, oy1, z0], [fx - 0.4, oy1, z1], [fx - 0.35, oy1 - 0.55, zm + 1.0], [fx - 0.35, oy1 - 0.55, zm - 1.0], velvet, RM.fabric, E);
      w.box(fx - 0.38, fx - 0.33, oy1 - 0.6, oy1 - 0.55, zm - 1.0, zm + 1.0, gold, RM.metal); }
    this.add(w, this.aud, false, G); this.add(orn, this.audOrn, false, G);
    // the screen: 04u's CinemaScreen draws on it
    { const g = new THREE.PlaneGeometry(Sc.z1 - Sc.z0, Sc.y1 - Sc.y0).rotateY(Math.PI / 2).translate(Sc.x, (Sc.y0 + Sc.y1) / 2, (Sc.z0 + Sc.z1) / 2);
      const m = new THREE.Mesh(g, CinemaScreen.material()); m.matrixAutoUpdate = false; G.add(m); this.screen = m; }
    // the curtains: two halves of red velvet in deep folds, drawn back to the sides when the show starts
    this.curtains = [];
    for (const side of [-1, 1]) {
      const nu = 64, nv = 6, pos = new Float32Array((nu + 1) * (nv + 1) * 3), idx = [];
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(side > 0 ? idx : idx.map((v, k) => idx[k - (k % 3) + 2 - (k % 3)]));
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Array((nu + 1) * (nv + 1) * 3).fill(0).map((_, k) => [0.42, 0.025, 0.05][k % 3]), 3));
      g.setAttribute('aRM', new THREE.Float32BufferAttribute(new Array((nu + 1) * (nv + 1) * 2).fill(0).map((_, k) => k % 2 ? 0 : 0.88), 2));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((nu + 1) * (nv + 1) * 2).fill(0), 2));
      const m = new THREE.Mesh(g, this.curtainMat()); m.frustumCulled = false; G.add(m);
      this.curtains.push({ m, side, nu, nv, y0: oy0, y1: oy1 - 0.3, zc: (oz0 + oz1) / 2, zs: side < 0 ? oz0 : oz1, x: 738.15 });
    }
    this.setCurtains(0, true);
    // the lights in the cove along the top of the proscenium
    lt.box(fx - 0.9, fx - 0.6, 10.15, 10.2, oz0, oz1, _c('#ffcf9a'), [0, 0]);
    this.add(lt, this.houseB, false, G);
  },
  // velvet: lit by the room (its folds catch it), and by the footlights along the stage, brightest at the bottom
  curtainMat() {
    if (this._cm) return this._cm;
    const m = pbrMaterial({ key: 'cnCurt' }), base = m.onBeforeCompile, U = this.uHouse;
    m.onBeforeCompile = sh => { base(sh); sh.uniforms.uHouse = U;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCY;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvCY = (modelMatrix * vec4(transformed, 1.0)).y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHouse; varying float vCY;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uHouse * (0.25 + 1.6 * exp(-(vCY - 0.6) * 0.55)) * vec3(1.0, 0.8, 0.65);'); };
    m.customProgramCacheKey = () => 'pbr-cnCurt-f';
    return (this._cm = m);
  },
  // the curtains at k open (0 closed across the screen, 1 bunched at the sides)
  setCurtains(k, force) {
    if (!force && Math.abs(k - this.curtainK) < 0.002) return;
    this.curtainK = k;
    for (const Cu of this.curtains) {
      const P = Cu.m.geometry.attributes.position, nu = Cu.nu, nv = Cu.nv;
      const wClosed = Math.abs(Cu.zs - Cu.zc), w = lerp(wClosed, 1.3, k), folds = 11, amp = lerp(0.07, 0.16, k);
      for (let i = 0; i <= nu; i++) {
        const u = i / nu, z = Cu.zs + (Cu.zc - Cu.zs) * u * w / wClosed;
        const x = Cu.x + amp * Math.sin(u * folds * TAU) * (0.6 + 0.4 * u) + 0.02 * k;
        for (let j = 0; j <= nv; j++) { const v = j / nv, y = lerp(Cu.y0, Cu.y1, v); const sag = k * 0.12 * Math.sin(v * Math.PI) * (1 - u); P.setXYZ(i * (nv + 1) + j, x + sag, y, z); }
      }
      P.needsUpdate = true; Cu.m.geometry.computeVertexNormals(); Cu.m.geometry.computeBoundingSphere();
    }
  },
  // ---------- the booth: its windows, the projector's glow, the beam through the dark ----------
  booth() {
    const C = CN, G = this.inside, x = C.aud.x1 + 0.28, lt = new PBRBuilder();
    lt.box(x - 0.02, x, 8.45, 8.75, 439.85, 440.15, _c('#ffffff'), [0, 0]);
    this.lens = this.add(lt, new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x000000 }), false, G);
    // the beam: from the port to the screen's corners, brightest down its middle, motes drifting in it
    const Sc = C.screen, a = [x - 0.05, 8.6, 440], cs = [[Sc.x + 0.05, Sc.y0, Sc.z0], [Sc.x + 0.05, Sc.y0, Sc.z1], [Sc.x + 0.05, Sc.y1, Sc.z1], [Sc.x + 0.05, Sc.y1, Sc.z0]];
    const pos = [], uv = [];
    for (let k = 0; k < 4; k++) { const b = cs[k], c2 = cs[(k + 1) % 4]; pos.push(...a, ...b, ...c2); uv.push(0, 0.5, 1, 0, 1, 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.beamU = { uK: { value: 0 }, uT: Atmos.U.uTime, uCol: { value: new THREE.Color(1, 0.95, 0.85) } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uK, uT; uniform vec3 uCol; varying vec2 vUv; varying vec3 vW;
        float h(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
        void main() {
          float along = vUv.x, near = 1.0 - along;
          float dust = 0.5 + 0.5 * n3(vW * 0.9 + vec3(uT * 0.05, uT * 0.12, 0.0));
          float mote = smoothstep(0.93, 0.98, n3(vW * 16.0 + vec3(0.0, uT * 0.3, uT * 0.1)));
          // (faint: a haze you see best looking along it; nothing right in front of the eye)
          float eye = smoothstep(1.5, 9.0, distance(cameraPosition, vW));
          float a = uK * eye * ((0.006 + 0.03 * near * near) * dust + mote * 0.02);
          gl_FragColor = vec4(uCol * a, 1.0);
        }`,
    });
    m.customProgramCacheKey = () => 'cn-beam';
    const beam = new THREE.Mesh(g, m); beam.frustumCulled = false; beam.renderOrder = 4; beam.visible = false; G.add(beam); this.beam = beam;
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.built) return;
    const n = Time.night || 0, cp = camera.position, open = typeof Cinema !== 'undefined' ? Cinema.isOpen() : true;
    // the signs: bright against the dark; the bulbs chase all the time the place is open (and dim down after)
    const lit = open ? 1 : 0.25;
    this.uChase.value += dt * 5.5 * (open ? 1 : 0);
    this.uSign.value = damp(this.uSign.value || 0, (0.25 + 0.75 * n) * lit, 2, dt);
    this.uWash.value = damp(this.uWash.value || 0, (World.lampOn || 0) * (open ? 0.85 : 0.35), 2, dt);
    for (const m of this.signMats) m.color.setScalar(m === this.boardMat ? lerp(0.95, 0.9, this.uSign.value) : lerp(0.95, 1.15, this.uSign.value));
    for (const m of this.neonMats) m.color.setScalar(lerp(1.0, 2.3, this.uSign.value));
    this.uLobby.value = damp(this.uLobby.value, open ? 0.42 + 0.22 * n : 0.04, 2, dt);
    // the house lights: what the show wants (10zk), the step lights and the sconces with them
    this.uHouse.value = damp(this.uHouse.value, this.houseWant, 1.2, dt);
    const h = this.uHouse.value;
    this.houseB.color.setScalar(0.15 + 1.1 * h); this.stepB.color.setScalar(0.6 + 0.5 * (1 - h)); if (this.sconceMat) this.sconceMat.color.setScalar(0.1 + 1.6 * h);
    this.uStar.value = 0.25 + 0.5 * (1 - h);
    // the curtains, the beam, the projector's lens
    this.curtainOpen = clamp(this.curtainOpen + (this.curtainWant > this.curtainOpen ? 1 : -1) * dt / 7, Math.min(this.curtainOpen, this.curtainWant), Math.max(this.curtainOpen, this.curtainWant));
    this.setCurtains(smooth01(this.curtainOpen));
    this.beamU.uK.value = damp(this.beamU.uK.value, this.beamK, 3, dt);
    this.beam.visible = this.beamU.uK.value > 0.01;
    this.lens.material.color.setScalar(3 * this.beamU.uK.value);
    // the doors: swung open in business hours (shut behind the last of them out)
    for (const D of this.doors) { D.open = clamp(D.open + (open ? 1 : -1) * dt * 0.8, 0, 1); D.g.rotation.y = -D.dir * smooth01(D.open) * Math.PI * 0.5; }
    if (CN.doorBoxes) { const inside = inCinema(Player.x, Player.z); for (const b of CN.doorBoxes) b.dead = open || inside; }
    // inside: drawn when you're anywhere near
    const far = Math.hypot(cp.x - 760, cp.z - 440) > 160;
    this.inside.visible = !far;
  },
};

// ============================================================
// The screen: the film is the city itself, shot from a second camera moving through it (a crane up past the
// marquee, the towers from the air, the avenue at street level...), drawn into a small target while you're in
// the auditorium and the show is on, graded and grained like film; the cards (the ads, the trailers' titles, the
// credits) over it.
// ============================================================
const CinemaScreen = {
  rt: null, cam: null, mat: null, U: null, frame: 0, on: false,
  material() {
    if (this.mat) return this.mat;
    this.card = this.cardCanvas();
    this.U = {
      tFilm: { value: null }, tCard: { value: this.card.tex }, uFilm: { value: 0 }, uCard: { value: 0 }, uHouse: CinemaArt.uHouse,
      uT: Atmos.U.uTime, uGrade: { value: new THREE.Vector4(1, 1, 1, 0) }, uFade: { value: 1 },
    };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.U,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tFilm, tCard; uniform float uFilm, uCard, uHouse, uT, uFade; uniform vec4 uGrade; varying vec2 vUv;
        float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          vec3 blank = vec3(0.82, 0.82, 0.8) * (0.035 + 0.42 * uHouse);
          vec3 c = blank;
          if (uFilm > 0.001) {
            vec3 f = texture2D(tFilm, vUv).rgb;
            // the grade: a tint, a little contrast, a soft vignette, grain, the odd flicker of the lamp
            float l = dot(f, vec3(0.3, 0.59, 0.11));
            f = mix(vec3(l), f, uGrade.w > 0.0 ? 1.0 + uGrade.w : 1.0 + uGrade.w) * uGrade.rgb;
            f = f / (1.0 + 0.06 * f);
            vec2 q = vUv - 0.5; f *= 1.0 - 0.55 * dot(q * vec2(1.2, 2.0), q * vec2(1.2, 2.0));
            f *= 0.97 + 0.03 * h2(vec2(floor(uT * 24.0), 3.1));
            f += (h2(vUv * 913.0 + floor(uT * 24.0)) - 0.5) * 0.035 * (0.3 + l);
            c = mix(c, f * uFade * 1.25, uFilm);
          }
          if (uCard > 0.001) { vec4 k = texture2D(tCard, vUv); c = mix(c, k.rgb * 1.2, k.a * uCard); }
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.mat.customProgramCacheKey = () => 'cn-screen';
    return this.mat;
  },
  // the cards: drawn on demand (an ad, a trailer's title, the feature's title, the credits)
  cardCanvas() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 428;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return { c, g: c.getContext('2d'), tex: t, key: '' };
  },
  drawCard(key, fn) {
    const K = this.card; if (K.key === key) return;
    K.key = key; const g = K.g; g.clearRect(0, 0, 1024, 428); fn(g, 1024, 428); K.tex.needsUpdate = true;
  },
  init() {
    if (this.rt) return;
    const q = Save.d.settings.quality === 'low' ? 0.75 : 1;
    this.rt = new THREE.WebGLRenderTarget(Math.round(860 * q), Math.round(360 * q), { type: THREE.HalfFloatType });
    this.cam = new THREE.PerspectiveCamera(36, 2.39, 0.5, 2600);
    this.U.tFilm.value = this.rt.texture;
  },
  // (from Post.render, before the main view: a frame of the film every other frame)
  render() {
    if (!this.on) return;
    this.init();
    // (every other frame; every third on low quality)
    const every = Save.d.settings.quality === 'low' ? 3 : 2;
    if ((this.frame++ % every) && !this.force) return;
    this.force = false;
    const r = renderer, prev = r.getRenderTarget(), sm = r.shadowMap.autoUpdate, cam = this.cam;
    // (the film is lit as outdoors: the sun and the sky's light, not the dark room's)
    const sunI = World.sun.intensity, ibl = Atmos.U.uIBLdim.value, hi = World.hemi.intensity, hp = World.hemi.position.y;
    const hc = _cnC1.copy(World.hemi.color), hg = _cnC2.copy(World.hemi.groundColor), hpos = _cnV.copy(World.hemi.position);
    World.sun.intensity = World.sunBase; Atmos.U.uIBLdim.value = 0; World.hemi.intensity = World.hemiBase.i; World.hemi.color.copy(World.hemiBase.col); World.hemi.groundColor.copy(World.hemiBase.gnd); World.hemi.position.set(0, 1, 0); World.hemi.updateMatrixWorld();
    const inside = CinemaArt.inside.visible; CinemaArt.inside.visible = false;
    Cull.reset();
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    r.setRenderTarget(prev); r.shadowMap.autoUpdate = sm;
    CinemaArt.inside.visible = inside;
    World.sun.intensity = sunI; Atmos.U.uIBLdim.value = ibl; World.hemi.intensity = hi; World.hemi.color.copy(hc); World.hemi.groundColor.copy(hg); World.hemi.position.copy(hpos); World.hemi.updateMatrixWorld();
    void hp;
  },
};
const _cnC1 = new THREE.Color(), _cnC2 = new THREE.Color(), _cnV = new THREE.Vector3();
