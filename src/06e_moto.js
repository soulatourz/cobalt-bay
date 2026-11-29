// ============================================================
// Motorcycles: the police touring bike (fairing and screen, saddlebags, the trunk with its lights, crash bars)
// and a civilian street bike. They ride on the car physics as a single track; on top of that they lean into
// corners, rest on the side stand when parked, throw you off in a hard crash, and their riders wear helmets.
// ============================================================
function buildMotoModel(key) {
  if (CarModels[key]) return CarModels[key];
  // (V178: a bicycle is built in 06i_bicycle.js)
  if (VTYPES[key].pedal) return buildBikeModel(key);
  if (VTYPES[key].scoot) return buildScooterModel(key);
  if (VTYPES[key].quad) return buildQuadModel(key);
  const T = VTYPES[key], police = !!T.police;
  const G = { p: new IdxGeo(), g: new IdxGeo(), d: new IdxGeo() }, lit = new GeoBuilder();
  const white = C(0xffffff), dark = C(0x18191b), black = C(0x0d0e0f), chrome = C(0xb8bcc2), grey = C(0x5a5e64), seatC = C(0x141414);
  const lightParts = {};
  const light = (name, x, y, z, r, col) => { const st = lit.p.length / 3; lit.box(x - r, x + r, y - r * 0.8, y + r * 0.8, z - 0.03, z + 0.03, col, true); (lightParts[name] = lightParts[name] || []).push([st, lit.p.length / 3]); };
  const tube = (g, x0, y0, z0, x1, y1, z1, r, col) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
    g.addGeo(new THREE.CylinderGeometry(r, r, L, 8), col, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, new THREE.Vector3(1, 1, 1)));
  };
  const zF = T.chopper ? 1.05 : 0.8, zR = -0.8, wr = T.wr, barY = T.chopper ? 1.42 : 1.12;
  // the frame, the engine and its cylinders, the swingarm, the forks
  tube(G.d, 0, 1.0, 0.62, 0, 0.52, -0.22, 0.04, dark); tube(G.d, 0, 1.0, 0.62, 0, 0.32, 0.25, 0.035, dark);
  airBox(G.d, -0.17, 0.17, 0.26, 0.6, -0.18, 0.42, grey);
  for (const [z, a] of [[0.3, 0.45], [-0.05, -0.45]]) G.d.addGeo(new THREE.CylinderGeometry(0.1, 0.11, 0.38, 10), chrome, M4(0, 0.7, z, a, 0, 0));
  for (const s of [-1, 1]) { tube(G.d, s * 0.1, 0.45, -0.22, s * 0.1, wr, zR, 0.035, dark); tube(G.d, s * 0.085, 1.02, 0.62, s * 0.085, wr, zF, 0.032, chrome); }
  airHubX(G.d, 0, wr, zR, 0.06, 0.26, chrome); airHubX(G.d, 0, wr, zF, 0.05, 0.22, chrome);
  // the tank, the seat (with a passenger pad behind), fenders
  airLoft(G, [{ z: 0.56, w: 0.06, y0: 0.86, y1: 0.95, e: 2 }, { z: 0.48, w: 0.17, y0: 0.74, y1: 1.0, e: 2.4 }, { z: 0.12, w: 0.2, y0: 0.72, y1: 1.0, e: 2.6 }, { z: -0.05, w: 0.13, y0: 0.74, y1: 0.86, e: 2.4 }], 14, null);
  airBox(G.d, -0.17, 0.17, 0.74, 0.86, -0.62, -0.02, seatC); airBox(G.d, -0.14, 0.14, 0.86, 0.9, -0.62, -0.32, seatC);
  // (V167: a dirt bike's fenders ride high, clear of the mud)
  if (T.dirt) { airBox(G.p, -0.08, 0.08, 1.0, 1.03, zF - 0.12, zF + 0.46, white); airBox(G.p, -0.1, 0.1, 0.94, 0.98, -1.08, -0.45, white); }
  else { airBox(G.p, -0.09, 0.09, wr + 0.3, wr + 0.34, zF - 0.28, zF + 0.3, white); airBox(G.p, -0.11, 0.11, 0.64, 0.7, -1.16, -0.55, white); }
  // handlebars with grips and mirrors
  tube(G.d, -0.38, barY, 0.5, 0.38, barY, 0.5, 0.018, chrome);
  // (V169: a chopper's ape-hangers: the bars up on risers)
  if (T.chopper) for (const s of [-1, 1]) tube(G.d, s * 0.08, 1.05, 0.56, s * 0.3, barY, 0.5, 0.016, chrome);
  for (const s of [-1, 1]) { airBox(G.d, s * 0.38 - 0.05, s * 0.38 + 0.05, barY - 0.02, barY + 0.02, 0.48, 0.52, black); tube(G.d, s * 0.3, barY, 0.52, s * 0.36, barY + 0.2, 0.56, 0.01, black); airBox(G.d, s * 0.36 - 0.06, s * 0.36 + 0.06, barY + 0.18, barY + 0.26, 0.54, 0.58, black); }
  // the exhaust down the right side
  tube(G.d, -0.12, 0.42, 0.3, -0.2, 0.3, -0.2, 0.035, chrome); tube(G.d, -0.2, 0.3, -0.2, -0.24, 0.42, -1.05, 0.045, chrome);
  if (police) {
    // fairing and screen, crash bars, saddlebags, the trunk
    airLoft(G, [{ z: 0.9, w: 0.05, y0: 0.9, y1: 0.96, e: 2 }, { z: 0.86, w: 0.24, y0: 0.74, y1: 1.12, e: 2.6 }, { z: 0.72, w: 0.4, y0: 0.7, y1: 1.18, e: 3 }, { z: 0.58, w: 0.42, y0: 0.72, y1: 1.16, e: 3.2 }], 16, null);
    G.g.addGeo(new THREE.BoxGeometry(0.56, 0.36, 0.02), white, M4(0, 1.33, 0.7, -0.45, 0, 0));
    for (const s of [-1, 1]) { tube(G.d, s * 0.2, 0.36, 0.42, s * 0.36, 0.5, 0.36, 0.022, chrome); tube(G.d, s * 0.36, 0.5, 0.36, s * 0.3, 0.76, 0.5, 0.022, chrome); tube(G.d, s * 0.36, 0.5, 0.36, s * 0.2, 0.4, 0.1, 0.022, chrome); }
    for (const s of [-1, 1]) airBox(G.p, s * 0.24, s * 0.47, 0.36, 0.74, -0.88, -0.32, white);
    for (const s of [-1, 1]) airBox(G.d, Math.min(s * 0.24, s * 0.472), Math.max(s * 0.24, s * 0.472), 0.62, 0.64, -0.88, -0.32, black);
    airBox(G.p, -0.24, 0.24, 0.86, 1.18, -1.0, -0.56, white); airBox(G.d, -0.245, 0.245, 1.02, 1.04, -1.0, -0.56, black);
    tube(G.d, 0.2, 1.18, -0.95, 0.2, 2.2, -0.95, 0.008, black);
    light('head', 0, 0.94, 0.91, 0.1, C(0xfff4d0)); light('drl', 0, 0.8, 0.88, 0.05, C(0xffffff));
    light('tail', 0, 1.06, -1.005, 0.08, C(0xff2a20)); light('tail', 0, 0.68, -1.17, 0.05, C(0xff2a20));
    for (const s of [-1, 1]) { light(s > 0 ? 'indL' : 'indR', s * 0.36, 0.82, 0.86, 0.035, C(0xffa020)); light(s > 0 ? 'indL' : 'indR', s * 0.2, 0.7, -1.12, 0.035, C(0xffa020)); }
  } else if (T.dirt) {
    // a number plate up front and on each side, a small lamp, a tail light under the fender
    airBox(G.p, -0.13, 0.13, 0.9, 1.12, 0.84, 0.87, white); airBox(G.d, -0.1, 0.1, 0.96, 1.06, 0.87, 0.875, dark);
    for (const s of [-1, 1]) airBox(G.p, Math.min(s * 0.12, s * 0.135), Math.max(s * 0.12, s * 0.135), 0.76, 0.94, -0.78, -0.42, white);
    light('head', 0, 1.0, 0.88, 0.05, C(0xfff4d0)); light('tail', 0, 0.9, -1.0, 0.04, C(0xff2a20));
  } else {
    // a small headlight cowl and a sporty tail
    airLoft(G, [{ z: 0.86, w: 0.04, y0: 0.94, y1: 0.98, e: 2 }, { z: 0.8, w: 0.15, y0: 0.82, y1: 1.12, e: 2.4 }, { z: 0.66, w: 0.17, y0: 0.82, y1: 1.15, e: 2.6 }], 12, null);
    airBox(G.p, -0.11, 0.11, 0.86, 0.96, -0.8, -0.5, white);
    light('head', 0, 0.97, 0.87, 0.08, C(0xfff4d0)); light('drl', 0, 0.88, 0.85, 0.04, C(0xffffff));
    light('tail', 0, 0.9, -0.81, 0.06, C(0xff2a20));
    for (const s of [-1, 1]) { light(s > 0 ? 'indL' : 'indR', s * 0.16, 0.95, 0.78, 0.03, C(0xffa020)); light(s > 0 ? 'indL' : 'indR', s * 0.12, 0.85, -0.82, 0.03, C(0xffa020)); }
  }
  // decals: POLICE on the saddlebags, the seal on the fairing
  let decal = null;
  if (police) {
    const dec = new GeoBuilder();
    const put = (x, y0, y1, z0, z1, cell, sd) => {
      const uv = LiveryUV(cell), uB = sd > 0 ? uv[2] : uv[0], uF = sd > 0 ? uv[0] : uv[2];
      const a = [x, y0, z0], b = [x, y0, z1], c = [x, y1, z1], d = [x, y1, z0], n = [sd, 0, 0];
      const tri = (p, q, r, up, uq, ur) => { dec.p.push(...p, ...q, ...r); dec.n.push(...n, ...n, ...n); dec.c.push(1, 1, 1, 1, 1, 1, 1, 1, 1); dec.u.push(...up, ...uq, ...ur); };
      const A = [uB, uv[1]], B = [uF, uv[1]], Cc = [uF, uv[3]], D = [uB, uv[3]];
      if (sd > 0) { tri(a, c, b, A, Cc, B); tri(a, d, c, A, D, Cc); } else { tri(a, b, c, A, B, Cc); tri(a, c, d, A, Cc, D); }
    };
    for (const s of [-1, 1]) { put(s * 0.473, 0.44, 0.56, -0.84, -0.36, 'policeK', s); put(s * 0.423, 0.86, 1.04, 0.56, 0.74, 'seal', s); }
    decal = dec.build();
  }
  const paint = G.p.build(), glassG = G.g.build(), trim = G.d.build();
  const top = new Float32Array(25); for (let i = 0; i < 25; i++) top[i] = 1.0;
  const model = {
    paint, glass: glassG, trim, lit: lit.build(), shadow: paint, lightParts, roofY: 1.25, top, decal,
    bars: police ? [{ kind: 'pod', w: 0.1, x: 0.17, y: 1.1, z: -1.01 }, { kind: 'pod', w: 0.1, x: -0.17, y: 1.1, z: -1.01 }, { kind: 'grille', w: 0.5, x: 0, y: 0.6, z: 0.5 }] : [],
    turret: null, hideRider: false, boxes: [[-T.Wd / 2, T.Wd / 2, 0.3, 1.0, -T.L / 2, T.L / 2], [0, 0, -1, -1, 0, 0]],
    doorStart: { paint: paint.index.count, glass: glassG.index.count, trim: trim.index.count },
    door: { x: T.Wd / 2, za: 0.3, zb: -0.2 },
    wheels: [[0, wr, zF, 1, 1], [0, wr, zR, 0, 1]], seat: [0, 0.9, -0.28], rim: police ? 'steel' : 'sport', hiQ: false,
  };
  CarModels[key] = model;
  return model;
}
// helmets for whoever rides: a shell and a dark visor, following the rider's head
const Helmets = {
  geo() {
    if (this.g) return this.g;
    const shell = new THREE.SphereGeometry(0.155, 16, 12, 0, TAU, 0, Math.PI * 0.62); shell.scale(1, 1.05, 1.18);
    const visor = new THREE.SphereGeometry(0.162, 14, 8, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.32, Math.PI * 0.24); visor.scale(1, 1.05, 1.18);
    this.g = { shell, visor };
    this.mats = { white: new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.3, metalness: 0.1 }), black: new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.3 }), visor: new THREE.MeshStandardMaterial({ color: 0x0c0e12, roughness: 0.08, metalness: 0.6 }) };
    return this.g;
  },
  make(police) {
    const g = this.geo(), grp = new THREE.Group();
    const m = new THREE.Mesh(g.shell, police ? this.mats.white : pick([this.mats.black, this.mats.white])); m.castShadow = true; Cascades.cap(m, 'mid'); grp.add(m);
    const v = new THREE.Mesh(g.visor, this.mats.visor); grp.add(v);
    scene.add(grp);
    return grp;
  },
};
const Moto = {
  // lean into corners on the move; parked, it rests on its stand
  sync(v, dt) {
    const T = v.t;
    const riding = (v.driver || v.isPlayer) && !v.dead;
    const want = riding ? clamp(v.ays / GRAV * (v.speed > 1.5 ? 1 : v.speed / 1.5), -0.78, 0.78) : (v.dead ? 1.45 : 0.14);
    v.lean = damp(v.lean || 0, want, riding ? 7 : 3, dt);
    if (T.quad) v.lean = Quads.roll(v, dt);
    if (T.pedal) Bicycle.sync(v, dt);
    // the rider's helmet: yours here; someone else's when their body is posed on the seat (Peds.seat), so it sits
    // on this frame's head and not last frame's
    if (v.helmet && (v.dead || (!v.isPlayer && !v.drv))) v.helmet.visible = false;
    void T;
  },
  helmet(v, rig) {
    if (!v.helmet) v.helmet = Helmets.make(!!v.t.police);
    const J = rig.pts, i = J_HEAD * 3;
    v.helmet.position.set(J[i], J[i + 1] + 0.03, J[i + 2]);
    v.helmet.rotation.set(0.1, v.h, v.lean || 0, 'YXZ');
    v.helmet.visible = true;
  },
  remove(v) { if (v.helmet) { scene.remove(v.helmet); v.helmet = null; } },
  // a hard hit throws the rider off
  crash(v, impact) {
    if (v.isPlayer && Player.vehicle === v && Player.state === 'car') {
      const vx = v.vx, vz = v.vz;
      Game.exitVehicle(true);
      Player.knock(vx * 0.7, vz * 0.7, 2.5 + impact * 0.08);
      if (Player.rd) { Player.rd.ignoreCar = v; Player.rd.ignoreT = 0.5; }
      Player.hurt(Math.min(60, impact * 2.2), 'bail');
    } else if (v.driver === 'npc' && !v.isPlayer) {
      const p = Peds.ejectDriver(v);
      if (p && !p.dead) { Body.ragdoll(p, v.vx * 0.6, 2.5, v.vz * 0.6, 0.8); p.rd.ignoreCar = v; p.rd.ignoreT = 0.5; p.state = 'fly'; p.hp -= impact * 3; }
      v.driver = null; v.ai = null;
    }
  },
};

