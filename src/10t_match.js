// ============================================================
// Game night at Eastgate Stadium. On Wednesdays, Fridays, Saturdays and Sundays Eastgate FC play at eight against
// a side from across the city. From half past six the fans come in through the four tunnels and the stands fill;
// at eight the teams kick off: two halves of 45 minutes with 15 at half-time, at the city's pace (a match minute
// is a second). After the final whistle the crowd heads back out to the streets.
// The result is settled at kick-off from the day, the same whether you watch or not. Near the stadium the 22
// players, the referee and the ball play it out: they keep their shape, press, pass and shoot, and each goal on
// the plan is a real move that ends in the net.
// A ticket from the stewards at any tunnel ($35) gets you in; then find your seat in the stands.
// ============================================================
// football: a standing tackle (a leg stretched across for the ball), a slide, a stumble when it's taken off you, the
// keeper diving either way, and gathering it into his chest
POSES.fbTackle = mkPose({ bodyPitch: 0.25, sX: 0.15, lFl0: -1.0, lAb0: 0.35, kFl0: 0.15, fFl0: 0.3, lFl1: 0.15, kFl1: 0.75, aFl0: -0.5, aAb0: 0.6, aFl1: 0.4, aAb1: 0.5, eFl0: -0.6, eFl1: -0.5 });
POSES.fbSlide = mkPose({ ground: 0, hipY: 0.3, bodyPitch: -0.75, lFl0: -1.35, kFl0: 0.1, lFl1: -0.7, kFl1: 1.2, aFl0: 0.3, aAb0: 0.9, aFl1: 0.2, aAb1: 0.7, eFl0: -0.3, eFl1: -0.3, nX: 0.35 });
POSES.fbStumble = mkPose({ bodyPitch: 0.45, bodyRoll: 0.25, sX: 0.2, lFl0: -0.6, kFl0: 0.7, lFl1: 0.35, kFl1: 0.3, aFl0: -0.9, aAb0: 0.9, aFl1: -0.6, aAb1: 1.0, eFl0: -0.4, eFl1: -0.4 });
POSES.fbDiveL = mkPose({ ground: 0, hipY: 0.55, bodyRoll: 1.25, aFl0: -2.9, aAb0: 0.2, eFl0: -0.1, aFl1: -2.9, aAb1: 0.2, eFl1: -0.1, lAb0: 0.25, lAb1: 0.1, kFl1: 0.5 });
POSES.fbDiveR = mkPose({ ground: 0, hipY: 0.55, bodyRoll: -1.25, aFl0: -2.9, aAb0: 0.2, eFl0: -0.1, aFl1: -2.9, aAb1: 0.2, eFl1: -0.1, lAb0: 0.1, lAb1: 0.25, kFl0: 0.5 });
POSES.fbCatch = mkPose({ bodyPitch: 0.3, kFl0: 0.4, kFl1: 0.4, lFl0: -0.2, lFl1: -0.2, aFl0: -0.9, aYw0: 0.7, eFl0: -1.6, aFl1: -0.9, aYw1: 0.7, eFl1: -1.6, nX: 0.2 });
const MATCH = {
  days: [2, 4, 5, 6],                    // Wednesday, Friday, Saturday, Sunday (0 is Monday)
  kick: 20, arrive: 18.5, leave: 22.5, ticket: 35,
  home: { name: 'EASTGATE FC', short: 'EASTGATE', shirt: '#1f4aa8', shorts: '#f2f4f8', gk: '#2f9a4a', fans: ['#1f4aa8', '#1f4aa8', '#e8ecf2', '#1f4aa8', '#16306e'] },
  visitors: [
    { name: 'HARBOR ROVERS', short: 'ROVERS', shirt: '#b3241f', shorts: '#16171a', gk: '#e8c020', fans: ['#b3241f', '#b3241f', '#16171a'] },
    { name: 'SANDLINE ATHLETIC', short: 'SANDLINE', shirt: '#f0c419', shorts: '#16408a', gk: '#7a2a8a', fans: ['#f0c419', '#f0c419', '#16408a'] },
    { name: 'CALDER UNITED', short: 'CALDER', shirt: '#7a1c26', shorts: '#f2f2f2', gk: '#f07a1a', fans: ['#7a1c26', '#7a1c26', '#f2f2f2'] },
    { name: 'IRONWORKS CITY', short: 'IRONWORKS', shirt: '#7ac0e8', shorts: '#f2f4f8', gk: '#1a1a1a', fans: ['#7ac0e8', '#7ac0e8', '#f2f4f8'] },
    { name: 'BAYSIDE TOWN', short: 'BAYSIDE', shirt: '#2f6a3a', shorts: '#f2f4f8', gk: '#e8c020', fans: ['#2f6a3a', '#2f6a3a', '#f2f4f8'] },
  ],
  // a 4-4-2, in the team's own terms: u from its own goal (-1) to the other one (1), w across the pitch
  shape: [[-0.94, 0], [-0.62, -0.64], [-0.66, -0.22], [-0.66, 0.22], [-0.62, 0.64], [-0.2, -0.62], [-0.24, -0.2], [-0.24, 0.2], [-0.2, 0.62], [0.1, -0.2], [0.12, 0.2]],
};

