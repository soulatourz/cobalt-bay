// ============================================================
// Photo people (V231): the passers-by, and you, as people made from photographs: real faces, hair and clothes, from the
// Microsoft Rocketbox library (MIT), the same library the detective game's people come from. tools/photo fits each one
// onto the game's own 17-segment rig offline, so they walk, sit, drive, fight and fall with the same movements as
// everybody else, and each is one more "mesh" in Humans: one instanced draw however many of them are about.
// models/photo_people.json (the meshes) and models/pp_<name>.webp, _n.webp (the pictures) load after the start; until
// they're in, and if they can't be had, people look as they did. Police, staff, story people and special outfits stay
// built from code (they need their uniforms). Settings > People.
// ============================================================
// cut: 'casual' tops come in other colours, 'suit' in suit colours, '' only as it is. w: how often. rich: 0 more often
// where there's less money, 2 where there's more. me: its name in the list for your own character.
const PHOTO_CAST = {
  Female_Adult_01: { cut: 'casual' }, Female_Adult_02: { cut: 'casual', rich: 2, bare: 1 }, Female_Adult_03: { cut: 'casual' }, Female_Adult_05: { cut: 'casual', rich: 2 },
  Female_Adult_07: { cut: '', rich: 2 }, Female_Adult_08: { cut: 'casual', rich: 0 }, Female_Adult_09: { cut: '', rich: 2, age: 0.45 }, Female_Adult_11: { cut: '', rich: 2 },
  Female_Adult_13: { cut: '', age: 0.5 }, Female_Adult_14: { cut: 'casual' }, Female_Adult_15: { cut: 'casual' }, Female_Adult_17: { cut: 'casual' },
  Female_Party_01: { cut: '', w: 0.5, bare: 1 }, Female_Party_02: { cut: '', w: 0.8, bare: 1 }, Business_Female_01: { cut: 'suit', rich: 2 }, Business_Female_04: { cut: 'suit', rich: 2 }, Sports_Female_02: { cut: 'casual', rich: 0 },
  Male_Adult_01: { cut: '', bare: 1, me: 'Striped polo, shorts' }, Male_Adult_02: { cut: 'casual', me: 'Sweater' }, Male_Adult_03: { cut: '', age: 0.7, rich: 2, me: 'Tweed jacket' }, Male_Adult_04: { cut: 'casual', rich: 0, me: 'Open hoodie' },
  Male_Adult_06: { cut: 'casual', me: 'Red top' }, Male_Adult_07: { cut: '', rich: 2, me: 'Blazer and jeans' }, Male_Adult_08: { cut: 'casual', me: 'Blue shirt' }, Male_Adult_09: { cut: 'casual', rich: 0, me: 'Black T-shirt' },
  Male_Adult_11: { cut: 'casual', me: 'Dark shirt' }, Male_Adult_12: { cut: '', rich: 0, me: 'Denim jacket' }, Male_Adult_14: { cut: 'casual', age: 0.5, me: 'Shirt and chinos' }, Male_Adult_16: { cut: 'casual', me: 'Blue T-shirt' },
  Male_Adult_18: { cut: 'casual', rich: 0, me: 'Grey hoodie' }, Business_Male_02: { cut: 'suit', rich: 2, me: 'Navy suit' }, Business_Male_05: { cut: 'suit', rich: 2, me: 'Dark suit' }, Business_Male_06: { cut: 'casual', rich: 2, me: 'White shirt' },
  Delivery_Male_01: { cut: 'casual', rich: 0, me: 'Checked shirt' },
};
const PHOTO_TOPS = ['#8a2a2a', '#2f4f7a', '#3f6a4a', '#c9b48a', '#6a6f78', '#a8532e', '#4a3a6a', '#d8d4ca', '#2a2d34', '#b8863a', '#7a9ab8', '#8a4a66', '#4f6a6a', '#3a3a3e', '#9aa68a'];
const PHOTO_SUITS = ['#23283a', '#2e2f33', '#4a4540', '#1c1c20', '#3a3540', '#55585e'];
// what may be asked for of a look and still leave the rest to chance (anything else names clothes, so it stays as asked)
const PHOTO_FREE = new Set(['wealth', 'seed', 'fem', 'height', 'phone', 'noPhone', 'carry', 'backpack', 'glasses', 'hat', 'build']);
const PHOTO_SIG = ['shirt', 'pants', 'jacket', 'jacketCol', 'hoodie', 'hat', 'skirt', 'dress', 'shorts', 'hairStyle', 'hair', 'shoe', 'mask', 'cop', 'pattern', 'topKind', 'sleeve', 'backpack', 'tat', 'fem', 'vest', 'apron', 'foam'];

