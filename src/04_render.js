// ============================================================
// Rendering: renderer, textures, the ground (streets, sidewalks, curbs, lawns, beach), water, and the
// assembly of the static world (buildings, plants, street furniture and backdrop live in 04b-04f)
// ============================================================
let renderer, scene, camera, maxAniso = 4;
const Mats = {}, Tex = {}, Inst = {}, Sky = {}, World = {};
// how many driveway cut-outs the ground shader looks at: every station's and drive-thru's (V66: more than the 16 it had)
const DRV_N = () => Math.min(64, Math.max(16, City.drives.length));
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v3 = new THREE.Vector3(), _s3 = new THREE.Vector3(), _e = new THREE.Euler();
const _col = new THREE.Color();
const C = h => new THREE.Color(h);

function initRenderer() {
  // no anti-aliasing on the page itself: the picture is drawn into a multisampled target (Post) and copied up
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.domElement.className = 'view';
  renderer.domElement.tabIndex = 0;
  $('app').prepend(renderer.domElement);
  maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc4d8ea, 0, 1600);
  camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 9000);
  window.addEventListener('resize', onResize);
}
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  Post.resize();
  if (FX.smokeSys) FX.resize();
  if (Game.state === 'map') HUD.drawBigMap();
}

// ---------- geometry builder (flat-shaded, non-indexed, vertex colours, uvs) ----------
class GeoBuilder {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  tri(a, b, c, col, ua, ub, uc) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
    const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.c.push(col.r, col.g, col.b, col.r, col.g, col.b, col.r, col.g, col.b);
    if (ua) this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]); else this.u.push(0, 0, 0, 0, 0, 0);
  }
  quad(a, b, c, d, col, ua, ub, uc, ud) { this.tri(a, b, c, col, ua, ub, uc); this.tri(a, c, d, col, ua, uc, ud); }
  quadOut(a, b, c, d, col, out) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) this.quad(d, c, b, a, col); else this.quad(a, b, c, d, col);
  }
  triOut(a, b, c, col, out) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) this.tri(c, b, a, col); else this.tri(a, b, c, col);
  }
  box(x0, x1, y0, y1, z0, z1, col, bottom = false) {
    this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], col);
    if (bottom) this.quad([x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y0, z0], col);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col);
  }
  cyl(x, z, r0, r1, y0, y1, col, seg = 10, caps = true) {
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      this.quadOut([x + c0 * r0, y0, z + s0 * r0], [x + c1 * r0, y0, z + s1 * r0], [x + c1 * r1, y1, z + s1 * r1], [x + c0 * r1, y1, z + s0 * r1], col, [(c0 + c1), 0, (s0 + s1)]);
      if (caps && r1 > 0.01) this.triOut([x, y1, z], [x + c0 * r1, y1, z + s0 * r1], [x + c1 * r1, y1, z + s1 * r1], col, [0, 1, 0]);
    }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere();
    return g;
  }
}
// merge plain THREE geometries (applies an optional matrix and a vertex colour to each)
function mergeGeos(parts) {
  const gb = new GeoBuilder();
  for (const { geo, mat, col } of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (mat) g.applyMatrix4(mat);
    const p = g.attributes.position.array;
    const c = col || C(0xffffff);
    for (let i = 0; i < p.length; i += 9) gb.tri([p[i], p[i + 1], p[i + 2]], [p[i + 3], p[i + 4], p[i + 5]], [p[i + 6], p[i + 7], p[i + 8]], c);
  }
  return gb.build();
}
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// ---------- textures ----------
// the photographic surface textures are generated offline (tools/gentex.py) and embedded as WebP
// pictures made for the game (03d_art.js), decoded for the canvases that use them
const Art = {};
// draw a picture into a box: 'cover' crops it to fill, 'fill' stretches it (a screen), 'contain' fits it inside
function artDraw(g, key, x, y, w, h, mode = 'cover', fy = 0.5) {
  const img = Art[key];
  if (!img || !img.naturalWidth) return false;
  const iw = img.naturalWidth, ih = img.naturalHeight;
  if (mode === 'fill') g.drawImage(img, x, y, w, h);
  else if (mode === 'contain') { const s = Math.min(w / iw, h / ih), dw = iw * s, dh = ih * s; g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); }
  else { const s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s; g.drawImage(img, (iw - sw) / 2, (ih - sh) * fy, sw, sh, x, y, w, h); }
  return true;
}
// a picture: packed into the page, or (the version to share, build.mjs --share) a file next to it, which can be slower,
// or not come at all: then on without it rather than waiting for ever
async function loadImg(uri) {
  const img = new Image();
  img.src = uri;
  try { await img.decode(); } catch (e) { if (!img.complete) await new Promise(r => { img.onload = r; img.onerror = r; }); }
  return img;
}
const Assets = {
  async load() {
    const jobs = Object.entries(ASSETS).map(async ([name, uri]) => {
      const img = await loadImg(uri);
      const t = new THREE.Texture(img);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = maxAniso;
      t.colorSpace = /_n$/.test(name) ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      t.needsUpdate = true;
      Tex[name] = t;
    });
    // people: the face detail masks (data, not colour) and the packed meshes
    const faces = Object.entries(PEOPLE_TEX).map(async ([name, uri]) => {
      const img = await loadImg(uri);
      const t = new THREE.Texture(img);
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = maxAniso;
      t.needsUpdate = true;
      Tex[name] = t;
    });
    // sign lettering wants its fonts; don't wait long for them
    const fonts = ['44px Bungee', '44px Limelight', '44px Pacifico', '700 44px Oswald', '700 44px "Big Shoulders Display"', '600 30px "Barlow Semi Condensed"'];
    const fontJob = document.fonts ? Promise.race([Promise.all(fonts.map(f => document.fonts.load(f).catch(() => null))), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
    const art = Object.entries(typeof ART !== 'undefined' ? ART : {}).map(async ([name, uri]) => {
      const img = await loadImg(uri);
      if (img.naturalWidth) Art[name] = img;
    });
    await Promise.all([...jobs, ...faces, ...art, PeopleData.load(), fontJob]);
  },
};
function canvasTex(w, h, draw, srgb = true, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  return t;
}
function makeTextures() {
  Tex.soft = canvasTex(64, 64, g => {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.45, 'rgba(255,255,255,0.45)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  }, true, false);
  // swimming-pool tiles: little squares with pale grout (the colour comes from the vertices)
  Tex.poolTile = canvasTex(256, 256, g => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 238 + ((i * 7 + j * 13) % 5) * 3; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 32 + 1.5, j * 32 + 1.5, 29, 29); }
    g.fillStyle = 'rgba(150,170,180,0.9)';
    for (let i = 0; i <= 8; i++) { g.fillRect(i * 32 - 1, 0, 2.5, 256); g.fillRect(0, i * 32 - 1, 256, 2.5); }
  }, true, true);
  Tex.pool = canvasTex(128, 128, g => {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.45)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  }, true, false);
  Tex.beam = canvasTex(64, 128, g => {
    const grd = g.createLinearGradient(0, 128, 0, 0);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 128);
    const side = g.createLinearGradient(0, 0, 64, 0);
    side.addColorStop(0, 'rgba(0,0,0,1)'); side.addColorStop(0.3, 'rgba(0,0,0,0)'); side.addColorStop(0.7, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = side; g.fillRect(0, 0, 64, 128);
  }, true, false);
  Tex.waterN = Tex.ocean_n;
}

