// ---------- V230: quantum choices ----------
export async function quantumview({ ev, shot, step }) {
  const checks = [], ok = (n, c, i) => { checks.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + n, i !== undefined ? JSON.stringify(i) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.speed = 0; cb.Weather.force('clear'); cb.Time.hour = 13; });
  const a = await ev(() => { const Q = window.__cb.Quantum, r = {}, w = [0.5, 0.3, 0.2], v = [0.1, 0.2, 0.7];
    const same = Q.chances(w, v, 0.4, 0), opp = Q.chances(w, v, 0.4, Math.PI); r.same = same.map(x => +x.toFixed(3)); r.opp = opp.map(x => +x.toFixed(3)); r.mix = w.map((x, k) => +(x * 0.6 + v[k] * 0.4).toFixed(3)); r.sum = [same, opp].map(p => p.reduce((x, y) => x + y, 0));
    const n = [0, 0, 0]; for (let i = 0; i < 40000; i++) n[Q.measure(opp)]++; r.got = n.map(x => +(x / 40000).toFixed(3)); return r; });
  ok('amplitudes interfere: two sides meeting in step or against each other give different chances, neither the plain mix; what comes out matches', a.sum.every(s => Math.abs(s - 1) < 1e-9) && a.opp.some((x, k) => Math.abs(x - a.mix[k]) > 0.05) && a.same.some((x, k) => Math.abs(x - a.opp[k]) > 0.1) && a.got.every((x, k) => Math.abs(x - a.opp[k]) < 0.015), a);
  const b = await ev(() => { const cb = window.__cb, W = cb.Weather, n = {}; W.kind = 'clear'; for (let i = 0; i < 30000; i++) { const k = W.next(); n[k] = (n[k] || 0) + 1 / 30000; } W.kind = 'cloudy'; const m = {}; for (let i = 0; i < 30000; i++) { const k = W.next(); m[k] = (m[k] || 0) + 1 / 30000; } W.force('clear'); return { n, m }; });
  ok('the weather is measured, at the odds it always had', Math.abs(b.n.clear - 0.5) < 0.015 && Math.abs(b.n.storm - 0.09) < 0.01 && Math.abs(b.m.rain - 0.4) < 0.015, b);
  const c = await ev(() => { const cb = window.__cb, Q = cb.Quantum, go = (fear, can, pers) => { const n = {}; for (let i = 0; i < 6000; i++) { const M = { pers }; const r = Q.reaction({}, M, {}, fear, can); n[r] = +((n[r] || 0) + 1 / 6000).toFixed(4); } return n; };
    const P = { brave: 0.5, curious: 0.7 }, all = { flee: true, film: true, watch: true, cower: false }; return { calm: go(0.1, all, P), mid: go(0.42, all, P), gun: go(1, { ...all, cower: true }, { brave: 0.2, curious: 0.5 }) }; });
  ok('reactions: hardly anyone runs from a small thing, nearly everyone runs or ducks from a gun, in between it could go either way', (c.calm.flee || 0) < 0.08 && (c.gun.flee || 0) + (c.gun.cower || 0) > 0.95 && c.mid.flee > 0.2 && c.mid.flee < 0.8 && !c.calm.cower, c);
  const d = await ev(() => { const Q = window.__cb.Quantum; let same = 0, flee = 0; for (let i = 0; i < 3000; i++) { const S = {}, can = { flee: true, film: true, watch: true }, A = { mind: { pers: { brave: 0.5, curious: 0.7 } } }, B = { mind: { pers: { brave: 0.6, curious: 0.5 } } }; A.partner = B; B.partner = A; const x = Q.reaction(A, A.mind, S, 0.42, can), y = Q.reaction(B, B.mind, S, 0.42, can); if (x === y) same++; if (x === 'flee') flee++; } return { same: same / 3000, flee: flee / 3000 }; });
  ok('two friends share one state: whatever the first does, so does the other', d.same === 1 && d.flee > 0.15 && d.flee < 0.85, d);
  await ev(() => { const cb = window.__cb; cb.Player.place(5 * 80 + 9, 6 * 80 + 30, 0); cb.Quantum.counts.plans = 0; });
  await step(20);
  const e = await ev(() => { const cb = window.__cb; return { counts: cb.Quantum.counts, goals: cb.Brain.stats.goals, info: cb.Quantum.info() }; });
  ok('out on the street people make their plans with it', e.counts.plans > 5 && Object.keys(e.goals).length >= 3, e);
  const f = await ev(() => { const cb = window.__cb, Q = cb.Quantum; cb.Save.d.settings.quantum = false; const n = Q.counts.plans, i = Q.info(); cb.Save.d.settings.quantum = true; return { n, i }; });
  ok('Settings turns it off', /Off/.test(f.i), f);
  console.log(`CHECKS ${checks.filter(Boolean).length}/${checks.length}`);
}
