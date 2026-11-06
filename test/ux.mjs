// ---------------- V17: user-experience audit ----------------
// node test/play.mjs ux 1280 720          desktop
// node test/play.mjs mobileux 844 390     phone, landscape (touch)
// node test/play.mjs mobileux 390 844     phone, portrait (touch)
// Every moment it captures, it also lists which visible HUD pieces overlap each other on screen.
import { writeFileSync } from 'fs';
const S = '/tmp/claude-0/-home-claude/6b7ab0c6-0601-5458-a120-4d01c814ad70/scratchpad';

export async function ux(a) { return audit(a, false); }
export async function mobileux(a) { return audit(a, true); }

async function audit({ page, ev, shot, step, press, state, tp }, touch) {
  const report = [];
  // the visible HUD pieces and where they are on screen
  const layout = () => ev(() => {
    const vis = el => { if (!el) return false; for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.hidden) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; } return true; };
    // the extent of an element's text (for full-width, centred text such as the big message)
    const textBox = el => { const r = document.createRange(); r.selectNodeContents(el); const rs = [...r.getClientRects()].filter(q => q.width > 1 && q.height > 1); if (!rs.length) return null; return { x0: Math.min(...rs.map(q => q.left)), y0: Math.min(...rs.map(q => q.top)), x1: Math.max(...rs.map(q => q.right)), y1: Math.max(...rs.map(q => q.bottom)) }; };
    const box = el => { const q = el.getBoundingClientRect(); return q.width > 1 && q.height > 1 ? { x0: q.left, y0: q.top, x1: q.right, y1: q.bottom } : null; };
    const items = [];
    const add = (name, sel, text) => { for (const el of document.querySelectorAll(sel)) { if (!vis(el)) continue; const b = text ? textBox(el) : box(el); if (b) items.push({ name: name + (document.querySelectorAll(sel).length > 1 ? '#' + (el.id || [...el.parentNode.children].indexOf(el)) : ''), ...b }); } };
    add('mission', '#mission'); add('cash', '#cash', true); add('heat', '#heat'); add('mask', '#maskChip'); add('evade', '#evade'); add('clock', '#clock', true);
    add('toast', '#toasts .toast'); add('minimap', '#minimap'); add('district', '#district', true); add('vitals', '.hud-bl .vitals');
    add('carHud', '#carHud'); add('wpnHud', '#wpnHud .wpn'); add('wstrip', '#wstrip'); add('prompt', '#prompt'); add('hint', '#hint');
    add('subtitle', '#subtitle', true); add('radio', '#radio'); add('arrest', '#arrest'); add('bigTitle', '#big h2', true); add('bigSub', '#big p', true);
    add('skill', '#skillPop'); add('passCard', '#passCard'); add('failMenu', '#failMenu'); add('wheel', '#wheel');
    add('stick', '#stick'); add('tbtn', '.tbtns .tbtn'); add('ttop', '.ttop button');
    const W = innerWidth, H = innerHeight, out = [], off = [];
    for (const it of items) if (it.x0 < -1 || it.y0 < -1 || it.x1 > W + 1 || it.y1 > H + 1) off.push(it.name);
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const A = items[i], B = items[j];
      if (A.name.startsWith('tbtn') && B.name.startsWith('tbtn')) continue;
      if (A.name.startsWith('ttop') && B.name.startsWith('ttop')) continue;
      const ox = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), oy = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0);
      if (ox > 3 && oy > 3) out.push(`${A.name} x ${B.name} (${ox | 0}x${oy | 0}px)`);
    }
    return { shown: items.map(i => i.name), overlaps: out, offscreen: off };
  });
  const moment = async (name, wait = 0) => {
    if (wait) await page.waitForTimeout(wait);
    const l = await layout();
    await shot(name);
    report.push({ name, ...l });
    console.log(`UX ${name}: ${l.overlaps.length ? 'OVERLAP ' + l.overlaps.join('; ') : 'no overlaps'}${l.offscreen.length ? ' | OFFSCREEN ' + l.offscreen.join(', ') : ''}`);
  };

  // ---- title screen and the how-to-play card ----
  await ev(() => { document.getElementById('hud').hidden = true; document.getElementById('title').hidden = false; document.getElementById('touch').hidden = true; });
  await moment('title');
  await page.click('#howBtn');
  await moment('title-how', 200);
  await ev(() => { document.getElementById('howCard').hidden = true; document.getElementById('title').hidden = true; document.getElementById('hud').hidden = false; if (document.body.classList.contains('touch')) document.getElementById('touch').hidden = false; });

  // ---- first minutes: the story opens, hints come up ----
  await page.waitForTimeout(2200);
  await step(1.5);
  await moment('foot-story-start');
  await step(4);
  await moment('foot-story-4s');
  // the stunt-jump moment: big message while a hint is up
  await ev(() => { const cb = window.__cb; cb.Save.d.hints.focusTest = 0; cb.HUD.hint('focusTest', 'Focus is charged. Press Caps Lock or X to slow time down for a few seconds.'); cb.HUD.big('Stunt jump', '$500 · 41 m', 'good'); cb.HUD.toast('Stunt jumps found: 3/12'); cb.HUD.say('Dee', 'That was a clean landing. Bring it by the shop if the axle feels loose.'); });
  await step(0.3);
  await moment('big-plus-hint');
  await step(4);

  // ---- driving ----
  await ev(() => { const cb = window.__cb; cb.Missions.abortAll(null); cb.Time.hour = 15; const P = cb.Player; const v = cb.Vehicles.spawn('sports', P.x + 3, P.z, P.h); cb.Game.enterVehicle(v); });
  await step(0.5);
  await ev(() => { const cb = window.__cb; cb.HUD.radio('Low Tide FM'); });
  await step(2, ['KeyW']);
  await moment('driving');
  // wanted, in a car
  await ev(() => window.__cb.Police.setHeat(3));
  await step(2.5, ['KeyW']);
  await moment('driving-wanted');
  await ev(() => { const cb = window.__cb; cb.Police.reset(); for (const p of [...cb.Peds.list]) if (p.cop) p.remove(); });

  // ---- on foot with a gun ----
  await ev(() => { const cb = window.__cb; cb.Game.exitVehicle(true); for (const k of ['pistol', 'smg', 'rifle']) cb.Arsenal.give(k, 120); cb.Arsenal.give('grenade', 4); cb.Arsenal.select('smg'); cb.Player.armor = 60; });
  await step(1);
  await step(0.6, []);
  await moment('foot-armed');
  if (!touch) {
    await ev(() => { window.__cb.HUD.openWheel(); window.__cb.HUD.update(1 / 30); });
    await moment('weapon-wheel');
    await ev(() => { window.__cb.HUD.closeWheel(false); });
  }

  // ---- a job passed: the medal card under the big message ----
  await ev(() => { const cb = window.__cb; cb.HUD.big('Job passed', '+$1,200', 'good'); cb.HUD.passCard({ goals: [{ label: 'No damage to the van', ok: true }, { label: 'Under 3:00', ok: false }], medal: 2 }, 151, 1); });
  await step(0.3);
  await moment('job-passed');
  await step(7);

  // ---- a job failed: the retry menu ----
  await ev(() => { const cb = window.__cb; cb.Save.d.story = Math.max(cb.Save.d.story, 1); cb.Missions.startStory(1); });
  await step(2);
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.fail(cb.Missions.active, 'The courier got away.'); });
  await step(2.2);
  await moment('fail-menu');
  await ev(() => { const cb = window.__cb; cb.Missions.giveUp(); });
  await step(1);

  // ---- cuffed ----
  await ev(() => { const cb = window.__cb; cb.Game.busted(); });
  await step(0.4);
  await moment('cuffed');
  await page.waitForTimeout(3000);
  await step(1);

  // ---- the map: open on you, point at a place, set a waypoint on it, zoom ----
  const checks = [];
  const check = (name, ok, info) => { checks.push([name, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
  await ev(() => { const cb = window.__cb; cb.Game.waypoint = null; cb.Game.openMap(); });
  await moment('map', 300);
  const m1 = await ev(() => { const H = window.__cb.HUD; const named = H.mapBlips.filter(m => m.b.name && m.x > 60 && m.y > 100 && m.x < H.mapW - 60 && m.y < H.mapH - 90); const t = named.find(m => m.b.name === 'Rook Outfitters') || named[0]; if (!t) return null; H.mapShowTip(t); return { name: t.b.name, x: t.x, y: t.y, s: H.mapV.s }; });
  check('the map opens with named places on screen', !!m1, m1);
  await moment('map-tip', 100);
  if (m1) {
    const wp = await ev((m) => { const H = window.__cb.HUD; document.getElementById('mapTip').hidden = true; H.mapTap(m.x + 4, m.y - 3, false); H.drawBigMap(); const w = window.__cb.Game.waypoint; return w && { name: w.name || null, bar: document.getElementById('mapWp').textContent }; }, m1);
    check('clicking a place sets a waypoint on it, by name', wp && wp.name === m1.name && /Waypoint: /.test(wp.bar), wp);
    const z = await ev(() => { const H = window.__cb.HUD, s0 = H.mapV.s; H.mapZoomAt(2.2, H.mapW / 2, H.mapH / 2); H.drawBigMap(); return { s0, s1: H.mapV.s }; });
    check('the map zooms in', z.s1 > z.s0 * 1.5, z);
    await moment('map-zoomed', 100);
  }
  await ev(() => window.__cb.Game.closeMap());
  await step(0.5);
  await moment('waypoint-route');
  const gps = await ev(() => { const H = window.__cb.HUD; return { pts: H.gps ? H.gps.length : 0, len: Math.round(H.routeLen()), unit: document.getElementById('speedUnit').textContent }; });
  check('a waypoint gives a GPS route with a distance', gps.pts > 1 && gps.len > 20, gps);

  // ---- menus ----
  await ev(() => { window.__cb.Game.pause(); window.__cb.HUD.showTab('pStats'); });
  await moment('pause', 300);
  await page.click('#optsBtn');
  await moment('pause-settings', 200);
  await page.click('#helpBtn');
  await moment('pause-controls', 200);
  await page.click('#jobsBtn');
  await moment('pause-jobs', 200);
  await page.click('#logBtn');
  await moment('pause-log', 200);
  const log = await ev(() => document.querySelectorAll('#pLog .le').length);
  check('the log keeps what was said and shown', log >= 5, log);
  // switching units changes the speedometer
  await page.click('#optsBtn');
  await page.selectOption('#optUnits', 'metric');
  await ev(() => window.__cb.Game.resume());
  await ev(() => { const cb = window.__cb, P = cb.Player; const v = cb.Vehicles.spawn('sedan', P.x + 3, P.z, P.h); cb.Game.enterVehicle(v); });
  await step(0.3);
  const u = await ev(() => document.getElementById('speedUnit').textContent);
  check('the speed unit follows the setting (km/h after switching from mph)', gps.unit === 'MPH' && u === 'KM/H', { before: gps.unit, after: u });
  await ev(() => { const cb = window.__cb; cb.Save.d.settings.units = 'imperial'; document.getElementById('optUnits').value = 'imperial'; cb.Game.exitVehicle(true); });
  await step(0.3);
  await ev(() => { window.__cb.HUD.openShop('arms'); });
  await moment('shop-arms', 200);
  await ev(() => { window.__cb.HUD.closeShop(); });
  await step(0.5);
  console.log(`CHECKS ${checks.filter(c => c[1]).length}/${checks.length} passed`);

  writeFileSync(S + '/ux-' + (touch ? 'touch' : 'desk') + '-' + (await ev(() => innerWidth + 'x' + innerHeight)) + '.json', JSON.stringify(report, null, 1));
  const bad = report.filter(r => r.overlaps.length || r.offscreen.length);
  console.log(`UX SUMMARY ${report.length - bad.length}/${report.length} moments clean`);
}
