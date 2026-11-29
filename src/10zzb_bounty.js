// ============================================================
// V163: bounty hunting. Second Chance Bail Bonds, a booth on the sidewalk beside Police HQ: Rosa Quill has the
// people who skipped bail on her, and pays to have them brought back. Take one (E at the booth) and you get a name,
// what they're wanted for, a description, and an area on the map where they were last seen. Find them in it (they're
// going about their day; get close and they know you're coming): some run, some fight (the ones out on the serious
// charges are armed), some give up when they see a gun on them. Bring them down (a tackle, a punch, the taser, a gun
// held on them), cuff them (E) and they come with you, into the passenger seat when you get in a car; drive them to
// the booth for the full bounty. Dead, Rosa pays a third, on a photo from your phone.
// ============================================================
const BOUNTY = {
  booth: { x: 262.5, z: 408.9 },      // on the sidewalk west of Police HQ's doors (02f_policehq.js)
  // the rewards by tier (alive; dead pays a third), the search area's radius
  pay: [[700, 1200], [1400, 2400], [2800, 4600]], area: [100, 120, 140],
  near: 230,                          // the fugitive's about once you're this near where they are
  sees: 18, aim: 13,                  // they notice you this close (and seen); a gun on them this close
  slip: 260,                          // running, they're gone if they get this far from you
};
const BOUNTY_NAMES = {
  first: ['Dario', 'Lyle', 'Marisa', 'Vinnie', 'Tasha', 'Corey', 'Benny', 'Rhonda', 'Eddie', 'Lacey', 'Hector', 'Moe', 'Trina', 'Floyd', 'Gus', 'Delia'],
  last: ['Pike', 'Varga', 'Mancuso', 'Bell', 'Dunleavy', 'Ochoa', 'Krantz', 'Salas', 'Whitlock', 'Fenn', 'Rourke', 'Tibbs', 'Cardoza', 'Lusk'],
  nick: ['"Two Times"', '"The Cat"', '"Slippers"', '"Big Lou"', '"No Brakes"', '"Sunday"', '"Ice"', '"Jet Ski"'],
};
const BOUNTY_CHARGES = [
  ['shoplifting, eleven times, from the same Harbor Fresh', 0], ['three hundred unpaid parking tickets', 0], ['selling fake concert tickets outside Eastgate Stadium', 0], ['running an airboat tour without a licence', 0],
  ['stealing a jet ski off Sandline beach', 1], ['a bar fight at the Palm Key Lodge', 1], ['insurance fraud: the same car crashed four times', 1], ['joyriding a tow truck', 1], ['smuggling parrots through Lighthouse Marina', 1],
  ['armed robbery of a gas station', 2], ['grand theft: a whole car carrier', 2], ['assault on a police officer', 2], ['robbing an armored van', 2],
];
const BOUNTY_COLS = [['red', '#b8322b'], ['blue', '#2f5aa8'], ['yellow', '#d6b22a'], ['green', '#3b7a3a'], ['orange', '#d0702a'], ['white', '#e6e4de'], ['black', '#232427'], ['purple', '#6a3d8a'], ['grey', '#7a7e86'], ['pink', '#d27a9a']];

