// ---------- V60: what you do with the jewellery you take ----------
// A smashed case is pieces (by name, where from, the hour it went missing); a pawn shop pays by how hot each one is;
// the safe at home (an arrest can't take it); keeping a piece to wear (the wardrobe's jewellery box; a police officer
// who knows a hot piece; cuffed, and it's gone); Sal after dark (55%, up to his cash), his "cousin" the sting; asking
// around; a gift (they wear it; the news); and what the bling does for you (fans, the chat-up).
export async function loot({ page, ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const done = () => console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
  const until = async (fn, max = 10, dt = 0.25, arg) => { for (let t = 0; t < max; t += dt) { const r = await ev(fn, arg); if (r) return r; await step(dt); } return await ev(fn, arg); };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const panel = () => ev(() => { const cb = window.__cb; return cb.HUD.shopOpen ? { title: document.getElementById('shopTitle').textContent, sub: document.getElementById('shopSub').textContent, rows: cb.HUD.shopItems.map(i => `${i.name} | ${i.owned ? i.ownedText : i.btnText || ''} | ${i.desc}`) } : null; });
  const row = (re) => ev((re) => { const cb = window.__cb; return cb.HUD.shopOpen ? cb.HUD.shopItems.findIndex(i => new RegExp(re).test(i.name + ' ' + (i.btnText || ''))) : -1; }, re);
  const pickRow = async (re) => { const i = await row(re); if (i < 0) return false; await ev(i => window.__cb.HUD.buy(window.__cb.HUD.shopItems[i]), i); await step(0.3); return true; };
  const opts = () => ev(() => { const T = window.__cb.Dating.talk; return T && T.opts ? T.opts.map(o => o.text) : null; });
  const choose = async (re, wait = 1.6) => {
    const i = await ev((re) => { const T = window.__cb.Dating.talk; return T && T.opts ? T.opts.findIndex(o => new RegExp(re).test(o.text)) : -1; }, re);
    if (i < 0) return false;
    await press('Digit' + ((i + 1) % 10));
    await step(wait);
    return true;
  };
  const line = () => ev(() => { const T = window.__cb.Dating.talk; return T ? T.line : null; });
  const endTalk = async () => { await ev(() => { if (window.__cb.Dating.talk) window.__cb.Dating.endTalk(); }); await step(0.6); };
  const cash = () => ev(() => window.__cb.Save.d.cash);
  const bagOf = (L) => ev((L) => { const cb = window.__cb, now = cb.Loot.now(); cb.Save.d.bag.length = 0; for (const p of L) cb.Save.d.bag.push({ id: p[0], m: p[1], v: p[2], t: now - (p[3] || 0), at: p[4] || 'the Old Quarter' }); cb.Loot.sync(); return cb.Save.d.loot; }, L);
  await ev(() => {
    const cb = window.__cb;
    if (cb.Missions.active) cb.Missions.abortAll(null);
    cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 14; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true;
    cb.People.off = true;
    const S = cb.Save.d; S.loot = 0; S.bag = []; S.safe = []; S.fence = null; S.hotJ = {}; S.heists = {}; S.cash = 50000; S.bank = 0;
    S.home.jewels = {}; S.home.style = Object.assign({}, S.home.style, { chain: 0, pendant: 0, watch: 0, ears: 0 });
    cb.Homes.wear(S.home.outfit || 0, true);
  });
  // ===== A. a case smashed: pieces =====
  const s = await ev(() => { const cb = window.__cb, L = cb.Shops.list.filter(s => s.kind === 'jewelry' && s.D > 5.5 && (s.ru1 - s.ru0) > 4.4); const sh = L[0]; return sh && { id: sh.id, x: sh.inn.x, z: sh.inn.z, face: sh.face }; });
  await tp(s.x, s.z, s.face);
  await step(2);
  const st = await ev(id => { const cb = window.__cb, rec = cb.Interiors.built.get(id); return rec && rec.cases ? rec.cases.map(c => ({ v: c.value, n: c.pcs ? c.pcs.length : 0, sum: c.pcs ? c.pcs.reduce((a, p) => a + p.v, 0) : -1 })) : null; }, s.id);
  ok('every case holds pieces, and its worth is theirs added up', st && st.length >= 4 && st.every(c => c.n >= 1 && c.sum === c.v), st);
  const g1 = await ev(id => {
    const cb = window.__cb, rec = cb.Interiors.built.get(id), c = rec.cases.find(c => !c.smashed);
    const [x, z] = rec.toW((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2);
    cb.Heist.hit(x, cb.IN_F + 1.0, z, cb.Player);
    cb.Heist.update(0.1);
    const B = cb.Save.d.bag;
    return { hit: c.smashed, n: B.length, loot: cb.Save.d.loot, sum: B.reduce((a, p) => a + p.v, 0), value: c.value, names: B.map(p => cb.Loot.name(p, true)), at: B[0] && B[0].at, note: document.querySelector('#lootChip small').textContent };
  }, s.id);
  ok('smash one: its pieces in your bag by name, and where from; the bag is worth what they are; the chip says it\'s hot', g1.hit && g1.n >= 1 && g1.sum === g1.loot && g1.loot === g1.value && g1.names.every(n => /^[A-Z][a-z]/.test(n)) && !!g1.at && /^Hot/.test(g1.note), g1);
  await ev(id => { const cb = window.__cb, rec = cb.Interiors.built.get(id); for (const p of rec.peds) if (p.staff === 'guard' && !p.removed) p.remove(); cb.Police.reset(); cb.Player.health = 100; }, s.id);
  // ===== B. the pawn shop: piece by piece, by how hot =====
  const l0 = await bagOf([['cuban', 0, 9800, 0], ['diver', 4, 7800, 30], ['diamondStuds', 1, 5600, 80, 'Northshore']]);
  const pawn = await ev(() => { const cb = window.__cb, P = cb.Player, L = cb.Shops.list.filter(s => s.name === 'PAWN SHOP' && cb.Shops.open(s)).sort((a, b) => Math.hypot(a.door.x - P.x, a.door.z - P.z) - Math.hypot(b.door.x - P.x, b.door.z - P.z)); const p = L[0]; return p && { id: p.id, x: p.inn.x, z: p.inn.z, face: p.face }; });
  await tp(pawn.x, pawn.z, pawn.face);
  await step(2);
  await ev(id => { const cb = window.__cb, rec = cb.Interiors.built.get(id), sp = rec && rec.spots.find(p => typeof p.text === 'function' && /Fence|Browse/.test(p.text())); if (sp) cb.Player.place(sp.x, sp.z, cb.Player.h); }, pawn.id);
  await step(0.5);
  const pp = await prompt();
  await press('KeyE'); await step(0.3);
  const pan = await panel();
  const c0 = await cash();
  // (a third of the hot Cuban link, 45% of the diver's watch two days on, half the cold studs)
  const want = { cuban: 3450, diver: 3500, studs: 2800, all: 9750 };
  ok('the pawn shop: "Fence the jewellery", then piece by piece: a third for the hot one, more cooling off, half cold; sell everything; ask who\'d pay more', /Fence the jewellery \(\$9,750\)/.test(pp) && pan && pan.title === 'Pawn shop' && /Sell everything \| \$9,750/.test(pan.rows[0]) && /Cuban link \| \$3,450 \| Hot/.test(pan.rows[1]) && /diver's watch \| \$3,500 \| Cooling/.test(pan.rows[2]) && /diamond studs \| \$2,800 \| Cold/.test(pan.rows[3]) && /Ask who'd pay more/.test(pan.rows[4]), { pp, pan, l0 });
  await shot('pawn');
  await pickRow('diamond studs');
  const s1 = await ev(() => ({ cash: window.__cb.Save.d.cash, n: window.__cb.Save.d.bag.length, loot: window.__cb.Save.d.loot }));
  ok('sell one piece: its price in cash, the rest still yours', s1.cash - c0 === want.studs && s1.n === 2 && s1.loot === 9800 + 7800, s1);
  await pickRow('Ask who');
  const rv = await ev(() => { const cb = window.__cb, b = cb.Missions.blips().find(b => b.name === 'Sal'); return { known: cb.Loot.known(), wp: cb.Game.waypoint && cb.Game.waypoint.name, blip: b && b.desc, rows: cb.HUD.shopItems.map(i => i.name) }; });
  ok('"Ask who\'d pay more": Sal, by Slow Roll Customs after dark; on the map, the GPS on him', rv.known && rv.wp === 'Sal' && /8 pm to 4 am/.test(rv.blip || '') && !rv.rows.some(n => /Ask/.test(n)), rv);
  await ev(() => window.__cb.HUD.closeShop());
  // (the heat: a day hot, two cooling off, then cold)
  const ht = await ev(() => { const cb = window.__cb, L = cb.Loot, now = L.now(); return [0, 23, 25, 71, 73].map(h => L.heatText({ t: now - h })); });
  ok('hot for a day, cooling off for two more, then cold', ht.join(',') === 'Hot,Hot,Cooling off,Cooling off,Cold', ht);
  // ===== C. the safe at home =====
  await ev(() => { const cb = window.__cb, L = cb.LOOT; cb.Player.place(L.safe.x1 + 0.7, (L.safe.z0 + L.safe.z1) / 2, -Math.PI / 2); cb.CameraRig.yaw = Math.PI / 2 + 0.5; cb.CameraRig.pitch = 0.25; });
  await step(1.2);
  const sp0 = await prompt();
  const sgfx = await ev(() => { const G = window.__cb.LootSafeGfx; return { built: G.built, mesh: !!G.mesh, solid: window.__cb.EST.furniture.some(f => f[5] === 'safe') }; });
  ok('the safe at home, by the bedroom wall: "Put the jewellery in the safe"', /Put the jewellery in the safe \(2 pieces\)/.test(sp0) && sgfx.built && sgfx.mesh && sgfx.solid, { sp0, sgfx });
  await shot('safe');
  await press('KeyE'); await step(0.3);
  const sf = await panel();
  ok('the safe opens: put it all away, each piece, keep one to wear', sf && sf.title === 'The safe' && /Put it all in the safe/.test(sf.rows[0]) && sf.rows.some(r => /Keep a piece to wear/.test(r)), sf);
  await pickRow('Put it all');
  await ev(() => window.__cb.Heist.lose());
  const sf1 = await ev(() => ({ bag: window.__cb.Save.d.bag.length, loot: window.__cb.Save.d.loot, safe: window.__cb.Save.d.safe.length, worth: window.__cb.Save.d.safe.reduce((a, p) => a + p.v, 0) }));
  ok('in the safe: not on you, so an arrest can\'t take it', sf1.bag === 0 && sf1.loot === 0 && sf1.safe === 2 && sf1.worth === 17600, sf1);
  // keep the Cuban link to wear
  await pickRow('Keep a piece');
  const wv = await panel();
  await pickRow('Cuban link');
  const kp = await ev(() => { const cb = window.__cb, H = cb.Save.d.home, L = cb.Player.look; return { own: !!H.jewels['cuban:0'], hot: cb.Save.d.hotJ['cuban:0'] !== undefined, chain: L.chain, metal: L.chainMetal, safe: cb.Save.d.safe.length, worn: cb.Jewels.describe(L) }; });
  ok('keep the Cuban link to wear: it\'s yours, on you, out of the safe (and known to be hot)', wv && wv.rows.some(r => /Wear it/.test(r)) && kp.own && kp.hot && kp.chain === 3 && kp.metal === 0 && kp.safe === 1, { wv, kp });
  await ev(() => window.__cb.HUD.closeShop());
  await shot('wearing');
  const wd = await ev(() => window.__cb.Homes.wardrobeItems().filter(i => i.id === 'jw').map(i => `${i.name} | ${i.btnText} | ${i.desc}`));
  ok('the wardrobe has your jewellery: the Cuban link, on, stolen and still hot', wd.some(r => /Yellow gold Cuban link \| Take off \| On you · stolen, and still hot/.test(r)), wd);
  // take it off and put it back on from the wardrobe
  const tw = await ev(() => { const cb = window.__cb, it = cb.Homes.wardrobeItems().find(i => i.id === 'jw'); it.custom(); const off = cb.Player.look.chain; const it2 = cb.Homes.wardrobeItems().find(i => i.id === 'jw'); it2.custom(); return { off, on: cb.Player.look.chain, btn: cb.Homes.wardrobeItems().find(i => i.id === 'jw').btnText }; });
  ok('take it off at the wardrobe, put it back on', tw.off === 0 && tw.on === 3 && tw.btn === 'Take off', tw);
  // ===== D. what the bling does: the chat-up, fans =====
  const st0 = await ev(() => window.__cb.Dating.style());
  await ev(() => { const cb = window.__cb, H = cb.Save.d.home; H.jewels['icedCuban:0'] = true; cb.Loot.wearSet({ id: 'icedCuban', m: 0 }, true, true); });
  const st1 = await ev(() => { const cb = window.__cb; return { s: cb.Dating.style(), bling: cb.Money.bling(), fan: cb.People.kinds().some(k => k.k === 'fan'), cash: cb.Money.total() }; });
  ok('what you have on counts: the chat-up goes better with jewellery, and with the ice on fans come up for a selfie', st0.why.includes('your jewellery') && st1.s.why.includes('the ice') && st1.s.score > st0.score && st1.bling >= 40000 && st1.fan && st1.cash < 250000, { st0, st1 });
  await ev(() => { const cb = window.__cb, H = cb.Save.d.home; delete H.jewels['icedCuban:0']; cb.Loot.wearSet({ id: 'cuban', m: 0 }, true, true); });
  // ===== E. out in town with a hot piece on: a police officer can know it =====
  await tp(6 * 80 + 9, 5 * 80 + 30, 0);
  await step(2);
  const cop = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    for (const q of [...cb.Peds.list]) if (q.cop) q.remove();
    const x = P.x + Math.sin(P.h) * 3.5, z = P.z + Math.cos(P.h) * 3.5;
    const p = cb.Peds.spawnAt(x, z, { cop: true, state: 'stand', h: Math.atan2(P.x - x, P.z - z) });
    p.standH = p.h; p.timer = 1e6;
    cb.Loot.copT = 0; cb.Loot._rng = () => 0.01;
    return p.id;
  });
  await step(1.5);
  const ct = await ev(() => { const cb = window.__cb; cb.Loot._rng = null; return { heat: cb.Police.heatLevel, said: cb.Loot.copT > 0 }; });
  ok('a police officer in front of you knows the hot Cuban link: "that\'s off the jeweller\'s job!", and you\'re wanted', ct.heat >= 1 && ct.said, ct);
  // cuffed: the hot piece you had on is kept
  await ev(() => { const cb = window.__cb; cb.Loot.cuffed(); });
  await step(3.6);
  const cf = await ev(() => { const cb = window.__cb; return { own: !!cb.Save.d.home.jewels['cuban:0'], chain: cb.Player.look.chain, style: cb.Save.d.home.style.chain }; });
  ok('cuffed with it on: the police keep the stolen chain', !cf.own && cf.chain === 0 && cf.style === 0, cf);
  await ev(() => { const cb = window.__cb; cb.Police.reset(); for (const q of [...cb.Peds.list]) if (q.cop) q.remove(); });
  // ===== F. asking around: someone in the rough blocks knows Sal =====
  await ev(() => { const cb = window.__cb; cb.Save.d.fence.known = false; cb.Game.waypoint = null; });
  await bagOf([['ropeChain', 0, 2400, 2]]);
  await tp(5 * 80 + 9, 6 * 80 + 40, 0);
  await step(3);
  const who = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const L = cb.Peds.list.filter(p => p.mind && !p.mind.managed && !p.mind.react && !p.tag && !p.partner && !p.group && !p.jogger && !p.dogWalker && !p.bench && !p.post && !p.staff && (p.state === 'walk' || p.state === 'goto' || p.state === 'idle') && !p.dead && !p.cop).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
    const p = L[0]; if (!p) return null;
    p.look.age = 0.6; p.tough = true; p.mind.op = 0; p.mind.knows = null; p.mind.next = cb.Game.time + 1e6; p.mind.goal = null; p.target = null;
    const x = P.x + Math.sin(P.h) * 1.6, z = P.z + Math.cos(P.h) * 1.6;
    p.x = x; p.z = z; p.state = 'idle'; p.timer = 1e6; p.wantH = p.h = P.h + Math.PI;
    for (const q of [...cb.Peds.list]) if (q !== p && !q.tag && !q.cop && Math.hypot(q.x - x, q.z - z) < 5) q.remove();
    return { id: p.id, d: cb.districtName(P.x, P.z), w: cb.wealthAt ? cb.wealthAt(P.x, P.z) : null };
  });
  await step(0.3);
  await press('KeyY');
  await until(() => { const T = window.__cb.Dating.talk; return T && !T.wait; }, 4, 0.2);
  const ao = await opts();
  await ev(() => { window.__cb.Loot._rng = () => 0.1; });
  await choose('buys jewellery', 2.2);
  const al = await line();
  await ev(() => { window.__cb.Loot._rng = null; });
  const ak = await ev(() => window.__cb.Loot.known());
  ok('asking around in the rough blocks: "Know anyone who buys jewellery?" "Try Sal..."', ao && ao.some(o => /buys jewellery/.test(o)) && /Sal/.test(al || '') && ak, { who, ao, al, ak });
  await endTalk();
  // ===== G. Sal, after dark =====
  await bagOf([['cuban', 0, 9800, 1], ['diver', 4, 7800, 1]]);
  // (V61: he's out at night whether or not anyone's told you about him)
  const sal0 = await ev(() => { const cb = window.__cb, sp = cb.Loot.salSpot(); cb.Time.hour = 22; cb.Save.d.fence.known = false; cb.Save.d.fence.low = -99; cb.Save.d.fence.deals = 0; cb.Save.d.fence.spent = {}; return sp; });
  await tp(sal0.x + Math.sin(sal0.h) * 8, sal0.z + Math.cos(sal0.h) * 8, sal0.h + Math.PI);
  await step(2);
  const sal = await ev(() => { const cb = window.__cb, p = cb.Loot.sal; return p ? { id: p.id, fence: p.fence, x: p.x, z: p.z, st: p.state, chain: p.look.chain, d: cb.districtName(p.x, p.z) } : null; });
  ok('after dark, Sal\'s by Slow Roll Customs in Calder Flats (in his gold chain), even if nobody\'s told you about him', sal && sal.fence === 'sal' && sal.st === 'stand' && sal.chain === 2 && /Calder/.test(sal.d), sal);
  // (in front of him, and nobody else close)
  const near = (s) => ev((s) => { const cb = window.__cb, P = cb.Player, x = s.x, z = s.z - 1.7; P.place(x, z, Math.atan2(s.x - x, s.z - z)); cb.CameraRig.yaw = P.h + Math.PI - 0.5; cb.CameraRig.pitch = 0.12; for (const q of [...cb.Peds.list]) if (!q.tag && !q.cop && q !== cb.Loot.sal && Math.hypot(q.x - x, q.z - z) < 6) q.remove(); }, s);
  await near(sal);
  await step(0.5);
  const yp = await prompt();
  await shot('sal');
  await press('KeyY');
  await until(() => { const T = window.__cb.Dating.talk; return T && !T.wait; }, 4, 0.2);
  const so = await ev(() => { const T = window.__cb.Dating.talk; return T ? { name: T.W.name, job: T.W.job.job, line: T.line, opts: T.opts.map(o => o.text) } : null; });
  const kn = await ev(() => window.__cb.Loot.known());
  ok('Y: "Talk to him" (you don\'t know him yet): "I\'m Sal." He wants to see it: sell him everything (55%), one piece, what he pays', /Talk to him/.test(yp) && so && so.name === 'Sal' && /I'm Sal/.test(so.line) && kn && so.opts.some(o => /Sell him everything \(\$9,700\)/.test(o)) && so.opts.some(o => /one piece/.test(o)), { yp, so });
  await shot('saltalk');
  const c1 = await cash();
  await choose('Sell him everything', 2.4);
  const sd = await ev(() => { const cb = window.__cb, T = cb.Dating.talk; return { cash: cb.Save.d.cash, bag: cb.Save.d.bag.length, deals: cb.Save.d.fence.deals, line: T && T.line }; });
  ok('he counts out the cash: 55 cents on the dollar, hot or not', sd.cash - c1 === 9700 && sd.bag === 0 && sd.deals === 1 && /cash/.test(sd.line || ''), { c1, sd });
  await endTalk();
  // (as much as he has on him tonight: $60,000)
  await bagOf([['icedCuban', 0, 48000, 1], ['chrono', 0, 42000, 1], ['dressWatch', 6, 38000, 1]]);
  await near(sal);
  await step(0.4);
  await press('KeyY');
  await until(() => { const T = window.__cb.Dating.talk; return T && !T.wait; }, 4, 0.2);
  const c2 = await cash();
  await choose('Sell him everything', 2.4);
  const lim = await ev(() => { const cb = window.__cb, T = cb.Dating.talk; return { cash: cb.Save.d.cash, left: cb.Save.d.bag.map(p => p.id), line: T && T.line }; });
  ok('up to the cash he has on him: the two biggest ($49,500), "Bring the rest another night"', lim.cash - c2 === 26400 + 23100 && lim.left.join() === 'dressWatch' && /all the cash/.test(lim.line || ''), { c2, lim });
  await endTalk();
  // ===== H. another night, "his cousin" =====
  await ev(() => { const cb = window.__cb; cb.Loot.dropSal(); cb.Save.d.day = (cb.Save.d.day || 0) + 1; cb.Time.hour = 22.5; cb.Loot._sting = cb.Loot.sting; cb.Loot.sting = () => true; });
  await bagOf([['ropeChain', 2, 2400, 1], ['medallion', 0, 3200, 1]]);
  await step(1.2);
  const vic = await ev(() => { const cb = window.__cb, p = cb.Loot.sal; return p ? { id: p.id, fence: p.fence, x: p.x, z: p.z, chain: p.look.chain } : null; });
  await near(vic || sal);
  await step(0.4);
  const vp = await prompt();
  await press('KeyY');
  await until(() => { const T = window.__cb.Dating.talk; return T && !T.wait; }, 4, 0.2);
  const vo = await ev(() => { const T = window.__cb.Dating.talk; return T ? { name: T.W.name, line: T.line, opts: T.opts.map(o => o.text) } : null; });
  ok('a night it isn\'t Sal: "Talk to him", Sal\'s "cousin" Vic, with an offer that\'s too good, and a way out', vic && vic.fence === 'vic' && /Talk to him/.test(vp) && vo && vo.name === 'Vic' && /cousin/.test(vo.line) && vo.opts.some(o => /Sell him everything \(\$3,650\)/.test(o)) && vo.opts.some(o => /Something's off/.test(o)), { vic, vp, vo });
  await choose('What do you pay', 2.2);
  const vq = await line();
  ok('"What do you pay?": sixty-five, and where\'s it from?', /ixty-five/.test(vq || '') && /Old Quarter/.test(vq || ''), vq);
  await shot('vic');
  await choose('Sell him everything', 1.8);
  const bl = await line();
  await step(2.2);
  const bt = await ev((id) => { const cb = window.__cb, p = cb.Peds.list.find(q => q.id === id); return { cop: p && p.cop, heat: cb.Police.heatLevel, bag: cb.Save.d.bag.length, low: cb.Loot.lying(), cops: cb.Peds.list.filter(q => q.cop && !q.removed).length, talk: !!cb.Dating.talk }; }, vic && vic.id);
  ok('sell to Vic and it\'s a sting: "Police!", three stars, what you handed over gone, two more in plain clothes; Sal lies low', /Police|PD/.test(bl || '') && bt.cop && bt.heat >= 3 && bt.bag === 0 && bt.low && bt.cops >= 3 && !bt.talk, { bl, bt });
  await shot('sting');
  await ev(() => { const cb = window.__cb; cb.Loot.sting = cb.Loot._sting; cb.Police.reset(); for (const q of [...cb.Peds.list]) if (q.cop) q.remove(); });
  await step(1);
  const lowS = await ev(() => { const cb = window.__cb, b = cb.Missions.blips().find(b => b.name === 'Sal'); return { sal: !!cb.Loot.sal, desc: b && b.desc }; });
  ok('after a sting, Sal\'s not around for a few nights (and the map says so)', !lowS.sal && /Lying low/.test(lowS.desc || ''), lowS);
  // ===== I. a gift =====
  await ev(() => { const cb = window.__cb; cb.Time.hour = 15; });
  await tp(6 * 80 + 9, 5 * 80 + 30, 0);
  await step(2.5);
  await bagOf([['diamondStuds', 1, 5600, 2, 'Northshore']]);
  const her = await ev(() => {
    const cb = window.__cb, P = cb.Player;
    const L = cb.Peds.list.filter(p => p.mind && !p.mind.managed && !p.mind.react && !p.tag && !p.partner && !p.group && !p.jogger && !p.dogWalker && !p.bench && !p.post && !p.staff && (p.state === 'walk' || p.state === 'goto' || p.state === 'idle') && !p.dead && !p.cop && p.look.fem).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
    const p = L[0]; if (!p) return null;
    p.look.age = 0.2; p.look.ears = 0; p.mind.role = 'worker'; p.mind.op = 0.3; p.mind.next = cb.Game.time + 1e6; p.mind.goal = null; p.target = null;
    const x = P.x + Math.sin(P.h) * 1.6, z = P.z + Math.cos(P.h) * 1.6;
    p.x = x; p.z = z; p.state = 'idle'; p.timer = 1e6; p.wantH = p.h = P.h + Math.PI;
    for (const q of [...cb.Peds.list]) if (q !== p && !q.tag && !q.cop && Math.hypot(q.x - x, q.z - z) < 5) q.remove();
    const W = cb.Dating.who(p), c = cb.Dating.addContact(p, W, 50, cb.Dating.tasteOf(cb.Dating.pidOf(p)));
    c.rel = 40; c.look.ears = 0;
    return { id: p.id, name: c.name, rel: c.rel };
  });
  await step(0.3);
  await press('KeyY');
  await until(() => { const T = window.__cb.Dating.talk; return T && !T.wait; }, 4, 0.2);
  const go = await opts();
  await choose('something', 0.4);
  const gm = await opts();
  await choose('diamond studs', 2.6);
  const gv = await ev((id) => { const cb = window.__cb, c = cb.Dating.people.find(c => c.name), p = cb.Peds.list.find(q => q.id === id), T = cb.Dating.talk; const cc = cb.Dating.people[cb.Dating.people.length - 1]; return { rel: cc.rel, ears: cc.look.ears, pEars: p && p.look.ears, gifts: (cc.gifts || []).map(g => g.id + (g.hot ? ':hot' : '')), bag: cb.Save.d.bag.length, line: T && T.line }; }, her && her.id);
  ok('someone you know: "Give her something ▸" (with the compliments and the flirting), the diamond studs: she lights up, wears them from now on', go && go.some(o => /Give her something/.test(o)) && go.some(o => /Flirt/.test(o)) && gm && gm.some(o => /diamond studs/.test(o)) && gv.rel >= her.rel + 16 && gv.ears === 2 && gv.pEars === 2 && gv.gifts.join() === 'diamondStuds:hot' && gv.bag === 0, { go, gm, gv });
  await shot('gift');
  await endTalk();
  // the news: she finds out
  const nw = await ev(() => { const cb = window.__cb, c = cb.Dating.people[cb.Dating.people.length - 1], g = c.gifts[0], r0 = c.rel; c.taste = Object.assign({}, c.taste || {}, { money: 0.2 }); g.seen = cb.Loot.now() - 2; cb.Loot._rng = () => 0.001; cb.Loot.newsTick(); cb.Loot._rng = null; return { r0, r1: c.rel, found: g.found }; });
  ok('a hot gift: she sees the news about the robbery, and she\'s not happy', nw.found === true && nw.r1 < nw.r0 - 15, nw);
  done();
}
