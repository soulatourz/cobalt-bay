// ---------- V34: money: the bank account and cash, paying by card, ATMs, a mugging ----------
export async function money({ ev, shot, step, press, page }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  const prompt = () => ev(() => { const e = document.getElementById('prompt'); return e.hidden ? '' : e.textContent; });
  const bal = () => ev(() => { const cb = window.__cb; return { cash: cb.Save.d.cash, bank: cb.Save.d.bank, hud: document.getElementById('bank').textContent }; });
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Weather.force('clear'); cb.Time.hour = 13; cb.Time.speed = 0; cb.HUD.bigT = 0; cb.HUD.el.big.hidden = true; });
  await step(0.3);
  // ----- the account: the million went into the bank, a couple of thousand in your pocket -----
  const b0 = await bal();
  ok('the money is in the bank, $2,000 in cash, the balance under the cash', b0.cash === 2000 && b0.bank > 990000 && /BANK \$99\d,\d{3}/.test(b0.hud), b0);
  await shot('hud');
  // ----- paying by card: a coffee at a gas station's mart comes out of the account -----
  const st = await ev(() => { const cb = window.__cb, s = cb.City.stations[0].shop; cb.Player.place(s.out.x, s.out.z + 1, Math.PI); return { inn: s.inn, id: s.id }; });
  await step(1);
  await ev(([st]) => { window.__cb.Player.place(st.inn.x - 0.5, st.inn.z - 1.5, Math.PI); }, [st]);
  for (let i = 0; i < 6; i++) await step(0.5);
  const sp = await ev(([st]) => { const cb = window.__cb, rec = cb.Interiors.built.get(st.id); if (!rec) return null; const c = rec.spots.find(p => /coffee/i.test(typeof p.text === 'function' ? p.text() : p.text)), a = rec.spots.find(p => /ATM/.test(typeof p.text === 'function' ? p.text() : p.text)); return { c: c && { x: c.x, z: c.z }, a: a && { x: a.x, z: a.z } }; }, [st]);
  await ev(([sp]) => { window.__cb.Player.place(sp.c.x, sp.c.z, 0); }, [sp]);
  await step(0.3);
  const c0 = await bal();
  await press('KeyE'); await step(0.3);
  const c1 = await bal();
  ok('a coffee, paid by card: the account goes down, the cash stays', c0.bank - c1.bank === 2 && c1.cash === c0.cash, { c0, c1 });
  // nothing in the account: the cash in your pocket
  await ev(() => { window.__cb.Save.d.bankKeep = window.__cb.Save.d.bank; window.__cb.Save.d.bank = 0; });
  await press('KeyE'); await step(0.3);
  const c2 = await bal();
  ok('with the account empty, cash pays', c2.cash === c1.cash - 2, { c1, c2 });
  await ev(() => { const d = window.__cb.Save.d; d.bank = d.bankKeep; });
  // ----- the mart's ATM: $100 out, a $3 fee -----
  await ev(([sp]) => { window.__cb.Player.place(sp.a.x, sp.a.z, 0); }, [sp]);
  await step(0.3);
  const ap = await prompt();
  await press('KeyE'); await step(0.2);
  const panel = await ev(() => ({ open: !document.getElementById('shop').hidden, title: document.getElementById('shopTitle').textContent, sub: document.getElementById('shopSub').textContent, rows: [...document.querySelectorAll('#shopRows .row')].map(r => r.querySelector('.nm').textContent + '|' + r.querySelector('button').textContent + (r.querySelector('button').disabled ? '|off' : '')) }));
  await shot('atm');
  const w0 = await bal();
  await ev(() => { const b = [...document.querySelectorAll('#shopRows .row')].find(r => /Withdraw \$100$/.test(r.querySelector('.nm').textContent)); b.querySelector('button').click(); });
  await step(0.2);
  const w1 = await bal();
  const panel2 = await ev(() => ({ open: !document.getElementById('shop').hidden, sub: document.getElementById('shopSub').textContent }));
  ok('the ATM: $100 out, $103 off the account (the fee), the screen stays up with the new balance', /ATM/.test(ap) && panel.open && panel.rows.length === 5 && w1.cash === w0.cash + 100 && w0.bank - w1.bank === 103 && panel2.open && panel2.sub.includes(w1.bank.toLocaleString('en-US')), { ap, panel, w0, w1, panel2 });
  // deposit it all
  await ev(() => { const b = [...document.querySelectorAll('#shopRows .row')].find(r => /Deposit/.test(r.querySelector('.nm').textContent)); b.querySelector('button').click(); });
  await step(0.2);
  const d1 = await bal();
  ok('deposit your cash: all of it into the account', d1.cash === 0 && d1.bank === w1.bank + w1.cash, { w1, d1 });
  await ev(() => { document.getElementById('shop').hidden = true; window.__cb.HUD.shopOpen = false; });
  // ----- a bank's ATM outside: no fee -----
  const ba = await ev(() => { const cb = window.__cb, a = cb.Money.atms.find(a => a.bank); cb.Player.place(a.x + Math.sin(a.h) * 0.9, a.z + Math.cos(a.h) * 0.9, a.h + Math.PI); return { x: a.x, z: a.z, n: cb.Money.atms.length, banks: cb.Money.atms.filter(a => a.bank).length }; });
  await step(0.3);
  const bp = await prompt();
  await press('KeyE'); await step(0.2);
  const e0 = await bal();
  await ev(() => { const b = [...document.querySelectorAll('#shopRows .row')].find(r => /Withdraw \$500$/.test(r.querySelector('.nm').textContent)); b.querySelector('button').click(); });
  await step(0.2);
  const e1 = await bal();
  await ev(() => { const cb = window.__cb; cb.camera.position.set(cb.Player.x + 3, 2.2, cb.Player.z + 3); cb.camera.lookAt(cb.Player.x, 1.2, cb.Player.z); cb.camera.updateMatrixWorld(); });
  await shot('bank-atm');
  ok('a bank ATM on the street: $500 out, no fee', ba.banks >= 2 && ba.n >= 10 && /ATM/.test(bp) && e1.cash === e0.cash + 500 && e0.bank - e1.bank === 500, { ba, bp, e0, e1 });
  await ev(() => { document.getElementById('shop').hidden = true; window.__cb.HUD.shopOpen = false; });
  // ----- a mugging: night in Calder Flats, hand it over -----
  const mug = await ev(() => {
    const cb = window.__cb, C = cb.City;
    cb.Time.hour = 23; cb.Save.d.cash = 640;
    const b = C.blocks.find(b => b.d === 'L');
    cb.Player.place(b.x0 + 2, (b.z0 + b.z1) / 2, 0);
    for (const p of [...cb.Peds.list]) if (Math.hypot(p.x - cb.Player.x, p.z - cb.Player.z) < 30) p.remove();
    for (let k = 0; k < 4 && !cb.Money.mug; k++) cb.Money.startMug();
    return { ok: !!cb.Money.mug, x: cb.Player.x, z: cb.Player.z };
  });
  let m1 = null;
  for (let i = 0; i < 30; i++) { await step(0.5); m1 = await ev(() => { const cb = window.__cb, M = cb.Money.mug; return M ? { ph: M.ph, d: +Math.hypot(M.p.x - cb.Player.x, M.p.z - cb.Player.z).toFixed(1), gun: M.p.gunType } : null; }); if (m1 && m1.ph === 'demand') break; }
  const mp = await prompt();
  await ev(() => { const cb = window.__cb, M = cb.Money.mug; if (M) { cb.camera.position.set(cb.Player.x + 3.5, 2.0, cb.Player.z - 2.5); cb.camera.lookAt(M.p.x, 1.3, M.p.z); cb.camera.updateMatrixWorld(); } });
  await shot('mugger');
  await press('KeyE'); await step(0.5);
  const m2 = await ev(() => { const cb = window.__cb, M = cb.Money.mug; return { cash: cb.Save.d.cash, ph: M && M.ph, bank: cb.Save.d.bank, st: M && M.p.state }; });
  ok('a mugger at night: "your wallet", hand over the cash, he runs; the bank card is safe', mug.ok && m1 && m1.ph === 'demand' && m1.gun && /hand over your cash/i.test(mp) && m2.cash === 0 && m2.ph === 'run' && m2.bank > 0, { mug, m1, mp, m2 });
  // ----- another: a gun out, and he thinks better of it -----
  await ev(() => { const cb = window.__cb; cb.Money.reset(); cb.Save.d.cash = 300; cb.Arsenal.give('pistol', 30); cb.Arsenal.select('pistol'); for (let k = 0; k < 4 && !cb.Money.mug; k++) cb.Money.startMug(); });
  let g1 = null;
  // (K holds the gun up, aimed)
  for (let i = 0; i < 24; i++) { await step(0.5, ['KeyK']); g1 = await ev(() => { const cb = window.__cb, M = cb.Money.mug; return M ? { ph: M.ph, raised: cb.Player.raised } : { gone: true, raised: cb.Player.raised }; }); if (g1.ph === 'run' || g1.gone) break; }
  const g2 = await ev(() => ({ cash: window.__cb.Save.d.cash }));
  ok('pull a gun on him and he backs off: the cash stays yours', (g1.ph === 'run' || g1.gone) && g2.cash === 300, { g1, g2 });
  // ----- busted with no cash: the fine comes out of the account -----
  const f0 = await ev(() => { const cb = window.__cb; cb.Money.reset(); cb.Arsenal.select('fists'); cb.Save.d.cash = 0; return cb.Save.d.bank; });
  await ev(() => { window.__cb.Game.busted(); });
  await step(0.5);
  // (the walk back out of Police HQ comes after a couple of seconds of real time)
  await page.waitForTimeout(3200);
  for (let i = 0; i < 4; i++) await step(0.5);
  const f1 = await ev(() => ({ bank: window.__cb.Save.d.bank, cash: window.__cb.Save.d.cash, over: window.__cb.Game.over }));
  ok('busted with empty pockets: the fine comes out of the account', f0 - f1.bank > 150 && f1.cash === 0, { f0, f1, fine: f0 - f1.bank });
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
