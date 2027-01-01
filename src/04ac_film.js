// ============================================================
// V229: the film look. Twelve things a picture needs before the eye takes it for real, each on top of what the game had:
//   1 noise: no surface is one flat colour; walls and ground vary, walls are grimy low down and streaked by rain
//   2 normals: a fine grain on plain materials up close          3 roughness: the shine varies over a surface
//   4 occlusion (N8AO, as it was)                                5 the sky's own light fills the shade, bluer and brighter
//   6 shadows soft where what casts them is far away, sharp at the feet (High)
//   7 the city mirrored in the sea, the bay and the ponds (High)  8 the sun glows through leaves
//   9 sand, dirt, grass and spray thrown up by the wheels        10 headlights and street lamps with a beam (High)
//  11 motion blur worked out from how each point of the picture moved, your own car left sharp (High)
//  12 a film grade: olive greens, amber light, blue shade (High and Fast: the phone gets it too)
// All of it follows one uniform (uFilm), so Settings > Film look turns it on and off without a reload.
// ============================================================
Object.assign(Atmos.U, {
  uFilm: { value: 1 }, uFilmAmb: { value: 0 },
  // the sharp shadow map: 1 / its width in metres, its depth range (m), on
  uSoftSh: { value: new THREE.Vector3(1 / 64, 500, 0) },
});
{
  const inj = Atmos.inject;
  Atmos.inject = function (sh, mat) {
    inj.call(this, sh, mat);
    sh.uniforms.uFilm = this.U.uFilm; sh.uniforms.uFilmAmb = this.U.uFilmAmb; sh.uniforms.uSoftSh = this.U.uSoftSh;
    if (mat && mat.userData.noFilm) sh.fragmentShader = '#define NO_FILM\n' + sh.fragmentShader;
  };
  const C = THREE.ShaderChunk;
  // ---------- 1, 2, 3: surfaces ----------
  C.lights_physical_pars_fragment = 'uniform float uFilm, uFilmAmb;\n' + C.lights_physical_pars_fragment;
  C.lights_physical_fragment = `#if defined( USE_FOG ) && !defined( NO_WET ) && !defined( NO_FILM )
if ( uFilm > 0.01 && metalnessFactor < 0.5 ) {
  vec3 fP = cameraPosition + vFogRay;
  vec3 fN = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
  float fUp = smoothstep( 0.45, 0.85, fN.y ), fPor = smoothstep( 0.4, 0.75, roughnessFactor ) * uFilm;
  float fD = length( vFogRay );
  vec2 fq = mix( vec2( fP.x + fP.z, fP.y * 0.8 ), fP.xz, step( 0.5, fUp ) );
  float fA = wetN( fq * 0.07 + 3.1 ), fB = wetN( fq * 0.31 + 11.7 ), fC = wetN( fq * 1.9 + 5.3 );
  float fM = fA * 0.5 + fB * 0.32 + fC * 0.18 - 0.5;
  diffuseColor.rgb *= 1.0 + fM * mix( 0.24, 0.42, fUp ) * fPor;
  roughnessFactor = clamp( roughnessFactor + ( fB * 0.6 + fC * 0.4 - 0.55 ) * 0.34 * fPor, 0.05, 1.0 );
  // walls: grime where the street splashes them, and streaks run down by years of rain
  float fW = ( 1.0 - smoothstep( 0.15, 0.4, abs( fN.y ) ) ) * fPor;
  if ( fW > 0.01 ) {
    diffuseColor.rgb *= 1.0 - fW * 0.34 * ( 1.0 - smoothstep( 0.1, 0.55 + fB * 1.1, fP.y ) ) * step( -0.3, fP.y );
    float fS = wetN( vec2( ( fP.x + fP.z ) * 1.6, fP.y * 0.09 ) ) * wetN( vec2( ( fP.x + fP.z ) * 0.45 + 9.0, fP.y * 0.05 ) );
    diffuseColor.rgb *= 1.0 - fW * 0.4 * smoothstep( 0.32, 0.75, fS );
  }
  #ifndef USE_NORMALMAP
  // a fine grain on plain materials, close by
  float fK = fPor * ( 1.0 - smoothstep( 5.0, 16.0, fD ) );
  if ( fK > 0.01 ) {
    vec2 fg = fq * 26.0; float f0 = wetN( fg );
    vec2 fe = vec2( wetN( fg + vec2( 0.35, 0.0 ) ) - f0, wetN( fg + vec2( 0.0, 0.35 ) ) - f0 );
    vec3 fT = fUp > 0.5 ? vec3( fe.x, 0.0, fe.y ) : vec3( fe.x, fe.y, fe.x );
    normal = normalize( normal - ( viewMatrix * vec4( fT, 0.0 ) ).xyz * 0.3 * fK );
  }
  #endif
}
#endif
` + C.lights_physical_fragment;
  // ---------- 5: the sky's light in the shade ----------
  C.lights_fragment_maps += `
#if defined( STANDARD ) && !defined( OWN_ENV ) && !defined( NO_FILM )
#if defined( RE_IndirectDiffuse )
// (light off sunlit walls and pavement comes into the shade too, so it isn't all blue)
iblIrradiance *= ( 1.0 + uFilmAmb ) * mix( vec3( 1.0 ), vec3( 1.14, 1.0, 0.82 ), min( uFilmAmb * 1.4, 1.0 ) );
#endif
#endif
`;
  // ---------- 6: soft shadows ----------
  // The sharpest map (the ~50 m round you): first how far away what's in the way of the sun is, then a filter as wide
  // as the sun's disc makes a shadow's edge at that distance: a kerb's is crisp, a tower's a metre wide.
  const SOFT = `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
uniform vec3 uSoftSh;
// how the surface's own depth changes across the map, so a wide filter doesn't take the ground for its own shade
vec2 softPlane( vec4 c ) {
  vec3 p = c.xyz / c.w, a = dFdx( p ), b = dFdy( p );
  float det = a.x * b.y - a.y * b.x;
  if ( abs( det ) < 1e-14 ) return vec2( 0.0 );
  vec2 g = vec2( b.y * a.z - a.y * b.z, a.x * b.z - b.x * a.z ) / det;
  float s = length( g ) * uSoftSh.y * uSoftSh.x;
  return s > 9.0 ? g * ( 9.0 / s ) : g;
}
float softShadow( sampler2D m, vec2 sz, float bias, float rad, vec4 c, vec2 pl ) {
  if ( uSoftSh.z < 0.5 ) return getShadow( m, sz, bias, rad, c );
  vec3 p = c.xyz / c.w; p.z += bias;
  if ( p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0 ) return 1.0;
  float an = 6.2832 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
  float R = 0.36 * uSoftSh.x, bd = 0.0, bn = 0.0, eps = 0.02 / uSoftSh.y;
  for ( int i = 0; i < 11; i ++ ) {
    float r = sqrt( ( float( i ) + 0.5 ) / 11.0 ), t = float( i ) * 2.39996 + an;
    vec2 o = vec2( cos( t ), sin( t ) ) * r * R;
    float d = unpackRGBAToDepth( texture2D( m, p.xy + o ) );
    if ( d < p.z + dot( pl, o ) - eps ) { bd += d; bn += 1.0; }
  }
  // (nothing found: something as thin as a leg can slip between the looks, so the plain filter has the last word)
  if ( bn < 0.5 ) return getShadow( m, sz, bias, rad, c );
  float w = clamp( ( p.z - bd / bn ) * uSoftSh.y * 0.015, 0.03, 0.36 );
  if ( w < 0.045 ) return getShadow( m, sz, bias, rad, c );
  float s = 0.0; w *= uSoftSh.x;
  for ( int i = 0; i < 16; i ++ ) {
    float r = sqrt( ( float( i ) + 0.5 ) / 16.0 ), t = float( i ) * 2.39996 + an;
    vec2 o = vec2( cos( t ), sin( t ) ) * r * w;
    s += step( p.z + dot( pl, o ) - eps, unpackRGBAToDepth( texture2D( m, p.xy + o ) ) );
  }
  return s / 16.0;
}
#endif
`;
  const at = C.shadowmap_pars_fragment.lastIndexOf('#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1');
  let s = C.shadowmap_pars_fragment.slice(0, at) + SOFT + C.shadowmap_pars_fragment.slice(at);
  const a0 = 'getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] )';
  if (at < 0 || !s.includes(a0) || !s.includes('cascDbgCol = vec3( 1.0 );')) console.warn('film look: the cascades\' shader is not as expected');
  else C.shadowmap_pars_fragment = s.replace(a0, a0.replace('getShadow', 'softShadow').replace('vDirectionalShadowCoord[ 0 ] )', 'vDirectionalShadowCoord[ 0 ], cPl )')).replace('cascDbgCol = vec3( 1.0 );', 'cascDbgCol = vec3( 1.0 ); vec2 cPl = softPlane( vDirectionalShadowCoord[ 0 ] );');
}

