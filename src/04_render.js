// ============================================================
// Rendering: renderer, sky & time of day, textures, static world meshes
// ============================================================
let renderer, scene, camera, maxAniso = 4;
const Mats = {}, Tex = {}, Inst = {}, Sky = {}, World = {};
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v3 = new THREE.Vector3(), _s3 = new THREE.Vector3(), _e = new THREE.Euler();
const _col = new THREE.Color();
const C = h => new THREE.Color(h);

function initRenderer() {
  const q = Save.d.settings.quality;
  renderer = new THREE.WebGLRenderer({ antialias: q === 'high', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 1.75 : 1));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = q === 'high';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.domElement.className = 'view';
  renderer.domElement.tabIndex = 0;
  $('app').prepend(renderer.domElement);
  maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc4d8ea, 120, 900);
  camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 3000);
  window.addEventListener('resize', onResize);
}
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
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
  // quad whose winding is flipped if needed so its normal faces `out`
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
  // facade walls with world-unit UVs (U,V = metres per texture tile)
  walls(x0, x1, z0, z1, y0, y1, col, U, V, uo, vo) {
    const v0 = y0 / V + vo, v1 = y1 / V + vo;
    const face = (A, B, len) => {
      const u1 = uo + len / U;
      this.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], col, [uo, v0], [u1, v0], [u1, v1], [uo, v1]);
    };
    face([x0, z1], [x1, z1], x1 - x0);  // south
    face([x1, z0], [x0, z0], x1 - x0);  // north
    face([x1, z1], [x1, z0], z1 - z0);  // east
    face([x0, z0], [x0, z1], z1 - z0);  // west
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
  const TR = mulberry32(77);
  const lit = (warmBias) => {
    const r = TR();
    if (r < warmBias) return `rgb(255,${200 + TR() * 35 | 0},${120 + TR() * 50 | 0})`;
    if (r < warmBias + 0.2) return `rgb(${200 + TR() * 40 | 0},${220 + TR() * 25 | 0},255)`;
    return `rgb(255,${236 + TR() * 15 | 0},${205 + TR() * 30 | 0})`;
  };
  // glass curtain wall: 8 x 8 windows per tile
  Tex.glass = canvasTex(512, 512, g => {
    g.fillStyle = '#d6dae0'; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const x = c * 64, y = r * 64;
      g.fillStyle = '#bfc5ce'; g.fillRect(x, y + 50, 64, 14);
      const grd = g.createLinearGradient(x, y, x + 30, y + 50);
      grd.addColorStop(0, '#3a536b'); grd.addColorStop(1, '#1a2633');
      g.fillStyle = grd; g.fillRect(x + 3, y + 3, 58, 46);
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 6 + (r * 11 + c * 7) % 30, y + 3, 9, 46);
    }
  });
  Tex.glassE = canvasTex(512, 512, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      if (TR() > 0.4) continue;
      const x = c * 64, y = r * 64;
      g.fillStyle = lit(0.45); g.globalAlpha = 0.55 + TR() * 0.45; g.fillRect(x + 3, y + 3, 58, 46);
      if (TR() < 0.3) { g.fillStyle = '#000'; g.globalAlpha = 0.5; for (let k = 0; k < 6; k++) g.fillRect(x + 3, y + 6 + k * 8, 58, 3); }
      g.globalAlpha = 1;
    }
  });
  // punched windows in masonry: 6 x 8 per tile
  const cw = 512 / 6;
  Tex.brick = canvasTex(512, 512, g => {
    g.fillStyle = '#ece8e0'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(0,0,0,${TR() * 0.06})`; g.fillRect(TR() * 512, TR() * 512, 2, 2); }
    for (let r = 0; r < 8; r++) { g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(0, r * 64 + 60, 512, 4); }
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) {
      const x = c * cw + cw * 0.27, y = r * 64 + 13, w = cw * 0.46, h = 38;
      g.fillStyle = '#f7f5f0'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
      g.fillStyle = '#26323f'; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255,255,255,0.09)'; g.fillRect(x, y, w * 0.35, h);
      g.fillStyle = '#f7f5f0'; g.fillRect(x + w / 2 - 1.5, y, 3, h);
      g.fillStyle = '#d4cfc5'; g.fillRect(x - 6, y + h + 3, w + 12, 5);
    }
  });
  Tex.brickE = canvasTex(512, 512, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) {
      if (TR() > 0.42) continue;
      const x = c * cw + cw * 0.27, y = r * 64 + 13, w = cw * 0.46, h = 38;
      g.fillStyle = lit(0.7); g.globalAlpha = 0.6 + TR() * 0.4; g.fillRect(x, y, w, h); g.globalAlpha = 1;
      if (TR() < 0.35) { g.fillStyle = 'rgba(40,10,0,0.55)'; g.fillRect(x, y, w * (0.3 + TR() * 0.3), h); }
    }
  });
  // street-level shopfronts: 8 shops per 48 m tile
  const SHOPS = [['CAFE', '#b8382b'], ['DELI', '#1f7a5c'], ['BOOKS', '#2d4fa1'], ['BAKERY', '#d0862a'], ['RECORDS', '#6b3fa0'], ['NOODLES', '#c23b5a'], ['HARDWARE', '#2f6f7a'], ['FLOWERS', '#4f8f3a']];
  const shopOpen = SHOPS.map(() => TR() < 0.78);
  Tex.store = canvasTex(2048, 192, g => {
    g.fillStyle = '#3a3837'; g.fillRect(0, 0, 2048, 192);
    SHOPS.forEach(([name, col], i) => {
      const x = i * 256;
      g.fillStyle = '#4b4645'; g.fillRect(x, 0, 14, 192); g.fillRect(x + 242, 0, 14, 192);
      g.fillStyle = col; g.fillRect(x + 14, 6, 228, 40);
      g.fillStyle = '#fbf7ee'; g.font = 'bold 27px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(name, x + 128, 27);
      for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? col : '#efe9dc'; g.fillRect(x + 14 + k * 22.8, 46, 22.8, 15); }
      const grd = g.createLinearGradient(0, 66, 0, 186);
      grd.addColorStop(0, '#5b4a3c'); grd.addColorStop(1, '#2a2420');
      g.fillStyle = grd; g.fillRect(x + 22, 68, 150, 116);
      for (let k = 0; k < 7; k++) { g.fillStyle = `hsl(${TR() * 360},45%,${35 + TR() * 25}%)`; g.fillRect(x + 28 + TR() * 130, 120 + TR() * 50, 10 + TR() * 16, 8 + TR() * 18); }
      g.fillStyle = '#1d1a19'; g.fillRect(x + 182, 68, 48, 124);
      g.fillStyle = '#3d3732'; g.fillRect(x + 188, 76, 36, 66);
    });
  });
  Tex.storeE = canvasTex(2048, 192, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 192);
    SHOPS.forEach(([name, col], i) => {
      const x = i * 256;
      g.fillStyle = col; g.globalAlpha = 0.9; g.fillRect(x + 14, 6, 228, 40); g.globalAlpha = 1;
      g.fillStyle = '#ffffff'; g.font = 'bold 27px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(name, x + 128, 27);
      if (!shopOpen[i]) return;
      const grd = g.createLinearGradient(0, 66, 0, 186);
      grd.addColorStop(0, '#ffd9a0'); grd.addColorStop(1, '#a8743c');
      g.fillStyle = grd; g.fillRect(x + 22, 68, 150, 116);
      g.fillStyle = '#d9a25e'; g.fillRect(x + 188, 76, 36, 66);
    });
  });
  // corrugated warehouse wall with roller door: 16 m x 12 m tile
  Tex.ware = canvasTex(256, 256, g => {
    g.fillStyle = '#dcdddf'; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 0, 3, 256); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 4, 0, 2, 256); }
    for (let x = 8; x < 256; x += 40) { g.fillStyle = '#2b3743'; g.fillRect(x, 34, 26, 16); }
    g.fillStyle = '#8e9398'; g.fillRect(70, 140, 116, 116);
    for (let y = 142; y < 256; y += 7) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(70, y, 116, 2); }
    g.fillStyle = '#e8b33a'; g.fillRect(64, 134, 128, 6);
  });
  Tex.wareE = canvasTex(256, 256, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    for (let x = 8; x < 256; x += 40) if (TR() < 0.4) { g.fillStyle = '#cfe0ff'; g.fillRect(x, 34, 26, 16); }
    g.fillStyle = '#ffd08a'; g.fillRect(118, 124, 20, 8);
  });
  // house siding, two floors, two windows per floor: 8 m x 6.4 m tile
  Tex.house = canvasTex(256, 256, g => {
    g.fillStyle = '#f4f0e8'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) { g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(0, y, 256, 2); }
    for (let f = 0; f < 2; f++) for (let w = 0; w < 2; w++) {
      const x = w * 128 + 36, y = f * 128 + 34, ww = 56, hh = 60;
      g.fillStyle = '#4a5a52'; g.fillRect(x - 14, y, 10, hh); g.fillRect(x + ww + 4, y, 10, hh);
      g.fillStyle = '#ffffff'; g.fillRect(x - 3, y - 3, ww + 6, hh + 6);
      g.fillStyle = '#2b3540'; g.fillRect(x, y, ww, hh);
      g.fillStyle = '#ffffff'; g.fillRect(x + ww / 2 - 2, y, 4, hh); g.fillRect(x, y + hh / 2 - 2, ww, 4);
    }
  });
  Tex.houseE = canvasTex(256, 256, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    for (let f = 0; f < 2; f++) for (let w = 0; w < 2; w++) {
      if (TR() > 0.5) continue;
      const x = w * 128 + 36, y = f * 128 + 34;
      g.fillStyle = lit(0.85); g.fillRect(x, y, 56, 60);
      g.fillStyle = '#000'; g.fillRect(x + 26, y, 4, 60); g.fillRect(x, y + 28, 56, 4);
    }
  });
  Tex.container = canvasTex(128, 128, g => {
    g.fillStyle = '#eeeeee'; g.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 6) { g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, 0, 2, 128); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 128, 5); g.fillRect(0, 123, 128, 5);
  });
  Tex.soft = canvasTex(64, 64, g => {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.45, 'rgba(255,255,255,0.45)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  }, true, false);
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
  // water ripples normal map (from a sum-of-sines height field)
  Tex.waterN = (() => {
    const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), img = g.createImageData(S, S);
    const hgt = (x, y) => Math.sin((x * 2 + y) / S * TAU * 3) * 0.5 + Math.sin((x - y * 2) / S * TAU * 4) * 0.35 + Math.sin((x * 3 + y * 5) / S * TAU) * 0.3 + Math.sin((y * 3 - x) / S * TAU * 2) * 0.4;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1);
      const nx = -dx * 2, ny = -dy * 2, nz = 1, l = Math.hypot(nx, ny, nz);
      const i = (y * S + x) * 4;
      img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (nz / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
}

// ---------- materials ----------
function makeMaterials() {
  const fac = (map, emap, phong) => {
    const o = { map, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true };
    return phong ? new THREE.MeshPhongMaterial(Object.assign(o, { specular: 0x334455, shininess: 50 })) : new THREE.MeshLambertMaterial(o);
  };
  Mats.glass = fac(Tex.glass, Tex.glassE, true);
  Mats.brick = fac(Tex.brick, Tex.brickE);
  Mats.store = fac(Tex.store, Tex.storeE);
  Mats.ware = fac(Tex.ware, Tex.wareE);
  Mats.house = fac(Tex.house, Tex.houseE);
  Mats.plain = new THREE.MeshLambertMaterial({ vertexColors: true });
  Mats.flat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  Mats.water = new THREE.MeshPhongMaterial({ color: 0x1d5468, specular: 0x9fc6dd, shininess: 90, normalMap: Tex.waterN, normalScale: new THREE.Vector2(0.55, 0.55) });
  Tex.waterN.repeat.set(900, 900);
  Mats.pondWater = Mats.water.clone();
  Mats.pondWater.normalMap = Tex.waterN.clone(); Mats.pondWater.normalMap.needsUpdate = true;
  Mats.pondWater.normalMap.repeat.set(9, 9);
  Mats.pondWater.color = C(0x24525a);
  Mats.lampHead = new THREE.MeshBasicMaterial({ color: 0x9a9a92 });
  Mats.lampPool = new THREE.MeshBasicMaterial({ map: Tex.pool, color: 0xffb06a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  Mats.beacon = new THREE.MeshBasicMaterial({ color: 0x400000 });
  Mats.instLambert = new THREE.MeshLambertMaterial({ color: 0xffffff });
  Mats.instFlat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  Mats.container = new THREE.MeshLambertMaterial({ map: Tex.container });
}

// ---------- sky, sun, time of day ----------
const TOD = [
  // hour, sky top, horizon, fog, light colour, light I, hemi sky, hemi ground, hemi I, night
  [0, '#050915', '#0f1a33', '#0b1324', '#9fb4ff', 0.42, '#34477a', '#14141c', 0.85, 1],
  [4.8, '#070c1f', '#18213f', '#121a30', '#9fb4ff', 0.38, '#34477a', '#14141c', 0.82, 1],
  [5.6, '#1a2a55', '#7a5a6a', '#4a4250', '#ffb27a', 0.12, '#55607e', '#1d1b1d', 0.6, 0.85],
  [6.4, '#2f5596', '#f0a26c', '#cc9478', '#ffb27a', 1.0, '#8ea4ca', '#3a3328', 0.8, 0.5],
  [7.6, '#3d7fd0', '#cfe2f2', '#bcd2e6', '#fff1dc', 2.5, '#c7dcf5', '#4a4636', 1.05, 0],
  [12, '#3577cc', '#d6e6f3', '#c4d8ea', '#ffffff', 2.9, '#cde0f7', '#4d4a3a', 1.1, 0],
  [16.5, '#3a77c6', '#dfe6ea', '#cfdae2', '#fff2de', 2.7, '#cddff2', '#4d4a3a', 1.05, 0],
  [18.1, '#3b62a8', '#ffc58a', '#e3b496', '#ffbf7a', 2.1, '#b8c4dc', '#4a3e34', 0.95, 0.12],
  [19.3, '#29386e', '#ff8f5a', '#b06f66', '#ff8a52', 1.1, '#8f8fb0', '#2f2a2c', 0.78, 0.55],
  [20.0, '#151d44', '#4b3360', '#2a2440', '#ff8a52', 0.12, '#4a4a78', '#18161c', 0.66, 0.9],
  [20.7, '#0b1331', '#2a2a55', '#171b33', '#9fb4ff', 0.4, '#3a4878', '#16161e', 0.82, 1],
  [24, '#050915', '#0f1a33', '#0b1324', '#9fb4ff', 0.42, '#34477a', '#14141c', 0.85, 1],
].map(k => ({ h: k[0], top: C(k[1]), hor: C(k[2]), fog: C(k[3]), lc: C(k[4]), li: k[5], hs: C(k[6]), hg: C(k[7]), hi: k[8], night: k[9] }));

function initSky() {
  const geo = new THREE.SphereGeometry(2200, 32, 16);
  Sky.uniforms = {
    uTop: { value: C(0x3577cc) }, uHor: { value: C(0xd6e6f3) }, uGround: { value: C(0x5a6066) },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: C(0xffffff) }, uSunVis: { value: 1 }, uMoonDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonVis: { value: 0 },
  };
  Sky.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: Sky.uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }`,
    fragmentShader: `uniform vec3 uTop, uHor, uGround, uSunDir, uSunCol, uMoonDir; uniform float uSunVis, uMoonVis; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = h > 0.0 ? mix(uHor, uTop, pow(clamp(h,0.0,1.0), 0.5)) : mix(uHor, uGround, pow(clamp(-h*3.0,0.0,1.0), 0.6));
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunCol * (pow(s, 1400.0) * 9.0 + pow(s, 10.0) * 0.32 + pow(s, 2.5) * 0.08) * uSunVis;
        float m = max(dot(d, normalize(uMoonDir)), 0.0);
        col += vec3(0.85,0.9,1.0) * (smoothstep(0.9994, 0.9997, m) * 1.4 + pow(m, 60.0) * 0.08) * uMoonVis;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  Sky.mesh.renderOrder = -10;
  Sky.mesh.frustumCulled = false;
  scene.add(Sky.mesh);
  // stars
  const sp = [], SR = mulberry32(5);
  for (let i = 0; i < 1400; i++) {
    const u = SR() * TAU, v = Math.acos(1 - SR() * 0.95);
    sp.push(Math.sin(v) * Math.cos(u) * 2000, Math.cos(v) * 2000, Math.sin(v) * Math.sin(u) * 2000);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  Sky.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  Sky.stars.frustumCulled = false; Sky.stars.renderOrder = -9;
  scene.add(Sky.stars);

  World.hemi = new THREE.HemisphereLight(0xcde0f7, 0x4d4a3a, 1.1);
  World.sun = new THREE.DirectionalLight(0xffffff, 2.8);
  World.sun.castShadow = true;
  const sc = World.sun.shadow.camera;
  World.shadowSize = 95;
  sc.left = -World.shadowSize; sc.right = World.shadowSize; sc.top = World.shadowSize; sc.bottom = -World.shadowSize; sc.near = 10; sc.far = 1200;
  World.sun.shadow.mapSize.set(2048, 2048);
  World.sun.shadow.bias = -0.0004; World.sun.shadow.normalBias = 0.04;
  scene.add(World.hemi, World.sun, World.sun.target);
}
const Time = { hour: 17.6, speed: 1 / 60, night: 0, dirVec: new THREE.Vector3() };
function updateTimeOfDay(dt, focus) {
  Time.hour = (Time.hour + dt * Time.speed) % 24;
  const hr = Time.hour;
  let a = TOD[0], b = TOD[1];
  for (let i = 0; i < TOD.length - 1; i++) if (hr >= TOD[i].h && hr < TOD[i + 1].h) { a = TOD[i]; b = TOD[i + 1]; break; }
  const t = (hr - a.h) / (b.h - a.h);
  const U = Sky.uniforms;
  U.uTop.value.copy(a.top).lerp(b.top, t);
  U.uHor.value.copy(a.hor).lerp(b.hor, t);
  U.uGround.value.copy(U.uHor.value).multiplyScalar(0.55);
  scene.fog.color.copy(a.fog).lerp(b.fog, t);
  World.hemi.color.copy(a.hs).lerp(b.hs, t);
  World.hemi.groundColor.copy(a.hg).lerp(b.hg, t);
  World.hemi.intensity = lerp(a.hi, b.hi, t);
  World.sun.color.copy(a.lc).lerp(b.lc, t);
  World.sun.intensity = lerp(a.li, b.li, t);
  Time.night = lerp(a.night, b.night, t);
  // light direction: sun by day, moon by night
  const dayT = (hr - 5.6) / 14.4;
  const sunUp = dayT > 0 && dayT < 1;
  const sd = Time.dirVec;
  if (sunUp) {
    const el = Math.sin(dayT * Math.PI) * 1.05 + 0.04, az = dayT * Math.PI;
    sd.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el) * 0.4 + 0.35).normalize();
  } else {
    const nt = ((hr - 20) + 24) % 24 / 9.6;
    sd.set(-0.4 + nt * 0.8, 0.8, 0.45).normalize();
  }
  U.uSunDir.value.copy(sunUp ? sd : _v3.set(0, -1, 0));
  U.uSunCol.value.copy(World.sun.color);
  U.uSunVis.value = sunUp ? smooth01(Math.sin(dayT * Math.PI) * 6) : 0;
  U.uMoonDir.value.copy(sunUp ? _v3.set(0, -1, 0) : sd);
  U.uMoonVis.value = sunUp ? 0 : 1;
  Sky.stars.material.opacity = smooth01((Time.night - 0.4) / 0.6) * 0.9;
  // fog distance: thinner at night so the lit city reads
  scene.fog.near = 140; scene.fog.far = lerp(950, 700, Time.night);
  // move the light with the focus point, snapped to shadow texels to avoid shimmer
  const S = World.sun;
  const texel = (World.shadowSize * 2) / 2048;
  const fx = Math.round(focus.x / texel) * texel, fz = Math.round(focus.z / texel) * texel;
  S.target.position.set(fx, 0, fz);
  S.position.set(fx + sd.x * 500, sd.y * 500, fz + sd.z * 500);
  S.target.updateMatrixWorld();
  Sky.mesh.position.copy(camera.position);
  Sky.stars.position.copy(camera.position);
  // night-dependent materials
  const n = Time.night;
  const win = smooth01((n - 0.05) / 0.6);
  Mats.glass.emissiveIntensity = win * 0.95;
  Mats.brick.emissiveIntensity = win * 1.0;
  Mats.store.emissiveIntensity = win * 1.15;
  Mats.ware.emissiveIntensity = win * 0.8;
  Mats.house.emissiveIntensity = win * 0.95;
  const lampOn = smooth01((n - 0.25) / 0.4);
  Mats.lampHead.color.setRGB(0.35 + lampOn * 1.6, 0.34 + lampOn * 1.15, 0.32 + lampOn * 0.6);
  Mats.lampPool.opacity = lampOn * 0.85;
  World.lampOn = lampOn;
  renderer.toneMappingExposure = lerp(1.08, 1.4, n);
}

// ---------- ground (procedural streets in the fragment shader) ----------
const GROUND_GLSL = `
uniform sampler2D uBlocks; uniform float uTime; varying vec3 vGW;
float gH(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float gN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(gH(i), gH(i+vec2(1,0)), f.x), mix(gH(i+vec2(0,1)), gH(i+vec2(1,1)), f.x), f.y); }
const float P = ${P.toFixed(1)}; const float HR = ${HR.toFixed(1)}; const float SW = ${SW.toFixed(1)};
const float NX = ${NX.toFixed(1)}; const float NZ = ${NZ.toFixed(1)};
const vec4 PARK = vec4(${PARK.x0.toFixed(1)}, ${PARK.z0.toFixed(1)}, ${PARK.x1.toFixed(1)}, ${PARK.z1.toFixed(1)});
const vec3 POND = vec3(${POND.x.toFixed(1)}, ${POND.z.toFixed(1)}, ${POND.r.toFixed(1)});
vec3 groundColor(vec2 p){
  float W = NX*P, H = NZ*P;
  float n1 = gN(p*0.13), n2 = gN(p*1.9);
  vec2 ln = floor(p / P + 0.5);
  vec2 d = abs(p - ln * P);
  bool inParkX = p.x > PARK.x && p.x < PARK.z, inParkZ = p.y > PARK.y && p.y < PARK.w;
  bool lineX = ln.x >= 0.0 && ln.x <= NX && p.y > -HR && p.y < H + HR && !(ln.x == 5.0 && inParkZ);
  bool lineZ = ln.y >= 0.0 && ln.y <= NZ && p.x > -HR && p.x < W + HR && !(ln.y == 5.0 && inParkX);
  bool rx = lineX && d.x < HR, rz = lineZ && d.y < HR;
  if (rx || rz) {
    vec3 c = vec3(0.112, 0.118, 0.13) * (0.8 + 0.28*n1 + 0.12*n2);
    c *= 0.93 + 0.07 * step(0.6, gN(p*0.045));
    if (rx && rz) return c;
    float across = rx ? d.x : d.y;
    float toX = rx ? d.y : d.x;
    bool crossOK = rx ? lineZ : lineX;
    vec3 white = vec3(0.8, 0.8, 0.78), yellow = vec3(0.86, 0.64, 0.16);
    if (crossOK && toX < HR + 4.6) {
      if (toX > HR + 0.6 && toX < HR + 3.6 && across < HR - 0.35) {
        float sa = rx ? (p.x - ln.x*P) : (p.y - ln.y*P);
        if (fract(sa / 1.25) < 0.55) c = mix(c, white, 0.85);
        return c;
      }
      if (toX > HR + 3.9 && toX < HR + 4.4 && across > 0.3 && across < HR - 0.45) {
        bool app = rx ? ((p.y < ln.y*P) == (p.x < ln.x*P)) : ((p.x < ln.x*P) == (p.y > ln.y*P));
        if (app) return mix(c, white, 0.8);
      }
      if (toX < HR + 3.9) return c;
    }
    if (across > 0.1 && across < 0.26) c = mix(c, yellow, 0.9);
    if (across > HR - 0.58 && across < HR - 0.44) c = mix(c, white, 0.65);
    return c;
  }
  float de = 1000.0;
  if (lineX) de = min(de, d.x - HR);
  if (lineZ) de = min(de, d.y - HR);
  if (de < SW) {
    vec3 c = vec3(0.6, 0.59, 0.56) * (0.9 + 0.12*n2);
    vec2 g = fract(p / 1.6);
    if (g.x < 0.035 || g.y < 0.035) c *= 0.8;
    if (de < 0.28) c = vec3(0.74, 0.73, 0.7) * (0.95 + 0.05*n2);
    return c;
  }
  if (p.y > H + HR + SW) {
    if (p.x < ${JX0.toFixed(1)}) {
      vec3 sand = vec3(0.86, 0.77, 0.58) * (0.9 + 0.12*n1 + 0.05*n2);
      float wet = smoothstep(${(SHORE_Z - 10).toFixed(1)}, ${(SHORE_Z - 0.5).toFixed(1)}, p.y);
      sand = mix(sand, vec3(0.58, 0.5, 0.37), wet * 0.75);
      float fl = ${SHORE_Z.toFixed(1)} - 0.8 + sin(uTime*0.7 + p.x*0.045) * 0.9;
      sand = mix(sand, vec3(0.96), smoothstep(1.5, 0.0, abs(p.y - fl)) * 0.65);
      return sand;
    }
    if (p.x < ${JX1.toFixed(1)}) return vec3(0.46, 0.45, 0.43) * (0.82 + 0.3*gN(p*0.8));
  }
  if (p.y > H + HR + SW || p.x > W + HR + SW) {
    vec3 c = vec3(0.5, 0.5, 0.49) * (0.88 + 0.16*n1 + 0.06*n2);
    vec2 g = fract(p / 6.0); if (g.x < 0.012 || g.y < 0.012) c *= 0.85;
    float ex = ${QUAY_E.toFixed(1)} - p.x, ez = ${QUAY_S.toFixed(1)} - p.y;
    if ((ex > 1.6 && ex < 2.0) || (ez > 1.6 && ez < 2.0 && p.x > ${JX1.toFixed(1)})) c = vec3(0.86, 0.68, 0.18);
    return c;
  }
  if (p.x < -HR - SW || p.y < -HR - SW) return vec3(0.31, 0.47, 0.22) * (0.78 + 0.32*n1 + 0.1*n2);
  if (inParkX && inParkZ) {
    vec2 q = p - vec2(${PARK.cx.toFixed(1)}, ${PARK.cz.toFixed(1)});
    float r = length(q);
    float pd = length(p - POND.xy);
    if (pd < POND.z + 1.4) return mix(vec3(0.42, 0.37, 0.27), vec3(0.2, 0.22, 0.17), smoothstep(POND.z + 1.4, POND.z - 2.0, pd));
    if (abs(q.x) < 2.0 || abs(q.y) < 2.0 || abs(r - 58.0) < 2.0) return vec3(0.74, 0.66, 0.5) * (0.9 + 0.1*n2);
    return vec3(0.28, 0.5, 0.2) * (0.78 + 0.32*n1 + 0.1*n2);
  }
  vec2 bi = floor(p / P);
  float ty = floor(texture2D(uBlocks, (bi + 0.5) / vec2(NX, NZ)).r * 255.0 / 20.0 + 0.5);
  if (ty < 0.5) { vec3 c = vec3(0.54, 0.52, 0.49) * (0.9 + 0.1*n2); vec2 g = fract(p / 3.0); if (g.x < 0.02 || g.y < 0.02) c *= 0.86; return c; }
  if (ty < 1.5) { vec3 c = vec3(0.3, 0.48, 0.2) * (0.8 + 0.3*n1 + 0.08*n2); c *= 0.95 + 0.06 * step(0.5, fract(p.x / 2.5)); return c; }
  if (ty < 3.5) { vec3 c = vec3(0.37, 0.36, 0.34) * (0.75 + 0.3*n1 + 0.1*n2); return c; }
  if (ty < 4.5) { vec2 g = floor(p / 2.0); float ch = mod(g.x + g.y, 2.0); return mix(vec3(0.8, 0.7, 0.56), vec3(0.73, 0.63, 0.5), ch) * (0.94 + 0.08*n2); }
  if (ty < 5.5) { vec3 c = vec3(0.48, 0.48, 0.47) * (0.86 + 0.18*n1 + 0.06*n2); if (fract(p.x / 24.0) < 0.012) c = vec3(0.8, 0.64, 0.2); return c; }
  vec2 g = floor(p / 3.0); float ch = mod(g.x + g.y, 2.0);
  return mix(vec3(0.42, 0.44, 0.48), vec3(0.36, 0.38, 0.42), ch) * (0.94 + 0.08*n2);
}`;
function makeGroundMaterial() {
  const data = new Uint8Array(NX * NZ * 4);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const t = DIST[DMAP[j][i]].ground;
    data[(j * NX + i) * 4] = t * 20; data[(j * NX + i) * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, NX, NZ, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  World.groundUniforms = { uBlocks: { value: tex }, uTime: { value: 0 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, World.groundUniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GROUND_GLSL)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( groundColor(vGW.xz), opacity );');
  };
  return mat;
}

// ---------- the static world ----------
function buildWorld() {
  makeTextures();
  makeMaterials();
  // ground planes
  const gmat = makeGroundMaterial();
  const plane = (x0, x1, z0, z1, rows) => {
    const gb = new GeoBuilder();
    const zs = rows || [z0, z1];
    for (let i = 0; i < zs.length - 1; i++) {
      const za = zs[i], zb = zs[i + 1];
      const ya = groundHeightBase(x0, za), yb = groundHeightBase(x0, zb);
      gb.quad([x0, ya, za], [x0, yb, zb], [x1, yb, zb], [x1, ya, za], C(0xffffff));
    }
    const m = new THREE.Mesh(gb.build(), gmat); m.receiveShadow = true; scene.add(m); return m;
  };
  const groundHeightBase = (x, z) => (x < JX0 && z > BEACH_Z0) ? -BEACH_DEPTH * clamp((z - BEACH_Z0) / (BEACH_Z1 - BEACH_Z0), 0, 1) : 0;
  plane(-500, JX0, -500, BEACH_Z0);
  plane(JX0, QUAY_E, -500, QUAY_S);
  plane(JX0, JX1, QUAY_S, JETTY_END);
  const rows = []; for (let z = BEACH_Z0; z <= BEACH_Z1; z += 5) rows.push(z); rows.push(BEACH_Z1 + 600);
  plane(-500, JX0, 0, 0, rows);
  // sea
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), Mats.water);
  sea.rotation.x = -Math.PI / 2; sea.position.set(W / 2, WATER_Y, H / 2);
  scene.add(sea);
  World.sea = sea;
  const pond = new THREE.Mesh(new THREE.CircleGeometry(POND.r + 0.6, 40), Mats.pondWater);
  pond.rotation.x = -Math.PI / 2; pond.position.set(POND.x, -0.12, POND.z);
  scene.add(pond);

  // buildings
  const gbs = { glass: new GeoBuilder(), brick: new GeoBuilder(), store: new GeoBuilder(), ware: new GeoBuilder(), house: new GeoBuilder(), roof: new GeoBuilder() };
  const white = C(0xffffff);
  const TILE = { glass: [25.6, 32], brick: [21.6, 27.2], ware: [16, 12], house: [8, 6.4] };
  for (const b of City.bldg) {
    const col = C(b.color);
    const roofCol = C(b.roof).multiplyScalar(0.85 + b.seed * 0.3);
    const [U, V] = TILE[b.mat];
    const uo = Math.floor(b.seed * 16) / 8, vo0 = Math.floor(b.seed * 97 % 8) / 8;
    b.tiers.forEach((t, ti) => {
      let y0 = t.y0;
      if (ti === 0 && b.store) {
        gbs.store.walls(t.x0, t.x1, t.z0, t.z1, 0, 4.5, white, 48, 4.5, Math.floor(b.seed * 64) / 8, 0);
        y0 = 4.5;
      }
      gbs[b.mat].walls(t.x0, t.x1, t.z0, t.z1, y0, t.y1, col, U, V, uo, vo0 - (b.store ? 4.5 / V : 0));
      gbs.roof.quad([t.x0, t.y1, t.z0], [t.x0, t.y1, t.z1], [t.x1, t.y1, t.z1], [t.x1, t.y1, t.z0], roofCol);
      // parapet
      if (b.mat !== 'house' && t.y1 > 8) {
        const pc = col.clone().multiplyScalar(0.8), e = 0.35, ph = 0.9;
        gbs.roof.box(t.x0, t.x1, t.y1, t.y1 + ph, t.z0, t.z0 + e, pc);
        gbs.roof.box(t.x0, t.x1, t.y1, t.y1 + ph, t.z1 - e, t.z1, pc);
        gbs.roof.box(t.x0, t.x0 + e, t.y1, t.y1 + ph, t.z0, t.z1, pc);
        gbs.roof.box(t.x1 - e, t.x1, t.y1, t.y1 + ph, t.z0, t.z1, pc);
      }
    });
  }
  for (const h of City.houses) {
    const col = C(h.color), rc = C(h.roof);
    gbs.house.walls(h.x0, h.x1, h.z0, h.z1, 0, h.wallH, col, 8, 6.4, (h.x0 * 0.37 % 1), 0);
    const o = 0.45, y0 = h.wallH, y1 = h.wallH + h.roofH, zc = (h.z0 + h.z1) / 2;
    const X0 = h.x0 - o, X1 = h.x1 + o, Z0 = h.z0 - o, Z1 = h.z1 + o;
    gbs.roof.quadOut([X0, y0, Z0], [X1, y0, Z0], [X1, y1, zc], [X0, y1, zc], rc, [0, 1, -1]);
    gbs.roof.quadOut([X0, y0, Z1], [X1, y0, Z1], [X1, y1, zc], [X0, y1, zc], rc, [0, 1, 1]);
    gbs.roof.triOut([h.x0, y0, h.z0], [h.x0, y0, h.z1], [h.x0, y1, zc], col, [-1, 0, 0]);
    gbs.roof.triOut([h.x1, y0, h.z0], [h.x1, y0, h.z1], [h.x1, y1, zc], col, [1, 0, 0]);
    // chimney & door
    gbs.roof.box(h.x1 - 2.2, h.x1 - 1.4, y0, y1 + 0.6, zc + 0.8, zc + 1.6, C(0x8a5a48));
  }
  for (const k of Object.keys(gbs)) {
    const geo = gbs[k].build();
    if (!geo.attributes.position.count) continue;
    const mesh = new THREE.Mesh(geo, k === 'roof' ? Mats.plain : Mats[k]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // details: rooftop units, cylinders, pools, cranes, ramps, seawalls
  const det = new GeoBuilder();
  for (const d of City.details) det.box(d.x0, d.x1, d.y0, d.y1, d.z0, d.z1, C(d.c));
  for (const c of City.cyls) det.cyl(c.x, c.z, c.r, c.r2, c.y0, c.y1, C(c.c), c.seg);
  for (const p of City.pools) {
    det.box(p.x0 - 0.8, p.x1 + 0.8, 0, 0.12, p.z0 - 0.8, p.z1 + 0.8, C(0xe8e2d4));
    det.box(p.x0, p.x1, 0.12, 0.14, p.z0, p.z1, C(0x3fb4cf));
  }
  for (const ch of City.chimneys) det.cyl(ch.x, ch.z, ch.r * 1.15, ch.r, 0, ch.h, C(0x8d5a4a), 10);
  for (const t of City.tanks) { det.cyl(t.x, t.z, t.r, t.r, 0, t.h, C(0xd9d6cf), 14); det.cyl(t.x, t.z, t.r, 0.6, t.h, t.h + 1.4, C(0xbfbcb4), 14); }
  for (const c of City.cranes) {
    const orange = C(0xd4572a), cream = C(0xe9e4d8), dark = C(0x2d3036);
    const L = (a, b) => (c.dir === 0 ? [c.x + a, c.z + b] : [c.x + b, c.z + a]);
    const bx = (a0, a1, y0, y1, b0, b1, col) => {
      const [x0, z0] = L(a0, b0), [x1, z1] = L(a1, b1);
      det.box(Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1), col);
    };
    for (const [a, b] of [[-9, -5], [9, -5], [-9, 5], [9, 5]]) bx(a - 0.45, a + 0.45, 0, 27, b - 0.45, b + 0.45, orange);
    bx(-9.5, 9.5, 24, 26, -5.5, -4.5, orange); bx(-9.5, 9.5, 24, 26, 4.5, 5.5, orange);
    bx(-22, 48, 27, 29, -1.4, 1.4, orange);
    bx(-20, -10, 29, 33, -3, 3, cream);
    bx(4, 8, 24.5, 27, -1.6, 1.6, cream);
    bx(-0.4, 0.4, 29, 40, -0.4, 0.4, orange);
    bx(46, 47, 20, 27, -0.15, 0.15, dark);
  }
  for (const r of City.ramps) {
    const sh = Math.sin(r.h), ch = Math.cos(r.h);
    const P3 = (side, along, y) => [r.x + along * sh - side * ch, y, r.z + along * ch + side * sh];
    const hw = r.wid / 2, hl = r.len / 2;
    const top = C(0xe08a2a), side = C(0x3a3f47), stripe = C(0xf2efe6);
    det.quadOut(P3(-hw, -hl, 0.02), P3(hw, -hl, 0.02), P3(hw, hl, r.ht), P3(-hw, hl, r.ht), top, [0, 1, 0]);
    det.quadOut(P3(-hw * 0.12, -hl, 0.04), P3(hw * 0.12, -hl, 0.04), P3(hw * 0.12, hl, r.ht + 0.02), P3(-hw * 0.12, hl, r.ht + 0.02), stripe, [0, 1, 0]);
    det.triOut(P3(-hw, -hl, 0), P3(-hw, hl, 0), P3(-hw, hl, r.ht), side, [-ch, 0, sh]);
    det.triOut(P3(hw, -hl, 0), P3(hw, hl, 0), P3(hw, hl, r.ht), side, [ch, 0, -sh]);
    det.quadOut(P3(-hw, hl, 0), P3(hw, hl, 0), P3(hw, hl, r.ht), P3(-hw, hl, r.ht), side, [sh, 0, ch]);
  }
  const wallC = C(0x6f6c66);
  det.quadOut([QUAY_E, 0, -500], [QUAY_E, 0, QUAY_S], [QUAY_E, -4, QUAY_S], [QUAY_E, -4, -500], wallC, [1, 0, 0]);
  det.quadOut([JX1, 0, QUAY_S], [QUAY_E, 0, QUAY_S], [QUAY_E, -4, QUAY_S], [JX1, -4, QUAY_S], wallC, [0, 0, 1]);
  det.quadOut([JX1, 0, QUAY_S], [JX1, 0, JETTY_END], [JX1, -4, JETTY_END], [JX1, -4, QUAY_S], wallC, [1, 0, 0]);
  det.quadOut([JX0, 0, BEACH_Z0], [JX0, 0, JETTY_END], [JX0, -4, JETTY_END], [JX0, -4, BEACH_Z0], wallC, [-1, 0, 0]);
  det.quadOut([JX0, 0, JETTY_END], [JX1, 0, JETTY_END], [JX1, -4, JETTY_END], [JX0, -4, JETTY_END], wallC, [0, 0, 1]);
  // breakwater rocks along the jetty
  const RR = mulberry32(9);
  for (let z = BEACH_Z0 + 4; z < JETTY_END; z += 3.2) for (const sx of [JX0 - 1.6, JX1 + 1.6]) {
    const s = 1 + RR() * 1.1;
    det.box(sx - s, sx + s, -2.5, -0.4 + RR() * 0.6, z - s, z + s, C(0x5d5a55).multiplyScalar(0.8 + RR() * 0.4));
  }
  // the boat for the finale
  {
    const b = City.places.boat;
    det.box(b.x - 2, b.x + 2, -1.2, 0.4, b.z - 6, b.z + 6, C(0xf2efe6));
    det.box(b.x - 1.6, b.x + 1.6, 0.4, 1.6, b.z - 1, b.z + 2.5, C(0x2a3a5a));
    det.box(b.x - 2.05, b.x + 2.05, -0.2, 0.1, b.z - 6.05, b.z + 6.05, C(0x2f5dff));
  }
  const detMesh = new THREE.Mesh(det.build(), Mats.flat);
  detMesh.castShadow = true; detMesh.receiveShadow = true;
  scene.add(detMesh);

  // distant hills & islands
  const hills = new GeoBuilder(), HRng = mulberry32(31);
  const hill = (cx, cz, r, h) => {
    const seg = 9, ring = [], mid = [];
    for (let k = 0; k < seg; k++) {
      const a = k / seg * TAU, j = 0.8 + HRng() * 0.35;
      ring.push([cx + Math.cos(a) * r * j, -3, cz + Math.sin(a) * r * j]);
      mid.push([cx + Math.cos(a) * r * j * 0.55, h * (0.45 + HRng() * 0.15), cz + Math.sin(a) * r * j * 0.55]);
    }
    const top = [cx + (HRng() - 0.5) * r * 0.2, h, cz + (HRng() - 0.5) * r * 0.2];
    const g1 = C(0x4b6a38), g2 = C(0x5b6f45), g3 = C(0x7d7d6e);
    for (let k = 0; k < seg; k++) {
      const k2 = (k + 1) % seg;
      const out = [ring[k][0] - cx, 0.5, ring[k][2] - cz];
      hills.quadOut(ring[k], ring[k2], mid[k2], mid[k], g1.clone().multiplyScalar(0.85 + HRng() * 0.3), out);
      hills.triOut(mid[k], mid[k2], top, (h > 120 ? g3 : g2).clone().multiplyScalar(0.85 + HRng() * 0.3), [out[0], 1, out[2]]);
    }
  };
  for (let k = 0; k < 16; k++) hill(-160 - HRng() * 600, -300 + HRng() * 1700, 90 + HRng() * 140, 50 + HRng() * 150);
  for (let k = 0; k < 16; k++) hill(-300 + HRng() * 1900, -160 - HRng() * 600, 90 + HRng() * 140, 50 + HRng() * 150);
  hill(500, 1900, 260, 90); hill(1500, 1650, 200, 120); hill(2100, 700, 240, 140); hill(2000, 1400, 160, 60);
  const hm = new THREE.Mesh(hills.build(), Mats.flat);
  hm.receiveShadow = false;
  scene.add(hm);

  buildInstancedProps();
}

function setInst(mesh, i, x, y, z, ry, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  _e.set(rx, ry, rz); _q.setFromEuler(_e);
  _m4.compose(_v3.set(x, y, z), _q, _s3.set(sx, sy, sz));
  mesh.setMatrixAt(i, _m4);
}
function buildInstancedProps() {
  // lamps
  const lampGeo = mergeGeos([
    { geo: new THREE.CylinderGeometry(0.09, 0.13, 6.4, 6), mat: M4(0, 3.2, 0) },
    { geo: new THREE.BoxGeometry(0.09, 0.09, 1.35), mat: M4(0, 6.3, 0.62) },
  ]);
  const N = City.lamps.length;
  Inst.lampPole = new THREE.InstancedMesh(lampGeo, new THREE.MeshLambertMaterial({ color: 0x3b4048, vertexColors: true }), N);
  Inst.lampHead = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.14, 0.6).translate(0, 6.2, 1.2), Mats.lampHead, N);
  Inst.lampPool = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), Mats.lampPool, N);
  City.lamps.forEach((l, i) => {
    l.i = i;
    setInst(Inst.lampPole, i, l.x, 0, l.z, l.h);
    setInst(Inst.lampHead, i, l.x, 0, l.z, l.h);
    setInst(Inst.lampPool, i, l.x + Math.sin(l.h) * 1.7, 0.05 + (i % 7) * 0.002, l.z + Math.cos(l.h) * 1.7, 0);
  });
  Inst.lampPole.castShadow = true;
  Inst.lampPool.frustumCulled = false; Inst.lampPole.frustumCulled = false; Inst.lampHead.frustumCulled = false;
  scene.add(Inst.lampPole, Inst.lampHead, Inst.lampPool);

  // trees: 0 broadleaf, 1 palm, 2 pine
  const kinds = [[], [], []];
  for (const t of City.trees) kinds[t.kind].push(t);
  const trunkGeo = [
    new THREE.CylinderGeometry(0.16, 0.24, 3.0, 6).translate(0, 1.5, 0),
    mergeGeos([0, 1, 2, 3].map(k => ({ geo: new THREE.CylinderGeometry(0.17 - k * 0.012, 0.2 - k * 0.012, 2.0, 6), mat: M4(k * k * 0.06, 1 + k * 1.95, 0, 0, 0, -0.03 - k * 0.025) }))),
    new THREE.CylinderGeometry(0.15, 0.22, 2.2, 6).translate(0, 1.1, 0),
  ];
  const leaf = (() => {
    const gb = new GeoBuilder(), c = C(0xffffff);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const P0 = [0, 0, 0], P1 = [ca * 1.6 - sa * 0.45, 0.35, sa * 1.6 + ca * 0.45], P2 = [ca * 1.6 + sa * 0.45, 0.35, sa * 1.6 - ca * 0.45], P3 = [ca * 3.4, -1.1, sa * 3.4];
      gb.triOut(P0, P1, P2, c, [0, 1, 0]); gb.triOut(P1, P3, P2, c, [0, 1, 0]);
      gb.triOut(P0, P2, P1, c, [0, -1, 0]); gb.triOut(P1, P2, P3, c, [0, -1, 0]);
    }
    const g = gb.build(); g.translate(0.4, 8.0, 0); return g;
  })();
  const canopyGeo = [
    new THREE.IcosahedronGeometry(2.3, 0).scale(1, 0.85, 1).translate(0, 4.2, 0),
    leaf,
    mergeGeos([{ geo: new THREE.ConeGeometry(2.4, 4.6, 7), mat: M4(0, 3.8, 0) }, { geo: new THREE.ConeGeometry(1.8, 3.6, 7), mat: M4(0, 6.0, 0) }]),
  ];
  const leafCols = [[0x4f7a32, 0x5f8a3a, 0x3f6a2c, 0x6b8f3a, 0x7a9a40], [0x4f8a3a, 0x5a9a42, 0x3f7a30], [0x2f5a32, 0x355f38, 0x284e2c]];
  for (let k = 0; k < 3; k++) {
    const list = kinds[k];
    if (!list.length) continue;
    const trunk = new THREE.InstancedMesh(trunkGeo[k], new THREE.MeshLambertMaterial({ color: k === 1 ? 0x8a7458 : 0x6b4f3a, vertexColors: k === 1 }), list.length);
    const can = new THREE.InstancedMesh(canopyGeo[k], k === 1 ? new THREE.MeshLambertMaterial({ color: 0xffffff }) : Mats.instFlat, list.length);
    const TRr = mulberry32(100 + k);
    list.forEach((t, i) => {
      t.can = can; t.ci = i;
      setInst(trunk, i, t.x, 0, t.z, t.rot, t.s, t.s, t.s);
      setInst(can, i, t.x, 0, t.z, t.rot, t.s, t.s, t.s);
      can.setColorAt(i, _col.setHex(leafCols[k][Math.floor(TRr() * leafCols[k].length)]).multiplyScalar(0.85 + TRr() * 0.3));
    });
    trunk.castShadow = can.castShadow = true;
    trunk.frustumCulled = can.frustumCulled = false;
    scene.add(trunk, can);
  }

  // small breakables: hydrants, bins, benches
  const smallGeo = {
    hydrant: mergeGeos([{ geo: new THREE.CylinderGeometry(0.17, 0.2, 0.75, 8), mat: M4(0, 0.38, 0), col: C(0xc0392b) }, { geo: new THREE.SphereGeometry(0.17, 8, 4), mat: M4(0, 0.76, 0), col: C(0xc0392b) }, { geo: new THREE.CylinderGeometry(0.07, 0.07, 0.45, 6), mat: M4(0, 0.5, 0, 0, 0, Math.PI / 2), col: C(0xd9d4c8) }]),
    bin: mergeGeos([{ geo: new THREE.CylinderGeometry(0.3, 0.27, 0.95, 8), mat: M4(0, 0.48, 0), col: C(0x2f4f3f) }, { geo: new THREE.CylinderGeometry(0.33, 0.33, 0.08, 8), mat: M4(0, 0.98, 0), col: C(0x26302b) }]),
    bench: mergeGeos([{ geo: new THREE.BoxGeometry(1.8, 0.08, 0.5), mat: M4(0, 0.45, 0), col: C(0x8a5a3a) }, { geo: new THREE.BoxGeometry(1.8, 0.4, 0.07), mat: M4(0, 0.75, -0.24), col: C(0x8a5a3a) }, { geo: new THREE.BoxGeometry(0.08, 0.45, 0.5), mat: M4(-0.8, 0.22, 0), col: C(0x2b2d30) }, { geo: new THREE.BoxGeometry(0.08, 0.45, 0.5), mat: M4(0.8, 0.22, 0), col: C(0x2b2d30) }]),
  };
  Inst.small = {};
  for (const kind of Object.keys(smallGeo)) {
    const list = City.small.filter(s => s.kind === kind);
    const m = new THREE.InstancedMesh(smallGeo[kind], new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, list.length));
    list.forEach((s, i) => { s.i = i; s.mesh = m; setInst(m, i, s.x, 0, s.z, s.rot); });
    m.castShadow = true; m.frustumCulled = false;
    Inst.small[kind] = m; scene.add(m);
  }

  // containers
  const cn = City.containers.length;
  Inst.containers = new THREE.InstancedMesh(new THREE.BoxGeometry(2.44, 2.59, 1).translate(0, 1.295, 0), Mats.container, cn);
  City.containers.forEach((c, i) => {
    setInst(Inst.containers, i, c.x, c.y, c.z, c.rot ? 0 : Math.PI / 2, 1, 1, c.len);
    Inst.containers.setColorAt(i, _col.setHex(c.color));
  });
  Inst.containers.castShadow = Inst.containers.receiveShadow = true;
  scene.add(Inst.containers);

  // aviation beacons
  Inst.beacons = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), Mats.beacon, City.beacons.length);
  City.beacons.forEach((b, i) => setInst(Inst.beacons, i, b.x, b.y, b.z, 0));
  scene.add(Inst.beacons);

  // lighthouse beam
  const lh = City.places.lighthouse;
  const beamGeo = new THREE.ConeGeometry(9, 140, 16, 1, true).translate(0, -70, 0).rotateZ(Math.PI / 2);
  World.lhBeam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffe7b0, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  World.lhBeam.position.set(lh.x, lh.y, lh.z);
  scene.add(World.lhBeam);
}

// knocked-over lamp posts, flying street furniture
const Broken = { lamps: [], small: [] };
function breakLamp(lamp, vx, vz) {
  if (lamp.broken) return;
  lamp.broken = true; lamp.fall = 0;
  lamp.fallDir = Math.atan2(vx, vz);
  Broken.lamps.push(lamp);
  const c = City.circles.find(cc => cc.ref === lamp);
  if (c) c.dead = true;
}
function breakSmall(s, vx, vz, vy = 4) {
  if (!s.alive) return;
  s.alive = false; s.col.dead = true;
  s.vx = vx * 0.8 + rand(-1, 1); s.vz = vz * 0.8 + rand(-1, 1); s.vy = vy; s.y = 0; s.spin = rand(-8, 8); s.t = 0;
  Broken.small.push(s);
  if (s.kind === 'hydrant') FX.hydrant(s.x, s.z);
}
function updateBrokenProps(dt, px, pz) {
  for (let i = Broken.lamps.length - 1; i >= 0; i--) {
    const l = Broken.lamps[i];
    if (l.fall < 1.48) {
      l.vfall = (l.vfall || 0.4) + dt * 4.5;
      l.fall = Math.min(1.48, l.fall + l.vfall * dt);
      const ax = Math.sin(l.fallDir), az = Math.cos(l.fallDir);
      // rotate about the horizontal axis perpendicular to the fall direction
      _q.setFromAxisAngle(_v3.set(az, 0, -ax), l.fall);
      _m4.compose(_s3.set(l.x, 0, l.z), _q, new THREE.Vector3(1, 1, 1));
      const rot = new THREE.Matrix4().makeRotationY(l.h);
      _m4.multiply(rot);
      Inst.lampPole.setMatrixAt(l.i, _m4); Inst.lampHead.setMatrixAt(l.i, _m4);
      Inst.lampPole.instanceMatrix.needsUpdate = Inst.lampHead.instanceMatrix.needsUpdate = true;
      if (l.fall >= 1.48) { setInst(Inst.lampPool, l.i, l.x, -50, l.z, 0); Inst.lampPool.instanceMatrix.needsUpdate = true; }
    } else if (d2(l.x, l.z, px, pz) > 330 * 330) {
      // repaired while nobody is looking
      l.broken = false; l.vfall = 0;
      setInst(Inst.lampPole, l.i, l.x, 0, l.z, l.h); setInst(Inst.lampHead, l.i, l.x, 0, l.z, l.h);
      setInst(Inst.lampPool, l.i, l.x + Math.sin(l.h) * 1.7, 0.05 + (l.i % 7) * 0.002, l.z + Math.cos(l.h) * 1.7, 0);
      Inst.lampPole.instanceMatrix.needsUpdate = Inst.lampHead.instanceMatrix.needsUpdate = Inst.lampPool.instanceMatrix.needsUpdate = true;
      const c = City.circles.find(cc => cc.ref === l); if (c) c.dead = false;
      Broken.lamps.splice(i, 1);
    }
  }
  for (let i = Broken.small.length - 1; i >= 0; i--) {
    const s = Broken.small[i];
    s.t += dt;
    if (s.y > 0 || s.vy > 0) {
      s.vy -= 18 * dt; s.x += s.vx * dt; s.z += s.vz * dt; s.y = Math.max(0, s.y + s.vy * dt);
      if (s.y === 0) { s.vy = 0; s.vx *= 0.5; s.vz *= 0.5; }
      setInst(s.mesh, s.i, s.x, s.y, s.z, s.rot + s.t * s.spin, 1, 1, 1, s.t * s.spin * 0.7, 0);
      s.mesh.instanceMatrix.needsUpdate = true;
    } else if (s.t > 6 && s.t < 7) {
      setInst(s.mesh, s.i, s.x, -20, s.z, 0); s.mesh.instanceMatrix.needsUpdate = true; s.t = 7;
    } else if (s.t > 7 && d2(s.col.x, s.col.z, px, pz) > 330 * 330) {
      // put it back where it stood once the player is far away
      s.x = s.col.x; s.z = s.col.z;
      s.alive = true; s.col.dead = false;
      setInst(s.mesh, s.i, s.x, 0, s.z, s.rot); s.mesh.instanceMatrix.needsUpdate = true;
      Broken.small.splice(i, 1);
    }
  }
}
function updateWorldFx(t) {
  World.groundUniforms.uTime.value = t;
  Tex.waterN.offset.set(t * 0.01, t * 0.006);
  Mats.pondWater.normalMap.offset.set(t * 0.02, -t * 0.013);
  const blink = (t % 1.6) < 0.35;
  Mats.beacon.color.setRGB(blink ? 1.6 : 0.25, blink ? 0.05 : 0.02, blink ? 0.05 : 0.02);
  if (Time.night < 0.2) Mats.beacon.color.setRGB(0.35, 0.05, 0.05);
  World.lhBeam.rotation.y = t * 0.9;
  World.lhBeam.material.opacity = Time.night * 0.16;
}

// hide tree canopies the camera is inside of, so foliage never fills the screen
const Foliage = { hidden: new Set(), cand: [] };
function updateFoliage(cx, cy, cz, tx, tz) {
  const near = new Set();
  if (cy > 0.8 && cy < 14) {
    const x0 = Math.min(cx, tx) - 5, x1 = Math.max(cx, tx) + 5, z0 = Math.min(cz, tz) - 5, z1 = Math.max(cz, tz) + 5;
    Grid.query(x0, z0, x1, z1, Foliage.cand);
    const sx = tx - cx, sz = tz - cz, sl = sx * sx + sz * sz || 1;
    for (const c of Foliage.cand) {
      const t = c.ref;
      if (c.kind !== 'tree' || !t || !t.can) continue;
      const r = (t.kind === 1 ? 3.6 : 2.6) * t.s + 0.6;
      // distance from the canopy to the camera's line of sight
      const k = clamp(((t.x - cx) * sx + (t.z - cz) * sz) / sl, 0, 1);
      const qx = cx + sx * k, qz = cz + sz * k;
      if (d2(t.x, t.z, qx, qz) < r * r || d2(t.x, t.z, cx, cz) < (r + 1) * (r + 1)) near.add(t);
    }
  }
  for (const t of Foliage.hidden) if (!near.has(t)) { setInst(t.can, t.ci, t.x, 0, t.z, t.rot, t.s, t.s, t.s); t.can.instanceMatrix.needsUpdate = true; }
  for (const t of near) if (!Foliage.hidden.has(t)) { setInst(t.can, t.ci, t.x, -50, t.z, 0, 0.001, 0.001, 0.001); t.can.instanceMatrix.needsUpdate = true; }
  Foliage.hidden = near;
}
