// ============================================================
// V172: drifting. Put any car (not a bike, a boat or anything that flies) sideways at speed and the game counts
// it: points for every second you hold the slide, more the wider the angle and the faster you're going, a
// multiplier that climbs the longer you chain slides together without straightening up for long. Hit something
// and the chain's gone; straighten up and it's banked. The best chain is kept; a big one goes on your feed, and
// on a stream the chat loves it. At night (9 till 2) the drift crowd meets on the quay at Keel Yards: bank a
// 5,000-point chain there while they're watching and the pot's yours.
// ============================================================
const DRIFT = {
  minSp: 9, minAng: 0.26,        // m/s, radians: what counts as a slide
  hold: 1.1,                     // seconds straight before a chain is banked
  meet: { x: 2250, z: 1946, r: 70, hours: [21, 2], target: 5000, pot: 2500 },
};
const Drift = {
  on: false, chain: 0, cur: 0, mult: 1, straight: 0, el: null, hp0: 0, best: 0, crowd: [],
  S() { return Save.d.drift || (Save.d.drift = { best: 0, meets: 0 }); },
  init() {
    const el = this.el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);font:800 28px "Barlow Semi Condensed",Arial,sans-serif;color:#fff;text-align:center;text-shadow:0 2px 6px rgba(0,0,0,.7);pointer-events:none;display:none;z-index:25;letter-spacing:1px';
    document.body.appendChild(el);
  },
  meetOn() { const h = Time.hour, M = DRIFT.meet; return h >= M.hours[0] || h < M.hours[1]; },
  atMeet(x, z) { const M = DRIFT.meet; return Math.abs(x - M.x) < M.r * 1.6 && Math.abs(z - M.z) < 16; },
  update(dt) {
    const v = Player.vehicle;
    this.crowdTick();
    if (!v || v.dead || v.t.moto || v.t.boat || v.t.air || v.t.tracked || Game.over) { if (this.on) this.end(false); return; }
    const sp = Math.hypot(v.vx, v.vz), fwd = v.vx * Math.sin(v.h) + v.vz * Math.cos(v.h), lat = v.vx * Math.cos(v.h) - v.vz * Math.sin(v.h);
    const ang = Math.abs(Math.atan2(lat, Math.abs(fwd)));
    const sliding = sp > DRIFT.minSp && ang > DRIFT.minAng && ang < 1.45 && fwd > 0;
    if (sliding) {
      if (!this.on) { this.on = true; this.chain = 0; this.mult = 1; this.cur = 0; this.hp0 = v.health; }
      // (points: the angle, the speed; the multiplier climbs every couple of seconds held)
      const pts = dt * 60 * (ang / 0.5) * (sp / 15);
      this.cur += pts; this.straight = 0;
      this.slideT = (this.slideT || 0) + dt;
      if (this.slideT > 2.2 && this.mult < 5) { this.mult++; this.slideT = 0; }
    } else if (this.on) {
      this.straight += dt;
      if (this.cur > 0) { this.chain += this.cur * this.mult; this.cur = 0; }
      if (this.straight > DRIFT.hold) this.end(true);
    }
    // (a real hit, not a scrape: the chain's gone)
    const hit = this.lastHp !== undefined && this.lastV === v ? this.lastHp - v.health : 0;
    this.lastHp = v.health; this.lastV = v;
    if (this.on && hit >= 25) { this.end(false, 'Crashed: the chain\'s gone'); return; }
    if (this.on) {
      const total = Math.round(this.chain + this.cur * this.mult);
      this.el.style.display = total > 40 ? 'block' : 'none';
      this.el.innerHTML = `DRIFT <span style="color:#ffb547">×${this.mult}</span><br><span style="font-size:40px">${total.toLocaleString()}</span>`;
    }
  },
  end(bank, msg) {
    const total = Math.round(this.chain + this.cur * this.mult), v = Player.vehicle;
    this.on = false; this.el.style.display = 'none'; this.chain = 0; this.cur = 0; this.mult = 1; this.slideT = 0;
    if (!bank) { if (msg && total > 200) HUD.toast(msg); return; }
    if (total < 150) return;
    const S = this.S(), best = total > S.best;
    if (best) S.best = total;
    HUD.toast(`Drift: ${total.toLocaleString()}${best ? ' · your best' : ''}`, 'money');
    if (total > 3000 && typeof Feed !== 'undefined' && Feed.post) Feed.post({ mine: true, text: `${total.toLocaleString()} point drift 🔥${v && v.t ? ` in the ${v.t.name}` : ''}`, likes: Math.round(total / 40) });
    if (typeof Live !== 'undefined' && Live.on && total > 800) { Live.say(pick(['SIDEWAYS', 'clean drift', 'tires are crying', 'how is he doing that']), null); Live.hype = Math.min(1.6, Live.hype + Math.min(0.5, total / 8000)); }
    // (at the meet, in front of the crowd)
    if (this.meetOn() && v && this.atMeet(v.x, v.z) && total >= DRIFT.meet.target && !this.wonTonight()) {
      S.meets++; S.lastMeet = Save.d.day || 0; Game.addCash(DRIFT.meet.pot); Audio.cash && Audio.cash();
      HUD.big('Drift meet', `${total.toLocaleString()} in front of the crowd · the pot's yours: +${fmtMoney(DRIFT.meet.pot)}`, 'good');
    }
  },
  wonTonight() { const S = this.S(); return S.lastMeet !== undefined && S.lastMeet === (Save.d.day || 0); },
  // the crowd on the quay at night: parked cars, people watching
  crowdTick() {
    const M = DRIFT.meet, near = this.meetOn() && d2(Player.x, Player.z, M.x, M.z) < 300 * 300;
    if (near && !this.crowd.length) {
      for (let k = 0; k < 6; k++) {
        const x = M.x - M.r + 12 + k * 22, z = M.z + 9;
        const v = Vehicles.spawn(pick(['sports', 'muscle', 'coupe', 'compact']), x, z, Math.PI / 2, { parked: true });
        v.missionCar = true; this.crowd.push(v);
        for (let j = 0; j < 2; j++) { const p = Peds.spawnAt(x + rand(-2, 2), z + rand(1.5, 3), { tag: 'drift', state: 'idle', force: true, h: Math.PI }); if (p) { p.timer = 9999; this.crowd.push(p); } }
      }
    } else if (!near && this.crowd.length) { for (const o of this.crowd) if (!o.removed && o !== Player.vehicle) o.remove(); this.crowd = []; }
  },
  blips() { return this.meetOn() ? [{ x: DRIFT.meet.x, z: DRIFT.meet.z, glyph: '↺', color: '#ff7a45', small: true, name: 'Drift meet', desc: `Keel Yards quay, 9 at night till 2: bank a ${DRIFT.meet.target.toLocaleString()}-point chain for the pot (${fmtMoney(DRIFT.meet.pot)})` }] : []; },
};
