// Node-only handling checks (no browser): how a car behaves under a keyboard driver at the limit.
// Run: node test/handling.mjs [type ...]   Prints one line per car, and with --check the V63 pass/fail lines.
import { readFileSync } from 'fs';
import vm from 'vm';
const core = readFileSync(new URL('../src/01_core.js', import.meta.url), 'utf8').replace(/^import .*$/gm, '');
const city = readFileSync(new URL('../src/02_city.js', import.meta.url), 'utf8');
const phys = readFileSync(new URL('../src/05c_carphysics.js', import.meta.url), 'utf8');
const ctx = { console, Math, matchMedia: undefined, window: {}, document: {}, localStorage: undefined, navigator: {} };
vm.createContext(ctx);
vm.runInContext(core.replace('const IS_TOUCH', 'var IS_TOUCH') + '\n' + city + '\n' + phys + '\n;this.VTYPES = VTYPES; this.carPhysics = carPhysics;', ctx);
const { VTYPES, carPhysics } = ctx;
const dt = 1 / 120;
const mk = (T, u = 0, gear = 1) => ({ x: 0, z: 0, h: 0, vx: 0, vz: u, w: 0, throttle: 0, steer: 0, handbrake: false, gear, rpm: 900, shiftT: 0, axs: 0, ays: 0, onGround: true, inWater: 0, surfMu: 1, surfRoll: 0.012, assist: true, fullLock: false });
const fwd = c => c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
const side = c => -c.vx * Math.cos(c.h) + c.vz * Math.sin(c.h);
const beta = c => Math.abs(Math.atan2(side(c), Math.max(Math.abs(fwd(c)), 0.5))) * 57.3;
// the keyboard's steering: eased toward the key (as in 12_input.js)
const ease = (s, tgt) => { const rate = tgt === 0 ? 7 : (Math.sign(tgt) !== Math.sign(s) ? 9 : 3.6); return s + Math.max(-rate * dt, Math.min(rate * dt, tgt - s)); };
// a good gear for a speed (the box would be in it after a moment)
const gearFor = (T, u) => { for (let g = 1; g <= T.gears.length; g++) { const rpm = u / T.wr * 60 / (Math.PI * 2) * T.gears[g - 1] * T.final; if (rpm < T.redline * 0.82) return g; } return T.gears.length; };
function run(k) {
  const T = VTYPES[k], out = { k };
  // 1. power out of a corner: 12 m/s, three quarters lock, full throttle for 3 s
  let c = mk(T, 12, gearFor(T, 12)), s = 0, mb = 0, spun = false;
  for (let t = 0; t < 3; t += dt) { s = ease(s, 0.75); c.steer = s; c.throttle = 1; carPhysics(c, T, dt); const b = beta(c); mb = Math.max(mb, b); if (b > 50) spun = true; }
  out.exit = { beta: +mb.toFixed(1), spun };
  // 2. a quick lane change at 40 m/s (144 km/h): left 0.35 s, right 0.35 s, let go; how far it slides and how it settles
  c = mk(T, 40, gearFor(T, 40)); s = 0; mb = 0; let wRes = 0, osc = 0, lastSign = 0;
  for (let t = 0; t < 4; t += dt) {
    const tgt = t < 0.35 ? 1 : t < 0.7 ? -1 : 0; s = ease(s, tgt); c.steer = s; c.throttle = 0.5; carPhysics(c, T, dt);
    mb = Math.max(mb, beta(c));
    if (t > 1.2) { const sg = Math.sign(c.w); if (Math.abs(c.w) > 0.02 && sg !== lastSign) { if (lastSign) osc++; lastSign = sg; } }
    if (t > 2.5) wRes = Math.max(wRes, Math.abs(c.w));
  }
  out.lane = { beta: +mb.toFixed(1), settle: +wRes.toFixed(3), osc };
  // 3. full throttle from a standstill: how long the driven wheels spin, and 0-100
  c = mk(T, 0, 1); let spin = 0, t100 = null;
  for (let t = 0; t < 8; t += dt) { c.throttle = 1; carPhysics(c, T, dt); if (t < 2 && (c.spinR > 0.15 || c.spinF > 0.15)) spin += dt; if (t100 === null && Math.hypot(c.vx, c.vz) >= 27.78) t100 = t; }
  out.launch = { spin: +spin.toFixed(2), t100: t100 && +t100.toFixed(2) };
  // 4. lift and turn in at 30 m/s (lift-off oversteer), then brake in the turn
  c = mk(T, 30, gearFor(T, 30)); s = 0; mb = 0;
  for (let t = 0; t < 2.5; t += dt) { s = ease(s, 0.8); c.steer = s; c.throttle = t < 1.2 ? 0 : -1; carPhysics(c, T, dt); mb = Math.max(mb, beta(c)); }
  out.trail = { beta: +mb.toFixed(1) };
  // 5. a fast sweeper: 45 m/s, 0.35 steer held, part throttle; does it hold its line
  c = mk(T, 45, gearFor(T, 45)); s = 0; mb = 0;
  for (let t = 0; t < 3; t += dt) { s = ease(s, 0.35); c.steer = s; c.throttle = 0.6; carPhysics(c, T, dt); mb = Math.max(mb, beta(c)); }
  out.sweep = { beta: +mb.toFixed(1), v: +(Math.hypot(c.vx, c.vz) * 3.6).toFixed(0) };
  // 6. the handbrake still swings the tail round at 50 km/h
  c = mk(T, 13.9, 2); c.steer = 1; c.handbrake = true;
  for (let i = 0; i < 120; i++) carPhysics(c, T, dt);
  out.hb = +(Math.abs(c.h) * 57.3).toFixed(0);
  // 7. full lock at 100 km/h for 2 s: turns (yaw) without spinning (slip)
  c = mk(T, 27.78, 4); s = 0;
  for (let i = 0; i < 240; i++) { s = ease(s, 1); c.steer = s; c.throttle = 0.2; carPhysics(c, T, dt); }
  out.lock = { yaw: +(Math.abs(c.h) * 57.3).toFixed(0), slip: +beta(c).toFixed(0) };
  return out;
}
const want = process.argv.slice(2).filter(a => !a.startsWith('--'));
const keys = want.length ? want : ['sedan', 'muscle', 'sports', 'suv', 'ssedan', 'coupe', 'super', 'ombra', 'hyper', 'orafo', 'interceptor'];
const res = {};
for (const k of keys) { const r = run(k); res[k] = r; console.log(`${k.padEnd(12)} exit β${String(r.exit.beta).padStart(5)}${r.exit.spun ? ' SPUN' : '     '}  lane β${String(r.lane.beta).padStart(5)} settle ${r.lane.settle.toFixed(3)} osc ${r.lane.osc}  launch spin ${r.launch.spin.toFixed(2)}s 0-100 ${r.launch.t100}s  trail β${String(r.trail.beta).padStart(5)}  sweep β${String(r.sweep.beta).padStart(4)} ${r.sweep.v}km/h  hb ${r.hb}°  lock yaw ${r.lock.yaw}° slip ${r.lock.slip}°`); }
if (process.argv.includes('--check')) {
  let pass = 0, n = 0;
  const ok = (name, cond, d) => { n++; if (cond) pass++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(d)}`); };
  const prem = ['ssedan', 'coupe', 'super', 'ombra', 'hyper', 'orafo'];
  for (const k of prem) {
    const r = res[k]; if (!r) continue;
    ok(`${k}: full throttle out of a corner, no spin (slip under 12°)`, !r.exit.spun && r.exit.beta < 12, r.exit);
    ok(`${k}: a quick lane change at 144 km/h, settled, no fishtail`, r.lane.beta < 6 && r.lane.settle < 0.05 && r.lane.osc <= 1, r.lane);
    ok(`${k}: launch with little wheelspin (under 0.4 s), quick 0-100`, r.launch.spin < 0.4 && r.launch.t100 < 4.8, r.launch);
    ok(`${k}: lift and brake in a fast turn, stays straight (slip under 10°)`, r.trail.beta < 10, r.trail);
    ok(`${k}: handbrake turn still swings round (over 70°)`, r.hb > 70, { hb: r.hb });
  }
  console.log(`HANDLING ${pass}/${n}`);
}
