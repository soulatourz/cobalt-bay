// ============================================================
// Voices: people say their lines out loud, in English, through the browser's own speech voices.
//  - Everyone on the street keeps one voice for as long as they're around (a man's or a woman's voice to match
//    them, older people a little lower and slower), and you only hear someone close by: louder near, nothing past
//    30 m, and one at a time (a shout cuts in over chatter).
//  - The story's people each have their own voice, and a story line on screen waits for its voice to finish.
//  - Friends chatting on the sidewalk talk about their lives, and sometimes about you.
// Off in Settings > Sound. A browser with no speech voices keeps the lines as text, as before.
// ============================================================
const STORY_VOICES = {
  Dee: { fem: true, pitch: -0.05, rate: 0.02 }, Juno: { fem: true, pitch: 0.06, rate: 0.05 }, Ivo: { fem: false, pitch: -0.12, rate: -0.08 },
  Hollis: { fem: false, pitch: -0.08, rate: -0.1 }, Sal: { fem: false, pitch: -0.02, rate: 0.04 }, 'Desk sergeant': { fem: false, pitch: -0.1, rate: -0.02 },
  Recruiter: { fem: true, pitch: 0, rate: 0.05 }, Armorer: { fem: false, pitch: -0.06, rate: 0 }, Medic: { fem: true, pitch: 0.04, rate: 0 },
};
const VOICE_FEM = /female|woman|zira|samantha|victoria|karen|moira|tessa|fiona|susan|allison|\bava\b|serena|kate|joanna|salli|kimberly|\bivy\b|emma|\bamy\b|aria|jenny|michelle|libby|sonia|natasha|clara|heather|catherine|hazel|linda|nora|\bzoe\b|veena|nicky|kathy|vicki|princess|agnes/i;
const VOICE_MALE = /\bmale\b|david|mark|\balex\b|daniel|\bfred\b|\btom\b|aaron|arthur|\bguy\b|ryan|\beric\b|christopher|brian|joey|justin|matthew|george|james|oliver|rishi|\blee\b|thomas|william|liam|bruce|ralph|junior|albert|gordon|evan|nathan/i;
const Voices = {
  ok: false, all: [], male: [], female: [], storyBusy: false, storyUntil: 0, cur: null,
  // (SS0: a stand-in speech engine, for the tests)
  init(SS0) {
    const SS = SS0 || (typeof window !== 'undefined' ? window.speechSynthesis : null);
    if (!SS || typeof SpeechSynthesisUtterance === 'undefined') return;
    this.SS = SS;
    const load = () => {
      const en = SS.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang));
      if (!en.length) return;
      // American voices first (it's an American city), any English after
      const us = en.filter(v => /US/i.test(v.lang)), pool = us.length >= 2 ? us.concat(en.filter(v => !/US/i.test(v.lang))) : en;
      // (American voices for the city whenever there are a couple to choose from)
      const prefer = L => { const u = L.filter(v => /US/i.test(v.lang)); return u.length >= 2 ? u : L; };
      this.all = prefer(pool);
      this.female = prefer(pool.filter(v => VOICE_FEM.test(v.name)));
      this.male = prefer(pool.filter(v => VOICE_MALE.test(v.name) && !VOICE_FEM.test(v.name)));
      this.ok = true;
    };
    load();
    // (some browsers fill the list a moment after the page starts)
    if (SS.addEventListener) SS.addEventListener('voiceschanged', load); else SS.onvoiceschanged = load;
  },
  on() { return this.ok && Save.d.settings.voices !== false; },
  vol() { return clamp((Save.d.settings.volume ?? 0.8) * 1.15, 0, 1); },
  // a voice for someone: always the same one for the same person
  voiceFor(fem, key, age = 0, tweak = null) {
    const L = fem ? this.female : this.male, matched = L.length > 0, pool = matched ? L : this.all;
    const h = brainHash(key);
    const v = pool.length ? pool[h % pool.length] : null;
    // with no voice to match, the pitch does the work
    let pitch = (fem ? (matched ? 1.06 : 1.42) : (matched ? 0.94 : 0.72)) + ((h >>> 8) % 100) / 100 * 0.18 - 0.09 - age * 0.14;
    let rate = 1.0 + ((h >>> 16) % 100) / 100 * 0.14 - 0.05 - age * 0.12;
    if (tweak) { pitch += tweak.pitch || 0; rate += tweak.rate || 0; }
    return { v, pitch: clamp(pitch, 0.4, 1.9), rate: clamp(rate, 0.75, 1.3) };
  },
  speak(text, V, vol, rate = 1) {
    const u = new SpeechSynthesisUtterance(text);
    if (V.v) { u.voice = V.v; u.lang = V.v.lang; } else u.lang = 'en-US';
    u.pitch = V.pitch; u.rate = clamp(V.rate * rate, 0.6, 1.6); u.volume = clamp(vol, 0, 1);
    this.SS.speak(u);
    return u;
  },
  // someone on the street (or behind a counter): only when they're close, one voice at a time
  street(p, text, kind = 'calm') {
    if (!this.on() || !p || Game.state !== 'play' || (typeof Missions !== 'undefined' && Missions.quiet)) return;
    if (this.storyBusy && performance.now() < this.storyUntil) return;
    const d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z);
    if (d > 30) return;
    const urgent = kind === 'alarm' || kind === 'angry' || kind === 'call';
    if (this.SS.speaking || this.SS.pending) { if (!urgent || this.curUrgent) return; this.SS.cancel(); }
    const look = p.look || (p.rig && p.rig.look) || {};
    if (!p._voice) p._voice = this.voiceFor(!!look.fem, (p.mind && p.mind.id) || look.seed || p.id || text, look.age || 0);
    const u = this.speak(text, p._voice, this.vol() * clamp(1.15 - d / 30, 0.12, 1), kind === 'alarm' ? 1.12 : kind === 'angry' ? 1.05 : 1);
    this.curUrgent = urgent;
    u.onend = u.onerror = () => { this.curUrgent = false; };
  },
  // a story line: always heard, in that person's voice; the subtitle waits for it (see HUD.update)
  line(who, text) {
    if (!this.on() || Game.state !== 'play') return 0;
    const S = STORY_VOICES[who];
    const V = S ? (S.V || (S.V = this.voiceFor(S.fem, 'story:' + who, 0, S))) : this.voiceFor(brainHash(who) % 2 === 0, 'story:' + who);
    this.SS.cancel();
    const u = this.speak(text, V, this.vol());
    // (if the voice never reports back, the subtitle moves on anyway after a generous guess)
    const est = 0.6 + text.split(/\s+/).length * 0.36 / V.rate;
    this.storyBusy = true; this.storyUntil = performance.now() + (est + 2.5) * 1000;
    u.onend = u.onerror = () => { this.storyBusy = false; };
    return est;
  },
  busy() { return this.storyBusy && performance.now() < this.storyUntil; },
  pause(on) { if (!this.SS) return; try { if (on) this.SS.pause(); else this.SS.resume(); } catch (e) { /* ignore */ } },
  stop() { if (this.SS) this.SS.cancel(); this.storyBusy = false; },
};

