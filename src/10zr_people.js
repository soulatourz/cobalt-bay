// ============================================================
// People (V59): talking to anyone, and people who come up to you.
//  - Y on anyone out on the street who isn't busy. The ones you could date get the chat-up (with More ▸ for the
//    rest); everyone else gets a conversation: small talk shaped by their day, asking about them, directions
//    (they set your GPS), what's going on round here, a joke, money, swapping numbers as friends. Or being rude:
//    an insult, a shove, a threat, a robbery at gunpoint, squaring up. Who they are decides how they take it: the
//    timid back off, the hot-headed answer back, the tough fight, and anyone might call the police.
//  - Street musicians take tips (E, or talk to them), and the people living rough take money.
//  - Every minute or two out on foot, someone comes up to you: directions, the time, spare change, a tourist's
//    photo, a fan's selfie once you're known, a woman who likes the look of you, someone looking for trouble, and
//    now and then a bag snatched in front of you (catch him and give it back).
// It runs on the dating module's talk panel (Dating.startTalk with mode 'chat' or 'meet').
// ============================================================
const PEOPLE_LINES = {
  smallYou: {
    day: ['How\'s your day going?', 'Nice day, huh?', 'Busy around here today.', 'Beautiful day for it.'],
    night: ['Nice night out.', 'Late one, huh?', 'Quiet tonight.', 'Out late too, huh?'],
    rain: ['Some weather, huh?', 'Can you believe this rain?'],
  },
  // what they're up to (Brain.planOf), when you ask how it's going
  plan: {
    commute: ['On my way to work. Same as every day.', 'Running late, as usual.', 'Work. It never ends.'],
    work: ['Working. Well, on a break.', 'Just stepped out of the office for a minute.', 'Busy day. Busy week.'],
    lunch: ['Grabbing some lunch. I\'m starving.', 'Lunch break. Best part of the day.'],
    errands: ['Just running errands. The bank, groceries, all that.', 'Picking some things up. You know how it is.'],
    evening: ['Meeting some friends for a drink.', 'Heading out for dinner.', 'Just got off work. Finally.'],
    night: ['Going out! It\'s {day}!', 'There\'s a club round the corner. Big night.', 'Out with friends. Don\'t ask how many drinks.'],
    free: ['Nowhere really. Just walking.', 'Killing time. Nice day for it.', 'Just enjoying the day.'],
    walk: ['My morning walk. Doctor\'s orders.', 'Every morning, rain or shine.'],
    home: ['Heading home. Long day.', 'Home. Bed. That\'s the plan.'],
  },
  hungry: ['Starving, honestly. Know anywhere good?', 'Looking for something to eat. I could eat a horse.'],
  tired: ['Tired. It\'s been a long day.', 'Exhausted. I need a coffee. Or five.'],
  city: {
    day: ['I love this city on a day like this.', 'Can\'t complain. The sun\'s out.', 'It\'s a good day to be outside.'],
    night: ['The city looks good at night.', 'I like it when it\'s quiet like this.'],
    rain: ['This rain, man. All week.', 'I forgot my umbrella. Of course.'],
  },
  plans: ['This weekend I\'m going to {f}. Can\'t wait.', 'Honestly? I just want to {f} this weekend.', 'If I get the time, I\'ll {f}.'],
  curt: ['Mm. Fine.', 'Sure.', 'If you say so.', 'Uh huh.'],
  cold: ['Do I know you?', 'Is there something you want?', 'I\'m kind of busy.'],
  smallMore: ['Anyway. Good talking to you.', 'Well, I\'d better get going.', 'Okay. Nice chat.'],
  open: ['Hi?', 'Yes?', 'Can I help you?', 'Oh, hey.', 'Hello.'],
  openWarm: ['Hey! How\'s it going?', 'Oh, hi!', 'Hey there.', 'Hey, good to see you.'],
  openCold: ['What?', 'I don\'t have time.', 'Do I know you?'],
  openFriend: ['Hey! What\'s up?', 'Hey, good to see you!', 'Look who it is!'],
  openBusk: ['Hey, thanks for stopping.', 'Glad you like it, man.'],
  openCamp: ['Hey.', 'Hi.', 'Hey, man.'],
  openTourist: ['Oh, hi!', 'Hello! Sorry, are we in the way?'],
  bye: ['See you around.', 'Take care.', 'Later.', 'Bye now.'],
  busy: ['I\'ve really got to go.', 'Anyway, I\'m late. See you.', 'Okay, I\'m going now.'],
  dirYou: ['Do you know where I can find {t}?', 'I\'m looking for {t}. Any idea?'],
  dirKnow: ['{T}? Yeah. Head {d}, {n}. You can\'t miss it.', '{T}? Easy. Go {d}, {n}. It\'s in {a}.', '{T}... yeah, {d} of here. {N}.'],
  dirShop: ['There\'s {s} {d} of here, {n}.', 'Try {s}. Head {d}, {n}.'],
  dirFar: ['{T}? That\'s a way off. {D}, over in {a}. {N} or so. I\'d drive.'],
  dirNo: ['Sorry, no idea.', 'No clue, sorry.', 'Not a clue. Use your phone, man.'],
  dirTourist: ['Sorry! We\'re not from here.', 'Ha, we were going to ask you!'],
  newsYou: ['What\'s going on around here?', 'Anything happening round here?', 'So what\'s new?'],
  newsNone: ['That\'s all I know.', 'Nothing else, really. It\'s a quiet town. Mostly.'],
  giveYou: ['Here. Take this.', 'Here you go.', 'This is for you.'],
  giveAsk: { 5: ['Thank you. Really.', 'Bless you.', 'Thanks, man.'], 20: ['God bless you, man.', 'You\'re a good one. Thank you.'], 100: ['Are you serious? Thank you! Thank you!', 'Oh my God. I don\'t know what to say.'] },
  giveOdd: { 5: ['Uh... thanks? I don\'t need it, though.', 'What\'s this for?'], 20: ['Okay... thanks, I guess?', 'Is this a prank?'], 100: ['Whoa. Seriously? Thanks!', 'Okay, I\'m not going to argue. Thank you!'] },
  giveRich: ['Keep it, I\'m fine. But that\'s sweet.', 'Ha. I think I\'m okay, thanks.'],
  broke: ['Ha. Thanks anyway.'],
  friendYou: ['We should grab a drink sometime.', 'You\'re all right. Let\'s hang out sometime.', 'Here, take my number. Let\'s get a drink.'],
  friendYes: ['Yeah, sure! Here\'s mine.', 'Definitely. Call me.', 'Ha, sure. Here.'],
  friendNo: ['Ha. I don\'t really know you.', 'Maybe. Let\'s see.', 'I\'m good, thanks.'],
  insultYou: ['Nice outfit. Did you lose a bet?', 'You smell like a bus station.', 'Wow. You\'re ugly up close.', 'Has anyone ever told you you\'re boring?'],
  insultFight: ['What did you just say to me?', 'Say that again. I dare you.', 'Oh, you\'re done.'],
  insultMad: ['Screw you, man.', 'Wow. What\'s your problem?', 'Get lost, loser.'],
  insultHurt: ['Wow. Okay.', 'Why would you say that?', 'That\'s... rude.'],
  threatYou: ['Get out of my face before I hurt you.', 'Walk away. Now.', 'You want trouble? Keep standing there.'],
  threatRun: ['Okay, okay! I\'m going!', 'Whoa. Easy. I\'m leaving.', 'Psycho!'],
  threatFight: ['Try it.', 'You and what army?', 'Go on, then.'],
  squareYou: ['You want to go? Let\'s go.', 'Come on, then. You and me.'],
  squareYes: ['Let\'s go, then.', 'Your funeral.', 'Finally.'],
  squareNo: ['I\'m not fighting you, man.', 'Whatever. I\'m out.', 'Nope. Not today.'],
  robYou: ['Give me your wallet. Now.', 'Wallet. Now. Don\'t be stupid.', 'This is a robbery. Hand it over.'],
  // the people living rough
  campHow: ['Been better. Cold nights.', 'Surviving. One day at a time.', 'Honestly? Hungry.', 'Still here. That\'s something.'],
  campStory: ['Lost my job, then the apartment. It happens fast.', 'Medical bills. Then the rent. Then here.', 'Long story. Bad luck, mostly.', 'Came here for work. The work didn\'t last.'],
  campWork: 'Not right now. I\'m looking.',
  campFun: 'Fun? Ha. I read, when I find a book.',
  // street musicians
  buskThanks: ['Thanks, man! Appreciate it.', 'Hey, thank you!', 'You\'re a gentleman.'],
  buskSong: ['You got it. This one\'s for you.', 'Ha, a request! Okay, okay.'],
  buskWork: 'This, right here. Music.',
  // tourists
  touristFrom: ['We\'re from {p}. First time here!', '{p}! We\'re here for a week.'],
};
// coming up to you: what they call out, and what they say
const PEOPLE_MEET = {
  directions: { call: ['Excuse me!', 'Sorry, excuse me!'], open: ['Excuse me, do you know where {t} is?', 'Sorry to bother you. Which way is {t}?', 'Hi, I\'m a bit lost. Is {t} near here?'] },
  time: { call: ['Excuse me!'], open: ['Sorry, do you have the time?', 'Excuse me, what time is it?'] },
  change: { call: ['Hey, man!', 'Hey!'], open: ['Hey, man... could you spare a couple bucks?', 'Sorry to bother you. Anything helps.', 'Spare some change? I\'m trying to get a bus home.'] },
  photo: { call: ['Excuse me!', 'Hi! Sorry!'], open: ['Excuse me! Could you take our picture?', 'Hi! Would you mind taking a photo of us?'] },
  fan: { call: ['Oh my God!', 'Wait, wait!'], open: ['Oh my God. You\'re the guy with the mansion up in Northridge! Can I get a selfie?', 'Wait, are you... you are! Can I get a picture with you?'] },
  flirt: { call: ['Hey!', 'Hi!'], open: ['Hi. Sorry, I just had to come over. I\'m {n}.', 'Hey. I saw you from over there and... hi. I\'m {n}.', 'Is it weird if I say you look really good? I\'m {n}.'] },
  trouble: { call: ['Hey! You!', 'Yo!'], open: ['You got a problem, man?', 'What are you looking at?', 'You looking at me?', 'You bumped my friend earlier. Remember?'] },
  thanks: { call: [], open: ['You got it back! Oh my God, thank you! Here, please, take this.', 'My bag! Thank you, thank you! Please, let me give you something.'] },
};
// where you can ask the way to: the nearest one of each
const PEOPLE_DIRS = [
  { id: 'eat', text: 'Somewhere to eat', t: 'somewhere to eat', shop: s => s.kind === 'restaurant' || s.kind === 'cafe' },
  { id: 'bar', text: 'A bar', t: 'a bar', shop: s => s.kind === 'bar' || s.kind === 'club' },
  { id: 'gas', text: 'A gas station', t: 'a gas station', list: () => (City.stations || []).map(st => ({ x: st.cx, z: st.cz, name: 'Gas station' })) },
  { id: 'jewel', text: 'A jewelry store', t: 'a jewelry store', shop: s => s.kind === 'jewelry' },
  { id: 'clothes', text: 'A clothes store', t: 'a clothes store', shop: s => s.kind === 'clothes' },
  { id: 'barber', text: 'A barber', t: 'a barber', shop: s => s.name === 'BARBER' },
  { id: 'hospital', text: 'The hospital', t: 'the hospital', list: () => City.places.hospital ? [{ x: City.places.hospital.x, z: City.places.hospital.z, name: 'The hospital' }] : [] },
  { id: 'police', text: 'The police station', t: 'the police station', list: () => typeof PHQ !== 'undefined' && PHQ.front ? [{ x: PHQ.front.x, z: PHQ.front.z, name: 'Police HQ' }] : [] },
  { id: 'pawn', text: 'A pawn shop', t: 'a pawn shop', shop: s => s.name === 'PAWN SHOP' },
];
// how a shop is said out loud
const PEOPLE_SHOPS = { JEWELRY: 'a jewelry store', 'PAWN SHOP': 'a pawn shop', VINTAGE: 'a vintage store', THRIFT: 'a thrift store', 'SURF SHOP': 'the surf shop', TAILOR: 'a tailor', BARBER: 'the barber', NIGHTCLUB: 'the nightclub', LOUNGE: 'the lounge', PUB: 'the pub', 'SPORTS BAR': 'the sports bar' };
const PEOPLE_STATES = new Set(['walk', 'goto', 'idle', 'wait', 'xwait', 'stand', 'sit', 'film', 'busk', 'camp']);

