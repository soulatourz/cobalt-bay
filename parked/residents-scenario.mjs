
// the residents: each one at a time of day they're out, framed, and a word with them
export async function residents({ ev, shot, step, tp, press }) {
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  const posts = await ev(() => {
    const P = window.__cb.Residents.posts, o = {};
    for (const k in P) {
      const p = P[k], f = v => v === undefined ? undefined : +v.toFixed(1);
      o[k] = p.kind === 'shop' ? { shop: p.shop.name, x: f(p.x), z: f(p.z) } : p.bench ? { kind: p.kind, bench: [f(p.bench.x), f(p.bench.z)] } : p.pts ? { kind: p.kind, pts: p.pts.map(q => q.map(f)) } : { kind: p.kind, x: f(p.x), z: f(p.z) };
    }
    return o;
  });
  console.log('posts', JSON.stringify(posts));
  await ev(() => { const cb = window.__cb; cb.Humans.nearIn = 1e4; cb.Humans.nearOut = 1e4; });
  const visits = [['isaiah', 10], ['isaiah', 12.8], ['jalen', 19.5], ['jalen', 12], ['darius', 23.1], ['darius', 7.2], ['aaliyah', 9], ['aaliyah', 16], ['luis', 11], ['luis', 17], ['sofia', 15], ['camila', 11], ['harpreet', 9.2], ['harpreet', 13], ['priya', 19], ['priya', 23],
    ['grace', 12.7], ['daniel', 7], ['daniel', 16], ['layla', 10], ['layla', 17], ['nina', 10], ['ryan', 10], ['ryan', 17], ['bill', 7.5], ['bill', 10], ['emily', 12]];
  for (const [id, hr] of visits) {
    if (only.length && !only.includes(id)) continue;
    const at = await ev(([id, hr]) => {
      const cb = window.__cb, Rs = cb.Residents;
      cb.Time.hour = hr; Rs.clear();
      for (const r of Rs.list) r.key = Rs.actOf(r.def, hr);
      const R = Rs.list.find(r => r.def.id === id), a = R.def.acts[R.key], P = Rs.posts[a.post];
      const f = Rs.findNow(R) || (P.kind === 'shop' ? { x: P.shop.out.x, z: P.shop.out.z } : null);
      const o = P.kind === 'shop' ? { nx: P.shop.W.nx, nz: P.shop.W.nz } : { nx: 1, nz: 0 };
      return { key: R.key, kind: P.kind, x: f && f.x, z: f && f.z, ...o };
    }, [id, hr]);
    if (at.x === undefined || at.x === null) { console.log(id, hr, 'nowhere', JSON.stringify(at)); continue; }
    // stand off to one side looking away (so they can turn up unseen), give it a moment, then turn round
    const ox = at.kind === 'shop' ? at.nx * 6 : 7, oz = at.kind === 'shop' ? at.nz * 6 : 1.5;
    await tp(at.x + ox, at.z + oz, Math.atan2(ox, oz));
    await ev(() => { const cb = window.__cb; cb.CameraRig.update(1 / 30); });
    await step(3);
    const r = await ev((id) => {
      const cb = window.__cb, R = cb.Residents.list.find(r => r.def.id === id), p = R.p;
      return p && !p.removed ? { st: p.state, x: +p.x.toFixed(1), z: +p.z.toFixed(1), h: +p.h.toFixed(2), tag: p.tag, shop: p.shop && p.shop.name, staff: p.staff, slot: p.slot } : null;
    }, id);
    console.log(id, hr, at.key, at.kind, JSON.stringify(r));
    if (!r) continue;
    // frame them: from a couple of metres in front, at eye height
    await ev((id) => {
      const cb = window.__cb, R = cb.Residents.list.find(r => r.def.id === id), p = R.p, c = cb.camera;
      const sit = p.state === 'sit', a = p.h + 0.35, d = 2.6;
      c.position.set(p.x + Math.sin(a) * d, p.y + (sit ? 1.15 : 1.55), p.z + Math.cos(a) * d); c.fov = 45; c.updateProjectionMatrix(); c.lookAt(p.x, p.y + (sit ? 0.85 : 1.05), p.z);
      document.getElementById('hud').hidden = true;
    }, id);
    await shot(id + '-' + at.key);
    // a word: walk up and press E
    await ev((id) => {
      const cb = window.__cb, R = cb.Residents.list.find(r => r.def.id === id), p = R.p, P = cb.Player;
      const a = p.h; P.place(p.x + Math.sin(a) * 1.6, p.z + Math.cos(a) * 1.6, a + Math.PI); cb.CameraRig.yaw = a;
      document.getElementById('hud').hidden = false;
    }, id);
    await step(0.3);
    const pr = await ev(() => document.getElementById('prompt').textContent);
    await press('KeyE');
    await step(0.6);
    const sub = await ev(() => document.getElementById('subtitle').textContent);
    console.log('  prompt:', JSON.stringify(pr), ' says:', JSON.stringify(sub));
  }
  console.log('met', JSON.stringify(await ev(() => window.__cb.Save.d.residents.met)));
}
