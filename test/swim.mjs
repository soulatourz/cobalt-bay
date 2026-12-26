// ---------- V18: swimming (the sea, a pool, the pond, the infinity pool at home) ----------
// node test/play.mjs swim            ONLY=sea,pool,pond,estate,drown to pick sections
export async function swim({ ev, shot, step, state, tp }) {
  const only = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const results = [];
  const check = (name, ok, info) => { results.push([name, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 13; });
  // frames in the page with keys held
  const run = (frames, keys, probe, pressAt) => ev(([frames, keys, probe, pressAt]) => {
    const cb = window.__cb, I = cb.Input, out = [];
    const f = new Function('cb', 'return ' + probe);
    for (let i = 0; i < frames; i++) {
      I.keys.clear(); for (const k of keys) I.keys.add(k);
      if (pressAt && pressAt[i]) for (const k of pressAt[i]) I.pressed.add(k);
      cb.Game.frame(1 / 30);
      out.push(f(cb));
    }
    I.keys.clear();
    return out;
  }, [frames, keys, probe, pressAt || null]);
  const P = 'cb.Player', S = `[${P}.state, +${P}.x.toFixed(1), +${P}.z.toFixed(1), +${P}.y.toFixed(2), ${P}.sw ? ${P}.sw.under : null, ${P}.sw ? +${P}.sw.breath.toFixed(2) : 1, +cb.camera.position.y.toFixed(2)]`;

  if (want('sea')) {
    // from the dry sand, walk straight out into the sea
    await tp(420, 1000, 0);
    await step(0.4);
    let r = await run(330, ['KeyW'], S);
    const i0 = r.findIndex(q => q[0] === 'swim');
    check('walking out from the beach, you end up swimming', i0 > 0, { at: i0 >= 0 ? r[i0] : r[r.length - 1] });
    await shot('sea-surface');
    // a fast crawl further out
    await run(15, ['KeyW'], S);
    r = await run(90, ['KeyW', 'ShiftLeft'], S);
    const z0 = r[0][2], z1 = r[r.length - 1][2];
    check('the crawl carries you out at a good pace (2-3 m/s)', z1 - z0 > 5 && z1 - z0 < 9.5, { m: +(z1 - z0).toFixed(1), st: r[r.length - 1][0] });
    await shot('sea-crawl');
    // dive and hold Ctrl to go deeper
    r = await run(60, ['ControlLeft', 'KeyW'], S, { 0: ['ControlLeft'] });
    const last = r[r.length - 1];
    check('Ctrl dives under', last[4] === true && last[3] < -2.6, last);
    await shot('sea-under');
    const uw = await ev(() => ({ on: window.__cb.Game && !document.getElementById('underwater').hidden }));
    check('the view goes under water with you', uw.on, uw);
    r = await run(60, [], S);
    check('your breath runs down under water', r[r.length - 1][5] < 0.98, r[r.length - 1]);
    // Space brings you up
    r = await run(90, ['Space'], S);
    const up = r.findIndex(q => q[4] === false);
    check('Space brings you back up', up >= 0, r[r.length - 1]);
    // turn round and swim back in until your feet touch
    await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = 0; });
    r = await run(420, ['KeyW', 'ShiftLeft'], S);
    const fi = r.findIndex(q => q[0] === 'foot');
    check('swimming back in, you stand up and walk out', fi > 0, fi >= 0 ? r[fi] : r[r.length - 1]);
    await shot('sea-out');
  }
  if (want('pool')) {
    // the biggest pool: step off the deck into the deep end
    const pl = await ev(() => { const cb = window.__cb; const p = [...cb.City.pools].sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0))[0]; return { x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, long: p.long, deep: p.dDeep }; });
    const deepX = pl.long === 'x' ? pl.x1 - 2 : (pl.x0 + pl.x1) / 2, deepZ = pl.long === 'x' ? (pl.z0 + pl.z1) / 2 : pl.z1 - 2;
    // on the deck beside the deep end, facing the water
    const side = pl.long === 'x' ? { x: deepX, z: pl.z0 - 1.2, h: 0 } : { x: pl.x0 - 1.2, z: deepZ, h: Math.PI / 2 };
    await tp(side.x, side.z, side.h);
    await ev((h) => { window.__cb.CameraRig.yaw = h + Math.PI; }, side.h);
    await step(0.4);
    await shot('pool-deck');
    let r = await run(60, ['KeyW'], S);
    const si = r.findIndex(q => q[0] === 'swim');
    check('stepping off the deck drops you in to swim', si > 0, si >= 0 ? r[si] : r[r.length - 1]);
    r = await run(30, [], S);
    await shot('pool-swim');
    // across to the far side: swimming at the edge climbs you out onto the deck
    r = await run(240, ['KeyW'], S);
    const out = r.findIndex((q, i) => i > 0 && q[0] === 'foot');
    const at = out > 0 ? r[out] : r[r.length - 1];
    check('swimming at the edge climbs you out onto the deck', out > 0 && Math.abs(at[3] - 0.15) < 0.2, at);
    await shot('pool-out');
  }
  if (want('pond')) {
    const pond = await ev(() => { const cb = window.__cb; return cb.HUD.mapLabels().find(l => l[0] === 'CENTRAL GREEN'); });
    // (the pond sits 25 m east and 25 m north of the park's middle)
    await tp(5 * 80 + 25 - 20, 5 * 80 - 25, Math.PI / 2);
    await ev(() => { window.__cb.CameraRig.yaw = Math.PI / 2 + Math.PI; });
    let r = await run(150, ['KeyW'], S);
    check('the pond is deep enough to swim in the middle', r.some(q => q[0] === 'swim'), r[r.length - 1]);
    await shot('pond');
    r = await run(600, ['KeyW'], S);
    check('and you walk out the other side', r[r.length - 1][0] === 'foot', r[r.length - 1]);
  }
  if (want('estate')) {
    await ev(() => { const cb = window.__cb, E = cb.EST.pool; cb.Player.place((E.x0 + E.x1) / 2, E.z0 - 1.5, 0); cb.CameraRig.yaw = Math.PI; });
    let r = await run(60, ['KeyW'], S);
    check('the infinity pool at home is deep enough to swim', r.some(q => q[0] === 'swim'), r[r.length - 1]);
    await run(20, [], S);
    await shot('estate-pool');
    await ev(() => { window.__cb.Player.place(window.__cb.Player.x, window.__cb.EST.pool.z0 - 2, 0); });
  }
  if (want('drown')) {
    // stay under too long
    await tp(420, 1000, 0);
    await run(360, ['KeyW'], S);
    const hp0 = await ev(() => window.__cb.Player.health);
    const r = await run(1500, ['ControlLeft'], `[cb.Player.health, cb.Player.sw ? cb.Player.sw.breath : 1, cb.Game.over]`, { 0: ['ControlLeft'] });
    const hurtAt = r.findIndex(q => q[0] < hp0);
    check('out of air, you start to drown', hurtAt > 0 && r[hurtAt][1] === 0, { hurtAt, secs: +(hurtAt / 30).toFixed(1) });
    check('and drowning is the end of the run', r.some(q => q[2]), r[r.length - 1]);
    await ev(() => { const cb = window.__cb; cb.Game.over = false; cb.Player.place(420, 990, 0); cb.Player.health = 100; });
  }
  const ok = results.filter(r => r[1]).length;
  console.log(`SUMMARY ${ok}/${results.length} passed` + (ok < results.length ? '; failed: ' + results.filter(r => !r[1]).map(r => r[0]).join(' | ') : ''));
}