const PHOTO_VERT = /* glsl */`
uniform highp sampler2D tPeople;
attribute float instPerson;
attribute vec4 skinIndex;
attribute vec4 skinWeight;
attribute float flag;
uniform highp sampler2D tMorph;
uniform int uMorphRows;
uniform float uNear;
uniform vec3 uEyeL, uEyeR;
flat varying float vPerson;
varying vec3 vBind;
varying vec2 vPUv;
varying float vFlag;
mat4 cbBone(int p, float i) {
  int x = int(i + 0.5) * 4;
  return mat4(texelFetch(tPeople, ivec2(x, p), 0), texelFetch(tPeople, ivec2(x + 1, p), 0), texelFetch(tPeople, ivec2(x + 2, p), 0), texelFetch(tPeople, ivec2(x + 3, p), 0));
}
vec3 cbMD(int k) { int v = gl_VertexID; return texelFetch(tMorph, ivec2(v & 1023, (v >> 10) + k * uMorphRows), 0).xyz; }
`;
const PHOTO_SKIN = /* glsl */`
  int cbP = int(instPerson + 0.5);
  vPerson = instPerson; vBind = position; vPUv = uv; vFlag = flag;
  mat4 cbS = cbBone(cbP, skinIndex.x) * skinWeight.x;
  if (skinWeight.y > 0.0) cbS += cbBone(cbP, skinIndex.y) * skinWeight.y;
  if (skinWeight.z > 0.0) cbS += cbBone(cbP, skinIndex.z) * skinWeight.z;
  if (skinWeight.w > 0.0) cbS += cbBone(cbP, skinIndex.w) * skinWeight.w;
  vec3 cbPos = position, cbNrm = normal;
  {
    vec4 w0 = texelFetch(tPeople, ivec2(${PD_LOOK + 6}, cbP), 0), w1 = texelFetch(tPeople, ivec2(${PD_LOOK + 7}, cbP), 0);
    // some are a little stouter, some a little slimmer than the person in the photographs
    if (flag < 0.5) cbPos += normal * (w0.x * 0.016 - w0.y * 0.006) * smoothstep(0.7, 0.95, position.y) * (1.0 - smoothstep(1.3, 1.45, position.y)) * (1.0 - smoothstep(0.17, 0.25, abs(position.x)));
    float fw = position.x > 0.0 ? w0.w : w1.w;
    // (a hand at rest hangs a little curled, not flat as the avatars hold theirs)
    if (abs(position.x) > 0.4) cbPos += cbMD(0) * mix(0.2, 1.0, fw);
    if (uNear > 0.5 && position.y > 1.5) {
      vec4 w2 = texelFetch(tPeople, ivec2(${PD_LOOK + 16}, cbP), 0);
      if (w2.x != 0.0) cbPos += cbMD(1) * w2.x;
      if (w2.z > 0.0) cbPos += cbMD(2) * min(w2.z, 1.4);
      if (w2.y != 0.0) cbPos += cbMD(3) * clamp(w2.y, -0.5, 1.2);
      if (w2.w != 0.0) cbPos += cbMD(4) * clamp(w2.w, -1.0, 1.0);
      if (flag > 2.5) {
        vec2 gz = vec2(texelFetch(tPeople, ivec2(${PD_LOOK + 17}, cbP), 0).w, texelFetch(tPeople, ivec2(${PD_LOOK + 18}, cbP), 0).w);
        vec3 ec = position.x > 0.0 ? uEyeL : uEyeR;
        float cy = cos(gz.x), sy = sin(gz.x), cp = cos(gz.y), sp = sin(gz.y);
        mat3 Ry = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy), Rx = mat3(1.0, 0.0, 0.0, 0.0, cp, sp, 0.0, -sp, cp);
        cbPos = ec + Rx * (Ry * (cbPos - ec)); cbNrm = Rx * (Ry * cbNrm);
      }
    }
  }
`;
const PHOTO_FRAG = /* glsl */`
uniform highp sampler2D tPeople;
uniform sampler2D tSheet, tRelief;
uniform float uNear;
flat varying float vPerson;
varying vec3 vBind;
varying vec2 vPUv;
varying float vFlag;
float cbSSS = 0.0, cbSheen = 0.0, cbRough = 0.8, cbAO = 1.0, cbSpec = 1.0, cbAlpha = 1.0, cbEnvK = 1.0;
vec3 ppRelief = vec3(0.5, 0.5, 0.0);
vec4 cbLook(int k) { return texelFetch(tPeople, ivec2(${PD_LOOK} + k, int(vPerson + 0.5)), 0); }
`;
// (the cut-out of the hair, the same in the shadow pass)
const PHOTO_CUT = /* glsl */`
  vec4 ppT = texture2D(tSheet, vPUv);
  bool ppHair = vFlag > 1.5 && vFlag < 2.5;
  if (ppHair) { cbAlpha = clamp((ppT.a - 0.42) / max(fwidth(ppT.a), 0.02) + 0.5, 0.0, 1.0); if (cbAlpha < 0.3) discard; }
`;
const PHOTO_PAINT = PHOTO_CUT + /* glsl */`
  ppRelief = texture2D(tRelief, vPUv).xyz;
  vec3 ppC = ppT.rgb;
  float skinK = ppHair ? 0.0 : ppRelief.z;
  vec4 tt = cbLook(1), to = cbLook(2);
  if (vFlag < 0.5) {
    // the top in another colour: whatever on the clothes has nearly the top's own colour, its folds and weave kept
    if (tt.a > 0.01 && vBind.y > 0.74) {
      float l = dot(ppC, vec3(0.2126, 0.7152, 0.0722)) + 1e-4, tl = dot(to.rgb, vec3(0.2126, 0.7152, 0.0722)) + 1e-4, r = l / tl;
      float m = (1.0 - smoothstep(0.35, 0.8, length(ppC / l - to.rgb / tl))) * smoothstep(0.08, 0.22, r) * (1.0 - smoothstep(3.0, 5.0, r)) * (1.0 - skinK);
      // (at the waist: not the trousers, where they're another cloth: whichever of the two it's nearer to)
      vec4 tb = cbLook(3); float bl = dot(tb.rgb, vec3(0.2126, 0.7152, 0.0722)) + 1e-4;
      float dT = length(ppC / l - to.rgb / tl) + 0.35 * abs(log(r)), dB = length(ppC / l - tb.rgb / bl) + 0.35 * abs(log(l / bl));
      m *= mix(1.0, smoothstep(-0.02, 0.12, dB - dT), tb.a * (1.0 - smoothstep(1.02, 1.08, vBind.y)) * (1.0 - step(0.2, abs(vBind.x))));
      ppC = mix(ppC, tt.rgb * r, m * tt.a);
    }
    float shoe = 1.0 - smoothstep(0.07, 0.1, vBind.y);
    cbRough = mix(mix(0.86, 0.5, shoe), 0.52, skinK); cbSheen = 0.5 * (1.0 - skinK) * (1.0 - shoe); cbSpec = mix(0.55, 0.9, skinK);
  } else if (vFlag < 1.5) {
    ppC *= mix(to.a, 1.0, max(skinK, step(vBind.y, 1.6)));
    cbRough = mix(0.62, 0.48, skinK); cbSpec = mix(0.6, 0.95, skinK); cbEnvK = mix(0.5, 1.0, skinK);
    // inside the mouth it's dark
    if (vPUv.x < 0.125 && vPUv.y > 0.54) { ppC *= 0.45; cbEnvK = 0.15; cbSpec = 0.3; }
  } else if (ppHair) { ppC *= to.a; cbRough = 0.55; cbSpec = 0.5; cbEnvK = 0.45; }
  else { cbRough = 0.12; cbEnvK = 0.8; ppC *= 0.9; }
  // (the photographs are already warm: the city's strong sun on top of that came out orange)
  ppC = mix(ppC, mix(vec3(dot(ppC, vec3(0.2126, 0.7152, 0.0722))), ppC, 0.74) * vec3(1.03, 1.06, 1.1), skinK);
  cbSSS = skinK * 0.7;
  diffuseColor.rgb = ppC;
`;
const PHOTO_NORMAL = /* glsl */`
  if (uNear > 0.5 && !(vFlag > 1.5)) {
    vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vPUv), s1 = dFdy(vPUv);
    vec3 qa = cross(q1, normal), qb = cross(normal, q0), T = qa * s0.x + qb * s1.x, B = qa * s0.y + qb * s1.y;
    float dd = max(dot(T, T), dot(B, B)), sc = dd == 0.0 ? 0.0 : faceDirection * inversesqrt(dd);
    vec2 nn = ppRelief.xy * 2.0 - 1.0;
    normal = normalize(T * sc * nn.x + B * sc * nn.y + normal * sqrt(max(0.05, 1.0 - dot(nn, nn))));
  }
`;

