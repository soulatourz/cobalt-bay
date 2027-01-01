// ============================================================
// People: skinned bodies built from the MakeHuman base mesh (CC0, makehumancommunity.org), retargeted onto
// the game's rig offline (tools/mh). Every person owns one row of a float texture: their 17 skinning
// matrices, then their look (skin, clothes, hair, body shape). Each mesh (a body, a garment, a hairstyle)
// is a single instanced draw whose instances only name a row, so a crowd costs a handful of draw calls.
// ============================================================
const PD_SEGS = 17, PD_LOOK = PD_SEGS * 4, PD_W = PD_LOOK + 27;   // (look slot 19: tattoos, 07e_tattoos.js; 20: jewellery, 07f_jewels.js; 21-24 the cut; 25 dirt on the clothes, below; 26 fading in, Humans.write)
// the head in the bind pose (tools/mh): its middle (x, y, z) and the eyes' height, for where a fade's line runs
const HEAD_C = { m: [0, 1.6763, 0.0419, 1.6663], f: [0, 1.6933, 0.0552, 1.6833] };

// ---------- the packed meshes (src/03c_people.js) ----------
const PeopleData = {
  geos: {}, bodies: {},
  // (a file: three tries, a moment apart, then the reason, for the message on the loading screen)
  async fetchText(url) {
    for (let i = 0; ; i++) {
      try { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + r.statusText); return (await r.text()).trim(); }
      catch (e) { if (i >= 2) throw new Error(`the people's file (${url}) didn't load: ${e.message}`); await new Promise(res => setTimeout(res, 800)); }
    }
  },
  async load() {
    // (packed into the page; or, in the version to share, a file of its own next to it: build.mjs --share)
    const src = PEOPLE_BLOB;
    const b64 = typeof src === 'string' ? src : await this.fetchText(src.url);
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const buf = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    for (const m of PEOPLE_MANIFEST.meshes) this.geos[m.name] = this.geometry(m, buf);
    // (each near body: the direction round its arms, for tattoos)
    for (const g of ['m', 'f']) { const geo = this.geos['body_' + g + '_near']; if (geo) Tattoos.bake(geo, PEOPLE_MANIFEST.bodies[g]); }
    for (const [g, b] of Object.entries(PEOPLE_MANIFEST.bodies)) {
      this.bodies[g] = { bindInv: b.bind.map(e => new THREE.Matrix4().fromArray(e).invert()), dims: b.dims, eyes: b.eyes };
    }
  },
  geometry(m, buf) {
    const g = new THREE.InstancedBufferGeometry();
    const n = m.nv, pq = new Uint16Array(buf, m.pos.off, n * 3), pos = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) { const k = i % 3; pos[i] = m.pos.lo[k] + pq[i] / 65535 * m.pos.span[k]; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(m.index.type === 'u16' ? new Uint16Array(buf, m.index.off, m.ni) : new Uint32Array(buf, m.index.off, m.ni), 1));
    const A = m.attrs, view = (a) => {
      const len = n * a.size;
      if (a.type === 'u8') return new THREE.BufferAttribute(new Uint8Array(buf, a.off, len), a.size);
      if (a.type === 'u8n') return new THREE.BufferAttribute(new Uint8Array(buf, a.off, len), a.size, true);
      if (a.type === 'u16n') return new THREE.BufferAttribute(new Uint16Array(buf, a.off, len), a.size, true);
      const s = new Int16Array(buf, a.off, len), f = new Float32Array(len);
      for (let i = 0; i < len; i++) f[i] = s[i] * a.scale;
      return new THREE.BufferAttribute(f, a.size);
    };
    for (const [k, a] of Object.entries(A)) if (k !== 'region' && k !== 'mat' && k !== 'ao') g.setAttribute(k, view(a));
    if (A.fuvs) {
      const f2 = view(A.fuv).array, f1 = view(A.fuvs).array, f3 = new Float32Array(n * 3);
      const div = A.fuv.type === 'u16n' ? 65535 : 1;
      for (let i = 0; i < n; i++) { f3[i * 3] = f2[i * 2] / div; f3[i * 3 + 1] = f2[i * 2 + 1] / div; f3[i * 3 + 2] = f1[i]; }
      g.setAttribute('fuv', new THREE.BufferAttribute(f3, 3));
      g.deleteAttribute('fuvs');
    }
    if (A.region) {
      // arm and leg coordinates, material (0 skin and clothes, 1/2 eyes, 3 lashes) and baked occlusion in one vec4
      const reg = view(A.region).array, mat = new Uint8Array(buf, A.mat.off, n), ao = new Uint8Array(buf, A.ao.off, n), aux = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { aux[i * 4] = reg[i * 2]; aux[i * 4 + 1] = reg[i * 2 + 1]; aux[i * 4 + 2] = mat[i]; aux[i * 4 + 3] = ao[i] / 255; }
      g.setAttribute('aux', new THREE.BufferAttribute(aux, 4));
    }
    g.computeVertexNormals();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    // morphs live in a float texture, one block of rows per morph, read by vertex index in the shader
    g.userData.morphRows = 0;
    if (m.morph) {
      // stored morphs (int8, each with its scale) go to their slots in the shader's row order; the rest stay zero
      const M = m.morph, ns = M.names.length, nm = M.count || ns, rows = Math.ceil(n / 1024), data = new Float32Array(1024 * rows * nm * 4);
      const q = M.type === 'i8' ? new Int8Array(buf, M.off, ns * n * 3) : new Int16Array(buf, M.off, ns * n * 3);
      for (let k = 0; k < ns; k++) {
        const sc = M.scales[k], o = (M.slots ? M.slots[k] : k) * rows * 1024 * 4, src = k * n * 3;
        for (let i = 0; i < n; i++) { data[o + i * 4] = q[src + i * 3] * sc; data[o + i * 4 + 1] = q[src + i * 3 + 1] * sc; data[o + i * 4 + 2] = q[src + i * 3 + 2] * sc; }
      }
      const t = new THREE.DataTexture(data, 1024, rows * nm, THREE.RGBAFormat, THREE.FloatType);
      t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
      g.userData.morphTex = t; g.userData.morphRows = rows; g.userData.morphNames = M.names;
    }
    return g;
  },
};

// ---------- shaders ----------
const PEOPLE_COVER = /* glsl */`
// what the clothes cover, the same in the vertex stage (ease and stand-off) and the fragment stage (paint);
// cbB is a hard step in the vertex shader and an antialiased one in the fragment shader
float cbNeckY(vec3 b, float neck) {
  float ax = abs(b.x), nStyle = floor(neck), nDepth = fract(neck);
  return b.z > 0.0 ? (1.468 - nDepth * 0.16 + (nStyle > 0.5 && nStyle < 1.5 ? ax * (1.2 + nDepth) : ax * ax * (3.0 + 6.0 * nDepth))) : 1.495 - nDepth * 0.03;
}
float cbTopMask(vec3 b, float armT, vec4 prm) {
  float under = cbB(b.y, cbNeckY(b, prm.w));
  // sleeveless: the torso only, cut by armholes that rise from the armpit to a strap over each shoulder
  // (the arm coordinate spills thinly over the chest and back, so it can't draw this edge)
  if (prm.x < 0.0) return under * (1.0 - cbB(b.y, prm.z)) * cbB(abs(b.x), mix(0.165, 0.112, smoothstep(1.28, 1.37, b.y)));
  if (armT > -1.5) return cbB(armT, prm.x) * under;
  return under * (1.0 - cbB(b.y, prm.z));
}
float cbBottomMask(vec3 b, float legT, float armT, float pantLen) {
  if (legT > -1.5) return cbB(legT, pantLen);
  return armT < -1.5 ? cbB(b.y, 1.06) : 0.0;
}
`;
// ---- the cut (V48, the barber's): a fade's line round the head; the sides and back below it are cut down to stubble
// or the skin. Levels 0 none, 1 taper, 2 low, 3 mid, 4 high (between two: on its way up under the clippers) ----
const PEOPLE_CUT = /* glsl */`
uniform vec4 uHead;
// the line's height above the eyes at the sides (x) and the back (y), and how far below it the hair fades out (z)
vec3 cbFadeL(float lvl) {
  lvl = clamp(lvl, 0.0, 4.0);
  vec3 a = vec3(-0.04, -0.1, 0.01), b = vec3(0.0, -0.055, 0.015), c = vec3(0.03, -0.035, 0.025), d = vec3(0.05, 0.0, 0.03), e = vec3(0.068, 0.035, 0.035);
  return lvl < 1.0 ? mix(a, b, lvl) : lvl < 2.0 ? mix(b, c, lvl - 1.0) : lvl < 3.0 ? mix(c, d, lvl - 2.0) : mix(d, e, lvl - 3.0);
}
// a point of the head: x how far round from the face (0) to the back (1), y its height above the eyes, z the line's
// height there, w how much the fade reaches there (none at the front, where the fringe is)
vec4 cbFadeAt(vec3 p, float lvl) {
  vec3 q = p - uHead.xyz;
  float a = abs(atan(q.x, q.z)) * 0.31830989;
  vec3 F = cbFadeL(lvl);
  return vec4(a, p.y - uHead.w, mix(F.x, F.y, smoothstep(0.5, 0.95, a)), smoothstep(0.22, 0.34, a) * step(0.02, lvl));
}
// beard styles: which part of the beard's area grows (the man's face in the bind pose: the lips 1.576 to 1.600 high
// and 2.5 cm to either side, the nose's tip at 1.623, the jaw's line from under the chin at 1.538 up to the ears).
// 0 as it grows, 1 stubble, 2 short and boxed, 3 full, 4 a goatee, 5 a moustache, 6 a chin strap, 7 clean shaven
float cbBeardMask(vec3 b, float st) {
  if (st < 1.5 || (st > 2.5 && st < 3.5)) return 1.0;
  float ax = abs(b.x), y = b.y;
  float jaw = 1.5382 + 0.0499 * pow(clamp(ax / 0.0961, 0.0, 1.0), 1.6);
  if (st < 2.5) return smoothstep(jaw - 0.017, jaw - 0.012, y);
  float mous = (1.0 - smoothstep(0.026, 0.033, ax)) * smoothstep(1.5965, 1.6005, y) * (1.0 - smoothstep(1.607, 1.613, y));
  if (st < 4.5) {
    float chin = (1.0 - smoothstep(0.023, 0.029, ax - (1.578 - y) * 0.2)) * (1.0 - smoothstep(1.5745, 1.5785, y)) * smoothstep(jaw - 0.014, jaw - 0.006, y);
    float joint = (1.0 - smoothstep(0.031, 0.036, ax)) * smoothstep(0.021, 0.025, ax) * (1.0 - smoothstep(1.599, 1.603, y)) * smoothstep(1.57, 1.574, y);
    return max(max(mous, chin), joint);
  }
  if (st < 5.5) return mous;
  if (st < 6.5) {
    float band = 1.0 - smoothstep(0.008, 0.012, abs(y - (jaw + 0.005)));
    return max(band, smoothstep(0.06, 0.066, ax) * smoothstep(jaw, jaw + 0.012, y));
  }
  return 0.0;
}
// a fade takes the sideburns down with it: the higher the fade, the lower they're blended away (some thinning
// toward the temple even without one)
float cbBurn(vec3 b, float lvl) {
  float top = mix(1.668, 1.612, clamp(lvl / 4.0, 0.0, 1.0));
  return 1.0 - smoothstep(top - 0.024, top + 0.004, b.y) * smoothstep(0.05, 0.064, abs(b.x)) * (0.35 + 0.65 * step(0.02, lvl));
}
// how long a beard is (m): by its style, as thick as it's grown
float cbBeardLen(float st, float amt) {
  float L = st < 0.5 ? 0.007 : st < 1.5 ? 0.0 : st < 2.5 ? 0.0042 : st < 3.5 ? 0.011 : st < 4.5 ? 0.0065 : st < 5.5 ? 0.0048 : st < 6.5 ? 0.004 : 0.0;
  return L * smoothstep(0.55, 0.92, amt);
}
`;
const PEOPLE_VERT_PARS = /* glsl */`
uniform highp sampler2D tPeople;
#if defined(CB_BODY) && !defined(CB_FAR) && !defined(CB_DEPTH)
uniform sampler2D tFace;
#endif
attribute float instPerson;
attribute vec4 skinIndex;
attribute vec4 skinWeight;
uniform highp sampler2D tMorph;
uniform int uMorphRows;
#ifdef CB_BODY
attribute vec4 aux;
attribute vec3 fuv;
varying float vScalp;
uniform vec3 uEye;
#endif
#if defined(CB_BODY) && !defined(CB_FAR) && !defined(CB_DEPTH)
attribute vec2 tat;
varying vec2 vTat;
#endif
#ifdef CB_GARMENT
attribute vec3 uvw;
attribute vec3 tone;
varying vec3 vTone;
varying vec3 vTan;
uniform float uKind;
uniform float uStyle;
#endif
flat varying float vPerson;
varying vec3 vBind;
varying vec4 vAux;
varying vec2 vFuv;
${PEOPLE_CUT}
mat4 cbBone(int p, float i) {
  int x = int(i + 0.5) * 4;
  return mat4(texelFetch(tPeople, ivec2(x, p), 0), texelFetch(tPeople, ivec2(x + 1, p), 0), texelFetch(tPeople, ivec2(x + 2, p), 0), texelFetch(tPeople, ivec2(x + 3, p), 0));
}
mat4 cbSkinMat(int p) {
  mat4 S = cbBone(p, skinIndex.x) * skinWeight.x;
  if (skinWeight.y > 0.0) S += cbBone(p, skinIndex.y) * skinWeight.y;
  if (skinWeight.z > 0.0) S += cbBone(p, skinIndex.z) * skinWeight.z;
  if (skinWeight.w > 0.0) S += cbBone(p, skinIndex.w) * skinWeight.w;
  return S;
}
float cbB(float x, float e) { return x < e ? 1.0 : 0.0; }
${PEOPLE_COVER}
// morph k's offset for this vertex
vec3 cbMD(int k) { int v = gl_VertexID; return texelFetch(tMorph, ivec2(v & 1023, (v >> 10) + k * uMorphRows), 0).xyz; }
// body shape, face, fists and expressions (bodies: heavy slim muscle cloth faceA faceB faceC fist blink smile mouth
// browsUp browsDown clothN old faceD faceE curvy; garments: heavy slim muscle faceA faceB faceC old faceD faceE smile
// mouth curvy). Weights are this person's; zero ones cost nothing.
// morph rows by position, as tools/mh/pack.py lists them (BODY_MORPHS, BODY_MORPHS_FAR, GARMENT_MORPHS)
vec3 cbMorph(int p, vec3 pos) {
  vec3 o = pos;
  if (uMorphRows == 0) return o;
  vec4 w0 = texelFetch(tPeople, ivec2(${PD_LOOK + 6}, p), 0);
  vec4 w3 = texelFetch(tPeople, ivec2(${PD_LOOK + 17}, p), 0);     // age, two more face shapes, curves
  if (w0.x != 0.0) o += cbMD(0) * w0.x;
  if (w0.y != 0.0) o += cbMD(1) * w0.y;
  if (w0.z != 0.0) o += cbMD(2) * w0.z;
#ifdef CB_BODY
#ifndef CB_FAR
  vec4 w1 = texelFetch(tPeople, ivec2(${PD_LOOK + 7}, p), 0);
  if (w3.x != 0.0) o += cbMD(14) * w3.x;
  if (w3.w != 0.0) o += cbMD(17) * w3.w;
  if (pos.y > 1.4) {
    o += cbMD(4) * w1.x + cbMD(5) * w1.y + cbMD(6) * w1.z + cbMD(15) * w3.y + cbMD(16) * w3.z;
    vec4 w2 = texelFetch(tPeople, ivec2(${PD_LOOK + 16}, p), 0);
    if (w2.x != 0.0) o += cbMD(8) * w2.x;
    if (w2.y != 0.0) o += cbMD(9) * w2.y;
    if (w2.z != 0.0) o += cbMD(10) * w2.z;
    if (w2.w > 0.0) o += cbMD(11) * w2.w; else if (w2.w < 0.0) o -= cbMD(12) * w2.w;
  }
  float fw = pos.x > 0.0 ? w0.w : w1.w;
  if (fw != 0.0 && aux.x > 0.85) o += cbMD(7) * fw;
#else
  if (w3.x != 0.0) o += cbMD(5) * w3.x;
  if (w3.w != 0.0) o += cbMD(6) * w3.w;
#endif
#else
  vec4 w1 = texelFetch(tPeople, ivec2(${PD_LOOK + 7}, p), 0);
#ifdef CB_GARMENT
  if (uKind > 13.5) { vec4 w2 = texelFetch(tPeople, ivec2(${PD_LOOK + 16}, p), 0); o += cbMD(9) * w2.y + cbMD(10) * w2.z; }
#endif
  if (w1.x != 0.0) o += cbMD(3) * w1.x;
  if (w1.y != 0.0) o += cbMD(4) * w1.y;
  if (w1.z != 0.0) o += cbMD(5) * w1.z;
  if (w3.x != 0.0) o += cbMD(6) * w3.x;
  if (w3.y != 0.0) o += cbMD(7) * w3.y;
  if (w3.z != 0.0) o += cbMD(8) * w3.z;
  if (w3.w != 0.0) o += cbMD(11) * w3.w;
#endif
  return o;
}
`;
// skin and morph: in the main material at beginnormal (before begin_vertex); the depth material only has begin_vertex
const PEOPLE_VERT_SKIN = /* glsl */`
  int cbP = int(instPerson + 0.5);
  vPerson = instPerson;
  vBind = position;
#ifdef CB_BODY
  vAux = aux; vFuv = fuv.xy; vScalp = fuv.z;
#endif
#if defined(CB_BODY) && !defined(CB_FAR) && !defined(CB_DEPTH)
  vTat = tat;
#endif
  mat4 cbS = cbSkinMat(cbP);
  vec3 cbNrm = normal;
#ifdef CB_GARMENT
  vTone = tone; vAux = vec4(0.0); vFuv = vec2(0.0);
  vTan = normalize((viewMatrix * vec4(mat3(cbS) * uvw, 0.0)).xyz + 1e-6);
#endif
  vec3 cbPos = cbMorph(cbP, position);
#if defined(CB_BODY) && !defined(CB_FAR) && !defined(CB_DEPTH)
  // (V107) the lips sit a few millimetres further back: the base face's mouth, closed, pouted out like a doll's
  if (position.y > 1.45 && position.z > 0.0) cbPos.z -= textureLod(tFace, fuv.xy, 0.0).g * 0.0035;
#endif
#ifdef CB_GARMENT
  // long hair falls in clumps: ripples across the strands, growing toward the ends
  if (uKind < 0.5 && tone.y > 0.36 && (uStyle < 3.5 || uStyle > 5.5)) cbPos += normal * 0.0045 * (0.5 + 0.5 * sin(tone.x * 150.0 + sin(tone.y * 5.0 + tone.x * 40.0) * 1.5)) * smoothstep(0.4, 1.2, tone.y);
  // a beard's shells spread from the skin out to its length (as the style has it there; nothing at its edges), the
  // outer ones combed down the face
  if (uKind > 13.5) {
    vec4 B4 = texelFetch(tPeople, ivec2(${PD_LOOK + 4}, cbP), 0), B22 = texelFetch(tPeople, ivec2(${PD_LOOK + 22}, cbP), 0), B24 = texelFetch(tPeople, ivec2(${PD_LOOK + 24}, cbP), 0);
    float bl = mix(cbBeardLen(B24.y, B4.a) * cbBeardMask(position, B24.y), cbBeardLen(B22.a, B4.a) * cbBeardMask(position, B22.a), B24.z);
    float lay = floor(tone.x + 0.0005), lift = (tone.x - lay) / 0.999;
    cbPos += (normal + uvw * 0.45) * bl * lift * (lay * 0.25);
  }
  // mid-cut (look slot 24 x below 1): the old cut (its instance a quarter over the row) is taken down into the head
  // as the clippers and scissors go, the new one coming up through it
  if (uKind < 0.5) {
    float ck = texelFetch(tPeople, ivec2(${PD_LOOK + 24}, cbP), 0).x;
    if (ck < 0.999) {
      float sk = fract(instPerson) > 0.1 ? mix(1.0, 0.9, smoothstep(0.0, 0.85, ck)) : mix(0.93, 1.0, smoothstep(0.05, 0.9, ck));
      cbPos = uHead.xyz + (cbPos - uHead.xyz) * mix(sk, 1.0, smoothstep(0.37, 0.7, tone.y));
    }
  }
  // a fade: the hair below its line goes in under the scalp (the scalp's own paint draws the stubble there)
  if (uKind < 0.5 && tone.y < 0.37) {
    float fl = texelFetch(tPeople, ivec2(${PD_LOOK + 21}, cbP), 0).x;
    if (fl > 0.02) {
      vec4 fa = cbFadeAt(position, fl);
      // (thinning down toward the line, then gone under the scalp below it)
      cbPos -= normalize(position - uHead.xyz) * fa.w * (smoothstep(fa.z + 0.035, fa.z - 0.002, fa.y) * 0.0065 + step(fa.y, fa.z - 0.008) * 0.05);
    }
  }
  // things in hand only show while held (folded to nothing otherwise): bit 1 the phone, 2 a cup, 4 a bag
  if (uKind > 5.5 && (uKind < 6.5 || (uKind > 11.5 && uKind < 13.5))) {
    float vis = texelFetch(tPeople, ivec2(${PD_LOOK + 15}, cbP), 0).w;
    float bit = uKind < 6.5 ? mod(vis, 2.0) : uKind < 12.5 ? mod(floor(vis / 2.0), 2.0) : floor(vis / 4.0);
    if (bit < 0.5) cbPos = vec3(0.0);
  }
#endif
#if defined(CB_BODY) && !defined(CB_FAR) && !defined(CB_DEPTH)
  // the eyes turn in their sockets: where they look (yaw, pitch) rides in two spare channels
  if (aux.z > 0.5 && aux.z < 2.5) {
    vec2 gz = vec2(texelFetch(tPeople, ivec2(${PD_LOOK + 17}, cbP), 0).w, texelFetch(tPeople, ivec2(${PD_LOOK + 18}, cbP), 0).w);
    if (gz.x != 0.0 || gz.y != 0.0) {
      vec3 ec = vec3(sign(position.x) * uEye.x, uEye.y, uEye.z);
      float cy = cos(gz.x), sy = sin(gz.x), cp = cos(gz.y), sp = sin(gz.y);
      mat3 Ry = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy), Rx = mat3(1.0, 0.0, 0.0, 0.0, cp, sp, 0.0, -sp, cp);
      cbPos = ec + Rx * (Ry * (cbPos - ec));
      cbNrm = Rx * (Ry * cbNrm);
    }
  }
#endif
#ifdef CB_BODY
  {
    // feet are hidden inside the shoes: fold them away into the ankle so they draw nothing
    if (aux.y > 1.03) cbPos = vec3(sign(position.x) * 0.19, 0.08, 0.02);
    // clothes stand a few millimetres off the skin
    vec4 prm = texelFetch(tPeople, ivec2(${PD_LOOK + 8}, cbP), 0);
    vec4 ease = texelFetch(tPeople, ivec2(${PD_LOOK + 15}, cbP), 0);
    float tc = cbTopMask(position, aux.x, prm), bc = cbBottomMask(position, aux.y, aux.x, prm.y) * (1.0 - tc);
    // under clothes: softened shapes with a little ease, more for loose cuts
    if (aux.z < 0.5 && tc + bc > 0.0) {
      cbPos += cbMD(3) * (tc * ease.x + bc * ease.y) + normal * (tc + bc) * 0.0015;
      // and they shade as cloth: the smoothed surface's normals
#ifdef CB_FAR
      if (uMorphRows > 0) cbNrm = normalize(mix(normal, cbMD(4), clamp(tc + bc, 0.0, 1.0)));
#else
      if (uMorphRows > 0) cbNrm = normalize(mix(normal, cbMD(13), clamp(tc + bc, 0.0, 1.0)));
#endif
    }
    // under a skirt the hips, the seat and the thighs are drawn in a little (from just above the hem to the
    // waist), so none of them shows through it as she walks and turns
    float skirtHem = texelFetch(tPeople, ivec2(${PD_LOOK + 13}, cbP), 0).w;
    if (skirtHem > 0.0 && aux.x < -1.5) cbPos -= normal * 0.03 * smoothstep(skirtHem + 0.03, skirtHem + 0.12, position.y) * (1.0 - smoothstep(1.0, 1.06, position.y));
  }
#endif
`;

