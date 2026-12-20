// Procedural surfaces of the winter village (GLSL; trk/face attributes: runVisual, see view/surfaces.js).
import { toon } from '../toon.js';

const vPars = 'attribute vec4 trk; attribute float face; varying vec4 vTrk; varying float vFace;';
const vMain = 'vTrk = trk; vFace = face;';
const fPars = 'varying vec4 vTrk; varying float vFace; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;';
const colors = (THREE, ...c) => Object.fromEntries(c.map((v, i) => [`uC${i + 1}`, { value: new THREE.Color(v) }]));

/** channel: trodden snow between painted boards with snow on top */
export const laneMaterial = (THREE, floor = 0xdfeaff, board = 0xd8453f, cap = 0xffffff) =>
  toon(THREE, {
    key: 'snowlane', vPars, vMain, fPars, uniforms: colors(THREE, floor, board, cap),
    paint: /* glsl */ `
    {
      float s = vTrk.x, x = vTrk.y, y = vTrk.z;
      vec3 c;
      if ( vFace < 0.5 && y < 0.004 ) {
        c = uC1 * mix( 1.0, 0.94, aa( 0.55, noise2( vec2( s * 22.0, x * 60.0 ) ) ) );
        float f = abs( fract( ( s + abs( x ) * 0.8 ) / 0.12 ) - 0.5 );
        c = mix( c, vec3( 0.66, 0.78, 1.0 ), 0.55 * ( 1.0 - aa( 0.05, f ) ) * ( 1.0 - aa( vTrk.w * 0.26, abs( x ) ) ) );
      } else if ( vFace > 1.5 && vFace < 2.5 ) c = uC3;
      else c = mix( uC2, uC2 * 0.8, 1.0 - aa( 0.035, 0.5 - abs( fract( s / 0.05 ) - 0.5 ) ) );
      diffuseColor.rgb = c;
    }`,
  });

/** hill of the sledge: packed snow with two grooves from the runners */
export const hillMaterial = (THREE, gauge) =>
  toon(THREE, {
    key: 'hill', vPars, vMain, fPars, uniforms: { ...colors(THREE, 0xe6efff, 0x9db8ec, 0xffffff), uG: { value: gauge } }, 
    paint: /* glsl */ `
    {
      float x = abs( vTrk.y );
      vec3 c = uC1 * mix( 1.0, 0.95, aa( 0.55, noise2( vec2( vTrk.x * 12.0, vTrk.y * 70.0 ) ) ) );
      if ( vFace < 0.5 ) c = mix( uC2, c, aa( 0.0035, abs( x - 0.044 ) ) );
      diffuseColor.rgb = c;
    }`,
  });

/** ice: smooth, with scratches of skates, snow at the edges */
export const iceMaterial = (THREE) =>
  toon(THREE, {
    key: 'ice', gloss: 1, vPars, vMain, fPars, uniforms: colors(THREE, 0x8fdcf7, 0xd9f6ff, 0xffffff),
    paint: /* glsl */ `
    {
      float s = vTrk.x, x = vTrk.y, y = vTrk.z;
      vec3 c = uC3;
      if ( vFace < 0.5 && y < 0.004 ) {
        c = mix( uC1, uC1 * 1.1, aa( 0.5, noise2( vec2( s, x ) * 14.0 ) ) );
        for ( int i = 0; i < 5; i ++ ) { // circles of the skaters
          vec2 o = i == 0 ? vec2( 0.13, -0.08 ) : i == 1 ? vec2( 0.2, 0.085 ) : i == 2 ? vec2( 0.3, -0.03 ) : i == 3 ? vec2( 0.4, -0.115 ) : vec2( 0.42, 0.075 );
          float d = length( vec2( s, x ) - o );
          c = mix( uC2, c, aa( 0.0009, abs( d - 0.0262 ) ) );
          c = mix( uC2, c, aa( 0.0005, abs( d - 0.0225 ) ) );
        }
        float e = vTrk.w * 0.5 - abs( x ) - 0.012 - 0.008 * noise2( vec2( s * 50.0, sign( x ) * 3.0 ) );
        c = mix( uC3, c, aa( 0.0, e ) );
      }
      diffuseColor.rgb = c;
    }`,
  });

const wPars = 'varying vec3 vW;';
/** snow of the ground: soft blue patches, glitter */
export const groundMaterial = (THREE) =>
  toon(THREE, {
    key: 'snowground', vPars: wPars, vMain: 'vW = ( modelMatrix * vec4( position, 1.0 ) ).xyz;', fPars: wPars,
    paint: /* glsl */ `
    {
      vec3 c = mix( vec3( 0.93, 0.96, 1.0 ), vec3( 0.82, 0.88, 1.0 ), aa( 0.56, noise2( vW.xz * 9.0 + vW.y * 4.0 ) ) );
      vec2 g = vW.xz / 0.03, o = fract( g ) - 0.5;
      float h = hash2( floor( g ) );
      c = mix( vec3( 1.0 ), c, max( aa( 0.05, length( o ) ), step( h, 0.86 ) ) );
      diffuseColor.rgb = c;
    }`,
  });

/** the giant snowball: lumps and dirt make its rolling visible */
export const ballMaterial = (THREE) =>
  toon(THREE, {
    key: 'snowball', vPars: 'varying vec3 vO;', vMain: 'vO = normalize( position );', fPars: 'varying vec3 vO;',
    paint: /* glsl */ `
    {
      float n = noise2( vO.xy * 3.1 + vO.z * 2.3 );
      vec3 c = mix( vec3( 1.0 ), vec3( 0.66, 0.78, 1.0 ), aa( 0.52, n ) );
      diffuseColor.rgb = c;
    }`,
  });

/** wrapping paper: slanting stripes; o – local position */
export const paperMaterial = (THREE, a, b) =>
  toon(THREE, {
    key: 'paper', gloss: 0.5, vPars: 'varying vec3 vO;', vMain: 'vO = position;', fPars: 'varying vec3 vO; uniform vec3 uC1; uniform vec3 uC2;', uniforms: colors(THREE, a, b),
    paint: 'diffuseColor.rgb = mix( uC1, uC2, aa( 0.0, sin( ( vO.x + vO.y + vO.z ) * 6.2831853 / 0.05 ) ) );',
  });
