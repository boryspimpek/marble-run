// The picture of the film "dino": a valley of dinosaurs in the evening sun; the land comes up under the road by itself.
import { createStage, runMaterial, worldMaterial, terrain, bedsOf, terrainMesh } from '../kit/scene.js';
import { sampleAt, lathe } from '../geometry.js';
import { toon, rbox } from '../toon.js';
import { cyl, ball } from '../view/toys.js';
import { rod } from '../candy/toys.js';
import { smooth } from '../kit/course.js';
import { jaws, HEAD, LAVA, ROCK, ERUPT, RISE } from './course.js';
import { D, MIX, eye, baby, palm, fern, rockAt, column, leg, pteroBody, pteroWing, bone } from './toys.js';

export const LOOK = { background: 0xffd2a1, sun: 2.5, sunColor: 0xffe3b8, shade: 0xb9a3e6, shadeK: 1.35, sunDir: [-0.7, 0.85, 0.55], glow: 0.18 };

export function createMarbleScene(THREE, o) {
  const S = createStage(THREE, o, LOOK);
  const { b, s, course, root, every, lit } = S;
  const T = THREE;
  const A = S.run('A');
  const V = course.volcano;

  // ---------------------------------------------------------------- roads
  const skin = runMaterial(T, 'skin', [0x58bd72, 0x3f9f60, 0xf7e9a6], `
    vec2 g = vec2( s / 0.026, x / 0.024 + 0.5 * mod( floor( s / 0.026 ), 2.0 ) ); float d = length( fract( g ) - 0.5 );
    c = mix( uC2, uC1, 1.0 - aa( 0.46, d ) );
    if ( inside && hash2( floor( g ) ) > 0.82 ) c = mix( c, uC3, 1.0 - aa( 0.3, d ) );
    if ( rim ) c = uC3;`, { gloss: 0.3 });
  const path = runMaterial(T, 'path', [0xe9bd86, 0xc98f5f, 0xa8703f], `
    vec2 g = vec2( s / 0.045, x / 0.04 + 0.5 * mod( floor( s / 0.045 ), 2.0 ) ); vec2 f = abs( fract( g ) - 0.5 );
    c = mix( uC1, uC2, 0.35 * hash2( floor( g ) ) );
    if ( inside ) c = mix( c, uC3, aa( 0.455, max( f.x, f.y ) ) * 0.7 ); else c = mix( uC2, uC3, 0.5 * aa( 0.5, noise2( vec2( s * 60.0, y * 200.0 ) ) ) );
    if ( rim ) c = uC1;`, { gloss: 0 });
  const canyon = runMaterial(T, 'canyon', [0xf0b273, 0xd87f4c, 0xb85d3c], `
    c = mix( uC1, mix( uC1, uC2, 0.4 ), aa( 0.5, noise2( vec2( s, x ) * 24.0 ) ) );
    if ( !inside ) c = mix( uC2, uC3, aa( 0.0, sin( y * 520.0 + noise2( vec2( s * 18.0, 1.0 ) ) * 5.0 ) ) );
    if ( rim ) c = uC1;`, { gloss: 0 });
  const lava = runMaterial(T, 'lava', [0xff5a1c, 0xffc23a, 0x5a3346], `
    float n = noise2( vec2( s * 15.0 - uTime * 1.5, x * 34.0 ) ) * 0.65 + noise2( vec2( s * 40.0 - uTime * 2.6, x * 70.0 ) ) * 0.35;
    if ( inside ) { c = mix( uC1, uC2, aa( 0.56, n ) ); c = mix( vec3( 0.82, 0.16, 0.06 ), c, aa( 0.32, n ) ); shine = c * 0.35; }
    else c = mix( uC3, uC3 * 1.35, aa( 0.5, noise2( vec2( s * 50.0, y * 160.0 ) ) ) );
    if ( rim ) c = uC3 * 1.5;`, { gloss: 0 });
  S.road('A', skin, { neck: 0.016, spine: 0.016, tail: 0.016 });
  S.road('B', path, { jaws: 0.012, after: 0.014 });
  S.road('C', canyon, { canyon: 0.034, gorge: 0.05, cave: 0.05 });
  S.road('D', lava, { lava: 0.03, flow: 0.018, finish: 0.014 });

  // ---------------------------------------------------------------- land
  const base = (x, z) => 0.05 + 0.05 * Math.sin(x * 2.3 + 1) * Math.cos(z * 2.1) + 0.03 * Math.sin(x * 5.1 + z * 3.7);
  const beds = [...bedsOf(course, { C: ['canyon', 'gorge'], D: ['flow', 'finish', 'lane', 'podium'] }, 0.013)];
  // the volcano stands on its own hill
  for (let i = 0; i < 12; i++) beds.push({ x: V.base[0] + Math.cos(i * 0.5236) * 0.3, z: V.base[2] - 0.05 + Math.sin(i * 0.5236) * 0.3, y: 0.1, r: 0.03 });
  const ground = terrain(beds, base, 0.26);
  const edge = (x, z) => smooth((2.2 - Math.hypot((x - 0.55) * 0.9, z + 0.2)) / 0.5);
  const land = (x, z) => ground(x, z) * edge(x, z);
  root.add(terrainMesh(T, land, [-1.9, 3, -2.6, 2.4], 0.022, worldMaterial(T, 'land', `
    float n = noise2( p * 5.0 ), m = noise2( p * 34.0 );
    c = mix( vec3( 0.32, 0.52, 0.12 ), vec3( 0.42, 0.62, 0.17 ), aa( 0.5, m ) );
    c = mix( c, mix( vec3( 0.78, 0.46, 0.20 ), vec3( 0.86, 0.55, 0.27 ), aa( 0.5, m ) ), aa( 0.55, n ) );
    c = mix( mix( vec3( 0.58, 0.25, 0.14 ), vec3( 0.70, 0.34, 0.19 ), aa( 0.0, sin( q.y * 190.0 + m * 4.0 ) ) ), c, aa( 0.8, up ) );`)));
  const far = new T.Mesh(new T.CircleGeometry(9, 60), worldMaterial(T, 'far', 'c = mix( vec3( 0.66, 0.45, 0.17 ), vec3( 0.74, 0.52, 0.22 ), aa( 0.5, noise2( p * 1.5 ) ) );'));
  far.rotation.x = -Math.PI / 2;
  far.position.y = -0.002;
  far.receiveShadow = true;
  root.add(far);
  // mountains all round (the camera turns), the sun, clouds
  for (let i = 0; i < 30; i++) {
    const a = i * 0.2094;
    const r = 6 + 1 * Math.sin(i * 2.3);
    const h = 0.5 + 0.6 * Math.abs(Math.sin(i * 1.9));
    b.add(cyl(T, 0.12, 0.95, 1, 7), [0xc77f8f, 0xa66c96, 0xdb9a86][i % 3], [0.5 + Math.cos(a) * r, h / 2 - 0.05, Math.sin(a) * r], [0, i, 0], [1, h, 1]);
  }
  {
    const m = new T.Mesh(new T.CircleGeometry(0.62, 50), new T.MeshBasicMaterial({ color: 0xfff0b8 }));
    m.position.set(-1.6, 1.9, -7);
    root.add(m);
    S.noInk.push(m);
    const cloud = new T.MeshBasicMaterial({ color: 0xffe9cf });
    for (let i = 0; i < 26; i++) {
      const c = new T.Mesh(ball(T, 1, 16), cloud);
      const a = i >> 2;
      const w = a * 1.05 - 2.3;
      c.position.set(0.5 + Math.sin(w) * 7.4 + (i % 4) * 0.34 * Math.cos(w), 2.5 + 0.6 * Math.sin(a * 2.1) + 0.06 * (i % 2), -Math.cos(w) * 7.4 + (i % 4) * 0.34 * Math.sin(w));
      c.scale.set(0.34 + 0.1 * (i % 3), 0.17 + 0.05 * (i % 2), 0.2);
      root.add(c);
      S.noInk.push(c);
    }
  }

  // ---------------------------------------------------------------- diplodocus
  {
    const L = A.at(-1).s;
    const k = [[0, 0.05], [0.25, 0.046], [0.38, 0.04], [0.62, 0.06], [0.8, 0.1], [0.95, 0.085], [1.1, 0.05], [1.48, 0.028]];
    const rad = (u) => {
      const q = u * L;
      for (let i = 1; i < k.length; i++) if (q < k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * smooth((q - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
      return 0.028;
    };
    const hide = S.hose(90, rad, (u, v) => (v > 0.58 && v < 0.94 ? D.belly : D.green), S.flat, 20);
    hide.update((u) => {
      const q = sampleAt(A, u * L);
      return q.c.map((v, i) => v - q.up[i] * (rad(u) + 0.006));
    });
    const tip = S.hose(16, (u) => 0.027 * (1 - u) + 0.004, D.green);
    const e = A.at(-1).c;
    every.push((t) => {
      const w = 0.03 * Math.sin(t * 1.8);
      tip.update((u) => [e[0] + 0.01 - 0.05 * u, e[1] - 0.036 - 0.2 * u * u, e[2] + 0.02 - 0.12 * u + w * u]);
    });
    const c = sampleAt(A, 0.76).c;
    b.add(ball(T, 1, 36), D.green, [c[0] - 0.01, c[1] - 0.115, c[2]], null, [0.19, 0.1, 0.115]);
    b.add(ball(T, 1, 30), D.belly, [c[0] - 0.01, c[1] - 0.14, c[2]], null, [0.16, 0.09, 0.1]);
    for (const x of [-0.11, 0.1]) for (const z of [-0.07, 0.07]) leg(b, [c[0] + x, c[1] - 0.13, c[2] + z], land(c[0] + x, c[2] + z) - 0.005, 0.034, D.green, Math.PI);
    // the head
    const h = S.part((t) => {
      t.add(ball(T, 0.062, 30), D.green, [0, 0, 0], null, [1, 0.9, 1]);
      t.add(ball(T, 0.044, 26), D.green2, [-0.056, -0.018, 0.028], null, [1.1, 0.7, 1]);
      eye(t, [-0.006, 0.04, 0.048], 0.0165, [-0.55, 0.1, 0.8]);
      eye(t, [-0.044, 0.04, -0.03], 0.0165, [-0.55, 0.1, 0.8]);
      for (const f of [-1, 1]) t.add(ball(T, 0.0042, 8), D.dark, [-0.094 + (f > 0 ? 0.012 : 0), -0.006, 0.036 + f * 0.014]);
    });
    const a0 = A[0].c;
    every.push((t) => {
      h.position.set(a0[0] + 0.005, a0[1] - 0.062 + 0.003 * Math.sin(t * 1.6), a0[2] + 0.1);
      h.rotation.set(0.05 * Math.sin(t * 1.1), 2.0 + 0.1 * Math.sin(t * 0.8), 0.04 * Math.sin(t * 1.3));
    });
    // a raft of logs on its head carries the start
    for (let i = 0; i < 9; i++) rod(b, [a0[0] + 0.01 + i * 0.029, a0[1] - 0.018 - i * 0.002, a0[2] - 0.115], [a0[0] + 0.01 + i * 0.029, a0[1] - 0.018 - i * 0.002, a0[2] + 0.115], 0.0105, i % 2 ? D.wood : 0xc48a52, 12);
  }
  S.start(D.bone, D.wood, { wall: D.wood });

  // ---------------------------------------------------------------- T-rex
  const J = course.jaw.pos;
  {
    const Z = J[2];
    const N0 = [-0.14, 0.4, Z - 0.16];
    const g0 = land(N0[0], N0[2]);
    b.add(ball(T, 1, 34), D.red, [N0[0] - 0.02, N0[1] - 0.07, N0[2]], [0, 0, 0.55], [0.14, 0.11, 0.1]);
    b.add(ball(T, 1, 30), D.belly, [N0[0] + 0.022, N0[1] - 0.082, N0[2] + 0.012], [0, 0, 0.55], [0.12, 0.1, 0.092]);
    for (const z of [-0.07, 0.075]) leg(b, [N0[0] - 0.04, N0[1] - 0.14, N0[2] + z], g0 - 0.005, 0.038, D.red, 0);
    for (const z of [-0.06, 0.085]) {
      rod(b, [N0[0] + 0.07, N0[1] - 0.04, N0[2] + z], [N0[0] + 0.12, N0[1] - 0.055, N0[2] + z * 1.1], 0.011, D.red, 12);
      for (const k of [-1, 1]) b.add(ball(T, 0.0055, 8), D.bone, [N0[0] + 0.127, N0[1] - 0.058, N0[2] + z * 1.1 + k * 0.006]);
    }
    const tail = S.hose(26, (u) => 0.085 * (1 - u) ** 1.2 + 0.006, D.red);
    every.push((t) => tail.update((u) => [N0[0] - 0.08 - 0.34 * u, N0[1] - 0.12 - 0.2 * u + 0.16 * u * u, N0[2] - 0.05 * u + 0.07 * u * u * Math.sin(t * 2.1 - u * 2)]));
    const hinge = [J[0] - 0.075, J[1] + 0.05, Z];
    const nk = S.hose(18, (u) => 0.066 - 0.016 * u, (u) => (Math.sin(u * 27 + 3) > 0.2 ? D.red2 : D.red));
    const head = S.part((t) => {
      // upper jaw: from the hinge towards +x
      t.add(rbox(0.15, 0.036, 0.128, 0.016), D.red, [0.07, 0.012, 0]);
      t.add(ball(T, 0.062, 28), D.red, [0.02, 0.022, 0], null, [1, 0.8, 1.05]);
      t.add(rbox(0.07, 0.022, 0.11, 0.01), D.red, [0.115, 0.032, 0]);
      for (const e of [-1, 1]) {
        eye(t, [0.04, 0.062, e * 0.046], 0.018, [0.45, 0.05, e * 0.75]);
        t.add(rbox(0.05, 0.009, 0.02, 0.004), 0xb8372c, [0.042, 0.079, e * 0.05], [0, 0, -0.28]);
        t.add(ball(T, 0.0055, 10), D.dark, [0.146, 0.036, e * 0.026]);
        for (let i = 0; i < 6; i++) t.add(cyl(T, 0.0062, 0.0004, 0.017, 8), D.bone, [0.03 + i * 0.02, -0.0125, e * 0.0585]);
      }
      for (let i = 0; i < 5; i++) t.add(cyl(T, 0.006, 0.0004, 0.013, 8), D.bone, [0.1425, -0.011, (i - 2) * 0.022]);
      t.add(rbox(0.12, 0.004, 0.1, 0.0015), 0xff8f9a, [0.075, -0.006, 0]);
    });
    b.add(rbox(0.16, 0.03, 0.128, 0.013), D.red, [J[0] - 0.005, J[1] - 0.024, Z]);
    every.push((t) => {
      head.position.set(...hinge);
      head.rotation.z = 0.62 * jaws(t);
      const p = [N0, [N0[0] + 0.02, N0[1] + 0.16, N0[2]], [hinge[0] - 0.07, hinge[1] + 0.09, Z - 0.03], [hinge[0] + 0.012, hinge[1] + 0.02, Z]];
      nk.update((u) => {
        const w = 1 - u;
        return [0, 1, 2].map((i) => w ** 3 * p[0][i] + 3 * w * w * u * p[1][i] + 3 * w * u * u * p[2][i] + u ** 3 * p[3][i]);
      });
    });
    S.moving(S.mover('teeth').pose, (t) => {
      for (let i = 0; i < 7; i++) t.add(cyl(T, 0.0006, 0.0064, 0.0135, 8), D.bone, [0, 0.0005, ((i + 0.5) / 7 - 0.5) * 0.094]);
    });
  }

  // ---------------------------------------------------------------- triceratops
  {
    const H = course.head.at;
    const c = [H[0] - 0.2, H[1] - 0.12, H[2]];
    b.add(ball(T, 1, 34), D.blue, c, null, [0.15, 0.09, 0.1]);
    b.add(ball(T, 1, 30), D.belly, [c[0], c[1] - 0.02, c[2]], null, [0.13, 0.082, 0.09]);
    for (const x of [-0.09, 0.08]) for (const z of [-0.065, 0.065]) leg(b, [c[0] + x, c[1] - 0.02, c[2] + z], land(c[0] + x, c[2] + z) - 0.005, 0.028, D.blue, 0);
    const tl = S.hose(14, (u) => 0.05 * (1 - u) + 0.006, D.blue);
    every.push((t) => tl.update((u) => [c[0] - 0.11 - 0.17 * u, c[1] + 0.01 - 0.1 * u * u, c[2] + 0.04 * u * Math.sin(t * 2.4)]));
    const { l, w } = HEAD;
    const pose = S.mover('head').pose;
    const nk = S.hose(10, () => 0.05, D.blue);
    every.push((t) => {
      const p = pose(t).pos;
      nk.update((u) => [c[0] + 0.08 + (p[0] - 0.02 - c[0] - 0.08) * u, c[1] + 0.02 + (p[1] - 0.062 - c[1] - 0.02) * u, c[2]]);
    });
    S.moving(pose, (t) => {
      t.add(ball(T, 1, 30), D.blue, [0.022, -0.055, 0], null, [0.085, 0.05, 0.072]);
      t.add(ball(T, 1, 24), D.blue2, [0.1, -0.062, 0], null, [0.045, 0.034, 0.044]);
      t.add(cyl(T, 0.0008, 0.011, 0.04, 12), D.bone, [0.112, -0.018, 0], [0, 0, -0.35]);
      for (const e of [-1, 1]) {
        eye(t, [0.066, -0.026, e * 0.052], 0.0135, [0.5, 0.1, e * 0.75]);
        for (let i = 0; i < 5; i++) t.add(cyl(T, 0.011 - i * 0.0021, 0.0128 - i * 0.0021, 0.026, 12), i % 2 ? D.bone : 0xf0dcae, [0.062 + i * 0.02, i * 0.013 + i * i * 0.0012, e * (w / 2 + 0.012)], [0, 0, -0.95 + i * 0.1]);
        // frill: scales along the sides of the tray
        for (let i = 0; i < 5; i++) t.add(cyl(T, 0.0008, 0.0135, 0.024, 5), i % 2 ? D.pink : D.red2, [(i / 4 - 0.5) * l * 0.9, 0.004, e * (w / 2 + 0.013)], [e * 1.15, 0, 0], [1, 1, 0.5]);
        t.add(rbox(l + 0.008, 0.02, 0.005, 0.002), D.blue2, [0, 0.008, e * (w / 2 + 0.002)]);
        t.add(rbox(0.005, 0.02, w + 0.008, 0.002), D.blue2, [e * (l / 2 + 0.002), 0.008, 0]);
      }
      t.add(rbox(l + 0.004, 0.005, w + 0.004, 0.002), D.pink, [0, -0.0028, 0]);
    });
  }

  // ---------------------------------------------------------------- boulder on its ledge
  {
    const R = course.rock;
    for (const q of [...S.fixed('ledge'), ...S.fixed('ledgeSide')]) b.add(rbox(...q.half.map((v) => Math.max(0.006, v * 2 + 0.004)), 0.003), q.look === 'ledge' ? D.rock2 : D.rock, q.pos, q.quat);
    for (const u of [0.04, 0.16]) for (const e of [-1, 1]) {
      const p = R.ledge(u, -0.008);
      column(b, [p[0] + e * 0.04, p[1], p[2]], land(p[0] + e * 0.04, p[2]) - 0.01, 0.017, Math.round(u * 100));
    }
    const g = new T.IcosahedronGeometry(ROCK.r * 1.02, 2);
    S.prop('rock', (t) => {
      t.add(g, D.grey, [0, 0, 0]);
      for (let i = 0; i < 12; i++) {
        const y = 1 - (2 * (i + 0.5)) / 12;
        const k = Math.sqrt(1 - y * y);
        t.add(ball(T, 0.011 + 0.006 * (i % 3), 10), i % 2 ? D.grey2 : 0x857c90, [Math.cos(i * 2.4) * k, y, Math.sin(i * 2.4) * k].map((v) => v * ROCK.r * 0.93));
      }
    });
    S.moving(S.mover('hold').pose, (t) => {
      for (let i = 0; i < 5; i++) t.add(cyl(T, 0.0065, 0.0065, 0.062, 10), i % 2 ? D.wood : 0xc48a52, [(i - 2) * 0.024, 0, 0]);
      t.add(cyl(T, 0.004, 0.004, 0.12, 10), 0x7d4f2c, [0, 0.012, 0.007], [0, 0, Math.PI / 2]);
    });
  }

  // ---------------------------------------------------------------- volcano
  {
    const c = [V.base[0], 0, V.base[2]];
    const top = V.top[1] - 0.012;
    const R = [[0.5, 0.02], [0.4, 0.07], [0.3, 0.15], [0.21, 0.25], [0.15, 0.33], [0.118, top], [0.1, top + 0.004], [0.094, top - 0.02], [0.09, top - 0.1]];
    const cone = S.geom(lathe(c, R.slice(0, 7).reverse().map(([r, y]) => ({ r, y })), 72, { outward: true }));
    // ribs of cooled lava
    const p = cone.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i) - c[0], p.getY(i), p.getZ(i) - c[2]];
      const k = 1 + 0.055 * Math.sin(Math.atan2(z, x) * 9 + y * 9) * smooth((top - y) / 0.1);
      p.setXYZ(i, c[0] + x * k, y, c[2] + z * k);
    }
    cone.computeVertexNormals();
    root.add(S.shadowy(new T.Mesh(cone, worldMaterial(T, 'volcano', `
      vec2 k = p - vec2( ${c[0].toFixed(3)}, ${c[2].toFixed(3)} ); float a = atan( k.y, k.x );
      c = mix( vec3( 0.24, 0.11, 0.15 ), vec3( 0.33, 0.16, 0.18 ), aa( 0.5, noise2( vec2( a * 5.0, q.y * 22.0 ) ) ) );
      float run = abs( fract( a * 1.4324 + 0.10 * sin( q.y * 30.0 ) ) - 0.5 );
      float hot = ( 1.0 - aa( 0.07 + 0.05 * smoothstep( 0.2, 0.37, q.y ), run ) ) * smoothstep( 0.13, 0.2, q.y );
      c = mix( c, mix( vec3( 1.0, 0.22, 0.03 ), vec3( 1.0, 0.60, 0.10 ), aa( 0.55, noise2( vec2( a * 18.0, q.y * 40.0 + uTime * 1.4 ) ) ) ), hot );`))));
    root.add(new T.Mesh(S.geom(lathe(c, R.slice(6).map(([r, y]) => ({ r, y })), 60)), worldMaterial(T, 'crater', `c = mix( vec3( 1.0, 0.36, 0.06 ), vec3( 0.36, 0.09, 0.07 ), aa( ${(top - 0.02).toFixed(3)}, q.y ) );`, { side: T.DoubleSide })));
    // cave where the road goes in
    const g = sampleAt(S.run('C'), S.run('C').at(-1).s - 0.16);
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI;
      rockAt(b, [g.c[0] + 0.015, g.c[1] + 0.004 + Math.sin(a) * 0.078, g.c[2] + Math.cos(a) * 0.076], 0.022, i, i % 2 ? D.rock : 0x7a4a4c);
    }
    b.add(cyl(T, 0.072, 0.072, 0.004, 30), 0x2a1620, [g.c[0] + 0.03, g.c[1] + 0.012, g.c[2]], [0, 0, Math.PI / 2]);
    // lava that comes up with the tray
    const pool = new T.Mesh(cyl(T, 0.092, 0.092, 0.006, 40), worldMaterial(T, 'pool', 'c = mix( vec3( 1.0, 0.28, 0.03 ), vec3( 1.0, 0.64, 0.12 ), aa( 0.5, noise2( p * 34.0 + uTime * 0.8 ) ) );', { glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.5;' }));
    root.add(pool);
    const rise = V.rise;
    every.push((t) => pool.position.set(c[0], Math.min(top - 0.012, V.base[1] + rise(t)[1] - 0.03 + 0.003 * Math.sin(t * 5)), c[2]));
    const { l, w } = LAVA;
    S.moving(S.mover('lift').pose, (t) => {
      t.add(rbox(l + 0.004, 0.005, w + 0.004, 0.002), 0x6b4450, [0, -0.0028, 0]);
      for (const e of [-1, 1]) {
        t.add(rbox(l + 0.008, 0.018, 0.006, 0.002), 0x8a5a62, [0, 0.007, e * (w / 2 + 0.002)]);
        t.add(rbox(0.006, 0.018, w + 0.008, 0.002), 0x8a5a62, [e * (l / 2 + 0.002), 0.007, 0]);
      }
    });
    const boil = (t) => 0.35 + 0.65 * smooth((t - ERUPT + RISE) / 1) * (1 - 0.6 * smooth((t - ERUPT - 2) / 2));
    S.lamp([c[0], top + 0.12, c[2] + 0.06], 0.5, 1.1, 0xff7a2a, (t) => boil(t) * (1 + 0.15 * Math.sin(t * 17)));
    // what flies out
    const drops = Array.from({ length: 46 }, (_, i) => ({
      m: S.part((t) => t.add(ball(T, 1, 12), i % 3 ? 0xff6a1e : 0xffc83a), lit),
      a: i * 2.4, v: 1.1 + 0.9 * Math.abs(Math.sin(i * 3.1)), h: 0.12 + 0.34 * Math.abs(Math.sin(i * 5.7)), r: 0.005 + 0.008 * Math.abs(Math.sin(i * 1.3)), d: i < 30 ? (i % 5) * 0.03 : 0.3 + (i % 8) * 0.11,
    }));
    every.push((t) => {
      for (const q of drops) {
        const u = t - ERUPT - q.d;
        const [x, z] = [c[0] + Math.cos(q.a) * q.h * u, c[2] + Math.sin(q.a) * q.h * u];
        const y = top + q.v * u - 2.6 * u * u; // a little lighter than stone, so that one can see them
        q.m.visible = u > 0 && u < 2 && y > land(x, z);
        if (!q.m.visible) continue;
        q.m.position.set(x, y, z);
        q.m.scale.setScalar(q.r * (1 - 0.3 * u));
      }
    });
    const grey = toon(T, { vertexColors: true });
    const puffs = Array.from({ length: 16 }, (_, i) => ({ m: S.part((t) => t.add(ball(T, 1, 16), i % 2 ? 0xb39aa6 : 0xcbb4b8), grey), i }));
    every.push((t) => {
      for (const { m, i } of puffs) {
        const u = (t * 0.3 + i / 16) % 1;
        m.position.set(c[0] - 0.05 + (0.16 * u + 0.03) * Math.sin(i * 2.4 + t * 0.3) + 0.2 * u, top + 0.14 + 0.62 * u, c[2] - 0.1 + 0.08 * Math.cos(i * 2.4) * u);
        m.scale.setScalar(0.012 + 0.075 * Math.sin(Math.min(1, u * 1.06) * Math.PI) * (0.6 + 0.4 * u));
      }
    });
  }

  // ---------------------------------------------------------------- columns, finish in the nest
  S.supports('B', 0.13, (p, q, i) => column(b, p, land(p[0], p[2]) - 0.01, 0.018, i), { taken: (x, z) => Math.hypot(x - J[0], z - J[2]) < 0.1 || (z > -0.25 && x > -0.2) });
  S.supports('D', 0.12, (p, q, i) => column(b, p, land(p[0], p[2]) - 0.01, 0.018, i), { tags: ['lava'], taken: (x, z) => Math.hypot(x - V.base[0], z - V.base[2]) < 0.24 });
  S.finish({
    post: D.wood, stop: D.red, guns: [D.teal, D.purple], ground: land,
    disc(t, r) {
      // a stone wheel
      t.add(cyl(T, r, r, 0.017, 26), D.grey, [0, 0.009, 0]);
      t.add(cyl(T, r * 0.72, r * 0.72, 0.0185, 24), D.grey2, [0, 0.009, 0]);
      t.add(cyl(T, 0.007, 0.007, 0.024, 12), D.wood, [0, 0.0105, 0]);
      for (let i = 0; i < 5; i++) t.add(ball(T, 0.0035, 8), 0x857c90, [Math.cos(i * 1.257) * r * 0.5, 0.0185, Math.sin(i * 1.257) * r * 0.5], null, [1, 0.4, 1]);
    },
  });
  const { on, endS } = S.end;
  // nest: twigs round the podium
  for (let i = 0; i < 90; i++) {
    const a = i * 0.0698;
    if (Math.cos(a) < -0.9) continue;
    const k = 1 + 0.05 * Math.sin(i * 7.3);
    const c = on(endS - 0.07 + Math.cos(a) * 0.175 * k, Math.sin(a) * 0.098 * k);
    b.add(cyl(T, 0.0032, 0.0038, 0.062, 7), [0xa8703f, 0xc9935a, 0x8a5a34][i % 3], [c[0], land(c[0], c[2]) + 0.005 + 0.016 * Math.abs(Math.sin(i * 3.7)), c[2]], [Math.PI / 2 + 0.2 * Math.sin(i * 2.9), 0, -a + 0.5 * Math.sin(i * 5.1)]);
  }
  const people = S.crowd(16, (t, i) => baby(t, MIX[(i * 3) % 7], i % 4 !== 3), { ground: land, side: 0.15 });

  // ---------------------------------------------------------------- plants, stones, small ones
  S.scatter.spots.push([V.base[0], V.base[2], 0.42], [0.2, -0.85, 0.2], [-0.14, -0.7, 0.2], [0, -0.15, 0.18], [0.54, -0.37, 0.13], ...people.map(({ at: [x, z] }) => [x, z, 0.02]));
  const opt = { y: land, hides: o.hides, free: (x, z) => edge(x, z) > 0.9 };
  const area = [-1.3, 2.5, -1.9, 1.3];
  S.scatter(area, 26, 0.07, 0.3, (p, q) => palm(b, p, 1.1 + 0.9 * q, q), opt);
  S.scatter(area, 8, 0.08, 0.12, (p, q, k) => {
    for (let i = 0; i < 4; i++) rockAt(b, [p[0] + Math.cos(i * 1.7) * 0.045, p[1] + 0.02 + (i === 3 ? 0.03 : 0), p[2] + Math.sin(i * 1.7) * 0.045], 0.036 + 0.014 * q, i + k, i % 2 ? D.rock : D.rock2);
  }, opt);
  S.scatter(area, 5, 0.04, 0.06, (p) => {
    for (let i = 0; i < 3; i++) s.add(ball(T, 0.016, 18), D.bone, [p[0] + Math.cos(i * 2.1) * 0.017, p[1] + 0.014, p[2] + Math.sin(i * 2.1) * 0.017], [0.5, 0, 0.4], [1, 1.25, 1]);
  }, opt);
  S.scatter(area, 4, 0.05, 0.03, (p, q) => bone(b, [p[0] - 0.04, p[1] + 0.008, p[2]], [p[0] + 0.04, p[1] + 0.008, p[2] + 0.02 * q], 0.006), opt);
  S.scatter(area, 60, 0.022, 0.05, (p, q) => fern(b, p, 0.9 + 0.7 * q, q), opt);
  S.scatter(area, 40, 0.012, 0.02, (p, q, k) => rockAt(b, p, 0.009 + 0.01 * q, k, k % 2 ? D.rock : D.rock2), opt);
  // two flying reptiles
  [[0.5, 0.95, -0.5, 1.1, 0.35, 0], [1.3, 1.1, -0.7, 0.75, -0.42, 2.5]].forEach(([x, y, z, r, w, f]) => {
    const g = new T.Group();
    root.add(g);
    S.part(pteroBody, S.flat, g);
    const wings = [-1, 1].map((e) => S.part((t) => pteroWing(t, e), S.flat, g));
    g.scale.setScalar(1.5);
    every.push((t) => {
      const a = w * t + f;
      g.position.set(x + Math.cos(a) * r, y + 0.05 * Math.sin(t * 1.3 + f), z + Math.sin(a) * r * 0.6);
      g.rotation.set(0, -a - Math.PI / 2 + (w < 0 ? Math.PI : 0), 0);
      wings.forEach((m, i) => (m.rotation.x = (i ? -1 : 1) * 0.55 * Math.sin(t * 8 + f)));
    });
  });
  return S.done();
}