// someone fading in (just stepped into view: look slot 26): drawn in a dither pattern that fills in as they come
const PEOPLE_FADE = /* glsl */`
float cbBayer(vec2 p) {
  ivec2 q = ivec2(mod(p, 4.0));
  int i = q.x + q.y * 4;
  float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  return (m[i] + 0.5) / 16.0;
}
void cbFadeCut() {
  float f = texelFetch(tPeople, ivec2(${PD_LOOK + 26}, int(vPerson + 0.5)), 0).x;
  if (f < 0.999 && cbBayer(gl_FragCoord.xy) >= f) discard;
}`;
const PEOPLE_FRAG_PARS = /* glsl */`
uniform highp sampler2D tPeople;
uniform sampler2D tFace;
#ifdef CB_BODY
varying float vScalp;
uniform vec3 uEye;
#endif
flat varying float vPerson;
varying vec3 vBind;
varying vec4 vAux;
varying vec2 vFuv;
${PEOPLE_CUT}
#ifdef CB_GARMENT
varying vec3 vTone;
varying vec3 vTan;
uniform float uStyle;
uniform float uKind;
uniform float uFar;
#endif
float cbSSS = 0.0, cbSheen = 0.0, cbRough = 0.8, cbH = 0.0, cbBumpK = 0.0, cbAO = 1.0, cbSpec = 1.0, cbPix = 1.0, cbAlpha = 1.0, cbMetal = 0.0, cbGlint = 0.0;
// (hair: how much of the sky it mirrors (a mass of fibres, not a smooth shell), and its highlights broken up strand by strand)
float cbEnvK = 1.0, cbStrand = 1.0, cbShift = 0.0;
vec4 cbLook(int k) { return texelFetch(tPeople, ivec2(${PD_LOOK} + k, int(vPerson + 0.5)), 0); }
${PEOPLE_FADE}
float cbHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cbNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cbHash(i), cbHash(i + vec2(1, 0)), f.x), mix(cbHash(i + vec2(0, 1)), cbHash(i + vec2(1, 1)), f.x), f.y);
}
// coverage with a soft, antialiased edge: 1 where x < edge
float cbBelow(float x, float edge) { float w = max(fwidth(x), 1e-4); return 1.0 - smoothstep(edge - w, edge + w, x); }

float cbB(float x, float e) { return cbBelow(x, e); }
${PEOPLE_COVER}
// ---- dirt on clothes (V49, laundry): sweat soaking through, dust and grime, spots down the front. Look slot 25:
// sweat, grime and stains (0..1 each) and a seed for where things fall. onTop: on the top (sweat and spots go
// there); armT, legT: along the arm or the leg (-2 elsewhere; garments go by the bind height instead) ----
float cbSq(float x) { return x * x; }
vec3 cbDirt(vec3 b, vec3 cc, vec3 skin, float onTop, float armT, float legT) {
  vec4 D = cbLook(25);
  if (D.x + D.y + D.z < 0.01) return cc;
  float ax = abs(b.x), front = step(0.0, b.z);
  float isArm = step(-1.5, armT), isLeg = step(-1.5, legT);
  // sweat: crescents under the arms (down the side seams and onto the sleeves), a strip down the breastbone, a
  // band down the middle of the back that widens between the shoulder blades, and a patch above the waistband.
  // Each spreads as more soaks through, with a wavering edge and a faint tide line where it stops. (The bind
  // pose: the trunk's middle is about 4 cm in front of z = 0, its sides at about 0.15 out, the armpits at 1.31)
  if (D.x > 0.01 && onTop > 0.5) {
    float fem = cbLook(0).a;
    float pitY = mix(1.31, 1.335, fem);
    float xs = mix(0.155, 0.135, fem) + max(b.y - 1.2, 0.0) * 0.4;     // (the side of the trunk at this height)
    float pit = exp(-cbSq((ax - xs) / 0.045) - cbSq((b.y - pitY + 0.045) / 0.075) - cbSq((b.z - 0.035) / 0.06));
    float chest = exp(-cbSq(ax / (0.015 + 0.026 * smoothstep(1.26, 1.43, b.y))) - cbSq((b.y - 1.3) / 0.09)) * smoothstep(0.08, 0.12, b.z);
    float bz = smoothstep(0.0, -0.04, b.z);
    float back = exp(-cbSq(ax / (0.03 + 0.06 * exp(-cbSq((b.y - 1.3) / 0.09)))) - cbSq((b.y - 1.22) / 0.2)) * bz;
    float low = exp(-cbSq(ax / 0.09) - cbSq((b.y - 1.0) / 0.05)) * bz * 0.8;
    float m = max(pit, max(chest * 0.85, max(back * 0.95, low)));
    float n = cbNoise(b.xy * 11.0 + b.z * 8.0 + D.w * 5.0) * 0.6 + cbNoise(b.xy * 30.0 + b.z * 22.0 + D.w * 3.0) * 0.4;
    float e = m + (n - 0.5) * 0.34 - (1.0 - D.x);
    float s = smoothstep(0.0, 0.06, e), tide = s * (1.0 - smoothstep(0.06, 0.14, e));
    // (wet cloth: darker, the colour deeper, wettest in the middle; pale cloth goes a little see-through and
    // shows the skin)
    float lum = dot(cc, vec3(0.3, 0.59, 0.11));
    vec3 wet = mix(cc * mix(0.55, 0.8, lum), skin * 0.8, 0.3 * smoothstep(0.35, 0.85, lum)) * (1.0 - 0.07 * tide);
    cc = mix(cc, wet, s * (0.72 + 0.28 * smoothstep(0.05, 0.3, e)));
    cbRough = mix(cbRough, cbRough * 0.85, s);
  }
  // dust and grime: the whole thing a little dingier, then where it gathers: the knees, the hems and the seat,
  // the elbows, down the fronts of the thighs where hands get wiped, across the belly where you lean on things;
  // and a few smudges anywhere
  if (D.y > 0.01) {
    float lum = dot(cc, vec3(0.3, 0.59, 0.11));
    cc = mix(cc, mix(cc, vec3(lum) * vec3(1.0, 0.94, 0.82), 0.4) * 0.9, D.y * 0.7);
    float m = 0.0, fr = smoothstep(-0.03, 0.04, b.z);
    if (isLeg > 0.5 || (isArm < 0.5 && b.y < 0.9 && ax < 0.25)) {
      float lt = isLeg > 0.5 ? legT : clamp((0.92 - b.y) / 0.84, 0.0, 1.0);
      m += exp(-cbSq((lt - 0.52) / 0.07)) * fr + smoothstep(0.85, 0.98, lt) * 0.8;
      m += exp(-cbSq((lt - 0.17) / 0.08)) * fr * smoothstep(0.05, 0.11, ax) * 0.7;
    }
    if (isArm > 0.5) m += exp(-cbSq((armT - 0.5) / 0.07)) * (1.0 - fr) * 0.8;
    m += smoothstep(1.0, 0.88, b.y) * smoothstep(0.62, 0.72, b.y) * (1.0 - fr) * (1.0 - isArm) * 0.6;   // (the seat)
    m += exp(-cbSq((b.y - 1.04) / 0.035) - cbSq(ax / 0.11)) * smoothstep(0.04, 0.1, b.z) * onTop * 0.6;
    float n = cbNoise(b.xy * 16.0 + b.z * 12.0 + D.w * 7.0) * 0.65 + cbNoise(b.xy * 55.0 + b.z * 40.0) * 0.35;
    float g = clamp(D.y * 1.4 * (m * (0.45 + 0.55 * n) + smoothstep(0.66, 0.84, n) * 0.45), 0.0, 1.0);
    // (dust shows pale on dark cloth, dirt grey-brown on pale cloth)
    vec3 dust = mix(vec3(0.33, 0.3, 0.25), vec3(0.22, 0.18, 0.13), smoothstep(0.08, 0.4, lum));
    cc = mix(cc, dust, g * 0.65);
    cbRough = mix(cbRough, 0.95, g);
  }
#ifndef CB_FAR
  // spots down the front: coffee, sauce, grease
  if (D.z > 0.01 && onTop > 0.5 && front > 0.5) {
    for (int k = 0; k < 6; k++) {
      if (float(k) >= D.z * 6.0) break;
      vec2 c = vec2(cbHash(vec2(D.w, float(k))) * 0.24 - 0.12, 1.06 + cbHash(vec2(float(k), D.w + 3.1)) * 0.3);
      float r = 0.006 + cbHash(vec2(D.w + 7.7, float(k))) * 0.014;
      vec2 q = b.xy - c; q.y *= 0.8;    // (a drip runs a little longer than it's wide)
      float d = length(q) + (cbNoise(b.xy * 140.0 + float(k) * 9.0) - 0.5) * r * 0.7;
      float sp = smoothstep(r, r * 0.6, d), ring = sp * smoothstep(r * 0.4, r * 0.85, d);
      // (coffee dries light brown with a darker rim, sauce orange-red, grease a darker see-through patch; all of
      // them show less on dark cloth)
      float t = cbHash(vec2(float(k) * 1.7, D.w));
      vec3 tint = t < 0.4 ? vec3(0.66, 0.45, 0.26) : t < 0.7 ? vec3(0.86, 0.36, 0.2) : vec3(0.72, 0.7, 0.66);
      cc = mix(cc, cc * tint * (1.0 - 0.2 * ring), sp * 0.9);
    }
  }
#endif
  return cc;
}
#if defined(CB_BODY) && !defined(CB_FAR)
// ---- tattoos (07e_tattoos.js): the atlas, its cells, and a person's ink at a point of skin ----
uniform sampler2D tTattoo;
varying vec2 vTat;
vec4 cbTatAt(vec4 cell, vec2 uv, vec2 dx, vec2 dy) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  vec4 c = textureGrad(tTattoo, cell.xy + uv * cell.zw, dx * cell.zw, dy * cell.zw);
  vec2 e = min(uv, 1.0 - uv);
  return c * smoothstep(0.0, 0.025, min(e.x, e.y));
}
// sleeves 1-4 (320 x 1024 each), pieces 1-8 (192 x 384, four to a row), small ones 1-12 (128 x 128, six to a row)
vec4 cbTatSleeve(float i) { return vec4((i - 1.0) * 0.15625, 0.0, 0.15625, 1.0); }
vec4 cbTatPiece(float i) { float k = i - 1.0; return vec4(0.625 + mod(k, 4.0) * 0.09375, floor(k / 4.0) * 0.375, 0.09375, 0.375); }
vec4 cbTatSmall(float i) { float k = i - 1.0; return vec4(0.625 + mod(k, 6.0) * 0.0625, 0.75 + floor(k / 6.0) * 0.125, 0.0625, 0.125); }
// a design round a limb: centred at angle c (turns), hw turns to either side, from t0 to t1 along it
vec4 cbTatWrap(vec4 cell, float ang, vec2 dA, float t, vec2 dT, float c, float hw, float t0, float t1) {
  float d = ang - c; d -= floor(d + 0.5);
  vec2 k = vec2(0.5 / hw, 1.0 / (t1 - t0));
  return cbTatAt(cell, vec2(d * k.x + 0.5, (t - t0) * k.y), vec2(dA.x, dT.x) * k, vec2(dA.y, dT.y) * k);
}
const float CB_TAT_HAND = 0.0;   // where round the hand its back is (turns from the outside of the arm)
vec4 cbTattoo(vec3 b, float armT, float legT) {
  vec4 T = cbLook(19);
  if (T.x + T.y + T.z + T.w < 0.5) return vec4(0.0);
  // (the derivatives first, outside any branch)
  float fade = mod(floor(T.w + 0.5), 10.0) / 9.0, ch = mod(floor(T.w / 10.0 + 0.001), 10.0), bk = floor(T.w / 100.0 + 0.001);
  float blur = 1.0 + 2.5 * fade;    // old ink spreads a little
  float ang = atan(vTat.y, vTat.x) / 6.2831853;
  vec2 dA = vec2(dFdx(ang), dFdy(ang)); dA -= floor(dA + 0.5); dA *= blur;
  vec2 dT = vec2(dFdx(armT), dFdy(armT)) * blur;
  vec2 dL = vec2(dFdx(legT), dFdy(legT)) * blur;
  float nAng = atan(b.x, b.z - 0.03) / 6.2831853;   // round the neck (its middle is about 3 cm in front of the spine's line)
  vec2 dN = vec2(dFdx(nAng), dFdy(nAng)); dN -= floor(dN + 0.5); dN *= blur;
  vec2 dY = vec2(dFdx(b.y), dFdy(b.y)) * blur, dX = vec2(dFdx(b.x), dFdy(b.x)) * blur;
  vec4 ink = vec4(0.0);
  if (armT > -0.1) {
    float code = b.x > 0.0 ? T.x : T.y;
    if (code > 0.5) {
      float s = floor(code / 100.0 + 0.001), u = mod(floor(code / 10.0 + 0.001), 10.0), f = mod(floor(code + 0.5), 10.0);
      if (s > 0.5) {
        if (armT < 1.0) { ink = cbTatAt(cbTatSleeve(s), vec2(fract(ang + 0.5), clamp(armT, 0.0, 1.0)), vec2(dA.x, dT.x), vec2(dA.y, dT.y)); ink.a *= smoothstep(-0.02, 0.03, armT); }
      } else {
        // a piece on the outside of the forearm (words run down its front), and one on the outside of the upper arm
        // (round each arm the angles run opposite ways: the front is -0.25 turns on the +x arm, +0.25 on the other)
        if (f > 0.5) { vec4 c = cbTatWrap(cbTatPiece(f), ang, dA, armT, dT, f > 5.5 && f < 7.5 ? (b.x > 0.0 ? -0.25 : 0.25) : 0.0, 0.23, 0.58, 0.95); if (c.a > ink.a) ink = c; }
        if (u > 0.5) { vec4 c = cbTatWrap(cbTatPiece(u), ang, dA, armT, dT, 0.0, 0.17, 0.08, 0.42); if (c.a > ink.a) ink = c; }
      }
    }
    // the backs of the hands: which ones (1 the +x one, 2 the other, 3 both), and what
    float hs = mod(floor(T.z / 256.0 + 0.001), 4.0), hd = mod(floor(T.z / 16.0 + 0.001), 16.0);
    if (hd > 0.5 && armT > 1.0 && (hs > 2.5 || (hs > 1.5 ? b.x < 0.0 : b.x > 0.0))) {
      vec4 c = cbTatWrap(cbTatSmall(hd), ang, dA, armT, dT, CB_TAT_HAND, 0.17, 1.03, 1.17);
      if (c.a > ink.a) ink = c;
    }
  } else if (legT > -0.1) {
    // a calf: a piece on the outside toward the back (round the other way on the -x leg)
    float ld = b.x > 0.0 ? mod(floor(T.z / 1024.0 + 0.001), 16.0) : mod(floor(T.z / 16384.0 + 0.001), 16.0);
    if (ld > 0.5) ink = cbTatWrap(cbTatPiece(ld), ang, dA, legT, dL, b.x > 0.0 ? 0.12 : -0.12, 0.16, 0.6, 0.9);
  } else {
    if (b.y > 1.45 && b.y < 1.63) {
      // the neck (from the collar, about 1.5 in the bind pose, up to the jaw, about 1.6): on the +x side below the
      // ear, or a word across the throat
      float nd = mod(floor(T.z + 0.5), 16.0);
      if (nd > 0.5) {
        bool word = nd > 2.5 && nd < 3.5;
        ink = word ? cbTatWrap(cbTatSmall(nd), nAng, dN, -b.y, -dY, 0.0, 0.13, -1.575, -1.52) : cbTatWrap(cbTatSmall(nd), nAng, dN, -b.y, -dY, 0.2, 0.07, -1.6, -1.53);
      }
    }
    // the chest (as seen from in front: +x on the right): a pair below the collarbones, mirrored; a word across;
    // a rose on the breastbone
    if (ch > 0.5 && b.z > 0.0 && b.y > 1.15 && b.y < 1.42) {
      vec4 c = vec4(0.0);
      if (ch < 1.5 || ch > 3.5) {
        float sx = abs(b.x), sg = sign(b.x);
        c = cbTatAt(cbTatSmall(ch < 1.5 ? 2.0 : 1.0), vec2((sx - 0.035) / 0.085, (1.38 - b.y) / 0.085), vec2(dX.x * sg, -dY.x) / 0.085, vec2(dX.y * sg, -dY.y) / 0.085);
      } else if (ch < 2.5) {
        // (the word's cell stands on end: its letters' tops to the cell's left, read from its bottom up)
        c = cbTatAt(cbTatPiece(7.0), vec2((1.385 - b.y) / 0.1, 1.0 - (b.x + 0.14) / 0.28), vec2(-dY.x / 0.1, -dX.x / 0.28), vec2(-dY.y / 0.1, -dX.y / 0.28));
      } else {
        c = cbTatAt(cbTatPiece(1.0), vec2((b.x + 0.06) / 0.12, (1.39 - b.y) / 0.2), vec2(dX.x / 0.12, -dY.x / 0.2), vec2(dX.y / 0.12, -dY.y / 0.2));
      }
      if (c.a > ink.a) ink = c;
    }
    // the upper back, between the shoulder blades (as seen from behind: -x on the right)
    if (bk > 0.5 && b.z < 0.0 && b.y > 1.08 && b.y < 1.44) {
      vec4 c = cbTatAt(cbTatPiece(bk), vec2((0.085 - b.x) / 0.17, (1.42 - b.y) / 0.31), vec2(-dX.x / 0.17, -dY.x / 0.31), vec2(-dX.y / 0.17, -dY.y / 0.31));
      if (c.a > ink.a) ink = c;
    }
  }
  return ink;
}
// ---- jewellery (07f_jewels.js): a chain round the neck with a pendant, a watch on the left wrist, studs in the ears.
// Each piece paints over skin and clothes alike; metal is metal (cbMetal 1: its colour is what it reflects)
vec3 cbMetalC(float m) {
  return m < 0.5 ? vec3(1.0, 0.76, 0.33) : m < 1.5 ? vec3(0.88, 0.89, 0.9) : m < 2.5 ? vec3(0.97, 0.66, 0.52) : m < 3.5 ? vec3(0.9, 0.91, 0.92) : m < 4.5 ? vec3(0.62, 0.64, 0.66) : m < 5.5 ? vec3(0.04, 0.04, 0.045) : vec3(0.82, 0.83, 0.84);
}
// (how much of it is mirror: the golds keep some of their own warmth whatever the sky they reflect)
float cbMetalK(float m) { return m < 0.5 || (m > 1.5 && m < 2.5) ? 0.5 : m > 4.5 && m < 5.5 ? 0.2 : 0.7; }
// a glint where a facet catches the light: small and sharp, a few to the centimetre (q in metres, k cells a metre)
float cbSpark(vec2 q, float k) {
  vec2 c = floor(q * k), f = fract(q * k) - 0.5;
  float h = cbHash(c + 3.1);
  return step(0.7, h) * smoothstep(0.36, 0.0, length(f)) * (0.55 + 0.45 * sin(h * 40.0 + vBind.x * 700.0 + vBind.z * 500.0));
}
void cbJewel(vec3 b, float armT, float fem, vec4 J, inout vec3 col) {
  // (the derivatives first, outside any branch)
  float fy = max(fwidth(b.y), 1e-4), fa = max(fwidth(armT), 1e-4);
  float ang = atan(vTat.y, vTat.x) / 6.2831853;
  vec2 dA = vec2(dFdx(ang), dFdy(ang)); dA -= floor(dA + 0.5);
  float fang = max(abs(dA.x) + abs(dA.y), 1e-4);
  float fb = max(length(fwidth(b)), 1e-4);
  // ---- the chain, and what hangs from it ----
  if (J.x > 0.5 && b.y > 1.3 && b.y < 1.53 && abs(b.x) < 0.105) {
    float kind = mod(floor(J.x + 0.5), 10.0), pend = mod(floor(J.x / 10.0 + 0.001), 10.0), met = mod(floor(J.x / 100.0 + 0.001), 10.0), pmet = floor(J.x / 1000.0 + 0.001);
    float yBack = fem > 0.5 ? 1.506 : 1.494, ySide = fem > 0.5 ? 1.486 : 1.478;
    float yLow = (fem > 0.5 ? 1.405 : 1.392) + (kind > 2.5 ? 0.014 : 0.0);
    float hw = kind < 1.5 ? 0.0017 : kind < 2.5 ? 0.0029 : kind < 3.5 ? 0.0046 : 0.0056;
    float ax = abs(b.x), u = clamp(ax / 0.085, 0.0, 1.0);
    float yF = yLow + (ySide - yLow) * pow(u, 1.7), slope = (ySide - yLow) * 1.7 * pow(max(u, 1e-3), 0.7) / 0.085;
    float back = smoothstep(0.03, -0.03, b.z);
    float yc = mix(yF, mix(ySide, yBack, smoothstep(0.0, -0.035, b.z)), back);
    float d = abs(b.y - yc) / sqrt(1.0 + slope * slope * (1.0 - back));
    float aa = fy * 1.2;
    float cov = (1.0 - smoothstep(hw - aa, hw + aa, d)) * (1.0 - smoothstep(0.092, 0.102, ax));
    // the links along it
    float s = atan(b.x, b.z - 0.02) * 0.07, t = clamp((b.y - yc) / hw, -1.0, 1.0);
    float sh = 1.0;
    if (kind < 1.5) sh = 0.7 + 0.3 * step(0.5, fract(s / 0.0028));
    else if (kind < 2.5) sh = 0.55 + 0.45 * sin(fract((s + t * hw * 1.4) / 0.0045) * 3.14159);
    else { float lk = fract(s / 0.0095); sh = (0.5 + 0.5 * smoothstep(0.0, 0.18, lk) * smoothstep(1.0, 0.78, lk)) * (1.0 - 0.35 * t * t); }
    float glint = kind > 3.5 ? cbSpark(vec2(s, b.y), 700.0) : 0.0;
    vec3 mc = cbMetalC(met);
    vec3 cc = kind > 3.5 ? mix(vec3(0.98), mc, 0.22) : mc;
    // the pendant at the bottom: a cross, a medallion, a dog tag
    float pc = 0.0;
    if (pend > 0.5 && b.z > 0.04) {
      float py = yLow - hw * 0.5;
      if (pend < 1.5) pc = max(step(ax, 0.0033) * step(py - 0.042, b.y) * step(b.y, py), step(abs(b.y - (py - 0.013)), 0.0033) * step(ax, 0.0105));
      else if (pend < 2.5) { float r = length(vec2(b.x, b.y - (py - 0.0145))); pc = 1.0 - smoothstep(0.0128, 0.0128 + aa, r); sh = mix(sh, 0.62 + 0.38 * smoothstep(0.0095, 0.0115, r) + 0.2 * cbNoise(b.xy * 900.0), pc); }
      else { vec2 q = abs(vec2(b.x, b.y - (py - 0.018))) - vec2(0.0072, 0.0125); pc = 1.0 - smoothstep(0.0018, 0.0018 + aa, length(max(q, 0.0))); sh = mix(sh, 0.86, pc); }
    }
    cov = max(cov, pc);
    if (cov > 0.001) {
      cc = mix(cc, cbMetalC(pmet), pc);
      bool iced = kind > 3.5 && pc < 0.5;
      col = mix(col, cc * (iced ? 0.82 + 0.18 * sh : sh), cov);
      cbMetal = mix(cbMetal, iced ? 0.15 : cbMetalK(pc > 0.5 ? pmet : met), cov); cbRough = mix(cbRough, iced ? 0.08 : 0.26, cov); cbSSS *= 1.0 - cov; cbSpec = mix(cbSpec, 1.0, cov);
      cbH += cov * (0.0004 + 0.0004 * sh); cbGlint += cov * glint * (1.0 - pc);
    }
  }
  // ---- the watch: on the left wrist (the +x arm), its face on the back of the wrist, at ten past ten ----
  if (J.y > 0.5 && b.x > 0.0 && armT > 0.88 && armT < 1.03) {
    float kind = mod(floor(J.y + 0.5), 10.0), met = mod(floor(J.y / 10.0 + 0.001), 10.0), strap = floor(J.y / 100.0 + 0.001);
    float tc = 0.953, bw = 0.019;
    float da = ang - floor(ang + 0.5);
    float band = 1.0 - smoothstep(bw - fa, bw + fa, abs(armT - tc));
    vec2 p = vec2(da / 0.118, (armT - tc) / 0.04);
    float r = length(p), ra = max(length(vec2(fang / 0.118, fa / 0.04)), 1e-3);
    float face = 1.0 - smoothstep(1.0 - ra, 1.0 + ra, r);
    vec3 mc = cbMetalC(met);
    vec3 sc = strap < 0.5 ? mc : strap < 1.5 ? vec3(0.03, 0.028, 0.026) : strap < 2.5 ? vec3(0.2, 0.105, 0.055) : vec3(0.035);
    float lk = fract(da / 0.03);
    float ssh = strap < 0.5 ? 0.66 + 0.34 * smoothstep(0.0, 0.25, lk) * smoothstep(1.0, 0.7, lk) : strap < 2.5 ? 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.12, abs(abs(armT - tc) - bw * 0.72) / bw)) : 1.0;
    float cov = max(band, face);
    if (cov > 0.001) {
      vec3 cc = sc * ssh;
      float m1 = strap < 0.5 ? cbMetalK(met) : 0.0, ro = strap < 0.5 ? 0.26 : strap < 2.5 ? 0.5 : 0.78;
      if (kind > 4.5 && kind < 5.5 && strap < 0.5) { cc = mix(vec3(0.97), mc, 0.22); m1 = 0.15; cbGlint += band * cbSpark(vec2(da * 0.17, armT * 0.5), 700.0); ro = 0.08; }
      if (face > 0.001) {
        // the case round the dial; the hour marks; the hands
        float ring = smoothstep(0.78, 0.84, r);
        vec3 dial = kind < 1.5 ? vec3(0.05, 0.055, 0.05) : kind < 2.5 ? vec3(0.012) : kind < 3.5 ? vec3(0.82, 0.82, 0.8) : kind < 4.5 ? vec3(0.88, 0.84, 0.74) : kind < 5.5 ? vec3(0.86) : vec3(0.015);
        float a2 = atan(p.x, p.y);
        float idx = step(0.58, r) * step(r, 0.72) * step(0.86, cos(a2 * 12.0));
        vec2 hm = vec2(sin(0.35), cos(0.35)), hh = vec2(sin(-1.05), cos(-1.05));
        float lm = dot(p, hm), lh = dot(p, hh);
        float hands = max(step(abs(p.x * hm.y - p.y * hm.x), 0.05) * step(0.0, lm) * step(lm, 0.66), step(abs(p.x * hh.y - p.y * hh.x), 0.065) * step(0.0, lh) * step(lh, 0.44));
        vec3 ink = dial.r > 0.5 ? vec3(0.025) : vec3(0.85);
        vec3 dc = mix(dial, ink, max(idx, hands));
        // (a diver's bezel; a chronograph's three small dials; a tourbillon's open works)
        if (kind > 1.5 && kind < 2.5) dc = mix(dc, vec3(0.03, 0.06, 0.16), step(0.7, r) * (1.0 - ring));
        if (kind > 2.5 && kind < 3.5) { float sd = min(min(length(p - vec2(0.0, 0.36)), length(p - vec2(-0.34, -0.12))), length(p - vec2(0.34, -0.12))); dc = mix(dc, dial * 0.78, (1.0 - step(0.16, sd)) * (1.0 - hands)); }
        if (kind > 5.5) { float g = step(0.52, cbNoise(p * 9.0 + 3.0)) * step(r, 0.7); dc = mix(dc, cbMetalC(0.0) * 0.75, g * (1.0 - hands)); }
        vec3 cs = kind < 1.5 ? vec3(0.04) : kind > 4.5 && kind < 5.5 ? vec3(0.93) : mc;
        vec3 fc = mix(dc, cs, ring);
        float fm = kind < 1.5 ? 0.0 : ring * (kind > 4.5 && kind < 5.5 ? 0.15 : cbMetalK(met)), fr = mix(0.06, kind < 1.5 ? 0.6 : 0.22, ring);
        cc = mix(cc, fc, face); m1 = mix(m1, fm, face); ro = mix(ro, fr, face);
        cbGlint += face * ring * (kind > 4.5 && kind < 5.5 ? cbSpark(p * 0.02, 160.0) : 0.0);
      }
      col = mix(col, cc, cov);
      cbMetal = mix(cbMetal, m1, cov); cbRough = mix(cbRough, ro, cov); cbSSS *= 1.0 - cov; cbSpec = mix(cbSpec, 1.1, cov);
      cbH += cov * (0.0011 + 0.0004 * face);
    }
  }
  // ---- earrings: a stud in each lobe ----
  if (J.z > 0.5 && b.y > 1.6 && b.y < 1.66 && abs(b.x) > 0.06) {
    float kind = mod(floor(J.z + 0.5), 10.0), met = mod(floor(J.z / 10.0 + 0.001), 10.0);
    vec3 lobe = fem > 0.5 ? vec3(0.0755, 1.637, 0.059) : vec3(0.0745, 1.622, 0.051);
    float rr = length(vec3(abs(b.x), b.y, b.z) - lobe), rad = kind < 1.5 ? 0.0032 : 0.0042;
    float cov = 1.0 - smoothstep(rad - fb, rad + fb, rr);
    if (cov > 0.001) {
      vec3 cc = kind < 1.5 ? cbMetalC(met) : vec3(0.95);
      col = mix(col, cc, cov); cbMetal = mix(cbMetal, kind < 1.5 ? cbMetalK(met) : 0.1, cov); cbRough = mix(cbRough, 0.08, cov); cbSSS *= 1.0 - cov; cbSpec = mix(cbSpec, 1.5, cov);
      cbGlint += cov * (kind > 1.5 ? 0.5 + 0.5 * sin(b.y * 2600.0 + b.z * 1900.0) : 0.0);
    }
  }
}
#endif
vec3 cbPerturb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDir) {
  vec3 vSigmaX = normalize(dFdx(surf_pos.xyz));
  vec3 vSigmaY = normalize(dFdy(surf_pos.xyz));
  vec3 R1 = cross(vSigmaY, surf_norm);
  vec3 R2 = cross(surf_norm, vSigmaX);
  float fDet = dot(vSigmaX, R1) * faceDir;
  vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
  return normalize(abs(fDet) * surf_norm - vGrad);
}
`;