// pools: their data, any broken geometry, and a look from above
export async function pooldbg({ ev, shot, step, tp }) {
  const info = await ev(() => {
    const cb = window.__cb, out = { pools: cb.City.pools.length, bad: [], nanMeshes: 0 };
    for (const p of cb.City.pools) if (!p.long || !(p.dDeep > 0)) out.bad.push([p.x0, p.z0, p.long, p.dDeep]);
    cb.scene.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position) { const a = o.geometry.attributes.position.array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { out.nanMeshes++; out.nanName = (o.material && o.material.customProgramCacheKey && o.material.customProgramCacheKey()) || o.name; break; } } });
    return out;
  });
  console.log('POOLS', JSON.stringify(info));
  const pl = await ev(() => { const cb = window.__cb; const p = [...cb.City.pools].sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0))[0]; return { x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1 }; });
  await tp((pl.x0 + pl.x1) / 2, pl.z0 - 3, 0);
  await ev(() => { const cb = window.__cb; cb.Time.hour = 13; cb.CameraRig.yaw = Math.PI; cb.CameraRig.pitch = 0.9; cb.CameraRig.mode = 1; });
  await step(0.5);
  await shot('pool-above');
  await ev(() => { const cb = window.__cb; cb.CameraRig.pitch = 0.35; cb.CameraRig.mode = 0; });
  await step(0.5);
  await shot('pool-low');
}