// ---------- small talk: what friends on the sidewalk talk about (and now and then, what you've been up to) ----------
const SMALL_TALK = [
  ['How\'s the new job?', 'Busy. My boss wants everything yesterday.', 'Sounds like my place.', 'I need a vacation.'],
  ['Did your rent go up again?', 'Two hundred more. Same apartment.', 'This city, I swear.', 'I\'m looking at places out past the docks.'],
  ['You catch the game last night?', 'Don\'t remind me.', 'We had it until the fourth quarter.', 'There\'s always next season.'],
  ['Traffic on the boulevard was a nightmare this morning.', 'Every single morning.', 'I\'m taking the bus tomorrow.', 'Good luck with that.'],
  ['Got plans for the weekend?', 'Beach, if it stays sunny.', 'That sounds perfect.', 'You should come.'],
  ['Have you tried the taco cart by the park?', 'The one with the line?', 'Worth it. Trust me.', 'Okay. Lunch tomorrow.'],
  ['So how did the date go?', 'Honestly? Not bad.', 'Not bad? That\'s all I get?', 'We\'re going out again Friday.'],
  ['Did you hear about Marcus?', 'No, what happened?', 'He quit. Just walked out.', 'Good for him, honestly.'],
  ['My sister\'s moving back to town.', 'That\'s great! When?', 'Next month. She\'s staying with me.', 'Oh. Good luck.'],
  ['I\'m thinking of getting a dog.', 'In your apartment?', 'A small one.', 'You said that about the cat.'],
  ['Are you still doing the night classes?', 'Two more months.', 'You\'ve got this.', 'Tell that to my sleep.'],
  ['This heat is something else.', 'It\'s supposed to cool off next week.', 'They said that last week.', 'Yeah. They did.'],
  ['I finally fixed the car.', 'For real this time?', 'Mostly.', 'So, no.'],
  ['Coffee after this?', 'Always.', 'The place on the corner?', 'Where else.'],
];
// what they saw themselves today (Brain: mind.saw, mind.sawCar), told to a friend
const GOSSIP_SAW = {
  shots: ['I heard shooting on my way over here.', 'Seriously? Where?', 'Two blocks back. I just ran.', 'I\'d have run too.'],
  shootPed: ['I saw somebody get shot today. Right in front of me.', 'Oh my God. Are you okay?', 'I hit the ground. I\'m still shaking.', 'Come here. You\'re okay.'],
  killPed: ['I saw a man killed today. I can\'t stop thinking about it.', 'What? Where?', 'On the street. In broad daylight.', 'I\'m so sorry. Did you talk to the police?'],
  carjack: ['Some guy just pulled a driver out of his car and took it.', 'In broad daylight?', 'Like it was nothing.', 'I\'m parking in the garage from now on.'],
  theft: ['I watched somebody steal a car off the street. Just got in and drove.', 'Nobody did anything?', 'What were we supposed to do?', 'Fair.'],
  hitPed: ['A car ran somebody over on the corner. Didn\'t even stop.', 'Is the person okay?', 'I don\'t know. The ambulance came.', 'People drive like maniacs here.'],
  punch: ['Saw a fight on the way here.', 'Over what?', 'No idea. One guy just swung at another.', 'Wild.'],
  mugging: ['A guy pulled a gun on someone down the block and took his wallet.', 'You\'re kidding.', 'I just kept walking.', 'Smart.'],
  brandish: ['Some guy was walking around with a gun out. Just out.', 'Did anyone call it in?', 'Somebody did, I think.', 'Good.'],
  explosion: ['Did you hear that explosion?', 'I felt it in my chest.', 'A car went up, I think.', 'Unreal.'],
};
const GOSSIP_CAR = [
  ['Did you see the {car} that went by earlier?', 'The one everybody was filming?', 'I\'d sell a kidney for that.', 'You\'d need both.'],
  ['There was a {car} parked down the street.', 'No way. Around here?', 'People were taking selfies with it.', 'Of course they were.'],
  ['I saw a {car} today. In real life.', 'What color?', 'Does it matter? It was a {car}.', 'Fair point.'],
];
const GOSSIP_RAIN = [['This rain, huh?', 'Forgot my umbrella. Of course.', 'Classic.', 'It\'s supposed to clear up tonight.'], ['Look at it coming down.', 'My shoes are soaked.', 'Should have stayed in.', 'Coffee, then?']];
const TALK_ABOUT_YOU = {
  bank: [['Did you hear somebody robbed {bank}?', 'In a ski mask, I heard.', 'In broad daylight!', 'This city, man.']],
  shots: [['Did you hear those gunshots last night?', 'Right around here.', 'I\'m not walking here after dark anymore.', 'Me neither.']],
  wanted: [['So many sirens today.', 'They\'re chasing somebody.', 'Probably that guy from the news.', 'Stay out of it.']],
  cars: [['Somebody stole a car right off the street here.', 'Again?', 'In front of everybody.', 'I\'m getting a steering lock.']],
};
const SmallTalk = {
  // a fresh conversation for a group: everyday life mostly, sometimes the news
  pick(G) {
    const opts = [];
    const banks = Save.d.banks || {};
    const robbed = Object.keys(banks).find(id => banks[id] && Brain.now() - banks[id].robbedAt < 72);
    if (robbed && typeof Banks !== 'undefined') { const s = Banks.list.find(b => b.id === robbed); if (s) opts.push(TALK_ABOUT_YOU.bank[0].map(l => l.replace('{bank}', s.bankName))); }
    const blk = G && G.m[0] ? blockAt(G.m[0].x, G.m[0].z) : null;
    if (blk && Brain.dangerAt && Brain.dangerAt(G.m[0].x, G.m[0].z) > 0.3) opts.push(TALK_ABOUT_YOU.shots[0]);
    if (Police.heatLevel >= 2) opts.push(TALK_ABOUT_YOU.wanted[0]);
    if ((Save.d.stats.stolen || 0) > 5 && Math.random() < 0.3) opts.push(TALK_ABOUT_YOU.cars[0]);
    // what they saw themselves (a story of their own first, if they've got one)
    const own = [];
    for (const q of (G && G.m) || []) {
      const M = q.mind; if (!M) continue;
      if (M.saw && Brain.now() - M.saw.t < 24 && GOSSIP_SAW[M.saw.kind]) own.push(GOSSIP_SAW[M.saw.kind]);
      if (M.sawCar && Brain.now() - M.sawCar.t < 12) own.push(pick(GOSSIP_CAR).map(l => l.split('{car}').join(M.sawCar.name)));
    }
    if (own.length && Math.random() < 0.75) return pick(own);
    if (typeof Weather !== 'undefined' && Weather.rain > 0.3 && Math.random() < 0.4) return pick(GOSSIP_RAIN);
    if (opts.length && Math.random() < 0.55) return pick(opts);
    return pick(SMALL_TALK);
  },
  // the speaker has just changed: say the next line, if we're close enough to hear it
  next(G, spk) {
    if (!spk || spk.removed) return;
    if (d2(spk.x, spk.z, camera.position.x, camera.position.z) > 22 * 22) return;
    if (!G.talk || G.talkI >= G.talk.length) { if (G.talk && Math.random() < 0.6) return; G.talk = this.pick(G); G.talkI = 0; }
    const line = G.talk[G.talkI++];
    Brain.bark(spk, line, clamp(1.2 + line.length * 0.055, 2, 4.2), 'calm');
  },
};
