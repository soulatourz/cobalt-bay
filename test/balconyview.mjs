// ---------- V135: balconies on the apartment blocks: placed, built, the air-conditioners keep off them, a look at a few ----------
// node test/play.mjs balconyview
export async function balconyview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 15.5; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.Save.d.settings.tips = false; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  const info = await ev(() => {
    const B = window.__cb.Balconies, L = B.list;
    return { n: L.length, solid: L.filter(b => b.solid).length, tris: B.tris, slab: !!B.slabMesh, rail: !!B.railMesh, poor: L.filter(b => b.wealth === 0).length, rich: L.filter(b => b.wealth >= 2).length };
  });
  ok('placed: balconies on a good share of the apartment walls', info.n > 800 && info.n < 40000, info);
  ok('both kinds: railings and solid parapets', info.solid > 50 && info.n - info.solid > 200, info);
  ok('built as two city-wide meshes, not too heavy', info.slab && info.rail && info.tris < 900000, info);
  // the air-conditioners keep off the windows with a balcony
  const clash = await ev(() => {
    const cb = window.__cb, ac = cb.City.small.filter(s => s.wall);
    let n = 0;
    for (const b of cb.Balconies.list) {
      const cx = b.ax + b.tx * b.len / 2, cz = b.az + b.tz * b.len / 2;
      const r = Math.atan2(b.nx, b.nz);
      // (on the same wall: facing the same way)
      for (const s of ac) if (Math.cos(s.rot - r) > 0.95 && Math.abs(s.x - cx - b.nx * 0.21) < b.len / 2 && Math.abs(s.z - cz - b.nz * 0.21) < b.len / 2 && s.y > b.y - 0.3 && s.y < b.y + 2.2) n++;
    }
    return { n, ac: ac.length };
  });
  ok('no air-conditioner under a balcony', clash.n === 0 && clash.ac > 100, clash);
  const look = async (name, pred, back = 15, up = 1.7) => {
    const at = await ev(([pred, back, up]) => {
      const cb = window.__cb, f = new Function('b', 'return ' + pred);
      const L = cb.Balconies.list.filter(f); if (!L.length) return null;
      const b = L[Math.floor(L.length * 0.41)];
      const cx = b.ax + b.tx * b.len / 2, cz = b.az + b.tz * b.len / 2, g = cb.groundHeight(cx + b.nx * back, cz + b.nz * back);
      cb.Player.place(cx + b.nx * (back + 2), cz + b.nz * (back + 2), 0);
      cb.CameraRig._u = cb.CameraRig._u || cb.CameraRig.update;
      cb.CameraRig.update = () => { const c = cb.camera; c.position.set(cx + b.nx * back + b.tx * 7, g + up, cz + b.nz * back + b.tz * 7); c.lookAt(cx, b.y + 1.5, cz); };
      return { x: +cx.toFixed(1), z: +cz.toFixed(1), y: +b.y.toFixed(1), solid: b.solid, wealth: b.wealth };
    }, [pred, back, up]);
    await step(1.2);
    await shot(name);
    return at;
  };
  const a = await look('railings', '!b.solid && b.wealth >= 1 && b.y < 12');
  ok('a block with railed balconies to look at', !!a, a);
  const b = await look('parapets', 'b.solid && b.y < 12');
  ok('a block with solid parapets to look at', !!b, b);
  const c = await look('stack-high', '!b.solid && b.y > 14', 24, 9);
  ok('a tall one, stacked up its face', !!c, c);
  await ev(() => { window.__cb.Time.hour = 9; });
  const d = await look('morning', '!b.solid && b.wealth === 0 && b.y < 12');
  ok('in the poorer streets too', !!d, d);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