// ---------- boats ----------
// a planing hull lofted bow to stern (a V underneath), the console with its screen, outboards on the transom;
// the patrol boat has a cabin, a light bar and POLICE down the sides
function buildBoatModel(key) {
  if (CarModels[key]) return CarModels[key];
  if (VTYPES[key].boatKind) return buildBoatKind(key);
  if (VTYPES[key].jetski) return buildJetski(key);
  if (VTYPES[key].airboat) return buildAirboat(key);
  const T = VTYPES[key], police = !!T.policeBoat, L2 = T.L / 2, Wh = T.Wd / 2;
  const G = { p: new IdxGeo(), g: new IdxGeo(), d: new IdxGeo() }, lit = new GeoBuilder();
  const white = C(0xffffff), dark = C(0x1a1b1d), deck = C(0x8a8a84), blue = C(0x1c2c52), stripe = police ? blue : C(0x2a2a2e), chrome = C(0xb8bcc2);
  const lightParts = {};
  const light = (name, x, y, z, r, col) => { const st = lit.p.length / 3; lit.box(x - r, x + r, y - r, y + r, z - r, z + r, col, true); (lightParts[name] = lightParts[name] || []).push([st, lit.p.length / 3]); };
  // the hull: y = 0 is the waterline
  const hull = [
    { z: -L2, w: Wh * 0.92, y0: -0.35, y1: 0.72, e: 4, eb: 1.35 }, { z: -L2 + 0.4, w: Wh, y0: -0.5, y1: 0.76, e: 4, eb: 1.35 }, { z: -L2 * 0.2, w: Wh, y0: -0.55, y1: 0.8, e: 3.8, eb: 1.3 },
    { z: L2 * 0.45, w: Wh * 0.93, y0: -0.48, y1: 0.86, e: 3.4, eb: 1.3 }, { z: L2 * 0.75, w: Wh * 0.66, y0: -0.25, y1: 0.95, e: 2.8, eb: 1.3 }, { z: L2 * 0.93, w: Wh * 0.26, y0: 0.12, y1: 1.02, e: 2.2, eb: 1.3 }, { z: L2, w: 0.04, y0: 0.55, y1: 1.04, e: 2 },
  ];
  airLoft(G, hull, 26, null, (x, y) => (y > 0.22 && y < 0.36 ? stripe : y < 0.05 ? (police ? blue : C(0x6a2a2a)) : white));
  // the deck, recessed a little inside the gunwale; the console, its windscreen, seats
  airBox(G.d, -Wh + 0.12, Wh - 0.12, 0.62, 0.66, -L2 + 0.2, L2 * 0.72, deck);
  if (police) {
    airBox(G.p, -Wh + 0.25, Wh - 0.25, 0.66, 2.2, -0.9, 1.5, white);
    for (const sd of [1, -1]) airQuad(G.g, [sd * (Wh - 0.24), 1.35, -0.6], [sd * (Wh - 0.24), 1.35, 1.25], [sd * (Wh - 0.24), 2.0, 1.25], [sd * (Wh - 0.24), 2.0, -0.6], white, [sd, 0, 0]);
    airQuad(G.g, [-Wh + 0.3, 1.3, 1.51], [Wh - 0.3, 1.3, 1.51], [Wh - 0.35, 2.05, 1.38], [-Wh + 0.35, 2.05, 1.38], white, [0, 0.3, 1]);
    airBox(G.p, -Wh + 0.2, Wh - 0.2, 2.2, 2.3, -1.0, 1.6, white);
    airCyl(G.d, 0.5, 2.3, 2.55, -0.4, 0.06, dark, 8); airBall(G.p, 0.5, 2.62, -0.4, 0.18, white, 1, 0.6, 1);
    tube(G.d, -0.5, 2.3, -0.6, -0.5, 3.6, -0.6, 0.012, dark);
  } else {
    airBox(G.p, -0.55, 0.55, 0.66, 1.15, 0.2, 0.9, white);
    airQuad(G.g, [-0.65, 1.1, 0.95], [0.65, 1.1, 0.95], [0.6, 1.5, 0.7], [-0.6, 1.5, 0.7], white, [0, 0.4, 1]);
    for (const x of [-0.5, 0.5]) airBox(G.d, x - 0.3, x + 0.3, 0.66, 1.05, -1.0, -0.4, C(0xd8d0c0));
    airBox(G.d, -Wh + 0.25, Wh - 0.25, 0.66, 1.0, -L2 + 0.4, -L2 + 1.2, C(0xd8d0c0));
  }
  // the outboards on the transom
  for (const x of police ? [-0.55, 0.55] : [0]) { airBox(G.d, x - 0.28, x + 0.28, 0.4, 1.25, -L2 - 0.75, -L2 - 0.1, dark); airBox(G.d, x - 0.1, x + 0.1, -0.6, 0.4, -L2 - 0.55, -L2 - 0.3, dark); }
  // a rail round the bow
  for (const sd of [1, -1]) { tube(G.d, sd * (Wh - 0.12), 1.25, L2 * 0.2, sd * 0.3, 1.25, L2 * 0.92, 0.02, chrome); for (const t of [0.25, 0.6, 0.9]) { const z = lerp(L2 * 0.2, L2 * 0.92, t), x = lerp(Wh - 0.12, 0.3, t); tube(G.d, sd * x, 0.95, z, sd * x, 1.25, z, 0.015, chrome); } }
  light('navR', Wh - 0.05, 1.0, L2 * 0.6, 0.05, C(0xff2a20)); light('navG', -Wh + 0.05, 1.0, L2 * 0.6, 0.05, C(0x30ff60)); light('navW', 0, police ? 3.62 : 1.55, police ? -0.6 : 0.8, 0.05, C(0xffffff));
  light('head', 0, police ? 2.24 : 1.2, police ? 1.62 : 0.95, 0.08, C(0xfff4d0));
  let decal = null;
  if (police) {
    const dec = new GeoBuilder();
    const put = (x, y0, y1, z0, z1, cell, sd) => {
      const uv = LiveryUV(cell), uB = sd > 0 ? uv[2] : uv[0], uF = sd > 0 ? uv[0] : uv[2];
      const a = [x, y0, z0], b = [x, y0, z1], c = [x, y1, z1], d = [x, y1, z0], n = [sd, 0, 0];
      const tri = (p, q, r, up, uq, ur) => { dec.p.push(...p, ...q, ...r); dec.n.push(...n, ...n, ...n); dec.c.push(1, 1, 1, 1, 1, 1, 1, 1, 1); dec.u.push(...up, ...uq, ...ur); };
      const A = [uB, uv[1]], B = [uF, uv[1]], Cc = [uF, uv[3]], D = [uB, uv[3]];
      if (sd > 0) { tri(a, c, b, A, Cc, B); tri(a, d, c, A, D, Cc); } else { tri(a, b, c, A, B, Cc); tri(a, c, d, A, Cc, D); }
    };
    for (const sd of [1, -1]) { put(sd * (Wh + 0.012), 0.4, 0.62, -2.6, 0.2, 'policeK', sd); put(sd * (Wh - 0.24), 2.05, 2.15, -0.8, 1.2, 'policeW', sd); }
    decal = dec.build();
  }
  const paint = G.p.build(), glassG = G.g.build(), trim = G.d.build();
  const top = new Float32Array(25); for (let i = 0; i < 25; i++) top[i] = 1.0;
  const model = {
    paint, glass: glassG, trim, lit: lit.build(), shadow: paint, lightParts, roofY: police ? 2.3 : 1.3, top, decal,
    bars: police ? [{ kind: 'roof', w: 1.6, x: 0, y: 2.3, z: 0.6 }] : [],
    turret: null, hideRider: false, boxes: [[-Wh, Wh, -0.4, 0.9, -L2, L2], [-Wh + 0.3, Wh - 0.3, 1.3, 2.05, -0.6, 1.5]],
    doorStart: { paint: paint.index.count, glass: glassG.index.count, trim: trim.index.count },
    door: { x: Wh, za: 0.5, zb: -0.5 },
    wheels: [], seat: police ? [0.35, 0.95, 0.2] : [0.45, 0.9, 0.0], rim: 'steel', hiQ: false,
  };
  function tube(g, x0, y0, z0, x1, y1, z1, r, col) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
    g.addGeo(new THREE.CylinderGeometry(r, r, L, 6), col, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, new THREE.Vector3(1, 1, 1)));
  }
  CarModels[key] = model;
  return model;
}
const Boat = {
  // the water's surface here, or -99 for dry land (the open sea runs past the beach line and round the docks)
  // (V66: the land east of the bay runs down to the south coast's quay: dry there, however far south of the old quay)
  water(x, z) { const w = waterSurfaceAt(x, z); if (w > -50) return w; if (BAY_EAST && x > BAY_QX - 3 && z < QUAY_S2 + 3) return -99; if (z > WALL_BEACH || (z > QUAY_S + 3 && x > JX1 + 3)) return WATER_Y + seaLiftAt(z); return -99; },
  seaWalls() { return this.sw || (this.sw = City.boxes.filter(b => b.sea)); },
  // the bottom under a boat: west of the jetty the beach's slope and the sea floor (groundHeight has them); east of it
  // and out past the lighthouse the game's floor is the quay's (nobody walks there), but to a boat it's deep water
  // (the marina's pontoons stay what they are)
  floor(x, z) {
    const g = groundHeight(x, z);
    if (g > WATER_Y && x > JX0 - 4 && (z > JETTY_END + 4 || (x > JX1 + 4 && z > QUAY_S + 4)) && !(typeof onMarina === 'function' && onMarina(x, z))) return -SEA_DEEP;
    return g;
  },
  step(v, T, dt) {
    const ws = this.water(v.x, v.z), gh = this.floor(v.x, v.z), depth = ws - gh;
    // (V153: an airboat skims over anything wetter than a tree island: the sawgrass flats, mud, a hand's depth of water)
    const air = !!T.airboat, afloat = ws > -50 && depth > (air ? -0.55 : 0.4);
    const pilot = (v.driver || v.ai) && !v.dead;
    let fwd = v.vx * Math.sin(v.h) + v.vz * Math.cos(v.h), lat = v.vx * Math.cos(v.h) - v.vz * Math.sin(v.h);
    v.w = v.w || 0;
    if (afloat && !v.dead) {
      const thr = pilot ? v.throttle : 0;
      const F = thr > 0 ? thr * T.thrust * (v.boost && pilot ? 1.25 : 1) : thr * T.thrust * 0.45;
      fwd += (F - T.dragQ * fwd * Math.abs(fwd) - 0.12 * fwd) * dt;
      // (over the grass and the mud it drags a little, and the sawgrass hisses along the hull)
      if (air && depth < 0.35) fwd -= fwd * (0.22 + clamp(-depth, 0, 0.5) * 0.6) * dt;
      lat *= Math.exp(-dt * 2.4);
      const yawT = pilot ? -v.steer * T.turn * clamp(Math.abs(fwd) / 6, 0.3, 1) * (fwd < -0.5 ? -1 : 1) : 0;
      v.w = damp(v.w, yawT, 2.4, dt);
      v.h = wrapAngle(v.h + v.w * dt);
    } else { fwd *= Math.exp(-dt * (v.dead ? 1 : 5)); lat *= Math.exp(-dt * 6); v.w *= Math.exp(-dt * 6); }
    v.vx = fwd * Math.sin(v.h) + lat * Math.cos(v.h); v.vz = fwd * Math.cos(v.h) - lat * Math.sin(v.h);
    v.x += v.vx * dt; v.z += v.vz * dt;
    // keep to the bay: far out it turns you back
    // (V153: not in the Glades, out past the western hills, a long way but still yours to explore)
    const dd = Math.hypot(v.x - 520, v.z - 900);
    // (V161: further out to the south, along the causeway to Palm Key)
    if (dd > (v.z > 1900 ? 2700 : 1500) && !(typeof nearGlades === 'function' && nearGlades(v.x, v.z, 120))) { v.vx -= (v.x - 520) / dd * 4 * dt; v.vz -= (v.z - 900) / dd * 4 * dt; }
    // (and the hills where they come down to the sea west of the beach: no driving up into them)
    if (v.x < -300 && v.z < 1520 && hillHeight(v.x, v.z) > WATER_Y - 0.4) { if (v.vz < 0) v.vz *= -0.3; v.z += 4 * dt; }
    // an airboat's bow running into a tree island's bank (or the camp's): it stops there
    if (air && afloat) {
      const L2 = T.L / 2, sg = fwd >= 0 ? 1 : -1, bx = v.x + Math.sin(v.h) * L2 * sg, bz = v.z + Math.cos(v.h) * L2 * sg;
      if (ws - this.floor(bx, bz) < -0.6) {
        const f2 = v.vx * Math.sin(v.h) + v.vz * Math.cos(v.h);
        if (Math.abs(f2) > 4) { v.damage(f2 * f2 * 0.6, null); Audio.hit(Math.min(1, Math.abs(f2) / 15), v.x, v.z); if (v.isPlayer) FX.shake = Math.max(FX.shake, Math.min(0.5, Math.abs(f2) / 22)); }
        v.vx -= Math.sin(v.h) * f2 * 1.25; v.vz -= Math.cos(v.h) * f2 * 1.25;
        v.x -= Math.sin(v.h) * 0.06 * sg; v.z -= Math.cos(v.h) * 0.06 * sg;
      }
    }
    // bob on the swell, bow up when it planes, lean out in a turn
    const t = Game.time, wave = Math.sin(t * 1.3 + v.x * 0.11) * 0.07 + Math.sin(t * 0.9 + v.z * 0.13) * 0.05;
    const sink = v.dead ? Math.min(2.5, (v.deadT || 0) * 0.25) : 0;
    // (an airboat over the grass rides on it: up on the mud where it shows, the swell gone in the marsh)
    v.y = (afloat ? (air && depth < 0.3 ? Math.max(ws, gh + 0.06) + wave * clamp(depth / 0.3, 0, 1) : ws + wave) : Math.max(gh, ws > -50 ? ws - 0.3 : gh)) - sink;
    v.pitchA = damp(v.pitchA || 0, -clamp(Math.abs(fwd) / T.vmax, 0, 1) * 0.11 + Math.sin(t * 1.1 + v.z * 0.2) * 0.025, 3, dt);
    v.rollA = damp(v.rollA || 0, clamp(v.w * fwd * 0.035, -0.22, 0.22) + Math.sin(t * 1.4 + v.x * 0.17) * 0.03, 3, dt);
    v.onGround = !afloat; v.inWater = afloat ? 1 : 0; v.slope = v.pitchA;
    // the jetty, the quays and the seawall (but not the line out to sea)
    const walls = this.seaWalls();
    for (const b of walls) b.dead = true;
    const sh = Math.sin(v.h), ch = Math.cos(v.h), st = Vehicles._st;
    let worst = 0;
    for (let i = 0; i < v.cOff.length; i++) {
      const off = T.mo + v.cOff[i];
      st.x = v.x + sh * off; st.z = v.z + ch * off;
      if (!resolveCircle(st, v.cr, v.y - 0.5, null, v.y + 2)) continue;
      const pl = Math.hypot(st.px, st.pz); if (pl < 1e-6) continue;
      const nx = st.px / pl, nz = st.pz / pl, vn = v.vx * nx + v.vz * nz;
      v.x += st.px; v.z += st.pz;
      if (vn < 0) { v.vx -= vn * nx * 1.4; v.vz -= vn * nz * 1.4; worst = Math.max(worst, -vn); }
    }
    for (const b of walls) b.dead = false;
    if (worst > 3) { v.damage(worst * worst * 2.2, null); FX.splash(v.x, v.y, v.z, 2); Audio.hit(Math.min(1, worst / 15), v.x, v.z); if (v.isPlayer) FX.shake = Math.max(FX.shake, Math.min(0.6, worst / 20)); }
    // the wake, and spray off the bow when it's going
    // (a light hand: the splash particles are big and the wake is drawn every frame)
    // (a fine white spray thrown up and back off the stern, a rooster tail at speed; a little foam where it lands)
    if (afloat && Math.abs(fwd) > 2.5) {
      const k = Math.min(1, Math.abs(fwd) / 16), n = Math.random() < dt * 40 ? 2 + (k * 4 | 0) : 0, bx = -Math.sin(v.h), bz = -Math.cos(v.h);
      for (let i = 0; i < n; i++) { const [sx, sz] = v.local(rand(-0.25, 0.25), -T.L / 2 - 0.2); const up = rand(1.2, 3.2) * (0.4 + k), back = rand(1.5, 4) * k; FX.smokeSys.emit(sx, ws + 0.1, sz, bx * back + rand(-0.5, 0.5), up, bz * back + rand(-0.5, 0.5), rand(0.45, 0.85), 0.07, 0.32, 0.95, 0.97, 1, 0.55, 1, 9); }
      if (Math.random() < 3 * dt) { const [fx2, fz2] = v.local(rand(-0.6, 0.6), -T.L / 2 - rand(1, 3)); FX.smokeSys.emit(fx2, ws + 0.03, fz2, 0, 0.05, 0, rand(1.2, 2), 0.3, 0.9, 0.96, 0.98, 1, 0.35, 1, 0); }
    }
    if (afloat && fwd > 9 && Math.random() < 2.5 * dt) { const [bx, bz] = v.local((Math.random() < 0.5 ? -1 : 1) * T.Wd / 2, T.L * 0.2); FX.spray(bx, ws, bz, 0.6); }
    v.rpm = air ? 1100 + Math.abs(v.throttle) * 1700 : 900 + Math.abs(v.throttle) * 4200; v.gas = Math.abs(v.throttle); v.gear = 1;
    // (the airboat's propeller wash: grass and spray thrown back behind it)
    if (air && afloat && v.gas > 0.2 && Math.random() < dt * 30 * v.gas) {
      const [sx, sz] = v.local(rand(-0.8, 0.8), -T.L / 2 - 0.6), bx2 = -Math.sin(v.h), bz2 = -Math.cos(v.h), sp = rand(4, 9) * v.gas;
      if (depth < 0.3) FX.smokeSys.emit(sx, v.y + 0.25, sz, bx2 * sp + rand(-1, 1), rand(0.4, 1.6), bz2 * sp + rand(-1, 1), rand(0.25, 0.5), 0.12, 0.55, 0.55, 0.5, 0.32, 0.6, 1, 9);
      else FX.smokeSys.emit(sx, ws + 0.15, sz, bx2 * sp + rand(-1, 1), rand(0.6, 2.2), bz2 * sp + rand(-1, 1), rand(0.35, 0.7), 0.08, 0.45, 0.94, 0.96, 1, 0.5, 1, 9);
    }
  },
  sync(v, dt) {
    const g = v.group, d = dt;
    g.position.set(v.x, v.y, v.z);
    g.rotation.set(v.pitchA || 0, v.h, v.rollA || 0, 'YXZ');
    v.body.position.y = 0; v.body.rotation.set(0, 0, 0);
    g.updateMatrixWorld();
    v.beam.visible = false;
    // (V153: the airboat's propeller, spinning up with the throttle: the blades blur into a disc)
    if (v.t.airboat && d > 0) {
      if (!v.prop) { v.prop = airboatProp(); v.prop.position.set(0, 1.5, -2.06 + v.t.mo); v.group.add(v.prop); v.propW = 0; v.propA = 0; }
      const want = v.dead ? 0 : (v.driver || v.isPlayer) ? 26 + v.gas * 150 : 0;
      v.propW = damp(v.propW, want, want > v.propW ? 1.8 : 0.6, d);
      v.propA = (v.propA + v.propW * d) % TAU;
      const fast = v.propW > 40, P = v.prop.userData;
      for (const b of P.blades) b.visible = !fast;
      P.disc.material.opacity = clamp((v.propW - 30) / 80, 0, 1) * 0.22;
      v.prop.rotation.z = fast ? v.propA * 0.02 : v.propA;
    }
    if (v.policeUnit && v.barR) {
      const on = v.siren && !v.dead, t = Game.time + (v.id % 7) * 0.13;
      const half = (t * 1.6) % 1 < 0.5, burst = Math.floor(t * 13) % 3 !== 2;
      v.barR.color.setRGB(on && half && burst ? 3.2 : 0.22, 0.02, 0.02); v.barB.color.setRGB(0.02, 0.05, on && !half && burst ? 3.4 : 0.22);
    }
    void dt;
  },
  // where you can step off: the nearest bit of dry land within a few metres, or null out at sea
  landing(v) {
    for (let r = 2; r <= 7; r += 1) for (let k = 0; k < 12; k++) {
      const a = v.h + k / 12 * TAU, x = v.x + Math.sin(a) * r, z = v.z + Math.cos(a) * r;
      // (not out on the port's water, which the game's floor is under: onto a pontoon, the jetty or the quay)
      if (this.water(x, z) - this.floor(x, z) < 0.6 && pointFree(x, z, 0.4)) return [x, z];
    }
    return null;
  },
};
