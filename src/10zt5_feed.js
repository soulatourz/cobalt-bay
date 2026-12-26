// ============================================================
// V127: Flash, the city's feed, and the camera on your phone.
//  - Flash, in your phone (I): what the city's posting. The weather, the traffic, the night out; and you. Anyone
//    who films something you did (Brain: the ones who get their phones out) posts it: "someone just held up the
//    corner shop on Harbor Row". Masked, it's a stranger in a mask. Bare-faced with the police after you, the clip
//    gives them your face.
//  - L: the camera. The game holds still; the mouse (or A/D, W/S) moves round you, F turns it round for a selfie,
//    1 to 5 change the filter, Space takes it, Enter posts it. Likes come in over the next hour or so: a good light,
//    a good car, your partner in it, the middle of a chase. Followers come with them, and brands notice: a few
//    hundred dollars a post, into the bank.
// ============================================================
const FEED = { keep: 40, imgs: 6, ambient: [55, 110], w: 480, h: 270 };
const FEED_NAMES = ['mara', 'devin', 'lu', 'kobi', 'tess', 'rafa', 'jun', 'odile', 'bex', 'santi', 'nia', 'pax', 'wren', 'ezra', 'cleo', 'imo', 'dax', 'yara', 'lio', 'sol'];
const FEED_TAILS = ['_bay', '.cb', '99', '_irl', 'lens', '_xo', '.wav', '_eats', 'drives', '_sees', '2k', '_daily'];
const FEED_FILTERS = [['Natural', ''], ['Warm', 'sepia(.28) saturate(1.25) contrast(1.05)'], ['Cool', 'saturate(.9) hue-rotate(-12deg) brightness(1.04)'], ['Mono', 'grayscale(1) contrast(1.15)'], ['Neon', 'saturate(1.7) contrast(1.15) hue-rotate(8deg)']];
const FEED_CLIP = {
  shots: ['Shots fired in {d}!! everybody get inside', 'Gunshots on {d} rn. Not fireworks.'],
  shootPed: ['Someone just got shot in {d}. I\'m shaking. Video\'s rough', 'Somebody opened fire in {d}. Ambulance on the way'],
  killPed: ['I think someone just got killed in {d}. I can\'t believe I filmed this', 'Sirens all over {d}. Someone\'s not getting up'],
  explosion: ['A CAR JUST BLEW UP in {d}', 'The whole street shook. {d}. What was that'],
  hitPed: ['This driver just ran someone down in {d} and kept going', 'Hit and run in {d}. Got the car on video'],
  carjack: ['Somebody dragged a driver out of their car in {d}, broad daylight', 'Carjacking in {d}. Just like that'],
  mugging: ['Just watched someone get robbed at gunpoint in {d}', 'Gun in someone\'s face in {d}. Over in ten seconds'],
  holdup: ['{d}: the shop on the corner\'s getting held up RIGHT NOW', 'Armed robbery in {d}. Clerk had their hands up'],
  theft: ['Window smashed, car gone. {d}. Not their car', 'Watched someone steal a car in {d} in about six seconds'],
  brandish: ['Someone waving a gun around in {d}, stay away', 'Gun out on the sidewalk in {d}??'],
  punch: ['Fight in {d} lol', 'Two people going at it in {d}'],
};
const FEED_AMBIENT = [
  [() => Time.hour > 5.5 && Time.hour < 9, 'Morning in {d}. Coffee first, people second'],
  [() => Time.hour > 17 && Time.hour < 19.8, 'Golden hour from {d} hits different'],
  [() => Time.hour > 21 || Time.hour < 3, '{d} at night is a whole other city'],
  [() => Weather.kind === 'rain' || Weather.kind === 'storm', 'Rain again. Washed my car yesterday. Of course'],
  [() => Weather.kind === 'fog', 'Fog rolling over {d}. The bridge is just gone'],
  [() => Weather.kind === 'clear' && Time.hour > 10 && Time.hour < 17, 'Not a cloud over {d}. Beach, anyone?'],
  [() => true, 'Who keeps honking on {d}'],
  [() => true, 'Traffic out of {d} is a parking lot rn'],
  [() => true, 'Best tacos in Cobalt Bay are in {d} and I will not be taking questions'],
  [() => true, 'Saw a guy walking a cat on a leash in {d}. Living his best life'],
  [() => true, 'Rent in {d} is a crime and nobody\'s calling the cops on that'],
  [() => Police.heatLevel >= 2, 'Like six police cars just flew down {d} 🚨'],
  [() => Police.heatLevel >= 4, 'Helicopter over {d} for twenty minutes. What did they DO'],
];
const FEED_BRANDS = [[100, 'Velora Eyewear', 250], [250, 'Tidewater Coffee', 400], [500, 'Kestrel Sneakers', 800], [1000, 'Bayline Energy', 1500], [2500, 'Marlowe Watches', 4000], [6000, 'Halden Motors', 9000]];
const Feed = {
  nextT: 20, clips: new Set(), queue: [], growT: 0,
  S() { return Save.d.feed || (Save.d.feed = { followers: 12, posts: [], deals: 0, seen: 0 }); },
  handle() { return '@' + pick(FEED_NAMES) + pick(FEED_TAILS); },
  now() { return Heist.hours(); },
  post(o) {
    const S = this.S();
    const p = Object.assign({ id: Math.random().toString(36).slice(2, 9), t: this.now(), likes: 0, views: 0, target: randi(3, 60), by: this.handle() }, o);
    S.posts.unshift(p);
    if (S.posts.length > FEED.keep) S.posts.length = FEED.keep;
    // (only the newest of your photos keep their pictures)
    let n = 0; for (const q of S.posts) if (q.img && ++n > FEED.imgs) delete q.img;
    return p;
  },
  // someone got their phone out at something you did
  filmed(p, S) {
    if (!S || S.by !== Player || !S.inc || this.clips.has(S.id) || !FEED_CLIP[S.kind]) return;
    this.clips.add(S.id);
    if (this.clips.size > 200) this.clips.clear();
    this.queue.push({ t: Game.time + rand(14, 40), kind: S.kind, x: S.x, z: S.z, masked: !!S.masked });
  },
  // the bigger things make the news
  news(text) { this.post({ by: '@cobaltbaynews', text, target: randi(400, 1800), news: true }); this.ping('@cobaltbaynews', text); },
  ping(by, text) { HUD.toast(`Flash · ${by}: ${text.length > 60 ? text.slice(0, 58) + '…' : text}`); },
  update(dt) {
    if (Game.state !== 'play' || !Game.started) return;
    const S = this.S();
    // clips go up a little while after
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const q = this.queue[i]; if (Game.time < q.t) continue;
      this.queue.splice(i, 1);
      const d = districtName(q.x, q.z) || 'town';
      const text = pick(FEED_CLIP[q.kind]).replace('{d}', d) + (q.masked ? '. Mask on, couldn\'t see a face' : '. Got a clear look at them');
      const by = this.handle();
      this.post({ by, text, clip: true, target: randi(80, 900), masked: q.masked });
      this.ping(by, text);
      // (your face, on everyone's phone: with the police after you, they have it now)
      if (!q.masked && Police.heatLevel > 0 && !Police.knowFace) { Police.knowFace = true; HUD.toast('A clip of you is going round Flash: the police have your face now.'); }
    }
    // the city talks
    if ((this.nextT -= dt) <= 0) {
      this.nextT = rand(FEED.ambient[0], FEED.ambient[1]);
      const ok = FEED_AMBIENT.filter(a => a[0]());
      const P = Player, q = Missions.ringPointAround ? Missions.ringPointAround(P.x, P.z, 60, 600) : null;
      const d = districtName(q ? q.x : P.x, q ? q.z : P.z) || 'town';
      if (ok.length) this.post({ text: pick(ok)[1].replace('{d}', d) });
    }
    // likes come in
    if ((this.growT -= dt) <= 0) {
      this.growT = 2;
      const now = this.now();
      for (const p of S.posts) {
        if (now - p.t > 24 || p.likes >= p.target) continue;
        const k = clamp((now - p.t) / 1.2, 0.05, 1);
        const was = p.likes;
        p.likes = Math.min(p.target, Math.max(p.likes, Math.round(p.target * (1 - Math.exp(-3 * k)))));
        p.views = Math.max(p.views, p.likes * randi(6, 14));
        if (p.mine && p.likes > was) S.followers += Math.max(0, Math.round((p.likes - was) * 0.12 + (Math.random() < 0.3 ? 1 : 0)));
      }
      // brands notice
      const B = FEED_BRANDS[S.deals];
      if (B && S.followers >= B[0]) {
        S.deals++;
        Save.d.bank = (Save.d.bank || 0) + B[2];
        HUD.toast(`Flash · @${B[1].toLowerCase().replace(/\s/g, '')}: "Love your posts." ${fmtMoney(B[2])} for a shout-out, paid into your bank.`);
        HUD.bankPulse && HUD.bankPulse();
        Save.write();
      }
    }
  },
  unread() { const S = this.S(); return S.posts.filter(p => p.t > (S.seen || 0)).length; },
  // ---------- the phone ----------
  phoneRow(D, P, opt) { const n = this.unread(), S = this.S(); opt({ text: 'Flash', fn: () => { P.view = 'feed'; D.renderPhone(); } }, `${n ? n + ' new · ' : ''}${S.followers.toLocaleString()} followers`); },
  phoneView(D, P, add, opt) {
    const S = this.S(), sc = $('phScreen');
    add('phH', 'Flash');
    add('phDs', `${S.followers.toLocaleString()} followers · your posts ${S.posts.filter(p => p.mine).length}`);
    opt({ text: 'Take a photo (L)', fn: () => { D.closePhone(); Photo.open(); } }, 'Your camera: selfies, filters, then post it');
    opt({ text: Live.on ? 'End the stream (Shift+L)' : 'Go live (Shift+L)', fn: () => { D.closePhone(); Live.toggle(); } }, Live.on ? `${Live.viewers.toLocaleString()} watching now` : 'Stream what you\'re doing: viewers, chat, dares, tips');
    opt({ text: 'Back', fn: () => D.phBack() });
    const now = this.now();
    for (const p of S.posts.slice(0, 14)) {
      const c = document.createElement('div');
      c.className = 'fdPost' + (p.mine ? ' mine' : '') + (p.clip ? ' clip' : '') + (p.news ? ' news' : '');
      const h = document.createElement('div'); h.className = 'fdBy'; h.textContent = (p.mine ? 'You' : p.by) + ' · ' + this.ago(now - p.t); c.appendChild(h);
      if (p.img) { const im = document.createElement('img'); im.src = p.img; im.alt = p.text; c.appendChild(im); }
      else if (p.clip) { const v = document.createElement('div'); v.className = 'fdClip'; v.textContent = '▶ video'; c.appendChild(v); }
      const t = document.createElement('div'); t.className = 'fdTx'; t.textContent = p.text; c.appendChild(t);
      const l = document.createElement('div'); l.className = 'fdLk'; l.textContent = `♥ ${p.likes.toLocaleString()}${p.clip || p.news ? ` · ${p.views.toLocaleString()} views` : ''}`; c.appendChild(l);
      sc.appendChild(c);
    }
    S.seen = now;
  },
  ago(h) { return h < 1 / 60 ? 'now' : h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 24 ? `${Math.floor(h)} h` : `${Math.floor(h / 24)} d`; },
};
// ---------- the camera ----------
const Photo = {
  on: false, yaw: 0, pitch: 0.15, dist: 3.4, selfie: false, filter: 0, shot: null, el: null, flashT: 0,
  can() { return Game.state === 'play' && !Game.over && !HUD.shopOpen && !Outfitter.session && !Garages.session && !Dealer.session && !Casino.open && !(Dating.ph); },
  open() {
    if (!this.can()) return false;
    this.on = true; this.shot = null; this.selfie = false;
    const P = Player;
    this.yaw = CameraRig.yaw; this.pitch = 0.12; this.dist = P.vehicle ? 7 : 3.2;
    Game.state = 'photo';
    document.body.classList.add('photoMode');
    this.ui();
    return true;
  },
  close() {
    if (!this.on) return;
    this.on = false; this.shot = null;
    document.body.classList.remove('photoMode');
    if (this.el) this.el.hidden = true;
    renderer.domElement.style.filter = '';
    Game.state = 'play';
    if (!IS_TOUCH) Input.requestLock();
  },
  target() { const P = Player, v = P.vehicle; return v ? { x: v.cx, y: v.y + 1.1, z: v.cz } : { x: P.x, y: P.y + (this.selfie ? 1.62 : 1.15), z: P.z }; },
  update(dt) {
    if (!this.on) return;
    const I = Input, k = I.keys;
    if (!this.shot) {
      this.yaw -= I.mdx * 0.0035; this.pitch = clamp(this.pitch + I.mdy * 0.0025, -0.5, 1.25);
      if (k.has('KeyA') || k.has('ArrowLeft')) this.yaw += dt * 1.3;
      if (k.has('KeyD') || k.has('ArrowRight')) this.yaw -= dt * 1.3;
      if (k.has('KeyW') || k.has('ArrowUp')) this.dist = Math.max(this.selfie ? 0.55 : 1.2, this.dist - dt * 3.5);
      if (k.has('KeyS') || k.has('ArrowDown')) this.dist = Math.min(this.selfie ? 1.3 : 16, this.dist + dt * 3.5);
    }
    const T = this.target(), P = Player;
    let yaw = this.yaw, pitch = this.pitch, dist = this.dist;
    // (a selfie: at arm's length in front of your face)
    if (this.selfie && !P.vehicle) { yaw = P.h + clamp(wrapAngle(this.yaw - P.h), -0.9, 0.9); pitch = clamp(this.pitch, -0.2, 0.5); dist = clamp(this.dist, 0.55, 1.3); }
    const cx = T.x + Math.sin(yaw) * Math.cos(pitch) * dist, cz = T.z + Math.cos(yaw) * Math.cos(pitch) * dist;
    const cy = Math.max(T.y + Math.sin(pitch) * dist, groundHeight(cx, cz) + 0.25);
    camera.position.set(cx, cy, cz);
    camera.lookAt(T.x, T.y, T.z);
    if (typeof Paps !== 'undefined') Paps.lens(this, dt);
    const f = FEED_FILTERS[this.filter][1];
    renderer.domElement.style.filter = f;
    if (this.flashT > 0) { this.flashT -= dt; }
  },
  key(code) {
    if (!this.on) return false;
    if (this.shot) {
      if (code === 'Enter' || code === 'Space') this.postIt();
      else if (code === 'Escape' || code === 'Backspace') { this.shot = null; this.ui(); }
      return true;
    }
    if (code === 'Escape' || code === 'KeyL') { this.close(); return true; }
    if (code === 'Space' || code === 'Enter') { this.take(); return true; }
    if (code === 'KeyF') { this.selfie = !this.selfie; if (this.selfie) { this.dist = 0.85; this.yaw = Player.h; } else this.dist = 3.2; this.ui(); return true; }
    const n = /^Digit[1-5]$/.test(code) ? +code.slice(5) - 1 : -1;
    if (n >= 0) { this.filter = n; this.ui(); return true; }
    return true;
  },
  // the picture: drawn from the frame just rendered, through the filter
  take() {
    Post.render(1 / 60);
    const src = renderer.domElement, c = document.createElement('canvas');
    c.width = FEED.w; c.height = FEED.h;
    const g = c.getContext('2d');
    g.filter = FEED_FILTERS[this.filter][1] || 'none';
    const sw = src.width, sh = src.height, want = FEED.w / FEED.h;
    let w = sw, h = sw / want; if (h > sh) { h = sh; w = sh * want; }
    g.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, FEED.w, FEED.h);
    let img = null; try { img = c.toDataURL('image/jpeg', 0.72); } catch (e) { img = null; }
    const sc = this.score();
    this.shot = { img, caption: sc.caption, target: sc.target };
    // (V131: a picture of the bank on the board is the scouting)
    JobPlan.onPhoto();
    Audio.click && Audio.click();
    this.flashT = 0.15;
    this.ui();
    if (typeof Paps !== 'undefined') Paps.onPhoto(this);
    if (typeof Oddities !== 'undefined') Oddities.onPhoto(this);
  },
  // what's in it, and how well it'll do
  score() {
    const P = Player, v = P.vehicle, h = Time.hour, d = districtName(P.x, P.z) || 'Cobalt Bay';
    let s = 8 + Math.random() * 10; const bits = [];
    const partner = Duo.withYou() || (Duo.p && !Duo.p.removed && d2(Duo.p.x, Duo.p.z, P.x, P.z) < 7 * 7);
    if (partner) { s += 15; bits.push(`with ${Duo.them()}`); }
    if (h > 17 && h < 19.8) { s += 12; bits.push('golden hour'); } else if (h > 20 || h < 5) { s += 6; bits.push('night out'); }
    if (this.selfie) s += 6;
    const car = v || Vehicles.list.find(q => q.owned && !q.dead && d2(q.cx, q.cz, P.x, P.z) < 6 * 6);
    const val = car && typeof CarTheft !== 'undefined' ? CarTheft.value(car) : 0;
    if (val > 90000) { s += 20; bits.push(`the ${car.t.name}`); }
    if (/beach|pier|marina|palm/i.test(d)) s += 8;
    if (Police.heatLevel > 0) { s += 25; bits.push('mid-chase'); }
    if (Weather.kind === 'clear') s += 3;
    const followers = Feed.S().followers;
    const target = Math.round(s * (1 + followers / 90) * rand(0.8, 1.3));
    const caption = (this.selfie ? 'Me' : pick(['Out here', 'This city', 'Not bad']) ) + ` in ${d}` + (bits.length ? ' · ' + bits.join(' · ') : '') + ' #CobaltBay';
    return { target, caption };
  },
  postIt() {
    const sh = this.shot; if (!sh) return;
    Feed.post({ mine: true, by: 'you', img: sh.img, text: sh.caption, target: sh.target });
    // (a bare face mid-chase: the police see it too)
    if (Police.heatLevel > 0 && !(typeof Mask !== 'undefined' && Mask.on)) { Police.knowFace = true; HUD.toast('Posted mid-chase, face and all: the police have your face now.'); }
    else HUD.toast('Posted to Flash. Likes come in over the next hour.');
    Save.write();
    this.close();
  },
  ui() {
    let el = this.el;
    if (!el) {
      el = this.el = document.createElement('div'); el.id = 'photo'; el.className = 'photoUI';
      document.body.appendChild(el);
      el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) this.key(b.dataset.k); });
    }
    el.hidden = false;
    if (this.shot) {
      el.innerHTML = `<div class="phPrev">${this.shot.img ? `<img alt="">` : ''}<p></p><div class="phBtns"><button data-k="Enter">Post to Flash <b>Enter</b></button><button data-k="Escape">Retake <b>Esc</b></button></div></div>`;
      if (this.shot.img) el.querySelector('img').src = this.shot.img;
      el.querySelector('p').textContent = this.shot.caption;
      return;
    }
    el.innerHTML = `<div class="phFrame"></div><div class="phBar"><span class="phF">${FEED_FILTERS.map((f, i) => `<button data-k="Digit${i + 1}" class="${i === this.filter ? 'on' : ''}">${i + 1} ${f[0]}</button>`).join('')}</span>` +
      `<span class="phBtns"><button data-k="KeyF">${this.selfie ? 'Back camera' : 'Selfie'} <b>F</b></button><button data-k="Space" class="shoot">Take it <b>Space</b></button><button data-k="Escape">Close <b>Esc</b></button></span></div>` +
      `<div class="phHelp">${IS_TOUCH ? 'Drag to move round' : 'Mouse or A/D to move round · W/S closer, further'}</div>`;
  },
};
