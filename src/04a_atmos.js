// ============================================================
// Atmosphere: sky, Los Angeles haze (height fog that glows toward the sun), light from the sky (IBL),
// time of day, and the final photographic grade
// ============================================================

// ---------- fog: replaces three.js's distance fog in every material ----------
// Haze thins out with height, and its colour leans toward the sun's glow when you look at the sun.
// It is applied before tone mapping (in linear light) for correct colour, and fades additive glows to black.
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogRay;\n#endif\n';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogRay = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;\n#endif\n';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor;
varying vec3 vFogRay;
uniform vec3 uFogSunCol;
uniform vec3 uFogSunDir;
uniform vec4 uFogP;
vec3 hazeColor( vec3 rd ) {
  vec3 hd = normalize( vec3( rd.x, rd.y * 0.3, rd.z ) );
  float s = max( dot( hd, uFogSunDir ), 0.0 );
  return mix( fogColor, uFogSunCol, pow( s, uFogP.z ) );
}
float hazeAmount( vec3 ray ) {
  float L = length( ray );
  vec3 rd = ray / max( L, 1e-4 );
  float b = uFogP.y;
  float x = b * rd.y * L;
  float k = abs( x ) > 1e-3 ? ( 1.0 - exp( -x ) ) / x : 1.0 - 0.5 * x;
  float integral = uFogP.x * exp( -b * max( cameraPosition.y, 0.0 ) ) * L * k;
  return min( 1.0 - exp( -integral ), uFogP.w );
}
vec3 fogApply( vec3 col ) {
  float f = hazeAmount( vFogRay );
  #ifdef FOG_ADDITIVE
    return col * ( 1.0 - f );
  #else
    return mix( col, hazeColor( normalize( vFogRay ) ), f );
  #endif
}
#endif
`;
// ---------- clouds (shared by the sky and every lit surface) ----------
// Fair-weather cumulus about 1.6 km up: a tiling noise texture, thresholded by how cloudy it is (uCloudP.x). The sky
// draws them; sunlit surfaces look up the same clouds along the sun's ray, so their shadows drift across the city.
const CLOUD_GLSL = `
uniform sampler2D uCloudTex;
uniform vec4 uCloudP;
uniform vec4 uCloudS;
// how much cloud is over a point (0 none, 1 the thick middle of one)
float cloudCov( vec2 p ) {
  vec2 q = ( p + uCloudP.yz ) * ( 1.0 / 10000.0 );
  float n = texture2D( uCloudTex, q ).r * 0.74 + texture2D( uCloudTex, q * 2.3 + vec2( 0.37, 0.71 ) ).r * 0.26;
  // (V101) clouds come in fields and gaps tens of km across, not an even sprinkle: a slow wave in how cloudy it is
  float cl = texture2D( uCloudTex, q * 0.19 + vec2( 0.53, 0.11 ) ).r;
  float t = mix( 0.78, 0.32, uCloudP.x ) + ( 0.5 - cl ) * 0.16;
  return clamp( ( n - t ) / 0.2, 0.0, 1.0 );
}
float cloudDens( vec2 p ) { return smoothstep( 0.0, 0.3, cloudCov( p ) ); }
// (V136) how high a cloud piles up over a point (0..~1.15 of its 650 m): the small ones low and wide, the big ones
// piling up, with a lumpy top of towers a few hundred metres across rather than the single peak a plain height field makes
float cloudTop( vec2 p ) {
  float cv = cloudCov( p );
  float tw = texture2D( uCloudTex, ( p + uCloudP.yz ) * ( 1.0 / 2300.0 ) + vec2( 0.21, 0.63 ) ).r;
  // (the little ones stay flat lenses, a fraction of their width tall; only the big ones pile up)
  return pow( cv, 0.6 ) * ( 0.5 + 0.65 * tw ) * mix( 0.35, 1.0, smoothstep( 0.05, 0.45, cv ) );
}
`;
{ const f = THREE.ShaderChunk.fog_pars_fragment, i = f.lastIndexOf('#endif'); THREE.ShaderChunk.fog_pars_fragment = f.slice(0, i) + CLOUD_GLSL + f.slice(i); }
THREE.ShaderChunk.fog_fragment = '';
THREE.ShaderChunk.opaque_fragment = '#ifdef USE_FOG\noutgoingLight = fogApply( outgoingLight );\n#endif\n' + THREE.ShaderChunk.opaque_fragment;

// ---------- wet weather: every PBR surface outdoors gets wet in the rain ----------
// Porous things go darker and everything facing the sky goes glossy; on the flat ground near street level puddles
// form in the low spots as it keeps raining (still water: a mirror), with rings from the drops. Water, glass,
// people and interiors stay as they are (materials with userData.noWet, or NO_WET defined).
THREE.ShaderChunk.lights_physical_pars_fragment = `uniform float uWet, uRain, uTimeR, uIBLdim;
float wetH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float wetN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( wetH( i ), wetH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( wetH( i + vec2( 0.0, 1.0 ) ), wetH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
` + THREE.ShaderChunk.lights_physical_pars_fragment;
THREE.ShaderChunk.lights_physical_fragment = `#if defined( USE_FOG ) && !defined( NO_WET )
if ( uWet > 0.002 ) {
  vec3 wP = cameraPosition + vFogRay;
  vec3 wN = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
  float wUp = smoothstep( 0.6, 0.94, wN.y );
  float wK = uWet * ( 0.3 + 0.7 * wUp );
  float wPor = smoothstep( 0.2, 0.7, roughnessFactor ) * ( 1.0 - metalnessFactor );
  diffuseColor.rgb *= 1.0 - 0.42 * wK * wPor;
  roughnessFactor = mix( roughnessFactor, min( roughnessFactor, 0.28 ), wK * wUp );
  float wPn = wetN( wP.xz * 0.09 ) * 0.62 + wetN( wP.xz * 0.37 + 7.3 ) * 0.38;
  float wPud = smoothstep( 0.64, 0.69, wPn + 0.08 * uWet ) * wUp * ( 1.0 - smoothstep( 0.24, 0.4, wP.y ) ) * smoothstep( 0.45, 0.9, uWet );
  if ( wPud > 0.001 ) {
    diffuseColor.rgb *= 1.0 - 0.45 * wPud;
    roughnessFactor = mix( roughnessFactor, 0.025, wPud );
    if ( uRain > 0.01 ) {
      vec2 wq = wP.xz * 1.7, wc = floor( wq ), wf = fract( wq );
      float wh = wetH( wc ), wt = fract( uTimeR * ( 0.9 + wh * 0.5 ) + wh * 13.7 );
      vec2 wd = wf - vec2( 0.25 + 0.5 * wh, 0.25 + 0.5 * fract( wh * 7.7 ) );
      float wr = length( wd );
      float wRing = exp( -pow( ( wr - wt * 0.32 ) * 30.0, 2.0 ) ) * ( 1.0 - wt ) * step( wetH( wc + 3.1 ), uRain );
      normal = normalize( normal + ( viewMatrix * vec4( wd.x / max( wr, 1e-3 ), 0.0, wd.y / max( wr, 1e-3 ), 0.0 ) ).xyz * wRing * 0.45 * wPud );
    }
  }
}
#endif
` + THREE.ShaderChunk.lights_physical_fragment;

// ---------- the light from the sky, turned down: in a dark room (the cinema with its lights down) the sky's light
// (the environment map every PBR surface takes its ambient light and reflections from) is all but shut out ----------
THREE.ShaderChunk.lights_fragment_maps += `
#if defined( STANDARD ) && !defined( OWN_ENV )
#if defined( RE_IndirectDiffuse )
iblIrradiance *= 1.0 - uIBLdim;
#endif
#if defined( RE_IndirectSpecular )
radiance *= 1.0 - uIBLdim;
#endif
#endif
`;

const Atmos = {
  U: {
    uFogSunCol: { value: new THREE.Color(0xffd0a0) },
    uFogSunDir: { value: new THREE.Vector3(0, 0.1, 1).normalize() },
    uFogP: { value: new THREE.Vector4(0.00042, 1 / 420, 7, 1) },
    uNight: { value: 0 },
    uTime: { value: 0 },
    // the weather's: how wet everything is, how hard it's raining, and a clock for the drops
    uWet: { value: 0 }, uRain: { value: 0 }, uTimeR: { value: 0 },
    // (how much of the sky's light is shut out: 0 everywhere but a dark room)
    uIBLdim: { value: 0 },
    // clouds: the noise; (coverage, wind offset x, wind offset z, base height); (sun ray slope x, z, shadow strength)
    uCloudTex: { value: null }, uCloudP: { value: new THREE.Vector4(0.2, 0, 0, 1600) }, uCloudS: { value: new THREE.Vector4(0, 0, 0, 0) },
    // (debugging: tint the sunlight by which shadow map it came from)
    uCascDbg: { value: 0 },
  },
  // every material gets the shared haze uniforms (materials with their own hook call this too)
  inject(sh, mat) {
    sh.uniforms.uFogSunCol = this.U.uFogSunCol;
    sh.uniforms.uFogSunDir = this.U.uFogSunDir;
    sh.uniforms.uFogP = this.U.uFogP;
    sh.uniforms.uWet = this.U.uWet; sh.uniforms.uRain = this.U.uRain; sh.uniforms.uTimeR = this.U.uTimeR; sh.uniforms.uIBLdim = this.U.uIBLdim;
    sh.uniforms.uCloudTex = this.U.uCloudTex; sh.uniforms.uCloudP = this.U.uCloudP; sh.uniforms.uCloudS = this.U.uCloudS; sh.uniforms.uCascDbg = this.U.uCascDbg;
    if (mat && mat.blending === THREE.AdditiveBlending) sh.fragmentShader = '#define FOG_ADDITIVE\n' + sh.fragmentShader;
    // (water, glass and indoor surfaces never get rained on)
    if (mat && (mat.userData.noWet || mat.transparent)) sh.fragmentShader = '#define NO_WET\n' + sh.fragmentShader;
  },
};
THREE.Material.prototype.onBeforeCompile = function (sh) { Atmos.inject(sh, this); };
THREE.Material.prototype.customProgramCacheKey = function () { return this.onBeforeCompile.toString() + (this.blending === THREE.AdditiveBlending ? '|add' : '') + (this.userData.noWet || this.transparent ? '|dry' : '') + (this.userData.noFilm ? '|nf' : ''); };

// ---------- time of day ----------
// sRGB colours: zenith, horizon away from the sun, horizon toward the sun (the glow), sunlight; then sunlight
// strength, haze density, how "night" it is, exposure
const TOD = [
  [0, '#03050c', '#2a2026', '#2a2026', '#8ea6d8', 0.18, 0.00026, 1, 1.38],
  [4.9, '#03050c', '#2a2026', '#2a2026', '#8ea6d8', 0.18, 0.00026, 1, 1.38],
  [5.5, '#0d1530', '#3a3246', '#6a4650', '#8ea6d8', 0.08, 0.0003, 0.9, 1.34],
  [6.1, '#28467e', '#b0a2ae', '#ffae70', '#ff9c5c', 0.9, 0.00034, 0.45, 1.16],
  [6.8, '#3c6aac', '#cdd1d6', '#ffd29c', '#ffcf9c', 2.1, 0.00032, 0.06, 1.04],
  [8.0, '#4479bf', '#d3dbe1', '#f3e6d0', '#fff0dc', 2.8, 0.00028, 0, 1.0],
  [12.0, '#467dc4', '#d6dfe6', '#ecece6', '#fffaf2', 3.15, 0.00025, 0, 0.98],
  [16.0, '#4579bf', '#dadfe2', '#f4e6d0', '#fff2de', 3.0, 0.00027, 0, 1.0],
  [17.6, '#456fb0', '#dcd8d0', '#ffd8a6', '#ffdcac', 2.75, 0.0003, 0, 1.02],
  [18.6, '#42639c', '#dccaba', '#ffbc78', '#ffc07a', 2.35, 0.00033, 0.04, 1.05],
  [19.3, '#384e86', '#c2a2a6', '#ff9254', '#ff9a58', 1.3, 0.00034, 0.2, 1.1],
  [19.8, '#222e5c', '#86687e', '#ff7444', '#ff7a48', 0.2, 0.00032, 0.55, 1.24],
  [20.5, '#101838', '#483848', '#844646', '#9fb4ff', 0.08, 0.0003, 0.9, 1.34],
  [21.2, '#05081a', '#30262a', '#382826', '#8ea6d8', 0.16, 0.00027, 1, 1.38],
  [24, '#03050c', '#2a2026', '#2a2026', '#8ea6d8', 0.18, 0.00026, 1, 1.38],
].map(k => ({ h: k[0], zen: C(k[1]), hor: C(k[2]), haze: C(k[3]), lc: C(k[4]), li: k[5], fog: k[6], night: k[7], exp: k[8] }));

const Time = { hour: 17.6, speed: 1 / 60, night: 0, dirVec: new THREE.Vector3(), sunDir: new THREE.Vector3(), moonDir: new THREE.Vector3(), sunEl: 0 };
// the calendar: the save counts days from a Monday, so the city keeps a week (the stadium's game nights)
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
Time.addHours = h => { const n = Time.hour + h, w = Math.floor(n / 24); if (w) Save.d.day = (Save.d.day || 0) + w; Time.hour = n - w * 24; };
Time.weekday = (d = Save.d.day || 0) => WEEKDAYS[((d % 7) + 7) % 7];
// compass azimuth (0 north = -z, 90 east = +x) and elevation to a direction
function azEl(az, el, out) { return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); }
const D2R = Math.PI / 180;
function sunPath(hr) {
  // up in the east-south-east around six, high in the south at midday, down in the west-south-west, over the sea
  const t = (hr - 6.0) / 13.6;
  Time.sunEl = Math.sin(Math.PI * t) * 0.98;
  azEl(lerp(112, 248, t) * D2R, Time.sunEl, Time.sunDir);
  const nt = (((hr - 19.6) % 24) + 24) % 24 / 10.4;
  const mel = Math.sin(Math.PI * clamp(nt, 0, 1)) * 0.85 - (nt > 1 ? 0.3 : 0);
  azEl(lerp(105, 255, nt) * D2R, mel, Time.moonDir);
  Time.moonEl = mel;
}

// ---------- sky ----------
const SKY_FRAG = CLOUD_GLSL + `
uniform vec3 uSunDir, uMoonDir, uZen, uHor, uHaze, uSunCol, uCityGlow;
uniform vec4 uFogP;
uniform float uSunVis, uMoonVis, uNight, uTime, uCloud, uEnv, uOver, uRainS, uFlash;
varying vec3 vDir;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.07 + vec2(1.7, 9.2); a *= 0.5; } return s; }
vec3 hazeDir(vec3 d){
  vec3 hd = normalize(vec3(d.x, d.y * 0.3, d.z));
  return mix(uHor, uHaze, pow(max(dot(hd, uSunDir), 0.0), uFogP.z));
}
void main(){
  vec3 d = normalize(vDir);
  float el = d.y;
  vec3 hz = hazeDir(d);
  float cs = dot(d, uSunDir);
  // sky: the hazy horizon gives way to deep blue overhead within a few tens of degrees
  float t = 1.0 - exp(-max(el, 0.0) * 4.2);
  vec3 col = mix(hz, uZen, t);
  // bright aureole around the sun (forward scattering in the haze)
  col += uHaze * pow(max(cs, 0.0), 7.0) * 0.32 * (1.0 - 0.6 * t) * uSunVis;
  // twilight: a pink band opposite the sunset, with the blue shadow of the earth under it
  vec2 sh = normalize(uSunDir.xz + 1e-5), dh = normalize(d.xz + 1e-5);
  float anti = max(-dot(sh, dh), 0.0);
  float twi = smoothstep(-0.12, -0.02, uSunDir.y) * (1.0 - smoothstep(0.03, 0.14, uSunDir.y));
  col = mix(col, vec3(0.62, 0.36, 0.42) * (0.5 + 0.5 * uHaze), twi * anti * smoothstep(0.03, 0.12, el) * (1.0 - smoothstep(0.14, 0.42, el)) * 0.45);
  col = mix(col, uZen * 1.15, twi * anti * (1.0 - smoothstep(0.0, 0.07, el)) * 0.35);
  // distant mountains along the north and east, deep in the haze
  float az = atan(d.x, -d.z);
  float sector = smoothstep(-1.75, -1.05, az) * (1.0 - smoothstep(2.05, 2.6, az));
  float ridge = fbm(vec2(az * 3.1, 0.5)) * 0.75 + fbm(vec2(az * 9.0, 3.1)) * 0.25;
  float mh = (0.006 + 0.052 * pow(ridge, 1.7)) * sector;
  float fw = max(fwidth(el), 1e-4);
  float onM = (1.0 - smoothstep(mh - fw, mh + fw, el)) * step(-0.02, el);
  if (onM > 0.0) {
    float k = clamp(el / max(mh, 1e-3), 0.0, 1.0);
    float lit = 0.5 + 0.5 * dot(normalize(vec3(cos(az * 20.0 + ridge * 6.0), 1.2, 0.0)), normalize(vec3(uSunDir.x, max(uSunDir.y, 0.05), 0.0)));
    vec3 mc = hz * mix(0.62, 0.86, k) * mix(0.9, 1.06, lit);
    col = mix(col, mc, onM * mix(0.55, 0.85, 1.0 - uNight));
  }
  // thin high cloud: lit gold at sunset, faintly orange from the city at night
  if (el > 0.0 && uCloud > 0.001) {
    vec2 cp = d.xz / (el + 0.06) * 0.55;
    cp = vec2(cp.x * 0.8 + cp.y * 0.3, cp.y * 2.4 - cp.x * 0.2) + vec2(uTime * 0.004, uTime * 0.0013);
    float c = fbm(cp * 0.9) * 0.7 + fbm(cp * 3.7 + 4.0) * 0.3;
    float dens = smoothstep(1.0 - uCloud, 1.25 - uCloud, c) * smoothstep(0.01, 0.12, el);
    vec3 cl = mix(hz * 1.08, uSunCol * 0.42 + uHaze * 0.5, pow(max(cs, 0.0), 3.0) * 0.6 + 0.25 * (1.0 - t));
    cl = mix(cl, uCityGlow * 2.2 + uZen * 0.6, uNight);
    col = mix(col, cl, dens * 0.6);
  }
  // fair-weather cumulus: each cloud piles up from a flat base ~1.6 km up, higher where it's denser (a height field
  // up to ~1 km tall), so low in the sky you see their sides. The ray finds the first cloud surface it meets (a
  // search, then a refine for crisp edges); grey-blue underneath, bright toward the top and where the sun gets at
  // them, a silver rim across the sun, melting into the haze far off
  float sunHide = 0.0;
  if (el > 0.012 && uCloudP.x > 0.002) {
    // (V101) marched through as a volume, not hit as a shell: soft, see-through edges thickening to solid middles,
    // each bit lit by how much cloud lies between it and the sun (bright on the sunward side, grey-blue in its own
    // shade and underneath). The steps start at a different depth for each pixel, so they don't stack up as slices
    float base = uCloudP.w, H = 650.0;
    float t0 = max((base - cameraPosition.y) / el, 0.0), t1 = min((base + H - cameraPosition.y) / el, t0 + 9000.0);
    float span = (t1 - t0) * sqrt(max(1.0 - el * el, 0.0));
    int n = int(clamp(span / 90.0, 8.0, 48.0));
    float dt = (t1 - t0) / float(n);
    float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec3 sunD = normalize(vec3(uSunDir.x, max(uSunDir.y, 0.06), uSunDir.z));
    vec3 under = mix(hz, uZen, 0.35) * 0.55;
    vec3 top = uSunCol * 0.74 + uHaze * 0.42;
    float T = 1.0, tFirst = -1.0; vec3 acc = vec3(0.0);
    for (int i = 0; i < 48; i++) {
      if (i >= n) break;
      // (the first look is right at the cloud base, the same for every pixel: the edges seen from below come out soft, not
      // speckled by each pixel's own start)
      float tt = t0 + (i == 0 ? 0.0 : float(i) + jit - 0.5) * dt;
      vec3 p = cameraPosition + d * tt;
      float hh = (p.y - base) / H;
      // (far off, seen side-on near the horizon, a cloud's height field shows as a peak: the far ones pile up less, so they
      // read as the low flat-bottomed puffs they are rather than little pyramids)
      float c = cloudTop(p.xz) * mix(1.0, 0.55, smoothstep(1200.0, 5000.0, tt)) - hh - 0.03;
      if (c + 0.09 <= 0.0) continue;
      float ero = texture2D(uCloudTex, p.xz * (1.0 / 1700.0) + vec2(p.y * (1.0 / 2600.0), -p.y * (1.0 / 3100.0)) + uCloudP.yz * (1.0 / 1700.0)).r;
      // (far off, where a step is hundreds of metres, the fine wear would only come out as grain: it fades, and the
      // edges soften)
      float farK = smoothstep(1500.0, 6000.0, tt);
      // (a finer wear too, a few hundred metres across, so even the small ones have rounded, broken outlines)
      float ero2 = farK < 0.95 ? texture2D(uCloudTex, p.xz * (1.0 / 430.0) + vec2(p.y * (1.0 / 700.0), 0.31) + uCloudP.yz * (1.0 / 430.0)).r : 0.5;
      float den = clamp((c + ((ero - 0.5) * mix(0.18, 0.36, clamp(hh, 0.0, 1.0)) + (ero2 - 0.5) * 0.14) * (1.0 - farK)) * mix(3.5, 2.2, farK), 0.0, 1.0);
      if (den <= 0.0) continue;
      if (tFirst < 0.0) tFirst = tt;
      vec3 pl = p + sunD * 190.0, pl2 = p + sunD * 480.0;
      float fl = cloudTop(pl.xz) - (pl.y - base) / H - 0.03, fl2 = cloudTop(pl2.xz) - (pl2.y - base) / H - 0.03;
      float beer = exp(-max(fl, 0.0) * 6.0 - max(fl2, 0.0) * 4.0);
      float powder = 1.0 - exp(-den * 3.0);
      float lit = clamp(beer * mix(0.55, 1.0, powder) * (0.5 + 0.5 * clamp(hh * 1.4, 0.0, 1.0)) + 0.06, 0.0, 1.0);
      vec3 cc = mix(under, top, lit * mix(0.25, 1.0, uSunVis));
      cc = mix(cc, uCityGlow * mix(0.6, 1.5, 1.0 - clamp(hh, 0.0, 1.0)) + uZen * 0.7, uNight);
      float a = 1.0 - exp(-den * dt * (i == 0 ? 0.5 : 1.0) * 0.015);
      acc += T * a * cc; T *= 1.0 - a;
      if (T < 0.02) break;
    }
    if (tFirst > 0.0) {
      float op = (1.0 - T) * smoothstep(0.012, 0.06, el);
      vec3 cl = acc / max(1.0 - T, 1e-4);
      // a silver rim across the sun
      cl += uSunCol * pow(max(cs, 0.0), 14.0) * (1.0 - op * 0.7) * 1.6 * uSunVis;
      float fade = smoothstep(0.012, 0.13, el) * exp(-tFirst * 0.000018);
      col = mix(col, mix(hz, cl, fade), op);
      sunHide = op * fade;
    }
  }
  // the weather: a deck of grey cloud rolling over, darker with rain; lightning lights it up from inside
  if (uOver > 0.002) {
    vec2 op = d.xz / (max(el, 0.0) + 0.1) * 0.32 + vec2(uTime * 0.011, uTime * 0.004);
    float c = fbm(op * 0.7) * 0.6 + fbm(op * 2.3 + 5.0) * 0.4;
    float lum = dot(hz, vec3(0.2126, 0.7152, 0.0722));
    vec3 deck = vec3(lum) * vec3(0.93, 0.96, 1.0) * mix(1.0, 0.5, uRainS) * (0.76 + 0.48 * c) * (0.86 + 0.2 * smoothstep(0.0, 0.5, el));
    deck += vec3(0.72, 0.76, 0.92) * uFlash * (0.35 + 0.9 * c);
    col = mix(col, deck, uOver * smoothstep(-0.15, 0.04, el));
  }
  // the sun and the moon
  col += uSunCol * (smoothstep(0.99996, 0.99998, cs) * 60.0 + pow(max(cs, 0.0), 900.0) * 3.5) * uSunVis * uEnv * (1.0 - sunHide * 0.97);
  float m = dot(d, uMoonDir);
  col += vec3(0.85, 0.9, 1.0) * (smoothstep(0.99955, 0.9997, m) * 1.8 + pow(max(m, 0.0), 80.0) * 0.06) * uMoonVis * uEnv;
  // the city's own glow on the night haze
  col += uCityGlow * exp(-max(el, 0.0) * 7.0) * uNight;
  if (el < 0.0) col = mix(col, hz * 0.55, clamp(-el * 5.0, 0.0, 1.0));
  // in the light-probe pass the sky is less blue: in a real street much of the "sky" you're lit by is
  // sunlit walls and pavement, which are warm
  if (uEnv < 0.99) { float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(col, vec3(l) * vec3(1.06, 1.0, 0.92), 0.38); }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// tiling value-noise fbm for the clouds
function makeCloudTexture(N = 256) {
  // (half floats: 8-bit steps would show as terraces up the sides of the clouds)
  const data = new Uint16Array(N * N), R = mulberry32(31);
  const oct = [[8, 0.5], [16, 0.27], [32, 0.15], [64, 0.08]];
  const grids = oct.map(([f]) => { const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = R(); return g; });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0;
    for (let k = 0; k < oct.length; k++) {
      const f = oct[k][0], a = oct[k][1], g = grids[k];
      const fx = x / N * f, fy = y / N * f, x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = (x0 + 1) % f, y1 = (y0 + 1) % f;
      const tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      v += a * ((g[y0 * f + x0] * (1 - sx) + g[y0 * f + x1] * sx) * (1 - sy) + (g[y1 * f + x0] * (1 - sx) + g[y1 * f + x1] * sx) * sy);
    }
    data[y * N + x] = THREE.DataUtils.toHalfFloat(clamp(v, 0, 1));
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}

function initSky() {
  Sky.uniforms = {
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
    uZen: { value: C(0x4a7fc4) }, uHor: { value: C(0xd6dde2) }, uHaze: { value: C(0xf4e8d4) }, uSunCol: { value: C(0xffffff) },
    uCityGlow: { value: C(0x3a2618) }, uFogP: Atmos.U.uFogP,
    uSunVis: { value: 1 }, uMoonVis: { value: 0 }, uNight: Atmos.U.uNight, uTime: Atmos.U.uTime, uCloud: { value: 0.32 }, uEnv: { value: 1 },
    uOver: { value: 0 }, uRainS: { value: 0 }, uFlash: { value: 0 },
    uCloudTex: Atmos.U.uCloudTex, uCloudP: Atmos.U.uCloudP, uCloudS: Atmos.U.uCloudS,
  };
  Atmos.U.uCloudTex.value = makeCloudTexture();
  const mat = new THREE.ShaderMaterial({
    uniforms: Sky.uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }',
    fragmentShader: SKY_FRAG,
  });
  Sky.mesh = new THREE.Mesh(new THREE.SphereGeometry(2200, 48, 24), mat);
  // drawn after everything solid, so its (cloud-marching) shader only runs where the sky shows
  Sky.mesh.renderOrder = 1000;
  Sky.mesh.frustumCulled = false;
  scene.add(Sky.mesh);
  // a handful of stars make it through the city's light
  const sp = [], SR = mulberry32(5);
  for (let i = 0; i < 380; i++) {
    const u = SR() * TAU, v = Math.acos(1 - SR() * 0.9);
    sp.push(Math.sin(v) * Math.cos(u) * 2000, Math.cos(v) * 2000, Math.sin(v) * Math.sin(u) * 2000);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  Sky.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  Sky.stars.frustumCulled = false; Sky.stars.renderOrder = -9;
  scene.add(Sky.stars);

  // light from the sky comes from the environment map; this only stops unlit corners going pitch black
  World.hemi = new THREE.HemisphereLight(0xcde0f7, 0x4d4a3a, 0.08);
  World.hemiBase = { i: 0.08, col: new THREE.Color(), gnd: new THREE.Color() };
  World.sun = new THREE.DirectionalLight(0xffffff, 2.8);
  scene.add(World.hemi, World.sun, World.sun.target);
  // its shadows, in cascades (04ab_light)
  Cascades.init();
}

const _todA = { zen: new THREE.Color(), hor: new THREE.Color(), haze: new THREE.Color(), lc: new THREE.Color() };
function updateTimeOfDay(dt, focus) {
  Time.addHours(dt * Time.speed * (Time.slow || 1));
  const hr = Time.hour;
  let a = TOD[0], b = TOD[1];
  for (let i = 0; i < TOD.length - 1; i++) if (hr >= TOD[i].h && hr < TOD[i + 1].h) { a = TOD[i]; b = TOD[i + 1]; break; }
  const t = smooth01((hr - a.h) / (b.h - a.h));
  const k = _todA;
  k.zen.copy(a.zen).lerp(b.zen, t); k.hor.copy(a.hor).lerp(b.hor, t); k.haze.copy(a.haze).lerp(b.haze, t); k.lc.copy(a.lc).lerp(b.lc, t);
  const li = lerp(a.li, b.li, t);
  Time.night = lerp(a.night, b.night, t);
  sunPath(hr);
  const sd = Time.sunDir, md = Time.moonDir;
  // haze & sky
  const U = Sky.uniforms, A = Atmos.U;
  U.uZen.value.copy(k.zen); U.uHor.value.copy(k.hor); U.uHaze.value.copy(k.haze);
  scene.fog.color.copy(k.hor);
  A.uFogSunCol.value.copy(k.haze);
  A.uFogSunDir.value.copy(sd);
  A.uFogP.value.x = lerp(a.fog, b.fog, t) * Film.hazeK();
  A.uNight.value = Time.night;
  U.uSunDir.value.copy(sd);
  U.uMoonDir.value.copy(md);
  U.uSunCol.value.copy(k.lc).multiplyScalar(1.4);
  U.uSunVis.value = smooth01((Time.sunEl + 0.03) / 0.06);
  U.uMoonVis.value = smooth01((Time.moonEl + 0.02) / 0.08) * smooth01((Time.night - 0.3) / 0.5);
  // the light that casts shadows: the sun by day, the moon by night
  const sunK = smooth01(Time.sunEl / 0.05), moonK = smooth01(Time.moonEl / 0.12);
  const useSun = Time.sunEl > -0.005;
  const ld = Time.dirVec.copy(useSun ? sd : md);
  if (ld.y < 0.08) { ld.y = 0.08; ld.normalize(); }
  World.sun.color.copy(k.lc);
  World.sun.intensity = li * (useSun ? sunK : moonK);
  const ind = World.indoor || 0;
  // (World.studio: the shop turns its lights up while you try things on, 10za_outfitter.js)
  World.hemi.intensity = lerp(0.08, 0.14, Time.night) + ind * (0.2 + 0.55 * Time.night) + (World.studio || 0) * 0.5;
  // (a party at the house: the lights down low, the dance floor lit by its colours, 04g_estate.js)
  if (World.partyDim) World.hemi.intensity *= 1 - 0.7 * World.partyDim * ind;
  // (the supermarket's lights are cool white, not a home's warm lamps)
  const cool = World.cool || 0;
  World.hemi.color.setRGB(lerp(lerp(0.8, 1.0, ind), 0.97, cool), lerp(lerp(0.88, 0.82, ind), 0.98, cool), lerp(lerp(0.97, 0.66, ind), 1.0, cool));
  World.hemi.groundColor.setRGB(lerp(lerp(0.3, 0.6, ind), 0.55, cool), lerp(lerp(0.29, 0.46, ind), 0.55, cool), lerp(lerp(0.23, 0.32, ind), 0.53, cool));
  // (what the sun and the sky would be without a dark room: the cinema's film is drawn with them)
  World.sunBase = World.sun.intensity; World.hemiBase.i = World.hemi.intensity; World.hemiBase.col.copy(World.hemi.color); World.hemiBase.gnd.copy(World.hemi.groundColor);
  // the cinema with its lights down (10zk_cinema.js): the room lit by the screen alone, from the screen's side, the
  // sun and the sky shut out
  const cine = World.cine;
  if (cine && cine.k > 0.001) {
    const k = cine.k;
    World.hemi.color.lerp(cine.col, k); World.hemi.groundColor.lerp(cine.gnd, k);
    World.hemi.intensity = lerp(World.hemi.intensity, cine.i, k);
    World.hemi.position.set(0, 1, 0).lerp(cine.dir, k).normalize();
    World.sun.intensity *= 1 - k;
    Atmos.U.uIBLdim.value = cine.ibl * k;
  } else if (Atmos.U.uIBLdim.value !== 0 || World.hemi.position.y !== 1) { World.hemi.position.set(0, 1, 0); Atmos.U.uIBLdim.value = 0; }
  Sky.stars.material.opacity = smooth01((Time.night - 0.55) / 0.45) * 0.55;
  // three.js distance fog is only kept as a switch; particle fading still reads "far" from it
  scene.fog.near = 0; scene.fog.far = lerp(1700, 1300, Time.night);
  // the shadow maps follow the view
  Cascades.update(focus, ld);
  Sky.mesh.position.copy(camera.position);
  Sky.stars.position.copy(camera.position);
  World.exposure = lerp(a.exp, b.exp, t);
  // cloud, rain and lightning darken (or light up) all of the above
  const gloom = typeof Weather !== 'undefined' ? Weather.atmos() : 0;
  // the cumulus: a few on most clear days, more as the weather turns; drifting in off the sea
  {
    const over = typeof Weather !== 'undefined' ? Weather.over : 0, gt = Game.time || 0;
    const CP = Atmos.U.uCloudP.value, CS = Atmos.U.uCloudS.value;
    CP.x = clamp(0.05 + 0.2 * (0.5 + 0.5 * Math.sin(gt / 420 + 1.3)) + over * 0.85, 0, 0.95);
    CP.y += dt * 9; CP.z -= dt * 3.5;
    const sy = Math.max(sd.y, 0.06);
    CS.x = sd.x / sy; CS.y = sd.z / sy;
    CS.z = 0.62 * (1 - over) * smooth01((Time.sunEl - 0.02) / 0.1);
  }
  renderer.toneMappingExposure = World.exposure * (Post.full ? 1 : 0.95) * Film.expK();
  World.lampOn = smooth01((Math.max(Time.night, gloom) - 0.22) / 0.4);
  // (V155: after a hurricane the power's out a while)
  if (typeof Hurricane !== 'undefined' && Hurricane.outage > 0) World.lampOn *= 1 - 0.96 * Math.min(1, Hurricane.outage * 1.5);
  if (World.onTimeOfDay) World.onTimeOfDay(Time.night, World.lampOn);
  let dh = Math.abs(Time.hour - World.envHour); dh = Math.min(dh, 24 - dh);
  const dw = typeof Weather !== 'undefined' ? Math.abs(Weather.over + Weather.rain * 0.5 - (World.envWx || 0)) : 0;
  if (World.envHour < 0 || dh > 0.05 || dw > 0.04) { updateEnvironment(); World.envWx = typeof Weather !== 'undefined' ? Weather.over + Weather.rain * 0.5 : 0; }
}

// ---------- environment light & reflections ----------
// A small stand-in of the city (sky, sunlit ground, a ring of buildings) is captured into a cube map and
// prefiltered; every PBR surface takes its ambient light and reflections from it.
function initEnvironment() {
  const es = new THREE.Scene();
  es.add(new THREE.Mesh(Sky.mesh.geometry, Sky.mesh.material));
  World.envGroundMat = new THREE.MeshBasicMaterial({ color: 0x303236, fog: false });
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(1500, 32).rotateX(-Math.PI / 2), World.envGroundMat);
  gnd.position.y = -1.6; es.add(gnd);
  const gb = new GeoBuilder(), R = mulberry32(12);
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * TAU + R() * 0.06, r = 60 + R() * 160, w = 12 + R() * 26, h = 6 + Math.pow(R(), 1.8) * 110;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, k = 0.7 + R() * 0.5;
    // the sunward side of each block is brighter
    gb.box(x - w / 2, x + w / 2, -1.6, h, z - w / 2, z + w / 2, new THREE.Color(k, k * 0.98, k * 0.94));
  }
  World.envBldMat = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x9aa4ae, fog: false });
  // rows of windows on the stand-in blocks, so what a car's paint or a tower's glass mirrors reads as a city: dark
  // glass by day, some lit at night
  World.envWinU = { value: 0 };
  World.envBldMat.onBeforeCompile = sh => {
    sh.uniforms.uEnvNight = World.envWinU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEP; varying vec3 vEN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEP = (modelMatrix * vec4(position, 1.0)).xyz; vEN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEP; varying vec3 vEN; uniform float uEnvNight;\nfloat envH(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float envWall = 1.0 - step(0.5, abs(vEN.y));
      vec2 eq = vec2(abs(vEN.x) > 0.5 ? vEP.z : vEP.x, vEP.y) / vec2(3.2, 3.5);
      vec2 eg = fract(eq);
      float envWin = envWall * step(0.16, eg.x) * step(eg.x, 0.84) * step(0.22, eg.y) * step(eg.y, 0.86) * step(4.5, vEP.y);
      diffuseColor.rgb *= mix(1.0, 0.32, envWin);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(1.0, 0.82, 0.58) * envWin * step(0.62, envH(floor(eq) + floor(vEP.x * 0.1) * 7.0)) * uEnvNight * 0.5;`);
  };
  World.envBld = new THREE.Mesh(gb.build(), World.envBldMat); es.add(World.envBld);
  World.envSun = new THREE.DirectionalLight(0xffffff, 2);
  World.envAmb = new THREE.AmbientLight(0xffffff, 0.5);
  es.add(World.envSun, World.envAmb);
  const wb = new GeoBuilder();
  for (let i = 0; i < 320; i++) {
    const a = R() * TAU, r = 58 + R() * 2, y = R() * 50, s = 0.5 + R() * 1.1;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    wb.box(x - s, x + s, y, y + s * 0.7, z - s, z + s, new THREE.Color(1, 0.8 + R() * 0.15, 0.5 + R() * 0.3));
  }
  World.envWinMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x000000, fog: false });
  World.envWin = new THREE.Mesh(wb.build(), World.envWinMat);
  es.add(World.envWin);
  World.envScene = es;
  World.envCubeRT = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  World.envCam = new THREE.CubeCamera(0.5, 3000, World.envCubeRT);
  World.envCube = World.envCubeRT.texture;
  World.pmrem = new THREE.PMREMGenerator(renderer);
  World.envCam.update(renderer, es);
  World.envRT = World.pmrem.fromCubemap(World.envCube);
  World.envMap = World.envRT.texture;
  scene.environment = World.envMap;
  // (V148: the sea's own: the sky and the horizon without the ring of stand-in buildings, which out on the water
  // came back as flat grey scraps in every ripple)
  World.envBld.visible = false; World.envWin.visible = false;
  World.envCam.update(renderer, es);
  World.envSeaRT = World.pmrem.fromCubemap(World.envCube);
  World.envBld.visible = true;
  if (typeof Mats !== 'undefined' && Mats.water) { Mats.water.envMap = World.envSeaRT.texture; Mats.water.needsUpdate = true; }
  World.envHour = -1;
}
function updateEnvironment() {
  if (!World.envScene) return;
  const n = Time.night;
  Sky.uniforms.uEnv.value = 0.25;               // a sun disc in the cube map would make every reflection sparkle
  // sunlit ground bounces warm light up into shaded walls
  World.envGroundMat.color.copy(World.sun.color).multiplyScalar(0.06 + 0.07 * World.sun.intensity).add(_col.copy(scene.fog.color).multiplyScalar(0.05));
  World.envSun.color.copy(World.sun.color); World.envSun.intensity = World.sun.intensity * 0.9;
  World.envSun.position.copy(Time.dirVec).multiplyScalar(100);
  World.envAmb.color.copy(scene.fog.color); World.envAmb.intensity = lerp(0.55, 0.25, n);
  World.envBldMat.color.setScalar(lerp(0.42, 0.08, n));
  World.envWinU.value = smooth01((n - 0.1) / 0.6);
  World.envWinMat.color.setScalar(smooth01((n - 0.1) / 0.6) * 0.55);
  World.envWin.visible = n > 0.12;
  World.envCam.update(renderer, World.envScene);
  World.pmrem.fromCubemap(World.envCube, World.envRT);
  if (World.envSeaRT) {
    const wv = World.envWin.visible; World.envBld.visible = false; World.envWin.visible = false;
    World.envCam.update(renderer, World.envScene); World.pmrem.fromCubemap(World.envCube, World.envSeaRT);
    World.envBld.visible = true; World.envWin.visible = wv;
  }
  Sky.uniforms.uEnv.value = 1;
  World.envHour = Time.hour;
}

// ---------- post-processing (high quality): bloom, then a photographic grade ----------
// The grade works on the finished picture: a soft filmic contrast curve, cool shadows and warm highlights,
// a light vignette and grain. Focus (slowed time) drains colour and splits the edges; being badly hurt drains
// and darkens the frame.
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uAmount: { value: 0.3 }, uFocus: { value: 0 }, uHurt: { value: 0 }, uTime: { value: 0 }, uNight: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uLens: { value: 0 }, uSpeed: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmount, uFocus, uHurt, uTime, uNight, uLens, uSpeed; uniform vec2 uRes; varying vec2 vUv;
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// (V139) raindrops on the lens: a layer of beads that come and go where they land, and a layer of bigger drops that
// gather, then slide down and run off; each bends the picture behind it like a little lens, with a dark rim
vec3 lensDrops(vec2 uv, float sc, float t, float slide, float seed) {
  vec2 a = vec2(uRes.x / uRes.y, 1.0);
  vec2 g = uv * a * sc; g.y += slide * t * 0.6;
  vec2 id = floor(g), f = fract(g) - 0.5;
  float r1 = hash(id + seed), r2 = hash(id + seed + 17.3), r3 = hash(id + seed + 41.9);
  float life = fract(t * (0.05 + 0.08 * r2) + r1);
  float on = step(mix(0.62, 0.78, slide), r3) * smoothstep(0.0, 0.04, life) * smoothstep(1.0, 0.55, life);
  vec2 p = f - (vec2(r1, r2) - 0.5) * 0.5;
  // (a sliding one is drawn out upward, a trail behind it)
  p.y += slide * life * 0.25;
  float r = mix(0.1, 0.24, r2) * (1.0 - slide * 0.25);
  vec2 q = p / vec2(1.0, 1.0 + slide * 0.6);
  float dd = length(q);
  float m = smoothstep(r, r * 0.55, dd) * on;
  return vec3(q / r * m, m);
}
void main(){
  vec2 d = vUv - 0.5;
  vec2 uvL = vUv; float rim = 0.0;
  if (uLens > 0.01) {
    vec3 a = lensDrops(vUv, 9.0, uTime, 0.0, 3.1), b = lensDrops(vUv, 4.5, uTime, 1.0, 9.7);
    vec2 off = (a.xy * a.z + b.xy * b.z) * uLens;
    uvL = vUv - off * vec2(0.008, 0.011);
    rim = (smoothstep(0.45, 0.9, length(a.xy)) * a.z + smoothstep(0.45, 0.9, length(b.xy)) * b.z) * uLens;
  }
  vec4 c = texture2D(tDiffuse, uvL);
  // (V147: at speed the edges of the picture streak out from the middle, the way the eye blurs what rushes past)
  if (uSpeed > 0.01) { float e = uSpeed * smoothstep(0.12, 0.55, length(d)); if (e > 0.004) { vec4 acc = c; for (int i = 1; i < 7; i++) acc += texture2D(tDiffuse, uvL - d * e * 0.045 * float(i) / 6.0); c = acc / 7.0; } }
  // (out of focus: what's seen through a drop is a blur)
  float inDrop = length(uvL - vUv) * 200.0;
  if (inDrop > 0.01) { vec2 bo = vec2(0.004, 0.006) * clamp(inDrop, 0.0, 1.0); c = c * 0.2 + (texture2D(tDiffuse, uvL + bo) + texture2D(tDiffuse, uvL - bo) + texture2D(tDiffuse, uvL + vec2(bo.y, -bo.x)) + texture2D(tDiffuse, uvL - vec2(bo.y, -bo.x))) * 0.2; }
  // (a drop gathers the light: a touch brighter inside, a faint dark edge)
  if (inDrop > 0.01) c.rgb *= 1.0 + 0.07 * clamp(inDrop, 0.0, 1.0);
  if (rim > 0.001) c.rgb *= 1.0 - rim * 0.1;
  if (uFocus > 0.002) { vec2 o = d * 0.012 * uFocus; c.r = texture2D(tDiffuse, vUv + o).r; c.b = texture2D(tDiffuse, vUv - o).b; }
  vec3 col = c.rgb;
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  // split toning: a touch of teal in the shadows, warmth in the highlights (stronger by day)
  float day = 1.0 - uNight;
  col += (vec3(-0.012, 0.004, 0.016) * (1.0 - smoothstep(0.0, 0.5, l)) + vec3(0.018, 0.006, -0.02) * smoothstep(0.45, 1.0, l)) * mix(0.6, 1.0, day);
  // gentle S-curve and a little extra colour
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
  l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, 1.06);
  // focus & hurt
  col = mix(col, vec3(l), max(uFocus * 0.5, uHurt * 0.8));
  col *= mix(vec3(1.0), vec3(1.1, 1.0, 0.82), uFocus);
  col = mix(col, col * vec3(1.15, 0.85, 0.85), uHurt * 0.35);
  float v = 1.0 - dot(d, d) * (uAmount + uFocus * 1.1 + uHurt * 0.9) * 2.2;
  col *= clamp(v, 0.0, 1.0);
  // film grain (finer and lighter by day)
  float g = hash(vUv * uRes + fract(uTime * 7.31) * 113.0) - 0.5;
  col += g * mix(0.018, 0.03, uNight) * (1.0 - l * 0.5);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a);
}`,
};
// ---------- V132: light that behaves like light. One pass after the occlusion, before the bloom, in linear light:
//  - reflections on wet ground: the city in the puddles and on wet asphalt (street lamps, neon, headlights, the cars
//    themselves), found by marching the reflected ray across the depth of the frame (screen-space reflections). The
//    puddles are the wet chunk's own (same noise, same heights), near-mirrors, shivering where the drops land; the rest
//    of the wet road a fainter, rougher sheen that comes up at a glancing angle. Where the ray leaves the frame the
//    material's own reflection of the sky is left as it was.
//  - sun shafts: when the sun's in front of you, low or through haze, its light streams between the buildings and the
//    trees (the sky's openings, blurred out toward you from the sun).
const LightShader = {
  uniforms: {
    tDiffuse: { value: null }, tDepth: { value: null },
    uProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() },
    uNear: { value: 0.3 }, uFar: { value: 9000 }, uRes: { value: new THREE.Vector2(1, 1) },
    uWet: { value: 0 }, uRain: { value: 0 }, uTime: { value: 0 }, uIndoor: { value: 0 },
    uSun: { value: new THREE.Vector3(0.5, 0.5, 0) }, uSunCol: { value: new THREE.Color(1, 0.85, 0.6) }, uShaft: { value: 0 }, uHeat: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `#include <packing>
uniform sampler2D tDiffuse, tDepth; uniform mat4 uProj, uCamWorld; uniform float uNear, uFar, uWet, uRain, uTime, uIndoor, uShaft, uHeat;
uniform vec2 uRes; uniform vec3 uSun, uSunCol; varying vec2 vUv;
float hsh(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float wetH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float wetN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( wetH( i ), wetH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( wetH( i + vec2( 0.0, 1.0 ) ), wetH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
float vz(vec2 uv){ return perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar); }
vec3 vpos(vec2 uv, float z){ vec2 n = uv * 2.0 - 1.0; return vec3((n.x + uProj[2][0]) * -z / uProj[0][0], (n.y + uProj[2][1]) * -z / uProj[1][1], z); }
vec2 proj(vec3 q){ vec4 c = uProj * vec4(q, 1.0); return c.xy / c.w * 0.5 + 0.5; }
void main(){
  vec3 col = texture2D(tDiffuse, vUv).rgb;
  float d0 = texture2D(tDepth, vUv).x;
  if (!(col.r + col.g + col.b < 1e5)) col = vec3(0.0);
  // ---- V146: heat haze. On a hot clear afternoon the air just over the ground shimmers: what's low down and some way off
  // (the far end of a street, the cars and the feet of the buildings down it) wavers, a few pixels, mostly up and down ----
  if (uHeat > 0.002 && uIndoor < 0.5 && d0 < 0.99999) {
    float zH = -perspectiveDepthToViewZ(d0, uNear, uFar);
    vec3 wp = (uCamWorld * vec4(vpos(vUv, -zH), 1.0)).xyz;
    float k = uHeat * smoothstep(35.0, 160.0, zH) * (1.0 - smoothstep(700.0, 1600.0, zH)) * (1.0 - smoothstep(1.0, 9.0, wp.y));
    if (k > 0.001) {
      vec2 q = vec2(vUv.x * uRes.x * 0.018, vUv.y * uRes.y * 0.06 - uTime * 2.6);
      float n = (wetN(q) - 0.5) + (wetN(q * 2.3 + 7.1) - 0.5) * 0.5;
      col = texture2D(tDiffuse, vUv + vec2(n * 0.35, n) * k * 3.2 / uRes).rgb;
    }
  }
  // ---- reflections on the wet ground ----
  if (uWet > 0.02 && uIndoor < 0.5 && d0 < 0.99999) {
    float z = perspectiveDepthToViewZ(d0, uNear, uFar);
    vec3 p = vpos(vUv, z);
    vec2 tx = 1.0 / uRes;
    // (the normal from the depth around it: the smaller step each way, so an edge doesn't bend it)
    vec3 pr = vpos(vUv + vec2(tx.x, 0.0), vz(vUv + vec2(tx.x, 0.0))), pl = vpos(vUv - vec2(tx.x, 0.0), vz(vUv - vec2(tx.x, 0.0)));
    vec3 pu = vpos(vUv + vec2(0.0, tx.y), vz(vUv + vec2(0.0, tx.y))), pd = vpos(vUv - vec2(0.0, tx.y), vz(vUv - vec2(0.0, tx.y)));
    vec3 dx = abs(pr.z - p.z) < abs(p.z - pl.z) ? pr - p : p - pl;
    vec3 dy = abs(pu.z - p.z) < abs(p.z - pd.z) ? pu - p : p - pd;
    vec3 n = normalize(cross(dx, dy));
    vec3 nW = normalize((uCamWorld * vec4(n, 0.0)).xyz);
    float up = smoothstep(0.9, 0.98, nW.y);
    if (up > 0.01) {
      vec3 wP = (uCamWorld * vec4(p, 1.0)).xyz;
      float wPn = wetN( wP.xz * 0.09 ) * 0.62 + wetN( wP.xz * 0.37 + 7.3 ) * 0.38;
      float pud = smoothstep( 0.64, 0.69, wPn + 0.08 * uWet ) * ( 1.0 - smoothstep( 0.24, 0.4, wP.y ) ) * smoothstep( 0.45, 0.9, uWet );
      vec3 V = normalize(p);
      float fr = 0.04 + 0.96 * pow(1.0 - max(dot(-V, n), 0.0), 5.0);
      float k = up * (pud * (0.55 + 0.4 * fr) + (1.0 - pud) * uWet * (0.12 + 0.6 * fr));
      if (k > 0.01) {
        // (the drops shiver the puddles; the rest is rough)
        // (still per pixel, so it doesn't fizz from frame to frame)
        vec2 j = vec2(hsh(gl_FragCoord.xy), hsh(gl_FragCoord.yx * 1.3 + 11.0)) - 0.5;
        vec3 nn = n;
        float rough = mix(0.035, 0.004, pud);
        nn = normalize(nn + vec3(j.x, 0.0, j.y) * rough);
        if (uRain > 0.01 && pud > 0.01) { vec2 w = wP.xz * 3.1 + uTime * vec2(0.7, -0.5); nn = normalize(nn + vec3(sin(w.x * 2.3 + cos(w.y * 1.7)), 0.0, cos(w.y * 2.1 + sin(w.x * 1.3))) * 0.012 * uRain); }
        vec3 R = normalize(reflect(V, nn));
        float stepL = 0.35 + (-z) * 0.018, t = stepL * (0.6 + 0.8 * hsh(gl_FragCoord.xy * 0.7));
        vec3 q = p; vec2 huv = vec2(-1.0); float hit = 0.0, prevT = 0.0;
        for (int i = 0; i < 30; i++) {
          q = p + R * t;
          if (q.z > -uNear) break;
          vec2 uv2 = proj(q);
          if (uv2.x < 0.0 || uv2.x > 1.0 || uv2.y < 0.0 || uv2.y > 1.0) break;
          float sz = vz(uv2), dz = sz - q.z;
          if (dz > 0.0 && dz < stepL * 2.2 + 0.25 + (-q.z) * 0.012) {
            // (narrow it down)
            float a = prevT, b = t;
            for (int k2 = 0; k2 < 5; k2++) { float m = 0.5 * (a + b); vec3 qm = p + R * m; vec2 um = proj(qm); if (vz(um) - qm.z > 0.0) b = m; else a = m; }
            huv = proj(p + R * b); hit = 1.0 - float(i) / 30.0; break;
          }
          prevT = t; stepL *= 1.11; t += stepL;
        }
        if (hit > 0.0) {
          vec2 e = min(huv, 1.0 - huv);
          float fade = smoothstep(0.0, 0.07, e.x) * smoothstep(0.0, 0.1, e.y) * smoothstep(0.0, 0.35, hit) * step(0.0, R.y + 0.95);
          vec3 rc = texture2D(tDiffuse, huv).rgb;
          // (rough wet asphalt: the lights drawn out into streaks toward you, as on a real wet road)
          if (pud < 0.5) { float sy = tx.y * (4.0 + 10.0 * (1.0 - pud)); rc = 0.28 * rc + 0.18 * (texture2D(tDiffuse, huv + vec2(0.0, sy)).rgb + texture2D(tDiffuse, huv - vec2(0.0, sy)).rgb) + 0.13 * (texture2D(tDiffuse, huv + vec2(0.0, sy * 2.2)).rgb + texture2D(tDiffuse, huv - vec2(0.0, sy * 2.2)).rgb) + 0.05 * (texture2D(tDiffuse, huv + vec2(tx.x * 2.0, 0.0)).rgb + texture2D(tDiffuse, huv - vec2(tx.x * 2.0, 0.0)).rgb); }
          float kk = k * fade;
          col = mix(col, col * 0.25 + rc * 0.82, kk);
        }
      }
    }
  }
  // ---- sun shafts ----
  if (uShaft > 0.002) {
    vec2 dl = uSun.xy - vUv;
    float asp = uRes.x / uRes.y;
    float ds = length(dl * vec2(asp, 1.0));
    vec2 st = dl / 22.0;
    vec2 u = vUv + st * hsh(gl_FragCoord.xy + fract(uTime * 3.0) * 71.0);
    float acc = 0.0, w = 1.0, ws = 0.0;
    for (int i = 0; i < 22; i++) {
      float sky = step(0.99999, texture2D(tDepth, clamp(u, 0.001, 0.999)).x);
      acc += sky * w; ws += w; w *= 0.965; u += st;
    }
    float sh = acc / ws;
    col += uSunCol * sh * uShaft * exp(-ds * 2.4) * 1.6;
  }
  gl_FragColor = vec4(col, 1.0);
}`,
};
// The picture: the scene is drawn into a multisampled (anti-aliased) target at the render resolution, then
//   High: ambient occlusion (N8AO: soft contact shadow where things meet, at half resolution), bloom, the filmic
//         tone curve, then the grade;
//   Fast: just the tone curve.
// The last pass scales it up to the screen, so the render resolution can follow the frame rate (DynRes).
const _lp = new THREE.Vector3();
const Post = {
  on: false, full: false, w: 1, h: 1,
  init() {
    this.output = new OutputPass();
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.45, 0.95);
    this.gradePass = new ShaderPass(GradeShader);
    this.vignette = this.gradePass;
    this.light = new ShaderPass(LightShader);
    Film.init();
    // N8AO only asks its "scene" for fog: the occlusion fades out between ~90 and ~500 m, as the haze takes over
    this.aoScene = { fog: { isFog: true, near: 90, far: 520 }, traverse() {} };
    this.ao = new N8AOPass(this.aoScene, camera, 256, 256);
    this.ao.autoDetectTransparency = false;
    const A = this.ao.configuration;
    A.autoRenderBeauty = false; A.transparencyAware = false; A.gammaCorrection = false;
    A.halfRes = true; A.depthAwareUpsampling = true;
    this.ao.setQualityMode('Medium');
    A.aoRadius = 3.0; A.distanceFalloff = 1.0; A.intensity = 3.2;
    this.on = true;
    this.apply();
  },
  apply() {
    this.full = Save.d.settings.quality === 'high';
    this.resize();
  },
  // the most pixels worth rendering per CSS pixel, before the frame-rate scaling
  maxRatio() { return Math.min(window.devicePixelRatio || 1, this.full ? 1.5 : 1); },
  target(w, h, depth) {
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    if (depth) { rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); rt.depthTexture.format = THREE.DepthFormat; }
    return rt;
  },
  resize() {
    if (!this.on) return;
    const pr = this.maxRatio() * (typeof DynRes !== 'undefined' ? DynRes.scale : 1);
    const w = Math.max(2, Math.round(window.innerWidth * pr)), h = Math.max(2, Math.round(window.innerHeight * pr));
    const depth = this.full;
    if (!this.beauty || this.beauty.width !== w || this.beauty.height !== h || !!this.beauty.depthTexture !== depth) {
      if (this.beauty) { if (this.beauty.depthTexture) this.beauty.depthTexture.dispose(); this.beauty.dispose(); }
      this.beauty = this.target(w, h, depth);
      if (this.rtA) { this.rtA.dispose(); this.rtB.dispose(); }
      this.rtA = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
      this.rtB = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
      if (this.ao.beautyRenderTarget !== this.beauty) {
        const old = this.ao.beautyRenderTarget;
        if (old && old !== this.beauty && !old.isPostBeauty) { if (old.depthTexture) old.depthTexture.dispose(); old.dispose(); }
        this.beauty.isPostBeauty = true;
        this.ao.beautyRenderTarget = this.beauty;
      }
      if (depth) this.ao.setSize(w, h);
      this.bloom.setSize(w, h);
    }
    this.w = w; this.h = h;
    this.vignette.uniforms.uRes.value.set(w, h);
    if (typeof FX !== 'undefined' && FX.smokeSys) FX.resize();
  },
  // eased in real time so slowed time doesn't slow the transition
  grade(focus, hurt, dt) {
    if (!this.vignette) return;
    const U = this.vignette.uniforms;
    U.uFocus.value = damp(U.uFocus.value, focus, 7, dt);
    U.uHurt.value = damp(U.uHurt.value, hurt, 3, dt);
    if (U.uFocus.value < 0.003) U.uFocus.value = 0;
    if (U.uHurt.value < 0.003) U.uHurt.value = 0;
    // (V139: rain gathers on the lens outdoors in the rain, more looking up than down; it clears under cover)
    const W = typeof Weather !== 'undefined' ? Weather : null, fy = camera.matrixWorld.elements[9] * -1;
    const want = this.lensForce !== undefined ? this.lensForce : W && (World.indoor || 0) < 0.5 ? Math.min(1, W.rain * 1.3) * THREE.MathUtils.smoothstep(fy, -0.55, 0.15) : 0;
    U.uLens.value = damp(U.uLens.value, want, want > U.uLens.value ? 0.5 : 1.4, dt);
    // (V147: the speed blur, from about 80 km/h up, fullest past 200, only in a vehicle; Settings > Camera shake and
    // speed effects turns it down or off)
    const V = typeof Player !== 'undefined' ? Player.vehicle : null, sp = V && !V.dead ? Math.abs(V.fwd || 0) : 0;
    const sw = this.speedForce !== undefined ? this.speedForce : Math.min(1, Math.max(0, (sp - 22) / 34)) * 0.85 * (Save.d.settings.shake === undefined ? 1 : Save.d.settings.shake);
    U.uSpeed.value = damp(U.uSpeed.value, sw, 3, dt); if (U.uSpeed.value < 0.005) U.uSpeed.value = 0;
    if (U.uLens.value < 0.005) U.uLens.value = 0;
  },
  // V132: the light pass's inputs, each frame
  lightOn() { const L = this.light && this.light.uniforms; if (!L || !this.beauty.depthTexture || this.lightForceOff) return false; return Film.lightOn() || (typeof Weather !== 'undefined' && Weather.wet > 0.02 && (World.indoor || 0) < 0.5) || this.shaftK() > 0.002 || this.heatK() > 0.002; },
  // V146: how hot the ground is: a clear sky, the sun high, the middle of the day; none wet, indoors or at night
  heatK() {
    if (this.heatForceOff || (World.indoor || 0) > 0.5 || typeof Weather === 'undefined') return 0;
    const h = Time.hour, day = THREE.MathUtils.smoothstep(h, 10.5, 12.5) * (1 - THREE.MathUtils.smoothstep(h, 16.5, 18.5));
    return day * THREE.MathUtils.smoothstep(Time.sunEl, 0.45, 0.8) * (1 - Weather.over) * (1 - Math.min(1, Weather.wet * 2));
  },
  shaftK() {
    // (the sun in front of you, how low it is, how hazy; none at night, indoors or under heavy cloud)
    const sd = Time.sunDir; if (!sd || Time.sunEl <= -0.02 || (World.indoor || 0) > 0.5) return 0;
    const v = _lp.set(camera.position.x + sd.x * 1000, camera.position.y + sd.y * 1000, camera.position.z + sd.z * 1000).project(camera);
    if (v.z > 1 || v.z < -1) return 0;
    const onS = Math.max(0, 1 - Math.max(Math.abs(v.x), Math.abs(v.y)) / 1.6);
    const low = 0.35 + 0.65 * (1 - THREE.MathUtils.smoothstep(Time.sunEl, 0.08, 0.6));
    const over = typeof Weather !== 'undefined' ? 1 - 0.8 * Weather.over : 1;
    this._sunUV = [v.x * 0.5 + 0.5, v.y * 0.5 + 0.5];
    return onS * low * over * (1 - Time.night) * (Film.on() ? 0.42 : 0.55);
  },
  lightUpdate() {
    const U = this.light.uniforms;
    U.tDepth.value = this.beauty.depthTexture;
    U.uProj.value.copy(camera.projectionMatrix); U.uCamWorld.value.copy(camera.matrixWorld);
    U.uNear.value = camera.near; U.uFar.value = camera.far; U.uRes.value.set(this.w, this.h);
    U.uWet.value = typeof Weather !== 'undefined' ? Weather.wet : 0; U.uRain.value = typeof Weather !== 'undefined' ? Weather.rain : 0;
    U.uIndoor.value = World.indoor || 0; U.uTime.value = Game.time || 0;
    Film.lightUpdate();
    const k = this.shaftK(); U.uShaft.value = k; U.uHeat.value = this.heatK();
    if (k > 0) { U.uSun.value.set(this._sunUV[0], this._sunUV[1], 1); U.uSunCol.value.copy(World.sun.color).multiplyScalar(0.6 + 0.4 * Math.min(1, World.sun.intensity / 3)); }
  },
  update() {
    const n = Time.night;
    this.bloom.strength = lerp(0.12, 0.55, n);
    this.bloom.threshold = lerp(1.25, 0.82, n);
    this.bloom.radius = lerp(0.4, 0.6, n);
    const U = this.vignette.uniforms;
    U.uTime.value = Game.time || 0; U.uNight.value = n;
  },
  render(dt) {
    // (the graphics were reset and the city's buffers are on the GPU only: nothing to draw with, see GpuOnly)
    if (GpuOnly.lost) return;
    // (a barbershop's mirrors and the cinema's film see everyone; the main view only whoever it might show)
    const special = (typeof BarberMirror !== 'undefined' && BarberMirror.rec) || (typeof CinemaScreen !== 'undefined' && CinemaScreen.on) || (typeof GigCam !== 'undefined' && GigCam.on) || (typeof News !== 'undefined' && News.due());
    // (they look other ways than the main view: every tile of the city-wide meshes for them, 04ab_light)
    if (special) { Humans.cull(false); Cull.full(true); }
    // (a barbershop's mirrors, drawn first: what they reflect)
    if (typeof BarberMirror !== 'undefined' && BarberMirror.rec) BarberMirror.render();
    // (the cinema's film: the city from its camera, onto the screen)
    if (typeof CinemaScreen !== 'undefined' && CinemaScreen.on) CinemaScreen.render();
    // (V70: the camera for the big screens at a concert)
    if (typeof GigCam !== 'undefined' && GigCam.on) GigCam.render();
    // (V186: SkyCam 6, the news helicopter's camera on you, 10zzt_news.js)
    if (typeof News !== 'undefined' && News.due()) News.render();
    Humans.cull(!special && (World.indoor || 0) < 0.5);
    if (this.on && this.full) this.update();
    if (this.on) Film.update(dt);
    // the main view: only the tiles of the city-wide meshes it can see
    Cull.view(camera);
    if (!this.on) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    renderer.setRenderTarget(this.beauty);
    renderer.render(scene, camera);
    if (this.full) {
      this.ao.render(renderer, this.rtA, this.beauty, dt, false);
      // (V132: wet-ground reflections and sun shafts, from the occluded picture and the depth)
      let src = this.rtA, dst = this.rtB;
      if (this.lightOn()) { this.lightUpdate(); this.light.renderToScreen = false; this.light.render(renderer, this.rtB, this.rtA); src = this.rtB; dst = this.rtA; }
      // (V229: motion blur, before the bloom, so a streak glows as a light would)
      const mb = Film.blurOn(dt); this.gradePass.uniforms.uMB.value = mb ? 1 : 0;
      if (mb) { Film.blur.renderToScreen = false; Film.blur.render(renderer, dst, src); const t = src; src = dst; dst = t; }
      this.bloom.render(renderer, null, src, dt, false);
      this.output.renderToScreen = false;
      this.output.render(renderer, dst, src);
      this.gradePass.renderToScreen = true;
      this.gradePass.render(renderer, null, dst);
    } else if (Film.on()) {
      // (V229: Fast gets the grade as well; the edge of the screen in Focus or when hurt stays the page's own, 11_hud)
      const U = this.gradePass.uniforms, f = U.uFocus.value, h = U.uHurt.value;
      U.uTime.value = Game.time || 0; U.uNight.value = Time.night; U.uFocus.value = 0; U.uHurt.value = 0; U.uMB.value = 0;
      this.output.renderToScreen = false; this.output.render(renderer, this.rtA, this.beauty);
      this.gradePass.renderToScreen = true; this.gradePass.render(renderer, null, this.rtA);
      U.uFocus.value = f; U.uHurt.value = h;
    } else {
      this.output.renderToScreen = true;
      this.output.render(renderer, null, this.beauty);
    }
  },
};
