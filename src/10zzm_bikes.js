// ============================================================
// V178: the BIKES shops sell bicycles (06i_bicycle.js). At the counter: the Kicker BMX or the Vela road bike. It's
// wheeled out onto the sidewalk by the door for you. Once one's yours, any BIKES shop will bring it out again; leave
// it somewhere far behind you and it's back with them.
// ============================================================
const BIKESHOP = { bikes: [{ type: 'bmx', price: 280, desc: 'Small, tough and quick off the mark. Riser bars, pegs. Tops out about 20 mph.' }, { type: 'roadbike', price: 950, desc: 'Light, fast, drop bars and six gears. Over 30 mph flat out on the flat.' }] };
const BikeShop = {
  v: null,
  owned() { return Save.d.bikes || (Save.d.bikes = {}); },
  open(shop) {
    const O = this.owned();
    HUD.openShop('custom', {
      title: 'Bikes',
      sub: 'Ride it away: W to pedal, Shift to sprint out of the saddle (it takes it out of you). No fuel, no plates.',
      items: () => BIKESHOP.bikes.map(B => {
        const T = VTYPES[B.type], mine = !!O[B.type];
        return { id: 'bike:' + B.type, name: mine ? `Take your ${T.name} out` : T.name, desc: mine ? 'It\'s yours: they wheel it out by the door' : B.desc, price: mine ? 0 : B.price, ...(mine ? { btnText: 'Take it' } : {}),
          custom: () => { O[B.type] = true; this.wheelOut(shop, B.type); Save.write && Save.write(); } };
      }),
    });
  },
  // out on the sidewalk by the door, along the street
  wheelOut(shop, type) {
    if (this.v && !this.v.removed && !this.v.isPlayer) this.v.remove();
    const W = shop.W, u = (shop.dU0 + shop.dU1) / 2 - 2.6;
    const x = W.ax + W.tx * u + W.nx * 2.0, z = W.az + W.tz * u + W.nz * 2.0, h = Math.atan2(W.tx, W.tz);
    const v = this.v = Vehicles.spawn(type, x, z, h, { parked: true });
    if (!v) return;
    v.missionCar = true; v.mine = 'bike'; v.alarm = false; v.locked = false;
    HUD.toast(`Your ${v.t.name} is out on the sidewalk by the door`, 'money');
    HUD.hint('bike', IS_TOUCH ? 'On a bike: push the stick to pedal, Run to sprint (it uses your stamina).' : 'On a bike: W pedals, S brakes, A and D steer, Shift sprints out of the saddle (it uses your stamina). F gets off.');
  },
  update() {
    // (left far behind: it's back at the shop)
    const v = this.v;
    if (v && !v.removed && !v.isPlayer && d2(v.x, v.z, Player.x, Player.z) > 500 * 500) { v.remove(); this.v = null; }
  },
};