// ---------- water ----------
// the Pacific: two layers of ripples drifting across each other, sky reflections from the environment,
// shallow green water and a line of surf along the beach
function waterMaterial(col, deep, scale, shore) {
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.07, metalness: 0.0, normalMap: Tex.ocean_n, normalScale: new THREE.Vector2(0.6, 0.6) });
  m.userData.noWet = true;
  m.onBeforeCompile = sh => {
    Atmos.inject(sh, m);
    sh.uniforms.uTimeWt = Atmos.U.uTime;
    sh.uniforms.uDeep = { value: C(deep) };
    // (V155: a storm heaps the sea up white; a surge brings the waves' edge up the beach)
    sh.uniforms.uSeaStorm = Atmos.U.uSeaStorm || (Atmos.U.uSeaStorm = { value: 0 }); sh.uniforms.uSurgeZ = Atmos.U.uSurgeZ || (Atmos.U.uSurgeZ = { value: 0 });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWw;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWw; uniform float uTimeWt; uniform vec3 uDeep; uniform float uSeaStorm, uSurgeZ;' + (shore ? `
      // (V153: over the Glades the water is tea-dark from the peat and lies calm among the grass)
      float glMask(vec2 p) {
        float gx = smoothstep(${(GL.x0 + 40).toFixed(1)}, ${(GL.x0 + 300).toFixed(1)}, p.x) * (1.0 - smoothstep(${(GL.x1 - 70).toFixed(1)}, ${(GL.x1 + 30).toFixed(1)}, p.x));
        float gz = smoothstep(${(GL.z0 - 20).toFixed(1)}, ${(GL.z0 + 60).toFixed(1)}, p.y) * (1.0 - smoothstep(${(GL.z1 - 300).toFixed(1)}, ${(GL.z1 - 40).toFixed(1)}, p.y));
        return gx * gz;
      }` : ''))
      // (V229) a ripple tilted toward you sends its reflection down past the horizon, where there's only the stand-in
      // ground (brown scraps all over the sea at sunset): what it would really show is more water, with the sky in it
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );', 'reflectVec.y = abs( reflectVec.y ) + 0.03; vec4 envMapColor = textureCubeUV( envMap, normalize( reflectVec ), roughness );'))
      // (V101) far off, the ripples' reflections blur together (a hair rougher), so they don't flash as white scraps
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.26, smoothstep(40.0, 420.0, length(vWw.xz - cameraPosition.xz)));' + (shore ? '\n roughnessFactor = mix(roughnessFactor, 0.17, glMask(vWw.xz));' : ''))
      .replace('#include <normal_fragment_maps>', `
        vec2 wq = vWw.xz * ${(1 / scale).toFixed(4)};
        vec3 n1 = texture2D(normalMap, wq + vec2(uTimeWt * 0.012, uTimeWt * 0.007)).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(normalMap, wq * 2.37 + vec2(-uTimeWt * 0.019, uTimeWt * 0.011)).xyz * 2.0 - 1.0;
        vec3 n3 = texture2D(normalMap, wq * 0.21 + vec2(uTimeWt * 0.003, -uTimeWt * 0.002)).xyz * 2.0 - 1.0;
        float fd = smoothstep(40.0, 600.0, length(vWw.xz - cameraPosition.xz));
        // (V148: the long swell's tilt eases off with distance too: far out the sea lies flatter, a smooth sheen with the
        // sky in it rather than a field of white scraps where the ripples catch the bright horizon)
        vec3 wn = normalize(vec3((n1.xy * (1.0 - fd * 0.7) + n2.xy * 0.6 * (1.0 - fd) + n3.xy * (0.9 - 0.55 * fd)) * mix(0.38, 0.26, fd) * (1.0 + uSeaStorm * 1.5)${shore ? ' * (1.0 - 0.72 * glMask(vWw.xz))' : ''}, 1.0));
        normal = normalize((viewMatrix * vec4(wn.x, wn.z, -wn.y, 0.0)).xyz);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float far = smoothstep(30.0, 260.0, length(vWw.xz - cameraPosition.xz));
        diffuseColor.rgb = mix(diffuseColor.rgb, uDeep, far * 0.6);
        ${shore ? `
        float sz = ${SHORE_Z.toFixed(1)} - uSurgeZ;
        if (vWw.x < ${JX0.toFixed(1)}) {
          float dz = vWw.z - sz;
          // (V101) shallow water you can see the sand through: sandy at the very edge, then a clear light turquoise,
          // deepening to the sea's own colour by ~35 m out
          diffuseColor.rgb = mix(vec3(0.17, 0.46, 0.44), diffuseColor.rgb, smoothstep(4.0, 36.0, dz));
          diffuseColor.rgb = mix(vec3(0.42, 0.42, 0.33), diffuseColor.rgb, smoothstep(0.0, 4.5, dz));
          float wave = sin(uTimeWt * 0.7 + vWw.x * 0.045) * 0.9;
          // foam as lace, not a white smear: bubbles and holes from the ripples' own pattern, drifting with them;
          // a frothy line where the wave runs up, a broken crest further out as each wave breaks and rolls in
          float lace = texture2D(normalMap, vWw.xz * 0.09 + vec2(uTimeWt * 0.021, -uTimeWt * 0.013)).x * 0.6
                     + texture2D(normalMap, vWw.xz * 0.31 + vec2(-uTimeWt * 0.034, uTimeWt * 0.02)).y * 0.4;
          float run = smoothstep(2.2, 0.0, abs(dz - 0.8 - wave)) * (0.6 + 0.4 * sin(vWw.x * 0.9 + uTimeWt * 1.3));
          float ph = fract(uTimeWt * 0.085 + sin(vWw.x * 0.013) * 0.15);
          float crestZ = mix(26.0, 2.0, ph);
          float crest = smoothstep(2.4, 0.0, abs(dz - crestZ)) * smoothstep(0.0, 0.25, ph) * (1.0 - smoothstep(0.75, 1.0, ph)) * smoothstep(0.25, 0.7, sin(vWw.x * 0.07 + 1.3) * 0.5 + 0.5 + 0.3);
          float trail = smoothstep(9.0, 0.0, dz - crestZ) * step(crestZ, dz) * smoothstep(0.0, 0.4, ph) * 0.45;
          float foam = max(run, max(crest, trail * smoothstep(0.55, 0.75, lace)));
          foam *= smoothstep(0.32, 0.6, lace + foam * 0.25);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.92, 0.92), clamp(foam, 0.0, 1.0) * 0.92);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.05, 0.03), glMask(vWw.xz) * 0.9);
        if (uSeaStorm > 0.01) {
          // whitecaps: streaks of foam where the wave pattern peaks, driven along; grey-green water under a storm
          float wc = texture2D(normalMap, vWw.xz * 0.021 + vec2(uTimeWt * 0.04, uTimeWt * 0.027)).x * texture2D(normalMap, vWw.xz * 0.0071 - vec2(uTimeWt * 0.011, uTimeWt * 0.006)).y;
          float cap = smoothstep(0.42 - uSeaStorm * 0.12, 0.62, wc) * uSeaStorm * (1.0 - glMask(vWw.xz) * 0.7);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.13, 0.12), uSeaStorm * 0.75);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.88, 0.88), cap * 0.85);
        }` : ''}`);
  };
  m.customProgramCacheKey = () => 'water-' + scale + (shore ? 's' : '') + '6';
  return m;
}
function makeMaterials() {
  Mats.water = waterMaterial(0x1c4a5c, 0x0d2f42, 38, true);
  // (V148: the sea reflects the sky and the horizon, not the city's stand-in blocks: 04a_atmos.js)
  // (a little less of it than a mirror would give, so the water's own deep blue holds against the pale horizon)
  if (World.envSeaRT) { Mats.water.envMap = World.envSeaRT.texture; Mats.water.envMapIntensity = 0.68; }
  Mats.pondWater = waterMaterial(0x24463e, 0x1a3430, 6, false);
  // clear water: the tiles show through, and from under the surface it's still there
  Mats.poolWater = new THREE.MeshStandardMaterial({ color: 0x2a9ab8, roughness: 0.04, metalness: 0, normalMap: Tex.ocean_n, normalScale: new THREE.Vector2(0.25, 0.25), emissive: 0x2ab8e0, emissiveIntensity: 0, transparent: true, opacity: 0.58, depthWrite: false, side: THREE.DoubleSide });
  Mats.plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  Mats.flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true });
  Mats.instLambert = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  Mats.instFlat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true });
}

// ---------- contact shadow under buildings and trees (baked, very soft) ----------
// It covers the whole map (V66: about 3,100 x 2,140 m from (-120, -120), as the lamp map does) on the texel grid it
// had before, 1,152 texels to 1,720 m (about 1.5 m a texel), so the old city's shadows land on the same texels:
// rw x rh texels over sx x sz metres.
const AOMap = {
  x0: -120, z0: -120, rw: 2077, rh: 1434, sx: 2077 * 1720 / 1152, sz: 1434 * 1720 / 1152,
  init() {
    const tex = new THREE.CanvasTexture(this.paint());
    // (x across, z down the canvas, as the ground shader reads it: no flip)
    tex.flipY = false;
    tex.colorSpace = THREE.NoColorSpace; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    // (the canvas is let go once the map is on the GPU: 12 MB)
    GpuOnly.texture(tex, () => this.paint());
    World.aoU = { tAO: { value: tex }, uAORect: { value: new THREE.Vector4(this.x0, this.z0, 1 / this.sx, 1 / this.sz) } };
  },
  paint() {
    const c = document.createElement('canvas'); c.width = this.rw; c.height = this.rh;
    const g = c.getContext('2d'), k = this.rw / this.sx;
    g.fillStyle = '#fff'; g.fillRect(0, 0, this.rw, this.rh);
    const rect = (x0, z0, x1, z1, e, a) => { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect((x0 - e - this.x0) * k, (z0 - e - this.z0) * k, (x1 - x0 + 2 * e) * k, (z1 - z0 + 2 * e) * k); };
    for (const b of City.boxes) {
      if (!(b.kind === 'bldg' || b.kind === 'house' || b.kind === 'container')) continue;
      const s = b.kind === 'container' ? 0.5 : 1;
      rect(b.x0, b.z0, b.x1, b.z1, 2.6 * s, 0.07); rect(b.x0, b.z0, b.x1, b.z1, 1.6 * s, 0.09); rect(b.x0, b.z0, b.x1, b.z1, 0.8 * s, 0.12); rect(b.x0, b.z0, b.x1, b.z1, 0.25, 0.16);
    }
    // under a gas station's canopy, out of the sky
    for (const st of City.stations) { const c = st.canopy; rect(c.x0, c.z0, c.x1, c.z1, 1.2, 0.08); rect(c.x0, c.z0, c.x1, c.z1, 0.2, 0.1); }
    for (const t of City.trees) {
      if (t.kind === 1 || t.kind === 3) continue;
      const grd = g.createRadialGradient((t.x - this.x0) * k, (t.z - this.z0) * k, 0, (t.x - this.x0) * k, (t.z - this.z0) * k, 3.4 * t.s * k);
      grd.addColorStop(0, 'rgba(0,0,0,0.2)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.fillRect((t.x - 4 * t.s - this.x0) * k, (t.z - 4 * t.s - this.z0) * k, 8 * t.s * k, 8 * t.s * k);
    }
    return c;
  },
};

// ---------- ground: streets, sidewalks, curbs, lawns, plazas, sand ----------
const GROUND_GLSL = `
uniform sampler2D uBlocks, uRoads, tAsph, tAsphN, tConcG, tConcGN, tGrassG, tAO, tLampMap;
uniform vec4 uAORect, uLampRect;
uniform float uTimeG, uLampOnG;
uniform vec4 uDrv[${DRV_N()}];
uniform vec2 uDT;
uniform vec2 uMK;
uniform vec2 uBWL;
varying vec3 vGW;
bool inDrive(vec2 p){ for (int i = 0; i < ${DRV_N()}; i++) { vec4 r = uDrv[i]; if (p.x > r.x && p.x < r.z && p.y > r.y && p.y < r.w) return true; } return false; }
vec3 gAlb; float gRough; vec3 gNt; float gAOv; float gGr;
float gH(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float gNz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(gH(i), gH(i+vec2(1,0)), f.x), mix(gH(i+vec2(0,1)), gH(i+vec2(1,1)), f.x), f.y); }
vec3 gNm(sampler2D t, vec2 uv, float s){ vec3 n = texture2D(t, uv).xyz * 2.0 - 1.0; n.xy *= s; return normalize(n); }
const float P = ${P.toFixed(1)}; const float HR = ${HR.toFixed(1)}; const float SW = ${SW.toFixed(1)};
const float NX = ${NX.toFixed(1)}; const float NZ = ${NZ.toFixed(1)};
const vec4 PARK = vec4(${PARK.x0.toFixed(1)}, ${PARK.z0.toFixed(1)}, ${PARK.x1.toFixed(1)}, ${PARK.z1.toFixed(1)});
const vec3 POND = vec3(${POND.x.toFixed(1)}, ${POND.z.toFixed(1)}, ${POND.r.toFixed(1)});
${(() => { const M = SUPERS.find(s => s.id === 'mirador') || { x0: 0, z0: 0, x1: 0, z1: 0, cx: 0, cz: 0 }; return `const vec4 MPARK = vec4(${M.x0.toFixed(1)}, ${M.z0.toFixed(1)}, ${M.x1.toFixed(1)}, ${M.z1.toFixed(1)}); const vec2 MPC = vec2(${M.cx.toFixed(1)}, ${M.cz.toFixed(1)});`; })()}
float blockType(vec2 p){
  vec2 bi = clamp(floor(p / P), vec2(0.0), vec2(NX - 1.0, NZ - 1.0));
  return floor(texture2D(uBlocks, (bi + 0.5) / vec2(NX, NZ)).r * 255.0 / 20.0 + 0.5);
}
// is the block p is in (the nearest one, off the grid) land? (V65: the bay's blocks are water)
bool landCell(vec2 p){
  vec2 bi = clamp(floor(p / P), vec2(0.0), vec2(NX - 1.0, NZ - 1.0));
  return texture2D(uBlocks, (bi + 0.5) / vec2(NX, NZ)).g > 0.5;
}
// the streets (02_city.js ROADS): at crossing n, r the street south, g the street east, b the crossing (1) or the
// middle of a superblock (0.5); nothing off the grid
vec4 roadsAt(vec2 n){
  vec4 c = texture2D(uRoads, (clamp(n, vec2(0.0), vec2(NX, NZ)) + 0.5) / vec2(NX + 1.0, NZ + 1.0));
  return (n.x < 0.0 || n.y < 0.0 || n.x > NX || n.y > NZ) ? vec4(0.0) : c;
}
// is the street along a line there, t along it (as streetAt in 02_city.js)? s0, s1: the crossings at the ends of the
// stretch t is on, a the first's index along the line; seg: s0's byte for the stretch; dt: how far t is from the
// nearest crossing (s0 when near0). Along a stretch with street, less the ground of a superblock it runs into; and
// within a half road of a crossing (the streets' ends at the edges of the grid and by the water)
bool streetLine(float seg, vec4 s0, vec4 s1, float t, float a, float dt, bool near0){
  if (dt < HR && (near0 ? s0.b : s1.b) > 0.75) return true;
  if (seg < 0.5) return false;
  bool m0 = s0.b > 0.25 && s0.b < 0.75, m1 = s1.b > 0.25 && s1.b < 0.75;
  return !(m0 && t - a * P < P - HR) && !(m1 && (a + 1.0) * P - t < P - HR);
}
// dry sand (V101): warm buff, a little paler and darker in patches; grains that show up close; scuffed hollows where
// people have walked (more of them in the busy stretches)
vec3 sandAt(vec2 p, float n1, float n2, float fine, float speck){
  vec3 s = vec3(0.72, 0.58, 0.4) * (0.88 + 0.14 * n1 + 0.08 * n2);
  s *= mix(vec3(1.0), vec3(1.04, 1.02, 0.97), gNz(p * 0.07));
  float g = gNz(p * 7.0) * 0.6 + gNz(p * 23.0) * 0.4;
  s *= 1.0 + (g - 0.5) * 0.24 * fine + (gNz(p * 61.0) - 0.5) * 0.12 * fine;
  float fp = smoothstep(0.6, 0.8, gNz(p * 1.7 + 13.0)) * smoothstep(0.35, 0.7, gNz(p * 0.21));
  s *= 1.0 - 0.08 * fp * speck;
  return s;
}
vec3 concreteAt(vec2 p, float tone){
  vec2 q = vec2(p.x, -p.y) / 3.0;
  gNt = gNm(tConcGN, q, 0.8); gRough = 0.86;
  return texture2D(tConcG, q).rgb * tone;
}
vec3 lawn(vec2 p, float dry){
  gGr = 1.0;   // (grass grows blades here: 04e3_grass.js)
  vec2 q = vec2(p.x, -p.y) / 2.6;
  vec3 g = texture2D(tGrassG, q).rgb;
  // (V106) a real lawn, not a green carpet: the grass picture twice at different scales and angles (no visible
  // repeat), a little less saturated; lusher and thinner stretches over a few metres; darker clumps of clover and
  // weeds; the stripes a mower leaves, a lot's width each way (the direction changes from lot to lot)
  vec3 g2 = texture2D(tGrassG, vec2(p.x * 0.8 + p.y * 0.6, p.x * 0.6 - p.y * 0.8) / 7.3 + 0.41).rgb;
  g = mix(g, g2, 0.45);
  float lum = dot(g, vec3(0.299, 0.587, 0.114));
  g = mix(vec3(lum), g, 0.82);
  float lush = gNz(p * 0.11 + 5.0) * 0.65 + gNz(p * 0.37) * 0.35;
  g *= mix(vec3(1.06, 1.04, 0.86), vec3(0.88, 0.96, 0.9), lush);
  float clover = smoothstep(0.66, 0.8, gNz(p * 0.9 + 11.0)) * 0.5;
  g = mix(g, g * vec3(0.72, 0.82, 0.7), clover);
  vec2 lot = floor(p / 18.0);
  float ang = gH(lot + 2.1) < 0.5 ? 0.0 : 1.0;
  float stripe = step(0.5, fract((ang < 0.5 ? p.x : p.y) / 1.8 + gH(lot) * 0.7));
  g *= 1.0 + (stripe - 0.5) * 0.09 * (1.0 - dry);
  float patchy = smoothstep(0.45, 0.8, gNz(p * 0.06 + 3.0) * 0.7 + gNz(p * 0.31) * 0.3);
  g = mix(g, g * vec3(1.45, 1.2, 0.72), clamp(patchy * dry, 0.0, 1.0));
  gRough = 0.96; gNt = normalize(vec3((gNz(p * 9.0) - 0.5) * 0.3, (gNz(p * 9.0 + 7.0) - 0.5) * 0.3, 1.0));
  return g;
}
vec3 marking(vec3 c, vec3 paint, vec2 p, float k){
  float wear = smoothstep(0.3, 0.75, gNz(p * 1.9) * 0.55 + gNz(p * 0.23) * 0.45);
  gRough = mix(gRough, 0.6, k);
  return mix(c, paint * (0.9 + 0.1 * gNz(p * 13.0)), k * (1.0 - wear * 0.65));
}
void groundEval(vec2 p){
  float W = NX * P, H = NZ * P;
  // (metres per pixel here: fine joints, dots and specks fade to their average before they'd break up into noise)
  float gpx = length(fwidth(p));
  float fine = 1.0 - smoothstep(0.03, 0.08, gpx), speck = 1.0 - smoothstep(0.08, 0.2, gpx);
  float n1 = gNz(p * 0.13), n2 = gNz(p * 1.9), n3 = gNz(p * 0.021);
  vec2 ln = floor(p / P + 0.5);
  vec2 d = abs(p - ln * P);
  bool inParkX = p.x > PARK.x && p.x < PARK.z, inParkZ = p.y > PARK.y && p.y < PARK.w;
  // the north-south street along x = ln.x * P and the east-west one along z = ln.y * P, where they are there
  vec2 bk = floor(p / P);
  vec4 sx0 = roadsAt(vec2(ln.x, bk.y)), sx1 = roadsAt(vec2(ln.x, bk.y + 1.0));
  vec4 sz0 = roadsAt(vec2(bk.x, ln.y)), sz1 = roadsAt(vec2(bk.x + 1.0, ln.y));
  bool lineX = streetLine(sx0.r, sx0, sx1, p.y, bk.y, d.y, ln.y == bk.y);
  bool lineZ = streetLine(sz0.g, sz0, sz1, p.x, bk.x, d.x, ln.x == bk.x);
  bool rx = lineX && d.x < HR, rz = lineZ && d.y < HR;
  gNt = vec3(0.0, 0.0, 1.0); gRough = 0.9;
  vec2 tuv = vec2(p.x, -p.y);
  if (rx || rz) {
    // ---------------- the street ----------------
    vec2 auv = tuv / 3.5;
    vec3 asph = texture2D(tAsph, auv).rgb;
    gNt = gNm(tAsphN, auv, 0.55);
    float age = smoothstep(0.3, 0.7, n3 * 0.7 + gNz(p * 0.07) * 0.3);
    vec3 c = asph * mix(vec3(0.62, 0.62, 0.64), vec3(1.08, 1.06, 1.02), age);
    // patched repairs
    vec2 pc = floor(p / vec2(11.0, 8.0));
    if (gH(pc + 3.7) < 0.14) { vec2 f = fract(p / vec2(11.0, 8.0)); if (f.x > 0.12 && f.x < 0.78 && f.y > 0.2 && f.y < 0.7) c *= 0.72; }
    // a web of cracks in the older sections (the stretches fade in and out; far off the hairline cracks become a
    // slight darkening rather than speckle; the sum is capped, or a fresh stretch came out brighter than new asphalt)
    float cr = abs(gNz(p * 0.55) - 0.5) + abs(gNz(p * 1.3 + 5.0) - 0.5) * 0.5;
    float crackK = mix(0.9, smoothstep(0.0, 0.022, cr), fine);
    c *= mix(0.55, 1.0, clamp(crackK + (1.0 - age) * 0.6 + smoothstep(0.4, 0.6, gNz(p * 0.04 + 9.0)), 0.0, 1.0));
    float ty = blockType(p);
    bool resi = (ty > 0.5 && ty < 1.5) || (ty > 7.5 && ty < 8.5);
    // Calder Flats: the asphalt is older, patched more often and cracked through
    if (ty > 6.5 && ty < 7.5) { c *= mix(0.8, 1.0, n1); vec2 pc2 = floor(p / vec2(5.0, 4.0)); if (gH(pc2 + 1.3) < 0.18) { vec2 f = fract(p / vec2(5.0, 4.0)); if (f.x > 0.1 && f.x < 0.8 && f.y > 0.15 && f.y < 0.75) c *= 0.7; } c *= mix(0.6, 1.0, mix(0.88, smoothstep(0.0, 0.03, cr), fine)); }
    if (rx && rz) {
      // inside the intersection: worn smooth, dark with oil
      c *= 0.92 - 0.12 * smoothstep(0.5, 0.0, length(d) / HR) * gNz(p * 0.5);
      gAlb = c; return;
    }
    float across = rx ? d.x : d.y;
    float toX = rx ? d.y : d.x;
    bool crossOK = rx ? lineZ : lineX;
    float sa = rx ? (p.x - ln.x * P) : (p.y - ln.y * P);
    float along = rx ? p.y : p.x;
    // wheel tracks and the oily stripe down the middle of each lane
    float lanePos = abs(across - ${LANE.toFixed(1)});
    c *= 1.0 - 0.12 * smoothstep(0.45, 0.0, abs(lanePos - 0.85));
    c *= 1.0 - 0.2 * smoothstep(0.7, 0.0, lanePos) * gNz(vec2(along * 0.35, across * 3.0));
    // concrete gutter along the curb
    if (across > HR - 0.62) {
      vec3 g = concreteAt(p, 0.92) * mix(0.75, 1.0, smoothstep(HR - 0.05, HR - 0.4, across));
      gAlb = g * (0.85 + 0.15 * n2);
      // storm drain grate near the corners
      if (crossOK && toX > HR + 5.0 && toX < HR + 6.2 && across > HR - 0.5) gAlb = vec3(0.05) * (0.6 + 0.4 * mix(0.5, step(0.5, fract(along * 6.0)), fine));
      return;
    }
    vec3 white = vec3(0.82, 0.82, 0.79), yellow = vec3(0.86, 0.62, 0.14);
    if (crossOK && toX < HR + 4.6) {
      // continental crosswalk bars (only at signals; the hills get a stop bar and nothing else)
      if (!resi && toX > HR + 0.6 && toX < HR + 3.6 && across < HR - 0.6) { gAlb = marking(c, white, p, step(0.5, fract(sa / 1.2 + 0.25))); return; }
      if (toX > HR + 3.9 && toX < HR + 4.4 && across > 0.3 && across < HR - 0.65) {
        bool app = rx ? ((p.y < ln.y * P) == (p.x < ln.x * P)) : ((p.x < ln.x * P) == (p.y > ln.y * P));
        if (app) { gAlb = marking(c, white, p, 1.0); return; }
      }
      if (toX < HR + 3.9) { gAlb = c; return; }
    }
    if (!resi) {
      // double yellow down the middle, a solid white line by the parking lane
      if ((across > 0.05 && across < 0.15)) c = marking(c, yellow, p, 1.0);
      if (across > 4.85 && across < 4.98) c = marking(c, white, p, 1.0);
      // manhole covers
      vec2 mh = vec2(mod(along, 37.0) - 18.5, across - ${LANE.toFixed(1)});
      float mr = length(mh);
      if (mr < 0.38) c = mix(vec3(0.07, 0.065, 0.06) * (0.8 + 0.4 * gNz(p * 30.0)), vec3(0.12), step(0.33, mr));
    }
    gAlb = c; return;
  }
  // ---------------- sidewalks & curbs ----------------
  float dx = lineX ? d.x - HR : 1e3, dz = lineZ ? d.y - HR : 1e3;
  float de = min(dx, dz);
  float ty = blockType(p);
  bool inside = p.x > -HR && p.y > -HR && p.x < W + HR && p.y < H + HR && landCell(p);
  if (de < SW && (inside || de < SW)) {
    bool nearX = dx <= dz;
    float toX = nearX ? d.y : d.x;          // distance along the street from the intersection centre
    bool cross = nearX ? lineZ : lineX;
    bool poorS = ty > 6.5 && ty < 7.5 && inside, richS = ty > 7.5 && ty < 8.5 && inside;
    bool resi = ((ty > 0.5 && ty < 1.5) || poorS || richS) && inside;
    if (ty > 8.5 && inDrive(p)) {
      // a gas station's driveway: broom-finished slabs, joints every 2 m, tyre marks
      vec3 c = concreteAt(p, 0.97) * (0.86 + 0.16 * n1);
      vec2 j = abs(fract(p / 2.0 + 0.5) - 0.5) * 2.0;
      c *= 1.0 - 0.26 * (1.0 - smoothstep(0.0, 0.02, min(j.x, j.y))) * fine;
      c *= 1.0 - 0.2 * smoothstep(0.55, 0.85, gNz(vec2(p.x * 0.3, p.y * 1.4)));
      gAlb = c; return;
    }
    if (de < 0.17) {
      // the curb top: painted red near the corners
      vec3 cc = concreteAt(p, 1.12);
      if (cross && toX < HR + 8.0) cc = mix(cc, vec3(0.62, 0.11, 0.08), 0.85 - 0.25 * gNz(p * 3.0));
      gAlb = cc * (0.94 + 0.06 * n2); gAOv = 1.0; return;
    }
    if (resi && de < 1.75) {
      if (poorS) { vec3 dirt = vec3(0.5, 0.42, 0.32) * (0.85 + 0.25 * n2); gAlb = mix(lawn(p, 2.4), dirt, smoothstep(0.35, 0.7, gNz(p * 0.4 + 2.0))); gAlb *= 1.0 - 0.6 * step(0.993, gH(floor(p * 2.5))) * speck; return; }
      gAlb = lawn(p, richS ? 0.2 : 0.9) * mix(0.9, 1.0, n2); return;
    }
    vec3 c = concreteAt(p, 1.02) * (0.88 + 0.16 * n1);
    if (poorS) {
      // cracked slabs, weeds in the joints, litter
      float crk = abs(gNz(p * 0.9) - 0.5) + abs(gNz(p * 2.3 + 3.0) - 0.5) * 0.5;
      c *= mix(0.62, 1.0, smoothstep(0.0, 0.03, crk)) * (0.86 + 0.1 * n1);
      vec2 j2 = abs(fract(p / 1.5 + 0.5) - 0.5) * 1.5;
      if (min(j2.x, j2.y) < 0.06 && gNz(p * 3.1) > 0.55) c = mix(c, vec3(0.22, 0.3, 0.12), 0.7);
      float lt = gH(floor(p * 3.0));
      if (lt > 0.994 && speck > 0.0) c = mix(c, mix(vec3(0.85, 0.83, 0.78), vec3(0.6, 0.15, 0.12), step(0.997, lt)), speck);
    }
    // scored joints every 1.5 m, and a darker strip where people walk
    vec2 j = abs(fract(p / 1.5 + 0.5) - 0.5) * 1.5;
    c *= 1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.02, min(j.x, j.y))) * fine;
    c *= 1.0 - 0.05 * smoothstep(1.0, 0.0, abs(de - SW * 0.55));
    // gum spots and stains
    c *= 1.0 - 0.25 * step(0.985, gH(floor(p * 3.0))) * speck;
    // yellow tactile pads where the crosswalks meet the curb
    if (cross && !resi && de < 1.0 && toX > HR + 0.9 && toX < HR + 3.3) {
      vec2 dots = abs(fract(p / 0.06) - 0.5);
      c = vec3(0.78, 0.6, 0.12) * (0.82 + 0.18 * mix(0.25, step(length(dots), 0.28), 1.0 - smoothstep(0.012, 0.03, gpx)));
      gRough = 0.6;
    }
    gAlb = c; return;
  }
  // ---------------- beyond the street grid ----------------
  // (south of the old city's shore street: the beach and the promenade west of the jetty)
  if (p.y > ${(SEA_Z + HR + SW).toFixed(1)}) {
    if (p.x < ${JX0.toFixed(1)}) {
      if (p.y > ${BEACH_Z0.toFixed(1)}) {
        // the beach: sand, rippled by the wind, darker and glossy where the sea wets it
        // (V101: the colour of real dry sand, warm buff, not near-white; grains up close, scuffs and footprints where
        // people walk, wind ripples that wander, and a line of dried weed and shells at the high-water mark)
        float wet = smoothstep(${(SHORE_Z - 12).toFixed(1)}, ${(SHORE_Z - 0.5).toFixed(1)}, p.y);
        vec3 sand = sandAt(p, n1, n2, fine, speck);
        float rip = sin(dot(p, vec2(0.55, 2.3)) + gNz(p * 0.35) * 7.0) * 0.5 + 0.5;
        float ripK = (1.0 - wet) * (0.6 + 0.4 * gNz(p * 0.05));
        sand *= 1.0 + 0.07 * (rip - 0.5) * ripK;
        float gx = gNz(p * 9.0) - 0.5, gy = gNz(p * 9.0 + 7.3) - 0.5;
        gNt = normalize(vec3(gx * 0.3 * fine, (rip - 0.5) * 0.3 * ripK + gy * 0.3 * fine, 1.0));
        float wrk = ${(SHORE_Z - 15).toFixed(1)} + sin(p.x * 0.031) * 2.2 + sin(p.x * 0.11) * 0.7;
        float wrack = smoothstep(1.6, 0.2, abs(p.y - wrk)) * smoothstep(0.64, 0.8, gNz(p * 2.6)) * speck;
        sand = mix(sand, vec3(0.2, 0.18, 0.11), wrack * 0.75);
        sand = mix(sand, vec3(0.36, 0.3, 0.22), wet * 0.8);
        gRough = mix(0.98, 0.35, wet);
        float fl = ${SHORE_Z.toFixed(1)} - 0.8 + sin(uTimeG * 0.7 + p.x * 0.045) * 0.9;
        sand = mix(sand, vec3(0.95), smoothstep(1.4, 0.0, abs(p.y - fl)) * 0.6);
        gAlb = sand; return;
      }
      // the oceanfront: a walk, a strip of lawn with the palms, the bike path, then sand
      float bz = p.y - ${(SEA_Z + HR + SW).toFixed(1)};
      if (bz < 3.5) {
        vec3 c = concreteAt(p, 1.1) * vec3(1.03, 1.0, 0.95);
        vec2 j = abs(fract(p / 1.5 + 0.5) - 0.5) * 1.5;
        c *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.02, min(j.x, j.y))) * fine;
        gAlb = c; return;
      }
      if (bz < 9.5) { gAlb = lawn(p, 1.2); return; }
      if (bz < 13.5) {
        vec2 auv = tuv / 3.5;
        vec3 c = texture2D(tAsph, auv).rgb * 0.8; gNt = gNm(tAsphN, auv, 0.5);
        float cy = abs(bz - 11.5);
        if (cy < 0.06 && fract(p.x / 6.0) < 0.5) c = marking(c, vec3(0.86, 0.62, 0.14), p, 1.0);
        if (abs(bz - 9.75) < 0.06 || abs(bz - 13.25) < 0.06) c = marking(c, vec3(0.82), p, 1.0);
        gAlb = c; return;
      }
      vec3 sand = sandAt(p, n1, n2, fine, speck);
      sand *= 0.97 + 0.06 * (sin(dot(p, vec2(0.55, 2.3)) + gNz(p * 0.35) * 7.0) * 0.5 + 0.5);
      gNt = normalize(vec3((gNz(p * 9.0) - 0.5) * 0.3 * fine, (gNz(p * 9.0 + 7.3) - 0.5) * 0.3 * fine, 1.0));
      gRough = 0.98; gAlb = sand; return;
    }
  }
  // (the quays: off the land, south of the old shore and east of the grid)
  if (!inside && (p.y > ${(SEA_Z + HR + SW).toFixed(1)} || p.x > W + HR + SW)) {
    // the docks: big concrete slabs, oil, yellow safety lines
    vec3 c = concreteAt(p, 0.95) * (0.85 + 0.2 * n1);
    vec2 j = abs(fract(p / 6.0 + 0.5) - 0.5) * 6.0; if (min(j.x, j.y) < 0.05) c *= 0.8;
    c *= 1.0 - 0.3 * smoothstep(0.6, 0.85, gNz(p * 0.15)) * gNz(p * 0.8);
    float ex = ${QUAY_E.toFixed(1)} - p.x, ez = ${QUAY_S.toFixed(1)} - p.y;
    if ((ex > 1.6 && ex < 2.0) || (ez > 1.6 && ez < 2.0 && p.x > ${JX1.toFixed(1)})) c = vec3(0.86, 0.66, 0.16);
    gAlb = c; return;
  }
  if (p.x > ${EST.x0.toFixed(1)} && p.x < ${EST.x1.toFixed(1)} && p.y > ${EST.z0.toFixed(1)} && p.y < ${EST.z1.toFixed(1)}) { gAlb = lawn(p, 0.15) * vec3(0.95, 1.05, 0.95); return; }
  if (p.x < -HR - SW || p.y < -HR - SW) {
    // the green verges along the city edge: dry, patchy grass
    gAlb = lawn(p, 1.6) * (0.85 + 0.2 * n1); return;
  }
  if (inParkX && inParkZ) {
    vec2 q = p - vec2(${PARK.cx.toFixed(1)}, ${PARK.cz.toFixed(1)});
    float r = length(q);
    float pd = length(p - POND.xy);
    if (pd < POND.z + 2.0) { gAlb = mix(vec3(0.42, 0.37, 0.27), vec3(0.18, 0.2, 0.15), smoothstep(POND.z + 2.0, POND.z - 2.0, pd)); gRough = 0.8; return; }
    if (abs(q.x) < 2.0 || abs(q.y) < 2.0 || abs(r - 58.0) < 2.0) {
      // decomposed-granite paths
      gAlb = vec3(0.74, 0.64, 0.48) * (0.88 + 0.14 * n2 + 0.06 * gNz(p * 7.0)); gRough = 0.95; return;
    }
    vec3 g = lawn(p, 0.5);
    g *= 0.96 + 0.06 * step(0.5, fract((p.x + p.y) / 7.0));
    gAlb = g; return;
  }
  // (V66: Mirador Park, a fountain plaza in pale pavers, paths across and round it, lawn)
  if (p.x > MPARK.x && p.x < MPARK.z && p.y > MPARK.y && p.y < MPARK.w) {
    vec2 q = p - MPC; float r = length(q);
    if (r < 20.0) {
      vec2 j = abs(fract(q / 2.4 + 0.5) - 0.5) * 2.4;
      vec3 c = vec3(0.8, 0.76, 0.68) * (0.9 + 0.1 * n2); if (min(j.x, j.y) < 0.04) c *= 0.82;
      if (abs(r - 19.4) < 0.6) c = vec3(0.56, 0.54, 0.5);
      gAlb = c; gRough = 0.8; return;
    }
    if (abs(q.x) < 2.0 || abs(q.y) < 2.0 || abs(r - 48.0) < 2.0) { gAlb = vec3(0.74, 0.64, 0.48) * (0.88 + 0.14 * n2 + 0.06 * gNz(p * 7.0)); gRough = 0.95; return; }
    vec3 g = lawn(p, 0.5);
    g *= 0.96 + 0.06 * step(0.5, fract((p.x - p.y) / 7.0));
    gAlb = g; return;
  }
  if (ty < 0.5) {
    // Old Quarter lots: tired asphalt with parking stalls
    vec2 auv = tuv / 5.0;
    vec3 c = texture2D(tAsph, auv).rgb * 0.62 * (0.85 + 0.25 * n1);
    gNt = gNm(tAsphN, auv, 0.8);
    float st = abs(fract(p.x / 2.7) - 0.5) * 2.7;
    if (st < 0.06 && fract(p.y / 12.0) < 0.42) c = marking(c, vec3(0.8), p, 1.0);
    gAlb = c; return;
  }
  if (ty < 1.5) { gAlb = lawn(p, 1.0); return; }
  if (ty < 3.5) {
    // industrial yards: cracked concrete, oil
    vec3 c = concreteAt(p, 0.82) * (0.78 + 0.3 * n1);
    vec2 j = abs(fract(p / 4.0 + 0.5) - 0.5) * 4.0; if (min(j.x, j.y) < 0.03) c *= 0.75;
    c *= 1.0 - 0.35 * smoothstep(0.55, 0.85, gNz(p * 0.2)) * gNz(p * 1.1);
    gAlb = c; return;
  }
  if (ty < 4.5) {
    // beach blocks: terracotta tile courtyards
    vec2 g = floor(p / 0.6); float ch = mix(0.5, gH(g), 1.0 - smoothstep(0.1, 0.3, gpx));
    vec3 c = mix(vec3(0.62, 0.36, 0.24), vec3(0.72, 0.45, 0.3), ch) * (0.92 + 0.12 * n2);
    vec2 j = abs(fract(p / 0.6 + 0.5) - 0.5) * 0.6; c = mix(c, vec3(0.7, 0.66, 0.58), mix(0.08, 1.0 - smoothstep(0.0, 0.025, min(j.x, j.y)), fine));
    gRough = 0.8; gAlb = c; return;
  }
  if (ty < 5.5) {
    vec3 c = concreteAt(p, 0.92) * (0.86 + 0.18 * n1);
    if (fract(p.x / 24.0) < 0.012) c = vec3(0.82, 0.64, 0.2);
    gAlb = c; return;
  }
  if (ty > 6.5 && ty < 7.5) {
    // Calder Flats yards: dry patchy grass going to dirt, litter
    vec3 dirt = vec3(0.52, 0.44, 0.33) * (0.85 + 0.25 * n2);
    vec3 c = mix(lawn(p, 2.6), dirt, smoothstep(0.3, 0.75, gNz(p * 0.18 + 5.0) * 0.7 + gNz(p * 0.9) * 0.3));
    float lt = gH(floor(p * 2.0));
    if (lt > 0.995 && speck > 0.0) c = mix(c, mix(vec3(0.82, 0.8, 0.76), vec3(0.15, 0.25, 0.55), step(0.9975, lt)), speck);
    gAlb = c; return;
  }
  if (ty > 11.5) {
    // the bowling alley's lot: asphalt, two rows of stalls down the west side and a row along the front, the walk
    // along the building, the drop-off under the canopy hatched in yellow, a planted strip along the street
    vec2 auv = tuv / 5.0;
    vec3 c = texture2D(tAsph, auv).rgb * 0.62 * (0.88 + 0.2 * n1);
    gNt = gNm(tAsphN, auv, 0.75);
    vec2 q = p - uBWL;
    ${(() => { const S = BW, key = Object.keys(BOWL_SITES)[0].split(',').map(Number), x0 = key[0] * P + HR + SW, z0 = key[1] * P + HR + SW, L = S.lot; const f = v => v.toFixed(2);
      return `
    bool bldg = q.x > ${f(S.b.x0 - x0)} && q.y < ${f(S.b.z1 - z0)};
    bool walkW = q.x > ${f(L.walkW[0] - x0)} && q.x < ${f(S.b.x0 - x0)} && q.y < ${f(S.b.z1 - z0)};
    bool walkS = q.y > ${f(S.b.z1 - z0)} && q.y < ${f(L.fA[0] - z0)} && q.x > ${f(L.walkW[0] - x0)};
    bool canopy = q.x > ${f(S.canopy.x0 - 1.2 - x0)} && q.x < ${f(S.canopy.x1 + 1.2 - x0)} && q.y > ${f(S.b.z1 - z0)} && q.y < ${f(L.fA[1] - z0)};
    bool strip = q.y > ${f(L.aisleS[1] - z0)} || q.y < 1.6 || q.x > ${f(S.b.x1 - x0)};
    if (bldg || walkW || walkS || (q.y < ${f(S.b.z0 - z0)} && q.x > ${f(L.walkW[0] - x0)})) { gAlb = concreteAt(p, 1.0) * (0.86 + 0.16 * n1); gRough = 0.78; return; }
    if (strip && !(q.x < ${f(L.aisleW[1] - x0)} && q.y > ${f(L.aisleS[0] - z0)} && q.y < ${f(L.aisleS[1] - z0)})) { gAlb = q.y > ${f(L.aisleS[1] - z0)} ? lawn(p, 0.6) : concreteAt(p, 1.0) * (0.86 + 0.16 * n1); return; }
    // the stalls' lines
    float stz = abs(fract((q.y - ${f(L.rowZ[0] - 1.35 - z0)}) / ${f(L.stall)} + 0.5) - 0.5) * ${f(L.stall)};
    bool rowA = q.x > ${f(L.wA[0] - x0)} && q.x < ${f(L.wA[1] - x0)}, rowB = q.x > ${f(L.wB[0] - x0)} && q.x < ${f(L.wB[1] - x0)};
    bool inRows = q.y > ${f(L.rowZ[0] - 1.42 - z0)} && q.y < ${f(L.rowZ[1] + 1.42 - z0)};
    if ((rowA || rowB) && inRows && stz < 0.06) c = marking(c, vec3(0.86), p, 1.0);
    if ((abs(q.x - ${f(L.wA[1] - x0)}) < 0.06 || abs(q.x - ${f(L.wB[0] - x0)}) < 0.06) && inRows) c = marking(c, vec3(0.86), p, 0.9);
    bool rowF = q.y > ${f(L.fA[0] - z0)} && q.y < ${f(L.fA[1] - z0)} && q.x > ${f(589.45 - x0)};
    float stx = abs(fract((q.x - ${f(589.45 - x0)}) / ${f(L.stall)} + 0.5) - 0.5) * ${f(L.stall)};
    if (rowF && !canopy && stx < 0.06) c = marking(c, vec3(0.86), p, 1.0);
    // (the drop-off under the canopy: no parking, yellow hatching)
    if (canopy && q.y > ${f(L.fA[0] - z0)}) { float hz = fract((q.x + q.y) / 1.2); if (hz < 0.18) c = marking(c, vec3(0.9, 0.74, 0.18), p, 1.0); }
    gAlb = c; gRough = 0.8; return;`; })()}
  }
  if (ty > 10.5) {
    // the supermarket's lot: fresh asphalt, two rows of stalls with an aisle between, the concrete apron along the
    // front of the store, the fire lane's yellow hatching before the doors
    vec2 auv = tuv / 5.0;
    vec3 c = texture2D(tAsph, auv).rgb * 0.64 * (0.88 + 0.2 * n1);
    gNt = gNm(tAsphN, auv, 0.75);
    vec2 q = p - uMK;
    float apron = ${(MK.rowA - 2.55).toFixed(2)};
    if (q.y < apron) { gAlb = concreteAt(p, 1.0) * (0.86 + 0.16 * n1); gRough = 0.75; return; }
    float st = abs(fract((q.x - 1.25) / ${MK.stall.toFixed(2)} + 0.5) - 0.5) * ${MK.stall.toFixed(2)};
    float ra = q.y - apron, rb = ${(MK.rowB + 2.55).toFixed(2)} - q.y;
    float dx = abs(q.x - ${((MK.vx0 + MK.vx1) / 2).toFixed(2)});
    bool rowA = ra > 0.0 && ra < 5.0 && dx > 5.2 + 1.35, rowB = rb > 0.0 && rb < 5.0;
    if ((rowA || rowB) && st < 0.06 && q.x > 1.0 && q.x < 57.0) c = marking(c, vec3(0.86), p, 1.0);
    // (the fire lane: yellow stripes on the diagonal in front of the doors)
    if (ra > 0.0 && ra < 5.0 && dx < 5.2) { float hz = fract((q.x + q.y) / 1.2); if (hz < 0.18) c = marking(c, vec3(0.9, 0.74, 0.18), p, 1.0); }
    gAlb = c; gRough = 0.8; return;
  }
  if (ty > 9.5) {
    // the drive-thru's lot: newer asphalt, the stalls' lines, the lane darker down its tyre tracks
    vec2 auv = tuv / 5.0;
    vec3 c = texture2D(tAsph, auv).rgb * 0.66 * (0.88 + 0.2 * n1);
    gNt = gNm(tAsphN, auv, 0.75);
    vec2 q = p - uDT;
    float r1 = q.y - ${(DTH.laneZ + DTH.hw + 0.35 + DTH.depth).toFixed(2)};
    float st = abs(fract((q.x - 1.85) / ${DTH.stall.toFixed(2)} + 0.5) - 0.5) * ${DTH.stall.toFixed(2)};
    bool row = ((r1 > 0.3 && r1 < 5.1) || (r1 > 11.1 && r1 < 15.9)) && q.x > 1.7 && q.x < 56.3;
    if (row && st < 0.06) c = marking(c, vec3(0.86), p, 1.0);
    float dl = abs(q.y - ${DTH.laneZ.toFixed(1)});
    if (dl < ${DTH.hw.toFixed(2)}) c *= 0.93 - 0.08 * smoothstep(0.55, 0.1, abs(dl - 0.85));
    gAlb = c; gRough = 0.8; return;
  }
  if (ty > 8.5) {
    // a gas station's forecourt: pale concrete in 4 m slabs, oil and tyre stains, darker along the lanes
    vec3 c = concreteAt(p, 1.04) * (0.86 + 0.16 * n1);
    vec2 j = abs(fract(p / 4.0 + 0.5) - 0.5) * 4.0;
    c *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.025, min(j.x, j.y))) * fine;
    c *= 1.0 - 0.3 * smoothstep(0.55, 0.85, gNz(p * 0.3)) * gNz(p * 1.7);
    c *= 1.0 - 0.14 * smoothstep(0.62, 0.9, gNz(vec2(p.x * 0.08, p.y * 0.9) + 4.0));
    gAlb = c; return;
  }
  if (ty > 7.5) { gAlb = lawn(p, 0.15) * vec3(0.94, 1.06, 0.94); return; }
  // downtown plazas: big light granite pavers
  vec2 g = floor(p / 1.2); float ch = mix(0.5, gH(g), 1.0 - smoothstep(0.2, 0.5, gpx));
  vec3 c = mix(vec3(0.62, 0.6, 0.58), vec3(0.7, 0.68, 0.64), ch) * (0.94 + 0.08 * n2);
  vec2 j = abs(fract(p / 1.2 + 0.5) - 0.5) * 1.2; c *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.02, min(j.x, j.y))) * fine;
  gRough = 0.55; gAlb = c;
}`;
function makeGroundMaterial() {
  // (each block's ground in r; whether it's land in g)
  const data = new Uint8Array(NX * NZ * 4);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const t = City.blockGround[j * NX + i];
    data[(j * NX + i) * 4] = t * 20; data[(j * NX + i) * 4 + 1] = LAND[j * NX + i] * 255; data[(j * NX + i) * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, NX, NZ, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.needsUpdate = true;
  // the streets: the same bytes onRoad reads (02_city.js ROADS)
  const roads = new THREE.DataTexture(ROADS, NX + 1, NZ + 1, THREE.RGBAFormat);
  roads.magFilter = roads.minFilter = THREE.NearestFilter; roads.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  World.groundUniforms = {
    uBlocks: { value: tex }, uRoads: { value: roads }, uTimeG: Atmos.U.uTime, uLampOnG: World.lampOnU,
    tAsph: { value: Tex.asphalt_c }, tAsphN: { value: Tex.asphalt_n }, tConcG: { value: Tex.concrete_c }, tConcGN: { value: Tex.concrete_n }, tGrassG: { value: Tex.grass_c },
    tAO: World.aoU.tAO, uAORect: World.aoU.uAORect, tLampMap: World.lampU.tLampMap, uLampRect: World.lampU.uLampRect,
    // the driveways (x0, z0, x1, z1)
    uDrv: { value: (() => { const a = []; for (const d of City.drives) a.push(new THREE.Vector4(d.x0, d.z0, d.x1, d.z1)); while (a.length < DRV_N()) a.push(new THREE.Vector4(1e6, 1e6, 1e6, 1e6)); return a.slice(0, DRV_N()); })() },
    // the drive-thru's block (its inside corner), for its markings
    uDT: { value: City.driveThrus[0] ? new THREE.Vector2(City.driveThrus[0].x0, City.driveThrus[0].z0) : new THREE.Vector2(1e6, 1e6) },
    uMK: { value: City.markets[0] ? new THREE.Vector2(City.markets[0].x0, City.markets[0].z0) : new THREE.Vector2(1e6, 1e6) },
    uBWL: { value: typeof BW !== 'undefined' && BW.blk ? new THREE.Vector2(BW.blk.x0, BW.blk.z0) : new THREE.Vector2(1e6, 1e6) },
  };
  mat.onBeforeCompile = (sh) => {
    Atmos.inject(sh, mat);
    Object.assign(sh.uniforms, World.groundUniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GROUND_GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\ngAOv = 1.0; groundEval(vGW.xz);\nfloat aoT = texture2D(tAO, (vGW.xz - uAORect.xy) * uAORect.zw).r;\ngAOv *= aoT;\ndiffuseColor.rgb = gAlb;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(gNt.x, gNt.z, -gNt.y, 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gAlb * texture2D(tLampMap, (vGW.xz - uLampRect.xy) * uLampRect.zw).rgb * uLampOnG * 1.5;')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= gAOv; reflectedLight.indirectSpecular *= gAOv; reflectedLight.directDiffuse *= mix(1.0, gAOv, 0.5);');
  };
  mat.customProgramCacheKey = () => 'ground-5';
  return mat;
}
// the raised parts of the ground (everything that isn't street) and the curb faces round them
function raisedAreas() {
  const A = City.blocks.map(b => [b.x0, b.x1, b.z0, b.z1, b.d === 'G']);
  // (the north verge; the west verge down to the old shore; the east quay's apron; the promenade; the old port quay,
  // which ends at the bay's east side once there's land beyond it (V65); the jetty)
  A.push([-500, QUAY_E, -500, -HR], [-500, -HR, -HR, SEA_Z + HR], [W + HR, QUAY_E, -HR, QUAY_S2], [-500, JX0, SEA_Z + HR, BEACH_Z0], [JX0, QUAY_SR, SEA_Z + HR, QUAY_S], [JX0, JX1, QUAY_S, JETTY_END]);
  return A;
}
function buildGround() {
  const gmat = World.groundMat = makeGroundMaterial();
  const top = new GeoBuilder(), white = C(0xffffff);
  const add = (gb) => { const m = new THREE.Mesh(gb.build(), gmat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m; };
  // street level
  const road = new GeoBuilder();
  // (with holes where the ground dips below the street: the park's pond bowl and the swimming pools)
  const holes = City.pools.map(p => [p.x0, p.x1, p.z0, p.z1]).concat(City.blocks.filter(b => b.d === 'G').map(b => [b.x0, b.x1, b.z0, b.z1]));
  for (const [a0, a1, b0, b1] of cutRects([-500, JX0, -500, BEACH_Z0], holes)) road.quad([a0, 0, b0], [a0, 0, b1], [a1, 0, b1], [a1, 0, b0], white);
  road.quad([JX0, 0, -500], [JX0, 0, QUAY_S], [QUAY_E, 0, QUAY_S], [QUAY_E, 0, -500], white);
  // (V65: and the land east of the bay, down to the south coast's quay)
  if (QUAY_S2 > QUAY_S) road.quad([BAY_QX, 0, QUAY_S], [BAY_QX, 0, QUAY_S2], [QUAY_E, 0, QUAY_S2], [QUAY_E, 0, QUAY_S], white);
  add(road);
  // the beach slope
  const beach = new GeoBuilder();
  const rows = []; for (let z = BEACH_Z0; z <= BEACH_Z1; z += 5) rows.push(z);
  for (let z = BEACH_Z1 + 10; z <= BEACH_Z1 + SEA_SHELF; z += 10) rows.push(z);
  rows.push(BEACH_Z1 + 600);
  for (let i = 0; i < rows.length - 1; i++) {
    const za = rows[i], zb = rows[i + 1], ya = groundBase(0, za + 0.01), yb = groundBase(0, Math.min(zb, BEACH_Z1 + 600) - 0.01);
    beach.quad([-500, ya, za], [-500, yb, zb], [JX0, yb, zb], [JX0, ya, za], white);
  }
  add(beach);
  // raised: blocks, verges, promenade, quays (the park follows its ground, pond bowl included)
  for (const [x0, x1, z0, z1, park] of raisedAreas()) {
    if (park) {
      const s = 2;
      for (let x = x0; x < x1 - 1e-3; x += s) for (let z = z0; z < z1 - 1e-3; z += s) {
        const xa = x, xb = Math.min(x1, x + s), za = z, zb = Math.min(z1, z + s);
        top.quad([xa, groundHeight(xa, za), za], [xa, groundHeight(xa, zb), zb], [xb, groundHeight(xb, zb), zb], [xb, groundHeight(xb, za), za], white);
      }
    } else {
      const ramps = stationRamps().filter(r => r[1] > x0 && r[0] < x1 && r[3] > z0 && r[2] < z1);
      for (const r of groundAroundPools(x0, x1, z0, z1)) for (const [a0, a1, b0, b1] of cutRects(r, ramps)) top.quad([a0, CURB, b0], [a0, CURB, b1], [a1, CURB, b1], [a1, CURB, b0], white);
    }
  }
  // a driveway: a short slope from the gutter up to the sidewalk
  for (const d of City.drives) {
    const xc = d.side < 0 ? d.x0 : d.x1, xi = d.side < 0 ? d.x0 + STN.ramp : d.x1 - STN.ramp;
    top.quadOut([xc, 0, d.z0], [xc, 0, d.z1], [xi, CURB, d.z1], [xi, CURB, d.z0], white, [0, 1, 0]);
  }
  add(top);
  // curb faces, red near the corners
  const curb = new GeoBuilder(), grey = C(0xcfcbc2), red = C(0xa8261c);
  const face = (ax, az, bx, bz, nx, nz, redEnds) => {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len;
    const segs = redEnds ? [[0, 8, red], [8, len - 8, grey], [len - 8, len, red]] : [[0, len, grey]];
    for (const [s0, s1, col] of segs) {
      if (s1 <= s0) continue;
      const A = [ax + tx * s0, 0, az + tz * s0], B = [ax + tx * s1, 0, az + tz * s1];
      curb.quadOut(A, B, [B[0], CURB, B[2]], [A[0], CURB, A[2]], col, [nx, 0, nz]);
    }
  };
  for (const b of City.blocks) {
    face(b.x0, b.z0, b.x1, b.z0, 0, -1, true); face(b.x0, b.z1, b.x1, b.z1, 0, 1, true);
    // (the east and west sides stop for the driveways, with the ramps' ends closed off)
    const ds = City.drives.filter(d => d.bi === b.bi && d.bj === b.bj);
    for (const sd of [-1, 1]) {
      const x = sd < 0 ? b.x0 : b.x1, cuts = ds.filter(d => d.side === sd).sort((p, q) => p.z0 - q.z0);
      let z = b.z0;
      for (const d of cuts) { if (d.z0 > z) face(x, z, x, d.z0, sd, 0, true); z = d.z1; }
      if (z < b.z1) face(x, z, x, b.z1, sd, 0, true);
      for (const dr of cuts) {
        const xc = dr.side < 0 ? dr.x0 : dr.x1, xi = dr.side < 0 ? dr.x0 + STN.ramp : dr.x1 - STN.ramp;
        curb.triOut([xc, 0, dr.z0], [xc, CURB, dr.z0], [xi, CURB, dr.z0], grey, [0, 0, 1]);
        curb.triOut([xc, 0, dr.z1], [xc, CURB, dr.z1], [xi, CURB, dr.z1], grey, [0, 0, -1]);
      }
    }
  }
  // (the grid's outer curbs: the old shore's along the old city and V28, the west edge down to it; V65: the bay's east
  // shore and the south coast)
  face(-HR, -HR, W + HR, -HR, 0, 1, false); face(-HR, SEA_Z + HR, QUAY_SR, SEA_Z + HR, 0, -1, false);
  face(-HR, -HR, -HR, SEA_Z + HR, 1, 0, false); face(W + HR, -HR, W + HR, H + HR, -1, 0, false);
  if (BAY_EAST) { face(BAY_X - HR, SEA_Z + HR, BAY_X - HR, H + HR, 1, 0, false); face(BAY_X - HR, H + HR, W + HR, H + HR, 0, -1, false); }
  face(-500, BEACH_Z0, JX0, BEACH_Z0, 0, 1, false);
  const cm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const cmesh = new THREE.Mesh(curb.build(), cm); cmesh.receiveShadow = true; scene.add(cmesh);
  // the sea and the pond
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000, 1, 1), Mats.water);
  sea.rotation.x = -Math.PI / 2; sea.position.set(W / 2, WATER_Y, H / 2);
  sea.receiveShadow = true;
  scene.add(sea);
  World.sea = sea;
  const pond = new THREE.Mesh(new THREE.CircleGeometry(POND.r + 0.6, 48), Mats.pondWater);
  pond.rotation.x = -Math.PI / 2; pond.position.set(POND.x, -0.12, POND.z);
  scene.add(pond);
}

// a rectangle [x0, x1, z0, z1] with other rectangles cut out of it, as the rectangles that are left
function cutRects(R, holes) {
  let parts = [R];
  for (const [h0, h1, k0, k1] of holes) {
    if (h1 <= R[0] || h0 >= R[1] || k1 <= R[2] || k0 >= R[3]) continue;
    const next = [];
    for (const [a0, a1, b0, b1] of parts) {
      if (h1 <= a0 || h0 >= a1 || k1 <= b0 || k0 >= b1) { next.push([a0, a1, b0, b1]); continue; }
      const cx0 = Math.max(a0, h0), cx1 = Math.min(a1, h1), cz0 = Math.max(b0, k0), cz1 = Math.min(b1, k1);
      if (b0 < cz0) next.push([a0, a1, b0, cz0]);
      if (cz1 < b1) next.push([a0, a1, cz1, b1]);
      if (a0 < cx0) next.push([a0, cx0, cz0, cz1]);
      if (cx1 < a1) next.push([cx1, a1, cz0, cz1]);
    }
    parts = next;
  }
  return parts;
}
// a stretch of raised ground with the swimming pools cut out of it (so the basins and the water show)
function groundAroundPools(x0, x1, z0, z1) {
  // (and under the bowling alley, whose own floors are drawn: none of the ground's flat to fight with them)
  const H = City.pools.map(p => [p.x0, p.x1, p.z0, p.z1]);
  if (typeof BW !== 'undefined' && BW.lanes.length) H.push([BW.b.x0 + 0.02, BW.b.x1 - 0.02, BW.b.z0 + 0.02, BW.b.z1 - 0.02]);
  return cutRects([x0, x1, z0, z1], H);
}
// the slopes of the gas stations' driveways, as rectangles cut out of the flat sidewalk
function stationRamps() {
  const out = [];
  for (const d of City.drives) out.push(d.side < 0 ? [d.x0, d.x0 + STN.ramp, d.z0, d.z1] : [d.x1 - STN.ramp, d.x1, d.z0, d.z1]);
  return out;
}

// ---------- the static world ----------
// (the parts are timed into the boot's stages, and the browser gets the main thread back between them: Boot.step)
async function buildWorld() {
  makeTextures(); await Boot.step('bw.makeTextures');
  makeMaterials(); await Boot.step('bw.makeMaterials');
  World.lampOnU = { value: 0 };
  LampMap.init(); await Boot.step('bw.LampMap.init');
  AOMap.init(); await Boot.step('bw.AOMap.init');
  buildGround(); await Boot.step('bw.buildGround');
  makeSignAtlas(); makeAdAtlas(); makePadTexture(); makeGraffitiAtlas(); await Boot.step('bw.atlases');
  Facade.init(); await Boot.step('bw.Facade.init');
  await buildBuildings(); await Boot.step('bw.buildBuildings');
  StationsGfx.init(); await Boot.step('bw.StationsGfx.init');
  DriveGfx.init(); await Boot.step('bw.DriveGfx.init');
  Money.build(); await Boot.step('bw.Money.build');
  MetroGfx.init(); await Boot.step('bw.MetroGfx.init');
  GarageGfx.init(); await Boot.step('bw.GarageGfx.init');
  DealerGfx.init(); await Boot.step('bw.DealerGfx.init');
  MarketGfx.init(); await Boot.step('bw.MarketGfx.init');
  CinemaArt.init(); await Boot.step('bw.CinemaArt.init');
  await BowlArt.init(); await Boot.step('bw.BowlArt.init');
  HotelArt.init(); await Boot.step('bw.HotelArt.init');
  PierArt.init(); await Boot.step('bw.PierArt.init');
  MarinaArt.init(); await Boot.step('bw.MarinaArt.init');
  Tow.initGfx(); await Boot.step('bw.Tow.initGfx');
  // (now the shop windows and lobbies are known, their light goes into the lamp map)
  LampMap.draw(); await Boot.step('bw.LampMap.draw');
  // (V134: the gulls and the pigeons)
  if (typeof Birds !== 'undefined') Birds.init();
  if (typeof LightCones !== 'undefined') LightCones.init();
  if (typeof Litter !== 'undefined') Litter.init();
  if (typeof SkyLife !== 'undefined') SkyLife.init();
  Hoods.init(); await Boot.step('bw.Hoods.init');
  Street.init(); await Boot.step('bw.Street.init');
  Backdrop.init(); await Boot.step('bw.Backdrop.init');
  Estate.init(); await Boot.step('bw.Estate.init');
  Mansion.init(); await Boot.step('bw.Mansion.init');
  Interiors.init(); await Boot.step('bw.Interiors.init');
  PoliceHQ.init(); await Boot.step('bw.PoliceHQ.init');
  FortArroyo.init(); await Boot.step('bw.FortArroyo.init');
  Resort.init(); await Boot.step('bw.Resort.init');
  Stadium.init(); await Boot.step('bw.Stadium.init');
  Match.init(); await Boot.step('bw.Match.init');
  Flora.init(); await Boot.step('bw.Flora.init');
  Grass.init(); await Boot.step('bw.Grass.init');
  // night-time switches
  World.onTimeOfDay = (n, lampOn) => {
    World.lampOnU.value = lampOn;
    const lo = lampOn;
    Mats.lampHead.color.setRGB(0.3 + lo * 2.4, 0.3 + lo * 2.4, 0.3 + lo * 2.4);
    if (World.facadeLit) World.facadeLit();
    if (World.adsMat) World.adsMat.emissiveIntensity = lo * 0.55;
    Mats.poolWater.emissiveIntensity = lo * 0.9;
    if (Backdrop.onNight) Backdrop.onNight(n, lo);
  };
}

function setInst(mesh, i, x, y, z, ry, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  _e.set(rx, ry, rz); _q.setFromEuler(_e);
  _m4.compose(_v3.set(x, y, z), _q, _s3.set(sx, sy, sz));
  mesh.setMatrixAt(i, _m4);
}

function updateWorldFx(t) {
  Atmos.U.uTime.value = t;
  const blink = (t % 1.6) < 0.35;
  Mats.beacon.color.setRGB(blink ? 1.8 : 0.25, blink ? 0.05 : 0.02, blink ? 0.05 : 0.02);
  if (Time.night < 0.2) Mats.beacon.color.setRGB(0.35, 0.05, 0.05);
  World.lhBeam.rotation.y = t * 0.9;
  World.lhBeam.material.opacity = Time.night * 0.16;
  updateSignals();
  if (Backdrop.update) Backdrop.update(t);
  Grass.update();
}