const PhotoPeople = {
  cast: {}, ready: [], all: [], list: null, blobs: {}, home: null,
  get on() { return Save.d.settings.photo !== false; },
  load() { return this.p || (this.p = this._load().catch(e => { console.warn('photo people: ' + e.message); })); },
  async _load() {
    const r = await fetch('models/photo_people.json'); if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(), bin = Uint8Array.from(atob(j.gz), c => c.charCodeAt(0));
    const buf = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    this.list = j.people; this.buf = buf;
  },
  // once the people's system is up: one after another, each ready to appear the moment its pictures are in
  async start() {
    await this.load();
    if (!this.list) return;
    const low = Save.d.settings.quality !== 'high';
    const ord = this.list.slice(), me = this.meId();
    // (yours first, then men and women in turn; on Fast, sixteen of them)
    ord.sort((a, b) => (b.id === me) - (a.id === me));
    const M = ord.filter(p => !p.fem), F = ord.filter(p => p.fem), q = [];
    for (let i = 0; i < Math.max(M.length, F.length); i++) { if (M[i]) q.push(M[i]); if (F[i]) q.push(F[i]); }
    if (low) q.length = Math.min(q.length, 16);
    this.all = q.map(p => p.id).sort();
    for (const p of q) {
      try { await this.bring(p, low ? 0.5 : p.id === me ? 1 : 0.75); } catch (e) { console.warn('photo people: ' + p.id + ': ' + e.message); continue; }
      if (this.ready.length === 1 || this.ready.length === 12) this.refresh();
      await new Promise(res => setTimeout(res, 30));
    }
    this.refresh();
    const c = renderer.domElement;
    c.addEventListener('webglcontextrestored', () => { for (const id of this.ready) this.pictures(this.cast[id]).catch(() => {}); });
  },
  async picture(C, name, k, srgb) {
    let b = this.blobs[name];
    if (!b) { const r = await fetch('models/' + name); if (!r.ok) throw new Error(name + ' HTTP ' + r.status); b = this.blobs[name] = await r.blob(); }
    const w = Math.round((srgb ? 1792 : 896) * k), h = Math.round((srgb ? 1152 : 576) * k);
    const bmp = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
    const t = new THREE.Texture(bmp);
    t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
    renderer.initTexture(t);      // (on the graphics card now; the decoded copy isn't kept)
    if (bmp.close) bmp.close();
    return t;
  },
  async pictures(C) {
    const a = await this.picture(C, 'pp_' + C.id + '.webp', C.k, true), b = await this.picture(C, 'pp_' + C.id + '_n.webp', C.k, false);
    if (C.sheet.value) { C.sheet.value.dispose(); C.relief.value.dispose(); }
    C.sheet.value = a; C.relief.value = b;
  },
  async bring(p, k) {
    const C = { id: p.id, k, p, sheet: { value: null }, relief: { value: null } };
    await this.pictures(C);
    const [gn, gf] = this.geometry(p), m = [1, 0].map(near => this.material(C, gn, near)), d = this.depth(C, gn);
    Humans.addPart('photo_' + p.id, gn, m[0], d, gf, m[1], d);
    for (const P of Humans.parts['photo_' + p.id]) Humans.partList.push(P);
    _col.set(p.col.top); C.top = [_col.r, _col.g, _col.b]; C.lum = 0.2126 * _col.r + 0.7152 * _col.g + 0.0722 * _col.b;
    const T = C.top, tl = C.lum; _col.set(p.col.bottom); C.bot = [_col.r, _col.g, _col.b];
    const bl = 0.2126 * _col.r + 0.7152 * _col.g + 0.0722 * _col.b;
    C.two = Math.hypot(...T.map((v, i) => v / tl - C.bot[i] / bl)) + 0.35 * Math.abs(Math.log(tl / bl)) > 0.3 ? 1 : 0;
    this.cast[p.id] = C; this.ready.push(p.id);
  },
  geometry(p) {
    const B = this.buf, o = p.at, n = p.nv, A = {}, q = new Uint16Array(B, o + p.pos, n * 3), pos = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) pos[i] = p.lo[i % 3] + q[i] / 65535 * p.span[i % 3];
    const nq = new Int8Array(B, o + p.nor, n * 3), nor = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) nor[i] = nq[i] / 127;
    A.position = new THREE.BufferAttribute(pos, 3); A.normal = new THREE.BufferAttribute(nor, 3);
    A.uv = new THREE.BufferAttribute(new Uint16Array(B, o + p.uv, n * 2), 2, true);
    A.skinIndex = new THREE.BufferAttribute(new Uint8Array(B, o + p.si, n * 4), 4); A.skinWeight = new THREE.BufferAttribute(new Uint8Array(B, o + p.sw, n * 4), 4, true);
    A.flag = new THREE.BufferAttribute(Float32Array.from(new Uint8Array(B, o + p.fl, n)), 1);
    const mk = (at, c) => { const g = new THREE.InstancedBufferGeometry(); for (const k in A) g.setAttribute(k, A[k]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(B, o + at, c), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g; };
    const gn = mk(p.idx, p.ni), gf = mk(p.far, p.nf);
    // (hands closing, blinks, talking, smiles, brows: a row block each, read by vertex number, as the other bodies do)
    const rows = Math.ceil(n / 1024), nm = p.morph.length, D = new Float32Array(1024 * rows * nm * 4);
    p.morph.forEach((m, k) => { const id = new Uint16Array(B, o + m.at, m.n), d = new Int8Array(B, o + m.d, m.n * 3), b = k * rows * 1024 * 4; for (let i = 0; i < m.n; i++) for (let c = 0; c < 3; c++) D[b + id[i] * 4 + c] = d[i * 3 + c] * m.sc; });
    const t = new THREE.DataTexture(D, 1024, rows * nm, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    gn.userData.morphTex = t; gn.userData.morphRows = rows;
    return [gn, gf];
  },
  uniforms(C, geo, near) {
    const e = C.p.eye;
    return { tPeople: Humans.texU, tSheet: C.sheet, tRelief: C.relief, tMorph: { value: geo.userData.morphTex }, uMorphRows: { value: geo.userData.morphRows }, uNear: { value: near }, uEyeL: { value: new THREE.Vector3().fromArray(e[0]) }, uEyeR: { value: new THREE.Vector3().fromArray(e[1]) } };
  },
  material(C, geo, near) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0, envMap: World.envMap, envMapIntensity: 0.85, side: THREE.DoubleSide });
    m.userData.noWet = true;
    const U = this.uniforms(C, geo, near);
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + PHOTO_VERT)
        .replace('#include <beginnormal_vertex>', PHOTO_SKIN + '\n  vec3 objectNormal = normalize( mat3( cbS ) * cbNrm );')
        .replace('#include <begin_vertex>', 'vec3 transformed = ( cbS * vec4( cbPos, 1.0 ) ).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PHOTO_FRAG + PEOPLE_FADE)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\ncbFadeCut();')
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + PHOTO_PAINT)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = cbRough;')
        // (hair strips: lit as the head is, whichever side you see)
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]*;/, 'float faceDirection = ( gl_FrontFacing || ( vFlag > 1.5 && vFlag < 2.5 ) ) ? 1.0 : - 1.0;'))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + PHOTO_NORMAL)
        .replace('#include <lights_physical_pars_fragment>', peoplePhysicalPars())
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n// (a face near you can be read in the shade: a little light from your own side)\n{ float ppD = length( vViewPosition ), ppF = clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ); cbAO *= 1.0 + ( 0.25 + 0.4 * cbSSS ) * ppF * ppF * ( 1.0 - smoothstep( 3.0, 11.0, ppD ) ); }\nreflectedLight.indirectDiffuse *= cbAO; reflectedLight.indirectSpecular *= cbAO * cbEnvK;')
        .replace('#include <opaque_fragment>', 'gl_FragColor = vec4( outgoingLight, cbAlpha );');
    };
    m.customProgramCacheKey = () => 'people-photo-1';
    if (near) m.alphaToCoverage = true;
    addLampLight(m, 0.75);
    return m;
  },
  depth(C, geo) {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    const U = this.uniforms(C, geo, 0);
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + PHOTO_VERT).replace('#include <begin_vertex>', PHOTO_SKIN + '\nvec3 transformed = ( cbS * vec4( cbPos, 1.0 ) ).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2D tPeople; uniform sampler2D tSheet; flat varying float vPerson; varying vec2 vPUv; varying float vFlag; float cbAlpha = 1.0;\n' + PEOPLE_FADE)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\ncbFadeCut();\n{' + PHOTO_CUT + '}');
    };
    m.customProgramCacheKey = () => 'people-photo-depth-1';
    return m;
  },
  // ---------- who gets to be one ----------
  sig(L) { let s = L.photo; for (const k of PHOTO_SIG) { const v = L[k]; s += '|' + (v && typeof v === 'object' ? JSON.stringify(v) : v || 0); } return s; },
  // (still dressed as the person in the photographs: a uniform, a mask, a haircut, swimwear: back to the code-built body)
  wears(L) { return !!L.photo && this.on && !!this.cast[L.photo] && L.photoSig === this.sig(L); },
  // called at the end of fillLook: an ordinary passer-by, nothing about their clothes asked for
  roll(l, src) {
    if (l.cop || l.photo !== undefined) return;
    if (src) for (const k in src) if (!PHOTO_FREE.has(k) && src[k] !== undefined) return;
    l.plainRoll = true;
    if (!this.ready.length || !this.on) return;
    const R = src && src.seed !== undefined ? mulberry32((src.seed ^ 0x51ed270b) >>> 0) : Math.random, wl = l.wealth !== undefined ? l.wealth : 1;
    // (whoever there are fewest of about comes first)
    // (somebody the city remembers, by their seed: always the same one, whoever else is about)
    const known = !!(src && src.seed !== undefined), n = {}; if (!known) for (const r of Humans.people) if (r && r.look.photo) n[r.look.photo] = (n[r.look.photo] || 0) + 1;
    let best = null, bs = -1;
    for (const id of known ? this.all : this.ready) {
      const c = PHOTO_CAST[id];
      if (!c || /Female/.test(id) !== !!l.fem) continue;
      let w = (c.w || 1) * (c.rich === 2 ? [0.25, 0.8, 2][wl] : c.rich === 0 ? [1.8, 1, 0.3][wl] : 1);
      const s = w * (0.25 + R()) / (1 + (n[id] || 0) * 0.9);
      if (s > bs) { bs = s; best = id; }
    }
    if (best && this.cast[best]) this.give(l, best, R);
  },
  give(l, id, R = Math.random, plain) {
    const C = this.cast[id], c = PHOTO_CAST[id] || {}, k = C.p.col;
    Object.assign(l, { photo: id, skin: k.skin, hair: k.hair, shirt: k.top, pants: k.bottom, shoes: k.shoes, jacket: false, hoodie: false, hat: false, glasses: false, backpack: false, dress: false, skirt: null, shorts: k.legs > 0.5, looseShorts: k.legs > 0.5, straight: k.legs <= 0.5,
      // (whole clothes for the code-built body as well, should it be the one that shows: whatever the dice had put on them, a dress say, is off)
      pantLen: k.legs > 0.5 ? 0.42 : 1.0, hemY: 0.94, neck: 0.06, bottomKind: k.legs > 0.5 ? 1 : 0, vneck: false, collar: false, pattern: 0, topKind: 1, sleeve: k.arms > 0.5 ? 0.22 : 1.02, long: k.arms <= 0.5, tat: null, fade: 0, beardCol: k.hair, age: c.age || Math.min(l.age || 0, 0.35), photoTint: null, photoHair: plain ? 1 : 0.8 + R() * 0.4, sweat: 0, grime: 0, stains: 0 });
    if (c.cut && !plain && R() < 0.68) {
      const P = c.cut === 'suit' ? PHOTO_SUITS : PHOTO_TOPS; _col.set(P[Math.floor(R() * P.length)]);
      // (not far lighter or darker than the cloth really is: the folds in the photograph only stretch so far)
      const L = 0.2126 * _col.r + 0.7152 * _col.g + 0.0722 * _col.b, to = Math.min(C.lum * 2.6 + 0.01, Math.max(C.lum * 0.3, L));
      _col.multiplyScalar(to / Math.max(L, 1e-4)); _col.r = Math.min(_col.r, 0.85); _col.g = Math.min(_col.g, 0.85); _col.b = Math.min(_col.b, 0.85);
      l.photoTint = [_col.r, _col.g, _col.b]; l.shirt = '#' + _col.getHexString();
    }
    l.photoSig = this.sig(l);
    return l;
  },
  // into their row: the top's new colour and the one in the photograph, and how light their hair is
  paint(D, o, L) {
    const C = this.cast[L.photo], t = L.photoTint; if (!C) return;
    D[o + 4] = t ? t[0] : 0; D[o + 5] = t ? t[1] : 0; D[o + 6] = t ? t[2] : 0; D[o + 7] = t ? 1 : 0;
    D[o + 8] = C.top[0]; D[o + 9] = C.top[1]; D[o + 10] = C.top[2]; D[o + 11] = L.photoHair || 1;
    D[o + 12] = C.bot[0]; D[o + 13] = C.bot[1]; D[o + 14] = C.bot[2]; D[o + 15] = C.two;
  },
  redress(s) { const r = Humans.people[s]; if (!r) return; Humans.detach(r); Humans.paint(s, r.look); Humans.attach(r, s); },
  // the people already out when the pictures come in (or the setting changes): the ordinary ones among them change over
  refresh() {
    if (this.on) for (const p of Peds.list) {
      if (p.slot < 0 || p.cop || p.tag || p.dead || p.rag || p.look.photo !== undefined || p.look.arms !== undefined || p.partner) continue;
      if (!p.look.plainRoll) continue;
      const t = { fem: p.look.fem, wealth: p.look.wealth, age: p.look.age }; this.roll(t, null);
      if (t.photo) { Object.assign(p.look, t); p.look.photoSig = this.sig(p.look); }
    }
    for (let s = 0; s < Humans.max; s++) if (Humans.people[s] && Humans.people[s].look.photo) this.redress(s);
    this.me(Player.look);
  },
  // ---------- you ----------
  // settings.photoMe: who you are (undefined: the first time; '': your own clothes, hair and ink), with what you had on
  // then, so that buying clothes or having your hair cut shows you as yourself again
  meSig() { const H = Save.d.home || {}, s = H.style || {}; return [H.outfit || 0, H.mine ? JSON.stringify(H.mine) : '', s.hairStyle || '', s.hair || '', s.tat ? JSON.stringify(s.tat) : ''].join('|'); },
  meId() { const s = Save.d.settings.photoMe; return s === undefined ? 'Male_Adult_07' : s; },
  // (in your everyday clothes, whatever your build has come to since: not a kit, a uniform or a costume)
  atHome(L) { const c = l => this.sig(Object.assign({}, l, { photo: '' })); return !!(L && this.home && (L === this.home || c(L) === c(this.home))); },
  async choose(id) { Save.d.settings.photoMe = id; Save.d.settings.photoMeSig = this.meSig(); Save.write();
    // (on Fast only some of them are in: yours is fetched when you ask for it)
    if (id && !this.cast[id] && this.list) { const p = this.list.find(q => q.id === id); if (p) try { await this.bring(p, Save.d.settings.quality === 'high' ? 1 : 0.5); } catch (e) { HUD.toast('That look could not be loaded. Try again in a moment.'); } }
    if (this.atHome(Player.look)) Homes.wear(Save.d.home.outfit || 0, true); },
  say(t) { const go = () => Game.state === 'play' && !document.hidden ? HUD.toast(t) : setTimeout(go, 1500); setTimeout(go, 2500); },
  // (called on the everyday look each time it's put on, and when the pictures come in)
  me(L) {
    if (!this.atHome(L)) return;
    const S = Save.d.settings;
    if (S.photoMe === undefined && this.cast[this.meId()] && this.on) { S.photoMe = this.meId(); S.photoMeSig = this.meSig(); Save.write(); this.say('You have a new photo look. For your own clothes: Settings > Your character'); }
    if (S.photoMe && S.photoMeSig !== undefined && S.photoMeSig !== this.meSig()) { S.photoMe = ''; Save.write(); this.say('Your own clothes are showing again. Photo looks: Settings > Your character'); }
    if (S.photoMe && this.cast[S.photoMe] && !this.cast[S.photoMe].p.fem && !L.fem && !L.photo) {
      // (your own skin, hair and clothes stay written in the look: they're what shows when this comes off)
      Object.assign(L, { photo: S.photoMe, photoTint: null, photoHair: 1 }); L.photoSig = this.sig(L);
      if (Player.slot >= 0 && Humans.people[Player.slot] && Humans.people[Player.slot].look === L) this.redress(Player.slot);
    }
  },
};