// the paint: decides per pixel whether it's skin, a top, the trousers, an eye..., and how it shades
const PEOPLE_FRAG_BODY = /* glsl */`
{
  vec3 b = vBind;
  float armT = vAux.x, legT = vAux.y, mat = vAux.z;
  cbAO = mix(1.0, vAux.w, 0.85);
  vec4 L0 = cbLook(0), L1 = cbLook(1), L2 = cbLook(2), L4 = cbLook(4), L5 = cbLook(5), L8 = cbLook(8);
  vec3 skin = L0.rgb, col = skin;
  float fem = L0.a;
  float pix = length(fwidth(b));                     // how much body one pixel covers
  cbPix = pix;
  if (mat > 2.5) {
    // lashes: the upper ones a dark fringe from the lid that breaks into clumps and thins toward the tips,
    // the lower ones short and faint (alpha-to-coverage softens both)
    vec3 e = vec3(abs(b.x) - uEye.x, b.y - uEye.y, b.z - uEye.z);
    float clump = cbHash(vec2(floor(atan(e.x, e.y + 0.012) * 38.0), 7.0));
    if (e.y < -0.0031) {
      float t = clamp((-0.0035 - e.y) / 0.0045, 0.0, 1.0);
      cbAlpha = 0.32 * (1.0 - t) * mix(1.0, clump, 0.5);
    } else {
      float t = clamp((e.y + 0.003) / 0.0075, 0.0, 1.0);
      cbAlpha = (1.0 - 0.75 * t) * mix(1.0, step(0.25 + 0.5 * t, clump), 0.85 * t);
    }
    if (cbAlpha < 0.03) discard;
    col = L4.rgb * 0.2 + 0.006; cbRough = 0.7; cbSpec = 0.3;
  } else if (mat > 0.5) {
    // eyes: sclera, iris with fibres and a darker rim, pupil; wet and glossy
    vec2 e = vFuv * 2.0 - 1.0;
    float r = length(e);
    vec4 L10 = cbLook(10);
    float ang = atan(e.y, e.x);
    float fib = 0.75 + 0.25 * cbNoise(vec2(ang * 9.0, r * 18.0)) + 0.15 * sin(ang * 31.0);
    vec3 iris = L10.rgb * fib * mix(1.25, 0.55, smoothstep(0.18, 0.4, r));
    iris = mix(iris, L10.rgb * 0.3, smoothstep(0.31, 0.38, r));
    vec3 sclera = vec3(0.6, 0.56, 0.53) * mix(1.0, 0.86, smoothstep(0.55, 0.98, abs(e.x))) * mix(1.0, 0.85, smoothstep(0.25, 0.9, e.y));
    sclera = mix(sclera, vec3(0.6, 0.38, 0.36), 0.25 * smoothstep(0.6, 1.0, abs(e.x)));
    col = mix(iris, sclera, smoothstep(0.37, 0.41, r));
    col = mix(vec3(0.008), col, smoothstep(0.12, 0.15, r));
    cbRough = 0.06; cbSpec = 1.4;
  } else {
    // ---- skin ----
    float n1 = cbNoise(b.xy * 140.0 + b.z * 60.0), n2 = cbNoise(b.zy * 23.0);
    col = skin * (0.93 + 0.1 * n2 + 0.04 * n1);
    // warmer, redder where skin is thin: cheeks, nose, ears, lips, knuckles; a touch darker in creases
    vec4 F = texture2D(tFace, vFuv);
    float headish = smoothstep(1.47, 1.53, b.y);
    float flush = headish * (smoothstep(0.03, 0.06, abs(b.x)) * smoothstep(0.1, 0.13, b.z) + smoothstep(0.08, 0.1, abs(b.x)) * 0.6);
    col *= mix(vec3(1.0), vec3(1.05, 0.95, 0.93), flush * 0.5);
    cbSSS = 1.0; cbRough = 0.46; cbSheen = 0.0; cbSpec = 0.85;
    // brows (hair colour), stubble or beard (men), eye shadow (women), lash line, lips
    vec4 L9 = cbLook(9);
    float brow = F.r * L10_DENSITY;
    col = mix(col, L4.rgb * 0.75, brow * 0.9);
    vec4 L24 = cbLook(24);
    if (fem < 0.5) {
      vec4 L22 = cbLook(22);
      float mk = L24.z > 0.999 ? cbBeardMask(b, L22.a) : mix(cbBeardMask(b, L24.y), cbBeardMask(b, L22.a), L24.z);
      float beard = F.b * mk * L4.a * cbBurn(b, cbLook(21).x);
      float hairs = cbNoise(b.xy * 900.0 + b.z * 400.0);
      float stub = clamp(beard * (0.55 + 0.9 * hairs * clamp(0.0006 / max(pix, 1e-5), 0.3, 1.0)), 0.0, 1.0);
      col = mix(col, L22.rgb * 0.55 + skin * 0.12, stub * 0.85);
      cbRough = mix(cbRough, 0.6, beard);
      // a fuller beard: tufts that catch the light
      cbH += beard * smoothstep(0.55, 0.9, L4.a) * (cbNoise(b.xy * 1500.0 + b.z * 700.0) - 0.5) * 0.0006 * clamp(0.0008 / max(pix, 1e-5), 0.0, 1.0);
    } else {
      col = mix(col, L9.rgb * 0.6 + col * 0.4, F.b * L9.a * 0.6);
    }
    col *= 1.0 - F.b * fem * L9.a * 0.15;
    // the hairline: fine hair painted on the scalp, softening where the hair meets the skin (crisp after a line-up);
    // under a fade it thins from the line down to stubble or the skin, short hairs dotted in up close
    {
      vec4 L21 = cbLook(21);
      float cover = cbLook(15).z;
      float hn = cbNoise(vec2(b.x * 1600.0 + b.z * 900.0, b.y * 260.0));
      float sharp = L21.w;
      float hl = smoothstep(mix(-0.007, -0.0014, sharp), mix(0.004, 0.0014, sharp), vScalp + (hn - 0.5) * mix(0.007, 0.0016, sharp)) * cover;
      float dens = 1.0;
      if (L21.x > 0.02) {
        vec4 fa = cbFadeAt(b, L21.x);
        float g = smoothstep(fa.z - cbFadeL(L21.x).z, fa.z - 0.004, fa.y);
        dens = mix(1.0, mix(mix(0.45, 0.0, L21.y), 1.0, g * (0.6 + 0.4 * g)), fa.w);
      }
      if (L21.z > 0.5 && L21.z < 2.5) dens *= 1.0 - (1.0 - smoothstep(0.0008, 0.0015, abs(b.x - (L21.z < 1.5 ? 0.036 : -0.036)))) * step(0.045, b.y - uHead.w) * step(-0.035, b.z - uHead.z);
      float hs = cbNoise(vec2(b.x * 4200.0 + b.z * 2600.0, b.y * 3400.0));
      float st2 = mix(dens, clamp((dens - hs * 0.9) * 3.0 + 0.3, 0.0, 1.0) * step(0.01, dens), clamp(0.0007 / max(pix, 1e-5), 0.0, 1.0) * step(dens, 0.98));
      float m = hl * st2;
      col = mix(col, L4.rgb * (0.7 + 0.35 * hn), m * 0.92);
      cbRough = mix(cbRough, 0.55, m); cbSSS *= 1.0 - m;
    }
    // lather for a shave: over the beard's area, wiped off a stroke at a time
    if (L24.w > 0.003 && fem < 0.5) {
      float fz = smoothstep(0.02, 0.12, F.b) * step(1.0 - L24.w, clamp((b.x + 0.1) / 0.2, 0.0, 1.0) * 0.85 + cbNoise(b.xy * 260.0) * 0.15);
      float bub = cbNoise(b.xy * 2200.0 + b.z * 900.0);
      col = mix(col, vec3(0.86, 0.87, 0.88) * (0.9 + 0.12 * bub), fz);
      cbRough = mix(cbRough, 0.75, fz); cbSSS *= 1.0 - fz; cbH += fz * (0.0012 + bub * 0.0006) * clamp(0.0008 / max(pix, 1e-5), 0.0, 1.0);
    }
    float lip = F.g;
    col = mix(col, mix(skin * vec3(0.95, 0.62, 0.6), L9.rgb, fem * L9.a), lip * 0.85);
    cbRough = mix(cbRough, 0.32, lip);
#ifndef CB_FAR
    // tattoos: ink in the skin, a little of the skin's own tone showing through; old ink faded toward blue-grey
    {
      vec4 tat = cbTattoo(b, armT, legT);
      if (tat.a > 0.002) {
        float fade = mod(floor(cbLook(19).w + 0.5), 10.0) / 9.0;
        vec3 inkC = mix(tat.rgb, vec3(0.035, 0.05, 0.055), fade * 0.45);
        float lum = max(dot(skin, vec3(0.3, 0.59, 0.11)), 0.02);
        float a = tat.a * mix(0.93, 0.7, fade);
        col = mix(col, inkC * mix(vec3(1.0), skin / lum, 0.3), a);
        cbSSS *= 1.0 - 0.35 * a; cbRough = mix(cbRough, 0.52, 0.5 * a);
      }
    }
#endif
    // a knitted ski mask over the head and neck, with holes for the eyes and the mouth (the top's collar goes
    // over its bottom edge, since the clothes are painted after it)
    if (cbLook(12).a > 0.5) {
      float bottom = uEye.y - 0.19;
      float cov = 1.0 - cbBelow(b.y, bottom);
      float front = smoothstep(uEye.z - 0.05, uEye.z - 0.035, b.z);
      float de = length(vec2((abs(b.x) - uEye.x) / 0.021, (b.y - uEye.y - 0.002) / 0.0125));
      float dm = length(vec2(b.x / 0.026, (b.y - (uEye.y - 0.058)) / 0.0135));
      float dh = min(de, dm);
      float hw = max(fwidth(dh), 1e-3);
      float hole = front * (1.0 - smoothstep(1.0 - hw, 1.0 + hw, dh));
      float rim = front * smoothstep(0.98, 1.02, dh) * (1.0 - smoothstep(1.12, 1.24, dh));
      float mk = cov * (1.0 - hole);
      if (mk > 0.001) {
        vec3 mc = cbLook(13).rgb;
        float ang = atan(b.x, b.z - 0.02);
        float fineK = clamp(0.0011 / max(pix, 1e-5), 0.0, 1.0);
        float rib = 0.5 + 0.5 * sin(ang * 150.0 + cbNoise(b.xy * 300.0) * 1.5);
        float knit = 0.5 + 0.5 * sin(b.y * 2600.0 + rib * 3.0);
        vec3 kc = mc * mix(1.0, 0.78 + 0.32 * rib * (0.8 + 0.2 * knit), fineK);
        kc = mix(kc, mc * 1.7 + 0.025, rim * 0.7);
        col = mix(col, kc, mk);
        cbSSS *= 1.0 - mk; cbRough = mix(cbRough, 0.96, mk); cbSheen = mix(cbSheen, 0.35, mk); cbSpec = mix(cbSpec, 0.35, mk);
        cbH += mk * (rib - 0.5) * 0.0007 * fineK + rim * 0.0006;
      }
    }
    // ---- clothes ----
    float sleeve = L8.x, pantLen = L8.y, hemY = L8.z, neck = L8.w;
    float isArm = step(-1.5, armT), isLeg = step(-1.5, legT);
    // the top: sleeves along the arm; on the trunk from the hem up to the neckline
    float ax = abs(b.x);
    float nStyle = floor(neck);
    float topC = cbTopMask(b, armT, L8);
    float botC = cbBottomMask(b, legT, armT, pantLen);
    botC *= 1.0 - topC;
    // a belt where the top is tucked in
    float belt = botC * (1.0 - cbBelow(b.y, 1.0)) * cbBelow(b.y, 1.035) * step(0.995, hemY);
    float cloth = max(topC, botC);
    if (cloth > 0.001) {
      vec3 cc;
      float kind;
      if (topC > botC) { cc = L1.rgb; kind = L1.a; }
      else { cc = L2.rgb; kind = L2.a; }
      // fabric: weave, wear, folds
      float u = b.x * 1.0, v = b.y;
      float fine = clamp(0.0012 / max(pix, 1e-5), 0.0, 1.0);    // only resolve the weave up close
      float weave;
      if (kind < 0.5) {         // denim: diagonal twill, faded on the thighs and knees
        weave = 0.5 + 0.5 * sin((b.y * 900.0 + (b.x + b.z) * 900.0));
        cc *= mix(1.0, 0.82 + 0.3 * weave, fine);
        float fade = isLeg > 0.5 ? smoothstep(0.1, 0.45, legT) * (1.0 - smoothstep(0.45, 0.75, legT)) * smoothstep(0.0, 0.06, b.z) : 0.0;
        cc = mix(cc, cc * 1.45 + 0.03, fade * 0.45 * (0.7 + 0.6 * cbNoise(b.xy * 60.0)));
        cbRough = 0.86;
      } else if (kind < 1.5) {  // woven cotton (chinos, shirts)
        weave = cbNoise(b.xy * 1400.0 + b.z * 700.0);
        cc *= mix(1.0, 0.92 + 0.12 * weave, fine);
        cbRough = 0.8;
      } else if (kind < 2.5) {  // jersey knit (tees, joggers)
        weave = 0.5 + 0.5 * sin(b.x * 2600.0 + b.z * 2600.0) * sin(b.y * 1900.0);
        cc *= mix(1.0, 0.94 + 0.1 * weave, fine);
        cbRough = 0.9; cbSheen = 0.25;
      } else {                  // satin / silk (dresses, blouses)
        cbRough = 0.42; cbSheen = 0.5; cbSpec = 1.2;
      }
      // patterns on the top
      if (topC > botC) {
        float pat = L5.a;
        // (each pattern fades to its average once it gets too fine for the pixels, so it doesn't shimmer)
        if (pat > 0.5 && pat < 1.5) cc = mix(cc, L5.rgb, mix(0.5, step(0.5, fract(b.y * 14.0)), clamp(1.5 - pix * 56.0, 0.0, 1.0)));
        else if (pat > 1.5 && pat < 2.5) cc = mix(cc, L5.rgb, mix(0.12, 1.0 - smoothstep(0.0, 0.08, abs(fract(b.x * 36.0 + b.z * 20.0) - 0.5) * 2.0 - 0.88), clamp(1.5 - pix * 144.0, 0.0, 1.0)));
        else if (pat > 2.5 && pat < 3.5) { float px = step(0.5, fract((b.x + b.z * 0.5) * 9.0)), py = step(0.5, fract(b.y * 9.0)); cc = mix(cc, L5.rgb, mix(0.45, 0.45 * px + 0.45 * py, clamp(1.5 - pix * 36.0, 0.0, 1.0))); }
        else if (pat > 3.5 && pat < 4.5) cc = mix(cc, L5.rgb, isArm);
        else if (pat > 4.5 && pat < 5.5) { vec2 q = vec2(b.x, b.y - 1.27) * 22.0; float g = smoothstep(0.55, 0.5, length(q)) * step(0.0, b.z); g = max(g, step(abs(q.y + 0.9), 0.12) * step(abs(q.x), 0.9) * step(0.0, b.z)); cc = mix(cc, L5.rgb, g); }
        else if (pat > 5.5) {
          // a hoodie's kangaroo pocket: a panel over the belly with slanted hand openings and stitched edges
          float pTop = hemY + 0.165, pBot = hemY + 0.035, pHw = 0.115 - (b.y - pBot) * 0.22;
          float inP = step(0.02, b.z) * (1.0 - cbB(b.y, pBot)) * cbB(b.y, pTop) * cbB(ax, pHw);
          float edge = inP * max(1.0 - smoothstep(0.0, 0.006, pTop - b.y), 1.0 - smoothstep(0.0, 0.006, pHw - ax));
          cc *= 1.0 - 0.06 * inP - 0.22 * edge;
          cbH -= inP * 0.0012;
        }
        // shirt collars and plackets
        if (nStyle > 2.5) {
          float plk = (1.0 - smoothstep(0.004, 0.006, ax)) * step(0.0, b.z) * step(hemY, b.y);
          float btn = plk * smoothstep(0.004, 0.002, length(vec2(ax, mod(b.y, 0.085) - 0.04)));
          cc = mix(cc, cc * 0.8, plk * 0.5);
          cc = mix(cc, L5.rgb * 0.5 + 0.35, btn);
        }
      }
      // camouflage (pattern 7): soft-edged blotches over the whole uniform, top and trousers alike
      if (L5.a > 6.5 && L5.a < 7.5) {
        vec3 q = b * 9.0;
        float n1 = sin(q.x * 1.7 + sin(q.y * 1.3) * 2.1) * sin(q.y * 1.9 + sin(q.z * 1.4 + q.x) * 1.7);
        float n2 = sin(q.z * 2.3 + sin(q.x * 1.1) * 1.9) * sin(q.x * 2.1 - q.y * 0.8 + 1.3);
        float kq = clamp(1.5 - pix * 30.0, 0.0, 1.0);
        float d1 = smoothstep(0.28, 0.4, n1), d2 = smoothstep(0.38, 0.5, n2) * (1.0 - d1);
        cc = mix(cc, mix(cc, L5.rgb, d1), kq * 0.92);
        cc = mix(cc, mix(cc, cc * 1.3 + 0.035, d2), kq * 0.8);
      }
      // seams and hems: a darker line where the cloth ends or doubles over
      float hem = isArm > 0.5 ? smoothstep(0.03, 0.0, abs(armT - sleeve)) : 0.0;
      hem += isLeg > 0.5 ? smoothstep(0.025, 0.0, abs(legT - pantLen)) : 0.0;
      hem += (1.0 - isArm) * (1.0 - isLeg) * smoothstep(0.012, 0.0, abs(b.y - hemY));
      cc *= 1.0 - 0.25 * clamp(hem, 0.0, 1.0);
      // folds: bunching at the waist, inside the elbows, behind the knees and at the ankles
      // (the leg's folds start at the top of the thigh: over the hip its coordinate runs negative, and where the
      // trunk's vertices (no leg: -2) meet the hip's it sweeps through its whole range inside one triangle, so
      // a fold that followed it there would fold a hundred times over a few pixels: a band of checks)
      float folds = 0.0, onLeg = isLeg * smoothstep(-0.04, 0.06, legT);
      if (isArm > 0.5) folds += smoothstep(0.38, 0.5, armT) * (1.0 - smoothstep(0.5, 0.62, armT)) * sin(armT * 110.0 + cbNoise(b.xz * 40.0) * 3.0);
      else {
        // (bunched at the waist; above it a few soft folds here and there, none over the chest, where it's taut)
        // (and not in even rows: each fold wanders, and comes and goes along its length)
        if (onLeg < 0.999) folds += (1.0 - onLeg) * (smoothstep(0.92, 1.0, b.y) * (1.0 - smoothstep(1.06, 1.12, b.y)) * (0.2 + 0.4 * cbNoise(b.xy * vec2(9.0, 5.0) + 1.3)) + 0.13 * smoothstep(0.4, 0.75, cbNoise(b.xy * vec2(5.0, 2.5) + 3.7)) * (1.0 - smoothstep(1.12, 1.22, b.y))) * sin(b.y * 160.0 + sin(b.x * 40.0) * 2.0 + cbNoise(b.xy * vec2(8.0, 3.0)) * 5.0);
        if (onLeg > 0.001) folds += onLeg * (smoothstep(0.85, 1.0, legT) * 0.8 + smoothstep(0.42, 0.5, legT) * (1.0 - smoothstep(0.5, 0.58, legT)) * step(b.z, 0.03) + 0.25) * sin(legT * 95.0 + b.x * 30.0 + cbNoise(b.xz * 30.0) * 4.0);
      }
      cbH += folds * 0.0026 * clamp(0.02 / max(pix, 1e-5), 0.0, 1.0);
      // fold valleys hold a little shade, so the folds read even in flat light and at a distance
      cc *= 1.0 - 0.07 * max(0.0, -folds);
      cc = mix(cc, mix(L2.rgb, vec3(0.06), 0.6) , belt);
      cc = cbDirt(b, cc, skin, topC > botC ? 1.0 : 0.0, armT, legT);
      col = mix(col, cc, cloth);
      cbSSS *= 1.0 - cloth;
      cbAO = mix(cbAO, 1.0 - (1.0 - cbAO) * 0.7, cloth);
    }
#ifndef CB_FAR
    // ---- jewellery over all of it ----
    {
      vec4 J = cbLook(20);
      if (J.x + J.y + J.z > 0.5) {
        cbJewel(b, armT, fem, J, col);
        float gl = clamp(cbGlint, 0.0, 1.0);
        cbRough = mix(cbRough, 0.03, gl); cbSpec += 2.0 * gl;
        totalEmissiveRadiance += vec3(1.0, 0.97, 0.92) * gl * 0.25;
      }
    }
#endif
    cbBumpK = 1.0;
  }
  diffuseColor.rgb = col;
}
`;