// ---------- 7 and 10: still water that mirrors the city, and lights with a beam (in the light pass, 04a_atmos) ----------
const FILM_LIGHTS = 10;
{
  const U = LightShader.uniforms;
  U.uWaterY = { value: -1e4 }; U.uVN = { value: 0 }; U.uVK = { value: 0 };
  U.uVP = { value: Array.from({ length: FILM_LIGHTS }, () => new THREE.Vector4()) };   // where (view space), how strong
  U.uVD = { value: Array.from({ length: FILM_LIGHTS }, () => new THREE.Vector4()) };   // which way (view space), how wide (cosine)
  U.uVC = { value: Array.from({ length: FILM_LIGHTS }, () => new THREE.Vector3()) };
  LightShader.fragmentShader = LightShader.fragmentShader
    .replace('void main(){', `uniform float uWaterY, uVK; uniform int uVN; uniform vec4 uVP[${FILM_LIGHTS}], uVD[${FILM_LIGHTS}]; uniform vec3 uVC[${FILM_LIGHTS}];\nvoid main(){`)
    .replace('// ---- sun shafts ----', `// ---- the city in the water ----
  if (uWaterY > -1e3 && uIndoor < 0.5 && d0 < 0.99999) {
    float z = perspectiveDepthToViewZ(d0, uNear, uFar);
    vec3 p = vpos(vUv, z), wP = (uCamWorld * vec4(p, 1.0)).xyz;
    float on = (1.0 - smoothstep(0.04, 0.09, abs(wP.y - uWaterY))) * (1.0 - smoothstep(260.0, 420.0, -z));
    if (on > 0.01) {
      vec3 n = vec3(uCamWorld[0][1], uCamWorld[1][1], uCamWorld[2][1]), V = normalize(p);
      // (the ripples: slow, wider than they're long, so what's mirrored is drawn out toward you)
      float a = wetN(wP.xz * vec2(1.1, 2.3) + uTime * vec2(0.35, 0.5)) - 0.5, b = wetN(wP.zx * vec2(3.9, 2.1) - uTime * vec2(0.6, 0.4)) - 0.5;
      vec3 rx = vec3(uCamWorld[0][0], uCamWorld[1][0], uCamWorld[2][0]), rz = vec3(uCamWorld[0][2], uCamWorld[1][2], uCamWorld[2][2]);
      float fr = 0.03 + 0.97 * pow(1.0 - max(dot(-V, n), 0.0), 4.0);
      vec3 R = normalize(reflect(V, normalize(n + (rx * a + rz * b) * 0.045)));
      float stepL = 0.6 + (-z) * 0.03, t = stepL * (0.5 + hsh(gl_FragCoord.xy)), prevT = 0.0, hit = 0.0; vec2 huv = vec2(0.0);
      for (int i = 0; i < 26; i++) {
        vec3 q = p + R * t; if (q.z > -uNear) break;
        vec2 u2 = proj(q); if (u2.x < 0.0 || u2.x > 1.0 || u2.y < 0.0 || u2.y > 1.0) break;
        float dz = vz(u2) - q.z;
        if (dz > 0.0 && dz < stepL * 2.5 + 0.5) {
          float lo = prevT, hi = t;
          for (int k = 0; k < 4; k++) { float m = 0.5 * (lo + hi); vec3 qm = p + R * m; if (vz(proj(qm)) - qm.z > 0.0) hi = m; else lo = m; }
          huv = proj(p + R * hi); hit = 1.0; break;
        }
        prevT = t; stepL *= 1.16; t += stepL;
      }
      if (hit > 0.5) {
        vec2 e = min(huv, 1.0 - huv); float sy = 3.0 / uRes.y;
        vec3 rc = (texture2D(tDiffuse, huv).rgb * 2.0 + texture2D(tDiffuse, huv + vec2(0.0, sy)).rgb + texture2D(tDiffuse, huv - vec2(0.0, sy)).rgb + texture2D(tDiffuse, huv + vec2(0.0, sy * 2.4)).rgb) * 0.2;
        col = mix(col, rc * 0.9, on * clamp(fr * 1.15, 0.0, 0.88) * smoothstep(0.0, 0.08, e.x) * smoothstep(0.0, 0.1, e.y));
      }
    }
  }
  // ---- lights with a beam: how much of each lamp's light the air sends your way, along the line of sight ----
  if (uVK > 0.001 && uVN > 0) {
    float zE = d0 < 0.99999 ? perspectiveDepthToViewZ(d0, uNear, uFar) : -400.0;
    vec3 pE = vpos(vUv, zE); float L = length(pE); vec3 rd = pE / L;
    float j = hsh(gl_FragCoord.xy + 3.7);
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ${FILM_LIGHTS}; i++) {
      if (i >= uVN) break;
      vec3 lp = uVP[i].xyz; float b = dot(lp, rd), D = max(length(lp - rd * b), 0.12);
      // (samples packed where the line passes nearest the lamp)
      float th0 = atan(-b, D), th1 = atan(L - b, D), acc = 0.0;
      for (int k = 0; k < 5; k++) {
        float t = b + D * tan(mix(th0, th1, (float(k) + j) / 5.0));
        vec3 q = rd * t - lp; float dq = length(q);
        float cone = smoothstep(uVD[i].w, mix(uVD[i].w, 1.0, 0.55), dot(q / max(dq, 1e-3), uVD[i].xyz));
        acc += cone * exp(-dq * 0.045);
      }
      sum += uVC[i] * uVP[i].w * acc / 5.0 * (th1 - th0) / D;
    }
    col += min(sum * uVK, vec3(1.6));
  }
  // ---- sun shafts ----`);
}

