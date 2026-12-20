// Procedural toy surfaces of the channels (GLSL, from the trk/face attributes of runVisual): asphalt road with lane
// lines and red-white kerbs, wooden planks, and the plastic of the vortex funnel.
import { toon, PAL, U, GLSL_PARS } from '../toon.js';

const vPars = 'attribute vec4 trk; attribute float face; varying vec4 vTrk; varying float vFace;';
const vMain = 'vTrk = trk; vFace = face;';
const fPars = 'varying vec4 vTrk; varying float vFace; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;';

const ROAD = /* glsl */ `
{
  float s = vTrk.x, x = vTrk.y, y = vTrk.z, hw = vTrk.w * 0.5;
  vec3 c = uC3;
  if ( vFace < 0.5 || ( vFace > 1.5 && vFace < 2.5 ) ) {
    vec3 kerb = mix( uC2, vec3( 0.98, 0.95, 0.9 ), aa( 0.0, sin( s * 6.2831853 / 0.06 ) ) );
    vec3 road = uC1;
    road *= 0.95 + 0.1 * step( 0.55, noise2( vec2( s, x ) * 420.0 ) );       // toy-like speckle
    road *= 0.94 + 0.08 * aa( 0.5, noise2( vec2( s * 14.0, x * 30.0 + 7.0 ) ) ); // big soft patches
    vec3 white = vec3( 0.98, 0.96, 0.9 );
    float e = hw - 0.0135;
    road = mix( road, white, 1.0 - aa( 0.0011, abs( abs( x ) - e ) ) );      // edge lines
    float dash = 1.0 - aa( 0.25, abs( fract( s / 0.07 ) - 0.5 ) ); // |…| keeps it continuous where fract wraps
    if ( hw > 0.06 ) road = mix( road, white, dash * ( 1.0 - aa( 0.0013, abs( abs( x ) - hw * 0.33 ) ) ) );
    else road = mix( road, vec3( 1.0, 0.78, 0.22 ), dash * ( 1.0 - aa( 0.0015, abs( x ) ) ) );
    c = mix( road, kerb, vFace > 1.5 ? 1.0 : aa( 0.0035, y ) );
  }
  diffuseColor.rgb = c;
}
`;
const PLANKS = /* glsl */ `
{
  float s = vTrk.x, x = vTrk.y, y = vTrk.z, hw = vTrk.w * 0.5;
  float pitch = 0.02;
  float i = floor( s / pitch );
  float f = fract( s / pitch ) * pitch;
  vec3 c;
  if ( vFace < 0.5 && y < 0.004 ) {
    c = mix( uC1, uC2, 0.75 * hash1( i ) );
    float g = noise2( vec2( x * 60.0 + i * 13.0, f * 900.0 ) );
    c *= 1.0 - 0.13 * aa( 0.62, g );                                                     // grain
    c *= 1.0 - 0.62 * ( 1.0 - aa( 0.0007, min( f, pitch - f ) ) );                         // gaps
    float nail = length( vec2( f - pitch * 0.5, abs( x ) - hw + 0.016 ) );
    c = mix( c, uC3, 1.0 - aa( 0.0013, nail ) );
  } else {
    float g = noise2( vec2( s * 45.0, y * 700.0 + step( 0.0, x ) * 9.0 ) );
    c = uC2 * ( 1.0 - 0.14 * aa( 0.6, g ) );
  }
  diffuseColor.rgb = c;
}
`;
const MEADOW = /* glsl */ `
{
  float s = vTrk.x, x = vTrk.y, y = vTrk.z, hw = vTrk.w * 0.5;
  vec3 c;
  if ( vFace < 0.5 && y < 0.004 ) {
    c = mix( uC1, uC2, 0.8 * aa( 0.5, noise2( vec2( s, x ) * 26.0 ) ) );                  // patches of felt
    vec2 g = vec2( s, x ) * 60.0; vec2 gi = floor( g ); vec2 gf = fract( g ) - 0.5;        // little flowers
    float h = hash2( gi );
    if ( h > 0.86 ) {
      float a = atan( gf.y, gf.x ), r = length( gf );
      float petal = 0.26 + 0.07 * cos( a * 5.0 );
      vec3 pc = h > 0.95 ? vec3( 1.0, 0.55, 0.75 ) : h > 0.9 ? vec3( 1.0, 0.98, 0.94 ) : vec3( 1.0, 0.82, 0.25 );
      c = mix( c, pc, 1.0 - smoothstep( petal - 0.05, petal + 0.05, r ) );
      c = mix( c, vec3( 1.0, 0.62, 0.12 ), 1.0 - smoothstep( 0.07, 0.13, r ) );
    }
  } else if ( vFace < 2.5 && vFace != 1.0 ) {
    c = mix( uC2 * 0.72, uC1 * 0.9, aa( 0.5, noise2( vec2( s * 110.0, y * 90.0 + step( 0.0, x ) * 30.0 ) ) ) ); // hedge
  } else c = uC3 * ( 1.0 - 0.14 * aa( 0.6, noise2( vec2( s * 40.0, y * 600.0 ) ) ) );
  diffuseColor.rgb = c;
}
`;
const LOG = /* glsl */ `
{
  float s = vTrk.x, x = vTrk.y, y = vTrk.z;
  vec3 c;
  if ( vFace < 0.5 ) {
    float g = noise2( vec2( s * 16.0, ( x + y * sign( x ) ) * 260.0 ) );
    c = mix( uC1, uC2, 0.55 * aa( 0.55, g ) );
  } else if ( vFace < 1.5 ) {
    float g = noise2( vec2( s * 55.0, ( x - y * sign( x ) ) * 330.0 ) );
    c = uC3 * ( 1.0 - 0.32 * aa( 0.5, g ) );
    c = mix( c, vec3( 0.36, 0.62, 0.30 ), aa( 0.66, noise2( vec2( s * 22.0, y * 60.0 ) ) ) );                  // moss
  } else c = uC1 * 1.05;
  diffuseColor.rgb = c;
}
`;
const colors = (THREE, a, b, c) => ({ uC1: { value: new THREE.Color(a) }, uC2: { value: new THREE.Color(b) }, uC3: { value: new THREE.Color(c) } });

