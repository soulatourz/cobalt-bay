// ============================================================
// V96: into your swimmers at the beach. Lie down on a towel or a lounger, go in the water, play volleyball on the
// sand, paddle out to surf, snorkel off Palm Key: you're in board shorts (or a swimsuit), not jeans and a T-shirt.
// Your own clothes come back on when you leave the sand (or get in a car, or go indoors).
// ============================================================
const SWIMWEAR = { cols: ['#1f5fb8', '#d8263a', '#2a9a6a', '#1a1a1e', '#ff7a3a', '#1aa8c8', '#6a3ab8', '#f2c12e'] };
const Swimwear = {
  saved: null, offT: 0,
  // the swimmers for you: your own skin, hair and face, the clothes off
  suit(L) {
    const col = SWIMWEAR.cols[Math.abs((Save.d.swimCol | 0)) % SWIMWEAR.cols.length], fem = !!L.fem;
    return Object.assign({}, L, {
      jacket: false, hoodie: false, skirt: null, dress: false, backpack: false, carry: null, phone: false, mask: L.mask,
      shirt: col, pants: col, pattern: 0, collar: false, shoe: 'none', sleeve: -0.12, neck: fem ? 2.3 : 0.06, hemY: fem ? 1.3 : 1.85,
      topKind: 3, bottomKind: fem ? 3 : 1, shorts: !fem, pantLen: fem ? 0.04 : 0.34, looseShorts: !fem, hat: false, long: false, straight: false,
    });
  },
  dress(L) { if (Player.slot >= 0) Humans.release(Player.slot); Player.look = L; Player.slot = Humans.alloc(L); },
  // on the sand (Sandline or Palm Key's), or in the water
  onBeach() {
    const P = Player;
    if (P.state === 'swim') return true;
    if (P.x > -60 && P.x < JX0 && P.z > BEACH_Z0 - 2) return true;
    if (typeof PK !== 'undefined' && nearPalmKey(P.x, P.z)) { const h = palmKeyHeight(P.x, P.z); return h !== undefined && pkDeckAt(P.x, P.z) === undefined; }
    return false;
  },
  // what puts you in them
  wants() {
    const P = Player;
    if (P.dead) return false;
    // (on a jet ski you're in your swimmers too; any other vehicle, not)
    if (P.vehicle) return !!(P.vehicle.t && P.vehicle.t.jetski);
    if (P.state === 'swim') return true;
    if (typeof Meals !== 'undefined' && Meals.seat && (Meals.seat.kind === 'towel' || Meals.seat.kind === 'lounger')) return true;
    if (typeof Volley !== 'undefined' && Volley.me) return true;
    if (typeof PalmKey !== 'undefined' && PalmKey.sunning) return true;
    if (typeof Surf !== 'undefined' && Surf.me) return true;
    if (typeof Snorkel !== 'undefined' && Snorkel.gear && this.onBeach()) return true;
    return false;
  },
  update(dt) {
    if (!Player.look) return;
    // (not over a wedding suit, a uniform or a disguise; not in a cutscene that dressed you)
    if (typeof Wedding !== 'undefined' && (Wedding.cer || Wedding.suitOn)) return;
    if (!this.saved) {
      if (this.wants()) { this.saved = Player.look; if (Save.d.swimCol === undefined) { Save.d.swimCol = (Math.random() * 8) | 0; } this.dress(this.suit(this.saved)); }
      return;
    }
    // off again when you've left the sand, got in a car, or gone indoors
    const keep = this.wants() || (this.onBeach() && (!Player.vehicle || (Player.vehicle.t && Player.vehicle.t.jetski)));
    this.offT = keep ? 0 : this.offT + dt;
    if (this.offT > 0.6) this.off();
  },
  off() { if (!this.saved) return; const L = this.saved; this.saved = null; this.offT = 0; this.dress(L); },
};

// a change of clothes for an activity (yoga, and the like): on when it starts, your own back when it's done
const Kit = {
  saved: null, name: null,
  on(name, over) {
    if (!Player.look) return;
    if (!this.saved) this.saved = Player.look;
    this.name = name;
    Swimwear.dress(Object.assign({}, this.saved, { jacket: false, hoodie: false, skirt: null, dress: false, carry: null, backpack: false, phone: false, hat: false, pattern: 0, collar: false }, over));
  },
  off(name) { if (!this.saved || (name && this.name !== name)) return; const L = this.saved; this.saved = null; this.name = null; Swimwear.dress(L); },
};

// gym kit: a vest or a fitted tee, shorts, trainers (for a workout at home or at a gym)
const GYM_KIT = (L) => L && L.fem ? { shirt: '#2a2c34', pants: '#16171a', long: true, straight: true, shorts: false, shoe: 'sneaker', sleeve: -0.12, neck: 1.2 } : { shirt: '#3a4a5a', pants: '#16171a', shorts: true, pantLen: 0.3, looseShorts: true, long: false, straight: false, shoe: 'sneaker', sleeve: -0.12 };
