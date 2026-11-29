// ============================================================
// Car physics: per-axle tyre model with weight transfer, engine & gearbox
// (pure math, no rendering, so it can be tested on its own)
// ============================================================
const GRAV = 9.81;
// L/Wd: body size; mass kg; drive F/R/A; fw: share of weight on the front axle; hcg: centre of mass height
// tq: peak engine torque (N m); gears/final: ratios; wr: wheel radius; mu: tyre grip; Bf/Br: tyre stiffness
// brake: braking in g; drag: aero drag (N per (m/s)^2); df: downforce; cyl: engine cylinders (sound)
const VTYPES = {
  compact: { name: 'Pip', style: 'hatch', L: 3.8, Wd: 1.74, mass: 1080, drive: 'F', fw: 0.62, hcg: 0.52, tq: 165, redline: 6800, gears: [3.45, 2.05, 1.42, 1.08, 0.86], final: 4.0, wr: 0.31, mu: 1.0, Bf: 9.5, Br: 10.5, rearGrip: 1.18, brake: 1.0, drag: 0.58, df: 0, steerMax: 0.62, cyl: 4 },
  sedan: { name: 'Meridian', style: 'sedan', L: 4.6, Wd: 1.86, mass: 1420, drive: 'F', fw: 0.6, hcg: 0.53, tq: 255, redline: 6500, gears: [3.3, 2.05, 1.45, 1.1, 0.88, 0.72], final: 3.7, wr: 0.34, mu: 1.02, Bf: 9.5, Br: 10.5, rearGrip: 1.14, brake: 1.0, drag: 0.6, df: 0, steerMax: 0.6, cyl: 4 },
  taxi: { name: 'Cab', style: 'sedan', L: 4.6, Wd: 1.86, mass: 1450, drive: 'F', fw: 0.6, hcg: 0.55, tq: 240, redline: 6300, gears: [3.3, 2.05, 1.45, 1.1, 0.88, 0.72], final: 3.7, wr: 0.34, mu: 1.0, Bf: 9.5, Br: 10.5, rearGrip: 1.14, brake: 0.95, drag: 0.62, df: 0, steerMax: 0.6, cyl: 4, colors: ['#f2c12e'], taxi: true },
  muscle: { name: 'Brawler', style: 'muscle', L: 4.9, Wd: 1.96, mass: 1600, drive: 'R', fw: 0.56, hcg: 0.5, tq: 560, redline: 6200, gears: [2.9, 1.95, 1.42, 1.1, 0.86], final: 3.4, wr: 0.36, mu: 1.0, Bf: 8.5, Br: 9.0, rearGrip: 1.06, brake: 1.0, drag: 0.56, df: 0, steerMax: 0.58, cyl: 8 },
  sports: { name: 'Vireo', style: 'sports', L: 4.4, Wd: 1.96, mass: 1320, drive: 'R', fw: 0.45, hcg: 0.45, tq: 480, redline: 7800, gears: [3.1, 2.15, 1.6, 1.25, 1.0, 0.82], final: 3.6, wr: 0.34, mu: 1.16, Bf: 11, Br: 11.5, rearGrip: 1.05, brake: 1.15, drag: 0.56, df: 0.32, steerMax: 0.56, cyl: 6, colors: ['#c0392b', '#f2efe6', '#1f2329', '#2f5dff', '#e8a33a', '#2a8a5a'] },
  van: { name: 'Haulmark', style: 'van', L: 5.3, Wd: 2.06, mass: 2250, drive: 'R', fw: 0.55, hcg: 0.78, tq: 330, redline: 5200, gears: [3.6, 2.2, 1.45, 1.0, 0.78], final: 3.9, wr: 0.38, mu: 0.92, Bf: 8, Br: 9, rearGrip: 1.16, brake: 0.85, drag: 0.85, df: 0, steerMax: 0.6, cyl: 6, colors: ['#f0f0ea', '#c8cbcf', '#2b4a6b', '#7a2a2a', '#3d5a3a'] },
  pickup: { name: 'Mule', style: 'pickup', L: 5.2, Wd: 2.0, mass: 1950, drive: 'R', fw: 0.58, hcg: 0.7, tq: 450, redline: 5600, gears: [3.4, 2.1, 1.45, 1.05, 0.8], final: 3.7, wr: 0.4, mu: 0.95, Bf: 8.5, Br: 9, rearGrip: 1.1, brake: 0.9, drag: 0.72, df: 0, steerMax: 0.6, cyl: 8 },
  police: { name: 'Cruiser', style: 'sedan', L: 4.8, Wd: 1.9, mass: 1650, drive: 'R', fw: 0.54, hcg: 0.52, tq: 500, redline: 6400, gears: [3.0, 2.0, 1.45, 1.12, 0.9, 0.74], final: 3.5, wr: 0.35, mu: 1.08, Bf: 10, Br: 10.5, rearGrip: 1.06, brake: 1.1, drag: 0.5, df: 0.05, steerMax: 0.6, cyl: 8, colors: ['#f3f3ef'], police: true },
  interceptor: { name: 'Interceptor', style: 'ssedan', L: 4.8, Wd: 1.92, mass: 1600, drive: 'A', fw: 0.52, hcg: 0.48, tq: 620, redline: 7400, gears: [3.1, 2.15, 1.6, 1.25, 1.0, 0.82], final: 3.5, wr: 0.35, mu: 1.16, Bf: 11, Br: 11.5, rearGrip: 1.04, brake: 1.15, drag: 0.5, df: 0.3, steerMax: 0.56, cyl: 8, colors: ['#1b2440'], police: true, tireW: 0.27 },
  // the top end: original designs in the hypercar, supercar, grand tourer, sport saloon and SUV classes
  hyper: { name: 'Vantor Apex', style: 'hyper', L: 4.6, Wd: 2.05, mass: 1650, drive: 'A', fw: 0.42, hcg: 0.42, tq: 980, redline: 7400, gears: [3.2, 2.25, 1.7, 1.33, 1.08, 0.9, 0.76], final: 3.4, wr: 0.36, mu: 1.24, Bf: 11.5, Br: 12, rearGrip: 1.06, brake: 1.3, drag: 0.44, df: 0.62, steerMax: 0.54, cyl: 12, tireW: 0.33, ohF: 0.92, ohR: 0.9, colors: ['#121315', '#1d2c4a', '#c6c9cd', '#6b1a1d', '#e9e9e6', '#2d5c7a'] },
  super: { name: 'Lucerna Vespra', style: 'super', L: 4.5, Wd: 2.0, mass: 1450, drive: 'R', fw: 0.42, hcg: 0.43, tq: 720, redline: 8500, gears: [3.1, 2.2, 1.65, 1.3, 1.05, 0.86, 0.72], final: 3.6, wr: 0.35, mu: 1.2, Bf: 11.5, Br: 12, rearGrip: 1.12, brake: 1.25, drag: 0.48, df: 0.45, steerMax: 0.55, cyl: 10, tireW: 0.31, ohF: 0.95, ohR: 0.92, colors: ['#b0161a', '#e8b21e', '#f4f4f1', '#121315', '#2a7a3a', '#2f5dff'] },
  ombra: { name: 'Ombra Taglio', style: 'wedge', L: 4.75, Wd: 2.08, mass: 1580, drive: 'A', fw: 0.43, hcg: 0.41, tq: 880, redline: 8700, gears: [3.1, 2.2, 1.68, 1.33, 1.08, 0.9, 0.76], final: 3.5, wr: 0.355, mu: 1.22, Bf: 11.5, Br: 12, rearGrip: 1.08, brake: 1.28, drag: 0.45, df: 0.55, steerMax: 0.54, cyl: 12, tireW: 0.32, ohF: 0.98, ohR: 0.9, colors: ['#0c0d0f', '#e8b21e', '#78cc2c', '#f06810', '#2c5af8', '#e9e9e6', '#58626e'], rimCols: [0xc9cdd2, 0x4a4e54, 0xc8a040, 0x2a2b2e] },
  orafo: { name: 'Orafo Filigrana', style: 'teardrop', L: 4.6, Wd: 2.04, mass: 1400, drive: 'R', fw: 0.44, hcg: 0.41, tq: 1060, redline: 7200, gears: [3.0, 2.15, 1.65, 1.3, 1.06, 0.88, 0.74], final: 3.3, wr: 0.36, mu: 1.24, Bf: 11.5, Br: 12, rearGrip: 1.1, brake: 1.32, drag: 0.43, df: 0.6, steerMax: 0.55, cyl: 12, tireW: 0.33, ohF: 0.95, ohR: 0.95, colors: ['#0e4a4a', '#121315', '#d4c49c', '#86582e', '#e9e4d6', '#560b17', '#184858'], rimCols: [0xc8a040, 0xc8a040, 0x2a2b2e, 0xc9cdd2] },
  coupe: { name: 'Halden Aurel', style: 'coupe', L: 4.9, Wd: 1.95, mass: 1850, drive: 'R', fw: 0.52, hcg: 0.5, tq: 680, redline: 6800, gears: [3.3, 2.15, 1.6, 1.25, 1.0, 0.8, 0.66], final: 3.3, wr: 0.36, mu: 1.1, Bf: 10, Br: 10.5, rearGrip: 1.06, brake: 1.15, drag: 0.5, df: 0.1, steerMax: 0.56, cyl: 12, tireW: 0.28, ohF: 0.92, ohR: 1.0, colors: ['#0f1a2b', '#43474d', '#e9e9e6', '#5a1a24', '#2f4a3a', '#b8a07a'] },
  ssedan: { name: 'Nordwerk Falke', style: 'ssedan', L: 4.85, Wd: 1.9, mass: 1750, drive: 'A', fw: 0.54, hcg: 0.5, tq: 650, redline: 7200, gears: [3.4, 2.2, 1.6, 1.25, 1.0, 0.82, 0.68], final: 3.4, wr: 0.35, mu: 1.12, Bf: 10.5, Br: 11, rearGrip: 1.05, brake: 1.15, drag: 0.5, df: 0.15, steerMax: 0.57, cyl: 8, tireW: 0.27, ohF: 0.9, ohR: 1.02, colors: ['#1c1e21', '#c6c9cd', '#1d2c4a', '#f4f4f1', '#6e737a', '#2d5c7a'] },
  suv: { name: 'Halden Ridge', style: 'suv', L: 4.95, Wd: 2.0, mass: 2300, drive: 'A', fw: 0.52, hcg: 0.72, tq: 600, redline: 6200, gears: [3.6, 2.3, 1.6, 1.2, 1.0, 0.8], final: 3.5, wr: 0.4, mu: 1.0, Bf: 9, Br: 9.5, rearGrip: 1.14, brake: 1.0, drag: 0.7, df: 0, steerMax: 0.58, cyl: 8, tireW: 0.28, ohF: 0.88, ohR: 1.0, colors: ['#1c1e21', '#e9e9e6', '#43474d', '#24344f', '#7b6a55', '#a7abb0'] },
  tactical: { name: 'Tactical Unit', style: 'suv', L: 4.95, Wd: 2.0, mass: 2600, drive: 'A', fw: 0.52, hcg: 0.72, tq: 680, redline: 6200, gears: [3.6, 2.3, 1.6, 1.2, 1.0, 0.8], final: 3.5, wr: 0.4, mu: 1.0, Bf: 9, Br: 9.5, rearGrip: 1.08, brake: 1.0, drag: 0.7, df: 0, steerMax: 0.58, cyl: 8, tireW: 0.28, ohF: 0.88, ohR: 1.0, colors: ['#15181d'], police: true, livery: 'tactical' },
  // the rest of the police fleet: patrol utility, an unmarked detective car, the K-9 unit, a supervisor's pickup,
  // the prisoner transport and crime scene vans, the armored rescue vehicle and two big trucks (command post, bomb squad)
  psuv: { name: 'Patrol Utility', style: 'suv', L: 5.05, Wd: 2.0, mass: 2150, drive: 'A', fw: 0.54, hcg: 0.7, tq: 520, redline: 6200, gears: [3.6, 2.3, 1.6, 1.2, 1.0, 0.8], final: 3.6, wr: 0.39, mu: 1.03, Bf: 9.5, Br: 10, rearGrip: 1.08, brake: 1.05, drag: 0.66, df: 0, steerMax: 0.6, cyl: 6, tireW: 0.27, ohF: 0.9, ohR: 1.0, colors: ['#f3f3ef'], police: true, livery: 'bw', rimCols: [0x2a2d33] },
  unmarked: { name: 'Detective Sedan', style: 'sedan', L: 4.9, Wd: 1.88, mass: 1720, drive: 'R', fw: 0.54, hcg: 0.52, tq: 470, redline: 6400, gears: [3.0, 2.0, 1.45, 1.12, 0.9, 0.74], final: 3.5, wr: 0.35, mu: 1.07, Bf: 10, Br: 10.5, rearGrip: 1.06, brake: 1.1, drag: 0.52, df: 0.05, steerMax: 0.6, cyl: 8, colors: ['#1c1e21', '#43474d', '#6e737a', '#1d2c4a', '#2a2c2e', '#5a5e63'], police: true, unmarked: true, rimCols: [0x3a3c40, 0x6a6d72] },
  k9: { name: 'K-9 Unit', style: 'suv', L: 5.05, Wd: 2.0, mass: 2250, drive: 'A', fw: 0.54, hcg: 0.7, tq: 520, redline: 6200, gears: [3.6, 2.3, 1.6, 1.2, 1.0, 0.8], final: 3.6, wr: 0.39, mu: 1.03, Bf: 9.5, Br: 10, rearGrip: 1.08, brake: 1.05, drag: 0.66, df: 0, steerMax: 0.6, cyl: 6, tireW: 0.27, ohF: 0.9, ohR: 1.0, colors: ['#f3f3ef'], police: true, livery: 'k9', rimCols: [0x2a2d33] },
  ppickup: { name: 'Patrol Pickup', style: 'pickup', L: 5.5, Wd: 2.02, mass: 2300, drive: 'A', fw: 0.58, hcg: 0.72, tq: 560, redline: 5800, gears: [3.4, 2.1, 1.45, 1.05, 0.8], final: 3.7, wr: 0.41, mu: 0.98, Bf: 8.5, Br: 9, rearGrip: 1.1, brake: 0.95, drag: 0.74, df: 0, steerMax: 0.6, cyl: 8, tireW: 0.28, colors: ['#f3f3ef'], police: true, livery: 'bw', rimCols: [0x2a2d33] },
  pvan: { name: 'Prisoner Transport', style: 'van', L: 5.9, Wd: 2.06, mass: 3200, drive: 'R', fw: 0.5, hcg: 0.85, tq: 420, redline: 5000, gears: [3.8, 2.3, 1.5, 1.0, 0.78], final: 4.1, wr: 0.39, mu: 0.92, Bf: 8, Br: 9, rearGrip: 1.08, brake: 0.85, drag: 0.9, df: 0, steerMax: 0.6, cyl: 8, ohR: 1.15, colors: ['#f3f3ef'], police: true, livery: 'transport', rimCols: [0x2a2d33] },
  csi: { name: 'Crime Scene Unit', style: 'van', L: 5.6, Wd: 2.06, mass: 2900, drive: 'R', fw: 0.52, hcg: 0.85, tq: 400, redline: 5000, gears: [3.8, 2.3, 1.5, 1.0, 0.78], final: 4.0, wr: 0.39, mu: 0.92, Bf: 8, Br: 9, rearGrip: 1.08, brake: 0.85, drag: 0.88, df: 0, steerMax: 0.6, cyl: 6, colors: ['#f3f3ef'], police: true, livery: 'csi', rimCols: [0x9a9fa6] },
  swat: { name: 'Armored Rescue', style: 'armored', L: 6.1, Wd: 2.55, mass: 7700, drive: 'A', fw: 0.56, hcg: 1.05, tq: 1300, redline: 3400, gears: [4.7, 2.9, 1.9, 1.4, 1.0, 0.74], final: 4.3, wr: 0.56, mu: 0.96, Bf: 7.5, Br: 8, rearGrip: 1.1, brake: 0.82, drag: 1.25, df: 0, steerMax: 0.6, cyl: 8, tireW: 0.37, ohF: 0.95, ohR: 1.3, colors: ['#1a2238'], police: true, livery: 'swat', armor: 0.35, rimCols: [0x1c1e22] },
  command: { name: 'Mobile Command', style: 'boxtruck', L: 9.4, Wd: 2.55, mass: 11500, drive: 'R', fw: 0.42, hcg: 1.4, tq: 1400, redline: 2800, gears: [5.2, 3.2, 2.1, 1.5, 1.1, 0.85], final: 4.6, wr: 0.5, mu: 0.9, Bf: 7, Br: 7.5, rearGrip: 1.12, brake: 0.72, drag: 1.6, df: 0, steerMax: 0.64, cyl: 6, tireW: 0.32, ohF: 1.15, ohR: 2.45, colors: ['#f3f3ef'], police: true, livery: 'command', extras: 'command', rimCols: [0x9a9fa6] },
  bomb: { name: 'Bomb Squad', style: 'boxtruck', L: 8.2, Wd: 2.5, mass: 9800, drive: 'R', fw: 0.44, hcg: 1.35, tq: 1300, redline: 2900, gears: [5.2, 3.2, 2.1, 1.5, 1.1, 0.85], final: 4.5, wr: 0.48, mu: 0.9, Bf: 7, Br: 7.5, rearGrip: 1.12, brake: 0.74, drag: 1.5, df: 0, steerMax: 0.64, cyl: 6, tireW: 0.32, ohF: 1.1, ohR: 2.0, colors: ['#1a2238'], police: true, livery: 'bomb', extras: 'bomb', rimCols: [0x9a9fa6] },
};
// the army's wheeled fleet: a light utility truck, an MRAP, the 6x6 cargo truck, an 8x8 fuel tanker and the 8x8 APC
const MIL_COLORS = ['#4b5232', '#565a3a', '#4a4e34'];
Object.assign(VTYPES, {
  mutt: { name: 'Utility 4x4', style: 'mutt', L: 4.85, Wd: 2.18, mass: 3400, drive: 'A', fw: 0.56, hcg: 0.86, tq: 720, redline: 3600, gears: [3.1, 1.8, 1.3, 1.0, 0.75], final: 3.9, wr: 0.46, mu: 1.0, Bf: 8, Br: 8.5, rearGrip: 1.1, brake: 0.85, drag: 0.95, df: 0, steerMax: 0.6, cyl: 8, tireW: 0.33, ohF: 0.78, ohR: 0.95, colors: MIL_COLORS, mil: true, camo: true, extras: 'mutt', rimCols: [0x3a3c30], armor: 0.6 },
  mrap: { name: 'MRAP', style: 'mrap', L: 6.4, Wd: 2.5, mass: 14000, drive: 'A', fw: 0.55, hcg: 1.3, tq: 1650, redline: 2600, gears: [4.8, 2.8, 1.8, 1.3, 1.0, 0.8], final: 4.6, wr: 0.6, mu: 0.95, Bf: 7, Br: 7.5, rearGrip: 1.1, brake: 0.72, drag: 1.6, df: 0, steerMax: 0.58, cyl: 6, tireW: 0.4, ohF: 1.05, ohR: 1.25, colors: ['#a89a76', '#4b5232'], mil: true, camo: true, extras: 'mrap', armor: 0.22, rimCols: [0x3a3c30] },
  cargo6: { name: 'Cargo Truck 6x6', style: 'cargo6', L: 7.4, Wd: 2.44, mass: 10500, drive: 'A', fw: 0.42, hcg: 1.3, tq: 1400, redline: 2700, gears: [5.6, 3.3, 2.1, 1.5, 1.1, 0.85], final: 4.8, wr: 0.56, mu: 0.92, Bf: 7, Br: 7.5, rearGrip: 1.12, brake: 0.72, drag: 1.5, df: 0, steerMax: 0.6, cyl: 6, tireW: 0.38, axles: [2.55, -1.25, -2.6], colors: MIL_COLORS, mil: true, camo: true, extras: 'cargo', rimCols: [0x3a3c30] },
  tanker8: { name: 'Fuel Tanker 8x8', style: 'tanker8', L: 10.2, Wd: 2.44, mass: 20000, drive: 'A', fw: 0.5, hcg: 1.4, tq: 2100, redline: 2400, gears: [6.0, 3.6, 2.3, 1.6, 1.15, 0.86], final: 5.0, wr: 0.6, mu: 0.9, Bf: 6.5, Br: 7, rearGrip: 1.12, brake: 0.68, drag: 1.8, df: 0, steerMax: 0.55, cyl: 8, tireW: 0.4, axles: [3.7, 2.3, -2.4, -3.8], steerAxles: 2, colors: MIL_COLORS, mil: true, camo: true, extras: 'tanker', rimCols: [0x3a3c30] },
  mlrs: { name: 'Rocket Launcher', style: 'cargo6', L: 7.4, Wd: 2.44, mass: 12500, drive: 'A', fw: 0.42, hcg: 1.35, tq: 1400, redline: 2700, gears: [5.6, 3.3, 2.1, 1.5, 1.1, 0.85], final: 4.8, wr: 0.56, mu: 0.92, Bf: 7, Br: 7.5, rearGrip: 1.12, brake: 0.72, drag: 1.5, df: 0, steerMax: 0.6, cyl: 6, tireW: 0.38, axles: [2.55, -1.25, -2.6], colors: MIL_COLORS, mil: true, camo: true, extras: 'flatbed', turret: 'mlrs', rimCols: [0x3a3c30] },
  apc8: { name: 'APC 8x8', style: 'apc8', L: 6.95, Wd: 2.72, mass: 18000, drive: 'A', fw: 0.52, hcg: 1.2, tq: 1950, redline: 2600, gears: [5.4, 3.2, 2.1, 1.5, 1.1, 0.85], final: 4.8, wr: 0.58, mu: 0.96, Bf: 7, Br: 7.5, rearGrip: 1.1, brake: 0.76, drag: 1.5, df: 0, steerMax: 0.5, cyl: 8, tireW: 0.4, axles: [2.25, 1.0, -1.1, -2.35], steerAxles: 2, colors: MIL_COLORS, mil: true, camo: true, extras: 'apc', armor: 0.15, rimCols: [0x3a3c30] },
});
// tracked armor: a main battle tank and an infantry fighting vehicle (gears are only there for the engine note)
const TRACK_DUMMY = { tq: 3000, redline: 3000, gears: [4, 2.5, 1.6, 1.1, 0.8], final: 4, wr: 0.42, mu: 1.0, Bf: 6, Br: 6, rearGrip: 1, brake: 1, drag: 2.5, df: 0, steerMax: 0.5, drive: 'A', fw: 0.5 };
Object.assign(VTYPES, {
  tank: Object.assign({}, TRACK_DUMMY, { name: 'Main Battle Tank', style: 'tankHull', L: 7.9, Wd: 3.66, mass: 62000, hcg: 1.2, cyl: 12, tracked: true, vmax: 18, vrev: 7, acc: 2.4, dec: 6.5, turn: 0.72, turnAcc: 2.2, axles: [2.6, -2.6], colors: ['#8a8466', '#5a5c40'], mil: true, camo: true, armor: 0.04, turret: 'mbt', ohF: 1.35, ohR: 1.35 }),
  spg: Object.assign({}, TRACK_DUMMY, { name: 'Self-Propelled Howitzer', style: 'tankHull', L: 7.6, Wd: 3.5, mass: 39000, hcg: 1.3, cyl: 8, tracked: true, vmax: 16, vrev: 6, acc: 2.2, dec: 6, turn: 0.75, turnAcc: 2.2, axles: [2.4, -2.4], colors: ['#8a8466', '#5a5c40'], mil: true, camo: true, armor: 0.1, turret: 'spg', ohF: 1.35, ohR: 1.35 }),
  ifv: Object.assign({}, TRACK_DUMMY, { name: 'IFV', style: 'ifvHull', L: 6.55, Wd: 3.4, mass: 30000, hcg: 1.25, cyl: 8, tracked: true, vmax: 17, vrev: 7, acc: 2.8, dec: 7, turn: 0.85, turnAcc: 2.6, axles: [2.1, -2.1], colors: ['#8a8466', '#5a5c40'], mil: true, camo: true, armor: 0.08, turret: 'ifv', ohF: 1.15, ohR: 1.15 }),
});
// aircraft: the post's utility, attack and heavy-lift helicopters, its fighter, and the police helicopter on the
// station's pad. The engine numbers are only there for the generic code; they fly on airPhysics.
// rotorR: main rotor radius; vmax: top speed (m/s); climb/sink: vertical rates; yawRate: pedal turn rate
const AIR_DUMMY = { tq: 2000, redline: 6000, gears: [1], final: 1, wr: 0.36, mu: 1.0, Bf: 6, Br: 6, rearGrip: 1, brake: 1, drag: 2, df: 0, steerMax: 0.4, drive: 'A', fw: 0.5, hcg: 1.4, cyl: 6 };
Object.assign(VTYPES, {
  uh: Object.assign({}, AIR_DUMMY, { name: 'Utility Helicopter', style: 'air', air: 'heli', L: 15.6, Wd: 2.5, mass: 7400, colors: ['#4a4e3c'], mil: true, rotorR: 8.1, vmax: 74, climb: 11, sink: 9, yawRate: 1.1, maxPitch: 0.3, maxRoll: 0.42, armor: 0.7 }),
  ah: Object.assign({}, AIR_DUMMY, { name: 'Attack Helicopter', style: 'air', air: 'heli', L: 15.4, Wd: 1.7, mass: 6800, colors: ['#3b4133'], mil: true, rotorR: 7.3, vmax: 82, climb: 12, sink: 10, yawRate: 1.35, maxPitch: 0.34, maxRoll: 0.5, armor: 0.45, turret: 'chin', rockets: true }),
  ch: Object.assign({}, AIR_DUMMY, { name: 'Heavy-Lift Helicopter', style: 'air', air: 'heli', L: 15.6, Wd: 3.8, mass: 15000, colors: ['#4a4e3c'], mil: true, rotorR: 9.1, vmax: 66, climb: 8, sink: 7, yawRate: 0.75, maxPitch: 0.24, maxRoll: 0.3, armor: 0.7, tandem: true }),
  fj: Object.assign({}, AIR_DUMMY, { name: 'Fighter Jet', style: 'air', air: 'jet', L: 15.4, Wd: 2.2, mass: 12000, colors: ['#7c848c'], mil: true, vmax: 205, vmil: 165, thrust: 7.5, stall: 56, rotate: 68, turnRate: 1.05, armor: 0.6, missiles: true }),
  pheli: Object.assign({}, AIR_DUMMY, { name: 'Police Helicopter', style: 'air', air: 'heli', L: 11.6, Wd: 2.0, mass: 2400, colors: ['#f3f3ef'], policeAir: true, rotorR: 5.4, vmax: 68, climb: 10, sink: 9, yawRate: 1.5, maxPitch: 0.32, maxRoll: 0.5 }),
  // your own helicopter, on the pad at the house: the same light twin in gloss black with a champagne stripe, a
  // touch quicker without the police kit (the paint colour stays white: the scheme is in the model's colours)
  privheli: Object.assign({}, AIR_DUMMY, { name: 'Executive Helicopter', style: 'air', air: 'heli', L: 11.6, Wd: 2.0, mass: 2250, colors: ['#ffffff'], exec: true, rotorR: 5.4, vmax: 72, climb: 10.5, sink: 9, yawRate: 1.5, maxPitch: 0.32, maxRoll: 0.5 }),
  // V175: a single-engine floatplane: takes off from and lands on the water (anywhere deep enough), no wheels: on land
  // it just scrapes. Slow, forgiving, no guns
  seaplane: Object.assign({}, AIR_DUMMY, { name: 'Bayhopper Floatplane', style: 'air', air: 'jet', L: 10.4, Wd: 2.0, mass: 1700, colors: ['#f2efe6'], civ: true, floats: true, prop: true, vmax: 64, vmil: 52, thrust: 3.7, stall: 23, rotate: 27, turnRate: 0.75, authV: 42, redline: 2800, cyl: 6 }),
});
// the city's ambulances and fire engines (Emergency, in 10l_emergency.js, sends them out): a high-roofed van in
// white with a red band, and a red engine with a ladder on top. ems: which service (their own lights and lettering)
VTYPES.ambulance = { name: 'Ambulance', style: 'van', L: 5.9, Wd: 2.1, mass: 3500, drive: 'R', fw: 0.52, hcg: 0.86, tq: 470, redline: 5200, gears: [3.8, 2.3, 1.5, 1.0, 0.78], final: 4.0, wr: 0.39, mu: 0.95, Bf: 8, Br: 9, rearGrip: 1.08, brake: 0.9, drag: 0.85, df: 0, steerMax: 0.6, cyl: 8, colors: ['#f4f4f0'], ems: 'ambulance', livery: 'ambulance', rimCols: [0x9a9fa6] };
VTYPES.firetruck = { name: 'Fire Engine', style: 'boxtruck', L: 9.6, Wd: 2.5, mass: 16500, drive: 'R', fw: 0.45, hcg: 1.3, tq: 1500, redline: 2600, gears: [5.2, 3.2, 2.1, 1.5, 1.1, 0.85], final: 4.6, wr: 0.5, mu: 0.9, Bf: 7, Br: 7.5, rearGrip: 1.12, brake: 0.76, drag: 1.5, df: 0, steerMax: 0.64, cyl: 6, tireW: 0.32, ohF: 1.2, ohR: 2.5, colors: ['#b3121b'], ems: 'fire', livery: 'fire', extras: 'engine', rimCols: [0xc9cdd2] };
// the sanitation department's garbage truck: a rear loader in green and white (Garbage, in 10m_work.js)
VTYPES.garbage = { name: 'Garbage Truck', style: 'boxtruck', L: 9.2, Wd: 2.5, mass: 15000, drive: 'R', fw: 0.45, hcg: 1.3, tq: 1400, redline: 2600, gears: [5.2, 3.2, 2.1, 1.5, 1.1, 0.85], final: 4.8, wr: 0.5, mu: 0.9, Bf: 7, Br: 7.5, rearGrip: 1.12, brake: 0.74, drag: 1.6, df: 0, steerMax: 0.64, cyl: 6, tireW: 0.32, ohF: 1.2, ohR: 2.4, colors: ['#2c6a3c'], livery: 'garbage', extras: 'garbage', rimCols: [0x9a9fa6] };
// the parcel companies' vans: Cobalt Parcel's brown ones, Quayside Express's white ones (Deliveries)
VTYPES.parcel = Object.assign({}, VTYPES.van, { name: 'Parcel Van', L: 5.6, colors: ['#4e3420'], livery: 'parcel', rimCols: [0x2a2d33] });
VTYPES.courier = Object.assign({}, VTYPES.van, { name: 'Courier Van', L: 5.6, colors: ['#f2f0ea'], livery: 'quay', rimCols: [0x9a9fa6] });
// the tow trucks (10ze_tow.js): a wrecker on a heavy pickup chassis, the boom over the bed and the wheel-lift
// folded under the tail (fitted per truck); white, yellow or red
VTYPES.tow = Object.assign({}, VTYPES.pickup, { name: 'Wrecker', L: 5.8, Wd: 2.06, mass: 3100, tq: 640, wr: 0.42, tireW: 0.28, steerMax: 0.58, colors: ['#f2f0ea', '#f2f0ea', '#f2c21c', '#c8261e', '#2a2c30'], rimCols: [0x2a2d33], wrecker: true });
// the city bus: a low-floor twelve-metre bus on the transit lines (built by buildBusModel)
VTYPES.bus = { name: 'City Bus', style: 'bus', L: 11.8, Wd: 2.55, mass: 12500, drive: 'R', fw: 0.4, hcg: 1.2, tq: 1350, redline: 2600, gears: [4.6, 2.8, 1.8, 1.3, 1.0, 0.8], final: 4.8, wr: 0.5, mu: 0.92, Bf: 7, Br: 7.5, rearGrip: 1.12, brake: 0.78, drag: 1.7, df: 0, steerMax: 0.68, cyl: 6, tireW: 0.3, ohF: 2.55, ohR: 3.2, colors: ['#f3f3ef'], bus: true, rimCols: [0x9a9fa6] };
// motorcycles: a police touring bike and a civilian street bike (single track on the car model; see 06e_moto)
const MOTO_BASE = { L: 2.45, Wd: 0.95, drive: 'R', fw: 0.48, hcg: 0.62, redline: 8500, gears: [2.6, 1.9, 1.5, 1.25, 1.07, 0.92], final: 5.0, wr: 0.33, mu: 1.12, Bf: 9, Br: 9.5, rearGrip: 1.04, brake: 1.05, drag: 0.3, df: 0, steerMax: 0.42, cyl: 2, tireW: 0.17, ohF: 0.42, ohR: 0.42, moto: true };
VTYPES.pmoto = Object.assign({}, MOTO_BASE, { name: 'Police Motorcycle', style: 'moto', mass: 420, tq: 150, colors: ['#f3f3ef'], police: true, rimCols: [0x2a2d33] });
VTYPES.moto = Object.assign({}, MOTO_BASE, { name: 'Strada', style: 'moto', mass: 300, tq: 118, Wd: 0.8, colors: ['#c0392b', '#141416', '#2f5dff', '#e8a33a', '#f2efe6', '#2a8a5a'] });
// (V169) the Rust Saints' choppers: long raked forks, high bars, low and heavy, a big slow twin
VTYPES.chopper = Object.assign({}, MOTO_BASE, { name: 'Ironhorse 1200', style: 'moto', chopper: true, L: 2.7, Wd: 0.92, ohF: 0.3, ohR: 0.4, mass: 340, tq: 150, redline: 6000, gears: [2.4, 1.7, 1.3, 1.05, 0.88], final: 4.4, steerMax: 0.34, hcg: 0.56, colors: ['#141416', '#5a1a14', '#2a2c30', '#3a2a1a', '#6a5a48'] });
// (V167) a dirt bike: light, tall, short-geared, knobblies that grip on grass, dirt and sand (06_vehicles.js: offroad)
VTYPES.dirtbike = Object.assign({}, MOTO_BASE, { name: 'Ridgeback 250', style: 'moto', dirt: true, offroad: true, L: 2.15, ohF: 0.27, ohR: 0.27, Wd: 0.78, mass: 150, tq: 62, wr: 0.36, redline: 11000, gears: [3.1, 2.3, 1.8, 1.45, 1.22], final: 5.8, mu: 1.08, steerMax: 0.52, hcg: 0.7, colors: ['#e8701c', '#2f6fd8', '#e8d21c', '#1c9a4a', '#d81c2a'] });
// (V178) bicycles: on the motorcycles' single track, but you're the engine (06i_bicycle.js): a BMX and a road bike
VTYPES.bmx = Object.assign({}, MOTO_BASE, { name: 'Kicker BMX', style: 'moto', pedal: true, bmx: true, L: 1.5, Wd: 0.62, ohF: 0.25, ohR: 0.25, wr: 0.25, mass: 85, tq: 2.1, redline: 6000, gears: [2.4, 1.8, 1.4], final: 14.3, drag: 0.32, mu: 1.0, Bf: 6, Br: 6.5, brake: 0.85, steerMax: 0.62, hcg: 0.75, cyl: 1, tireW: 0.055, colors: ['#e8323a', '#2f5dff', '#141416', '#f2c12e', '#2bd17a', '#f2efe6'] });
VTYPES.roadbike = Object.assign({}, MOTO_BASE, { name: 'Vela Road Bike', style: 'moto', pedal: true, L: 1.68, Wd: 0.45, ohF: 0.34, ohR: 0.34, wr: 0.34, mass: 88, tq: 2.4, redline: 6000, gears: [3.0, 2.3, 1.8, 1.45, 1.2, 1.0], final: 15.3, drag: 0.42, mu: 1.0, Bf: 6, Br: 6.5, brake: 0.85, steerMax: 0.45, hcg: 0.8, cyl: 1, tireW: 0.03, colors: ['#f2efe6', '#141416', '#c41e1e', '#1e56c4', '#2a8a7a', '#e8a33a'] });
// (V192: a rental e-scooter: one gear, governed to about 25 km/h, stood on: 10zzy_scooters.js)
VTYPES.escooter = Object.assign({}, MOTO_BASE, { name: 'Zipp E-Scooter', style: 'moto', scoot: true, L: 1.12, Wd: 0.5, ohF: 0.1, ohR: 0.1, wr: 0.1, mass: 90, tq: 2.0, redline: 6000, gears: [1.0], final: 9.0, drag: 0.4, mu: 0.95, Bf: 5.5, Br: 6, brake: 0.8, steerMax: 0.6, hcg: 0.95, cyl: 1, tireW: 0.06, colors: ['#7ad62b'] });
// (V203: a quad bike, on the motorcycles' code for the helmet and the crash but four-wheeled and flat: no lean. Knobblies
// that grip off the road like the dirt bike's, a little loose on tarmac, about 75 km/h flat out: 10zzzb_quads.js)
VTYPES.quad = Object.assign({}, MOTO_BASE, { name: 'Burro 450', style: 'moto', quad: true, dirt: true, offroad: true, L: 2.0, Wd: 1.18, ohF: 0.37, ohR: 0.38, mass: 300, fw: 0.44, hcg: 0.62, tq: 30, wr: 0.29, redline: 8000, gears: [2.9, 2.0, 1.5, 1.2], final: 9.6, drag: 0.5, mu: 0.92, Bf: 10.5, Br: 10, rearGrip: 0.96, brake: 0.95, steerMax: 0.55, cyl: 1, tireW: 0.25, colors: ['#c8261e', '#e8a01c', '#2f6a3a', '#1e4fa8', '#d8d2c4', '#1c1e21'] });
// boats: the harbor patrol's boat and a speedboat, moored off the beach (see Boat in 06e_moto)
const BOAT_BASE = { tq: 900, redline: 5000, gears: [1], final: 1, wr: 0.3, mu: 1, Bf: 6, Br: 6, rearGrip: 1, brake: 1, drag: 1, df: 0, steerMax: 0.4, drive: 'R', fw: 0.5, hcg: 0.8, cyl: 8, boat: true };
VTYPES.pboat = Object.assign({}, BOAT_BASE, { name: 'Harbor Patrol Boat', style: 'boat', L: 9.4, Wd: 2.9, mass: 5200, thrust: 6.2, dragQ: 0.017, turn: 0.75, vmax: 19, colors: ['#f3f3ef'], police: true, policeBoat: true });
VTYPES.speedboat = Object.assign({}, BOAT_BASE, { name: 'Speedboat', style: 'boat', L: 6.8, Wd: 2.3, mass: 1700, thrust: 7.5, dragQ: 0.0135, turn: 0.95, vmax: 24, colors: ['#f3f3ef', '#c0392b', '#1d2c4a', '#e8a33a'] });
// the marina's boats (V54): a fishing boat, a cabin cruiser, a motor yacht, a sailboat (bodies in 06h_boats.js)
const BOAT_KINDS = {
  fisher: { name: 'Brackwater 24 Fisherman', style: 'boat', L: 7.4, Wd: 2.5, mass: 2300, thrust: 7.0, dragQ: 0.014, turn: 0.9, vmax: 22, colors: ['#f3f3ef', '#cfe0ea', '#1d2c4a', '#3a5a3a'], fb: 1.0 },
  cruiser: { name: 'Larkhaven 36 Cruiser', style: 'boat', L: 11.2, Wd: 3.7, mass: 7600, thrust: 5.8, dragQ: 0.016, turn: 0.62, vmax: 17, colors: ['#f3f3ef', '#1d2c4a', '#c8ccd0', '#2a2a2e'], fb: 1.45 },
  yacht: { name: 'Solenne 58 Motor Yacht', style: 'boat', L: 17.5, Wd: 4.9, mass: 26000, thrust: 4.8, dragQ: 0.017, turn: 0.42, vmax: 14.5, colors: ['#f3f3ef', '#1d2c4a', '#2a2a2e', '#d8d4cc'], fb: 1.9 },
  sail: { name: 'Halyard 33 Sloop', style: 'boat', L: 10.2, Wd: 3.3, mass: 5200, thrust: 3.4, dragQ: 0.02, turn: 0.55, vmax: 8.5, colors: ['#f3f3ef', '#1d2c4a', '#7a1a20', '#2a5a7a'], fb: 1.15 },
};
for (const [k, o] of Object.entries(BOAT_KINDS)) VTYPES['b_' + k] = Object.assign({}, BOAT_BASE, o, { boatKind: k });
// (V69) a jet ski, rented by the hour on Sandline beach: small, quick, nimble; ridden astride (body: 06h_boats.js)
VTYPES.jetski = Object.assign({}, BOAT_BASE, { name: 'Wavecat', style: 'boat', L: 3.2, Wd: 1.18, mass: 380, thrust: 9.5, dragQ: 0.026, turn: 1.75, vmax: 20, steerMax: 0.5, jetski: true, colors: ['#f2c21c', '#e8201c', '#2c6cff', '#f2efe6', '#1aa8c8', '#38e048'] });
// (V153) an airboat, hired at Gator Hole Camp in the Glades or at the airboat dock on Sandline's west end: a flat
// aluminium hull, the driver up on a high seat, a caged aircraft propeller blowing it along. It skims over the sawgrass
// and the mud as well as water (Boat.step); loud (body: 06h_boats.js)
VTYPES.airboat = Object.assign({}, BOAT_BASE, { name: 'Swamp Runner', style: 'boat', L: 4.8, Wd: 2.2, mass: 650, thrust: 8.0, dragQ: 0.03, turn: 1.15, vmax: 21, steerMax: 0.5, airboat: true, cyl: 6, redline: 3000, colors: ['#c8ccd0', '#2f5a3c', '#c89a2a', '#1d2c4a', '#8a2a24', '#3a3d40'] });
// the post's airfield crash tender: the big 8x8 with a water tank instead of fuel, in fire-engine red
VTYPES.arff = Object.assign({}, VTYPES.tanker8, { name: 'Crash Tender', colors: ['#b81c20'], mil: false, camo: false, rimCols: [0xc8ccd0] });
// the city's marked units are black-and-white: dark lower panels, white doors and roof
for (const k of ['police', 'psuv', 'k9', 'ppickup', 'interceptor']) VTYPES[k].twoTone = true;
VTYPES.police.livery = 'bw'; VTYPES.interceptor.livery = 'bwDark';
const CIVIC_TYPES = ['compact', 'compact', 'sedan', 'sedan', 'sedan', 'muscle', 'sports', 'van', 'pickup', 'taxi'];
// (V63) the expensive cars' electronics, 0 to 1: traction control, brakes that know you're turning, stability
// control. The money buys a car that's easy at the limit; the cheap ones are as they were.
for (const [k, p] of Object.entries({ suv: 0.6, sports: 0.7, ssedan: 1, coupe: 1, super: 1, ombra: 1, hyper: 1, orafo: 1, interceptor: 1 })) VTYPES[k].prem = p;

