// ============================================================
// V142: spray off the tyres on a wet road. Cars going at any pace on wet tarmac throw up a fine mist behind their
// wheels (the rear ones most), more the faster they go and the wetter it is, hanging and drifting back in their wake:
// the haze you drive through behind a truck on the freeway in the rain. Only the cars near you; none off the road,
// none in the dry.
// ============================================================
const SPRAY = { R: 70, min: 7 };
const RoadSpray = {
  n: 0,
  update(dt) {
    if (typeof Weather === 'undefined' || Weather.wet < 0.3 || (World.indoor || 0) > 0.5) return;
    const wet = Math.min(1, (Weather.wet - 0.3) / 0.5) * (0.6 + 0.4 * Weather.rain);
    const cx = camera.position.x, cz = camera.position.z, R2 = SPRAY.R * SPRAY.R;
    for (const v of Vehicles.list) {
      if (v.removed || v.dead || !v.onGround || v.inWater > 0.05 || v.t.air || v.t.boat) continue;
      const sp = Math.abs(v.speed || 0); if (sp < SPRAY.min) continue;
      if ((v.x - cx) ** 2 + (v.z - cz) ** 2 > R2) continue;
      if (typeof onRoad === 'function' && !onRoad(v.x, v.z) && !(v.onDeck)) continue;
      const k = Math.min(1, (sp - SPRAY.min) / 22) * wet;
      // (a puff per wheel now and then: more often the faster)
      const n = Math.random() < k * dt * 20 ? 1 : 0;
      if (!n) continue;
      const sg = (v.fwd || 0) < 0 ? -1 : 1, fx = Math.sin(v.h) * sg, fz = Math.cos(v.h) * sg, hw = (v.t.Wd || v.t.W || 1.8) / 2 - 0.25, hl = v.t.L / 2 - 0.85;
      const big = v.t.L > 6 ? 1.6 : 1;
      for (const [lx, lz, w] of [[hw, -hl, 1], [-hw, -hl, 1], [hw, hl, 0.45], [-hw, hl, 0.45]]) {
        if (Math.random() > w) continue;
        const [x, z] = v.local(lx, lz * sg);
        const c = (0.78 + Math.random() * 0.1) * (typeof Steam !== 'undefined' ? Steam.lightK() : 1);
        // (thrown back off the tread, up a little; it slows in the air and hangs)
        FX.smokeSys.emit(x, v.y + 0.2, z, fx * sp * rand(0.25, 0.45) + rand(-0.6, 0.6), rand(0.3, 1.0), fz * sp * rand(0.25, 0.45) + rand(-0.6, 0.6),
          rand(0.5, 0.9) * big, 0.25, (0.9 + sp * 0.03) * big, c, c + 0.02, c + 0.04, 0.1 + 0.08 * k, 2.6, 0.6);
        this.n++;
      }
    }
  },
};
