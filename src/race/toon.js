// The cartoon look: a MeshToonMaterial with our own three-step ramp (anti-aliased steps, shadows fall into the same
// dark tone), a crisp plastic highlight and GLSL hooks for procedural patterns (road, planks, marbles…) – no textures.
// Also the palette and ToyBuilder, which merges many small toy parts into one mesh (colour + part id per vertex;
// the part id gives every piece its own ink outline in post.js).
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PAL = {
  red: 0xf0423c, orange: 0xff8f2b, yellow: 0xffcf33, green: 0x4fbf5b, teal: 0x22b8b0, blue: 0x2f8df0, purple: 0x8f5be8, pink: 0xff7fb0,
  white: 0xfdf8ee, cream: 0xf6e3bd, grey: 0x9aa3b5, dark: 0x3d4257, asphalt: 0x565d74, wood: 0xe0a869, woodDark: 0xb87a45, leaf: 0x5fbf4f, leafDark: 0x3c9a52,
};
export const BRICKS = [PAL.red, PAL.blue, PAL.yellow, PAL.green, PAL.orange, PAL.teal, PAL.purple];

/** shared by all materials: time for animated patterns */
export const U = { uTime: { value: 0 } };

export const GLSL_PARS = /* glsl */ `
uniform float uTime;
uniform float uGloss;
float aa( float edge, float x ) { float w = fwidth( x ) * 0.75 + 1e-6; return smoothstep( edge - w, edge + w, x ); }
/** 1 inside [a,b] */
float band( float a, float b, float x ) { return aa( a, x ) * ( 1.0 - aa( b, x ) ); }
float hash1( float n ) { return fract( sin( n * 127.1 ) * 43758.5453 ); }
float hash2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float noise2( vec2 p ) {
  vec2 i = floor( p ), f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( hash2( i ), hash2( i + vec2( 1, 0 ) ), f.x ), mix( hash2( i + vec2( 0, 1 ) ), hash2( i + vec2( 1, 1 ) ), f.x ), f.y );
}
`;
const RAMP = /* glsl */ `
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection );
  float w = fwidth( d ) + 1e-5;
  return vec3( 0.66 * smoothstep( 0.03 - w, 0.03 + w, d ) + 0.34 * smoothstep( 0.5 - w, 0.5 + w, d ) );
}
`;

/**
 * toon material. color/vertexColors/side/emissive as usual; gloss – strength of the highlight; hooks (GLSL):
 *   vPars, vMain (after `transformed` is known) – vertex;  fPars – fragment declarations;
 *   paint – changes diffuseColor.rgb;  glow – changes totalEmissiveRadiance;  finish – changes outgoingLight
 */
export function toon(THREE, { gloss = 0, vPars = '', vMain = '', fPars = '', paint = '', glow = '', finish = '', uniforms = {}, key = '', ...params } = {}) {
  const mat = new THREE.MeshToonMaterial(params);
  mat.userData.uniforms = { uGloss: { value: gloss }, ...uniforms };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, mat.userData.uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${vPars}`).replace('#include <project_vertex>', `#include <project_vertex>\n${vMain}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_PARS}\n${fPars}`)
      .replace('#include <gradientmap_pars_fragment>', RAMP)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${paint}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${glow}`)
      .replace(
        '#include <opaque_fragment>',
        `#if NUM_DIR_LIGHTS > 0
          if ( uGloss > 0.0 ) {
            float hl = dot( normal, normalize( directionalLights[ 0 ].direction + normalize( vViewPosition ) ) );
            outgoingLight += uGloss * directionalLights[ 0 ].color * 0.3 * aa( 0.972, hl ) * smoothstep( 0.0, 0.01, length( fwidth( normal ) ) ); // not on flat faces
          }
        #endif
        { // yellow turns orange in the shade, not olive
          float lit = dot( reflectedLight.directDiffuse, vec3( 1.0 ) ) / ( dot( diffuseColor.rgb, vec3( 1.0 ) ) + 1e-4 );
          float yellow = clamp( min( diffuseColor.r, diffuseColor.g * 1.6 ) - diffuseColor.b * 1.5, 0.0, 1.0 );
          outgoingLight.rg *= mix( vec2( 1.0 ), vec2( 1.22, 0.8 ), yellow * ( 1.0 - smoothstep( 0.0, 0.5, lit ) ) );
        }
        ${finish}
        #include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => `toon|${key}|${paint.length}|${glow.length}|${finish.length}|${vMain.length}`;
  return mat;
}

// ---------------------------------------------------------------- toy parts
/** collects parts (geometry + matrix + colour) and merges them into one mesh */
export class ToyBuilder {
  constructor(THREE) {
    this.T = THREE;
    this.parts = [];
    this.o = new THREE.Object3D();
    this.col = new THREE.Color();
  }
  /** pos [x,y,z]; rot: Euler array, quaternion array (4) or Quaternion; scale: number or array */
  add(geo, color, pos = [0, 0, 0], rot = null, scale = 1) {
    const { o } = this;
    o.position.set(...pos);
    if (!rot) o.quaternion.identity();
    else if (rot.isQuaternion) o.quaternion.copy(rot);
    else if (rot.length === 4) o.quaternion.set(...rot);
    else o.rotation.set(...rot);
    if (typeof scale === 'number') o.scale.setScalar(scale);
    else o.scale.set(...scale);
    o.updateMatrix();
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(this.matrix ? this.T.Matrix4.prototype.multiplyMatrices.call(new this.T.Matrix4(), this.matrix, o.matrix) : o.matrix);
    const n = g.attributes.position.count;
    this.col.set(color);
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.set([this.col.r, this.col.g, this.col.b], i * 3);
    g.setAttribute('color', new this.T.BufferAttribute(c, 3));
    g.setAttribute('part', new this.T.BufferAttribute(new Float32Array(n).fill((this.parts.length % 997) + 1), 1));
    this.parts.push(g);
    return this;
  }
  /** everything added inside fn is placed by this transform (pos, quaternion/euler, scale) */
  at(pos, rot, scale, fn) {
    const prev = this.matrix;
    const o = new this.T.Object3D();
    o.position.set(...pos);
    if (rot) rot.isQuaternion ? o.quaternion.copy(rot) : rot.length === 4 ? o.quaternion.set(...rot) : o.rotation.set(...rot);
    o.scale.setScalar(scale ?? 1);
    o.updateMatrix();
    this.matrix = prev ? prev.clone().multiply(o.matrix) : o.matrix.clone();
    fn(this);
    this.matrix = prev;
    return this;
  }
  geometry() {
    return this.parts.length ? mergeGeometries(this.parts) : new this.T.BufferGeometry();
  }
  mesh(material, { shadow = true } = {}) {
    const m = new this.T.Mesh(this.geometry(), material);
    m.castShadow = m.receiveShadow = shadow;
    return m;
  }
}

/** rounded box [w,h,d]; cached by size */
const boxes = new Map();
export function rbox(w, h, d, r = Math.min(w, h, d) * 0.18) {
  const key = [w, h, d, r].map((v) => v.toFixed(5)).join();
  if (!boxes.has(key)) boxes.set(key, new RoundedBoxGeometry(w, h, d, 2, r));
  return boxes.get(key);
}
