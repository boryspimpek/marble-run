// Procedural surfaces of the sandpit (GLSL; trk/face attributes: runVisual, see view/surfaces.js).
import { toon } from '../toon.js';

const vPars = 'attribute vec4 trk; attribute float face; varying vec4 vTrk; varying float vFace;';
const vMain = 'vTrk = trk; vFace = face;';
const fPars = 'varying vec4 vTrk; varying float vFace; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;';
const colors = (THREE, ...c) => Object.fromEntries(c.map((v, i) => [`uC${i + 1}`, { value: new THREE.Color(v) }]));
const wPars = 'varying vec3 vW;';
const wMain = 'vW = ( modelMatrix * vec4( position, 1.0 ) ).xyz;';

/** groove pressed into moist sand: darker than the sand around it, so the marbles show; grains, ripples on the walls */
export const grooveMaterial = (THREE) =>
  toon(THREE, {
    key: 'groove', vPars, vMain, fPars, uniforms: colors(THREE, 0xc08f5c, 0xd3a468, 0xf0cf8e),
    paint: /* glsl */ `
    {
      float s = vTrk.x, x = vTrk.y, y = vTrk.z;
      vec3 c;
      if ( vFace > 1.5 && vFace < 2.5 ) c = uC3;
      else {
        c = y < 0.004 && vFace < 0.5 ? uC1 : uC2;
        c *= mix( 1.0, 0.94, aa( 0.55, noise2( vec2( s * 26.0, ( x + y ) * 60.0 ) ) ) );
        if ( y > 0.005 ) c *= mix( 0.92, 1.0, aa( 0.25, abs( fract( y / 0.009 + 0.15 * sin( s * 60.0 ) ) - 0.5 ) ) );
        vec2 g = vec2( s, x + y ) / 0.008, o = fract( g ) - 0.5;
        float h = hash2( floor( g ) );
        c = mix( h > 0.95 ? c * 0.8 : c * 1.14, c, max( aa( 0.16, length( o ) ), step( h, 0.9 ) ) );
      }
      diffuseColor.rgb = c;
    }`,
  });

/** dry sand: soft patches, grains, a few marks of a rake */
export const sandMaterial = (THREE) =>
  toon(THREE, {
    key: 'sandground', vPars: wPars, vMain: wMain, fPars: wPars,
    paint: /* glsl */ `
    {
      vec3 c = mix( vec3( 0.97, 0.80, 0.50 ), vec3( 0.93, 0.73, 0.42 ), aa( 0.56, noise2( vW.xz * 8.0 + vW.y * 5.0 ) ) );
      vec2 g = vW.xz / 0.016, o = fract( g ) - 0.5;
      float h = hash2( floor( g ) );
      c = mix( h > 0.94 ? c * 0.78 : c * 1.12, c, max( aa( 0.11, length( o ) ), step( h, 0.87 ) ) );
      diffuseColor.rgb = c;
    }`,
  });

/** lawn: two greens, mown in stripes */
export const lawnMaterial = (THREE) =>
  toon(THREE, {
    key: 'lawn', vPars: wPars, vMain: wMain, fPars: wPars,
    paint: /* glsl */ `
    {
      vec3 c = mix( vec3( 0.36, 0.72, 0.26 ), vec3( 0.43, 0.79, 0.31 ), aa( 0.0, sin( ( vW.x + vW.z * 0.35 ) * 6.2831853 / 1.1 ) ) );
      c *= mix( 1.0, 0.92, aa( 0.6, noise2( vW.xz * 14.0 ) ) );
      diffuseColor.rgb = c;
    }`,
  });
