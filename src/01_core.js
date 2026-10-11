// ============================================================
// Cobalt Bay — an original open-city driving game
// ============================================================
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

// ---------- math & helpers ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth01 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function wrapAngle(a) { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; }
function dampAngle(a, b, k, dt) { return a + wrapAngle(b - a) * (1 - Math.exp(-k * dt)); }
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const d2 = (ax, az, bx, bz) => { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; };
const fmtMoney = n => '$' + Math.round(n).toLocaleString('en-US');
const headingTo = (dx, dz) => Math.atan2(dx, dz); // heading whose forward is (sin h, cos h)
const IS_TOUCH = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches && matchMedia('(hover: none)').matches;
const $ = id => document.getElementById(id);

// ---------- save data (per browser, best effort) ----------
const SAVE_KEY = 'cobaltbay.save.v1';
function defaultSave() {
  return {
    cash: 300,
    story: 0,
    perks: { turbo: false, armor: false, engine: false },
    jumps: [], tapes: [], races: {},
    exportWanted: 'sedan', exports: 0,
    stats: { stolen: 0, fares: 0, jumps: 0, km: 0, cuffed: 0, ko: 0, earned: 0, time: 0 },
    settings: { quality: IS_TOUCH ? 'low' : 'high', volume: 0.8, music: 0.55, invertY: false, station: 1, sens: 1 },
    hints: {},
  };
}
function deepMerge(base, extra) {
  if (!extra || typeof extra !== 'object') return base;
  for (const k of Object.keys(extra)) {
    const v = extra[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) deepMerge(base[k], v);
    else if (v !== undefined) base[k] = v;
  }
  return base;
}
const Save = {
  d: defaultSave(),
  load(extra) {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) deepMerge(this.d, JSON.parse(raw));
    } catch (e) { /* storage unavailable: play without saving */ }
    if (extra) deepMerge(this.d, extra);
  },
  write() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.d)); } catch (e) { /* ignore */ }
  },
  reset() {
    const settings = this.d.settings;
    this.d = defaultSave();
    this.d.settings = settings;
    this.write();
  },
};