export const roadMaterial = (THREE) => toon(THREE, { key: 'road', vPars, vMain, fPars, paint: ROAD, uniforms: colors(THREE, PAL.asphalt, PAL.red, PAL.yellow) });
export const plankMaterial = (THREE) => toon(THREE, { key: 'planks', vPars, vMain, fPars, paint: PLANKS, uniforms: colors(THREE, 0xefbd7c, PAL.woodDark, 0x6b4630) });

export const meadowMaterial = (THREE) => toon(THREE, { key: 'meadow', vPars, vMain, fPars, paint: MEADOW, uniforms: colors(THREE, 0x86cf5c, 0x62b54f, PAL.woodDark) });
export const logMaterial = (THREE, a = 0xf0c88c, b = 0xd39a5c, c = 0x8a5a38) => toon(THREE, { key: 'log', vPars, vMain, fPars, paint: LOG, uniforms: colors(THREE, a, b, c) });

/** felt terraces: flat green on top with soft patches and stitches along the rim, layers of earth on the sides */
export const feltMaterial = (THREE, [x0, x1, z0, z1], top, color = 0x7cc65a) =>
  toon(THREE, {
    key: 'feltground',
    uniforms: { uMat: { value: new THREE.Vector4(x0, x1, z0, z1) }, uTop: { value: top }, uC1: { value: new THREE.Color(color) } },
    vPars: 'varying vec3 vW;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
    fPars: 'varying vec3 vW; uniform vec4 uMat; uniform float uTop; uniform vec3 uC1;',
    paint: /* glsl */ `
    {
      vec2 p = vW.xz;
      vec3 c = uC1 * mix( vec3( 1.0 ), vec3( 0.86, 0.93, 0.84 ), aa( 0.52, noise2( p * 9.0 ) ) );
      c *= 1.0 + 0.05 * aa( 0.6, noise2( p * 160.0 ) );
      float d = min( min( p.x - uMat.x, uMat.y - p.x ), min( p.y - uMat.z, uMat.w - p.y ) );
      float along = min( p.x - uMat.x, uMat.y - p.x ) < min( p.y - uMat.z, uMat.w - p.y ) ? p.y : p.x;
      float st = ( 1.0 - aa( 0.0016, abs( d - 0.022 ) ) ) * ( 1.0 - aa( 0.3, abs( fract( along / 0.02 ) - 0.5 ) ) );
      c = mix( c, vec3( 0.97, 0.95, 0.80 ), st );
      float h = uTop - vW.y;
      if ( h > 0.012 ) {
        float l = h / 0.055 + 0.35 * noise2( vec2( ( p.x + p.y ) * 7.0, 1.0 ) );
        float k = mod( floor( l ), 3.0 );
        c = k < 0.5 ? vec3( 0.60, 0.36, 0.20 ) : k < 1.5 ? vec3( 0.74, 0.47, 0.27 ) : vec3( 0.50, 0.29, 0.17 );
        c *= 1.0 - 0.1 * aa( 0.6, noise2( vec2( ( p.x - p.y ) * 60.0, vW.y * 90.0 ) ) );
      }
      diffuseColor.rgb = c;
    }`,
  });

