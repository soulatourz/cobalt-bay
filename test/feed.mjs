// ---------- V127: Flash (the city's feed: posts, clips of what you did, the news) and the camera (L) ----------
// node test/play.mjs feed
export async function feed({ ev, shot, step, press, tp }) {
  const checks = [];
  const ok = (name, cond, info) => { checks.push([name, !!cond]); console.log((cond ? 'PASS ' : 'FAIL ') + name, info !== undefined ? JSON.stringify(info) : ''); };
  await ev(() => { const cb = window.__cb; if (cb.Missions.active) cb.Missions.abortAll(null); cb.Police.reset(); cb.Time.hour = 18.2; cb.Time.speed = 0; cb.Weather.force('clear'); delete cb.Save.d.feed; cb.Save.d.bank = 1000; });
  await tp(3 * 80 + 40, 4 * 80 + 9.2, Math.PI / 2); await step(0.5);
  // 1. the city posts
  await ev(() => { window.__cb.Feed.nextT = 0; }); await step(0.4);
  let n = await ev(() => window.__cb.Feed.S().posts.length);
  ok('the city posts', n >= 1, n);
  // 2. someone filmed what you did: a clip goes up; bare-faced and wanted, the police get your face
  await ev(() => { const cb = window.__cb, P = cb.Player; cb.Police.addHeat(1.2, 1, { x: P.x, z: P.z }, true); cb.Feed.filmed(null, { by: P, inc: {}, id: 424242, kind: 'holdup', x: P.x, z: P.z, masked: false }); cb.Feed.queue.forEach(q => q.t = cb.Game.time); });
  await step(0.4);
  const clip = await ev(() => { const cb = window.__cb, p = cb.Feed.S().posts.find(q => q.clip); return { text: p && p.text, face: cb.Police.knowFace }; });
  ok('a clip of your hold-up goes up, and with the police after you they get your face from it', /held up|robbery/i.test(clip.text || '') && clip.face, clip);
  await ev(() => window.__cb.Police.reset());
  // 3. L: the camera; a filter, a selfie, the picture
  await press('KeyL'); await step(0.3);
  let ph = await ev(() => ({ st: window.__cb.Game.state, ui: !!document.getElementById('photo') && !document.getElementById('photo').hidden, hud: getComputedStyle(document.getElementById('hud')).display }));
  ok('L: the camera opens, the game holds still, the HUD steps aside', ph.st === 'photo' && ph.ui && ph.hud === 'none', ph);
  const t0 = await ev(() => window.__cb.Game.time);
  await press('Digit2'); await press('KeyF'); await step(0.6, ['KeyA']);
  const t1 = await ev(() => window.__cb.Game.time);
  await shot('camera-selfie');
  ok('the city held still while the camera moved', Math.abs(t1 - t0) < 0.01, { t0, t1 });
  await press('Space'); await step(0.2);
  const pic = await ev(() => { const P = window.__cb.Photo; return P.shot ? { len: P.shot.img ? P.shot.img.length : 0, head: P.shot.img ? P.shot.img.slice(0, 15) : null, cap: P.shot.caption } : null; });
  await shot('camera-preview');
  ok('Space: the picture (a real JPEG of the frame) and a caption', pic && pic.head === 'data:image/jpeg' && pic.len > 8000 && /#CobaltBay/.test(pic.cap), pic);
  await press('Enter'); await step(0.3);
  const posted = await ev(() => { const cb = window.__cb, p = cb.Feed.S().posts.find(q => q.mine); return { st: cb.Game.state, mine: !!p, img: !!(p && p.img), filter: cb.renderer.domElement.style.filter }; });
  ok('Enter: posted to Flash with the picture; back to the game, the filter off the screen', posted.st === 'play' && posted.mine && posted.img && !posted.filter, posted);
  // 4. likes come in, followers with them; a brand notices
  await ev(() => { const S = window.__cb.Feed.S(); for (const p of S.posts) p.t -= 2; S.followers = 99; });
  await step(2.4);
  const lk = await ev(() => { const cb = window.__cb, S = cb.Feed.S(), p = S.posts.find(q => q.mine); return { likes: p.likes, target: p.target, followers: S.followers, deals: S.deals, bank: cb.Save.d.bank }; });
  ok('an hour or two on: the likes are in, followers up, and a brand paid for a shout-out', lk.likes > 0 && lk.followers > 99 && lk.deals >= 1 && lk.bank >= 1250, lk);
  // 5. the phone: Flash, with the posts and your picture
  await ev(() => { const D = window.__cb.Dating; D.openPhone(); D.ph.view = 'feed'; D.renderPhone(); });
  await step(0.3);
  const fv = await ev(() => ({ posts: document.querySelectorAll('#phScreen .fdPost').length, imgs: document.querySelectorAll('#phScreen .fdPost img').length }));
  await shot('flash-feed');
  ok('Flash in the phone: the posts, your picture among them', fv.posts >= 3 && fv.imgs >= 1, fv);
  await ev(() => window.__cb.Dating.closePhone());
  console.log('CHECKS', checks.filter(c => c[1]).length + '/' + checks.length);
}
