// Node-only checks of the car physics (no browser)
import { readFileSync } from 'fs';
import vm from 'vm';
const core = readFileSync(new URL('../src/01_core.js', import.meta.url), 'utf8').replace(/^import .*$/gm, '');
const city = readFileSync(new URL('../src/02_city.js', import.meta.url), 'utf8');
const phys = readFileSync(new URL('../src/05c_carphysics.js', import.meta.url), 'utf8');
const ctx = { console, Math, matchMedia: undefined, window: {}, document: {}, localStorage: undefined, navigator: {} };
vm.createContext(ctx);
vm.runInContext(core.replace('const IS_TOUCH', 'var IS_TOUCH') + '\n' + city + '\n' + phys + '\n;this.VTYPES = VTYPES; this.carPhysics = carPhysics;', ctx);
const { VTYPES, carPhysics } = ctx;
const mk = (T) => ({ x: 0, z: 0, h: 0, vx: 0, vz: 0, w: 0, throttle: 0, steer: 0, handbrake: false, gear: 1, rpm: 900, shiftT: 0, axs: 0, ays: 0, onGround: true, inWater: 0, surfMu: 1, surfRoll: 0.012, assist: false });
const dt = 1 / 120;
const speed = c => Math.hypot(c.vx, c.vz);
const fwd = c => c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
for (const k of Object.keys(VTYPES)) {
  const T = VTYPES[k];
  let c = mk(T); c.throttle = 1;
  let t = 0, t100 = null, maxV = 0;
  for (; t < 40; t += dt) { carPhysics(c, T, dt); const s = speed(c); if (t100 === null && s >= 27.78) t100 = t; maxV = Math.max(maxV, s); }
  // braking from 100
  c = mk(T); c.vz = 27.78; c.gear = 3; c.throttle = -1;
  let dist = 0; let tb = 0;
  while (fwd(c) > 0.05 && tb < 10) { const z0 = c.z; carPhysics(c, T, dt); dist += c.z - z0; tb += dt; }
  // steady cornering at ~60 km/h with half steer
  c = mk(T); c.vz = 16.7; c.gear = 3; c.throttle = 0.35; c.steer = 0.5;
  let latMax = 0, wEnd = 0;
  for (let i = 0; i < 360; i++) { carPhysics(c, T, dt); latMax = Math.max(latMax, Math.abs(c.ays)); }
  const v60 = speed(c);
  // full lock at 100 km/h: understeer or spin?
  c = mk(T); c.vz = 27.78; c.gear = 4; c.throttle = 0.2; c.steer = 1;
  let yawDeg = 0; for (let i = 0; i < 240; i++) { carPhysics(c, T, dt); } yawDeg = Math.abs(c.h) * 57.3;
  const slipAng = Math.abs(Math.atan2(-c.vx * Math.cos(c.h) + c.vz * Math.sin(c.h), Math.abs(fwd(c)))) * 57.3;
  // handbrake turn at 50 km/h
  c = mk(T); c.vz = 13.9; c.gear = 2; c.steer = 1; c.handbrake = true;
  for (let i = 0; i < 120; i++) carPhysics(c, T, dt);
  const hbYaw = Math.abs(c.h) * 57.3;
  console.log(`${k.padEnd(12)} 0-100 ${t100 ? t100.toFixed(1) + 's' : '  -  '} top ${(maxV * 3.6).toFixed(0)} km/h (est ${(T.top * 3.6).toFixed(0)})  brake100 ${dist.toFixed(1)}m  corner60 lat ${latMax.toFixed(1)}m/s2 v ${(v60 * 3.6).toFixed(0)}  fullLock100 yaw ${yawDeg.toFixed(0)}° slip ${slipAng.toFixed(0)}°  hb50 yaw ${hbYaw.toFixed(0)}°`);
}
// low-speed jitter check: parked car with steer, no throttle
const T = VTYPES.sedan; const c = mk(T); c.steer = 1;
let maxW = 0; for (let i = 0; i < 600; i++) { carPhysics(c, T, dt); maxW = Math.max(maxW, Math.abs(c.w)); }
console.log('parked jitter: max yaw rate', maxW.toExponential(2), 'speed', speed(c).toExponential(2));
// reverse
const r = mk(T); r.throttle = -1; for (let i = 0; i < 240; i++) carPhysics(r, T, dt);
console.log('reverse 2s: speed', (fwd(r) * 3.6).toFixed(1), 'km/h gear', r.gear);
