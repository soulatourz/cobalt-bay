// ============================================================
// The ski mask. Buy one at any clothes shop; B pulls it on and off (the Mask button on a phone). With it on,
// nobody can say who you are:
//  - what people see you do is done by "someone in a mask": they think no worse of you, they don't put your name
//    about, the block doesn't start to fear you, and the cashier you held up serves you next week;
//  - the police go looking for a masked suspect, and the car they saw. Take the mask off where none of them can
//    see you, out of that car, and they're looking for someone who isn't there any more.
// But putting it on or taking it off in front of someone shows them your face: they put two and two together.
// And a masked stranger makes people nervous, and no shop will serve one.
// ============================================================
const MASK_COL = '#16171a';
const Mask = {
  price: 40, changeT: -99, busy: 0,
  get owned() { return !!(Save.d.items && Save.d.items.mask); },
  get on() { return !!(Player.look && Player.look.mask); },
  buy() {
    if (this.owned) { HUD.toast('You already have a ski mask. B pulls it on.'); return; }
    if (!payOr(this.price)) return;
    Save.d.items = Save.d.items || {};
    Save.d.items.mask = true;
    Save.write();
    HUD.toast('A black knit ski mask, three holes. ' + (IS_TOUCH ? 'The Mask button pulls it on.' : 'B pulls it on.'));
    HUD.hint('mask', 'With the mask on, nobody can tell who you are, and the police only know a masked suspect. Take it off where no one can see you. Shops won\'t serve you in it.');
  },
  toggle() {
    if (!this.owned || Game.over || Game.state !== 'play') return;
    if (Player.state !== 'foot' && Player.state !== 'car') return;
    if (Game.time - this.changeT < 1.0) return;
    this.set(!this.on);
  },
  // on or off: hands up to the head, and halfway through the mask is on (or off)
  set(on, quiet) {
    if (on === this.on) return;
    this.changeT = Game.time;
    const apply = () => {
      const look = Object.assign({}, Player.look, { mask: on ? MASK_COL : null });
      if (Player.slot >= 0) Humans.release(Player.slot);
      Player.look = look;
      Player.slot = Humans.alloc(look);
    };
    if (quiet) { apply(); return; }
    Player.maskT = 0.75;
    Game.later(0.32, () => { if (on !== this.on) { apply(); this.seen(on); } });
    Audio.cloth && Audio.cloth();
    HUD.toast(on ? 'Mask on' : 'Mask off');
  },
  // who saw that: an officer looking at you now knows your face; so does anyone round about
  seen(on) {
    if (Police.heatLevel > 0 && Police.saw) { Police.knowFace = true; HUD.toast('The police saw your face'); }
    Brain.maskChange(on);
  },
  update(dt) {
    const tb = $('tMask');
    if (tb && IS_TOUCH && tb.hidden === this.owned) tb.hidden = !this.owned;
    const chip = $('maskChip');
    if (chip) {
      const on = this.on, sus = Police.heatLevel > 0 && !Police.knowFace;
      const want = on || sus;
      if (chip.hidden === want) chip.hidden = !want;
      if (want) {
        const b = chip.firstChild, s = $('maskSub');
        const bt = on ? 'MASKED' : 'FACE UNKNOWN';
        const st = sus ? 'police want a masked suspect' : '';
        if (b.textContent !== bt) b.textContent = bt;
        if (s.textContent !== st) s.textContent = st;
      }
    }
  },
};
