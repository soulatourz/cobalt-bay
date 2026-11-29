// ---------- V183: Texas Hold'em at the casino ----------
// node test/play.mjs pokerview
export async function pokerview({ ev, shot, step }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  // the cards: a straight flush beats quads beats a full house..., kickers count, the wheel is a straight
  const ev0 = await ev(() => {
    const cb = window.__cb, C = s => s.split(' ').map(t => ({ r: { A: 14, K: 13, Q: 12, J: 11, T: 10 }[t[0]] || +t[0], s: 'shdc'.indexOf(t[1]) })), cat = v => Math.floor(v / 759375);
    const hands = ['As Ks Qs Js Ts 2d 3c', 'Ah Ad Ac As 9d 3c 2h', 'Kh Kd Kc 9s 9d 3c 2h', '2h 7h 9h Jh Kh 3c 4d', '5h 4d 3c 2s Ah Kd Qc', 'Qh Qd Qc 7s 5h 3d 2c', 'Jh Jd 7c 7s 5h 3d 2c', 'Jh Jd 9c 7s 5h 3d 2c', 'Ah Jd 9c 7s 5h 3d 2c'];
    return { cats: hands.map(h => cat(cb.pkBest(C(h)))), kick: cb.pkBest(C('Ah Ad Kc 7s 5h 3d 2c')) > cb.pkBest(C('Ah Ad Qc 7s 5h 3d 2c')) };
  });
  ok('the hands rank right: straight flush, four of a kind, full house, flush, straight, three, two pair, a pair, high card; kickers count', JSON.stringify(ev0.cats) === JSON.stringify([8, 7, 6, 5, 4, 3, 2, 1, 0]) && ev0.kick, ev0);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; window.__toasts = []; cb.HUD.toast = (t) => window.__toasts.push(t); cb.HUD.say = () => {}; cb.Save.d.settings.tips = false; cb.Time.hour = 22; cb.Missions.startJob = () => {}; cb.Missions.startStory = () => {}; cb.Events.cool = 9999; cb.Save.d.chips = 5000; const [x, z] = cb.RES.bj[3]; cb.Player.place(x, z + 1.3, Math.PI); });
  await step(1.5);
  const a = await ev(() => { const cb = window.__cb; return { pr: cb.ResortLife.prompt(k => k), inside: cb.Casino.inside() }; });
  ok('at the fourth table in the Gilded Tide: Texas Hold\'em', /Texas Hold'em/.test(a.pr || ''), a);
  const b = await ev(() => { const cb = window.__cb; cb.ResortLife.interact(); return { open: cb.Casino.open, kind: cb.Casino.kind, title: document.getElementById('cTitle').textContent, btn: [...document.querySelectorAll('#cBtns button')].map(e => e.textContent) }; });
  ok('E sits you down: the table, three regulars, Deal', b.open && b.kind === 'poker' && /Hold'em/.test(b.title) && b.btn.includes('Deal'), b);
  // play hands out: you check or call down; the chips balance after every hand
  const res = await ev(() => {
    const cb = window.__cb, PK = cb.Poker; PK.fast = true;
    const total = () => (cb.Save.d.chips || 0) + PK.T.seats.slice(1).reduce((s, q) => s + q.stack, 0);
    const out = [];
    for (let h = 0; h < 6; h++) {
      const t0 = total(); PK.deal();
      let n = 0;
      while (PK.T.hand && !PK.T.hand.done && n++ < 60) { const H = PK.T.hand, p = H.players[H.turn]; if (p && p.s.you) PK.you('call'); else break; }
      const H = PK.T.hand, replaced = PK.T.log.some(l => /sits down/.test(l));
      out.push({ done: H.done, board: H.board.length, pot: H.pot, bal: replaced || total() === t0, log: PK.T.log[0] });
    }
    return { out, S: cb.Save.d.poker };
  });
  ok('six hands played out to the end (the regulars bet, call and fold for themselves), the pot to the winner, the chips adding up every time', res.out.every(o => o.done && o.bal) && res.S.hands === 6 && res.out.some(o => o.board === 5), res);
  // fold: out of the hand, the rest play it out
  const c = await ev(() => {
    const cb = window.__cb, PK = cb.Poker; PK.deal(); let n = 0;
    while (PK.T.hand && !PK.T.hand.done && n++ < 10) { const H = PK.T.hand, p = H.players[H.turn]; if (p && p.s.you) { PK.you('fold'); break; } else break; }
    const H = PK.T.hand; return { done: H.done, mine: H.players[0].in, log: PK.T.log.slice(0, 4) };
  });
  ok('fold: you\'re out of it, and the regulars finish the hand', c.done && !c.mine, c);
  await ev(() => { const cb = window.__cb, PK = cb.Poker; PK.deal(); });
  await step(0.3); await shot('poker');
  await ev(() => window.__cb.Casino.close());
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length}`);
}
