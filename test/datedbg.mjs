// (debug) the way out of each house's door to the street: is it clear for someone walking?
export async function housepaths({ ev }) {
  const r = await ev(() => {
    const cb = window.__cb, H = cb.CityLife.houses, out = [];
    let blocked = 0, noRoad = 0, ok = 0;
    for (let i = 0; i < H.length; i++) {
      const hs = H[i];
      const dx = hs.front > 0 ? hs.x0 + hs.doorU : hs.x1 - hs.doorU, dz = hs.front > 0 ? hs.z1 : hs.z0;
      const f = hs.front;
      let road = null, firstBlock = null;
      for (let k = 0.45; k < 30; k += 0.25) {
        const z = dz + f * k;
        if (cb.onRoad(dx, z)) { road = k; break; }
        if (!firstBlock && k > 0.6 && !cb.pointFree(dx, z, 0.3)) firstBlock = +k.toFixed(2);
      }
      if (road === null) noRoad++; else if (firstBlock) blocked++; else ok++;
      if (i < 12 || firstBlock) out.push({ i, door: [+dx.toFixed(1), +dz.toFixed(1)], f, road, firstBlock, w: hs.wealth });
    }
    return { n: H.length, ok, blocked, noRoad, sample: out.slice(0, 30) };
  });
  console.log('HOUSES', JSON.stringify(r));
}

// (look) women's figures at 0, 0.45, 0.85 in party clothes, front, side and back (a camera of its own, no HUD)
export async function curvylook({ ev, shot, step }) {
  await ev(() => { if (location.search.includes('cmp')) window.__curvyVals = [0, 1, 1]; });
  const at = await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.Peds.trySpawn = () => {}; cb.Peds.spawnInView = () => null; cb.CityLife.update = () => {};
    // (the Central Green's block, at 4,4: V65's Mirador Park is a G too)
    const G = cb.City.blocks.filter(b => b.d === 'G' && b.bi === 4 && b.bj === 4); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const b of G) { x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); z0 = Math.min(z0, b.z0); z1 = Math.max(z1, b.z1); }
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    for (const p of [...cb.Peds.list]) if (Math.hypot(p.x - x, p.z - z) < 50) p.remove();
    cb.Player.place(x, z - 12, 0);
    const outfits = [
      { dress: true, skirt: 'mini', topKind: 3, sleeve: -0.12, neck: 2.35, hemY: 0.9, pantLen: -1, jacket: false, shirt: '#c0392b' },
      { dress: true, skirt: 'mini', topKind: 3, sleeve: -0.12, neck: 2.35, hemY: 0.9, pantLen: -1, jacket: false, shirt: '#141414' },
      { skirt: 'mini', skirtCol: '#141414', pantLen: -1, hemY: 1.15, jacket: false, sleeve: -0.12, topKind: 3, neck: 2.35, shirt: '#e86a8a' },
    ];
    window.__cl = [];
    (window.__curvyVals || [0, 0.45, 0.85]).forEach((c, i) => {
      const look = Object.assign({ fem: true, age: 0.08, hat: false, glasses: false, carry: null, phone: false, backpack: false, curvy: c, hairStyle: 'long', shoe: 'flat' }, outfits[i]);
      const p = cb.Peds.spawnAt(x - 1.3 + i * 1.3, z, { h: Math.PI, look, state: 'stand', tag: 'test', noMind: true });
      p.standH = Math.PI; p.timer = 1e6; p.curious = false; window.__cl.push(p.id);
    });
    document.getElementById('hud').hidden = true;
    return { x, z };
  });
  const view = (h) => ev(([x, z, h]) => { const cb = window.__cb; for (const id of window.__cl) { const p = cb.Peds.list.find(q => q.id === id); p.standH = h; } }, [at.x, at.z, h]);
  const cam = () => ev(([x, z]) => { const c = window.__cb.camera; c.position.set(x, 1.15, z - 2.7); c.lookAt(x, 0.9, z); c.updateMatrixWorld(); }, [at.x, at.z]);
  for (const [h, name] of [[Math.PI, 'front'], [Math.PI / 2, 'side'], [0, 'back']]) { await view(h); await step(1.2); await cam(); await shot(name); }
}

// (look) the same woman, slim and full, side on, in a fitted top and jeans
export async function curvycmp({ ev, shot, step }) {
  const at = await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear');
    cb.Peds.trySpawn = () => {}; cb.Peds.spawnInView = () => null; cb.CityLife.update = () => {};
    // (the Central Green's block, at 4,4: V65's Mirador Park is a G too)
    const G = cb.City.blocks.filter(b => b.d === 'G' && b.bi === 4 && b.bj === 4); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const b of G) { x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); z0 = Math.min(z0, b.z0); z1 = Math.max(z1, b.z1); }
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    for (const p of [...cb.Peds.list]) if (Math.hypot(p.x - x, p.z - z) < 50) p.remove();
    cb.Player.place(x, z - 14, 0);
    window.__cl = [];
    [0, 1].forEach((c, i) => {
      const look = { fem: true, age: 0.08, seed: 4242, hat: false, glasses: false, carry: null, phone: false, backpack: false, curvy: c, hairStyle: 'bun', shoe: 'flat', shirt: '#e8e2d4', topKind: 3, sleeve: -0.12, neck: 0.3, hemY: 1.0, skirt: null, dress: false, pants: '#23304a', jacket: false };
      const p = cb.Peds.spawnAt(x - 0.8 + i * 1.6, z, { h: Math.PI / 2, look, state: 'stand', tag: 'test', noMind: true });
      p.standH = Math.PI / 2; p.timer = 1e6; p.curious = false; window.__cl.push(p.id);
    });
    document.getElementById('hud').hidden = true;
    return { x, z };
  });
  await step(1.2);
  await ev(([x, z]) => { const c = window.__cb.camera; c.position.set(x, 1.1, z - 3.0); c.lookAt(x, 0.95, z); c.updateMatrixWorld(); }, [at.x, at.z]);
  await shot('side');
  await ev(([x, z]) => { const cb = window.__cb; for (const id of window.__cl) { const p = cb.Peds.list.find(q => q.id === id); p.standH = Math.PI; } }, [at.x, at.z]);
  await step(1.2);
  await ev(([x, z]) => { const c = window.__cb.camera; c.position.set(x, 1.1, z - 3.0); c.lookAt(x, 0.95, z); c.updateMatrixWorld(); }, [at.x, at.z]);
  await shot('front');
}

