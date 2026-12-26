// ============================================================
// The barber's (V48). Every BARBER on the signs is a working barbershop: a barber at each chair cutting
// somebody's hair (clippers up the sides and back, scissors over a comb on top, a line-up, the beard), hair
// falling round the chair, the next customer waiting by the window, paying and going out again.
// You: walk in and press E at the till. A free chair and you're shown to it (or you wait your turn); the cape goes
// on, and in the mirror you choose: the cut, the sides (a taper, a low, mid or high fade, down to the skin or not),
// the beard, a colour or colour on the ends, a line-up, a hard part, a hot-towel shave. Whatever you move to you see
// on yourself before a hair is cut. Then the barber does it while you watch from the chair: the fade climbs as the
// clippers go up, the old hair goes a snip at a time, the beard changes, lather and the razor, the rinse at the
// basin for a colour; a look at the back in the hand mirror; the cape comes off and you pay (and tip). E skips to
// the end. The cut is yours from then on, through any change of clothes, and kept in the save.
// ============================================================
// the cuts: name, length (0 shaved .. 4 long), price, minutes in the chair
const CUTS_M = {
  short: ['Short back and sides', 2, 30, 30], crop: ['Textured crop', 2, 35, 35], quiff: ['Quiff', 2, 35, 40], slick: ['Slicked back', 2, 35, 35],
  sidepart: ['Side part', 2, 35, 35], medium: ['Longer on top', 2, 30, 30], buzz: ['Buzz cut', 1, 20, 15], waves: ['360 waves', 1, 35, 35],
  curly: ['Curls on top', 2, 35, 35], afro: ['Afro, shaped up', 3, 40, 40], cornrows: ['Cornrows', 1, 70, 90], locs: ['Locs', 4, 150, 180],
  manbun: ['Man bun', 3, 30, 25], long: ['Long, to the shoulders', 4, 30, 30], bald: ['Shave it all off', 0, 25, 20],
};
const CUTS_F = {
  long: ['Long and straight', 4, 55, 45], wavy: ['Long waves', 4, 60, 60], bangs: ['Long with a fringe', 4, 60, 50], lob: ['Long bob', 3, 55, 45],
  bob: ['Bob', 3, 55, 45], pixie: ['Pixie cut', 2, 45, 40], buzz: ['Buzz cut', 1, 25, 15], ponytail: ['Ponytail', 4, 35, 20], bun: ['Bun', 4, 35, 20],
  curly: ['Curls', 3, 60, 60], afro: ['Afro', 3, 55, 50], puff: ['Afro puff', 3, 40, 30], braids: ['Box braids', 4, 220, 300], locs: ['Locs', 4, 180, 200], cornrows: ['Cornrows', 1, 70, 90],
};
const BRAIDED = new Set(['braids', 'locs', 'cornrows']);
const FADES = [['No fade (scissors)', 0, 0], ['Taper', 1, 0], ['Low fade', 2, 5], ['Mid fade', 3, 5], ['High fade', 4, 5]];
const BEARDS = [['clean', 'Clean shave', 0.04, 15], ['stubble', 'Stubble', 0.3, 10], ['short', 'Short and boxed', 0.85, 15], ['full', 'Full beard', 1.0, 15], ['goatee', 'Goatee', 0.9, 15], ['moustache', 'Moustache', 0.9, 10], ['chinstrap', 'Chin strap', 0.85, 15]];
const DYES = [
  ['Jet black', '#0e0c0b', 60], ['Black', '#1b1612', 60], ['Dark brown', '#2e2018', 60], ['Chestnut', '#4a3020', 60], ['Light brown', '#6b4a2c', 60], ['Auburn', '#6a2e1a', 70],
  ['Copper', '#a8502a', 80], ['Dark blonde', '#8a6a3a', 80], ['Golden blonde', '#c9a35a', 95], ['Platinum', '#e6dcc4', 120], ['Silver', '#b8b8b4', 120], ['Ash grey', '#8f8a84', 90],
  ['Red', '#9a1a22', 90], ['Pink', '#d86a9a', 110], ['Purple', '#5a2a7a', 110], ['Blue', '#1f4a9a', 110], ['Teal', '#1a7a7a', 110], ['Green', '#2a6a3a', 110],
];
const BARB_LINES = {
  hello: ['Hey, come on in.', 'What\'s up, man.', 'Be right with you.', 'Welcome in!'],
  sit: ['Come on over, take a seat.', 'You\'re up. Have a seat.', 'Right this way.'],
  wait: ['Have a seat, I\'ll be right with you.', 'Give me ten minutes, take a seat.'],
  ask: ['So what are we doing today?', 'What are we thinking?', 'Same as last time?'],
  tilt: ['Chin down for me.', 'Tilt your head a little.', 'Hold still for me.', 'Turn your head this way.'],
  look: ['Take a look. How\'s that?', 'There you go. Check the back.', 'What do you think?'],
  done: ['You\'re all set.', 'Looking sharp.', 'Fresh. Have a good one.', 'See you in two weeks.'],
  chat: ['You catch the game last night?', 'Busy day today.', 'Traffic was crazy this morning.', 'This heat, man.', 'You want the usual?'],
  cust: ['Just a little off the top.', 'Low fade, please.', 'Clean it up for me.', 'Same as always.'],
};
// a step of the work: where the barber stands (round the head), what's in each hand, and what the hands do
// side: L/R the sitter's left or right, B behind, F in front to the left; stroke: how the tool moves
const BWORK = {
  idle: { side: 'B', tool: null, left: null, stroke: 'rest' },
  cape: { side: 'B', tool: null, left: null, stroke: 'cape' },
  spray: { side: 'L', tool: 'spray', left: 'head', stroke: 'spray' },
  clipL: { side: 'L', tool: 'clippers', left: 'head', stroke: 'clipL' },
  clipB: { side: 'B', tool: 'clippers', left: 'head', stroke: 'clipB' },
  clipR: { side: 'R', tool: 'clippers', left: 'head', stroke: 'clipR' },
  scissL: { side: 'L', tool: 'scissors', left: 'comb', stroke: 'scissL' },
  scissR: { side: 'R', tool: 'scissors', left: 'comb', stroke: 'scissR' },
  top: { side: 'F', tool: 'scissors', left: 'comb', stroke: 'top' },
  braid: { side: 'B', tool: null, left: 'braid', stroke: 'braid' },
  lineup: { side: 'F', tool: 'trimmer', left: 'head', stroke: 'lineup' },
  design: { side: 'L', tool: 'trimmer', left: 'head', stroke: 'design' },
  beard: { side: 'R', tool: 'trimmer', left: 'head', stroke: 'beard' },
  lather: { side: 'R', tool: 'brushColour', left: 'head', stroke: 'lather' },
  razor: { side: 'R', tool: 'razor', left: 'head', stroke: 'razor' },
  towel: { side: 'F', tool: null, left: 'towel', stroke: 'towel' },
  colour: { side: 'F', tool: 'brushColour', left: 'head', stroke: 'colour' },
  rinse: { side: 'B', tool: null, left: 'rinse', stroke: 'rinse' },
  dry: { side: 'R', tool: 'dryer', left: 'head', stroke: 'dry' },
  dust: { side: 'B', tool: 'brush', left: null, stroke: 'dust' },
  mirror: { side: 'B', tool: 'handMirror', left: null, stroke: 'mirror' },
  capeoff: { side: 'B', tool: null, left: null, stroke: 'capeoff' },
  sweep: { side: 'B', tool: null, left: null, stroke: 'sweep' },
};
// points on a head in the head's own frame (the neck at the origin; x to the sitter's left, y up, z forward)
const HP = { c: [0, 0.11, 0.015], top: [0, 0.215, 0.0], L: [0.086, 0.1, -0.005], R: [-0.086, 0.1, -0.005], back: [0, 0.1, -0.095], nape: [0, 0.03, -0.085],
  brow: [0, 0.185, 0.085], jawL: [0.058, 0.02, 0.05], jawR: [-0.058, 0.02, 0.05], chin: [0, -0.005, 0.1], lip: [0, 0.045, 0.1] };
const _bhv = new THREE.Vector3(), _bhv2 = new THREE.Vector3(), _bhm = new THREE.Matrix4(), _bhq = new THREE.Quaternion();