// ---------- garment paints ----------
const PEOPLE_PAINT = {
  hair: /* glsl */`{
  vec4 L4 = cbLook(4), L21 = cbLook(21), L23 = cbLook(23), L24 = cbLook(24);
  float u = vTone.x, v = vTone.y, edge = vTone.z;
  float pix = length(fwidth(vBind)); cbPix = pix;
  float fineK = clamp(0.0016 / max(pix, 1e-5), 0.0, 1.0);
  bool tubes = uStyle > 3.5 && uStyle < 5.5;
  // ---- the cut. A fade takes the sides and back down to its line (the scalp paints the stubble below it); a hard
  // part is a line shaved in; mid-cut the old hair goes a snip at a time (long hair from the ends up) as the new comes in
  float a = 1.0;
  if (L21.x > 0.02 && v < 0.37) {
    vec4 fa = cbFadeAt(vBind, L21.x);
    a = 1.0 - fa.w * smoothstep(fa.z + 0.012, fa.z - 0.008, fa.y + (cbHash(floor(vBind.xy * 2500.0)) - 0.5) * 0.01);
  }
  // short hair breaks up into strands at the hairline (crisp after a line-up)
  if (v < 0.37 && edge > 0.05 && uFar < 0.5) {
    float sh = cbHash(vec2(floor(u * 1400.0), floor(v * 90.0)));
    a *= clamp((1.0 - edge) * 3.0 + 0.35 - sh * 0.6 + L21.w * 1.5, 0.0, 1.0);
  }
  if (L21.z > 0.5 && L21.z < 2.5 && abs(vBind.x - (L21.z < 1.5 ? 0.036 : -0.036)) < 0.0013 && vBind.y - uHead.w > 0.045 && vBind.z - uHead.z > -0.035) discard;
  float k = L24.x;
  if (k < 0.999) {
    // (in clumps of a few millimetres: long hair from the ends up; what's left of a bigger old cut a clump at a time)
    float n = cbHash(floor(vBind.xz * 260.0 + vBind.y * 140.0));
    if (fract(vPerson) > 0.1) {
      float along = v > 0.37 ? (v - 0.2) / 1.8 : 0.0;
      if (n < k * 1.15 - 0.1 || along > 1.0 - k * 1.1) discard;
    } else if (n > k * 2.0 + 0.25) discard;
  }
  // colour, with colour on the ends of long hair (an ombre) or highlights through short hair
  vec3 base = L4.rgb;
  if (L23.a > 0.01) base = mix(base, L23.rgb, L23.a * (v > 0.37 ? smoothstep(0.55, 1.55, v) : tubes ? 0.0 : smoothstep(0.5, 0.8, cbNoise(vec2(u * 150.0, v * 3.0)))));
  // (black hair is never quite black: a little warmth in it)
  base = max(base, vec3(0.016, 0.012, 0.009));
  float streak = cbNoise(vec2(u * 900.0, v * 7.0)) * 0.6 + cbNoise(vec2(u * 230.0, v * 2.0)) * 0.4;
  vec3 col = base * mix(1.0, 0.68 + 0.6 * streak, 0.3 + 0.7 * fineK);
  col *= mix(0.7, 1.06, smoothstep(0.0, 0.3, v));
  cbRough = 0.54; cbSSS = 0.25; cbAO = mix(0.7, 1.0, smoothstep(0.0, 0.4, v)); cbBumpK = 1.0;
  cbH = (streak - 0.5) * 0.0005 * fineK;
  // (a mass of fibres mirrors little of the sky; its highlights run in strands)
  cbEnvK = 0.4; cbSpec = 0.8; cbStrand = 0.35 + 0.9 * streak; cbShift = (streak - 0.5) * 0.45;
  if (uStyle > 0.5 && uStyle < 1.5) {
    // slicked back: a wet-look shine, the comb's lines
    float comb = cbNoise(vec2(u * 2600.0, v * 3.0));
    col *= 0.86 + 0.24 * comb; cbRough = 0.34; cbSpec = 1.05; cbH = (comb - 0.5) * 0.0003 * fineK;
    cbEnvK = 0.85; cbStrand = 0.75 + 0.5 * comb;
  } else if (uStyle > 1.5 && uStyle < 2.5) {
    // 360 waves: ripples rolling out from the crown, brushed in
    float w = sin(v * 200.0 + sin(u * 37.7) * 1.3 + u * 12.566);
    col *= mix(0.92, 0.8 + 0.22 * (0.5 + 0.5 * w), fineK);
    cbRough = 0.46; cbSpec = 0.5; cbH = w * 0.00022 * fineK;
    cbEnvK = 0.5; cbStrand = 0.6 + 0.6 * (0.5 + 0.5 * w);
  } else if (uStyle > 2.5 && uStyle < 3.5) {
    // cornrows: braids straight back, the scalp showing between them
    vec3 q = vBind - uHead.xyz;
    float lat = asin(clamp(q.x / max(length(q.xy), 1e-3), -1.0, 1.0)) / 0.23 + 0.5;
    float fr = fract(lat) - 0.5;
    float bd = smoothstep(0.44, 0.3, abs(fr));
    float pl = abs(fract(q.z * 150.0 + abs(fr) * 1.6) - 0.5) * 2.0;
    col = mix(cbLook(0).rgb * 0.8, base * (0.62 + 0.55 * pl), bd);
    cbRough = mix(0.5, 0.44, bd); cbSSS = mix(0.9, 0.25, bd); cbH = bd * (0.7 + 0.3 * pl) * 0.0014 * fineK;
  } else if (uStyle > 3.5 && uStyle < 4.5) {
    // locs: matted rope, lumpy along each
    float sid = floor(u), ar = fract(u);
    float lump = cbNoise(vec2(v * 55.0, sid * 3.1)) * 0.6 + cbNoise(vec2(ar * 6.0 + v * 150.0, sid)) * 0.4;
    col = base * (0.6 + 0.55 * lump) * (0.88 + 0.24 * cbHash(vec2(sid, 1.7)));
    cbRough = 0.82; cbSpec = 0.45; cbH = (lump - 0.5) * 0.0016 * fineK; cbAO = 1.0;
    cbEnvK = 0.2; cbStrand = 0.5 + lump;
  } else if (uStyle > 4.5 && uStyle < 5.5) {
    // box braids: three strands crossing in turn down each
    float sid = floor(u), ar = fract(u);
    float pl = abs(fract(v * 90.0 + ar * 2.0) - 0.5) * 2.0;
    col = base * (0.52 + 0.62 * smoothstep(0.08, 0.92, pl)) * (0.92 + 0.16 * cbHash(vec2(sid, 2.3)));
    cbRough = 0.55; cbSpec = 0.8; cbH = pl * 0.0012 * fineK; cbAO = 1.0;
    cbEnvK = 0.35; cbStrand = 0.4 + pl;
  } else if (uStyle > 5.5 && uStyle < 6.5) {
    // tight curls (an afro, a puff): matte, every coil catching the light its own way
    vec3 q = vBind * 900.0;
    float coil = cbNoise(q.xy + q.z * 0.7) * 0.6 + cbNoise(q.yz * 2.1 + 3.0) * 0.4;
    col = base * mix(0.95, 0.66 + 0.55 * coil, fineK);
    cbRough = 0.78; cbSpec = 0.32; cbH = (coil - 0.5) * 0.0016 * fineK; cbAO = mix(cbAO, 1.0, 0.5);
    cbEnvK = 0.22; cbStrand = 0.3 + 1.4 * coil;
  } else if (uStyle > 6.5 && uStyle < 7.5) {
    // a textured crop: matte, pieces pushed about
    float pc = cbNoise(vec2(u * 520.0, v * 30.0)), pc2 = cbNoise(vec2(u * 140.0, v * 9.0));
    col *= 0.86 + 0.28 * pc; cbRough = 0.64; cbSpec = 0.7;
    cbH = ((pc - 0.5) * 0.0005 + (pc2 - 0.5) * 0.0011) * fineK;
    cbEnvK = 0.3; cbStrand = 0.3 + 1.2 * pc * pc2;
  }
  // the outline: where the hair turns away from the eye it thins to separate strands (no hard edge round the head)
  if (uFar < 0.5 && !tubes && !(uStyle > 0.5 && uStyle < 1.5)) {
    float ndv = abs(dot(normalize(vNormal), normalize(vViewPosition)));
    float hh = cbHash(vec2(floor(u * 1800.0), floor(v * 140.0)));
    a *= clamp((ndv - 0.05) * 4.0 + (hh - 0.5) * 0.9 + 0.35, 0.0, 1.0);
  }
  // long hair thins out to its ends
  if (uFar < 0.5 && v > 0.37 && edge > 0.01 && !tubes) {
    float len = 0.3 + 0.7 * (cbHash(vec2(floor(u * 260.0), 3.7)) * 0.7 + cbHash(vec2(floor(u * 1100.0), 1.3)) * 0.3);
    a *= clamp((len - edge * 0.9) * 5.0 + 0.5, 0.0, 1.0);
  }
  if (a < 0.999) { cbAlpha = a; if (a < 0.02) discard; }
  diffuseColor.rgb = col;
}`,
  shoe: /* glsl */`{
  vec4 L0 = cbLook(0), L3 = cbLook(3), L12 = cbLook(12);
  float hgt = vTone.x, along = vTone.y, lat = vTone.z;
  float pix = length(fwidth(vBind)); cbPix = pix;
  float soleH = uStyle < 0.5 ? 0.026 : uStyle < 1.5 ? 0.012 : uStyle < 2.5 ? 0.022 : 0.008;
  vec3 col = L3.rgb; cbRough = 0.55;
  if (uStyle > 0.5 && uStyle < 1.5) { cbRough = 0.28; cbSpec = 1.3; }
  if (uStyle > 1.5 && uStyle < 2.5) cbRough = 0.62;
  if (uStyle < 0.5) {
    float lace = (1.0 - smoothstep(0.011, 0.014, abs(lat))) * smoothstep(0.26, 0.3, along) * (1.0 - smoothstep(0.66, 0.7, along)) * step(soleH + 0.035, hgt);
    float rows = step(0.45, fract(along * 40.0));
    col = mix(col, mix(L12.rgb, col * 0.55, 0.45), lace * rows);
    col = mix(col, col * 0.86, smoothstep(0.88, 0.94, along) * step(hgt, soleH + 0.03));
  }
  if (uStyle > 2.5) {
    float op = smoothstep(0.029, 0.033, hgt - 0.012 * along) * smoothstep(0.24, 0.3, along) * (1.0 - smoothstep(0.76, 0.82, along));
    col = mix(col, L0.rgb, op);
    if (op > 0.5) { cbSSS = 1.0; cbRough = 0.5; }
  }
  float sole = cbBelow(hgt, soleH);
  col = mix(col, L12.rgb, sole);
  cbRough = mix(cbRough, 0.82, sole);
  col *= 1.0 - 0.3 * smoothstep(0.003, 0.0, abs(hgt - soleH));
  diffuseColor.rgb = col;
}`,
  jacket: /* glsl */`{
  vec4 L11 = cbLook(11);
  float pix = length(fwidth(vBind)); cbPix = pix;
  vec3 col = L11.rgb;
  float lapel = 1.0 - smoothstep(0.022, 0.026, vTone.x);
  float fine = clamp(0.0012 / max(pix, 1e-5), 0.0, 1.0);
  float w = cbNoise(vBind.xy * 1300.0 + vBind.z * 600.0);
  col *= mix(1.0, 0.9 + 0.15 * w, fine);
  col *= 1.0 - 0.14 * lapel;
  if (vTone.y > 0.0) col *= 1.0 - 0.12 * smoothstep(0.9, 0.93, vTone.y);
  col = cbDirt(vBind, col, vec3(0.5), 0.0, -2.0, -2.0);
  if (!gl_FrontFacing) col = L11.rgb * 0.3 + 0.01;
  cbRough = 0.78; cbSheen = 0.2;
  float folds = vTone.y > 0.0 ? smoothstep(0.38, 0.5, vTone.y) * (1.0 - smoothstep(0.5, 0.62, vTone.y)) * sin(vTone.y * 120.0)
    : smoothstep(0.95, 1.05, vBind.y) * (1.0 - smoothstep(1.08, 1.15, vBind.y)) * sin(vBind.y * 150.0 + sin(vBind.x * 30.0) * 2.0);
  cbH = folds * 0.002 * clamp(0.02 / max(pix, 1e-5), 0.0, 1.0); cbBumpK = 1.0;
  diffuseColor.rgb = col;
}`,
  skirt: /* glsl */`{
  vec4 L14 = cbLook(14);
  float pix = length(fwidth(vBind)); cbPix = pix;
  float t = vTone.x;
  vec3 col = L14.rgb;
  float ang = atan(vBind.x, vBind.z - 0.0);
  float folds = sin(ang * 13.0 + cbNoise(vec2(ang * 3.0, t * 2.0)) * 3.0) * smoothstep(0.15, 0.9, t);
  cbH = folds * 0.004 * clamp(0.03 / max(pix, 1e-5), 0.0, 1.0); cbBumpK = 1.0;
  col *= 1.0 - 0.18 * smoothstep(0.975, 1.0, t) - 0.12 * (1.0 - smoothstep(0.0, 0.05, t));
  if (!gl_FrontFacing) col *= 0.55;
  cbRough = L14.a > 2.5 ? 0.42 : 0.8; cbSheen = L14.a > 2.5 ? 0.5 : 0.25;
  diffuseColor.rgb = col;
}`,
  hat: /* glsl */`{
  vec4 L13 = cbLook(13);
  float pix = length(fwidth(vBind)); cbPix = pix;
  vec3 col = L13.rgb;
  float visor = step(0.5, vTone.x);
  if (uStyle > 2.5) {
    // a straw sun hat: woven, with a dark ribbon round the crown
    float wv = 0.5 + 0.5 * sin(atan(vBind.x, vBind.z) * 140.0) * sin(vBind.y * 900.0 + length(vBind.xz) * 600.0);
    col *= 0.86 + 0.16 * mix(0.5, wv, 1.0 - smoothstep(0.0015, 0.004, pix));
    float ribbon = (1.0 - visor) * smoothstep(0.72, 0.75, vTone.y) * (1.0 - smoothstep(0.88, 0.91, vTone.y));
    col = mix(col, vec3(0.05), ribbon);
    cbRough = 0.85; cbSheen = 0.15;
  } else if (uStyle > 1.5) {
    // a knit beanie: ribs running up it, a turned-up cuff (tone.y runs from the crown, 0, to the rim, 1)
    float rib = 0.5 + 0.5 * sin(atan(vBind.x, vBind.z) * (vTone.y > 0.7 ? 90.0 : 70.0));
    col *= 0.86 + 0.14 * mix(0.5, rib, 1.0 - smoothstep(0.003, 0.008, pix));
    col *= 1.0 - 0.18 * smoothstep(0.66, 0.7, vTone.y) * (1.0 - smoothstep(0.7, 0.74, vTone.y));
    cbRough = 0.95; cbSheen = 0.3;
  } else if (uStyle > 0.5) {
    col = mix(col, vec3(0.012), visor);
    col = mix(col, col * 0.4, smoothstep(0.86, 0.9, vTone.y) * (1.0 - visor));
    float badge = (1.0 - visor) * smoothstep(0.012, 0.009, length(vec2(vBind.x, vBind.y - 1.765))) * step(0.1, vBind.z);
    col = mix(col, vec3(0.75, 0.55, 0.22), badge);
    if (badge > 0.5) { cbRough = 0.25; cbSpec = 1.4; }
  } else {
    col *= 1.0 - 0.12 * visor;
    col *= 1.0 - 0.15 * smoothstep(0.02, 0.0, abs(fract(atan(vBind.x, vBind.z) * 0.95) - 0.5)) * (1.0 - visor);
  }
  if (!gl_FrontFacing) col *= 0.5;
  if (uStyle < 1.5) cbRough = visor > 0.5 && uStyle > 0.5 ? 0.25 : 0.8;
  diffuseColor.rgb = col;
}`,
  sleeves: /* glsl */`{
  // short sleeves standing off the arm, in the top's cloth and pattern, with a hem
  vec4 L1 = cbLook(1), L5 = cbLook(5);
  float pix = length(fwidth(vBind)); cbPix = pix;
  vec3 col = L1.rgb; float kind = L1.a, pat = L5.a;
  if (pat > 0.5 && pat < 1.5) col = mix(col, L5.rgb, mix(0.5, step(0.5, fract(vBind.y * 14.0)), clamp(1.5 - pix * 56.0, 0.0, 1.0)));
  else if (pat > 1.5 && pat < 2.5) col = mix(col, L5.rgb, mix(0.12, 1.0 - smoothstep(0.0, 0.08, abs(fract(vBind.x * 36.0 + vBind.z * 20.0) - 0.5) * 2.0 - 0.88), clamp(1.5 - pix * 144.0, 0.0, 1.0)));
  else if (pat > 2.5 && pat < 3.5) { float px = step(0.5, fract((vBind.x + vBind.z * 0.5) * 9.0)), py = step(0.5, fract(vBind.y * 9.0)); col = mix(col, L5.rgb, mix(0.45, 0.45 * px + 0.45 * py, clamp(1.5 - pix * 36.0, 0.0, 1.0))); }
  else if (pat > 3.5 && pat < 4.5) col = L5.rgb;
  float fine = clamp(0.0012 / max(pix, 1e-5), 0.0, 1.0);
  if (kind > 1.5 && kind < 2.5) { col *= mix(1.0, 0.94 + 0.1 * (0.5 + 0.5 * sin(vBind.x * 2600.0 + vBind.z * 2600.0) * sin(vBind.y * 1900.0)), fine); cbRough = 0.9; cbSheen = 0.25; }
  else if (kind > 2.5) { cbRough = 0.42; cbSheen = 0.5; cbSpec = 1.2; }
  else { cbRough = 0.8; }
  col *= 1.0 - 0.22 * smoothstep(0.215, 0.232, vTone.x);
  col = cbDirt(vBind, col, cbLook(0).rgb, 1.0, -2.0, -2.0);
  if (!gl_FrontFacing) col *= 0.4;
  diffuseColor.rgb = col;
}`,
  trousers: /* glsl */`{
  // the hanging lower legs of long trousers, in the trousers' cloth (denim twill, cotton or jersey)
  vec4 L2 = cbLook(2);
  float pix = length(fwidth(vBind)); cbPix = pix;
  float lt = vTone.x, kind = L2.a;
  vec3 col = L2.rgb;
  float fine = clamp(0.0012 / max(pix, 1e-5), 0.0, 1.0);
  if (kind < 0.5) {
    float weave = 0.5 + 0.5 * sin((vBind.y * 900.0 + (vBind.x + vBind.z) * 900.0));
    col *= mix(1.0, 0.82 + 0.3 * weave, fine);
    col = mix(col, col * 1.4 + 0.03, 0.3 * smoothstep(0.42, 0.5, lt) * (1.0 - smoothstep(0.5, 0.7, lt)) * (0.7 + 0.6 * cbNoise(vBind.xy * 60.0)));
    cbRough = 0.86;
  } else if (kind < 1.5) {
    col *= mix(1.0, 0.92 + 0.12 * cbNoise(vBind.xy * 1400.0 + vBind.z * 700.0), fine);
    cbRough = 0.8;
  } else { cbRough = 0.9; cbSheen = 0.25; }
  // a stacked break over the shoe, a hem, and a few soft folds behind the knee
  float folds = smoothstep(0.85, 1.05, lt) * sin(lt * 120.0 + cbNoise(vBind.xz * 40.0) * 4.0) + smoothstep(0.44, 0.5, lt) * (1.0 - smoothstep(0.5, 0.6, lt)) * 0.6 * sin(lt * 90.0 + vTone.y * 12.0);
  cbH += folds * 0.003 * clamp(0.02 / max(pix, 1e-5), 0.0, 1.0); cbBumpK = 1.0;
  col *= 1.0 - 0.08 * max(0.0, -folds);
  col *= 1.0 - 0.25 * smoothstep(1.035, 1.055, lt);
  col = cbDirt(vBind, col, vec3(0.5), 0.0, -2.0, lt);
  if (!gl_FrontFacing) col *= 0.35;
  diffuseColor.rgb = col;
}`,
  cup: /* glsl */`{
  // an iced coffee: clear plastic over coffee and ice, a white lid, a straw
  float part = vTone.x, h = vTone.y;
  vec3 col;
  if (part < 0.5) {
    col = mix(vec3(0.16, 0.09, 0.05), vec3(0.42, 0.28, 0.17), smoothstep(0.55, 0.95, h) * 0.6);
    col = mix(col, vec3(0.75, 0.73, 0.7), smoothstep(0.88, 0.97, h));
    cbRough = 0.12; cbSpec = 1.6;
  } else if (part < 1.5) { col = vec3(0.86, 0.86, 0.84); cbRough = 0.3; }
  else { col = mix(vec3(0.05, 0.4, 0.2), vec3(0.04), step(0.5, fract(vPerson * 0.53))); cbRough = 0.35; }
  diffuseColor.rgb = col;
}`,
  bag: /* glsl */`{
  // a paper shopping bag in the shop's colour, its top edge folded, cord handles
  vec3 bc = cbLook(18).rgb;
  float pix = length(fwidth(vBind)); cbPix = pix;
  vec3 col = bc * (0.92 + 0.08 * cbNoise(vBind.xy * 300.0));
  col *= 1.0 - 0.18 * smoothstep(0.93, 0.97, vTone.y);
  if (vTone.x > 0.5) col = bc * 0.25 + 0.02;
  if (!gl_FrontFacing) col *= 0.5;
  cbRough = 0.75; cbSheen = 0.1;
  diffuseColor.rgb = col;
}`,
  hood: /* glsl */`{
  // a hoodie's hood lying down, in the top's colour; white-tipped drawstrings
  vec4 L1 = cbLook(1);
  float pix = length(fwidth(vBind)); cbPix = pix;
  vec3 col = L1.rgb;
  float fine = clamp(0.0012 / max(pix, 1e-5), 0.0, 1.0);
  col *= mix(1.0, 0.94 + 0.1 * (0.5 + 0.5 * sin(vBind.x * 2600.0 + vBind.z * 2600.0) * sin(vBind.y * 1900.0)), fine);
  if (vTone.x > 1.5) col = mix(L1.rgb * 0.9 + 0.08, vec3(0.85), smoothstep(0.8, 0.95, vTone.y));
  else if (vTone.x > 0.5) col *= 0.93;
  if (!gl_FrontFacing) col *= 0.45;
  cbRough = 0.9; cbSheen = 0.3;
  diffuseColor.rgb = col;
}`,
  shorts: /* glsl */`{
  // the loose legs of shorts, in the shorts' cloth, with a hem
  vec4 L2 = cbLook(2);
  float pix = length(fwidth(vBind)); cbPix = pix;
  float lt = vTone.x, kind = L2.a;
  vec3 col = L2.rgb;
  float fine = clamp(0.0012 / max(pix, 1e-5), 0.0, 1.0);
  if (kind < 0.5) { col *= mix(1.0, 0.82 + 0.3 * (0.5 + 0.5 * sin((vBind.y * 900.0 + (vBind.x + vBind.z) * 900.0))), fine); cbRough = 0.86; }
  else { col *= mix(1.0, 0.92 + 0.12 * cbNoise(vBind.xy * 1400.0 + vBind.z * 700.0), fine); cbRough = 0.8; }
  float folds = smoothstep(0.25, 0.42, lt) * sin(vTone.y * 40.0 + lt * 30.0 + cbNoise(vBind.xz * 30.0) * 3.0) * 0.6;
  cbH += folds * 0.0025 * clamp(0.02 / max(pix, 1e-5), 0.0, 1.0); cbBumpK = 1.0;
  col *= 1.0 - 0.07 * max(0.0, -folds);
  col *= 1.0 - 0.22 * smoothstep(0.42, 0.438, lt);
  col = cbDirt(vBind, col, vec3(0.5), 0.0, -2.0, lt);
  if (!gl_FrontFacing) col *= 0.35;
  diffuseColor.rgb = col;
}`,
  backpack: /* glsl */`{
  // nylon: the body in the bag's colour, a front pocket with its seam, darker straps
  vec3 bc = cbLook(18).rgb;
  float pix = length(fwidth(vBind)); cbPix = pix;
  float strap = step(0.5, vTone.x);
  float outer = smoothstep(0.75, 0.9, vTone.z) * (1.0 - strap);
  float pocket = outer * (1.0 - smoothstep(-0.12, -0.08, vTone.y));
  float seam = outer * smoothstep(0.025, 0.0, abs(vTone.y + 0.1)) + (1.0 - strap) * smoothstep(0.06, 0.0, abs(vTone.z - 0.5)) * 0.6;
  vec3 col = bc * (1.0 - 0.12 * pocket) * (1.0 - 0.35 * seam);
  col = mix(col, bc * 0.35 + 0.02, strap);
  float weave = cbNoise(vBind.xy * 900.0 + vBind.z * 500.0);
  col *= 0.94 + 0.08 * weave * clamp(0.0015 / max(pix, 1e-5), 0.0, 1.0);
  if (!gl_FrontFacing) col *= 0.45;
  cbRough = 0.62; cbSheen = 0.35; cbSpec = 0.8;
  diffuseColor.rgb = col;
}`,
  phone: /* glsl */`{
  float screen = step(0.5, vTone.x);
  vec3 cse = mix(vec3(0.025), cbLook(5).rgb * 0.5, step(0.5, fract(vPerson * 0.37)));
  diffuseColor.rgb = mix(cse, vec3(0.01, 0.012, 0.016), screen);
  cbRough = mix(0.4, 0.04, screen); cbSpec = mix(1.0, 1.5, screen);
  // the screen glows: a bright app layout, dimmer toward the edges
  float rows = 0.75 + 0.25 * step(0.35, fract(vTone.y * 7.0 + 0.2)) * step(abs(vTone.z), 0.8);
  totalEmissiveRadiance += screen * vec3(0.55, 0.62, 0.72) * rows * (1.0 - 0.3 * vTone.y * vTone.y) * 0.9;
}`,
  beard: /* glsl */`{
  // the beard as hair, in five shells from the skin out: at the skin the roots, thick in the middle and thinning to
  // its edges; above them the hairs, in clumps, each its own length and shade, fewer the higher they reach (so its
  // outline is soft), the tips lighter where the light gets in
  vec4 L4 = cbLook(4), L22 = cbLook(22), L24 = cbLook(24);
  float st0 = L24.y, st1 = L22.a, k = L24.z;
  float mk = mix(cbBeardMask(vBind, st0) * step(0.0001, cbBeardLen(st0, L4.a)), cbBeardMask(vBind, st1) * step(0.0001, cbBeardLen(st1, L4.a)), k);
  vec4 F = texture2D(tFace, vTone.yz);
  float area = clamp(F.b * mk * 1.3 * cbBurn(vBind, cbLook(21).x), 0.0, 1.0);
  float pix = length(fwidth(vBind)); cbPix = pix;
  float h = floor(vTone.x + 0.0005) * 0.25;
  // (a hair to a cell, a few tenths of a millimetre across and longer down the face; clumps of them)
  vec2 hc = vec2(vBind.x * 2400.0 + vBind.z * 1700.0, vBind.y * 900.0 + vBind.z * 500.0), cell = floor(hc);
  float hr = cbHash(cell), hl = cbHash(cell + 17.31), hs = cbHash(cell + 41.7);
  float clump = cbNoise(vec2(vBind.x * 650.0 + vBind.z * 420.0, vBind.y * 170.0 + vBind.z * 90.0));
  float fineK = clamp((0.0012 - pix) / 0.0006, 0.0, 1.0);
  float full = smoothstep(0.05, 0.7, area), f = 0.3 + 0.7 * full;
  float dens = clamp(area * (0.45 + 0.55 * full) * (0.7 + 0.6 * clump), 0.0, 1.0);
  float a;
  if (h < 0.01) a = area * (0.5 + 0.45 * full);
  else {
    float len = (0.35 + 0.65 * hl) * f * (0.8 + 0.4 * clump);
    float hair = step(hr, dens) * step(h, len) * smoothstep(0.95, 0.45, abs(fract(hc.x) - 0.5) * 2.0);
    float reach = 1.0 - clamp((h / (f * (0.8 + 0.4 * clump)) - 0.35) / 0.65, 0.0, 1.0);
    a = mix(dens * reach, hair, fineK);
  }
  if (a < 0.03) discard;
  cbAlpha = a;
  // (black hair is never quite black: a little warmth in it)
  vec3 base = max(L22.rgb, vec3(0.024, 0.019, 0.015));
  float shade = (0.8 + 0.4 * clump) * mix(1.0, 0.7 + 0.6 * hs, fineK);
  vec3 col = base * shade * mix(0.55, 1.35, h);
  // (coarse hairs every which way: a soft sheen, no hard highlight)
  cbRough = 0.62; cbSpec = 0.32; cbSSS = 0.3; cbAO = mix(0.45, 1.0, smoothstep(0.0, 0.8, h)); cbBumpK = 0.0;
  cbEnvK = 0.25; cbStrand = 0.6 + 0.4 * hs + 0.3 * clump; cbShift = (clump - 0.5) * 0.6 + (hs - 0.5) * 0.3 * fineK;
  diffuseColor.rgb = col;
}`,
  glasses: /* glsl */`{
  float lens = step(0.5, vTone.x);
  vec3 col = mix(vec3(0.02, 0.018, 0.017), vec3(0.006, 0.008, 0.01), lens);
  cbRough = lens > 0.5 ? 0.04 : 0.3; cbSpec = lens > 0.5 ? 1.6 : 1.0;
  diffuseColor.rgb = col;
}`,
};

