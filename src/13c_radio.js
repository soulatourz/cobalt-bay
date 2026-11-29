// ============================================================
// V162: the radio, as the big open-world games do it. Six stations and a talk station, each with its own sound
// and its own DJ: synthwave (Bayline FM), lo-fi (Dock 9 Radio), reggaeton (Ritmo 104), trap (The Heat 97.3),
// house (Pulse 88) and Tidewater Talk (a call-in show: the host and the city's callers). The music is made as it
// plays (13_audio.js and the steps here): each song its own key, tempo and changes, its own title and artist. Every
// couple of songs the DJ comes in over the music (it dips under them): the station's name, something about the
// city, an ad for a place in it, or the news, which knows what's going on: a chase (and where), the hurricane, the
// rain, the causeway, a streamer doing 150 on the Bay Loop. Spoken in the browser's own voices (13b_voices.js);
// shown on the radio plate as well, so it's there with the voices off.
// ============================================================
const RADIO = {
  // index as STATIONS (13_audio.js); song: bars a song runs; key: the transpositions its songs pick from
  st: [
    null,
    { name: 'Bayline FM', genre: 'synth', bpm: 100, song: 40, key: [-2, 0, 2, 3], dj: { name: 'Nina Vale', fem: true, pitch: 0.04, rate: 0.04 } },
    { name: 'Dock 9 Radio', genre: 'lofi', bpm: 82, song: 32, key: [-2, 0, 1, 3], dj: { name: 'Sol', fem: false, pitch: -0.1, rate: -0.12 } },
    { name: 'Ritmo 104', genre: 'dembow', bpm: 94, song: 40, key: [-3, -1, 0, 2], dj: { name: 'Carla Luz', fem: true, pitch: 0.08, rate: 0.1 } },
    { name: 'The Heat 97.3', genre: 'trap', bpm: 140, song: 48, key: [-4, -2, 0, 1], dj: { name: 'Marcus Dunn', fem: false, pitch: -0.14, rate: 0.02 } },
    { name: 'Pulse 88', genre: 'house', bpm: 124, song: 56, key: [-2, 0, 2, 5], dj: { name: 'Jules Okafor', fem: false, pitch: 0.02, rate: 0.06 } },
    { name: 'Tidewater Talk', genre: 'talk', bpm: 60, song: 9999, key: [0], dj: { name: 'Morgan Reyes', fem: true, pitch: -0.06, rate: -0.02 } },
  ],
  breakEvery: 2,       // songs between the DJ's breaks
  duck: 0.32,          // the music under someone talking
};
// song titles and artists: made up, from these
const RADIO_WORDS = {
  adj: ['Neon', 'Midnight', 'Golden', 'Salt', 'Electric', 'Slow', 'Velvet', 'Paper', 'Chrome', 'Low', 'Lucky', 'Wild', 'Quiet', 'Burning', 'Silver', 'Endless', 'Borrowed', 'Coral', 'Last', 'Heavy'],
  noun: ['Tide', 'Highway', 'Signal', 'Lights', 'Heat', 'Palms', 'Summer', 'Static', 'Harbor', 'Mirage', 'Skyline', 'Rain', 'Engine', 'Shoreline', 'Fever', 'Satellite', 'Gold', 'Weather', 'Rooftops', 'Waves'],
  place: ['Sandline', 'the Bay Loop', 'Palm Key', 'Coral Shores', 'Keel Yards', 'the Glades', 'Ocean Drive', 'the Causeway', 'Harbor Point', 'Eastgate'],
  first: ['Lena', 'Dario', 'Kai', 'Marisol', 'Theo', 'Ines', 'Rocco', 'Yara', 'Felix', 'June', 'Omar', 'Celeste', 'Nico', 'Paz', 'Ruby', 'Dex'],
  last: ['Vance', 'Solano', 'Moreau', 'Reyes', 'Hart', 'Okoro', 'Castell', 'Lind', 'Navarro', 'Pike', 'Amari', 'Doyle', 'Ferro', 'Quinn'],
  band: ['Static Hearts', 'The Low Tides', 'Night Drive Club', 'Palm Theory', 'Glass Coast', 'The Undertow', 'Velvet Mile', 'Neon Saints', 'Harbor Ghosts', 'Sunset Protocol', 'Concrete Bloom', 'Saltwater Kings'],
};
const RADIO_LINES = {
  // the DJs, between songs (station: lines; {song} {artist} {time} {place} filled in)
  dj: {
    1: ['That was {artist} with {song}. Bayline FM, the sound of the city after dark.', 'Bayline FM. If you\'re driving the Bay Loop right now, windows down, this one\'s yours.', 'It\'s {time} in Cobalt Bay. Bayline FM keeps the neon on.', '{song}, by {artist}. Somewhere out on {place}, someone just turned that up.'],
    2: ['Dock 9 Radio. Slow down. The city will still be there.', 'That was {artist}. It\'s {time}, and the harbor\'s quiet, mostly.', 'You\'re on Dock 9. Put the kettle on, or the engine, whatever you\'ve got.', '{song}. Soft as fog over {place}.'],
    3: ['Ritmo ciento cuatro! {artist}, {song}. Turn it up, Cobalt Bay!', 'Ritmo 104, the hottest station on the coast. It\'s {time}, and the night is young.', 'From Sandline to Palm Key, you\'re on Ritmo 104. Dance in your seat, it counts.', 'That was {song}. If your car isn\'t bouncing, check your suspension.'],
    4: ['The Heat, ninety seven three. {artist} with {song}. No skips.', 'It\'s {time}. You\'re locked in to The Heat. Stay out of trouble. Or don\'t, I\'m not your mother.', 'The Heat 97.3, the city\'s loudest. Shout out to everybody stuck on {place} right now.', '{artist}. {song}. That\'s a whole mood, Cobalt Bay.'],
    5: ['Pulse 88. {artist}, {song}. Keep moving.', 'It\'s {time}, and Pulse 88 doesn\'t stop. Neither do you.', 'Pulse 88, all night from the rooftops of Downtown. That was {song}.', 'If you\'re heading out to {place} tonight, this is your soundtrack. Pulse 88.'],
  },
  // the ads: places in the city, and things nobody needs
  ads: [
    'Marlow Motors, out in the Ironworks. Cars that run. Most days. Ask for Dee.',
    'Gator Hole Camp. Airboat rides, bait, and the only coffee for twenty miles. Out past the hills. Follow the smell.',
    'The Gilded Tide, on the Sandline boulevard. The odds are terrible, but the shrimp cocktail is free.',
    'Palm Key Air. Seaplanes to paradise, seven till seven. Or drive the new causeway. We\'d rather you flew.',
    'Orbit Bowl, in the Old Quarter. League night is Thursday. The shoes are sanitized annually.',
    'The Coral Crown Hotel. Fourteen storeys of pink. Ask about the room with the ocean view. All of them have one.',
    'Sunburn Cola. It tastes like summer. It stains like summer, too.',
    'Gulfside Insurance. Because you drive in this city. We\'ve seen you.',
    'SlumberSea mattresses. Sleep like you\'re not behind on rent.',
    'Bright Smile Dental, in Eastgate. We take most insurance and all your money.',
    'Harbor Fresh. Groceries, mostly fresh. Open till ten.',
    'Ironclad Locks. The lock thieves hate. Well. Some of them.',
    'Tired of traffic? Cobalt Bay Metro. The Bay Line runs every few minutes. Probably.',
    'Gator Repellent Plus. Now with twice the citrus. Results not guaranteed. Gators not included.',
  ],
  // the news, when nothing special's going on
  news: [
    'The Palm Key Causeway is open: two kilometres of bridge over the sea, and the tolls are only a rumour.',
    'Fishing is good off Beacon Pier this week, says a man who would not give his name, or his spot.',
    'Wildlife officers remind drivers in the Glades: the gators were there first.',
    'City hall says the potholes on Harbor Point will be fixed by spring. It did not say which spring.',
    'A seagull stole an entire sandwich on Sandline beach today. Police have no leads.',
    'Eastgate Stadium sold out again. Fans say the hot dogs are worse than ever, and they love it.',
    'The Bay Line is running on time today, says the Bay Line.',
    'Hunters on Coyote Ridge are reminded that a licence is required, and that the deer can tell.',
    'Lighthouse Marina reports record bookings. The harbor master reports record headaches.',
  ],
  // the talk show: a topic, the host, the callers
  talk: [
    { topic: 'Is the new causeway a bridge, or the world\'s longest driveway?', host: ['Today on Tidewater Talk: the causeway. Two kilometres of concrete to an island with one bar. Lines are open.', 'I drove it this morning. Lovely view. Then a man in a convertible passed me on the curve doing ninety.'],
      calls: ['Morgan, love the show. I drove out to Palm Key, had one drink, and drove home. Best day of my life.', 'It\'s a waste of money. They should have built a bigger bridge.', 'My cousin fishes off it. Not allowed. He says it\'s fine because he\'s quiet.'] },
    { topic: 'Gators: neighbors or menace?', host: ['Gators. We share the coast with them. Should we? Lines are open.', 'A listener writes: a gator sat in my driveway for an hour. I wasn\'t late for work, I was early for life.'],
      calls: ['Morgan, I live by the Glades. You leave them alone, they leave you alone. Mostly.', 'One of them looked at me. Just looked. I sold the house.', 'They were here first. We\'re the menace, honestly.'] },
    { topic: 'Should streamers need a licence?', host: ['There\'s someone doing a hundred and fifty on the Bay Loop with a phone on the dash. For views. Is that culture?', 'Let\'s go to the phones.'],
      calls: ['Morgan, I watch them. It\'s the best thing on. Nobody watches the news anymore. No offense.', 'Back in my day you got famous by being good at something.', 'I tipped one twenty dollars to pet a dog. Worth it.'] },
    { topic: 'Parking downtown', host: ['Parking. Downtown. Have you found a space? Ever? Lines are open.', 'I circled the block four times today. I know the pigeons by name now.'],
      calls: ['I park at the marina and take the Bay Line. Life changing.', 'I don\'t park. I just keep driving. It\'s a lifestyle.', 'They towed me while I was in the car, Morgan. While I was IN it.'] },
    { topic: 'Hurricane season: do you stay or do you go?', host: ['Hurricane season. Some of you board up, some of you throw a party. Which are you?', 'Remember: the beach is not a viewing platform.'],
      calls: ['I stay. I\'ve got canned peaches and a positive attitude.', 'I went to watch the waves last year. I now own a much smaller car.', 'We go inland to my sister\'s. She has a basement, and opinions.'] },
  ],
};

