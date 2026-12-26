// ============================================================
// Building facades. One shader draws every wall in the city: stucco, brick, concrete, glass curtain walls,
// metal sheds and wood siding, with windows set into the wall (the sun throws the recess's shadow on the
// glass), rooms behind the glass, blinds and curtains, storefronts with signs, lobbies, roll-up doors, front
// doors and garage doors. Per-wall settings ride on vertex attributes:
//   aF0 = wall texture, floor height, bay width, seed
//   aF1 = window width (of bay), window height (of floor), sill height (of floor), recess depth (m)
//   aF2 = ground-floor height, ground-floor type, number of floors, glass type (houses: garage door position)
//   aF3 = mullion pattern, frame colour, extra, front-door position
// ============================================================
const FACADE_PARS = `
uniform sampler2D tStucco, tStuccoN, tBrick, tBrickN, tConc, tConcN, tCorr, tCorrN, tSigns, tSignsE, tLampMap, tGraf;
uniform vec4 uShopCut[8];
uniform int uShopCutN;
uniform float uHour;
${SHOP_GLSL}
// the shops whose real rooms are built right now: the facade leaves their windows and doors open
bool shopCut(vec3 wp) {
  for (int k = 0; k < 8; k++) {
    if (k >= uShopCutN) break;
    vec4 c = uShopCut[k];
    if (wp.x > c.x && wp.x < c.z && wp.z > c.y && wp.z < c.w) return true;
  }
  return false;
}
uniform vec3 uSunL;
uniform float uNightF, uLit, uTimeF, uWork, uDbg;
uniform vec4 uLampRect;
uniform float uLampOnF;
// (flat: one wall's settings are the same at every pixel. Interpolated, they come out a hair different from pixel to
// pixel, and the hashes that place the rooms' furniture, lights and people blow that up into speckle)
flat varying vec4 vF0; flat varying vec4 vF1; flat varying vec4 vF2; flat varying vec4 vF3;
varying vec3 vWP; varying vec3 vWN; varying vec2 vFU;
vec3 fAlb; float fRough; float fMetal; vec3 fNrm; vec3 fEm; float fSun; float fAO;
float fh1(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float fvn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(fh1(i), fh1(i + vec2(1, 0)), f.x), mix(fh1(i + vec2(0, 1)), fh1(i + vec2(1, 1)), f.x), f.y); }
vec3 nmapT(sampler2D t, vec2 uv, float s){ vec3 n = texture2D(t, uv).xyz * 2.0 - 1.0; n.xy *= s; return normalize(n); }
vec3 lampLight(vec3 wp){
  vec2 q = (wp.xz - uLampRect.xy) * uLampRect.zw;
  return texture2D(tLampMap, q).rgb * uLampOnF * 1.4;
}
void wallSurf(float wt, vec2 p, vec3 tint, out vec3 alb, out float rough, out vec3 nT){
  nT = vec3(0.0, 0.0, 1.0); rough = 0.9;
  // (how much wall one pixel covers: fine joints and boards fade to their average before they'd break up into noise)
  vec2 dP = fwidth(p);
  if (wt < 0.5) { vec2 q = p / 2.2; alb = texture2D(tStucco, q).rgb * tint; nT = nmapT(tStuccoN, q, 0.9); rough = 0.93; }
  else if (wt < 1.5) { vec2 q = p / vec2(1.72, 1.075); alb = texture2D(tBrick, q).rgb * tint; nT = nmapT(tBrickN, q, 1.0); rough = 0.9; }
  else if (wt < 2.5) { vec2 q = p / vec2(1.72, 1.075); float l = dot(texture2D(tBrick, q).rgb, vec3(0.333)); alb = tint * (0.8 + 0.45 * l); nT = nmapT(tBrickN, q, 0.75); rough = 0.88; }
  else if (wt < 3.5) { vec2 q = p / 3.0; alb = texture2D(tConc, q).rgb * tint * 1.3; nT = nmapT(tConcN, q, 1.0); rough = 0.9; }
  else if (wt < 4.5) { vec2 g = abs(fract(p / vec2(1.5, 1.0)) - 0.5); float j = smoothstep(0.485, 0.497, max(g.x, g.y)); j = mix(0.03, j, 1.0 - smoothstep(0.006, 0.02, max(dP.x / 1.5, dP.y))); alb = tint * (1.0 - 0.3 * j); rough = 0.3; }
  else if (wt < 5.5) { vec2 q = p / 2.0; alb = texture2D(tCorr, q).rgb * tint; nT = nmapT(tCorrN, q, 1.0); rough = 0.55; }
  else if (wt < 6.5) {
    float b = fract(p.y / 0.19), lip = smoothstep(0.0, 0.1, b), fk = 1.0 - smoothstep(0.12, 0.4, dP.y / 0.19);
    lip = mix(0.92, lip, fk);
    alb = tint * (0.8 + 0.2 * lip) * (0.94 + 0.12 * mix(0.5, fvn(vec2(p.x * 0.6, floor(p.y / 0.19) * 3.1)), fk));
    nT = normalize(vec3(0.0, (0.18 - 0.7 * (1.0 - lip)) * fk, 1.0)); rough = 0.8;
  } else {
    vec2 q = p / 3.0; float c = dot(texture2D(tConc, q).rgb, vec3(0.333));
    vec2 bl = p / vec2(1.5, 0.75); bl.x += floor(bl.y) * 0.5;
    vec2 g = abs(fract(bl) - 0.5); float j = smoothstep(0.47, 0.49, max(g.x, g.y));
    j = mix(0.05, j, 1.0 - smoothstep(0.012, 0.04, max(dP.x / 1.5, dP.y / 0.75)));
    alb = tint * (0.82 + 0.4 * c) * (1.0 - 0.28 * j); nT = nmapT(tConcN, q, 0.6); rough = 0.85;
  }
}
vec3 frameColor(float k){
  if (k < 0.5) return vec3(0.82, 0.82, 0.79);
  if (k < 1.5) return vec3(0.075, 0.062, 0.05);
  if (k < 2.5) return vec3(0.03, 0.03, 0.034);
  if (k < 3.5) return vec3(0.5, 0.52, 0.55);
  return vec3(0.1, 0.17, 0.13);
}
vec3 glassTint(float k){
  if (k < 0.5) return vec3(0.018, 0.022, 0.026);
  if (k < 1.5) return vec3(0.2, 0.34, 0.5);
  if (k < 2.5) return vec3(0.2, 0.4, 0.38);
  if (k < 3.5) return vec3(0.42, 0.31, 0.19);
  return vec3(0.48, 0.52, 0.56);
}
vec2 boxHit(vec3 ro, vec3 rd, vec3 b0, vec3 b1){
  vec3 inv = 1.0 / (sign(rd) * max(abs(rd), vec3(1e-5)));
  vec3 t0 = (b0 - ro) * inv, t1 = (b1 - ro) * inv;
  vec3 mn = min(t0, t1), mx = max(t0, t1);
  return vec2(max(max(mn.x, mn.y), mn.z), min(min(mx.x, mx.y), mx.z));
}
// the polished stone the towers stand on: flecked (the flecks fade out before they'd shimmer), clouded
vec3 granite(vec2 q, float px, float seed){
  float fk = 1.0 - smoothstep(0.01, 0.03, px);
  float fl = fh1(floor(q * 45.0) + seed) * fk;
  vec3 c = mix(vec3(0.3, 0.29, 0.27), vec3(0.44, 0.42, 0.39), fvn(q * vec2(1.3, 0.9) + seed));
  return c * (0.94 + 0.12 * fk * step(0.5, fl)) + vec3(0.1, 0.095, 0.09) * step(0.94, fl);
}
// a tower's lobby seen through its glass, lit day and night: pale stone walls washed with light from above, the lift
// doors in brushed steel with their floor numbers lit, rows of light panels in the ceiling, a polished floor that
// mirrors them, and in some bays a long reception desk or a planter.
// o: where the ray meets the glass (x across the bay, y up, z = 0), rd into the room; bay: which bay (the lobby runs
// on from one bay to the next)
vec3 lobbyRoom(vec3 o, vec3 rd, float W, float Hf, float D, float rs, float bay, vec2 pa){
  float tz = D / max(-rd.z, 1e-4);
  float ty = rd.y > 0.0 ? (Hf - o.y) / rd.y : -o.y / min(rd.y, -1e-4);
  float t = min(tz, ty);
  vec3 h = o + rd * t, c;
  float X = h.x + bay * W;
  float dist = pa.y + t;
  if (t == tz) {
    float fk = 1.0 - smoothstep(0.03, 0.1, pa.x * dist / max(-rd.z, 0.08));
    float lx = fract(X / 3.4), door = step(0.3, lx) * step(lx, 0.7) * step(h.y, 2.6);
    vec3 stone = vec3(0.74, 0.69, 0.6) * (0.9 + 0.1 * mix(0.5, fh1(floor(vec2(X / 1.2, h.y / 0.6))), fk)) * (0.75 + 0.55 * smoothstep(Hf - 3.0, Hf, h.y));
    c = mix(stone, vec3(0.6, 0.62, 0.65) * (0.92 + 0.08 * mix(0.5, step(0.5, fract(lx * 12.0)), fk)), door);
    // the dark reveal round each pair of doors, the lit floor number over them
    float rv = abs(lx - 0.5);
    c *= 1.0 - 0.6 * step(0.2, rv) * step(rv, 0.215) * step(h.y, 2.72);
    c += vec3(1.8, 1.4, 0.8) * step(abs(lx - 0.5), 0.06) * step(abs(h.y - 2.9), 0.07);
  } else if (rd.y > 0.0) {
    float e = clamp(pa.x * dist / max(rd.y, 0.05) / 2.4, 0.004, 0.5);
    vec2 cg = fract(vec2(X, h.z) / 2.4);
    vec2 lp = smoothstep(vec2(0.2, 0.3) - e, vec2(0.2, 0.3) + e, cg) * (1.0 - smoothstep(vec2(0.8, 0.7) - e, vec2(0.8, 0.7) + e, cg));
    c = mix(vec3(0.55, 0.54, 0.52), vec3(3.2, 3.0, 2.6), mix(lp.x * lp.y, 0.24, smoothstep(0.08, 0.25, e)));
  } else {
    // polished floor: the ceiling's panels mirrored in it (where the mirrored ray meets the ceiling inside the room)
    float fpF = pa.x * dist / max(-rd.y, 0.05), fk = 1.0 - smoothstep(0.02, 0.06, fpF);
    vec2 fg = fract(vec2(X, h.z) / 1.2);
    float joint = step(0.975, max(fg.x, fg.y)) * fk;
    vec3 rr = vec3(rd.x, -rd.y, rd.z);
    vec3 hc = h + rr * (Hf / max(rr.y, 1e-4));
    float e = clamp((fpF + pa.x * Hf / max(rr.y, 0.05)) / 2.4, 0.004, 0.5);
    vec2 rg = fract(vec2(hc.x + bay * W, hc.z) / 2.4);
    vec2 rl = smoothstep(vec2(0.2, 0.3) - e, vec2(0.2, 0.3) + e, rg) * (1.0 - smoothstep(vec2(0.8, 0.7) - e, vec2(0.8, 0.7) + e, rg));
    c = vec3(0.5, 0.48, 0.45) * (1.0 - 0.3 * joint) + vec3(1.0, 0.95, 0.85) * mix(rl.x * rl.y, 0.24, smoothstep(0.08, 0.25, e)) * step(-D, hc.z) * (1.0 - joint) * 0.3;
  }
  float kind = fh1(vec2(floor((bay + 0.5) / 2.0), rs * 13.0));
  if (kind < 0.35) {
    vec2 bh = boxHit(o, rd, vec3(-0.2, 0.0, -D * 0.5 - 0.8), vec3(W + 0.2, 1.08, -D * 0.5));
    if (bh.x > 0.0 && bh.x < bh.y && bh.x < t) { vec3 hp = o + rd * bh.x; c = hp.y > 1.02 ? vec3(0.82, 0.78, 0.7) : vec3(0.36, 0.22, 0.13) * (0.85 + 0.2 * step(0.5, fract(hp.x / 0.3))); h = hp; }
  } else if (kind < 0.7) {
    vec3 pc = vec3(W * 0.5, 0.0, -D * 0.35);
    vec2 bh = boxHit(o, rd, pc - vec3(0.45, 0.0, 0.45), pc + vec3(0.45, 0.6, 0.45));
    if (bh.x > 0.0 && bh.x < bh.y && bh.x < t) { t = bh.x; c = vec3(0.42, 0.4, 0.38); h = o + rd * t; }
    vec2 bf = boxHit(o, rd, pc + vec3(-0.6, 0.6, -0.6), pc + vec3(0.6, 1.9, 0.6));
    if (bf.x > 0.0 && bf.x < bf.y && bf.x < t) { vec3 hp = o + rd * bf.x; c = vec3(0.12, 0.28, 0.1) * (0.5 + 0.55 * fvn(hp.xy * 5.0 + hp.z * 2.0) + 0.45 * fvn(hp.xy * 17.0 - hp.z * 5.0)); h = hp; }
  }
  return c * mix(1.0, 0.8, clamp(-h.z / D, 0.0, 1.0));
}
// the people at the desks: shirts, skin and hair across the whole range
vec3 shirtCol(float h){ float k = fract(h * 7.3); return k < 0.3 ? vec3(0.85, 0.86, 0.88) : k < 0.48 ? vec3(0.42, 0.55, 0.72) : k < 0.6 ? vec3(0.1) : k < 0.72 ? vec3(0.3, 0.32, 0.36) : k < 0.82 ? vec3(0.6, 0.3, 0.32) : k < 0.9 ? vec3(0.25, 0.4, 0.3) : vec3(0.75, 0.68, 0.55); }
vec3 skinCol(float h){ return h < 0.3 ? vec3(0.8, 0.6, 0.48) : h < 0.52 ? vec3(0.62, 0.42, 0.3) : h < 0.76 ? vec3(0.42, 0.27, 0.18) : vec3(0.25, 0.15, 0.1); }
vec3 hairCol(float h){ return h < 0.55 ? vec3(0.04, 0.035, 0.03) : h < 0.74 ? vec3(0.2, 0.13, 0.07) : h < 0.86 ? vec3(0.42, 0.3, 0.16) : vec3(0.58, 0.56, 0.53); }
// the room behind a window: a box the size of the bay and the floor, seen from the glass (z = 0, room toward -z).
// occ: someone at work in it (offices)
vec3 room(vec3 o, vec3 rd, float W, float Hf, float D, float rs, float lit, float kind, float occ, float tmp, vec2 pa){
  float tx = rd.x > 0.0 ? (W - o.x) / rd.x : -o.x / min(rd.x, -1e-4);
  float ty = rd.y > 0.0 ? (Hf - o.y) / rd.y : -o.y / min(rd.y, -1e-4);
  float tz = D / max(-rd.z, 1e-4);
  float t = min(tx, min(ty, tz));
  vec3 h = o + rd * t;
  vec3 wc = mix(vec3(0.8, 0.76, 0.68), vec3(0.64, 0.68, 0.72), fh1(vec2(rs, 3.1)));
  if (fh1(vec2(rs, 7.7)) < 0.22) wc = mix(wc, vec3(0.78, 0.58, 0.44), 0.6);
  vec3 flc = kind > 0.5 ? vec3(0.3, 0.31, 0.34) : mix(vec3(0.36, 0.24, 0.15), vec3(0.52, 0.47, 0.4), fh1(vec2(rs, 5.3)));
  if (kind > 1.5) { wc = vec3(0.86, 0.84, 0.8); flc = vec3(0.7, 0.68, 0.64); }
  vec3 c; float sh;
  if (t == tz) { c = wc; sh = 0.85; }
  else if (t == tx) { c = wc * 0.9; sh = 0.7; }
  else if (rd.y > 0.0) { c = vec3(0.88); sh = 1.0; }
  else { c = flc; sh = 0.75; }
  float dk = clamp(-h.z / D, 0.0, 1.0);
  // furniture against the back wall, or shelving in a shop
  float fw = 0.35 + 0.4 * fh1(vec2(rs, 8.3)), fx = fh1(vec2(rs, 9.4)) * (1.0 - fw) * W;
  float fht = kind > 1.5 ? Hf * 0.62 : (0.45 + 0.5 * fh1(vec2(rs, 2.7)));
  vec2 bh = boxHit(o, rd, vec3(fx, 0.0, -D), vec3(fx + fw * W, fht, -D + 0.7 + 0.5 * fh1(vec2(rs, 6.1))));
  if (bh.x > 0.0 && bh.x < bh.y && bh.x < t) {
    vec3 fc = kind > 1.5 ? vec3(0.6, 0.5, 0.35) : mix(vec3(0.25, 0.2, 0.17), vec3(0.42, 0.4, 0.44), fh1(vec2(rs, 4.2)));
    if (kind > 1.5) { vec3 hp = o + rd * bh.x; fc *= 0.75 + 0.5 * step(0.5, fract(hp.y * 2.2)) * (0.6 + 0.8 * fh1(floor(hp.xy * vec2(3.0, 2.2)))); }
    c = fc; sh = 0.8; dk = clamp(-(o.z + rd.z * bh.x) / D, 0.0, 1.0);
  }
  float scr = 0.0;
  if (kind > 0.5 && kind < 1.5) {
    // an office: a desk set back from the glass with a screen on it facing the window, a chair, and in working
    // hours someone at it with their back to us
    float dxc = W * (0.32 + 0.36 * fh1(vec2(rs, 12.1))), dzb = -1.7 - 1.3 * fh1(vec2(rs, 12.7));
    float tb = t; vec3 oc = vec3(-1.0); float osh = 1.0;
    vec2 q = boxHit(o, rd, vec3(dxc - 0.75, 0.71, dzb - 0.75), vec3(dxc + 0.75, 0.76, dzb));
    if (q.x > 0.0 && q.x < q.y && q.x < tb) { tb = q.x; oc = fh1(vec2(rs, 14.2)) < 0.5 ? vec3(0.78, 0.76, 0.72) : vec3(0.36, 0.3, 0.25); osh = 0.95; }
    q = boxHit(o, rd, vec3(dxc - 0.74, 0.0, dzb - 0.7), vec3(dxc - 0.7, 0.71, dzb - 0.05));
    if (q.x > 0.0 && q.x < q.y && q.x < tb) { tb = q.x; oc = vec3(0.3); osh = 0.7; }
    q = boxHit(o, rd, vec3(dxc + 0.7, 0.0, dzb - 0.7), vec3(dxc + 0.74, 0.71, dzb - 0.05));
    if (q.x > 0.0 && q.x < q.y && q.x < tb) { tb = q.x; oc = vec3(0.3); osh = 0.7; }
    float mx = dxc + (fh1(vec2(rs, 15.1)) - 0.5) * 0.4;
    q = boxHit(o, rd, vec3(mx - 0.3, 0.8, dzb - 0.66), vec3(mx + 0.3, 1.15, dzb - 0.62));
    if (q.x > 0.0 && q.x < q.y && q.x < tb) {
      tb = q.x; vec3 hp = o + rd * q.x;
      float face = step(dzb - 0.625, hp.z) * step(abs(hp.x - mx), 0.275) * step(0.825, hp.y) * step(hp.y, 1.125);
      oc = vec3(0.05); osh = 1.0;
      scr = face * max(occ, step(0.5, lit) * 0.5);
    }
    float cx = mx + (fh1(vec2(rs, 13.3)) - 0.5) * 0.2, cz = dzb + 0.55;
    q = boxHit(o, rd, vec3(cx - 0.24, 0.44, cz - 0.22), vec3(cx + 0.24, 0.5, cz + 0.22));
    if (q.x > 0.0 && q.x < q.y && q.x < tb) { tb = q.x; oc = vec3(0.1); osh = 0.8; scr = 0.0; }
    if (occ > 0.5) {
      q = boxHit(o, rd, vec3(cx - 0.21, 0.5, cz - 0.16), vec3(cx + 0.21, 1.16, cz + 0.1));
      if (q.x > 0.0 && q.x < q.y && q.x < tb) { tb = q.x; oc = shirtCol(fh1(vec2(rs, 16.1))); osh = 0.85; scr = 0.0; }
      vec3 hc = vec3(cx, 1.3, cz - 0.06), rr = o - hc;
      float b = dot(rr, rd), cc = dot(rr, rr) - 0.0121, disc = b * b - cc;
      if (disc > 0.0) {
        float th = -b - sqrt(disc);
        if (th > 0.0 && th < tb) { tb = th; scr = 0.0; vec3 hp = o + rd * th; float bald = step(0.9, fh1(vec2(rs, 17.9))); oc = mix(hairCol(fh1(vec2(rs, 17.3))), skinCol(fh1(vec2(rs, 18.7))), max(bald, 1.0 - step(hc.z - 0.03, hp.z) * step(hp.y, hc.y + 0.1) - step(hc.y + 0.1, hp.y))); osh = 0.9; }
      }
    } else {
      q = boxHit(o, rd, vec3(cx - 0.22, 0.5, cz + 0.16), vec3(cx + 0.22, 1.02, cz + 0.22));
      if (q.x > 0.0 && q.x < q.y && q.x < tb) { tb = q.x; oc = vec3(0.12); osh = 0.8; scr = 0.0; }
    }
    if (oc.x >= 0.0) { c = oc; sh = osh; dk = clamp(-(o.z + rd.z * tb) / D, 0.0, 1.0); }
  }
  float day = 1.0 - uNightF;
  // the light: offices under rows of ceiling panels (cool, neutral or warm, a whole floor alike), homes under a lamp
  // or two (warm, some brighter than others)
  bool offc = kind > 0.5 && kind < 1.5;
  vec3 lampC = offc ? mix(vec3(0.8, 0.9, 1.0), vec3(1.0, 0.9, 0.74), tmp) : mix(vec3(1.0, 0.7, 0.42), vec3(1.0, 0.84, 0.62), tmp);
  float ceilLamp = 1.0;
  if (rd.y > 0.0 && t == ty) {
    if (offc) {
      // (soft-edged by how much ceiling a pixel takes in, and evened out to their average far off)
      float fp = pa.x * (pa.y + t) / max(rd.y, 0.05);
      vec2 e = clamp(fp / vec2(1.2, 1.8), 0.004, 0.5);
      vec2 cg = fract(vec2(h.x / 1.2 + rs, h.z / 1.8));
      vec2 tp = smoothstep(vec2(0.25, 0.34) - e, vec2(0.25, 0.34) + e, cg) * (1.0 - smoothstep(vec2(0.75, 0.66) - e, vec2(0.75, 0.66) + e, cg));
      ceilLamp = 0.5 + 5.5 * mix(tp.x * tp.y, 0.16, smoothstep(0.08, 0.25, max(e.x, e.y)));
    }
    else ceilLamp = 1.0 + 3.0 * smoothstep(0.32, 0.18, length((h.xz - vec2(W * 0.5, -D * 0.45)) / vec2(W, D)));
  }
  float dayL = (kind > 1.5 ? 0.3 : 0.14) * mix(1.0, 0.4, dk);
  vec3 nightL = lampC * lit * ceilLamp * mix(1.3, 0.7, dk) * (kind > 1.5 ? 1.1 + 0.5 * fh1(vec2(rs, 8.8)) : offc ? 0.8 : 0.7 + 0.8 * fh1(vec2(rs, 8.1)));
  // (an office at work has its ceiling panels on by day too; the screens glow)
  vec3 L = vec3(dayL) * day + nightL * uNightF + vec3(0.004);
  if (offc) L += lampC * lit * 0.3 * day * mix(1.0, 0.55, dk) * ceilLamp;
  return c * sh * L + vec3(0.5, 0.66, 0.92) * scr * (0.7 + 0.5 * day);
}
// goods on a shelf and clothes on a rail: packaging in labels, white boxes, dark bottles and kraft; cloth mostly in neutrals
vec3 goodsCol(float h){
  vec3 a = 0.5 + 0.5 * cos(6.2832 * (h * 0.9 + vec3(0.0, 0.33, 0.67)));
  float k = fract(h * 7.31);
  return k < 0.25 ? vec3(0.8, 0.79, 0.75) : (k < 0.4 ? vec3(0.07) : (k < 0.5 ? vec3(0.5, 0.38, 0.25) : a * 0.7));
}
vec3 clothCol(float h){
  vec3 a = 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67)));
  float k = fract(h * 5.13);
  return k < 0.3 ? vec3(0.06) : (k < 0.5 ? vec3(0.78, 0.76, 0.72) : (k < 0.62 ? vec3(0.38, 0.4, 0.43) : mix(vec3(0.4), a, 0.55) * 0.8));
}
// a wall of shelving (to 2.1 m): shelf boards, rows of goods with gaps; or two tiers of hanging clothes
vec3 shelfWall(float a, float y, float rs, float clothes, float fk, vec3 wc){
  if (y > 2.15) return wc;
  if (clothes > 0.5) {
    float tier = y > 1.05 ? 1.0 : 0.0, y0 = tier > 0.5 ? 1.12 : 0.3, y1 = tier > 0.5 ? 1.95 : 1.0;
    if (y > y1 + 0.03 && y < y1 + 0.06) return vec3(0.55);   // the rail
    float k = floor(a / 0.055), gk = fh1(vec2(k, tier + rs * 9.0));
    float len = y1 - (y1 - y0) * (0.55 + 0.45 * fh1(vec2(floor(k / 3.0), tier + rs)));
    if (y > y1 || y < len) return wc * 0.55;
    return mix(vec3(0.3), clothCol(fh1(vec2(floor(k / 2.0), tier * 3.0 + rs * 5.0))) * (0.8 + 0.25 * gk), fk);
  }
  float row = floor(y / 0.42), fy = y - row * 0.42;
  if (fy < 0.035) return vec3(0.62, 0.61, 0.6);
  float col = floor(a / 0.085 + row * 0.37);
  float hh = fh1(vec2(col, row + rs * 13.0));
  float top = 0.035 + 0.3 * (0.55 + 0.45 * fh1(vec2(col + 7.0, row + rs)));
  vec3 g = (hh < 0.1 || fy > top) ? vec3(0.08) : goodsCol(fh1(vec2(col * 1.7, row + rs * 3.0))) * (0.85 + 0.3 * fh1(vec2(col, row * 7.0)));
  return mix(vec3(0.3, 0.28, 0.26), g, fk);
}
// a shop seen through its window. Its kind comes from its seed: goods (market, pharmacy), clothes, a cafe, or a service
// counter (salon, office). Shelving or rails along the walls, a gondola, a rack, tables or a counter in the room, a
// tiled or wooden floor, a dark ceiling with light panels that are on in the daytime too.
// a row of washers with dryers stacked over them (to 1.9 m): white fronts, round dark doors with a chrome ring
vec3 washerWall(float a, float y, float fk, vec3 wc){
  if (y > 1.95) return wc;
  float k = floor(a / 0.72), la = a - k * 0.72;
  if (la < 0.03) return vec3(0.2);
  float row = y > 0.98 ? 1.0 : 0.0, ly = y - row * 0.98;
  vec2 q = vec2(la - 0.375, ly - 0.5);
  float r = length(q);
  vec3 c = vec3(0.86, 0.86, 0.84);
  if (r < 0.23) c = mix(vec3(0.08, 0.1, 0.12), vec3(0.6), smoothstep(0.19, 0.22, r));
  if (ly > 0.82) c = vec3(0.7, 0.71, 0.72);
  return mix(vec3(0.6), c, fk);
}
// a shop seen through its window, by the business on its sign: goods (market, pharmacy), clothes, tables (cafes,
// restaurants), a counter (salons, offices), a dark bar with neon and lit bottles (bars, clubs, arcades), or washers.
// Shelving or rails along the walls, a gondola, a rack, tables or a counter in the room, a tiled or wooden floor,
// a ceiling with light panels that are on in the daytime too, and off when the shop is shut.
vec3 shopRoom(vec3 o, vec3 rd, float W, float Hf, float D, float rs, float lit, float px, float st){
  float tx = rd.x > 0.0 ? (W - o.x) / rd.x : -o.x / min(rd.x, -1e-4);
  float ty = rd.y > 0.0 ? (Hf - o.y) / rd.y : -o.y / min(rd.y, -1e-4);
  float tz = D / max(-rd.z, 1e-4);
  float t = min(tx, min(ty, tz));
  vec3 h = o + rd * t;
  bool bar = st > 3.5 && st < 4.5, wash = st > 4.5;
  float fk = 1.0 - smoothstep(0.02, 0.05, px * (1.0 + t * 0.25));
  float wk = fh1(vec2(rs, 7.7));
  vec3 wc = mix(vec3(0.74, 0.7, 0.62), vec3(0.52, 0.55, 0.57), fh1(vec2(rs, 3.1)));
  if (wk < 0.25) wc = vec3(0.13, 0.13, 0.14);
  else if (wk < 0.4) wc = vec3(0.42, 0.27, 0.18);
  else if (wk < 0.5) wc = mix(vec3(0.22, 0.4, 0.38), vec3(0.55, 0.28, 0.22), fh1(vec2(rs, 2.2)));
  if (bar) wc = mix(vec3(0.05, 0.045, 0.05), vec3(0.16, 0.08, 0.06), fh1(vec2(rs, 3.3)));
  if (wash) wc = vec3(0.8, 0.82, 0.8);
  vec3 lampC = mix(vec3(1.0, 0.82, 0.62), vec3(0.92, 0.96, 1.0), step(0.5, fh1(vec2(rs, 4.4))));
  if (wash) lampC = vec3(0.9, 0.96, 1.0);
  vec3 neon = 0.5 + 0.5 * cos(6.2832 * (fh1(vec2(rs, 8.8)) + vec3(0.0, 0.33, 0.67)));
  neon = normalize(neon + 0.05) * 1.2;
  vec3 c; float sh = 1.0, glow = 0.0; vec3 glowC = lampC;
  if (t == tz) {
    // the back wall: shelving, rails, a cafe's menu boards over its counter, a bar's lit bottles, washers
    if (st < 1.5) c = shelfWall(h.x, h.y, rs, st, fk, wc);
    else if (st < 2.5) { c = wc; vec2 mb = vec2(abs(h.x - W * 0.5) / (W * 0.3), abs(h.y - 2.25) / 0.32); if (max(mb.x, mb.y) < 1.0) { c = vec3(0.05); glow = 0.25 * step(0.5, fh1(floor(h.xy * vec2(18.0, 9.0)))) * fk; } }
    else if (bar) {
      c = wc;
      if (h.y > 1.15 && h.y < 2.25 && abs(h.x - W * 0.5) < W * 0.42) {
        float k = floor(h.x / 0.09), ly = fract((h.y - 1.15) / 0.36) * 0.36;
        float bt = 0.18 + 0.12 * fh1(vec2(k, floor((h.y - 1.15) / 0.36) + rs));
        c = ly < 0.03 ? vec3(0.3) : (ly < bt && fract(h.x / 0.09) > 0.25 ? goodsCol(fh1(vec2(k, rs))) * 0.6 : vec3(0.02));
        glow = 0.9 * fk; glowC = vec3(1.0, 0.75, 0.45);
      }
      if (abs(h.y - 2.6) < 0.05) { glow = 2.5; glowC = neon; }
    }
    else if (wash) c = washerWall(h.x, h.y, fk, wc);
    else c = wc;
    sh = 0.85;
  } else if (t == tx) {
    c = st < 1.5 ? shelfWall(-h.z, h.y, rs + 0.31 * sign(rd.x), st, fk, wc) : wash ? washerWall(-h.z, h.y, fk, wc) : wc;
    if (bar && abs(h.y - 2.6) < 0.05) { glow = 2.5; glowC = neon; }
    sh = 0.75;
  } else if (rd.y > 0.0) {
    vec2 q = vec2(h.x, -h.z) / 1.6, f = abs(fract(q) - 0.5);
    c = bar ? vec3(0.03) : vec3(0.2);
    glow = mix(0.31, step(f.x, 0.16) * step(f.y, 0.22) * 2.2, fk);   // (far off: their average, so they don't sparkle)
    if (bar) { glow *= 0.25; glowC = mix(lampC, neon, 0.5); }
  } else if (bar) {
    vec2 q = vec2(h.x, -h.z);
    c = vec3(0.07, 0.05, 0.04) * (0.8 + 0.4 * fh1(floor(q / vec2(0.15, 1.2))));
    sh = 0.8;
  } else if (wash) {
    vec2 q = floor(vec2(h.x, -h.z) / 0.3);
    c = mod(q.x + q.y, 2.0) < 0.5 ? vec3(0.75) : vec3(0.12);
    c = mix(vec3(0.45), c, fk); sh = 0.8;
  } else {
    vec2 q = vec2(h.x, -h.z);
    if (fh1(vec2(rs, 5.3)) < 0.5) { c = vec3(0.3, 0.2, 0.13) * (0.85 + 0.3 * fh1(vec2(floor(q.x / 0.14), floor(q.y / 1.2 + floor(q.x / 0.14) * 0.5)))); }
    else { vec2 f = abs(fract(q / 0.6) - 0.5); c = vec3(0.4, 0.39, 0.37) * (1.0 - 0.3 * step(0.47, max(f.x, f.y)) * fk); }
    sh = 0.8;
  }
  // what stands in the room: a gondola of goods, a clothes rack, two cafe tables, or a counter
  vec3 b0, b1;
  if (st < 0.5) { b0 = vec3(W * 0.28, 0.0, -D * 0.62); b1 = vec3(W * 0.72, 1.45, -D * 0.4); }
  else if (st < 1.5) { b0 = vec3(W * 0.18, 0.5, -D * 0.47); b1 = vec3(W * 0.82, 1.4, -D * 0.42); }
  else if (st < 2.5) { b0 = vec3(W * 0.1, 0.0, -D * 0.82); b1 = vec3(W * 0.9, 1.05, -D * 0.68); }
  else if (bar) { b0 = vec3(W * 0.08, 0.0, -D * 0.86); b1 = vec3(W * 0.92, 1.1, -D * 0.74); }
  else if (wash) { b0 = vec3(W * 0.3, 0.0, -D * 0.6); b1 = vec3(W * 0.7, 0.9, -D * 0.45); }
  else { b0 = vec3(W * 0.12, 0.0, -D * 0.72); b1 = vec3(W * 0.62, 1.08, -D * 0.6); }
  vec2 bh = boxHit(o, rd, b0, b1);
  float dk = clamp(-h.z / D, 0.0, 1.0), tHit = t;
  if (bh.x > 0.0 && bh.x < bh.y && bh.x < t) {
    tHit = bh.x;
    vec3 hp = o + rd * bh.x;
    vec3 inv = 1.0 / (sign(rd) * max(abs(rd), vec3(1e-5)));
    vec3 mn = min((b0 - o) * inv, (b1 - o) * inv);
    float face = mn.x >= bh.x - 1e-4 ? 0.0 : (mn.y >= bh.x - 1e-4 ? 1.0 : 2.0);
    if (st < 0.5) c = face > 1.5 ? shelfWall(hp.x, hp.y, rs + 0.77, 0.0, fk, vec3(0.6)) : vec3(0.55, 0.54, 0.52);
    else if (st < 1.5) c = face > 1.5 ? shelfWall(hp.x, hp.y + 0.62, rs + 0.53, 1.0, fk, vec3(0.2)) : vec3(0.25);
    else if (st < 2.5) c = face > 0.5 && face < 1.5 ? vec3(0.62, 0.6, 0.56) : vec3(0.32, 0.22, 0.15) * (0.85 + 0.2 * fh1(vec2(floor(hp.x * 8.0), 1.0)));
    else if (bar) c = face > 0.5 && face < 1.5 ? vec3(0.12, 0.08, 0.06) : vec3(0.18, 0.1, 0.06) * (0.85 + 0.3 * fh1(vec2(floor(hp.x * 6.0), 2.0)));
    else if (wash) c = face > 0.5 && face < 1.5 ? vec3(0.7) : vec3(0.5, 0.52, 0.55);
    else c = face > 0.5 && face < 1.5 ? vec3(0.7, 0.68, 0.64) : mix(vec3(0.15), vec3(0.6, 0.58, 0.55), fh1(vec2(rs, 6.6)));
    sh = face > 0.5 && face < 1.5 ? 1.0 : 0.8; glow = 0.0;
    dk = clamp(-hp.z / D, 0.0, 1.0);
  }
  // cafe tables near the window
  if (st > 1.5 && st < 2.5) {
    for (int i = 0; i < 2; i++) {
      float cxT = W * (i == 0 ? 0.28 : 0.68);
      vec2 th = boxHit(o, rd, vec3(cxT - 0.35, 0.71, -D * 0.38), vec3(cxT + 0.35, 0.75, -D * 0.25));
      vec2 lh = boxHit(o, rd, vec3(cxT - 0.03, 0.0, -D * 0.33), vec3(cxT + 0.03, 0.71, -D * 0.3));
      if (th.x > 0.0 && th.x < th.y && th.x < tHit) { c = vec3(0.3, 0.21, 0.14); sh = 0.9; glow = 0.0; tHit = th.x; }
      else if (lh.x > 0.0 && lh.x < lh.y && lh.x < tHit) { c = vec3(0.06); sh = 0.8; glow = 0.0; tHit = lh.x; }
    }
  }
  float day = 1.0 - uNightF;
  // open, the lights are on day and night and the room dims toward the back; shut, only daylight from the window
  vec3 L = lampC * lit * (0.2 * day + 0.85 * uNightF) * (bar ? 0.45 : 1.0) * mix(1.15, 0.6, dk) + vec3(0.035 * day * (1.0 - lit) + 0.004);
  return c * sh * L + glowC * glow * lit;
}
void facadeEval(vec3 tintIn){
  vec3 N = normalize(vWN);
  vec3 Tg = normalize(vec3(N.z, 0.0, -N.x));
  vec3 Up = vec3(0.0, 1.0, 0.0);
  vec3 V = normalize(cameraPosition - vWP);
  vec3 tv = vec3(dot(V, Tg), dot(V, Up), dot(V, N));
  vec3 tl = vec3(dot(uSunL, Tg), dot(uSunL, Up), dot(uSunL, N));
  float wt = vF0.x, fH = vF0.y, bW = vF0.z, seed = vF0.w;
  float winW = vF1.x, winH = vF1.y, sill = vF1.z, rec = vF1.w;
  float gH = vF2.x, gT = vF2.y, nFl = vF2.z, gl = vF2.w;
  float mullT = vF3.x, frC = vF3.y, xtra = vF3.z, doorU = vF3.w;
  float glT = gT > 3.5 ? 0.0 : gl;
  float u = vFU.x, y = vFU.y;
  vec2 P = vec2(u, y);
  float px = max(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(y), dFdy(y))));
  // (for the rooms behind the glass: how wide a pixel is per metre of distance, and how far the glass is)
  float camD = length(cameraPosition - vWP);
  vec2 pa = vec2(px * abs(tv.z) / max(camD, 0.1), camD);
  vec3 alb, nT; float rough;
  vec3 tint = tintIn;
  if (wt > 3.5 && wt < 4.5 && glT > 0.5) tint = glassTint(glT) * 0.9;   // spandrel glass on curtain walls
  wallSurf(wt, P, tint, alb, rough, nT);
  float metal = (wt > 3.5 && wt < 4.5) ? (glT > 0.5 ? 0.8 : 0.35) : (wt > 4.5 && wt < 5.5 ? 0.5 : 0.0);
  if (wt > 3.5 && wt < 4.5 && glT > 0.5) { rough = 0.12; vec2 pc2 = floor(P / vec2(1.5, 1.0)); nT = normalize(vec3((fh1(pc2) - 0.5) * 0.06, (fh1(pc2 + 9.0) - 0.5) * 0.06, 1.0)); }
  vec3 em = vec3(0.0);
  float sun = 1.0, ao = 1.0;
  // how well-off this wall's street is (the spare attribute carries it; walls that don't say are middling)
  uint xiW = uint(xtra + 0.5), wlW = xiW >> 16u;
  bool poorW = wlW == 1u, richW = wlW >= 3u;
  // weathering: patchy paint, grime splashed up from the street, streaks
  float big = fvn(P * vec2(0.11, 0.07) + seed * 91.0);
  alb *= 0.88 + 0.22 * big;
  alb *= mix(richW ? 0.86 : 0.66, 1.0, smoothstep(0.05, 1.2, y));
  ao = mix(0.55, 1.0, smoothstep(0.0, 1.5, y));
  if (poorW) {
    // hard-up streets: patch-painted squares, grime up from the pavement, water streaks from the roof
    float blot = smoothstep(0.55, 0.72, fvn(floor(P * vec2(0.6, 0.9)) * 0.37 + seed * 13.0));
    alb = mix(alb, alb * vec3(1.05, 1.04, 0.98) + 0.035, blot * 0.65);
    alb *= 1.0 - 0.24 * smoothstep(1.8, 0.0, y) * fvn(P * vec2(1.3, 0.8) + 4.0);
    alb *= 1.0 - 0.14 * smoothstep(0.6, 0.92, fvn(vec2(u * 2.2, y * 0.12) + seed * 3.0));
  }
  // tags sprayed on the lower walls: most walls in the poor end of town, a few elsewhere, never where the money is
  float grafK = poorW ? 0.5 : (richW ? 0.0 : 0.06);
  if (grafK > 0.0 && y > 0.25 && y < 2.9) {
    float cw = 3.4, gi = floor(u / cw), gr = fh1(vec2(gi, seed * 7.1));
    if (gr < grafK) {
      float wT = 1.4 + 1.2 * fh1(vec2(gi, 3.3)), hT = wT * 0.42, x0t = (cw - wT) * fh1(vec2(gi, 5.5)), y0t = 0.35 + 0.9 * fh1(vec2(gi, 6.6));
      vec2 tc = vec2((u - gi * cw - x0t) / wT, (y - y0t) / hT);
      if (tc.x > 0.0 && tc.x < 1.0 && tc.y > 0.0 && tc.y < 1.0) {
        float ti = floor(fh1(vec2(gi, seed + 9.9)) * 32.0);
        vec4 tg = texture2D(tGraf, (vec2(mod(ti, 8.0), floor(ti / 8.0)) + vec2(tc.x, tc.y)) / vec2(8.0, 4.0));
        alb = mix(alb, tg.rgb, tg.a * (0.75 + 0.2 * big));
        rough = mix(rough, 0.55, tg.a);
      }
    }
  }
  vec3 wallAlb = alb; float wallRough = rough;
  vec3 n = normalize(Tg * nT.x + Up * nT.y + N * nT.z);
  float lodK = smoothstep(0.1, 0.3, px / max(min(bW, fH), 0.5));
  vec3 rd = -tv;
  float iz = 1.0 / max(-rd.z, 0.04);
  vec2 sl = rd.xy * iz;
  float day = 1.0 - uNightF;
  // ---------------- ground floor ----------------
  if (y < gH && gT > 0.5 && gT < 3.5) {
    if (gT < 1.5) {
      // shopfronts: pilasters, a sign board, display windows over a kick plate, a door at one end
      float unitW = clamp(bW * 2.0, 4.6, 9.0);
      float ui = floor(u / unitW), lu = u - ui * unitW;
      // the business: the same hash, sign and hours the game uses for the room behind the glass
      uint hsh = shopHash(uint(ui), xiW & 0xFFFFu);
      uint sidx = signFor(hsh, wlW > 0u ? wlW - 1u : 1u);
      float rs = float(hsh >> 8u) * (1.0 / 16777216.0);
      bool shopOpen = shopOpenAt(sidx, uHour);
      float view = SIGN_VIEW[sidx];
      float pil = 0.42, sy0 = gH - 1.3, sy1 = gH - 0.32;
      if (lu > pil && lu < unitW - pil) {
        // a shop whose real room is built right now: leave its window and door open to it
        if (y < sy0 - 0.12 && shopCut(vWP)) discard;
        if (y > sy0 && y < sy1) {
          float bw = unitW - 2.0 * pil, bh = sy1 - sy0, span = min(bh * 8.0, bw);
          float cu = 0.5 + (lu - unitW * 0.5) / span;
          float idx = float(sidx);
          vec2 cell = vec2(mod(idx, 4.0), 15.0 - floor(idx / 4.0));
          vec2 suv = (cell + vec2(clamp(cu, 0.003, 0.997), clamp((y - sy0) / bh, 0.02, 0.98))) / vec2(4.0, 16.0);
          alb = texture2D(tSigns, suv).rgb; rough = 0.45; metal = 0.0; n = N; ao = 1.0;
          if (poorW) alb *= 0.8 + 0.2 * fvn(P * vec2(3.0, 6.0));
          em += texture2D(tSignsE, suv).rgb * uNightF * (shopOpen ? 1.0 : 0.0) * step(0.12, fh1(vec2(rs, 3.3))) * 2.4;
        } else if (y > 0.45 && y < sy0 - 0.12) {
          float x0 = pil, x1 = unitW - pil, y0 = 0.45, y1 = sy0 - 0.12, r2 = 0.14;
          float cx = lu, cy = y;
          float xl = x0 - cx, xr = x1 - cx, yb = y0 - cy, yt = y1 - cy;
          float sx = sl.x > 1e-5 ? xr / sl.x : (sl.x < -1e-5 ? xl / sl.x : 1e5);
          float sy = sl.y > 1e-5 ? yt / sl.y : (sl.y < -1e-5 ? yb / sl.y : 1e5);
          float s = min(r2, min(sx, sy));
          vec2 hp = sl * s;
          if (tl.z > 0.02) { vec2 q = hp + tl.xy * (s / tl.z); sun = step(xl, q.x) * step(q.x, xr) * step(yb, q.y) * step(q.y, yt); } else sun = 0.0;
          if (s < r2 - 1e-4) { n = sx < sy ? (sl.x > 0.0 ? -Tg : Tg) : (sl.y > 0.0 ? -Up : Up); alb *= 0.85; ao *= 0.8; }
          else {
            vec2 g = vec2(cx + hp.x - x0, cy + hp.y - y0), ws = vec2(x1 - x0, y1 - y0);
            float doorX = ws.x - 1.15;
            float fd = min(min(g.x, ws.x - g.x), min(g.y, ws.y - g.y));
            bool isDoor = g.x > doorX;
            float mull = min(abs(g.x - doorX), isDoor ? abs(g.y - 2.15) : abs(fract(g.x / 1.6 + 0.5) - 0.5) * 1.6);
            bool frame = fd < 0.06 || mull < 0.045;
            // shut for the night: a roll-down shutter on the poorer streets (sprayed with tags), dark glass elsewhere
            bool shutter = !shopOpen && (poorW || (!richW && fh1(vec2(rs, 2.9)) < 0.5));
            if (shutter) {
              float rib = fract(g.y / 0.075), rk = 1.0 - smoothstep(0.012, 0.03, px);
              alb = vec3(0.46, 0.47, 0.48) * mix(0.95, 0.8 + 0.2 * smoothstep(0.0, 0.3, rib), rk) * (0.85 + 0.25 * big);
              n = normalize(N + Up * (0.45 - smoothstep(0.0, 0.3, rib)) * 0.4 * rk); rough = 0.5; metal = 0.55;
              if (poorW && fh1(vec2(rs, 6.1)) < 0.75) {
                vec2 tc = vec2(g.x / ws.x, g.y / ws.y * 1.6 - 0.25);
                if (tc.y > 0.0 && tc.y < 1.0) { float ti = floor(fh1(vec2(rs, 4.2)) * 32.0); vec4 tg = texture2D(tGraf, (vec2(mod(ti, 8.0), floor(ti / 8.0)) + tc) / vec2(8.0, 4.0)); alb = mix(alb, tg.rgb, tg.a * 0.85); }
              }
            }
            else if (frame) { alb = frameColor(1.0 + step(0.6, rs) * 2.0); rough = 0.4; metal = 0.6; n = N; }
            else {
              vec3 ins = shopRoom(vec3(g.x, g.y, 0.0), normalize(rd), ws.x, ws.y + 0.6, 6.5, rs, shopOpen ? 1.0 : 0.0, px, view);
              if (isDoor && abs(g.y - 1.05) < 0.03 && g.x < doorX + 0.25) { alb = vec3(0.6); metal = 1.0; rough = 0.3; }
              else {
                float F = 0.04 + 0.96 * pow(1.0 - clamp(tv.z, 0.0, 1.0), 5.0);
                em += ins * mix(0.9, 1.0, uNightF) * (1.0 - F);
                alb = glassTint(0.0); rough = 0.05; metal = 0.0; n = N;
              }
            }
            ao = 1.0;
          }
        } else if (y <= 0.45) { alb = mix(vec3(0.12, 0.11, 0.1), vec3(0.45, 0.42, 0.38), fh1(vec2(rs, 1.9))) * (0.9 + 0.1 * big); rough = 0.5; n = N; }
        else { alb = frameColor(1.0); rough = 0.45; metal = 0.5; n = N; }
      }
    } else if (gT < 2.5) {
      // tower lobby: tall glass set back behind columns, doors in the middle
      float x0 = 0.18, x1 = bW - 0.18;
      float bx = u / bW, bi = floor(bx), cx = (bx - bi) * bW;
      float y0 = 0.0, y1 = gH - 0.6, r2 = 0.9;
      float xl = x0 - cx, xr = x1 - cx, yb = y0 - y, yt = y1 - y;
      if (cx > x0 && cx < x1 && y < y1) {
        float sx = sl.x > 1e-5 ? xr / sl.x : (sl.x < -1e-5 ? xl / sl.x : 1e5);
        float sy = sl.y > 1e-5 ? yt / sl.y : 1e5;
        float s = min(r2, min(sx, sy));
        vec2 hp = sl * s;
        if (tl.z > 0.02) { vec2 q = hp + tl.xy * (s / tl.z); sun = step(xl, q.x) * step(q.x, xr) * step(q.y, yt); } else sun = 0.0;
        if (s < r2 - 1e-4) {
          if (sx < sy) { n = sl.x > 0.0 ? -Tg : Tg; alb = granite(vec2(s * 3.0 + u, y + hp.y), px, seed); rough = 0.2; metal = 0.0; ao = 0.8; }
          else {
            // the soffit over the glass: pale panels with a downlight every metre and a half
            n = -Up; alb = vec3(0.6, 0.59, 0.57); rough = 0.6; metal = 0.0; ao = 0.85;
            vec2 sp = vec2(cx + hp.x, s);
            float dl = length(vec2((fract(sp.x / 1.5) - 0.5) * 1.5, sp.y - r2 * 0.5));
            em += vec3(2.4, 2.1, 1.7) * (1.0 - smoothstep(0.05, 0.075, dl)) * (0.4 + 0.6 * uNightF);
          }
        }
        else {
          vec2 g = vec2(cx + hp.x - x0, y + hp.y);
          float mull = min(abs(fract(g.x / 1.5 + 0.5) - 0.5) * 1.5, abs(g.y - 2.6));
          if (mull < 0.04) { alb = frameColor(3.0); metal = 0.8; rough = 0.35; n = N; }
          else {
            vec3 ins = lobbyRoom(vec3(g.x, g.y, 0.0), normalize(rd), x1 - x0, gH - 0.3, 9.0, fh1(vec2(seed, 4.7)), bi, pa);
            float F = 0.04 + 0.96 * pow(1.0 - clamp(tv.z, 0.0, 1.0), 5.0);
            // (a lobby is lit the same all day; at night it needs less to stand out)
            em += ins * (1.0 - F) * mix(0.9, 0.6, uNightF); alb = vec3(0.05, 0.06, 0.07); rough = 0.03; metal = 0.35; n = N;
          }
          ao = 1.0;
        }
      } else if (y >= y1) {
        // a bronze fascia over the glass, a cove light along its foot
        alb = vec3(0.24, 0.19, 0.14) * (0.9 + 0.1 * big); metal = 0.75; rough = 0.32; n = N;
        em += vec3(2.0, 1.6, 1.15) * (1.0 - smoothstep(0.025, 0.05, abs(y - y1 - 0.06))) * (0.15 + 0.85 * uNightF);
      } else { alb = granite(P, px, seed); rough = 0.2; metal = 0.0; n = N; ao = 1.0; }
    } else {
      // loading bays: roll-up doors in every other bay
      float unitW = bW * 2.0;
      float ui = floor(u / unitW), lu = u - ui * unitW;
      float rs = fh1(vec2(ui + seed * 23.0, 4.0));
      float dw = min(4.2, unitW - 1.2), dh = min(gH - 0.7, 4.4);
      if (rs < 0.6 && abs(lu - unitW * 0.5) < dw * 0.5 && y < dh) {
        float sl2 = fract(y / 0.11), sk = 1.0 - smoothstep(0.018, 0.045, px);
        vec3 dc = rs < 0.2 ? vec3(0.62, 0.62, 0.6) : (rs < 0.4 ? vec3(0.32, 0.38, 0.46) : vec3(0.7, 0.66, 0.55));
        alb = dc * mix(0.96, 0.82 + 0.18 * smoothstep(0.0, 0.25, sl2), sk) * (0.85 + 0.25 * big) * mix(0.7, 1.0, smoothstep(0.0, 0.8, y));
        n = normalize(N + Up * (0.5 - smoothstep(0.0, 0.25, sl2)) * 0.6 * sk); rough = 0.5; metal = 0.5;
        if (abs(lu - unitW * 0.5) > dw * 0.5 - 0.12 || y > dh - 0.15) { alb = vec3(0.2, 0.2, 0.21); n = N; }
      }
    }
  }
  // ---------------- upper floors (and every floor of a house) ----------------
  else if (y >= gH && lodK < 0.999) {
    float fy = (y - gH) / fH, fi = floor(fy), ly = fy - fi;
    float bx = u / bW, bi = floor(bx), lx = bx - bi;
    float cx = lx * bW, cy = ly * fH;
    bool house = gT > 3.5;
    // a house's front door and garage door
    bool skip = false;
    if (house && fi < 0.5) {
      float gdu = gl;
      if (gdu > 0.0 && abs(u - gdu) < 2.6 && y < 2.35) {
        float gx = u - (gdu - 2.6);
        float pan = fract(y / 0.55);
        alb = vec3(0.86, 0.84, 0.8) * (0.85 + 0.15 * smoothstep(0.0, 0.12, pan)) * mix(0.75, 1.0, smoothstep(0.0, 0.6, y));
        n = normalize(N + Up * (0.4 - smoothstep(0.0, 0.12, pan)) * 0.5); rough = 0.55; metal = 0.0; ao = 0.9;
        if (gx < 0.1 || gx > 5.1 || y > 2.25) { alb = vec3(0.9); n = N; }
        skip = true;
      }
      if (doorU > 0.0 && abs(u - doorU) < 0.62 && y < 2.3) {
        float dx = u - doorU;
        vec3 dc = mix(vec3(0.32, 0.18, 0.1), vec3(0.12, 0.2, 0.3), step(0.6, fh1(vec2(seed, 2.0))));
        alb = dc * (0.9 + 0.1 * fvn(P * vec2(8.0, 0.6)));
        float pnl = step(0.1, abs(fract((dx + 0.5) / 0.5) - 0.5)) * step(0.15, abs(fract(y / 0.7) - 0.5));
        alb *= 0.9 + 0.1 * pnl; rough = 0.6; n = N; sun = 1.0; ao = 0.85;
        if (abs(dx) > 0.52 || y > 2.2) { alb = vec3(0.86, 0.84, 0.8); }
        if (abs(dx - 0.36) < 0.03 && abs(y - 1.0) < 0.03) { alb = vec3(0.7, 0.6, 0.3); metal = 1.0; rough = 0.3; }
        // porch light
        if (abs(dx - 0.85) < 0.07 && abs(y - 2.05) < 0.1) em += vec3(1.0, 0.7, 0.4) * 3.0 * uNightF;
        skip = true;
      }
      if (abs(u - doorU) < 1.1 || (gdu > 0.0 && abs(u - gdu) < 3.4)) skip = true;
    }
    if (!skip && fi < nFl) {
      float x0 = (0.5 - winW * 0.5) * bW, x1 = (0.5 + winW * 0.5) * bW;
      float y0 = sill * fH, y1 = (sill + winH) * fH;
      // sill under punched windows
      if (rec > 0.07 && wt < 3.5 && cx > x0 - 0.06 && cx < x1 + 0.06 && cy > y0 - 0.07 && cy < y0) { alb = mix(alb, vec3(0.72, 0.7, 0.66) * (0.85 + 0.2 * big), 0.7); n = normalize(N * 0.6 + Up * 0.8); }
      // grime streaks from the window corners
      if (rec > 0.07 && wt < 3.5 && cy < y0 && cy > y0 - 1.3) { float st = smoothstep(0.08, 0.0, min(abs(cx - x0), abs(cx - x1))) * (1.0 - (y0 - cy) / 1.3); alb *= 1.0 - 0.18 * st * fvn(vec2(cx * 14.0, cy * 2.0)); }
      if (cx > x0 && cx < x1 && cy > y0 && cy < y1) {
        float xl = x0 - cx, xr = x1 - cx, yb = y0 - cy, yt = y1 - cy;
        float sx = sl.x > 1e-5 ? xr / sl.x : (sl.x < -1e-5 ? xl / sl.x : 1e5);
        float sy = sl.y > 1e-5 ? yt / sl.y : (sl.y < -1e-5 ? yb / sl.y : 1e5);
        float s = min(rec, min(sx, sy));
        vec2 hp = sl * s;
        float sv = 0.0;
        if (tl.z > 0.02) { vec2 q = hp + tl.xy * (s / tl.z); sv = smoothstep(xl - 0.015, xl + 0.015, q.x) * smoothstep(xr + 0.015, xr - 0.015, q.x) * smoothstep(yb - 0.015, yb + 0.015, q.y) * smoothstep(yt + 0.015, yt - 0.015, q.y); }
        sun = sv;
        if (s < rec - 1e-4) {
          n = sx < sy ? (sl.x > 0.0 ? -Tg : Tg) : (sl.y > 0.0 ? -Up : Up);
          alb *= 0.9; ao *= 0.78; rough = max(rough, 0.8); metal = 0.0;
        } else {
          vec2 g = vec2(cx + hp.x - x0, cy + hp.y - y0), ws = vec2(x1 - x0, y1 - y0);
          float fd = min(min(g.x, ws.x - g.x), min(g.y, ws.y - g.y));
          float mull = 1e3;
          if (mullT > 0.5 && mullT < 1.5) mull = abs(g.x - ws.x * 0.5);
          else if (mullT > 1.5 && mullT < 2.5) mull = min(abs(g.x - ws.x * 0.5), abs(g.y - ws.y * 0.64));
          else if (mullT > 2.5 && mullT < 3.5) { vec2 pc = ws / vec2(max(2.0, floor(ws.x / 0.55)), max(2.0, floor(ws.y / 0.5))); vec2 m2 = abs(fract(g / pc + 0.5) - 0.5) * pc; mull = min(m2.x, m2.y) * 1.6; }
          else if (mullT > 3.5 && mullT < 4.5) mull = abs(g.y - ws.y * 0.86);
          else if (mullT > 4.5) mull = abs(g.y - ws.y * 0.5);
          float fw = mullT > 3.5 && mullT < 4.5 ? 0.05 : 0.055;
          float aa = px * 0.7;
          float frameK = 1.0 - smoothstep(fw - aa, fw + aa, min(fd, mull + fw * 0.45));
          float rs = fh1(vec2(bi + seed * 131.0, fi + seed * 17.0));
          float office = step(0.5, glT);
          // offices fill up through the morning and empty out after five (whole floors at a time, a desk or two empty)
          float occF = office > 0.5 ? step(fh1(vec2(fi, seed * 3.3)), uWork * 1.1) : 0.0, occ = occF * step(fh1(vec2(rs, 19.9)), 0.82);
          float litR = office > 0.5 ? max(step(fh1(vec2(fi, seed * 7.0)), uLit * (1.15 - 0.45 * uNightF)) * step(rs, 0.88), occF) : step(rs, uLit);
          vec3 ins = room(vec3(g.x + x0, g.y + y0, 0.0), normalize(rd), bW, fH, office > 0.5 ? 7.5 : 4.6, rs, litR, office, occ, fh1(vec2(fi + 0.5, seed * 5.1 + (office > 0.5 ? 0.0 : bi))), pa);
          // blinds or curtains in about half the windows
          float bl = fh1(vec2(rs, 9.1));
          if (bl < 0.42) {
            float cover = 0.12 + 0.75 * fh1(vec2(rs, 2.2));
            if (g.y > ws.y * (1.0 - cover)) ins = vec3(0.72, 0.7, 0.64) * mix(0.937, 0.86 + 0.14 * step(0.45, fract(g.y / 0.045)), 1.0 - smoothstep(0.005, 0.012, px)) * (day * 0.2 + uNightF * (litR * 0.95 + 0.01) + 0.01);
          } else if (bl < 0.62 && office < 0.5) {
            float cw = 0.16 + 0.22 * fh1(vec2(rs, 4.4));
            if (g.x < ws.x * cw || g.x > ws.x * (1.0 - cw)) ins = mix(vec3(0.72, 0.64, 0.52), vec3(0.55, 0.26, 0.2), fh1(vec2(rs, 6.6))) * (0.88 + 0.12 * sin(g.x * 38.0) * (1.0 - smoothstep(0.03, 0.07, px))) * (day * 0.17 + uNightF * (litR * 0.9 + 0.01) + 0.01);
          }
          if (litR < 0.5 && office < 0.5 && fh1(vec2(rs, 1.3)) < 0.07) ins += vec3(0.1, 0.17, 0.42) * (0.6 + 0.4 * sin(uTimeF * 6.0 + rs * 50.0)) * uNightF;
          // an air conditioner hanging in some older windows
          bool ac = office < 0.5 && wt < 2.5 && fh1(vec2(rs, 5.9)) < 0.1 && g.y < 0.42 && abs(g.x - ws.x * 0.5) < 0.34;
          float F = 0.04 + 0.96 * pow(1.0 - clamp(tv.z, 0.0, 1.0), 5.0);
          float trans = office > 0.5 ? 0.42 : 0.9;
          vec3 gAlb = glassTint(glT), gEm = ins * trans * (1.0 - F);
          float gRough = 0.05, gMetal = office > 0.5 ? 0.82 : 0.0;
          if (ac) { gAlb = vec3(0.62, 0.62, 0.6) * mix(0.9, 0.8 + 0.2 * step(0.5, fract(g.y / 0.04)), 1.0 - smoothstep(0.005, 0.011, px)); gEm = vec3(0.0); gRough = 0.6; gMetal = 0.2; }
          // security bars over the ground-floor windows where people can't afford to lose what's inside
          if (poorW && fi < 0.5 && fh1(vec2(bi, seed + 4.4)) < 0.8) {
            float bars = max(step(abs(fract(g.x / 0.12) - 0.5), 0.09), step(abs(fract(g.y / 0.55) - 0.5), 0.045));
            bars = mix(0.24, bars, 1.0 - smoothstep(0.025, 0.06, px));
            gAlb = mix(gAlb, vec3(0.06), bars); gEm *= 1.0 - bars; gRough = mix(gRough, 0.5, bars); gMetal = mix(gMetal, 0.5, bars);
          }
          vec3 fc = frameColor(frC);
          alb = mix(gAlb, fc, frameK); rough = mix(gRough, 0.4, frameK); metal = mix(gMetal, frC > 2.5 && frC < 3.5 ? 0.8 : 0.15, frameK);
          em += gEm * (1.0 - frameK);
          n = N; ao = 1.0;
          if (office > 0.5) n = normalize(N + (Tg * (fh1(vec2(bi, fi + 3.0)) - 0.5) + Up * (fh1(vec2(fi, bi + 7.0)) - 0.5)) * 0.05);
        }
      }
    }
  }
  // far away the window grid becomes a flat pattern (each window lit or dark), and very far an average tone
  if (lodK > 0.001 && y >= gH && y < gH + nFl * fH) {
    float area = winW * winH;
    float fy2 = (y - gH) / fH, fi2 = floor(fy2), ly2 = fy2 - fi2;
    float bi2 = floor(u / bW), lx2 = fract(u / bW);
    float rs2 = fh1(vec2(bi2 + seed * 131.0, fi2 + seed * 17.0));
    float off2 = step(0.5, glT);
    float lit2 = off2 > 0.5 ? step(fh1(vec2(fi2, seed * 7.0)), uLit * (1.15 - 0.45 * uNightF)) * step(rs2, 0.88) : step(rs2, uLit);
    float inW = step(abs(lx2 - 0.5), winW * 0.5) * step(sill, ly2) * step(ly2, sill + winH);
    float tiny = smoothstep(0.3, 0.7, px / max(min(bW, fH), 0.5));
    float wk = mix(inW, area, tiny);
    // (the same light colour floor by floor as up close)
    float tmp2 = fh1(vec2(fi2 + 0.5, seed * 5.1 + (off2 > 0.5 ? 0.0 : bi2)));
    vec3 litC = glT > 0.5 ? mix(vec3(0.66, 0.76, 0.88), vec3(0.88, 0.78, 0.62), tmp2) : mix(vec3(1.0, 0.66, 0.38), vec3(1.0, 0.8, 0.56), tmp2);
    vec3 farA = mix(wallAlb, glassTint(glT), wk * 0.9);
    // too small to resolve windows: whole floors still read as lit or dark bands
    float floorLit = off2 > 0.5 ? step(fh1(vec2(fi2, seed * 7.0)), uLit * (1.15 - 0.45 * uNightF)) : 0.35 + 0.65 * fh1(vec2(fi2 + seed, 2.0)) * uLit;
    vec3 farE = uNightF * litC * mix(lit2 * inW * 0.7, area * floorLit * 0.22, tiny);
    alb = mix(alb, farA, lodK); em = mix(em, farE, lodK);
    rough = mix(rough, mix(wallRough, 0.12, wk), lodK); metal = mix(metal, glT > 0.5 ? 0.75 * wk : 0.0, lodK);
    n = normalize(mix(n, N, lodK)); sun = mix(sun, 1.0, lodK); ao = mix(ao, 1.0, lodK);
  }
  // street lights wash the lower walls at night
  vec3 ll = lampLight(vWP + N * 2.0) * (1.0 - smoothstep(0.5, 6.0, y));
  em += alb * ll * 0.45;
  fAlb = alb; fRough = rough; fMetal = metal; fNrm = n; fEm = em; fSun = sun; fAO = ao;
  // (debugging: 1 = the glow alone, 2 = no glow, 3 = no reflections)
  if (uDbg > 0.5 && uDbg < 1.5) { fAlb = vec3(0.0); fMetal = 0.0; fRough = 1.0; fAO = 0.0; fSun = 0.0; }
  else if (uDbg > 1.5 && uDbg < 2.5) fEm = vec3(0.0);
  else if (uDbg > 2.5) { fMetal = 0.0; fRough = 1.0; }
}
`;

