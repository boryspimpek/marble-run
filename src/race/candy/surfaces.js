// Procedural surfaces of the sweets factory (GLSL, from the trk/face attributes of runVisual, see view/surfaces.js).
import { toon } from '../toon.js';

const vPars = 'attribute vec4 trk; attribute float face; varying vec4 vTrk; varying float vFace;';
const vMain = 'vTrk = trk; vFace = face;';
const fPars = 'varying vec4 vTrk; varying float vFace; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;';
const colors = (THREE, ...c) => Object.fromEntries(c.map((v, i) => [`uC${i + 1}`, { value: new THREE.Color(v) }]));
const SPRINKLE = /* glsl */ `
vec4 sprinkle( vec2 p, float size, float dense ) { // colour + coverage of scattered little bars
  vec2 g = p / size, gi = floor( g ), o = fract( g ) - 0.5;
  float h = hash2( gi ); float a = h * 31.0; o = mat2( cos( a ), sin( a ), - sin( a ), cos( a ) ) * o;
  float d = length( vec2( max( abs( o.x ) - 0.2, 0.0 ), o.y ) ) - 0.085;
  float k = fract( h * 57.0 ) * 5.0;
  vec3 c = k < 1.0 ? vec3( 1.0, 0.35, 0.5 ) : k < 2.0 ? vec3( 1.0, 0.82, 0.25 ) : k < 3.0 ? vec3( 0.3, 0.8, 0.65 ) : k < 4.0 ? vec3( 0.35, 0.65, 1.0 ) : vec3( 0.65, 0.45, 1.0 );
  return vec4( c, ( 1.0 - smoothstep( -0.03, 0.03, d ) ) * step( 1.0 - dense, fract( h * 17.0 ) ) );
}`;

/** channel of rock candy: pale floor, slanting stripes on the walls */
export const rideMaterial = (THREE, floor, stripe, rim) =>
  toon(THREE, {
    key: 'ride', gloss: 0.6, vPars, vMain, fPars, uniforms: colors(THREE, floor, stripe, rim),
    paint: /* glsl */ `
    {
      float s = vTrk.x, x = vTrk.y, y = vTrk.z;
      vec3 c;
      if ( vFace < 0.5 && y < 0.004 ) {
        c = uC1 * ( 1.0 - 0.05 * aa( 0.0, sin( s * 6.2831853 / 0.05 ) ) );
        float f = abs( fract( ( s + abs( x ) * 0.9 ) / 0.1 ) - 0.5 );
        c = mix( c, uC2, 0.45 * ( 1.0 - aa( 0.06, f ) ) * ( 1.0 - aa( vTrk.w * 0.28, abs( x ) ) ) ); // arrows
      } else if ( vFace > 1.5 && vFace < 2.5 ) c = uC3;
      else c = mix( vec3( 1.0, 0.97, 0.93 ), uC2, aa( 0.0, sin( ( s + y * 0.9 ) * 6.2831853 / 0.044 ) ) );
      diffuseColor.rgb = c;
    }`,
  });

/** the board: icing with sprinkles on a biscuit */
export const icingMaterial = (THREE, icing, biscuit) =>
  toon(THREE, {
    key: 'icing', gloss: 0.4, vPars, vMain, fPars, uniforms: colors(THREE, icing, biscuit, 0xffffff),
    paint: /* glsl */ `
    {
      float s = vTrk.x, x = vTrk.y, y = vTrk.z;
      vec3 c = uC2 * ( 1.0 - 0.1 * aa( 0.6, noise2( vec2( s, x + y * 2.0 ) * 150.0 ) ) );
      if ( vFace < 0.5 && y < 0.004 ) {
        c = uC1 * mix( 1.0, 0.95, aa( 0.5, noise2( vec2( s, x ) * 30.0 ) ) );
        vec2 g = vec2( s, x ) / 0.021, gi = floor( g ), o = fract( g ) - 0.5;
        float h = hash2( gi ); float a = h * 31.0; o = mat2( cos( a ), sin( a ), - sin( a ), cos( a ) ) * o;
        float d = length( vec2( max( abs( o.x ) - 0.16, 0.0 ), o.y ) ) - 0.07;
        float k = fract( h * 57.0 ) * 4.0;
        vec3 sp = k < 1.0 ? vec3( 1.0, 0.55, 0.65 ) : k < 2.0 ? vec3( 1.0, 0.85, 0.4 ) : k < 3.0 ? vec3( 0.5, 0.85, 0.75 ) : vec3( 0.55, 0.75, 1.0 );
        c = mix( c, sp, ( 1.0 - smoothstep( -0.03, 0.03, d ) ) * step( 0.5, fract( h * 17.0 ) ) );
      }
      diffuseColor.rgb = c;
    }`,
  });