const Radio = {
  dj: null, until: 0, cap: '', capUntil: 0, talk: { i: 0, step: 0, next: 0 }, voiceCache: {}, songs: 0, listening: false, lastHour: -1, heard: [],
  S(st) { return RADIO.st[st]; },
  // a new song on this station: its key, its tempo, its changes, its name
  newSong(R, st, quiet) {
    const S = this.S(st);
    if (!S) return;
    R.seed = (R.seed || 1) + 1 + Math.floor(Math.random() * 1000);
    const r = mulberry32(R.seed * 7919 + st * 131), W = RADIO_WORDS, pk = L => L[Math.floor(r() * L.length)];
    R.key = S.key[Math.floor(r() * S.key.length)]; R.tempo = 0.97 + r() * 0.06; R.prog = Math.floor(r() * 4); R.feel = r();
    R.songStart = R.bar; R.songEnd = R.bar + S.song;
    const t = r();
    R.title = t < 0.35 ? `${pk(W.adj)} ${pk(W.noun)}` : t < 0.6 ? `${pk(W.noun)} on ${pk(W.place)}` : t < 0.8 ? `${pk(W.adj)} ${pk(W.noun)} ${pk(['Love', 'Nights', 'Again', 'Forever', 'Blues', 'Dreams'])}` : `${pk(W.noun)}${pk([' (Night Mix)', ' (Slow)', ' Pt. 2', '', ''])}`;
    R.artist = r() < 0.55 ? `${pk(W.first)} ${pk(W.last)}` : pk(W.band);
    this.songs++;
    if (!quiet && S.genre !== 'talk') this.nowPlaying(st, R);
  },
  nowPlaying(st, R) { if (typeof HUD !== 'undefined' && HUD.radio) HUD.radio(this.S(st).name, R.genre === 'talk' ? null : `${R.title} — ${R.artist}`); },
  // a bar's gone by: the song over? the next one, and every couple of songs the DJ first
  onBar(R, st) {
    const S = this.S(st);
    if (!S || S.genre === 'talk') return;
    if (R.bar < R.songEnd) return;
    const prev = { song: R.title, artist: R.artist };
    this.newSong(R, st);
    if (this.songs % RADIO.breakEvery === 0) this.dj = { st, prev, at: performance.now() + 400 };
  },
  // what the DJ says between songs: the news if there's news, else an ad or a word from the DJ
  breakLine(st, prev) {
    const S = this.S(st), n = this.newsLine(), r = Math.random();
    if (n && n.urgent) return `${S.name} news. ${n.text}`;
    if (r < 0.3) return pick(RADIO_LINES.ads);
    if (r < 0.5) return `${S.name} news. ${(n && n.text) || pick(RADIO_LINES.news)}`;
    return this.fill(pick(RADIO_LINES.dj[st]), prev);
  },
  fill(s, prev) {
    const h = Math.floor(Time.hour), m = Math.floor((Time.hour - h) * 60), h12 = ((h + 11) % 12) + 1;
    const time = m < 8 ? `${h12} o'clock` : `${h12}:${String(m).padStart(2, '0')}`;
    return s.replace('{song}', (prev && prev.song) || 'that one').replace('{artist}', (prev && prev.artist) || 'them').replace('{time}', time).replace('{place}', pick(RADIO_WORDS.place));
  },
  // the news: what's going on in the city right now, if anything is (urgent: it leads)
  newsLine() {
    try {
      if (typeof Hurricane !== 'undefined' && Hurricane.on) {
        const ph = Hurricane.phase ? Hurricane.phase() : '';
        return { urgent: true, text: ph === 'after' ? `Hurricane ${Hurricane.name} has passed. Power crews are out across the city. Stay clear of downed lines.` : `Hurricane ${Hurricane.name}, category ${Hurricane.cat}, is bearing down on the coast. Stay off the beach, and stay off the causeway.` };
      }
      if (Police.heatLevel > 0) {
        const pv = Player.vehicle, where = districtName(Player.x, Player.z) || 'the city';
        const car = pv && pv.t && pv.t.name && !pv.t.boat ? ` A ${pv.color ? colorWord(pv.color) + ' ' : ''}${pv.t.name} was seen leaving the scene.` : '';
        return { urgent: true, text: `Police are chasing a suspect through ${where}.${car} Drivers should expect delays.` };
      }
      // (V186: the chase Channel 6 had live, for a while after)
      if (typeof News !== 'undefined' && News.last && Game.time - News.last.at < 300) return { urgent: false, text: News.last.radio };
      if (typeof Bikers !== 'undefined') { const bp = Bikers.active(); if (bp) return { urgent: false, text: `The Rust Saints motorcycle club were seen riding through ${bp.where}. Give them room, and don't touch the bikes.` }; }
      if (typeof Stocks !== 'undefined' && Stocks.lastNews && Game.time - Stocks.newsT < 240) return { urgent: false, text: `On the Bayline Exchange: ${Stocks.lastNews}.` };
      if (Weather.rain > 0.35) return { urgent: false, text: 'Rain over Cobalt Bay tonight. The streets are slick: drive like you want to get home.' };
      if (typeof Live !== 'undefined' && Save.d.feed && Save.d.feed.followers > 50) return { urgent: false, text: `A local streamer with ${Save.d.feed.followers.toLocaleString()} followers keeps showing up in places they shouldn't. Police would like a word.` };
    } catch (e) { /* not ready */ }
    return null;
  },
  // the DJ's voice: one per station, kept
  voice(key, fem, tweak) { return this.voiceCache[key] || (this.voiceCache[key] = Voices.voiceFor(fem, 'radio:' + key, 0.1, tweak)); },
  // say a line on the radio: the music dips under it, the plate shows it
  say(text, key, fem, tweak) {
    const est = 0.8 + text.split(/\s+/).length * 0.37;
    this.cap = text; this.capUntil = performance.now() + (est + 1) * 1000;
    this.heard.push(text); if (this.heard.length > 30) this.heard.shift();
    if (typeof HUD !== 'undefined' && HUD.radioSay) HUD.radioSay(text, est + 1);
    let u = null;
    if (Voices.on() && !Voices.busy() && !(Voices.SS.speaking || Voices.SS.pending)) {
      const V = this.voice(key, fem, tweak);
      u = Voices.speak(text, V, Voices.vol() * 0.9);
      this.u = u;
      u.onend = u.onerror = () => { if (this.u === u) { this.u = null; this.until = performance.now() + 300; } };
    }
    this.until = performance.now() + est * 1000;
    return est;
  },
  // how far the music is down right now (1: not at all)
  duck() { return performance.now() < this.until || this.u ? RADIO.duck : 1; },
  // every frame, with the radio on or off: the DJ's breaks, the talk show
  tick(on, st) {
    const now = performance.now();
    if (!on) {
      // (out of the car: the radio's voice stops with it)
      if (this.u) { try { Voices.SS.cancel(); } catch (e) { /* ignore */ } this.u = null; }
      this.until = 0; this.dj = null; this.listening = false;
      return;
    }
    if (!this.listening || this.st !== st) { this.listening = true; this.st = st; this.talk.next = now + 1200; }
    const S = this.S(st);
    if (!S) return;
    if (S.genre === 'talk') { this.talkTick(now); return; }
    // the news on the hour, as a break of its own
    const h = Math.floor(Time.hour);
    if (h !== this.lastHour) { const first = this.lastHour < 0; this.lastHour = h; if (!first && !this.dj) this.dj = { st, prev: null, at: now + 600, news: true }; }
    if (this.dj && now > this.dj.at && now > this.until) {
      const d = this.dj; this.dj = null;
      const text = d.news ? `It's ${this.fill('{time}')}. ${S.name} news. ${(this.newsLine() || {}).text || pick(RADIO_LINES.news)}` : this.breakLine(d.st, d.prev);
      const ad = RADIO_LINES.ads.includes(text);
      this.say(text, ad ? 'ad' + (text.length % 4) : 'dj' + st, ad ? text.length % 2 === 0 : S.dj.fem, ad ? null : S.dj);
    }
  },
  // the talk show: the host, then callers, the host coming back in; an ad break every few topics; the news on the hour
  talkTick(now) {
    const T = this.talk;
    if (now < T.next || now < this.until || this.u) return;
    const S = this.S(6), topics = RADIO_LINES.talk, tp = topics[T.i % topics.length];
    let text, key = 'dj6', fem = S.dj.fem, tweak = S.dj;
    const h = Math.floor(Time.hour);
    if (h !== this.lastHour && this.lastHour >= 0) { this.lastHour = h; text = `It's ${this.fill('{time}')}. Tidewater Talk news. ${(this.newsLine() || {}).text || pick(RADIO_LINES.news)}`; }
    else {
      this.lastHour = h;
      const seq = tp.host.length + tp.calls.length * 2;
      const k = T.step++;
      if (k === 0) text = `You're listening to Tidewater Talk with ${S.dj.name}. ${tp.host[0]}`;
      else if (k < tp.host.length) text = tp.host[k];
      else if (k < seq) {
        const c = (k - tp.host.length) >> 1, caller = (k - tp.host.length) % 2 === 0;
        if (caller) { text = tp.calls[c]; key = 'caller' + (T.i * 3 + c); fem = (T.i + c) % 2 === 0; tweak = null; }
        else text = pick(['Thanks for calling.', 'Interesting. Next caller.', 'Okay. Okay. Let\'s keep moving.', 'I don\'t know what to do with that. Next caller, you\'re on the air.', 'Strong words. You\'re on Tidewater Talk.']);
      } else if (k === seq && T.i % 2 === 1) text = `We'll be right back. ${pick(RADIO_LINES.ads)}`;
      else { T.i++; T.step = 0; text = `That's all the time we have on that one. Coming up: ${topics[T.i % topics.length].topic}`; }
    }
    this.say(text, key, fem, tweak);
    T.next = now + 700;
  },
};
// a word for a car's colour, for the news
function colorWord(hex) {
  const c = new THREE.Color(hex), hsl = {}; c.getHSL(hsl);
  if (hsl.l < 0.16) return 'black'; if (hsl.l > 0.82 && hsl.s < 0.25) return 'white'; if (hsl.s < 0.18) return hsl.l > 0.5 ? 'silver' : 'grey';
  const h = hsl.h * 360;
  return h < 15 || h >= 340 ? 'red' : h < 40 ? 'orange' : h < 65 ? 'yellow' : h < 160 ? 'green' : h < 200 ? 'teal' : h < 255 ? 'blue' : h < 290 ? 'purple' : 'pink';
}