const Facade = {
  U: null,
  init() {
    const lamp = World.lampU;
    this.U = {
      tStucco: { value: Tex.stucco_c }, tStuccoN: { value: Tex.stucco_n }, tBrick: { value: Tex.brick_c }, tBrickN: { value: Tex.brick_n },
      tConc: { value: Tex.concrete_c }, tConcN: { value: Tex.concrete_n }, tCorr: { value: Tex.corr_c }, tCorrN: { value: Tex.corr_n },
      tSigns: { value: Tex.signs }, tSignsE: { value: Tex.signsE }, tLampMap: lamp.tLampMap, uLampRect: lamp.uLampRect, uLampOnF: World.lampOnU,
      uSunL: { value: Time.dirVec }, uNightF: Atmos.U.uNight, uLit: { value: 0.5 }, uTimeF: Atmos.U.uTime, uWork: { value: 0 }, uDbg: { value: 0 },
      tGraf: { value: Tex.graf }, uHour: { value: 12 }, uShopCutN: { value: 0 },
      uShopCut: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) },
    };
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m);
      Object.assign(sh.uniforms, this.U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aF0; attribute vec4 aF1; attribute vec4 aF2; attribute vec4 aF3;\nflat varying vec4 vF0; flat varying vec4 vF1; flat varying vec4 vF2; flat varying vec4 vF3;\nvarying vec3 vWP; varying vec3 vWN; varying vec2 vFU;')
        .replace('#include <fog_vertex>', '#include <fog_vertex>\nvF0 = aF0; vF1 = aF1; vF2 = aF2; vF3 = aF3; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal); vFU = uv;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + FACADE_PARS)
        .replace('#include <color_fragment>', '#include <color_fragment>\nfacadeEval(vColor.rgb);\ndiffuseColor.rgb = fAlb;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = fRough;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = fMetal;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(fNrm, 0.0)).xyz);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = fEm;')
        // (the light loop is expanded here so the window recesses' own sun shadow can be applied to the sun)
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin)
        .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\ndirectLight.color *= fSun;')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= fAO; reflectedLight.indirectSpecular *= mix(1.0, fAO, 0.6);');
    };
    m.customProgramCacheKey = () => 'facade-4';
    this.mat = m;
    // lights in windows: fewer as the night goes on
    World.facadeLit = () => {
      const h = Time.hour, outK = typeof Hurricane !== 'undefined' ? Math.min(1, Hurricane.outage * 1.5) : 0;
      const late = h > 22 || h < 5 ? (h > 22 ? (h - 22) / 4 : clamp((5 - h) / 3, 0, 1)) : 0;
      this.U.uLit.value = lerp(0.62, 0.28, clamp(late, 0, 1));
      // how full the offices are: in through the morning, a dip at lunch, out after five, a few working late
      this.U.uWork.value = h < 6.5 ? 0.03 : h < 9 ? lerp(0.03, 1, smooth01((h - 6.5) / 2.5)) : h < 12 ? 1 : h < 13.3 ? 0.72 : h < 17 ? 1 : h < 19.5 ? lerp(1, 0.12, smooth01((h - 17) / 2.5)) : h < 23 ? lerp(0.12, 0.03, (h - 19.5) / 3.5) : 0.03;
      // (V155: the power out after a hurricane: a window here and there on a generator)
      this.U.uLit.value *= 1 - 0.88 * outK; this.U.uWork.value *= 1 - 0.9 * outK;
    };
  },
};

