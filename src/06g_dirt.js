// ============================================================
// Dirt. Every car carries some of the road on it: a film of grime that starts on the sills, the bumpers and the
// tail and creeps up the doors, dust settled on the bonnet and roof, streaks where the rain ran down the sides;
// mud thrown up by the wheels off the grass and the dirt tracks, in spatters low down; dust on the glass, with
// the wipers' two fans swept clean on the windscreen, and brake dust on the rims. Traffic comes that way (cleaner
// in the rich blocks, filthy work trucks, the army's caked in mud, the police and the dealer's cars kept clean);
// the car you drive gets dirtier as you go (a lot faster off the road, and in the spray off a wet one), a downpour
// rinses some of it off, a ford or the sea takes the mud; your own cars keep theirs in the save. A car wash at any
// gas station (10zc_wash.js) or a respray gets it clean again.
// It's drawn in the car's own paint, trim and glass materials: a copy of each with a hook in its shader, one per
// level of dirt, shared by every car at that level (and a live one of its own for a car in the wash).
// ============================================================
const DIRT = {
  levels: 10, mudLevels: 5,
  // km to go from clean to filthy: on the road; off it, the mud on grass, a dirt track, the dust on sand
  roadKm: 55, grassKm: 0.7, trackKm: 0.45, sandKm: 0.6,
  // what a downpour can't shift (and with wax on)
  rainFloor: 0.18, waxFloor: 0.04,
};
// the noise the dirt is laid out by (in the car's own frame), shared by the paint and the glass
const DIRT_PARS = `
uniform vec4 uDirt; uniform vec4 uWashF;
varying vec3 vDirtP; varying vec3 vDirtN;
float dH3( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float dN3( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( dH3( i ), dH3( i + vec3( 1.0, 0.0, 0.0 ) ), f.x ), mix( dH3( i + vec3( 0.0, 1.0, 0.0 ) ), dH3( i + vec3( 1.0, 1.0, 0.0 ) ), f.x ), f.y ),
              mix( mix( dH3( i + vec3( 0.0, 0.0, 1.0 ) ), dH3( i + vec3( 1.0, 0.0, 1.0 ) ), f.x ), mix( dH3( i + vec3( 0.0, 1.0, 1.0 ) ), dH3( i + vec3( 1.0, 1.0, 1.0 ) ), f.x ), f.y ), f.z ); }
// (octaves turned against each other, so nothing lines up with the axes)
const mat3 dRot = mat3( 0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64 );
float dFbm( vec3 p ) { float a = dN3( p ); p = dRot * p * 2.03; a += 0.5 * dN3( p ); p = dRot * p * 2.01; a += 0.25 * dN3( p ); return a / 1.75; }
// the car wash: foam laid on where the arch has passed (z > x), rinsed off again (z > y), dried (z > z); w: triple foam
float dFoam( vec3 dp, float n1, float n3 ) {
  float on = smoothstep( -0.18, 0.18, dp.z - uWashF.x ), off = smoothstep( -0.18, 0.18, dp.z - uWashF.y );
  float f = uDirt.z * on * ( 1.0 - off );
  return clamp( f * 1.3 - 0.3 + 0.38 * ( n3 - 0.5 ) + 0.22 * ( n1 - 0.5 ), 0.0, 1.0 );
}
vec3 dFoamCol( vec3 dp, float n1 ) {
  vec3 c = vec3( 0.93, 0.94, 0.96 );
  if ( mod( uWashF.w, 2.0 ) > 0.5 ) {
    float b = fract( dp.z * 0.42 + dp.x * 0.3 + n1 * 0.45 ) * 3.0;
    c = b < 1.0 ? vec3( 0.98, 0.56, 0.78 ) : b < 2.0 ? vec3( 0.46, 0.7, 0.99 ) : vec3( 0.99, 0.89, 0.46 );
    c = mix( c, vec3( 0.96 ), 0.22 );
  }
  return c;
}
float dWet( vec3 dp ) { float dd = uWashF.w > 1.5 ? -1.0 : 1.0; return uDirt.w * ( 1.0 - 0.72 * smoothstep( -0.2, 0.2, ( dp.z - uWashF.z ) * dd ) ); }
`;
// paint and trim: grime, mud, then the wash's foam and water (before the lighting reads the surface)
const DIRT_PAINT = `
float dirtA = 0.0;
if ( uDirt.x + uDirt.y + uDirt.z + uDirt.w > 0.002 ) {
  vec3 dp = vDirtP, dn = normalize( vDirtN );
  float f1 = dFbm( dp * 2.6 + 1.7 ), n2 = dN3( dp * 5.7 + 3.7 ), arch = vArch;
  float n3 = uDirt.y + uDirt.z + uDirt.w > 0.001 ? dN3( dRot * dp * 17.0 + 1.3 ) : 0.5;
  float dSide = 1.0 - abs( dn.y );
  // road grime: a film over the lower body, heaviest along the sills, round the arches and in the spray behind the
  // wheels and on the tail (the dust gets sucked onto it); settled dust on the flat tops; streaks run down the sides
  float dLow = 1.0 - smoothstep( 0.15, 1.0, dp.y );
  float dBack = 1.0 - smoothstep( -0.8, -0.3, dn.z );
  float dUp = smoothstep( 0.55, 0.92, dn.y );
  float dSt = dN3( vec3( dp.x * 7.0, dp.y * 0.7, dp.z * 7.0 ) );
  float gF = 0.4 * dLow + 0.3 * arch + 0.26 * dBack + 0.2 * dUp + 0.16 * ( f1 - 0.5 ) + 0.08 * ( n2 - 0.5 ) + 0.16 * ( dSt - 0.5 ) * dSide + 0.18;
  float gT = 1.12 - 1.17 * uDirt.x;
  float g = smoothstep( gT, gT + 0.45, gF ) * smoothstep( 0.0, 0.1, uDirt.x ) * ( 0.34 + 0.54 * uDirt.x );
  // mud: thrown up by the tyres, caked round the arches and along the sills behind them, spattered at its edges
  float mF = 0.0;
  if ( uDirt.y > 0.001 ) {
    float sp = 0.6 * n3 + 0.4 * dN3( dRot * dRot * dp * 41.0 + 4.1 );
    mF = 0.78 * arch * ( 1.0 - smoothstep( 0.25, 1.25, dp.y ) ) + 0.5 * ( 1.0 - smoothstep( 0.06, 0.5, dp.y ) ) + 0.42 * ( sp - 0.5 ) + 0.12 * ( f1 - 0.5 );
  }
  float mT = 1.0 - 0.95 * uDirt.y;
  float m = smoothstep( mT, mT + 0.06, mF ) * smoothstep( 0.0, 0.08, uDirt.y ) * 0.95;
  vec3 gCol = mix( vec3( 0.2, 0.165, 0.125 ), vec3( 0.4, 0.355, 0.285 ), clamp( dUp * 0.8 + 0.3 * ( f1 - 0.3 ), 0.0, 1.0 ) );
  vec3 mCol = mix( vec3( 0.06, 0.042, 0.026 ), vec3( 0.12, 0.088, 0.055 ), f1 );
  diffuseColor.rgb = mix( diffuseColor.rgb, gCol, g );
  diffuseColor.rgb = mix( diffuseColor.rgb, mCol, m );
  dirtA = max( g, m );
  // the car wash: the foam, then the water on it
  if ( uDirt.z > 0.001 ) { float fo = dFoam( dp, f1, n3 ); diffuseColor.rgb = mix( diffuseColor.rgb, dFoamCol( dp, f1 ), fo ); dirtA = max( dirtA, fo * 0.85 ); }
  roughnessFactor = mix( roughnessFactor, 0.9, dirtA );
  metalnessFactor = mix( metalnessFactor, 0.0, dirtA );
  if ( uDirt.w > 0.001 ) {
    float wet = dWet( dp );
    roughnessFactor = mix( roughnessFactor, mix( 0.04, 0.4, dirtA ), wet );
    diffuseColor.rgb *= 1.0 - 0.1 * wet;
    normal = normalize( normal + ( vec3( n3, dN3( dp * 23.0 ), n2 ) - 0.5 ) * 0.22 * wet );
  }
}
`;
// glass: a film of dust (heavier low down), the wipers' fans clean on the windscreen; foam and water in the wash
const DIRT_GLASS = `
float gDust = 0.0;
if ( uDirt.x + uDirt.z + uDirt.w > 0.002 ) {
  vec3 dp = vDirtP;
  float n1 = dN3( dp * 3.1 ), n2 = dN3( dp * 9.0 + 2.0 ), n3 = dN3( dp * 16.0 + 1.3 );
  float lowW = 1.0 - smoothstep( 0.95, 1.45, dp.y );
  float d = uDirt.x * ( 0.5 + 0.38 * n1 + 0.22 * lowW ) - 0.1 + 0.14 * ( n2 - 0.5 );
  if ( vColor.b > 0.5 ) {
    float s = vColor.g * 1.6;
    float r1 = length( vec2( dp.x - 0.44, s ) ), r2 = length( vec2( dp.x + 0.38, s ) );
    float w = max( 1.0 - smoothstep( 0.6, 0.67, r1 ), 1.0 - smoothstep( 0.62, 0.69, r2 ) ) * smoothstep( 0.05, 0.12, s );
    d *= 1.0 - 0.92 * w;
  }
  gDust = clamp( d, 0.0, 0.72 ) * smoothstep( 0.0, 0.1, uDirt.x );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.34, 0.3, 0.245 ), gDust );
  if ( uDirt.z > 0.001 ) { float fo = dFoam( dp, n1, n3 ); diffuseColor.rgb = mix( diffuseColor.rgb, dFoamCol( dp, n1 ), fo ); gDust = max( gDust, fo ); }
  roughnessFactor = mix( roughnessFactor, 0.78, gDust );
  metalnessFactor = mix( metalnessFactor, 0.0, gDust );
  if ( uDirt.w > 0.001 ) normal = normalize( normal + ( vec3( n3, n1, n2 ) - 0.5 ) * 0.3 * dWet( dp ) );
}
`;
const _dirtRim = new THREE.Color();
const Dirt = {
  vars: new WeakMap(), baseOf: new WeakMap(), liveOf: new WeakMap(), t: 0, saveT: 0,
  uses(v) { return !!v && !v.t.air && !v.t.boat; },
  // ---------- the materials ----------
  // a dirty copy of a car material, its own levels in a uniform; every copy of a kind shares one shader program
  hookTo(m, base, kind) {
    m._dirtU = { value: new THREE.Vector4() };
    m._washU = { value: new THREE.Vector4(99, 99, 99, 0) };
    const ob = base.onBeforeCompile, ok = base.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) { ob.call(this, sh, r); Dirt.inject(sh, this, kind); };
    m.customProgramCacheKey = function () { return ok.call(base) + '|dirt-' + kind; };
    this.baseOf.set(m, base);
    return m;
  },
  inject(sh, m, kind) {
    sh.uniforms.uDirt = m._dirtU; sh.uniforms.uWashF = m._washU;
    const glass = kind === 'glass';
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDirtP; varying vec3 vDirtN;' + (glass ? '' : '\nattribute float aArch; varying float vArch;'))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvDirtN = objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDirtP = transformed;' + (glass ? '' : '\nvArch = aArch;'));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + DIRT_PARS + (glass ? '' : '\nvarying float vArch;'))
      .replace('#include <lights_physical_fragment>', (kind === 'glass' ? DIRT_GLASS : DIRT_PAINT) + '\n#include <lights_physical_fragment>');
    if (kind === 'glass') sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = max( diffuseColor.a, gDust * 0.85 );\n#include <opaque_fragment>');
    else sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', '#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1.0 - dirtA;\n#endif\n#include <lights_fragment_begin>');
  },
  // the shared copy for a level of grime (0..levels) and mud (0..mudLevels)
  variant(base, kind, qd, qm) {
    let L = this.vars.get(base);
    if (!L) this.vars.set(base, L = {});
    const key = qd * 16 + qm;
    let m = L[key];
    if (!m) {
      m = this.hookTo(base.clone(), base, kind);
      m._dirtU.value.set(qd / DIRT.levels, qm / DIRT.mudLevels, 0, 0);
      L[key] = m;
    }
    return m;
  },
  // a car in the wash: copies of its own, all reading one set of values (the wash sets them every frame)
  live(v) {
    const L = v.washLive = { uD: new THREE.Vector4(v.dirt || 0, v.mud || 0, 0, 0), uW: new THREE.Vector4(99, 99, 99, 0), wetT: 0, mats: new Map() };
    L.get = (base, kind) => {
      let m = L.mats.get(base);
      if (!m) {
        // (one live copy per material, kept for the next car through)
        m = this.liveOf.get(base);
        if (!m) { m = this.hookTo(base.clone(), base, kind); this.liveOf.set(base, m); }
        m._dirtU.value = L.uD; m._washU.value = L.uW;
        L.mats.set(base, m);
      }
      return m;
    };
    this.sync(v);
    return L;
  },
  unlive(v) { if (!v.washLive) return; v.washLive = null; this.sync(v); },
  // the right materials on a car for how dirty it is: its paint, trim and glass (and the wash's own while it's in one)
  sync(v) {
    if (v.dead || !this.uses(v) || !v.paintMesh) return;
    if (v.dirt === undefined) this.seed(v);
    const qd = Math.round(clamp(v.dirt || 0, 0, 1) * DIRT.levels), qm = Math.round(clamp(v.mud || 0, 0, 1) * DIRT.mudLevels), L = v.washLive;
    const want = (base, kind, qm2) => L ? L.get(base, kind) : (qd || qm2) ? this.variant(base, kind, qd, qm2) : base;
    // the paint
    const pm = v.paintMesh.material;
    if (pm && pm !== Mats.burnt) {
      const base = this.baseOf.get(pm) || pm;
      if (base.userData.carPaint) { const w = want(base, 'paint', qm); if (pm !== w) this.swap(v, base, w); }
    }
    // the trim and the glass (the glass only gets the dust, and only on the cars that carry the windscreen's shape)
    const tm = v.trimMesh.material, tb = this.baseOf.get(tm) || tm;
    if (tb === Mats.carTrim) { const w = want(tb, 'trim', qm); if (tm !== w) this.swap(v, tb, w); }
    if (v.model.ws) { const gm = v.glassMesh.material, gb = this.baseOf.get(gm) || gm; if (gb === Mats.carGlass) { const w = want(gb, 'glass', 0); if (gm !== w) this.swap(v, gb, w); } }
    // the rims: brake dust and mud (repainted when the level changes)
    const rq = qd * 16 + qm;
    if (v._rimQ !== rq) { v._rimQ = rq; v.rimSet = false; }
  },
  // every mesh on the car in this material (or any copy of it) gets the new one
  swap(v, base, w) {
    v.group.traverse(o => {
      if (!o.isMesh || !o.material || o.material === w || !(o.material === base || this.baseOf.get(o.material) === base)) return;
      o.material = w;
      // (parts built without the wheel arches' data, a body kit say: none of it)
      const g = o.geometry;
      if (w !== base && base !== Mats.carGlass && g && !g.attributes.aArch) g.setAttribute('aArch', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    });
  },
  rim(v, col) {
    const k = clamp(0.55 * (v.dirt || 0) + 0.75 * (v.mud || 0), 0, 0.85);
    if (k > 0.01) col.lerp(_dirtRim.setRGB(0.085, 0.07, 0.052), k);
    return col;
  },
  // ---------- how dirty ----------
  // the first look at a car: how it came (traffic's dirt in steps, so cars share their materials)
  seed(v) {
    if (v.dirt !== undefined) return;
    const T = v.t, st = T.style;
    let d = 0, m = 0;
    if (v.owned || v.display || v.fromDealer || v.showCar || v.testDrive || v.lifted) d = 0;
    else if (T.mil || T.tracked || T.camo) { d = rand(0.35, 0.75); m = rand(0.2, 0.7); }
    else if (T.police || v.policeUnit || T.ems) d = rand(0, 0.2);
    else if (T.taxi) d = rand(0.04, 0.3);
    else if (T.bus) d = rand(0.1, 0.45);
    else if (st === 'boxtruck' || v.type === 'garbage' || v.type === 'pickup' || v.type === 'van' || v.type === 'parcel' || v.type === 'courier') { d = rand(0.15, 0.75); if (Math.random() < 0.25) m = rand(0.05, 0.4); }
    else {
      // ordinary cars: cleaner in the rich blocks, dustier in the rough ones, now and then a really filthy one
      const w = typeof wealthAt === 'function' ? wealthAt(v.x, v.z) : 1, r = Math.random();
      d = r < 0.2 ? rand(0, 0.08) : r < 0.76 ? rand(0.08, 0.38) : r < 0.95 ? rand(0.35, 0.65) : rand(0.6, 0.95);
      d *= [1.2, 0.9, 0.55][w] || 0.9;
      if (Math.random() < 0.06) m = rand(0.1, 0.5);
      // (the exotics are kept clean)
      if (['hyper', 'super', 'wedge', 'teardrop'].includes(st)) { d *= 0.35; m = 0; }
    }
    // (a parked car's been sitting a while; not a police car or an ambulance, kept clean whatever)
    if (v.parked && !(T.police || v.policeUnit || T.ems)) d += rand(0, 0.12);
    // (an old banger's never seen a car wash)
    if (v.beater) d += rand(0.15, 0.35);
    v.dirt = Math.round(clamp(d, 0, 1) * 5) / 5; v.mud = Math.round(clamp(m, 0, 1) * 5) / 5;
  },
  hours() { return (Save.d.day || 0) * 24 + Time.hour; },
  waxed(v) { return (v.waxTill || 0) > this.hours(); },
  // what the car looks like, in words (the car wash's screen)
  words(v) {
    const d = v.dirt || 0, m = v.mud || 0;
    const a = d < 0.08 ? 'clean' : d < 0.3 ? 'a bit dusty' : d < 0.6 ? 'dirty' : 'filthy';
    return m > 0.25 ? `The ${v.t.name}'s ${a === 'clean' ? 'clean up top' : a}, with mud caked on the sills.` : `The ${v.t.name}'s ${a}.`;
  },
  clean(v, d = 0, m = 0) { v.dirt = d; v.mud = m; this.sync(v); },
  // a stored car's: in the save, and back
  store(v, c) { c.dirt = +(v.dirt || 0).toFixed(3); c.mud = +(v.mud || 0).toFixed(3); if (v.waxTill) c.waxTill = +v.waxTill.toFixed(2); },
  load(v, c) { if (c.dirt !== undefined) { v.dirt = c.dirt; v.mud = c.mud || 0; v.waxTill = c.waxTill || 0; } else if (v.dirt === undefined) { v.dirt = 0; v.mud = 0; } },
  // ---------- every frame ----------
  update(dt) {
    const v = Player.vehicle;
    if (v && Player.state === 'car' && this.uses(v) && !v.dead && !v.washLive && !Game.over) {
      this.seed(v);
      const dist = v.speed * dt, S = v.surf || SURF.road, wet = Weather.wet || 0, wax = this.waxed(v) ? 0.5 : 1;
      let dd = 0, dm = 0;
      if (v.inWater > 0.2) {
        // a ford or the sea: the mud washes off (the grime mostly stays)
        v.mud = Math.max(0, v.mud - dt * 0.3 * v.inWater); v.dirt = Math.max(Math.min(v.dirt, 0.1), v.dirt - dt * 0.04);
      } else if (S === SURF.grass) { dd = dist / (2.5 * 1000); dm = dist / (DIRT.grassKm * 1000) * (wet > 0.3 ? 2 : 1); }
      else if (S === SURF.dirt) { dd = dist / (1.4 * 1000); dm = dist / (DIRT.trackKm * 1000) * (wet > 0.3 ? 2 : 1); }
      else if (S === SURF.sand) { dd = dist / (DIRT.sandKm * 1000); dm = dist / (5 * 1000); }
      else { dd = dist / (DIRT.roadKm * 1000) * (1 + 1.6 * wet); dm = wet > 0.5 ? dist / (40 * 1000) : 0; }
      v.dirt = clamp(v.dirt + dd * wax, 0, 1); v.mud = clamp(v.mud + dm * wax, 0, 1);
      // out in a downpour: some of it rinses off (never the last of it, unless it's waxed)
      if (Weather.rain > 0.25 && !(World.indoor > 0.5)) {
        const fl = this.waxed(v) ? DIRT.waxFloor : DIRT.rainFloor, k = Weather.rain * (wax < 1 ? 2 : 1);
        if (v.dirt > fl) v.dirt = Math.max(fl, v.dirt - dt * 0.0025 * k);
        v.mud = Math.max(0, v.mud - dt * 0.0012 * k);
      }
      if ((v.dirt > 0.6 || v.mud > 0.45) && v.speed < 1) HUD.hint('dirty', 'Your car could do with a wash: there\'s a car wash at every gas station (the ⛽ on the map). Pull up to the pay station at its entrance and press T.');
      // your own cars keep it, like the fuel
      if (v.owned && (this.saveT -= dt) <= 0) { this.saveT = 3; const c = Save.d.home.cars.find(k => k.id === v.owned); if (c) this.store(v, c); }
    }
    // a car fresh out of the wash: the water runs off as it goes
    for (const o of this.wetCars || []) {
      const L = o.washLive;
      if (!L || o.removed || o.dead) { this.wetCars.delete(o); continue; }
      if (Wash.run && Wash.run.v === o) continue;
      L.wetT -= dt;
      L.uD.set(o.dirt || 0, o.mud || 0, 0, clamp(L.wetT / L.wetT0, 0, 1) * L.wet0); L.uW.set(99, 99, 99, 0);
      if (L.wetT <= 0) { this.wetCars.delete(o); this.unlive(o); }
    }
    // new cars this frame get theirs before they're drawn; every car now and then, the player's every frame
    for (const o of Vehicles.list) if (o.dirt === undefined && !o.dead) this.sync(o);
    if (v) this.sync(v);
    if ((this.t -= dt) <= 0) { this.t = 0.4; for (const o of Vehicles.list) this.sync(o); }
  },
  // out of the wash: wet for a while (dried, a lot less)
  dripping(v, sec, wet0) { const L = v.washLive; if (!L) return; L.wetT = L.wetT0 = sec; L.wet0 = wet0; (this.wetCars || (this.wetCars = new Set())).add(v); },
};