// (debug) a street chat-up, frame by frame: does the talk hold?
export async function talkdbg({ ev, step, press }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Time.hour = 14; cb.Time.speed = 0; cb.Peds.trySpawn = () => {}; cb.Peds.spawnInView = () => null; cb.CityLife.update = () => {}; });
  const sid = await ev(() => {
    const cb = window.__cb, P = cb.Player, H = cb.CityLife.houses[60], dx = H.front > 0 ? H.x0 + H.doorU : H.x1 - H.doorU, dz = H.front > 0 ? H.z1 : H.z0;
    const x = dx + 6, z = dz + H.front * 3.2, h = Math.PI / 2;
    P.place(x, z, h); cb.CameraRig.yaw = h + Math.PI;
    for (const p of [...cb.Peds.list]) if (Math.hypot(p.x - x, p.z - z) < 60 && !p.removed) p.remove();
    const p = cb.Peds.spawnAt(x + Math.sin(h) * 1.7, z + Math.cos(h) * 1.7, { h: h + Math.PI, look: { fem: true, age: 0.15, wealth: 1, carry: null, phone: false } });
    p.state = 'idle'; p.timer = 999; window.__sid = p.id; if (p.mind) p.mind.role = 'worker';
    return p.id;
  });
  await step(0.5);
  const pre = await ev(() => { const cb = window.__cb, P = cb.Player, p = cb.Peds.list.find(q => q.id === window.__sid), n = cb.Dating.near(); return { near: n && n.id, st: P.state, acts: cb.Acts.cur && cb.Acts.cur.def.name, el: p && cb.Dating.eligible(p), pst: p && p.state, mind: p && !!p.mind, managed: p && p.mind && p.mind.managed, react: p && p.mind && !!p.mind.react, d: p && +Math.hypot(p.x - P.x, p.z - P.z).toFixed(2), prompt: document.getElementById('prompt').textContent }; });
  console.log('PRE', JSON.stringify(pre));
  await press('KeyY');
  await step(0.6);
  await press('Digit3'); await step(1.4);
  await ev(() => { window.__cb.Dating.talk.rap = 62; });
  const numIdx = await ev(() => window.__cb.Dating.talk.opts.findIndex(o => /number/.test(o.text)) + 1);
  console.log('NUM', numIdx, JSON.stringify(await ev(() => window.__cb.Dating.talk.opts.map(o => o.text))));
  await press('Digit' + numIdx);
  for (let k = 0; k < 16; k++) {
    await step(0.25);
    const s = await ev(() => { const cb = window.__cb, T = cb.Dating.talk, p = cb.Peds.list.find(q => q.id === window.__sid); return { talk: !!T, mode: T && T.mode, cut: cb.Dating.cut, pst: p && p.state, pl: cb.Player.state, acts: cb.Acts.cur && cb.Acts.cur.def.name, done: T && T.done }; });
    console.log('T' + k, JSON.stringify(s));
    if (!s.talk) break;
  }
}
// (V58) how the talk panel fits a short screen: each part's height, at a party with ten things to say
export async function talkfit({ ev, step, press, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Time.hour = 21; cb.Time.speed = 0; });
  const E = await ev(() => { const E = window.__cb.EST; return { x: (E.dance.x0 + E.dance.x1) / 2, z: (E.dance.z0 + E.dance.z1) / 2 }; });
  await tp(E.x, E.z + 5, Math.PI);
  await step(1.5);
  await ev(() => window.__cb.Homes.startParty());
  await step(1.5);
  await ev(() => { const cb = window.__cb, g = cb.Homes.party.guests.filter(g => g.look.fem && g.dancer)[0]; cb.Player.place(g.x - Math.sin(g.partyH) * 1.4, g.z - Math.cos(g.partyH) * 1.4, g.partyH, g.y); for (const q of cb.Homes.party.guests) if (q !== g && Math.hypot(q.x - g.x, q.z - g.z) < 2.2) q.x += 3; });
  await step(0.5);
  await press('KeyY'); await step(0.8);
  await ev(() => { window.__cb.Dating.talk.rap = 85; });
  const ni = await ev(() => window.__cb.Dating.talk.opts.findIndex(o => /number/.test(o.text)) + 1);
  await press('Digit' + ni); await step(1.4);
  const m = await ev(() => { const t = document.getElementById('talk'), out = { h: innerHeight, talk: [t.offsetHeight, t.scrollHeight] }; for (const c of t.children) out[c.id || c.className] = Math.round(c.getBoundingClientRect().height); out.opt = Math.round(document.querySelector('#tkOpts .tkOpt').getBoundingClientRect().height); return out; });
  console.log('FIT', JSON.stringify(m));
}
// (V59) the robbery at gunpoint, step by step
export async function robdbg({ ev, step, press, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 14; cb.Time.speed = 0; cb.People.off = true; cb.Arsenal.give('pistol', 40); });
  await tp(6 * 80 + 12, 5 * 80 + 12, 0);
  await step(3);
  const id = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const p = cb.Peds.list.filter(p => p.mind && !p.mind.managed && !p.tag && !p.partner && !p.group && (p.state === 'walk' || p.state === 'goto' || p.state === 'idle')).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
    p.mind.role = 'student'; p.mind.next = cb.Game.time + 1e6; p.mind.goal = null;
    p.x = P.x + Math.sin(P.h) * 1.6; p.z = P.z + Math.cos(P.h) * 1.6; p.state = 'idle'; p.timer = 1e6;
    return p.id;
  });
  await step(0.3);
  console.log('cur', await ev(() => window.__cb.Arsenal.cur));
  await press('KeyY'); await step(1);
  console.log('talk', await ev(() => { const T = window.__cb.Dating.talk; return T && T.opts.map(o => o.text); }));
  await ev(() => { const cb = window.__cb, T = cb.Dating.talk; cb.People.menu(T, 'rude'); });
  await step(0.2);
  await ev(() => { const cb = window.__cb, T = cb.Dating.talk; cb.People.tRob(T); });
  for (let i = 0; i < 24; i++) {
    await step(0.25);
    console.log('t', i, JSON.stringify(await ev((id) => { const cb = window.__cb, P = cb.Player, p = cb.Peds.list.find(q => q.id === id), M = p.mind; return { talk: !!cb.Dating.talk, ps: P.state, cur: cb.Arsenal.cur, raised: P.raised, autoT: +(P.autoT || 0).toFixed(2), foe: P.aimFoe ? P.aimFoe.id : null, hold: !!cb.People.hold, st: p.state, aimT: +(M.aimT || 0).toFixed(1), rob: !!M.robbed, stun: P.stun, hc: !!cb.Game.holdControls, d: +Math.hypot(p.x - P.x, p.z - P.z).toFixed(1) }; }, id)));
  }
}
// (V59) someone walking up to you, step by step
export async function meetdbg({ ev, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 14; cb.Time.speed = 0; cb.People.off = true; });
  await tp(6 * 80 + 12, 5 * 80 + 12, 0);
  await step(3);
  const id = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const p = cb.Peds.list.filter(p => p.mind && !p.mind.managed && !p.tag && !p.partner && !p.group && (p.state === 'walk' || p.state === 'goto' || p.state === 'idle')).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
    p.x = P.x + Math.sin(P.h) * 9; p.z = P.z + Math.cos(P.h) * 9; p.state = 'idle'; p.timer = 1e6;
    cb.People.approach(p, 'directions');
    return p.id;
  });
  for (let i = 0; i < 20; i++) {
    await step(0.5);
    console.log('t', i, JSON.stringify(await ev((id) => { const cb = window.__cb, P = cb.Player, p = cb.Peds.list.find(q => q.id === id); const F = cb.People; return { st: p.state, A: p.approach && { t: +p.approach.t.toFixed(1), k: p.approach.kind }, free: F.free(), why: F.why(), ma: cb.Missions.active && cb.Missions.active.def && cb.Missions.active.def.title, job: !!cb.Missions.job, py: +(P.y - cb.groundHeight(P.x, P.z)).toFixed(2), hp: P.health, d: +Math.hypot(p.x - P.x, p.z - P.z).toFixed(1), talk: !!cb.Dating.talk, mode: cb.Dating.talk && cb.Dating.talk.mode, managed: p.mind && p.mind.managed, ps: P.state, acts: !!cb.Acts.cur, heat: cb.Police.heatLevel }; }, id)));
  }
}
// where the jewellers are
export async function jeweldbg({ ev, step }) {
  await step(1);
  const L = await ev(() => { const cb = window.__cb; return cb.Shops.list.filter(s => s.kind === 'jewelry').map(s => ({ x: Math.round(s.door.x), z: Math.round(s.door.z), d: cb.districtName(s.door.x, s.door.z), w: s.wealth, name: s.name })); });
  const by = {}; for (const s of L) by[s.d] = (by[s.d] || 0) + 1; console.log('JEWEL', L.length, JSON.stringify(by));
  console.log('PLACE', JSON.stringify(await ev(() => { const cb = window.__cb, j = cb.City.places.jewel; return j ? { x: j.x, z: j.z, d: cb.districtName(j.x, j.z) } : null; })));
}
// where the jewellers are, by what's on the map near them
export async function jewelnear({ ev, step }) {
  await step(1);
  const R = await ev(() => {
    const cb = window.__cb, B = cb.Missions.blips().filter(b => b.name && !b.target && !/Jewelry/.test(b.name)), out = [];
    const dirOf = (dx, dz) => { const a = Math.atan2(dx, -dz), i = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][i]; };
    for (const s of cb.Shops.list.filter(s => s.kind === 'jewelry')) {
      let best = null, bd = 1e9;
      for (const b of B) { const d = Math.hypot(b.x - s.out.x, b.z - s.out.z); if (d < bd) { bd = d; best = b; } }
      out.push({ d: cb.districtName(s.out.x, s.out.z), x: Math.round(s.out.x), z: Math.round(s.out.z), near: best && best.name, m: Math.round(bd), dir: best && dirOf(s.out.x - best.x, s.out.z - best.z) });
    }
    return out;
  });
  for (const r of R) console.log('J', JSON.stringify(r));
  const H = await ev(() => { const h = window.__cb.City.places.hospital; return h; });
  console.log('H', JSON.stringify(H));
}
// (V59) left to itself: what comes up to you, and when
export async function dirdbg({ ev, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 14; cb.Time.speed = 0; });
  for (const [x, z] of [[5 * 80 + 9, 4 * 80 + 40], [6 * 80 + 9, 5 * 80 + 40]]) {
    await tp(x, z, 0);
    await step(3);
    await ev(() => { const cb = window.__cb; cb.People.off = false; cb.People.cool = {}; cb.People.next = cb.Game.time + 0.2; });
    for (let i = 0; i < 12; i++) {
      await step(2.5);
      const r = await ev(() => { const cb = window.__cb, P = cb.Player; return { enc: cb.People.enc && cb.People.enc.kind, thief: !!cb.People.thief, talk: cb.Dating.talk && (cb.Dating.talk.enc ? cb.Dating.talk.enc.kind : cb.Dating.talk.mode), why: cb.People.why(), next: +(cb.People.next - cb.Game.time).toFixed(1), kinds: cb.People.kinds().map(k => k.k).join(','), peds: cb.Peds.list.filter(p => cb.People.approachable(p) && Math.hypot(p.x - P.x, p.z - P.z) < 34).length, vis: cb.Peds.list.filter(p => cb.People.approachable(p) && Math.hypot(p.x - P.x, p.z - P.z) < 34 && Math.hypot(p.x - P.x, p.z - P.z) > 8 && !cb.CityLife.hidden(p.x, p.z, 80)).length, shop: !!cb.Shops.at(P.x, P.z) }; });
      console.log('D', x, z, i, JSON.stringify(r));
      if (r.enc || r.thief || r.talk) { await ev(() => { const cb = window.__cb; if (cb.Dating.talk) cb.Dating.endTalk(); cb.People.reset(); }); break; }
    }
  }
}
// (V59) where the pawn shops are, by what's on the map near them
export async function pawnnear({ ev, step }) {
  await step(1);
  const R = await ev(() => {
    const cb = window.__cb, B = cb.Missions.blips().filter(b => b.name && !b.target && !/Jewelry|Pawn/.test(b.name)), out = [];
    const dirOf = (dx, dz) => { const a = Math.atan2(dx, -dz), i = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][i]; };
    for (const s of cb.Shops.list.filter(s => s.name === 'PAWN SHOP')) {
      const near = B.map(b => ({ n: b.name, d: Math.hypot(b.x - s.door.x, b.z - s.door.z), dir: dirOf(s.door.x - b.x, s.door.z - b.z) })).sort((a, b) => a.d - b.d).slice(0, 3).map(b => `${b.n} ${Math.round(b.d)}m ${b.dir}`);
      out.push({ d: cb.districtName(s.door.x, s.door.z), x: Math.round(s.door.x), z: Math.round(s.door.z), w: s.wealth, near });
    }
    return out;
  });
  for (const r of R) console.log('P', JSON.stringify(r));
  console.log('N', R.length);
}
// (V60) the safe at home, up close; Sal's corner at night, from across the street
export async function safelook({ ev, step, shot, tp }) {
  await ev(() => { const cb = window.__cb; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Time.hour = 14; cb.Time.speed = 0; cb.Weather.force('clear'); });
  await ev(() => { const cb = window.__cb, P = cb.Player, x = 200.7, z = -177.3; P.place(x, z, Math.atan2(198.6 - x, -178.6 - z)); cb.CameraRig.yaw = P.h + Math.PI - 0.35; cb.CameraRig.pitch = 0.32; });
  await step(1.5);
  await ev(() => { document.getElementById('hud').hidden = true; });
  await shot('safe-close');
  await ev(() => { document.getElementById('hud').hidden = false; });
  // Sal's corner
  await ev(() => { const cb = window.__cb, S = cb.Save.d; S.fence = { known: true, spent: {}, low: -99, deals: 0 }; cb.Time.hour = 21.5; });
  const sp = await ev(() => window.__cb.Loot.salSpot());
  await tp(sp.x - 2, sp.z - 16, 0);
  await step(2);
  const r = await ev(() => { const cb = window.__cb, p = cb.Loot.sal, P = cb.Player; if (p) { P.place(p.x - 3, p.z - 13, Math.atan2(3, 13)); cb.CameraRig.yaw = P.h + Math.PI; cb.CameraRig.pitch = 0.08; } return p ? { x: p.x, z: p.z, st: p.state } : null; });
  await step(1);
  await ev(() => { document.getElementById('hud').hidden = true; });
  await shot('sal-corner');
  console.log('SAL', JSON.stringify(r), JSON.stringify(sp));
}
// (V61) the docks: the warehouses in the K blocks, which side of each is on a road; the quay by the cranes
export async function chopdbg({ ev, step, shot, tp }) {
  await ev(() => { const cb = window.__cb; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); });
  const R = await ev(() => {
    const cb = window.__cb, P = 80, out = [], City = cb.City;
    const L = cb.City.places.lockup;
    for (const b of City.bldg) {
      if (b.mat !== 'ware') continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, d = cb.districtName(cx, cz);
      if (!/Docks/.test(d)) continue;
      // each side: the first point off it that's on the road, and how far
      const side = (nx, nz, x, z) => { for (let k = 1; k < 16; k++) { const px = x + nx * k, pz = z + nz * k; if (cb.onRoad(px, pz)) return k; } return -1; };
      out.push({ x0: +b.x0.toFixed(1), x1: +b.x1.toFixed(1), z0: +b.z0.toFixed(1), z1: +b.z1.toFixed(1), h: +b.h.toFixed(1), N: side(0, -1, cx, b.z0), S: side(0, 1, cx, b.z1), W: side(-1, 0, b.x0, cz), E: side(1, 0, b.x1, cz), lock: Math.round(Math.hypot(cx - L.x, cz - L.z)) });
    }
    return { out, lockup: L, W: 18 * P, H: 12 * P };
  });
  for (const r of R.out) console.log('WARE', JSON.stringify(r));
  console.log('LOCKUP', JSON.stringify(R.lockup));
  // the quay between the containers and the crane, at z 700
  const Q = await ev(() => { const cb = window.__cb, out = []; for (let x = 1436; x <= 1478; x += 3) out.push(x + ':' + (cb.onRoad(x, 700) ? 'R' : cb.pointFree(x, 700, 0.5) ? '.' : '#') + ':' + cb.groundHeight(x, 700).toFixed(2)); return out.join(' '); });
  console.log('QUAY', Q);
  await tp(1448, 700, Math.PI / 2);
  await step(2);
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = -Math.PI / 2 + 0.6; cb.CameraRig.pitch = 0.5; document.getElementById('hud').hidden = true; });
  await step(0.5);
  await shot('quay');
}
export async function chopdbg2({ ev, step, shot, tp }) {
  await ev(() => { const cb = window.__cb; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); });
  const grid = (x0, x1, z0, z1, st) => ev(([x0, x1, z0, z1, st]) => { const cb = window.__cb, rows = []; for (let z = z0; z <= z1; z += st) { let r = (z + '').padStart(5) + ' '; for (let x = x0; x <= x1; x += st) r += cb.onRoad(x, z) ? 'R' : cb.pointFree(x, z, 0.4) ? '.' : '#'; rows.push(r); } return rows.join('\n'); }, [x0, x1, z0, z1, st]);
  console.log('YARD x1384..1416 z720..734\n' + await grid(1384, 1416, 720, 734, 1));
  console.log('BOX x1440..1470 z694..716\n' + await grid(1440, 1470, 694, 716, 1));
  await tp(1400, 724, 0);
  await step(2);
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = Math.PI + 0.4; cb.CameraRig.pitch = 0.3; document.getElementById('hud').hidden = true; });
  await step(0.5);
  await shot('yard');
}
// (V61) Redline Foundry, reported as buggy: where it is, what's round it, how it looks
export async function redline({ ev, step, shot, tp }) {
  await ev(() => { const cb = window.__cb; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Time.hour = 13; cb.Time.speed = 0; cb.Weather.force('clear'); });
  const g = await ev(() => {
    const cb = window.__cb, g = cb.Garages.list.find(g => g.id === 'redline');
    const over = cb.City.bldg.filter(b => b.x1 > g.x0 - 0.5 && b.x0 < g.x1 + 0.5 && b.z1 > g.z0 - 0.5 && b.z0 < g.z1 + 0.5).map(b => [b.x0, b.x1, b.z0, b.z1, +b.h.toFixed(1), b.mat, b.name || '']);
    const blip = cb.Missions.blips().find(b => /Redline/.test(b.name || ''));
    const path = []; for (let k = 0; k <= 16; k += 2) { const x = g.mouth[0] + Math.sin(g.out) * (k - 4.4), z = g.mouth[1] + Math.cos(g.out) * (k - 4.4); path.push(`${k}:${cb.onRoad(x, z) ? 'R' : cb.pointFree(x, z, 0.6) ? '.' : '#'}`); }
    const inside = (f, r) => { for (let t = 0; t <= 1; t += 0.02) { const x = f.ax + (f.bx - f.ax) * t, z = f.az + (f.bz - f.az) * t; if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return true; } return false; };
    const fin = {}; for (const G of cb.Garages.list) fin[G.id] = cb.City.fences.filter(f => inside(f, G)).length;
    fin.list = cb.City.fences.filter(f => inside(f, cb.Garages.list.find(g => g.id === 'redline'))).map(f => [f.ax, f.az, f.bx, f.bz, f.h, f.kind].map(v => typeof v === 'number' ? +v.toFixed(2) : v));
    fin.lots = (cb.City.lots || []).filter(l => l.x1 > 171 && l.x0 < 193 && l.z1 > 292 && l.z0 < 309).map(l => [l.x0, l.x1, l.z0, l.z1, l.kind || '']);
    return { fin, x0: g.x0, x1: g.x1, z0: g.z0, z1: g.z1, door: g.door, doorPt: g.doorPt, mouth: g.mouth, out: g.out, tt: g.tt, over, blip: blip && { x: blip.x, z: blip.z }, path: path.join(' '), d: cb.districtName(g.mouth[0], g.mouth[1]) };
  });
  console.log('REDLINE', JSON.stringify(g));
  const fx = Math.sin(g.out), fz = Math.cos(g.out);
  await tp(g.mouth[0] + fx * 12, g.mouth[1] + fz * 12, g.out + Math.PI);
  await step(3);
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = cb.Player.h + Math.PI; cb.CameraRig.pitch = 0.15; document.getElementById('hud').hidden = true; });
  await step(0.5);
  await shot('front');
  await ev(([x, z, h]) => { const cb = window.__cb, P = cb.Player; P.place(x, z, h); cb.CameraRig.yaw = h + Math.PI; cb.CameraRig.pitch = 0.1; }, [g.mouth[0], g.mouth[1], g.out + Math.PI]);
  await step(1.5);
  await shot('mouth');
  // drive in: a car at the mouth, pointed at the door
  const r = await ev(([x, z, h]) => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sedan', x, z, h); cb.Game.enterVehicle(v); return true; }, [g.mouth[0] + fx * 6, g.mouth[1] + fz * 6, g.out + Math.PI]);
  await step(1.5);
  for (let k = 0; k < 8; k++) { await step(0.5, ['KeyW']); }
  const inside = await ev(() => { const cb = window.__cb, P = cb.Player, v = P.vehicle, gg = cb.Garages.list.find(g => g.id === 'redline'); return { x: v && v.x, z: v && v.z, speed: v && v.speed, at: v ? !!cb.Garages.at(v.x, v.z) : null, visit: !!cb.Garages.visit, shop: cb.HUD.shopOpen }; });
  console.log('DRIVEIN', JSON.stringify(inside));
  await ev(() => { document.getElementById('hud').hidden = false; });
  await shot('drivein');
}
// (V61) why the tow truck isn't sent for a car at a hydrant
export async function towdbg({ ev, step }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; });
  await step(0.5);
  const q = await ev(() => { const cb = window.__cb, P = 80, HR = 7, PK = cb.Parking; const curbBy = s => { const i = Math.round(s.x / P), j = Math.round(s.z / P), dx = s.x - i * P, dz = s.z - j * P; if (Math.abs(dx) < Math.abs(dz)) return { x: i * P + Math.sign(dx) * (HR - 1.1), z: s.z, h: 0 }; return { x: s.x, z: j * P + Math.sign(dz) * (HR - 1.1), h: Math.PI / 2 }; }; for (const s of cb.City.small) if (s.kind === 'hydrant' && s.alive !== false) { const q = curbBy(s); if (PK.zoneAt(q.x, q.z, q.h) === 'hydrant') return q; } return null; });
  await ev((q) => { const cb = window.__cb, P0 = cb.Player; P0.place(q.x + 3, q.z + 3, 0); }, q);
  await step(2);
  await ev((q) => { const cb = window.__cb, P0 = cb.Player; for (const o of [...cb.Vehicles.list]) if (!o.isPlayer && Math.hypot(o.cx - q.x, o.cz - q.z) < 9) o.remove(); const T = cb.VTYPES.compact, v = cb.Vehicles.spawn('compact', q.x - Math.sin(q.h) * T.mo, q.z - Math.cos(q.h) * T.mo, q.h, { color: '#24344f' }); cb.Game.enterVehicle(v); v.vx = v.vz = 0; }, q);
  await step(0.6);
  await ev(() => { const cb = window.__cb, P0 = cb.Player, v = P0.vehicle; cb.Game.exitVehicle(true); P0.place(v.cx + 14, v.cz + 14, 0); });
  await step(0.6);
  const R = await ev(() => {
    const cb = window.__cb, v = cb.Parking.last, L = cb.Parking.left, P = 80, st = cb.Emergency.stopPoint(v.cx, v.cz), out = { L: L && { zone: L.zone }, st: st && { A: st.A, B: st.B } };
    const why = { range: 0, visible: 0, cars: 0, route: 0, back: 0, ok: 0 }, near = [];
    const fx = Math.sin(v.h), fz = Math.cos(v.h);
    if (st) {
      const ax = st.A[0] * P, az = st.A[1] * P, bx = st.B[0] * P, bz = st.B[1] * P, toB = (bx - ax) * fx + (bz - az) * fz > 0, from = toB ? st.A : st.B, to = toB ? st.B : st.A;
      for (let i = 0; i <= 18; i++) for (let j = 0; j <= 12; j++) {
        const x = i * P, z = j * P, dp = (x - cb.Player.x) ** 2 + (z - cb.Player.z) ** 2, dc = (x - v.cx) ** 2 + (z - v.cz) ** 2;
        if (dp < 90 * 90 || dp > 240 * 240 || dc < 100 * 100 || dc > 260 * 260) { why.range++; continue; }
        if (cb.Traffic.visible(x, z, 0.35) && cb.lineOfSight(cb.camera.position.x, cb.camera.position.z, x, z)) { why.visible++; continue; }
        const nv = cb.Vehicles.list.filter(o => (o.x - x) ** 2 + (o.z - z) ** 2 < 14 * 14); if (nv.length) { why.cars++; near.push(nv.map(o => o.type + (o.parked ? ':p' : '') + (o.owned ? ':o' : ''))); continue; }
        const r0 = cb.gridRoute ? cb.gridRoute([i, j], from) : 'nofn'; if (!r0) { why.route++; continue; }
        why.ok++;
      }
    }
    out.why = why; out.near = near.slice(0, 8); out.car = { x: v.cx, z: v.cz, type: v.type }; out.player = { x: cb.Player.x, z: cb.Player.z };
    L.ticketAt = 1e9; L.towAt = L.t + 1;
    return out;
  });
  console.log('TOW', JSON.stringify(R));
  await step(3);
  console.log('JOBS', JSON.stringify(await ev(() => window.__cb.Tow.jobs.map(j => ({ ph: j.ph, cruise: !!j.cruise })))));
}
// (V62) the bodyguard and a fist fight, frame by frame
export async function guarddbg({ ev, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Save.d.story = cb.STORY.length; cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.People.off = true; cb.Events.cool = 1e9; cb.Save.d.cash = 30000; cb.Save.d.bank = 100000; cb.Save.d.staff = null; });
  await tp(6 * 80 + 9, 5 * 80 + 30, 0);
  await step(2);
  await ev(() => { const cb = window.__cb; cb.Staff.hireGuard(); const g = cb.Staff.g, P = cb.Player; g.x = P.x - 1; g.z = P.z - 1.5; });
  await step(2);
  const id = await ev(() => { const cb = window.__cb, P = cb.Player, x = P.x + Math.sin(P.h) * 3.5, z = P.z + Math.cos(P.h) * 3.5; const p = cb.Peds.spawnAt(x, z, { look: { fem: false }, state: 'fight', h: P.h + Math.PI }); p.tough = true; p.aggro = 30; p.state = 'fight'; return p.id; });
  for (let k = 0; k < 24; k++) {
    await step(0.5);
    const r = await ev((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id), g = cb.Staff.g, P = cb.Player; cb.Player.health = 100; return { t: cb.Staff.gTarget ? cb.Staff.gTarget.id : null, st: p && p.state, hp: p && Math.round(p.hp), aggro: p && p.aggro, dG: p && g ? +Math.hypot(p.x - g.x, p.z - g.z).toFixed(2) : null, dP: p ? +Math.hypot(p.x - P.x, p.z - P.z).toFixed(2) : null, gst: g && g.state, ko: p && !!p.ko, atk: g && g.anim.atkName }; }, id);
    console.log('GD', k, JSON.stringify(r));
    if (!r.hp || r.ko) break;
  }
}
export async function staffdbg({ ev, step, tp, press }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Save.d.story = cb.STORY.length; cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.People.off = true; cb.Events.cool = 1e9; cb.Save.d.cash = 30000; cb.Save.d.bank = 100000; cb.Save.d.staff = null; });
  await tp(6 * 80 + 9, 5 * 80 + 30, 0);
  await step(3);
  await ev(() => { const cb = window.__cb; cb.Staff.hireGuard(); });
  for (let k = 0; k < 48; k++) { await step(0.5); const d = await ev(() => { const cb = window.__cb, g = cb.Staff.g, P = cb.Player; return Math.hypot(g.x - P.x, g.z - P.z); }); if (d < 3) break; }
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.CameraRig.yaw = P.h + Math.PI + 0.5; cb.CameraRig.pitch = 0.15; });
  await step(0.5);
  await step(3, ['KeyW']);
  await step(1);
  await ev(() => { const cb = window.__cb, S = cb.Staff; window.__gm = []; const o = S.gMove; S.gMove = function (g, tx, tz, dt, face) { const P = cb.Player; window.__gm.push([+(g.x - P.x).toFixed(2), +(g.z - P.z).toFixed(2), +(tx - P.x).toFixed(2), +(tz - P.z).toFixed(2)]); return o.call(this, g, tx, tz, dt, face); }; });
  const crowd = await ev(() => { const cb = window.__cb, P = cb.Player, x = P.x + Math.sin(P.h) * 1.0, z = P.z + Math.cos(P.h) * 1.0; const p = cb.Peds.spawnAt(x, z, { look: { fem: false }, state: 'stand', h: P.h + Math.PI, noMind: true }); p.standH = p.h; p.timer = 1e6; return { id: p.id, x, z }; });
  for (let k = 0; k < 16; k++) {
    await step(0.1);
    const r = await ev((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id), g = cb.Staff.g, P = cb.Player; const gm = window.__gm.slice(-1)[0]; const n = window.__gm.length; window.__gm.length = 0; return { P: [+P.x.toFixed(2), +P.z.toFixed(2), +P.h.toFixed(2), P.state], g: g && [+(g.x - P.x).toFixed(2), +(g.z - P.z).toFixed(2), g.state], c: p && [+(p.x - P.x).toFixed(2), +(p.z - P.z).toFixed(2), p.state], cr: cb.Staff.crowd ? cb.Staff.crowd.id : null, t: cb.Staff.gTarget ? cb.Staff.gTarget.id : null, gm, n, mode: cb.Staff.gMode, talk: !!cb.Dating.talk, act: !!cb.Acts.cur }; }, crowd.id);
    console.log('SD', k, JSON.stringify(r));
  }
}
export async function gundbg({ ev, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Save.d.story = cb.STORY.length; cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.People.off = true; cb.Events.cool = 1e9; cb.Save.d.cash = 30000; cb.Save.d.bank = 100000; cb.Save.d.staff = null; });
  await tp(6 * 80 + 9, 5 * 80 + 30, 0);
  await step(2);
  await ev(() => { const cb = window.__cb; cb.Staff.hireGuard(); const g = cb.Staff.g, P = cb.Player; g.x = P.x + 0.6; g.z = P.z - 1.7; });
  await step(2);
  await ev(() => { const cb = window.__cb, Sh = cb.Shots, g = cb.Staff.g; window.__sf = { fire: 0, clearT: 0, clearF: 0, hits: 0 }; const of = Sh.fire, oc = Sh.clear, oa = Sh.apply; Sh.fire = function (sh) { if (sh === cb.Staff.g) window.__sf.fire++; return of.apply(this, arguments); }; Sh.clear = function () { const r = oc.apply(this, arguments); if (r) window.__sf.clearT++; else window.__sf.clearF++; return r; }; Sh.apply = function (R, sh) { if (sh === cb.Staff.g) { window.__sf.last = R.kind + ':' + (R.who ? (R.who === cb.Player ? 'player' : R.who.id) : '') + ':' + (R.t || 0).toFixed(1); if (R.kind === 'body') window.__sf.hits++; } return oa.apply(this, arguments); }; });
  const id = await ev(() => { const cb = window.__cb, P = cb.Player, x = P.x + Math.sin(P.h) * 12, z = P.z + Math.cos(P.h) * 12; const p = cb.Peds.spawnAt(x, z, { look: { fem: false }, state: 'gunfight', h: P.h + Math.PI, hostile: true }); p.arm('pistol', { acc: 0.15, dmg: 0.1 }); p.hostile = true; p.state = 'gunfight'; return p.id; });
  for (let k = 0; k < 16; k++) {
    await step(0.5);
    const r = await ev((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id), g = cb.Staff.g, P = cb.Player; cb.Player.health = 100; return { g: g && [+(g.x - P.x).toFixed(2), +(g.z - P.z).toFixed(2), +g.h.toFixed(2)], f: p && [+(p.x - P.x).toFixed(2), +(p.z - P.z).toFixed(2)], t: cb.Staff.gTarget ? cb.Staff.gTarget.id : null, gun: g && g.gunType, gFire: +cb.Staff.gFire.toFixed(2), sf: window.__sf, st: p && p.state, hp: p && Math.round(p.hp), slot: p && p.slot }; }, id);
    console.log('GN', k, JSON.stringify(r));
    if (!r.hp) break;
  }
}
export async function ridedbg({ ev, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Save.d.story = cb.STORY.length; cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.People.off = true; cb.Events.cool = 1e9; cb.Save.d.cash = 30000; cb.Save.d.bank = 100000; cb.Save.d.staff = null; });
  await tp(6 * 80 + 9, 5 * 80 + 30, 0);
  await step(2);
  for (let run = 0; run < 3; run++) {
    const r0 = await ev(() => { const cb = window.__cb; if (!cb.Save.d.staff || !cb.Save.d.staff.driver) cb.Staff.hireDriver(); else cb.Staff.callDriver(); const v = cb.Staff.car, P = cb.Player, [x, z] = v.local(-(v.t.Wd / 2 + 0.7), 0.2); P.place(x, z, v.h - Math.PI / 2); return { x: v.cx, z: v.cz, h: +v.h.toFixed(2) }; });
    await step(0.5);
    const r1 = await ev(() => { const cb = window.__cb, v = cb.Staff.car; cb.Staff.startRide({ name: 'X', x: v.cx + 380, z: v.cz + 160 }); return { ride: !!cb.Staff.ride, x: v.cx, z: v.cz, h: +v.h.toFixed(2), path0: v.ai && v.ai.path.slice(0, 3).map(p => [+p.x.toFixed(1), +p.z.toFixed(1)]), route: v.ai && v.ai.route.slice(0, 4) }; });
    console.log('RD start', run, JSON.stringify(r0), JSON.stringify(r1));
    for (let k = 0; k < 16; k++) {
      await step(0.5);
      const r = await ev(() => { const cb = window.__cb, v = cb.Staff.car, ai = v && v.ai; if (!ai) return { noai: true, ride: !!cb.Staff.ride }; const ob = ai.lastOb; return { p: [+v.cx.toFixed(1), +v.cz.toFixed(1), +v.h.toFixed(2)], sp: +v.speed.toFixed(1), thr: +(v.throttle || 0).toFixed(2), hb: !!v.handbrake, tgt: ai.lastTarget !== undefined ? +ai.lastTarget.toFixed(1) : null, ob: ob ? { d: +ob.d.toFixed(1), what: ob.o === cb.Player ? 'player' : ob.o.type || ob.o.state || (ob.o.id !== undefined ? 'ped' + ob.o.id : '?'), parked: !!ob.o.parked, staff: !!ob.o.staffCar } : null, seg: ai.seg, rl: ai.route.length, hold: ai.hold || 0, rev: ai.rev, stuck: +(ai.stuck || 0).toFixed(1), arrived: ai.arrived, act: cb.Acts.cur && cb.Acts.cur.name }; });
      console.log('RD', run, k, JSON.stringify(r));
      if (r.noai) break;
    }
    await ev(() => { const cb = window.__cb; if (cb.Staff.ride) cb.Staff.letOut(); });
    await step(1);
    await ev(() => { const cb = window.__cb, P = cb.Player; P.place(P.x + 30 * (Math.random() - 0.5), P.z + 30 * (Math.random() - 0.5), 0); });
    await step(1);
  }
}
export async function boxesnear({ ev, step, tp, shot }) {
  await tp(493, 437, 0);
  await step(1);
  const r = await ev(() => { const cb = window.__cb, out = []; for (const b of cb.City.boxes) { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; if (Math.abs(cx - 492) < 6 && Math.abs(cz - 437) < 6) out.push([b.x0, b.x1, b.z0, b.z1, b.y0, b.y1, b.kind || b.tag || '']); } return out; });
  console.log('BX', JSON.stringify(r));
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.CameraRig.yaw = Math.PI * 1.25; cb.CameraRig.pitch = 0.5; });
  await step(0.5);
  await shot('boxes');
}
export async function fistdbg({ ev, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Save.d.story = cb.STORY.length; cb.Police.reset(); cb.Time.hour = 13; cb.Time.speed = 0; cb.People.off = true; cb.Events.cool = 1e9; cb.Save.d.cash = 30000; cb.Save.d.bank = 100000; cb.Save.d.staff = null; });
  await tp(6 * 80 + 9, 5 * 80 + 30, 0);
  await step(3);
  await ev(() => { const cb = window.__cb; cb.Staff.hireGuard(); });
  for (let k = 0; k < 48; k++) { await step(0.5); const d = await ev(() => { const cb = window.__cb, g = cb.Staff.g, P = cb.Player; return Math.hypot(g.x - P.x, g.z - P.z); }); if (d < 3) break; }
  await ev(() => { const cb = window.__cb, P = cb.Player; P.h = 0; cb.CameraRig.yaw = Math.PI; });
  await step(3, ['KeyW']);
  await step(1);
  for (let run = 0; run < 6; run++) {
    const id = await ev(() => { const cb = window.__cb, P = cb.Player, x = P.x + Math.sin(P.h) * 3.5, z = P.z + Math.cos(P.h) * 3.5; const p = cb.Peds.spawnAt(x, z, { look: { fem: false }, state: 'fight', h: P.h + Math.PI, noMind: true }); p.tough = true; p.aggro = 30; p.state = 'fight'; return p.id; });
    const rows = [];
    for (let k = 0; k < 16; k++) {
      await step(0.5);
      const r = await ev((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id), g = cb.Staff.g, P = cb.Player; cb.Player.health = 100; const th = cb.Staff.threat(); return [p ? p.state : 'gone', p ? Math.round(p.hp) : 0, p ? Math.round(p.aggro || 0) : 0, p ? +Math.hypot(p.x - P.x, p.z - P.z).toFixed(1) : 0, p && g ? +Math.hypot(p.x - g.x, p.z - g.z).toFixed(1) : 0, cb.Staff.gTarget ? cb.Staff.gTarget.id : null, th ? th.id : null, p && p.ko ? 'ko' : '', p && p.rag ? 'rag' : '', p && p.cop ? 'cop' : '']; }, id);
      rows.push(r.join(','));
      if (r[0] === 'gone' || r[1] < 30 || r[7] || r[8]) break;
    }
    console.log('FD', run, id, rows.join(' | '));
    await ev((id) => { const p = window.__cb.Peds.list.find(q => q.id === id); if (p) p.remove(); }, id);
    await step(2);
  }
}
// (for the player: where Sal is) his corner at night with the HUD on, then the big map on his corner
export async function salpics({ ev, step, shot, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Save.d.story = Math.max(cb.Save.d.story || 0, cb.STORY.length); cb.Missions.refreshGivers(); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Weather.force('clear'); cb.Time.hour = 21.5; cb.Time.speed = 0; cb.Save.d.fence = { known: true, spent: {}, low: -99, deals: 0 }; cb.People.off = true; cb.Events.cool = 1e9; });
  const sp = await ev(() => window.__cb.Loot.salSpot());
  await tp(sp.x - 2, sp.z - 16, 0);
  await step(2);
  const r = await ev(() => { const cb = window.__cb, p = cb.Loot.sal, P = cb.Player; if (p) { P.place(p.x - 5, p.z - 11, Math.atan2(5, 11)); cb.CameraRig.yaw = P.h + Math.PI + 0.25; cb.CameraRig.pitch = 0.1; } return p ? { x: p.x, z: p.z } : null; });
  await step(1.2);
  await ev(() => { for (const id of ['hint', 'toast']) { const e = document.getElementById(id); if (e) e.hidden = true; } });
  await shot('sal-street');
  await ev((s) => { const cb = window.__cb; cb.Game.openMap(); const V = cb.HUD.mapV; V.cx = s.x; V.cz = s.z; V.s = Math.min(cb.HUD.mapW, cb.HUD.mapH) / 520; cb.HUD.clampView(); cb.HUD.drawBigMap(); }, sp);
  await step(0.2);
  await shot('sal-map');
  console.log('SAL', JSON.stringify(r), JSON.stringify(sp));
}
// (for the player) the big map: Sal's corner with its label, a waypoint on it and the route from a couple of blocks off
export async function salmap({ ev, step, shot, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Save.d.story = Math.max(cb.Save.d.story || 0, cb.STORY.length); cb.Missions.refreshGivers(); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Time.hour = 21.5; cb.Time.speed = 0; cb.Save.d.fence = { known: true, spent: {}, low: -99, deals: 0 }; cb.People.off = true; cb.Events.cool = 1e9; });
  const sp = await ev(() => window.__cb.Loot.salSpot());
  await tp(sp.x - 165, sp.z + 2, Math.PI / 2);
  await step(2);
  await ev((s) => { const cb = window.__cb, H = cb.HUD; cb.Game.openMap(); H.setWaypoint({ x: s.x, z: s.z, name: 'Sal' }); const V = H.mapV, P = cb.Player; V.cx = (s.x + P.x) / 2 + 20; V.cz = (s.z + P.z) / 2 + 30; V.s = Math.min(H.mapW, H.mapH) / 470; H.clampView(); H.drawBigMap(); }, sp);
  await step(0.3);
  await ev((s) => { const cb = window.__cb, H = cb.HUD; H.drawBigMap(); const [x, y] = H.mapToScreen(s.x, s.z); H.mapHover(x, y); }, sp);
  await step(0.1);
  await shot('sal-map');
}
// (V63 prep) how the estate looks today: from the city, the air, the drive, the court, the pool, inside, the garage
export async function estatelook({ ev, shot, step, state }) {
  const cam = async (name, hour, cam, look) => {
    await ev(([hour, cam, look]) => {
      const cb = window.__cb; cb.Time.hour = hour; cb.Time.speed = 0;
      cb.Game.frame(1 / 30); cb.Game.frame(1 / 30);
      cb.camera.position.set(cam[0], cam[1], cam[2]); cb.camera.lookAt(look[0], look[1], look[2]); cb.camera.updateMatrixWorld();
      cb.Sky.mesh.position.copy(cb.camera.position);
    }, [hour, cam, look]);
    await shot(name);
  };
  await state('spawned');
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; document.getElementById('hud').hidden = true; });
  await step(1);
  const E = await ev(() => window.__cb.EST);
  await cam('aerial-day', 14, [400, 80, -40], [255, 8, -195]);
  await cam('aerial-dusk', 19.2, [160, 70, -60], [270, 8, -200]);
  await cam('front-court', 15, [318, E.y + 1.8, -150], [270, E.y + 4, -178]);
  await cam('house-from-pool', 16.5, [262, E.y + 1.7, -134], [235, E.y + 3, -178]);
  await cam('drive-from-street', 16, [331, 1.7, 10], [331, 8, -130]);
  await cam('garage-front', 14, [322, E.y + 1.8, -196], [322, E.y + 3, -230]);
  await cam('garage-inside', 14, [325, E.y + 2.2, -210], [318, E.y + 1, -244]);
  await cam('living-room', 15.5, [262, E.floorY + 1.7, -165], [225, E.floorY + 1.2, -180]);
  await cam('kitchen', 15.5, [282, E.floorY + 1.7, -165], [272, E.floorY + 1.0, -190]);
  await cam('bedroom', 15.5, [216, E.floorY + 1.7, -170], [205, E.floorY + 0.8, -190]);
  await cam('back-garden', 15, [250, E.y + 1.7, -225], [250, E.y + 3, -190]);
  await cam('roof', 17, [205, E.UY + 1.7, -160], [260, E.UY + 1, -185]);
}
// (V63) the sprint from the side: four moments of the stride at 9 m/s
export async function sprintgait({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active && cb.Missions.cleanup) cb.Missions.cleanup(cb.Missions.active); cb.Missions.active = null; cb.Police.reset(); cb.Time.hour = 12; cb.Time.speed = 0; cb.BaseLife.update = () => {}; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; document.getElementById('hud').hidden = true; });
  await tp(-300, 470, 0);
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = Math.PI; cb.Player.stamina = 100; });
  await step(0.5);
  const go = (frames) => ev((frames) => { const cb = window.__cb, I = cb.Input; for (let i = 0; i < frames; i++) { I.keys.clear(); I.keys.add('KeyW'); I.keys.add('ShiftLeft'); cb.Game.frame(1 / 30); } I.keys.clear(); const P = cb.Player, c = cb.camera; c.position.set(P.x + 4.2, P.y + 1.1, P.z + 0.4); c.lookAt(P.x, P.y + 0.95, P.z + 0.4); c.updateMatrixWorld(); return +Math.hypot(P.vx, P.vz).toFixed(2); }, frames);
  console.log('v', await go(45));
  await shot('a');
  for (const k of ['b', 'c', 'd']) { console.log('v', await go(2)); await shot(k); }
}
// (V64) the made-over estate: the gallery, the workshop, the court, the canopy, inside
export async function mansionlook({ ev, shot, step, state }) {
  const cam = async (name, hour, cam, look) => {
    await ev(([hour, cam, look]) => {
      const cb = window.__cb; cb.Time.hour = hour; cb.Time.speed = 0;
      cb.Game.frame(1 / 30); cb.Game.frame(1 / 30);
      cb.camera.position.set(cam[0], cam[1], cam[2]); cb.camera.lookAt(look[0], look[1], look[2]); cb.camera.updateMatrixWorld();
      cb.Sky.mesh.position.copy(cb.camera.position);
    }, [hour, cam, look]);
    await shot(name);
  };
  await state('spawned');
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Weather.force('clear'); cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; document.getElementById('hud').hidden = true; cb.Time.hour = 11; });
  await step(2);
  const E = await ev(() => window.__cb.EST);
  const Y = E.y, FY = E.floorY;
  const only = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  if (want('out')) {
    await cam('aerial', 15, [380, 75, -60], [255, 8, -200]);
    await cam('aerial-back', 15, [150, 60, -300], [260, 8, -200]);
    await cam('court', 15, [345, Y + 2, -135], [300, Y + 3, -190]);
    await cam('canopy', 16, [306, Y + 1.8, -170], [290, Y + 3, -177]);
    await cam('fountain', 16, [330, Y + 1.7, -165], [321, Y + 1.5, -177]);
    await cam('driveway', 14, [292, Y + 1.8, -200], [230, Y + 2.5, -212]);
    await cam('gallery-front', 14, [255, Y + 2.0, -198], [255, Y + 2.5, -240]);
    await cam('dusk-court', 19.6, [345, Y + 2, -135], [300, Y + 3, -190]);
    await cam('night-gallery', 21.5, [262, Y + 2.0, -200], [250, Y + 2.2, -240]);
  }
  if (want('in')) {
    await cam('hall', 14, [285, Y + 2.2, -218], [235, Y + 1.2, -245]);
    await cam('workshop', 14, [219, Y + 2.4, -217], [205, Y + 1.0, -245]);
    await cam('living', 15.5, [234, FY + 1.7, -163], [222, FY + 1.2, -176]);
    await cam('dining', 15.5, [281, FY + 1.7, -163.5], [272, FY + 1.3, -170]);
    await cam('kitchen', 15.5, [282, FY + 1.7, -178], [274, FY + 1.6, -192]);
    await cam('study', 15.5, [282.5, FY + 1.6, -168.6], [287, FY + 0.9, -162]);
    await cam('foyer', 15.5, [282, FY + 1.7, -172], [289, FY + 1.6, -181]);
    await cam('bedroom', 15.5, [217, FY + 1.7, -170], [205, FY + 0.8, -190]);
  }
}
export async function galleryjunk({ ev, step, state }) {
  await state('spawned');
  const r = await ev(() => {
    const cb = window.__cb, C = cb.City, A = cb.EST.gallery, inA = (x, z) => x > A.x0 - 2 && x < A.x1 + 2 && z > A.z0 - 2 && z < -194;
    const out = {};
    for (const k of Object.keys(C)) { const L = C[k]; if (!Array.isArray(L)) continue; const hits = L.filter(o => o && typeof o === 'object' && ((o.x !== undefined && o.z !== undefined && inA(o.x, o.z)) || (o.x0 !== undefined && o.z0 !== undefined && inA((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2)))); if (hits.length) out[k] = hits.slice(0, 6).map(o => JSON.stringify(o).slice(0, 140)); }
    const meshes = []; cb.scene.traverse(o => { if (o.isMesh && o.geometry && o.position && inA(o.position.x, o.position.z) && o.position.y > 5) meshes.push([o.name || o.type, o.geometry.type, +o.position.x.toFixed(1), +o.position.y.toFixed(1), +o.position.z.toFixed(1)]); });
    out.meshes = meshes.slice(0, 20);
    return out;
  });
  console.log('GJ', JSON.stringify(r, null, 1).slice(0, 4000));
}
export async function pyramid({ ev, step, state, shot }) {
  await state('spawned');
  await ev(() => { document.getElementById('hud').hidden = true; });
  const r = await ev(() => {
    const cb = window.__cb, out = [], v = new cb.THREE.Vector3();
    cb.scene.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const P = o.geometry.attributes.position, n = Math.min(P.count, 400000); let hits = 0, ex = null;
      o.updateMatrixWorld();
      if (o.isInstancedMesh) { const m = new cb.THREE.Matrix4(); let k = 0, e = null; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); if (v.x > 200 && v.x < 288 && v.z > -258 && v.z < -196) { k++; if (!e) e = [+v.x.toFixed(1), +v.y.toFixed(2), +v.z.toFixed(1)]; } } if (k) out.push({ inst: true, type: o.geometry.type, mat: o.material && o.material.type, k, e, name: o.name }); return; }
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v.x > 258 && v.x < 280 && v.z > -240 && v.z < -214 && v.y > 12.6 && v.y < 16) { hits++; if (!ex) ex = [+v.x.toFixed(1), +v.y.toFixed(2), +v.z.toFixed(1)]; } }
      if (hits) out.push({ type: o.geometry.type, mat: o.material && (o.material.type + ':' + (o.material.name || '') + (o.material === cb.World.groundMat ? ' GROUND' : '')), n: P.count, hits, ex, vis: o.visible });
    });
    return out;
  });
  console.log('PY', JSON.stringify(r));
}