// a car's weight on its wheels (N)
const W0 = T => T.mass * GRAV;
function torqueCurve(n) {
  if (n < 0.15) return 0.55 + n;
  if (n < 0.65) return 0.7 + (n - 0.15) * 0.6;
  return 1.0 - (n - 0.65) * 0.75;
}
// lateral tyre curve: peaks around 7-8 degrees of slip and keeps most of its grip beyond, so slides stay catchable
const pac = (a, B) => Math.sin(1.45 * Math.atan(B * 1.4 * a));

// highest speed where top-gear drive force still beats drag + rolling resistance
function estimateTop(T) {
  const top = T.gears.length;
  let best = 0;
  for (let v = 5; v < 120; v += 0.5) {
    let f = 0;
    for (let g = 0; g < top; g++) {
      const rpm = v / T.wr * 60 / TAU * T.gears[g] * T.final;
      if (rpm > T.redline) continue;
      f = Math.max(f, T.tq * torqueCurve(rpm / T.redline) * T.gears[g] * T.final * 0.86 / T.wr);
    }
    if (f > T.drag * v * v + 0.012 * T.mass * GRAV) best = v;
  }
  return best;
}
for (const k of Object.keys(VTYPES)) {
  const t = VTYPES[k];
  t.key = k;
  t.ohF = t.ohF || 0.78; t.ohR = t.ohR || 0.78;  // overhangs: bumper to axle
  // several axles: the steering ones make the front of the bicycle model, the rest (a tandem) the rear
  if (t.axles) {
    const ax = t.axles.slice().sort((a, b) => a - b), ns = t.steerAxles || 1;
    const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
    t.ohF = t.L / 2 - mean(ax.slice(ax.length - ns)); t.ohR = t.L / 2 + mean(ax.slice(0, ax.length - ns));
  }
  t.tireW = t.tireW || 0.24;
  t.wbase = t.L - t.ohF - t.ohR;
  t.b = t.fw * t.wbase;          // centre of mass to rear axle
  t.a = t.wbase - t.b;           // centre of mass to front axle
  t.I = t.mass * (t.L * t.L + t.Wd * t.Wd) / 12;
  t.mo = (t.L / 2 - t.ohR) - t.b; // model centre relative to the centre of mass (along forward)
  t.rev = 3.3;
  t.top = estimateTop(t);
}

