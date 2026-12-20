// The child's room round the course: papered walls with a window, bed, book shelf and a chest, big toys on the floor and
// a teddy bear on the bed. Far behind the marbles, so simple shapes; nothing here moves.
import { toon, ToyBuilder, PAL, rbox } from '../toon.js';
import { cyl, ball, book, teddy } from './toys.js';

export const ROOM = { x: [-4.4, 7.4], z: [-3.6, 6.2], h: 4 };

const wallMaterial = (THREE, night) =>
  toon(THREE, {
    key: 'wall',
    vPars: 'varying vec3 vW;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
    fPars: 'varying vec3 vW;',
    paint: /* glsl */ `
    {
      vec2 p = vec2( vW.x + vW.z, vW.y );
      vec3 c = mix( vec3( 0.56, 0.80, 0.88 ), vec3( 0.61, 0.84, 0.91 ), aa( 0.0, sin( p.x * 6.2831853 / 0.5 ) ) );  // stripes
      vec2 g = vec2( p.x / 0.9, p.y / 0.62 ); g.x += 0.5 * mod( floor( g.y ), 2.0 );
      vec2 gi = floor( g ); vec2 o = ( fract( g ) - 0.5 ) * vec2( 0.9, 0.62 ); float h = hash2( gi );
      o -= 0.06 * ( vec2( h, hash2( gi + 4.0 ) ) - 0.5 );
      float d = min( min( length( o ) - 0.075, length( o - vec2( 0.085, -0.022 ) ) - 0.05 ), length( o + vec2( 0.085, 0.024 ) ) - 0.047 );
      d = max( d, - o.y - 0.062 );
      c = mix( c, vec3( 0.97, 0.98, 0.98 ), 1.0 - aa( 0.0, d ) );                                                   // clouds
      if ( p.y < 0.92 ) {                                                                                           // white panelling
        float f = abs( fract( p.x / 0.2 ) - 0.5 );
        c = vec3( 0.96, 0.94, 0.90 ) * ( 1.0 - 0.14 * aa( 0.475, f ) );
        c = mix( c, vec3( 0.86, 0.83, 0.80 ), 1.0 - aa( 0.012, abs( p.y - 0.86 ) ) );
        c = mix( vec3( 0.99, 0.97, 0.93 ), c, aa( 0.12, p.y ) );
      }
      diffuseColor.rgb = c;
    }`,
    glow: night ? 'totalEmissiveRadiance += diffuseColor.rgb * vec3( 0.0, 0.005, 0.03 );' : 'totalEmissiveRadiance += diffuseColor.rgb * 0.22;',
  });

/** striped or patchwork cloth: colours by world position */
const quiltMaterial = (THREE) =>
  toon(THREE, {
    key: 'quilt',
    vPars: 'varying vec3 vW;',
    vMain: 'vW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
    fPars: 'varying vec3 vW;',
    paint: /* glsl */ `
    {
      vec2 g = vec2( vW.x, vW.z + vW.y ) / 0.3; vec2 gi = floor( g ); vec2 f = abs( fract( g ) - 0.5 );
      float h = hash2( gi );
      vec3 c = h < 0.2 ? vec3( 0.94, 0.45, 0.42 ) : h < 0.4 ? vec3( 1.0, 0.80, 0.35 ) : h < 0.6 ? vec3( 0.45, 0.72, 0.95 ) : h < 0.8 ? vec3( 0.55, 0.80, 0.52 ) : vec3( 0.97, 0.93, 0.85 );
      float dots = length( fract( g * 4.0 ) - 0.5 );
      if ( hash2( gi + 3.0 ) > 0.5 ) c = mix( c * 1.16, c, aa( 0.2, dots ) );
      c *= 1.0 - 0.28 * aa( 0.485, max( f.x, f.y ) );
      diffuseColor.rgb = c;
    }`,
  });

