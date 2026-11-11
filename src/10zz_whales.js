// ============================================================
// V81: the whales, for the Bay Belle's whale-watching trips (10zp_marina.js). Out past the shelf a few humpbacks
// are passing: they cruise at the surface with their backs showing and blow (a spout of spray with a sound you
// hear across the water), arch and dive with their tails up, come up somewhere else a while later, and now and then
// one breaches: up out of the water almost whole, and back down in a huge splash. A sighting is counted each time
// one comes up near enough to see well.
// ============================================================
const Whales = {
  list: [], seen: 0, mesh: null,
  build() {
    // a humpback: a long dark body with a pale belly, the long pectoral fins, a small dorsal fin, the flukes
    const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x23272c, roughness: 0.55 }), pale = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), dark); body.scale.set(1.7, 1.5, 7.2); g.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), pale); belly.scale.set(1.45, 1.1, 6.0); belly.position.set(0, -0.55, 0.6); g.add(belly);
    const head = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), dark); head.scale.set(1.5, 1.1, 2.4); head.position.set(0, -0.1, 5.6); g.add(head);
    const dors = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 8), dark); dors.position.set(0, 1.5, -2.6); dors.rotation.x = -0.6; g.add(dors);
    // the pectoral fins: very long, narrow, the leading edge knobbly, pale underneath
    const finShape = new THREE.Shape(); finShape.moveTo(0, -0.55);
    for (let k = 0; k <= 10; k++) { const t = k / 10; finShape.lineTo(t * 4.6, 0.5 - t * 0.55 + (k % 2 ? 0.06 : 0) * (1 - t)); }
    finShape.lineTo(4.75, -0.1); finShape.quadraticCurveTo(2.4, -0.55, 0, -0.55);
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2, steps: 1 }).rotateX(Math.PI / 2).translate(0, 0.06, 0);
    for (const s of [-1, 1]) { const fin = new THREE.Mesh(finGeo, pale); fin.scale.x = s; fin.position.set(s * 1.3, -0.8, 3.2); fin.rotation.set(0, s * 0.55, s * -0.35); g.add(fin); }
    // (the knobs on the head, the grooves under the throat)
    for (let k = 0; k < 18; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), dark); const zz = 5.0 + (k % 6) * 0.55, xx = (Math.floor(k / 6) - 1) * 0.45; b.position.set(xx, 0.82 - (zz - 5) * 0.12, zz); g.add(b); }
    for (let k = -4; k <= 4; k++) { const gr = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 4.4), dark); gr.position.set(k * 0.24, -1.62 + Math.abs(k) * 0.06, 4.0); gr.rotation.z = k * 0.12; g.add(gr); }
    const stock = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), dark); stock.scale.set(0.8, 0.8, 3.0); stock.position.set(0, 0.2, -8.2); g.add(stock);
    const tail = new THREE.Group(); tail.position.set(0, 0.2, -10.6); g.add(tail);
    // the flukes: swept back to points, the trailing edge ragged, dark on top and mottled white below
    const fs = new THREE.Shape(); fs.moveTo(0, 0.3); fs.quadraticCurveTo(1.6, 0.25, 2.9, -1.0);
    for (let k = 0; k <= 12; k++) { const t = k / 12; fs.lineTo(2.9 - t * 2.9, -1.0 + Math.sin(t * Math.PI) * 0.45 + (k % 2 ? -0.07 : 0.04)); }
    fs.lineTo(0, -0.35); fs.lineTo(0, 0.3);
    const flGeo = new THREE.ExtrudeGeometry(fs, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, 0.05, 0);
    for (const s of [-1, 1]) { const fl = new THREE.Mesh(flGeo, dark); fl.scale.x = s; tail.add(fl); const under = new THREE.Mesh(flGeo, pale); under.scale.set(s * 0.92, 0.3, 0.92); under.position.y = -0.07; tail.add(under); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.userData.tail = tail;
    return g;
  },
  // the trip's starting: three or four whales out along the far part of the route
  start(R) {
    this.stop();
    this.seen = 0;
    const n = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const u = rand(0.3, 0.7), p = R.curve.getPointAt(u), side = Math.random() < 0.5 ? -1 : 1;
      const g = this.build(); g.visible = false; scene.add(g);
      this.list.push({ g, x: p.x + side * rand(40, 110), z: p.z + rand(-60, 60), h: rand(0, Math.PI * 2), ph: 'deep', t: rand(2, 25), y: -8, breached: false, near: false, sp: rand(1.2, 2.2) });
    }
    this.breachDone = false;
    const h0 = R.curve.getPointAt(0); this.home = { x: h0.x, z: h0.z };
  },
  stop() { for (const w of this.list) scene.remove(w.g); this.list = []; },
  update(dt) {
    if (!this.list.length) return;
    const B = MarinaArt.cruise, bx = B ? B.position.x : Player.x, bz = B ? B.position.z : Player.z;
    for (const w of this.list) {
      w.t -= dt;
      // swimming on: slowly, turning a little
      w.h += Math.sin(Game.time * 0.05 + w.x) * 0.02 * dt;
      w.x += Math.sin(w.h) * w.sp * dt; w.z += Math.cos(w.h) * w.sp * dt;
      const dBoat = Math.hypot(w.x - bx, w.z - bz);
      let y = -8, pitch = 0, tailUp = 0;
      if (w.ph === 'deep') {
        // under: up again somewhere a while later, often closer to the boat
        if (w.t <= 0) {
          // (up somewhere you can see it: 35 to 75 m off the boat, never right under it)
          { const want = rand(35, 75), d0 = Math.hypot(w.x - bx, w.z - bz), a = d0 > 1 ? Math.atan2(w.x - bx, w.z - bz) : rand(0, TAU); const out = !this.home || Math.hypot(bx - this.home.x, bz - this.home.z) > 350; if (out && (d0 > 90 || d0 < 30)) { w.x = bx + Math.sin(a) * want; w.z = bz + Math.cos(a) * want; } }
          const dNow = Math.hypot(w.x - bx, w.z - bz);
          w.ph = 'surface'; w.t = rand(14, 24); w.blowT = 0.5; w.g.visible = true;
          // (now and then, once a trip, a breach, if it's close enough to see)
          if (!this.breachDone && dNow < 170 && Math.random() < 0.45) { w.ph = 'breach'; w.t = 3.2; this.breachDone = true; }
          if (dNow < 220 && dNow > 20) { this.seen++; this.look = { w, t: 5 }; HUD.toast(w.ph === 'breach' ? 'A breach! Right out of the water' : pick(['Whale! Over there', 'A blow on the water: there she is', 'Humpback, coming up'])); }
        }
      } else if (w.ph === 'surface') {
        // at the surface: the back, a blow every so often
        y = -1.2 + Math.sin(Game.time * 0.6 + w.x) * 0.15; pitch = Math.sin(Game.time * 0.4 + w.z) * 0.04;
        if ((w.blowT -= dt) <= 0) { w.blowT = rand(6, 11); this.blow(w, dBoat); }
        if (w.t <= 0) { w.ph = 'dive'; w.t = 4.5; }
      } else if (w.ph === 'dive') {
        // the arch and the flukes going up and under
        const k = 1 - w.t / 4.5;
        y = -1.2 - k * 6; pitch = 0.2 + k * 0.9; tailUp = Math.sin(k * Math.PI) * 1.2;
        if (w.t <= 0) { w.ph = 'deep'; w.t = rand(14, 30); w.g.visible = false; }
      } else if (w.ph === 'breach') {
        // up out of the water, twisting, and down on its back
        const k = 1 - w.t / 3.2;
        y = -10 + Math.sin(k * Math.PI) * 18; pitch = -1.2 + k * 1.6;
        w.g.rotation.z = k * 1.6;
        if (k > 0.75 && !w.splashed) { w.splashed = true; for (let i = 0; i < 6; i++) FX.splash(w.x + rand(-4, 4), WATER_Y, w.z + rand(-6, 6), 4); if (Audio.ready && Audio.ctx) { const v = clamp(1 - dBoat / 300, 0, 1); Audio.noise(Audio.ctx.currentTime + dBoat / 340, 1.6, 0.25 * v, 'lowpass', 500, 0.7, 120); } }
        if (w.t <= 0) { w.ph = 'deep'; w.t = rand(18, 30); w.g.visible = false; w.splashed = false; w.g.rotation.z = 0; }
      }
      w.g.position.set(w.x, WATER_Y + y, w.z);
      w.g.rotation.x = -pitch; w.g.rotation.y = w.h;
      if (w.ph !== 'breach') w.g.rotation.z = 0;
      w.g.userData.tail.rotation.x = -tailUp;
    }
    // everyone on deck turns to look: the view swings round to it (unless you're looking about yourself)
    const L = this.look;
    if (L && Acts.cur && (L.t -= dt) > 0 && L.w.g.visible) {
      const want = Math.atan2(Player.x - L.w.x, Player.z - L.w.z);
      let d = want - CameraRig.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      CameraRig.yaw += d * Math.min(1, dt * 1.6); CameraRig.pitch += (0.04 - CameraRig.pitch) * Math.min(1, dt * 1.2);
    } else if (L && L.t <= 0) this.look = null;
  },
  // the blow: a column of spray up from the head, and a whoosh across the water
  blow(w, d) {
    const hx = w.x + Math.sin(w.h) * 5, hz = w.z + Math.cos(w.h) * 5;
    for (let i = 0; i < 26; i++) FX.smokeSys.emit(hx + rand(-0.3, 0.3), WATER_Y + 0.6, hz + rand(-0.3, 0.3), rand(-0.6, 0.6), rand(5, 9), rand(-0.6, 0.6), rand(1.2, 2.2), 0.5, 2.6, 0.9, 0.93, 0.95, 0.55, 1.2, 2.5);
    if (Audio.ready && Audio.ctx && d < 400) { const v = clamp(1 - d / 400, 0, 1); Audio.noise(Audio.ctx.currentTime + d / 340, 1.2, 0.14 * v, 'bandpass', 900, 0.6, 400); }
  },
};
