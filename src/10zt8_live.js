// ============================================================
// V158: going live on Flash. Shift+L (or Flash in your phone) and you're streaming: the LIVE card comes up with how
// many are watching and the chat scrolling past, reacting to what you're doing. Speed, air, a chase, a crash, a
// gator up close, the Glades, a hurricane, a hunt, the beach at sunset bring them in; standing about loses them.
// Now and then the chat dares you to do something (hit a hundred, get some air, find a gator, pet a dog, lose the
// cops...): do it in time and the chat goes wild. Tips come in as you go. End it (Shift+L again) and you get the
// tips, new followers, and the replay on your feed. Do something criminal on stream with your face showing and
// everyone saw it: the police know who to look for.
// ============================================================
const LIVE = { minLen: 15 };
const LIVE_CHAT = {
  hello: ['first!!', 'hiii', 'what are we doing today', 'yo', 'just got here what did i miss', 'love these streams', 'audio is good', 'hi from the docks 👋'],
  idle: ['...', 'is he afk', 'do something lol', 'this is a vibe tbh', 'bro is just standing there', 'scenery stream 🌴', 'ok but the view'],
  speed: ['SPEED 🔥', 'how fast is this', 'SLOW DOWN 😭', 'speedometer pls', 'he is NOT stopping', 'cops gonna love this'],
  air: ['AIRBORNE', 'HE FLEW', 'send it 🚀', 'did he land it??', 'physics left the chat'],
  crash: ['OOF', 'that car is cooked 💀', 'insurance hates him', 'clip that', 'ARE YOU OK', 'nooo the paint'],
  chase: ['POLICE 🚨🚨', 'chat he is being chased', 'lose them!!', 'turn left turn left', 'the helicopter 😳', 'wanted live on stream lmao'],
  guns: ['WHAT', 'bro chill 😳', 'gunshots??', 'stream is about to get banned', 'ok this got serious'],
  gator: ['GATOR', 'THAT IS A REAL ALLIGATOR', 'back away slowly', 'he is TOO close', 'the teeth 😭', 'do not touch the dinosaur'],
  glades: ['swamp stream 🐊', 'where is this', 'the grass is so tall', 'airboat!!', 'mosquito simulator'],
  hunt: ['nice shot', 'is that legal', 'the deer 😢', 'clean shot', 'dinner'],
  storm: ['THE WIND', 'go inside omg', 'hurricane stream is insane', 'palm trees are folding', 'stay safe!!', 'the rain is SIDEWAYS'],
  beach: ['beach day ☀️', 'jealous rn', 'sunset pls', 'the water is so blue'],
  night: ['city at night hits', 'neon 🌃', 'late stream gang'],
  pet: ['THE DOG 🥺', 'pet it again', 'good boy', 'cat stream when'],
  car: ['nice car', 'what car is that', 'drip on wheels', 'that colour though'],
  done: ['LETS GOOO', 'he actually did it', 'W', 'CHAT HE DID IT', '🔥🔥🔥', 'legend'],
  fail: ['L', 'he fumbled', 'time ran out lol', 'next time'],
};
const LIVE_DARES = [
  { id: 'speed', ask: 'hit 100 mph', ok: S => S.mph >= 100 },
  { id: 'air', ask: 'get some air', ok: S => S.airT > 1.0 },
  { id: 'gator', ask: 'find a gator', ok: S => S.gator < 12 },
  { id: 'dog', ask: 'pet a dog', ok: S => S.petted },
  { id: 'cops', ask: 'lose the cops', ok: S => S.lostCops, when: () => Police.heatLevel >= 1 },
  { id: 'beach', ask: 'go to the beach', ok: S => S.beach },
  { id: 'top', ask: 'get up high', ok: S => S.y > 60 },
  { id: 'boat', ask: 'get on the water', ok: S => S.boat },
];
const Live = {
  on: false, t: 0, viewers: 0, peak: 0, hype: 0, tips: 0, chatT: 0, el: null, dare: null, dareT: 60, S: {}, lastHeat: 0, lastHp: 1000, airT: 0, seenCrime: false,
  init() {
    const el = this.el = document.createElement('div');
    el.id = 'liveCard';
    el.style.cssText = 'position:fixed;right:14px;top:120px;width:250px;font:500 13px "Barlow Semi Condensed",Arial,sans-serif;color:#fff;pointer-events:none;z-index:30;display:none;';
    el.innerHTML = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span style="background:#e8203a;padding:2px 7px;border-radius:4px;font-weight:800;letter-spacing:.05em">● LIVE</span><span id="liveV" style="background:rgba(0,0,0,.55);padding:2px 7px;border-radius:4px">0 watching</span><span id="liveT" style="opacity:.8"></span></div><div id="liveDare" style="display:none;background:rgba(232,32,58,.85);padding:4px 7px;border-radius:5px;margin-bottom:6px;font-weight:700"></div><div id="liveChat" style="display:flex;flex-direction:column;gap:2px"></div>';
    document.body.appendChild(el);
  },
  toggle() { if (this.on) this.stop(); else this.start(); },
  start() {
    if (this.on || (typeof Photo !== 'undefined' && !Photo.can())) return;
    const F = Feed.S();
    this.on = true; this.t = 0; this.tips = 0; this.peak = 0; this.hype = 0.3; this.dare = null; this.dareT = rand(30, 50); this.seenCrime = false;
    this.base = Math.round(4 + F.followers * 0.03 + Math.random() * 6);
    this.viewers = Math.max(1, Math.round(this.base * 0.3));
    this.lastHeat = Police.heatLevel; this.lastHp = Player.vehicle ? Player.vehicle.health : 1000;
    this.el.style.display = 'block';
    $('liveChat').innerHTML = '';
    HUD.toast('You\'re live on Flash. Shift+L to end the stream');
    this.say(pick(LIVE_CHAT.hello));
  },
  stop() {
    if (!this.on) return;
    this.on = false; this.el.style.display = 'none';
    const F = Feed.S(), mins = Math.round(this.t / 60);
    if (this.t < LIVE.minLen) { HUD.toast('Stream ended'); return; }
    const gained = Math.round(this.peak * (0.18 + this.hype * 0.25) + mins * 2);
    F.followers += gained;
    const tips = Math.round(this.tips);
    if (tips > 0) Game.addCash(tips);
    Feed.post({ mine: true, clip: true, text: `Was live for ${Math.max(1, mins)} min: ${this.peak.toLocaleString()} watching at the peak`, likes: Math.round(this.peak * 0.4), views: Math.round(this.peak * (2 + Math.random() * 3)), target: Math.round(this.peak * 0.8) });
    HUD.say('Stream over', `${this.peak.toLocaleString()} at the peak · ${fmtMoney(tips)} in tips · +${gained.toLocaleString()} followers`, 5);
    if (tips > 0) Audio.cash();
  },
  say(text, by, tip) {
    const box = $('liveChat'); if (!box) return;
    const row = document.createElement('div');
    row.style.cssText = `background:${tip ? 'rgba(40,140,70,.82)' : 'rgba(0,0,0,.5)'};padding:2px 7px;border-radius:4px;text-shadow:0 1px 1px #000;`;
    row.textContent = `${by || Feed.handle()}: ${text}`;
    box.appendChild(row);
    while (box.children.length > 7) box.removeChild(box.firstChild);
  },
  // ---------- per frame ----------
  update(dt) {
    if (!this.on) return;
    if (Game.over || Player.dead) { this.stop(); return; }
    this.t += dt;
    const P = Player, v = P.vehicle, S = this.S;
    // what's happening: one look a frame, kept for the dares and the chat
    S.mph = v ? Math.abs(v.speed) * 2.237 : 0;
    S.boat = !!(v && v.t.boat);
    S.y = (v ? v.y : P.y);
    S.beach = P.z > BEACH_Z0 && P.z < SHORE_Z + 20 && P.x < JX0 && P.x > -60;
    S.gator = 1e9; if (typeof Gators !== 'undefined') for (const g of Gators.list) if (!g.dead) S.gator = Math.min(S.gator, Math.hypot(g.x - P.x, g.z - P.z));
    this.airT = v && !v.onGround && !v.t.air && !v.t.boat ? this.airT + dt : 0; S.airT = Math.max(S.airT || 0, this.airT); if (v && v.onGround) S.airT = this.airT;
    const heat = Police.heatLevel;
    if (this.lastHeat >= 1 && heat === 0) S.lostCops = true;
    // the moments that bring people in
    let spike = 0, topic = null;
    if (heat > this.lastHeat) { spike = 0.6; topic = 'chase'; if (!Mask.on && !this.seenCrime) { this.seenCrime = true; this.say('bro is wanted LIVE 💀'); HUD.toast('You were live with your face showing: the police know who they\'re looking for'); } }
    this.lastHeat = heat;
    if (v && v.health < this.lastHp - 60) { spike = Math.max(spike, 0.5); topic = 'crash'; }
    this.lastHp = v ? v.health : 1000;
    if (this.airT > 0.8 && !this.airSaid) { this.airSaid = true; spike = Math.max(spike, 0.5); topic = 'air'; } if (this.airT === 0) this.airSaid = false;
    if (this.shotT !== undefined && Game.time - this.shotT < 0.1) { spike = Math.max(spike, 0.4); topic = 'guns'; }
    if (S.gator < 10 && !this.gatorSaid) { this.gatorSaid = true; spike = Math.max(spike, 0.7); topic = 'gator'; } if (S.gator > 25) this.gatorSaid = false;
    // the steady draw of where you are and what you're doing
    const storm = typeof Hurricane !== 'undefined' ? Hurricane.k : 0, moving = Math.hypot(P.vx || 0, P.vz || 0) > 0.5 || S.mph > 3;
    let interest = 0.08 + clamp((S.mph - 30) / 90, 0, 0.5) + heat * 0.12 + storm * 0.6 + (nearGlades(P.x, P.z) ? 0.15 : 0) + (S.beach ? 0.08 : 0) + (Time.night > 0.6 && districtAt(P.x, P.z) === 'D' ? 0.06 : 0);
    if (!moving) this.still = (this.still || 0) + dt; else this.still = 0;
    if (this.still > 20) interest *= 0.4;
    this.hype = clamp(this.hype + (interest - this.hype) * dt * 0.05 + spike * 0.35, 0, 1.6);
    if (spike) this.hype = Math.min(1.6, this.hype);
    const want = this.base * (0.4 + this.hype * 4.5) + Math.min(this.t / 60, 10) * this.base * 0.08;
    this.viewers = Math.max(1, Math.round(damp(this.viewers, want, want > this.viewers ? 0.25 : 0.12, dt) + (Math.random() - 0.5) * 0.6));
    this.peak = Math.max(this.peak, this.viewers);
    // the chat
    this.chatT -= dt * (0.6 + Math.pow(this.viewers, 0.35) * 0.35);
    if (topic) { this.say(pick(LIVE_CHAT[topic])); this.chatT = Math.max(this.chatT, 0.6); }
    if (this.chatT <= 0) {
      this.chatT = rand(1.6, 3.4);
      const k = storm > 0.3 ? 'storm' : heat > 0 ? 'chase' : S.gator < 30 ? 'gator' : nearGlades(P.x, P.z) ? 'glades' : S.mph > 55 ? 'speed' : this.still > 15 ? 'idle' : S.beach ? 'beach' : Time.night > 0.6 ? 'night' : v && !v.t.boat && Math.random() < 0.3 ? 'car' : null;
      if (k) this.say(pick(LIVE_CHAT[k]));
      else if (Math.random() < 0.4) this.say(pick(['lol', 'ok ok', 'where are we going', 'nice', '😂', 'love this city', 'what\'s the plan']));
      // a tip now and then, more when it's good
      if (Math.random() < 0.05 + this.hype * 0.12) { const amt = pick([1, 2, 5, 5, 10, 20, 50]) * (this.viewers > 500 ? 2 : 1); this.tips += amt; this.say(`tipped ${fmtMoney(amt)}${Math.random() < 0.5 ? ' ' + pick(['keep going!', 'for gas', 'do a flip', 'W stream', 'love from Sandline']) : ''}`, null, true); }
    }
    // a dare from the chat
    if (!this.dare && (this.dareT -= dt) <= 0) {
      const L = LIVE_DARES.filter(d => !d.when || d.when());
      const D = pick(L);
      this.dare = { D, left: 90 }; S.petted = false; S.lostCops = false; S.airT = 0;
      this.say(`DARE: ${D.ask}! 90 seconds`, Feed.handle());
    }
    if (this.dare) {
      const R = this.dare; R.left -= dt;
      $('liveDare').style.display = 'block'; $('liveDare').textContent = `Chat dares you: ${R.D.ask} · ${Math.ceil(R.left)}s`;
      if (R.D.ok(S)) { this.dare = null; this.dareT = rand(50, 100); this.hype = Math.min(1.6, this.hype + 0.6); const bonus = Math.round(20 + this.viewers * 0.15); this.tips += bonus; this.say(pick(LIVE_CHAT.done)); this.say(`chat tipped ${fmtMoney(bonus)} for the dare`, '★', true); Audio.beep && Audio.beep(true); $('liveDare').style.display = 'none'; }
      else if (R.left <= 0) { this.dare = null; this.dareT = rand(50, 100); this.hype *= 0.85; this.say(pick(LIVE_CHAT.fail)); $('liveDare').style.display = 'none'; }
    }
    $('liveV').textContent = `${this.viewers.toLocaleString()} watching`;
    $('liveT').textContent = `${Math.floor(this.t / 60)}:${String(Math.floor(this.t % 60)).padStart(2, '0')}`;
    // (hidden while you're in the photo camera)
    this.el.style.opacity = document.body.classList.contains('photoMode') ? '0' : '1';
  },
  // (from the guns, and petting: moments the chat reacts to)
  shot() { if (this.on) this.shotT = Game.time; },
  petted() { if (this.on) { this.S.petted = true; this.say(pick(LIVE_CHAT.pet)); this.hype = Math.min(1.6, this.hype + 0.25); } },
};