/** night: dark window with the moon in it */
export function buildRoomView(THREE, { plastic, matte, night = false }) {
  const group = new THREE.Group();
  const [X0, X1] = ROOM.x;
  const [Z0, Z1] = ROOM.z;
  const H = ROOM.h;
  const b = new ToyBuilder(THREE);
  const s = new ToyBuilder(THREE); // shiny things
  const wallMat = wallMaterial(THREE, night);
  const wall = (w, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallMat);
    m.position.set(x, H / 2, z);
    m.rotation.y = ry;
    group.add(m);
  };
  wall(Z1 - Z0, X0, (Z0 + Z1) / 2, Math.PI / 2);
  wall(Z1 - Z0, X1, (Z0 + Z1) / 2, -Math.PI / 2);
  wall(X1 - X0, (X0 + X1) / 2, Z0, 0);
  wall(X1 - X0, (X0 + X1) / 2, Z1, Math.PI);

  // ---- window with curtains (wall −x, behind the finish) and a bright sky
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.5), new THREE.MeshBasicMaterial({ color: night ? 0x16245e : 0xbfeaff }));
  sky.position.set(X0 + 0.02, 2.2, -0.6);
  sky.rotation.y = Math.PI / 2;
  group.add(sky);
  if (night) {
    const disc = (r, y, z, c) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.15) }));
      m.position.set(X0 + 0.03, y, z);
      m.rotation.y = Math.PI / 2;
      group.add(m);
    };
    disc(0.2, 2.62, -0.2, 0xfff3c8);
    for (let i = 0; i < 22; i++) disc(0.012 + 0.01 * Math.abs(Math.sin(i * 3.7)), 1.5 + 1.4 * Math.abs(Math.sin(i * 12.9)), -1.5 + 1.8 * Math.abs(Math.sin(i * 7.7 + 1)), 0xdfe8ff);
  }
  for (const z of [-1.62, -0.6, 0.42]) b.add(rbox(0.08, 1.62, 0.09, 0.015), PAL.white, [X0 + 0.05, 2.2, z]);
  for (const y of [1.42, 2.2, 2.98]) b.add(rbox(0.08, 0.09, 2.1, 0.015), PAL.white, [X0 + 0.05, y, -0.6]);
  b.add(rbox(0.2, 0.06, 2.4, 0.015), PAL.white, [X0 + 0.1, 1.36, -0.6]);
  b.add(cyl(THREE, 0.03, 0.03, 3.2, 14), PAL.yellow, [X0 + 0.16, 3.2, -0.6], [Math.PI / 2, 0, 0]);
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) b.add(cyl(THREE, 0.055, 0.075, 2.1, 12), i % 2 ? PAL.orange : 0xffa95a, [X0 + 0.16, 2.14, -0.6 + e * (0.98 + i * 0.1)]);

  // ---- bed along the wall +z
  const quilt = new THREE.Mesh(rbox(2.9, 0.34, 1.5, 0.12), quiltMaterial(THREE));
  quilt.position.set(1.3, 0.72, Z1 - 0.85);
  quilt.castShadow = quilt.receiveShadow = true;
  group.add(quilt);
  b.add(rbox(3.6, 0.3, 1.6, 0.04), PAL.white, [1.6, 0.42, Z1 - 0.85]);
  for (const x of [-0.25, 3.45]) {
    b.add(rbox(0.1, x < 0 ? 1.05 : 1.5, 1.7, 0.05), PAL.teal, [x, x < 0 ? 0.52 : 0.75, Z1 - 0.85]);
    for (const z of [-1.6, -0.1]) b.add(ball(THREE, 0.085, 20), PAL.yellow, [x, x < 0 ? 1.1 : 1.55, Z1 + z]);
  }
  b.add(rbox(0.55, 0.22, 1.1, 0.1), PAL.white, [3.02, 0.82, Z1 - 0.85], [0, 0, 0.18]);

  teddy(b, [0.35, 0.88, Z1 - 0.8], -Math.PI / 2, 0.62);

  // ---- book shelf on the wall +x
  const shelf = (z, y, w) => b.add(rbox(0.42, 0.05, w, 0.012), PAL.wood, [X1 - 0.22, y, z]);
  for (const z of [0.2, 3.2]) b.add(rbox(0.44, 2.6, 0.06, 0.012), PAL.wood, [X1 - 0.22, 1.3, z]);
  const cols = [PAL.red, PAL.blue, PAL.yellow, PAL.green, PAL.purple, PAL.teal, PAL.orange, PAL.pink];
  for (let j = 0; j < 5; j++) {
    shelf(1.7, 0.08 + j * 0.62, 3.0);
    let z = 0.3;
    for (let i = 0; z < 3.0 && j < 4; i++) {
      const u = Math.abs(Math.sin(i * 12.7 + j * 5.1));
      const w = 0.05 + 0.07 * u;
      if (u > 0.9) { z += 0.28; continue; }
      const h = 0.34 + 0.16 * Math.abs(Math.sin(i * 7.3 + j));
      b.add(rbox(0.3, h, w, 0.008), cols[(i * 3 + j) % 8], [X1 - 0.24, 0.105 + j * 0.62 + h / 2, z + w / 2]);
      b.add(rbox(0.302, 0.03, w * 0.7, 0.004), PAL.cream, [X1 - 0.241, 0.105 + j * 0.62 + h * 0.78, z + w / 2]);
      z += w + 0.004;
    }
  }
  s.add(ball(THREE, 0.2, 32), PAL.blue, [X1 - 0.24, 2.84, 0.8]); // a globe
  s.add(cyl(THREE, 0.08, 0.12, 0.06, 20), PAL.yellow, [X1 - 0.24, 2.62, 0.8]);

  // ---- pictures and a string of flags on the walls −z and +z
  const frame = (x, y, w, h, c, make) => {
    b.add(rbox(w + 0.1, h + 0.1, 0.05, 0.015), c, [x, y, Z0 + 0.03]);
    b.add(rbox(w, h, 0.02, 0.004), PAL.cream, [x, y, Z0 + 0.05]);
    make(x, y, Z0 + 0.065);
  };
  frame(0.2, 2.2, 0.9, 1.1, PAL.red, (x, y, z) => {
    b.add(cyl(THREE, 0.15, 0.15, 0.02, 32), PAL.yellow, [x + 0.18, y + 0.28, z], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++) b.add(cyl(THREE, 0.002, 0.2 - i * 0.045, 0.22, 3), i % 2 ? PAL.leaf : PAL.leafDark, [x - 0.12, y - 0.25 + i * 0.14, z], null, [1, 1, 0.05]);
  });
  frame(1.7, 2.05, 0.75, 0.75, PAL.blue, (x, y, z) => {
    b.add(rbox(0.44, 0.14, 0.02, 0.005), PAL.orange, [x, y - 0.06, z]);
    b.add(rbox(0.24, 0.13, 0.02, 0.005), PAL.orange, [x, y + 0.05, z]);
    for (const e of [-0.13, 0.13]) b.add(cyl(THREE, 0.065, 0.065, 0.03, 24), PAL.dark, [x + e, y - 0.14, z], [Math.PI / 2, 0, 0]);
  });
  frame(4.6, 2.2, 1.0, 1.1, PAL.yellow, (x, y, z) => {
    b.add(cyl(THREE, 0.11, 0.11, 0.42, 24), PAL.red, [x, y, z], null, [1, 1, 0.1]);
    b.add(cyl(THREE, 0.005, 0.11, 0.2, 24), PAL.blue, [x, y + 0.31, z], null, [1, 1, 0.1]);
    b.add(cyl(THREE, 0.05, 0.05, 0.03, 20), PAL.white, [x, y + 0.08, z + 0.01], [Math.PI / 2, 0, 0]);
  });
  for (const [z, off] of [[Z0 + 0.08, 0], [Z1 - 0.08, 3]])
    for (let i = 0; i < 34; i++) {
      const x = X0 + 0.3 + i * 0.34;
      const y = 3.35 - 0.28 * Math.sin(((i % 11) / 10) * Math.PI);
      b.add(cyl(THREE, 0.15, 0.005, 0.27, 3), cols[(i + off) % 8], [x, y, z], [0, Math.PI / 6, 0], [1, 1, 0.08]);
    }

  // ---- a toy chest by the wall −z
  b.add(rbox(1.5, 0.62, 0.8, 0.04), PAL.purple, [-1.6, 0.36, Z0 + 0.5]);
  b.add(rbox(1.56, 0.12, 0.86, 0.04), PAL.yellow, [-1.6, 0.74, Z0 + 0.5]);
  for (const x of [-2.1, -1.6, -1.1]) b.add(ball(THREE, 0.1, 20), PAL.white, [x, 0.4, Z0 + 0.9], null, [1, 1, 0.3]);

  // ---- big toys on the floor
  const beach = (p, r, a) => {
    const n = 6;
    for (let i = 0; i < n; i++) s.add(new THREE.SphereGeometry(r, 12, 24, (i / n) * 2 * Math.PI, (2 * Math.PI) / n), [PAL.red, PAL.white, PAL.yellow, PAL.white, PAL.blue, PAL.white][i], [p[0], r, p[1]], a);
  };
  beach([-1.6, -0.4], 0.34, [0.5, 0.3, 0.4]);
  beach([5.9, 5.0], 0.3, [-0.4, 1, 0.5]);
  // stacking rings
  const rings = (x, z) => {
    for (let i = 0; i < 5; i++) s.add(new THREE.TorusGeometry(0.25 - i * 0.035, 0.065 - i * 0.004, 16, 36), cols[[0, 6, 2, 3, 1][i]], [x, 0.065 + i * 0.112, z], [Math.PI / 2, 0, 0]);
    s.add(ball(THREE, 0.085, 22), PAL.purple, [x, 0.66, z]);
  };
  rings(-2.0, 3.55);
  rings(6.3, -1.4);
  // towers of alphabet-free cubes
  for (const [x, z, n, q] of [[-2.9, 3.6, 3, 0], [-0.6, 4.2, 2, 3], [4.0, -2.2, 3, 5], [4.5, -1.95, 2, 1], [6.4, 4.1, 3, 2], [-3.2, -1.7, 3, 4]])
    for (let i = 0; i < n; i++) {
      const c = cols[(q + i * 3) % 8];
      const r = Math.sin(q * 7 + i * 5) * 0.35;
      s.add(rbox(0.28, 0.28, 0.28, 0.03), c, [x, 0.14 + i * 0.281, z], [0, r, 0]);
      for (let k = 0; k < 4; k++) s.add(cyl(THREE, 0.08, 0.08, 0.012, 24), PAL.white, [x + Math.cos(-r + (k * Math.PI) / 2) * 0.1405, 0.14 + i * 0.281, z + Math.sin(-r + (k * Math.PI) / 2) * 0.1405], [0, r - (k * Math.PI) / 2, Math.PI / 2]);
    }
  // giant crayons and a pile of books
  [[-2.6, 0.55, 0.5, 0], [-2.35, 0.75, 0.9, 1], [4.4, -0.6, 2.2, 3], [2.0, 4.1, 1.2, 4], [6.2, 2.3, 0.3, 6]].forEach(([x, z, a, c]) =>
    s.at([x, 0.055, z], [0, a, 0], 1, () => {
      s.add(cyl(THREE, 0.055, 0.055, 0.5, 20), cols[c], [0, 0, 0], [0, 0, Math.PI / 2]);
      s.add(cyl(THREE, 0.057, 0.057, 0.34, 20), PAL.cream, [0, 0, 0], [0, 0, Math.PI / 2]);
      s.add(cyl(THREE, 0.055, 0.016, 0.1, 20), cols[c], [0.3, 0, 0], [0, 0, Math.PI / 2]);
    }));
  let y = 0;
  for (let i = 0; i < 4; i++) {
    const h = 0.07 + (i % 2) * 0.03;
    book(b, [-1.0, y, -1.7], 0.3 + Math.sin(i * 4) * 0.3, [0.72 - i * 0.05, h, 0.52], cols[(i * 3 + 1) % 8]);
    y += h + 0.002;
  }

  const m1 = b.mesh(matte);
  const m2 = s.mesh(plastic);
  group.add(m1, m2);
  return { group, update() {} };
}
