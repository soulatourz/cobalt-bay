// ---------- V39: tattoos on people (sleeves, pieces, hands, neck), and the parlour putting them on the player ----------
export async function tattoo({ page, ev, shot, step, press }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const cam = async (name, c, l) => {
    await ev(([c, l]) => { const cb = window.__cb; cb.camera.position.set(c[0], c[1], c[2]); cb.camera.lookAt(l[0], l[1], l[2]); cb.camera.updateMatrixWorld(); }, [c, l]);
    await shot(name);
  };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.bank = 50000; });
  // ----- the atlas and the arms' mapping -----
  const A = await ev(() => {
    const cb = window.__cb, t = cb.Tattoos.texU.value, out = { atlas: !!(t && t.image && t.image.width === 2048), names: cb.TAT.sleeves.length + cb.TAT.pieces.length + cb.TAT.smalls.length };
    for (const g of ['m', 'f']) {
      // the direction round each arm: at the top of the +x upper arm (in the bind pose's A, the side up and out) it's
      // the outside, angle 0; at the bottom, facing down toward the body, the inside
      const geo = cb.PeopleData.geos['body_' + g + '_near'], P = geo.attributes.position.array, X = geo.attributes.aux.array, T = geo.attributes.tat && geo.attributes.tat.array;
      if (!T) { out[g] = 'no tat'; continue; }
      let top = -1, bot = -1;
      for (let i = 0; i < P.length / 3; i++) { const at = X[i * 4]; if (at < 0.2 || at > 0.3 || P[i * 3] < 0) continue; if (top < 0 || P[i * 3 + 1] > P[top * 3 + 1]) top = i; if (bot < 0 || P[i * 3 + 1] < P[bot * 3 + 1]) bot = i; }
      out[g] = { top: [+T[top * 2].toFixed(2), +T[top * 2 + 1].toFixed(2)], bottom: [+T[bot * 2].toFixed(2), +T[bot * 2 + 1].toFixed(2)] };
    }
    return out;
  });
  ok('the atlas drawn: 4 sleeves, 8 pieces, 12 small designs', A.atlas && A.names === 24, { atlas: A.atlas, names: A.names });
  ok('each arm mapped round its bones: outside up top, inside underneath', ['m', 'f'].every(g => A[g] && A[g].top[0] > 0.6 && A[g].bottom[0] < -0.6), { m: A.m, f: A.f });
  // ----- who has them -----
  const pop = await ev(() => {
    const cb = window.__cb, TAT = cb.TAT; let n = 0, t = 0, sl = 0, pc = 0, nk = 0, hd = 0, lg = 0, old = 0, oldT = 0;
    for (let i = 0; i < 4000; i++) {
      const L = cb.fillLook(null); n++;
      if (L.age >= 0.6) old++;
      if (!L.tat) continue;
      t++; if (L.age >= 0.6) oldT++;
      const [a, b, c] = L.tat;
      if (a >= 100 || b >= 100) sl++; else if (a || b) pc++;
      if (TAT.get(c, 'neck')) nk++; if (TAT.get(c, 'hand')) hd++; if (TAT.get(c, 'legA') || TAT.get(c, 'legB')) lg++;
    }
    return { share: +(t / n).toFixed(3), sleeves: +(sl / t).toFixed(2), pieces: +(pc / t).toFixed(2), neck: +(nk / t).toFixed(2), hands: +(hd / t).toFixed(2), calves: +(lg / t).toFixed(2), olderShare: +(oldT / Math.max(1, old)).toFixed(2) };
  });
  ok('about a third of people have tattoos, fewer of the older ones; mostly pieces, some sleeves, a few necks, hands and calves', pop.share > 0.25 && pop.share < 0.42 && pop.olderShare < 0.25 && pop.sleeves > 0.1 && pop.pieces > 0.35 && pop.neck > 0.05 && pop.calves > 0.1, pop);
  const cops = await ev(() => { const cb = window.__cb; let t = 0; for (let i = 0; i < 300; i++) if (cb.fillLook(Object.assign({}, { cop: true, long: true })).tat) t++; return t; });
  ok('the police on duty: none showing', cops === 0, { cops });
  // ----- up close: four people in short sleeves and vests, across the range of skin -----
  const P0 = await ev(() => { const P = window.__cb.Player; return { x: P.x, z: P.z }; });
  const cast = await ev(([x0, z0]) => {
    const cb = window.__cb, out = [];
    const people = [
      { skin: '#f1c9a5', fem: false, sleeve: -0.12, neck: 0.25, shirt: '#f2efe6', tat: [100, 300, 1024 + 6 * 16 + 3 * 256, 0], age: 0.1, shorts: true, looseShorts: true },
      { skin: '#5f3f2c', fem: false, sleeve: -0.12, neck: 0.25, shirt: '#16171a', tat: [200, 0, 3 + 4 * 16 + 3 * 256, 0], age: 0.1 },
      { skin: '#c68c62', fem: true, sleeve: 0.22, shirt: '#4a7ab8', tat: [1, 6, 1, 0], age: 0.1, hairStyle: 'ponytail', skirt: null },
      { skin: '#8a5a3b', fem: false, sleeve: -0.12, neck: 0.25, shirt: '#8a8d92', tat: [23, 0, 2, 0.8], age: 0.5 },
      // (bare-chested in board shorts, as at the beach)
      { skin: '#a8714a', fem: false, sleeve: -0.12, neck: 0.06, hemY: 1.85, topKind: 3, shirt: '#1f5fb8', pants: '#1f5fb8', shorts: true, looseShorts: true, pantLen: 0.34, bottomKind: 1, shoe: 'none', tat: [0, 0, 0, 0, 1, 1], age: 0.1 },
    ];
    // (a clear row near where the player stands, on open ground)
    let bx = x0 + 4, bz = z0 + 3;
    find: for (let r = 2; r < 40; r += 2) for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, cx = x0 + Math.cos(a) * r, cz = z0 + Math.sin(a) * r;
      let okRow = true;
      for (let i = -1; i <= people.length; i++) if (!cb.pointFree(cx + i * 2.2, cz, 0.6) || !cb.pointFree(cx + i * 2.2, cz - 1.6, 0.4) || !cb.pointFree(cx + i * 2.2, cz + 1.6, 0.4)) { okRow = false; break; }
      if (okRow) { bx = cx; bz = cz; break find; }
    }
    // (and no traffic through it while the pictures are taken)
    for (const v of [...cb.Vehicles.list]) if (!v.isPlayer && Math.hypot(v.x - bx, v.z - bz) < 60) v.remove();
    cb.Traffic.target = () => 0;
    people.forEach((L, i) => {
      const x = bx + i * 2.2, z = bz;
      const p = cb.Peds.spawnAt(x, z, { h: Math.PI, look: Object.assign({ jacket: false, long: false, hat: false, glasses: false, phone: false, carry: null, backpack: false, shorts: false, hoodie: false }, L), state: 'idle', noMind: true, tag: 'tattest' });
      p.timer = 1e9; p.anim.stance = null; p.anim.gest = 0;
      out.push({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), tat: p.look.tat, slot: p.slot });
    });
    return out;
  }, [P0.x, P0.z]);
  await step(1.2);
  const row = await ev(s => { const cb = window.__cb, D = cb.Humans.data, W = (cb.PD_W || 17 * 4 + 20) * 4, o = ((cb.PD_LOOK || 68) + 19) * 4; return s.map(k => Array.from(D.slice(k * W + o, k * W + o + 4))); }, cast.map(c => c.slot));
  ok('each person\'s tattoos in their row of the people texture', row.every((r, i) => r[0] === cast[i].tat[0] && r[1] === cast[i].tat[1] && r[2] === cast[i].tat[2]), { row, tat: cast.map(c => c.tat) });
  // (front, then each one's arms. Facing -z, a person's left, their +x, is on the world's -x side)
  const c0 = cast[0], mid = cast[1];
  await cam('line-up', [mid.x + 1.1, 1.5, mid.z - 4.6], [mid.x + 1.1, 1.15, mid.z]);
  for (const [i, c] of cast.entries()) {
    await cam(`p${i}-their-left`, [c.x - 1.25, 1.35, c.z - 0.5], [c.x - 0.2, 1.15, c.z]);
    await cam(`p${i}-their-right`, [c.x + 1.25, 1.35, c.z - 0.5], [c.x + 0.2, 1.15, c.z]);
  }
  await cam('p0-hand', [c0.x - 0.75, 0.95, c0.z - 0.3], [c0.x - 0.24, 0.84, c0.z]);
  await cam('p0-calf', [c0.x - 0.85, 0.55, c0.z + 0.8], [c0.x - 0.12, 0.38, c0.z]);
  await cam('p4-chest', [cast[4].x, 1.4, cast[4].z - 1.3], [cast[4].x, 1.25, cast[4].z]);
  await cam('p4-back', [cast[4].x, 1.4, cast[4].z + 1.4], [cast[4].x, 1.2, cast[4].z]);
  await cam('p3-neck', [cast[3].x - 0.95, 1.53, cast[3].z - 0.25], [cast[3].x - 0.04, 1.5, cast[3].z]);
  await cam('p2-neck', [cast[2].x - 0.9, 1.48, cast[2].z - 0.25], [cast[2].x - 0.04, 1.45, cast[2].z]);
  await cam('p1-throat', [mid.x, 1.52, mid.z - 0.75], [mid.x, 1.5, mid.z]);
  await cam('p2-script', [cast[2].x + 0.4, 1.05, cast[2].z - 0.95], [cast[2].x + 0.22, 0.95, cast[2].z]);
  const errs = await ev(() => { const cb = window.__cb, r = cb.renderer; const progs = r.info.programs || []; return { programs: progs.length, bad: progs.filter(p => p.diagnostics && !p.diagnostics.runnable).map(p => p.name) }; });
  ok('the people shaders compile with the ink in them', errs.bad.length === 0, errs);
  // ----- the parlour: where, then what; paid for; it shows, and stays -----
  await ev(() => { const cb = window.__cb; cb.Peds.list.filter(p => p.tag === 'tattest').forEach(p => p.remove()); });
  const t0 = await ev(() => { const cb = window.__cb; cb.openTattoo(); return { open: cb.HUD.shopOpen, items: cb.HUD.shopItems.map(i => i.name), bank: cb.Money.total() }; });
  ok('the parlour: where it goes first', t0.open && t0.items.length === 12 && /Left forearm/.test(t0.items[0]), t0);
  await shot('parlour');
  await ev(() => { const cb = window.__cb; cb.HUD.buy(cb.HUD.shopItems[0]); });
  const t1 = await ev(() => { const cb = window.__cb; return { items: cb.HUD.shopItems.map(i => i.name + ' ' + i.price), sub: document.getElementById('shopSub').textContent }; });
  ok('then what: the eight forearm designs, and back', t1.items.length === 9 && /Rose 150/.test(t1.items[0]) && /Left forearm/.test(t1.sub), t1);
  await shot('parlour-designs');
  await ev(() => { const cb = window.__cb; cb.HUD.buy(cb.HUD.shopItems[0]); });
  await step(1.0);
  const t2 = await ev(() => { const cb = window.__cb; return { tat: cb.Player.look.tat, saved: cb.Save.d.home.style && cb.Save.d.home.style.tat, bank: cb.Money.total(), open: cb.HUD.shopOpen }; });
  ok('a rose on the left forearm: $150, on the player, saved with the look', JSON.stringify(t2.tat) === '[1,0,0,0,0,0]' && JSON.stringify(t2.saved) === '[1,0,0,0,0,0]' && t0.bank - t2.bank === 150 && !t2.open, { t0: t0.bank, t2 });
  // (a sleeve on the right arm, then the rose lasered off)
  await ev(() => { const cb = window.__cb; cb.openTattoo(); cb.HUD.buy(cb.HUD.shopItems.find(i => /Right sleeve/.test(i.name))); cb.HUD.buy(cb.HUD.shopItems[1]); });
  await step(1.0);
  await ev(() => { const cb = window.__cb; cb.openTattoo(); cb.HUD.buy(cb.HUD.shopItems[0]); });
  const las = await ev(() => window.__cb.HUD.shopItems.map(i => i.name));
  await ev(() => { const cb = window.__cb; cb.HUD.buy(cb.HUD.shopItems.find(i => /Laser/.test(i.name))); });
  await step(1.0);
  const t3 = await ev(() => { const cb = window.__cb; return { tat: cb.Player.look.tat, bank: cb.Money.total() }; });
  ok('a sleeve on the right arm ($900); the rose lasered off ($300)', JSON.stringify(t3.tat) === '[0,200,0,0,0,0]' && las.some(n => /Laser/.test(n)) && t2.bank - t3.bank === 1200, { las: las.slice(-2), t3 });
  // (a change of clothes keeps it)
  await ev(() => { const cb = window.__cb; cb.Homes.wear(1, true); });
  await step(0.6);
  const t4 = await ev(() => window.__cb.Player.look.tat);
  ok('it stays through a change of clothes', JSON.stringify(t4) === '[0,200,0,0,0,0]', { t4 });
  await ev(() => { const cb = window.__cb; cb.Homes.wear(0, true); });
  await step(0.6);
  const pp = await ev(() => { const P = window.__cb.Player; return { x: P.x, z: P.z, h: P.h }; });
  await cam('player-right-arm', [pp.x - Math.cos(pp.h) * 1.3 - Math.sin(pp.h) * 0.4, 1.35, pp.z + Math.sin(pp.h) * 1.3 - Math.cos(pp.h) * 0.4], [pp.x, 1.15, pp.z]);
  await cam('player-back', [pp.x - Math.sin(pp.h) * 2.2, 1.6, pp.z - Math.cos(pp.h) * 2.2], [pp.x, 1.2, pp.z]);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