/** toy water: bands of two blues running along the flow direction */
export const waterMaterial = (THREE) =>
  toon(THREE, {
    key: 'water',
    vPars: 'varying vec3 vW;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
    fPars: 'varying vec3 vW;',
    paint: /* glsl */ `
    {
      vec2 p = vW.xz;
      float w = noise2( vec2( p.x * 16.0 + sin( p.y * 22.0 + uTime ) * 0.25, p.y * 5.0 + uTime * 0.9 ) );
      vec3 c = mix( vec3( 0.20, 0.58, 0.92 ), vec3( 0.36, 0.74, 0.98 ), aa( 0.5, w ) );
      c = mix( c, vec3( 0.93, 0.99, 1.0 ), aa( 0.8, w ) );
      diffuseColor.rgb = c;
    }`,
  });

const NEON = /* glsl */ `
{
  float s = vTrk.x, x = vTrk.y, y = vTrk.z, hw = vTrk.w * 0.5;
  vec3 hue = mix( vec3( 0.10, 0.85, 1.0 ), vec3( 1.0, 0.22, 0.85 ), 0.5 + 0.5 * sin( s * 2.3 ) );
  vec3 c = vec3( 0.085, 0.07, 0.20 );
  neon = vec3( 0.0 );
  if ( vFace < 0.5 ) {
    vec2 g = abs( fract( vec2( s, x + 0.0125 ) / 0.025 ) - 0.5 );
    c = mix( c, vec3( 0.17, 0.14, 0.38 ), max( aa( 0.46, g.x ), aa( 0.46, g.y ) ) * step( y, 0.004 ) );
    float e = 1.0 - aa( 0.0013, abs( abs( x ) - hw + 0.0085 ) );                                  // light strips
    neon += hue * e * 1.5 * step( y, 0.006 );
    float f = abs( fract( ( s + abs( x ) * 1.1 ) / 0.085 - uTime * 0.9 ) - 0.5 );                     // arrows running ahead
    float ar = ( 1.0 - aa( 0.07, f ) ) * ( 1.0 - aa( min( 0.017, hw * 0.4 ), abs( x ) ) );
    neon += mix( hue.zxy, vec3( 1.0 ), 0.25 ) * ar * 0.75;
    c = mix( c, hue * 0.35, aa( 0.006, y ) * 0.7 );
  } else if ( vFace > 1.5 && vFace < 2.5 ) neon += hue * 1.7;                                      // rims
  else c = mix( c, vec3( 0.16, 0.13, 0.36 ), aa( 0.0, sin( s * 6.2831853 / 0.05 ) ) );
  diffuseColor.rgb = c;
}
`;
export const neonMaterial = (THREE) => toon(THREE, { key: 'neon', vPars, vMain, fPars: `${fPars}\nvec3 neon;`, paint: NEON, glow: 'totalEmissiveRadiance += neon;', uniforms: colors(THREE, 0, 0, 0) });