// skin scatters light into the shadow side, red first; cloth gets a soft sheen at grazing angles
function peoplePhysicalPars() {
  return THREE.ShaderChunk.lights_physical_pars_fragment.replace(
    'vec3 irradiance = dotNL * directLight.color;',
    `float cbNL = dot( geometryNormal, directLight.direction );
	vec3 cbW = vec3( 0.32, 0.16, 0.1 ) * cbSSS;
	vec3 cbDiff = clamp( ( vec3( cbNL ) + cbW ) / ( 1.0 + cbW ), 0.0, 1.0 ) * directLight.color;
	vec3 irradiance = dotNL * directLight.color;`
  ).replace(
    'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
    `reflectedLight.directDiffuse += cbDiff * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directDiffuse += cbSheen * pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 4.0 ) * irradiance * material.diffuseColor * 0.6;`
  ).replace(
    'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );',
    `#ifdef CB_GARMENT
	if ( uKind < 0.5 || uKind > 13.5 ) {
	vec3 cbT = normalize( vTan - geometryNormal * dot( vTan, geometryNormal ) + 1e-5 );
	vec3 cbHv = normalize( directLight.direction + geometryViewDir );
	float cbT1 = dot( normalize( cbT + geometryNormal * ( 0.14 + cbShift ) ), cbHv ), cbT2 = dot( normalize( cbT - geometryNormal * ( 0.1 - cbShift * 0.5 ) ), cbHv );
	float cbS1 = pow( sqrt( max( 0.0, 1.0 - cbT1 * cbT1 ) ), 110.0 ), cbS2 = pow( sqrt( max( 0.0, 1.0 - cbT2 * cbT2 ) ), 26.0 );
	float cbVis = smoothstep( -0.15, 0.35, cbNL );
	reflectedLight.directSpecular += ( vec3( cbS1 * 0.09 ) + cbS2 * 0.16 * material.diffuseColor / max( 0.05, max( material.diffuseColor.r, max( material.diffuseColor.g, material.diffuseColor.b ) ) ) * 0.4 ) * directLight.color * cbVis * cbSpec * cbStrand;
	} else
#endif
	reflectedLight.directSpecular += cbSpec * irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );`
  );
}