// surface under a point: grip & rolling resistance
const SURF = { road: { mu: 1.0, roll: 0.012, bump: 0 }, grass: { mu: 0.72, roll: 0.03, bump: 0.6 }, sand: { mu: 0.58, roll: 0.06, bump: 0.9 }, concrete: { mu: 0.95, roll: 0.014, bump: 0.1 }, dirt: { mu: 0.76, roll: 0.035, bump: 0.7 } };
function surfaceAt(x, z) {
  if (typeof inBaseArea === 'function' && inBaseArea(x, z) && x < -64) return baseSurface(x, z);
  if (typeof onRoad === 'function' && onRoad(x, z)) return SURF.road;
  // (V208: the Mud Pit)
  if (typeof MudPit !== 'undefined' && MudPit.site && MudPit.at(x, z)) return SURF.mud;
  // (V167: Coyote Ridge's slopes are dirt and grass, not the beach's sand)
  if (x < -360 && z > 975 && z < 1480 && typeof nearRidge === 'function' && nearRidge(x, z) && ridgeGround(x, z) > WATER_Y + 1.2) return SURF.dirt;
  if (z > SEA_Z + HR + SW && x < JX0) return SURF.sand;
  if (x < -HR - SW || z < -HR - SW) return SURF.grass;
  if (x > PARK.x0 && x < PARK.x1 && z > PARK.z0 && z < PARK.z1) return SURF.grass;
  if (typeof STADIUM !== 'undefined' && Math.abs(x - STADIUM.cx) < STADIUM.in.hx && Math.abs(z - STADIUM.cz) < STADIUM.in.hz) return SURF.grass;
  if (x >= 0 && z >= 0 && x < W && z < H) {
    const d = DMAP[Math.floor(z / P)][Math.floor(x / P)];
    if (d === 'N') {
      // houses sit on lawns, but the sidewalk ring is paved
      const lx = x - Math.floor(x / P) * P, lz = z - Math.floor(z / P) * P;
      if (lx > HR + SW && lx < P - HR - SW && lz > HR + SW && lz < P - HR - SW) return SURF.grass;
    }
  }
  return SURF.concrete;
}

