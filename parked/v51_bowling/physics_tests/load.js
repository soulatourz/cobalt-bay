// loads the bowling physics into node (the helpers it uses from 01_core.js)
const fs = require('fs');
const src = fs.readFileSync('/home/claude/cobalt-bay/src/10zl_bowlphys.js', 'utf8');
const pre = `const TAU = Math.PI * 2; const clamp = (v, a, b) => (v < a ? a : v > b ? b : v); const lerp = (a, b, t) => a + (b - a) * t; const smooth01 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function mulberry32(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }`;
module.exports = new Function(pre + src + '\nreturn { BWP, BowlPhys, PIN_SPOTS, mulberry32 };')();
