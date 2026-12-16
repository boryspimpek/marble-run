// Procedural surfaces of the winter course (GLSL from the trk/face attributes of runVisual, like view/surfaces.js):
// sledge runs with packed snow between red-and-white wooden sides, the soft snowfield, ice, wrapping paper, the snowy
// table tops and the frozen pond. No textures.
import { toon } from '../../toon.js';

const vPars = 'attribute vec4 trk; attribute float face; varying vec4 vTrk; varying float vFace;';
const vMain = 'vTrk = trk; vFace = face;';
const fPars = 'varying vec4 vTrk; varying float vFace; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;';
const colors = (THREE, a, b, c) => ({ uC1: { value: new THREE.Color(a) }, uC2: { value: new THREE.Color(b) }, uC3: { value: new THREE.Color(c) } });

/** glints in the snow: tiny bright dots that come and go with the view (time) */
const SPARKLE = /* glsl */ `
float sparkle( vec2 p ) {
  vec2 g = p; vec2 gi = floor( g ); float h = hash2( gi );
  float tw = 0.5 + 0.5 * sin( uTime * ( 2.0 + 3.0 * h ) + h * 50.0 );
  return step( 0.93, h ) * tw * ( 1.0 - smoothstep( 0.08, 0.16, length( fract( g ) - 0.5 ) ) );
}`;

const U_SPARK = `\n${SPARKLE}`;

const SNOWRUN = /* glsl */ `
{
  float s = vTrk.x, x = vTrk.y, y = vTrk.z, hw = vTrk.w * 0.5;
  vec3 c;
  if ( vFace < 0.5 && y < 0.0045 ) {
    c = mix( uC1, vec3( 0.80, 0.87, 0.97 ), 0.55 * aa( 0.55, noise2( vec2( s * 30.0, x * 60.0 ) ) ) );       // packed snow, blue hollows
    float groove = abs( abs( x ) - hw * 0.45 );                                                             // two sledge grooves
    c = mix( c, vec3( 0.74, 0.83, 0.96 ), ( 1.0 - aa( 0.0028, groove ) ) * 0.7 );
    c = mix( c, vec3( 1.0 ), sparkle( vec2( s, x ) * 420.0 ) );
  } else if ( vFace < 0.5 || vFace > 2.5 ) {
    c = mix( uC2, vec3( 0.98, 0.95, 0.9 ), aa( 0.0, sin( s * 6.2831853 / 0.05 ) ) );                          // candy-striped boards
    c = mix( c, uC1, 1.0 - aa( 0.004, abs( y - 0.004 ) ) * aa( 0.0, y - 0.004 ) );                         // snow on the floor edge
  } else if ( vFace < 1.5 ) {
    c = uC3 * ( 1.0 - 0.12 * aa( 0.6, noise2( vec2( s * 45.0, y * 600.0 ) ) ) );                          // wood outside
  } else c = uC1;                                                                                          // snow on the rims
  diffuseColor.rgb = c;
}
`;
const SNOWFIELD = /* glsl */ `
{
  float s = vTrk.x, x = vTrk.y, y = vTrk.z, hw = vTrk.w * 0.5;
  vec3 c = uC1;
  if ( vFace < 0.5 && y < 0.004 ) {
    c = mix( uC1, vec3( 0.82, 0.88, 0.98 ), 0.6 * aa( 0.55, noise2( vec2( s, x ) * 22.0 ) ) );
    vec2 g = vec2( s, x ) / 0.03; vec2 gi = floor( g ); vec2 o = fract( g ) - 0.5;                         // footprints of little boots
    if ( hash2( gi ) > 0.78 ) c = mix( c, vec3( 0.76, 0.84, 0.97 ), 1.0 - aa( 0.12, length( o * vec2( 1.0, 1.8 ) ) ) );
    c = mix( c, vec3( 1.0 ), sparkle( vec2( s, x ) * 380.0 ) );
  } else if ( vFace < 2.5 && vFace != 1.0 ) {
    c = mix( vec3( 0.85, 0.9, 0.99 ), uC1, aa( 0.45, noise2( vec2( s * 90.0, y * 120.0 + step( 0.0, x ) * 30.0 ) ) ) ); // snow banks
  } else c = uC3 * ( 1.0 - 0.14 * aa( 0.6, noise2( vec2( s * 40.0, y * 600.0 ) ) ) );
  diffuseColor.rgb = c;
}
`;
const ICE = /* glsl */ `
{
  float s = vTrk.x, x = vTrk.y, y = vTrk.z, hw = vTrk.w * 0.5;
  vec3 c = uC1;
  float n = noise2( vec2( s * 18.0, x * 40.0 + y * 40.0 ) );
  c = mix( uC1, uC2, aa( 0.5, n ) );
  float crack = abs( noise2( vec2( s * 9.0 + 3.0, ( x + y ) * 22.0 ) ) - 0.5 );                             // white cracks
  c = mix( c, vec3( 0.93, 0.98, 1.0 ), 1.0 - aa( 0.018, crack ) );
  float streak = abs( fract( ( s * 2.0 + x * 0.6 ) * 7.0 ) - 0.5 );                                         // shine
  c = mix( c, vec3( 0.97, 1.0, 1.0 ), ( 1.0 - aa( 0.06, streak ) ) * 0.5 * step( 0.5, noise2( vec2( s * 3.0, 1.0 ) ) ) );
  if ( vFace > 0.5 && vFace < 1.5 ) c *= 0.88;
  if ( vFace > 1.5 && vFace < 2.5 ) c = vec3( 0.97, 0.99, 1.0 );                                            // snow on the rims
  diffuseColor.rgb = c;
}
`;
const GIFT = /* glsl */ `
{
  float s = vTrk.x, x = vTrk.y, y = vTrk.z;
  float u = s + 0.0, v = x + y * sign( x );
  vec3 c = uC1;
  vec2 g = vec2( u, v ) / 0.03; vec2 o = fract( g ) - 0.5;
  c = mix( c, uC3, 1.0 - aa( 0.18, length( o ) ) );                                                       // dots on the paper
  float rib = abs( fract( u / 0.14 ) - 0.5 ) * 0.14;
  c = mix( c, uC2, 1.0 - aa( 0.008, rib ) );                                                               // ribbons round the parcel
  c = mix( c, vec3( 1.0, 0.95, 0.6 ), 1.0 - aa( 0.0015, abs( rib - 0.008 ) ) );
  if ( vFace > 0.5 && vFace < 1.5 ) c *= 0.92;
  diffuseColor.rgb = c;
}
`;

