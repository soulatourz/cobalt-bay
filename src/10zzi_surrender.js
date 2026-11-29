// ============================================================
// V174: giving yourself up. Wanted, on foot, press U and you put your hands up: you stand still, the police stop
// shooting and come to cuff you. It goes easier on you: bail and time are halved. Lower your hands again (U) and
// it's back on. If nobody comes for you (no officers on foot near enough), you lower them after a while.
// ============================================================
const Surrender = {
  on: false, t: 0,
  can() { return Game.state === 'play' && !Game.over && !Player.vehicle && Player.state === 'foot' && Police.heatLevel > 0 && !(typeof Jail !== 'undefined' && Jail.on); },
  toggle() {
    if (this.on) { this.stop('You lower your hands'); return; }
    if (!this.can()) { if (!Player.vehicle && Police.heatLevel === 0) HUD.toast('Nobody\'s after you'); return; }
    this.on = true; this.t = 0; Game.holdControls = true;
    if (typeof Arsenal !== 'undefined' && Arsenal.holster) Arsenal.holster();
    HUD.toast('Hands up: the police will come and cuff you. It goes easier on you (U to lower them).');
  },
  stop(msg) { this.on = false; Game.holdControls = false; if (msg) HUD.toast(msg); },
  update(dt) {
    if (!this.on) return;
    this.t += dt;
    if (Player.vehicle || Game.over || Police.heatLevel === 0 || Player.rag) { this.stop(); return; }
    Player.handsUpT = 0.5; if (Player.anim) Player.anim.hands = 1;
    // (the nearest officers on foot come over to cuff you)
    let near = 1e9;
    for (const p of Peds.list) if (p.cop && !p.dead && !p.offDuty) { const d = Math.hypot(p.x - Player.x, p.z - Player.z); near = Math.min(near, d); if (d < 70 && p.state === 'cop') { p.cuffing = true; p.aggro = 0; } }
    if (this.t > 25 && near > 70) this.stop('Nobody\'s coming for you: you lower your hands');
  },
};
