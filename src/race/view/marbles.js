// Cartoon glass marbles: one sphere each; the shader refracts the view ray into the ball and looks up a pattern on an
// inner sphere (front and, darker, through the glass the back one), so the pattern moves with parallax like a real
// glass marble. Every marble has its own pattern, which also makes the rolling easy to see.
import { toon } from '../toon.js';
import { BALL_R } from '../geometry.js';
import { MARBLES } from '../lineup.js';

const PATTERNS = /* glsl */ `
varying vec3 vO;
varying vec3 vCamO;
uniform float uKind;
uniform vec3 uCol;
uniform vec3 uInkCol;
const float PHI = 1.618034;
float star( vec2 p, float r ) { // five-pointed star (signed distance after I. Quilez), 1 inside
  const vec2 k1 = vec2( 0.809016994, - 0.587785252 ), k2 = vec2( - 0.809016994, - 0.587785252 );
  const float rf = 0.5;
  p.x = abs( p.x );
  p -= 2.0 * max( dot( k1, p ), 0.0 ) * k1;
  p -= 2.0 * max( dot( k2, p ), 0.0 ) * k2;
  p.x = abs( p.x );
  p.y -= r;
  vec2 ba = rf * vec2( - k1.y, k1.x ) - vec2( 0.0, 1.0 );
  float h = clamp( dot( p, ba ) / dot( ba, ba ), 0.0, r );
  float d = length( p - ba * h ) * sign( p.y * ba.x - p.x * ba.y );
  return 1.0 - aa( 0.0, d );
}
/** pattern on the inner sphere at direction d: colour + coverage */
vec4 pat( vec3 d ) {
  vec3 w = vec3( 1.0, 0.98, 0.93 );
  if ( uKind < 0.5 ) { // twisted ribbons
    float a = atan( d.z, d.x ) / 6.2831853 + d.y * 0.42;
    float b = abs( fract( a * 3.0 ) - 0.5 );
    return vec4( mix( w, uInkCol, band( 0.0, 0.07, b ) ), 1.0 - aa( 0.2, b ) );
  }
  if ( uKind < 1.5 ) { // stars on six sides
    vec3 q = abs( d );
    vec2 p = q.x > q.y && q.x > q.z ? d.zy / q.x : q.y > q.z ? d.xz / q.y : d.xy / q.z;
    return vec4( w, star( p, 0.72 ) );
  }
  if ( uKind < 2.5 ) { // bee stripes
    float b = abs( fract( d.y * 1.75 + 0.25 ) - 0.5 );
    return vec4( uInkCol, 1.0 - aa( 0.19, b ) );
  }
  if ( uKind < 3.5 ) { // cat's eye: two crossed blades
    float a = atan( d.z, d.x );
    float b = abs( sin( a ) ) - 0.42 * sqrt( max( 0.0, 1.0 - d.y * d.y ) );
    float e = 1.0 - aa( 0.0, b );
    float c = 1.0 - aa( -0.2, b );
    return vec4( mix( w, uInkCol, c ), e );
  }
  if ( uKind < 4.5 ) { // polka dots (icosahedron corners)
    vec3 q = abs( d ) / sqrt( 1.0 + PHI * PHI );
    float m = max( max( q.y + q.z * PHI, q.x + q.y * PHI ), q.z + q.x * PHI );
    return vec4( w, aa( 0.93, m ) );
  }
  // zigzag belt and caps
  float a = atan( d.z, d.x ) / 6.2831853 * 7.0;
  float z = d.y - ( abs( fract( a ) - 0.5 ) - 0.25 ) * 0.62;
  return vec4( mix( uInkCol, w, 1.0 - aa( 0.2, abs( z ) ) ), max( 1.0 - aa( 0.2, abs( z ) ), aa( 0.86, abs( d.y ) ) ) );
}
`;
const PAINT = /* glsl */ `
{
  vec3 n = normalize( vO );
  vec3 rd = refract( normalize( vO - vCamO ), n, 1.0 / 1.36 );
  const float R1 = 0.68;
  float b = dot( n, rd );
  float h = b * b - ( 1.0 - R1 * R1 );
  vec3 c = uCol;
  if ( h > 0.0 ) {
    h = sqrt( h );
    vec4 back = pat( normalize( n + rd * ( - b + h ) ) );
    vec4 front = pat( normalize( n + rd * ( - b - h ) ) );
    c = mix( c * 0.92, mix( uCol, back.rgb, 0.4 ) * 0.8, back.a );
    c = mix( c, front.rgb, front.a );
  } else c = uCol * 0.72;
  diffuseColor.rgb = c;
}
`;
const FINISH = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  vec3 L = directionalLights[ 0 ].direction;
  vec3 V = normalize( vViewPosition );
  outgoingLight = mix( outgoingLight, diffuseColor.rgb * 0.92, 0.42 + uGlow * 0.5 ); // glass is never as dark as plastic
  float cres = aa( 0.8, dot( normal, normalize( - L + V * 0.55 ) ) ); // light gathered on the far side
  outgoingLight += uCol * 0.45 * cres;
  // the window: a bent bar and a dot, always at the upper left like in a cartoon
  const vec2 dir = vec2( - 0.6282, 0.7781 ); // 129 deg
  float rho = length( normal.xy ), th = atan( dir.x * normal.y - dir.y * normal.x, dot( dir, normal.xy ) );
  float da = max( 0.0, abs( th ) - 0.34 ) * rho;
  float hl = 1.0 - aa( 0.085, length( vec2( da, rho - 0.62 ) ) );
  hl = max( hl, 1.0 - aa( 0.07, length( normal.xy - 0.62 * vec2( cos( 3.1 ), sin( 3.1 ) ) ) ) );
  outgoingLight = mix( outgoingLight, vec3( 1.3 ), hl * 0.96 );
}
#endif
`;

export function createMarbles(THREE) {
  const geo = new THREE.SphereGeometry(BALL_R, 64, 40);
  const uGlow = { value: 0 };
  const meshes = MARBLES.map((m, i) => {
    const c = new THREE.Color(m.color);
    const mat = toon(THREE, {
      key: 'marble',
      uniforms: { uKind: { value: i }, uCol: { value: c }, uInkCol: { value: c.clone().multiplyScalar(0.18).lerp(new THREE.Color(0x1c1430), 0.35) }, uGlow },
      vPars: 'varying vec3 vO; varying vec3 vCamO;',
      vMain: `vO = position / ${BALL_R.toFixed(5)}; vCamO = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz / ${BALL_R.toFixed(5)};`,
      fPars: `uniform float uGlow;\n${PATTERNS}`,
      paint: PAINT,
      finish: FINISH,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.marble = i;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });
  return { meshes, uGlow };
}
