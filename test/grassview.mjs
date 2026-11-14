// ---------- grass with blades (V114): a front yard, a park, a verge, by day; and none indoors ----------
// node test/play.mjs grassview
export async function grassview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 15.5; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.say = () => {}; cb.HUD.toast = () => {}; cb.CameraRig.update = () => {}; const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
  ok('the grass is set up', await ev(() => window.__cb.Grass.on));
  // the picture from above, read back: how much of it is lawn, and the lawn under a house's middle (none)
  const look = async (x, z, y, tx, tz, ty) => {
    await ev(([x, z, y, tx, tz, ty]) => { const cb = window.__cb, c = cb.camera; const g = cb.groundHeight(x, z); cb.Player.place(x, z, 0); c.position.set(x, g + y, z); c.lookAt(tx, cb.groundHeight(tx, tz) + ty, tz); c.updateMatrixWorld(); }, [x, z, y, tx, tz, ty]);
    await step(0.6);
  };
  const capStats = (hx, hz) => ev(([hx, hz]) => {
    const cb = window.__cb, G = cb.Grass, N = G.RES, buf = new Uint16Array(N * N * 4);
    cb.renderer.readRenderTargetPixels(G.rt, 0, 0, N, N, buf);
    const f = cb.THREE.DataUtils.fromHalfFloat;
    let lawn = 0; for (let i = 3; i < buf.length; i += 16) if (f(buf[i]) > 0.3) lawn++;
    const v = new cb.THREE.Vector4(hx, 0, hz, 1).applyMatrix4(G.U.uCapVP.value);
    const px = Math.round((v.x * 0.5 + 0.5) * (N - 1)), py = Math.round((v.y * 0.5 + 0.5) * (N - 1));
    const under = f(buf[(py * N + px) * 4 + 3]);
    return { lawn: +(lawn / (buf.length / 16)).toFixed(3), under: +under.toFixed(2), near: G.near.geometry.instanceCount, far: G.far.geometry.instanceCount };
  }, [hx, hz]);
  // a house in Northridge with a front yard: stand on its lawn, looking along it
  const hs = await ev(() => { const cb = window.__cb; const hs = cb.City.houses.filter(h => h.x1 - h.x0 > 6).sort((a, b) => Math.hypot((a.x0 + a.x1) / 2 - 700, (a.z0 + a.z1) / 2 - 300) - Math.hypot((b.x0 + b.x1) / 2 - 700, (b.z0 + b.z1) / 2 - 300)); const h = hs[0]; return h ? { x0: h.x0, x1: h.x1, z0: h.z0, z1: h.z1 } : null; });
  if (hs) {
    const cx = (hs.x0 + hs.x1) / 2, cz = (hs.z0 + hs.z1) / 2;
    // (the side of the house with the most lawn in front: try each)
    let best = null;
    for (const [x, z, tx, tz] of [[cx, hs.z1 + 4, cx + 6, hs.z1 + 3], [cx, hs.z0 - 4, cx + 6, hs.z0 - 3], [hs.x1 + 4, cz, hs.x1 + 3, cz + 6], [hs.x0 - 4, cz, hs.x0 - 3, cz + 6]]) {
      await look(x, z, 1.6, tx, tz, 0);
      const s = await capStats(cx, cz);
      const loc = await ev(([x, z]) => { const cb = window.__cb, G = cb.Grass, N = G.RES, buf = new Uint16Array(4); const v = new cb.THREE.Vector4(x, 0, z, 1).applyMatrix4(G.U.uCapVP.value); cb.renderer.readRenderTargetPixels(G.rt, Math.round((v.x * 0.5 + 0.5) * (N - 1)), Math.round((v.y * 0.5 + 0.5) * (N - 1)), 1, 1, buf); return +cb.THREE.DataUtils.fromHalfFloat(buf[3]).toFixed(2); }, [x, z]);
      if (!best || loc > best.loc) best = { x, z, tx, tz, s, loc };
    }
    ok('round a house: plenty of lawn in the picture from above, none under the house', best.s.lawn > 0.08 && best.s.under < 0.05, best);
    await look(best.x, best.z, 1.6, best.tx, best.tz, 0);
    const s = await capStats(cx, cz);
    ok('blades are drawn round the camera', s.near > 20 && s.far > 100, s);
    await shot('yard-eye');
    await look(best.x, best.z, 0.55, best.tx, best.tz, 0.05);
    await shot('yard-low');
    if (process.env.GRDBG) {
      for (const m of [4, 5]) { await ev((m) => { window.__cb.Grass.U.uGrDbg.value = m; }, m); await step(0.2); await shot('yard-low-dbg' + m); }
      await ev(() => { const G = window.__cb.Grass; G.U.uGrDbg.value = 0; G.near.receiveShadow = G.far.receiveShadow = false; G.mat.needsUpdate = true; });
      await step(0.3); await shot('yard-low-noshadow');
      await ev(() => { const G = window.__cb.Grass; G.near.receiveShadow = G.far.receiveShadow = true; G.mat.needsUpdate = true; G.U.uCapY.value.x += 0.3; });
      await step(0.3); await shot('yard-low-lift30');
      await ev(() => { const G = window.__cb.Grass; G.U.uCapY.value.x -= 0.3; window.__cb.Atmos && (window.__cb.Atmos.U.uCascDbg.value = 1); });
      await step(0.3); await shot('yard-low-casc');
      await ev(() => { window.__cb.Atmos && (window.__cb.Atmos.U.uCascDbg.value = 0); });
      // what casts shadows round here, low down
      const cast = await ev(([x, z]) => { const out = []; const b = new window.__cb.THREE.Box3(); window.__cb.scene.traverse(o => { if (!o.isMesh || !o.castShadow || o.isInstancedMesh) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.min.y < 0.5 && b.max.y - b.min.y < 3) out.push([o.name || o.type, +b.min.y.toFixed(2), +b.max.y.toFixed(2), o.visible, o.material && o.material.type]); }); return out.slice(0, 20); }, [best.x, best.z]);
      console.log('LOWCASTERS', JSON.stringify(cast));
      await ev(() => { const G = window.__cb.Grass; G.near.receiveShadow = G.far.receiveShadow = true; G.mat.needsUpdate = true; });
    }
    await ev(() => { window.__cb.Grass.U.uGrDbg.value = 0; });
    await look(best.x - 4, best.z + 2, 3.2, best.tx + 2, best.tz, 0);
    await shot('yard-high');
    // indoors: the camera in the middle of the house, looking at the floor
    await ev(([x, z]) => { const cb = window.__cb, c = cb.camera; c.position.set(x, cb.groundHeight(x, z) + 1.5, z); c.lookAt(x + 2, cb.groundHeight(x, z) + 0.2, z + 1); c.updateMatrixWorld(); }, [cx, cz]);
    await step(0.5);
    await shot('house-inside');
  }
  // the park
  const pk = await ev(() => { const P = window.__cb.City.places && window.__cb.City.places.park; return P ? [P.x, P.z] : null; });
  const park = pk || await ev(() => { const cb = window.__cb; return null; });
  if (park) {
    await look(park[0] + 12, park[1] + 12, 1.6, park[0], park[1] + 4, 0);
    await shot('park');
  }
  await ev(() => { const h = document.getElementById('hud'); if (h) h.style.display = ''; });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