// beach and pool life at midday
export async function beachlife({ ev, shot, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Time.hour = 13; cb.Police.reset(); });
  await tp(380, 996, Math.PI);
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = Math.PI * 0.75; cb.CameraRig.pitch = 0.25; cb.CameraRig.mode = 1; });
  for (let i = 0; i < 16; i++) await step(0.5);
  const n = await ev(() => { const cb = window.__cb, L = cb.Beach.list; return { all: L.length, sun: L.filter(B => B.kind === 'sun').length, wade: L.filter(B => B.kind === 'wade').length, swim: L.filter(B => B.kind === 'swim').length, guard: L.filter(B => B.kind === 'guard').length, spots: cb.Beach.spots.length, free: cb.Humans.free.length }; });
  console.log('BEACH', JSON.stringify(n));
  await shot('beach-east');
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = Math.PI * 1.25; });
  await step(0.5);
  await shot('beach-west');
  // close to some sunbathers
  const sb = await ev(() => { const B = window.__cb.Beach.list.find(B => B.kind === 'sun'); return B ? { x: B.p.x, z: B.p.z } : null; });
  if (sb) { await tp(sb.x + 2.5, sb.z - 3, 0); await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = Math.PI * 1.15; cb.CameraRig.pitch = 0.4; cb.CameraRig.mode = 0; }); await step(0.4); await shot('sunbathers'); }
  // out in the water with the swimmers
  const sw = await ev(() => { const B = window.__cb.Beach.list.find(B => B.kind === 'swim'); return B ? { x: B.p.x, z: B.p.z } : null; });
  if (sw) { await tp(sw.x - 4, sw.z - 6, 0); await step(2); await shot('swimmers'); }
  // a hotel pool
  const pl = await ev(() => { const cb = window.__cb; const p = cb.City.pools.find(p => p.loungers && p.loungers.length); return p ? { x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1 } : null; });
  if (pl) {
    await tp(pl.x0 - 6, (pl.z0 + pl.z1) / 2 - 6, Math.PI / 2);
    await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = Math.PI * 1.35; cb.CameraRig.pitch = 0.35; });
    for (let i = 0; i < 12; i++) await step(0.5);
    const m = await ev(() => window.__cb.Beach.list.filter(B => B.pool).map(B => B.kind));
    console.log('POOL', JSON.stringify(m));
    await shot('hotel-pool');
  }
  // the end of the day: they get up and walk off the beach
  await tp(380, 996, Math.PI);
  await ev(() => { window.__cb.Time.hour = 13; });
  for (let i = 0; i < 12; i++) await step(0.5);
  const day = await ev(() => window.__cb.Beach.list.filter(B => B.spot).length);
  await ev(() => { window.__cb.Time.hour = 20.4; });
  for (let i = 0; i < 4; i++) await step(0.5);
  const eve = await ev(() => { const L = window.__cb.Beach.list.filter(B => B.spot); const st = {}; for (const B of L) st[B.p.state] = (st[B.p.state] || 0) + 1; return st; });
  await ev(() => { const cb = window.__cb; cb.CameraRig.yaw = Math.PI * 0.85; cb.CameraRig.pitch = 0.3; });
  await shot('beach-evening');
  for (let i = 0; i < 40; i++) await step(0.5);
  const later = await ev(() => window.__cb.Beach.list.filter(B => B.spot).length);
  console.log('EVENING', day, JSON.stringify(eve), later);
  // the morning: they come down to the beach
  await ev(() => { window.__cb.Time.hour = 9.2; });
  for (let i = 0; i < 24; i++) await step(0.5);
  const morn = await ev(() => { const L = window.__cb.Beach.list.filter(B => B.spot); return { n: L.length, walking: L.filter(B => B.p.state === 'goto' && B.p.target && B.p.target.then === 'bathe').length, there: L.filter(B => B.p.state === 'bathe').length }; });
  console.log('MORNING', JSON.stringify(morn));
  await shot('beach-morning');
  // gunfire clears the beach
  await ev(() => { window.__cb.Time.hour = 13; });
  for (let i = 0; i < 16; i++) await step(0.5);
  const before = await ev(() => window.__cb.Beach.list.filter(B => B.p.state === 'bathe').length);
  await ev(() => { const cb = window.__cb; cb.Brain.hear('gunshot', cb.Player.x, cb.Player.z, { by: cb.Player }); });
  await step(3);
  const after = await ev(() => { const L = window.__cb.Beach.list; return { bathe: L.filter(B => B.p.state === 'bathe' && !B.scared).length, states: L.map(B => B.p.state) }; });
  console.log('SCARE', before, JSON.stringify(after));
  await shot('beach-panic');
}