export const snowRunMaterial = (THREE) => toon(THREE, { key: 'snowrun', vPars, vMain, fPars: fPars + U_SPARK, paint: SNOWRUN, uniforms: colors(THREE, 0xf7fbff, 0xe2403c, 0xc98a4d) });
export const snowfieldMaterial = (THREE) => toon(THREE, { key: 'snowfield', vPars, vMain, fPars: fPars + U_SPARK, paint: SNOWFIELD, uniforms: colors(THREE, 0xf8fbff, 0xdfe9fb, 0x8fb6e0) });
export const iceMaterial = (THREE) => toon(THREE, { key: 'ice', gloss: 1.2, vPars, vMain, fPars, paint: ICE, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.12;', uniforms: colors(THREE, 0x9fdcf5, 0x7cc3ec, 0xffffff) });
export const giftMaterial = (THREE) => toon(THREE, { key: 'gift', vPars, vMain, fPars, paint: GIFT, uniforms: colors(THREE, 0x2f9e58, 0xe8403a, 0x5cc27c) });

/** snowy table tops and terraces: white top with soft blue patches and glints, the sides are snow drifts with icicles */
export const snowGroundMaterial = (THREE, top) =>
  toon(THREE, {
    key: 'snowground',
    uniforms: { uTop: { value: top } },
    vPars: 'varying vec3 vW;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
    fPars: `varying vec3 vW; uniform float uTop; ${SPARKLE}`,
    paint: /* glsl */ `
    {
      vec2 p = vW.xz;
      vec3 c = mix( vec3( 0.97, 0.98, 1.0 ), vec3( 0.84, 0.89, 0.98 ), aa( 0.55, noise2( p * 7.0 ) ) );
      c = mix( c, vec3( 1.0 ), sparkle( p * 160.0 ) );
      float h = uTop - vW.y;
      if ( h > 0.004 ) {
        float a = vW.x + vW.z;
        float drip = 0.03 + 0.025 * noise2( vec2( a * 40.0, 2.0 ) );                                       // the snow hangs over the edge
        c = h < drip ? vec3( 0.97, 0.98, 1.0 ) : mix( vec3( 0.80, 0.86, 0.97 ), vec3( 0.88, 0.92, 0.99 ), aa( 0.5, noise2( vec2( a * 18.0, vW.y * 14.0 ) ) ) );
        c = mix( c, vec3( 0.70, 0.79, 0.95 ), ( 1.0 - aa( 0.0016, abs( h - drip ) ) ) * 0.6 );
      }
      diffuseColor.rgb = c;
    }`,
  });

/** the frozen pond (the funnel): rings of skate marks that turn towards the hole, darker deep down */
export function pondMaterial(THREE, F) {
  return toon(THREE, {
    key: 'pond',
    gloss: 1.2,
    side: THREE.DoubleSide,
    uniforms: { uF: { value: new THREE.Vector4(F.center[0], F.center[2], F.R, F.rh) } },
    vPars: 'varying vec3 vW;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
    fPars: 'varying vec3 vW; uniform vec4 uF;',
    paint: /* glsl */ `
    {
      vec2 p = vW.xz - uF.xy;
      float r = length( p ), u = clamp( ( r - uF.w ) / ( uF.z - uF.w ), 0.0, 1.0 );
      float a = atan( p.y, p.x );
      vec3 c = mix( vec3( 0.36, 0.62, 0.90 ), vec3( 0.70, 0.89, 0.99 ), aa( 0.25, u ) );
      float sp = a * 2.0 / 6.2831853 + log( r * 60.0 ) * 0.9;
      c = mix( c, vec3( 0.93, 0.98, 1.0 ), ( 1.0 - aa( 0.04, abs( fract( sp ) - 0.5 ) ) ) * 0.8 * aa( 0.15, u ) ); // skate marks
      float crack = abs( noise2( p * 40.0 ) - 0.5 );
      c = mix( c, vec3( 0.95, 0.99, 1.0 ), ( 1.0 - aa( 0.02, crack ) ) * 0.6 );
      c = mix( c, vec3( 0.10, 0.20, 0.42 ), 1.0 - aa( uF.w * 1.25, r ) );                                   // the hole
      if ( r > uF.z - 0.002 ) c = vec3( 0.97, 0.98, 1.0 );                                                    // snow on the rim wall
      diffuseColor.rgb = c;
    }`,
  });
}