/** five-pointed star (after I. Quilez): < 0 inside */
const STAR = /* glsl */ `
float starD( vec2 p, float r ) {
  const vec2 k1 = vec2( 0.809016994, - 0.587785252 ), k2 = vec2( - 0.809016994, - 0.587785252 );
  p.x = abs( p.x ); p -= 2.0 * max( dot( k1, p ), 0.0 ) * k1; p -= 2.0 * max( dot( k2, p ), 0.0 ) * k2;
  p.x = abs( p.x ); p.y -= r;
  vec2 ba = 0.5 * vec2( - k1.y, k1.x ) - vec2( 0.0, 1.0 );
  float h = clamp( dot( p, ba ) / dot( ba, ba ), 0.0, r );
  return length( p - ba * h ) * sign( p.y * ba.x - p.x * ba.y );
}`;
/** the night sky under the desk. Depends only on the direction of view, so walls of any size look like the same deep sky */
export function skyMaterial(THREE, side) {
  return new THREE.ShaderMaterial({
    side,
    uniforms: U,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      varying vec3 vW;
      ${GLSL_PARS.replace('uniform float uGloss;', '')}
      ${STAR}
      float n3( vec3 p ) { return 0.5 * noise2( p.xy + p.z * 1.7 ) + 0.3 * noise2( p.yz * 2.1 + 5.0 ) + 0.2 * noise2( p.zx * 4.3 + 9.0 ); }
      void main() {
        vec3 d = normalize( vW - cameraPosition );
        float n = n3( d * 2.6 + 3.0 ), m = n3( d * 3.4 + 11.0 );
        vec3 c = mix( vec3( 0.016, 0.014, 0.060 ), vec3( 0.030, 0.022, 0.105 ), aa( 0.46, n ) );             // flat nebula clouds
        c = mix( c, vec3( 0.075, 0.030, 0.17 ), aa( 0.58, n ) );
        c = mix( c, vec3( 0.020, 0.075, 0.15 ), aa( 0.62, m ) );
        vec3 q = abs( d );
        vec2 p = q.x > q.y && q.x > q.z ? d.zy / q.x : q.y > q.z ? d.xz / q.y : d.xy / q.z;
        float face = q.x > q.y && q.x > q.z ? sign( d.x ) : q.y > q.z ? 2.0 + sign( d.y ) : 5.0 + sign( d.z );
        for ( int i = 0; i < 2; i ++ ) {                                                                  // small round stars
          vec2 g = p * ( i == 0 ? 17.0 : 34.0 ) + face * 7.3; vec2 gi = floor( g ); float h = hash2( gi + float( i ) * 31.0 );
          vec2 o = fract( g ) - 0.5 - 0.3 * ( vec2( hash2( gi + 3.1 ), hash2( gi + 8.7 ) ) - 0.5 );
          float tw = 0.75 + 0.25 * sin( uTime * ( 1.0 + 3.0 * h ) + h * 40.0 );
          c += vec3( 0.75, 0.82, 1.0 ) * tw * step( 0.72, h ) * ( 1.0 - smoothstep( 0.03 + 0.05 * hash2( gi + 1.7 ), 0.05 + 0.06 * hash2( gi + 1.7 ), length( o ) ) );
        }
        vec2 g = p * 5.2 + face * 3.1; vec2 gi = floor( g ); float h = hash2( gi + 0.5 );                    // glow-in-the-dark star stickers
        vec2 o = fract( g ) - 0.5; float a = h * 20.0; o = mat2( cos( a ), sin( a ), - sin( a ), cos( a ) ) * o;
        float s = starD( o, 0.13 + 0.12 * hash2( gi + 4.4 ) );
        if ( h > 0.6 ) c = mix( c, vec3( 0.62, 1.0, 0.42 ) * ( 0.62 + 0.12 * sin( uTime * 1.3 + h * 30.0 ) ), 1.0 - smoothstep( -0.006, 0.006, s ) );
        gl_FragColor = vec4( c, 1.0 );
      }`,
  });
}
/** the blanket from outside: dark blue cloth with printed stars and moons */
export const blanketMaterial = (THREE) =>
  toon(THREE, {
    key: 'blanket',
    vPars: 'varying vec3 vW;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
    fPars: `varying vec3 vW; ${STAR}`,
    paint: /* glsl */ `
    {
      vec2 p = vec2( vW.x + vW.z, vW.y );
      vec3 c = vec3( 0.15, 0.17, 0.46 );
      vec2 g = p / 0.13; g.x += 0.5 * mod( floor( g.y ), 2.0 ); vec2 gi = floor( g ); vec2 o = fract( g ) - 0.5;
      float h = hash2( gi ); float a = ( h - 0.5 ) * 1.6; o = mat2( cos( a ), sin( a ), - sin( a ), cos( a ) ) * o;
      float moon = max( length( o ) - 0.27, 0.23 - length( o - vec2( 0.12, 0.05 ) ) );
      float d = h > 0.8 ? moon : starD( o, 0.17 + 0.14 * h );
      c = mix( c, h > 0.8 ? vec3( 0.95, 0.93, 0.85 ) : vec3( 1.0, 0.82, 0.30 ), 1.0 - aa( 0.0, d ) );
      diffuseColor.rgb = c;
    }`,
  });

/** a toy planet: kind 0 striped giant, 1 craters, 2 land and sea, 3 swirls */
export const planetMaterial = (THREE, kind, a, b, c, glow = 0.22) =>
  toon(THREE, {
    key: 'planet',
    gloss: 0.6,
    uniforms: { ...colors(THREE, a, b, c), uKind: { value: kind }, uSelf: { value: glow } },
    vPars: 'varying vec3 vO;',
    vMain: 'vO = normalize( position );',
    fPars: 'varying vec3 vO; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; uniform float uKind; uniform float uSelf;',
    paint: /* glsl */ `
    {
      vec3 d = normalize( vO ), c = uC1;
      if ( uKind < 0.5 ) {
        float y = d.y * 5.0 + 0.25 * sin( atan( d.z, d.x ) * 5.0 ) * noise2( d.xz * 4.0 );
        c = mix( uC1, uC2, aa( 0.1, sin( y * 2.6 ) ) );
        c = mix( c, uC3, aa( 0.75, sin( y * 4.1 + 1.0 ) ) );
      } else if ( uKind < 1.5 ) {
        vec3 q = abs( d ); vec2 p = q.x > q.y && q.x > q.z ? d.zy / q.x : q.y > q.z ? d.xz / q.y : d.xy / q.z;
        vec2 g = p * 2.6; vec2 gi = floor( g ); float h = hash2( gi + 2.0 );
        float l = length( fract( g ) - 0.5 );
        c = mix( mix( uC2, uC3, aa( 0.16 + 0.12 * h, l ) ), uC1, aa( 0.22 + 0.16 * h, l ) );
      } else if ( uKind < 2.5 ) c = mix( uC1, mix( uC2, uC3, aa( 0.64, noise2( d.yz * 5.0 + 3.0 ) ) ), aa( 0.52, 0.6 * noise2( d.xy * 2.6 + d.z ) + 0.4 * noise2( d.zx * 4.0 + 7.0 ) ) );
      else c = mix( uC1, uC2, aa( 0.0, sin( d.y * 7.0 + 2.2 * noise2( d.xz * 2.5 ) + atan( d.z, d.x ) * 2.0 ) ) );
      diffuseColor.rgb = c;
    }`,
    glow: 'totalEmissiveRadiance += diffuseColor.rgb * uSelf;',
  });

/** the black hole: spiral arms that turn towards the drain, brighter near the middle */
export function vortexMaterial(THREE, F) {
  return toon(THREE, {
    key: 'vortex',
    side: THREE.DoubleSide,
    uniforms: { uF: { value: new THREE.Vector4(F.center[0], F.center[2], F.R, F.rh) } },
    vPars: 'varying vec3 vW;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
    fPars: 'varying vec3 vW; uniform vec4 uF; vec3 vx;',
    paint: /* glsl */ `
    {
      vec2 p = vW.xz - uF.xy;
      float r = length( p ), u = clamp( ( r - uF.w ) / ( uF.z - uF.w ), 0.0, 1.0 );
      float a = atan( p.y, p.x );
      float sp = a * 3.0 / 6.2831853 + log( r * 60.0 ) * 1.15 - uTime * 0.35;
      float arm = abs( fract( sp ) - 0.5 );
      vec3 deep = vec3( 0.10, 0.06, 0.27 ), mid = vec3( 0.30, 0.16, 0.62 ), hot = vec3( 1.0, 0.45, 0.75 ), core = vec3( 1.0, 0.86, 0.5 );
      vec3 c = mix( deep, mid, aa( 0.25 + 0.15 * u, arm ) );
      c = mix( c, mix( core, hot, aa( 0.22, u ) ), aa( 0.36 + 0.1 * u, arm ) * ( 1.0 - aa( 0.8, u ) ) );
      c = mix( c, vec3( 0.03, 0.02, 0.08 ), 1.0 - aa( uF.w * 1.25, r ) );
      vec2 g = p * 85.0; vec2 gi = floor( g );                                              // stars
      float st = step( 0.93, hash2( gi ) ) * ( 1.0 - smoothstep( 0.13, 0.17, length( fract( g ) - 0.5 ) ) );
      c = mix( c, vec3( 1.0, 0.97, 0.85 ), st * aa( 0.3, u ) );
      vx = c * ( 0.25 + 0.95 * ( 1.0 - u ) * ( 1.0 - u ) ) * aa( uF.w * 1.25, r );
      diffuseColor.rgb = c;
    }`,
    glow: 'totalEmissiveRadiance += vx;',
  });
}

/** floor of the room: light boards, seen from far above */
export const floorMaterial = (THREE, scale = 1) =>
  toon(THREE, {
    key: 'floor',
    vPars: 'varying vec3 vW;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
    fPars: 'varying vec3 vW;',
    paint: /* glsl */ `
    {
      vec2 p = vW.xz * ${scale.toFixed(3)};
      float row = floor( p.y / 0.16 );
      float x = p.x / 1.1 + hash1( row ) * 7.0;
      float id = hash2( vec2( floor( x ), row ) );
      vec3 c = mix( vec3( 0.80, 0.50, 0.27 ), vec3( 0.90, 0.62, 0.36 ), id );
      float g = noise2( vec2( p.x * 5.0 + id * 40.0, p.y * 70.0 ) );
      c *= 1.0 - 0.07 * aa( 0.6, g );
      float e = min( min( fract( p.y / 0.16 ), 1.0 - fract( p.y / 0.16 ) ) * 0.16, min( fract( x ), 1.0 - fract( x ) ) * 1.1 );
      c *= 1.0 - 0.35 * ( 1.0 - aa( 0.0022, e ) );
      diffuseColor.rgb = c;
    }`,
  });

/** top of the desk: wood with a green craft mat (grid) lying on it; mat = [x0, x1, z0, z1] */
export const deskMaterial = (THREE, mat) =>
  toon(THREE, {
    key: 'desk',
    uniforms: { uMat: { value: new THREE.Vector4(...mat) } },
    vPars: 'varying vec3 vW;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
    fPars: 'varying vec3 vW; uniform vec4 uMat;',
    paint: /* glsl */ `
    {
      vec2 p = vW.xz;
      float g = noise2( vec2( p.x * 6.0, p.y * 90.0 ) );
      vec3 c = vec3( 0.93, 0.70, 0.44 ) * ( 1.0 - 0.08 * aa( 0.58, g ) );
      vec2 m0 = vec2( uMat.x, uMat.z ), m1 = vec2( uMat.y, uMat.w );
      vec2 q = abs( p - ( m0 + m1 ) * 0.5 ) - ( m1 - m0 ) * 0.5 + 0.05;
      float d = length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - 0.05;       // rounded rectangle
      vec3 mat = vec3( 0.24, 0.66, 0.56 );
      vec2 f = abs( fract( p / 0.1 ) - 0.5 ), f5 = abs( fract( p / 0.5 ) - 0.5 );
      float thin = max( aa( 0.489, f.x ), aa( 0.489, f.y ) ), bold = max( aa( 0.4945, f5.x ), aa( 0.4945, f5.y ) );
      mat = mix( mat, vec3( 0.42, 0.80, 0.68 ), thin * 0.55 );
      mat = mix( mat, vec3( 0.80, 0.95, 0.82 ), bold * 0.8 );
      mat = mix( mat, vec3( 0.80, 0.95, 0.82 ), 1.0 - aa( 0.0022, abs( d + 0.03 ) ) );
      c = mix( mat, c, aa( 0.0, d ) );
      c = mix( c, vec3( 0.13, 0.42, 0.38 ), 1.0 - aa( 0.0025, abs( d ) ) );
      diffuseColor.rgb = c;
    }`,
  });