// Voices, through a stand-in speech engine (a headless browser has no real voices): story lines in each
// character's own voice, street lines only from people close by, the same voice for the same person, the
// setting turning it off.
export async function voices({ ev, step, tp }) {
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 12; });
  await tp(150, 300, 0);
  await step(1);
  const setup = await ev(() => {
    const cb = window.__cb, said = [];
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    const V = n => ({ name: n, lang: n.includes('UK') ? 'en-GB' : n.includes('FR') ? 'fr-FR' : 'en-US' });
    const fake = {
      speaking: false, pending: false,
      getVoices: () => [V('Test Samantha'), V('Test Alex'), V('Test Daniel UK'), V('Test Aria'), V('Test Thomas FR'), V('Test Fred')],
      speak(u) { said.push({ text: u.text, voice: u.voice && u.voice.name, lang: u.lang, pitch: +u.pitch.toFixed(2), rate: +u.rate.toFixed(2), volume: +u.volume.toFixed(2) }); this.speaking = true; setTimeout(() => { this.speaking = false; u.onend && u.onend(); }, 300); },
      cancel() { this.speaking = false; }, pause() {}, resume() {}, addEventListener() {},
    };
    window.__said = said;
    cb.Voices.init(fake);
    return { ok: cb.Voices.ok, all: cb.Voices.all.map(v => v.name), fem: cb.Voices.female.map(v => v.name), male: cb.Voices.male.map(v => v.name) };
  });
  console.log('SETUP', JSON.stringify(setup));
  const checks = [];
  const ck = (name, ok, info) => { checks.push([name, ok]); console.log(ok ? 'PASS' : 'FAIL', name, info === undefined ? '' : JSON.stringify(info)); };
  ck('english voices only, women and men told apart', setup.ok && !setup.all.some(n => n.includes('FR')) && setup.fem.includes('Test Samantha') && setup.male.includes('Test Alex'), setup);
  // a story line (with the subtitles cleared first, so it comes up straight away)
  const story = await ev(async () => {
    const cb = window.__cb, H = cb.HUD, wait = ms => new Promise(res => setTimeout(res, ms));
    H.subQueue.length = 0; H.subT = 0; cb.Voices.stop();
    H.say('Dee', 'Bring me a car and we can talk work.', 4);
    const dee = window.__said.find(s => s.text.startsWith('Bring me a car'));
    const held = cb.Voices.busy();
    await wait(500);
    H.subQueue.length = 0; H.subT = 0;
    H.say('Ivo', 'You owe me.', 3);
    const ivo = window.__said.find(s => s.text === 'You owe me.');
    await wait(500);
    H.subQueue.length = 0; H.subT = 0; H.el.sub.hidden = true;
    return { dee, ivo, held, free: !cb.Voices.busy() };
  });
  ck('a story line is spoken in a woman\'s voice for Dee', !!story.dee && setup.fem.includes(story.dee.voice), story.dee);
  ck('Ivo speaks in a man\'s voice', !!story.ivo && setup.male.includes(story.ivo.voice), story.ivo);
  ck('the subtitle waits for the voice, then lets go', story.held && story.free, story);
  // someone on the street, close by
  const r = await ev(async () => {
    const cb = window.__cb, P = cb.Player;
    const near = cb.Peds.spawnAt(P.x + 3, P.z + 3, { h: 0, tag: 'mission', noMind: true });
    const far = cb.Peds.spawnAt(P.x + 45, P.z + 3, { h: 0, tag: 'mission', noMind: true });
    window.__near = near; window.__far = far;
    const n0 = window.__said.length;
    cb.Brain.bark(far, 'Can anybody hear me?', 2, 'calm');
    const farSaid = window.__said.length - n0;
    cb.Brain.bark(near, 'Nice day for it.', 2, 'calm');
    const a = window.__said[window.__said.length - 1];
    await new Promise(res => setTimeout(res, 500));
    cb.Brain.bark(near, 'Hey! Watch it!', 2, 'angry');
    const b = window.__said[window.__said.length - 1];
    return { farSaid, a, b, fem: !!near.look.fem };
  });
  ck('nobody hears a voice 45 m away', r.farSaid === 0, r.farSaid);
  ck('a passer-by close by is heard', r.a && r.a.text === 'Nice day for it.' && r.a.volume > 0.2, r.a);
  ck('the same person keeps the same voice', r.a && r.b && r.a.voice === r.b.voice && r.a.pitch === r.b.pitch, [r.a && r.a.voice, r.b && r.b.voice]);
  ck('their voice matches them', r.a && (r.fem ? setup.fem : setup.male).includes(r.a.voice), { fem: r.fem, v: r.a && r.a.voice });
  // small talk: everyday things, and lines that are all strings
  const talk = await ev(() => { const cb = window.__cb; const out = []; for (let i = 0; i < 30; i++) out.push(cb.SmallTalk.pick(null)); return out; });
  ck('small talk is made of conversations', talk.every(t => Array.isArray(t) && t.length >= 2 && t.every(l => typeof l === 'string')), talk[0]);
  // turned off in Settings: silence
  const off = await ev(() => { const cb = window.__cb; cb.Save.d.settings.voices = false; const n0 = window.__said.length; cb.Brain.bark(window.__near, 'Anyone?', 2, 'calm'); cb.Voices.line('Dee', 'Hello?'); const n = window.__said.length - n0; cb.Save.d.settings.voices = true; return n; });
  ck('the Voices setting turns them off', off === 0, off);
  await ev(() => { window.__near.remove(); window.__far.remove(); });
  const failed = checks.filter(c => !c[1]).length;
  console.log(`VOICES ${checks.length - failed}/${checks.length} ${failed ? 'FAIL' : 'PASS'}`);
}