const Barber = {
  session: null, ui: null,
  // ---------- each shop's chairs ----------
  shopOf(rec) {
    if (rec.bs) return rec.bs;
    const L = rec.fit.barber, s = rec.shop;
    const W = (x, z) => rec.toW(x, z);
    const bs = rec.bs = {
      rec, name: L.name,
      chairs: L.chairs.map((c, k) => { const [x, z] = W(c.x, c.z); return { k, c, x, z, h: c.h + rec.th, cust: null, barber: null, job: null, clip: 0, clipCol: '#1a1612', next: null }; }),
      waits: L.waits.map(w => { const [x, z] = W(w.x, w.z); return { x, z, h: w.h + rec.th, p: null }; }),
      till: (() => { const [x, z] = W(L.till.x, L.till.z); return { x, z }; })(),
      wash: L.wash ? (() => { const [x, z] = W(L.wash.x, L.wash.z); return { x, z, h: L.wash.h + rec.th }; })() : null,
      inDoor: (() => { const [x, z] = W(L.door.x, L.door.z); return { x, z }; })(),
      out: { x: s.out.x, z: s.out.z }, door: { x: s.door.x, z: s.door.z },
      arriveT: 6 + Math.random() * 14,
    };
    return bs;
  },
  // the room's fit runs these (04i_interiors.js): customers in the chairs and the barbers at work
  populate(rec, spawn, busy) {
    const bs = this.shopOf(rec), wl = rec.shop.wealth;
    for (const ch of bs.chairs) {
      ch.clip = Math.random() * 0.5;
      if (Math.random() > 0.25 + 0.7 * busy) continue;
      const L = this.customerLook(wl);
      const p = spawn(ch.c.x, ch.c.z, ch.c.h, L, 'sit');
      this.seat(p, ch);
      ch.cust = p; p.barbCust = { ch, ph: 'chair' };
      this.capeOn(p);
      ch.job = this.npcJob(ch, Math.random() * 0.8);
    }
  },
  depopulate(rec) { const bs = rec.bs; if (!bs) return; for (const ch of bs.chairs) { this.capeOff(ch.cust); this.dropTools(ch.barber); ch.cust = ch.barber = ch.job = null; } for (const w of bs.waits) w.p = null; },
  release(rec) { this.depopulate(rec); if (this.session && this.session.rec === rec) this.abort(); },
  customerLook(wl) {
    // (mostly men at a barber's; now and then a woman, a kid with a parent's money)
    return { wealth: wl, fem: Math.random() < 0.12, phone: false, carry: null, backpack: false, hat: false, jacket: false };
  },
  // a sitter in a barber's chair: the chair's pose, up at its height
  seat(p, ch) {
    p.state = 'sit'; p.bench = { s: { alive: true, sitters: 1 }, x: ch.x, z: ch.z, h: ch.h }; p.anim.benchW = 1;
    p.anim.seatPose = POSES.barberChair; p.sitY = IN_F + BARB.sitY; p.timer = 1e9;
    p.x = ch.x; p.z = ch.z; p.h = p.wantH = ch.h;
    // (no phone calls under the cape; the barber works close)
    p.look.phone = false; p.phoneMode = 'none'; p.calling = false; p.noSep = true;
  },
  // the work on a customer: a run of steps, (frac: how far in they already are)
  npcJob(ch, frac = 0) {
    const steps = ['cape', 'spray', 'clipL', 'clipB', 'clipR', 'top', 'lineup', Math.random() < 0.5 ? 'beard' : 'dry', 'dust', 'mirror', 'capeoff'];
    const durs = { cape: 3, spray: 4, clipL: 14, clipB: 12, clipR: 14, top: 16, lineup: 8, beard: 10, dry: 8, dust: 4, mirror: 4, capeoff: 3 };
    const job = { steps, durs, i: 0, t: 0, npc: true };
    let skip = frac * steps.reduce((a, s) => a + durs[s], 0);
    while (skip > 0 && job.i < steps.length - 1) { const d = durs[steps[job.i]]; if (skip < d) { job.t = skip; break; } skip -= d; job.i++; }
    return job;
  },
  // ---------- the days after a cut: the line-up softens, a clean shave grows back to stubble ----------
  grow() {
    const day = Save.d.day || 0;
    if (this.lastDay === day) return;
    this.lastDay = day;
    const H = Save.d.home, st = H && H.style, c = H && H.lastCut;
    if (!st || !c || this.session) return;
    const days = day - (c.day || 0);
    if (days < 1) return;
    const patch = {};
    if (st.lineup > 0.3) patch.lineup = Math.max(0.3, Math.min(st.lineup, 0.95 - 0.07 * days));
    if (st.beardStyle === 'clean' && days >= 2) { patch.beardStyle = 'stubble'; patch.beardAmt = Math.min(0.35, 0.12 + 0.06 * days); }
    if (!Object.keys(patch).some(k => patch[k] !== st[k])) return;
    Object.assign(st, patch);
    if (Player.look && Player.slot >= 0) { Object.assign(Player.look, patch); Humans.paint(Player.slot, Player.look); }
  },
  // ---------- every frame: each shop near enough to be built ----------
  update(dt) {
    this.grow();
    BarberMirror.update();
    // (the pole turns; it's lit after dark)
    if (BarberArt.mats) { const pm = BarberArt.mats.pole, m = pm.map; m.offset.y = (m.offset.y - dt * 0.35) % 1; pm.emissiveIntensity = 0.12 + 0.75 * (Time.night || 0); }
    for (const [, rec] of Interiors.built) if (rec.fit.barber && rec.populated) this.shopTick(rec, dt);
    if (this.session) this.sessionTick(dt);
    this.capes(dt);
    this.sounds(dt);
    this.particles(dt);
  },
  shopTick(rec, dt) {
    const bs = this.shopOf(rec);
    // the barbers: one to a chair, at work through Barber.crew
    for (const ch of bs.chairs) {
      if (ch.barber && (ch.barber.removed || ch.barber.dead || ch.barber.state !== 'ems')) { this.dropTools(ch.barber); ch.barber = null; }
      if (!ch.barber) {
        const p = rec.peds.find(q => q.staff === 'barber' && !q.removed && !q.dead && !bs.chairs.some(c => c.barber === q) && q.state !== 'flee');
        if (p) { ch.barber = p; p.state = 'ems'; p.job = { barber: true, ch, bs, ph: 'idle', t: 0 }; p.tag = 'shop'; p.noSep = true; }
      }
      if (ch.cust && (ch.cust.removed || ch.cust.dead || (ch.cust.state !== 'sit' && ch.cust.state !== 'ems'))) { this.capeOff(ch.cust); ch.cust = null; ch.job = null; }
      // an NPC's cut: the steps go by (a little faster while you wait your turn)
      const J = ch.job;
      if (J && J.npc && ch.cust && ch.barber) {
        J.t += dt * (this.session && this.session.waiting && this.session.waitFor === ch ? 8 : 1);
        const st = J.steps[J.i];
        if (J.t >= J.durs[st]) {
          J.t = 0; J.i++;
          if (st === 'clipR') this.npcCutTo(ch.cust, 'fade');
          if (st === 'top') this.npcCutTo(ch.cust, 'top');
          if (st === 'capeoff') this.capeOff(ch.cust);
          if (J.i >= J.steps.length) { this.npcDone(ch); continue; }
        }
        const now = J.steps[J.i];
        if (now === 'clipL' || now === 'clipB' || now === 'clipR' || now === 'top') { ch.clip = Math.min(0.9, ch.clip + dt * 0.006); ch.clipCol = ch.cust.look.hair; }
        if (now === 'cape' && J.t > 1.2 && !ch.cust.cape) this.capeOn(ch.cust);
        if (Math.random() < dt * 0.04 && d2(ch.x, ch.z, Player.x, Player.z) < 64) Brain.bark(Math.random() < 0.6 ? ch.barber : ch.cust, pick(Math.random() < 0.6 ? BARB_LINES.chat : BARB_LINES.cust), 2.6);
      }
      // the chair's free: the next one waiting gets up and comes over
      if (!ch.cust && ch.barber && !(this.session && this.session.ch === ch) && !(this.session && this.session.waiting && this.session.waitFor === ch && this.session.next)) {
        const w = this.nextWaiting(rec);
        if (w) this.callOver(ch, w);
      }
      // the clippings round the chair, in the colour of the last cut
      const m = rec.fit.clips && rec.fit.clips[ch.k];
      if (m) { m.material.opacity = ch.clip; m.material.color.set(ch.clipCol); m.visible = ch.clip > 0.01; }
    }
    // somebody new walks in now and then: to a free chair, or to wait
    bs.arriveT -= dt;
    if (bs.arriveT <= 0) {
      bs.arriveT = 25 + Math.random() * 50 / Math.max(0.2, shopBusyness('salon', Time.hour));
      const freeWait = bs.waits.find(w => !this.waitTaken(rec, w));
      if (freeWait && Shops.open(rec.shop) && Peds.list.length < 150) this.arrive(rec, freeWait);
    }
  },
  waitTaken(rec, w) { return rec.peds.some(p => !p.removed && ((p.state === 'sit' && p.bench && Math.hypot(p.bench.x - w.x, p.bench.z - w.z) < 0.3) || (p.job && p.job.wait === w))) || (this.session && this.session.seatW === w); },
  // those sitting by the window, the longest there first
  nextWaiting(rec) {
    const bs = rec.bs;
    let best = null;
    for (const p of rec.peds) {
      if (p.removed || p.dead || p.state !== 'sit' || !p.bench || p.staff || p.barbCust) continue;
      if (!bs.waits.some(w => Math.hypot(p.bench.x - w.x, p.bench.z - w.z) < 0.3)) continue;
      if (!best || (p.waitSince || 0) < (best.waitSince || 0)) best = p;
    }
    return best;
  },
  callOver(ch, p) {
    if (ch.barber) Brain.bark(ch.barber, pick(BARB_LINES.sit), 2.2);
    p.state = 'ems'; p.bench = null; p.anim.benchW = 0;
    p.job = { barber: true, cust: true, ch, bs: ch.barber.job.bs, ph: 'toChair', t: 0 };
    ch.cust = p; p.barbCust = { ch, ph: 'walk' };
    ch.job = null;
  },
  // a customer coming in off the street, to a seat by the window
  arrive(rec, w) {
    const bs = rec.bs, L = this.customerLook(rec.shop.wealth);
    const p = Peds.spawnAt(bs.out.x, bs.out.z, { h: rec.shop.face, look: L, state: 'ems', tag: 'shop' });
    if (!p) return;
    p.shop = rec.shop; p.curious = true;
    p.job = { barber: true, arrive: true, bs, wait: w, ph: 'in', t: 0 };
    rec.peds.push(p);
  },
  // an NPC's cut done: they get up, pay at the till and go
  npcDone(ch) {
    const p = ch.cust;
    ch.job = null; ch.cust = null;
    if (!p || p.removed) return;
    this.capeOff(p);
    p.anim.seatPose = null; p.anim.tilt = null; p.noSep = false;
    p.state = 'ems'; p.bench = null; p.sitY = undefined;
    p.job = { barber: true, leave: true, bs: ch.barber ? ch.barber.job.bs : null, ph: 'till', t: 0, ch };
    p.barbCust = null;
    if (ch.barber) { ch.barber.job.ph = 'idle'; ch.barber.job.t = 0; Brain.bark(ch.barber, pick(BARB_LINES.done), 2.2); }
  },
  // the NPC's new cut, as it goes: the sides (a fade comes in), then the top (tidied)
  npcCutTo(p, part) {
    if (!p || p.removed || p.slot < 0) return;
    const L = p.look;
    if (part === 'fade' && !L.fem && FADE_OK.has(hairStyleOf(L)) && Math.random() < 0.75) { L.fade = L.fade || (2 + Math.floor(Math.random() * 3)); L.fadeSkin = L.fadeSkin || Math.random() < 0.4; L.lineup = 1; }
    if (part === 'top') L.lineup = 1;
    Humans.paint(p.slot, L);
  },
  // ---------- the people: barbers and customers (from Emergency.ai, state 'ems') ----------
  crew(p, J, dt) {
    J.t += dt;
    if (J.arrive) return this.crewArrive(p, J, dt);
    if (J.leave) return this.crewLeave(p, J, dt);
    if (J.cust) return this.crewCust(p, J, dt);
    this.crewBarber(p, J, dt);
  },
  crewArrive(p, J, dt) {
    const bs = J.bs, w = J.wait;
    if (J.ph === 'in') { if (Emergency.walkTo(p, bs.inDoor.x, bs.inDoor.z, 1.3, dt)) { J.ph = 'seat'; const b = bs.chairs.find(c => c.barber); if (b && Math.random() < 0.7) Brain.bark(b.barber, pick(BARB_LINES.hello), 2); } return; }
    if (J.ph === 'seat') {
      const hx = w.x - Math.sin(w.h) * 0.06, hz = w.z - Math.cos(w.h) * 0.06;
      if (Emergency.walkTo(p, hx, hz, 1.1, dt)) {
        p.job = null; p.state = 'sit'; p.bench = { s: { alive: true, sitters: 1 }, x: hx, z: hz, h: w.h }; p.anim.benchW = 1; p.timer = 1e9; p.waitSince = Game.time || 0;
      }
    }
  },
  crewLeave(p, J, dt) {
    const bs = J.bs;
    if (!bs) { p.state = 'idle'; p.timer = 1; p.job = null; return; }
    if (J.ph === 'till') { if (Emergency.walkTo(p, bs.till.x, bs.till.z, 1.1, dt)) { J.ph = 'pay'; J.t = 0; p.wantH = Math.atan2(bs.till.x - p.x, bs.till.z - p.z) + 0.6; } return; }
    if (J.ph === 'pay') { p.anim.gest = 0.5; if (J.t > 2.5) { p.anim.gest = 0; J.ph = 'door'; if (Math.random() < 0.6) Brain.bark(p, pick(['Thanks, man.', 'See you next time.', 'Appreciate it.']), 2); } return; }
    if (J.ph === 'door') { if (Emergency.walkTo(p, bs.inDoor.x, bs.inDoor.z, 1.3, dt)) J.ph = 'out'; return; }
    if (J.ph === 'out') {
      if (Emergency.walkTo(p, bs.out.x, bs.out.z, 1.3, dt)) {
        // out on the street: an ordinary passer-by again
        const rec = bs.rec, i = rec.peds.indexOf(p);
        if (i >= 0) rec.peds.splice(i, 1);
        p.job = null; p.tag = null; p.shop = null; p.state = 'walk';
        p.attachToRing();
      }
    }
  },
  crewCust(p, J, dt) {
    const ch = J.ch;
    if (J.ph === 'toChair') {
      // (round the back of the chair to its side, then in)
      const sx = ch.x - Math.sin(ch.h) * 0.25 + Math.cos(ch.h) * 0.55, sz = ch.z - Math.cos(ch.h) * 0.25 - Math.sin(ch.h) * 0.55;
      if (Emergency.walkTo(p, sx, sz, 1.1, dt)) { this.seat(p, ch); p.barbCust = { ch, ph: 'chair' }; p.job = null; ch.job = this.npcJob(ch, 0); }
    }
  },
  // the barber: by the chair, at work on whoever's in it
  crewBarber(p, J, dt) {
    const ch = J.ch, S = this.session;
    const mine = S && S.ch === ch;
    const job = ch.job;
    let step = 'idle';
    if (mine) step = S.work || 'idle';
    else if (job && ch.cust && ch.cust.barbCust && ch.cust.barbCust.ph === 'chair') step = job.steps[job.i];
    else if (ch.clip > 0.35 && !ch.cust) step = 'sweep';
    if (step !== J.ph) { J.ph = step; J.t = 0; J.stepT = 0; this.holdTools(p, BWORK[step] || BWORK.idle); }
    J.stepT = (J.stepT || 0) + dt;
    const W = BWORK[step] || BWORK.idle;
    const who = mine ? Player : ch.cust;
    // where to stand: round the sitter's head on the step's side (or by the chair, or sweeping round it)
    const hd = this.headPt(who, ch, HP.c);
    const fx = Math.sin(ch.h), fz = Math.cos(ch.h), lx = Math.cos(ch.h), lz = -Math.sin(ch.h);
    let tx, tz;
    if (step === 'idle') { tx = ch.x - fx * 0.55 + lx * 0.6; tz = ch.z - fz * 0.55 + lz * 0.6; }
    else if (step === 'sweep') { const a = J.stepT * 0.5; tx = ch.x - fx * 0.35 + Math.cos(a) * 0.65; tz = ch.z - fz * 0.35 + Math.sin(a) * 0.65; if (J.stepT > 9) { ch.clip = 0; } else ch.clip = Math.max(0, ch.clip - dt * 0.05); }
    else if (step === 'rinse' && mine && S.atWash) { const w = S.bs.wash; tx = w.x - Math.sin(w.h) * 0.85 + Math.cos(w.h) * 0.45; tz = w.z - Math.cos(w.h) * 0.85 - Math.sin(w.h) * 0.45; }
    else {
      const sd = W.side, off = sd === 'L' ? [lx * 0.46 - fx * 0.06, lz * 0.46 - fz * 0.06] : sd === 'R' ? [-lx * 0.46 - fx * 0.06, -lz * 0.46 - fz * 0.06] : sd === 'F' ? [fx * 0.4 + lx * 0.3, fz * 0.4 + lz * 0.3] : [-fx * 0.5 + lx * 0.12, -fz * 0.5 + lz * 0.12];
      tx = hd.x + off[0]; tz = hd.z + off[1];
    }
    const there = Emergency.walkTo(p, tx, tz, 0.9, dt);
    // facing the head while working (or round the chair while sweeping)
    if (there || step !== 'idle') p.wantH = step === 'sweep' ? Math.atan2(ch.x - p.x, ch.z - p.z) + 1.2 : step === 'idle' ? ch.h + 2.4 : Math.atan2(hd.x - p.x, hd.z - p.z);
    p.anim.gest = step === 'idle' ? 0.15 : 0;
    // the hands at the head
    p.ikHook = step === 'idle' && !(ch.cust || mine) ? null : (rig) => this.workIK(p, rig, J, ch, who, W);
    if (step === 'sweep') p.ikHook = (rig) => this.sweepIK(p, rig, J);
  },
  // a point on the sitter's head (in the head's frame), in the world
  headPt(who, ch, loc, out = _bhv) {
    const rig = who && who.rig;
    if (!rig || !rig.w) return out.set(ch.x, IN_F + 1.25, ch.z);
    return out.set(loc[0], loc[1], loc[2]).applyMatrix4(rig.w[2]);
  },
  // ---------- the barber's hands ----------
  workIK(p, rig, J, ch, who, W) {
    if (!who || !who.rig) return;
    const t = J.stepT || 0, h = p.h, s = Math.sin(h), c = Math.cos(h);
    const poleR = [-c, -0.8, s], poleL = [c, -0.8, -s];
    const HW = (loc) => this.headPt(who, ch, loc, new THREE.Vector3());
    let R = null, Lt = null;
    const st = W.stroke;
    // a stroke up the side, flicked out at the top; across the step it works from the front of the head to the back
    const cyc = (per) => (t % per) / per;
    if (st === 'clipL' || st === 'clipR') {
      const sx = st === 'clipL' ? 1 : -1, u = cyc(0.85), sweep = Math.sin(t * 0.35) * 0.05;
      const up = u < 0.65 ? u / 0.65 : 1 - (u - 0.65) / 0.35;
      R = HW([sx * (0.092 + (u > 0.65 ? 0.025 : 0)), 0.02 + up * 0.11, sweep - 0.01]);
      Lt = HW([-sx * 0.03, 0.22, -0.01]);
    } else if (st === 'clipB') {
      const u = cyc(0.8), up = u < 0.65 ? u / 0.65 : 1 - (u - 0.65) / 0.35;
      R = HW([Math.sin(t * 0.4) * 0.055, -0.01 + up * 0.12, -0.1 - (u > 0.65 ? 0.025 : 0)]);
      Lt = HW([0, 0.22, 0.03]);
    } else if (st === 'scissL' || st === 'scissR') {
      const sx = st === 'scissL' ? 1 : -1, u = Math.sin(t * 9) * 0.006;
      R = HW([sx * 0.11, 0.1 + Math.sin(t * 0.7) * 0.03, -0.01 + u]); Lt = HW([sx * 0.1, 0.08 + Math.sin(t * 0.7) * 0.03, 0.03]);
    } else if (st === 'top') {
      const z = Math.sin(t * 0.45) * 0.07, snip = Math.sin(t * 10) * 0.005;
      Lt = HW([0.015, 0.24, z]); R = HW([-0.01, 0.27 + snip, z + 0.01]);
    } else if (st === 'lineup') {
      const u = Math.sin(t * 0.9);
      R = HW([u * 0.06, 0.185 - Math.abs(u) * 0.03, 0.095 - Math.abs(u) * 0.02]); Lt = HW([0, 0.24, -0.04]);
    } else if (st === 'design') {
      const u = cyc(2.2);
      R = HW([0.05, 0.19, 0.06 - u * 0.12]); Lt = HW([-0.04, 0.22, 0]);
    } else if (st === 'beard') {
      const u = Math.sin(t * 0.6);
      R = HW([u * 0.07, 0.015 + (1 - Math.abs(u)) * -0.02, 0.06 + (1 - Math.abs(u)) * 0.04]); Lt = HW([0, 0.23, -0.02]);
    } else if (st === 'razor') {
      const u = cyc(1.4), side = Math.floor(t / 1.4) % 2 ? 1 : -1;
      R = HW([side * 0.055, 0.04 - u * 0.06, 0.06 + u * 0.02]); Lt = HW([side * 0.06, 0.1, 0.06]);
    } else if (st === 'lather' || st === 'colour') {
      const u = Math.sin(t * 2.2);
      R = st === 'colour' ? HW([u * 0.05, 0.235, Math.sin(t * 0.6) * 0.06]) : HW([u * 0.06, 0.03, 0.07]); Lt = HW([0, 0.22, -0.03]);
    } else if (st === 'towel') {
      R = HW([-0.06, 0.08, 0.09]); Lt = HW([0.06, 0.08, 0.09]);
    } else if (st === 'spray') {
      R = HW([0.24, 0.24, 0.08]); Lt = HW([-0.02, 0.22, 0]);
      if (Math.random() < 0.35) this.puff(R, HW(HP.top), '#d8e8f2', 3);
    } else if (st === 'dry') {
      R = HW([-0.18 + Math.sin(t * 1.3) * 0.04, 0.24, Math.sin(t * 0.9) * 0.08]); Lt = HW([0.02, 0.23, -0.02]);
    } else if (st === 'dust') {
      const u = Math.sin(t * 3);
      R = HW([u * 0.07, 0.0, -0.07]);
    } else if (st === 'mirror') {
      // (the hand mirror up behind the head, to one side, so it shows in the big one)
      R = HW([0.2, 0.14, -0.2]); Lt = HW([-0.16, 0.0, -0.22]);
    } else if (st === 'rinse') {
      R = HW([0.04 + Math.sin(t * 3) * 0.03, 0.2, Math.sin(t * 2) * 0.05]); Lt = HW([-0.04, 0.2, Math.cos(t * 2) * 0.05]);
      if (Math.random() < 0.5) this.puff(R, HW(HP.top), '#cfe6f5', 2);
    } else if (st === 'braid') {
      const u = t * 4;
      R = HW([0.03 + Math.sin(u) * 0.02, 0.18, -0.06 + Math.cos(u) * 0.015]); Lt = HW([-0.03 + Math.cos(u) * 0.02, 0.18, -0.06 + Math.sin(u) * 0.015]);
    } else if (st === 'cape' || st === 'capeoff') {
      const u = clamp(t / 1.6, 0, 1), y = st === 'cape' ? 0.0 - 0.1 * (1 - u) : -0.1 * u;
      R = HW([-0.12, y, 0.02]); Lt = HW([0.12, y, 0.02]);
    }
    const tip = R ? R.clone() : null;
    if (R) {
      // (the hand behind the tool's working end: the tool's length back toward the shoulder)
      const tl = { clippers: 0.19, trimmer: 0.17, scissors: 0.13, comb: 0.1, razor: 0.17, spray: 0.06, dryer: 0.16, brush: 0.15, brushColour: 0.17, handMirror: 0.18 }[W.tool] || 0.04;
      const sh = rig.jp(J_SHR, _bhv2);
      const d = new THREE.Vector3().subVectors(R, sh), L = d.length();
      if (L > 1e-3) R.addScaledVector(d, -Math.min(tl, L * 0.4) / L);
      rig.armIK(1, R.x, R.y, R.z, poleR[0], poleR[1], poleR[2]);
    }
    if (Lt) {
      const tl = W.left === 'comb' ? 0.08 : 0.05;
      const sh = rig.jp(J_SHL, _bhv2);
      const d = new THREE.Vector3().subVectors(Lt, sh), L = d.length();
      if (L > 1e-3) Lt.addScaledVector(d, -Math.min(tl, L * 0.4) / L);
      rig.armIK(0, Lt.x, Lt.y, Lt.z, poleL[0], poleL[1], poleL[2]);
    }
    rig.updatePoints();
    this.placeTools(p, rig);
    // hair falling while the clippers and scissors work; the sitter's head tilted away from the side being done
    const cutting = st === 'clipL' || st === 'clipR' || st === 'clipB' || st === 'top' || st === 'scissL' || st === 'scissR' || st === 'lineup' || st === 'beard';
    if (cutting && tip && Math.random() < 0.6) this.fall(tip, who.look ? (st === 'beard' ? (who.look.beardCol || who.look.hair) : who.look.hair) : '#1a1612', 1);
    const tl = who.anim;
    if (tl) {
      const want = st === 'clipL' || st === 'scissL' ? [0.05, -0.12, -0.2] : st === 'clipR' || st === 'scissR' ? [0.05, 0.12, 0.2] : st === 'clipB' || st === 'dust' ? [0.38, 0, 0] : st === 'beard' || st === 'razor' || st === 'lather' ? [-0.28, 0, 0] : st === 'top' || st === 'colour' ? [0.18, 0, 0] : [0, 0, 0];
      const k = 1 - Math.exp(-dt60(3));
      if (!tl.tilt) tl.tilt = [0, 0, 0];
      for (let i = 0; i < 3; i++) tl.tilt[i] += (want[i] - tl.tilt[i]) * k;
    }
  },
  sweepIK(p, rig, J) {
    // the broom held low across the body, pushed in short strokes
    const s = Math.sin(p.h), c = Math.cos(p.h), u = Math.sin(J.stepT * 3.2) * 0.12;
    rig.armIK(1, p.x + s * (0.3 + u) - c * 0.12, p.y + 0.62, p.z + c * (0.3 + u) + s * 0.12, -c, -0.8, s);
    rig.armIK(0, p.x + s * (0.22 + u) + c * 0.05, p.y + 1.0, p.z + c * (0.22 + u) - s * 0.05, c, -0.8, -s);
    rig.updatePoints();
    this.placeTools(p, rig);
  },
  // ---------- the tools in a barber's hands ----------
  holdTools(p, W) {
    if (!p.tools) p.tools = {};
    for (const [k, m] of Object.entries(p.tools)) if (m.parent) m.parent.remove(m);
    const want = [W.tool && ['R', W.tool], W.left === 'comb' && ['L', 'comb'], W.stroke === 'sweep' && ['B', 'broom']].filter(Boolean);
    p.toolList = [];
    for (const [hand, name] of want) {
      if (name === 'broom') { if (!p.tools.broom) p.tools.broom = this.broomMesh(); scene.add(p.tools.broom); p.toolList.push(['B', p.tools.broom]); continue; }
      const key = hand + name;
      if (!p.tools[key]) p.tools[key] = BarberArt.makeTool(name);
      scene.add(p.tools[key]); p.toolList.push([hand, p.tools[key]]);
    }
  },
  dropTools(p) { if (!p || !p.tools) return; for (const m of Object.values(p.tools)) if (m.parent) m.parent.remove(m); p.toolList = []; p.ikHook = null; },
  broomMesh() {
    const b = new PBRBuilder();
    barbRod(b, [0, 0, 0], [0, -1.15, 0], 0.012, _ic('#a8845a'), BRM.wood);
    b.geo(roundBox(0.3, 0.07, 0.05, 0.015), barbM(0, -1.18, 0), _ic('#c83a3a'), BRM.plastic);
    const m = new THREE.Mesh(b.build(), Interiors.mats.solid); m.matrixAutoUpdate = false; m.castShadow = true;
    return m;
  },
  placeTools(p, rig) {
    if (!p.toolList) return;
    for (const [hand, m] of p.toolList) {
      if (hand === 'B') {
        // the broom: from the right hand, down past the left, to the floor
        const a = rig.jp(J_WRR, new THREE.Vector3()), b2 = rig.jp(J_WRL, new THREE.Vector3());
        const dir = new THREE.Vector3().subVectors(a, b2); dir.y = Math.min(dir.y, -0.3); dir.normalize();
        _bhq.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.negate().multiplyScalar(-1).normalize());
        m.matrix.compose(b2.clone().addScaledVector(new THREE.Vector3(0, 1, 0), 0.25), _bhq, new THREE.Vector3(1, 1, 1));
        m.matrixWorldNeedsUpdate = true;
        continue;
      }
      const W = rig.w[hand === 'R' ? 10 : 9];
      m.matrix.copy(W).multiply(_bhm.makeTranslation(0, -0.055, 0.012));
      m.matrixWorldNeedsUpdate = true;
    }
  },
  // ---------- capes, falling hair, mist ----------
  capeOn(p, col) {
    if (!p || p.cape) return;
    const m = new THREE.Mesh(BarberArt.capeGeo(), BarberArt.capeMat(col || pick(['#16171a', '#16171a', '#2a2f3a', '#5a1c1e'])));
    m.castShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false;
    scene.add(m); p.cape = m; p.capeK = 0;
  },
  capeOff(p) { if (!p || !p.cape) return; scene.remove(p.cape); p.cape.material.dispose(); p.cape = null; },
  // the cape sits on the shoulders: at the neck, turned with the chest
  capeFrame(p, k) {
    const rig = p.rig; if (!rig || !p.cape) return;
    const N = rig.jp(J_NECK, new THREE.Vector3());
    _bhq.setFromRotationMatrix(_bhm.extractRotation(rig.w[1]));
    const sc = (0.2 + 0.8 * smooth01(k)) * (rig.S || 1);
    p.cape.matrix.compose(N, _bhq, new THREE.Vector3(sc, (0.2 + 0.8 * smooth01(k)) * (rig.S || 1), sc));
    p.cape.matrixWorldNeedsUpdate = true;
  },
  pool: null,
  fall(at, hex, n) {
    const P = this.pool || this.mkPool();
    for (let i = 0; i < n; i++) {
      const j = P.next = (P.next + 1) % P.N;
      P.pos[j * 3] = at.x + (Math.random() - 0.5) * 0.03; P.pos[j * 3 + 1] = at.y + (Math.random() - 0.5) * 0.02; P.pos[j * 3 + 2] = at.z + (Math.random() - 0.5) * 0.03;
      P.vel[j * 3] = (Math.random() - 0.5) * 0.15; P.vel[j * 3 + 1] = Math.random() * 0.1; P.vel[j * 3 + 2] = (Math.random() - 0.5) * 0.15;
      P.life[j] = 2.2; _col.set(hex); P.col[j * 3] = _col.r; P.col[j * 3 + 1] = _col.g; P.col[j * 3 + 2] = _col.b; P.floorY[j] = IN_F + 0.004;
    }
  },
  // a fine mist (the spray bottle, the rinse): pale, drifting at the head
  puff(from, to, hex, n) {
    const P = this.pool || this.mkPool();
    for (let i = 0; i < n; i++) {
      const j = P.next = (P.next + 1) % P.N;
      P.pos[j * 3] = from.x; P.pos[j * 3 + 1] = from.y; P.pos[j * 3 + 2] = from.z;
      const d = new THREE.Vector3().subVectors(to, from).normalize().multiplyScalar(1.4 + Math.random());
      P.vel[j * 3] = d.x + (Math.random() - 0.5) * 0.4; P.vel[j * 3 + 1] = d.y + (Math.random() - 0.5) * 0.3; P.vel[j * 3 + 2] = d.z + (Math.random() - 0.5) * 0.4;
      P.life[j] = 0.35; _col.set(hex); P.col[j * 3] = _col.r; P.col[j * 3 + 1] = _col.g; P.col[j * 3 + 2] = _col.b; P.floorY[j] = -99;
    }
  },
  mkPool() {
    const N = 420, g = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3).fill(-999), col = new Float32Array(N * 3);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.0045, vertexColors: true, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false }));
    m.frustumCulled = false; scene.add(m);
    this.pool = { N, g, m, pos, col, vel: new Float32Array(N * 3), life: new Float32Array(N), floorY: new Float32Array(N), next: 0 };
    return this.pool;
  },
  particles(dt) {
    const P = this.pool; if (!P) return;
    let any = false;
    for (let j = 0; j < P.N; j++) {
      if (P.life[j] <= 0) continue;
      any = true;
      P.life[j] -= dt;
      const mist = P.floorY[j] < -50;
      P.vel[j * 3 + 1] -= (mist ? 0.5 : 3.2) * dt;
      const drag = Math.exp(-(mist ? 5 : 2.2) * dt);
      P.vel[j * 3] *= drag; P.vel[j * 3 + 2] *= drag;
      P.pos[j * 3] += P.vel[j * 3] * dt; P.pos[j * 3 + 1] += P.vel[j * 3 + 1] * dt; P.pos[j * 3 + 2] += P.vel[j * 3 + 2] * dt;
      if (!mist && P.pos[j * 3 + 1] < P.floorY[j]) { P.pos[j * 3 + 1] = P.floorY[j]; P.vel.fill(0, j * 3, j * 3 + 3); }
      if (P.life[j] <= 0) P.pos[j * 3 + 1] = -999;
    }
    P.g.attributes.position.needsUpdate = true; P.g.attributes.color.needsUpdate = true;
    P.m.visible = any;
  },
  // the clippers' buzz and the scissors' snip, near you
  sounds(dt) {
    if (!Audio.ready || !Audio.ctx) return;
    let buzz = 0, snip = false;
    for (const [, rec] of Interiors.built) {
      if (!rec.bs) continue;
      for (const ch of rec.bs.chairs) {
        const b = ch.barber; if (!b || !b.job) continue;
        const ph = b.job.ph, d = Math.hypot(ch.x - camera.position.x, ch.z - camera.position.z);
        const att = clamp(1 - d / 9, 0, 1);
        if (ph === 'clipL' || ph === 'clipR' || ph === 'clipB' || ph === 'lineup' || ph === 'beard' || ph === 'design') buzz = Math.max(buzz, att * (ph === 'lineup' || ph === 'beard' || ph === 'design' ? 0.6 : 1));
        if ((ph === 'top' || ph === 'scissL' || ph === 'scissR') && att > 0.2) snip = true;
        if (ph === 'dry') buzz = Math.max(buzz, att * 0.5);
      }
    }
    const A = Audio;
    if (!this.buzzG && buzz > 0) {
      const c = A.ctx, o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o1.type = 'sawtooth'; o1.frequency.value = 118; o2.type = 'square'; o2.frequency.value = 236.5;
      f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.7; g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(A.sfx || A.master || c.destination);
      o1.start(); o2.start();
      this.buzzG = g;
    }
    if (this.buzzG) this.buzzG.gain.setTargetAtTime(buzz * 0.022, A.ctx.currentTime, 0.05);
    this.snipT = (this.snipT || 0) - dt;
    if (snip && this.snipT <= 0) { this.snipT = 0.22 + Math.random() * 0.25; A.noise(A.ctx.currentTime, 0.025, 0.05, 'highpass', 5200, 1.2); }
  },
  // ---------- you: the till, waiting, the chair ----------
  promptText() {
    if (this.session) return '';
    return 'Get a haircut';
  },
  walkIn(shop) {
    if (this.session || Player.vehicle || Player.state !== 'foot') return;
    if (typeof Mask !== 'undefined' && Mask.on) { HUD.toast('"Take the mask off first, man."'); return; }
    const rec = Interiors.built.get(shop.id); if (!rec || !rec.fit.barber) return;
    const bs = this.shopOf(rec);
    if (!rec.populated) Interiors.populate(rec);
    // a chair with a barber at it and nobody in it; or the one that'll be free soonest
    const free = bs.chairs.find(c => c.barber && !c.cust);
    const S = this.session = { rec, bs, ch: null, phase: 'arrive', t: 0, plan: null, base: null };
    if (free) { this.toChair(S, free); return; }
    const busy = bs.chairs.filter(c => c.barber && c.cust && c.job);
    if (!busy.length) { this.session = null; HUD.toast('Nobody\'s cutting right now. Try again in a bit.'); return; }
    // wait your turn by the window (E: skip the wait)
    let soon = busy[0], left = Infinity;
    for (const c of busy) { const J = c.job, rest = J.steps.slice(J.i).reduce((a, s2) => a + J.durs[s2], 0) - J.t; if (rest < left) { left = rest; soon = c; } }
    S.waiting = true; S.waitFor = soon;
    const w = bs.waits.find(w2 => !this.waitTaken(rec, w2)) || null;
    S.seatW = w;
    if (soon.barber) Brain.bark(soon.barber, pick(BARB_LINES.wait), 2.6);
    const seat = w ? { x: w.x, z: w.z, h: w.h, y: IN_F, pose: 'bench', kind: 'barberwait' } : { x: Player.x, z: Player.z, h: Player.h, y: Player.y, pose: 'stand' };
    Acts.start({
      name: 'Waiting your turn', smooth: true, cutIn: !!w,
      steps: [{
        label: 'Waiting', dur: Infinity, x: seat.x, z: seat.z, h: seat.h, y: seat.y, ease: 0.5,
        view: { dist: 2.6, ty: 1.2, side: 0.3 }, cam: seat.h + Math.PI + 0.5, pitch: 0.2,
        drive: a => { if (w) { a.over = POSES.bench; a.overW = 1; } return 0; },
        prompt: key => `Waiting for a chair &nbsp; ${key('E')} Skip the wait`,
      }],
      end: w ? { x: w.x - Math.sin(w.h) * 0.4, z: w.z - Math.cos(w.h) * 0.4, h: w.h } : null,
      done: skipped => { if (this.session === S) { if (skipped) this.skipWait(S); } },
      cancel: () => { if (this.session === S) this.session = null; },
    });
  },
  // E while waiting: the cut in front of you finishes (time goes by)
  skipWait(S) {
    const ch = S.waitFor;
    if (ch && ch.job && ch.cust) { Time.addHours(0.25 + Math.random() * 0.2); HUD.toast('Twenty minutes later...'); this.npcDone(ch); }
    S.waiting = false; S.seatW = null;
    const free = ch && !ch.cust && ch.barber ? ch : S.bs.chairs.find(c => c.barber && !c.cust);
    if (free) Game.later(0.3, () => { if (this.session === S) this.toChair(S, free); });
    else this.session = null;
  },
  // over to the chair, sit, the cape on, then the mirror and the menu
  toChair(S, ch) {
    S.ch = ch; S.waiting = false; S.phase = 'seat';
    ch.cust = null; ch.job = null;
    if (ch.barber) Brain.bark(ch.barber, pick(BARB_LINES.sit), 2.2);
    // (the hat and the shades come off for the cut, and go back on after)
    S.hatWas = Player.look.hat; S.glassesWas = Player.look.glasses;
    S.base = Object.assign({}, Player.look, { hat: false, glasses: false });
    S.plan = this.planFrom(Player.look);
    if (S.hatWas || S.glassesWas) this.wear(Object.assign({}, S.base));
    const seat = this.seatSpot(ch);
    const ok = Acts.start({
      name: 'The barber\'s chair', smooth: true, cutIn: true, barber: true,
      steps: [
        { label: 'Sitting down', dur: 1.2, ...seat, ease: 0.5, enter: () => { S.work = 'idle'; S.shot = 'wide'; }, drive: a => this.sitDrive(a, S), noSkip: () => true },
        { label: 'The cape', dur: 2.2, ...seat, ease: 0.3, enter: () => { S.work = 'cape'; S.shot = 'mirror'; Game.later(0.9, () => { if (this.session === S) { this.capeOn(Player, '#16171a'); Player.capeK = 0; } }); }, drive: a => this.sitDrive(a, S), noSkip: () => true },
        { label: 'In the chair', dur: Infinity, ...seat, ease: 0.3, enter: () => { S.work = 'idle'; this.openMenu(S); }, drive: a => this.sitDrive(a, S), noSkip: () => true, prompt: () => '' },
      ],
      end: this.standSpot(ch),
      cancel: () => this.abort(true),
      done: () => {},
    });
    if (!ok) { this.session = null; return; }
    S.phase = 'chair';
  },
  seatSpot(ch) { return { x: ch.x, z: ch.z, h: ch.h, y: IN_F + BARB.sitY }; },
  standSpot(ch) { const lx = Math.cos(ch.h), lz = -Math.sin(ch.h); return { x: ch.x + lx * 0.7 - Math.sin(ch.h) * 0.15, z: ch.z + lz * 0.7 - Math.cos(ch.h) * 0.15, h: ch.h + Math.PI * 0.5 }; },
  sitDrive(a, S) {
    a.over = POSES.barberChair; a.overW = 1; a.tilt = Player.anim.tilt || a.tilt;
    const st = Acts.cur && Acts.cur.st;
    if (st && st.x !== undefined) { Player.x = st.x; Player.z = st.z; Player.h = st.h; }
    return 0;
  },
  // ---------- the plan: what you're having, from what you've got ----------
  planFrom(L) {
    return { hairStyle: hairStyleOf(L), fade: L.fade || 0, fadeSkin: !!L.fadeSkin, lineup: L.lineup || 0, hairDesign: L.hairDesign || 0, hair: L.hair, hairTip: L.hairTip || null, hairTipAmt: L.hairTipAmt, beardStyle: L.beardStyle || (L.fem ? null : 'stubble'), beardAmt: L.beardAmt !== undefined ? L.beardAmt : 0.3, towel: false };
  },
  cuts(L) { return L.fem ? CUTS_F : CUTS_M; },
  // the price and the time of a plan against the look you came in with
  quote(S, plan = S.plan) {
    const B = S.base, P = plan, fem = !!B.fem, C = this.cuts(B), lines = [];
    let $ = 0, min = 0;
    const was = hairStyleOf(B), cut = C[P.hairStyle] || C[fem ? 'long' : 'short'];
    const changed = P.hairStyle !== was, fadeCh = (P.fade || 0) !== (B.fade || 0) || !!P.fadeSkin !== !!B.fadeSkin;
    if (changed || fadeCh || P.lineup > (B.lineup || 0) + 0.3 || P.hairDesign !== (B.hairDesign || 0)) {
      const retwist = P.hairStyle === 'locs' && was === 'locs';
      $ += retwist ? Math.round(cut[2] * 0.6) : cut[2]; min += retwist ? Math.round(cut[3] * 0.5) : cut[3];
      lines.push(cut[0]);
      const oldLen = (C[was] || [0, 2])[1];
      if (changed && cut[1] > oldLen + 0 && cut[1] >= 3 && !BRAIDED.has(P.hairStyle)) { $ += cut[1] >= 4 ? 250 : 150; min += 90; lines.push('extensions'); }
      if (P.fade) { const f = FADES[P.fade]; $ += f[2] + (P.fadeSkin ? 5 : 0); lines.push((P.fadeSkin ? 'skin ' : '') + f[0].toLowerCase()); }
      if (P.hairDesign && P.hairDesign !== (B.hairDesign || 0)) { $ += 10; lines.push('a hard part'); }
    }
    if (!fem && P.beardStyle && (P.beardStyle !== (B.beardStyle || 'stubble') || Math.abs(P.beardAmt - (B.beardAmt || 0)) > 0.05)) {
      const b = BEARDS.find(x => x[0] === P.beardStyle);
      $ += b ? b[3] : 15; min += 15; lines.push(b ? b[1].toLowerCase() : 'beard');
    }
    if (P.towel) { $ += 20; min += 15; lines.push('hot towel'); }
    if (P.hair !== B.hair) { const d = DYES.find(x => x[1] === P.hair); $ += d ? d[2] : 60; min += 60; lines.push('colour'); }
    if (P.hairTip !== (B.hairTip || null)) { if (P.hairTip) { $ += 80; min += 60; lines.push('colour on the ends'); } }
    return { $, min, lines, changed, fadeCh };
  },
  // the look a plan gives (for trying on, and for the end)
  lookOf(S, plan) {
    const P = plan, B = S.base;
    const L = Object.assign({}, B, { hairStyle: P.hairStyle, fade: FADE_OK.has(P.hairStyle) ? P.fade : 0, fadeSkin: P.fadeSkin, lineup: P.lineup, hairDesign: P.hairDesign, hair: P.hair, hairTip: P.hairTip, hairTipAmt: P.hairTipAmt });
    if (!B.fem) { L.beardStyle = P.beardStyle; L.beardAmt = P.beardAmt; L.beard = P.beardAmt > 0.6; }
    L.hairPrev = undefined; L.cutK = undefined; L.beardPrev = undefined; L.beardK = undefined; L.foam = undefined;
    return L;
  },
  wear(L) {
    if (Player.slot >= 0) Humans.release(Player.slot);
    Player.look = L;
    Player.slot = Humans.alloc(L);
  },
  // ---------- the menu (the clothes shops' panel) ----------
  openMenu(S) {
    const O = Outfitter;
    if (!O.el || !O.el.box) return;
    S.menu = { view: 'main', sel: 0 };
    Input.releasePointer();
    document.body.classList.add('tuning');
    O.el.box.hidden = false;
    S.phase = 'menu'; S.shot = 'mirror';
    if (S.ch.barber) Brain.bark(S.ch.barber, pick(BARB_LINES.ask), 2.6);
    this.render();
  },
  closeMenu(S) {
    const O = Outfitter;
    if (O.el && O.el.box) O.el.box.hidden = true;
    document.body.classList.remove('tuning');
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    S.menu = null;
    Input.focusGame();
  },
  rows() {
    const S = this.session, M = S.menu, P = S.plan, B = S.base, fem = !!B.fem, C = this.cuts(B), R = [];
    const q = this.quote(S);
    if (M.view === 'main') {
      R.push({ name: 'The cut', right: (C[P.hairStyle] || ['?'])[0], sub: true, act: () => this.go('cut') });
      if (FADE_OK.has(P.hairStyle)) R.push({ name: 'The sides', right: P.fade ? (P.fadeSkin ? 'Skin ' : '') + FADES[P.fade][0].toLowerCase() : 'No fade', sub: true, act: () => this.go('fade') });
      if (!fem) R.push({ name: 'The beard', right: (BEARDS.find(b => b[0] === P.beardStyle) || ['', 'As it is'])[1], sub: true, act: () => this.go('beard') });
      R.push({ name: 'Colour', right: P.hair !== B.hair ? (DYES.find(d => d[1] === P.hair) || ['Your colour'])[0] : 'Your own', sub: true, act: () => this.go('colour') });
      R.push({ name: 'Extras', right: [P.lineup > 0.8 ? 'line-up' : '', P.hairDesign ? 'hard part' : '', P.towel ? 'hot towel' : '', P.hairTip ? 'ends' : ''].filter(Boolean).join(', ') || '', sub: true, act: () => this.go('extras') });
      R.push({ name: q.$ > 0 ? `Go ahead · ${fmtMoney(q.$)}` : 'Just a tidy-up · ' + fmtMoney(C[P.hairStyle] ? C[P.hairStyle][2] : 30), go: true, act: () => this.confirm() });
      R.push({ name: 'Never mind', leave: true, act: () => this.cancelMenu() });
    } else if (M.view === 'cut') {
      const was = hairStyleOf(B);
      for (const [id, c] of Object.entries(C)) R.push({ id, name: c[0], right: id === was ? 'Now' : fmtMoney(c[2]), on: P.hairStyle === id, try: { hairStyle: id }, act: () => this.pickPlan({ hairStyle: id }) });
    } else if (M.view === 'fade') {
      FADES.forEach((f, i) => R.push({ name: f[0], right: i === (B.fade || 0) ? 'Now' : f[2] ? '+' + fmtMoney(f[2]) : '', on: P.fade === i, try: { fade: i }, act: () => this.pickPlan({ fade: i }) }));
      R.push({ name: P.fadeSkin ? 'Down to the skin: yes' : 'Down to the skin: no', right: '+' + fmtMoney(5), on: P.fadeSkin, act: () => { this.pickPlan({ fadeSkin: !P.fadeSkin }, true); } });
    } else if (M.view === 'beard') {
      for (const [id, nm, amt, pr] of BEARDS) R.push({ name: nm, right: id === (B.beardStyle || 'stubble') ? 'Now' : fmtMoney(pr), on: P.beardStyle === id, try: { beardStyle: id, beardAmt: amt }, act: () => this.pickPlan({ beardStyle: id, beardAmt: amt }) });
    } else if (M.view === 'colour') {
      R.push({ name: 'Your own colour', right: '', on: P.hair === (Save.d.home.naturalHair || B.hair), try: { hair: Save.d.home.naturalHair || B.hair }, act: () => this.pickPlan({ hair: Save.d.home.naturalHair || B.hair }) });
      for (const [nm, hex, pr] of DYES) R.push({ name: nm, sw: hex, right: fmtMoney(pr), on: P.hair === hex, try: { hair: hex }, act: () => this.pickPlan({ hair: hex }) });
    } else if (M.view === 'extras') {
      R.push({ name: P.lineup > 0.8 ? 'Line-up: yes' : 'Line-up: no', right: '+' + fmtMoney(15), on: P.lineup > 0.8, act: () => this.pickPlan({ lineup: P.lineup > 0.8 ? (B.lineup || 0) : 1 }, true) });
      if (FADE_OK.has(P.hairStyle)) R.push({ name: ['Hard part: none', 'Hard part: on the left', 'Hard part: on the right'][P.hairDesign || 0], right: '+' + fmtMoney(10), on: !!P.hairDesign, act: () => this.pickPlan({ hairDesign: ((P.hairDesign || 0) + 1) % 3 }, true) });
      if (!fem && P.beardStyle === 'clean') R.push({ name: P.towel ? 'Hot towel shave: yes' : 'Hot towel shave: no', right: '+' + fmtMoney(20), on: P.towel, act: () => this.pickPlan({ towel: !P.towel }, true) });
      R.push({ name: P.hairTip ? 'Colour on the ends: ' + (DYES.find(d => d[1] === P.hairTip) || ['on'])[0].toLowerCase() : 'Colour on the ends: none', right: '+' + fmtMoney(80), on: !!P.hairTip, act: () => { const opts = [null, '#c9a35a', '#e6dcc4', '#a8502a', '#d86a9a', '#1f4a9a']; const i = opts.indexOf(P.hairTip); this.pickPlan({ hairTip: opts[(i + 1) % opts.length], hairTipAmt: 0.85 }, true); } });
    }
    if (M.view !== 'main') R.push({ name: 'Back', leave: true, act: () => this.back() });
    return R;
  },
  go(view) { const S = this.session; S.menu.view = view; S.menu.sel = Math.max(0, this.rows().findIndex(r => r.on)); this.render(); Audio.ui(); this.hoverTry(); },
  back() { const S = this.session; if (!S || !S.menu) return; if (S.menu.view === 'main') { this.cancelMenu(); return; } const v = S.menu.view; S.menu.view = 'main'; S.menu.sel = ['cut', 'fade', 'beard', 'colour', 'extras'].indexOf(v); this.preview(); this.render(); Audio.ui(); },
  pickPlan(patch, stay) {
    const S = this.session;
    Object.assign(S.plan, patch);
    if (patch.hairStyle && !FADE_OK.has(patch.hairStyle)) { S.plan.fade = 0; S.plan.hairDesign = 0; }
    if (patch.beardStyle && patch.beardStyle !== 'clean') S.plan.towel = false;
    Audio.ui();
    if (!stay) { S.menu.view = 'main'; S.menu.sel = 0; }
    this.preview();
    this.render();
  },
  // what you'd look like: the row you're on, on you
  hoverTry() {
    const S = this.session; if (!S || !S.menu) return;
    const r = this.rows()[S.menu.sel];
    S.pend = r && r.try ? Object.assign({}, S.plan, r.try) : Object.assign({}, S.plan);
    S.pendT = 0.1;
  },
  preview(plan) { const S = this.session; this.wear(this.lookOf(S, plan || S.plan)); },
  cancelMenu() {
    const S = this.session; if (!S) return;
    this.closeMenu(S);
    this.wear(Object.assign({}, S.base, { hat: S.hatWas || false, glasses: S.glassesWas || false }));
    if (S.ch.barber) Brain.bark(S.ch.barber, 'No problem. Come back anytime.', 2.2);
    S.work = 'capeoff';
    Game.later(1.2, () => { this.capeOff(Player); if (this.session === S) { this.session = null; if (Acts.cur && Acts.cur.def.barber) Acts.finish(true); } });
  },
  render() {
    const S = this.session, O = Outfitter, e = O.el; if (!S || !S.menu || !e.box) return;
    const R = this.rows();
    S.menu.sel = clamp(S.menu.sel, 0, R.length - 1);
    const q = this.quote(S);
    e.name.textContent = S.bs.name;
    e.sub.textContent = 'Barbershop · walk-ins welcome';
    const titles = { main: 'In the chair', cut: 'The cut', fade: 'The sides', beard: 'The beard', colour: 'Colour', extras: 'Extras' };
    e.car.textContent = titles[S.menu.view];
    e.cash.textContent = fmtMoney(Money.total());
    e.crumb.querySelector('span').textContent = titles[S.menu.view];
    e.back.textContent = S.menu.view === 'main' ? '‹ Never mind' : '‹ Back';
    e.rows.innerHTML = '';
    R.forEach((r, i) => {
      const row = document.createElement('div'); row.className = 'msRow' + (i === S.menu.sel ? ' sel' : '') + (r.leave ? ' leave' : '') + (r.on ? ' fit' : '');
      const sw = document.createElement('i'); sw.className = r.sw ? 'sw' : 'nosw'; if (r.sw) sw.style.background = r.sw;
      const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name;
      const pr = document.createElement('span'); pr.className = 'p'; pr.textContent = r.right || '';
      if (r.sub) { const a = document.createElement('span'); a.className = 'arrow'; a.textContent = '›'; pr.append(a); }
      row.append(sw, nm, pr);
      row.onmouseenter = () => this.hover(i); row.onclick = () => { this.hover(i); r.act(); };
      e.rows.append(row);
    });
    e.keys.innerHTML = '<span><span class="key">↑↓</span> choose</span><span><span class="key">Enter</span> pick</span><span><span class="key">Esc</span> back</span>';
    e.info.innerHTML = S.menu.view === 'main'
      ? `<div>${q.lines.length ? q.lines.join(', ').replace(/^./, m => m.toUpperCase()) : 'A tidy-up'}</div><div class="d">${q.$ ? fmtMoney(q.$) + ' · about ' + (q.min >= 90 ? Math.round(q.min / 60) + ' hours' : q.min + ' minutes') + ' in the chair' : 'Nothing changed yet: whatever you move to, you see on yourself first'}</div>`
      : '<div class="d">On you now, to see how it looks</div>';
  },
  hover(i) {
    const S = this.session; if (!S || !S.menu || S.menu.sel === i) return;
    S.menu.sel = i;
    const kids = Outfitter.el.rows.querySelectorAll('.msRow');
    for (let k = 0; k < kids.length; k++) kids[k].classList.toggle('sel', k === i);
    this.hoverTry();
  },
  move(d) {
    const S = this.session, n = this.rows().length, s = clamp(S.menu.sel + d, 0, n - 1);
    if (s !== S.menu.sel) { this.hover(s); Audio.click(0.35, 1.6); const k = Outfitter.el.rows.querySelectorAll('.msRow')[s]; if (k && k.scrollIntoView) k.scrollIntoView({ block: 'nearest' }); }
  },
  key(code, e) {
    const S = this.session; if (!S || !S.menu) return false;
    if (code === 'Escape' || code === 'Backspace') { this.back(); return true; }
    if (code === 'ArrowUp' || code === 'KeyW') { this.move(-1); return true; }
    if (code === 'ArrowDown' || code === 'KeyS') { this.move(1); return true; }
    if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space' || code === 'KeyE') { if (!e || !e.repeat) { const r = this.rows()[S.menu.sel]; if (r) r.act(); } return true; }
    return code !== 'KeyP';
  },
  scrub(s) {
    const S = this.session;
    if (!S || !S.menu) return;
    s.moveX = s.moveY = 0; s.sprint = false; s.jumpPressed = false; s.attackPressed = s.kickPressed = s.fire = s.firePressed = s.aim = false;
    s.grenadePressed = s.reloadPressed = s.coverPressed = s.crouchPressed = s.enterPressed = s.wheelHeld = s.focusPressed = s.maskPressed = false;
    s.weaponDelta = 0; s.weaponSlot = -1;
  },
  // ---------- the cut ----------
  confirm() {
    const S = this.session, q = this.quote(S);
    const C = this.cuts(S.base);
    const price = q.$ > 0 ? q.$ : (C[S.plan.hairStyle] ? C[S.plan.hairStyle][2] : 30);
    if (!Money.can(price)) { this.flash(`Not enough in your account (${fmtMoney(price)})`); Audio.dry(); return; }
    S.price = price; S.q = q;
    if (q.$ === 0) { S.plan.lineup = 1; S.tidy = true; }
    this.closeMenu(S);
    this.startCut(S);
  },
  flash(t) { const e = Outfitter.el; if (e && e.info) e.info.innerHTML = `<div class="bad">${t}</div>`; },
  // the steps for this plan, in the order a barber does them
  plan2steps(S) {
    const P = S.plan, B = S.base, q = S.q, st = [];
    const colour = P.hair !== B.hair || (P.hairTip || null) !== (B.hairTip || null);
    const braided = BRAIDED.has(P.hairStyle) && P.hairStyle !== hairStyleOf(B);
    const beard = !B.fem && (P.beardStyle !== (B.beardStyle || 'stubble') || Math.abs(P.beardAmt - (B.beardAmt || 0)) > 0.05);
    const cut = q.changed || q.fadeCh || S.tidy || P.lineup > (B.lineup || 0) + 0.3 || P.hairDesign !== (B.hairDesign || 0);
    if (colour) st.push('colour', 'process', 'rinse');
    if (braided) st.push('spray', 'braid', 'braid2');
    else if (cut) {
      st.push('spray');
      if (P.fade || P.hairStyle === 'buzz' || P.hairStyle === 'bald' || P.hairStyle === 'waves') st.push('clipL', 'clipB', 'clipR'); else st.push('scissL', 'scissR');
      if (P.hairStyle !== 'bald' && P.hairStyle !== 'buzz') st.push('top');
      if (P.fade || P.lineup > 0.8 || S.tidy) st.push('lineup');
      if (P.hairDesign && P.hairDesign !== (B.hairDesign || 0)) st.push('design');
    }
    if (beard) { if (P.beardStyle === 'clean' || P.beardStyle === 'short' || P.beardStyle === 'chinstrap' || P.beardStyle === 'goatee' || P.beardStyle === 'moustache') st.push('beard', 'lather', 'razor'); else st.push('beard'); }
    if (P.towel) st.push('towel');
    if (!colour && !braided && P.hairStyle !== 'bald') st.push('dry');
    st.push('dust', 'mirror', 'capeoff');
    return st;
  },
  startCut(S) {
    const P = S.plan, B = S.base, ch = S.ch;
    S.phase = 'cut'; S.steps = this.plan2steps(S);
    document.body.classList.add('barbering');
    // the working look: the new cut and the old one together (the old going a snip at a time), the fade and the
    // beard where they were, the old colour
    S.goal = this.lookOf(S, P);
    S.from = { fade: B.fade || 0, fadeSkin: B.fadeSkin ? 1 : 0, lineup: B.lineup || 0, beardAmt: B.beardAmt !== undefined ? B.beardAmt : 0.3, hair: B.hair };
    const WL = S.wl = Object.assign({}, S.goal, { fade: S.from.fade, fadeSkin: S.from.fadeSkin > 0.5, lineup: S.from.lineup, hair: B.hair, hairTip: B.hairTip || null, hairTipAmt: B.hairTipAmt, cutK: 1, foam: 0 });
    if (hairStyleOf(B) !== P.hairStyle) { WL.hairPrev = hairStyleOf(B); WL.cutK = 0; }
    if (!B.fem) { WL.beardPrev = B.beardStyle || 'stubble'; WL.beardK = 0; WL.beardAmt = S.from.beardAmt; }
    this.wear(WL);
    const seat = this.seatSpot(ch), D = { spray: 3.5, clipL: 6.5, clipB: 5.5, clipR: 6.5, scissL: 5, scissR: 5, top: 8, lineup: 4.5, design: 3.5, beard: 6, lather: 3.5, razor: 6, towel: 5, colour: 6, process: 3, rinse: 7, dry: 4.5, dust: 3.5, mirror: 4.5, capeoff: 2.5, braid: 7, braid2: 6 };
    const LBL = { spray: 'Wetting it down', clipL: 'Clippers up the left side', clipB: 'Clippers up the back', clipR: 'Clippers up the right side', scissL: 'Scissors round the left', scissR: 'Scissors round the right', top: 'Scissors over the comb on top', lineup: 'The line-up', design: 'The hard part', beard: 'Trimming the beard', lather: 'Hot lather', razor: 'The razor', towel: 'A hot towel', colour: 'The colour going on', process: 'Letting it take', rinse: 'Rinsed at the basin', dry: 'Blow-dried', dust: 'Brushed off', mirror: 'A look at the back', capeoff: 'The cape off', braid: 'Braiding', braid2: 'Braiding, the last of it' };
    // (to the basin and back: through a dip to black)
    const names = [];
    for (const n of S.steps) { if (n === 'rinse' && S.bs.wash) names.push('toWash', 'rinse', 'fromWash'); else names.push(n); }
    S.steps = names;
    D.toWash = 0.7; D.fromWash = 0.7; LBL.toWash = 'Over to the basin'; LBL.fromWash = 'Back to the chair';
    const steps = S.steps.map((name, i) => ({
      label: LBL[name], dur: D[name], ...(name === 'rinse' && S.bs.wash ? { x: S.bs.wash.x, z: S.bs.wash.z, h: S.bs.wash.h, y: IN_F + 0.06 } : seat), ease: name === 'rinse' || name === 'fromWash' ? 0.05 : 0.4,
      enter: () => this.stepIn(S, name, i),
      drive: (a, dt) => { if (name === 'rinse' && S.bs.wash) { a.over = POSES.washBack; a.overW = 1; a.tilt = null; const w = S.bs.wash; Player.x = w.x; Player.z = w.z; Player.h = w.h; } else this.sitDrive(a, S); this.stepRun(S, name, dt); return 0; },
      done: () => this.stepOut(S, name),
      prompt: key => `${LBL[name]}${S.steps.length > 1 ? ` (${i + 1} of ${S.steps.length})` : ''} &nbsp; ${key('E')} Skip to the end`,
    }));
    // (the menu's step ends: on to these)
    const A = Acts.cur;
    if (A && A.def.barber) {
      A.def.steps = A.def.steps.slice(0, A.i + 1).concat(steps);
      A.def.done = skipped => this.finishCut(S, skipped);
      A.endAt = 0;
    }
  },
  stepIn(S, name, i) {
    if (name === 'toWash') { Acts.fade(1); S.work = 'idle'; S.shot = 'wide'; return; }
    if (name === 'fromWash') { Acts.fade(1); S.atWash = false; S.work = 'idle'; S.shot = 'mirror'; Game.later(0.45, () => Acts.fade(0)); return; }
    if (name === 'rinse') Game.later(0.15, () => Acts.fade(0));
    S.work = name === 'process' ? 'idle' : name === 'braid2' ? 'braid' : name; S.stepT = 0; S.stepName = name;
    // (the camera on the far side from the barber, so the work shows)
    S.shot = { spray: 'frontR', clipL: 'left', clipB: 'backR', clipR: 'right', scissL: 'left', scissR: 'right', top: 'frontR', lineup: 'frontR', design: 'left', beard: 'beard', lather: 'beard', razor: 'beard', towel: 'frontR', colour: 'top', process: 'wide', rinse: 'wash', dry: 'mirror', dust: 'mirror', mirror: 'mirror', capeoff: 'wide', braid: 'backR', braid2: 'left' }[name];
    if (name === 'rinse' && S.bs.wash) S.atWash = true;
    if (name === 'process') { Time.addHours(0.4); HUD.toast('Twenty-five minutes later...'); }
    if (name === 'braid') { Time.addHours(S.plan.hairStyle === 'braids' ? 2.5 : 1.2); HUD.toast(S.plan.hairStyle === 'cornrows' ? 'An hour later...' : 'A few hours later...'); }
    if ((name === 'clipL' || name === 'beard' || name === 'top') && S.ch.barber && Math.random() < 0.6) Brain.bark(S.ch.barber, pick(BARB_LINES.tilt), 2);
    if (name === 'mirror' && S.ch.barber) Brain.bark(S.ch.barber, pick(BARB_LINES.look), 2.6);
  },
  // the look as the step goes: the fade climbing, the old hair going, the beard changing, the lather, the colour
  stepRun(S, name, dt) {
    S.stepT += dt;
    const st = Acts.cur && Acts.cur.st, dur = st ? st.dur : 1, u = clamp(S.stepT / dur, 0, 1), WL = S.wl, P = S.plan, G = S.goal;
    let dirty = false;
    const set = (k, v) => { if (WL[k] !== v) { WL[k] = v; dirty = true; } };
    if (name === 'clipL' || name === 'clipB' || name === 'clipR') {
      const k0 = ['clipL', 'clipB', 'clipR'].indexOf(name) / 3, k = k0 + u / 3;
      set('fade', lerp(S.from.fade, G.fade || 0, smooth01(k))); set('fadeSkin', G.fadeSkin && k > 0.5);
      // (the old hair goes from the sides first; a buzz cut or a shave all over)
      set('cutK', Math.max(WL.cutK, P.hairStyle === 'buzz' || P.hairStyle === 'bald' || P.hairStyle === 'waves' ? k : k * 0.5));
    }
    if (name === 'scissL' || name === 'scissR') set('cutK', Math.max(WL.cutK, (name === 'scissL' ? 0 : 0.3) + u * 0.3));
    if (name === 'top' || name === 'braid' || name === 'braid2') set('cutK', Math.max(WL.cutK, name === 'braid2' ? 0.6 + u * 0.4 : name === 'braid' ? u * 0.6 : 0.5 + u * 0.5));
    if (name === 'lineup') set('lineup', lerp(S.from.lineup, Math.max(G.lineup || 0, 0.9), u));
    if (name === 'design') set('hairDesign', u > 0.3 ? G.hairDesign : WL.hairDesign);
    if (name === 'beard') { set('beardK', smooth01(u)); set('beardAmt', lerp(S.from.beardAmt, G.beardAmt, smooth01(u))); }
    if (name === 'lather') set('foam', smooth01(u));
    if (name === 'razor') set('foam', 1 - smooth01(u));
    if (name === 'rinse' || name === 'colour') {
      if (name === 'rinse') { _col.set(S.from.hair).lerp(_lookGrey.set(G.hair), smooth01(u)); set('hair', '#' + _col.getHexString()); set('hairTip', G.hairTip); set('hairTipAmt', (G.hairTipAmt || 0.85) * smooth01(u)); }
    }
    if (dirty && Player.slot >= 0) Humans.paint(Player.slot, WL);
    // the clippings pile up round the chair
    if (name === 'clipL' || name === 'clipB' || name === 'clipR' || name === 'top' || name === 'scissL' || name === 'scissR') { S.ch.clip = Math.min(0.9, S.ch.clip + dt * 0.02); S.ch.clipCol = S.base.hair; }
    if (name === 'cape' || S.capeT !== undefined) {}
  },
  stepOut(S, name) {
    const WL = S.wl, G = S.goal;
    if (name === 'top' || name === 'braid2' || (name === 'clipR' && (S.plan.hairStyle === 'buzz' || S.plan.hairStyle === 'bald'))) WL.cutK = 1;
    if (name === 'clipR') { WL.fade = G.fade || 0; WL.fadeSkin = !!G.fadeSkin; }
    if (name === 'beard') { WL.beardK = 1; WL.beardAmt = G.beardAmt; }
    if (name === 'razor') WL.foam = 0;
    if (name === 'rinse') { WL.hair = G.hair; WL.hairTip = G.hairTip; WL.hairTipAmt = G.hairTipAmt; S.atWash = false; }
    if (name === 'lineup') WL.lineup = Math.max(G.lineup || 0, 0.9);
    if (name === 'capeoff') this.capeOff(Player);
    if (Player.slot >= 0) Humans.paint(Player.slot, WL);
  },
  // done (or skipped to the end): the cut's yours; pay, and a tip if you like
  finishCut(S, skipped) {
    document.body.classList.remove('barbering');
    if (this.session !== S) return;
    this.capeOff(Player);
    const L = this.lookOf(S, S.plan);
    L.lineup = Math.max(L.lineup || 0, 0.9);
    L.hat = S.hatWas || false; L.glasses = S.glassesWas || false;
    this.wear(L);
    // (yours from now on, through any change of clothes)
    const H = Save.d.home;
    if (!H.naturalHair) H.naturalHair = S.base.hair;
    H.style = Object.assign({}, H.style || {}, { hairStyle: L.hairStyle, fade: L.fade, fadeSkin: L.fadeSkin, lineup: L.lineup, hairDesign: L.hairDesign, hair: L.hair, hairTip: L.hairTip, hairTipAmt: L.hairTipAmt });
    if (!S.base.fem) Object.assign(H.style, { beardStyle: L.beardStyle, beardAmt: L.beardAmt, beard: L.beard });
    H.lastCut = { day: Save.d.day || 0, hour: Time.hour, shop: S.bs.name };
    Money.pay(S.price); Audio.cash && Audio.cash();
    Save.d.stats.haircuts = (Save.d.stats.haircuts || 0) + 1;
    Save.write();
    Time.addHours(Math.max(0, (S.q.min || 30) / 60 - (S.steps.includes('process') ? 0.4 : 0) - (S.steps.includes('braid') ? (S.plan.hairStyle === 'braids' ? 2.5 : 1.2) : 0)));
    S.ch.clip = Math.min(0.9, S.ch.clip + 0.25); S.ch.clipCol = S.base.hair;
    if (S.ch.barber) Brain.bark(S.ch.barber, pick(BARB_LINES.done), 2.6);
    HUD.toast(`${S.bs.name}: ${fmtMoney(S.price)}. ${pick(['Looking sharp.', 'Fresh.', 'A new you.'])}`);
    const price = S.price;
    this.session = null;
    // a tip?
    Game.later(0.6, () => {
      if (HUD.shopOpen) return;
      HUD.openShop('custom', {
        title: 'A tip for the barber?', sub: () => `The cut came to ${fmtMoney(price)}.`,
        items: () => [0.15, 0.2, 0.25].map(k => ({ id: 'tip' + k, name: `${Math.round(k * 100)}% tip`, desc: fmtMoney(Math.max(1, Math.round(price * k))), price: 0, btnText: 'Tip', custom: () => { const t = Math.max(1, Math.round(price * k)); if (Money.can(t)) { Money.pay(t); Save.d.stats.tips = (Save.d.stats.tips || 0) + t; HUD.toast(`"Appreciate you! Come back anytime."`); } } }))
          .concat([{ id: 'tip0', name: 'No tip', desc: '', price: 0, btnText: 'OK', custom: () => {} }]),
      });
    });
  },
  abort(fromActs) {
    document.body.classList.remove('barbering');
    const S = this.session; if (!S) return;
    if (S.menu) this.closeMenu(S);
    this.capeOff(Player);
    if (S.base && S.phase !== 'arrive') this.wear(Object.assign({}, S.base, { hat: S.hatWas || false, glasses: S.glassesWas || false }));
    this.session = null;
    if (!fromActs && Acts.cur && Acts.cur.def.barber) Acts.abort();
  },
  sessionTick(dt) {
    const S = this.session;
    S.t += dt;
    if (S.pend && (S.pendT -= dt) <= 0) { const p = S.pend; S.pend = null; this.preview(p); }
    if (Player.cape) { Player.capeK = Math.min(1, (Player.capeK || 0) + dt * 1.6); this.capeFrame(Player, Player.capeK); }
    // (knocked out, a fight, a teleport: whatever was happening is over)
    if ((S.phase === 'chair' || S.phase === 'menu' || S.phase === 'cut') && !(Acts.cur && Acts.cur.def.barber) && Player.state !== 'act') this.abort(true);
    if (S.menu && (S.cashT = (S.cashT || 0) - dt) <= 0) { S.cashT = 0.3; const e = Outfitter.el; if (e.cash) e.cash.textContent = fmtMoney(Money.total()); }
  },
  // the NPCs' capes follow them (and yours, above)
  capes(dt) {
    for (const [, rec] of Interiors.built) {
      if (!rec.bs) continue;
      for (const ch of rec.bs.chairs) { const p = ch.cust; if (p && p.cape && !p.removed) { p.capeK = Math.min(1, (p.capeK || 0) + dt * 1.6); this.capeFrame(p, p.capeK); } }
    }
  },
  // ---------- the camera: the mirror's view, round the sides and back as the work goes ----------
  camera(dt) {
    const S = this.session;
    if (!S || !S.ch || (S.phase !== 'menu' && S.phase !== 'cut' && S.phase !== 'chair')) return false;
    if (!(Acts.cur && Acts.cur.def.barber)) return false;
    const ch = S.ch, shot = S.shot || 'mirror';
    const fx = Math.sin(ch.h), fz = Math.cos(ch.h), lx = Math.cos(ch.h), lz = -Math.sin(ch.h);
    const H = this.headPt(Player, ch, HP.c, new THREE.Vector3());
    let cp, lk;
    const at = (f, l, u) => [H.x + fx * f + lx * l, H.y + u, H.z + fz * f + lz * l];
    if (shot === 'wash' && S.atWash && S.bs.wash) { const w = S.bs.wash, wf = [Math.sin(w.h), Math.cos(w.h)], wl = [Math.cos(w.h), -Math.sin(w.h)]; cp = [H.x + wf[0] * 0.9 + wl[0] * 0.7, H.y + 0.55, H.z + wf[1] * 0.9 + wl[1] * 0.7]; lk = [H.x, H.y - 0.05, H.z]; }
    else if (shot === 'mirror') { cp = at(0.95, -0.1, 0.04); lk = at(0, 0, -0.06); }
    else if (shot === 'frontR') { cp = at(0.66, -0.5, 0.07); lk = at(0, 0.02, 0.0); }
    else if (shot === 'left') { cp = at(0.18, 0.62, 0.06); lk = at(0, 0, 0.0); }
    else if (shot === 'right') { cp = at(0.18, -0.62, 0.06); lk = at(0, 0, 0.0); }
    else if (shot === 'backR') { cp = at(-0.52, -0.58, 0.16); lk = at(0, 0, 0.0); }
    else if (shot === 'beard') { cp = at(0.55, 0.34, -0.04); lk = at(0, -0.01, -0.09); }
    else if (shot === 'top') { cp = at(0.45, -0.32, 0.42); lk = at(0, 0, 0.05); }
    else { cp = at(-1.15, -1.1, 0.42); lk = at(0, 0, -0.35); }
    // (choosing, and the hand mirror at the end: over your shoulder at yourself in the mirror, when it reflects)
    if ((S.menu || shot === 'mirror') && BarberMirror.rec === S.rec && BarberMirror.n) {
      const d = H.clone().sub(BarberMirror.p0).dot(BarberMirror.n);
      cp = at(-0.38, -0.3, 0.16); lk = at(2 * d, -0.06, -0.03);
    } else if (S.menu) { cp = at(0.82, 0.22, 0.03); lk = at(0, 0.02, -0.04); }
    const C = S.cam || (S.cam = { p: camera.position.toArray(), l: lk.slice() });
    const k = 1 - Math.exp(-dt * 2.6);
    for (let i = 0; i < 3; i++) { C.p[i] += (cp[i] - C.p[i]) * k; C.l[i] += (lk[i] - C.l[i]) * k; }
    camera.position.set(C.p[0], C.p[1], C.p[2]);
    Interiors.clampCamera(camera);
    camera.lookAt(C.l[0], C.l[1], C.l[2]);
    const fov = S.menu ? 38 : 44;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, 3, dt); camera.updateProjectionMatrix(); FX.resize(); }
    // (beside the panel while it's open)
    const W = renderer.domElement.clientWidth || innerWidth, Hh = renderer.domElement.clientHeight || innerHeight;
    const pr = S.menu && Outfitter.el.box && !Outfitter.el.box.hidden ? Outfitter.el.box.getBoundingClientRect().right : 0;
    S.shift = damp(S.shift || 0, Math.min(pr, W * 0.45) * 0.5, 5, dt);
    if (S.shift > 0.5) camera.setViewOffset(W, Hh, -S.shift, 0, W, Hh); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
    CameraRig.tx = C.l[0]; CameraRig.ty = C.l[1]; CameraRig.tz = C.l[2];
    return true;
  },
};
const dt60 = k => k / 60;
// sitting in a barber's chair: back in the seat, the feet up on the footrest, the arms along the arms
POSES.barberChair = mkPose({ ground: 0, hipY: 0.5, bodyPitch: -0.12, sX: 0.02, nX: 0.04, lFl0: -1.3, lAb0: 0.08, lYw0: 0.04, kFl0: 1.05, fFl0: 0.08, lFl1: -1.3, lAb1: 0.08, lYw1: -0.04, kFl1: 1.05, fFl1: 0.08, aFl0: -0.32, aAb0: 0.3, aYw0: 0.12, eFl0: -1.05, aFl1: -0.32, aAb1: 0.3, aYw1: 0.12, eFl1: -1.05 });
// lying back at the wash basin, the head over the bowl
POSES.washBack = mkPose({ ground: 0, hipY: 0.5, bodyPitch: -0.55, sX: -0.1, nX: -0.35, lFl0: -1.2, lAb0: 0.08, kFl0: 1.15, fFl0: 0.1, lFl1: -1.2, lAb1: 0.08, kFl1: 1.15, fFl1: 0.1, aFl0: -0.2, aAb0: 0.25, eFl0: -0.9, aFl1: -0.2, aAb1: 0.25, eFl1: -0.9 });
