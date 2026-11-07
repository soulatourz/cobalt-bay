// ---------- V65, phase 1: the same pictures before and after the refactor, to compare pixel for pixel ----------
// The fingerprints first (test/fingerprint.mjs), then a fixed camera at a few places along the streets and the edges
// of the city (the ground, the street ends at the park and the stadium, the beach, the jetty, the quays, the
// corners), each shot twice: the whole scene, and the ground alone (the street-level, beach and raised ground, the
// curb faces, the sea and the pond: everything else hidden). Nobody about, nothing driving, the clock stopped, so
// two builds that lay the city out the same give the same pixels: compare the folders with tools/shotdiff.py.
// Run it with Math.random seeded, so the boot and the first frames go the same way each time:
//   INITJS='{let a=20261106;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}' \
//     TAG=x node test/play.mjs groundshots
import { fingerprint } from './fingerprint.mjs';

export async function groundshots({ ev, shot, step }) {
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0;
    cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; document.getElementById('hud').hidden = true;
    // (nobody comes, nothing drives, and the ones there go)
    cb.Peds.trySpawn = () => {}; cb.Peds.spawnInView = () => null; cb.CityLife.update = () => {}; cb.Traffic.trySpawn = () => {};
    for (const p of [...cb.Peds.list]) if (!p.removed) p.remove();
    for (const v of [...cb.Vehicles.list]) if (!v.isPlayer && !v.removed) v.remove();
    // (the player out of every view: on the north verge by the wall)
    cb.Player.place(-40, -40, 0);
  });
  await step(1);
  await fingerprint({ ev });
  const C = await ev(() => { const cb = window.__cb, c = cb.City; return { W: 18 * 80, H: 12 * 80, P: 80, JX0: c.places.lighthouse.x - 4, park: (() => { const b = c.blocks.find(b => b.d === 'G' && b.bi === 4 && b.bj === 4); return { cx: (b.x0 + b.x1) / 2, cz: (b.z0 + b.z1) / 2 }; })() }; });
  const { W, H, P, park } = C, JX = C.JX0 + 4;
  // [name, camera, look at]
  const spots = [
    ['downtown-crossing', [8 * P + 34, 26, 4 * P + 30], [8 * P, 0, 4 * P]],
    ['park-street-end', [5 * P - 30, 32, 4 * P - 46], [5 * P, 0, 4 * P + 14]],
    ['park', [park.cx - 70, 45, park.cz - 70], [park.cx, 0, park.cz]],
    ['stadium-street-end', [16 * P + 30, 34, 5 * P - 48], [16 * P, 0, 5 * P + 12]],
    ['stadium-east-end', [17 * P + 40, 30, 6 * P + 30], [17 * P - 4, 0, 6 * P]],
    ['beach', [3 * P, 12, H - 6], [3 * P + 24, 0, H + 60]],
    ['beach-west-corner', [40, 26, H - 40], [-20, 0, H + 20]],
    ['jetty', [JX - 34, 16, H - 12], [JX, 0, H + 70]],
    ['south-quay', [12 * P, 22, H - 24], [12 * P + 30, 0, H + 30]],
    ['quay-corner', [W - 44, 30, H - 34], [W + 18, 0, H + 18]],
    ['east-quay', [W - 26, 22, 7 * P - 10], [W + 28, 0, 7 * P + 14]],
    ['north-west-corner', [44, 26, 44], [-10, 0, -10]],
    ['north-east-corner', [W - 44, 26, 44], [W + 10, 0, -10]],
    ['aerial', [W / 2, 900, H + 520], [W / 2, 0, H / 2]],
  ];
  const cam = (c, l) => ev(([c, l]) => { const cb = window.__cb; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [c, l]);
  for (const [name, c, l] of spots) { await cam(c, l); await shot(name); }
  // the ground alone: the six meshes buildGround adds, in its order (street level, beach, raised, curbs, sea, pond)
  const found = await ev(() => {
    const cb = window.__cb, S = cb.scene, kids = S.children, i = kids.findIndex(m => m.material === cb.World.groundMat);
    const keep = new Set(kids.slice(i, i + 6));
    const full = cb.draw;
    window.__groundOnly = () => {
      const saved = kids.map(o => o.visible);
      for (const o of kids) if (!keep.has(o) && !o.isLight) o.visible = false;
      full();
      kids.forEach((o, k) => { o.visible = saved[k]; });
    };
    cb.draw = window.__groundOnly;
    return { i, sea: kids[i + 4] === cb.World.sea, ground: kids.slice(i, i + 3).every(m => m.material === cb.World.groundMat) };
  });
  console.log('GROUND MESHES', JSON.stringify(found));
  for (const [name, c, l] of spots) { await cam(c, l); await shot('ground-' + name); }
}
