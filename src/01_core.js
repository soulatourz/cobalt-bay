// ============================================================
// Cobalt Bay — an original open-city driving game
// ============================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { N8AOPass } from 'n8ao';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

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
    // the calendar: days since a Monday (a new game starts on a Friday: a game night at the stadium)
    day: 4,
    perks: { turbo: false, armor: false, engine: false },
    jumps: [], tapes: [], races: {},
    // street race nights (V68): how well the racers know you, wins, races, money made, cars won
    sr: { rep: 0, wins: 0, races: 0, earned: 0, slips: 0 },
    exportWanted: 'sedan', exports: 0,
    stats: { stolen: 0, fares: 0, jumps: 0, km: 0, cuffed: 0, ko: 0, earned: 0, time: 0, kills: 0 },
    // units: an American city reads in miles per hour; fov is the base lens; shake scales camera shake and speed
    // effects (1 full, 0.4 reduced, 0 off); north: the minimap stays north-up instead of turning with the camera
    settings: { quality: IS_TOUCH ? 'low' : 'high', volume: 0.8, music: 0.55, invertY: false, station: 1, sens: 1, aimAssist: true,
      units: 'imperial', fov: 62, shake: 1, textSize: 'normal', tips: true, north: false, voices: true, crowds: 'busy' },
    hints: {},
    // abilities that grow with use, 0 to 100
    skills: { stamina: 20, shooting: 20, driving: 20, strength: 20 },
    // best result per story job (medal 0 none, 1 bronze, 2 silver, 3 gold) and how often each was failed
    medals: {}, fails: {},
    armorTier: 0, ups: { engine: 0, brakes: 0, armor: 0, tyres: false }, firstAid: 0,
    // what the city remembers: the regulars (opinion, last few incidents) and each block's sense of danger
    brain: { regs: {}, blocks: {} },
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
    // saves from before the heist story: keep your place in it
    if (!this.d.storyVer) { const o = this.d.story || 0; this.d.story = o <= 3 ? o : 5; this.d.storyVer = 2; }
    // the old one-off garage perks became tiers
    if (this.d.perks.engine && !this.d.ups.engine) this.d.ups.engine = 2;
    if (this.d.perks.armor && !this.d.ups.armor) this.d.ups.armor = 3;
    this.grants();
  },
  // one-off gifts on a save: a million dollars in the account (with this version; the helicopter, the tank and the
  // IFV that came with it are in Homes.init). giftNote: say so when play starts
  grants() {
    const d = this.d;
    if (!d.gifts) d.gifts = {};
    if (!d.gifts.m1) { d.gifts.m1 = true; d.cash += 1000000; this.giftNote = true; }
    // V34: a bank account. What you had goes in, a couple of thousand stays in your pocket
    if (!d.gifts.bank) { d.gifts.bank = true; const keep = Math.min(d.cash, 2000); d.bank = (d.bank || 0) + d.cash - keep; d.cash = keep; this.bankNote = true; }
  },
  write() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.d)); } catch (e) { /* ignore */ }
  },
  reset() {
    const settings = this.d.settings;
    this.d = defaultSave();
    this.d.settings = settings; this.d.storyVer = 2;
    this.grants();
    this.write();
  },
};

// ---------- speeds and distances, in the player's units ----------
const Units = {
  imp() { return Save.d.settings.units !== 'metric'; },
  speed(ms) { return Math.round(Math.abs(ms) * (this.imp() ? 2.23694 : 3.6)); },
  speedLabel() { return this.imp() ? 'MPH' : 'KM/H'; },
  // how far to go: rounded the way a sat-nav would say it
  dist(m) {
    if (this.imp()) { const ft = m * 3.28084; return ft < 1000 ? Math.max(10, Math.round(ft / 10) * 10) + ' ft' : (m / 1609.34).toFixed(m < 16093 ? 1 : 0) + ' mi'; }
    return m < 1000 ? Math.max(5, Math.round(m / 5) * 5) + ' m' : (m / 1000).toFixed(m < 10000 ? 1 : 0) + ' km';
  },
  // a jump's length or a drop: whole feet or metres
  short(m) { return this.imp() ? Math.round(m * 3.28084) + ' ft' : Math.round(m) + ' m'; },
  // miles driven
  long(km) { return this.imp() ? Math.round(km * 0.621371) + ' mi' : Math.round(km) + ' km'; },
};

// ---------- skills: get better at what you do a lot ----------
const SKILL_NAMES = { stamina: 'Stamina', shooting: 'Shooting', driving: 'Driving', strength: 'Strength' };
const Skills = {
  get(k) { return Save.d.skills[k] || 0; },
  // fractional progress so small, frequent things (each bullet that lands) add up
  add(k, n) {
    // (going out with a fitness trainer: the gym counts double)
    if ((k === 'strength' || k === 'stamina') && Perks.has('train')) n *= 2;
    const S = Save.d.skills, before = Math.floor(S[k] || 0);
    S[k] = Math.min(100, (S[k] || 0) + n);
    const now = Math.floor(S[k]);
    if (now > before && typeof HUD !== 'undefined' && HUD.skillUp) HUD.skillUp(SKILL_NAMES[k], now);
  },
};
// what being with someone does for you (V56: a partner's job comes with a perk; 10zq_dating.js fills these in)
const Perks = { has() { return false; }, who() { return null; } };