const Match = {
  sim: null, crowd: null, ticketDay: -1, said: 0, fans: [], fanT: 0, lastPh: '', boardKey: '',
  // ---------- the calendar ----------
  isDay(day = Save.d.day || 0) { return MATCH.days.includes(((day % 7) + 7) % 7); },
  visitors(day = Save.d.day || 0) { return MATCH.visitors[((day % 5) + 5) % 5]; },
  // where the evening is: on (fans about), ph 'pre' | 'first' | 'half' | 'second' | 'full', min (the match clock),
  // play (the ball is live)
  phase(h = Time.hour) {
    if (!this.isDay() || h < MATCH.arrive || h >= MATCH.leave) return { on: false, ph: 'off', min: 0 };
    const t = h - MATCH.kick;
    if (t < 0) return { on: true, ph: 'pre', min: 0 };
    if (t < 0.75) return { on: true, ph: 'first', min: t * 60, play: true };
    if (t < 1) return { on: true, ph: 'half', min: 45 };
    if (t < 1.75) return { on: true, ph: 'second', min: 45 + (t - 1) * 60, play: true };
    return { on: true, ph: 'full', min: 90 };
  },
  // the next kick-off, for the board: 'TONIGHT 20:00', or the day's name
  nextGame() {
    const d = Save.d.day || 0;
    if (this.isDay(d) && Time.hour < MATCH.kick) return 'TONIGHT 20:00';
    for (let k = 1; k <= 7; k++) if (this.isDay(d + k)) return (k === 1 ? 'TOMORROW' : Time.weekday(d + k).toUpperCase()) + ' 20:00';
    return '';
  },
  // the night's result, settled from the day: goals for side 0 (home) or 1 (the visitors), at match minutes
  plan(day = Save.d.day || 0) {
    if (this._plan && this._plan.day === day) return this._plan;
    const R = mulberry32(day * 7919 + 1213), goals = [];
    const pois = lam => { let k = 0, p = Math.exp(-lam), s = p; const u = R(); while (u > s && k < 6) { k++; p *= lam / k; s += p; } return k; };
    for (const [side, lam] of [[0, 1.5], [1, 1.1]]) { const n = pois(lam); for (let i = 0; i < n; i++) goals.push({ side, min: 4 + Math.floor(R() * 84) }); }
    goals.sort((a, b) => a.min - b.min);
    // (a kick-off after a goal takes a moment, and none just before half-time or at the very end)
    for (let i = 0; i < goals.length; i++) {
      if (goals[i].min > 41 && goals[i].min < 49) goals[i].min = 49 + (goals[i].min - 42);
      if (i && goals[i].min - goals[i - 1].min < 5) goals[i].min = goals[i - 1].min + 5;
    }
    return (this._plan = { day, goals: goals.filter(g => g.min <= 88) });
  },
  score(min) {
    if (this.sim && this.sim.day === (Save.d.day || 0)) return this.sim.score.slice();
    const s = [0, 0];
    for (const g of this.plan().goals) if (g.min <= min) s[g.side]++;
    return s;
  },
  hasTicket() { return this.ticketDay === (Save.d.day || 0); },
  // on the map: the stadium, and what's on tonight
  blips() {
    if (typeof Concert !== 'undefined' && Concert.isDay()) return Concert.blips();
    const S = STADIUM, P = this.phase(), V = this.visitors();
    const desc = P.on ? (P.ph === 'full' ? 'Full time' : `Game night: Eastgate FC v ${titleCase(V.name)}${P.ph === 'pre' ? ', kick-off at 8' : ''} · tickets $${MATCH.ticket} at the gates`) : `Next game: ${this.nextGame().toLowerCase().replace(/^\w/, c => c.toUpperCase())}`;
    return [{ x: S.cx, z: S.cz + S.in.hz + S.depth + 2, glyph: '\u26bd', color: P.on && P.ph !== 'full' ? '#7be093' : '#9aa4b2', small: !P.on, name: 'Eastgate Stadium', desc }];
  },
  // ---------- set up: the crowd in the stands, the board, the ball ----------
  init() {
    const S = STADIUM;
    this.Y = groundHeight(S.cx, S.cz);
    this.buildCrowd();
    const bt = makeBallTexture(), ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshStandardMaterial({ map: bt, emissiveMap: bt, emissive: 0x9a9a9a, roughness: 0.45, metalness: 0 }));   // (white under the floodlights)
    ball.castShadow = true; ball.visible = false; scene.add(ball);
    this.ballMesh = ball;
    this.drawBoard(true);
  },
  // ---------- the board over the north stand ----------
  drawBoard(force) {
    const B = Stadium.board;
    if (!B) return;
    if (typeof Concert !== 'undefined' && Concert.drawBoard(B, force)) return;
    const P = this.phase(), V = this.visitors(), s = P.on && P.ph !== 'pre' ? this.score(P.min) : null;
    const clock = !P.on ? 'NEXT GAME ' + this.nextGame() : P.ph === 'pre' ? 'KICK-OFF 20:00' : P.ph === 'half' ? 'HALF TIME' : P.ph === 'full' ? 'FULL TIME' : Math.min(90, Math.floor(P.min) + 1) + "'";
    const key = [P.on, P.on && V.short, s && s.join('-'), clock].join('|');
    if (key === this.boardKey && !force) return;
    this.boardKey = key;
    const g = B.ctx;
    g.fillStyle = '#05070c'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#1f4aa8'; g.fillRect(0, 0, 512, 56);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.font = '800 40px "Big Shoulders Display", Impact, sans-serif';
    if (P.on) {
      g.fillText('EASTGATE  v  ' + V.short, 256, 30, 488);
      g.font = '800 92px "Courier New", monospace'; g.fillStyle = '#ffd23a';
      g.fillText(s ? s[0] + ' - ' + s[1] : '0 - 0', 256, 140);
    } else {
      g.fillText('EASTGATE  ·  COBALT BAY', 256, 30, 488);
      g.font = '800 92px "Courier New", monospace'; g.fillStyle = '#ffd23a'; g.fillText('-  -', 256, 140);
    }
    g.font = '700 30px "Courier New", monospace'; g.fillStyle = '#e8ecf2'; g.fillText(clock, 256, 222, 488);
    B.tex.needsUpdate = true;
  },
  // ---------- the crowd: one instanced figure per seat, shown as the stands fill ----------
  buildCrowd() {
    const S = STADIUM, Y = CURB, D = S.depth, ROWS = 14, FRONT = 3.0;
    const rowY = k => Y + FRONT + k * ((S.rise + 1) / ROWS), rowO = k => 1.0 + k * ((D - 2) / ROWS);
    const ST = stadiumStations(), NS = ST.length, seats = [];
    for (let k = 0; k < NS; k++) {
      const A = ST[k], B = ST[(k + 1) % NS];
      if (A.tun) continue;
      for (let r = 0; r < ROWS; r++) {
        if (r % 5 === 4) continue;
        const o = (rowO(r) + rowO(r + 1)) / 2 - 0.1, a = stadiumAt(A, o), b = stadiumAt(B, o);
        const len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.floor(len / 0.66));
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n, nx = a.nx + (b.nx - a.nx) * t, nz = a.nz + (b.nz - a.nz) * t;
          // the visitors' end: behind the west goal
          seats.push({ x: a.x + (b.x - a.x) * t, y: rowY(r), z: a.z + (b.z - a.z) * t, h: Math.atan2(-nx, -nz), away: A.k === 6 && Math.abs(A.v) < 16, row: r });
        }
      }
    }
    this.seats = seats;
    // the figure, sitting, facing +z: legs, a body, a head, two arms (part ids: 0 legs, 1 body, 2 head, 3 arms)
    const P = [], N = [], part = [];
    const box = (x0, x1, y0, y1, z0, z1, id) => {
      const f = (a, b, c, d, n) => { for (const v of [a, b, c, a, c, d]) { P.push(...v); N.push(...n); part.push(id); } };
      f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
      f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
      f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
      f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
      f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    };
    box(-0.17, 0.17, 0.0, 0.5, 0.12, 0.5, 0);
    box(-0.2, 0.2, 0.45, 1.02, -0.12, 0.12, 1);
    box(-0.1, 0.1, 1.04, 1.3, -0.1, 0.11, 2);
    box(-0.29, -0.2, 0.52, 1.0, -0.07, 0.07, 3);
    box(0.2, 0.29, 0.52, 1.0, -0.07, 0.07, 3);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
    const n = seats.length, shirt = new Float32Array(n * 3), fan = new Float32Array(n * 4);
    const R = mulberry32(8080), C = new THREE.Color();
    const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
    const mesh = new THREE.InstancedMesh(g, m, n);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const s = seats[i];
      p.set(s.x, s.y, s.z); e.set(0, s.h + (R() - 0.5) * 0.3, 0); q.setFromEuler(e);
      const sc = 0.92 + R() * 0.16; one.set(sc, sc, sc);
      M.compose(p, q, one); mesh.setMatrixAt(i, M);
      // shirts: the home colours round most of the ground, the visitors' behind the west goal; some in their own
      // clothes. (The visitors' colours are set per game, from the palette slot.)
      const own = R() < 0.22;
      C.set(own ? pick(['#e8e6e0', '#3a3d42', '#16171a', '#8a8f96', '#c9b896', '#5a1a24']) : '#000000');
      shirt[i * 3] = own ? C.r : -1 - R() * 0.99; shirt[i * 3 + 1] = C.g; shirt[i * 3 + 2] = C.b;
      // skin tone, trousers, a seed, and when they turn up (the lower rows and the home end first)
      fan[i * 4] = R(); fan[i * 4 + 1] = R(); fan[i * 4 + 2] = R();
      fan[i * 4 + 3] = clamp(R() * 0.85 + s.row * 0.012 + (R() < 0.06 ? 0.3 : 0), 0, 1.2) + (s.away ? 0 : 0);
    }
    g.setAttribute('aShirt', new THREE.InstancedBufferAttribute(shirt, 3));
    g.setAttribute('aFan', new THREE.InstancedBufferAttribute(fan, 4));
    this.crowdU = { uFill: { value: 0 }, uCheer: { value: 0 }, uCheerAway: { value: 0 }, uTimeC: { value: 0 }, uNoAway: { value: 0 }, uHome: { value: [new THREE.Color(), new THREE.Color()] }, uAway: { value: [new THREE.Color(), new THREE.Color()] } };
    const awayMask = new Float32Array(n);
    for (let i = 0; i < n; i++) awayMask[i] = seats[i].away ? 1 : 0;
    g.setAttribute('aAway', new THREE.InstancedBufferAttribute(awayMask, 1));
    const U = this.crowdU;
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute float aPart; attribute vec3 aShirt; attribute vec4 aFan; attribute float aAway;
uniform float uFill, uCheer, uCheerAway, uTimeC, uNoAway; uniform vec3 uHome[2]; uniform vec3 uAway[2];
varying vec3 vFanCol;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float seed = aFan.z;
  // not here yet: folded away
  if (aFan.w > uFill) transformed *= 0.0;
  // (at a concert: nobody behind the stage)
  if (aAway > 0.5 && uNoAway > 0.5) transformed *= 0.0;
  // cheering: arms up (mirrored about the shoulder) and on their toes; the rest of the time a little fidget
  float ch = mix(uCheer, uCheerAway, aAway) * step(0.22, fract(seed * 7.3));
  float bob = sin(uTimeC * (6.0 + seed * 3.0) + seed * 40.0);
  if (aPart > 2.5) transformed.y = mix(transformed.y, 2.04 - transformed.y + 0.1 * bob * ch, ch);
  transformed.y += ch * (0.06 + 0.06 * bob) + 0.012 * bob;
  // colours: trousers, the shirt (team colours unless they came in their own clothes), skin
  vec3 shirtC = aShirt.x >= 0.0 ? aShirt : (aAway > 0.5 ? (fract(-aShirt.x * 3.7) < 0.7 ? uAway[0] : uAway[1]) : (fract(-aShirt.x * 3.7) < 0.72 ? uHome[0] : uHome[1]));
  vec3 skin = mix(mix(vec3(0.78, 0.58, 0.45), vec3(0.55, 0.37, 0.26), smoothstep(0.0, 0.5, aFan.x)), vec3(0.24, 0.15, 0.1), smoothstep(0.5, 1.0, aFan.x));
  vec3 legs = aFan.y < 0.55 ? vec3(0.12, 0.16, 0.26) : aFan.y < 0.8 ? vec3(0.08) : vec3(0.42, 0.38, 0.3);
  vFanCol = aPart < 0.5 ? legs : aPart < 1.5 ? shirtC : aPart < 2.5 ? skin : mix(shirtC, skin, step(0.5, fract(seed * 13.1)));
}`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFanCol;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vFanCol;');
    };
    m.customProgramCacheKey = () => 'crowd-1';
    Stadium.lit(m, 0.55);
    mesh.frustumCulled = false; mesh.visible = false; mesh.name = 'crowd'; mesh.receiveShadow = true;
    scene.add(mesh);
    this.crowd = mesh;
  },
  setColours() {
    const H = MATCH.home, V = this.visitors(), U = this.crowdU;
    U.uHome.value[0].set(H.fans[0]); U.uHome.value[1].set(H.fans[2]);
    U.uAway.value[0].set(V.fans[0]); U.uAway.value[1].set(V.fans[V.fans.length - 1]);
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.crowd) return;
    const P = this.phase(), S = STADIUM, h = Time.hour;
    const d = Math.hypot(Player.x - S.cx, Player.z - S.cz);
    // the stands fill from half past six to kick-off and empty after the final whistle
    let fill = 0;
    if (P.on) fill = P.ph === 'pre' ? clamp((h - MATCH.arrive) / (MATCH.kick - MATCH.arrive), 0, 1) * 0.93 : P.ph === 'full' ? clamp((MATCH.leave - h) / (MATCH.leave - MATCH.kick - 1.75), 0, 1) * 0.93 : 0.93;
    // (V70: a concert night fills them too)
    const gig = !P.on && typeof Concert !== 'undefined' ? Concert.standFill() : 0;
    if (gig > 0) fill = gig;
    const U = this.crowdU;
    U.uFill.value = fill; U.uTimeC.value += dt; U.uNoAway.value = gig > 0 ? 1 : 0;
    this.crowd.visible = fill > 0.01 && d < 600;
    if (P.ph !== this.lastPh) { this.onPhase(P, this.lastPh); this.lastPh = P.ph; }
    // the match itself, played out when you're near enough to see it
    const want = P.on && (P.ph !== 'pre' || h > MATCH.kick - 0.35) && P.ph !== 'off' && d < 380;
    if (want && !this.sim) this.startSim(P);
    else if (!want && this.sim) this.endSim();
    if (this.sim) this.tickSim(dt, P);
    // the crowd's mood: settles back after a goal
    this.cheer = Math.max(0, (this.cheer || 0) - dt * 0.25);
    this.cheerAway = Math.max(0, (this.cheerAway || 0) - dt * 0.25);
    const press = this.sim ? this.sim.excite : 0;
    U.uCheer.value = Math.max(this.cheer, press * 0.35);
    U.uCheerAway.value = this.cheerAway;
    if (gig > 0) Concert.standMood(U);
    if (typeof Audio !== 'undefined') { Audio.crowdLevel = (P.on || gig > 0) && fill > 0.05 ? clamp(1.25 - d / 220, 0, 1) * fill : 0; Audio.crowdExcite = gig > 0 ? Concert.excite : Math.max(this.cheer, this.cheerAway * 0.6, press * 0.5); }
    this.updateFans(dt, P, d);
    this.gate(P);
    if ((this.boardT = (this.boardT || 0) - dt) <= 0) { this.boardT = 0.25; this.drawBoard(); }
  },
  onPhase(P, was) {
    if (P.on) this.setColours();
    if (P.ph === 'first' || P.ph === 'second') { if (this.sim) Audio.whistle && Audio.whistle(1); }
    // half-time: the teams change ends during the break
    if (P.ph === 'half' && was === 'first') { if (this.sim) { Audio.whistle && Audio.whistle(2); this.kickOff(1, true); } }
    if (P.ph === 'full' && was === 'second') { if (this.sim) Audio.whistle && Audio.whistle(3); if (this.sim) this.fullTime(); }
    // the night's first sight of it: a word on the street
    if (P.ph === 'pre' && was === 'off') HUD.toast(`Game night at Eastgate Stadium: Eastgate FC v ${titleCase(this.visitors().name)}, kick-off at 8`);
  },
  // ---------- the stewards: no ticket, no way in on a game night ----------
  gate(P) {
    const S = STADIUM, x = Player.x, z = Player.z;
    if (!P.on || P.ph === 'full' || this.hasTicket() || Player.vehicle) return;
    const ins = Math.abs(x - S.cx) < S.in.hx + S.depth - 5 && Math.abs(z - S.cz) < S.in.hz + S.depth - 5;
    if (!ins || !inStadiumTunnel(x, z, S.tunnel / 2 + 0.5)) return;
    // back out to the mouth of the tunnel you came in by
    const T = stadiumTunnels().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    Player.place(T.x + T.nx * (S.depth + 2.5), T.z + T.nz * (S.depth + 2.5), Math.atan2(-T.nx, -T.nz) + Math.PI);
    if (Game.time - this.said > 4) { this.said = Game.time; HUD.toast(`Tickets only tonight: $${MATCH.ticket} from the stewards at the gate`); }
  },
  // ---------- tickets and seats ----------
  // the tunnel mouth you're standing at (outside), or null
  atGate() {
    const S = STADIUM;
    for (const T of stadiumTunnels()) {
      const gx = T.x + T.nx * (S.depth + 2), gz = T.z + T.nz * (S.depth + 2);
      if (Math.hypot(Player.x - gx, Player.z - gz) < 4.5) return T;
    }
    return null;
  },
  prompt(key) {
    const P = this.phase();
    if (!P.on || P.ph === 'full' || Player.vehicle) return null;
    const T = this.atGate();
    if (!T) return null;
    if (!this.hasTicket()) return `${key('E')} Buy a ticket for tonight's game ($${MATCH.ticket})`;
    return `${key('E')} Find your seat`;
  },
  interact() {
    const P = this.phase();
    if (!P.on || P.ph === 'full' || Player.vehicle) return false;
    const T = this.atGate();
    if (!T) return false;
    if (!this.hasTicket()) {
      if (!Money.pay(MATCH.ticket)) { HUD.toast('Not enough money for a ticket'); return true; }
      this.ticketDay = Save.d.day || 0;
      HUD.toast(`Ticket: Eastgate FC v ${titleCase(this.visitors().name)}, tonight at 8`);
      Audio.cash && Audio.cash();
      return true;
    }
    this.takeSeat(T);
    return true;
  },
  // a free seat in the lower rows near the tunnel you came in by, and down into it
  takeSeat(T) {
    const S = STADIUM;
    let best = null, bd = 1e9;
    for (const s of this.seats) {
      if (s.row < 2 || s.row > 6 || s.away) continue;
      const d = Math.hypot(s.x - (T.x + T.nx * 5), s.z - (T.z + T.nz * 5)) + Math.abs(s.row - 3) * 2;
      if (d < bd && d > 3) { bd = d; best = s; }
    }
    if (!best) return;
    const seat = { x: best.x, z: best.z, y: best.y + 0.42, h: best.h, kind: 'stadium', pose: 'bench' };
    const out = { x: T.x + T.nx * (S.depth + 3), z: T.z + T.nz * (S.depth + 3), h: Math.atan2(T.nx, T.nz), y: groundHeight(T.x + T.nx * (S.depth + 3), T.z + T.nz * (S.depth + 3)) };
    Meals.seat = seat;
    // (whoever had that seat in the crowd moves along)
    const i = this.seats.indexOf(best);
    this.seatShown(i, false);
    Acts.start({ name: 'Watching the game', smooth: true, cutIn: true, steps: [Meals.sitStep(seat, 'Watching the game')], end: out, cancel: () => { this.seatShown(i, true); Meals.clear && Meals.clear(); }, done: () => { this.seatShown(i, true); Meals.seat = null; } });
  },
  seatShown(i, show) {
    if (i < 0 || !this.crowd) return;
    const M = new THREE.Matrix4();
    if (show) { if (!this._seatM) return; this.crowd.setMatrixAt(i, this._seatM); this._seatM = null; }
    else { this._seatM = new THREE.Matrix4(); this.crowd.getMatrixAt(i, this._seatM); M.makeScale(0, 0, 0); this.crowd.setMatrixAt(i, M); }
    this.crowd.instanceMatrix.needsUpdate = true;
  },
  // ---------- the fans on their way in and out ----------
  fanLook() {
    const home = Math.random() < 0.85, kit = home ? MATCH.home : this.visitors();
    return { shirt: Math.random() < 0.75 ? kit.shirt : pick(kit.fans), jacket: false, hat: Math.random() < 0.25 ? 'cap' : false, hatCol: kit.shirt, carry: null, phone: Math.random() < 0.2, backpack: false, wealth: 1, shorts: Math.random() < 0.3 };
  },
  // (Ph: the evening's phase; P is the city's block size)
  updateFans(dt, Ph, d) {
    for (let i = this.fans.length - 1; i >= 0; i--) if (this.fans[i].removed || this.fans[i].dead) this.fans.splice(i, 1);
    if (!Ph.on || d > 240 || (this.fanT -= dt) > 0) return;
    this.fanT = 0.45;
    const S = STADIUM, inbound = Ph.ph === 'pre', outbound = Ph.ph === 'full';
    if ((!inbound && !outbound) || this.fans.length > 26 || Humans.free.length < 14) return;
    const T = pick(stadiumTunnels()), mouth = { x: T.x + T.nx * (S.depth + 1.5), z: T.z + T.nz * (S.depth + 1.5) };
    // a point out in the streets toward that side
    const a = Math.atan2(T.nz, T.nx) + rand(-0.9, 0.9), r = rand(70, 110);
    const far = { x: mouth.x + Math.cos(a) * r, z: mouth.z + Math.sin(a) * r };
    const n = nearestNode(far.x, far.z);
    if (!n) return;
    // a street corner's pavement
    const street = { x: n[0] * P + pick([-1, 1]) * (HR + 2 + rand(-1, 1)), z: n[1] * P + pick([-1, 1]) * (HR + 2 + rand(-1, 1)) };
    if (!pointFree(street.x, street.z, 0.35)) return;
    // not right under your nose
    if (Math.hypot(street.x - Player.x, street.z - Player.z) < 25 && inbound) return;
    let p;
    if (inbound) {
      p = Peds.spawnAt(street.x, street.z, { look: fillLook(this.fanLook()), state: 'goto', tag: 'fan' });
      p.target = { x: mouth.x, z: mouth.z, next: { x: T.x + T.nx * 4, z: T.z + T.nz * 4, then: 'remove' } };
    } else {
      p = Peds.spawnAt(mouth.x - T.nx * 2, mouth.z - T.nz * 2, { look: fillLook(this.fanLook()), state: 'goto', tag: 'fan' });
      p.target = { x: street.x, z: street.z, then: 'remove' };
    }
    if (p) { p.speed = rand(1.25, 1.55); p.timer = 1e9; p.fan = true; this.fans.push(p); }
  },
  // ---------- the match on the pitch ----------
  kit(side, gk) {
    const K = side === 0 ? MATCH.home : this.visitors();
    return { shirt: gk ? K.gk : K.shirt, pants: gk ? '#16171a' : K.shorts, shorts: true, bottomKind: 1, long: !!gk, sleeve: gk ? 1.02 : 0.22, neck: 0.25, jacket: false, collar: false, hoodie: false, dress: false, skirt: null,
      hat: false, glasses: false, carry: null, phone: false, backpack: false, fem: false, shoe: 'sneaker', shoes: '#141414', sole: '#e8e6e0', wealth: 1, mood: 0, beard: Math.random() < 0.3 };
  },
  startSim(P) {
    const S = STADIUM, day = Save.d.day || 0;
    const sim = this.sim = { day, players: [], ref: null, ball: { x: S.cx, z: S.cz, y: 0, vx: 0, vz: 0, vy: 0, owner: null, last: 0 }, score: [0, 0], done: new Set(), excite: 0, mode: 'play', modeT: 0, kickT: 0, holdT: 0 };
    // goals already past (you got here late): on the board from the start
    for (const g of this.plan().goals) if (g.min < P.min) { sim.score[g.side]++; sim.done.add(g); }
    for (let side = 0; side < 2; side++) for (let i = 0; i < 11; i++) {
      const home = this.home(side, i, P);
      const p = Peds.spawnAt(home.x + rand(-1, 1), home.z + rand(-1, 1), { look: fillLook(this.kit(side, i === 0)), state: 'goto', tag: 'match', h: Math.PI / 2 });
      p.timer = 1e9; p.speed = 1.55; p.match = { side, i, gk: i === 0 }; p.curious = false;
      p.target = { x: home.x, z: home.z, then: 'stand' };
      sim.players.push(p);
    }
    const ref = Peds.spawnAt(S.cx, S.cz - 8, { look: fillLook({ shirt: '#e8d020', pants: '#141414', shorts: true, bottomKind: 1, sleeve: 0.22, jacket: false, hat: false, glasses: false, carry: null, phone: false, backpack: false, fem: false, shoe: 'sneaker', shoes: '#141414', wealth: 1 }), state: 'goto', tag: 'match' });
    ref.timer = 1e9; ref.speed = 1.4; ref.match = { ref: true }; ref.target = { x: S.cx, z: S.cz - 8, then: 'stand' };
    sim.ref = ref;
    this.ballMesh.visible = true;
    this.kickOff(P.ph === 'second' ? 1 : 0, true);
  },
  endSim() {
    const sim = this.sim;
    if (!sim) return;
    for (const p of sim.players) if (!p.removed) p.remove();
    if (sim.ref && !sim.ref.removed) sim.ref.remove();
    this.ballMesh.visible = false;
    this.sim = null;
  },
  // which way side attacks: the home side east (+x) in the first half
  dirOf(side, P) { const second = P.ph === 'second' || P.ph === 'full' || (P.ph === 'half'); return (side === 0 ? 1 : -1) * (second ? -1 : 1); },
  // where player i of a side stands in its shape, shifted with the ball
  home(side, i, P, ball) {
    const S = STADIUM, PX = S.pitch.hx, PZ = S.pitch.hz, dir = this.dirOf(side, P);
    let [u, w] = MATCH.shape[i];
    if (ball && i > 0) {
      const bu = clamp((ball.x - S.cx) / PX * dir, -1, 1), bw = clamp((ball.z - S.cz) / PZ, -1, 1);
      const mine = this.sim && this.sim.ball.owner && this.sim.ball.owner.match.side === side;
      u = clamp(u + bu * 0.45 + (mine ? 0.12 : -0.06), -0.92, 0.88);
      w = clamp(w + bw * 0.25, -0.95, 0.95);
    }
    if (i === 0 && ball) w = clamp((ball.z - S.cz) / PZ * 0.35, -0.16, 0.16);
    return { x: S.cx + u * PX * dir, z: S.cz + w * PZ * 0.88 };
  },
  // kick-off: everyone back in their own half, the ball on the spot, `side` to start
  kickOff(side, quiet) {
    const sim = this.sim, S = STADIUM, b = sim.ball;
    b.x = S.cx; b.z = S.cz; b.y = 0; b.vx = b.vz = b.vy = 0; b.owner = null;
    sim.mode = 'kickoff'; sim.modeT = quiet ? 1.2 : 2.5; sim.kickSide = side;
    for (const p of sim.players) { const H = this.home(p.match.side, p.match.i, this.phase()); p.target = { x: H.x, z: H.z, then: 'stand' }; p.state = 'goto'; }
  },
  fullTime() {
    const sim = this.sim, S = STADIUM;
    if (!sim) return;
    sim.mode = 'over'; sim.ball.owner = null;
    // off down the south tunnel
    for (const p of sim.players.concat([sim.ref])) { if (!p || p.removed) continue; p.state = 'goto'; p.target = { x: S.cx + rand(-2, 2), z: S.cz + S.in.hz + 2, next: { x: S.cx, z: S.cz + S.in.hz + 10, then: 'remove' } }; p.speed = 1.2; }
  },
  // the next planned goal not yet scored (or null)
  nextGoal() { for (const g of this.plan().goals) if (!this.sim.done.has(g)) return g; return null; },
  tickSim(dt, P) {
    const sim = this.sim, S = STADIUM, b = sim.ball, PX = S.pitch.hx, PZ = S.pitch.hz;
    if (sim.day !== (Save.d.day || 0)) { this.endSim(); return; }
    // (anyone knocked down or worse is out of the game)
    sim.players = sim.players.filter(p => !p.removed && !p.dead);
    if (b.owner && (b.owner.dead || b.owner.rag || b.owner.removed)) b.owner = null;
    if (sim.mode === 'over') { this.ballMesh.visible = false; if (!sim.players.length) this.endSim(); return; }
    const live = P.play;
    // a goal that's due: the scoring side gets a run at it
    const G = live ? this.nextGoal() : null;
    if (G && G.min - P.min < 7 && sim.mode === 'play' && (!sim.attack || sim.attack !== G)) {
      sim.attack = G;
      const dir = this.dirOf(G.side, P);
      const fw = sim.players.filter(p => p.match.side === G.side && p.match.i >= 9).sort((a, c) => (c.x - S.cx) * dir - (a.x - S.cx) * dir)[0];
      if (fw) { b.owner = fw; sim.holdT = 0; }
    }
    // a planned goal overdue (the move broke down): it still counts
    if (G && P.min > G.min + 3 && live) { this.goal(G.side, G); return; }
    // ---- the ball ----
    if (sim.mode === 'kickoff') {
      sim.modeT -= dt;
      if (sim.modeT <= 0 && live) {
        sim.mode = 'play';
        const taker = sim.players.filter(p => p.match.side === sim.kickSide && p.match.i >= 9)[0];
        if (taker) { b.owner = taker; sim.holdT = 0; }
        Audio.whistle && Audio.whistle(1);
      }
    }
    if (b.owner && !b.owner.removed) {
      const o = b.owner, f = o.wantH !== undefined ? o.wantH : o.h;
      const reach = o.target && o.target.run ? 0.5 + 0.45 * Math.abs(Math.sin((Game.time + o.id) * 4.2)) : 0.5; b.x = o.x + Math.sin(f) * reach; b.z = o.z + Math.cos(f) * reach; b.y = 0; b.vx = b.vz = b.vy = 0;
      sim.holdT += dt;
    } else {
      b.owner = null;
      b.vy -= 9.8 * dt; b.y += b.vy * dt;
      if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy) > 1.5 ? -b.vy * 0.45 : 0; }
      const sp = Math.hypot(b.vx, b.vz);
      if (sp > 0.01) { const k = Math.max(0, sp - (b.y > 0.05 ? 0.3 : 2.4) * dt) / sp; b.vx *= k; b.vz *= k; }
      b.x += b.vx * dt; b.z += b.vz * dt;
      // a shot the keeper gets to: in his hands
      const sv = sim.saveBy;
      if (sv && !sv.removed && Math.hypot(b.x - sv.x, b.z - sv.z) < 1.7 && b.y < 2.3) { b.owner = sv; sim.saveBy = null; sim.holdT = 0; b.vx = b.vz = b.vy = 0; this.gesture(sv, Math.abs(b.z - sv.z) > 0.6 ? (b.z > sv.z ? POSES.fbDiveL : POSES.fbDiveR) : POSES.fbCatch, 0.9); }
      // over a goal line
      const gx = (b.x - S.cx) / PX;
      if (Math.abs(gx) > 1) {
        const side = gx > 0 ? this.sideAttacking(1, P) : this.sideAttacking(-1, P);
        if (Math.abs(b.z - S.cz) < 3.6 && b.y < 2.4 && sim.attack && sim.attack.side === side) { this.goal(side, sim.attack); return; }
        // wide: a goal kick to the keeper of that end
        const gk = sim.players.find(p => p.match.gk && this.dirOf(p.match.side, P) * Math.sign(gx) < 0);
        b.x = S.cx + Math.sign(gx) * (PX - 4); b.z = S.cz + clamp(b.z - S.cz, -6, 6); b.vx = b.vz = b.vy = 0;
        if (gk) { b.owner = gk; sim.holdT = 0; }
      }
      // over a touchline: back in, to whoever's nearest
      if (Math.abs(b.z - S.cz) > PZ) { b.z = S.cz + Math.sign(b.z - S.cz) * (PZ - 0.5); b.vx = b.vz = 0; }
    }
    this.ballMesh.position.set(b.x, this.Y + 0.11 + b.y, b.z);
    const spd = Math.hypot(b.vx, b.vz) + (b.owner ? 4 : 0);
    if (spd > 0.05) this.ballMesh.rotation.x += spd * dt / 0.11 * (b.vz >= 0 ? 1 : -1);
    // ---- the players ----
    let nearest = [null, null], nd = [1e9, 1e9];
    for (const p of sim.players) { if (p.match.gk) continue; const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < nd[p.match.side]) { nd[p.match.side] = d; nearest[p.match.side] = p; } }
    const attackSide = b.owner ? b.owner.match.side : -1;
    sim.excite = 0;
    if (b.owner) { const dir = this.dirOf(b.owner.match.side, P); sim.excite = clamp(((b.x - S.cx) * dir / PX - 0.3) / 0.6, 0, 1); }
    for (const p of sim.players) {
      if (p.fbT > 0 && (p.fbT -= dt) <= 0) { p.keepOver = false; p.anim.overW = 0; p.anim.over = null; }
      if (p.rag || p.state === 'getup' || p.state === 'fly') continue;
      const M = p.match, dir = this.dirOf(M.side, P), H = this.home(M.side, M.i, P, b);
      let tx = H.x, tz = H.z, run = false;
      if (sim.mode === 'kickoff') { tx = H.x; tz = H.z; if (dir * (tx - S.cx) > -0.5) tx = S.cx - dir * 1.5; }
      else if (p === b.owner) {
        // on the ball: run at goal, then pass or shoot
        const goalX = S.cx + dir * PX, toGoal = Math.hypot(goalX - p.x, S.cz - p.z);
        tx = goalX; tz = S.cz + clamp(p.z - S.cz, -10, 10) * 0.6; run = true;
        const planned = sim.attack && sim.attack.side === M.side;
        // (a goal on the plan: in on goal, the shot about when it's due)
        if (planned) { if ((toGoal < 20 && sim.attack.min - P.min < 1.5) || toGoal < 10) this.shoot(p, dir, true); else if (toGoal < 22) run = false; }
        else if (M.gk) { if (sim.holdT > 1.4) this.pass(p, dir, P, true); }
        else if (sim.holdT > 0.7 + (p.id % 5) * 0.2) {
          if (toGoal < 24 && Math.random() < 0.5) this.shoot(p, dir, false);
          else this.pass(p, dir, P, false);
        }
      } else if (M.gk) {
        // the keeper: on his line, across with the ball; out for a loose ball near him
        const gx = S.cx - dir * (PX - 1.2);
        tx = gx; tz = S.cz + clamp(b.z - S.cz, -3.2, 3.2);
        if (!b.owner && Math.hypot(b.x - gx, b.z - S.cz) < 14 && !(sim.attack && sim.attack.side !== M.side)) { tx = b.x; tz = b.z; run = true; }
        if (sim.attack && sim.attack.side !== M.side && !b.owner && Math.hypot(b.vx, b.vz) > 8) tz = S.cz - Math.sign(b.z - S.cz || 1) * 3;   // dives the wrong way
      } else if (p === nearest[M.side] && attackSide !== M.side && sim.mode === 'play') {
        // closest to the ball and not on it: go and win it
        tx = b.x; tz = b.z; run = true;
      }
      const d = Math.hypot(tx - p.x, tz - p.z);
      p.state = 'goto'; p.speed = run ? 1.85 : d > 6 ? 1.6 : 1.1;
      p.target = { x: tx, z: tz, run, then: 'stand' };
      // pick up a loose ball; win it off an opponent (never off the man about to score)
      const bd = Math.hypot(b.x - p.x, b.z - p.z);
      if (sim.mode === 'play' && live && bd < 0.8 && b.y < 1) {
        if (!b.owner && Math.hypot(b.vx, b.vz) < 17 && !(M.gk && (sim.attack && sim.attack.side !== M.side))) { if (b.last !== p.id || Math.hypot(b.vx, b.vz) < 3) { b.owner = p; sim.holdT = 0; } }
        else if (b.owner && b.owner.match.side !== M.side && !(sim.attack && sim.attack.side === b.owner.match.side) && Math.random() < dt * 0.9) { const lost = b.owner; b.owner = p; sim.holdT = 0; this.gesture(p, Math.random() < 0.35 ? POSES.fbSlide : POSES.fbTackle, 0.55); this.gesture(lost, POSES.fbStumble, 0.6); }
      }
    }
    // the referee keeps up with play, off to one side
    if (sim.ref && !sim.ref.removed) { const r = sim.ref; r.state = 'goto'; r.target = { x: b.x - 6, z: S.cz + clamp(b.z - S.cz, -10, 10) - 7, run: false, then: 'stand' }; r.speed = Math.hypot(r.x - b.x, r.z - b.z) > 16 ? 1.7 : 1.1; }
  },
  // a moment of a pose over the running: the tackle, the stumble, the keeper's dive
  gesture(p, pose, t) { if (!p || p.removed || !pose) return; p.anim.over = pose; p.anim.overW = 1; p.keepOver = true; p.fbT = t; },
  sideAttacking(endSign, P) { return this.dirOf(0, P) === endSign ? 0 : 1; },
  // a kick: on the ground to a teammate, or long (the keeper)
  pass(p, dir, P, long) {
    const sim = this.sim, b = sim.ball, S = STADIUM;
    const mates = sim.players.filter(q => q !== p && q.match.side === p.match.side && !q.match.gk);
    let best = null, bs = -1e9;
    for (const q of mates) {
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < 6 || d > (long ? 45 : 30)) continue;
      let open = 10;
      for (const o of sim.players) if (o.match.side !== p.match.side) open = Math.min(open, Math.hypot(o.x - q.x, o.z - q.z));
      const s = (q.x - p.x) * dir * 0.6 + open * 1.2 - d * 0.15 + Math.random() * 4;
      if (s > bs) { bs = s; best = q; }
    }
    if (!best) { if (!long) return; best = mates[Math.floor(Math.random() * mates.length)]; if (!best) return; }
    const lead = 1.2, tx = best.x + dir * lead, tz = best.z;
    const d = Math.hypot(tx - p.x, tz - p.z), v = clamp(d * 0.9 + 5, 8, long ? 24 : 19);
    this.kick(p, (tx - p.x) / d * v, (tz - p.z) / d * v, long ? 5 : 0);
  },
  // a shot: into the net when it's a goal on the plan, otherwise wide, over, or at the keeper
  shoot(p, dir, scores) {
    const sim = this.sim, S = STADIUM, PX = S.pitch.hx;
    const gx = S.cx + dir * (PX + 1), r = Math.random();
    const gz = scores ? S.cz + rand(-2.6, 2.6) : r < 0.35 ? S.cz + pick([-1, 1]) * rand(4.5, 9) : S.cz + rand(-1.2, 1.2);
    const d = Math.hypot(gx - p.x, gz - p.z), v = scores ? 22 : rand(18, 25);
    this.kick(p, (gx - p.x) / d * v, (gz - p.z) / d * v, scores ? rand(1, 3) : r > 0.8 ? 6 : rand(1, 3.5));
    if (!scores) {
      // at the keeper: he gathers it
      const gk = sim.players.find(q => q.match.gk && q.match.side !== p.match.side);
      if (gk && r >= 0.35 && r <= 0.8) { sim.saveBy = gk; sim.saveT = d / v; }
    }
  },
  kick(p, vx, vz, vy) {
    const b = this.sim.ball;
    b.owner = null; b.vx = vx; b.vz = vz; b.vy = vy; b.y = 0.05; b.last = p.id; this.sim.holdT = 0;
    Audio.kick && Audio.kick(b.x, b.z);
  },
  goal(side, G) {
    const sim = this.sim;
    sim.done.add(G); sim.score[side]++; sim.attack = null;
    if (side === 0) this.cheer = 1; else this.cheerAway = 1;
    Audio.roar && Audio.roar(side === 0 ? 1 : 0.55);
    this.drawBoard(true);
    if (Math.hypot(Player.x - STADIUM.cx, Player.z - STADIUM.cz) < 120) HUD.toast(`GOAL! ${side === 0 ? 'Eastgate FC' : titleCase(this.visitors().name)}  ${sim.score[0]} - ${sim.score[1]}`);
    this.kickOff(1 - side, false);
  },
};

// 'HARBOR ROVERS' -> 'Harbor Rovers'
function titleCase(s) { return s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()); }
// the ball: white panels with dark pentagons (a stretched dot pattern reads right at any distance it's seen from)
function makeBallTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#1a1a1e';
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) {
    const x = (k + (r % 2) * 0.5) * 128 / 6, y = 10 + r * 22, s = r === 1 ? 7 : 5;
    g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