const Bounty = {
  job: null, rosa: null, boothM: null,
  S() { return Save.d.bounty || (Save.d.bounty = { caught: 0, dead: 0, lost: 0, earned: 0, seq: 0 }); },
  init() {
    // the booth: a little counter with an awning, the sign over it
    const B = BOUNTY.booth, g = new THREE.Group(), y = CURB;
    const wood = new THREE.MeshStandardMaterial({ color: 0x6a4a32, roughness: 0.8 }), top = new THREE.MeshStandardMaterial({ color: 0xcfc6b0, roughness: 0.7 });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 0.9), wood); counter.position.set(0, y + 0.52, 0); g.add(counter);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.06, 1.05), top); slab.position.set(0, y + 1.07, 0); g.add(slab);
    const awn = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.6), new THREE.MeshStandardMaterial({ color: 0x1f5f4a, roughness: 0.8 })); awn.position.set(0, y + 2.55, -0.2); awn.rotation.x = -0.12; g.add(awn);
    for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.6, roughness: 0.4 })); post.position.set(s * 1.3, y + 1.27, 0.5); g.add(post); }
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const x = c.getContext('2d'); x.fillStyle = '#f2ead2'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#1f5f4a'; x.fillRect(0, 0, 512, 12); x.fillRect(0, 116, 512, 12);
    x.fillStyle = '#1b1d22'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 46px "Barlow Semi Condensed", Arial, sans-serif'; x.fillText('SECOND CHANCE', 256, 48, 490);
    x.font = '700 30px "Barlow Semi Condensed", Arial, sans-serif'; x.fillText('BAIL BONDS · 24 HOURS', 256, 92, 490);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); sign.position.set(0, y + 2.85, 0.62); g.add(sign);
    // (facing the street, north)
    g.position.set(B.x, 0, B.z); g.rotation.y = Math.PI; scene.add(g); this.boothM = g;
    City.boxes.push({ x0: B.x - 1.25, x1: B.x + 1.25, z0: B.z - 0.5, z1: B.z + 0.5, h: y + 1.1, kind: 'solid' });
  },
  // Rosa, behind the counter, while you're near
  rosaTick() {
    const B = BOUNTY.booth, near = d2(Player.x, Player.z, B.x, B.z) < 120 * 120;
    if (near && (!this.rosa || this.rosa.removed)) {
      this.rosa = Peds.spawnAt(B.x, B.z + 1.0, { look: fillLook({ fem: true, shirt: '#8a3a4a', pants: '#2a2c30', jacket: false, hat: false, seed: 4411 }), tag: 'bounty', state: 'idle', force: true, managed: true, h: Math.PI });
      if (this.rosa) { this.rosa.timer = 9999; this.rosa.keepOver = true; }
    } else if (!near && this.rosa && !this.rosa.removed) { this.rosa.remove(); this.rosa = null; }
    if (this.rosa && !this.rosa.removed && !this.rosa.rag) { this.rosa.x = B.x; this.rosa.z = B.z + 1.0; this.rosa.wantH = Math.atan2(Player.x - B.x, Player.z - (B.z + 1)); }
  },
  atBooth() { const B = BOUNTY.booth; return !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - B.x, Player.z - (B.z - 1.1)) < 2.6; },
  // the next one on Rosa's list (the same one until you take it, a new one after)
  next() {
    const S = this.S();
    if (this.offer && this.offer.seq === S.seq) return this.offer;
    const r = mulberry32(S.seq * 7717 + 31), pk = L => L[Math.floor(r() * L.length)];
    const tier = S.caught + S.dead < 2 ? 0 : Math.floor(r() * 3), ch = BOUNTY_CHARGES.filter(c => c[1] === tier), charge = pk(ch)[0];
    const fem = r() < 0.3, first = pk(BOUNTY_NAMES.first), name = `${first}${r() < 0.25 ? ' ' + pk(BOUNTY_NAMES.nick) : ''} ${pk(BOUNTY_NAMES.last)}`;
    const top = pk(BOUNTY_COLS), cap = r() < 0.5, hood = !cap && r() < 0.5, pay = BOUNTY.pay[tier], reward = Math.round((pay[0] + r() * (pay[1] - pay[0])) / 50) * 50;
    const look = { fem, shirt: top[1], arms: hood ? top[1] : undefined, hood, hat: cap ? 'cap' : false, jacket: false, seed: S.seq * 13 + 5 };
    const desc = `${top[0]} ${hood ? 'hoodie' : 'top'}${cap ? ', a cap' : ''}`;
    // where: across town from here, on a sidewalk
    const at = Missions.ringPointAround(Player.x, Player.z, 380, 950);
    // the temper: run, fight, or give up; the serious ones carry a gun
    const t = r(), temper = tier === 2 ? (t < 0.6 ? 'gun' : 'run') : tier === 1 ? (t < 0.45 ? 'run' : t < 0.8 ? 'fight' : 'give') : (t < 0.55 ? 'run' : t < 0.8 ? 'give' : 'fight');
    const R = BOUNTY.area[tier], a = r() * TAU, off = r() * R * 0.6;
    this.offer = { seq: S.seq, tier, name, first, fem, charge, look, desc, reward, x: at.x, z: at.z, ax: at.x + Math.cos(a) * off, az: at.z + Math.sin(a) * off, R, temper };
    return this.offer;
  },
  prompt(key) {
    const J = this.job;
    if (this.atBooth()) {
      if (!J) { const o = this.next(); return `${key('E')} Bail bonds: ${o.name}, skipped bail on ${o.charge} · $${o.reward.toLocaleString()} alive`; }
      if (J.dead && J.photo) return `${key('E')} Show Rosa the photo · $${Math.round(J.reward / 3).toLocaleString()}`;
      if (J.cuffed && J.p && !J.p.removed && d2(J.p.x, J.p.z, Player.x, Player.z) < 6 * 6) return `${key('E')} Hand ${J.first} over to Rosa · $${J.reward.toLocaleString()}`;
      return `${key('E')} Drop the job on ${J.name}`;
    }
    if (!J || !J.p || J.p.removed || Player.vehicle) return null;
    const d = Math.hypot(J.p.x - Player.x, J.p.z - Player.z);
    if (J.dead && !J.photo && d < 2.6) return `${key('E')} Take a photo for Rosa`;
    if (!J.cuffed && !J.dead && d < 2.4 && this.subdued(J.p)) return `${key('E')} Cuff ${J.first}`;
    return null;
  },
  interact() {
    const J = this.job;
    if (this.atBooth()) {
      if (!J) {
        const o = this.next();
        this.job = Object.assign({}, o, { on: false, seen: false, spawned: false, cuffed: false, dead: false, photo: false, inCar: null, t: 0, lineT: 0 });
        HUD.say('Rosa', pick([`${o.first}'s yours. ${o.charge[0].toUpperCase() + o.charge.slice(1)}: the judge let them out and they never came back. Last seen round ${districtName(o.ax, o.az)}. ${o.desc}.`, `This one's ${o.name}. Wanted for ${o.charge}. Somewhere round ${districtName(o.ax, o.az)}, wearing a ${o.desc}. Alive's worth more.`]), 6);
        Audio.click && Audio.click(1, 0.6);
        return true;
      }
      if (J.dead && J.photo) { this.payOut(Math.round(J.reward / 3), 'dead'); HUD.say('Rosa', pick(['Not how I like it. But the court\'s happy. Here.', 'That\'ll do. I\'ll tell the judge.']), 3.5); return true; }
      if (J.cuffed && J.p && !J.p.removed && d2(J.p.x, J.p.z, Player.x, Player.z) < 6 * 6) { this.handIn(); return true; }
      this.drop('You dropped the job.', true); return true;
    }
    if (!J || !J.p || J.p.removed || Player.vehicle) return false;
    const d = Math.hypot(J.p.x - Player.x, J.p.z - Player.z);
    if (J.dead && !J.photo && d < 2.6) { J.photo = true; Audio.click && Audio.click(1.6, 0.5); HUD.toast('Photo taken. Take it to Rosa at the bail bonds booth.'); return true; }
    if (!J.cuffed && !J.dead && d < 2.4 && this.subdued(J.p)) { this.cuff(J); return true; }
    return false;
  },
  subdued(p) { return p.rag || p.state === 'down' || p.state === 'getup' || p.state === 'handsup' || (p.stun || 0) > 0; },
  cuff(J) {
    const p = J.p;
    J.cuffed = true; J.on = true;
    p.hostile = false; p.aggro = 0; if (p.gunType && Holster.drop) { try { Holster.drop(p); } catch (e) { /* ignore */ } } p.gunType = null;
    // (down: they get up first; standing: they stand still for the cuffs)
    if (!p.rag && p.state !== 'fly' && p.state !== 'down' && p.state !== 'getup') { p.state = 'idle'; p.timer = 9999; }
    p.cuffed = true;
    Audio.click && Audio.click(0.7, 0.7);
    if (Voices.street) Voices.street(p, pick(['Alright, alright. I\'m coming.', 'This is a misunderstanding.', 'Rosa sent you? Of course she did.', 'Can we at least stop for tacos?']), 'calm');
    HUD.toast(`${J.first}'s cuffed. Walk them to a car, or to the booth.`);
  },
  handIn() {
    const J = this.job;
    if (J.inCar) { const look = J.inCar.clearPassenger(); if (look) { const q = Peds.fromCar(J.inCar, -1, look, 'idle', {}); if (q) { q.tag = 'bounty'; J.p = q; } } J.inCar = null; }
    if (J.p && !J.p.removed) { const p = J.p; p.state = 'goto'; p.target = { x: PHQ.front.x, z: PHQ.front.z + 2, run: false }; setTimeout(() => { if (!p.removed) p.remove(); }, 6000); }
    HUD.say('Rosa', pick([`${J.first}! Nice of you to come back. Here: you earned it.`, 'Look who it is. The court will be thrilled. Here\'s your money.', 'Alive, and only a little bruised. That\'s a pro.']), 3.5);
    this.payOut(J.reward, 'caught');
  },
  payOut(amt, how) {
    const S = this.S(), J = this.job;
    Game.addCash(amt); Audio.cash(); S.earned += amt; S[how]++; S.seq++;
    HUD.big('Bounty', `${J.name} ${how === 'caught' ? 'brought in' : 'dead'} · +${fmtMoney(amt)}`, 'good');
    Game.stat && Game.stat('bounties');
    if (typeof Live !== 'undefined' && Live.on) { Live.say(pick(['BOUNTY HUNTER ARC', 'real life dog the bounty hunter', 'he actually caught them']), null); Live.hype = Math.min(1.6, Live.hype + 0.4); }
    this.job = null; HUD.mission(null);
  },
  drop(msg, back) {
    const J = this.job;
    if (J) {
      if (J.inCar) { const look = J.inCar.clearPassenger(); if (look) Peds.fromCar(J.inCar, -1, look, 'flee', {}); }
      if (J.p && !J.p.removed && !J.p.dead) { J.p.cuffed = false; J.p.hostile = false; J.p.tag = null; if (J.p.mind) J.p.mind.managed = false; if (!J.p.rag) { J.p.state = 'flee'; J.p.timer = 8; J.p.flee.x = Player.x; J.p.flee.z = Player.z; } }
      if (!back) { this.S().lost++; this.S().seq++; }
    }
    this.job = null; HUD.mission(null);
    if (msg) HUD.toast(msg);
  },
  // ---------- every frame ----------
  update(dt) {
    this.rosaTick();
    const J = this.job;
    if (!J) return;
    J.t += dt;
    if (typeof Events !== 'undefined') Events.cool = Math.max(Events.cool, 20);
    const P = Player;
    // (into a car: a cuffed fugitive near you gets in beside you)
    if (J.cuffed && !J.inCar && P.vehicle && J.p && !J.p.removed && !P.vehicle.paxLook && d2(J.p.x, J.p.z, P.vehicle.x, P.vehicle.z) < 14 * 14) {
      P.vehicle.setPassenger(J.p.look); J.inCar = P.vehicle; J.p.remove(); J.p = null;
    }
    if (J.inCar) {
      const v = J.inCar;
      if (v.dead || v.removed || !v.paxLook) { this.drop(`${J.first} got away.`); return; }
      // (at the booth: out they get, and Rosa takes them)
      if (d2(v.x, v.z, BOUNTY.booth.x, BOUNTY.booth.z) < 16 * 16 && v.speed < 3) { this.handIn(); return; }
      this.show(`Drive ${J.first} to the bail bonds booth`);
      return;
    }
    // the fugitive: about once you're near where they are
    if (!J.p && !J.dead) {
      if (d2(P.x, P.z, J.x, J.z) < BOUNTY.near * BOUNTY.near) {
        const p = J.p = Peds.spawnAt(J.x, J.z, { look: fillLook(J.look), tag: 'bounty', state: 'idle', force: true, managed: true });
        if (p) { p.timer = 9999; p.home = { x: J.x, z: J.z }; p.wanderT = 2; J.spawned = true; }
      }
      this.show(J.seen ? `Find ${J.first}` : `Find ${J.name} (${J.desc}) in the area`);
      return;
    }
    const p = J.p;
    if (!p) return;
    if (p.removed && !J.cuffed) { this.drop(`${J.first} got away.`); return; }
    if (p.dead && !J.dead) { J.dead = true; J.cuffed = false; HUD.toast(`${J.first}'s dead. Rosa still pays a third, on a photo.`); }
    if (J.dead) { this.show(J.photo ? 'Take the photo to the bail bonds booth' : `Take a photo of ${J.first}`); if (p.removed && !J.photo) this.drop('The body\'s gone.'); return; }
    const d = Math.hypot(p.x - P.x, p.z - P.z);
    if (J.cuffed) {
      // (on the ground: you haul them up; then walking with you, a few steps behind)
      if (p.rag && p.state === 'down') p.timer = Math.min(p.timer, 0.4);
      if (!p.rag && p.state !== 'fly' && p.state !== 'down' && p.state !== 'getup') { if (d > 2.6) { p.state = 'goto'; p.target = { x: P.x, z: P.z, run: d > 4.5 }; } else { p.state = 'idle'; p.timer = 9999; p.wantH = Math.atan2(P.x - p.x, P.z - p.z); } }
      if (d > 60) { p.cuffed = false; this.drop(`You left ${J.first} behind: they slipped the cuffs and ran.`); return; }
      if (d2(p.x, p.z, BOUNTY.booth.x, BOUNTY.booth.z) < 5 * 5 && this.atBooth()) this.show('Hand them over to Rosa');
      else this.show(`Take ${J.first} to the bail bonds booth (or put them in a car)`);
      return;
    }
    // not seen you yet: going about their day, a few steps this way and that
    if (!J.on) {
      if (!p.rag && p.state === 'idle' && (p.wanderT -= dt) <= 0) { p.wanderT = rand(5, 10); const a = Math.random() * TAU; p.state = 'goto'; p.target = { x: p.home.x + Math.cos(a) * 8, z: p.home.z + Math.sin(a) * 8, run: false }; }
      if (p.state === 'goto' && d2(p.x, p.z, p.target.x, p.target.z) < 1.5 * 1.5) { p.state = 'idle'; p.timer = 9999; }
      const seen = d < BOUNTY.sees && (P.vehicle ? P.vehicle.speed < 6 : true) && lineOfSight(p.x, p.z, P.x, P.z);
      const aimed = this.aimedAt(p, d);
      // hurt, or a gun on them, or they spot you
      if (seen || aimed || p.rag || p.hp < p.maxHp) this.react(J, p, aimed);
      this.show(`Find ${J.name} (${J.desc}) in the area`);
      return;
    }
    // they know: running, fighting, or hands up
    J.seen = true;
    if (J.mode === 'run' && !p.rag && !this.subdued(p)) {
      p.state = 'flee'; p.flee.x = P.x; p.flee.z = P.z; p.timer = Math.max(p.timer, 20); p.speed = Math.max(p.speed || 0, 1.9);
      if (this.aimedAt(p, d) && Math.random() < dt * 0.6) this.giveUp(J, p);
      if (d > BOUNTY.slip) { this.drop(`${J.first} got away.`); p.remove(); return; }
    }
    if (J.mode === 'give' && !p.rag && p.state !== 'handsup' && p.state !== 'down' && p.state !== 'getup') { p.state = 'handsup'; p.timer = 9999; }
    if (p.state === 'handsup') p.timer = 9999;
    // fighting, and losing: they give up
    if ((J.mode === 'fight' || J.mode === 'gun') && p.hp < p.maxHp * 0.35 && !p.rag) this.giveUp(J, p);
    if ((J.lineT -= dt) <= 0 && d < 30) { J.lineT = rand(4, 7); if (Voices.street) Voices.street(p, pick(J.mode === 'run' ? ['You\'ll never take me!', 'Not today!', 'Tell Rosa I said hi!'] : J.mode === 'give' ? ['Okay! Okay! I\'m done.', 'Don\'t shoot, I\'ll come quietly.'] : ['You picked the wrong guy!', 'Back off!', 'Rosa\'s not paying you enough!']), J.mode === 'give' ? 'calm' : 'angry'); }
    this.show(J.mode === 'give' || p.state === 'handsup' ? `Cuff ${J.first}` : J.mode === 'run' ? `Catch ${J.first}: bring them down` : `${J.first}'s fighting: bring them down`);
  },
  react(J, p, aimed) {
    J.on = true; J.seen = true;
    let m = J.temper;
    if (aimed && m !== 'gun' && Math.random() < 0.6) m = 'give';
    J.mode = m;
    if (m === 'run') { p.state = 'flee'; p.timer = 30; p.flee.x = Player.x; p.flee.z = Player.z; }
    else if (m === 'fight') { p.hostile = true; p.tough = true; p.state = 'fight'; p.aggro = 999; }
    else if (m === 'gun') { p.hostile = true; Crews.kit(p, 'pistol', { acc: 0.85, dmg: 0.3 }); p.state = 'gunfight'; p.aggro = 999; }
    else { p.state = 'handsup'; p.timer = 9999; }
    if (Voices.street) Voices.street(p, m === 'give' ? 'Okay, okay! You got me.' : m === 'run' ? 'Oh, no. No no no.' : 'You\'re making a big mistake.', m === 'give' ? 'calm' : 'angry');
  },
  giveUp(J, p) { J.mode = 'give'; p.hostile = false; p.aggro = 0; p.state = 'handsup'; p.timer = 9999; if (p.gunType) p.gunType = null; if (Voices.street) Voices.street(p, pick(['Alright! I give up!', 'Enough, enough. I\'m done.']), 'alarm'); },
  // a gun on them from close: the way the people in the street put their hands up (10a_brain.js)
  aimedAt(p, d) {
    const P = Player, ad = P.aimDir;
    if (P.vehicle || !P.raised || !Arsenal.armed || !ad || d > BOUNTY.aim) return false;
    const dx = p.x - P.x, dz = p.z - P.z, c = (dx * ad.x + dz * ad.z) / (d * (Math.hypot(ad.x, ad.z) || 1));
    return P.aimFoe === p || c > 0.96;
  },
  show(text) { if (Missions.active) return; if (text !== this.shown) { this.shown = text; HUD.mission(`Bounty: ${this.job.name}`, text); } },
  // the search area, for the minimap (once they've seen you, the fugitive's own blip instead)
  area() { const J = this.job; return J && !J.seen && !J.cuffed && !J.dead && !J.inCar ? { x: J.ax, z: J.az, r: J.R } : null; },
  blips() {
    const B = BOUNTY.booth, J = this.job, out = [{ x: B.x, z: B.z, glyph: '⚖', color: '#e0b84a', small: !J, name: 'Second Chance Bail Bonds', desc: J ? `Rosa's waiting on ${J.name}` : 'Bounties: bring in the people who skipped bail' }];
    if (!J) return out;
    if (J.cuffed || J.inCar || (J.dead && J.photo)) out.push({ x: B.x, z: B.z, glyph: '', color: '#7be093', target: true, name: 'Bail bonds booth' });
    else if (J.dead && J.p) out.push({ x: J.p.x, z: J.p.z, glyph: '', color: '#ff5a4f', target: true, name: J.name });
    else if (J.seen && J.p && !J.p.removed) out.push({ x: J.p.x, z: J.p.z, glyph: '', color: '#ff5a4f', target: true, name: J.name });
    else out.push({ x: J.ax, z: J.az, glyph: '', color: '#ffb547', target: true, name: 'Last seen', desc: `${J.name}: ${J.desc}` });
    return out;
  },
};