const People = {
  next: 0, enc: null, cool: {}, thief: null, hold: null, heard: [], stats: { talks: 0, meets: 0, kinds: {} },
  // (off: nobody comes up to you; the test bots start with it off, unless a test turns it on)
  off: null,
  // ---------- who they are ----------
  // a personality for everyone, from the brain if they have one, else from who they are
  pers(p) {
    if (p.mind && p.mind.pers) return p.mind.pers;
    if (!p._pers) { const R = mulberry32(brainHash(Dating.pidOf(p) + ':pers')); p._pers = { brave: R(), temper: R(), curious: R(), chatty: R() }; }
    return p._pers;
  },
  kindOf(p) { return p.tag === 'busk' ? 'busker' : p.tag === 'camp' || (p.mind && p.mind.goal && p.mind.goal.kind === 'ask') ? 'camp' : p.state === 'film' && p.mind && p.mind.managed ? 'tourist' : 'person'; },
  // ---------- who Y talks to (anyone the chat-up doesn't take) ----------
  talkable(p) {
    if (!p || p.removed || p.dead || p.rag || p.cop || p.hostile || p.gunType || p.ko) return false;
    if (Dating.date && Dating.date.p === p) return false;
    if (p.tag && p.tag !== 'busk' && p.tag !== 'camp') return false;
    if (p.partner || p.group || p.jogger || p.dogWalker || p.post || p.staff || p.mingle || p.listen) return false;
    if (!PEOPLE_STATES.has(p.state)) return false;
    if (p.state === 'camp' && p.campPose === 'tan') return false;
    const M = p.mind;
    if (M && (M.react || M.scripted)) return false;
    if (M && M.managed && !(M.goal && M.goal.kind === 'ask') && p.state !== 'film') return false;
    return true;
  },
  near() {
    const P = Player;
    if (Dating.date || Dating.talk || P.raised || Police.heatLevel > 1 || P.vehicle || P.state !== 'foot' || Acts.cur) return null;
    let best = null, bd = 2.6 * 2.6;
    const fx = Math.sin(P.h), fz = Math.cos(P.h);
    for (const p of Peds.list) {
      const dx = p.x - P.x, dz = p.z - P.z, dd = dx * dx + dz * dz;
      if (dd > bd || dx * fx + dz * fz < 0.25 * Math.sqrt(dd) || !this.talkable(p)) continue;
      bd = dd; best = p;
    }
    return best;
  },
  prompt(key) {
    const p = this.near();
    if (!p) return null;
    const c = Dating.known(p), k = this.kindOf(p), pr = p.look.fem ? 'her' : 'him';
    HUD.hint('talkany', IS_TOUCH ? 'Tap the prompt to talk to people: small talk, directions, what\'s going on, a joke. Get on well and swap numbers. Or be rude.' : 'Press Y to talk to anyone: small talk, ask the way (they set your GPS), what\'s going on round here. Get on well and swap numbers. Or be rude, if you like.');
    const what = c ? `Talk to ${c.name}` : k === 'busker' ? 'Talk to the musician' : `Talk to ${pr}`;
    return IS_TOUCH ? `Tap here: ${what.toLowerCase()}` : `${key('Y')} ${what}`;
  },
  startChat(p) {
    if (!Dating.startTalk(p, { mode: 'chat' })) return false;
    this.stats.talks++;
    return true;
  },
  // how they take you, to start with
  rapport(p, known) {
    const M = p.mind, pr = this.pers(p), k = this.kindOf(p);
    let r = 22 + pr.chatty * 18;
    if (M) { r += clamp(M.op || 0, -1, 1) * 30; if (M.knows && M.knows.sev > 0.3) r -= 30; }
    r += Dating.style().score * 0.5;
    if (k === 'busker' || k === 'camp') r += 14;
    if (Police.heatLevel > 0) r -= 20;
    if (typeof Mask !== 'undefined' && Mask.on) r -= 25;
    if (known) r = Math.max(r, 45 + known.rel * 0.4);
    return r;
  },
  opener(T) {
    const k = this.kindOf(T.p), L = PEOPLE_LINES;
    if (T.known) return pick(L.openFriend);
    if (k === 'busker') return pick(L.openBusk);
    if (k === 'camp') return pick(L.openCamp);
    if (k === 'tourist') return pick(L.openTourist);
    return pick(T.rap > 45 ? L.openWarm : T.rap < 15 ? L.openCold : L.open);
  },
  // (their own answers to "what do you do", for the ones whose answer isn't a job)
  who(p, W) {
    const k = this.kindOf(p), M = p.mind;
    if (k === 'busker') W.workLine = PEOPLE_LINES.buskWork;
    else if (k === 'camp') { W.workLine = PEOPLE_LINES.campWork; W.funLine = PEOPLE_LINES.campFun; }
    else if (M && M.role === 'retired') { W.workLine = pick(['I\'m retired. Forty years at the port.', 'Retired. Best job I ever had.']); W.job = { id: 'retired', job: 'retired' }; }
    else if (M && M.role === 'student') { W.workLine = pick(['I\'m a student. Final year.', 'Still studying. Don\'t ask what.']); W.job = { id: 'student', job: 'a student' }; }
    return W;
  },
  // ============================================================
  // the conversation
  // ============================================================
  options(T) {
    // (V60: Sal, or his "cousin"; V62: your bodyguard)
    if (T.enc && T.enc.kind === 'fence') return Loot.fenceOptions(T);
    if (T.enc && T.enc.kind === 'staff') return Staff.talkOptions(T);
    if (T.mode === 'meet') return this.meetOptions(T);
    const p = T.p, k = this.kindOf(p), o = [];
    if (k === 'busker') {
      o.push({ text: 'Tip $5', fn: () => this.tip(T, 5) });
      o.push({ text: 'Tip $20', fn: () => this.tip(T, 20) });
      o.push({ text: 'Ask for a song', fn: () => this.tSong(T) });
      o.push({ text: Dating.aboutText(T), fn: () => Dating.tAbout() });
    } else if (k === 'camp') {
      o.push({ text: `Ask how ${T.W.fem ? 'she\'s' : 'he\'s'} doing`, fn: () => this.tCampHow(T) });
      o.push({ text: 'Give money ▸', fn: () => this.menu(T, 'money') });
      o.push({ text: 'Ask what happened', fn: () => this.tCampStory(T) });
      o.push({ text: Dating.aboutText(T), fn: () => Dating.tAbout() });
    } else {
      o.push({ text: 'Small talk', fn: () => this.tSmall(T) });
      o.push({ text: Dating.aboutText(T), fn: () => Dating.tAbout() });
      if (k === 'tourist') o.push({ text: 'Offer to take their picture', fn: () => this.tOfferPhoto(T) });
      else o.push({ text: 'Ask for directions ▸', fn: () => this.menu(T, 'dir') });
      o.push({ text: 'What\'s going on around here?', fn: () => this.tNews(T) });
      o.push({ text: 'Make a joke', fn: () => Dating.tJoke() });
      o.push({ text: 'Give money ▸', fn: () => this.menu(T, 'money') });
      if (!T.known && !T.number && !T.said.friend && T.rap >= 36) o.push({ text: 'Let\'s hang out sometime', fn: () => this.tFriend(T) });
      // (V60: jewellery to give someone you know; jewellery to get rid of)
      if (Loot.canGift(T)) o.push({ text: `Give ${T.W.fem ? 'her' : 'him'} something ▸`, fn: () => Loot.giftMenu(T) });
      else if (Loot.askable(T)) o.push({ text: 'Know anyone who buys jewellery?', fn: () => Loot.tAsk(T) });
    }
    o.push({ text: 'Be rude ▸', fn: () => this.menu(T, 'rude') });
    o.push({ text: T.known ? 'Say bye' : 'Walk away', fn: () => Dating.endTalk() });
    return o;
  },
  // the chat-up's More ▸: the everyday things, for the ones you might date
  more(T) {
    const o = [];
    o.push({ text: 'Ask for directions ▸', fn: () => this.menu(T, 'dir') });
    o.push({ text: 'What\'s going on around here?', fn: () => this.tNews(T) });
    o.push({ text: 'Give money ▸', fn: () => this.menu(T, 'money') });
    if (!T.known && !T.number && !T.said.friend) o.push({ text: 'Swap numbers, as friends', fn: () => this.tFriend(T) });
    if (Loot.askable(T)) o.push({ text: 'Know anyone who buys jewellery?', fn: () => Loot.tAsk(T) });
    o.push({ text: 'Be rude ▸', fn: () => this.menu(T, 'rude') });
    return o;
  },
  // a list inside the conversation (← Back, or Esc, goes back)
  menu(T, id) {
    const self = this;
    const lists = {
      more: () => self.more(T),
      dir: () => PEOPLE_DIRS.map(D => ({ text: D.text, fn: () => self.tDir(T, D) })),
      money: () => [5, 20, 100].map(n => ({ text: `$${n}`, fn: () => self.give(T, n) })),
      rude: () => {
        const r = [
          { text: 'Insult them', fn: () => self.tInsult(T) },
          { text: 'Shove them', fn: () => self.tShove(T) },
          { text: 'Threaten them', fn: () => self.tThreat(T) },
        ];
        if (T.p.mind && !T.p.tag) r.push(self.gun() ? { text: 'Rob them at gunpoint', fn: () => self.tRob(T) } : { text: 'Rob them (you\'d need a gun)', fn: () => {}, dis: true });
        r.push({ text: 'Square up to them', fn: () => self.tSquare(T) });
        return r;
      },
    };
    T.menu = { id, opts: lists[id] };
    Dating.renderTalk();
  },
  back(T) { T.menu = null; Dating.renderTalk(); },
  // ---------- small talk: their day, the weather, what they're up to at the weekend ----------
  tSmall(T) {
    const L = PEOPLE_LINES, k = T.said.small || 0, h = Time.hour, wet = Weather.rain > 0.3, night = h >= 20 || h < 5;
    T.said.small = k + 1;
    Dating.you(pick(wet ? L.smallYou.rain : night ? L.smallYou.night : L.smallYou.day), () => {
      const pr = this.pers(T.p);
      if (k >= 3) { T.rap -= 3; Dating.say(pick(L.smallMore)); Dating.next(); return; }
      if (T.rap < 12 || (pr.chatty < 0.22 && Math.random() < 0.6)) { T.rap += 1; Dating.say(pick(T.rap < 12 ? L.cold : L.curt)); Dating.next(); return; }
      T.rap += 7 + pr.chatty * 7 - k * 3;
      Dating.say(this.dayLine(T, k));
      Dating.next();
    });
  },
  dayLine(T, k) {
    const L = PEOPLE_LINES, p = T.p, M = p.mind, h = Time.hour, wet = Weather.rain > 0.3, night = h >= 20 || h < 5;
    if (k === 1) return pick(wet ? L.city.rain : night ? L.city.night : L.city.day);
    if (k === 2) return pick(L.plans).replace('{f}', DATE_FUN[((T.W.h || 0) >>> 15) % DATE_FUN.length]);
    const kind = this.kindOf(p);
    if (kind === 'tourist') return pick(L.touristFrom).replace('{p}', DATE_FROM[((T.W.h || 0) >>> 11) % DATE_FROM.length]);
    if (M) {
      if (M.needs && M.needs.hunger < 0.35) return pick(L.hungry);
      if (M.needs && M.needs.energy < 0.3) return pick(L.tired);
      const plan = Brain.planOf(M, h);
      if (L.plan[plan]) return pick(L.plan[plan]).replace('{day}', Time.weekday());
    }
    return pick(L.plan.free);
  },
  // ---------- directions: they tell you the way, and the GPS takes it from there ----------
  where(D, x, z) {
    let L;
    if (D.shop) {
      const open = Shops.list.filter(s => D.shop(s) && Shops.open(s)), any = open.length ? open : Shops.list.filter(D.shop);
      L = any.map(s => ({ x: s.out.x, z: s.out.z, name: this.shopName(s), say: this.shopSay(s) }));
    } else L = D.list();
    let best = null, bd = Infinity;
    for (const q of L) { const d = d2(q.x, q.z, x, z); if (d < bd) { bd = d; best = q; } }
    return best;
  },
  shopName(s) { return s.name.split(' ').map(w => w === '&' ? w : w[0] + w.slice(1).toLowerCase()).join(' '); },
  shopSay(s) { return (DATE_PLACES[s.name] && DATE_PLACES[s.name][0]) || PEOPLE_SHOPS[s.name] || `a ${s.name.toLowerCase()} place`; },
  compass(dx, dz) { const a = Math.atan2(dx, -dz), i = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][i]; },
  howFar(d) { if (d < 70) return 'just round the corner'; const b = Math.round(d / P); if (b <= 1) return 'about a block'; if (b <= 4) return `about ${['', '', 'two', 'three', 'four'][b]} blocks`; return 'about ' + Units.dist(d); },
  // a sentence giving the way from (x, z) to place q (what you'd say, or what they'd say)
  way(q, x, z, what) {
    const L = PEOPLE_LINES, dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz), dir = this.compass(dx, dz), n = this.howFar(d), area = districtName(q.x, q.z);
    const fill = s => s.replace('{T}', what[0].toUpperCase() + what.slice(1)).replace('{s}', q.say || what).replace('{d}', dir).replace('{D}', 'Head ' + dir).replace('{n}', n).replace('{N}', n[0].toUpperCase() + n.slice(1)).replace('{a}', area);
    if (q.say) return fill(pick(L.dirShop));
    return fill(pick(d > 900 ? L.dirFar : L.dirKnow));
  },
  tDir(T, D) {
    T.menu = null;
    T.said.dir = (T.said.dir || 0) + 1;
    Dating.you(pick(PEOPLE_LINES.dirYou).replace('{t}', D.t), () => {
      const p = T.p, pr = this.pers(p), q = this.where(D, p.x, p.z);
      if (this.kindOf(p) === 'tourist') { Dating.say(pick(PEOPLE_LINES.dirTourist)); Dating.next(); return; }
      if (!q || (pr.chatty < 0.15 && pr.temper > 0.6) || T.rap < 5) { Dating.say(pick(PEOPLE_LINES.dirNo)); Dating.next(); return; }
      Dating.say(this.way(q, p.x, p.z, D.t));
      Game.waypoint = { x: q.x, z: q.z, name: q.name };
      HUD.toast(`GPS: ${q.name}`);
      T.rap += 2; p.anim.gest = 1;
      Dating.next();
    });
  },
  // ---------- what's going on round here: whatever's true right now ----------
  news() {
    const P = Player, out = [], h = Time.hour;
    if (typeof Marina !== 'undefined' && MarinaArt.built) out.push({ w: Marina.stats().cruises ? 0.5 : 2.2, line: 'There\'s a party boat out of Lighthouse Marina every evening, five till nine. The sunset cruise. Supposed to be wild.' });
    const B = (Buskers.spots || []).find(S => S.p && !S.p.removed && d2(S.x, S.z, P.x, P.z) < 500 * 500);
    if (B) out.push({ w: 1.2, line: `There's a guy playing guitar over in ${districtName(B.x, B.z)}. He's actually good.` });
    if (Brain.dangerAt && Brain.dangerAt(P.x, P.z) > 0.3) out.push({ w: 2.5, line: 'There was a shooting round here a couple of days ago. Watch yourself.' });
    const hk = typeof PoliceMemory !== 'undefined' && PoliceMemory.haunt();
    if (hk && DIST[hk]) out.push({ w: 1, line: `The cops have been all over ${DIST[hk].name} lately. Someone keeps giving them the slip there.` });
    if (Money.total() > 1e6) out.push({ w: 1.6, line: 'Everyone\'s talking about the guy with the mansion up in Northridge. Some rich guy with a helicopter.' });
    out.push({ w: 0.8, line: 'Bayline Couriers is always hiring drivers, if you need work.' });
    if ((Save.d.story || 0) >= 1) out.push({ w: 0.6, line: 'Marlow Motors does good work. Respray, repairs, the lot.' });
    if (typeof Bowling !== 'undefined' && BW.lanes.length) out.push({ w: 0.6, line: 'Orbit Bowl does cosmic bowling after nine. Lights, music, the whole thing.' });
    if (typeof Casino !== 'undefined' && typeof CASINO_NAME !== 'undefined') out.push({ w: 0.5, line: `${CASINO_NAME} is where the money goes. Mine too.` });
    if (Weather.rain > 0.3) out.push({ w: 0.8, line: 'This rain\'s supposed to last all day.' });
    if (h >= 21 || h < 3) out.push({ w: 0.8, line: 'The clubs downtown are packed tonight.' });
    if (typeof Tourists !== 'undefined') out.push({ w: 0.4, line: 'Tourists everywhere this week. Watch your wallet by the tower.' });
    return out;
  },
  tNews(T) {
    T.menu = null;
    const said = T.said.news || (T.said.news = []);
    Dating.you(pick(PEOPLE_LINES.newsYou), () => {
      const L = this.news().filter(n => !said.includes(n.line) && !this.heard.includes(n.line));
      const pool = L.length ? L : this.news().filter(n => !said.includes(n.line));
      if (!pool.length || said.length >= 2) { Dating.say(pick(PEOPLE_LINES.newsNone)); Dating.next(); return; }
      let r = Math.random() * pool.reduce((a, n) => a + n.w, 0), got = pool[0];
      for (const n of pool) { r -= n.w; if (r <= 0) { got = n; break; } }
      said.push(got.line); this.heard.push(got.line); if (this.heard.length > 5) this.heard.shift();
      T.rap += 3;
      Dating.say(got.line);
      Dating.next();
    });
  },
  // ---------- money ----------
  give(T, n) {
    T.menu = null;
    const p = T.p, k = this.kindOf(p), asking = k === 'camp' || k === 'busker' || (T.enc && T.enc.kind === 'change');
    Dating.you(pick(PEOPLE_LINES.giveYou), () => {
      const L = PEOPLE_LINES;
      // the well-off just say no (and keep your money out of it)
      if (!asking && (p.look.wealth || 0) >= 2) { Dating.say(pick(L.giveRich)); T.rap += 3; Dating.next(); return; }
      if (!payOr(n)) { Dating.say(pick(L.broke)); Dating.next(); return; }
      Save.d.stats.given = (Save.d.stats.given || 0) + n;
      Brain.note(p, 'money', n >= 100 ? 2 : n >= 20 ? 1.3 : 1);
      p.anim.nod = 1;
      T.rap += asking ? (n >= 100 ? 26 : n >= 20 ? 14 : 8) : (n >= 100 ? 14 : n >= 20 ? 7 : 3);
      Dating.say(pick((asking ? L.giveAsk : L.giveOdd)[n]));
      if (T.enc && T.enc.kind === 'change') { T.done = 2.2; return; }
      Dating.next();
    });
  },
  tip(T, n) {
    Dating.you(n >= 20 ? 'Here. Keep playing.' : 'Here you go.', () => {
      if (!payOr(n)) { Dating.say(pick(PEOPLE_LINES.broke)); Dating.next(); return; }
      Save.d.stats.given = (Save.d.stats.given || 0) + n;
      T.rap += n >= 20 ? 14 : 7;
      T.p.anim.nod = 1;
      Dating.say(pick(PEOPLE_LINES.buskThanks));
      this.cheer(T.p);
      Dating.next();
    });
  },
  // (the little crowd round a busker likes a tipper)
  cheer(p) {
    const S = (Buskers.spots || []).find(S => S.p === p);
    for (const q of S ? S.crowd : []) if (!q.removed && Math.random() < 0.6) Game.later(rand(0.2, 0.9), () => { if (!q.removed) Brain.bark(q, pick(['Woo!', 'Yeah!', 'Nice!']), 1.4, 'calm'); });
  },
  tSong(T) {
    T.said.song = (T.said.song || 0) + 1;
    Dating.you('Play something good.', () => { T.rap += T.said.song > 1 ? 0 : 4; Dating.say(pick(PEOPLE_LINES.buskSong)); Dating.next(); });
  },
  tCampHow(T) { Dating.you(`How are you doing?`, () => { T.rap += 5; Dating.say(pick(PEOPLE_LINES.campHow)); Dating.next(); }); },
  tCampStory(T) {
    const k = T.said.story || 0; T.said.story = k + 1;
    Dating.you('What happened? If you don\'t mind me asking.', () => { if (k) { Dating.say('Like I said. Bad luck.'); Dating.next(); return; } T.rap += 6; Dating.say(pick(PEOPLE_LINES.campStory)); Dating.next(); });
  },
  // ---------- friends ----------
  tFriend(T) {
    T.menu = null;
    T.said.friend = true;
    Dating.you(pick(PEOPLE_LINES.friendYou), () => {
      const pr = this.pers(T.p);
      if (T.rap + pr.chatty * 10 >= 50) {
        const c = Dating.addContact(T.p, T.W, T.rap, T.taste, 'friend');
        T.number = true; T.known = c; T.knowName = true;
        Brain.note(T.p, 'greeted', 3);
        Dating.say(pick(PEOPLE_LINES.friendYes));
        HUD.toast(`${c.name}'s number is in your phone (I). Call to hang out.`);
      } else { T.rap -= 3; Dating.say(pick(PEOPLE_LINES.friendNo)); }
      Dating.next();
    });
  },
  // ---------- being rude ----------
  tInsult(T) {
    T.menu = null;
    Dating.you(pick(PEOPLE_LINES.insultYou), () => {
      const p = T.p, pr = this.pers(p), L = PEOPLE_LINES;
      Brain.note(p, 'threatened', 0.4);
      if ((p.tough || pr.brave > 0.65) && pr.temper > 0.45) { T.rap -= 40; Dating.say(pick(L.insultFight)); T.done = 1.3; T.after = () => this.fight(p, false); }
      else { T.rap -= 30; Dating.say(pick(pr.temper > 0.55 ? L.insultMad : L.insultHurt)); T.done = 1.8; }
      Dating.renderTalk();
    });
  },
  tShove(T) {
    T.menu = null;
    const p = T.p;
    T.rap -= 40; T.done = 0.05;
    T.after = () => this.shove(p);
    Dating.renderTalk();
  },
  shove(p) {
    const P = Player;
    if (P.state !== 'foot' || p.removed || p.dead || p.rag) return;
    // a step in and both hands into their chest
    const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz) || 1;
    if (d > 1.15) P.place(p.x - dx / d * 1.05, p.z - dz / d * 1.05, Math.atan2(dx, dz), P.y);
    P.h = Math.atan2(dx, dz); CameraRig.yaw = P.h + Math.PI - 0.4;
    // (the blow lands on them, whoever else is about: the swing plays, and at its moment it lands)
    const A = ATTACKS.shove, fx = Math.sin(P.h), fz = Math.cos(P.h);
    P.anim.attack('shove'); P.atkHit = true; P.queued = null;
    Audio.whoosh && Audio.whoosh(P.x, P.z, 1);
    Game.later(A.hit, () => { if (!p.removed && !p.dead && !p.rag && Player.state === 'foot' && d2(p.x, p.z, Player.x, Player.z) < 2.2 * 2.2) Fight.land(Player, p, A, fx, fz); });
    this.stats.shoves = (this.stats.shoves || 0) + 1;
  },
  tThreat(T) {
    T.menu = null;
    Dating.you(pick(PEOPLE_LINES.threatYou), () => {
      const p = T.p, pr = this.pers(p), L = PEOPLE_LINES;
      Brain.note(p, 'threatened');
      if (p.tough && pr.brave > 0.45) { T.rap -= 40; Dating.say(pick(L.threatFight)); T.done = 1.2; T.after = () => this.fight(p, false); }
      else if (pr.brave < 0.55 || pr.temper < 0.4) { T.rap -= 40; Dating.say(pick(L.threatRun)); T.done = 1.0; T.after = () => this.scram(p); }
      else { T.rap -= 30; Dating.say(pick(L.insultMad)); T.done = 1.6; }
      Dating.renderTalk();
    });
  },
  tSquare(T) {
    T.menu = null;
    Dating.you(pick(PEOPLE_LINES.squareYou), () => {
      const p = T.p, pr = this.pers(p), L = PEOPLE_LINES;
      if (p.tough || (pr.brave > 0.55 && pr.temper > 0.5)) { T.rap -= 40; Dating.say(pick(L.squareYes)); T.done = 1.1; T.after = () => this.fight(p, false); }
      else { T.rap -= 25; Dating.say(pick(L.squareNo)); T.done = 1.6; T.after = () => { if (pr.brave < 0.4) this.scram(p); }; }
      Dating.renderTalk();
    });
  },
  tRob(T) {
    T.menu = null;
    const g = this.gun();
    if (!g) return;
    Dating.you(pick(PEOPLE_LINES.robYou), () => { T.rap -= 50; T.done = 0.3; T.after = () => this.holdup(T.p, g); Dating.renderTalk(); });
  },
  // the best gun you've got with something in it
  gun() { return ['pistol', 'smg', 'shotgun', 'rifle', 'marksman'].find(k => WEAPONS[k] && Arsenal.owned(k) && Arsenal.ammo(k) > 0) || null; },
  // the gun comes out and stays on them (the brain does the rest: hands up, the wallet, maybe a call to the police)
  holdup(p, g) {
    if (Player.state !== 'foot' || p.removed || p.dead) return;
    if (Arsenal.cur !== g) Arsenal.select(g);
    this.hold = { p, t: 0 };
    // (right in front of them, the gun out: hands up, there and then; kept on them, they hand it over)
    if (p.mind && !p.hostile && p.state !== 'fight') Brain.gunpoint(p, p.mind, Math.hypot(p.x - Player.x, p.z - Player.z));
    this.stats.robs = (this.stats.robs || 0) + 1;
  },
  holdTick(dt) {
    const H = this.hold;
    if (!H) return;
    H.t += dt;
    const p = H.p, P = Player;
    if (p.removed || p.dead || p.rag || P.state !== 'foot' || P.vehicle || H.t > 6 || (p.mind && p.mind.robbed && H.t > 0.8 && Game.time - p.mind.robbedT > 0.6) || d2(p.x, p.z, P.x, P.z) > 12 * 12) { this.hold = null; return; }
    P.autoT = Math.max(P.autoT || 0, 0.25); P.autoTarget = p;
  },
  fight(p, fair) {
    if (p.removed || p.dead || p.rag) return;
    p.state = 'fight'; p.aggro = 20; p.faceT = 0;
    if (p.mind) { p.mind.react = null; p.mind.next = Game.time + 30; }
    if (fair) p.fairGame = true;
    this.stats.fights = (this.stats.fights || 0) + 1;
  },
  scram(p) {
    if (p.removed || p.dead || p.rag) return;
    p.state = 'flee'; p.timer = rand(6, 9); p.flee.x = Player.x; p.flee.z = Player.z; p.panic = false;
    if (p.mind) p.mind.next = Game.time + 9;
  },
  // ============================================================
  // people who come up to you
  // ============================================================
  free() { return !this.why(); },
  // (what's stopping it, if anything: for the tests and for tuning)
  why() {
    const P = Player;
    if (Game.over || Game.state !== 'play' || !Game.started) return 'game';
    if (P.vehicle || P.state !== 'foot' || P.rag || Acts.cur || P.raised) return 'player';
    if (Dating.talk || Dating.ph || Dating.ring || Dating.date || this.thief || HUD.shopOpen) return 'busy';
    if (Police.heatLevel > 0 || storyBusy() || Missions.job || (Missions.active && !Missions.active.def.auto)) return 'job';
    if (Shops.at(P.x, P.z) || (typeof EST !== 'undefined' && d2(P.x, P.z, EST.cx, EST.cz) < 110 * 110)) return 'place';
    if (P.health < P.maxHealth * 0.35 || (P.y - groundHeight(P.x, P.z)) > 2) return 'hurt';
    return null;
  },
  approachable(p) {
    if (!p || p.removed || p.dead || p.rag || p.cop || p.hostile || p.gunType || p.tag || p.ko) return false;
    if (p.partner || p.group || p.jogger || p.dogWalker || p.post || p.staff || p.bench || p.listen) return false;
    const M = p.mind;
    if (!M || M.managed || M.react || M.scripted) return false;
    return p.state === 'walk' || p.state === 'goto' || p.state === 'idle' || p.state === 'wait';
  },
  pickPerson(ok, min = 8, max = 34) {
    const P = Player;
    let best = null, bs = -1;
    for (const p of Peds.list) {
      if (!this.approachable(p) || !ok(p)) continue;
      const d = Math.hypot(p.x - P.x, p.z - P.z);
      if (d < min || d > max || CityLife.hidden(p.x, p.z, 80)) continue;
      const s = Math.random() + (1 - d / max) * 0.5;
      if (s > bs) { bs = s; best = p; }
    }
    return best;
  },
  // what might happen now, and how likely
  kinds() {
    const P = Player, h = Time.hour, night = h >= 21 || h < 5, poor = wealthAt(P.x, P.z) === 0, rich = Money.total();
    const style = Dating.style().score, now = Game.time, ok = k => !(this.cool[k] > now);
    const K = [];
    K.push({ k: 'directions', w: night ? 1.4 : 3, who: p => true });
    K.push({ k: 'time', w: 1.2, who: p => true });
    K.push({ k: 'change', w: poor ? 2.6 : 0.6, who: p => (p.look.wealth || 0) === 0 || wealthAt(p.x, p.z) === 0 });
    // (rich, or wearing it: V60)
    const bling = Money.bling ? Money.bling() : 0;
    if (rich >= 250000 || bling >= 40000) K.push({ k: 'fan', w: rich >= 1e6 || bling >= 90000 ? 2.2 : 1.2, who: p => (p.look.age || 0) < 0.4 });
    K.push({ k: 'flirt', w: 1 + clamp(style / 10, 0, 2) + (rich >= 250000 ? 1 : 0), who: p => p.look.fem && Dating.eligible(p) && !Dating.known(p) });
    K.push({ k: 'trouble', w: (night ? 2 : 0.5) * (poor ? 1.6 : 0.7), who: p => p.tough && this.pers(p).temper > 0.5 });
    const tour = Peds.list.some(p => p.state === 'film' && p.mind && p.mind.managed && !p.removed && d2(p.x, p.z, P.x, P.z) < 40 * 40);
    if (tour) K.push({ k: 'photo', w: 3, tourist: true });
    if (h > 9 && h < 21 && Peds.list.length > 18 && !poor) K.push({ k: 'thief', w: 0.7 });
    return K.filter(e => ok(e.k));
  },
  update(dt) {
    this.holdTick(dt);
    this.thiefTick(dt);
    // (cut short on the way over: something happened and they stopped to look, or ran. Their day takes over again)
    if (this.enc && (this.enc.p.removed || this.enc.p.state !== 'approach') && !(Dating.talk && Dating.talk.p === this.enc.p)) {
      const p = this.enc.p; p.approach = null;
      if (p.mind && p.mind.managed === 'approach') { p.mind.managed = false; p.mind.next = Game.time + 0.5; }
      this.enc = null;
    }
    if (Game.state !== 'play' || !Game.started) return;
    if (this.off === null) this.off = !!window.__cbManual;
    if (!this.next) this.next = Game.time + rand(40, 75);
    if (Game.time < this.next || this.enc || this.off) return;
    if (!this.free()) { this.next = Game.time + 3; return; }
    this.next = Game.time + rand(70, 140);
    if (!this.happen()) this.next = Game.time + rand(6, 12);
  },
  // something happens: pick one (or the one asked for, in the tests)
  happen(force) {
    const L = this.kinds().filter(e => !force || e.k === force);
    for (let tries = 0; tries < 4 && L.length; tries++) {
      let r = Math.random() * L.reduce((a, e) => a + e.w, 0), e = L[0];
      for (const q of L) { r -= q.w; if (r <= 0) { e = q; break; } }
      if (e.k === 'thief') { if (this.startThief()) { this.cool.thief = Game.time + rand(420, 720); return 'thief'; } }
      else {
        const p = e.tourist ? this.pickTourist() : this.pickPerson(e.who);
        if (p) { this.approach(p, e.k); this.cool[e.k] = Game.time + rand(220, 420); return e.k; }
      }
      L.splice(L.indexOf(e), 1);
    }
    return null;
  },
  pickTourist() {
    const P = Player;
    let best = null, bd = 40 * 40;
    for (const p of Peds.list) { if (p.state !== 'film' || !p.mind || !p.mind.managed || p.removed || p.dead) continue; const d = d2(p.x, p.z, P.x, P.z); if (d < bd && d > 4) { bd = d; best = p; } }
    return best;
  },
  approach(p, kind) {
    const pl = kind === 'directions' ? pick(PEOPLE_DIRS) : null;
    p.approach = { kind, t: 0, called: false, dir: pl };
    p.state = 'approach'; p.timer = 1e6; p.nav = null; p.filmAt = null;
    if (p.mind) { p.mind.managed = 'approach'; p.mind.goal = null; p.mind.next = Game.time + 1e6; }
    this.enc = { p, kind, t0: Game.time };
    this.stats.kinds[kind] = (this.stats.kinds[kind] || 0) + 1;
  },
  // walking up to you (from the person's update, in their 'approach' state)
  ai(p, dt) {
    const A = p.approach, P = Player;
    if (!A) { p.state = 'idle'; p.timer = 1; return; }
    A.t += dt;
    const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (A.t > 30 || d > 45 || (!this.free() && !(Dating.talk && Dating.talk.p === p))) { this.release(p); return; }
    p.wantH = Math.atan2(dx, dz);
    if (d > 1.5) {
      const sp = A.kind === 'fan' ? (d > 4 ? 2.8 : 1.6) : A.kind === 'trouble' ? 1.6 : d > 9 ? 1.75 : 1.4;
      p.x += dx / d * sp * dt; p.z += dz / d * sp * dt;
    }
    if (!A.called && d < 8 && PEOPLE_MEET[A.kind].call.length) { A.called = true; Brain.bark(p, pick(PEOPLE_MEET[A.kind].call), 1.6, A.kind === 'trouble' ? 'angry' : 'calm'); if (A.kind !== 'trouble') p.waveT = 1.2; }
    if (d <= 1.7 && !Dating.talk && !Acts.cur && Player.state === 'foot') this.meet(p);
  },
  meet(p) {
    const A = p.approach, kind = A.kind;
    p.approach = null;
    this.stats.meets++;
    if (kind === 'flirt') {
      const W = Dating.who(p);
      if (Dating.startTalk(p, { opener: pick(PEOPLE_MEET.flirt.open).replace('{n}', W.name), bonus: 28, named: true })) { if (p.mind) p.mind.managed = false; return; }
      this.release(p); return;
    }
    let opener = pick(PEOPLE_MEET[kind].open);
    if (kind === 'directions') opener = opener.replace('{t}', A.dir.t);
    if (!Dating.startTalk(p, { mode: 'meet', enc: { kind, dir: A.dir }, opener })) this.release(p);
  },
  // back to their day
  release(p) {
    p.approach = null;
    if (p.mind && p.mind.managed === 'approach') { p.mind.managed = false; p.mind.next = Game.time + 0.5; }
    if (p.state === 'approach') { p.state = 'idle'; p.timer = 0.6; }
    if (this.enc && this.enc.p === p) this.enc = null;
  },
  // the talk's over (from Dating.endTalk)
  after(T) {
    const p = T.p;
    if (p && p.mind && p.mind.managed === 'approach') { p.mind.managed = false; p.mind.next = Game.time + 1; }
    // (a tourist goes back to their pictures, then on to the next sight)
    if (p && !p.removed && T.was && T.was.state === 'film' && p.state === 'idle' && p.filmAt) { p.state = 'film'; p.timer = rand(3, 6); }
    if (this.enc && this.enc.p === p) this.enc = null;
  },
  // ---------- what you can say back to someone who came up to you ----------
  meetOptions(T) {
    const E = T.enc, p = T.p, o = [], self = this;
    const end = (you, them, fn, rap = 0) => () => Dating.you(you, () => { T.rap += rap; if (them) Dating.say(them); if (fn) fn(); T.done = 2.0; Dating.renderTalk(); });
    if (E.kind === 'directions') {
      const q = this.where(E.dir, Player.x, Player.z);
      if (q) o.push({ text: 'Point the way', fn: end(`Sure. ${this.way(q, Player.x, Player.z, E.dir.t).replace(/^[^?]*\? /, '')}`, pick(['Thank you so much!', 'Oh, great. Thanks!', 'You\'re a lifesaver.']), () => { Brain.note(p, 'helped'); self.stats.helped = (self.stats.helped || 0) + 1; }, 12) });
      o.push({ text: 'No idea, sorry', fn: end('Sorry, no idea.', 'Oh. Okay, thanks anyway.') });
      o.push({ text: 'Send them the wrong way', fn: end('Easy. It\'s the other way, out past the docks. Can\'t miss it.', pick(['Oh! Great, thanks!', 'The docks? Huh. Okay, thanks!'])) });
      o.push({ text: 'Tell them to get lost', fn: end('Do I look like a map? Get lost.', pick(['Wow. Rude.', 'Okay, jeez.']), () => Brain.note(p, 'threatened', 0.3), -20) });
    } else if (E.kind === 'time') {
      o.push({ text: `"It's ${Dating.hhmm(Time.hour)}"`, fn: end(`It's ${Dating.hhmm(Time.hour)}.`, pick(['Thanks!', 'Oh no, I\'m late. Thanks!']), () => Brain.note(p, 'helped', 0.3), 6) });
      o.push({ text: 'Sorry, no idea', fn: end('Sorry, I don\'t know.', 'No worries.') });
      o.push({ text: '"Time to buy a watch"', fn: end('Time you bought a watch.', 'Ha. Funny guy.', null, -6) });
    } else if (E.kind === 'change') {
      for (const n of [5, 20, 100]) o.push({ text: `Give $${n}`, fn: () => this.give(T, n) });
      o.push({ text: 'Sorry, I don\'t have any cash', fn: end('Sorry, I don\'t have any cash on me.', 'Okay. God bless anyway.') });
      o.push({ text: '"Get a job"', fn: end('Get a job.', pick(['Wow. Hope you never need help.', 'Yeah. Thanks a lot.']), () => Brain.note(p, 'threatened', 0.3), -20) });
    } else if (E.kind === 'photo') {
      o.push({ text: 'Sure', fn: () => Dating.you('Sure. Get together.', () => { Dating.say('Thank you!'); T.done = 1.2; T.after = () => self.photo(p); Dating.renderTalk(); }) });
      o.push({ text: 'Sorry, I\'m in a hurry', fn: end('Sorry, I\'m in a hurry.', 'Oh. Okay, no problem.') });
    } else if (E.kind === 'fan') {
      o.push({ text: 'Sure, come here', fn: () => Dating.you('Sure. Come here.', () => { Dating.say('Oh my God, okay!'); T.done = 1.0; T.after = () => self.selfie(p); Dating.renderTalk(); }) });
      o.push({ text: 'Sign something instead', fn: end('How about an autograph?', pick(['Yes! Sign my arm! I\'m never washing it.', 'Oh my God, yes. Here, sign my phone case.']), () => Brain.note(p, 'greeted', 6), 20) });
      o.push({ text: 'Not today', fn: end('Not today, sorry.', 'Aw. Okay.') });
    } else if (E.kind === 'trouble') {
      const pr = this.pers(p);
      o.push({ text: 'No problem. My bad.', fn: () => Dating.you('No problem, man. My bad.', () => {
        if (Math.random() < 0.75 - pr.temper * 0.45) { Dating.say(pick(['Yeah. That\'s what I thought.', 'Whatever. Watch yourself.'])); T.done = 1.8; }
        else { Dating.say(pick(['Too late for that.', 'Nah. I don\'t like your face.'])); T.done = 1.1; T.after = () => self.fight(p, true); }
        Dating.renderTalk();
      }) });
      o.push({ text: 'Yeah, I do', fn: () => Dating.you('Yeah, I do. You.', () => { Dating.say(pick(['Let\'s go, then.', 'Big mistake.'])); T.done = 1.0; T.after = () => self.fight(p, true); Dating.renderTalk(); }) });
      o.push({ text: 'Walk away', fn: () => { T.done = 0.05; T.after = () => { if (Math.random() < 0.4) Game.later(1.2, () => { if (!p.removed && !p.dead && !p.rag) { Brain.bark(p, pick(['Hey! I\'m talking to you!', 'Don\'t walk away from me!']), 2, 'angry'); self.fight(p, true); } }); else Brain.bark(p, pick(['Yeah, keep walking.', 'That\'s right. Walk away.']), 2, 'angry'); }; Dating.renderTalk(); } });
      if (this.gun()) o.push({ text: 'Show them your gun', fn: () => Dating.you('You sure you want to do this?', () => { Dating.say(pick(['Whoa, whoa! Okay! I\'m gone!', 'Okay, okay. My mistake.'])); Brain.note(p, 'threatened'); T.done = 1.0; T.after = () => self.scram(p); Dating.renderTalk(); }) });
    } else if (E.kind === 'thanks') {
      const R = E.reward;
      o.push({ text: `Take the reward ($${R})`, fn: end('Well, if you insist.', 'Thank you. Really. You\'re a hero.', () => { Game.addCash(R); Audio.cash && Audio.cash(); HUD.toast(`+$${R}`); }, 10) });
      o.push({ text: 'Keep it. Glad I could help', fn: end('Keep it. I\'m just glad you got it back.', 'You\'re an angel. Thank you!', () => { Brain.note(p, 'helped', 2); self.stats.helped = (self.stats.helped || 0) + 1; }, 20) });
    }
    return o;
  },
  // ---------- a fan's selfie: side by side, the phone up, the flash ----------
  selfie(p) {
    const P = Player;
    if (p.removed || p.dead || P.state !== 'foot') return;
    const h = P.h, rx = Math.cos(h), rz = -Math.sin(h);
    p.x = P.x + rx * 0.62; p.z = P.z + rz * 0.62; p.h = p.wantH = h;
    p.state = 'film'; p.timer = 1e6; p.filmAt = { x: p.x + Math.sin(h) * 1.3 - rx * 0.6, z: p.z + Math.cos(h) * 1.3 - rz * 0.6 };
    if (p.mind) p.mind.managed = 'approach';
    const ok = Acts.start({
      name: 'Selfie', smooth: true,
      steps: [{ label: 'Say cheese', dur: 2.8, x: P.x, z: P.z, h, cam: h, pitch: 0.04, view: { dist: 2.6, ty: 1.5, side: 0.3 },
        prompt: () => null, noSkip: () => true,
        drive: (a, dt, A) => { a.wave = Math.min(1, A.t * 2.5); if (A.t > 1.6 && !A.flashed) { A.flashed = true; this.flash(); } return 0; },
        leave: () => { Player.anim.wave = 0; } }],
      done: () => this.posed(p, ['My friends won\'t believe this!', 'Thank you!! You\'re the best.', 'Oh my God, this is going everywhere.'], 6),
      cancel: () => this.posed(p, null, 0),
    });
    if (!ok) this.posed(p, null, 0);
  },
  // ---------- a tourist's photo: them together, you with their phone ----------
  photo(p) {
    const P = Player;
    if (p.removed || p.dead || P.state !== 'foot') return;
    // (their friends come and stand with them)
    const grp = [p].concat(Peds.list.filter(q => q !== p && q.state === 'film' && q.mind && q.mind.managed && !q.removed && d2(q.x, q.z, p.x, p.z) < 9 * 9).slice(0, 2));
    const h = Math.atan2(p.x - P.x, p.z - P.z), fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
    const cx = P.x + fx * 3.2, cz = P.z + fz * 3.2;
    grp.forEach((q, i) => { const off = (i - (grp.length - 1) / 2) * 0.62; q.x = cx + rx * off; q.z = cz + rz * off; q.state = 'stand'; q.standH = h + Math.PI; q.wantH = q.standH; q.timer = 1e6; q.filmAt = null; q.waveT = 2.4; if (q.mind) q.mind.managed = 'approach'; });
    const ok = Acts.start({
      name: 'A photo', smooth: true,
      steps: [{ label: 'Say cheese', dur: 2.6, x: P.x, z: P.z, h, cam: h + Math.PI - 0.5, pitch: 0.06, view: { dist: 2.4, ty: 1.55, side: 0.5 },
        prompt: () => null, noSkip: () => true,
        drive: (a, dt, A) => { a.film = Math.min(1, A.t * 3); if (A.t > 1.5 && !A.flashed) { A.flashed = true; this.flash(); } return 0; },
        leave: () => { Player.anim.film = 0; } }],
      done: () => { for (const q of grp) this.posed(q, q === p ? ['Thank you so much!', 'Perfect! Thank you!'] : null, 2.5); },
      cancel: () => { for (const q of grp) this.posed(q, null, 0); },
    });
    if (!ok) for (const q of grp) this.posed(q, null, 0);
  },
  posed(p, lines, op) {
    if (p.removed) return;
    p.filmAt = null; p.waveT = 0;
    if (lines) Brain.bark(p, pick(lines), 2.6, 'calm');
    if (op) Brain.note(p, 'greeted', op);
    if (p.mind && p.mind.managed === 'approach') { p.mind.managed = false; p.mind.next = Game.time + 1.5; }
    if (!p.dead && !p.rag) { p.state = 'idle'; p.timer = 1.5; }
    this.stats.photos = (this.stats.photos || 0) + 1;
  },
  // the camera's flash, and its click
  flash() {
    const f = $('camFlash');
    if (f) { f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
    if (Audio.ready && Audio.tone && Audio.ctx) { const t = Audio.ctx.currentTime; Audio.tone(t, 2400, 0.03, 0.05, 'square'); Audio.tone(t + 0.05, 1600, 0.04, 0.04, 'square'); }
  },
  // ============================================================
  // stop, thief: a bag snatched in front of you
  // ============================================================
  startThief() {
    const P = Player, cy = CameraRig.yaw + Math.PI;
    for (let k = 0; k < 14; k++) {
      const a = cy + rand(-0.7, 0.7), r = rand(18, 34), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
      const b = blockAt(x, z);
      if (!b) continue;
      const s = ringProject(b, x, z); ringPos(b, s, _rp);
      const vx = _rp.x, vz = _rp.z, vh = _rp.h;
      if (!pointFree(vx, vz, 0.5) || onRoad(vx, vz) || CityLife.hidden(vx, vz, 70) || Shops.at(vx, vz)) continue;
      const R = Math.random, fem = R() < 0.65, bagCol = pick(['#b8956a', '#141414', '#c46a8a', '#7a1a22', '#e8e0d0']);
      const v = Peds.spawnAt(vx, vz, { h: vh, look: { wealth: 1, fem, carry: null, phone: false, noPhone: true }, state: 'stand', tag: 'victim', noMind: true });
      // (the thief, a step away, already running with it)
      const tx = vx + Math.sin(vh) * 1.4, tz = vz + Math.cos(vh) * 1.4;
      const th = Peds.spawnAt(tx, tz, { h: vh, look: { fem: false, wealth: 0, hoodie: true, hat: R() < 0.6 ? 'beanie' : false, carry: 'bag', bagCol, phone: false, noPhone: true, age: 0.08 + R() * 0.2 }, state: 'flee', tag: 'thief', noMind: true });
      th.maxHp = th.hp = 34; th.tough = false; th.fairGame = true; th.timer = 1e6; th.flee.x = vx; th.flee.z = vz;
      v.standH = Math.atan2(tx - vx, tz - vz); v.timer = 1e6; v.fairGame = false;
      Brain.bark(v, pick(['Stop him! He took my bag!', 'Thief! Somebody stop him!', 'My bag! He\'s got my bag!']), 3, 'alarm');
      if (Brain.hear) Brain.hear('scream', vx, vz, { sev: 0.3 });
      Markers.add('thief', th.x, th.z, 0xff5a4f, 1.1, 2.6);
      this.thief = { th, v, ph: 'run', t: 0, reward: Math.round(rand(60, 220) / 5) * 5, fem };
      HUD.toast('Stop, thief! Someone just grabbed a bag: catch him');
      this.stats.thieves = (this.stats.thieves || 0) + 1;
      return true;
    }
    return false;
  },
  thiefTick(dt) {
    const E = this.thief;
    if (!E) return;
    E.t += dt;
    const th = E.th, v = E.v, P = Player;
    if (E.ph === 'run') {
      const down = th.removed || th.dead || th.rag || th.ko || th.state === 'fly' || th.state === 'down' || th.state === 'getup' || th.hp <= 0;
      if (down) { E.ph = 'down'; E.downT = E.t; Markers.remove('thief'); if (!th.removed) Markers.add('thief', th.x, th.z, 0xffb547, 0.9, 1.6); HUD.toast('Got him. Grab the bag'); }
      else {
        // away from you, flat out
        if (th.state === 'flee') { th.flee.x = P.x; th.flee.z = P.z; th.timer = 1e6; }
        Markers.move('thief', th.x, th.z);
        if (Math.random() < dt * 0.25) Brain.bark(th, pick(['Back off!', 'Get away from me!', 'You\'ll never catch me!']), 1.4, 'angry');
        if (E.t > 70 || d2(th.x, th.z, P.x, P.z) > 110 * 110) { HUD.toast('He got away'); if (!v.removed) Brain.bark(v, 'Forget it. It\'s gone.', 2.4, 'calm'); this.endThief(); return; }
      }
    }
    if (E.ph === 'down') {
      const gx = th.removed ? E.gx : th.x, gz = th.removed ? E.gz : th.z;
      E.gx = gx; E.gz = gz;
      if (d2(P.x, P.z, gx, gz) < 2.4 * 2.4 && P.state === 'foot') {
        E.ph = 'return';
        th.look.carry = null;
        Markers.remove('thief');
        if (!v.removed && !v.dead) Markers.add('victim', v.x, v.z, 0x7be093, 1.2, 2.4);
        HUD.toast(`You got the bag back. Take it to ${E.fem ? 'her' : 'him'}`);
        Audio.ui && Audio.ui();
      } else if (E.t - E.downT > 90) { this.endThief(); return; }
    }
    if (E.ph === 'return') {
      if (v.removed || v.dead || v.rag) { this.endThief(); return; }
      if (v.state === 'stand') v.standH = Math.atan2(P.x - v.x, P.z - v.z);
      if (d2(P.x, P.z, v.x, v.z) < 2.2 * 2.2 && P.state === 'foot' && !Dating.talk && !Acts.cur) {
        Markers.remove('victim');
        E.ph = 'thanks';
        if (!Dating.startTalk(v, { mode: 'meet', enc: { kind: 'thanks', reward: E.reward }, opener: pick(PEOPLE_MEET.thanks.open) })) { E.ph = 'return'; Markers.add('victim', v.x, v.z, 0x7be093, 1.2, 2.4); }
      }
      if (E.t > 240) this.endThief();
    }
    if (E.ph === 'thanks' && !(Dating.talk && Dating.talk.p === v)) this.endThief();
  },
  endThief() {
    const E = this.thief;
    if (!E) return;
    this.thief = null;
    Markers.remove('thief'); Markers.remove('victim');
    const { th, v } = E;
    // (back to the street: the victim on with their day, the thief off and away)
    if (!v.removed && !v.dead && !v.rag) { v.tag = null; if (v.state === 'stand' || v.state === 'idle') { v.timer = 0.5; v.state = 'idle'; } }
    if (!th.removed && !th.dead) { th.tag = null; th.fairGame = true; if (!th.rag && th.state !== 'fly') { th.state = 'flee'; th.timer = 8; th.flee.x = Player.x; th.flee.z = Player.z; } }
  },
  // ============================================================
  // E: a tip for the musician as you pass
  // ============================================================
  busker() {
    const P = Player;
    if (P.vehicle || P.state !== 'foot' || Acts.cur || Dating.talk) return null;
    for (const S of Buskers.spots || []) if (S.p && !S.p.removed && S.p.state === 'busk' && d2(S.x, S.z, P.x, P.z) < 2.8 * 2.8) return S;
    return null;
  },
  promptE(key) {
    if (this.thief && this.thief.ph === 'return') return null;
    const S = this.busker();
    return S ? `${key('E')} Tip the musician $5` : null;
  },
  interact() {
    const S = this.busker();
    if (!S || Vehicles.nearestEnterable(Player.x, Player.z, 2.2)) return false;
    if (!payOr(5)) return true;
    Save.d.stats.given = (Save.d.stats.given || 0) + 5;
    S.p.anim.nod = 1;
    Brain.bark(S.p, pick(PEOPLE_LINES.buskThanks), 2, 'calm');
    this.cheer(S.p);
    this.stats.tips = (this.stats.tips || 0) + 1;
    return true;
  },
  // ---------- the map, and the card under the money ----------
  blips() {
    const E = this.thief, b = [], P = Player;
    // (V59: the jewellers within a few blocks: a chain, a watch, earrings; or the cases)
    for (const s of this.jewellers()) if (d2(s.door.x, s.door.z, P.x, P.z) < 450 * 450) b.push({ x: s.out.x, z: s.out.z, glyph: '◆', color: '#e8c46a', small: true, name: 'Jewelry store', desc: `Chains, watches, earrings · ${Shops.open(s) ? 'open till 7 pm' : 'opens at 10 am'}` });
    // (and the pawn shops; with jewellery to fence, the heist shows every one of them already)
    if (!(typeof Heist !== 'undefined' && Heist.bag() > 0)) for (const s of this.pawns()) if (d2(s.door.x, s.door.z, P.x, P.z) < 450 * 450) b.push({ x: s.door.x, z: s.door.z, glyph: '$', color: '#e0c27a', small: true, name: 'Pawn shop', desc: `Fences jewellery, no questions asked · ${Shops.open(s) ? 'open till 7 pm' : 'opens at 9 am'}` });
    if (!E) return b;
    if (E.ph === 'run' && !E.th.removed) b.push({ x: E.th.x, z: E.th.z, glyph: '', color: '#ff5a4f', target: true, name: 'The thief', desc: 'Catch him and get the bag back' });
    if (E.ph === 'return' && !E.v.removed) b.push({ x: E.v.x, z: E.v.z, glyph: '', color: '#7be093', target: true, name: 'The bag\'s owner', desc: 'Give it back' });
    return b;
  },
  jewellers() { return this._jw || (this._jw = Shops.list.filter(s => s.kind === 'jewelry')); },
  pawns() { return this._pw || (this._pw = Shops.list.filter(s => s.name === 'PAWN SHOP')); },
  card() {
    const E = this.thief;
    if (!E) return null;
    const pr = E.fem ? 'her' : 'him';
    const o = E.ph === 'run' ? 'Catch the thief (punch him down)' : E.ph === 'down' ? 'Grab the bag off him' : `Give the bag back to ${pr}`;
    return { title: 'Stop, thief!', obj: o, cls: 'alert' };
  },
  reset() {
    if (this.thief) { const { th, v } = this.thief; this.thief = null; Markers.remove('thief'); Markers.remove('victim'); if (!th.removed) th.remove(); if (!v.removed) v.remove(); }
    if (this.enc && !this.enc.p.removed) this.release(this.enc.p);
    this.enc = null; this.hold = null; this.next = 0;
  },
};