// ---------- the new stations' music (Audio's own helpers: drum, synth, tone, noise; transposed by Audio.tr) ----------
Object.assign(Audio, {
  // Ritmo 104: reggaeton's dembow (boom-ch-boom-chick), a plucked minor riff, offbeat stabs
  dembowStep(R, t, sx) {
    const st = R.step % 16, progs = [[[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]], [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]], [[52, 55, 59], [48, 52, 55], [50, 53, 57], [47, 50, 54]]];
    const ch = progs[(R.prog || 0) % 4][R.bar % 4], intro = R.bar - (R.songStart || 0) < 2;
    if (st % 4 === 0) this.drum('kick', t, 0.95);
    if (!intro && (st % 8 === 3 || st % 8 === 6)) { this.noise(t, 0.09, 0.26, 'bandpass', 2300, 1.1, null, this.musicIn); this.tone(t, 220, 0.06, 0.12, 'triangle', this.musicIn); }
    if (st % 2 === 0) this.drum('hat', t, st % 4 === 2 ? 0.7 : 0.35);
    if (!intro && (st === 0 || st === 8)) this.synth(t, ch[0] - 24, sx * 6, 0.24, 'sine', 500, 0, 0.005);
    if (!intro && st % 4 === 2) for (const n of ch) this.synth(t, n, sx * 0.8, 0.035, 'square', 1800, 0, 0.004);
    // (the riff: a seeded two-bar figure, the same every time round)
    const r = mulberry32((R.seed || 1) * 31 + (R.bar % 2) * 16 + st)();
    if (r < 0.42 && st % 2 === 0) this.synth(t, ch[(r * 30 | 0) % 3] + 12 + ((r * 100 | 0) % 2 ? 12 : 0), sx * 1.4, 0.05, 'triangle', 3200, 0, 0.003);
  },
  // The Heat 97.3: trap, half-time: a sliding 808, hats that roll, a dark bell line
  trapStep(R, t, sx) {
    const st = R.step % 16, bars = [[48, 51, 55], [44, 48, 51], [46, 50, 53], [43, 47, 50]], ch = bars[(R.bar + (R.prog || 0)) % 4], intro = R.bar - (R.songStart || 0) < 2;
    const kicks = [[0, 7, 10], [0, 3, 10], [0, 6, 11], [0, 10, 13]][(R.prog || 0) % 4];
    if (!intro && kicks.includes(st)) {
      // (the 808: a long sine that slides down into the note)
      const f = this.mtof(ch[0] - 24 + (this.tr || 0));
      this.tone(t, f * 1.5, sx * 5, 0.55, 'sine', this.musicIn, 0.004, f);
    }
    if (!intro && st === 8) { this.drum('clap', t, 1); this.drum('snare', t, 0.6); }
    // hats on the eighths, a roll now and then
    if (st % 2 === 0) this.drum('hat', t, 0.55);
    const roll = (R.bar % 4 === 3 && st >= 12) || (R.feel > 0.5 && R.bar % 2 === 1 && st >= 6 && st < 8);
    if (roll) for (let k = 1; k < 3; k++) this.drum('hat', t + sx * k / 3, 0.35);
    // the bell: sparse, high, minor
    if (st % 4 === 0 || st === 6) { const r = mulberry32((R.seed || 1) * 17 + (R.bar % 4) * 16 + st)(); if (r < 0.6) this.synth(t, ch[(r * 30 | 0) % 3] + 24, sx * 3.5, 0.045, 'sine', 5000, 0, 0.002); }
    if (st === 0 && R.bar % 2 === 0) for (const n of ch) this.synth(t, n + 12, sx * 30, 0.018, 'sawtooth', 700, 0, 0.6);
  },
  // Pulse 88: house: four on the floor, open hats on the offbeats, chord stabs, a bouncing bass
  houseStep(R, t, sx) {
    const st = R.step % 16, progs = [[[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]], [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [53, 57, 60, 64]], [[52, 55, 59, 62], [48, 52, 55, 59], [55, 59, 62, 66], [50, 54, 57, 61]], [[45, 48, 52, 55], [50, 53, 57, 60], [43, 47, 50, 53], [48, 52, 55, 59]]];
    const ch = progs[(R.prog || 0) % 4][R.bar % 4], phase = (R.bar - (R.songStart || 0)) % 16, drop = phase >= 4;
    if (st % 4 === 0) this.drum('kick', t, 1);
    if (drop && (st === 4 || st === 12)) this.drum('clap', t, 0.8);
    if (st % 4 === 2) this.noise(t, 0.16, 0.12, 'highpass', 6500, 0.7, null, this.musicIn);
    else if (drop) this.drum('hat', t, 0.25);
    if (drop && st % 4 === 2) this.synth(t, ch[0] - 24, sx * 1.6, 0.26, 'sawtooth', 380, 0, 0.004);
    const stabs = [[3, 6, 11], [2, 7, 10, 14], [0, 3, 8, 11]][(R.prog || 0) % 3];
    if (stabs.includes(st)) for (const n of ch) this.synth(t, n, sx * 1.1, 0.03, 'square', drop ? 2600 : 1200, 0, 0.003);
    if (phase >= 8 && phase < 12 && st % 2 === 0) { const r = mulberry32((R.seed || 1) * 7 + st + (R.bar % 2) * 16)(); if (r < 0.5) this.synth(t, ch[(r * 40 | 0) % 4] + 12, sx * 1.5, 0.04, 'triangle', 4000, 0, 0.003); }
  },
  // Tidewater Talk: a quiet bed under the voices
  talkStep(R, t, sx) {
    const st = R.step % 16;
    if (st === 0 && R.bar % 2 === 0) for (const n of [[48, 55, 64], [45, 52, 60]][(R.bar >> 1) % 2]) this.synth(t, n, sx * 30, 0.012, 'sine', 900, 0, 1.2);
  },
});
