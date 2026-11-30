// ---------- V228: metal detecting on Sandline beach ----------
// node test/play.mjs detectview
export async function detectview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.Save.d.settings.tips = false; cb.Time.hour = 10; cb.Save.d.cash = 2000; cb.Save.d.bank = 0; });
  // the cart, and buying a detector
  const a = await ev(() => {
    const cb = window.__cb, D = cb.Detect, C = D.cart; if (!C) return null;
    cb.Player.place(C.x, C.z + 1.6, Math.PI);
    D.update(0.016);
    const r = { cart: true, x: Math.round(C.x), finds: D.finds.length, onSand: D.finds.every(f => D.sand(f.x, f.z)), kinds: [...new Set(D.finds.map(f => f.f[3]))], at: D.atCart(), p1: D.promptE(k => `[${k}]`) };
    r.noN = D.key('KeyN');
    const c0 = cb.Save.d.cash; D.interact(); r.paid = c0 - cb.Save.d.cash; r.has = D.S().has; r.p2 = D.promptE(k => `[${k}]`);
    return r;
  });
  ok('the Beachcomber\'s cart at the top of Sandline beach sells a metal detector; a day\'s finds lie under the dry sand', a && a.at && a.finds >= 20 && a.onSand && a.kinds.includes('junk') && /detector/.test(a.p1) && !a.noN && a.paid === 120 && a.has, a);
  // out on the sand: N gets it out; the signal climbs as you close in on something
  const b = await ev(() => {
    const cb = window.__cb, D = cb.Detect, PL = cb.Player;
    const f = D.finds.filter(f => !f.dug).sort((p, q) => Math.abs(p.z - (cb.BEACH_Z0 + 12)) - Math.abs(q.z - (cb.BEACH_Z0 + 12)))[0];
    D.target = f;
    // 5 m short of it, facing it
    PL.place(f.x - 5.8, f.z, Math.PI / 2);
    const r = { key: D.key('KeyN'), out: D.out };
    D.update(0.016); r.far = +D.sig.toFixed(2);
    PL.place(f.x - 3.3, f.z, Math.PI / 2); D.update(0.016); r.mid = +D.sig.toFixed(2);
    PL.place(f.x - 0.8, f.z, Math.PI / 2); D.update(0.016); r.over = +D.sig.toFixed(2); r.near = D.near === f; r.prompt = D.promptE(k => `[${k}]`);
    r.panel = document.getElementById('mission') ? !document.getElementById('mission').hidden : null;
    return r;
  });
  ok('N gets it out on the sand; the signal climbs as you close in and holds right over it, with a prompt to dig', b.key && b.out && b.far < b.mid && b.mid < b.over && b.over === 1 && b.near && /Dig/.test(b.prompt), b);
  await step(0.6);
  await ev(() => { const cb = window.__cb, PL = cb.Player; cb.CameraRig.yaw = PL.h + Math.PI + 0.8; cb.CameraRig.pitch = 0.12; });
  await step(0.6);
  await shot('detect-sweep');
  // E digs: on your knees, then whatever it was
  const c0 = await ev(() => { const cb = window.__cb, D = cb.Detect, S = D.S(); const r = { dug: S.dug, cash: cb.Save.d.cash, pocket: S.pocket.length }; r.ok = D.interact(); r.act = cb.Player.state; r.digging = !!D.digging; return r; });
  await step(0.8);
  const crouch = await ev(() => { const cb = window.__cb; return { state: cb.Player.state, crouch: cb.Player.anim.crouch }; });
  await shot('detect-dig');
  await step(1.4);
  const c = await ev(() => { const cb = window.__cb, D = cb.Detect, S = D.S(), f = D.target; return { dug: S.dug, fdug: f.dug, kind: f.f[3], state: cb.Player.state, digging: !!D.digging, cash: cb.Save.d.cash, pocket: S.pocket.length, sig: D.sig }; });
  ok('E digs: on your knees with the sand flying, then up with whatever it was', c0.ok && c0.act === 'act' && c0.digging && crouch.state === 'act' && crouch.crouch > 0.5 && c.dug === c0.dug + 1 && c.fdug && c.state === 'foot' && !c.digging, { c0, crouch, c });
  // each kind of find does its thing: change pays at once, valuables go in your pocket, the bottle draws a circle on the map
  const d = await ev(() => {
    const cb = window.__cb, D = cb.Detect, S = D.S(), F = cb.DETECT_FINDS, r = {};
    const mk = name => ({ x: 0, z: 0, f: F.find(q => q[0] === name), dug: false });
    let c0 = cb.Save.d.cash; D.found(mk('some loose change')); r.change = cb.Save.d.cash - c0;
    c0 = cb.Save.d.cash; D.found(mk('a gold chain')); r.chainCash = cb.Save.d.cash - c0; r.pocket = S.pocket.map(p => p[0]);
    D.found(mk('a bottle cap')); r.junk = S.junk;
    D.found(mk('a bottle with a map in it')); r.cache = S.cache ? { sand: D.sand(S.cache.sx, S.cache.sz), inCircle: Math.hypot(S.cache.sx - S.cache.x, S.cache.sz - S.cache.z) <= S.cache.r } : null;
    r.blip = D.blips().some(b => /cache/.test(b.name)); r.area = !!D.area();
    return r;
  });
  ok('change pays at once, a gold chain goes in your pocket, a bottle cap\'s junk, and a bottle with a map draws a circle on the map', d.change === 3 && d.chainCash === 0 && d.pocket.includes('a gold chain') && d.junk >= 1 && d.cache && d.cache.sand && d.cache.inCircle && d.blip && d.area, d);
  // the cache: the detector finds it in the circle, and it's a chest of old coins
  const e = await ev(() => {
    const cb = window.__cb, D = cb.Detect, S = D.S(), PL = cb.Player, K = S.cache;
    PL.place(K.sx - 0.8, K.sz, Math.PI / 2); D.update(0.016);
    const r = { sig: D.sig, chest: !!(D.near && D.near.chest) };
    const c0 = cb.Save.d.cash; D.found(D.near); r.paid = cb.Save.d.cash - c0; r.gone = !S.cache; r.caches = S.caches;
    return r;
  });
  ok('the detector finds the cache inside the circle: a rotted chest of old coins', e.sig === 1 && e.chest && e.paid === 8000 && e.gone && e.caches === 1, e);
  // back at the cart: the Beachcomber buys what's in your pocket
  const g = await ev(() => {
    const cb = window.__cb, D = cb.Detect, S = D.S(), C = D.cart, PL = cb.Player;
    D.key('KeyN');
    PL.place(C.x, C.z + 1.6, Math.PI); D.update(0.016);
    const worth = S.pocket.reduce((a, b) => a + b[1], 0), r = { out: D.out, n: S.pocket.length, worth, p: D.promptE(k => `[${k}]`) };
    const c0 = cb.Save.d.cash; D.interact(); r.paid = cb.Save.d.cash - c0; r.left = S.pocket.length;
    r.panel = document.getElementById('mission') ? document.getElementById('mission').hidden : null;
    return r;
  });
  ok('put away, and back at the cart the Beachcomber buys what\'s in your pocket', !g.out && g.n >= 1 && /sell/.test(g.p) && g.paid === Math.round(g.worth * 0.7) && g.left === 0, g);
  // a fresh lot tomorrow; nothing to find off the sand; it goes away in a car
  const h = await ev(() => {
    const cb = window.__cb, D = cb.Detect, day0 = D.finds.map(f => Math.round(f.x)).join();
    cb.Save.d.day = (cb.Save.d.day || 0) + 1; D.update(0.016);
    const r = { fresh: D.finds.map(f => Math.round(f.x)).join() !== day0, n: D.finds.length, undug: D.finds.every(f => !f.dug) };
    r.street = D.sand(400, cb.BEACH_Z0 - 20); r.water = D.sand(400, cb.BEACH_Z0 + 25);
    return r;
  });
  ok('a fresh lot under the sand every day, and none off the sand or in the water', h.fresh && h.n >= 20 && h.undug && !h.street && !h.water, h);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