// how each cut shades (the hair paint's uStyle): 1 slicked back, 2 waves, 3 cornrows, 4 locs, 5 box braids, 6 tight
// curls, 7 a textured crop (0: plain)
const HAIR_SHADE = { slick: 1, manbun: 1, puff: 6, afro: 6, curly: 6, waves: 2, cornrows: 3, locs: 4, braids: 5, crop: 7 };
// one material per kind of mesh: 'body' (far or near), 'garment', 'hair', 'shoe'
// where each skirt's hem comes to in the bind pose (tools/mh/garments.py: the helper skirt, lengthened or shortened)
const SKIRT_HEM = { mini: 0.701, knee: 0.474, midi: 0.296 };
const GARMENT_KINDS = ['hair', 'shoe', 'jacket', 'skirt', 'hat', 'glasses', 'phone', 'backpack', 'trousers', 'sleeves', 'shorts', 'hood', 'cup', 'bag', 'beard'];
function peopleMaterial(kind, opts = {}) {
  const body = kind === 'body';
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0, envMap: World.envMap, envMapIntensity: opts.env || 0.9, side: body ? THREE.FrontSide : THREE.DoubleSide });
  m.userData.noWet = true;
  const defs = (body ? '#define CB_BODY\n' + (opts.far ? '#define CB_FAR\n' : '') : '#define CB_GARMENT\n');
  const uStyle = { value: opts.style || 0 }, uKind = { value: GARMENT_KINDS.indexOf(kind) }, uFar = { value: opts.far ? 1 : 0 };
  const uEye = { value: new THREE.Vector3().fromArray(opts.eye || [0.031, 1.666, 0.122]) };
  const uHead = { value: new THREE.Vector4().fromArray(opts.head || HEAD_C.m) };
  const geo = opts.geo, tMorph = { value: geo && geo.userData.morphTex || null }, uMorphRows = { value: geo ? geo.userData.morphRows : 0 };
  m.onBeforeCompile = sh => {
    Atmos.inject(sh, m);
    sh.uniforms.tPeople = Humans.texU;
    sh.uniforms.tFace = opts.face || { value: null };
    sh.uniforms.tTattoo = Tattoos.texU;
    sh.uniforms.uStyle = uStyle; sh.uniforms.uKind = uKind; sh.uniforms.uFar = uFar; sh.uniforms.uEye = uEye; sh.uniforms.uHead = uHead;
    sh.uniforms.tMorph = tMorph; sh.uniforms.uMorphRows = uMorphRows;
    sh.vertexShader = defs + sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + PEOPLE_VERT_PARS)
      .replace('#include <beginnormal_vertex>', PEOPLE_VERT_SKIN + '\n  vec3 objectNormal = normalize( mat3( cbS ) * cbNrm );')
      .replace('#include <begin_vertex>', 'vec3 transformed = ( cbS * vec4( cbPos, 1.0 ) ).xyz;');
    const paint = body ? PEOPLE_FRAG_BODY.replace('L10_DENSITY', 'cbLook(10).a')
      : GARMENT_KINDS.map((k, i) => (i ? 'else ' : '') + 'if (uKind < ' + (i + 0.5).toFixed(1) + ') ' + PEOPLE_PAINT[k]).join('\n');
    sh.fragmentShader = defs + sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PEOPLE_FRAG_PARS)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\ncbFadeCut();')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + paint + (window.__peopleDbg ? '\n' + (body ? window.__peopleDbg.body || '' : window.__peopleDbg.garment || '') : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = cbRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = cbMetal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (cbBumpK > 0.0) normal = cbPerturb( -vViewPosition, normal, vec2( dFdx( cbH ), dFdy( cbH ) ) / max( cbPix, 1e-5 ), faceDirection );')
      .replace('#include <lights_physical_pars_fragment>', peoplePhysicalPars())
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= cbAO; reflectedLight.indirectSpecular *= mix( 1.0, cbAO, 0.8 ) * cbEnvK; reflectedLight.directDiffuse *= mix( 1.0, cbAO, 0.3 );');
    if (!body || !opts.far) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = vec4( outgoingLight, cbAlpha );');
    if (window.__cbNaN) sh.fragmentShader = sh.fragmentShader.replace(/}\s*$/, '  if (any(isnan(gl_FragColor)) || any(isinf(gl_FragColor))) gl_FragColor = vec4(1.0, 0.0, 1.0, 1.0);\n}');
  };
  m.customProgramCacheKey = () => 'people-6-' + (body ? 'body' + (opts.far ? '-far' : '') : 'garment');
  // hair ends, a beard's hairs and eyelashes thin out through the multisampling (smooth tips without sorting)
  if ((kind === 'hair' || kind === 'beard' || body) && !opts.far) m.alphaToCoverage = true;
  // lit by the street lights at night
  addLampLight(m, 0.75);
  return m;
}
// shadows: the same skinning, in a depth material
function peopleDepthMaterial(kind, far, geo, opts = {}) {
  const body = kind === 'body';
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  const defs = '#define CB_DEPTH\n' + (body ? '#define CB_BODY\n' + (far ? '#define CB_FAR\n' : '') : '#define CB_GARMENT\n');
  const tMorph = { value: geo && geo.userData.morphTex || null }, uMorphRows = { value: geo ? geo.userData.morphRows : 0 };
  const uKind = { value: GARMENT_KINDS.indexOf(kind) }, uStyle = { value: opts.style || 0 };
  const uHead = { value: new THREE.Vector4().fromArray(opts.head || HEAD_C.m) };
  m.onBeforeCompile = sh => {
    sh.uniforms.tPeople = Humans.texU;
    sh.uniforms.tMorph = tMorph; sh.uniforms.uMorphRows = uMorphRows; sh.uniforms.uKind = uKind; sh.uniforms.uStyle = uStyle; sh.uniforms.uHead = uHead;
    sh.vertexShader = defs + sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + PEOPLE_VERT_PARS)
      .replace('#include <begin_vertex>', PEOPLE_VERT_SKIN + '\nvec3 transformed = ( cbS * vec4( cbPos, 1.0 ) ).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform highp sampler2D tPeople;\nflat varying float vPerson;\n' + PEOPLE_FADE)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\ncbFadeCut();');
  };
  m.customProgramCacheKey = () => 'people-depth-3-' + (body ? 'body' + (far ? '-far' : '') : 'garment');
  return m;
}

