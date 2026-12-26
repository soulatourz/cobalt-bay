// ---------- V40: the clothes shops: try things on, buy them piece by piece, your own outfit in the wardrobe ----------
export async function outfitter({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; cb.Save.d.bank = 50000; });
  // ----- a clothes shop in town, and its till -----
  const s = await ev(() => {
    const cb = window.__cb, L = cb.Shops.list.filter(s => s.kind === 'clothes' && s.D > 5.5 && (s.ru1 - s.ru0) > 4.4);
    const names = L.reduce((m, s) => { m[s.name] = (m[s.name] || 0) + 1; return m; }, {});
    const sh = L.find(s => s.name === 'THRIFT') || L[0];
    return sh && { id: sh.id, name: sh.name, x: sh.inn.x, z: sh.inn.z, face: sh.face, names };
  });
  ok('clothes shops in town: thrift, vintage, surf, tailor', s && Object.keys(s.names).every(n => n in { THRIFT: 1, VINTAGE: 1, 'SURF SHOP': 1, TAILOR: 1 }), s);
  if (!s) { console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length); return; }
  await tp(s.x, s.z, s.face);
  await step(1.6);
  const sp = await ev(id => { const cb = window.__cb, rec = cb.Interiors.built.get(id), p = rec && rec.spots.find(p => /clothes/.test(p.text)); if (!p) return null; cb.Player.place(p.x, p.z, cb.Player.h); return { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }; }, s.id);
  await step(0.6);
  const p0 = await ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  ok('at the till: shop for clothes', /Shop for clothes/.test(p0), { sp, p0 });
  const look0 = await ev(() => { const L = window.__cb.Player.look; return { shirt: L.shirt, topKind: L.topKind, sleeve: L.sleeve, hoodie: !!L.hoodie, pants: L.pants, shorts: !!L.shorts }; });
  await press('KeyE'); await step(0.8);
  const o0 = await ev(() => { const O = window.__cb.Outfitter, S = O.session; return S ? { name: S.name, panel: !document.getElementById('clothShop').hidden, rows: O.rows().map(r => r.name), prompt: !document.getElementById('prompt').hidden } : null; });
  ok('E opens the shop beside you: tops, trousers, shoes, hats, glasses, leave', o0 && o0.panel && o0.rows.length === 6 && /Tops/.test(o0.rows[0]) && !o0.prompt, o0);
  await step(1.2);
  await shot('panel');
  // ----- the tops: whatever you move to goes on -----
  await press('Enter'); await step(0.4);
  const tried = [];
  for (let k = 0; k < 3; k++) { await press('ArrowDown'); await step(0.35); tried.push(await ev(() => { const L = window.__cb.Player.look; return { item: window.__cb.Outfitter.session.tried && window.__cb.Outfitter.session.tried.id, sleeve: L.sleeve, neck: L.neck, shirt: L.shirt, pattern: L.pattern || 0 }; })); }
  ok('moving down the tops tries each one on you', new Set(tried.map(t => t.item)).size === 3 && tried.every(t => t.item), tried);
  await shot('try-top');
  // the hoodie: into its colours, two along, buy
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'hoodie'); });
  await press('Enter'); await step(0.3);
  await press('ArrowRight'); await press('ArrowRight'); await step(0.4);
  const b0 = await ev(() => window.__cb.Money.total());
  const col = await ev(() => { const O = window.__cb.Outfitter, r = O.rows()[O.session.sel]; return r.sw; });
  await press('Enter'); await step(0.5);
  const b1 = await ev(() => { const cb = window.__cb, H = cb.Save.d.home, L = cb.Player.look; return { bank: cb.Money.total(), outfit: H.outfit, mine: H.mine && { hoodie: H.mine.hoodie, shirt: H.mine.shirt }, on: { hoodie: !!L.hoodie, shirt: L.shirt }, info: document.getElementById('clInfo').textContent }; });
  ok('the hoodie bought: paid, on you, kept as your own outfit', b0 - b1.bank > 0 && b1.outfit === 'mine' && b1.mine.hoodie && b1.mine.shirt === col && b1.on.hoodie && b1.on.shirt === col, { col, paid: b0 - b1.bank, b1 });
  await step(0.6);
  const cam = await ev(() => { const cb = window.__cb, O = cb.Outfitter, S = O.session, C = S.cam, P = cb.Player, c = cb.camera.position; return { fit: !!(S.plan && S.plan.f.fitting), room: +O.clear(S, C.yaw).toFixed(2), dist: +C.dist.toFixed(2), d: +Math.hypot(c.x - P.x, c.z - P.z).toFixed(2), moved: +Math.hypot(P.x - S.from.x, P.z - S.from.z).toFixed(2) }; });
  ok('by the fitting room, the camera out in the aisle: nothing between it and you', cam.fit && cam.moved > 1 && cam.room >= cam.dist && cam.d > 1.6, cam);
  await shot('hoodie');
  // ----- shorts, from the bottoms -----
  await press('Escape'); await step(0.2);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.slot === 'bottom'); });
  await press('Enter'); await step(0.3);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'shorts'); });
  await step(0.3);
  await press('Enter'); await step(0.3);
  await press('Enter'); await step(0.5);
  const b2 = await ev(() => { const cb = window.__cb, H = cb.Save.d.home, L = cb.Player.look; return { mine: { hoodie: H.mine.hoodie, shorts: H.mine.shorts }, on: { hoodie: !!L.hoodie, shorts: !!L.shorts } }; });
  ok('shorts too: the hoodie stays, both on and kept', b2.mine.hoodie && b2.mine.shorts && b2.on.hoodie && b2.on.shorts, b2);
  await step(0.8);
  await shot('shorts');
  // ----- try something on and walk away from it: back to what you bought -----
  await press('Escape'); await step(0.2);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.slot === 'top'); });
  await press('Enter'); await step(0.3);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'shirt'); O.hoverTry(); });
  await step(0.4);
  const t1 = await ev(() => ({ collar: !!window.__cb.Player.look.collar }));
  await press('Escape'); await step(0.2); await press('Escape'); await step(0.6);
  const left = await ev(() => { const cb = window.__cb, L = cb.Player.look, e = document.getElementById('prompt'); return { open: !!cb.Outfitter.session, panel: !document.getElementById('clothShop').hidden, hoodie: !!L.hoodie, collar: !!L.collar, shorts: !!L.shorts, prompt: e.hidden ? '' : e.textContent }; });
  ok('a shirt tried on and left: back at the till in what you bought', t1.collar && !left.open && !left.panel && left.hoodie && !left.collar && left.shorts && /Shop for clothes/.test(left.prompt), { t1, left });
  // ----- the wardrobe at home has it, and it comes back after changing -----
  const w = await ev(() => { const cb = window.__cb; const items = cb.Homes.wardrobeItems(); cb.Homes.wear(1, true); const suit = !!cb.Player.look.jacket; cb.Homes.wear('mine', true); return { names: items.map(i => i.name), suit, back: !!cb.Player.look.hoodie && !!cb.Player.look.shorts }; });
  ok('your own outfit in the wardrobe, worn again after the suit', w.names.includes('Your own') && w.suit && w.back, w);
  // ----- the casino's door: a hoodie won't do, a jacket will -----
  const door = await ev(() => { const cb = window.__cb, H = cb.Save.d.home; const a = cb.Casino.dressed(); const keep = H.mine; H.mine = Object.assign({}, keep, cb.CLOTH_ITEMS.jacket.look('#23262c'), cb.CLOTH_ITEMS.chinos.look('#1d2433')); const b = cb.Casino.dressed(); H.mine = keep; return { hoodie: a, jacket: b }; });
  ok('the casino door: not in a hoodie, yes in a jacket', !door.hoodie && door.jacket, door);
  // ----- each shop its own stock and prices -----
  const st = await ev(() => { const cb = window.__cb, O = cb.Outfitter, out = {}; for (const n of Object.keys(cb.CLOTH_SHOPS)) { const S = { shop: cb.CLOTH_SHOPS[n] }; out[n] = { n: S.shop.stock.length, tee: S.shop.stock.includes('tee') ? O.price('tee', S) : null, suit: S.shop.stock.includes('suit') ? O.price('suit', S) : null, board: S.shop.stock.includes('board') }; } return out; });
  ok('each shop its own stock and prices: a thrift tee cheaper than a vintage one, suits at the tailor, board shorts at the surf shop', st.THRIFT.tee < st.VINTAGE.tee && st.TAILOR.suit > 1000 && st['SURF SHOP'].board && !st.THRIFT.board, st);
  // ----- not enough money -----
  await ev(() => { const cb = window.__cb; cb.Save.d.bank = 0; cb.Save.d.cash = 3; });
  await press('KeyE'); await step(0.5);
  await press('Enter'); await step(0.3);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'tee'); });
  await press('Enter'); await step(0.3); await press('Enter'); await step(0.3);
  const poor = await ev(() => ({ info: document.getElementById('clInfo').textContent, shirt: window.__cb.Save.d.home.mine.hoodie }));
  ok('too little in the account: nothing bought', /Not enough/.test(poor.info) && poor.shirt, poor);
  // ----- a hat, close up -----
  await ev(() => { const cb = window.__cb; cb.Save.d.bank = 50000; });
  await press('Escape'); await step(0.2); await press('Escape'); await step(0.2);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.slot === 'hat'); });
  await press('Enter'); await step(0.3);
  await ev(() => { const O = window.__cb.Outfitter; O.session.sel = O.rows().findIndex(r => r.id === 'cap'); O.hoverTry(); });
  await step(1.6);
  await shot('cap');
  await press('Escape'); await press('Escape'); await press('Escape'); await step(0.4);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
