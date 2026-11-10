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
    for (const s of [-1, 1]) { const fin = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 1.0), pale); fin.position.set(s * 3.2, -0.8, 2.6); fin.rotation.z = s * -0.35; fin.rotation.y = s * 0.5; g.add(fin); }
    const stock = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), dark); stock.scale.set(0.8, 0.8, 3.0); stock.position.set(0, 0.2, -8.2); g.add(stock);
    const tail = new THREE.Group(); tail.position.set(0, 0.2, -10.6); g.add(tail);
    for (const s of [-1, 1]) { const fl = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 1.3), dark); fl.position.set(s * 1.45, 0, -0.3); fl.rotation.y = s * 0.35; tail.add(fl); const under = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 1.1), pale); under.position.set(s * 1.45, -0.09, -0.3); under.rotation.y = s * 0.35; tail.add(under); }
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
          if (dBoat > 160) { const a = Math.atan2(bx - w.x, bz - w.z); w.x += Math.sin(a) * rand(30, 70); w.z += Math.cos(a) * rand(30, 70); }
          w.ph = 'surface'; w.t = rand(14, 24); w.blowT = 0.5; w.g.visible = true;
          // (now and then, once a trip, a breach, if it's close enough to see)
          if (!this.breachDone && dBoat < 170 && Math.random() < 0.45) { w.ph = 'breach'; w.t = 3.2; this.breachDone = true; }
          if (dBoat < 220) { this.seen++; HUD.toast(w.ph === 'breach' ? 'A breach! Right out of the water' : pick(['Whale! Over there', 'A blow on the water: there she is', 'Humpback, coming up'])); }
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
  },
  // the blow: a column of spray up from the head, and a whoosh across the water
  blow(w, d) {
    const hx = w.x + Math.sin(w.h) * 5, hz = w.z + Math.cos(w.h) * 5;
    for (let i = 0; i < 26; i++) FX.smokeSys.emit(hx + rand(-0.3, 0.3), WATER_Y + 0.6, hz + rand(-0.3, 0.3), rand(-0.6, 0.6), rand(5, 9), rand(-0.6, 0.6), rand(1.2, 2.2), 0.5, 2.6, 0.9, 0.93, 0.95, 0.55, 1.2, 2.5);
    if (Audio.ready && Audio.ctx && d < 400) { const v = clamp(1 - d / 400, 0, 1); Audio.noise(Audio.ctx.currentTime + d / 340, 1.2, 0.14 * v, 'bandpass', 900, 0.6, 400); }
  },
};