// ---------- geometry ----------
// ---------- compact geometry for the city's big merged meshes ----------
// A builder's triangles as an indexed geometry: where a quad's two triangles meet (a b c, then a c d, as quad() and
// the walls write them) the shared corners are stored once, 4 corners a quad instead of 6; normals as bytes and
// colours as 16-bit numbers, both in four parts (a laptop's Direct3D has no three-part formats of those sizes and
// would convert them), roughness and metalness as bytes. Positions, uvs (in metres) and anything else stay floats.
// The picture is the same: axis-aligned normals are exact as bytes (others within half a degree), the colours
// within 1/65535, roughness and metalness within 1/255. A: [[name, plain array, item size, 'normal' | 'color' |
// 'unit' | 'float']]. (Set builder.compact for it: some code walks a geometry six corners to a quad.)
function packTriangles(A) {
  const nv = A[0][1].length / A[0][2], map = new Int32Array(nv);
  // every corner in the form it's stored in first: two corners are one where what's stored is the same
  const S = A.map(([name, a, s, kind]) => {
    let lo = Infinity, hi = -Infinity;
    if (kind === 'color' || kind === 'unit') for (let i = 0; i < a.length; i++) { const v = a[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
    let full, size = s, norm = true;
    if (kind === 'normal') {
      full = new Int8Array(nv * 4); size = 4;
      for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { const v = a[i * 3 + k]; full[i * 4 + k] = Math.round((v < -1 ? -1 : v > 1 ? 1 : v) * 127); }
    } else if (kind === 'color' && lo >= 0 && hi <= 1) {
      full = new Uint16Array(nv * 4); size = 4;
      for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) full[i * 4 + k] = Math.round(a[i * 3 + k] * 65535); full[i * 4 + 3] = 65535; }
    } else if (kind === 'unit' && lo >= 0 && hi <= 1) {
      full = new Uint8Array(nv * s);
      for (let i = 0; i < full.length; i++) full[i] = Math.round(a[i] * 255);
    } else { full = new Float32Array(a); norm = false; }
    return { name, full, size, norm };
  });
  const same = (i, j) => { for (const T of S) { const f = T.full, z = T.size; for (let k = 0; k < z; k++) if (f[i * z + k] !== f[j * z + k]) return false; } return true; };
  let nn = 0;
  for (let t = 0; t + 2 < nv; t += 3) {
    map[t] = nn++; map[t + 1] = nn++; map[t + 2] = nn++;
    if (t + 5 < nv && same(t + 3, t) && same(t + 4, t + 2)) { map[t + 3] = map[t]; map[t + 4] = map[t + 2]; map[t + 5] = nn++; t += 3; }
  }
  const g = new THREE.BufferGeometry();
  for (const T of S) {
    const z = T.size, out = new T.full.constructor(nn * z);
    for (let i = 0; i < nv; i++) { const o = map[i] * z, q = i * z; for (let k = 0; k < z; k++) out[o + k] = T.full[q + k]; }
    g.setAttribute(T.name, new THREE.BufferAttribute(out, z, T.norm));
  }
  const idx = new (nn > 65535 ? Uint32Array : Uint16Array)(nv);
  for (let i = 0; i < nv; i++) idx[i] = map[i];
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

class FacadeBuilder {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.f0 = []; this.f1 = []; this.f2 = []; this.f3 = []; this.count = 0; }
  _v(x, y, z, nx, ny, nz, u, v, col, F) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(col.r, col.g, col.b);
    this.f0.push(F[0], F[1], F[2], F[3]); this.f1.push(F[4], F[5], F[6], F[7]); this.f2.push(F[8], F[9], F[10], F[11]); this.f3.push(F[12], F[13], F[14], F[15]);
    this.count++;
  }
  // a wall from A to B (outward normal on the right of A->B seen from above, i.e. (-dz, dx)), heights y0..y1
  wall(ax, az, bx, bz, y0, y1, col, F, u0 = 0) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01 || y1 - y0 < 0.01) return;
    const nx = -dz / len, nz = dx / len, u1 = u0 + len;
    this._v(ax, y0, az, nx, 0, nz, u0, y0, col, F); this._v(bx, y0, bz, nx, 0, nz, u1, y0, col, F); this._v(bx, y1, bz, nx, 0, nz, u1, y1, col, F);
    this._v(ax, y0, az, nx, 0, nz, u0, y0, col, F); this._v(bx, y1, bz, nx, 0, nz, u1, y1, col, F); this._v(ax, y1, az, nx, 0, nz, u0, y1, col, F);
  }
  // a gable end: triangle A, B and the apex above the middle
  gable(ax, az, bx, bz, y0, y1, col, F) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const nx = -dz / len, nz = dx / len, mx = (ax + bx) / 2, mz = (az + bz) / 2;
    this._v(ax, y0, az, nx, 0, nz, 0, y0, col, F); this._v(bx, y0, bz, nx, 0, nz, len, y0, col, F); this._v(mx, y1, mz, nx, 0, nz, len / 2, y1, col, F);
  }
  build() {
    if (this.compact) return packTriangles([['position', this.p, 3, 'float'], ['normal', this.n, 3, 'normal'], ['uv', this.u, 2, 'float'], ['color', this.c, 3, 'color'], ['aF0', this.f0, 4, 'float'], ['aF1', this.f1, 4, 'float'], ['aF2', this.f2, 4, 'float'], ['aF3', this.f3, 4, 'float']]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aF0', new THREE.Float32BufferAttribute(this.f0, 4));
    g.setAttribute('aF1', new THREE.Float32BufferAttribute(this.f1, 4));
    g.setAttribute('aF2', new THREE.Float32BufferAttribute(this.f2, 4));
    g.setAttribute('aF3', new THREE.Float32BufferAttribute(this.f3, 4));
    g.computeBoundingSphere();
    return g;
  }
}
// plain PBR pieces (trim, roofs, rooftop gear) with per-vertex colour, roughness and metalness, and uv in metres
const _pbNM = new THREE.Matrix3(), _pbV = new THREE.Vector3(), _pbN = new THREE.Vector3();
class PBRBuilder {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.rm = []; }
  tri(a, b, c, col, rm, ua, ub, uc) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    this.p.push(...a, ...b, ...c);
    this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.c.push(col.r, col.g, col.b, col.r, col.g, col.b, col.r, col.g, col.b);
    this.rm.push(rm[0], rm[1], rm[0], rm[1], rm[0], rm[1]);
    if (ua) this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    else {
      // planar uv in metres from the dominant axis
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      const pr = v => ay >= ax && ay >= az ? [v[0], v[2]] : ax >= az ? [v[2], v[1]] : [v[0], v[1]];
      this.u.push(...pr(a), ...pr(b), ...pr(c));
    }
  }
  quad(a, b, c, d, col, rm, ua, ub, uc, ud) { this.tri(a, b, c, col, rm, ua, ub, uc); this.tri(a, c, d, col, rm, ua, uc, ud); }
  // a quad wound so that it faces `out`
  quadOut(a, b, c, d, col, rm, out) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) this.quad(d, c, b, a, col, rm); else this.quad(a, b, c, d, col, rm);
  }
  triOut(a, b, c, col, rm, out) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) this.tri(c, b, a, col, rm); else this.tri(a, b, c, col, rm);
  }
  // a box in a wall's frame: from u0..u1 along the wall, o0..o1 out from it, y0..y1 up
  wbox(W, u0, u1, o0, o1, y0, y1, col, rm) {
    const P = (u, o, y) => [W.ax + W.tx * u + W.nx * o, y, W.az + W.tz * u + W.nz * o];
    const t = [W.tx, 0, W.tz], n = [W.nx, 0, W.nz];
    this.quadOut(P(u0, o1, y0), P(u1, o1, y0), P(u1, o1, y1), P(u0, o1, y1), col, rm, n);
    this.quadOut(P(u0, o0, y0), P(u1, o0, y0), P(u1, o0, y1), P(u0, o0, y1), col, rm, [-n[0], 0, -n[2]]);
    this.quadOut(P(u0, o0, y1), P(u1, o0, y1), P(u1, o1, y1), P(u0, o1, y1), col, rm, [0, 1, 0]);
    this.quadOut(P(u0, o0, y0), P(u1, o0, y0), P(u1, o1, y0), P(u0, o1, y0), col.clone().multiplyScalar(0.7), rm, [0, -1, 0]);
    this.quadOut(P(u0, o0, y0), P(u0, o1, y0), P(u0, o1, y1), P(u0, o0, y1), col, rm, [-t[0], 0, -t[2]]);
    this.quadOut(P(u1, o0, y0), P(u1, o1, y0), P(u1, o1, y1), P(u1, o0, y1), col, rm, t);
  }
  box(x0, x1, y0, y1, z0, z1, col, rm, bottom = false) {
    this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], col, rm);
    if (bottom) this.quad([x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y0, z0], col, rm);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, rm);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, rm);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, rm);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, rm);
  }
  // a box turned by heading h about its centre
  obox(cx, cz, w, d, y0, y1, h, col, rm) {
    const s = Math.sin(h), c = Math.cos(h);
    const P = (a, b, y) => [cx + a * c + b * s, y, cz - a * s + b * c];
    const hw = w / 2, hd = d / 2;
    const A = [P(-hw, -hd, 0), P(hw, -hd, 0), P(hw, hd, 0), P(-hw, hd, 0)];
    const at = (k, y) => [A[k][0], y, A[k][2]];
    this.quad(at(0, y1), at(3, y1), at(2, y1), at(1, y1), col, rm);
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; this.quad(at(k2, y0), at(k, y0), at(k, y1), at(k2, y1), col, rm); }
  }
  cyl(x, z, r0, r1, y0, y1, col, rm, seg = 10, caps = true) {
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      this.quad([x + c1 * r0, y0, z + s1 * r0], [x + c0 * r0, y0, z + s0 * r0], [x + c0 * r1, y1, z + s0 * r1], [x + c1 * r1, y1, z + s1 * r1], col, rm, [k / seg * TAU * r0, y0], [(k + 1) / seg * TAU * r0, y0], [(k + 1) / seg * TAU * r0, y1], [k / seg * TAU * r0, y1]);
      if (caps && r1 > 0.01) this.tri([x, y1, z], [x + c1 * r1, y1, z + s1 * r1], [x + c0 * r1, y1, z + s0 * r1], col, rm);
    }
  }
  // a three.js geometry placed by a matrix, in one colour, keeping its own (smooth) normals and uvs
  geo(g, m, col, rm) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index;
    const nm = _pbNM.getNormalMatrix(m), v = _pbV, n = _pbN, cnt = I ? I.count : P.count;
    for (let k = 0; k < cnt; k++) {
      const i = I ? I.getX(k) : k;
      v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b); this.rm.push(rm[0], rm[1]);
      if (U) this.u.push(U.getX(i), U.getY(i)); else this.u.push(0, 0);
    }
  }
  build() {
    if (this.compact) return packTriangles([['position', this.p, 3, 'float'], ['normal', this.n, 3, 'normal'], ['uv', this.u, 2, 'float'], ['color', this.c, 3, 'color'], ['aRM', this.rm, 2, 'unit']]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aRM', new THREE.Float32BufferAttribute(this.rm, 2));
    g.computeBoundingSphere();
    return g;
  }
}
// a PBR material that reads roughness/metalness per vertex, and optionally a tiling texture pair in metres
function pbrMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 1, metalness: 1 }, o.mat || {}));
  const scale = o.scale || 1;
  m.onBeforeCompile = sh => {
    Atmos.inject(sh, m);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRM; varying vec2 vRM;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvRM = aRM;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vRM.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vRM.y;');
    if (o.lampLit) {
      Object.assign(sh.uniforms, { tLampMap: World.lampU.tLampMap, uLampRect: World.lampU.uLampRect, uLampOnP: World.lampOnU });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPl;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWPl = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tLampMap; uniform vec4 uLampRect; uniform float uLampOnP; varying vec3 vWPl;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * texture2D(tLampMap, (vWPl.xz - uLampRect.xy) * uLampRect.zw).rgb * uLampOnP * ' + (o.lampK || 1.4).toFixed(2) + ' * (1.0 - smoothstep(1.0, 9.0, vWPl.y));');
    }
  };
  m.customProgramCacheKey = () => 'pbr-' + (o.key || '') + (o.lampLit ? 'L' + (o.lampK || '') : '');
  if (o.map) { m.map = o.map; }
  if (o.normalMap) { m.normalMap = o.normalMap; m.normalScale = new THREE.Vector2(o.ns || 1, o.ns || 1); }
  return m;
}

