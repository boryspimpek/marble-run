// The carpet with streets (GLSL, world coordinates): one wide ring road with lanes, zebra crossings, lawns and a pond.
import { toon } from '../toon.js';

/** ring road: centre and half size of its middle line, corner radius, half width [m] */
export const RING_ROAD = { c: [0.88, -0.46], h: [1.42, 1.185], r: 0.34, w: 0.2 };
/** size of the carpet: centre, half size */
export const CARPET = { c: [0.88, -0.46], h: [1.86, 1.62] };

/** signed distance to the middle line of the ring road (the same formula as in the shader) */
export const roadDistance = (x, z) => {
  const { c, h, r } = RING_ROAD;
  const qx = Math.abs(x - c[0]) - h[0] + r;
  const qz = Math.abs(z - c[1]) - h[1] + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
};

const f = (v) => v.toFixed(4);
export const carpetMaterial = (THREE) =>
  toon(THREE, {
    key: 'towncarpet', vPars: 'varying vec3 vW;', vMain: 'vW = ( modelMatrix * vec4( position, 1.0 ) ).xyz;',
    fPars: `varying vec3 vW;
      float roadD( vec2 p ) { vec2 q = abs( p - vec2( ${f(RING_ROAD.c[0])}, ${f(RING_ROAD.c[1])} ) ) - vec2( ${f(RING_ROAD.h[0])}, ${f(RING_ROAD.h[1])} ) + ${f(RING_ROAD.r)};
        return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - ${f(RING_ROAD.r)}; }`,
    paint: /* glsl */ `
    {
      vec2 p = vW.xz;
      vec3 c = mix( vec3( 0.24, 0.60, 0.20 ), vec3( 0.30, 0.67, 0.25 ), aa( 0.0, sin( p.x * 24.0 ) * sin( p.y * 24.0 ) ) );
      // a pond
      float pond = length( ( p - vec2( 0.42, -0.2 ) ) * vec2( 1.0, 1.45 ) ) + 0.025 * sin( atan( p.y + 0.2, p.x - 0.42 ) * 3.0 );
      c = mix( vec3( 0.96, 0.86, 0.56 ), c, aa( 0.235, pond ) );
      c = mix( mix( vec3( 0.14, 0.52, 0.88 ), vec3( 0.24, 0.64, 0.96 ), aa( 0.0, sin( pond * 130.0 ) ) ), c, aa( 0.215, pond ) );
      float d = abs( roadD( p ) ), w = ${f(RING_ROAD.w)};
      c = mix( vec3( 0.80, 0.76, 0.68 ), c, aa( w + 0.035, d ) ); // pavement
      vec3 road = vec3( 0.22, 0.24, 0.32 ) * ( 0.96 + 0.06 * aa( 0.5, noise2( p * 11.0 ) ) );
      float along = abs( p.y - ${f(RING_ROAD.c[1])} ) > ${f(RING_ROAD.h[1] - 0.1)} ? p.x : p.y;
      float dash = 1.0 - aa( 0.27, abs( fract( along / 0.12 ) - 0.5 ) );
      road = mix( road, vec3( 1.0, 0.97, 0.9 ), dash * ( 1.0 - aa( 0.006, d ) ) );
      road = mix( road, vec3( 1.0, 0.97, 0.9 ), 1.0 - aa( 0.004, abs( d - w + 0.02 ) ) );
      // zebra crossings on the long sides
      float zx = min( abs( p.x - 2.12 ), abs( p.x + 0.36 ) );
      float long1 = 1.0 - aa( 0.16, abs( abs( p.y - ${f(RING_ROAD.c[1])} ) - ${f(RING_ROAD.h[1])} ) );
      float z1 = ( 1.0 - aa( 0.05, min( abs( p.x - 1.98 ), abs( p.x + 0.24 ) ) ) ) * long1 * aa( 0.0, sin( p.y * 6.2831853 / 0.055 ) );
      road = mix( road, vec3( 1.0, 0.97, 0.9 ), z1 );
      c = mix( road, c, aa( w, d ) );
      c *= 0.97 + 0.05 * step( 0.5, noise2( p * 260.0 ) ); // pile
      // border
      vec2 e = vec2( ${f(CARPET.h[0])}, ${f(CARPET.h[1])} ) - abs( p - vec2( ${f(CARPET.c[0])}, ${f(CARPET.c[1])} ) );
      float m = min( e.x, e.y );
      c = mix( vec3( 0.85, 0.16, 0.14 ), c, aa( 0.05, m ) );
      c = mix( vec3( 0.98, 0.68, 0.12 ), c, aa( 0.018, m ) );
      diffuseColor.rgb = c;
    }`,
  });