// One physics step for a car. `c` holds the state and controls, `T` its type.
function carPhysics(c, T, dt) {
  const sh = Math.sin(c.h), ch = Math.cos(c.h);
  let u = c.vx * sh + c.vz * ch;          // forward speed
  const v = -c.vx * ch + c.vz * sh;       // sideways speed (to the right)
  // ---- controls: one pedal axis becomes gas / brake / reverse like an automatic ----
  let gas = 0, brake = 0, wantRev = false;
  const thr = c.dead ? 0 : c.throttle;
  // (rolling the wrong way: brake right down to a stop before driving off the other way)
  if (thr > 0.02) { if (u < -0.8 || (c.gear < 0 && u < -0.05)) brake = thr; else gas = thr; }
  else if (thr < -0.02) { if (u > 0.8 || (c.gear > 0 && u > 0.05)) brake = -thr; else { gas = -thr; wantRev = true; } }
  if (c.dead) brake = 0.5;
  const hb = c.dead || c.handbrake;
  if (wantRev && u < 0.6) c.gear = -1;
  else if (!wantRev && c.gear === -1 && u > -0.6) c.gear = 1;
  if (!c.gear) c.gear = 1;
  // ---- engine & automatic gearbox ----
  const ratio = c.gear > 0 ? T.gears[c.gear - 1] : T.rev;
  const dirSign = c.gear > 0 ? 1 : -1;
  const tqMul = c.tqMul || 1;
  let rpm = Math.abs(u) / T.wr * 60 / TAU * ratio * T.final;
  const idle = 850;
  if (c.gear === 1 || c.gear === -1) rpm = Math.max(rpm, idle + gas * (T.redline * 0.55 - idle)); // clutch slip on launch
  rpm = Math.max(idle, rpm);
  if (c.shiftT > 0) c.shiftT -= dt;
  else if (c.gear > 0) {
    const up = T.redline * (gas > 0.7 ? 0.93 : 0.6 + gas * 0.3);
    if (rpm > up && c.gear < T.gears.length) { c.gear++; c.shiftT = T.shiftUp || 0.2; c.shifted = 1; }
    else if (c.gear > 1) {
      const lowerRpm = rpm * T.gears[c.gear - 2] / ratio;
      const down = T.redline * (brake > 0.3 ? 0.55 : 0.36 + gas * 0.22);
      if (rpm < down && lowerRpm < T.redline * 0.86) { c.gear--; c.shiftT = T.shiftDn || 0.12; c.shifted = -1; }
    }
  }
  c.rpm = rpm;
  let Fdrive = 0;
  if (c.shiftT <= 0) {
    Fdrive = dirSign * T.tq * tqMul * torqueCurve(Math.min(rpm, T.redline) / T.redline) * gas * ratio * T.final * 0.86 / T.wr;
    if (rpm >= T.redline) Fdrive *= 0.15;
    if (c.gear < 0 && u < -8) Fdrive *= 0.1; // reverse tops out around 30 km/h
  }
  if (gas < 0.05 && Math.abs(u) > 1) Fdrive -= Math.sign(u) * T.tq * 0.16 * ratio * T.final / T.wr * (rpm / T.redline); // engine braking
  // ---- axle loads with weight transfer ----
  const W = T.mass * GRAV, wb = T.wbase;
  const df = T.df * u * u;
  let Fzf = W * T.b / wb - T.mass * c.axs * T.hcg / wb + df * 0.45;
  let Fzr = W * T.a / wb + T.mass * c.axs * T.hcg / wb + df * 0.55;
  Fzf = Math.max(Fzf, 0.12 * W); Fzr = Math.max(Fzr, 0.12 * W);
  const grounded = c.onGround;
  // tyres lose a little grip as load shifts onto the outside wheels in a corner (more on tall, top-heavy cars),
  // and for a moment after a hard landing while the wheels bounce
  const lt = Math.min(0.9, Math.abs(c.ays || 0) * T.hcg / (GRAV * T.Wd * 0.85));
  const gripK = (1 - 0.6 * lt * lt) * (1 - 0.45 * (c.landK || 0));
  // ---- steering: less lock at speed, plus a little self-aligning help for keyboards ----
  const absU = Math.abs(u);
  // drivers on a keyboard get less lock at speed; the AI steers proportionally and gets more
  const dmax = c.fullLock ? T.steerMax / (1 + Math.pow(absU / 16, 1.6)) : T.steerMax / (1 + Math.pow(absU / 9, 1.4));
  let delta = c.steer * dmax;
  if (c.assist && absU > 6 && grounded) {
    const beta = Math.atan2(v, absU);
    if (Math.abs(c.steer) < 0.35) delta += clamp(beta * 0.38, -0.15, 0.15);
  }
  c.delta = delta;
  // ---- (V63) the expensive cars' electronics, for the player at the wheel. Off with the handbrake (and back on over
  // a second after it): you can still throw it sideways when you mean to ----
  if (hb) c.hbT = 1; else if (c.hbT > 0) c.hbT = Math.max(0, c.hbT - dt);
  const prem = c.assist && grounded && !c.dead ? (T.prem || 0) * (1 - (c.hbT || 0)) : 0;
  // stability control: the yaw rate the wheel is asking for (no more than the tyres can give); turning faster than
  // that, or the tail stepping out, and it brakes the car back into line and eases off the power
  let escTau = 0, escCut = 0, escDrag = 0;
  if (prem > 0 && absU > 4) {
    const wb0 = T.wbase, wMax = 0.92 * T.mu * c.surfMu * GRAV / Math.max(absU, 1);
    const wRef = clamp(u * delta / (wb0 * (1 + 0.00025 * u * u)), -wMax, wMax), err = c.w - wRef;
    const betaNow = Math.atan2(v, absU);
    // (a deadband: an ordinary bend at speed is left alone; it steps in when the car turns well past what you asked
    // for, or the tail is out)
    const over = (Math.abs(c.w) > Math.abs(wRef) * 1.2 + 0.05 && Math.sign(err) === Math.sign(c.w || err)) || Math.abs(betaNow) > 0.055;
    if (over && Math.abs(err) > 0.03) {
      const cap = 0.42 * T.Wd * T.mu * c.surfMu * W0(T);
      escTau = clamp(-err * T.I * 7, -cap, cap) * prem;
      escCut = clamp(Math.abs(err) * 3 + Math.max(0, Math.abs(betaNow) - 0.05) * 6, 0, 0.9) * prem;
      escDrag = Math.abs(escTau) / (T.Wd * 0.5) * 0.35;
    }
  }
  c.esc = escCut;
  // ---- tyres ----
  // (the tyres themselves: their tread, a flat, the spare (10zg_wear.js); a flat pulls the car toward its side)
  const tf = c.tfx, dE = tf && tf.steer ? delta + tf.steer : delta;
  const vfl = v - c.w * T.a, vrl = v + c.w * T.b; // sideways speed at each axle
  const cd = Math.cos(dE), sd = Math.sin(dE);
  const uwf = u * cd + vfl * sd, vwf = -u * sd + vfl * cd;
  const alphaF = Math.atan2(vwf, Math.max(Math.abs(uwf), 1.2));
  const alphaR = Math.atan2(vrl, Math.max(absU, 1.2));
  const muF = T.mu * c.surfMu * gripK * (tf ? tf.mF : 1), muR = T.mu * T.rearGrip * c.surfMu * gripK * (tf ? tf.mR : 1);
  let Fyf = -muF * Fzf * pac(alphaF, T.Bf);
  let Fyr = -muR * Fzr * pac(alphaR, T.Br);
  const fs = T.drive === 'F' ? 1 : T.drive === 'R' ? 0 : 0.45;
  if (escCut > 0 && gas > 0) Fdrive *= 1 - escCut;
  let Fxf = Fdrive * fs, Fxr = Fdrive * (1 - fs);
  // traction control (and the same for engine braking): never more drive on an axle than its tyres have left
  // after the cornering they're doing, so flooring it out of a bend or lifting mid-bend doesn't swing the tail
  if (prem > 0 && brake <= 0 && !hb) {
    const room = (Fy, lim) => Math.sqrt(Math.max(0, lim * lim * 0.95 - Fy * Fy));
    const aF = room(Fyf, muF * Fzf), aR = room(Fyr, muR * Fzr);
    const kf = Math.abs(Fxf) > aF ? aF / Math.abs(Fxf) : 1, kr = Math.abs(Fxr) > aR ? aR / Math.abs(Fxr) : 1;
    let nf = Fxf * (1 - prem * (1 - kf)), nr = Fxr * (1 - prem * (1 - kr));
    // (all-wheel drive: what one axle can't put down goes to the other, as far as it has room)
    if (T.drive === 'A') {
      const sg = Math.sign(Fdrive) || 1, spare = (Math.abs(Fxf) - Math.abs(nf)) + (Math.abs(Fxr) - Math.abs(nr));
      const toR = Math.min(spare, Math.max(0, aR - Math.abs(nr))), toF = Math.min(spare - toR, Math.max(0, aF - Math.abs(nf)));
      nr += sg * toR * prem; nf += sg * toF * prem;
    }
    Fxf = nf; Fxr = nr;
  }
  if (brake > 0) {
    // brake force shared out by how much weight each axle carries (it shifts forward as the nose dips), and ABS
    // keeps each axle just under the point where its wheels would lock, so the car stops straight and still steers
    const Fb = brake * T.brake * (c.brakeMul || 1) * W, s = Math.sign(u), kf = Fzf / (Fzf + Fzr);
    let bf = Fb * kf, br = Fb * (1 - kf);
    if (grounded) {
      bf = Math.min(bf, muF * Fzf * 0.96); br = Math.min(br, muR * Fzr * 0.93);
      // (V63, the expensive cars) and short of what the tyres need for the turn too, the rear most of all: braking
      // hard mid-bend, the car slows and keeps its line
      if (prem > 0) {
        const aF = Math.sqrt(Math.max(0, (muF * Fzf) ** 2 - Fyf * Fyf)), aR = Math.sqrt(Math.max(0, (muR * Fzr) ** 2 - Fyr * Fyr));
        bf = Math.min(bf, lerp(bf, aF * 0.97, prem)); br = Math.min(br, lerp(br, aR * 0.75, prem));
      }
    }
    Fxf -= s * bf; Fxr -= s * br;
  }
  // friction circle: grip is shared between braking/driving and cornering
  let spinF = 0, spinR = 0;
  const cF = Math.hypot(Fxf, Fyf), limF = muF * Fzf;
  if (cF > limF) { const k = limF / cF; spinF = 1 - k; Fxf *= k; Fyf *= k; }
  if (hb) {
    // locked rear wheels slide: their friction opposes the rear axle's motion
    const sp = Math.hypot(u, vrl);
    const fr = muR * 0.8 * Fzr * Math.min(1, sp / 0.6);
    Fxr = sp > 1e-3 ? -fr * u / sp : 0;
    Fyr = sp > 1e-3 ? -fr * vrl / sp : 0;
    if (T.drive === 'R') Fdrive = 0;
    spinR = sp > 2 ? 1 : 0;
  } else {
    const cR = Math.hypot(Fxr, Fyr), limR = muR * Fzr;
    if (cR > limR) { const k = limR / cR; spinR = 1 - k; Fxr *= k; Fyr *= k; }
  }
  if (!grounded) { Fxf = Fxr = Fyf = Fyr = 0; }
  // never let a tyre push more sideways in one step than it takes to cancel the slide
  const mF = T.mass * T.b / wb, mR = T.mass * T.a / wb;
  const capF = Math.abs(vwf) * mF / dt, capR = Math.abs(vrl) * mR / dt;
  Fyf = clamp(Fyf, -capF, capF); Fyr = clamp(Fyr, -capR, capR);
  const fFwd = Fxf * cd - Fyf * sd, fRight = Fxf * sd + Fyf * cd;
  const rr = grounded ? c.surfRoll * W * Math.tanh(u * 1.5) : 0;
  const wet = c.inWater > 0.15 ? c.inWater * 1100 : 0;
  // (a flat drags at its corner: slower, and pulling toward that side)
  const flatK = tf && grounded && tf.drag ? Math.tanh(u * 1.5) : 0;
  const Fx = Fxr + fFwd - rr - T.drag * u * Math.abs(u) - wet * u - (flatK ? tf.drag * flatK : 0) - escDrag * Math.tanh(u);
  const Fy = Fyr + fRight - wet * v;
  const tau = grounded ? -T.a * fRight + T.b * Fyr + (flatK ? tf.yaw * flatK : 0) + escTau : 0;
  const axl = Fx / T.mass, ayl = Fy / T.mass;
  c.vx += (axl * sh - ayl * ch) * dt;
  c.vz += (axl * ch + ayl * sh) * dt;
  c.w += tau / T.I * dt;
  if (!grounded) c.w *= Math.exp(-0.4 * dt);
  // come to rest instead of jittering through zero under brakes or rolling resistance
  const u2 = c.vx * sh + c.vz * ch;
  if ((brake > 0 || gas < 0.05 || hb) && u * u2 < 0) { c.vx -= u2 * sh; c.vz -= u2 * ch; }
  c.axs = damp(c.axs, axl, 8, dt);
  c.ays = damp(c.ays, ayl, 8, dt);
  c.h = wrapAngle(c.h + c.w * dt);
  c.x += c.vx * dt; c.z += c.vz * dt;
  // outputs for effects & sound
  c.spinF = spinF; c.spinR = spinR;
  c.slip = Math.max(Math.abs(vrl) * (spinR > 0.05 || hb ? 1 : 0.35), Math.abs(vwf) * (spinF > 0.05 ? 1 : 0.3)) + (spinR + spinF) * 7;
  c.wheelspin = gas > 0.4 && ((T.drive !== 'F' && spinR > 0.12) || (T.drive !== 'R' && spinF > 0.12)) && absU < 25;
  c.gas = gas; c.brakeIn = brake;
}