/** the tongue: pink, darker along the middle, with little buds */
export const tongueMaterial = (THREE) =>
  toon(THREE, {
    key: 'tongue', gloss: 0.5, vPars, vMain, fPars, uniforms: colors(THREE, 0xff7f9f, 0xe8527d, 0xc93c68),
    paint: /* glsl */ `
    {
      float s = vTrk.x, x = vTrk.y, y = vTrk.z;
      vec3 c = uC2;
      if ( vFace < 0.5 ) {
        vec2 g = vec2( s, x ) / 0.013; g.x += 0.5 * mod( floor( g.y ), 2.0 );
        c = mix( uC1, vec3( 1.0, 0.62, 0.73 ), 0.8 * ( 1.0 - aa( 0.16, length( fract( g ) - 0.5 ) ) ) );
        c = mix( c, uC3, 0.75 * ( 1.0 - aa( 0.0022, abs( x ) ) ) );
      }
      diffuseColor.rgb = c;
    }`,
  });

/** table cloth: gingham on top, stripes hanging down */
export const clothMaterial = (THREE) =>
  toon(THREE, {
    key: 'cloth',
    vPars: 'varying vec3 vW; varying float vUp;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vUp = normal.y;',
    fPars: `varying vec3 vW; varying float vUp; ${SPRINKLE}`,
    paint: /* glsl */ `
    {
      vec3 white = vec3( 1.0, 0.96, 0.93 ), blue = vec3( 0.50, 0.83, 0.90 );
      vec2 f = abs( fract( vW.xz / 0.16 ) - 0.5 );
      float k = aa( 0.25, f.x ) * 0.5 + aa( 0.25, f.y ) * 0.5;
      vec3 c = mix( white, blue, k * 0.85 );
      if ( vUp > 0.5 ) { vec4 sp = sprinkle( vW.xz, 0.075, 0.07 ); c = mix( c, sp.rgb, sp.a ); }
      else c = mix( white, vec3( 1.0, 0.56, 0.70 ), aa( 0.0, sin( atan( vW.z - 1.28, vW.x - 0.35 ) * 48.0 ) ) );
      diffuseColor.rgb = c;
    }`,
  });

/** the spiral of a lollipop, in the plane x–y of the object */
export const swirlMaterial = (THREE, R, a, b) =>
  toon(THREE, {
    key: 'swirl', gloss: 0.9, uniforms: { ...colors(THREE, a, b, 0xffffff), uR: { value: R } },
    vPars: 'varying vec3 vO;', vMain: 'vO = position;',
    fPars: 'varying vec3 vO; uniform vec3 uC1; uniform vec3 uC2; uniform float uR;',
    paint: /* glsl */ `
    {
      float r = length( vO.xy ) / uR;
      float k = sin( atan( vO.y, vO.x ) * 5.0 + r * 8.5 );
      diffuseColor.rgb = mix( mix( uC1, vec3( 1.0, 0.97, 0.94 ), aa( 0.0, k ) ), uC2, aa( 0.93, r ) );
    }`,
  });

/** jelly with bubbles in it, lighter at the sides */
export const jellyMaterial = (THREE, color, half) =>
  toon(THREE, {
    key: 'jelly', gloss: 1, color,
    uniforms: { uHalf: { value: new THREE.Vector3(...half) } },
    vPars: 'varying vec3 vO;',
    vMain: 'vO = position;',
    fPars: 'varying vec3 vO; uniform vec3 uHalf;',
    paint: /* glsl */ `
    {
      vec3 q = abs( vO ) / uHalf;
      vec2 g = vO.xz * 24.0; float h = hash2( floor( g ) );
      float bub = 1.0 - aa( 0.1 + 0.16 * h, length( fract( g ) - 0.5 ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1.0 ), 0.22 * bub * step( 0.55, h ) + 0.2 * aa( 0.9, q.z ) );
    }`,
    glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.2;',
  });