// ---------- the crowd ----------
const _pm = new THREE.Matrix4();
const Humans = {
  max: 384, free: [], people: [], dirty: false, nearIn: 24, nearOut: 31,
  texU: { value: null },
  init() {
    this.setQuality();
    Tattoos.init();
    this.data = new Float32Array(PD_W * this.max * 4);
    const t = new THREE.DataTexture(this.data, PD_W, this.max, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    this.tex = t; this.texU.value = t;
    this.parts = {};
    // every mesh has its own material (its own morph texture); they all share a handful of shader programs
    for (const g of ['m', 'f']) {
      const face = { value: Tex['face_' + g] }, gn = PeopleData.geos['body_' + g + '_near'], gf = PeopleData.geos['body_' + g + '_far'];
      const eye = PEOPLE_MANIFEST.bodies[g].eyes[0].map(Math.abs), head = HEAD_C[g];
      this.addPart('body_' + g,
        gn, peopleMaterial('body', { face, geo: gn, eye, head }), peopleDepthMaterial('body', false, gn, { head }),
        gf, peopleMaterial('body', { face, far: true, geo: gf, eye, head }), peopleDepthMaterial('body', true, gf, { head }));
    }
    // garments: every packed mesh named kind_style_gender_near/far (or kind_gender_near/far)
    for (const m of PEOPLE_MANIFEST.meshes) {
      const nm = m.name;
      if (!nm.endsWith('_near') || nm.startsWith('body_')) continue;
      const base = nm.slice(0, -5), bits = base.split('_'), kind = bits[0];
      const style = kind === 'shoe' ? ['sneaker', 'dress', 'boot', 'flat'].indexOf(bits[1]) : kind === 'hat' ? Math.max(0, ['cap', 'police', 'beanie', 'sunhat'].indexOf(bits[1])) : kind === 'hair' ? HAIR_SHADE[bits[1]] || 0 : 0;
      const env = kind === 'glasses' ? 1.2 : kind === 'hair' ? 0.62 : 0.82;
      const gn = PeopleData.geos[nm], gf = PeopleData.geos[base + '_far'];
      const head = HEAD_C[bits[bits.length - 1]] || HEAD_C.m;
      const face = kind === 'beard' ? { value: Tex['face_' + bits[bits.length - 1]] } : undefined;
      this.addPart(base, gn, peopleMaterial(kind, { style, env, geo: gn, head, face }), peopleDepthMaterial(kind, false, gn, { style, head }),
        gf, peopleMaterial(kind, { far: true, style, env, geo: gf, head }), peopleDepthMaterial(kind, true, gf, { style, head }), { shadow: kind !== 'glasses' && kind !== 'phone' && kind !== 'cup' });
    }
    for (let i = this.max - 1; i >= 0; i--) this.free.push(i);
    this.px = new Float32Array(this.max); this.py = new Float32Array(this.max); this.pz = new Float32Array(this.max); this.vis = new Uint8Array(this.max);
    this.partList = [];
    for (const k in this.parts) for (const P of this.parts[k]) if (P) this.partList.push(P);
  },
  // Only the people the camera might see are drawn: anyone more than 16 m off and well outside the view is left
  // out of the meshes' instance lists for the frame (a crowd behind you costs nothing to draw). Nearer than that
  // everyone stays (their shadows may fall into view, a mirror may show them), and indoors and in the special views
  // (a barbershop's mirror, the cinema's screen) everyone is drawn. Post.render calls this before each render.
  _fr: new THREE.Frustum(), _fm: new THREE.Matrix4(), _sp: new THREE.Sphere(new THREE.Vector3(), 3),
  cull(on) {
    if (!this.partList) return;
    const V = this.vis;
    if (on) {
      camera.updateMatrixWorld();
      this._fm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      this._fr.setFromProjectionMatrix(this._fm);
      const cp = camera.position, c = this._sp.center;
      for (let s = 0; s < this.max; s++) {
        if (!this.people[s]) { V[s] = 0; continue; }
        const x = this.px[s], z = this.pz[s];
        if ((x - cp.x) ** 2 + (z - cp.z) ** 2 < 16 * 16) { V[s] = 1; continue; }
        c.set(x, this.py[s], z);
        V[s] = this._fr.intersectsSphere(this._sp) ? 1 : 0;
      }
    } else V.fill(1);
    for (const P of this.partList) {
      const A = P.inst.array;
      let k = 0, ch = false;
      for (let i = 0; i < P.n; i++) if (V[P.owners[i]]) { const v = P.vals[i]; if (A[k] !== v) { A[k] = v; ch = true; } k++; }
      if (ch) P.inst.needsUpdate = true;
      P.geo.instanceCount = k;
      P.mesh.visible = k > 0;
    }
  },
  // how close people must be to get the detailed meshes, by graphics quality
  setQuality() {
    const q = Save.d.settings.quality;
    if (q === 'low') { this.nearIn = 12; this.nearOut = 16; } else { this.nearIn = 26; this.nearOut = 33; }
  },
  addPart(name, nearGeo, nearMat, nearDepth, farGeo, farMat, farDepth, opts = {}) {
    const mk = (geo, mat, depth) => {
      const inst = new THREE.InstancedBufferAttribute(new Float32Array(this.max), 1);
      inst.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('instPerson', inst);
      geo.instanceCount = 0;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false; mesh.castShadow = opts.shadow !== false; mesh.receiveShadow = true;
      mesh.customDepthMaterial = depth;
      // people cast into the sharper shadow maps only (the widest one is redrawn every few frames)
      if (mesh.castShadow) Cascades.cap(mesh, 'mid');
      mesh.visible = false;
      scene.add(mesh);
      return { name, mesh, geo, inst, owners: new Int16Array(this.max).fill(-1), vals: new Float32Array(this.max), n: 0 };
    };
    this.parts[name] = [mk(nearGeo, nearMat, nearDepth), farGeo ? mk(farGeo, farMat, farDepth) : null];
  },
  // which meshes a look wears
  dress(L) {
    const g = L.fem ? 'f' : 'm';
    // (V231) the photo people are one mesh, hair, clothes and all; only what they carry is added
    if (PhotoPeople.wears(L)) { const o = ['photo_' + L.photo]; if (!L.noPhone) o.push('phone_' + g); if (L.carry === 'cup') o.push('cup_' + g); if (L.carry === 'bag') o.push('bag_' + g); return o; }
    const out = ['body_' + g];
    let hs = hairStyleOf(L);
    // (a ski mask: the hair is tucked under it, no hat or glasses over it)
    const hat = L.mask ? null : L.hat ? (L.hat === true || L.cop ? 'police' : L.hat) : null;
    if (L.mask) hs = 'bald';
    if (hat) hs = hatHair(hs, L.fem);
    if (hs !== 'bald') out.push('hair_' + hs + '_' + g);
    // mid-cut: the old style as well, going a snip at a time (the hair paint knows it by its instance)
    if (L.hairPrev && !L.mask && !hat && L.hairPrev !== hs && L.hairPrev !== 'bald') out.push('hair_' + L.hairPrev + '_' + g + '#prev');
    if (!L.fem && !L.mask && (L.beardAmt || 0) > 0.55 && (BEARD_LONG.has(L.beardStyle || (L.beard ? 'natural' : '')) || BEARD_LONG.has(L.beardPrev))) out.push('beard_m');
    if (L.shoe !== 'none') out.push('shoe_' + (L.shoe || 'sneaker') + '_' + g);
    if (L.jacket) out.push('jacket_' + g);
    if (L.skirt && L.fem) out.push('skirt_' + L.skirt + '_f');
    if (hat) out.push('hat_' + hat + '_' + g);
    if (L.glasses && !L.mask) out.push('glasses_' + g);
    if (!L.noPhone) out.push('phone_' + g);
    if (L.backpack) out.push('backpack_' + g);
    const C = lookClothes(L);
    if (L.straight && !L.shorts && !L.skirt && !L.dress && C.pantLen > 0.9 && C.bottomKind !== 2) out.push('trousers_' + g);
    if (!L.jacket && C.sleeve > 0.15 && C.sleeve < 0.3) out.push('sleeves_' + g);
    if (L.hoodie && !L.jacket) out.push('hood_' + g);
    if (L.carry === 'cup') out.push('cup_' + g);
    if (L.carry === 'bag') out.push('bag_' + g);
    if (L.looseShorts && L.shorts && !L.skirt && C.bottomKind !== 2 && C.pantLen > 0.3 && C.pantLen < 0.5) out.push('shorts_' + g);
    return out;
  },
  // (an instance names its person's row; a quarter over it marks the old cut, mid-haircut)
  add(P, s, val = s) {
    const i = P.n++;
    P.inst.array[i] = val; P.owners[i] = s; P.vals[i] = val; P.inst.needsUpdate = true;
    P.geo.instanceCount = P.n; P.mesh.visible = true;
    return i;
  },
  remove(P, i) {
    const last = --P.n;
    if (i !== last) {
      const s2 = P.owners[last];
      P.inst.array[i] = P.vals[last]; P.owners[i] = s2; P.vals[i] = P.vals[last];
      const r2 = this.people[s2];
      if (r2) for (const e of r2.on) if (e[0] === P && e[1] === last) e[1] = i;
    }
    P.owners[last] = -1; P.inst.needsUpdate = true;
    P.geo.instanceCount = P.n; P.mesh.visible = P.n > 0;
  },
  attach(r, s) {
    for (const nm of this.dress(r.look)) {
      const prev = nm.endsWith('#prev'), name = prev ? nm.slice(0, -5) : nm;
      const pp = this.parts[name]; if (!pp) continue;
      const P = pp[r.set] || (name.startsWith('beard') ? null : pp[0]);
      if (!P) continue;
      r.on.push([P, this.add(P, s, prev ? s + 0.25 : s)]);
    }
  },
  detach(r) {
    for (const [P, i] of r.on) this.remove(P, i);
    r.on = [];
  },
  alloc(look) {
    if (!this.free.length) this.evict();
    if (!this.free.length) return -1;
    this.free.sort((a, b) => b - a);
    const s = this.free.pop();
    const r = { look, g: look.fem ? 'f' : 'm', set: 1, on: [] };
    this.people[s] = r;
    this.data.fill(0, s * PD_W * 4, (s * PD_W + PD_LOOK) * 4);   // nothing to draw until the first write
    this.paint(s, look);
    this.attach(r, s);
    this.dirty = true;
    return s;
  },
  // every figure is taken: the ordinary passer-by farthest from the camera makes way (never anyone with a part
  // to play: police, staff, mission people, the people of the city's everyday life)
  evict() {
    if (typeof Peds === 'undefined') return;
    const cx = camera.position.x, cz = camera.position.z;
    let best = null, bd = 30 * 30;
    for (const p of Peds.list) {
      if (p.slot < 0 || p.tag || p.cop || p.rag || p.dead || p.partner || p.group || p.departing || p.state === 'flee' || p.state === 'fight' || p.state === 'leavecar') continue;
      const d = d2(p.x, p.z, cx, cz);
      if (d > bd) { bd = d; best = p; }
    }
    if (best) best.remove();
  },
  release(s) {
    const r = this.people[s];
    if (s < 0 || !r) return;
    this.detach(r);
    this.people[s] = null;
    this.free.push(s);
  },
  // a look's colours, clothes and shape into its row
  paint(s, L) {
    const D = this.data, o = (s * PD_W + PD_LOOK) * 4;
    const col = (k, hex, a) => { _col.set(hex || '#808080'); D[o + k * 4] = _col.r; D[o + k * 4 + 1] = _col.g; D[o + k * 4 + 2] = _col.b; D[o + k * 4 + 3] = a; };
    const v4 = (k, a, b, c, d) => { D[o + k * 4] = a; D[o + k * 4 + 1] = b; D[o + k * 4 + 2] = c; D[o + k * 4 + 3] = d; };
    const C = lookClothes(L);
    col(0, L.skin, L.fem ? 1 : 0);
    { const l = 0.3 * D[o] + 0.59 * D[o + 1] + 0.11 * D[o + 2]; for (let k = 0; k < 3; k++) D[o + k] += (l - D[o + k]) * 0.14; }
    col(1, C.top, C.topKind);
    col(2, C.bottom, C.bottomKind);
    col(3, L.shoes, 0);
    col(4, L.hair, C.beard);
    col(5, C.accent, C.pattern);
    const sh = L.shape || [0, 0, 0], fc = L.face || [0, 0, 0];
    v4(6, sh[0], sh[1], sh[2], 0);
    v4(7, fc[0], fc[1], fc[2], 0);
    v4(8, C.sleeve, C.pantLen, C.hemY, C.neck);
    col(9, C.lips, C.makeup);
    col(10, L.eyes || '#4a2e1c', C.brows);
    col(11, L.jacketCol || '#222222', 0);
    col(12, L.sole || '#e8e6e0', L.mask ? 1 : 0);
    // (13's alpha: how high a skirt's hem comes, in the bind pose, for the body under it; 0 without one)
    col(13, L.mask || L.hatCol || (L.cop ? '#1b2238' : L.shirt), L.skirt && L.fem ? (SKIRT_HEM[L.skirt] || 0.5) : 0);
    col(14, L.skirtCol || (L.dress ? L.shirt : L.pants), L.skirtKind !== undefined ? L.skirtKind : 1);
    v4(15, C.topEase, C.bottomEase, hairStyleOf(L) === 'bald' ? 0.12 : 1, 0);
    v4(17, L.age || 0, fc[3] || 0, fc[4] || 0, L.fem ? L.curvy || 0 : 0);
    col(18, L.bagCol || '#202226', 0);
    v4(19, ...Tattoos.pack(L));
    v4(20, ...Jewels.pack(L));
    // the cut: the fade (its level, down to the skin or not), a design, how fresh the line-up is; the beard's
    // colour and style; colour on the ends; and mid-cut, how far it's got (the old cut going, the beard changing,
    // lather for a shave)
    v4(21, L.fade || 0, L.fadeSkin ? 1 : 0, L.hairDesign || 0, L.lineup !== undefined ? L.lineup : (L.fade ? 0.6 : 0));
    col(22, L.beardCol || L.hair, BEARD_CODE[L.beardStyle] || 0);
    col(23, L.hairTip || L.hair, L.hairTip ? (L.hairTipAmt !== undefined ? L.hairTipAmt : 0.85) : 0);
    v4(24, L.cutK !== undefined ? L.cutK : 1, BEARD_CODE[L.beardPrev] || 0, L.beardK !== undefined ? L.beardK : 1, L.foam || 0);
    // how dirty the clothes are (V49): sweat, dust and grime, spots down the front, and where they fall
    v4(25, L.sweat || 0, L.grime || 0, L.stains || 0, L.dirtSeed || 0);
    if (PhotoPeople.wears(L)) PhotoPeople.paint(D, o, L);
    this.dirty = true;
  },
  write(s, rig) {
    const r = this.people[s];
    if (s < 0 || !r) return;
    // near or far: by the hips' distance from the camera, with some slack so nobody flickers between the two
    const e = rig.w[0].elements, cp = camera.position;
    const d2 = (e[12] - cp.x) ** 2 + (e[13] - cp.y) ** 2 + (e[14] - cp.z) ** 2;
    const want = r.set === 0 ? (d2 > this.nearOut * this.nearOut ? 1 : 0) : (d2 < this.nearIn * this.nearIn ? 0 : 1);
    if (want !== r.set) { this.detach(r); r.set = want; this.attach(r, s); }
    // skinning matrices: segment transform times the inverse bind pose
    const Bi = PeopleData.bodies[r.g].bindInv, D = this.data, base = s * PD_W * 4;
    D[base + (PD_LOOK + 26) * 4] = rig.fade === undefined ? 1 : rig.fade;
    // (where they are, for the culling)
    if (this.px) { this.px[s] = e[12]; this.py[s] = e[13]; this.pz[s] = e[14]; }
    // (a camera in among people (a crowded room, a close cut, someone walking right past it): whoever it's inside,
    // or nearly, isn't drawn this frame, rather than seen from the inside: half a head of hair hanging in the air)
    {
      const h = rig.w[2].elements, vx = h[12] - e[12], vy = h[13] + 0.12 - e[13], vz = h[14] - e[14];
      const L2 = vx * vx + vy * vy + vz * vz;
      const t = Math.min(1, Math.max(0, ((cp.x - e[12]) * vx + (cp.y - e[13]) * vy + (cp.z - e[14]) * vz) / Math.max(L2, 1e-6)));
      const qx = e[12] + vx * t - cp.x, qy = e[13] + vy * t - cp.y, qz = e[14] + vz * t - cp.z;
      if (qx * qx + qy * qy + qz * qz < 0.36 * 0.36) { D.fill(0, base, base + PD_SEGS * 16); this.dirty = true; return; }
    }
    for (let i = 0; i < PD_SEGS; i++) {
      if (i === 3 || i === 4) continue;
      _pm.multiplyMatrices(rig.w[i], Bi[i]);
      D.set(_pm.elements, base + i * 16);
    }
    const hc = rig.hand;
    D[base + (PD_LOOK + 6) * 4 + 3] = hc ? hc[0] : 0;
    D[base + (PD_LOOK + 7) * 4 + 3] = hc ? hc[1] : 0;
    D[base + (PD_LOOK + 15) * 4 + 3] = (rig.phone > 0.3 ? 1 : 0) + (rig.cup > 0.3 ? 2 : 0) + (rig.bag > 0.3 ? 4 : 0);
    // the face: a blink every few seconds (each person on their own rhythm), and whatever expression they wear
    if (r.set === 0) {
      const period = 2.6 + (s * 0.731) % 3.1, t = (performance.now() / 1000 + s * 1.37) % period;
      const ex = rig.expr, o = base + (PD_LOOK + 16) * 4;
      D[o] = this.forceBlink !== undefined ? this.forceBlink : t < 0.17 ? Math.sin(t / 0.17 * Math.PI) : 0;
      // (the mesh rests with the lips a little apart: close them unless the mouth is meant to be open)
      const mo = ex ? ex[1] : 0;
      D[o + 1] = ex ? ex[0] : 0; D[o + 2] = mo - 0.12 + 0.12 * Math.min(1, Math.max(0, mo) / 0.15); D[o + 3] = ex ? ex[2] : 0;
      const gz = rig.gaze;
      D[base + (PD_LOOK + 17) * 4 + 3] = gz ? gz[0] : 0; D[base + (PD_LOOK + 18) * 4 + 3] = gz ? gz[1] : 0;
    }
    this.dirty = true;
  },
  flush() {
    if (!this.dirty) return;
    this.dirty = false;
    this.tex.needsUpdate = true;
  },
};

// what a look wears, as numbers for the shader
function lookClothes(L) {
  const C = {};
  const jacket = !!L.jacket;
  C.top = L.shirt;
  // 0 denim, 1 woven cotton, 2 jersey knit, 3 satin
  C.topKind = L.topKind !== undefined ? L.topKind : (L.cop || L.collar ? 1 : 2);
  C.bottom = L.pants;
  C.bottomKind = L.bottomKind !== undefined ? L.bottomKind : (L.cop ? 1 : 0);
  C.sleeve = L.sleeve !== undefined ? L.sleeve : (L.long || jacket ? 1.02 : 0.22);
  C.pantLen = L.pantLen !== undefined ? L.pantLen : (L.shorts ? 0.42 : 1.0);
  C.hemY = L.hemY !== undefined ? L.hemY : (L.cop ? 1.0 : 0.94);
  C.neck = L.neck !== undefined ? L.neck : (L.cop || L.collar ? 3.08 : L.vneck ? 1.35 : 0.06);
  C.accent = L.accent || L.belt || '#2a1f17';
  C.pattern = L.pattern || 0;
  C.beard = L.beardAmt !== undefined ? L.beardAmt : (L.beard ? 0.85 : (L.fem ? 0 : 0.18));
  C.lips = L.lips || (L.fem ? '#9a4a4e' : '#8a5a52');
  C.makeup = L.makeup !== undefined ? L.makeup : (L.fem ? 0.35 : 0);
  C.brows = L.fem ? 0.62 : 0.85;
  // how loosely the clothes hang: tanks and leggings cling, shirts and chinos hang
  // (under a jacket the top lies closer: the cloth surface hangs straight down from the chest, and the jacket,
  // built round the body, would have it showing through below a woman's bust)
  C.topEase = L.topEase !== undefined ? L.topEase : jacket ? 0.3 : C.sleeve < 0 ? 0.35 : C.topKind === 1 ? 1.0 : C.topKind === 3 ? 0.8 : 0.75;
  C.bottomEase = L.bottomEase !== undefined ? L.bottomEase : C.bottomKind === 2 ? 0.3 : C.bottomKind === 1 ? 1.1 : 0.85;
  return C;
}

// beard styles, as the face paint numbers them (cbBeardMask); the ones long enough for their own layer
const BEARD_CODE = { natural: 0, stubble: 1, short: 2, full: 3, goatee: 4, moustache: 5, chinstrap: 6, clean: 7 };
const BEARD_LONG = new Set(['natural', 'short', 'full', 'goatee', 'moustache', 'chinstrap']);
// under a hat: long hair hangs below it; shorter cuts are flattened to a crop (men) or tied back (women)
const HAT_HAIR = new Set(['long', 'bob', 'wavy', 'lob', 'bangs', 'braids', 'locs']);
function hatHair(hs, fem) { return hs === 'bald' || HAT_HAIR.has(hs) ? hs : fem ? 'ponytail' : 'buzz'; }
// hairstyles: explicit, or from the older 'style' numbers (0 cropped, 1 short, 2 long, 3 tied back)
function hairStyleOf(L) {
  if (L.hairStyle) return L.hairStyle;
  if (L.fem) return ['pixie', 'pixie', 'long', 'ponytail'][L.style | 0] || 'long';
  return ['buzz', 'short', 'short', 'short'][L.style | 0] || 'short';
}

// hands: fists for fighting, a grip on a gun or a steering wheel, relaxed otherwise
function handCurl(rig, an, dt) {
  if (!rig || !an) return;
  const fight = Math.max(an.guard || 0, an.block || 0, an.atk ? 1 : 0);
  let l = 0.05, r = 0.05;
  if (an.seat > 0.5) { l = r = 0.7; }
  if (an.gun) { r = Math.max(r, 0.85); l = Math.max(l, an.gun === 2 || (an.aimW || 0) > 0.3 ? 0.6 : 0.25); }
  if ((an.phone || 0) > 0.3 || (an.call || 0) > 0.3 || (an.film || 0) > 0.3) r = Math.max(r, 0.42);
  if (fight > 0) { l = Math.max(l, fight); r = Math.max(r, fight); }
  if ((an.stanceW || 0) > 0.3) { const k = an.stanceW; l = Math.max(l, 0.32 * k); r = Math.max(r, 0.32 * k); }
  if ((an.cupW || 0) > 0.3) l = Math.max(l, 0.55);
  if ((an.bagW || 0) > 0.3) r = Math.max(r, 0.72);
  if ((an.umbW || 0) > 0.3) r = Math.max(r, 0.8);
  if ((an.hands || 0) > 0.3 || (an.wave || 0) > 0.3) { l = r = 0; }
  if ((an.cower || 0) > 0.3) { l = r = 0.35; }
  if ((an.dance || 0) > 0.3) { l = Math.max(l, 0.3); r = Math.max(r, 0.3); }
  if ((an.gripW || 0) > 0.3) { l = Math.max(l, 0.88); r = Math.max(r, 0.88); }   // both hands round a bar
  const k = 1 - Math.exp(-14 * Math.min(dt || 0.016, 0.1));
  rig.hand[0] += (l - rig.hand[0]) * k; rig.hand[1] += (r - rig.hand[1]) * k;
  rig.phone = Math.max(an.phone || 0, an.call || 0, an.film || 0); rig.cup = an.cupW || 0; rig.bag = an.bagW || 0;
  // the face: smile, mouth open, brows (+ raised, - frowning)
  const L = rig.look || {};
  let smile = L.mood !== undefined ? L.mood : 0.08, mouth = 0, brows = 0;
  if ((an.dance || 0) > 0.3) { smile = 0.65; mouth = 0.12 + 0.12 * Math.max(0, Math.sin(an.t * 7.3)); }
  if (fight > 0.3) { smile = 0; brows = -0.9; mouth = an.atk ? 0.25 : 0; }
  if ((an.cower || 0) > 0.3 || (an.hands || 0) > 0.3) { smile = 0; brows = 0.9; mouth = 0.35; }
  if (an.talk || (an.call || 0) > 0.6) { mouth = Math.max(mouth, 0.08 + 0.14 * Math.abs(Math.sin(an.t * 9.1) * Math.sin(an.t * 3.7))); smile = Math.max(smile, 0.25); }
  if (an.face) { smile = an.face[0]; mouth = an.face[1]; brows = an.face[2]; }   // a set expression (scripted scenes)
  // the eyes: they lead a head turn, glance down at a phone, and between times flick about a little
  if (!rig.gaze) { rig.gaze = [0, 0]; rig.sacc = [0, 0]; rig.saccT = 0; }
  rig.saccT -= dt || 0.016;
  const busy = (an.lookW || 0) > 0.5;
  if (rig.saccT <= 0) {
    rig.saccT = busy ? 0.6 + Math.random() * 1.6 : 0.35 + Math.random() * 2.2;
    const a = busy ? 0.025 : 0.09;
    rig.sacc[0] = (Math.random() * 2 - 1) * a; rig.sacc[1] = (Math.random() * 2 - 1) * a * 0.55;
  }
  let gy = (an.lookW || 0) * (an.lookYaw || 0) * 0.24 + rig.sacc[0], gp = (an.lookW || 0) * (an.lookPitch || 0) * 0.35 + rig.sacc[1];
  if ((an.phone || 0) > 0.3) { gy = rig.sacc[0] * 0.3; gp = 0.32; }
  if (rig.gazeForce) { gy = rig.gazeForce[0]; gp = rig.gazeForce[1]; }
  gy = Math.max(-0.42, Math.min(0.42, gy)); gp = Math.max(-0.3, Math.min(0.4, gp));
  const kg = 1 - Math.exp(-30 * Math.min(dt || 0.016, 0.1));
  rig.gaze[0] += (gy - rig.gaze[0]) * kg; rig.gaze[1] += (gp - rig.gaze[1]) * kg;
  if (!rig.expr) rig.expr = [smile, mouth, brows];
  const e = rig.expr, k2 = 1 - Math.exp(-8 * Math.min(dt || 0.016, 0.1));
  e[0] += (smile - e[0]) * k2; e[1] += (mouth - e[1]) * k2 * 1.5; e[2] += (brows - e[2]) * k2;
}
