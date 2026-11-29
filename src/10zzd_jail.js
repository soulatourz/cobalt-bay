// ============================================================
// V166: booked. Cuffed out in the city (not on a story job, where the retry comes up as before), you don't just
// walk out of Police HQ with a fine any more: you're booked and you come round in a cell, maybe with company. The
// cash you were carrying is kept as evidence, as before. Then it's up to you:
//  - post bail at the cell door: what it costs goes with how wanted you were (from $400 for one star to $9,000
//    for six), out of your cash and the bank;
//  - or lie down on the bench and serve your time: hours go by (from two to sixteen), free;
//  - or, if they missed the slim jim in your sock, work the cell's lock and walk out. They notice: escaping custody
//    is two stars.
// Going out with a police officer still gets you off with a word at the station, no cell.
// ============================================================
const JAIL = {
  cell: 1,                                         // the cell you're put in (PHQ.cells: the last one stands open)
  bail: [0, 400, 900, 1800, 3500, 6000, 9000],     // by stars when cuffed
  hours: [0, 2, 3, 5, 8, 12, 16],
  pick: 6,                                         // seconds on the lock with a slim jim
};
const Jail = {
  on: null,
  // called by Game.busted: the bail and the time by how wanted you were
  book(lvl, gaveUp) {
    const k = clamp(Math.round(lvl) || 1, 1, 6), f = gaveUp ? 0.5 : 1;
    // (V174: hands up and it goes easier: half the bail, half the time)
    this.on = { lvl: k, bail: Math.round(JAIL.bail[k] * f), hours: Math.max(1, Math.round(JAIL.hours[k] * f)), t: 0, pick: 0, said: false, gave: !!gaveUp };
    return this.spot();
  },
  cellRect() { return PHQ.cells[JAIL.cell]; },
  // where you come round: on your feet in the middle of the cell, facing the bars
  spot() { const c = this.cellRect(); return { x: (c.x0 + c.x1) / 2 + 0.2, z: (c.z0 + c.z1) / 2 + 0.3, h: Math.PI / 2 }; },
  inCell() { const c = this.cellRect(); return Player.x > c.x0 - 0.2 && Player.x < c.x1 + 0.1 && Player.z > c.z0 - 0.1 && Player.z < c.z1 + 0.1; },
  atDoor() { const c = this.cellRect(); return this.on && this.inCell() && Player.x > c.x1 - 1.3 && Player.z > c.door.z0 - 0.6 && Player.z < c.door.z1 + 0.6; },
  atBench() { const c = this.cellRect(); return this.on && this.inCell() && Player.x < c.x0 + 1.3; },
  prompt(key) {
    const J = this.on;
    if (!J || !this.inCell() || Game.over) return null;
    if (this.atDoor()) {
      if (Money.total() >= J.bail) return `${key('E')} Post bail: ${fmtMoney(J.bail)}`;
      if (CarTheft.has('slimjim')) return J.pick > 0 ? `Working the lock · ${Math.round(J.pick / JAIL.pick * 100)}%` : `${key('E')} The slim jim they missed: work the cell's lock`;
      return `Bail's ${fmtMoney(J.bail)}: more than you've got. Serve your time on the bench.`;
    }
    if (this.atBench()) return `${key('E')} Lie down and serve your time: ${J.hours} hours`;
    return null;
  },
  interact() {
    const J = this.on;
    if (!J || !this.inCell() || Game.over) return false;
    if (this.atDoor()) {
      if (Money.total() >= J.bail) { Money.take(J.bail); this.release('Bailed out', `${fmtMoney(J.bail)} bail · back on the street outside Police HQ`); return true; }
      if (CarTheft.has('slimjim') && !J.pick) { J.pick = 0.01; HUD.toast('Quiet now...'); return true; }
      return true;
    }
    if (this.atBench()) {
      Time.addHours(J.hours);
      this.release('Time served', `${J.hours} hours in a cell · back on the street outside Police HQ`);
      return true;
    }
    return false;
  },
  release(title, sub) {
    this.on = null;
    HUD.mission(null);
    $('fade').style.opacity = 1;
    setTimeout(() => {
      const F = PHQ.front;
      Player.place(F.x, F.z - 2.5, F.h);
      CameraRig.yaw = F.h + Math.PI; CameraRig.init = false;
      Player.health = Math.max(Player.health, 60);
      Save.write();
      $('fade').style.opacity = 0;
      HUD.big(title, sub, 'good');
    }, 900);
  },
  update(dt) {
    const J = this.on;
    if (!J || Game.over) return;
    J.t += dt;
    if (!J.said && J.t > 1.5) { J.said = true; HUD.mission('Booked', `Bail ${fmtMoney(J.bail)} at the cell door, or ${J.hours} hours on the bench${J.gave ? ' (you gave yourself up: halved)' : ''}`); const mate = Peds.list.find(p => !p.cop && !p.removed && p.state === 'sit' && d2(p.x, p.z, Player.x, Player.z) < 4 * 4); if (mate && Voices.street) Voices.street(mate, pick(['What are you in for?', 'Welcome to the Ritz.', 'Don\'t touch the bench. Trust me.', 'First time? It shows.']), 'calm'); }
    // the lock: E started it; stand at the door and it gives
    if (J.pick > 0) {
      if (!this.atDoor()) { J.pick = 0; HUD.toast('You let go of the lock'); }
      else if ((J.pick += dt) >= JAIL.pick) {
        // (the door slid just wide enough, and shut again behind you)
        const c = this.cellRect();
        Player.place(c.x1 + 0.9, (c.door.z0 + c.door.z1) / 2, Math.PI / 2);
        this.on = null; HUD.mission(null);
        HUD.big('Out of the cell', 'Walk out like you belong here', 'good');
        setTimeout(() => { if (Police.setHeat) Police.setHeat(2); HUD.toast('Escaped custody'); }, 6000);
      }
    }
    // (out of the cell any other way: done)
    if (this.on && J.t > 4 && !this.inCell()) { this.on = null; HUD.mission(null); }
  },
};
