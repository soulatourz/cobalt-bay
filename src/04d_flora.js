// ============================================================
// Vegetation: tall Mexican fan palms (with the brown skirt of dead fronds), Canary date palms, queen palms,
// broadleaf street trees (ficus, sycamore, jacaranda), pines, Italian cypress and hedges. All instanced,
// alpha-tested cards with soft, rounded normals, swaying a little in the sea breeze.
// ============================================================
class LeafBuilder {
  constructor() { this.p = []; this.n = []; this.u = []; }
  v(p, n, uv) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(uv[0], uv[1]); }
  // a quad from four corners with their own normals and uvs (two triangles, both windings drawn by the material)
  quad(a, b, c, d, na, nb, nc, nd, ua, ub, uc, ud) { this.v(a, na, ua); this.v(b, nb, ub); this.v(c, nc, uc); this.v(a, na, ua); this.v(c, nc, uc); this.v(d, nd, ud); }
  tri(a, b, c, na, nb, nc, ua, ub, uc) { this.v(a, na, ua); this.v(b, nb, ub); this.v(c, nc, uc); }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere();
    return g;
  }
}
const v3 = (x, y, z) => [x, y, z];
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vsc = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const vnorm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vmix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// trunk: a tapered, slightly bent cylinder 1 m tall (scaled per instance), bark uv in metres around and up
function trunkGeo(r0, r1, flare, bend, seg = 9, rows = 8, uScale = 1, vScale = 1) {
  const b = new LeafBuilder();
  const ring = (t) => {
    const r = lerp(r0, r1, t) + flare * Math.exp(-t * 18);
    const ox = bend * t * t;
    const pts = [];
    for (let k = 0; k <= seg; k++) { const a = k / seg * TAU; pts.push([Math.cos(a) * r + ox, t, Math.sin(a) * r, Math.cos(a), Math.sin(a), k / seg]); }
    return pts;
  };
  for (let i = 0; i < rows; i++) {
    const t0 = i / rows, t1 = (i + 1) / rows, A = ring(t0), B = ring(t1);
    for (let k = 0; k < seg; k++) {
      const a0 = A[k], a1 = A[k + 1], b0 = B[k], b1 = B[k + 1];
      const n = q => [q[3], 0.12, q[4]];
      b.quad([a1[0], a1[1], a1[2]], [a0[0], a0[1], a0[2]], [b0[0], b0[1], b0[2]], [b1[0], b1[1], b1[2]], n(a1), n(a0), n(b0), n(b1),
        [a1[5] * uScale, t0 * vScale], [a0[5] * uScale, t0 * vScale], [b0[5] * uScale, t1 * vScale], [b1[5] * uScale, t1 * vScale]);
    }
  }
  return b.build();
}
// fan palm crown: ~22 folded fan leaves on stiff petioles, at the origin (placed on the trunk top per instance)
function fanCrownGeo(R, skirt) {
  const b = new LeafBuilder();
  const N = 24;
  for (let k = 0; k < N; k++) {
    const az = k / N * TAU + R() * 0.25;
    const el = lerp(-0.55, 0.95, (k % 3) / 2 * 0.5 + R() * 0.55);
    const dir = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
    const side = vnorm(vcross(dir, [0, 1, 0]));
    const pet = 0.9 + R() * 0.4;
    const base = vsc(dir, pet);
    // petiole (a thin strip)
    const up0 = vnorm(vcross(side, dir));
    b.quad(vadd([0, 0, 0], vsc(side, -0.035)), vadd([0, 0, 0], vsc(side, 0.035)), vadd(base, vsc(side, 0.03)), vadd(base, vsc(side, -0.03)), up0, up0, up0, up0, [0.48, 0.0], [0.52, 0.0], [0.52, 0.04], [0.48, 0.04]);
    // the fan: two halves folded upward along the midrib, drooping at the tip
    const L = 2.1 + R() * 0.5, Wd = L * 0.5;
    const droop = 0.35 + Math.max(0, -el) * 0.3;
    const out = vnorm(vadd(dir, [0, -droop * 0.5, 0]));
    const tip = vadd(base, vsc(out, L));
    const fold = 0.28;
    const nUp = vnorm(vcross(side, out));
    const mid = vadd(base, vsc(out, L * 0.55));
    const leftE = vadd(vadd(mid, vsc(side, -Wd)), vsc(nUp, Wd * fold)), rightE = vadd(vadd(mid, vsc(side, Wd)), vsc(nUp, Wd * fold));
    const nl = vnorm(vadd(nUp, vsc(side, -0.5))), nr = vnorm(vadd(nUp, vsc(side, 0.5)));
    const nc = vnorm(vadd(nUp, [0, 0.6, 0]));
    // uv: base at (0.5, 0.04), tip at (0.5, 0.98), left/right edges at the sides
    b.quad(base, leftE, vadd(tip, vsc(side, -Wd * 0.25)), tip, nc, nl, nl, nc, [0.5, 0.04], [0.0, 0.55], [0.25, 0.98], [0.5, 0.98]);
    b.quad(base, tip, vadd(tip, vsc(side, Wd * 0.25)), rightE, nc, nc, nr, nr, [0.5, 0.04], [0.5, 0.98], [0.75, 0.98], [1.0, 0.55]);
  }
  return b.build();
}
// the shaggy skirt of dead fronds that hangs under the head of an untrimmed fan palm
function skirtGeo(R, len) {
  const b = new LeafBuilder();
  const N = 14;
  for (let k = 0; k < N; k++) {
    const az = k / N * TAU + R() * 0.3;
    const c = Math.cos(az), s = Math.sin(az);
    const r0 = 0.25, r1 = 0.55 + R() * 0.25;
    const L = len * (0.75 + R() * 0.35), w = 0.9 + R() * 0.4;
    const top = [c * r0, 0.1, s * r0], bot = [c * r1, -L, s * r1];
    const side = [-s, 0, c];
    const n = vnorm([c, 0.25, s]);
    b.quad(vadd(top, vsc(side, -w * 0.4)), vadd(top, vsc(side, w * 0.4)), vadd(bot, vsc(side, w * 0.5)), vadd(bot, vsc(side, -w * 0.5)), n, n, n, n, [0.3, 0.04], [0.7, 0.04], [0.95, 0.95], [0.05, 0.95]);
  }
  return b.build();
}
// a feather palm crown (date or queen palm): arching fronds as bent strips
function featherCrownGeo(R, n, L0, L1, wid, elLo, elHi, drop) {
  const b = new LeafBuilder();
  for (let k = 0; k < n; k++) {
    const az = k / n * TAU * 2.618 % TAU + R() * 0.2;
    const el = lerp(elLo, elHi, R());
    const L = lerp(L0, L1, R());
    const dirH = [Math.cos(az), 0, Math.sin(az)];
    const side = [-Math.sin(az), 0, Math.cos(az)];
    const segs = 5;
    let prev = null;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      // an arc: rises at the elevation angle, then bends down under its own weight
      const a = el - drop * t * t;
      const x = L * (Math.cos(el) * t - 0.0), y = L * (Math.sin(el) * t - drop * 0.45 * t * t * t);
      void a;
      const p = vadd(vsc(dirH, x), [0, y, 0]);
      const tw = 0.25 * t;   // the frond twists a little toward the tip
      const sd = vnorm(vadd(side, [0, tw, 0]));
      const w = wid * (0.45 + 0.55 * Math.sin(Math.min(1, t * 1.15 + 0.08) * Math.PI));
      const nrm = vnorm(vadd(vcross(sd, vnorm(vadd(dirH, [0, Math.sin(el) - drop * t, 0]))), [0, 0.5, 0]));
      const cur = { l: vadd(p, vsc(sd, -w * 0.5)), r: vadd(p, vsc(sd, w * 0.5)), n: nrm[1] < 0 ? vsc(nrm, -1) : nrm, u: 0.02 + 0.96 * t };
      if (prev) b.quad(prev.l, prev.r, cur.r, cur.l, prev.n, prev.n, cur.n, cur.n, [prev.u, 0.0], [prev.u, 1.0], [cur.u, 1.0], [cur.u, 0.0]);
      prev = cur;
    }
  }
  return b.build();
}
// a leafy canopy: clusters of leaves on an uneven ellipsoid, with normals bent outward for soft light
function canopyGeo(R, cells, count, rx, ry, rz, yc, cardS, flat) {
  const b = new LeafBuilder();
  for (let k = 0; k < count; k++) {
    // points on (and a little inside) the ellipsoid, fewer underneath
    let d;
    do { d = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1]; } while (Math.hypot(d[0], d[1], d[2]) > 1 || (d[1] < -0.5 && R() < 0.6));
    const len = Math.hypot(d[0], d[1], d[2]) || 1;
    const sh = 0.7 + 0.3 * Math.sqrt(len);
    const c = [d[0] / len * rx * sh, yc + d[1] / len * ry * sh * (flat ? 0.75 : 1), d[2] / len * rz * sh];
    const nOut = vnorm([d[0] / rx, d[1] / ry + 0.35, d[2] / rz]);
    // a card facing roughly outward, turned randomly about that direction
    const ref = Math.abs(nOut[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let ax = vnorm(vcross(nOut, ref)), ay = vnorm(vcross(ax, nOut));
    const rot = R() * TAU, cr = Math.cos(rot), sr = Math.sin(rot);
    const ax2 = vadd(vsc(ax, cr), vsc(ay, sr)), ay2 = vadd(vsc(ay, cr), vsc(ax, -sr));
    ax = ax2; ay = ay2;
    // tipped off the outward direction a little, so from the side the crown shows leaves and not the edges of flat
    // plates (the shading still uses the outward normal, which keeps the crown round)
    const tilt = (R() - 0.5) * 1.1, ct = Math.cos(tilt), st = Math.sin(tilt);
    ay = vadd(vsc(ay, ct), vsc(nOut, st));
    const s = cardS * (0.75 + R() * 0.5);
    const cell = cells[Math.floor(R() * cells.length)];
    const [u0, v0, u1, v1] = cell;
    const P = (a, bb) => vadd(c, vadd(vsc(ax, a * s), vsc(ay, bb * s)));
    const nn = vnorm(vadd(nOut, [0, 0.25, 0]));
    b.quad(P(-0.5, -0.5), P(0.5, -0.5), P(0.5, 0.5), P(-0.5, 0.5), nn, nn, nn, nn, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
  }
  return b.build();
}
// a column of foliage (Italian cypress) or a cone (pine)
function columnGeo(R, cells, count, r, h, taper) {
  const b = new LeafBuilder();
  for (let k = 0; k < count; k++) {
    const t = R(), y = 0.6 + t * h, rr = r * (1 - Math.pow(t, taper)) * (0.6 + R() * 0.5);
    const a = R() * TAU;
    const c = [Math.cos(a) * rr * 0.6, y, Math.sin(a) * rr * 0.6];
    const nOut = vnorm([Math.cos(a), 0.4, Math.sin(a)]);
    const ax = [-Math.sin(a), 0, Math.cos(a)], ay = [0, 1, 0];
    const s = r * 1.5 * (0.7 + R() * 0.5);
    const [u0, v0, u1, v1] = cells[Math.floor(R() * cells.length)];
    const P = (p, q) => vadd(c, vadd(vsc(ax, p * s), vsc(ay, q * s * 1.2)));
    b.quad(P(-0.5, -0.5), P(0.5, -0.5), P(0.5, 0.5), P(-0.5, 0.5), nOut, nOut, nOut, nOut, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
  }
  return b.build();
}
function branchGeo(R, n, H) {
  // trunk plus a few limbs into the canopy, as one merged geometry (bark uv)
  const parts = [];
  const trunk = trunkGeo(0.2, 0.13, 0.08, 0.15, 7, 4, 1.2, H);
  trunk.scale(1, H, 1);
  parts.push(trunk);
  for (let k = 0; k < n; k++) {
    const g = trunkGeo(0.1, 0.04, 0, 0, 5, 2, 0.6, 2.4);
    g.scale(1, 2.4 + R() * 1.4, 1);
    const az = R() * TAU, tilt = 0.5 + R() * 0.5;
    g.applyMatrix4(new THREE.Matrix4().makeRotationZ(-tilt)).applyMatrix4(new THREE.Matrix4().makeRotationY(az)).applyMatrix4(new THREE.Matrix4().makeTranslation(0, H * (0.75 + R() * 0.2), 0));
    parts.push(g);
  }
  const pos = [], nor = [], uv = [];
  for (const g of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeBoundingSphere();
  return g;
}

// (V153) a red mangrove's wood: three thin trunks leaning out from the middle, and the prop roots arching out from them
// and down into the water all round (y = 0 the ground; the roots go on a little under it)
function mangroveWoodGeo(R) {
  const parts = [];
  const limb = (a, b, r0, r1) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    const g = trunkGeo(r0, r1, 0, 0, 5, 1, 0.5, L * 0.5); g.scale(1, L, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(a[0], a[1], a[2]), q, new THREE.Vector3(1, 1, 1)));
    parts.push(g);
  };
  const tops = [];
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * TAU + R() * 0.8, lean = 0.4 + R() * 0.7, base = [Math.cos(a) * 0.12, 0.9, Math.sin(a) * 0.12], top = [Math.cos(a) * lean, 3.2 + R() * 0.6, Math.sin(a) * lean];
    limb(base, top, 0.11, 0.06); tops.push(base);
  }
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * TAU + R() * 0.4, hy = 0.9 + R() * 1.0, out = 1.6 + R() * 0.9;
    const P = [[Math.cos(a) * 0.12, hy, Math.sin(a) * 0.12], [Math.cos(a) * out * 0.42, hy + 0.3, Math.sin(a) * out * 0.42], [Math.cos(a) * out * 0.82, hy * 0.55, Math.sin(a) * out * 0.82], [Math.cos(a) * out, -0.45, Math.sin(a) * out]];
    for (let i = 0; i < 3; i++) limb(P[i], P[i + 1], 0.055 - i * 0.008, 0.048 - i * 0.008);
  }
  const pos = [], nor = [], uv = [];
  for (const g of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeBoundingSphere();
  return g;
}
// (V153) a bald cypress's limbs (for a tree 15 m tall; scaled with it): long, near level, from the upper third
function cypLimbGeo(R) {
  const parts = [];
  for (let k = 0; k < 7; k++) {
    const g = trunkGeo(0.09, 0.03, 0, 0, 5, 2, 0.6, 2.4);
    g.scale(1, 2.6 + R() * 1.8, 1);
    const az = k / 7 * TAU + R() * 0.6, tilt = 0.9 + R() * 0.5;
    g.applyMatrix4(new THREE.Matrix4().makeRotationZ(-tilt)).applyMatrix4(new THREE.Matrix4().makeRotationY(az)).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 15 * (0.6 + R() * 0.3), 0));
    parts.push(g);
  }
  const pos = [], nor = [], uv = [];
  for (const g of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeBoundingSphere();
  return g;
}
// foliage material: alpha-tested, both sides lit the same (no normal flip), sways in the wind
function foliageMat(map, o = {}) {
  const sway = o.sway || 0, flutter = o.flutter || 0, trunk = !!o.trunk;
  const m = new THREE.MeshStandardMaterial(Object.assign({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.82, metalness: 0, color: 0xffffff }, o.mat || {}));
  // leaf edges: alpha to coverage on the multisampled picture, with the alpha sharpened to about a pixel's width so
  // edges are smooth and leaves solid (not speckled), and kept up in the smaller mip levels so trees don't thin out
  // with distance (after Ben Golus, "Anti-aliased alpha test")
  if (!trunk || (o.mat && o.mat.alphaTest > 0)) m.alphaToCoverage = true;
  m.onBeforeCompile = sh => {
    Atmos.inject(sh, m);
    sh.uniforms.uTimeW = Atmos.U.uTime; sh.uniforms.uWindW = Flora.wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTimeW; uniform vec4 uWindW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      {
        vec3 ip = instanceMatrix[3].xyz;
        float ph = ip.x * 0.37 + ip.z * 0.21;
        float sy = length(instanceMatrix[1].xyz), sx = max(length(instanceMatrix[0].xyz), 0.001);
        float h = ${trunk ? 'position.y * position.y' : '1.0 + position.y * 0.15'};
        // (V141: harder in a wind, the gusts with it; and in a real blow the whole tree leans downwind)
        float amp = ${sway.toFixed(4)} * ${trunk ? 'sy' : '(ip.y + 2.0)'} * uWindW.z;
        float w = sin(uTimeW * 0.9 + ph) * 0.7 + sin(uTimeW * 2.1 + ph * 1.7) * 0.3;
        transformed.x += w * amp * h / sx;
        transformed.z += cos(uTimeW * 0.7 + ph * 1.3) * amp * 0.5 * h / sx;
        { vec3 ld = (vec3(uWindW.x, 0.0, uWindW.y) * mat3(instanceMatrix)) / (sx * sx);
          float lean = ${sway.toFixed(4)} * ${trunk ? 'sy' : '(ip.y + 2.0)'} * uWindW.w * (0.8 + 0.2 * sin(uTimeW * 1.7 + ph));
          transformed.xz += ld.xz * lean * h; }
        ${flutter > 0 ? `transformed += normal * sin(uTimeW * 5.0 + dot(position, vec3(3.1, 2.3, 4.7)) + ph) * ${flutter.toFixed(3)};` : ''}
      }
      #endif`);
    if (m.alphaToCoverage) {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <alphatest_fragment>', `#ifdef USE_ALPHATEST
        #ifdef USE_MAP
        { vec2 tsz = vec2( textureSize( map, 0 ) ), ddx = dFdx( vMapUv * tsz ), ddy = dFdy( vMapUv * tsz );
          diffuseColor.a *= 1.0 + max( 0.0, 0.5 * log2( max( dot( ddx, ddx ), dot( ddy, ddy ) ) ) ) * 0.42; }
        #endif
        float fA2C = ( diffuseColor.a - alphaTest ) / max( fwidth( diffuseColor.a ), 1e-4 ) + 0.5;
        if ( fA2C <= 0.0 ) discard;
        #endif`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        #ifdef USE_ALPHATEST
        gl_FragColor.a = clamp( fA2C, 0.0, 1.0 );
        #endif`);
    }
    if (!trunk) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
        // light coming through the leaves from behind
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += diffuseColor.rgb * uSunT * 0.22 * max(0.0, -dot(normalize(normal), normalize(uSunV)));
          // (V229: looking toward the sun, a leaf glows through, yellow-green)
          { float thr = max(0.0, dot(-normalize(vViewPosition), normalize(uSunV)));
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.15, 1.05, 0.5) * uSunT * uFilmL * (0.05 + 0.3 * thr * thr * thr); }`);
      sh.fragmentShader = 'uniform vec3 uSunT; uniform vec3 uSunV; uniform float uFilmL;\n' + sh.fragmentShader;
      sh.uniforms.uSunT = Flora.sunCol; sh.uniforms.uSunV = Flora.sunView; sh.uniforms.uFilmL = Atmos.U.uFilm;
    }
  };
  m.customProgramCacheKey = () => 'flora2-' + (trunk ? 't' : 'l') + sway + '-' + flutter + (m.alphaToCoverage ? 'a' : '');
  return m;
}

const Flora = {
  sunCol: { value: new THREE.Color() }, sunView: { value: new THREE.Vector3() },
  // the wind for the trees: its direction (x, z), how hard they sway, how far they lean downwind
  wind: { value: new THREE.Vector4(0, 1, 1, 0) },
  sets: [],
  init() {
    const R = mulberry32(777);
    const high = Save.d.settings.quality === 'high';
    const barkFan = Tex.bark_fan_c.clone(); barkFan.needsUpdate = true;
    const mats = {
      fanTrunk: foliageMat(Tex.bark_fan_c, { trunk: true, sway: 0.006, mat: { normalMap: Tex.bark_fan_n, side: THREE.FrontSide, alphaTest: 0, roughness: 0.9 } }),
      dateTrunk: foliageMat(Tex.bark_date_c, { trunk: true, sway: 0.002, mat: { normalMap: Tex.bark_date_n, side: THREE.FrontSide, alphaTest: 0, roughness: 0.92 } }),
      queenTrunk: foliageMat(barkFan, { trunk: true, sway: 0.008, mat: { color: 0xc8c8c4, normalMap: Tex.bark_fan_n, side: THREE.FrontSide, alphaTest: 0, roughness: 0.85 } }),
      bark: foliageMat(Tex.bark_fan_c, { trunk: true, sway: 0.002, mat: { color: 0x9a8a78, normalMap: Tex.bark_fan_n, side: THREE.FrontSide, alphaTest: 0, roughness: 0.92 } }),
      fan: foliageMat(Tex.frond_fan, { sway: 0.006, flutter: 0.02 }),
      dead: foliageMat(Tex.frond_dead, { sway: 0.005, mat: { roughness: 0.95 } }),
      feather: foliageMat(Tex.frond_pin, { sway: 0.006, flutter: 0.03 }),
      leaves: foliageMat(Tex.leaves, { sway: 0.004, flutter: 0.025 }),
      shrub: foliageMat(Tex.shrub, { sway: 0.0, flutter: 0.01 }),
      shrubL: foliageMat(Tex.leaves, { sway: 0.0012, flutter: 0.01 }),
    };
    this.mats = mats;
    // atlas cells (u0, v0, u1, v1): ficus, sycamore (top row of the image), jacaranda, bougainvillea
    const FICUS = [0, 0.5, 0.5, 1], SYC = [0.5, 0.5, 1, 1], JACA = [0, 0, 0.5, 0.5], BOUG = [0.5, 0, 1, 0.5];
    // geometry variants
    const G = {
      fanTrunk: trunkGeo(0.2, 0.15, 0.2, 0.0, 7, 6, 1.0, 12),
      fanCrown: [fanCrownGeo(R, false), fanCrownGeo(R, false), fanCrownGeo(R, false)],
      skirt: [skirtGeo(R, 2.4), skirtGeo(R, 1.2)],
      dateTrunk: trunkGeo(0.45, 0.42, 0.12, 0.0, 9, 4, 3.0, 9),
      dateCrown: [featherCrownGeo(R, 40, 4.2, 5.4, 1.5, -0.25, 1.05, 1.1), featherCrownGeo(R, 40, 4.0, 5.2, 1.5, -0.2, 1.1, 1.0)],
      dateKnob: (() => { const g = new THREE.SphereGeometry(0.75, 7, 5); g.scale(1, 1.1, 1); return g; })(),
      queenTrunk: trunkGeo(0.16, 0.14, 0.06, 0.04, 8, 8, 0.8, 10),
      queenCrown: featherCrownGeo(R, 14, 3.4, 4.2, 1.1, 0.0, 0.9, 2.2),
      ficus: canopyGeo(R, [FICUS], 46, 3.6, 2.6, 3.6, 5.6, 2.2, true),
      syc: canopyGeo(R, [SYC, SYC, FICUS], 40, 3.4, 3.2, 3.4, 6.4, 2.4, false),
      jaca: canopyGeo(R, [JACA, JACA, SYC], 42, 3.8, 2.4, 3.8, 5.6, 2.3, true),
      pine: columnGeo(R, [FICUS], 46, 2.6, 8.5, 1.6),
      cypress: columnGeo(R, [FICUS], 30, 0.8, 9, 3.5),
      treeWood: branchGeo(R, 4, 4.2),
      pineWood: trunkGeo(0.18, 0.08, 0.06, 0, 6, 4, 1, 8),
      // (V116) shrubs and hedges as a small crown of leaf cards round a rounded volume, like the street trees' crowns:
      // full and leafy from every side and lit like foliage (they were six crossed flat cards: a dark lump up close)
      hedge: canopyGeo(mulberry32(4242), [FICUS, SYC, FICUS], 38, 0.8, 0.54, 0.8, 0.62, 0.5, false),
    };
    // where each tree goes
    const lists = { fan: [], date: [], queen: [], ficus: [], syc: [], jaca: [], pine: [], cypress: [], hedge: [], mangrove: [], baldcyp: [], oak: [] };
    for (const t of City.trees) {
      const r = hash2(t.x, t.z);
      const d = districtAt(t.x, t.z);
      let sp;
      if (t.kind === 1) sp = r < 0.72 ? 'fan' : r < 0.86 ? 'date' : 'queen';
      else if (t.kind === 2) sp = r < 0.75 ? 'pine' : 'cypress';
      else if (t.kind === 3) sp = 'fan';
      else if (t.kind === 4) sp = 'cypress';
      else if (t.kind === 5) sp = 'hedge';
      // (V153: the Glades' trees: red mangroves, bald cypress, cabbage palms, the tree islands' hardwoods)
      else if (t.kind === 6) sp = 'mangrove';
      else if (t.kind === 7) sp = 'baldcyp';
      else if (t.kind === 8) sp = 'fan';
      else if (t.kind === 9) sp = r < 0.65 ? 'oak' : 'syc';
      else if (d === 'D') sp = r < 0.7 ? 'ficus' : 'fan';
      else if (d === 'O') sp = r < 0.4 ? 'ficus' : r < 0.6 ? 'jaca' : r < 0.85 ? 'fan' : 'syc';
      else if (d === 'G') sp = r < 0.45 ? 'syc' : r < 0.7 ? 'ficus' : r < 0.85 ? 'jaca' : 'date';
      else if (d === 'N') sp = r < 0.35 ? 'jaca' : r < 0.65 ? 'syc' : r < 0.8 ? 'fan' : 'ficus';
      else sp = r < 0.5 ? 'ficus' : 'syc';
      t.sp = sp;
      lists[sp].push(t);
    }
    const B = (x, z) => groundHeight(x, z);
    const put = (geo, mat, list, place, opts = {}) => {
      if (!list.length) return null;
      const m = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((t, i) => { const o = place(t, i); setInst(m, i, o[0], o[1], o[2], o[3], o[4], o[5], o[6], o[7] || 0, o[8] || 0); });
      m.castShadow = opts.shadow !== false; m.receiveShadow = true;
      m.frustumCulled = false;
      scene.add(m);
      this.sets.push(m);
      Cull.chunk(m, opts.kind || 'big');
      return m;
    };
    // --- fan palms: thin trunks 12-24 m tall, small heads, many with a dead skirt
    for (const t of lists.fan) {
      const r = hash2(t.z, t.x);
      t.H = t.kind === 8 ? 5 + r * 6 * Math.max(0.8, t.s) : (t.kind === 3 ? 16 : 11) + r * (t.kind === 3 ? 9 : 10) * Math.max(0.8, t.s);
      t.lean = (hash2(t.x * 1.3, t.z) - 0.5) * 0.06;
      t.crownV = Math.floor(hash2(t.x, t.z * 1.7) * 3);
      t.skirt = hash2(t.z * 0.7, t.x) < 0.55 ? (hash2(t.x, t.z) < 0.6 ? 1 : 0) : -1;
    }
    const fanTop = t => [t.x + Math.sin(t.rot) * t.lean * t.H, B(t.x, t.z) + t.H, t.z + Math.cos(t.rot) * t.lean * t.H];
    put(G.fanTrunk, mats.fanTrunk, lists.fan, t => [t.x, B(t.x, t.z), t.z, 0, 1, t.H, 1, Math.cos(t.rot) * t.lean, -Math.sin(t.rot) * t.lean]);
    for (let v = 0; v < 3; v++) {
      const l = lists.fan.filter(t => t.crownV === v);
      const m = put(G.fanCrown[v], mats.fan, l, t => { const p = fanTop(t); return [p[0], p[1], p[2], t.rot, 0.95 + t.s * 0.12, 0.95 + t.s * 0.12, 0.95 + t.s * 0.12]; });
      l.forEach((t, i) => { t.can = m; t.ci = i; t.canS = 0.95 + t.s * 0.12; t.canY = fanTop(t)[1]; });
    }
    for (let v = 0; v < 2; v++) put(G.skirt[v], mats.dead, lists.fan.filter(t => t.skirt === v), t => { const p = fanTop(t); return [p[0], p[1] - 0.15, p[2], t.rot, 1, 1, 1]; });
    // --- Canary date palms: thick diamond-scarred trunks, huge round heads of arching fronds
    for (const t of lists.date) { t.H = 5 + hash2(t.z, t.x) * 6; t.crownV = hash2(t.x, t.z) < 0.5 ? 0 : 1; }
    put(G.dateTrunk, mats.dateTrunk, lists.date, t => [t.x, B(t.x, t.z), t.z, t.rot, 1, t.H, 1]);
    put(G.dateKnob, mats.dateTrunk, lists.date, t => [t.x, B(t.x, t.z) + t.H + 0.3, t.z, t.rot, 1, 1, 1]);
    for (let v = 0; v < 2; v++) {
      const l = lists.date.filter(t => t.crownV === v);
      const m = put(G.dateCrown[v], mats.feather, l, t => [t.x, B(t.x, t.z) + t.H + 0.6, t.z, t.rot, 1, 1, 1]);
      l.forEach((t, i) => { t.can = m; t.ci = i; t.canS = 1; t.canY = B(t.x, t.z) + t.H + 0.6; });
    }
    // --- queen palms: slim grey trunks, drooping feathery heads
    for (const t of lists.queen) t.H = 7 + hash2(t.z, t.x) * 5;
    put(G.queenTrunk, mats.queenTrunk, lists.queen, t => [t.x, B(t.x, t.z), t.z, t.rot, 1, t.H, 1]);
    { const m = put(G.queenCrown, mats.feather, lists.queen, t => [t.x + Math.sin(t.rot) * 0.04 * t.H, B(t.x, t.z) + t.H, t.z + Math.cos(t.rot) * 0.04 * t.H, t.rot, 1, 1, 1]);
      lists.queen.forEach((t, i) => { t.can = m; t.ci = i; t.canS = 1; t.canY = B(t.x, t.z) + t.H; }); }
    // --- broadleaf trees: wood + canopy
    const broad = [...lists.ficus, ...lists.syc, ...lists.jaca];
    put(G.treeWood, mats.bark, broad, t => [t.x, B(t.x, t.z), t.z, t.rot, t.s, t.s, t.s]);
    for (const sp of ['ficus', 'syc', 'jaca']) {
      const l = lists[sp];
      const m = put(G[sp], mats.leaves, l, t => [t.x, B(t.x, t.z), t.z, t.rot, t.s, t.s, t.s]);
      if (!m) continue;
      l.forEach((t, i) => {
        t.can = m; t.ci = i; t.canS = t.s; t.canY = B(t.x, t.z);
        const r = hash2(t.x * 0.3, t.z * 0.9);
        m.setColorAt(i, _col.setRGB(0.86 + r * 0.24, 0.9 + r * 0.16, 0.86 + r * 0.14));
      });
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    // --- pines and cypress
    put(G.pineWood, mats.bark, lists.pine, t => [t.x, B(t.x, t.z), t.z, t.rot, t.s, t.s * 1.1, t.s]);
    { const m = put(G.pine, mats.leaves, lists.pine, t => [t.x, B(t.x, t.z), t.z, t.rot, t.s, t.s, t.s]);
      if (m) { lists.pine.forEach((t, i) => { t.can = m; t.ci = i; t.canS = t.s; t.canY = B(t.x, t.z); m.setColorAt(i, _col.setRGB(0.55, 0.68, 0.6)); }); m.instanceColor.needsUpdate = true; } }
    { const m = put(G.cypress, mats.leaves, lists.cypress, t => [t.x, B(t.x, t.z), t.z, t.rot, t.s, t.s, t.s]);
      if (m) { lists.cypress.forEach((t, i) => { t.can = m; t.ci = i; t.canS = t.s; t.canY = B(t.x, t.z); m.setColorAt(i, _col.setRGB(0.5, 0.62, 0.48)); }); m.instanceColor.needsUpdate = true; } }
    // --- (V153) the Glades: red mangroves up on their arching roots, bald cypress (buttressed, a thin flat crown of
    // pale feathery green), the tree islands' broad hardwoods
    { const R2 = mulberry32(1530);
      const tint = (m, l, r0, g0, b0) => { if (!m) return; l.forEach((t, i) => { t.can = m; t.ci = i; t.canS = t.s; t.canY = B(t.x, t.z); const r = hash2(t.x * 0.7, t.z * 0.3); m.setColorAt(i, _col.setRGB(r0 * (0.9 + r * 0.2), g0 * (0.92 + r * 0.16), b0 * (0.9 + r * 0.2))); }); m.instanceColor.needsUpdate = true; };
      const L1 = lists.mangrove;
      if (L1.length) {
        put(mangroveWoodGeo(R2), mats.bark, L1, t => [t.x, B(t.x, t.z), t.z, t.rot, t.s, t.s, t.s]);
        tint(put(canopyGeo(R2, [FICUS, FICUS, SYC], 40, 3.0, 1.5, 3.0, 3.4, 1.9, true), mats.leaves, L1, t => [t.x, B(t.x, t.z), t.z, t.rot, t.s, t.s, t.s]), L1, 0.5, 0.64, 0.46);
      }
      const L2 = lists.baldcyp;
      if (L2.length) {
        for (const t of L2) t.H = (11 + hash2(t.z, t.x) * 8) * t.s;
        put(trunkGeo(0.3, 0.09, 0.5, 0, 8, 7, 1, 8), mats.bark, L2, t => [t.x, B(t.x, t.z), t.z, t.rot, t.s, t.H, t.s]);
        // (its limbs, spreading from the upper third; the crown a broad, ragged flat-topped cloud on them)
        put(cypLimbGeo(R2), mats.bark, L2, t => [t.x, B(t.x, t.z), t.z, t.rot, t.H / 15, t.H / 15, t.H / 15]);
        const m = put(canopyGeo(R2, [SYC, FICUS, SYC], 46, 3.8, 3.0, 3.8, 0, 2.3, true), mats.leaves, L2, t => [t.x, B(t.x, t.z) + t.H - 3.2 * t.s, t.z, t.rot, t.s, t.s * 1.05, t.s]);
        tint(m, L2, 0.68, 0.74, 0.44);
        if (m) L2.forEach(t => { t.canY = B(t.x, t.z) + t.H - 3.2 * t.s; });
      }
      const L3 = lists.oak;
      if (L3.length) {
        put(G.treeWood, mats.bark, L3, t => [t.x, B(t.x, t.z), t.z, t.rot, t.s * 1.25, t.s, t.s * 1.25]);
        tint(put(canopyGeo(R2, [SYC, FICUS, SYC], 52, 5.0, 2.3, 5.0, 5.8, 2.6, true), mats.leaves, L3, t => [t.x, B(t.x, t.z), t.z, t.rot, t.s, t.s, t.s]), L3, 0.6, 0.7, 0.5);
      }
    }
    // --- hedges & shrubs (no collision, low)
    put(G.hedge, mats.shrubL, [...lists.hedge, ...(City.shrubs || [])], t => [t.x, t.y !== undefined ? t.y : B(t.x, t.z), t.z, t.rot, t.s, t.h || t.s, t.s], { shadow: high, kind: "thin" });
    // bougainvillea spilling over some walls
    if (City.bougs && City.bougs.length) {
      const g = canopyGeo(mulberry32(5), [BOUG, BOUG, JACA], 16, 1.6, 1.0, 1.6, 1.2, 1.4, true);
      put(g, mats.leaves, City.bougs, t => [t.x, B(t.x, t.z), t.z, t.rot, t.s, t.s, t.s], { shadow: high });
    }
  },
  update() {
    this.sunCol.value.copy(World.sun.color).multiplyScalar(World.sun.intensity);
    this.sunView.value.copy(Time.dirVec).transformDirection(camera.matrixWorldInverse);
  },
  // (V141: the weather's wind for the trees, gusting with the litter's gusts; every frame, from the main loop)
  windTick() {
    const W = typeof Weather !== 'undefined' ? Weather : { wind: 0.15, windA: 0 }, g = typeof Litter !== 'undefined' ? Litter.gust : 0.5;
    this.wind.value.set(Math.sin(W.windA), Math.cos(W.windA), 0.75 + W.wind * 1.5 + g * W.wind * 0.9, W.wind * W.wind * (1.5 + g * 2.5) * (W.wind > 1 ? 1 + (W.wind - 1) * 1.4 : 1));
  },
};
function hash2(x, z) { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }

// hide tree crowns the camera is inside of, so foliage never fills the screen
const Foliage = { hidden: new Set(), cand: [] };
function updateFoliage(cx, cy, cz, tx, tz) {
  Flora.update();
  const near = new Set();
  if (cy > 0.8 && cy < 40) {
    const x0 = Math.min(cx, tx) - 6, x1 = Math.max(cx, tx) + 6, z0 = Math.min(cz, tz) - 6, z1 = Math.max(cz, tz) + 6;
    Grid.query(x0, z0, x1, z1, Foliage.cand);
    const sx = tx - cx, sz = tz - cz, sl = sx * sx + sz * sz || 1;
    for (const c of Foliage.cand) {
      const t = c.ref;
      if (c.kind !== 'tree' || !t || !t.can) continue;
      const tall = t.sp === 'fan' || t.sp === 'date' || t.sp === 'queen';
      // palm heads are high up: only hide one when the camera is up there with it
      if (tall && Math.abs(cy - (t.canY || 0)) > 4) continue;
      const r = (tall ? 3.4 : 3.6) * (t.canS || 1) + 0.6;
      const k = clamp(((t.x - cx) * sx + (t.z - cz) * sz) / sl, 0, 1);
      const qx = cx + sx * k, qz = cz + sz * k;
      if (d2(t.x, t.z, qx, qz) < r * r || d2(t.x, t.z, cx, cz) < (r + 1) * (r + 1)) near.add(t);
    }
  }
  const show = (t, on) => {
    t.can.getMatrixAt(t.ci, _m4);
    if (on) { _m4.decompose(_v3, _q, _s3); if (t._hs) _s3.copy(t._hs); _m4.compose(_v3, _q, _s3); }
    else { _m4.decompose(_v3, _q, _s3); t._hs = _s3.clone(); _s3.setScalar(0.0001); _m4.compose(_v3, _q, _s3); }
    t.can.setMatrixAt(t.ci, _m4); t.can.instanceMatrix.needsUpdate = true;
  };
  for (const t of Foliage.hidden) if (!near.has(t)) show(t, true);
  for (const t of near) if (!Foliage.hidden.has(t)) show(t, false);
  Foliage.hidden = near;
}
