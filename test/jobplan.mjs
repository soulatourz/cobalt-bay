// ---------- V131: planning a bank job - the board, scouting with the camera, the code, the alarm line, a clean car, the job ----------
// node test/play.mjs jobplan
export async function jobplan({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 11; cb.Time.speed = 0; cb.Weather.force('clear'); cb.Save.d.plan = null; cb.Save.d.banks = {}; cb.Save.d.bank = 100000; cb.Save.d.cash = 500; cb.Arsenal.give('pistol', 60); cb.Arsenal.select('pistol'); delete cb.Save.d.duo; cb.Duo.reset(); });
  const b = await ev(() => { const cb = window.__cb, P = cb.Player; const L = cb.Banks.list.filter(s => cb.Shops.open(s, 11)).sort((a, c) => Math.hypot(a.door.x - 600, a.door.z - 500) - Math.hypot(c.door.x - 600, c.door.z - 500)); const s = L[0]; cb.JobPlan.start(s); return { id: s.id, name: s.bankName, x: s.out.x, z: s.out.z, face: s.face, dx: s.door.x, dz: s.door.z }; });
  // 1. the board in the phone
  const board = async () => ev(() => { const D = window.__cb.Dating; if (!D.ph) D.openPhone(); D.ph.view = 'plan'; D.renderPhone(); return [...document.querySelectorAll('#phScreen .phRow')].map(e => e.textContent); });
  let rows = await board();
  await shot('board');
  ok('the board: scout it, the vault code, the alarm line, a clean car', rows.some(t => /Scout it/.test(t)) && rows.some(t => /vault code/.test(t)) && rows.some(t => /alarm line/.test(t)) && rows.some(t => /clean car/.test(t)), rows);
  await ev(() => window.__cb.Dating.closePhone());
  // 2. scouting: a picture of its front with the camera
  await ev(([x, z, dx, dz]) => { const cb = window.__cb, P = cb.Player, ux = x - dx, uz = z - dz, ul = Math.hypot(ux, uz) || 1; const px = x + ux / ul * 9, pz = z + uz / ul * 9, h = Math.atan2(dx - px, dz - pz); P.place(px, pz, h); cb.CameraRig.yaw = h + Math.PI; }, [b.x, b.z, b.dx, b.dz]);
  await step(0.5);
  await press('KeyL'); await step(0.3);
  await press('Space'); await step(0.2);
  await shot('scouting');
  await ev(() => window.__cb.Photo.close()); await step(0.2);
  let S = await ev(() => Object.assign({}, window.__cb.JobPlan.S()));
  ok('a picture of its front: scouted', S.scouted, S);
  // 3. the vault code, from the board
  const m0 = await ev(() => window.__cb.Money.total());
  await board(); await ev(() => { const D = window.__cb.Dating; D.ph.opts[1].fn(); D.closePhone(); });
  const m1 = await ev(() => window.__cb.Money.total());
  S = await ev(() => Object.assign({}, window.__cb.JobPlan.S()));
  ok('the vault code bought ($12,000)', S.code && m0 - m1 === 12000, { S, paid: m0 - m1 });
  // 4. the alarm line: the box on the front wall
  const box = await ev(() => { const cb = window.__cb, s = cb.JobPlan.bank(), q = cb.JobPlan.boxAt(s); cb.Player.place(q.x + Math.sin(q.h) * 0.6, q.z + Math.cos(q.h) * 0.6, q.h + Math.PI); return q; });
  await step(0.4);
  const pr = await ev(() => document.getElementById('prompt') ? document.getElementById('prompt').textContent : '');
  await shot('alarm-box');
  await press('KeyE'); await step(4.6);
  S = await ev(() => Object.assign({}, window.__cb.JobPlan.S()));
  ok('the box on its front wall: E, a few seconds, the line cut', /Cut the alarm line/.test(pr) && S.wire, { pr, S });
  // 5. a clean car
  await board(); await ev(() => { const D = window.__cb.Dating; D.ph.opts[3].fn(); if (D.ph) D.closePhone(); });
  const car = await ev(() => { const cb = window.__cb, v = cb.JobPlan.carV(), s = cb.JobPlan.bank(); return v ? { d: Math.round(Math.hypot(v.x - s.out.x, v.z - s.out.z)), locked: v.locked, blip: cb.JobPlan.blips().some(x => /clean car/.test(x.name)) } : null; });
  ok('a clean car a block or two away, unlocked, on the map', car && car.d > 40 && car.d < 170 && !car.locked && car.blip, car);
  // 6. the job: in, gun up, the plan in force; the code opens the vault without the manager
  await tp(b.x, b.z, b.face); await step(1.5); await step(1.3, ['KeyW']); await step(0.6);
  await ev((id) => { const cb = window.__cb, s = cb.Shops.list[id], rec = cb.Interiors.built.get(id); if (!rec) return; const [x, z] = rec.toW((s.ru1 - s.ru0) * 0.62, s.plan.cz1 + 1.3); cb.Player.x = x; cb.Player.z = z; }, b.id);
  await step(0.3);
  await step(0.8, ['KeyK']);
  const J = await ev(() => { const J = window.__cb.Banks.job; return J ? { plan: !!J.plan, alarm: Math.round(J.alarm), vault: J.vaultCash } : null; });
  ok('the job starts with the plan in force: the alarm slow (cut line)', J && J.plan && J.alarm >= 50, J);
  await ev((id) => { const cb = window.__cb, s = cb.Shops.list[id], rec = cb.Interiors.built.get(id); const [x, z] = rec.toW(s.plan.vx + 0.55, s.plan.vz + 1.2); cb.Player.x = x; cb.Player.z = z; }, b.id);
  for (let i = 0; i < 8; i++) { await step(0.5); if (await ev(() => { const J = window.__cb.Banks.job; return J && J.s.vaultOpen; })) break; }
  const v1 = await ev(() => { const J = window.__cb.Banks.job; return J ? { vault: J.vault, open: J.s.vaultOpen } : null; });
  await shot('vault-code');
  ok('at the vault door, the code: it opens, no manager needed', v1 && v1.open, v1);
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