// ---------- Los Angeles building styles ----------
// wt: wall texture (0 stucco, 1 brick, 2 painted brick, 3 concrete, 4 panels / spandrel glass, 5 corrugated, 6 siding, 7 stone)
const FSTYLES = {
  apt: { wt: 0, fh: 3.1, bay: 3.3, ww: [0.36, 0.5], wh: [0.42, 0.5], sill: 0.3, rec: 0.12, mull: [1, 1, 5, 2], fr: [0, 0, 3, 1], gl: 0, balcony: 0.45 },
  spanish: { wt: 0, fh: 3.4, bay: 3.4, ww: [0.3, 0.38], wh: [0.5, 0.58], sill: 0.25, rec: 0.22, mull: [2, 5, 2], fr: [1, 2, 4], gl: 0, tileCap: true },
  brick: { wt: 1, fh: 3.4, bay: 2.8, ww: [0.38, 0.46], wh: [0.56, 0.62], sill: 0.24, rec: 0.18, mull: [5, 2, 5], fr: [0, 2, 4, 0], gl: 0, cornice: true },
  painted: { wt: 2, fh: 3.4, bay: 2.9, ww: [0.38, 0.46], wh: [0.54, 0.6], sill: 0.25, rec: 0.17, mull: [5, 2, 1], fr: [2, 0, 1], gl: 0, cornice: true },
  deco: { wt: 0, fh: 3.6, bay: 2.4, ww: [0.46, 0.52], wh: [0.58, 0.64], sill: 0.22, rec: 0.24, mull: [5, 2], fr: [1, 2], gl: 0, cornice: true, fins: true },
  midcentury: { wt: 3, fh: 3.5, bay: 2.2, ww: [1, 1], wh: [0.4, 0.46], sill: 0.36, rec: 0.07, mull: [4, 1], fr: [3, 1], gl: 0 },
  grid: { wt: 7, fh: 3.9, bay: 3.0, ww: [0.68, 0.78], wh: [0.6, 0.68], sill: 0.2, rec: 0.38, mull: [1, 4, 0], fr: [1, 3, 2], gl: [1, 3, 4, 2] },
  gridConc: { wt: 3, fh: 3.9, bay: 3.2, ww: [0.7, 0.78], wh: [0.58, 0.66], sill: 0.22, rec: 0.42, mull: [1, 0], fr: [1, 2], gl: [4, 3, 1] },
  curtain: { wt: 4, fh: 4.0, bay: 1.5, ww: [0.95, 0.96], wh: [0.7, 0.76], sill: 0.14, rec: 0.14, mull: [4], fr: [3, 1, 2], gl: [1, 2, 3, 4, 1] },
  ribbon: { wt: 4, fh: 3.9, bay: 2.0, ww: [0.97, 0.98], wh: [0.44, 0.5], sill: 0.3, rec: 0.1, mull: [4], fr: [3], gl: [1, 4], panel: ['#e8e6e0', '#c9cdd2', '#5a6470', '#d8d0c0'] },
  shed: { wt: 5, fh: 6.0, bay: 4.0, ww: [0.75, 0.8], wh: [0.16, 0.2], sill: 0.68, rec: 0.04, mull: [3], fr: [3], gl: 0 },
  warehouse: { wt: 1, fh: 4.6, bay: 4.2, ww: [0.6, 0.66], wh: [0.52, 0.58], sill: 0.3, rec: 0.16, mull: [3], fr: [2, 4], gl: 0, cornice: true },
  house: { wt: 0, fh: 3.0, bay: 3.4, ww: [0.38, 0.48], wh: [0.42, 0.5], sill: 0.3, rec: 0.1, mull: [1, 2, 5, 1], fr: [0, 1, 2, 0], gl: 0 },
  houseSiding: { wt: 6, fh: 3.0, bay: 3.2, ww: [0.34, 0.42], wh: [0.46, 0.52], sill: 0.3, rec: 0.08, mull: [5, 2], fr: [0], gl: 0 },
  // big modern houses: smooth render, floor-to-ceiling glass in dark frames
  modernHouse: { wt: 0, fh: 3.3, bay: 3.8, ww: [0.74, 0.84], wh: [0.66, 0.74], sill: 0.12, rec: 0.1, mull: [1, 4, 1], fr: [2], gl: 0 },
};
const LA_PAINT = {
  stucco: ['#f2eee4', '#efe3cc', '#f4dcc4', '#e9d6b9', '#f1e7d2', '#e6e2dc', '#f0d9cf', '#dfe7e2', '#f3e6b8', '#e8cdb2', '#dcd3c6', '#f6f1e6'],
  pastel: ['#f7d7cf', '#cfe6e2', '#f6e3b0', '#d8e2f0', '#f2cdb8', '#e4f0d6', '#f4f0e6', '#e8d4e8', '#bfdcd6', '#f5e0c6'],
  deco: ['#efe4cc', '#e9d8bb', '#f1e9d6', '#dcc9ae', '#e6dcc8'],
  brick: ['#ffffff', '#f2e6e0', '#e6ece8', '#ffe8d8', '#e0d8d2'],
  painted: ['#f1efe9', '#2f3236', '#e5dccc', '#c94b3c', '#3c5a74', '#ece2c8', '#55634e', '#d9d6cf'],
  concrete: ['#e8e4dc', '#dedad2', '#d4d2cc', '#e6dfd2'],
  stone: ['#e6dccb', '#d8cdb8', '#cfc8bc', '#e9e2d6', '#bcb2a4'],
  metal: ['#c7cbcf', '#a8b0b8', '#d8d6d0', '#8f9aa4', '#b9ad98', '#7d8c84', '#e2e2de', '#6f7d8c'],
  siding: ['#e9e4d8', '#c9d6c8', '#8fa3a8', '#d8c7a8', '#a8b49a', '#efe0c6', '#7f8f86', '#cbb79a', '#e2d4c0'],
};