// ---------- 11: motion blur ----------
// Each point of the picture is put back where it was a frame ago (from its depth and the camera then) and smeared along
// that path, as much as a film camera's shutter would leave. What you drive or are moves with the camera, so it's
// boxed off and stays sharp.
const FilmBlurShader = {
  uniforms: {
    tDiffuse: { value: null }, tDepth: { value: null }, uProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() },
    uBox: { value: new THREE.Matrix4() }, uBoxH: { value: new THREE.Vector3(1, 1, 1) }, uK: { value: 0 }, uNear: { value: 0.3 }, uFar: { value: 9000 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `#include <packing>
uniform sampler2D tDiffuse, tDepth; uniform mat4 uProj, uCamWorld, uPrevVP, uBox; uniform vec3 uBoxH; uniform float uK, uNear, uFar; varying vec2 vUv;
vec3 vposW(vec2 uv){ float z = perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar); vec2 n = uv * 2.0 - 1.0; return (uCamWorld * vec4((n.x + uProj[2][0]) * -z / uProj[0][0], (n.y + uProj[2][1]) * -z / uProj[1][1], z, 1.0)).xyz; }
float mine(vec3 w){ vec3 b = abs((uBox * vec4(w, 1.0)).xyz) - uBoxH; return step(max(b.x, max(b.y, b.z)), 0.0); }
void main(){
  vec3 c = texture2D(tDiffuse, vUv).rgb, w = vposW(vUv);
  gl_FragColor = vec4(c, 1.0);
  if (mine(w) > 0.5) return;
  vec4 q = uPrevVP * vec4(w, 1.0); if (q.w < 0.1) return;
  vec2 v = (vUv - (q.xy / q.w * 0.5 + 0.5)) * uK;
  float l = length(v); if (l < 0.0008) return;
  v *= min(l, 0.05) / l;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5, ws = 1.0;
  for (int i = 0; i < 13; i++) {
    vec2 u = clamp(vUv + v * ((float(i) + 0.5 + j * 0.8) / 13.0 - 0.5), 0.001, 0.999);
    float k = 1.0 - mine(vposW(u));
    c += texture2D(tDiffuse, u).rgb * k; ws += k;
  }
  gl_FragColor = vec4(c / ws, 1.0);
}`,
};

// ---------- 12: the grade ----------
Object.assign(GradeShader.uniforms, { uFilm: { value: 1 }, uGold: { value: 0 }, uMB: { value: 0 } });
GradeShader.fragmentShader = GradeShader.fragmentShader
  .replace('void main(){', 'uniform float uFilm, uGold, uMB;\nvoid main(){')
  // (the streaks at speed are the motion blur's now, where it's on)
  .replace('float e = uSpeed * smoothstep', 'float e = uSpeed * (1.0 - 0.8 * uMB) * smoothstep')
  .replace('// gentle S-curve and a little extra colour', `if (uFilm > 0.01) {
    // greens as film sees them: olive and dry rather than emerald
    float gk = clamp((col.g - max(col.r, col.b)) * 4.5, 0.0, 1.0) * uFilm * day;
    col = mix(col, mix(vec3(l), col, 0.66) * vec3(1.16, 1.01, 0.84), gk);
    // blacks never quite black, a little cool; the light amber, more as the sun gets low
    vec3 cool = mix(vec3(0.0, 0.006, 0.016), vec3(-0.002, 0.004, 0.016), uGold), warm = mix(vec3(0.022, 0.008, -0.022), vec3(0.03, 0.008, -0.018), uGold);
    col += (cool * (1.0 - smoothstep(0.0, 0.45, l)) + warm * smoothstep(0.3, 0.9, l) * day) * uFilm;
    col = mix(col, 0.012 + col * 0.988, uFilm);
    // (V231) nights as the detective game has them: lamps amber, the dark between them blue, deeper corners
    float nk = uNight * uFilm;
    col *= mix(vec3(1.0), mix(vec3(0.85, 0.96, 1.16), vec3(1.07, 1.0, 0.89), smoothstep(0.05, 0.42, l)), nk);
    col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, 1.0 + 0.16 * nk);
    col *= 1.0 - dot(d, d) * 0.75 * nk;
    // and a little more bite than before: the haze and the fuller shade took some
    col = mix(col, col * col * (3.0 - 2.0 * col), 0.16 * uFilm);
    // highlights roll off to cream instead of clipping
    vec3 hi = max(col - 0.8, 0.0); col = mix(col, min(col, 0.8) + hi / (1.0 + hi * 1.9), uFilm);
  }
  // gentle S-curve and a little extra colour`);

const _fm = new THREE.Matrix4(), _fv = new THREE.Vector3(), _fw = new THREE.Vector3();
const Film = {
  vp: new THREE.Matrix4(), prev: new THREE.Matrix4(), have: false, last: new THREE.Vector3(), lampT: 0, near: [], wheelT: 0,
  on() { return !Post.filmOff && Save.d.settings.film !== false; },
  init() {
    // (what moves keeps its own look: noise fixed in the world would swim over it)
    for (const k in Mats) if (/^(car|bike|boat|air|plane|heli)/.test(k) && Mats[k] && Mats[k].userData) Mats[k].userData.noFilm = true;
    this.blur = new ShaderPass(FilmBlurShader);
  },
  gold() { const h = Time.hour, S = THREE.MathUtils.smoothstep; return Math.max(S(h, 16.6, 18.4) * (1 - S(h, 19.6, 20.4)), S(h, 5.6, 6.3) * (1 - S(h, 7.6, 9.2))) * (typeof Weather !== 'undefined' ? 1 - 0.8 * Weather.over : 1); },
  // (asked for by updateTimeOfDay: a little more air between you and the end of the street when the sun's low)
  hazeK() { return this.on() && (World.indoor || 0) < 0.5 ? 1 + 0.25 * (1 - Time.night) + 0.2 * this.gold() : 1; },
  expK() { return this.on() ? 1 + 0.06 * this.gold() : 1; },
  // each frame, before the picture is drawn
  update(dt) {
    const on = this.on() ? 1 : 0, U = Atmos.U, g = this.gold(), out = (World.indoor || 0) < 0.5;
    U.uFilm.value = on;
    U.uFilmAmb.value = on && out ? (0.28 + 0.5 * g) * (1 - Time.night) : 0;
    const c = Cascades.list[0], cam = c && c.light.shadow.camera;
    if (cam) U.uSoftSh.value.set(1 / (2 * c.R), cam.far - cam.near, on && Post.full ? 1 : 0);
    const G = Post.gradePass && Post.gradePass.uniforms;
    if (G) { G.uFilm.value = on; G.uGold.value = g; }
    if (Post.full && on) { Post.bloom.strength += 0.07 + 0.02 * g; Post.bloom.threshold -= 0.08 * (1 - Time.night); Post.bloom.radius += 0.12; }
  },
  // ---------- the light pass's extras ----------
  waterNear() {
    if (!this.on() || (World.indoor || 0) > 0.5) return false;
    const x = camera.position.x, z = camera.position.z;
    return camera.position.y > WATER_Y + 0.2 && (z > SEA_Z - 120 || x < -200 || x > W - 260 || d2(x, z, POND.x, POND.z) < 130 * 130);
  },
  beamK() { return this.on() && (World.indoor || 0) < 0.5 && typeof Weather !== 'undefined' ? Weather.lightsK() * (0.5 + 0.5 * Math.min(1, Weather.rain + Weather.over * 0.4)) : 0; },
  lightOn() { return this.waterNear() || this.beamK() > 0.05; },
  lightUpdate() {
    const U = LightPassU();
    U.uWaterY.value = this.waterNear() ? WATER_Y : -1e4;
    const k = this.beamK(); U.uVK.value = k;
    let n = 0;
    if (k > 0.05) {
      const cx = camera.position.x, cz = camera.position.z, M = camera.matrixWorldInverse, L = [];
      for (const v of Vehicles.list) if (v.beam && v.beam.visible && !v.dead) { const d = d2(v.x, v.z, cx, cz); if (d < 90 * 90) L.push([v.isPlayer ? 0 : d, v, null]); }
      if ((this.lampT -= 1) <= 0) {
        this.lampT = 20; this.near = [];
        for (const l of City.lamps) if (!l.globe && !l.broken) { const d = d2(l.x, l.z, cx, cz); if (d < 75 * 75) this.near.push([d + 900, null, l]); }
        this.near.sort((a, b) => a[0] - b[0]); this.near.length = Math.min(this.near.length, 6);
      }
      for (const e of this.near) L.push(e);
      L.sort((a, b) => a[0] - b[0]);
      for (const [, v, l] of L) {
        if (n >= FILM_LIGHTS) break;
        let s, w, r, gg, b;
        if (v) {
          const s0 = Math.sin(v.h), c0 = Math.cos(v.h), f = v.t.L / 2 + 0.1, hc = v.headCol || [1, 0.93, 0.8];
          _fv.set(v.x + s0 * f, v.y + 0.72, v.z + c0 * f); _fw.set(s0, -0.05, c0); s = 0.085; w = 0.9; [r, gg, b] = hc;
        } else {
          const sy = l.low ? 0.6 : 1, q = l.low ? 0.55 : 1, c1 = lampColorAt(l.x, l.z), m = Math.max(c1[0], c1[1], c1[2], 0.01);
          _fv.set(l.x + Math.sin(l.h) * 2.58 * q, (l.y || 0) + 8.7 * sy, l.z + Math.cos(l.h) * 2.58 * q); _fw.set(0, -1, 0); s = 0.055 * World.lampOn; w = 0.55; r = c1[0] / m; gg = c1[1] / m; b = c1[2] / m;
        }
        if (_fv.applyMatrix4(M).z > 45) continue;
        U.uVP.value[n].set(_fv.x, _fv.y, _fv.z, s);
        _fw.normalize().transformDirection(M); U.uVD.value[n].set(_fw.x, _fw.y, _fw.z, w);
        U.uVC.value[n].set(r, gg, b); n++;
      }
    }
    U.uVN.value = n;
  },
  // ---------- motion blur ----------
  // (called once a frame with the picture drawn: true if the blur has something to do)
  blurOn(dt) {
    this.prev.copy(this.vp);
    this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const moved = this.last.distanceTo(camera.position), had = this.have;
    this.last.copy(camera.position); this.have = true;
    const sh = Save.d.settings.shake === undefined ? 1 : Save.d.settings.shake, V = Player.vehicle;
    // (nothing after a cut, while paused, or with the effect turned down to nothing)
    if (!had || !Post.full || !this.on() || sh <= 0 || dt <= 0 || moved > 6 || Game.state !== 'play' || this.blurForceOff) return false;
    // half a turn of a 24 frame shutter; on foot, much less (looking round stays clear)
    const k = Math.min(1.6, (1 / 48) / Math.max(dt, 1 / 240)) * sh * (V ? 1 : 0.35);
    const U = this.blur.uniforms;
    U.uK.value = k; U.tDepth.value = Post.beauty.depthTexture; U.uNear.value = camera.near; U.uFar.value = camera.far;
    U.uProj.value.copy(camera.projectionMatrix); U.uCamWorld.value.copy(camera.matrixWorld); U.uPrevVP.value.copy(this.prev);
    if (V) { U.uBox.value.copy(V.group.matrixWorld).invert(); const T = V.t; U.uBoxH.value.set((T.Wd || 2) / 2 + 0.3, 3, (T.L || 4.5) / 2 + 0.35); }
    else { U.uBox.value.makeTranslation(-Player.x, -(Player.y || 0) - 1, -Player.z); U.uBoxH.value.set(0.8, 1.3, 0.8); }
    return true;
  },
  // ---------- 9: what the wheels throw up ----------
  wheels(dt) {
    if (!this.on() || Post.filmOff) return;
    const wet = typeof Weather !== 'undefined' ? Weather.wet : 0, cx = camera.position.x, cz = camera.position.z, lit = lerp(1, 0.22, Time.night), S = FX.smokeSys;
    for (const v of Vehicles.list) {
      if (!v.onGround || v.dead || v.t.air || v.t.boat || v.speed < 6 || d2(v.x, v.z, cx, cz) > 70 * 70) continue;
      const sf = v.surf || SURF.road, loose = sf === SURF.sand || sf === SURF.dirt, grass = sf === SURF.grass, spray = wet > 0.35 && !loose && !grass;
      if (!loose && !grass && !spray) continue;
      const n = Math.min(3, dt * Math.min(v.speed, 30) * (v.isPlayer ? 2.2 : 0.9) * (loose ? 1 : grass ? 0.5 : 0.9)), s = Math.sin(v.h), c = Math.cos(v.h);
      for (let i = 0; i < 2; i++) for (let k = n; k > 0; k--) {
        if (k < 1 && Math.random() > k) break;
        const [x, z] = v.local((i ? -1 : 1) * (v.t.Wd / 2 - 0.15), -(v.t.L / 2 - (v.t.ohR || 0.8))), vb = v.speed * rand(0.1, 0.4);
        if (loose) {
          const col = sf === SURF.sand ? [0.8, 0.69, 0.5] : [0.52, 0.41, 0.29];
          S.emit(x, v.y + 0.2, z, v.vx * 0.35 + rand(-1, 1), rand(0.6, 2.2), v.vz * 0.35 + rand(-1, 1), rand(0.7, 1.7), 0.5, 2.8, col[0] * lit, col[1] * lit, col[2] * lit, 0.26, 1.6, 0.5);
          S.emit(x, v.y + 0.12, z, -s * vb * 0.3 + rand(-1.6, 1.6), rand(1.5, 4.5), -c * vb * 0.3 + rand(-1.6, 1.6), rand(0.35, 0.7), 0.07, 0.12, col[0] * 0.8 * lit, col[1] * 0.8 * lit, col[2] * 0.8 * lit, 0.95, 0.2, 9.8);
        } else if (grass) S.emit(x, v.y + 0.12, z, rand(-1.4, 1.4), rand(1.5, 4), rand(-1.4, 1.4), rand(0.35, 0.7), 0.08, 0.1, 0.2 * lit, (Math.random() < 0.5 ? 0.24 : 0.15) * lit, 0.08 * lit, 0.95, 0.2, 9.8);
        else {
          S.emit(x, v.y + 0.2, z, v.vx * 0.45 + rand(-0.8, 0.8), rand(0.5, 1.8), v.vz * 0.45 + rand(-0.8, 0.8), rand(0.5, 1.1), 0.4, 2.2, 0.78 * lit, 0.84 * lit, 0.9 * lit, 0.13 * wet, 1.6, 0.8);
          S.emit(x, v.y + 0.1, z, rand(-1.5, 1.5) - s * 1.5, rand(1.2, 3), rand(-1.5, 1.5) - c * 1.5, rand(0.25, 0.45), 0.06, 0.1, 0.85 * lit, 0.9 * lit, 0.95 * lit, 0.6, 0.3, 9.8);
        }
      }
    }
  },
};
const LightPassU = () => Post.light.uniforms;