// tracked vehicles: no tyres to slide, the tracks set the speed; pivot turns at a standstill, wider turns at speed
function tankPhysics(c, T, dt) {
  const sh = Math.sin(c.h), ch = Math.cos(c.h);
  let u = c.vx * sh + c.vz * ch, v = -c.vx * ch + c.vz * sh;
  const thr = c.dead ? 0 : c.throttle, st = c.dead ? 0 : c.steer;
  const grounded = c.onGround;
  const want = thr >= 0 ? thr * T.vmax * (c.tqMul || 1) : thr * T.vrev;
  // speeding up is slow (62 tonnes), slowing down is quick
  const speedingUp = Math.abs(want) > Math.abs(u) && Math.sign(want || 1) === Math.sign(u || want || 1);
  const a = speedingUp ? T.acc * clamp(1.15 - Math.abs(u) / T.vmax * 0.6, 0.35, 1) : T.dec;
  const u0 = u;
  if (grounded) { u += clamp(want - u, -a * dt, a * dt); if (c.handbrake) u = damp(u, 0, 4, dt); }
  u -= u * (c.surfRoll * 0.6 + (c.inWater > 0.4 ? 1.5 : 0)) * dt;
  // the tracks hardly slide sideways
  if (grounded) v *= Math.exp(-dt * 10 * c.surfMu);
  const wMax = T.turn * (1 - 0.5 * clamp(Math.abs(u) / T.vmax, 0, 1));
  const wWant = grounded ? -st * wMax * (u < -0.6 ? -1 : 1) : c.w;
  c.w += clamp(wWant - c.w, -T.turnAcc * dt, T.turnAcc * dt);
  c.h = wrapAngle(c.h + c.w * dt);
  const s2 = Math.sin(c.h), c2 = Math.cos(c.h);
  c.vx = u * s2 - v * c2; c.vz = u * c2 + v * s2;
  c.x += c.vx * dt; c.z += c.vz * dt;
  c.axs = damp(c.axs, (u - u0) / Math.max(dt, 1e-4), 6, dt);
  c.ays = damp(c.ays, u * c.w, 6, dt);
  c.rpm = 750 + 2000 * clamp(Math.abs(thr) * 0.55 + Math.abs(u) / T.vmax * 0.5 + Math.abs(st) * 0.25, 0, 1);
  c.gear = u < -0.3 ? -1 : 1; c.delta = 0; c.spinF = 0; c.spinR = 0; c.wheelspin = false;
  c.slip = Math.abs(c.w) > 0.4 && Math.abs(u) < 3 ? 2.5 : 0;
  c.gas = Math.max(0, thr); c.brakeIn = thr < 0 && u > 0.5 ? -thr : 0;
}
