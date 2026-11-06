// ============================================================
// Tattoos: ink in people's skin. One atlas of original designs, drawn once at load: four sleeves that wrap all
// the way round an arm, eight pieces for a forearm or an upper arm, twelve small ones for a hand or the neck. A
// person's look says which go where (pickTattoos in 07a_body.js); the body's paint lays them in the skin, under
// whatever they're wearing (07_humanparts.js). An arm is mapped round its own bones: the direction round the limb
// is baked per vertex (0 on the outside, carried through the bend of the elbow without a twist), and the arm
// coordinate runs along it (0 at the shoulder, 0.5 at the elbow, 1 at the wrist, past 1 on the hand).
// ============================================================
const TAT = {
  W: 2048, H: 1024,
  sleeveW: 320, x0: 1280, pieceW: 192, pieceH: 384, small: 128,
  // the names, for the tattoo parlour (index + 1 is the code a look carries)
  sleeves: ['Waves', 'Tribal bands', 'Roses and vines', 'Geometric'],
  pieces: ['Rose', 'Skull', 'Dagger', 'Nautical star', 'Swallow', '"Loyalty" in script', '"Family" in script', 'Heart and banner'],
  smalls: ['Star', 'Swallow', '"Blessed" in script', 'Crown', 'Cross', 'Rose', 'Anchor', 'Diamond', 'Lightning bolt', 'Heart', 'Moon', 'Spider web'],
  // the chest: made from the designs above (a pair below the collarbones, a word across, a rose on the breastbone)
  chests: ['A swallow below each collarbone', '"Family" across the chest', 'A rose on the breastbone', 'A star below each collarbone'],
  // pieces that read down the inside of the forearm (script), the rest sit on the outside
  inside: [6, 7],
  // the third number's fields: [multiplier, how many values]
  F: { neck: [1, 16], hand: [16, 16], hands: [256, 4], legA: [1024, 16], legB: [16384, 16] },
  get(v, f) { const [m, k] = TAT.F[f]; return Math.floor((v || 0) / m) % k; },
  set(v, f, x) { const [m] = TAT.F[f]; return (v || 0) - TAT.get(v, f) * m + x * m; },
};
const Tattoos = {
  texU: { value: null },
  // ---------- the atlas ----------
  init() {
    if (this.texU.value) return;
    const c = document.createElement('canvas'); c.width = TAT.W; c.height = TAT.H;
    const g = c.getContext('2d');
    g.clearRect(0, 0, TAT.W, TAT.H);
    g.lineCap = g.lineJoin = 'round';
    const cell = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(g, w, h); g.restore(); };
    this.sleeveFns().forEach((fn, i) => cell(i * TAT.sleeveW, 0, TAT.sleeveW, TAT.H, fn));
    this.pieceFns().forEach((fn, i) => cell(TAT.x0 + (i % 4) * TAT.pieceW, Math.floor(i / 4) * TAT.pieceH, TAT.pieceW, TAT.pieceH, fn));
    this.smallFns().forEach((fn, i) => cell(TAT.x0 + (i % 6) * TAT.small, 2 * TAT.pieceH + Math.floor(i / 6) * TAT.small, TAT.small, TAT.small, fn));
    const t = new THREE.CanvasTexture(c);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    this.texU.value = t;
    this.canvas = c;
  },
  // ---------- the arms and legs mapped round their bones ----------
  // per vertex: (cos, sin) of the angle round the limb, 0 on the outside (the side away from the body, carried from
  // the upper bone through the bend of the elbow or the knee without a twist); a hand keeps its forearm's frame
  bake(geo, body) {
    const P = geo.attributes.position.array, A = geo.attributes.aux && geo.attributes.aux.array;
    if (!A || !body || !body.bind) return;
    const n = P.length / 3, out = new Float32Array(n * 2);
    const V = (x, y, z) => new THREE.Vector3(x, y, z), at = i => V(body.bind[i][12], body.bind[i][13], body.bind[i][14]);
    // a limb from its three joints (shoulder, elbow, wrist; hip, knee, ankle)
    const limb = k => {
      const S = at(k), E = at(k + 2), Wr = at(k + 4), side = Math.sign(S.x) || 1;
      const du = E.clone().sub(S).normalize(), df = Wr.clone().sub(E).normalize();
      const lat = V(side, 0, 0);
      const e1u = lat.clone().sub(du.clone().multiplyScalar(lat.dot(du))).normalize();
      // the lower bone's: the upper one's carried round the bend (no twist)
      const ax = du.clone().cross(df), s = ax.length(), cth = du.dot(df);
      let e1f = e1u.clone();
      if (s > 1e-5) { ax.multiplyScalar(1 / s); e1f = e1u.clone().multiplyScalar(cth).add(ax.clone().cross(e1u).multiplyScalar(s)).add(ax.clone().multiplyScalar(ax.dot(e1u) * (1 - cth))); }
      e1f.sub(df.clone().multiplyScalar(e1f.dot(df))).normalize();
      return { side, S, E, du, df, e1u, e1f, e2u: e1u.clone().cross(du), e2f: e1f.clone().cross(df) };
    };
    const arms = [limb(5), limb(6)], legs = [limb(11), limb(12)];
    const r = new THREE.Vector3(), p = new THREE.Vector3();
    const ang = (F, upper) => {
      const a = upper ? F.S : F.E, d = upper ? F.du : F.df, e1 = upper ? F.e1u : F.e1f, e2 = upper ? F.e2u : F.e2f;
      r.copy(p).sub(a); r.sub(d.clone().multiplyScalar(r.dot(d)));
      return Math.atan2(r.dot(e2), r.dot(e1));
    };
    for (let i = 0; i < n; i++) {
      const ta = A[i * 4], tl = A[i * 4 + 1];
      let L, t;
      if (ta > -1.5) { L = arms; t = ta; } else if (tl > -1.5) { L = legs; t = tl; } else continue;
      p.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      const F = L[p.x * L[0].side >= 0 ? 0 : 1];
      // (a blend over the joint, where the two bones' angles meet)
      const w = smooth01((t - 0.44) / 0.12), a0 = ang(F, true), a1 = ang(F, false);
      const cx = Math.cos(a0) * (1 - w) + Math.cos(a1) * w, sy = Math.sin(a0) * (1 - w) + Math.sin(a1) * w, l = Math.hypot(cx, sy) || 1;
      out[i * 2] = cx / l; out[i * 2 + 1] = sy / l;
    }
    geo.setAttribute('tat', new THREE.BufferAttribute(out, 2));
  },
  // ---------- a look's tattoos into the four numbers its row carries ----------
  // an arm (the +x one, then the other): sleeve * 100 + upper-arm piece * 10 + forearm piece. The rest: the neck's
  // design + 16 * the hands' + 256 * which hands (1 the +x one, 2 the other, 3 both) + 1024 * the +x calf's piece +
  // 16384 * the other calf's. Then how faded the ink is (0 fresh, 1 old). TAT.get and TAT.set read and write them.
  // The fourth carries how faded (0-9) + 10 * the chest's design + 100 * the upper back's (a look keeps them apart:
  // [arm, arm, rest, faded 0-1, chest, back]).
  pack(L) {
    const t = L && L.tat;
    if (!t) return [0, 0, 0, 0];
    return [t[0] || 0, t[1] || 0, t[2] || 0, Math.round(clamp(t[3] || 0, 0, 1) * 9) + 10 * (t[4] || 0) + 100 * (t[5] || 0)];
  },
  // ---------- drawing ----------
  // a traditional rose, the bloom centred at (cx, cy), radius R: outer petals round a cup with the bud curled in it
  rose(g, cx, cy, R) {
    const I = (c, a) => this.ink(c, a), line = lw => { g.strokeStyle = I('k', 0.95); g.lineWidth = lw; g.stroke(); };
    const lw = Math.max(2.5, R * 0.075);
    g.save(); g.translate(cx, cy);
    // the outer petals: a scalloped round shape, deep red at the edges
    // (scallops from the right side, round the bottom, up the left; then over the top, back to the start)
    g.beginPath();
    const N = 7, A0 = -0.1, A1 = 1.1, P = (a, r) => [Math.cos(a * Math.PI) * R * r, Math.sin(a * Math.PI) * R * r + R * 0.08];
    g.moveTo(...P(A0, 0.9));
    for (let k = 0; k < N; k++) {
      const a1 = A0 + (k + 0.5) / N * (A1 - A0), a2 = A0 + (k + 1) / N * (A1 - A0);
      g.quadraticCurveTo(...P(a1, 1.13), ...P(a2, 0.9));
    }
    g.bezierCurveTo(-R * 0.98, -R * 0.78, R * 0.98, -R * 0.78, ...P(A0, 0.9));
    g.closePath();
    const gr = g.createRadialGradient(0, -R * 0.2, R * 0.1, 0, 0, R * 1.1);
    gr.addColorStop(0, 'rgba(206,58,62,1)'); gr.addColorStop(0.6, I('r', 1)); gr.addColorStop(1, 'rgba(96,12,20,1)');
    g.fillStyle = gr; g.fill(); line(lw * 1.2);
    // the cup: dark inside, the bud curled into it
    g.beginPath(); g.ellipse(0, -R * 0.3, R * 0.6, R * 0.3, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(92,10,18,1)'; g.fill(); line(lw);
    g.beginPath();
    for (let a = 0, first = true; a < Math.PI * 3.4; a += 0.15) { const rr = R * 0.04 + a * R * 0.045, x = Math.cos(a) * rr, y = -R * 0.32 + Math.sin(a) * rr * 0.5; if (first) { g.moveTo(x, y); first = false; } else g.lineTo(x, y); }
    line(lw * 0.8);
    // the front petal folding over the cup's lip, catching the light
    g.beginPath(); g.moveTo(-R * 0.66, -R * 0.24); g.bezierCurveTo(-R * 0.4, R * 0.18, R * 0.4, R * 0.18, R * 0.66, -R * 0.24); g.bezierCurveTo(R * 0.36, -R * 0.02, -R * 0.36, -R * 0.02, -R * 0.66, -R * 0.24);
    g.fillStyle = 'rgba(222,84,84,1)'; g.fill(); line(lw * 0.9);
    // petal lines down the sides
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * R * 0.62, -R * 0.1); g.quadraticCurveTo(s * R * 0.7, R * 0.45, s * R * 0.2, R * 0.75); line(lw * 0.7); }
    g.restore();
  },
  // a swallow in flight, facing left, about 200 x 150 at scale 1
  swallow(g, fill = true) {
    const I = (c, a) => this.ink(c, a), line = lw => { g.strokeStyle = I('k', 0.95); g.lineWidth = lw; g.stroke(); };
    // the far wing (up and back), the near wing (down and back)
    g.beginPath(); g.moveTo(-14, -8); g.bezierCurveTo(10, -40, 40, -70, 78, -78); g.bezierCurveTo(56, -52, 40, -26, 22, -4); g.closePath();
    g.fillStyle = fill ? I('b', 0.95) : I('k', 0.92); g.fill(); line(4);
    // the body and the forked tail
    g.beginPath(); g.moveTo(-62, -2);
    g.bezierCurveTo(-56, -16, -30, -16, -10, -10); g.bezierCurveTo(14, -6, 36, -2, 56, 2);
    g.lineTo(104, -14); g.lineTo(72, 12); g.lineTo(106, 30); g.lineTo(52, 20);
    g.bezierCurveTo(30, 22, -10, 22, -40, 14); g.bezierCurveTo(-54, 10, -62, 6, -62, -2); g.closePath();
    g.fillStyle = fill ? I('b', 0.95) : I('k', 0.92); g.fill(); line(4);
    if (fill) {
      // a red throat and a pale belly
      g.beginPath(); g.moveTo(-58, 4); g.bezierCurveTo(-50, 16, -34, 18, -26, 12); g.bezierCurveTo(-36, 6, -48, 2, -58, 4); g.fillStyle = I('r', 0.95); g.fill(); line(3);
      g.beginPath(); g.moveTo(-26, 12); g.bezierCurveTo(-6, 20, 20, 20, 44, 16); g.bezierCurveTo(20, 10, -6, 8, -26, 12); g.fillStyle = 'rgba(236,226,206,0.9)'; g.fill(); line(2.5);
    }
    g.beginPath(); g.moveTo(-8, 6); g.bezierCurveTo(10, 30, 26, 58, 30, 84); g.bezierCurveTo(14, 60, -6, 36, -22, 12); g.closePath();
    g.fillStyle = fill ? I('b', 0.85) : I('k', 0.92); g.fill(); line(4);
    // the eye and the beak
    g.beginPath(); g.arc(-48, -4, 3.2, 0, Math.PI * 2); g.fillStyle = fill ? 'rgba(240,236,226,1)' : 'rgba(0,0,0,0)'; g.fill();
    g.beginPath(); g.moveTo(-62, -3); g.lineTo(-74, 0); g.lineTo(-62, 3); g.fillStyle = I('k', 0.95); g.fill();
  },
  // inks: a blue-black, red, green, yellow, blue, teal
  ink(c, a = 1) { const k = { k: [34, 38, 46], r: [172, 34, 40], g: [40, 108, 62], y: [214, 160, 40], b: [36, 74, 132], t: [30, 100, 108] }[c]; return `rgba(${k[0]},${k[1]},${k[2]},${a})`; },
  sleeveFns() {
    const I = (c, a) => this.ink(c, a);
    // (a sleeve wraps round the arm: anything that crosses its left or right edge is drawn again on the other side)
    const wrap = (g, w, fn) => { for (const dx of [-w, 0, w]) { g.save(); g.translate(dx, 0); fn(); g.restore(); } };
    const SY = 1.3;   // the cell is stretched along the arm: this keeps circles round on the skin
    return [
      // 1. waves: rows of scalloped waves in blue-black, cloud scrolls at the shoulder and the wrist, a red sun
      (g, w, h) => {
        const band = (y0, y1) => {
          const r = 34;
          for (let row = 0, y = y0; y < y1 + r; row++, y += r * 0.62 * SY) {
            for (let x = (row % 2) * r; x < w + r * 2; x += r * 2) {
              wrap(g, w, () => {
                g.save(); g.translate(x, y); g.scale(1, SY);
                for (let k = 0; k < 4; k++) {
                  const rr = r * (1 - k * 0.24);
                  g.beginPath(); g.arc(0, 0, rr, Math.PI, 0); g.lineTo(rr, 0.01); g.closePath();
                  g.fillStyle = k % 2 ? 'rgba(0,0,0,0)' : I('b', 0.85 - k * 0.12);
                  if (k % 2) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.9)'; g.fill(); g.restore(); }
                  else g.fill();
                }
                g.restore();
              });
            }
          }
        };
        band(300, 820);
        // cloud scrolls: spirals with tails
        const scroll = (x, y, s, dir) => wrap(g, w, () => {
          g.save(); g.translate(x, y); g.scale(dir * s, s * SY);
          g.strokeStyle = I('k', 0.95); g.lineWidth = 7 / s;
          g.beginPath();
          for (let a = 0; a < Math.PI * 3.2; a += 0.12) { const rr = 4 + a * 5.2; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (a === 0) g.moveTo(px, py); else g.lineTo(px, py); }
          g.stroke();
          g.beginPath(); g.moveTo(52, 6); g.bezierCurveTo(80, 30, 120, 10, 150, 26); g.stroke();
          g.fillStyle = I('k', 0.25); g.beginPath(); g.ellipse(70, 22, 70, 16, 0.1, 0, Math.PI * 2); g.fill();
          g.restore();
        });
        for (let k = 0; k < 4; k++) scroll(40 + k * 80, 120 + (k % 2) * 70, 0.9, k % 2 ? -1 : 1);
        for (let k = 0; k < 4; k++) scroll(20 + k * 80, 900 + (k % 2) * 60, 0.75, k % 2 ? 1 : -1);
        // the sun, half behind the waves
        g.save(); g.translate(160, 290); g.scale(1, SY);
        g.fillStyle = I('r', 0.92); g.beginPath(); g.arc(0, 0, 62, 0, Math.PI * 2); g.fill();
        g.strokeStyle = I('k', 0.9); g.lineWidth = 5; g.stroke();
        g.restore();
        // a fade at both ends so the sleeve finishes softly
        g.save(); g.globalCompositeOperation = 'destination-out';
        let gr = g.createLinearGradient(0, 0, 0, 60); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, 60);
        gr = g.createLinearGradient(0, h - 50, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, h - 50, w, 50);
        g.restore();
      },
      // 2. tribal bands: solid bands, rows of shark teeth, spearheads and dots, round the arm from shoulder to wrist
      (g, w, h) => {
        g.fillStyle = I('k', 0.95);
        const solid = (y, t) => g.fillRect(0, y, w, t);
        const teeth = (y, s, up) => { g.beginPath(); for (let x = 0; x <= w; x += s) { g.moveTo(x, y); g.lineTo(x + s / 2, y + (up ? -s * 0.9 : s * 0.9) * SY); g.lineTo(x + s, y); } g.fill(); };
        const spears = (y, s) => { for (let x = s / 2; x < w; x += s) { g.beginPath(); g.moveTo(x, y - s * SY); g.lineTo(x + s * 0.32, y); g.lineTo(x, y + s * SY); g.lineTo(x - s * 0.32, y); g.closePath(); g.fill(); } };
        const dots = (y, s) => { for (let x = s / 2; x < w; x += s) { g.beginPath(); g.arc(x, y, s * 0.18, 0, Math.PI * 2); g.fill(); } };
        const zig = (y, s) => { g.lineWidth = 6; g.strokeStyle = I('k', 0.95); g.beginPath(); for (let x = 0, k = 0; x <= w + s; x += s / 2, k++) g.lineTo(x, y + (k % 2 ? s * 0.4 * SY : 0)); g.stroke(); };
        let y = 40;
        solid(y, 26); y += 26; teeth(y, 32, false); y += 70;
        spears(y, 26); y += 60; dots(y, 32); y += 30; solid(y, 14); y += 14; teeth(y, 24, false); y += 60;
        zig(y, 40); y += 50; zig(y, 40); y += 50;
        solid(y, 34); y += 34; teeth(y + 46, 46, true); y += 70;
        spears(y + 20, 34); y += 100; solid(y, 10); y += 30; dots(y, 26); y += 26;
        teeth(y, 28, false); y += 50; solid(y, 18); y += 60;
        zig(y, 30); y += 40; spears(y + 10, 22); y += 70; teeth(y + 34, 34, true); y += 34; solid(y, 30);
      },
      // 3. roses and vines: a thorny vine spiralling down the arm, leaves along it, three roses on it
      (g, w, h) => {
        const vine = t => [w * (t * 1.6 % 1), 40 + t * (h - 100)];
        g.strokeStyle = I('k', 0.95); g.lineWidth = 7;
        wrap(g, w, () => {
          g.beginPath();
          for (let t = 0; t <= 1.0001; t += 0.004) { const [x, y] = vine(t); const prev = vine(Math.max(0, t - 0.004)); if (t === 0 || Math.abs(x - prev[0]) > w / 2) g.moveTo(x, y); else g.lineTo(x, y); }
          g.stroke();
        });
        // thorns and leaves along it
        for (let t = 0.03; t < 1; t += 0.045) {
          const [x, y] = vine(t), leaf = Math.round(t * 22) % 3 === 0;
          wrap(g, w, () => {
            g.save(); g.translate(x, y); g.scale(1, SY);
            if (leaf) {
              const s = t * 97 % 2 < 1 ? 1 : -1;
              g.rotate(s * 0.9);
              g.fillStyle = I('g', 0.85); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(20, -14, 44, 0); g.quadraticCurveTo(20, 14, 0, 0); g.fill();
              g.strokeStyle = I('k', 0.9); g.lineWidth = 3; g.stroke();
              g.beginPath(); g.moveTo(2, 0); g.lineTo(40, 0); g.stroke();
            } else {
              g.fillStyle = I('k', 0.95); g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, -15); g.lineTo(5, 0); g.fill();
            }
            g.restore();
          });
        }
        const rose = (cx, cy, R) => wrap(g, w, () => { g.save(); g.translate(cx, cy); g.scale(1, SY); this.rose(g, 0, 0, R); g.restore(); });
        rose(vine(0.18)[0], vine(0.18)[1], 46);
        rose(vine(0.52)[0], vine(0.52)[1], 40);
        rose(vine(0.84)[0], vine(0.84)[1], 34);
        // dotwork shading behind, fading out
        for (let k = 0; k < 2600; k++) {
          const t = Math.random(), [x, y] = vine(t), dx = (Math.random() - 0.5) * 90, dy = (Math.random() - 0.5) * 70;
          const d = Math.hypot(dx, dy) / 60;
          if (Math.random() < d) continue;
          g.fillStyle = I('k', 0.55); g.beginPath(); g.arc((x + dx + w) % w, y + dy, 1.6, 0, Math.PI * 2); g.fill();
        }
      },
      // 4. geometric: a mandala at the shoulder and one at the elbow, triangles and fine lines between, dotwork
      (g, w, h) => {
        g.strokeStyle = I('k', 0.95); g.fillStyle = I('k', 0.95);
        const mandala = (cx, cy, R) => wrap(g, w, () => {
          g.save(); g.translate(cx, cy); g.scale(1, SY);
          g.lineWidth = 3;
          for (const rr of [R, R * 0.72, R * 0.46, R * 0.2]) { g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke(); }
          for (let k = 0; k < 16; k++) {
            const a = k / 16 * Math.PI * 2;
            g.save(); g.rotate(a);
            g.beginPath(); g.moveTo(R * 0.46, 0); g.quadraticCurveTo(R * 0.6, R * 0.12, R * 0.72, 0); g.quadraticCurveTo(R * 0.6, -R * 0.12, R * 0.46, 0); g.stroke();
            g.beginPath(); g.moveTo(R * 0.72, 0); g.lineTo(R * 0.98, R * 0.09); g.lineTo(R * 0.98, -R * 0.09); g.closePath(); g.fill();
            g.beginPath(); g.arc(R * 0.33, 0, 2.6, 0, Math.PI * 2); g.fill();
            g.restore();
          }
          g.beginPath(); g.arc(0, 0, R * 0.1, 0, Math.PI * 2); g.fill();
          g.restore();
        });
        mandala(w * 0.5, 170, 118);
        mandala(w * 0.5, 512, 100);
        // fine-line bands, triangles in rows, dotwork that thins toward the wrist
        g.lineWidth = 3;
        for (const y of [330, 345, 680, 695, 900]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
        for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 360); g.lineTo(x + 20, 360 + 30 * SY); g.lineTo(x + 40, 360); g.stroke(); }
        for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 665); g.lineTo(x + 20, 665 - 30 * SY); g.lineTo(x + 40, 665); g.closePath(); g.fill(); }
        for (let k = 0; k < 3200; k++) {
          const x = Math.random() * w, y = 705 + Math.random() * 190, p = 1 - (y - 705) / 190;
          if (Math.random() > p) continue;
          g.beginPath(); g.arc(x, y, 1.7, 0, Math.PI * 2); g.fill();
        }
        for (let x = 20; x < w; x += 40) { g.beginPath(); g.moveTo(x, 905); g.lineTo(x, 905 + 50 * (0.5 + 0.5 * Math.sin(x * 0.2))); g.stroke(); }
      },
    ];
  },
  pieceFns() {
    const I = (c, a) => this.ink(c, a);
    const out = (g, lw = 5) => { g.strokeStyle = I('k', 0.95); g.lineWidth = lw; g.stroke(); };
    const script = (word, size) => (g, w, h) => {
      g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2);
      g.font = `${size}px Pacifico, "Brush Script MT", cursive`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = I('k', 0.95); g.fillText(word, 0, 0, h * 0.92);
      g.restore();
    };
    return [
      // 1. a rose: the bloom, two leaves, a short stem
      (g, w, h) => {
        const cx = w / 2, cy = h * 0.38, R = w * 0.36;
        g.strokeStyle = I('k', 0.95); g.lineWidth = 6;
        g.beginPath(); g.moveTo(cx, cy + R * 0.8); g.bezierCurveTo(cx - 10, cy + R * 1.8, cx + 12, cy + R * 2.4, cx - 4, h * 0.92); g.stroke();
        for (const s of [-1, 1]) {
          g.save(); g.translate(cx + s * 6, cy + R * 1.5); g.rotate(s * -0.6);
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 26, -22, s * 58, 0); g.quadraticCurveTo(s * 26, 22, 0, 0);
          g.fillStyle = I('g', 0.9); g.fill(); out(g, 4);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 52, 0); out(g, 2.5);
          g.restore();
        }
        this.rose(g, cx, cy, R);
      },
      // 2. a skull, black and grey
      (g, w, h) => {
        const cx = w / 2, cy = h * 0.42;
        const sh = g.createRadialGradient(cx - 10, cy - 30, 10, cx, cy, 90);
        sh.addColorStop(0, I('k', 0.08)); sh.addColorStop(1, I('k', 0.55));
        g.beginPath(); g.ellipse(cx, cy - 20, 72, 80, 0, Math.PI * 0.9, Math.PI * 2.1); g.lineTo(cx + 52, cy + 52); g.lineTo(cx + 34, cy + 64); g.lineTo(cx - 34, cy + 64); g.lineTo(cx - 52, cy + 52); g.closePath();
        g.fillStyle = sh; g.fill(); out(g, 6);
        // the jaw
        g.beginPath(); g.moveTo(cx - 40, cy + 70); g.quadraticCurveTo(cx, cy + 128, cx + 40, cy + 70); g.closePath(); g.fillStyle = I('k', 0.3); g.fill(); out(g, 5);
        for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(cx + k * 11, cy + 62); g.lineTo(cx + k * 11, cy + 86); out(g, 3); }
        // the sockets and the nose
        g.fillStyle = I('k', 0.97);
        for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 30, cy + 4, 22, 25, s * 0.2, 0, Math.PI * 2); g.fill(); }
        g.beginPath(); g.moveTo(cx, cy + 30); g.lineTo(cx - 10, cy + 50); g.lineTo(cx + 10, cy + 50); g.closePath(); g.fill();
        // a crack, and the shading at the temples
        g.beginPath(); g.moveTo(cx + 20, cy - 92); g.lineTo(cx + 12, cy - 68); g.lineTo(cx + 24, cy - 56); g.lineTo(cx + 16, cy - 40); out(g, 3);
      },
      // 3. a dagger through a banner
      (g, w, h) => {
        const cx = w / 2;
        g.beginPath(); g.moveTo(cx, h * 0.95); g.lineTo(cx - 18, h * 0.42); g.lineTo(cx + 18, h * 0.42); g.closePath();
        const bl = g.createLinearGradient(cx - 18, 0, cx + 18, 0); bl.addColorStop(0, I('k', 0.15)); bl.addColorStop(0.5, I('k', 0.05)); bl.addColorStop(0.51, I('k', 0.45)); bl.addColorStop(1, I('k', 0.6));
        g.fillStyle = bl; g.fill(); out(g, 5);
        g.beginPath(); g.moveTo(cx, h * 0.44); g.lineTo(cx, h * 0.9); out(g, 2.5);
        g.beginPath(); g.roundRect(cx - 58, h * 0.38, 116, 18, 8); g.fillStyle = I('y', 0.95); g.fill(); out(g, 4.5);
        g.beginPath(); g.roundRect(cx - 12, h * 0.17, 24, h * 0.21, 6); g.fillStyle = I('k', 0.85); g.fill(); out(g, 4);
        for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(cx - 12, h * 0.19 + k * 13); g.lineTo(cx + 12, h * 0.19 + k * 13 + 8); g.strokeStyle = 'rgba(200,200,200,0.5)'; g.lineWidth = 2; g.stroke(); }
        g.beginPath(); g.arc(cx, h * 0.14, 16, 0, Math.PI * 2); g.fillStyle = I('y', 0.95); g.fill(); out(g, 4.5);
        // drops of blood off the point
        g.fillStyle = I('r', 0.95);
        for (const [dy, s] of [[0.86, 7], [0.92, 5]]) { g.beginPath(); g.ellipse(cx + 22, h * dy, s * 0.7, s, 0, 0, Math.PI * 2); g.fill(); }
      },
      // 4. a nautical star: five points, each half black, half red
      (g, w, h) => {
        const cx = w / 2, cy = h / 2, R = w * 0.44, r = R * 0.42;
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI / 2 + k * Math.PI * 2 / 5, ap = a + Math.PI / 5, am = a - Math.PI / 5;
          const tip = [cx + Math.cos(a) * R, cy + Math.sin(a) * R * 1.5], L = [cx + Math.cos(am) * r, cy + Math.sin(am) * r * 1.5], Rr = [cx + Math.cos(ap) * r, cy + Math.sin(ap) * r * 1.5];
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(...L); g.lineTo(...tip); g.closePath(); g.fillStyle = I('k', 0.95); g.fill(); out(g, 4);
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(...tip); g.lineTo(...Rr); g.closePath(); g.fillStyle = I('r', 0.95); g.fill(); out(g, 4);
        }
      },
      // 5. a swallow in flight
      (g, w, h) => { g.save(); g.translate(w / 2 - 2, h / 2); g.rotate(-Math.PI / 2 + 0.35); g.scale(0.92, 0.92); this.swallow(g, true); g.restore(); },
      // 6, 7. script down the inside of the forearm
      script('Loyalty', 74),
      script('Family', 80),
      // 8. a heart with a banner across it
      (g, w, h) => {
        const cx = w / 2, cy = h / 2;
        g.save(); g.translate(cx, cy); g.scale(1, 1.25);
        g.beginPath(); g.moveTo(0, 60); g.bezierCurveTo(-90, 0, -60, -70, 0, -34); g.bezierCurveTo(60, -70, 90, 0, 0, 60); g.closePath();
        const gr = g.createRadialGradient(-20, -30, 6, 0, 0, 80); gr.addColorStop(0, I('r', 1)); gr.addColorStop(1, 'rgba(110,14,22,1)');
        g.fillStyle = gr; g.fill(); out(g, 6);
        g.beginPath(); g.moveTo(-86, -6); g.lineTo(86, -6); g.lineTo(78, 10); g.lineTo(86, 26); g.lineTo(-86, 26); g.lineTo(-78, 10); g.closePath();
        g.fillStyle = 'rgba(232,226,210,0.0)'; out(g, 4.5);
        g.fillStyle = I('k', 0.95); g.font = '700 28px Oswald, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MOM', 0, 11);
        g.restore();
      },
    ];
  },
  smallFns() {
    const I = (c, a) => this.ink(c, a);
    const out = (g, lw = 4) => { g.strokeStyle = I('k', 0.95); g.lineWidth = lw; g.stroke(); };
    const star = (g, cx, cy, R, fill) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? R * 0.42 : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } out(g, 3.5); };
    return [
      // a star
      (g, w, h) => star(g, w / 2, h / 2, w * 0.42, I('k', 0.92)),
      // a swallow
      (g, w, h) => { g.save(); g.translate(w / 2 - 4, h / 2 + 2); g.scale(0.56, 0.56); g.rotate(0.25); this.swallow(g, false); g.restore(); },
      // "Blessed"
      (g, w, h) => { g.font = '34px Pacifico, "Brush Script MT", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = I('k', 0.95); g.fillText('Blessed', w / 2, h / 2, w * 0.94); },
      // a crown
      (g, w, h) => { g.beginPath(); g.moveTo(w * 0.14, h * 0.72); g.lineTo(w * 0.1, h * 0.3); g.lineTo(w * 0.32, h * 0.5); g.lineTo(w * 0.5, h * 0.22); g.lineTo(w * 0.68, h * 0.5); g.lineTo(w * 0.9, h * 0.3); g.lineTo(w * 0.86, h * 0.72); g.closePath(); g.fillStyle = I('k', 0.9); g.fill(); out(g); for (const x of [0.1, 0.5, 0.9]) { g.beginPath(); g.arc(w * x, h * (x === 0.5 ? 0.18 : 0.26), 6, 0, Math.PI * 2); g.fill(); } },
      // a cross
      (g, w, h) => { g.beginPath(); g.rect(w * 0.44, h * 0.12, w * 0.12, h * 0.78); g.rect(w * 0.26, h * 0.32, w * 0.48, h * 0.12); g.fillStyle = I('k', 0.92); g.fill(); },
      // a small rose
      (g, w, h) => { const cx = w / 2, cy = h * 0.44, R = w * 0.3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * R * 0.5, cy + R * 0.7); g.quadraticCurveTo(cx + s * R * 1.3, cy + R * 0.7, cx + s * R * 1.55, cy + R * 1.45); g.quadraticCurveTo(cx + s * R * 0.9, cy + R * 1.4, cx + s * R * 0.5, cy + R * 0.7); g.fillStyle = I('g', 0.9); g.fill(); out(g, 3); } this.rose(g, cx, cy, R); },
      // an anchor
      (g, w, h) => { g.strokeStyle = I('k', 0.95); g.lineWidth = 9; g.beginPath(); g.moveTo(w / 2, h * 0.2); g.lineTo(w / 2, h * 0.85); g.stroke(); g.beginPath(); g.arc(w / 2, h * 0.52, w * 0.32, 0.25, Math.PI - 0.25); g.stroke(); g.beginPath(); g.moveTo(w * 0.3, h * 0.32); g.lineTo(w * 0.7, h * 0.32); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h * 0.13, 9, 0, Math.PI * 2); g.stroke(); },
      // a diamond
      (g, w, h) => { g.beginPath(); g.moveTo(w * 0.2, h * 0.38); g.lineTo(w * 0.34, h * 0.2); g.lineTo(w * 0.66, h * 0.2); g.lineTo(w * 0.8, h * 0.38); g.lineTo(w / 2, h * 0.84); g.closePath(); g.fillStyle = I('t', 0.55); g.fill(); out(g); g.beginPath(); g.moveTo(w * 0.2, h * 0.38); g.lineTo(w * 0.8, h * 0.38); g.moveTo(w * 0.42, h * 0.2); g.lineTo(w * 0.36, h * 0.38); g.lineTo(w / 2, h * 0.84); g.lineTo(w * 0.64, h * 0.38); g.lineTo(w * 0.58, h * 0.2); out(g, 3); },
      // a lightning bolt
      (g, w, h) => { g.beginPath(); g.moveTo(w * 0.58, h * 0.08); g.lineTo(w * 0.3, h * 0.54); g.lineTo(w * 0.5, h * 0.54); g.lineTo(w * 0.4, h * 0.92); g.lineTo(w * 0.72, h * 0.42); g.lineTo(w * 0.52, h * 0.42); g.closePath(); g.fillStyle = I('y', 0.95); g.fill(); out(g); },
      // a heart
      (g, w, h) => { g.save(); g.translate(w / 2, h / 2); g.beginPath(); g.moveTo(0, 38); g.bezierCurveTo(-60, 0, -40, -46, 0, -22); g.bezierCurveTo(40, -46, 60, 0, 0, 38); g.closePath(); g.fillStyle = I('r', 0.95); g.fill(); out(g); g.restore(); },
      // a crescent moon
      (g, w, h) => { g.beginPath(); g.arc(w / 2, h / 2, w * 0.36, 0, Math.PI * 2); g.fillStyle = I('k', 0.92); g.fill(); g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(w * 0.62, h * 0.42, w * 0.3, 0, Math.PI * 2); g.fill(); g.restore(); },
      // a spider web (an elbow classic, small here)
      (g, w, h) => { g.strokeStyle = I('k', 0.95); g.lineWidth = 3; const cx = w * 0.15, cy = h * 0.15; for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * h); g.stroke(); } for (let r = 22; r < w; r += 22) { g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2, a0 = (k - 0.5) / 6 * Math.PI / 2; if (k === 0) g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else g.quadraticCurveTo(cx + Math.cos(a0) * r * 0.86, cy + Math.sin(a0) * r * 0.86, cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.stroke(); } },
    ];
  },
};
