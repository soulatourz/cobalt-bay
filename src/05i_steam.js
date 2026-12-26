// ============================================================
// V144: steam from the street. A few of the manholes in the busy parts of town (Downtown, the Old Quarter, the
// Ironworks and the like, never the quiet residential streets) breathe steam: a slow white plume curling up out of the
// cover and drifting off on the wind, thicker in the cool of the night and the early morning and after rain, thin
// in the heat of the afternoon. The covers are where the street's own drawing puts them (every 37 m down the middle
// of each lane pair, between the junctions). Only the ones near you, and lit for the time of day.
// ============================================================
const STEAM = { R: 75, share: 0.14, every: 0.5 };
const Steam = {
  near: [], t: 0,
  // how much light there is to see it by (the particles aren't lit by the scene): full by day, dim at night
  lightK() { return (1 - 0.55 * Time.night) * (1 - 0.25 * (typeof Weather !== 'undefined' ? Weather.over : 0)); },
  // the manholes near (x, z) that steam: on the streets along x = i P and z = j P, at 37k + 18.5 along, LANE either side
  find(cx, cz) {
    const out = [], R = STEAM.R, hs = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
    const take = (x, z) => {
      if ((x - cx) ** 2 + (z - cz) ** 2 > R * R || hs(x, z) > STEAM.share) return;
      if (typeof onRoad === 'function' && !onRoad(x, z)) return;
      const d = districtAt(x, z), g = DIST[d] ? DIST[d].ground : 1;
      if (g === 1 || g === 7 || g === 8) return;
      // (between the junctions, as the street's drawing has them)
      const ax = Math.abs(x - Math.round(x / P) * P), az = Math.abs(z - Math.round(z / P) * P);
      if ((ax < LANE + 0.1 ? az : ax) < HR + 4.4) return;
      out.push({ x, z, ph: hs(z, x) * 10 });
    };
    for (let i = Math.floor((cx - R) / P); i <= Math.ceil((cx + R) / P); i++) {
      const X = i * P;
      if (Math.abs(X - cx) > R) continue;
      for (let k = Math.floor((cz - R - 18.5) / 37); k <= Math.ceil((cz + R) / 37); k++) for (const s of [-1, 1]) take(X + s * LANE, k * 37 + 18.5);
    }
    for (let j = Math.floor((cz - R) / P); j <= Math.ceil((cz + R) / P); j++) {
      const Z = j * P;
      if (Math.abs(Z - cz) > R) continue;
      for (let k = Math.floor((cx - R - 18.5) / 37); k <= Math.ceil((cx + R) / 37); k++) for (const s of [-1, 1]) take(k * 37 + 18.5, Z + s * LANE);
    }
    return out;
  },
  update(dt) {
    if ((World.indoor || 0) > 0.5 || Game.state !== 'play') return;
    if ((this.t -= dt) <= 0) { this.t = STEAM.every; this.near = this.find(camera.position.x, camera.position.z); }
    if (!this.near.length) return;
    // (more in the cool: night, the early morning, after rain; little in the afternoon heat)
    const h = Time.hour, cool = h < 9 ? 1 : h < 15 ? 0.3 : h < 19 ? 0.45 : 0.9;
    const W = typeof Weather !== 'undefined' ? Weather : { wet: 0, wind: 0.15, windA: 0 };
    const k = Math.min(1, cool + W.wet * 0.4), L = this.lightK();
    const wa = W.windA, wx = Math.sin(wa) * (0.4 + W.wind * 2), wz = Math.cos(wa) * (0.4 + W.wind * 2);
    for (const m of this.near) {
      if (Math.random() > dt * 9 * k) continue;
      const g = groundHeight(m.x, m.z), c = (0.8 + Math.random() * 0.12) * L;
      FX.smokeSys.emit(m.x + rand(-0.25, 0.25), g + 0.05, m.z + rand(-0.25, 0.25), wx * 0.3 + rand(-0.2, 0.2), rand(0.6, 1.2), wz * 0.3 + rand(-0.2, 0.2),
        rand(2.6, 4), 0.35, rand(2.2, 3.4), c, c, c * 1.02, 0.15 * k, 0.25, -0.35, c * 0.95, c * 0.95, c);
      // (the plume leans off with the wind as it rises: the drift is in the velocity, the particle's drag keeps it slow)
    }
  },
};
