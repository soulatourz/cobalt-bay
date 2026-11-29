// ============================================================
// V199: the ice cream van. On dry afternoons Frosty Pete's van works the streets round you: pink and white, a giant
// cone on the roof, its tune tinkling ahead of it. Every so often it pulls in and serves for a bit; wave it down on
// foot (get close as it goes by) and it stops for you. At the hatch on its side, E: a cone, a sundae or a rocket lolly,
// eaten there and then. On your map when it's about.
// ============================================================
const FROSTY = { hours: [11, 19], cruise: 6.5, serve: 22, every: [45, 75], menu: [['A rocket lolly', 2, 5, 'Orange, lemon and lime, in that order.'], ['A cone: two scoops', 3, 8, 'Strawberry and vanilla, a flake stuck in the top.'], ['A sundae with sprinkles', 5, 12, 'Hot fudge, nuts, a cherry. Messy.']] };
// (its tune: a little original melody, on a music box)
const FROSTY_TUNE = [[72, 1], [76, 1], [79, 1], [76, 1], [77, 1], [81, 1], [79, 2], [76, 1], [79, 1], [84, 1], [81, 1], [79, 1], [77, 1], [76, 2], [0, 2]];
const IceCream = {
  van: null, t: 0, tuneT: 0, note: 0,
  open() { const h = Time.hour; return h >= FROSTY.hours[0] && h < FROSTY.hours[1] && Weather.rain < 0.2; },
  update(dt) {
    if (Game.state !== 'play') return;
    const P = Player, v = this.van;
    if (v && (v.removed || v.dead || v.isPlayer)) { if (v.isPlayer) v.frosty = false; this.van = null; }
    if (!this.van) {
      if (this.open() && !Missions.active && (this.t -= dt) <= 0) { this.t = 20; if (!P.vehicle || P.vehicle.speed < 15) this.spawn(); }
      return;
    }
    const d = Math.hypot(v.x - P.x, v.z - P.z);
    if (d > 420 || (!this.open() && d > 120)) { v.remove(); this.van = null; this.t = rand(60, 120); return; }
    const ai = v.ai;
    // (round and round: a new loop when it gets to the end of this one)
    if (ai && ai.arrived) this.route(v);
    // pulling in to serve now and then, or for you waving it down
    if (ai && !(ai.hold > 0)) {
      if ((v.serveIn -= dt) <= 0) { ai.hold = FROSTY.serve; v.serveIn = rand(FROSTY.every[0], FROSTY.every[1]); }
      else if (!P.vehicle && d < 12 && v.speed > 1) { ai.hold = FROSTY.serve; HUD.toast('You wave down the ice cream van'); }
    }
    // the tune, ahead of it
    if (d < 140 && Audio.ready && Audio.tone && (this.tuneT -= dt) <= 0) {
      const [n, len] = FROSTY_TUNE[this.note++ % FROSTY_TUNE.length], vol = 0.06 * clamp(1 - d / 140, 0, 1);
      this.tuneT = 0.16 * len;
      if (n && vol > 0.003) Audio.tone(Audio.ctx.currentTime, 440 * Math.pow(2, (n - 69) / 12), 0.3, vol, 'triangle');
    }
  },
  // somewhere round the block from you, out of sight, already on its way
  spawn() {
    const P = Player;
    for (let k = 0; k < 10; k++) {
      const a = Math.random() * TAU, r = rand(130, 200), n = nearestNode(P.x + Math.cos(a) * r, P.z + Math.sin(a) * r);
      if (!n) continue;
      const x = n[0] * 80, z = n[1] * 80;
      if (Traffic.visible(x, z, 0.6) || /Downtown|Port|Docks|Ironworks|Foundry/.test(districtName(x, z) || '')) continue;
      const nb = nodeNeighbors(n[0], n[1]); if (!nb.length) continue;
      const to = pick(nb), h = Math.atan2((to[0] - n[0]) * 80, (to[1] - n[1]) * 80);
      for (const o of [...Vehicles.list]) if (!o.isPlayer && d2(o.x, o.z, x, z) < 12 * 12) o.remove();
      const v = Vehicles.spawn('van', x + Math.cos(h) * LANE, z - Math.sin(h) * LANE, h, { color: '#f6c8d8' });
      v.frosty = true; v.counted = true; v.drvLook = fillLook({ shirt: '#f2efe6', hat: 'cap' }); v.serveIn = rand(15, 30);
      this.dress(v);
      this.van = v;
      this.route(v, n);
      return;
    }
  },
  route(v, from) {
    const a = from || nearestNode(v.cx, v.cz), P = Player;
    // (toward you, roughly, and on past)
    const b = nearestNode(P.x + rand(-160, 160), P.z + rand(-160, 160)), r = a && b ? gridRoute(a, b) : null;
    if (r && r.length > 1) Traffic.makeRouteAI(v, r, FROSTY.cruise, v.drvLook);
    else { const nb = a ? nodeNeighbors(a[0], a[1]) : []; if (nb.length) Traffic.makeRouteAI(v, [a, pick(nb)], FROSTY.cruise, v.drvLook); }
  },
  // the cone on the roof and the name down the side
  dress(v) {
    const g = new THREE.Group(), y = v.model.roofY || 2.3;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 14).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: 0xd8a860, roughness: 0.8 })); cone.position.y = y + 0.5;
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf2a0b8, roughness: 0.6 })); s1.position.y = y + 1.05;
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf6f0e2, roughness: 0.6 })); s2.position.y = y + 1.4;
    g.add(cone, s1, s2);
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#f6f0e2'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#d8407a'; x.font = '900 64px "Bungee", "Arial Black", Impact'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText("FROSTY PETE'S", 256, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: t })); p.position.set(sd * (v.t.Wd / 2 + 0.02), y - 0.75, -0.3 + v.t.mo); p.rotation.y = sd * Math.PI / 2; g.add(p); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    v.body.add(g);
  },
  // at the hatch (its right side, toward the sidewalk) while it's stopped
  atHatch() {
    const v = this.van, P = Player;
    if (!v || P.vehicle || P.state !== 'foot' || Acts.cur || v.speed > 0.5) return false;
    const [x, z] = v.local(-(v.t.Wd / 2 + 0.8), -0.3);
    return d2(x, z, P.x, P.z) < 1.8 * 1.8;
  },
  promptE(key) { return this.atHatch() ? `${key('E')} Frosty Pete's: ice cream` : null; },
  interact() {
    if (!this.atHatch()) return false;
    const v = this.van; if (v.ai) v.ai.hold = Math.max(v.ai.hold || 0, 12);
    HUD.openShop('custom', { title: "Frosty Pete's", sub: '"What can I get you?"', items: () => FROSTY.menu.map(([name, price, heal, text]) => ({ id: 'ice', name, desc: text, price, keepOpen: false, custom: () => { Meals.standEat({ hand: 'cone', heal, text }); Save.d.icecream = (Save.d.icecream || 0) + 1; } })) });
    return true;
  },
  blips() { const v = this.van; return v && !v.removed ? [{ x: v.x, z: v.z, glyph: '🍦', color: '#f2a0b8', small: true, name: "Frosty Pete's ice cream van", desc: 'Wave it down, or catch it when it pulls in' }] : []; },
};
