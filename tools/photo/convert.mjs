// (V231) Photo people: turns the Microsoft Rocketbox avatars (MIT) into meshes on Cobalt Bay's own 17-segment rig.
// Each avatar's rest pose is moved into the game's bind pose, so every walk, drive, fight and ragdoll works on it as it is.
// node tools/photo/convert.mjs <rocketbox>/Assets/Avatars <ids.txt> <out dir>   then tools/photo/textures.py
import * as THREE from 'three'; import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'; import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'meshoptimizer'; import fs from 'fs';
globalThis.window = globalThis; globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} }) };
console.warn = () => {};
const [R, list, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true }); await MeshoptSimplifier.ready;
const src = fs.readFileSync(new URL('../../src/03c_people.js', import.meta.url), 'utf8');
const MAN = JSON.parse(src.match(/const PEOPLE_MANIFEST = (\{.*?\});\n/s)[1]);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// where each picture sits on the sheet (1792 x 1152): head, body, hair
const SHEET = [1792, 1152], RECT = { head: [4, 4, 1016, 1016], body: [1028, 4, 760, 760], opacity: [1028, 772, 376, 376] };
const frame = (o, y, xref, zref) => { // limb frame: y against the limb, x the hinge
  y = y.clone().normalize(); let x, z;
  if (xref) { x = xref.clone().addScaledVector(y, -xref.dot(y)).normalize(); z = V().crossVectors(x, y); } else { z = zref.clone().addScaledVector(y, -zref.dot(y)).normalize(); x = V().crossVectors(y, z); }
  return { m: new THREE.Matrix4().makeBasis(x, y, z).setPosition(o), x };
};
const all = [];
for (const p of fs.readFileSync(list, 'utf8').trim().split(/\s+/)) {
  const n = p.split('/')[1], fem = /Female/.test(n), g = fem ? 'f' : 'm', B = MAN.bodies[g], b = fs.readFileSync(`${R}/${p}/Export/${n}.fbx`);
  const root = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); root.updateMatrixWorld(true);
  const meshes = []; root.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const bones = meshes[0].skeleton.bones, at = {}; for (const q of bones) at[q.name.replace('Bip01_', '')] = V().setFromMatrixPosition(q.matrixWorld);
  const eyeY = (at.LEye.y + at.REye.y) / 2, k = B.eyes[0][1] / eyeY; for (const q in at) at[q].multiplyScalar(k);
  // ---- the seventeen segments: from the avatar's rest pose to the game's bind pose ----
  const bind = B.bind.map(e => new THREE.Matrix4().fromArray(e)), jp = i => V().setFromMatrixPosition(bind[i]), seg = [];
  for (let i = 0; i < 5; i++) seg[i] = new THREE.Matrix4();
  const L = {}; const fwd = V(0, 0, 1);
  const map = (i, F, sy) => { seg[i] = bind[i].clone().multiply(new THREE.Matrix4().makeScale(1, sy, 1)).multiply(F.m.clone().invert()); };
  for (let s = 0; s < 2; s++) {
    const S = s ? 'R' : 'L', sh = jp(5 + s), el = at[S + '_Forearm'], wr = at[S + '_Hand'];
    const U = frame(sh, sh.clone().sub(el), null, fwd); map(5 + s, U, 0.28 / sh.distanceTo(el)); L.up = sh.distanceTo(el);
    const F = frame(el, el.clone().sub(wr), U.x); map(7 + s, F, 0.25 / el.distanceTo(wr)); L.fo = el.distanceTo(wr);
    map(9 + s, frame(wr, el.clone().sub(wr), U.x), 1);
    const hip = jp(11 + s), kn = at[S + '_Calf'], an = at[S + '_Foot'].clone(); an.y = 0.072;
    map(11 + s, frame(hip, hip.clone().sub(kn), null, fwd), 0.44 / hip.distanceTo(kn)); L.th = hip.distanceTo(kn);
    map(13 + s, frame(kn, kn.clone().sub(an), null, fwd), 0.42 / kn.distanceTo(an)); L.ca = kn.distanceTo(an);
    map(15 + s, { m: new THREE.Matrix4().setPosition(an) }, 1);
  }
  const segOf = nm => { nm = nm.replace('Bip01_', ''); const s = nm[0] === 'R' ? 1 : 0;
    if (nm === 'Bip01' || nm === 'Pelvis') return [[0, 1]]; if (nm === 'Spine') return [[0, 0.5], [1, 0.5]]; if (/^Spine/.test(nm) || /Clavicle/.test(nm)) return [[1, 1]];
    if (nm === 'Neck') return [[1, 0.45], [2, 0.55]]; if (/^[LR]_UpperArm/.test(nm)) return [[5 + s, 1]]; if (/^[LR]_Forearm/.test(nm)) return [[7 + s, 1]]; if (/^[LR]_(Hand|Finger)/.test(nm)) return [[9 + s, 1]];
    if (/^[LR]_Thigh/.test(nm)) return [[11 + s, 1]]; if (/^[LR]_Calf/.test(nm)) return [[13 + s, 1]]; if (/^[LR]_(Foot|Toe)/.test(nm)) return [[15 + s, 1]]; return [[2, 1]]; };
  const boneSeg = bones.map(q => segOf(q.name)), short = bones.map(q => q.name.replace('Bip01_', ''));
  // ---- small movements of hands and face, as per-bone transforms in the rest pose ----
  const about = (c, axis, deg, next) => { const m = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(new THREE.Matrix4().makeRotationAxis(axis.clone().normalize(), deg * Math.PI / 180)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)); return next ? m.multiply(next) : m; };
  const fist = {}, blink = {}, jaw = {}, smile = {}, brow = {}, shift = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), X = V(1, 0, 0);
  for (const S of ['L', 'R']) {
    const s = S === 'L' ? 1 : -1, wr = at[S + '_Hand'], el = at[S + '_Forearm'], fd = wr.clone().sub(el).normalize(), sh = at[S + '_UpperArm'];
    const hx = frame(el, el.clone().sub(wr), frame(sh, sh.clone().sub(el), null, fwd).x).x.multiplyScalar(-s);          // the palm faces the body
    for (const f of [1, 2, 3, 4]) {
      const c = ['', '1', '2'].map(t => at[`${S}_Finger${f}${t}`]); if (!c[0]) continue; const ax = V().crossVectors(fd, hx), D = [72, 92, 62];
      let m = null; for (let j = 0; j < 3; j++) { const own = about(c[j], ax, D[j]); m = m ? m.clone().multiply(own) : own; fist[`${S}_Finger${f}${['', '1', '2'][j]}`] = m; }
    }
    const t = ['', '1', '2'].map(q => at[`${S}_Finger0${q}`]), ta = V().crossVectors(t[1].clone().sub(t[0]), hx.clone().multiplyScalar(0.7).addScaledVector(fd, 0.3).addScaledVector(fwd, -0.9)); let m = null;
    for (let j = 0; j < 3; j++) { const own = about(t[j], ta, [22, 34, 40][j]); m = m ? m.clone().multiply(own) : own; fist[`${S}_Finger0${['', '1', '2'][j]}`] = m; }
    blink[S + 'EyeBlinkTop'] = about(at[S + 'Eye'], X, 33); blink[S + 'EyeBlinkBottom'] = about(at[S + 'Eye'], X, -10);
    jaw[S + 'MouthBottom'] = about(at.MJaw, X, 6.5); jaw[S + 'MouthCorner'] = shift(-s * 0.0012, -0.003, -0.001); jaw[S + 'Masseter'] = about(at.MJaw, X, 2); jaw[S + 'Upperlip'] = shift(0, 0.0012, 0);
    smile[S + 'MouthCorner'] = shift(s * 0.005, 0.0045, -0.0025); smile[S + 'Cheek'] = shift(s * 0.001, 0.0025, 0.0005); smile[S + 'Upperlip'] = shift(s * 0.001, 0.0008, -0.0005); smile[S + 'MouthBottom'] = shift(s * 0.001, 0.0008, -0.0005);
    smile[S + 'EyeBlinkBottom'] = about(at[S + 'Eye'], X, -4);
    brow[S + 'InnerEyebrow'] = shift(0, 0.004, 0); brow[S + 'OuterEyebrow'] = shift(0, 0.0035, 0);
  }
  for (const q of ['MJaw', 'MBottomLip', 'MTongue']) if (at[q]) jaw[q] = about(at.MJaw, X, 6.5); if (at.MUpperLip) jaw.MUpperLip = shift(0, 0.0012, 0); brow.MMiddleEyebrow = shift(0, 0.003, 0);
  const MORPHS = [fist, blink, jaw, smile, brow], msk = MORPHS.map(M => short.map(q => M[q] || null));
  // ---- vertices ----
  const P = [], N = [], UV = [], SI = [], SW = [], FL = [], MO = MORPHS.map(() => []), v = V(), q = V(), nr = V(), o = V(), nm3 = new THREE.Matrix3(); let uvOut = 0;
  for (const me of meshes) {
    const G = me.geometry, mats = [].concat(me.material), A = G.attributes, W = me.matrixWorld, WN = new THREE.Matrix3().getNormalMatrix(W);
    const groups = G.groups.length ? G.groups : [{ start: 0, count: A.position.count, materialIndex: 0 }];
    for (const gr of groups) {
      const mn = mats[gr.materialIndex].name.toLowerCase(), part = /opacity/.test(mn) ? 'opacity' : /head/.test(mn) ? 'head' : 'body', rc = RECT[part];
      for (let i = gr.start; i < gr.start + gr.count; i += 3) {
        let ou = 0, ov = 0; for (let c = 0; c < 3; c++) { ou += A.uv.getX(i + c) / 3; ov += A.uv.getY(i + c) / 3; } ou = Math.floor(ou); ov = Math.floor(ov);
        for (let c = 0; c < 3; c++) {
          const j = i + c; v.fromBufferAttribute(A.position, j).applyMatrix4(W).multiplyScalar(k); nr.fromBufferAttribute(A.normal, j).applyMatrix3(WN).normalize();
          const sw = new Float32Array(17), bw = []; let eye = 0, tot = 0;
          for (let t = 0; t < 4; t++) { const w = A.skinWeight.getComponent(j, t), bi = A.skinIndex.getComponent(j, t); if (w <= 0) continue; tot += w; bw.push([bi, w]); if (short[bi] === 'LEye' || short[bi] === 'REye') eye += w; }
          for (const e of bw) { e[1] /= tot; for (const [sg, x] of boneSeg[e[0]]) sw[sg] += e[1] * x; }
          const top = [...sw.keys()].sort((a, c) => sw[c] - sw[a]).slice(0, 4); let ts = 0; for (const t of top) ts += sw[t];
          const toBind = (pt, out, nIn, nOut) => { out.set(0, 0, 0); if (nOut) nOut.set(0, 0, 0); for (const t of top) { const w = sw[t] / ts; if (!w) continue; out.addScaledVector(q.copy(pt).applyMatrix4(seg[t]), w); if (nOut) nOut.addScaledVector(q.copy(nIn).applyMatrix3(nm3.getNormalMatrix(seg[t])).normalize(), w); } };
          const pb = V(), nb = V(); toBind(v, pb, nr, nb); nb.normalize();
          P.push(pb.x, pb.y, pb.z); N.push(nb.x, nb.y, nb.z); for (const t of top) { SI.push(sw[t] ? t : 0); SW.push(sw[t] / ts); }
          let u = A.uv.getX(j) - ou, w = 1 - (A.uv.getY(j) - ov); if (u < -0.01 || u > 1.01 || w < -0.01 || w > 1.01) uvOut++; u = Math.min(1, Math.max(0, u)); w = Math.min(1, Math.max(0, w));
          UV.push((rc[0] + u * rc[2]) / SHEET[0], (rc[1] + w * rc[3]) / SHEET[1]); FL.push(part === 'opacity' ? 2 : part === 'head' ? (eye > 0.5 ? 3 : 1) : 0);
          for (let m = 0; m < MORPHS.length; m++) { o.set(0, 0, 0); let any = 0; for (const [bi, w2] of bw) { const M = msk[m][bi]; if (!M) continue; any = 1; o.addScaledVector(q.copy(v).applyMatrix4(M).sub(v), w2); } if (any) { const mv = V(); toBind(v.clone().add(o), mv); MO[m].push(mv.x - pb.x, mv.y - pb.y, mv.z - pb.z); } else MO[m].push(0, 0, 0); }
        }
      }
    }
  }
  let geo = new THREE.BufferGeometry(); const F = (a, s) => new THREE.Float32BufferAttribute(a, s);
  geo.setAttribute('position', F(P, 3)); geo.setAttribute('normal', F(N, 3)); geo.setAttribute('uv', F(UV, 2)); geo.setAttribute('skinIndex', F(SI, 4)); geo.setAttribute('skinWeight', F(SW, 4)); geo.setAttribute('flag', F(FL, 1)); MO.forEach((a, i) => geo.setAttribute('m' + i, F(a, 3)));
  geo = mergeVertices(geo, 1e-4);
  const idx = new Uint32Array(geo.index.array), nv = geo.attributes.position.count, pos = new Float32Array(geo.attributes.position.array), at2 = new Float32Array(nv * 5);
  for (let i = 0; i < nv; i++) { at2[i * 5] = geo.attributes.normal.array[i * 3]; at2[i * 5 + 1] = geo.attributes.normal.array[i * 3 + 1]; at2[i * 5 + 2] = geo.attributes.normal.array[i * 3 + 2]; at2[i * 5 + 3] = geo.attributes.uv.array[i * 2]; at2[i * 5 + 4] = geo.attributes.uv.array[i * 2 + 1]; }
  const [far, err] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, at2, 5, [0.3, 0.3, 0.3, 1.2, 1.2], null, 1800 * 3, 0.06, ['Permissive']);
  // ---- write ----
  const a = geo.attributes, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < nv * 3; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
  const buf = []; let off = 0; const put = arr => { const u = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - u.length % 4) % 4, at0 = off; buf.push(u, Buffer.alloc(pad)); off += u.length + pad; return at0; };
  const M = { id: n, fem, nv, lo: lo.map(x => +x.toFixed(5)), span: hi.map((h, i) => +(h - lo[i]).toFixed(5)), eye: ['LEye', 'REye'].map(e => at[e].toArray().map(x => +x.toFixed(4))) };
  M.pos = put(Uint16Array.from(pos, (x, i) => Math.round((x - lo[i % 3]) / (hi[i % 3] - lo[i % 3]) * 65535))); M.nor = put(Int8Array.from(a.normal.array, x => Math.round(x * 127))); M.uv = put(Uint16Array.from(a.uv.array, x => Math.round(x * 65535)));
  M.si = put(Uint8Array.from(a.skinIndex.array)); { // (the four weights add up to exactly 255: a hair more or less and the vertex flies off, out where the city's coordinates are large)
    const sw = a.skinWeight.array, u = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { let t = 0; for (let c = 1; c < 4; c++) { u[i * 4 + c] = Math.round(sw[i * 4 + c] * 255); t += u[i * 4 + c]; } u[i * 4] = 255 - t; } M.sw = put(u); } M.fl = put(Uint8Array.from(a.flag.array));
  M.ni = idx.length; M.idx = put(Uint16Array.from(idx)); M.nf = far.length; M.far = put(Uint16Array.from(far));
  M.morph = MO.map((_, i) => { const d = a['m' + i].array, id = []; let mx = 0; for (let j = 0; j < nv; j++) { const l = Math.max(Math.abs(d[j * 3]), Math.abs(d[j * 3 + 1]), Math.abs(d[j * 3 + 2])); if (l > 2e-4) { id.push(j); mx = Math.max(mx, l); } } const sc = mx / 127 || 1; return { n: id.length, sc, at: put(Uint16Array.from(id)), d: put(Int8Array.from(id.flatMap(j => [0, 1, 2].map(c => Math.round(d[j * 3 + c] / sc))))) }; });
  M.len = off; fs.writeFileSync(`${OUT}/${n}.bin`, Buffer.concat(buf)); all.push(M);
  console.log(n.padEnd(20), 'k', k.toFixed(3), 'v', nv, 'tri', idx.length / 3, 'far', far.length / 3, 'err', err.toFixed(3), 'uvOut', uvOut, 'lens', Object.values(L).map(x => x.toFixed(3)).join(' '), 'hipx', at.L_Thigh.x.toFixed(3), 'sh', at.L_UpperArm.toArray().map(x => x.toFixed(3)).join(), 'top', hi[1].toFixed(2), 'lo', lo[1].toFixed(3));
}
fs.writeFileSync(`${OUT}/meshes.json`, JSON.stringify(all));
